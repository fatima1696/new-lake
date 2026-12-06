// npx tsx scripts/selftest-nyos.ts : pure-physics checks of the particle model, timeline and sound plan.
import { EV, nightAt, densityAt } from '../src/config/events';
import { S, SENT_START, SENT_END, N, DURATION_S, T } from '../src/config/script';
import * as G from '../src/lib/gas';
import { LAKE, VILLAGES, terrainY, VALLEY } from '../src/config/world';

let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.error('FAIL', m); } else console.log('ok  ', m); };

ok(SENT_START.every((s, i) => i === 0 || s > SENT_END[i - 1]), 'sentences do not overlap');
ok(N === 27 && DURATION_S > 60 && DURATION_S < 200, `27 sentences, ${DURATION_S.toFixed(1)} s`);
// Boyle: bubbles grow monotonically as they rise
{ let prev = 0, mono = true; for (let y = LAKE.floorY; y <= LAKE.surfaceY; y += 0.1) { const r = G.bubbleRadius(y); if (r < prev) mono = false; prev = r; }
  ok(mono && G.bubbleRadius(LAKE.surfaceY) / G.bubbleRadius(LAKE.floorY) > 2.5, 'bubble radius grows ~2.7x from floor to surface (Boyle)'); }
// nothing escapes the lake before the eruption; plume bubbles stay inside the lake
{ let bad = 0; for (let i = 0; i < G.PLUME; i++) for (let t = EV.births[0]; t < EV.births[1] + 3; t += 0.37) { const p = G.plumeBubble(i, t); if (p[3] > 0 && (p[1] > LAKE.surfaceY || p[1] < LAKE.floorY || Math.abs(p[0]) > LAKE.x1)) bad++; } ok(bad === 0, 'plume bubbles stay inside the lake'); }
// births accelerate (more bubbles alive late than early)
{ const count = (t: number) => Array.from({ length: G.PLUME }, (_, i) => G.plumeBubble(i, t)[3] > 0 ? 1 : 0).reduce((a: number, b: number) => a + b, 0);
  ok(count(EV.erupt - 0.2) > 2 * count(S(12, 0)), 'bubble count accelerates toward the eruption'); }
// front is monotone, starts at the rim, reaches village 3 during sentence 18 and the 25 km mark by 19
{ let prev = -1, mono = true; for (let t = S(14, 0); t < S(22, 0); t += 0.1) { const x = G.frontX(t); if (x < prev - 1e-9) mono = false; prev = x; } ok(mono, 'cloud front never moves backwards');
  ok(Math.abs(G.frontX(S(15, 2.4)) - 3.2) < 1e-6, 'front is at the crater rim when the narration says "spilled over the crater rim"');
  const a3 = G.arrivalT(VILLAGES[2].x); ok(a3 > S(18, 0) && a3 < S(19, 0), `front reaches village 3 at ${a3.toFixed(1)} s, inside sentence 18`);
  ok(G.arrivalT(VILLAGES[0].x) < G.arrivalT(VILLAGES[1].x) && G.arrivalT(VILLAGES[1].x) < a3, 'villages are reached in order'); }
// "did not rise": cloud particles in the valley hug the ground
{ let worst = 0; for (let i = 0; i < G.CLOUD; i++) { const p = G.cloudParticle(i, S(18, 2.0)); if (p[3] > 0 && p[0] > 6) worst = Math.max(worst, p[1] - terrainY(p[0], p[2])); } ok(worst < 1.3, `cloud stays within ${worst.toFixed(2)} units of the ground in the valley`); }
// the cloud is released from the lake, not the valley
{ const early = Array.from({ length: G.CLOUD }, (_, i) => G.cloudParticle(i, S(14, 1))).filter((p) => p[3] > 0); ok(early.every((p) => p[0] < 3.2), 'before the spill every cloud particle is still over the crater'); }
{ ok(Array.from({ length: G.CLOUD }, (_, i) => G.cloudParticle(i, EV.cloudFade[1] + 0.1)[3]).every((s) => s < 1e-6), 'cloud is gone after the dawn fade'); }
ok(G.cloudOpacity(S(18, 0)) > 0.4 && G.cloudOpacity(S(19, 3)) < 0.15, 'cloud turns nearly invisible at "can\'t see or smell"');
// sky and gas level
ok(nightAt(0) === 0 && nightAt(DURATION_S) === 0 && nightAt(S(12, 0)) === 1, 'day at start and end (loop), night during the event');
ok(densityAt(S(4, 0)) < 0.15 && densityAt(S(8, 2.5)) > 0.95 && densityAt(S(16, 0)) < 0.2, 'dissolved gas builds then is released');
// soda bottle: shake, pop, cap flight
ok(G.shake(EV.shake[0] + 0.5) > 0.9 && G.shake(EV.pop + 0.1) === 0, 'bottle shakes, then stops at the pop');
ok(G.capPos(EV.pop + 0.4)[1] > G.capPos(EV.pop)[1] + 1, 'cap flies up at the pop');
ok(Array.from({ length: G.FOAM }, (_, i) => G.foamBit(i, EV.pop - 0.2)[3]).every((s) => s === 0), 'no foam before the pop');
// pipe: lowers, then flows; puffs are few and slow
ok(G.pipeBottom(0) > 4 && Math.abs(G.pipeBottom(EV.pipeLower[1] + 1) - 1.25) < 1e-6, 'pipe lowers to the gas-rich layer');
ok(Array.from({ length: G.PIPE_BUBBLES }, (_, i) => G.pipeBubble(i, EV.pipeFlow - 0.1)[3]).every((s) => s === 0), 'no flow before the pipe is down');
{ const live = (t: number) => Array.from({ length: G.PUFFS }, (_, i) => G.puff(i, t)[3] > 0.01 ? 1 : 0).reduce((a: number, b: number) => a + b, 0 as number); ok(live(S(25, 0)) <= 10, 'gas escapes as few slow puffs'); }
// landslide hits the water after it starts
ok(G.rockHitTimes()[0] >= EV.slide[0] + 0.85 - 1e-9 && Math.abs(EV.slideHit - G.rockHitTimes()[0]) < 0.8, 'first rock hits near EV.slideHit');
// determinism: same call, same answer
ok(JSON.stringify(G.cloudParticle(33, 71.3)) === JSON.stringify(G.cloudParticle(33, 71.3)), 'particle functions are deterministic');
ok(VALLEY.x1 - VALLEY.x0 === 14.5 && T(0) === 27, 'valley length / frame helper sane');
console.log(fails ? `\n${fails} FAILED` : '\nall checks passed');
process.exit(fails ? 1 : 0);
