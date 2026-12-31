"""Sound for "Follow the Ball! - Why Karaoke Has a Bouncing Ball" (519.57 s, 8:39.6).

Narration (66 clips) + a 150 bpm stride two-step that grows with the story:
  prologue & 1924 (honky-tonk, clarinet, violin, upright bass)
  1925 ball (glockenspiel, xylophone, pizzicato strings)
  1926 sound-on-film (dance band: clarinet, alto sax, trumpet, trombone, tuba)
  1950s-61 television (big band: tenor sax, trumpet, trombone, drum kit)
  1971 Kobe: key lifts C -> D (electric bass, electric guitar, organ, congas, sax)
  1980s screen (80s kit, vibraphone, organ, electric guitar)
  why it works & end card (full ensemble, final D chord at 513.6 s)
Foley follows the picture cues in cues.json: boings on every ball hop (title,
chapter cards, lyric slides, boards, strip, end-card timeline), page-turn
whooshes, tag pops, dot pops, projector flicker, hush, static and chimes.

Run:  LIB=~/lemo-opuscar ~/lemo-opuscar/.venv/bin/python mix.py
(render-stills / render workflow call it the same way; mux.sh then normalises
the finished film to -14 LUFS / -1.2 dBTP.)
"""
import os, sys, json
import numpy as np, soundfile as sf
from scipy.signal import resample_poly

LIB = os.environ.get('LIB') or os.path.expanduser('~/lemo-opuscar')
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, click, whoosh, thump, brown

HERE = os.path.dirname(os.path.abspath(__file__))
CUES = json.load(open(os.path.join(HERE, 'cues.json')))
TL = json.load(open(os.path.join(HERE, 'voice', 'timeline.json')))
FULL = float(TL['total'])
N = int(round(FULL * SR))
tt = np.arange(N) / SR
rng = np.random.default_rng(11)

# ====================================================================== narration
voice = np.zeros((N, 2)); speak = np.zeros(N)
for sc in TL['scenes']:
    for c in sc['clips']:
        x, sr = sf.read(os.path.join(HERE, 'voice', c['id'] + '.wav'))
        if x.ndim > 1: x = x.mean(1)
        x = resample_poly(x, SR, sr)
        x = hp(x, 80)
        x = compress(x / (np.abs(x).max() + 1e-9) * 0.6, thr=0.18, ratio=3.0)
        st = sc['start'] + c['start']
        s = int(round(st * SR))
        a, b = max(0, s), min(N, s + len(x))
        if b > a: voice[a:b] += np.stack([x[a - s:b - s]] * 2, 1)
        speak[max(0, s - int(0.12 * SR)):min(N, s + len(x) + int(0.22 * SR))] = 1
k = int(0.12 * SR); speak = np.convolve(speak, np.ones(k) / k, 'same')

# ====================================================================== foley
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

def boing(t, pitch=1.0, lvl=0.06, pan=0.0, d=0.12):
    """the rubber ball: a tiny pitch-swept sine plop"""
    if t < 0 or t >= FULL - 0.05: return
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
    if t < 0 or t >= FULL: return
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
    if t < 0 or t >= FULL: return
    for i, p in enumerate(notes):
        n = int(0.9 * SR); u = np.arange(n) / SR; f = 440.0 * 2 ** ((p - 69) / 12)
        x = (np.sin(2 * np.pi * f * u) + 0.3 * np.sin(2 * np.pi * 2.02 * f * u)) * np.exp(-u / decay) * np.minimum(1, u / 0.004) * lvl
        fadd(x, t + i * span, 1.0, pan - 0.12 * i)

def wipe(a, lvl=0.075, thump_lvl=0.075):
    """ragged page turn: soft paper whoosh, then the sheet lands"""
    if a - 0.08 < 0: return
    fadd(whoosh(0.42, 1.0), a - 0.08, lvl, 0.0)
    fadd(thump(0.8, 64), a + 0.34, thump_lvl, 0.0)

SCENES = CUES['scenes']; PAGES = CUES['pages']; CHAPTERS = CUES['chapters']
for si, sc in enumerate(SCENES):
    s0 = sc['start']
    # ---- chapter cards (open card is the film's title; the rest are drawn in 3.45 s)
    if si == 0:
        scribble(0.06, 0.72, 900, 4400, 10.0, 0.040, 101, -0.15)
        scribble(0.66, 1.10, 700, 3200, 8.0, 0.036, 102, 0.10)
        chime(0.30, (72, 76, 79, 84), span=0.05, lvl=0.035, decay=0.22, pan=0.0)
        hops(0.54, 6, 0.205, 1.02, 0.052, -0.22, 0.22)
    else:
        ch = CHAPTERS[si]; cend = ch['cardEnd']
        wipe(s0, 0.085, 0.085)
        scribble(s0 + 0.12, s0 + 0.55, 900, 4200, 10, 0.034, 110 + si, -0.15)
        chime(s0 + 0.08, (72, 76, 79, 84), span=0.05, lvl=0.040, decay=0.24, pan=-0.1)
        scribble(s0 + 0.88, s0 + 1.38, 700, 3200, 8, 0.030, 120 + si, 0.10)
        # the ball drops onto the title and hops along the gold line
        fadd(whoosh(0.25, 1.0), s0 + 0.84, 0.035, 0.0)
        for i in range(5):
            tb = s0 + 1.42 + i * 0.30
            if tb < cend - 0.15:
                boing(tb, 0.98 + 0.03 * np.sin(i * 1.7), 0.050 * (0.9 + 0.2 * (i % 2)), -0.25 + 0.12 * i)
                chime(tb, (96,), lvl=0.018, decay=0.07, pan=0.2)
    # ---- pages: wipes, board/strip hops, overlays
    for pi, pg in enumerate(PAGES[si]):
        a = s0 + pg['t0']; b = s0 + pg['t1']
        if not (si == 0 and pi == 0):
            wipe(a, 0.062, 0.058)
        if pg.get('board'):
            # lyric board: first landing at +0.6, then one hop per 0.55 s (cycle 9.1 s)
            cyc = 0.6 + 13 * 0.55 + 1.35; c = 0.0
            while a + c < b - 0.5:
                for kk in range(13):
                    th = a + c + 0.6 + kk * 0.55
                    if th < b - 0.15 and th < FULL - 0.1:
                        boing(th, 1.03 * (1 + 0.02 * np.sin(kk * 1.7)), 0.042 * (0.9 + 0.25 * (kk % 2)), -0.28 + 0.56 * kk / 12)
                c += cyc
            chime(a + 0.05, (76, 81, 84), span=0.05, lvl=0.030, decay=0.2, pan=0.0)
        elif pg.get('kind') == 'karaoke':
            chime(a + 0.35, (86, 90, 93), span=0.05, lvl=0.036, decay=0.22, pan=0.05)
            fadd(whoosh(0.3, 1.0), a - 0.04, 0.045, 0.0)
        for o in pg.get('ovs', []):
            t0 = s0 + o['t0']; t1 = s0 + o['t1']; typ = o['type']
            if typ == 'slide':
                static(t0, 0.11, 0.026, 200 + int(t0))
                chime(t0 + 0.06, (79, 84, 88), span=0.06, lvl=0.034, decay=0.2, pan=-0.1)
                if o.get('ball'):
                    for kk in range(13):
                        th = t0 + 0.5 + kk * 0.55
                        if th < t1 - 0.15 and th < FULL - 0.1:
                            boing(th, 1.05 * (1 + 0.02 * np.sin(kk * 1.7)), 0.040 * (0.9 + 0.25 * (kk % 2)), -0.25 + 0.5 * kk / 12)
            elif typ == 'tag':
                chime(t0 + 0.05, (79, 84, 88), span=0.055, lvl=0.042, decay=0.18, pan=-0.15)
                fadd(click(pitch=1.15, v=0.8), t0 + 0.04, 0.05, -0.1)
                scribble(t0 + 0.08, t0 + 0.42, 800, 3600, 9, 0.026, 300 + int(t0), -0.1)
            elif typ == 'bubble':
                chime(t0 + 0.05, (84, 88, 91), span=0.055, lvl=0.042, decay=0.18, pan=-0.1)
                fadd(click(pitch=1.25, v=0.8), t0 + 0.04, 0.05, -0.1)
            elif typ == 'notecard':
                fadd(click(pitch=1.0, v=0.8), t0 + 0.03, 0.05, -0.15)
                scribble(t0 + 0.10, t0 + 0.62, 800, 3600, 9, 0.030, 320, -0.15)
                scribble(t0 + 0.70, t0 + 1.05, 800, 3600, 9, 0.026, 321, -0.10)
            elif typ == 'dots':
                for i in range(int(o.get('n', 11))):
                    td = t0 + i * float(o.get('step', 0.21))
                    if td < t1 and td < FULL - 0.1:
                        chime(td, (86 + 2 * (i % 4),), lvl=0.026, decay=0.08, pan=-0.3 + 0.06 * i)
                        boing(td, 1.10, 0.026, -0.3 + 0.06 * i)
            elif typ == 'strip':
                cyc = 0.5 + 13 * 0.52 + 1.25; c = 0.0
                while t0 + c < t1 - 0.5:
                    for kk in range(13):
                        th = t0 + c + 0.5 + kk * 0.52
                        if th < t1 - 0.12 and th < FULL - 0.1:
                            boing(th, 1.04 * (1 + 0.02 * np.sin(kk * 1.7)), 0.036 * (0.9 + 0.25 * (kk % 2)), -0.28 + 0.56 * kk / 12)
                    c += cyc
            elif typ == 'fill':
                chime(t0 + 0.30, (81, 86, 90), span=0.05, lvl=0.028, decay=0.2, pan=0.1)
    # ---- the end card: timeline nodes pop, the ball hops 1924 -> Today, then keeps bouncing
    if si == 8:
        e = s0 + 10.67
        TN, STEP = 1.12, 0.40
        for i in range(8):
            tn = e + TN + i * STEP
            chime(tn, (84 + 2 * (i % 4), 88 + 2 * (i % 3)), span=0.05, lvl=0.040, decay=0.16, pan=-0.35 + 0.10 * i)
            fadd(click(pitch=1.1 + 0.05 * i, v=0.7), tn, 0.045, -0.35 + 0.10 * i)
        for i in range(7):                       # landings on nodes 1..7
            boing(e + TN + (i + 1) * STEP, 1.0, 0.048, -0.30 + 0.10 * (i + 1))
        fadd(whoosh(0.25, 1.0), e + 1.02, 0.035, -0.2)
        tb = e + TN + 7 * STEP + 0.42            # gentle bounce on Today
        while tb < e + 15.6:
            boing(tb, 1.02, 0.024, 0.32, d=0.10)
            tb += 0.72
        scribble(e + 2.55, e + 3.05, 800, 3600, 9, 0.030, 330, 0.0)
        scribble(e + 2.90, e + 3.40, 700, 3200, 8, 0.026, 331, 0.0)

