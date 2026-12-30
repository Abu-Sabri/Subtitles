# Arabic Subtitle Studio — Mastering & ASS Export Suite

A zero-build, dark-themed Arabic subtitle mastering studio designed for **MPC-BE**, **MPC-HC**, **VLC**, **PotPlayer**, and **mpv**.
Live demo: **https://abu-sabri.github.io/Subtitles/**
Formats: `.SRT` · `.ASS` / `.SSA` · `.VTT` · project / style `.JSON`

## Quick Start

- **Install as an app** (GitHub Pages, HTTPS): use the browser's *Install* / *Add to home screen* — `manifest.webmanifest` + `sw.js` give it a standalone window and offline start (the app shell is network-first, so updates arrive instantly; stills and fonts are cached).
- **Double-click `index.html`** to open immediately with the letterbox-safe CSS preview.
- **Recommended (enables libass-WASM preview):**
  ```bash
  cd Subtitles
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
- **Panel headers & rails** — every sidebar has a titled header; its collapse button hides the panel and leaves a slim labelled rail (Library / Style) that brings it back — the top bar stays clean. `[` / `]` do the same from the keyboard.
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
- **✦ Fix Arabic RTL** — a real bidirectional algorithm (the Unicode Bidirectional Algorithm, including the bracket rule) runs on every line and adds an invisible **RLM (`U+200F`)** *only where it is needed*: at an edge of an Arabic line that starts or ends with neutral punctuation (`"…"`, `- مرحبا`, `…`), for the players that read every line left-to-right (MPC-BE / VSFilter and libass with `.ass`). Lines that already read correctly get no mark, leading **and** trailing punctuation get one each, and a line with brackets at an edge is left alone because a mark would pull the bracket into the Arabic run. Every planned mark is verified by re-running the algorithm before it is written. The fix also normalizes `...` → `…`, tidies spaces, leaves standalone English lines untouched and can be undone from its toast.
- **Direction marks** (`RLM` visualizer & style option) — see and toggle the marks in the cue editor; *Direction marks* in the Style panel controls whether exports carry them.
- **Remove direction marks / Strip & Clean** — *Strip* in the timeline tools opens a reviewed cleanup: tick what to remove (direction marks, zero-width characters, tashkeel, ASS / HTML tags, entities, symbols, speaker labels, bracketed captions, credits & ads, Arabic punctuation, double spaces, 3+ lines), see every changed cue before applying, and undo the whole pass afterwards. **Remove direction marks only** is the one-click inverse of Fix Arabic RTL.
- **Smart Arabic Bidi & OCR Linter** — scans all cues for edge punctuation that needs a direction mark, brackets at an edge, manual marks inside lines, Latin text inside Arabic, Persian `ی/ک`, OCR junk (`|`, `~`), `...`, fast CPS, overlaps and broken timings; filter by severity. **Click a finding to jump straight to it**: the cue opens in the editor with the offending characters selected (Open), or press **Fix** for the automatic repair (RLM insertion, ellipsis, Persian letters, junk removal, time swap, overlap trim, CPS extension). **Fix all text issues** cleans every finding in one step, and a per-cue **issue bar** under the editor lists the problems in the selected cue with previous / next navigation.
- **Cleanup rules** — apply selected rules to every cue (RLM, ellipsis, Persian letters, optional *tashkeel* stripping and 2-line width balancing).

### Styling & Preview
- **Drag & Drop Anywhere:** subtitles, video, `.ttf`/`.otf`/`.woff2` fonts, or project `.json`.
- **A/B Split Compare** — capture a style with *Set A*, toggle *A/B*, drag the gold divider.
- **Style Lab** — 4 independent slots over the same frame; promote any slot to the main editor.
- **Font Comparison** — Windows-standard + free Arabic fonts, Local Font Access API detection (`window.queryLocalFonts()`), preview uploaded font files.
- **Live Contrast Meter** — WCAG contrast against the scene / outline / box.
- **Custom image backdrop** — Scenes › **Image** (or drop any JPG / PNG / WebP on the page) turns any frame grab or photo into a backdrop; its lower-third average colour is measured so the **Live Contrast Meter** stays accurate. Captured video frames are measured the same way. The custom backdrop is saved with the project and removable from its card.
- **Safe-area guides** — *Guides* overlays the EBU R95 action-safe (3.5%) and title-safe (5%) boxes with a centre crosshair.
- **Cinematic scene stills** — nine photographic backdrops (neon rain, desert highway, cinema hall, orbit, white dunes, misty forest, souk, living-room dialogue, stadium) with a thumbnail grid; the Library shows them as a 3-column grid when widened.
- **Frame ratio** — `Frame:` select in the transport letterboxes subtitles into `16:9`, `1.85:1`, `2:1`, `2.2:1`, `2.35:1`, `2.39:1` or `4:3` and masks everything outside the frame (Scope / Flat / 4:3 checks). *Auto* follows the video.
- **Exposure Slider** — backdrop brightness `40%–160%`.
- **Reading Speed Checks** — live CPS and line-length badges in the editor, list and stats bar (with a per-cue CPS sparkline).
- **Project Statistics** — characters, words, reading-speed and duration histograms, overlaps, outliers.

### Export
- **4K UHD (`3840×2160`) PlayRes Export** — choose `1920×1080` or `3840×2160` when exporting `.ASS` (UTF-8 with BOM, centiseconds, `&HAABBGGRR` colors, Arabic encoding `178`, live re-parse self-check).
- **Formats** — `.ASS`, `.SRT` (optional UTF-8 BOM for TVs and Windows players), `.VTT`, style `.JSON`, full project `.JSON`.
- **Font substitution warning** — the export dialog warns when the chosen font is not a standard Windows font and is not embedded, so MPC-BE / VLC do not silently substitute another font.
- **Target player profiles** — MPC-BE, VLC, PotPlayer, mpv, Jellyfin, with optional separate `ArabicNarration` / `ArabicName` styles.
- **Font embedding** — upload a `.ttf`/`.otf` and uuencode it into the `[Fonts]` section.

### Video preview & media info
- **Drop any video** to time subtitles against it; the audio drives the sync and the waveform strip is drawn behind the mini-timeline (files >150 MB skip the waveform).
- **Header sniffing (no decoding)** — MKV / WebM (EBML) and MP4 / MOV (ISO-BMFF, including `moov` at the end) headers are read directly: container, duration, muxing / writing app, every video and audio track with codec, profile & level (HEVC Main 10 L5.1 …), bit depth, HDR format (HDR10 / HLG / Dolby Vision), colour primaries / transfer / matrix, dimensions, fps, channels and sample rate.
- **Undecodable video explained** — a 10-bit HEVC HDR10 MKV plays sound with a black picture in most browsers because only MP4 `hvc1` is decoded, and only with a hardware decoder. The Studio detects this (codec knowledge + a real first-frame probe), keeps the audio in sync, previews subtitles over the scene or a **frame image**, and explains why in **Media Info & Fixes** — with copyable FFmpeg commands (frame still, 10-minute H.264 slice, lossless MP4 remux when HEVC is available).
- **Frame backdrop** — capture the current frame (used automatically as the Style Lab backdrop for decodable videos) or load a JPG / PNG / WebP still for videos the browser cannot decode.

### Compare & Merge (up to 6 files)
- Load multiple `.srt` / `.ass` / `.vtt` releases aligned by timestamp with automatic Arabic/English role detection and **Cleanliness Quality Score (0–100)** rings highlighting the best Arabic release.
- **Merge workflow** — pick a **Base** file, **Take** the better line from any release into it (`Alt+1…6`), **Fill missing** lines from a release, **edit any cell in place** (click the text; `Enter` saves, `Shift+Enter` for a new line, `Esc` cancels), then **Load base → Studio**. Every take, fill and edit is undoable with **Revert takes & edits**.
- **Word-level diffs** — differing words are highlighted (insertions / deletions) against the base line; filters for Differences / Missing / OCR-Bidi issues and a search box narrow the rows.
- **Keyboard** — `↑/↓` rows, `←/→` cells, `Enter` / `E` edit, `Alt+1…6` take. **Try Demo** loads an EN reference plus two Arabic releases; **Copy Report** exports a Markdown summary.

### Persistence
- Projects automatically persist in **IndexedDB** (with seamless fallback to `localStorage`). The save indicator in the top bar shows the state.

## Keyboard Shortcuts

Every shortcut can be changed: open the guide with `?`, click a key and press the new combination (a key that another action already uses moves to the new action; *Reset all* restores the defaults). Tooltips follow your bindings.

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
| `Ctrl+Enter` | Split the cue into two balanced lines |
| `Ctrl+F` | Search cues (also while typing in the editor) |
| `/` | Search cues |
| `[` / `]` | Hide / show Library / Style panel |
| Compare tab: `↑`/`↓` · `←`/`→` | Move between rows · file cells |
| Compare tab: `Enter` / `E` · `Alt+1…6` | Edit the focused cell · take the line into the base |
| `Ctrl+K` | Command palette (arrow keys + Enter) |
| `Ctrl+S` | Export |
| `Ctrl+H` | Find & replace |
| `Ctrl+Z` / `Ctrl+Shift+Z` / `Ctrl+Y` | Undo / redo — every text edit, the RLM / punctuation buttons, split, dash, presets and bulk actions are one step each |
| `?` | Shortcut guide |
| `Esc` | Close modal / exit fullscreen / cinema |

## Loading Exported `.ASS` in MPC-BE

1. Export your `.ass` file (saved with **UTF-8 BOM**).
2. Place it beside your video with the same base name (`movie.mp4` → `movie.ass`).
3. Open in **MPC-BE** (or load via **File → Subtitle → Load Subtitle…**).
4. Make sure the chosen font is installed locally on the playback machine so the player doesn't substitute a fallback font.

## Advanced Notes

- **Bundled offline `libass-WASM`:** JASSUB 1.7.17, its worker/WASM modules, default font, and the Arabic preview fonts are included locally. Over HTTP(S), the real renderer is used when the active font is embedded (the default Noto Sans Arabic or an uploaded font). Every other preset automatically uses the browser CSS preview—the same path as `file://`—so missing Arabic glyphs are never replaced with boxes. The renderer adapters keep playback, pause, resizing, RTL shaping, and exports synchronized. A preview-only optical scale matches JASSUB's direct-canvas typography to the CSS preview; **exports always use the unscaled master style**.
- **Local UI and preset fonts:** Inter, Noto Sans Arabic, and every built-in preset face (Amiri, Cairo, Changa, IBM Plex Sans Arabic, and Tajawal) are self-hosted in `assets/fonts/` and included in the offline app shell. Their SIL Open Font License files are included beside the font assets. The remaining comparison-catalog faces are available through Google Fonts when online; uploaded local fonts work offline.
- **Dual-Language EN Reference Track:** click **EN Ref** in the timeline bar to load an English `.srt` / `.vtt` alongside your Arabic subtitles for side-by-side verification.
- **Audio Waveform Strip (Web Audio API):** uploading a local video decodes and draws its audio waveform behind the mini-timeline (skips files >150 MB).
- **Undecodable video tracks:** when a video cannot be decoded (e.g. 10-bit HEVC HDR10 in MKV) the preview switches to *audio-only sync* — the sound keeps time, subtitles are letterboxed to the video's real aspect ratio (from the container header) over the scene or a frame image, and the Media Info dialog lists the tracks with FFmpeg fixes.
- **Scenes:** the nine backdrops are 16:9 JPEG stills in `scenes/` (thumbnails in `scenes/thumbs/`); `avgBgHex` per scene feeds the contrast meter.
- **Browser support:** built for current Chromium, Firefox and Safari (uses container queries, `aspect-ratio` and IndexedDB).
