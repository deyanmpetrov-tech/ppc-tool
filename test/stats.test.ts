import { describe, it, expect } from 'vitest';
import { wilson, poissonInterval, cpaInterval, benjaminiHochberg, binomTailLE, poissonRateTest,
  shrinkRate, median, mad, quantile, normalCdf } from '../src/stats/core';
import { rng } from '../src/stats/rng';

describe('intervals', () => {
  it('Wilson 90% for 5/100 matches the hand-computed value', () => {
    const w = wilson(5, 100, 0.90);
    expect(w.low).toBeCloseTo(0.0245, 3);
    expect(w.high).toBeCloseTo(0.0992, 3);
  });
  it('Wilson handles 0 successes without collapsing to zero width', () => {
    const w = wilson(0, 40, 0.90);
    expect(w.low).toBe(0);
    expect(w.high).toBeGreaterThan(0.03);
  });
  it('exact Poisson 90% interval: 10 -> 5.43..16.96, 30 -> 21.6..40.7', () => {
    const a = poissonInterval(10, 0.90);
    expect(a.low).toBeCloseTo(5.43, 1); expect(a.high).toBeCloseTo(16.96, 1);
    const b = poissonInterval(30, 0.90);
    expect(b.low).toBeCloseTo(21.6, 1); expect(b.high).toBeCloseTo(40.7, 1);
  });
  it('Poisson interval at 0 has low 0 and high ~3.0', () => {
    const z = poissonInterval(0, 0.90);
    expect(z.low).toBe(0); expect(z.high).toBeCloseTo(2.996, 2);
  });
  it('CPA interval is asymmetric and unbounded above at zero conversions', () => {
    const c = cpaInterval(1000, 10, 0.90);
    expect(c.low).toBeCloseTo(1000 / 16.96, 0); expect(c.high).toBeCloseTo(1000 / 5.43, 0);
    expect(cpaInterval(500, 0, 0.90).high).toBe(Infinity);
  });
});

describe('tests and multiplicity', () => {
  it('binomial lower tail', () => {
    expect(binomTailLE(0, 100, 0.05)).toBeCloseTo(Math.pow(0.95, 100), 10);
    expect(binomTailLE(2, 10, 0.5)).toBeCloseTo(56 / 1024, 10);
  });
  it('Poisson rate test: equal rates give large p, very different give small', () => {
    expect(poissonRateTest(10, 1000, 10, 1000).p).toBeGreaterThan(0.5);
    expect(poissonRateTest(40, 1000, 10, 1000).p).toBeLessThan(0.001);
  });
  it('Benjamini-Hochberg keeps the textbook set', () => {
    const p = [0.001, 0.008, 0.039, 0.041, 0.042, 0.06, 0.074, 0.205, 0.212, 0.216];
    const keep = benjaminiHochberg(p, 0.05);
    expect(keep.filter(Boolean).length).toBe(2);
    expect(benjaminiHochberg([0.5, 0.6], 0.1)).toEqual([false, false]);
    expect(benjaminiHochberg([], 0.1)).toEqual([]);
  });
  it('BH controls false discoveries on pure noise (seeded)', () => {
    const r = rng(7); let any = 0; const runs = 400;
    for (let i = 0; i < runs; i++) {
      const ps = Array.from({ length: 30 }, () => r.next());
      if (benjaminiHochberg(ps, 0.1).some(Boolean)) any++;
    }
    expect(any / runs).toBeLessThan(0.15);
  });
});

describe('shrinkage and robust stats', () => {
  it('shrinks small samples toward the prior and leaves big ones alone', () => {
    expect(shrinkRate(0, 10, 0.05, 200)).toBeCloseTo(10 / 210, 6);
    expect(shrinkRate(500, 10000, 0.02, 200)).toBeCloseTo(504 / 10200, 6);
  });
  it('median, MAD, quantile, normal cdf', () => {
    expect(median([3, 1, 2])).toBe(2); expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(mad([1, 1, 2, 2, 4, 6, 9])).toBe(1);
    expect(quantile([1, 2, 3, 4, 5], 0.5)).toBe(3);
    expect(normalCdf(1.6449)).toBeCloseTo(0.95, 3);
  });
});

describe('rng', () => {
  it('is deterministic per seed and differs across seeds', () => {
    const a = rng(1), b = rng(1), c = rng(2);
    const xs = [a.next(), a.next()], ys = [b.next(), b.next()];
    expect(xs).toEqual(ys); expect(c.next()).not.toBe(xs[0]);
  });
  it('poisson and binomial have the right means', () => {
    const r = rng(3); let s = 0, t = 0; const n = 4000;
    for (let i = 0; i < n; i++) { s += r.poisson(3.2); t += r.binomial(50, 0.1); }
    expect(s / n).toBeCloseTo(3.2, 0); expect(t / n).toBeCloseTo(5, 0);
    let big = 0; for (let i = 0; i < 500; i++) big += r.poisson(400);
    expect(big / 500).toBeGreaterThan(390); expect(big / 500).toBeLessThan(410);
  });
});
