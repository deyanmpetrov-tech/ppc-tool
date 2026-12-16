/**
 * The checks. Each returns candidates (with a p-value when the evidence is statistical) and
 * refusals (why it did not act). Multiplicity is handled once, across all checks, in run.ts.
 * Every number placed in `facts` or `evidence` is computed here from snapshot rows.
 */
import { addDays, dayDiff, daysInMonth } from '../schema/index';
import { cpaInterval, poissonInterval, poissonTailLE, wilson, shrinkRate, sum, median, mad, normalCdf, tCdf } from '../stats/core';
import type { Ctx } from '../engine/context';
import { monthStart } from '../engine/context';
import type { Proposal, Refusal, Trace, ValueRange } from '../engine/types';

export interface CheckOut { candidates: Proposal[]; refusals: Refusal[]; /** number of comparisons this check made in the run: its family size */ tests: number }
const r2 = (x: number) => Math.round(x * 100) / 100;
const M = 30.4;
function widen(v: ValueRange, w: number): ValueRange {
  return { low: r2(v.mid - (v.mid - v.low) * w), mid: r2(v.mid), high: r2(v.mid + (v.high - v.mid) * w) };
}
function tr(metric: string, value: number | string, unit: Trace['unit'], query: string, from: string, to: string, formula: string): Trace {
  return { metric, value: typeof value === 'number' ? (unit === 'share' ? Math.round(value * 10000) / 10000 : r2(value)) : value, unit, query, from, to, formula };
}
function windowOf(ctx: Ctx, clientId: string): [string, string] {
  const to = ctx.safeEnd(clientId); return [addDays(to, -ctx.params.windowDays + 1), to];
}
function readOn(ctx: Ctx, clientId: string, extra = 0): string { return addDays(ctx.snap.asOf, 1 + extra + ctx.params.postDays + ctx.lagDays(clientId)); }

/**
 * Is a campaign's result (count of results, or sales value for shops) below / above what its spend should
 * have produced? Real accounts are not Poisson: the rate moves from week to week. So the test works on whole
 * weeks and inflates the variance by the dispersion seen between weeks, with a floor (`minWeeklyCv`) because
 * a handful of weeks under-estimates it. Returns the one-sided p-value for the given tail; never smaller than
 * the plain Poisson p. (Quasi-Poisson / negative-binomial reasoning; see docs/RESEARCH.md §2.)
 */
function dispersedTest(ctx: Ctx, campaignId: string, to: string, weeks: number, expectedPerCost: number, useValue: boolean, tail: 'low' | 'high'): { p: number; obs: number; exp: number; cost: number; nWeeks: number } {
  const obs: number[] = [], exp: number[] = [], orders: number[] = []; let cost = 0;
  for (let w = 0; w < weeks; w++) {
    const a = ctx.agg(campaignId, addDays(to, -6 - 7 * w), addDays(to, -7 * w));
    if (a.days < 5) continue; // weeks mostly masked or missing are left out
    obs.push(useValue ? a.convValue : a.conversions); exp.push(a.cost * expectedPerCost); orders.push(a.conversions); cost += a.cost;
  }
  const O = sum(obs), E = sum(exp), n = obs.length;
  if (n < 6 || E <= 0) return { p: 1, obs: O, exp: E, cost, nWeeks: n };
  // dispersion around the campaign's OWN level (so a truly different campaign does not look "noisy")
  const scale = O / E; let pearson = 0;
  for (let i = 0; i < n; i++) { const m = Math.max(exp[i]! * scale, 1e-9); pearson += (obs[i]! - m) ** 2 / m; }
  const unit = useValue ? O / Math.max(1, n) : 1; // for values, variance is judged relative to a typical week
  const meanWeek = E / n, floor = 1 + (useValue ? 0 : meanWeek * ctx.params.minWeeklyCv ** 2);
  const phi = Math.max(1, pearson / (n - 1) / (useValue ? Math.max(unit / Math.max(meanWeek, 1e-9), 1e-9) * (meanWeek / Math.max(unit, 1e-9)) : 1), floor);
  let pz: number;
  if (useValue) {
    // Weekly sales value: a week-level t statistic on (observed − expected), compared with Student's t (n − 1), not the normal.
    // Its spread is never taken as smaller than a compound-Poisson week allows: (orders a week) × E[order value²], with the
    // spread of order values taken from ALL the client's days (a few weeks of a skewed value under-state it badly),
    // plus the usual week-to-week swing. (Compound Poisson: Var(Σv) = λ·E[v²].)
    const d = obs.map((o, i) => o - exp[i]!), md = sum(d) / n, sd = Math.sqrt(sum(d.map((x) => (x - md) ** 2)) / (n - 1));
    const ordersWeek = Math.max(sum(orders) / n, meanWeek / Math.max(orderValue(ctx, campaignId).mean, 1e-9), 0.5), ov = orderValue(ctx, campaignId);
    const floorSd = Math.sqrt(ordersWeek * (ov.mean ** 2 + ov.var) + (ctx.params.minWeeklyCv * meanWeek) ** 2);
    const t = md / (Math.max(sd, floorSd, 1e-9) / Math.sqrt(n));
    pz = tail === 'low' ? tCdf(t, n - 1) : 1 - tCdf(t, n - 1);
  } else { const z = (O - E) / Math.sqrt(phi * E); pz = tail === 'low' ? normalCdf(z) : 1 - normalCdf(z); }
  const pp = useValue ? 0 : tail === 'low' ? poissonTailLE(O, E) : 1 - poissonTailLE(O - 1, E);
  return { p: Math.min(1, Math.max(pz, pp)), obs: O, exp: E, cost, nWeeks: n };
}
/** Mean and variance of ONE order's value for the campaign's client, from all its days in the snapshot: a day with k orders
 *  has a mean value whose variance is var/k, so var ≈ mean over days of k·(day mean − overall mean)². */
const ovCache = new WeakMap<object, Map<string, { mean: number; var: number }>>();
function orderValue(ctx: Ctx, campaignId: string): { mean: number; var: number } {
  const clientId = ctx.snap.campaigns.find((k) => k.id === campaignId)?.clientId ?? '';
  let m = ovCache.get(ctx.snap); if (!m) ovCache.set(ctx.snap, m = new Map());
  const hit = m.get(clientId); if (hit) return hit;
  const byDay = new Map<string, { k: number; v: number }>();
  for (const r of ctx.snap.daily) if (r.clientId === clientId && r.conversions > 0) { const d = byDay.get(r.date) ?? { k: 0, v: 0 }; d.k += r.conversions; d.v += r.convValue; byDay.set(r.date, d); }
  const days = [...byDay.values()], K = sum(days.map((d) => d.k)), mean = K > 0 ? sum(days.map((d) => d.v)) / K : 0;
  const v = days.length > 1 ? sum(days.map((d) => d.k * (d.v / d.k - mean) ** 2)) / (days.length - 1) : mean * mean;
  const out = { mean, var: Math.max(v, 0.25 * mean * mean) }; m.set(clientId, out); return out; // at least CV 0.5: order values are rarely more alike
}
/** The same test must hold on the window ending a week earlier too: one lucky or unlucky week never decides. */
function persistentP(ctx: Ctx, campaignId: string, to: string, weeks: number, expectedPerCost: number, useValue: boolean, tail: 'low' | 'high') {
  const now = dispersedTest(ctx, campaignId, to, weeks, expectedPerCost, useValue, tail), before = dispersedTest(ctx, campaignId, addDays(to, -7), weeks, expectedPerCost, useValue, tail);
  return { ...now, p: Math.max(now.p, before.p) };
}

