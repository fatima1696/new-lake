import voTimes from './voTimes.json';

/**
 * THE TIMELINE. Every other config file is written as T(n, offset) = frame at sentence n + offset seconds.
 *
 * Each sentence carries:
 *   text   the narration (also what make_vo.py speaks)
 *   cues   caption cues in the DSL ("/" line break, [..] teal pill). Cue starts are spread over the sentence by word count.
 *   tone   delivery (see TONES): drives speaking rate/pitch in make_vo.py AND the estimated duration here
 *   gap    silence after the sentence (s). Longer where the idea needs to land.
 */
export type ToneName = 'curious' | 'calm' | 'grave' | 'build' | 'hushed' | 'urgent' | 'playful' | 'hopeful' | 'settle';

/** rate: speech speed multiplier (1 = base 2.55 words/s). edge: edge-tts rate/pitch strings. */
export const TONES: Record<ToneName, { rate: number; edgeRate: string; edgePitch: string; note: string }> = {
  curious: { rate: 1.0, edgeRate: '+0%', edgePitch: '+1Hz', note: 'light, explanatory' },
  calm: { rate: 0.94, edgeRate: '-6%', edgePitch: '+0Hz', note: 'steady, unhurried' },
  grave: { rate: 0.82, edgeRate: '-16%', edgePitch: '-4Hz', note: 'low, slow: the human cost' },
  build: { rate: 1.06, edgeRate: '+5%', edgePitch: '+2Hz', note: 'tension rising' },
  hushed: { rate: 0.84, edgeRate: '-14%', edgePitch: '-3Hz', note: 'quiet, almost a whisper: the invisible danger' },
  urgent: { rate: 1.12, edgeRate: '+10%', edgePitch: '+3Hz', note: 'the event itself' },
  playful: { rate: 1.04, edgeRate: '+4%', edgePitch: '+2Hz', note: 'the familiar soda-bottle comparison' },
  hopeful: { rate: 0.96, edgeRate: '-4%', edgePitch: '+3Hz', note: 'relief, solutions' },
  settle: { rate: 0.8, edgeRate: '-18%', edgePitch: '-2Hz', note: 'closing, falling pitch' },
};

export type Sentence = { text: string; cues: string[]; tone: ToneName; gap: number };

export const SENTENCES: Sentence[] = [
  /* 0 */ { text: 'In 1986, about 1,700 people died near a quiet lake in Cameroon.', cues: ['In 1986, about / [1,700 people] died', 'near a quiet lake / [in Cameroon]'], tone: 'grave', gap: 1.0 },
  /* 1 */ { text: 'It was not a flood.', cues: ['It was / [not a flood]'], tone: 'calm', gap: 0.9 },
  /* 2 */ { text: 'Lake Nyos sits inside an old volcanic crater.', cues: ['Lake Nyos sits / inside an old', '[volcanic crater]'], tone: 'curious', gap: 0.6 },
  /* 3 */ { text: 'Deep below it, volcanic rock slowly leaks carbon dioxide.', cues: ['Deep below it, / volcanic rock slowly', 'leaks [carbon dioxide]'], tone: 'curious', gap: 0.5 },
  /* 4 */ { text: 'The gas dissolves into the bottom water, like fizz in a sealed bottle.', cues: ['The gas [dissolves] / into the bottom water,', 'like fizz in / [a sealed bottle]'], tone: 'playful', gap: 0.6 },
  /* 5 */ { text: 'The deep water is under heavy pressure, so it holds a lot of gas.', cues: ['The deep water is / under [heavy pressure],', 'so it holds / [a lot of gas]'], tone: 'curious', gap: 0.5 },
  /* 6 */ { text: 'Year after year, the amount builds up.', cues: ['Year after year, / the amount [builds up]'], tone: 'build', gap: 0.7 },
  /* 7 */ { text: 'The surface looks calm and clear.', cues: ['The surface looks / [calm and clear]'], tone: 'calm', gap: 0.7 },
  /* 8 */ { text: 'But the bottom layer is full of dissolved gas.', cues: ['But the bottom layer / is full of', '[dissolved gas]'], tone: 'build', gap: 0.9 },
  /* 9 */ { text: 'One night in August, something disturbed the water.', cues: ['One [night in August],', 'something / [disturbed the water]'], tone: 'hushed', gap: 0.8 },
  /* 10 */ { text: 'A landslide, or a sudden temperature change, may have done it.', cues: ['A [landslide], or a', 'sudden [temperature change],', 'may have done it.'], tone: 'curious', gap: 0.6 },
  /* 11 */ { text: 'Gas-rich water rose from the bottom.', cues: ['[Gas-rich water] / rose from the bottom.'], tone: 'build', gap: 0.4 },
  /* 12 */ { text: 'As it rose, the pressure dropped.', cues: ['As it rose, / the [pressure dropped].'], tone: 'build', gap: 0.4 },
  /* 13 */ { text: 'The gas came out of the water all at once.', cues: ['The gas came out / of the water', '[all at once]'], tone: 'urgent', gap: 0.7 },
  /* 14 */ { text: 'Like opening a shaken soda bottle.', cues: ['Like opening / [a shaken soda bottle]'], tone: 'playful', gap: 1.0 },
  /* 15 */ { text: 'A huge cloud of carbon dioxide spilled over the crater rim.', cues: ['A huge cloud of / [carbon dioxide]', 'spilled over / the [crater rim]'], tone: 'grave', gap: 0.7 },
  /* 16 */ { text: 'Carbon dioxide is heavier than air.', cues: ['Carbon dioxide is / [heavier than air]'], tone: 'curious', gap: 0.6 },
  /* 17 */ { text: 'So the cloud did not rise. It flowed downhill, along the valleys.', cues: ['So the cloud / [did not rise.]', 'It flowed [downhill], / along the valleys.'], tone: 'calm', gap: 0.6 },
  /* 18 */ { text: 'It reached villages up to 25 kilometers away.', cues: ['It reached villages', 'up to [25 kilometers] away.'], tone: 'grave', gap: 1.0 },
  /* 19 */ { text: "You can't see or smell carbon dioxide.", cues: ["You can't [see]", 'or [smell] carbon dioxide.'], tone: 'hushed', gap: 1.0 },
  /* 20 */ { text: 'People breathing it lost oxygen without any warning.', cues: ['People breathing it / lost [oxygen]', 'without any [warning].'], tone: 'grave', gap: 1.1 },
  /* 21 */ { text: 'Thousands of animals died too.', cues: ['[Thousands] of animals / died too.'], tone: 'grave', gap: 1.5 },
  /* 22 */ { text: 'Later, scientists found a way to prevent it.', cues: ['Later, scientists found', '[a way to prevent it].'], tone: 'hopeful', gap: 0.7 },
  /* 23 */ { text: 'They placed a long pipe in the lake, reaching down to the gas-rich layer.', cues: ['They placed / [a long pipe] in the lake,', 'reaching down to / the [gas-rich layer].'], tone: 'hopeful', gap: 0.6 },
  /* 24 */ { text: 'Water rises through the pipe on its own, and the gas escapes slowly.', cues: ['Water rises through / the pipe [on its own],', 'and the gas / [escapes slowly].'], tone: 'hopeful', gap: 0.8 },
  /* 25 */ { text: 'The lake is still there.', cues: ['The lake / [is still there].'], tone: 'calm', gap: 0.9 },
  /* 26 */ { text: 'It just releases its gas slowly now.', cues: ['It just releases', 'its gas [slowly] now.'], tone: 'settle', gap: 0.0 },
];

