"use strict";
const CACHE_NAME = "asesmen-klinis-shell-v4";
const SHELL_URLS = [
  "/",
  "/jurnal.html",
  "/manifest.webmanifest",
  "/journal.webmanifest",
  "/assets/logo-asesmen-klinis.png"
];
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(SHELL_URLS.map(url => cache.add(url)));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith("asesmen-klinis-shell-") && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      } catch (_) {
        return (await caches.match(request)) || (await caches.match("/")) || Response.error();
      }
    })());
    return;
  }
  if (["script","style","image","font"].includes(request.destination) || /\.(?:webmanifest|js|css)(?:$|\?)/.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      const network = fetch(request).then(response => {
        if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
        return response;
      }).catch(() => null);
      return cached || (await network) || Response.error();
    })());
  }
});
self.addEventListener("push", event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch (_) {}
  const urgent = payload.urgency === true || payload.severity === "urgent";
  const title = urgent ? "Pemberitahuan Penting — Asesmen Klinis" : "Asesmen Klinis";
  const options = {
    body: urgent ? "Ada sinyal yang memerlukan perhatian. Buka aplikasi untuk meninjau dengan aman." : "Ada aktivitas baru dari klien. Buka aplikasi untuk meninjau dengan aman.",
    icon: "/assets/logo-asesmen-klinis.png",
    badge: "/assets/logo-asesmen-klinis.png",
    tag: payload.id || (urgent ? "asesmen-klinis-urgent" : "asesmen-klinis-update"),
    data: { url: payload.url || "/?notification=1", eventType: payload.eventType || "client_update" },
    renotify: true,
    silent: false,
    vibrate: urgent ? [250,100,250,100,400] : [120,60,120],
    requireInteraction: urgent
  };
  event.waitUntil(self.registration.showNotification(title, options));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = new URL(event.notification.data && event.notification.data.url || "/", self.location.origin).href;
  event.waitUntil((async function () {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (let i = 0; i < windows.length; i++) {
      if ("focus" in windows[i]) {
        await windows[i].focus();
        if ("navigate" in windows[i]) await windows[i].navigate(target);
        return;
      }
    }
    if (self.clients.openWindow) await self.clients.openWindow(target);
  })());
});