/** Chance of a silence this long when all is well, below which the Clients page shows a watch line (not a card). */
export const WATCH_P = 0.01; // measured: small accounts 28 → 16 days to a first sign; 0.55 watch lines per 20 quiet account-months (0.05 gave 9 days but 4.2)

/** Broken: conversions are no longer being recorded. */
export function trackingStopped(ctx: Ctx): CheckOut {
  const out: CheckOut = { candidates: [], refusals: [], tests: 0 };
  for (const c of ctx.snap.clients) {
    if (!ctx.sourceOk(c.id)) continue;
    const camps = ctx.campaignsByClient.get(c.id) ?? [];
    const yesterday = addDays(ctx.snap.asOf, -1);
    const removed = ctx.snap.conversionActions.find((a) => a.clientId === c.id && a.primary && a.status !== 'enabled');
    const byDate = new Map<string, { conv: number; clicks: number }>();
    for (const k of camps) for (const r of ctx.rowsByCampaign.get(k.id) ?? []) {
      const d = byDate.get(r.date) ?? { conv: 0, clicks: 0 }; d.conv += r.conversions; d.clicks += r.clicks; byDate.set(r.date, d);
    }
    const dates = [...byDate.keys()].sort();
    let last = ''; for (const d of dates) if (byDate.get(d)!.conv > 0) last = d;
    if (!last) continue;
    const zeroFrom = addDays(last, 1), zeroDays = dayDiff(yesterday, last);
    if (zeroDays < 2 && !removed) continue;
    const clicksZero = sum(dates.filter((d) => d >= zeroFrom).map((d) => byDate.get(d)!.clicks));
    // Route 1 — the account's own past: clicks in the silent days × usual rate, halved because only part of a
    // day's results arrive on the day itself.
    const bFrom = addDays(zeroFrom, -56), bTo = addDays(zeroFrom, -1 - ctx.lagDays(c.id));
    const base = ctx.aggClient(c.id, bFrom, bTo);
    const rate = base.clicks > 0 ? base.conversions / base.clicks : 0;
    // only part of a day's results has arrived by now: 50% for yesterday, rising to 85% after three days (cautious, not account-specific)
    const arrived = (d: string) => { const age = dayDiff(yesterday, d); return age <= 0 ? 0.5 : age === 1 ? 0.65 : age === 2 ? 0.75 : 0.85; };
    const expected = sum(dates.filter((d) => d >= zeroFrom).map((d) => byDate.get(d)!.clicks * rate * arrived(d)));
    // Chance of seeing nothing if all were well. Not exp(−expected): the usual rate is itself an estimate from a
    // limited number of results, and the rate swings from week to week, so "nothing" is likelier than a plain
    // Poisson says (gamma–Poisson mixture; Greenwood & Yule 1920). v = week-to-week variation² + 1 ÷ results in the baseline.
    const zeroProb = (mu: number, n: number) => { const v = ctx.params.minWeeklyCv ** 2 + 1 / Math.max(1, n); return Math.pow(1 + mu * v, -1 / v); };
    const pBase = zeroProb(expected, base.conversions); out.tests++;
    // Route 2 — the website's own counter (GA4) as a second witness: it saw results in the silent days.
    const ga = (from: string, to: string) => sum(ctx.snap.ga4Daily.filter((g) => g.clientId === c.id && g.date >= from && g.date <= to).map((g) => g.keyEvents));
    const hasGa4 = ctx.snap.ga4Daily.some((g) => g.clientId === c.id);
    const ga4 = ga(zeroFrom, yesterday), ga4Base = ga(bFrom, bTo);
    const ratio = ga4Base > 0 ? Math.min(1, base.conversions / ga4Base) : 0; // Google Ads results per website result, usually
    // each site result counts by the share of Ads results that has normally arrived for a day that old (half for yesterday, 85% after three days)
    const expectedGa = sum(ctx.snap.ga4Daily.filter((g) => g.clientId === c.id && g.date >= zeroFrom && g.date <= yesterday).map((g) => g.keyEvents * ratio * arrived(g.date))); // was a flat half: measured 27 → 17 days to a card on small accounts, false alarms unchanged (D35)
    const pGa = zeroProb(expectedGa, Math.min(base.conversions, ga4Base));
    const strict = ctx.params.maxP / 10;
    // with a second witness: it must agree (results on the site, none in Ads), or both must be silent with very strong evidence
    const statFire = hasGa4 ? (ga4 > 0 ? pGa < strict || pBase < strict || (pBase < ctx.params.maxP && pGa < ctx.params.maxP) : pBase < strict / 10) : pBase < strict;
    const evidence = [
      tr('conversions', 0, 'count', 'daily rows, all campaigns', zeroFrom, yesterday, 'sum(conversions)'),
      tr('clicks', clicksZero, 'count', 'daily rows, all campaigns', zeroFrom, yesterday, 'sum(clicks)'),
      tr('expected_conversions', expected, 'count', `daily rows, all campaigns; usual rate from ${bFrom} to ${bTo}`, zeroFrom, yesterday, 'for each silent day: clicks × (conversions ÷ clicks in the 8 weeks before) × share of results that normally arrive by now (50–85%)'),
      tr('site_key_events', ga4, 'count', 'GA4 daily rows (all traffic, not only ads)', zeroFrom, yesterday, 'sum(keyEvents)'),
    ];
    if (removed) evidence.unshift(tr('conversion_action_status', `${removed.name}: ${removed.status}`, 'text', 'conversion actions', ctx.snap.asOf, ctx.snap.asOf, 'name and status of the primary conversion action'));
    const actionName = ctx.snap.conversionActions.find((a) => a.clientId === c.id && a.primary)?.name ?? '';
    if (removed || statFire) {
      out.candidates.push({
        id: `tracking_stopped:${c.id}`, kind: 'tracking_stopped', cls: 'broken', clientId: c.id, campaignId: null, term: null,
        facts: { stake: base.days ? r2(base.cost / base.days * 30.4) : 0, zeroDays, zeroFrom, clicks: clicksZero, expected: r2(expected), siteEvents: ga4, statusKnown: removed ? 1 : 0, lastDate: last, actionName, longOutage: zeroDays >= 3 ? 1 : 0, siteSilent: hasGa4 && ga4 === 0 ? 1 : 0, siteBelow: hasGa4 && ga4 > 0 && poissonTailLE(ga4, expected / 0.7) < 0.01 ? 1 : 0, veryLong: zeroDays >= 14 ? 1 : 0, removedOn: ctx.snap.changes.filter((ch) => ch.clientId === c.id && ch.resource === 'conversion_action' && ch.newValue !== 'enabled').map((ch) => ch.date).sort().pop() ?? '' },
        evidence, strength: removed ? 'fact' : 'strong', pValue: removed ? null : Math.min(pBase, pGa),
        action: { type: 'fix_tracking', clientId: c.id }, value: null, valueReasonKey: 'value_unknown_tracking',
        effortMin: 30, readOn: addDays(ctx.snap.asOf, 3), method: 'fact_restored', restartsLearning: false, gateOk: true,
      });
    } else if (zeroDays >= 2 && expected >= 1 && pBase < WATCH_P) {
      // Not yet a fault, but unusual: shown as a watch line on Clients (never a card, never counted as a decision),
      // with a ten-minute test that settles it. Small accounts would otherwise wait weeks for certainty.
      const perDay = base.days ? (base.clicks / base.days) * rate * 0.5 : 0;
      out.refusals.push({ clientId: c.id, campaignId: null, check: 'tracking_stopped', reasonKey: 'tracking_watch',
        facts: { zeroDays, expected: r2(expected), lastDate: last, moreDays: perDay > 0 ? Math.max(1, Math.ceil((-Math.log(strict) - expected) / perDay)) : 0 } });
    } else if (zeroDays >= 3) {
      const perDay = base.days ? (base.clicks / base.days) * rate * 0.5 : 0;
      out.refusals.push({ clientId: c.id, campaignId: null, check: 'tracking_stopped', reasonKey: 'within_noise',
        facts: { zeroDays, expected: r2(expected), moreDays: perDay > 0 ? Math.max(1, Math.ceil((-Math.log(strict) - expected) / perDay)) : 0 } });
    }
  }
  return out;
}

