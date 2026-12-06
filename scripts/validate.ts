/**
 * Pure-Node checks (no Remotion / three needed):  npm run validate
 *  1. camera: ordering, CALM rules (flight length, speed, no roll/fov kick), continuity, loop seam
 *  2. captions: in order, no overlap, <= 2 lines, every sentence's words covered
 *  3. sound: every sentence has a cue, always at least one sound playing, files exist in the sfx plan
 *  4. visuals: every sentence has a picture event (a stop, an overlay or a prop event) -- no idle sentences
 */
import { TIMELINE, STOPS } from '../src/config/stops';
import { CUES } from '../src/config/captions';
import { DURATION, FPS, WIDTH, HEIGHT } from '../src/config/video';
import { SENT_START, SENT_END, N, SENTENCES } from '../src/config/script';
import { poseAt, screenVelocity } from '../src/lib/camera';
import { len, sub } from '../src/lib/vec';
import { wordCount } from '../src/lib/captions';
import { SFX, SFX_FILES, activeAt } from '../src/config/sfx';
import { CALLOUTS } from '../src/config/callouts';

declare const process: { exit(code?: number): never; env: Record<string, string | undefined> };
let fail = 0;
const ok = (c: boolean, m: string) => { if (!c) fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${m}`); };

/* ---- calm camera limits ---- */
const MIN_FLIGHT_S = 1.5;
const MAX_PEAK_PX = 45; // px/frame @720w, anywhere (the reference whips peak at 90-250)
const MAX_MEAN_PX = 22;
const MAX_FOV_STEP = 0.35; // deg/frame
let ordered = true, minFlight = 1e9, calmOk = true, rollOk = true;
for (let i = 0; i < STOPS.length; i++) {
  const s = STOPS[i], n = STOPS[i + 1];
  if (s.to <= s.from) ordered = false;
  if (s.pose.roll !== 0) rollOk = false;
  if (n) {
    if (n.from < s.to) ordered = false;
    minFlight = Math.min(minFlight, (n.from - s.to) / FPS);
    const k = n.flightIn ?? {};
    if (k.fovKick || k.rollKickDeg) calmOk = false;
    if (k.ease && k.ease !== 'inOutSine') calmOk = false;
  }
}
ok(ordered, `${STOPS.length} stops ordered, no overlaps`);
ok(minFlight >= MIN_FLIGHT_S - 1e-9, `shortest flight ${minFlight.toFixed(2)} s (>= ${MIN_FLIGHT_S})`);
ok(calmOk && rollOk, 'all flights use inOutSine with no fov kick or roll');
ok(TIMELINE.end >= DURATION - 1, `timeline covers the full ${DURATION} frames`);

let maxJump = 0, where = 0, peakAll = 0, peakAt = 0, maxFov = 0;
for (let f = 1; f < DURATION; f++) {
  const a = poseAt(TIMELINE, f), b = poseAt(TIMELINE, f - 1);
  const d = len(sub(a.pos, b.pos));
  if (d > maxJump) { maxJump = d; where = f; }
  maxFov = Math.max(maxFov, Math.abs(a.fov - b.fov));
  const [vx, vy] = screenVelocity(TIMELINE, f, WIDTH, HEIGHT);
  const v = Math.hypot(vx, vy);
  if (v > peakAll) { peakAll = v; peakAt = f; }
}
ok(maxJump < 0.6, `max camera step ${maxJump.toFixed(3)} units/frame @ ${where} (< 0.6)`);
ok(maxFov <= MAX_FOV_STEP, `max fov change ${maxFov.toFixed(3)} deg/frame`);
ok(peakAll <= MAX_PEAK_PX, `peak screen speed ${peakAll.toFixed(1)} px/frame @ ${(peakAt / FPS).toFixed(1)} s (<= ${MAX_PEAK_PX})`);
console.log('\nflight                              s    peak px/f  mean px/f');
let meanWorst = 0;
for (let i = 0; i < STOPS.length - 1; i++) {
  const s = STOPS[i], n = STOPS[i + 1];
  let peak = 0, sum = 0, c = 0;
  for (let f = s.to; f <= n.from; f++) { const [vx, vy] = screenVelocity(TIMELINE, f, WIDTH, HEIGHT); const v = Math.hypot(vx, vy); peak = Math.max(peak, v); sum += v; c++; }
  meanWorst = Math.max(meanWorst, sum / c);
  console.log(`${(s.id + ' -> ' + n.id).padEnd(34)}${((n.from - s.to) / FPS).toFixed(1).padStart(4)}${peak.toFixed(1).padStart(11)}${(sum / c).toFixed(1).padStart(11)}`);
}
ok(meanWorst <= MAX_MEAN_PX, `worst mean flight speed ${meanWorst.toFixed(1)} px/frame (<= ${MAX_MEAN_PX})`);
const a0 = poseAt(TIMELINE, 0), b0 = poseAt(TIMELINE, DURATION);
ok(len(sub(a0.pos, b0.pos)) + len(sub(a0.look, b0.look)) < 0.05, 'loop seam: pose after the last frame == first frame');
// every sentence should be framed for at least ~1 s of hold or slow flight (never nothing)
let hold = 0; STOPS.forEach((s) => (hold += s.to - s.from)); ok(hold / FPS > 0.4 * (DURATION / FPS), `holds cover ${((100 * hold) / DURATION).toFixed(0)}% of the video (>= 40%)`);

/* ---- captions ---- */
let capOk = true;
CUES.forEach((c, i) => { if (c.to <= c.from || (i && c.from < CUES[i - 1].to) || c.lines.length > 2) capOk = false; });
const nWords = SENTENCES.reduce((n, s) => n + s.text.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length, 0);
ok(capOk, `${CUES.length} caption cues in order, no overlap, <= 2 lines`);
ok(Math.abs(wordCount(CUES) - nWords) <= 3, `captions carry the narration (${wordCount(CUES)} vs ${nWords} words)`);
const longestCue = Math.max(...CUES.map((c) => (c.to - c.from) / FPS));
const slow = Math.max(1, Number((process as unknown as { env: Record<string, string | undefined> }).env.NYOS_VO_SCALE ?? 1) || 1);
ok(longestCue <= 3.6 * slow, `longest caption ${longestCue.toFixed(1)} s (<= ${(3.6 * slow).toFixed(1)})`);

/* ---- sound ---- */
for (let i = 0; i < N; i++) {
  const n = SFX.filter((c) => c.layer !== 'music' && c.t >= SENT_START[i] - 0.3 && c.t <= SENT_END[i] + 0.8).length;
  if (n < 1) { fail++; console.log(`FAIL  sentence ${i} has no sound cue: "${SENTENCES[i].text}"`); }
}
let silent = 0, firstSilent = -1;
for (let t = 0; t < DURATION / FPS; t += 0.25) if (activeAt(t).length === 0) { silent++; if (firstSilent < 0) firstSilent = t; }
ok(silent === 0, `something is always playing under the voice${silent ? ` (silent from ${firstSilent.toFixed(1)} s)` : ''}`);
ok(SFX.every((c) => SFX_FILES.includes(c.file)), 'every cue references a file the generator makes');
ok(SFX.every((c) => c.t >= 0 && c.t < DURATION / FPS && c.vol > 0 && c.vol <= 1), 'cue times and volumes in range');
const oneShots = SFX.filter((c) => !c.loopUntil).length;
ok(oneShots / (DURATION / FPS) >= 0.15, `${oneShots} one-shot effects (${(oneShots / (DURATION / FPS)).toFixed(2)}/s, >= 0.15)`);

/* ---- visuals ---- */
let idle = 0;
for (let i = 0; i < N; i++) {
  const hasCall = CALLOUTS.some((c) => c.from < SENT_END[i] && c.to > SENT_START[i]);
  const hasStop = STOPS.some((s, k) => (k + 1 < STOPS.length ? STOPS[k + 1].from : DURATION) / FPS > SENT_START[i] && s.from / FPS < SENT_END[i]);
  if (!hasCall || !hasStop) { idle++; console.log(`FAIL  sentence ${i} lacks ${hasCall ? 'camera' : 'overlay'} coverage`); }
}
ok(idle === 0, 'every sentence has a camera framing and an on-screen callout');

process.exit(fail ? 1 : 0);
