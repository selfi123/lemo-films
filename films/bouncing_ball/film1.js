// =====================================================================
// "Follow the Bouncing Ball!" — timeline, title card, the sing-along slide
// 44.0 s, 1080x1920, every frame a pure function of t.
// =====================================================================
const TL = { w1a: 5.22, w1b: 5.62, w2a: 11.95, w2b: 12.35, w3a: 23.55, w3b: 23.95, w4a: 36.25, w4b: 36.65 };
const V = { l01: 0.40, l02: 5.78, l03: 8.15, l04: 10.85, l05: 12.42, l06: 17.30, l07: 20.92,
            l08: 25.08, l09: 31.40, l10: 36.95, l11: 40.60 };
const SLIDE_T0 = 5.92;                       // first word landing on the big slide
const PSW = 17.05;                           // inside the theater screen: studio -> lyric screen
const WORD_HOPS = [];                        // filled below: landing time of every word (for sound + reference)
for (let k = 0; k < 13; k++) WORD_HOPS.push(SLIDE_T0 + k * BEAT);

// ---------- generic hop across a list of spots (title card, end card) ----------
// spots: [{x, y}] = ball rest centre; lands: absolute landing times (same length)
function drawHop(t, spots, lands, r, o = {}) {
  const N = spots.length, slot = o.slot ?? 0.6, hopH = o.hopH ?? 100;
  const dropT = lands[0] - (o.drop ?? 0.55);
  if (t < dropT) return null;
  let ball = null;
  if (t < lands[0]) {
    const u = clamp((t - dropT) / (lands[0] - dropT));
    ball = { x: spots[0].x, y: lerp(o.topY ?? (spots[0].y - 520), spots[0].y, u * u), sq: 0.22 * Math.sin(u * Math.PI), rot: (1 - u) * 0.9 };
  } else {
    let k = 0; while (k < N - 1 && t >= lands[k + 1]) k++;
    const tk = lands[k], u = (t - tk) / slot;
    if (k < N - 1) {
      const a = spots[k], b = spots[k + 1];
      if (u < 0.26) ball = { x: a.x, y: a.y, sq: -0.42 * Math.exp(-u * 14), rot: 0 };
      else {
        const e = (u - 0.26) / 0.74;
        ball = { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e) - hopH * Math.sin(Math.PI * e), sq: 0.28 * Math.sin(Math.PI * e), rot: 0.5 * Math.sin(Math.PI * e) };
        for (let j = 1; j <= 3; j++) { const q = e - j * 0.09; if (q <= 0) continue; const tx = lerp(a.x, b.x, q), ty = lerp(a.y, b.y, q) - hopH * Math.sin(Math.PI * q); ctx.save(); ctx.globalAlpha *= 0.45 - j * 0.12; ctx.fillStyle = CREAM; circlePath(ctx, tx, ty, r * (0.28 - j * 0.05)); ctx.restore(); }
      }
    } else {
      const v = clamp(u), hb = o.endHop ?? hopH * 1.1;
      ball = { x: spots[k].x, y: spots[k].y - hb * Math.sin(Math.PI * v), sq: v < 0.22 ? -0.42 * Math.exp(-v * 14) : 0.24 * Math.sin(Math.PI * v), rot: 0 };
    }
  }
  drawBall(ball.x, ball.y, r, ball.sq || 0, o.seed ?? 620, o.alpha ?? 1, ball.rot || 0);
  return ball;
}

// =====================================================================
// SHEET A — title card (0 - 5.62)
// =====================================================================
function titleWord(word, cx, y, font, size, t, t0, landT, col) {
  const p = clamp((t - t0) / 0.34); if (p <= 0) return;
  let dy = 0, sc = 1;
  if (t > landT) { const u = t - landT; dy += -26 * Math.exp(-u / 0.16) * Math.abs(Math.sin(u * 16)); sc += 0.05 * Math.exp(-u / 0.10) * Math.cos(u * 22); }
  ctx.save(); ctx.translate(cx, y + dy); ctx.scale(1 + (1 - sc) * 0.4, sc);
  writeText(word, 0, 0, { font, size, align: 'center', col, p: eob(p) });
  ctx.restore();
}
function eob(p) { return clamp(eback(p)); }

