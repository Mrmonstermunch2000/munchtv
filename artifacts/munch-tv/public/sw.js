const CACHE_NAME = "munch-tv-v2";
const APP_SCOPE = self.registration.scope;
const STATIC_ASSETS = [
  "",
  "manifest.json",
  "favicon.svg",
  "icon-192.png",
  "icon-512.png",
  "apple-touch-icon.png",
  "munch-tv-logo.png",
].map((path) => new URL(path, APP_SCOPE).toString());

const STREAMING_EXTENSIONS = [".m3u8", ".ts", ".m4s", ".mp4", ".webm"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .catch(() => undefined),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET" || request.headers.has("range")) {
    return;
  }

  if (
    url.pathname.startsWith("/api/") ||
    STREAMING_EXTENSIONS.some((extension) => url.pathname.endsWith(extension))
  ) {
    event.respondWith(fetch(request));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(APP_SCOPE)));
    return;
  }

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (!response || response.status !== 200 || response.type === "opaque") {
            return response;
          }

          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        }),
    ),
  );
});
