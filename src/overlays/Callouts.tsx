import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Figtree';
import { CALLOUTS, Callout } from '../config/callouts';
import { EV, densityAt } from '../config/events';
import { C } from '../config/palette';
import { sstep } from '../lib/math';

const { fontFamily } = loadFont('normal', { weights: ['800'], subsets: ['latin'] });
const FADE = 0.35;

const gaugeValue = (g: Callout['gauge'], t: number): number => {
  if (g === 'gas') return Math.min(1, 0.04 + densityAt(t));
  if (g === 'pressure') return 1 - 0.85 * sstep(EV.pressDrop[0], EV.pressDrop[1], t);
  return 1 - 0.78 * sstep(EV.oxygen[0], EV.oxygen[1], t);
};
const gaugeColor = (g: Callout['gauge']): string => (g === 'oxygen' ? '#7dd3fc' : g === 'pressure' ? '#ffd166' : C.co2);

const Item: React.FC<{ c: Callout; t: number }> = ({ c, t }) => {
  const a = Math.min(sstep(c.from, c.from + FADE, t), 1 - sstep(c.to - FADE, c.to, t));
  if (a <= 0.001) return null;
  const base: React.CSSProperties = { position: 'absolute', opacity: a, transform: `translateY(${(1 - a) * 8}px)`, fontFamily, fontWeight: 800, color: '#fff' };
  const panel: React.CSSProperties = { background: 'rgba(10,18,32,0.58)', borderLeft: `6px solid ${C.pill}`, borderRadius: 12, padding: '8px 18px', boxShadow: '0 4px 14px rgba(0,0,0,0.3)' };
  switch (c.kind) {
    case 'title':
      return (
        <div style={{ ...base, left: 36, top: 96, textShadow: '0 3px 10px rgba(0,0,0,0.5)' }}>
          <div style={{ fontSize: 120, lineHeight: 1, letterSpacing: 2 }}>{c.text}</div>
          <div style={{ ...panel, fontSize: 26, letterSpacing: 3, marginTop: 8, display: 'inline-block' }}>{c.sub}</div>
        </div>
      );
    case 'strike': {
      const w = sstep(c.from + 0.2, c.from + 0.9, t) * 100;
      return (
        <div style={{ ...base, left: 0, right: 0, top: 150, textAlign: 'center' }}>
          <span style={{ ...panel, fontSize: 56, letterSpacing: 4, position: 'relative', display: 'inline-block' }}>
            {c.text}
            <span style={{ position: 'absolute', left: 10, top: '52%', height: 7, width: `calc(${w}% - 20px)`, background: '#ef4444', borderRadius: 4 }} />
          </span>
        </div>
      );
    }
    case 'legend':
      return (
        <div style={{ ...base, left: 24, top: 36, fontSize: 22, display: 'flex', alignItems: 'center', gap: 10, ...panel, borderLeft: 'none' }}>
          <span style={{ width: 16, height: 16, borderRadius: 8, background: C.co2, display: 'inline-block' }} />{c.text}
        </div>
      );
    case 'ruler': {
      const w = sstep(c.from, c.from + 3.0, t);
      return (
        <div style={{ ...base, left: 60, right: 60, top: 120, textAlign: 'center', textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>
          <div style={{ fontSize: 76, lineHeight: 1 }}>{c.text}</div>
          <div style={{ height: 8, marginTop: 8, borderRadius: 4, background: '#fde68a', width: `${w * 100}%`, boxShadow: '0 0 12px rgba(253,230,138,0.6)' }} />
        </div>
      );
    }
    case 'gauge': {
      const v = gaugeValue(c.gauge, t);
      return (
        <div style={{ ...base, right: 30, top: 150, width: 120, textAlign: 'center' }}>
          <div style={{ width: 34, height: 360, margin: '0 auto', borderRadius: 17, background: 'rgba(10,18,32,0.6)', border: '3px solid rgba(255,255,255,0.6)', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${v * 100}%`, background: gaugeColor(c.gauge) }} />
          </div>
          <div style={{ fontSize: 20, marginTop: 8, letterSpacing: 1, textShadow: '0 2px 6px rgba(0,0,0,0.6)' }}>{c.text}</div>
        </div>
      );
    }
    default:
      return <div style={{ ...base, ...panel, left: 0, right: 0, margin: '0 auto', width: 'fit-content', maxWidth: 640, top: 110, fontSize: 34, letterSpacing: 2, textAlign: 'center' }}>{c.text}</div>;
  }
};

/** Short labels, legend and gauges. Frame-driven fades only (no CSS transitions). */
export const Callouts: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {CALLOUTS.map((c, i) => <Item key={i} c={c} t={t} />)}
    </AbsoluteFill>
  );
};
