// =====================================================================
// figures.js — the cast, drawn in the picture-book style of the brief:
// paper-white heads and shirts, ONE red-orange body colour, loose
// black ink line, tiny legs and sneakers. Borrowed lemo-opuscar habits:
//   · one body construction for the whole cast, told apart by colour,
//     size, hair and shoes (game-show / midcentury-toon)
//   · fill first, then outline, per part (instruction-manual)
//   · wobbling marker ink from engine.js (ipad-sketch)
// Loaded after actors.js: its person() and POSES replace the originals.
// =====================================================================
const FIG = { red: '#e4532c', redDk: '#a8371a', ink: '#211c19', white: '#fbf6ea' };
const ARM1 = 33, ARM2 = 33;      // upper arm, forearm (px at s = 1)

// filled, then inked, closed shape (pts are a smooth guide polygon)
function shape(pts, fill, o = {}) {
  const P = o.raw ? pts : spline(pts, 1.8);
  if (fill) { ctx.save(); ctx.globalAlpha *= (o.alpha ?? 1); ctx.fillStyle = fill; fillPoly(ctx, P); ctx.restore(); }
  if (o.w) ink(P.concat([P[0], P[1]]), { raw: true, w: o.w, col: o.col ?? FIG.ink, seed: o.seed ?? 9, wob: o.wob ?? 0.45, alpha: o.alpha ?? 1 });
  return P;
}

const TORSO = (rx, ry) => [
  [0, ry], [0.58 * rx, 0.82 * ry], [0.97 * rx, 0.30 * ry], [0.99 * rx, -0.10 * ry], [0.80 * rx, -0.58 * ry],
  [0.42 * rx, -0.90 * ry], [0, -0.99 * ry], [-0.42 * rx, -0.90 * ry], [-0.80 * rx, -0.58 * ry],
  [-0.99 * rx, -0.10 * ry], [-0.97 * rx, 0.30 * ry], [-0.58 * rx, 0.82 * ry]];

const HEADP = [[-27, 3], [-25, -13], [-13, -26], [3, -29], [17, -26], [26, -15], [27, -5], [24, 1],
  [29, 6], [36, 9], [30, 13], [24, 15], [22, 21], [13, 27], [-4, 28], [-18, 21], [-25, 13]];

// ---- the three heads of hair (head-local, facing +x) ----
function hairStrong() {
  // paper-white side quiff, then a red headband with two tails
  shape([[2, -27], [4, -39], [15, -46], [28, -43], [22, -36], [31, -33], [19, -26], [9, -24]], FIG.white, { w: 4.4, seed: 751, wob: 0.4 });
  ink([[17, -37], [21, -33], [17, -29]], { w: 3.0, seed: 752, wob: 0.3 });
  // band (multiply keeps the paper feel)
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = FIG.red;
  fillPoly(ctx, spline([[-28, -14], [-8, -19], [12, -19], [27, -12], [27, -3], [12, -9], [-8, -9], [-28, -4]], 1.8)); ctx.restore();
  ink([[-28, -14], [-8, -19], [12, -19], [27, -12]], { w: 4.2, seed: 753, wob: 0.35 });
  ink([[-28, -4], [-8, -9], [12, -9], [27, -3]], { w: 4.2, seed: 754, wob: 0.35 });
  // tails, waving behind the head
  const w1 = Math.sin(figT * 8) * 4, w2 = Math.sin(figT * 8 + 1.2) * 4;
  ink([[-27, -11], [-42, -8 + w1], [-54, 2 + w2]], { w: 7.0, col: FIG.red, seed: 755, wob: 0.4 });
  ink([[-27, -7], [-43, 4 + w2], [-52, 15 + w1]], { w: 6.4, col: FIG.red, seed: 756, wob: 0.4 });
}
function hairHW() {
  // dark hair cap, little top bun
  ctx.save(); ctx.fillStyle = FIG.ink; ctx.beginPath(); ctx.arc(-13, -36, 10.5, 0, TAU); ctx.fill(); ctx.restore();
  ink([[-23, -12], [-17, -23], [-5, -30], [9, -31], [20, -25], [26, -15]], { w: 6.5, seed: 761, wob: 0.35 });
  ink([[-24, -8], [-31, -4], [-35, 2]], { w: 4.2, seed: 762, wob: 0.3 });
}
function hairDreamer() {
  // curly cloud of curls
  shape([[-28, -10], [-29, -22], [-20, -28], [-16, -38], [-6, -42], [2, -35], [10, -42], [20, -37], [22, -28], [29, -21], [27, -10], [18, -16], [6, -22], [-8, -22], [-20, -15]],
    FIG.white, { w: 4.4, seed: 771, wob: 0.4 });
  ink([[-19, -30], [-15, -35]], { w: 3.0, seed: 772, wob: 0.2 });
  ink([[3, -33], [7, -37]], { w: 3.0, seed: 773, wob: 0.2 });
  ink([[16, -31], [20, -28]], { w: 3.0, seed: 774, wob: 0.2 });
}

