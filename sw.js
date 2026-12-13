/* PDFNest service worker: keeps pages and the tools' libraries available offline
   once they have been used. Pages are network-first (always fresh when online),
   site assets are stale-while-revalidate, versioned CDN libraries are cache-first.
   Ads, analytics and the translation API are never cached. */
var CACHE = "pdfnest-v1";
var SHELL = ["/", "/index.html", "/favicon.svg", "/site.webmanifest"];
var LIB_HOSTS = /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|tessdata\.projectnaptha\.com)\//;

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf("pdfnest-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function store(req, res) {
  if (res && (res.ok || res.type === "opaque")) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
  return res;
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);

  if (url.origin === self.location.origin) {
    if (req.mode === "navigate") {
      e.respondWith(fetch(req).then(function (res) { return store(req, res); }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || caches.match("/index.html"); });
      }));
      return;
    }
    e.respondWith(caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) { return store(req, res); }).catch(function () { return hit; });
      return hit || net;
    }));
    return;
  }

  if (LIB_HOSTS.test(req.url)) {
    e.respondWith(caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) { return store(req, res); });
    }));
  }
});
