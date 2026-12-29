// =====================================================================
// "The Empty Boat." — header, the three empty boats we meet, end card,
// paper wipes, subtitles, camera, render loop
// =====================================================================
function drawHeader(t) {
  writeText('The Empty Boat.', 72, 172, { font: 'CB', size: 100, t, t0: 0.22, d: 0.85, fitW: 800, jit: 1 });
  ink([[78, 198], [210, 192], [360, 199], [520, 193], [648, 197]], { w: 7.5, col: ACC, p: eio(clamp((t - 1.08) / 0.32)), seed: 601, wob: 1.0 });
  writeText('a Zhuangzi tale', 80, 248, { font: 'CM', size: 40, t, t0: 1.42, d: 0.6, col: INK2 });
}

// ---------- Scene B: three everyday empty boats, on cards ----------
function cardBox(x0, y0, w, h, t0, t, seed) {
  const p = eback(clamp((t - t0) / 0.34)); if (p <= 0.02) return 0;
  const cx = x0 + w / 2, cy = y0 + h / 2;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.008); ctx.scale(0.86 + 0.14 * p, 0.86 + 0.14 * p); ctx.globalAlpha *= clamp((t - t0) / 0.12); ctx.translate(-cx, -cy);
  ctx.fillStyle = 'rgba(70,50,30,0.13)'; ctx.beginPath(); ctx.roundRect(x0 + 8, y0 + 10, w, h, 26); ctx.fill();
  ctx.fillStyle = 'rgba(251,247,238,0.82)'; ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 26); ctx.fill();
  const r = 26;
  ink([[x0 + r, y0], [x0 + w * 0.35, y0 - 2], [x0 + w * 0.7, y0 + 1], [x0 + w - r, y0]], { w: 4.8, seed, wob: 0.7 });
  ink([[x0 + w, y0 + r], [x0 + w + 1, y0 + h * 0.5], [x0 + w - 1, y0 + h - r]], { w: 4.8, seed: seed + 1, wob: 0.7 });
  ink([[x0 + w - r, y0 + h], [x0 + w * 0.6, y0 + h + 2], [x0 + w * 0.3, y0 + h - 1], [x0 + r, y0 + h]], { w: 4.8, seed: seed + 2, wob: 0.7 });
  ink([[x0, y0 + h - r], [x0 - 1, y0 + h * 0.5], [x0 + 1, y0 + r]], { w: 4.8, seed: seed + 3, wob: 0.7 });
  // label pill
  blob([[x0 + 28, y0 + 22], [x0 + 396, y0 + 20], [x0 + 398, y0 + 68], [x0 + 26, y0 + 70]], ACC, { dx: 2, dy: 2, alpha: 0.94, ang: -0.15, seed: seed + 5, rough: 2.0 });
  ctx.restore();
  return p;
}

function drawCar(cx, cy, sc, col, rot, seed) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(sc, sc);
  shape([[-122, 0], [-124, -34], [-100, -46], [-62, -48], [-40, -84], [-8, -90], [34, -88], [62, -48], [102, -44], [124, -30], [124, 0]], col, { w: 5.2, seed, wob: 0.5 });
  shape([[-36, -52], [-17, -78], [12, -80], [12, -52]], '#f6ecd9', { w: 3.4, seed: seed + 1, wob: 0.4 });
  shape([[20, -52], [20, -80], [44, -78], [58, -52]], '#f6ecd9', { w: 3.4, seed: seed + 2, wob: 0.4 });
  [[-72, 2], [74, 2]].forEach(([wx, wy], i) => { shape(ell(wx, wy, 26, 26, 0, 0, TAU, 18), '#3b302a', { w: 3, seed: seed + 3 + i, wob: 0.3 }); shape(ell(wx, wy, 10, 10, 0, 0, TAU, 14), '#f6ecd9', { w: 2.4, seed: seed + 5 + i, wob: 0.3 }); });
  ctx.restore();
}

