/**
 * The desk service: one morning run = detect changes, measure due effects, run the engine,
 * plan the day. Holds the append-only log in memory; persistence is injected.
 */
import { Snapshot, Goal } from '../schema/index';
import { runEngine } from '../engine/run';
import { planDay, detectChanges, reduce, outageMasks, type LogEvent, type Item } from '../engine/desk';
import { measureDue } from '../engine/measure';
import { defaultParams, PARAM_DEFS, type Params } from '../engine/params';
import type { Proposal, Refusal, ClientSummary } from '../engine/types';

export interface TrackRecord { kind: string; proposed: number; approved: number; refused: number; measured: number; confirmed: number; inconclusive: number; contradicted: number; restored: number }
export interface ViewModel {
  asOf: string; generatedBy: string;
  budget: { limit: number; shown: number; held: number };
  clients: (ClientSummary & { name: string; vertical: string; open: number; inProgress: number })[];
  today: Item[]; held: Proposal[]; followed: Item[]; decided: Item[];
  refusals: Refusal[];
  names: Record<string, string>;
  trackRecord: TrackRecord[];
  sources: Snapshot['sources'];
  sinceLast: { newToday: number; changesSeen: number; resultsIn: number; withdrawn: number };
  params: { name: string; value: number; min: number; max: number }[];
  run: { rows: number; tests: number; ms: number };
}

export class Desk {
  log: LogEvent[] = [];
  params: Params = defaultParams();
  constructor(public goals: Goal[], private persist: (e: LogEvent) => void = () => {}) {}
  private append(events: LogEvent[]) { for (const e of events) { this.log.push(e); this.persist(e); } }

  decide(e: Extract<LogEvent, { type: 'approve' | 'refuse' | 'defer' | 'undo' }>) {
    const it = reduce(this.log).get(e.id); if (!it) throw new Error('unknown item');
    if (e.type === 'undo' ? !['approved', 'refused', 'deferred'].includes(it.status) : it.status !== 'open') throw new Error(`cannot ${e.type} an item that is ${it.status}`);
    this.append([e]);
  }

  morning(snapshotIn: unknown): ViewModel {
    const t0 = performance.now(), snap = Snapshot.parse(snapshotIn);
    const seen = detectChanges(snap, this.log); this.append(seen);
    const masks = outageMasks(this.log, snap.asOf);
    const measured = measureDue(snap, this.goals, this.log, this.params, masks); this.append(measured);
    const res = runEngine(snap, this.goals, this.params, masks);
    const before = reduce(this.log);
    const plan = planDay(res, this.log, this.params); this.append(plan.events);
    const items = reduce(this.log);
    const today = plan.today.map((p) => items.get(p.id)!);
    const all = [...items.values()];
    const followed = all.filter((i) => i.status === 'approved' || i.status === 'change_seen' || i.status === 'measured').sort((a, b) => (b.decidedOn ?? '').localeCompare(a.decidedOn ?? ''));
    const names: Record<string, string> = {};
    for (const c of snap.clients) names[c.id] = c.name; for (const k of snap.campaigns) names[k.id] = k.name;
    const kinds = [...new Set(all.map((i) => i.proposal.kind))].sort();
    const trackRecord = kinds.map((kind) => {
      const xs = all.filter((i) => i.proposal.kind === kind), h = xs.flatMap((i) => i.history);
      const out = xs.map((i) => i.outcome).filter((o) => !!o);
      return { kind, proposed: xs.length, approved: h.filter((e) => e.type === 'approve').length - h.filter((e) => e.type === 'undo').length, refused: xs.filter((i) => i.status === 'refused').length,
        measured: out.length, confirmed: out.filter((o) => o!.verdict === 'confirmed').length, inconclusive: out.filter((o) => o!.verdict === 'inconclusive').length,
        contradicted: out.filter((o) => o!.verdict === 'contradicted').length, restored: out.filter((o) => o!.kind === 'restored').length };
    });
    return {
      asOf: snap.asOf, generatedBy: `${snap.collector.name} ${snap.collector.version}`,
      budget: { limit: this.params.attentionBudget, shown: today.length, held: plan.held.length },
      clients: res.clients.map((c) => ({ ...c, name: names[c.clientId]!, vertical: snap.clients.find((x) => x.id === c.clientId)!.vertical,
        open: today.filter((i) => i.proposal.clientId === c.clientId).length, inProgress: followed.filter((i) => i.proposal.clientId === c.clientId && i.status !== 'measured').length })),
      today, held: plan.held.map((h) => h.proposal), followed,
      decided: all.filter((i) => i.status === 'refused' || i.status === 'deferred'),
      refusals: res.refusals, names, trackRecord, sources: snap.sources,
      sinceLast: { newToday: today.filter((i) => !before.get(i.id) || before.get(i.id)!.status !== 'open').length, changesSeen: seen.length, resultsIn: measured.length, withdrawn: plan.events.filter((e) => e.type === 'withdrawn').length },
      params: (Object.keys(PARAM_DEFS) as (keyof typeof PARAM_DEFS)[]).map((name) => ({ name, value: this.params[name], min: PARAM_DEFS[name].min, max: PARAM_DEFS[name].max })),
      run: { rows: res.stats.rows, tests: res.stats.tests, ms: Math.round(performance.now() - t0) },
    };
  }
}
