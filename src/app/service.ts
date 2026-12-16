/**
 * The desk service. One morning run = detect changes, measure due effects, run the engine, plan
 * the day. The log is append-only and private; every event is validated and persisted BEFORE it
 * takes effect, so nothing a human decided can be lost. Settings change only through setParam,
 * which checks bounds and logs the change.
 */
import { z } from 'zod';
import { Snapshot, Goal, IsoDate, addDays, dayDiff, cleanText, cleanTerm } from '../schema/index';
import { runEngine } from '../engine/run';
import { planDay, detectChanges, reduce, outageMasks, ownRaises, REFUSE_REASON_KEYS, type LogEvent, type Item, type StoredGoal } from '../engine/desk';
import { measureDue } from '../engine/measure';
import { defaultParams, setParam, PARAM_DEFS, type Params, type ParamName } from '../engine/params';
import type { Proposal, Refusal, ClientSummary } from '../engine/types';
import { buildContext } from '../engine/context';
import { forecastMonth, provisionalGoal, type Forecast, type Suggestion } from '../engine/plan';
import { learn } from '../engine/learn';
import { clientReport, type ClientReport } from '../engine/report';

export interface Planning { report: ClientReport; forecast: Forecast; suggestion: Suggestion | null; history: { date: string; goal: StoredGoal }[] }

export interface TrackRecord { kind: string; proposed: number; approved: number; refused: number; waiting: number; measured: number; confirmed: number; inconclusive: number; contradicted: number; restored: number }
export interface ViewModel {
  asOf: string; generatedBy: string; practice: boolean; storeWarnings: number; recomputePending: boolean;
  budget: { limit: number; shown: number; held: number };
  clients: (ClientSummary & { name: string; vertical: string; open: number; inProgress: number })[];
  today: Item[]; held: Proposal[]; followed: Item[]; decided: Item[];
  refusals: Refusal[];
  names: Record<string, string>;
  trackRecord: TrackRecord[];
  sources: Snapshot['sources'];
  sinceLast: { newToday: number; changesSeen: number; resultsIn: number; withdrawn: number };
  params: { name: string; value: number; default: number; min: number; max: number }[];
  /** every change of a setting, by a person or by a learning rule, oldest first */
  paramHistory: { date: string; name: string; from: number; to: number; by: 'human' | 'learning'; ruleKey: string | null }[];
  /** per client: where the month is heading, a suggested goal when none exists, and the goal's history */
  planning: Record<string, Planning>;
  run: { rows: number; tests: number; ms: number };
}

/** What a human may send. Anything else is rejected. */
export const Decision = z.discriminatedUnion('type', [
  z.object({ type: z.literal('approve'), id: z.string().min(1).max(400), req: z.string().regex(/^[a-z0-9]{8,40}$/).optional() }).strict(),
  z.object({ type: z.literal('refuse'), id: z.string().min(1).max(400), reason: z.enum(REFUSE_REASON_KEYS), req: z.string().regex(/^[a-z0-9]{8,40}$/).optional() }).strict(),
  z.object({ type: z.literal('defer'), id: z.string().min(1).max(400), req: z.string().regex(/^[a-z0-9]{8,40}$/).optional() }).strict(),
  z.object({ type: z.literal('undo'), id: z.string().min(1).max(400), req: z.string().regex(/^[a-z0-9]{8,40}$/).optional() }).strict(),
]);
export type Decision = z.infer<typeof Decision>;
const GoalFields = { kind: z.enum(['cpa', 'roas']), target: z.number().finite().positive().max(1e5), monthlyBudget: z.number().finite().positive().max(1e7),
  valuePerConversion: z.number().finite().positive().max(1e6).nullable().default(null), marginRate: z.number().positive().max(1).nullable().default(null), status: z.enum(['confirmed', 'provisional']) };
