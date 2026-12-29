# lemo-films

Films made with [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar), rendered in the cloud by GitHub Actions.

## How it works

- Each film lives in `films/<name>/`: `index.html` + JS (pure function of `t`), fonts, voice lines, `mix.py`.
- Pushing to `main` (or **Actions → render-film → Run workflow**, optionally with a `film` name; on push the film is auto-detected from the last commit) starts a fresh Ubuntu runner that:
  1. installs Node 22, Python 3.12, ffmpeg, sox, the audio Python libs;
  2. clones Lemo-Opuscar at a pinned commit and installs headless Chromium;
  3. runs `mix.py` (voice + score + foley → `out/mix.wav`);
  4. renders the picture with `core/render/video.mjs` (1080×1920, 24 fps, 3 workers);
  5. muxes with `core/render/mux.sh` (loudness −14 LUFS);
  6. uploads `out/<name>.mp4` as the artifact **film-<name>**.
- Download the MP4 from the run's **Artifacts** section. The laptop only edits text files.

## Films

| folder | title |
|---|---|
| `same_job_three_people` | Same job. Three people. — 36.8 s, 1080×1920 |
| `the_empty_boat` | The Empty Boat. — 42.5 s, 1080×1920 |
