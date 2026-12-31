"""Sound for "Follow the Bouncing Ball!" (44.0 s): narration + a 150 bpm
music-hall two-step (C major, key change up to D major when karaoke switches on)
+ gentle boings, wipes, theater hush, TV static and karaoke chimes.

- Ball hops land on every 0.4 s beat of the 150 bpm score (BEAT = 0.4 s in the film).
- 26 bars of 1.6 s = 41.6 s, final D chord rings out to 44.0 s.
- Bar 18 starts at 28.8 s: the TV cut-over to karaoke, music lifts to D major
  (trumpet takes the riff, clarinet plays off-beat "pah" stabs, tuba joins the bass).
- Narration: voice/l01..l11.wav at the cue starts, compressed, ~16 dB (RMS) above the ducked score.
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
FULL = 44.0
N = int(round(FULL * SR))
tt = np.arange(N) / SR
rng = np.random.default_rng(11)

# ------------------------------------------------------------------ narration
VOICE = [
    ('l01', 0.40), ('l02', 5.78), ('l03', 8.15), ('l04', 10.85), ('l05', 12.42), ('l06', 17.30),
    ('l07', 20.92), ('l08', 25.08), ('l09', 31.40), ('l10', 36.95), ('l11', 40.60),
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

def boing(t, pitch=1.0, lvl=0.07, pan=0.0, d=0.12):
    """the rubber ball: a tiny pitch-swept sine plop"""
    if t < 0 or t >= FULL: return
    n = int(d * SR); u = np.arange(n) / SR
    f0 = 330 * pitch; f1 = 196 * pitch
    f = f0 * (f1 / f0) ** (u / d)
    ph = 2 * np.pi * np.cumsum(f) / SR
    env = np.minimum(1, u / 0.006) * np.exp(-u / (0.34 * d))
    x = (np.sin(ph) + 0.35 * np.sin(2 * ph + 0.4)) * env * lvl
    fadd(x, t, 1.0, pan)
    fadd(click(pitch=0.8 + 0.3 * pitch, v=0.8), t, lvl * 0.5, pan)

def hops(t0, n, step, pitch=1.0, lvl=0.06, pan0=-0.25, pan1=0.25, bend=0.02):
    for i in range(n):
        u = i / max(1, n - 1)
        boing(t0 + i * step, pitch * (1 + bend * np.sin(i * 1.7)), lvl * (0.85 + 0.3 * (i % 2)), pan0 + (pan1 - pan0) * u)

def static(t, d=0.14, lvl=0.05, seed=1):
    r = np.random.default_rng(seed); n = int(d * SR); u = np.linspace(0, 1, n)
    x = bp(r.standard_normal(n), 1400, 5200, 2) * (0.6 + 0.4 * r.random(n)) * np.sin(np.pi * u) ** 0.6 * lvl
    fadd(x, t, 1.0, 0.05)

def hush(t0, t1, lvl=0.014, seed=3, lo=240, hi=1800, rate=1.6):
    """audience hush: filtered noise swelling slowly, plus little breathy bumps"""
    if t1 <= t0 or t0 >= FULL: return
    t1 = min(t1, FULL)
    n = int((t1 - t0) * SR); m = int(t0 * SR)
    r = np.random.default_rng(seed)
    env = np.minimum(1, np.arange(n) / (0.7 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.7 * SR))
    for ch in (0, 1):
        x = bp(r.standard_normal(n), lo, hi, 2)
        br = 0.45 + 0.55 * np.abs(np.sin(np.pi * rate * (np.arange(n) / SR) + 0.7 * ch + 0.3 * np.sin(np.arange(n) / SR * 0.9 + ch)))
        br = lp(br, 2.0, 1)
        seg = x * br * env * lvl
        cnt = max(0, min(n, N - m))
        fol[m:m + cnt, ch] += seg[:cnt]

def chime(t, notes=(84, 88, 91), span=0.055, lvl=0.06, pan=0.1, decay=0.16):
    for i, p in enumerate(notes):
        n = int(0.9 * SR); u = np.arange(n) / SR; f = 440.0 * 2 ** ((p - 69) / 12)
        x = (np.sin(2 * np.pi * f * u) + 0.3 * np.sin(2 * np.pi * 2.02 * f * u)) * np.exp(-u / decay) * np.minimum(1, u / 0.004) * lvl
        fadd(x, t + i * span, 1.0, pan - 0.12 * i)

# --- title card: lettering, ribbon, ball dropping + four hops, footlights, notes
scribble(0.95, 1.95, 900, 4400, 10.0, 0.040, 1, -0.15)
scribble(4.25, 4.62, 700, 3200, 7, 0.048, 2, -0.25)
for i, t in enumerate([4.36, 4.42, 4.48, 4.54, 4.60, 4.66]): fadd(click(pitch=1.05 + 0.07 * i, v=0.7), t, 0.055, -0.2 + 0.08 * i)
hops(2.30, 4, 0.60, 0.98, 0.070, -0.25, 0.25)
for t in (2.30, 2.90, 3.50, 4.10): chime(t, (96,), lvl=0.022, decay=0.07, pan=0.2)
chime(4.60, (72, 76, 79, 84), span=0.05, lvl=0.035, decay=0.22, pan=0.0)

# --- slide: header, word hops, notes
scribble(5.74, 6.35, 900, 4200, 10, 0.036, 3, -0.2)
scribble(6.55, 7.05, 700, 3000, 8, 0.034, 4, 0.1)
hops(5.92, 13, 0.40, 1.06, 0.056, -0.3, 0.3)
for i, t in enumerate([6.65, 7.05, 7.45, 7.85]): fadd(click(pitch=1.2 + 0.08 * i, v=0.6), t, 0.045, 0.25 * (-1) ** i)

# --- 1926: flash, mic, film strip ball hops, audience hush, sing-along
static(12.36, 0.16, 0.045, 41)
chime(12.50, (79, 84, 88), span=0.06, lvl=0.045, decay=0.2, pan=-0.1)
scribble(12.62, 13.0, 900, 4200, 10, 0.034, 5, 0.2)
scribble(13.02, 13.45, 700, 3200, 7, 0.036, 6, 0.25)
hops(13.05, 5, 0.80, 0.92, 0.060, 0.15, 0.35)
hush(12.5, 23.9, 0.016, 3, 240, 1500, 1.4)
static(17.06, 0.12, 0.035, 42)
chime(17.10, (76, 81, 84), span=0.05, lvl=0.040, decay=0.18, pan=0.0)
hops(17.55, 13, 0.40, 1.04, 0.058, -0.3, 0.3)
hush(18.0, 23.6, 0.022, 4, 500, 2400, 3.2)          # the whole theater joins in

# --- television / karaoke
static(23.96, 0.2, 0.060, 43)
static(24.08, 0.1, 0.030, 44)
for t in (26.6, 27.8): fadd(click(pitch=0.9, v=0.7), t, 0.045, 0.3)   # sofa / room creaks
hops(24.15, 13, 0.40, 1.08, 0.054, -0.25, 0.25)
static(28.80, 0.2, 0.070, 45)
fadd(click(pitch=1.3, v=1.0), 28.84, 0.11, 0.1)
fadd(thump(0.7, 96), 28.84, 0.10, 0.0)
chime(28.95, (78, 81, 86, 90), span=0.055, lvl=0.060, decay=0.22, pan=0.1)
hops(29.72, 11, 0.40, 1.12, 0.058, -0.25, 0.25)
for i in range(4): fadd(click(pitch=1.35, v=0.6), 31.0 + i * 0.4, 0.035, 0.3 * (-1) ** i)   # karaoke percussion ticks
chime(34.36, (86, 90, 93), span=0.05, lvl=0.070, decay=0.24, pan=0.0)
fadd(click(pitch=1.15, v=0.9), 34.36, 0.08, 0.0)
fadd(whoosh(0.3, 1.0), 34.40, 0.05, 0.1)

# --- end card
scribble(36.84, 37.25, 900, 4200, 10, 0.034, 7, -0.15)
scribble(37.86, 38.65, 700, 3200, 8, 0.030, 8, 0.0)
for i in range(4):
    t = 36.96 + i * 0.11
    fadd(click(pitch=1.1 + 0.08 * i, v=0.7), t, 0.055, -0.3 + 0.2 * i)
    chime(t, (88 + 2 * i,), lvl=0.020, decay=0.08, pan=-0.3 + 0.2 * i)
scribble(38.0, 38.4, 800, 3800, 9, 0.028, 9, 0.1)
hops(38.42, 4, 0.40, 1.0, 0.062, -0.3, 0.3)
scribble(40.22, 40.95, 700, 3200, 8, 0.030, 10, 0.0)
hops(40.62, 7, 0.39, 1.0, 0.064, -0.3, 0.25)
# the dot pops: a soft low thump + bright chime
fadd(thump(0.9, 70), 42.86, 0.20, 0.15)
fadd(click(pitch=1.4, v=1.0), 42.86, 0.10, 0.15)
chime(42.88, (86, 90, 93, 98), span=0.05, lvl=0.075, decay=0.30, pan=0.15)
chime(43.30, (98,), lvl=0.030, decay=0.33, pan=0.2)

# --- wipes between sheets
for i, (wa, wb) in enumerate([(5.22, 5.62), (11.95, 12.35), (23.55, 23.95), (36.25, 36.65)]):
    fadd(whoosh(0.5, 1.0), wa - 0.06, 0.105, 0.0)
    fadd(thump(0.8, 64), wb - 0.02, 0.11, 0.0)

# soft room tone / paper
room = lp(rng.standard_normal(N), 380, 2) * 0.0026
fol[:, 0] += room; fol[:, 1] += np.roll(room, 991)

# ------------------------------------------------------------------ score (150 bpm, C major -> D major at bar 18)
BEAT = 0.4; BAR = 1.6; E8 = 0.2
CH = {
    'C': (36, [60, 64, 67, 72]), 'F': (41, [57, 60, 65, 69]), 'G': (43, [59, 62, 67, 71]),
    'A7': (45, [57, 61, 64, 67]), 'Dm': (38, [57, 62, 65, 69]),
    'D': (38, [62, 66, 69, 74]), 'G2': (43, [59, 62, 67, 71]), 'A72': (45, [57, 61, 64, 67]),
}
CHART = ['C', 'C', 'F', 'C', 'G', 'G', 'C', 'C', 'F', 'F', 'C', 'C', 'A7', 'A7', 'Dm', 'G',
         'A7', 'A7', 'D', 'D', 'G2', 'G2', 'D', 'A72', 'D', 'D']
assert len(CHART) * BAR == 41.6
ev = []
RIFF_C = [76, 0, 76, 74, 72, 0, 67, 0,  69, 72, 74, 76, 79, 0, 76, 0,
          76, 0, 76, 74, 72, 0, 67, 0,  69, 72, 74, 67, 72, 0, 0, 0]

def part(si):
    t0 = si * BAR
    if si >= 18: return 'kara' if si < 24 else 'final'
    if t0 >= 12.35 and t0 < 19.2: return 'sound'
    if t0 >= 6.4 and t0 < 12.8: return 'slide'
    if t0 < 6.4: return 'title'
    return 'theater'

for si, name in enumerate(CHART):
    t0 = si * BAR; root, chord = CH[name]; p = part(si)
    # ---- stride piano: LH single bass note on 1 & 3, RH chord on 2 & 4
    lh = 'piano' if p == 'kara' else 'honky_tonk'
    for b in (0, 2):
        ev.append((t0 + b * BEAT, lh, root + 12, 0.30, 0.56, -0.20, 0.58))
        for j, q in enumerate(chord):
            ev.append((t0 + (b + 1) * BEAT + j * 0.011, lh, q, 0.26, 0.46 - 0.02 * j, 0.20, 0.50))
    # a little pickup at the end of every second bar
    if si % 2 == 1 and p in ('slide', 'theater', 'title'):
        for j, q in enumerate([0.5, 0.5]):
            ev.append((t0 + 3 * BEAT + (j + 1) * 0.1, lh, chord[j] + 12, 0.10, 0.30, 0.24, 0.46))
    # ---- bass: two-feel oom-pah (jazz bass; tuba joins for karaoke)
    ev.append((t0, 'jazz_bass', root, 0.42, 0.62, -0.04, 0.82))
    ev.append((t0 + 2 * BEAT, 'jazz_bass', root + 7, 0.42, 0.56, -0.04, 0.82))
    if p == 'kara':
        ev.append((t0, 'tuba', root + 12, 0.34, 0.46, 0.06, 0.52))
        ev.append((t0 + 2 * BEAT, 'tuba', root + 19, 0.34, 0.42, 0.06, 0.52))
    # ---- ukulele off-beat strums (the "pah" of the two-step)
    for k in (1, 3):
        for j, q in enumerate(chord):
            ev.append((t0 + k * BEAT + j * 0.012, 'ukulele', q + 12, 0.22, 0.34 + 0.04 * (j == 0), 0.32 - 0.04 * j, 0.50))
    # ---- percussion
    for b in range(4):
        tb = t0 + b * BEAT
        if tb >= FULL - 0.5: continue
        ev.append((tb, 'woodblock', None, 0.1, 0.30 if b % 2 == 0 else 0.22, 0.18, 0.42))
        for half in (0,):
            ev.append((tb + E8, 'shaker', None, 0.14, 0.18 + 0.05 * (b % 2 == 0), -0.28, 0.44))
    for k in (1, 3):
        ev.append((t0 + k * BEAT, 'claves', None, 0.1, 0.24, -0.3, 0.40))
    if p in ('kara', 'final'):
        for k in (1, 3):
            ev.append((t0 + k * BEAT, 'tambourine', None, 0.16, 0.30, 0.34, 0.46))
        for k in (1, 2, 3):
            ev.append((t0 + k * BEAT + E8, 'claves', None, 0.1, 0.20, -0.3, 0.38))
    if p == 'title' and si < 2:
        for k in range(8):
            ev.append((t0 + k * E8, 'shaker', None, 0.14, 0.20 + 0.06 * (k % 2 == 0), -0.28, 0.44))

# ---- the tune: 4-bar clarinet riff, every 4 bars
for base in range(0, 24, 4):
    tr = 2 if base >= 16 else 0          # A7 bars 16-17 stay in C; from bar 18 the riff is in D
    if base == 16:
        tr = 0
    p = part(base)
    for i, q in enumerate(RIFF_C):
        if q == 0: continue
        t = base * BAR + i * E8
        if t >= 41.5: continue
        if base == 16:
            # two bars of A7 are only half a riff: play the first 16 eighths and hold the last note
            if i >= 16: continue
        note = q + tr
        if p == 'kara':
            ev.append((t, 'trumpet', note, 0.24, 0.40 + 0.06 * (i % 4 == 0), -0.10, 0.52))
            ev.append((t, 'glockenspiel', note + 12, 1.1, 0.24, 0.22, 0.48))
            ev.append((t + 0.01, 'clarinet', note - 12, 0.16, 0.28, 0.26, 0.44))
        else:
            ev.append((t, 'clarinet', note, 0.26, 0.44 + 0.06 * (i % 4 == 0), -0.08, 0.58))
            if p in ('title', 'theater', 'final', 'sound'):
                ev.append((t, 'glockenspiel', note + 12, 1.1, 0.20, 0.22, 0.46))
# two bars of A7 (25.6-28.8): a rising clarinet pickup into the key change
for i, (t, note) in enumerate([(25.8, 73), (26.0, 76), (26.2, 79), (26.4, 81), (26.8, 76), (27.0, 79), (27.2, 81), (27.4, 85), (27.6, 88), (27.8, 85), (28.0, 81), (28.2, 85), (28.4, 88)]):
    ev.append((t, 'clarinet', note, 0.24, 0.46 + 0.05 * (i % 2 == 0), -0.08, 0.58))
    ev.append((t, 'trumpet', note, 0.22, 0.34, 0.18, 0.46))
# final cadence: last notes of the riff land on D, then the big D chord at 41.6
for i, (t, note, v) in enumerate([(41.60, 74, 0.50), (41.62, 78, 0.46), (41.64, 81, 0.46), (41.66, 86, 0.54),
                                  (42.0, 88, 0.40), (42.2, 86, 0.38), (42.4, 81, 0.38), (42.6, 86, 0.44)]):
    ev.append((t, 'trumpet' if i < 4 else 'clarinet', note, 0.5 if i < 4 else 0.8, v, -0.06 + 0.04 * i, 0.56))
for j, q in enumerate([62, 66, 69, 74, 78, 81, 86]):
    ev.append((41.58 + j * 0.022, 'harp', q + 12, 2.2, 0.36, 0.28 - 0.04 * j, 0.48))
for i, (t, note) in enumerate([(41.62, 98), (41.84, 93), (42.06, 90), (42.28, 86), (42.50, 90), (42.86, 98), (43.1, 93)]):
    ev.append((t, 'glockenspiel', note, 1.4, 0.30 - 0.02 * i, 0.24, 0.50))
# karaoke pickup into "YOUR CUE!" (34.3) and the TV-era phrase endings
for t, note in [(34.36, 86), (34.46, 90), (34.56, 93)]:
    ev.append((t, 'glockenspiel', note, 1.2, 0.32, 0.24, 0.5))
    ev.append((t, 'trumpet', note - 12, 0.22, 0.38, -0.12, 0.5))

S.seed(11)
music = S.render(ev, dur=FULL + 2.5, master=False)
music = S.room(music, size=0.30, mix=0.15)
music = music[:N] if len(music) >= N else np.vstack([music, np.zeros((N - len(music), 2))])
music *= np.clip((FULL + 0.30 - tt) / 1.0, 0, 1)[:, None] ** 1.2      # the last chord rings, then goes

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
