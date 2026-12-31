// =====================================================================
// Sketch engine: paper, ink strokes, colour blocks, hand lettering, camera
// All pure functions of t.  World = 1080 x 1920 portrait page.
// =====================================================================
const W = 1920, H = 1080, FPS = 24, FULL = 519.566;
const QS = new URLSearchParams(location.search);
const FROM = +(QS.get('from') ?? 0), TO = +(QS.get('to') ?? FULL), CLEAN = QS.get('clean') === '1';
const cv = document.getElementById('c'), ctx = cv.getContext('2d');

const PAPER = '#f3eadb', INK = '#3b302a', INK2 = '#7b6c5f', LIGHT = '#b9a998';
const ACC = '#e0512b', ACC_DK = '#bf3f1c';
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eo = t => 1 - Math.pow(1 - clamp(t), 3);
const sstep = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const eback = t => { t = clamp(t); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
function hash(n) { n = Math.imul(n | 0, 0x2c1b3c6d); n ^= n >>> 15; n = Math.imul(n, 0x297a2d39); n ^= n >>> 12; n = Math.imul(n, 0x1b873593); n ^= n >>> 16; return ((n >>> 0) % 100000) / 100000; }
function h2(x, y) { return hash((Math.imul(x | 0, 73856093) ^ Math.imul(y | 0, 19349663)) | 0); }
function vn(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const n1 = (s, seed) => vn(s + seed * 7.13, seed * 3.71) - 0.5;

// ---------- geometry ----------
function spline(P, step = 2) {
  if (P.length < 2) return P.slice();
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); }
  }
  out.push(P[P.length - 1]); return out;
}
function resample(P, step) {
  const out = [P[0].slice()]; let acc = 0;
  for (let i = 1; i < P.length; i++) { let [x0, y0] = P[i - 1]; const [x1, y1] = P[i]; let d = Math.hypot(x1 - x0, y1 - y0);
    while (acc + d >= step) { const t = (step - acc) / d; x0 += (x1 - x0) * t; y0 += (y1 - y0) * t; out.push([x0, y0]); d = Math.hypot(x1 - x0, y1 - y0); acc = 0; }
    acc += d; }
  return out;
}
function ell(cx, cy, rx, ry, rot = 0, a0 = 0, a1 = TAU, n = 48, wob = 0) { const P = [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, k = 1 + wob * Math.sin(2 * a + cx * 0.01); const x = rx * Math.cos(a) * k, y = ry * Math.sin(a) * k; P.push([cx + x * c - y * s, cy + x * s + y * c]); } return P; }
function bez(p0, p1, p2, p3, n = 24) { const P = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; P.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); } return P; }
function rotP(P, cx, cy, a) { const c = Math.cos(a), s = Math.sin(a); return P.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); }
function bbox(P) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of P) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; } return [a, b, c, d]; }
function plen(P) { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; }
function along(P, d) { for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (d <= l) { const u = l ? d / l : 0; return [lerp(P[i - 1][0], P[i][0], u), lerp(P[i - 1][1], P[i][1], u)]; } d -= l; } return P[P.length - 1].slice(); }
function roughen(P, amp = 1.6, seed = 1) {
  const D = resample(P.concat([P[0]]), 5), N = D.length, out = [];
  for (let i = 0; i < N; i++) { const a = D[(i - 1 + N) % N], b = D[(i + 1) % N]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const s = i * 5, off = amp * ((n1(s / 34, seed) - 0.5) * 2.2 + (n1(s / 9, seed + 5) - 0.5) * 1.1 + (h2(i, seed) - 0.5) * 0.7);
    out.push([D[i][0] - ty * off, D[i][1] + tx * off]); }
  return out;
}
function fillPoly(c, P) { c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]); c.closePath(); c.fill(); }
function circlePath(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }

// ---------- ink stroke with reveal (p: 0..1) ----------
function ink(pts, o = {}) {
  const w = o.w ?? 4.6, wob = o.wob ?? 0.8, seed = o.seed ?? 1, col = o.col ?? INK, p = o.p ?? 1;
  if (p <= 0 || pts.length < 2) return;
  let Q = o.raw ? pts : resample(spline(pts, 1.5), 2.4);
  if (Q.length < 2) return;
  // wobble (re-seeded deterministically from geometry)
  const gs = seed + Q[0][0] * 0.013 + Q[0][1] * 0.007 + Q[Q.length - 1][0] * 0.011;
  const N = Q.length, R = [];
  let tot = 0; const cum = [0];
  for (let i = 0; i < N; i++) { if (i) tot += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); cum.push(tot); }
  const lim = p * tot;
  let end = N - 1; for (let i = 1; i < N; i++) if (cum[i] >= lim) { end = i; break; }
  for (let i = 0; i <= end; i++) {
    const a = Q[Math.max(0, i - 2)], b = Q[Math.min(N - 1, i + 2)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const s = cum[i], off = wob * ((n1(s / 42 + gs, seed) ) * 2.0 + (n1(s / 11 + gs, seed + 3)) * 0.9);
    let x = Q[i][0] - ty * off, y = Q[i][1] + tx * off;
    if (i === end && cum[i] > lim) { const u = cum[i - 1] <= lim ? (lim - cum[i - 1]) / (cum[i] - cum[i - 1]) : 0; x = lerp(Q[i - 1][0], x, u); y = lerp(Q[i - 1][1], y, u); }
    R.push([x, y, cum[Math.min(i, cum.length - 1)]]);
  }
  ctx.save(); ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha *= (o.alpha ?? 1);
  const chunk = 4;
  for (let i = 0; i < R.length - 1; i += chunk) {
    const j = Math.min(R.length - 1, i + chunk);
    ctx.beginPath(); ctx.moveTo(R[i][0], R[i][1]);
    for (let k = i + 1; k <= j; k++) ctx.lineTo(R[k][0], R[k][1]);
    ctx.lineWidth = w * (0.80 + 0.42 * (0.5 + n1(R[i][2] / 17 + gs, seed + 9)));
    ctx.stroke();
  }
  ctx.restore();
}

// ---------- colour block (multiply), offset, ragged edge, marker-swipe reveal ----------
function blob(poly, col, o = {}) {
  const p = clamp(o.p ?? 1); if (p <= 0) return;
  const dx = o.dx ?? 7, dy = o.dy ?? 6, amp = o.rough ?? 1.7, seed = o.seed ?? 1;
  const Q = roughen(poly.map(([x, y]) => [x + dx, y + dy]), amp, seed);
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha *= (o.alpha ?? 0.92); ctx.fillStyle = col;
  if (p < 1) {
    const a = o.ang ?? -0.5, ca = Math.cos(a), sa = Math.sin(a);
    let lo = 1e9, hi = -1e9; for (const [x, y] of Q) { const v = x * ca + y * sa; if (v < lo) lo = v; if (v > hi) hi = v; }
    const front = lerp(lo - 14, hi + 14, eio(p));
    ctx.translate(lo * ca, lo * sa); ctx.rotate(a); ctx.beginPath(); ctx.rect(-30, -6000, (front - lo) + 30, 12000); ctx.clip(); ctx.rotate(-a); ctx.translate(-lo * ca, -lo * sa);
  }
  fillPoly(ctx, Q);
  ctx.restore();
}