# cinema hush in the 1924 and 1926 picture-palace scenes
hush(38.0, 111.0, 0.012, 3, 240, 1500, 1.4)
hush(178.0, 249.0, 0.014, 4, 320, 1900, 2.0)
# wipes into the very first page and the final fade
fadd(whoosh(0.42, 1.0), 1.78, 0.06, 0.0); fadd(thump(0.8, 64), 2.19, 0.06, 0.0)

# soft room tone / paper
room = lp(rng.standard_normal(N), 380, 2) * 0.0026
fol[:, 0] += room; fol[:, 1] += np.roll(room, 991)

# ====================================================================== score
BEAT = 0.4; BAR = 1.6; E8 = 0.2
CH = {
    'C': (36, [60, 64, 67, 72]), 'F': (41, [57, 60, 65, 69]), 'G': (43, [59, 62, 67, 71]),
    'G7': (43, [59, 62, 65, 71]), 'A7': (45, [57, 61, 64, 67]), 'Dm': (38, [57, 62, 65, 69]),
    'Am': (45, [57, 60, 64, 69]), 'D7': (38, [57, 60, 62, 66]),
}
P_TWO  = ['C', 'C', 'F', 'C', 'G', 'G', 'C', 'C']
P_1924 = ['C', 'F', 'C', 'G', 'C', 'F', 'G', 'C']
P_1926 = ['C', 'A7', 'Dm', 'G7', 'C', 'A7', 'Dm', 'G7']
P_TV   = ['C', 'Am', 'F', 'G', 'C', 'Am', 'D7', 'G7']
P_TV2  = ['C', 'C', 'F', 'F', 'G', 'G', 'C', 'C']
P_80S  = ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G']
P_FIN  = ['C', 'C', 'F', 'C', 'G', 'G', 'C', 'C']

def pn(prog, start, si0, n=1):
    return [prog[(si - start) % len(prog)] for si in range(si0, si0 + n)]

ev = []
def E(t, inst, pitch, dur, vel, pan=0.0, gain=1.0):
    ev.append((t, inst, pitch, dur, vel, pan, gain))

# ---- building blocks -------------------------------------------------------
def stride(si, name, tr, lh='honky_tonk', g=0.56, v=0.50, bass='jazz_bass', bg=0.82, bv=0.60,
           uke=True, ug=0.46, pickup=False, rh_oct=0, tuba_g=0.0):
    root, chord = CH[name]; root += tr; chord = [q + tr for q in chord]
    t0 = si * BAR
    for b in (0, 2):
        E(t0 + b * BEAT, lh, root + 12, 0.30, v, -0.20, g)
        for j, q in enumerate(chord):
            E(t0 + (b + 1) * BEAT + j * 0.011, lh, q + 12 * rh_oct, 0.26, v - 0.04 - 0.02 * j, 0.20, g * 0.88)
    if pickup:
        for j, q in enumerate(chord[:2]):
            E(t0 + 3 * BEAT + (j + 1) * 0.1, lh, q + 12 + 12 * rh_oct, 0.10, v * 0.62, 0.24, g * 0.85)
    if bass:
        E(t0, bass, root, 0.42, bv, -0.04, bg)
        E(t0 + 2 * BEAT, bass, root + 7, 0.42, bv - 0.05, -0.04, bg)
    if tuba_g:
        E(t0, 'tuba', root + 12, 0.34, 0.44, 0.06, tuba_g)
        E(t0 + 2 * BEAT, 'tuba', root + 19, 0.34, 0.40, 0.06, tuba_g)
    if uke:
        for kk in (1, 3):
            for j, q in enumerate(chord[1:]):
                E(t0 + kk * BEAT + j * 0.012, 'ukulele', q + 12, 0.22, 0.34 + 0.04 * (j == 0), 0.32 - 0.04 * j, ug)

def perc(si, style='1920s', g=1.0):
    t0 = si * BAR
    if style in ('1920s', 'ball'):
        for b in range(4):
            tb = t0 + b * BEAT
            E(tb, 'woodblock', None, 0.1, (0.28 if b % 2 == 0 else 0.20), 0.18, 0.42 * g)
            E(tb + E8, 'shaker', None, 0.14, 0.18 + 0.05 * (b % 2 == 0), -0.28, 0.44 * g)
        if style == '1920s':
            for kk in (1, 3): E(t0 + kk * BEAT, 'claves', None, 0.1, 0.24, -0.30, 0.40 * g)
        else:
            for kk in (0, 2): E(t0 + kk * BEAT, 'triangle', 'semi', 0.1, 0.16, 0.26, 0.36 * g)
    elif style == 'snare':
        for b in range(4):
            tb = t0 + b * BEAT
            E(tb, 'woodblock', None, 0.1, (0.26 if b % 2 == 0 else 0.18), 0.18, 0.40 * g)
            E(tb + E8, 'shaker', None, 0.14, 0.18 + 0.05 * (b % 2 == 0), -0.28, 0.42 * g)
        for kk in (1, 3):
            E(t0 + kk * BEAT, 'snare', 'off', 0.1, 0.16, 0.12, 0.36 * g)
            E(t0 + kk * BEAT, 'claves', None, 0.1, 0.20, -0.30, 0.36 * g)
    elif style == 'kit':
        for b in range(4):
            tb = t0 + b * BEAT
            E(tb, 'drum_kit', 'kick_drum_left', 0.2, 0.55, 0.0, 0.55 * g)
            E(tb, 'drum_kit', 'hi_hat_closed', 0.1, 0.28, 0.28, 0.40 * g)
            E(tb + E8, 'drum_kit', 'hi_hat_closed', 0.1, 0.20, 0.28, 0.36 * g)
            if b in (1, 3):
                E(tb, 'drum_kit', 'snare_1', 0.15, 0.50, 0.05, 0.48 * g)
                E(tb + E8, 'drum_kit', 'kick_drum_left', 0.2, 0.38, 0.0, 0.46 * g)
    elif style == 'kit80':
        for b in range(4):
            tb = t0 + b * BEAT
            E(tb, 'drum_kit', 'kick_drum_left', 0.2, 0.52, 0.0, 0.55 * g)
            E(tb, 'drum_kit', 'hi_hat_closed', 0.1, 0.26, 0.28, 0.38 * g)
            E(tb + E8, 'drum_kit', 'hi_hat_open' if b == 3 else 'hi_hat_closed', 0.1, 0.22, 0.28, 0.36 * g)
            if b in (1, 3):
                E(tb, 'drum_kit', 'snare_1', 0.15, 0.50, 0.05, 0.48 * g)
                E(tb, 'claps', None, 0.1, 0.20, -0.15, 0.34 * g)
    elif style == 'half':
        E(t0, 'drum_kit', 'kick_drum_left', 0.2, 0.42, 0.0, 0.50 * g)
        E(t0 + 2 * BEAT, 'drum_kit', 'kick_drum_left', 0.2, 0.40, 0.0, 0.48 * g)
        E(t0 + BEAT, 'snare', 'off', 0.12, 0.22, 0.08, 0.36 * g)
        E(t0 + 3 * BEAT, 'snare', 'off', 0.12, 0.24, 0.08, 0.36 * g)
        for b in range(4):
            E(t0 + b * BEAT, 'shaker', None, 0.14, 0.16, -0.26, 0.36 * g)
            E(t0 + b * BEAT + E8, 'shaker', None, 0.14, 0.12, -0.26, 0.34 * g)

