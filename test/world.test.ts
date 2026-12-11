import { describe, it, expect } from 'vitest';
import { World } from '../src/sim/world';
import { Snapshot } from '../src/schema/index';

const SEED = Number(process.env.SEED ?? 1);
describe('simulator', () => {
  it('is fully determined by its seed', () => {
    const a = new World({ seed: SEED, accounts: 6 }).run(60).snapshot();
    const b = new World({ seed: SEED, accounts: 6 }).run(60).snapshot();
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    const c = new World({ seed: SEED + 1, accounts: 6 }).run(60).snapshot();
    expect(JSON.stringify(c)).not.toBe(JSON.stringify(a));
  });
  it('emits snapshots that satisfy the shared schema', () => {
    const s = new World({ seed: SEED, accounts: 8 }).run(100).snapshot();
    expect(() => Snapshot.parse(s)).not.toThrow();
    expect(s.daily.length).toBeGreaterThan(1000);
  });
  it('respects conversion lag: recent days gain conversions later', () => {
    const w = new World({ seed: SEED, accounts: 10, quietShare: 1 }).run(80);
    const early = w.snapshot(80), sumOn = (s: typeof early, d: string) => s.daily.filter((r) => r.date === d).reduce((a, r) => a + r.conversions, 0);
    w.run(20); const late = w.snapshot(100);
    let grew = 0; for (let t = 74; t < 80; t++) { const d = w.dateOf(t); if (sumOn(late, d) > sumOn(early, d)) grew++; expect(sumOn(late, d)).toBeGreaterThanOrEqual(sumOn(early, d)); }
    expect(grew).toBeGreaterThan(0);
  });
  it('an action changes only later days, and the twin world gives its true effect', () => {
    const mk = () => new World({ seed: SEED, accounts: 20, quietShare: 0, casesPerAccount: 3 });
    const a = mk().run(90), b = mk().run(90);
    const pc = a.cases.find((c) => c.kind === 'wasted_search_term');
    expect(pc).toBeTruthy();
    b.apply({ type: 'add_negative', campaignId: pc!.campaignId, term: pc!.term! });
    a.run(30); b.run(30);
    expect(b.expNet(0, 90)).toBeCloseTo(a.expNet(0, 90), 6);
    expect(b.expNet(90, 120) - a.expNet(90, 120)).toBeGreaterThan(0);
    expect(b.snapshot().changes.some((c) => c.resource === 'negative_keyword' && c.newValue === pc!.term)).toBe(true);
  });
  it('quiet worlds contain no planted cases', () => {
    expect(new World({ seed: SEED, quietShare: 1 }).cases.length).toBe(0);
  });
});
