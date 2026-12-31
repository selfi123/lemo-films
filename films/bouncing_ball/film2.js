// =====================================================================
// "Follow the Bouncing Ball!" — the theater (1926), television, karaoke,
// the end card, paper wipes, film gate, subtitles, render loop.
// =====================================================================

// ---------- small shape helpers ----------
function roundRectPts(x, y, w, h, r) {
  const P = [], cs = [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]];
  for (const [cx, cy, a0] of cs) for (let k = 0; k <= 5; k++) { const a = a0 + (Math.PI / 2) * k / 5; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return P;
}
function inkRR(x, y, w, h, r, o = {}) {
  const P = roundRectPts(x, y, w, h, r);
  ink(P.concat([P[0], P[1]]), Object.assign({ raw: true, w: 6, col: INK, seed: 1, wob: 0.8 }, o));
}
function rrFill(x, y, w, h, r, col) { ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.restore(); }
function star4(cx, cy, r, col, alpha = 0.8) {
  ctx.save(); ctx.fillStyle = col; ctx.globalAlpha *= alpha;
  fillPoly(ctx, [[cx, cy - r], [cx + r * 0.3, cy - r * 0.3], [cx + r, cy], [cx + r * 0.3, cy + r * 0.3], [cx, cy + r], [cx - r * 0.3, cy + r * 0.3], [cx - r, cy], [cx - r * 0.3, cy - r * 0.3]]);
  ctx.restore();
}

// ---------- a wavy optical soundtrack line ----------
function soundWave(x0, x1, y, amp, lam, t, ph, col, w, seed, alpha = 1, p = 1) {
  const P = [], n = Math.max(8, Math.ceil((x1 - x0) / 12));
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = lerp(x0, x1, u), env = 0.55 + 0.45 * Math.sin(u * Math.PI * 3 + ph + t * 1.7);
    P.push([x, y + amp * env * Math.sin((x - x0) / lam * TAU + t * 2.6 + ph)]);
  }
  ink(P, { w, col, alpha, seed, wob: 0.5, p, raw: false });
}

// =====================================================================
// SHEET C — the movie theater, 1926: sound-on-film, then everyone sings
// =====================================================================
const SCREEN_C = { x: 64, y: 156, w: 952, h: 856 };
const T2 = 17.55;                              // first word landing, second slide (on the theater screen)

// one frame of film: a tiny crooning singer
function tinySinger(cx, cy, r, t, seed) {
  // bow tie + collar
  shape([[-r * 0.95, r * 1.30], [-r * 0.2, r * 1.08], [0, r * 1.22], [r * 0.2, r * 1.08], [r * 0.95, r * 1.30], [r * 0.2, r * 1.62], [0, r * 1.48], [-r * 0.2, r * 1.62]], ACC, { w: 3.8, seed, wob: 0.3 });
  shape(ell(0, 0, r, r * 1.02, 0, 0, TAU, 26), SKIN, { w: 5.2, seed: seed + 1, wob: 0.45 });
  // hair
  shape([[-r * 1.02, -r * 0.05], [-r * 0.95, -r * 0.7], [-r * 0.4, -r * 1.08], [r * 0.1, -r * 1.12], [r * 0.72, -r * 0.86], [r * 1.04, -r * 0.3], [r * 0.86, -r * 0.5], [r * 0.3, -r * 0.62], [-r * 0.3, -r * 0.5], [-r * 0.8, -r * 0.3]], DARK, { w: 4.6, seed: seed + 2, wob: 0.4 });
  // closed, crooning eyes + brows
  ink(ell(-r * 0.38, -r * 0.08, r * 0.2, r * 0.12, 0, Math.PI * 0.08, Math.PI * 0.92, 8), { w: 4.0, seed: seed + 3, wob: 0.3 });
  ink(ell(r * 0.38, -r * 0.08, r * 0.2, r * 0.12, 0, Math.PI * 0.08, Math.PI * 0.92, 8), { w: 4.0, seed: seed + 4, wob: 0.3 });
  // open mouth, singing
  const open = 0.72 + 0.28 * Math.sin(t * 9 + seed);
  ctx.save(); ctx.fillStyle = '#4a2a22'; ctx.beginPath(); ctx.ellipse(0, r * 0.42, r * 0.26, r * 0.24 * open, 0, 0, TAU); ctx.fill(); ctx.restore();
  ctx.save(); ctx.fillStyle = ACC; ctx.beginPath(); ctx.ellipse(0, r * 0.52, r * 0.14, r * 0.09 * open, 0, 0, TAU); ctx.fill(); ctx.restore();
  ink(ell(0, r * 0.42, r * 0.26, r * 0.24 * open, 0, 0, TAU, 16), { w: 3.8, seed: seed + 5, wob: 0.3 });
}