/** A goal as a human may enter it. Numbers only: no free text travels with a goal. */
export const GoalInput = z.object({ clientId: z.string().min(1).max(64), ...GoalFields }).strict();
const Num = z.number().finite().min(-1e7).max(1e7);
// stored text is treated exactly like text from outside: cleaned again on the way back in
const Txt = z.string().max(400).transform(cleanText), Term = z.string().max(300).transform(cleanTerm), Ref = z.string().min(1).max(400).refine((x) => !/^(__proto__|constructor|prototype)$/.test(x) && cleanTerm(x) === x.replace(/\s+/g, ' ').trim(), 'unsafe reference');
const StoredAction = z.discriminatedUnion('type', [
  z.object({ type: z.literal('fix_tracking'), clientId: Ref }).strict(), z.object({ type: z.literal('fix_ads'), campaignId: Ref }).strict(),
  z.object({ type: z.literal('set_budget'), campaignId: Ref, dailyBudget: Num.positive().max(1e5) }).strict(),
  z.object({ type: z.literal('add_negative'), campaignId: Ref, term: Term }).strict(), z.object({ type: z.literal('set_target'), campaignId: Ref, target: Num.positive() }).strict(),
]);
const StoredProposal = z.object({ id: Ref, kind: z.enum(['tracking_stopped', 'tracking_missing', 'ads_disapproved', 'budget_overpace', 'budget_limited_winner', 'wasted_search_term', 'campaign_over_target']), cls: z.enum(['broken', 'opportunity']),
  clientId: Ref, campaignId: Ref.nullable(), term: Term.nullable(), facts: z.record(z.string().max(40), z.union([Num, Txt])),
  evidence: z.array(z.object({ metric: Txt, value: z.union([Num, Txt]), unit: z.enum(['eur', 'count', 'share', 'ratio', 'text', 'days']), query: Txt, from: IsoDate, to: IsoDate, formula: Txt }).strict()).max(20),
  strength: z.enum(['fact', 'strong', 'moderate']), pValue: z.number().min(0).max(1).nullable(), action: StoredAction,
  value: z.object({ low: Num, mid: Num, high: Num }).strict().nullable(), valueReasonKey: Txt.nullable(), effortMin: Num, readOn: IsoDate,
  method: z.enum(['fact_restored', 'pre_post_with_control']), restartsLearning: z.boolean(), gateOk: z.boolean(), maxP: z.number().optional() }).strict();
const Band = z.tuple([Num, Num, Num]);
const StoredOutcome = z.object({ kind: z.enum(['restored', 'not_restored', 'effect']), low: Num.nullable(), mid: Num.nullable(), high: Num.nullable(), cost: Band.optional(), conversions: Band.optional(),
  verdict: z.enum(['confirmed', 'inconclusive', 'contradicted']).optional(), needWeeks: z.number().int().min(1).max(104).optional(), method: Txt, final: z.boolean(), preFrom: IsoDate.optional(), preTo: IsoDate.optional(), postFrom: IsoDate.optional(), postTo: IsoDate.optional(), control: Txt.optional() }).strict();
const base = { id: Ref, date: IsoDate };
const ReqId = z.string().regex(/^[a-z0-9]{8,40}$/);
/** One strict shape per event. A stored line that does not match exactly is not trusted. */
export const StoredEvent = z.discriminatedUnion('type', [
  z.object({ type: z.literal('shown'), ...base, proposal: StoredProposal }).strict(),
  // req: the page's id for one press (D55); stored with the decision, so it must be accepted when the log is read back
  z.object({ type: z.literal('approve'), ...base, req: ReqId.optional() }).strict(), z.object({ type: z.literal('undo'), ...base, req: ReqId.optional() }).strict(), z.object({ type: z.literal('withdrawn'), ...base }).strict(),
  z.object({ type: z.literal('refuse'), ...base, reason: z.enum(REFUSE_REASON_KEYS), req: ReqId.optional() }).strict(), z.object({ type: z.literal('defer'), ...base, until: IsoDate, req: ReqId.optional() }).strict(),
  z.object({ type: z.literal('change_seen'), ...base, changeDate: IsoDate }).strict(), z.object({ type: z.literal('measured'), ...base, outcome: StoredOutcome }).strict(),
  z.object({ type: z.literal('param_changed'), ...base, from: Num, to: Num, by: z.enum(['human', 'learning']), rule: z.enum(['refused_as_unconvincing_terms', 'refused_as_unconvincing', 'budget_was_approved', 'effects_contradicted', 'ranges_missed']).optional() }).strict(),
  z.object({ type: z.literal('goal_set'), ...base, goal: z.object(GoalFields).strict() }).strict(),
]);

