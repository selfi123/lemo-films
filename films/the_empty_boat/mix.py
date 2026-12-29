"""Sound for "The Empty Boat." (42.5 s): narration + lake foley + a 96 bpm D-major score
that turns grumpy in the middle and forgives everyone by the end.

- Score: D major, 96 bpm (beat 0.625 s, half-bar 1.25 s, bar 2.5 s = 17 bars).
  0-9.1 calm nylon arpeggio + harp/glock · 9.15 BONK, one beat of silence · 10-15 staccato
  trombone + woodblock (the rage) · 15-18.4 simmering, push · 18.4-20 near-silence (the boat turns)
  · 20-25 sparse wonder (it is empty) · 25-28.7 gentle return · 29-35.6 kalimba groove over the three
  everyday empty boats · 36.2-42.5 warm full return, final D chord at 41.25 ringing out.
- Narration: voice/l01..l15.wav at the cue starts, compressed, ~16 dB (RMS) above the ducked score.
Run:  LIB=~/lemo-opuscar ~/lemo-opuscar/.venv/bin/python mix.py
"""
import os, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly

LIB = os.environ.get('LIB') or os.path.expanduser('~/lemo-opuscar')
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, click, whoosh, thump, ding, brown

HERE = os.path.dirname(os.path.abspath(__file__))
FULL = 42.5
N = int(round(FULL * SR))
tt = np.arange(N) / SR
rng = np.random.default_rng(11)

