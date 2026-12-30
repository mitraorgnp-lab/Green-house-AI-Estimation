// Aagami Agriculture Suppliers PWA Service Worker
// Caches static assets only; never caches dynamic HTML, RSC payloads, or API responses.
const SW_VERSION = "aagami-pwa-v2026-12-30-1";
const STATIC_CACHE = `${SW_VERSION}-static`;
const STATIC_PREFIXES = [
  "/_next/static/",
  "/images/",
  "/fonts/",
  "/icons/",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) =>
        cache
          .addAll([
            "/manifest.webmanifest",
            "/icons/icon-192.png",
            "/icons/icon-512.png",
          ])
          .catch(() => undefined)
      )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

// Only cache immutable/static asset paths so HTML/RSC/auth data are never stale or leaked.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isStaticAsset =
    url.pathname === "/manifest.webmanifest" ||
    STATIC_PREFIXES.some((prefix) => url.pathname.startsWith(prefix));
  if (!isStaticAsset) return;

  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.status === 200 && networkRes.type === "basic") {
          const copy = networkRes.clone();
          caches
            .open(STATIC_CACHE)
            .then((cache) => cache.put(req, copy))
            .catch(() => undefined);
        }
        return networkRes;
      })
      .catch(() => caches.match(req))
  );
});
