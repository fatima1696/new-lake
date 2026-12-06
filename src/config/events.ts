import { S } from './script';
import { mix, sstep } from '../lib/math';

/**
 * In-world animation windows in SECONDS, all derived from sentence times so the picture follows the voice.
 * The same numbers drive the 3D props AND config/sfx.ts, so sound and image cannot drift apart.
 */
export const EV = {
  seep: [S(3, 0.3), S(11, 0.0)] as const, // CO2 leaking from vents, dissolving into the bottom water
  dissolve: [S(4, 0.4), S(8, 2.2)] as const, // dissolved-gas dots build up
  arrows: [S(5, 0.6), S(5, 3.4)] as const, // pressure arrows grow with depth
  gauge: [S(6, 0.0), S(8, 2.0)] as const, // dissolved-CO2 gauge fills
  night: [S(9, -0.2), S(9, 2.0)] as const, // dusk -> night
  ripple0: S(9, 2.4), // first unexplained ripple
  slide: [S(10, 0.5), S(10, 1.5)] as const, // landslide launch window
  slideHit: S(10, 1.4), // first rock hits the water
  cool: [S(10, 2.6), S(11, 0.2)] as const, // thermometer falls, cold water sinks
  column: [S(11, 0.2), S(12, 0.2)] as const, // gas-rich water rises as a plume
  births: [S(11, 0.3), S(13, 2.2)] as const, // bubbles nucleate (accelerating)
  pressDrop: [S(12, 0.0), S(13, 0.8)] as const, // pressure gauge falls
  erupt: S(13, 2.2), // all at once
  shake: [S(14, 0.0), S(14, 1.7)] as const,
  pop: S(14, 1.9),
  dawn: [S(21, 1.6), S(22, 3.2)] as const, // night -> day
  cloudFade: [S(21, 2.2), S(22, 1.0)] as const,
  ghost: [S(19, 0.2), S(19, 2.4)] as const, // cloud turns near-invisible: "can't see or smell"
  lightsOut: [S(20, 0.8), S(20, 3.0)] as const,
  animalsDown: [S(21, 0.3), S(21, 1.9)] as const,
  oxygen: [S(20, 0.4), S(20, 3.2)] as const, // oxygen gauge falls
  pipeLower: [S(23, 0.6), S(23, 4.8)] as const,
  pipeFlow: S(24, 0.4),
  ruler: [S(18, 0.0), S(18, 3.0)] as const,
} as const;

/** Sky: 0 = day, 1 = night. Starts and ends as day so the video loops. */
export const nightAt = (t: number): number => sstep(EV.night[0], EV.night[1], t) * (1 - sstep(EV.dawn[0], EV.dawn[1], t));
/** Dissolved-gas density 0..1 in the deep layer. Builds year by year, drops after the eruption, settles low. */
export const densityAt = (t: number): number => {
  const up = sstep(EV.dissolve[0], EV.dissolve[1], t);
  const steps = 0.12 * Math.sin(Math.PI * 6 * sstep(S(6, 0), S(7, 0), t)); // "year after year" pulses
  const gone = sstep(EV.erupt, EV.erupt + 3.0, t);
  return Math.max(0, mix(0.06 + 0.94 * up + steps * (1 - up), 0.1, gone));
};
