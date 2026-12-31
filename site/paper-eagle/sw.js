"use strict";
// Lets Paper Eagle open without internet once it has been loaded. Made by tools/site.mjs in the game's project.
// It only looks after /paper-eagle/. Pages always come from the network when there is one, so an update shows up at once.
const PAGES = "paper-eagle-pages";
const KEEP = ["./", "play/index.html", "play/loader.js", "play/logo.webp", "cover.webp", "../favicon.png",
  "../assets/site.css", "../assets/site.js", "../assets/touch.js", "../assets/wordmark-small.png", "../assets/sand.png", "../assets/frame.png", "../assets/seabed.png", "../assets/specks.png",
  "../assets/fonts/archivo.woff2", "../assets/fonts/archivo-wide.woff2"];

addEventListener("install", e => {
  skipWaiting();
  e.waitUntil(caches.open(PAGES).then(c => c.addAll(KEEP.map(u => new Request(u, { cache: "no-cache" })))));
});
addEventListener("activate", e => e.waitUntil(clients.claim()));
addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.includes("/play/build/")) return; // the game keeps its own parts
  e.respondWith((async () => {
    try {
      const r = await fetch(e.request);
      if (r.ok && r.status === 200) { const copy = r.clone(); e.waitUntil(caches.open(PAGES).then(c => c.put(e.request, copy)).catch(() => {})); }
      return r;
    } catch (gone) {
      const kept = await (await caches.open(PAGES)).match(e.request, { ignoreSearch: true });
      if (kept) return kept;
      throw gone;
    }
  })());
});
