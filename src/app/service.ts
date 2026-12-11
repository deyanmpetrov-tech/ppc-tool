/**
 * The desk service. One morning run = detect changes, measure due effects, run the engine, plan
 * the day. The log is append-only and private; every event is validated and persisted BEFORE it
 * takes effect, so nothing a human decided can be lost. Settings change only through setParam,
 * which checks bounds and logs the change.
 */
import { z } from 'zod';
import { Snapshot, Goal, IsoDate, addDays, dayDiff } from '../schema/index';
import { runEngine } from '../engine/run';
import { planDay, detectChanges, reduce, outageMasks, REFUSE_REASON_KEYS, type LogEvent, type Item } from '../engine/desk';
import { measureDue } from '../engine/measure';
import { defaultParams, setParam, PARAM_DEFS, type Params, type ParamName } from '../engine/params';
import type { Proposal, Refusal, ClientSummary } from '../engine/types';

export interface TrackRecord { kind: string; proposed: number; approved: number; refused: number; waiting: number; measured: number; confirmed: number; inconclusive: number; contradicted: number; restored: number }
export interface ViewModel {
  asOf: string; generatedBy: string; practice: boolean;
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

/** What a human may send. Anything else is rejected. */
export const Decision = z.discriminatedUnion('type', [
  z.object({ type: z.literal('approve'), id: z.string().min(1).max(400) }).strict(),
  z.object({ type: z.literal('refuse'), id: z.string().min(1).max(400), reason: z.enum(REFUSE_REASON_KEYS) }).strict(),
  z.object({ type: z.literal('defer'), id: z.string().min(1).max(400) }).strict(),
  z.object({ type: z.literal('undo'), id: z.string().min(1).max(400) }).strict(),
]);
export type Decision = z.infer<typeof Decision>;
const StoredEvent = z.object({ type: z.enum(['shown', 'approve', 'refuse', 'defer', 'undo', 'withdrawn', 'change_seen', 'measured', 'param_changed']), id: z.string().min(1).max(400), date: IsoDate }).passthrough();

export class Desk {
  #log: LogEvent[] = [];
  #params: Params = defaultParams();
  #goals: Goal[];
  #persist: (e: LogEvent) => void;
  #last: { snap: Snapshot; todayIds: string[]; held: Proposal[]; refusals: Refusal[]; clients: ClientSummary[]; since: ViewModel['sinceLast']; run: ViewModel['run'] } | null = null;

