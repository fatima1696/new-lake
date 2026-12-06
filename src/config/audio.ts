/**
 * Audio switches. Rendering with a missing file fails, so:
 *   npm run audio        generates public/audio/sfx/*.wav + music-bed.wav and (online) vo.mp3 + voTimes.json
 *   HAS_SFX / HAS_VO     flip to false to render picture only
 */
export const HAS_SFX = true;
export const HAS_VO = true;
