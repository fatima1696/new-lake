import { EV } from './events';
import { S, DURATION_S } from './script';
import { arrivalT, lightOffT, HOUSES, pipeBottom } from '../lib/gas';
import { VILLAGES } from './world';

/**
 * Sound plan. Every effect is tied to a PHYSICAL event in config/events.ts (or a sentence), and is chosen for what
 * that phenomenon really sounds like:
 *   dissolving gas  -> faint underwater bloops        pressure   -> low creak + sub hum that rises
 *   landslide       -> rumbling rock then a heavy splash   cold air -> a soft gust
 *   gas-rich water  -> bubbling that thickens          eruption   -> low surge, spray, then a fizzing roar
 *   soda bottle     -> rattle, pop, foam hiss          heavy gas  -> a low rolling flow (never a "whoosh")
 *   invisible gas   -> everything falls away, a thin airy shimmer and a quiet low drone (no music swell)
 *   pipe            -> metal clunks as sections go down, then a steady water gush and a thin gas hiss
 * Layers: 'music' (bed, baked dynamics) | 'amb' (loops: place) | 'fx' (events).
 * Mix (see Sfx.tsx): voice 1.0, fx vol*0.55, amb vol*0.45, music vol*0.30.
 */
export type SfxCue = {
  t: number; file: string; vol: number; layer: 'music' | 'amb' | 'fx';
  loopUntil?: number; fadeIn?: number; fadeOut?: number; rate?: number; note?: string;
};

export const FILE_DUR: Record<string, number> = {
  'bird-call.wav': 1.2, 'wave-lap.wav': 1.8, 'pressure-creak.wav': 3.0, 'glass-tap.wav': 0.6, 'tick-soft.wav': 0.2,
  'night-swell.wav': 3.5, 'rock-slide.wav': 2.4, 'splash-big.wav': 1.8, 'cold-gust.wav': 2.4, 'drip.wav': 0.5,
  'gas-surge.wav': 3.2, 'bottle-shake.wav': 1.8, 'bottle-pop.wav': 1.3, 'sink-sigh.wav': 2.4, 'light-off.wav': 0.5,
  'dawn-swell.wav': 4.5, 'pipe-clunk.wav': 1.2, 'puff-soft.wav': 1.6,
};
export const LOOPS = [
  'day-amb.wav', 'water-lap.wav', 'crickets.wav', 'rumble-deep.wav', 'seep-bubbles.wav', 'sub-hum.wav', 'bubble-stream.wav',
  'fizz-roar.wav', 'gas-flow.wav', 'ghost-air.wav', 'drone-low.wav', 'water-gush.wav', 'gas-hiss.wav',
];
export const SFX_FILES: string[] = [...Object.keys(FILE_DUR), ...LOOPS, 'music-bed.wav'];

const D = DURATION_S;
const amb = (t: number, file: string, until: number, vol: number, fadeIn = 1.5, fadeOut = 1.5, note?: string): SfxCue =>
  ({ t, file, vol, layer: 'amb', loopUntil: until, fadeIn, fadeOut, note });
const fx = (t: number, file: string, vol: number, rate = 1, note?: string): SfxCue => ({ t, file, vol, layer: 'fx', rate, note });

const lightClicks = Array.from({ length: HOUSES }, (_, i) => i).filter((i) => i % 3 === 0).map((i) => fx(lightOffT(i), 'light-off.wav', 0.4, 1, 'a window light goes out'));
const collars = [4.2, 3.3, 2.4, 1.6];
const clunkTimes = collars.map((y) => { let lo = EV.pipeLower[0]; let hi = EV.pipeLower[1] + 1; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (pipeBottom(m) > y) lo = m; else hi = m; } return (lo + hi) / 2; });