def tamb(si, g=0.45, beats=(1, 3)):
    for kk in beats: E(si * BAR + kk * BEAT, 'tambourine', None, 0.12, 0.28, 0.34, g)

def pad(si, name, tr, inst='violins', vel=0.22, gain=0.34, notes=(1, 2), pan=0.15, dur=1.45):
    root, chord = CH[name]
    for j in notes:
        E(si * BAR, inst, chord[j] + tr, dur, vel, pan - 0.08 * j, gain)

def stabs(si, name, tr, inst='trombone', vel=0.34, gain=0.44, beats=(1, 3), dur=0.18, notes=(1, 2), octave=-12):
    root, chord = CH[name]
    for b in beats:
        for j in notes:
            E(si * BAR + b * BEAT + 0.008 * j, inst, chord[j] + tr + octave, dur, vel, 0.15, gain)

def gtr(si, name, tr, g=0.40, v=0.32):
    """clean electric guitar: off-beat chord chops"""
    root, chord = CH[name]
    for kk in (1, 3):
        for j, q in enumerate(chord[:3]):
            E(si * BAR + kk * BEAT + j * 0.010, 'electric_guitar', q + tr + 12, 0.16, v - 0.02 * j, 0.30 - 0.05 * j, g)

def congas(si, g=0.40):
    t0 = si * BAR
    for b, v in ((0.5, 0.30), (1.5, 0.22), (2.5, 0.30), (3.5, 0.24), (3.0, 0.20)):
        E(t0 + b * BEAT, 'conga', None, 0.12, v, -0.24, g)

def harp_arp(si, name, tr, vel=0.26, gain=0.38, octave=12, pat=(0, 1, 2, 3, 2, 1, 2, 3)):
    root, chord = CH[name]
    tones = [q + tr + octave for q in chord] + [chord[0] + tr + octave + 12]
    for i, ix in enumerate(pat):
        if ix is None: continue
        E(si * BAR + i * E8, 'harp', tones[ix % len(tones)], 0.5, vel + 0.04 * (i % 4 == 0), 0.28, gain)

RIFF_A = [76, 0, 76, 74, 72, 0, 67, 0,  69, 72, 74, 76, 79, 0, 76, 0,
          76, 0, 76, 74, 72, 0, 67, 0,  69, 72, 74, 67, 72, 0, 0, 0]
def riff(base_si, tr, inst, vel=0.44, pan=-0.08, gain=0.56, dur=0.26, double=None, glock=True, glock_g=0.42):
    """the film's theme: four bars of eighths starting at bar base_si"""
    for i, q in enumerate(RIFF_A):
        if q == 0: continue
        t = base_si * BAR + i * E8
        if t >= FULL - 0.8: continue
        E(t, inst, q + tr, dur, vel + 0.06 * (i % 4 == 0), pan, gain)
        if double:
            E(t, double[0], q + tr + double[5] if len(double) > 5 else q + tr, double[1], double[2] + 0.04 * (i % 4 == 0), double[3], double[4])
        if glock:
            E(t, 'glockenspiel', q + tr + 12, 1.1, 0.20, 0.22, glock_g)

PAT_RUN  = [0, 1, 2, 3, 2, 1, 2, 3]
PAT_LYR  = [0, None, 2, None, 1, 3, 2, None]
PAT_BALL = [0, None, 1, 2, 3, None, 2, 1]
def arp_mel(si0, names, tr, inst, vel=0.40, pan=-0.05, gain=0.52, dur=0.22, octave=12, pat=None,
            double=None, glock=False, glock_g=0.40):
    """chord-tone melody, one bar of eighths per name"""
    pat = pat or PAT_RUN
    for bi, nm in enumerate(names):
        root, chord = CH[nm]
        tones = [q + tr + octave for q in chord] + [chord[0] + tr + octave + 12]
        for i, ix in enumerate(pat):
            if ix is None: continue
            t = (si0 + bi) * BAR + i * E8
            if t >= FULL - 0.8: continue
            q = tones[ix % len(tones)]
            E(t, inst, q, dur, vel + 0.05 * (i % 4 == 0), pan, gain)
            if double:
                E(t, double[0], q, double[1], double[2], double[3], double[4])
            if glock:
                E(t, 'glockenspiel', q + 12, 1.1, 0.18, 0.22, glock_g)

# ====================================================================== scene 0 (bars 0-21): Friday night, title, karaoke room
for si in range(0, 22):
    if si < 16: nm = P_TWO[si % 8]
    elif si < 20: nm = ['F', 'F', 'C', 'C'][si - 16]
    elif si == 20: nm = 'A7'
    else: nm = 'G7'
    t0 = si * BAR
    if si < 4:
        stride(si, nm, 0, g=0.52, v=0.46, bass=None, uke=False)
        perc(si, '1920s', 0.8)
    elif si < 10:
        stride(si, nm, 0, pickup=(si % 2 == 1), uke=(si >= 6))
        perc(si, '1920s', 0.92)
    else:
        stride(si, nm, 0, pickup=(si % 2 == 1), tuba_g=0.30 if si >= 14 else 0.0)
        perc(si, '1920s', 1.0)
        tamb(si, 0.36 if si >= 12 else 0.0)
    if si == 2 or si == 3:
        E(t0, 'jazz_bass', CH[nm][0], 0.42, 0.52, -0.04, 0.72)
        E(t0 + 2 * BEAT, 'jazz_bass', CH[nm][0] + 7, 0.42, 0.48, -0.04, 0.72)
    if si >= 4 and si < 8:
        riff(4, 0, 'clarinet', vel=0.42, gain=0.54, glock=True)
    if si >= 8 and si < 12:
        riff(8, 0, 'clarinet', vel=0.44, gain=0.55, glock=True)
    if si >= 12 and si < 16:
        riff(12, 0, 'clarinet', vel=0.44, gain=0.55, double=('trumpet', 0.24, 0.34, 0.16, 0.44), glock=True)
    if si >= 16 and si < 20:
        riff(16, 0, 'clarinet', vel=0.46, gain=0.55, double=('trumpet', 0.24, 0.36, 0.16, 0.46), glock=True)
# bars 20-21: clarinet run into 1924 (A7 -> G7)
for i, q in enumerate([69, 73, 76, 79, 76, 73, 69, 73]):
    E(20 * BAR + i * E8, 'clarinet', q, 0.24, 0.46 + 0.05 * (i % 2 == 0), -0.08, 0.56)
    E(20 * BAR + i * E8, 'glockenspiel', q + 12, 1.0, 0.20, 0.22, 0.40)
for i, q in enumerate([67, 71, 74, 77, 74, 71, 67, 62]):
    E(21 * BAR + i * E8, 'clarinet', q, 0.24, 0.46 + 0.05 * (i % 2 == 0), -0.08, 0.56)
    E(21 * BAR + i * E8, 'glockenspiel', q + 12, 1.0, 0.20, 0.22, 0.40)
E(21 * BAR + 2 * BEAT, 'snare', 'roll', 0.25, 0.22, 0.10, 0.36)

