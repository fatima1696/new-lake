import { compile, poseAt, screenVelocity, Stop, Pose, FlightOpts } from '../lib/camera';
import { V3, sub, mul, len } from '../lib/vec';
import { T } from './script';
import { PIPE, BOTTLE } from './world';
import { DURATION, WIDTH, HEIGHT } from './video';

/**
 * CALM camera. Rules baked into this file (and enforced by `npm run validate`):
 *  - every flight is >= 1.5 s, eased with inOutSine, no roll, no fov kick, no whip blur
 *  - every flight is a short move toward the NEXT idea, started before the sentence that needs it
 *  - the time inside a hold is used: slow push / slide / orbit, never a frozen frame
 *  - poses come from view(): subject + distance + elevation + azimuth, so framing stays consistent
 *    and the subject sits in the upper 60% of the 9:16 frame (captions own the lower third)
 */
const calm = (o: FlightOpts = {}): FlightOpts => ({ ease: 'inOutSine', lookLag: 0.1, ...o });

/** Orbit-style pose. az 0 = looking from the front (+z); `drop` aims below the subject so it rides high in frame. */
const view = (subject: V3, dist: number, elDeg: number, azDeg: number, fov: number, drop = 0): Pose => {
  const el = (elDeg * Math.PI) / 180;
  const az = (azDeg * Math.PI) / 180;
  return {
    pos: [subject[0] + dist * Math.cos(el) * Math.sin(az), subject[1] + dist * Math.sin(el), subject[2] + dist * Math.cos(el) * Math.cos(az)],
    look: [subject[0], subject[1] - drop, subject[2]],
    fov,
    roll: 0,
  };
};
/** Camera distance at which a half-width `hw` (world units) just fits the 9:16 frame with margin. Portrait frames are NARROW. */
const fit = (hw: number, fov: number, margin = 1.12): number => (hw * margin) / (Math.tan((fov * Math.PI) / 360) * (WIDTH / HEIGHT));
const pullBack = (p: Pose, k: number): Pose => ({ ...p, pos: mul(sub(p.pos, mul(p.look, k)), 1 / (1 - k)) });

const LAKE_C: V3 = [0, 2.3, 2.4];
const FLOOR_C: V3 = [0, 1.5, 2.4];
const DEEP_C: V3 = [0, 2.0, 2.4];
const CRATER_C: V3 = [0, 2.6, 0];
const SURF_C: V3 = [0, 3.7, 0.6];
const BOTTLE_C: V3 = [BOTTLE.x, 1.6, BOTTLE.z];
const PIPE_C: V3 = [PIPE.x, 3.2, 1.6];

const hook = view(CRATER_C, 28, 20, 0, 36, 2.6);
const HOOK_PUSH = 0.1;

