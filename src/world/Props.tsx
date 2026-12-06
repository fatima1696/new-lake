import React, { useMemo } from 'react';
import * as THREE from 'three';
import { C } from '../config/palette';
import { BOTTLE, LAKE, PIPE, VALLEY, VILLAGES, terrainY } from '../config/world';
import { EV } from '../config/events';
import { S } from '../config/script';
import { rnd, sstep } from '../lib/math';
import * as G from '../lib/gas';
import { Particles } from './Particles';

/* ---------- soda bottle (the comparison) ---------- */
export const Bottle: React.FC<{ t: number }> = ({ t }) => {
  const profile = useMemo(() => [[0.001, 0], [0.48, 0], [0.55, 0.1], [0.55, 2.0], [0.46, 2.45], [0.23, 2.8], [0.2, 3.3], [0.25, 3.3]].map(([x, y]) => new THREE.Vector2(x, y)), []);
  const sh = G.shake(t);
  const jx = 0.04 * Math.sin(t * 38) * sh, rz = 0.05 * Math.sin(t * 31) * sh;
  const level = 1 - 0.18 * sstep(EV.pop, EV.pop + 1.0, t);
  const cap = G.capPos(t);
  return (
    <group>
      <group position={[BOTTLE.x + jx, 0, BOTTLE.z]} rotation-z={rz}>
        <mesh castShadow>
          <latheGeometry args={[profile, 28]} />
          <meshStandardMaterial color={C.glass} transparent opacity={0.3} side={THREE.DoubleSide} roughness={0.05} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.05 + (1.9 * level) / 2, 0]}>
          <cylinderGeometry args={[0.5, 0.48, 1.9 * level, 28]} />
          <meshStandardMaterial color={C.cola} transparent opacity={0.88} />
        </mesh>
        <mesh position={[0, 1.05, 0]}>
          <cylinderGeometry args={[0.562, 0.562, 0.6, 28, 1, true]} />
          <meshStandardMaterial color="#e63946" side={THREE.DoubleSide} />
        </mesh>
      </group>
      <mesh position={[cap[0], cap[1], cap[2]]} rotation-z={t > EV.pop ? (t - EV.pop) * 9 : 0}>
        <cylinderGeometry args={[0.27, 0.27, 0.12, 20]} />
        <meshStandardMaterial color={C.cap} />
      </mesh>
      <Particles count={G.BUBBLES_IN_BOTTLE} fn={(i) => { const p = G.bottleBubble(i, t); return [p[0] + jx, p[1], p[2], p[3]]; }} color="#ffeccc" opacity={0.9} seg={6} />
      <Particles count={G.FOAM} fn={(i) => G.foamBit(i, t)} color="#fff1d6" opacity={0.92} seg={7} />
    </group>
  );
};

/* ---------- villages: houses with window lights ---------- */
const OFFS: Array<[number, number]> = [[0, 0], [1.0, 0.5], [-0.9, 0.4], [0.5, -0.9], [-0.5, -0.8]];
export const Villages: React.FC<{ t: number; night: number }> = ({ t, night }) => {
  const dark = useMemo(() => new THREE.Color(C.windowOff), []);
  const warm = useMemo(() => new THREE.Color(C.warmLight), []);
  return (
    <group>
      {VILLAGES.map((v, vi) => OFFS.map(([dx, dz], hi) => {
        const id = vi * G.HOUSES_PER_VILLAGE + hi;
        const x = v.x + dx, z = v.z + dz, y = terrainY(x, z);
        const l = G.windowLight(id, t, night);
        const yaw = (rnd(id, 11) - 0.5) * 0.7;
        return (
          <group key={id} position={[x, y, z]} rotation-y={yaw}>
            <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.5, 0.32, 0.4]} />
              <meshStandardMaterial color={id % 2 ? C.cream : C.terracotta} roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.44, 0]} rotation-y={Math.PI / 4} castShadow>
              <coneGeometry args={[0.4, 0.26, 4]} />
              <meshStandardMaterial color={C.roof} roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.17, 0.205]}>
              <planeGeometry args={[0.14, 0.12]} />
              <meshBasicMaterial color={dark.clone().lerp(warm, l)} toneMapped={false} />
            </mesh>
          </group>
        );
      }))}
    </group>
  );
};

/* ---------- animals: simple blocks that lie down gently ---------- */
export const Animals: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {Array.from({ length: G.ANIMALS }, (_, i) => {
      const a = G.animalPos(i);
      const d = G.animalDown(i, t);
      return (
        <group key={i} position={[a.x, a.y, a.z]} rotation-y={a.yaw}>
          <group position={[0, 0.1 - 0.025 * d, 0]} rotation-x={d * 1.45}>
            <mesh castShadow><boxGeometry args={[0.34, 0.17, 0.15]} /><meshStandardMaterial color={i % 3 ? '#f1ead9' : '#6d4a32'} roughness={0.95} /></mesh>
            <mesh position={[0.21, 0.05, 0]}><boxGeometry args={[0.12, 0.1, 0.1]} /><meshStandardMaterial color={i % 3 ? '#f1ead9' : '#6d4a32'} roughness={0.95} /></mesh>
            {d < 0.5 && [[-0.12, 0.06], [0.12, 0.06], [-0.12, -0.06], [0.12, -0.06]].map(([lx, lz], k) => (
              <mesh key={k} position={[lx, -0.1, lz]}><boxGeometry args={[0.03, 0.08, 0.03]} /><meshStandardMaterial color="#3b2a1d" /></mesh>
            ))}
          </group>
        </group>
      );
    })}
  </group>
);

