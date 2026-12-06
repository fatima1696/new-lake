import React from 'react';
import { AbsoluteFill } from 'remotion';

/** Gentle grade + soft vignette + cheap tilt-shift bands. Static, so deterministic. */
export const Grade: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill>
    <AbsoluteFill style={{ filter: 'saturate(1.05) contrast(1.04)' }}>{children}</AbsoluteFill>
    {(['top', 'bottom'] as const).map((side) => (
      <div
        key={side}
        style={{
          position: 'absolute', left: 0, right: 0, [side]: 0, height: '18%',
          backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)',
          maskImage: `linear-gradient(to ${side === 'top' ? 'bottom' : 'top'}, black, transparent)`,
          WebkitMaskImage: `linear-gradient(to ${side === 'top' ? 'bottom' : 'top'}, black, transparent)`,
        }}
      />
    ))}
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(5,8,20,0.32) 100%)' }} />
  </AbsoluteFill>
);
