// Cloud-side debug: opens films/bouncing_ball, logs the fillText calls of the
// end card, and saves clean screenshots. Results land in out/dbg/.
import fs from 'fs';
import path from 'path';
import { openDemo, closeServer } from '../../_lib/core/render/page.mjs';

const OUT = 'out/dbg';
fs.mkdirSync(OUT, { recursive: true });
const { browser, page } = await openDemo('films/bouncing_ball', { w: 1080, h: 1920, q: 'clean=1', warnings: true });

const res = await page.evaluate(() => {
  const R = {};
  try {
    R.fonts = [...document.fonts].map(f => f.family + ':' + f.status).join(', ');
    R.m_dot = measure('dot.', 'CB', 96);
    R.m_dots = measure('dots', 'CB', 96);
    R.wB = lyricLayout(540, 1586, 96, 0, ['was', 'a', 'dot.'], 'CB');
    R.tt = writeText.toString().slice(0, 900);
    R.ll = lyricLayout.toString();
    R.m = measure.toString();
    const proto = CanvasRenderingContext2D.prototype;
    const orig = proto.fillText;
    const calls = [];
    proto.fillText = function (txt, x, y, ...rest) {
      if (this.canvas && this.canvas.id === 'c') {
        const m = this.getTransform();
        calls.push([txt, Math.round(x), Math.round(y), this.font, String(this.fillStyle), Math.round(m.a * 1000) / 1000, Math.round(m.e), Math.round(m.f)]);
      }
      return orig.call(this, txt, x, y, ...rest);
    };
    window.render(43.3);
    R.calls433 = calls.slice();
    calls.length = 0;
    window.render(41.6);
    R.calls416 = calls.slice();
    proto.fillText = orig;
  } catch (e) { R.err = String((e && e.stack) || e); }
  return R;
});

fs.writeFileSync(path.join(OUT, 'dbg.json'), JSON.stringify(res, null, 1));
for (const t of [40.9, 41.6, 42.0, 42.6, 43.3]) {
  await page.evaluate(tt => window.render(tt), t);
  await page.screenshot({ path: path.join(OUT, `clean_${t}.jpg`), type: 'jpeg', quality: 92 });
}
await browser.close();
closeServer();
console.log('debug done');
