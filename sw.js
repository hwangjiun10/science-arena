const CACHE_NAME = "science-arena-pwa-v36";
const APP_ROOT = self.registration.scope;
const INDEX_URL = new URL("index.html", APP_ROOT).href;
const SHELL_URLS = [
  INDEX_URL,
  new URL("manifest.webmanifest", APP_ROOT).href,
  new URL("assets/science-arena-tier-orbits.svg", APP_ROOT).href,
  new URL("assets/science-arena-tier-orbits-192.png", APP_ROOT).href,
  new URL("assets/science-arena-launcher.svg", APP_ROOT).href,
  new URL("assets/science-arena-launcher-192.png", APP_ROOT).href,
  new URL("assets/science-arena-launcher-512.png", APP_ROOT).href,
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(SHELL_URLS);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(key => key.startsWith("science-arena-pwa-") && key !== CACHE_NAME)
        .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const root = new URL(APP_ROOT);
  if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(INDEX_URL, response.clone());
        }
        return response;
      } catch {
        return (await caches.match(INDEX_URL)) || Response.error();
      }
    })());
    return;
  }

  const isAppAsset =
    url.href === new URL("manifest.webmanifest", APP_ROOT).href ||
    url.href === new URL("assets/science-arena-tier-orbits.svg", APP_ROOT).href ||
    url.href === new URL("assets/science-arena-tier-orbits-192.png", APP_ROOT).href ||
    url.href === new URL("assets/science-arena-launcher.svg", APP_ROOT).href ||
    url.href === new URL("assets/science-arena-launcher-192.png", APP_ROOT).href ||
    url.href === new URL("assets/science-arena-launcher-512.png", APP_ROOT).href;

  if (isAppAsset) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch {
        return Response.error();
      }
    })());
  }
});