// npx tsx scripts/export-timeline.ts  ->  public/audio/timeline.json (read by make_vo.py and make_sfx.py)
import { writeFileSync, mkdirSync } from 'node:fs';
import { SENTENCES, SENT_START, SENT_END, DURATION_S, TONES, USING_MEASURED_VO } from '../src/config/script';
import { EV } from '../src/config/events';
import { FILE_DUR, LOOPS } from '../src/config/sfx';

mkdirSync(new URL('../public/audio', import.meta.url), { recursive: true });
const out = {
  duration: DURATION_S,
  usingMeasuredVo: USING_MEASURED_VO,
  sentences: SENTENCES.map((s, i) => ({ text: s.text, tone: s.tone, gap: s.gap, ...TONES[s.tone], start: SENT_START[i], end: SENT_END[i] })),
  music: { night: EV.night, erupt: EV.erupt, hush: [SENT_START[19], SENT_START[22]], dawn: EV.dawn },
  fileDur: FILE_DUR,
  loops: LOOPS,
};
writeFileSync(new URL('../public/audio/timeline.json', import.meta.url), JSON.stringify(out, null, 2));
console.log(`timeline.json: ${DURATION_S.toFixed(1)} s, ${out.sentences.length} sentences, ${USING_MEASURED_VO ? 'measured' : 'estimated'} voice timing`);
