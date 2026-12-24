// The Descent: reads $SINK's burns straight from Ink and renders the page.
// No wallet connection anywhere: everything here is public chain data.
(() => {
  // If a settings file ever fails to load, carry on with safe defaults so the
  // page (and the octopus) still works.
  const C = Object.assign({
    token: "", agentWallets: [], autoBurnSources: [],
    links: { buy: "https://www.hookit.fun/", x: "https://x.com/SinkOnInk", github: "https://github.com/SinkOnInk/Sink_Site" },
    rpc: "https://rpc-gel.inkonchain.com", explorer: "https://explorer.inkonchain.com",
    supply: 1_000_000_000, fallbackBlocks: 3_000, blockSeconds: 1, bigSink: 1_000_000,
    zones: [{ name: "Surface", from: 0 }, { name: "Twilight", from: 0.5 }, { name: "Midnight", from: 2 }, { name: "Abyss", from: 5 }, { name: "Seafloor", from: 10 }],
  }, window.SINK_CONFIG || {});
  const FEED = window.SINK_FEED || {
    ambient: { Surface: ["Bright water up here. Every trade above sends a little more of us down."], Twilight: ["The light is thinning."], Midnight: ["No sunlight reaches this far."], Abyss: ["Pressure everywhere. Quiet everywhere."], Seafloor: ["The bottom. Gold in the silt."] },
    events: { agent: ["Octi-Agent dive: {amt} $SINK pulled under."], auto: ["Another {amt} $SINK drifting down."], holder: ["A holder sank {amt} $SINK."], big: ["Something heavy hit the water: {amt} $SINK."], zone: "We just crossed into the {zone}." },
  };
  // Each page has only some sections. Lookups for sections that aren't on this
  // page return a detached stand-in, so the same code runs on every page.
  const spare = {};
  const $ = (id) => document.getElementById(id) || (spare[id] ||= document.createElement(id === "octo" ? "div" : "span"));
  const has = (id) => !!document.getElementById(id);
  const isAddr = (a) => /^0x[0-9a-fA-F]{40}$/.test(a || "");
  const PREVIEW = !isAddr(C.token);
  // Sample numbers only when asked for (?sample or ?depth=) or when opened from
  // a computer. The public site before launch shows the real state: nothing yet.
  const SAMPLE = PREVIEW && (/[?&](sample|depth)=?/.test(location.search) || location.protocol === "file:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname));
  const params = new URLSearchParams(location.search);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const TRANSFER = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
  const pad = (a) => "0x" + a.toLowerCase().replace(/^0x/, "").padStart(64, "0");
  const ZERO = "0x0000000000000000000000000000000000000000";
  const DEAD = "0x000000000000000000000000000000000000dead";
  const ONE = 10n ** 18n, TOTAL = BigInt(C.supply) * ONE;
  const lower = (list) => (list || []).map((a) => a.toLowerCase());
  const AGENTS = lower(C.agentWallets), AUTO = lower(C.autoBurnSources);

  // ---------------------------------------------------------------- formatting
  const tokens = (wei) => Number(wei / 10n ** 14n) / 1e4; // to whole tokens, 4 decimals
  function fmt(n) {
    if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
    if (n >= 1e6) return (n / 1e6).toFixed(2) + "M";
    if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
    return Math.round(n).toLocaleString("en-US");
  }
  const fmtInt = (n) => Math.round(n).toLocaleString("en-US");
  const short = (a) => a.slice(0, 6) + "…" + a.slice(-4);
  function ago(ts) {
    const s = Math.max(0, Math.round(Date.now() / 1000 - ts));
    if (s < 60) return "just now";
    if (s < 3600) return Math.floor(s / 60) + "m ago";
    if (s < 86400) return Math.floor(s / 3600) + "h ago";
    return Math.floor(s / 86400) + "d ago";
  }
  const clock = (ts) => new Date(ts * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  function hash(n) { let x = Math.imul(n ^ 0x9e3779b9, 2654435761) >>> 0; x ^= x >>> 15; return x >>> 0; }

  // ---------------------------------------------------------------- chain reads
  async function rpc(method, params) {
    const r = await fetch(C.rpc, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
    const j = await r.json();
    if (j.error) throw new Error(j.error.message);
    return j.result;
  }

  // Burns come from the explorer (one call each, with timestamps). If it's down,
  // fall back to the RPC, which only allows 1,000 blocks per log query.
  async function burnsFromExplorer() {
    const out = [];
    for (const to of [ZERO, DEAD]) {
      const r = await fetch(`${C.explorer}/api/v2/addresses/${to}/token-transfers?type=ERC-20&filter=to&token=${C.token}`);
      if (!r.ok) throw new Error("explorer " + r.status);
      for (const i of (await r.json()).items || []) {
        out.push({ from: String(i.from?.hash || "").toLowerCase(), amount: tokens(BigInt(i.total?.value || "0")),
          ts: Date.parse(i.timestamp) / 1000, tx: i.transaction_hash });
      }
    }
    return out;
  }
  async function burnsFromRpc() {
    const head = parseInt(await rpc("eth_blockNumber", []), 16);
    const headTs = parseInt((await rpc("eth_getBlockByNumber", ["0x" + head.toString(16), false])).timestamp, 16);
    const out = [], step = 1000;
    for (let end = head; end > head - C.fallbackBlocks; end -= step) {
      const start = Math.max(0, end - step + 1);
      const logs = await rpc("eth_getLogs", [{ address: C.token, fromBlock: "0x" + start.toString(16), toBlock: "0x" + end.toString(16),
        topics: [TRANSFER, null, [pad(ZERO), pad(DEAD)]] }]);
      for (const l of logs) out.push({ from: "0x" + l.topics[1].slice(26), amount: tokens(BigInt(l.data)),
        ts: headTs - (head - parseInt(l.blockNumber, 16)) * C.blockSeconds, tx: l.transactionHash });
    }
    return out;
  }

  async function readChain() {
    const supply = BigInt(await rpc("eth_call", [{ to: C.token, data: "0x18160ddd" }, "latest"]));
    let burns;
    try { burns = await burnsFromExplorer(); }
    catch (e) { console.warn("Explorer unavailable, using RPC", e); burns = await burnsFromRpc().catch(() => []); }
    burns.sort((a, b) => b.ts - a.ts);

    let holders = null;
    try {
      const t = await fetch(`${C.explorer}/api/v2/tokens/${C.token}`).then((r) => r.json());
      holders = Number(t.holders_count ?? t.holders) || null;
    } catch { /* the explorer is optional */ }

    return { burned: TOTAL - supply, supply, burns, holders };
  }

  function prelaunch() {
    return { burned: 0n, supply: TOTAL, burns: [], holders: null };
  }
  function sampleChain() {
    const pct = params.has("depth") ? Number(params.get("depth")) : 1.37;
    const burned = BigInt(Math.round(pct * 1e4)) * TOTAL / 1_000_000n;
    const now = Date.now() / 1000;
    const kinds = ["auto", "auto", "agent", "auto", "holder", "auto", "agent", "auto", "auto", "auto"];
    const amounts = [41_200, 18_950, 2_400_000, 66_310, 250_000, 9_870, 840_000, 120_400, 33_050, 5_600];
    const burns = kinds.map((k, i) => ({ from: k === "agent" ? "0xa9e0000000000000000000000000000000000a9e" : k === "auto" ? "0xb0b0000000000000000000000000000000000b0b" : "0x5e5e000000000000000000000000000000005e5e",
      kind: k, amount: amounts[i], ts: now - (i * 1500 + 140 + (i % 3) * 400), tx: "0x" + "ab".repeat(32) }));
    return { burned, supply: TOTAL - burned, burns, holders: 1284 };
  }

  const kindOf = (b) => b.kind || (AGENTS.includes(b.from) ? "agent" : AUTO.includes(b.from) ? "auto" : "holder");
  const kindLabel = { auto: "Auto-burn", agent: "Octi-Agent", holder: "Holder" };

  // ---------------------------------------------------------------- depth and zones
  function zoneFor(pct) {
    let i = 0;
    C.zones.forEach((z, k) => { if (pct >= z.from) i = k; });
    return i;
  }
  function gaugeFill(pct, zi) {
    const n = C.zones.length, from = C.zones[zi].from;
    const to = zi + 1 < n ? C.zones[zi + 1].from : from * 2 || 1;
    const frac = Math.min(1, Math.max(0, (pct - from) / (to - from)));
    return ((zi + frac) / n) * 100;
  }

  let currentZone = -1;
  function applyZone(zi) {
    if (zi === currentZone) return;
    currentZone = zi;
    const name = C.zones[zi].name;
    document.body.className = "zone-" + name.toLowerCase();
    $("zone-badge").textContent = name;
    [...$("zone-list").children].forEach((li, k) => li.classList.toggle("here", k === zi));
    // depth unlocks: more glowing life and more octopus shadows the deeper we go
    const glow = $("glow"); glow.innerHTML = "";
    if (!reduced) for (let i = 0; i < [0, 8, 18, 28, 38][zi]; i++) {
      const p = document.createElement("i"), size = 2 + (hash(i + 7) % 5);
      p.style.cssText = `left:${hash(i) % 100}vw;top:${100 + (hash(i + 3) % 30)}vh;width:${size}px;height:${size}px;animation-duration:${22 + (hash(i + 5) % 26)}s;animation-delay:-${hash(i + 9) % 40}s;opacity:${0.4 + (hash(i + 11) % 50) / 100}`;
      glow.appendChild(p);
    }
    const shadows = $("shadows"); shadows.innerHTML = "";
    for (let i = 0; i < [0, 0, 1, 2, 3][zi]; i++) {
      const w = 260 + i * 90;
      shadows.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 200 200" width="${w}" style="left:${[8, 62, 30][i]}vw;top:${[30, 55, 75][i]}vh;animation-duration:${14 + i * 5}s"><path fill="#000" d="M100 20c38 0 60 28 56 62-2 18-12 30-24 38 10 14 28 22 40 18-6 16-30 16-46 4 4 18 18 30 30 34-16 8-36-2-44-20-4 20-14 34-26 38 0-20 6-36 14-46-14 10-34 12-46 4 14-2 28-12 34-24-16 6-36 2-46-10 18 0 34-8 40-18-14-8-24-22-26-40-4-34 18-60 54-60z"/></svg>`);
    }
  }

  // ---------------------------------------------------------------- render
  function renderDepth(d) {
    const pct = Number(d.burned * 1_000_000n / TOTAL) / 10_000;
    const zi = zoneFor(pct);
    applyZone(zi);
    $("d-pct").textContent = pct.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "%";
    $("pill-depth").textContent = $("d-pct").textContent + " · " + C.zones[zi].name;
    $("d-zone").textContent = C.zones[zi].name;
    const next = C.zones[zi + 1];
    $("d-next").textContent = next ? `Next: the ${next.name} at ${next.from}%.` : "This is the bottom.";
    $("d-burned").textContent = fmt(tokens(d.burned)) + " $SINK";
    $("d-supply").textContent = fmt(tokens(d.supply)) + " $SINK";
    $("d-holders").textContent = d.holders ? fmtInt(d.holders) : "—";
    $("gauge-fill").style.height = gaugeFill(pct, zi) + "%";
    return zi;
  }

  function renderSinks(burns) {
    const list = $("sink-list"); list.innerHTML = "";
    $("sink-empty").hidden = burns.length > 0;
    for (const b of burns.slice(0, 12)) {
      const k = kindOf(b), li = el("li");
      const left = el("span", "amt", fmt(b.amount) + " $SINK");
      const tag = el("span", "tag " + (b.amount >= C.bigSink ? "big" : k), b.amount >= C.bigSink ? "Big sink" : kindLabel[k]);
      const when = el("span", "when");
      if (PREVIEW) when.textContent = ago(b.ts);
      else { const a = el("a", null, ago(b.ts)); a.href = `${C.explorer}/tx/${b.tx}`; a.target = "_blank"; a.rel = "noopener"; when.appendChild(a); }
      li.append(left, tag, when); list.appendChild(li);
    }
  }

  const seen = new Set();
  function dropCoins(burns, initial) {
    const col = $("column");
    if (!col) return;
    const fresh = burns.filter((b) => !seen.has(b.tx + b.amount));
    fresh.forEach((b) => seen.add(b.tx + b.amount));
    const toDrop = (initial ? burns.slice(0, 6) : fresh.slice(0, 6)).reverse();
    toDrop.forEach((b, i) => setTimeout(() => {
      const size = Math.round(Math.min(64, 22 + Math.log10(Math.max(10, b.amount)) * 6));
      const c = el("span", "coin"); c.style.cssText = `width:${size}px;height:${size}px;font-size:${size * 0.55}px;left:calc(50% - ${size / 2}px + ${(hash(i + 1) % 60) - 30}px)`;
      col.appendChild(c);
      setTimeout(() => {
        c.remove();
        const s = el("span", "splash"); s.style.setProperty("--s", b.amount >= C.bigSink ? 18 : 8); col.appendChild(s);
        if (!initial && window.FX) FX.sound.plink(b.amount >= C.bigSink ? 1 : 0.4);
        setTimeout(() => s.remove(), 1200);
      }, 4300);
    }, i * 900));
  }

  function renderFeed(zi, burns) {
    const zone = C.zones[zi].name, lines = FEED.ambient[zone] || FEED.ambient.Surface;
    const items = [];
    const hourNow = Math.floor(Date.now() / 3_600_000);
    for (let h = 0; h < 6; h++) {
      const hi = hourNow - h;
      items.push({ ts: hi * 3600 + 60, text: lines[(hash(Math.floor(hi / 24)) + hi) % lines.length] });
    }
    const notable = burns.filter((b) => b.amount >= C.bigSink || kindOf(b) === "agent").slice(0, 4);
    const routine = burns.filter((b) => !notable.includes(b)).slice(0, 2);
    for (const b of [...notable, ...routine]) {
      const pool = b.amount >= C.bigSink ? FEED.events.big : FEED.events[kindOf(b)];
      items.push({ ts: b.ts, event: true, text: pool[hash(Math.round(b.ts)) % pool.length].replace("{amt}", fmt(b.amount)) });
    }
    try {
      const last = Number(localStorage.getItem("sink-zone") ?? -1);
      if (last >= 0 && zi > last) items.push({ ts: Date.now() / 1000, event: true, text: FEED.events.zone.replace("{zone}", zone) });
      localStorage.setItem("sink-zone", String(zi));
    } catch { /* storage is optional */ }
    items.sort((a, b) => b.ts - a.ts);
    const list = $("feed-list"); list.innerHTML = "";
    for (const it of items.slice(0, 10)) {
      const li = el("li", it.event ? "event" : "");
      li.append(el("time", null, clock(it.ts)), el("p", null, it.text));
      list.appendChild(li);
    }
  }

  // ---------------------------------------------------------------- sonar boosts
  let boosts = [];
  async function loadBoosts() {
    if (PREVIEW && !SAMPLE) { boosts = []; }
    else if (PREVIEW) {
      const now = Date.now();
      boosts = [
        { x: "deepdiver", wallet: "0x71C2000000000000000000000000000000004aE1", post: "#", start: new Date(now - 2.2 * 3.6e6).toISOString(), hours: 6 },
        { x: "inkmaxi", wallet: "0x9b10000000000000000000000000000000000F03", post: "#", start: new Date(now - 4.9 * 3.6e6).toISOString(), hours: 6 },
      ];
    } else {
      try { boosts = await fetch("data/boosts.json", { cache: "no-store" }).then((r) => r.json()); } catch { boosts = []; }
    }
    renderBoosts();
  }
  function renderBoosts() {
    const now = Date.now();
    const active = boosts.filter((b) => isAddr(b.wallet) && now < Date.parse(b.start) + b.hours * 3.6e6)
      .sort((a, b) => Date.parse(b.start) - Date.parse(a.start));
    const list = $("boost-list"); list.innerHTML = "";
    $("boost-empty").hidden = active.length > 0;
    for (const b of active) {
      const li = el("li");
      const who = el("span", "amt");
      const xa = el("a", null, "@" + String(b.x || "").replace(/^@/, "")); xa.href = b.post && b.post !== "#" ? b.post : `https://x.com/${b.x}`; xa.target = "_blank"; xa.rel = "noopener";
      who.append(xa, document.createTextNode(" · "));
      const wa = el("a", null, short(b.wallet)); wa.href = `${C.explorer}/address/${b.wallet}`; wa.target = "_blank"; wa.rel = "noopener";
      who.append(wa);
      const left = Math.max(0, Date.parse(b.start) + b.hours * 3.6e6 - now) / 1000;
      const h = Math.floor(left / 3600), m = Math.floor((left % 3600) / 60), s = Math.floor(left % 60);
      li.append(who, el("span", "tag big", "1.25x"), el("span", "left", `${h}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s left`));
      list.appendChild(li);
    }
  }

  // ---------------------------------------------------------------- static bits
  function renderStatic() {
    const zl = $("zone-list");
    C.zones.forEach((z) => zl.appendChild(el("li", null, z.name)));
    // Each row: label, total %, and the coloured parts that make it up.
    const fees = [
      { label: "Holders", parts: [[0.75, "#5CF2E0"], [0.5, "#9B7BFF"]], more: [
        ["0.75%", "#5CF2E0", "Paid to every holder as ETH, every hour, automatically. Built into the coin on Hookit."],
        ["0.50%", "#9B7BFF", "Sent from the creator wallet to the Octi-Agents, who spend it on holders: buy-and-burns that push the depth, holder airdrops, and Sonar Boost bonuses. Every move is on-chain and shown on the Seafloor."],
      ] },
      { label: "Auto-burn", parts: [[0.5, "#F7CF55"]] },
      { label: "Creator: team, site and development", parts: [[0.75, "#C08CFF"]] },
      { label: "Hookit and HKT holders", parts: [[0.4, "#ECEAF7"]] },
    ];
    const bars = $("fee-bars");
    for (const f of fees) {
      const total = Math.round(f.parts.reduce((s, [v]) => s + v, 0) * 100) / 100;
      const row = el("div", "bar"), track = el("span", "track");
      for (const [v, c] of f.parts) { const seg = el("i"); seg.style.width = (v / 2.9) * 100 + "%"; seg.style.setProperty("--c", c); track.appendChild(seg); }
      const label = el("span", null, f.label);
      row.append(label, track, el("b", null, total + "%"));
      if (!f.more) { bars.appendChild(row); continue; }
      // the holders row opens to show where its two parts come from
      const box = el("details", "bar-more"), sum = el("summary");
      sum.appendChild(row);
      const list = el("ul", "split");
      for (const [pct, c, text] of f.more) { const li = el("li"); li.style.setProperty("--c", c); li.append(el("b", null, pct), el("span", null, text)); list.appendChild(li); }
      box.append(sum, list); bars.appendChild(box);
    }
    for (const id of ["buy-top", "buy-hero"]) { const a = $(id); a.href = C.links.buy; a.target = "_blank"; a.rel = "noopener"; }
    for (const id of ["x-handle", "x-foot"]) { const a = $(id); a.href = C.links.x; a.target = "_blank"; a.rel = "noopener"; }
    const gh = $("gh-foot"); gh.href = C.links.github; gh.target = "_blank"; gh.rel = "noopener";
    $("x-handle").textContent = "@" + C.links.x.split("/").pop();
    $("ca").textContent = PREVIEW ? "not live yet" : C.token;
    $("ca-hero").textContent = PREVIEW ? "not live yet" : short(C.token);
    $("preview-note").hidden = !PREVIEW;
    if (PREVIEW && !SAMPLE) {
      $("preview-note").textContent = "$SINK hasn't launched yet. The live numbers appear here the moment it does.";
      $("sink-empty").textContent = "Nothing has sunk yet. The descent begins at launch.";
      $("boost-empty").textContent = "Sonar Boosts open after launch.";
    }
    $("copy-ca").addEventListener("click", async () => {
      if (PREVIEW) { $("copy-note").textContent = "The contract address goes up at launch."; return; }
      try { await navigator.clipboard.writeText(C.token); $("copy-note").textContent = "Contract copied."; }
      catch { $("copy-note").textContent = C.token; }
    });
  }

  // ---------------------------------------------------------------- run
  let first = true;
  async function refresh() {
    let d;
    try { d = PREVIEW ? (SAMPLE ? sampleChain() : prelaunch()) : await readChain(); }
    catch (e) { console.error("Couldn't read the chain", e); return; }
    const zi = renderDepth(d);
    renderSinks(d.burns);
    renderFeed(zi, d.burns);
    dropCoins(d.burns, first);
    first = false;
  }

  const safely = (name, fn) => { try { fn(); } catch (e) { console.error(name + " failed", e); } };
  safely("page setup", renderStatic);
  if (has("octo")) safely("octopus", () => Octi.mount($("octo"), {
    theme: "neon",
    zone: () => Math.max(0, currentZone),
    lines: () => FEED.ambient[C.zones[Math.max(0, currentZone)].name] || [],
    whisper: $("whisper"),
  }));
  const opt = (id) => document.getElementById(id);
  safely("atmosphere", () => FX.start({
    grainEl: opt("grain"), snowCanvas: opt("snow"), torchEl: opt("torch"),
    markCanvas: opt("word"), markText: "SINK",
    waveCanvas: opt("wave"), soundBtn: opt("sound"),
    zone: () => Math.max(0, currentZone),
  }));
  refresh();
  loadBoosts();
  setInterval(refresh, 60_000);
  setInterval(loadBoosts, 120_000);
  setInterval(renderBoosts, 1000);
})();
