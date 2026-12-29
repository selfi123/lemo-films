// =====================================================================
// "Same Job. Three People."  — timeline, stage choreography, scenes
// =====================================================================
const TL = { wipe0: 29.95, wipe1: 30.45 };
const XB0 = 430, XBS = 450;
const xbOf = p => XB0 + XBS * p;
function pBlock(t) {
  if (t < 8.25) return 0;
  if (t < 10.45) { const u = (t - 8.25) / 2.2; return 0.07 * (u - 0.045 * Math.sin(TAU * 3 * u)); }
  if (t < 13.9) return 0.07;
  if (t < 18.2) { const u = (t - 13.9) / 4.3; return 0.07 + 0.33 * (u - 0.03 * Math.sin(TAU * 4 * u)); }
  if (t < 24.25) return 0.40;
  if (t < 25.25) return 0.40 + 0.045 * eio((t - 24.25));
  if (t < 25.6) return 0.445;
  if (t < 28.8) { const u = (t - 25.6) / 3.2; return 0.445 + (0.985 - 0.445) * eio(u); }
  return 0.985;
}
function blockLift(t) {
  if (t < 24.25) return 0;
  if (t < 25.25) return 9 * eio((t - 24.25));
  if (t < 25.6) return 9 + 13 * eio((t - 25.25) / 0.35);
  return 22;
}
function blockState(t) {
  const p = pBlock(t), xb = xbOf(p), xbC = Math.min(xb, HILL.x1 - 2), a = hillA(xbC), lift = blockLift(t), d = 78 + lift;
  return { p, xb, ang: a, cx: xb + d * Math.sin(a), cy: hillY(xbC) - d * Math.cos(a), lift };
}
function hwX(t) {
  if (t < 13.45) return 142;
  if (t < 13.9) return lerp(142, xbOf(pBlock(t)) - 226, eio((t - 13.45) / 0.45));
  if (t < 18.2) return xbOf(pBlock(t)) - 226;
  if (t < 19.5) return lerp(xbOf(0.40) - 226, xbOf(0.40) - 450, eio((t - 18.2) / 1.3));
  return xbOf(0.40) - 450;
}
function dreamerX(t) {
  if (t < 18.35) return 78;
  if (t < 19.45) return lerp(78, 374, eio((t - 18.35) / 1.1));
  if (t < 23.25) return 374;
  if (t < 23.75) return lerp(374, 330, eio((t - 23.25) / 0.5));
  if (t < 25.9) return 330;
  if (t < 28.55) return lerp(330, 715, eio((t - 25.9) / 2.65));
  return 715;
}
function strongX(t) {
  if (t < 6.9) return -999;
  if (t < 11.55) return xbOf(pBlock(t)) - 226;
  if (t < 13.35) return xbOf(0.07) - 226 - 320 * eio((t - 11.55) / 1.8);
  return -999;
}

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

// ---------- small animated props ----------
function drawBulb(t, x, y, t0, t1) {
  if (t < t0 || t > t1) return;
  const pin = clamp((t - t0) / 0.3), pout = clamp((t1 - t) / 0.2);
  const sc = eback(pin) * (0.35 + 0.65 * pout); if (sc <= 0.02) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.translate(-x, -y);
  // rays
  for (let k = 0; k < 7; k++) {
    const a = -Math.PI * 0.86 + k * (Math.PI * 0.72 / 6), r0 = 36, r1 = 36 + 15 + Math.sin(t * 11 + k * 1.7) * 5;
    ink([[x + Math.cos(a) * r0, y - 4 + Math.sin(a) * r0], [x + Math.cos(a) * r1, y - 4 + Math.sin(a) * r1]], { w: 4.6, col: ACC, seed: 500 + k, wob: 0.3 });
  }
  // glass
  const G = ell(x, y - 6, 25, 27, 0, Math.PI * 0.72, Math.PI * 2.28, 22);
  ink(G.concat([[x + 11, y + 20], [x - 11, y + 20], [G[0][0], G[0][1]]]), { w: 4.8, col: ACC, seed: 510, wob: 0.5 });
  // filament
  ink([[x - 7, y + 8], [x - 7, y - 6], [x - 2, y - 16], [x + 3, y - 4], [x + 8, y - 16], [x + 8, y + 8]], { w: 3.2, seed: 511, wob: 0.3 });
  // base
  ink([[x - 10, y + 22], [x + 10, y + 22]], { w: 5.0, seed: 512, wob: 0.2 });
  ink([[x - 8, y + 30], [x + 8, y + 30]], { w: 5.0, seed: 513, wob: 0.2 });
  ctx.restore();
}
function drawRollerAt(t, rx, t0, spin, r = 24) {
  const p = clamp((t - t0) / 0.3); if (p <= 0) return;
  const sc = eback(clamp((t - t0) / 0.35));
  ctx.save(); ctx.translate(rx, hillY(rx) - r * 0.92); ctx.scale(Math.max(0.001, sc), Math.max(0.001, sc));
  drawRoller(0, 0, r, spin, t, { p: clamp(p * 1.4) });
  ctx.restore();
}