let figT = 0;   // current figure time (for the waving headband tails)

// legs: 30 + 32, with sneakers
function legDraw(hipJ, a1, a2, shoe, seed, alpha) {
  const L = limb(hipJ, 30, a1, 32, a2);
  ink(L, { w: 5.2, col: FIG.ink, alpha, seed, wob: 0.3 });
  const f = L[2];
  const P = ell(f[0] + 7, f[1] + 3.5, 16, 7.2, 0, 0, TAU, 20);
  shape(P, shoe, { raw: true, w: 4.0, seed: seed + 1, alpha, wob: 0.3 });
  ink([[f[0] - 6, f[1] + 10], [f[0] + 9, f[1] + 10.8], [f[0] + 21, f[1] + 8]], { w: 3.0, col: FIG.ink, alpha: alpha * 0.9, seed: seed + 2, wob: 0.25 });
}

function armDraw(sh, a1, a2, seed, alpha, limbCol) {
  const L = limb(sh, ARM1, a1, ARM2, a2);
  // sleeve: the upper arm in the body colour, thicker; bare forearm as a thin ink line
  ink([L[0], L[1]], { w: 9.0, col: limbCol, alpha, seed, wob: 0.3 });
  ink([L[0], L[1], L[2]], { w: 4.8, col: FIG.ink, alpha, seed: seed + 1, wob: 0.3 });
  const h = L[2];
  ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = FIG.white; ctx.beginPath(); ctx.arc(h[0], h[1], 5.2, 0, TAU); ctx.fill();
  ctx.lineWidth = 3.2; ctx.strokeStyle = FIG.ink; ctx.stroke(); ctx.restore();
}

