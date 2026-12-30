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
  // Short screens (laptops) give the cue editor more room by default
  const DEFAULT_SPLIT = { editor: window.innerHeight < 820 ? (window.innerWidth <= 1140 ? 0.38 : 0.44) : 0.50, fonts: 0.72, lab: 1, compare: 1 };
  const DEFAULT_SIDEBARS = {
    editor: { left: true, right: true },
    fonts: { left: false, right: true },
    lab: { left: true, right: true },
    compare: { left: false, right: false }
  };
  const DEFAULT_COLLAPSED = { editor: false, fonts: false, lab: true, compare: true };
  const MAX_HISTORY = 50;
  let SHORTCUTS = [];   // keyboard shortcut registry, filled in section 19b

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
  // 2. Cinematic Scene Stills (16:9 JPEGs in ./scenes, with avgBgHex for the Contrast Meter)
  // ------------------------------------------------------------------------
  const SCENE_DIR = "scenes";
  const SCENE_W = 1280, SCENE_H = 720;
  const sceneAsset = (id, name, mood, avgBgHex, sample) => ({ id, name, mood, avgBgHex, sample, src: `${SCENE_DIR}/${id}.jpg`, thumb: `${SCENE_DIR}/thumbs/${id}.jpg` });
  const DEMO_SCENES = [
    sceneAsset("noir-hdr", "Neon Rain", "Noir · wet streets", "#322f38", "هل تظن أن أحداً سيجدنا هنا؟"),
    sceneAsset("desert-dusk", "Desert Highway", "Amber · wide open", "#2d1f25", "الطريق طويل، لكن الشمس لم تغب بعد…"),
    sceneAsset("cinema-hall", "Cinema Hall", "Warm · velvet red", "#3c0e1c", "- أين نحن؟\n- في السينما."),
    sceneAsset("scifi-orbit", "Deep Space", "High contrast · cool", "#213246", "المدار مستقر؛ نستعد للهبوط الآن."),
    sceneAsset("sunlit-day", "White Dunes", "Bright · contrast test", "#a9aab0", "اختبار التباين على خلفية مضيئة!"),
    sceneAsset("fog-thriller", "Misty Forest", "Low-key · moody", "#35352c", "لا يمكنك الهروب من الحقيقة…"),
    sceneAsset("souk-market", "Old Souk", "Busy · warm daylight", "#4a3b3a", "لن تجد أفضل من هذا في السوق كله."),
    sceneAsset("living-room", "Living Room", "Soft light · dialogue", "#1d1510", "- هل تحدثت معه؟\n- ليس بعد."),
    sceneAsset("stadium-crowd", "Stadium Night", "Crowd · loud colours", "#62484e", "هدف! إنه هدف لا يُنسى!")
  ];
  // Frame ratios the preview can be forced to (Scope / Flat / 4:3 tests)
  const FRAME_RATIOS = [["auto", "Auto"], ["1.7778:1", "16:9"], ["1.85:1", "1.85:1"], ["2:1", "2:1"], ["2.2:1", "2.2:1"], ["2.35:1", "2.35:1"], ["2.39:1", "2.39:1"], ["1.3333:1", "4:3"]];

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
  // 4. Bidi engine & Arabic RTL mastering (pure functions, no DOM)
  //    Verified against libass renders and the browser engine — see scripts/bidi_test.mjs
  // ------------------------------------------------------------------------
  // <bidi-core>
  // Unicode Bidirectional Algorithm for one line at a time, plus a planner that adds direction marks
  // only where a player needs them. Why: browsers, phones and mpv (.srt) detect the paragraph direction
  // from the text (Arabic → right-to-left), while libass for .ass, VSFilter and MPC-style renderers assume
  // every line is left-to-right. In a left-to-right paragraph, neutral punctuation at the edges of an Arabic
  // line lands on the wrong side ("مرحبا!" shows the ! on the right); U+200F (RLM) at the very edge pulls it
  // back. Lines without edge punctuation render the same everywhere and get no mark.
  const BIDI_CLASSES = ["AL", "AN", "B", "BN", "CS", "EN", "ES", "ET", "FSI", "L", "LRE", "LRI", "LRO", "NSM", "ON", "PDF", "PDI", "R", "RLE", "RLI", "RLO", "S", "WS"];
  // Code points whose bidi class is not L, as base-36 "start~end<class>" ranges: BMP, then RTL scripts of plane 1
  const BIDI_BMP_RANGES = "0~03;0~83;9~9l;a~a2;b~bl;c~cm;d~d2;e~r3;s~u2;v~vl;w~wm;x~ye;z~117;12~16e;17~176;18~184;19~196;1a~1b4;1c~1l5;1m~1m4;1n~1se;2j~2oe;3f~3ie;3j~3o3;3p~3p2;3q~4f3;4g~4g4;4h~4he;4i~4l7;4m~4pe;4r~4se;4t~4t3;4u~4ve;4w~4x7;4y~4z5;50~50e;52~54e;55~555;57~5be;5z~5ze;6v~6ve;jd~jee;jm~jze;k2~kfe;kl~kte;kv~lbe;lc~ofd;ok~ole;ou~oue;p0~p1e;p3~p3e;s6~s6e;w3~w9d;13e~13ee;13h~13ie;13j~13j7;13l~14td;14u~14uh;14v~14vd;14w~14wh;14x~14yd;14z~14zh;150~151d;152~152h;153~153d;15c~162h;167~16ch;16o~16t1;16u~16ve;16w~16w0;16x~16y7;16z~16z0;170~1704;171~1710;172~173e;174~17ed;17f~18q0;18r~19bd;19c~19l1;19m~19m7;19n~19o1;19p~19r0;19s~19sd;19t~1cl0;1cm~1csd;1ct~1ct1;1cu~1cue;1cv~1d0d;1d1~1d20;1d3~1d4d;1d5~1d5e;1d6~1d9d;1da~1db0;1dc~1dl5;1dm~1e50;1e7~1e80;1e9~1e9d;1ea~1f30;1f4~1fud;1fx~1id0;1ie~1iod;1ip~1ip0;1j4~1kah;1kb~1kjd;1kk~1klh;1km~1kpe;1kq~1kqh;1kt~1ktd;1ku~1lhh;1li~1lld;1lm~1lmh;1ln~1lvd;1lw~1lwh;1lx~1lzd;1m0~1m0h;1m1~1m5d;1m8~1mmh;1mo~1nch;1nd~1nfd;1ni~1nih;1nk~1nu0;1o0~1ou0;1ow~1ox1;1p4~1pbd;1pc~1qh0;1qi~1r5d;1r6~1r61;1r7~1s2d;1tm~1tmd;1to~1tod;1tt~1u0d;1u5~1u5d;1u9~1ufd;1uq~1urd;1vl~1vld;1x8~1x8d;1xd~1xgd;1xp~1xpd;1ya~1ybd;1yq~1yr7;1yz~1yz7;1z2~1z2d;1z5~1z6d;20s~20sd;20x~20yd;213~214d;217~219d;21d~21dd;228~229d;22d~22dd;22p~22qd;24c~24cd;24h~24ld;24n~24od;24t~24td;25e~25fd;25t~25t7;262~267d;269~269d;27w~27wd;27z~27zd;281~284d;28d~28dd;28l~28md;28y~28zd;29u~29ud;2bk~2bkd;2bx~2bxd;2cz~2d4e;2d5~2d57;2d6~2d6e;2dc~2dcd;2dg~2dgd;2f0~2f0d;2f2~2f4d;2fa~2fcd;2fe~2fhd;2fp~2fqd;2g2~2g3d;2go~2gue;2gx~2gxd;2ik~2ikd;2j0~2j1d;2jm~2jnd;2kg~2khd;2m3~2m4d;2m9~2mcd;2ml~2mld;2n6~2n7d;2o1~2o1d;2q2~2q2d;2qa~2qcd;2qe~2qed;2sx~2sxd;2t0~2t6d;2tb~2tb7;2tj~2tqd;2wh~2whd;2wk~2wsd;2x4~2xad;2zc~2zdd;305~305d;307~307d;309~309d;30a~30de;31t~326d;328~32cd;32e~32fd;32l~32vd;32x~33wd;346~346d;371~374d;376~37bd;37d~37ed;37h~37id;388~389d;38e~38gd;38x~390d;39e~39ed;39h~39id;39p~39pd;3a5~3a5d;3tp~3trd;3v4~3vde;3y8~3y8e;4g0~4g0m;4gr~4gse;4k2~4k4d;4ky~4kzd;4lu~4lvd;4mq~4mrd;4ok~4old;4on~4otd;4p2~4p2d;4p5~4pfd;4pn~4pn7;4pp~4ppd;4q8~4qhe;4qo~4qye;4qz~4r1d;4r2~4r23;4r3~4r3d;4ud~4ued;4vd~4vdd;4yo~4yqd;4yv~4ywd;4z6~4z6d;4zd~4zfd;4zk~4zke;4zo~4zpe;53y~54ve;55j~55kd;55n~55nd;57a~57ad;57c~57id;57k~57kd;57m~57md;57p~57wd;583~58cd;58f~58fd;59s~5amd;5c0~5c3d;5dg~5dgd;5di~5dmd;5do~5dod;5du~5dud;5ez~5f7d;5fk~5fld;5gi~5gld;5go~5gpd;5gr~5gtd;5ie~5ied;5ig~5ihd;5il~5ild;5in~5ipd;5kc~5kjd;5km~5knd;5ow~5oyd;5p0~5pcd;5pe~5pkd;5pp~5ppd;5pw~5pwd;5q0~5q1d;5vk~5xbd;69p~69pe;69r~69te;6a5~6a7e;6al~6ane;6b1~6b3e;6bh~6bie;6bk~6bum;6bv~6bx3;6bz~6bzh;6c0~6cne;6co~6com;6cp~6cp2;6cq~6cqa;6cr~6cri;6cs~6csf;6ct~6ctc;6cu~6cuk;6cv~6cv4;6cw~6d07;6d1~6dfe;6dg~6dg4;6dh~6e6e;6e7~6e7m;6e8~6ec3;6ee~6eeb;6ef~6efj;6eg~6eg8;6eh~6ehg;6ei~6en3;6eo~6eo5;6es~6ex5;6ey~6ez6;6f0~6f2e;6f4~6fd5;6fe~6ff6;6fg~6fie;6g0~6gw7;6hc~6i8d;6io~6ipe;6ir~6iue;6iw~6ixe;6j8~6j8e;6ja~6jce;6ji~6jne;6jp~6jpe;6jr~6jre;6jt~6jte;6jy~6jy7;6ka~6kbe;6kg~6kke;6kq~6kte;6kw~6lbe;6mh~6mje;6mo~6q9e;6qa~6qa6;6qb~6qb7;6qc~6yde;70b~710e;712~752e;75s~762e;76o~77re;77s~78b5;7ai~7mze;7n1~7wfe;83k~8kze;8l2~8lxe;8lz~8ove;8v9~8vee;8vj~8vld;8vt~8vze;8zj~8zjd;928~933d;934~95pe;96o~97de;97f~99ve;9a8~9g5e;9gw~9h7e;9hc~9hcm;9hd~9hge;9hk~9i8e;9ii~9ild;9io~9ioe;9iu~9ive;9j1~9j3e;9ll~9lmd;9ln~9loe;9ls~9lse;9ob~9obe;9ts~9ure;9wd~9wee;9xs~9y7e;9z0~9z2e;a0h~a0ve;a18~a1be;a5z~a62e;a8u~a8ve;a9r~a9re;fcw~fene;wi8~wjqe;wst~wsve;wvj~wvmd;wvn~wvne;wvo~wvxd;wvy~wvze;wwu~wwvd;wz4~wz5d;wzk~x0he;x3c~x3ce;x6q~x6qd;x6u~x6ud;x6z~x6zd;x7p~x7qd;x7s~x7ve;x7w~x7wd;x88~x897;x9w~x9ze;xc4~xc5d;xcw~xddd;xdr~xdrd;xeu~xf1d;xfr~xg1d;xhc~xhed;xir~xird;xiu~xixd;xj0~xj1d;xk5~xk5d;xm1~xm6d;xm9~xmad;xmd~xmed;xmr~xmrd;xn0~xn0d;xoc~xocd;xps~xpsd;xpu~xpwd;xpz~xq0d;xq6~xq7d;xq9~xq9d;xrg~xrhd;xrq~xrqd;xuy~xuze;xyd~xydd;xyg~xygd;xyl~xyld;1dlp~1dlph;1dlq~1dlqd;1dlr~1dm0h;1dm1~1dm16;1dm2~1dmeh;1dmg~1dmkh;1dmm~1dmmh;1dmo~1dmph;1dmr~1dmsh;1dmu~1dn3h;1dn4~1dqa0;1dqr~1e0t0;1e0u~1e1be;1e1c~1e330;1e36~1e4n0;1e4v~1e4ve;1e5s~1e640;1e65~1e67e;1e68~1e6nd;1e6o~1e6xe;1e74~1e7jd;1e7k~1e8fe;1e8g~1e8g4;1e8h~1e8he;1e8i~1e8i4;1e8k~1e8ke;1e8l~1e8l4;1e8m~1e8ue;1e8v~1e8v7;1e8w~1e8xe;1e8y~1e8z6;1e90~1e92e;1e94~1e94e;1e95~1e967;1e97~1e97e;1e9c~1e9g0;1e9i~1ed80;1edb~1edb3;1edd~1edee;1edf~1edh7;1edi~1edme;1edn~1edn6;1edo~1edo4;1edp~1edp6;1edq~1edr4;1eds~1ee15;1ee2~1ee24;1ee3~1ee8e;1eez~1ef4e;1efv~1eg5e;1ejk~1ejl7;1ejm~1ejoe;1ejp~1ejq7;1ejs~1ejye;1ek9~1ekde";
  const BIDI_SMP_RANGES = "1g5c~1g5hh;1g5k~1g5kh;1g5m~1g6th;1g6v~1g6wh;1g70~1g70h;1g73~1g7ph;1g7r~1g9qh;1g9z~1ga7h;1gbk~1gc2h;1gc4~1gc5h;1gcb~1gd7h;1gdc~1ge1h;1ge7~1ge7h;1gg0~1ghjh;1gho~1gi7h;1gia~1gjkh;1gk0~1gk3h;1gk5~1gk7h;1gk9~1gl1h;1glc~1glkh;1gls~1gm0h;1gm8~1gnzh;1gow~1gpwh;1gq3~1gqeh;1gqo~1gs5h;1gsg~1gt1h;1gt4~1gtuh;1gu0~1guph;1gux~1gv0h;1gvd~1gvjh;1gxs~1gzsh;1h1c~1h2qh;1h34~1h4ih;1h4q~1h4vh;1h4w~1h5v0;1h68~1h6h1;1heo~1hfi1;1hfk~1hgph;1hgt~1hgth;1hgw~1hgxh;1hj4~1hk7h;1hkg~1hl10;1hld~1hll0;1hm8~1hmph;1hmu~1hmxh;1ho0~1horh;1hpc~1hpyh;2oe8~2ojoh;2ojr~2ojzh;2olc~2on7h;2onf~2onfh;2onk~2onth;2ony~2onzh;2p9t~2pbo0;2pdt~2pfh0;2pkw~2pkz0;2pl1~2plr0;2plt~2plu0;2plw~2plw0;2plz~2plz0;2pm1~2pma0;2pmc~2pmf0;2pmh~2pmh0;2pmj~2pmj0;2pmq~2pmq0;2pmv~2pmv0;2pmx~2pmx0;2pmz~2pmz0;2pn1~2pn30;2pn5~2pn60;2pn8~2pn80;2pnb~2pnb0;2pnd~2pnd0;2pnf~2pnf0;2pnh~2pnh0;2pnj~2pnj0;2pnl~2pnm0;2pno~2pno0;2pnr~2pnu0;2pnw~2po20;2po4~2po70;2po9~2poc0;2poe~2poe0;2pog~2pop0;2por~2pp70;2ppd~2ppf0;2pph~2ppl0;2ppn~2pq30";
  const BIDI_RANGES = (BIDI_BMP_RANGES + ";" + BIDI_SMP_RANGES).split(";").map((r) => {
    const m = r.match(/^([0-9a-z]+)~([0-9a-z]+)([0-9a-z])$/);
    return [parseInt(m[1], 36), parseInt(m[2], 36), parseInt(m[3], 36)];
  });
  function bidiTypeOf(ch) {
    const code = ch.codePointAt(0);
    let lo = 0, hi = BIDI_RANGES.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1, r = BIDI_RANGES[mid];
      if (code < r[0]) hi = mid - 1;
      else if (code > r[1]) lo = mid + 1;
      else return BIDI_CLASSES[r[2]];
    }
    return "L";
  }
  // Directional formatting characters: ALM, LRM, RLM, LRE, RLE, PDF, RLO, LRO, LRI, RLI, FSI, PDI
  const RLM_MARK = "\u200F";
  const BIDI_CONTROLS_RE = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;   // global: for replace()
  const BIDI_CONTROLS_TEST = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/;    // plain: for test() — a /g/ regex keeps lastIndex
  const stripBidiControls = (text) => text.replace(BIDI_CONTROLS_RE, "");
  // Unicode paired brackets (BidiBrackets.txt) — used by the bracket-pair rule; < > and « » are mirrored but not paired
  const BRACKET_OPEN = { "(": ")", "[": "]", "{": "}", "\u201C": "\u201D", "\u2018": "\u2019", "\u00AB": "\u00BB", "\u2039": "\u203A" }; // ( [ { “ ‘ « ‹
  const BRACKET_CLOSE = { ")": "(", "]": "[", "}": "{", "\u201D": "\u201C", "\u2019": "\u2018", "\u00BB": "\u00AB", "\u203A": "\u2039" }; // ) ] } ” ’ » ›
  const BIDI_MIRROR = { "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{", "<": ">", ">": "<", "\u00AB": "\u00BB", "\u00BB": "\u00AB", "\u2039": "\u203A", "\u203A": "\u2039" };
  const BIDI_BRACKETS_RE = /[()[\]{}<>\u00AB\u00BB\u2039\u203A]/;

  function bidiFirstStrong(chars, from) {
    for (let i = from; i < chars.length; i++) {
      if (BIDI_CONTROLS_TEST.test(chars[i])) continue;
      const t = bidiTypeOf(chars[i]);
      if (t === "R" || t === "AL" || t === "L") return t === "L" ? "L" : "R";
    }
    return "L";
  }

  // Embedding level of every code point (odd = right-to-left).
  // base: "ltr", "rtl" or "auto" (direction of the first strong character).
  // opts.brackets: Unicode 6.3 bracket-pair rule — browsers apply it, libass and VSFilter do not.
  function bidiAnalyze(text, base = "auto", { brackets = false } = {}) {
    const chars = Array.from(text);
    const n = chars.length;
    const types = new Array(n), levels = new Array(n);
    let baseLtr = base !== "rtl";
    if (base === "auto") baseLtr = bidiFirstStrong(chars, 0) === "L";
    const baseLevel = baseLtr ? 0 : 1;
    // X1-X10: explicit embeddings, overrides and isolates
    const stack = [baseLevel], overrides = [0];
    for (let i = 0; i < n; i++) {
      let t = bidiTypeOf(chars[i]);
      let level = stack[stack.length - 1];
      const ov = overrides[overrides.length - 1];
      if (t === "LRE" || t === "LRO" || t === "RLE" || t === "RLO" || t === "LRI" || t === "RLI" || t === "FSI") {
        if (stack.length < 63) {
          const rtl = t === "RLE" || t === "RLO" || t === "RLI" || (t === "FSI" && bidiFirstStrong(chars, i + 1) === "R");
          stack.push(rtl ? (level + 1) | 1 : (level + 2) & ~1);
          overrides.push(t === "LRO" ? 1 : t === "RLO" ? -1 : 0);
        }
        types[i] = "BN";
      } else if (t === "PDF" || t === "PDI") {
        if (stack.length > 1) { stack.pop(); overrides.pop(); }
        types[i] = "BN";
      } else {
        if (t === "B" || t === "S") t = "ON";
        // The embedding level; I1/I2 below give letters the parity they need. Under an override everything is that type.
        types[i] = ov ? (ov < 0 ? "R" : "L") : t;
      }
      levels[i] = level;
    }
    const isNeutralType = (t) => t === "ON" || t === "WS";
    const isR = (t) => t === "R" || t === "EN" || t === "AN", isL = (t) => t === "L" || t === "LRE" || t === "LRI";
    const prevNonBn = (i) => { for (let k = i - 1; k >= 0; k--) if (types[k] !== "BN") return types[k]; return baseLtr ? "L" : "R"; };
    const nextNonBn = (i) => { for (let k = i + 1; k < n; k++) if (types[k] !== "BN") return types[k]; return baseLtr ? "L" : "R"; };
    // W1: combining marks take the type of the previous character
    let strong = baseLtr ? "L" : "R";
    for (let i = 0; i < n; i++) { const t = types[i]; if (t === "BN") continue; if (t === "NSM") types[i] = strong; else strong = types[i]; }
    // W2: European numbers after Arabic letters become Arabic numbers; W3: Arabic letters count as R
    strong = baseLtr ? "L" : "R";
    for (let i = 0; i < n; i++) { const t = types[i]; if (t === "BN") continue; if (t === "EN" && strong === "AL") types[i] = "AN"; if (t === "L" || t === "R" || t === "AL") strong = t; }
    for (let i = 0; i < n; i++) if (types[i] === "AL") types[i] = "R";
    // W4: a single separator between two numbers of the same type; W5: terminators next to numbers
    for (let i = 0; i < n; i++) {
      const t = types[i];
      if (t === "ES" && prevNonBn(i) === "EN" && nextNonBn(i) === "EN") types[i] = "EN";
      else if (t === "CS") { const a = prevNonBn(i), b = nextNonBn(i); if ((a === "EN" && b === "EN") || (a === "AN" && b === "AN")) types[i] = a; }
    }
    for (let i = 0; i < n; i++) {
      if (types[i] !== "ET") continue;
      let j = i; while (j < n && (types[j] === "ET" || types[j] === "BN")) j++;
      if (prevNonBn(i) === "EN" || nextNonBn(j - 1) === "EN") for (let k = i; k < j; k++) if (types[k] === "ET") types[k] = "EN";
      i = j;
    }
    for (let i = 0; i < n; i++) if (types[i] === "ET" || types[i] === "ES" || types[i] === "CS") types[i] = "ON";
    // W7: European numbers after strong LTR text count as LTR
    strong = baseLtr ? "L" : "R";
    for (let i = 0; i < n; i++) { const t = types[i]; if (t === "BN") continue; if (t === "EN" && strong === "L") types[i] = "L"; if (t === "L" || t === "R") strong = t; }
    const wordTypes = types.slice();
    const wasNsm = types.map((t) => t === "NSM");
    const wasSpace = types.map((t) => t === "WS");
    // N0 (brackets option): bracket pairs take the embedding direction when the enclosed text has a strong type
    // matching it; if every enclosed strong type is opposite to it, the first strong type before the pair decides;
    // a pair without strong types inside is left for N1/N2
    if (brackets) {
      const isStrongType = (t) => t === "L" || t === "R" || t === "EN" || t === "AN";
      const pending = [];
      for (let k = 0; k < n; k++) {
        if (types[k] !== "ON") continue;
        const ch = chars[k];
        if (BRACKET_OPEN[ch]) { pending.push({ k, ch, level: levels[k] }); continue; }
        if (!BRACKET_CLOSE[ch]) continue;
        let p = -1;
        for (let s2 = pending.length - 1; s2 >= 0; s2--) if (pending[s2].level === levels[k] && pending[s2].ch === BRACKET_CLOSE[ch]) { p = s2; break; }
        if (p < 0) continue;
        const open = pending[p];
        pending.length = p;
        const e = (levels[k] & 1) ? "R" : "L", o = e === "R" ? "L" : "R";
        let any = false, matches = false;
        for (let q = open.k + 1; q < k; q++) {
          if (types[q] === "BN" || !isStrongType(types[q])) continue;
          any = true;
          if (types[q] === e || (e === "R" && (types[q] === "EN" || types[q] === "AN"))) matches = true;
        }
        if (!any) continue;
        let dir = e;
        if (!matches) {
          let prev = baseLtr ? "L" : "R";
          for (let q = open.k - 1; q >= 0; q--) if (isStrongType(types[q])) { prev = types[q] === "L" ? "L" : "R"; break; }
          dir = prev === o ? o : e;
        }
        types[open.k] = types[k] = dir;
        for (let q = open.k + 1; q < k && wasNsm[q]; q++) types[q] = dir;
        for (let q = k + 1; q < n && wasNsm[q]; q++) types[q] = dir;
      }
    }
    // N1/N2: neutrals take the direction of both sides when it agrees, otherwise the paragraph direction
    for (let i = 0; i < n;) {
      if (types[i] === "BN" || !isNeutralType(types[i])) { i++; continue; }
      let j = i;
      while (j < n && (types[j] === "BN" || isNeutralType(types[j]))) j++;
      const b = i === 0 ? (baseLtr ? "L" : "R") : prevNonBn(i), a = j >= n ? (baseLtr ? "L" : "R") : nextNonBn(j - 1);
      let dir = (isR(b) && isR(a)) ? 1 : (isL(b) && isL(a)) ? -1 : (baseLtr ? -1 : 1);
      for (let k = i; k < j; k++) if (types[k] !== "BN") types[k] = dir === 1 ? "R" : "L";
      i = j;
    }
    // I1/I2: implicit levels
    for (let i = 0; i < n; i++) {
      if (types[i] === "BN") continue;
      if (levels[i] % 2 === 0) { if (types[i] === "R") levels[i] += 1; else if (types[i] === "EN" || types[i] === "AN") levels[i] += 2; }
      else if (types[i] === "L" || types[i] === "EN" || types[i] === "AN") levels[i] += 1;
    }
    // X9: formatting characters carry no level of their own — they stay with the text they follow
    let carry = baseLevel;
    for (let i = 0; i < n; i++) { if (types[i] === "BN") levels[i] = carry; else carry = levels[i]; }
    // L1: trailing spaces return to the paragraph level
    for (let k = n - 1; k >= 0; k--) { if (types[k] === "BN") continue; if (!wasSpace[k]) break; levels[k] = baseLevel; }
    return { chars, types: wordTypes, levels, base: baseLevel };
  }

  // Logical indices in visual left-to-right order (L2)
  function bidiVisualOrder(levels) {
    const order = levels.map((_, i) => i);
    let max = 0;
    for (const l of levels) if (l > max) max = l;
    for (let lvl = max; lvl >= 1; lvl--) {
      for (let i = 0; i < order.length;) {
        if (levels[order[i]] < lvl) { i++; continue; }
        let j = i + 1;
        while (j < order.length && levels[order[j]] >= lvl) j++;
        for (let a = i, b = j - 1; a < b; a++, b--) { const t = order[a]; order[a] = order[b]; order[b] = t; }
        i = j;
      }
    }
    return order;
  }

  // Visual left-to-right runs of a line: [{ text, rtl }], formatting characters dropped
  function bidiVisualRuns(text, base = "auto", opts) {
    const a = bidiAnalyze(text, base, opts);
    const runs = [];
    for (const i of bidiVisualOrder(a.levels)) {
      if (BIDI_CONTROLS_TEST.test(a.chars[i])) continue;
      const last = runs[runs.length - 1];
      if (last && last.end + 1 === i && last.rtl === !!(a.levels[i] & 1)) { last.text += a.chars[i]; last.end = i; }
      else runs.push({ text: a.chars[i], rtl: !!(a.levels[i] & 1), end: i });
    }
    return runs.map(({ text, rtl }) => ({ text, rtl }));
  }

  // Directional controls outside the strong text are recomputed, so they are removed first (interior ones stay)
  function bidiStripEdgeMarks(text) {
    const chars = Array.from(text);
    let first = -1, last = -1;
    chars.forEach((c, i) => { if (BIDI_CONTROLS_TEST.test(c)) return; const t = bidiTypeOf(c); if (t !== "L" && t !== "R" && t !== "AL" && t !== "EN" && t !== "AN") return; if (first < 0) first = i; last = i; });
    if (first < 0) return chars.filter((c) => !BIDI_CONTROLS_TEST.test(c)).join("");
    return chars.filter((c, i) => (i >= first && i <= last) || !BIDI_CONTROLS_TEST.test(c)).join("");
  }

  // Decides where an RLM helps a left-to-right-base player and returns the line to use.
  // { text, result, changed, lead, trail, blocked } — blocked: "latin" | "punctuation" | "brackets" | "unresolved"
  function planRtlMarks(text) {
    const clean = bidiStripEdgeMarks(text);
    const plan = { text: clean, result: clean, changed: clean !== text, lead: false, trail: false, blocked: null, wanted: null };
    if (!clean) return plan;
    const a = bidiAnalyze(clean, "ltr");
    const t = a.types, n = a.chars.length;
    const isNeutral = (i) => t[i] === "ON" || t[i] === "WS" || t[i] === "BN";
    if (!t.includes("R")) { plan.blocked = "latin"; return plan; }   // no Arabic/Hebrew letter to anchor a mark to
    let leadEnd = 0;
    while (leadEnd < n && isNeutral(leadEnd)) leadEnd++;
    let trailStart = n;
    while (trailStart > leadEnd && isNeutral(trailStart - 1)) trailStart--;
    if (leadEnd >= n) { plan.blocked = "punctuation"; return plan; }
    // First / last letter from the raw classes, skipping numbers (digits read with the word next to them).
    // The resolved classes would not do: an LTR paragraph re-types a leading number as L (W7).
    let first = null, last = null;
    for (let i = 0; i < n && !first; i++) { const c = a.chars[i]; if (BIDI_CONTROLS_TEST.test(c)) continue; const ty = bidiTypeOf(c); if (ty === "L" || ty === "R" || ty === "AL") first = ty === "L" ? "L" : "R"; }
    for (let i = n - 1; i >= 0 && !last; i--) { const c = a.chars[i]; if (BIDI_CONTROLS_TEST.test(c)) continue; const ty = bidiTypeOf(c); if (ty === "L" || ty === "R" || ty === "AL") last = ty === "L" ? "L" : "R"; }
    plan.lead = leadEnd > 0 && first === "R";
    plan.trail = trailStart < n && last === "R";
    const wanted = { lead: plan.lead, trail: plan.trail };
    const leadBracket = BIDI_BRACKETS_RE.test(clean.slice(0, leadEnd)), trailBracket = BIDI_BRACKETS_RE.test(clean.slice(trailStart));
    if (leadBracket || trailBracket) {
      plan.wanted = wanted;
      // A bracket at an edge stays out of the right-to-left run: pulling it in reorders the pair, which mirroring
      // players draw correctly and VSFilter-style players draw reversed. And a line is wrapped on both edges or
      // none — half-wrapped, both ends pile up on one side.
      if ((leadBracket && plan.trail) || (trailBracket && plan.lead)) plan.lead = plan.trail = false;
      else { if (leadBracket) plan.lead = false; if (trailBracket) plan.trail = false; }
      if (plan.lead !== wanted.lead || plan.trail !== wanted.trail) plan.blocked = "brackets";
      else plan.wanted = null;
      if (!plan.lead && !plan.trail) return plan;
    }
    if (!plan.lead && !plan.trail) return plan;
    const result = (plan.lead ? RLM_MARK : "") + clean + (plan.trail ? RLM_MARK : "");
    // Prove it on the left-to-right layout: the edge punctuation must land on the far side, in order
    const off = plan.lead ? 1 : 0;
    const order = bidiVisualOrder(bidiAnalyze(result, "ltr").levels);
    const idxLead = [], idxTrail = [];
    if (plan.lead) idxLead.push(0);
    for (let k = 0; k < leadEnd; k++) idxLead.push(off + k);
    for (let k = n - 1; k >= trailStart; k--) idxTrail.push(off + k);
    if (plan.trail) idxTrail.unshift(off + n);   // leftmost: the mark, then the run reversed
    // ...as contiguous blocks (a line that starts with Latin text or digits has that part on the far left)
    const pos = [];
    order.forEach((idx, k) => { pos[idx] = k; });
    let ok = idxLead.every((idx, k) => pos[idx] === pos[idxLead[0]] - k);
    if (ok) ok = idxTrail.every((idx, k) => pos[idx] === pos[idxTrail[0]] + k);
    if (!ok) { plan.lead = plan.trail = false; plan.blocked = "unresolved"; return plan; }
    plan.result = result;
    plan.changed = result !== text;
    return plan;
  }
  // </bidi-core>

  const hasArabic = (text) => /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(text);
  function isStandaloneEnglish(text) {
    const t = stripBidiControls(String(text || "")).trim();
    return !!t && !hasArabic(t) && /[A-Za-z0-9]/.test(t);
  }

  // planRtlMarks per line is pure and lines repeat (exports, preview, lint): remember recent results
  const planCache = new Map();
  function cachedPlan(text) {
    let plan = planCache.get(text);
    if (!plan) {
      plan = planRtlMarks(text);
      if (planCache.size > 6000) planCache.clear();
      planCache.set(text, plan);
    }
    return plan;
  }

  // Export and preview add the recommended marks on the fly (style "rtl" on), so the file always carries what
  // a left-to-right-base player needs even if "Fix Arabic RTL" was never run. Idempotent.
  function applyRtlMarkerForExport(lineText, rtlEnabled) {
    if (!lineText) return lineText || "";
    return rtlEnabled ? cachedPlan(lineText).result : lineText;
  }

  // Bulk "Fix Arabic RTL": direction marks where needed, stray marks removed, double spaces tidied
  function fixAllCuesArabicRtl() {
    pushCueHistory("Fix Arabic RTL");
    let marks = 0, removed = 0, spaces = 0, brackets = 0, touched = 0;
    state.cues.forEach((cue) => (cue.lines || []).forEach((ln) => {
      if (typeof ln.text !== "string" || !ln.text) return;
      const plan = planRtlMarks(ln.text);
      const text = tidyLineSpaces(plan.result);
      if (text === ln.text) return;
      touched++;
      if (plan.lead || plan.trail) marks++;
      else if (text !== plan.text) spaces++;
      else removed++;
      ln.text = text;
    }));
    state.cues.forEach((c) => (c.lines || []).forEach((ln) => { if (cachedPlan(ln.text).blocked === "brackets") brackets++; }));
    planCache.clear();
    if (!touched) popLastHistory();
    refreshCues();
    if (!touched) return showToast("Nothing to fix — every line already has the direction marks it needs", "ok");
    const parts = [];
    if (marks) parts.push(`${marks} line${marks > 1 ? "s" : ""} marked`);
    if (removed) parts.push(`${removed} stray mark${removed > 1 ? "s" : ""} removed`);
    if (spaces) parts.push(`${spaces} tidied`);
    showToast(`Direction fix: ${parts.join(", ")}`, "ok", 4200, { title: "Fix Arabic RTL", action: { label: "Undo", run: undo } });
    if (brackets) setTimeout(() => showToast(`${brackets} line${brackets > 1 ? "s" : ""} with brackets at an edge were left as they are — the Lint shows them`, "info", 5000), 900);
  }

  function tidyLineSpaces(text) {
    return text.replace(/[^\S\r\n]{2,}/g, " ").replace(/^\s+/, "").replace(/[\s\u200E\u200F]+$/, (m) => (m.includes("\u200F") ? "\u200F" : ""));
  }

  // Removes every directional formatting character (RLM, LRM, embeddings…) from all cues
  function removeAllDirectionMarks({ silent = false } = {}) {
    pushCueHistory("Remove direction marks");
    let n = 0;
    state.cues.forEach((c) => (c.lines || []).forEach((ln) => {
      if (!BIDI_CONTROLS_TEST.test(ln.text || "")) return;
      ln.text = stripBidiControls(ln.text);
      n++;
    }));
    planCache.clear();
    if (!n) { popLastHistory(); if (!silent) showToast("No direction marks in this project", "info"); return 0; }
    refreshCues();
    showToast(`Removed direction marks from ${n} line${n > 1 ? "s" : ""}`, "ok", 3500, { title: "Marks removed", action: { label: "Undo", run: undo } });
    return n;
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

  function generateSRT(cues, { rtl = false } = {}) {
    return cues
      .map((cue, idx) => {
        const text = (cue.lines || []).map((l) => applyRtlMarkerForExport(l.text || "", rtl)).join("\n");
        return `${idx + 1}\r\n${msToSrtTime(cue.startMs, ",")} --> ${msToSrtTime(cue.endMs, ",")}\r\n${text}`;
      })
      .join("\r\n\r\n");
  }

  function generateVTT(cues, { rtl = false } = {}) {
    const body = cues
      .map((cue) => `${msToSrtTime(cue.startMs, ".")} --> ${msToSrtTime(cue.endMs, ".")}\n${(cue.lines || []).map((l) => applyRtlMarkerForExport(l.text || "", rtl)).join("\n")}`)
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
    const scene = currentScene();
    // Behind the text: a box, a thick outline, else the measured backdrop (video frame or scene still)
    const bgHex = s.borderStyle === 3 ? s.backColor : (s.outlineEnabled && s.outlineWidth >= 2 ? s.outlineColor : (state.usingLocalVideo && state.backdropAvgHex) || scene.avgBgHex);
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
    customScene: null,
    backdropAvgHex: null,
    videoBaseName: "arabic_subtitles",
    usingLocalVideo: false,
    videoTrackOk: true,
    videoFailReason: "",
    videoInfo: null,
    videoNoticeDismissed: false,
    backdropImage: null,
    aspectOverride: "auto",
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
    cmpBaseId: null,
    cmpBaseSnapshot: null,
    cmpFocusKey: null,
    cmpFocusFi: 0,
    cmpView: null,
    fontFilter: "all",
    fontSearch: "",
    fontApiChecked: false,
    lintFilter: "all",
    lintIssues: [],
    exportFormat: "ass",
    rendererMode: "approx",
    jassubInstance: null,
    libassInitializing: false,
    libassAutoFailed: false,
    tabSplit: loadJson(LS.prefs, "split", DEFAULT_SPLIT),
    tabSidebars: loadJson(LS.prefs, "sidebars", DEFAULT_SIDEBARS),
    tabCollapsed: loadJson(LS.prefs, "collapsed", DEFAULT_COLLAPSED)
  };

  let rafId = null;
  let lastTickTs = 0;
  let renderDebounceTimer = null, libassDebounceTimer = null;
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

  // Toast notification: type-coloured icon disc, optional title, optional action (e.g. Undo), a progress bar that
  // Success toast for a change that went through the history, so the toast offers Undo
  const UNDO_ACTION = { label: "Undo", run: undo };
  const undoable = (title, msg, ms = 5000) => showToast(msg, "ok", ms, { title, action: UNDO_ACTION });
  // Applies a text function to every line as one undoable step (used by the command palette cleanups)
  function replaceAllText(fn, label) {
    pushCueHistory(label);
    let n = 0;
    state.cues.forEach((c) => (c.lines || []).forEach((l) => { const t = fn(l.text || ""); if (t !== l.text) { l.text = t; n++; } }));
    planCache.clear();
    if (!n) popLastHistory();
    refreshCues();
    if (n) undoable(label, `${n} line${n > 1 ? "s" : ""} updated`); else showToast("Nothing to change", "info");
    return n;
  }
  // pauses while the toast is hovered or focused. showToast(msg, "ok"|"info"|"warn"|"err", ms, { title, action: { label, run } })
  function showToast(msg, type = "info", ms = 2600, { title = "", action = null } = {}) {
    const stack = $("toastStack");
    if (!stack || !msg) return;
    const el = document.createElement("div");
    el.className = `toast ${type}${title ? " has-title" : ""}`;
    el.setAttribute("role", type === "err" || type === "warn" ? "alert" : "status");
    const ic = type === "ok" ? "check" : type === "warn" || type === "err" ? "alert" : "info";
    el.innerHTML = `
      <span class="toast-icon">${icon(ic)}</span>
      <div class="toast-body">${title ? `<strong class="toast-title">${escapeHtml(title)}</strong>` : ""}<span class="toast-msg">${escapeHtml(msg)}</span></div>
      ${action ? `<button type="button" class="btn btn-xs btn-secondary toast-action">${escapeHtml(action.label)}</button>` : ""}
      <button type="button" class="toast-close" aria-label="Dismiss notification">${icon("x")}</button>
      <span class="toast-bar" style="animation-duration:${Math.max(600, ms)}ms" aria-hidden="true"></span>`;
    stack.appendChild(el);
    while (stack.children.length > 4) stack.firstChild.remove();
    const dismiss = () => { if (!el.isConnected) return; clearTimeout(timer); el.classList.add("out"); setTimeout(() => el.remove(), 260); };
    let remaining = ms, started = performance.now(), timer = setTimeout(dismiss, ms);
    const pause = () => { clearTimeout(timer); remaining -= performance.now() - started; };
    const resume = () => { started = performance.now(); timer = setTimeout(dismiss, Math.max(500, remaining)); };
    el.addEventListener("mouseenter", pause);
    el.addEventListener("mouseleave", resume);
    el.addEventListener("focusin", pause);
    el.addEventListener("focusout", resume);
    el.querySelector(".toast-close").addEventListener("click", dismiss);
    el.querySelector(".toast-action")?.addEventListener("click", () => { dismiss(); action.run(); });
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
      labSlots: state.labSlots, sceneId: state.sceneId, customScene: state.customScene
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
    if (data.customScene && typeof data.customScene.src === "string" && data.customScene.src.startsWith("data:image/")) state.customScene = data.customScene;
    if (data.sceneId && allScenes().some((s) => s.id === data.sceneId)) state.sceneId = data.sceneId;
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
  const cloneLines = (lines) => (lines || []).map((l) => ({ text: l.text, role: l.role }));
  // Every text edit gets a small history entry of its own: the cue's lines and the caret as they were before the
  // change. So Ctrl+Z / Ctrl+Y step through typing, pastes and the editor buttons (RLM, punctuation, split…) while
  // the textarea is still focused. Consecutive typing merges into one entry, like a textarea's native undo.
  const TEXT_EDIT_LABELS = { insertFromPaste: "Paste", insertFromPasteAsQuotation: "Paste", insertFromDrop: "Drop text", deleteByDrag: "Drag text", composition: "IME input", programmatic: "Insert text" };
  function selectionOf(ta) {
    const n = ta.value.length;
    return [Math.min(n, ta.selectionStart ?? n), Math.min(n, ta.selectionEnd ?? n)];
  }
  function recordTextEdit(inputType = "programmatic", label) {
    const ta = $("editCueText"), cue = getSelectedCue();
    if (!cue) return;
    const last = state.undoStack[state.undoStack.length - 1];
    const typing = /^(insert|delete)(Text|LineBreak|Content(Backward|Forward)|Word(Backward|Forward))$/.test(inputType);
    const now = performance.now();
    if (typing && state.textSession && last && last.kind === "text" && last.typing && last.cueId === cue.id && now - (last.at || 0) < 1500) { last.at = now; return; }
    state.textEditPending = true;   // cleared by the input event of that change
    state.undoStack.push({ kind: "text", cueId: cue.id, typing, lines: cloneLines(cue.lines), sel: selectionOf(ta), label: label || TEXT_EDIT_LABELS[inputType] || "Edit text", at: now });
    state.textSession = true;
    trimHistory();
  }
  const armTextEdit = recordTextEdit;
  function applyTextEntry(entry, sel) {
    const cue = state.cues.find((c) => c.id === entry.cueId);
    if (!cue) return false;
    cue.lines = cloneLines(entry.lines);
    state.textSession = false;
    if (state.selectedCueId === cue.id || state.selectedCueId == null) {
      const ta = $("editCueText");
      ta.value = cue.lines.map((l) => l.text || "").join("\n");
      if (sel) ta.setSelectionRange(Math.min(sel[0], ta.value.length), Math.min(sel[1], ta.value.length));
      onCueTextChanged();
    } else {
      scheduleSave(); schedulePreviewRender();
      clearTimeout(renderTimeline._t); renderTimeline._t = setTimeout(renderTimeline, 160);
    }
    return true;
  }
  function updateUndoRedoButtons() {
    const u = $("btnUndo"), r = $("btnRedo");
    if (!u) return;
    u.disabled = state.undoStack.length === 0;
    r.disabled = state.redoStack.length === 0;
    const what = (e) => (e ? `: ${e.kind === "style" ? "style change" : e.label}` : "");
    u.title = `Undo${what(state.undoStack[state.undoStack.length - 1])}${shortcutHint("undo")}`;
    r.title = `Redo${what(state.redoStack[state.redoStack.length - 1])}${shortcutHint("redo")}`;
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
    const ta = $("editCueText");
    for (let tries = 0; tries < 8; tries++) {
      const entry = state.undoStack.pop();
      if (!entry) break;
      if (entry.kind === "style") {
        state.redoStack.push({ kind: "style", tab: entry.tab, slot: entry.slot, style: cloneStyle(entry.tab === "lab" ? state.labSlots[entry.slot].style : state.activeStyle) });
        applyStyleEntry(entry);
        showToast("Undo · style change", "info", 1400);
        break;
      }
      if (entry.kind === "text") {
        const cue = state.cues.find((c) => c.id === entry.cueId);
        if (!cue) continue;
        const before = cloneLines(cue.lines);
        const focused = document.activeElement === ta;
        const cur = selectionOf(ta);
        if (!applyTextEntry(entry, entry.sel)) continue;
        const back = focused ? cur : (entry.afterSel || entry.sel);
        state.redoStack.push({ kind: "text", cueId: entry.cueId, lines: before, sel: back, afterSel: back, label: entry.label });
        if (!focused) showToast(`Undo · ${entry.label}`, "info", 1400);
        break;
      }
      state.redoStack.push({ kind: "cues", cues: snapshotCues(), selectedId: state.selectedCueId, label: entry.label });
      applyCueEntry(entry);
      showToast(`Undo · ${entry.label}`, "info", 1400);
      break;
    }
    updateUndoRedoButtons();
  }
  function redo() {
    const ta = $("editCueText");
    for (let tries = 0; tries < 8; tries++) {
      const entry = state.redoStack.pop();
      if (!entry) break;
      if (entry.kind === "style") {
        state.undoStack.push({ kind: "style", tab: entry.tab, slot: entry.slot, style: cloneStyle(entry.tab === "lab" ? state.labSlots[entry.slot].style : state.activeStyle) });
        applyStyleEntry(entry);
        showToast("Redo · style change", "info", 1400);
        break;
      }
      if (entry.kind === "text") {
        const cue = state.cues.find((c) => c.id === entry.cueId);
        if (!cue) continue;
        const before = cloneLines(cue.lines);
        const focused = document.activeElement === ta;
        const cur = selectionOf(ta);
        if (!applyTextEntry(entry, entry.sel)) continue;
        state.undoStack.push({ kind: "text", cueId: entry.cueId, lines: before, sel: focused ? cur : (entry.afterSel || entry.sel), afterSel: entry.sel, label: entry.label, at: performance.now() });
        if (state.undoStack.length > MAX_HISTORY) state.undoStack.shift();
        if (!focused) showToast(`Redo · ${entry.label}`, "info", 1400);
        break;
      }
      state.undoStack.push({ kind: "cues", cues: snapshotCues(), selectedId: state.selectedCueId, label: entry.label });
      applyCueEntry(entry);
      showToast(`Redo · ${entry.label}`, "info", 1400);
      break;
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
    syncStyleControlsFromState(); renderLab(); renderCompareTab(); updateEmbedFontStatus(); refreshBackdrop();
    schedulePreviewRender(); scheduleSave();
  }

  // ------------------------------------------------------------------------
  // 11. Video Rect, libass-WASM, CSS Renderer & A/B Split Curtain
  // ------------------------------------------------------------------------
  // The frame the subtitles are letterboxed into: a forced ratio, the video's own size (decoder, header, or
  // element), or the 16:9 scene.
  function videoFrameSize() {
    if (state.aspectOverride && state.aspectOverride !== "auto") {
      const [w, h] = state.aspectOverride.split(":").map(Number);
      if (w > 0 && h > 0) return { w, h };
    }
    if (state.usingLocalVideo) {
      const v = $("videoPlayer");
      const sn = state.videoInfo?.video;
      if (state.videoTrackOk && v.videoWidth && v.videoHeight) return { w: v.videoWidth, h: v.videoHeight };
      if (sn?.width && sn?.height) return { w: sn.width, h: sn.height }; // header-sniffed: the decoder never produced a size
      if (v.videoWidth && v.videoHeight) return { w: v.videoWidth, h: v.videoHeight };
    }
    return { w: SCENE_W, h: SCENE_H };
  }
  // JASSUB 1.7 expects explicit CSS-pixel dimensions and (isPaused, currentTime).
  // These adapters also make future renderer upgrades safe.
  function resizeJassub() {
    const instance = state.jassubInstance;
    const canvas = $("libassCanvas");
    if (!instance || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    // Render at the source frame resolution; CSS downscales the canvas to the pane.
    // Rendering at CSS-pixel size would incorrectly shrink ASS PlayRes typography.
    const size = videoFrameSize();
    let renderWidth = size.w, renderHeight = size.h;
    if (state.aspectOverride && state.aspectOverride !== "auto") {
      renderWidth = 1280;
      renderHeight = Math.round(1280 / (size.w / size.h));
    }
    if (renderWidth > 3840) { renderHeight = Math.round(renderHeight * 3840 / renderWidth); renderWidth = 3840; }
    instance.resize(renderWidth, renderHeight, 0, 0);
  }
  function setJassubTime() {
    if (state.jassubInstance) state.jassubInstance.setCurrentTime(!state.playing, state.currentTimeMs / 1000);
  }
  function styleHasLibassFont(style) {
    const family = String(style?.fontName || "").trim().toLowerCase();
    return family === "noto sans arabic" || state.localPreviewFonts.some((font) => font.bytes && font.name.trim().toLowerCase() === family);
  }
  function destroyJassub() {
    if (!state.jassubInstance) return;
    try { state.jassubInstance.destroy?.(); } catch (_) {}
    state.jassubInstance = null;
  }
  function syncPreviewRenderer() {
    const supported = styleHasLibassFont(state.activeStyle);
    if (!supported) {
      // Never ask libass to guess a missing Arabic font: its fallback contains boxes.
      // The browser's normal CSS preview has the same font access as file:// mode.
      destroyJassub();
      if (state.rendererMode !== "approx") setRendererBadge("approx", "This preset uses the browser CSS preview. Upload its font to enable real libass-WASM rendering.");
      return;
    }
    if (!state.jassubInstance && !state.libassInitializing && !state.libassAutoFailed && location.protocol !== "file:") {
      tryInitLibass(false);
    }
  }
  // JASSUB 1.7's direct-canvas path renders PlayRes text at a smaller optical
  // scale than libass players. Match the CSS preview without touching exports.
  function buildLibassContent(cues, style) {
    const previewStyle = cloneStyle(style);
    const opticalScale = 2.1;
    previewStyle.fontSize = Math.max(1, Math.round((Number(style.fontSize) || 0) * opticalScale));
    previewStyle.outlineWidth = (Number(style.outlineWidth) || 0) * opticalScale;
    previewStyle.shadowDepth = (Number(style.shadowDepth) || 0) * opticalScale;
    previewStyle.shadowBlur = (Number(style.shadowBlur) || 0) * opticalScale;
    previewStyle.spacing = (Number(style.spacing) || 0) * opticalScale;
    return generateASS(cues, previewStyle);
  }
  function updateVideoRectOverlay() {
    const viewport = $("previewViewport");
    const overlay = $("videoRectOverlay");
    if (!viewport || !overlay) return;
    const vw = viewport.clientWidth, vh = viewport.clientHeight;
    if (!vw || !vh) return;
    const { w: nw, h: nh } = videoFrameSize();
    const videoRatio = nw / nh, boxRatio = vw / vh;
    let rw, rh, rx, ry;
    if (videoRatio > boxRatio) { rw = vw; rh = vw / videoRatio; rx = 0; ry = (vh - rh) / 2; }
    else { rh = vh; rw = vh * videoRatio; rx = (vw - rw) / 2; ry = 0; }
    overlay.style.left = `${rx}px`; overlay.style.top = `${ry}px`; overlay.style.width = `${rw}px`; overlay.style.height = `${rh}px`;
    // The scene / frame backdrop follows the frame rect whenever its own ratio differs from the viewport's
    const bd = $("sceneBackdrop");
    const pinned = state.usingLocalVideo || (state.aspectOverride && state.aspectOverride !== "auto");
    if (pinned) {
      bd.style.left = `${rx}px`; bd.style.top = `${ry}px`; bd.style.width = `${rw}px`; bd.style.height = `${rh}px`;
    } else { bd.style.left = ""; bd.style.top = ""; bd.style.width = ""; bd.style.height = ""; }
    bd.classList.toggle("pinned", !!pinned);
    applyFrameMask(vw, vh, rx, ry, rw, rh);
    updatePreviewContext();
    resizeJassub();
    renderCssOverlayPreview();
  }

  function setRendererBadge(mode, tooltip) {
    state.rendererMode = mode;
    const badge = $("rendererBadge");
    badge.classList.toggle("libass", mode === "libass");
    badge.classList.toggle("approx", mode === "approx");
    badge.classList.toggle("loading", mode === "loading");
    $("rendererBadgeText").textContent = mode === "libass" ? "libass preview" : mode === "loading" ? "Preparing preview" : "approximate preview";
    badge.title = mode === "libass"
      ? (tooltip || "") : mode === "loading"
        ? `Preparing the local libass renderer${tooltip ? ` — ${tooltip}` : "…"}`
        : `${tooltip || "libass-WASM not loaded."} Click to retry the real libass renderer.`;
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
    if (!styleHasLibassFont(state.activeStyle)) {
      setRendererBadge("approx", "This preset uses the browser CSS preview. Upload its font to enable real libass-WASM rendering.");
      if (userInitiated) showToast("This font is not embedded yet. Upload its .TTF/.OTF to enable libass-WASM; the browser preview is active meanwhile.", "info", 4500);
      return;
    }
    if (state.jassubInstance || state.libassInitializing) return;
    state.libassInitializing = true;
    setRendererBadge("loading", "Loading WASM, worker, and Arabic fonts");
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
      const fontBuffers = state.localPreviewFonts.filter((f) => f.bytes).map((f) => f.bytes instanceof Uint8Array ? f.bytes : new Uint8Array(f.bytes));
      // Static TTFs are more reliable in libass than variable web fonts. Bundle both
      // weights so the default Arabic master style is genuine WASM rendering.
      for (const path of ["./assets/fonts/noto-sans-arabic-regular.ttf", "./assets/fonts/noto-sans-arabic-bold.ttf"]) {
        try {
          const response = await fetch(path);
          if (response.ok) fontBuffers.push(new Uint8Array(await response.arrayBuffer()));
        } catch (_) { /* The CSS preview remains available without these optional fonts. */ }
      }
      // The active style can change while the worker and font buffers are loading.
      if (!styleHasLibassFont(state.activeStyle)) {
        setRendererBadge("approx", "This preset uses the browser CSS preview. Upload its font to enable real libass-WASM rendering.");
        return;
      }
      state.jassubInstance = new window.JASSUB({
        canvas: $("libassCanvas"),
        subContent: buildLibassContent(state.cues, state.activeStyle),
        workerUrl: new URL(`${baseUrl}/jassub-worker.js`, window.location.href).href,
        wasmUrl: new URL(`${baseUrl}/jassub-worker.wasm`, window.location.href).href,
        // Keep the requested family as fallback so single-weight uploads do not revert to Liberation boxes.
        fallbackFont: state.activeStyle.fontName || "Noto Sans Arabic",
        fonts: fontBuffers.length ? fontBuffers : undefined
      });
      resizeJassub();
      setJassubTime();
      setRendererBadge("libass", "Real libass-WASM rendering with matched preview typography and accurate RTL shaping. Exports use the unscaled master style.");
      if (userInitiated) showToast("libass-WASM preview active", "ok");
    } catch (err) {
      destroyJassub();
      state.libassAutoFailed = true;
      setRendererBadge("approx", `libass-WASM unavailable (${err.message}). Using CSS approximation.`);
      if (userInitiated) showToast(`libass-WASM unavailable (${err.message}) — using the CSS approximation`, "warn", 4000);
    } finally {
      state.libassInitializing = false;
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
  function schedulePreviewRender({ libass = true } = {}) {
    clearTimeout(renderDebounceTimer);
    renderDebounceTimer = setTimeout(() => {
      syncPreviewRenderer();
      renderCssOverlayPreview();
    }, 20);
    // The libass track is the whole file re-sent to the worker: while typing it follows a moment later
    if (!libass) return;
    clearTimeout(libassDebounceTimer);
    libassDebounceTimer = setTimeout(() => {
      if (state.jassubInstance) {
        state.jassubInstance.setTrack(buildLibassContent(state.cues, state.activeStyle));
        setJassubTime();
      }
    }, 140);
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
  function updateTimelineRuler() {
    const ruler = $("timelineRuler");
    if (!ruler) return;
    const duration = Math.max(1000, state.durationMs || 0);
    const width = $("visualTimelineWrap")?.clientWidth || 600;
    const count = width < 390 ? 4 : width < 720 ? 5 : 6;
    const totalSeconds = Math.round(duration / 1000);
    ruler.innerHTML = "";
    ruler.style.backgroundSize = `${100 / (count - 1)}% 100%`;
    for (let i = 0; i < count; i++) {
      const seconds = Math.round(totalSeconds * (i / (count - 1)));
      const minutes = Math.floor(seconds / 60);
      const wholeSeconds = seconds % 60;
      const hours = Math.floor(minutes / 60);
      const label = hours > 0
        ? `${hours}:${String(minutes % 60).padStart(2, "0")}:${String(wholeSeconds).padStart(2, "0")}`
        : `${minutes}:${String(wholeSeconds).padStart(2, "0")}`;
      const tick = document.createElement("span");
      tick.textContent = label;
      tick.style.left = `${(i / (count - 1)) * 100}%`;
      tick.dataset.edge = i === 0 ? "start" : i === count - 1 ? "end" : "middle";
      ruler.appendChild(tick);
    }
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
    updateTimelineRuler();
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
  function allScenes() { return state.customScene ? [...DEMO_SCENES, state.customScene] : DEMO_SCENES; }
  function currentScene() {
    return allScenes().find((s) => s.id === state.sceneId) || DEMO_SCENES[0];
  }
  function updatePreviewContext() {
    const name = $("previewContextName");
    const meta = $("previewContextMeta");
    if (!name || !meta) return;
    const scene = currentScene();
    const size = videoFrameSize();
    const ratio = size.w / Math.max(1, size.h);
    let frameLabel = state.aspectOverride && state.aspectOverride !== "auto" ? state.aspectOverride : "16:9";
    if (!frameLabel || frameLabel === "auto") frameLabel = Math.abs(ratio - 1.3333) < 0.02 ? "4:3" : `${ratio.toFixed(2)}:1`;
    if (Math.abs(ratio - 1.7778) < 0.02) frameLabel = state.aspectOverride && state.aspectOverride !== "auto" ? state.aspectOverride : "16:9";
    const nextName = state.usingLocalVideo ? (state.videoFileName || state.videoBaseName || "Video preview") : scene.name;
    const nextMeta = `${Math.round(size.w)} × ${Math.round(size.h)} · ${frameLabel}`;
    if (name.textContent !== nextName) name.textContent = nextName;
    if (meta.textContent !== nextMeta) meta.textContent = nextMeta;
    $("previewContext").title = state.usingLocalVideo ? "Local video preview" : `${scene.name} — ${scene.mood || "Cinematic backdrop"}`;
  }
  function renderScenes() {
    const wrap = $("sceneGallery");
    wrap.innerHTML = "";
    allScenes().forEach((scene) => {
      const card = document.createElement("div");
      const isCustom = scene.id === "custom";
      card.className = "scene-card" + (!state.usingLocalVideo && state.sceneId === scene.id ? " active" : "") + (isCustom ? " scene-custom" : "");
      card.setAttribute("role", "button");
      card.tabIndex = 0;
      card.title = state.usingLocalVideo ? `Unload the video and preview on “${scene.name}”` : `Preview on “${scene.name}”`;
      card.innerHTML = `
        <div class="scene-thumb" style="background-image:url('${scene.thumb || scene.src}')" aria-hidden="true"></div>
        <div class="scene-meta"><strong>${escapeHtml(scene.name)}</strong><span>${escapeHtml(scene.mood)}</span></div>
        ${isCustom ? `<button class="btn btn-icon btn-xs btn-ghost scene-remove" title="Remove this custom backdrop" aria-label="Remove custom backdrop">${icon("x")}</button>` : ""}
      `;
      const pick = async () => {
        if (state.usingLocalVideo && !(await confirmDialog("Use demo scene", "Unload the local video and preview on the demo scene instead?", "Use scene", true))) return;
        state.sceneId = scene.id;
        if (state.usingLocalVideo) clearLocalVideo(); else refreshBackdrop();
        renderScenes();
        if (state.activeTab === "lab") renderLab();
        scheduleSave();
      };
      card.querySelector(".scene-remove")?.addEventListener("click", (e) => {
        e.stopPropagation();
        state.customScene = null;
        state.sceneId = DEMO_SCENES[0].id;
        refreshBackdrop(); renderScenes();
        if (state.activeTab === "lab") renderLab();
        scheduleSave();
        showToast("Custom backdrop removed", "info", 1600);
      });
      card.addEventListener("click", pick);
      card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      wrap.appendChild(card);
    });
  }
  // Chooses what shows behind the subtitles: the video itself, a captured / uploaded frame, or the scene still.
  function refreshBackdrop() {
    const audioOnly = state.usingLocalVideo && !state.videoTrackOk;
    const bd = $("sceneBackdrop");
    bd.classList.toggle("hidden", state.usingLocalVideo && !audioOnly);
    $("videoPlayer").classList.toggle("audio-only", audioOnly);
    const img = (state.usingLocalVideo && state.backdropImage) || currentScene().src;
    if (bd.dataset.img !== img) { bd.dataset.img = img; bd.style.backgroundImage = `url('${img}')`; }
    updateVideoRectOverlay();
  }
  function applySceneBackdrop() {
    state.aspectOverride = "auto";
    const sel = $("aspectSelect");
    if (sel) sel.value = "auto";
    refreshBackdrop();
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
        undoable("Preset", `Applied “${preset.name}”`);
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
      label.addEventListener("click", () => { setActiveEditingStyle(fav.style, true); undoable("Favorite", `Loaded “${fav.name}”`); });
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
      schedulePreviewRender();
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
        undoable("Font", `Font set to “${f.name}”`);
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
    const scene = currentScene();
    state.labSlots.forEach((slot, idx) => {
      const card = document.createElement("div");
      card.className = "lab-slot" + (state.focusedLabSlot === idx ? " focused" : "");
      const head = document.createElement("div");
      head.className = "lab-slot-head";
      head.innerHTML = `<strong>${escapeHtml(slot.label)} — ${escapeHtml(slot.style.fontName)}</strong><span class="preset-badge">${state.focusedLabSlot === idx ? "Focused" : "Click to focus"}</span>`;
      const prev = document.createElement("div");
      prev.className = "lab-slot-preview";
      prev.style.backgroundImage = state.usingLocalVideo ? (state.backdropImage ? `url('${state.backdropImage}')` : "none") : `url('${scene.src}')`;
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
  function syncEditorBadges(cue, idx) {
    const stats = computeCueStats(cue);
    $("editDurationLabel").textContent = `${stats.durSec.toFixed(2)}s`;
    const cpsBadge = $("cueCpsBadge");
    cpsBadge.textContent = `${stats.cps} CPS`;
    cpsBadge.className = "chip " + (stats.cps <= 17 ? "chip-ok" : stats.cps <= 22 ? "chip-warn" : "chip-bad");
    const charBadge = $("cueCharBadge");
    charBadge.textContent = `${stats.maxLine} chars`;
    charBadge.className = "chip " + (stats.maxLine <= 42 ? "chip-ok" : "chip-warn");
    validateCue(cue, idx);
  }
  // Shared by the textarea's input event and by undo / redo of a text entry
  function onCueTextChanged() {
    const ta = $("editCueText"), cue = getSelectedCue();
    if (!cue) return;
    if (!state.playing) state.forceShowSelected = true;
    cue.lines = ta.value.split("\n").map((t, i) => ({ text: t, role: cue.lines[i]?.role || "dialogue" }));
    renderRlmVisualizer(ta.value);
    syncEditorBadges(cue, state.cues.indexOf(cue));
    scheduleSave();
    // A keystroke changes one row: patch that row and let the stats bar follow a moment later
    if (state.searchQuery.trim()) { clearTimeout(renderTimeline._t); renderTimeline._t = setTimeout(renderTimeline, 160); }
    else updateTimelineRow(cue);
    scheduleStatsBar();
    schedulePreviewRender();
  }
  function updateTimelineRow(cue) {
    const tr = document.querySelector(`#cueTableBody tr[data-cue-id="${cue.id}"]`);
    if (!tr || tr.children.length < 6) return;
    const stats = computeCueStats(cue), cells = tr.children;
    cells[3].textContent = `${stats.durSec.toFixed(1)}s`;
    const pill = cells[4].firstElementChild;
    if (pill) { pill.textContent = stats.cps; pill.className = `cps-pill ${stats.cps <= 17 ? "cps-ok" : stats.cps <= 22 ? "cps-warn" : "cps-bad"}`; }
    const text = (cue.lines || []).map((l) => l.text).join(" / ");
    const enRef = state.enRefCues.length ? findEnRefForCue(cue) : "";
    cells[5].innerHTML = `${escapeHtml(text)}${enRef ? `<span class="en-ref-inline" title="${escapeHtml(enRef)}">${escapeHtml(enRef)}</span>` : ""}`;
    cells[5].title = text;
  }
  let statsBarTimer = 0;
  function scheduleStatsBar() {
    clearTimeout(statsBarTimer);
    statsBarTimer = setTimeout(renderStatsBar, 400);
  }
  function renderCueEditor() {
    const cue = getSelectedCue();
    const idx = state.cues.findIndex((c) => c.id === cue?.id);
    $("cueCounterBadge").textContent = cue ? `Cue ${idx + 1} / ${state.cues.length}` : "No cues";
    syncEnRefUI();
    if (!cue) return;
    if (document.activeElement !== $("editStartTc")) $("editStartTc").value = msToTimecode(cue.startMs);
    if (document.activeElement !== $("editEndTc")) $("editEndTc").value = msToTimecode(cue.endMs);
    syncEditorBadges(cue, idx);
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
    runBidiLint();
    renderCueIssuesBar();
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
    renderCueEditor(); markSelectedRow(id);
    if (scroll) document.querySelector(`#cueTableBody tr[data-cue-id="${id}"]`)?.scrollIntoView({ block: "nearest" });
    if (isMobile()) openMobileEditor();
  }
  function markSelectedRow(id) {
    document.querySelectorAll("#cueTableBody tr.cue-row.selected").forEach((tr) => { if (tr.dataset.cueId !== id) tr.classList.remove("selected"); });
    const row = document.querySelector(`#cueTableBody tr[data-cue-id="${id}"]`);
    if (row) row.classList.add("selected");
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
    undoable("Shift timing", `Shifted all cues by ${deltaMs > 0 ? "+" : ""}${deltaMs} ms`);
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
    setJassubTime();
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
    setJassubTime();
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
    setJassubTime();
    updateTransportUI();
    rafId = requestAnimationFrame(tick);
  }
  function toggleLoop() {
    state.loopCue = !state.loopCue;
    $("btnLoopCue").classList.toggle("active", state.loopCue);
    $("btnLoopCue").setAttribute("aria-pressed", String(state.loopCue));
    showToast(state.loopCue ? "Looping the selected cue" : "Loop off", "info", 1400);
  }

  // ------------------------------------------------------------------------
  // 17b. Media probing, unsupported video tracks, frame backdrop & media info
  // ------------------------------------------------------------------------
  // Container-header sniffing describes the tracks of an MKV/WebM or MP4/MOV file without decoding
  // anything, so the Studio can explain a black picture (10-bit HEVC HDR10 in Matroska, for example)
  // while the audio track still drives the sync.
  const MKV_VIDEO_CODECS = {
    "V_MPEGH/ISO/HEVC": ["HEVC / H.265", "hevc"], "V_MPEG4/ISO/AVC": ["H.264 / AVC", "h264"], "V_MPEG4/ISO/ASP": ["MPEG-4 Part 2", "mpeg4"],
    "V_MPEG2": ["MPEG-2", "mpeg2"], "V_MPEG1": ["MPEG-1", "mpeg1"], "V_THEORA": ["Theora", "theora"], "V_VP8": ["VP8", "vp8"],
    "V_VP9": ["VP9", "vp9"], "V_AV1": ["AV1", "av1"], "V_MJPEG": ["Motion JPEG", "mjpeg"]
  };
  const MKV_AUDIO_CODECS = {
    "A_AAC": ["AAC", "aac"], "A_AC3": ["Dolby Digital (AC-3)", "ac3"], "A_EAC3": ["Dolby Digital Plus (E-AC-3)", "eac3"], "A_DTS": ["DTS", "dts"],
    "A_TRUEHD": ["Dolby TrueHD", "truehd"], "A_MLP": ["MLP / TrueHD", "truehd"], "A_MPEG/L3": ["MP3", "mp3"], "A_MPEG/L2": ["MP2", "mp2"],
    "A_OPUS": ["Opus", "opus"], "A_VORBIS": ["Vorbis", "vorbis"], "A_FLAC": ["FLAC", "flac"], "A_PCM": ["PCM", "pcm"]
  };
  const MP4_VIDEO_CODECS = {
    avc1: ["H.264 / AVC", "h264"], avc3: ["H.264 / AVC", "h264"], hvc1: ["HEVC / H.265", "hevc"], hev1: ["HEVC / H.265", "hevc"],
    dvhe: ["Dolby Vision (HEVC)", "hevc"], dvh1: ["Dolby Vision (HEVC)", "hevc"], dvav: ["Dolby Vision (AVC)", "h264"], dvais: ["Dolby Vision (AVC)", "h264"],
    av01: ["AV1", "av1"], vp09: ["VP9", "vp9"], mp4v: ["MPEG-4 Visual", "mpeg4"], ap4h: ["Apple ProRes 4444", "prores"], apcn: ["Apple ProRes 422", "prores"],
    apcs: ["Apple ProRes 422 LT", "prores"], jpeg: ["Motion JPEG", "mjpeg"], mjpa: ["Motion JPEG", "mjpeg"], encv: ["Encrypted video", "encrypted"]
  };
  const MP4_AUDIO_CODECS = {
    mp4a: ["AAC", "aac"], "ac-3": ["Dolby Digital (AC-3)", "ac3"], "ec-3": ["Dolby Digital Plus (E-AC-3)", "eac3"], "ac-4": ["AC-4", "ac4"],
    Opus: ["Opus", "opus"], fLaC: ["FLAC", "flac"], alac: ["Apple Lossless", "alac"], twos: ["PCM", "pcm"], sowt: ["PCM", "pcm"], lpcm: ["PCM", "pcm"],
    in24: ["PCM 24-bit", "pcm"], in32: ["PCM 32-bit", "pcm"], ipcm: ["PCM", "pcm"], dtsc: ["DTS", "dts"], dtsh: ["DTS-HD", "dts"], dtlp: ["DTS", "dts"],
    mha1: ["xHE-AAC", "aac"], mhm1: ["xHE-AAC", "aac"], samr: ["AMR", "amr"], enca: ["Encrypted audio", "encrypted"], "mp3 ": ["MP3", "mp3"],
    ".mp3": ["MP3", "mp3"], ulaw: ["µ-law", "pcm"], alaw: ["A-law", "pcm"]
  };
  const COLOR_PRIMARIES = { 1: "BT.709", 4: "BT.601 PAL", 5: "BT.601 NTSC", 9: "BT.2020", 11: "DCI-P3", 12: "Display P3" };
  const COLOR_TRANSFER = { 1: "BT.709", 4: "BT.601", 6: "BT.709", 8: "Linear", 13: "sRGB", 16: "PQ / SMPTE 2084", 18: "HLG" };
  const COLOR_MATRIX = { 1: "BT.709", 5: "BT.601", 6: "BT.601", 9: "BT.2020" };
  const AVC_PROFILES = { 66: "Baseline", 77: "Main", 88: "Extended", 100: "High", 110: "High 10", 122: "High 4:2:2", 244: "High 4:4:4" };

  const lookupCodec = (table, id) => {
    if (!id) return [null, null];
    if (table[id]) return table[id];
    const key = Object.keys(table).find((k) => id.startsWith(k));
    return key ? table[key] : [id, "unknown"];
  };
  function ratioLabel(w, h) {
    if (!w || !h) return "";
    const r = w / h;
    const known = [[16 / 9, "16:9"], [2.39, "2.39:1"], [2.35, "2.35:1"], [2.2, "2.2:1"], [2, "2:1"], [1.85, "1.85:1"], [4 / 3, "4:3"]];
    const hit = known.find(([k]) => Math.abs(r - k) < 0.015);
    return hit ? hit[1] : `${Math.round(r * 100) / 100}:1`;
  }
  const formatBytes = (n) => {
    if (!n) return "—";
    const units = ["B", "KB", "MB", "GB", "TB"];
    let v = n, i = 0;
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
    return `${v.toFixed(i >= 2 ? 1 : 0)} ${units[i]}`;
  };
  const formatClockLong = (ms) => {
    const s = Math.round(ms / 1000);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h ? `${h}h ${String(m).padStart(2, "0")}m` : m ? `${m}m ${String(sec).padStart(2, "0")}s` : `${sec}s`;
  };
  function guessContainer(file) {
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (["mkv", "mka", "mks", "mk3d"].includes(ext) || /matroska/i.test(file.type)) return "mkv";
    if (ext === "webm" || /webm/i.test(file.type)) return "webm";
    if (["mp4", "m4v", "mov", "m4a", "3gp", "3g2"].includes(ext) || /mp4|quicktime/i.test(file.type)) return "mp4";
    return "other";
  }
  const hdrFormatOf = (t) => (t.transfer === 16 || t.transfer === 9 ? "HDR10" : t.transfer === 18 ? "HLG" : t.maxCll > 0 ? "HDR10" : t.dolbyVision ? "Dolby Vision" : null);

  async function sniffMediaInfo(file) {
    const info = { name: file.name, container: guessContainer(file), sizeBytes: file.size, durationMs: 0, video: null, audio: null, muxingApp: "", writingApp: "" };
    try {
      if (info.container === "mkv" || info.container === "webm") await sniffEbml(file, info);
      else if (info.container === "mp4") await sniffMp4(file, info);
    } catch (_) { /* unreadable header: runtime probing still decides */ }
    return info;
  }

  // ---- Matroska / WebM (EBML) ----
  async function sniffEbml(file, info) {
    const dv = new DataView(await file.slice(0, Math.min(file.size, 3 * 1024 * 1024)).arrayBuffer());
    const n = dv.byteLength;
    const vint = (p, keepMarker) => {
      const b0 = dv.getUint8(p);
      let len = 1, mask = 0x80;
      while (len <= 8 && !(b0 & mask)) { mask >>= 1; len++; }
      if (len > 8 || p + len > n) throw new Error("bad EBML vint");
      let v = keepMarker ? b0 : b0 & (mask - 1);
      let unknown = !keepMarker && (b0 & (mask - 1)) === mask - 1;
      for (let i = 1; i < len; i++) { const b = dv.getUint8(p + i); v = v * 256 + b; if (b !== 0xFF) unknown = false; }
      return { value: v, len, unknown };
    };
    const uint = (p, len) => { let v = 0; for (let i = 0; i < len; i++) v = v * 256 + dv.getUint8(p + i); return v; };
    const text = (p, len) => { let s = ""; for (let i = 0; i < len; i++) s += String.fromCharCode(dv.getUint8(p + i)); return s; };
    const float = (p, len) => (len === 4 ? dv.getFloat32(p) : len === 8 ? dv.getFloat64(p) : len === 0 ? 0 : uint(p, len));
    let scale = 1e6;
    // walk(p, end, visit): visit(id, dataPos, size) returns a visitor for a master element's children, or null
    const walk = (p, end, visit) => {
      let guard = 0;
      while (p + 2 <= end && guard++ < 20000) {
        const idv = vint(p, true); p += idv.len;
        const szv = vint(p, false); p += szv.len;
        const size = szv.unknown ? end - p : Math.min(szv.value, end - p);
        const child = visit(idv.value, p, size);
        if (child) walk(p, p + size, child);
        p += size;
      }
    };
    const readTrack = (t, id, p, len) => {
      switch (id) {
        case 0xD7: t.number = uint(p, len); break;
        case 0x83: t.type = uint(p, len); break;
        case 0x86: t.codecId = text(p, len); break;
        case 0x258688: t.codecName = text(p, len); break;
        case 0x23E383: t.defaultDurationNs = uint(p, len); break;
        case 0x63A2: if (len > 0) t.codecPrivate = new Uint8Array(dv.buffer, dv.byteOffset + p, Math.min(len, 32)); break;
        case 0xE0: return (vid, p2, len2) => { // Video
          switch (vid) {
            case 0xB0: t.width = uint(p2, len2); break;
            case 0xBA: t.height = uint(p2, len2); break;
            case 0x54B0: t.displayWidth = uint(p2, len2); break;
            case 0x54BA: t.displayHeight = uint(p2, len2); break;
            case 0x55B0: return (col, p3, len3) => { // Colour
              switch (col) {
                case 0x55B9: t.range = uint(p3, len3); break;
                case 0x55BA: t.transfer = uint(p3, len3); break;
                case 0x55BB: t.primaries = uint(p3, len3); break;
                case 0x55B1: t.matrix = uint(p3, len3); break;
                case 0x55C2: t.bitDepth = uint(p3, len3); break;
                case 0x55BC: t.maxCll = uint(p3, len3); break;
                case 0x55BD: t.maxFall = uint(p3, len3); break;
              }
              return null;
            };
          }
          return null;
        };
        case 0xE1: return (aud, p2, len2) => { // Audio
          switch (aud) {
            case 0xB5: t.sampleRate = float(p2, len2); break;
            case 0x9F: t.channels = uint(p2, len2); break;
            case 0x6264: t.bitDepth = uint(p2, len2); break;
          }
          return null;
        };
      }
      return null;
    };
    walk(0, n, (id, p, size) => {
      if (id === 0x1A45DFA3) return (hId, hp, hl) => { // EBML header → DocType
        if (hId === 0x4282) info.container = text(hp, hl) === "webm" ? "webm" : "mkv";
        return null;
      };
      if (id === 0x18538067) return (sId, sp, sl) => { // Segment
        if (sId === 0x1549A966) return (iId, ip, il) => { // Info
          if (iId === 0x2AD7B1) scale = uint(ip, il);
          else if (iId === 0x4489) info.durationMs = float(ip, il) * scale / 1e6;
          else if (iId === 0x4D80) info.muxingApp = text(ip, il);
          else if (iId === 0x5741) info.writingApp = text(ip, il);
          return null;
        };
        if (sId === 0x1654AE6B) return (tId, tp, tl) => { // Tracks
          if (tId !== 0xAE) return null;
          const t = {};
          walk(tp, tp + tl, (cId, cp, cl) => readTrack(t, cId, cp, cl));
          if (t.type === 1 && !info.video) info.video = describeEbmlVideo(t, info.container);
          else if (t.type === 2 && !info.audio) info.audio = describeEbmlAudio(t);
          return null;
        };
        return null;
      };
      return null;
    });
  }
  // HEVC (hvcC) / AVC (avcC) configuration header → profile, level and bit depth
  const codecHeaderInfo = (cp, family) => {
    const out = { profile: "", level: "", bitDepth: 0 };
    if (!cp || cp.length < 19 || cp[0] !== 1) return out;
    const at = (i) => cp[i];
    if (family === "hevc") {
      const pr = at(1), prof = pr & 0x1F, idc = at(12), minor = (idc % 30) / 3;
      out.profile = `Main${prof === 2 ? " 10" : prof === 3 ? " Still" : ""}`;
      out.level = `${pr & 0x20 ? "H" : "L"}${Math.floor(idc / 30)}${minor ? "." + minor : ""}`;
      out.bitDepth = (at(17) & 0x07) + 8;
    } else if (family === "h264" && cp.length >= 4) {
      const prof = at(1);
      out.profile = AVC_PROFILES[prof] || `Profile ${prof}`;
      out.level = `L${at(3) / 10}`;
      if (prof === 110 || prof === 122 || prof === 244) out.bitDepth = prof === 244 ? 12 : 10;
    }
    return out;
  };
  function describeEbmlVideo(t, container) {
    const [label, family] = lookupCodec(MKV_VIDEO_CODECS, t.codecId);
    const hdr = hdrFormatOf(t);
    const h = codecHeaderInfo(t.codecPrivate, family);
    const bitDepth = t.bitDepth || h.bitDepth || (hdr ? 10 : 0);
    return { codecId: t.codecId || "", label: label || "Video", family, width: t.width || 0, height: t.height || 0, bitDepth, hdr, transfer: t.transfer || 0, primaries: t.primaries || 0, matrix: t.matrix || 0, fps: t.defaultDurationNs ? Math.round((1e9 / t.defaultDurationNs) * 100) / 100 : 0, profile: h.profile, level: h.level, maxCll: t.maxCll || 0, maxFall: t.maxFall || 0, container };
  }
  function describeEbmlAudio(t) {
    const [label, family] = lookupCodec(MKV_AUDIO_CODECS, t.codecId);
    return { codecId: t.codecId || "", label: label || "Audio", family, channels: t.channels || 0, sampleRate: Math.round(t.sampleRate || 0), bitDepth: ["pcm", "flac", "alac"].includes(family) ? t.bitDepth || 0 : 0 };
  }

  // ---- MP4 / MOV (ISO-BMFF) ----
  const mp4Fourcc = (dv, p) => String.fromCharCode(dv.getUint8(p), dv.getUint8(p + 1), dv.getUint8(p + 2), dv.getUint8(p + 3));
  // Iterates boxes in [p, end); cb(type, payloadPos, payloadLen) returning false stops.
  const mp4EachBox = (dv, p, end, cb) => {
    while (p + 8 <= end) {
      let size = dv.getUint32(p), hdr = 8;
      if (size === 1) { if (p + 16 > end) break; size = Number(dv.getBigUint64(p + 8)); hdr = 16; }
      else if (size === 0) size = end - p;
      if (size < hdr) break;
      if (cb(mp4Fourcc(dv, p + 4), p + hdr, Math.min(size - hdr, end - p - hdr)) === false) return;
      p += size;
    }
  };
  async function sniffMp4(file, info) {
    const HEAD = 3 * 1024 * 1024;
    const head = new DataView(await file.slice(0, Math.min(file.size, HEAD)).arrayBuffer());
    let found = false;
    mp4EachBox(head, 0, head.byteLength, (type, q, len) => {
      if (type === "moov") { found = true; parseMp4Moov(head, q, q + len, info); return false; }
      return undefined;
    });
    if (!found && file.size > HEAD) { // moov written at the end (not "faststart"): look for it in the tail
      const tail = new DataView(await file.slice(file.size - HEAD).arrayBuffer());
      for (let p = 0; p + 8 <= tail.byteLength; p++) {
        if (mp4Fourcc(tail, p + 4) !== "moov") continue;
        const size = tail.getUint32(p);
        if (size >= 16 && p + size <= tail.byteLength) { found = true; parseMp4Moov(tail, p + 8, p + size, info); break; }
      }
    }
  }
  function parseMp4Moov(dv, p, end, info) {
    mp4EachBox(dv, p, end, (type, q, len) => {
      if (type === "mvhd") {
        const v = dv.getUint8(q);
        const scale = v === 1 ? dv.getUint32(q + 20) : dv.getUint32(q + 12);
        const dur = v === 1 ? Number(dv.getBigUint64(q + 24)) : dv.getUint32(q + 16);
        if (scale && dur && dur !== 0xFFFFFFFF) info.durationMs = (dur / scale) * 1000;
      } else if (type === "trak") {
        const t = { kind: "", codecId: "", width: 0, height: 0 };
        mp4EachBox(dv, q, q + len, (t2, q2, len2) => {
          if (t2 === "tkhd") { t.tkW = dv.getUint16(q2 + len2 - 8); t.tkH = dv.getUint16(q2 + len2 - 6); }
          else if (t2 === "mdia") mp4EachBox(dv, q2, q2 + len2, (t3, q3, len3) => {
            if (t3 === "mdhd") {
              const v = dv.getUint8(q3);
              const scale = v === 1 ? dv.getUint32(q3 + 20) : dv.getUint32(q3 + 12);
              const dur = v === 1 ? Number(dv.getBigUint64(q3 + 24)) : dv.getUint32(q3 + 16);
              if (scale && dur) info.durationMs = info.durationMs || (dur / scale) * 1000;
            } else if (t3 === "hdlr") t.kind = mp4Fourcc(dv, q3 + 8);
            else if (t3 === "minf") mp4EachBox(dv, q3, q3 + len3, (t4, q4, len4) => {
              if (t4 === "stbl") mp4EachBox(dv, q4, q4 + len4, (t5, q5, len5) => { if (t5 === "stsd") parseMp4SampleEntry(dv, q5 + 8, q5 + len5, t); });
            });
          });
        });
        if (t.kind === "vide" && t.codecId && !info.video) info.video = describeMp4Video(t, info.container);
        else if (t.kind === "soun" && t.codecId && !info.audio) info.audio = describeMp4Audio(t);
      }
    });
  }
  function parseMp4SampleEntry(dv, p, end, t) {
    if (p + 8 > end) return;
    const id = mp4Fourcc(dv, p + 4);
    t.codecId = id;
    const entryEnd = Math.min(p + dv.getUint32(p), end);
    if (MP4_VIDEO_CODECS[id]) {
      t.width = dv.getUint16(p + 32) || t.tkW;
      t.height = dv.getUint16(p + 34) || t.tkH;
      // codec configuration boxes follow the 86-byte VisualSampleEntry
      mp4EachBox(dv, Math.min(p + 86, end), entryEnd, (type, q, len) => {
        const family = (MP4_VIDEO_CODECS[id] || [])[1];
        if ((type === "hvcC" || type === "avcC") && len > 4) {
          const h = codecHeaderInfo(new Uint8Array(dv.buffer, dv.byteOffset + q, Math.min(len, 32)), family);
          Object.assign(t, h);
        } else if (type === "dvcC" || type === "dvvC" || type === "dvwC") t.dolbyVision = true;
        else if (type === "colr" && len > 10 && (mp4Fourcc(dv, q) === "nclx" || mp4Fourcc(dv, q) === "nclc")) {
          t.primaries = dv.getUint16(q + 4); t.transfer = dv.getUint16(q + 6); t.matrix = dv.getUint16(q + 8);
        }
      });
    } else if (MP4_AUDIO_CODECS[id]) {
      t.channels = dv.getUint16(p + 24);
      t.bitDepth = dv.getUint16(p + 26);
      t.sampleRate = dv.getUint32(p + 32) >>> 16;
    }
  }
  function describeMp4Video(t, container) {
    const [label, family] = lookupCodec(MP4_VIDEO_CODECS, t.codecId);
    return { codecId: t.codecId, label: label || "Video", family, width: t.width || 0, height: t.height || 0, bitDepth: t.bitDepth || 0, hdr: hdrFormatOf(t), transfer: t.transfer || 0, primaries: t.primaries || 0, matrix: t.matrix || 0, fps: 0, profile: t.profile || "", level: t.level || "", maxCll: 0, maxFall: 0, container };
  }
  function describeMp4Audio(t) {
    const [label, family] = lookupCodec(MP4_AUDIO_CODECS, t.codecId);
    return { codecId: t.codecId, label: label || "Audio", family, channels: t.channels || 0, sampleRate: t.sampleRate || 0, bitDepth: ["pcm", "flac", "alac"].includes(family) ? t.bitDepth || 0 : 0 };
  }

  // ---- What this browser can decode ----
  function assessMediaSupport(info) {
    const probe = document.createElement("video");
    const can = (mime) => {
      let ok = false;
      try { ok = typeof MediaSource !== "undefined" && MediaSource.isTypeSupported(mime); } catch (_) {}
      if (!ok) { try { ok = !!probe.canPlayType(mime); } catch (_) {} }
      return ok;
    };
    const v = info.video, a = info.audio;
    const matroska = info.container === "mkv" || info.container === "webm";
    const res = { video: { status: "unknown", reason: "", note: "" }, audio: { status: "unknown", reason: "", note: "" }, hevcDecoder: false };
    if (v) {
      const hevc = can('video/mp4; codecs="hvc1.2.4.L153.B0"');
      res.hevcDecoder = hevc;
      const r = res.video;
      switch (v.family) {
        case "hevc":
          if (!hevc) r.status = "unsupported", r.reason = "This browser has no HEVC / H.265 decoder. Chrome, Edge and Firefox only decode HEVC where the OS offers a hardware decoder, and only from MP4 (hvc1/hev1); Safari on recent Macs and iPhones decodes it.";
          else if (matroska) r.status = "risky", r.reason = "HEVC decoding is available here, but browsers accept it from MP4 (hvc1) — Matroska (.mkv) usually fails. The picture is confirmed as soon as the first frame decodes.";
          else if (v.hdr === "Dolby Vision") r.status = "risky", r.reason = "Dolby Vision needs a DV-capable browser and display; profile 8 files fall back to their HDR10 base layer.";
          else r.status = "ok";
          break;
        case "h264":
          r.status = v.bitDepth === 10 ? "unsupported" : "ok";
          if (v.bitDepth === 10) r.reason = "10-bit H.264 (Hi10P) has no hardware decoder in browsers and is not decoded here.";
          break;
        case "vp8": case "vp9": case "av1": r.status = "ok"; break;
        case "mpeg4": r.status = can('video/mp4; codecs="mp4v.20.9"') ? "ok" : "unsupported"; if (r.status === "unsupported") r.reason = "MPEG-4 Part 2 decoding was removed from Chrome/Edge."; break;
        case "encrypted": r.status = "unsupported"; r.reason = "The video track is encrypted (DRM)."; break;
        default: r.status = "unknown"; r.reason = "Codec not recognised — the first frames decide.";
      }
      if (r.status === "ok" && (v.bitDepth === 10 || v.hdr)) r.note = "10-bit / HDR is tone-mapped by the browser, so colours look flatter than on an HDR display.";
    }
    if (a) {
      const r = res.audio;
      switch (a.family) {
        case "ac3": case "eac3": case "dts": case "truehd": case "ac4":
          if (a.family === "dts" || a.family === "truehd" || a.family === "ac4") { r.status = "unsupported"; r.reason = `${a.label} audio is not decoded by Chrome, Edge or Firefox — that is why some files stay silent. Convert the track to AAC.`; }
          else {
            r.status = can(`audio/mp4; codecs="${a.family === "ac3" ? "ac-3" : "ec-3"}"`) ? (matroska ? "risky" : "ok") : "unsupported";
            if (r.status === "unsupported") r.reason = `${a.label} audio is only decoded where the OS provides it (Safari, some Windows builds of Edge).`;
            else if (r.status === "risky") r.reason = `${a.label} decoding exists here but is normally limited to MP4; inside Matroska it may stay silent.`;
          }
          break;
        case "encrypted": r.status = "unsupported"; r.reason = "The audio track is encrypted (DRM)."; break;
        default: r.status = "ok";
      }
    }
    return res;
  }

  // ---- Load / clear a local video ----
  let videoProbeTimer = null, videoProbeFinish = null, videoFrameCaptured = false;
  function clearLocalVideo() {
    const vid = $("videoPlayer");
    pausePlayback();
    clearTimeout(videoProbeTimer); videoProbeFinish = null;
    if (vid.src?.startsWith("blob:")) URL.revokeObjectURL(vid.src);
    vid.removeAttribute("src"); vid.load();
    vid.classList.add("hidden"); vid.classList.remove("audio-only");
    videoFrameCaptured = false;
    Object.assign(state, { usingLocalVideo: false, videoTrackOk: true, videoFailReason: "", videoInfo: null, backdropImage: null, backdropAvgHex: null, videoNoticeDismissed: false, videoBaseName: "arabic_subtitles", waveformPeaks: null });
    $("videoInfoBar").classList.add("hidden");
    drawWaveform();
    updateDurationFromCues();
    refreshBackdrop();
    renderScenes(); renderLab(); syncVideoNotice(); renderVisualTimeline();
  }
  async function loadVideoFile(file) {
    const vid = $("videoPlayer");
    pausePlayback();
    clearTimeout(videoProbeTimer); videoProbeFinish = null;
    videoFrameCaptured = false;
    if (vid.src?.startsWith("blob:")) URL.revokeObjectURL(vid.src);
    Object.assign(state, { usingLocalVideo: true, videoTrackOk: true, videoFailReason: "", videoBaseName: file.name.replace(/\.[^.]+$/, ""), backdropImage: null, backdropAvgHex: null, videoNoticeDismissed: false, aspectOverride: "auto" });
    const sel = $("aspectSelect"); if (sel) sel.value = "auto";
    // 1) describe the file from its header, 2) estimate what this browser can decode, 3) confirm with real frames
    state.videoInfo = await sniffMediaInfo(file);
    const info = state.videoInfo;
    info.assessment = assessMediaSupport(info);
    state.durationMs = info.durationMs || 0;
    vid.classList.remove("hidden", "audio-only");
    $("sceneBackdrop").classList.add("hidden");
    vid.src = URL.createObjectURL(file);
    vid.muted = state.muted;
    vid.onloadedmetadata = () => {
      const d = (vid.duration || 0) * 1000;
      state.durationMs = Number.isFinite(d) && d > 0 ? d : info.durationMs || 0;
      updateTransportUI();
      updateVideoRectOverlay();
      renderVisualTimeline();
    };
    vid.onerror = () => { if (videoProbeFinish) videoProbeFinish(false, `The browser refused the stream (media error ${vid.error?.code ?? "?"}) — no audio and no picture.`); };
    if (info.assessment.video.status === "unsupported") markVideoUnsupported(info.assessment.video.reason);
    armVideoProbe();
    renderVideoInfoBar(); syncVideoNotice(); refreshBackdrop(); renderScenes(); renderLab(); renderVisualTimeline();
    decodeVideoWaveform(file);
    showToast(`Loaded video: ${file.name}`, "ok");
  }
  // Some containers hand over metadata while the decoder silently fails (black picture + audio).
  // Supported means a frame was actually presented (rVFC) or decoded (frame counter).
  function armVideoProbe() {
    const vid = $("videoPlayer");
    clearTimeout(videoProbeTimer);
    let done = false;
    const finish = (ok, why) => {
      if (done || !state.usingLocalVideo) return;
      done = true;
      clearTimeout(videoProbeTimer);
      videoProbeFinish = null;
      if (ok) { markVideoSupported(); if (!videoFrameCaptured) captureVideoFrame(true); } else markVideoUnsupported(why);
    };
    videoProbeFinish = finish;
    const hasRvfc = typeof vid.requestVideoFrameCallback === "function";
    const hasCounter = typeof vid.webkitDecodedFrameCount === "number";
    if (hasRvfc) vid.requestVideoFrameCallback(() => finish(true));
    vid.addEventListener("loadeddata", () => { if (vid.videoWidth && (vid.webkitDecodedFrameCount > 0 || !hasRvfc)) finish(true); }, { once: true });
    videoProbeTimer = setTimeout(() => finish(!!vid.videoWidth && (!hasRvfc && !hasCounter || vid.webkitDecodedFrameCount > 0), "No decoded frames arrived — the browser can't decode this video track."), 6000);
  }
  function markVideoUnsupported(reason) {
    if (!state.videoTrackOk && state.videoFailReason) return; // keep the first (specific) diagnosis
    const was = state.videoTrackOk;
    state.videoTrackOk = false;
    state.videoFailReason = reason || "The video track isn't decoding in this browser.";
    renderVideoInfoBar(); syncVideoNotice(); refreshBackdrop(); renderLab();
    if (was) showToast("Audio-only sync: this browser can't decode the video track. Open “Why & fixes” on the preview for details.", "warn", 6000);
  }
  function markVideoSupported() {
    if (state.videoTrackOk) return;
    state.videoTrackOk = true; state.videoFailReason = "";
    captureVideoFrame(true);
    renderVideoInfoBar(); syncVideoNotice(); refreshBackdrop(); renderLab();
  }
  function renderVideoInfoBar() {
    const info = state.videoInfo;
    const bar = $("videoInfoBar"), pill = $("videoPill");
    if (!state.usingLocalVideo || !info) { bar.classList.add("hidden"); pill.classList.add("hidden"); return; }
    const v = info.video;
    $("videoFileName").textContent = info.name;
    const bits = [(info.container || "").toUpperCase()];
    if (v) bits.push([v.label, v.profile, v.level, v.bitDepth ? `${v.bitDepth}-bit` : "", v.hdr].filter(Boolean).join(" "), v.width ? `${v.width}×${v.height}` : "");
    else bits.push("no video track");
    if (info.durationMs) bits.push(formatClockLong(info.durationMs));
    $("videoMetaLine").textContent = bits.filter(Boolean).join(" · ");
    $("btnVideoCapture").classList.toggle("hidden", !state.videoTrackOk);
    bar.classList.toggle("unsupported", !state.videoTrackOk);
    bar.classList.remove("hidden");
    pill.classList.toggle("hidden", state.videoTrackOk);
    pill.title = `${state.videoFailReason} Click for details.`;
  }
  function syncVideoNotice() {
    const show = state.usingLocalVideo && !state.videoTrackOk && !state.videoNoticeDismissed;
    $("videoNotice").classList.toggle("hidden", !show);
    if (show) $("videoNoticeReason").textContent = state.videoFailReason || "The video track isn't decoding in this browser.";
  }
  // Frame still used behind the subtitles when the video can't decode, and as the Style Lab backdrop.
  function captureVideoFrame(silent = false) {
    const vid = $("videoPlayer");
    if (!state.usingLocalVideo) return showToast("Load a video first.", "warn");
    if (!state.videoTrackOk || !vid.videoWidth) return showToast("The video track isn't decoding — load a frame image (JPG / PNG / WebP) instead.", "warn");
    try {
      const scale = Math.min(1, SCENE_W / vid.videoWidth);
      const c = document.createElement("canvas");
      c.width = Math.round(vid.videoWidth * scale); c.height = Math.round(vid.videoHeight * scale);
      c.getContext("2d").drawImage(vid, 0, 0, c.width, c.height);
      state.backdropImage = c.toDataURL("image/jpeg", 0.86);
      state.backdropAvgHex = canvasAvgBand(c);
      videoFrameCaptured = true;
      refreshBackdrop(); renderLab(); updateContrastMeter();
      if (!silent) showToast(`Frame captured at ${formatShortTime(state.currentTimeMs)} — Style Lab uses it as backdrop`, "ok");
    } catch (_) { if (!silent) showToast("Couldn't capture a frame from this video.", "err"); }
  }
  function loadBackdropImage(file) {
    if (!file || !/^image\//.test(file.type)) return showToast("Choose a JPG, PNG or WebP image.", "warn");
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, SCENE_W / img.naturalWidth);
        const c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        state.backdropImage = c.toDataURL("image/jpeg", 0.86);
        state.backdropAvgHex = canvasAvgBand(c);
        refreshBackdrop(); renderLab(); updateContrastMeter();
        showToast("Frame image set as the preview backdrop", "ok");
      } catch (_) { showToast("Couldn't read that image.", "err"); }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => { URL.revokeObjectURL(url); showToast("Couldn't read that image.", "err"); };
    img.src = url;
  }
  // Average colour of the band subtitles sit in (lower third), used by the contrast meter
  function canvasAvgBand(c, y0 = 0.7, y1 = 0.95, x0 = 0.15, x1 = 0.85) {
    try {
      const data = c.getContext("2d").getImageData(Math.round(c.width * x0), Math.round(c.height * y0), Math.max(1, Math.round(c.width * (x1 - x0))), Math.max(1, Math.round(c.height * (y1 - y0)))).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < data.length; i += 16) { r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
      return "#" + [r, g, b].map((v) => Math.round(v / n).toString(16).padStart(2, "0")).join("");
    } catch (_) { return null; }
  }
  // Loads an image file as a compact data URL set: full backdrop, gallery thumb, measured average colour
  function imageToBackdrop(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const fit = (maxW, maxH) => { const k = Math.min(1, maxW / img.naturalWidth, maxH / img.naturalHeight); const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k)); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); return c; };
          const full = fit(SCENE_W, SCENE_H), small = fit(384, 384);
          resolve({ src: full.toDataURL("image/jpeg", 0.84), thumb: small.toDataURL("image/jpeg", 0.8), avgBgHex: canvasAvgBand(full) || "#101318", width: img.naturalWidth, height: img.naturalHeight });
        } catch (err) { reject(err); }
        URL.revokeObjectURL(url);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("unreadable image")); };
      img.src = url;
    });
  }
  // Custom scene: any still (a frame grab, a photo) as a backdrop, with its contrast measured
  async function setCustomScene(file) {
    if (!file || !/^image\//.test(file.type)) return showToast("Choose a JPG, PNG or WebP image.", "warn");
    if (state.usingLocalVideo && !(await confirmDialog("Use image backdrop", "Unload the local video and preview on this image instead?", "Use image", true))) return;
    try {
      const data = await imageToBackdrop(file);
      state.customScene = { id: "custom", name: (file.name.replace(/\.[^.]+$/, "") || "Custom image").slice(0, 28), mood: "Custom · measured", avgBgHex: data.avgBgHex, sample: "", src: data.src, thumb: data.thumb };
      state.sceneId = "custom";
      if (state.usingLocalVideo) clearLocalVideo();
      refreshBackdrop(); renderScenes();
      if (state.activeTab === "lab") renderLab();
      updateContrastMeter(); scheduleSave();
      showToast(`“${file.name}” is now the backdrop — contrast ${$("contrastBadge").textContent.replace("Contrast ", "")} measured on it`, "ok", 3200);
    } catch (_) { showToast("Couldn't read that image.", "err"); }
  }

  // ---- Media info & ffmpeg fixes ----
  function openMediaInfo() { openModal("mediaInfoModal", renderMediaInfo); }
  function explainUnsupported(info) {
    const v = info.video, a = info.audio, c = (info.container || "").toUpperCase();
    if (!v) return "The file has no video track, so nothing can be shown.";
    const hevcHdr = v.family === "hevc" && (v.bitDepth === 10 || v.hdr);
    if (hevcHdr && (info.container === "mkv" || info.container === "webm")) {
      return `The video is ${v.label}${v.hdr ? ` ${v.hdr}` : ""}${v.bitDepth ? ` ${v.bitDepth}-bit` : ""} inside a Matroska container. Browsers only decode HEVC where the OS provides a hardware decoder, and then only from MP4 (hvc1/hev1) — in MKV the video decoder never starts, so the picture stays black. ${a ? `${a.label} audio is a mainstream codec, so the audio pipeline decodes it and keeps time: ` : ""}you hear the sound and see nothing. The file itself is fine — MPC-BE, VLC, a TV or any HEVC player shows it.`;
    }
    if (v.family === "hevc") return `HEVC (H.265) is not decoded by this browser. Chrome, Edge and Firefox only decode it where the OS offers a hardware decoder and only from MP4; Safari on recent Macs / iPhones decodes it.${a ? " The audio track uses a mainstream codec, which is why sound still plays." : ""}`;
    if (v.family === "encrypted") return "The video track is encrypted (DRM) and cannot be decoded by the browser.";
    return `This browser can't decode ${v.label}${v.profile ? ` ${v.profile}` : ""}${v.bitDepth ? ` ${v.bitDepth}-bit` : ""} from ${c || "this container"}. Convert the file to H.264 + AAC in MP4 (commands below) to preview it here.`;
  }
  function renderMediaInfo() {
    const body = $("mediaInfoBody");
    const info = state.videoInfo;
    if (!state.usingLocalVideo || !info) {
      body.innerHTML = `<div class="info-banner">${icon("info")}No video is loaded. Drop a video anywhere on the page, or use <strong>Scenes › Video</strong>.</div>`;
      return;
    }
    const a = info.assessment || assessMediaSupport(info);
    const v = info.video, au = info.audio;
    const badge = (s) => `<span class="cmp-status-pill ${s.status === "ok" ? "match" : s.status === "unsupported" ? "missing" : "diff"}">${s.status}</span>`;
    const verdict = (s, okText) => `${s.reason ? escapeHtml(s.reason) : okText}${s.note ? `<br>${escapeHtml(s.note)}` : ""}`;
    const colorText = v ? [COLOR_PRIMARIES[v.primaries], COLOR_TRANSFER[v.transfer], COLOR_MATRIX[v.matrix]].filter(Boolean).join(" · ") : "";
    const dims = v?.width ? `${v.width}×${v.height}${ratioLabel(v.width, v.height) ? ` (${ratioLabel(v.width, v.height)})` : ""}` : "unknown";
    const name = info.name.replace(/"/g, '\\"');
    const hdr = !!v && (v.transfer === 16 || v.transfer === 18 || v.transfer === 9);
    const chain = (pre) => (hdr ? `${pre}zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable,zscale=t=bt709:m=bt709:r=tv,format=yuv420p` : `${pre}format=yuv420p`);
    const remuxOk = a.hevcDecoder && (info.container === "mkv" || info.container === "webm");
    const cmds = [
      { label: "1 · Frame still for the preview (decodes one frame of this scene)", cmd: `ffmpeg -ss 00:10:00 -i "${name}" -map 0:v:0 -frames:v 1 ${hdr || v?.bitDepth === 10 ? `-vf "${chain("scale=1280:-2,")}" ` : ""}-q:v 3 frame.jpg`, note: "Grab the still at the scene you are timing, then load it with Scenes › Frame image." },
      { label: "2 · Lightweight H.264 copy of a 10-minute slice for this browser", cmd: `ffmpeg -ss 00:00:00 -t 00:10:00 -i "${name}" -map 0:v:0 -map 0:a:0 -vf "${chain("scale=-2:720,")}" -c:v libx264 -preset veryfast -crf 23 -c:a aac -b:a 160k -movflags +faststart preview.mp4`, note: "Edit -ss / -t to the part you are timing; a whole 3-hour 4K remux takes hours, a slice takes minutes. Load preview.mp4 with Scenes › Video." },
      ...(remuxOk ? [{ label: "3 · Lossless remux MKV → MP4 (no re-encode; works only with an HEVC decoder)", cmd: `ffmpeg -i "${name}" -map 0:v:0 -map 0:a:0 -c:v copy -tag:v hvc1 -c:a aac -b:a 160k "preview.mp4"`, note: "Keeps the original picture. The HEVC row above says whether this browser can decode HEVC." }] : [])
    ];
    body.innerHTML = `
      <div class="mi-head">
        <div class="mi-file">${icon("file")}<strong>${escapeHtml(info.name)}</strong><span class="muted">${formatBytes(info.sizeBytes)} · ${(info.container || "?").toUpperCase()}${info.durationMs ? ` · ${formatClockLong(info.durationMs)}` : ""}</span></div>
        ${info.muxingApp || info.writingApp ? `<div class="mi-apps">muxing app <code>${escapeHtml(info.muxingApp || "—")}</code> · writing app <code>${escapeHtml(info.writingApp || "—")}</code></div>` : ""}
      </div>
      <div class="info-banner ${state.videoTrackOk ? "ok" : "warn"}">${icon(state.videoTrackOk ? "check" : "alert")}${state.videoTrackOk ? "The video track decodes — picture and sound both play, subtitles stay in sync." : "This browser can't decode the picture. The sound keeps playing and the subtitles stay in sync — they preview over the scene still or a frame image."}</div>
      <table class="mi-table">
        <thead><tr><th></th><th>Track</th><th>In this browser</th></tr></thead>
        <tbody>
          ${v ? `<tr><th>Video</th><td><strong>${escapeHtml(v.label)}</strong>${v.profile ? ` <span class="muted">${escapeHtml(v.profile)}${v.level ? " " + escapeHtml(v.level) : ""}</span>` : ""}${v.bitDepth ? ` · ${v.bitDepth}-bit` : ""}${v.hdr ? ` · ${escapeHtml(v.hdr)}` : ""}<div class="mi-detail">${dims}${v.fps ? ` · ${v.fps} fps` : ""}${colorText ? `<br>${escapeHtml(colorText)}` : ""}${v.maxCll ? ` · MaxCLL ${v.maxCll} / MaxFALL ${v.maxFall || "?"}` : ""}<br><code>${escapeHtml(v.codecId)}</code></div></td><td>${badge(a.video)}<div class="mi-detail">${verdict(a.video, "Decodes in this browser.")}</div></td></tr>` : `<tr><th>Video</th><td colspan="2"><span class="muted">No video track found in the header.</span></td></tr>`}
          ${au ? `<tr><th>Audio</th><td><strong>${escapeHtml(au.label)}</strong><div class="mi-detail">${[au.channels ? `${au.channels} ch` : "", au.sampleRate ? `${au.sampleRate} Hz` : "", au.bitDepth ? `${au.bitDepth}-bit` : ""].filter(Boolean).join(" · ")}<br><code>${escapeHtml(au.codecId)}</code></div></td><td>${badge(a.audio)}<div class="mi-detail">${verdict(a.audio, "Decodes in this browser.")}</div></td></tr>` : ""}
        </tbody>
      </table>
      ${!state.videoTrackOk ? `<h3 class="mi-h">Why the picture is black while the sound works</h3><p class="prose mi-p">${escapeHtml(explainUnsupported(info))}</p>` : ""}
      <h3 class="mi-h">Fixes with FFmpeg</h3>
      <p class="prose mi-p muted">Run these in a terminal with <a href="https://ffmpeg.org/download.html" target="_blank" rel="noopener">FFmpeg</a> installed. The slice conversion keeps the original timing, so the subtitle file matches it 1:1.</p>
      <div class="ffmpeg-helper">
        ${cmds.map((c, i) => `<div class="ffmpeg-cmd-block"><label>${escapeHtml(c.label)}</label><div class="ffmpeg-cmd-row"><code>${escapeHtml(c.cmd)}</code><button class="btn btn-xs btn-secondary" data-copy-idx="${i}" title="Copy command">${icon("copy")}Copy</button></div><div class="field-hint">${escapeHtml(c.note)}</div></div>`).join("")}
      </div>
    `;
    body.querySelectorAll("[data-copy-idx]").forEach((b) => b.addEventListener("click", () => copyText(cmds[Number(b.dataset.copyIdx)].cmd, "FFmpeg command copied")));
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
      note.innerHTML = "Plain <code>.SRT</code> keeps text and direction marks but cannot carry font, outline, shadow or position styling.";
      content = generateSRT(cues, { rtl: state.activeStyle.rtl !== false });
      selfCheck.classList.add("hidden");
    } else if (fmt === "vtt") {
      ext = "vtt";
      note.className = "info-banner";
      note.innerHTML = "WebVTT format for HTML5 web players (direction marks kept).";
      content = generateVTT(cues, { rtl: state.activeStyle.rtl !== false });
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
    $("exportSrtRow").classList.toggle("hidden", fmt !== "srt");
    const assOnly = fmt !== "ass";
    $("exportPlayerRow").classList.toggle("hidden", assOnly);
    $("exportEmbedFontRow").classList.toggle("hidden", assOnly);
    // Font substitution warning: a non-standard font that is neither installed nor embedded gets replaced by the player
    const fontNote = $("exportFontNote");
    if (fmt === "ass") {
      const fontName = state.activeStyle.fontName;
      const key = fontName.toLowerCase();
      const meta = CURATED_FONTS.find((f) => f.name.toLowerCase() === key);
      const uploaded = state.localPreviewFonts.some((f) => f.name.toLowerCase() === key && f.bytes);
      const risky = meta?.source !== "windows" && !$("exportEmbedFont")?.checked;
      fontNote.classList.toggle("hidden", !risky);
      if (risky) fontNote.innerHTML = `${icon("alert")}<strong>${escapeHtml(fontName)}</strong> is not a standard Windows font. ${uploaded ? "Tick <strong>Embed uploaded font</strong> above to carry it inside the .ass, or" : "Upload its .TTF/.OTF in the Fonts tab and embed it, or"} install it on the playback PC — otherwise MPC-BE / VLC substitute a different font.`;
    } else fontNote.classList.add("hidden");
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
    const withBom = state.exportFormat === "ass" || (state.exportFormat === "srt" && $("exportSrtBom")?.checked !== false);
    downloadTextFile(name, withBom ? "\uFEFF" + raw : raw, "text/plain;charset=utf-8");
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
    if (file.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(lower)) {
      // A dropped still: the frame stand-in for a video the browser can't decode, otherwise a custom scene
      if (state.usingLocalVideo && !state.videoTrackOk) loadBackdropImage(file); else setCustomScene(file);
      return;
    }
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
    const real = snippet === "\\u200F" ? RLM : snippet;
    textarea.focus();
    armTextEdit("programmatic", "Insert text");   // snapshot before the change so Ctrl+Z restores it
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? textarea.value.length;
    textarea.setRangeText(real, start, end, "end");
    const cursor = start + (real.length === 2 && (real === "«»" || real === '""' || real === "()") ? 1 : real.length);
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
  function openShortcuts() { openModal("shortcutsModal", renderShortcutsModal); }
  function renderShortcutsModal(focusSid, focusSlot) {
    const grid = $("shortcutsGrid"), q = ($("shortcutFilter").value || "").trim().toLowerCase();
    grid.innerHTML = "";
    const cats = [];
    SHORTCUTS.forEach((sc) => {
      if (q && !`${sc.label} ${sc.cat} ${sc._keys.join(" ")}`.toLowerCase().includes(q)) return;
      let c = cats.find((x) => x.name === sc.cat);
      if (!c) { c = { name: sc.cat, items: [] }; cats.push(c); }
      c.items.push(sc);
    });
    if (!cats.length) grid.innerHTML = `<div class="shortcuts-empty">No action matches “${escapeHtml(q)}”.</div>`;
    cats.forEach((c) => {
      const col = document.createElement("div");
      col.className = "shortcut-col";
      col.innerHTML = `<h3>${escapeHtml(c.name)}</h3>` + c.items.map(shortcutRowHtml).join("");
      grid.appendChild(col);
    });
    $("shortcutModifiedNote").textContent = Object.keys(state.shortcutOverrides).length ? `${Object.keys(state.shortcutOverrides).length} changed` : "";
    $("shortcutModifiedNote").classList.toggle("on", Object.keys(state.shortcutOverrides).length > 0);
    if (focusSid) grid.querySelector(`[data-sid="${focusSid}"][data-slot="${focusSlot}"]`)?.focus();
  }
  function shortcutRowHtml(sc) {
    const modified = JSON.stringify(sc._keys) !== JSON.stringify(sc.keys);
    const buttons = [];
    for (let i = 0; i < Math.min(sc._keys.length + 1, 3); i++) {
      const has = !!sc._keys[i];
      buttons.push(`<button type="button" class="kbd-btn${has ? "" : " empty"}" data-sid="${sc.id}" data-slot="${i}" title="${has ? "Click, then press new keys" : "Add another shortcut"}">${escapeHtml(has ? bindingLabel(sc._bindings[i]) : "+")}</button>`);
    }
    return `<div class="shortcut-row${modified ? " modified" : ""}" data-sid="${sc.id}"><span class="shortcut-label">${escapeHtml(sc.label)}</span><span class="shortcut-keys">${buttons.join("")}${modified ? `<button type="button" class="btn btn-icon btn-xs shortcut-reset" data-reset-sid="${sc.id}" title="Back to default: ${escapeHtml(sc.keys.map(bindingLabel2).join(", "))}">${icon("undo")}</button>` : ""}</span></div>`;
  }
  const MODIFIER_KEYS = new Set(["Control", "Shift", "Alt", "AltGraph", "Meta", "OS", "CapsLock", "NumLock", "ScrollLock", "Symbol", "SymbolLock", "Hyper", "Super", "Fn", "FnLock", "Dead", "Unidentified", "Process", "Compose", "Convert", "NonConvert"]);
  const KEY_WORDS = { ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓" };
  const isLetterKey = (k) => /^[a-z]$/.test(k);
  function eventKey(e) {
    if (e.code === "Space" || e.key === " " || e.key === "Spacebar") return "Space";
    if (e.key === "+") return "Plus";
    const k = e.key || "";
    return k.length === 1 ? k.toLowerCase() : k;
  }
  function parseBinding(str) {
    const parts = String(str || "").split("+");
    const key = parts.pop();
    const b = { key: key === "Plus" ? "+" : key.length === 1 ? key.toLowerCase() : key, ctrl: false, alt: false, shift: false };   // single characters are case-insensitive
    parts.forEach((p) => { if (p === "Ctrl" || p === "Meta") b.ctrl = true; else if (p === "Alt") b.alt = true; else if (p === "Shift") b.shift = true; });
    return b;
  }
  function eventToBinding(e) {
    const key = eventKey(e), parts = [];
    if (e.ctrlKey || e.metaKey) parts.push("Ctrl");
    if (e.altKey) parts.push("Alt");
    if (e.shiftKey && (key.length > 1 || isLetterKey(key))) parts.push("Shift");
    parts.push(key === "+" ? "Plus" : key);
    return parts.join("+");
  }
  function bindingLabel(b) {
    const parts = [];
    if (b.ctrl) parts.push("Ctrl");
    if (b.alt) parts.push("Alt");
    if (b.shift) parts.push("Shift");
    parts.push(KEY_WORDS[b.key] || (isLetterKey(b.key) ? b.key.toUpperCase() : b.key));
    return parts.join(" + ");
  }
  const bindingLabel2 = (str) => bindingLabel(parseBinding(str));
  function bindingMatches(b, e) {
    if (!b || !b.key) return false;
    const key = eventKey(e);
    // Letters also match by physical key, so Latin letter shortcuts keep working on Arabic and other layouts
    const sameKey = key === b.key || (isLetterKey(b.key) && e.code === "Key" + b.key.toUpperCase() && !/^[a-z0-9]$/i.test(e.key || ""));
    if (!sameKey) return false;
    if ((e.ctrlKey || e.metaKey) !== b.ctrl || e.altKey !== b.alt) return false;
    return b.key.length > 1 || isLetterKey(b.key) ? e.shiftKey === b.shift : true;   // for other characters the character carries its shift state ("?" is Shift+/ on many layouts)
  }
  SHORTCUTS = [
    { id: "play", cat: "Playback", label: "Play / pause preview", scope: "main", keys: ["Space"], run: (e) => { if ((e.target.tagName || "").toLowerCase() === "button") document.activeElement.blur(); togglePlay(); } },
    { id: "seekBack", cat: "Playback", label: "Seek back 2 s", scope: "main", keys: ["ArrowLeft"], run: () => seekToMs(state.currentTimeMs - 2000) },
    { id: "seekFwd", cat: "Playback", label: "Seek forward 2 s", scope: "main", keys: ["ArrowRight"], run: () => seekToMs(state.currentTimeMs + 2000) },
    { id: "firstCue", cat: "Playback", label: "Jump to first cue", scope: "main", keys: ["Home"], run: () => jumpToEdge(false) },
    { id: "lastCue", cat: "Playback", label: "Jump to last cue", scope: "main", keys: ["End"], run: () => jumpToEdge(true) },
    { id: "pagePrev", cat: "Playback", label: "Previous timeline page", scope: "main", keys: ["PageUp"], run: () => { if (state.currentPage > 0) { state.currentPage--; renderTimeline(); } } },
    { id: "pageNext", cat: "Playback", label: "Next timeline page", scope: "main", keys: ["PageDown"], run: () => { state.currentPage++; renderTimeline(); } },
    { id: "loop", cat: "Playback", label: "Loop the selected cue", scope: "main", keys: ["l"], run: toggleLoop },
    { id: "cinema", cat: "Playback", label: "Cinema view", scope: "main", keys: ["c"], run: toggleCinema },
    { id: "fullscreen", cat: "Playback", label: "Fullscreen preview", scope: "main", keys: ["f"], run: toggleFullscreen },
    { id: "prevCue", cat: "Cue editing", label: "Previous cue", scope: "main", keys: ["ArrowUp", "Alt+ArrowLeft", "k"], run: () => stepCue(-1) },
    { id: "nextCue", cat: "Cue editing", label: "Next cue", scope: "main", keys: ["ArrowDown", "Alt+ArrowRight", "j"], run: () => stepCue(1) },
    { id: "setIn", cat: "Cue editing", label: "Set cue start at the playhead", scope: "main", keys: ["i"], run: () => setCueBoundary("in") },
    { id: "setOut", cat: "Cue editing", label: "Set cue end at the playhead", scope: "main", keys: ["o"], run: () => setCueBoundary("out") },
    { id: "nudgeBack", cat: "Cue editing", label: "Nudge the cue 50 ms earlier", scope: "main", keys: ["Shift+ArrowLeft"], run: () => nudgeCue(-50) },
    { id: "nudgeFwd", cat: "Cue editing", label: "Nudge the cue 50 ms later", scope: "main", keys: ["Shift+ArrowRight"], run: () => nudgeCue(50) },
    { id: "duplicate", cat: "Cue editing", label: "Duplicate the cue", scope: "editor", keys: ["Ctrl+D"], run: duplicateCue },
    { id: "deleteCue", cat: "Cue editing", label: "Delete the cue", scope: "main", keys: ["Delete", "Backspace"], run: deleteCue },
    { id: "split", cat: "Cue editing", label: "Split into two balanced lines", scope: "editor", keys: ["Ctrl+Enter"], run: () => $("btnSplitTwoLines").click() },
    { id: "search", cat: "Cue editing", label: "Search cues", scope: "main", keys: ["/"], run: focusSearch },
    { id: "find", cat: "Cue editing", label: "Search cues (also while typing)", scope: "editor", keys: ["Ctrl+F"], run: focusSearch },
    { id: "undo", cat: "Cue editing", label: "Undo", scope: "editor", keys: ["Ctrl+Z"], run: undo },
    { id: "redo", cat: "Cue editing", label: "Redo", scope: "editor", keys: ["Ctrl+Shift+Z", "Ctrl+Y"], run: redo },
    { id: "palette", cat: "Workspace", label: "Command palette", scope: "global", keys: ["Ctrl+K"], run: () => ($("cmdPaletteModal").classList.contains("hidden") ? openCmdPalette() : $("cmdPaletteModal").classList.add("hidden")) },
    { id: "export", cat: "Workspace", label: "Export", scope: "global", keys: ["Ctrl+S"], run: () => openExportModal("ass") },
    { id: "replace", cat: "Workspace", label: "Find & replace", scope: "global", keys: ["Ctrl+H"], run: openReplace },
    { id: "toggleLeft", cat: "Workspace", label: "Hide / show the Library / Style panel", scope: "main", keys: ["["], run: () => toggleSidebar("left") },
    { id: "toggleRight", cat: "Workspace", label: "Hide / show the inspector panel", scope: "main", keys: ["]"], run: () => toggleSidebar("right") },
    { id: "help", cat: "Workspace", label: "This shortcuts guide", scope: "main", keys: ["?"], run: openShortcuts }
  ];
  function loadShortcutOverrides() {
    state.shortcutOverrides = loadJson(LS.prefs, "shortcuts", {}) || {};
    refreshShortcutBindings();
  }
  function refreshShortcutBindings() {
    const o = state.shortcutOverrides || {};
    SHORTCUTS.forEach((sc) => {
      const keys = Object.prototype.hasOwnProperty.call(o, sc.id) ? o[sc.id] : sc.keys;
      sc._keys = Array.isArray(keys) ? keys.filter((k) => typeof k === "string" && k) : [];
      sc._bindings = sc._keys.map(parseBinding);
    });
    applyShortcutTooltips();
    updateUndoRedoButtons();
  }
  function saveShortcutOverrides() {
    saveJson(LS.prefs, "shortcuts", state.shortcutOverrides);
    refreshShortcutBindings();
  }
  function setShortcutKeys(sc, keys) {
    if (keys.length === sc.keys.length && keys.every((k, i) => k === sc.keys[i])) delete state.shortcutOverrides[sc.id];
    else state.shortcutOverrides[sc.id] = keys;
  }
  function assignShortcut(sc, keys) {
    const moved = [];
    keys.forEach((str) => SHORTCUTS.forEach((other) => {
      if (other.id === sc.id || !other._keys.includes(str)) return;
      setShortcutKeys(other, other._keys.filter((k) => k !== str));
      moved.push(`${bindingLabel2(str)} taken from “${other.label}”`);
    }));
    setShortcutKeys(sc, keys);
    saveShortcutOverrides();
    return moved;
  }
  function startKeyCapture(sid, slot, btn) {
    state.keyCapture = { sid, slot, btn };
    btn.classList.add("capturing");
    btn.textContent = "Press keys…";
  }
  function onCaptureKey(e) {
    const cap = state.keyCapture;
    if (!cap) return;
    e.preventDefault(); e.stopPropagation();
    const sc = SHORTCUTS.find((s) => s.id === cap.sid);
    if (!sc || e.key === "Escape") { state.keyCapture = null; renderShortcutsModal(cap.sid, cap.slot); return; }
    if (e.key === "Tab") return;
    if ((e.key === "Backspace" || e.key === "Delete") && !e.ctrlKey && !e.metaKey && !e.altKey) {
      state.keyCapture = null;
      assignShortcut(sc, sc._keys.filter((_, i) => i !== cap.slot));
      renderShortcutsModal(cap.sid, cap.slot);
      showToast(`${sc.label}: shortcut removed`, "info", 1400);
      return;
    }
    if (MODIFIER_KEYS.has(e.key) || !e.key) return;   // wait until the whole combination is pressed
    state.keyCapture = null;
    const keys = sc._keys.slice();
    keys[cap.slot] = eventToBinding(e);
    const moved = assignShortcut(sc, keys.filter(Boolean));
    renderShortcutsModal(cap.sid, cap.slot);
    showToast(moved.length ? moved.join(" · ") : `${sc.label}: ${bindingLabel(parseBinding(keys[cap.slot]))}`, "ok", 2400);
  }
  function shortcutHint(id) {
    const sc = SHORTCUTS.find((s) => s.id === id);
    return sc && sc._bindings && sc._bindings.length ? ` (${bindingLabel(sc._bindings[0])})` : "";
  }
  function applyShortcutTooltips() {
    document.querySelectorAll("[data-shortcut]").forEach((el) => {
      const hint = shortcutHint(el.dataset.shortcut);
      const base = el.dataset.baseTitle ?? (el.dataset.baseTitle = el.title.replace(/\s*\([^()]*\)$/, ""));
      el.title = base + hint;
      const label = el.getAttribute("aria-label");
      if (label) el.setAttribute("aria-label", (el.dataset.baseLabel ?? (el.dataset.baseLabel = label.replace(/\s*\([^()]*\)$/, ""))) + hint);
    });
  }
  // scopes: "global" runs even while typing in an input · "editor" everywhere except single-line inputs ·
  // "main" only when no modal is open. The compare grid keeps its own keys.
  function runShortcut(e, scopes) {
    if (e.isComposing) return false;
    for (const sc of SHORTCUTS) {
      if (!scopes.includes(sc.scope)) continue;
      if ((sc._bindings || []).some((b) => bindingMatches(b, e))) {
        e.preventDefault(); e.stopPropagation();
        sc.run(e);
        return true;
      }
    }
    return false;
  }
  function focusSearch() { $("searchCueInput").focus(); $("searchCueInput").select(); }

  // ------------------------------------------------------------------------
  // ------------------------------------------------------------------------
  // 21b. Strip & Clean: one reviewed pass that removes direction marks, hidden characters, tags, captions,
  //      speaker labels and credits. Every change is computed and previewed before anything is applied.
  // ------------------------------------------------------------------------
  const STRIP_DEFAULTS = { marks: true, zeroWidth: true, tashkeel: false, tags: true, entities: true, symbols: false, speaker: false, brackets: false, bracketsMode: "inner", credits: true, merge: false, tidy: true, punct: false };
  const STRIP_ORDER = ["marks", "zeroWidth", "tashkeel", "tags", "entities", "symbols", "speaker", "brackets", "tidy", "punct"];   // line rules, in this order
  const STRIP_LABELS = { marks: "Direction marks", zeroWidth: "Hidden characters", tashkeel: "Tashkeel", tags: "Tags", entities: "Entities", symbols: "Symbols", speaker: "Labels", brackets: "Captions", credits: "Credits", merge: "Lines merged", tidy: "Spaces", punct: "Punctuation" };
  const AR_CHAR_RE = /[\u0620-\u064A\u0660-\u0669\u066E-\u06D3\u06F0-\u06F9\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFC]/;
  const WHOLE_BRACKET_RE = /^\s*(?:[-–—]\s*)?(?:\[([^\[\]]{1,80})\]|\(([^()]{1,80})\))\s*[.!?…]*\s*$/;
  // NAME:, NAME (V.O.):, Two Capitalized Words:, 12:, or one Arabic word that is not a speech verb
  const SPEAKER_RE = /^\s*(?:[-–—]\s*)?(?:[A-Z][A-Z0-9'.&/-]{1,20}|[A-Z][a-z]+(?:[ '-][A-Z][a-z]+){1,2}|([\u0621-\u064A]{2,14})|\d{1,2}(?=\s*:\s+\S))(?:\s*\([^()]{1,30}\))?\s*:\s*/;
  const SPEECH_VERBS = new Set(["قال", "قالت", "يقول", "تقول", "قالوا", "قائل", "قائلة"]);
  const CREDIT_RES = [
    /(?:https?:\/\/|www\.)\S+/i,
    /\b(?:[a-z0-9-]+\.)+(?:com|net|org|io|me|tv|co|info|xyz|cc)\b/i,
    /\b(?:instagram|telegram|t\.me\/|facebook|whatsapp|youtube|youtu\.be|discord|tiktok|twitter|dailymotion|opensubtitles|subscene)\b/i,
    /\b(?:subtitles?|translation|translated|sync(?:ed)?|timing|timings|captions?|ripped)\s*(?:by|made by|done by|from)\b/i,
    /(?:ترجم[ةه]|تُرجم|تترجم|توقيت|مزامنة|إعداد|اعداد|ضبط|تعديل|مراجعة)\s*(?:بواسطة|by|من|لـ|للـ|ـ|:|：)/i,
    /(?:بواسطة|by)\s*(?:فريق|موقع|منتدى|مجموعة|مدونة)/i,
    /اشترك|الاشتراك|فعل الجرس|ادعمنا|ادعم القناة|تابعونا|تابعنا|قناتنا|للمشاهدة فقط|حصريا?\s*(?:على|في)/,
    /\benjoy the (?:movie|film|show)\b/i
  ];
  const entityDecoder = document.createElement("textarea");
  const STRIP_RULES = {
    marks: (t) => t.replace(BIDI_CONTROLS_RE, ""),
    zeroWidth: (t) => t.replace(/[\u200B-\u200D\u2060-\u2064\u2065\uFEFF\u0640\u180E]/g, ""),
    tashkeel: (t) => t.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08D9\u08E2]/g, ""),
    tags: (t) => t.replace(/\{\\[^}]*\}/g, "").replace(/\\[Nnh]/g, " ").replace(/<br\s*\/?>/gi, " ").replace(/<\/?[a-zA-Z][^<>]*>/g, ""),
    entities: (t) => (/&#?[a-zA-Z0-9#]+;/.test(t) ? (entityDecoder.innerHTML = t, entityDecoder.value) : t),
    symbols: (t) => t.replace(/[\u2190-\u21FF\u2600-\u27BF\u2B00-\u2BFF\uFE0F]|[\uD83C-\uDBFF][\uDC00-\uDFFF]/g, ""),
    speaker: (t) => { const m = SPEAKER_RE.exec(t); return m && !(m[1] && SPEECH_VERBS.has(m[1])) ? t.slice(0, m.index) + t.slice(m.index + m[0].length) : t; },
    brackets: (t, opts) => { const m = WHOLE_BRACKET_RE.exec(t); return m ? (opts.bracketsMode === "whole" ? null : (m[1] ?? m[2]).trim()) : t; },
    tidy: (t) => t.replace(/[ \t]{2,}/g, " ").replace(/[ \t]+([.,،;؛:!?؟…]+)/g, "$1").replace(/([,;،؛!؟?])(?=[A-Za-z\u0620-\u064A])/g, "$1 ").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").replace(/\s+([»”])/g, "$1").replace(/([«“])\s+/g, "$1").trim(),
    punct: (t) => {
      if (!AR_CHAR_RE.test(t)) return t;
      let s = t.replace(/\.{3,}/g, "…").replace(/(\d),(\d)/g, "$1،$2");
      s = s.replace(/,/g, (ch, i) => (AR_CHAR_RE.test(s[i - 1] || "") || AR_CHAR_RE.test(s[i + 1] || "")) ? "،" : ch);
      return s.replace(/[;?]/g, (ch, i) => (AR_CHAR_RE.test(s[i - 1] || "") || AR_CHAR_RE.test(s[i + 1] || "")) ? (ch === "?" ? "؟" : "؛") : ch);
    }
  };
  const isCreditText = (t) => CREDIT_RES.some((re) => re.test(t));
  const linesKey = (lines) => lines.map((l) => l.text).join("\n");

  // → null (no change) | { lines, notes:Set } | { remove:true, notes, emptied? }
  function stripCue(cue, opts) {
    const before = linesKey(cue.lines || []);
    if (opts.credits && before.split("\n").some(isCreditText)) return { remove: true, notes: new Set(["credits"]) };
    const notes = new Set();
    const out = [];
    let droppedLines = 0;
    for (const ln of cue.lines || []) {
      let text = ln.text || "", dropped = false;
      for (const id of STRIP_ORDER) {
        if (!opts[id]) continue;
        const next = STRIP_RULES[id](text, opts);
        if (next === null) { dropped = true; notes.add(id); break; }
        if (next !== text) { text = next; notes.add(id); }
      }
      if (!dropped) out.push({ text, role: ln.role }); else droppedLines++;
    }
    if (opts.merge && out.length > 2) {
      const words = out.map((l) => l.text.trim()).join(" ").split(/\s+/).filter(Boolean);
      const mid = Math.ceil(words.length / 2);
      out.splice(0, out.length, { text: words.slice(0, mid).join(" "), role: "dialogue" }, { text: words.slice(mid).join(" "), role: "dialogue" });
      notes.add("merge");
    }
    const after = linesKey(out);
    if (!after.trim()) return { remove: true, notes, emptied: true, captionsOnly: droppedLines > 0 };
    return after === before ? null : { lines: out, notes };
  }
  function computeStripPlan(opts) {
    const byRule = {}, items = [], preview = [];
    let changed = 0, removed = 0;
    state.cues.forEach((cue, i) => {
      const p = stripCue(cue, opts);
      items.push(p);
      if (!p) return;
      changed++;
      if (p.remove) removed++;
      p.notes.forEach((id) => { byRule[id] = (byRule[id] || 0) + 1; });
      if (preview.length < 80) preview.push({ i, id: cue.id, before: linesKey(cue.lines), after: p.lines ? linesKey(p.lines) : "", removed: !!p.remove, captionsOnly: !!p.captionsOnly, notes: [...p.notes] });
    });
    return { items, byRule, preview, changed, removed };
  }
  function readStripOpts() {
    const opts = { ...loadJson(LS.prefs, "strip", STRIP_DEFAULTS) };
    delete opts.enabled;
    return opts;
  }
  function syncStripControls(opts) {
    document.querySelectorAll("[data-strip]").forEach((cb) => { cb.checked = !!opts[cb.dataset.strip]; });
    document.querySelectorAll("[name=stripBracketsMode]").forEach((r) => { r.checked = r.value === opts.bracketsMode; });
  }
  let stripComputeTimer = 0;
  function refreshStripPreview() {
    clearTimeout(stripComputeTimer);
    stripComputeTimer = setTimeout(updateStripPlan, 90);
  }
  function updateStripPlan() {
    const opts = state.stripOpts;
    state.stripPlan = computeStripPlan(opts);
    const plan = state.stripPlan, sum = $("stripSummary"), list = $("stripList");
    const chips = Object.keys(plan.byRule).map((id) => `<span class="strip-chip">${STRIP_LABELS[id] || id} <b>${plan.byRule[id]}</b></span>`).join("");
    sum.innerHTML = plan.changed
      ? `<strong>${plan.changed}</strong> of ${state.cues.length} cues change${plan.removed ? ` · <strong>${plan.removed}</strong> removed` : ""}<div class="strip-chips">${chips}</div>`
      : `<strong>Nothing to change</strong> with these options.<div class="strip-hint">${state.cues.length ? "Tick more options on the left." : "Import a subtitle first."}</div>`;
    list.innerHTML = plan.preview.map((p) => `
      <div class="strip-item${p.removed ? " removed" : ""}" data-cue="${p.id}" title="Click to open this cue">
        <span class="strip-idx">${p.i + 1}</span>
        <div class="strip-texts">
          <div class="strip-before" dir="auto">${escapeHtml(p.before)}</div>
          <div class="strip-after" dir="auto">${p.removed ? (p.notes.includes("credits") ? "credit / ad line — cue removed" : p.captionsOnly ? "caption-only cue — removed" : "empty after stripping — cue removed") : escapeHtml(p.after)}</div>
        </div>
        <span class="strip-notes">${p.notes.map((n) => `<i>${STRIP_LABELS[n] || n}</i>`).join("")}</span>
      </div>`).join("") + (plan.changed > plan.preview.length ? `<div class="strip-more">… and ${plan.changed - plan.preview.length} more</div>` : "");
    document.querySelectorAll("[data-strip-count]").forEach((el) => { const n = plan.byRule[el.dataset.stripCount]; el.textContent = n ? String(n) : ""; el.classList.toggle("on", !!n); });
    $("btnApplyStrip").disabled = !plan.changed;
    $("btnApplyStrip").textContent = plan.changed ? `Apply to ${plan.changed} cue${plan.changed > 1 ? "s" : ""}` : "Apply";
  }
  function onStripOptionChange() {
    const opts = readStripOpts();
    document.querySelectorAll("[data-strip]").forEach((cb) => { opts[cb.dataset.strip] = cb.checked; });
    opts.bracketsMode = (document.querySelector("[name=stripBracketsMode]:checked") || {}).value || "inner";
    state.stripOpts = opts;
    saveJson(LS.prefs, "strip", opts);
    refreshStripPreview();
  }
  function openStrip() {
    if (!state.cues.length) return showToast("Import a subtitle first", "warn");
    state.stripOpts = readStripOpts();
    syncStripControls(state.stripOpts);
    updateStripPlan();
    openModal("stripModal");
  }
  function applyStrip() {
    const plan = state.stripPlan;
    if (!plan || !plan.changed) return;
    pushCueHistory("Strip & Clean");
    const keep = [];
    state.cues.forEach((c, i) => {
      const p = plan.items[i];
      if (p && p.remove) return;
      if (p && p.lines) c.lines = p.lines.map((l) => ({ ...l }));
      keep.push(c);
    });
    state.cues = keep;
    planCache.clear();
    if (!state.cues.find((c) => c.id === state.selectedCueId)) state.selectedCueId = state.cues[0]?.id || null;
    $("stripModal").classList.add("hidden");
    refreshCues();
    showToast(`${plan.changed} cue${plan.changed > 1 ? "s" : ""} cleaned · ${plan.removed} removed`, "ok", 5000, { title: "Strip & Clean", action: { label: "Undo", run: undo } });
  }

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
    $("btnOpenStrip").addEventListener("click", openStrip);
    document.querySelectorAll("[data-strip]").forEach((cb) => cb.addEventListener("change", onStripOptionChange));
    document.querySelectorAll("[name=stripBracketsMode]").forEach((r) => r.addEventListener("change", onStripOptionChange));
    $("btnApplyStrip").addEventListener("click", applyStrip);
    $("btnStripMarksOnly").addEventListener("click", () => { $("stripModal").classList.add("hidden"); removeAllDirectionMarks(); });
    $("stripList").addEventListener("click", (e) => {
      const row = e.target.closest("[data-cue]");
      if (row) { $("stripModal").classList.add("hidden"); selectCue(row.dataset.cue, { seek: false }); }
    });
    $("btnUndo").addEventListener("click", undo);
    $("btnRedo").addEventListener("click", redo);
    // Panel headers hide a sidebar; the slim rail left behind brings it back
    $("btnHideLeft").addEventListener("click", () => toggleSidebar("left"));
    $("btnHideRight").addEventListener("click", () => toggleSidebar("right"));
    $("btnShowLeft").addEventListener("click", () => toggleSidebar("left"));
    $("btnShowRight").addEventListener("click", () => toggleSidebar("right"));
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
      if (state.compareFiles.length && await confirmDialog("Clear comparison", "Remove all files from the comparison (edits and taken lines are discarded)?", "Clear", true)) {
        Object.assign(state, { compareFiles: [], cmpBaseId: null, cmpBaseSnapshot: null, cmpFocusKey: null, cmpFocusFi: 0, cmpView: null, cmpSearch: "" });
        $("cmpSearchInput").value = "";
        renderCompareTab();
      }
    });
    $("btnCmpLoadBase").addEventListener("click", () => { const base = state.compareFiles[cmpBaseIndex()]; if (base) loadCompareFileIntoStudio(base); });
    $("btnCmpRevertBase").addEventListener("click", cmpRevertBase);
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
    const retryLibass = () => { state.libassAutoFailed = false; tryInitLibass(true); };
    $("btnTryLibass").addEventListener("click", retryLibass);
    $("rendererBadge").addEventListener("click", () => { if (state.rendererMode !== "libass") retryLibass(); });
    $("btnAbCompare").addEventListener("click", () => {
      state.abEnabled = !state.abEnabled;
      $("btnAbCompare").classList.toggle("active", state.abEnabled);
      $("btnAbCompare").setAttribute("aria-pressed", String(state.abEnabled));
      syncAbLayerVisibility(); renderCssOverlayPreview();
      if (state.abEnabled) showToast("A/B Split on — drag the gold divider to compare", "info");
    });
    $("btnSnapshotA").addEventListener("click", () => {
      state.snapshotA = cloneStyle(state.activeStyle);
      scheduleSave(); renderCssOverlayPreview();
      showToast("Captured current style as Snapshot A", "ok");
    });
    $("btnToggleSafeArea").addEventListener("click", () => {
      const hidden = $("safeGuides").classList.toggle("hidden");
      $("btnToggleSafeArea").setAttribute("aria-pressed", String(!hidden));
    });
    $("aspectSelect").addEventListener("change", (e) => { state.aspectOverride = e.target.value; updateVideoRectOverlay(); });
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
      $("btnMute").setAttribute("aria-pressed", String(state.muted));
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
    $("btnUploadImage").addEventListener("click", () => $("fileUploadImage").click());
    $("fileUploadImage").addEventListener("change", (e) => { if (e.target.files[0]) setCustomScene(e.target.files[0]); e.target.value = ""; });
    $("btnClearVideo").addEventListener("click", clearLocalVideo);
    $("btnVideoInfo").addEventListener("click", openMediaInfo);
    $("btnVideoCapture").addEventListener("click", () => captureVideoFrame());
    $("btnVideoFrame").addEventListener("click", () => $("fileBackdropImage").click());
    $("fileBackdropImage").addEventListener("change", (e) => { loadBackdropImage(e.target.files[0]); e.target.value = ""; });
    $("videoPill").addEventListener("click", openMediaInfo);
    $("btnNoticeInfo").addEventListener("click", openMediaInfo);
    $("btnNoticeFrame").addEventListener("click", () => $("fileBackdropImage").click());
    $("btnNoticeDismiss").addEventListener("click", () => { state.videoNoticeDismissed = true; syncVideoNotice(); });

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
      selectCue(nc.id); renderTimeline(); schedulePreviewRender();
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
      undoable("Merge", "Merged with the next cue");
    });
    $("btnSortCues").addEventListener("click", () => { pushCueHistory("Sort cues"); state.cues.sort((a, b) => a.startMs - b.startMs); refreshCues(); undoable("Sort", "Sorted all cues by start time"); });
    $("btnSnapEnd").addEventListener("click", () => {
      const idx = state.cues.findIndex((c) => c.id === state.selectedCueId);
      if (idx === -1 || idx >= state.cues.length - 1) return showToast("No next cue to snap to.", "warn");
      pushCueHistory("Snap end");
      const cur = state.cues[idx], next = state.cues[idx + 1];
      cur.endMs = Math.max(cur.startMs + 250, next.startMs - 80);
      refreshCues();
      undoable("Snap", "Snapped cue end to next cue (−80 ms)");
    });
    $("btnDuplicateCue").addEventListener("click", duplicateCue);
    $("btnDeleteCue").addEventListener("click", deleteCue);
    $("btnPrevPage").addEventListener("click", () => { state.currentPage--; renderTimeline(); });
    $("btnNextPage").addEventListener("click", () => { state.currentPage++; renderTimeline(); });

    // Cue editor: each text change is recorded for undo (recordTextEdit), and Ctrl+Z / Ctrl+Y / Ctrl+D / Ctrl+F reach
    // the app's history while the textarea is focused instead of the textarea's native one, which the insert
    // buttons reset.
    const editTa = $("editCueText");
    editTa.addEventListener("blur", () => { state.textSession = false; });
    let composing = false;
    editTa.addEventListener("compositionstart", () => { composing = true; recordTextEdit("composition"); });
    editTa.addEventListener("compositionend", () => { composing = false; });
    editTa.addEventListener("beforeinput", (e) => {
      if (e.inputType === "historyUndo") { e.preventDefault(); undo(); return; }
      if (e.inputType === "historyRedo") { e.preventDefault(); redo(); return; }
      if (!composing && !e.isComposing) recordTextEdit(e.inputType);
    });
    editTa.addEventListener("input", (e) => {
      // beforeinput (and every programmatic edit) records first; an edit that reaches here unrecorded is captured now,
      // while cue.lines still holds the text before the change
      const live = composing || e.isComposing;
      if (!state.textEditPending && !live) recordTextEdit("insertText");
      state.textEditPending = live;
      onCueTextChanged();
      const top = state.undoStack[state.undoStack.length - 1];
      if (top && top.kind === "text" && top.cueId === (state.selectedCueId ?? state.cues[0]?.id)) top.afterSel = selectionOf(editTa);
    });
    editTa.addEventListener("keydown", (e) => { if (!e.isComposing) runShortcut(e, ["global", "editor"]); });
    // Shortcuts window: click a key to rebind it; a key used by another action moves to this one
    $("shortcutFilter").addEventListener("input", () => renderShortcutsModal());
    $("btnResetShortcuts").addEventListener("click", () => {
      state.shortcutOverrides = {}; saveShortcutOverrides(); renderShortcutsModal();
      showToast("Keyboard shortcuts reset to defaults", "ok");
    });
    $("shortcutsGrid").addEventListener("click", (e) => {
      const slot = e.target.closest("[data-slot]");
      if (slot) { startKeyCapture(slot.dataset.sid, Number(slot.dataset.slot), slot); return; }
      const reset = e.target.closest("[data-reset-sid]");
      const sc = reset && SHORTCUTS.find((x) => x.id === reset.dataset.resetSid);
      if (sc) { delete state.shortcutOverrides[sc.id]; saveShortcutOverrides(); renderShortcutsModal(sc.id, 0); showToast(`“${sc.label}” is back to ${sc.keys.map(bindingLabel2).join(", ")}`, "info", 1600); }
    });
    window.addEventListener("keydown", onCaptureKey, true);
    bindTimecodeInput("editStartTc", (ms) => { const c = getSelectedCue(); if (c) c.startMs = Math.min(ms, c.endMs - 200); });
    bindTimecodeInput("editEndTc", (ms) => { const c = getSelectedCue(); if (c) c.endMs = Math.max(ms, c.startMs + 200); });
    $("btnSetIn").addEventListener("click", () => setCueBoundary("in"));
    $("btnSetOut").addEventListener("click", () => setCueBoundary("out"));
    document.querySelectorAll("[data-insert]").forEach((b) => b.addEventListener("click", () => insertIntoTextarea($("editCueText"), b.dataset.insert)));
    $("btnSplitTwoLines").addEventListener("click", () => {
      const ta = $("editCueText"), words = ta.value.trim().split(/\s+/);
      if (words.length < 2 || ta.value.includes("\n")) return showToast("Needs a single line with 2+ words", "warn");
      armTextEdit("programmatic", "Split into two lines");
      const mid = Math.ceil(words.length / 2);
      ta.value = `${words.slice(0, mid).join(" ")}\n${words.slice(mid).join(" ")}`;
      ta.dispatchEvent(new Event("input")); renderCueEditor(); ta.focus();
    });
    $("btnAddDialogueDash").addEventListener("click", () => {
      const ta = $("editCueText");
      armTextEdit("programmatic", "Dialogue dash");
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
      undoable("Sample", `Loaded “${sc.label}”`);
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
      state.sceneId = DEMO_SCENES[0].id; state.customScene = null;
      if (state.usingLocalVideo) clearLocalVideo(); else applySceneBackdrop();
      state.undoStack = []; state.redoStack = [];
      refreshAll(); updateUndoRedoButtons();
      showToast("Reset to the default project", "ok");
    });
    $("btnResetStyle").addEventListener("click", () => { setActiveEditingStyle(BUILTIN_PRESETS[0].style, true); state.activePresetId = BUILTIN_PRESETS[0].id; renderPresets(); undoable("Style", "Style reset to the default"); });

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
      if (count) undoable("Replace", `Replaced ${count} occurrence(s)`);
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
    $("btnFixAllLint").addEventListener("click", fixAllLintText);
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

    window.addEventListener("resize", () => { updateVideoRectOverlay(); drawWaveform(); updateTimelineRuler(); if (isMobile()) syncSidebarCollapseUI(); });
    if (window.ResizeObserver) new ResizeObserver(() => { updateVideoRectOverlay(); }).observe($("previewViewport"));

    window.addEventListener("keydown", onKeyDown);
  }

  function duplicateCue() {
    const c = getSelectedCue(); if (!c) return;
    pushCueHistory("Duplicate cue");
    const copy = { id: uid(), startMs: c.endMs + 200, endMs: c.endMs + 200 + Math.max(500, c.endMs - c.startMs), lines: c.lines.map((l) => ({ ...l })) };
    state.cues.splice(state.cues.indexOf(c) + 1, 0, copy);
    updateDurationFromCues();
    selectCue(copy.id); renderTimeline(); schedulePreviewRender();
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
    undoable("Delete cue", `Deleted cue “${label}”`);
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
    if (runShortcut(e, ["global"])) return;
    if (typing) return;
    if (runShortcut(e, ["editor"])) return;
    if (document.querySelector(".modal-backdrop:not(.hidden)")) return;
    // Compare grid: arrows move the focus cell, Enter / E edit in place, Alt+1..6 take a line
    if (state.activeTab === "compare" && onCompareKeyDown(e)) return;
    runShortcut(e, ["main"]);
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
    // Panel headers hide a sidebar; the slim rail that replaces it brings it back.
    const sync = (hideBtn, showBtn, hidden) => {
      const shown = String(!hidden);
      if ($(hideBtn)) $(hideBtn).setAttribute("aria-expanded", shown);
      if ($(showBtn)) $(showBtn).setAttribute("aria-expanded", shown);
    };
    sync("btnHideLeft", "btnShowLeft", !!state.hideLeft);
    sync("btnHideRight", "btnShowRight", !!state.hideRight);
    setTimeout(updateVideoRectOverlay, 40);
  }

  // ------------------------------------------------------------------------
  // 21. Linter: issue detection with jump-to-problem + one-click fixes
  // ------------------------------------------------------------------------
  // Rules for one cue; runBidiLint() keeps the results and re-checks only cues whose text or timing changed
  function lintCue(cue, idx) {
      const num = idx + 1;
      const lines = cue.lines || [];
      const issues = [];
      const fullText = lines.map((l) => l.text || "").join(" / ");
      const stats = computeCueStats(cue);
      if (stats.cps > 22) {
        issues.push({ kind: "cps", cueId: cue.id, idx, sev: "warn", title: `Cue #${num}: fast reading speed (${stats.cps} CPS)`, detail: `Shorten the text, or extend the duration to about ${(stats.chars / 18).toFixed(1)}s.`, snippet: fullText });
      }
      if (cue.endMs <= cue.startMs) {
        issues.push({ kind: "times", cueId: cue.id, idx, sev: "err", title: `Cue #${num}: end time is not after start`, detail: "Swap the two times or set a later end time.", snippet: `${msToAssTime(cue.startMs)} → ${msToAssTime(cue.endMs)}` });
      }
      if (idx > 0 && cue.startMs < state.cues[idx - 1].endMs) {
        issues.push({ kind: "overlap", cueId: cue.id, idx, sev: "err", title: `Cue #${num}: overlaps cue #${idx}`, detail: `It starts ${state.cues[idx - 1].endMs - cue.startMs}ms before cue #${idx} ends.`, snippet: fullText });
      }
      if (!fullText.replace(/[\u200F\u200E\s]/g, "")) {
        issues.push({ kind: "empty", cueId: cue.id, idx, sev: "err", title: `Cue #${num}: empty cue`, detail: "Type some text, or delete the cue.", snippet: "" });
      }
      lines.forEach((ln, li) => {
        const t = ln.text || "";
        if (!t.trim() || isStandaloneEnglish(t)) return;
        let m;
        // Direction: modern players (browsers, phones, mpv with .srt) read the paragraph direction from the text, so
        // edge punctuation lands right by itself; libass for .ass, VSFilter and MPC-style renderers assume every line is
        // left-to-right, so a mark at the edge is what keeps "مرحبا!" and "- مرحبا" reading correctly there.
        const plan = cachedPlan(t);
        if (plan.changed && (plan.lead || plan.trail)) {   // changed: a mark is missing at an edge the plan needs
          const where = plan.lead && plan.trail ? "at both edges" : plan.lead ? "at the start" : "at the end";
          issues.push({ kind: "marks", cueId: cue.id, idx, line: li, start: 0, end: 1, sev: "info", title: `Cue #${num}: edge punctuation ${where} needs a direction mark`, detail: "Players that assume left-to-right lines (MPC-BE, VSFilter, libass with .ass) place this punctuation on the wrong side. An invisible RLM at the very edge fixes it and changes nothing in modern players.", snippet: t, plan });
        } else if (plan.blocked === "brackets") {
          issues.push({ kind: "brackets", cueId: cue.id, idx, line: li, start: 0, end: 1, sev: "info", title: `Cue #${num}: brackets at an edge`, detail: "A mark would pull the bracket pair into the right-to-left run, which players that don't mirror brackets draw reversed. The line is left as typed — its look depends on the player.", snippet: t });
        }
        if (BIDI_CONTROLS_TEST.test(plan.text)) {
          issues.push({ kind: "ctrl", cueId: cue.id, idx, line: li, start: 0, end: 1, sev: "info", title: `Cue #${num}: direction marks inside the line`, detail: "Manual RLM/LRM/embedding characters inside the text. Remove them, or let Fix Arabic RTL place marks at the edges instead.", snippet: t });
        }
        if (hasArabic(t) && !isStandaloneEnglish(t) && (m = t.match(/[A-Za-z]{2,}|\d+[A-Za-z]|[A-Za-z]\d+/))) {
          issues.push({ kind: "mixed", cueId: cue.id, idx, line: li, start: m.index, end: m.index + m[0].length, sev: "info", title: `Cue #${num}: Latin letters inside Arabic text`, detail: "Check that codes and names read in the right order.", snippet: t });
        }
        if ((m = t.match(/[|~]+/))) {
          issues.push({ kind: "junk", cueId: cue.id, idx, line: li, start: m.index, end: m.index + m[0].length, sev: "warn", title: `Cue #${num}: OCR junk character (| or ~)`, detail: "Remove the stray character left behind by OCR.", snippet: t });
        }
        if ((m = t.match(/\.{3,}/))) {
          issues.push({ kind: "dots", cueId: cue.id, idx, line: li, start: m.index, end: m.index + m[0].length, sev: "info", title: `Cue #${num}: "..." instead of "…"`, detail: "Use the single ellipsis character.", snippet: t });
        }
        if ((m = t.match(/[یک]/))) {
          issues.push({ kind: "persian", cueId: cue.id, idx, line: li, start: m.index, end: m.index + 1, sev: "warn", title: `Cue #${num}: Persian letter (ی / ک)`, detail: "Replace with the Arabic ي / ك.", snippet: t });
        }
      });
    return issues;
  }
  function runBidiLint() {
    const issues = [];
    state.cues.forEach((cue, idx) => {
      const lines = cue.lines || [];
      const key = `${idx}|${cue.id}|${cue.startMs}|${cue.endMs}|${idx ? state.cues[idx - 1].endMs : ""}|${lines.map((l) => l.text || "").join("\n")}`;
      if (cue._lintKey === key && cue._lintIssues) { for (const i of cue._lintIssues) issues.push(i); return; }
      const fresh = lintCue(cue, idx);
      cue._lintKey = key;
      cue._lintIssues = fresh;
      for (const i of fresh) issues.push(i);
    });
    state.lintIssues = issues;
    const badge = $("lintBadgeCount");
    if (badge) {
      // The badge counts what needs attention; informational direction notes live in the Lint window
      const attention = issues.filter((i) => i.sev !== "info").length;
      badge.textContent = String(attention);
      badge.title = attention ? `${attention} warning/error(s), ${issues.length - attention} info — open the Lint` : `${issues.length - attention} informational note(s) — open the Lint`;
      badge.classList.toggle("has-issues", attention > 0);
    }
    return issues;
  }

  const LINT_FIXABLE = new Set(["marks", "ctrl", "dots", "persian", "junk", "times", "overlap", "cps"]);

  // Applies a fix for one issue. Returns { ok, message }.
  function applyLintFix(iss, { history = true, refresh = true } = {}) {
    const cue = state.cues.find((c) => c.id === iss.cueId);
    if (!cue || !LINT_FIXABLE.has(iss.kind)) return { ok: false, message: "No automatic fix — edit by hand." };
    const ln = (cue.lines || [])[iss.line ?? 0];
    if (history) pushCueHistory("Lint fix");
    const idx = state.cues.indexOf(cue);
    const done = (result) => { if (refresh) refreshCues(); return result; };
    switch (iss.kind) {
      case "marks": if (ln) ln.text = cachedPlan(ln.text).result; break;
      case "ctrl": if (ln) ln.text = stripBidiControls(ln.text); break;
      case "dots": if (ln) ln.text = ln.text.replace(/\.{3,}/g, "…"); break;
      case "persian": if (ln) ln.text = ln.text.replace(/ی/g, "ي").replace(/ک/g, "ك"); break;
      case "junk": if (ln) { const hadRlm = ln.text.startsWith(RLM); ln.text = ln.text.replace(/[|~]+/g, "").replace(/[^\S\r\n]{2,}/g, " ").trim(); if (hadRlm) ln.text = RLM + ln.text; } break;
      case "times":
        if (cue.endMs < cue.startMs) { const s = cue.startMs; cue.startMs = cue.endMs; cue.endMs = s; }
        else cue.endMs = cue.startMs + 1000;
        break;
      case "overlap": {
        const prev = state.cues[idx - 1];
        if (prev) {
          prev.endMs = Math.max(prev.startMs + 250, cue.startMs - 80);
          if (prev.endMs > cue.startMs) cue.startMs = prev.endMs + 80;
        }
        break;
      }
      case "cps": {
        const need = (computeCueStats(cue).chars / 20) * 1000;
        const next = state.cues[idx + 1];
        const maxEnd = next ? next.startMs - 80 : cue.startMs + need;
        const newEnd = Math.min(cue.startMs + need, maxEnd);
        if (newEnd < cue.endMs + 100) { if (history) popLastHistory(); return done({ ok: false, message: "No room to extend this cue — shorten the text." }); }
        cue.endMs = Math.round(newEnd);
        break;
      }
    }
    return done({ ok: true });
  }

  // Selects the offending characters of an issue inside the cue editor textarea.
  function selectIssueText(iss) {
    const cue = state.cues.find((c) => c.id === iss.cueId);
    const ta = $("editCueText");
    if (!cue || !ta) return;
    const lineStarts = [];
    let off = 0;
    (cue.lines || []).forEach((l) => { lineStarts.push(off); off += (l.text || "").length + 1; });
    const li = Math.max(0, Math.min(iss.line ?? 0, lineStarts.length - 1));
    const lineLen = (cue.lines[li]?.text || "").length;
    const s = lineStarts[li] + (iss.start ?? 0);
    const e = lineStarts[li] + (iss.end ?? lineLen);
    if (isMobile()) openMobileEditor();
    setTimeout(() => {
      ta.focus();
      ta.setSelectionRange(s, Math.max(s, e));
    }, 40);
  }
  // Jumps to an issue: selects the cue, scrolls the list, focuses the editor and highlights the problem.
  function gotoLintIssue(iss) {
    closeTopModal();
    selectCue(iss.cueId);
    selectIssueText(iss);
  }

  function lintIssueLabel(kind) {
    return { cps: "Fast", times: "Times", overlap: "Overlap", empty: "Empty", marks: "Marks", brackets: "Brackets", ctrl: "Ctrl", mixed: "Latin", junk: "Junk", dots: "…", persian: "ی/ک" }[kind] || kind;
  }

  // Per-cue issue chips shown inside the cue editor
  function renderCueIssuesBar() {
    const bar = $("cueIssuesBar");
    if (!bar) return;
    const cue = getSelectedCue();
    const all = state.lintIssues || [];
    const mine = cue ? all.filter((i) => i.cueId === cue.id) : [];
    if (!mine.length) { bar.classList.add("hidden"); bar.innerHTML = ""; return; }
    bar.classList.remove("hidden");
    const pos = all.indexOf(mine[0]);
    const fixable = mine.filter((i) => LINT_FIXABLE.has(i.kind));
    bar.innerHTML = `
      <span class="ci-nav">
        <button class="btn btn-icon btn-xs" id="btnLintPrev" title="Previous issue">${icon("arrow-up")}</button>
        <span class="ci-count">${pos + 1} / ${all.length}</span>
        <button class="btn btn-icon btn-xs" id="btnLintNext" title="Next issue">${icon("arrow-down")}</button>
      </span>
      <span class="ci-label">Issues in this cue</span>
      <span class="ci-chips">${mine.map((iss, i) => `<button class="issue-chip ${iss.sev}" data-i="${i}" title="${escapeHtml(iss.title)} — ${escapeHtml(iss.detail)}">${escapeHtml(lintIssueLabel(iss.kind))}</button>`).join("")}</span>
      ${fixable.length ? `<button class="btn btn-xs btn-accent-soft ci-fix" id="btnFixCueIssues">${icon("check")}Fix ${fixable.length}</button>` : ""}
    `;
    bar._mine = mine;
    bar.querySelectorAll(".issue-chip").forEach((b) => b.addEventListener("click", () => selectIssueText(mine[Number(b.dataset.i)])));
    $("btnLintPrev").addEventListener("click", () => stepLint(-1, pos));
    $("btnLintNext").addEventListener("click", () => stepLint(1, pos));
    if (fixable.length) $("btnFixCueIssues").addEventListener("click", () => {
      pushCueHistory("Lint fix");
      let n = 0;
      fixable.forEach((iss) => { if (applyLintFix(iss, { history: false, refresh: false }).ok) n++; });
      if (!n) popLastHistory(); else refreshCues();
      if (n) undoable("Lint fix", `Fixed ${n} issue(s) in this cue`); else showToast("Nothing could be fixed automatically", "warn");
    });
  }
  function stepLint(dir, fromPos) {
    const all = state.lintIssues || [];
    if (!all.length) return;
    const next = all[((fromPos ?? (all.findIndex((i) => i.cueId === state.selectedCueId))) + dir + all.length * 2) % all.length];
    if (next) gotoLintIssue(next);
  }

  function renderLintModal() {
    const all = runBidiLint();
    const f = state.lintFilter;
    const issues = f === "all" ? all : all.filter((i) => i.sev === f);
    const counts = { err: all.filter((i) => i.sev === "err").length, warn: all.filter((i) => i.sev === "warn").length, info: all.filter((i) => i.sev === "info").length };
    const textFixable = all.filter((i) => ["marks", "ctrl", "dots", "persian", "junk"].includes(i.kind)).length;
    $("lintSummaryText").innerHTML = all.length
      ? `<strong>${all.length}</strong> finding(s) across ${state.cues.length} cues — <span class="text-bad">${counts.err} error</span> · <span class="text-warn">${counts.warn} warning</span> · <span class="text-info">${counts.info} info</span>`
      : `All ${state.cues.length} cues look clean.`;
    document.querySelectorAll("[data-lint-filter]").forEach((b) => {
      const key = b.dataset.lintFilter;
      b.textContent = key === "all" ? `All ${all.length}` : key === "err" ? `Errors ${counts.err}` : key === "warn" ? `Warnings ${counts.warn}` : `Info ${counts.info}`;
    });
    const bulk = $("btnFixAllLint");
    bulk.classList.toggle("hidden", !textFixable);
    bulk.innerHTML = `${icon("check")}Fix all text issues (${textFixable})`;
    const list = $("lintIssueList");
    list.innerHTML = "";
    if (!issues.length) {
      list.innerHTML = `<div class="info-banner ok">${icon("check")}No ${f === "all" ? "" : f + " "}issues detected. ${all.length ? "Try another filter." : ""}</div>`;
      return;
    }
    const maxShow = 300;
    const frag = document.createDocumentFragment();
    issues.slice(0, maxShow).forEach((iss, n) => {
      const row = document.createElement("div");
      row.className = "lint-issue";
      const snippet = iss.snippet ? escapeHtml(iss.snippet).replace(/\u200F/g, `<span class="rlm-token">RLM</span>`) : `<span class="muted">(no text)</span>`;
      row.innerHTML = `
        <span class="lint-issue-sev ${iss.sev}">${iss.sev}</span>
        <div class="lint-issue-body">
          <div class="lint-issue-title">${escapeHtml(iss.title)}</div>
          <div class="lint-issue-detail">${escapeHtml(iss.detail || "")}</div>
          ${iss.snippet ? `<div class="lint-issue-snippet">${snippet}</div>` : ""}
        </div>
        <div class="lint-issue-actions">
          <button class="btn btn-xs btn-secondary" data-act="jump" title="Go to this issue — selects the problem in the editor">Open</button>
          ${LINT_FIXABLE.has(iss.kind) ? `<button class="btn btn-xs btn-accent-soft" data-act="fix" title="${iss.kind === "cps" ? "Extend the duration to reach ~20 CPS" : "Apply the automatic fix"}">Fix</button>` : ""}
        </div>
      `;
      row.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        gotoLintIssue(issues[n]);
      });
      row.querySelector('[data-act="jump"]').addEventListener("click", (e) => { e.stopPropagation(); gotoLintIssue(issues[n]); });
      row.querySelector('[data-act="fix"]')?.addEventListener("click", (e) => {
        e.stopPropagation();
        const res = applyLintFix(issues[n]);
        if (res.ok) undoable("Lint fix", `Fixed: ${issues[n].title}`, 4000); else showToast(res.message, "warn");
        renderLintModal();
      });
      frag.appendChild(row);
    });
    list.appendChild(frag);
    if (issues.length > maxShow) list.appendChild(Object.assign(document.createElement("div"), { className: "muted", textContent: `…and ${issues.length - maxShow} more. Use the filters above.` }));
  }
  function fixAllLintText() {
    const textIssues = (state.lintIssues || []).filter((i) => ["marks", "ctrl", "dots", "persian", "junk"].includes(i.kind));
    if (!textIssues.length) return;
    pushCueHistory("Lint fix all");
    let n = 0;
    textIssues.forEach((iss) => { if (applyLintFix(iss, { history: false, refresh: false }).ok) n++; });
    if (!n) popLastHistory(); else refreshCues();
    if (n) undoable("Lint fix", `Fixed ${n} text issue(s)`); else showToast("Nothing to fix", "info");
    renderLintModal();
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
              bal.split("\n").forEach((part) => newLines.push({ text: rRlm ? cachedPlan(part).result : part, role: ln.role }));
              touched++;
              return;
            }
          }
          if (rRlm) t = cachedPlan(t).result;
        }
        if (t !== orig) touched++;
        newLines.push({ text: t, role: ln.role });
      });
      cue.lines = newLines;
    });
    if (!touched) popLastHistory();
    refreshCues();
    renderLintModal();
    if (touched) undoable("Cleanup", `Cleanup complete — ${touched} line(s) updated`); else showToast("Nothing to clean up", "info");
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
      { label: "Remove all direction marks (RLM / LRM)", cat: "Cleanup", run: () => removeAllDirectionMarks() },
      { label: "Strip & Clean… (marks, tags, captions, credits)", cat: "Cleanup", run: openStrip },
      { label: "Open Bidi & OCR linter", cat: "Cleanup", run: openLint },
      { label: "Find & replace across all cues", cat: "Cleanup", run: openReplace },
      { label: "Normalize Persian ی/ک → ي/ك", cat: "Cleanup", run: () => replaceAllText((t) => t.replace(/ی/g, "ي").replace(/ک/g, "ك"), "Normalize Persian"), },
      { label: "Strip tashkeel (diacritics)", cat: "Cleanup", run: () => replaceAllText((t) => t.replace(/[\u064B-\u065F\u0670]/g, ""), "Strip tashkeel"), },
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
      { label: "Frame ratio: Auto (follows the video)", cat: "Preview", run: () => { state.aspectOverride = "auto"; if ($("aspectSelect")) $("aspectSelect").value = "auto"; updateVideoRectOverlay(); } },
      ...FRAME_RATIOS.filter(([v]) => v !== "auto").map(([v, l]) => ({ label: `Frame ratio: ${l}`, cat: "Preview", run: () => { state.aspectOverride = v; if ($("aspectSelect")) $("aspectSelect").value = v; updateVideoRectOverlay(); } })),
      { label: "Load a frame image as preview backdrop…", cat: "File", run: () => $("fileBackdropImage").click() },
      { label: "Capture video frame for Style Lab", cat: "File", run: () => captureVideoFrame() },
      { label: "Show media info (codecs & fixes)", cat: "File", run: openMediaInfo },
      ...allScenes().map((s) => ({ label: `Scene: ${s.name}`, cat: "Scene", run: () => { state.sceneId = s.id; if (state.usingLocalVideo) clearLocalVideo(); applySceneBackdrop(); renderScenes(); if (state.activeTab === "lab") renderLab(); scheduleSave(); } })),
      { label: "Set a custom image backdrop…", cat: "Scene", run: () => $("fileUploadImage").click() },
      { label: "Remove the custom image backdrop", cat: "Scene", run: () => { if (!state.customScene) return showToast("No custom backdrop yet.", "info"); state.customScene = null; state.sceneId = DEMO_SCENES[0].id; refreshBackdrop(); renderScenes(); if (state.activeTab === "lab") renderLab(); updateContrastMeter(); scheduleSave(); } },
      { label: "Studio tab", cat: "Navigate", run: () => switchTab("editor") },
      { label: "Fonts tab", cat: "Navigate", run: () => switchTab("fonts") },
      { label: "Style Lab tab", cat: "Navigate", run: () => switchTab("lab") },
      { label: "Compare files tab", cat: "Navigate", run: () => switchTab("compare") },
      { label: "Collapse / expand timeline panel", cat: "View", run: () => $("btnCollapseTimeline").click() },
      { label: "Toggle left (Library) panel", cat: "View", run: () => toggleSidebar("left") },
      { label: "Toggle right (Style) panel", cat: "View", run: () => toggleSidebar("right") },
      { label: "Show keyboard shortcuts (?)", cat: "Help", run: openShortcuts },
      { label: "Open MPC-BE / VLC loading guide", cat: "Help", run: () => openModal("mpcGuideModal") },
      ...[...BUILTIN_PRESETS, ...state.customPresets].map((p) => ({ label: `Apply preset: ${p.name}`, cat: "Preset", run: () => { state.activePresetId = p.id; setActiveEditingStyle(p.style, true); renderPresets(); undoable("Preset", `Applied “${p.name}”`); } }))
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

  // Black bars outside a forced frame ratio (Scope / Flat / 4:3 tests) — anything outside the frame is masked.
  function applyFrameMask(vw, vh, rx, ry, rw, rh) {
    const forced = !!(state.aspectOverride && state.aspectOverride !== "auto");
    const set = (id, on, style) => {
      const el = $(id);
      if (!el) return;
      if (on) { el.classList.remove("hidden"); Object.assign(el.style, style); }
      else el.classList.add("hidden");
    };
    set("cropMaskTop", forced && ry > 0.5, { top: "0", left: "0", width: "100%", height: `${ry}px` });
    set("cropMaskBottom", forced && vh - ry - rh > 0.5, { bottom: "0", left: "0", width: "100%", height: `${vh - ry - rh}px` });
    set("cropMaskLeft", forced && rx > 0.5, { top: "0", left: "0", height: "100%", width: `${rx}px` });
    set("cropMaskRight", forced && vw - rx - rw > 0.5, { top: "0", right: "0", height: "100%", width: `${vw - rx - rw}px` });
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
    undoable("FPS stretch", `Applied FPS stretch ×${ratio.toFixed(4)}`);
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
    undoable("Two-point sync", `Applied · scale ×${scale.toFixed(4)}`);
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
    if (fixed) undoable("Fix overlaps", `Fixed ${fixed} overlap(s) · ${gap} ms minimum gap`); else showToast("No overlaps found", "info");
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
        if (hasArabic(t)) { const plan = cachedPlan(t); if (plan.lead || plan.trail) issues.push("Edge marks"); }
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

  // ---- Compare 2.0: editable, merge-oriented comparison -------------------
  function cmpBaseIndex() {
    const files = state.compareFiles;
    let bi = files.findIndex((f) => f.id === state.cmpBaseId);
    if (bi === -1 || !files.length) {
      bi = 0;
      let bestScore = -1;
      files.forEach((f, i) => {
        if (f.role !== "ar") return;
        const s = scoreCompareFile(f, 0).score;
        if (s > bestScore) { bestScore = s; bi = i; }
      });
      state.cmpBaseId = files[bi]?.id || null;
    }
    return bi;
  }
  // Snapshot of every file as it was before the first take / fill / edit, so "Revert" can restore them
  function cmpSnapshotBase() {
    const files = state.compareFiles;
    if (!files.length || state.cmpBaseSnapshot) return;
    state.cmpBaseSnapshot = files.map((f) => ({ id: f.id, cues: f.cues.map((c) => ({ ...c, lines: c.lines.map((l) => ({ ...l })) })), edited: !!f.edited, taken: f.taken || 0 }));
  }
  function cmpTake(row, fi, { quiet = false } = {}) {
    const files = state.compareFiles;
    const bi = cmpBaseIndex();
    const src = files[fi], base = files[bi];
    const srcCue = row?.cells[fi];
    if (!srcCue || !base || fi === bi) return false;
    cmpSnapshotBase();
    const dst = row.cells[bi];
    if (dst) dst.lines = srcCue.lines.map((l) => ({ ...l }));
    else {
      const nc = { id: uid(), startMs: srcCue.startMs, endMs: srcCue.endMs, lines: srcCue.lines.map((l) => ({ ...l })) };
      base.cues.push(nc);
      base.cues.sort((a, b) => a.startMs - b.startMs);
    }
    src.taken = (src.taken || 0) + 1;
    base.edited = true;
    if (!quiet) showToast(`Took the line from ${src.name} into the base file`, "ok", 1400);
    renderCompareTab();
    return true;
  }
  function cmpFillMissing(fi) {
    const files = state.compareFiles;
    const bi = cmpBaseIndex();
    const rows = buildAlignedCompareRows();
    const targets = rows.filter((r) => !r.cells[bi] && r.cells[fi]);
    if (!targets.length) return showToast("The base file is not missing any line that this release has.", "info");
    cmpSnapshotBase();
    targets.forEach((r) => {
      const srcCue = r.cells[fi];
      const nc = { id: uid(), startMs: srcCue.startMs, endMs: srcCue.endMs, lines: srcCue.lines.map((l) => ({ ...l })) };
      files[bi].cues.push(nc);
      files[fi].taken = (files[fi].taken || 0) + 1;
    });
    files[bi].cues.sort((a, b) => a.startMs - b.startMs);
    files[bi].edited = true;
    showToast(`Filled ${targets.length} missing line(s) from ${files[fi].name}`, "ok");
    renderCompareTab();
  }
  function cmpRevertBase() {
    if (!state.compareFiles.length || !state.cmpBaseSnapshot) return;
    state.cmpBaseSnapshot.forEach((snap) => {
      const f = state.compareFiles.find((x) => x.id === snap.id);
      if (!f) return;
      f.cues = snap.cues.map((c) => ({ ...c, lines: c.lines.map((l) => ({ ...l })) }));
      f.edited = snap.edited; f.taken = snap.taken;
    });
    state.cmpBaseSnapshot = null;
    showToast("Files restored to their original lines", "ok");
    renderCompareTab();
  }
  function loadCompareFileIntoStudio(f) {
    state.cues = f.cues.map((c) => ({ ...c, id: uid(), lines: c.lines.map((l) => ({ ...l })) }));
    state.selectedCueId = state.cues[0]?.id || null;
    state.videoBaseName = f.name.replace(/\.[^.]+$/, "");
    state.searchQuery = ""; $("searchCueInput").value = "";
    state.undoStack = []; state.redoStack = [];
    switchTab("editor");
    refreshAll();
    showToast(`Loaded "${f.name}" into the Studio`, "ok");
  }

  // Word-level diff; '+' = only in b (highlighted), '-' = only in a (struck through)
  function diffWords(a, b) {
    const ta = (a || "").split(/(\s+)/), tb = (b || "").split(/(\s+)/);
    const n = ta.length, m = tb.length;
    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = ta[i] === tb[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const ops = [];
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (ta[i] === tb[j]) { ops.push(["=", ta[i]]); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { ops.push(["-", ta[i]]); i++; }
      else { ops.push(["+", tb[j]]); j++; }
    }
    while (i < n) ops.push(["-", ta[i++]]);
    while (j < m) ops.push(["+", tb[j++]]);
    return ops;
  }
  function renderDiffText(baseText, text) {
    return diffWords(baseText, text).map(([t, w]) => (t === "=" ? escapeHtml(w) : t === "+" ? `<ins>${escapeHtml(w)}</ins>` : `<del>${escapeHtml(w)}</del>`)).join("");
  }
  const cueText = (c) => (c?.lines || []).map((l) => l.text).join("\n");

  let cmpEditCtx = null; // { cue, file, rowKey }
  function beginCmpEdit(row, fi) {
    cancelCmpEdit();
    const c = row.cells[fi];
    const td = document.querySelector(`#cmpTableBody tr.focused td.cmp-cell[data-fi="${fi}"]`);
    if (!c || !td) return;
    const files = state.compareFiles;
    const file = files[fi];
    const raw = cueText(c);
    const isAr = file.role === "ar";
    const wrap = document.createElement("div");
    wrap.className = "cmp-edit";
    wrap.innerHTML = `<textarea class="cmp-editor" dir="${isAr ? "rtl" : "ltr"}" rows="${Math.max(2, raw.split("\n").length + 1)}" spellcheck="false"></textarea>
      <div class="cmp-edit-actions"><span class="muted">Enter = save · Shift+Enter = new line · Esc = cancel</span><button class="btn btn-xs btn-secondary" data-cancel>Cancel</button><button class="btn btn-xs btn-primary" data-save>Save</button></div>`;
    const ta = wrap.querySelector("textarea");
    ta.value = raw;
    td.querySelector(".cmp-cell-text").replaceWith(wrap);
    ta.focus(); ta.select(); ta.setSelectionRange(raw.length, raw.length);
    ta.style.height = "auto"; ta.style.height = `${ta.scrollHeight + 2}px`;
    cmpEditCtx = { cue: c, file, raw };
    const save = () => { if (!cmpEditCtx) return; const v = ta.value; const ctx = cmpEditCtx; cmpEditCtx = null; if (v === ctx.raw) { renderCompareTab(); return; } cmpSnapshotBase(); ctx.cue.lines = v.split("\n").map((t, i) => ({ text: t, role: ctx.cue.lines[i]?.role || "dialogue" })); ctx.file.edited = true; renderCompareTab(); };
    const cancel = () => { if (!cmpEditCtx) return; cmpEditCtx = null; renderCompareTab(); };
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cancel(); }
      else if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); save(); }
      else if (e.key === "Enter") { e.preventDefault(); const s = ta.selectionStart; ta.value = ta.value.slice(0, s) + "\n" + ta.value.slice(ta.selectionEnd); ta.setSelectionRange(s + 1, s + 1); }
    });
    ta.addEventListener("input", () => { ta.style.height = "auto"; ta.style.height = `${ta.scrollHeight + 2}px`; });
    wrap.querySelector("[data-save]").addEventListener("click", save);
    wrap.querySelector("[data-cancel]").addEventListener("click", cancel);
  }
  function cancelCmpEdit() {
    if (!cmpEditCtx) return;
    cmpEditCtx = null;
    renderCompareTab();
  }

  function paintCmpFocus() {
    const files = state.compareFiles;
    document.querySelectorAll("#cmpTableBody td.cell-focus").forEach((td) => td.classList.remove("cell-focus"));
    const tr = document.querySelector("#cmpTableBody tr.focused");
    if (!tr) return;
    const fi = Math.max(0, Math.min(files.length - 1, state.cmpFocusFi));
    state.cmpFocusFi = fi;
    tr.querySelector(`td.cmp-cell[data-fi="${fi}"]`)?.classList.add("cell-focus");
  }
  function onCompareKeyDown(e) {
    if (e.key === "Escape") { if (cmpEditCtx) { e.preventDefault(); cancelCmpEdit(); return true; } return false; }
    if (cmpEditCtx) return false;
    const view = state.cmpView;
    if (!view || !view.keys.length) return false;
    const files = state.compareFiles;
    const rowAt = (key) => view.rowMap.get(key);
    let ri = view.keys.indexOf(state.cmpFocusKey);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      ri = ri === -1 ? (e.key === "ArrowDown" ? 0 : view.keys.length - 1) : Math.max(0, Math.min(view.keys.length - 1, ri + (e.key === "ArrowDown" ? 1 : -1)));
      state.cmpFocusKey = view.keys[ri];
      document.querySelectorAll("#cmpTableBody tr.focused").forEach((tr) => tr.classList.remove("focused"));
      const tr = document.querySelector(`#cmpTableBody tr[data-ri="${ri}"]`);
      if (tr) { tr.classList.add("focused"); tr.scrollIntoView({ block: "nearest" }); }
      paintCmpFocus();
      return true;
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      if (ri === -1) return true;
      state.cmpFocusFi += e.key === "ArrowRight" ? 1 : -1;
      paintCmpFocus();
      return true;
    }
    if (e.altKey && /^[1-6]$/.test(e.key)) {
      e.preventDefault();
      const row = rowAt(state.cmpFocusKey);
      if (row && row.cells[Number(e.key) - 1]) cmpTake(row, Number(e.key) - 1);
      return true;
    }
    if (e.key === "Enter" || e.key.toLowerCase() === "e") {
      e.preventDefault();
      const row = rowAt(state.cmpFocusKey);
      if (row && row.cells[state.cmpFocusFi]) beginCmpEdit(row, state.cmpFocusFi);
      return true;
    }
    return false;
  }

  function renderCompareTabInner() {
    const cardsGrid = $("cmpCardsGrid");
    const thead = $("cmpTableHead");
    const tbody = $("cmpTableBody");
    const files = state.compareFiles;
    cmpEditCtx = null;
    state.cmpView = null;
    $("cmpLoadBar").classList.toggle("hidden", !files.length);
    document.querySelector("#tab-compare .cmp-toolbar")?.classList.toggle("hidden", !files.length);
    document.querySelector("#tab-compare .cmp-table-wrap")?.classList.toggle("hidden", !files.length);

    if (!files.length) {
      cardsGrid.innerHTML = `<div class="cmp-empty cmp-empty-welcome">
        <div class="cmp-empty-icon" aria-hidden="true">${icon("columns")}</div>
        <strong>Compare subtitle releases</strong>
        <span class="cmp-empty-lead">Drop <strong>2–6 subtitle files</strong> anywhere to align and review them side by side, or open the current Studio project below.</span>
        <div class="cmp-empty-actions"><button class="btn btn-primary btn-sm" data-cmp-empty-add>${icon("upload")}Add Files</button><button class="btn btn-secondary btn-sm" data-cmp-empty-current>${icon("zap")}Load Current</button><button class="btn btn-ghost btn-sm" data-cmp-empty-demo>Try Demo</button></div>
        <div class="cmp-empty-features"><span>${icon("clock")}Timestamp alignment</span><span>${icon("columns")}Word-level diffs</span><span>${icon("undo")}Undoable merge</span></div>
        <span class="cmp-empty-hint">Pick a <strong>Base</strong>, <strong>Take</strong> better lines, fill missing cues, and edit any cell in place. Word-level differences are highlighted automatically.</span>
      </div>`;
      cardsGrid.querySelector("[data-cmp-empty-add]").addEventListener("click", () => $("fileCmpInput").click());
      cardsGrid.querySelector("[data-cmp-empty-current]").addEventListener("click", () => $("btnCmpAddCurrent").click());
      cardsGrid.querySelector("[data-cmp-empty-demo]").addEventListener("click", loadCompareDemo);
      thead.innerHTML = "";
      tbody.innerHTML = "";
      $("cmpStatsLabel").textContent = "0 rows";
      return;
    }
    const bi = cmpBaseIndex();
    const base = files[bi];
    const allRows = buildAlignedCompareRows();
    const missingCounts = files.map((_, fi) => allRows.filter((r) => !r.cells[fi]).length);
    const metrics = files.map((f, fi) => scoreCompareFile(f, missingCounts[fi]));
    let bestAr = -1, bestScore = -1;
    const arCount = files.filter((f) => f.role === "ar").length;
    files.forEach((f, fi) => { if (f.role === "ar" && metrics[fi].score > bestScore) { bestScore = metrics[fi].score; bestAr = fi; } });

    // File scorecards
    cardsGrid.innerHTML = "";
    files.forEach((f, fi) => {
      const m = metrics[fi];
      const isBase = fi === bi;
      const scCls = m.score >= 85 ? "good" : m.score >= 65 ? "mid" : "low";
      const card = document.createElement("div");
      card.className = "cmp-file-card" + (isBase ? " is-base" : "") + (fi === bestAr && arCount > 1 ? " winner" : "");
      card.innerHTML = `
        <div class="cmp-file-head">
          <div class="score-ring ${scCls}" style="--p:${m.score / 100}" title="Cleanliness score ${m.score}/100"><b>${m.score}</b></div>
          <label class="cmp-base-pick" title="The base file is the one you merge into: lines you Take from other releases are written here, then you load it into the Studio.">
            <input type="radio" name="cmpBase" value="${f.id}" ${isBase ? "checked" : ""} /><span>Base</span>
          </label>
        </div>
        <div class="cmp-file-name" title="${escapeHtml(f.name)}">${escapeHtml(f.name)}${fi === bestAr && arCount > 1 ? ` <span class="winner-pill">★ Best</span>` : ""}${f.edited ? ` <span class="edited-pill">edited</span>` : ""}${f.taken ? ` <span class="taken-pill">${f.taken} taken</span>` : ""}</div>
        <div class="cmp-metrics">
          <div class="cmp-metric"><strong>${f.cues.length}</strong>Cues</div>
          <div class="cmp-metric"><strong>${m.avgCps}</strong>Avg CPS</div>
          <div class="cmp-metric"><strong>${missingCounts[fi]}</strong>Missing</div>
          <div class="cmp-metric"><strong>${m.issueCount}</strong>Issues</div>
          <div class="cmp-metric"><strong>${m.fastPct}%</strong>Fast</div>
          <div class="cmp-metric"><strong>${m.maxLine}</strong>Max ch</div>
        </div>
        <div class="cmp-card-foot">
          <select class="select-xs" data-role-idx="${fi}" title="How this file is used in the comparison">
            <option value="ar" ${f.role === "ar" ? "selected" : ""}>Arabic</option>
            <option value="en" ${f.role === "en" ? "selected" : ""}>Reference (EN)</option>
          </select>
          <div class="btn-row">
            ${f.role === "ar" && !isBase ? `<button class="btn btn-xs btn-ghost" data-fill-idx="${fi}" title="Copy every line the base file is missing from this release">Fill missing</button>` : ""}
            <button class="btn btn-xs btn-secondary" data-use-idx="${fi}" title="Load this file (with its edits) into the Studio">Load →</button>
            <button class="btn btn-xs btn-ghost" data-rm-idx="${fi}" title="Remove from comparison" aria-label="Remove">${icon("x")}</button>
          </div>
        </div>
      `;
      card.querySelector("input[name=cmpBase]").addEventListener("change", (e) => { state.cmpBaseId = e.target.value; renderCompareTab(); });
      card.querySelector("[data-role-idx]").addEventListener("change", (e) => { f.role = e.target.value; renderCompareTab(); });
      card.querySelector("[data-fill-idx]")?.addEventListener("click", () => cmpFillMissing(fi));
      card.querySelector("[data-use-idx]").addEventListener("click", () => loadCompareFileIntoStudio(f));
      card.querySelector("[data-rm-idx]").addEventListener("click", () => {
        files.splice(fi, 1);
        if (state.cmpBaseId && !files.some((x) => x.id === state.cmpBaseId)) state.cmpBaseId = null;
        if (!files.length) state.cmpBaseSnapshot = null;
        renderCompareTab();
      });
      cardsGrid.appendChild(card);
    });

    // Base actions
    $("btnCmpLoadBase").innerHTML = `${icon("download")}Load base → Studio`;
    $("btnCmpLoadBase").title = `Load "${base.name}" (with its edits and taken lines) into the Studio`;
    $("btnCmpRevertBase").classList.toggle("hidden", !state.cmpBaseSnapshot);

    // Filter & search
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
    const maxRows = 400;
    const shown = filteredRows.slice(0, maxRows);
    $("cmpStatsLabel").textContent = filteredRows.length > maxRows ? `${maxRows} / ${filteredRows.length} rows (of ${allRows.length}) — refine the filter to see more` : `${filteredRows.length} / ${allRows.length} rows`;

    thead.innerHTML = `<tr><th style="width:96px">Time</th><th style="width:82px">Status</th>${files.map((f, fi) => `<th class="${fi === bi ? "is-base" : ""}" title="${escapeHtml(f.name)}">${escapeHtml(f.name)} <span class="th-role">(${f.role.toUpperCase()})</span>${fi === bi ? ` <span class="base-pill">Base</span>` : ""}</th>`).join("")}</tr>`;
    tbody.innerHTML = "";
    if (!shown.length) {
      tbody.innerHTML = `<tr><td colspan="${files.length + 2}"><div class="cmp-empty" style="border:0;background:transparent">No rows match this filter or search.</div></td></tr>`;
      return;
    }
    const frag = document.createDocumentFragment();
    const rowMap = new Map();
    const keys = [];
    shown.forEach((row, ri) => {
      const key = `${row.anchorStart}`;
      keys.push(key); rowMap.set(key, row);
      const focused = key === state.cmpFocusKey;
      const tr = document.createElement("tr");
      tr.className = `cmp-row-${row.status}${focused ? " focused" : ""}`;
      tr.dataset.ri = ri;
      const timeTd = `<td class="cue-row-mono">${msToAssTime(row.anchorStart)}</td>`;
      const statusTd = `<td><span class="cmp-status-pill ${row.status}">${row.status}</span></td>`;
      const cellsHtml = row.cells.map((c, fi) => {
        const file = files[fi];
        if (!c) {
          return `<td class="cmp-cell-missing ${fi === bi ? "is-base" : ""}" data-fi="${fi}"><span class="cmp-cell-empty">— missing —</span>${fi === bi ? `<span class="cmp-cell-hint">take a line from another release</span>` : ""}</td>`;
        }
        const isAr = file.role === "ar";
        const txt = cueText(c);
        let shownText = escapeHtml(txt);
        if (row.status === "diff" && isAr) {
          const ref = (bi !== fi && row.cells[bi]) ? row.cells[bi] : row.cells.find((x, i) => x && files[i].role === "ar" && i !== fi);
          if (ref) shownText = renderDiffText(cueText(ref), txt);
        }
        const iss = analyzeCueIssues(c, file.role);
        const issHtml = iss.length ? `<div class="cmp-issue-flag">${escapeHtml(iss.join(" · "))}</div>` : "";
        const takeBtn = isAr && bi !== fi ? `<button class="btn btn-xs btn-accent-soft cmp-take" data-take-fi="${fi}" title="Copy this line into the base file (${escapeHtml(base.name)})  (Alt+${fi + 1})">${icon("download")}Take</button>` : "";
        return `<td class="cmp-cell ${isAr ? "ar" : "en"} ${fi === bi ? "is-base" : ""}${focused && state.cmpFocusFi === fi ? " cell-focus" : ""}" data-fi="${fi}" title="Click the text to edit in place">
          <div class="cmp-cell-text ${isAr ? "ar" : "en"}">${shownText}</div>
          <div class="cmp-cell-foot">${issHtml}${takeBtn}</div>
        </td>`;
      }).join("");
      tr.innerHTML = timeTd + statusTd + cellsHtml;
      // Marks the row as the focused one and the cell (if any) as the focused cell
      const focusHere = (fi) => {
        state.cmpFocusKey = key;
        if (fi != null) state.cmpFocusFi = fi;
        document.querySelectorAll("#cmpTableBody tr.focused").forEach((x) => x.classList.remove("focused"));
        tr.classList.add("focused");
        paintCmpFocus();
      };
      tr.querySelectorAll(".cmp-cell-text").forEach((el) => {
        el.addEventListener("click", () => {
          const fi = Number(el.closest("td").dataset.fi);
          focusHere(fi);
          beginCmpEdit(row, fi);
        });
      });
      tr.querySelectorAll(".cmp-take").forEach((btn) => btn.addEventListener("click", (e) => { e.stopPropagation(); focusHere(Number(btn.dataset.takeFi)); cmpTake(row, Number(btn.dataset.takeFi)); }));
      tr.addEventListener("click", (e) => {
        if (e.target.closest("button, .cmp-cell-text, textarea")) return;
        const td = e.target.closest("td");
        focusHere(td && td.dataset.fi != null ? Number(td.dataset.fi) : null);
      });
      frag.appendChild(tr);
    });
    tbody.appendChild(frag);
    state.cmpView = { keys, rowMap };
    if (state.cmpFocusKey != null && !keys.includes(state.cmpFocusKey)) state.cmpFocusKey = null;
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
    loadShortcutOverrides();
    applyPaneWidths();
    loadState();
    state.selectedCueId = state.cues[0]?.id || null;
    updateDurationFromCues();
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
    if ("serviceWorker" in navigator && (location.protocol === "https:" || ["localhost", "127.0.0.1"].includes(location.hostname))) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
    loadStateFromIdb();
    syncPreviewRenderer();
  }
  function updateLoopBtn() {
    $("btnLoopCue").classList.toggle("active", state.loopCue);
    $("btnLoopCue").setAttribute("aria-pressed", String(state.loopCue));
  }

  document.addEventListener("DOMContentLoaded", init);
})();
