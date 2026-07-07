# Performance Notes

This package is intentionally a conservative extraction: it keeps the original render loop and visual identity while moving the app into a clean static-PWA layout.

## Current smoothing features already present

- A single `requestAnimationFrame` loop drives the stage.
- Thumbnail rendering stops when the fullscreen stage opens.
- Smooth mode lowers device pixel ratio and complexity.
- DOM slider syncing and meter updates are throttled.
- Remote audio analysis falls back to a synthetic BPM pulse when CORS/browser restrictions block analyser data.
- Mouse-reactive effects have been removed from the active stage path, reducing accidental clicks and avoiding pointer-driven visual turbulence.
- `Auto cycle visuals` uses a lightweight fade/blur transition rather than double-rendering two visual modules at once.

## Automation behaviour

`Auto animate look` now animates the sliders with different waves and offsets. This avoids the older all-sliders-same-value pattern, which looked mechanical and made the button feel redundant.

`Auto animate look` also rotates the active colour palette every 9 seconds and blends into the next palette over roughly 3.2 seconds. The palette dropdown updates to show the active target palette.

`Auto cycle visuals` advances through the visual modes every 7 seconds. It does not enable `Auto animate look`; the two controls are deliberately independent.

## Most likely sources of jitter

1. Heavy canvas glow: `shadowBlur`, gradients and `globalCompositeOperation = 'lighter'`.
2. High particle counts and star/ring counts.
3. Per-frame temporary arrays in hot visual loops.
4. Rebuilding particle systems when complexity changes.
5. Running audio analysis, UI state, automation and drawing in the same main thread.

## Recommended next pass

Do this in order:

1. Add explicit quality tiers: `low`, `medium`, `high`, `ultra`.
2. Make quality control DPR, FFT size, particle count, ring count, line density, glow and trail alpha.
3. Preallocate geometry projection buffers and particle arrays.
4. Cache palette colour variants such as `rgba(hex, alphaBucket)`.
5. Move each visual mode into its own module only after the quality system is stable.
6. Add a debug-only FPS meter.
7. Profile on mobile and low-power laptops before adding new visuals.

## Why not deep-modularise immediately?

A lossless extraction gives you a working baseline. A full visual-module rewrite changes scope: every visual function depends on shared state, canvas helpers, palette functions, audio pulse data and lifecycle hooks. That refactor is absolutely possible, but it should be done as a second pass with testing after each visual mode is moved.
