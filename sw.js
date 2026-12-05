self.addEventListener("push", function (event) {
  var payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch (_) {}
  var title = payload.title || "Asesmen Klinis";
  var options = {
    body: payload.body || "Ada pembaruan asesmen klien.",
    icon: "/assets/logo-asesmen-klinis.png",
    badge: "/assets/logo-asesmen-klinis.png",
    tag: payload.id || "asesmen-klinis-completion",
    data: { url: "/?notification=1" },
    renotify: true
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  var target = new URL(event.notification.data && event.notification.data.url || "/", self.location.origin).href;
  event.waitUntil((async function () {
    var windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (var i = 0; i < windows.length; i++) {
      if ("focus" in windows[i]) {
        await windows[i].focus();
        if ("navigate" in windows[i]) await windows[i].navigate(target);
        return;
      }
    }
    if (self.clients.openWindow) await self.clients.openWindow(target);
  })());
});
