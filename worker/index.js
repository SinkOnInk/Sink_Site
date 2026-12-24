// Cloudflare Worker "sink-site": serves The Descent straight from the public
// GitHub repo, so every push to main goes live within about 5 minutes.
//
// GitHub's raw file server sometimes turns away requests from shared cloud
// addresses. So each file is fetched from raw GitHub first, then from the
// jsDelivr CDN, and every good copy is kept as a backup to serve if both fail.
// Failed fetches are never cached.
const SOURCES = [
  "https://raw.githubusercontent.com/SinkOnInk/Sink_Site/main",
  "https://cdn.jsdelivr.net/gh/SinkOnInk/Sink_Site@main",
];
const TYPES = {
  html: "text/html; charset=utf-8", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8",
  json: "application/json; charset=utf-8", woff2: "font/woff2", png: "image/png", jpg: "image/jpeg",
  webp: "image/webp", svg: "image/svg+xml", ico: "image/x-icon", mp4: "video/mp4", txt: "text/plain; charset=utf-8",
};
const BLOCKED = ["/worker/", "/README.md"];

export default {
  async fetch(request, env, ctx) {
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
    const url = new URL(request.url);
    let path;
    try { path = decodeURIComponent(url.pathname); } catch { return notFound(); }
    if (path === "/" || path === "/index") path = "/index.html";
    else if (path.endsWith("/")) path = path.slice(0, -1);
    // clean page links: /seafloor serves seafloor.html
    if (!/\.[a-z0-9]+$/i.test(path.split("/").pop())) path += ".html";
    const ext = (path.split("/").pop().split(".")[1] || "").toLowerCase();
    if (path.includes("..") || path.includes("/.") || !TYPES[ext] || BLOCKED.some((b) => path.startsWith(b))) return notFound();

    const live = path === "/data/boosts.json"; // boosts change often, so cache them briefly
    const ttl = live ? 30 : 300;
    const backupKey = new Request("https://backup.sinkit.fun" + path);
    const cache = caches.default;

    let body = null;
    for (const base of SOURCES) {
      try {
        const r = await fetch(base + encodeURI(path), { cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": ttl, "300-599": 0 } } });
        if (r.ok) { body = await r.arrayBuffer(); break; }
      } catch { /* try the next source */ }
    }

    if (body) {
      ctx.waitUntil(cache.put(backupKey, new Response(body, { headers: { "content-type": TYPES[ext], "cache-control": "public, max-age=1209600" } })));
    } else {
      const saved = await cache.match(backupKey);
      if (!saved) return notFound();
      body = await saved.arrayBuffer();
    }

    const headers = new Headers({
      "content-type": TYPES[ext],
      "cache-control": live ? "no-cache" : "public, max-age=300",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
    });
    return new Response(request.method === "HEAD" ? null : body, { headers });
  },
};

function notFound() {
  return new Response("Not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
}