# ------------------------------------------------------------------ narration
VOICE = [
    ('l01', 0.40), ('l02', 4.30), ('l03', 8.10), ('l04', 10.10), ('l05', 11.85),
    ('l06', 14.75), ('l07', 17.05), ('l08', 19.55), ('l09', 21.75), ('l10', 24.55),
    ('l11', 29.65), ('l12', 31.70), ('l13', 33.70), ('l14', 36.50), ('l15', 39.20),
]
voice = np.zeros((N, 2)); speak = np.zeros(N)
for vid, st in VOICE:
    x, sr = sf.read(os.path.join(HERE, 'voice', vid + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    x = resample_poly(x, SR, sr)
    x = hp(x, 80)
    x = compress(x / (np.abs(x).max() + 1e-9) * 0.6, thr=0.18, ratio=3.0)
    s = int(round(st * SR))
    a, b = max(0, s), min(N, s + len(x))
    voice[a:b] += np.stack([x[a - s:b - s]] * 2, 1)
    speak[max(0, s - int(0.12 * SR)):min(N, s + len(x) + int(0.22 * SR))] = 1
k = int(0.12 * SR); speak = np.convolve(speak, np.ones(k) / k, 'same')

# ------------------------------------------------------------------ foley (hand-made)
fol = np.zeros((N, 2))
def fadd(x, t, gain=1.0, pan=0.0):
    add(fol, x, t, gain, pan)

def scribble(t0, t1, lo=700, hi=4200, rate=9.0, lvl=0.05, seed=1, pan=0.0):
    """marker on paper: band-limited noise gated by an irregular hand rhythm"""
    if t1 <= t0 or t0 >= FULL: return
    t1 = min(t1, FULL)
    r = np.random.default_rng(seed)
    n = int((t1 - t0) * SR); m = int(t0 * SR)
    x = bp(r.standard_normal(n), lo, hi, 2)
    ph = np.cumsum(rate * (1 + 2.2 * lp(r.standard_normal(n), 2.5, 1)) / SR) * 2 * np.pi
    g = (0.5 + 0.5 * np.abs(np.sin(ph))) ** 1.6
    env = np.minimum(1, np.linspace(0, 1, n) / 0.04) * np.minimum(1, np.linspace(1, 0, n) / 0.05)
    a = np.arange(m, m + n); ok = (a < N)
    seg = (x * g * env * lvl)[:ok.sum()]
    fol[m:m + len(seg), 0] += seg * (1 - pan * 0.5)
    fol[m:m + len(seg), 1] += seg * (1 + pan * 0.5)

def zipmark(t, d=0.32, lvl=0.10, pan=-0.3, seed=5):
    r = np.random.default_rng(seed); n = int(d * SR); u = np.linspace(0, 1, n)
    x = r.standard_normal(n); out = np.zeros(n)
    for seg in range(3):
        a, b = int(n * seg / 3), int(n * (seg + 1) / 3)
        out[a:b] = bp(x[a:b], 1300 + seg * 500, 4200 + seg * 400, 2)
    env = np.sin(np.pi * u) ** 0.7
    fadd(out * env * lvl / 3.0, t, 1.0, pan)

def splash(t, d=0.16, lo=500, hi=2600, lvl=0.05, pan=0.0, seed=1):
    """a small handful of water"""
    r = np.random.default_rng(seed); n = int(d * SR); u = np.linspace(0, 1, n)
    x = bp(r.standard_normal(n), lo, hi, 2) * (u ** 0.35) * np.exp(-5.5 * u) * lvl
    fadd(x, t, 1.0, pan)

def amb(t0, t1, lvl=0.024, seed=3, rate=0.23):
    """lake water: low-passed noise breathing slowly, panned wide"""
    if t1 <= t0: return
    n = int((t1 - t0) * SR); m = int(t0 * SR)
    r = np.random.default_rng(seed)
    env = np.minimum(1, np.arange(n) / (0.8 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.8 * SR))
    for ch in (0, 1):
        x = bp(r.standard_normal(n), 160, 900, 2)
        br = 0.55 + 0.45 * np.sin(2 * np.pi * (rate * np.arange(n) / SR + 0.35 * ch + 0.2 * np.sin(np.arange(n) / SR * 0.7)))
        seg = x * br * env * lvl
        cnt = max(0, min(n, N - m))
        fol[m:m + cnt, ch] += seg[:cnt]

def swirl(t0, d=0.95, lvl=0.09, seed=7):
    """a wooden boat spinning on water"""
    r = np.random.default_rng(seed); n = int(d * SR); u = np.linspace(0, 1, n)
    x = bp(r.standard_normal(n), 260, 1500, 2)
    mod = 0.55 + 0.45 * np.abs(np.sin(np.pi * (3.5 * u + 0.5 * u * u)))
    env = np.sin(np.pi * u) ** 1.3
    seg = x * mod * env * lvl
    fadd(seg, t0, 1.0, 0.15)
    fadd(np.roll(seg, 37) * 0.8, t0 + 0.012, 1.0, -0.2)

def glide(t0, d=1.2, f0=900, f1=300, lvl=0.05, pan=0.0):
    """a soft downward whoosh (the red cloud leaving)"""
    r = np.random.default_rng(13); n = int(d * SR); u = np.linspace(0, 1, n)
    x = r.standard_normal(n)
    lo = bp(x, 260, 700, 2); hi = bp(x, 700, 2200, 2)
    env = np.sin(np.pi * u) ** 1.2 * (1 - 0.55 * u)
    seg = (lo * (1 - u) + hi * u) * env * lvl
    fadd(seg, t0, 1.0, pan)

# lake
amb(0.0, 28.72, 0.026, 3, 0.23)
amb(36.1, FULL, 0.020, 4, 0.19)
# oar strokes: one every 1/0.52 s, skipping the long pause between bump and calm return
for i in range(16):
    t = i / 0.52
    if 9.2 < t < 25.7 or t > 28.5: continue
    fadd(whoosh(0.26, 1.0), t - 0.04, 0.042, -0.2 + 0.1 * (i % 2))
    splash(t + 0.02, 0.15, 420, 2200, 0.042, -0.12 + 0.12 * (i % 2), 20 + i)
# header lettering
scribble(0.22, 1.42, 900, 4400, 10.0, 0.042, 1, -0.15)
scribble(1.08, 1.42, 700, 3200, 7, 0.050, 2, -0.25)
scribble(1.42, 1.95, 700, 2800, 7.5, 0.032, 3, -0.2)
# camera whooshes
for t, d, p in [(4.4, 0.7, 0.1), (9.2, 0.5, 0.15), (14.4, 0.6, -0.15), (18.6, 0.5, 0.2),
                (20.0, 0.7, 0.25), (24.4, 0.9, 0.0), (27.2, 0.6, -0.1)]:
    fadd(whoosh(d, 1.0), t, 0.060, p)

# the bump (9.15)
fadd(thump(1.0, 58), 9.15, 0.34, 0.12)
fadd(thump(0.5, 150), 9.155, 0.18, 0.15)
fadd(click(pitch=0.55, v=1.0), 9.15, 0.14, 0.12)
fadd(whoosh(0.35, 0.9), 9.12, 0.11, 0.1)
# BONK! pops, splash
fadd(click(pitch=1.45, v=1.0), 9.20, 0.09, 0.25)
splash(9.22, 0.22, 500, 3200, 0.055, 0.2, 31)
# the red scribble cloud boils up
scribble(9.55, 10.30, 800, 3600, 15.0, 0.050, 4, 0.05)
# HEY! bubble
fadd(click(pitch=1.25, v=1.0), 10.12, 0.11, 0.15)
fadd(whoosh(0.2, 1.1), 10.10, 0.06, 0.15)
# rage flares again with the push
scribble(17.35, 18.05, 800, 3800, 15.0, 0.046, 5, 0.05)
fadd(whoosh(0.5, 1.0), 17.90, 0.10, -0.1)
fadd(thump(0.8, 64), 17.98, 0.16, 0.05)
fadd(whoosh(0.45, 1.0), 18.36, 0.10, 0.2)
swirl(18.42, 0.95, 0.10, 7)
splash(18.50, 0.3, 350, 2000, 0.055, 0.25, 33)
# the reveal: one clear bell once the empty benches show
fadd(ding(0.5), 19.78, 0.075, 0.22)
for i, f in enumerate([1760, 2637, 3520]):
    n = int(0.5 * SR); t = np.arange(n) / SR
    fadd(np.sin(2 * np.pi * f * t) * np.exp(-t / 0.11) * 0.3, 19.80 + i * 0.06, 0.06, 0.2 + 0.08 * i)
# the anger drains away
glide(20.3, 4.0, 900, 280, 0.032, -0.1)
glide(24.25, 1.1, 800, 260, 0.045, 0.05)

# wipe 1: lake -> cards
fadd(whoosh(0.5, 1.0), 28.68, 0.115, 0.0)
fadd(thump(0.9, 66), 29.08, 0.14, 0.0)
# cards pop in + little events
for t, p in [(29.12, -0.1), (31.14, 0.0), (33.16, 0.1)]:
    fadd(click(pitch=1.3, v=1.0), t, 0.10, p)
    fadd(thump(0.6, 100), t, 0.075, p)
    fadd(whoosh(0.22, 1.1), t - 0.02, 0.045, p)
scribble(29.10, 29.42, 900, 4200, 10, 0.038, 61, -0.2)
scribble(31.12, 31.44, 900, 4200, 10, 0.038, 62, 0.0)
scribble(33.14, 33.46, 900, 4200, 10, 0.038, 63, 0.0)
# BEEP BEEP! on card 1 (car slides in, then two short horn taps)
fadd(whoosh(0.55, 1.0), 29.28, 0.055, 0.3)
for t, p in [(29.60, 0.30), (29.755, 0.30)]:
    n = int(0.15 * SR); u = np.linspace(0, 1, n)
    tone = (np.sin(2 * np.pi * 392 * np.arange(n) / SR) + 0.5 * np.sin(2 * np.pi * 494 * np.arange(n) / SR)) * np.sin(np.pi * u) ** 0.5
    fadd(lp(tone, 1400, 2), t, 0.075, p)
# the cold "k."
fadd(click(pitch=1.55, v=1.0), 31.78, 0.10, 0.12)
for i, f in enumerate([2637, 3520]):
    n = int(0.35 * SR); t = np.arange(n) / SR
    fadd(np.sin(2 * np.pi * f * t) * np.exp(-t / 0.07) * 0.3, 32.10 + i * 0.07, 0.05, 0.35)
# queue clock: three slow ticks
for t in (33.55, 34.15, 34.75):
    fadd(click(pitch=0.9, v=0.7), t, 0.04, -0.3)
# three paper boats bob in
for i, t in enumerate([34.38, 34.48, 34.58]):
    fadd(click(pitch=1.15 + 0.1 * i, v=0.8), t, 0.06, -0.3 + 0.3 * i)
scribble(34.50, 35.02, 800, 3600, 8.5, 0.034, 64, 0.0)

# wipe 2: cards -> end card
fadd(whoosh(0.5, 1.0), 35.66, 0.115, 0.0)
fadd(thump(0.9, 62), 36.08, 0.15, 0.0)
# end-card lettering + the highlight block
scribble(36.12, 36.74, 900, 4200, 10, 0.036, 71, -0.2)
scribble(36.70, 37.00, 700, 3200, 7, 0.046, 72, -0.25)
scribble(36.44, 37.52, 800, 3800, 8.5, 0.032, 73, 0.0)
scribble(37.52, 38.36, 800, 3800, 8.5, 0.032, 74, 0.0)
scribble(39.22, 40.22, 800, 3800, 8.5, 0.032, 75, 0.0)
zipmark(40.02, 0.42, 0.13, 0.2, 76)
scribble(41.38, 41.82, 800, 3600, 8, 0.030, 77, 0.0)

# soft paper room
room = lp(rng.standard_normal(N), 380, 2) * 0.0028
fol[:, 0] += room; fol[:, 1] += np.roll(room, 991)

# ------------------------------------------------------------------ score (96 bpm, D major)
BEAT = 0.625; E8 = BEAT / 2; SLOT = 1.25
CH = {
    'D': ([50, 57, 62, 66, 69], 38), 'G': ([55, 59, 62, 67, 71], 43), 'A': ([57, 61, 64, 69, 73], 45),
    'Bm': ([47, 54, 59, 62, 66], 35), 'Em': ([52, 55, 59, 64, 67], 40), 'Am': ([57, 60, 64, 69, 72], 45),
}
CHART = ['D', 'D', 'G', 'D', 'G', 'D', 'A', 'D',
         'Em', 'Em', 'Am', 'Bm',
         'Em', 'Am', 'Em', 'D',
         'G', 'D', 'Bm', 'G',
         'D', 'G', 'A', 'D',
         'G', 'D', 'A', 'G',
         'A', 'D', 'Bm', 'G', 'A', 'D']
ev = []
def g(t, p, dur=0.34, v=0.40, pan=-0.12, gain=0.62, inst='guitar_nylon'):
    ev.append((t, inst, p, dur, v, pan, gain))
def bass(t, p, dur=1.0, v=0.58):
    ev.append((t, 'jazz_bass', p, dur, v, -0.04, 0.95))

def cat(si, t0):
    if t0 >= 36.25: return 'end' if si == 33 else 'final'
    if t0 >= 28.75: return 'cards'
    if t0 >= 25.0: return 'return'
    if t0 >= 20.0: return 'wonder'
    if t0 >= 18.75: return 'rest'
    if t0 >= 17.5: return 'push'
    if t0 >= 15.0: return 'simmer'
    if t0 >= 10.0: return 'anger'
    if t0 >= 8.75: return 'break'
    return 'calm'

pat = [0, 1, 2, 3, 2, 1, 2, 4]
for si, name in enumerate(CHART):
    t0 = si * SLOT; vo, root = CH[name]; c = cat(si, t0)
    # --- guitar arpeggio (8ths)
    ks = range(8)
    if c == 'break': ks = (0, 1)
    elif c in ('anger', 'push', 'rest', 'end'): ks = ()
    elif c == 'simmer': ks = (0, 4)
    elif c == 'wonder': ks = (0, 2, 4, 6)
    for k in ks:
        t = t0 + k * E8
        if t >= FULL - 0.9: continue
        idx = pat[k]
        v = 0.32 + 0.10 * (k % 2 == 0) + 0.05 * (k == 0)
        if c == 'simmer': v = 0.27
        if c == 'wonder': v = 0.29 + 0.04 * (k == 0)
        if c == 'cards': v = 0.38 + 0.10 * (k % 2 == 0) + 0.04 * (k == 0)
        if c == 'final': v = 0.36 + 0.10 * (k % 2 == 0) + 0.04 * (k == 0)
        if c == 'calm': v = 0.31 + 0.09 * (k % 2 == 0) + 0.05 * (k == 0)
        g(t + (0.005 if k % 2 else 0), vo[min(idx, 4)] + (12 if (k == 4 and c in ('cards', 'final', 'return')) else 0), 0.32, min(0.62, v), -0.24 + 0.07 * (k % 3), 0.60)
    # --- bass
    if c == 'calm':
        bass(t0, root, 1.0, 0.54); bass(t0 + 4 * E8, root + 7 if root < 44 else root - 5, 0.6, 0.46)
    elif c == 'break':
        bass(t0, root, 0.46, 0.56)
    elif c == 'anger':
        for k in (0, 2, 4, 6):
            bass(t0 + k * E8, root if k in (0, 2) else (root + 7 if root + 7 < 52 else root + 7), 0.30, 0.64 if k in (0, 4) else 0.54)
    elif c == 'simmer':
        bass(t0, root, 1.1, 0.50)
    elif c == 'push':
        bass(t0, root, 0.32, 0.64); bass(t0 + 2 * E8, root + 7, 0.32, 0.58); bass(t0 + 3 * E8, root + 12, 0.3, 0.52)
    elif c == 'wonder':
        bass(t0, root, 1.15, 0.48)
    elif c in ('return', 'final'):
        bass(t0, root, 1.0, 0.58); bass(t0 + 4 * E8, root + 7 if root + 7 < 52 else root + 7, 0.55, 0.50)
    elif c == 'cards':
        bass(t0, root, 0.5, 0.62); bass(t0 + 4 * E8, root + 7, 0.5, 0.54); bass(t0 + 7 * E8, root + 12 if root + 12 < 55 else root, 0.25, 0.44)
    elif c == 'end':
        bass(t0, root, 1.3, 0.72)
    # --- shaker
    if c in ('calm',):
        for k in (0, 2, 4, 6): ev.append((t0 + k * E8, 'shaker', None, 0.16, 0.17 + 0.05 * (k % 4 == 2), 0.3, 0.5))
    elif c in ('wonder',):
        for k in (2, 6): ev.append((t0 + k * E8, 'shaker', None, 0.16, 0.17, 0.3, 0.5))
    elif c in ('anger', 'push', 'return', 'cards', 'final'):
        for k in range(8):
            t = t0 + k * E8
            if t >= FULL - 0.7: continue
            v = {'anger': 0.34 + 0.14 * (k % 2), 'push': 0.34 + 0.12 * (k % 2), 'return': 0.23 + 0.10 * (k % 2),
                 'cards': 0.34 + 0.13 * (k % 2), 'final': 0.27 + 0.12 * (k % 2)}[c]
            ev.append((t, 'shaker', None, 0.16, v, 0.3, 0.5))
    # --- woodblock / claves / tambourine
    if c in ('anger', 'push'):
        ks2 = range(8) if c == 'anger' else (0, 2, 4, 5, 6)
        for k in ks2:
            t = t0 + k * E8
            if c == 'push' and t > 18.42: continue
            ev.append((t, 'woodblock', None, 0.12, 0.42 if k % 4 == 0 else (0.30 if k % 2 == 0 else 0.22), 0.18, 0.52))
        if c == 'anger':
            for k in (1, 3, 5, 7):
                ev.append((t0 + k * E8, 'claves', None, 0.12, 0.24, -0.32, 0.42))
            for k in (2, 6):
                ev.append((t0 + k * E8, 'tambourine', None, 0.16, 0.32, 0.36, 0.46))
    elif c == 'cards':
        for k in (2, 6):
            ev.append((t0 + k * E8, 'woodblock', None, 0.12, 0.34, 0.2, 0.5))
    # --- harp rolls
    if c in ('calm', 'return', 'final'):
        for j, p in enumerate(vo):
            ev.append((t0 + j * 0.055, 'harp', p + 12, 1.5, 0.28 if c == 'calm' else 0.32, 0.26 - 0.04 * j, 0.44))
    elif c == 'wonder':
        for j, p in enumerate(vo):
            ev.append((t0 + j * 0.085, 'harp', p + 12, 1.8, 0.30, 0.26 - 0.04 * j, 0.46))
    elif c == 'end':
        for j, p in enumerate([50, 57, 62, 66, 69, 74]):
            ev.append((t0 + j * 0.06, 'harp', p + 12, 2.4, 0.42, 0.26 - 0.04 * j, 0.5))

# --- trombone: the grumpy voice
for si in (8, 9, 10, 11):
    t0 = si * SLOT; root = CH[CHART[si]][0][0]
    for k in range(8):
        if k % 2 == 0: ev.append((t0 + k * E8, 'trombone_stac', root, 0.24, 0.54 if k in (0, 4) else 0.46, -0.1, 0.62))
        else: ev.append((t0 + k * E8, 'trombone_stac', root + 7, 0.20, 0.40, -0.1, 0.55))
# simmer: two low sighs; then the push: four short "huh!" notes
ev += [(15.06, 'trombone_stac', 52, 0.70, 0.34, -0.08, 0.6), (16.34, 'trombone_stac', 57, 0.34, 0.36, -0.08, 0.6),
       (16.66, 'trombone_stac', 52, 0.52, 0.32, -0.08, 0.6)]
for k, p in enumerate([52, 59, 52, 64]):
    ev.append((17.5 + k * E8, 'trombone_stac', p, 0.24, 0.52, -0.06, 0.62))

# --- glockenspiel + kalimba melodies
D6, A5, Fs5, B5, E5, D5, G5, Cs6, B4 = 86, 81, 78, 83, 76, 74, 79, 85, 71
for t, p, v in [(0.30, D6, 0.30), (0.94, A5, 0.24), (1.56, Fs5, 0.22), (2.50, B5, 0.26), (3.12, D6, 0.24), (3.75, A5, 0.22),
                (5.00, B5, 0.24), (5.62, A5, 0.22), (6.25, Fs5, 0.22), (7.50, E5, 0.24), (8.12, A5, 0.22),
                (15.62, E5, 0.16), (16.90, A5, 0.14),
                (19.45, D6, 0.26), (19.72, A5, 0.20),
                (20.62, B5, 0.22), (21.25, D6, 0.24), (21.87, A5, 0.20), (22.50, Fs5, 0.20), (23.12, B5, 0.22), (23.75, A5, 0.20), (24.37, Fs5, 0.18), (24.69, E5, 0.18),
                (25.00, D6, 0.26), (25.62, Fs5, 0.20), (26.25, A5, 0.22), (26.87, B5, 0.22), (27.50, A5, 0.22), (28.12, Fs5, 0.20), (28.44, E5, 0.20),
                (30.0, B5, 0.22), (32.5, E5, 0.24), (35.0, E5, 0.24),
                (36.25, D6, 0.34), (36.56, A5, 0.26), (36.87, Fs5, 0.26), (37.18, A5, 0.26), (37.50, D6, 0.30), (37.81, B5, 0.26), (38.12, Fs5, 0.24), (38.44, A5, 0.24),
                (38.75, B5, 0.26), (39.06, D6, 0.28), (39.37, G5, 0.24), (39.69, B5, 0.24), (40.00, A5, 0.26), (40.31, E5, 0.24), (40.62, A5, 0.24), (40.94, B5, 0.26),
                (41.25, D6, 0.40), (41.56, A5, 0.32), (41.87, Fs5, 0.28)]:
    ev.append((t, 'glockenspiel', p, 1.3, v, 0.22, 0.55))

for t, p, v in [(29.22, D5, 0.34), (29.36, Fs5, 0.32), (29.50, A5, 0.34), (29.66, D6, 0.38), (30.32, D6, 0.28), (30.64, G5, 0.26),
                (31.22, Fs5, 0.34), (31.36, A5, 0.32), (31.50, D6, 0.36), (31.66, A5, 0.30), (32.00, Fs5, 0.28), (32.84, A5, 0.28), (33.14, B5, 0.26),
                (33.24, G5, 0.34), (33.38, B5, 0.32), (33.52, D6, 0.36), (33.68, B5, 0.30), (34.02, G5, 0.28), (34.38, D6, 0.30), (35.34, A5, 0.28), (35.64, B5, 0.26)]:
    ev.append((t, 'kalimba', p, 0.9, v, 0.18, 0.62))

# --- strums: opening, section landings, the last chord
def strum(t, chord, v=0.44, span=0.024):
    vo = CH[chord][0]
    seq = vo + [vo[-1] + 12, vo[-1] + 19]
    for j, p in enumerate(seq):
        ev.append((t + j * span, 'guitar_nylon', p, 1.9, v * (0.9 + 0.1 * (j == len(seq) - 1)), -0.26 + 0.07 * j, 0.66))
for t, ch, v in [(0.02, 'D', 0.42), (10.0, 'Em', 0.44), (20.0, 'G', 0.40), (25.0, 'D', 0.42), (28.80, 'D', 0.46),
                 (36.25, 'D', 0.46), (41.25, 'D', 0.56)]:
    strum(t, ch, v)

S.seed(11)
music = S.render(ev, dur=FULL + 2.5, master=False)
music = S.room(music, size=0.32, mix=0.17)
music = music[:N] if len(music) >= N else np.vstack([music, np.zeros((N - len(music), 2))])
music *= np.clip((FULL + 0.35 - tt) / 1.05, 0, 1)[:, None] ** 1.2      # the last chord rings, then goes

# ------------------------------------------------------------------ mix
mid = np.stack([bp(music[:, c], 300, 4000, 2) for c in (0, 1)], 1)
music = music - mid * (0.55 * speak)[:, None]
music *= (1 - 0.45 * speak)[:, None]
rms = lambda x, m: np.sqrt(np.mean(x[m] ** 2) + 1e-12)
on = speak > 0.5
vg = 10 ** (16 / 20) * rms(music.mean(1), on) / rms(voice.mean(1), voice.mean(1) != 0)
voice *= vg
mix = voice + music + fol * (1 - 0.35 * speak)[:, None]

mix = np.stack([compress(mix[:, 0], thr=0.35, ratio=2.2), compress(mix[:, 1], thr=0.35, ratio=2.2)], 1)
mix = np.stack([limit(mix[:, 0]), limit(mix[:, 1])], 1)
fade = np.clip((N - np.arange(N)) / (0.6 * SR), 0, 1)
mix *= fade[:, None]
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
print('mix', mix.shape, 'peak', round(float(np.abs(mix).max()), 3),
      '| voice vs music (speaking) dB', round(db(voice.mean(1)[on]) - db(music.mean(1)[on]), 1),
      '| voice vs music (gaps) dB', round(db(voice.mean(1)[on]) - db(music.mean(1)[speak < 0.01]), 1))
