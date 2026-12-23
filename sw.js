"use strict";

/* Apenas o pequeno conjunto de arquivos que forma a interface da Agenda. */
const SCOPE = new URL(self.registration.scope);
const CACHE = "agenda:shell:" + SCOPE.pathname;
const LEGACY = "agenda-v2";
const HOME = new URL("./", SCOPE).href;
const INDEX = new URL("index.html", SCOPE).href;
const VERSION = new URL("version.json", SCOPE).pathname;
const ASSETS = new Map([
  ["manifest.webmanifest", /^(?:application\/(?:manifest\+json|json|octet-stream)|text\/plain)\b/i],
  ["icon-192.png", /^image\/png\b/i],
  ["icon-512.png", /^image\/png\b/i]
].map(([file, mime]) => [new URL(file, SCOPE).href, mime]));
const MARKER = /\bAPPV="(\d{4}\.\d{2}\.\d{2}-\d+)"/;
let navigation = 0;

function cleanURL(url) {
  const u = new URL(url);
  u.search = "";
  u.hash = "";
  return u.href;
}

function usable(response, type, expectedURL) {
  if (!response || !response.ok || response.type === "opaque" || response.type === "opaqueredirect")
    return false;
  if (response.url) {
    const actual = cleanURL(response.url);
    if (expectedURL === INDEX ? actual !== INDEX && actual !== HOME : actual !== expectedURL)
      return false;
  }
  return type.test(response.headers.get("Content-Type") || "");
}

async function keepPage(response, cache, serial) {
  if (!usable(response, /^text\/html\b/i, INDEX)) return false;
  const html = await response.clone().text();
  if (!MARKER.test(html)) return false;
  if (serial !== navigation) return true; // uma requisição mais recente já foi feita
  await cache.put(INDEX, response);
  return true;
}

async function keepAsset(cache, url, response) {
  if (usable(response, ASSETS.get(url), url)) await cache.put(url, response);
}

function getFresh(request, signal) {
  return fetch(request, signal ? {cache: "no-store", signal} : {cache: "no-store"});
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 8000);
    try {
      const cache = await caches.open(CACHE);
      const serial = navigation;
      await Promise.allSettled([
        getFresh(INDEX, stop.signal).then(response => keepPage(response, cache, serial)),
        ...Array.from(ASSETS.keys(), url => getFresh(url, stop.signal).then(response => keepAsset(cache, url, response)))
      ]);
    } catch (_) {
      // Permite a atualização do worker mesmo com armazenamento indisponível.
    } finally {
      clearTimeout(timer);
    }
    await self.skipWaiting();
  })());
});

async function migrate() {
  if (!(await caches.has(LEGACY))) return;
  const current = await caches.open(CACHE);
  const old = await caches.open(LEGACY);
  const ours = (await old.keys()).filter(req => {
    const plain = cleanURL(req.url);
    return plain === INDEX || plain === HOME || ASSETS.has(plain);
  });
  if (!(await current.match(INDEX))) {
    // Prefere a cópia da navegação normal; uma checagem antiga com ?v também serve.
    const ranked = ours.filter(r => cleanURL(r.url) === INDEX || cleanURL(r.url) === HOME)
                       .sort((a, b) => Number(a.url.includes("?")) - Number(b.url.includes("?")));
    for (const req of ranked) {
      const cached = await old.match(req);
      if (await keepPage(cached, current, navigation)) break;
    }
  }
  for (const url of ASSETS.keys()) {
    if (!(await current.match(url))) {
      const req = ours.find(r => cleanURL(r.url) === url);
      if (req) await keepAsset(current, url, await old.match(req));
    }
  }
  // Remove só os recursos conhecidos desta Agenda, não os de outros apps.
  // Não descarte um fallback legado se não conseguimos salvá-lo no cache novo.
  const hasPage = Boolean(await current.match(INDEX));
  const hasAsset = new Set();
  for (const url of ASSETS.keys()) if (await current.match(url)) hasAsset.add(url);
  for (let i = 0; i < ours.length; i += 32) {
    await Promise.all(ours.slice(i, i + 32).map(r => {
      const url = cleanURL(r.url);
      return (url === INDEX || url === HOME ? hasPage : hasAsset.has(url)) ? old.delete(r) : false;
    }));
  }
}

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    try { await migrate(); } catch (_) {}
    await self.clients.claim();
  })());
});

async function cached(key) {
  try { return await (await caches.open(CACHE)).match(key); }
  catch (_) { return undefined; }
}

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== SCOPE.origin) return;
  if (url.pathname === VERSION) {
    event.respondWith(getFresh(request));
    return;
  }
  const plain = cleanURL(url.href);
  const page = request.mode === "navigate" && (plain === HOME || plain === INDEX);
  if (!page && !ASSETS.has(plain)) return;
  const key = page ? INDEX : plain;
  const serial = page ? ++navigation : null;
  const stop = new AbortController();
  let hardTimer,softTimer;
  const hardTimeout=new Promise(resolve=>{hardTimer=setTimeout(()=>{stop.abort();resolve(undefined)},15000)});
  const response = Promise.race([getFresh(request,stop.signal).catch(() => undefined),hardTimeout]).finally(()=>clearTimeout(hardTimer));

  // Atualiza a cópia válida em paralelo; resposta de erro do servidor nunca entra no cache.
  const update = response.then(async fresh => {
    if (!fresh || !fresh.ok) return;
    const copy = fresh.clone();
    const cache = await caches.open(CACHE);
    if (page) await keepPage(copy, cache, serial);
    else await keepAsset(cache, plain, copy);
  });
  event.waitUntil(update.catch(() => {}));

  const slow=Symbol("rede lenta"),soft=new Promise(resolve=>{softTimer=setTimeout(()=>resolve(slow),3500)});
  event.respondWith(Promise.race([response,soft]).then(async fresh => {
    clearTimeout(softTimer);
    if (fresh!==slow && fresh && fresh.ok) return fresh;
    const copy=await cached(key);
    if(copy)return copy;
    if(fresh===slow)fresh=await response;
    return fresh || Response.error();
  }));
});
