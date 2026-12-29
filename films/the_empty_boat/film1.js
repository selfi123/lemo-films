// =====================================================================
// "The Empty Boat." — timeline, lake, the two boats, the rower
// A Zhuangzi tale: a man rages at a boat that bumps him — then sees that
// it is empty.  42.5 s, 1080x1920, every frame a pure function of t.
// =====================================================================
const TL = { w1a: 28.70, w1b: 29.10, w2a: 35.68, w2b: 36.10 };
const V = { l01: 0.40, l02: 4.30, l03: 8.10, l04: 10.10, l05: 11.85, l06: 14.75, l07: 17.05,
            l08: 19.55, l09: 21.75, l10: 24.55, l11: 29.65, l12: 31.70, l13: 33.70, l14: 36.50, l15: 39.20 };
const WY = 1245;                                   // the waterline both boats float on
const SEA = '#6f98a4', SEA_DK = '#4f7f8e', SEA_LT = '#a9c5ca';
const EMPTY_X0 = 1180, EMPTY_X1 = 778, BUMP = 9.15, PUSH = 17.95, SPIN0 = 18.40, SPIN1 = 19.30;

// ---------- pose blending ----------
function mixPose(A, B, u) {
  const o = {};
  for (const k in A) {
    const a = A[k], b = B[k];
    if (typeof a === 'number') o[k] = lerp(a, b, u);
    else if (Array.isArray(a)) o[k] = a.map((v, i) => lerp(v, b[i], u));
  }
  return o;
}

// ---------- rowing: hands are solved onto the oar handle ----------
function rowK(t) {
  if (t < 9.60) return 1;
  if (t < 10.20) return 1 - 0.85 * eio((t - 9.60) / 0.60);
  if (t < 25.20) return 0.15;
  if (t < 26.30) return 0.15 + 0.50 * eio((t - 25.20) / 1.10);
  if (t < 27.30) return 0.65 + 0.35 * eio((t - 26.30) / 1.00);
  return 1;
}
function rowS(t) { return lerp(0.25, Math.cos(TAU * 0.52 * t), rowK(t)); }
Object.assign(POSES, {
  row: (t) => {
    const s = rowS(t);
    const Hx = 36 + 20 * s, Hy = -114 + 6 * s;
    const lx = (Hx + 20) / 0.92, ly = (Hy + 52) / 0.92;     // hand target in the figure's own frame
    const arm = (sx, sy) => {
      const dx = lx - sx, dy = ly - sy, b = Math.atan2(dy, dx);
      const L = clamp(Math.hypot(dx, dy), 4, 65.5), off = Math.acos(L / 66);
      return [b - off, b + off];
    };
    const k = rowK(t), sw = Math.cos(TAU * 0.52 * t) * k;
    return { theta: -0.05 + 0.09 * sw, bob: 1.6 * Math.sin(TAU * 1.04 * t) * k,
             armB: arm(-14, -78), armF: arm(24, -82), legB: [1.5, 1.4], legF: [1.25, 1.3], tilt: 0.04 + 0.05 * sw };
  },
  rage: (t) => {
    const a = Math.sin(t * 12.5), b = Math.sin(t * 12.5 + Math.PI);
    return { theta: 0.10 + 0.05 * Math.sin(t * 6.2), bob: 2.6 * Math.sin(t * 12.5),
             armB: [-1.02 + 0.22 * b, -1.28 + 0.34 * b], armF: [-0.86 + 0.34 * a, -1.08 + 0.52 * a],
             legB: [1.4, 1.3], legF: [1.15, 1.25], tilt: -0.06 + 0.08 * Math.sin(t * 12.5) };
  },
});

// ---------- little motion helpers ----------
function imp(t, t0, a, dec, f = 1.35) { const u = t - t0; return u > 0 ? a * Math.exp(-u / dec) * Math.sin(TAU * f * u) : 0; }
function jolt(t, t0, a, d = 0.5) { const u = t - t0; if (u <= 0) return 0; if (u < 0.1) return -a * eo(u / 0.1); return -a * (1 - eio((u - 0.1) / d)); }