# ====================================================================== scene 1 (bars 22-70): New York, 1924
for si in range(22, 71):
    if si < 46: nm = P_1924[(si - 22) % 8]
    elif si < 54: nm = P_1926[(si - 46) % 8]
    elif si < 70: nm = P_1924[(si - 54) % 8]
    else: nm = 'G7'
    t0 = si * BAR
    # rhythm section
    if 22 <= si < 30:
        stride(si, nm, 0, pickup=False, uke=(si >= 26), bg=0.74, bv=0.54)
        perc(si, '1920s', 0.86)
    elif 30 <= si < 38:
        stride(si, nm, 0, pickup=(si % 2 == 1), bg=0.78, bv=0.56)
        perc(si, '1920s', 0.95); tamb(si, 0.32)
    elif 38 <= si < 46:
        stride(si, nm, 0, pickup=(si % 2 == 1), bg=0.80, bv=0.58)
        perc(si, 'snare', 0.95); pad(si, nm, 0, 'cellos', 0.20, 0.32, notes=(1, 2), pan=-0.15)
    elif 46 <= si < 54:
        stride(si, nm, 0, pickup=(si % 2 == 1), lh='piano', g=0.50, v=0.46, bg=0.78, bv=0.56)
        perc(si, 'snare', 0.92)
    elif 54 <= si < 62:
        stride(si, nm, 0, pickup=(si % 2 == 1), bg=0.80, bv=0.58, tuba_g=0.32)
        perc(si, 'snare', 1.0); tamb(si, 0.40); pad(si, nm, 0, 'violins', 0.20, 0.28, notes=(1, 2), pan=0.18)
    elif 62 <= si < 70:
        stride(si, nm, 0, pickup=(si % 2 == 1), bg=0.80, bv=0.58, tuba_g=0.34)
        perc(si, 'snare', 1.0); tamb(si, 0.42); pad(si, nm, 0, 'violins', 0.22, 0.30, notes=(1, 2), pan=0.18)
    else:
        stride(si, nm, 0, pickup=True, bg=0.80, bv=0.58, tuba_g=0.34)
        perc(si, 'snare', 1.0)
    # melodies
    if si in (22, 26):
        riff(22, 0, 'clarinet', vel=0.42, gain=0.54, glock=True)
    if 26 <= si < 30:
        arp_mel(26, pn(P_1924, 22, 26, 4), 0, 'clarinet', vel=0.40, gain=0.52, octave=12, pat=PAT_LYR, glock=True)
    if si in (30, 34):
        riff(si, 0, 'clarinet', vel=0.44, gain=0.55, double=('violins', 0.5, 0.22, 0.16, 0.30), glock=True)
    if si in (38, 42):
        riff(si, 0, 'clarinet', vel=0.44, gain=0.55, double=('trumpet', 0.24, 0.32, 0.16, 0.44), glock=True)
    if 46 <= si < 50:
        arp_mel(46, pn(P_1926, 46, 46, 4), 0, 'clarinet', vel=0.40, gain=0.52, octave=12, pat=PAT_LYR, glock=True)
    if 50 <= si < 54:
        arp_mel(50, pn(P_1926, 46, 50, 4), 0, 'flute', vel=0.36, gain=0.46, octave=12, pat=PAT_RUN, glock=True)
        pad(si, nm, 0, 'cellos', 0.20, 0.30, notes=(1, 2), pan=-0.12)
    if si in (54, 58):
        riff(si, 0, 'clarinet', vel=0.46, gain=0.55, double=('trumpet', 0.24, 0.36, 0.16, 0.46), glock=True)
    if si in (62, 66):
        riff(si, 0, 'clarinet', vel=0.46, gain=0.55, double=('trumpet', 0.24, 0.36, 0.16, 0.46), glock=True)
    if si >= 30 and si < 46 and si not in (30, 34, 38, 42):
        stabs(si, nm, 0, 'trombone', vel=0.26, gain=0.36, notes=(1, 2))
# bar 70: G7 turnaround into "the ball"
for i, q in enumerate([67, 71, 74, 77, 79, 83, 86, 89]):
    E(70 * BAR + i * E8, 'clarinet', q, 0.22, 0.46 + 0.05 * (i % 2 == 0), -0.08, 0.55)
    E(70 * BAR + i * E8, 'glockenspiel', q + 12, 1.0, 0.20, 0.22, 0.40)
E(70 * BAR + 2 * BEAT, 'snare', 'roll', 0.25, 0.24, 0.10, 0.36)

# ====================================================================== scene 2 (bars 71-108): the ball (glock, xylophone, pizzicato)
for si in range(71, 109):
    t0 = si * BAR
    if 71 <= si < 79:
        nm = P_1926[(si - 71) % 8]
        stride(si, nm, 0, g=0.50, v=0.44, bg=0.70, bv=0.54, uke=False)
        perc(si, 'ball', 0.95)
    elif 79 <= si < 87:
        nm = P_1926[(si - 71) % 8]
        stride(si, nm, 0, g=0.52, v=0.46, bg=0.74, bv=0.56, uke=True, ug=0.38)
        perc(si, 'ball', 1.0); tamb(si, 0.34)
    elif 87 <= si < 95:
        nm = P_TWO[(si - 87) % 8]
        stride(si, nm, 0, g=0.54, v=0.48, pickup=(si % 2 == 1))
        perc(si, 'ball', 1.0); tamb(si, 0.40)
    elif 95 <= si < 103:
        nm = P_1926[(si - 95) % 8]
        stride(si, nm, 0, g=0.52, v=0.46, pickup=(si % 2 == 1))
        perc(si, 'ball', 0.95); tamb(si, 0.34); pad(si, nm, 0, 'cellos', 0.18, 0.28, notes=(1, 2), pan=-0.12)
    elif 103 <= si < 108:
        nm = P_TWO[(si - 103) % 8]
        stride(si, nm, 0, g=0.54, v=0.48, pickup=(si % 2 == 1), tuba_g=0.28)
        perc(si, 'snare', 0.95); tamb(si, 0.42)
    else:
        nm = 'G7'
        stride(si, nm, 0, g=0.54, v=0.48, pickup=True); perc(si, 'snare', 1.0)
    if si == 71:
        arp_mel(71, pn(P_1926, 71, 71, 4), 0, 'glockenspiel', vel=0.34, gain=0.44, octave=12, pat=PAT_BALL, dur=0.30)
        arp_mel(71, pn(P_1926, 71, 71, 4), 0, 'xylophone', vel=0.30, gain=0.38, octave=0, pat=PAT_BALL, dur=0.24)
    if si == 75:
        arp_mel(75, pn(P_1926, 71, 75, 4), 0, 'glockenspiel', vel=0.34, gain=0.44, octave=12, pat=PAT_LYR, dur=0.30)
        arp_mel(75, pn(P_1926, 71, 75, 4), 0, 'xylophone', vel=0.30, gain=0.38, octave=0, pat=PAT_LYR, dur=0.24)
    if si == 79:
        arp_mel(79, pn(P_1926, 71, 79, 4), 0, 'glockenspiel', vel=0.34, gain=0.44, octave=12, pat=PAT_RUN, glock=False, dur=0.28)
        arp_mel(79, pn(P_1926, 71, 79, 4), 0, 'xylophone', vel=0.30, gain=0.38, octave=0, pat=PAT_RUN, dur=0.22)
    if si == 83:
        arp_mel(83, pn(P_1926, 71, 83, 4), 0, 'clarinet', vel=0.38, gain=0.50, octave=12, pat=PAT_LYR, glock=True)
    if si in (87, 91):
        riff(si, 0, 'clarinet', vel=0.42, gain=0.54, glock=True, double=('xylophone', 0.20, 0.30, 0.18, 0.40))
    if si == 95:
        arp_mel(95, pn(P_1926, 95, 95, 4), 0, 'violins_pizz', vel=0.34, gain=0.46, octave=12, pat=PAT_RUN, glock=True)
    if si == 99:
        arp_mel(99, pn(P_1926, 95, 99, 4), 0, 'clarinet', vel=0.40, gain=0.52, octave=12, pat=PAT_LYR, glock=True)
    if si == 103:
        riff(103, 0, 'clarinet', vel=0.44, gain=0.54, glock=True, double=('xylophone', 0.20, 0.30, 0.18, 0.40))
# bar 108: G7 turnaround
for i, q in enumerate([67, 71, 74, 77, 79, 83, 86, 89]):
    E(108 * BAR + i * E8, 'glockenspiel', q + 12, 1.0, 0.26, 0.20, 0.44)
    E(108 * BAR + i * E8, 'clarinet', q, 0.22, 0.42 + 0.05 * (i % 2 == 0), -0.08, 0.50)