function card1(t, x0, y0, w, h, t0) {
  if (!cardBox(x0, y0, w, h, t0, t, 2100)) return;
  writeText('01 · THE DRIVER', x0 + 48, y0 + 62, { font: 'PM', size: 32, t, t0: t0 + 0.08, d: 0.3, col: '#fbf6ea' });
  const rd = y0 + 330;
  ink([[x0 + 36, rd], [x0 + 300, rd - 2], [x0 + 600, rd + 2], [x0 + 916, rd]], { w: 4.2, col: '#7b6c5f', p: eio(clamp((t - t0 - 0.1) / 0.4)), seed: 2110, wob: 0.9 });
  ink([[x0 + 60, rd + 12], [x0 + 340, rd + 14], [x0 + 640, rd + 11], [x0 + 900, rd + 13]], { w: 3.0, col: '#7b6c5f', alpha: 0.6, p: eio(clamp((t - t0 - 0.18) / 0.4)), seed: 2111, wob: 0.9 });
  // you, waiting in your lane
  drawCar(x0 + 250, y0 + 246, 0.66, '#8aa7b5', 0, 2120);
  // the other driver, cutting in (slides in from the right)
  const dx = 190 * (1 - eio(clamp((t - t0 - 0.15) / 0.65)));
  ctx.save(); ctx.globalAlpha *= clamp((t - t0 - 0.1) / 0.2);
  drawCar(x0 + 628 + dx, y0 + 238, 0.7, '#e4532c', -0.035 + 0.02 * Math.sin(t * 9) * clamp(1 - (t - t0 - 0.7)), 2130);
  ctx.restore();
  // skid puffs behind the red car
  for (let k = 0; k < 3; k++) ink(ell(x0 + 520 + dx * 0.7 - k * 26, y0 + 302 - k * 13, 12 + k * 2, 8, -0.3, 0, TAU, 12), { w: 3.4, col: '#9a8b7d', alpha: 0.7, seed: 2140 + k, wob: 0.5 });
  // horn
  const hp = eback(clamp((t - t0 - 0.42) / 0.24));
  if (hp > 0.03) {
    ctx.save(); ctx.translate(x0 + 742, y0 + 138); ctx.rotate(0.1); ctx.scale(hp, hp);
    writeText('BEEP BEEP!', 0, 0, { font: 'PM', size: 42, t: 1, t0: 0, d: 0.01, align: 'center', col: ACC });
    ink([[-118, 16], [-150, 26]], { w: 5, col: ACC, seed: 2150, wob: 0.5 }); ink([[-112, -34], [-146, -44]], { w: 5, col: ACC, seed: 2151, wob: 0.5 });
    ctx.restore();
  }
}

function card2(t, x0, y0, w, h, t0) {
  if (!cardBox(x0, y0, w, h, t0, t, 2200)) return;
  writeText('02 · THE MESSAGE', x0 + 48, y0 + 62, { font: 'PM', size: 32, t, t0: t0 + 0.08, d: 0.3, col: '#fbf6ea' });
  // phone, tilted a touch
  const px = x0 + 292, py = y0 + 242, pw = 196, ph = 300;
  ctx.save(); ctx.translate(px, py); ctx.rotate(-0.055);
  ctx.fillStyle = 'rgba(70,50,30,0.14)'; ctx.beginPath(); ctx.roundRect(-pw / 2 + 7, -ph / 2 + 9, pw, ph, 26); ctx.fill();
  ctx.fillStyle = '#fbf7ee'; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 26); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 26); ctx.stroke();
  ink([[-22, -ph / 2 + 16], [22, -ph / 2 + 16]], { w: 5, col: INK2, seed: 2210, wob: 0.2 });
  writeText('Sam', -pw / 2 + 20, -ph / 2 + 54, { font: 'PM', size: 24, t, t0: t0 + 0.1, d: 0.25, col: INK2 });
  ink([[-pw / 2 + 18, -ph / 2 + 64], [pw / 2 - 18, -ph / 2 + 64]], { w: 2.4, col: LIGHT, seed: 2211, wob: 0.6 });
  // incoming bubble (left, grey)
  ctx.fillStyle = '#e3dbce'; ctx.beginPath(); ctx.roundRect(-pw / 2 + 18, -ph / 2 + 84, 122, 42, 16); ctx.fill();
  writeText('you up?', -pw / 2 + 32, -ph / 2 + 114, { font: 'PM', size: 26, t, t0: t0 + 0.14, d: 0.24, col: INK });
  // the cold reply (right, red)
  const kp = eback(clamp((t - t0 - 0.62) / 0.3));
  if (kp > 0.03) {
    ctx.save(); ctx.translate(pw / 2 - 58, 44); ctx.scale(kp, kp); ctx.rotate(0.04);
    ctx.fillStyle = ACC; ctx.beginPath(); ctx.roundRect(-30, -34, 60, 54, 18); ctx.fill();
    writeText('k.', 0, 10, { font: 'PM', size: 46, t: 1, t0: 0, d: 0.01, align: 'center', col: '#fbf6ea' });
    ctx.restore();
  }
  ctx.restore();
  // the chill that comes off it: slate snowflakes and a sigh
  const sp = clamp((t - t0 - 0.95) / 0.45);
  if (sp > 0) {
    for (let k = 0; k < 4; k++) {
      const sx = x0 + 560 + k * 78 + 10 * Math.sin(t * 2 + k), sy = y0 + 190 + (k % 2) * 96 + 8 * Math.sin(t * 1.6 + k * 2), r = (14 + k * 3) * sp;
      ctx.save(); ctx.strokeStyle = '#5d8b98'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.globalAlpha = 0.85 * sp;
      for (let j = 0; j < 3; j++) { const a = j * Math.PI / 3 + 0.3 * k; ctx.beginPath(); ctx.moveTo(sx - Math.cos(a) * r, sy - Math.sin(a) * r); ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); ctx.stroke(); }
      ctx.restore();
    }
    writeText('seen 9:41', x0 + 560, y0 + 344, { font: 'CM', size: 38, t, t0: t0 + 1.0, d: 0.35, col: '#5d8b98' });
  }
}

