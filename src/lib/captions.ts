/**
 * Caption cue DSL (kept human-editable):
 *   "a ship had / [no road signs]"    "/" = line break, [ ] = teal pill
 *   "[the planet itself]?"            text glued to a pill stays glued
 */
export type Seg = { text: string; pill: boolean };
export type CueLine = Seg[];
export type Cue = { from: number; to: number; lines: CueLine[]; src: string };

export const parseCue = (src: string): CueLine[] =>
  src.split(' / ').map((line) => {
    const out: Seg[] = [];
    const re = /\[([^\]]+)\]/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(line))) {
      if (m.index > last) out.push({ text: line.slice(last, m.index), pill: false });
      out.push({ text: m[1], pill: true });
      last = m.index + m[0].length;
    }
    if (last < line.length) out.push({ text: line.slice(last), pill: false });
    return out;
  });

export const buildCues = (raw: ReadonlyArray<readonly [number, string]>, fps: number, endSec: number): Cue[] =>
  raw.map(([t, src], i) => ({
    from: Math.round(t * fps),
    to: Math.round((i + 1 < raw.length ? raw[i + 1][0] : endSec) * fps),
    lines: parseCue(src),
    src,
  }));

export const plainText = (c: Cue): string => c.lines.map((l) => l.map((s) => s.text).join('')).join(' ');
export const wordCount = (cues: Cue[]): number =>
  cues.reduce((n, c) => n + plainText(c).trim().split(/\s+/).filter(Boolean).length, 0);

export const activeCue = (cues: Cue[], f: number): Cue | undefined => cues.find((c) => f >= c.from && f < c.to);
