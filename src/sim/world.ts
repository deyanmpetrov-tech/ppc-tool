/**
 * Synthetic world of ad accounts with planted problems and opportunities of known size.
 * - Seeded: (seed, config) fully determines every number.
 * - Day-by-day: human changes applied on a day affect only later days.
 * - Keeps expected (noise-free) net value per day, so the true effect of any action is the
 *   difference between this world and a twin world without the action.
 * No real client data is involved anywhere.
 */
import { rng, type Rng } from '../stats/rng';
import { addDays, weekday, type Snapshot, type Client, type Goal, type Campaign, type DailyRow,
  type SearchTermRow, type ChangeEvent, type Ad, type ConversionAction, type Ga4Daily, type Vertical } from '../schema/index';

export type CaseKind = 'tracking_stopped' | 'tracking_missing' | 'ads_disapproved' | 'budget_overpace'
  | 'budget_limited_winner' | 'wasted_search_term' | 'campaign_over_target';
export const BROKEN: CaseKind[] = ['tracking_stopped', 'ads_disapproved', 'budget_overpace'];

export interface PlantedCase {
  id: string; kind: CaseKind; clientId: string; campaignId: string; term?: string;
  startDay: number; size: 'small' | 'mid' | 'large';
  /** tracking only: the tag broke but the conversion action still looks enabled */
  silent?: boolean;
}
export type Action =
  | { type: 'fix_tracking'; clientId: string }
  | { type: 'fix_ads'; campaignId: string }
  | { type: 'set_budget'; campaignId: string; dailyBudget: number }
  | { type: 'add_negative'; campaignId: string; term: string }
  | { type: 'set_target'; campaignId: string; target: number };

interface TermSim { term: string; share: number; cvrMult: number; negative: boolean }
interface CampSim {
  camp: Campaign; demand: number; ctr: number; cpc: number; cvr: number; aov: number;
  terms: TermSim[]; baseBudget: number; adsDisapproved: boolean; servedFactorWhenDisapproved: number;
  /** effect of a bid target: bids and volume scale by this factor */
  targetMult: number; learningUntil: number;
}
interface ClientSim {
  client: Client; goal: Goal; size: 'small' | 'mid' | 'large'; camps: CampSim[];
  trackingBroken: boolean; trackingBrokenSince: number; lagCum: number[]; sessionsPerClick: number;
}
interface DayRec {
  impressions: number; clicks: number; cost: number; lostIsBudget: number;
  /** conversions and value by lag day (index = days after the click) */
  convByLag: number[]; valueByLag: number[];
  terms: Map<string, [number, number, number]>;
  expNet: number;
}

export const LAG: Record<Vertical, number[]> = {
  // cumulative share of conversions that have arrived d days after the click
  leadgen: [0.7, 0.82, 0.9, 0.94, 0.96, 0.98, 0.99, 1],
  ecommerce: [0.55, 0.68, 0.76, 0.83, 0.88, 0.91, 0.93, 0.95, 0.96, 0.97, 0.98, 0.99, 0.995, 1, 1],
};
const WEEKDAY = [0.8, 1.05, 1.1, 1.1, 1.05, 1.0, 0.85];
const GENERIC_TERMS = ['price', 'near me', 'best', 'reviews', 'online', 'buy', 'cheap', 'service', 'company', 'offer',
  'how to', 'top', 'local', 'fast', 'quality', 'compare'];
const WASTE_TERMS = ['free', 'jobs', 'diy', 'wiki', 'course', 'second hand'];

