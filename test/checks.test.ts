import { describe, it, expect } from 'vitest';
import { replay } from '../src/sim/replay';
import { World, type CaseKind } from '../src/sim/world';
import { runEngine } from '../src/engine/run';
import { defaultParams } from '../src/engine/params';

const SEED = Number(process.env.SEED ?? 1);
const KINDS: CaseKind[] = ['tracking_stopped', 'ads_disapproved', 'budget_overpace', 'budget_limited_winner', 'wasted_search_term', 'campaign_over_target'];

// Every rule has a fixture that fires and one that stays quiet.
describe.each(KINDS)('check %s', (kind) => {
  it('fires on accounts where the case is planted, and only there', () => {
    // 20 planted cases, not 8: with 8 the share moves by 12 points per case and the floor below fails by chance.
    // Measured over 80 cases (10 seeds) the weakest check handles 81%; the floor of 65% is what chance alone will not break.
    const r = replay({ world: { seed: SEED, accounts: 20, quietShare: 0, casesPerAccount: 1, kinds: [kind], size: 'large', caseWindow: [75, 95] }, days: 150, warmup: 70 });
    const mine = r.shown.filter((s) => s.proposal.kind === kind);
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.filter((s) => s.matched).length / mine.length).toBeGreaterThanOrEqual(0.8);
    // handled = proposed, or deliberately handed to the account lead / held back with a stated reason
    const ROUTED = ['brand_needs_lead', 'would_exceed_plan', 'too_few_for_target', 'one_change_at_a_time', 'buying_intent', 'brand_term'];
    const planted = r.cases.length, caught = r.cases.filter((c) => r.shown.some((s) => s.matched === c)).length;
    const routed = r.missed.filter((c, i) => ROUTED.includes(r.missedReasons[i]!)).length;
    expect((caught + routed) / planted).toBeGreaterThanOrEqual(0.65);
  }, 60_000);
  it('stays quiet on accounts with nothing planted', () => {
    const r = replay({ world: { seed: SEED, accounts: 8, quietShare: 1, size: 'large' }, days: 150, warmup: 70 });
    expect(r.shown.filter((s) => s.proposal.kind === kind).length).toBe(0);
  });
});

describe('searches for the client by name', () => {
  it('are always handed to the account lead: in the own-name campaign, and anywhere else when they contain a brand word from the plan', () => {
    const w = new World({ seed: SEED, accounts: 8, quietShare: 0, kinds: ['wasted_search_term'], size: 'large', casesPerAccount: 1 }); w.run(90);
    const snap = w.snapshot(), brand = snap.campaigns.find((k) => k.role === 'brand')!, other = snap.campaigns.find((k) => k.role !== 'brand' && k.clientId === brand.clientId)!;
    const base = snap.searchTerms.find((t) => t.campaignId === brand.id)!, waste = { clicks: 900, cost: 900, conversions: 0 };
    snap.clients.find((c) => c.id === brand.clientId)!.brandTerms = ['Acme'];
    snap.searchTerms.push({ ...base, term: 'acme company', ...waste }, { ...base, term: 'cheap jobs', ...waste },
      { ...base, campaignId: other.id, term: 'acme jobs', ...waste }, { ...base, campaignId: other.id, term: 'plumbing jobs', ...waste });
    const r = runEngine(snap, w.goals(), defaultParams());
    for (const term of ['acme company', 'cheap jobs', 'acme jobs']) {
      expect(r.candidates.some((c) => c.term === term), term).toBe(false);
      expect(r.refusals.some((x) => x.reasonKey === 'brand_term' && x.facts.term === term), term).toBe(true);
    }
    expect(r.candidates.some((c) => c.term === 'plumbing jobs')).toBe(true);
  });
  it('an overspend card in an account whose counting is broken says so and gives no money estimate', () => {
    const w = new World({ seed: SEED, accounts: 8, quietShare: 0, kinds: ['budget_overpace'], size: 'large', casesPerAccount: 1, caseWindow: [75, 80] }); w.run(95);
    const snap = w.snapshot(), first = runEngine(snap, w.goals(), defaultParams()).candidates.find((c) => c.kind === 'budget_overpace')!;
    expect(first.facts.countingBroken).toBeUndefined();
    const masks = { [first.clientId]: [[snap.asOf.slice(0, 8) + '01', snap.asOf] as [string, string]] };
    const blind = runEngine(snap, w.goals(), defaultParams(), masks).candidates.find((c) => c.id === first.id);
    if (blind) { expect(blind.facts.countingBroken).toBe(1); expect(blind.value).toBeNull(); }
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
