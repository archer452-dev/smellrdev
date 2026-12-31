"use strict";

const still = matchMedia("(prefers-reduced-motion: reduce)");
const assets = new URL(".", document.currentScript.src);

/* ---- Bubbles and drifting grit over the logo, moving in whole squares like the picture ---- */

function bubbles(canvas) {
  const g = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const MOUTH = { x: 264, y: 55 };
  // Grit passes behind the figure and the lettering.
  const figure = new Path2D("M190 140V103L220 70 252 60 264 50 279 43H300L332 65 336 95 327 130 307 160H230L220 145Z");
  const hidden = (x, y) => (x > 98 && x < 418 && y > 165) || g.isPointInPath(figure, x, y);
  const rand = (a, b) => a + Math.random() * (b - a);
  let t = 0, wait = 0, rising = [];
  const grit = Array.from({ length: 110 }, () => ({
    x: rand(4, W - 4), y: rand(4, H - 4), vx: rand(-1.7, 1.7), vy: rand(-4, -1),
    size: Math.random() < .35 ? 3 : 2, phase: rand(0, 6.28), tail: Math.random() < .5, seen: 1,
  }));

  function step(dt) {
    t += dt;
    if ((wait -= dt) <= 0) {
      wait = Math.random() < .35 ? rand(.07, .13) : rand(.24, .5);
      rising.push({ x: rand(-2, 2), y: MOUTH.y, size: Math.round(2 + 3 * Math.random() ** 1.6), speed: rand(14, 24), phase: rand(0, 6.28), sway: rand(1.6, 3), age: 0 });
    }
    for (const b of rising) {
      b.age += dt;
      b.y -= (b.speed + b.size * 1.6) * (.75 + .5 * Math.min(b.age, 1.5) / 1.5) * dt;
    }
    rising = rising.filter(b => b.y > -6);
    for (const s of grit) {
      s.x += (s.vx + Math.sin(t * .7 + s.phase) * 1.2) * dt;
      s.y += s.vy * dt;
      if (s.y < 2 || s.x < 2 || s.x > W - 4) { s.x = rand(4, W - 4); s.y = rand(H * .6, H - 4); s.seen = 0; }
      s.seen += Math.sign((hidden(s.x, s.y) ? 0 : 1) - s.seen) * Math.min(dt * 2.5, 1);
      s.seen = Math.min(1, Math.max(0, s.seen));
    }
  }

  function draw() {
    g.clearRect(0, 0, W, H);
    for (const s of grit) {
      // Bright near the light at the top, barely there in the corners.
      const lit = Math.min(1, Math.max(.16, 1.15 - Math.hypot(s.x - 262, s.y - 45) / 237));
      const a = s.seen * lit * (.55 + .45 * Math.sin(t * 1.3 + s.phase));
      if (a < .02) continue;
      const x = Math.round(s.x), y = Math.round(s.y);
      g.fillStyle = `rgb(38 136 176 / ${a})`;
      g.fillRect(x, y, s.size, s.size);
      g.fillStyle = `rgb(9 92 130 / ${a * .5})`;
      if (s.tail) g.fillRect(x + s.size, y, s.size, s.size); else g.fillRect(x, y + s.size, s.size, s.size);
    }
    for (const b of rising) {
      const up = (MOUTH.y - b.y) / MOUTH.y;
      const x = Math.round(MOUTH.x + b.x - 3.5 * up + Math.sin(b.age * b.sway + b.phase) * (.5 + 3.8 * Math.min(1, up * 1.4)));
      const y = Math.round(b.y);
      g.globalAlpha = Math.min(1, b.age * 4);
      g.fillStyle = "#92d0e8";
      g.fillRect(x, y, b.size, b.size);
      g.fillStyle = "#e2f3f5";
      g.fillRect(x, y, Math.ceil(b.size / 2), Math.ceil(b.size / 2));
      g.globalAlpha = 1;
    }
  }

  // Start with the column already full, as it is in the logo.
  for (let i = 0; i < 90; i++) step(.05);
  draw();

  let last = 0, onScreen = true;
  function tick(now) {
    if (still.matches || !onScreen) { last = 0; return; }
    if (!last) last = now;
    if (now - last >= 40) {
      step(Math.min(.1, (now - last) / 1000));
      last = now;
      draw();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  still.addEventListener("change", () => requestAnimationFrame(tick));
  new IntersectionObserver(([e]) => {
    const back = e.isIntersecting && !onScreen;
    onScreen = e.isIntersecting;
    if (back) requestAnimationFrame(tick);
  }).observe(canvas);
}

/* ---- Headings in the logo's sand lettering. The real text stays in the page for screen readers and search. ---- */

async function pixelType(headings) {
  const sand = new Image();
  sand.src = new URL("sand.png", assets);
  await Promise.all([document.fonts.load('900 40px "Archivo Wide"'), sand.decode()]);

  for (const h of headings) {
    const words = h.textContent.trim().toUpperCase().split(/\s+/);
    const label = document.createElement("span");
    label.className = "vh";
    label.textContent = h.textContent.trim();
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    const g = canvas.getContext("2d", { willReadFrequently: true });
    let drawn = "";

    const render = () => {
      const css = getComputedStyle(h);
      const cell = parseFloat(css.getPropertyValue("--cell")) || 2;
      const room = Math.floor(h.clientWidth / cell);
      let size = Math.round(parseFloat(css.fontSize) / cell);
      const set = () => { g.font = `900 ${size}px "Archivo Wide"`; g.letterSpacing = "0px"; };
      set();
      while (size > 10 && Math.max(...words.map(w => g.measureText(w).width)) + 2 > room) { size--; set(); }
      const lines = [];
      for (const w of words) {
        const longer = lines.length ? `${lines.at(-1)} ${w}` : w;
        if (lines.length && g.measureText(longer).width + 2 <= room) lines[lines.length - 1] = longer; else lines.push(w);
      }
      const key = [cell, size, ...lines].join("|");
      if (key === drawn) return;
      drawn = key;

      const cap = Math.ceil(size * .7), gap = Math.round(size * .3);
      canvas.width = Math.ceil(Math.max(...lines.map(l => g.measureText(l).width))) + 2;
      canvas.height = lines.length * (cap + gap) - gap + 2;
      canvas.style.width = `${canvas.width * cell}px`;
      canvas.style.height = `${canvas.height * cell}px`;
      set();
      lines.forEach((l, i) => g.fillText(l, 1 + Math.round(g.measureText(l).actualBoundingBoxLeft), i * (cap + gap) + cap + 1));
      const px = g.getImageData(0, 0, canvas.width, canvas.height);
      for (let i = 3; i < px.data.length; i += 4) px.data[i] = px.data[i] > 115 ? 255 : 0;
      g.putImageData(px, 0, 0);
      g.globalCompositeOperation = "source-in";
      g.fillStyle = g.createPattern(sand, "repeat");
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.globalCompositeOperation = "source-over";
    };

    h.replaceChildren(label, canvas);
    render();
    new ResizeObserver(render).observe(h);
  }
}

/* ---- The game itself, loaded only when asked for ---- */

function player(box) {
  const full = document.querySelector("[data-fullscreen]");
  const phone = matchMedia("(pointer: coarse)").matches;
  let frame;

  function play() {
    if (phone) fill();
    if (frame) return;
    frame = document.createElement("iframe");
    frame.title = box.dataset.title;
    frame.allow = "autoplay; fullscreen; gamepad";
    frame.src = box.dataset.game;
    frame.addEventListener("load", () => frame.contentWindow.focus());
    box.append(frame);
    box.classList.add("playing");
    if (phone) controls(); else if (full && document.fullscreenEnabled) full.hidden = false;
  }

  /* On a phone the game takes the whole screen, and lies on its side if the phone is upright. Back gives the page back
     with the game as it was left. */

  let awake;
  const stay = () => navigator.wakeLock?.request("screen").then((lock) => { awake = lock; }, () => {});
  async function fill() {
    history.pushState({ game: true }, "");
    box.classList.add("whole", "playing");
    document.documentElement.classList.add("still");
    frame?.contentWindow.thumbs?.leave?.(false);
    stay();
    try {
      await box.requestFullscreen({ navigationUI: "hide" });
      await screen.orientation.lock("landscape");
    } catch { /* iPhones do neither */ }
  }
  function shrink() {
    if (!box.classList.contains("whole")) return;
    box.classList.remove("whole", "playing");
    document.documentElement.classList.remove("still");
    frame.contentWindow.thumbs?.leave?.(true);
    awake?.release().catch(() => {});
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    box.querySelector("[data-play]").textContent = "Carry on";
    box.querySelector(".start .needs").hidden = true;
  }
  if (phone) {
    addEventListener("popstate", shrink);
    // Phones drop it whenever the page is out of sight.
    document.addEventListener("visibilitychange", () => { if (!document.hidden && box.classList.contains("whole")) stay(); });
  }

  /* touch.js goes into the game's own page, because a phone won't share out the fingers of one hand between two. */
  function controls() {
    const wait = setInterval(() => {
      const page = frame.contentDocument;
      if (!page || page.URL === "about:blank" || page.readyState === "loading") return;
      clearInterval(wait);
      const script = page.createElement("script");
      script.src = new URL("touch.js", assets);
      script.dataset.game = box.dataset.controls;
      page.body.append(script);
    }, 30);
  }

  box.querySelectorAll("[data-play]").forEach(b => b.addEventListener("click", play));
  full?.addEventListener("click", async () => {
    try { await box.requestFullscreen(); } catch { full.hidden = true; } // refused, so stop offering it
    frame.contentWindow.focus();
  });

  // Play on the home page links here with #play, so one press is enough.
  if (location.hash === "#play") {
    history.replaceState(null, "", location.pathname);
    if (!phone) play(); // there it takes a tap to fill the screen
  }
}

document.querySelectorAll(".bubbles").forEach(bubbles);
document.querySelectorAll(".player").forEach(player);
const headings = document.querySelectorAll(".pixel-type");
if (headings.length) pixelType(headings).catch(() => {}); // the plain lettering stays