  constructor(goals: unknown, persist: (e: LogEvent) => void = () => {}, stored: unknown[] = []) {
    this.#goals = Goal.array().parse(goals); this.#persist = persist;
    for (const raw of stored) { // reload: every stored line is checked again before it is trusted
      const e = StoredEvent.parse(raw) as unknown as LogEvent;
      if (e.type === 'param_changed') this.#params = setParam(this.#params, e.id as ParamName, e.to, 'human');
      this.#log.push(e);
    }
  }
  get log(): readonly LogEvent[] { return this.#log.slice(); }
  get params(): Readonly<Params> { return { ...this.#params }; }
  get asOf(): string | null { return this.#last?.snap.asOf ?? null; }
  #append(events: LogEvent[]) { for (const e of events) { this.#persist(e); this.#log.push(e); } }

  /** Change one setting. Bounds and safeguards are enforced; the change is logged and reversible. */
  setParam(name: string, value: number, by: 'human' | 'learning', date: string) {
    const next = setParam(this.#params, name as ParamName, value, by);
    this.#append([{ type: 'param_changed', id: name, date: IsoDate.parse(date), from: this.#params[name as ParamName], to: value, by }]);
    this.#params = next;
  }

  decide(input: unknown) {
    const d = Decision.parse(input); if (!this.#last) throw new Error('no morning run yet');
    const date = this.#last.snap.asOf, it = reduce(this.#log).get(d.id);
    if (!it) throw new Error('unknown item');
    if (d.type === 'undo') { if (!['approved', 'refused', 'deferred'].includes(it.status)) throw new Error(`nothing to undo: item is ${it.status}`); this.#append([{ type: 'undo', id: d.id, date }]); return; }
    if (it.status !== 'open') throw new Error(`cannot ${d.type} an item that is ${it.status}`);
    if (d.type === 'approve') this.#append([{ type: 'approve', id: d.id, date }]);
    else if (d.type === 'refuse') this.#append([{ type: 'refuse', id: d.id, date, reason: d.reason }]);
    else this.#append([{ type: 'defer', id: d.id, date, until: addDays(date, 7) }]);
  }

  morning(snapshotIn: unknown): ViewModel {
    const t0 = performance.now(), snap = Snapshot.parse(snapshotIn);
    if (this.#last && dayDiff(snap.asOf, this.#last.snap.asOf) < 0) throw new Error('this snapshot is older than the last one processed');
    this.#params = Object.fromEntries((Object.keys(PARAM_DEFS) as ParamName[]).map((k) => [k, setParam(this.#params, k, this.#params[k], 'human')[k]])) as Params; // re-validate every setting
    const already = this.#last?.snap.asOf === snap.asOf;
    const seen = detectChanges(snap, this.#log); this.#append(seen);
    const masks = outageMasks(this.#log, snap.asOf);
    const measured = measureDue(snap, this.#goals, this.#log, this.#params, masks); this.#append(measured);
    const res = runEngine(snap, this.#goals, this.#params, masks);
    const before = reduce(this.#log);
    const plan = planDay(res, this.#log, this.#params);
    const prevIds = already ? this.#last!.todayIds : [];
    this.#append(plan.events.filter((e) => !(already && e.type === 'shown' && prevIds.includes(e.id)))); // a second run on the same day does not duplicate entries
    const todayIds = [...new Set([...prevIds, ...plan.today.map((p) => p.id)])];
    this.#last = { snap, todayIds, held: plan.held.map((h) => h.proposal), refusals: res.refusals, clients: res.clients,
      since: { newToday: plan.today.filter((p) => !before.get(p.id) || before.get(p.id)!.status !== 'open').length, changesSeen: seen.length, resultsIn: measured.length, withdrawn: plan.events.filter((e) => e.type === 'withdrawn').length },
      run: { rows: res.stats.rows, tests: res.stats.tests, ms: Math.round(performance.now() - t0) } };
    return this.view();
  }

  /** The current picture, derived from the log and the last run. Safe to call after every decision. */
  view(): ViewModel {
    if (!this.#last) throw new Error('no morning run yet');
    const { snap, todayIds, held, refusals, clients, since, run } = this.#last;
    const items = reduce(this.#log), all = [...items.values()];
    const today = todayIds.map((id) => items.get(id)).filter((i): i is Item => !!i);
    const followed = all.filter((i) => i.status === 'approved' || i.status === 'change_seen' || i.status === 'measured').sort((a, b) => (b.decidedOn ?? '').localeCompare(a.decidedOn ?? ''));
    const names: Record<string, string> = Object.create(null);
    for (const c of snap.clients) names[c.id] = c.name; for (const k of snap.campaigns) names[k.id] = k.name;
    const trackRecord = [...new Set(all.map((i) => i.proposal.kind))].sort().map((kind) => {
      const xs = all.filter((i) => i.proposal.kind === kind), out = xs.map((i) => i.outcome).filter((o) => !!o);
      return { kind, proposed: xs.length, approved: xs.filter((i) => ['approved', 'change_seen', 'measured'].includes(i.status)).length, refused: xs.filter((i) => i.status === 'refused').length,
        waiting: xs.filter((i) => ['open', 'deferred', 'withdrawn'].includes(i.status)).length,
        measured: out.length, confirmed: out.filter((o) => o!.verdict === 'confirmed').length, inconclusive: out.filter((o) => o!.verdict === 'inconclusive').length,
        contradicted: out.filter((o) => o!.verdict === 'contradicted').length, restored: out.filter((o) => o!.kind === 'restored').length };
    });
    return {
      asOf: snap.asOf, generatedBy: `${snap.collector.name} ${snap.collector.version}`.slice(0, 80), practice: snap.collector.name === 'simulator',
      budget: { limit: this.#params.attentionBudget, shown: today.length, held: held.length },
      clients: clients.map((c) => ({ ...c, name: names[c.clientId] ?? c.clientId, vertical: snap.clients.find((x) => x.id === c.clientId)!.vertical,
        open: today.filter((i) => i.proposal.clientId === c.clientId && i.status === 'open').length, inProgress: followed.filter((i) => i.proposal.clientId === c.clientId && i.status !== 'measured').length })),
      today, held, followed, decided: all.filter((i) => i.status === 'refused' || i.status === 'deferred'),
      refusals, names, trackRecord, sources: snap.sources, sinceLast: since,
      params: (Object.keys(PARAM_DEFS) as ParamName[]).map((name) => ({ name, value: this.#params[name], min: PARAM_DEFS[name].min, max: PARAM_DEFS[name].max })),
      run,
    };
  }
}