/* ---------- the cloud and the 25 km scale ---------- */
export const Cloud: React.FC<{ t: number }> = ({ t }) => (
  <Particles count={G.CLOUD} fn={(i) => G.cloudParticle(i, t)} color={C.co2} opacity={G.cloudOpacity(t)} seg={8} />
);
export const Ruler: React.FC<{ t: number }> = ({ t }) => {
  const p = sstep(EV.ruler[0], EV.ruler[1], t);
  const n = 48;
  const gone = 1 - sstep(S(19, 0.4), S(19, 1.6), t);
  return (
    <Particles count={n + 6} color="#fde68a" opacity={0.95} seg={5}
      fn={(i) => {
        if (i < n) {
          const x = VALLEY.x0 + ((VALLEY.x1 - VALLEY.x0) * i) / (n - 1);
          return [x, terrainY(x, 1.9) + 0.09, 1.9, x - VALLEY.x0 <= (VALLEY.x1 - VALLEY.x0) * p ? 0.06 * gone : 0];
        }
        const k = i - n; // 6 posts = every 5 km
        const x = VALLEY.x0 + ((VALLEY.x1 - VALLEY.x0) * k) / 5;
        return [x, terrainY(x, 1.9) + 0.2, 1.9, x - VALLEY.x0 <= (VALLEY.x1 - VALLEY.x0) * p + 0.01 ? 0.11 * gone : 0];
      }} />
  );
};

/* ---------- thermometer on the right rim (the "sudden temperature change" idea) ---------- */
export const Thermometer: React.FC<{ t: number }> = ({ t }) => {
  const vis = sstep(S(10, 1.6), S(10, 2.4), t) * (1 - sstep(S(11, 0), S(11, 0.8), t));
  if (vis < 0.01) return null;
  const m = G.mercury(t);
  return (
    <group position={[3.95, LAKE.surfaceY + 0.65, 1.2]} scale={vis}>
      <mesh position={[0, 0.65, -0.03]}><boxGeometry args={[0.3, 1.5, 0.04]} /><meshStandardMaterial color="#f7f3ea" /></mesh>
      <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.04, 0.04, 1.1, 10]} /><meshStandardMaterial color="#dbeafe" transparent opacity={0.6} /></mesh>
      <mesh position={[0, 0.15 + (1.0 * m) / 2, 0]}><cylinderGeometry args={[0.028, 0.028, Math.max(1.0 * m, 1e-3), 10]} /><meshBasicMaterial color="#38bdf8" toneMapped={false} /></mesh>
      <mesh position={[0, 0.1, 0]}><sphereGeometry args={[0.085, 12, 10]} /><meshBasicMaterial color="#38bdf8" toneMapped={false} /></mesh>
    </group>
  );
};

/* ---------- the degassing pipe ---------- */
export const Pipe: React.FC<{ t: number }> = ({ t }) => {
  const appear = sstep(EV.pipeLower[0] - 0.4, EV.pipeLower[0] + 0.3, t);
  if (appear < 0.01) return null;
  const bottom = G.pipeBottom(t);
  const len = PIPE.topY - bottom;
  const fill = sstep(EV.pipeFlow, EV.pipeFlow + 1.8, t);
  const waterTop = bottom + (PIPE.topY - bottom) * fill;
  return (
    <group scale={[1, 1, 1]}>
      <mesh position={[PIPE.x, LAKE.surfaceY + 0.06, PIPE.z]} scale={appear} receiveShadow castShadow>
        <boxGeometry args={[1.3, 0.12, 1.3]} /><meshStandardMaterial color={C.wood} roughness={0.9} />
      </mesh>
      <mesh position={[PIPE.x, bottom + len / 2, PIPE.z]} scale={[1, Math.max(len, 1e-3), 1]} castShadow>
        <cylinderGeometry args={[PIPE.r, PIPE.r, 1, 20, 1, true]} />
        <meshStandardMaterial color={C.pipe} transparent opacity={0.4} side={THREE.DoubleSide} metalness={0.4} roughness={0.3} depthWrite={false} />
      </mesh>
      {[4.6, 4.2, 3.3, 2.4, 1.6].filter((y) => y > bottom && y < PIPE.topY).map((y) => (
        <mesh key={y} position={[PIPE.x, y, PIPE.z]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[PIPE.r + 0.01, 0.03, 8, 24]} /><meshStandardMaterial color={C.brass} metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      {fill > 0.01 && (
        <mesh position={[PIPE.x, (bottom + waterTop) / 2, PIPE.z]}>
          <cylinderGeometry args={[PIPE.r - 0.03, PIPE.r - 0.03, Math.max(waterTop - bottom, 1e-3), 16]} />
          <meshBasicMaterial color="#5ab8c9" transparent opacity={0.5} depthWrite={false} />
        </mesh>
      )}
      <Particles count={G.PIPE_BUBBLES} fn={(i) => G.pipeBubble(i, t)} color={C.co2Light} opacity={0.95} seg={8} />
      <Particles count={G.FOUNT} fn={(i) => G.fountDrop(i, t)} color="#e0f7ff" opacity={0.9} seg={6} />
      <Particles count={G.PUFFS} fn={(i) => G.puff(i, t)} color={C.co2} opacity={0.35} seg={8} />
    </group>
  );
};
