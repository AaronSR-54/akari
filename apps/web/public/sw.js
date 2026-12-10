/* Service worker de akari.
 * Estrategia: pre-cachea el shell público (nunca datos financieros), sirve la
 * navegación con red primero y respaldo en caché, y deja fuera Supabase y
 * cualquier origen distinto. Bumpear SW_VERSION cuando cambie la estrategia
 * o haya que invalidar las cachés anteriores.
 */
const SW_VERSION = 'v1';
const CACHE_PREFIX = 'akari-';
const CACHE_NAME = `${CACHE_PREFIX}${SW_VERSION}`;

const PRECACHE_URLS = [
  '/',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
];

const OFFLINE_HTML = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>Sin conexión · akari</title>
    <style>
      html, body { height: 100%; }
      body {
        margin: 0;
        display: grid;
        place-items: center;
        padding: 24px;
        background: Canvas;
        color: CanvasText;
        font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
        text-align: center;
      }
      main { max-width: 28rem; }
      p { line-height: 1.5; }
      a { color: inherit; font-weight: 600; }
    </style>
  </head>
  <body>
    <main>
      <h1>Sin conexión</h1>
      <p>akari no ha podido cargar esta pantalla. Tus datos siguen guardados en este dispositivo.</p>
      <p><a href="/">Reintentar</a></p>
    </main>
  </body>
</html>`;

function offlineResponse() {
  return new Response(OFFLINE_HTML, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

function isSameOrigin(url) {
  return url.origin === self.location.origin;
}

function isStaticAsset(url) {
  return (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.startsWith('/banks/')
  );
}

function isRscRequest(request, url) {
  return request.headers.get('RSC') === '1' || url.searchParams.has('_rsc');
}

async function cacheUrl(cache, url) {
  try {
    const response = await fetch(url, { cache: 'reload' });
    if (response.ok) {
      await cache.put(url, response.clone());
      return response;
    }
  } catch {
    // Un recurso opcional caído no debe invalidar el resto del shell.
  }
  return undefined;
}

function extractShellAssets(html) {
  const assets = new Set();
  const pattern = /(?:src|href)="(\/_next\/static\/[^"]+)"/g;
  for (const match of html.matchAll(pattern)) {
    if (match[1]) assets.add(match[1]);
  }
  return assets;
}

async function precacheCssAssets(cache, assets) {
  const referenced = new Set();
  const cssAssets = [...assets].filter((url) => url.endsWith('.css'));

  await Promise.allSettled(
    cssAssets.map(async (cssUrl) => {
      const cached = await cache.match(cssUrl);
      const response = cached ?? (await cacheUrl(cache, cssUrl));
      if (!response) return;
      const css = await response.text();
      for (const match of css.matchAll(/url\((['"]?)([^'")]+)\1\)/g)) {
        const raw = match[2];
        if (!raw || raw.startsWith('data:') || raw.startsWith('http')) continue;
        const resolved = new URL(raw, new URL(cssUrl, self.location.origin));
        if (resolved.origin === self.location.origin) {
          referenced.add(`${resolved.pathname}${resolved.search}`);
        }
      }
    }),
  );

  await Promise.allSettled([...referenced].map((url) => cacheUrl(cache, url)));
}

async function precache() {
  const cache = await caches.open(CACHE_NAME);

  await Promise.allSettled(PRECACHE_URLS.map((url) => cacheUrl(cache, url)));

  const shell = await cache.match('/');
  if (!shell) return;

  const html = await shell.clone().text();
  const assets = extractShellAssets(html);
  await Promise.allSettled([...assets].map((url) => cacheUrl(cache, url)));
  await precacheCssAssets(cache, assets);
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch {
    return (await cache.match(request)) ?? Response.error();
  }
}

async function networkFirstNavigation(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch {
    return (
      (await cache.match(request)) ??
      (await cache.match('/')) ??
      offlineResponse()
    );
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const networkPromise = fetch(request)
    .then(async (response) => {
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })
    .catch(() => undefined);

  if (cached) return cached;
  return (await networkPromise) ?? Response.error();
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      await precache();
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    void self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (!isSameOrigin(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (isRscRequest(request, url)) {
    event.respondWith(networkFirst(request));
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  event.respondWith(networkFirst(request));
});
