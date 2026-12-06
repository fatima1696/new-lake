#!/usr/bin/env python3
"""Expressive narration. One edge-tts clip per sentence, each with its own rate/pitch (the `tone` in src/config/script.ts),
placed on a timeline with the per-sentence pauses (`gap`). Writes public/audio/vo.mp3 and src/config/voTimes.json so the
camera, props, captions and sound re-time to the REAL voice.

  pip install edge-tts numpy scipy   (and ffmpeg on PATH)
  python3 scripts/make_vo.py                   # needs internet (edge-tts)
  python3 scripts/make_vo.py --fake            # offline test: placeholder tone bursts, same timing logic
  VOICE=en-GB-RyanNeural python3 scripts/make_vo.py
Own recording instead? Put it at public/audio/vo.mp3 and write each sentence's start/end (s) into src/config/voTimes.json.
"""
import asyncio, json, os, subprocess, sys, tempfile
import numpy as np
from scipy.io import wavfile

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(ROOT, 'public', 'audio', 'timeline.json')))
VOICE = os.environ.get('VOICE', 'en-US-AndrewNeural')
LEAD_IN = 0.9
FAKE = '--fake' in sys.argv


def ffmpeg(*a): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *a], check=True)


def trim(x):
    """Trim leading/trailing near-silence so timing is the speech itself."""
    thr = 0.012 * np.max(np.abs(x)); idx = np.where(np.abs(x) > thr)[0]
    return x[idx[0]:idx[-1] + 1] if len(idx) else x


async def speak(i, s, tmp):
    mp3 = os.path.join(tmp, f's{i}.mp3'); wav = os.path.join(tmp, f's{i}.wav')
    if FAKE:
        dur = len(s['text'].split()) / (2.55 * 1.0) * (1 / s['rate']) if 'rate' in s else 2.0
        t = np.arange(int(dur * SR)) / SR; x = 0.2 * np.sin(2 * np.pi * (140 + 10 * (i % 5)) * t) * (0.6 + 0.4 * np.sin(2 * np.pi * 3 * t))
        return trim(x.astype(np.float32))
    import edge_tts
    await edge_tts.Communicate(s['text'], VOICE, rate=s['edgeRate'], pitch=s['edgePitch']).save(mp3)
    ffmpeg('-i', mp3, '-ar', str(SR), '-ac', '1', wav)
    sr, x = wavfile.read(wav); return trim(x.astype(np.float32) / 32768)


async def main():
    with tempfile.TemporaryDirectory() as tmp:
        clips = [await speak(i, s, tmp) for i, s in enumerate(TL['sentences'])]
    starts, ends, t = [], [], LEAD_IN
    for c, s in zip(clips, TL['sentences']):
        starts.append(round(t, 3)); ends.append(round(t + len(c) / SR, 3)); t = ends[-1] + s['gap']
    total = ends[-1] + 2.2
    track = np.zeros(int(total * SR) + SR, dtype=np.float32)
    for c, st in zip(clips, starts):
        i = int(st * SR); fade = int(0.012 * SR); c = c.copy(); c[:fade] *= np.linspace(0, 1, fade); c[-fade:] *= np.linspace(1, 0, fade)
        track[i:i + len(c)] += c
    out = os.path.join(ROOT, 'public', 'audio'); os.makedirs(out, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        raw = os.path.join(tmp, 'vo.wav'); wavfile.write(raw, SR, (np.clip(track, -1, 1) * 32767).astype(np.int16))
        # flat dynamics and a steady level: -16 LUFS (loud enough over a bed), light compression
        ffmpeg('-i', raw, '-af', 'acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,loudnorm=I=-16:TP=-1.5:LRA=5', '-ar', '44100', '-b:a', '160k', os.path.join(out, 'vo.mp3'))
    vt = {'starts': starts, 'ends': ends, '_voice': VOICE if not FAKE else 'FAKE placeholder (do not ship)'}
    json.dump(vt, open(os.path.join(ROOT, 'src', 'config', 'voTimes.json'), 'w'), indent=2)
    print(f"vo.mp3 {total:.1f} s, {len(starts)} sentences, voice {VOICE if not FAKE else 'FAKE'}; voTimes.json written")

asyncio.run(main())