// the film strip on the 1926 panel
function drawFilmStrip(cx, cy, w, h, rot, t, seed) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  rrFill(-w / 2 + 6, -h / 2 + 8, w, h, 10, 'rgba(0,0,0,0.28)');
  rrFill(-w / 2, -h / 2, w, h, 10, '#221c18');
  inkRR(-w / 2, -h / 2, w, h, 10, { w: 4.2, col: CREAM, alpha: 0.75, seed: seed + 1 });
  // sprocket holes
  const nh = 12, hw = 22, hh = 12;
  for (let i = 0; i < nh; i++) {
    const x = -w / 2 + (i + 0.5) * w / nh - hw / 2;
    rrFill(x, -h / 2 + 9, hw, hh, 4, 'rgba(251,243,226,0.88)');
    rrFill(x, h / 2 - 9 - hh, hw, hh, 4, 'rgba(251,243,226,0.88)');
  }
  // three frames inside
  const top = -h / 2 + 30, fh = h - 60, fw = (w - 36) / 3;
  for (let f = 0; f < 3; f++) {
    const fx = -w / 2 + 12 + f * (fw + 6);
    rrFill(fx, top, fw, fh, 6, 'rgba(251,243,226,0.10)');
    ctx.save(); ctx.beginPath(); ctx.rect(fx, top, fw, fh); ctx.clip();
    const mx = fx + fw / 2, my = top + fh / 2;
    if (f === 0) {
      // optical soundtrack: wavy line
      soundWave(fx + 8, fx + fw - 8, my, fh * 0.20, 30, t * 1.5, 0.3, CREAM, 4.6, seed + 10);
      soundWave(fx + 8, fx + fw - 8, my, fh * 0.12, 22, -t * 1.5, 1.1, GOLD, 3.0, seed + 11, 0.85);
    } else if (f === 1) {
      tinySinger(mx, my - 4, fh * 0.30, t, seed + 20);
    } else {
      soundWave(fx + 8, fx + fw - 8, my, fh * 0.22, 26, t * 1.5, 2.2, CREAM, 4.6, seed + 12);
      drawNote(fx + fw * 0.5, my - 4, 0.62 + 0.08 * Math.sin(t * 8), 0.08 * Math.sin(t * 5), GOLD, seed + 13);
    }
    ctx.restore();
  }
  // the ball hops along the strip, one bounce per tune
  const lands = [13.05, 13.85, 14.65, 15.45, 16.25];
  const xs = [0.20, 0.36, 0.52, 0.68, 0.86].map(u => -w / 2 + u * w);
  drawHop(t, xs.map(x => ({ x, y: top - 26 })), lands, 23, { slot: 0.8, hopH: 64, topY: -h / 2 - 150, seed: 1310, alpha: clamp((t - 12.9) / 0.15), endHop: 70 });
  ctx.restore();
}

function drawTheaterScreen(t) {
  const S = SCREEN_C, P = { x: S.x, y: S.y, w: S.w, h: S.h };
  if (t < PSW) {
    drawSlidePanel(P.x, P.y, P.w, P.h, 1200, '1926 · SOUND-ON-FILM');
    const a = clamp((t - 12.42) / 0.25);
    writeText('1926', P.x + P.w - 58, P.y + 168, { font: 'CB', size: 122, align: 'right', col: ACC, p: eo(a) });
    writeText('Sound on film!', P.x + P.w - 58, P.y + 236, { font: 'PM', size: 50, align: 'right', col: CREAM, p: clamp((t - 12.62) / 0.4) });
    // microphone on the left of the panel
    const mp = eback(clamp((t - 12.45) / 0.4));
    if (mp > 0.02) { ctx.save(); ctx.translate(P.x + 188, 840); ctx.scale(mp, mp); ctx.translate(-(P.x + 188), -840); drawMic(P.x + 188, 612, 0.86, 968, t, { seed: 1210 }); ctx.restore(); }
    // sound arcs and a few floating notes
    drawSoundArcs(P.x + 190, 606, t, { dir: 1, r0: 112, gap: 34, n: 3, rate: 0.9, amp: clamp((t - 13.0) / 0.4) * 0.9 });
    [[352, 470, 0.8, -0.16, GOLD], [410, 420, 0.6, 0.12, ACC], [318, 392, 0.62, 0.1, CREAM]].forEach(([nx, ny, ns, nr, nc], i) => {
      const u = (t - 13.2 - i * 0.2) / 2.2, cyc = ((u % 1) + 1) % 1, al = u < 0 ? 0 : clamp(cyc * 6) * clamp((1 - cyc) * 2.2);
      if (al > 0.03) drawNote(nx + 16 * Math.sin(cyc * 6 + i), ny - 90 * cyc, ns, nr + 0.25 * Math.sin(cyc * 5 + i), nc, 1220 + i * 3, al);
    });
    // film strip on the right
    drawFilmStrip(P.x + 646, P.y + 512, 496, 184, -0.045, t, 1240);
    writeText('a singer, locked to the picture', P.x + 646, P.y + 668, { font: 'CM', size: 38, align: 'center', col: CREAM, alpha: 0.78, p: clamp((t - 13.0) / 0.45) });
    // a reel count-down dot keeps ticking bottom-left
    writeText('REEL 2', P.x + 60, P.y + P.h - 40, { font: 'PM', size: 24, col: 'rgba(251,243,226,0.45)', p: 1 });
    // white flash as the sound "switches on"
    if (t > 12.35 && t < 12.8) { ctx.save(); ctx.fillStyle = `rgba(251,243,226,${0.45 * Math.exp(-(t - 12.35) / 0.1)})`; ctx.beginPath(); ctx.roundRect(P.x, P.y, P.w, P.h, 38); ctx.fill(); ctx.restore(); }
  } else {
    drawSlidePanel(P.x, P.y, P.w, P.h, 1200, 'SING ALONG · No. 1');
    const size = fitLyricSize(LYR_LINES, 74, 840), words = lyricLayout(540, 500, size, 122);
    drawLyric(t, words, { size, t0: T2, hopH: size * 0.55, r: size * 0.27, hl: 'underline', topY: P.y, ulCol: ACC });
    writeText('Sing it with the ball!', 540, P.y + P.h - 62, { font: 'CM', size: 44, align: 'center', col: CREAM, alpha: 0.8, p: clamp((t - (T2 + 0.5)) / 0.5) });
    // flash on the cut
    if (t < PSW + 0.45) { ctx.save(); ctx.fillStyle = `rgba(251,243,226,${0.4 * Math.exp(-(t - PSW) / 0.1)})`; ctx.beginPath(); ctx.roundRect(P.x, P.y, P.w, P.h, 38); ctx.fill(); ctx.restore(); }
  }
}

const AUD = [
  // back row
  { x: 190, y: 1232, s: 0.84, kind: 'bowler', coat: NAVY, side: 1, arm: 1, band: ACC },
  { x: 430, y: 1212, s: 0.80, kind: 'bob', coat: ACC, ribbon: 1, side: -1 },
  { x: 662, y: 1226, s: 0.84, kind: 'cap', coat: '#5f6f5a', side: 1, arm: 1 },
  { x: 896, y: 1240, s: 0.82, kind: 'bun', coat: WOOD_DK, side: -1 },
  // front row
  { x: 120, y: 1448, s: 1.0, kind: 'tufts', coat: '#6d5a48', side: 1, arm: 1 },
  { x: 345, y: 1468, s: 1.02, kind: 'beret', coat: NAVY, hat: ACC, side: -1, arm: 1 },
  { x: 578, y: 1462, s: 1.04, kind: 'bob', coat: '#8d6b4f', ribbon: 1, side: 1 },
  { x: 800, y: 1474, s: 1.0, kind: 'bowler', coat: '#56606b', side: -1, arm: 1, band: GOLD },
  { x: 998, y: 1452, s: 0.96, kind: 'cap', coat: WOOD_DK, side: 1, arm: 1 },
];

