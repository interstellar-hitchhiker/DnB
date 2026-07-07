# DNB Visualiser Lab

A GitHub-ready Progressive Web App package extracted from the original single-file **DNB Visualiser Lab v2.4** HTML build. It remains a vanilla JavaScript canvas app: no React, no framework lock-in, no build step required.

This updated package is tuned as a hands-free performance visualiser. The former mouse-mode dropdown and click-driven visual effects have been removed from the stage UI so the app is cleaner during fullscreen playback.

## What is included

- `index.html` app shell
- `assets/css/styles.css` extracted visual/UI styling
- `assets/js/app.js` extracted application and visualiser engine
- `manifest.webmanifest` install metadata
- `service-worker.js` offline app-shell cache
- `.nojekyll` for GitHub Pages
- `docs/` notes for performance and visual modes
- `samples/` example JSON files for future palette/stream work
- `legacy/` original single-file HTML for comparison/backout

## Preserved visual modes

1. Geometry Reactor
2. Classic Wire Object
3. Bass Tunnel
4. Fractal Kaleidoscope
5. Particle Galaxy
6. Neuro Grid
7. Liquid Waveform
8. Arcade Bass Maze

## Updates in this build

- Mouse Mode has been removed from the stage controls.
- Pointer-driven paint, attract/repel, shockwave and mouse-morph behaviour has been neutralised.
- The stage keeps the useful manual controls: Palette, Intensity, Motion, Bass punch, Trails, Glow, Complexity and Morph.
- `Auto animate look` now animates the sliders independently rather than pushing every slider to the same value.
- `Auto animate look` also cycles and blends colour palettes, while updating the visible palette label.
- `Auto cycle visuals` now has a separate job: it advances through the eight visual modes every 7 seconds in an infinite loop.
- Both automation buttons can run at the same time, but neither forces the other on.
- `V` toggles visual cycling; `A` toggles look animation.
- The app has eight visuals and the help text says `1–8`; the keyboard shortcut accepts keys `1–8`.
- Styles and scripts have been externalised for a clean GitHub/PWA structure.
- Service worker caching is limited to local app-shell files; remote audio streams are intentionally not cached.

## Run locally

Because service workers require an HTTP origin, do not rely on opening `index.html` directly from the filesystem when testing PWA behaviour. Run a local static server instead:

```bash
python3 -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

## GitHub Pages deployment

1. Push this folder to a GitHub repository.
2. In GitHub, open **Settings → Pages**.
3. Set the source to the repository branch and root folder.
4. Keep `.nojekyll` in the repo so GitHub Pages serves the app shell as plain static files.

## Notes on audio analysis

Local audio files usually give the strongest audio-reactive behaviour. Remote streams may play while blocking frequency analysis because of browser/CORS restrictions. The app already contains a fallback BPM pulse engine so the visuals keep moving when analyser data is unavailable.

## Next refactor pass

This package is still a conservative working extraction. The next deeper pass would split `assets/js/app.js` into separate engine, UI, audio and visual modules. See `docs/performance-notes.md` for the best order of operations.


## Latest fix

This build fixes a regression where launching any visualiser produced a blank stage because the render loop referenced a missing palette-automation helper. The helper is now present, and all eight visual modules have been exercised through a mocked DOM/canvas runtime smoke test.
