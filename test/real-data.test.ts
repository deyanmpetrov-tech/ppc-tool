// Round 44: cases found on the first run against real accounts (2026-12-16), rebuilt here with invented rows only.
import { describe, it, expect } from 'vitest';
import { mapAccount, type Row } from '../src/collect/gaql';
import { inferVertical } from '../src/collect/live';
import { Snapshot, addDays } from '../src/schema/index';
import { provisionalGoal } from '../src/engine/plan';
import { runEngine } from '../src/engine/run';
import { defaultParams } from '../src/engine/params';
import { Goal } from '../src/schema/index';
import { cardText } from '../src/ui/cards';

const ASOF = '2026-12-16', ID = 'acc-abcdefghij';
type Day = { conv?: number; value?: number; cost?: number; clicks?: number };
/** 120 days of one search campaign; `day(n)` gives the figures n days before yesterday */
function rows(day: (n: number) => Day, actions: Row[]) {
  const daily: Row[] = [];
  for (let n = 0; n < 120; n++) { const d = day(n); daily.push({ 'campaign.id': 11, 'segments.date': addDays(ASOF, -1 - n), 'metrics.impressions': 400, 'metrics.clicks': d.clicks ?? 6, 'metrics.cost_micros': (d.cost ?? 3) * 1e6, 'metrics.conversions': d.conv ?? 0, 'metrics.conversions_value': d.value ?? 0, 'metrics.search_budget_lost_impression_share': 0.1 }); }
  return { campaigns: [{ 'campaign.id': 11, 'campaign.name': 'Invented search', 'campaign.status': 'ENABLED', 'campaign.advertising_channel_type': 'SEARCH', 'campaign.bidding_strategy_type': 'MANUAL_CPC', 'campaign_budget.amount_micros': 5e6 }],
    daily, terms: [], conversionActions: actions, ads: [], changes: [] };
}
function snapshot(day: (n: number) => Day, actions: Row[], vertical?: 'leadgen' | 'ecommerce') {
  const r = rows(day, actions), v = vertical ?? inferVertical(r.daily, ASOF), m = mapAccount(ID, 'Invented client', v, ASOF, r);
  return Snapshot.parse({ schemaVersion: 1, asOf: ASOF, collector: { name: 'google_ads_ga4', version: '0.1' }, clients: [m.client], campaigns: m.campaigns, daily: m.daily, searchTerms: [], conversionActions: m.conversionActions,
    ads: [], changes: [], ga4Daily: [], sources: [{ source: 'google_ads', clientId: ID, ok: true, fetchedAt: ASOF + 'T06:00:00Z', note: '' }] });
}
const primary = { 'conversion_action.id': 1, 'conversion_action.name': 'Invented lead', 'conversion_action.status': 'ENABLED', 'conversion_action.primary_for_goal': true };
const secondary = { 'conversion_action.id': 2, 'conversion_action.name': 'Invented page view', 'conversion_action.status': 'ENABLED', 'conversion_action.primary_for_goal': false };
const removedPrimary = { 'conversion_action.id': 3, 'conversion_action.name': 'Invented old lead', 'conversion_action.status': 'REMOVED', 'conversion_action.primary_for_goal': true };

describe('a shop is a shop only when it reports sales value', () => {
  it('a value equal to the number of results (Google\'s default of 1 each) or only months ago is not a shop', () => {
    expect(inferVertical(rows((n) => ({ conv: n % 5 === 0 ? 1 : 0, value: n % 5 === 0 ? 1 : 0 }), []).daily, ASOF)).toBe('leadgen');
    expect(inferVertical(rows((n) => ({ conv: 3, value: n > 60 ? 50 : 0 }), []).daily, ASOF)).toBe('leadgen');
    expect(inferVertical(rows(() => ({ conv: 3, value: 0 }), []).daily, ASOF)).toBe('leadgen');
    expect(inferVertical(rows(() => ({ conv: 2, value: 85.4 }), []).daily, ASOF)).toBe('ecommerce');
  });
});

describe('a provisional goal is always a valid goal', () => {
  it('a shop whose sales value is too small to make a ratio gets a cost-per-result goal, and the engine runs', () => {
    const snap = snapshot((n) => ({ conv: 1, value: n === 100 ? 0.02 : 0, cost: 8 }), [primary], 'ecommerce');
    const g = provisionalGoal(snap, ID, defaultParams());
    expect(g.goal).not.toBeNull(); expect(Goal.safeParse(g.goal).success).toBe(true);
    expect(g.goal).toMatchObject({ kind: 'cpa', target: 8 });
    expect(() => runEngine(snap, [g.goal], defaultParams())).not.toThrow();
  });
});

