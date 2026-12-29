# Arabic Subtitle Studio — Mastering & ASS Export Suite

A zero-build, dark-themed Arabic subtitle mastering studio designed for **MPC-BE**, **MPC-HC**, **VLC**, **PotPlayer**, and **mpv**.
Live demo: **https://abu-sabri.github.io/Subtitles/arabic-subtitle-studio/**
Formats: `.SRT` · `.ASS` / `.SSA` · `.VTT` · project / style `.JSON`

## Quick Start

- **Double-click `index.html`** to open immediately with the letterbox-safe CSS preview.
- **Recommended (enables libass-WASM preview):**
  ```bash
  cd arabic-subtitle-studio
  python -m http.server 8000
  ```
  Then visit `http://localhost:8000`.

## Workspace layout

```
┌───────────┬──────────────────────────────────────────┬───────────┐
│ Library   │  Preview (16:9, HUD overlay)             │ Style     │
│ · Scenes  │  mini-timeline scrubber                  │ · Type    │
│ · Presets │  transport                               │ · Color   │
│ · Fav's   ├──────────────────────────────────────────┤ · Outline │
│ · Project │  Cue list  │  Cue editor (timecodes)     │ · Shadow  │
│           │  (search,  │  insert keys, roles, RLM viz │ · Box     │
│           │   pagination)                            │ · Position│
└───────────┴──────────────────────────────────────────┴───────────┘
```

- **Resizable everything** — drag the hairlines between panels (sidebars, preview/timeline split, cue editor width). Double-click a handle to reset it.
- **Per-tab layout memory** — each tab (Studio / Fonts / Style Lab / Compare) remembers its own split, sidebars and collapsed state.
- **Smart panels** — the Library panel auto-hides on Fonts, both panels hide on Compare, and the timeline collapses on tabs that need vertical room.
- **Cinema view (`C`)** — hides all chrome for full-bleed inspection. `Esc` to exit.

## Key Features

### Editing & Timing
- **Real Undo / Redo** for both cue edits and style changes (`Ctrl+Z` / `Ctrl+Shift+Z` / `Ctrl+Y`) — text, timing, delete, duplicate, merge, replace, cleanup, sync.
- **Timecode inputs** (`h:mm:ss.mmm`) for start/end, plus **Set In / Set Out at the playhead** (`I` / `O`).
- **Loop selected cue** (`L`) while playing for QA.
- **Jump to time** — click the timecode in the transport bar.
- **Timeline power tools** — search (AR/EN), find & replace (regex with `$1` groups and `\n`), batch shift (`-250ms`/`+250ms`), two-point FPS drift sync, overlap fixer.
- **Smart import** — `.srt`, `.ass`/`.ssa`, `.vtt`, project `.json`; detects UTF-8 vs **Windows-1256** encoding automatically.
- **Drop 2+ subtitle files at once** to open them in the Compare tab.

### Arabic RTL Engine
- **✦ Fix Arabic RTL:** one-click batch fixer adds invisible **RLM (`U+200F`)** marks to Arabic lines with weak/leading punctuation, normalizes `...` → `…`, trims OCR double spaces, and leaves standalone English lines untouched.
- **RLM Marker Visualizer** — *Show RLM* in the cue editor.
- **Smart Arabic Bidi & OCR Linter** — scans all cues for missing RLM, Persian `ی/ک`, OCR junk (`|`, `~`), fast CPS, overlaps; filter by severity; apply selected cleanup rules (including optional *tashkeel* stripping and 2-line width balancing).

