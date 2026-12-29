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
    let totalRlm = 0;
    let totalEllipsis = 0;
    let totalEnglish = 0;
    let linesTouched = 0;

    state.cues.forEach((cue) => {
      (cue.lines || []).forEach((ln) => {
        const res = fixArabicLine(ln.text);
        if (res.text !== ln.text) linesTouched++;
        ln.text = res.text;
        totalRlm += res.addedRlm;
        totalEllipsis += res.normalizedEllipsis;
        if (res.preservedEnglish) totalEnglish++;
      });
    });

    renderCueEditor();
    renderTimeline();
    schedulePreviewRender();
    scheduleSave();
    showToast(`Fixed ${linesTouched} line(s): +${totalRlm} RLM, ${totalEllipsis} ellipsis, ${totalEnglish} EN kept`);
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

  function parseSRT(srtText) {
    const clean = String(srtText || "").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    const blocks = clean.split(/\n{2,}/);
    const cues = [];
    for (const block of blocks) {
      const lines = block.trim().split("\n");
      if (lines.length < 2) continue;
      const timeIdx = lines.findIndex((l) => l.includes("-->"));
      if (timeIdx === -1) continue;
      const m = lines[timeIdx].match(/(\d{2}):(\d{2}):(\d{2})[,.](\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2})[,.](\d{3})/);
      if (!m) continue;
      const startMs = (+m[1] * 3600 + +m[2] * 60 + +m[3]) * 1000 + +m[4];
      const endMs = (+m[5] * 3600 + +m[6] * 60 + +m[7]) * 1000 + +m[8];
      const textLines = lines.slice(timeIdx + 1).map((t) => ({ text: t.replace(/<[^>]+>/g, ""), role: "dialogue" }));
      if (!textLines.length) textLines.push({ text: "", role: "dialogue" });
      cues.push({ id: uid(), startMs, endMs, lines: textLines });
    }
    return cues;
  }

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
    pill.className = "hud-pill " + (ratio >= 4.5 ? "ok" : "warn");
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
    currentPage: 0,
    undoStack: [],
    redoStack: [],
    installedFonts: new Set(),
    localPreviewFonts: [], // { name, objectUrl, bytes, fileName }
    enRefCues: [],
    waveformPeaks: null,
    hideLeft: false,
    hideRight: false,
    compareFiles: [], // { id, name, role: 'ar' | 'en', cues }
    cmpFilter: "all",
    cmpSearch: "",
    cmpToleranceMs: 1200,
    fontFilter: "all",
    fontSearch: "",
    fontApiChecked: false,
    exportFormat: "ass",
    rendererMode: "approx",
    jassubInstance: null
  };

  let rafId = null;
  let lastTickTs = 0;
  let renderDebounceTimer = null;
  let saveTimer = null;
  const $ = (id) => document.getElementById(id);

  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add("hidden"), 2800);
  }

  const IDB_NAME = "arabic_subtitle_studio_db";
  const IDB_STORE = "projects";

  function openProjectDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return reject(new Error("IndexedDB unavailable"));
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) {
          req.result.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function buildPersistPayload() {
    return {
      cues: state.cues,
      enRefCues: state.enRefCues,
      activeStyle: state.activeStyle,
      snapshotA: state.snapshotA,
      activePresetId: state.activePresetId,
      customPresets: state.customPresets,
      favorites: state.favorites,
      labSlots: state.labSlots,
      sceneId: state.sceneId
    };
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      const payload = buildPersistPayload();
      try {
        const db = await openProjectDb();
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(payload, "current");
      } catch (_) {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(payload)); } catch (__) {}
      }
    }, 250);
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
      if (data) {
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
        renderScenes(); renderPresets(); renderFavorites(); renderCueEditor(); renderTimeline(); syncStyleControlsFromState(); schedulePreviewRender();
      }
    } catch (_) {}
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("arabic_subtitle_studio_v1");
      if (!raw) return;
      const data = JSON.parse(raw);
      if (Array.isArray(data.cues) && data.cues.length) state.cues = data.cues;
      if (data.activeStyle) state.activeStyle = { ...createDefaultStyle(), ...data.activeStyle };
      if (data.snapshotA) state.snapshotA = { ...createDefaultStyle(), ...data.snapshotA };
      if (data.activePresetId) state.activePresetId = data.activePresetId;
      if (Array.isArray(data.customPresets)) state.customPresets = data.customPresets;
      if (Array.isArray(data.favorites)) state.favorites = data.favorites;
      if (Array.isArray(data.labSlots) && data.labSlots.length === 4) {
        state.labSlots = data.labSlots.map((sl) => ({ ...sl, style: { ...createDefaultStyle(), ...(sl.style || {}) } }));
      }
      if (data.sceneId && DEMO_SCENES.some((s) => s.id === data.sceneId)) state.sceneId = data.sceneId;
    } catch (_) {}
  }

  function getSelectedCue() {
    return state.cues.find((c) => c.id === state.selectedCueId) || state.cues[0] || null;
  }

  function getActiveEditingStyle() {
    return state.activeTab === "lab" ? state.labSlots[state.focusedLabSlot].style : state.activeStyle;
  }

  function setActiveEditingStyle(newStyle, pushHistory = true) {
    if (pushHistory) pushUndo();
    if (state.activeTab === "lab") state.labSlots[state.focusedLabSlot].style = cloneStyle(newStyle);
    else state.activeStyle = cloneStyle(newStyle);
    scheduleSave();
    syncStyleControlsFromState();
    schedulePreviewRender();
    if (state.activeTab === "lab") renderLab();
  }

  function pushUndo() {
    state.undoStack.push({ tab: state.activeTab, slot: state.focusedLabSlot, style: cloneStyle(getActiveEditingStyle()) });
    if (state.undoStack.length > 40) state.undoStack.shift();
    state.redoStack = [];
    updateUndoRedoButtons();
  }

  function undo() {
    const entry = state.undoStack.pop();
    if (!entry) return;
    state.redoStack.push({ tab: entry.tab, slot: entry.slot, style: cloneStyle(entry.tab === "lab" ? state.labSlots[entry.slot].style : state.activeStyle) });
    if (entry.tab === "lab") state.labSlots[entry.slot].style = entry.style;
    else state.activeStyle = entry.style;
    updateUndoRedoButtons();
    syncStyleControlsFromState();
    schedulePreviewRender();
    if (state.activeTab === "lab") renderLab();
    scheduleSave();
    showToast("Undid style change");
  }

  function redo() {
    const entry = state.redoStack.pop();
    if (!entry) return;
    state.undoStack.push({ tab: entry.tab, slot: entry.slot, style: cloneStyle(entry.tab === "lab" ? state.labSlots[entry.slot].style : state.activeStyle) });
    if (entry.tab === "lab") state.labSlots[entry.slot].style = entry.style;
    else state.activeStyle = entry.style;
    updateUndoRedoButtons();
    syncStyleControlsFromState();
    schedulePreviewRender();
    if (state.activeTab === "lab") renderLab();
    scheduleSave();
    showToast("Redid style change");
  }

  function updateUndoRedoButtons() {
    $("btnUndo").disabled = state.undoStack.length === 0;
    $("btnRedo").disabled = state.redoStack.length === 0;
  }

  // ------------------------------------------------------------------------
  // 8. Video Rect, libass-WASM, CSS Renderer & A/B Split Curtain
  // ------------------------------------------------------------------------
  function updateVideoRectOverlay() {
    const viewport = $("previewViewport");
    const overlay = $("videoRectOverlay");
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    if (!vw || !vh) return;

    const nw = state.usingLocalVideo ? ($("videoPlayer").videoWidth || 16) : state.videoNaturalW;
    const nh = state.usingLocalVideo ? ($("videoPlayer").videoHeight || 9) : state.videoNaturalH;
    const videoRatio = nw / nh;
    const boxRatio = vw / vh;

    let rw, rh, rx, ry;
    if (videoRatio > boxRatio) {
      rw = vw; rh = vw / videoRatio; rx = 0; ry = (vh - rh) / 2;
    } else {
      rh = vh; rw = vh * videoRatio; rx = (vw - rw) / 2; ry = 0;
    }

    overlay.style.left = `${rx}px`;
    overlay.style.top = `${ry}px`;
    overlay.style.width = `${rw}px`;
    overlay.style.height = `${rh}px`;

    if (state.jassubInstance) state.jassubInstance.resize(true);
    renderCssOverlayPreview();
  }

  function setRendererBadge(mode, tooltip) {
    state.rendererMode = mode;
    const badge = $("rendererBadge");
    badge.classList.toggle("libass", mode === "libass");
    badge.classList.toggle("approx", mode !== "libass");
    $("rendererBadgeText").textContent = mode === "libass" ? "libass preview" : "approximate preview";
    badge.title = tooltip || "";
    $("btnTryLibass").classList.toggle("hidden", mode === "libass");
    $("cssSubtitleLayer").style.visibility = mode === "libass" ? "hidden" : "visible";
    $("libassCanvas").style.visibility = mode === "libass" ? "visible" : "hidden";
  }

  async function tryInitLibass() {
    if (location.protocol === "file:") {
      setRendererBadge("approx", "Served via file:// — run 'python -m http.server' to enable libass-WASM preview.");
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
          s.src = `${baseUrl}/jassub.umd.js`;
          s.async = true;
          s.onload = resolve;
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
    } catch (err) {
      setRendererBadge("approx", `libass-WASM unavailable (${err.message}). Using CSS approximation.`);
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
      const d = style.shadowDepth * scale;
      const b = (style.shadowBlur || 0) * scale;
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

    const ml = `${(style.marginL * scale).toFixed(1)}px`;
    const mr = `${(style.marginR * scale).toFixed(1)}px`;
    const mv = `${(style.marginV * scale).toFixed(1)}px`;
    const align = Number(style.alignment || 2);
    el.style.left = el.style.right = el.style.top = el.style.bottom = "";
    const horiz = (align - 1) % 3;
    const vert = Math.floor((align - 1) / 3);

    if (horiz === 0) { el.style.left = ml; el.style.textAlign = "left"; }
    else if (horiz === 2) { el.style.right = mr; el.style.textAlign = "right"; }
    else {
      el.style.left = "50%";
      el.style.textAlign = "center";
      el.style.maxWidth = `calc(100% - ${(style.marginL + style.marginR) * scale}px)`;
    }

    let tx = horiz === 1 ? "-50%" : "0";
    let ty = "0";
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
    const cssLayer = $("cssSubtitleLayer");
    const abLayer = $("abCompareLayer");
    const divider = $("abDivider");
    const libassCanvas = $("libassCanvas");

    if (state.abEnabled) {
      cssLayer.style.visibility = "visible";
      libassCanvas.style.visibility = "hidden";
      abLayer.classList.remove("hidden");
      divider.classList.remove("hidden");
      const split = Math.max(2, Math.min(98, state.abSplitPct));
      abLayer.style.clipPath = `inset(0 ${100 - split}% 0 0)`;
      cssLayer.style.clipPath = `inset(0 0 0 ${split}%)`;
      divider.style.left = `${split}%`;
    } else {
      abLayer.classList.add("hidden");
      divider.classList.add("hidden");
      cssLayer.style.clipPath = "none";
      cssLayer.style.visibility = state.rendererMode === "libass" ? "hidden" : "visible";
      libassCanvas.style.visibility = state.rendererMode === "libass" ? "visible" : "hidden";
    }
  }

  function getPreviewCueForFrame() {
    const liveCue = findCueAtTime(state.currentTimeMs);
    if (liveCue) return liveCue;
    // Never leak the selected cue into empty gaps during playback or scrubbing
    if (!state.playing && state.forceShowSelected) return getSelectedCue();
    return null;
  }

  function renderCssOverlayPreview() {
    const overlay = $("videoRectOverlay");
    const cue = getPreviewCueForFrame();
    const mainBox = $("cssSubtitleBox");
    const abBox = $("abSubtitleBox");
    const h = overlay.clientHeight || 360;
    if (!cue) {
      mainBox.innerHTML = "";
      abBox.innerHTML = "";
      mainBox.style.display = "none";
      abBox.style.display = "none";
      updateContrastMeter();
      return;
    }
    mainBox.style.display = "block";
    applyStyleToElement(mainBox, cue, state.activeStyle, h);
    if (state.abEnabled) {
      abBox.style.display = "block";
      applyStyleToElement(abBox, cue, state.snapshotA, h);
    } else {
      abBox.style.display = "none";
    }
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
    const div = $("abDivider");
    const overlay = $("videoRectOverlay");
    let dragging = false;
    div.addEventListener("pointerdown", (e) => {
      dragging = true;
      div.setPointerCapture(e.pointerId);
    });
    div.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const r = overlay.getBoundingClientRect();
      e.preventDefault(); state.abSplitPct = Math.max(2, Math.min(98, ((e.clientX - r.left) / r.width) * 100));
      renderCssOverlayPreview();
    });
    const end = () => { dragging = false; };
    div.addEventListener("pointerup", end);
    div.addEventListener("pointercancel", end);
  }

  function setupDragPosition() {
    const box = $("cssSubtitleBox");
    const overlay = $("videoRectOverlay");
    const hint = $("dragHint");
    let dragging = false, startX = 0, startY = 0, origML = 0, origMR = 0, origMV = 0;

    box.addEventListener("pointerdown", (e) => {
      if (state.rendererMode === "libass") return;
      dragging = true; startX = e.clientX; startY = e.clientY;
      origML = state.activeStyle.marginL; origMR = state.activeStyle.marginR; origMV = state.activeStyle.marginV;
      box.setPointerCapture(e.pointerId);
      hint.classList.remove("hidden");
      pushUndo();
    });
    box.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const scale = (overlay.clientHeight || 360) / PLAY_RES_Y;
      const dx = (e.clientX - startX) / scale;
      const dy = (e.clientY - startY) / scale;
      const align = Number(state.activeStyle.alignment || 2);
      const vert = Math.floor((align - 1) / 3);
      const horiz = (align - 1) % 3;
      if (vert === 0) state.activeStyle.marginV = Math.max(0, Math.min(480, Math.round(origMV - dy)));
      else if (vert === 2) state.activeStyle.marginV = Math.max(0, Math.min(480, Math.round(origMV + dy)));
      if (horiz === 0) state.activeStyle.marginL = Math.max(0, Math.min(600, Math.round(origML + dx)));
      else if (horiz === 2) state.activeStyle.marginR = Math.max(0, Math.min(600, Math.round(origMR - dx)));
      syncStyleControlsFromState();
      renderCssOverlayPreview();
    });
    const end = () => {
      if (!dragging) return;
      dragging = false;
      hint.classList.add("hidden");
      scheduleSave();
      schedulePreviewRender();
    };
    box.addEventListener("pointerup", end);
    box.addEventListener("pointercancel", end);
  }

  // ------------------------------------------------------------------------
  // 9. Visual Mini-Timeline Scrubber
  // ------------------------------------------------------------------------
  function updateActiveRowHighlight() {
    document.querySelectorAll("#cueTableBody tr.cue-row").forEach((tr) => {
      const isActive = tr.dataset.cueId === state.activePlaybackCueId;
      tr.classList.toggle("active-playback", isActive);
    });
    document.querySelectorAll("#visualTimelineTrack .visual-cue-block").forEach((blk) => {
      blk.classList.toggle("playing", blk.dataset.cueId === state.activePlaybackCueId);
    });
  }

  function renderVisualTimeline() {
    const track = $("visualTimelineTrack");
    track.innerHTML = "";
    const dur = Math.max(1000, state.durationMs);
    state.cues.slice(0, 400).forEach((c) => {
      const block = document.createElement("div");
      block.dataset.cueId = c.id;
      block.className = "visual-cue-block" + (c.id === state.selectedCueId ? " selected" : "") + (c.id === state.activePlaybackCueId ? " playing" : "");
      const left = Math.max(0, (c.startMs / dur) * 100);
      const width = Math.max(0.4, ((c.endMs - c.startMs) / dur) * 100);
      block.style.left = `${left}%`;
      block.style.width = `${Math.min(100 - left, width)}%`;
      const edgeL = document.createElement("div");
      edgeL.className = "cue-edge-handle cue-edge-left";
      const edgeR = document.createElement("div");
      edgeR.className = "cue-edge-handle cue-edge-right";
      const attachEdgeDrag = (handle, side) => {
        handle.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          handle.setPointerCapture(e.pointerId);
          const wrapRect = $("visualTimelineWrap").getBoundingClientRect();
          const onMove = (me) => {
            const ratio = Math.max(0, Math.min(1, (me.clientX - wrapRect.left) / wrapRect.width));
            const targetMs = Math.round(ratio * dur);
            if (side === "left") c.startMs = Math.max(0, Math.min(c.endMs - 200, targetMs));
            else c.endMs = Math.max(c.startMs + 200, Math.min(dur, targetMs));
            const lPct = (c.startMs / dur) * 100;
            const wPct = Math.max(0.4, ((c.endMs - c.startMs) / dur) * 100);
            block.style.left = `${lPct}%`;
            block.style.width = `${Math.min(100 - lPct, wPct)}%`;
            if (c.id === state.selectedCueId) renderCueEditor();
          };
          const onUp = () => {
            handle.removeEventListener("pointermove", onMove);
            handle.removeEventListener("pointerup", onUp);
            renderTimeline();
            schedulePreviewRender();
            scheduleSave();
          };
          handle.addEventListener("pointermove", onMove);
          handle.addEventListener("pointerup", onUp);
        });
      };
      attachEdgeDrag(edgeL, "left");
      attachEdgeDrag(edgeR, "right");
      block.append(edgeL, edgeR);
      track.appendChild(block);
    });
    updateVisualPlayhead();
  }

  function updateVisualPlayhead() {
    const pct = state.durationMs > 0 ? Math.max(0, Math.min(100, (state.currentTimeMs / state.durationMs) * 100)) : 0;
    $("visualPlayhead").style.left = `${pct}%`;
  }

  function setupVisualTimelineScrub() {
    const wrap = $("visualTimelineWrap");
    let scrubbing = false;
    const scrubAt = (clientX) => {
      const r = wrap.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
      seekToMs(ratio * state.durationMs);
    };
    wrap.addEventListener("pointerdown", (e) => { scrubbing = true; wrap.setPointerCapture(e.pointerId); scrubAt(e.clientX); });
    wrap.addEventListener("pointermove", (e) => { if (scrubbing) scrubAt(e.clientX); });
    const end = () => { scrubbing = false; };
    wrap.addEventListener("pointerup", end);
    wrap.addEventListener("pointercancel", end);
  }

  // ------------------------------------------------------------------------
  // 10. Scenes, Presets, Favorites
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
        applySceneBackdrop();
        renderScenes();
        if (state.activeTab === "lab") renderLab();
        scheduleSave();
      });
      wrap.appendChild(card);
    });
  }

  function applySceneBackdrop() {
    const scene = DEMO_SCENES.find((s) => s.id === state.sceneId) || DEMO_SCENES[0];
    $("sceneBackdrop").style.backgroundImage = `url('${scene.src}')`;
    state.videoNaturalW = 1920;
    state.videoNaturalH = 1080;
    updateVideoRectOverlay();
  }

  function renderPresets() {
    const wrap = $("presetList");
    wrap.innerHTML = "";
    [...BUILTIN_PRESETS, ...state.customPresets].forEach((preset) => {
      const item = document.createElement("div");
      item.className = "preset-item" + (state.activePresetId === preset.id ? " active" : "");
      item.innerHTML = `<span class="preset-name">${escapeHtml(preset.name)}</span><span class="preset-badge">${preset.builtin ? "Built-in" : "Custom"}</span>`;
      item.addEventListener("click", () => {
        state.activePresetId = preset.id;
        setActiveEditingStyle(preset.style, true);
        renderPresets();
        showToast(`Applied "${preset.name}"`);
      });
      if (!preset.builtin) {
        const del = document.createElement("button");
        del.className = "btn btn-xs btn-ghost";
        del.textContent = "×";
        del.addEventListener("click", (e) => {
          e.stopPropagation();
          state.customPresets = state.customPresets.filter((p) => p.id !== preset.id);
          renderPresets();
          scheduleSave();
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
      wrap.innerHTML = `<p class="field-hint">Save favorites from the Style Lab for instant reuse.</p>`;
      return;
    }
    state.favorites.forEach((fav) => {
      const row = document.createElement("div");
      row.className = "favorite-item";
      const label = document.createElement("span");
      label.className = "preset-name";
      label.textContent = fav.name;
      label.addEventListener("click", () => {
        setActiveEditingStyle(fav.style, true);
        showToast(`Loaded "${fav.name}"`);
      });
      const acts = document.createElement("div");
      acts.className = "fav-actions";
      const ren = document.createElement("button");
      ren.className = "btn btn-xs btn-ghost";
      ren.textContent = "✎";
      ren.addEventListener("click", (e) => {
        e.stopPropagation();
        const next = prompt("Rename favorite:", fav.name);
        if (next && next.trim()) { fav.name = next.trim(); renderFavorites(); scheduleSave(); }
      });
      const del = document.createElement("button");
      del.className = "btn btn-xs btn-ghost";
      del.textContent = "×";
      del.addEventListener("click", (e) => {
        e.stopPropagation();
        state.favorites = state.favorites.filter((f) => f.id !== fav.id);
        renderFavorites();
        scheduleSave();
      });
      acts.append(ren, del);
      row.append(label, acts);
      wrap.appendChild(row);
    });
  }

  // ------------------------------------------------------------------------
  // 11. Fonts & Comparison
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
    sel.innerHTML = "";
    const fQ = (state.fontSearch || "").trim().toLowerCase();
    getAllFonts().filter((f) => {
      if (state.fontFilter === "windows" && f.source !== "windows") return false;
      if (state.fontFilter === "free" && f.source !== "free") return false;
      if (state.fontFilter === "installed" && !f.installed) return false;
      if (fQ && !f.name.toLowerCase().includes(fQ)) return false;
      return true;
    }).forEach((f) => {
      const opt = document.createElement("option");
      opt.value = f.name;
      opt.textContent = `${f.name}${f.previewOnly ? " (preview-only)" : f.installed ? " ✓" : ""}`;
      sel.appendChild(opt);
    });
    sel.value = current;
    updateFontWarningBadge();
  }

  function updateFontWarningBadge() {
    const name = getActiveEditingStyle().fontName;
    const entry = getAllFonts().find((f) => f.name.toLowerCase() === name.toLowerCase());
    const badge = $("fontInstallBadge");
    const note = $("fontWarningNote");
    if (!entry) { badge.textContent = "unknown"; badge.className = "inline-badge missing"; note.classList.add("hidden"); return; }
    if (entry.previewOnly) {
      badge.textContent = "preview only"; badge.className = "inline-badge missing";
      note.innerHTML = "Preview-only font file — install on playback PC for MPC-BE/VLC.";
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
      status.textContent = "Local Font Access API is unsupported in this browser. Showing curated Arabic fonts.";
      status.classList.remove("hidden");
      return;
    }
    try {
      const fonts = await window.queryLocalFonts();
      state.installedFonts = new Set(fonts.map((f) => f.family.toLowerCase()));
      state.fontApiChecked = true;
      status.className = "info-banner";
      status.textContent = `Detected ${state.installedFonts.size} installed font families.`;
      status.classList.remove("hidden");
      populateFontSelect();
      renderFontComparison();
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
    let bytes = null;
    try {
      bytes = new Uint8Array(await file.arrayBuffer());
      const ff = new FontFace(baseName, `url(${objectUrl})`);
      await ff.load();
      document.fonts.add(ff);
      state.localPreviewFonts.push({ name: baseName, objectUrl, bytes, fileName: file.name });
      // Also feed font bytes into libass-WASM if active
      if (state.jassubInstance && bytes && typeof state.jassubInstance.addFont === "function") {
        try { state.jassubInstance.addFont(bytes); } catch (_) {}
      }
      populateFontSelect();
      renderFontComparison();
      updateEmbedFontStatus();
      showToast(`Loaded "${baseName}" (ready for preview & ASS embedding)`);
    } catch (err) {
      showToast(`Font load failed: ${err.message}`);
    }
  }

  function renderFontComparison() {
    const grid = $("fontComparisonGrid");
    const sentence = $("compareSentence").value || "مرحباً! أين نحن الآن؟";
    const size = Number($("compareSize").value || 32);
    const weight = $("compareWeight").value || "700";
    const outline = $("compareOutline").checked;
    const currentFont = state.activeStyle.fontName.toLowerCase();
    $("compareSizeVal").textContent = `${size}px`;
    grid.innerHTML = "";
    getAllFonts().forEach((f) => {
      const card = document.createElement("div");
      card.className = "font-card" + (f.name.toLowerCase() === currentFont ? " active" : "");
      const badgeClass = f.previewOnly ? "preview-only" : f.installed ? "installed" : "missing";
      const badgeLabel = f.previewOnly ? "preview only" : f.installed ? "installed" : "not installed";
      const sh = outline ? "1.5px 0 0 #000,-1.5px 0 0 #000,0 1.5px 0 #000,0 -1.5px 0 #000" : "0 2px 6px rgba(0,0,0,0.85)";
      card.innerHTML = `
        <div class="font-card-head"><span class="font-card-name">${escapeHtml(f.name)}</span><span class="font-badge ${badgeClass}">${badgeLabel}</span></div>
        <div class="font-sample-stage" dir="rtl" style="font-family:'${escapeHtml(f.name)}', sans-serif; font-size:${size}px; font-weight:${weight}; text-shadow:${sh}">${escapeHtml(sentence)}</div>
        <div class="font-card-foot"><span class="field-hint">${f.url ? `<a href="${f.url}" target="_blank" rel="noopener">Get font</a>` : escapeHtml(f.note)}</span><button class="btn btn-xs btn-primary">Use this font</button></div>
      `;
      card.querySelector("button").addEventListener("click", () => {
        pushUndo();
        state.activeStyle.fontName = f.name;
        syncStyleControlsFromState();
        schedulePreviewRender();
        renderFontComparison();
        scheduleSave();
        showToast(`Font set to "${f.name}"`);
      });
      grid.appendChild(card);
    });
  }

  // ------------------------------------------------------------------------
  // 12. Style Lab (4 Independent Slots)
  // ------------------------------------------------------------------------
  function renderLab() {
    const grid = $("labGrid");
    grid.innerHTML = "";
    const cue = findCueAtTime(state.currentTimeMs) || getSelectedCue();
    const scene = DEMO_SCENES.find((s) => s.id === state.sceneId) || DEMO_SCENES[0];

    state.labSlots.forEach((slot, idx) => {
      const card = document.createElement("div");
      card.className = "lab-slot" + (state.focusedLabSlot === idx ? " focused" : "");
      const head = document.createElement("div");
      head.className = "lab-slot-head";
      head.innerHTML = `<strong>${escapeHtml(slot.label)} — ${escapeHtml(slot.style.fontName)}</strong><span class="preset-badge">${state.focusedLabSlot === idx ? "Focused" : "Click"}</span>`;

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
        const o = document.createElement("option");
        o.value = p.id; o.textContent = p.name; presetSel.appendChild(o);
      });
      presetSel.addEventListener("click", (e) => e.stopPropagation());
      presetSel.addEventListener("change", () => {
        const p = [...BUILTIN_PRESETS, ...state.customPresets].find((x) => x.id === presetSel.value);
        if (!p) return;
        state.labSlots[idx].style = cloneStyle(p.style);
        renderLab(); syncStyleControlsFromState(); scheduleSave();
      });

      const btnFav = document.createElement("button");
      btnFav.className = "btn btn-xs btn-secondary"; btnFav.textContent = "★ Fav";
      btnFav.addEventListener("click", (e) => {
        e.stopPropagation();
        const name = prompt("Name this favorite:", `${slot.label} — ${slot.style.fontName}`);
        if (!name || !name.trim()) return;
        state.favorites.push({ id: uid(), name: name.trim(), style: cloneStyle(slot.style) });
        renderFavorites(); scheduleSave();
      });

      const btnPromote = document.createElement("button");
      btnPromote.className = "btn btn-xs btn-primary"; btnPromote.textContent = "Promote";
      btnPromote.addEventListener("click", (e) => {
        e.stopPropagation();
        pushUndo();
        state.activeStyle = cloneStyle(slot.style);
        switchTab("editor"); syncStyleControlsFromState(); schedulePreviewRender(); scheduleSave();
        showToast(`Promoted ${slot.label}`);
      });

      const btnAss = document.createElement("button");
      btnAss.className = "btn btn-xs btn-ghost"; btnAss.textContent = ".ASS";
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
  // 13. Cue Editor, RLM Visualizer & Timeline
  // ------------------------------------------------------------------------
  function renderRlmVisualizer(text) {
    const viz = $("rlmVisualizer");
    if (!state.showRlmViz) { viz.classList.add("hidden"); return; }
    viz.classList.remove("hidden");
    const safe = escapeHtml(text || "").replace(/\u200F/g, `<span class="rlm-token">RLM</span>`).replace(/\u200E/g, `<span class="rlm-token">LRM</span>`);
    viz.innerHTML = safe || `<span class="muted">(empty cue)</span>`;
  }

  function renderCueEditor() {
    const cue = getSelectedCue();
    const idx = state.cues.findIndex((c) => c.id === cue?.id);
    $("cueCounterBadge").textContent = cue ? `Cue ${idx + 1} / ${state.cues.length}` : "No cues";
    if (!cue) return;

    $("editStartMs").value = Math.round(cue.startMs);
    $("editEndMs").value = Math.round(cue.endMs);
    const stats = computeCueStats(cue);
    $("editDurationLabel").textContent = `${stats.durSec.toFixed(2)}s`;
    const cpsBadge = $("cueCpsBadge");
    cpsBadge.textContent = `${stats.cps} CPS`;
    cpsBadge.className = "chip " + (stats.cps <= 17 ? "chip-ok" : stats.cps <= 22 ? "chip-warn" : "chip-bad");
    const charBadge = $("cueCharBadge");
    charBadge.textContent = `${stats.maxLine} chars`;
    charBadge.className = "chip " + (stats.maxLine <= 42 ? "chip-ok" : "chip-warn");

    const joined = (cue.lines || []).map((l) => l.text || "").join("\n");
    $("editCueText").value = joined;
    renderRlmVisualizer(joined);

    const rolesBar = $("lineRolesBar");
    rolesBar.innerHTML = "";
    (cue.lines || []).forEach((ln, li) => {
      const wrap = document.createElement("div");
      wrap.className = "line-role-item";
      wrap.innerHTML = `<span>L${li + 1}:</span>`;
      const sel = document.createElement("select");
      sel.className = "select-xs";
      ["dialogue", "narration", "name"].forEach((r) => {
        const o = document.createElement("option");
        o.value = r; o.textContent = r; sel.appendChild(o);
      });
      sel.value = ln.role || "dialogue";
      sel.addEventListener("change", () => { ln.role = sel.value; schedulePreviewRender(); scheduleSave(); });
      wrap.appendChild(sel);
      rolesBar.appendChild(wrap);
    });

    const enText = findEnRefForCue(cue);
    const enBox = $("enRefPreviewBox");
    if (enText) {
      $("enRefPreviewText").textContent = enText;
      enBox.classList.remove("hidden");
    } else {
      enBox.classList.add("hidden");
    }
    validateCue(cue, idx);
    runBidiLint();
  }

  function validateCue(cue, idx) {
    const msgs = [];
    const text = (cue.lines || []).map((l) => (l.text || "").trim()).join("");
    if (!text) msgs.push("Empty cue text.");
    if (cue.endMs <= cue.startMs) msgs.push("End time must be > start time.");
    if (idx > 0 && cue.startMs < state.cues[idx - 1].endMs) msgs.push(`Overlaps cue #${idx}.`);
    if (idx >= 0 && idx < state.cues.length - 1 && cue.endMs > state.cues[idx + 1].startMs) msgs.push(`Overlaps cue #${idx + 2}.`);
    const box = $("cueValidationBox");
    box.textContent = msgs.join(" · ");
    box.classList.toggle("hidden", msgs.length === 0);
  }

  function renderTimeline() {
    const tbody = $("cueTableBody");
    tbody.innerHTML = "";
    const q = state.searchQuery.trim().toLowerCase();
    const filtered = state.cues.map((cue, realIdx) => ({ cue, realIdx })).filter(({ cue }) => {
      if (!q) return true;
      return (cue.lines || []).some((l) => (l.text || "").toLowerCase().includes(q));
    });

    $("totalCuesLabel").textContent = q ? `${filtered.length} / ${state.cues.length} match` : `${state.cues.length} cues`;
    const usePag = filtered.length > PAGINATE_THRESHOLD;
    const totalPages = usePag ? Math.ceil(filtered.length / PAGE_SIZE) : 1;
    state.currentPage = Math.max(0, Math.min(state.currentPage, totalPages - 1));
    const startIdx = usePag ? state.currentPage * PAGE_SIZE : 0;
    const slice = usePag ? filtered.slice(startIdx, startIdx + PAGE_SIZE) : filtered;

    $("cuePagination").classList.toggle("hidden", !usePag);
    if (usePag) {
      $("pageInfoLabel").textContent = `Page ${state.currentPage + 1} of ${totalPages}`;
      $("btnPrevPage").disabled = state.currentPage === 0;
      $("btnNextPage").disabled = state.currentPage >= totalPages - 1;
    }

    slice.forEach(({ cue, realIdx }) => {
      const tr = document.createElement("tr");
      tr.className = "cue-row" + (cue.id === state.selectedCueId ? " selected" : "") + (cue.id === state.activePlaybackCueId ? " active-playback" : "");
      tr.dataset.cueId = cue.id;
      const stats = computeCueStats(cue);
      const cpsCls = stats.cps <= 17 ? "cps-ok" : stats.cps <= 22 ? "cps-warn" : "cps-bad";
      tr.innerHTML = `
        <td class="cue-row-mono">${realIdx + 1}</td>
        <td class="cue-row-mono">${msToAssTime(cue.startMs)}</td>
        <td class="cue-row-mono">${msToAssTime(cue.endMs)}</td>
        <td class="cue-row-mono">${stats.durSec.toFixed(1)}s</td>
        <td><span class="cps-pill ${cpsCls}">${stats.cps}</span></td>
        <td class="cue-row-ar">${escapeHtml((cue.lines || []).map((l) => l.text).join(" / "))}${state.enRefCues.length ? `<span class="en-ref-inline">${escapeHtml(findEnRefForCue(cue))}</span>` : ""}</td>
        <td>
          <button class="btn btn-xs btn-ghost" data-move="up">↑</button>
          <button class="btn btn-xs btn-ghost" data-move="down">↓</button>
        </td>
      `;
      tr.addEventListener("click", (e) => {
        if (e.target.closest("[data-move]")) return;
        state.selectedCueId = cue.id;
        seekToMs(cue.startMs, true);
        renderCueEditor();
        renderTimeline();
        renderVisualTimeline();
        renderCssOverlayPreview();
      });
      tr.querySelector('[data-move="up"]').addEventListener("click", () => moveCue(realIdx, -1));
      tr.querySelector('[data-move="down"]').addEventListener("click", () => moveCue(realIdx, 1));
      tbody.appendChild(tr);
    });
    const statsBar = $("timelineStatsBar");
    if (statsBar) {
      const totalCues = state.cues.length;
      const avgCps = totalCues ? (state.cues.reduce((a, c) => a + computeCueStats(c).cps, 0) / totalCues).toFixed(1) : "0";
      const longCount = state.cues.filter((c) => computeCueStats(c).maxLine > 42).length;
      const durMs = state.cues.reduce((m, c) => Math.max(m, c.endMs || 0), 0);
      statsBar.innerHTML = `
        <span>Duration: <strong>${formatShortTime(durMs)}</strong></span>
        <span>Avg Speed: <strong>${avgCps} CPS</strong></span>
        <span>Long lines (&gt;42ch): <strong>${longCount}</strong></span>
        <span class="stat-link" id="statJumpLint">Open Bidi Linter →</span>
      `;
      $("statJumpLint")?.addEventListener("click", () => { $("lintModal").classList.remove("hidden"); renderLintModal(); });
    }
    renderVisualTimeline();
  }

  function moveCue(idx, delta) {
    const target = idx + delta;
    if (target < 0 || target >= state.cues.length) return;
    const [moved] = state.cues.splice(idx, 1);
    state.cues.splice(target, 0, moved);
    renderTimeline(); renderCueEditor(); schedulePreviewRender(); scheduleSave();
  }

  function shiftAllCues(deltaMs) {
    state.cues.forEach((c) => {
      c.startMs = Math.max(0, c.startMs + deltaMs);
      c.endMs = Math.max(c.startMs + 200, c.endMs + deltaMs);
    });
    updateDurationFromCues();
    renderCueEditor();
    renderTimeline();
    schedulePreviewRender();
    scheduleSave();
    showToast(`Shifted all cues by ${deltaMs > 0 ? "+" : ""}${deltaMs}ms`);
  }

  // ------------------------------------------------------------------------
  // 14. Right Sidebar Sync, Playback & Export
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
    updateFontWarningBadge();
    updateContrastMeter();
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
    if (state.usingLocalVideo) $("videoPlayer").currentTime = state.currentTimeMs / 1000;
    if (state.jassubInstance) state.jassubInstance.setCurrentTime(state.currentTimeMs / 1000);
    updateTransportUI();
    renderCssOverlayPreview();
  }

  function updateTransportUI() {
    $("currentTimeLabel").textContent = formatShortTime(state.currentTimeMs);
    $("durationLabel").textContent = formatShortTime(state.durationMs);
    $("seekSlider").value = state.durationMs > 0 ? Math.round((state.currentTimeMs / state.durationMs) * 1000) : 0;
    updateVisualPlayhead();
    const active = findCueAtTime(state.currentTimeMs);
    const activeId = active ? active.id : null;
    if (activeId !== state.activePlaybackCueId) {
      state.activePlaybackCueId = activeId;
      updateActiveRowHighlight();
      renderCssOverlayPreview();
    }
  }

  function togglePlay() {
    state.playing = !state.playing;
    if (state.playing) state.forceShowSelected = false;
    $("btnPlayPause").textContent = state.playing ? "❚❚" : "▶";
    if (state.usingLocalVideo) {
      if (state.playing) $("videoPlayer").play().catch(() => {});
      else $("videoPlayer").pause();
    }
    if (state.playing) { lastTickTs = performance.now(); rafId = requestAnimationFrame(tick); }
    else cancelAnimationFrame(rafId);
  }

  function tick(ts) {
    if (!state.playing) return;
    if (state.usingLocalVideo) state.currentTimeMs = $("videoPlayer").currentTime * 1000;
    else { state.currentTimeMs += ts - lastTickTs; lastTickTs = ts; if (state.currentTimeMs >= state.durationMs) state.currentTimeMs = 0; }
    if (state.jassubInstance) state.jassubInstance.setCurrentTime(state.currentTimeMs / 1000);
    updateTransportUI();
    rafId = requestAnimationFrame(tick);
  }

  function clearLocalVideo() {
    const vid = $("videoPlayer");
    vid.pause();
    if (vid.src) URL.revokeObjectURL(vid.src);
    vid.removeAttribute("src");
    vid.classList.add("hidden");
    $("sceneBackdrop").classList.remove("hidden");
    $("videoInfoBar").classList.add("hidden");
    state.usingLocalVideo = false;
    state.videoBaseName = "arabic_subtitles";
    updateDurationFromCues();
    updateVideoRectOverlay();
  }

  function loadVideoFile(file) {
    const vid = $("videoPlayer");
    if (vid.src) URL.revokeObjectURL(vid.src);
    vid.src = URL.createObjectURL(file);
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
    showToast(`Loaded video: ${file.name}`);
  }

  function openExportModal(format = "ass") {
    state.exportFormat = format;
    $("exportModal").classList.remove("hidden");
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
      ext = "ass";
      const targetRes = $("exportPlayRes").value;
      note.className = "info-banner";
      note.innerHTML = `Spec-correct <strong>ASS v4.00+</strong> (${targetRes === "4k" ? "3840&times;2160 4K UHD" : "1920&times;1080"}, UTF-8 BOM, centiseconds, <code>&amp;HAABBGGRR</code> colors, Arabic Encoding <code>178</code>).`;
      const embedChecked = $("exportEmbedFont")?.checked;
      const matchFont = embedChecked ? (state.localPreviewFonts.find((f) => f.name.toLowerCase() === state.activeStyle.fontName.toLowerCase() && f.bytes) || state.localPreviewFonts.find((f) => f.bytes)) : null;
      const separateRoleStyles = !!$("exportRoleStyles")?.checked;
      const profileKey = $("exportPlayerProfile")?.value || "mpc-be";
      const pNotes = {
        "mpc-be": "MPC-BE / MPC Video Renderer: UTF-8 BOM + Encoding 178 + ScaledBorderAndShadow.",
        "vlc": "VLC: Best with 1920×1080 PlayRes and locally installed fonts.",
        "potplayer": "PotPlayer: Full V4+ Styles and embedded [Fonts] support.",
        "mpv": "mpv (libass): Exact 1:1 match with libass-WASM preview.",
        "jellyfin": "Jellyfin: Ensure chosen fonts are installed on your Jellyfin server."
      };
      note.innerHTML = `<strong>${escapeHtml(pNotes[profileKey] || "")}</strong> (${targetRes === "4k" ? "3840&times;2160" : "1920&times;1080"}, <code>&amp;HAABBGGRR</code>, centiseconds).`;
      content = generateASS(cues, state.activeStyle, { targetRes, embedFont: matchFont, separateRoleStyles });
      updateEmbedFontStatus();
      selfCheck.classList.remove("hidden");
      const parsed = parseASS(content);
      const st = parsed.styles[0];
      const ok = !!parsed.scriptInfo.PlayResX && !!st && parsed.events.length > 0;
      $("selfCheckStatus").textContent = ok ? "Valid ASS" : "Check";
      $("selfCheckStatus").className = "status-pill " + (ok ? "ok" : "err");
      $("selfCheckDetails").innerHTML = st ? `
        <div>PlayRes: <strong>${escapeHtml(parsed.scriptInfo.PlayResX)}&times;${escapeHtml(parsed.scriptInfo.PlayResY)}</strong></div>
        <div>Font: <strong>${escapeHtml(st.Fontname)}</strong></div>
        <div>Size: <strong>${escapeHtml(st.Fontsize)}</strong></div>
        <div>Primary: <strong>${escapeHtml(st.PrimaryColour)}</strong></div>
        <div>Outline: <strong>${escapeHtml(st.OutlineColour)} (${escapeHtml(st.Outline)})</strong></div>
        <div>Align: <strong>an${escapeHtml(st.Alignment)}</strong></div>
        <div>Margins: <strong>${escapeHtml(st.MarginL)}/${escapeHtml(st.MarginR)}/${escapeHtml(st.MarginV)}</strong></div>
        <div>Events: <strong>${parsed.events.length}</strong></div>
      ` : `<div>No style parsed.</div>`;
    } else if (fmt === "srt") {
      ext = "srt";
      note.className = "info-banner warn";
      note.innerHTML = "Plain <code>.SRT</code> keeps your text and fixed <code>RLM</code> marks, but cannot carry font, outline, shadow, or position styling.";
      content = generateSRT(cues);
      selfCheck.classList.add("hidden");
    } else if (fmt === "vtt") {
      ext = "vtt";
      note.className = "info-banner";
      note.innerHTML = "WebVTT format for HTML5 web players.";
      content = generateVTT(cues);
      selfCheck.classList.add("hidden");
    } else {
      ext = "json";
      note.className = "info-banner";
      note.innerHTML = "Reusable style JSON config.";
      content = JSON.stringify({ type: "arabic-subtitle-studio-style", style: state.activeStyle }, null, 2);
      selfCheck.classList.add("hidden");
    }
    $("exportPreviewText").value = content;
    $("exportFileName").value = `${state.videoBaseName}.${ext}`;
  }

  function downloadTextFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function handleImportFile(file) {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (file.type.startsWith("video/") || /\.(mp4|mkv|webm|mov)$/i.test(lower)) {
      loadVideoFile(file);
      return;
    }
    if (/\.(ttf|otf|woff2?)$/i.test(lower)) {
      handleLocalFontUpload(file);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      if (lower.endsWith(".srt")) {
        const cues = parseSRT(text);
        if (!cues.length) return showToast("No valid SRT cues found.");
        state.cues = cues; state.selectedCueId = cues[0].id;
        state.videoBaseName = file.name.replace(/\.[^.]+$/, "");
        showToast(`Imported ${cues.length} cues from SRT`);
      } else if (lower.endsWith(".ass") || lower.endsWith(".ssa")) {
        const parsed = parseASS(text);
        if (!parsed.events.length) return showToast("No Dialogue events found.");
        if (parsed.styles[0]) {
          const st = parsed.styles[0];
          const prim = assColorToHexAndAlpha(st.PrimaryColour);
          const outl = assColorToHexAndAlpha(st.OutlineColour);
          const back = assColorToHexAndAlpha(st.BackColour);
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
        }
        state.cues = parsed.events.map((ev) => {
          const rawText = (ev.Text || "").replace(/\{[^}]*\}/g, "").replace(/\\N/g, "\n").replace(/\\n/g, "\n").replace(/\\h/g, " ");
          return { id: uid(), startMs: assTimeToMs(ev.Start), endMs: assTimeToMs(ev.End), lines: rawText.split("\n").map((t) => ({ text: t, role: "dialogue" })) };
        });
        state.selectedCueId = state.cues[0].id;
        state.videoBaseName = file.name.replace(/\.[^.]+$/, "");
        showToast(`Imported ${state.cues.length} cues & style from ASS`);
      } else if (lower.endsWith(".json")) {
        try {
          const data = JSON.parse(text);
          if (data.cues && data.activeStyle) {
            state.cues = data.cues; state.activeStyle = { ...createDefaultStyle(), ...data.activeStyle };
            if (Array.isArray(data.presets)) state.customPresets = data.presets;
            if (Array.isArray(data.favorites)) state.favorites = data.favorites;
            state.selectedCueId = state.cues[0]?.id || null;
            showToast("Imported project JSON");
          } else if (data.style) {
            setActiveEditingStyle({ ...createDefaultStyle(), ...data.style }, true);
            showToast("Imported style JSON");
          }
        } catch (err) { return showToast(`Invalid JSON: ${err.message}`); }
      } else {
        return showToast("Unsupported file. Drop .srt, .ass, video, font, or .json.");
      }
      updateDurationFromCues();
      syncStyleControlsFromState();
      renderPresets(); renderFavorites(); renderCueEditor(); renderTimeline(); schedulePreviewRender(); scheduleSave();
    };
    reader.readAsText(file, "UTF-8");
  }

  function setupGlobalDrop() {
    const overlay = $("dropOverlay");
    let dragCounter = 0;
    window.addEventListener("dragenter", (e) => {
      e.preventDefault();
      dragCounter++;
      overlay.classList.remove("hidden");
    });
    window.addEventListener("dragover", (e) => e.preventDefault());
    window.addEventListener("dragleave", () => {
      dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) overlay.classList.add("hidden");
    });
    window.addEventListener("drop", (e) => {
      e.preventDefault();
      dragCounter = 0;
      overlay.classList.add("hidden");
      const file = e.dataTransfer?.files?.[0];
      if (file) handleImportFile(file);
    });
  }

  function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll(".mode-tab").forEach((b) => {
      const active = b.dataset.tab === tab;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${tab}`));
    syncStyleControlsFromState();
    $("app").classList.toggle("compare-active", tab === "compare");
    if (tab === "fonts") renderFontComparison();
    if (tab === "lab") renderLab();
    if (tab === "compare") renderCompareTab();
    if (tab === "editor") updateVideoRectOverlay();
  }

  function escapeHtml(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function insertIntoTextarea(textarea, snippet) {
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? textarea.value.length;
    const real = snippet === "\\u200F" ? RLM : snippet;
    textarea.value = textarea.value.slice(0, start) + real + textarea.value.slice(end);
    const cursor = start + (real.length === 2 && (real === "«»" || real === '""' || real === "()") ? 1 : real.length);
    textarea.focus();
    textarea.setSelectionRange(cursor, cursor);
    textarea.dispatchEvent(new Event("input"));
  }

  function bindStyleInput(id, updater) {
    const el = $(id);
    const handler = () => {
      updater(getActiveEditingStyle(), el);
      syncStyleControlsFromState();
      schedulePreviewRender();
      if (state.activeTab === "lab") renderLab();
      scheduleSave();
    };
    el.addEventListener("input", handler);
    el.addEventListener("change", () => { pushUndo(); handler(); });
  }

  function wireEvents() {
    document.querySelectorAll(".mode-tab").forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));
    document.querySelectorAll("[data-open-sidebar]").forEach((b) => b.addEventListener("click", () => $(b.dataset.openSidebar === "left" ? "sidebarLeft" : "sidebarRight").classList.add("open")));
    document.querySelectorAll("[data-close-sidebar]").forEach((b) => b.addEventListener("click", () => $(b.dataset.closeSidebar === "left" ? "sidebarLeft" : "sidebarRight").classList.remove("open")));

    $("btnFixArabic").addEventListener("click", fixAllCuesArabicRtl);
    $("btnUndo").addEventListener("click", undo);
    $("btnRedo").addEventListener("click", redo);
    // Sidebar Minimize Toggles
    $("btnToggleLeftSidebar").addEventListener("click", () => { state.hideLeft = !state.hideLeft; syncSidebarCollapseUI(); });
    $("btnToggleRightSidebar").addEventListener("click", () => { state.hideRight = !state.hideRight; syncSidebarCollapseUI(); });

    // Compare Multiple Subtitle Files Events
    $("btnCmpAddFiles").addEventListener("click", () => $("fileCmpInput").click());
    $("fileCmpInput").addEventListener("change", (e) => {
      const files = Array.from(e.target.files || []).slice(0, 6 - state.compareFiles.length);
      if (!files.length) return;
      let loaded = 0;
      files.forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          const cues = parseAnySubtitleText(file.name, String(reader.result || ""));
          if (cues.length) {
            state.compareFiles.push({ id: uid(), name: file.name, role: detectFileLanguage(cues), cues });
          }
          loaded++;
          if (loaded === files.length) {
            renderCompareTab();
            showToast(`Added ${files.length} subtitle file(s) to Compare`);
          }
        };
        reader.readAsText(file, "UTF-8");
      });
      e.target.value = "";
    });
    $("btnCmpAddCurrent").addEventListener("click", () => {
      if (state.compareFiles.length >= 6) return showToast("Max 6 files in Compare.");
      state.compareFiles.push({
        id: uid(),
        name: `${state.videoBaseName} (Editor)`,
        role: detectFileLanguage(state.cues),
        cues: state.cues.map((c) => ({ ...c, lines: c.lines.map((l) => ({ ...l })) }))
      });
      renderCompareTab();
      showToast("Added current Editor subtitles to Compare");
    });
    $("btnCmpLoadDemo").addEventListener("click", loadCompareDemo);
    $("btnCmpCopyReport").addEventListener("click", copyCompareReport);
    $("btnCmpClearAll").addEventListener("click", () => { state.compareFiles = []; renderCompareTab(); });
    $("cmpSearchInput").addEventListener("input", (e) => { state.cmpSearch = e.target.value; renderCompareTab(); });
    $("cmpTolerance").addEventListener("change", (e) => { state.cmpToleranceMs = Number(e.target.value); renderCompareTab(); });
    document.querySelectorAll("[data-cmp-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.cmpFilter = btn.dataset.cmpFilter;
        document.querySelectorAll("[data-cmp-filter]").forEach((b) => b.classList.toggle("active", b === btn));
        renderCompareTab();
      });
    });

    $("btnCinemaMode").addEventListener("click", () => {
      $("app").classList.toggle("cinema-mode");
      setTimeout(updateVideoRectOverlay, 60);
    });

    $("btnImportSub").addEventListener("click", () => $("fileImportSub").click());
    $("fileImportSub").addEventListener("change", (e) => { handleImportFile(e.target.files[0]); e.target.value = ""; });
    $("btnImportStyleJson").addEventListener("click", () => $("fileImportStyleJson").click());
    $("fileImportStyleJson").addEventListener("change", (e) => { handleImportFile(e.target.files[0]); e.target.value = ""; });
    $("btnOpenExport").addEventListener("click", () => openExportModal("ass"));
    $("btnOpenMpcGuide").addEventListener("click", () => $("mpcGuideModal").classList.remove("hidden"));
    $("btnOpenReplace").addEventListener("click", () => { $("replaceResultNote").classList.add("hidden"); $("replaceModal").classList.remove("hidden"); });

    document.querySelectorAll("[data-close-modal]").forEach((b) => b.addEventListener("click", () => $(b.dataset.closeModal).classList.add("hidden")));
    document.querySelectorAll(".modal-backdrop").forEach((bg) => bg.addEventListener("click", (e) => { if (e.target === bg) bg.classList.add("hidden"); }));

    // Replace modal
    $("btnRunReplace").addEventListener("click", () => {
      const find = $("findText").value;
      const rep = $("replaceText").value;
      const useRx = $("replaceUseRegex").checked;
      if (!find) return;
      let count = 0;
      try {
        const rx = useRx ? new RegExp(find, "g") : null;
        state.cues.forEach((c) => c.lines.forEach((l) => {
          const next = useRx ? l.text.replace(rx, () => { count++; return rep; }) : l.text.split(find).join(rep);
          if (!useRx && next !== l.text) count += l.text.split(find).length - 1;
          l.text = next;
        }));
      } catch (err) {
        $("replaceResultNote").textContent = `Regex error: ${err.message}`;
        $("replaceResultNote").className = "info-banner warn";
        $("replaceResultNote").classList.remove("hidden");
        return;
      }
      $("replaceResultNote").textContent = `Replaced ${count} occurrence(s).`;
      $("replaceResultNote").className = "info-banner";
      $("replaceResultNote").classList.remove("hidden");
      renderCueEditor(); renderTimeline(); schedulePreviewRender(); scheduleSave();
    });

    // Export modal
    document.querySelectorAll(".export-tab").forEach((tab) => tab.addEventListener("click", () => {
      state.exportFormat = tab.dataset.exportFormat;
      document.querySelectorAll(".export-tab").forEach((t) => t.classList.toggle("active", t === tab));
      updateExportPreview();
    }));
    $("exportScope").addEventListener("change", updateExportPreview);
    $("exportPlayRes").addEventListener("change", updateExportPreview);
    $("btnCopyExport").addEventListener("click", async () => { await navigator.clipboard.writeText($("exportPreviewText").value); showToast("Copied to clipboard"); });
    $("btnDownloadExport").addEventListener("click", () => {
      const name = $("exportFileName").value.trim() || `arabic_subtitles.${state.exportFormat}`;
      const raw = $("exportPreviewText").value;
      downloadTextFile(name, state.exportFormat === "ass" || state.exportFormat === "srt" ? "\uFEFF" + raw : raw, "text/plain;charset=utf-8");
      showToast(`Downloaded ${name}`);
    });

    // Video & Transport
    $("btnUploadVideo").addEventListener("click", () => $("fileUploadVideo").click());
    $("fileUploadVideo").addEventListener("change", (e) => { if (e.target.files[0]) loadVideoFile(e.target.files[0]); e.target.value = ""; });
    $("btnClearVideo").addEventListener("click", clearLocalVideo);
    $("btnPlayPause").addEventListener("click", togglePlay);
    $("btnStepBack").addEventListener("click", () => seekToMs(state.currentTimeMs - 2000));
    $("btnStepFwd").addEventListener("click", () => seekToMs(state.currentTimeMs + 2000));
    $("btnMute").addEventListener("click", () => { state.muted = !state.muted; $("videoPlayer").muted = state.muted; $("btnMute").textContent = state.muted ? "🔇" : "🔊"; });
    $("seekSlider").addEventListener("input", (e) => seekToMs((Number(e.target.value) / 1000) * state.durationMs));
    $("btnToggleSafeArea").addEventListener("click", () => $("safeGuides").classList.toggle("hidden"));
    const updateFullscreenBtn = () => {
      const active = !!document.fullscreenElement || $("previewShell").classList.contains("pseudo-fullscreen");
      $("btnFullscreen").textContent = active ? "Exit Fullscreen" : "Fullscreen";
      $("btnFullscreen").classList.toggle("active", active);
      setTimeout(updateVideoRectOverlay, 60);
      setTimeout(updateVideoRectOverlay, 220);
    };
    document.addEventListener("fullscreenchange", updateFullscreenBtn);
    document.addEventListener("webkitfullscreenchange", updateFullscreenBtn);
    $("btnFullscreen").addEventListener("click", async () => {
      const shell = $("previewShell");
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        await (document.exitFullscreen?.() || document.webkitExitFullscreen?.());
        shell.classList.remove("pseudo-fullscreen");
        updateFullscreenBtn();
        return;
      }
      if (shell.classList.contains("pseudo-fullscreen")) {
        shell.classList.remove("pseudo-fullscreen");
        updateFullscreenBtn();
        return;
      }
      try {
        if (shell.requestFullscreen) await shell.requestFullscreen();
        else if (shell.webkitRequestFullscreen) await shell.webkitRequestFullscreen();
        else shell.classList.add("pseudo-fullscreen");
      } catch (_) {
        shell.classList.add("pseudo-fullscreen");
      }
      updateFullscreenBtn();
    });
    $("btnTryLibass").addEventListener("click", tryInitLibass);

    // A/B Compare
    $("btnAbCompare").addEventListener("click", () => {
      state.abEnabled = !state.abEnabled;
      $("btnAbCompare").classList.toggle("active", state.abEnabled);
      syncAbLayerVisibility();
      renderCssOverlayPreview();
      if (state.abEnabled) showToast("A/B Split ON — drag amber divider to compare");
    });
    $("btnSnapshotA").addEventListener("click", () => {
      state.snapshotA = cloneStyle(state.activeStyle);
      scheduleSave();
      renderCssOverlayPreview();
      showToast("Captured current style as Snapshot A");
    });

    // Swatches
    document.querySelectorAll("[data-swatch]").forEach((sw) => sw.addEventListener("click", () => {
      pushUndo();
      getActiveEditingStyle().primaryColor = sw.dataset.swatch;
      syncStyleControlsFromState(); schedulePreviewRender(); if (state.activeTab === "lab") renderLab(); scheduleSave();
    }));

    // Presets & Project
    $("btnSavePreset").addEventListener("click", () => {
      const name = prompt("Save current style as preset:");
      if (!name || !name.trim()) return;
      const p = { id: uid(), name: name.trim(), builtin: false, style: cloneStyle(getActiveEditingStyle()) };
      state.customPresets.push(p); state.activePresetId = p.id;
      renderPresets(); scheduleSave(); showToast(`Saved "${p.name}"`);
    });
    $("btnExportProject").addEventListener("click", () => {
      downloadTextFile(`${state.videoBaseName}_project.json`, JSON.stringify({ cues: state.cues, activeStyle: state.activeStyle, presets: state.customPresets, favorites: state.favorites, meta: { app: "Arabic Subtitle Studio", exportedAt: new Date().toISOString() } }, null, 2), "application/json");
    });
    $("btnResetAll").addEventListener("click", () => {
      if (!confirm("Reset everything to default?")) return;
      localStorage.removeItem(STORAGE_KEY);
      state.cues = createDefaultCues(); state.selectedCueId = state.cues[0].id;
      state.activeStyle = cloneStyle(BUILTIN_PRESETS[0].style); state.activePresetId = BUILTIN_PRESETS[0].id;
      state.customPresets = []; state.favorites = [];
      syncStyleControlsFromState(); renderPresets(); renderFavorites(); renderCueEditor(); renderTimeline(); schedulePreviewRender();
    });
    $("btnResetStyle").addEventListener("click", () => { setActiveEditingStyle(BUILTIN_PRESETS[0].style, true); showToast("Style reset"); });

    // Cue Editor
    $("editCueText").addEventListener("input", () => {
      if (!state.playing) state.forceShowSelected = true;
      const cue = getSelectedCue(); if (!cue) return;
      cue.lines = $("editCueText").value.split("\n").map((t, i) => ({ text: t, role: cue.lines[i]?.role || "dialogue" }));
      renderRlmVisualizer($("editCueText").value);
      const stats = computeCueStats(cue);
      $("cueCpsBadge").textContent = `${stats.cps} CPS`;
      $("cueCpsBadge").className = "chip " + (stats.cps <= 17 ? "chip-ok" : stats.cps <= 22 ? "chip-warn" : "chip-bad");
      $("cueCharBadge").textContent = `${stats.maxLine} chars`;
      renderTimeline(); schedulePreviewRender(); scheduleSave(); validateCue(cue, state.cues.indexOf(cue));
    });
    $("editStartMs").addEventListener("change", () => { const c = getSelectedCue(); if (!c) return; c.startMs = Math.max(0, Number($("editStartMs").value) || 0); renderCueEditor(); renderTimeline(); updateDurationFromCues(); schedulePreviewRender(); scheduleSave(); });
    $("editEndMs").addEventListener("change", () => { const c = getSelectedCue(); if (!c) return; c.endMs = Math.max(0, Number($("editEndMs").value) || 0); renderCueEditor(); renderTimeline(); updateDurationFromCues(); schedulePreviewRender(); scheduleSave(); });
    document.querySelectorAll("[data-insert]").forEach((b) => b.addEventListener("click", () => insertIntoTextarea($("editCueText"), b.dataset.insert)));
    $("btnSplitTwoLines").addEventListener("click", () => {
      const ta = $("editCueText"), words = ta.value.trim().split(/\s+/);
      if (words.length < 2 || ta.value.includes("\n")) return;
      const mid = Math.ceil(words.length / 2);
      ta.value = `${words.slice(0, mid).join(" ")}\n${words.slice(mid).join(" ")}`;
      ta.dispatchEvent(new Event("input")); renderCueEditor();
    });
    $("btnAddDialogueDash").addEventListener("click", () => {
      const ta = $("editCueText");
      ta.value = ta.value.split("\n").map((l) => (l.trim().startsWith("-") ? l : `- ${l.trim()}`)).join("\n");
      ta.dispatchEvent(new Event("input")); renderCueEditor();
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
      cue.lines = sc.lines.map((l) => ({ ...l }));
      renderCueEditor(); renderTimeline(); schedulePreviewRender(); scheduleSave(); sampleSel.value = "";
    });

    // Timeline tools
    $("searchCueInput").addEventListener("input", (e) => { state.searchQuery = e.target.value; state.currentPage = 0; renderTimeline(); });
    $("btnShiftMinus").addEventListener("click", () => shiftAllCues(-250));
    $("btnShiftPlus").addEventListener("click", () => shiftAllCues(250));
    $("btnAddCue").addEventListener("click", () => {
      const last = state.cues[state.cues.length - 1], startMs = last ? last.endMs + 250 : 0;
      const nc = { id: uid(), startMs, endMs: startMs + 3500, lines: [{ text: "سطر جديد…", role: "dialogue" }] };
      state.cues.push(nc); state.selectedCueId = nc.id;
      updateDurationFromCues(); renderCueEditor(); renderTimeline(); seekToMs(nc.startMs); schedulePreviewRender(); scheduleSave();
    });
    $("btnMergeNext").addEventListener("click", () => {
      const idx = state.cues.findIndex((c) => c.id === state.selectedCueId);
      if (idx === -1 || idx >= state.cues.length - 1) return showToast("Select a cue that has a next cue to merge.");
      const cur = state.cues[idx];
      const next = state.cues[idx + 1];
      cur.endMs = Math.max(cur.endMs, next.endMs);
      cur.lines = [...(cur.lines || []), ...(next.lines || [])];
      state.cues.splice(idx + 1, 1);
      renderCueEditor(); renderTimeline(); schedulePreviewRender(); scheduleSave();
      showToast("Merged with next cue");
    });
    $("btnSortCues").addEventListener("click", () => {
      state.cues.sort((a, b) => a.startMs - b.startMs);
      renderCueEditor(); renderTimeline(); schedulePreviewRender(); scheduleSave();
      showToast("Sorted all cues by start time");
    });
    $("btnSnapEnd").addEventListener("click", () => {
      const idx = state.cues.findIndex((c) => c.id === state.selectedCueId);
      if (idx === -1 || idx >= state.cues.length - 1) return showToast("No next cue to snap to.");
      const cur = state.cues[idx];
      const next = state.cues[idx + 1];
      cur.endMs = Math.max(cur.startMs + 250, next.startMs - 80);
      renderCueEditor(); renderTimeline(); schedulePreviewRender(); scheduleSave();
      showToast("Snapped cue end to next cue (-80ms)");
    });
    const updateFfmpegCmd = () => {
      const mkv = ($("ffMkvName").value || "movie.mkv").trim();
      const base = mkv.replace(/\.[^.]+$/, "");
      const streams = ($("ffStreams").value || "2").split(",").map((s) => s.trim()).filter(Boolean);
      const maps = streams.map((st) => `-map 0:${st} -c:s copy "${base}.track${st}.srt"`).join(" ");
      $("ffCmdOut").textContent = `ffmpeg -i "${mkv}" ${maps}`;
    };
    $("ffMkvName").addEventListener("input", updateFfmpegCmd);
    $("ffStreams").addEventListener("input", updateFfmpegCmd);
    $("btnCopyFfmpeg").addEventListener("click", async () => {
      await navigator.clipboard.writeText($("ffCmdOut").textContent);
      showToast("FFmpeg command copied");
    });
    $("btnDuplicateCue").addEventListener("click", () => {
      const c = getSelectedCue(); if (!c) return;
      const copy = { id: uid(), startMs: c.endMs + 200, endMs: c.endMs + 200 + Math.max(500, c.endMs - c.startMs), lines: c.lines.map((l) => ({ ...l })) };
      state.cues.splice(state.cues.indexOf(c) + 1, 0, copy); state.selectedCueId = copy.id;
      updateDurationFromCues(); renderCueEditor(); renderTimeline(); schedulePreviewRender(); scheduleSave();
    });
    $("btnDeleteCue").addEventListener("click", () => {
      if (state.cues.length <= 1) return showToast("Keep at least one cue.");
      const idx = state.cues.findIndex((c) => c.id === state.selectedCueId);
      if (idx === -1) return;
      state.cues.splice(idx, 1); state.selectedCueId = state.cues[Math.max(0, idx - 1)].id;
      renderCueEditor(); renderTimeline(); schedulePreviewRender(); scheduleSave();
    });
    $("btnPrevPage").addEventListener("click", () => { state.currentPage--; renderTimeline(); });
    $("btnNextPage").addEventListener("click", () => { state.currentPage++; renderTimeline(); });

    // Font compare & Style lab
    $("btnDetectFonts").addEventListener("click", detectInstalledFonts);
    $("btnUploadLocalFont").addEventListener("click", () => $("fileUploadLocalFont").click());
    $("fileUploadLocalFont").addEventListener("change", (e) => { handleLocalFontUpload(e.target.files[0]); e.target.value = ""; });
    document.querySelectorAll("[data-font-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.fontFilter = btn.dataset.fontFilter;
        document.querySelectorAll("[data-font-filter]").forEach((b) => b.classList.toggle("active", b === btn));
        renderFontComparison();
      });
    });
    $("fontSearchInput").addEventListener("input", (e) => { state.fontSearch = e.target.value; renderFontComparison(); });

    ["compareSentence","compareSize","compareWeight","compareOutline"].forEach((id) => {
      $(id).addEventListener("input", renderFontComparison);
      $(id).addEventListener("change", renderFontComparison);
    });
    $("btnCopySlotStyle").addEventListener("click", () => { state.clipboardStyle = cloneStyle(state.labSlots[state.focusedLabSlot].style); $("btnPasteSlotStyle").disabled = false; showToast("Copied slot style"); });
    $("btnPasteSlotStyle").addEventListener("click", () => { if (!state.clipboardStyle) return; state.labSlots[state.focusedLabSlot].style = cloneStyle(state.clipboardStyle); renderLab(); syncStyleControlsFromState(); scheduleSave(); });

    // Right sidebar controls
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
      pushUndo(); getActiveEditingStyle().alignment = Number(btn.dataset.align);
      syncStyleControlsFromState(); schedulePreviewRender(); if (state.activeTab === "lab") renderLab(); scheduleSave();
    }));

    // Keyboard shortcuts
    window.addEventListener("keydown", (e) => {
      const tag = (e.target.tagName || "").toLowerCase();
      const typing = tag === "input" || tag === "textarea" || tag === "select";
      if (e.key === "Escape") {
        const openModal = document.querySelector(".modal-backdrop:not(.hidden)");
        if (openModal) { openModal.classList.add("hidden"); return; }
        const shell = $("previewShell");
        if (shell.classList.contains("pseudo-fullscreen")) {
          shell.classList.remove("pseudo-fullscreen");
          $("btnFullscreen").textContent = "Fullscreen";
          $("btnFullscreen").classList.remove("active");
          setTimeout(updateVideoRectOverlay, 60);
          return;
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openCmdPalette(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); openExportModal("ass"); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !typing) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if (typing) return;
      if (e.code === "Space") { e.preventDefault(); togglePlay(); }
      else if (e.key === "ArrowLeft" && e.shiftKey) {
        e.preventDefault();
        const c = getSelectedCue();
        if (c) { c.startMs = Math.max(0, c.startMs - 50); c.endMs = Math.max(c.startMs + 200, c.endMs - 50); renderCueEditor(); renderTimeline(); schedulePreviewRender(); scheduleSave(); showToast("Nudged cue -50ms"); }
      }
      else if (e.key === "ArrowRight" && e.shiftKey) {
        e.preventDefault();
        const c = getSelectedCue();
        if (c) { c.startMs += 50; c.endMs += 50; renderCueEditor(); renderTimeline(); schedulePreviewRender(); scheduleSave(); showToast("Nudged cue +50ms"); }
      }
      else if (e.key === "ArrowLeft") { e.preventDefault(); seekToMs(state.currentTimeMs - 2000); }
      else if (e.key === "ArrowRight") { e.preventDefault(); seekToMs(state.currentTimeMs + 2000); }
      else if (e.key === "[") { state.hideLeft = !state.hideLeft; syncSidebarCollapseUI(); }
      else if (e.key === "]") { state.hideRight = !state.hideRight; syncSidebarCollapseUI(); }
      else if (e.key.toLowerCase() === "j" || e.key.toLowerCase() === "k") {
        const curIdx = state.cues.findIndex((c) => c.id === state.selectedCueId);
        const nextIdx = Math.max(0, Math.min(state.cues.length - 1, curIdx + (e.key.toLowerCase() === "j" ? 1 : -1)));
        if (state.cues[nextIdx]) {
          state.selectedCueId = state.cues[nextIdx].id;
          seekToMs(state.cues[nextIdx].startMs, true);
          renderCueEditor();
          renderTimeline();
          document.querySelector(`#cueTableBody tr[data-cue-id="${state.selectedCueId}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      }
      else if (e.key === "?") { $("shortcutsModal").classList.remove("hidden"); }
      else if (e.key.toLowerCase() === "c") { $("app").classList.toggle("cinema-mode"); setTimeout(updateVideoRectOverlay, 60); }
    });

    // Smart Bidi Linter
    $("btnOpenLint").addEventListener("click", () => { $("lintModal").classList.remove("hidden"); renderLintModal(); });
    $("btnRescanLint").addEventListener("click", renderLintModal);
    $("btnApplyCleanupRules").addEventListener("click", applySelectedCleanupRules);

    // Dual-Language EN Reference Track
    $("btnLoadEnRef").addEventListener("click", () => $("fileImportEnRef").click());
    $("fileImportEnRef").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const parsed = parseSRT(String(reader.result || ""));
        if (!parsed.length) return showToast("No valid EN cues found.");
        state.enRefCues = parsed;
        renderCueEditor();
        renderTimeline();
        scheduleSave();
        showToast(`Loaded ${parsed.length} English reference cues`);
      };
      reader.readAsText(file, "UTF-8");
      e.target.value = "";
    });

    // Export embed font toggle
    $("exportEmbedFont").addEventListener("change", updateExportPreview);
    $("exportPlayerProfile").addEventListener("change", updateExportPreview);
    $("exportRoleStyles").addEventListener("change", updateExportPreview);

    // Crop Mask & Backdrop Exposure
    $("cropMaskSelect").addEventListener("change", applyCropMask);
    $("backdropExposure").addEventListener("input", (e) => {
      const f = `brightness(${e.target.value}%)`;
      $("sceneBackdrop").style.filter = f;
      $("videoPlayer").style.filter = f;
    });

    // Sync, FPS Stretch & Overlap Modal
    $("btnOpenSync").addEventListener("click", () => {
      if (state.cues.length) {
        $("syncFirstMs").value = Math.round(state.cues[0].startMs);
        $("syncLastMs").value = Math.round(state.cues[state.cues.length - 1].startMs);
      }
      $("syncModal").classList.remove("hidden");
    });
    document.querySelectorAll("[data-fps-ratio]").forEach((b) => {
      b.addEventListener("click", () => applyFpsStretch(parseFloat(b.dataset.fpsRatio)));
    });
    $("btnApplyTwoPointSync").addEventListener("click", applyTwoPointSync);
    $("btnFixOverlaps").addEventListener("click", autoFixOverlaps);

    // Command Palette (Ctrl+K)
    $("btnOpenCmd").addEventListener("click", openCmdPalette);
    $("cmdSearchInput").addEventListener("input", (e) => renderCmdList(e.target.value));
    $("cmdSearchInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const first = $("cmdList").querySelector(".cmd-item");
        if (first) first.click();
      }
    });

    window.addEventListener("resize", () => { updateVideoRectOverlay(); drawWaveform(); });
    if (window.ResizeObserver) new ResizeObserver(updateVideoRectOverlay).observe($("previewViewport"));
  }


  // ------------------------------------------------------------------------
  // 15. Dual-Language EN Reference, Smart Bidi Linter, Command Palette & Resizers
  // ------------------------------------------------------------------------
  function updateEmbedFontStatus() {
    const el = $("exportEmbedStatus");
    if (!el) return;
    const withBytes = state.localPreviewFonts.filter((f) => f.bytes);
    if (!withBytes.length) {
      el.textContent = "Upload a .TTF/.OTF in the Fonts tab to embed it.";
    } else {
      el.textContent = `Available to embed: ${withBytes.map((f) => f.fileName).join(", ")}`;
    }
  }

  function findEnRefForCue(cue) {
    if (!cue || !state.enRefCues.length) return "";
    const mid = (cue.startMs + cue.endMs) / 2;
    const hit = state.enRefCues.find((e) => mid >= e.startMs && mid <= e.endMs) ||
                state.enRefCues.find((e) => Math.max(e.startMs, cue.startMs) < Math.min(e.endMs, cue.endMs));
    return hit ? (hit.lines || []).map((l) => l.text).join(" / ") : "";
  }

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
    const issues = runBidiLint();
    $("lintSummaryText").textContent = issues.length
      ? `Found ${issues.length} issue(s) across ${state.cues.length} cues.`
      : `All ${state.cues.length} cues look clean!`;
    const list = $("lintIssueList");
    list.innerHTML = "";
    if (!issues.length) {
      list.innerHTML = `<div class="info-banner">No Bidi, OCR, or timing issues detected.</div>`;
      return;
    }
    issues.slice(0, 200).forEach((iss) => {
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
        $("lintModal").classList.add("hidden");
        state.selectedCueId = iss.cueId;
        const cue = getSelectedCue();
        if (cue) seekToMs(cue.startMs, true);
        renderCueEditor();
        renderTimeline();
        renderCssOverlayPreview();
      });
      list.appendChild(row);
    });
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
    const rRlm = $("ruleRlm").checked;
    const rEll = $("ruleEllipsis").checked;
    const rPer = $("rulePersian").checked;
    const rTash = $("ruleStripTashkeel").checked;
    const rBal = $("ruleBalanceLines").checked;
    let touched = 0;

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
              bal.split("\n").forEach((part) => {
                newLines.push({ text: rRlm ? fixArabicLine(part).text : part, role: ln.role });
              });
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

    renderCueEditor();
    renderTimeline();
    renderLintModal();
    schedulePreviewRender();
    scheduleSave();
    showToast(`Cleanup complete (${touched} line(s) updated)`);
  }

  function setupResizablePanes() {
    const bindResizer = (resizerId, cssVar, isRight) => {
      const handle = $(resizerId);
      if (!handle) return;
      let active = false, startX = 0, startW = 0;
      handle.addEventListener("pointerdown", (e) => {
        active = true;
        startX = e.clientX;
        const cur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(cssVar)) || 280;
        startW = cur;
        handle.classList.add("dragging");
        handle.setPointerCapture(e.pointerId);
      });
      handle.addEventListener("pointermove", (e) => {
        if (!active) return;
        const dx = e.clientX - startX;
        const next = Math.max(200, Math.min(460, isRight ? startW - dx : startW + dx));
        document.documentElement.style.setProperty(cssVar, `${next}px`);
        updateVideoRectOverlay();
      });
      const stop = () => { active = false; handle.classList.remove("dragging"); };
      handle.addEventListener("pointerup", stop);
      handle.addEventListener("pointercancel", stop);
    };
    bindResizer("resizeLeft", "--sidebar-l-w", false);
    bindResizer("resizeRight", "--sidebar-r-w", true);
  }

  function getCommands() {
    return [
      { label: "Fix Arabic RTL & Punctuation", cat: "Cleanup", run: fixAllCuesArabicRtl },
      { label: "Open Smart Bidi & OCR Linter", cat: "Cleanup", run: () => { $("lintModal").classList.remove("hidden"); renderLintModal(); } },
      { label: "Load English Reference Track (.SRT)", cat: "Reference", run: () => $("fileImportEnRef").click() },
      { label: "Export Styled .ASS (1080p)", cat: "Export", run: () => { $("exportPlayRes").value = "1080p"; openExportModal("ass"); } },
      { label: "Export Styled .ASS (4K UHD)", cat: "Export", run: () => { $("exportPlayRes").value = "4k"; openExportModal("ass"); } },
      { label: "Toggle A/B Split Compare", cat: "Preview", run: () => $("btnAbCompare").click() },
      { label: "Toggle Cinema View", cat: "Preview", run: () => $("btnCinemaMode").click() },
      { label: "Toggle Fullscreen Preview", cat: "Preview", run: () => $("btnFullscreen").click() },
      { label: "Shift All Cues -250ms", cat: "Timing", run: () => shiftAllCues(-250) },
      { label: "Shift All Cues +250ms", cat: "Timing", run: () => shiftAllCues(250) },
      { label: "Open Sync / FPS Drift / Overlap Fixer", cat: "Timing", run: () => $("btnOpenSync").click() },
      { label: "Auto-Fix Overlaps (80ms min gap)", cat: "Timing", run: autoFixOverlaps },
      { label: "Switch to Font Comparison", cat: "Navigate", run: () => switchTab("fonts") },
      { label: "Switch to Style Lab", cat: "Navigate", run: () => switchTab("lab") },
      { label: "Switch to Compare Files Tab", cat: "Navigate", run: () => switchTab("compare") },
      { label: "Toggle Left Sidebar", cat: "View", run: () => { state.hideLeft = !state.hideLeft; syncSidebarCollapseUI(); } },
      { label: "Toggle Right Sidebar", cat: "View", run: () => { state.hideRight = !state.hideRight; syncSidebarCollapseUI(); } },
      { label: "Show Keyboard Shortcuts (?)", cat: "Help", run: () => $("shortcutsModal").classList.remove("hidden") },
      ...BUILTIN_PRESETS.map((p) => ({
        label: `Apply Preset: ${p.name}`,
        cat: "Preset",
        run: () => { state.activePresetId = p.id; setActiveEditingStyle(p.style, true); renderPresets(); }
      }))
    ];
  }

  function openCmdPalette() {
    $("cmdPaletteModal").classList.remove("hidden");
    const inp = $("cmdSearchInput");
    inp.value = "";
    renderCmdList("");
    setTimeout(() => inp.focus(), 30);
  }

  function renderCmdList(query) {
    const q = query.trim().toLowerCase();
    const list = $("cmdList");
    list.innerHTML = "";
    const cmds = getCommands().filter((c) => !q || c.label.toLowerCase().includes(q) || c.cat.toLowerCase().includes(q));
    cmds.forEach((cmd, idx) => {
      const btn = document.createElement("button");
      btn.className = "cmd-item" + (idx === 0 ? " active" : "");
      btn.innerHTML = `<span>${escapeHtml(cmd.label)}</span><span class="cmd-cat">${escapeHtml(cmd.cat)}</span>`;
      btn.addEventListener("click", () => {
        $("cmdPaletteModal").classList.add("hidden");
        cmd.run();
      });
      list.appendChild(btn);
    });
  }


  // ------------------------------------------------------------------------
  // 16. Waveform Strip, Crop Masks, Exposure & Two-Point FPS Sync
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

  function applyFpsStretch(ratio) {
    state.cues.forEach((c) => {
      c.startMs = Math.max(0, Math.round(c.startMs * ratio));
      c.endMs = Math.max(c.startMs + 200, Math.round(c.endMs * ratio));
    });
    updateDurationFromCues();
    renderCueEditor();
    renderTimeline();
    schedulePreviewRender();
    scheduleSave();
    showToast(`Applied FPS stretch ×${ratio.toFixed(4)}`);
  }

  function applyTwoPointSync() {
    if (state.cues.length < 2) return showToast("Need at least 2 cues for two-point sync.");
    const newFirst = Number($("syncFirstMs").value);
    const newLast = Number($("syncLastMs").value);
    const oldFirst = state.cues[0].startMs;
    const oldLast = state.cues[state.cues.length - 1].startMs;
    if (oldLast <= oldFirst || newLast <= newFirst) return showToast("Last time must be greater than first time.");
    const scale = (newLast - newFirst) / (oldLast - oldFirst);
    state.cues.forEach((c) => {
      c.startMs = Math.max(0, Math.round(newFirst + (c.startMs - oldFirst) * scale));
      c.endMs = Math.max(c.startMs + 200, Math.round(newFirst + (c.endMs - oldFirst) * scale));
    });
    updateDurationFromCues();
    renderCueEditor();
    renderTimeline();
    schedulePreviewRender();
    scheduleSave();
    showToast(`Two-point sync applied (scale ×${scale.toFixed(4)})`);
  }

  function autoFixOverlaps() {
    const gap = Math.max(0, Number($("minGapMs").value) || 80);
    state.cues.sort((a, b) => a.startMs - b.startMs);
    let fixed = 0;
    for (let i = 0; i < state.cues.length - 1; i++) {
      const cur = state.cues[i];
      const next = state.cues[i + 1];
      if (cur.endMs > next.startMs - gap) {
        cur.endMs = Math.max(cur.startMs + 250, next.startMs - gap);
        fixed++;
      }
    }
    renderCueEditor();
    renderTimeline();
    schedulePreviewRender();
    scheduleSave();
    showToast(`Fixed ${fixed} overlap(s) with ${gap}ms min gap`);
  }


  // ------------------------------------------------------------------------
  // 17. Sidebar Minimize & Multi-File Subtitle Compare Engine
  // ------------------------------------------------------------------------
  function syncSidebarCollapseUI() {
    $("app").classList.toggle("hide-left", !!state.hideLeft);
    $("app").classList.toggle("hide-right", !!state.hideRight);
    $("btnToggleLeftSidebar")?.classList.toggle("active", !state.hideLeft);
    $("btnToggleRightSidebar")?.classList.toggle("active", !state.hideRight);
    try {
      localStorage.setItem("ass_studio_sidebars", JSON.stringify({ left: state.hideLeft, right: state.hideRight }));
    } catch (_) {}
    setTimeout(updateVideoRectOverlay, 40);
  }

  function loadSidebarCollapseState() {
    try {
      const saved = JSON.parse(localStorage.getItem("ass_studio_sidebars") || "{}");
      state.hideLeft = !!saved.left;
      state.hideRight = !!saved.right;
    } catch (_) {}
    syncSidebarCollapseUI();
  }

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

  function renderCompareTab() {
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

  function copyCompareReport() {
    if (!state.compareFiles.length) return showToast("Add subtitle files first.");
    const rows = buildAlignedCompareRows();
    const lines = [
      "# Subtitle Comparison Report",
      "",
      ...state.compareFiles.map((f, fi) => {
        const miss = rows.filter((r) => !r.cells[fi]).length;
        const m = scoreCompareFile(f, miss);
        return `- **${f.name}** (${f.role.toUpperCase()}): Score ${m.score}/100 · ${f.cues.length} cues · ${miss} missing · ${m.issueCount} OCR/Bidi issues · Avg ${m.avgCps} CPS`;
      }),
      "",
      `Total aligned rows: ${rows.length} | Diffs: ${rows.filter((r) => r.status === "diff").length} | Missing: ${rows.filter((r) => r.status === "missing").length}`
    ];
    navigator.clipboard.writeText(lines.join("\n")).then(() => showToast("Comparison report copied to clipboard"));
  }

  function init() {
    loadState();
    state.selectedCueId = state.cues[0]?.id || null;
    updateDurationFromCues();
    applySceneBackdrop();
    renderScenes();
    renderPresets();
    renderFavorites();
    renderCueEditor();
    renderTimeline();
    syncStyleControlsFromState();
    updateUndoRedoButtons();
    setupDragPosition();
    setupAbDividerDrag();
    setupVisualTimelineScrub();
    setupGlobalDrop();
    wireEvents();
    updateVideoRectOverlay();
    loadSidebarCollapseState();
    setupResizablePanes();
    runBidiLint();
    updateEmbedFontStatus();
    loadStateFromIdb();
    tryInitLibass();
  }

  document.addEventListener("DOMContentLoaded", init);
})();