// =====================================================================
// Scene A  (0 - 30): header, hill, block, the three people
// =====================================================================
function drawHeaderA(t) {
  // title
  writeText('Same job.', 76, 212, { font: 'CB', size: 114, t, t0: 0.25, d: 1.05, fitW: 880, jit: 1 });
  writeText('Three people.', 76, 338, { font: 'CB', size: 114, t, t0: 1.45, d: 1.25, fitW: 900, jit: 1 });
  // accent underline under "Three people."
  ink([[82, 364], [250, 357], [470, 366], [680, 359]], { w: 8, col: ACC, p: clamp((t - 2.72) / 0.34), seed: 601, wob: 1.0 });
  // columns
  const cols = [
    { x: 76, label: 'STRONG', num: '12', lb: [4.15, 0.68], nb: [4.9, 0.48] },
    { x: 392, label: 'HARD WORKER', num: '5', lb: [5.25, 0.72], nb: [6.0, 0.44] },
    { x: 746, label: 'DREAMER', num: '0', lb: [6.4, 0.72], nb: [7.15, 0.42] },
  ];
  // active highlights (behind the numbers)
  const hl = (x0, w, a) => { if (a > 0.01) blob([[x0, 436], [x0 + w, 434], [x0 + w, 528], [x0, 530]], ACC, { dx: 5, dy: 5, alpha: 0.42 * a, p: a, ang: -0.2, seed: 610 + x0, rough: 2.4 }); };
  hl(68, 122, clamp((t - 8.2) / 0.25) * (1 - clamp((t - 11.5) / 0.3)));
  hl(385, 74, clamp((t - 13.85) / 0.25) * (1 - clamp((t - 18.2) / 0.3)));
  cols.forEach((c, i) => {
    writeText(c.label, c.x, 438, { font: 'PM', size: 35, t, t0: c.lb[0], d: c.lb[1], fitW: 310 });
    writeText(c.num, c.x - 2, 524, { font: 'CB', size: 108, t, t0: c.nb[0], d: c.nb[1] });
  });
  // dividers
  ink([[362, 394], [358, 442], [364, 490], [360, 534]], { w: 2.6, col: LIGHT, p: clamp((t - 4.3) / 0.5), seed: 621, wob: 0.8 });
  ink([[716, 394], [720, 442], [714, 490], [718, 534]], { w: 2.6, col: LIGHT, p: clamp((t - 4.5) / 0.5), seed: 622, wob: 0.8 });
  // the strike through STRONG 12
  const sp = clamp((t - 12.02) / 0.32);
  if (sp > 0) {
    ink([[62, 520], [110, 486], [160, 454], [204, 424]], { w: 9.5, col: ACC, p: eio(sp), seed: 630, wob: 1.1 });
    ink([[66, 516], [150, 464], [200, 430]], { w: 4.2, col: ACC, p: eio(clamp((sp - 0.25) / 0.75)), seed: 631, wob: 1.4, alpha: 0.8 });
  }
}