/**
 * Broken: the ads cost money, but nothing in the account is set up to count a result — no conversion action
 * is both switched on and "Primary" — and in 12 weeks not one result was counted. Read directly from the
 * account, so it is a fact, not a test (no p-value). The "stopped" check cannot see this: there was never a
 * last counted day. Found on the first run against real accounts (round 44).
 */
export function trackingMissing(ctx: Ctx): CheckOut {
  const out: CheckOut = { candidates: [], refusals: [], tests: 0 };
  const y = addDays(ctx.snap.asOf, -1), from = addDays(y, -ctx.params.windowDays + 1), longFrom = addDays(y, -83);
  for (const c of ctx.snap.clients) {
    if (!ctx.sourceOk(c.id)) continue;
    const actions = ctx.snap.conversionActions.filter((a) => a.clientId === c.id), primaryEnabled = actions.filter((a) => a.primary && a.status === 'enabled').length;
    if (primaryEnabled > 0) continue;
    const recent = ctx.aggClient(c.id, from, y, true), long = ctx.aggClient(c.id, longFrom, y, true);
    if (long.conversions > 0 || recent.cost <= 0) continue;
    const stake = r2(recent.cost / ctx.params.windowDays * M);
    if (stake < ctx.params.minMonthlyValue) continue; // too little spend to be worth a card today
    out.candidates.push({
      id: `tracking_missing:${c.id}`, kind: 'tracking_missing', cls: 'broken', clientId: c.id, campaignId: null, term: null,
      facts: { stake, cost: r2(recent.cost), clicks: recent.clicks, days: ctx.params.windowDays, from, to: y, longFrom, conversions: 0, actions: actions.length, primaryEnabled,
        secondaryEnabled: actions.filter((a) => !a.primary && a.status === 'enabled').length, primaryOff: actions.filter((a) => a.primary && a.status !== 'enabled').length },
      evidence: [
        tr('cost', recent.cost, 'eur', 'daily rows, all campaigns', from, y, 'sum(cost)'),
        tr('clicks', recent.clicks, 'count', 'daily rows, all campaigns', from, y, 'sum(clicks)'),
        tr('conversions', long.conversions, 'count', 'daily rows, all campaigns', longFrom, y, 'sum(conversions)'),
        tr('primary_conversion_actions', primaryEnabled, 'count', 'conversion actions', ctx.snap.asOf, ctx.snap.asOf, 'count(status = enabled and primary = true)'),
      ],
      strength: 'fact', pValue: null, action: { type: 'fix_tracking', clientId: c.id }, value: null, valueReasonKey: 'value_unknown_tracking',
      effortMin: 20, readOn: addDays(ctx.snap.asOf, 7), method: 'fact_restored', restartsLearning: false, gateOk: true,
    });
  }
  return out;
}

