/**
 * Framing audit (no GPU): projects the things each sentence is ABOUT through the camera at the moment they matter and checks
 * they are inside the frame, above the caption zone, and in front of the camera.  npm run framing
 */
import { TIMELINE } from '../src/config/stops';
import { S } from '../src/config/script';
import { EV } from '../src/config/events';
import { DURATION, FPS, HEIGHT, WIDTH } from '../src/config/video';
import { poseAt, projectNdc } from '../src/lib/camera';
import { BLOCK, BOTTLE, LAKE, PIPE, VALLEY, VILLAGES, MEADOW, terrainY } from '../src/config/world';
import type { V3 } from '../src/lib/vec';

declare const process: { exit(code?: number): never };
type Need = { s: number; at: number; what: string; pts: V3[] };
const L = LAKE;
const lakeEdges: V3[] = [[L.x0, L.surfaceY, L.z1], [L.x1, L.surfaceY, L.z1]];
const NEEDS: Need[] = [
  { s: 0, at: S(0, 2.5), what: 'crater and lake', pts: [...lakeEdges, [0, L.floorY, L.z1]] },
  { s: 2, at: S(2, 2.2), what: 'crater cross-section', pts: [...lakeEdges, [0, L.floorY, L.z1]] },
  { s: 3, at: S(3, 2.0), what: 'vents on the floor', pts: [[-2.4, 1.1, 1.6], [2.5, 1.1, 1.5]] },
  { s: 4, at: S(4, 1.0), what: 'bottom water', pts: [[-2.5, 1.6, L.z1], [2.5, 1.6, L.z1]] },
  { s: 4, at: S(4, 4.0), what: 'sealed bottle', pts: [[BOTTLE.x, 0.1, BOTTLE.z], [BOTTLE.x, BOTTLE.h, BOTTLE.z]] },
  { s: 5, at: S(5, 3.0), what: 'pressure arrows (all six)', pts: [[-2.95, 3.35, 2.15], [-2.95, 1.35, 2.15]] },
  { s: 6, at: S(6, 1.5), what: 'deep layer filling', pts: [[-2.8, 1.2, L.z1], [2.8, 2.1, L.z1]] },
  { s: 7, at: S(7, 1.2), what: 'calm surface', pts: [[-2.5, L.surfaceY, 1.5], [2.5, L.surfaceY, -1.0]] },
  { s: 8, at: S(8, 2.0), what: 'bottom layer full', pts: [[-2.8, 1.2, L.z1], [2.8, 2.1, L.z1]] },
  { s: 9, at: S(9, 3.0), what: 'lake at night', pts: [[-2.5, L.surfaceY, 0.5], [2.5, L.surfaceY, 0.5]] },
  { s: 10, at: S(10, 1.4), what: 'landslide on the left slope', pts: [[-4.4, 5.0, 0.6], [-2.2, L.surfaceY, 0.8]] },
  { s: 10, at: S(10, 3.2), what: 'thermometer', pts: [[3.95, 4.9, 1.2]] },
  { s: 11, at: S(11, 1.8), what: 'rising plume', pts: [[0, 1.2, 0.3], [0, 3.4, 0.3]] },
  { s: 12, at: S(12, 1.5), what: 'bubbles growing', pts: [[0, 1.4, 0.3], [0, 3.4, 0.3]] },
  { s: 13, at: EV.erupt + 0.6, what: 'eruption jet', pts: [[0, 3.6, 0.3], [0, 6.0, 0.3], [-2.5, 3.6, 0.3], [2.5, 3.6, 0.3]] },
  { s: 14, at: EV.pop + 0.8, what: 'bottle foam', pts: [[BOTTLE.x, 0.1, BOTTLE.z], [BOTTLE.x, BOTTLE.h + 3.0, BOTTLE.z]] },
  { s: 15, at: S(15, 3.4), what: 'cloud over the rim', pts: [[2.0, 4.6, 0.3], [4.5, 4.4, -1.0]] },
  { s: 16, at: S(16, 1.5), what: 'cloud sinking at the rim', pts: [[3.5, 4.4, -0.5], [5.5, 3.4, -1.0]] },
  { s: 17, at: S(17, 2.5), what: 'front rolling downhill', pts: [[8.2, terrainY(8.2, -1) + 0.3, -1]] },
  { s: 18, at: S(18, 3.0), what: 'front reaches village 3', pts: [[VILLAGES[2].x, terrainY(VILLAGES[2].x, -0.9) + 0.3, -0.9], [VILLAGES[1].x, terrainY(VILLAGES[1].x, -0.8) + 0.3, -0.8]] },
  { s: 19, at: S(19, 1.0), what: 'whole valley (25 km)', pts: [[VALLEY.x0, 4.2, 1.9], [VALLEY.x1, 0.5, 1.9]] },
  { s: 20, at: S(20, 2.0), what: 'village 2 windows', pts: [[VILLAGES[1].x, 0.9, VILLAGES[1].z], [VILLAGES[1].x + 1, 0.9, VILLAGES[1].z + 0.5]] },
  { s: 21, at: S(21, 1.4), what: 'animals in the meadow', pts: [[MEADOW.x, terrainY(MEADOW.x, MEADOW.z) + 0.1, MEADOW.z]] },
  { s: 22, at: S(22, 2.4), what: 'valley at dawn', pts: [[8, 1.5, -1], [PIPE.x, 3.6, PIPE.z]] },
  { s: 23, at: S(23, 3.0), what: 'pipe going down', pts: [[PIPE.x, 4.9, PIPE.z], [PIPE.x, 3.0, PIPE.z]] },
  { s: 24, at: S(24, 3.5), what: 'pipe full height + fountain', pts: [[PIPE.x, PIPE.bottomY, PIPE.z], [PIPE.x, PIPE.topY + 1.5, PIPE.z]] },
  { s: 25, at: S(25, 1.8), what: 'lake and pipe', pts: [[L.x0, L.surfaceY, 1], [L.x1, L.surfaceY, 1], [PIPE.x, PIPE.topY, PIPE.z]] },
];
const MARGIN = 0.96; // keep inside the frame
const CAPTION_TOP = 0.6; // captions start at 61% of the height: keep subjects above this
let bad = 0;
for (const n of NEEDS) {
  const f = Math.round(n.at * FPS);
  const pose = poseAt(TIMELINE, f);
  const issues: string[] = [];
  const shots = n.pts.map((p) => projectNdc(pose, p, WIDTH / HEIGHT));
  shots.forEach((q, k) => {
    if (!q) return issues.push(`point ${k} behind camera`);
    const [x, y] = q; const sy = (1 - y) / 2;
    if (Math.abs(x) > MARGIN) issues.push(`point ${k} off the side (x ${x.toFixed(2)})`);
    if (sy < 0.03) issues.push(`point ${k} cut off at the top`);
    if (sy > CAPTION_TOP) issues.push(`point ${k} under the captions (y ${(sy * 100).toFixed(0)}%)`);
  });
  if (issues.length) bad++;
  const where = shots.map((q) => (q ? `(${((q[0] + 1) * 50).toFixed(0)}%,${(((1 - q[1]) / 2) * 100).toFixed(0)}%)` : 'behind')).join(' ');
  console.log(`${issues.length ? 'FAIL' : 'ok  '} s${String(n.s).padStart(2)} ${n.what.padEnd(30)} ${where}${issues.length ? '   ' + issues.join('; ') : ''}`);
}
// the camera never goes under the ground or inside the crater walls, and always looks at something in front of it
let under = 0, firstUnder = -1;
for (let f = 0; f < DURATION; f += 3) {
  const p = poseAt(TIMELINE, f);
  const [x, y, z] = p.pos;
  const inBlock = Math.abs(x) < BLOCK.x1 && z > BLOCK.z0 && z <= BLOCK.z1;
  const ground = inBlock ? BLOCK.rimY : z > BLOCK.z1 ? 0 : terrainY(x, z); // in front of the cut is the table
  if (y < ground + 0.6) { under++; if (firstUnder < 0) firstUnder = f; }
}
if (under) { bad++; console.log(`FAIL camera below ground/inside the block in ${under} samples (first at ${(firstUnder / FPS).toFixed(1)} s)`); }
else console.log('ok   camera stays above the terrain for the whole video');
console.log(bad ? `\n${bad} framing problems` : '\nall subjects framed');
process.exit(bad ? 1 : 0);
