// =====================================================================
// Scene B (end card), wipe, subtitles, camera, render loop
// =====================================================================
function drawEndCard(t) {
  // heading
  writeText('Same job. Three people.', 76, 142, { font: 'CB', size: 68, t, t0: 30.34, d: 0.72, fitW: 900, jit: 1 });
  ink([[80, 162], [230, 158], [420, 165], [560, 160], [690, 163]], { w: 5.5, col: ACC, p: clamp((t - 31.02) / 0.3), seed: 801, wob: 1.0 });
  // scoreboard cards
  const cols = [
    { cx: 200, label: 'STRONG', num: '12', lt: 30.5, nt: 30.82 },
    { cx: 540, label: 'HARD WORKER', num: '5', lt: 30.62, nt: 30.96 },
    { cx: 880, label: 'DREAMER', num: '0', lt: 30.74, nt: 31.1 },
  ];
  ink([[370, 250], [366, 330], [372, 420], [368, 512]], { w: 3.0, col: LIGHT, p: clamp((t - 30.5) / 0.4), seed: 811, wob: 0.9 });
  ink([[710, 250], [714, 330], [708, 420], [712, 512]], { w: 3.0, col: LIGHT, p: clamp((t - 30.6) / 0.4), seed: 812, wob: 0.9 });
  cols.forEach(c => {
    writeText(c.label, c.cx, 332, { font: 'PM', size: 42, t, t0: c.lt, d: 0.34, align: 'center', fitW: 320 });
    writeText(c.num, c.cx + 14, 492, { font: 'CB', size: 150, t, t0: c.nt, d: 0.34, align: 'center' });
  });
  // strike through STRONG 12
  const sp = clamp((t - 31.12) / 0.32);
  if (sp > 0) {
    ink([[152, 494], [196, 456], [244, 420], [286, 388]], { w: 11, col: ACC, p: eio(sp), seed: 820, wob: 1.2 });
    ink([[156, 490], [222, 442], [280, 396]], { w: 4.8, col: ACC, p: eio(clamp((sp - 0.25) / 0.75)), seed: 821, wob: 1.5, alpha: 0.8 });
  }
  // circle around DREAMER's 0
  const cp = clamp((t - 34.6) / 0.42);
  if (cp > 0) {
    const C = ell(894, 446, 62, 66, -0.12, -1.9, -1.9 + TAU * 1.08, 34, 0.03);
    ink(C, { w: 7.5, col: ACC, p: eio(cp), seed: 830, wob: 1.0 });
  }
  writeText('still wins', 760, 566, { font: 'PM', size: 40, t, t0: 35.0, d: 0.4, rot: -0.07, col: ACC, align: 'center' });
  // the two lines
  const L1 = measure('Effort beats talent.', 'CB', 112, 920);
  const s1 = 112 * (L1.w > 920 ? 920 / L1.w : 1);
  writeText('Effort beats talent.', 540, 902, { font: 'CB', size: s1, t, t0: 30.62, d: 1.42, align: 'center', jit: 1 });
  if (t > 32.02) {
    // underline the first word, "Effort"
    const L = measure('Effort beats talent.', 'CB', s1, 0), x0 = 540 - L.w / 2 + L.chars[0].x - 6, x1 = 540 - L.w / 2 + L.chars[5].x + L.chars[5].adv + 6;
    ink([[x0, 936], [(x0 + x1) / 2, 930], [x1, 937]], { w: 7.5, col: ACC, p: eio(clamp((t - 32.02) / 0.28)), seed: 840, wob: 1.0 });
  }
  // line 2 with a colour block under "thinking"
  const L2 = measure('But thinking beats effort.', 'CB', 100, 940);
  const s2 = 100 * (L2.w > 940 ? 940 / L2.w : 1), M = measure('But thinking beats effort.', 'CB', s2, 0);
  const bx0 = 540 - M.w / 2 + M.chars[4].x - 8, bx1 = 540 - M.w / 2 + M.chars[11].x + M.chars[11].adv + 8;
  blob([[bx0, 1054 - s2 * 0.70], [bx1, 1054 - s2 * 0.74], [bx1 + 4, 1054 + s2 * 0.14], [bx0 - 4, 1054 + s2 * 0.18]], ACC, { dx: 8, dy: 7, alpha: 0.86, p: clamp((t - 33.95) / 0.42), ang: -0.08, seed: 850, rough: 2.6 });
  writeText('But thinking beats effort.', 540, 1054, { font: 'CB', size: s2, t, t0: 32.5, d: 1.42, align: 'center', jit: 1 });
  // little summit doodle
  if (t > 34.95) {
    const td = t - 34.95;
    ink([[80, 1722], [220, 1650], [470, 1480], [660, 1380], [770, 1362], [1000, 1360]], { w: 5.2, p: eio(clamp(td / 0.5)), seed: 860, wob: 1.0 });
    drawRollerAtEnd(660, 1345, 16, td - 0.2, td); drawRollerAtEnd(716, 1345, 16, td - 0.2, td);
    drawBlock(688, 1300, 0, t, { sc: 0.62, p: clamp((td - 0.3) / 0.45) });
    drawFlag(t, { x: 930, base: 1360, top: 1196, sc: 0.82, t0: 34.95 + 0.5, len: 66, h: 42, seed: 7 });
  }
  // credit
  writeText('Made in code · Lemo-Opuscar', W - 64, 1846, { font: 'CM', size: 34, t, t0: 35.5, d: 0.4, align: 'right', col: INK2 });
}
function drawRollerAtEnd(rx, y, r, t0, td) {
  const p = clamp(td - t0); if (p <= 0) return;
  ctx.save(); ctx.translate(rx, y); drawRoller(0, 0, r, 0.6, 0, { p: clamp(p / 0.3) }); ctx.restore();
}

