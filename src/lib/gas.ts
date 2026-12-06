/**
 * Closed-form particle functions for the Nyos diorama. Pure: position = f(i, t). No state, no clocks.
 * Particle layout: [x, y, z, size]. size 0 = hidden.
 */
import { clamp01, fract, mix, mod, rnd, sstep } from './math';
import { BOTTLE, LAKE, MEADOW, PIPE, VALLEY, VENTS, terrainY, valleyY } from '../config/world';
import { EV } from '../config/events';
import { S } from '../config/script';

export type P4 = [number, number, number, number];
export const HIDDEN: P4 = [0, -50, 0, 0];

/* ---------- physics helpers ---------- */
/** Relative pressure (surface = 1, floor = 21 ~ 200 m of water). */
export const pressureAt = (y: number): number => 1 + 20 * clamp01((LAKE.surfaceY - y) / (LAKE.surfaceY - LAKE.floorY));
/** Boyle's law: bubble radius ~ p^(-1/3). 0.045 at the floor, ~0.124 at the surface. */
export const bubbleRadius = (y: number): number => 0.045 * Math.cbrt(21 / pressureAt(y));

/* ---------- 1. vents: CO2 leaks in and dissolves ---------- */
export const SEEP_SLOTS = 6;
export const seepCount = VENTS.length * SEEP_SLOTS;
export const seepBubble = (i: number, t: number): P4 => {
  const v = Math.floor(i / SEEP_SLOTS);
  const k = i % SEEP_SLOTS;
  const [vx, vz] = VENTS[v];
  const cyc = 1.5 + 0.35 * rnd(v, 1);
  const t0 = EV.seep[0] + 0.25 * v + (k / SEEP_SLOTS) * cyc;
  if (t < t0 || t > EV.seep[1]) return HIDDEN;
  const a = mod(t - t0, cyc) / cyc; // 0..1 life
  const fade = sstep(EV.seep[0], EV.seep[0] + 1, t) * sstep(EV.seep[1], EV.seep[1] - 1.2, t);
  return [vx + 0.05 * Math.sin(a * 9 + k), LAKE.floorY + 0.1 + 0.95 * Math.pow(a, 0.8), vz, 0.06 * (1 - sstep(0.55, 1, a)) * fade];
};

/* ---------- 2. dissolved-gas dots in the deep layer ---------- */
export const DOTS = 520;
export const dissolvedDot = (i: number, t: number, density: number): P4 => {
  const u = i / DOTS;
  const x = mix(-3.15, 3.15, rnd(i, 1)) + 0.05 * Math.sin(t * 0.7 + i);
  let y = mix(LAKE.floorY + 0.06, LAKE.deepTop - 0.05, rnd(i, 2)) + 0.04 * Math.sin(t * 0.9 + i * 1.7);
  const z = mix(LAKE.z0 + 0.1, LAKE.z1 - 0.1, rnd(i, 3)) + 0.05 * Math.cos(t * 0.6 + i);
  // after the eruption the dots rush upward and out
  const rush = sstep(EV.erupt + rnd(i, 4) * 1.5, EV.erupt + 1.5 + rnd(i, 4) * 1.5, t);
  y = mix(y, LAKE.surfaceY, rush);
  const on = sstep(u - 0.03, u + 0.01, density) * (1 - sstep(0.7, 1, rush));
  return [x, y, z, 0.034 * on];
};

/* ---------- 3. gas-rich plume: bubbles nucleate and EXPAND while rising ---------- */
export const PLUME = 420;
export const plumeBubble = (i: number, t: number): P4 => {
  const [b0, b1] = EV.births;
  const birth = b0 + (b1 - b0) * Math.pow(rnd(i, 1), 0.45); // density of births grows with time: chain reaction
  if (t < birth) return HIDDEN;
  const age = t - birth;
  const colTop = LAKE.floorY + (LAKE.surfaceY - LAKE.floorY) * sstep(EV.column[0], EV.column[1], t);
  const y0 = LAKE.floorY + 0.2 + (LAKE.surfaceY - LAKE.floorY - 0.5) * rnd(i, 2) * 0.55;
  const y = y0 + (0.9 + 0.7 * rnd(i, 3)) * age;
  if (y >= LAKE.surfaceY - 0.02 || y > colTop) return HIDDEN;
  const ang = rnd(i, 4) * Math.PI * 2;
  const rad = 0.62 * Math.sqrt(rnd(i, 5));
  return [0.05 * Math.sin(age * 5 + i) + rad * Math.cos(ang), y, 0.3 + rad * Math.sin(ang) * 1.1, bubbleRadius(y) * 1.1];
};

