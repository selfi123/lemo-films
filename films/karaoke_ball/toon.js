// =====================================================================
// toon.js — shared cast & props for "Follow the Bouncing Ball!"
// 1930s sing-along cartoon look, drawn with the Lemo paper engine:
// red rubber ball, cream-on-charcoal lyric slides, rubber-hose folk.
// =====================================================================
const BEAT = 0.4;                                   // 150 bpm — one bounce per word
const SKIN = '#f6e4cc', DARK = '#2f2924', CREAM = '#fbf3e2';
const WOOD = '#c9a06a', WOOD_DK = '#7a5a3c', GOLD = '#e9b64c';
const NAVY = '#3f4a5a';

// ---------- filled, inked shape (smooth spline) ----------
function shape(pts, fill, o = {}) {
  const P = o.raw ? pts : spline(pts, 1.8);
  if (fill) { ctx.save(); ctx.globalAlpha *= (o.alpha ?? 1); ctx.fillStyle = fill; fillPoly(ctx, P); ctx.restore(); }
  if (o.w) ink(P.concat([P[0], P[1]]), { raw: true, w: o.w, col: o.col ?? INK, seed: o.seed ?? 9, wob: o.wob ?? 0.45, alpha: o.alpha ?? 1 });
  return P;
}

// ---------- the ball ----------
function drawBall(x, y, r, sq = 0, seed = 1, alpha = 1, rot = 0) {
  const rx = r * (1 + 0.34 * sq), ry = r * (1 - 0.28 * sq);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= alpha;
  ctx.fillStyle = ACC; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.fill();
  // shade crescent, clipped inside the ball
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.clip();
  ctx.fillStyle = ACC_DK; ctx.globalAlpha *= 0.50; ctx.beginPath(); ctx.ellipse(rx * 0.62, ry * 0.70, rx * 0.66, ry * 0.50, -0.55, 0, TAU); ctx.fill();
  ctx.restore();
  // highlight
  ctx.strokeStyle = 'rgba(251,246,234,0.92)'; ctx.lineWidth = Math.max(2.6, r * 0.16); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.70, ry * 0.70, 0, Math.PI * 1.06, Math.PI * 1.38); ctx.stroke();
  // ink outline
  ink(ell(0, 0, rx, ry, 0, 0, TAU, 28), { w: Math.max(3.4, r * 0.19), seed, wob: 0.45 });
  ctx.restore();
}

// ---------- lyric layout: words with boxes ----------
const LYR_LINES = ['Oh, the ball goes', 'hop, hop, hop,', 'and the whole room', 'sings along!'];
function lyricLayout(cx, y0, size, lineH, lines = LYR_LINES, font = 'PM') {
  const out = [];
  lines.forEach((ln, li) => {
    const ws = ln.split(' '), ms = ws.map(w => measure(w, font, size)), sp = size * 0.30;
    const tot = ms.reduce((a, m) => a + m.w, 0) + sp * (ws.length - 1);
    let x = cx - tot / 2;
    ws.forEach((w, i) => { out.push({ w, x: x + ms[i].w / 2, x0: x, x1: x + ms[i].w, y: y0 + li * lineH, li }); x += ms[i].w + sp; });
  });
  return out;
}

function fitLyricSize(lines, size, maxW, font = 'PM') {
  let w = 0;
  for (const ln of lines) {
    const ws = ln.split(' ');
    const tw = ws.reduce((a, x) => a + measure(x, font, size).w, 0) + size * 0.30 * (ws.length - 1);
    if (tw > w) w = tw;
  }
  return w > maxW ? size * maxW / w : size;
}

