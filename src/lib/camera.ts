import { V3, add, sub, mul, dot, cross, norm, len, lerp, lerp3, bezier3, rotY } from './vec';
import { EASE, EaseName, clamp01 } from './ease';

/**
 * ONE persistent world + ONE continuous camera path.
 * The reference never "cuts": the camera physically flies between props that
 * sit on the same desk. Model that as alternating HOLDS (slow drift) and
 * FLIGHTS (0.3-1.5 s whips). Everything here is a pure function of the frame.
 */
export type Pose = { pos: V3; look: V3; fov: number; roll: number /* degrees */ };

export type FlightOpts = {
  ease?: EaseName;
  /** world units the path bows upward at mid-flight (fly over a rim, etc.) */
  arc?: number;
  /** extra FOV degrees at mid-flight (speed feel) */
  fovKick?: number;
  /** extra bank (deg) at mid-flight */
  rollKickDeg?: number;
  /** 0..0.4: look-target starts moving later than the camera, so it swings */
  lookLag?: number;
};

export type Stop = {
  id: string;
  /** first / last frame of the hold. The flight to the next stop starts at `to`. */
  from: number;
  to: number;
  /** pose at `from` */
  pose: Pose;
  /** fraction of the distance to `look` travelled during the hold (dolly). Negative = pull back. */
  push?: number;
  /** world translation applied to pos AND look during the hold (lateral skim) */
  slide?: V3;
  /** yaw orbit (deg) around `look` during the hold */
  orbitDeg?: number;
  /** how we ARRIVE at this stop */
  flightIn?: FlightOpts;
};

export type Timeline = { stops: Stop[]; end: number };

export const compile = (stops: Stop[]): Timeline => {
  const s = [...stops].sort((a, b) => a.from - b.from);
  return { stops: s, end: s[s.length - 1].to };
};

export const holdPose = (st: Stop, f: number): Pose => {
  const u = clamp01((f - st.from) / Math.max(1, st.to - st.from));
  const { pose } = st;
  let pos = add(pose.pos, mul(sub(pose.look, pose.pos), (st.push ?? 0) * u));
  let look = pose.look;
  if (st.slide) {
    pos = add(pos, mul(st.slide, u));
    look = add(look, mul(st.slide, u));
  }
  if (st.orbitDeg) pos = rotY(pos, look, st.orbitDeg * u);
  return { pos, look, fov: pose.fov, roll: pose.roll };
};

const FLIGHT_DEFAULTS: Required<FlightOpts> = {
  ease: 'whip',
  arc: 0,
  fovKick: 0,
  rollKickDeg: 0,
  lookLag: 0.06,
};

export const flightPose = (a: Stop, b: Stop, f: number): Pose => {
  const A = holdPose(a, a.to);
  const B = holdPose(b, b.from);
  const t = clamp01((f - a.to) / Math.max(1, b.from - a.to));
  const o = { ...FLIGHT_DEFAULTS, ...(b.flightIn ?? {}) };
  const e = EASE[o.ease](t);
  const eLook = EASE[o.ease](clamp01((t - o.lookLag) / (1 - o.lookLag)));
  const mid = mul(add(A.pos, B.pos), 0.5);
  const ctrl = add(mid, [0, 2 * o.arc, 0]); // quadratic midpoint lifts by `arc`
  const pos = bezier3(A.pos, ctrl, B.pos, e);
  const look = lerp3(A.look, B.look, eLook);
  const bell = Math.sin(Math.PI * e);
  return {
    pos,
    look,
    fov: lerp(A.fov, B.fov, e) + o.fovKick * bell,
    roll: lerp(A.roll, B.roll, e) + o.rollKickDeg * bell,
  };
};

export type Phase = { kind: 'hold' | 'flight'; index: number; id: string; t: number };

export const phaseAt = (tl: Timeline, f: number): Phase => {
  const s = tl.stops;
  if (f <= s[0].from) return { kind: 'hold', index: 0, id: s[0].id, t: 0 };
  for (let i = 0; i < s.length; i++) {
    if (f >= s[i].from && f <= s[i].to) {
      return { kind: 'hold', index: i, id: s[i].id, t: (f - s[i].from) / Math.max(1, s[i].to - s[i].from) };
    }
    const n = s[i + 1];
    if (n && f > s[i].to && f < n.from) {
      return { kind: 'flight', index: i, id: `${s[i].id}->${n.id}`, t: (f - s[i].to) / (n.from - s[i].to) };
    }
  }
  const l = s[s.length - 1];
  return { kind: 'hold', index: s.length - 1, id: l.id, t: 1 };
};

export const poseAt = (tl: Timeline, f: number): Pose => {
  const s = tl.stops;
  const p = phaseAt(tl, f);
  if (p.kind === 'hold') return holdPose(s[p.index], Math.min(Math.max(f, s[p.index].from), s[p.index].to));
  return flightPose(s[p.index], s[p.index + 1], f);
};

/** Project world point to NDC (-1..1) for a pose. null when behind the camera. */
export const projectNdc = (pose: Pose, p: V3, aspect: number): [number, number] | null => {
  const fwd = norm(sub(pose.look, pose.pos));
  let right = norm(cross(fwd, [0, 1, 0]));
  let up = cross(right, fwd);
  const r = (pose.roll * Math.PI) / 180;
  if (r) {
    const c = Math.cos(r);
    const s = Math.sin(r);
    const rr = add(mul(right, c), mul(up, s));
    const uu = add(mul(up, c), mul(right, -s));
    right = rr;
    up = uu;
  }
  const d = sub(p, pose.pos);
  const z = dot(d, fwd);
  if (z <= 1e-4) return null;
  const th = Math.tan((pose.fov * Math.PI) / 360);
  return [dot(d, right) / (z * th * aspect), dot(d, up) / (z * th)];
};

/**
 * Apparent image-plane velocity (px/frame) of the point the camera looks at.
 * Drives the anisotropic whip blur: blur ~ |v| * shutter, in the direction of v.
 */
export const screenVelocity = (tl: Timeline, f: number, W: number, H: number): [number, number] => {
  const p1 = poseAt(tl, f);
  const p0 = poseAt(tl, f - 1);
  const dist = len(sub(p1.look, p1.pos));
  const P = add(p1.pos, mul(norm(sub(p1.look, p1.pos)), dist));
  const a = projectNdc(p0, P, W / H);
  const b = projectNdc(p1, P, W / H);
  if (!a || !b) return [0, 0];
  return [((b[0] - a[0]) * W) / 2, (-(b[1] - a[1]) * H) / 2]; // +y = down, like CSS
};

/** Deterministic hand-held-ish micro drift (no Math.random). Amplitude in world units. */
export const microDrift = (f: number, amp = 0.012): V3 => [
  amp * (Math.sin(f * 0.031) + 0.5 * Math.sin(f * 0.071 + 1.3)),
  amp * (Math.sin(f * 0.027 + 0.7) + 0.5 * Math.sin(f * 0.059 + 2.1)),
  amp * 0.5 * Math.sin(f * 0.023 + 4.2),
];