E(108 * BAR + 2 * BEAT, 'snare', 'roll', 0.25, 0.22, 0.10, 0.34)

# ====================================================================== scene 3 (bars 109-157): 1926, sound on film (dance band)
for si in range(109, 158):
    t0 = si * BAR
    if 109 <= si < 117: nm = P_1926[(si - 109) % 8]
    elif 117 <= si < 125: nm = P_1924[(si - 117) % 8]
    elif 125 <= si < 133: nm = P_1926[(si - 125) % 8]
    elif 133 <= si < 141: nm = P_1924[(si - 133) % 8]
    elif 141 <= si < 149: nm = P_1926[(si - 141) % 8]
    elif 149 <= si < 157: nm = P_1924[(si - 149) % 8]
    else: nm = 'G7'
    if 109 <= si < 117:
        stride(si, nm, 0, pickup=(si % 2 == 1), tuba_g=0.36); perc(si, 'snare', 0.95); stabs(si, nm, 0, 'trombone', 0.24, 0.32)
    elif 117 <= si < 125:
        stride(si, nm, 0, pickup=(si % 2 == 1), tuba_g=0.36); perc(si, 'snare', 1.0); tamb(si, 0.36); stabs(si, nm, 0, 'trombone', 0.28, 0.38)
    elif 125 <= si < 133:
        stride(si, nm, 0, pickup=(si % 2 == 1), tuba_g=0.38); perc(si, 'snare', 1.0); tamb(si, 0.40); stabs(si, nm, 0, 'trombone', 0.30, 0.40)
    elif 133 <= si < 141:
        stride(si, nm, 0, pickup=(si % 2 == 1), tuba_g=0.38); perc(si, 'snare', 1.0); tamb(si, 0.42); stabs(si, nm, 0, 'trombone', 0.30, 0.40)
    elif 141 <= si < 149:
        stride(si, nm, 0, lh='piano', g=0.58, v=0.50, bass='upright', bg=0.80, bv=0.58, pickup=(si % 2 == 1))
        perc(si, '1920s', 0.95); pad(si, nm, 0, 'violins', 0.18, 0.28, notes=(1, 2), pan=0.18)
    elif 149 <= si < 157:
        stride(si, nm, 0, pickup=(si % 2 == 1), tuba_g=0.38); perc(si, 'snare', 1.0); tamb(si, 0.44)
        stabs(si, nm, 0, 'trombone', 0.30, 0.40); pad(si, nm, 0, 'violins', 0.20, 0.30, notes=(1, 2), pan=0.18)
    else:
        stride(si, nm, 0, pickup=True, tuba_g=0.38); perc(si, 'snare', 1.0); tamb(si, 0.42)
    # melodies
    if si == 109:
        arp_mel(109, pn(P_1926, 109, 109, 4), 0, 'clarinet', vel=0.40, gain=0.52, octave=12, pat=PAT_RUN, glock=True)
    if si == 113:
        arp_mel(113, pn(P_1926, 109, 113, 4), 0, 'alto_sax', vel=0.36, gain=0.46, octave=12, pat=PAT_LYR, glock=True)
    if si in (117, 121):
        riff(si, 0, 'clarinet', vel=0.44, gain=0.55, double=('alto_sax', 0.24, 0.30, 0.18, 0.40), glock=True)
    if si == 125:
        arp_mel(125, pn(P_1926, 125, 125, 4), 0, 'trumpet', vel=0.36, gain=0.46, octave=0, pat=PAT_RUN, glock=True)
        arp_mel(125, pn(P_1926, 125, 125, 4), 0, 'clarinet', vel=0.34, gain=0.44, octave=12, pat=PAT_LYR)
    if si == 129:
        arp_mel(129, pn(P_1926, 125, 129, 4), 0, 'clarinet', vel=0.38, gain=0.50, octave=12, pat=PAT_RUN, glock=True)
        arp_mel(129, pn(P_1926, 125, 129, 4), 0, 'alto_sax', vel=0.32, gain=0.42, octave=12, pat=PAT_LYR)
    if si in (133, 137):
        riff(si, 0, 'clarinet', vel=0.44, gain=0.55, double=('trumpet', 0.24, 0.34, 0.14, 0.46), glock=True)
    if si == 141:
        arp_mel(141, pn(P_1926, 141, 141, 4), 0, 'piano', vel=0.30, gain=0.42, octave=24, pat=PAT_RUN, dur=0.20)
    if si == 145:
        arp_mel(145, pn(P_1926, 141, 145, 4), 0, 'glockenspiel', vel=0.32, gain=0.42, octave=12, pat=PAT_LYR, dur=0.28)
        arp_mel(145, pn(P_1926, 141, 145, 4), 0, 'clarinet', vel=0.34, gain=0.46, octave=12, pat=PAT_RUN)
    if si in (149, 153):
        riff(si, 0, 'clarinet', vel=0.46, gain=0.55, double=('trumpet', 0.24, 0.36, 0.14, 0.46), glock=True)
# bar 157: turnaround into television
for i, q in enumerate([67, 71, 74, 77, 79, 83, 86, 89]):
    E(157 * BAR + i * E8, 'clarinet', q, 0.22, 0.46 + 0.05 * (i % 2 == 0), -0.08, 0.54)
    E(157 * BAR + i * E8, 'trumpet', q, 0.22, 0.34, 0.16, 0.42)
    E(157 * BAR + i * E8, 'glockenspiel', q + 12, 1.0, 0.20, 0.22, 0.40)
E(157 * BAR + 2 * BEAT, 'snare', 'roll', 0.25, 0.24, 0.10, 0.36)

# ====================================================================== scene 4 (bars 158-188): television (big band)
for si in range(158, 189):
    t0 = si * BAR
    if si < 166: nm = P_TV[(si - 158) % 8]
    elif si < 174: nm = P_TV[(si - 158) % 8]
    elif si < 182: nm = P_TV2[(si - 174) % 8]
    elif si < 188: nm = P_TV[(si - 182) % 8]
    else: nm = 'G7'
    if 158 <= si < 166:
        stride(si, nm, 0, lh='piano', g=0.54, v=0.48, uke=False, pickup=(si % 2 == 1)); perc(si, 'kit', 0.82)
    elif 166 <= si < 174:
        stride(si, nm, 0, lh='piano', g=0.54, v=0.48, uke=False, pickup=(si % 2 == 1)); perc(si, 'kit', 0.95); tamb(si, 0.38)
        stabs(si, nm, 0, 'trombone', 0.28, 0.38)
    elif 174 <= si < 182:
        stride(si, nm, 0, lh='piano', g=0.54, v=0.48, uke=False, pickup=(si % 2 == 1)); perc(si, 'kit', 1.0); tamb(si, 0.40)
        stabs(si, nm, 0, 'trombone', 0.28, 0.38); pad(si, nm, 0, 'violins', 0.18, 0.26, notes=(1, 2), pan=0.18)
    elif 182 <= si < 188:
        stride(si, nm, 0, lh='piano', g=0.54, v=0.48, uke=False, pickup=(si % 2 == 1)); perc(si, 'kit', 1.0); tamb(si, 0.42)
        stabs(si, nm, 0, 'trombone', 0.30, 0.40); pad(si, nm, 0, 'violins', 0.20, 0.28, notes=(1, 2), pan=0.18)
    else:
        stride(si, nm, 0, lh='piano', g=0.54, v=0.48, uke=False, pickup=True); perc(si, 'kit', 1.0)
    if si == 158:
        arp_mel(158, pn(P_TV, 158, 158, 4), 0, 'tenor_sax', vel=0.38, gain=0.50, octave=0, pat=PAT_LYR, dur=0.30, glock=True)
    if si == 162:
        arp_mel(162, pn(P_TV, 158, 162, 4), 0, 'tenor_sax', vel=0.38, gain=0.50, octave=0, pat=PAT_RUN, dur=0.30, glock=True)
    if si in (166, 170):
        riff(si, 0, 'tenor_sax', vel=0.42, gain=0.54, dur=0.28, double=('trumpet', 0.24, 0.34, 0.16, 0.44), glock=True)
    if si in (174, 178):
        riff(si, 0, 'tenor_sax', vel=0.44, gain=0.54, dur=0.28, double=('trumpet', 0.24, 0.36, 0.16, 0.46), glock=True)
    if si == 182:
        riff(182, 0, 'tenor_sax', vel=0.46, gain=0.54, dur=0.28, double=('trumpet', 0.24, 0.38, 0.16, 0.48), glock=True)
    if si == 186:      # two-bar brass + drum build before the key change
        for i, q in enumerate([72, 76, 79, 84, 79, 76, 72, 76]):
            E(186 * BAR + i * E8, 'trumpet', q, 0.22, 0.42, 0.16, 0.48)
            E(186 * BAR + i * E8, 'clarinet', q, 0.22, 0.40, -0.10, 0.48)
        for i, q in enumerate([74, 77, 79, 83, 86, 83, 79, 74]):
            E(187 * BAR + i * E8, 'trumpet', q, 0.22, 0.44 + 0.04 * (i % 2 == 0), 0.16, 0.50)
            E(187 * BAR + i * E8, 'tenor_sax', q, 0.22, 0.40, -0.06, 0.48)
        E(186 * BAR, 'drum_kit', 'tom_1', 0.2, 0.40, -0.2, 0.44); E(186 * BAR + BEAT, 'drum_kit', 'tom_2', 0.2, 0.42, -0.1, 0.44)
        E(186 * BAR + 2 * BEAT, 'drum_kit', 'tom_3', 0.2, 0.44, 0.1, 0.44); E(186 * BAR + 3 * BEAT, 'drum_kit', 'tom_4', 0.2, 0.46, 0.2, 0.44)
        E(187 * BAR + 2 * BEAT, 'snare', 'roll', 0.8, 0.40, 0.08, 0.44)
