import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { P4 } from '../lib/gas';

/** One InstancedMesh of spheres. fn(i) -> [x, y, z, radius]. Closed-form per frame, no state. */
export const Particles: React.FC<{
  count: number; fn: (i: number) => P4; color?: string; opacity?: number; seg?: number; blending?: 'normal' | 'additive';
}> = ({ count, fn, color = '#ffffff', opacity = 0.9, seg = 8, blending = 'normal' }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    for (let i = 0; i < count; i++) {
      const [x, y, z, s] = fn(i);
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(Math.max(s, 1e-4));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined as any, undefined as any, count]} frustumCulled={false}>
      <sphereGeometry args={[1, seg, Math.max(5, seg - 2)]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} toneMapped={false}
        blending={blending === 'additive' ? THREE.AdditiveBlending : THREE.NormalBlending} />
    </instancedMesh>
  );
};
