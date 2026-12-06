import { V3 } from '../lib/vec';
import { sstep } from '../lib/math';

/**
 * ONE persistent diorama (1 unit ~ 1 dm of the miniature). The front of the block is a vertical cut (z = 2.5)
 * so the lake is seen in cross-section through a glass pane; the valley runs away to the right (+x).
 *
 *   rock walls + floor + back wall hold the lake; deep CO2-rich layer at the bottom, clear water above
 *   the valley floor falls from the crater rim (y 4.2) to y 0.35 over 13.5 units  ==  "up to 25 km"
 */
export const FRONT_Z = 2.5;
export const BLOCK = { x0: -4.5, x1: 4.5, z0: -2.5, z1: FRONT_Z, rimY: 4.2 } as const;
export const LAKE = {
  x0: -3.3, x1: 3.3, z0: -1.9, z1: FRONT_Z,
  floorY: 1.0, deepTop: 2.2, surfaceY: 3.6,
} as const;
export const VALLEY = { x0: 4.5, x1: 19.0, zc: -1.0, km: 25 } as const;
export const DOMAIN = { x0: -14, x1: 24, z0: -10, z1: FRONT_Z } as const;

/** Terrain height under the valley, hillsides and the crater footprint. */
export const terrainY = (x: number, z: number): number => {
  let c: number;
  if (x < -8) c = 1.0 + 4.0 * sstep(-14, -8, x);
  else if (x < -4.5) c = 5.0 - 0.8 * sstep(-8, -4.5, x);
  else if (x <= 4.5) c = 4.2;
  else c = 4.2 - 3.85 * sstep(4.5, 19.5, x);
  const back = 2.4 * sstep(-3, -8, z) * (0.45 + 0.55 * sstep(3, 9, Math.abs(x)));
  const groove = 0.9 * Math.exp(-(((z - VALLEY.zc) / 1.5) ** 2)) * sstep(4.5, 9, x);
  const lip = 0.2 * sstep(0.5, FRONT_Z, z) * sstep(5, 9, x);
  const bumps = 0.05 * Math.sin(x * 1.7 + z * 2.3) * sstep(4.5, 7, Math.abs(x));
  return Math.max(0.12, c + back - groove + lip + bumps);
};
/** Ground height along the valley axis. */
export const valleyY = (x: number): number => terrainY(x, VALLEY.zc);

export const VILLAGES: ReadonlyArray<{ x: number; z: number }> = [
  { x: 8.2, z: -0.6 },
  { x: 12.4, z: -0.8 },
  { x: 16.6, z: -0.9 },
];
export const MEADOW = { x: 13.6, z: 0.5 }; // where the animals graze (next to village 2)
export const BOTTLE = { x: -6.0, z: 4.4, h: 3.3, r: 0.55 } as const;
export const PIPE = { x: 0.35, z: 0.8, r: 0.2, topY: 5.0, bottomY: 1.25 } as const;
export const VENTS: ReadonlyArray<readonly [number, number]> = [[-2.4, 1.6], [-1.2, 2.0], [0.2, 1.4], [1.4, 2.0], [2.5, 1.5]];

export const at = (anchor: V3, d: V3): V3 => [anchor[0] + d[0], anchor[1] + d[1], anchor[2] + d[2]];