describe('spend with nothing set up to count results', () => {
  const P = defaultParams();
  const kinds = (snap: Snapshot) => runEngine(snap, [], P).candidates.map((c) => c.kind);
  it('is shown as a fact: the account has no enabled primary conversion action and has counted nothing in 12 weeks', () => {
    for (const actions of [[secondary], [secondary, removedPrimary], []]) {
      const r = runEngine(snapshot(() => ({ cost: 3 }), actions), [], P), c = r.candidates.find((x) => x.kind === 'tracking_missing');
      expect(c, JSON.stringify(actions)).toBeDefined();
      expect(c).toMatchObject({ cls: 'broken', strength: 'fact', pValue: null, value: null, action: { type: 'fix_tracking', clientId: ID }, campaignId: null });
      expect(c!.facts).toMatchObject({ stake: 91.2, cost: 84, clicks: 168, actions: actions.length, primaryEnabled: 0, conversions: 0 });
      // every number has its query, period and formula
      expect(c!.evidence.map((e) => e.metric)).toEqual(['cost', 'clicks', 'conversions', 'primary_conversion_actions']);
      expect(c!.evidence.every((e) => e.query && e.from && e.to && e.formula)).toBe(true);
      expect(c!.readOn > ASOF).toBe(true);
    }
  });
  it('is not shown when something counts, when a primary action is on, or when the spend is too small to matter', () => {
    expect(kinds(snapshot(() => ({ cost: 3 }), [primary]))).not.toContain('tracking_missing'); // on but silent: that is the "stopped" check's case
    expect(kinds(snapshot((n) => ({ cost: 3, conv: n === 70 ? 1 : 0 }), [secondary]))).not.toContain('tracking_missing');
    expect(kinds(snapshot(() => ({ cost: 0.3 }), [secondary]))).not.toContain('tracking_missing');
  });
  it('holds back performance proposals for that client and has a card in both languages that names every step and how to undo it', () => {
    const snap = snapshot(() => ({ cost: 3 }), [secondary]), r = runEngine(snap, [{ clientId: ID, kind: 'cpa', target: 20, monthlyBudget: 100, valuePerConversion: null, marginRate: null, status: 'confirmed', source: 'test' }], P);
    expect(r.candidates.filter((c) => c.cls === 'opportunity')).toEqual([]);
    const p = r.candidates.find((x) => x.kind === 'tracking_missing')!;
    for (const lang of ['en', 'bg'] as const) {
      const t = cardText({ id: p.id, proposal: p, status: 'open' } as never, { [ID]: 'Invented client' }, 'leadgen', lang), all = JSON.stringify({ ...t, handover: undefined });
      expect(all.match(/.{40}(?:undefined|NaN|null|\[object).{20}/)?.[0] ?? '', lang).toBe('');
      expect(t.title.length).toBeGreaterThan(5); expect(t.steps.length).toBeGreaterThanOrEqual(3); expect(t.undo.length).toBeGreaterThan(10); expect(t.check).toMatch(/\d/);
      expect(all).toMatch(lang === 'en' ? /€84/ : /84\s?€|€\s?84/);
      // the buttons it names are the desk's own (round 44: it named a "Not now" button that does not exist)
      expect(t.before.join(' ')).toContain(lang === 'en' ? '"No — with a reason"' : '„Не — с причина“'); expect(all).not.toMatch(/Not now|Не сега/);
      expect(all).toContain(lang === 'en' ? 'The client asked us not to' : 'Клиентът поиска да не го правим');
    }
  });
});

describe('goals set in the desk, without a media plan', () => {
  it('the texts about a missing goal or the agreed budget do not say it must come from a media plan', async () => {
    const { ui } = await import('../src/ui/text');
    for (const lang of ['en', 'bg'] as const) {
      const none = ui('goalNone', lang), help = ui('goalHelp', lang);
      expect(none, lang).not.toMatch(/media plan|медия плана/); expect(none, lang).toMatch(lang === 'en' ? /"Goal"/ : /„Цел“/);
      expect(help, lang).toMatch(lang === 'en' ? /client's page/ : /страницата/);
    }
  });
});