// ---------- who is where ----------
function heroX(t) {
  return 368 - 20 * eio(clamp(t / 29)) - 5 * Math.sin(TAU * 1.04 * t) * rowK(t) + jolt(t, BUMP, 27, 0.5) + jolt(t, PUSH + 0.05, 22, 0.5);
}
function heroAng(t) {
  return 0.012 * Math.sin(TAU * 0.52 * t) * rowK(t) + imp(t, BUMP, -0.09, 0.42) + imp(t, PUSH + 0.05, 0.055, 0.35);
}
function emptyX(t) {
  if (t < 3.4) return EMPTY_X0;
  if (t < BUMP) { const u = (t - 3.4) / (BUMP - 3.4); return lerp(EMPTY_X0, EMPTY_X1, 1 - Math.pow(1 - u, 1.8)); }
  let x = EMPTY_X1 + 20 * eo(clamp((t - BUMP) / 0.6)) - 7 * Math.sin((t - BUMP) * 0.9) * clamp((t - BUMP) / 2);
  x += 84 * eio(clamp((t - (PUSH + 0.15)) / 1.5));
  x -= 26 * eio(clamp((t - 22) / 6.5));
  return x;
}
function emptyAng(t) {
  const rock = 0.014 * Math.sin(t * 1.3) + imp(t, BUMP, 0.08, 0.45) + imp(t, PUSH + 0.3, 0.05, 0.4);
  if (t < SPIN0) return rock;
  const u = eio(clamp((t - SPIN0) / (SPIN1 - SPIN0)));
  return rock * (1 - u) + Math.PI * u + (t > SPIN1 ? 0.055 * Math.sin((t - SPIN1) * 1.9) * Math.exp(-(t - SPIN1) / 2.6) : 0);
}
function heroExpr(t) {
  if (t < BUMP - 0.05) return 'happy';
  if (t < BUMP + 0.45) return 'surprised';
  if (t < 14.55) return (((t - 9.6) % 0.75) < 0.5) ? 'shout' : 'angry';
  if (t < 16.9) return 'angry';
  if (t < 17.85) return 'think';
  if (t < 19.2) return 'effort';
  if (t < 20.1) return 'surprised';
  if (t < 24.3) return 'think';
  if (t < 27.6) return 'tired';
  return 'happy';
}
function heroPose(t) {
  const rowP = POSES.row(t), rageP = POSES.rage(t), thinkP = POSES.think(t);
  if (t < 9.62) return rowP;
  if (t < 10.25) return mixPose(rowP, rageP, eio((t - 9.62) / 0.63));
  if (t < 14.5) return rageP;
  if (t < 15.35) return mixPose(rageP, thinkP, eio((t - 14.5) / 0.85));
  if (t < 17.35) return thinkP;
  const pushP = POSES.push(t, TAU * 0.8 * (t - PUSH), 1);
  if (t < 17.95) return mixPose(thinkP, POSES.push(t, 0, 1), eio((t - 17.35) / 0.6));
  if (t < 19.25) return pushP;
  if (t < 20.3) return mixPose(POSES.push(t, TAU * 0.8 * (19.25 - PUSH), 1), rowP, eio((t - 19.25) / 1.05));
  return rowP;
}
function angerAmt(t) {
  if (t < 9.45) return 0;
  if (t < 10.3) return eo((t - 9.45) / 0.85);
  if (t < 14.55) return 1;
  if (t < 15.7) return 1 - 0.25 * eio((t - 14.55) / 1.15);
  if (t < 17.35) return 0.75 + 0.06 * Math.sin((t - 15.7) * 3.2);
  if (t < 17.95) return 0.75 + 0.25 * eio((t - 17.35) / 0.6);
  if (t < 19.2) return 1;
  if (t < 20.2) return 1 - 0.22 * eio((t - 19.2) / 1.0);
  if (t < 24.3) return 0.78 - 0.58 * eio((t - 20.2) / 4.1);
  if (t < 25.1) return 0.20 * (1 - eio((t - 24.3) / 0.8));
  return 0;
}

