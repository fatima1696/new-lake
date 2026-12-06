import React, { useMemo } from 'react';
import * as THREE from 'three';
import { C } from '../config/palette';
import { BLOCK, DOMAIN, FRONT_Z, terrainY } from '../config/world';
import { sstep } from '../lib/math';

const STEP = 0.5;
/**
 * The crater block is built from boxes (walls, floor, glass); the terrain must NOT cover its inside, or a plateau at the
 * rim height would hide the lake from above. Nodes strictly inside the footprint drop to the table; the slopes between
 * the wall nodes and the pit nodes then lie inside the 1.2-unit-thick walls, out of sight.
 */
const meshY = (x: number, z: number): number =>
  Math.abs(x) < BLOCK.x1 - 1e-6 && z > BLOCK.z0 + 1e-6 ? 0 : terrainY(x, z);
const colorAt = (x: number, z: number, h: number): THREE.Color => {
  const rock = new THREE.Color(C.rockLight);
  const grass = new THREE.Color(C.grass);
  const dry = new THREE.Color(C.grassDry);
  const low = sstep(2.6, 0.5, h); // low = green
  const c = new THREE.Color().copy(rock).lerp(dry, sstep(4.6, 2.2, h) * 0.8).lerp(grass, low * 0.9);
  if (Math.abs(x) < 4.6 && z > -2.6) c.copy(new THREE.Color(C.rock)); // the crater block
  return c;
};

/** Heightfield with vertex colours + a vertical skirt on the cut edges. Built once. */
export const Terrain: React.FC = () => {
  const { geo, skirt } = useMemo(() => {
    const nx = Math.round((DOMAIN.x1 - DOMAIN.x0) / STEP);
    const nz = Math.round((DOMAIN.z1 - DOMAIN.z0) / STEP);
    const pos: number[] = [], col: number[] = [], idx: number[] = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = DOMAIN.x0 + i * STEP, z = DOMAIN.z0 + j * STEP, h = meshY(x, z);
      pos.push(x, h, z);
      const c = colorAt(x, z, h);
      col.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    // skirts: front (z = FRONT_Z), left and right ends
    const sp: number[] = [], si: number[] = [];
    const edge = (pts: Array<[number, number]>, flip: boolean) => {
      const base = sp.length / 3;
      pts.forEach(([x, z]) => { sp.push(x, meshY(x, z), z, x, 0, z); });
      for (let k = 0; k < pts.length - 1; k++) {
        const a = base + 2 * k;
        if (flip) si.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); else si.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    };
    edge(Array.from({ length: nx + 1 }, (_, i) => [DOMAIN.x0 + i * STEP, FRONT_Z] as [number, number]), false);
    edge(Array.from({ length: nz + 1 }, (_, j) => [DOMAIN.x1, DOMAIN.z1 - j * STEP] as [number, number]), false);
    edge(Array.from({ length: nz + 1 }, (_, j) => [DOMAIN.x0, DOMAIN.z0 + j * STEP] as [number, number]), false);
    const s = new THREE.BufferGeometry();
    s.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    s.setIndex(si);
    s.computeVertexNormals();
    return { geo: g, skirt: s };
  }, []);
  return (
    <group>
      <mesh geometry={geo} receiveShadow castShadow>
        <meshStandardMaterial vertexColors roughness={0.95} flatShading />
      </mesh>
      <mesh geometry={skirt} receiveShadow>
        <meshStandardMaterial color={C.soil} roughness={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[5, -0.01, 8]} receiveShadow>
        <planeGeometry args={[120, 60]} />
        <meshStandardMaterial color={C.table} roughness={0.8} />
      </mesh>
    </group>
  );
};
