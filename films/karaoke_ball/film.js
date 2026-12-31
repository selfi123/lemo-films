// =====================================================================
// "Follow the Ball! — Why Karaoke Has a Bouncing Ball"
// A picture-book documentary, 1920 x 1080, 24 fps.
// 9 chapters told over 40 hand-inked illustrations, with code-drawn
// lyric boards, karaoke screens, chapter cards and an end-card timeline.
// Pure function of t (window.render(t)), reads window.TIMELINE.
// =====================================================================
const PICT = { x: 210, y: 56, w: 1500, h: 844 };
const CUT = 0.42;                     // page-turn wipe length (s)
const CHAR = '#2a2420';
const FONT_SUB = 'CB', SUB_SIZE = 48;

// ---------------------------------------------------------------------
// art
// ---------------------------------------------------------------------
const ART_FILES = ['s0_crowd', 's0_room', 's1_cartunes', 's1_cinema', 's1_palace', 's1_pianist', 's1_rotoscope', 's1_studio',
  's2_bonnie', 's2_chorus', 's2_confused', 's2_draw', 's3_dog', 's3_filmstrip', 's3_jazz', 's3_record', 's3_reels',
  's3_screensongs', 's3_screensongs2', 's4_japanbar', 's4_miller', 's4_mitch', 's4_tv', 's5_bars', 's5_businessman',
  's5_drummer', 's5_empty', 's5_karaokebar', 's5_machine', 's5_singer', 's5_think', 's6_book', 's6_booth', 's6_home',
  's6_tech', 's7_conductor', 's7_crowd', 's7_kid', 's7_shy', 's8_twoeras'];
const ART = {};

// ---------------------------------------------------------------------
// small geometry / layout helpers
// ---------------------------------------------------------------------
function rrPath(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function rrFill(x, y, w, h, r, col) { ctx.save(); ctx.fillStyle = col; rrPath(ctx, x, y, w, h, r); ctx.fill(); ctx.restore(); }

function densify(P, step, closed) {
  const out = [], n = P.length, m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const a = P[i], b = P[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(d / step));
    for (let j = 0; j < k; j++) out.push([lerp(a[0], b[0], j / k), lerp(a[1], b[1], j / k)]);
  }
  if (!closed) out.push(P[n - 1]);
  return out;
}
function rectPts(x, y, w, h, r) {
  const P = [], cs = [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]];
  for (const [cx, cy, a0] of cs) for (let k = 0; k <= 4; k++) { const a = a0 + (Math.PI / 2) * k / 4; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return densify(P, 26, true);
}
function rectOf(r) { return { x: r[0] * PICT.w, y: r[1] * PICT.h, w: (r[2] - r[0]) * PICT.w, h: (r[3] - r[1]) * PICT.h }; }

function lineW(line, font, size) {
  const ws = line.split(' ');
  return ws.reduce((a, w) => a + measure(w, font, size).w, 0) + size * 0.30 * (ws.length - 1);
}
function fitLines(lines, maxW, maxH, font) {
  let w100 = 0; for (const ln of lines) w100 = Math.max(w100, lineW(ln, font, 100));
  const sizeW = 100 * maxW / Math.max(1, w100);
  const sizeH = maxH / ((lines.length - 1) * 1.3 + 1.18);
  return Math.max(20, Math.min(sizeW, sizeH) * 0.96);
}
function soundWaveLine(x0, x1, y, amp, lam, t, ph, col, w, seed, alpha = 1, p = 1) {
  const P = [], n = Math.max(8, Math.ceil((x1 - x0) / 12));
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = lerp(x0, x1, u), env = 0.55 + 0.45 * Math.sin(u * Math.PI * 3 + ph + t * 1.7);
    P.push([x, y + amp * env * Math.sin((x - x0) / lam * TAU + t * 2.6 + ph)]);
  }
  ink(P, { w, col, alpha, seed, wob: 0.5, p });
}