# bar 188: dominant build, bass walks up to D
E(188 * BAR, 'jazz_bass', 43, 0.36, 0.60, -0.04, 0.80); E(188 * BAR + BEAT, 'jazz_bass', 45, 0.36, 0.60, -0.04, 0.80)
E(188 * BAR + 2 * BEAT, 'jazz_bass', 47, 0.36, 0.62, -0.04, 0.80); E(188 * BAR + 3 * BEAT, 'jazz_bass', 49, 0.36, 0.64, -0.04, 0.80)
for i, q in enumerate([67, 71, 74, 77, 79, 83, 86, 89]):
    E(188 * BAR + i * E8, 'trumpet', q, 0.22, 0.46 + 0.04 * (i % 2 == 0), 0.16, 0.50)
    E(188 * BAR + i * E8, 'glockenspiel', q + 12, 1.0, 0.22, 0.22, 0.42)
E(188 * BAR + 2 * BEAT, 'snare', 'roll', 0.8, 0.42, 0.08, 0.46)

# ====================================================================== scene 5 (bars 189-236): Kobe, 1971 - key lifts to D (tr = 2)
TR = 2
for si in range(189, 237):
    t0 = si * BAR
    if 189 <= si < 197: nm = P_TWO[(si - 189) % 8]
    elif 197 <= si < 205: nm = P_TWO[(si - 197) % 8]
    elif 205 <= si < 213: nm = P_80S[(si - 205) % 8]
    elif 213 <= si < 221: nm = P_TWO[(si - 213) % 8]
    elif 221 <= si < 229: nm = P_1926[(si - 221) % 8]
    elif 229 <= si < 236: nm = P_TWO[(si - 229) % 8]
    else: nm = 'A7'
    if 189 <= si < 197:
        stride(si, nm, TR, lh='piano', g=0.52, v=0.46, bass='electric_bass', bg=0.78, bv=0.60, uke=False, pickup=(si % 2 == 1))
        perc(si, 'kit', 1.0); gtr(si, nm, TR); pad(si, nm, TR, 'organ', 0.16, 0.20, notes=(1, 2), pan=0.10)
        if si >= 193: congas(si, 0.36)
    elif 197 <= si < 205:
        stride(si, nm, TR, lh='piano', g=0.52, v=0.46, bass='electric_bass', bg=0.78, bv=0.60, uke=False, pickup=(si % 2 == 1))
        perc(si, 'kit', 1.0); gtr(si, nm, TR); pad(si, nm, TR, 'organ', 0.18, 0.22, notes=(1, 2), pan=0.10)
        tamb(si, 0.42); congas(si, 0.38)
    elif 205 <= si < 213:
        stride(si, nm, TR, lh='piano', g=0.50, v=0.44, bass='electric_bass', bg=0.76, bv=0.58, uke=False, pickup=(si % 2 == 1))
        perc(si, 'kit', 0.82); gtr(si, nm, TR, 0.34, 0.28); pad(si, nm, TR, 'organ', 0.20, 0.24, notes=(1, 2), pan=0.10)
        congas(si, 0.42)
    elif 213 <= si < 221:
        stride(si, nm, TR, lh='piano', g=0.52, v=0.46, bass='electric_bass', bg=0.78, bv=0.60, uke=False, pickup=(si % 2 == 1))
        perc(si, 'kit', 1.0); gtr(si, nm, TR); pad(si, nm, TR, 'organ', 0.18, 0.22, notes=(1, 2), pan=0.10)
        tamb(si, 0.42); congas(si, 0.38)
    elif 221 <= si < 229:
        stride(si, nm, TR, lh='piano', g=0.52, v=0.46, bass='electric_bass', bg=0.78, bv=0.60, uke=False, pickup=(si % 2 == 1))
        perc(si, 'kit', 0.96); gtr(si, nm, TR, 0.36, 0.30); pad(si, nm, TR, 'organ', 0.18, 0.22, notes=(1, 2), pan=0.10)
        congas(si, 0.40); tamb(si, 0.36)
    elif 229 <= si < 236:
        stride(si, nm, TR, lh='piano', g=0.54, v=0.48, bass='electric_bass', bg=0.80, bv=0.62, uke=False, pickup=(si % 2 == 1))
        perc(si, 'kit', 1.0); gtr(si, nm, TR); pad(si, nm, TR, 'organ', 0.20, 0.24, notes=(1, 2), pan=0.10)
        tamb(si, 0.44); congas(si, 0.40)
    else:
        stride(si, nm, TR, lh='piano', g=0.54, v=0.48, bass='electric_bass', bg=0.80, bv=0.62, uke=False, pickup=True)
        perc(si, 'kit', 1.0); gtr(si, nm, TR)
    if si == 189:
        E(t0, 'crash', None, 0.3, 0.42, -0.1, 0.44); E(t0, 'bass_drum', None, 0.4, 0.42, 0.0, 0.46)
        arp_mel(189, pn(P_TWO, 189, 189, 4), TR, 'tenor_sax', vel=0.40, gain=0.52, octave=0, pat=PAT_LYR, dur=0.28)
    if si == 193:
        arp_mel(193, pn(P_TWO, 189, 193, 4), TR, 'tenor_sax', vel=0.40, gain=0.52, octave=0, pat=PAT_RUN, dur=0.28, glock=True)
    if si in (197, 201):
        riff(si, TR, 'tenor_sax', vel=0.44, gain=0.54, dur=0.28, double=('trumpet', 0.24, 0.34, 0.16, 0.44), glock=True)
    if si == 205:
        arp_mel(205, pn(P_80S, 205, 205, 4), TR, 'vibraphone', vel=0.32, gain=0.46, octave=12, pat=PAT_RUN, glock=False)
    if si == 209:
        arp_mel(209, pn(P_80S, 205, 209, 4), TR, 'tenor_sax', vel=0.38, gain=0.50, octave=0, pat=PAT_LYR, glock=True)
    if si in (213, 217):
        riff(si, TR, 'trumpet', vel=0.40, gain=0.50, dur=0.26, double=('tenor_sax', 0.24, 0.36, -0.12, 0.46), glock=True)
    if si == 221:
        arp_mel(221, pn(P_1926, 221, 221, 4), TR, 'tenor_sax', vel=0.40, gain=0.52, octave=0, pat=PAT_RUN, dur=0.28, glock=True)
        E(t0, 'crash', None, 0.3, 0.34, -0.1, 0.40)
    if si == 225:
        arp_mel(225, pn(P_1926, 221, 225, 4), TR, 'electric_guitar', vel=0.30, gain=0.44, octave=0, pat=PAT_LYR, dur=0.22)
        arp_mel(225, pn(P_1926, 221, 225, 4), TR, 'tenor_sax', vel=0.36, gain=0.48, octave=0, pat=PAT_RUN, dur=0.28)
    if si in (229, 233):
        riff(si, TR, 'tenor_sax', vel=0.46, gain=0.54, dur=0.28, double=('trumpet', 0.24, 0.38, 0.16, 0.48), glock=True)
    if si == 229:
        E(t0, 'crash', None, 0.3, 0.38, -0.1, 0.42)