/* ---------- 4. spray from the surface at the eruption (and the landslide splash) ---------- */
export const SPRAY = 200;
export const sprayDrop = (i: number, t: number, t0: number, cx: number, cz: number, power = 1): P4 => {
  const age = t - (t0 + 0.3 * rnd(i, 1));
  if (age < 0) return HIDDEN;
  const a = rnd(i, 2) * Math.PI * 2;
  const vh = (0.4 + 1.5 * rnd(i, 3)) * power;
  const vy = (2.2 + 3.2 * rnd(i, 4)) * power;
  const y = LAKE.surfaceY + vy * age - 3.3 * age * age;
  if (y < LAKE.surfaceY) return HIDDEN;
  return [cx + vh * age * Math.cos(a), y, cz + vh * age * Math.sin(a), 0.05 + 0.05 * rnd(i, 5)];
};

/* ---------- 5. landslide rocks ---------- */
export const ROCKS = 22;
export const rock = (i: number, t: number): P4 => {
  const t0 = EV.slide[0] + (EV.slide[1] - EV.slide[0]) * rnd(i, 1);
  const dur = 0.85 + 0.35 * rnd(i, 2);
  const s = (t - t0) / dur;
  const p0 = [-5.6 + 0.8 * rnd(i, 3), 4.7 + 0.5 * rnd(i, 4), -0.5 + 2.1 * rnd(i, 5)];
  const p1 = [-3.0 + 1.6 * rnd(i, 6), LAKE.surfaceY, p0[2] + 0.3 * (rnd(i, 7) - 0.5)];
  const size = 0.14 + 0.16 * rnd(i, 8);
  if (s < 0) return [p0[0], p0[1], p0[2], size * sstep(t0 - 3, t0 - 2, t)]; // rocks sit on the slope until they go
  if (s <= 1) return [mix(p0[0], p1[0], s), mix(p0[1], p1[1], s) + 0.8 * 4 * s * (1 - s), p1[2] * s + p0[2] * (1 - s), size];
  const sink = clamp01((s - 1) * dur / 0.8);
  return [p1[0], LAKE.surfaceY - 1.2 * sink, p1[2], size * (1 - sink)];
};
export const rockHitTimes = (): number[] =>
  Array.from({ length: ROCKS }, (_, i) => EV.slide[0] + (EV.slide[1] - EV.slide[0]) * rnd(i, 1) + 0.85 + 0.35 * rnd(i, 2)).sort((a, b) => a - b);

/* ---------- 6. cold water sinking (the temperature idea) ---------- */
export const COLD = 70;
export const coldDrop = (i: number, t: number): P4 => {
  const t0 = EV.cool[0] + 1.2 * rnd(i, 1);
  const age = t - t0;
  if (age < 0 || age > 3.2) return HIDDEN;
  const y = LAKE.surfaceY - 0.15 - 0.62 * age;
  if (y < LAKE.floorY + 0.4) return HIDDEN;
  return [mix(1.0, 3.0, rnd(i, 2)) + 0.05 * Math.sin(age * 3 + i), y, mix(0, 2.2, rnd(i, 3)), 0.06 * Math.sin(Math.PI * clamp01(age / 3.2))];
};
/** thermometer mercury level 0..1 */
export const mercury = (t: number): number => 0.85 - 0.6 * sstep(EV.cool[0], EV.cool[1] + 1.0, t);

