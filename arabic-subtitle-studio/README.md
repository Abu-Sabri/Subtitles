# Arabic Subtitle Studio — Mastering & ASS Export Suite

A zero-build, dark-themed Arabic subtitle mastering studio designed for **MPC-BE**, **MPC-HC**, **VLC**, **PotPlayer**, and **mpv**.

## Quick Start

- **Double-click `index.html`** to open immediately with the letterbox-safe CSS preview.
- **Recommended (enables libass-WASM preview):**
  ```bash
  cd arabic-subtitle-studio
  python -m http.server 8000
  ```
  Then visit `http://localhost:8000`.

## Key Features

- **Drag & Drop Anywhere:** Drop `.srt`, `.ass`/`.ssa`, video files, `.ttf`/`.otf`/`.woff2` fonts, or project `.json` files directly onto the window.
- **✦ Fix Arabic RTL Engine:** One-click batch fixer adds invisible **RLM (`U+200F`)** directional marks to Arabic lines with weak/leading punctuation, normalizes `...` → `…`, trims OCR double spaces, and leaves standalone English lines and codes untouched.
- **RLM Marker Visualizer:** Click **Show RLM** inside the Cue Editor to inspect invisible directional marks visually.
- **A/B Split Compare Curtain:** Capture any style with **Set A**, toggle **A/B Split**, and drag the vertical divider live over the exact same frame.
- **Visual Mini-Timeline Scrubber:** Horizontal cue-block strip directly beneath the frame for fast clicking and scrubbing.
- **Reading Speed & Readability Checks:** Live **CPS** (characters per second) and line-length badges in both the editor and timeline.
- **Timeline Power Tools:** Instant search (AR/EN), **Find & Replace** (with optional regex), and batch timing shifts (`-250ms` / `+250ms`).
- **Live Contrast Meter:** Estimates WCAG contrast ratio between the active subtitle color and the current scene mood / outline / box.
- **Cinema View (`C`):** Hide sidebars and timeline to inspect subtitles full-bleed.
- **4K UHD (`3840×2160`) PlayRes Export:** Choose `1920×1080` or `3840×2160` when exporting `.ASS` (UTF-8 with BOM, centiseconds, `&HAABBGGRR` colors, Arabic Encoding `178`, plus live re-parse Self-Check).
- **Font Comparison & 4-Slot Style Lab:** Compare Arabic fonts with Local Font Access API detection (`window.queryLocalFonts()`) and test 4 independent styles side by side.

## Keyboard Shortcuts

| Key | Action |
|---|---|
| `Space` | Play / Pause |
| `←` / `→` | Seek `-2s` / `+2s` |
| `C` | Toggle Cinema View |
| `Ctrl+S` | Open Export modal |
| `Ctrl+Z` / `Ctrl+Shift+Z` | Undo / Redo style change |

## Loading Exported `.ASS` in MPC-BE

1. Export your `.ass` file (saved with **UTF-8 BOM**).
2. Place it beside your video with the same base name (`movie.mp4` → `movie.ass`).
3. Open in **MPC-BE** (or load via **File → Subtitle → Load Subtitle…**).
4. Make sure the chosen font is installed locally on the playback machine so the player doesn't substitute a fallback font.


## Advanced Mastering Upgrades

- **Offline `libass-WASM` (`vendor/` folder):** Place `jassub.umd.js`, `jassub-worker.js`, and `jassub-worker.wasm` inside a `vendor/` folder next to `index.html`. The app automatically detects and loads them locally before falling back to CDN or CSS preview.
- **Font Embedding in `.ASS` (`[Fonts]`):** Upload a `.ttf` or `.otf` font in the **Fonts** tab, then enable **Embed uploaded font file in `[Fonts]` section** in the Export modal to uuencode the font directly inside your `.ass` file for MPC-BE / VSFilter / XySubFilter / mpv.
- **Smart Arabic Bidi & OCR Linter:** Click **Lint** in the top bar to scan all cues for missing `RLM (U+200F)` marks, mixed Arabic/English codes, OCR junk (`|`, `~`), triple dots, Persian `ی/ک`, and fast CPS — plus one-click cleanup rules (including optional *tashkeel* stripping and 2-line width balancing).
- **Dual-Language EN Reference Track:** Click **+ EN Ref** in the timeline bar to load an English `.srt` alongside your Arabic subtitles for side-by-side translation verification.
- **IndexedDB Persistence:** Projects automatically persist in IndexedDB (with seamless fallback to `localStorage`) for large feature-film subtitle files.
- **Command Palette (`Ctrl+K`) & Resizable Sidebars:** Press `Ctrl+K` (`⌘K`) to run any command instantly, and drag the hairline borders between panels to resize the workspace.


### Pro Timeline & 4K HDR Mastering (Complete Suite)
- **Audio Waveform Strip (Web Audio API):** Uploading a local video automatically decodes and draws its audio waveform behind the horizontal cue strip (skips huge files >150 MB to protect browser memory).
- **Direct Edge Dragging & Nudging:** Drag the left/right edges of cue blocks on the visual timeline to trim timing, or press `Shift+←` / `Shift+→` to nudge the selected cue by `±50ms`.
- **Two-Point Drift Sync & Overlap Fixer (`Sync` button):** Convert between `23.976 / 24 / 25 fps`, apply linear two-point stretch between first and last cue, and auto-fix overlaps with a configurable minimum gap (default `80ms`).
- **Cinema Crop Masks & Exposure Slider:** Toggle `2.39:1` / `1.85:1` letterbox masks and scrub backdrop brightness (`40%–160%`) to test HDR shadow/highlight legibility.
- **Target Player Profiles & Separate `[V4+ Styles]`:** Export tuned `.ASS` profiles for **MPC-BE**, **VLC**, **PotPlayer**, **mpv**, and **Jellyfin**, with optional separate `ArabicNarration` and `ArabicName` style rows.


### Collapsible Sidebars & Multi-File Subtitle Compare
- **Minimize Sidebars:** Click `◧` / `◨` in the top bar (or press `[` / `]`) to collapse either or both sidebars for maximum workspace width. Collapse preferences persist across reloads.
- **Compare Tab (Up to 6 Subtitle Files):** Load multiple `.srt`, `.ass`/`.ssa`, or `.vtt` files side by side with automatic Arabic/English role detection, **Cleanliness Quality Score (0–100)** cards highlighting the winning Arabic release, timestamp-aligned **Match / Diff / Missing / OCR Issue** filtering, one-click **Pick → Editor** cherry-picking on individual lines, **Load Winner as Main**, **Try Demo**, and Markdown **Copy Report**.
