// =====================================================================
// Actors: the hill, the block, rollers, the flag, and the three people
// =====================================================================
const HILL = { x0: 20, y0: 1630, x1: 960, y1: 1110, k: 1.15 };
function hillY(x) { if (x >= HILL.x1) return HILL.y1; if (x <= HILL.x0) return HILL.y0; const u = (x - HILL.x0) / (HILL.x1 - HILL.x0); return HILL.y0 - (HILL.y0 - HILL.y1) * Math.pow(u, HILL.k); }
function hillA(x) { const a = Math.max(HILL.x0, x - 5), b = Math.min(HILL.x1, x + 5); return Math.atan2(hillY(b) - hillY(a), b - a); }
const slopePts = (xa, xb) => { const P = []; for (let x = xa; x <= xb; x += 8) P.push([x, hillY(x)]); P.push([xb, hillY(xb)]); return P; };

// ---- the hill (drawn once on the stage: 3.45 - 5.35) ----
function drawHill(t) {
  if (t < 3.45) return;
  const p = clamp((t - 3.45) / 1.7);
  ink([[20, 1632], [200, hillY(200) + 2], [430, hillY(430)], [640, hillY(640)], [820, hillY(820)], [960, 1110], [1085, 1110]], { w: 5.2, p: eio(p), seed: 11, wob: 1.0 });
  // hatching under the slope
  for (let i = 0; i < 26; i++) {
    const x = 60 + i * 35 + (hash(i + 7) - 0.5) * 12, t0 = 4.35 + i * 0.032;
    const q = clamp((t - t0) / 0.14); if (q <= 0) continue;
    const y = hillY(x), l = 26 + hash(i + 21) * 16;
    ink([[x, y + 8], [x - l * 0.62, y + 8 + l * 0.75]], { w: 2.0, col: LIGHT, alpha: 0.85, p: q, seed: 50 + i, wob: 0.4 });
  }
  // grass tufts along the slope and the plateau
  for (let i = 0; i < 10; i++) {
    const x = 140 + i * 96 + (hash(i + 31) - 0.5) * 30, t0 = 4.7 + i * 0.06, q = clamp((t - t0) / 0.16); if (q <= 0) continue;
    const y = hillY(x) - 2, s = 11 + hash(i + 3) * 5;
    ink([[x - s * 0.8, y - s], [x - s * 0.35, y - 1], [x, y - s * 1.2]], { w: 2.6, p: q, seed: 70 + i, wob: 0.3 });
    ink([[x + s * 0.1, y - 1], [x + s * 0.45, y - s * 0.9]], { w: 2.4, p: q, seed: 90 + i, wob: 0.3 });
  }
}

// ---- the flag on the summit ----
const FLAG = { x: 1000, base: 1110, top: 898 };
function drawFlag(t, o = {}) {
  const x = o.x ?? FLAG.x, base = o.base ?? FLAG.base, top = o.top ?? FLAG.top, sc = o.sc ?? 1;
  const p = o.p ?? clamp((t - (o.t0 ?? 4.95)) / 0.5); if (p <= 0) return;
  ink([[x, base], [x + 1, (base + top) / 2], [x, top]], { w: 4.6 * sc, p: clamp(p / 0.7), seed: 201, wob: 0.5 });
  if (p > 0.6) {
    const fp = clamp((p - 0.6) / 0.4), len = (o.len ?? 78) * sc, h = (o.h ?? 50) * sc;
    const wv = (u) => Math.sin(t * 4.2 + u * 2.6 + x * 0.01) * 5 * sc * u;
    const A = [x, top - 2 * sc], B0 = [x + len * 0.55, top - 2 * sc + 5 * sc + wv(0.5) * 0.4], B1 = [x + len * 0.55, top + h + 5 * sc + wv(0.5) * 0.6], C = [x, top + h];
    const poly = fp < 1 ? [A, [lerp(A[0], B0[0], fp), lerp(A[1], B0[1], fp)], [lerp(C[0], B1[0], fp), lerp(C[1], B1[1], fp)], C] : [A, B0, B1, C];
    // little wave along the trailing edge
    const polyW = []; if (fp >= 1) { polyW.push(A, [x + len * 0.3, top + 0.5 * sc + wv(0.3) * 0.5], B0, [(B0[0] + B1[0]) / 2 + 7 * sc, (B0[1] + B1[1]) / 2 + wv(0.75)], B1, [x + len * 0.3, top + h * 0.55 + wv(0.3) * 0.7], C); }
    blob(polyW.length ? polyW : poly, ACC, { dx: 4, dy: 4, alpha: 0.93, p: clamp(fp * 1.8), ang: 0.3, seed: 205 + (o.seed || 0) });
    ink(polyW.length ? polyW.concat([polyW[0]]) : poly, { w: 3.4 * sc, p: fp, seed: 203, wob: 0.5 });
  }
}