export const N = SENTENCES.length;
export const BASE_WPS = 2.55; // words per second at rate 1
const words = (s: string): number => s.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
const LEAD_IN = 0.9; // quiet before the first word
export const TAIL = 2.2; // quiet after the last word (the loop breathes)

/** Estimated speech duration of one sentence (s) at the nominal pace. */
export const estSeconds = (i: number): number => words(SENTENCES[i].text) / (BASE_WPS * TONES[SENTENCES[i].tone].rate) + 0.12;
/** Test hook: NYOS_VO_SCALE=0.7 pretends the real voice is 30% faster (npm run validate runs 0.7, 1 and 1.3). */
const SCALE = Number((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NYOS_VO_SCALE ?? 1) || 1;
export const speechSeconds = (i: number): number => estSeconds(i) * SCALE;

const measured = voTimes.starts.length === N && voTimes.ends.length === N;
export const USING_MEASURED_VO = measured;

const starts: number[] = [];
const ends: number[] = [];
{
  let t = LEAD_IN;
  for (let i = 0; i < N; i++) {
    const s = measured ? voTimes.starts[i] : t;
    const e = measured ? voTimes.ends[i] : s + speechSeconds(i);
    starts.push(s);
    ends.push(e);
    t = e + SENTENCES[i].gap;
  }
}
export const SENT_START: readonly number[] = starts;
export const SENT_END: readonly number[] = ends;
export const DURATION_S = Math.round((ends[N - 1] + TAIL) * 30) / 30;

/**
 * Real voices are never exactly as long as the estimate, so offsets inside a sentence are SCALED by how much longer or
 * shorter that sentence actually is (clamped 0.4-2). A "+3.0 s" written for the estimate still lands on the same word.
 */
const K: number[] = SENTENCES.map((_, i) => Math.min(2, Math.max(0.4, (ends[i] - starts[i]) / estSeconds(i))));
/** seconds at sentence n + offset (offset in estimated-speech seconds) */
export const S = (n: number, off = 0): number => SENT_START[n] + off * K[n];
/** frame at sentence n + offset seconds */
export const T = (n: number, off = 0): number => Math.round(S(n, off) * 30);

/** Caption cues, spread over each sentence by word share. */
export const RAW_CUES: Array<readonly [number, string]> = (() => {
  const out: Array<readonly [number, string]> = [];
  SENTENCES.forEach((s, i) => {
    const w = s.cues.map((c) => words(c.replace(/[[\]/]/g, ' ')));
    const total = w.reduce((a, b) => a + b, 0) || 1;
    let used = 0;
    s.cues.forEach((c, k) => {
      out.push([SENT_START[i] + ((SENT_END[i] - SENT_START[i]) * used) / total, c]);
      used += w[k];
    });
  });
  return out;
})();