function card3(t, x0, y0, w, h, t0) {
  if (!cardBox(x0, y0, w, h, t0, t, 2300)) return;
  writeText('03 · THE QUEUE', x0 + 48, y0 + 62, { font: 'PM', size: 32, t, t0: t0 + 0.08, d: 0.3, col: '#fbf6ea' });
  const fl = y0 + 340;
  ink([[x0 + 36, fl], [x0 + 300, fl - 2], [x0 + 600, fl + 2], [x0 + 916, fl]], { w: 4.2, col: '#7b6c5f', p: eio(clamp((t - t0 - 0.1) / 0.4)), seed: 2310, wob: 0.9 });
  // the counter
  ctx.fillStyle = 'rgba(70,50,30,0.12)'; ctx.beginPath(); ctx.roundRect(x0 + 634, y0 + 156, 280, 190, 12); ctx.fill();
  ctx.fillStyle = '#e7d7bd'; ctx.beginPath(); ctx.roundRect(x0 + 626, y0 + 148, 280, 192, 12); ctx.fill();
  ink([[x0 + 626, y0 + 148], [x0 + 760, y0 + 146], [x0 + 906, y0 + 148], [x0 + 906, y0 + 240], [x0 + 904, y0 + 340], [x0 + 760, y0 + 342], [x0 + 626, y0 + 340], [x0 + 626, y0 + 240], [x0 + 626, y0 + 148]], { w: 4.6, seed: 2312, wob: 0.8 });
  ink([[x0 + 640, y0 + 214], [x0 + 892, y0 + 214]], { w: 3.2, col: '#7b6c5f', seed: 2313, wob: 0.6 });
  writeText('NOW SERVING', x0 + 766, y0 + 196, { font: 'PM', size: 27, t, t0: t0 + 0.2, d: 0.28, align: 'center', col: INK2 });
  writeText('47', x0 + 770, y0 + 310, { font: 'CB', size: 92, t, t0: t0 + 0.26, d: 0.3, align: 'center', col: INK });
  // three waiting, each with a little ticket
  [[x0 + 178, 'hw', 1.0], [x0 + 312, 'dreamer', 1.06], [x0 + 446, 'strong', 1.0]].forEach(([px, kind, b], i) => {
    const st = POSES.stand(t * (0.8 + 0.1 * i) + i * 1.7);
    person({ x: px, y: fl - 2, s: 0.5, face: 1, kind, expr: i === 0 ? 'tired' : (i === 1 ? 'think' : 'effort'), pose: st, t, pop: 1 });
    const tx = px + 46, ty = fl - 58 + 2 * Math.sin(t * 1.5 + i);
    shape([[tx - 15, ty - 11], [tx + 15, ty - 11], [tx + 15, ty + 11], [tx - 15, ty + 11]], i === 2 ? ACC : '#fbf6ea', { w: 3.2, seed: 2320 + i, wob: 0.3 });
    ink([[tx - 8, ty - 3], [tx + 8, ty - 3]], { w: 2.4, col: i === 2 ? '#fbf6ea' : INK2, seed: 2324 + i, wob: 0.3 });
    ink([[tx - 8, ty + 4], [tx + 3, ty + 4]], { w: 2.4, col: i === 2 ? '#fbf6ea' : INK2, seed: 2327 + i, wob: 0.3 });
  });
  // the little clock that barely moves: 47 will not be called
  const ccx = x0 + 84, ccy = y0 + 208;
  ink(ell(ccx, ccy, 40, 40, 0, 0, TAU, 24, 0.02), { w: 4.4, seed: 2331, wob: 0.6 });
  const mh = -1.2 + 0.05 * t;
  ink([[ccx, ccy], [ccx + 24 * Math.cos(mh), ccy + 24 * Math.sin(mh)]], { w: 4.0, seed: 2332, wob: 0.2 });
  ink([[ccx, ccy], [ccx + 12 * Math.cos(1.9), ccy + 12 * Math.sin(1.9)]], { w: 4.6, seed: 2333, wob: 0.2 });
  // a slow drip of impatience
  for (let k = 0; k < 3; k++) { const a = clamp((t - t0 - 0.6 - k * 0.35) / 0.3); if (a > 0) { ctx.save(); ctx.globalAlpha = a * (0.7 + 0.3 * Math.sin(t * 4 + k)); ctx.fillStyle = INK2; circlePath(ctx, x0 + 84 + k * 26, y0 + 114, 6); ctx.restore(); } }
}

