# AGENTS.md

Fork of `mtalcott/google-photos-deduper` renamed **Google Photos Deduper EXIF**. Adds a lazy EXIF/metadata toggle, timestamp health checks, an `All / Photos / Videos` filter, and Material Design 3 styling.

## Architecture

- **Extension app UI** (`tabs/app.tsx`, `components/`, `lib/`): TypeScript, React 18, MUI v7, DM Sans (`@fontsource/dm-sans`).
- **Service worker** (`background/index.ts`): Routes `GPD` messages between the app tab and a reachable `photos.google.com` tab.
- **Bridge content script** (`contents/google-photos-bridge.ts`): ISOLATED world relay between `window.postMessage` and `chrome.runtime`.
- **Page command handler** (`scripts/google-photos-commands.js`): Plain JS injected into `photos.google.com` MAIN world to call `window.gptkApi` (`Google-Photos-Toolkit` submodule). Keep it plain JS because Chrome injects it directly without bundling.

## Non-Obvious Conventions & Gotchas

- **Material Design 3 tokens**: Source all surface, container, and semantic colors from `m3Tokens` in `lib/theme.ts` (`#F0F4F9` tonal bars, `#FFFFFF` cards, full-pill controls, `Keep` / `Delete` tonal chips with ≥ 4.5:1 contrast). Card/viewer status chips say **`Delete`**; the action bar button stays **`Move N Duplicates to Trash`**.
- **EXIF fetching must stay queued**: `components/useExifCache.ts` drains one `getItemsExif` batch (`BATCH_SIZE = 10`) at a time, and `scripts/google-photos-commands.js` caps `getItemInfoExt` at `CONCURRENCY = 2` with `getBatchMediaInfo` backfilling `size`, `spaceTaken`, `isOriginalQuality`, and `timezoneOffset`. Never fire parallel batches on mount (Google Photos rate-limits them) and never permanently cache transport errors as `null`.
- **Video playback**: The viewer streams `<video src>` straight from the item's media URL via `buildVideoUrls` (`=m22` → `=m18` → `=dv`). Don't route it through `fetch()`/blob: transcodes redirect to `googlevideo.com`, which CORS blocks. Many videos have no transcodes, so keep the `onError` fallthrough.
- **Video sizes ignore the EXIF toggle**: The library listing has no file sizes, so video items always go through `useExifCache`, even with EXIF off.
- **Extension reloads orphan page scripts**: After reloading in `chrome://extensions`, reload any open `photos.google.com` tab or bridge commands fail until refreshed.
- **Generated file diff**: `npm run build` / `build:worker` regenerates `scripts/embedder-worker.js` using the local esbuild version. Revert it (`git checkout -- scripts/embedder-worker.js`) unless `workers/embedder.worker.ts` changed.
- **Screenshots**: `.gitignore` ignores `docs/*` except `docs/screenshots/`, where README screenshots live (`results-exif-on.png`, `results-exif-off.png`, `viewer-exif-sidebar.png`).
- **Upstream submodule**: `Google-Photos-Toolkit/` has 3 pre-existing `tsc` errors; check changes against `npm test` and `npm run build`.
- **Versioning**: The fork uses its own version line starting at `3.0.0` (upstream stays on 2.x), with plain `vX.Y.Z` tags. Pushing the `v3.0.0` tag did not trigger `.github/workflows/release.yml` on this fork, so check `gh run list` after tagging; if nothing runs, `npm run package` and `gh release create` with the zip named `google-photos-deduper.zip` (the README links to that name).
- **GitHub CLI default repo**: `gh` may default to upstream (`mtalcott/google-photos-deduper`). Always pass `--repo t1anz0ng/google-photos-deduper` for fork releases/issues.

## Verification

- `npm test` (Vitest unit & component tests; all test files must pass).
- `npm run build` (builds GPTK submodule, WASM/worker assets, and `build/chrome-mv3-prod/` + mirrors to `build/chrome-mv3-dev/`).
- For live extension debugging (`chrome-extension://` tabs invisible to DevTools MCP), read [CLAUDE.md](CLAUDE.md) for `tools/cdp.py` commands.
