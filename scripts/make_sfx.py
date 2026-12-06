#!/usr/bin/env python3
"""Synthesises every sound effect, ambience loop and the music bed used by src/config/sfx.ts.
Needs numpy + scipy (pip install numpy scipy). Reads public/audio/timeline.json (npm run export) for the bed.
Everything is generated from physical ideas (filtered noise, damped resonances, Boyle-like bubble pitch), seeded, so
the output is identical on every run. Output: public/audio/sfx/*.wav (44.1 kHz mono 16-bit).
"""
import json, os, sys
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'audio', 'sfx')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(1986)


def T(n): return np.arange(int(n * SR)) / SR
def noise(sec): return rng.standard_normal(int(sec * SR))
def lp(x, fc, o=4): return sosfilt(butter(o, fc, 'low', fs=SR, output='sos'), x)
def hp(x, fc, o=4): return sosfilt(butter(o, fc, 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=3): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def norm(x, peak=0.8): m = np.max(np.abs(x)) or 1.0; return x / m * peak
def env_ad(n, a, d):
    t = T(n); e = np.minimum(t / max(a, 1e-4), 1.0) * np.exp(-np.maximum(t - a, 0) / max(d, 1e-4)); return e
def swell(n, up=0.4):
    t = T(n) / n; return np.where(t < up, np.sin(0.5 * np.pi * t / up) ** 2, np.cos(0.5 * np.pi * (t - up) / (1 - up)) ** 2)
def fade_edges(x, ms=8):
    k = int(SR * ms / 1000); x = x.copy(); x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k); return x


def loopify(x, xf=0.6):
    """Seamless loop: cross-fade the tail into the head."""
    k = int(xf * SR); head, tail = x[:k], x[-k:]
    w = np.linspace(0, 1, k)
    body = x[:-k].copy(); body[:k] = head * w + tail * (1 - w)
    return body


def save(name, x, peak=0.85):
    x = norm(x, peak)
    wavfile.write(os.path.join(OUT, name), SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))


def bloops(sec, rate_hz, f0, f1, dur=0.07, lo=1800, amp=1.0):
    """Underwater bubble 'bloops': a sine whose pitch rises quickly (a bubble's resonance) and decays; low-passed."""
    y = np.zeros(int(sec * SR)); n = int(rate_hz * sec)
    for _ in range(n):
        s = rng.uniform(0, sec - dur - 0.02); L = int(dur * SR); tt = np.arange(L) / SR
        f = f0 * np.exp(np.log(f1 / f0) * tt / dur) * rng.uniform(0.7, 1.4)
        ph = 2 * np.pi * np.cumsum(f) / SR
        y[int(s * SR):int(s * SR) + L] += np.sin(ph) * np.exp(-tt / (dur * 0.35)) * rng.uniform(0.3, 1.0) * amp
    return lp(y, lo)


# ---------------- ambience loops ----------------
def day_amb():
    n = 12
    wind = lp(noise(n), 450) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.17 * T(n)) ** 2)
    birds = np.zeros(int(n * SR))
    for _ in range(14):
        s = rng.uniform(0, n - 1); base = rng.uniform(2600, 4200)
        for k in range(rng.integers(2, 5)):
            L = int(rng.uniform(0.06, 0.14) * SR); tt = np.arange(L) / SR
            f = base * (1 + rng.uniform(0.15, 0.35) * tt / tt[-1]); seg = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.hanning(L)
            i = int((s + k * 0.17) * SR); birds[i:i + L] += seg[: len(birds) - i] * 0.25
    return loopify(norm(wind, 0.35) + birds)


def water_lap():
    n = 10; t = T(n)
    laps = (0.55 + 0.45 * np.sin(2 * np.pi * 0.31 * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.47 * t + 1.1))
    return loopify(bp(noise(n), 180, 900) * laps)


def crickets():
    n = 8; t = T(n); y = np.zeros_like(t)
    for fc, rate, ph in [(4300, 27, 0.0), (4800, 31, 0.4), (5300, 24, 0.9)]:
        group = (np.sin(2 * np.pi * 3.2 * (t + ph)) > 0.25).astype(float)       # chirp groups ~3 per second
        pulse = (np.sin(2 * np.pi * rate * t) > 0).astype(float)                # pulses inside a chirp
        y += np.sin(2 * np.pi * fc * t) * group * pulse * 0.4
    return loopify(lp(y, 7000) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.25 * t)))