// p: {x, y, s, face, pose, kind, expr, t, pop, alpha}
function person(p) {
  const s = p.s ?? 1, face = p.face ?? 1, pop = p.pop ?? 1; if (pop <= 0) return;
  const pose = p.pose, kind = p.kind || 'hw', t = p.t; figT = t;
  const cfg = {
    strong: { rx: 47, ry: 61, arm: 47, body: FIG.red, shoe: FIG.white, sc: 1.08 },
    hw: { rx: 40, ry: 57, arm: 41, body: FIG.red, shoe: FIG.white, sc: 1.0 },
    dreamer: { rx: 35, ry: 55, arm: 35, body: FIG.white, shoe: FIG.red, sc: 0.98 },
  }[kind];
  const th = pose.theta || 0, sn = Math.sin(th), cs = Math.cos(th), bob = pose.bob || 0;
  const f = [cs, sn], u = [sn, -cs];
  const hip = [0, -62 + bob];
  const C = [hip[0] + u[0] * 58, hip[1] + u[1] * 58];
  const T = ([xf, yu]) => [C[0] + f[0] * xf + u[0] * yu, C[1] + f[1] * xf + u[1] * yu];
  const neck = [hip[0] + u[0] * 114, hip[1] + u[1] * 114];
  const hcBase = [neck[0] + u[0] * 24 + f[0] * 3, neck[1] + u[1] * 24 + f[1] * 3];
  const shF = T([cfg.rx * 0.66, 38]), shB = T([-cfg.rx * 0.30, 38]);
  const hipF = [hip[0] + f[0] * 12, hip[1] + f[1] * 4], hipB = [hip[0] - f[0] * 12, hip[1] - f[1] * 4];

  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(face * s * Math.max(0.001, eback(pop)), s * Math.max(0.001, eback(pop)));
  ctx.globalAlpha *= (p.alpha ?? 1);

  // --- back arm & back leg ---
  const armFHang = pose.armF[0] > 1.15 && pose.armF[0] < 2.0;
  if (armFHang) armDraw(shF, pose.armF[0], pose.armF[1], 812, 0.9, cfg.body);
  armDraw(shB, pose.armB[0], pose.armB[1], 808, 0.9, cfg.body);
  legDraw(hipB, pose.legB[0], pose.legB[1], cfg.shoe, 801, 0.95);

  // --- torso: one big bean, filled then inked ---
  const TP = TORSO(cfg.rx, cfg.ry).map(T);
  shape(TP, cfg.body, { w: 5.6, seed: 820, wob: 0.5 });
  // a single inner contour arc — the hand-drawn "form" mark from the reference
  ink([T([-cfg.rx * 0.50, 30]), T([-cfg.rx * 0.18, 16]), T([cfg.rx * 0.02, -8])],
    { w: 4.6, col: kind === 'dreamer' ? FIG.ink : FIG.redDk, alpha: 0.9, seed: 822, wob: 0.4 });
  // dreamer's white shirt: a little collar + pocket so it does not read as an empty outline
  if (kind === 'dreamer') {
    ink([T([8, 44]), T([15, 33]), T([22, 44])], { w: 3.4, col: FIG.ink, seed: 824, wob: 0.3 });
    ink([T([-2, 4]), T([11, 2]), T([12, -13]), T([-2, -12])], { w: 3.2, col: FIG.ink, seed: 825, wob: 0.3 });
  }
  if (kind === 'hw') {
    // rolled sleeve cuff tick on the belly side
    ink([T([-6, 22]), T([6, 20])], { w: 3.4, col: FIG.redDk, alpha: 0.85, seed: 826, wob: 0.3 });
  }

  // --- front leg ---
  legDraw(hipF, pose.legF[0], pose.legF[1], cfg.shoe, 804, 1);

  // --- neck and head ---
  ink([[neck[0] - f[0] * 4, neck[1] - f[1] * 4], [hcBase[0] - u[0] * 12, hcBase[1] - u[1] * 12]], { w: 4.6, col: FIG.ink, seed: 830, wob: 0.2 });
  const hr = (pose.tilt || 0) + th * 0.45;
  ctx.save(); ctx.translate(hcBase[0], hcBase[1]); ctx.rotate(hr);
  // head fill + outline (paper white, ink line)
  shape(HEADP, FIG.white, { w: 5.0, seed: 832, wob: 0.45 });
  // face
  const ex = p.expr || 'neutral';
  ctx.fillStyle = FIG.ink;
  if (ex === 'done' || ex === 'tired') {
    ink([[6, -5], [10, -6.4], [15, -5]], { w: 3.6, col: FIG.ink, seed: 834, wob: 0.2 });
  } else {
    const ey = ex === 'think' ? -8 : -5;
    ctx.beginPath(); ctx.arc(10.5, ey, ex === 'happy' || ex === 'idea' ? 3.1 : (ex === 'angry' || ex === 'shout' || ex === 'surprised') ? 3.2 : 2.7, 0, TAU); ctx.fill();
    if (ex === 'happy' || ex === 'idea') { ink([[5, ey - 5], [10, ey - 7.5], [16, ey - 5]], { w: 2.8, col: FIG.ink, seed: 835, wob: 0.2 }); }
    if (ex === 'surprised') { ctx.save(); ctx.fillStyle = FIG.white; ctx.beginPath(); ctx.arc(11.8, ey - 1.1, 1.05, 0, TAU); ctx.fill(); ctx.restore(); }
  }
  if (ex === 'effort') { ink([[4, -12], [15, -9.5]], { w: 3.6, col: FIG.ink, seed: 836, wob: 0.2 }); }
  if (ex === 'tired') { ink([[5, -12], [15, -11]], { w: 3.4, col: FIG.ink, seed: 837, wob: 0.2 }); }
  if (ex === 'think') { ink([[4, -16], [10, -17], [16, -14]], { w: 3.2, col: FIG.ink, seed: 838, wob: 0.2 }); }
  if (ex === 'angry' || ex === 'shout') { ink([[3, -16], [9, -12.5], [17, -9.5]], { w: 4.4, col: FIG.ink, seed: 839, wob: 0.2 }); }
  if (ex === 'surprised') { ink([[5, -15], [10.5, -18], [16.5, -15.5]], { w: 3.2, col: FIG.ink, seed: 838, wob: 0.2 }); }
  if (ex === 'happy' || ex === 'idea' || ex === 'cheer') ink([[16, 14], [21, 18], [27, 13]], { w: 3.6, col: FIG.ink, seed: 840, wob: 0.25 });
  else if (ex === 'angry' || ex === 'shout') { ctx.beginPath(); ctx.ellipse(22, 17, ex === 'shout' ? 5.0 : 4.2, ex === 'shout' ? 6.2 : 4.6, 0.12, 0, TAU); ctx.fill(); }
  else if (ex === 'surprised') { ctx.beginPath(); ctx.ellipse(22, 17, 3.3, 4.4, 0.05, 0, TAU); ctx.fill(); }
  else if (ex === 'effort') { ctx.beginPath(); ctx.ellipse(21, 15.5, 3.6, 4.2, 0.1, 0, TAU); ctx.fill(); }
  else if (ex === 'tired') ink([[16, 16], [20, 14.6], [24, 16.4], [28, 15]], { w: 3.2, col: FIG.ink, seed: 841, wob: 0.25 });
  else if (ex === 'think') ink([[18, 16], [25, 16]], { w: 3.2, col: FIG.ink, seed: 842, wob: 0.2 });
  else if (ex === 'done') ink([[17, 15], [26, 18]], { w: 3.4, col: FIG.ink, seed: 843, wob: 0.25 });
  else ink([[18, 15.5], [22, 17.4], [26, 15.2]], { w: 3.2, col: FIG.ink, seed: 844, wob: 0.25 });
  if (ex === 'angry' || ex === 'shout') {
    // hot little hatch marks on the cheek (red = the heat of the moment)
    ink([[13, 1], [20, -1.5]], { w: 3.0, col: FIG.red, seed: 850, wob: 0.2 });
    ink([[13, 6], [19, 4.5]], { w: 2.8, col: FIG.red, seed: 851, wob: 0.2 });
  }

  // hair & accessories
  if (kind === 'strong') hairStrong();
  else if (kind === 'hw') hairHW();
  else {
    hairDreamer();
    // round glasses
    ink(ell(8, -4, 8.5, 8.5, 0, 0, TAU, 16), { w: 2.8, col: FIG.ink, seed: 846, wob: 0.2 });
    ink(ell(23, -3, 8.5, 8.5, 0, 0, TAU, 16), { w: 2.8, col: FIG.ink, seed: 847, wob: 0.2 });
    ink([[16.5, -4], [14.5, -4]], { w: 2.6, col: FIG.ink, seed: 848, wob: 0.1 });
  }
  ctx.restore();

  // --- front arm (in front of the torso when it acts) ---
  if (!armFHang) armDraw(shF, pose.armF[0], pose.armF[1], 815, 1, cfg.body);
  ctx.restore();
}

