import { describe, it, expect } from 'vitest';
import { replay } from '../src/sim/replay';
import { cardText } from '../src/ui/cards';

const SEED = Number(process.env.SEED ?? 1);

describe('hand-over to the website person', () => {
  it('names the recipient on its own: never a condition, never a parenthesis; the condition and the button press are separate fields', () => {
    const r = replay({ world: { seed: SEED, accounts: 20, quietShare: 0, casesPerAccount: 1, kinds: ['tracking_stopped', 'ads_disapproved'], size: 'large', caseWindow: [75, 95] }, days: 140, warmup: 70 });
    let seen = 0;
    for (const s of r.shown) for (const lang of ['en', 'bg'] as const) {
      const c = cardText({ id: s.proposal.id, status: 'open', proposal: s.proposal, firstShown: '', decidedOn: null, until: null, reason: null, changeDate: null, outcome: null, history: [], fixedBefore: [] }, {}, 'leadgen', lang);
      if (!c.handover) continue; seen++;
      expect(c.handover.to).not.toMatch(/[()]|Only|Само|press|натисни/);
      expect(c.handover.how.length).toBeGreaterThan(0); expect(c.handover.after).toMatch(/I will do this|Ще го направя/);
      if (c.handover.when) expect(c.handover.when).toMatch(/Removed/);
    }
    expect(seen).toBeGreaterThan(0);
  }, 120_000);
});