def rumble_deep():
    n = 8; t = T(n)
    return loopify(lp(np.cumsum(noise(n)) / 400, 80) * 6 + 0.4 * np.sin(2 * np.pi * 38 * t) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.25 * t)))


def seep_bubbles(): return loopify(bloops(10, 2.2, 260, 700, 0.07, 1500, 0.9))
def bubble_stream(): return loopify(bloops(6, 16, 380, 1300, 0.05, 2600, 0.7))


def sub_hum():
    n = 8; t = T(n)  # integer cycles so it loops without a seam
    return 0.6 * np.sin(2 * np.pi * 48 * t) + 0.35 * np.sin(2 * np.pi * 96.5 * t) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.5 * t)) + 0.1 * lp(noise(n), 140)


def fizz_roar():
    n = 6; crack = np.clip(lp(noise(n), 90) * 4, 0, None) ** 1.5
    return loopify(hp(noise(n), 2200) * (0.35 + 0.65 * crack / (np.max(crack) or 1)) + 0.3 * lp(noise(n), 160))


def gas_flow():
    n = 10; t = T(n)  # low, heavy, rolling: no whoosh, no high end
    body = lp(noise(n), 260) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.2 * t)) + 0.35 * bp(noise(n), 300, 900) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.5 * t + 2))
    return loopify(body)


def ghost_air():
    n = 8; t = T(n)
    return loopify(bp(noise(n), 3000, 6500) * (0.4 + 0.6 * np.sin(2 * np.pi * 0.3 * t) ** 2) * 0.5 + 0.1 * np.sin(2 * np.pi * 1760 * t) * np.sin(2 * np.pi * 0.2 * t) ** 2)


def drone_low():
    n = 10; t = T(n)  # one low tone and its fifth, no melody
    return (0.6 * np.sin(2 * np.pi * 55 * t) + 0.35 * np.sin(2 * np.pi * 82.5 * t) + 0.2 * np.sin(2 * np.pi * 110.5 * t)) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.1 * t))


def water_gush():
    n = 8; flutter = 0.65 + 0.35 * lp(noise(n), 14) / 0.6
    return loopify(bp(noise(n), 500, 4500) * np.clip(flutter, 0.2, 1.2))


def gas_hiss():
    n = 6; return loopify(hp(noise(n), 4500) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.33 * T(n))))


# ---------------- one-shots ----------------
def bird_call():
    y = np.zeros(int(1.2 * SR))
    for k, s in enumerate([0.05, 0.3, 0.62]):
        L = int(0.12 * SR); tt = np.arange(L) / SR; f = 3200 + 1000 * tt / tt[-1] * (1 + 0.2 * k)
        y[int(s * SR):int(s * SR) + L] += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.hanning(L)
    return y * 0.4


def wave_lap(): n = 1.8; return bp(noise(n), 250, 1200) * swell(n, 0.35)
def drip(): n = 0.5; t = T(n); return np.sin(2 * np.pi * np.cumsum(1400 * np.exp(-t * 3.5)) / SR) * np.exp(-t / 0.07)


def pressure_creak():
    n = 3.0; t = T(n); f = 52 - 8 * t / n + 3 * np.sin(2 * np.pi * 5 * t)
    saw = ((np.cumsum(f) / SR) % 1.0) * 2 - 1
    return lp(saw, 420) * (0.5 + 0.5 * np.sin(2 * np.pi * 7 * t) ** 2) * swell(n, 0.3) + 0.25 * bp(noise(n), 120, 400) * swell(n, 0.5)


def glass_tap():
    n = 0.6; t = T(n); return (np.sin(2 * np.pi * 1900 * t) + 0.6 * np.sin(2 * np.pi * 3100 * t)) * np.exp(-t / 0.12) + 0.5 * hp(noise(n), 3000) * np.exp(-t / 0.01)


def tick_soft(): n = 0.2; t = T(n); return np.sin(2 * np.pi * 1200 * t) * np.exp(-t / 0.03) * 0.7


