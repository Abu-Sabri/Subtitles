/* Arabic Subtitle Studio — offline cache.
   The app itself is network-first: online users always get the live version, the cache only
   serves when offline. Stills, fonts and third-party libraries are cache-first and refreshed
   in the background. Bump VERSION when shipping new stills to drop an old cache. */
const VERSION = "ass-2.5.0";
const PRESET_FONTS = [
  "amiri-400-italic-arabic.woff2", "amiri-400-italic-latin.woff2", "amiri-400-normal-arabic.woff2", "amiri-400-normal-latin.woff2", "amiri-700-normal-arabic.woff2", "amiri-700-normal-latin.woff2",
  "cairo-400-normal-arabic.woff2", "cairo-400-normal-latin.woff2", "cairo-600-normal-arabic.woff2", "cairo-600-normal-latin.woff2", "cairo-700-normal-arabic.woff2", "cairo-700-normal-latin.woff2", "cairo-800-normal-arabic.woff2", "cairo-800-normal-latin.woff2",
  "changa-400-normal-arabic.woff2", "changa-400-normal-latin.woff2", "changa-600-normal-arabic.woff2", "changa-600-normal-latin.woff2", "changa-700-normal-arabic.woff2", "changa-700-normal-latin.woff2",
  "ibm-plex-sans-arabic-400-normal-arabic.woff2", "ibm-plex-sans-arabic-400-normal-latin.woff2", "ibm-plex-sans-arabic-500-normal-arabic.woff2", "ibm-plex-sans-arabic-500-normal-latin.woff2", "ibm-plex-sans-arabic-600-normal-arabic.woff2", "ibm-plex-sans-arabic-600-normal-latin.woff2", "ibm-plex-sans-arabic-700-normal-arabic.woff2", "ibm-plex-sans-arabic-700-normal-latin.woff2",
  "tajawal-400-normal-arabic.woff2", "tajawal-400-normal-latin.woff2", "tajawal-500-normal-arabic.woff2", "tajawal-500-normal-latin.woff2", "tajawal-700-normal-arabic.woff2", "tajawal-700-normal-latin.woff2", "tajawal-800-normal-arabic.woff2", "tajawal-800-normal-latin.woff2"
].map((file) => `assets/fonts/${file}`);
const CORE = ["./", "index.html", "styles.css", "design.css", "app.js", "manifest.webmanifest", "assets/fonts/preset-fonts.css", "assets/fonts/inter-latin.woff2", "assets/fonts/noto-sans-arabic.woff2", "assets/fonts/noto-sans-arabic-latin.woff2", "assets/fonts/noto-sans-arabic-regular.ttf", "assets/fonts/noto-sans-arabic-bold.ttf", "vendor/jassub.umd.js", "vendor/jassub-worker.js", "vendor/jassub-worker.wasm", "vendor/default.woff2"];
// The rest of the font catalogue is cached after activation, one file at a time: a missing or failed file never
// blocks the install, and the app is usable offline as soon as the core is cached.
const PRECACHE_LATER = PRESET_FONTS;

async function cacheAll(cache, urls) {
  await Promise.allSettled(urls.map((url) => cache.add(url)));
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cacheAll(cache, CORE);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
      .then(async () => {
        const cache = await caches.open(VERSION);
        await cacheAll(cache, PRECACHE_LATER);
      })
  );
});

async function networkFirst(request, fallbackKey) {
  const cache = await caches.open(VERSION);
  try {
    const live = await fetch(request);
    if (live && live.ok) cache.put(fallbackKey || request, live.clone());
    return live;
  } catch (err) {
    const hit = await cache.match(fallbackKey || request);
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(request);
  if (hit) {
    fetch(request).then((res) => { if (res && res.ok) cache.put(request, res.clone()); }).catch(() => {});
    return hit;
  }
  const res = await fetch(request);
  if (res && (res.ok || res.type === "opaque")) cache.put(request, res.clone()).catch(() => {});
  return res;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") return;
  if (request.mode === "navigate") { event.respondWith(networkFirst(request, "index.html")); return; }
  const isStill = /\.(jpg|jpeg|png|webp|svg|ico)$/i.test(url.pathname);
  const appCode = url.origin === self.location.origin && !isStill;
  event.respondWith(appCode ? networkFirst(request) : cacheFirst(request));
});