/* ---------- 7. the CO2 cloud ---------- */
export const CLOUD = 760;
/** Front of the flowing cloud (x). Anchors sit on the sentences that describe it. */
const FRONT: ReadonlyArray<readonly [number, number]> = [
  [S(15, 2.4), 3.2], [S(16, 1.0), 4.6], [S(17, 0.2), 6.0], [S(18, 2.8), 16.6], [S(19, 1.0), VALLEY.x1 + 0.2],
];
export const frontX = (t: number): number => {
  if (t <= FRONT[0][0]) return FRONT[0][1] - 20 * sstep(FRONT[0][0], FRONT[0][0] - 3, t) * 0 - 0;
  for (let k = 0; k < FRONT.length - 1; k++) {
    const [ta, xa] = FRONT[k];
    const [tb, xb] = FRONT[k + 1];
    if (t <= tb) {
      const u = (t - ta) / (tb - ta);
      return mix(xa, xb, 0.5 * u + 0.5 * (u * u * (3 - 2 * u)));
    }
  }
  return FRONT[FRONT.length - 1][1];
};
/** When the front reaches x (numeric inverse of frontX, which is monotone). */
export const arrivalT = (x: number): number => {
  let lo = FRONT[0][0];
  let hi = FRONT[FRONT.length - 1][0];
  for (let k = 0; k < 40; k++) {
    const m = (lo + hi) / 2;
    if (frontX(m) < x) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
};
/** Eruption jet height factor: shoots up, then slumps because the gas is heavy. */
export const jet = (t: number): number => sstep(EV.erupt, EV.erupt + 0.8, t) * (1 - sstep(EV.erupt + 0.9, S(16, 1.4), t));
export const cloudScale = (t: number): number => 1 - sstep(EV.cloudFade[0], EV.cloudFade[1], t);
/** Cloud opacity: milky at first, nearly invisible at "can't see or smell". */
export const cloudOpacity = (t: number): number => mix(0.5, 0.1, sstep(EV.ghost[0], EV.ghost[1], t));

export const cloudParticle = (i: number, t: number): P4 => {
  const appear = sstep(EV.erupt + 1.6 * rnd(i, 1), EV.erupt + 1.6 * rnd(i, 1) + 0.5, t);
  const sc = appear * cloudScale(t);
  if (sc <= 0.001) return HIDDEN;
  const xd = mix(-2.7, 2.7, rnd(i, 2));
  const zd = mix(-1.5, 2.2, rnd(i, 3));
  const hgt = rnd(i, 4);
  const yd = LAKE.surfaceY + 0.25 + 0.5 * hgt + jet(t) * (0.6 + 2.4 * hgt);
  const lag = 0.4 + 8.6 * Math.pow(rnd(i, 5), 0.8);
  const x = Math.max(xd, frontX(t) - lag);
  const b = sstep(3.0, 4.8, x);
  const spread = clamp01((x - 4.5) / 14);
  const ground = terrainY(x, mix(zd, VALLEY.zc, b));
  const yf = ground + 0.22 + 0.75 * hgt * (1 - 0.35 * spread);
  const zf = VALLEY.zc + (rnd(i, 3) - 0.5) * 2 * (1.0 + 0.9 * spread);
  const size = (0.3 + 0.32 * rnd(i, 6)) * (1 + 0.5 * spread);
  return [x, mix(yd, yf, b), mix(zd, zf, b), size * sc];
};

/* ---------- 8. the soda bottle ---------- */
export const BUBBLES_IN_BOTTLE = 150;
const shakeSecs = (t: number): number => clamp01((t - EV.shake[0]) / (EV.shake[1] - EV.shake[0])) * (EV.shake[1] - EV.shake[0]);
export const shake = (t: number): number => sstep(EV.shake[0], EV.shake[0] + 0.2, t) * (1 - sstep(EV.pop - 0.1, EV.pop, t));
export const bottleBubble = (i: number, t: number): P4 => {
  const phase = rnd(i, 1) * 1.6 + 0.12 * t + 1.1 * shakeSecs(t);
  const ang = rnd(i, 2) * 6.283;
  const rad = (BOTTLE.r - 0.12) * Math.sqrt(rnd(i, 3));
  const lvl = 1 - 0.18 * sstep(EV.pop, EV.pop + 1.0, t);
  const wob = 1 + 0.9 * shake(t);
  const y = 0.3 + fract(phase / 1.6) * 1.7 * lvl;
  const open = sstep(EV.pop, EV.pop + 0.15, t) * (1 - sstep(EV.pop + 1.2, EV.pop + 2.2, t));
  return [BOTTLE.x + rad * Math.cos(ang) * wob * 0.9, y, BOTTLE.z + rad * Math.sin(ang) * wob * 0.9, (0.028 + 0.03 * shake(t) * rnd(i, 4)) * (1 - open)];
};
export const FOAM = 170;
export const foamBit = (i: number, t: number): P4 => {
  const age = t - (EV.pop + 0.8 * rnd(i, 1));
  if (age < 0 || age > 3.0) return HIDDEN;
  const a = rnd(i, 2) * 6.283;
  const vh = 0.25 + 1.0 * rnd(i, 3);
  const vy = 3.2 + 3.8 * rnd(i, 4);
  const y = BOTTLE.h + vy * age - 4.2 * age * age;
  if (y < 0.05) return HIDDEN;
  return [BOTTLE.x + vh * age * Math.cos(a), y, BOTTLE.z + vh * age * Math.sin(a), 0.06 + 0.08 * rnd(i, 5)];
};
export const capPos = (t: number): [number, number, number] => {
  const age = t - EV.pop;
  if (age < 0) return [BOTTLE.x, BOTTLE.h + 0.12, BOTTLE.z];
  const y = BOTTLE.h + 0.12 + 8 * age - 7 * age * age;
  if (y > 0.05) return [BOTTLE.x + 0.35 * age, y, BOTTLE.z];
  return [BOTTLE.x + 0.35 * 1.9, 0.05, BOTTLE.z + 0.2];
};

/* ---------- 9. degassing pipe ---------- */
export const pipeBottom = (t: number): number => mix(PIPE.topY - 0.2, PIPE.bottomY, sstep(EV.pipeLower[0], EV.pipeLower[1], t));
export const PIPE_BUBBLES = 64;
export const pipeBubble = (i: number, t: number): P4 => {
  const cyc = 3.2;
  const ph = rnd(i, 1) * cyc;
  const t0 = EV.pipeFlow + ph;
  if (t < t0) return HIDDEN;
  const age = mod(t - t0, cyc);
  const y = PIPE.bottomY + 0.15 + 1.15 * age;
  if (y > PIPE.topY - 0.05) return HIDDEN;
  const a = age * 4 + i;
  return [PIPE.x + 0.09 * Math.cos(a), y, PIPE.z + 0.09 * Math.sin(a), bubbleRadius(Math.min(y, LAKE.surfaceY)) * 0.9 * (1 + 0.3 * sstep(LAKE.surfaceY, PIPE.topY, y))];
};
export const FOUNT = 70;
export const fountDrop = (i: number, t: number): P4 => {
  if (t < EV.pipeFlow + 3.0) return HIDDEN;
  const cyc = 1.5;
  const age = mod(t - (EV.pipeFlow + 3.0) - rnd(i, 1) * cyc, cyc);
  const a = rnd(i, 2) * 6.283;
  const vh = 0.25 + 0.5 * rnd(i, 3);
  const y = PIPE.topY + (1.5 + 1.0 * rnd(i, 4)) * age - 2.2 * age * age;
  if (y < PIPE.topY - 0.1) return HIDDEN;
  return [PIPE.x + vh * age * Math.cos(a), y, PIPE.z + vh * age * Math.sin(a), 0.04 + 0.03 * rnd(i, 5)];
};
export const PUFFS = 9;
export const puff = (i: number, t: number): P4 => {
  if (t < EV.pipeFlow + 3.0) return HIDDEN;
  const cyc = 6.0; // few, slow: the gas escapes slowly
  const age = mod(t - (EV.pipeFlow + 3.0) - (i / PUFFS) * cyc, cyc) / cyc;
  return [PIPE.x + 0.3 + 1.2 * age + 0.1 * Math.sin(i), PIPE.topY + 0.2 + 2.2 * age, PIPE.z + 0.3 * Math.sin(i * 2.1 + age * 2), 0.16 * Math.sin(Math.PI * age) * (0.6 + 0.4 * rnd(i, 1))];
};

/* ---------- 10. stars ---------- */
export const STARS = 90;
export const star = (i: number): [number, number, number] => {
  const az = rnd(i, 1) * Math.PI * 1.2 - Math.PI * 0.6;
  const el = 0.15 + rnd(i, 2) * 0.75;
  const R = 90;
  return [R * Math.sin(az) * Math.cos(el), 12 + R * Math.sin(el), -R * Math.cos(az) * Math.cos(el)];
};

export const animalPos = (i: number): { x: number; z: number; y: number; yaw: number } => {
  const x = MEADOW.x + (rnd(i, 1) - 0.5) * 2.6;
  const z = MEADOW.z + (rnd(i, 2) - 0.5) * 1.6;
  return { x, z, y: terrainY(x, z), yaw: (rnd(i, 3) - 0.5) * 1.4 };
};
export { valleyY };

/* ---------- 11. houses and animals ---------- */
export const HOUSES_PER_VILLAGE = 5;
export const HOUSES = 3 * HOUSES_PER_VILLAGE;
/** When window lights of house i go out (during "lost oxygen without any warning"). */
export const lightOffT = (i: number): number => EV.lightsOut[0] + (EV.lightsOut[1] - EV.lightsOut[0]) * rnd(i, 9);
/** 0..1 warm window light at time t. On at dusk, out once. */
export const windowLight = (i: number, t: number, night: number): number => {
  const base = 0.25 + 0.75 * night;
  return base * (1 - sstep(lightOffT(i), lightOffT(i) + 0.9, t));
};
export const ANIMALS = 14;
/** 0..1 how far animal i has lain down (gently, once, during the narration line). */
export const animalDown = (i: number, t: number): number => {
  const a = EV.animalsDown[0] + (EV.animalsDown[1] - EV.animalsDown[0]) * rnd(i, 7);
  return sstep(a, a + 1.4, t);
};