// ---------------------------------------------------------------------
// karaoke fill engine: word-by-word colour sweep
// ---------------------------------------------------------------------
function syl(w) {
  let s = w.toLowerCase().replace(/[^a-z]/g, '');
  let g = (s.match(/[aeiouy]+/g) || []).length;
  if (g > 1 && /e$/.test(s) && !/[^aeiouy]le$/.test(s)) g -= 1;     // silent e
  return Math.max(1, g);
}
function karaokeState(time, verses, size, opt) {
  const gap = opt.gap ?? 0.08, hold = opt.hold ?? 1.05, pre = opt.pre ?? 0.2, base = opt.base ?? 0.26, perSyl = opt.perSyl ?? 0.22;
  const lineH = size * 1.32;
  const V = verses.map(lines => {
    const words = lyricLayout(0, 0, size, lineH, lines, 'PM');
    let t = 0; const tw = [];
    words.forEach((W, i) => {
      const lastOfLine = i === words.length - 1 || words[i + 1].li !== W.li;
      const d = base + perSyl * syl(W.w) + (i === words.length - 1 ? 0.28 : 0);
      tw.push({ ws: t, we: t + d, d }); t += d + gap;
    });
    return { lines, words, tw, dur: t - gap + hold };
  });
  const cycle = V.reduce((a, v) => a + v.dur, 0) + pre;
  let tt = ((time % cycle) + cycle) % cycle - pre;
  let vi = 0;
  if (tt < 0) { vi = 0; } else { while (vi < V.length - 1 && tt >= V[vi].dur) { tt -= V[vi].dur; vi++; } }
  const v = V[vi];
  const words = v.words.map((W, i) => {
    const T = v.tw[i], prog = tt < 0 ? 0 : clamp((tt - T.ws) / T.d);
    return { w: W.w, x: W.x, x0: W.x0, x1: W.x1, y: W.y, li: W.li, prog, active: tt >= T.ws - 0.02 && tt < T.we + 0.08 };
  });
  return { vi, nVerses: V.length, words, lines: v.lines, tt, dur: v.dur, cycle };
}
function drawFillLines(cx, y0, size, lineH, st, opt) {
  ctx.save(); ctx.translate(cx, y0);
  for (const W of st.words) {
    writeText(W.w, W.x, W.y, { font: 'PM', size, align: 'center', col: opt.baseCol, p: 1 });
    if (W.prog > 0) {
      ctx.save(); ctx.beginPath(); ctx.rect(W.x0 - 8, W.y - size * 1.12, (W.x1 - W.x0 + 16) * W.prog + 2, size * 1.6); ctx.clip();
      writeText(W.w, W.x, W.y, { font: 'PM', size, align: 'center', col: opt.fillCol, p: 1 });
      ctx.restore();
    }
  }
  const act = st.words.find(W => W.prog > 0 && W.prog < 1) || st.words.find(W => W.active);
  if (act) {
    const p = act.prog > 0 && act.prog < 1 ? act.prog : 0;
    if (opt.ball) {
      const bx = lerp(act.x0, act.x1, clamp(p, 0.06, 0.94));
      const by = act.y - size * 1.10 - Math.max(26, size * 0.30) - Math.abs(Math.sin(p * Math.PI * 2)) * size * 0.14;
      drawBall(bx, by, Math.max(10, size * 0.17), 0.16 * Math.sin(p * Math.PI * 2), 600, 1, 0);
    } else if (p > 0) {
      ctx.save(); ctx.fillStyle = opt.dotCol ?? GOLD; ctx.beginPath(); ctx.arc(lerp(act.x0, act.x1, p), act.y + size * 0.26, Math.max(4, size * 0.06), 0, TAU); ctx.fill(); ctx.restore();
    }
  }
  // verse pips
  if (opt.pips) {
    const y = opt.pipsY ?? PICT.h - 58, n = st.nVerses, sp = 36, x0 = cx - (n - 1) * sp / 2 - cx;
    for (let i = 0; i < n; i++) {
      const on = i <= st.vi;
      ctx.save(); ctx.translate(x0 + i * sp, y); ctx.fillStyle = on ? ACC : 'rgba(251,243,226,0.28)';
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.fill(); ctx.restore();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------
// overlay pieces (all in panel-local coordinates, 1500 x 844)
// ---------------------------------------------------------------------
function drawSlide(o, ts) {
  const R = rectOf(o.r), rad = Math.max(6, Math.min(14, R.w * 0.03));
  ctx.save();
  rrFill(R.x, R.y, R.w, R.h, rad, o.bg ?? 'rgba(251,245,232,0.96)');
  // projection glow + flicker in the first half-second
  if (ts - o.t0 < 0.55) { ctx.save(); ctx.globalAlpha *= 0.32 * (1 - (ts - o.t0) / 0.55) * (0.5 + 0.5 * Math.sin((ts - o.t0) * 80)); ctx.fillStyle = INK; rrPath(ctx, R.x, R.y, R.w, R.h, rad); ctx.fill(); ctx.restore(); }
  const pad = Math.max(6, R.w * 0.024);
  ink(rectPts(R.x + pad, R.y + pad, R.w - 2 * pad, R.h - 2 * pad, 8), { raw: true, w: Math.max(2.2, R.w * 0.007), col: o.ink ?? INK, seed: 131 + (o.seed || 0), wob: 0.5, alpha: 0.5 });
  const iw = R.w - 2 * pad - 14, ih = R.h - 2 * pad - 14;
  let size = fitLines(o.lines, iw, ih, o.font ?? 'PM');
  if (o.maxSize) size = Math.min(size, o.maxSize);
  const lineH = size * 1.30;
  const y0 = R.y + R.h / 2 - (o.lines.length - 1) * lineH / 2 + size * 0.32;
  const words = lyricLayout(R.x + R.w / 2, y0, size, lineH, o.lines, o.font ?? 'PM');
  const lit = o.lit ?? INK, dim = o.dim ?? 'rgba(59,48,42,0.32)';
  if (o.ball) {
    const beat = o.beat ?? 0.55, intro = 0.5, cycle = intro + words.length * beat + (o.pause ?? 1.3);
    const tt = ((ts - o.t0) % cycle + cycle) % cycle;
    drawLyric(tt, words, { size, t0: intro, beat, hl: o.hl ?? 'underline', lit, dim, ulCol: o.ulCol ?? ACC, r: Math.max(7, size * 0.24), hopH: size * 0.52, topY: R.y - 170 });
  } else {
    const p = clamp((ts - o.t0) / 0.4);
    words.forEach(W => writeText(W.w, W.x, W.y, { font: o.font ?? 'PM', size, align: 'center', col: lit, p: 1, alpha: p }));
  }
  ctx.restore();
}

function drawFill(o, ts) {
  const R = rectOf(o.r), rad = Math.min(18, R.w * 0.055);
  ctx.save();
  const g = ctx.createRadialGradient(R.x + R.w * 0.42, R.y + R.h * 0.40, 8, R.x + R.w / 2, R.y + R.h / 2, Math.max(R.w, R.h) * 0.78);
  g.addColorStop(0, '#2b393c'); g.addColorStop(0.65, '#1b2426'); g.addColorStop(1, '#0f1416');
  rrFill(R.x, R.y, R.w, R.h, rad, g);
  ctx.save(); rrPath(ctx, R.x, R.y, R.w, R.h, rad); ctx.clip();
  // scanline glint rolling down the glass
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(R.x, R.y + ((ts * 46) % (R.h + 60)) - 30, R.w, 18);
  // verses: the film's own little song, two lines at a time
  const verses = o.verses ?? [LYR_LINES.slice(0, 2), LYR_LINES.slice(2, 4)];
  let size = Math.min(fitLines(verses[0], R.w * 0.86, R.h * 0.50, 'PM'), o.maxSize ?? 132);
  const lineH = size * 1.32;
  const st = karaokeState(ts - o.t0 - (o.delay ?? 0), verses, size, { base: 0.30, perSyl: 0.24, hold: 1.0, gap: 0.10 });
  const y0 = R.y + R.h * 0.50 - lineH / 2 + size * 0.34;
  const fade = clamp((st.tt + 0.3) / 0.25);
  ctx.globalAlpha *= fade;
  drawFillLines(R.x + R.w / 2, y0, size, lineH, st, { baseCol: 'rgba(251,243,226,0.30)', fillCol: GOLD, dotCol: GOLD, ball: !!o.ball });
  ctx.restore();
  // glass edge
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = Math.max(3, R.w * 0.012); rrPath(ctx, R.x, R.y, R.w, R.h, rad); ctx.stroke();
  ctx.restore();
}

function drawTag(o, ts) {
  const p = clamp((ts - o.t0) / 0.26); if (p <= 0) return;
  const out = clamp((o.t1 - ts) / 0.25); if (out <= 0) return;
  const x = o.x ?? 60, y = o.y ?? (PICT.h - 196);
  const sub = o.sub || '';
  let w = Math.max(measure(o.text, 'PM', 56).w, sub ? measure(sub, 'CM', 42).w : 0) + 70;
  w = Math.min(o.w ?? w, PICT.w - x - 30); w = Math.max(w, 220);
  const h = sub ? 140 : 92;
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot ?? -0.028); const s = eback(p); ctx.scale(s, s); ctx.globalAlpha *= out * clamp(p * 2);
  ctx.save(); ctx.shadowColor = 'rgba(30,20,10,0.38)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8; rrFill(0, 0, w, h, 12, CREAM); ctx.restore();
  ink(rectPts(0, 0, w, h, 12), { raw: true, w: 4.0, col: INK, seed: 55 + (o.seed || 0), wob: 0.6, alpha: 0.8 });
  writeText(o.text, 32, sub ? 64 : 65, { font: 'PM', size: 56, col: INK, p: 1, fitW: w - 64 });
  if (sub) writeText(sub, 34, 116, { font: 'CM', size: 42, col: ACC_DK, p: 1, fitW: w - 64 });
  drawBall(w - 2, 2, 15, 0.1, 77, 1, 0);
  ctx.restore();
}

function drawBubble(o, ts) {
  const p = clamp((ts - o.t0) / 0.26); if (p <= 0) return;
  const out = clamp((o.t1 - ts) / 0.2); if (out <= 0) return;
  const w = o.w ?? 560, h = o.h ?? 205, tx = o.tx ?? w * 0.68, ty = o.ty ?? h + 78;
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot ?? -0.018); const s = eback(p); ctx.scale(s, s); ctx.globalAlpha *= out * clamp(p * 2);
  ctx.save(); ctx.shadowColor = 'rgba(30,20,10,0.30)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6; ctx.fillStyle = CREAM;
  ctx.beginPath(); ctx.moveTo(tx - 34, h - 14); ctx.lineTo(tx + 4, ty); ctx.lineTo(tx + 30, h - 12); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.roundRect(0, 0, w, h, 48); ctx.fill(); ctx.restore();
  ink(ell(w / 2, h / 2, w / 2 - 2, h / 2 - 2, 0, 0, TAU, 44), { w: 5.2, col: INK, seed: 61, wob: 0.7 });
  ink([[tx - 30, h - 12], [tx + 4, ty - 8], [tx + 27, h - 10]], { w: 5.2, col: INK, seed: 62, wob: 0.5 });
  const lines = o.lines, size = o.size ?? 46, lineH = size * 1.24;
  const y0 = h / 2 - (lines.length - 1) * lineH / 2 + size * 0.32;
  lines.forEach((ln, i) => writeText(ln, w / 2, y0 + i * lineH, { font: 'PM', size, align: 'center', col: INK, p: 1, fitW: w - 76 }));
  ctx.restore();
}

function drawNoteCard(o, ts) {
  const p = clamp((ts - o.t0) / 0.3); if (p <= 0) return;
  const out = clamp((o.t1 - ts) / 0.25); if (out <= 0) return;
  const w = o.w ?? 720, h = 2 * 76 + 46;
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot ?? -0.024); const s = eback(p); ctx.scale(s, s); ctx.globalAlpha *= out * clamp(p * 2);
  ctx.save(); ctx.shadowColor = 'rgba(20,14,8,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8; rrFill(0, 0, w, h, 14, CREAM); ctx.restore();
  ink(rectPts(0, 0, w, h, 14), { raw: true, w: 4.5, col: INK, seed: 57, wob: 0.6, alpha: 0.85 });
  writeText(o.lines[0], 36, 90, { font: 'PM', size: 56, col: INK, p: 1, fitW: w - 72 });
  writeText(o.lines[1], 36, 166, { font: 'PM', size: 56, col: ACC_DK, p: 1, fitW: w - 72 });
  ctx.restore();
}

