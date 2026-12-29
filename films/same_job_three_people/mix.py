"""Sound for "Same Job. Three People." (36.8 s): narration + paper foley + a warm 100 bpm nylon-guitar score.

- Score: D major, 100 bpm (beat 0.6 s, bar 2.4 s) so the bar lines land on the picture beats:
  7.2 push (strong) · 10.8 quit · 13.2 hard worker · 19.2 think (near-silence) · 21.6 idea · 24.0 rollers · 28.8 summit
  · 31.2 end card · 36.0 last chord.
- Narration: voice/l01..l10.wav at the cue starts, compressed, ~10 dB (RMS) above the ducked score.
- Foley: marker scribble while things draw, soft whooshes on camera moves, effort rumble while pushing,
  a marker zip on the strike-through, pops, a ding on the idea, wooden thunks on the lever, roll rumble on the rollers.

Run:  ~/lemo-opuscar/.venv/bin/python work/same_job_three_people/mix.py
"""
import os, sys, json
import numpy as np, soundfile as sf
from scipy.signal import resample_poly

LIB = os.environ.get('LIB') or os.path.expanduser('~/lemo-opuscar')
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, click, whoosh, thump, ding, brown

HERE = os.path.dirname(os.path.abspath(__file__))
FULL = 36.8
N = int(round(FULL * SR))
tt = np.arange(N) / SR
rng = np.random.default_rng(11)