# bar 236: A7 turnaround in D
E(236 * BAR, 'electric_bass', 47, 0.36, 0.62, -0.04, 0.80); E(236 * BAR + BEAT, 'electric_bass', 47, 0.36, 0.60, -0.04, 0.80)
E(236 * BAR + 2 * BEAT, 'electric_bass', 49, 0.36, 0.62, -0.04, 0.80); E(236 * BAR + 3 * BEAT, 'electric_bass', 52, 0.36, 0.64, -0.04, 0.80)
for i, q in enumerate([69, 73, 76, 79, 81, 85, 88, 91]):
    E(236 * BAR + i * E8, 'trumpet', q, 0.22, 0.44 + 0.04 * (i % 2 == 0), 0.16, 0.48)
    E(236 * BAR + i * E8, 'glockenspiel', q + 12, 1.0, 0.22, 0.22, 0.42)
E(236 * BAR + 2 * BEAT, 'snare', 'roll', 0.8, 0.40, 0.08, 0.44)

# ====================================================================== scene 6 (bars 237-276): 1980s - the machine gets a screen (D)
for si in range(237, 277):
    t0 = si * BAR
    nm = P_80S[(si - 237) % 8] if si < 276 else 'A7'
    if 237 <= si < 245:
        stride(si, nm, TR, lh='piano', g=0.42, v=0.40, bass='electric_bass', bg=0.72, bv=0.56, uke=False)
        perc(si, 'half', 1.0); pad(si, nm, TR, 'organ', 0.20, 0.26, notes=(1, 2), pan=0.10); gtr(si, nm, TR, 0.30, 0.26)
    elif 245 <= si < 253:
        stride(si, nm, TR, lh='piano', g=0.50, v=0.44, bass='electric_bass', bg=0.76, bv=0.58, uke=False, pickup=(si % 2 == 1))
        perc(si, 'kit80', 0.90); pad(si, nm, TR, 'organ', 0.18, 0.22, notes=(1, 2), pan=0.10); gtr(si, nm, TR)
    elif 253 <= si < 261:
        stride(si, nm, TR, lh='piano', g=0.52, v=0.46, bass='electric_bass', bg=0.78, bv=0.60, uke=False, pickup=(si % 2 == 1))
        perc(si, 'kit80', 1.0); pad(si, nm, TR, 'organ', 0.18, 0.22, notes=(1, 2), pan=0.10); gtr(si, nm, TR); tamb(si, 0.40)
    elif 261 <= si < 269:
        stride(si, nm, TR, lh='piano', g=0.50, v=0.44, bass='electric_bass', bg=0.76, bv=0.58, uke=False, pickup=(si % 2 == 1))
        perc(si, 'kit80', 0.96); pad(si, nm, TR, 'organ', 0.18, 0.22, notes=(1, 2), pan=0.10); gtr(si, nm, TR, 0.34, 0.28); tamb(si, 0.38)
    elif 269 <= si < 276:
        stride(si, nm, TR, lh='piano', g=0.52, v=0.46, bass='electric_bass', bg=0.78, bv=0.60, uke=False, pickup=(si % 2 == 1))
        perc(si, 'kit80', 1.0); pad(si, nm, TR, 'organ', 0.20, 0.24, notes=(1, 2), pan=0.10); gtr(si, nm, TR); tamb(si, 0.42)
    else:
        stride(si, nm, TR, lh='piano', g=0.52, v=0.46, bass='electric_bass', bg=0.78, bv=0.60, uke=False, pickup=True)
        perc(si, 'kit80', 1.0); pad(si, nm, TR, 'organ', 0.20, 0.24, notes=(1, 2), pan=0.10)
    if si == 237:
        arp_mel(237, pn(P_80S, 237, 237, 4), TR, 'vibraphone', vel=0.34, gain=0.48, octave=12, pat=PAT_LYR, dur=0.30, glock=False)
    if si == 241:
        arp_mel(241, pn(P_80S, 237, 241, 4), TR, 'vibraphone', vel=0.32, gain=0.46, octave=12, pat=PAT_RUN, dur=0.28, glock=True)
    if si == 245:
        arp_mel(245, pn(P_80S, 237, 245, 4), TR, 'glockenspiel', vel=0.30, gain=0.44, octave=12, pat=PAT_RUN, dur=0.28)
    if si == 249:
        arp_mel(249, pn(P_80S, 237, 249, 4), TR, 'tenor_sax', vel=0.38, gain=0.50, octave=0, pat=PAT_LYR, dur=0.28, glock=True)
    if si in (253, 257):
        riff(si, TR, 'tenor_sax', vel=0.42, gain=0.52, dur=0.28, double=('trumpet', 0.24, 0.32, 0.16, 0.42), glock=True)
    if si == 261:
        arp_mel(261, pn(P_80S, 237, 261, 4), TR, 'electric_guitar', vel=0.32, gain=0.46, octave=12, pat=PAT_RUN, dur=0.24)
        arp_mel(261, pn(P_80S, 237, 261, 4), TR, 'vibraphone', vel=0.28, gain=0.42, octave=12, pat=PAT_LYR, dur=0.30)
    if si == 265:
        arp_mel(265, pn(P_80S, 237, 265, 4), TR, 'vibraphone', vel=0.34, gain=0.46, octave=12, pat=PAT_RUN, dur=0.28, glock=True)
        arp_mel(265, pn(P_80S, 237, 265, 4), TR, 'tenor_sax', vel=0.34, gain=0.46, octave=0, pat=PAT_LYR, dur=0.28)
    if si == 269:
        riff(269, TR, 'tenor_sax', vel=0.44, gain=0.52, dur=0.28, double=('trumpet', 0.24, 0.34, 0.16, 0.44), glock=True)
    if si == 273:
        arp_mel(273, pn(P_80S, 237, 273, 3), TR, 'tenor_sax', vel=0.42, gain=0.52, octave=0, pat=PAT_RUN, dur=0.28, glock=True)
# bar 276: A7 turnaround in D
E(276 * BAR, 'electric_bass', 47, 0.36, 0.62, -0.04, 0.80); E(276 * BAR + BEAT, 'electric_bass', 47, 0.36, 0.60, -0.04, 0.80)
E(276 * BAR + 2 * BEAT, 'electric_bass', 49, 0.36, 0.62, -0.04, 0.80); E(276 * BAR + 3 * BEAT, 'electric_bass', 52, 0.36, 0.64, -0.04, 0.80)
for i, q in enumerate([69, 73, 76, 79, 81, 85, 88, 91]):
    E(276 * BAR + i * E8, 'trumpet', q, 0.22, 0.44 + 0.04 * (i % 2 == 0), 0.16, 0.48)
    E(276 * BAR + i * E8, 'glockenspiel', q + 12, 1.0, 0.22, 0.22, 0.42)
E(276 * BAR + 2 * BEAT, 'snare', 'roll', 0.8, 0.40, 0.08, 0.44)