function drawDots(o, ts) {
  const n = o.n ?? 11, step = o.step ?? 0.2;
  for (let i = 0; i < n; i++) {
    const t0 = o.t0 + i * step; if (ts < t0) continue;
    const x = PICT.w * (0.07 + hash(i * 31 + 7) * 0.72);
    const y = PICT.h * (0.34 + hash(i * 19 + 3) * 0.46);
    const u = clamp((ts - t0) / 0.34), s = eback(u);
    ctx.save(); ctx.globalAlpha *= (1 - u) * 0.85; ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 16 + 40 * u, 0, TAU); ctx.stroke(); ctx.restore();
    drawBall(x, y, 18 * s, 0.2 * Math.sin(u * Math.PI), 800 + i, 1, 0);
  }
}

function drawStrip(o, ts) {
  const H0 = o.h ?? 190, y0 = PICT.h - H0 - 8;
  ctx.save();
  rrFill(14, y0, PICT.w - 28, H0, 16, 'rgba(251,243,226,0.94)');
  ink(rectPts(14, y0, PICT.w - 28, H0, 16), { raw: true, w: 4.0, col: INK, seed: 58, wob: 0.6, alpha: 0.65 });
  const lines = o.lines;
  const size = Math.min(fitLines(lines, PICT.w - 160, H0 - 50, 'PM'), 62);
  const lineH = size * 1.24;
  const yy = y0 + H0 / 2 - (lines.length - 1) * lineH / 2 + size * 0.33;
  const words = lyricLayout(PICT.w / 2, yy, size, lineH, lines, 'PM');
  const beat = o.beat ?? 0.52, intro = 0.5, cycle = intro + words.length * beat + 1.25;
  const tt = (((ts - o.t0) % cycle) + cycle) % cycle;
  drawLyric(tt, words, { size, t0: intro, beat, hl: 'block', lit: INK, curCol: CREAM, dim: 'rgba(59,48,42,0.36)', blockCol: ACC, blockAlpha: 1, r: Math.max(8, size * 0.25), hopH: size * 0.62, topY: y0 - 130 });
  ctx.restore();
}

function drawOverlay(o, ts) {
  if (ts < o.t0 || ts >= o.t1) return;
  const big = { ...o, r: o.r ? [o.r[0], o.r[1], o.r[2], o.r[3]] : null };
  switch (o.type) {
    case 'slide': drawSlide(o, ts); break;
    case 'fill': drawFill(o, ts); break;
    case 'tag': drawTag(o, ts); break;
    case 'bubble': drawBubble(o, ts); break;
    case 'notecard': drawNoteCard(o, ts); break;
    case 'dots': drawDots(o, ts); break;
    case 'strip': drawStrip(o, ts); break;
  }
}

// ---------------------------------------------------------------------
// code-drawn panel pages: the lyric board and the modern karaoke screen
// ---------------------------------------------------------------------
function drawBoard(pt, page) {
  rrFill(0, 0, PICT.w, PICT.h, 12, CHAR);
  for (let i = 0; i < 10; i++) {
    const x = hash(i * 17 + 3) * PICT.w, y = hash(i * 29 + 5) * PICT.h, r = 150 + hash(i + 7) * 230;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, 'rgba(251,243,226,0.05)'); rg.addColorStop(1, 'rgba(251,243,226,0)');
    ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ink(rectPts(28, 28, PICT.w - 56, PICT.h - 56, 10), { raw: true, w: 4.5, col: 'rgba(251,243,226,0.32)', seed: 71, wob: 0.8 });
  const sound = page.board === 'sound';
  writeText(sound ? 'with sound!' : 'Sing along!', 96, 136, { font: 'CB', size: 62, col: GOLD, p: 1, rot: -0.02 });
  if (sound) {
    soundWaveLine(190, 1310, 736, 30, 52, pt, 0.3, GOLD, 5.5, 81, 0.92);
    soundWaveLine(190, 1310, 780, 17, 34, -pt, 1.5, 'rgba(251,243,226,0.5)', 4, 82, 0.9);
    writeText('sound on film', 1310, 800, { font: 'CM', size: 40, col: 'rgba(251,243,226,0.6)', align: 'right', p: 1 });
  }
  const lines = LYR_LINES, size = 104, lineH = sound ? 116 : 127;
  const words = lyricLayout(PICT.w / 2, sound ? 246 : 262, size, lineH, lines, 'PM');
  const beat = 0.55, intro = 0.6, cycle = intro + words.length * beat + 1.35;
  const tt = ((pt % cycle) + cycle) % cycle;
  drawLyric(tt, words, { size, t0: intro, beat, hl: 'underline', lit: CREAM, dim: 'rgba(251,243,226,0.30)', ulCol: GOLD, r: 25, hopH: 56, topY: 16 });
}

