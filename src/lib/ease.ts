export const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);

export type EaseName =
  | 'linear'
  | 'inOutSine'
  | 'inOutCubic'
  | 'inOutQuart'
  | 'inOutExpo'
  | 'outCubic'
  | 'outBack'
  | 'whip';

const inOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const inOutQuart = (t: number) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);
const inOutExpo = (t: number) =>
  t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;

export const EASE: Record<EaseName, (t: number) => number> = {
  linear: (t) => t,
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  inOutCubic,
  inOutQuart,
  inOutExpo,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  outBack: (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  // MEASURED from the reference: whip speed curves peak at 2.2-2.6x their mean speed
  // (sine = 1.57x, cubic = 3x, quart = 4x), with a ~19-frame half-width on the big ones.
  // A 50/50 sine+cubic blend peaks at ~2.3x, which matches.
  whip: (t) => 0.5 * (-(Math.cos(Math.PI * t) - 1) / 2) + 0.5 * inOutCubic(t),
};

export const ease = (name: EaseName, t: number): number => EASE[name](clamp01(t));

/** Progress 0..1 of `f` inside [from, to] frames, eased. */
export const prog = (f: number, from: number, to: number, name: EaseName = 'inOutCubic'): number =>
  ease(name, (f - from) / Math.max(1, to - from));
