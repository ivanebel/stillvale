const CACHE_NAME = "stillvale-shell-v1";
const scopeUrl = new URL(self.registration.scope);
const shellUrl = (path) => new URL(path, scopeUrl).href;

const APP_SHELL = [
  shellUrl("./"),
  shellUrl("./index.html"),
  shellUrl("./favicon.svg"),
  shellUrl("./manifest.webmanifest"),
  shellUrl("./icons/icon-192.png"),
  shellUrl("./icons/icon-512.png"),
  shellUrl("./icons/icon-maskable-512.png"),
  shellUrl("./icons/apple-touch-icon.png"),
  shellUrl("./pixel/tree.png"),
  shellUrl("./pixel/rock.png"),
  shellUrl("./pixel/anvil.png"),
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("stillvale-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== scopeUrl.origin) return;
  if (url.pathname.endsWith("/sw.js")) return;
  // Music is large and optional; stream it instead of filling the app cache.
  if (url.pathname.includes("/music/")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  event.respondWith(cacheFirst(request));
});

async function networkFirstNavigation(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(shellUrl("./index.html"), response.clone());
    }
    return response;
  } catch {
    const cached =
      (await caches.match(shellUrl("./index.html"))) ||
      (await caches.match(shellUrl("./")));
    if (cached) return cached;
    return new Response("Stillvale is offline. Reconnect once to finish installing.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok && response.type === "basic") {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response.clone());
  }
  return response;
}
