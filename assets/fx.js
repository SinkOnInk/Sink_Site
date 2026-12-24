// Atmosphere for The Descent: film grain, marine snow, a particle wordmark that
// keeps sinking and re-forming, a light that follows the cursor, and an
// optional deep-sea soundscape. Everything is decoration; nothing here touches
// chain data or wallets.
window.FX = (() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  const glowColor = () => getComputedStyle(document.body).getPropertyValue("--glow").trim() || "#5CF2E0";
  const pointer = { x: -9999, y: -9999, active: false };
  addEventListener("pointermove", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; }, { passive: true });
  addEventListener("pointerleave", () => { pointer.active = false; });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) last = performance.now(); });
  let last = performance.now();

  // ------------------------------------------------------------ film grain
  function grain(el) {
    const tiles = [];
    for (let k = 0; k < 4; k++) {
      const c = document.createElement("canvas"); c.width = c.height = 160;
      const g = c.getContext("2d"), img = g.createImageData(160, 160);
      for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
      g.putImageData(img, 0, 0); tiles.push(`url(${c.toDataURL()})`);
    }
    let i = 0;
    el.style.backgroundImage = tiles[0];
    if (!reduced) setInterval(() => { if (!document.hidden) el.style.backgroundImage = tiles[++i % tiles.length]; }, 90);
  }

  // ------------------------------------------------------------ marine snow
  function snow(canvas) {
    const g = canvas.getContext("2d");
    let W, H, flakes = [];
    function size() {
      W = canvas.width = innerWidth * DPR; H = canvas.height = innerHeight * DPR;
      const n = Math.round((innerWidth * innerHeight) / 9000);
      flakes = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, z: 0.3 + Math.random() * 0.7, s: Math.random() * 6.28 }));
    }
    size(); addEventListener("resize", size);
    let scrollPrev = scrollY;
    return (dt, t) => {
      const ds = (scrollY - scrollPrev) * DPR; scrollPrev = scrollY;
      g.clearRect(0, 0, W, H);
      const col = glowColor(), px = pointer.x * DPR, py = pointer.y * DPR, R = 170 * DPR;
      for (const f of flakes) {
        f.y += (14 + 26 * f.z) * dt * DPR * (reduced ? 0.4 : 1) - ds * 0.25 * f.z;
        f.x += Math.sin(t * 0.4 + f.s) * 6 * dt * DPR;
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; } else if (f.y < -6) { f.y = H + 4; }
        let a = 0.12 + 0.35 * f.z, r = (0.6 + 1.3 * f.z) * DPR;
        if (pointer.active) { const d = Math.hypot(f.x - px, f.y - py); if (d < R) { const k = 1 - d / R; a += k * 0.7; r *= 1 + k * 0.8; } }
        g.globalAlpha = Math.min(1, a); g.fillStyle = a > 0.5 ? col : "#C9C6E8";
        g.beginPath(); g.arc(f.x, f.y, r, 0, 6.283); g.fill();
      }
      g.globalAlpha = 1;
    };
  }

  // ------------------------------------------------------------ the particle wordmark
  // Letters made of a few thousand points. Some always slip loose and sink;
  // the cursor scatters them; a click sends the whole word down and it re-forms.
  function wordmark(canvas, text) {
    const g = canvas.getContext("2d");
    let W, H, P = [], drop = 0;
    const stops = [[0, [192, 140, 255]], [0.36, [255, 122, 217]], [0.66, [92, 242, 224]], [1, [247, 207, 85]]];
    const colAt = (u) => { for (let i = 1; i < stops.length; i++) if (u <= stops[i][0]) { const [a, A] = stops[i - 1], [b, B] = stops[i], k = (u - a) / (b - a); return A.map((v, j) => Math.round(v + (B[j] - v) * k)); } return stops[3][1]; };
    function build() {
      const r = canvas.getBoundingClientRect(); if (!r.width) return;
      W = canvas.width = Math.round(r.width * DPR); H = canvas.height = Math.round(r.height * DPR);
      const off = document.createElement("canvas"); off.width = W; off.height = H;
      const o = off.getContext("2d");
      let fs = H * 0.9; o.font = `${fs}px Marcellus, Georgia, serif`;
      const tw = o.measureText(text).width; if (tw > W * 0.94) { fs *= (W * 0.94) / tw; o.font = `${fs}px Marcellus, Georgia, serif`; }
      o.textAlign = "center"; o.textBaseline = "middle"; o.fillStyle = "#fff"; o.fillText(text, W / 2, H * 0.52);
      const data = o.getImageData(0, 0, W, H).data, gap = Math.max(2, Math.round((W > 900 * DPR ? 2.7 : 2.3) * DPR));
      P = [];
      for (let y = 0; y < H; y += gap) for (let x = 0; x < W; x += gap) if (data[(y * W + x) * 4 + 3] > 128) {
        const c = colAt(x / W);
        P.push({ hx: x, hy: y, x: x + (Math.random() - 0.5) * W * 0.4, y: y - Math.random() * H, vx: 0, vy: 0, c: `rgb(${c})`, s: (1.1 + Math.random() * 1.3) * DPR, fall: 0, a: 1 });
      }
    }
    build();
    document.fonts && document.fonts.load("10px Marcellus").then(build).catch(() => {});
    addEventListener("resize", () => { clearTimeout(build.t); build.t = setTimeout(build, 150); });
    canvas.addEventListener("click", () => { drop = 1; FX.sound.plink(0.6); });

    return (dt, t) => {
      if (!P.length) return;
      const r = canvas.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      g.clearRect(0, 0, W, H);
      g.globalCompositeOperation = "lighter"; // overlapping points glow
      const mx = (pointer.x - r.left) * DPR, my = (pointer.y - r.top) * DPR, R = 70 * DPR;
      const loose = reduced ? 0.0004 : 0.0022;
      if (drop) drop = Math.max(0, drop - dt * 0.55);
      for (const p of P) {
        if (p.fall) {
          p.vy += 520 * DPR * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a -= dt * 0.9;
          if (p.a <= 0 || p.y > H + 10) { p.fall = 0; p.x = p.hx; p.y = p.hy - 4 * DPR; p.vx = p.vy = 0; p.a = 0; }
        } else {
          if (Math.random() < loose || (drop > 0.9 && Math.random() < 0.08)) { p.fall = 1; p.vx = (Math.random() - 0.5) * 30 * DPR; p.vy = 10 * DPR; p.a = 1; continue; }
          const ax = (p.hx - p.x) * 38, ay = (p.hy - p.y) * 38;
          p.vx = (p.vx + ax * dt) * 0.86; p.vy = (p.vy + ay * dt) * 0.86;
          if (pointer.active && !reduced) {
            const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
            if (d2 < R * R) { const d = Math.sqrt(d2) || 1, k = (1 - d / R) * 2600 * DPR; p.vx += (dx / d) * k * dt; p.vy += (dy / d) * k * dt; }
          }
          p.x += p.vx * dt + (reduced ? 0 : Math.sin(t * 3 + p.hy) * 0.15 * DPR); p.y += p.vy * dt;
          p.a = Math.min(1, p.a + dt * 1.5);
        }
        g.globalAlpha = p.a * (0.7 + 0.3 * Math.sin(t * 2 + p.hx * 0.05));
        g.fillStyle = p.c; g.fillRect(p.x, p.y, p.s, p.s);
      }
      g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    };
  }

  // ------------------------------------------------------------ cursor light
  function torch(el) {
    let x = innerWidth / 2, y = innerHeight / 3;
    return (dt) => {
      const tx = pointer.active ? pointer.x : innerWidth / 2, ty = pointer.active ? pointer.y : innerHeight * 0.35;
      x += (tx - x) * Math.min(1, dt * 6); y += (ty - y) * Math.min(1, dt * 6);
      el.style.transform = `translate(${x - 300}px, ${y - 300}px)`;
    };
  }

  // ------------------------------------------------------------ sound (off until the visitor turns it on)
  const sound = (() => {
    let ctx, master, analyser, on = false, pingTimer;
    function start() {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0;
      analyser = ctx.createAnalyser(); analyser.fftSize = 256;
      master.connect(analyser); analyser.connect(ctx.destination);
      // the deep hum
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 380; lp.Q.value = 0.7; lp.connect(master);
      [[55, "sine", 0.32], [82.4, "triangle", 0.12], [110.3, "sine", 0.06]].forEach(([f, type, v]) => {
        const o = ctx.createOscillator(), gn = ctx.createGain(); o.type = type; o.frequency.value = f; gn.gain.value = v; o.connect(gn); gn.connect(lp); o.start();
      });
      const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = 0.07; lfoG.gain.value = 160; lfo.connect(lfoG); lfoG.connect(lp.frequency); lfo.start();
      // moving water: brown noise through a slow band-pass
      const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      let lastV = 0; for (let i = 0; i < len; i++) { lastV = (lastV + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = lastV * 3.5; }
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 280; bp.Q.value = 0.6;
      const wg = ctx.createGain(); wg.gain.value = 0.22; src.connect(bp); bp.connect(wg); wg.connect(master); src.start();
      const wl = ctx.createOscillator(), wlg = ctx.createGain(); wl.frequency.value = 0.11; wlg.gain.value = 0.1; wl.connect(wlg); wlg.connect(wg.gain); wl.start();
      // echo for pings
      FX._delay = ctx.createDelay(1); FX._delay.delayTime.value = 0.42;
      const fb = ctx.createGain(); fb.gain.value = 0.38; FX._delay.connect(fb); fb.connect(FX._delay); FX._delay.connect(master);
    }
    function ping(freq = 1180, vol = 0.22) {
      if (!on || !ctx) return;
      const t = ctx.currentTime, o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.985, t + 1.4);
      gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      o.connect(gn); gn.connect(master); gn.connect(FX._delay); o.start(t); o.stop(t + 1.7);
    }
    function loop() { const zi = window.FX.zone ? window.FX.zone() : 0; ping(1250 - zi * 90); pingTimer = setTimeout(loop, 7000 + Math.random() * 5000); }
    return {
      toggle() {
        if (!ctx) start();
        on = !on;
        if (ctx.state === "suspended") ctx.resume();
        master.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, 0.4);
        clearTimeout(pingTimer); if (on) pingTimer = setTimeout(loop, 1200);
        return on;
      },
      plink(v = 0.35) { ping(1900 + Math.random() * 400, 0.08 * v + 0.04); },
      levels() { if (!on || !analyser) return null; const a = new Uint8Array(analyser.frequencyBinCount); analyser.getByteFrequencyData(a); return a; },
      get on() { return on; },
    };
  })();

  // waveform for the sound button: real levels when on, a slow idle shimmer when off
  function wave(canvas) {
    const g = canvas.getContext("2d");
    const size = () => { const r = canvas.getBoundingClientRect(); canvas.width = r.width * DPR; canvas.height = r.height * DPR; };
    size(); addEventListener("resize", size);
    const n = 38, vals = new Array(n).fill(0.1);
    return (dt, t) => {
      const W = canvas.width, H = canvas.height, lv = sound.levels();
      g.clearRect(0, 0, W, H);
      for (let i = 0; i < n; i++) {
        const target = lv ? Math.min(1, lv[Math.floor(i * 1.6) + 2] / 200) * 0.9 + 0.08 : 0.12 + 0.08 * Math.sin(t * 1.4 + i * 0.5) * (reduced ? 0 : 1);
        vals[i] += (target - vals[i]) * Math.min(1, dt * 10);
        const bw = W / n, h = Math.max(2 * DPR, vals[i] * H);
        g.fillStyle = sound.on ? glowColor() : "rgba(220,215,255,.45)";
        g.fillRect(i * bw + bw * 0.25, (H - h) / 2, bw * 0.5, h);
      }
    };
  }

  // ------------------------------------------------------------ one loop for everything
  function start({ grainEl, snowCanvas, markCanvas, markText, torchEl, waveCanvas, soundBtn, zone }) {
    FX.zone = zone;
    const parts = [];
    if (grainEl) grain(grainEl);
    if (snowCanvas) parts.push(snow(snowCanvas));
    if (markCanvas) parts.push(wordmark(markCanvas, markText || "SINK"));
    if (torchEl) parts.push(torch(torchEl));
    if (waveCanvas) parts.push(wave(waveCanvas));
    if (soundBtn) soundBtn.addEventListener("click", () => {
      const on = sound.toggle();
      soundBtn.setAttribute("aria-pressed", String(on));
      soundBtn.querySelector(".lbl").textContent = on ? "Sound on" : "Sound off";
    });
    let t = 0;
    (function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!document.hidden) { t += dt; for (const p of parts) p(dt, t); }
      requestAnimationFrame(frame);
    })(performance.now());
  }

  return { start, sound };
})();
