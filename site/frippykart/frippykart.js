// The way in to FrippyKart. The password is checked by the game's own server, which hands out nothing without it, and
// remembers this browser with a cookie.
const local = ["localhost", "127.0.0.1"].includes(location.hostname);
const GAME = local ? "http://localhost:8788" : "https://kart.smellrdev.com";
const form = document.querySelector(".door"), input = form.querySelector("input"), button = form.querySelector("button");
const note = document.querySelector(".door-note"), full = document.querySelector("[data-full]"), main = document.querySelector("main");
const LOST = "Couldn't reach the game. Check your connection and try again.";

/** Asks the server something. It gets a second go, in case it was just restarting. */
async function ask(path, options = {}) {
  for (let left = 1; ; left--) {
    try {
      const r = await fetch(GAME + path, { credentials: "include", cache: "no-store", ...options });
      if (r.status < 500) return { status: r.status, ...(await r.json()) };
    } catch {}
    if (!left) return null;
    await new Promise((yes) => setTimeout(yes, 800));
  }
}

function play() {
  // An invitation's lobby code is after the #, and goes along.
  const url = `${GAME}/${location.hash}`;
  if (matchMedia("(pointer: coarse)").matches) return location.replace(url); // a phone needs the whole screen, and some say they can hover
  const box = document.createElement("section"), frame = document.createElement("iframe");
  box.className = "player sandframe playing";
  frame.title = "FrippyKart";
  frame.allow = "autoplay; fullscreen; gamepad; clipboard-write; web-share; screen-wake-lock";
  frame.src = url;
  frame.addEventListener("load", () => frame.contentWindow.focus());
  box.append(frame);
  form.hidden = true;
  note.remove();
  main.prepend(box);
  scrollTo(0, 0);
  full.hidden = !document.fullscreenEnabled;
  full.addEventListener("click", async () => { try { await box.requestFullscreen(); } catch { full.hidden = true; } frame.contentWindow.focus(); });
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (button.disabled) return;
  button.disabled = true;
  note.textContent = "";
  const got = await ask("/enter", { method: "POST", headers: { "Content-Type": "text/plain" }, body: input.value.trim() });
  button.disabled = false;
  if (got?.in) return play();
  note.textContent = got?.error ?? LOST;
  input.select();
});

const got = await ask("/inside");
if (got?.in) play();
else { form.hidden = false; if (!got) note.textContent = LOST; else if (!matchMedia("(pointer: coarse)").matches) input.focus(); }