function drawCardsScene(t) {
  writeText('Empty boats we meet', 72, 148, { font: 'CB', size: 84, t, t0: 29.02, d: 0.62, fitW: 780, jit: 1 });
  ink([[80, 176], [240, 170], [430, 177], [600, 171]], { w: 7, col: ACC, p: eio(clamp((t - 29.62) / 0.3)), seed: 2401, wob: 1.0 });
  card1(t, 60, 204, 960, 410, 29.12);
  card2(t, 60, 642, 960, 410, 31.14);
  card3(t, 60, 1080, 960, 410, 33.16);
  // three paper boats, bobbing, to close the page
  const bp = clamp((t - 34.35) / 0.5);
  if (bp > 0.01) {
    [[236, ACC, 2411], [540, '#c9ad80', 2412], [844, SEA, 2413]].forEach(([bx, col, sd], i) => {
      const by = 1588 + 5 * Math.sin(t * 2.1 + i * 1.3), s = 1.25 * eback(bp);
      ctx.save(); ctx.translate(bx, by); ctx.scale(s, s);
      const P = [[0, -34], [44, 2], [0, 16], [-44, 2]];
      ctx.save(); ctx.fillStyle = col; fillPoly(ctx, P); ctx.restore();
      ink([P[0], P[1], P[2], P[3], P[0]], { raw: true, w: 4.2, col: INK, seed: sd, wob: 0.5 });
      ink([[0, -34], [0, 16]], { raw: true, w: 3.2, col: INK, seed: sd + 1, wob: 0.3 });
      ink(ell(0, 34, 46, 8, 0, 0.08 * Math.PI, 0.92 * Math.PI, 12), { w: 3.0, col: SEA_DK, alpha: 0.75, seed: sd + 2, wob: 0.4 });
      ctx.restore();
    });
    writeText('Three bumps.  Nobody steering.', 540, 1690, { font: 'CM', size: 42, t, t0: 34.5, d: 0.5, align: 'center', col: INK2 });
  }
}