function drawKaraokePage(pt, page) {
  rrFill(0, 0, PICT.w, PICT.h, 12, '#1c1714');
  // warm room glow from bottom
  const g = ctx.createLinearGradient(0, 0, 0, PICT.h); g.addColorStop(0, 'rgba(233,182,76,0.10)'); g.addColorStop(0.5, 'rgba(233,182,76,0)'); g.addColorStop(1, 'rgba(224,81,43,0.14)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, PICT.w, PICT.h);
  ink(rectPts(28, 28, PICT.w - 56, PICT.h - 56, 10), { raw: true, w: 4.2, col: 'rgba(251,243,226,0.26)', seed: 72, wob: 0.8 });
  writeText('Sing along', 96, 140, { font: 'CB', size: 62, col: GOLD, p: 1, rot: -0.02 });
  if (page.ball) writeText('with a little helper', PICT.w - 96, 140, { font: 'CM', size: 46, col: 'rgba(251,243,226,0.7)', align: 'right', p: 1 });
  const verses = [LYR_LINES.slice(0, 2), LYR_LINES.slice(2, 4)];
  const size = 132, lineH = size * 1.32;
  const st = karaokeState(pt - 0.3, verses, size, { base: 0.34, perSyl: 0.26, hold: 1.15, gap: 0.10, pre: 0.15 });
  const y0 = 470 - lineH / 2 + size * 0.34;
  ctx.save(); ctx.globalAlpha *= clamp((st.tt + 0.2) / 0.18);
  drawFillLines(PICT.w / 2, y0, size, lineH, st, { baseCol: 'rgba(251,243,226,0.32)', fillCol: ACC, dotCol: GOLD, ball: !!page.ball, pips: true, pipsY: PICT.h - 62 });
  ctx.restore();
  if (!page.ball) drawSoundBars(pt, 300, PICT.h - 78, 900);
}
function drawSoundBars(pt, x, y, w) {
  // a quiet row of five little level bars, like a karaoke machine display
  for (let i = 0; i < 5; i++) {
    const h = 10 + 16 * (0.5 + 0.5 * Math.sin(pt * (2.1 + i * 0.37) + i * 1.3));
    ctx.save(); ctx.fillStyle = 'rgba(251,243,226,0.35)'; ctx.beginPath(); ctx.roundRect(x + i * 16, y - h, 9, h, 3); ctx.fill(); ctx.restore();
  }
}

// ---------------------------------------------------------------------
// chapter cards
// ---------------------------------------------------------------------
const CHAPTERS = [
  null, // scene 0 = opening title card
  { num: '01', kicker: 'Chapter 01', title: 'New York, 1924', teaser: 'Song slides, two brothers, and a brand-new kind of cartoon.' },
  { num: '02', kicker: 'Chapter 02', title: 'The ball', teaser: 'One hop per syllable: the simplest teacher ever drawn.' },
  { num: '03', kicker: 'Chapter 03 — 1926', title: 'Sound on film', teaser: 'The ball learns to talk.' },
  { num: '04', kicker: 'Chapter 04 — 1950s to 1961', title: 'Television', teaser: 'From the picture palace to the living room.' },
  { num: '05', kicker: 'Chapter 05 — 1971', title: 'Kobe, Japan', teaser: 'A drummer, a coin box, and an orchestra that is not there.' },
  { num: '06', kicker: 'Chapter 06 — 1980s', title: 'The machine gets a screen', teaser: 'Words on a television, and a colour moving word to word.' },
  { num: '07', kicker: 'Chapter 07', title: 'Why it still works', teaser: 'A hundred years later, timing is still the hard part.' },
  { num: '08', kicker: 'Chapter 08', title: 'One little ball', teaser: 'From a hand-drawn dot to tonight.' },
];

function hopAcross(t, t0, x0, x1, y, n, step, h, r) {
  // the ball hops n times from x0 to x1, one landing every `step` seconds, starting at t0
  const tEnd = t0 + n * step;
  if (t < t0 - 0.5) return;
  if (t < t0) { // drop in from above onto x0
    const u = clamp((t - (t0 - 0.5)) / 0.5);
    drawBall(x0, lerp(y - 520, y, u * u), r, 0.22 * Math.sin(u * Math.PI), 700, 1, (1 - u) * 0.6);
    return;
  }
  const k = Math.floor((t - t0) / step);
  const u = (t - t0) / step - k;
  if (k >= n) {
    const v = clamp((t - tEnd) / 0.45);
    if (v < 1) drawBall(x1, y - 86 * Math.sin(Math.PI * v), r, 0.26 * Math.sin(Math.PI * v), 700, 1, 0);
    else if (t - tEnd < 0.55) { const w = (t - tEnd - 0.45) / 0.55; drawBall(x1, y - 26 * Math.sin(Math.PI * w), r, 0, 700, 1, 0); }
    else drawBall(x1, y, r, 0, 700, 1, 0);
    return;
  }
  const xa = lerp(x0, x1, k / n), xb = lerp(x0, x1, (k + 1) / n);
  // squash on landing, hop arc, dotted trail
  if (u < 0.24) { drawBall(xa, y, r, -0.34 * Math.exp(-u * 16), 700, 1, 0); return; }
  const e = (u - 0.24) / 0.76;
  for (let j = 1; j <= 3; j++) { const q = e - j * 0.09; if (q <= 0) continue; ctx.save(); ctx.globalAlpha *= 0.42 - j * 0.11; ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(lerp(xa, xb, q), y - h * Math.sin(Math.PI * q), r * (0.24 - j * 0.05), 0, TAU); ctx.fill(); ctx.restore(); }
  drawBall(lerp(xa, xb, e), y - h * Math.sin(Math.PI * e), r, 0.26 * Math.sin(Math.PI * e), 700, 1, 0.5 * Math.sin(Math.PI * e));
}

function drawOpenCard(ts, end) {
  // 0 .. 1.85 s : the film's door
  const t = ts;
  writeText('A hand-drawn history', W / 2, 286, { font: 'CB', size: 66, align: 'center', col: ACC_DK, t, t0: 0.02, d: 0.34 });
  const size = Math.min(196, 196 * 1640 / measure('FOLLOW THE BALL!', 'PM', 196).w);
  const tw = measure('FOLLOW THE BALL!', 'PM', size).w;
  writeText('FOLLOW THE BALL!', W / 2, 560, { font: 'PM', size, align: 'center', col: INK, t, t0: 0.10, d: 0.60 });
  // gold swipe under the title
  const p = clamp((t - 0.55) / 0.38);
  if (p > 0) blob([[W / 2 - tw / 2 - 20, 590], [W / 2 + tw / 2 + 20, 584], [W / 2 + tw / 2 + 10, 622], [W / 2 - tw / 2 - 10, 626]], GOLD, { p, rough: 1.6, alpha: 0.8, seed: 3, ang: 0 });
  writeText('Why karaoke has a bouncing ball', W / 2, 716, { font: 'CB', size: 78, align: 'center', col: INK, t, t0: 0.62, d: 0.42 });
  writeText('a 100-year history', W / 2, 800, { font: 'CM', size: 58, align: 'center', col: INK2, t, t0: 0.86, d: 0.34 });
  // the ball drops onto the left of the title and bounces across it
  hopAcross(t, 0.54, W / 2 - tw / 2 + 40, W / 2 + tw / 2 - 30, 592, 6, 0.205, 96, 26);
}

function drawChapterCard(si, scene, ts, end) {
  const c = CHAPTERS[si];
  // number badge
  const bx = 372, by = 486;
  const bp = clamp(ts / 0.4);
  if (bp > 0) {
    const s = eback(bp);
    ctx.save(); ctx.translate(bx, by); ctx.scale(s, s);
    blob(ell(0, 0, 158, 152, 0, 0, TAU, 26), GOLD, { rough: 2.0, dx: 6, dy: 5, alpha: 0.95, seed: 11 + si, ang: -0.6, p: 1 });
    ink(ell(0, 0, 150, 146, 0, 0, TAU, 30), { w: 8, col: INK, seed: 21 + si, wob: 0.9 });
    writeText(c.num, 0, 52, { font: 'PM', size: 148, align: 'center', col: INK, p: 1, fitW: 230 });
    // two little orbiting dots
    for (const a of [-0.5, 0.5]) { const dx = Math.cos(a) * 178, dy = Math.sin(a) * 172; drawBall(dx, dy, 12, 0, 33 + si, 1, 0); }
    ctx.restore();
  }
  const x0 = 590;
  writeText(c.kicker, x0, 372, { font: 'CB', size: 58, col: ACC_DK, t: ts, t0: 0.12, d: 0.40, fitW: 1180 });
  const tsize = Math.min(168, 168 * 1180 / measure(c.title, 'PM', 168).w);
  const tw = Math.min(1180, measure(c.title, 'PM', tsize).w);
  writeText(c.title, x0, 548, { font: 'PM', size: tsize, col: INK, t: ts, t0: 0.28, d: 0.8 });
  const p = clamp((ts - 0.82) / 0.38);
  if (p > 0) blob([[x0 - 12, 580], [x0 + tw + 14, 572], [x0 + tw + 6, 606], [x0 - 6, 612]], GOLD, { p, rough: 1.7, alpha: 0.85, seed: 31 + si, ang: 0 });
  writeText(c.teaser, x0, 694, { font: 'CB', size: 56, col: INK2, t: ts, t0: 0.98, d: 0.62, fitW: 1180 });
  // the ball bounces under the title along the gold line
  hopAcross(ts, 1.42, x0 + 30, x0 + tw, 606, 5, 0.30, 74, 24);
  // little footer
  ctx.save(); ctx.globalAlpha = 0.7; writeText('Follow the Ball!', 96, H - 52, { font: 'CM', size: 38, col: INK2, p: 1 }); ctx.restore();
}

// ---------------------------------------------------------------------
// end card (full page)
// ---------------------------------------------------------------------
const TL_NODES = [
  { x: 224, yr: '1924', lab: 'Song Car-Tunes' },
  { x: 438, yr: '1925', lab: 'My Bonnie' },
  { x: 648, yr: '1926', lab: 'Sound on film' },
  { x: 860, yr: '1927', lab: 'The Jazz Singer' },
  { x: 1066, yr: '1961', lab: 'Television' },
  { x: 1272, yr: '1971', lab: 'Karaoke' },
  { x: 1482, yr: '1980s', lab: 'Karaoke box' },
  { x: 1694, yr: 'Today', lab: 'Your screen' },
];
function drawEndCard(pt) {
  writeText('That is the whole trick.', W / 2, 122, { font: 'CB', size: 60, align: 'center', col: ACC_DK, t: pt, t0: 0.05, d: 0.45 });
  writeText('One little ball.', W / 2, 292, { font: 'PM', size: 170, align: 'center', col: INK, t: pt, t0: 0.15, d: 0.55 });
  const p = clamp((pt - 0.55) / 0.38);
  if (p > 0) blob([[W / 2 - 470, 322], [W / 2 + 470, 316], [W / 2 + 460, 350], [W / 2 - 460, 354]], GOLD, { p, rough: 1.8, alpha: 0.8, seed: 41, ang: -0.3 });
  writeText('A hundred years of people singing along.', W / 2, 412, { font: 'CB', size: 64, align: 'center', col: INK, t: pt, t0: 0.7, d: 0.5 });
  // timeline: eight stops, one hundred years
  const ly = 626, LN = TL_NODES.length - 1, STEP = 0.40, T_NODE = 1.12;
  const lp = clamp((pt - 0.95) / 0.85);
  if (lp > 0) ink([[196, ly + 2], [560, ly - 2], [1010, ly + 3], [1420, ly - 2], [1728, ly + 2]], { w: 7, col: INK, seed: 51, wob: 0.8, p: eo(lp), alpha: 0.85 });
  TL_NODES.forEach((n, i) => {
    const t0 = T_NODE + i * STEP; if (pt < t0 - 0.05) return;
    const s = eback(clamp((pt - t0 + 0.05) / 0.3));
    ctx.save(); ctx.translate(n.x, ly); ctx.scale(s, s);
    ctx.fillStyle = CREAM; ctx.beginPath(); ctx.arc(0, 0, 16, 0, TAU); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 5.5; ctx.beginPath(); ctx.arc(0, 0, 16, 0, TAU); ctx.stroke();
    ctx.restore();
    writeText(n.yr, n.x, 572, { font: 'PM', size: 52, align: 'center', col: INK, t: pt, t0: t0 + 0.02, d: 0.26, fitW: 196 });
    writeText(n.lab, n.x, 688, { font: 'CM', size: 37, align: 'center', col: INK2, t: pt, t0: t0 + 0.10, d: 0.30, fitW: 198 });
  });
  // the ball hops from 1924 to Today, one hop per stop, then keeps bouncing on Today
  const h0 = T_NODE + STEP;
  if (pt >= h0 - 0.45) {
    if (pt < h0) { const u = clamp((pt - (h0 - 0.45)) / 0.45); drawBall(TL_NODES[0].x, lerp(ly - 420, ly - 38, u * u), 24, 0.2 * Math.sin(u * Math.PI), 710, 1, (1 - u) * 0.5); }
    else {
      const k = Math.floor((pt - h0) / STEP), u = (pt - h0) / STEP - k;
      if (k >= LN) {
        const v = clamp((pt - (h0 + LN * STEP)) / 0.42);
        if (v < 1) drawBall(TL_NODES[LN].x, ly - 38 - 64 * Math.sin(Math.PI * v), 24, 0.24 * Math.sin(Math.PI * v), 710, 1, 0);
        else { const w = (pt - (h0 + LN * STEP) - 0.42) % 0.72 / 0.72; drawBall(TL_NODES[LN].x, ly - 38 - 40 * Math.sin(Math.PI * w), 24, 0.16 * Math.sin(Math.PI * w), 710, 1, 0); }
      } else {
        const xa = TL_NODES[k].x, xb = TL_NODES[k + 1].x, ya = ly - 38;
        if (u < 0.2) drawBall(xa, ya, 24, -0.34 * Math.exp(-u * 16), 710, 1, 0);
        else { const e = (u - 0.2) / 0.8; for (let j = 1; j <= 2; j++) { const q = e - j * 0.1; if (q > 0) { ctx.save(); ctx.globalAlpha *= 0.35 - j * 0.1; ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(lerp(xa, xb, q), ya - 76 * Math.sin(Math.PI * q), 6 - j * 1.4, 0, TAU); ctx.fill(); ctx.restore(); } }
          drawBall(lerp(xa, xb, e), ya - 76 * Math.sin(Math.PI * e), 24, 0.24 * Math.sin(Math.PI * e), 710, 1, 0.45 * Math.sin(Math.PI * e)); }
      }
    }
  }
  // tagline + credit
  writeText('One idea. Hand-drawn. 45 seconds.', W / 2, 790, { font: 'CB', size: 58, align: 'center', col: INK, t: pt, t0: 2.55, d: 0.5 });
  writeText('Made in code · Lemo-Opuscar', W / 2, 850, { font: 'CM', size: 40, align: 'center', col: INK2, t: pt, t0: 2.9, d: 0.5 });
  // a few gold sparkles around the title
  for (let i = 0; i < 6; i++) {
    const a = 0.5 + i * 1.05 + 0.3 * Math.sin(pt * 1.3 + i), rr = 380 + 60 * Math.sin(pt * 1.7 + i * 2.1);
    const x = W / 2 + Math.cos(a) * rr * 1.55, y = 292 + Math.sin(a) * 92; if (pt < 0.9 + i * 0.12) continue;
    star4(x, y, 12 + 5 * Math.sin(pt * 3 + i), GOLD, 0.75);
  }
}
function star4(cx, cy, r, col, alpha = 0.8) {
  ctx.save(); ctx.fillStyle = col; ctx.globalAlpha *= alpha;
  fillPoly(ctx, [[cx, cy - r], [cx + r * 0.3, cy - r * 0.3], [cx + r, cy], [cx + r * 0.3, cy + r * 0.3], [cx, cy + r], [cx - r * 0.3, cy + r * 0.3], [cx - r, cy], [cx - r * 0.3, cy - r * 0.3]]);
  ctx.restore();
}

// ---------------------------------------------------------------------
// the picture page (art panel or code panel, with frame, tape and overlays)
// ---------------------------------------------------------------------
function drawTape(x, y, rot, w) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(233,182,76,0.60)'; rrPath(ctx, -w / 2, -17, w, 34, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(59,48,42,0.32)'; ctx.lineWidth = 2; ctx.setLineDash([7, 5]); rrPath(ctx, -w / 2, -17, w, 34, 3); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(251,243,226,0.28)'; rrPath(ctx, -w / 2 + 5, -12, w * 0.42, 6, 3); ctx.fill();
  ctx.restore();
}

