import { S, DURATION_S } from './script';

export type Callout = {
  from: number; to: number;
  kind: 'chip' | 'strike' | 'title' | 'ruler' | 'legend' | 'gauge';
  text: string; sub?: string; gauge?: 'gas' | 'pressure' | 'oxygen';
};

/** On-screen labels (seconds). Large, short, one idea each. Gauges are filled from config/events.ts. */
export const CALLOUTS: Callout[] = [
  { from: 0.3, to: S(0, 5.6), kind: 'title', text: '1986', sub: 'LAKE NYOS · CAMEROON' },
  { from: S(1, 0.0), to: S(2, -0.4), kind: 'strike', text: 'FLOOD' },
  { from: S(2, 0.1), to: S(3, -0.3), kind: 'chip', text: 'OLD VOLCANIC CRATER' },
  { from: S(3, 0.2), to: S(22, 0.0), kind: 'legend', text: 'CO₂ = carbon dioxide' },
  { from: S(3, 0.4), to: S(4, 2.3), kind: 'chip', text: 'GAS LEAKS UP FROM ROCK' },
  { from: S(4, 2.4), to: S(5, -0.3), kind: 'chip', text: 'SEALED BOTTLE ≈ DEEP LAKE' },
  { from: S(5, 0.2), to: S(6, 0.0), kind: 'chip', text: 'HEAVY PRESSURE' },
  { from: S(6, 0.0), to: S(9, -0.4), kind: 'gauge', text: 'DISSOLVED CO₂', gauge: 'gas' },
  { from: S(7, 0.3), to: S(7, 2.4), kind: 'chip', text: 'CALM · CLEAR' },
  { from: S(9, 0.0), to: S(10, -0.3), kind: 'chip', text: 'AUGUST · NIGHT' },
  { from: S(10, 0.2), to: S(10, 2.3), kind: 'chip', text: 'LANDSLIDE?' },
  { from: S(10, 2.3), to: S(11, 0.0), kind: 'chip', text: 'SUDDEN COOLING?' },
  { from: S(11, 0.1), to: S(12, 0.0), kind: 'chip', text: 'GAS-RICH WATER RISES' },
  { from: S(12, 0.0), to: S(13, 1.9), kind: 'gauge', text: 'PRESSURE', gauge: 'pressure' },
  { from: S(13, 2.0), to: S(14, 0.0), kind: 'chip', text: 'ALL AT ONCE' },
  { from: S(14, 0.0), to: S(15, 0.3), kind: 'chip', text: 'SHAKEN SODA BOTTLE' },
  { from: S(15, 0.3), to: S(16, 0.0), kind: 'chip', text: 'CO₂ CLOUD' },
  { from: S(16, 0.1), to: S(17, -0.2), kind: 'chip', text: 'HEAVIER THAN AIR' },
  { from: S(17, 0.3), to: S(18, 0.0), kind: 'chip', text: 'FLOWS DOWNHILL' },
  { from: S(18, 0.0), to: S(19, 0.2), kind: 'ruler', text: '25 km' },
  { from: S(19, 0.0), to: S(20, -0.2), kind: 'chip', text: 'INVISIBLE · NO SMELL' },
  { from: S(20, 0.0), to: S(21, 0.0), kind: 'gauge', text: 'OXYGEN IN THE AIR', gauge: 'oxygen' },
  { from: S(21, 0.0), to: S(22, -0.4), kind: 'chip', text: 'ANIMALS TOO' },
  { from: S(22, 0.4), to: S(23, -0.2), kind: 'chip', text: 'DEGASSING' },
  { from: S(23, 0.3), to: S(24, -0.2), kind: 'chip', text: 'LONG PIPE TO THE BOTTOM' },
  { from: S(24, 0.2), to: S(25, -0.2), kind: 'chip', text: 'WATER RISES ON ITS OWN' },
  { from: S(25, 0.0), to: S(26, -0.2), kind: 'chip', text: 'STILL THERE' },
  { from: S(26, 0.0), to: DURATION_S - 0.8, kind: 'chip', text: 'SLOW RELEASE' },
];
