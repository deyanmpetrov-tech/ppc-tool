/**
 * Bounded learning from what people decided and what was measured (hard rule 6).
 * - Only the written rules below exist. Each changes ONE setting by one fixed step.
 * - Every change goes through setParam: inside the written bounds, and safeguards can only tighten.
 * - A setting is changed at most once in 28 days, and every change is written to the signed log.
 * - Nothing here touches rules, texts or code. A person can put any setting back (also logged).
 */
import { addDays } from '../schema/index';
import { reduce, type LogEvent } from './desk';
import { PARAM_DEFS, type ParamName, type Params } from './params';

export interface Lesson { name: ParamName; to: number; ruleKey: 'refused_as_unconvincing_terms' | 'refused_as_unconvincing' | 'budget_was_approved' | 'effects_contradicted' | 'ranges_missed'; count: number }
const clamp = (name: ParamName, v: number) => Math.min(PARAM_DEFS[name].max, Math.max(PARAM_DEFS[name].min, v));
const round = (v: number) => Number(v.toPrecision(3));

export function learn(log: readonly LogEvent[], params: Params, asOf: string): Lesson[] {
  const items = [...reduce(log).values()], since = (days: number) => addDays(asOf, -days);
  const recentlyChanged = new Set(log.filter((e) => e.type === 'param_changed' && e.date > since(28)).map((e) => e.id));
  const out: Lesson[] = [];
  const propose = (name: ParamName, to: number, ruleKey: Lesson['ruleKey'], count: number) => {
    const v = round(clamp(name, to)); if (v !== params[name] && !recentlyChanged.has(name) && !out.some((l) => l.name === name)) out.push({ name, to: v, ruleKey, count });
  };
  const refused = (reason: string, kinds: string[]) => items.filter((i) => i.status === 'refused' && i.reason === reason && (i.decidedOn ?? '') > since(56) && kinds.includes(i.proposal.kind)).length;
  // 1–2. People keep saying "the evidence does not convince me": ask for stronger evidence before proposing.
  const t = refused('evidence_not_convincing', ['wasted_search_term']); if (t >= 3) propose('termMaxP', params.termMaxP / 2, 'refused_as_unconvincing_terms', t);
  const o = refused('evidence_not_convincing', ['campaign_over_target', 'budget_limited_winner']); if (o >= 3) propose('maxP', params.maxP / 2, 'refused_as_unconvincing', o);
  // 3. Overspend alarms keep meeting "the client approved the higher budget": demand a clearer jump when no change is on record.
  const b = refused('client_approved_budget', ['budget_overpace']); if (b >= 3) propose('spendJumpZ', params.spendJumpZ + 0.5, 'budget_was_approved', b);
  // 4. Measured effects went the wrong way: propose only larger opportunities.
  const finals = items.filter((i) => i.outcome?.kind === 'effect' && i.outcome.final && i.proposal.cls === 'opportunity' && (i.changeDate ?? '') > since(180));
  const bad = finals.filter((i) => i.outcome!.verdict === 'contradicted').length; if (bad >= 2) propose('minMonthlyValue', params.minMonthlyValue * 1.5, 'effects_contradicted', bad);
  // 5. Promised ranges keep missing what was measured: state wider ranges (never narrower).
  const judged = finals.filter((i) => i.proposal.value && i.outcome!.low !== null && i.outcome!.high !== null);
  const missed = judged.filter((i) => i.outcome!.high! < i.proposal.value!.low || i.outcome!.low! > i.proposal.value!.high).length;
  if (judged.length >= 8 && missed / judged.length > 0.4) propose('rangeWidth', params.rangeWidth + 0.1, 'ranges_missed', missed);
  return out;
}
