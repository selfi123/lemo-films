// Dump picture cues (pages, overlays, chapter cards) to cues.json for mix.py.
// Runs film.js with a stub DOM in a shared global scope (like the browser's <script> tags).
const fs = require('fs'), path = require('path'), vm = require('vm');
global.window = global;
const noop = () => {};
const stubCtx = new Proxy({}, { get: () => () => ({ addColorStop: noop }) });
global.document = {
  fonts: { load: () => Promise.resolve(), ready: Promise.resolve() },
  getElementById: () => ({ getContext: () => stubCtx, width: 0, height: 0 }),
  createElement: () => ({ getContext: () => stubCtx, width: 0, height: 0 }),
};
for (const f of ['timeline.js', 'toon.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, f), 'utf8'), { filename: f });
globalThis.FULL = window.TIMELINE.total; globalThis.FROM = 0; globalThis.TO = globalThis.FULL;
vm.runInThisContext(fs.readFileSync(path.join(__dirname, 'film.js'), 'utf8'), { filename: 'film.js' });
const top = vm.runInThisContext('({ pages: PAGES, chapters: CHAPTERS, beatTB: BEAT_TB })');
const out = {
  full: window.FULL, total: window.TIMELINE.total,
  scenes: window.TIMELINE.scenes.map(s => ({ start: s.start, end: s.end })),
  chapters: top.chapters.map((c, i) => ({ si: i, start: window.TIMELINE.scenes[i].start, cardEnd: window.TIMELINE.scenes[i].start + window.TIMELINE.scenes[i].clips[0].start, num: c ? c.num : null, title: c ? c.title : 'Prologue' })),
  pages: top.pages, beatTB: top.beatTB,
};
fs.writeFileSync(path.join(__dirname, 'cues.json'), JSON.stringify(out));
console.log('cues.json', out.scenes.length, 'scenes', out.pages.reduce((a, p) => a + p.length, 0), 'pages');
process.exit(0);
