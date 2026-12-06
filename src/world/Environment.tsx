import React, { useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { C } from '../config/palette';
import { Particles } from './Particles';
import { STARS, star } from '../lib/gas';
import { mix } from '../lib/math';

const lerpHex = (a: string, b: string, t: number): THREE.Color => new THREE.Color(a).lerp(new THREE.Color(b), t);

/** Sky dome, sun/moon, stars, fog and lights. `night` 0 = morning, 1 = night. All a pure function of time. */
export const Environment: React.FC<{ t: number; night: number }> = ({ t, night }) => {
  const scene = useThree((s) => s.scene);
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(130, 24, 14);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    return g;
  }, []);
  useLayoutEffect(() => {
    const top = lerpHex(C.skyDayTop, C.skyNightTop, night);
    const hor = lerpHex(C.skyDayHorizon, C.skyNightHorizon, night);
    const pos = geo.attributes.position;
    const col = geo.attributes.color as THREE.BufferAttribute;
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const k = Math.min(1, Math.max(0, pos.getY(i) / 100));
      c.copy(hor).lerp(top, Math.pow(k, 0.7));
      col.setXYZ(i, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
    scene.background = hor.clone();
    scene.fog = new THREE.Fog(hor.clone(), 70, 170);
  });
  return (
    <>
      <mesh geometry={geo}>
        <meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} toneMapped={false} />
      </mesh>
      <mesh position={[-34, 30, -70]} scale={Math.max(1e-3, 1 - night)}>
        <sphereGeometry args={[4, 16, 12]} />
        <meshBasicMaterial color="#fff2b0" toneMapped={false} fog={false} />
      </mesh>
      <mesh position={[30, 34, -70]} scale={Math.max(1e-3, night)}>
        <sphereGeometry args={[3, 16, 12]} />
        <meshBasicMaterial color="#e8eeff" toneMapped={false} fog={false} />
      </mesh>
      <Particles count={STARS} color="#ffffff" opacity={0.9} seg={5}
        fn={(i) => { const p = star(i); return [p[0], p[1], p[2], 0.35 * night * (0.7 + 0.3 * Math.sin(t * 1.6 + i * 2.3))]; }} />
      <hemisphereLight args={[lerpHex('#dfefff', '#4a5d9a', night), lerpHex('#6b5a43', '#1a1f2e', night), mix(0.95, 0.5, night)]} />
      <directionalLight
        position={[mix(-12, 10, night), mix(18, 16, night), 14]}
        color={lerpHex('#fff0d0', '#9fb6ff', night)}
        intensity={mix(2.4, 1.0, night)}
        castShadow shadow-mapSize={[2048, 2048]} shadow-radius={5} shadow-bias={-0.0004}
        shadow-camera-left={-20} shadow-camera-right={26} shadow-camera-top={14} shadow-camera-bottom={-12}
        shadow-camera-near={1} shadow-camera-far={80}
      />
    </>
  );
};