/** Broken: an ad was rejected and the campaign is shown much less. */
export function adsDisapproved(ctx: Ctx): CheckOut {
  const out: CheckOut = { candidates: [], refusals: [], tests: 0 };
  for (const ad of ctx.snap.ads) {
    if (ad.approval !== 'disapproved' || !ctx.sourceOk(ad.clientId)) continue;
    const y = addDays(ctx.snap.asOf, -1), recent = ctx.agg(ad.campaignId, y, y, true);
    const [from, to] = windowOf(ctx, ad.clientId), bFrom = addDays(from, -14), bTo = addDays(to, -14), base = ctx.agg(ad.campaignId, bFrom, bTo);
    if (!base.days || base.impressions <= 0) continue;
    const usual = base.impressions / base.days, drop = Math.max(0, 1 - recent.impressions / usual);
    if (drop < 0.3) continue; // the other ads still carry the campaign
    const ci = poissonInterval(base.conversions, ctx.params.intervalLevel), vpc = ctx.valuePerConv(ad.clientId, base);
    const allRejected = ctx.snap.ads.filter((a) => a.campaignId === ad.campaignId).every((a) => a.approval === 'disapproved'), lostShare = allRejected ? 1 : drop;
    const perMonth = (conv: number) => r2((conv * vpc - base.cost) / base.days * M * lostShare);
    const v = widen({ low: perMonth(ci.low), mid: perMonth(base.conversions), high: perMonth(ci.high) }, ctx.params.rangeWidth);
    const ads = ctx.snap.ads.filter((a) => a.campaignId === ad.campaignId);
    out.candidates.push({
      id: `ads_disapproved:${ad.campaignId}`, kind: 'ads_disapproved', cls: 'broken', clientId: ad.clientId, campaignId: ad.campaignId, term: null,
      facts: { topic: ad.topic ?? '', impressionsRecent: recent.impressions, impressionsUsual: r2(usual), dropPct: Math.round(drop * 100), stopped: drop >= 0.95 || ads.every((a) => a.approval === 'disapproved') ? 1 : 0,
        conversionsLost: r2(base.conversions / base.days * M * lostShare), stake: r2(base.conversions / base.days * M * lostShare * vpc), baseConv: r2(base.conversions), baseDays: base.days, baseFrom: bFrom, baseTo: bTo, isBrand: ctx.snap.campaigns.find((k) => k.id === ad.campaignId)?.role === 'brand' ? 1 : 0, adsTotal: ads.length, adsRejected: ads.filter((a) => a.approval === 'disapproved').length },
      evidence: [
        tr('ad_approval', 'disapproved', 'text', 'ads', ctx.snap.asOf, ctx.snap.asOf, 'approval status of the ad'),
        tr('impressions_per_day', recent.impressions, 'count', 'daily rows, this campaign', y, y, 'impressions yesterday'),
        tr('impressions_per_day_usual', usual, 'count', 'daily rows, this campaign', bFrom, bTo, 'sum(impressions) ÷ days'),
        tr('conversions', base.conversions, 'count', 'daily rows, this campaign', bFrom, bTo, 'sum(conversions)'),
      ],
      strength: 'fact', pValue: null, action: { type: 'fix_ads', campaignId: ad.campaignId },
      value: null, valueReasonKey: 'value_not_estimated',
      effortMin: 20, readOn: addDays(ctx.snap.asOf, 3), method: 'fact_restored', restartsLearning: false, gateOk: true,
    });
  }
  return out;
}

