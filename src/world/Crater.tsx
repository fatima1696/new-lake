import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { C } from '../config/palette';
import { BLOCK, LAKE, VENTS } from '../config/world';
import { EV, densityAt } from '../config/events';
import { S } from '../config/script';
import { clamp01, sstep } from '../lib/math';
import * as G from '../lib/gas';
import { Particles } from './Particles';

const lerpHex = (a: string, b: string, t: number): THREE.Color => new THREE.Color(a).lerp(new THREE.Color(b), t);

/** Expanding ring on the lake surface. */
const Ripple: React.FC<{ t: number; t0: number; x: number; z: number; maxR: number; dur: number }> = ({ t, t0, x, z, maxR, dur }) => {
  const a = (t - t0) / dur;
  if (a <= 0 || a >= 1) return null;
  const r = 0.2 + maxR * (1 - Math.pow(1 - a, 2));
  return (
    <mesh position={[x, LAKE.surfaceY + 0.02, z]} rotation-x={-Math.PI / 2} scale={r}>
      <torusGeometry args={[1, 0.018 / Math.max(0.3, r * 0.6), 6, 48]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.75 * (1 - a)} depthWrite={false} />
    </mesh>
  );
};

/** Lake surface with calm sine waves; disturbed after the first trigger, rough at the eruption. */
const Surface: React.FC<{ t: number }> = ({ t }) => {
  const ref = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => new THREE.PlaneGeometry(LAKE.x1 - LAKE.x0, LAKE.z1 - LAKE.z0, 40, 26), []);
  useLayoutEffect(() => {
    const p = geo.attributes.position;
    const rough = 0.012 + 0.03 * sstep(EV.slideHit, EV.slideHit + 1, t) * (1 - sstep(EV.erupt + 4, EV.erupt + 9, t)) + 0.05 * sstep(EV.erupt - 0.5, EV.erupt, t) * (1 - sstep(EV.erupt + 0.5, EV.erupt + 3, t));
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      p.setZ(i, rough * (Math.sin(x * 2.1 + t * 1.3) + 0.6 * Math.sin(y * 3.3 - t * 1.7) + 0.4 * Math.sin((x + y) * 4.1 + t * 2.3)));
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  });
  return (
    <mesh ref={ref} geometry={geo} position={[0, LAKE.surfaceY, (LAKE.z0 + LAKE.z1) / 2]} rotation-x={-Math.PI / 2}>
      <meshStandardMaterial color={C.lakeSurface} transparent opacity={0.78} roughness={0.12} metalness={0.1} />
    </mesh>
  );
};