// ---------- hand lettering (per-character write-on) ----------
const mctx = document.createElement('canvas').getContext('2d');
const _lay = new Map();
function measure(s, font, size, fitW) {
  const key = font + '|' + s + '|' + size;
  let L = _lay.get(key);
  if (!L) {
    mctx.font = `${size}px ${font}`;
    const chars = [...s], cw = []; let cx = 0;
    chars.forEach((c, i) => { const adv = mctx.measureText(c).width; cw.push({ c, x: cx, adv, rot: (hash(i * 131 + s.length * 7 + size) - 0.5) * 0.10, dy: (hash(i * 733 + 5) - 0.5) * size * 0.045 }); cx += adv; });
    L = { chars: cw, w: cx, size, font };
    _lay.set(key, L);
  }
  if (fitW && L.w > fitW) return measure(s, font, size * fitW / L.w, 0);
  return L;
}
function writeText(s, x, y, o = {}) {
  const t = o.t ?? 0, t0 = o.t0 ?? -1, d = o.d ?? 0.6;
  const p = o.p ?? clamp((t - t0) / d); if (p <= 0) return;
  const size = o.size ?? 72, font = o.font ?? 'CB', L = measure(s, font, size, o.fitW);
  const col = o.col ?? INK, rot = o.rot ?? 0;
  let ox = 0; if (o.align === 'center') ox = -L.w / 2; else if (o.align === 'right') ox = -L.w;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
  ctx.fillStyle = col; ctx.font = `${L.size}px ${L.font}`; ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha *= (o.alpha ?? 1);
  const total = L.chars.length, pos = p * total;
  for (let i = 0; i < total; i++) {
    const C = L.chars[i]; const f = clamp(pos - i); if (f <= 0) break;
    ctx.save(); ctx.translate(ox + C.x, C.dy); ctx.rotate(C.rot);
    if (f >= 1) ctx.fillText(C.c, 0, 0);
    else { ctx.beginPath(); ctx.rect(-2, -L.size * 1.1, (C.adv + 4) * f, L.size * 1.6); ctx.clip(); ctx.fillText(C.c, 0, 0); }
    ctx.restore();
  }
  ctx.restore();
  return L.w;
}

// ---------- paper ----------
let paperCv, grainCv;
function buildPaper() {
  paperCv = document.createElement('canvas'); paperCv.width = W; paperCv.height = H;
  const c = paperCv.getContext('2d');
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#f5ecdd'); g.addColorStop(0.5, PAPER); g.addColorStop(1, '#efe4d2');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // blotches: a few big soft tone variations
  for (let i = 0; i < 40; i++) {
    const x = hash(i * 91 + 1) * W, y = hash(i * 57 + 9) * H, r = 140 + hash(i * 13 + 3) * 340;
    const rg = c.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, hash(i + 40) > 0.5 ? 'rgba(255,250,238,0.20)' : 'rgba(150,120,85,0.055)'); rg.addColorStop(1, 'rgba(243,234,219,0)');
    c.fillStyle = rg; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // fine fibres
  c.lineCap = 'round';
  for (let i = 0; i < 460; i++) {
    const x = hash(i * 7 + 2) * W, y = hash(i * 11 + 5) * H, a = hash(i * 3 + 1) * TAU, l = 8 + hash(i + 77) * 26;
    c.strokeStyle = hash(i + 5) > 0.5 ? 'rgba(120,95,70,0.07)' : 'rgba(255,252,244,0.16)'; c.lineWidth = 0.7 + hash(i + 9) * 0.8;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (hash(i) - 0.5) * 8, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  // grain: pixel noise, baked once
  const im = c.getImageData(0, 0, W, H), dd = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const j = (y * W + x) * 4;
    const gn = (h2(x, y) - 0.5) * 12 + (vn(x / 3.1, y / 3.1) - 0.5) * 9 + (vn(x / 17, y / 17) - 0.5) * 7;
    dd[j] = clamp(dd[j] + gn, 0, 255); dd[j + 1] = clamp(dd[j + 1] + gn, 0, 255); dd[j + 2] = clamp(dd[j + 2] + gn * 0.9, 0, 255);
  }
  c.putImageData(im, 0, 0);
  // vignette
  const vg = c.createRadialGradient(W / 2, H / 2, W * 0.34, W / 2, H / 2, W * 0.62);
  vg.addColorStop(0, 'rgba(90,70,50,0)'); vg.addColorStop(1, 'rgba(90,70,50,0.14)');
  c.fillStyle = vg; c.fillRect(0, 0, W, H);
  // pencil-tooth overlay: sparse dark specks (multiply) to break up solid ink a little
  grainCv = document.createElement('canvas'); grainCv.width = W; grainCv.height = H;
  const gc = grainCv.getContext('2d'); const gi = gc.createImageData(W, H), gd = gi.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const j = (y * W + x) * 4, tooth = clamp((vn(x / 1.9, y / 1.9) - 0.42) * 2.2) * (h2(x + 7, y + 3) * 0.6 + 0.4);
    gd[j] = 243; gd[j + 1] = 234; gd[j + 2] = 219; gd[j + 3] = tooth * 95;
  }
  gc.putImageData(gi, 0, 0);
}