// ---------- Scene C: the end card ----------
function drawEndCard(t) {
  writeText('The Empty Boat.', 76, 168, { font: 'CB', size: 104, t, t0: 36.12, d: 0.62, fitW: 900, jit: 1 });
  ink([[82, 196], [240, 190], [440, 197], [640, 191], [790, 195]], { w: 8, col: ACC, p: eio(clamp((t - 36.68) / 0.3)), seed: 2501, wob: 1.0 });
  const L1 = measure('Most of what bumps into you', 'CB', 96, 940), s1 = 96 * Math.min(1, 940 / L1.w);
  writeText('Most of what bumps into you', 540, 384, { font: 'CB', size: s1, t, t0: 36.42, d: 1.08, align: 'center', jit: 1 });
  writeText("isn't aimed at you.", 540, 498, { font: 'CB', size: 108, t, t0: 37.52, d: 0.82, align: 'center', fitW: 880, jit: 1 });
  // accent swash under "aimed at you"
  ink([[300, 534], [430, 524], [580, 534], [720, 524], [820, 530]], { w: 8.5, col: ACC, p: eio(clamp((t - 38.18) / 0.32)), seed: 2510, wob: 1.1 });
  // the last line, with a marker block behind "empty boat"
  const S2 = "It's just an empty boat.";
  const M = measure(S2, 'CB', 104, 0), s2 = 104 * Math.min(1, 930 / M.w), M2 = measure(S2, 'CB', s2, 0);
  const x0 = 540 - M2.w / 2, cx = i => x0 + M2.chars[i].x + M2.chars[i].adv / 2;
  const bx0 = cx(13) - 34, bx1 = cx(22) + 16, by = 742;
  blob([[bx0, by - s2 * 0.56], [bx1, by - s2 * 0.60], [bx1 + 6, by + s2 * 0.16], [bx0 - 6, by + s2 * 0.20]], ACC, { dx: 6, dy: 5, alpha: 0.82, p: clamp((t - 40.02) / 0.42), ang: -0.06, seed: 2520, rough: 2.6 });
  writeText(S2, 540, by, { font: 'CB', size: s2, t, t0: 39.22, d: 0.98, align: 'center', jit: 1 });
  // the calm lake, small: one empty boat seen from above
  const wy0 = 1220;
  for (let i = 0; i < 5; i++) {
    const yy = wy0 + i * 56, ph = Math.sin(t * 1.1 + i) * 8, xo = -20 + (i % 2) * 46;
    ink([[xo + 30, yy], [220, yy - 4 + ph * 0.4], [460, yy + 4], [700, yy - 3], [xo + 1000, yy + 1]], { w: 3.4, col: SEA_DK, alpha: 0.42 - i * 0.045, seed: 2530 + i, wob: 1.4 });
  }
  const bx = 540 + 26 * Math.sin((t - 36.1) * 0.72) * clamp((t - 36.1) / 2), ba = 0.10 + 0.06 * Math.sin(t * 1.15);
  ctx.save(); ctx.translate(bx, wy0 + 118 + 5 * Math.sin(t * 1.2)); ctx.scale(1.02, 1.02); ctx.rotate(ba);
  drawTopBoat(t);
  ctx.restore();
  writeText('Row on.', 540, 1640, { font: 'CM', size: 50, t, t0: 41.42, d: 0.42, align: 'center', col: INK2 });
  writeText('Made in code · Lemo-Opuscar', W - 64, 1846, { font: 'CM', size: 34, t, t0: 41.55, d: 0.4, align: 'right', col: INK2 });
}

