/**
 * Effect of one manual change: before/after on whole weeks, adjusted by the client's other,
 * untouched campaigns (difference-in-differences), with a seeded parametric bootstrap interval.
 * Sources: Bernal et al. 2017 (interrupted time series); Brodersen et al. 2015 (controls must
 * be unaffected); Barnett et al. 2005 (regression to the mean). See docs/RESEARCH.md.
 */
import { addDays, dayDiff, type Snapshot, type Goal } from '../schema/index';
import { rng } from '../stats/rng';
import { quantile, shrinkRate } from '../stats/core';
import { buildContext, type Masks } from './context';
import type { Params } from './params';
import { reduce, type LogEvent, type Outcome } from './desk';

const M = 30.4;
function hash(s: string): number { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }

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
      const ok = p.kind === 'tracking_stopped' ? a.conversions > 0 : a.impressions > 0;
      if (!ok && dayDiff(snap.asOf, it.changeDate) < 10 && p.kind === 'tracking_stopped') continue; // small accounts need longer to show a conversion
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
    type Day = { cost: number; conv: number; ctl: number };
    const dayRows = (from: string, to: string): Day[] => {
      const m = new Map<string, Day>();
      for (const r of ctx.rowsByCampaign.get(p.campaignId!) ?? []) if (r.date >= from && r.date <= to && !ctx.masked(p.clientId, r.date)) m.set(r.date, { cost: r.cost, conv: r.conversions, ctl: 0 });
      for (const k of others) for (const r of ctx.rowsByCampaign.get(k.id) ?? []) { const d = m.get(r.date); if (d) d.ctl += r.clicks; }
      return [...m.values()];
    };
    const preRaw = dayRows(preFrom, preTo), postDays = dayRows(postFrom, postTo);
    if (preRaw.length < 7 || postDays.length < 7) continue;
    // Regression to the mean: the campaign was picked because its "before" looked extreme. Pull the before-rate
    // toward the client's usual rate (Barnett et al. 2005), so luck in the selection window is not read as effect.
    const cl = ctx.aggClient(p.clientId, preFrom, preTo), clientRate = cl.clicks > 0 ? cl.conversions / cl.clicks : 0;
    const shrinkF = pre.conversions > 0 && pre.clicks > 0 ? (shrinkRate(pre.conversions, pre.clicks, clientRate, params.shrinkClicks) * pre.clicks) / pre.conversions : 1;
    const preDays = p.kind === 'wasted_search_term' || p.kind === 'budget_overpace' ? preRaw : preRaw.map((d) => ({ ...d, conv: d.conv * shrinkF }));
    const useControl = others.length > 0 && preDays.reduce((s, d) => s + d.ctl, 0) / preDays.length >= 5;
    const control = useControl ? `${others.length} other campaign(s) of this client` : 'none';
    const estimate = (a: Day[], b: Day[]): [number, number, number] => {
      const tot = (xs: Day[], f: (d: Day) => number) => xs.reduce((s, d) => s + f(d), 0) / xs.length;
      let ratio = 1;
      if (useControl) { const ca = tot(a, (d) => d.ctl), cb = tot(b, (d) => d.ctl); ratio = ca > 0 ? Math.min(1.5, Math.max(0.67, cb / ca)) : 1; }
      const dCost = (tot(b, (d) => d.cost) - tot(a, (d) => d.cost) * ratio) * M, dConv = (tot(b, (d) => d.conv) - tot(a, (d) => d.conv) * ratio) * M;
      return [dConv * vpc - dCost, dCost, dConv];
    };
    // bootstrap over days (keeps cost, conversions and control together) plus Poisson noise on small counts
    const r = rng(hash(it.id + postFrom)), draws: [number, number, number][] = [];
    const resample = (xs: Day[]): Day[] => xs.map(() => xs[r.int(xs.length)]!);
    const smooth = (xs: Day[]): Day[] => { const total = xs.reduce((s, d) => s + d.conv, 0); if (total <= 0) { const extra = r.gamma(0.5) / xs.length; return xs.map((d) => ({ ...d, conv: extra })); } if (total >= 10) return xs; /* resampling days already carries the noise of larger counts */ const f = r.gamma(total + 0.5) / total; return xs.map((d) => ({ ...d, conv: d.conv * f })); };
    for (let i = 0; i < 2000; i++) draws.push(estimate(smooth(resample(preDays)), smooth(resample(postDays))));
    const al = (1 - params.intervalLevel) / 2, r2 = (x: number) => Math.round(x * 100) / 100;
    const point = estimate(preDays, postDays);
    const band = (i: 0 | 1 | 2): [number, number, number] => [r2(quantile(draws.map((d) => d[i]), al)), r2(point[i]), r2(quantile(draws.map((d) => d[i]), 1 - al))];
    const net = band(0), cost = band(1), conv = band(2);
    // "Worked" means value went up, not merely that spend went down.
    const verdict = net[0] > 0 ? 'confirmed' : net[2] < 0 ? 'contradicted' : 'inconclusive';
    out.push({ type: 'measured', id: it.id, date: snap.asOf, outcome: { kind: 'effect', low: net[0], mid: net[1], high: net[2], cost, conversions: conv, verdict,
      method: 'pre_post_with_control', final: !!reread, preFrom, preTo, postFrom, postTo, control } });
  }
  return out;
}