// camera for scene A
const CAM = [
  { t: 0, x: 540, y: 960, z: 1.0, k: 'd' },
  { t: 3.3, x: 540, y: 958, z: 1.01, k: 'd' },
  { t: 7.9, x: 540, y: 948, z: 1.04, k: 'd' },
  { t: 8.5, x: 400, y: 1300, z: 1.28, k: 'g' },
  { t: 10.6, x: 404, y: 1305, z: 1.30, k: 'd' },
  { t: 11.45, x: 516, y: 560, z: 1.20, k: 'g' },
  { t: 12.6, x: 522, y: 575, z: 1.21, k: 'd' },
  { t: 13.15, x: 470, y: 1315, z: 1.25, k: 'g' },
  { t: 17.0, x: 520, y: 1325, z: 1.24, k: 'd' },
  { t: 18.3, x: 500, y: 1315, z: 1.26, k: 'd' },
  { t: 19.4, x: 450, y: 1290, z: 1.30, k: 'g' },
  { t: 21.5, x: 452, y: 1282, z: 1.34, k: 'd' },
  { t: 23.4, x: 462, y: 1305, z: 1.28, k: 'd' },
  { t: 24.4, x: 470, y: 1315, z: 1.26, k: 'd' },
  { t: 25.6, x: 500, y: 1320, z: 1.24, k: 'd' },
  { t: 27.2, x: 640, y: 1345, z: 1.20, k: 'd' },
  { t: 28.6, x: 730, y: 1375, z: 1.18, k: 'g' },
  { t: 29.4, x: 720, y: 1385, z: 1.19, k: 'd' },
  { t: TL.wipe0, x: 540, y: 960, z: 1.00, k: 'g' },
];
function camAt(t) {
  if (t >= TL.wipe0) return { x: 540, y: 960, z: 1.0 + 0.01 * sstep((t - TL.wipe0) / (FULL - TL.wipe0)), r: 0 };
  let i = 0; while (i < CAM.length - 2 && t >= CAM[i + 1].t) i++;
  const a = CAM[i], b = CAM[i + 1], span = b.t - a.t, u0 = span > 1e-6 ? clamp((t - a.t) / span) : 1;
  const u = b.k === 'g' ? (0.4 * eio(u0) + 0.6 * eo(u0)) : eio(u0);
  return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), u)), r: 0 };
}

