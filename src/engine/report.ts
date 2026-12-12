/**
 * Figures for a client report draft: the last full calendar month against the goal and against the
 * month before. Only numbers and fixed keys are produced here; the sentences are assembled by the
 * interface from these, so nothing in a report is written freehand. The desk never sends a report.
 */
import { addDays, dayDiff, type Goal } from '../schema/index';
import { monthStart, type Ctx } from './context';
import { cpaInterval, tCdf } from '../stats/core';
import type { Trace } from './types';
import type { Item } from './desk';

export interface ClientReport {
  clientId: string; from: string; to: string; lateResults: boolean;
  spend: number; results: number; value: number;
  /** cost per result (cpa goals) or sales per €1 (roas goals), with its range; null when there were no results */
  achieved: { mid: number; low: number; high: number | null } | null;
  goalKind: 'cpa' | 'roas' | null; goalTarget: number | null; budget: number | null;
  meetsGoal: 'yes' | 'no' | 'unclear' | 'no_goal' | 'no_results';
  previous: { from: string; to: string; spend: number; results: number; achieved: number | null } | null;
  /** direction of the change in the goal figure against the month before; "same" = within what chance explains */
  change: 'better' | 'worse' | 'same' | 'unknown';
  done: { id: string; kind: string; campaignId: string | null; result: 'restored' | 'not_restored' | 'confirmed' | 'inconclusive' | 'contradicted' | 'measuring' | 'waiting' }[];
  evidence: Trace[];
}
const r2 = (x: number) => Math.round(x * 100) / 100;

export function clientReport(ctx: Ctx, clientId: string, goal: Goal | undefined, items: Item[]): ClientReport {
  const asOf = ctx.snap.asOf, to = addDays(monthStart(asOf), -1), from = monthStart(to), prevTo = addDays(from, -1), prevFrom = monthStart(prevTo);
  const a = ctx.aggClient(clientId, from, to, true), roas = goal?.kind === 'roas';
  const figure = (cost: number, conv: number, value: number) => (cost > 0 && conv > 0 ? (roas ? value / cost : cost / conv) : null);
  const ci = cpaInterval(a.cost, a.conversions, ctx.params.intervalLevel), mid = figure(a.cost, a.conversions, a.convValue);
  const perOrder = a.conversions > 0 ? a.convValue / a.conversions : 0;
  const achieved = mid === null ? null : roas ? { mid: r2(mid), low: r2(Number.isFinite(ci.high) ? perOrder / ci.high : 0), high: r2(perOrder / ci.low) } : { mid: r2(mid), low: r2(ci.low), high: Number.isFinite(ci.high) ? r2(ci.high) : null };
  let meetsGoal: ClientReport['meetsGoal'] = !goal ? 'no_goal' : !achieved ? 'no_results' : 'unclear';
  if (goal && achieved) meetsGoal = roas ? (achieved.low >= goal.target ? 'yes' : achieved.high !== null && achieved.high < goal.target ? 'no' : 'unclear') : (achieved.high !== null && achieved.high <= goal.target ? 'yes' : achieved.low > goal.target ? 'no' : 'unclear');
  const earliest = ctx.snap.daily.reduce((m, r) => (r.clientId === clientId && r.date < m ? r.date : m), '9999-12-31');
  const p = earliest <= prevFrom ? ctx.aggClient(clientId, prevFrom, prevTo, true) : null;
  // Month against month, on whole weeks: the result per euro of each week (sales value for shops, results otherwise) is one
  // observation, its spread never taken as smaller than chance plus the usual week-to-week swing allow (the same floor the
  // checks use), and the difference must pass a two-sided Student t test at 5%. Until late results of the last month have
  // arrived, no comparison is made at all. (Quasi-Poisson reasoning on weekly units; Student 1908.)
  let change: ClientReport['change'] = 'unknown';
  const late = dayDiff(asOf, to) <= ctx.lagDays(clientId);
  if (p && p.cost > 0 && a.cost > 0 && !late) {
    const weeks = (start: string, end: string) => { const out: { r: number; n: number }[] = [];
      for (let w = start; dayDiff(end, w) >= 6; w = addDays(w, 7)) { const x = ctx.aggClient(clientId, w, addDays(w, 6), true); if (x.cost > 0) out.push({ r: (roas ? x.convValue : x.conversions) / x.cost, n: x.conversions }); }
      return out; };
    const A = weeks(from, to), B = weeks(prevFrom, prevTo);
    if (A.length >= 3 && B.length >= 3) {
      const mean = (xs: number[]) => xs.reduce((s2, x) => s2 + x, 0) / xs.length, va = (xs: number[]) => { const m = mean(xs); return xs.reduce((s2, x) => s2 + (x - m) ** 2, 0) / (xs.length - 1); };
      const ra = A.map((x) => x.r), rb = B.map((x) => x.r), mAll = mean([...ra, ...rb]), nWeek = Math.max(0.5, mean([...A, ...B].map((x) => x.n)));
      const floor = mAll * mAll * (1 / nWeek + ctx.params.minWeeklyCv ** 2) * (roas ? 1.5 : 1); // one week's rate cannot be known better than this
      const se = Math.sqrt(Math.max(va(ra), floor) / ra.length + Math.max(va(rb), floor) / rb.length), df = ra.length + rb.length - 2;
      const tStat = se > 0 ? (mean(ra) - mean(rb)) / se : 0, pTwo = 2 * (1 - tCdf(Math.abs(tStat), df));
      change = pTwo >= 0.05 ? 'same' : tStat > 0 ? 'better' : 'worse';
    }
  }
  const done = items.filter((i) => i.proposal.clientId === clientId && ['approved', 'change_seen', 'measured'].includes(i.status) && (i.decidedOn ?? '') <= to && ((i.decidedOn ?? '') >= from || (i.changeDate ?? '') >= from || i.status !== 'measured'))
    .map((i) => ({ id: i.id, kind: i.proposal.kind, campaignId: i.proposal.campaignId,
      result: i.status === 'approved' ? 'waiting' as const : i.status === 'change_seen' ? 'measuring' as const : i.outcome!.kind === 'effect' ? (i.outcome!.final ? i.outcome!.verdict ?? 'inconclusive' : 'measuring') : i.outcome!.kind }));
  const q = 'daily rows, all campaigns';
  return {
    clientId, from, to, lateResults: late, spend: r2(a.cost), results: r2(a.conversions), value: r2(a.convValue), achieved,
    goalKind: goal?.kind ?? null, goalTarget: goal?.target ?? null, budget: goal?.monthlyBudget ?? null, meetsGoal,
    previous: p ? { from: prevFrom, to: prevTo, spend: r2(p.cost), results: r2(p.conversions), achieved: (() => { const f = figure(p.cost, p.conversions, p.convValue); return f === null ? null : r2(f); })() } : null,
    change, done,
    evidence: [
      { metric: 'cost', value: r2(a.cost), unit: 'eur', query: q, from, to, formula: 'sum(cost)' },
      { metric: 'conversions', value: r2(a.conversions), unit: 'count', query: q, from, to, formula: 'sum(conversions)' },
      ...(roas ? [{ metric: 'conversion_value', value: r2(a.convValue), unit: 'eur' as const, query: q, from, to, formula: 'sum(conversion value)' }] : []),
      ...(p ? [{ metric: 'cost', value: r2(p.cost), unit: 'eur' as const, query: q, from: prevFrom, to: prevTo, formula: 'sum(cost)' }, { metric: 'conversions', value: r2(p.conversions), unit: 'count' as const, query: q, from: prevFrom, to: prevTo, formula: 'sum(conversions)' }] : []),
    ],
  };
}