/** Broken: the month is heading well over the agreed budget after a jump in one campaign's spend. */
export function budgetOverpace(ctx: Ctx): CheckOut {
  const out: CheckOut = { candidates: [], refusals: [], tests: 0 };
  for (const c of ctx.snap.clients) {
    const g = ctx.goals.get(c.id); if (!g || !ctx.sourceOk(c.id)) continue;
    const y = addDays(ctx.snap.asOf, -1);
    const run = ctx.aggClient(c.id, addDays(y, -6), y, true); if (run.days < 7) continue;
    const mtd = ctx.aggClient(c.id, monthStart(ctx.snap.asOf), y, true);
    const first = ctx.snap.asOf.slice(8) === '01', dayOfMonth = Number(ctx.snap.asOf.slice(8));
    const remaining = daysInMonth(ctx.snap.asOf) - Number(ctx.snap.asOf.slice(8)) + 1;
    const projected = (first ? 0 : mtd.cost) + (run.cost / 7) * remaining;
    const monthlyRunRate = (run.cost / 7) * M;
    if (projected <= g.monthlyBudget * ctx.params.overPlanFactor || monthlyRunRate <= g.monthlyBudget * ctx.params.overPlanFactor) continue;
    const camps = ctx.campaignsByClient.get(c.id) ?? [];
    let best: { id: string; jump: number; before: number; now: number } | null = null;
    for (const k of camps) {
      if (ctx.ownRaises.has(k.id)) continue; // never undo the desk's own approved raise: look for the weakest place to trim instead
      const now = ctx.agg(k.id, addDays(y, -6), y, true).cost / 7, b = ctx.agg(k.id, addDays(y, -41), addDays(y, -14), true);
      const before = b.days ? b.cost / b.days : 0;
      if (!best || now - before > best.jump) best = { id: k.id, jump: now - before, before, now };
    }
    if (!best || best.jump <= 0) continue;
    const camp = camps.find((k) => k.id === best!.id)!;
    const change = ctx.snap.changes.filter((ch) => ch.campaignId === camp.id && ch.resource === 'campaign_budget').sort((a, b) => a.date.localeCompare(b.date)).pop();
    const oldAmt = Number(change?.oldValue), newAmt = Number(change?.newValue);
    const raisedOnRecord = !!change && Number.isFinite(oldAmt) && Number.isFinite(newAmt) && oldAmt > 0 && newAmt > oldAmt && change.date >= addDays(y, -29); // never "back to €0" from a missing old amount
    // in the first days of a month there is too little of it to project from, unless someone raised a budget (that is a fact)
    if (dayOfMonth <= 3 && !raisedOnRecord) continue;
    // spend since the change if one is on record (the 7-day mean would mix days before and after it)
    let spendNow = best.now;
    if (raisedOnRecord) { const a = ctx.agg(camp.id, change!.date, y, true); if (a.days >= 2) spendNow = a.cost / a.days; }
    const newBudget = Math.max(1, Math.round(raisedOnRecord ? Number(change!.oldValue) : best.before * 1.2));
    // project the month at the pace since the change, not at a 7-day mean that mixes days before and after it
    const projectedNow = raisedOnRecord ? (first ? 0 : mtd.cost) + (run.cost / 7 - best.now + spendNow) * remaining : projected;
    // Is the jump beyond chance? Clicks this week against the earlier weekly level, as an over-dispersed count
    // (variance inflated for day-to-day demand swings), not a normal approximation.
    const weeks: number[] = [], wClicks: number[] = [];
    for (let w = 2; w <= 9; w++) { const a = ctx.agg(camp.id, addDays(y, -6 - 7 * w), addDays(y, -7 * w), true); if (a.days === 7) { weeks.push(a.cost); wClicks.push(a.clicks); } }
    const clicksNow = ctx.agg(camp.id, addDays(y, -6), y, true).clicks, mu = wClicks.length ? sum(wClicks) / wClicks.length : 0;
    const spread = Math.max(1.4826 * mad(wClicks), Math.sqrt(mu * (1 + mu / 25)), 0.08 * mu, 1);
    const z = wClicks.length >= 4 ? (clicksNow - mu) / spread : 0; out.tests++;
    // After the step the campaign is expected to spend what it spent before the jump, or the new budget if that is lower:
    // a budget is a ceiling, not a forecast (it spent less than this same ceiling before).
    const afterDay = Math.min(newBudget, best.before > 0 ? best.before : newBudget);
    const savedDay = Math.max(0, spendNow - afterDay), share = spendNow > 0 ? savedDay / spendNow : 0;
    const lag = ctx.lagDays(c.id), jumpFrom = raisedOnRecord ? change!.date : addDays(y, -13);
    const sFrom = jumpFrom, sTo = addDays(y, -Math.min(lag, Math.max(0, dayDiff(y, jumpFrom) - 2))), recent = ctx.agg(camp.id, sFrom, sTo);
    const vpc = ctx.valuePerConv(c.id, recent);
    const ci = poissonInterval(recent.conversions, ctx.params.intervalLevel);
    const spendRecent = recent.days ? recent.cost / recent.days : spendNow; // results are taken from the same days as the spend they belong to
    const net = (convRecent: number) => r2((savedDay - share * (convRecent / Math.max(1, recent.days)) * (spendNow / Math.max(spendRecent, 1e-9)) * vpc) * M);
    const v = widen({ low: net(ci.high), mid: net(recent.conversions), high: net(ci.low) }, ctx.params.rangeWidth);
    // without a budget change on record, the jump must be large, far beyond chance, and the new budget must actually bind
    const prevWeek = ctx.agg(camp.id, addDays(y, -13), addDays(y, -7), true).cost / 7; // a single busy week (a promotion) is not a broken budget
    const jumpOk = raisedOnRecord ? spendNow >= 1.3 * best.before : prevWeek >= 1.3 * best.before && z >= ctx.params.spendJumpZ + 1 && best.now >= 1.5 * best.before && median(weeks) > 0;
    if (!jumpOk || savedDay <= 0 || newBudget >= spendNow) {
      out.refusals.push({ clientId: c.id, campaignId: camp.id, check: 'budget_overpace', reasonKey: 'over_plan_but_efficient', facts: { projected: r2(projected), plan: g.monthlyBudget } });
      continue;
    }
    const spentSoFar = first ? 0 : mtd.cost, othersDay = Math.max(0, run.cost / 7 - best.now);
    const wk = ctx.aggClient(c.id, addDays(y, -6), y, true), earlier = ctx.aggClient(c.id, addDays(y, -62), addDays(y, -7), true);
    const silentWeek = wk.conversions === 0 && wk.clicks >= 20 && earlier.conversions > 0;
    const earning = !(vpc > 0) || v.low <= 0 || silentWeek;
    out.candidates.push({
      id: `budget_overpace:${camp.id}`, kind: 'budget_overpace', cls: 'broken', clientId: c.id, campaignId: camp.id, term: null,
      facts: { stake: r2(Math.max(0, projectedNow - g.monthlyBudget)), projected: r2(projectedNow), plan: g.monthlyBudget, overBy: r2(projectedNow - g.monthlyBudget), overPct: Math.round((projectedNow / g.monthlyBudget - 1) * 100), daysSinceChange: raisedOnRecord ? dayDiff(y, change!.date) + 1 : 0, spendNow: r2(spendNow), spendBefore: r2(best.before),
        budgetNow: camp.dailyBudget, budgetNew: newBudget, changedOn: raisedOnRecord ? change!.date : '', budgetOld: raisedOnRecord ? Number(change!.oldValue) : 0, mayBeEarning: earning ? 1 : 0,
        // late in the month the overspend can no longer be won back: the card then says so and the step protects next month
        daysLeft: remaining, canStillSave: r2(Math.min(projectedNow - g.monthlyBudget, savedDay * remaining)),
        // where the month ends AFTER the step, and what daily spend of this campaign would land exactly on the agreed budget
        monthAfter: r2(spentSoFar + (othersDay + afterDay) * remaining), monthAfterCap: r2(spentSoFar + (othersDay + newBudget) * remaining),
        monthJustStarted: dayOfMonth <= 3 ? 1 : 0, stillOverLow: r2(Math.max(0, spentSoFar + (othersDay + afterDay) * remaining - g.monthlyBudget)), stillOver: r2(Math.max(0, spentSoFar + (othersDay + newBudget) * remaining - g.monthlyBudget)), isBrand: camp.role === 'brand' ? 1 : 0,
        othersDay: r2(othersDay), landPerDay: r2(Math.max(0, (g.monthlyBudget - spentSoFar - othersDay * remaining) / remaining)), spentSoFar: r2(spentSoFar),
        // "too late" is said only when it is true: the agreed budget is already spent
        tooLate: spentSoFar >= g.monthlyBudget ? 1 : 0,
        // no result counted for the whole client in the last week although earlier weeks had some: results cannot be read at all
        ...(silentWeek ? { countingBroken: 1 } : {}) },
      evidence: [
        tr('month_projected_spend', projectedNow, 'eur', 'daily rows, all campaigns', first || (!raisedOnRecord && dayOfMonth <= 3) ? addDays(y, -6) : monthStart(ctx.snap.asOf), y, raisedOnRecord && first ? 'forecast for the month that has just started, nothing of it spent yet: (daily spend of the other campaigns + this campaign\'s daily spend since its budget change) × days in the month' : raisedOnRecord ? 'spend so far this month + (daily spend of the other campaigns + this campaign\'s daily spend since its budget change) × days left' : dayOfMonth <= 3 ? 'forecast for the month that has just started: daily spend of the last 7 days × days in the month' : 'spend so far this month + (spend of last 7 days ÷ 7) × days left'),
        tr('month_plan', g.monthlyBudget, 'eur', 'media plan', monthStart(ctx.snap.asOf), monthStart(ctx.snap.asOf), 'monthly budget in the plan'),
        tr('spend_per_day_now', spendNow, 'eur', 'daily rows, this campaign', raisedOnRecord ? change!.date : addDays(y, -6), y, 'sum(cost) ÷ days'),
        tr('spend_per_day_before', best.before, 'eur', 'daily rows, this campaign', addDays(y, -41), addDays(y, -14), 'sum(cost) ÷ days'),
        tr('conversions', recent.conversions, 'count', 'daily rows, this campaign', sFrom, sTo, 'sum(conversions)'),
      ],
      strength: raisedOnRecord ? 'fact' : 'strong', pValue: null, action: { type: 'set_budget', campaignId: camp.id, dailyBudget: newBudget },
      value: earning ? null : v, valueReasonKey: earning ? 'value_plan_breach' : null, effortMin: 5, readOn: addDays(ctx.snap.asOf, 3), method: 'fact_restored', restartsLearning: false, gateOk: true, // a pacing fix is checked within days, as the card says: did the daily spend come down to the new budget
    });
  }
  return out;
}