// ---------- camera for the lake ----------
const CAM = [
  { t: 0, x: 540, y: 1010, z: 1.0, k: 'd' },
  { t: 4.2, x: 540, y: 1000, z: 1.0, k: 'd' },
  { t: 5.6, x: 560, y: 1130, z: 1.06, k: 'g' },
  { t: 8.4, x: 566, y: 1170, z: 1.12, k: 'd' },
  { t: 9.15, x: 560, y: 1160, z: 1.14, k: 'd' },
  { t: 10.2, x: 470, y: 1080, z: 1.26, k: 'g' },
  { t: 14.3, x: 452, y: 1080, z: 1.28, k: 'd' },
  { t: 15.6, x: 500, y: 1120, z: 1.22, k: 'g' },
  { t: 17.3, x: 520, y: 1150, z: 1.19, k: 'd' },
  { t: 18.6, x: 560, y: 1170, z: 1.18, k: 'd' },
  { t: 19.6, x: 600, y: 1180, z: 1.20, k: 'g' },
  { t: 21.4, x: 790, y: 1170, z: 1.34, k: 'g' },
  { t: 24.2, x: 800, y: 1165, z: 1.36, k: 'd' },
  { t: 25.7, x: 600, y: 1110, z: 1.15, k: 'g' },
  { t: 27.6, x: 540, y: 1040, z: 1.04, k: 'd' },
  { t: 28.7, x: 540, y: 1010, z: 1.0, k: 'd' },
];
function camAt(t) {
  if (t >= TL.w1a) return { x: 540, y: 960, z: 1, r: 0 };
  let i = 0; while (i < CAM.length - 2 && t >= CAM[i + 1].t) i++;
  const a = CAM[i], b = CAM[i + 1], span = b.t - a.t, u0 = span > 1e-6 ? clamp((t - a.t) / span) : 1;
  const u = b.k === 'g' ? (0.4 * eio(u0) + 0.6 * eo(u0)) : eio(u0);
  const c = { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), u)), r: 0 };
  // impact shake at the bump and at the push
  const u1 = t - BUMP, u2 = t - (PUSH + 0.05);
  if (u1 > 0 && u1 < 1.2) { c.x += 10 * Math.exp(-u1 / 0.13) * Math.sin(u1 * 80); c.y += 5 * Math.exp(-u1 / 0.13) * Math.cos(u1 * 75); }
  if (u2 > 0 && u2 < 1.0) { c.x += 6 * Math.exp(-u2 / 0.13) * Math.sin(u2 * 80); }
  return c;
}
function applyCam(c) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(W / 2, H / 2); ctx.scale(c.z, c.z); ctx.translate(-c.x, -c.y); }

// ---------- subtitles (burned in, screen space) ----------
const CUES = [
  { t0: 0.40, t1: 3.10, text: 'A man rows his boat across a still lake.' },
  { t0: 4.30, t1: 7.72, text: 'Then, out of the mist, another boat drifts in,' },
  { t0: 8.10, t1: 10.04, text: 'and bumps him.' },
  { t0: 10.10, t1: 11.72, text: '“Hey! Watch it!”' },
  { t0: 11.85, t1: 14.50, text: 'He yells. He waves his fists.' },
  { t0: 14.75, t1: 16.80, text: 'Nobody answers.' },
  { t0: 17.05, t1: 19.15, text: 'So he pushes the other boat away.' },
  { t0: 19.55, t1: 21.58, text: 'It’s empty.' },
  { t0: 21.75, t1: 24.35, text: 'There was never anyone in it to be angry at.' },
  { t0: 24.55, t1: 27.45, text: 'His anger drains away, like water off an oar.' },
  { t0: 29.65, t1: 31.62, text: 'The driver who cut you off.' },
  { t0: 31.70, t1: 33.66, text: 'The message that felt cold.' },
  { t0: 33.70, t1: 35.65, text: 'The queue that didn’t move.' },
];
function wrapCue(text, maxW, size, font) {
  mctx.font = `${size}px ${font}`;
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const tryS = cur ? cur + ' ' + w : w; if (mctx.measureText(tryS).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tryS; }
  if (cur) lines.push(cur); return lines;
}
function drawSubs(t) {
  const q = CUES.find(c => t >= c.t0 && t < c.t1); if (!q) return;
  const fin = clamp((t - q.t0) / 0.16), fout = clamp((q.t1 - t) / 0.14);
  const size = 50, font = 'CM', maxW = 900;
  const lines = wrapCue(q.text, maxW, size, font);
  ctx.save(); ctx.font = `${size}px ${font}`;
  let tw = 0; for (const l of lines) tw = Math.max(tw, ctx.measureText(l).width);
  const padX = 40, lh = 58, w = tw + padX * 2, h = lines.length * lh + 26;
  const x = (W - w) / 2, y = H - 74 - h;
  ctx.globalAlpha = fout;
  ctx.save(); ctx.translate(W / 2, y + h / 2); ctx.rotate(-0.006); ctx.translate(-W / 2, -(y + h / 2));
  ctx.beginPath(); ctx.rect(x - 30, y - 30, (w + 60) * eo(fin), h + 60); ctx.clip();
  ctx.fillStyle = 'rgba(60,45,30,0.16)'; ctx.beginPath(); ctx.roundRect(x + 7, y + 9, w, h, 16); ctx.fill();
  ctx.fillStyle = 'rgba(251,247,238,0.96)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(70,55,42,0.55)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.stroke();
  ctx.fillStyle = '#33291f'; ctx.font = `${size}px ${font}`; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
  lines.forEach((l, i) => ctx.fillText(l, W / 2, y + 16 + size * 0.82 + i * lh));
  ctx.restore(); ctx.restore();
}