function drawTitleCard(t) {
  drawValance(t, { p: clamp(t / 0.55), drop: 172 });
  // studio line
  writeText('Fleischer Studios · New York', 540, 330, { font: 'CM', size: 46, t, t0: 0.55, d: 0.6, align: 'center', col: INK2 });
  // little stars either side
  for (const sx of [246, 834]) {
    const sp = eback(clamp((t - 0.75) / 0.3)); if (sp <= 0.02) continue;
    ctx.save(); ctx.translate(sx, 314); ctx.scale(sp, sp); ctx.rotate(0.2 * Math.sin(t * 2 + sx));
    ctx.fillStyle = ACC; fillPoly(ctx, [[0, -16], [5, -5], [16, 0], [5, 5], [0, 16], [-5, 5], [-16, 0], [-5, -5]]); ctx.restore();
  }
  // ---- title: two lines, four words ----
  const f1 = 'CB', s1 = 126, f2 = 'PM', s2 = 112;
  const wF = measure('Follow', f1, s1).w, wT = measure('the', f1, s1).w, wB = measure('Bouncing', f2, s2).w, wBa = measure('Ball!', f2, s2).w;
  const sp1 = 40, sp2 = 36;
  const y1 = 610, y2 = 812;
  const xF = 540 - (wF + sp1 + wT) / 2 + wF / 2, xT = xF + wF / 2 + sp1 + wT / 2;
  const xB = 540 - (wB + sp2 + wBa) / 2 + wB / 2, xBa = xB + wB / 2 + sp2 + wBa / 2;
  titleWord('Follow', xF, y1, f1, s1, t, 0.95, 2.30, INK);
  titleWord('the', xT, y1, f1, s1, t, 1.12, 2.90, INK);
  titleWord('Bouncing', xB, y2, f2, s2, t, 1.28, 3.50, INK);
  titleWord('Ball!', xBa, y2, f2, s2, t, 1.46, 4.10, ACC);
  // underline swash under "Bouncing Ball!"
  ink([[xB - wB / 2 - 8, 856], [xB, 846], [540, 854], [xBa, 844], [xBa + wBa / 2 + 16, 852]], { w: 8, col: ACC, p: eio(clamp((t - 4.35) / 0.38)), seed: 702, wob: 1.1 });
  // ribbon: Song Car-Tunes · 1924
  const rp = eback(clamp((t - 4.25) / 0.34));
  if (rp > 0.02) {
    ctx.save(); ctx.translate(540, 948); ctx.scale(rp, rp); ctx.translate(-540, -948);
    ctx.save(); ctx.fillStyle = DARK;
    fillPoly(ctx, [[146, 918], [934, 916], [958, 948], [934, 980], [146, 980], [122, 948]]); ctx.restore();
    ink([[122, 948], [146, 918], [540, 915], [934, 916], [958, 948], [934, 980], [540, 982], [146, 980], [122, 948]], { w: 5.0, seed: 710, wob: 0.8 });
    writeText('Song Car-Tunes · 1924', 540, 962, { font: 'PM', size: 40, align: 'center', col: CREAM, p: 1 });
    ctx.restore();
  }
  // the ball bounces across the four title words
  const r = 34, top = s => -s * 0.74 - r * 0.92;
  const spots = [{ x: xF, y: y1 + top(s1) }, { x: xT, y: y1 + top(s1) }, { x: xB, y: y2 + top(s2) }, { x: xBa, y: y2 + top(s2) + 2 }];
  drawHop(t, spots, [2.30, 2.90, 3.50, 4.10], r, { slot: 0.60, hopH: 96, topY: 250, seed: 720, endHop: 108 });
  // landing sparkles
  for (const [lt, sx, sy] of [[2.30, xF, y1 + top(s1)], [2.90, xT, y1 + top(s1)], [3.50, xB, y2 + top(s2)], [4.10, xBa, y2 + top(s2)]]) {
    const u = t - lt; if (u < 0 || u > 0.4) continue;
    for (let k = 0; k < 6; k++) { const a = -Math.PI * (0.12 + 0.76 * k / 5), r0 = r + 10 + u * 46, r1 = r0 + 22 * (1 - u / 0.4); ink([[sx + Math.cos(a) * r0, sy + 4 + Math.sin(a) * r0 * 0.7], [sx + Math.cos(a) * r1, sy + 4 + Math.sin(a) * r1 * 0.7]], { w: 5.5, col: k % 2 ? ACC : INK, alpha: clamp(1 - u / 0.4), seed: 730 + k, wob: 0.4 }); }
  }
  // footlights along the bottom of the stage
  const fp = clamp((t - 4.35) / 0.5);
  if (fp > 0) {
    for (let i = 0; i < 7; i++) {
      const x = 108 + i * 144, y = 1560, b = eback(clamp((t - 4.35 - i * 0.05) / 0.3)); if (b <= 0.02) continue;
      ctx.save(); ctx.translate(x, y); ctx.scale(b, b);
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(233,182,76,0.30)';
      ctx.beginPath(); ctx.moveTo(-40, -18); ctx.lineTo(-92, -180); ctx.lineTo(92, -180); ctx.lineTo(40, -18); ctx.closePath(); ctx.fill(); ctx.restore();
      ink([[-30, -16], [-52, -90], [-74, -168]], { w: 3.0, col: GOLD, alpha: 0.55, seed: 740 + i, wob: 0.6 });
      ink([[0, -18], [0, -110], [2, -186]], { w: 3.0, col: GOLD, alpha: 0.55, seed: 750 + i, wob: 0.6 });
      ink([[30, -16], [52, -90], [74, -168]], { w: 3.0, col: GOLD, alpha: 0.55, seed: 760 + i, wob: 0.6 });
      shape([[-46, -6], [-40, -30], [-18, -42], [0, -45], [18, -42], [40, -30], [46, -6]], GOLD, { w: 4.6, seed: 770 + i, wob: 0.4 });
      ink([[-46, -6], [0, 0], [46, -6]], { w: 5.4, seed: 780 + i, wob: 0.5 });
      ctx.restore();
    }
    ink([[40, 1572], [300, 1576], [700, 1572], [1040, 1576]], { w: 4.6, col: INK, alpha: 0.8, p: fp, seed: 790, wob: 0.7 });
  }
  // a few notes kicking about above the footlights
  const np = clamp((t - 4.6) / 0.4);
  if (np > 0) {
    [[210, 1300, 0.95, -0.14, ACC], [330, 1210, 0.72, 0.10, INK], [560, 1330, 1.05, 0.06, ACC], [770, 1230, 0.8, -0.08, INK], [880, 1320, 0.9, 0.14, ACC]].forEach(([nx, ny, ns, nr, nc], i) => {
      const bobY = ny - 16 * Math.abs(Math.sin(Math.PI * (t / BEAT + i * 0.37)));
      drawNote(nx, bobY, ns * np, nr + 0.08 * Math.sin(t * 3 + i), nc, 800 + i * 3, np);
    });
  }
}

