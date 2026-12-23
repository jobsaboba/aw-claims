const CACHE = "aw-claims-v1";
const SHELL = [
  "./", "./index.html", "./styles.css", "./app.js",
  "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png",
  "./icons/apple-touch-icon.png", "./icons/favicon-32.png",
  "./data/index.json", "./data/season.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const request = event.request;
  const sameOrigin = new URL(request.url).origin === location.origin;
  // Data files are network-first with cache fallback; the shell is
  // network-first too so a fresh deploy replaces stale files when online.
  event.respondWith(
    fetch(request, {cache: "no-store"})
      .then((response) => {
        if (response && response.ok && sameOrigin) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(request, {ignoreSearch: true})
          .then((hit) => {
            if (hit) return hit;
            if (request.mode === "navigate") return caches.match("./index.html");
            return Response.error();
          })
      )
  );
});