// ---------- the lake (world coords, pure function of t) ----------
const RULE = [];
for (let i = 0; i < 34; i++) {
  const y = 900 + i * 27 + hash(i * 17 + 3) * 12;
  RULE.push([y, 0.42 + 0.30 * hash(i * 5 + 1), 2.2 + 1.4 * hash(i * 7 + 2)]);
}
function drawLake(t) {
  // three broad marker washes: far, middle, near
  blob([[-60, 872], [1140, 862], [1140, 1150], [-60, 1160]], SEA_LT, { alpha: 0.20, dx: 8, dy: 4, rough: 5, seed: 41, ang: -0.2 });
  blob([[-60, 1150], [1140, 1140], [1140, 1520], [-60, 1530]], '#9ebfc6', { alpha: 0.24, dx: 8, dy: 4, rough: 5, seed: 42, ang: -0.2 });
  blob([[-60, 1520], [1140, 1510], [1140, 1890], [-60, 1900]], SEA_LT, { alpha: 0.22, dx: 8, dy: 4, rough: 5, seed: 43, ang: -0.2 });
  // far shore: low hills and a reed line
  ink([[-30, 866], [90, 864], [170, 836], [250, 858], [330, 846], [420, 862], [560, 858], [660, 840], [760, 860], [900, 852], [1000, 836], [1110, 862]], { w: 3.2, col: SEA_DK, alpha: 0.42, seed: 51, wob: 1.3 });
  ink([[-30, 878], [200, 874], [520, 880], [820, 872], [1110, 878]], { w: 2.4, col: SEA_DK, alpha: 0.34, seed: 52, wob: 1.0 });
  // the low sun and two birds
  blob(ell(812, 648, 60, 60, 0, 0, TAU, 26), ACC, { alpha: 0.20, dx: 3, dy: 3, rough: 2.2, seed: 53 });
  ink(ell(812, 648, 62, 62, 0, -0.4, TAU - 0.25, 26, 0.012), { w: 4.2, col: ACC, alpha: 0.8, seed: 54, wob: 0.8 });
  for (const [bx, by, sd] of [[232, 646, 61], [318, 604, 62], [690, 566, 63]]) {
    const w = Math.sin(t * 2.2 + sd) * 5;
    ink([[bx - 20, by - 2 - w], [bx - 8, by - 8], [bx, by + 2], [bx + 9, by - 8], [bx + 21, by - 2 + w]], { w: 3.4, col: INK2, alpha: 0.75, seed: sd, wob: 0.5 });
  }
  // ruled water lines, broken by a little wind
  for (let i = 0; i < RULE.length; i++) {
    const [y, al, w] = RULE[i];
    const drift = Math.sin(t * 0.5 + i * 0.7) * 4;
    for (let k = 0; k < 2; k++) {
      const h1 = hash(i * 31 + k * 7 + 11), h2 = hash(i * 13 + k * 5 + 3);
      const x0 = -60 + h1 * 760 + drift * (k ? -1 : 1), len = 150 + h2 * 380;
      const yy = y + (k ? 3 : -2);
      ink([[x0, yy], [x0 + len * 0.33, yy - 3 + h1 * 5], [x0 + len * 0.66, yy + 3 - h2 * 4], [x0 + len, yy + (h1 - 0.5) * 3]], { w, col: SEA, alpha: al, seed: 1000 + i * 5 + k, wob: 1.2 });
    }
  }
  // glints: short paper-white dashes sitting on the water
  for (let i = 0; i < 16; i++) {
    const gx = 60 + hash(i * 9 + 4) * 940, gy = 930 + hash(i * 5 + 8) * 800, gl = 22 + hash(i + 31) * 44;
    const a = 0.35 + 0.3 * Math.sin(t * 1.7 + i * 1.9);
    ink([[gx, gy], [gx + gl, gy - 1]], { w: 4.2, col: '#fbf6ea', alpha: clamp(a, 0.08, 0.7), seed: 1500 + i, wob: 0.4 });
  }
}
function drawMist(t) {
  const a = clamp((t - 2.4) / 1.2) * (1 - clamp((t - 9.4) / 1.5)); if (a <= 0.01) return;
  const cols = ['rgba(246,238,224,', 'rgba(243,234,219,', 'rgba(250,244,233,'];
  const P = [[990, 1130, 200, 96, 0.9], [1090, 1250, 170, 86, 1.2], [900, 1040, 160, 76, 0.6], [850, 1280, 140, 60, 1.5], [1010, 980, 160, 74, 0.4]];
  P.forEach((b, i) => {
    const x = b[0] - 80 * clamp((t - 3.4) / 7) + 24 * Math.sin(t * 0.7 + i), y = b[1] + 10 * Math.sin(t * 0.9 + i * 2);
    ctx.save(); ctx.translate(x, y); ctx.scale(1, b[3] / b[2]); ctx.translate(-x, -y);
    const g = ctx.createRadialGradient(x, y, 0, x, y, b[2]);
    g.addColorStop(0, cols[i % 3] + (0.86 * a) + ')'); g.addColorStop(0.55, cols[i % 3] + (0.5 * a) + ')'); g.addColorStop(1, cols[i % 3] + '0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, b[2], 0, TAU); ctx.fill(); ctx.restore();
  });
}
function drawWake(t, x, y, dir, str) {
  if (str <= 0.02) return;
  for (let k = 0; k < 3; k++) {
    const ph = ((t * 0.5 + k / 3) % 1), r = 26 + ph * 100;
    ink(ell(x - dir * (118 + ph * 54), y + 22 + k * 5, r, r * 0.24, 0, 0.12 * Math.PI, 0.88 * Math.PI, 14), { w: 3.2, col: SEA_DK, alpha: (1 - ph) * 0.5 * str, seed: 1300 + k + Math.round(y), wob: 0.5 });
  }
}

// ---------- the red scribble cloud of anger ----------
function scribCloud(t, cx, cy, inten) {
  if (inten <= 0.015) return;
  const rise = (t > 20.2 && t < 25.2) ? (t - 20.2) * 16 : 0;     // wisps drift up as they fade
  for (let k = 0; k < 5; k++) {
    const R = (54 + k * 23) * inten * (0.9 + 0.12 * Math.sin(t * 16 + k * 1.7));
    const dir = k % 2 ? 1 : -1, a0 = k * 1.9 + t * (1.3 + 0.22 * k) * dir;
    const pts = [];
    for (let i = 0; i <= 11; i++) {
      const a = a0 + i * TAU * 1.12 / 11, r = R * (0.42 + 0.62 * i / 11);
      pts.push([cx + Math.cos(a) * r * 1.16 + Math.sin(t * 27 + k * 3) * 6, cy - rise + Math.sin(a) * r * 0.92 + Math.cos(t * 29 + k * 5) * 6]);
    }
    ink(pts, { w: 6.4 + (k % 2) * 2.0, col: k === 3 ? ACC_DK : ACC, alpha: 0.9, seed: 1700 + k * 7, wob: 1.5 });
  }
  // hot little spikes
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05 + 0.3 + 0.3 * Math.sin(t * 5 + k), r0 = 86 * inten, r1 = (126 + 12 * Math.sin(t * 19 + k * 2)) * inten;
    ink([[cx + Math.cos(a) * r0 * 1.12, cy - rise + Math.sin(a) * r0 * 0.86], [cx + Math.cos(a) * r1 * 1.12, cy - rise + Math.sin(a) * r1 * 0.86]], { w: 6.2, col: k % 2 ? ACC : INK, alpha: 0.8, seed: 1760 + k, wob: 0.8 });
  }
}
function drawHey(t) {
  const u = t - 10.10; if (u < 0 || u > 1.82) return;
  const pin = eback(clamp(u / 0.2)), pout = clamp((1.78 - u) / 0.25); if (pin <= 0.03) return;
  const cx = heroX(t) + 158, cy = WY - 372 + 5 * Math.sin(t * 24);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.12); ctx.scale(pin * (0.5 + 0.5 * pout), pin * (0.5 + 0.5 * pout)); ctx.globalAlpha = pout;
  const star = []; for (let i = 0; i < 22; i++) { const a = i * TAU / 22, r = i % 2 ? 70 : 112; star.push([Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.86]); }
  ctx.fillStyle = 'rgba(251,246,234,0.95)'; fillPoly(ctx, star);
  ink(star.concat([star[0]]), { raw: true, w: 5.4, col: INK, seed: 1801, wob: 0.9 });
  writeText('HEY!', 0, 22, { font: 'PM', size: 66, t: 1, t0: 0, d: 0.01, align: 'center', col: ACC });
  ctx.restore();
}
function drawBumpFx(t) {
  const u = t - BUMP; if (u < 0 || u > 1.05) return;
  const bx = 578, by = WY - 72, al = clamp(1 - u / 0.95);
  for (let k = 0; k < 8; k++) {
    const a = -1.95 + k * 0.42, r0 = 16 + u * 46, r1 = r0 + 26 + 12 * Math.sin(k * 2.1);
    ink([[bx + Math.cos(a) * r0 * 1.1, by + Math.sin(a) * r0 * 0.85], [bx + Math.cos(a) * r1 * 1.1, by + Math.sin(a) * r1 * 0.85]], { w: 6.8, col: k % 2 ? INK : ACC, alpha: al, seed: 2000 + k, wob: 0.5 });
  }
  const pin = eback(clamp(u / 0.16)), pout = clamp((1.0 - u) / 0.28);
  if (pin > 0.03) {
    ctx.save(); ctx.translate(bx + 10, WY - 262); ctx.rotate(-0.15); const sc = pin * (0.55 + 0.45 * pout); ctx.scale(sc, sc); ctx.globalAlpha = pout;
    writeText('BONK!', 0, 0, { font: 'PM', size: 66, t: 1, t0: 0, d: 0.01, align: 'center', col: ACC });
    ctx.restore();
  }
  // little drops
  for (let k = 0; k < 4; k++) {
    const a = -2.2 + k * 0.5, d = 30 + u * 90, r = 7 - k;
    if (u < 0.9 && r > 0.5) ink(ell(bx + Math.cos(a) * d, by + Math.sin(a) * d + 0.5 * 160 * u * u, r * 1.6, r, 0, 0, TAU, 10), { w: 3.0, col: SEA_DK, alpha: 0.8 * al, seed: 2050 + k, wob: 0.3 });
  }
}

