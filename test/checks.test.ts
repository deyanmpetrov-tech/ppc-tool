import { describe, it, expect } from 'vitest';
import { replay } from '../src/sim/replay';
import type { CaseKind } from '../src/sim/world';

const SEED = Number(process.env.SEED ?? 1);
const KINDS: CaseKind[] = ['tracking_stopped', 'ads_disapproved', 'budget_overpace', 'budget_limited_winner', 'wasted_search_term', 'campaign_over_target'];

// Every rule has a fixture that fires and one that stays quiet.
describe.each(KINDS)('check %s', (kind) => {
  it('fires on accounts where the case is planted, and only there', () => {
    const r = replay({ world: { seed: SEED, accounts: 8, quietShare: 0, casesPerAccount: 1, kinds: [kind], size: 'large', caseWindow: [75, 95] }, days: 150, warmup: 70 });
    const mine = r.shown.filter((s) => s.proposal.kind === kind);
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.filter((s) => s.matched).length / mine.length).toBeGreaterThanOrEqual(0.8);
    // handled = proposed, or deliberately handed to the account lead / held back with a stated reason
    const ROUTED = ['brand_needs_lead', 'would_exceed_plan', 'too_few_for_target', 'one_change_at_a_time', 'buying_intent'];
    const planted = r.cases.length, caught = r.cases.filter((c) => r.shown.some((s) => s.matched === c)).length;
    const routed = r.missed.filter((c, i) => ROUTED.includes(r.missedReasons[i]!)).length;
    expect((caught + routed) / planted).toBeGreaterThanOrEqual(0.7);
  });
  it('stays quiet on accounts with nothing planted', () => {
    const r = replay({ world: { seed: SEED, accounts: 8, quietShare: 1, size: 'large' }, days: 150, warmup: 70 });
    expect(r.shown.filter((s) => s.proposal.kind === kind).length).toBe(0);
  });
});

describe('small accounts', () => {
  it('never produce an opportunity proposal that loses money, and say why they wait', () => {
    const r = replay({ world: { seed: SEED, accounts: 12, quietShare: 0.3, size: 'small' }, days: 160, warmup: 70 });
    expect(r.harmful).toBe(0);
    // a missed opportunity must come with a stated reason (overspend and rejected-ad cases can simply not apply)
    const opp = r.missed.filter((c) => c.kind !== 'ads_disapproved' && c.kind !== 'budget_overpace');
    const unexplained = opp.filter((c) => r.missedReasons[r.missed.indexOf(c)] === 'NO REASON').length;
    expect(unexplained).toBeLessThanOrEqual(1);
  });
});

describe('whole pipeline on a mixed portfolio', () => {
  const r = replay({ world: { seed: SEED }, days: 170, warmup: 70 });
  it('catches most broken things', () => { expect(r.recall.broken[0] / Math.max(1, r.recall.broken[1])).toBeGreaterThanOrEqual(0.8); });
  it('keeps false alarms on quiet accounts rare', () => { expect(r.falseAlarmsQuiet).toBeLessThanOrEqual(1); });
  it('creates positive decision value and no harmful opportunity', () => { expect(r.decisionValuePerMonth).toBeGreaterThan(0); expect(r.harmful).toBe(0); });
  it('respects the attention budget every day', () => { expect(r.maxShownPerDay).toBeLessThanOrEqual(10); });
  it('never confirms an effect that was not real', () => { expect(r.verdicts.confirmedRight).toBe(r.verdicts.confirmed); });
});
