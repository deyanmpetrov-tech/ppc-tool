/**
 * Deterministic engine: snapshot + goals + parameters -> candidates, refusals, client summaries.
 * No randomness, no model, no I/O. The same inputs always give the same output.
 */
import { Snapshot, Goal, addDays, daysInMonth } from '../schema/index';
import { benjaminiHochberg, cpaInterval, normalQuantile, sum } from '../stats/core';
import { ALL_CHECKS } from '../checks/index';
import { buildContext, monthStart, type Masks } from './context';
import { PARAMS_VERSION, type Params } from './params';
import type { EngineResult, Proposal, Refusal, ClientSummary } from './types';

export function runEngine(snapshotIn: unknown, goalsIn: unknown, params: Params, masks: Masks = {}, ownRaises: ReadonlySet<string> = new Set()): EngineResult {
  const snap = Snapshot.parse(snapshotIn);
  const goals = Goal.array().parse(goalsIn);
  const ctx = buildContext(snap, goals, params, masks, ownRaises);
  const refusals: Refusal[] = []; let tests = 0; const raw: Proposal[] = [];
  for (const s of snap.sources) if (!s.ok) refusals.push({ clientId: s.clientId, campaignId: null, check: 'source', reasonKey: 'source_failed', facts: { source: s.source, note: s.note } });
  for (const c of snap.clients) if (!ctx.goals.get(c.id)) refusals.push({ clientId: c.id, campaignId: null, check: 'goal', reasonKey: 'no_goal', facts: {} });
  const family = new Map<string, number>();
  for (const check of ALL_CHECKS) { const o = check(ctx); raw.push(...o.candidates); refusals.push(...o.refusals); tests += o.tests; for (const c of o.candidates) family.set(c.kind, o.tests); }

  // While tracking is down for a client, performance checks on that client cannot be trusted.
  const trackingDown = new Set(raw.filter((p) => p.kind === 'tracking_stopped' || p.kind === 'tracking_missing').map((p) => p.clientId));
  // Cards must know about each other: an overspend card in an account whose counting is broken cannot read results at all.
  const yday = addDays(snap.asOf, -1);
  for (const p of raw) if (p.kind === 'budget_overpace' && (trackingDown.has(p.clientId) || ctx.masked(p.clientId, yday))) { p.facts.countingBroken = 1; p.value = null; p.valueReasonKey = 'value_plan_breach'; }
  for (const p of raw) if (p.kind === 'ads_disapproved' && trackingDown.has(p.clientId)) p.facts.countingBroken = 1;
  for (const p of raw) if (p.kind === 'tracking_stopped' && raw.some((o) => o.kind === 'budget_overpace' && o.clientId === p.clientId)) p.facts.overspendToo = 1;
  const afterTracking = raw.filter((p) => {
    if (p.cls === 'broken' || !trackingDown.has(p.clientId)) return true;
    refusals.push({ clientId: p.clientId, campaignId: p.campaignId, check: p.kind, reasonKey: 'tracking_broken', facts: {} }); return false;
  });
  // False-discovery control per kind of check, over EVERY comparison that check made in this run
  // (most never become candidates and count as p = 1). Benjamini–Hochberg 1995.
  const stat = afterTracking.filter((p) => p.pValue !== null && p.cls === 'opportunity');
  const passed = new Set<string>();
  // Families: each kind of check; search terms additionally per client (a client's term report is one family).
  const famKey = (p: Proposal) => (p.kind === 'wasted_search_term' ? `${p.kind}|${p.clientId}` : p.kind);
  const termsPerClient = new Map<string, number>();
  for (const t of snap.searchTerms) termsPerClient.set(t.clientId, (termsPerClient.get(t.clientId) ?? 0) + 1);
  for (const key of new Set(stat.map(famKey))) {
    const group = stat.filter((p) => famKey(p) === key), kind = group[0]!.kind;
    const size = kind === 'wasted_search_term' ? termsPerClient.get(group[0]!.clientId) ?? 0 : family.get(kind) ?? 0;
    const m = Math.max(group.length, size);
    const padded = [...group.map((p) => p.pValue!), ...new Array<number>(m - group.length).fill(1)];
    const keep = benjaminiHochberg(padded, params.fdrQ);
    group.forEach((p, i) => { if (keep[i] && p.pValue! <= (p.maxP ?? params.maxP)) passed.add(p.id); });
  }
  // "The numbers point that way" is said only when they do: the campaign's own figure is past the line it would be
  // judged against. A healthy campaign is never listed as a near-miss.
  const pointsThatWay = (p: Proposal) => {
    const f = p.facts;
    if (p.kind === 'campaign_over_target') return Number(f.timesOver) > params.overTargetFactor;
    if (p.kind === 'budget_limited_winner') return f.goalKind === 'roas' ? Number(f.goalNow) > Number(f.target) : Number(f.goalNow) < Number(f.target);
    return true; // a search with clicks and no results, a jump in spend: the direction is in the facts themselves
  };
  const candidates: Proposal[] = [];
  for (const p of afterTracking) {
    if (p.cls === 'opportunity' && p.pValue !== null && !passed.has(p.id)) {
      if (pointsThatWay(p) && !refusals.some((r) => r.campaignId === p.campaignId && r.check === p.kind)) refusals.push({ clientId: p.clientId, campaignId: p.campaignId, check: p.kind, reasonKey: 'within_noise', facts: { ...(p.term ? { term: p.term } : {}), clicks: p.facts.clicks ?? 0, conversions: p.facts.conversions ?? 0 } });
      continue;
    }
    if (p.cls === 'opportunity' && p.value && p.value.mid < params.minMonthlyValue) {
      refusals.push({ clientId: p.clientId, campaignId: p.campaignId, check: p.kind, reasonKey: 'value_too_small', facts: { ...(p.term ? { term: p.term } : {}), value: p.value.mid, min: params.minMonthlyValue } }); continue;
    }
    if (p.cls === 'opportunity' && !p.gateOk) {
      if (pointsThatWay(p)) refusals.push({ clientId: p.clientId, campaignId: p.campaignId, check: p.kind, reasonKey: 'within_noise', facts: { ...(p.term ? { term: p.term } : {}), valueLow: p.value?.low ?? 0, valueHigh: p.value?.high ?? 0 } }); continue;
    }
    candidates.push(p);
  }
  // refusals for candidates that passed are dropped (a passed candidate is not a refusal)
  const passedKeys = new Set(candidates.map((p) => `${p.kind}:${p.campaignId}`));
  const cleanRefusals = refusals.filter((r) => !(r.reasonKey === 'within_noise' && passedKeys.has(`${r.check}:${r.campaignId}`)));

  const withTerm = new Set(candidates.filter((p) => p.kind === 'wasted_search_term').map((p) => p.campaignId));
  for (let i = candidates.length - 1; i >= 0; i--) { const p = candidates[i]!; if (p.kind === 'campaign_over_target' && withTerm.has(p.campaignId)) { candidates.splice(i, 1); cleanRefusals.push({ clientId: p.clientId, campaignId: p.campaignId, check: p.kind, reasonKey: 'one_change_at_a_time', facts: {} }); } }
  candidates.sort(rank);
  return { asOf: snap.asOf, paramsVersion: PARAMS_VERSION, candidates, refusals: cleanRefusals, clients: summarise(ctx), stats: { tests, rows: snap.daily.length } };
}