// ---------- the wooden skiff, side view (local: origin at waterline centre, bow +x) ----------
const HULL = [[-212, -62], [-150, -46], [-70, -40], [10, -42], [90, -48], [160, -60], [218, -80], [194, -40], [152, -4], [92, 24], [20, 38], [-52, 38], [-124, 24], [-176, 0], [-206, -36]];
const SLIVER = [[-214, -66], [-150, -52], [-70, -46], [10, -48], [90, -54], [162, -68], [219, -84], [218, -80], [160, -60], [90, -48], [10, -42], [-70, -40], [-150, -46], [-212, -62]];
function boatSide(o) {
  ctx.save(); ctx.fillStyle = o.shade; fillPoly(ctx, spline(SLIVER, 1.6)); ctx.restore();
  ink(SLIVER.slice(0, 7), { w: 4.6, col: o.line, seed: o.seed + 11, wob: 0.6 });
  if (o.seat) o.seat();
  ctx.save(); ctx.fillStyle = o.fill; fillPoly(ctx, spline(HULL, 1.6)); ctx.restore();
  ink(HULL.concat([HULL[0], HULL[1]]), { w: 6.2, col: o.line, seed: o.seed, wob: 0.8 });
  ink([[-150, -30], [-70, -14], [10, -8], [96, -16], [160, -34]], { w: 4.2, col: o.shade, alpha: 0.9, seed: o.seed + 3, wob: 0.6 });
  ink([[-186, -22], [-100, -30], [-10, -32], [70, -38], [150, -52]], { w: 5.0, col: '#fbf6ea', alpha: 0.9, seed: o.seed + 5, wob: 0.6 });
  ink([[-150, 4], [-90, 22], [-20, 30], [50, 28], [110, 14], [150, -4]], { w: 3.4, col: o.line, alpha: 0.5, seed: o.seed + 7, wob: 0.7 });
  ink(ell(222, -86, 9, 9, 0, 0.4, TAU + 0.2, 12), { w: 3.6, col: o.line, seed: o.seed + 9, wob: 0.4 });
}

