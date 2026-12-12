/**
 * Statistics core. Pure, deterministic functions. Sources: docs/RESEARCH.md §2.
 * Wilson interval: Brown, Cai, DasGupta 2001. Exact Poisson interval via chi-square/gamma
 * quantiles. Benjamini–Hochberg 1995. Empirical-Bayes shrinkage: Efron & Morris 1975.
 */
export interface Interval { low: number; high: number; level: number }

export function normalCdf(z: number): number {
  // Abramowitz–Stegun 7.1.26 on erf
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z / 2);
  return z >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
}
export function normalQuantile(p: number): number {
  let lo = -10, hi = 10;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (normalCdf(m) < p) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

function lnGamma(x: number): number {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x, tmp = x + 5.5; tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (const cj of c) ser += cj / ++y;
  return -tmp + Math.log(2.5066282746310005 * ser / x);
}
/** Regularised lower incomplete gamma P(a, x). */
export function gammaP(a: number, x: number): number {
  if (x <= 0) return 0;
  if (x < a + 1) {
    let ap = a, sum = 1 / a, del = sum;
    for (let n = 0; n < 500; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-14) break; }
    return sum * Math.exp(-x + a * Math.log(x) - lnGamma(a));
  }
  let b = x + 1 - a, c = 1 / 1e-300, d = 1 / b, h = d;
  for (let i = 1; i < 500; i++) {
    const an = -i * (i - a); b += 2;
    d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300;
    c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-14) break;
  }
  return 1 - Math.exp(-x + a * Math.log(x) - lnGamma(a)) * h;
}
function gammaQuantile(a: number, p: number): number {
  let lo = 0, hi = Math.max(10, a * 4 + 40);
  while (gammaP(a, hi) < p) hi *= 2;
  for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (gammaP(a, m) < p) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

/** Wilson score interval for a proportion. */
export function wilson(successes: number, n: number, level = 0.9): Interval {
  if (n <= 0) return { low: 0, high: 1, level };
  const z = normalQuantile(1 - (1 - level) / 2), p = successes / n, z2 = z * z;
  const centre = (p + z2 / (2 * n)) / (1 + z2 / n);
  const half = (z / (1 + z2 / n)) * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n));
  return { low: successes === 0 ? 0 : Math.max(0, centre - half), high: successes === n ? 1 : Math.min(1, centre + half), level };
}

/** Exact (Garwood) interval for a Poisson count. Fractional counts are allowed. */
export function poissonInterval(count: number, level = 0.9): Interval {
  const a = (1 - level) / 2;
  return { low: count <= 0 ? 0 : gammaQuantile(count, a), high: gammaQuantile(count + 1, 1 - a), level };
}

/** Cost per conversion interval: spend treated as fixed, conversions as Poisson. */
export function cpaInterval(cost: number, conversions: number, level = 0.9): Interval {
  const c = poissonInterval(conversions, level);
  return { low: cost / c.high, high: c.low <= 0 ? Infinity : cost / c.low, level };
}

function lnChoose(n: number, k: number): number { return lnGamma(n + 1) - lnGamma(k + 1) - lnGamma(n - k + 1); }
/** P(X <= k) for X ~ Binomial(n, p). */
export function binomTailLE(k: number, n: number, p: number): number {
  if (k < 0) return 0; if (k >= n) return 1;
  if (p <= 0) return 1; if (p >= 1) return 0;
  let s = 0;
  for (let i = 0; i <= Math.floor(k); i++) s += Math.exp(lnChoose(n, i) + i * Math.log(p) + (n - i) * Math.log(1 - p));
  return Math.min(1, s);
}
/** P(X <= k) for X ~ Poisson(lambda). */
export function poissonTailLE(k: number, lambda: number): number {
  if (k < 0) return 0; if (lambda <= 0) return 1;
  return 1 - gammaP(Math.floor(k) + 1, lambda);
}

/**
 * Two-sided test that two Poisson rates are equal (events a over exposure ea vs b over eb).
 * Conditional on the total, a ~ Binomial(a+b, ea/(ea+eb)). Normal approximation with
 * continuity correction for totals > 400, exact otherwise.
 */