### Styling & Preview
- **Drag & Drop Anywhere:** subtitles, video, `.ttf`/`.otf`/`.woff2` fonts, or project `.json`.
- **A/B Split Compare** — capture a style with *Set A*, toggle *A/B*, drag the gold divider.
- **Style Lab** — 4 independent slots over the same frame; promote any slot to the main editor.
- **Font Comparison** — Windows-standard + free Arabic fonts, Local Font Access API detection (`window.queryLocalFonts()`), preview uploaded font files.
- **Live Contrast Meter** — WCAG contrast against the scene / outline / box.
- **Cinema Crop Masks & Exposure Slider** — `2.39:1` / `1.85:1` masks, backdrop brightness `40%–160%`.
- **Reading Speed Checks** — live CPS and line-length badges in the editor, list and stats bar (with a per-cue CPS sparkline).
- **Project Statistics** — characters, words, reading-speed and duration histograms, overlaps, outliers.

### Export
- **4K UHD (`3840×2160`) PlayRes Export** — choose `1920×1080` or `3840×2160` when exporting `.ASS` (UTF-8 with BOM, centiseconds, `&HAABBGGRR` colors, Arabic encoding `178`, live re-parse self-check).
- **Formats** — `.ASS`, `.SRT`, `.VTT`, style `.JSON`, full project `.JSON`.
- **Target player profiles** — MPC-BE, VLC, PotPlayer, mpv, Jellyfin, with optional separate `ArabicNarration` / `ArabicName` styles.
- **Font embedding** — upload a `.ttf`/`.otf` and uuencode it into the `[Fonts]` section.

### Compare (up to 6 files)
- Load multiple `.srt` / `.ass` / `.vtt` files side by side with automatic Arabic/English role detection, **Cleanliness Quality Score (0–100)** cards highlighting the winning Arabic release, timestamp-aligned **Match / Diff / Missing / OCR Issue** filtering, one-click **Pick → Editor**, **Load Winner as Main**, **Try Demo**, and Markdown **Copy Report**.

### Persistence
- Projects automatically persist in **IndexedDB** (with seamless fallback to `localStorage`). The save indicator in the top bar shows the state.

## Keyboard Shortcuts

| Key | Action |
|---|---|
| `Space` | Play / Pause |
| `←` / `→` | Seek `-2s` / `+2s` |
| `Shift + ←/→` | Nudge selected cue `±50ms` |
| `↑` / `↓` (or `J` / `K`) | Next / previous cue |
| `I` / `O` | Set cue start / end at the playhead |
| `L` | Loop selected cue |
| `Home` / `End` | Jump to first / last cue |
| `C` | Toggle cinema view |
| `F` | Fullscreen preview |
| `Delete` / `Ctrl+D` | Delete / duplicate selected cue |
| `/` | Search cues |
| `[` / `]` | Toggle left / right panel |
| `Ctrl+K` | Command palette (arrow keys + Enter) |
| `Ctrl+S` | Export |
| `Ctrl+H` | Find & replace |
| `Ctrl+Z` / `Ctrl+Shift+Z` / `Ctrl+Y` | Undo / redo |
| `?` | Shortcut guide |
| `Esc` | Close modal / exit fullscreen / cinema |

## Loading Exported `.ASS` in MPC-BE

1. Export your `.ass` file (saved with **UTF-8 BOM**).
2. Place it beside your video with the same base name (`movie.mp4` → `movie.ass`).
3. Open in **MPC-BE** (or load via **File → Subtitle → Load Subtitle…**).
4. Make sure the chosen font is installed locally on the playback machine so the player doesn't substitute a fallback font.

## Advanced Notes

- **Offline `libass-WASM` (`vendor/` folder):** place `jassub.umd.js`, `jassub-worker.js`, and `jassub-worker.wasm` inside a `vendor/` folder next to `index.html`. The app detects and loads them locally before falling back to CDN or CSS preview. Click the *approximate preview* badge to retry.
- **Dual-Language EN Reference Track:** click **EN Ref** in the timeline bar to load an English `.srt` / `.vtt` alongside your Arabic subtitles for side-by-side verification.
- **Audio Waveform Strip (Web Audio API):** uploading a local video decodes and draws its audio waveform behind the mini-timeline (skips files >150 MB).
- **Browser support:** built for current Chromium, Firefox and Safari (uses container queries, `aspect-ratio` and IndexedDB).
