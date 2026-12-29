# Google Photos Deduper EXIF

A fork of [mtalcott/google-photos-deduper](https://github.com/mtalcott/google-photos-deduper) with a **redesigned UI** and a one-click **EXIF Info switch** so you can compare duplicate photos by file size, quality, camera, exposure, source, location, and albums before trashing anything.

For the original project background, motivation, and development docs, see the upstream repo: **[mtalcott/google-photos-deduper](https://github.com/mtalcott/google-photos-deduper)**.

## What's New in This Fork

- **One-click EXIF Info switch** in the sticky toolbar (persisted in extension storage, zero extra API requests when turned off).
- **Rich metadata on cards & full-screen viewer**: file size (highlights the largest copy in each group), Original vs. Storage saver quality badge, megapixels, exact taken time (with seconds and timezone offset), camera make/model, exposure summary, upload source, location, and albums.
- **Timestamp health badge**: automatically flags reliable vs. suspicious dates (`Time OK` / `Check time` / `Bad time`) by checking filename dates, `Taken = Upload` fallbacks, missing timezone offsets, bogus/future dates, and earlier duplicates in the same group.
- **Full-screen EXIF Inspector sidebar**: toggle with the **Info (`i`)** button or press **`I`** inside the photo viewer.
- **Quick media filter**: segmented **All / Photos / Videos** filter with live group counts — Select All, Deselect All, and Trash only act on the visible filter.
- **Refreshed Material Design 3 UI**: Google Photos-aligned tonal surfaces, full-pill controls, DM Sans typography, themed focus/selection/scrollbars, and clear tonal **Keep** vs. **Delete** chips.

## Screenshots

### EXIF Info Switch — ON
![Results view with EXIF Info enabled](docs/screenshots/results-exif-on.png)

### EXIF Info Switch — OFF (Compact)
![Results view with EXIF Info disabled](docs/screenshots/results-exif-off.png)

### Full-Screen Viewer with EXIF Inspector (`I`)
![Full-screen photo viewer with EXIF sidebar](docs/screenshots/viewer-exif-sidebar.png)

## Install (No Node.js Required)

**[Download latest release (`google-photos-deduper.zip`)](https://github.com/t1anz0ng/google-photos-deduper/releases/latest/download/google-photos-deduper.zip)**

1. Unzip to a permanent folder (don't delete it — Chrome needs it to stay there)
2. Open `chrome://extensions` and enable **Developer mode** (top-right toggle)
3. Click **Load unpacked** and select the unzipped folder
4. Pin the extension icon to your toolbar for quick access

## Usage

1. Open [Google Photos](https://photos.google.com) in Chrome and sign in
2. Click the extension icon → **Scan Library**
3. Toggle **EXIF Info** in the top toolbar to inspect metadata on duplicate cards
4. Hover any photo and press **`Space`** (or click the expand icon) to inspect full-screen; press **`I`** to toggle the EXIF sidebar
5. Review **Keep** / **Trash** choices and click **Move Duplicates to Trash**

No OAuth setup. No Google Cloud project. No data leaves your browser.

## Development

Same setup as upstream ([mtalcott/google-photos-deduper](https://github.com/mtalcott/google-photos-deduper#development)):

```bash
git clone https://github.com/t1anz0ng/google-photos-deduper.git
cd google-photos-deduper
git submodule update --init --recursive
npm install
npm test
npm run build
```

Built output is written to `build/chrome-mv3-prod/` (and mirrored to `build/chrome-mv3-dev/`).

## License

AGPL-3.0-or-later — same as [upstream](https://github.com/mtalcott/google-photos-deduper).