function drawStageA(t) {
  const bs = blockState(t), xb = bs.xb, p = bs.p;
  // ---- hill ----
  drawHill(t);
  drawFlag(t, { t0: 4.95 });
  // progress ticks while the hard worker pushes ("inch by inch")
  for (let k = 0; k < 12; k++) {
    const tx = 478 + k * 20, pk = (tx + 64 - XB0) / XBS;
    const q = clamp((p - pk) / 0.012); if (q <= 0 || t > 29.9) continue;
    ink([[tx, hillY(tx) + 14], [tx + 1, hillY(tx) + 31]], { w: 3.6, col: ACC, p: q, seed: 660 + k, wob: 0.2 });
  }
  // ---- rollers ----
  const onRollers = t >= 25.25;
  if (t >= 22.05 && t < 29.9) {
    // sketch-in in front of the block, then slide underneath as the lever lifts it
    const slide = eio(clamp((t - 24.25) / 0.9));
    const r1x = lerp(xb + 64, xb - 46, slide), r2x = lerp(xb + 132, xb + 48, slide);
    const spin = -(xb - 610) / 25 - (t >= 25.6 ? (p - 0.445) * XBS / 25 * 0.0 : 0);
    const spinA = -slide * 1.2 - Math.max(0, p - 0.445) * XBS / 25;
    drawRollerAt(t, r1x, 22.1, spinA);
    drawRollerAt(t, r2x, 22.42, spinA + 0.6);
  }
  // speed lines while the block rolls
  if (t > 25.9 && t < 28.75) {
    const a = bs.ang, dx = Math.cos(a), dy = Math.sin(a);
    for (let k = 0; k < 6; k++) {
      const ph = (t * 1.9 + k * 0.37) % 1, len = 46 + k * 9;
      const back = 110 + ph * 120 + k * 16, ox = -dx * back + (k % 2 ? 16 : -22), oy = -dy * back + 26 + k * 13;
      const x0 = bs.cx + ox, y0 = bs.cy + oy, fade = Math.sin(Math.PI * ph);
      ink([[x0, y0], [x0 - dx * len, y0 - dy * len]], { w: 4.2, col: k % 2 ? ACC : INK2, alpha: 0.75 * fade, seed: 680 + k, wob: 0.6 });
    }
  }
  // lever (from 23.7 to 25.3): handle in dreamer's hands, tip under the block's downhill corner, rock fulcrum
  const ler = clamp((t - 23.7) / 0.3) * (1 - clamp((t - 25.28) / 0.22));
  if (ler > 0) {
    const dx = dreamerX(t), gy = hillY(dx);
    const u = eio(clamp((t - 24.25) / 1.0));
    const hx = dx + lerp(111, 108, u), hy = gy - lerp(134, 88, u);
    const tx = bs.cx - 78 * Math.cos(bs.ang) - 6, ty = bs.cy + 106 * 1.0 + 6 * 0 ;
    // tip: just under the block's lower corner
    const tipX = bs.cx + 78 * Math.sin(bs.ang) * 0 - 34 - 6, tipY = bs.cy + 108 + 4;
    const fx = lerp(hx, tipX, 0.5), fyG = hillY(fx);
    // rock
    const rockH = Math.max(18, Math.min(70, lerp(hx, tipX, 0.5) * 0 + (fyG - lerp(hy, tipY, 0.5)) - 4));
    ink([[fx - 24, fyG + 4], [fx - 10, fyG - rockH * 0.7], [fx + 2, fyG - rockH], [fx + 16, fyG - rockH * 0.6], [fx + 26, fyG + 4]], { w: 4.4, p: ler, seed: 690, wob: 0.5 });
    blob([[fx - 24, fyG + 4], [fx - 10, fyG - rockH * 0.7], [fx + 2, fyG - rockH], [fx + 16, fyG - rockH * 0.6], [fx + 26, fyG + 4]], '#c9b79c', { dx: 4, dy: 4, alpha: 0.85, p: ler, seed: 691, ang: 0.4 });
    ink([[hx - 26, hy], [tipX + 4, tipY]], { w: 9.5, p: ler, seed: 692, wob: 0.5 });
    ink([[hx - 26, hy], [tipX + 4, tipY]], { w: 3.6, p: ler, seed: 693, wob: 0.7, col: '#8a6a4a', alpha: 0.8 });
  }
  // ---- the block ----
  drawBlock(bs.cx, bs.cy, bs.ang, t, { p: clamp((t - 5.25) / 0.75) });
  // push effort marks
  const eff = (t0, t1, ph) => { const a = clamp((t - t0) / 0.2) * (1 - clamp((t - t1) / 0.2)); if (a <= 0) return;
    for (let k = 0; k < 3; k++) { const l = 14 + 12 * Math.abs(Math.sin(ph + k * 1.1)), ox = -dxBack(bs.ang, 98 + k * 22) + k * 6; const bx = bs.cx - 108 - k * 26, by = bs.cy - 86 + k * 20;
      ink([[bx, by], [bx - 16 - l * 0.5, by - 6 - l * 0.4]], { w: 4.6, col: ACC, alpha: 0.85 * a, seed: 700 + k, wob: 0.4 }); } };
  eff(8.25, 10.45, t * 9); eff(13.9, 18.2, t * 8);

  // ---- the three people ----
  // DREAMER
  {
    const x = dreamerX(t), y = hillY(x) + 2;
    let pop = clamp((t - 7.26) / 0.32), pose, expr = 'neutral', face = 1;
    if (t < 18.35) { pose = POSES.watch(t); expr = 'neutral'; }
    else if (t < 19.45) { pose = POSES.walk(t, (t - 18.35) * TAU * 1.35); }
    else if (t < 21.5) { pose = POSES.think(t); expr = 'think'; }
    else if (t < 21.85) { pose = mixPose(POSES.think(t), POSES.idea(t), eio((t - 21.5) / 0.35)); expr = t > 21.75 ? 'happy' : 'think'; }
    else if (t < 22.25) { pose = mixPose(POSES.idea(t), POSES.point(t), eio((t - 21.85) / 0.4)); expr = 'happy'; }
    else if (t < 23.25) { pose = POSES.point(t); expr = 'happy'; }
    else if (t < 23.75) { face = -1; pose = POSES.walk(t, (t - 23.25) * TAU * 1.7); }
    else if (t < 24.25) { pose = POSES.leverHigh(t); expr = 'neutral'; }
    else if (t < 25.25) { pose = mixPose(POSES.leverHigh(t), POSES.leverLow(t), eio((t - 24.25) / 1.0)); expr = 'effort'; }
    else if (t < 25.62) { pose = mixPose(POSES.leverLow(t), POSES.idea(t), eio((t - 25.25) / 0.37)); expr = 'happy'; }
    else if (t < 25.9) { pose = POSES.point(t); expr = 'happy'; }
    else if (t < 28.55) { pose = POSES.walk(t, (t - 25.9) * TAU * 1.85); expr = 'happy'; }
    else { pose = mixPose(POSES.walk(t, 0), POSES.cheer(t), eio((t - 28.55) / 0.3)); expr = 'happy'; }
    person({ x, y, s: 0.97, face, pose, kind: 'dreamer', expr, t, pop });
    // "?" while thinking
    if (t > 19.85 && t < 21.42) {
      const q = clamp((t - 19.85) / 0.25), sc = eback(q) * (1 - 0.25 * clamp((t - 21.25) / 0.17));
      if (sc > 0.02) { ctx.save(); ctx.translate(x + 42, y - 318); ctx.rotate(Math.sin(t * 3.2) * 0.07); ctx.scale(sc, sc); writeText('?', 0, 0, { font: 'CB', size: 120, p: 1, align: 'center', col: INK }); ctx.restore(); }
    }
    drawBulb(t, x + 46, y - 330, 21.78, 24.12);
  }
  // HARD WORKER
  {
    const x = hwX(t), y = hillY(x) + 2;
    const pop = clamp((t - 7.08) / 0.32);
    let pose, expr = 'neutral', face = 1;
    if (t < 13.45) { pose = POSES.watch(t); }
    else if (t < 13.9) { pose = POSES.walk(t, (t - 13.45) * TAU * 2.0); }
    else if (t < 18.2) { pose = POSES.push(t, (t - 13.9) * TAU * 4 / 4.3, 1); expr = 'effort'; }
    else if (t < 19.5) { face = -1; pose = mixPose(POSES.push(t, 0, 1), POSES.walk(t, (t - 18.2) * TAU * 4.4), eio((t - 18.2) / 0.45)); expr = 'tired'; }
    else if (t < 28.8) { pose = POSES.tired(t); expr = 'tired'; }
    else { pose = mixPose(POSES.tired(t), POSES.cheer(t), eio((t - 28.8) / 0.35)); expr = 'happy'; }
    person({ x, y, s: 1.0, face, pose, kind: 'hw', expr, t, pop });
    // sweat drops
    if (t >= 13.9 && t < 18.2) {
      for (let k = 0; k < 3; k++) {
        const ph = ((t - 13.9) / 0.52 + k / 3) % 1, cyc = Math.floor((t - 13.9) / 0.52 + k / 3);
        if (ph > 0.85) continue;
        const px = x + 26 + ph * 54 + k * 6, py = y - 262 - ph * 28 + ph * ph * 86;
        const al = clamp((0.85 - ph) / 0.25);
        ink([[px, py - 7], [px + 5, py + 1], [px, py + 6], [px - 5, py + 1], [px, py - 7]], { w: 3.0, col: INK2, alpha: 0.8 * al, seed: 720 + k + cyc * 3, wob: 0.3 });
      }
    }
  }
  // STRONG (drawn in front so he can walk off past the others)
  {
    const x = strongX(t);
    if (x > -100) {
      const y = hillY(Math.max(x, 20)) + 2;
      const pop = clamp((t - 6.9) / 0.32);
      let pose, expr = 'neutral', face = 1;
      if (t < 8.15) pose = POSES.watch(t);
      else if (t < 10.45) { pose = POSES.push(t, (t - 8.25) * TAU * 3 / 2.2, 0.5); expr = 'effort'; }
      else if (t < 10.72) { pose = mixPose(POSES.push(t, 0, 0.5), POSES.quit(t), eio((t - 10.45) / 0.27)); expr = 'done'; }
      else if (t < 11.55) { pose = POSES.quit(t); expr = 'done'; }
      else { face = -1; pose = POSES.walk(t, (t - 11.55) * TAU * 1.15); expr = 'done'; }
      // while walking off, keep feet on the slope: beyond x<20 it's flat ground at hillY(20)
      person({ x, y, s: 1.06, face, pose, kind: 'strong', expr, t, pop });
    }
  }
}
function dxBack(a, d) { return 0; }