# ====================================================================== scene 7 (bars 277-307): why it still works (full ensemble, D)
for si in range(277, 308):
    t0 = si * BAR
    if 277 <= si < 285: nm = P_FIN[(si - 277) % 8]
    elif 285 <= si < 293: nm = P_FIN[(si - 285) % 8]
    elif 293 <= si < 301: nm = P_1924[(si - 293) % 8]
    elif 301 <= si < 307: nm = P_FIN[(si - 301) % 8]
    else: nm = 'A7'
    if 277 <= si < 285:
        stride(si, nm, TR, lh='piano', g=0.54, v=0.48, bg=0.80, bv=0.60, pickup=(si % 2 == 1))
        perc(si, 'kit', 0.95); tamb(si, 0.42)
        pad(si, nm, TR, 'violins', 0.22, 0.32, notes=(1, 2), pan=0.18); pad(si, nm, TR, 'cellos', 0.22, 0.32, notes=(1, 2), pan=-0.15)
    elif 285 <= si < 293:
        stride(si, nm, TR, lh='piano', g=0.54, v=0.48, bg=0.80, bv=0.60, pickup=(si % 2 == 1), tuba_g=0.30)
        perc(si, 'kit', 1.0); tamb(si, 0.44)
        pad(si, nm, TR, 'violins', 0.22, 0.32, notes=(1, 2), pan=0.18); pad(si, nm, TR, 'cellos', 0.22, 0.32, notes=(1, 2), pan=-0.15)
    elif 293 <= si < 301:
        stride(si, nm, TR, lh='piano', g=0.50, v=0.44, bg=0.76, bv=0.56, pickup=(si % 2 == 1))
        perc(si, 'snare', 0.92); pad(si, nm, TR, 'violas', 0.20, 0.30, notes=(1, 2), pan=0.10)
        harp_arp(si, nm, TR, vel=0.24, gain=0.34)
    elif 301 <= si < 307:
        stride(si, nm, TR, lh='piano', g=0.56, v=0.50, bg=0.82, bv=0.62, pickup=(si % 2 == 1), tuba_g=0.32)
        perc(si, 'kit', 1.0); tamb(si, 0.46)
        pad(si, nm, TR, 'violins', 0.24, 0.34, notes=(1, 2), pan=0.18); pad(si, nm, TR, 'cellos', 0.22, 0.32, notes=(1, 2), pan=-0.15)
    else:
        stride(si, nm, TR, lh='piano', g=0.56, v=0.50, bg=0.82, bv=0.62, pickup=True, tuba_g=0.32)
        perc(si, 'kit', 1.0)
    if si in (277, 281):
        riff(si, TR, 'clarinet', vel=0.44, gain=0.54, double=('violins', 0.5, 0.22, 0.16, 0.30), glock=True)
    if si in (285, 289):
        riff(si, TR, 'trumpet', vel=0.42, gain=0.52, dur=0.26, double=('clarinet', 0.24, 0.32, -0.10, 0.44), glock=True)
    if si in (293, 297):
        riff(si, TR, 'flute', vel=0.40, gain=0.50, dur=0.28, double=('violins', 0.5, 0.22, 0.16, 0.30), glock=True)
    if si == 301:
        riff(301, TR, 'trumpet', vel=0.44, gain=0.52, dur=0.26, double=('clarinet', 0.24, 0.34, -0.10, 0.44), glock=True)
    if si == 305:
        arp_mel(305, ['G', 'G'], TR, 'trumpet', vel=0.42, gain=0.50, octave=0, pat=PAT_RUN, glock=True)
        arp_mel(305, ['G', 'G'], TR, 'clarinet', vel=0.38, gain=0.48, octave=12, pat=PAT_LYR)
        E(305 * BAR + 2 * BEAT, 'snare', 'roll', 0.75, 0.36, 0.08, 0.42)
# bar 307: A7 turnaround in D, bass walk to D
E(307 * BAR, 'jazz_bass', 45, 0.36, 0.62, -0.04, 0.82); E(307 * BAR + BEAT, 'jazz_bass', 47, 0.36, 0.62, -0.04, 0.82)
E(307 * BAR + 2 * BEAT, 'jazz_bass', 49, 0.36, 0.64, -0.04, 0.82); E(307 * BAR + 3 * BEAT, 'jazz_bass', 50, 0.36, 0.66, -0.04, 0.82)
for i, q in enumerate([69, 73, 76, 79, 81, 85, 88, 91]):
    E(307 * BAR + i * E8, 'trumpet', q, 0.22, 0.46 + 0.04 * (i % 2 == 0), 0.16, 0.50)
    E(307 * BAR + i * E8, 'glockenspiel', q + 12, 1.0, 0.22, 0.22, 0.42)
E(307 * BAR + 2 * BEAT, 'snare', 'roll', 0.8, 0.40, 0.08, 0.44)

# ====================================================================== scene 8 (bars 308-321): one little ball / end card (D)
for si in range(308, 321):
    nm = P_FIN[(si - 308) % 8] if si < 320 else 'A7'
    t0 = si * BAR
    if si < 320:
        stride(si, nm, TR, lh='piano', g=0.56, v=0.50, bg=0.82, bv=0.62, pickup=(si % 2 == 1), tuba_g=0.34)
        perc(si, 'kit', 1.0); tamb(si, 0.46)
        pad(si, nm, TR, 'violins', 0.24, 0.34, notes=(1, 2), pan=0.18); pad(si, nm, TR, 'cellos', 0.24, 0.34, notes=(1, 2), pan=-0.15)
    if si in (308, 312, 316):
        riff(si, TR, 'trumpet', vel=0.44, gain=0.52, dur=0.26, double=('clarinet', 0.24, 0.34, -0.10, 0.44), glock=True)
    if si == 308:
        E(t0, 'crash', None, 0.3, 0.40, -0.1, 0.44); E(t0, 'bass_drum', None, 0.4, 0.42, 0.0, 0.46)
# bar 320 (512.0 - 513.6): cadence, dominant A7 in D, snare roll and rising brass
E(320 * BAR, 'jazz_bass', 45, 0.36, 0.64, -0.04, 0.82); E(320 * BAR + BEAT, 'jazz_bass', 45, 0.36, 0.62, -0.04, 0.82)
E(320 * BAR + 2 * BEAT, 'jazz_bass', 47, 0.36, 0.64, -0.04, 0.82); E(320 * BAR + 3 * BEAT, 'jazz_bass', 49, 0.36, 0.66, -0.04, 0.82)
for i, q in enumerate([69, 73, 76, 79, 81, 85, 88, 91]):
    E(320 * BAR + i * E8, 'trumpet', q, 0.22, 0.46 + 0.04 * (i % 2 == 0), 0.16, 0.50)
    E(320 * BAR + i * E8, 'clarinet', q, 0.22, 0.42, -0.10, 0.48)
    E(320 * BAR + i * E8, 'glockenspiel', q + 12, 1.0, 0.22, 0.22, 0.42)
E(320 * BAR + 2 * BEAT, 'snare', 'roll', 0.8, 0.44, 0.08, 0.46)
# bar 321 = 513.6 s: the last big D chord, ringing out to 519.57
TF = 321 * BAR
for j, q in enumerate([62, 66, 69, 74, 78, 81]):
    E(TF + j * 0.022, 'piano', q, 3.2, 0.62, -0.15 + 0.05 * j, 0.56)
E(TF, 'piano', 50, 3.2, 0.60, -0.2, 0.58); E(TF, 'piano', 38, 3.2, 0.60, -0.2, 0.56)
E(TF, 'jazz_bass', 38, 3.0, 0.62, -0.04, 0.82); E(TF, 'tuba', 50, 3.0, 0.50, 0.06, 0.46)
for j, q in enumerate([62, 66, 69, 74, 78, 81, 86, 90]):
    E(TF + 0.04 + j * 0.03, 'harp', q, 2.8, 0.34, 0.26 - 0.03 * j, 0.42)
for j, q in enumerate([74, 78, 81, 86]):
    E(TF + j * 0.02, 'trumpet', q, 2.4, 0.44, 0.14 + 0.03 * j, 0.46)
E(TF, 'clarinet', 74, 2.6, 0.42, -0.10, 0.46)
for j, q in enumerate([66, 69, 74]):
    E(TF, 'violins', q, 3.2, 0.28, 0.18 - 0.04 * j, 0.34); E(TF, 'cellos', q - 12, 3.2, 0.26, -0.15, 0.34)
E(TF, 'crash', None, 0.4, 0.46, -0.1, 0.46); E(TF, 'bass_drum', None, 0.4, 0.46, 0.0, 0.48)
E(TF, 'triangle', 'open', 0.2, 0.30, 0.24, 0.40)
for i, (dt, q, v) in enumerate([(0.04, 86, 0.32), (0.12, 90, 0.32), (0.20, 93, 0.34), (0.28, 98, 0.36),
                                (0.90, 98, 0.26), (1.45, 93, 0.24), (2.00, 98, 0.22), (2.70, 90, 0.20), (3.40, 93, 0.16), (4.20, 98, 0.12)]):
    E(TF + dt, 'glockenspiel', q, 1.6, v, 0.22, 0.44)

# ---- render score
S.seed(11)
music = S.render(ev, dur=FULL + 2.5, master=False)
music = S.room(music, size=0.30, mix=0.15)
music = music[:N] if len(music) >= N else np.vstack([music, np.zeros((N - len(music), 2))])
music *= np.clip((FULL + 0.30 - tt) / 1.0, 0, 1)[:, None] ** 1.2      # the last chord rings, then goes

# ====================================================================== mix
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
fade = np.clip((N - np.arange(N)) / (1.2 * SR), 0, 1)
mix *= fade[:, None]
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
print('score events', len(ev), '| mix', mix.shape, 'peak', round(float(np.abs(mix).max()), 3),
      '| voice vs music (speaking) dB', round(db(voice.mean(1)[on]) - db(music.mean(1)[on]), 1),
      '| voice vs music (gaps) dB', round(db(voice.mean(1)[on]) - db(music.mean(1)[speak < 0.01]), 1))
