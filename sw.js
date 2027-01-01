// Семейное древо: работа без интернета.
// Страница и настройки — сначала из сети (чтобы обновления приходили сразу), без сети — из памяти телефона.
// Картинки сайта, шрифты и уже просмотренные фото — из памяти, в фоне обновляются.
const V = "ft-v22";
const SHELL = ["./", "index.html", "config.js", "contacts.js", "rights.js", "more.js", "more.css", "push.js", "mail.js", "chat.js", "chat.css", "tasks.js", "news.js", "hello.js", "manifest.webmanifest", "icons/icon-192.png", "icons/apple-touch-icon.png", "img/fon.webp", "img/bereza-sloy.webp", "img/pochva-srez.webp", "img/kora.webp", "img/chasticy.webp"];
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
    if (req.mode === "navigate" || /\/(index\.html|config\.js|sw\.js|more\.js|more\.css|push\.js|chat\.js|chat\.css|tasks\.js|news\.js|hello\.js|people\.json)?$/.test(u.pathname) || u.pathname.endsWith(".webmanifest")) e.respondWith(networkFirst(req));
    else e.respondWith(staleWhileRevalidate(req, V));
    return;
  }
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) { e.respondWith(staleWhileRevalidate(req, V)); return; }
  if (u.hostname === "drive.google.com" && u.pathname === "/thumbnail") { e.respondWith(staleWhileRevalidate(req, PHOTOS)); return; }
});

// ---------- уведомления: дни рождения, памятные даты, вопрос недели ----------
// Сервер присылает пустой «звонок», а текст лежит у него по адресу ?pushmsg=<номер подписки>.
self.window = self; // config.js записывает адрес сервера в window.TREE_API
try { importScripts("config.js"); } catch (e) {}
const SITE = new URL("./", self.registration.scope).href;
async function subId() {
  const s = await self.registration.pushManager.getSubscription();
  if (!s) return "";
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s.endpoint));
  return "s" + [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 24);
}
async function onPush(data) {
  let items = [];
  try { if (data) items = data.json().items || []; } catch (e) {}
  if (!items.length && self.TREE_API) {
    try {
      const id = await subId();
      const r = await fetch(self.TREE_API + (self.TREE_API.includes("?") ? "&" : "?") + "pushmsg=" + id + "&t=" + Date.now(), { cache: "no-store" });
      items = (await r.json()).items || [];
    } catch (e) {}
  }
  if (!items.length) items = [{ title: "🌳 Семейное древо", body: "Сегодня в семье памятный день — откройте древо.", url: SITE, tag: "ft" }];
  await Promise.all(items.map((it) => self.registration.showNotification(it.title || "🌳 Семейное древо", {
    body: it.body || "", tag: it.tag || "ft", renotify: !!it.renotify, icon: "icons/icon-192.png", badge: "icons/icon-192.png", data: { url: it.url || SITE } })));
}
self.addEventListener("push", (e) => e.waitUntil(onPush(e.data)));
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || SITE;
  e.waitUntil((async () => {
    const all = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) if (c.url.startsWith(SITE) && "focus" in c) { try { await c.navigate(url); } catch (err) {} return c.focus(); }
    return clients.openWindow(url);
  })());
});