function drawPage(page, ts, sc, si, pi) {
  const pt = ts - page.t0;
  const u = clamp(pt / Math.max(0.01, page.t1 - page.t0));
  const rot = page.rot ?? ((pi % 2 ? 1 : -1) * 0.0034);
  ctx.save();
  ctx.translate(PICT.x + PICT.w / 2, PICT.y + PICT.h / 2); ctx.rotate(rot); ctx.translate(-PICT.w / 2, -PICT.h / 2);
  // shadow
  ctx.save(); ctx.shadowColor = 'rgba(62,44,26,0.38)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 18; rrFill(0, 0, PICT.w, PICT.h, 12, '#e6dac6'); ctx.restore();
  // clipped content
  ctx.save(); rrPath(ctx, 0, 0, PICT.w, PICT.h, 12); ctx.clip();
  ctx.fillStyle = '#efe4d2'; ctx.fillRect(0, 0, PICT.w, PICT.h);
  if (page.board) drawBoard(pt, page);
  else if (page.kind === 'karaoke') drawKaraokePage(pt, page);
  else {
    const img = ART[page.art];
    if (img) {
      const z = lerp(page.z0 ?? 1.035, page.z1 ?? 1.08, u);
      const dir = page.px ?? (pi % 2 ? -1 : 1), py = page.py ?? ((pi >> 1) % 2 ? -1 : 1);
      const dx = dir * 12 * (u - 0.5) * 2, dy = py * 7 * (u - 0.5) * 2;
      ctx.save(); ctx.translate(PICT.w / 2 + dx, PICT.h / 2 + dy); ctx.scale(z, z);
      ctx.drawImage(img, -PICT.w / 2, -PICT.h / 2, PICT.w, PICT.h);
      ctx.restore();
    }
    for (const o of page.ovs || []) drawOverlay(o, ts);
  }
  // soft paper edge inside the frame
  ctx.save(); ctx.strokeStyle = 'rgba(40,28,18,0.25)'; ctx.lineWidth = 10; rrPath(ctx, 0, 0, PICT.w, PICT.h, 12); ctx.stroke(); ctx.restore();
  ctx.restore();
  // tape + ink frame
  drawTape(76, 6, -0.52, 150); drawTape(PICT.w - 80, PICT.h - 6, -0.52 + Math.PI, 150);
  ink(rectPts(0, 0, PICT.w, PICT.h, 12), { raw: true, w: 6.5, col: INK, seed: 7, wob: 0.75 });
  ctx.restore();
  // running header on the paper above the panel
  ctx.save(); ctx.globalAlpha = 0.82;
  writeText('Follow the Ball!', PICT.x + 6, 38, { font: 'CB', size: 32, col: INK2, p: 1 });
  const ch = CHAPTERS[si];
  writeText(ch ? `Chapter ${ch.num} · ${ch.title}` : 'Prologue · The dot', W - PICT.x - 6, 38, { font: 'CB', size: 32, col: INK2, align: 'right', p: 1 });
  ctx.restore();
}

