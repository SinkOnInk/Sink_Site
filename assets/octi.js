// The Octi-Agent, alive. Drifting tentacles, eyes that follow you and narrow
// when you get close, a glow that grows with depth, ink-cloud vanishing acts
// and cryptic whispers. Needs octopus.js (OL, coin) loaded first.
window.Octi = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Visitors who ask for less motion still get a living creature, just calmer:
  // breathing, blinking, eyes that follow, small sways. No darting or drifting.
  const MS = reduced ? 0.35 : 1;
  const THEMES = {
    cartoon: { P: "#7A45C2", PD: "#55308F", PL: "#9C6BE0", CUP: "#C9A8F0", line: () => OL, white: "#fff", blush: 0.8, shineOp: 1, rim: 16 },
    // neon: a dark body outlined in iridescent light, eyes glowing in the black
    neon:    { P: "#170D2C", PD: "#0F0822", PL: "#3B2470", CUP: "#2A1C4A", line: () => "url(#octi-rim)", white: "#F6F1FF", blush: 0.18, shineOp: 0.5, rim: 9 },
  };
  let TH = THEMES.cartoon, P = TH.P, PD = TH.PD, PL = TH.PL, CUP = TH.CUP, LINE = OL;

  // ------------------------------------------------------------- colour helpers
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => t * t * (3 - 2 * t);

  // ------------------------------------------------------------- tentacles that sway
  // Each point moves more the further it is from the tentacle's root, as a wave travelling outward.
  const TENTACLES = [
    { d: "M360 470 C345 560 360 650 410 720 C430 748 470 740 462 712", w: 62, c: PD, amp: 22, ph: 0.0, sp: 1.1 },
    { d: "M445 470 C470 550 500 620 560 650 C590 664 612 640 594 622", w: 62, c: PD, amp: 22, ph: 2.1, sp: 1.0 },
    { d: "M250 420 C165 455 112 548 150 615 C175 660 236 650 230 610 C226 585 196 590 200 605", w: 66, c: P, amp: 26, ph: 4.0, sp: 0.9,
      cups: [[150, 560, 10], [158, 600, 9], [118, 520, 9]] },
    { d: "M552 420 C640 455 690 548 652 615 C627 660 566 650 572 610 C576 585 606 590 602 605", w: 66, c: P, amp: 26, ph: 1.3, sp: 0.95,
      cups: [[652, 560, 10], [645, 600, 9], [684, 520, 9]] },
    "coin",
    { d: "M300 452 C246 520 244 604 282 664 C300 694 340 712 366 696", w: 56, c: P, amp: 7, ph: 3.0, sp: 1.3,
      cups: [[262, 560, 9], [266, 612, 9], [300, 680, 8]] },
    { d: "M500 452 C554 520 556 604 518 664 C500 694 460 712 434 696", w: 56, c: P, amp: 7, ph: 0.6, sp: 1.25,
      cups: [[538, 560, 9], [534, 612, 9], [500, 680, 8]] },
  ];

  function prepTentacle(t) {
    const nums = t.d.match(/-?\d+(\.\d+)?/g).map(Number);
    const parts = t.d.split(/-?\d+(?:\.\d+)?/); // the letters and spaces between numbers
    const pts = []; for (let i = 0; i < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
    const [bx, by] = pts[0];
    const L = Math.max(...pts.map(([x, y]) => Math.hypot(x - bx, y - by)));
    return { ...t, parts, pts, bx, by, L, cups: t.cups || [] };
  }
  function disp(t, x, y, time) {
    const r = Math.hypot(x - t.bx, y - t.by) / t.L;
    const a = time * t.sp + t.ph - r * 2.4;
    return [x + t.amp * MS * r * Math.sin(a), y + t.amp * MS * 0.45 * r * Math.cos(a * 0.9)];
  }
  function pathAt(t, time) {
    let s = t.parts[0];
    t.pts.forEach(([x, y], i) => {
      const [X, Y] = i === 0 ? [x, y] : disp(t, x, y, time);
      s += X.toFixed(1) + t.parts[2 * i + 1] + Y.toFixed(1) + t.parts[2 * i + 2];
    });
    return s;
  }

  // ------------------------------------------------------------- build the creature
  function build(svg, theme) {
    TH = THEMES[theme] || THEMES.cartoon; P = TH.P; PD = TH.PD; PL = TH.PL; CUP = TH.CUP; LINE = TH.line();
    svg.innerHTML = "";
    svg.style.overflow = "visible";
    const defs = el("defs", {}, svg);
    defs.innerHTML = `<filter id="octi-glow" x="-100%" y="-100%" width="300%" height="300%">
        <feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <linearGradient id="octi-rim" gradientUnits="userSpaceOnUse" x1="140" y1="110" x2="660" y2="760">
        <stop offset="0" stop-color="#C08CFF"/><stop offset=".35" stop-color="#FF7AD9"/><stop offset=".62" stop-color="#5CF2E0"/><stop offset="1" stop-color="#F7CF55"/></linearGradient>
      <filter id="octi-eyeglow" x="-80%" y="-80%" width="260%" height="260%">
        <feGaussianBlur stdDeviation="14" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <radialGradient id="octi-eyehalo"><stop offset="0" stop-color="#F6F1FF" stop-opacity=".45"/><stop offset=".5" stop-color="#C08CFF" stop-opacity=".12"/><stop offset="1" stop-color="#C08CFF" stop-opacity="0"/></radialGradient>
      <radialGradient id="octi-halo"><stop offset="0" stop-color="currentColor" stop-opacity=".35"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient>`;

    const halo = el("circle", { cx: 400, cy: 430, r: 360, fill: "url(#octi-halo)", class: "octi-halo" }, svg);
    const ink = el("g", { class: "octi-ink" }, svg);
    const root = el("g", {}, svg);       // drift and dart
    const body = el("g", {}, root);      // fades out when it vanishes
    const T = [];
    let coinG;
    for (const spec of TENTACLES) {
      if (spec === "coin") { coinG = el("g", {}, body); coinG.innerHTML = coin(400, 606, 118, "S", -6).split(OL).join(LINE); continue; }
      const t = prepTentacle(spec);
      t.c = spec.c === THEMES.cartoon.P ? P : PD;
      t.outline = el("path", { fill: "none", stroke: LINE, "stroke-width": t.w + TH.rim, "stroke-linecap": "round", "stroke-linejoin": "round" }, body);
      t.fillEl = el("path", { fill: "none", stroke: t.c, "stroke-width": t.w, "stroke-linecap": "round", "stroke-linejoin": "round" }, body);
      t.cupEls = t.cups.map(([x, y, r]) => el("circle", { cx: x, cy: y, r, fill: CUP, stroke: LINE, "stroke-width": 4 }, body));
      T.push(t);
    }
    // mantle and face breathe together
    const head = el("g", {}, body);
    const mantle = el("path", { d: "M400 108 C548 108 622 226 612 344 C604 432 528 484 400 484 C272 484 196 432 188 344 C178 226 252 108 400 108 Z", fill: P, stroke: LINE, "stroke-width": TH.rim }, head);
    const shade = el("path", { d: "M560 200 C600 260 606 330 590 380 C570 430 520 460 470 470 C540 430 575 330 560 200 Z", fill: PD, opacity: 0.7 }, head);
    const shine = el("g", {}, head);
    shine.setAttribute("opacity", TH.shineOp);
    shine.innerHTML = `<ellipse cx="318" cy="200" rx="58" ry="30" fill="${PL}" transform="rotate(-28 318 200)"/><ellipse cx="290" cy="234" rx="14" ry="9" fill="#E8D6FF" transform="rotate(-28 290 234)"/>`;
    const spots = [[452, 170, 14], [492, 204, 9], [246, 300, 10]].map(([x, y, r]) => el("circle", { cx: x, cy: y, r, fill: PD }, head));
    const mouth = el("g", {}, head);
    mouth.innerHTML = `<path d="M358 432 Q404 460 452 424" fill="none" stroke="${LINE}" stroke-width="12" stroke-linecap="round"/><path d="M446 418 L458 432" stroke="${LINE}" stroke-width="10" stroke-linecap="round"/>
      <ellipse cx="266" cy="420" rx="26" ry="14" fill="#F28AB4" opacity="${TH.blush}"/><ellipse cx="534" cy="420" rx="26" ry="14" fill="#F28AB4" opacity="${TH.blush}"/>`;

    // eyes sit outside "body" so they can glow alone in the dark
    const eyesG = el("g", {}, root);
    const eyes = [330, 470].map((ex) => {
      const g = el("g", {}, eyesG);
      if (theme === "neon") el("ellipse", { cx: ex, cy: 352, rx: 120, ry: 112, fill: "url(#octi-eyehalo)" }, g);
      const white = el("ellipse", { cx: ex, cy: 352, rx: 54, ry: 58, fill: TH.white, stroke: theme === "neon" ? "none" : OL, "stroke-width": 12 }, g);
      if (theme === "neon") white.setAttribute("filter", "url(#octi-eyeglow)");
      const pupil = el("g", {}, g);
      el("circle", { cx: ex, cy: 360, r: theme === "neon" ? 24 : 30, fill: theme === "neon" ? "#07040F" : OL }, pupil);
      const glint = el("circle", { cx: ex - 10, cy: 348, r: 10, fill: "#fff" }, pupil);
      el("circle", { cx: ex + 10, cy: 372, r: 4, fill: "#fff" }, pupil);
      return { ex, g, white, pupil, glint, x: 8, y: 2 };
    });
    const lids = el("g", {}, eyesG);
    lids.innerHTML = `<path d="M272 318 Q330 286 388 312 L388 296 Q330 268 272 300 Z" fill="${P}" stroke="${LINE}" stroke-width="10" stroke-linejoin="round"/>
      <path d="M412 312 Q470 286 528 318 L528 300 Q470 268 412 296 Z" fill="${P}" stroke="${LINE}" stroke-width="10" stroke-linejoin="round"/>
      <path d="M268 296 L384 318" stroke="${LINE}" stroke-width="14" stroke-linecap="round"/><path d="M416 318 L532 290" stroke="${LINE}" stroke-width="14" stroke-linecap="round"/>`;
    const lidFills = [...lids.querySelectorAll("path[fill]")].filter((p) => p.getAttribute("fill") !== "none");

    const rim = svg.querySelector("#octi-rim");
    return { svg, halo, ink, root, body, T, coinG, head, mantle, shade, spots, eyesG, eyes, lids, lidFills, rim, neon: theme === "neon" };
  }

  // ------------------------------------------------------------- run it
  function mount(svg, opts = {}) {
    const o = build(svg, opts.theme);
    const zone = opts.zone || (() => 0);
    const lines = opts.lines || (() => []);
    const whisperEl = opts.whisper;
    const st = {
      t: 0, last: performance.now(), visible: true,
      look: null, lookAt: 0, wander: [0, 0], wanderAt: 0,
      blinkAt: performance.now() + 2500, blinkUntil: 0,
      act: null,           // current vanish/appear sequence
      nextInk: performance.now() + 50000 + Math.random() * 40000,
      shiftAt: performance.now() + 14000, glow: 0,
    };

    // where the visitor is pointing, in the octopus's own coordinates
    function toLocal(x, y) {
      const m = svg.getScreenCTM(); if (!m) return null;
      const p = new DOMPoint(x, y).matrixTransform(m.inverse());
      return [p.x, p.y];
    }
    addEventListener("pointermove", (e) => { st.look = toLocal(e.clientX, e.clientY); st.lookAt = performance.now(); }, { passive: true });
    addEventListener("scroll", () => { if (performance.now() - st.lookAt > 1500) st.wanderAt = 0; }, { passive: true });

    const poke = () => { if (!st.act) { vanish(true); } };
    svg.addEventListener("click", poke);

    new IntersectionObserver(([en]) => { st.visible = en.isIntersecting; }).observe(svg);

    // ---- ink cloud and vanishing act
    function inkCloud() {
      const blobs = [];
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + Math.random() * 0.6;
        // deep down the ink glows, like a vampire squid's
        const g = st.glow, col = g > 0.15 ? mix(OL, st.glowCol || "#E8FFFC", 0.25 + 0.35 * g) : OL;
        const c = el("circle", { cx: 400, cy: 440, r: 30 + Math.random() * 30, fill: col, opacity: 0.9 }, o.ink);
        if (g > 0.15) c.setAttribute("filter", "url(#octi-glow)");
        blobs.push({ c, a, v: 140 + Math.random() * 160, g: 2.2 + Math.random() * 1.6, r0: +c.getAttribute("r") });
      }
      if (st.glow > 0.15) for (let i = 0; i < 14; i++) {
        const a = Math.random() * Math.PI * 2;
        const c = el("circle", { cx: 400, cy: 440, r: 3 + Math.random() * 4, fill: st.glowCol, opacity: 1, filter: "url(#octi-glow)" }, o.ink);
        blobs.push({ c, a, v: 120 + Math.random() * 260, g: 0, r0: +c.getAttribute("r") });
      }
      const start = performance.now();
      (function step(now) {
        const k = Math.min(1, (now - start) / 2600), e = 1 - Math.pow(1 - k, 3);
        for (const b of blobs) {
          b.c.setAttribute("cx", 400 + Math.cos(b.a) * b.v * e);
          b.c.setAttribute("cy", 440 + Math.sin(b.a) * b.v * e * 0.8 - 40 * e);
          b.c.setAttribute("r", b.r0 * (1 + b.g * e));
          b.c.setAttribute("opacity", 0.9 * (1 - k));
        }
        if (k < 1) requestAnimationFrame(step); else blobs.forEach((b) => b.c.remove());
      })(start);
    }
    function vanish(poked) {
      inkCloud();
      const dir = Math.random() < 0.5 ? -1 : 1;
      st.act = { kind: "out", start: performance.now(), dir };
      if (poked) whisper(pick(TOUCH), true);
    }
    function appear() { st.act = { kind: "in", start: performance.now(), dir: 0 }; }

    // ---- whispers
    const TOUCH = ["Not yet.", "Curious, aren't you?", "Down here, we don't poke.", "You'll find me deeper.", "I saw that."];
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    let typing = null, lastLine = "";
    function whisper(text, urgent) {
      if (!whisperEl || !text) return;
      if (typing && !urgent) return;
      clearInterval(typing?.iv); clearTimeout(typing?.to);
      whisperEl.classList.add("on");
      if (reduced) { whisperEl.textContent = text; typing = { to: setTimeout(done, 7000) }; return; }
      const glyphs = "▒░▓<>/\\#*~";
      let i = 0;
      typing = { iv: setInterval(() => {
        i++;
        const shown = text.slice(0, i);
        const noise = i < text.length ? Array.from({ length: Math.min(3, text.length - i) }, () => pick([...glyphs])).join("") : "";
        whisperEl.textContent = shown + noise;
        if (i >= text.length) { clearInterval(typing.iv); typing.to = setTimeout(done, 5200); }
      }, 42) };
      function done() { whisperEl.classList.remove("on"); typing = null; }
    }
    function nextWhisper() {
      const pool = lines().filter((l) => l !== lastLine);
      if (pool.length && st.visible && !document.hidden) { lastLine = pick(pool); whisper(lastLine); }
      setTimeout(nextWhisper, 22000 + Math.random() * 16000);
    }
    setTimeout(nextWhisper, 3200);

    // ---- every frame
    function frame(now) {
      const dt = Math.min(0.05, (now - st.last) / 1000); st.last = now;
      if (st.visible && !document.hidden) { st.t += dt; draw(now, dt); }
      requestAnimationFrame(frame);
    }

    function draw(now, dt) {
      const t = st.t, zi = zone();
      st.glow = lerp(st.glow, [0, 0.2, 0.5, 0.8, 1][zi] ?? 0, Math.min(1, dt * 1.5));
      const g = st.glow;
      if (zi !== st.zi) { st.zi = zi; st.glowCol = getComputedStyle(document.body).getPropertyValue("--glow").trim() || "#E8FFFC"; svg.style.color = st.glowCol; }
      const glowCol = st.glowCol;

      // the body darkens in the deep so the eyes and glowing suckers carry it
      let shift = 0; // chromatophore ripple: octopuses change colour
      const sk = (now - st.shiftAt) / 2200;
      if (sk > 0 && sk < 1) shift = Math.sin(sk * Math.PI);
      else if (sk >= 1) st.shiftAt = now + 16000 + Math.random() * 14000;
      const dark = 0.42 * g;
      const pC = mix(mix(P, "#3E5CC9", shift * 0.45), OL, dark), pdC = mix(mix(PD, "#2B3A8F", shift * 0.45), OL, dark);
      o.mantle.setAttribute("fill", pC); o.lidFills.forEach((p) => p.setAttribute("fill", pC));
      o.shade.setAttribute("fill", pdC); o.spots.forEach((s) => s.setAttribute("fill", g > 0.3 ? mix(pdC, glowCol, g * (0.55 + 0.45 * Math.sin(t * 2 + +s.getAttribute("cx")))) : pdC));
      if (g > 0.3) o.spots.forEach((s) => s.setAttribute("filter", "url(#octi-glow)")); else o.spots.forEach((s) => s.removeAttribute("filter"));
      o.halo.setAttribute("opacity", (0.25 + 0.75 * g) * (0.8 + 0.2 * Math.sin(t * 0.8)));

      for (const tn of o.T) {
        const d = pathAt(tn, t);
        tn.outline.setAttribute("d", d); tn.fillEl.setAttribute("d", d);
        tn.fillEl.setAttribute("stroke", mix(mix(tn.c, tn.c === P ? "#3E5CC9" : "#2B3A8F", shift * 0.45), OL, dark));
        tn.cupEls.forEach((c, i) => {
          const [x, y, r] = tn.cups[i], [X, Y] = disp(tn, x, y, t);
          c.setAttribute("cx", X.toFixed(1)); c.setAttribute("cy", Y.toFixed(1));
          const pulse = 0.5 + 0.5 * Math.sin(t * 2.6 - i * 0.9 + tn.ph);
          c.setAttribute("fill", g > 0.05 ? mix(CUP, glowCol, Math.min(1, g * (0.5 + 0.5 * pulse))) : CUP);
          if (g > 0.3) c.setAttribute("filter", "url(#octi-glow)"); else c.removeAttribute("filter");
        });
      }
      if (o.neon) {
        o.rim.setAttribute("gradientTransform", `rotate(${(Math.sin(t * 0.25) * 40).toFixed(1)} 400 430)`);
        o.eyes.forEach((e) => e.white.setAttribute("opacity", (0.88 + 0.12 * Math.sin(t * 1.7)).toFixed(3)));
      }
      o.coinG.setAttribute("transform", `rotate(${(Math.sin(t * 0.9) * 3).toFixed(2)} 400 606)`);

      // breathing: squash and stretch from the base of the mantle
      const br = Math.sin(t * 1.6);
      o.head.setAttribute("transform", `translate(400 484) scale(${1 + br * 0.018} ${1 - br * 0.022}) translate(-400 -484)`);

      // eyes: follow the pointer, wander when it's idle, narrow when you come close, blink
      const idle = !st.look || now - st.lookAt > 5000;
      if (idle && now > st.wanderAt) { st.wander = [(Math.random() - 0.5) * 30, (Math.random() - 0.5) * 18]; st.wanderAt = now + 1600 + Math.random() * 2600; }
      let near = 0;
      for (const e of o.eyes) {
        let tx, ty;
        if (idle) { [tx, ty] = st.wander; }
        else {
          const dx = st.look[0] - e.ex, dy = st.look[1] - 352, len = Math.hypot(dx, dy) || 1;
          const m = Math.min(17, len / 12); tx = (dx / len) * m; ty = (dy / len) * m * 0.8;
        }
        e.x = lerp(e.x, tx, Math.min(1, dt * (idle ? 3 : 10))); e.y = lerp(e.y, ty, Math.min(1, dt * (idle ? 3 : 10)));
        e.pupil.setAttribute("transform", `translate(${e.x.toFixed(1)} ${e.y.toFixed(1)})`);
        e.glint.setAttribute("fill", g > 0.3 ? glowCol : "#fff");
        if (g > 0.3) e.glint.setAttribute("filter", "url(#octi-glow)"); else e.glint.removeAttribute("filter");
      }
      if (!idle) { const d = Math.hypot(st.look[0] - 400, st.look[1] - 380); near = clamp(1 - (d - 180) / 260, 0, 1); }
      if (now > st.blinkAt && !st.blinkUntil) { st.blinkUntil = now + 140; }
      if (st.blinkUntil && now > st.blinkUntil) { st.blinkUntil = 0; st.blinkAt = now + 2600 + Math.random() * 4200 + (Math.random() < 0.2 ? -2400 : 0); }
      st.open = lerp(st.open ?? 1, st.blinkUntil ? 0.06 : 1 - near * 0.42, Math.min(1, dt * (st.blinkUntil ? 40 : 6)));
      const s = st.open;
      for (const e of o.eyes) e.g.setAttribute("transform", `translate(0 352) scale(1 ${s.toFixed(3)}) translate(0 -352)`);
      o.lids.setAttribute("transform", `translate(0 ${(58 * (1 - s) * 0.92).toFixed(1)})`);

      // drift, and the vanishing act
      let dx = Math.sin(t * 0.5) * 10 * MS, dy = Math.sin(t * 0.8) * 14 * MS, rot = Math.sin(t * 0.6) * 2.2 * MS, sc = 1;
      let bodyOp = 1, eyeOp = 1;
      if (st.act) {
        const k = (now - st.act.start) / 1000;
        if (st.act.kind === "out") {
          const e = ease(clamp(k / 0.55, 0, 1));
          dx += st.act.dir * 170 * e; dy -= 120 * e; sc = 1 - 0.45 * e; bodyOp = 1 - e; eyeOp = 1 - e;
          if (k > 2.2) appear();
        } else {
          // eyes open in the dark first, then the rest of it gathers around them
          const eIn = ease(clamp(k / 0.6, 0, 1)), bIn = ease(clamp((k - 1.1) / 0.9, 0, 1));
          eyeOp = eIn; bodyOp = bIn; sc = 0.9 + 0.1 * bIn;
          if (k > 0.75 && k < 0.9) st.blinkUntil = now + 120;
          if (k > 2.1) st.act = null;
        }
      } else if (!reduced && now > st.nextInk && st.visible) {
        vanish(false); st.nextInk = now + 60000 + Math.random() * 60000;
      }
      o.root.setAttribute("transform", `translate(${dx.toFixed(1)} ${dy.toFixed(1)}) translate(400 430) rotate(${rot.toFixed(2)}) scale(${sc.toFixed(3)}) translate(-400 -430)`);
      o.body.setAttribute("opacity", bodyOp.toFixed(3));
      o.eyesG.setAttribute("opacity", eyeOp.toFixed(3));
    }

    if (!reduced) appear();          // its first entrance: eyes in the dark first
    requestAnimationFrame(frame);
  }

  return { mount };
})();
