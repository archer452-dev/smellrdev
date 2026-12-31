"use strict";
// The controls on a phone's screen. site.js puts this into a game's own page, over the picture, so an update to a game's
// play/ folder can't lose it. What the thumbs do goes in as a gamepad, which both games already understand.
(() => {
  const name = document.currentScript.dataset.game;
  // Buttons by their number on a standard gamepad. `at` is from the right and the bottom (or the top, with `top`), `r` the
  // radius, all in units that grow with the screen.
  const GAME = {
    "wee-knight": {
      // The game says when he can be moved (see docs/phones.md in its project). In its menus the picture takes the taps.
      tells: true,
      left: "Move",
      right: { says: "Aim, hold to pee", button: 7 },
      buttons: [
        { b: 0, id: "roll", at: [172, 48], r: 33, icon: "M-9 3A10 10 0 1 1 5 9", tip: "M9 3L4 14L-1 4Z", says: "Roll" },
        { b: 2, id: "act", at: [170, 134], r: 36, says: "Use" },
        // Beside the picture if there's room, or else under its clock, where nothing else is ever drawn.
        { b: 9, id: "pause", at: [36, 34], top: true, r: 23, icon: "M-4 -6V6M4 -6V6", inside: [1085 / 1280, 118 / 720] },
      ],
    },
    // A finished build that says nothing, so the pad is always there and a tap on the picture is a click on it.
    "paper-eagle": {
      left: "",
      buttons: [
        { b: 0, key: "A", at: [106, 46], r: 35, says: "Jump" },
        { b: 1, key: "B", at: [48, 98], r: 32, says: "Use" },
        { b: 2, key: "X", at: [164, 98], r: 32, says: "Sabre" },
        { b: 3, key: "Y", id: "flare", at: [106, 150], r: 32, says: "Flare" },
        { b: 4, key: "LB", at: [178, 166], r: 25, says: "Pose" },
        { b: 5, key: "RB", at: [34, 166], r: 25, says: "Step" },
        { b: 9, id: "menu", at: [172, 26], top: true, r: 20, icon: "M-6 -5H6M-6 0H6M-6 5H6" },
      ],
    },
  }[name];
  if (!GAME || window.thumbs?.up) return;
  const told = (window.thumbs ??= {});
  told.up = true;

  /* ---- A gamepad made of thumbs. It's the fourth of four, out of the way of real ones. ---- */

  const SLOT = 3, axes = [0, 0, 0, 0], down = new Array(17).fill(false), coming = down.map(() => []);
  const real = navigator.getGamepads?.bind(navigator) ?? (() => []);
  let frame = 0, given = -1, stamp = 0, plugged = false;
  // Every press is held until the game has looked at it, or a quick tap would fall between two frames and be lost.
  function look() {
    if (given !== frame) {
      given = frame;
      coming.forEach((q, i) => { if (q.length) { down[i] = q.shift(); stamp = performance.now(); } });
    }
    return {
      id: "Thumbs (STANDARD GAMEPAD)", index: SLOT, connected: true, mapping: "standard", timestamp: stamp, axes: [...axes], vibrationActuator: null,
      buttons: down.map((d) => ({ pressed: d, touched: d, value: +d })),
    };
  }
  navigator.getGamepads = () => {
    const pads = [...real()].slice(0, SLOT);
    while (pads.length < SLOT) pads.push(null);
    return [...pads, plugged ? look() : null];
  };
  const press = (b, on) => { const q = coming[b]; if ((q.length ? q.at(-1) : down[b]) !== on) q.push(on); };
  const push = (i, x, y) => { axes[i] = x; axes[i + 1] = y; stamp = performance.now(); };
  const plug = () => {
    if (plugged) return;
    plugged = true;
    const e = new Event("gamepadconnected");
    e.gamepad = look();
    dispatchEvent(e);
  };
  requestAnimationFrame(function beat() { frame++; requestAnimationFrame(beat); });

  /* ---- What it looks like ---- */

  const here = new URL(".", document.currentScript.src);
  const style = document.createElement("style");
  style.textContent = `
@font-face { font-family: "Thumbs"; src: url("${here}fonts/archivo.woff2") format("woff2"); font-weight: 400 700; }
#thumbs { --ink: #0c0814; --line: #f0d6b0; position: fixed; inset: 0; z-index: 9; overflow: hidden; color: #fff; font: 700 calc(11 * var(--u))/1 "Thumbs", system-ui, sans-serif;
  touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; transition: opacity .18s; }
#thumbs.away { opacity: 0; pointer-events: none; }
#thumbs > div { position: absolute; left: 0; top: 0; pointer-events: none; }
#thumbs .stick { width: calc(116 * var(--u)); height: calc(116 * var(--u)); margin: calc(-58 * var(--u)); border: 2px solid color-mix(in srgb, var(--line) 55%, transparent); border-radius: 50%;
  background: radial-gradient(circle, rgb(12 8 20 / .16), rgb(12 8 20 / .42)); opacity: .62; transition: opacity .15s; }
#thumbs .stick.held { opacity: .95; }
#thumbs .stick i { position: absolute; left: 50%; top: 50%; width: calc(52 * var(--u)); height: calc(52 * var(--u)); margin: calc(-26 * var(--u)); border-radius: 50%; background: color-mix(in srgb, var(--line) 78%, transparent); box-shadow: 0 0 0 2px var(--ink), inset 0 -4px 0 rgb(0 0 0 / .22); }
#thumbs .stick.busy i { background: var(--busy, var(--line)); }
#thumbs .stick span { position: absolute; left: 50%; top: calc(-14 * var(--u)); translate: -50% 0; white-space: nowrap; text-shadow: 0 0 3px #000, 0 0 3px #000, 0 1px 3px #000; transition: opacity .4s; }
#thumbs .stick.held span, #thumbs.known .stick span { opacity: 0; }
#thumbs .key { display: grid; place-content: center; justify-items: center; gap: calc(3 * var(--u)); border: 2px solid color-mix(in srgb, var(--line) 70%, transparent); border-radius: 50%; background: rgb(12 8 20 / .5); text-shadow: 0 1px 2px #000; opacity: .82; transition: opacity .15s, background .1s; }
#thumbs .key.held { opacity: 1; background: color-mix(in srgb, var(--line) 60%, rgb(12 8 20 / .5)); }
#thumbs .key.gone { opacity: 0; }
#thumbs .key.faint { opacity: .42; }
#thumbs .key b { min-width: calc(20 * var(--u)); padding: calc(2 * var(--u)) calc(5 * var(--u)) calc(3 * var(--u)); box-sizing: border-box; border-radius: calc(5 * var(--u)); background: #f3e9cf; box-shadow: 0 2px 0 #b9a77f; color: #1b1426; font-size: calc(14 * var(--u)); text-align: center; text-shadow: none; }
#thumbs .key.small { font-size: calc(10 * var(--u)); gap: calc(2 * var(--u)); }
#thumbs .key.small b { font-size: calc(11 * var(--u)); }
#thumbs svg { width: calc(26 * var(--u)); height: calc(26 * var(--u)); overflow: visible; fill: none; stroke: currentColor; stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; }
#thumbs .key.plain svg { width: calc(22 * var(--u)); height: calc(22 * var(--u)); }
#thumbs .dots { display: flex; gap: calc(3 * var(--u)); min-height: calc(6 * var(--u)); }
#thumbs .dots i { width: calc(6 * var(--u)); height: calc(6 * var(--u)); border-radius: 50%; background: currentColor; }
#thumbs.wee-knight { --line: #c9b7ff; --busy: #ffd83d; }
#thumbs.wee-knight #thumbs-roll { color: #8fd3ff; --line: #8fd3ff; }
#thumbs.wee-knight #thumbs-act { color: #8dff9e; --line: #8dff9e; font-size: calc(15 * var(--u)); }
#thumbs.paper-eagle .stick:not(.held) { opacity: .4; }
#thumbs.paper-eagle.quiet .key:not(.gone) { opacity: .45; transition-duration: .6s; }
#thumbs-type { position: fixed; inset: 0; z-index: 10; display: flex; gap: 10px; align-items: flex-start; justify-content: center; padding: 14px; background: rgb(5 3 10 / .72); font: 700 17px/1.2 "Thumbs", system-ui, sans-serif; }
#thumbs-type input { flex: 0 1 340px; min-width: 0; height: 48px; box-sizing: border-box; padding: 0 14px; border: 3px solid #d99a45; border-radius: 9px; background: #1a1328; color: #fff; font: inherit; }
#thumbs-type button { height: 48px; padding: 0 20px; border: 0; border-radius: 9px; background: #d99a45; color: #1b1426; font: inherit; }`;
  document.head.append(style);

  const root = document.createElement("div");
  root.id = "thumbs";
  root.className = `${name} away`;
  root.setAttribute("aria-hidden", "true");
  const add = (cls, html, id) => { const e = document.createElement("div"); e.className = cls; e.innerHTML = html; if (id) e.id = `thumbs-${id}`; root.append(e); return e; };
  const drawing = (d, tip) => `<svg viewBox="-13 -13 26 26"><path d="${d}"/>${tip ? `<path d="${tip}" fill="currentColor" stroke="none"/>` : ""}</svg>`;
  const keys = GAME.buttons.map((k) => ({
    ...k,
    el: add(`key ${k.r < 30 ? "small" : ""} ${k.icon && !k.says ? "plain" : ""}`, `${k.icon ? drawing(k.icon, k.tip) : ""}${k.key ? `<b>${k.key}</b>` : ""}${k.id === "roll" ? "<div class=dots></div>" : k.says ? `<span>${k.says}</span>` : ""}`, k.id),
  }));
  const key = (id) => keys.find((k) => k.id === id);
  const stick = (axis, says) => ({ axis, el: add("stick", `<i></i>${says ? `<span>${says}</span>` : ""}`), finger: null, x: 0, y: 0 });
  const left = stick(0, GAME.left), right = GAME.right ? stick(2, GAME.right.says) : null;
  document.body.append(root);

  /* ---- Where everything goes ---- */

  let u = 1, W = 0, H = 0;
  const move = (e, x, y) => { e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
  function rest(s) { // where a stick waits, faintly, for its thumb
    s.x = s === left ? 82 * u : W - 82 * u;
    s.y = H - 86 * u;
    move(s.el, s.x, s.y);
    move(s.el.firstChild, 0, 0);
  }
  function lay() {
    W = innerWidth; H = innerHeight;
    u = Math.max(.84, Math.min(1.5, H / 345, W / 640));
    root.style.setProperty("--u", `${u}px`);
    for (const k of keys) {
      k.x = W - k.at[0] * u;
      k.y = k.top ? k.at[1] * u : H - k.at[1] * u;
      if (k.inside) {
        const w = Math.min(W, H * 16 / 9), h = w * 9 / 16, room = (k.at[0] + k.r + 2) * u;
        if ((W - w) / 2 < room && (H - h) / 2 < room) { k.x = (W - w) / 2 + w * k.inside[0]; k.y = (H - h) / 2 + h * k.inside[1]; }
      }
      Object.assign(k.el.style, { width: `${2 * k.r * u}px`, height: `${2 * k.r * u}px`, margin: `${-k.r * u}px`, boxSizing: "border-box" });
      move(k.el, k.x, k.y);
    }
    for (const s of [left, right]) if (s && s.finger === null) rest(s);
  }
  addEventListener("resize", lay);
  lay();

  /* ---- Fingers ---- */

  const REACH = 50, fingers = new Map(), canvas = document.querySelector("canvas");
  const near = (x, y) => keys.filter((k) => !k.el.classList.contains("gone")).map((k) => [Math.hypot(k.x - x, k.y - y) / (k.r * u), k]).sort((a, b) => a[0] - b[0])[0];
  const hold = (k, on) => { press(k.b, on); k.el.classList.toggle("held", on); };

  function steer(s, x, y) {
    const R = REACH * u;
    let dx = x - s.x, dy = y - s.y, far = Math.hypot(dx, dy);
    if (far > R) { // the ring comes along, so turning round never means going all the way back
      s.x += dx * (1 - R / far); s.y += dy * (1 - R / far);
      dx *= R / far; dy *= R / far; far = R;
      move(s.el, s.x, s.y);
    }
    move(s.el.firstChild, dx, dy);
    const d = far / R, k = far ? (s === right ? +(d > .2) : Math.min(1, Math.max(0, (d - .14) / .6))) / far : 0;
    push(s.axis, dx * k, dy * k);
    if (s === right) {
      const busy = d > (s.el.classList.contains("busy") ? .3 : .42);
      press(GAME.right.button, busy);
      s.el.classList.toggle("busy", busy);
    }
  }
  function let_go(s) {
    s.finger = null;
    s.el.classList.remove("held", "busy");
    push(s.axis, 0, 0);
    if (s === right) press(GAME.right.button, false);
    rest(s);
  }
  // A tap on the picture, as the click of a mouse. Neither engine takes a touch for one in a game that has no touch in it.
  const click = (type, f) => canvas.dispatchEvent(new (type.startsWith("pointer") ? PointerEvent : MouseEvent)(type, {
    bubbles: true, cancelable: true, view: window, clientX: f.x, clientY: f.y, screenX: f.x, screenY: f.y, buttons: +(type === "mousedown"),
  }));
  const touch = (f) => { click("pointermove", f); click("mousemove", f); click("mousedown", f); };

  let quiet = 0;
  function start(id, x, y) {
    clearTimeout(quiet);
    root.classList.remove("quiet");
    const f = { x, y, at: performance.now(), far: 0 };
    fingers.set(id, f);
    const [gap, k] = near(x, y);
    if (gap < 1.22) { f.key = k; hold(k, true); return; }
    const s = right && x > W / 2 ? right : left;
    const zone = right ? y > H * .24 : x < W * .34 && y > H * .3;
    if (zone && s.finger === null) {
      f.stick = s;
      s.finger = id;
      s.el.classList.add("held");
      s.x = Math.max(62 * u, Math.min(W - 62 * u, x));
      s.y = Math.max(62 * u, Math.min(H - 62 * u, y));
      move(s.el, s.x, s.y);
      steer(s, x, y);
    } else if (!GAME.tells) { f.click = true; touch(f); }
  }
  function drag(id, x, y) {
    const f = fingers.get(id);
    if (!f) return;
    f.far = Math.max(f.far, Math.hypot(x - f.x, y - f.y));
    if (f.stick) return steer(f.stick, x, y);
    if (f.key) { // a thumb can roll from one button to the next
      const [gap, k] = near(x, y);
      if (k !== f.key && gap < 1) { hold(f.key, false); f.key = k; hold(k, true); }
    } else if (f.click) { f.x = x; f.y = y; click("pointermove", f); click("mousemove", f); }
  }
  function end(id) {
    const f = fingers.get(id);
    if (!f) return;
    fingers.delete(id);
    // They cover part of a picture that wasn't made for them, so they step back when nobody is touching.
    if (!fingers.size) { clearTimeout(quiet); quiet = setTimeout(() => root.classList.add("quiet"), 1800); }
    if (f.key) hold(f.key, false);
    if (f.stick) {
      let_go(f.stick);
      // Only a tap, so it was meant for whatever is under it.
      if (!GAME.tells && f.far < 9 && performance.now() - f.at < 280) { touch(f); setTimeout(() => click("mouseup", f), 70); }
    }
    if (f.click) setTimeout(() => click("mouseup", f), Math.max(0, 70 - (performance.now() - f.at)));
  }
  const all_go = () => { for (const id of [...fingers.keys()]) end(id); };

  const on = (type, what) => root.addEventListener(type, (e) => {
    if (e.cancelable) e.preventDefault(); // no zooming, no going back a page from the edge, no magnifying glass
    for (const t of e.changedTouches) what(t.identifier, t.clientX, t.clientY);
  }, { passive: false });
  on("touchstart", start); on("touchmove", drag); on("touchend", end); on("touchcancel", end);
  for (const e of ["gesturestart", "contextmenu"]) document.addEventListener(e, (e) => e.preventDefault());
  addEventListener("blur", all_go);
  document.addEventListener("visibilitychange", () => { if (document.hidden) all_go(); });

  /* ---- Sound. Phones only let it start in a tap, and stop it for a call. ---- */

  const sounds = [];
  for (const k of ["AudioContext", "webkitAudioContext"]) {
    const Was = window[k];
    if (Was) window[k] = class extends Was { constructor(...a) { super(...a); sounds.push(this); } };
  }
  for (const e of ["touchstart", "touchend"]) addEventListener(e, () => { for (const s of sounds) if (s.state !== "running" && s.state !== "closed") s.resume().catch(() => {}); }, { capture: true, passive: true });

  /* ---- When they're there ---- */

  let idle = false; // someone is on a real pad or keyboard
  function show() {
    const now = told.now, wanted = !idle && !typing && (GAME.tells ? !!now?.play : !document.getElementById("boot"));
    if (wanted === root.classList.contains("away")) {
      root.classList.toggle("away", !wanted);
      if (!wanted) all_go();
    }
    if (wanted) plug();
    if (now?.play) {
      const act = key("act"), can = !!now.act && !now.act.startsWith("(");
      act.el.classList.toggle("gone", !now.act);
      act.el.classList.toggle("faint", !!now.act && !can);
      if (now.act) act.el.firstChild.textContent = can ? now.act[0].toUpperCase() + now.act.slice(1).split(" ")[0] : "Buy";
      const dots = key("roll").el.querySelector(".dots");
      if (dots.childElementCount !== now.rolls) dots.innerHTML = "<i></i>".repeat(now.rolls);
      key("roll").el.classList.toggle("faint", !now.rolls);
    }
    if (now?.type && now.type.id !== asked) ask(now.type);
  }
  told.on = true;
  told.heard = show;
  // The page calls this when someone goes back to it, and again when they carry on.
  told.leave = (gone) => {
    all_go();
    if (gone) canvas.blur(); else canvas.focus();
    for (const s of sounds) (gone ? s.suspend() : s.resume()).catch(() => {});
  };
  const away = (yes) => { if (idle === yes) return; idle = yes; told.on = !yes; show(); };
  addEventListener("keydown", (e) => { if (e.isTrusted && !typing && /^(.|Arrow\w+|Enter|Escape|Tab|Shift|Control)$/.test(e.key)) away(true); }, true);
  addEventListener("touchstart", () => away(false), { capture: true, passive: true });
  setInterval(() => {
    if ([...real()].some((p) => p && (p.buttons.some((b) => b.pressed) || p.axes.some((a) => Math.abs(a) > .5)))) away(true);
    if (name === "paper-eagle") {
      // Sunflare comes late in the story, so its button waits until the save gets to Egypt.
      let far = false;
      try { const at = JSON.parse(localStorage.getItem("papereagle.opt"))?.slot ?? 1, s = JSON.parse(localStorage.getItem(`papereagle.eagle${at}`)); far = s.chapter >= 3 || s.flags.includes("power_flare"); } catch { /* no save yet */ }
      key("flare").el.classList.toggle("gone", !far);
    }
    show();
  }, 400);
  if (key("flare")) key("flare").el.classList.add("gone");
  // The words by the sticks have done their job once both have been used for a while.
  let used = 0;
  try { used = +localStorage.getItem("thumbs.known") || 0; } catch { /* not kept, then */ }
  const learn = setInterval(() => {
    if (fingers.size) used++;
    if (used < 12) return;
    root.classList.add("known");
    clearInterval(learn);
    try { localStorage.setItem("thumbs.known", "12"); } catch { /* not kept, then */ }
  }, 1000);

  /* ---- Typing. A phone's keyboard only opens for something in the page. ---- */

  let typing = null, asked = 0;
  function ask({ text, hint, most, id }) {
    asked = id;
    const box = document.createElement("form");
    box.id = "thumbs-type";
    const field = document.createElement("input");
    Object.assign(field, { value: text, placeholder: hint, autocomplete: "off", enterKeyHint: "done" });
    if (most > 0) field.maxLength = most;
    const done = document.createElement("button");
    done.textContent = "Done";
    box.append(field, done);
    const stage = frameElement?.parentElement;
    const over = () => { told.typed = field.value; typing = null; box.remove(); stage?.classList.remove("typing"); canvas.focus(); show(); };
    box.addEventListener("submit", (e) => { e.preventDefault(); over(); });
    box.addEventListener("pointerdown", (e) => { if (e.target === box) { e.preventDefault(); over(); } });
    typing = box;
    stage?.classList.add("typing"); // the page stands a sideways game up again, to match the keyboard
    document.body.append(box);
    field.focus();
    setTimeout(() => { if (typing) field.focus(); }, 90); // the engine is only now letting go of its own
    show();
  }
  show();
})();