// ---------------------------------------------------------------------
// ragged page-turn wipe
// ---------------------------------------------------------------------
const RAGC = {
  rag: y => 15 * Math.sin(y / 72 + 0.5) + 8 * Math.sin(y / 25 + 1.1) + (vn(y / 13, 4.7) - 0.5) * 15,
  clip(prog) {
    const front = lerp(-140, W + 150, eio(clamp(prog)));
    ctx.save(); ctx.beginPath(); ctx.moveTo(-30, -30); ctx.lineTo(front + RAGC.rag(-30), -30);
    for (let y = 0; y <= H + 20; y += 20) ctx.lineTo(front + RAGC.rag(y), y);
    ctx.lineTo(-30, H + 30); ctx.closePath(); ctx.clip();
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H); ctx.drawImage(paperCv, 0, 0);
    return front;
  },
  edge(front) {
    // shadow ahead of the sheet edge, then the pencil line of the edge
    ctx.save(); ctx.beginPath(); ctx.moveTo(front + RAGC.rag(-30), -30);
    for (let y = 0; y <= H + 20; y += 20) ctx.lineTo(front + RAGC.rag(y), y);
    ctx.lineTo(front + 36 + RAGC.rag(H + 20), H + 20); ctx.lineTo(front + 36 + RAGC.rag(-30), -30); ctx.closePath();
    ctx.fillStyle = 'rgba(70,52,32,0.16)'; ctx.fill(); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.moveTo(front + RAGC.rag(-30), -30);
    for (let y = 0; y <= H + 20; y += 20) ctx.lineTo(front + RAGC.rag(y), y);
    ctx.strokeStyle = 'rgba(70,55,42,0.5)'; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
  },
};
function wipeIn(prog, drawNew) {
  const front = RAGC.clip(prog);
  drawNew();
  ctx.restore();
  RAGC.edge(front);
}

