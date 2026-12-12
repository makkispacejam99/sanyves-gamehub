// Service worker: guarda la app para jugar sin conexión

const CACHE = "sanyves-v2";

const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/palette.css",
  "./css/base.css",
  "./css/components.css",
  "./css/header.css",
  "./css/hero.css",
  "./css/hero-art.css",
  "./css/sections.css",
  "./css/game-card-art.css",
  "./css/guide.css",
  "./css/footer.css",
  "./css/scoreboard.css",
  "./css/feedback.css",
  "./css/modal.css",
  "./css/game.css",
  "./css/cruce.css",
  "./css/cruce-baskets.css",
  "./css/lluvia.css",
  "./css/lluvia-hud.css",
  "./js/config.js",
  "./js/core/utils.js",
  "./js/core/storage.js",
  "./js/core/audio.js",
  "./js/core/api.js",
  "./js/core/scores.js",
  "./js/core/ui.js",
  "./js/core/game-kit.js",
  "./js/core/orientation.js",
  "./js/core/result.js",
  "./js/core/pwa.js",
  "./js/data/foods.js",
  "./js/games/cruce/config.js",
  "./js/games/cruce/board.js",
  "./js/games/cruce/controls.js",
  "./js/games/cruce/rules.js",
  "./js/games/cruce/index.js",
  "./js/games/lluvia/config.js",
  "./js/games/lluvia/board.js",
  "./js/games/lluvia/controls.js",
  "./js/games/lluvia/rules.js",
  "./js/games/lluvia/index.js",
  "./js/hub.js",
  "./js/main.js",
  "./assets/brand/logo.png",
  "./assets/brand/icon-192.png",
  "./assets/brand/icon-512.png",
  "./assets/brand/icon-maskable-512.png",
  "./assets/food/ui/Favicon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

function save(request, response) {
  if (!response || !response.ok || response.type !== "basic") return response;
  const copy = response.clone();
  caches.open(CACHE).then((cache) => cache.put(request, copy));
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then((response) => save(request, response))
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;
          if (request.mode === "navigate") {
            return caches.match("./index.html").then((page) => page || caches.match("./"));
          }
          return undefined;
        })
      )
  );
});