// ---------- the hero's oar ----------
function drawOar(t) {
  const s = rowS(t), H = [36 + 20 * s, -114 + 6 * s], P = [40, -38];
  const E = [P[0] + 1.75 * (P[0] - H[0]), P[1] + 1.75 * (P[1] - H[1])];
  const M = [lerp(P[0], E[0], 0.36), lerp(P[1], E[1], 0.36)];
  ink([H, P, M], { w: 5.6, col: '#6b4a2c', seed: 431, wob: 0.5 });
  ink([M, E], { w: 5.2, col: '#3f6b78', alpha: 0.72, seed: 432, wob: 0.5 });
  const rot = Math.atan2(E[1] - P[1], E[0] - P[0]) - Math.PI / 2;
  const bp = [lerp(P[0], E[0], 0.88), lerp(P[1], E[1], 0.88)];
  shape(ell(bp[0], bp[1], 14, 30, rot, 0, TAU, 22), '#fbf6ea', { w: 4.0, seed: 433, wob: 0.5, col: '#3b302a', alpha: 0.92 });
  ink(ell(P[0], P[1] - 4, 9, 7, 0, 0, TAU, 12), { w: 4.0, col: '#3b302a', seed: 436, wob: 0.4 });
  const rp = clamp((s + 0.4) / 1.2) * rowK(t);
  for (let k = 0; k < 2; k++) ink(ell(E[0], 4 + k * 4, 36 + k * 22 + 8 * rp, 10 + k * 4, 0, 0.12 * Math.PI, 0.88 * Math.PI, 12), { w: 3.0, col: SEA_DK, alpha: 0.5 * (1 - k * 0.3) * (0.3 + 0.7 * rp), seed: 440 + k, wob: 0.4 });
}

