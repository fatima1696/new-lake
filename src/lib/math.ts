/** Pure helpers shared by the world model, the particle functions and the tests. No clocks, no Math.random. */
export const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Smoothstep. Edges may be reversed (a > b) to get a falling step. */
export const sstep = (a: number, b: number, x: number): number => {
  const t = clamp01((x - a) / (b - a || 1e-9));
  return t * t * (3 - 2 * t);
};
export const fract = (x: number): number => x - Math.floor(x);
/** Positive modulo. */
export const mod = (a: number, n: number): number => ((a % n) + n) % n;

/** Integer hash -> [0,1). Deterministic on every worker (use instead of Math.random). */
export const hash = (n: number): number => {
  let x = Math.imul(Math.floor(n) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
};
/** k-th independent random number of item i. */
export const rnd = (i: number, k: number): number => hash(i * 131 + k * 7919 + 17);
