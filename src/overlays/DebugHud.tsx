import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { TIMELINE } from '../config/stops';
import { phaseAt, poseAt, screenVelocity } from '../lib/camera';

export const DebugHud: React.FC = () => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const ph = phaseAt(TIMELINE, f);
  const p = poseAt(TIMELINE, f);
  const [vx, vy] = screenVelocity(TIMELINE, f, width, height);
  const r = (a: readonly number[]) => a.map((n) => n.toFixed(2)).join(', ');
  return (
    <div style={{ position: 'absolute', left: 8, top: 8, padding: 8, background: 'rgba(0,0,0,0.6)', color: '#9f9', font: '14px monospace', whiteSpace: 'pre' }}>
      {`f ${f}  t ${(f / fps).toFixed(2)}s\n${ph.kind} ${ph.id}  ${ph.t.toFixed(2)}\npos  ${r(p.pos)}\nlook ${r(p.look)}\nfov ${p.fov.toFixed(1)} roll ${p.roll.toFixed(1)}\nv ${vx.toFixed(0)}, ${vy.toFixed(0)} px/f`}
    </div>
  );
};