function drawTheaterScene(t) {
  drawTheaterScreen(t);
  // footlights between the screen and the audience
  const beat = Math.abs(Math.sin(Math.PI * (t - T2) / BEAT)), sing = clamp((t - (T2 - 0.15)) / 0.5);
  const fl = clamp((t - 12.55) / 0.4);
  if (fl > 0) {
    for (let i = 0; i < 9; i++) {
      const x = 74 + i * 116, y = 1084, b = eback(clamp((t - 12.55 - i * 0.035) / 0.3)); if (b <= 0.02) continue;
      const glow = 0.22 + 0.14 * beat * sing;
      ctx.save(); ctx.translate(x, y); ctx.scale(b, b);
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(233,182,76,${glow})`;
      ctx.beginPath(); ctx.moveTo(-24, -8); ctx.lineTo(-66, -96); ctx.lineTo(66, -96); ctx.lineTo(24, -8); ctx.closePath(); ctx.fill(); ctx.restore();
      shape([[-30, -2], [-24, -20], [-10, -28], [0, -30], [10, -28], [24, -20], [30, -2]], GOLD, { w: 4.0, seed: 1410 + i, wob: 0.4 });
      ink([[-30, -2], [0, 4], [30, -2]], { w: 4.6, seed: 1420 + i, wob: 0.4 });
      ctx.restore();
    }
  }
  // the audience, backs to us, singing with the screen
  AUD.forEach((a, i) => {
    const pop = eback(clamp((t - (12.6 + i * 0.055)) / 0.32));
    const ph = (i % 2) ? 0.5 : 0;
    const bob = -15 * Math.pow(Math.abs(Math.sin(Math.PI * ((t - T2) / BEAT) + ph)), 1.4) * sing;
    const sway = 0.05 * Math.sin(Math.PI * ((t - T2) / (2 * BEAT)) + i * 0.9) * sing;
    const arm = a.arm ? clamp((t - 17.75 - (i % 5) * 0.07) / 0.5) * (0.72 + 0.28 * Math.sin(t * 3.1 + i)) : 0;
    backFigure(a.x, a.y, a.s, a.kind, a.coat, t, { pop, bob, sway, arm, side: a.side, wave: Math.sin(t * 6 + i * 1.4), ribbon: a.ribbon, band: a.band, hat: a.hat });
  });
  // a few notes lift off the crowd once they join in
  [[232, 1318, 0.72, -0.14, GOLD], [776, 1326, 0.66, 0.12, GOLD], [480, 1362, 0.58, -0.06, ACC], [916, 1372, 0.6, 0.1, ACC]].forEach(([nx, ny, ns, nr, nc], i) => {
    const u = (t - (T2 + 0.3) - i * 0.9) / 2.6, cyc = ((u % 1) + 1) % 1, al = u < 0 ? 0 : clamp(cyc * 5) * clamp((1 - cyc) * 2.4) * sing;
    if (al > 0.03) drawNote(nx + 22 * Math.sin(cyc * 5.5 + i), ny - 120 * cyc, ns, nr + 0.3 * Math.sin(cyc * 5 + i), nc, 1440 + i * 3, al);
  });
}

// =====================================================================
// SHEET D — television (1950s), then karaoke (Japan, 1971)
// =====================================================================
const TVX0 = 150, TVY0 = 340, TVX1 = 930, TVY1 = 1170;
const SCRX0 = 200, SCRY0 = 392, SCRX1 = 880, SCRY1 = 1016;
const SW = 28.8;                               // TV sings along -> karaoke switches on
const T3 = 24.15;                              // first-tv-slide: first word landing (TV)
const T4 = 29.72;                              // karaoke words start lighting up
const CALL = 34.35;                            // "YOUR CUE!"
const KARA_LINES = ['Grab the mic,', 'and sing along!', 'The next voice', 'is yours!'];

function drawSceneHeader(t, txt, t0, d, tag, tagT0, alpha = 1) {
  if (alpha <= 0.02) return;
  ctx.save(); ctx.globalAlpha *= alpha;
  writeText(txt, 72, 170, { font: 'CB', size: 92, t, t0, d, fitW: 790, col: INK });
  ink([[78, 198], [220, 192], [390, 199], [560, 193], [740, 197]], { w: 7.5, col: ACC, p: eio(clamp((t - t0 - d * 0.7) / 0.3)), seed: 1501, wob: 1.0 });
  writeText(tag, 1006, 146, { font: 'PM', size: 42, t, t0: tagT0, d: 0.35, align: 'right', col: ACC });
  ctx.restore();
}

function tvScreenPath() { ctx.beginPath(); ctx.roundRect(SCRX0, SCRY0, SCRX1 - SCRX0, SCRY1 - SCRY0, 26); }

function drawTV(t) {
  const p = eback(clamp((t - 23.58) / 0.36)); if (p <= 0.02) return;
  const cxm = (TVX0 + TVX1) / 2, cym = 1000;
  ctx.save(); ctx.translate(cxm, cym); ctx.scale(0.92 + 0.08 * p, 0.92 + 0.08 * p); ctx.globalAlpha *= clamp((t - 23.58) / 0.12); ctx.translate(-cxm, -cym);
  // rabbit-ear antenna
  ink([[540, 342], [452, 268], [352, 198]], { w: 5.6, col: INK, seed: 1510, wob: 0.5 });
  ink([[540, 342], [630, 266], [736, 200]], { w: 5.6, col: INK, seed: 1511, wob: 0.5 });
  shape(ell(350, 196, 12, 12, 0, 0, TAU, 14), GOLD, { w: 4.2, seed: 1512, wob: 0.3 });
  shape(ell(738, 198, 12, 12, 0, 0, TAU, 14), GOLD, { w: 4.2, seed: 1513, wob: 0.3 });
  // feet
  shape([[238, 1162], [330, 1162], [312, 1204], [250, 1204]], DARK, { w: 5.0, seed: 1514, wob: 0.4 });
  shape([[750, 1162], [842, 1162], [830, 1204], [768, 1204]], DARK, { w: 5.0, seed: 1515, wob: 0.4 });
  // cabinet
  ctx.save(); ctx.fillStyle = 'rgba(45,35,25,0.18)'; ctx.beginPath(); ctx.roundRect(TVX0 + 12, TVY0 + 16, TVX1 - TVX0, TVY1 - TVY0, 50); ctx.fill(); ctx.restore();
  rrFill(TVX0, TVY0, TVX1 - TVX0, TVY1 - TVY0, 50, WOOD);
  inkRR(TVX0, TVY0, TVX1 - TVX0, TVY1 - TVY0, 50, { w: 7.0, seed: 1520, wob: 0.9 });
  // cabinet wood-grain hints + highlight
  ink([[176, 470], [170, 640], [178, 820]], { w: 3.4, col: WOOD_DK, alpha: 0.5, seed: 1521, wob: 0.8 });
  ink([[904, 460], [910, 650], [902, 840]], { w: 3.4, col: WOOD_DK, alpha: 0.5, seed: 1522, wob: 0.8 });
  ink([[320, 352], [540, 348], [760, 352]], { w: 5.0, col: CREAM, alpha: 0.32, seed: 1523, wob: 0.6 });
  // bezel + dark screen
  rrFill(SCRX0 - 16, SCRY0 - 16, SCRX1 - SCRX0 + 32, SCRY1 - SCRY0 + 32, 36, '#1b1613');
  rrFill(SCRX0, SCRY0, SCRX1 - SCRX0, SCRY1 - SCRY0, 26, DARK);
  inkRR(SCRX0 - 16, SCRY0 - 16, SCRX1 - SCRX0 + 32, SCRY1 - SCRY0 + 32, 36, { w: 5.0, seed: 1524, wob: 0.7 });

  // ----- what is on the screen -----
  ctx.save(); tvScreenPath(); ctx.clip();
  if (t < SW + 0.05) {
    // 1950s: the sing-along cartoon, ball hopping along
    writeText('THE SING-ALONG HOUR', 540, 448, { font: 'PM', size: 23, align: 'center', col: 'rgba(251,243,226,0.62)', p: 1 });
    const size = fitLyricSize(LYR_LINES, 66, 590), words = lyricLayout(540, 574, size, 122);
    drawLyric(t, words, { size, t0: T3, hopH: size * 0.55, r: size * 0.27, hl: 'underline', topY: SCRY0 + 4, ulCol: ACC });
  }
  if (t >= SW) {
    // karaoke: words light up on cue
    if (t < CALL + 0.25) {
      drawSlideLabelOnScreen('KARAOKE · JAPAN · 1971', t);
      const size = fitLyricSize(KARA_LINES, 80, 540), words = lyricLayout(540, 600, size, 116);
      drawLyric(t, words, { size, t0: T4, hopH: size * 0.55, r: size * 0.27, hl: 'block', blockCol: ACC, blockAlpha: 0.96, topY: SCRY0 + 4, lit: CREAM, dim: 'rgba(251,243,226,0.30)' });
    }
    // "YOUR CUE!" card takes over the screen
    if (t >= CALL - 0.05) {
      const u = clamp((t - (CALL - 0.05)) / 0.28), e = eo(u);
      ctx.save(); ctx.globalAlpha = e * 0.96; ctx.fillStyle = DARK; ctx.fillRect(SCRX0, SCRY0, SCRX1 - SCRX0, SCRY1 - SCRY0); ctx.restore();
      const bp = eback(clamp((t - CALL - 0.05) / 0.3));
      // ball bouncing on the cue
      const hop = Math.abs(Math.sin(Math.PI * (t - CALL) / BEAT));
      drawBall(540, 588 - 62 * hop, 30, hop > 0.85 ? -0.3 : 0.22 * Math.sin(Math.PI * hop), 1530, e);
      ctx.save(); ctx.globalAlpha = e;
      writeText('YOUR CUE!', 540, 790, { font: 'PM', size: 96, align: 'center', col: GOLD, t, t0: CALL, d: 0.3, fitW: 560 });
      ink([[250, 822], [400, 814], [560, 824], [700, 814], [834, 820]], { w: 8.5, col: ACC, p: eio(clamp((t - CALL - 0.2) / 0.28)), seed: 1531, wob: 1.0 });
      writeText('pick up the mic', 540, 898, { font: 'CM', size: 46, align: 'center', col: CREAM, alpha: 0.88, p: clamp((t - CALL - 0.25) / 0.4) });
      [[300, 660, 0.72, -0.16, CREAM], [790, 920, 0.66, 0.14, CREAM], [650, 548, 0.55, 0.08, GOLD]].forEach(([nx, ny, ns, nr, nc], i) => {
        const v = t - CALL - 0.2 - i * 0.12, cyc = ((v / 1.1) % 1 + 1) % 1, al = v < 0 ? 0 : clamp(cyc * 5) * clamp((1 - cyc) * 2.5);
        if (al > 0.03) drawNote(nx + 14 * Math.sin(cyc * 6 + i), ny - 46 * cyc, ns * bp, nr + 0.2 * Math.sin(cyc * 5 + i), nc, 1540 + i * 3, al);
      });
      ctx.restore();
    }
  }
  // scan lines + glass glare
  ctx.save(); ctx.strokeStyle = 'rgba(20,14,10,0.16)'; ctx.lineWidth = 2.4;
  for (let y = SCRY0 + 6; y < SCRY1; y += 9) { ctx.beginPath(); ctx.moveTo(SCRX0, y); ctx.lineTo(SCRX1, y); ctx.stroke(); }
  ctx.restore();
  ctx.save(); ctx.fillStyle = 'rgba(251,243,226,0.055)'; fillPoly(ctx, [[SCRX0, SCRY0], [SCRX0 + 200, SCRY0], [SCRX0, SCRY0 + 260]]); fillPoly(ctx, [[SCRX1 - 110, SCRY0], [SCRX1 - 40, SCRY0], [SCRX0 + 170, SCRY1], [SCRX0 + 100, SCRY1]]); ctx.restore();
  if (t > SW && t < SW + 0.4) { ctx.save(); ctx.fillStyle = `rgba(251,243,226,${0.55 * Math.exp(-(t - SW) / 0.09)})`; ctx.fillRect(SCRX0, SCRY0, SCRX1 - SCRX0, SCRY1 - SCRY0); ctx.restore(); }
  if (t > 23.72 && t < 24.1) { ctx.save(); ctx.fillStyle = `rgba(251,243,226,${0.45 * Math.exp(-(t - 23.72) / 0.1)})`; ctx.fillRect(SCRX0, SCRY0, SCRX1 - SCRX0, SCRY1 - SCRY0); ctx.restore(); }
  ctx.restore(); // end screen clip

  // bottom control strip: speaker grille + knobs
  ink([[TVX0 + 40, 1028], [540, 1026], [TVX1 - 40, 1028]], { w: 4.6, col: INK, seed: 1550, wob: 0.7 });
  for (let i = 0; i < 10; i++) { const x = TVX0 + 62 + i * 26; ink([[x, 1056], [x + 2, 1098], [x, 1140]], { w: 6.5, col: '#3a2c21', alpha: 0.82, seed: 1551 + i, wob: 0.4 }); }
  [[716, 1094, 36], [826, 1094, 30]].forEach(([kx, ky, kr], i) => {
    shape(ell(kx, ky, kr, kr, 0, 0, TAU, 22), '#3d3129', { w: 5.0, seed: 1560 + i, wob: 0.4 });
    const a = i === 0 ? -0.7 + 0.25 * Math.sin(t * 1.3) : (t > SW ? 0.5 : -1.2);
    ink([[kx, ky], [kx + Math.cos(a) * kr * 0.72, ky + Math.sin(a) * kr * 0.72]], { w: 5.0, col: CREAM, seed: 1570 + i, wob: 0.2 });
  });
  // little brand plate
  writeText('Melody', 878, 1090, { font: 'CM', size: 30, align: 'right', col: 'rgba(59,48,42,0.72)', p: 1 });
  ctx.restore();
}
function drawSlideLabelOnScreen(txt, t) {
  writeText(txt, 540, 448, { font: 'PM', size: 23, align: 'center', col: 'rgba(251,243,226,0.62)', p: 1 });
}

function drawTVScene(t) {
  // header: two acts
  const a1 = clamp((SW + 0.08 - t) / 0.18);
  drawSceneHeader(t, 'Sing-along on TV', 23.88, 0.55, '1950s', 24.05, a1);
  drawSceneHeader(t, 'Karaoke · Japan, 1971', SW + 0.05, 0.55, '1970s', SW + 0.25, clamp((t - SW) / 0.16));

  drawTV(t);

  // ----- below the set: the living room (TV era) -----
  const lv = clamp((SW + 0.12 - t) / 0.22);
  if (lv > 0.02 && t > 23.8) {
    ctx.save(); ctx.globalAlpha *= lv;
    // TV glow spilling down
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(233,182,76,0.20)';
    fillPoly(ctx, [[220, 1180], [860, 1180], [1010, 1560], [70, 1560]]); ctx.restore();
    // floor lamp on the right
    ink([[962, 1250], [966, 1420], [962, 1590]], { w: 7.0, seed: 1601, wob: 0.5 });
    shape([[912, 1250], [1012, 1250], [990, 1168], [934, 1168]], GOLD, { w: 4.8, seed: 1602, wob: 0.4 });
    shape(ell(962, 1600, 54, 13, 0, 0, TAU, 20), '#4c3d32', { w: 4.4, seed: 1603, wob: 0.4 });
    // two viewers, backs to us, bobbing with the tune
    const sing1 = clamp((t - (T2 + 2.6)) / 0.6);
    [[338, 1300, 0.70, 'bun', ACC, 1], [748, 1304, 0.72, 'bowler', NAVY, -1]].forEach(([x, y, s, kind, coat, side], i) => {
      const pop = eback(clamp((t - (23.95 + i * 0.12)) / 0.34));
      const bob = -13 * Math.pow(Math.abs(Math.sin(Math.PI * ((t - T3) / BEAT) + (i ? 0.5 : 0))), 1.4) * sing1;
      const sway = 0.04 * Math.sin(Math.PI * ((t - T3) / (2 * BEAT)) + i) * sing1;
      backFigure(x, y, s, kind, coat, t, { pop, bob, sway, arm: 0, ribbon: i === 0, band: GOLD });
    });
    [[470, 1300, 0.6, -0.12, GOLD], [610, 1340, 0.52, 0.1, ACC]].forEach(([nx, ny, ns, nr, nc], i) => {
      const v = t - (T3 + 2.6) - i * 0.8, cyc = ((v / 2.3) % 1 + 1) % 1, al = v < 0 ? 0 : clamp(cyc * 5) * clamp((1 - cyc) * 2.4) * lv;
      if (al > 0.03) drawNote(nx + 18 * Math.sin(cyc * 5 + i), ny - 100 * cyc, ns, nr + 0.25 * Math.sin(cyc * 5 + i), nc, 1610 + i * 3, al);
    });
    ctx.restore();
  }

  // ----- below the set: the karaoke bar (1971) -----
  if (t > SW + 0.12) {
    const pop = eback(clamp((t - (SW + 0.18)) / 0.36));
    // warm spotlight cone on the two singers
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(233,182,76,0.24)';
    fillPoly(ctx, [[330, 1230], [750, 1230], [960, 1640], [120, 1640]]); ctx.restore();
    // mic on a stand, centre, between them
    ctx.save(); ctx.globalAlpha *= clamp((t - SW - 0.2) / 0.3);
    drawMic(540, 1372, 0.46, 1626, t, {});
    ctx.restore();
    [[276, 1318, 0.72, 'bob', ACC, 1, 1, 1], [806, 1316, 0.72, 'cap', NAVY, -1, 1, 0]].forEach(([x, y, s, kind, coat, side, armOn, glass], i) => {
      const ph = i ? 0.5 : 0;
      const bob = -16 * Math.pow(Math.abs(Math.sin(Math.PI * ((t - T4) / BEAT) + ph)), 1.4) * clamp((t - T4 + 0.5) / 0.6);
      const sway = 0.055 * Math.sin(Math.PI * ((t - T4) / (2 * BEAT)) + i * 0.8);
      const arm = armOn * clamp((t - SW - 0.3 - i * 0.1) / 0.45) * (0.78 + 0.22 * Math.sin(t * 3.4 + i * 1.6));
      backFigure(x, y, s * (0.9 + 0.1 * pop), kind, coat, t, { pop, bob, sway, arm, side, wave: Math.sin(t * 6.5 + i * 1.5), ribbon: i === 0, glass, band: GOLD });
    });
    [[420, 1320, 0.66, -0.14, GOLD], [664, 1330, 0.62, 0.12, GOLD], [548, 1290, 0.5, 0.04, ACC]].forEach(([nx, ny, ns, nr, nc], i) => {
      const v = t - (SW + 0.5) - i * 0.75, cyc = ((v / 2.1) % 1 + 1) % 1, al = v < 0 ? 0 : clamp(cyc * 5) * clamp((1 - cyc) * 2.4);
      if (al > 0.03) drawNote(nx + 20 * Math.sin(cyc * 5.5 + i), ny - 96 * cyc, ns, nr + 0.25 * Math.sin(cyc * 5 + i), nc, 1630 + i * 3, al);
    });
  }
}

// =====================================================================
// SHEET E — end card (36.25 -> 44.0)
// =====================================================================
function miniIcon(i, x, y, t, p, seed) {
  if (p <= 0.02) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(p, p); ctx.translate(-x, -y);
  if (i === 0) {            // 1924: a cartoon slide, ball hopping on the words
    rrFill(x - 44, y - 30, 88, 62, 10, DARK);
    inkRR(x - 44, y - 30, 88, 62, 10, { w: 3.6, seed, wob: 0.5 });
    ink([[x - 30, y + 4], [x - 6, y + 2]], { w: 4.4, col: CREAM, seed: seed + 1, wob: 0.3 });
    ink([[x + 4, y + 4], [x + 32, y + 2]], { w: 4.4, col: CREAM, seed: seed + 2, wob: 0.3 });
    ink([[x - 30, y + 18], [x + 30, y + 17]], { w: 4.0, col: 'rgba(251,243,226,0.55)', seed: seed + 3, wob: 0.3 });
    drawBall(x - 13 + 26 * (0.5 + 0.5 * Math.sin(t * 5.2)), y - 22 - 12 * Math.abs(Math.sin(t * 5.2)), 13, 0.15, seed + 4);
  } else if (i === 1) {     // 1926: the microphone
    drawMic(x, y - 2, 0.44, y + 32, t, {});
  } else if (i === 2) {     // 1950s: television
    ink([[x, y - 28], [x - 18, y - 50]], { w: 3.6, seed, wob: 0.3 }); ink([[x, y - 28], [x + 18, y - 50]], { w: 3.6, seed: seed + 1, wob: 0.3 });
    rrFill(x - 42, y - 30, 84, 62, 12, WOOD);
    inkRR(x - 42, y - 30, 84, 62, 12, { w: 4.2, seed: seed + 2, wob: 0.5 });
    rrFill(x - 32, y - 22, 64, 40, 7, DARK);
    ink([[x - 22, y - 2], [x - 8, y - 3]], { w: 4.0, col: CREAM, seed: seed + 3, wob: 0.3 });
    ink([[x + 2, y - 2], [x + 22, y - 3]], { w: 4.0, col: CREAM, seed: seed + 4, wob: 0.3 });
    drawBall(x - 8 + 22 * (0.5 + 0.5 * Math.sin(t * 5.2)), y - 12 - 9 * Math.abs(Math.sin(t * 5.2)), 9, 0.12, seed + 5);
  } else {                  // 1971: karaoke screen with a word lit up
    rrFill(x - 42, y - 30, 84, 62, 10, DARK);
    inkRR(x - 42, y - 30, 84, 62, 10, { w: 4.2, seed, wob: 0.5 });
    ink([[x - 30, y - 10], [x - 8, y - 11]], { w: 4.4, col: 'rgba(251,243,226,0.45)', seed: seed + 1, wob: 0.3 });
    ctx.save(); ctx.fillStyle = ACC; ctx.beginPath(); ctx.roundRect(x - 2 + 3 * Math.sin(t * 4), y - 20, 34, 16, 5); ctx.fill(); ctx.restore();
    ink([[x - 30, y + 8], [x - 4, y + 7]], { w: 4.4, col: CREAM, seed: seed + 2, wob: 0.3 });
    ink([[x + 6, y + 8], [x + 30, y + 7]], { w: 4.4, col: 'rgba(251,243,226,0.45)', seed: seed + 3, wob: 0.3 });
    drawBall(x - 2 + 3 * Math.sin(t * 4) + 17, y - 34 - 9 * Math.abs(Math.sin(t * BEAT * Math.PI / BEAT * 0.5 * 5.2)), 9, 0.12, seed + 4);
  }
  ctx.restore();
}

function drawEndCard(t) {
  // top credit line
  writeText('A Lemo-Opuscar short', 76, 124, { font: 'CM', size: 36, col: INK2, p: clamp((t - 36.7) / 0.4) });
  writeText('1924 → today', 1004, 124, { font: 'PM', size: 32, col: ACC, align: 'right', p: clamp((t - 36.8) / 0.4) });

  // 1) One little ball.
  writeText('One little ball.', 540, 436, { font: 'CB', size: 142, align: 'center', fitW: 900, col: INK, t, t0: 36.82, d: 0.42 });
  ink([[250, 472], [400, 464], [560, 474], [720, 466], [836, 470]], { w: 9, col: ACC, p: eio(clamp((t - 37.2) / 0.35)), seed: 1701, wob: 1.1 });
  // 2) A hundred years of / people singing along.
  writeText('A hundred years of', 540, 560, { font: 'CM', size: 58, align: 'center', col: INK, t, t0: 37.85, d: 0.5 });
  writeText('people singing along.', 540, 628, { font: 'CM', size: 58, align: 'center', col: INK, t, t0: 38.12, d: 0.55 });

  // 3) a small timeline of the idea: 1924 -> 1926 -> 1950s -> 1971
  const yl = 880, xs = [160, 390, 625, 860];
  ink([[110, yl], [330, yl - 2], [620, yl + 2], [970, yl]], { w: 5.4, col: INK2, p: eio(clamp((t - 36.9) / 0.7)), seed: 1710, wob: 0.9 });
  const labels = ['1924', '1926', '1950s', '1971'], caps = ['cartoon', 'sound', 'television', 'karaoke'];
  xs.forEach((x, i) => {
    const p = eback(clamp((t - (36.95 + i * 0.11)) / 0.32));
    miniIcon(i, x, yl - 96, t, p, 1720 + i * 10);
    // node on the line
    ctx.save(); ctx.fillStyle = i === 3 ? ACC : GOLD; ctx.beginPath(); ctx.arc(x, yl, 13 * clamp(p, 0, 1.2), 0, TAU); ctx.fill(); ctx.restore();
    ink(ell(x, yl, 13, 13, 0, 0, TAU, 16), { w: 4.2, col: INK, seed: 1750 + i, wob: 0.3, p: clamp(p) });
    writeText(labels[i], x, yl + 58, { font: 'PM', size: 34, align: 'center', col: i === 3 ? ACC : INK, p: clamp((t - (37.15 + i * 0.11)) / 0.3) });
    writeText(caps[i], x, yl + 98, { font: 'CM', size: 34, align: 'center', col: INK2, p: clamp((t - (37.25 + i * 0.11)) / 0.3) });
  });

  // 4) Follow the bouncing ball.  (the ball hops the words)
  const l1 = ['Follow the bouncing ball.'];
  const s1 = fitLyricSize(l1, 102, 880, 'CB'), w1 = lyricLayout(540, 1210, s1, 0, l1, 'CB'), r1 = 32;
  w1.forEach((W, k) => writeText(W.w, W.x, W.y, { font: 'CB', size: s1, align: 'center', col: INK, p: clamp((t - (37.95 + k * 0.06)) / 0.3) }));
  {
    const sp = w1.map(W => ({ x: W.x, y: W.y - s1 * 0.64 - r1 * 0.9 }));
    drawHop(t, sp, [38.42, 38.82, 39.22, 39.62], r1, { slot: 0.40, hopH: 86, topY: 820, seed: 1770, endHop: 96, alpha: clamp((40.0 - t) / 0.2) });
  }

  // 5) The future of music was a dot.  (the big ACC dot is the full stop)
  const lineA = ['The future of music'], lineB = ['was a dot'];
  const sA = 96, wA = lyricLayout(540, 1470, sA, 0, lineA, 'CB'), wB = lyricLayout(540, 1586, sA, 0, lineB, 'CB');
  const tSt = 40.2, tW = [...wA, ...wB];
  tW.forEach((W, k) => writeText(W.w, W.x, W.y, { font: 'CB', size: sA, align: 'center', col: k === tW.length - 1 ? ACC : INK, p: clamp((t - (tSt + k * 0.045)) / 0.26) }));
  {
    const r2 = 29, sp = tW.map(W => ({ x: W.x, y: W.y - sA * 0.64 - r2 * 0.9 }));
    drawHop(t, sp, tW.map((_, k) => 40.62 + k * 0.39), r2, { slot: 0.39, hopH: 90, drop: 0.4, topY: 1120, seed: 1790, endHop: 0, alpha: clamp((43.12 - t) / 0.16) });
  }
  // the dot itself: a big ACC full stop after "dot", popping as the ball lands on the word
  const T_DOT = 42.94;
  const Wd = wB[wB.length - 1], dx = Wd.x1 + 38, dy = 1586 - sA * 0.19;
  const dp = eback(clamp((t - T_DOT) / 0.3));
  if (dp > 0.02) {
    const rr = 26 * dp * (1 + 0.06 * Math.sin((t - T_DOT) * 7));
    ctx.save(); ctx.fillStyle = ACC; ctx.beginPath(); ctx.arc(dx, dy, rr, 0, TAU); ctx.fill(); ctx.restore();
    ink(ell(dx, dy, 26 * dp, 26 * dp, 0, 0, TAU, 22), { w: 5.0, col: INK, seed: 1795, wob: 0.4, p: clamp(dp) });
    for (let k = 0; k < 6; k++) { const a = -Math.PI * (0.1 + 0.8 * k / 5), r0 = 37 + 26 * clamp((t - T_DOT) / 0.4); ink([[dx + Math.cos(a) * r0, dy + Math.sin(a) * r0], [dx + Math.cos(a) * (r0 + 20), dy + Math.sin(a) * (r0 + 20)]], { w: 5.0, col: k % 2 ? ACC : GOLD, alpha: clamp(1.2 - (t - T_DOT) / 0.45), seed: 1796 + k, wob: 0.4 }); }
  }
  writeText('Made in code · Lemo-Opuscar', 540, 1712, { font: 'CM', size: 36, align: 'center', col: INK2, p: clamp((t - 43.0) / 0.5) });
}

// =====================================================================
// vintage film gate, dust and scratches (screen space, under the subtitles)
// =====================================================================
function drawGate(t) {
  const I = 22;
  // warm, slightly uneven vignette (multiply)
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  const g = ctx.createRadialGradient(540, 930, 380, 540, 960, 1220);
  g.addColorStop(0, 'rgba(130,90,50,0)'); g.addColorStop(0.7, 'rgba(130,90,50,0.10)'); g.addColorStop(1, 'rgba(110,72,40,0.26)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // gentle exposure flicker
  ctx.fillStyle = `rgba(96,62,34,${0.030 + 0.020 * Math.sin(t * 11.3) + 0.012 * Math.sin(t * 5.1 + 1)})`; ctx.fillRect(0, 0, W, H);
  ctx.restore();
  // dark gate surround with rounded aperture
  ctx.save(); ctx.fillStyle = '#241c17';
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.roundRect(I, I, W - 2 * I, H - 2 * I, 34); ctx.fill('evenodd');
  ctx.restore();
  // gold hairline + soft inner shadow at the aperture edge
  ctx.save(); ctx.strokeStyle = 'rgba(233,182,76,0.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(I + 7, I + 7, W - 2 * (I + 7), H - 2 * (I + 7), 28); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.strokeStyle = 'rgba(30,20,12,0.35)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(I + 3, I + 3, W - 2 * (I + 3), H - 2 * (I + 3), 32); ctx.stroke(); ctx.restore();
  // dust specks, two per frame-ish, deterministically varying with the frame number
  const n = Math.round(t * FPS);
  for (let k = 0; k < 9; k++) {
    const x = 30 + h2(n * 3 + k, 101) * 1020, y = 30 + h2(n * 3 + k, 211) * 1860, r = 0.8 + h2(n + k, 307) * 2.6;
    ctx.save(); ctx.fillStyle = k % 3 === 0 ? `rgba(45,30,20,${0.10 + 0.20 * h2(n + k, 401)})` : `rgba(251,243,226,${0.10 + 0.26 * h2(n + k, 401)})`;
    ctx.beginPath(); ctx.ellipse(x, y, r * (1 + 0.8 * h2(n + k, 409)), r, h2(n, k + 50) * 3, 0, TAU); ctx.fill(); ctx.restore();
  }
  // an occasional thin scratch
  for (let k = 0; k < 2; k++) {
    const sx = 40 + h2(n * 5 + k, 503) * 1000, sy = 40 + h2(n * 5 + k, 601) * 1500, len = 70 + h2(n + k, 701) * 190;
    ctx.save(); ctx.strokeStyle = k === 0 ? 'rgba(251,243,226,0.09)' : 'rgba(40,26,16,0.10)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 6 * (h2(n, 709) - 0.5), sy + len); ctx.stroke(); ctx.restore();
  }
}

// ---------- camera (per sheet) ----------
function camFor(t, a, b, y0, y1, z0, z1) {
  const u = sstep((t - a) / (b - a));
  return { x: 540, y: lerp(y0, y1, u), z: lerp(z0, z1, u) };
}
function applyCam(c) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(W / 2, H / 2); ctx.scale(c.z, c.z); ctx.translate(-c.x, -c.y); }

// ---------- subtitles (burned in, screen space) ----------
const CUES = [
  { t0: 0.40, t1: 4.95, text: 'New York, 1924. A cartoon studio has a strange idea.' },
  { t0: 5.78, t1: 7.92, text: 'What if the audience sang along with the cartoon?' },
  { t0: 8.15, t1: 10.55, text: 'So they draw a little ball that hops from word to word.' },
  { t0: 10.85, t1: 11.98, text: 'Follow the bouncing ball!' },
  { t0: 12.42, t1: 16.85, text: 'In 1926, they add sound. A real singer, locked to the picture.' },
  { t0: 17.30, t1: 20.45, text: 'The ball bounces in time, and the whole theater sings along.' },
  { t0: 20.92, t1: 24.65, text: 'The idea sticks. Sing-along cartoons. Then television.' },
  { t0: 25.08, t1: 31.04, text: 'Decades later, a machine in Japan does the same job: a screen, a tune, and words that light up.' },
  { t0: 31.40, t1: 36.30, text: 'Karaoke. No band. No stage. Just the words, and your cue to jump in.' },
  { t0: 36.95, t1: 40.15, text: 'One little ball. A hundred years of people singing along.' },
  { t0: 40.60, t1: 43.70, text: 'The future of music was a dot.' },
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
  // sheet A — title card
  if (t < TL.w1b) { applyCam(camFor(t, 0, 5.6, 1000, 980, 1.0, 1.035)); drawTitleCard(t); }
  // sheet B — the sing-along slide
  if (t >= TL.w1a) {
    const f = lerp(-90, W + 130, eio((t - TL.w1a) / (TL.w1b - TL.w1a)));
    sheetClip(f, t, () => { applyCam(camFor(t, 5.2, 12.3, 940, 920, 1.0, 1.045)); drawSlideScene(t); });
    wipeEdge(f, t);
  }
  // sheet C — the theater, 1926
  if (t >= TL.w2a) {
    const f = lerp(-90, W + 130, eio((t - TL.w2a) / (TL.w2b - TL.w2a)));
    sheetClip(f, t, () => { applyCam(camFor(t, 12.0, 23.9, 950, 980, 1.0, 1.04)); drawTheaterScene(t); });
    wipeEdge(f, t);
  }
  // sheet D — television -> karaoke
  if (t >= TL.w3a) {
    const f = lerp(-90, W + 130, eio((t - TL.w3a) / (TL.w3b - TL.w3a)));
    sheetClip(f, t, () => { applyCam(camFor(t, 23.6, 36.5, 960, 990, 1.0, 1.04)); drawTVScene(t); });
    wipeEdge(f, t);
  }
  // sheet E — end card
  if (t >= TL.w4a) {
    const f = lerp(-90, W + 130, eio((t - TL.w4a) / (TL.w4b - TL.w4a)));
    sheetClip(f, t, () => { applyCam(camFor(t, 36.2, FULL, 960, 960, 1.0, 1.03)); drawEndCard(t); });
    wipeEdge(f, t);
  }
  // film gate, pencil tooth, then crisp subtitles on top
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!CLEAN) drawGate(t);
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
  await Promise.all([['CB', 'Follow'], ['CM', 'Same'], ['PM', 'Ball!']].map(([f, s]) => document.fonts.load(`64px ${f}`, s)));
  await document.fonts.ready;
  buildPaper();
  // warm the text layout cache (deterministic regardless of which frame renders first)
  for (const c of CUES) wrapCue(c.text, 900, 50, 'CM');
  window.READY = true;
}
boot();
