import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Figtree';
import { CUES } from '../config/captions';
import { activeCue } from '../lib/captions';
import { C } from '../config/palette';

// Reference font looks like a wide, rounded geometric sans, ExtraBold. Figtree 800 is a stand-in.
const { fontFamily } = loadFont('normal', { weights: ['800'], subsets: ['latin'] });

/**
 * MEASURED in the reference (720x1280):
 *  - white, ~38 px, 2 lines max, centred; block spans y~61-68% (top of text ~781 px)
 *  - HARD cut between cues; each cue pops: scale ~0.94 -> 1 over ~4 frames (+ fast fade-in)
 *  - pill: solid teal rgb(36,104,100), ~7 px radius, 1 px light border, soft drop shadow
 */
export const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const cue = activeCue(CUES, frame);
  if (!cue) return null;
  const local = frame - cue.from;
  const scale = interpolate(local, [0, 4], [0.94, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const opacity = interpolate(local, [0, 2], [0, 1], { extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute', left: 0, right: 0, top: '61%',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          transform: `scale(${scale})`, transformOrigin: '50% 0%', opacity,
          fontFamily, fontWeight: 800, fontSize: 38, lineHeight: 1.18, color: '#fff', textAlign: 'center',
          textShadow: '0 2px 5px rgba(0,0,0,0.55), 0 0 14px rgba(0,0,0,0.25)',
        }}
      >
        {cue.lines.map((line, i) => (
          <div key={i} style={{ display: 'flex', whiteSpace: 'pre', marginTop: i ? 3 : 0 }}>
            {line.map((seg, j) =>
              seg.pill ? (
                <span
                  key={j}
                  style={{
                    background: C.pill, borderRadius: 7, padding: '0 9px', margin: '0 1px',
                    border: '1px solid rgba(255,255,255,0.14)', boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
                  }}
                >
                  {seg.text}
                </span>
              ) : (
                <span key={j}>{seg.text}</span>
              ),
            )}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
