// Семейное древо: работа без интернета.
// Страница и настройки — сначала из сети (чтобы обновления приходили сразу), без сети — из памяти телефона.
// Картинки сайта, шрифты и уже просмотренные фото — из памяти, в фоне обновляются.
const V = "ft-v3";
const SHELL = ["./", "index.html", "config.js", "more.js", "more.css", "manifest.webmanifest", "icons/icon-192.png", "icons/apple-touch-icon.png", "img/fon.webp", "img/bereza-sloy.webp", "img/pochva-srez.webp", "img/kora.webp", "img/chasticy.webp"];
const PHOTOS = "ft-photos";
const MAX_PHOTOS = 600;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V && k !== PHOTOS).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function networkFirst(req) {
  const c = await caches.open(V);
  try {
    const r = await fetch(req);
    if (r.ok) c.put(req, r.clone());
    return r;
  } catch (e) {
    return (await c.match(req, { ignoreSearch: true })) || (req.mode === "navigate" ? c.match("index.html") : Response.error());
  }
}
async function staleWhileRevalidate(req, name) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  const net = fetch(req).then((r) => { if (r.ok || r.type === "opaque") c.put(req, r.clone()).then(() => name === PHOTOS && trim(c)); return r; }).catch(() => null);
  return hit || (await net) || Response.error();
}
async function trim(c) {
  const ks = await c.keys();
  for (let i = 0; i < ks.length - MAX_PHOTOS; i++) await c.delete(ks[i]);
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin === location.origin) {
    if (req.mode === "navigate" || /\/(index\.html|config\.js|sw\.js|more\.js|more\.css)?$/.test(u.pathname) || u.pathname.endsWith(".webmanifest")) e.respondWith(networkFirst(req));
    else e.respondWith(staleWhileRevalidate(req, V));
    return;
  }
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) { e.respondWith(staleWhileRevalidate(req, V)); return; }
  if (u.hostname === "drive.google.com" && u.pathname === "/thumbnail") { e.respondWith(staleWhileRevalidate(req, PHOTOS)); return; }
});