export const STOPS: Stop[] = [
  // 0-1  the quiet lake; slow drift right reveals the valley
  { id: 'hook', from: 0, to: T(2, -0.9), pose: hook, slide: [2.0, 0, 0], push: 0.04 },
  // 2    old volcanic crater, cross-section
  { id: 'crater', from: T(2, 0.8), to: T(3, -0.8), pose: view(LAKE_C, fit(3.5, 32), 8, 0, 32, 1.3), push: 0.04, flightIn: calm() },
  // 3-4  the vents and the dissolving gas
  { id: 'floor', from: T(3, 0.9), to: T(4, 0.7), pose: view(FLOOR_C, fit(3.5, 32), 6, 0, 32, 0.9), push: 0.04, flightIn: calm() },
  // 4    "like fizz in a sealed bottle"
  { id: 'bottle-sealed', from: T(4, 3.3), to: T(5, -1.0), pose: view(BOTTLE_C, 15, 6, 10, 30, 1.5), push: 0.05, flightIn: calm() },
  // 5-6  pressure and the gas building year after year
  { id: 'pressure', from: T(5, 1.4), to: T(6, 2.0), pose: view(DEEP_C, fit(3.6, 32), 5, 0, 32, 1.0), push: 0.04, flightIn: calm() },
  // 7    the calm surface (from above)
  { id: 'surface', from: T(7, 0.6), to: T(7, 1.6), pose: view(SURF_C, 18, 38, 0, 30, 0.8), flightIn: calm() },
  // 8    slow tilt down through the water: the bottom layer is full
  { id: 'deep-full', from: T(8, 1.2), to: T(9, -0.8), pose: view([0, 1.8, 2.4], fit(3.6, 32), 4, 0, 32, 0.9), push: 0.03, flightIn: calm() },
  // 9-10 night; tracks left (landslide) to right (cooling) in one slow slide
  { id: 'night-track', from: T(9, 1.4), to: T(11, -0.6), pose: view([-2.4, 3.4, 0.6], 24, 22, 0, 38, 0.9), slide: [3.0, 0, 0], flightIn: calm() },
  // 11-12 the gas-rich plume rises, bubbles expand
  { id: 'plume', from: T(11, 1.0), to: T(12, 1.9), pose: view([0, 2.4, 2.4], fit(3.3, 32), 6, 0, 32, 1.0), push: 0.04, flightIn: calm() },
  // 13   the eruption, from a higher, wider seat
  { id: 'erupt', from: T(13, 1.3), to: T(13, 3.0), pose: view([0, 4.4, 0.6], 18, 26, 0, 34, 0.3), push: -0.1, flightIn: calm() },
  // 14   the shaken bottle
  { id: 'bottle-pop', from: T(14, 1.1), to: T(15, -0.4), pose: view([BOTTLE.x, 3.1, BOTTLE.z], 21, 8, 0, 34, 2.1), push: 0.02, flightIn: calm() },
  // 15-16 over the rim, then it sinks: follow the spill slowly to the right
  { id: 'rim', from: T(15, 2.8), to: T(17, -0.9), pose: view([2.0, 4.4, 0.6], 17, 24, 10, 32, 1.2), slide: [2.6, 0, 0], flightIn: calm() },
  // 17-18 tracking shot down the valley with the front
  { id: 'follow', from: T(17, 0.9), to: T(18, 2.2), pose: view([5.5, 1.8, -1], 30, 12, 0, 38, 1.4), slide: [7.5, 0, 0], flightIn: calm() },
  // 18-19 overview: 25 km, then the cloud turns invisible
  { id: 'overview', from: T(19, -0.2), to: T(20, -1.2), pose: view([11.8, 1.6, -1], 50, 30, 0, 38, 1.0), push: 0.02, flightIn: calm() },
  // 20-21 the village: lights go out, then the meadow
  { id: 'village', from: T(20, 0.9), to: T(21, 2.4), pose: view([12.4, 1.2, -0.4], 17, 14, 10, 32, 0.9), slide: [1.6, 0, 0], flightIn: calm() },
  // 22   dawn: pull back and up
  { id: 'dawn', from: T(22, 1.2), to: T(22, 2.2), pose: view([5, 2.5, -0.5], 30, 28, 0, 38, 1.0), flightIn: calm() },
  // 23   the pipe goes down: camera descends with it
  { id: 'pipe-down', from: T(23, 0.8), to: T(24, -0.2), pose: view([PIPE.x, 3.8, 1.2], 16, 14, 0, 30, 0.8), slide: [0, -1.6, 0], flightIn: calm() },
  // 24   water and gas move up the pipe
  { id: 'pipe-flow', from: T(24, 1.4), to: T(25, -0.5), pose: view([PIPE.x, 4.0, 1.6], 19, 8, 0, 32, 2.0), push: 0.03, flightIn: calm() },
  // 25-26 the lake is still there; ends exactly on the hook's start pose so the video loops
  { id: 'loop', from: T(25, 1.2), to: DURATION, pose: pullBack(hook, HOOK_PUSH), push: HOOK_PUSH, flightIn: calm() },
];


/**
 * Timing guard. Sentence times move with the real voice, so after resolving T(n, off) we enforce the calm rules:
 *  - every flight >= MIN_FLIGHT and every hold >= MIN_HOLD
 *  - every flight slow enough: peak screen speed <= PEAK_PX and camera step <= STEP_U (a long trip gets MORE time)
 * A flight is lengthened by ending the previous hold earlier (preferred) or starting the next hold later.
 * Stops are never reordered; `npm run validate` re-checks the result at several voice speeds.
 */
const MIN_FLIGHT = 48; // 1.6 s
const MIN_HOLD = 24; // 0.8 s
const PEAK_PX = 36;
const STEP_U = 0.45;
const lengthen = (prev: Stop, cur: Stop, frames: number): void => {
  const room = prev.to - prev.from - MIN_HOLD;
  const fromPrev = Math.min(frames, Math.max(0, room));
  prev.to -= fromPrev;
  cur.from += frames - fromPrev;
};
const worst = (a: number, b: number): { px: number; step: number } => {
  const tl = compile(STOPS);
  let px = 0;
  let step = 0;
  for (let f = a + 1; f <= b; f++) {
    const [vx, vy] = screenVelocity(tl, f, WIDTH, HEIGHT);
    px = Math.max(px, Math.hypot(vx, vy));
    step = Math.max(step, len(sub(poseAt(tl, f).pos, poseAt(tl, f - 1).pos)));
  }
  return { px, step };
};
for (let i = 1; i < STOPS.length; i++) {
  const prev = STOPS[i - 1];
  const cur = STOPS[i];
  if (cur.from - prev.to < MIN_FLIGHT) lengthen(prev, cur, MIN_FLIGHT - (cur.from - prev.to));
  for (let k = 0; k < 8; k++) {
    const w = worst(prev.to, cur.from);
    const need = Math.max(w.px / PEAK_PX, w.step / STEP_U);
    if (need <= 1) break;
    lengthen(prev, cur, Math.ceil((cur.from - prev.to) * (need - 1)) + 2);
  }
  if (cur.to < cur.from + MIN_HOLD) cur.to = cur.from + MIN_HOLD;
}

// the last stop runs to the end of the video
export const TIMELINE = compile(STOPS);
