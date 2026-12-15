/**
 * Replay harness: runs the real pipeline morning by morning over a synthetic world, lets a
 * simulated human approve and make the changes by hand, and scores the result against ground
 * truth (a twin world in which the change was not made).
 */
import { World, BROKEN, type WorldConfig, type Action, type PlantedCase } from './world';
import { runEngine } from '../engine/run';
import { planDay, detectChanges, reduce, outageMasks, ownRaises, type LogEvent } from '../engine/desk';
import { measureDue } from '../engine/measure';
import { defaultParams, type Params } from '../engine/params';
import type { Proposal } from '../engine/types';

export interface ReplayOptions { world: Partial<WorldConfig>; days: number; warmup: number; params?: Params; policy?: 'approve_all' | 'approve_none' }
export interface ShownRecord { day: number; proposal: Proposal; matched: PlantedCase | null; trueMonthly: number | null; quietAccount: boolean }
export interface ReplayResult {
  shown: ShownRecord[]; cases: PlantedCase[]; log: LogEvent[];
  decisionValuePerMonth: number;
  recall: { broken: [number, number]; opportunity: [number, number]; bySize: Record<string, [number, number]> };
  missedWithReason: number; missed: PlantedCase[]; missedReasons: string[];
  /** tracking cases: days from the fault to the first watch line and to the first card; watch lines that started on quiet accounts */
  trackingDelay: { size: string; watch: number | null; card: number | null }[]; quietWatches: number;
  falseAlarmsQuiet: number; quietAccountMonths: number;
  harmful: number; coverageProposal: [number, number]; coverageMeasured: [number, number];
  directionConfirmed: [number, number]; verdicts: { confirmed: number; inconclusive: number; contradicted: number; confirmedRight: number; contradictedWrong: number };
  maxShownPerDay: number; meanShownPerDay: number; quietDays: number; totalDays: number;
  engineMsPerDay: number;
}

function matchCase(p: Proposal, cases: PlantedCase[]): PlantedCase | null {
  return cases.find((c) => c.kind === p.kind && (p.kind === 'tracking_stopped' ? c.clientId === p.clientId : c.campaignId === p.campaignId) && (c.term ? c.term === p.term : true)) ?? null;
}
function simulate(cfg: Partial<WorldConfig>, days: number, actions: { day: number; action: Action }[]): World {
  const w = new World(cfg);
  for (let d = 0; d < days; d++) { for (const a of actions) if (a.day === d) w.apply(a.action); w.step(); }
  return w;
}