// ball travelling over the words, one landing per beat.
// o: hl ('underline' | 'block' | 'none'), lit, dim, t0 (first landing), hopH, r, topY (drop-in start)
function drawLyric(t, words, o = {}) {
  const N = words.length, size = o.size ?? 74, r = o.r ?? size * 0.27, t0 = o.t0 ?? 0, BEAT = o.beat ?? 0.4, FONT = o.font ?? 'PM';
  const lit = o.lit ?? CREAM, dim = o.dim ?? 'rgba(251,243,226,0.32)', hl = o.hl ?? 'underline';
  const hopH = o.hopH ?? size * 0.55, lastT = t0 + (N - 1) * BEAT;
  let ball = null;
  for (let k = 0; k < N; k++) {
    const W = words[k], tk = t0 + k * BEAT, u = (t - tk) / BEAT;
    const on = t >= tk;
    if (hl === 'block' && on) {
      const cur = (t < tk + BEAT) || (k === N - 1);
      const sw = cur ? 1 : 0.0;
      if (sw > 0) {
        const p = clamp((t - tk) / 0.14);
        ctx.save(); ctx.globalAlpha *= (o.blockAlpha ?? 0.94) * clamp((tk + BEAT + 0.2 - t) / 0.2 + (k === N - 1 ? 1 : 0));
        ctx.fillStyle = o.blockCol ?? ACC; ctx.beginPath();
        ctx.roundRect(W.x0 - size * 0.14, W.y - size * 0.80, (W.x1 - W.x0 + size * 0.28) * eo(p), size * 1.0, 12); ctx.fill();
        ctx.restore();
      }
    }
    // landing pop on the word
    const pop = on && t < tk + 0.22 ? 1 + 0.10 * Math.exp(-(t - tk) / 0.07) * Math.sin((t - tk) * 42) : 1;
    ctx.save(); ctx.translate(W.x, W.y); ctx.scale(pop, pop);
    const curWord = on && hl === 'block' && o.curCol && ((t < tk + BEAT) || (k === N - 1));
    writeText(W.w, 0, 0, { font: FONT, size, align: 'center', col: on ? (curWord ? o.curCol : lit) : dim, p: 1 });
    if (hl === 'underline' && on) {
      const p = clamp((t - tk) / 0.18);
      ink([[-((W.x1 - W.x0) / 2) - 4, size * 0.20], [-4, size * 0.22], [(W.x1 - W.x0) / 2 + 8, size * 0.19]], { w: size * 0.10, col: o.ulCol ?? ACC, p: eo(p), seed: 500 + k, wob: 0.8 });
    }
    ctx.restore();
  }
  // the ball
  const ry = w => w.y - size * 0.74 - r * 0.92;
  const drop = t0 - 0.62;
  if (t >= drop) {
    if (t < t0) {
      const u = clamp((t - drop) / 0.62), topY = o.topY ?? (words[0].y - size - 420);
      ball = { x: words[0].x, y: lerp(topY, ry(words[0]), u * u), sq: 0.25 * Math.sin(u * Math.PI), rot: (1 - u) * 0.8 };
      if (t > t0 - 0.05) ball.sq = -0.4;
    } else {
      let k = Math.min(N - 1, Math.floor((t - t0) / BEAT));
      const u = (t - (t0 + k * BEAT)) / BEAT;
      if (k < N - 1) {
        const a = words[k], b = words[k + 1], ya = ry(a), yb = ry(b);
        if (u < 0.28) {
          ball = { x: a.x, y: ya, sq: -0.42 * Math.exp(-u * 16), rot: 0 };
        } else {
          const e = (u - 0.28) / 0.72, ee = e;
          ball = { x: lerp(a.x, b.x, ee), y: lerp(ya, yb, ee) - hopH * Math.sin(Math.PI * ee), sq: 0.30 * Math.sin(Math.PI * ee), rot: 0.5 * Math.sin(Math.PI * ee) };
          // dotted trail behind the hop
          for (let j = 1; j <= 3; j++) {
            const q = ee - j * 0.09; if (q <= 0) continue;
            const tx = lerp(a.x, b.x, q), ty = lerp(ya, yb, q) - hopH * Math.sin(Math.PI * q);
            ctx.save(); ctx.globalAlpha *= 0.5 - j * 0.13; ctx.fillStyle = CREAM; circlePath(ctx, tx, ty, r * (0.30 - j * 0.05)); ctx.restore();
          }
        }
      } else {
        const v = clamp(u);
        ball = { x: words[k].x, y: ry(words[k]) - hopH * 1.15 * Math.sin(Math.PI * v), sq: v < 0.22 ? -0.42 * Math.exp(-v * 16) : 0.24 * Math.sin(Math.PI * v), rot: 0 };
      }
    }
    if (ball) drawBall(ball.x, ball.y, r, ball.sq, 520, 1, ball.rot || 0);
  }
  return { x: ball ? ball.x : 0, y: ball ? ball.y : 0 };
}