# ------------------------------------------------------------------ narration
VOICE = [  # (line id, start)
    ('l01', 0.40), ('l02', 4.05), ('l03', 8.28), ('l04', 10.75), ('l05', 13.68),
    ('l06', 18.55), ('l07', 21.55), ('l08', 24.05), ('l09', 30.25), ('l10', 32.55),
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

def scribble(t0, t1, lo=700, hi=4200, rate=9.0, lvl=0.055, seed=1, pan=0.0):
    """marker on paper: band-limited noise gated by an irregular hand rhythm"""
    if t1 <= t0: return
    r = np.random.default_rng(seed)
    n = int((t1 - t0) * SR); m = int(t0 * SR)
    x = bp(r.standard_normal(n), lo, hi, 2)
    ph = np.cumsum(rate * (1 + 2.2 * lp(r.standard_normal(n), 2.5, 1)) / SR) * 2 * np.pi
    g = (0.5 + 0.5 * np.abs(np.sin(ph))) ** 1.6
    env = np.minimum(1, np.linspace(0, 1, n) / 0.04) * np.minimum(1, np.linspace(1, 0, n) / 0.05)
    a = np.arange(m, m + n); ok = a < N
    seg = x * g * env * lvl; seg = seg[:ok.sum()]
    fol[m:m + len(seg), 0] += seg * (1 - pan * 0.5)
    fol[m:m + len(seg), 1] += seg * (1 + pan * 0.5)

# drawing: title, hill, scoreboard
scribble(0.25, 2.72, 900, 4600, 10.5, 0.050, 1, -0.1)
scribble(2.72, 3.10, 700, 3600, 7, 0.055, 2, -0.2)
scribble(3.45, 5.30, 600, 3400, 8.5, 0.048, 3, 0.1)
scribble(4.15, 7.62, 1000, 4800, 11, 0.046, 4, 0.0)
# camera whooshes (soft, airy)
for t, d, p in [(7.9, 0.55, -0.2), (10.75, 0.6, 0.1), (13.2, 0.5, -0.15), (18.4, 0.7, -0.2),
                (23.5, 0.4, 0.0), (25.8, 0.6, 0.2), (28.8, 0.6, 0.25), (29.98, 0.5, 0.0)]:
    fadd(whoosh(d, 1.0), t, 0.075, p)

def rumble(t0, t1, lvl=0.10, f0=110, wob=5.5, seed=3):
    """effort: low brown noise with a slower hand-pushed surge"""
    n = int(round((t1 - t0) * SR)); m = int(t0 * SR)
    r = np.random.default_rng(seed)
    x = lp(brown(t1 - t0), 190, 2)[:n] * 2.4
    env = np.minimum(1, np.arange(n) / (0.25 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.3 * SR))
    surge = 0.62 + 0.38 * np.sin(np.cumsum(2 * np.pi * (wob + 0.6 * np.sin(np.arange(n) / SR * 1.7)) / SR))
    seg = x * env * surge * lvl
    cnt = max(0, min(n, N - m)); fol[m:m + cnt, 0] += seg[:cnt]; fol[m:m + cnt, 1] += seg[:cnt]
rumble(8.30, 10.45, 0.105, 120, 5.0, 31)
rumble(13.95, 18.15, 0.115, 100, 6.8, 32)
# periodic scrape ticks on the pushes (hand over rough paper)
for i in range(14):
    t = 8.35 + i * 0.15
    if t < 10.35: fadd(whoosh(0.12, 1.0), t, 0.028, -0.25)
for i in range(28):
    t = 13.98 + i * 0.15
    if t < 18.1: fadd(whoosh(0.12, 1.0), t, 0.030, -0.15)

# strong quits: a little two-note sag
fadd(thump(0.9, 58), 10.50, 0.20, -0.2)
fadd(click(pitch=0.7, v=1.0), 10.50, 0.10, -0.2)
# marker zip across STRONG 12
def zipmark(t, d=0.32, lvl=0.10, pan=-0.3, seed=5):
    r = np.random.default_rng(seed); n = int(d * SR); u = np.linspace(0, 1, n)
    x = r.standard_normal(n)
    out = np.zeros(n)
    for seg in range(3):
        a, b = int(n * seg / 3), int(n * (seg + 1) / 3)
        out[a:b] = bp(x[a:b], 1300 + seg * 500, 4200 + seg * 400, 2)
    env = np.sin(np.pi * u) ** 0.7
    fadd(out * env * lvl / 3.0, t, 1.0, pan)
zipmark(12.02, 0.33, 0.26, -0.35, 41)
fadd(thump(0.9, 74), 12.02, 0.13, -0.3)

# "?" pop, lightbulb ding, sparkle
fadd(click(pitch=1.5, v=1.0), 19.90, 0.11, 0.05)
fadd(whoosh(0.18, 1.0), 19.88, 0.05, 0.1)
fadd(ding(0.5), 21.80, 0.16, 0.1)
for i, f in enumerate([2093, 2637, 3136, 4186]):
    fadd(np.sin(2 * np.pi * f * np.arange(int(0.3 * SR)) / SR) * np.exp(-np.arange(int(0.3 * SR)) / (0.07 * SR)) * 0.35, 21.84 + i * 0.055, 0.11, 0.1 + 0.1 * i)
# rollers pop in
for t, p in [(22.10, 0.3), (22.42, 0.45), (22.74, 0.55)]:
    fadd(click(pitch=1.2, v=1.0), t, 0.10, p)
    fadd(thump(0.8, 92), t, 0.10, p)
# lever creak + lift thunks
fadd(whoosh(0.9, 0.8), 24.3, 0.07, 0.05)
for i, t in enumerate([24.30, 24.55, 24.82, 25.08, 25.32]):
    fadd(thump(0.7, 104 + i * 3), t, 0.085, 0.05)
fadd(thump(1.0, 62), 25.28, 0.20, 0.0)
fadd(click(pitch=0.8, v=1.0), 25.28, 0.10, 0.0)
fadd(thump(1.0, 56), 25.60, 0.20, 0.05)
# rolling: low rumble + wooden knocks as the rollers turn
rd = 28.85 - 25.62; n = int(round(rd * SR)); m = int(25.62 * SR)
r = np.random.default_rng(77)
x = lp(brown(rd), 130, 2)[:n] * 2.4
env = np.minimum(1, np.arange(n) / (0.25 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.35 * SR))
mod = 0.65 + 0.35 * np.abs(np.sin(np.cumsum(2 * np.pi * 7.0 / SR * (1 + 0.25 * (np.arange(n) / SR) / 3.2))))
seg = x * env * mod * 0.115
fol[m:m + n, 0] += seg; fol[m:m + n, 1] += seg
tk = 25.66
while tk < 28.8:
    fadd(thump(0.6, 84 + 8 * np.sin(tk * 3.1)), tk, 0.085, 0.15 * np.sin(tk * 2.3))
    fadd(click(pitch=0.95, v=1.0), tk, 0.055, 0.15 * np.sin(tk * 2.3))
    tk += 0.16 + 0.02 * np.sin(tk * 1.3)
# summit arrival
fadd(thump(1.0, 58), 28.78, 0.22, 0.25)
fadd(click(pitch=1.1, v=1.0), 28.80, 0.12, 0.25)
fadd(ding(0.55), 28.82, 0.14, 0.25)

# wipe to the end card: a paper slide + thud
fadd(whoosh(0.55, 1.0), 29.92, 0.13, 0.0)
fadd(thump(0.9, 66), 30.42, 0.16, 0.0)
# end card marks: strike zip, circle, underline
zipmark(31.12, 0.32, 0.22, -0.4, 42)
scribble(34.60, 35.04, 1100, 4400, 8, 0.055, 9, 0.35)
scribble(30.62, 32.00, 800, 3800, 8, 0.036, 10, 0.0)
scribble(32.50, 33.90, 800, 3800, 8, 0.036, 11, 0.0)
# soft paper room
room = lp(rng.standard_normal(N), 380, 2) * 0.0028
fol[:, 0] += room; fol[:, 1] += np.roll(room, 991)

# ------------------------------------------------------------------ score (100 bpm, D major)
BEAT = 0.6; E8 = BEAT / 2; BAR = 4 * BEAT
CH = {
    'D':  ([50, 57, 62, 66, 69], 38), 'G':  ([55, 59, 62, 67, 71], 43), 'A':  ([57, 61, 64, 69, 73], 45),
    'Bm': ([47, 54, 59, 62, 66], 35), 'Em': ([52, 55, 59, 62, 64], 40), 'D/F#': ([54, 57, 62, 66, 69], 42),
}
# chord per half-bar (1.2 s)
CHART = ['D', 'D', 'G', 'A', 'Bm', 'A', 'D', 'D', 'G', 'Em', 'Em', 'A', 'D', 'G', 'Bm', 'A',
         'Bm', 'Bm', 'G', 'A', 'D', 'D', 'G', 'A', 'D', 'A', 'D', 'Bm', 'G', 'A', 'D', 'D']
SLOT = 1.2
ev = []
def g(t, p, dur=0.34, v=0.40, pan=-0.12, gain=0.62, inst='guitar_nylon'):
    ev.append((t, inst, p, dur, v, pan, gain))
def bass(t, p, dur=1.1, v=0.60):
    ev.append((t, 'jazz_bass', p, dur, v, -0.04, 0.95))

for si, name in enumerate(CHART):
    t0 = si * SLOT
    if t0 >= FULL: break
    vo, root = CH[name]
    # section flags by time
    think = 19.2 <= t0 < 21.6
    sparse = t0 < 7.2 or think or (10.8 <= t0 < 13.2) or t0 >= 34.8
    groove = (7.2 <= t0 < 10.8) or (13.2 <= t0 < 18.0) or (21.6 <= t0 < 28.8) or (31.2 <= t0 < 34.8)
    roll = 24.0 <= t0 < 28.8
    # --- guitar arpeggio (8ths)
    pat = [0, 1, 2, 3, 2, 1, 2, 4]
    for k in range(8):
        t = t0 + k * E8
        if t >= FULL - 0.8: break
        idx = pat[k]
        if sparse and think and k not in (0, 4): continue
        if sparse and not think and k % 2 == 1: continue
        if 10.8 <= t0 < 13.2 and k in (3, 7): continue
        v = 0.34 + 0.10 * (k % 2 == 0) + 0.05 * (k == 0)
        if roll: v += 0.05
        g(t + (0.006 if k % 2 else 0), vo[min(idx, len(vo) - 1)] + (12 if k == 4 and roll else 0), 0.30, min(0.62, v), -0.22 + 0.07 * (k % 3), 0.60)
    # --- bass
    if not (think and si % 2 == 1):
        bass(t0, root, 0.95, 0.55 if sparse else 0.64)
        if groove:
            bass(t0 + 2 * E8, root + 7 if root + 7 < 52 else root + 7, 0.5, 0.50)
            if roll or (13.2 <= t0 < 18.0):
                bass(t0 + 3 * E8, root + 12, 0.34, 0.46)
    if roll: bass(t0 + 1 * E8, root, 0.35, 0.40)
    # --- shaker 8ths on groove sections
    if groove:
        for k in range(8):
            t = t0 + k * E8
            if t >= FULL - 0.6: break
            ev.append((t, 'shaker', None, 0.16, 0.34 + 0.14 * (k % 2), 0.28, 0.5))
    # --- woodblock accents
    if groove:
        for k in ((2, 6) if not roll else (1, 3, 5, 7)):
            t = t0 + k * E8
            if t >= FULL - 0.6: break
            ev.append((t, 'woodblock', None, 0.12, 0.34 if k in (2, 6) else 0.26, 0.18, 0.5))
    if roll:
        for k in range(4):
            ev.append((t0 + k * BEAT, 'claves', None, 0.12, 0.30 + 0.06 * (k % 2), -0.3, 0.42))
            ev.append((t0 + k * BEAT + E8, 'tambourine', None, 0.14, 0.28, 0.35, 0.44))

# opening strum, section landings, the last chord
def strum(t, chord, v=0.46, span=0.022, up=False):
    vo = CH[chord][0]
    seq = ([p + 12 for p in vo[-2:]] + vo) if up else (vo + [vo[-1] + 12])
    for j, p in enumerate(seq):
        g(t + j * span, p, 1.6, v * (0.9 + 0.1 * (j == len(seq) - 1)), -0.25 + 0.08 * j, 0.66)
for t, ch, v in [(0.62, 'D', 0.44), (3.0, 'D', 0.30), (7.2, 'D', 0.48), (13.2, 'D', 0.46), (18.9, 'Bm', 0.44), (21.6, 'G', 0.44),
                 (24.0, 'D', 0.50), (28.8, 'D', 0.52), (31.2, 'D', 0.50), (34.8, 'A', 0.40), (36.0, 'D', 0.54)]:
    strum(t, ch, v)
for t, ch, b in [(7.2, 'D', 38), (13.2, 'D', 38), (21.6, 'G', 43), (24.0, 'D', 38), (28.8, 'D', 38), (31.2, 'D', 38), (36.0, 'D', 38)]:
    bass(t, b, 1.5, 0.72)

# glockenspiel: the bright "idea" motif, the rolling tune, the summit and the end card
D6, A5, Fs5, B5, E5, D5, G5 = 86, 81, 78, 83, 76, 74, 79
gl = []
def glk(t, p, v=0.34, pan=0.22):
    ev.append((t, 'glockenspiel', p, 1.3, v, pan, 0.55))
for t, p, v in [(0.62, D6, 0.34), (0.92, A5, 0.26), (3.02, Fs5, 0.26), (3.32, A5, 0.24),
                (7.20, D6, 0.32), (7.50, Fs5, 0.24), (10.86, B5, 0.26), (11.46, A5, 0.24), (12.06, Fs5, 0.22), (12.66, E5, 0.22),
                (13.20, D6, 0.32), (13.50, A5, 0.24), (14.70, Fs5, 0.22), (15.90, A5, 0.24), (17.10, B5, 0.24), (17.70, A5, 0.22),
                (19.22, B5, 0.22), (20.42, Fs5, 0.20),
                (21.62, D6, 0.40), (21.86, A5, 0.34), (22.10, Fs5, 0.32), (22.34, A5, 0.34), (22.70, D6, 0.38),
                (24.00, Fs5, 0.34), (24.30, A5, 0.30), (24.60, D6, 0.34), (25.20, B5, 0.30), (25.50, A5, 0.28),
                (26.40, B5, 0.32), (26.70, D6, 0.32), (27.00, B5, 0.28), (27.60, A5, 0.30),
                (28.80, D6, 0.42), (29.06, Fs5, 0.34), (29.32, A5, 0.34), (29.58, D6, 0.40),
                (31.20, A5, 0.34), (31.50, D6, 0.38), (32.42, B5, 0.28), (33.02, A5, 0.28), (33.62, B5, 0.30), (34.22, A5, 0.30),
                (36.00, D6, 0.40), (36.30, A5, 0.32), (36.60, Fs5, 0.28)]:
    glk(t, p, v)

S.seed(11)
music = S.render(ev, dur=FULL + 2.5, master=False)
music = S.room(music, size=0.32, mix=0.17)
music = music[:N] if len(music) >= N else np.vstack([music, np.zeros((N - len(music), 2))])
music *= np.clip((FULL + 0.9 - tt) / 1.7, 0, 1)[:, None] ** 1.25      # let the last chord ring, then go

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
