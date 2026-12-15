/**
 * The decision desk: turns engine candidates plus the append-only decision log into what a
 * human sees today. Enforces the attention budget, quiet periods after a refusal, deferrals,
 * and follows approved actions until their effect is measured.
 */
import { addDays, dayDiff, type Snapshot } from '../schema/index';
import type { Params } from './params';
import type { EngineResult, Proposal } from './types';
import { rank } from './run';

export type LogEvent =
  | { type: 'shown'; id: string; date: string; proposal: Proposal }
  // req: the page's id for one press, so a request sent twice is applied once
  | { type: 'approve'; id: string; date: string; req?: string }
  | { type: 'refuse'; id: string; date: string; reason: string; req?: string }
  | { type: 'defer'; id: string; date: string; until: string; req?: string }
  | { type: 'undo'; id: string; date: string; req?: string }
  | { type: 'withdrawn'; id: string; date: string }
  | { type: 'change_seen'; id: string; date: string; changeDate: string }
  | { type: 'measured'; id: string; date: string; outcome: Outcome }
  | { type: 'param_changed'; id: string; date: string; from: number; to: number; by: 'human' | 'learning'; /** the written learning rule that fired */ rule?: string }
  /** a goal entered or corrected by a human in the desk; id is the client */
  | { type: 'goal_set'; id: string; date: string; goal: StoredGoal };
export interface StoredGoal { kind: 'cpa' | 'roas'; target: number; monthlyBudget: number; valuePerConversion: number | null; marginRate: number | null; status: 'confirmed' | 'provisional' }
/** Reasons a human may give for saying no. A fixed list: free text never enters the log. */
export const REFUSE_REASON_KEYS = ['client_asked_not_to', 'already_done', 'term_is_relevant', 'client_approved_budget', 'evidence_not_convincing', 'wrong_timing', 'client_accepts_cost'] as const;
export interface Outcome {
  kind: 'restored' | 'not_restored' | 'effect';
  /** net value per month: low, middle, high */
  low: number | null; mid: number | null; high: number | null;
  /** change in spend per month and in conversions per month, each [low, middle, high] */
  cost?: [number, number, number]; conversions?: [number, number, number];
  /** confirmed: the low end of the net-value range is above zero. `final` is false for the first (two-week) reading. */
  verdict?: 'confirmed' | 'inconclusive' | 'contradicted';
  /** final and inconclusive: roughly how many weeks this account would need to show an effect of the promised size */
  needWeeks?: number;
  method: string; final: boolean; preFrom?: string; preTo?: string; postFrom?: string; postTo?: string; control?: string;
}
export type Status = 'open' | 'approved' | 'refused' | 'deferred' | 'change_seen' | 'measured' | 'withdrawn';
export interface Item { id: string; status: Status; proposal: Proposal; firstShown: string; decidedOn: string | null; until: string | null; reason: string | null; changeDate: string | null; outcome: Outcome | null; history: LogEvent[];
  /** dates on which this same fault was measured as fixed before it came back (only measured restorations count, never an undone approval) */
  fixedBefore: string[] }

/** Derive the current state of every item from the log. `undo` reverts the last human decision. */
export function reduce(log: readonly LogEvent[]): Map<string, Item> {
  const items = new Map<string, Item>();
  for (const e of log) {
    if (e.type === 'param_changed') continue;
    let it = items.get(e.id);
    if (e.type === 'shown') {
      if (!it || it.status === 'refused' || it.status === 'measured' || it.status === 'withdrawn') {
        const fixedBefore = [...(it?.fixedBefore ?? []), ...(it?.status === 'measured' && it.outcome?.kind === 'restored' ? [it.history.filter((h) => h.type === 'measured').at(-1)!.date] : [])];
        it = { id: e.id, status: 'open', proposal: e.proposal, firstShown: e.date, decidedOn: null, until: null, reason: null, changeDate: null, outcome: null, history: it?.history ?? [], fixedBefore };
        items.set(e.id, it);
      } else if (it.status === 'open' || it.status === 'deferred') { it.proposal = e.proposal; if (it.status === 'deferred') { it.status = 'open'; it.until = null; } }
      it.history.push(e); continue;
    }
    if (!it) continue;
    it.history.push(e);
    switch (e.type) {
      case 'approve': it.status = 'approved'; it.decidedOn = e.date; break;
      case 'refuse': it.status = 'refused'; it.decidedOn = e.date; it.reason = e.reason; break;
      case 'defer': it.status = 'deferred'; it.decidedOn = e.date; it.until = e.until; break;
      case 'undo': if (it.status === 'approved' || it.status === 'refused' || it.status === 'deferred') { it.status = 'open'; it.decidedOn = null; it.reason = null; it.until = null; } break;
      // a budget step taken on but never seen closes on its own when its month has ended: it no longer applies
      case 'withdrawn': if (it.status === 'open' || it.status === 'deferred' || (it.status === 'approved' && it.proposal.kind === 'budget_overpace')) it.status = 'withdrawn'; break;
      case 'change_seen': it.status = 'change_seen'; it.changeDate = e.changeDate; break;
      case 'measured': it.status = 'measured'; it.outcome = e.outcome; break; // a later, final reading replaces the provisional one
    }
  }
  return items;
}