export const SFX: SfxCue[] = [
  { t: 0, file: 'music-bed.wav', vol: 1, layer: 'music', loopUntil: D, fadeIn: 2, fadeOut: 3 },
  // place: day, water, night
  amb(0, 'day-amb.wav', S(9, 0.8), 0.6, 0.5, 2.2, 'quiet morning by the lake'),
  amb(0, 'water-lap.wav', S(13, 2.0), 0.35, 0.5, 0.8),
  fx(S(0, 0.3), 'bird-call.wav', 0.5),
  fx(S(1, 0.2), 'wave-lap.wav', 0.45, 1, 'one gentle lap: no wave, no flood'),
  fx(S(7, 0.8), 'bird-call.wav', 0.4, 0.92),
  amb(S(9, -0.3), 'crickets.wav', S(18, 1.5), 0.5, 2.0, 3.0, 'night insects; they fall silent as the cloud arrives'),
  // the leak and the build-up
  amb(S(2, 1.0), 'rumble-deep.wav', S(5, 0.0), 0.5, 2.0, 2.0, 'old volcano, deep earth'),
  amb(S(3, 0.4), 'seep-bubbles.wav', EV.seep[1], 0.5, 1.5, 1.2, 'soft underwater bloops as CO2 seeps and dissolves'),
  fx(S(4, 3.4), 'glass-tap.wav', 0.5, 1, 'a finger tap on the sealed bottle'),
  amb(S(5, 0.4), 'sub-hum.wav', S(9, 0.0), 0.5, 4.0, 2.0, 'pressure builds: a hum that rises'),
  fx(S(5, 1.0), 'pressure-creak.wav', 0.5),
  ...[0, 1, 2, 3, 4, 5].map((k) => fx(S(6, 0.2 + 0.45 * k), 'tick-soft.wav', 0.3 + 0.03 * k, 1 + 0.04 * k, 'years ticking')),
  fx(S(8, 0.6), 'pressure-creak.wav', 0.45, 0.85),
  fx(S(9, 0.0), 'night-swell.wav', 0.5),
  fx(EV.ripple0, 'drip.wav', 0.35, 0.8, 'something disturbs the water'),
  // trigger
  fx(EV.slide[0] + 0.2, 'rock-slide.wav', 0.75),
  fx(EV.slideHit, 'splash-big.wav', 0.6),
  fx(EV.slideHit + 0.6, 'splash-big.wav', 0.4, 1.15),
  fx(EV.cool[0], 'cold-gust.wav', 0.4),
  // the rise and the eruption
  amb(EV.column[0], 'rumble-deep.wav', EV.erupt + 0.6, 0.6, 1.5, 0.5),
  amb(EV.births[0] + 0.1, 'bubble-stream.wav', EV.erupt, 0.6, 4.0, 0.3, 'bubbles thicken as pressure falls'),
  fx(S(12, 0.1), 'pressure-creak.wav', 0.4, 0.7),
  fx(EV.erupt - 0.4, 'gas-surge.wav', 0.9),
  fx(EV.erupt, 'splash-big.wav', 0.7, 0.9),
  amb(EV.erupt, 'fizz-roar.wav', S(15, 3.0), 0.6, 0.3, 2.5, 'the lake fizzes over'),
  // the soda bottle
  fx(EV.shake[0], 'bottle-shake.wav', 0.6),
  fx(EV.pop, 'bottle-pop.wav', 0.85),
  // the heavy cloud
  amb(S(15, 2.0), 'gas-flow.wav', S(19, 2.0), 0.7, 2.0, 3.0, 'heavy gas rolling: low, never a whoosh'),
  fx(S(16, 0.4), 'sink-sigh.wav', 0.5, 1, 'the heavy gas settles and starts to roll'),
  ...VILLAGES.map((v) => fx(arrivalT(v.x), 'tick-soft.wav', 0.3, 0.8, 'front passes a village')),
  // invisible, silent, and the human cost: restraint
  amb(S(19, 0.1), 'ghost-air.wav', S(20, 0.5), 0.5, 1.0, 1.0, 'thin shimmer: nothing to see or smell'),
  amb(S(19, 1.0), 'drone-low.wav', S(22, 1.0), 0.6, 2.0, 2.5, 'one low tone, no melody'),
  ...lightClicks,
  // dawn and the fix
  fx(EV.dawn[0] + 0.2, 'dawn-swell.wav', 0.55),
  amb(S(21, 2.0), 'day-amb.wav', D, 0.6, 3.0, 3.0, 'birds return with the light'),
  amb(S(22, 1.5), 'water-lap.wav', D, 0.35, 2.0, 3.0),
  fx(S(22, 1.0), 'bird-call.wav', 0.45, 1.05),
  ...clunkTimes.map((t) => fx(t, 'pipe-clunk.wav', 0.55, 1, 'a pipe section clears the surface / seats')),
  amb(EV.pipeFlow, 'bubble-stream.wav', S(25, 0.0), 0.4, 1.0, 1.5),
  amb(EV.pipeFlow, 'water-gush.wav', D, 0.5, 2.0, 3.5, 'steady fountain, calm'),
  amb(S(24, 1.0), 'gas-hiss.wav', D, 0.25, 2.0, 3.5, 'thin gas hiss'),
  fx(S(25, 0.3), 'wave-lap.wav', 0.4, 0.9),
  fx(S(26, 0.3), 'puff-soft.wav', 0.35),
  fx(S(26, 2.2), 'puff-soft.wav', 0.3, 0.9),
];

/** Cues sounding at time t (music excluded unless asked). One-shots count for their file length. */
export const activeAt = (t: number, withMusic = false): SfxCue[] =>
  SFX.filter((c) => (withMusic || c.layer !== 'music') && t >= c.t && t < (c.loopUntil ?? c.t + (FILE_DUR[c.file] ?? 1) / (c.rate ?? 1)));
