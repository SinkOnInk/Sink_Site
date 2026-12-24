// Cloudflare Worker "sink-site": serves The Descent straight from the public
// GitHub repo, so every push to main goes live within about 5 minutes.
const REPO = "https://raw.githubusercontent.com/SinkOnInk/Sink_Site/main";
const TYPES = {
  html: "text/html; charset=utf-8", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8",
  json: "application/json; charset=utf-8", woff2: "font/woff2", png: "image/png", jpg: "image/jpeg",
  webp: "image/webp", svg: "image/svg+xml", ico: "image/x-icon", mp4: "video/mp4", txt: "text/plain; charset=utf-8",
};
const BLOCKED = ["/worker/", "/README.md"];

export default {
  async fetch(request) {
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
    const r = await fetch(REPO + encodeURI(path), { cf: { cacheTtl: live ? 30 : 300, cacheEverything: true } });
    if (!r.ok) return notFound();

    const headers = new Headers({
      "content-type": TYPES[ext],
      "cache-control": live ? "no-cache" : "public, max-age=300",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
    });
    return new Response(request.method === "HEAD" ? null : r.body, { headers });
  },
};

function notFound() {
  return new Response("Not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
}