def night_swell():
    n = 3.5; t = T(n); return sum(a * np.sin(2 * np.pi * f * t) for f, a in [(110, 0.5), (164.8, 0.35), (220, 0.25), (261.6, 0.12)]) * swell(n, 0.5)


def rock_slide():
    n = 2.4; y = np.zeros(int(n * SR))
    for _ in range(70):  # rocks tumbling: more and louder impacts toward the middle
        s = rng.beta(2.2, 2.6) * (n - 0.3); L = int(rng.uniform(0.04, 0.15) * SR); tt = np.arange(L) / SR
        y[int(s * SR):int(s * SR) + L] += lp(rng.standard_normal(L), rng.uniform(250, 900)) * np.exp(-tt / 0.04) * rng.uniform(0.3, 1.0)
    return y * 1.0 + 0.3 * hp(lp(noise(n), 3000), 400) * swell(n, 0.45)


def splash_big():
    n = 1.8; t = T(n)
    return bp(noise(n), 300, 3200) * env_ad(n, 0.01, 0.3) + 0.9 * np.sin(2 * np.pi * 62 * t) * np.exp(-t / 0.25) + 0.5 * bloops(n, 9, 300, 900, 0.06, 2000) * np.exp(-t / 0.7)


def cold_gust(): n = 2.4; return bp(noise(n), 400, 1600) * swell(n, 0.45) * 0.8


def gas_surge():
    n = 3.2; t = T(n); k = t / n
    low = lp(noise(n), 200) * (0.2 + 0.8 * k ** 2)
    mid = bp(noise(n), 300, 1500) * k ** 3 * 0.6
    hi = hp(noise(n), 2500) * np.clip((k - 0.55) / 0.45, 0, 1) ** 2 * 0.5
    return (low + mid + hi + 0.7 * np.sin(2 * np.pi * 45 * t) * k) * np.where(t < 2.0, 1.0, np.exp(-(t - 2.0) / 0.5))


def bottle_shake():
    n = 1.8; t = T(n); gate = (lp(noise(n), 22) > 0.2).astype(float); gate = lp(gate, 60)
    return (bp(noise(n), 900, 4200) * np.clip(gate, 0, 1) * 0.8 + 0.4 * lp(noise(n), 320) * (0.5 + 0.5 * np.sin(2 * np.pi * 5 * t))) * swell(n, 0.2)


def bottle_pop():
    n = 1.3; t = T(n)
    thump = np.sin(2 * np.pi * np.cumsum(220 * np.exp(-t * 18)) / SR) * np.exp(-t / 0.06)
    click = hp(noise(n), 1800) * np.exp(-t / 0.008)
    fizz = hp(noise(n), 3500) * np.exp(-t / 0.55) * 0.5
    return thump + 0.6 * click + fizz


def sink_sigh():
    n = 2.4; a = lp(noise(n), 700); b = lp(noise(n), 160); k = np.clip(T(n) / n * 1.3, 0, 1)
    return (a * (1 - k) + b * k) * swell(n, 0.3)


def light_off():
    n = 0.5; t = T(n); return 0.7 * np.sin(2 * np.pi * 140 * t) * np.exp(-t / 0.06) + 0.25 * hp(noise(n), 2000) * np.exp(-t / 0.008)


def dawn_swell():
    n = 4.5; t = T(n); pad = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(130.8, 0.5), (164.8, 0.4), (196, 0.35), (261.6, 0.2), (392, 0.1)])
    sparkle = sum(np.sin(2 * np.pi * f * t) * np.exp(-((t - s) % 1.5) / 0.4) * (t > s) * 0.07 for f, s in [(1046.5, 1.2), (1318.5, 1.9), (1568, 2.6)])
    return pad * swell(n, 0.55) + sparkle * swell(n, 0.7)


def pipe_clunk():
    n = 1.2; t = T(n)
    return sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, a, d in [(420, 0.6, 0.5), (1030, 0.35, 0.3), (1780, 0.2, 0.2), (3050, 0.1, 0.1)]) + 0.8 * np.sin(2 * np.pi * 70 * t) * np.exp(-t / 0.08)