// =====================================================================
// SHEET B — the sing-along slide (5.62 - 12.35)
// =====================================================================
const PANEL_B = { x: 56, y: 252, w: 968, h: 958 };
function drawSlidePanel(x, y, w, h, seed, label, labCol) {
  // drop shadow + charcoal lantern-slide panel + double rule + corner stars
  ctx.save(); ctx.fillStyle = 'rgba(45,35,25,0.20)'; ctx.beginPath(); ctx.roundRect(x + 10, y + 12, w, h, 38); ctx.fill(); ctx.restore();
  ctx.save(); ctx.fillStyle = DARK; ctx.beginPath(); ctx.roundRect(x, y, w, h, 38); ctx.fill(); ctx.restore();
  const rr = (inset, r) => { ctx.beginPath(); ctx.roundRect(x + inset, y + inset, w - inset * 2, h - inset * 2, r); };
  ink([[x + 40, y], [x + w * 0.3, y - 2], [x + w * 0.7, y + 2], [x + w - 40, y], [x + w, y + 40], [x + w + 2, y + h / 2], [x + w, y + h - 40], [x + w - 40, y + h], [x + w * 0.6, y + h + 2], [x + 40, y + h], [x, y + h - 40], [x - 2, y + h / 2], [x, y + 40], [x + 40, y]], { w: 6.0, seed, wob: 0.9 });
  ink(ell(0, 0, 1, 1, 0, 0, 0, 2), { w: 0.1, seed, wob: 0 }); // no-op keep seeds stable
  ctx.save(); ctx.strokeStyle = 'rgba(251,243,226,0.34)'; ctx.lineWidth = 2.6; rr(18, 26); ctx.stroke(); ctx.restore();
  for (const [cx, cy] of [[x + 52, y + 52], [x + w - 52, y + 52], [x + 52, y + h - 52], [x + w - 52, y + h - 52]]) {
    ctx.save(); ctx.fillStyle = 'rgba(233,182,76,0.8)'; fillPoly(ctx, [[cx, cy - 13], [cx + 4, cy - 4], [cx + 13, cy], [cx + 4, cy + 4], [cx, cy + 13], [cx - 4, cy + 4], [cx - 13, cy], [cx - 4, cy - 4]]); ctx.restore();
  }
  if (label) writeText(label, x + 56, y + 70, { font: 'PM', size: 27, align: 'left', col: labCol ?? 'rgba(251,243,226,0.60)', p: 1 });
}

