# Lake Nyos: a calm diorama explainer (Remotion + Three.js)

9:16 short, ~2 min. One miniature world: a cut-away crater lake (glass front), a valley that runs 25 km (13.5 units) to three
villages, a soda bottle for the analogy, and the degassing pipe. One slow camera. Captions with teal pills, short on-screen
labels, gauges, expressive narration and physically-motivated sound.

```
npm install
npm run validate     # camera calm rules, captions, sound plan, particle physics, FRAMING of every sentence's subject (pure Node, no GPU)
npm run framing      # only the framing audit: where each sentence's subject lands in the 9:16 frame
npm run audio        # narration (edge-tts, needs internet) -> re-times everything; then sound effects + music bed
npm run audio:sfx    # sound effects and music only (offline; needs python3, numpy, scipy)
npm run dev          # Remotion Studio (set SHOW_DEBUG in src/Video.tsx while tuning poses)
npm run still:cpu    # smoke-test headless WebGL (software); use `still` on a real GPU
npm run render:test  # 5 s test render; npm run render:cpu for the full video
```
GitHub: Actions > "Render Lake Nyos" > Run workflow (a 150-frame test range by default; clear it for the full video).

## How it hangs together
- `src/config/script.ts` is the timeline: sentences, tone, pauses, caption cues. Everything else is `T(sentence, offset)`.
- `config/events.ts` windows drive BOTH the props and `config/sfx.ts`, so sound follows picture.
- `voTimes.json` (written by `make_vo.py`, or by hand from your own recording) replaces the estimates; the whole film re-times.
- Camera (`config/stops.ts`): flights >= 1.5 s, inOutSine, no roll/fov kick/whip blur; peak screen speed <= 45 px/frame
  (the old whip style peaks at 90-250). Long slides inside holds carry the motion. `validate` enforces it.

## Science notes (what the picture claims, and the simplifications)
- CO2 is always violet; legend in the corner. Bubbles GROW as they rise (Boyle's law, radius ~ p^-1/3: x2.7 from deep to surface).
- Deep water holds more gas because pressure is higher (arrows lengthen with depth).
- "All at once": bubbles nucleate faster and faster (accelerating births) once the gas-rich water rises: a chain reaction.
- The cloud hugs the ground (heavier than air), follows the valley, and turns nearly invisible at "can't see or smell".
- Scale: the valley is compressed (1 unit ~ 1.8 km). Village lights go out and the animals lie down gently: no people are drawn.
- Trigger: the script says a landslide OR a sudden temperature change "may have" done it: both are shown, labelled with "?".
- The pipe is drawn schematically (real systems use a raft, a pipe of ~200 m and a self-sustaining fountain).

## Honest limits
Not rendered here: the 3D was syntax-checked, type-checked against stubs, and its pure physics tested, but never drawn.
Expect a Studio pass for light levels, camera poses (use SHOW_DEBUG) and terrain colours. Narration needs internet (edge-tts);
the offline `--fake` mode only tests timing. Sounds are synthesised (generic textures), not recordings: swap any file in
`public/audio/sfx/` with the same name and length for something better.
