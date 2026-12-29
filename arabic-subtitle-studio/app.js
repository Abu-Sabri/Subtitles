/* ==========================================================================
   Arabic Subtitle Studio — Pro Mastering & ASS Export Engine
   Zero build step · Single source of truth: generateASS() drives preview & export
   ========================================================================== */
(() => {
  "use strict";

  const STORAGE_KEY = "arabic_subtitle_studio_v2";
  const PLAY_RES_X = 1920;
  const PLAY_RES_Y = 1080;
  const PAGE_SIZE = 100;
  const PAGINATE_THRESHOLD = 200;
  const RLM = "\u200F";
  const LS = {
    prefs: "ass_studio_prefs_v3",
    panes: "ass_studio_pane_widths"
  };
  const DEFAULT_SPLIT = { editor: 0.58, fonts: 0.72, lab: 1, compare: 1 };
  const DEFAULT_SIDEBARS = {
    editor: { left: true, right: true },
    fonts: { left: false, right: true },
    lab: { left: true, right: true },
    compare: { left: false, right: false }
  };
  const DEFAULT_COLLAPSED = { editor: false, fonts: false, lab: true, compare: true };
  const MAX_HISTORY = 50;

  // ------------------------------------------------------------------------
  // 1. Curated Fonts Catalog (Windows Preinstalled + Free Arabic Fonts)
  // ------------------------------------------------------------------------
  // ------------------------------------------------------------------------
  // 1. Curated Fonts Catalog (Windows Preinstalled + Free Arabic Fonts)
  // ------------------------------------------------------------------------
  const CURATED_FONTS = [
    { name: "Arial", source: "windows", note: "Preinstalled on Windows", url: null },
    { name: "Tahoma", source: "windows", note: "Preinstalled on Windows", url: null },
    { name: "Segoe UI", source: "windows", note: "Preinstalled on Windows", url: null },
    { name: "Traditional Arabic", source: "windows", note: "Preinstalled on Windows", url: null },
    { name: "Simplified Arabic", source: "windows", note: "Preinstalled on Windows", url: null },
    { name: "Arabic Typesetting", source: "windows", note: "Preinstalled on Windows", url: null },
    { name: "Sakkal Majalla", source: "windows", note: "Preinstalled on Windows", url: null },
    { name: "Noto Sans Arabic", source: "free", note: "Requires install on playback PC", url: "https://fonts.google.com/noto/specimen/Noto+Sans+Arabic" },
    { name: "Noto Naskh Arabic", source: "free", note: "Requires install on playback PC", url: "https://fonts.google.com/noto/specimen/Noto+Naskh+Arabic" },
    { name: "Amiri", source: "free", note: "Requires install on playback PC", url: "https://fonts.google.com/specimen/Amiri" },
    { name: "Cairo", source: "free", note: "Requires install on playback PC", url: "https://fonts.google.com/specimen/Cairo" },
    { name: "Tajawal", source: "free", note: "Requires install on playback PC", url: "https://fonts.google.com/specimen/Tajawal" },
    { name: "IBM Plex Sans Arabic", source: "free", note: "Requires install on playback PC", url: "https://fonts.google.com/specimen/IBM+Plex+Sans+Arabic" },
    { name: "Readex Pro", source: "free", note: "Requires install on playback PC", url: "https://fonts.google.com/specimen/Readex+Pro" },
    { name: "Changa", source: "free", note: "Requires install on playback PC", url: "https://fonts.google.com/specimen/Changa" },
    { name: "Reem Kufi", source: "free", note: "Requires install on playback PC", url: "https://fonts.google.com/specimen/Reem+Kufi" },
    { name: "Lateef", source: "free", note: "Requires install on playback PC", url: "https://fonts.google.com/specimen/Lateef" },
    { name: "Scheherazade New", source: "free", note: "Requires install on playback PC", url: "https://fonts.google.com/specimen/Scheherazade+New" },
    { name: "Aref Ruqaa", source: "free", note: "Requires install on playback PC", url: "https://fonts.google.com/specimen/Aref+Ruqaa" }
  ];

  // ------------------------------------------------------------------------
  // 2. Upgraded Demo Cinematic Scenes (with avgBgHex for Contrast Meter)
  // ------------------------------------------------------------------------
  // ------------------------------------------------------------------------
  // 2. Upgraded Demo Cinematic Scenes (with avgBgHex for Contrast Meter)
  // ------------------------------------------------------------------------
  function makeSvgScene(svgBody) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">${svgBody}</svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  const DEMO_SCENES = [
    {
      id: "noir-hdr",
      name: "Noir 4K HDR",
      mood: "Dark · 2.39:1",
      avgBgHex: "#080d18",
      sample: "هل تظن أن أحداً سيجدنا هنا؟",
      src: makeSvgScene(`
        <defs>
          <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#091224"/>
            <stop offset="62%" stop-color="#11243f"/>
            <stop offset="100%" stop-color="#04070d"/>
          </linearGradient>
          <radialGradient id="gl1" cx="72%" cy="32%" r="45%">
            <stop offset="0%" stop-color="#3f9bff" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#0a1324" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#g1)"/>
        <rect width="1920" height="1080" fill="url(#gl1)"/>
        <rect x="0" y="760" width="1920" height="320" fill="#05080e" opacity="0.9"/>
        <rect x="130" y="200" width="240" height="630" fill="#070c17"/>
        <rect x="410" y="300" width="190" height="530" fill="#0a1220"/>
        <rect x="1310" y="180" width="290" height="650" fill="#070c17"/>
        <rect x="1630" y="290" width="220" height="540" fill="#09101d"/>
        <circle cx="1390" cy="360" r="14" fill="#6ec4ff" opacity="0.85"/>
        <circle cx="1440" cy="360" r="14" fill="#6ec4ff" opacity="0.5"/>
        <g stroke="#9ad4ff" stroke-opacity="0.14" stroke-width="2">
          <line x1="200" y1="0" x2="120" y2="520"/><line x1="480" y1="60" x2="390" y2="620"/>
          <line x1="760" y1="20" x2="660" y2="580"/><line x1="1080" y1="0" x2="990" y2="600"/>
          <line x1="1420" y1="40" x2="1320" y2="700"/><line x1="1720" y1="0" x2="1620" y2="550"/>
        </g>
        <rect x="0" y="0" width="1920" height="138" fill="#000"/>
        <rect x="0" y="942" width="1920" height="138" fill="#000"/>
      `)
    },
    {
      id: "desert-dusk",
      name: "Desert Dusk",
      mood: "Amber · Wide",
      avgBgHex: "#2d1812",
      sample: "الطريق طويل، لكن الشمس لم تغب بعد…",
      src: makeSvgScene(`
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1e1a36"/>
            <stop offset="48%" stop-color="#8b4238"/>
            <stop offset="76%" stop-color="#d98743"/>
            <stop offset="100%" stop-color="#281710"/>
          </linearGradient>
          <radialGradient id="sun" cx="50%" cy="62%" r="22%">
            <stop offset="0%" stop-color="#ffe7a3" stop-opacity="0.9"/>
            <stop offset="100%" stop-color="#d98743" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#sky)"/>
        <rect width="1920" height="1080" fill="url(#sun)"/>
        <path d="M0,740 Q380,620 790,715 T1920,690 L1920,1080 L0,1080 Z" fill="#3a1e16"/>
        <path d="M0,820 Q520,730 1050,835 T1920,790 L1920,1080 L0,1080 Z" fill="#1d0f0a"/>
      `)
    },
    {
      id: "cinema-hall",
      name: "Cinema Hall",
      mood: "Warm · Velvet",
      avgBgHex: "#150a11",
      sample: "- أين نحن؟\n- في السينما.",
      src: makeSvgScene(`
        <defs>
          <radialGradient id="proj" cx="50%" cy="18%" r="72%">
            <stop offset="0%" stop-color="#ffd599" stop-opacity="0.34"/>
            <stop offset="45%" stop-color="#4e2630" stop-opacity="0.24"/>
            <stop offset="100%" stop-color="#090609"/>
          </radialGradient>
        </defs>
        <rect width="1920" height="1080" fill="#0d080c"/>
        <rect width="1920" height="1080" fill="url(#proj)"/>
        <polygon points="960,0 180,1080 1740,1080" fill="#ffdca8" opacity="0.06"/>
        <rect x="0" y="830" width="1920" height="250" fill="#140910"/>
        <g fill="#1c0d16">
          <rect x="120" y="800" width="220" height="140" rx="28"/>
          <rect x="380" y="800" width="220" height="140" rx="28"/>
          <rect x="640" y="800" width="220" height="140" rx="28"/>
          <rect x="1060" y="800" width="220" height="140" rx="28"/>
          <rect x="1320" y="800" width="220" height="140" rx="28"/>
          <rect x="1580" y="800" width="220" height="140" rx="28"/>
        </g>
      `)
    },
    {
      id: "scifi-orbit",
      name: "Deep Space",
      mood: "High Contrast",
      avgBgHex: "#03050a",
      sample: "المدار مستقر؛ نستعد للهبوط الآن.",
      src: makeSvgScene(`
        <defs>
          <radialGradient id="limb" cx="50%" cy="145%" r="85%">
            <stop offset="68%" stop-color="#04070e"/>
            <stop offset="76%" stop-color="#2c7be5" stop-opacity="0.78"/>
            <stop offset="82%" stop-color="#86c5ff" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#020307"/>
          </radialGradient>
        </defs>
        <rect width="1920" height="1080" fill="#020307"/>
        <g fill="#fff" opacity="0.75">
          <circle cx="190" cy="140" r="2"/><circle cx="420" cy="90" r="1.5"/>
          <circle cx="710" cy="210" r="2.2"/><circle cx="1010" cy="120" r="1.4"/>
          <circle cx="1310" cy="190" r="2"/><circle cx="1640" cy="110" r="1.8"/>
        </g>
        <rect width="1920" height="1080" fill="url(#limb)"/>
      `)
    },
    {
      id: "sunlit-day",
      name: "Harsh Daylight",
      mood: "Bright · Test",
      avgBgHex: "#c9c1b4",
      sample: "اختبار التباين على خلفية مضيئة!",
      src: makeSvgScene(`
        <defs>
          <linearGradient id="bright" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#efebe3"/>
            <stop offset="55%" stop-color="#d2cbc0"/>
            <stop offset="100%" stop-color="#a89f92"/>
          </linearGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#bright)"/>
        <rect x="1120" y="90" width="580" height="720" fill="#fffdf8" opacity="0.9"/>
        <rect x="0" y="830" width="1920" height="250" fill="#c2b8a8"/>
      `)
    },
    {
      id: "fog-thriller",
      name: "Misty Thriller",
      mood: "Mid-Grey · Test",
      avgBgHex: "#495461",
      sample: "لا يمكنك الهرب من الحقيقة…",
      src: makeSvgScene(`
        <defs>
          <linearGradient id="fog" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2c343e"/>
            <stop offset="50%" stop-color="#5d6a78"/>
            <stop offset="100%" stop-color="#3c4652"/>
          </linearGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#fog)"/>
        <rect x="0" y="700" width="1920" height="380" fill="#495461" opacity="0.65"/>
      `)
    }
  ];

  // ------------------------------------------------------------------------
  // 3. Default Style & 8 Built-in Presets (MPC-BE Bold Sans Default)
  // ------------------------------------------------------------------------
  const SAMPLE_CUES = [
    { label: "Short greeting (مرحبا؟)", lines: [{ text: "مرحبا؟", role: "dialogue" }] },
    {
      label: "Two-line dialogue (السينما)",
      lines: [
        { text: "- أين نحن؟", role: "dialogue" },
        { text: "- في السينما.", role: "dialogue" }
      ]
    },
    {
      label: "Mixed Arabic + English code",
      lines: [{ text: "انتقل إلى القطاع 1G فوراً!", role: "dialogue" }]
    },
    {
      label: "Standalone English line",
      lines: [{ text: "S, T, A, Y", role: "dialogue" }]
    },
    {
      label: "Narration + dialogue",
      lines: [
        { text: "كان الليل هادئاً في تلك المدينة.", role: "narration" },
        { text: "«لا تنظر إلى الخلف الآن!»", role: "dialogue" }
      ]
    },
    {
      label: "Character name + line",
      lines: [
        { text: "عمر:", role: "name" },
        { text: "الوقت ينفد؛ علينا المغادرة فوراً.", role: "dialogue" }
      ]
    }
  ];

  // ------------------------------------------------------------------------
  // 3. Default Style & 8 Built-in Presets (MPC-BE Bold Sans Default)
  // ------------------------------------------------------------------------
  function createDefaultStyle() {
    return {
      fontName: "Noto Sans Arabic",
      fontSize: 68,
      bold: true,
      italic: false,
      weight: 700,
      primaryColor: "#ffffff",
      primaryAlpha: 0, // ASS: 0 = opaque, 255 = transparent
      outlineEnabled: true,
      outlineColor: "#000000",
      outlineAlpha: 0,
      outlineWidth: 2.5,
      shadowEnabled: true,
      shadowColor: "#000000",
      shadowAlpha: 90,
      shadowDepth: 2.5,
      shadowBlur: 2,
      borderStyle: 1, // 1 = outline + shadow, 3 = opaque box
      backColor: "#000000",
      backAlpha: 90,
      alignment: 2, // Bottom Center
      marginL: 60,
      marginR: 60,
      marginV: 64,
      spacing: 0,
      lineSpacing: 1.25,
      rtl: true,
      narrationMode: "italic",
      nameMode: "cyan",
      playResX: PLAY_RES_X,
      playResY: PLAY_RES_Y,
      scaledBorderAndShadow: true,
      wrapStyle: 0
    };
  }

  function cloneStyle(s) {
    return JSON.parse(JSON.stringify(s));
  }

  const BUILTIN_PRESETS = [
    {
      id: "builtin-mpc-modern",
      name: "MPC Bold White",
      builtin: true,
      style: { ...createDefaultStyle(), fontName: "Noto Sans Arabic", fontSize: 68, weight: 700, bold: true, outlineWidth: 2.5, shadowDepth: 2.5 }
    },
    {
      id: "builtin-classic-cinema",
      name: "Classic Cinema",
      builtin: true,
      style: { ...createDefaultStyle(), fontName: "Tahoma", fontSize: 62, weight: 400, bold: false, outlineWidth: 2.0, shadowDepth: 2.0, primaryColor: "#f5f1e6" }
    },
    {
      id: "builtin-minimal-white",
      name: "Minimal Soft Shadow",
      builtin: true,
      style: { ...createDefaultStyle(), fontName: "Cairo", fontSize: 64, weight: 600, bold: false, outlineEnabled: false, outlineWidth: 0, shadowEnabled: true, shadowDepth: 3.0, shadowAlpha: 60, shadowBlur: 4 }
    },
    {
      id: "builtin-bold-cinematic",
      name: "Bold Cinematic",
      builtin: true,
      style: { ...createDefaultStyle(), fontName: "Tajawal", fontSize: 78, weight: 800, bold: true, outlineWidth: 4.0, shadowDepth: 3.5, marginV: 72 }
    },
    {
      id: "builtin-yellow-classic",
      name: "Yellow Classic",
      builtin: true,
      style: { ...createDefaultStyle(), fontName: "Arial", fontSize: 66, weight: 700, bold: true, primaryColor: "#ffdf4a", outlineWidth: 3.0, shadowDepth: 2.0 }
    },
    {
      id: "builtin-elegant-gold",
      name: "Elegant Gold",
      builtin: true,
      style: { ...createDefaultStyle(), fontName: "Amiri", fontSize: 76, weight: 700, bold: true, primaryColor: "#f4d18b", outlineColor: "#1a1206", outlineWidth: 2.5, shadowDepth: 3.0 }
    },
    {
      id: "builtin-high-contrast",
      name: "High Contrast Box",
      builtin: true,
      style: { ...createDefaultStyle(), fontName: "IBM Plex Sans Arabic", fontSize: 64, weight: 700, bold: true, borderStyle: 3, outlineEnabled: true, outlineWidth: 6, backColor: "#000000", backAlpha: 55, shadowEnabled: false, shadowDepth: 0 }
    },
    {
      id: "builtin-tiktok",
      name: "Short-Form Punch",
      builtin: true,
      style: { ...createDefaultStyle(), fontName: "Changa", fontSize: 82, weight: 700, bold: true, primaryColor: "#ffffff", outlineColor: "#000000", outlineWidth: 6.0, shadowDepth: 3.0, alignment: 2, marginV: 190 }
    }
  ];

  function createDefaultCues() {
    return [
      { id: uid(), startMs: 0, endMs: 4200, lines: [{ text: "مرحباً! هل تسمعني بوضوح؟", role: "dialogue" }] },
      {
        id: uid(),
        startMs: 4400,
        endMs: 8800,
        lines: [
          { text: "- أين نحن؟", role: "dialogue" },
          { text: "- في السينما.", role: "dialogue" }
        ]
      },
      { id: uid(), startMs: 9200, endMs: 14500, lines: [{ text: "الوقت ينفد... علينا المغادرة قبل غروب الشمس.", role: "narration" }] },
      {
        id: uid(),
        startMs: 15000,
        endMs: 20500,
        lines: [
          { text: "عمر:", role: "name" },
          { text: "انتقل إلى القطاع 1G قبل انتهاء الفيلم!", role: "dialogue" }
        ]
      }
    ];
  }

  function uid() {
    return Math.random().toString(36).slice(2, 10);
  }

  // ------------------------------------------------------------------------
  // 4. Arabic RTL Fixer & Mastering Engine
  // ------------------------------------------------------------------------
  function hasArabic(text) {
    return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);
  }

  function isStandaloneEnglish(text) {
    const t = String(text || "").replace(/\u200F|\u200E/g, "").trim();
    if (!t) return false;
    return !hasArabic(t) && /[A-Za-z0-9]/.test(t);
  }

  function fixArabicLine(lineText) {
    let text = String(lineText || "");
    let addedRlm = 0;
    let normalizedEllipsis = 0;
    let preservedEnglish = false;

    if (isStandaloneEnglish(text)) {
      preservedEnglish = true;
      return { text: text.trim().replace(/\s{2,}/g, " "), addedRlm, normalizedEllipsis, preservedEnglish };
    }

    // Clean OCR doubled spaces
    text = text.replace(/[^\S\r\n]{2,}/g, " ").trim();

    // Normalize "..." to proper ellipsis "…"
    if (text.includes("...")) {
      text = text.replace(/\.{3,}/g, "…");
      normalizedEllipsis++;
    }

    // Add RLM (U+200F) at start of Arabic lines with punctuation or dash so players don't flip them
    if (hasArabic(text) && !text.startsWith(RLM)) {
      text = RLM + text;
      addedRlm++;
    }

    // Add trailing RLM if Arabic line ends with weak punctuation
    if (hasArabic(text) && /[.!؟،؛…)\]"»]$/.test(text) && !text.endsWith(RLM)) {
      text = text + RLM;
      addedRlm++;
    }

    return { text, addedRlm, normalizedEllipsis, preservedEnglish };
  }

  function fixAllCuesArabicRtl() {
    let totalRlm = 0, totalEllipsis = 0, totalEnglish = 0, linesTouched = 0;
    pushCueHistory("Fix Arabic RTL");
    state.cues.forEach((cue) => {
      (cue.lines || []).forEach((ln) => {
        const res = fixArabicLine(ln.text);
        if (res.text !== ln.text) linesTouched++;
        ln.text = res.text;
        totalRlm += res.addedRlm; totalEllipsis += res.normalizedEllipsis;
        if (res.preservedEnglish) totalEnglish++;
      });
    });
    refreshCues();
    if (!linesTouched) popLastHistory();
    showToast(linesTouched
      ? `Fixed ${linesTouched} line(s): +${totalRlm} RLM, ${totalEllipsis} ellipsis, ${totalEnglish} EN kept`
      : "All Arabic lines are already clean", linesTouched ? "ok" : "info");
  }

  function computeCueStats(cue) {
    const raw = (cue.lines || []).map((l) => (l.text || "").replace(/\u200F|\u200E/g, "")).join("\n");
    const chars = raw.replace(/\n/g, "").length;
    const maxLine = Math.max(0, ...(cue.lines || []).map((l) => (l.text || "").replace(/\u200F|\u200E/g, "").length));
    const durSec = Math.max(0.1, ((cue.endMs || 0) - (cue.startMs || 0)) / 1000);
    const cps = Math.round(chars / durSec);
    return { chars, maxLine, cps, durSec };
  }

  // ------------------------------------------------------------------------
  // 5. ASS Color / Time / Generator / Re-Parser (One Source of Truth)
  // ------------------------------------------------------------------------
  function clampByte(n) {
    return Math.max(0, Math.min(255, Math.round(n)));
  }

  function toHex2(n) {
    return clampByte(n).toString(16).toUpperCase().padStart(2, "0");
  }

  function hexToAssColor(hex, alpha = 0) {
    const clean = (hex || "#FFFFFF").replace("#", "").padEnd(6, "F");
    const r = parseInt(clean.slice(0, 2), 16) || 0;
    const g = parseInt(clean.slice(2, 4), 16) || 0;
    const b = parseInt(clean.slice(4, 6), 16) || 0;
    return `&H${toHex2(alpha)}${toHex2(b)}${toHex2(g)}${toHex2(r)}`;
  }

  function assColorToHexAndAlpha(str) {
    const m = String(str || "").trim().match(/^&H([0-9A-Fa-f]{2})?([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})&?$/);
    if (!m) return { hex: "#ffffff", alpha: 0 };
    return {
      hex: `#${toHex2(parseInt(m[4], 16))}${toHex2(parseInt(m[3], 16))}${toHex2(parseInt(m[2], 16))}`.toLowerCase(),
      alpha: m[1] ? parseInt(m[1], 16) : 0
    };
  }

  function msToAssTime(ms) {
    const safe = Math.max(0, Math.floor(ms || 0));
    const csTotal = Math.floor(safe / 10);
    const cs = csTotal % 100;
    const sTotal = Math.floor(csTotal / 100);
    const s = sTotal % 60;
    const mTotal = Math.floor(sTotal / 60);
    const m = mTotal % 60;
    const h = Math.floor(mTotal / 60);
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
  }

  function assTimeToMs(str) {
    const m = String(str || "").trim().match(/^(\d+):(\d{2}):(\d{2})\.(\d{2})$/);
    if (!m) return 0;
    return (+m[1] * 3600 + +m[2] * 60 + +m[3]) * 1000 + +m[4] * 10;
  }

  function msToSrtTime(ms, sep = ",") {
    const safe = Math.max(0, Math.floor(ms || 0));
    const milli = safe % 1000;
    const sTotal = Math.floor(safe / 1000);
    const s = sTotal % 60;
    const mTotal = Math.floor(sTotal / 60);
    const m = mTotal % 60;
    const h = Math.floor(mTotal / 60);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}${sep}${String(milli).padStart(3, "0")}`;
  }

  function formatShortTime(ms) {
    const safe = Math.max(0, Math.floor(ms || 0));
    const sTotal = Math.floor(safe / 1000);
    const cs = Math.floor((safe % 1000) / 10);
    return `${Math.floor(sTotal / 60)}:${String(sTotal % 60).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
  }

  function escapeAssText(text) {
    return String(text || "")
      .replace(/\\/g, "\\\\")
      .replace(/\{/g, "\\{")
      .replace(/\}/g, "\\}")
      .replace(/\u00A0/g, "\\h");
  }

  function applyRtlMarkerForExport(lineText, rtlEnabled) {
    if (!rtlEnabled || !lineText || !hasArabic(lineText) || isStandaloneEnglish(lineText)) return lineText;
    return lineText.startsWith(RLM) ? lineText : `${RLM}${lineText}`;
  }

  function getRoleOverrideTags(role, style) {
    if (role === "narration") {
      if (style.narrationMode === "italic") return "{\\i1}";
      if (style.narrationMode === "gold") return `{\\i1\\c${hexToAssColor("#f4d18b", 0)}}`;
    }
    if (role === "name") {
      if (style.nameMode === "cyan") return `{\\b1\\c${hexToAssColor("#7de2ff", 0)}}`;
      if (style.nameMode === "yellow") return `{\\b1\\c${hexToAssColor("#ffdf4a", 0)}}`;
    }
    return "";
  }

  function getRoleResetTags(role, style) {
    const baseBold = style.weight >= 700 || style.bold ? 1 : 0;
    const baseItalic = style.italic ? 1 : 0;
    if (role === "narration" && style.narrationMode !== "none") {
      return `{\\i${baseItalic}\\c${hexToAssColor(style.primaryColor, style.primaryAlpha)}}`;
    }
    if (role === "name" && style.nameMode !== "none") {
      return `{\\b${baseBold}\\c${hexToAssColor(style.primaryColor, style.primaryAlpha)}}`;
    }
    return "";
  }

  function generateASS(cues, style, options = {}) {
    const scaleFactor = options.targetRes === "4k" ? 2 : 1;
    const playResX = (style.playResX || PLAY_RES_X) * scaleFactor;
    const playResY = (style.playResY || PLAY_RES_Y) * scaleFactor;
    const styleName = options.styleName || "ArabicDefault";
    const isBold = style.weight >= 700 || style.bold ? -1 : 0;
    const isItalic = style.italic ? -1 : 0;
    const outlineVal = (style.borderStyle === 3 ? style.outlineWidth : (style.outlineEnabled ? style.outlineWidth : 0)) * scaleFactor;
    const shadowVal = (style.borderStyle === 3 ? 0 : (style.shadowEnabled ? style.shadowDepth : 0)) * scaleFactor;

    const primaryColour = hexToAssColor(style.primaryColor, style.primaryAlpha);
    const secondaryColour = hexToAssColor("#ffff00", 0);
    const outlineColour = hexToAssColor(style.outlineColor, style.outlineAlpha);
    const backColour = style.borderStyle === 3
      ? hexToAssColor(style.backColor, style.backAlpha)
      : hexToAssColor(style.shadowColor, style.shadowAlpha);

    const lines = [
      "[Script Info]",
      "; Generated by Arabic Subtitle Studio",
      `Title: ${options.title || "Arabic Subtitle Studio Export"}`,
      "ScriptType: v4.00+",
      `PlayResX: ${playResX}`,
      `PlayResY: ${playResY}`,
      `ScaledBorderAndShadow: ${style.scaledBorderAndShadow !== false ? "yes" : "no"}`,
      `WrapStyle: ${style.wrapStyle ?? 0}`,
      "Collisions: Normal",
      "",
      "[V4+ Styles]",
      "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
      `Style: ${styleName},${style.fontName},${Math.round(style.fontSize * scaleFactor)},${primaryColour},${secondaryColour},${outlineColour},${backColour},${isBold},${isItalic},0,0,100,100,${(style.spacing || 0) * scaleFactor},0,${style.borderStyle || 1},${outlineVal},${shadowVal},${style.alignment || 2},${Math.round((style.marginL || 0) * scaleFactor)},${Math.round((style.marginR || 0) * scaleFactor)},${Math.round((style.marginV || 0) * scaleFactor)},178`,
      ...(options.separateRoleStyles ? [
        `Style: ArabicNarration,${style.fontName},${Math.round(style.fontSize * scaleFactor)},${style.narrationMode === "gold" ? hexToAssColor("#f4d18b", style.primaryAlpha) : primaryColour},${secondaryColour},${outlineColour},${backColour},${isBold},-1,0,0,100,100,${(style.spacing || 0) * scaleFactor},0,${style.borderStyle || 1},${outlineVal},${shadowVal},${style.alignment || 2},${Math.round((style.marginL || 0) * scaleFactor)},${Math.round((style.marginR || 0) * scaleFactor)},${Math.round((style.marginV || 0) * scaleFactor)},178`,
        `Style: ArabicName,${style.fontName},${Math.round(style.fontSize * scaleFactor)},${style.nameMode === "yellow" ? hexToAssColor("#ffdf4a", style.primaryAlpha) : hexToAssColor("#7de2ff", style.primaryAlpha)},${secondaryColour},${outlineColour},${backColour},-1,${isItalic},0,0,100,100,${(style.spacing || 0) * scaleFactor},0,${style.borderStyle || 1},${outlineVal},${shadowVal},${style.alignment || 2},${Math.round((style.marginL || 0) * scaleFactor)},${Math.round((style.marginR || 0) * scaleFactor)},${Math.round((style.marginV || 0) * scaleFactor)},178`
      ] : []),
      "",
      "[Events]",
      "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"
    ];

    for (const cue of cues) {
      const start = msToAssTime(cue.startMs);
      const end = msToAssTime(cue.endMs);
      const formattedLines = (cue.lines || []).map((ln) => {
        const raw = applyRtlMarkerForExport(ln.text || "", style.rtl !== false);
        const esc = escapeAssText(raw);
        const openTag = getRoleOverrideTags(ln.role, style);
        const closeTag = openTag ? getRoleResetTags(ln.role, style) : "";
        return `${openTag}${esc}${closeTag}`;
      });
      const allRoles = (cue.lines || []).map((l) => l.role || "dialogue");
      const uniformRole = allRoles.length && allRoles.every((r) => r === allRoles[0]) ? allRoles[0] : "dialogue";
      const cueStyle = options.separateRoleStyles && uniformRole === "narration" ? "ArabicNarration"
        : options.separateRoleStyles && uniformRole === "name" ? "ArabicName" : styleName;
      lines.push(`Dialogue: 0,${start},${end},${cueStyle},,0,0,0,,${formattedLines.join("\\N")}`);
    }

    if (options.embedFont && options.embedFont.bytes) {
      lines.push("", "[Fonts]", `fontname: ${options.embedFont.fileName || "custom.ttf"}`);
      const encoded = uuencodeAssBytes(options.embedFont.bytes);
      for (let i = 0; i < encoded.length; i += 80) {
        lines.push(encoded.slice(i, i + 80));
      }
    }
    return lines.join("\r\n");
  }

  // Standard SSA/ASS uuencoding (3 bytes -> 4 ASCII chars offset +33)
  function uuencodeAssBytes(bytes) {
    let out = "";
    const len = bytes.length;
    for (let i = 0; i < len; i += 3) {
      const b0 = bytes[i];
      const b1 = i + 1 < len ? bytes[i + 1] : 0;
      const b2 = i + 2 < len ? bytes[i + 2] : 0;
      const n = (b0 << 16) | (b1 << 8) | b2;
      out += String.fromCharCode(((n >> 18) & 63) + 33);
      out += String.fromCharCode(((n >> 12) & 63) + 33);
      if (i + 1 < len) out += String.fromCharCode(((n >> 6) & 63) + 33);
      if (i + 2 < len) out += String.fromCharCode((n & 63) + 33);
    }
    return out;
  }

  function parseASS(assText) {
    const clean = String(assText || "").replace(/^\uFEFF/, "");
    const rows = clean.split(/\r?\n/);
    let section = "";
    const scriptInfo = {};
    let styleFormat = [];
    const styles = [];
    let eventFormat = [];
    const events = [];

    for (const rawLine of rows) {
      const line = rawLine.trim();
      if (!line || line.startsWith(";")) continue;
      const secMatch = line.match(/^\[(.+)\]$/);
      if (secMatch) {
        section = secMatch[1].trim().toLowerCase();
        continue;
      }
      if (section === "script info") {
        const idx = line.indexOf(":");
        if (idx > 0) scriptInfo[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
      } else if (section === "v4+ styles") {
        if (line.startsWith("Format:")) styleFormat = line.slice(7).split(",").map((s) => s.trim());
        else if (line.startsWith("Style:")) {
          const vals = line.slice(6).split(",").map((s) => s.trim());
          const obj = {};
          styleFormat.forEach((k, i) => { obj[k] = vals[i] ?? ""; });
          styles.push(obj);
        }
      } else if (section === "events") {
        if (line.startsWith("Format:")) eventFormat = line.slice(7).split(",").map((s) => s.trim());
        else if (line.startsWith("Dialogue:")) {
          const rest = line.slice(9).trimStart();
          const maxSplits = Math.max(0, eventFormat.length - 1);
          const vals = [];
          let pos = 0;
          for (let i = 0; i < maxSplits; i++) {
            const comma = rest.indexOf(",", pos);
            if (comma === -1) break;
            vals.push(rest.slice(pos, comma).trim());
            pos = comma + 1;
          }
          vals.push(rest.slice(pos));
          const obj = {};
          eventFormat.forEach((k, i) => { obj[k] = vals[i] ?? ""; });
          events.push(obj);
        }
      }
    }
    return { scriptInfo, styles, events };
  }

  function generateSRT(cues) {
    return cues
      .map((cue, idx) => {
        const text = (cue.lines || []).map((l) => l.text || "").join("\n");
        return `${idx + 1}\r\n${msToSrtTime(cue.startMs, ",")} --> ${msToSrtTime(cue.endMs, ",")}\r\n${text}`;
      })
      .join("\r\n\r\n");
  }

  function generateVTT(cues) {
    const body = cues
      .map((cue) => `${msToSrtTime(cue.startMs, ".")} --> ${msToSrtTime(cue.endMs, ".")}\n${(cue.lines || []).map((l) => l.text || "").join("\n")}`)
      .join("\n\n");
    return `WEBVTT\n\n${body}`;
  }

  // Lenient SRT / VTT parser: optional hours, "." or "," milliseconds, HTML/VTT markup, entities
  function parseSRT(srtText) {
    const clean = String(srtText || "").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    const decode = (t) => t.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ");
    const timeRe = /(\d{1,3}:)?(\d{1,2}):(\d{2})[.,](\d{1,3})\s*-->\s*(\d{1,3}:)?(\d{1,2}):(\d{2})[.,](\d{1,3})/;
    const blocks = clean.split(/\n{2,}/);
    const cues = [];
    for (const block of blocks) {
      const lines = block.trim().split("\n");
      if (lines.length < 2) continue;
      const timeIdx = lines.findIndex((l) => l.includes("-->"));
      if (timeIdx === -1) continue;
      const m = lines[timeIdx].match(timeRe);
      if (!m) continue;
      const toMs = (h, mnt, s, frac) => ((h ? +h.slice(0, -1) : 0) * 3600 + +mnt * 60 + +s) * 1000 + +(frac || "0").padEnd(3, "0").slice(0, 3);
      const startMs = toMs(m[1], m[2], m[3], m[4]);
      const endMs = toMs(m[5], m[6], m[7], m[8]);
      let textLines = lines.slice(timeIdx + 1).map((t) => ({ text: decode(t), role: "dialogue" }));
      if (!textLines.length) textLines = [{ text: "", role: "dialogue" }];
      cues.push({ id: uid(), startMs, endMs, lines: textLines });
    }
    return cues;
  }

  const parseVTT = parseSRT;

  // ------------------------------------------------------------------------
  // 6. WCAG Luminance Contrast Helper
  // ------------------------------------------------------------------------
  function hexLuminance(hex) {
    const clean = (hex || "#000000").replace("#", "").padEnd(6, "0");
    const rgb = [0, 2, 4].map((i) => {
      const c = parseInt(clean.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }

  function updateContrastMeter() {
    const s = state.activeStyle;
    const scene = DEMO_SCENES.find((x) => x.id === state.sceneId) || DEMO_SCENES[0];
    const bgHex = s.borderStyle === 3 ? s.backColor : (s.outlineEnabled && s.outlineWidth >= 2 ? s.outlineColor : scene.avgBgHex);
    const l1 = hexLuminance(s.primaryColor);
    const l2 = hexLuminance(bgHex);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const pill = $("contrastBadge");
    pill.textContent = `Contrast ${ratio.toFixed(1)}:1`;
    pill.className = "hud-pill " + (ratio >= 4.5 ? "ok" : ratio >= 3 ? "warn" : "bad");
  }

  // ------------------------------------------------------------------------
  // 7. State
  // ------------------------------------------------------------------------
  const state = {
    activeTab: "editor",
    cues: createDefaultCues(),
    selectedCueId: null,
    forceShowSelected: false,
    activePlaybackCueId: null,
    activeStyle: cloneStyle(BUILTIN_PRESETS[0].style),
    snapshotA: cloneStyle(BUILTIN_PRESETS[4].style),
    abEnabled: false,
    abSplitPct: 50,
    showRlmViz: false,
    searchQuery: "",
    activePresetId: BUILTIN_PRESETS[0].id,
    customPresets: [],
    favorites: [],
    labSlots: [
      { id: "slot-1", label: "Slot A", style: cloneStyle(BUILTIN_PRESETS[0].style) },
      { id: "slot-2", label: "Slot B", style: cloneStyle(BUILTIN_PRESETS[4].style) },
      { id: "slot-3", label: "Slot C", style: cloneStyle(BUILTIN_PRESETS[5].style) },
      { id: "slot-4", label: "Slot D", style: cloneStyle(BUILTIN_PRESETS[6].style) }
    ],
    focusedLabSlot: 0,
    clipboardStyle: null,
    sceneId: DEMO_SCENES[0].id,
    videoBaseName: "arabic_subtitles",
    usingLocalVideo: false,
    videoNaturalW: 1920,
    videoNaturalH: 1080,
    currentTimeMs: 0,
    durationMs: 22000,
    playing: false,
    muted: false,
    loopCue: false,
    currentPage: 0,
    undoStack: [],
    redoStack: [],
    textSession: false,
    installedFonts: new Set(),
    localPreviewFonts: [],
    enRefCues: [],
    waveformPeaks: null,
    hideLeft: false,
    hideRight: false,
    compareFiles: [],
    cmpFilter: "all",
    cmpSearch: "",
    cmpToleranceMs: 1200,
    fontFilter: "all",
    fontSearch: "",
    fontApiChecked: false,
    lintFilter: "all",
    exportFormat: "ass",
    rendererMode: "approx",
    jassubInstance: null,
    tabSplit: loadJson(LS.prefs, "split", DEFAULT_SPLIT),
    tabSidebars: loadJson(LS.prefs, "sidebars", DEFAULT_SIDEBARS),
    tabCollapsed: loadJson(LS.prefs, "collapsed", DEFAULT_COLLAPSED)
  };

  let rafId = null;
  let lastTickTs = 0;
  let renderDebounceTimer = null;
  let saveTimer = null;
  let cmdIndex = 0;
  let exportNameDirty = false;
  const $ = (id) => document.getElementById(id);
  const isMobile = () => window.matchMedia("(max-width: 1140px)").matches;

  function loadJson(storeKey, field, fallback) {
    const isObj = fallback && typeof fallback === "object";
    try {
      const all = JSON.parse(localStorage.getItem(storeKey) || "{}");
      const v = all[field];
      if (v === undefined || v === null) return isObj ? { ...fallback } : fallback;
      return isObj ? { ...fallback, ...v } : v;
    } catch (_) { return isObj ? { ...fallback } : fallback; }
  }
  function saveJson(storeKey, field, value) {
    try {
      const all = JSON.parse(localStorage.getItem(storeKey) || "{}");
      all[field] = value;
      localStorage.setItem(storeKey, JSON.stringify(all));
    } catch (_) {}
  }

  // ------------------------------------------------------------------------
  // 8. Small UI helpers: icons, toasts, dialogs, clipboard, timecode
  // ------------------------------------------------------------------------
  function icon(name, cls) {
    return `<svg class="icon${cls ? " " + cls : ""}"><use href="#i-${name}"/></svg>`;
  }
  function setIcon(useEl, name) {
    if (useEl) useEl.setAttribute("href", `#i-${name}`);
  }

  function showToast(msg, type = "info", ms = 2600) {
    const stack = $("toastStack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    const ic = type === "ok" ? "check" : type === "warn" || type === "err" ? "alert" : "info";
    el.innerHTML = `${icon(ic)}<span>${escapeHtml(msg)}</span>`;
    stack.appendChild(el);
    while (stack.children.length > 4) stack.firstChild.remove();
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 220); }, ms);
  }

  async function copyText(text, okMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMsg || "Copied to clipboard", "ok");
      return true;
    } catch (_) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand("copy"); ta.remove();
        showToast(ok ? (okMsg || "Copied to clipboard") : "Copy failed — select the text manually", ok ? "ok" : "err");
        return ok;
      } catch (__) { showToast("Clipboard unavailable", "err"); return false; }
    }
  }

  let dialogResolve = null;
  function openDialog({ title, message = "", okText = "OK", cancelText = "Cancel", danger = false, input = null, allowEmpty = false }) {
    return new Promise((resolve) => {
      $("dialogTitle").textContent = title;
      const msg = $("dialogMessage");
      msg.textContent = message;
      msg.classList.toggle("hidden", !message);
      const ok = $("btnDialogOk");
      ok.textContent = okText;
      ok.className = "btn btn-sm " + (danger ? "btn-danger" : "btn-primary");
      $("btnDialogCancel").textContent = cancelText;
      const wrap = $("dialogInputWrap");
      if (input) {
        $("dialogInputLabel").textContent = input.label || "Name";
        const inp = $("dialogInput");
        inp.value = input.value || "";
        inp.placeholder = input.placeholder || "";
        inp.dir = input.dir || "auto";
        wrap.classList.remove("hidden");
      } else wrap.classList.add("hidden");
      $("dialogModal").dataset.allowEmpty = allowEmpty ? "1" : "";
      $("dialogModal").classList.remove("hidden");
      dialogResolve = resolve;
      setTimeout(() => {
        if (input) { $("dialogInput").focus(); $("dialogInput").select(); } else ok.focus();
      }, 30);
    });
  }
  function closeDialog(value) {
    if (!dialogResolve) return;
    $("dialogModal").classList.add("hidden");
    const r = dialogResolve; dialogResolve = null; r(value);
  }
  function confirmDialog(title, message, okText = "Confirm", danger = false) {
    return openDialog({ title, message, okText, danger }).then((v) => v === true);
  }
  function promptDialog(title, label, value = "", placeholder = "") {
    return openDialog({ title, input: { label, value, placeholder }, okText: "Save" }).then((v) => (typeof v === "string" ? v : null));
  }
  function acceptDialog() {
    if (!dialogResolve) return;
    if (!$("dialogInputWrap").classList.contains("hidden")) {
      const v = $("dialogInput").value.trim();
      if (!v && !$("dialogModal").dataset.allowEmpty) return;
      closeDialog(v);
    } else closeDialog(true);
  }

  function msToTimecode(ms) {
    const safe = Math.max(0, Math.round(ms || 0));
    const milli = safe % 1000, sTotal = Math.floor(safe / 1000), s = sTotal % 60, mTotal = Math.floor(sTotal / 60), m = mTotal % 60, h = Math.floor(mTotal / 60);
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(milli).padStart(3, "0")}`;
  }
  function parseTimecode(str) {
    const t = String(str || "").trim().replace(",", ".");
    if (!t) return null;
    const parts = t.split(":");
    if (parts.length > 3 || parts.some((p) => p === "")) return null;
    const last = parts.pop();
    const [secStr, fracStr] = last.split(".");
    if (!/^\d+$/.test(secStr) || (fracStr !== undefined && !/^\d+$/.test(fracStr))) return null;
    let sec = parseInt(secStr, 10);
    const frac = fracStr ? parseInt(fracStr.padEnd(3, "0").slice(0, 3), 10) : 0;
    let mult = 60;
    for (const p of parts) { if (!/^\d+$/.test(p)) return null; sec += parseInt(p, 10) * mult; mult *= 60; }
    return sec * 1000 + frac;
  }
  function escapeHtml(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // Range slider fill (drives the CSS gradient track)
  function updateRangeFill(el) {
    if (!el || el.type !== "range") return;
    const min = Number(el.min || 0), max = Number(el.max || 100), v = Number(el.value);
    el.style.setProperty("--fill", `${max > min ? ((v - min) / (max - min)) * 100 : 50}%`);
  }
  function refreshRangeFills(root = document) {
    root.querySelectorAll('input[type="range"]').forEach(updateRangeFill);
  }

  // ------------------------------------------------------------------------
  // 9. Persistence (IndexedDB with localStorage fallback) & save indicator
  // ------------------------------------------------------------------------
  const IDB_NAME = "arabic_subtitle_studio_db";
  const IDB_STORE = "projects";

  function openProjectDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return reject(new Error("IndexedDB unavailable"));
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) req.result.createObjectStore(IDB_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  function setSaveIndicator(mode, text) {
    const el = $("saveIndicator");
    if (!el) return;
    el.classList.remove("saving", "error");
    if (mode) el.classList.add(mode);
    el.querySelector(".save-text").textContent = text || "Saved";
  }
  function buildPersistPayload() {
    return {
      cues: state.cues, enRefCues: state.enRefCues, activeStyle: state.activeStyle, snapshotA: state.snapshotA,
      activePresetId: state.activePresetId, customPresets: state.customPresets, favorites: state.favorites,
      labSlots: state.labSlots, sceneId: state.sceneId
    };
  }
  function scheduleSave() {
    setSaveIndicator("saving", "Saving…");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      const payload = buildPersistPayload();
      try {
        const db = await openProjectDb();
        const tx = db.transaction(IDB_STORE, "readwrite");
        await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.objectStore(IDB_STORE).put(payload, "current"); });
        setSaveIndicator("", "Saved");
      } catch (_) {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(payload)); setSaveIndicator("", "Saved"); }
        catch (__) { setSaveIndicator("error", "Not saved"); }
      }
    }, 250);
  }
  async function clearPersistedProject() {
    try {
      const db = await openProjectDb();
      const tx = db.transaction(IDB_STORE, "readwrite");
      await new Promise((res) => { tx.oncomplete = res; tx.onerror = res; tx.objectStore(IDB_STORE).delete("current"); });
    } catch (_) {}
    try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem("arabic_subtitle_studio_v1"); } catch (_) {}
  }
  function applyLoadedData(data) {
    if (Array.isArray(data.cues) && data.cues.length) state.cues = data.cues;
    if (Array.isArray(data.enRefCues)) state.enRefCues = data.enRefCues;
    if (data.activeStyle) state.activeStyle = { ...createDefaultStyle(), ...data.activeStyle };
    if (data.snapshotA) state.snapshotA = { ...createDefaultStyle(), ...data.snapshotA };
    if (data.activePresetId) state.activePresetId = data.activePresetId;
    if (Array.isArray(data.customPresets)) state.customPresets = data.customPresets;
    if (Array.isArray(data.favorites)) state.favorites = data.favorites;
    if (Array.isArray(data.labSlots) && data.labSlots.length === 4) {
      state.labSlots = data.labSlots.map((sl) => ({ ...sl, style: { ...createDefaultStyle(), ...(sl.style || {}) } }));
    }
    if (data.sceneId && DEMO_SCENES.some((s) => s.id === data.sceneId)) state.sceneId = data.sceneId;
    state.undoStack = []; state.redoStack = [];
  }
  async function loadStateFromIdb() {
    try {
      const db = await openProjectDb();
      const data = await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get("current");
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
      if (data) { applyLoadedData(data); refreshAll(); }
    } catch (_) {}
  }
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("arabic_subtitle_studio_v1");
      if (!raw) return;
      applyLoadedData(JSON.parse(raw));
    } catch (_) {}
  }

  // ------------------------------------------------------------------------
  // 10. Unified history: style changes and cue edits share one undo stack
  // ------------------------------------------------------------------------
  function getSelectedCue() {
    return state.cues.find((c) => c.id === state.selectedCueId) || state.cues[0] || null;
  }
  function getActiveEditingStyle() {
    return state.activeTab === "lab" ? state.labSlots[state.focusedLabSlot].style : state.activeStyle;
  }
  function snapshotCues() {
    return state.cues.map((c) => ({ id: c.id, startMs: c.startMs, endMs: c.endMs, lines: (c.lines || []).map((l) => ({ text: l.text, role: l.role })) }));
  }
  function trimHistory() {
    if (state.undoStack.length > MAX_HISTORY) state.undoStack.shift();
    state.redoStack = [];
    updateUndoRedoButtons();
  }
  function pushStyleHistory() {
    state.undoStack.push({ kind: "style", tab: state.activeTab, slot: state.focusedLabSlot, style: cloneStyle(getActiveEditingStyle()) });
    state.textSession = false;
    trimHistory();
  }
  function pushCueHistory(label = "Edit cues") {
    state.undoStack.push({ kind: "cues", cues: snapshotCues(), selectedId: state.selectedCueId, label });
    state.textSession = false;
    trimHistory();
  }
  function popLastHistory() {
    state.undoStack.pop();
    updateUndoRedoButtons();
  }
  function beginTextSession() {
    if (!state.textSession) { pushCueHistory("Edit text"); state.textSession = true; }
  }
  function updateUndoRedoButtons() {
    const u = $("btnUndo"), r = $("btnRedo");
    if (!u) return;
    u.disabled = state.undoStack.length === 0;
    r.disabled = state.redoStack.length === 0;
    const last = state.undoStack[state.undoStack.length - 1];
    u.title = last ? `Undo: ${last.kind === "cues" ? last.label : "style change"} (Ctrl+Z)` : "Nothing to undo";
  }
  function applyStyleEntry(entry) {
    if (entry.tab === "lab") state.labSlots[entry.slot].style = cloneStyle(entry.style);
    else state.activeStyle = cloneStyle(entry.style);
    syncStyleControlsFromState(); schedulePreviewRender(); scheduleSave();
    if (state.activeTab === "lab") renderLab();
  }
  function applyCueEntry(entry) {
    state.cues = entry.cues.map((c) => ({ ...c, lines: c.lines.map((l) => ({ ...l })) }));
    if (!state.cues.find((c) => c.id === state.selectedCueId)) state.selectedCueId = entry.selectedId && state.cues.find((c) => c.id === entry.selectedId) ? entry.selectedId : (state.cues[0]?.id || null);
    state.textSession = false;
    updateDurationFromCues(); renderCueEditor(); renderTimeline(); schedulePreviewRender(); scheduleSave();
  }
  function undo() {
    const entry = state.undoStack.pop();
    if (!entry) return;
    if (entry.kind === "style") {
      state.redoStack.push({ kind: "style", tab: entry.tab, slot: entry.slot, style: cloneStyle(entry.tab === "lab" ? state.labSlots[entry.slot].style : state.activeStyle) });
      applyStyleEntry(entry);
      showToast("Undo · style change");
    } else {
      state.redoStack.push({ kind: "cues", cues: snapshotCues(), selectedId: state.selectedCueId, label: entry.label });
      applyCueEntry(entry);
      showToast(`Undo · ${entry.label}`);
    }
    updateUndoRedoButtons();
  }
  function redo() {
    const entry = state.redoStack.pop();
    if (!entry) return;
    if (entry.kind === "style") {
      state.undoStack.push({ kind: "style", tab: entry.tab, slot: entry.slot, style: cloneStyle(entry.tab === "lab" ? state.labSlots[entry.slot].style : state.activeStyle) });
      applyStyleEntry(entry);
      showToast("Redo · style change");
    } else {
      state.undoStack.push({ kind: "cues", cues: snapshotCues(), selectedId: state.selectedCueId, label: entry.label });
      applyCueEntry(entry);
      showToast(`Redo · ${entry.label}`);
    }
    updateUndoRedoButtons();
  }
  function setActiveEditingStyle(newStyle, pushHistory = true) {
    if (pushHistory) pushStyleHistory();
    if (state.activeTab === "lab") state.labSlots[state.focusedLabSlot].style = cloneStyle(newStyle);
    else state.activeStyle = cloneStyle(newStyle);
    scheduleSave(); syncStyleControlsFromState(); schedulePreviewRender();
    if (state.activeTab === "lab") renderLab();
  }

  // Refresh everything that depends on cues
  function refreshCues() {
    updateDurationFromCues(); renderCueEditor(); renderTimeline(); schedulePreviewRender(); scheduleSave();
  }
  function refreshAll() {
    updateDurationFromCues(); renderScenes(); renderPresets(); renderFavorites(); renderCueEditor(); renderTimeline();
    syncStyleControlsFromState(); renderLab(); renderCompareTab(); updateEmbedFontStatus();
    schedulePreviewRender(); scheduleSave();
  }

  // ------------------------------------------------------------------------
  // 11. Video Rect, libass-WASM, CSS Renderer & A/B Split Curtain
  // ------------------------------------------------------------------------
  function updateVideoRectOverlay() {
    const viewport = $("previewViewport");
    const overlay = $("videoRectOverlay");
    if (!viewport || !overlay) return;
    const vw = viewport.clientWidth, vh = viewport.clientHeight;
    if (!vw || !vh) return;
    const nw = state.usingLocalVideo ? ($("videoPlayer").videoWidth || 16) : state.videoNaturalW;
    const nh = state.usingLocalVideo ? ($("videoPlayer").videoHeight || 9) : state.videoNaturalH;
    const videoRatio = nw / nh, boxRatio = vw / vh;
    let rw, rh, rx, ry;
    if (videoRatio > boxRatio) { rw = vw; rh = vw / videoRatio; rx = 0; ry = (vh - rh) / 2; }
    else { rh = vh; rw = vh * videoRatio; rx = (vw - rw) / 2; ry = 0; }
    overlay.style.left = `${rx}px`; overlay.style.top = `${ry}px`; overlay.style.width = `${rw}px`; overlay.style.height = `${rh}px`;
    if (state.jassubInstance) state.jassubInstance.resize(true);
    renderCssOverlayPreview();
  }

  function setRendererBadge(mode, tooltip) {
    state.rendererMode = mode;
    const badge = $("rendererBadge");
    badge.classList.toggle("libass", mode === "libass");
    badge.classList.toggle("approx", mode !== "libass");
    $("rendererBadgeText").textContent = mode === "libass" ? "libass preview" : "approximate preview";
    badge.title = mode === "libass"
      ? (tooltip || "") : `${tooltip || "libass-WASM not loaded."} Click to retry the real libass renderer.`;
    $("btnTryLibass").classList.add("hidden");
    $("cssSubtitleLayer").style.visibility = mode === "libass" ? "hidden" : "visible";
    $("libassCanvas").style.visibility = mode === "libass" ? "visible" : "hidden";
  }

  async function tryInitLibass(userInitiated = false) {
    if (location.protocol === "file:") {
      setRendererBadge("approx", "Served via file:// — run 'python -m http.server' to enable the libass-WASM preview.");
      if (userInitiated) showToast("libass preview needs a local server: run `python -m http.server` and open http://localhost:8000", "warn", 5000);
      return;
    }
    try {
      let baseUrl = "https://cdn.jsdelivr.net/npm/jassub@1.7.17/dist";
      try {
        const probe = await fetch("./vendor/jassub.umd.js", { method: "HEAD" });
        if (probe.ok) baseUrl = "./vendor";
      } catch (_) {}
      if (!window.JASSUB) {
        await new Promise((resolve, reject) => {
          const s = document.createElement("script");
          s.src = `${baseUrl}/jassub.umd.js`; s.async = true; s.onload = resolve;
          s.onerror = () => reject(new Error("Failed to load JASSUB"));
          document.head.appendChild(s);
        });
      }
      const fontBuffers = state.localPreviewFonts.filter((f) => f.bytes).map((f) => f.bytes);
      state.jassubInstance = new window.JASSUB({
        canvas: $("libassCanvas"),
        subContent: generateASS(state.cues, state.activeStyle),
        workerUrl: `${baseUrl}/jassub-worker.js`,
        wasmUrl: `${baseUrl}/jassub-worker.wasm`,
        fonts: fontBuffers.length ? fontBuffers : undefined
      });
      state.jassubInstance.setCurrentTime(state.currentTimeMs / 1000);
      setRendererBadge("libass", "Real libass-WASM rendering driven by the exact exported .ASS string.");
      if (userInitiated) showToast("libass-WASM preview active", "ok");
    } catch (err) {
      setRendererBadge("approx", `libass-WASM unavailable (${err.message}). Using CSS approximation.`);
      if (userInitiated) showToast(`libass-WASM unavailable (${err.message}) — using the CSS approximation`, "warn", 4000);
    }
  }

  function hexToRgba(hex, opacity01) {
    const clean = (hex || "#000000").replace("#", "").padEnd(6, "0");
    return `rgba(${parseInt(clean.slice(0, 2), 16) || 0}, ${parseInt(clean.slice(2, 4), 16) || 0}, ${parseInt(clean.slice(4, 6), 16) || 0}, ${Math.max(0, Math.min(1, opacity01)).toFixed(3)})`;
  }
  function buildOutlineShadowCss(style, scale) {
    const shadows = [];
    const col = hexToRgba(style.outlineColor, 1 - (style.outlineAlpha || 0) / 255);
    const shCol = hexToRgba(style.shadowColor, 1 - (style.shadowAlpha || 0) / 255);
    if (style.borderStyle !== 3 && style.outlineEnabled && style.outlineWidth > 0) {
      const r = Math.max(0.6, style.outlineWidth * scale);
      [[r,0],[-r,0],[0,r],[0,-r],[r*0.72,r*0.72],[-r*0.72,r*0.72],[r*0.72,-r*0.72],[-r*0.72,-r*0.72]]
        .forEach(([dx, dy]) => shadows.push(`${dx.toFixed(1)}px ${dy.toFixed(1)}px 0 ${col}`));
    }
    if (style.borderStyle !== 3 && style.shadowEnabled && style.shadowDepth > 0) {
      const d = style.shadowDepth * scale, b = (style.shadowBlur || 0) * scale;
      shadows.push(`${d.toFixed(1)}px ${d.toFixed(1)}px ${b.toFixed(1)}px ${shCol}`);
    }
    return shadows.length ? shadows.join(", ") : "none";
  }
  function applyStyleToElement(el, cue, style, videoRectH) {
    const scale = Math.max(0.08, videoRectH / (style.playResY || PLAY_RES_Y));
    el.style.fontFamily = `"${style.fontName}", "Noto Sans Arabic", Tahoma, Arial, sans-serif`;
    el.style.fontSize = `${(style.fontSize * scale).toFixed(2)}px`;
    el.style.fontWeight = String(style.weight || (style.bold ? 700 : 400));
    el.style.fontStyle = style.italic ? "italic" : "normal";
    el.style.letterSpacing = `${((style.spacing || 0) * scale).toFixed(2)}px`;
    el.style.lineHeight = String(style.lineSpacing || 1.25);
    el.style.color = hexToRgba(style.primaryColor, 1 - (style.primaryAlpha || 0) / 255);
    el.style.textShadow = buildOutlineShadowCss(style, scale);
    el.dir = style.rtl !== false ? "rtl" : "ltr";
    if (style.borderStyle === 3) {
      el.style.background = hexToRgba(style.backColor, 1 - (style.backAlpha || 0) / 255);
      el.style.padding = `${(0.14 * style.fontSize * scale).toFixed(1)}px ${(0.32 * style.fontSize * scale).toFixed(1)}px`;
    } else {
      el.style.background = "transparent";
      el.style.padding = "0.06em 0.16em";
    }
    const ml = `${(style.marginL * scale).toFixed(1)}px`, mr = `${(style.marginR * scale).toFixed(1)}px`, mv = `${(style.marginV * scale).toFixed(1)}px`;
    const align = Number(style.alignment || 2);
    el.style.left = el.style.right = el.style.top = el.style.bottom = el.style.maxWidth = "";
    const horiz = (align - 1) % 3, vert = Math.floor((align - 1) / 3);
    if (horiz === 0) { el.style.left = ml; el.style.textAlign = "left"; }
    else if (horiz === 2) { el.style.right = mr; el.style.textAlign = "right"; }
    else { el.style.left = "50%"; el.style.textAlign = "center"; el.style.maxWidth = `calc(100% - ${(style.marginL + style.marginR) * scale}px)`; }
    let tx = horiz === 1 ? "-50%" : "0", ty = "0";
    if (vert === 0) el.style.bottom = mv;
    else if (vert === 2) el.style.top = mv;
    else { el.style.top = "50%"; ty = "-50%"; }
    el.style.transform = `translate(${tx}, ${ty})`;
    el.innerHTML = "";
    if (!cue) return;
    (cue.lines || []).forEach((ln, idx) => {
      if (idx > 0) el.appendChild(document.createElement("br"));
      const span = document.createElement("span");
      span.textContent = applyRtlMarkerForExport(ln.text || "", style.rtl !== false);
      if (ln.role === "narration") {
        if (style.narrationMode === "italic") span.style.fontStyle = "italic";
        if (style.narrationMode === "gold") { span.style.fontStyle = "italic"; span.style.color = "#f4d18b"; }
      } else if (ln.role === "name") {
        if (style.nameMode === "cyan") { span.style.fontWeight = "700"; span.style.color = "#7de2ff"; }
        else if (style.nameMode === "yellow") { span.style.fontWeight = "700"; span.style.color = "#ffdf4a"; }
      }
      el.appendChild(span);
    });
  }
  function findCueAtTime(ms) {
    return state.cues.find((c) => ms >= c.startMs && ms <= c.endMs) || null;
  }
  function syncAbLayerVisibility() {
    const cssLayer = $("cssSubtitleLayer"), abLayer = $("abCompareLayer"), divider = $("abDivider"), libassCanvas = $("libassCanvas");
    if (state.abEnabled) {
      cssLayer.style.visibility = "visible"; libassCanvas.style.visibility = "hidden";
      abLayer.classList.remove("hidden"); divider.classList.remove("hidden");
      const split = Math.max(2, Math.min(98, state.abSplitPct));
      abLayer.style.clipPath = `inset(0 ${100 - split}% 0 0)`;
      cssLayer.style.clipPath = `inset(0 0 0 ${split}%)`;
      divider.style.left = `${split}%`;
    } else {
      abLayer.classList.add("hidden"); divider.classList.add("hidden");
      cssLayer.style.clipPath = "none";
      cssLayer.style.visibility = state.rendererMode === "libass" ? "hidden" : "visible";
      libassCanvas.style.visibility = state.rendererMode === "libass" ? "visible" : "hidden";
    }
  }
  function getPreviewCueForFrame() {
    const liveCue = findCueAtTime(state.currentTimeMs);
    if (liveCue) return liveCue;
    if (!state.playing && state.forceShowSelected) return getSelectedCue();
    return null;
  }
  function renderCssOverlayPreview() {
    const overlay = $("videoRectOverlay");
    const cue = getPreviewCueForFrame();
    const mainBox = $("cssSubtitleBox"), abBox = $("abSubtitleBox");
    const h = overlay.clientHeight || 360;
    if (!cue) {
      mainBox.innerHTML = ""; abBox.innerHTML = "";
      mainBox.style.display = "none"; abBox.style.display = "none";
      updateContrastMeter();
      return;
    }
    mainBox.style.display = "block";
    applyStyleToElement(mainBox, cue, state.activeStyle, h);
    if (state.abEnabled) { abBox.style.display = "block"; applyStyleToElement(abBox, cue, state.snapshotA, h); }
    else abBox.style.display = "none";
    syncAbLayerVisibility();
    updateContrastMeter();
  }
  function schedulePreviewRender() {
    clearTimeout(renderDebounceTimer);
    renderDebounceTimer = setTimeout(() => {
      renderCssOverlayPreview();
      if (state.jassubInstance) {
        state.jassubInstance.setTrack(generateASS(state.cues, state.activeStyle));
        state.jassubInstance.setCurrentTime(state.currentTimeMs / 1000);
      }
    }, 20);
  }

  function setupAbDividerDrag() {
    const div = $("abDivider"), overlay = $("videoRectOverlay");
    let dragging = false;
    div.addEventListener("pointerdown", (e) => { dragging = true; div.setPointerCapture(e.pointerId); });
    div.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const r = overlay.getBoundingClientRect();
      e.preventDefault();
      state.abSplitPct = Math.max(2, Math.min(98, ((e.clientX - r.left) / r.width) * 100));
      renderCssOverlayPreview();
    });
    const end = () => { dragging = false; };
    div.addEventListener("pointerup", end); div.addEventListener("pointercancel", end);
  }
  function setupDragPosition() {
    const box = $("cssSubtitleBox"), overlay = $("videoRectOverlay"), hint = $("dragHint");
    let dragging = false, startX = 0, startY = 0, origML = 0, origMR = 0, origMV = 0, pushed = false;
    box.addEventListener("pointerdown", (e) => {
      if (state.rendererMode === "libass") return;
      dragging = true; pushed = false; startX = e.clientX; startY = e.clientY;
      origML = state.activeStyle.marginL; origMR = state.activeStyle.marginR; origMV = state.activeStyle.marginV;
      box.setPointerCapture(e.pointerId); hint.classList.remove("hidden");
    });
    box.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      if (!pushed) { pushStyleHistory(); pushed = true; }
      const scale = (overlay.clientHeight || 360) / PLAY_RES_Y;
      const dx = (e.clientX - startX) / scale, dy = (e.clientY - startY) / scale;
      const align = Number(state.activeStyle.alignment || 2);
      const vert = Math.floor((align - 1) / 3), horiz = (align - 1) % 3;
      if (vert === 0) state.activeStyle.marginV = Math.max(0, Math.min(480, Math.round(origMV - dy)));
      else if (vert === 2) state.activeStyle.marginV = Math.max(0, Math.min(480, Math.round(origMV + dy)));
      if (horiz === 0) state.activeStyle.marginL = Math.max(0, Math.min(600, Math.round(origML + dx)));
      else if (horiz === 2) state.activeStyle.marginR = Math.max(0, Math.min(600, Math.round(origMR - dx)));
      syncStyleControlsFromState(); renderCssOverlayPreview();
    });
    const end = () => { if (!dragging) return; dragging = false; hint.classList.add("hidden"); scheduleSave(); schedulePreviewRender(); };
    box.addEventListener("pointerup", end); box.addEventListener("pointercancel", end);
  }

  // ------------------------------------------------------------------------
  // 12. Visual Mini-Timeline Scrubber
  // ------------------------------------------------------------------------
  function updateActiveRowHighlight() {
    document.querySelectorAll("#cueTableBody tr.cue-row").forEach((tr) => tr.classList.toggle("active-playback", tr.dataset.cueId === state.activePlaybackCueId));
    document.querySelectorAll("#visualTimelineTrack .visual-cue-block").forEach((blk) => {
      blk.classList.toggle("playing", blk.dataset.cueId === state.activePlaybackCueId);
      blk.classList.toggle("selected", blk.dataset.cueId === state.selectedCueId);
    });
  }
  function renderVisualTimeline() {
    const track = $("visualTimelineTrack");
    if (!track) return;
    const dur = Math.max(1000, state.durationMs);
    const trackW = track.clientWidth || 600;
    track.innerHTML = "";
    const frag = document.createDocumentFragment();
    state.cues.slice(0, 3000).forEach((c) => {
      const block = document.createElement("div");
      block.dataset.cueId = c.id;
      block.className = "visual-cue-block" + (c.id === state.selectedCueId ? " selected" : "") + (c.id === state.activePlaybackCueId ? " playing" : "");
      const left = Math.max(0, (c.startMs / dur) * 100);
      const width = Math.max(0.4, ((c.endMs - c.startMs) / dur) * 100);
      const shownW = Math.min(100 - left, width);
      const pxW = (shownW / 100) * trackW;
      block.style.left = `${left}%`;
      block.style.width = `${shownW}%`;
      block.title = `${formatShortTime(c.startMs)} – ${formatShortTime(c.endMs)} · ${(c.lines || []).map((l) => l.text).join(" / ")}`;
      if (pxW > 44) {
        const label = document.createElement("span");
        label.className = "visual-cue-label";
        label.textContent = ((c.lines || [])[0]?.text || "").replace(/\u200F|\u200E/g, "");
        block.appendChild(label);
      }
      if (pxW >= 9) {
        const edgeL = document.createElement("div"); edgeL.className = "cue-edge-handle cue-edge-left";
        const edgeR = document.createElement("div"); edgeR.className = "cue-edge-handle cue-edge-right";
      const attachEdgeDrag = (handle, side) => {
        handle.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          handle.setPointerCapture(e.pointerId);
          pushCueHistory("Trim cue");
          const wrapRect = $("visualTimelineWrap").getBoundingClientRect();
          const onMove = (me) => {
            const ratio = Math.max(0, Math.min(1, (me.clientX - wrapRect.left) / wrapRect.width));
            const targetMs = Math.round(ratio * dur);
            if (side === "left") c.startMs = Math.max(0, Math.min(c.endMs - 200, targetMs));
            else c.endMs = Math.max(c.startMs + 200, Math.min(dur, targetMs));
            const lPct = (c.startMs / dur) * 100, wPct = Math.max(0.4, ((c.endMs - c.startMs) / dur) * 100);
            block.style.left = `${lPct}%`;
            block.style.width = `${Math.min(100 - lPct, wPct)}%`;
            if (c.id === state.selectedCueId) renderCueEditor();
          };
          const onUp = () => {
            handle.removeEventListener("pointermove", onMove); handle.removeEventListener("pointerup", onUp);
            refreshCues();
          };
          handle.addEventListener("pointermove", onMove); handle.addEventListener("pointerup", onUp);
        });
      };
        attachEdgeDrag(edgeL, "left"); attachEdgeDrag(edgeR, "right");
        block.append(edgeL, edgeR);
      }
      frag.appendChild(block);
    });
    track.appendChild(frag);
    updateVisualPlayhead();
  }
  function updateVisualPlayhead() {
    const pct = state.durationMs > 0 ? Math.max(0, Math.min(100, (state.currentTimeMs / state.durationMs) * 100)) : 0;
    const ph = $("visualPlayhead");
    ph.style.left = `${pct}%`;
    $("visualPlayheadTip").textContent = formatShortTime(state.currentTimeMs);
  }
  function setupVisualTimelineScrub() {
    const wrap = $("visualTimelineWrap");
    let scrubbing = false;
    const scrubAt = (clientX) => {
      const r = wrap.getBoundingClientRect();
      seekToMs(Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * state.durationMs);
    };
    const hoverAt = (clientX) => {
      const r = wrap.getBoundingClientRect();
      $("visualPlayheadTip").textContent = scrubbing ? formatShortTime(state.currentTimeMs) : formatShortTime(Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * state.durationMs);
    };
    wrap.addEventListener("pointerdown", (e) => { scrubbing = true; wrap.setPointerCapture(e.pointerId); scrubAt(e.clientX); });
    wrap.addEventListener("pointermove", (e) => { if (scrubbing) scrubAt(e.clientX); hoverAt(e.clientX); });
    const end = () => { scrubbing = false; $("visualPlayheadTip").textContent = formatShortTime(state.currentTimeMs); };
    wrap.addEventListener("pointerup", end); wrap.addEventListener("pointercancel", end);
    wrap.addEventListener("pointerleave", () => { if (!scrubbing) $("visualPlayheadTip").textContent = formatShortTime(state.currentTimeMs); });
    // Click a cue block to select it
    $("visualTimelineTrack").addEventListener("click", (e) => {
      const blk = e.target.closest(".visual-cue-block");
      if (blk && !e.target.closest(".cue-edge-handle")) selectCue(blk.dataset.cueId, { seek: false });
    });
  }

  // ------------------------------------------------------------------------
  // 13. Scenes, Presets, Favorites
  // ------------------------------------------------------------------------
  function renderScenes() {
    const wrap = $("sceneGallery");
    wrap.innerHTML = "";
    DEMO_SCENES.forEach((scene) => {
      const card = document.createElement("div");
      card.className = "scene-card" + (!state.usingLocalVideo && state.sceneId === scene.id ? " active" : "");
      card.innerHTML = `
        <div class="scene-thumb" style="background-image:url('${scene.src}')">
          <div class="scene-thumb-sub" dir="rtl">${escapeHtml(scene.sample.split("\n")[0])}</div>
        </div>
        <div class="scene-meta"><strong>${escapeHtml(scene.name)}</strong><span>${escapeHtml(scene.mood)}</span></div>
      `;
      card.addEventListener("click", () => {
        state.sceneId = scene.id;
        if (state.usingLocalVideo) clearLocalVideo();
        applySceneBackdrop(); renderScenes();
        if (state.activeTab === "lab") renderLab();
        scheduleSave();
      });
      wrap.appendChild(card);
    });
  }
  function applySceneBackdrop() {
    const scene = DEMO_SCENES.find((s) => s.id === state.sceneId) || DEMO_SCENES[0];
    $("sceneBackdrop").style.backgroundImage = `url('${scene.src}')`;
    state.videoNaturalW = 1920; state.videoNaturalH = 1080;
    updateVideoRectOverlay();
  }
  function renderPresets() {
    const wrap = $("presetList");
    wrap.innerHTML = "";
    [...BUILTIN_PRESETS, ...state.customPresets].forEach((preset) => {
      const item = document.createElement("div");
      item.className = "preset-item" + (state.activePresetId === preset.id ? " active" : "");
      item.title = `${preset.style.fontName} · ${preset.style.fontSize}px · ${preset.name}`;
      const name = document.createElement("span");
      name.className = "preset-name"; name.textContent = preset.name;
      const badge = document.createElement("span");
      badge.className = "preset-badge"; badge.textContent = preset.builtin ? "Built-in" : "Custom";
      item.append(name, badge);
      item.addEventListener("click", () => {
        state.activePresetId = preset.id;
        setActiveEditingStyle(preset.style, true);
        renderPresets();
        showToast(`Applied "${preset.name}"`, "ok");
      });
      if (!preset.builtin) {
        const del = document.createElement("button");
        del.className = "btn btn-xs btn-ghost preset-del"; del.textContent = "×";
        del.title = "Delete preset";
        del.addEventListener("click", async (e) => {
          e.stopPropagation();
          if (await confirmDialog("Delete preset", `Delete "${preset.name}"?`, "Delete", true)) {
            state.customPresets = state.customPresets.filter((p) => p.id !== preset.id);
            renderPresets(); scheduleSave();
          }
        });
        item.appendChild(del);
      }
      wrap.appendChild(item);
    });
  }
  function renderFavorites() {
    const wrap = $("favoriteList");
    wrap.innerHTML = "";
    if (!state.favorites.length) {
      wrap.innerHTML = `<p class="empty-note">Save favorites from the Style Lab (★ Fav) for instant reuse.</p>`;
      return;
    }
    state.favorites.forEach((fav) => {
      const row = document.createElement("div");
      row.className = "favorite-item";
      const label = document.createElement("span");
      label.className = "preset-name"; label.textContent = fav.name;
      label.addEventListener("click", () => { setActiveEditingStyle(fav.style, true); showToast(`Loaded "${fav.name}"`, "ok"); });
      const acts = document.createElement("div"); acts.className = "fav-actions";
      const ren = document.createElement("button"); ren.className = "btn btn-xs btn-ghost"; ren.innerHTML = icon("sliders"); ren.title = "Rename";
      ren.addEventListener("click", async (e) => {
        e.stopPropagation();
        const next = await promptDialog("Rename favorite", "Name", fav.name);
        if (next) { fav.name = next; renderFavorites(); scheduleSave(); }
      });
      const del = document.createElement("button"); del.className = "btn btn-xs btn-ghost"; del.innerHTML = icon("x"); del.title = "Delete";
      del.addEventListener("click", (e) => { e.stopPropagation(); state.favorites = state.favorites.filter((f) => f.id !== fav.id); renderFavorites(); scheduleSave(); });
      acts.append(ren, del);
      row.append(label, acts);
      wrap.appendChild(row);
    });
  }


  // ------------------------------------------------------------------------
  // 14. Fonts & Comparison
  // ------------------------------------------------------------------------
  function getAllFonts() {
    const map = new Map();
    CURATED_FONTS.forEach((f) => map.set(f.name.toLowerCase(), { ...f, installed: state.installedFonts.has(f.name.toLowerCase()), previewOnly: false }));
    state.localPreviewFonts.forEach((lf) => map.set(lf.name.toLowerCase(), { name: lf.name, source: "local-file", note: "Preview-only font", installed: false, previewOnly: true, url: null }));
    state.installedFonts.forEach((fnLower) => {
      if (!map.has(fnLower) && /arab|naskh|kufi|cairo|amiri|tajawal|tahoma|arial|segoe|majalla|noto|plex|readex|changa|lateef/i.test(fnLower)) {
        const displayName = fnLower.replace(/\b\w/g, (c) => c.toUpperCase());
        map.set(fnLower, { name: displayName, source: "system", note: "Detected locally", installed: true, previewOnly: false, url: null });
      }
    });
    return Array.from(map.values());
  }

  function populateFontSelect() {
    const sel = $("ctrlFontName");
    const current = getActiveEditingStyle().fontName;
    const fonts = getAllFonts();
    const groups = { windows: "Windows standard", free: "Free · download", "local-file": "Uploaded files", system: "Detected on this device" };
    sel.innerHTML = "";
    const seen = new Set();
    Object.keys(groups).forEach((src) => {
      const list = fonts.filter((f) => f.source === src);
      if (!list.length) return;
      const og = document.createElement("optgroup");
      og.label = groups[src];
      list.forEach((f) => {
        const o = document.createElement("option");
        o.value = f.name;
        o.textContent = `${f.name}${f.previewOnly ? " (preview only)" : f.installed ? " ✓" : ""}`;
        og.appendChild(o);
        seen.add(f.name.toLowerCase());
      });
      sel.appendChild(og);
    });
    if (!seen.has(current.toLowerCase())) {
      const o = document.createElement("option");
      o.value = current; o.textContent = `${current} (custom)`;
      sel.appendChild(o);
    }
    sel.value = current;
    updateFontWarningBadge();
  }

  function updateFontWarningBadge() {
    const name = getActiveEditingStyle().fontName;
    const entry = getAllFonts().find((f) => f.name.toLowerCase() === name.toLowerCase());
    const badge = $("fontInstallBadge"), note = $("fontWarningNote");
    if (!entry) { badge.textContent = "custom"; badge.className = "inline-badge"; note.classList.add("hidden"); return; }
    if (entry.previewOnly) {
      badge.textContent = "preview only"; badge.className = "inline-badge missing";
      note.innerHTML = "Preview-only font file — install it on the playback PC for MPC-BE / VLC.";
      note.classList.remove("hidden");
    } else if (entry.installed) {
      badge.textContent = "installed"; badge.className = "inline-badge installed"; note.classList.add("hidden");
    } else if (entry.source === "windows") {
      badge.textContent = state.fontApiChecked ? "not found" : "Windows std";
      badge.className = "inline-badge " + (state.fontApiChecked ? "missing" : "");
      note.innerHTML = "Commonly preinstalled on Windows.";
      note.classList.remove("hidden");
    } else {
      badge.textContent = "requires install"; badge.className = "inline-badge missing";
      note.innerHTML = `Install locally or MPC-BE will substitute it.${entry.url ? ` <a href="${entry.url}" target="_blank" rel="noopener">Get font</a>` : ""}`;
      note.classList.remove("hidden");
    }
  }

  async function detectInstalledFonts() {
    const status = $("fontApiStatus");
    if (!("queryLocalFonts" in window)) {
      status.className = "info-banner warn";
      status.textContent = "Local Font Access API is unsupported in this browser. Showing curated Arabic fonts instead.";
      status.classList.remove("hidden");
      return;
    }
    status.className = "info-banner";
    status.textContent = "Waiting for permission…";
    status.classList.remove("hidden");
    try {
      const fonts = await window.queryLocalFonts();
      state.installedFonts = new Set(fonts.map((f) => f.family.toLowerCase()));
      state.fontApiChecked = true;
      status.className = "info-banner ok";
      status.textContent = `Detected ${state.installedFonts.size} installed font families.`;
      status.classList.remove("hidden");
      populateFontSelect(); renderFontComparison();
      showToast(`Detected ${state.installedFonts.size} installed fonts`, "ok");
    } catch (err) {
      status.className = "info-banner warn";
      status.textContent = `Could not query local fonts (${err.message}).`;
      status.classList.remove("hidden");
    }
  }

  async function handleLocalFontUpload(file) {
    if (!file) return;
    const baseName = file.name.replace(/\.(ttf|otf|woff2?)$/i, "");
    const objectUrl = URL.createObjectURL(file);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const ff = new FontFace(baseName, `url(${objectUrl})`);
      await ff.load();
      document.fonts.add(ff);
      state.localPreviewFonts = state.localPreviewFonts.filter((f) => f.name.toLowerCase() !== baseName.toLowerCase());
      state.localPreviewFonts.push({ name: baseName, objectUrl, bytes, fileName: file.name });
      if (state.jassubInstance && bytes && typeof state.jassubInstance.addFont === "function") {
        try { state.jassubInstance.addFont(bytes); } catch (_) {}
      }
      populateFontSelect(); renderFontComparison(); updateEmbedFontStatus();
      showToast(`Loaded "${baseName}" — ready for preview & ASS embedding`, "ok");
    } catch (err) {
      URL.revokeObjectURL(objectUrl);
      showToast(`Font load failed: ${err.message}`, "err");
    }
  }

  function renderFontComparison() {
    const grid = $("fontComparisonGrid");
    const sentence = $("compareSentence").value || "مرحباً! أين نحن الآن؟";
    const size = Number($("compareSize").value || 32);
    const weight = $("compareWeight").value || "700";
    const outline = $("compareOutline").checked;
    const currentFont = getActiveEditingStyle().fontName.toLowerCase();
    const fQ = (state.fontSearch || "").trim().toLowerCase();
    $("compareSizeVal").textContent = `${size}px`;
    grid.innerHTML = "";
    const fonts = getAllFonts().filter((f) => {
      if (state.fontFilter === "windows" && f.source !== "windows") return false;
      if (state.fontFilter === "free" && f.source !== "free") return false;
      if (state.fontFilter === "installed" && !f.installed) return false;
      if (fQ && !f.name.toLowerCase().includes(fQ)) return false;
      return true;
    });
    if (!fonts.length) {
      grid.innerHTML = `<div class="cmp-empty">No fonts match this filter. Click <strong>Detect Installed Fonts</strong> or <strong>Preview Font File</strong>.</div>`;
      return;
    }
    fonts.forEach((f) => {
      const card = document.createElement("div");
      card.className = "font-card" + (f.name.toLowerCase() === currentFont ? " active" : "");
      const badgeClass = f.previewOnly ? "preview-only" : f.installed ? "installed" : "missing";
      const badgeLabel = f.previewOnly ? "preview only" : f.installed ? "installed" : f.source === "windows" && !state.fontApiChecked ? "Windows std" : "not installed";
      const sh = outline ? "1.5px 0 0 #000,-1.5px 0 0 #000,0 1.5px 0 #000,0 -1.5px 0 #000" : "0 2px 6px rgba(0,0,0,0.85)";
      card.innerHTML = `
        <div class="font-card-head"><span class="font-card-name" title="${escapeHtml(f.name)}">${escapeHtml(f.name)}</span><span class="font-badge ${badgeClass}">${badgeLabel}</span></div>
        <div class="font-sample-stage" dir="rtl" style="font-family:'${escapeHtml(f.name)}', sans-serif; font-size:${size}px; font-weight:${weight}; text-shadow:${sh}">${escapeHtml(sentence)}</div>
        <div class="font-card-foot"><span class="field-hint">${f.url ? `<a href="${f.url}" target="_blank" rel="noopener">Get font</a>` : escapeHtml(f.note)}</span><button class="btn btn-xs btn-primary">Use</button></div>
      `;
      card.querySelector("button").addEventListener("click", () => {
        pushStyleHistory();
        getActiveEditingStyle().fontName = f.name;
        state.activePresetId = null;
        syncStyleControlsFromState(); schedulePreviewRender(); renderFontComparison(); scheduleSave();
        if (state.activeTab === "lab") renderLab();
        showToast(`Font set to "${f.name}"`, "ok");
      });
      grid.appendChild(card);
    });
  }

  // ------------------------------------------------------------------------
  // 15. Style Lab (4 Independent Slots)
  // ------------------------------------------------------------------------
  function renderLab() {
    const grid = $("labGrid");
    if (!grid) return;
    grid.innerHTML = "";
    const cue = findCueAtTime(state.currentTimeMs) || getSelectedCue();
    const scene = DEMO_SCENES.find((s) => s.id === state.sceneId) || DEMO_SCENES[0];
    state.labSlots.forEach((slot, idx) => {
      const card = document.createElement("div");
      card.className = "lab-slot" + (state.focusedLabSlot === idx ? " focused" : "");
      const head = document.createElement("div");
      head.className = "lab-slot-head";
      head.innerHTML = `<strong>${escapeHtml(slot.label)} — ${escapeHtml(slot.style.fontName)}</strong><span class="preset-badge">${state.focusedLabSlot === idx ? "Focused" : "Click to focus"}</span>`;
      const prev = document.createElement("div");
      prev.className = "lab-slot-preview";
      prev.style.backgroundImage = state.usingLocalVideo ? "none" : `url('${scene.src}')`;
      const sub = document.createElement("div");
      sub.className = "lab-slot-sub";
      prev.appendChild(sub);
      const foot = document.createElement("div");
      foot.className = "lab-slot-foot";
      const presetSel = document.createElement("select");
      presetSel.className = "select-xs";
      presetSel.innerHTML = `<option value="">Preset…</option>`;
      [...BUILTIN_PRESETS, ...state.customPresets].forEach((p) => {
        const o = document.createElement("option"); o.value = p.id; o.textContent = p.name; presetSel.appendChild(o);
      });
      presetSel.addEventListener("click", (e) => e.stopPropagation());
      presetSel.addEventListener("change", () => {
        const p = [...BUILTIN_PRESETS, ...state.customPresets].find((x) => x.id === presetSel.value);
        if (!p) return;
        pushStyleHistory();
        state.labSlots[idx].style = cloneStyle(p.style);
        renderLab(); syncStyleControlsFromState(); scheduleSave();
      });
      const btnFav = document.createElement("button");
      btnFav.className = "btn btn-xs btn-secondary"; btnFav.innerHTML = `${icon("star")}Fav`;
      btnFav.addEventListener("click", async (e) => {
        e.stopPropagation();
        const name = await promptDialog("Save favorite style", "Name", `${slot.label} — ${slot.style.fontName}`);
        if (!name) return;
        state.favorites.push({ id: uid(), name, style: cloneStyle(slot.style) });
        renderFavorites(); scheduleSave(); showToast(`Saved favorite "${name}"`, "ok");
      });
      const btnPromote = document.createElement("button");
      btnPromote.className = "btn btn-xs btn-primary"; btnPromote.innerHTML = `${icon("check")}Promote`;
      btnPromote.title = "Apply this slot to the main editor";
      btnPromote.addEventListener("click", (e) => {
        e.stopPropagation();
        pushStyleHistory();
        state.activeStyle = cloneStyle(slot.style);
        state.activePresetId = null;
        switchTab("editor"); syncStyleControlsFromState(); schedulePreviewRender(); scheduleSave();
        showToast(`Promoted ${slot.label} to the main editor`, "ok");
      });
      const btnAss = document.createElement("button");
      btnAss.className = "btn btn-xs btn-ghost"; btnAss.innerHTML = `${icon("download")}.ASS`;
      btnAss.title = "Download this slot's style as .ASS";
      btnAss.addEventListener("click", (e) => {
        e.stopPropagation();
        downloadTextFile(`${slot.label.toLowerCase().replace(/\s+/g, "_")}.ass`, "\uFEFF" + generateASS(cue ? [cue] : createDefaultCues().slice(0, 1), slot.style), "text/plain;charset=utf-8");
      });
      foot.append(presetSel, btnFav, btnPromote, btnAss);
      card.append(head, prev, foot);
      card.addEventListener("click", () => { state.focusedLabSlot = idx; renderLab(); syncStyleControlsFromState(); });
      grid.appendChild(card);
      requestAnimationFrame(() => applyStyleToElement(sub, cue, slot.style, prev.clientHeight || 200));
    });
    const keys = [["fontName","Font"],["fontSize","Size"],["weight","Weight"],["primaryColor","Color"],["outlineWidth","Outline"],["shadowDepth","Shadow"],["borderStyle","Box Mode"],["alignment","Align"],["marginV","Margin V"]];
    const diffs = keys.filter(([k]) => new Set(state.labSlots.map((s) => String(s.style[k]))).size > 1).map(([, label]) => label);
    $("styleDiffContent").innerHTML = diffs.length
      ? diffs.map((d) => `<span class="diff-chip">${escapeHtml(d)}</span>`).join("")
      : `<span class="muted">All 4 slots match on core properties.</span>`;
  }

  // ------------------------------------------------------------------------
  // 16. Cue Editor, RLM Visualizer, Timeline & Selection
  // ------------------------------------------------------------------------
  function renderRlmVisualizer(text) {
    const viz = $("rlmVisualizer");
    if (!state.showRlmViz) { viz.classList.add("hidden"); return; }
    viz.classList.remove("hidden");
    const safe = escapeHtml(text || "").replace(/\u200F/g, `<span class="rlm-token">RLM</span>`).replace(/\u200E/g, `<span class="rlm-token">LRM</span>`);
    viz.innerHTML = safe || `<span class="muted">(empty cue)</span>`;
  }
  function syncEnRefUI() {
    $("btnClearEnRef").classList.toggle("hidden", !state.enRefCues.length);
  }
  function renderCueEditor() {
    const cue = getSelectedCue();
    const idx = state.cues.findIndex((c) => c.id === cue?.id);
    $("cueCounterBadge").textContent = cue ? `Cue ${idx + 1} / ${state.cues.length}` : "No cues";
    syncEnRefUI();
    if (!cue) return;
    if (document.activeElement !== $("editStartTc")) $("editStartTc").value = msToTimecode(cue.startMs);
    if (document.activeElement !== $("editEndTc")) $("editEndTc").value = msToTimecode(cue.endMs);
    const stats = computeCueStats(cue);
    $("editDurationLabel").textContent = `${stats.durSec.toFixed(2)}s`;
    const cpsBadge = $("cueCpsBadge");
    cpsBadge.textContent = `${stats.cps} CPS`;
    cpsBadge.className = "chip " + (stats.cps <= 17 ? "chip-ok" : stats.cps <= 22 ? "chip-warn" : "chip-bad");
    const charBadge = $("cueCharBadge");
    charBadge.textContent = `${stats.maxLine} chars`;
    charBadge.className = "chip " + (stats.maxLine <= 42 ? "chip-ok" : "chip-warn");
    const ta = $("editCueText");
    const joined = (cue.lines || []).map((l) => l.text || "").join("\n");
    if (ta.value !== joined) ta.value = joined;
    renderRlmVisualizer(joined);
    const rolesBar = $("lineRolesBar");
    rolesBar.innerHTML = "";
    (cue.lines || []).forEach((ln, li) => {
      const wrap = document.createElement("div");
      wrap.className = "line-role-item";
      wrap.innerHTML = `<span>L${li + 1}</span>`;
      const sel = document.createElement("select");
      sel.className = "select-xs";
      sel.title = `Line ${li + 1} role`;
      [["dialogue", "Dialogue"], ["narration", "Narration"], ["name", "Name"]].forEach(([v, t]) => {
        const o = document.createElement("option"); o.value = v; o.textContent = t; sel.appendChild(o);
      });
      sel.value = ln.role || "dialogue";
      sel.addEventListener("change", () => { pushCueHistory("Change role"); ln.role = sel.value; schedulePreviewRender(); scheduleSave(); });
      wrap.appendChild(sel);
      rolesBar.appendChild(wrap);
    });
    const enText = findEnRefForCue(cue);
    const enBox = $("enRefPreviewBox");
    if (enText) { $("enRefPreviewText").textContent = enText; enBox.classList.remove("hidden"); }
    else enBox.classList.add("hidden");
    validateCue(cue, idx);
    runBidiLint();
  }
  function validateCue(cue, idx) {
    const msgs = [];
    const text = (cue.lines || []).map((l) => (l.text || "").trim()).join("");
    if (!text) msgs.push("Empty cue text.");
    if (cue.endMs <= cue.startMs) msgs.push("End must be after start.");
    if (idx > 0 && cue.startMs < state.cues[idx - 1].endMs) msgs.push(`Overlaps cue #${idx}.`);
    if (idx >= 0 && idx < state.cues.length - 1 && cue.endMs > state.cues[idx + 1].startMs) msgs.push(`Overlaps cue #${idx + 2}.`);
    const box = $("cueValidationBox");
    box.innerHTML = `${icon("alert")}${escapeHtml(msgs.join(" · "))}`;
    box.classList.toggle("hidden", msgs.length === 0);
  }

  function selectCue(id, { seek = true, scroll = true } = {}) {
    const cue = state.cues.find((c) => c.id === id);
    if (!cue) return;
    state.selectedCueId = id;
    if (seek) seekToMs(cue.startMs, true);
    else if (!state.playing) { state.forceShowSelected = true; renderCssOverlayPreview(); }
    renderCueEditor(); renderTimeline();
    if (scroll) document.querySelector(`#cueTableBody tr[data-cue-id="${id}"]`)?.scrollIntoView({ block: "nearest" });
    if (isMobile()) openMobileEditor();
  }
  function stepCue(delta) {
    const curIdx = state.cues.findIndex((c) => c.id === state.selectedCueId);
    const nextIdx = Math.max(0, Math.min(state.cues.length - 1, curIdx + delta));
    if (state.cues[nextIdx]) selectCue(state.cues[nextIdx].id);
  }
  function jumpToEdge(last) {
    const c = last ? state.cues[state.cues.length - 1] : state.cues[0];
    if (c) selectCue(c.id);
  }

  function renderTimeline() {
    const tbody = $("cueTableBody");
    tbody.innerHTML = "";
    const q = state.searchQuery.trim().toLowerCase();
    const filtered = state.cues.map((cue, realIdx) => ({ cue, realIdx })).filter(({ cue }) => !q || (cue.lines || []).some((l) => (l.text || "").toLowerCase().includes(q)));
    $("totalCuesLabel").textContent = q ? `${filtered.length} / ${state.cues.length} match` : `${state.cues.length} cues`;
    const usePag = filtered.length > PAGINATE_THRESHOLD;
    const totalPages = usePag ? Math.ceil(filtered.length / PAGE_SIZE) : 1;
    state.currentPage = Math.max(0, Math.min(state.currentPage, totalPages - 1));
    const startIdx = usePag ? state.currentPage * PAGE_SIZE : 0;
    const slice = usePag ? filtered.slice(startIdx, startIdx + PAGE_SIZE) : filtered;
    $("cuePagination").classList.toggle("hidden", !usePag);
    if (usePag) {
      $("pageInfoLabel").textContent = `Page ${state.currentPage + 1} of ${totalPages} · ${PAGE_SIZE}/page`;
      $("btnPrevPage").disabled = state.currentPage === 0;
      $("btnNextPage").disabled = state.currentPage >= totalPages - 1;
    }
    const frag = document.createDocumentFragment();
    slice.forEach(({ cue, realIdx }) => {
      const tr = document.createElement("tr");
      tr.className = "cue-row" + (cue.id === state.selectedCueId ? " selected" : "") + (cue.id === state.activePlaybackCueId ? " active-playback" : "");
      tr.dataset.cueId = cue.id;
      const stats = computeCueStats(cue);
      const cpsCls = stats.cps <= 17 ? "cps-ok" : stats.cps <= 22 ? "cps-warn" : "cps-bad";
      const text = (cue.lines || []).map((l) => l.text).join(" / ");
      const enRef = state.enRefCues.length ? findEnRefForCue(cue) : "";
      tr.innerHTML = `
        <td>${realIdx + 1}</td>
        <td class="cue-row-mono">${formatShortTime(cue.startMs)}</td>
        <td class="cue-row-mono">${formatShortTime(cue.endMs)}</td>
        <td class="cue-row-mono">${stats.durSec.toFixed(1)}s</td>
        <td><span class="cps-pill ${cpsCls}">${stats.cps}</span></td>
        <td class="cue-row-ar" title="${escapeHtml(text)}">${escapeHtml(text)}${enRef ? `<span class="en-ref-inline" title="${escapeHtml(enRef)}">${escapeHtml(enRef)}</span>` : ""}</td>
        <td>
          <button class="btn btn-xs btn-ghost btn-move" data-move="up" title="Move earlier (order only)">${icon("arrow-up")}</button>
          <button class="btn btn-xs btn-ghost btn-move" data-move="down" title="Move later (order only)">${icon("arrow-down")}</button>
        </td>
      `;
      tr.addEventListener("click", (e) => {
        if (e.target.closest("[data-move]")) return;
        selectCue(cue.id, { scroll: false });
      });
      tr.addEventListener("dblclick", (e) => { if (!e.target.closest("[data-move]")) $("editCueText").focus(); });
      tr.querySelector('[data-move="up"]').addEventListener("click", () => moveCue(realIdx, -1));
      tr.querySelector('[data-move="down"]').addEventListener("click", () => moveCue(realIdx, 1));
      frag.appendChild(tr);
    });
    tbody.appendChild(frag);
    renderStatsBar();
    renderVisualTimeline();
  }

  function computeProjectStats() {
    const cues = state.cues;
    const n = cues.length;
    let chars = 0, words = 0, cpsSum = 0, durSum = 0, fast = 0, longLines = 0, overlaps = 0, empty = 0, shortDur = 0, maxCps = 0, maxCpsIdx = -1, longestLine = 0, longestText = "", longestDur = 0;
    const cpsList = [];
    const cpsHist = new Array(8).fill(0);
    const durHist = new Array(7).fill(0);
    cues.forEach((c, i) => {
      const st = computeCueStats(c);
      chars += st.chars; cpsSum += st.cps; durSum += (c.endMs - c.startMs) / 1000;
      const txt = (c.lines || []).map((l) => (l.text || "").replace(/\u200F|\u200E/g, "")).join(" ");
      words += txt.trim() ? txt.trim().split(/\s+/).length : 0;
      if (!txt.trim()) empty++;
      if (st.cps > 20) fast++;
      if (st.maxLine > 42) longLines++;
      if (st.maxLine > longestLine) { longestLine = st.maxLine; longestText = (c.lines || []).map((l) => l.text).join(" / "); }
      if (st.cps > maxCps) { maxCps = st.cps; maxCpsIdx = i; }
      const d = (c.endMs - c.startMs) / 1000;
      if (d < 1) shortDur++;
      if (d > longestDur) longestDur = d;
      if (i > 0 && c.startMs < cues[i - 1].endMs) overlaps++;
      cpsList.push(st.cps);
      const cb = st.cps <= 5 ? 0 : st.cps <= 10 ? 1 : st.cps <= 15 ? 2 : st.cps <= 20 ? 3 : st.cps <= 25 ? 4 : st.cps <= 30 ? 5 : st.cps <= 40 ? 6 : 7;
      cpsHist[cb]++;
      const db = d < 0.5 ? 0 : d < 1 ? 1 : d < 2 ? 2 : d < 4 ? 3 : d < 6 ? 4 : d < 8 ? 5 : 6;
      durHist[db]++;
    });
    const sorted = [...cpsList].sort((a, b) => a - b);
    const median = n ? (n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2) : 0;
    const firstStart = n ? cues[0].startMs : 0, lastEnd = n ? Math.max(...cues.map((c) => c.endMs)) : 0;
    return { n, chars, words, avgCps: n ? cpsSum / n : 0, median, fast, longLines, overlaps, empty, shortDur, maxCps, maxCpsIdx, longestLine, longestText, cpsHist, durHist, cpsList, spanSec: (lastEnd - firstStart) / 1000, durSum, longestDur };
  }

  function renderStatsBar() {
    const bar = $("timelineStatsBar");
    if (!bar) return;
    const s = computeProjectStats();
    const max = Math.max(1, ...s.cpsList.slice(0, 200));
    const spark = s.cpsList.slice(0, 200).map((v, i) => {
      const h = Math.max(1, (v / max) * 14), w = 72 / Math.min(200, s.cpsList.length);
      return `<rect x="${(i * w).toFixed(2)}" y="${(14 - h).toFixed(2)}" width="${Math.max(0.6, w - 0.6).toFixed(2)}" height="${h.toFixed(2)}" rx="0.5"/>`;
    }).join("");
    const span = formatShortTime(s.spanSec * 1000);
    bar.innerHTML = `
      <span>Span <strong>${span}</strong></span>
      <span>Avg speed <strong>${s.n ? s.avgCps.toFixed(1) : 0}</strong> CPS · median <strong>${s.median}</strong></span>
      <span>Fast &gt;20: <strong class="${s.fast ? "text-warn" : ""}">${s.fast}</strong></span>
      <span>Long &gt;42: <strong>${s.longLines}</strong></span>
      <span>Overlaps: <strong class="${s.overlaps ? "text-bad" : ""}">${s.overlaps}</strong></span>
      <svg class="spark" viewBox="0 0 72 14" preserveAspectRatio="none" aria-label="Reading speed per cue">${spark}</svg>
      <span class="stat-link" id="statJumpLint">${icon("scan")}Linter</span>
      <span class="stat-link" id="statJumpStats">${icon("chart")}Stats</span>
    `;
    $("statJumpLint").addEventListener("click", openLint);
    $("statJumpStats").addEventListener("click", () => openModal("statsModal", () => renderStatsModal()));
  }

  function renderStatsModal() {
    const s = computeProjectStats();
    const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0) + "%";
    const hist = (title, labels, data, cls) => {
      const max = Math.max(1, ...data);
      return `<div class="hist-wrap"><div class="hist-title">${title}</div><div class="hist">${data.map((v, i) => `<div class="hist-bar ${cls(i)}" title="${labels[i]}: ${v} (${pct(v, s.n)})"><b>${v}</b><i style="height:${v ? Math.max(3, (v / max) * 70) : 0}px"></i><em>${labels[i]}</em></div>`).join("")}</div></div>`;
    };
    const card = (k, v, sub = "") => `<div class="stat-card"><span class="stat-k">${k}</span><span class="stat-v">${v}</span>${sub ? `<span class="stat-sub">${sub}</span>` : ""}</div>`;
    $("statsBody").innerHTML = `
      <div class="stats-grid">
        ${card("Cues", s.n, `${s.empty} empty`)}
        ${card("Characters", s.chars.toLocaleString(), `${s.words.toLocaleString()} words`)}
        ${card("Avg reading speed", s.n ? s.avgCps.toFixed(1) : 0, `median ${s.median} CPS`)}
        ${card("Subtitle time", s.durSum.toFixed(0) + "s", `${pct(s.durSum, s.spanSec)} of ${formatShortTime(s.spanSec * 1000)} span`)}
        ${card("Fast cues (>20 CPS)", s.fast, s.n ? pct(s.fast, s.n) : "")}
        ${card("Long lines (>42)", s.longLines)}
        ${card("Overlaps", s.overlaps)}
        ${card("Short (<1s)", s.shortDur, `longest ${s.longestDur.toFixed(1)}s`)}
      </div>
      ${hist("Reading speed distribution (CPS)", ["≤5", "6–10", "11–15", "16–20", "21–25", "26–30", "31–40", "40+"], s.cpsHist, (i) => (i >= 4 ? "hot" : i === 3 ? "warm" : ""))}
      ${hist("Duration distribution (seconds)", ["<0.5", "0.5–1", "1–2", "2–4", "4–6", "6–8", "8+"], s.durHist, (i) => (i === 0 ? "hot" : i === 1 ? "warm" : ""))}
      <div class="info-banner">${s.maxCpsIdx >= 0 ? `Fastest cue: <strong>#${s.maxCpsIdx + 1}</strong> at <strong>${s.maxCps} CPS</strong>. ` : ""}Longest line: <strong>${s.longestLine}</strong> chars${s.longestText ? ` — “${escapeHtml(s.longestText.slice(0, 80))}”` : ""}.</div>
    `;
  }

  function moveCue(idx, delta) {
    const target = idx + delta;
    if (target < 0 || target >= state.cues.length) return;
    pushCueHistory("Reorder cue");
    const [moved] = state.cues.splice(idx, 1);
    state.cues.splice(target, 0, moved);
    refreshCues();
  }
  function shiftAllCues(deltaMs) {
    if (!state.cues.length) return;
    pushCueHistory(`Shift all ${deltaMs > 0 ? "+" : ""}${deltaMs}ms`);
    state.cues.forEach((c) => {
      c.startMs = Math.max(0, c.startMs + deltaMs);
      c.endMs = Math.max(c.startMs + 200, c.endMs + deltaMs);
    });
    refreshCues();
    showToast(`Shifted all cues by ${deltaMs > 0 ? "+" : ""}${deltaMs}ms`, "ok");
  }

  // ------------------------------------------------------------------------
  // 17. Right Sidebar Sync, Playback (with loop), Video
  // ------------------------------------------------------------------------
  function syncStyleControlsFromState() {
    const s = getActiveEditingStyle();
    $("styleTargetLabel").textContent = state.activeTab === "lab" ? `Style Lab — ${state.labSlots[state.focusedLabSlot].label}` : "Main Editor Style";
    populateFontSelect();
    $("ctrlFontName").value = s.fontName;
    $("ctrlFontSize").value = s.fontSize; $("valFontSize").textContent = Math.round(s.fontSize);
    $("ctrlWeight").value = String(s.weight || (s.bold ? 700 : 400));
    $("ctrlItalic").checked = !!s.italic;
    $("ctrlRtl").checked = s.rtl !== false;
    $("ctrlSpacing").value = s.spacing || 0; $("valSpacing").textContent = s.spacing || 0;
    $("ctrlLineSpacing").value = s.lineSpacing || 1.25; $("valLineSpacing").textContent = Number(s.lineSpacing || 1.25).toFixed(2);
    $("ctrlPrimaryColor").value = s.primaryColor || "#ffffff";
    const primOp = Math.round((1 - (s.primaryAlpha || 0) / 255) * 100);
    $("ctrlPrimaryAlpha").value = primOp; $("valPrimaryOpacity").textContent = `${primOp}%`;
    $("ctrlOutlineEnabled").checked = s.outlineEnabled !== false;
    $("ctrlOutlineColor").value = s.outlineColor || "#000000";
    $("ctrlOutlineWidth").value = s.outlineWidth ?? 2.5; $("valOutlineWidth").textContent = s.outlineWidth ?? 2.5;
    $("ctrlShadowEnabled").checked = s.shadowEnabled !== false;
    $("ctrlShadowColor").value = s.shadowColor || "#000000";
    $("ctrlShadowDepth").value = s.shadowDepth ?? 2.5; $("valShadowDepth").textContent = s.shadowDepth ?? 2.5;
    $("ctrlShadowBlur").value = s.shadowBlur ?? 2; $("valShadowBlur").textContent = s.shadowBlur ?? 2;
    $("ctrlBoxEnabled").checked = s.borderStyle === 3;
    $("ctrlBackColor").value = s.backColor || "#000000";
    const backOp = Math.round((1 - (s.backAlpha || 0) / 255) * 100);
    $("ctrlBackOpacity").value = backOp; $("valBackOpacity").textContent = `${backOp}%`;
    $("ctrlMarginL").value = s.marginL ?? 60; $("valMarginL").textContent = Math.round(s.marginL ?? 60);
    $("ctrlMarginR").value = s.marginR ?? 60; $("valMarginR").textContent = Math.round(s.marginR ?? 60);
    $("ctrlMarginV").value = s.marginV ?? 64; $("valMarginV").textContent = Math.round(s.marginV ?? 64);
    document.querySelectorAll(".align-btn").forEach((b) => b.classList.toggle("active", Number(b.dataset.align) === Number(s.alignment || 2)));
    $("ctrlNarrationMode").value = s.narrationMode || "italic";
    $("ctrlNameMode").value = s.nameMode || "cyan";
    updateFontWarningBadge(); updateContrastMeter();
    refreshRangeFills($("sidebarRight"));
  }

  function updateDurationFromCues() {
    if (state.usingLocalVideo) return;
    const maxEnd = state.cues.reduce((m, c) => Math.max(m, c.endMs || 0), 20000);
    state.durationMs = Math.max(maxEnd + 1500, 15000);
    $("durationLabel").textContent = formatShortTime(state.durationMs);
  }
  function seekToMs(ms, fromCueClick = false) {
    state.forceShowSelected = !!fromCueClick;
    state.currentTimeMs = Math.max(0, Math.min(state.durationMs, ms));
    if (state.usingLocalVideo) { const v = $("videoPlayer"); if (Math.abs(v.currentTime - state.currentTimeMs / 1000) > 0.05) v.currentTime = state.currentTimeMs / 1000; }
    if (state.jassubInstance) state.jassubInstance.setCurrentTime(state.currentTimeMs / 1000);
    updateTransportUI();
    renderCssOverlayPreview();
  }
  function updateTransportUI() {
    const t = formatShortTime(state.currentTimeMs);
    const jumpBtn = $("btnJumpTime");
    if (jumpBtn && document.activeElement !== $("jumpTimeInput")) jumpBtn.textContent = t;
    $("durationLabel").textContent = formatShortTime(state.durationMs);
    $("seekSlider").value = state.durationMs > 0 ? Math.round((state.currentTimeMs / state.durationMs) * 1000) : 0;
    updateRangeFill($("seekSlider"));
    updateVisualPlayhead();
    const active = findCueAtTime(state.currentTimeMs);
    const activeId = active ? active.id : null;
    if (activeId !== state.activePlaybackCueId) {
      state.activePlaybackCueId = activeId;
      updateActiveRowHighlight();
      renderCssOverlayPreview();
    }
  }
  function updatePlayButton() {
    const btn = $("btnPlayPause");
    btn.classList.toggle("is-playing", state.playing);
    setIcon($("playIconUse"), state.playing ? "pause" : "play");
    btn.title = state.playing ? "Pause (Space)" : "Play (Space)";
    btn.setAttribute("aria-label", state.playing ? "Pause" : "Play");
  }
  function togglePlay() {
    if (state.playing) pausePlayback();
    else startPlayback();
  }
  function startPlayback() {
    state.playing = true;
    state.forceShowSelected = false;
    if (state.usingLocalVideo) $("videoPlayer").play().catch(() => { state.playing = false; updatePlayButton(); return; });
    lastTickTs = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(tick);
    updatePlayButton();
  }
  function pausePlayback() {
    state.playing = false;
    cancelAnimationFrame(rafId);
    if (state.usingLocalVideo) $("videoPlayer").pause();
    updatePlayButton();
  }
  function tick(ts) {
    if (!state.playing) return;
    const loopTarget = state.loopCue ? getSelectedCue() : null;
    if (state.usingLocalVideo) {
      const v = $("videoPlayer");
      state.currentTimeMs = v.currentTime * 1000;
      if (v.ended) { pausePlayback(); return; }
      if (loopTarget && state.currentTimeMs >= loopTarget.endMs) { v.currentTime = loopTarget.startMs / 1000; state.currentTimeMs = loopTarget.startMs; }
    } else {
      state.currentTimeMs += ts - lastTickTs; lastTickTs = ts;
      if (loopTarget && state.currentTimeMs >= loopTarget.endMs) state.currentTimeMs = loopTarget.startMs;
      else if (state.currentTimeMs >= state.durationMs) state.currentTimeMs = 0;
    }
    if (state.jassubInstance) state.jassubInstance.setCurrentTime(state.currentTimeMs / 1000);
    updateTransportUI();
    rafId = requestAnimationFrame(tick);
  }
  function toggleLoop() {
    state.loopCue = !state.loopCue;
    $("btnLoopCue").classList.toggle("active", state.loopCue);
    $("btnLoopCue").setAttribute("aria-pressed", String(state.loopCue));
    showToast(state.loopCue ? "Looping the selected cue" : "Loop off", "info", 1400);
  }

  function clearLocalVideo() {
    const vid = $("videoPlayer");
    pausePlayback();
    if (vid.src) URL.revokeObjectURL(vid.src);
    vid.removeAttribute("src");
    vid.classList.add("hidden");
    $("sceneBackdrop").classList.remove("hidden");
    $("videoInfoBar").classList.add("hidden");
    state.usingLocalVideo = false;
    state.videoBaseName = "arabic_subtitles";
    state.waveformPeaks = null;
    drawWaveform();
    updateDurationFromCues();
    renderScenes();
    updateVideoRectOverlay();
  }
  function loadVideoFile(file) {
    const vid = $("videoPlayer");
    if (vid.src) URL.revokeObjectURL(vid.src);
    vid.src = URL.createObjectURL(file);
    vid.muted = state.muted;
    vid.classList.remove("hidden");
    $("sceneBackdrop").classList.add("hidden");
    $("videoFileName").textContent = file.name;
    $("videoInfoBar").classList.remove("hidden");
    state.usingLocalVideo = true;
    state.videoBaseName = file.name.replace(/\.[^.]+$/, "");
    vid.onloadedmetadata = () => {
      state.durationMs = (vid.duration || 0) * 1000;
      updateTransportUI();
      updateVideoRectOverlay();
    };
    decodeVideoWaveform(file);
    renderScenes();
    showToast(`Loaded video: ${file.name}`, "ok");
  }

  // ------------------------------------------------------------------------
  // 18. Export
  // ------------------------------------------------------------------------
  function openExportModal(format = "ass") {
    state.exportFormat = format;
    exportNameDirty = false;
    openModal("exportModal");
    document.querySelectorAll(".export-tab").forEach((t) => t.classList.toggle("active", t.dataset.exportFormat === format));
    updateExportPreview();
  }
  function updateExportPreview() {
    const fmt = state.exportFormat;
    const scope = $("exportScope").value;
    const cues = scope === "selected" ? [getSelectedCue()].filter(Boolean) : scope === "style" ? [getSelectedCue() || createDefaultCues()[0]] : state.cues;
    const note = $("exportFormatNote");
    const selfCheck = $("assSelfCheck");
    $("exportResLabel").classList.toggle("hidden", fmt !== "ass");
    let content = "", ext = "ass";
    if (fmt === "ass") {
      const targetRes = $("exportPlayRes").value;
      const embedChecked = $("exportEmbedFont")?.checked;
      const matchFont = embedChecked ? (state.localPreviewFonts.find((f) => f.name.toLowerCase() === state.activeStyle.fontName.toLowerCase() && f.bytes) || state.localPreviewFonts.find((f) => f.bytes)) : null;
      const separateRoleStyles = !!$("exportRoleStyles")?.checked;
      const profileKey = $("exportPlayerProfile")?.value || "mpc-be";
      const pNotes = {
        "mpc-be": "MPC-BE / MPC Video Renderer: UTF-8 BOM + Encoding 178 + ScaledBorderAndShadow.",
        "vlc": "VLC: best with 1920×1080 PlayRes and locally installed fonts.",
        "potplayer": "PotPlayer: full V4+ Styles and embedded [Fonts] support.",
        "mpv": "mpv (libass): exact 1:1 match with the libass-WASM preview.",
        "jellyfin": "Jellyfin: install the chosen fonts on your Jellyfin server."
      };
      note.className = "info-banner";
      note.innerHTML = `<strong>${escapeHtml(pNotes[profileKey] || "")}</strong><br>Spec-correct <strong>ASS v4.00+</strong> (${targetRes === "4k" ? "3840×2160 4K UHD" : "1920×1080"}, UTF-8 BOM, centiseconds, <code>&amp;HAABBGGRR</code> colors, Arabic encoding <code>178</code>).`;
      content = generateASS(cues, state.activeStyle, { targetRes, embedFont: matchFont, separateRoleStyles });
      updateEmbedFontStatus();
      selfCheck.classList.remove("hidden");
      const parsed = parseASS(content);
      const st = parsed.styles[0];
      const ok = !!parsed.scriptInfo.PlayResX && !!st && parsed.events.length > 0;
      $("selfCheckStatus").textContent = ok ? "Valid ASS" : "Check";
      $("selfCheckStatus").className = "status-pill " + (ok ? "ok" : "err");
      $("selfCheckDetails").innerHTML = st ? `
        <div>PlayRes <strong>${escapeHtml(parsed.scriptInfo.PlayResX)}×${escapeHtml(parsed.scriptInfo.PlayResY)}</strong></div>
        <div>Font <strong>${escapeHtml(st.Fontname)}</strong></div>
        <div>Size <strong>${escapeHtml(st.Fontsize)}</strong></div>
        <div>Primary <strong>${escapeHtml(st.PrimaryColour)}</strong></div>
        <div>Outline <strong>${escapeHtml(st.OutlineColour)} (${escapeHtml(st.Outline)})</strong></div>
        <div>Align <strong>an${escapeHtml(st.Alignment)}</strong></div>
        <div>Margins <strong>${escapeHtml(st.MarginL)}/${escapeHtml(st.MarginR)}/${escapeHtml(st.MarginV)}</strong></div>
        <div>Events <strong>${parsed.events.length}</strong></div>
      ` : `<div>No style parsed.</div>`;
    } else if (fmt === "srt") {
      ext = "srt";
      note.className = "info-banner warn";
      note.innerHTML = "Plain <code>.SRT</code> keeps your text and RLM marks but cannot carry font, outline, shadow or position styling.";
      content = generateSRT(cues);
      selfCheck.classList.add("hidden");
    } else if (fmt === "vtt") {
      ext = "vtt";
      note.className = "info-banner";
      note.innerHTML = "WebVTT format for HTML5 web players (RLM marks kept, <code>\\N</code> line breaks).";
      content = generateVTT(cues);
      selfCheck.classList.add("hidden");
    } else {
      ext = "json";
      note.className = "info-banner";
      note.innerHTML = "Reusable style JSON config — import it again from <strong>Favorites → Import</strong>.";
      content = JSON.stringify({ type: "arabic-subtitle-studio-style", style: state.activeStyle }, null, 2);
      selfCheck.classList.add("hidden");
    }
    $("exportPreviewText").value = content;
    if (!exportNameDirty) $("exportFileName").value = `${state.videoBaseName}.${ext}`;
  }
  function downloadTextFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function downloadExport() {
    const name = $("exportFileName").value.trim() || `arabic_subtitles.${state.exportFormat}`;
    const raw = $("exportPreviewText").value;
    downloadTextFile(name, state.exportFormat === "ass" || state.exportFormat === "srt" ? "\uFEFF" + raw : raw, "text/plain;charset=utf-8");
    showToast(`Downloaded ${name}`, "ok");
  }

  // ------------------------------------------------------------------------
  // 19. Import (multi-file, smart encoding), Drop, Tabs
  // ------------------------------------------------------------------------
  function isSubtitleFile(name) { return /\.(srt|ass|ssa|vtt)$/i.test(name || ""); }
  async function readTextSmart(file) {
    const buf = await file.arrayBuffer();
    const utf8 = new TextDecoder("utf-8").decode(buf);
    const bad = (utf8.match(/\uFFFD/g) || []).length;
    if (bad / Math.max(1, utf8.length) < 0.005) return utf8;
    try { return new TextDecoder("windows-1256").decode(buf); } catch (_) { return utf8; }
  }
  async function loadFilesIntoCompare(files) {
    const loaded = [];
    for (const file of files) {
      try {
        const cues = parseAnySubtitleText(file.name, await readTextSmart(file));
        if (cues.length) loaded.push({ id: uid(), name: file.name, role: detectFileLanguage(cues), cues });
        else showToast(`No cues found in ${file.name}`, "warn");
      } catch (err) { showToast(`Could not read ${file.name}: ${err.message}`, "err"); }
    }
    if (!loaded.length) return showToast("No readable subtitle cues in those files", "err");
    state.compareFiles = loaded.slice(0, 6);
    switchTab("compare");
    showToast(`Comparing ${Math.min(loaded.length, 6)} subtitle file${loaded.length > 1 ? "s" : ""}`, "ok");
  }
  async function handleImportFile(file) {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (file.type.startsWith("video/") || /\.(mp4|mkv|webm|mov|m4v)$/i.test(lower)) { loadVideoFile(file); return; }
    if (/\.(ttf|otf|woff2?)$/i.test(lower)) { handleLocalFontUpload(file); return; }
    let text;
    try { text = await readTextSmart(file); } catch (err) { return showToast(`Could not read file: ${err.message}`, "err"); }
    if (lower.endsWith(".srt") || lower.endsWith(".vtt")) {
      const cues = parseSRT(text);
      if (!cues.length) return showToast("No valid cues found in that file.", "err");
      state.cues = cues; state.selectedCueId = cues[0].id; state.currentPage = 0; state.searchQuery = ""; $("searchCueInput").value = "";
      state.videoBaseName = file.name.replace(/\.[^.]+$/, "");
      state.undoStack = []; state.redoStack = [];
      refreshAll();
      showToast(`Imported ${cues.length} cues from ${lower.endsWith(".vtt") ? "VTT" : "SRT"}`, "ok");
    } else if (lower.endsWith(".ass") || lower.endsWith(".ssa")) {
      const parsed = parseASS(text);
      if (!parsed.events.length) return showToast("No Dialogue events found.", "err");
      pushStyleHistory();
      if (parsed.styles[0]) {
        const st = parsed.styles[0];
        const prim = assColorToHexAndAlpha(st.PrimaryColour), outl = assColorToHexAndAlpha(st.OutlineColour), back = assColorToHexAndAlpha(st.BackColour);
        state.activeStyle = {
          ...state.activeStyle,
          fontName: st.Fontname || state.activeStyle.fontName,
          fontSize: parseFloat(st.Fontsize) || state.activeStyle.fontSize,
          bold: Number(st.Bold) !== 0, weight: Number(st.Bold) !== 0 ? 700 : 400,
          italic: Number(st.Italic) !== 0,
          primaryColor: prim.hex, primaryAlpha: prim.alpha,
          outlineColor: outl.hex, outlineAlpha: outl.alpha,
          outlineWidth: parseFloat(st.Outline) || 0, outlineEnabled: (parseFloat(st.Outline) || 0) > 0,
          shadowDepth: parseFloat(st.Shadow) || 0, shadowEnabled: (parseFloat(st.Shadow) || 0) > 0,
          borderStyle: Number(st.BorderStyle) || 1,
          backColor: back.hex, backAlpha: back.alpha,
          alignment: Number(st.Alignment) || 2,
          marginL: parseInt(st.MarginL, 10) || 60, marginR: parseInt(st.MarginR, 10) || 60, marginV: parseInt(st.MarginV, 10) || 64
        };
        if (parsed.scriptInfo.PlayResX) state.activeStyle.playResX = parseInt(parsed.scriptInfo.PlayResX, 10) || PLAY_RES_X;
        if (parsed.scriptInfo.PlayResY) state.activeStyle.playResY = parseInt(parsed.scriptInfo.PlayResY, 10) || PLAY_RES_Y;
      }
      state.cues = parsed.events.map((ev) => {
        const rawText = (ev.Text || "").replace(/\{[^}]*\}/g, "").replace(/\\N/g, "\n").replace(/\\n/g, "\n").replace(/\\h/g, " ");
        return { id: uid(), startMs: assTimeToMs(ev.Start), endMs: assTimeToMs(ev.End), lines: rawText.split("\n").map((t) => ({ text: t, role: "dialogue" })) };
      });
      state.selectedCueId = state.cues[0].id; state.currentPage = 0; state.searchQuery = ""; $("searchCueInput").value = "";
      state.videoBaseName = file.name.replace(/\.[^.]+$/, "");
      state.undoStack = []; state.redoStack = [];
      refreshAll();
      showToast(`Imported ${state.cues.length} cues & style from ASS`, "ok");
    } else if (lower.endsWith(".json")) {
      try {
        const data = JSON.parse(text);
        if (data.cues && data.activeStyle) {
          applyLoadedData(data);
          state.selectedCueId = state.cues[0]?.id || null;
          refreshAll(); showToast("Imported project JSON", "ok");
        } else if (data.style) {
          setActiveEditingStyle({ ...createDefaultStyle(), ...data.style }, true);
          showToast("Imported style JSON", "ok");
        } else showToast("JSON does not look like a project or style file.", "warn");
      } catch (err) { showToast(`Invalid JSON: ${err.message}`, "err"); }
    } else return showToast("Unsupported file. Drop .srt, .ass, .vtt, video, font, or .json.", "err");
  }
  function handleFiles(fileList) {
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return;
    const subs = files.filter((f) => isSubtitleFile(f.name));
    if (subs.length >= 2) {
      files.filter((f) => !isSubtitleFile(f.name)).forEach((f) => handleImportFile(f));
      loadFilesIntoCompare(subs);
      return;
    }
    files.forEach((f) => handleImportFile(f));
  }
  function setupGlobalDrop() {
    const overlay = $("dropOverlay");
    let dragCounter = 0;
    window.addEventListener("dragenter", (e) => { e.preventDefault(); dragCounter++; overlay.classList.remove("hidden"); });
    window.addEventListener("dragover", (e) => e.preventDefault());
    window.addEventListener("dragleave", () => { dragCounter = Math.max(0, dragCounter - 1); if (dragCounter === 0) overlay.classList.add("hidden"); });
    window.addEventListener("drop", (e) => {
      e.preventDefault(); dragCounter = 0; overlay.classList.add("hidden");
      handleFiles(e.dataTransfer?.files);
    });
  }

  function applyTabLayout() {
    const app = $("app");
    const split = state.tabSplit[state.activeTab] ?? DEFAULT_SPLIT.editor;
    document.documentElement.style.setProperty("--stage-split", split);
    setBottomCollapsed(!!state.tabCollapsed[state.activeTab]);
    const pref = state.tabSidebars[state.activeTab] || DEFAULT_SIDEBARS.editor;
    state.hideLeft = !pref.left; state.hideRight = !pref.right;
    syncSidebarCollapseUI();
  }
  function setBottomCollapsed(collapsed) {
    $("timelinePanel").classList.toggle("collapsed", collapsed);
    $("app").classList.toggle("bottom-collapsed", collapsed);
    setTimeout(updateVideoRectOverlay, 60);
  }
  function switchTab(tab, { keepLayout = false } = {}) {
    state.activeTab = tab;
    document.querySelectorAll(".mode-tab").forEach((b) => {
      const active = b.dataset.tab === tab;
      b.classList.toggle("active", active); b.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${tab}`));
    syncStyleControlsFromState();
    if (!keepLayout) applyTabLayout();
    if (tab === "fonts") renderFontComparison();
    if (tab === "lab") renderLab();
    if (tab === "compare") renderCompareTab();
    if (tab === "editor") setTimeout(updateVideoRectOverlay, 0);
  }

  function insertIntoTextarea(textarea, snippet) {
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? textarea.value.length;
    const real = snippet === "\\u200F" ? RLM : snippet;
    beginTextSession();
    textarea.value = textarea.value.slice(0, start) + real + textarea.value.slice(end);
    const cursor = start + (real.length === 2 && (real === "«»" || real === '""' || real === "()") ? 1 : real.length);
    textarea.focus();
    textarea.setSelectionRange(cursor, cursor);
    textarea.dispatchEvent(new Event("input"));
  }

  function bindStyleInput(id, updater) {
    const el = $(id);
    if (!el) return;
    let armed = false;
    const handler = () => {
      if (!armed) { pushStyleHistory(); armed = true; }
      updater(getActiveEditingStyle(), el);
      syncStyleControlsFromState();
      schedulePreviewRender();
      if (state.activeTab === "lab") renderLab();
      scheduleSave();
    };
    el.addEventListener("input", handler);
    el.addEventListener("change", () => { handler(); armed = false; });
  }

  function bindTimecodeInput(id, apply) {
    const el = $(id);
    el.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); el.blur(); } });
    el.addEventListener("focus", () => el.select());
    el.addEventListener("change", () => {
      const ms = parseTimecode(el.value);
      if (ms === null) { showToast("Invalid time — use h:mm:ss.mmm or m:ss.mmm", "err"); renderCueEditor(); return; }
      pushCueHistory("Change timing");
      apply(Math.max(0, ms));
      refreshCues();
    });
  }

  function setCueBoundary(side) {
    const c = getSelectedCue();
    if (!c) return;
    pushCueHistory(side === "in" ? "Set in point" : "Set out point");
    if (side === "in") c.startMs = Math.max(0, Math.min(state.currentTimeMs, c.endMs - 200));
    else c.endMs = Math.max(c.startMs + 200, Math.min(state.usingLocalVideo ? state.durationMs : Infinity, state.currentTimeMs));
    refreshCues();
    showToast(`${side === "in" ? "In" : "Out"} → ${formatShortTime(side === "in" ? c.startMs : c.endMs)}`, "ok", 1200);
  }

  // Mobile bottom sheet for the cue editor
  function openMobileEditor() { if (isMobile()) $("cueEditorCard").classList.add("open"); }
  function closeMobileEditor() { $("cueEditorCard").classList.remove("open"); }
  function closeDrawers() { document.querySelectorAll(".sidebar.open").forEach((s) => s.classList.remove("open")); }

  // Generic modal helpers
  function openModal(id, before) {
    if (before) before();
    $(id).classList.remove("hidden");
    const first = $(id).querySelector("input:not([type=hidden]), textarea");
    if (first) setTimeout(() => first.focus(), 30);
  }
  function closeTopModal() {
    const open = Array.from(document.querySelectorAll(".modal-backdrop:not(.hidden)"));
    if (!open.length) return false;
    open[open.length - 1].classList.add("hidden");
    return true;
  }
  function openLint() { openModal("lintModal", renderLintModal); }
  function openReplace() { $("replaceResultNote").classList.add("hidden"); openModal("replaceModal"); }
  function openSync() {
    if (state.cues.length) {
      $("syncFirstTc").value = msToTimecode(state.cues[0].startMs);
      $("syncLastTc").value = msToTimecode(state.cues[state.cues.length - 1].startMs);
    }
    openModal("syncModal");
  }
  function openShortcuts() { openModal("shortcutsModal"); }
  function focusSearch() { $("searchCueInput").focus(); $("searchCueInput").select(); }

  // ------------------------------------------------------------------------
  // 20. Event wiring
  // ------------------------------------------------------------------------
  function wireEvents() {
    document.querySelectorAll(".mode-tab").forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));
    document.querySelectorAll("[data-open-sidebar]").forEach((b) => b.addEventListener("click", (e) => {
      e.stopPropagation();
      closeDrawers();
      $(b.dataset.openSidebar === "left" ? "sidebarLeft" : "sidebarRight").classList.add("open");
    }));
    document.querySelectorAll("[data-close-sidebar]").forEach((b) => b.addEventListener("click", () => closeDrawers()));
    $("stage").addEventListener("click", (e) => { if (!e.target.closest(".sidebar")) closeDrawers(); });
    $("btnMobileEditor").addEventListener("click", () => $("cueEditorCard").classList.contains("open") ? closeMobileEditor() : openMobileEditor());
    const editorClose = document.createElement("button");
    editorClose.className = "btn btn-icon btn-sm cue-editor-close";
    editorClose.innerHTML = icon("x");
    editorClose.title = "Done"; editorClose.setAttribute("aria-label", "Close cue editor");
    editorClose.addEventListener("click", closeMobileEditor);
    document.querySelector(".cue-editor-title").appendChild(editorClose);

    // Top bar
    $("btnFixArabic").addEventListener("click", fixAllCuesArabicRtl);
    $("btnUndo").addEventListener("click", undo);
    $("btnRedo").addEventListener("click", redo);
    $("btnToggleLeftSidebar").addEventListener("click", () => toggleSidebar("left"));
    $("btnToggleRightSidebar").addEventListener("click", () => toggleSidebar("right"));
    $("btnOpenLint").addEventListener("click", openLint);
    $("btnOpenCmd").addEventListener("click", openCmdPalette);
    $("btnOpenHelp").addEventListener("click", openShortcuts);
    $("btnOpenStats").addEventListener("click", () => openModal("statsModal", renderStatsModal));
    $("btnImportSub").addEventListener("click", () => $("fileImportSub").click());
    $("fileImportSub").addEventListener("change", (e) => { handleFiles(e.target.files); e.target.value = ""; });
    $("btnImportStyleJson").addEventListener("click", () => $("fileImportStyleJson").click());
    $("fileImportStyleJson").addEventListener("change", (e) => { handleFiles(e.target.files); e.target.value = ""; });
    $("btnOpenExport").addEventListener("click", () => openExportModal("ass"));
    $("btnOpenMpcGuide").addEventListener("click", () => { $("exportModal").classList.add("hidden"); openModal("mpcGuideModal"); });
    $("btnOpenReplace").addEventListener("click", openReplace);

    // Generic modal close (backdrop click + close buttons), with the dialog resolving on close
    document.querySelectorAll("[data-close-modal]").forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.closeModal === "dialogModal") closeDialog(null);
      else $(b.dataset.closeModal).classList.add("hidden");
    }));
    document.querySelectorAll(".modal-backdrop").forEach((bg) => bg.addEventListener("click", (e) => {
      if (e.target !== bg) return;
      if (bg.id === "dialogModal") closeDialog(null);
      else if (bg.id === "cmdPaletteModal") bg.classList.add("hidden");
    }));
    $("btnDialogOk").addEventListener("click", acceptDialog);
    $("btnDialogCancel").addEventListener("click", () => closeDialog(null));
    $("dialogInput").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); acceptDialog(); } });

    // Compare tab
    $("btnCmpAddFiles").addEventListener("click", () => $("fileCmpInput").click());
    $("fileCmpInput").addEventListener("change", (e) => { handleFiles(e.target.files); e.target.value = ""; });
    $("btnCmpAddCurrent").addEventListener("click", () => {
      if (state.compareFiles.length >= 6) return showToast("Max 6 files in Compare.", "warn");
      state.compareFiles.push({ id: uid(), name: `${state.videoBaseName} (Editor)`, role: detectFileLanguage(state.cues), cues: state.cues.map((c) => ({ ...c, lines: c.lines.map((l) => ({ ...l })) })) });
      renderCompareTab();
      showToast("Added current Editor subtitles to Compare", "ok");
    });
    $("btnCmpLoadDemo").addEventListener("click", () => { loadCompareDemo(); });
    $("btnCmpCopyReport").addEventListener("click", copyCompareReport);
    $("btnCmpClearAll").addEventListener("click", async () => {
      if (state.compareFiles.length && await confirmDialog("Clear comparison", "Remove all files from the comparison?", "Clear", true)) { state.compareFiles = []; renderCompareTab(); }
    });
    $("cmpSearchInput").addEventListener("input", (e) => { state.cmpSearch = e.target.value; renderCompareTab(); });
    $("cmpTolerance").addEventListener("change", (e) => { state.cmpToleranceMs = Number(e.target.value); renderCompareTab(); });
    document.querySelectorAll("[data-cmp-filter]").forEach((btn) => btn.addEventListener("click", () => {
      state.cmpFilter = btn.dataset.cmpFilter;
      document.querySelectorAll("[data-cmp-filter]").forEach((b) => b.classList.toggle("active", b === btn));
      renderCompareTab();
    }));

    // Preview HUD
    $("btnCinemaMode").addEventListener("click", toggleCinema);
    $("btnFullscreen").addEventListener("click", toggleFullscreen);
    $("btnTryLibass").addEventListener("click", tryInitLibass);
    $("rendererBadge").addEventListener("click", () => { if (state.rendererMode !== "libass") tryInitLibass(); });
    $("btnAbCompare").addEventListener("click", () => {
      state.abEnabled = !state.abEnabled;
      $("btnAbCompare").classList.toggle("active", state.abEnabled);
      syncAbLayerVisibility(); renderCssOverlayPreview();
      if (state.abEnabled) showToast("A/B Split on — drag the gold divider to compare", "info");
    });
    $("btnSnapshotA").addEventListener("click", () => {
      state.snapshotA = cloneStyle(state.activeStyle);
      scheduleSave(); renderCssOverlayPreview();
      showToast("Captured current style as Snapshot A", "ok");
    });
    $("btnToggleSafeArea").addEventListener("click", () => $("safeGuides").classList.toggle("hidden"));
    $("cropMaskSelect").addEventListener("change", applyCropMask);
    $("backdropExposure").addEventListener("input", (e) => {
      const f = `brightness(${e.target.value}%)`;
      $("sceneBackdrop").style.filter = f; $("videoPlayer").style.filter = f;
    });

    // Transport
    $("btnPlayPause").addEventListener("click", togglePlay);
    $("btnStepBack").addEventListener("click", () => seekToMs(state.currentTimeMs - 2000));
    $("btnStepFwd").addEventListener("click", () => seekToMs(state.currentTimeMs + 2000));
    $("btnLoopCue").addEventListener("click", toggleLoop);
    $("btnMute").addEventListener("click", () => {
      state.muted = !state.muted;
      $("videoPlayer").muted = state.muted;
      setIcon($("muteIconUse"), state.muted ? "mute" : "volume");
    });
    $("seekSlider").addEventListener("input", (e) => seekToMs((Number(e.target.value) / 1000) * state.durationMs));
    $("btnJumpTime").addEventListener("click", () => {
      $("btnJumpTime").classList.add("hidden");
      const inp = $("jumpTimeInput");
      inp.classList.remove("hidden");
      inp.value = formatShortTime(state.currentTimeMs);
      inp.focus(); inp.select();
    });
    $("jumpTimeInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const ms = parseTimecode(e.target.value);
        if (ms !== null) seekToMs(ms); else showToast("Invalid time", "err");
        e.target.blur();
      } else if (e.key === "Escape") { e.target.value = ""; e.target.blur(); }
    });
    $("jumpTimeInput").addEventListener("blur", () => { $("jumpTimeInput").classList.add("hidden"); $("btnJumpTime").classList.remove("hidden"); updateTransportUI(); });

    // Video
    $("btnUploadVideo").addEventListener("click", () => $("fileUploadVideo").click());
    $("fileUploadVideo").addEventListener("change", (e) => { if (e.target.files[0]) loadVideoFile(e.target.files[0]); e.target.value = ""; });
    $("btnClearVideo").addEventListener("click", clearLocalVideo);

    // Timeline header
    $("searchCueInput").addEventListener("input", (e) => { state.searchQuery = e.target.value; state.currentPage = 0; renderTimeline(); });
    $("btnShiftMinus").addEventListener("click", () => shiftAllCues(-250));
    $("btnShiftPlus").addEventListener("click", () => shiftAllCues(250));
    $("btnOpenSync").addEventListener("click", openSync);
    $("btnCollapseTimeline").addEventListener("click", () => {
      state.tabCollapsed[state.activeTab] = !state.tabCollapsed[state.activeTab];
      saveJson(LS.prefs, "collapsed", state.tabCollapsed);
      setBottomCollapsed(state.tabCollapsed[state.activeTab]);
    });
    $("btnAddCue").addEventListener("click", () => {
      pushCueHistory("Add cue");
      const last = state.cues[state.cues.length - 1], startMs = last ? last.endMs + 250 : 0;
      const nc = { id: uid(), startMs, endMs: startMs + 3500, lines: [{ text: "سطر جديد…", role: "dialogue" }] };
      state.cues.push(nc);
      updateDurationFromCues();
      selectCue(nc.id);
      scheduleSave();
      if (!isMobile()) $("editCueText").focus();
    });
    $("btnMergeNext").addEventListener("click", () => {
      const idx = state.cues.findIndex((c) => c.id === state.selectedCueId);
      if (idx === -1 || idx >= state.cues.length - 1) return showToast("Select a cue that has a next cue to merge.", "warn");
      pushCueHistory("Merge cue");
      const cur = state.cues[idx], next = state.cues[idx + 1];
      cur.endMs = Math.max(cur.endMs, next.endMs);
      cur.lines = [...(cur.lines || []), ...(next.lines || [])];
      state.cues.splice(idx + 1, 1);
      refreshCues();
      showToast("Merged with next cue", "ok");
    });
    $("btnSortCues").addEventListener("click", () => { pushCueHistory("Sort cues"); state.cues.sort((a, b) => a.startMs - b.startMs); refreshCues(); showToast("Sorted all cues by start time", "ok"); });
    $("btnSnapEnd").addEventListener("click", () => {
      const idx = state.cues.findIndex((c) => c.id === state.selectedCueId);
      if (idx === -1 || idx >= state.cues.length - 1) return showToast("No next cue to snap to.", "warn");
      pushCueHistory("Snap end");
      const cur = state.cues[idx], next = state.cues[idx + 1];
      cur.endMs = Math.max(cur.startMs + 250, next.startMs - 80);
      refreshCues();
      showToast("Snapped cue end to next cue (−80ms)", "ok");
    });
    $("btnDuplicateCue").addEventListener("click", duplicateCue);
    $("btnDeleteCue").addEventListener("click", deleteCue);
    $("btnPrevPage").addEventListener("click", () => { state.currentPage--; renderTimeline(); });
    $("btnNextPage").addEventListener("click", () => { state.currentPage++; renderTimeline(); });

    // Cue editor
    $("editCueText").addEventListener("focus", beginTextSession);
    $("editCueText").addEventListener("blur", () => { state.textSession = false; });
    $("editCueText").addEventListener("input", () => {
      if (!state.playing) state.forceShowSelected = true;
      const cue = getSelectedCue(); if (!cue) return;
      cue.lines = $("editCueText").value.split("\n").map((t, i) => ({ text: t, role: cue.lines[i]?.role || "dialogue" }));
      renderRlmVisualizer($("editCueText").value);
      const stats = computeCueStats(cue);
      $("cueCpsBadge").textContent = `${stats.cps} CPS`;
      $("cueCpsBadge").className = "chip " + (stats.cps <= 17 ? "chip-ok" : stats.cps <= 22 ? "chip-warn" : "chip-bad");
      $("cueCharBadge").textContent = `${stats.maxLine} chars`;
      $("cueCharBadge").className = "chip " + (stats.maxLine <= 42 ? "chip-ok" : "chip-warn");
      const idx = state.cues.indexOf(cue);
      validateCue(cue, idx);
      scheduleSave();
      clearTimeout(renderTimeline._t);
      renderTimeline._t = setTimeout(() => renderTimeline(), 160);
      schedulePreviewRender();
    });
    $("editCueText").addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") { e.preventDefault(); duplicateCue(); }
    });
    bindTimecodeInput("editStartTc", (ms) => { const c = getSelectedCue(); if (c) c.startMs = Math.min(ms, c.endMs - 200); });
    bindTimecodeInput("editEndTc", (ms) => { const c = getSelectedCue(); if (c) c.endMs = Math.max(ms, c.startMs + 200); });
    $("btnSetIn").addEventListener("click", () => setCueBoundary("in"));
    $("btnSetOut").addEventListener("click", () => setCueBoundary("out"));
    document.querySelectorAll("[data-insert]").forEach((b) => b.addEventListener("click", () => insertIntoTextarea($("editCueText"), b.dataset.insert)));
    $("btnSplitTwoLines").addEventListener("click", () => {
      const ta = $("editCueText"), words = ta.value.trim().split(/\s+/);
      if (words.length < 2 || ta.value.includes("\n")) return showToast("Needs a single line with 2+ words", "warn");
      beginTextSession();
      const mid = Math.ceil(words.length / 2);
      ta.value = `${words.slice(0, mid).join(" ")}\n${words.slice(mid).join(" ")}`;
      ta.dispatchEvent(new Event("input")); renderCueEditor(); ta.focus();
    });
    $("btnAddDialogueDash").addEventListener("click", () => {
      const ta = $("editCueText");
      beginTextSession();
      ta.value = ta.value.split("\n").map((l) => (l.trim().startsWith("-") ? l : `- ${l.trim()}`)).join("\n");
      ta.dispatchEvent(new Event("input")); renderCueEditor(); ta.focus();
    });
    $("btnToggleRlmViz").addEventListener("click", () => {
      state.showRlmViz = !state.showRlmViz;
      $("btnToggleRlmViz").classList.toggle("active", state.showRlmViz);
      renderRlmVisualizer($("editCueText").value);
    });
    const sampleSel = $("sampleCueSelect");
    SAMPLE_CUES.forEach((sc, i) => { const o = document.createElement("option"); o.value = String(i); o.textContent = sc.label; sampleSel.appendChild(o); });
    sampleSel.addEventListener("change", () => {
      const sc = SAMPLE_CUES[Number(sampleSel.value)], cue = getSelectedCue();
      if (!sc || !cue) return;
      pushCueHistory("Load sample");
      cue.lines = sc.lines.map((l) => ({ ...l }));
      refreshCues(); sampleSel.value = "";
    });

    // Project
    $("btnSavePreset").addEventListener("click", async () => {
      const name = await promptDialog("Save style as preset", "Preset name", `${getActiveEditingStyle().fontName} ${getActiveEditingStyle().fontSize}px`);
      if (!name) return;
      const p = { id: uid(), name, builtin: false, style: cloneStyle(getActiveEditingStyle()) };
      state.customPresets.push(p); state.activePresetId = p.id;
      renderPresets(); scheduleSave(); showToast(`Saved preset "${name}"`, "ok");
    });
    $("btnExportProject").addEventListener("click", () => {
      downloadTextFile(`${state.videoBaseName}_project.json`, JSON.stringify({
        cues: state.cues, enRefCues: state.enRefCues, activeStyle: state.activeStyle, snapshotA: state.snapshotA,
        presets: state.customPresets, favorites: state.favorites, labSlots: state.labSlots,
        meta: { app: "Arabic Subtitle Studio", exportedAt: new Date().toISOString() }
      }, null, 2), "application/json");
      showToast("Project exported as .JSON", "ok");
    });
    $("btnResetAll").addEventListener("click", async () => {
      if (!(await confirmDialog("Reset everything?", "Cues, style, presets, favorites and lab slots return to the default demo project. Export first if you want to keep your work.", "Reset all", true))) return;
      await clearPersistedProject();
      state.cues = createDefaultCues(); state.selectedCueId = state.cues[0].id;
      state.activeStyle = cloneStyle(BUILTIN_PRESETS[0].style); state.activePresetId = BUILTIN_PRESETS[0].id;
      state.snapshotA = cloneStyle(BUILTIN_PRESETS[4].style);
      state.customPresets = []; state.favorites = []; state.enRefCues = []; state.searchQuery = ""; $("searchCueInput").value = "";
      state.labSlots = state.labSlots.map((sl, i) => ({ ...sl, style: cloneStyle(BUILTIN_PRESETS[[0, 4, 5, 6][i]].style) }));
      state.sceneId = DEMO_SCENES[0].id;
      if (state.usingLocalVideo) clearLocalVideo(); else applySceneBackdrop();
      state.undoStack = []; state.redoStack = [];
      refreshAll(); updateUndoRedoButtons();
      showToast("Reset to the default project", "ok");
    });
    $("btnResetStyle").addEventListener("click", () => { setActiveEditingStyle(BUILTIN_PRESETS[0].style, true); state.activePresetId = BUILTIN_PRESETS[0].id; renderPresets(); showToast("Style reset", "ok"); });

    // Replace modal
    $("btnRunReplace").addEventListener("click", () => {
      const find = $("findText").value, rep = $("replaceText").value.replace(/\\n/g, "\n");
      const useRx = $("replaceUseRegex").checked;
      if (!find) return showToast("Type something to find.", "warn");
      let count = 0;
      pushCueHistory("Replace all");
      try {
        if (useRx) {
          const rx = new RegExp(find, "g");
          state.cues.forEach((c) => c.lines.forEach((l) => {
            l.text = l.text.replace(rx, (match, ...args) => {
              count++;
              const groups = args.slice(0, -2).filter((g) => typeof g !== "number");
              return rep.replace(/\$(\d+)/g, (_, n) => (groups[n - 1] ?? ""));
            });
          }));
        } else {
          state.cues.forEach((c) => c.lines.forEach((l) => {
            if (!l.text.includes(find)) return;
            count += l.text.split(find).length - 1;
            l.text = l.text.split(find).join(rep);
          }));
        }
      } catch (err) {
        popLastHistory();
        $("replaceResultNote").textContent = `Regex error: ${err.message}`;
        $("replaceResultNote").className = "info-banner err";
        $("replaceResultNote").classList.remove("hidden");
        return;
      }
      if (!count) popLastHistory();
      $("replaceResultNote").textContent = count ? `Replaced ${count} occurrence(s).` : "No matches found.";
      $("replaceResultNote").className = "info-banner " + (count ? "ok" : "warn");
      $("replaceResultNote").classList.remove("hidden");
      refreshCues();
    });
    $("replaceModal").addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.tagName !== "TEXTAREA") { e.preventDefault(); $("btnRunReplace").click(); } });

    // Export modal
    document.querySelectorAll(".export-tab").forEach((tab) => tab.addEventListener("click", () => {
      state.exportFormat = tab.dataset.exportFormat;
      exportNameDirty = false;
      document.querySelectorAll(".export-tab").forEach((t) => t.classList.toggle("active", t === tab));
      updateExportPreview();
    }));
    $("exportScope").addEventListener("change", updateExportPreview);
    $("exportPlayRes").addEventListener("change", updateExportPreview);
    $("exportPlayerProfile").addEventListener("change", updateExportPreview);
    $("exportRoleStyles").addEventListener("change", updateExportPreview);
    $("exportEmbedFont").addEventListener("change", updateExportPreview);
    $("exportFileName").addEventListener("input", () => { exportNameDirty = true; });
    $("exportModal").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.id !== "exportPreviewText") { e.preventDefault(); downloadExport(); }
    });
    $("btnCopyExport").addEventListener("click", () => copyText($("exportPreviewText").value, "Export copied to clipboard"));
    $("btnDownloadExport").addEventListener("click", downloadExport);

    // FFmpeg helper
    const updateFfmpegCmd = () => {
      const mkv = ($("ffMkvName").value || "movie.mkv").trim();
      const base = mkv.replace(/\.[^.]+$/, "");
      const streams = ($("ffStreams").value || "2").split(",").map((s) => s.trim()).filter(Boolean);
      $("ffCmdOut").textContent = `ffmpeg -i "${mkv}" ${streams.map((st) => `-map 0:${st} -c:s copy "${base}.track${st}.srt"`).join(" ")}`;
    };
    $("ffMkvName").addEventListener("input", updateFfmpegCmd);
    $("ffStreams").addEventListener("input", updateFfmpegCmd);
    $("btnCopyFfmpeg").addEventListener("click", () => copyText($("ffCmdOut").textContent, "FFmpeg command copied"));

    // Fonts tab
    $("btnDetectFonts").addEventListener("click", detectInstalledFonts);
    $("btnUploadLocalFont").addEventListener("click", () => $("fileUploadLocalFont").click());
    $("fileUploadLocalFont").addEventListener("change", (e) => { Array.from(e.target.files || []).forEach(handleLocalFontUpload); e.target.value = ""; });
    document.querySelectorAll("[data-font-filter]").forEach((btn) => btn.addEventListener("click", () => {
      state.fontFilter = btn.dataset.fontFilter;
      document.querySelectorAll("[data-font-filter]").forEach((b) => b.classList.toggle("active", b === btn));
      renderFontComparison();
    }));
    $("fontSearchInput").addEventListener("input", (e) => { state.fontSearch = e.target.value; renderFontComparison(); });
    ["compareSentence", "compareSize", "compareWeight", "compareOutline"].forEach((id) => {
      $(id).addEventListener("input", renderFontComparison);
      $(id).addEventListener("change", renderFontComparison);
    });
    $("btnCopySlotStyle").addEventListener("click", () => { state.clipboardStyle = cloneStyle(state.labSlots[state.focusedLabSlot].style); $("btnPasteSlotStyle").disabled = false; showToast("Copied slot style", "ok"); });
    $("btnPasteSlotStyle").addEventListener("click", () => { if (!state.clipboardStyle) return; pushStyleHistory(); state.labSlots[state.focusedLabSlot].style = cloneStyle(state.clipboardStyle); renderLab(); syncStyleControlsFromState(); scheduleSave(); });

    // Right sidebar style controls
    bindStyleInput("ctrlFontName", (s, el) => { s.fontName = el.value; });
    bindStyleInput("ctrlFontSize", (s, el) => { s.fontSize = Number(el.value); });
    bindStyleInput("ctrlWeight", (s, el) => { s.weight = Number(el.value); s.bold = s.weight >= 700; });
    bindStyleInput("ctrlItalic", (s, el) => { s.italic = el.checked; });
    bindStyleInput("ctrlRtl", (s, el) => { s.rtl = el.checked; });
    bindStyleInput("ctrlSpacing", (s, el) => { s.spacing = Number(el.value); });
    bindStyleInput("ctrlLineSpacing", (s, el) => { s.lineSpacing = Number(el.value); });
    bindStyleInput("ctrlPrimaryColor", (s, el) => { s.primaryColor = el.value; });
    bindStyleInput("ctrlPrimaryAlpha", (s, el) => { s.primaryAlpha = Math.round((1 - Number(el.value) / 100) * 255); });
    bindStyleInput("ctrlOutlineEnabled", (s, el) => { s.outlineEnabled = el.checked; });
    bindStyleInput("ctrlOutlineColor", (s, el) => { s.outlineColor = el.value; });
    bindStyleInput("ctrlOutlineWidth", (s, el) => { s.outlineWidth = Number(el.value); });
    bindStyleInput("ctrlShadowEnabled", (s, el) => { s.shadowEnabled = el.checked; });
    bindStyleInput("ctrlShadowColor", (s, el) => { s.shadowColor = el.value; });
    bindStyleInput("ctrlShadowDepth", (s, el) => { s.shadowDepth = Number(el.value); });
    bindStyleInput("ctrlShadowBlur", (s, el) => { s.shadowBlur = Number(el.value); });
    bindStyleInput("ctrlBoxEnabled", (s, el) => { s.borderStyle = el.checked ? 3 : 1; });
    bindStyleInput("ctrlBackColor", (s, el) => { s.backColor = el.value; });
    bindStyleInput("ctrlBackOpacity", (s, el) => { s.backAlpha = Math.round((1 - Number(el.value) / 100) * 255); });
    bindStyleInput("ctrlMarginL", (s, el) => { s.marginL = Number(el.value); });
    bindStyleInput("ctrlMarginR", (s, el) => { s.marginR = Number(el.value); });
    bindStyleInput("ctrlMarginV", (s, el) => { s.marginV = Number(el.value); });
    bindStyleInput("ctrlNarrationMode", (s, el) => { s.narrationMode = el.value; });
    bindStyleInput("ctrlNameMode", (s, el) => { s.nameMode = el.value; });
    document.querySelectorAll(".align-btn").forEach((btn) => btn.addEventListener("click", () => {
      pushStyleHistory();
      getActiveEditingStyle().alignment = Number(btn.dataset.align);
      syncStyleControlsFromState(); schedulePreviewRender(); if (state.activeTab === "lab") renderLab(); scheduleSave();
    }));
    document.querySelectorAll("[data-swatch]").forEach((sw) => sw.addEventListener("click", () => {
      pushStyleHistory();
      getActiveEditingStyle().primaryColor = sw.dataset.swatch;
      syncStyleControlsFromState(); schedulePreviewRender(); if (state.activeTab === "lab") renderLab(); scheduleSave();
    }));
    // Keep range tracks filled while dragging
    document.addEventListener("input", (e) => updateRangeFill(e.target));

    // EN reference
    $("btnLoadEnRef").addEventListener("click", () => $("fileImportEnRef").click());
    $("fileImportEnRef").addEventListener("change", async (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      const parsed = parseSRT(await readTextSmart(file));
      if (!parsed.length) return showToast("No valid cues found in the reference file.", "err");
      state.enRefCues = parsed;
      refreshCues();
      showToast(`Loaded ${parsed.length} reference cues`, "ok");
    });
    $("btnClearEnRef").addEventListener("click", () => { state.enRefCues = []; refreshCues(); showToast("Reference track removed", "info"); });

    // Sync modal
    document.querySelectorAll("[data-fps-ratio]").forEach((b) => b.addEventListener("click", () => applyFpsStretch(parseFloat(b.dataset.fpsRatio))));
    $("btnApplyTwoPointSync").addEventListener("click", applyTwoPointSync);
    $("btnFixOverlaps").addEventListener("click", autoFixOverlaps);

    // Linter
    $("btnRescanLint").addEventListener("click", renderLintModal);
    $("btnApplyCleanupRules").addEventListener("click", applySelectedCleanupRules);
    document.querySelectorAll("[data-lint-filter]").forEach((btn) => btn.addEventListener("click", () => {
      state.lintFilter = btn.dataset.lintFilter;
      document.querySelectorAll("[data-lint-filter]").forEach((b) => b.classList.toggle("active", b === btn));
      renderLintModal();
    }));

    // Command palette
    $("cmdSearchInput").addEventListener("input", (e) => renderCmdList(e.target.value));
    $("cmdSearchInput").addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); if (cmdItems.length) { cmdIndex = (cmdIndex + 1) % cmdItems.length; highlightCmd(); } }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (cmdItems.length) { cmdIndex = (cmdIndex - 1 + cmdItems.length) % cmdItems.length; highlightCmd(); } }
      else if (e.key === "Enter") { e.preventDefault(); cmdItems[cmdIndex]?.click(); }
    });

    // Fullscreen & cinema
    const updateFullscreenBtn = () => {
      const active = !!document.fullscreenElement || $("previewShell").classList.contains("pseudo-fullscreen");
      $("btnFullscreen").classList.toggle("active", active);
      setIcon($("btnFullscreen").querySelector("use"), active ? "minimize" : "maximize");
      $("btnFullscreen").title = active ? "Exit fullscreen (Esc)" : "Fullscreen preview (F)";
      setTimeout(updateVideoRectOverlay, 60); setTimeout(updateVideoRectOverlay, 240);
    };
    document.addEventListener("fullscreenchange", updateFullscreenBtn);
    document.addEventListener("webkitfullscreenchange", updateFullscreenBtn);

    window.addEventListener("resize", () => { updateVideoRectOverlay(); drawWaveform(); if (isMobile()) syncSidebarCollapseUI(); });
    if (window.ResizeObserver) new ResizeObserver(() => { updateVideoRectOverlay(); }).observe($("previewViewport"));

    window.addEventListener("keydown", onKeyDown);
  }

  function duplicateCue() {
    const c = getSelectedCue(); if (!c) return;
    pushCueHistory("Duplicate cue");
    const copy = { id: uid(), startMs: c.endMs + 200, endMs: c.endMs + 200 + Math.max(500, c.endMs - c.startMs), lines: c.lines.map((l) => ({ ...l })) };
    state.cues.splice(state.cues.indexOf(c) + 1, 0, copy);
    updateDurationFromCues();
    selectCue(copy.id);
    scheduleSave();
  }
  function deleteCue() {
    if (state.cues.length <= 1) return showToast("Keep at least one cue.", "warn");
    const idx = state.cues.findIndex((c) => c.id === state.selectedCueId);
    if (idx === -1) return;
    pushCueHistory("Delete cue");
    const label = (state.cues[idx].lines || []).map((l) => l.text).join(" ").slice(0, 40);
    state.cues.splice(idx, 1);
    state.selectedCueId = state.cues[Math.max(0, idx - 1)].id;
    refreshCues();
    showToast(`Deleted cue "${label}"`, "ok");
  }
  function toggleCinema() {
    const on = $("app").classList.toggle("cinema-mode");
    if (on) closeDrawers();
    setTimeout(updateVideoRectOverlay, 60);
  }
  async function toggleFullscreen() {
    const shell = $("previewShell");
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        await (document.exitFullscreen?.() || document.webkitExitFullscreen?.());
        shell.classList.remove("pseudo-fullscreen");
        return;
      }
      if (shell.classList.contains("pseudo-fullscreen")) { shell.classList.remove("pseudo-fullscreen"); return; }
      if (shell.requestFullscreen) await shell.requestFullscreen();
      else if (shell.webkitRequestFullscreen) shell.webkitRequestFullscreen();
      else shell.classList.add("pseudo-fullscreen");
    } catch (_) { shell.classList.add("pseudo-fullscreen"); }
  }

  function onKeyDown(e) {
    const t = e.target;
    const tag = (t.tagName || "").toLowerCase();
    const typing = tag === "input" || tag === "textarea" || tag === "select" || t.isContentEditable;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();

    if (!$("dialogModal").classList.contains("hidden")) {
      if (e.key === "Escape") { e.preventDefault(); closeDialog(null); }
      else if (e.key === "Enter") { e.preventDefault(); acceptDialog(); }
      return;
    }
    if (e.key === "Escape") {
      if (closeTopModal()) { if (isMobile()) closeMobileEditor(); return; }
      if ($("cueEditorCard").classList.contains("open")) { closeMobileEditor(); return; }
      if ($("app").classList.contains("cinema-mode")) { toggleCinema(); return; }
      if (document.fullscreenElement || document.webkitFullscreenElement || $("previewShell").classList.contains("pseudo-fullscreen")) { toggleFullscreen(); return; }
      if (document.querySelector(".sidebar.open")) { closeDrawers(); return; }
      if (tag === "input" || tag === "textarea") { t.blur(); return; }
      return;
    }
    if (mod && k === "k") { e.preventDefault(); $("cmdPaletteModal").classList.contains("hidden") ? openCmdPalette() : $("cmdPaletteModal").classList.add("hidden"); return; }
    if (mod && k === "s") { e.preventDefault(); openExportModal("ass"); return; }
    if (mod && k === "h") { e.preventDefault(); openReplace(); return; }
    if (typing) return;
    if (mod && k === "f") { e.preventDefault(); focusSearch(); return; }
    if (mod && k === "d") { e.preventDefault(); duplicateCue(); return; }
    if (mod && (k === "z" || k === "y")) { e.preventDefault(); if (k === "y" || e.shiftKey) redo(); else undo(); return; }
    if (document.querySelector(".modal-backdrop:not(.hidden)")) return;

    if (e.code === "Space") {
      if (tag === "button") document.activeElement.blur();
      e.preventDefault(); togglePlay();
    }
    else if (e.key === "ArrowLeft" && e.shiftKey) { e.preventDefault(); nudgeCue(-50); }
    else if (e.key === "ArrowRight" && e.shiftKey) { e.preventDefault(); nudgeCue(50); }
    else if (e.altKey && e.key === "ArrowLeft") { e.preventDefault(); stepCue(-1); }
    else if (e.altKey && e.key === "ArrowRight") { e.preventDefault(); stepCue(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); seekToMs(state.currentTimeMs - 2000); }
    else if (e.key === "ArrowRight") { e.preventDefault(); seekToMs(state.currentTimeMs + 2000); }
    else if (e.key === "ArrowUp") { e.preventDefault(); stepCue(-1); }
    else if (e.key === "ArrowDown") { e.preventDefault(); stepCue(1); }
    else if (e.key === "Home") { e.preventDefault(); jumpToEdge(false); }
    else if (e.key === "End") { e.preventDefault(); jumpToEdge(true); }
    else if (e.key === "PageUp") { if (state.currentPage > 0) { state.currentPage--; renderTimeline(); } }
    else if (e.key === "PageDown") { state.currentPage++; renderTimeline(); }
    else if (e.key === "[") toggleSidebar("left");
    else if (e.key === "]") toggleSidebar("right");
    else if (k === "j") stepCue(1);
    else if (k === "k") stepCue(-1);
    else if (k === "i") setCueBoundary("in");
    else if (k === "o") setCueBoundary("out");
    else if (k === "l") toggleLoop();
    else if (k === "f") toggleFullscreen();
    else if (k === "c") toggleCinema();
    else if (k === "?") openShortcuts();
    else if (e.key === "/") { e.preventDefault(); focusSearch(); }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); deleteCue(); }
  }
  function nudgeCue(delta) {
    const c = getSelectedCue();
    if (!c) return;
    pushCueHistory(`Nudge ${delta > 0 ? "+" : ""}${delta}ms`);
    c.startMs = Math.max(0, c.startMs + delta);
    c.endMs = Math.max(c.startMs + 200, c.endMs + delta);
    refreshCues();
  }
  function toggleSidebar(side) {
    const pref = state.tabSidebars[state.activeTab] || { left: true, right: true };
    pref[side] = !pref[side];
    state.hideLeft = !pref.left; state.hideRight = !pref.right;
    saveJson(LS.prefs, "sidebars", state.tabSidebars);
    syncSidebarCollapseUI();
  }
  function syncSidebarCollapseUI() {
    const app = $("app");
    const mobile = isMobile();
    app.classList.toggle("hide-left", !mobile && !!state.hideLeft);
    app.classList.toggle("hide-right", !mobile && !!state.hideRight);
    const bl = $("btnToggleLeftSidebar"), br = $("btnToggleRightSidebar");
    if (bl) { bl.classList.toggle("active", !state.hideLeft); bl.setAttribute("aria-pressed", String(!state.hideLeft)); }
    if (br) { br.classList.toggle("active", !state.hideRight); br.setAttribute("aria-pressed", String(!state.hideRight)); }
    setTimeout(updateVideoRectOverlay, 40);
  }

  // ------------------------------------------------------------------------
  // 21. Linter modal, cleanup rules
  // ------------------------------------------------------------------------
  function runBidiLint() {
    const issues = [];
    state.cues.forEach((cue, idx) => {
      const stats = computeCueStats(cue);
      if (stats.cps > 22) {
        issues.push({ cueId: cue.id, idx, sev: "warn", title: `Cue #${idx + 1}: Fast reading speed (${stats.cps} CPS)`, snippet: (cue.lines || []).map((l) => l.text).join(" ") });
      }
      if (cue.endMs <= cue.startMs) {
        issues.push({ cueId: cue.id, idx, sev: "err", title: `Cue #${idx + 1}: End time <= start time`, snippet: `${msToAssTime(cue.startMs)} → ${msToAssTime(cue.endMs)}` });
      }
      if (idx > 0 && cue.startMs < state.cues[idx - 1].endMs) {
        issues.push({ cueId: cue.id, idx, sev: "err", title: `Cue #${idx + 1}: Overlaps cue #${idx}`, snippet: (cue.lines || []).map((l) => l.text).join(" ") });
      }
      (cue.lines || []).forEach((ln) => {
        const t = ln.text || "";
        if (!t.trim()) return;
        if (isStandaloneEnglish(t)) return;
        if (hasArabic(t) && /^[.\-…،؛!؟]/.test(t) && !t.startsWith(RLM)) {
          issues.push({ cueId: cue.id, idx, sev: "warn", title: `Cue #${idx + 1}: Leading punctuation missing RLM (U+200F)`, snippet: t });
        }
        if (hasArabic(t) && /[A-Za-z]{2,}|\d+[A-Za-z]|[A-Za-z]\d+/.test(t)) {
          issues.push({ cueId: cue.id, idx, sev: "info", title: `Cue #${idx + 1}: Mixed Arabic + English code/acronym (verify visual order)`, snippet: t });
        }
        if (/[|~]/.test(t)) {
          issues.push({ cueId: cue.id, idx, sev: "warn", title: `Cue #${idx + 1}: Possible OCR junk character (| or ~)`, snippet: t });
        }
        if (t.includes("...")) {
          issues.push({ cueId: cue.id, idx, sev: "info", title: `Cue #${idx + 1}: ASCII triple dots (...) instead of ellipsis (…)`, snippet: t });
        }
        if (/[یک]/.test(t)) {
          issues.push({ cueId: cue.id, idx, sev: "warn", title: `Cue #${idx + 1}: Persian yeh/kaf (ی/ک) detected`, snippet: t });
        }
      });
    });

    const badge = $("lintBadgeCount");
    if (badge) {
      badge.textContent = String(issues.length);
      badge.classList.toggle("has-issues", issues.length > 0);
    }
    return issues;
  }

  function renderLintModal() {
    const all = runBidiLint();
    const f = state.lintFilter;
    const issues = f === "all" ? all : all.filter((i) => i.sev === f);
    const counts = { err: all.filter((i) => i.sev === "err").length, warn: all.filter((i) => i.sev === "warn").length, info: all.filter((i) => i.sev === "info").length };
    $("lintSummaryText").innerHTML = all.length
      ? `<strong>${all.length}</strong> finding(s) across ${state.cues.length} cues — <span class="text-bad">${counts.err} error</span> · <span class="text-warn">${counts.warn} warning</span> · <span class="text-info">${counts.info} info</span>`
      : `All ${state.cues.length} cues look clean.`;
    document.querySelectorAll("[data-lint-filter]").forEach((b) => {
      const key = b.dataset.lintFilter;
      b.textContent = key === "all" ? `All ${all.length}` : key === "err" ? `Errors ${counts.err}` : key === "warn" ? `Warnings ${counts.warn}` : `Info ${counts.info}`;
    });
    const list = $("lintIssueList");
    list.innerHTML = "";
    if (!issues.length) {
      list.innerHTML = `<div class="info-banner ok">${icon("check")}No ${f === "all" ? "" : f + " "}issues detected. ${all.length ? "Try another filter." : ""}</div>`;
      return;
    }
    const maxShow = 300;
    issues.slice(0, maxShow).forEach((iss) => {
      const row = document.createElement("div");
      row.className = "lint-issue";
      row.innerHTML = `
        <span class="lint-issue-sev ${iss.sev}">${iss.sev}</span>
        <div class="lint-issue-body">
          <div class="lint-issue-title">${escapeHtml(iss.title)}</div>
          <div class="lint-issue-snippet">${escapeHtml(iss.snippet)}</div>
        </div>
      `;
      row.addEventListener("click", () => {
        closeTopModal();
        selectCue(iss.cueId);
      });
      list.appendChild(row);
    });
    if (issues.length > maxShow) list.appendChild(Object.assign(document.createElement("div"), { className: "muted", textContent: `…and ${issues.length - maxShow} more. Use the filters above.` }));
  }

  function balanceTwoLines(text) {
    const clean = text.replace(/\u200F|\u200E/g, "").trim();
    if (clean.length <= 42 || clean.includes("\n")) return text;
    const words = clean.split(/\s+/);
    if (words.length < 4) return text;
    let bestIdx = 1, bestDiff = Infinity;
    for (let i = 1; i < words.length; i++) {
      const l1 = words.slice(0, i).join(" ").length;
      const l2 = words.slice(i).join(" ").length;
      const diff = Math.abs(l1 - l2);
      if (diff < bestDiff) { bestDiff = diff; bestIdx = i; }
    }
    return `${words.slice(0, bestIdx).join(" ")}\n${words.slice(bestIdx).join(" ")}`;
  }

  function applySelectedCleanupRules() {
    const rRlm = $("ruleRlm").checked, rEll = $("ruleEllipsis").checked, rPer = $("rulePersian").checked, rTash = $("ruleStripTashkeel").checked, rBal = $("ruleBalanceLines").checked;
    let touched = 0;
    pushCueHistory("Apply cleanup rules");
    state.cues.forEach((cue) => {
      const newLines = [];
      (cue.lines || []).forEach((ln) => {
        let t = ln.text || "";
        const orig = t;
        if (!isStandaloneEnglish(t)) {
          if (rPer) t = t.replace(/ی/g, "ي").replace(/ک/g, "ك");
          if (rTash) t = t.replace(/[\u064B-\u065F\u0670]/g, "");
          if (rEll) t = t.replace(/\.{3,}/g, "…");
          t = t.replace(/[^\S\r\n]{2,}/g, " ").trim();
          if (rBal && cue.lines.length === 1) {
            const bal = balanceTwoLines(t);
            if (bal.includes("\n")) {
              bal.split("\n").forEach((part) => newLines.push({ text: rRlm ? fixArabicLine(part).text : part, role: ln.role }));
              touched++;
              return;
            }
          }
          if (rRlm) t = fixArabicLine(t).text;
        }
        if (t !== orig) touched++;
        newLines.push({ text: t, role: ln.role });
      });
      cue.lines = newLines;
    });
    if (!touched) popLastHistory();
    refreshCues();
    renderLintModal();
    showToast(touched ? `Cleanup complete — ${touched} line(s) updated` : "Nothing to clean up", touched ? "ok" : "info");
  }

  // ------------------------------------------------------------------------
  // 22. Resizable panes (sidebars, stage split, cue editor width) & accordion
  // ------------------------------------------------------------------------
  function clampNum(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function bindAxisDrag(handle, { onStart, onMove, onEnd, onDblClick }) {
    if (!handle) return;
    let active = false, startX = 0, startY = 0, ctx = null;
    handle.addEventListener("pointerdown", (e) => {
      active = true; startX = e.clientX; startY = e.clientY;
      ctx = onStart ? onStart(e) : null;
      handle.classList.add("dragging"); handle.setPointerCapture(e.pointerId);
      document.body.style.cursor = getComputedStyle(handle).cursor; document.body.style.userSelect = "none";
    });
    handle.addEventListener("pointermove", (e) => { if (active) onMove(e.clientX - startX, e.clientY - startY, ctx); });
    const stop = () => { if (!active) return; active = false; handle.classList.remove("dragging"); document.body.style.cursor = ""; document.body.style.userSelect = ""; if (onEnd) onEnd(ctx); };
    handle.addEventListener("pointerup", stop); handle.addEventListener("pointercancel", stop);
    if (onDblClick) handle.addEventListener("dblclick", () => onDblClick());
  }
  function applyPaneWidths() {
    const set = (k, v, fallback) => { const n = clampNum(Number(loadJson(LS.panes, k, fallback)) || fallback, 190, 800); document.documentElement.style.setProperty(k === "l" ? "--sidebar-l-w" : k === "r" ? "--sidebar-r-w" : "--editor-w", `${n}px`); return n; };
    return { l: set("l", 0, 240), r: set("r", 0, 300), e: set("e", 0, 440) };
  }
  function setupResizablePanes() {
    const cssVar = (name) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
    const saveOne = (k, v) => saveJson(LS.panes, k, Math.round(v));
    const stageDrag = { onStart: (e) => { const r = $("stage"); const cs = getComputedStyle(r); const rect = r.getBoundingClientRect(); const inner = rect.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom); return { ratio0: (e.clientY - rect.top - parseFloat(cs.paddingTop)) / inner, h: inner }; } };
    bindAxisDrag($("resizeLeft"), {
      onStart: () => cssVar("--sidebar-l-w"),
      onMove: (dx, _, w0) => { const w = clampNum(w0 + dx, 190, 460); document.documentElement.style.setProperty("--sidebar-l-w", `${w}px`); updateVideoRectOverlay(); },
      onEnd: (w0) => saveOne("l", cssVar("--sidebar-l-w")),
      onDblClick: () => { document.documentElement.style.setProperty("--sidebar-l-w", "240px"); saveOne("l", 240); updateVideoRectOverlay(); }
    });
    bindAxisDrag($("resizeRight"), {
      onStart: () => cssVar("--sidebar-r-w"),
      onMove: (dx, _, w0) => { const w = clampNum(w0 - dx, 220, 520); document.documentElement.style.setProperty("--sidebar-r-w", `${w}px`); updateVideoRectOverlay(); },
      onEnd: () => saveOne("r", cssVar("--sidebar-r-w")),
      onDblClick: () => { document.documentElement.style.setProperty("--sidebar-r-w", "300px"); saveOne("r", 300); updateVideoRectOverlay(); }
    });
    bindAxisDrag($("resizeStage"), {
      ...stageDrag,
      onMove: (dx, dy, c) => { const v = clampNum(c.ratio0 + dy / c.h, 0.2, 0.82); state.tabSplit[state.activeTab] = v; document.documentElement.style.setProperty("--stage-split", v); updateVideoRectOverlay(); },
      onEnd: () => saveJson(LS.prefs, "split", state.tabSplit),
      onDblClick: () => { const d = DEFAULT_SPLIT[state.activeTab]; state.tabSplit[state.activeTab] = d; document.documentElement.style.setProperty("--stage-split", d); saveJson(LS.prefs, "split", state.tabSplit); setTimeout(updateVideoRectOverlay, 30); }
    });
    bindAxisDrag($("resizeBottom"), {
      onStart: () => cssVar("--editor-w"),
      onMove: (dx, _, w0) => { const w = clampNum(w0 - dx, 300, 760); document.documentElement.style.setProperty("--editor-w", `${w}px`); },
      onEnd: () => saveOne("e", cssVar("--editor-w")),
      onDblClick: () => { document.documentElement.style.setProperty("--editor-w", "440px"); saveOne("e", 440); }
    });
  }
  function setupAccordion() {
    const collapsed = loadJson(LS.prefs, "sections", {});
    document.querySelectorAll(".panel-section[data-sec]").forEach((sec) => {
      const key = sec.dataset.sec;
      if (collapsed[key]) sec.classList.add("collapsed");
      const toggle = () => { sec.classList.toggle("collapsed"); saveJson(LS.prefs, "sections", { ...loadJson(LS.prefs, "sections", {}), [key]: sec.classList.contains("collapsed") }); };
      sec.querySelector(".sec-title")?.addEventListener("click", toggle);
      sec.querySelector(".sec-chevron")?.addEventListener("click", toggle);
    });
  }

  // ------------------------------------------------------------------------
  // 23. Command palette
  // ------------------------------------------------------------------------
  let cmdItems = [];
  function getCommands() {
    return [
      { label: "Export .ASS (1080p)", cat: "Export", run: () => { $("exportPlayRes").value = "1080p"; openExportModal("ass"); } },
      { label: "Export .ASS (4K UHD)", cat: "Export", run: () => { $("exportPlayRes").value = "4k"; openExportModal("ass"); } },
      { label: "Export .SRT (plain + RLM)", cat: "Export", run: () => openExportModal("srt") },
      { label: "Export .VTT (web)", cat: "Export", run: () => openExportModal("vtt") },
      { label: "Export project .JSON", cat: "Export", run: () => $("btnExportProject").click() },
      { label: "Export style .JSON", cat: "Export", run: () => openExportModal("style-json") },
      { label: "Import subtitles, video, font or project…", cat: "File", run: () => $("fileImportSub").click() },
      { label: "Load video backdrop…", cat: "File", run: () => $("fileUploadVideo").click() },
      { label: "Load English reference track (.SRT)", cat: "File", run: () => $("fileImportEnRef").click() },
      { label: "Open project statistics", cat: "File", run: () => openModal("statsModal", renderStatsModal) },
      { label: "Fix Arabic RTL & punctuation", cat: "Cleanup", run: fixAllCuesArabicRtl },
      { label: "Open Bidi & OCR linter", cat: "Cleanup", run: openLint },
      { label: "Find & replace across all cues", cat: "Cleanup", run: openReplace },
      { label: "Normalize Persian ی/ک → ي/ك", cat: "Cleanup", run: () => { pushCueHistory("Normalize Persian"); state.cues.forEach((c) => c.lines.forEach((l) => { l.text = l.text.replace(/ی/g, "ي").replace(/ک/g, "ك"); })); refreshCues(); showToast("Normalized Persian letters", "ok"); } },
      { label: "Strip tashkeel (diacritics)", cat: "Cleanup", run: () => { pushCueHistory("Strip tashkeel"); state.cues.forEach((c) => c.lines.forEach((l) => { l.text = l.text.replace(/[\u064B-\u065F\u0670]/g, ""); })); refreshCues(); showToast("Stripped tashkeel", "ok"); } },
      { label: "Shift all cues −250ms", cat: "Timing", run: () => shiftAllCues(-250) },
      { label: "Shift all cues +250ms", cat: "Timing", run: () => shiftAllCues(250) },
      { label: "Open sync / FPS drift / overlap fixer", cat: "Timing", run: openSync },
      { label: "Auto-fix overlaps (80ms min gap)", cat: "Timing", run: autoFixOverlaps },
      { label: "Sort cues by start time", cat: "Timing", run: () => $("btnSortCues").click() },
      { label: "Add cue", cat: "Cue", run: () => $("btnAddCue").click() },
      { label: "Duplicate selected cue", cat: "Cue", run: duplicateCue },
      { label: "Delete selected cue", cat: "Cue", run: deleteCue },
      { label: "Merge with next cue", cat: "Cue", run: () => $("btnMergeNext").click() },
      { label: "Next / previous cue (↓ / ↑)", cat: "Cue", run: () => stepCue(1) },
      { label: "Loop selected cue (L)", cat: "Playback", run: toggleLoop },
      { label: "Play / pause (Space)", cat: "Playback", run: togglePlay },
      { label: "Toggle A/B split compare", cat: "Preview", run: () => $("btnAbCompare").click() },
      { label: "Capture A/B snapshot (Set A)", cat: "Preview", run: () => $("btnSnapshotA").click() },
      { label: "Toggle cinema view (C)", cat: "Preview", run: toggleCinema },
      { label: "Toggle fullscreen (F)", cat: "Preview", run: toggleFullscreen },
      { label: "Toggle title-safe guides", cat: "Preview", run: () => $("btnToggleSafeArea").click() },
      ...DEMO_SCENES.map((s) => ({ label: `Scene: ${s.name}`, cat: "Scene", run: () => { state.sceneId = s.id; if (state.usingLocalVideo) clearLocalVideo(); applySceneBackdrop(); renderScenes(); if (state.activeTab === "lab") renderLab(); scheduleSave(); } })),
      { label: "Studio tab", cat: "Navigate", run: () => switchTab("editor") },
      { label: "Fonts tab", cat: "Navigate", run: () => switchTab("fonts") },
      { label: "Style Lab tab", cat: "Navigate", run: () => switchTab("lab") },
      { label: "Compare files tab", cat: "Navigate", run: () => switchTab("compare") },
      { label: "Collapse / expand timeline panel", cat: "View", run: () => $("btnCollapseTimeline").click() },
      { label: "Toggle left (Library) panel", cat: "View", run: () => toggleSidebar("left") },
      { label: "Toggle right (Style) panel", cat: "View", run: () => toggleSidebar("right") },
      { label: "Show keyboard shortcuts (?)", cat: "Help", run: openShortcuts },
      { label: "Open MPC-BE / VLC loading guide", cat: "Help", run: () => openModal("mpcGuideModal") },
      ...[...BUILTIN_PRESETS, ...state.customPresets].map((p) => ({ label: `Apply preset: ${p.name}`, cat: "Preset", run: () => { state.activePresetId = p.id; setActiveEditingStyle(p.style, true); renderPresets(); showToast(`Applied "${p.name}"`, "ok"); } }))
    ];
  }
  function fuzzy(q, s) {
    let i = 0;
    for (const ch of s) { if (ch === q[i]) i++; if (i === q.length) return true; }
    return q.length === 0;
  }
  function openCmdPalette() {
    openModal("cmdPaletteModal", () => { $("cmdSearchInput").value = ""; renderCmdList(""); });
  }
  function renderCmdList(query) {
    const q = query.trim().toLowerCase();
    const list = $("cmdList");
    list.innerHTML = "";
    const cmds = getCommands().filter((c) => !q || fuzzy(q, c.label.toLowerCase()) || fuzzy(q, c.cat.toLowerCase()));
    let lastCat = null;
    cmds.forEach((cmd) => {
      if (cmd.cat !== lastCat) { const g = document.createElement("div"); g.className = "cmd-group"; g.textContent = cmd.cat; list.appendChild(g); lastCat = cmd.cat; }
      const btn = document.createElement("button");
      btn.className = "cmd-item";
      btn.innerHTML = `<span>${escapeHtml(cmd.label)}</span><span class="cmd-cat">${escapeHtml(cmd.cat)}</span>`;
      btn.addEventListener("click", () => { $("cmdPaletteModal").classList.add("hidden"); cmd.run(); });
      list.appendChild(btn);
    });
    if (!cmds.length) list.innerHTML = `<div class="cmd-empty">No commands match “${escapeHtml(query)}”.</div>`;
    cmdItems = Array.from(list.querySelectorAll(".cmd-item"));
    cmdIndex = 0;
    highlightCmd();
  }
  function highlightCmd() {
    cmdItems.forEach((b, i) => b.classList.toggle("active", i === cmdIndex));
    cmdItems[cmdIndex]?.scrollIntoView({ block: "nearest" });
  }

  // ------------------------------------------------------------------------
  // 24. Waveform, crop masks
  // ------------------------------------------------------------------------
  async function decodeVideoWaveform(file) {
    try {
      if (file.size > 150 * 1024 * 1024) return; // skip huge remuxes in browser RAM
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const buf = await file.arrayBuffer();
      const ctx = new AudioCtx();
      const decoded = await ctx.decodeAudioData(buf);
      const data = decoded.getChannelData(0);
      const buckets = 360;
      const blockSize = Math.floor(data.length / buckets);
      const peaks = new Float32Array(buckets);
      for (let i = 0; i < buckets; i++) {
        let max = 0;
        const start = i * blockSize;
        for (let j = 0; j < blockSize; j += 16) {
          const v = Math.abs(data[start + j] || 0);
          if (v > max) max = v;
        }
        peaks[i] = max;
      }
      state.waveformPeaks = peaks;
      drawWaveform();
      ctx.close().catch(() => {});
    } catch (_) {
      state.waveformPeaks = null;
    }
  }

  function drawWaveform() {
    const canvas = $("waveformCanvas");
    if (!canvas) return;
    const w = canvas.clientWidth || 600;
    const h = canvas.clientHeight || 28;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, w, h);
    if (!state.waveformPeaks) return;
    const peaks = state.waveformPeaks;
    const barW = w / peaks.length;
    ctx.fillStyle = "rgba(120, 165, 255, 0.55)";
    for (let i = 0; i < peaks.length; i++) {
      const amp = Math.max(1, peaks[i] * (h - 2));
      ctx.fillRect(i * barW, (h - amp) / 2, Math.max(1, barW - 0.5), amp);
    }
  }

  function applyCropMask() {
    const val = $("cropMaskSelect").value;
    const topEl = $("cropMaskTop");
    const botEl = $("cropMaskBottom");
    if (val === "none") {
      topEl.classList.add("hidden");
      botEl.classList.add("hidden");
      return;
    }
    const targetRatio = parseFloat(val);
    const frameRatio = 16 / 9;
    const barPct = Math.max(0, ((1 - frameRatio / targetRatio) / 2) * 100);
    topEl.style.height = `${barPct.toFixed(2)}%`;
    botEl.style.height = `${barPct.toFixed(2)}%`;
    topEl.classList.remove("hidden");
    botEl.classList.remove("hidden");
  }

  // ------------------------------------------------------------------------
  // 25. FPS sync & overlaps (history-aware)
  // ------------------------------------------------------------------------
  function applyFpsStretch(ratio) {
    pushCueHistory(`FPS stretch ×${ratio.toFixed(4)}`);
    state.cues.forEach((c) => {
      c.startMs = Math.max(0, Math.round(c.startMs * ratio));
      c.endMs = Math.max(c.startMs + 200, Math.round(c.endMs * ratio));
    });
    refreshCues();
    showToast(`Applied FPS stretch ×${ratio.toFixed(4)}`, "ok");
  }
  function applyTwoPointSync() {
    if (state.cues.length < 2) return showToast("Need at least 2 cues for two-point sync.", "warn");
    const newFirst = parseTimecode($("syncFirstTc").value), newLast = parseTimecode($("syncLastTc").value);
    if (newFirst === null || newLast === null) return showToast("Enter both times as h:mm:ss.mmm", "err");
    const oldFirst = state.cues[0].startMs, oldLast = state.cues[state.cues.length - 1].startMs;
    if (oldLast <= oldFirst || newLast <= newFirst) return showToast("Last time must be greater than first time.", "warn");
    const scale = (newLast - newFirst) / (oldLast - oldFirst);
    pushCueHistory("Two-point sync");
    state.cues.forEach((c) => {
      c.startMs = Math.max(0, Math.round(newFirst + (c.startMs - oldFirst) * scale));
      c.endMs = Math.max(c.startMs + 200, Math.round(newFirst + (c.endMs - oldFirst) * scale));
    });
    refreshCues();
    closeTopModal();
    showToast(`Two-point sync applied (scale ×${scale.toFixed(4)})`, "ok");
  }
  function autoFixOverlaps() {
    const gap = Math.max(0, Number($("minGapMs").value) || 80);
    pushCueHistory("Fix overlaps");
    state.cues.sort((a, b) => a.startMs - b.startMs);
    let fixed = 0;
    for (let i = 0; i < state.cues.length - 1; i++) {
      const cur = state.cues[i], next = state.cues[i + 1];
      if (cur.endMs > next.startMs - gap) { cur.endMs = Math.max(cur.startMs + 250, next.startMs - gap); fixed++; }
    }
    if (!fixed) popLastHistory();
    refreshCues();
    showToast(fixed ? `Fixed ${fixed} overlap(s) with ${gap}ms min gap` : "No overlaps found", fixed ? "ok" : "info");
  }

  // ------------------------------------------------------------------------
  // 26. Compare multiple files
  // ------------------------------------------------------------------------
  function parseAnySubtitleText(fileName, text) {
    const lower = fileName.toLowerCase();
    if (lower.endsWith(".ass") || lower.endsWith(".ssa")) {
      const parsed = parseASS(text);
      return parsed.events.map((ev) => {
        const raw = (ev.Text || "").replace(/\{[^}]*\}/g, "").replace(/\\N/g, "\n").replace(/\\n/g, "\n").replace(/\\h/g, " ");
        return {
          id: uid(),
          startMs: assTimeToMs(ev.Start),
          endMs: assTimeToMs(ev.End),
          lines: raw.split("\n").map((t) => ({ text: t, role: "dialogue" }))
        };
      });
    }
    // Handles both .srt and .vtt seamlessly
    return parseSRT(text);
  }

  function detectFileLanguage(cues) {
    let arCount = 0;
    let total = 0;
    for (const c of cues.slice(0, 60)) {
      const t = (c.lines || []).map((l) => l.text).join(" ");
      if (!t.trim()) continue;
      total++;
      if (hasArabic(t)) arCount++;
    }
    return total > 0 && arCount / total >= 0.3 ? "ar" : "en";
  }

  function analyzeCueIssues(cue, role) {
    const issues = [];
    const lines = cue.lines || [];
    for (const ln of lines) {
      const t = ln.text || "";
      if (!t.trim()) continue;
      if (/[|~]/.test(t)) issues.push("OCR junk (|/~)");
      if (t.includes("...")) issues.push("ASCII ...");
      if (role === "ar") {
        if (/[یک]/.test(t)) issues.push("Persian ی/ک");
        if (hasArabic(t) && /^[.\-…،؛!؟]/.test(t) && !t.startsWith(RLM)) issues.push("Missing RLM");
      }
    }
    return [...new Set(issues)];
  }

  function scoreCompareFile(file, missingCount) {
    const cues = file.cues || [];
    if (!cues.length) return { score: 0, avgCps: 0, fastPct: 0, issueCount: 0, maxLine: 0 };
    let cpsSum = 0, fastCount = 0, issueCount = 0, maxLine = 0;
    cues.forEach((c) => {
      const st = computeCueStats(c);
      cpsSum += st.cps;
      if (st.cps > 22) fastCount++;
      if (st.maxLine > maxLine) maxLine = st.maxLine;
      issueCount += analyzeCueIssues(c, file.role).length;
    });
    const avgCps = cpsSum / cues.length;
    const fastPct = Math.round((fastCount / cues.length) * 100);
    // Cleanliness score 0-100: penalize missing lines, OCR/bidi issues, fast CPS, overly long lines
    const penalty =
      Math.min(35, missingCount * 2.5) +
      Math.min(30, (issueCount / Math.max(1, cues.length)) * 55) +
      Math.min(20, fastPct * 0.5) +
      (maxLine > 52 ? Math.min(15, (maxLine - 52) * 0.6) : 0);
    return {
      score: Math.max(0, Math.round(100 - penalty)),
      avgCps: Number(avgCps.toFixed(1)),
      fastPct,
      issueCount,
      maxLine
    };
  }

  function buildAlignedCompareRows() {
    const files = state.compareFiles;
    if (!files.length) return [];
    const tol = Number(state.cmpToleranceMs || 1200);

    // Build chronological clusters anchored by cue midpoints
    const pool = [];
    files.forEach((f, fi) => {
      f.cues.forEach((c) => {
        pool.push({ fi, cue: c, startMs: c.startMs, endMs: c.endMs, midMs: (c.startMs + c.endMs) / 2 });
      });
    });
    pool.sort((a, b) => a.startMs - b.startMs || a.fi - b.fi);

    const rows = [];
    for (const item of pool) {
      let bestRow = null;
      let bestDist = Infinity;
      for (let i = rows.length - 1; i >= 0; i--) {
        const r = rows[i];
        if (item.startMs - r.anchorEnd > tol) break;
        if (r.cells[item.fi]) continue; // file already assigned in this row
        const overlaps = Math.max(item.startMs, r.anchorStart) <= Math.min(item.endMs, r.anchorEnd) + tol * 0.5;
        if (!overlaps) continue;
        const dist = Math.abs(item.midMs - r.anchorMid);
        if (dist < bestDist) {
          bestDist = dist;
          bestRow = r;
        }
      }
      if (bestRow) {
        bestRow.cells[item.fi] = item.cue;
        bestRow.anchorStart = Math.min(bestRow.anchorStart, item.startMs);
        bestRow.anchorEnd = Math.max(bestRow.anchorEnd, item.endMs);
        bestRow.anchorMid = (bestRow.anchorStart + bestRow.anchorEnd) / 2;
      } else {
        const cells = new Array(files.length).fill(null);
        cells[item.fi] = item.cue;
        rows.push({
          anchorStart: item.startMs,
          anchorEnd: item.endMs,
          anchorMid: item.midMs,
          cells,
          status: "match",
          hasIssue: false
        });
      }
    }

    // Classify rows: match / diff / missing + OCR/bidi issues
    const norm = (s) => String(s || "").replace(/\u200F|\u200E/g, "").replace(/\s+/g, " ").trim();
    rows.forEach((r) => {
      const presentCount = r.cells.filter(Boolean).length;
      if (presentCount < files.length) {
        r.status = "missing";
      } else {
        const arTexts = new Set();
        files.forEach((f, fi) => {
          if (f.role === "ar" && r.cells[fi]) {
            arTexts.add(norm((r.cells[fi].lines || []).map((l) => l.text).join(" ")));
          }
        });
        r.status = arTexts.size > 1 ? "diff" : "match";
      }
      r.hasIssue = r.cells.some((c, fi) => c && analyzeCueIssues(c, files[fi].role).length > 0);
    });

    return rows;
  }

  function renderCompareTabInner() {
    const cardsGrid = $("cmpCardsGrid");
    const thead = $("cmpTableHead");
    const tbody = $("cmpTableBody");
    const files = state.compareFiles;

    if (!files.length) {
      cardsGrid.innerHTML = `<div class="cmp-empty">Drop or click <strong>+ Add Files</strong> to compare 2–6 subtitle files side by side, click <strong>Load Current</strong>, or click <strong>Try Demo</strong> to see it in action.</div>`;
      thead.innerHTML = "";
      tbody.innerHTML = "";
      $("cmpStatsLabel").textContent = "0 rows";
      return;
    }

    const allRows = buildAlignedCompareRows();

    // Missing counts per file
    const missingCounts = files.map((_, fi) => allRows.filter((r) => !r.cells[fi]).length);
    const metrics = files.map((f, fi) => scoreCompareFile(f, missingCounts[fi]));

    // Identify best Arabic file
    let bestArIdx = -1, bestScore = -1;
    files.forEach((f, fi) => {
      if (f.role === "ar" && metrics[fi].score > bestScore) {
        bestScore = metrics[fi].score;
        bestArIdx = fi;
      }
    });

    // Render File Scorecard Cards
    cardsGrid.innerHTML = "";
    files.forEach((f, fi) => {
      const m = metrics[fi];
      const scCls = m.score >= 85 ? "good" : m.score >= 65 ? "mid" : "low";
      const card = document.createElement("div");
      card.className = "cmp-file-card" + (fi === bestArIdx && files.filter((x) => x.role === "ar").length > 1 ? " winner" : "");
      card.innerHTML = `
        <div class="cmp-file-head">
          <span class="cmp-file-name" title="${escapeHtml(f.name)}">${escapeHtml(f.name)}${fi === bestArIdx && files.filter((x) => x.role === "ar").length > 1 ? ` <span class="winner-pill">★ Best</span>` : ""}</span>
          <span class="cmp-score ${scCls}">${m.score}/100</span>
        </div>
        <div class="cmp-metrics">
          <div class="cmp-metric"><strong>${f.cues.length}</strong>Cues</div>
          <div class="cmp-metric"><strong>${m.avgCps}</strong>Avg CPS</div>
          <div class="cmp-metric"><strong>${missingCounts[fi]}</strong>Missing</div>
          <div class="cmp-metric"><strong>${m.issueCount}</strong>Issues</div>
          <div class="cmp-metric"><strong>${m.fastPct}%</strong>Fast</div>
          <div class="cmp-metric"><strong>${m.maxLine}</strong>Max Ch</div>
        </div>
        <div class="cmp-card-foot">
          <select class="select-xs" data-role-idx="${fi}">
            <option value="ar" ${f.role === "ar" ? "selected" : ""}>Arabic</option>
            <option value="en" ${f.role === "en" ? "selected" : ""}>Reference (EN)</option>
          </select>
          <div class="btn-row">
            <button class="btn btn-xs btn-primary" data-use-idx="${fi}" title="Load this file into main Studio Editor">Use</button>
            <button class="btn btn-xs btn-ghost" data-rm-idx="${fi}" title="Remove from comparison">×</button>
          </div>
        </div>
      `;
      card.querySelector("[data-role-idx]").addEventListener("change", (e) => {
        state.compareFiles[fi].role = e.target.value;
        renderCompareTab();
      });
      card.querySelector("[data-use-idx]").addEventListener("click", () => {
        state.cues = f.cues.map((c) => ({ ...c, id: uid(), lines: c.lines.map((l) => ({ ...l })) }));
        state.selectedCueId = state.cues[0]?.id || null;
        state.videoBaseName = f.name.replace(/\.[^.]+$/, "");
        updateDurationFromCues();
        renderCueEditor();
        renderTimeline();
        switchTab("editor");
        schedulePreviewRender();
        scheduleSave();
        showToast(`Loaded "${f.name}" into Studio Editor`);
      });
      card.querySelector("[data-rm-idx]").addEventListener("click", () => {
        state.compareFiles.splice(fi, 1);
        renderCompareTab();
      });
      cardsGrid.appendChild(card);
    });

    // Apply Filter & Search
    const q = state.cmpSearch.trim().toLowerCase();
    const filteredRows = allRows.filter((r) => {
      if (state.cmpFilter === "diff" && r.status !== "diff") return false;
      if (state.cmpFilter === "missing" && r.status !== "missing") return false;
      if (state.cmpFilter === "issues" && !r.hasIssue) return false;
      if (q) {
        const hit = r.cells.some((c) => c && (c.lines || []).some((l) => (l.text || "").toLowerCase().includes(q)));
        if (!hit) return false;
      }
      return true;
    });

    $("cmpStatsLabel").textContent = `${filteredRows.length} / ${allRows.length} rows`;

    // Table Header
    thead.innerHTML = `<tr><th style="width:94px">Time</th><th style="width:74px">Status</th>${files.map((f) => `<th>${escapeHtml(f.name)} (${f.role.toUpperCase()})</th>`).join("")}</tr>`;

    // Table Body
    tbody.innerHTML = "";
    filteredRows.slice(0, 400).forEach((row) => {
      const tr = document.createElement("tr");
      tr.className = row.status === "missing" ? "cmp-row-miss" : row.status === "diff" ? "cmp-row-diff" : "cmp-row-match";
      const timeTd = `<td class="cue-row-mono">${msToAssTime(row.anchorStart)}</td>`;
      const statusTd = `<td><span class="cmp-status-pill ${row.status}">${row.status}</span></td>`;
      const cellsHtml = row.cells.map((c, fi) => {
        if (!c) return `<td><span class="cmp-cell-empty">— missing —</span></td>`;
        const txt = (c.lines || []).map((l) => l.text).join("\n");
        const iss = analyzeCueIssues(c, files[fi].role);
        const issHtml = iss.length ? `<div class="cmp-issue-flag">${escapeHtml(iss.join(" · "))}</div>` : "";
        const pickBtn = files[fi].role === "ar"
          ? `<div class="cmp-cell-actions"><button class="btn btn-xs btn-ghost" data-pick-fi="${fi}" data-pick-start="${row.anchorStart}">Pick → Editor</button></div>`
          : "";
        return `<td><div class="cmp-cell-text ${files[fi].role}">${escapeHtml(txt)}</div>${issHtml}${pickBtn}</td>`;
      }).join("");
      tr.innerHTML = timeTd + statusTd + cellsHtml;

      tr.querySelectorAll("[data-pick-fi]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const fi = Number(btn.dataset.pickFi);
          const cue = row.cells[fi];
          if (!cue) return;
          // Find nearest cue in main editor or append
          const target = state.cues.find((x) => Math.abs(x.startMs - cue.startMs) <= 1200);
          if (target) {
            target.lines = cue.lines.map((l) => ({ ...l }));
            state.selectedCueId = target.id;
            showToast(`Updated matching cue in Editor from ${files[fi].name}`);
          } else {
            const added = { id: uid(), startMs: cue.startMs, endMs: cue.endMs, lines: cue.lines.map((l) => ({ ...l })) };
            state.cues.push(added);
            state.cues.sort((a, b) => a.startMs - b.startMs);
            state.selectedCueId = added.id;
            showToast(`Added cue from ${files[fi].name} to Editor`);
          }
          renderCueEditor();
          renderTimeline();
          schedulePreviewRender();
          scheduleSave();
        });
      });

      tbody.appendChild(tr);
    });
  }

  function renderCompareTab() {
    renderCompareTabInner();
    const n = state.compareFiles.length;
    const badge = $("cmpTabCount");
    badge.textContent = n;
    badge.classList.toggle("hidden", n === 0);
  }
  function loadCompareDemo() {
    state.compareFiles = [
      {
        id: uid(),
        name: "Movie.EN.Reference.srt",
        role: "en",
        cues: [
          { id: uid(), startMs: 1000, endMs: 4200, lines: [{ text: "Where are we?", role: "dialogue" }] },
          { id: uid(), startMs: 4600, endMs: 8200, lines: [{ text: "In the cinema... wait for the signal.", role: "dialogue" }] },
          { id: uid(), startMs: 9000, endMs: 12500, lines: [{ text: "Move to Sector 1G now!", role: "dialogue" }] },
          { id: uid(), startMs: 13200, endMs: 16500, lines: [{ text: "Do not look back.", role: "dialogue" }] }
        ]
      },
      {
        id: uid(),
        name: "ReleaseA.NF.WEB-DL.ar.srt",
        role: "ar",
        cues: [
          { id: uid(), startMs: 1050, endMs: 4250, lines: [{ text: `${RLM}- أين نحن؟`, role: "dialogue" }] },
          { id: uid(), startMs: 4650, endMs: 8250, lines: [{ text: `${RLM}في السينما… انتظر الإشارة.`, role: "dialogue" }] },
          { id: uid(), startMs: 9050, endMs: 12550, lines: [{ text: `${RLM}انتقل إلى القطاع 1G فوراً!`, role: "dialogue" }] },
          { id: uid(), startMs: 13250, endMs: 16550, lines: [{ text: `${RLM}لا تنظر إلى الخلف.`, role: "dialogue" }] }
        ]
      },
      {
        id: uid(),
        name: "ReleaseB.OCR.VobSub.ar.srt",
        role: "ar",
        cues: [
          { id: uid(), startMs: 1100, endMs: 4100, lines: [{ text: "- اين نحن؟", role: "dialogue" }] },
          { id: uid(), startMs: 4700, endMs: 8300, lines: [{ text: "فی السينما... انتظر الاشارة |", role: "dialogue" }] },
          { id: uid(), startMs: 9100, endMs: 12600, lines: [{ text: "انتقل الى القطاع ون جي الان!", role: "dialogue" }] }
        ]
      }
    ];
    renderCompareTab();
    showToast("Loaded demo comparison (EN Ref + 2 Arabic releases)");
  }

  async function copyCompareReport() {
    if (!state.compareFiles.length) return showToast("Add subtitle files first.", "warn");
    const rows = buildAlignedCompareRows();
    const lines = [
      "# Subtitle Comparison Report", "",
      ...state.compareFiles.map((f, fi) => {
        const miss = rows.filter((r) => !r.cells[fi]).length;
        const m = scoreCompareFile(f, miss);
        return `- **${f.name}** (${f.role.toUpperCase()}): Score ${m.score}/100 · ${f.cues.length} cues · ${miss} missing · ${m.issueCount} OCR/Bidi issues · Avg ${m.avgCps} CPS`;
      }), "",
      `Total aligned rows: ${rows.length} | Diffs: ${rows.filter((r) => r.status === "diff").length} | Missing: ${rows.filter((r) => r.status === "missing").length}`
    ];
    await copyText(lines.join("\n"), "Comparison report copied to clipboard");
  }

  function updateEmbedFontStatus() {
    const el = $("exportEmbedStatus");
    if (!el) return;
    const withBytes = state.localPreviewFonts.filter((f) => f.bytes);
    el.textContent = withBytes.length ? `Available to embed: ${withBytes.map((f) => f.fileName).join(", ")}` : "Upload a .TTF/.OTF in the Fonts tab to embed it.";
  }
  function findEnRefForCue(cue) {
    if (!cue || !state.enRefCues.length) return "";
    const mid = (cue.startMs + cue.endMs) / 2;
    const hit = state.enRefCues.find((e) => mid >= e.startMs && mid <= e.endMs) || state.enRefCues.find((e) => Math.max(e.startMs, cue.startMs) < Math.min(e.endMs, cue.endMs));
    return hit ? (hit.lines || []).map((l) => l.text).join(" / ") : "";
  }

  // ------------------------------------------------------------------------
  // 27. Init
  // ------------------------------------------------------------------------
  function init() {
    applyPaneWidths();
    loadState();
    state.selectedCueId = state.cues[0]?.id || null;
    applyTabLayout();
    applySceneBackdrop();
    renderScenes(); renderPresets(); renderFavorites(); renderCueEditor(); renderTimeline();
    syncStyleControlsFromState(); updateUndoRedoButtons(); updatePlayButton(); updateLoopBtn();
    setupDragPosition(); setupAbDividerDrag(); setupVisualTimelineScrub(); setupGlobalDrop();
    setupResizablePanes(); setupAccordion();
    wireEvents();
    updateVideoRectOverlay();
    runBidiLint(); updateEmbedFontStatus(); renderCompareTab();
    refreshRangeFills();
    loadStateFromIdb();
    tryInitLibass(false);
  }
  function updateLoopBtn() {
    $("btnLoopCue").classList.toggle("active", state.loopCue);
    $("btnLoopCue").setAttribute("aria-pressed", String(state.loopCue));
  }

  document.addEventListener("DOMContentLoaded", init);
})();