/** Broken before suboptimal; then by expected value. Broken items with unknown value come first. */
export function rank(a: Proposal, b: Proposal): number {
  if (a.cls !== b.cls) return a.cls === 'broken' ? -1 : 1;
  // broken items: the one that costs most per month while it lasts comes first (spend now made blind, results an
  // ad no longer brings, money over the plan) — all € per month, from the facts on the card
  if (a.cls === 'broken') { const sa = Number(a.facts.stake ?? 0), sb = Number(b.facts.stake ?? 0); if (sa !== sb) return sb - sa; }
  const av = a.value ? a.value.mid : Infinity, bv = b.value ? b.value.mid : Infinity;
  if (av !== bv) return bv - av;
  return a.id < b.id ? -1 : 1;
}

/** Mean and variance of one order's value for a client, from all its days (a day with k orders has a mean whose variance is var/k). */
function orderSpread(ctx: ReturnType<typeof buildContext>, clientId: string) {
  const days = ctx.snap.daily.filter((r) => r.clientId === clientId && r.conversions > 0), byDay = new Map<string, { k: number; v: number }>();
  for (const r of days) { const d = byDay.get(r.date) ?? { k: 0, v: 0 }; d.k += r.conversions; d.v += r.convValue; byDay.set(r.date, d); }
  const xs = [...byDay.values()], K = sum(xs.map((d) => d.k)), mean = K > 0 ? sum(xs.map((d) => d.v)) / K : 0;
  const v = xs.length > 1 ? sum(xs.map((d) => d.k * (d.v / d.k - mean) ** 2)) / (xs.length - 1) : mean * mean;
  return { mean, var: Math.max(v, 0.25 * mean * mean) };
}
function summarise(ctx: ReturnType<typeof buildContext>): ClientSummary[] {
  const p = ctx.params, y = addDays(ctx.snap.asOf, -1);
  return ctx.snap.clients.map((c) => {
    const g = ctx.goals.get(c.id); const to = ctx.safeEnd(c.id), from = addDays(to, -p.windowDays + 1);
    const a = ctx.aggClient(c.id, from, to);
    const mtd = ctx.aggClient(c.id, monthStart(ctx.snap.asOf), y, true), run = ctx.aggClient(c.id, addDays(y, -6), y, true);
    const remaining = daysInMonth(ctx.snap.asOf) - Number(ctx.snap.asOf.slice(8)) + 1;
    const first = ctx.snap.asOf.slice(8) === '01';
    const base = { clientId: c.id, conversions: a.conversions, cost: Math.round(a.cost * 100) / 100, from, to,
      monthSpend: first ? 0 : Math.round(mtd.cost), monthProjected: Math.round((first ? 0 : mtd.cost) + run.cost / 7 * remaining), dataOk: ctx.sourceOk(c.id) };
    if (!g) return { ...base, goalKind: 'cpa' as const, goalTarget: 0, goalStatus: 'provisional' as const, actual: null, actualLow: null, actualHigh: null, course: 'unknown' as const, monthPlan: 0, overPct: null };
    // The range allows for chance AND for the usual week-to-week swing of the rate (quasi-Poisson: variance n·(1 + n_week·cv²)),
    // and for shops also for how much one order's value varies (compound Poisson: Var(sales) = n·E[v²]).
    const z = normalQuantile(0.5 + p.intervalLevel / 2), weeksIn = Math.max(1, a.days / 7), phi = 1 + (a.conversions / weeksIn) * p.minWeeklyCv ** 2;
    const nSd = Math.sqrt(Math.max(a.conversions, 0.5) * phi), nLow = Math.max(0.5, a.conversions - z * nSd), nHigh = a.conversions + z * nSd;
    const ci = { low: a.cost / nHigh, high: nLow > 0.5 ? a.cost / nLow : Infinity };
    void cpaInterval;
    let actual: number | null = null, low: number | null = null, high: number | null = null, course: ClientSummary['course'] = 'unknown';
    if (a.cost > 0 && a.conversions > 0 && base.dataOk) {
      if (g.kind === 'cpa') {
        actual = a.cost / a.conversions; low = ci.low; high = Number.isFinite(ci.high) ? ci.high : null;
        course = ci.low > g.target ? 'off' : (high !== null && high <= g.target) ? 'on' : actual > g.target ? 'at_risk' : 'likely_on';
      } else {
        actual = a.convValue / a.cost;
        const ov = orderSpread(ctx, c.id), vSd = Math.sqrt(a.conversions * phi * (ov.mean ** 2 + ov.var));
        low = Math.max(0, (a.convValue - z * vSd) / a.cost); high = (a.convValue + z * vSd) / a.cost;
        course = high < g.target ? 'off' : low >= g.target ? 'on' : actual < g.target ? 'at_risk' : 'likely_on';
      }
    }
    const r = (x: number | null) => x === null ? null : Math.round(x * 100) / 100;
    return { ...base, goalKind: g.kind, goalTarget: g.target, goalStatus: g.status, actual: r(actual), actualLow: r(low), actualHigh: r(high), course, monthPlan: g.monthlyBudget,
      // percent over plan = (spend so far this month + last 7 days' daily spend × days left) ÷ agreed monthly budget − 1
      overPct: g.monthlyBudget > 0 && base.monthProjected > g.monthlyBudget * p.overPlanFactor ? Math.round((base.monthProjected / g.monthlyBudget - 1) * 100) : null };
  });
}