// ---- the block ----
const BLK = 156;
function drawBlock(cx, cy, ang, t, o = {}) {
  const sc = o.sc ?? 1, half = (BLK / 2) * sc, pp = o.p ?? 1; if (pp <= 0) return;
  const P = rotP([[-half, -half], [half, -half], [half, half], [-half, half]], 0, 0, ang).map(([x, y]) => [cx + x, cy + y]);
  // colour first (offset, slightly outside), then lines
  blob(P, ACC, { dx: 7 * sc, dy: 7 * sc, alpha: 0.90, p: clamp((pp - 0.34) / 0.66), ang: -0.6, seed: 301, rough: 2.0 * sc });
  const cp = clamp(pp / 0.42);
  ink(P.concat([P[0], P[1]]), { w: 5.2 * sc, p: cp, seed: 302, wob: 0.9 });
  // inner marks: a chiselled edge + a highlight, rotate with the block
  const L = (x, y) => [cx + x * Math.cos(ang) - y * Math.sin(ang), cy + x * Math.sin(ang) + y * Math.cos(ang)];
  const l2 = clamp((pp - 0.45) / 0.35);
  ink([L(-half * 0.52, -half * 0.62), L(-half * 0.18, -half * 0.5), L(-half * 0.05, -half * 0.25)], { w: 3.4 * sc, p: l2, seed: 305, wob: 0.5, col: '#5a1e10', alpha: 0.75 });
  ink([L(half * 0.3, half * 0.62), L(half * 0.62, half * 0.3)], { w: 3.2 * sc, p: l2, seed: 306, wob: 0.4, col: '#5a1e10', alpha: 0.7 });
  ink([L(half * 0.55, -half * 0.55), L(half * 0.2, -half * 0.42), L(half * 0.02, -half * 0.15)], { w: 3.0 * sc, p: l2, seed: 307, wob: 0.5, col: '#7c2a14', alpha: 0.6 });
}

// ---- a roller (log) ----
function drawRoller(cx, cy, r, spin, t, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  const P = ell(cx, cy, r, r, 0, 0, TAU, 26);
  blob(P, '#e8b06a', { dx: 4, dy: 4, alpha: 0.9, p: clamp(p * 1.3), ang: 0.4, seed: 320 + r });
  ink(P, { w: 4.0, p, seed: 321 + r, wob: 0.5 });
  // wood rings + rotating spoke mark so the spin reads
  for (let k = 0; k < 2; k++) {
    const a = spin + k * Math.PI / 2;
    ink([[cx + Math.cos(a) * r * 0.15, cy + Math.sin(a) * r * 0.15], [cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82]], { w: 3.0, p, seed: 330 + k, wob: 0.3, col: '#6b4a2b', alpha: 0.8 });
  }
  ctx.save(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx, cy, 2.8, 0, TAU); ctx.fill(); ctx.restore();
}