/** Opportunity: a campaign that beats the goal is held back by its daily budget. */
export function budgetLimitedWinner(ctx: Ctx): CheckOut {
  const out: CheckOut = { candidates: [], refusals: [], tests: 0 };
  for (const k of ctx.snap.campaigns) {
    const g = ctx.goals.get(k.clientId); if (!g || k.status !== 'enabled' || !ctx.sourceOk(k.clientId)) continue;
    let [from, to] = windowOf(ctx, k.clientId), a = ctx.agg(k.id, from, to);
    if (a.days < ctx.params.windowDays - 7 || a.lostIsBudget < ctx.params.lostBudgetShareMin) continue;
    for (const span of [56, 84]) { // look as far back as the budget kept binding: more data, tighter range
      const f2 = addDays(to, -span + 1), a2 = ctx.agg(k.id, f2, to);
      if (a2.days >= span - 14 && a2.lostIsBudget >= ctx.params.lostBudgetShareMin) { from = f2; a = a2; }
    }
    if (k.learning) { out.refusals.push({ clientId: k.clientId, campaignId: k.id, check: 'budget_limited_winner', reasonKey: 'learning', facts: {} }); continue; }
    const last28 = ctx.agg(k.id, addDays(to, -27), to, true);
    if (!last28.days || last28.cost / last28.days < 0.9 * k.dailyBudget) continue; // spend is not at the cap: the budget is not what holds it back
    const vpc = ctx.valuePerConv(k.clientId, a);
    if (!(vpc > 0) || a.conversions < ctx.params.minConvCompare) {
      out.refusals.push({ clientId: k.clientId, campaignId: k.id, check: 'budget_limited_winner', reasonKey: 'too_few_conversions', facts: { conversions: a.conversions, need: ctx.params.minConvCompare, lost: r2(a.lostIsBudget) } });
      continue;
    }
    // "beats the goal": chance of this many or more results if the campaign were exactly at the goal
    const shop = g.kind === 'roas';
    const p = persistentP(ctx, k.id, to, Math.max(8, Math.round(a.days / 7)), shop ? g.target : 1 / vpc, shop, 'high').p; out.tests++; // at least 8 weeks, so week-to-week variation can be seen
    const step = Math.min(ctx.params.budgetStepMax, a.lostIsBudget / (1 - a.lostIsBudget));
    const raised = k.dailyBudget * (1 + step), newBudget = k.dailyBudget < 20 ? Math.round(raised * 10) / 10 : Math.round(raised);
    if (newBudget <= k.dailyBudget) continue;
    const extraCost = (newBudget - k.dailyBudget) * M;
    const y = addDays(ctx.snap.asOf, -1), runRate = ctx.aggClient(k.clientId, addDays(y, -6), y, true).cost / 7 * M;
    if (runRate + extraCost > g.monthlyBudget * 0.95) { // keep a twentieth of the plan free: a week of run-rate is only a forecast
      out.refusals.push({ clientId: k.clientId, campaignId: k.id, check: 'budget_limited_winner', reasonKey: 'would_exceed_plan', facts: { runRate: r2(runRate), extra: r2(extraCost), plan: g.monthlyBudget } });
      continue;
    }
    const ci = poissonInterval(a.conversions, ctx.params.intervalLevel);
    // picked for looking good, so partly lucky: value the extra results at a rate shrunk toward the client's usual
    const cl = ctx.aggClient(k.clientId, from, to), clientRate = cl.clicks > 0 ? cl.conversions / cl.clicks : 0;
    const shrunk = a.clicks > 0 ? shrinkRate(a.conversions, a.clicks, clientRate, ctx.params.shrinkClicks) * a.clicks : a.conversions;
    const drop = Math.max(0, a.conversions - shrunk);
    const net = (conv: number, eff: number) => r2(extraCost * ((conv * vpc / a.cost) * eff - 1));
    const effMid = (ctx.params.marginalEffLow + ctx.params.marginalEffHigh) / 2;
    const v = widen({ low: net(Math.max(0, ci.low - drop / 2), ctx.params.marginalEffLow), mid: net(a.conversions - drop / 2, effMid), high: net(ci.high, ctx.params.marginalEffHigh) }, ctx.params.rangeWidth);
    const gateOk = v.low > 0; // no action unless it pays even at the cautious end of every assumption
    const goalNow = g.kind === 'cpa' ? a.cost / a.conversions : a.convValue / a.cost;
    const gi = cpaInterval(a.cost, a.conversions, ctx.params.intervalLevel);
    out.candidates.push({
      id: `budget_limited_winner:${k.id}`, kind: 'budget_limited_winner', cls: 'opportunity', clientId: k.clientId, campaignId: k.id, term: null,
      facts: { spendDay: r2(last28.cost / last28.days), lost: r2(a.lostIsBudget), goalNow: r2(goalNow), cpaLow: r2(gi.low), cpaHigh: r2(gi.high), target: g.target, goalKind: g.kind, budgetNow: k.dailyBudget, budgetNew: newBudget, conversions: a.conversions, cost: r2(a.cost), extraCost: r2(extraCost), effLowPct: Math.round(ctx.params.marginalEffLow * 100),
        days: a.days, runRate: r2(runRate), plan: g.monthlyBudget, afterRaise: r2(runRate + extraCost) },
      evidence: [
        tr('lost_to_budget', a.lostIsBudget, 'share', 'daily rows, this campaign', from, to, 'mean(share of searches missed because the daily budget ran out)'),
        tr(g.kind === 'cpa' ? 'cost_per_conversion' : 'revenue_per_cost', goalNow, g.kind === 'cpa' ? 'eur' : 'ratio', 'daily rows, this campaign', from, to, g.kind === 'cpa' ? 'sum(cost) ÷ sum(conversions)' : 'sum(conversion value) ÷ sum(cost)'),
        tr('conversions', a.conversions, 'count', 'daily rows, this campaign', from, to, 'sum(conversions)'),
        tr('cost', a.cost, 'eur', 'daily rows, this campaign', from, to, 'sum(cost)'),
        tr('month_run_rate_after', runRate + extraCost, 'eur', 'daily rows, all campaigns; media plan', addDays(y, -6), y, '(spend of last 7 days ÷ 7) × 30.4 + extra budget × 30.4'),
      ],
      strength: p < 0.001 ? 'strong' : 'moderate', pValue: p, action: { type: 'set_budget', campaignId: k.id, dailyBudget: newBudget },
      value: v, valueReasonKey: null, effortMin: 5, readOn: readOn(ctx, k.clientId), method: 'pre_post_with_control', restartsLearning: false, gateOk,
    });
  }
  return out;
}

/** Words that show the searcher wants to buy or enquire. Zero results on such a search points at the page or the offer, not at the search. */
const BUYING = /(^|\s)(price|prices|buy|order|shop|cost|quote|offer|book|цена|цени|купи|поръчай|поръчка|оферта|магазин)(\s|$)/i;

