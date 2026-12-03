// VuurVuur service worker — offline-first static PWA.
const CACHE_VERSION = "vuurvuur-v7";
const CACHE_NAME = `${CACHE_VERSION}-shell`;

const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./favicon.ico",
  "./css/style.css",
  "./js/assets.js",
  "./js/audio.js",
  "./js/game.js",
  "./js/input.js",
  "./js/levels.js",
  "./js/main.js",
  "./js/progress.js",
  "./js/pwa.js",
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/favicon-32.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-maskable-512.png",
  "./assets/kenney/audio/complete.ogg",
  "./assets/kenney/audio/crackle.ogg",
  "./assets/kenney/audio/extinguish.ogg",
  "./assets/kenney/audio/hit.ogg",
  "./assets/kenney/audio/jump.ogg",
  "./assets/kenney/audio/land.ogg",
  "./assets/kenney/audio/select.ogg",
  "./assets/kenney/audio/splash.ogg",
  "./assets/kenney/audio/ui.ogg",
  "./assets/kenney/characters/hero_a.png",
  "./assets/kenney/characters/hero_b.png",
  "./assets/kenney/characters/hero_c.png",
  "./assets/kenney/characters/hero_d.png",
  "./assets/kenney/fonts/KenneyMono.ttf",
  "./assets/kenney/fonts/KenneyPixel.ttf",
  "./assets/kenney/licenses/impact-sounds.txt",
  "./assets/kenney/licenses/interface-sounds.txt",
  "./assets/kenney/licenses/kenney-fonts.txt",
  "./assets/kenney/licenses/pixel-platformer-industrial-expansion.txt",
  "./assets/kenney/licenses/pixel-platformer.txt",
  "./assets/kenney/tiles/barrel.png",
  "./assets/kenney/tiles/barrier_orange.png",
  "./assets/kenney/tiles/barrier_orange_2.png",
  "./assets/kenney/tiles/barrier_wood.png",
  "./assets/kenney/tiles/bush_big.png",
  "./assets/kenney/tiles/bush_dark.png",
  "./assets/kenney/tiles/bush_small.png",
  "./assets/kenney/tiles/bush_wide.png",
  "./assets/kenney/tiles/crate.png",
  "./assets/kenney/tiles/diamond.png",
  "./assets/kenney/tiles/dirt.png",
  "./assets/kenney/tiles/fence.png",
  "./assets/kenney/tiles/grass.png",
  "./assets/kenney/tiles/heart_empty.png",
  "./assets/kenney/tiles/heart_full.png",
  "./assets/kenney/tiles/light_blue.png",
  "./assets/kenney/tiles/light_red.png",
  "./assets/kenney/tiles/pipe.png",
  "./assets/kenney/tiles/plank.png",
  "./assets/kenney/tiles/plank_alt.png",
  "./assets/kenney/tiles/plant.png",
  "./assets/kenney/tiles/plant_alt.png",
  "./assets/kenney/tiles/rock.png",
  "./assets/kenney/tiles/sign_warning.png",
  "./assets/kenney/tiles/tank_blue.png",
  "./assets/kenney/tiles/tank_blue_2.png",
  "./assets/kenney/tiles/tank_green.png",
  "./assets/kenney/tiles/tank_green_2.png",
  "./assets/kenney/tiles/warning_triangle.png",
  "./assets/kenney/tiles/water.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
      .catch((error) => {
        // A single missing asset must not block the whole install.
        console.warn("VuurVuur: precache onvolledig", error);
        return self.skipWaiting();
      })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("vuurvuur-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isSameOrigin(url) {
  return url.origin === self.location.origin;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (!isSameOrigin(url)) return;

  // Page navigations: network first so updates land, cache fallback offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return (
            (await cache.match(request)) ||
            (await cache.match("./index.html")) ||
            (await cache.match("./")) ||
            new Response("Offline", { status: 503, statusText: "Offline" })
          );
        })
    );
    return;
  }

  // Static assets: stale-while-revalidate.
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request);
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            cache.put(request, response.clone()).catch(() => {});
          }
          return response;
        })
        .catch(() => null);

      return cached || (await network) || new Response("", { status: 504, statusText: "Offline" });
    })
  );
});
