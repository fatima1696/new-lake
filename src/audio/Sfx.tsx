import React from 'react';
import { Audio, Sequence, staticFile, useVideoConfig } from 'remotion';
import { SFX, FILE_DUR } from '../config/sfx';
import { HAS_SFX, HAS_VO } from '../config/audio';

/** Master gains by layer. The voice is 1.0; everything else sits 6-20 dB under it. */
const GAIN = { music: 0.3, amb: 0.45, fx: 0.55 } as const;

export const Sfx: React.FC = () => {
  const { fps, durationInFrames } = useVideoConfig();
  return (
    <>
      {HAS_VO ? <Audio src={staticFile('audio/vo.mp3')} volume={1} /> : null}
      {HAS_SFX
        ? SFX.map((c, i) => {
            const from = Math.max(0, Math.round(c.t * fps));
            const rate = c.rate ?? 1;
            const secs = c.loopUntil ? Math.min(c.loopUntil, durationInFrames / fps) - c.t : (FILE_DUR[c.file] ?? 1) / rate + 0.1;
            const dur = Math.max(1, Math.round(secs * fps));
            const fi = Math.max(1, Math.round((c.fadeIn ?? 0) * fps));
            const fo = Math.max(1, Math.round((c.fadeOut ?? 0) * fps));
            const g = c.vol * GAIN[c.layer];
            const vol = (f: number): number => g * (c.fadeIn ? Math.min(1, f / fi) : 1) * (c.fadeOut ? Math.min(1, (dur - f) / fo) : 1);
            return (
              <Sequence key={i} from={from} durationInFrames={dur} layout="none">
                <Audio src={staticFile(`audio/sfx/${c.file}`)} volume={vol} playbackRate={rate} loop={Boolean(c.loopUntil)} />
              </Sequence>
            );
          })
        : null}
    </>
  );
};