// =====================================================================
// People: a simple marker figure. Local coords: feet at (0,0), facing +x.
// =====================================================================
const POSES = {
  stand: (t) => ({ theta: 0.02, bob: Math.sin(t * 1.6) * 1.2, armB: [1.62, 1.5], armF: [1.46, 1.62], legB: [1.56, 1.58], legF: [1.7, 1.56], tilt: 0 }),
  watch: (t) => ({ theta: -0.04, bob: Math.sin(t * 1.5) * 1.0, armB: [1.5, 1.75], armF: [1.42, 1.6], legB: [1.55, 1.58], legF: [1.7, 1.56], tilt: 0 }),
  push: (t, ph = 0, hard = 0) => {
    const b = Math.sin(ph) * (hard ? 3.4 : 2.6), a = 0.46 + hard * 0.10;
    const s = Math.sin(ph * 0.5);
    return { theta: a + s * 0.03, bob: b, armB: [0.22 - s * 0.06, 0.04], armF: [0.12 + s * 0.06, 0.0], legB: [1.92 + s * 0.10, 2.04 + s * 0.10], legF: [1.12 - s * 0.10, 1.48 - s * 0.06], tilt: 0.05 };
  },
  quit: (t) => ({ theta: -0.02, bob: 0, armB: [-1.08, -1.38], armF: [-1.22, -1.52], legB: [1.56, 1.58], legF: [1.7, 1.56], tilt: -0.06 }),
  walk: (t, ph = 0) => {
    const s = Math.sin(ph), c = Math.cos(ph);
    return { theta: 0.06, bob: -Math.abs(c) * 3.2, armB: [1.5 - s * 0.5, 1.42 - s * 0.45], armF: [1.5 + s * 0.5, 1.42 + s * 0.45], legB: [1.57 - s * 0.5, 1.57 - s * 0.42], legF: [1.57 + s * 0.5, 1.57 + s * 0.42], tilt: 0 };
  },
  tired: (t) => ({ theta: 0.92, bob: Math.sin(t * 5.2) * 1.6, armB: [1.05, 1.32], armF: [1.1, 1.36], legB: [1.6, 1.58], legF: [1.42, 1.6], tilt: 0.35 }),
  think: (t) => ({ theta: -0.03, bob: Math.sin(t * 1.8) * 0.9, armB: [1.18, 2.0], armF: [0.52, -1.28 + Math.sin(t * 2.6) * 0.05], legB: [1.56, 1.58], legF: [1.7, 1.56], tilt: -0.1 }),
  idea: (t) => ({ theta: -0.05, bob: Math.sin(t * 7) * 1.4, armB: [1.55, 1.72], armF: [-1.28, -1.56], legB: [1.56, 1.58], legF: [1.7, 1.56], tilt: -0.14 }),
  point: (t) => ({ theta: 0.12, bob: Math.sin(t * 2) * 0.8, armB: [1.6, 1.74], armF: [0.08, -0.02], legB: [1.58, 1.58], legF: [1.44, 1.6], tilt: 0.04 }),
  leverHigh: (t) => ({ theta: 0.36, bob: 0, armB: [0.62, 0.66], armF: [0.5, 0.58], legB: [1.78, 1.9], legF: [1.22, 1.5], tilt: 0.1 }),
  leverLow: (t) => ({ theta: 0.62, bob: 0, armB: [1.02, 1.16], armF: [0.95, 1.1], legB: [1.8, 1.86], legF: [1.18, 1.48], tilt: 0.16 }),
  shove: (t) => ({ theta: 0.55, bob: 0, armB: [0.2, 0.05], armF: [0.1, 0.0], legB: [1.98, 2.06], legF: [1.1, 1.46], tilt: 0.06 }),
  cheer: (t) => ({ theta: -0.02, bob: Math.abs(Math.sin(t * 6.5)) * -5, armB: [-1.18, -1.45 + Math.sin(t * 8) * 0.08], armF: [-1.3, -1.56 - Math.sin(t * 8) * 0.08], legB: [1.56, 1.58], legF: [1.7, 1.56], tilt: -0.08 }),
};

function limb(a, l1, a1, l2, a2) {
  const b = [a[0] + Math.cos(a1) * l1, a[1] + Math.sin(a1) * l1];
  return [a, b, [b[0] + Math.cos(a2) * l2, b[1] + Math.sin(a2) * l2]];
}