def puff_soft(): n = 1.6; return bp(noise(n), 800, 2500) * env_ad(n, 0.08, 0.45) * 0.7


# ---------------- music bed (restrained, follows the story) ----------------
def music_bed(tl):
    D = tl['duration']; t = T(D); m = tl['music']
    def ramp(points):  # [(time, gain)] -> smooth gain curve
        xs, ys = zip(*points); return np.interp(t, xs, ys)
    night0, night1 = m['night']; hush0, hush1 = m['hush']; dawn0, dawn1 = m['dawn']; er = m['erupt']
    calm = ramp([(0, 0), (3, 1), (night0, 1), (night1, 0.35), (dawn0, 0), (D, 0)])
    dark = ramp([(0, 0), (night0, 0), (night1, 0.8), (er, 1.0), (hush0 - 1, 0.5), (hush0 + 1.5, 0.06), (hush1, 0.0), (D, 0)])
    bright = ramp([(0, 0), (dawn0, 0), (dawn1, 1.0), (D - 6, 0.8), (D, 0)])
    master = ramp([(0, 0), (2, 1), (D - 3, 1), (D, 0)])
    def pad(freqs, g):
        y = np.zeros_like(t)
        for i, f in enumerate(freqs):
            vib = 1 + 0.002 * np.sin(2 * np.pi * (0.11 + 0.03 * i) * t + i)
            y += np.sin(2 * np.pi * np.cumsum(f * vib) / SR) * (1.0 / (1 + 0.4 * i))
        return y * g
    y = pad([110, 164.8, 261.6, 329.6], calm) * 0.10                       # A minor, open and quiet
    y += pad([55, 116.5, 164.8, 233.1], dark) * 0.12                       # darker: low A with a minor second, no melody
    y += pad([130.8, 196, 261.6, 329.6, 523.3], bright) * 0.10             # dawn: C major, wider
    return y * master


def main():
    tl_path = os.path.join(ROOT, 'public', 'audio', 'timeline.json')
    tl = json.load(open(tl_path)) if os.path.exists(tl_path) else None
    loops = dict(zip(['day-amb', 'water-lap', 'crickets', 'rumble-deep', 'seep-bubbles', 'sub-hum', 'bubble-stream', 'fizz-roar', 'gas-flow', 'ghost-air', 'drone-low', 'water-gush', 'gas-hiss'],
                     [day_amb, water_lap, crickets, rumble_deep, seep_bubbles, sub_hum, bubble_stream, fizz_roar, gas_flow, ghost_air, drone_low, water_gush, gas_hiss]))
    shots = {'bird-call': bird_call, 'wave-lap': wave_lap, 'pressure-creak': pressure_creak, 'glass-tap': glass_tap, 'tick-soft': tick_soft, 'night-swell': night_swell,
             'rock-slide': rock_slide, 'splash-big': splash_big, 'cold-gust': cold_gust, 'drip': drip, 'gas-surge': gas_surge, 'bottle-shake': bottle_shake,
             'bottle-pop': bottle_pop, 'sink-sigh': sink_sigh, 'light-off': light_off, 'dawn-swell': dawn_swell, 'pipe-clunk': pipe_clunk, 'puff-soft': puff_soft}
    low = {'rumble-deep': 0.45, 'sub-hum': 0.4, 'drone-low': 0.4, 'gas-flow': 0.6}  # low-frequency sounds feel louder than their peak
    for k, f in loops.items(): save(f'{k}.wav', f(), low.get(k, 0.7))
    for k, f in shots.items(): save(f'{k}.wav', fade_edges(f()), 0.85)
    if tl: save('music-bed.wav', music_bed(tl), 0.6)
    else: print('no timeline.json: run `npm run export` first for the music bed'); return 1
    bad = 0
    for k, want in tl['fileDur'].items():
        sr, x = wavfile.read(os.path.join(OUT, k)); got = len(x) / sr
        if abs(got - want) > 0.05: bad += 1; print(f'LENGTH MISMATCH {k}: file {got:.2f}s, config {want}s')
    print(f'wrote {len(loops)} loops, {len(shots)} one-shots and the music bed to {OUT}' + (' (length mismatches!)' if bad else ''))
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
