// Offline-Cache: App-Hülle beim Installieren. Startseite zuerst aus dem Netz, alles andere „erst Cache, im Hintergrund aktualisieren“
// (gebaute Dateien haben Hash-Namen, ändern sich also nie unter demselben Namen).
const CACHE = 'zeitalter-v4';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  // Neben der Hülle auch die gebauten Dateien (assets/…) sofort speichern,
  // damit schon der allererste Besuch offline wieder startet.
  e.waitUntil(
    caches
      .open(CACHE)
      .then(async (c) => {
        await c.addAll(SHELL);
        const html = await (await c.match('./index.html')).text();
        const assets = [...html.matchAll(/(?:src|href)="(\.?\/?assets\/[^"]+)"/g)].map((m) => m[1]);
        await c.addAll(assets);
      })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !font) return;
  // Startseite und die Modell-Liste der Karte: zuerst aus dem Netz (höchstens 3 s), damit Updates sofort ankommen;
  // offline aus dem Cache. Sonst sähe man neue 3D-Modelle erst beim zweiten Öffnen der Karte.
  const freshFirst = req.mode === 'navigate' || url.pathname.endsWith('/modelle.json');
  if (freshFirst) {
    e.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const net = fetch(req, { cache: 'no-store' }).then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        });
        const timeout = new Promise((r) => setTimeout(r, 3000));
        const res = await Promise.race([net.catch(() => undefined), timeout]);
        if (res) return res;
        const hit =
          (await cache.match(req, { ignoreSearch: true })) ?? (req.mode === 'navigate' ? await cache.match('./index.html') : undefined);
        return hit ?? net;
      }),
    );
    return;
  }
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
      const net = fetch(req)
        .then((res) => {
          if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
          return res;
        })
        .catch(() => hit ?? (req.mode === 'navigate' ? cache.match('./index.html') : undefined));
      return hit ?? net;
    }),
  );
});
