/** Seeded random numbers (mulberry32). Every stochastic step in the system takes one of these. */
export interface Rng {
  next(): number;
  normal(): number;
  poisson(lambda: number): number;
  binomial(n: number, p: number): number;
  gamma(shape: number): number;
  int(n: number): number;
  fork(label: string): Rng;
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function rng(seed: number): Rng {
  let a = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const normal = () => {
    let u = 0; while (u === 0) u = next();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * next());
  };
  const poisson = (lambda: number): number => {
    if (lambda <= 0) return 0;
    if (lambda > 60) return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * normal()));
    const L = Math.exp(-lambda); let k = 0, p = 1;
    do { k++; p *= next(); } while (p > L);
    return k - 1;
  };
  const binomial = (n: number, p: number): number => {
    if (n <= 0 || p <= 0) return 0; if (p >= 1) return n;
    if (n > 200) {
      if (n * p < 30) return Math.min(n, poisson(n * p));
      return Math.min(n, Math.max(0, Math.round(n * p + Math.sqrt(n * p * (1 - p)) * normal())));
    }
    let k = 0; for (let i = 0; i < n; i++) if (next() < p) k++;
    return k;
  };
  const gamma = (shape: number): number => { // Marsaglia–Tsang
    if (shape < 1) return gamma(shape + 1) * Math.pow(next() || 1e-12, 1 / shape);
    const d = shape - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (;;) {
      let x = normal(), v = 1 + c * x; if (v <= 0) continue;
      v = v * v * v; const u = next();
      if (Math.log(u || 1e-300) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v;
    }
  };
  return {
    next, normal, poisson, binomial, gamma,
    int: (n) => Math.floor(next() * n),
    fork: (label) => rng((seed ^ hashStr(label)) >>> 0),
  };
}
