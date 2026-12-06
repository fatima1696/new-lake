import { buildCues } from '../lib/captions';
import { DURATION_S, FPS } from './video';
import { RAW_CUES, SENT_END, SENT_START, N } from './script';

/**
 * Caption cues are derived from the SENTENCES in script.ts (word-share timing). Edit the wording there.
 * A cue ends when its sentence ends (+0.3 s), so captions clear during the pauses instead of hanging on.
 */
const base = buildCues(RAW_CUES, FPS, DURATION_S);
const lastOfSentence = (from: number): number => {
  for (let i = N - 1; i >= 0; i--) if (from >= Math.round(SENT_START[i] * FPS) - 1) return i;
  return 0;
};
export const CUES = base.map((c, k) => {
  const next = base[k + 1];
  const sent = lastOfSentence(c.from);
  const isLast = !next || lastOfSentence(next.from) !== sent;
  return isLast ? { ...c, to: Math.min(c.to, Math.round((SENT_END[sent] + 0.3) * FPS)) } : c;
});