/** Opportunity: a search term keeps costing money and has never led to a conversion. */
export function wastedSearchTerm(ctx: Ctx): CheckOut {
  const out: CheckOut = { candidates: [], refusals: [], tests: 0 };
  const byCamp = new Map<string, typeof ctx.snap.searchTerms>();
  for (const t of ctx.snap.searchTerms) { let a = byCamp.get(t.campaignId); if (!a) byCamp.set(t.campaignId, a = []); a.push(t); }
  for (const [campId, terms] of byCamp) {
    const clientId = terms[0]!.clientId; if (!ctx.sourceOk(clientId) || !ctx.goals.get(clientId)) continue;
    const clientTerms = ctx.snap.searchTerms.filter((t) => t.clientId === clientId);
    const cClicks = sum(clientTerms.map((t) => t.clicks)), cConv = sum(clientTerms.map((t) => t.conversions));
    if (cConv === 0) continue; // nothing to compare against (or tracking is down)
    const clientRate = cConv / cClicks;
    const role = ctx.snap.campaigns.find((k) => k.id === campId)?.role ?? 'unknown';
    const brandWords = (ctx.client(clientId).brandTerms ?? []).map((w) => w.toLowerCase()).filter((w) => w.length >= 3);
    // usual rate = the campaign's OTHER searches, shrunk toward the client's rate
    for (const t of terms) {
      const rest = terms.filter((x) => x !== t && !(x.conversions === 0 && x.clicks >= 20)), p0 = shrinkRate(sum(rest.map((x) => x.conversions)), sum(rest.map((x) => x.clicks)), clientRate, 200);
      out.tests++; // every term of the campaign is part of the family of comparisons
      if (t.conversions > 0 || t.clicks < 20) continue;
      // A search for the client by name (any search in the own-name campaign, or one containing a brand word from the plan)
      // is usually an existing customer finding the site. Blocking it gives up the client's place on its own name, and the
      // query may be picked up elsewhere at a higher price. That is the account lead's decision, never a routine step.
      if (role === 'brand' || brandWords.some((w) => t.term.toLowerCase().includes(w))) { { out.refusals.push({ clientId, campaignId: campId, check: 'wasted_search_term', reasonKey: 'brand_term', facts: { term: t.term, clicks: t.clicks } }); } continue; }
      if (BUYING.test(t.term)) { if (Math.pow(1 - p0 * ctx.params.termNullFactor, t.clicks) < ctx.params.termMaxP) out.refusals.push({ clientId, campaignId: campId, check: 'wasted_search_term', reasonKey: 'buying_intent', facts: { term: t.term, clicks: t.clicks } }); continue; }
      // Terms differ naturally. To call one wasted it must be clearly worse than a share of the usual rate,
      // not merely below average: p = chance of zero conversions if it converted at that reduced rate.
      const p = Math.pow(1 - p0 * ctx.params.termNullFactor, t.clicks);
      const days = dayDiff(t.to, t.from) + 1, costMonth = t.cost / days * M;
      const upper = wilson(0, t.clicks, ctx.params.intervalLevel).high;
      const all = ctx.agg(campId, t.from, t.to), vpc = ctx.valuePerConv(clientId, all);
      if (!(vpc > 0)) continue;
      const lostAtWorst = Math.min(upper, p0) * t.clicks / days * M * vpc;
      const ck = poissonInterval(t.clicks, ctx.params.intervalLevel);
      // next month's demand for this search is not last quarter's: widen by how much the client's weekly spend moves (never less than the usual swing)
      const wk: number[] = []; for (let w = 0; w < 8; w++) { const x = ctx.aggClient(clientId, addDays(t.to, -6 - 7 * w), addDays(t.to, -7 * w), true); if (x.days === 7) wk.push(x.cost); }
      const wm = wk.length ? sum(wk) / wk.length : 0, cvD = Math.max(ctx.params.minWeeklyCv, wk.length > 2 && wm > 0 ? Math.sqrt(sum(wk.map((x) => (x - wm) ** 2)) / (wk.length - 1)) / wm : 0), zD = 1.645 * cvD;
      const v = widen({ low: r2(costMonth * ck.low / t.clicks * Math.max(0, 1 - zD) - lostAtWorst), mid: r2(costMonth - lostAtWorst / 2), high: r2(costMonth * ck.high / t.clicks * (1 + zD)) }, ctx.params.rangeWidth);
      out.candidates.push({
        id: `wasted_search_term:${campId}:${t.term}`, kind: 'wasted_search_term', cls: 'opportunity', clientId, campaignId: campId, term: t.term,
        facts: { term: t.term, clicks: t.clicks, cost: r2(t.cost), days, usualPer100: r2(p0 * 100), expected: Math.round(p0 * t.clicks), expectedReduced: Math.round(p0 * ctx.params.termNullFactor * t.clicks), weakerPct: Math.round((1 - ctx.params.termNullFactor) * 100), costMonth: r2(costMonth) },
        evidence: [
          tr('term_clicks', t.clicks, 'count', 'search terms, this campaign', t.from, t.to, 'sum(clicks) for this search term'),
          tr('term_cost', t.cost, 'eur', 'search terms, this campaign', t.from, t.to, 'sum(cost) for this search term'),
          tr('term_conversions', 0, 'count', 'search terms, this campaign', t.from, t.to, 'sum(conversions) for this search term'),
          tr('expected_gain', v.mid, 'eur', 'search terms, this campaign; daily rows, this client', t.from, t.to, 'monthly cost of this search − the results it might still bring × value of one result; range from the uncertainty in clicks, results and next month\'s demand'),
          tr('usual_conversion_rate', p0, 'share', 'search terms, this campaign and client', t.from, t.to, '(conversions of the campaign\'s other searches + client rate × 200) ÷ (their clicks + 200)'),
        ],
        strength: p < 0.001 ? 'strong' : 'moderate', pValue: p, action: { type: 'add_negative', campaignId: campId, term: t.term },
        value: v, valueReasonKey: null, effortMin: 3, readOn: readOn(ctx, clientId), method: 'pre_post_with_control', restartsLearning: false, gateOk: v.low > 0, maxP: ctx.params.termMaxP,
      });
    }
  }
  return out;
}