// ---------------------------------------------------------------------
// Pose set tuned for the new proportions (same fields as actors.js POSES)
// ---------------------------------------------------------------------
Object.assign(POSES, {
  stand: (t) => ({ theta: 0.02, bob: Math.sin(t * 1.6) * 1.0, armB: [1.66, 1.58], armF: [1.56, 1.5], legB: [1.6, 1.56], legF: [1.78, 1.6], tilt: 0 }),
  watch: (t) => ({ theta: -0.02, bob: Math.sin(t * 1.5) * 0.9, armB: [1.68, 1.6], armF: [1.56, 1.5], legB: [1.6, 1.56], legF: [1.78, 1.6], tilt: 0 }),
  push: (t, ph = 0, hard = 0) => {
    const s = Math.sin(ph * 0.5), b = Math.sin(ph) * (hard ? 3.0 : 2.2), a = 0.40 + hard * 0.10;
    return { theta: a + s * 0.03, bob: b, armB: [0.20 - s * 0.05, 0.03], armF: [0.10 + s * 0.05, 0.0], legB: [1.95 + s * 0.10, 2.08 + s * 0.10], legF: [1.10 - s * 0.10, 1.48 - s * 0.06], tilt: 0.04 };
  },
  quit: (t) => ({ theta: 0.08, bob: 0, armB: [1.66, 1.6], armF: [1.56, 1.52], legB: [1.6, 1.56], legF: [1.76, 1.6], tilt: 0.42 }),
  walk: (t, ph = 0) => {
    const s = Math.sin(ph), c = Math.cos(ph);
    return { theta: 0.07, bob: -Math.abs(c) * 3.0, armB: [1.56 - s * 0.5, 1.5 - s * 0.35], armF: [1.56 + s * 0.5, 1.5 + s * 0.35], legB: [1.6 - s * 0.5, 1.6 - s * 0.4], legF: [1.6 + s * 0.5, 1.6 + s * 0.4], tilt: 0 };
  },
  tired: (t) => ({ theta: 0.74, bob: Math.sin(t * 5.2) * 1.4, armB: [0.95, 1.42], armF: [1.02, 1.48], legB: [1.64, 1.58], legF: [1.38, 1.6], tilt: 0.25 }),
  think: (t) => ({ theta: 0.02, bob: Math.sin(t * 1.8) * 0.8, armB: [1.72, 2.3], armF: [0.62, -2.05 + Math.sin(t * 2.6) * 0.05], legB: [1.6, 1.56], legF: [1.78, 1.6], tilt: -0.08 }),
  idea: (t) => ({ theta: -0.03, bob: Math.sin(t * 7) * 1.6 - 1.0, armB: [1.7, 1.62], armF: [-1.32, -1.6], legB: [1.6, 1.56], legF: [1.8, 1.6], tilt: -0.12 }),
  point: (t) => ({ theta: 0.08, bob: Math.sin(t * 2) * 0.6, armB: [1.72, 1.62], armF: [0.06, -0.02], legB: [1.6, 1.56], legF: [1.74, 1.6], tilt: 0.02 }),
  leverHigh: (t) => ({ theta: 0.34, bob: 0, armB: [0.62, 0.66], armF: [0.5, 0.58], legB: [1.8, 1.94], legF: [1.22, 1.5], tilt: 0.08 }),
  leverLow: (t) => ({ theta: 0.6, bob: 0, armB: [1.0, 1.16], armF: [0.92, 1.1], legB: [1.82, 1.9], legF: [1.18, 1.48], tilt: 0.12 }),
  cheer: (t) => ({ theta: -0.03, bob: -Math.abs(Math.sin(t * 6.5)) * 5, armB: [-1.15, -1.42 + Math.sin(t * 8) * 0.08], armF: [-1.3, -1.58 - Math.sin(t * 8) * 0.08], legB: [1.6, 1.56], legF: [1.8, 1.6], tilt: -0.06 }),
});