// ---------- the hero's boat ----------
function drawHeroBoat(t, x, y, ang) {
  const st = heroPose(t), ex = heroExpr(t);
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  blob(ell(0, 30, 200, 24, 0, 0, TAU, 24), SEA_DK, { dx: 0, dy: 0, alpha: 0.30, rough: 3.4, seed: 411 });
  boatSide({ fill: '#e4532c', shade: '#a8371a', line: '#3b302a', seed: 401,
    seat: () => { ctx.save(); ctx.translate(-20, -52); person({ x: 0, y: 0, s: 0.92, face: 1, pose: st, kind: 'hw', expr: ex, t, pop: 1 }); ctx.restore(); } });
  drawOar(t);
  ctx.restore();
}

// ---------- the other boat, side view (bow on the right, later scaled -1 to face left) ----------
function drawEmptySide(t, pm) {
  ctx.save(); ctx.translate(pm, 0);              // 1 = bow right, -1 = bow left
  blob(ell(0, 30, 196, 22, 0, 0, TAU, 22), SEA_DK, { dx: 0, dy: 0, alpha: 0.30, rough: 3.2, seed: 371 });
  boatSide({ fill: '#d9c19b', shade: '#8f7550', line: '#6f5a42', seed: 361 });
  ctx.restore();
}