// ---------------------------------------------------------------------
// subtitles (chunked from the timeline's clip texts, proportional timing)
// ---------------------------------------------------------------------
const SUBS = [];
function chunkText(text) {
  const words = text.replace(/\s+/g, ' ').trim().split(' '), sents = []; let cur = [];
  words.forEach(w => { cur.push(w); if (/[.!?]["')\]]?$/.test(w)) { sents.push(cur); cur = []; } });
  if (cur.length) sents.push(cur);
  const out = [];
  for (const s of sents) {
    if (s.length <= 9) { out.push(s.join(' ')); continue; }
    const segs = []; let c = [];
    s.forEach(w => { c.push(w); if (/[,;:]$/.test(w) && c.length >= 4) { segs.push(c); c = []; } });
    if (c.length) segs.push(c);
    for (const g of segs) {
      if (g.length <= 9) { out.push(g.join(' ')); continue; }
      const n = Math.ceil(g.length / 8), per = Math.ceil(g.length / n);
      for (let i = 0; i < g.length; i += per) out.push(g.slice(i, i + per).join(' '));
    }
  }
  return out;
}
function buildSubs() {
  for (const sc of SC) for (const c of sc.clips) {
    const a = sc.start + c.start, b = sc.start + c.end;
    const chunks = chunkText(c.text), tot = chunks.reduce((x, s) => x + s.length, 0);
    let acc = 0;
    for (const s of chunks) {
      const s0 = a + (b - a) * acc / tot; acc += s.length; const s1 = a + (b - a) * acc / tot;
      SUBS.push({ a: s0, b: s1, text: s });
    }
  }
}
function wrapSub(text, maxW, size) {
  mctx.font = `${size}px ${FONT_SUB}`;
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (mctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawSubs(t) {
  for (const c of SUBS) {
    if (t < c.a || t >= c.b - 0.02) continue;
    const fin = clamp((t - c.a) / 0.10), fout = clamp((c.b - 0.02 - t) / 0.10);
    const al = Math.min(fin, fout); if (al <= 0.01) continue;
    let size = SUB_SIZE, lines = wrapSub(c.text, 1480, size);
    if (lines.length > 2) { size = 42; lines = wrapSub(c.text, 1540, size); }
    if (lines.length > 2) { size = 38; lines = wrapSub(c.text, 1620, size); }
    const lh = size * 1.16, padX = 36, padY = 15;
    let tw = 0; mctx.font = `${size}px ${FONT_SUB}`; for (const l of lines) tw = Math.max(tw, mctx.measureText(l).width);
    const w = tw + padX * 2, h = lines.length * lh + padY * 2 - 4;
    const x = (W - w) / 2, y = H - 20 - h + (1 - al) * 8;
    ctx.save(); ctx.globalAlpha *= al;
    ctx.fillStyle = 'rgba(60,45,30,0.16)'; rrPath(ctx, x + 5, y + 7, w, h, 15); ctx.fill();
    ctx.fillStyle = 'rgba(251,247,238,0.955)'; rrPath(ctx, x, y, w, h, 15); ctx.fill();
    ctx.strokeStyle = 'rgba(70,55,42,0.5)'; ctx.lineWidth = 2.2; rrPath(ctx, x, y, w, h, 15); ctx.stroke();
    ctx.fillStyle = '#33291f'; ctx.font = `${size}px ${FONT_SUB}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    lines.forEach((l, i) => ctx.fillText(l, W / 2, y + padY + size * 0.80 + i * lh));
    ctx.restore();
  }
}

// ---------------------------------------------------------------------
// timeline -> pages
// ---------------------------------------------------------------------
const SC = TIMELINE.scenes;
const LYR = LYR_LINES;                                  // the film's own 13-word song
const CR = [0.195, 0.1875, 0.465, 0.5625];              // CRT screen of s6_tech
const HOMETV = [0.195, 0.18, 0.4375, 0.4375];           // living-room TV of s6_home
const ROOMSCR = [0.578, 0.10, 0.848, 0.535];            // karaoke room screen of s0_room
const CINEMASCR = [0.477, 0.104, 0.871, 0.479];         // cinema screen of s1_cinema

const BEAT_TB = 0.55;   // lyric board: one hop per 0.55 s
const BOARD_CYCLE = 0.6 + LYR.join(' ').split(' ').length * BEAT_TB + 1.35;  // 9.1 s

const PAGES = [
  // ---------------- scene 0 : the dot (prologue)
  [
    { art: 's0_room', t0: 1.85, t1: 10.40, ovs: [{ type: 'slide', t0: 2.55, t1: 10.32, r: ROOMSCR, lines: LYR, ball: true, beat: 0.55, bg: 'rgba(251,243,226,0.93)', maxSize: 40 }] },
    { art: 's0_crowd', t0: 10.40, t1: 18.01 },
    { art: 's2_chorus', t0: 18.01, t1: 23.12 },
    { art: 's6_booth', t0: 23.12, t1: 34.70 },
  ],
  // ---------------- scene 1 : New York, 1924
  [
    { art: 's1_palace', t0: 3.65, t1: 7.1 },
    { art: 's1_pianist', t0: 7.1, t1: 9.9 },
    { art: 's1_cinema', t0: 9.9, t1: 30.66, ovs: [{ type: 'slide', t0: 13.35, t1: 30.60, r: CINEMASCR, lines: LYR, ball: false, bg: 'rgba(250,242,226,0.95)', maxSize: 46 }] },
    { art: 's2_confused', t0: 30.66, t1: 39.28 },
    { art: 's1_studio', t0: 39.28, t1: 50.0 },
    { art: 's1_rotoscope', t0: 50.0, t1: 58.65 },
    { art: 's1_cartunes', t0: 58.65, t1: 65.3, ovs: [{ type: 'tag', t0: 59.0, t1: 65.2, text: '1924', sub: 'Song Car-Tunes' }] },
    { art: 's1_cinema', t0: 65.3, t1: 69.57, ovs: [{ type: 'slide', t0: 65.45, t1: 69.55, r: CINEMASCR, lines: LYR, ball: false, bg: 'rgba(250,242,226,0.95)', maxSize: 46 }] },
    { art: 's2_confused', t0: 69.57, t1: 78.0 },
  ],
  // ---------------- scene 2 : the ball
  [
    { art: 's2_confused', t0: 3.45, t1: 9.89 },
    { art: 's2_draw', t0: 9.89, t1: 14.23 },
    { board: 'plain', t0: 14.23, t1: 30.19 },
    { art: 's1_cartunes', t0: 30.19, t1: 37.17 },
    { art: 's2_bonnie', t0: 37.17, t1: 40.67 },
    { art: 's2_bonnie', t0: 40.67, t1: 49.29, z0: 1.06, z1: 1.12, ovs: [{ type: 'tag', t0: 40.95, t1: 49.15, text: '1925', sub: 'My Bonnie Lies Over the Ocean' }] },
    { art: 's2_chorus', t0: 49.29, t1: 60.9 },
  ],
  // ---------------- scene 3 : 1926, sound on film
  [
    { art: 's3_record', t0: 3.45, t1: 10.87, ovs: [{ type: 'tag', t0: 3.8, t1: 10.7, text: '1926', sub: 'My Old Kentucky Home' }] },
    { art: 's3_filmstrip', t0: 10.87, t1: 20.73 },
    { board: 'sound', t0: 20.73, t1: 26.32 },
    { art: 's3_dog', t0: 26.32, t1: 31.65, ovs: [{ type: 'bubble', t0: 26.75, t1: 31.6, x: 78, y: 92, w: 590, h: 232, lines: ['Follow the ball,', 'and join in,', 'everybody!'], tx: 420, ty: 322, size: 46 }] },
    { art: 's3_jazz', t0: 31.65, t1: 43.89 },
    { art: 's3_reels', t0: 43.89, t1: 57.01 },
    { art: 's3_screensongs', t0: 57.01, t1: 64.67, ovs: [{ type: 'tag', t0: 57.4, t1: 64.55, text: 'Screen Songs', sub: 'the ball is back' }] },
    { art: 's3_screensongs2', t0: 64.67, t1: 78.0 },
  ],
  // ---------------- scene 4 : television
  [
    { art: 's4_tv', t0: 3.45, t1: 9.21 },
    { art: 's4_mitch', t0: 9.21, t1: 22.25, ovs: [{ type: 'strip', t0: 12.15, t1: 22.15, lines: [LYR.slice(0, 2).join(' '), LYR.slice(2, 4).join(' ')], beat: 0.52 }] },
    { art: 's4_miller', t0: 22.25, t1: 32.09 },
    { art: 's4_tv', t0: 32.09, t1: 44.15, z0: 1.06, z1: 1.11, ovs: [{ type: 'tag', t0: 32.5, t1: 39.6, text: '1961 to 1966', sub: 'Sing Along with Mitch' }] },
    { art: 's4_japanbar', t0: 44.15, t1: 49.3 },
  ],
  // ---------------- scene 5 : Kobe, 1971
  [
    { art: 's5_drummer', t0: 3.45, t1: 9.33, ovs: [{ type: 'tag', t0: 3.7, t1: 9.25, text: 'Kobe, 1971', sub: 'Daisuke Inoue and his band' }] },
    { art: 's5_businessman', t0: 9.33, t1: 18.38 },
    { art: 's5_think', t0: 18.38, t1: 21.62 },
    { art: 's5_machine', t0: 21.62, t1: 28.97 },
    { art: 's5_singer', t0: 28.97, t1: 35.07, ovs: [{ type: 'tag', t0: 29.2, t1: 35.0, text: '8-Juke', sub: 'a hundred yen a song' }] },
    { art: 's5_bars', t0: 35.07, t1: 46.96, ovs: [{ type: 'dots', t0: 35.25, t1: 46.9, n: 11, step: 0.21 }] },
    { art: 's5_karaokebar', t0: 46.96, t1: 64.5, ovs: [{ type: 'tag', t0: 61.2, t1: 64.4, text: '2004', sub: 'Ig Nobel Peace Prize' }] },
    { art: 's5_empty', t0: 64.5, t1: 77.3, ovs: [{ type: 'notecard', t0: 67.35, t1: 76.8, x: 52, y: 606, w: 730, lines: ['KARA = EMPTY', 'OKESUTORA = ORCHESTRA'] }] },
  ],
  // ---------------- scene 6 : the machine gets a screen
  [
    { art: 's6_book', t0: 3.45, t1: 9.57 },
    { art: 's6_tech', t0: 9.57, t1: 20.5, ovs: [{ type: 'fill', t0: 12.6, t1: 20.45, r: CR, maxSize: 60 }] },
    { kind: 'karaoke', t0: 20.5, t1: 25.0, ball: false },
    { art: 's6_booth', t0: 25.0, t1: 34.85 },
    { art: 's6_tech', t0: 34.85, t1: 45.08, ovs: [{ type: 'fill', t0: 38.4, t1: 45.02, r: CR, maxSize: 60, delay: 1.2 }] },
    { art: 's6_home', t0: 45.08, t1: 54.3, ovs: [{ type: 'fill', t0: 46.2, t1: 54.24, r: HOMETV, maxSize: 44 }] },
    { art: 's6_booth', t0: 54.3, t1: 59.7, z0: 1.07, z1: 1.12, px: 1 },
    { kind: 'karaoke', t0: 59.7, t1: 65.0, ball: true },
  ],
  // ---------------- scene 7 : why it still works
  [
    { art: 's7_crowd', t0: 3.45, t1: 10.32 },
    { art: 's7_shy', t0: 10.32, t1: 15.48 },
    { art: 's7_conductor', t0: 15.48, t1: 25.03 },
    { art: 's7_kid', t0: 25.03, t1: 30.2 },
    { art: 's7_crowd', t0: 30.2, t1: 34.37, z0: 1.06, z1: 1.11, px: -1 },
    { art: 's7_conductor', t0: 34.37, t1: 41.98, z0: 1.07, z1: 1.12, px: 1 },
    { art: 's2_draw', t0: 41.98, t1: 49.6 },
  ],
  // ---------------- scene 8 : one little ball
  [
    { art: 's8_twoeras', t0: 2.15, t1: 10.67 },
    { full: 'endcard', t0: 10.67, t1: 26.9 },
  ],
];
// convert page + overlay times to absolute
for (let si = 0; si < PAGES.length; si++) {
  const sc = SC[si];
  for (const pg of PAGES[si]) { pg.a = sc.start + pg.t0; pg.b = sc.start + pg.t1; }
}

// ---------------------------------------------------------------------
// full frame
// ---------------------------------------------------------------------
function renderFrame(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H); ctx.drawImage(paperCv, 0, 0);
  let si = SC.length - 1;
  for (let i = 0; i < SC.length; i++) if (t >= SC[i].start && t < SC[i].end) { si = i; break; }
  const sc = SC[si], ts = t - sc.start, first = sc.clips[0].start, pages = PAGES[si];
  if (ts < first) {
    if (si === 0) { drawOpenCard(ts, first); }
    else if (ts < CUT) {
      const psc = SC[si - 1], pp = PAGES[si - 1], last = pp[pp.length - 1];
      if (last.full === 'endcard') drawEndCard(last.b - last.a); else drawPage(last, Math.min((psc.end - psc.start) - 0.001, last.t1), psc, si - 1, pp.length - 1);
      wipeIn(ts / CUT, () => drawChapterCard(si, sc, ts, first));
    } else drawChapterCard(si, sc, ts, first);
  } else {
    let pi = 0; for (let i = 0; i < pages.length; i++) if (ts >= pages[i].t0) pi = i;
    const pg = pages[pi];
    if (si === 0 && pi === 0 && ts < first + CUT) {
      drawOpenCard(ts, first);
      wipeIn((ts - first) / CUT, () => drawPage(pg, ts, sc, si, pi));
    } else if (pi > 0 && ts < pg.t0 + CUT) {
      const prev = pages[pi - 1];
      if (prev.full === 'endcard') drawEndCard(ts - prev.t0); else drawPage(prev, Math.min(ts, prev.t1 - 0.001), sc, si, pi - 1);
      wipeIn((ts - pg.t0) / CUT, () => pg.full === 'endcard' ? drawEndCard(Math.max(0, ts - pg.t0)) : drawPage(pg, ts, sc, si, pi));
    } else if (pg.full === 'endcard') drawEndCard(ts - pg.t0);
    else drawPage(pg, ts, sc, si, pi);
  }
  // paper tooth (multiply) over everything drawn so far
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.8; ctx.drawImage(grainCv, 0, 0);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  // crisp subtitles on top
  drawSubs(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
}

window.render = t => renderFrame(FROM + t);
window.DUR = TO - FROM;
window.FULL = FULL;

async function boot() {
  await Promise.all([['CB', 'Follow'], ['CM', 'Same'], ['PM', 'Ball!']].map(([f, s]) => document.fonts.load(`64px ${f}`, s)));
  await document.fonts.ready;
  buildPaper();
  await Promise.all(ART_FILES.map(n => new Promise(res => {
    const im = new Image(); im.onload = () => { ART[n] = im; res(); }; im.onerror = () => { console.error('art missing', n); res(); };
    im.src = 'art/' + n + '.jpg';
  })));
  buildSubs();
  window.CUES = SUBS;
  window.PAGES = PAGES;
  window.BOARD_CYCLE = BOARD_CYCLE;
  window.BEAT_TB = BEAT_TB;
  window.CHAPTERS = CHAPTERS.map((c, i) => ({ si: i, start: SC[i].start, cardEnd: SC[i].start + SC[i].clips[0].start, num: c ? c.num : null, title: c ? c.title : 'Prologue' }));
  window.READY = true;
}
boot();
