import type { CaseKind, Action } from '../sim/world';
export type ProposalKind = CaseKind;
export interface Trace {
  /** key of the metric label in the interface dictionary */
  metric: string; value: number | string; unit: 'eur' | 'count' | 'share' | 'ratio' | 'text' | 'days';
  /** which rows were read */
  query: string; from: string; to: string;
  /** how the value was computed from those rows */
  formula: string;
}
export interface ValueRange { low: number; mid: number; high: number }
export interface Proposal {
  id: string; kind: ProposalKind; cls: 'broken' | 'opportunity';
  clientId: string; campaignId: string | null; term: string | null;
  /** computed values the text templates may use; nothing else may appear as a number */
  facts: Record<string, number | string>;
  evidence: Trace[];
  strength: 'fact' | 'strong' | 'moderate'; pValue: number | null;
  action: Action;
  /** expected net value toward the goal, currency per month; null when it cannot be estimated */
  value: ValueRange | null; valueReasonKey: string | null;
  effortMin: number;
  /** date on which the effect will be read if the change is made today */
  readOn: string;
  method: 'fact_restored' | 'pre_post_with_control';
  restartsLearning: boolean;
  /** set by the check: the value is clearly positive given the uncertainty it can quantify */
  gateOk: boolean;
  /** stricter p-value limit for this family, when one applies */
  maxP?: number;
}
export interface Refusal {
  clientId: string; campaignId: string | null; check: ProposalKind | 'goal' | 'source';
  reasonKey: 'within_noise' | 'tracking_watch' | 'too_few_conversions' | 'learning' | 'would_exceed_plan' | 'tracking_broken' | 'source_failed' | 'value_too_small' | 'no_goal' | 'over_plan_but_efficient' | 'brand_needs_lead' | 'too_few_for_target' | 'buying_intent' | 'one_change_at_a_time' | 'own_raise' | 'brand_term';
  facts: Record<string, number | string>;
}
export interface ClientSummary {
  clientId: string; goalKind: 'cpa' | 'roas'; goalTarget: number; goalStatus: 'confirmed' | 'provisional';
  /** goal metric over the last safe window, with its interval */
  actual: number | null; actualLow: number | null; actualHigh: number | null;
  course: 'on' | 'likely_on' | 'at_risk' | 'off' | 'unknown';
  conversions: number; cost: number; from: string; to: string;
  monthSpend: number; monthProjected: number; monthPlan: number;
  /** month heading over the plan by more than overPlanFactor: percent over (projected ÷ plan − 1), else null */
  overPct: number | null;
  dataOk: boolean;
}
export interface EngineResult {
  asOf: string; paramsVersion: number;
  candidates: Proposal[]; refusals: Refusal[]; clients: ClientSummary[];
  stats: { tests: number; rows: number };
}
