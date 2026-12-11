/**
 * Every setting the engine uses: value, bounds, and whether learning may move it.
 * Learning writes only here, only inside [min, max], and every change is a logged event.
 * Sources for defaults: docs/RESEARCH.md §2 ("judgement" where the source gives no number).
 */
export interface ParamDef { value: number; min: number; max: number; learnable: boolean; safeguard: 'tighten-only-down' | 'tighten-only-up' | 'none' }
export const PARAM_DEFS = {
  intervalLevel:        { value: 0.90, min: 0.90, max: 0.90, learnable: false, safeguard: 'none' },
  fdrQ:                 { value: 0.10, min: 0.05, max: 0.10, learnable: true,  safeguard: 'tighten-only-down' },
  maxP:                 { value: 0.01, min: 0.001, max: 0.01, learnable: true, safeguard: 'tighten-only-down' },
  termMaxP:             { value: 0.002, min: 0.0002, max: 0.002, learnable: true, safeguard: 'tighten-only-down' },
  termNullFactor:       { value: 0.7,  min: 0.3,  max: 0.7,  learnable: true,  safeguard: 'tighten-only-down' },
  spendJumpZ:           { value: 3.0,  min: 3.0,  max: 5.0,  learnable: true,  safeguard: 'tighten-only-up' },
  remeasureQuietDays:   { value: 98,   min: 84,   max: 120,  learnable: false, safeguard: 'none' },
  minWeeklyCv:          { value: 0.25, min: 0.20, max: 0.50, learnable: true,  safeguard: 'tighten-only-up' },
  targetStep:           { value: 0.15, min: 0.10, max: 0.20, learnable: false, safeguard: 'none' },
  minConvForTarget:     { value: 15,   min: 15,   max: 30,   learnable: true,  safeguard: 'tighten-only-up' },
  shrinkClicks:         { value: 300,  min: 100,  max: 600,  learnable: true,  safeguard: 'none' },
  minConvCompare:       { value: 10,   min: 10,   max: 20,   learnable: true,  safeguard: 'tighten-only-up' },
  attentionBudget:      { value: 10,   min: 3,    max: 10,   learnable: true,  safeguard: 'tighten-only-down' },
  refuseQuietDays:      { value: 28,   min: 14,   max: 56,   learnable: false, safeguard: 'none' },
  lagDaysLeadgen:       { value: 7,    min: 3,    max: 14,   learnable: false, safeguard: 'none' },
  lagDaysEcommerce:     { value: 14,   min: 7,    max: 30,   learnable: false, safeguard: 'none' },
  windowDays:           { value: 28,   min: 28,   max: 84,   learnable: false, safeguard: 'none' },
  postDays:             { value: 14,   min: 14,   max: 28,   learnable: false, safeguard: 'none' },
  lostBudgetShareMin:   { value: 0.20, min: 0.15, max: 0.40, learnable: true,  safeguard: 'tighten-only-up' },
  budgetStepMax:        { value: 0.30, min: 0.10, max: 0.30, learnable: false, safeguard: 'none' },
  marginalEffLow:       { value: 0.50, min: 0.40, max: 0.80, learnable: true,  safeguard: 'none' },
  marginalEffHigh:      { value: 1.00, min: 0.80, max: 1.00, learnable: true,  safeguard: 'none' },
  overTargetFactor:     { value: 1.20, min: 1.10, max: 1.50, learnable: true,  safeguard: 'tighten-only-up' },
  overPlanFactor:       { value: 1.15, min: 1.10, max: 1.30, learnable: false, safeguard: 'none' },
  minMonthlyValue:      { value: 20,   min: 10,   max: 200,  learnable: true,  safeguard: 'tighten-only-up' },
  evalEveryDays:        { value: 7,    min: 7,    max: 14,   learnable: false, safeguard: 'none' },
  rangeWidth:           { value: 1.0,  min: 0.8,  max: 1.5,  learnable: true,  safeguard: 'none' },
} satisfies Record<string, ParamDef>;
for (const d of Object.values(PARAM_DEFS)) Object.freeze(d);
Object.freeze(PARAM_DEFS);
export type ParamName = keyof typeof PARAM_DEFS;
export type Params = Record<ParamName, number>;
export const PARAMS_VERSION = 1;

export function defaultParams(): Params {
  return Object.fromEntries(Object.entries(PARAM_DEFS).map(([k, d]) => [k, d.value])) as Params;
}
/** Validated change of one setting. Returns the new params or throws with a plain reason. */
export function setParam(p: Params, name: ParamName, value: number, by: 'human' | 'learning'): Params {
  if (!Object.hasOwn(PARAM_DEFS, name)) throw new Error(`unknown setting`);
  const d: ParamDef = PARAM_DEFS[name];
  if (!Number.isFinite(value)) throw new Error(`${name}: not a number`);
  if (value < d.min || value > d.max) throw new Error(`${name}: ${value} is outside ${d.min}–${d.max}`);
  if (by === 'learning') {
    if (!d.learnable) throw new Error(`${name}: learning may not change this setting`);
    if (d.safeguard === 'tighten-only-down' && value > p[name]) throw new Error(`${name}: learning may only tighten (lower) this safeguard`);
    if (d.safeguard === 'tighten-only-up' && value < p[name]) throw new Error(`${name}: learning may only tighten (raise) this safeguard`);
  }
  return { ...p, [name]: value };
}
