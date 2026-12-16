/**
 * Effect of one manual change: before/after on whole weeks, adjusted by the client's other,
 * untouched campaigns (difference-in-differences), with a t interval on week-level differences
 * (Student 1908) and a floor on the spread from chance and the usual week-to-week swing.
 * Sources: Bernal et al. 2017 (interrupted time series); Brodersen et al. 2015 (controls must
 * be unaffected); Barnett et al. 2005 (regression to the mean). See docs/RESEARCH.md.
 */
import { addDays, dayDiff, type Snapshot, type Goal } from '../schema/index';
import { shrinkRate, tQuantile90 } from '../stats/core';
import { buildContext, type Masks } from './context';
import type { Params } from './params';
import { reduce, type LogEvent, type Outcome } from './desk';

const M = 30.4;

export function measureDue(snap: Snapshot, goals: Goal[], log: readonly LogEvent[], params: Params, masks: Masks = {}): LogEvent[] {
  const ctx = buildContext(snap, goals, params, masks), out: LogEvent[] = [];
  for (const it of reduce(log).values()) {
    const reread = it.status === 'measured' && it.outcome?.kind === 'effect' && !it.outcome.final;
    if ((it.status !== 'change_seen' && !reread) || !it.changeDate) continue;
    const p = it.proposal, lag = ctx.lagDays(p.clientId);
    if (p.method === 'fact_restored') {
      if (dayDiff(snap.asOf, it.changeDate) < 3) continue;
      const from = it.changeDate, to = addDays(snap.asOf, -1);
      const a = p.campaignId ? ctx.agg(p.campaignId, from, to) : ctx.aggClient(p.clientId, from, to);
      // counting: a result is counted again; an ad: it is shown again; a budget: spend per day came down to the new daily budget (Google may overspend a single day, so 20% room)
      const ok = p.kind === 'tracking_stopped' || p.kind === 'tracking_missing' ? a.conversions > 0 : p.kind === 'budget_overpace' ? a.days > 0 && a.cost / a.days <= Number(p.facts.budgetNew) * 1.2 : a.impressions > 0;
      if (!ok && dayDiff(snap.asOf, it.changeDate) < 10 && (p.kind === 'tracking_stopped' || p.kind === 'tracking_missing')) continue; // small accounts need longer to show a conversion
      out.push({ type: 'measured', id: it.id, date: snap.asOf, outcome: { kind: ok ? 'restored' : 'not_restored', low: null, mid: null, high: null, method: 'fact_restored', final: true, postFrom: from, postTo: to } });
      continue;
    }
    // after a change that restarts automated bidding's learning, the first week is not a fair picture
    const postFrom = p.restartsLearning ? addDays(it.changeDate, 7) : it.changeDate, postTo = addDays(postFrom, (reread ? 2 : 1) * params.postDays - 1); // second, final reading on twice the window
    if (dayDiff(snap.asOf, postTo) < lag + 1 || !p.campaignId) continue; // wait until late conversions have arrived
    // the "before" window never reaches back past an earlier change to the same campaign
    const preTo = addDays(it.changeDate, -1); let preFrom = addDays(preTo, -params.windowDays + 1);
    const earlier = snap.changes.filter((c) => c.campaignId === p.campaignId && c.date < it.changeDate! && c.date > preFrom).map((c) => c.date).sort().pop();
    const jumped = typeof p.facts.changedOn === 'string' && p.facts.changedOn > preFrom && p.facts.changedOn < it.changeDate ? p.facts.changedOn : null;
    const cut = [earlier, jumped].filter((x): x is string => !!x).sort().pop();
    if (cut) preFrom = cut;
    if (dayDiff(preTo, preFrom) < 6 && p.kind === 'budget_overpace') preFrom = addDays(preTo, -6);
    const pre = ctx.agg(p.campaignId, preFrom, preTo), post = ctx.agg(p.campaignId, postFrom, postTo);
    if (!pre.days || !post.days) continue;
    // control: the client's other campaigns with no change of their own in either window
    const others = (ctx.campaignsByClient.get(p.clientId) ?? []).filter((k) => k.id !== p.campaignId &&
      !snap.changes.some((c) => c.campaignId === k.id && c.date >= preFrom && c.date <= postTo));
    const vpc = ctx.valuePerConv(p.clientId, pre.conversions > 0 ? pre : post);
    // Whole weeks are the unit, not days: the conversion rate moves from week to week, so the days of one week are
    // not independent observations (treating them as such confirmed one placebo in ten). Each week is one observation.
    type Wk = { cost: number; conv: number; ctl: number };
    const weeksOf = (from: string, to: string): Wk[] => {
      const out: Wk[] = [];
      for (let start = from; dayDiff(to, start) >= 6; start = addDays(start, 7)) {
        const end = addDays(start, 6); let cost = 0, conv = 0, ctl = 0, n = 0;
        for (const r of ctx.rowsByCampaign.get(p.campaignId!) ?? []) if (r.date >= start && r.date <= end && !ctx.masked(p.clientId, r.date)) { cost += r.cost; conv += r.conversions; n++; }
        for (const k of others) for (const r of ctx.rowsByCampaign.get(k.id) ?? []) if (r.date >= start && r.date <= end && !ctx.masked(p.clientId, r.date)) ctl += r.clicks;
        if (n >= 5) out.push({ cost: cost / n * 7, conv: conv / n * 7, ctl: ctl / n * 7 }); // a week with a few uncounted days is scaled to a full one
      }
      return out;
    };
    // the "before" weeks are counted back from the change, so the most recent ones are always whole
    const nPreWeeks = Math.floor((dayDiff(preTo, preFrom) + 1) / 7); if (nPreWeeks < 1) continue;
    const preW0 = weeksOf(addDays(preTo, -7 * nPreWeeks + 1), preTo), postW = weeksOf(postFrom, postTo);
    if (preW0.length < 1 || postW.length < 2) continue;
    // Regression to the mean: the campaign was picked because its "before" looked extreme. Pull the before-rate
    // toward the client's usual rate (Barnett et al. 2005), so luck in the selection window is not read as effect.
    const cl = ctx.aggClient(p.clientId, preFrom, preTo), clientRate = cl.clicks > 0 ? cl.conversions / cl.clicks : 0;
    const shrinkF = pre.conversions > 0 && pre.clicks > 0 ? (shrinkRate(pre.conversions, pre.clicks, clientRate, params.shrinkClicks) * pre.clicks) / pre.conversions : 1;
    const preW = p.kind === 'wasted_search_term' || p.kind === 'budget_overpace' ? preW0 : preW0.map((w) => ({ ...w, conv: w.conv * shrinkF }));
    const avg = (xs: number[]) => xs.reduce((s2, x) => s2 + x, 0) / xs.length;
    const useControl = others.length > 0 && avg(preW.map((w) => w.ctl)) >= 35;
    const control = useControl ? `${others.length} other campaign(s) of this client` : 'none';
    let ratio = 1;
    if (useControl) { const ca = avg(preW.map((w) => w.ctl)), cb = avg(postW.map((w) => w.ctl)); ratio = ca > 0 ? Math.min(1.5, Math.max(0.67, cb / ca)) : 1; }
    const df = Math.max(0, preW.length - 1) + (postW.length - 1), tq = tQuantile90(df), toMonth = M / 7;
    const meanConv = avg([...preW, ...postW].map((w) => w.conv)), cv = params.minWeeklyCv;
    /** difference of weekly means with a pooled between-week spread, never narrower than chance plus the usual week-to-week swing allows */
    // Besides week-to-week noise, the rate itself drifts between periods (multi-week regimes). That part does not shrink
    // with more weeks, so it is added once to the difference: (half the weekly swing × the level of results)².
    const persistConv = (cv / 2 * meanConv) ** 2;
    const band = (f: (w: Wk) => number, floorVar: number, persistVar = 0): [number, number, number] => {
      const a = preW.map(f), b = postW.map(f), ma = avg(a), mb = avg(b);
      const ss = a.reduce((s2, x) => s2 + (x - ma) ** 2, 0) + b.reduce((s2, x) => s2 + (x - mb) ** 2, 0);
      const s2w = Math.max(df > 0 ? ss / df : 0, floorVar), se = Math.sqrt(s2w * (ratio * ratio / a.length + 1 / b.length) + persistVar);
      const d = mb - ma * ratio, r2 = (x: number) => Math.round(x * 100) / 100;
      return [r2((d - tq * se) * toMonth), r2(d * toMonth), r2((d + tq * se) * toMonth)];
    };
    const convFloor = meanConv + (cv * meanConv) ** 2 + 0.25; // Poisson chance + week-to-week swing in the rate (+ a little, so zero counts are not "certain")
    const net = band((w) => w.conv * vpc - w.cost, vpc * vpc * convFloor, vpc * vpc * persistConv), cost = band((w) => w.cost, 0), conv = band((w) => w.conv, convFloor, persistConv);
    // "Worked" means value went up, not merely that spend went down. A verdict is given once, at the final reading:
    // two chances to say "worked" would double the rate of false ones.
    const verdict = !reread ? 'inconclusive' : net[0] > 0 ? 'confirmed' : net[2] < 0 ? 'contradicted' : 'inconclusive';
    // when the account cannot show an effect of the promised size, say how long it would take instead of a bare "cannot tell"
    const half = (net[2] - net[0]) / 2, promised = p.value?.mid ?? 0;
    const needWeeks = reread && verdict === 'inconclusive' && promised > 0 && half > promised ? Math.min(104, Math.ceil(postW.length * (half / promised) ** 2)) : undefined;
    out.push({ type: 'measured', id: it.id, date: snap.asOf, outcome: { kind: 'effect', low: net[0], mid: net[1], high: net[2], cost, conversions: conv, verdict,
      method: 'pre_post_with_control', final: !!reread, preFrom, preTo, postFrom, postTo, control, ...(needWeeks ? { needWeeks } : {}) } });
  }
  return out;
}