// ---------- top curtain valance ----------
function drawValance(t, o = {}) {
  const p = o.p ?? 1; if (p <= 0.001) return;
  const drop = o.drop ?? 168, n = 5, sw = W / n;
  ctx.save(); ctx.translate(0, -(1 - eo(p)) * (drop + 150));
  ctx.fillStyle = ACC_DK; ctx.fillRect(-10, -20, W + 20, 74);
  for (let i = 0; i < n; i++) {
    const cx = sw * (i + 0.5), pts = [];
    for (let k = 0; k <= 16; k++) { const a = Math.PI * k / 16; pts.push([cx - Math.cos(a) * sw * 0.5, 30 + Math.sin(a) * (drop - 30)]); }
    ctx.save(); ctx.fillStyle = ACC; fillPoly(ctx, spline(pts, 6)); ctx.restore();
    for (const f of [-0.55, 0, 0.55]) {
      const fx = cx + f * sw * 0.36, fy = 30 + (drop - 30) * Math.sqrt(Math.max(0.04, 1 - f * f));
      ink([[cx + f * sw * 0.14, 36], [fx, (36 + fy) / 2 + 8], [fx * 0.86 + cx * 0.14, 30 + (fy - 30) * 0.90]], { w: 4.2, col: ACC_DK, alpha: 0.75, seed: 80 + i * 5 + (f + 1), wob: 0.6 });
    }
    ink(pts, { w: 5.4, col: INK, seed: 90 + i, wob: 0.8 });
    const ip = pts.map(([x, y]) => [cx + (x - cx) * 0.87, 30 + (y - 30) * 0.82]);
    ink(ip, { w: 3.4, col: GOLD, alpha: 0.92, seed: 95 + i, wob: 0.6 });
  }
  for (let i = 0; i <= n; i++) {
    const x = i * sw, sw2 = 3 * Math.sin(t * 2.2 + i * 1.1);
    ctx.save(); ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(x, 44, 15, 0, TAU); ctx.fill(); ctx.restore();
    ink(ell(x, 44, 15, 15, 0, 0, TAU, 14), { w: 3.8, col: INK, seed: 100 + i, wob: 0.4 });
    ink([[x, 58], [x + sw2 * 0.4, 86], [x + sw2, 108]], { w: 4.2, col: INK, seed: 110 + i, wob: 0.3 });
    shape([[x - 11, 104], [x + sw2 + 11, 104], [x + sw2 + 14, 132], [x + sw2, 142], [x + sw2 - 14, 132]], GOLD, { w: 3.8, seed: 120 + i, wob: 0.4 });
  }
  ink([[-10, 6], [300, 8], [700, 6], [1090, 8]], { w: 3.4, col: GOLD, alpha: 0.8, seed: 130, wob: 0.5 });
  ctx.restore();
}