function applyCam(c) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(W / 2, H / 2); ctx.scale(c.z, c.z); ctx.translate(-c.x, -c.y); }

// ---------- subtitles (burned in, screen space) ----------
const CUES = [
  { t0: 0.40, t1: 3.62, text: 'Same job. Same hill. Three people.' },
  { t0: 4.05, t1: 7.72, text: 'One is strong. One works hard. One is a dreamer.' },
  { t0: 8.28, t1: 10.50, text: 'The strong one pushes hard,' },
  { t0: 10.75, t1: 12.70, text: '...and quits.' },
  { t0: 13.68, t1: 16.62, text: 'The hard worker keeps pushing. Inch by inch.' },
  { t0: 18.55, t1: 21.15, text: 'The dreamer stops. He thinks.' },
  { t0: 21.55, t1: 23.62, text: 'Then, he finds a smarter way.' },
  { t0: 24.05, t1: 27.72, text: 'Levers and rollers. The block practically rolls itself.' },
  { t0: 30.25, t1: 32.20, text: 'Effort beats talent.' },
  { t0: 32.55, t1: 34.55, text: 'But thinking beats effort.' },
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

// ---------- full frame ----------
function raggedX(y, t) { return 16 * Math.sin(y / 78 + 0.6) + 9 * Math.sin(y / 27 + 1.3) + (vn(y / 14, 3.3) - 0.5) * 16; }
function renderFrame(t) {
  t += FROM;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H); ctx.drawImage(paperCv, 0, 0);
  const wipeOn = t >= TL.wipe0;
  const front = wipeOn ? lerp(-80, W + 120, eio((t - TL.wipe0) / (TL.wipe1 - TL.wipe0))) : -999;
  if (!wipeOn || front < W + 100) { applyCam(camAt(t)); drawHeaderA(t); drawStageA(t); ctx.setTransform(1, 0, 0, 1, 0, 0); }
  if (wipeOn) {
    // sheet of paper carrying scene B slides over scene A
    ctx.save();
    if (front < W + 90) {
      ctx.beginPath(); ctx.moveTo(-20, -20); ctx.lineTo(front + raggedX(-20, t), -20);
      for (let y = 0; y <= H; y += 24) ctx.lineTo(front + raggedX(y, t), y);
      ctx.lineTo(front + raggedX(H + 20, t), H + 20); ctx.lineTo(-20, H + 20); ctx.closePath(); ctx.clip();
    }
    applyCam(camAt(t)); drawEndCard(t); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.restore();
    if (front < W + 40) {
      // edge of the sheet: paper lip + soft shadow to its right
      const g = ctx.createLinearGradient(front, 0, front + 60, 0); g.addColorStop(0, 'rgba(70,50,30,0.22)'); g.addColorStop(1, 'rgba(70,50,30,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(front + raggedX(-20, t), -20); for (let y = 0; y <= H; y += 24) ctx.lineTo(front + raggedX(y, t), y); ctx.lineTo(front + raggedX(H + 20, t) + 60, H + 20); ctx.lineTo(front + raggedX(-20, t) + 60, -20); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(front + raggedX(-20, t), -20); for (let y = 0; y <= H; y += 24) ctx.lineTo(front + raggedX(y, t), y);
      ctx.strokeStyle = 'rgba(70,55,42,0.45)'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    }
  }
  // pencil tooth over picture, then crisp subtitles on top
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
  await Promise.all([['CB', 'Same'], ['CM', 'Same'], ['PM', 'STRONG']].map(([f, s]) => document.fonts.load(`64px ${f}`, s)));
  buildPaper();
  // warm the text layout cache (deterministic regardless of which frame renders first)
  window.READY = true;
}
boot();