/** Opportunity: a campaign costs clearly more per result than the goal allows. Proposed fix: a bid target at the goal. */
export function campaignOverTarget(ctx: Ctx): CheckOut {
  const out: CheckOut = { candidates: [], refusals: [], tests: 0 };
  for (const k of ctx.snap.campaigns) {
    const g = ctx.goals.get(k.clientId); if (!g || k.status !== 'enabled' || !ctx.sourceOk(k.clientId) || k.bidTarget !== null) continue;
    const to = ctx.safeEnd(k.clientId); let from = addDays(to, -83), a = ctx.agg(k.id, from, to);
    if (a.days < 70) { from = addDays(to, -55); a = ctx.agg(k.id, from, to); }
    if (a.days < 49 || a.cost <= 0) continue;
    const vpc = ctx.valuePerConv(k.clientId, a);
    if (!(vpc > 0)) { // a shop with too few orders to know what one order is worth: say so instead of staying silent
      if (g.kind === 'roas' && a.convValue / a.cost < g.target / ctx.params.overTargetFactor) out.refusals.push({ clientId: k.clientId, campaignId: k.id, check: 'campaign_over_target', reasonKey: 'too_few_conversions', facts: { conversions: a.conversions, need: 10 } });
      continue;
    }
    const shouldHave = a.cost / vpc, allowed = shouldHave / ctx.params.overTargetFactor; // results it should have produced, with tolerance
    const point = shouldHave / Math.max(a.conversions, 0.5); // how many times over the allowed cost
    if (shouldHave < ctx.params.minConvCompare) { // too little spend to expect enough results for a fair judgement
      if (point > ctx.params.overTargetFactor) out.refusals.push({ clientId: k.clientId, campaignId: k.id, check: 'campaign_over_target', reasonKey: 'too_few_conversions', facts: { conversions: a.conversions, need: ctx.params.minConvCompare } });
      continue;
    }
    const shop = g.kind === 'roas';
    const p = persistentP(ctx, k.id, to, Math.round(a.days / 7), shop ? g.target / ctx.params.overTargetFactor : 1 / (vpc * ctx.params.overTargetFactor), shop, 'low').p; out.tests++;
    void allowed;
    if (k.learning) { if (point > ctx.params.overTargetFactor) out.refusals.push({ clientId: k.clientId, campaignId: k.id, check: 'campaign_over_target', reasonKey: 'learning', facts: {} }); continue; }
    const ci = poissonInterval(a.conversions, ctx.params.intervalLevel);
    // A campaign picked for looking bad is partly unlucky (regression to the mean): add back the shrinkage toward the client's rate.
    const cl = ctx.aggClient(k.clientId, from, to), clientRate = cl.clicks > 0 ? cl.conversions / cl.clicks : 0;
    const lift = a.clicks > 0 ? Math.max(0, shrinkRate(a.conversions, a.clicks, clientRate, ctx.params.shrinkClicks) * a.clicks - a.conversions) : 0;
    // The target is set one step (15%) better than what the campaign achieves today, never straight at the goal:
    // a target far from reality makes automated bidding stop showing the ads.
    const step = ctx.params.targetStep, r = 1 - step;
    const actual = g.kind === 'cpa' ? a.cost / Math.max(a.conversions, 0.5) : a.convValue / a.cost;
    const newTarget = g.kind === 'cpa' ? Math.max(g.target, r2(actual * r)) : Math.min(g.target, r2(actual / r));
    // Expected effect: bids and volume scale by r = target ÷ the campaign's TRUE cost per result, so cost by r² and
    // results by r. The true cost is uncertain (few results), so r is too: if the campaign is really better than it
    // looked, the new target changes little (r near 1); if worse, it changes more.
    const gainAt = (trueConv: number) => {
      const rr = g.kind === 'cpa' ? Math.min(1, newTarget / (a.cost / Math.max(trueConv, 0.5))) : Math.min(1, ((trueConv * (a.convValue / Math.max(a.conversions, 0.5))) / a.cost) / newTarget);
      const rc = Math.max(0.1, rr);
      return r2(((trueConv * rc * vpc - a.cost * rc * rc) - (trueConv * vpc - a.cost)) / a.days * M);
    };
    const pts = [gainAt(ci.low), gainAt(a.conversions), gainAt(a.conversions + lift), gainAt(ci.high + lift)];
    const v = widen({ low: Math.min(...pts), mid: gainAt(a.conversions + lift / 2), high: Math.max(...pts) }, ctx.params.rangeWidth);
    const gi = cpaInterval(a.cost, a.conversions, ctx.params.intervalLevel);
    const cand: Proposal = {
      id: `campaign_over_target:${k.id}`, kind: 'campaign_over_target', cls: 'opportunity', clientId: k.clientId, campaignId: k.id, term: null,
      facts: { goalKind: g.kind, target: g.target, newTarget, newTargetPct: Math.round(newTarget * 100), stepPct: Math.round((g.kind === 'cpa' ? step : step / (1 - step)) * 100), cpa: a.conversions > 0 ? r2(a.cost / a.conversions) : 0, cpaLow: r2(gi.low), cpaHigh: Number.isFinite(gi.high) ? r2(gi.high) : 0,
        roas: a.cost > 0 ? r2(a.convValue / a.cost) : 0, conversions: a.conversions, cost: r2(a.cost), days: a.days, spendDay: r2(a.cost / a.days), shouldHave: Math.round(shouldHave), timesOver: r2(point) },
      evidence: [
        tr('cost', a.cost, 'eur', 'daily rows, this campaign', from, to, 'sum(cost)'),
        tr('conversions', a.conversions, 'count', 'daily rows, this campaign', from, to, 'sum(conversions)'),
        tr('conversions_needed_at_goal', shouldHave, 'count', 'daily rows, this campaign; media plan', from, to, 'sum(cost) ÷ value of one result at the goal'),
        tr('expected_gain', v.mid, 'eur', 'daily rows, this campaign', from, to, 'per month: (results × value of one result − cost) after bids scale to the new target, minus the same today; range from the uncertainty in the true cost per result'),
        tr('new_bid_target', newTarget, g.kind === 'cpa' ? 'eur' : 'ratio', 'daily rows, this campaign', from, to, g.kind === 'cpa' ? 'cost per result today × (1 − step), not below the goal' : 'sales per €1 today ÷ (1 − step), not above the goal'),
      ],
      strength: p < 0.001 ? 'strong' : 'moderate', pValue: p, action: { type: 'set_target', campaignId: k.id, target: newTarget },
      value: v, valueReasonKey: null, effortMin: 10, readOn: readOn(ctx, k.clientId, 7), method: 'pre_post_with_control', restartsLearning: true, gateOk: v.low >= 0 && v.mid > 0, // if the campaign is really better than it looked, the new target changes nothing: it cannot hurt
    };
    const significant = p < ctx.params.maxP;
    if (significant && k.role === 'brand') { out.refusals.push({ clientId: k.clientId, campaignId: k.id, check: 'campaign_over_target', reasonKey: 'brand_needs_lead', facts: { timesOver: r2(point) } }); continue; }
    if (significant && shouldHave < ctx.params.minConvForTarget) { out.refusals.push({ clientId: k.clientId, campaignId: k.id, check: 'campaign_over_target', reasonKey: 'too_few_for_target', facts: { conversions: a.conversions, need: ctx.params.minConvForTarget, timesOver: r2(point) } }); continue; }
    out.candidates.push(cand);
    if (p >= ctx.params.maxP && point > ctx.params.overTargetFactor) {
      out.refusals.push({ clientId: k.clientId, campaignId: k.id, check: 'campaign_over_target', reasonKey: 'within_noise', facts: { conversions: a.conversions, shouldHave: r2(shouldHave), days: a.days } });
    }
  }
  return out;
}

export const ALL_CHECKS = [trackingStopped, trackingMissing, adsDisapproved, budgetOverpace, budgetLimitedWinner, wastedSearchTerm, campaignOverTarget];
