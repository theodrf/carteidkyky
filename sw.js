"use strict";

// Une version par dossier pour ne pas vider le cache d’une autre application.
const PREFIX = "identite-demo:" + self.registration.scope + ":";
const CACHE = PREFIX + "v6";
const ASSETS = [
  "./", "./index.html", "./styles.css", "./app.js", "./manifest.webmanifest",
  "./avatar.jpeg", "./qr-code.jpg", "./icon.svg", "./icon-192.png", "./icon-512.png",
  "./fonts/DMSans_400Regular.ttf", "./fonts/DMSans_400Regular_Italic.ttf",
  "./fonts/DMSans_700Bold.ttf"
].map((path) => new URL(path, self.location.href).href);

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS.map((url) => new Request(url, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
      // L’ancien cache pouvait contenir des ressources de plusieurs dossiers.
      if (key === "identite-assets-v4") {
        const previous = await caches.open(key);
        await Promise.all(ASSETS.map((url) => previous.delete(url)));
        if (!(await previous.keys()).length) await caches.delete(key);
      }
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  url.search = "";
  url.hash = "";
  if (!ASSETS.includes(url.href)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.ok) {
        try {
          await cache.put(url.href, response.clone());
        } catch {
          // Un manque de place ne doit pas empêcher l’affichage en ligne.
        }
        return response;
      }
      return (await cache.match(url.href)) || response;
    } catch (error) {
      const offline = await cache.match(url.href);
      if (offline) return offline;
      throw error;
    }
  })());
});