// ---------- ragged paper wipe helpers ----------
function raggedX(y, t) { return 16 * Math.sin(y / 78 + 0.6) + 9 * Math.sin(y / 27 + 1.3) + (vn(y / 14, 3.3) - 0.5) * 16; }
function wipeEdge(front, t) {
  if (front > W + 60) return;
  const g = ctx.createLinearGradient(front, 0, front + 60, 0); g.addColorStop(0, 'rgba(70,50,30,0.22)'); g.addColorStop(1, 'rgba(70,50,30,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(front + raggedX(-20, t), -20); for (let y = 0; y <= H; y += 24) ctx.lineTo(front + raggedX(y, t), y); ctx.lineTo(front + raggedX(H + 20, t) + 60, H + 20); ctx.lineTo(front + raggedX(-20, t) + 60, -20); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(front + raggedX(-20, t), -20); for (let y = 0; y <= H; y += 24) ctx.lineTo(front + raggedX(y, t), y);
  ctx.strokeStyle = 'rgba(70,55,42,0.45)'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
}
function sheetClip(front, t, draw) {
  ctx.save();
  ctx.beginPath(); ctx.moveTo(-20, -20); ctx.lineTo(front + raggedX(-20, t), -20);
  for (let y = 0; y <= H; y += 24) ctx.lineTo(front + raggedX(y, t), y);
  ctx.lineTo(front + raggedX(H + 20, t), H + 20); ctx.lineTo(-20, H + 20); ctx.closePath(); ctx.clip();
  // the new sheet is a fresh page: paper first, then its drawing
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H); ctx.drawImage(paperCv, 0, 0);
  draw(); ctx.restore();
}

// ---------- full frame ----------
function renderFrame(t) {
  t += FROM;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H); ctx.drawImage(paperCv, 0, 0);
  // sheet A — the lake
  if (t < TL.w1b) { applyCam(camAt(t)); drawLakeScene(t); ctx.setTransform(1, 0, 0, 1, 0, 0); drawHeader(t); }
  // sheet B — the three everyday empty boats
  if (t >= TL.w1a) {
    const f = lerp(-90, W + 130, eio((t - TL.w1a) / (TL.w1b - TL.w1a)));
    sheetClip(f, t, () => { ctx.setTransform(1, 0, 0, 1, 0, 0); drawCardsScene(t); });
    wipeEdge(f, t);
  }
  // sheet C — end card
  if (t >= TL.w2a) {
    const f = lerp(-90, W + 130, eio((t - TL.w2a) / (TL.w2b - TL.w2a)));
    sheetClip(f, t, () => { applyCam({ x: 540, y: 960, z: 1 + 0.012 * sstep((t - TL.w2b) / (FULL - TL.w2b)) }); drawEndCard(t); });
    wipeEdge(f, t);
  }
  // pencil tooth over the picture, then crisp subtitles on top
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.85; ctx.drawImage(grainCv, 0, 0);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  if (!CLEAN) drawSubs(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
}
window.render = t => renderFrame(FROM + t);
window.DUR = TO - FROM;
window.FULL = FULL;
window.CUES = CUES;

async function boot() {
  await Promise.all([['CB', 'Empty'], ['CM', 'Same'], ['PM', 'HEY!']].map(([f, s]) => document.fonts.load(`64px ${f}`, s)));
  await document.fonts.ready;
  buildPaper();
  // warm the text layout cache (deterministic regardless of which frame renders first)
  for (const c of CUES) wrapCue(c.text, 900, 50, 'CM');
  window.READY = true;
}
boot();