/** Pressure arrows: longer at depth. They show WHY deep water can hold more gas. */
const Arrows: React.FC<{ t: number }> = ({ t }) => {
  const ys = [3.35, 2.95, 2.55, 2.15, 1.75, 1.35];
  const gone = 1 - sstep(S(10, 2.0), S(11, 0.3), t);
  return (
    <group>
      {ys.map((y, k) => {
        const g = clamp01((t - (EV.arrows[0] + 0.35 * k)) / 0.6);
        const len = (0.16 + 0.4 * (G.pressureAt(y) / 21)) * (1 + 0.05 * Math.sin(t * 3 + k));
        const s = Math.max(1e-3, g * gone);
        return (
          <group key={k} position={[-2.95, y, 2.15]} scale={s}>
            <mesh position={[0, len / 2, 0]}>
              <cylinderGeometry args={[0.035, 0.035, len, 8]} />
              <meshBasicMaterial color="#ffd166" toneMapped={false} />
            </mesh>
            <mesh position={[0, -0.04, 0]} rotation-z={Math.PI}>
              <coneGeometry args={[0.1, 0.16, 10]} />
              <meshBasicMaterial color="#ffd166" toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/** The cut-away crater: rock walls and floor, glass front, two water layers, vents, plume and every gas effect in the lake. */
export const Crater: React.FC<{ t: number }> = ({ t }) => {
  const density = densityAt(t);
  const deepColor = lerpHex(C.lakeDeep, C.co2Deep, 0.7 * density);
  const colH = (LAKE.surfaceY - LAKE.floorY) * sstep(EV.column[0], EV.column[1], t);
  const colAlive = 1 - sstep(EV.erupt + 0.2, EV.erupt + 1.2, t);
  const dome = sstep(S(12, 0), EV.erupt, t) * (1 - sstep(EV.erupt + 0.1, EV.erupt + 0.9, t));
  const seepGlow = sstep(EV.seep[0], EV.seep[0] + 1.5, t) * (1 - sstep(EV.seep[1] - 1, EV.seep[1], t));
  const W = LAKE.x1 - LAKE.x0, D = LAKE.z1 - LAKE.z0, zc = (LAKE.z0 + LAKE.z1) / 2;
  const wallT = LAKE.x0 - BLOCK.x0;
  return (
    <group>
      {/* rock: left wall, right wall, floor, back wall */}
      {[
        [BLOCK.x0 + wallT / 2, BLOCK.rimY / 2, 0, wallT, BLOCK.rimY, 5],
        [BLOCK.x1 - wallT / 2, BLOCK.rimY / 2, 0, wallT, BLOCK.rimY, 5],
        [0, LAKE.floorY / 2, 0, 9, LAKE.floorY, 5],
        [0, BLOCK.rimY / 2, BLOCK.z0 + 0.3, 9, BLOCK.rimY, 0.6],
      ].map((b, i) => (
        <mesh key={i} position={[b[0], b[1], b[2]]} castShadow receiveShadow>
          <boxGeometry args={[b[3], b[4], b[5]]} />
          <meshStandardMaterial color={i === 2 ? C.rockDark : C.rock} roughness={0.95} />
        </mesh>
      ))}
      {/* cracks in the floor: the gas leaks up from here */}
      {VENTS.map(([x], k) => (
        <mesh key={k} position={[x, 0.5, FRONT_FACE + 0.01]}>
          <planeGeometry args={[0.07, 0.9 + 0.1 * Math.sin(k * 2.4)]} />
          <meshBasicMaterial color={C.co2} transparent opacity={0.15 + 0.5 * seepGlow * (0.7 + 0.3 * Math.sin(t * 2 + k))} toneMapped={false} />
        </mesh>
      ))}
      {/* water layers */}
      <mesh position={[0, (LAKE.floorY + LAKE.deepTop) / 2, zc]}>
        <boxGeometry args={[W, LAKE.deepTop - LAKE.floorY, D]} />
        <meshStandardMaterial color={deepColor} transparent opacity={0.6} depthWrite={false} roughness={0.3} />
      </mesh>
      <mesh position={[0, (LAKE.deepTop + LAKE.surfaceY) / 2, zc]}>
        <boxGeometry args={[W, LAKE.surfaceY - LAKE.deepTop, D]} />
        <meshStandardMaterial color={C.lakeUpper} transparent opacity={0.4} depthWrite={false} roughness={0.2} />
      </mesh>
      <Surface t={t} />
      {/* glass front */}
      <mesh position={[0, (LAKE.floorY + BLOCK.rimY) / 2, FRONT_FACE + 0.015]}>
        <planeGeometry args={[W, BLOCK.rimY - LAKE.floorY]} />
        <meshStandardMaterial color={C.glass} transparent opacity={0.07} roughness={0.05} depthWrite={false} />
      </mesh>
      {/* rising gas-rich plume and the surface mound above it */}
      <mesh position={[0, LAKE.floorY + colH / 2, 0.3]} scale={[Math.max(1e-3, colAlive), 1, Math.max(1e-3, colAlive)]}>
        <cylinderGeometry args={[0.7, 0.8, Math.max(colH, 1e-3), 24, 1, true]} />
        <meshStandardMaterial color="#6d5fe0" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, LAKE.surfaceY, 0.3]} scale={[0.95, Math.max(1e-3, 0.4 * dome), 0.95]}>
        <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#9be0ee" transparent opacity={0.6} roughness={0.1} />
      </mesh>
      <Arrows t={t} />
      {/* gas effects */}
      <Particles count={G.seepCount} fn={(i) => G.seepBubble(i, t)} color={C.co2Light} opacity={0.9} />
      <Particles count={G.DOTS} fn={(i) => G.dissolvedDot(i, t, density)} color={C.co2} opacity={0.85} seg={6} />
      <Particles count={G.PLUME} fn={(i) => G.plumeBubble(i, t)} color={C.co2Light} opacity={0.85} seg={10} />
      <Particles count={G.SPRAY} fn={(i) => G.sprayDrop(i, t, EV.erupt, 0, 0.3, 1)} color="#e0f7ff" opacity={0.85} seg={6} />
      <Particles count={90} fn={(i) => G.sprayDrop(i, t, EV.slideHit, -2.2, 0.8, 0.5)} color="#e0f7ff" opacity={0.85} seg={6} />
      <Particles count={G.ROCKS} fn={(i) => G.rock(i, t)} color="#6b5a4a" opacity={1} seg={7} />
      <Particles count={G.COLD} fn={(i) => G.coldDrop(i, t)} color="#7dd3fc" opacity={0.85} seg={6} />
      {/* ripples: the first unexplained one, the landslide splash, the eruption */}
      <Ripple t={t} t0={EV.ripple0} x={0.6} z={0.4} maxR={0.9} dur={2.4} />
      {[0, 0.5, 1.0].map((d, k) => <Ripple key={`l${k}`} t={t} t0={EV.slideHit + d} x={-2.2} z={0.8} maxR={1.8} dur={2.6} />)}
      {[0, 0.45, 0.9].map((d, k) => <Ripple key={`e${k}`} t={t} t0={EV.erupt + d} x={0} z={0.3} maxR={3.0} dur={2.8} />)}
      {[0, 0.75].map((d, k) => <Ripple key={`p${k}`} t={t} t0={EV.pipeFlow + 3.0 + d} x={0.35} z={0.8} maxR={0.7} dur={1.5} />)}
    </group>
  );
};
const FRONT_FACE = LAKE.z1;