// ---------- microphone on a stand ----------
function drawMic(cx, cy, s, baseY, t, o = {}) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  const by = (baseY - cy) / s;
  ink([[0, 74], [1, by - 10]], { w: 8.5, col: INK, seed: 401, wob: 0.6 });
  ink([[3, 76], [4, by - 12]], { w: 2.0, col: '#8f8578', alpha: 0.6, seed: 402, wob: 0.5 });
  shape(ell(0, by - 6, 86, 18, 0, 0, TAU, 24), '#9a8f80', { w: 5.0, seed: 403, wob: 0.5 });
  shape(ell(0, by - 14, 30, 10, 0, 0, TAU, 16), '#6f665b', { w: 4.0, seed: 404, wob: 0.3 });
  ink([[-62, -14], [-74, 34], [-44, 66], [0, 76], [44, 66], [74, 34], [62, -14]], { w: 7.5, col: INK, seed: 405, wob: 0.5 });
  shape([[-44, -76], [-14, -88], [14, -88], [44, -76], [50, -20], [48, 26], [30, 52], [0, 58], [-30, 52], [-48, 26], [-50, -20]], '#d8cdbb', { w: 6.0, seed: 406, wob: 0.5 });
  ctx.save(); ctx.beginPath(); ctx.roundRect(-50, -90, 100, 148, 44); ctx.clip();
  for (let i = 0; i < 7; i++) { const yy = -72 + i * 18; ink([[-46, yy], [0, yy + 2], [46, yy]], { w: 3.2, col: INK2, alpha: 0.8, seed: 410 + i, wob: 0.4 }); }
  ink([[0, -88], [1, -20], [0, 56]], { w: 2.6, col: INK2, alpha: 0.5, seed: 420, wob: 0.3 });
  ctx.restore();
  shape(ell(-68, -8, 11, 11, 0, 0, TAU, 14), '#5a5048', { w: 4.0, seed: 421, wob: 0.3 });
  shape(ell(68, -8, 11, 11, 0, 0, TAU, 14), '#5a5048', { w: 4.0, seed: 422, wob: 0.3 });
  ctx.restore();
}

// ---------- sound arcs (radio waves) ----------
function drawSoundArcs(cx, cy, t, o = {}) {
  const dir = o.dir ?? 1, n = o.n ?? 3, r0 = o.r0 ?? 120, gap = o.gap ?? 42, amp = o.amp ?? 1;
  for (let i = 0; i < n; i++) {
    const ph = (t * (o.rate ?? 1.35) + i / n) % 1, r = r0 + i * gap + ph * 16;
    const al = amp * Math.sin(Math.PI * ph) * (0.9 - i * 0.1); if (al < 0.02) continue;
    const a0 = dir > 0 ? -0.55 : Math.PI - 0.55, a1 = dir > 0 ? 0.55 : Math.PI + 0.55;
    ink(ell(cx, cy, r, r, 0, a0, a1, 14), { w: 7, col: o.col ?? ACC, alpha: al, seed: 430 + i, wob: 0.6 });
  }
}

// ---------- music notes ----------
function drawNote(x, y, s, rot, col, seed = 1, alpha = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.globalAlpha *= alpha;
  ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(-7, 20, 15, 11, -0.35, 0, TAU); ctx.fill(); ctx.restore();
  ink([[-7, 20], [14, 16], [22, 4]], { w: 6, col, seed, wob: 0.4 });
  ink([[22, 4], [24, -40], [40, -30]], { w: 7, col, seed: seed + 1, wob: 0.5 });
  ctx.restore();
}