// p: {x, y, s, face, pose, kind, expr, t, pop, alpha}
function person(p) {
  const s = p.s ?? 1, face = p.face ?? 1, pop = p.pop ?? 1; if (pop <= 0) return;
  const pose = p.pose, kind = p.kind || 'hw', t = p.t;
  const bulk = kind === 'strong' ? 1.28 : kind === 'dreamer' ? 0.95 : 1.05;
  const th = pose.theta, sn = Math.sin(th), cs = Math.cos(th);
  const hip = [0, -112 + (pose.bob || 0)];
  const neck = [hip[0] + sn * 92, hip[1] - cs * 92];
  const px = cs, py = sn; // forward perpendicular to the torso
  const shF = [neck[0] + px * 7 * bulk, neck[1] + py * 7 * bulk + 5];
  const shB = [neck[0] - px * 9 * bulk, neck[1] - py * 9 * bulk + 5];
  const head = [neck[0] + sn * 33, neck[1] - cs * 33];
  const hipB = [hip[0] - px * 8 * bulk, hip[1] - py * 8 * bulk], hipF = [hip[0] + px * 8 * bulk, hip[1] + py * 8 * bulk];
  const legB = limb(hipB, 56, pose.legB[0], 58, pose.legB[1]);
  const legF = limb(hipF, 56, pose.legF[0], 58, pose.legF[1]);
  const armB = limb(shB, 48, pose.armB[0], 46, pose.armB[1]);
  const armF = limb(shF, 48, pose.armF[0], 46, pose.armF[1]);
  const lw = 5.4 * bulk, aw = 4.8 * bulk, tw = 4.2 * bulk;
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(face * s * Math.max(0.001, eback(pop)), s * Math.max(0.001, eback(pop)));
  ctx.globalAlpha *= (p.alpha ?? 1);
  // back limbs first (lighter)
  ink(legB, { w: lw, alpha: 0.72, seed: 401, wob: 0.4 });
  ink([legB[2], [legB[2][0] + 22, legB[2][1] + 3]], { w: lw * 0.95, alpha: 0.72, seed: 402, wob: 0.3 });
  ink(armB, { w: aw, alpha: 0.72, seed: 403, wob: 0.4 });
  // torso
  ink([shB, hipB, [hipB[0] + (hipF[0] - hipB[0]) * 0.5, hipB[1] + 3], hipF, shF], { w: tw, seed: 404, wob: 0.5 });
  // a small collar tick on the chest
  ink([[shB[0] + (shF[0] - shB[0]) * 0.55, shB[1] + (shF[1] - shB[1]) * 0.55 + 4], [shB[0] + (shF[0] - shB[0]) * 0.6, shB[1] + (shF[1] - shB[1]) * 0.6 + 26]], { w: 3.0, alpha: 0.65, seed: 405, wob: 0.3 });
  // front leg
  ink(legF, { w: lw, seed: 406, wob: 0.4 });
  ink([legF[2], [legF[2][0] + 24, legF[2][1] + 3]], { w: lw * 0.95, seed: 407, wob: 0.3 });
  // head
  const hc = [head[0], head[1]];
  const hp = ell(hc[0], hc[1], 30, 29, 0, -0.4, -0.4 + TAU * 1.03, 26, 0.02);
  ink(hp, { w: 4.4, seed: 408, wob: 0.5 });
  ink([neck, [hc[0] - sn * 8, hc[1] - cs * -26 + 18]], { w: 4.4, seed: 409, wob: 0.2 });
  // face + accessories, tilted with head
  ctx.save(); ctx.translate(hc[0], hc[1]); ctx.rotate(pose.tilt + th * 0.35);
  const ex = p.expr || 'neutral';
  // eyes
  if (ex === 'done') {
    ink([[-2, -8], [7, -1]], { w: 3.4, seed: 420, wob: 0.2 }); ink([[-2, -1], [7, -8]], { w: 3.4, seed: 421, wob: 0.2 });
    ink([[10, -8], [19, -1]], { w: 3.4, seed: 422, wob: 0.2 }); ink([[10, -1], [19, -8]], { w: 3.4, seed: 423, wob: 0.2 });
  } else {
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(3, -4, 2.7, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(16, -4, 2.7, 0, TAU); ctx.fill();
  }
  // brows
  if (ex === 'effort' || ex === 'tired') { ink([[-2, -13], [8, -11]], { w: 3.2, seed: 424, wob: 0.2 }); ink([[11, -11], [20, -13]], { w: 3.2, seed: 425, wob: 0.2 }); }
  if (ex === 'think') { ink([[-2, -14], [8, -15]], { w: 3.0, seed: 424, wob: 0.2 }); ink([[11, -16], [20, -12]], { w: 3.0, seed: 425, wob: 0.2 }); }
  // mouth
  if (ex === 'happy') { ink([[3, 8], [9, 13], [16, 8]], { w: 3.2, seed: 426, wob: 0.2 }); }
  else if (ex === 'effort' || ex === 'tired') { ink([[5, 12], [10, 10], [15, 12]], { w: 3.2, seed: 426, wob: 0.2 }); }
  else if (ex === 'think') { ink([[6, 11], [13, 10]], { w: 3.0, seed: 426, wob: 0.2 }); }
  else if (ex === 'done') { ink([[5, 12], [14, 11]], { w: 3.2, seed: 426, wob: 0.2 }); }
  else { ink([[5, 9], [10, 12], [15, 9]], { w: 3.0, seed: 426, wob: 0.2 }); }
  // kind accessories
  if (kind === 'strong') {
    // red headband + tails
    ink([[-28, -10], [-8, -15], [12, -16], [29, -12]], { w: 7.2, col: ACC, seed: 430, wob: 0.4 });
    ink([[-28, -5], [-8, -10], [12, -11], [29, -7]], { w: 4.2, col: ACC, seed: 431, wob: 0.4 });
    ink([[-28, -9], [-44, -2 + Math.sin(t * 8) * 3], [-52, 8 + Math.sin(t * 8 + 1) * 4]], { w: 4.2, col: ACC, seed: 432, wob: 0.4 });
    ink([[-28, -8], [-46, 6 + Math.sin(t * 8 + 2) * 3], [-50, 16]], { w: 4.0, col: ACC, seed: 433, wob: 0.4 });
  } else if (kind === 'hw') {
    // baseball cap: dome + brim
    ink([[-30, -13], [-22, -25], [-4, -32], [16, -30], [28, -20], [31, -12]], { w: 4.6, seed: 440, wob: 0.4 });
    ink([[-30, -13], [-2, -17], [31, -12]], { w: 4.2, seed: 441, wob: 0.4 });
    ink([[26, -13], [44, -11], [52, -7], [40, -4], [27, -7]], { w: 4.4, seed: 442, wob: 0.4 });
    ink([[0, -30], [1, -34]], { w: 4.0, seed: 443, wob: 0.2 });
  } else {
    // messy tuft
    ink([[-16, -24], [-24, -40], [-8, -31]], { w: 4.2, seed: 450, wob: 0.3 });
    ink([[-6, -30], [-2, -45], [6, -31]], { w: 4.2, seed: 451, wob: 0.3 });
    ink([[6, -30], [16, -41], [16, -26]], { w: 4.0, seed: 452, wob: 0.3 });
    // round glasses
    const g1 = ell(3, -4, 9, 9, 0, 0, TAU, 16), g2 = ell(16, -4, 9, 9, 0, 0, TAU, 16);
    ink(g1, { w: 2.8, seed: 453, wob: 0.2 }); ink(g2, { w: 2.8, seed: 454, wob: 0.2 });
    ink([[12, -5], [7, -5]], { w: 2.6, seed: 455, wob: 0.1 });
  }
  ctx.restore();
  // front arm on top
  ink(armF, { w: aw, seed: 460, wob: 0.4 });
  ctx.fillStyle = INK;
  for (const h of [armF[2], armB[2]]) { ctx.beginPath(); ctx.arc(h[0], h[1], 5.2 * bulk, 0, TAU); ctx.fill(); }
  ctx.restore();
  return { handF: armF[2], handB: armB[2], head: hc, neck };
}
