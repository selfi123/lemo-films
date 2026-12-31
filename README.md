# lemo-films

Films made with [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar), rendered in the cloud by GitHub Actions.

## How it works

- Each film lives in `films/<name>/`: `index.html` + JS (pure function of `t`), fonts, voice lines, `mix.py`.
- Pushing to `main` (or **Actions → render-film → Run workflow**, optionally with a `film` name; on push the film is auto-detected from the last commit) starts a fresh Ubuntu runner that:
  1. installs Node 22, Python 3.12, ffmpeg, sox, the audio Python libs;
  2. clones Lemo-Opuscar at a pinned commit and installs headless Chromium;
  3. runs `mix.py` (voice + score + foley → `out/mix.wav`);
  4. renders the picture with `core/render/video.mjs` (format from `films/<name>/meta.json`:
     `width`, `height`, `fps`, `workers`; portrait 1080×1920 / 24 fps / 3 workers if absent);
  5. muxes with `core/render/mux.sh` (loudness −14 LUFS);
  6. uploads `out/<name>.mp4` as the artifact **film-<name>**.
- Download the MP4 from the run's **Artifacts** section. The laptop only edits text files.

## Films

| folder | title |
|---|---|
| `same_job_three_people` | Same job. Three people. — 36.8 s, 1080×1920 |
| `the_empty_boat` | The Empty Boat. — 42.5 s, 1080×1920 |
| `bouncing_ball` | Follow the Bouncing Ball! — 44.0 s, 1080×1920 |
| `karaoke_ball` | **FOLLOW THE BALL! — Why Karaoke Has a Bouncing Ball (The 100-Year History)** — 8:39.6, 1920×1080, 24 fps, 4 workers. Long-form #1: 9 chapters, 40 illustrations, 66 voice clips, 150 bpm score (C→D at Kobe 1971). `cues.json` (from `make_cues.js`, re-run `node films/karaoke_ball/make_cues.js` after editing `film.js` page times) drives the foley; `meta.json` sets the format. |

**Long-form render notes:** `karaoke_ball` is 12,470 frames at 1920×1080, so the workflow timeout is 120 min
and the film asks for 4 workers. If the run is cancelled or the artifact is missing, re-run
**Actions → render-film → Run workflow** with `film = karaoke_ball` (a manual run is not bound to the 120-min
push default changing anything else). QA stills: **Actions → render-stills** with `film = karaoke_ball` and
the `still_times` from `meta.json`; locally the same stills come from
`node ~/lemo-opuscar/core/render/still.mjs films/karaoke_ball <times>`. Mix locally with
`LIB=~/lemo-opuscar ~/lemo-opuscar/.venv/bin/python films/karaoke_ball/mix.py`.