export interface WorldConfig {
  seed: number; startDate: string; accounts: number;
  /** share of accounts with no planted case at all */
  quietShare: number;
  /** earliest and latest day index on which a case may start */
  caseWindow: [number, number];
  casesPerAccount: number;
  /** week-to-week variation of the conversion rate (coefficient of variation); real accounts are not constant */
  cvrWeeklyCv: number;
  /** goal = true cost × this. 1.1 = accounts comfortably inside their goal; 1.0 = exactly on it (the hard case for every test) */
  goalOffset: number;
  /** persistent 4-week regimes of the conversion rate (coefficient of variation) */
  regimeCv: number;
  /** slow client-wide swing of demand over the year (amplitude, 0.25 = ±25%) */
  seasonAmp: number;
  /** share of weeks that are promotion weeks (demand × 1.8) */
  promoShare: number;
  /** how much campaigns of one shop differ in order value (log-sd), and how much single orders vary */
  aovSpread: number; aovLogSd: number;
  /** clicks bought with budget above the starting budget convert at this share of the usual rate (diminishing returns) */
  marginalEff: number;
  /** restrict planted cases to these kinds (default: all) */
  kinds?: CaseKind[];
  /** force every account to one size (default: mixed) */
  size?: 'small' | 'mid' | 'large';
}
/** how much the extra clicks bought by a higher budget are worth, when not fixed by the scenario: 0.4–1.0 per campaign, wider than the engine assumes */
function hashId(s: string): number { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
export const DEFAULT_CONFIG: WorldConfig = { seed: 1, startDate: '2026-06-01', accounts: 20, quietShare: 0.3, caseWindow: [70, 150], casesPerAccount: 2, cvrWeeklyCv: 0.25, goalOffset: 1.1, regimeCv: 0, seasonAmp: 0, promoShare: 0, aovSpread: 0, aovLogSd: 0.35, marginalEff: 0 };
/** Harsher but plausible conditions: accounts exactly on goal, regimes, seasons, promotions, uneven order values, diminishing returns. */
export const HARSH: Partial<WorldConfig> = { cvrWeeklyCv: 0.3, goalOffset: 1.0, regimeCv: 0.25, seasonAmp: 0.25, promoShare: 0.05, aovSpread: 0.35, aovLogSd: 0.9, marginalEff: 0.7 };

export class World {
  readonly cfg: WorldConfig;
  readonly clients: ClientSim[] = [];
  readonly cases: PlantedCase[] = [];
  readonly changes: ChangeEvent[] = [];
  /** days[campaignId][dayIndex] */
  private days = new Map<string, DayRec[]>();
  private ga4 = new Map<string, { sessions: number; keyEvents: number }[]>();
  private pendingCases: PlantedCase[] = [];
  day = 0; // number of simulated days so far
  private root: Rng;

  constructor(cfg: Partial<WorldConfig> = {}) {
    this.cfg = { ...DEFAULT_CONFIG, ...cfg };
    this.root = rng(this.cfg.seed);
    this.build();
  }

  private build() {
    const r = this.root.fork('build');
    for (let i = 0; i < this.cfg.accounts; i++) {
      const drawn = (['small', 'small', 'mid', 'mid', 'large'] as const)[r.int(5)]!; const size = this.cfg.size ?? drawn;
      const vertical: Vertical = r.next() < 0.6 ? 'leadgen' : 'ecommerce';
      const id = `c${String(i + 1).padStart(2, '0')}`;
      const client: Client = { id, name: `Synthetic ${vertical === 'leadgen' ? 'Services' : 'Shop'} ${i + 1}`, vertical, currency: 'EUR', brandTerms: ['brand'] };
      const convPerMonth = size === 'small' ? 6 + r.int(8) : size === 'mid' ? 30 + r.int(30) : 150 + r.int(150);
      const cpc = 0.4 + r.next() * 1.6;
      const cvr = vertical === 'leadgen' ? 0.03 + r.next() * 0.05 : 0.012 + r.next() * 0.02;
      const trueCpa = cpc / cvr;
      const aovDraw = r.next(); const aov = vertical === 'ecommerce' ? trueCpa * (3 + aovDraw * 5) : 0; // sales of 3–8 € per 1 € of ads
      const nCamp = size === 'small' ? 2 : 3 + r.int(2);
      const goal: Goal = vertical === 'leadgen'
        ? { clientId: id, kind: 'cpa', target: round2(trueCpa * this.cfg.goalOffset), monthlyBudget: Math.round(convPerMonth * trueCpa * 1.05 / 10) * 10, valuePerConversion: null, marginRate: null, status: 'confirmed', source: 'synthetic media plan' }
        : { clientId: id, kind: 'roas', target: round2((aov / trueCpa) / this.cfg.goalOffset), monthlyBudget: Math.round(convPerMonth * trueCpa * 1.05 / 10) * 10, valuePerConversion: null, marginRate: null, status: 'confirmed', source: 'synthetic media plan' };
      const camps: CampSim[] = [];
      const shares = Array.from({ length: nCamp }, () => 0.5 + r.next()); const st = shares.reduce((a, b) => a + b, 0);
      for (let k = 0; k < nCamp; k++) {
        const share = shares[k]! / st;
        const cCvr = cvr * (0.85 + r.next() * 0.3), cCpc = cpc * (0.85 + r.next() * 0.3), ctr = 0.03 + r.next() * 0.05;
        const clicksPerDay = (convPerMonth * share / 30.4) / cCvr;
        const dailySpend = clicksPerDay * cCpc;
        const nTerms = 8 + r.int(8);
        const tw = Array.from({ length: nTerms }, () => 0.3 + r.next()); const tws = tw.reduce((a, b) => a + b, 0);
        const terms: TermSim[] = tw.map((w, j) => ({ term: `${['brand', 'product', 'category'][k % 3]} ${GENERIC_TERMS[j % GENERIC_TERMS.length]}`, share: w / tws, cvrMult: 0.7 + r.next() * 0.6, negative: false }));
        const mm = terms.reduce((a, t) => a + t.share * t.cvrMult, 0); terms.forEach((t) => (t.cvrMult /= mm));
        camps.push({
          camp: { id: `${id}-k${k + 1}`, clientId: id, name: `${['Brand', 'Generic', 'Competitors', 'Remarketing'][k % 4]} ${k + 1}`, channel: 'search', status: 'enabled',
            dailyBudget: Math.ceil(dailySpend * 1.6), bidStrategy: 'max_conversions', learning: false, bidTarget: null, role: k % 4 === 0 ? 'brand' : 'other' },
          demand: clicksPerDay / ctr, ctr, cpc: cCpc, cvr: cCvr, aov: aov * (this.cfg.aovSpread > 0 ? Math.exp(this.cfg.aovSpread * this.root.fork(`aov:${id}:${k}`).normal()) : 1), terms, baseBudget: 0, adsDisapproved: false, servedFactorWhenDisapproved: 0, targetMult: 1, learningUntil: -1,
        });
      }
      if (this.cfg.aovSpread > 0 && aov > 0) for (const c of camps) c.cvr *= aov / c.aov;
      this.clients.push({ client, goal, size, camps, trackingBroken: false, trackingBrokenSince: -1, lagCum: LAG[vertical], sessionsPerClick: 1.2 + r.next() * 0.6 });
      for (const c of camps) this.days.set(c.camp.id, []);
      this.ga4.set(id, []);
    }
    // plant cases
    const pr = this.root.fork('cases');
    const kinds: CaseKind[] = this.cfg.kinds ?? ['tracking_stopped', 'ads_disapproved', 'budget_overpace', 'budget_limited_winner', 'wasted_search_term', 'campaign_over_target'];
    let n = 0;
    for (const cs of this.clients) {
      if (pr.next() < this.cfg.quietShare) continue;
      const used = new Set<string>();
      for (let j = 0; j < this.cfg.casesPerAccount; j++) {
        const kind = kinds[pr.int(kinds.length)]!;
        const camp = cs.camps[pr.int(cs.camps.length)]!;
        const key = kind === 'tracking_stopped' ? kind : camp.camp.id; // one case per campaign, one tracking case per client
        if (used.has(key) || used.has('tracking_stopped') && kind === 'tracking_stopped') continue;
        used.add(key);
        const [a, b] = this.cfg.caseWindow;
        // structural cases exist from the start; events happen inside the window
        const structural = kind === 'budget_limited_winner' || kind === 'wasted_search_term' || kind === 'campaign_over_target';
        const startDay = structural ? 0 : a + pr.int(Math.max(1, b - a));
        const pc: PlantedCase = { id: `p${++n}`, kind, clientId: cs.client.id, campaignId: camp.camp.id, startDay, size: cs.size };
        if (structural) this.applyCase(pc, cs, camp, pr); else this.pendingCases.push(pc);
        this.cases.push(pc);
      }
    }
    // the media plan is written for the account as it really runs (after structural cases), with 10% headroom
    for (const cs of this.clients) {
      const spend = cs.camps.reduce((a, c) => a + Math.min(c.demand * c.ctr * c.cpc * (WEEKDAY.reduce((x, y) => x + y, 0) / 7), c.camp.dailyBudget), 0);
      cs.goal.monthlyBudget = Math.max(10, Math.round(spend * 30.4 * 1.1 / 10) * 10);
    }
  }

  private applyCase(pc: PlantedCase, cs: ClientSim, camp: CampSim, r: Rng) {
    switch (pc.kind) {
      case 'budget_limited_winner': {
        camp.cvr *= 1.45; // clearly better than target
        const spend = camp.demand * camp.ctr * camp.cpc;
        camp.camp.dailyBudget = Math.max(1, Math.round(spend * 0.55));
        break;
      }
      case 'wasted_search_term': {
        const term = `${camp.terms[0]!.term.split(' ')[0]} ${WASTE_TERMS[r.int(WASTE_TERMS.length)]}`;
        const share = 0.18 + r.next() * 0.12;
        camp.terms.forEach((t) => (t.share *= 1 - share));
        camp.terms.push({ term, share, cvrMult: 0, negative: false });
        camp.demand /= 1 - share; // the waste comes on top of useful traffic
        camp.camp.dailyBudget = Math.ceil(camp.camp.dailyBudget / (1 - share));
        pc.term = term;
        break;
      }
      case 'campaign_over_target': camp.cvr *= 0.42; break;
      case 'tracking_stopped': cs.trackingBroken = true; cs.trackingBrokenSince = pc.startDay; pc.silent = r.next() < 0.5; if (!pc.silent) this.changes.push({ date: this.dateOf(pc.startDay), clientId: cs.client.id, campaignId: null, resource: 'conversion_action', oldValue: 'enabled', newValue: 'removed' }); break;
      case 'ads_disapproved': camp.adsDisapproved = true; camp.servedFactorWhenDisapproved = r.next() < 0.5 ? 0 : 0.4; break; // sometimes only some of the ads are rejected
      case 'budget_overpace': {
        const old = camp.camp.dailyBudget; camp.demand *= 2.6; camp.cvr *= 0.6; camp.camp.dailyBudget = Math.round(old * 4);
        this.changes.push({ date: this.dateOf(pc.startDay), clientId: cs.client.id, campaignId: camp.camp.id, resource: 'campaign_budget', oldValue: String(old), newValue: String(camp.camp.dailyBudget) });
        break;
      }
    }
  }

  dateOf(day: number): string { return addDays(this.cfg.startDate, day); }
  private findCamp(campaignId: string): [ClientSim, CampSim] {
    for (const cs of this.clients) for (const c of cs.camps) if (c.camp.id === campaignId) return [cs, c];
    throw new Error('unknown campaign ' + campaignId);
  }
  valuePerConv(cs: ClientSim): number { return cs.goal.valuePerConversion ?? (cs.goal.kind === 'cpa' ? cs.goal.target : 0); }
  marginRate(cs: ClientSim): number { return cs.goal.marginRate ?? (cs.goal.kind === 'roas' ? 1 / cs.goal.target : 0); }

  /** Simulate one more day. */
  step() {
    const t = this.day, date = this.dateOf(t);
    for (const pc of this.pendingCases.filter((p) => p.startDay === t)) {
      const [cs, camp] = this.findCamp(pc.campaignId); this.applyCase(pc, cs, camp, this.root.fork('apply' + pc.id));
    }
    for (const cs of this.clients) {
      let clicksAll = 0, convAll = 0;
      for (const c of cs.camps) {
        const r = this.root.fork(`${c.camp.id}:${t}`);
        const noise = r.gamma(25) / 25;
        const blind = cs.trackingBroken && t - cs.trackingBrokenSince > 5 ? 0.8 : 1; // automated bidding without conversion data
        const wk = this.root.fork(`${c.camp.id}:w${Math.floor(t / 7)}`), sh = this.cfg.cvrWeeklyCv > 0 ? 1 / (this.cfg.cvrWeeklyCv * this.cfg.cvrWeeklyCv) : 0;
        const rg = this.root.fork(`${c.camp.id}:r${Math.floor(t / 28)}`), rsh = this.cfg.regimeCv > 0 ? 1 / (this.cfg.regimeCv * this.cfg.regimeCv) : 0;
        const weekCvr = (sh > 0 ? wk.gamma(sh) / sh : 1) * (rsh > 0 ? rg.gamma(rsh) / rsh : 1); // this week's conversion rate relative to the long-run rate
        const season = 1 + this.cfg.seasonAmp * Math.sin((2 * Math.PI * t) / 180 + (cs.sessionsPerClick * 10));
        const promo = this.cfg.promoShare > 0 && this.root.fork(`${cs.client.id}:p${Math.floor(t / 7)}`).next() < this.cfg.promoShare ? 1.8 : 1;
        const cpcNow = c.cpc * c.targetMult;
        const serve = c.camp.status === 'paused' ? 0 : c.adsDisapproved ? c.servedFactorWhenDisapproved : 1;
        const negShare = c.terms.filter((x) => x.negative).reduce((a, x) => a + x.share, 0);
        const wantClicks = c.demand * season * promo * c.targetMult * WEEKDAY[weekday(date)]! * noise * c.ctr * serve * (1 - negShare);
        const wantCost = wantClicks * cpcNow;
        const f = wantCost > c.camp.dailyBudget && wantCost > 0 ? c.camp.dailyBudget / wantCost : 1;
        if (c.baseBudget === 0) c.baseBudget = c.camp.dailyBudget;
        const f0 = wantCost > c.baseBudget && wantCost > 0 ? c.baseBudget / wantCost : 1;
        const extra = f > f0 ? (f - f0) / f : 0, eff = 1 - extra * (1 - (this.cfg.marginalEff > 0 ? this.cfg.marginalEff : 0.4 + 0.6 * ((hashId(c.camp.id) + this.cfg.seed * 7919) % 1000) / 1000)); // clicks bought beyond the starting budget are worth less
        const expClicks = wantClicks * f;
        const clicks = r.poisson(expClicks);
        const cost = round2(clicks * cpcNow * (0.95 + r.next() * 0.1));
        const live = c.terms.filter((x) => !x.negative); const liveShare = live.reduce((a, x) => a + x.share, 0) || 1;
        const terms = new Map<string, [number, number, number]>();
        let conv = 0, left = clicks, leftShare = liveShare, expConv = 0;
        for (const tm of live) {
          const k = leftShare > 0 ? r.binomial(left, Math.min(1, tm.share / leftShare)) : 0;
          left -= k; leftShare -= tm.share;
          const cv = r.binomial(k, Math.min(1, c.cvr * eff * blind * weekCvr * tm.cvrMult));
          conv += cv; expConv += expClicks * (tm.share / liveShare) * c.cvr * eff * blind * tm.cvrMult;
          if (k > 0) terms.set(tm.term, [k, round2(k * (clicks ? cost / clicks : 0)), cv]);
        }
        const maxLag = cs.lagCum.length;
        const convByLag = new Array<number>(maxLag).fill(0), valueByLag = new Array<number>(maxLag).fill(0);
        for (let j = 0; j < conv; j++) {
          const u = r.next(); let d = 0; while (d < maxLag - 1 && cs.lagCum[d]! < u) d++;
          convByLag[d]!++; valueByLag[d]! += c.aov > 0 ? round2(c.aov * Math.exp(this.cfg.aovLogSd * r.normal() - this.cfg.aovLogSd * this.cfg.aovLogSd / 2)) : 0;
        }
        const expValue = cs.client.vertical === 'leadgen' ? expConv * this.valuePerConv(cs) : expConv * c.aov * this.marginRate(cs);
        this.days.get(c.camp.id)!.push({
          impressions: Math.round(clicks / c.ctr), clicks, cost, lostIsBudget: round2(1 - f), convByLag, valueByLag, terms,
          expNet: expValue - expClicks * cpcNow,
        });
        clicksAll += clicks; convAll += conv;
      }
      const gr = this.root.fork(`ga4:${cs.client.id}:${t}`);
      this.ga4.get(cs.client.id)!.push({ sessions: gr.poisson(clicksAll * cs.sessionsPerClick), keyEvents: gr.binomial(convAll, 0.92) });
    }
    this.day++;
  }
  run(days: number) { for (let i = 0; i < days; i++) this.step(); return this; }

  /** A human made a change in the account by hand. It takes effect from the next simulated day. */
  apply(action: Action) {
    const date = this.dateOf(this.day);
    if (action.type === 'fix_tracking') {
      const cs = this.clients.find((c) => c.client.id === action.clientId)!; cs.trackingBroken = false;
      this.trackingFixedDay.set(cs.client.id, this.day);
      this.changes.push({ date, clientId: cs.client.id, campaignId: null, resource: 'conversion_action', oldValue: 'removed', newValue: 'enabled' });
      return;
    }
    const [cs, c] = this.findCamp(action.campaignId);
    if (action.type === 'fix_ads') {
      c.adsDisapproved = false;
      this.changes.push({ date, clientId: cs.client.id, campaignId: c.camp.id, resource: 'ad', oldValue: 'disapproved', newValue: 'approved' });
    } else if (action.type === 'set_target') {
      // A bid target at the goal makes automated bidding pay less per click and skip the worst auctions.
      const trueCpa = c.cpc / c.cvr, goal = cs.goal;
      const r = goal.kind === 'cpa' ? action.target / trueCpa : (c.aov / trueCpa) / action.target;
      this.changes.push({ date, clientId: cs.client.id, campaignId: c.camp.id, resource: 'bid_target', oldValue: String(c.camp.bidTarget ?? ''), newValue: String(action.target) });
      c.targetMult = Math.min(1, Math.max(0.1, r)); c.camp.bidTarget = action.target; c.camp.bidStrategy = goal.kind === 'cpa' ? 'target_cpa' : 'target_roas'; c.learningUntil = this.day + 7;
    } else if (action.type === 'set_budget') {
      this.changes.push({ date, clientId: cs.client.id, campaignId: c.camp.id, resource: 'campaign_budget', oldValue: String(c.camp.dailyBudget), newValue: String(action.dailyBudget) });
      c.camp.dailyBudget = action.dailyBudget;
    } else {
      const tm = c.terms.find((x) => x.term === action.term);
      if (tm) tm.negative = true;
      this.changes.push({ date, clientId: cs.client.id, campaignId: c.camp.id, resource: 'negative_keyword', oldValue: '', newValue: action.term });
    }
  }
  private trackingFixedDay = new Map<string, number>();
  private trackingBrokenRange(cs: ClientSim): [number, number] | null {
    const pc = this.cases.find((p) => p.kind === 'tracking_stopped' && p.clientId === cs.client.id);
    if (!pc || this.day <= pc.startDay) return null;
    return [pc.startDay, this.trackingFixedDay.get(cs.client.id) ?? Infinity];
  }

  /** Sum of expected net value (noise-free) over [fromDay, toDay). */
  expNet(fromDay: number, toDay: number, clientId?: string): number {
    let s = 0;
    for (const cs of this.clients) {
      if (clientId && cs.client.id !== clientId) continue;
      for (const c of cs.camps) { const d = this.days.get(c.camp.id)!; for (let t = fromDay; t < Math.min(toDay, d.length); t++) s += d[t]!.expNet; }
    }
    return s;
  }

  /** What a read-only collector would see on the morning of day `asOfDay` (data up to yesterday). */
  snapshot(asOfDay = this.day, historyDays = 120): Snapshot {
    const asOf = this.dateOf(asOfDay), first = Math.max(0, asOfDay - historyDays);
    const daily: DailyRow[] = [], searchTerms: SearchTermRow[] = [], campaigns: Campaign[] = [], ads: Ad[] = [];
    const conversionActions: ConversionAction[] = [], ga4Daily: Ga4Daily[] = [];
    for (const cs of this.clients) {
      const broken = this.trackingBrokenRange(cs);
      conversionActions.push({ id: `${cs.client.id}-conv`, clientId: cs.client.id, name: cs.client.vertical === 'leadgen' ? 'Lead form sent' : 'Purchase', status: broken && !this.cases.find((p) => p.kind === 'tracking_stopped' && p.clientId === cs.client.id)!.silent && asOfDay > broken[0] && asOfDay <= broken[1] ? 'removed' : 'enabled', primary: true });
      const termFrom = Math.max(first, asOfDay - 84 - cs.lagCum.length), termTo = Math.max(termFrom, asOfDay - cs.lagCum.length);
      for (const c of cs.camps) {
        campaigns.push({ ...c.camp, learning: asOfDay <= c.learningUntil });
        ads.push({ id: `${c.camp.id}-ad1`, clientId: cs.client.id, campaignId: c.camp.id, approval: c.adsDisapproved ? 'disapproved' : 'approved', topic: c.adsDisapproved ? 'Destination not working' : null });
        const recs = this.days.get(c.camp.id)!;
        const agg = new Map<string, [number, number, number]>();
        for (let t = first; t < asOfDay && t < recs.length; t++) {
          const d = recs[t]!; let conv = 0, val = 0;
          const tracked = !(broken && t >= broken[0] && t < broken[1]);
          if (tracked) for (let lag = 0; lag < d.convByLag.length && t + lag < asOfDay; lag++) { conv += d.convByLag[lag]!; val += d.valueByLag[lag]!; }
          daily.push({ date: this.dateOf(t), clientId: cs.client.id, campaignId: c.camp.id, impressions: d.impressions, clicks: d.clicks, cost: d.cost, conversions: conv, convValue: round2(val), lostIsBudget: d.lostIsBudget });
          if (t >= termFrom && t < termTo) for (const [term, v] of d.terms) {
            const a = agg.get(term) ?? [0, 0, 0]; a[0] += v[0]; a[1] += v[1]; a[2] += tracked ? v[2] : 0; agg.set(term, a);
          }
        }
        for (const [term, v] of agg) searchTerms.push({ clientId: cs.client.id, campaignId: c.camp.id, term, from: this.dateOf(termFrom), to: this.dateOf(termTo - 1), clicks: v[0], cost: round2(v[1]), conversions: v[2] });
      }
      const g = this.ga4.get(cs.client.id)!;
      for (let t = first; t < asOfDay && t < g.length; t++) ga4Daily.push({ date: this.dateOf(t), clientId: cs.client.id, ...g[t]! });
    }
    return {
      schemaVersion: 1, asOf, collector: { name: 'simulator', version: '1' },
      clients: this.clients.map((c) => c.client), campaigns, daily, searchTerms, conversionActions, ads,
      changes: this.changes.filter((c) => c.date < asOf && c.date >= this.dateOf(Math.max(0, asOfDay - 30))),
      ga4Daily,
      sources: this.clients.flatMap((c) => (['google_ads', 'ga4'] as const).map((source) => ({ source, clientId: c.client.id, ok: true, fetchedAt: asOf + 'T06:00:00Z', note: '' }))),
    };
  }
  goals(): Goal[] { return this.clients.map((c) => ({ ...c.goal })); }
}
function round2(x: number): number { return Math.round(x * 100) / 100; }