export function replay(opt: ReplayOptions): ReplayResult {
  const params = opt.params ?? defaultParams(), policy = opt.policy ?? 'approve_all';
  const world = new World(opt.world); world.run(opt.warmup);
  const goals = world.goals(); let log: LogEvent[] = [];
  const shown: ShownRecord[] = [], actions: { day: number; action: Action; id: string }[] = [];
  const perDay: number[] = []; let ms = 0; const refusedFor = new Map<string, string>();
  const watchDays = new Map<string, number[]>();
  const quietClients = new Set(world.clients.filter((c) => !world.cases.some((k) => k.clientId === c.client.id)).map((c) => c.client.id));
  for (let d = opt.warmup; d < opt.days; d++) {
    const snap = world.snapshot(d);
    const t0 = performance.now();
    log = log.concat(detectChanges(snap, log));
    const masks = outageMasks(log, snap.asOf);
    log = log.concat(measureDue(snap, goals, log, params, masks));
    const res = runEngine(snap, goals, params, masks, ownRaises(log));
    const plan = planDay(res, log, params); ms += performance.now() - t0;
    const before = reduce(log);
    log = log.concat(plan.events);
    for (const r of res.refusals) if (r.reasonKey === 'tracking_watch') { const a = watchDays.get(r.clientId) ?? []; a.push(d); watchDays.set(r.clientId, a); }
    for (const r of res.refusals) refusedFor.set(`${r.check}:${r.campaignId ?? r.clientId}`, r.reasonKey);
    perDay.push(plan.today.length);
    for (const p of plan.today) {
      const prev = before.get(p.id);
      if (prev && (prev.status === 'open')) continue; // already on the desk
      shown.push({ day: d, proposal: p, matched: matchCase(p, world.cases), trueMonthly: null, quietAccount: quietClients.has(p.clientId) });
      if (policy === 'approve_all') {
        log.push({ type: 'approve', id: p.id, date: snap.asOf });
        world.apply(p.action); actions.push({ day: d, action: p.action, id: p.id });
      }
    }
    world.step();
  }
  // ground truth: all actions vs none, and each action left out in turn
  const none = simulate(opt.world, opt.days, []);
  const months = (opt.days - opt.warmup) / 30.4;
  const decisionValuePerMonth = (world.expNet(opt.warmup, opt.days) - none.expNet(opt.warmup, opt.days)) / months;
  for (const a of actions) {
    const without = simulate(opt.world, Math.min(opt.days, a.day + 31), actions.filter((x) => x !== a));
    const span = Math.min(opt.days, a.day + 31) - a.day; if (span < 7) continue;
    const rec = shown.find((s) => s.proposal.id === a.id && s.day === a.day)!;
    rec.trueMonthly = (world.expNet(a.day, a.day + span) - without.expNet(a.day, a.day + span)) / span * 30.4;
  }
  const items = reduce(log);
  const caught = (c: PlantedCase) => shown.some((s) => s.matched === c);
  const cnt = (cs: PlantedCase[]): [number, number] => [cs.filter(caught).length, cs.length];
  const inRun = world.cases.filter((c) => c.startDay < opt.days - 21); // a case needs time to become visible
  const bySize: Record<string, [number, number]> = {};
  for (const s of ['small', 'mid', 'large']) bySize[s] = cnt(inRun.filter((c) => c.size === s));
  const missed = inRun.filter((c) => !caught(c));
  const opp = shown.filter((s) => s.proposal.cls === 'opportunity' && s.proposal.value && s.trueMonthly !== null);
  const within = opp.filter((s) => s.trueMonthly! >= s.proposal.value!.low && s.trueMonthly! <= s.proposal.value!.high).length;
  let mIn = 0, mAll = 0, dirOk = 0, dirAll = 0; const verdicts = { confirmed: 0, inconclusive: 0, contradicted: 0, confirmedRight: 0, contradictedWrong: 0 };
  for (const s of shown) {
    const o = items.get(s.proposal.id)?.outcome; if (!o || o.kind !== 'effect' || s.trueMonthly === null) continue;
    mAll++; if (s.trueMonthly >= o.low! && s.trueMonthly <= o.high!) mIn++;
    dirAll++; if (Math.sign(s.trueMonthly) === Math.sign(o.mid!)) dirOk++;
    verdicts[o.verdict!]++; if (o.verdict === 'confirmed' && s.trueMonthly > 0) verdicts.confirmedRight++; if (o.verdict === 'contradicted' && s.trueMonthly > 0) verdicts.contradictedWrong++;
  }
  const trackingDelay = inRun.filter((c) => c.kind === 'tracking_stopped').map((c) => {
    // a watch line counts only as an EARLY sign: one that appears after the card (while counting recovers) is not
    const s = shown.find((x) => x.matched === c), w = (watchDays.get(c.clientId) ?? []).find((d) => d >= c.startDay && (!s || d <= s.day));
    return { size: c.size, watch: w === undefined ? null : w - c.startDay, card: s ? s.day - c.startDay : null };
  });
  let quietWatches = 0; for (const [cl, ds] of watchDays) if (quietClients.has(cl)) ds.forEach((d, i) => { if (i === 0 || ds[i - 1] !== d - 1) quietWatches++; });
  return {
    trackingDelay, quietWatches,
    shown, cases: world.cases, log, decisionValuePerMonth,
    recall: { broken: cnt(inRun.filter((c) => BROKEN.includes(c.kind))), opportunity: cnt(inRun.filter((c) => !BROKEN.includes(c.kind))), bySize },
    missedReasons: missed.map((c) => refusedFor.get(`${c.kind}:${c.kind === 'tracking_stopped' ? c.clientId : c.campaignId}`) ?? 'NO REASON'),
    missed, missedWithReason: missed.filter((c) => refusedFor.has(`${c.kind}:${c.kind === 'tracking_stopped' ? c.clientId : c.campaignId}`)).length,
    falseAlarmsQuiet: shown.filter((s) => s.quietAccount).length, quietAccountMonths: quietClients.size * months,
    harmful: shown.filter((s) => s.proposal.cls === 'opportunity' && s.trueMonthly !== null && s.trueMonthly < -1).length,
    coverageProposal: [within, opp.length], coverageMeasured: [mIn, mAll], directionConfirmed: [dirOk, dirAll], verdicts,
    maxShownPerDay: Math.max(0, ...perDay), meanShownPerDay: perDay.reduce((a, b) => a + b, 0) / perDay.length,
    quietDays: perDay.filter((n) => n === 0).length, totalDays: perDay.length, engineMsPerDay: ms / perDay.length,
  };
}
