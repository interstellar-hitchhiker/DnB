# Modular Refactor Roadmap

The current package keeps `assets/js/app.js` as a single working extracted script. For a deeper Codex pass, split it in this order:

1. `render/math.js`: `clamp`, `lerp`, `smoothstep`, `hexToRgb`, projection helpers.
2. `render/palettes.js`: palette data and colour caching.
3. `state.js`: default controls and mutable runtime state.
4. `audio/audio-engine.js`: media element, analyser setup and stream/local-file switching.
5. `audio/pulse-engine.js`: live analyser/fallback BPM pulse calculations.
6. `ui/controls.js`: deck/stage slider generation and syncing.
7. `ui/stage.js`: open/close/switch stage behaviour.
8. `ui/keyboard.js`: keyboard shortcuts.
9. `ui/thumbnails.js`: deck thumbnail renderer.
10. `visuals/*.js`: move one visual at a time, testing after each extraction.
11. `visuals/registry.js`: list visual definitions and factory functions.
12. `main.js`: bootstrap only.

Shared visual interface target:

```js
export function createVisual(ctx, state, helpers) {
  return {
    init() {},
    resize(width, height, dpr) {},
    update(time, delta) {},
    destroy() {}
  };
}
```