export function poissonRateTest(a: number, ea: number, b: number, eb: number): { p: number; ratio: number } {
  const n = Math.round(a + b), k = Math.round(a), pi = ea / (ea + eb);
  const ratio = (eb > 0 && b > 0) ? (a / ea) / (b / eb) : Infinity;
  if (n === 0) return { p: 1, ratio: 1 };
  if (n > 400) {
    const z = (Math.abs(k - n * pi) - 0.5) / Math.sqrt(n * pi * (1 - pi));
    return { p: Math.min(1, 2 * (1 - normalCdf(Math.max(0, z)))), ratio };
  }
  const lower = binomTailLE(k, n, pi), upper = 1 - binomTailLE(k - 1, n, pi);
  return { p: Math.min(1, 2 * Math.min(lower, upper)), ratio };
}

/** Benjamini–Hochberg: which hypotheses are rejected at false-discovery level q. */
export function benjaminiHochberg(pValues: number[], q: number): boolean[] {
  const m = pValues.length; if (m === 0) return [];
  const order = pValues.map((p, i) => ({ p, i })).sort((x, y) => x.p - y.p);
  let cut = -1;
  order.forEach((o, rank) => { if (o.p <= ((rank + 1) / m) * q) cut = rank; });
  const out = new Array<boolean>(m).fill(false);
  for (let r = 0; r <= cut; r++) out[order[r]!.i] = true;
  return out;
}

/** Empirical-Bayes shrinkage of a rate toward a prior rate with strength k pseudo-trials. */
export function shrinkRate(successes: number, trials: number, priorRate: number, k: number): number {
  return (successes + priorRate * k) / (trials + k);
}

export function sum(xs: number[]): number { let s = 0; for (const x of xs) s += x; return s; }
export function mean(xs: number[]): number { return xs.length ? sum(xs) / xs.length : 0; }
export function quantile(xs: number[], q: number): number {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b), pos = (s.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
  return s[lo]! + (s[hi]! - s[lo]!) * (pos - lo);
}
export function median(xs: number[]): number { return quantile(xs, 0.5); }
export function mad(xs: number[]): number { const m = median(xs); return median(xs.map((x) => Math.abs(x - m))); }

/** 95th percentile of Student's t (the upper end of a 90% two-sided interval) for small samples. Student 1908; tabulated values. */
export function tQuantile90(df: number): number {
  const T = [Infinity, 6.314, 2.920, 2.353, 2.132, 2.015, 1.943, 1.895, 1.860, 1.833, 1.812, 1.796, 1.782, 1.771, 1.761, 1.753, 1.746, 1.740, 1.734, 1.729, 1.725];
  if (df < 1) return 12.706; // one observation each side: almost nothing can be said
  if (df <= 20) return T[Math.floor(df)]!;
  return df <= 30 ? 1.697 : df <= 60 ? 1.671 : 1.645;
}

/** Regularised incomplete beta I_x(a, b) by continued fraction (Numerical Recipes §6.4). */
export function betaInc(x: number, a: number, b: number): number {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  const cf = (x2: number, a2: number, b2: number) => {
    let c = 1, d = 1 - (a2 + b2) * x2 / (a2 + 1); if (Math.abs(d) < 1e-30) d = 1e-30; d = 1 / d; let h = d;
    for (let m = 1; m <= 200; m++) {
      const m2 = 2 * m; let aa = m * (b2 - m) * x2 / ((a2 + m2 - 1) * (a2 + m2));
      d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; h *= d * c;
      aa = -(a2 + m) * (a2 + b2 + m) * x2 / ((a2 + m2) * (a2 + m2 + 1));
      d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; const del = d * c; h *= del;
      if (Math.abs(del - 1) < 3e-12) break;
    }
    return h;
  };
  return x < (a + 1) / (a + b + 2) ? bt * cf(x, a, b) / a : 1 - bt * cf(1 - x, b, a) / b;
}
/** P(T ≤ t) for Student's t with df degrees of freedom (Student 1908). */
export function tCdf(t: number, df: number): number {
  const x = df / (df + t * t), tail = 0.5 * betaInc(x, df / 2, 0.5);
  return t >= 0 ? 1 - tail : tail;
}