function drawSlideScene(t) {
  writeText('The sing-along slide', 72, 168, { font: 'CB', size: 92, t, t0: 5.72, d: 0.5, fitW: 760, col: INK });
  ink([[78, 196], [220, 190], [380, 197], [520, 191], [640, 195]], { w: 7.5, col: ACC, p: eio(clamp((t - 6.12) / 0.3)), seed: 901, wob: 1.0 });
  // small "how it works" note on the right of the header
  writeText('1924', 1006, 140, { font: 'PM', size: 44, t, t0: 6.0, d: 0.35, align: 'right', col: ACC });

  const P = PANEL_B;
  drawSlidePanel(P.x, P.y, P.w, P.h, 910, 'SING ALONG · No. 1');
  // lyrics
  const size = fitLyricSize(LYR_LINES, 80, 800), y0 = 540, lh = 148;
  const words = lyricLayout(540, y0, size, lh);
  drawLyric(t, words, { size, t0: SLIDE_T0, hopH: 70, r: size * 0.27, hl: 'underline', topY: P.y - 30, ulCol: ACC });

  // footer: the invitation + hopping notes
  const fp = clamp((t - 6.55) / 0.45);
  if (fp > 0) {
    writeText('Sing it with the ball!', 540, 1352, { font: 'CM', size: 54, t, t0: 6.55, d: 0.5, align: 'center', col: INK2 });
    ink([[340, 1374], [420, 1368], [540, 1374], [650, 1368], [740, 1372]], { w: 4.6, col: ACC, alpha: 0.8, p: eio(fp), seed: 930, wob: 0.8 });
  }
  [[176, 1330, 0.9, -0.16, ACC], [250, 1268, 0.66, 0.12, INK], [832, 1276, 0.72, -0.1, INK], [902, 1338, 0.92, 0.14, ACC]].forEach(([nx, ny, ns, nr, nc], i) => {
    const a = eback(clamp((t - 6.6 - i * 0.07) / 0.3)); if (a <= 0.02) return;
    const bobY = ny - 20 * Math.abs(Math.sin(Math.PI * (t / BEAT + i * 0.31)));
    drawNote(nx, bobY, ns * a, nr + 0.08 * Math.sin(t * 3 + i), nc, 940 + i * 3, a);
  });
}
