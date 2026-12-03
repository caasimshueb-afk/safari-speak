// Safari Speak offline support. Pages and photos are saved on first visit and refreshed in the background.
// Change VERSION if you ever want every visitor to throw away their saved copy.
const VERSION = "ss-v14";
const PRECACHE = [
 "./",
 "index.html",
 "phrasebook.html",
 "thanks.html",
 "manifest.webmanifest",
 "favicon.ico",
 "articles/getting-around-nairobi-and-beyond.html",
 "articles/money-and-mpesa-for-visitors.html",
 "articles/what-to-pack-for-a-kenya-safari.html",
 "destinations/amboseli.html",
 "destinations/diani-beach.html",
 "destinations/lake-nakuru.html",
 "destinations/lamu-old-town.html",
 "destinations/maasai-mara.html",
 "destinations/mount-kilimanjaro.html",
 "destinations/ngorongoro-crater.html",
 "destinations/serengeti.html",
 "destinations/zanzibar.html",
 "downloads/safari-speak-10-phrases.pdf",
 "images/amboseli.webp",
 "images/diani-beach.webp",
 "images/icon-180.png",
 "images/icon-192.png",
 "images/icon-48.png",
 "images/icon-512.png",
 "images/lake-nakuru.webp",
 "images/lamu-old-town.webp",
 "images/logo-256-dark.png",
 "images/logo-256.png",
 "images/maasai-mara.webp",
 "images/mount-kilimanjaro.webp",
 "images/ngorongoro-crater.webp",
 "images/og-image.png",
 "images/serengeti.webp",
 "images/teacher.webp",
 "images/zanzibar.webp"
];
self.addEventListener("install", function(e){
  e.waitUntil((async function(){ const c = await caches.open(VERSION); await Promise.all(PRECACHE.map(function(u){ return c.add(u).catch(function(){}); })); await self.skipWaiting(); })());
});
self.addEventListener("activate", function(e){
  e.waitUntil((async function(){ for (const k of await caches.keys()) { if (k.indexOf("ss-") === 0 && k !== VERSION) await caches.delete(k); } await self.clients.claim(); })());
});
self.addEventListener("fetch", function(e){
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.indexOf("/video/") > -1) return;
  e.respondWith(req.headers.has("range") ? ranged(req) : swr(e, req));
});
async function swr(e, req){
  const cache = await caches.open(VERSION);
  const hit = await cache.match(req, {ignoreSearch: true});
  const net = fetch(req).then(function(r){ if (r && r.ok && r.type === "basic") cache.put(req, r.clone()); return r; }).catch(function(){ return null; });
  if (hit) { e.waitUntil(net); return hit; }
  const r = await net;
  if (r) return r;
  if (req.mode === "navigate") { const home = await cache.match("index.html"); if (home) return home; }
  return Response.error();
}
async function ranged(req){
  const cache = await caches.open(VERSION);
  let res = await cache.match(req.url);
  if (!res) { try { const full = await fetch(req.url); if (full.ok) { cache.put(req.url, full.clone()); res = full; } } catch (err) {} }
  if (!res) return fetch(req);
  const buf = await res.arrayBuffer(), m = /bytes=(\d*)-(\d*)/.exec(req.headers.get("range") || "");
  const start = m && m[1] ? +m[1] : 0, end = m && m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), {status: 206, statusText: "Partial Content", headers: {"Content-Type": res.headers.get("Content-Type") || "audio/mpeg", "Content-Range": "bytes " + start + "-" + end + "/" + buf.byteLength, "Content-Length": String(end - start + 1)}});
}