// ---------- seated audience, seen from behind ----------
// (x, y) = centre of the head.  kind: bob | bowler | cap | bun | beret | tufts
function backFigure(x, y, s, kind, coat, t, o = {}) {
  const pop = o.pop ?? 1; if (pop <= 0.01) return;
  ctx.save(); ctx.translate(x, y + (o.bob ?? 0)); ctx.rotate(o.sway ?? 0); ctx.scale(s * pop, s * pop); ctx.globalAlpha *= (o.alpha ?? 1);
  // raised rubber-hose arm + glove (+ glass) — drawn behind the shoulders
  const arm = o.arm ?? 0;
  if (arm > 0.01) {
    const sg = o.side ?? 1, e = eo(arm);
    const hx = sg * (150 + 34 * e) + (o.wave ?? 0) * 22 * e, hy = 168 - (300 + 18 * Math.sin(t * 8 + sg * 1.3)) * e;
    if (o.glass) {
      ctx.save(); ctx.translate(hx + sg * 2, hy - 46); ctx.rotate(sg * (-0.16 + 0.08 * Math.sin(t * 8))); ctx.globalAlpha *= e;
      ctx.fillStyle = '#7a4a22'; ctx.beginPath(); ctx.roundRect(-22, -26, 44, 46, 8); ctx.fill();
      ctx.fillStyle = GOLD; ctx.beginPath(); ctx.roundRect(-22, -26, 44, 22, 8); ctx.fill();
      ctx.fillStyle = CREAM; ctx.beginPath(); ctx.ellipse(-6, -30, 15, 10, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(10, -28, 13, 9, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(-22, -26, 44, 46, 8); ctx.stroke();
      ctx.restore();
    }
    ink([[sg * 140, 176], [sg * (214 + 10 * e), 120 - 120 * e], [hx, hy]], { w: 11, col: INK, seed: 340, wob: 0.5 });
    ink([[sg * 140, 176], [sg * (206 + 8 * e), 128 - 110 * e]], { w: 17, col: coat, seed: 341, wob: 0.5 });
    ctx.save(); ctx.translate(hx, hy); ctx.globalAlpha *= e;
    shape(ell(0, 0, 25, 24, 0, 0, TAU, 18), CREAM, { w: 5.0, seed: 342, wob: 0.4 });
    shape(ell(-sg * 20, -6, 9, 12, sg * -0.6, 0, TAU, 12), CREAM, { w: 4.2, seed: 343, wob: 0.3 });
    ink([[-6, 8], [2, 14], [8, 7]], { w: 3.2, col: INK, seed: 344, wob: 0.3 });
    ctx.restore();
  }
  // neck, then coat, then head
  shape([[-30, 20], [-34, 112], [34, 112], [30, 20]], SKIN, { w: 5.0, seed: 301, wob: 0.4 });
  const body = [[-214, 480], [-214, 250], [-176, 150], [-96, 102], [-34, 88], [34, 88], [96, 102], [176, 150], [214, 250], [214, 480]];
  shape(body, coat, { w: 6.0, seed: 302, wob: 0.6 });
  ink([[-40, 94], [0, 132], [40, 94]], { w: 4.0, col: CREAM, alpha: 0.5, seed: 303, wob: 0.4 });
  ink([[-74, 132], [-104, 214]], { w: 3.4, col: '#1c1714', alpha: 0.35, seed: 304, wob: 0.5 });
  ink([[74, 132], [104, 214]], { w: 3.4, col: '#1c1714', alpha: 0.35, seed: 305, wob: 0.5 });
  // ears
  for (const sg of [-1, 1]) shape(ell(sg * 65, 10, 13, 20, sg * 0.15, 0, TAU, 14), SKIN, { w: 5.0, seed: 310 + sg, wob: 0.4 });
  // head
  shape(ell(0, 0, 66, 68, 0, 0, TAU, 30), SKIN, { w: 5.6, seed: 311, wob: 0.6 });

  if (kind === 'bob') {
    shape([[-72, 6], [-70, -30], [-46, -60], [0, -72], [46, -60], [70, -30], [72, 6], [86, 46], [62, 66], [38, 52], [0, 58], [-38, 52], [-62, 66], [-86, 46]], DARK, { w: 5.6, seed: 320, wob: 0.5 });
    ink(ell(-22, -32, 26, 12, -0.5, Math.PI * 1.05, Math.PI * 1.65, 10), { w: 5.0, col: CREAM, alpha: 0.32, seed: 321, wob: 0.3 });
    if (o.ribbon) {
      shape([[56, -54], [96, -78], [88, -42], [56, -44]], ACC, { w: 4.4, seed: 322, wob: 0.4 });
      shape([[56, -54], [92, -30], [70, -24], [50, -42]], ACC, { w: 4.4, seed: 323, wob: 0.4 });
    }
  } else if (kind === 'bowler') {
    for (const sg of [-1, 1]) shape(ell(sg * 56, 16, 15, 27, 0, 0, TAU, 14), DARK, { w: 4.4, seed: 330 + sg, wob: 0.3 });
    shape([[-64, -26], [-60, -58], [-36, -86], [0, -95], [36, -86], [60, -58], [64, -26]], DARK, { w: 5.4, seed: 332, wob: 0.5 });
    ink([[-60, -36], [0, -44], [60, -36]], { w: 8.0, col: o.band ?? ACC, seed: 333, wob: 0.5 });
    ink(ell(-24, -66, 22, 9, -0.45, Math.PI * 1.05, Math.PI * 1.6, 10), { w: 5.0, col: CREAM, alpha: 0.3, seed: 334, wob: 0.3 });
    shape(ell(0, -24, 98, 19, 0, 0, TAU, 24), DARK, { w: 5.6, seed: 335, wob: 0.5 });
  } else if (kind === 'cap') {
    for (const sg of [-1, 1]) shape(ell(sg * 58, 18, 13, 22, 0, 0, TAU, 12), '#6b5a48', { w: 4.2, seed: 336 + sg, wob: 0.3 });
    shape([[-80, -12], [-76, -48], [-38, -72], [18, -80], [64, -62], [86, -30], [80, -12], [30, -2], [-48, -4]], '#7a6852', { w: 5.6, seed: 337, wob: 0.5 });
    shape([[34, -18], [100, -10], [108, 4], [46, 2]], DARK, { w: 4.6, seed: 338, wob: 0.4 });
    shape(ell(6, -82, 9, 7, 0, 0, TAU, 10), DARK, { w: 4.0, seed: 339, wob: 0.3 });
    ink([[-52, -44], [-10, -58], [28, -64]], { w: 3.6, col: '#4c4034', alpha: 0.7, seed: 3391, wob: 0.4 });
  } else if (kind === 'bun') {
    shape([[-72, 10], [-68, -34], [-40, -62], [0, -72], [40, -62], [68, -34], [72, 10], [56, 42], [0, 50], [-56, 42]], DARK, { w: 5.4, seed: 350, wob: 0.5 });
    shape(ell(0, -90, 29, 27, 0, 0, TAU, 20), DARK, { w: 5.2, seed: 351, wob: 0.4 });
    ink([[22, -108], [-14, -76]], { w: 6.5, col: GOLD, seed: 352, wob: 0.3 });
    ink([[-18, -110], [20, -78]], { w: 6.0, col: ACC, seed: 353, wob: 0.3 });
  } else if (kind === 'beret') {
    for (const sg of [-1, 1]) shape(ell(sg * 58, 26, 14, 22, 0, 0, TAU, 12), DARK, { w: 4.2, seed: 354 + sg, wob: 0.3 });
    shape([[-86, -26], [-62, -64], [-4, -84], [56, -72], [90, -40], [78, -18], [20, -8], [-44, -10]], o.hat ?? ACC, { w: 5.6, seed: 355, wob: 0.5 });
    ink([[4, -82], [8, -98]], { w: 6.0, col: DARK, seed: 356, wob: 0.3 });
    ink([[-40, -58], [-8, -68], [24, -66]], { w: 4.0, col: CREAM, alpha: 0.35, seed: 357, wob: 0.3 });
  } else { // tufts
    shape([[-66, 18], [-76, 44], [-58, 34], [-50, 8]], DARK, { w: 4.0, seed: 360, wob: 0.3 });
    shape([[66, 18], [76, 44], [58, 34], [50, 8]], DARK, { w: 4.0, seed: 361, wob: 0.3 });
    ink(ell(0, 0, 44, 46, 0, Math.PI * 1.12, Math.PI * 1.88, 12), { w: 5.0, col: '#b9a58c', alpha: 0.7, seed: 362, wob: 0.5 });
  }
  ctx.restore();
}