export class Desk {
  #log: LogEvent[] = [];
  #params: Params = defaultParams();
  #goals: Goal[];
  #persist: (e: LogEvent) => void;
  #last: { planning: Record<string, Planning>; snap: Snapshot; todayIds: string[]; held: Proposal[]; refusals: Refusal[]; clients: ClientSummary[]; since: ViewModel['sinceLast']; run: ViewModel['run'] } | null = null;

  constructor(goals: unknown, persist: (e: LogEvent) => void = () => {}, stored: unknown[] = []) {
    this.#goals = Goal.array().parse(goals); this.#persist = persist;
    for (const raw of stored) { // reload: every stored line is checked again; a line that fails is set aside and reported
      try {
        const e = StoredEvent.parse(raw) as LogEvent;
        if (e.type === 'shown') { if (e.proposal.id !== e.id) throw new Error('item does not match its proposal'); const z0 = e.proposal.facts.zeroFrom; if (z0 !== undefined && !IsoDate.safeParse(z0).success) throw new Error('bad date'); if (e.proposal.value && Math.abs(e.proposal.value.mid) > 1e6) throw new Error('implausible value'); }
        else if (e.type === 'goal_set') this.#applyGoal(e.id, e.goal);
        else if (e.type !== 'param_changed' && !reduce(this.#log).has(e.id)) throw new Error('decision about an item that was never shown');
        if (e.type === 'param_changed') { if (e.from !== this.#params[e.id as ParamName]) throw new Error('settings history does not join up'); this.#params = setParam(this.#params, e.id as ParamName, e.to, e.by); }
        this.#log.push(e);
      } catch { this.quarantined++; }
    }
  }
  /** Stored lines that were not trusted on reload. Shown to the user; never applied. */
  quarantined = 0;
  /** unreadable or untrusted lines found in the store at start-up */
  storeWarnings = 0;
  /** a goal was stored but today's proposals could not be recalculated with it yet */
  #recomputePending = false;
  get log(): readonly LogEvent[] { return this.#log.slice(); }
  get params(): Readonly<Params> { return { ...this.#params }; }
  get asOf(): string | null { return this.#last?.snap.asOf ?? null; }
  #append(events: LogEvent[]) { for (const e of events) { this.#persist(e); this.#log.push(e); } }

  #applyGoal(clientId: string, g: StoredGoal) {
    const goal = Goal.parse({ clientId, ...g, source: 'entered in the desk' });
    this.#goals = [...this.#goals.filter((x) => x.clientId !== clientId), goal];
  }
  /** Enter or correct a client's goal. Validated, logged, and the morning is recomputed with it. */
  setGoal(input: unknown): ViewModel {
    const g = GoalInput.parse(input); if (!this.#last) throw new Error('no morning run yet');
    if (!this.#last.snap.clients.some((c) => c.id === g.clientId)) throw new Error('unknown client');
    const { clientId, ...goal } = g;
    const raw = (input ?? {}) as Record<string, unknown>, prev = this.#goals.find((x) => x.clientId === clientId);
    if (!('valuePerConversion' in raw)) goal.valuePerConversion = prev?.valuePerConversion ?? null;
    if (!('marginRate' in raw)) goal.marginRate = prev?.marginRate ?? null;
    // the same goal saved again (a second press after a slow answer) adds nothing to the goal history
    const cur = this.#goals.find((x) => x.clientId === clientId);
    const same = !!cur && cur.kind === goal.kind && cur.target === goal.target && cur.monthlyBudget === goal.monthlyBudget && cur.status === goal.status
      && (cur.valuePerConversion ?? null) === (goal.valuePerConversion ?? null) && (cur.marginRate ?? null) === (goal.marginRate ?? null);
    if (same) return this.view();
    this.#append([{ type: 'goal_set', id: clientId, date: this.#last.snap.asOf, goal }]);
    this.#applyGoal(clientId, goal);
    try { const v = this.morning(this.#last.snap); this.#recomputePending = false; return v; }
    catch { this.#recomputePending = true; return this.view(); }
  }

  /** Put one setting back to its written default. A person's explicit act; logged like every change. */
  resetParam(name: unknown) {
    if (typeof name !== 'string' || !Object.hasOwn(PARAM_DEFS, name)) throw new Error('unknown setting');
    if (!this.#last) throw new Error('no morning run yet');
    const def = PARAM_DEFS[name as ParamName].value; if (def === this.#params[name as ParamName]) return;
    this.setParam(name, def, 'human', this.#last.snap.asOf);
  }

  /** Change one setting. Bounds and safeguards are enforced; the change is logged and reversible. */
  setParam(name: string, value: number, by: 'human' | 'learning', date: string) {
    if (by !== 'human' && by !== 'learning') throw new Error('unknown author of a settings change');
    const next = setParam(this.#params, name as ParamName, value, by);
    this.#append([{ type: 'param_changed', id: name, date: IsoDate.parse(date), from: this.#params[name as ParamName], to: value, by }]);
    this.#params = next;
  }

  decide(input: unknown) {
    const d = Decision.parse(input); if (!this.#last) throw new Error('no morning run yet');
    // the same press sent again (a retry after a slow answer) is already applied: nothing more to do
    if (d.req && this.#log.some((e) => 'req' in e && e.req === d.req && e.id === d.id)) return;
    const r = d.req ? { req: d.req } : {};
    const date = this.#last.snap.asOf, it = reduce(this.#log).get(d.id);
    if (!it) throw new Error('unknown item');
    if (d.type === 'undo') { if (!['approved', 'refused', 'deferred'].includes(it.status)) throw new Error(`nothing to undo: item is ${it.status}`); this.#append([{ type: 'undo', id: d.id, date, ...r }]); return; }
    if (it.status !== 'open') throw new Error(`cannot ${d.type} an item that is ${it.status}`);
    if (d.type === 'approve') this.#append([{ type: 'approve', id: d.id, date, ...r }]);
    else if (d.type === 'refuse') this.#append([{ type: 'refuse', id: d.id, date, reason: d.reason, ...r }]);
    else this.#append([{ type: 'defer', id: d.id, date, until: addDays(date, 7), ...r }]);
  }

  morning(snapshotIn: unknown): ViewModel {
    const t0 = performance.now(), snap = Snapshot.parse(snapshotIn);
    if (this.#last && dayDiff(snap.asOf, this.#last.snap.asOf) < 0) throw new Error('this snapshot is older than the last one processed');
    this.#params = Object.fromEntries((Object.keys(PARAM_DEFS) as ParamName[]).map((k) => [k, setParam(this.#params, k, this.#params[k], 'human')[k]])) as Params; // re-validate every setting
    const already = this.#last?.snap.asOf === snap.asOf;
    const seen = detectChanges(snap, this.#log); this.#append(seen);
    const masks = outageMasks(this.#log, snap.asOf);
    const measured = measureDue(snap, this.#goals, this.#log, this.#params, masks); this.#append(measured);
    // bounded learning: at most one fixed step per setting a month, through the same checked door as a person's change
    for (const l of learn(this.#log, this.#params, snap.asOf)) {
      const next = setParam(this.#params, l.name, l.to, 'learning');
      this.#append([{ type: 'param_changed', id: l.name, date: snap.asOf, from: this.#params[l.name], to: l.to, by: 'learning', rule: l.ruleKey }]); this.#params = next;
    }
    const res = runEngine(snap, this.#goals, this.#params, masks, ownRaises(this.#log));
    const before = reduce(this.#log);
    const plan = planDay(res, this.#log, this.#params);
    const prevIds = already ? this.#last!.todayIds : [];
    const shownToday = new Set(this.#log.filter((e) => e.type === 'shown' && e.date === snap.asOf).map((e) => e.id));
    this.#append(plan.events.filter((e) => !(e.type === 'shown' && shownToday.has(e.id)))); // a second run on the same day (or after a restart) does not duplicate entries
    for (const id of shownToday) if (!prevIds.includes(id)) prevIds.push(id);
    const todayIds = [...new Set([...prevIds, ...plan.today.map((p) => p.id)])];
    const ctx = buildContext(snap, this.#goals, this.#params, masks), planning: Record<string, Planning> = Object.create(null);
    const itemsNow = [...reduce(this.#log).values()];
    for (const c of snap.clients) planning[c.id] = { report: clientReport(ctx, c.id, this.#goals.find((g) => g.clientId === c.id), itemsNow), forecast: forecastMonth(ctx, c.id), suggestion: this.#goals.some((g) => g.clientId === c.id) ? null : provisionalGoal(snap, c.id, this.#params),
      history: this.#log.filter((e) => e.type === 'goal_set' && e.id === c.id).map((e) => ({ date: e.date, goal: (e as Extract<LogEvent, { type: 'goal_set' }>).goal })) };
    this.#last = { snap, todayIds, held: plan.held.map((h) => h.proposal), refusals: res.refusals, clients: res.clients, planning,
      since: { newToday: plan.today.filter((p) => !before.get(p.id) || before.get(p.id)!.status !== 'open').length, changesSeen: seen.length, resultsIn: measured.length, withdrawn: plan.events.filter((e) => e.type === 'withdrawn').length },
      run: { rows: res.stats.rows, tests: res.stats.tests, ms: Math.round(performance.now() - t0) } };
    return this.view();
  }

  /** The current picture, derived from the log and the last run. Safe to call after every decision. */
  view(): ViewModel {
    if (!this.#last) throw new Error('no morning run yet');
    const { snap, todayIds, held, refusals, clients: lastClients, since, run, planning } = this.#last;
    // the goal shown is always the stored one, even if the recompute after a goal change failed: the page never
    // says "not saved" about a goal that is in the log
    const goalNow = new Map(this.#goals.map((g) => [g.clientId, g]));
    const clients = lastClients.map((c) => { const g = goalNow.get(c.clientId); return g ? { ...c, goalKind: g.kind, goalTarget: g.target, goalStatus: g.status, monthPlan: g.monthlyBudget } : c; });
    const items = reduce(this.#log), all = [...items.values()];
    const today = todayIds.map((id) => items.get(id)).filter((i): i is Item => !!i);
    // an item from an earlier day that was undone today is open again: it waits on Today, never nowhere
    for (const i of all) if (i.status === 'open' && !todayIds.includes(i.id) && this.#log.some((e) => e.type === 'undo' && e.id === i.id && e.date === snap.asOf)) today.push(i);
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
      asOf: snap.asOf, generatedBy: `${snap.collector.name} ${snap.collector.version}`.slice(0, 80), practice: snap.collector.name === 'simulator', storeWarnings: this.storeWarnings, recomputePending: this.#recomputePending,
      budget: { limit: this.#params.attentionBudget, shown: today.length, held: held.length },
      clients: clients.map((c) => ({ ...c, name: names[c.clientId] ?? c.clientId, vertical: snap.clients.find((x) => x.id === c.clientId)!.vertical,
        open: today.filter((i) => i.proposal.clientId === c.clientId && i.status === 'open').length, inProgress: followed.filter((i) => i.proposal.clientId === c.clientId && i.status !== 'measured').length })),
      today, held, followed, decided: all.filter((i) => i.status === 'refused' || i.status === 'deferred'),
      refusals, names, trackRecord, sources: snap.sources, sinceLast: since,
      params: (Object.keys(PARAM_DEFS) as ParamName[]).map((name) => ({ name, value: this.#params[name], default: PARAM_DEFS[name].value, min: PARAM_DEFS[name].min, max: PARAM_DEFS[name].max })),
      paramHistory: this.#log.filter((e): e is Extract<LogEvent, { type: 'param_changed' }> => e.type === 'param_changed').map((e) => ({ date: e.date, name: e.id, from: e.from, to: e.to, by: e.by, ruleKey: e.rule ?? null })),
      planning, run,
    };
  }
}