function hash(s: string): number { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
/** New opportunities for a client are admitted once per evaluation cycle, to limit repeated looks. */
export function isEvalDay(clientId: string, asOf: string, every: number): boolean {
  return (dayDiff(asOf, '2020-01-01') + hash(clientId)) % every === 0;
}

export interface DeskDay { today: Proposal[]; held: { proposal: Proposal; reasonKey: 'over_budget' }[]; events: LogEvent[] }

/** Decide what is shown this morning. Returns the new log events to append (shown / withdrawn). */
export function planDay(res: EngineResult, log: readonly LogEvent[], params: Params): DeskDay {
  const items = reduce(log), events: LogEvent[] = [], asOf = res.asOf;
  const live = new Map(res.candidates.map((p) => [p.id, p]));
  for (const it of items.values()) if (it.status === 'open' && !live.has(it.id)) events.push({ type: 'withdrawn', id: it.id, date: asOf });
  for (const it of items.values()) if (it.status === 'approved' && it.proposal.kind === 'budget_overpace' && (it.decidedOn ?? asOf).slice(0, 7) < asOf.slice(0, 7)) events.push({ type: 'withdrawn', id: it.id, date: asOf });
  const eligible: Proposal[] = [];
  for (const p of res.candidates) {
    const it = items.get(p.id);
    if (it) {
      if (it.status === 'approved' || it.status === 'change_seen') continue;
      if (it.status === 'refused' && dayDiff(asOf, it.decidedOn!) < params.refuseQuietDays) continue;
      if (it.status === 'deferred' && asOf < it.until!) continue;
      // after a change was made, the same item stays quiet until the data no longer contain the time before the change
      if (it.status === 'measured' && dayDiff(asOf, it.changeDate ?? it.firstShown) < params.remeasureQuietDays) continue;
      if (it.status === 'open') { eligible.push(p); continue; }
    }
    if (p.cls === 'opportunity' && !isEvalDay(p.clientId, asOf, params.evalEveryDays) && !(it && it.status === 'deferred')) continue;
    eligible.push(p);
  }
  eligible.sort(rank);
  const broken = eligible.filter((p) => p.cls === 'broken');
  const room = Math.max(0, params.attentionBudget - broken.length);
  const opp = eligible.filter((p) => p.cls === 'opportunity');
  const today = [...broken, ...opp.slice(0, room)];
  for (const p of today) events.push({ type: 'shown', id: p.id, date: asOf, proposal: p });
  return { today, held: opp.slice(room).map((proposal) => ({ proposal, reasonKey: 'over_budget' as const })), events };
}

/** Look for the approved change in the account's change history and in the current facts. */
export function detectChanges(snap: Snapshot, log: readonly LogEvent[]): LogEvent[] {
  const out: LogEvent[] = [];
  for (const it of reduce(log).values()) {
    if (it.status !== 'approved') continue;
    const a = it.proposal.action, since = it.decidedOn!;
    let seen: string | null = null;
    if (a.type === 'set_budget') {
      const up = a.dailyBudget > Number(it.proposal.facts.budgetNow ?? 0);
      const ch = snap.changes.find((c) => c.resource === 'campaign_budget' && c.campaignId === a.campaignId && c.date >= since && (Number(c.newValue) > Number(c.oldValue)) === up);
      seen = ch?.date ?? null;
    } else if (a.type === 'set_target') {
      seen = snap.changes.find((c) => c.resource === 'bid_target' && c.campaignId === a.campaignId && c.date >= since)?.date ?? null;
    } else if (a.type === 'add_negative') {
      seen = snap.changes.find((c) => c.resource === 'negative_keyword' && c.campaignId === a.campaignId && c.date >= since && c.newValue === a.term)?.date ?? null;
    } else if (a.type === 'fix_ads') {
      const ok = snap.ads.filter((x) => x.campaignId === a.campaignId).every((x) => x.approval === 'approved');
      if (ok) seen = snap.changes.find((c) => c.resource === 'ad' && c.campaignId === a.campaignId && c.date >= since)?.date ?? addDays(snap.asOf, -1);
    } else if (a.type === 'fix_tracking') {
      seen = snap.changes.find((c) => c.resource === 'conversion_action' && c.clientId === a.clientId && c.date >= since && c.newValue === 'enabled')?.date ?? null;
    }
    if (seen) out.push({ type: 'change_seen', id: it.id, date: snap.asOf, changeDate: seen });
  }
  return out;
}

/** Days on which a client's results were not being counted (from tracking items in the log); performance is not judged on them. */
export function outageMasks(log: readonly LogEvent[], asOf: string): Record<string, [string, string][]> {
  const out: Record<string, [string, string][]> = Object.create(null);
  for (const e of log) if (e.type === 'shown' && e.proposal.kind === 'tracking_stopped') {
    const from = String(e.proposal.facts.zeroFrom ?? e.date);
    (out[e.proposal.clientId] ??= []).push([from, asOf]);
  }
  // close each range when the fix was seen, or when the alarm was withdrawn or refused (it was not an outage after all, or it is over)
  for (const e of log) {
    if (e.type !== 'change_seen' && e.type !== 'withdrawn' && e.type !== 'refuse' && e.type !== 'measured') continue;
    const clientId = e.id.startsWith('tracking_stopped:') ? e.id.slice('tracking_stopped:'.length) : null; if (!clientId) continue;
    const end = e.type === 'change_seen' ? e.changeDate : e.date;
    for (const r of out[clientId] ?? []) if (r[1] === asOf && r[0] <= end) r[1] = end;
  }
  return out;
}

/** Campaigns whose budget the human raised on an approved proposal of the desk (so the overspend check does not blame them). */
export function ownRaises(log: readonly LogEvent[]): Set<string> {
  const out = new Set<string>();
  for (const it of reduce(log).values()) if (it.proposal.kind === 'budget_limited_winner' && it.proposal.campaignId && ['approved', 'change_seen', 'measured'].includes(it.status)) out.add(it.proposal.campaignId);
  return out;
}