// ---------- the empty boat from above: three bench seats, nobody on them ----------
const TOPB = [[-198, 0], [-160, -40], [-100, -56], [-30, -60], [50, -58], [120, -46], [176, -24], [202, 0], [176, 24], [120, 46], [50, 58], [-30, 60], [-100, 56], [-160, 40]];
function drawTopBoat(t) {
  blob(ell(6, 14, 200, 62, 0, 0, TAU, 26), SEA_DK, { dx: 0, dy: 0, alpha: 0.26, rough: 3.2, seed: 311 });
  shape(TOPB, '#dcc39d', { w: 6.0, seed: 321, wob: 0.6, col: '#6f5a42' });
  shape(TOPB.map(([x, y]) => [x * 0.85, y * 0.79]), '#f6ecda', { w: 4.0, seed: 322, wob: 0.5, col: '#6f5a42' });
  for (let k = -2; k <= 2; k++) {
    const yy = k * 15, half = 150 * Math.sqrt(Math.max(0.06, 1 - Math.pow(yy / 52, 2)));
    ink([[-half, yy + 1], [-half * 0.4, yy], [half * 0.4, yy], [half, yy]], { w: 2.4, col: '#9a8264', alpha: 0.65, seed: 330 + k, wob: 0.5 });
  }
  [[-84, 44], [22, 54], [108, 38]].forEach(([bx, hw], i) => {
    shape([[bx - 13, -hw], [bx + 13, -hw], [bx + 15, hw], [bx - 15, hw]], '#d3b68c', { w: 4.2, seed: 340 + i, wob: 0.4, col: '#6f5a42' });
    ink([[bx - 9, -hw + 6], [bx - 9, hw - 6]], { w: 2.2, col: '#8a7154', alpha: 0.7, seed: 345 + i, wob: 0.3 });
  });
  for (let k = 0; k < 3; k++) ink(ell(-138 + 3 * k, 2, 30 - 7 * k, 22 - 5 * k, 0.1, 0, TAU * 0.93, 22), { w: 3.4, col: '#8a6f45', seed: 350 + k, wob: 0.5 });
  ink([[-58, -36], [20, -14], [88, 2]], { w: 4.6, col: '#8a6a44', seed: 356, wob: 0.5 });
  shape(ell(96, 4, 15, 8, 0.3, 0, TAU, 16), '#dcc39d', { w: 3.4, seed: 357, wob: 0.4, col: '#6f5a42' });
  ink([[-40, 34], [30, 36], [84, 30]], { w: 4.6, col: '#8a6a44', seed: 358, wob: 0.5 });
}
function drawEmpty(t, x, y, ang, alpha = 1) {
  const c = Math.cos(ang), ac = Math.abs(c);
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y);
  if (c >= 0) { ctx.rotate(-ang * 0.3); ctx.scale(-Math.max(0.05, c), 1); drawEmptySide(t, 1); }
  else { ctx.rotate(ang); ctx.scale(Math.max(0.05, ac), 1); drawTopBoat(t); }
  ctx.restore();
}

// ---------- Scene A: the lake ----------
function drawLakeScene(t) {
  drawLake(t);
  drawMist(t);
  drawWake(t, heroX(t), WY, 1, rowK(t));
  drawWake(t, emptyX(t), WY + 4, -1, 0.4 + (t > PUSH ? 0.3 : 0));
  drawHeroBoat(t, heroX(t), WY, heroAng(t));
  const ea = (t < 3.4) ? 0 : lerp(0.25, 1, clamp((t - 3.4) / 2.2));
  drawEmpty(t, emptyX(t), WY + 4, emptyAng(t), ea * clamp((t - 3.2) / 0.5));
  drawBumpFx(t);
  const amt = angerAmt(t);
  if (amt > 0.015) scribCloud(t, heroX(t) + 80, WY - 268, amt);
  drawHey(t);
  // "..." from the silent boat
  if (t > 15.35 && t < 17.1) {
    const a = clamp((t - 15.35) / 0.25) * clamp((17.1 - t) / 0.35);
    for (let k = 0; k < 3; k++) { const x = emptyX(t) - 46 + k * 40, y = WY - 252 - 6 * Math.sin(t * 3 + k); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = INK; circlePath(ctx, x, y, 8); ctx.restore(); }
  }
  // "?" at the reveal
  if (t > 19.62 && t < 21.95) {
    const pin = eback(clamp((t - 19.62) / 0.22)), pout = clamp((21.95 - t) / 0.4);
    ctx.save(); ctx.translate(emptyX(t) - 14, WY - 330 - 6 * Math.sin(t * 2.4)); ctx.rotate(0.1); const sc = pin * (0.45 + 0.55 * pout); ctx.scale(sc, sc); ctx.globalAlpha = pout;
    writeText('?', 0, 0, { font: 'PM', size: 118, t: 1, t0: 0, d: 0.01, align: 'center', col: ACC });
    ctx.restore();
  }
}
