# Audio Source Guide

The app supports three audio source modes.

## Bassdrive stream

The default stream is included. Browser playback may work while full analyser access is unavailable because remote streams can be constrained by CORS. When that happens, the fallback BPM pulse keeps visuals alive.

## Custom stream URL

Use a direct stream URL. For strongest analyser response, the stream server must permit browser cross-origin audio analysis.

## Local file

Local MP3/WAV/OGG files usually provide the strongest reaction because the browser can analyse the audio element directly.

## Service worker policy

The service worker caches only local app-shell assets. It does not cache remote audio streams or local blob URLs.
