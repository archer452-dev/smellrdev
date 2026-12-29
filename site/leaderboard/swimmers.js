/* The water behind the leaderboard, with gorillas swimming through it. They're drawn to match the one in the studio logo:
   assets/gorillas.py makes gorillas.webp, and prints where each stroke is in it. Everything moves in whole squares. */

const canvas = document.querySelector(".water canvas");
const g = canvas.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce)");

// Each stroke: its frames, seconds per stroke, where the mouth is, and for each size [row in the picture, width, height].
const STROKES = {
  breast: { frames: 16, seconds: 3.4, mouth: [.76, .3], near: [0, 113, 54], mid: [54, 79, 38], far: [92, 52, 25] },
  paddle: { frames: 16, seconds: 2.6, mouth: [.8, .25], near: [117, 113, 63], mid: [180, 79, 44], far: [224, 52, 29] },
  tread: { frames: 12, seconds: 4.2, mouth: [.55, .22], near: [253, 84, 93], mid: [346, 59, 65], far: [411, 39, 43] },
};
// Further away is slower, and hazier. Squares a second.
const SIZES = { far: { speed: 5, haze: .5 }, mid: { speed: 8, haze: .78 }, near: { speed: 11, haze: .95 } };
// One per stretch of water, from the top down and then round again: stroke, size, where it starts across the page, direction.
const LINEUP = [
  ["breast", "near", .66, 1], ["paddle", "far", .2, -1], ["tread", "mid", .52, 1], ["paddle", "near", .3, -1],
  ["breast", "far", .74, 1], ["breast", "mid", .42, -1], ["paddle", "mid", .7, 1], ["tread", "near", .28, 1],
];
const STRETCH = 210; // CSS pixels

let W = 0, H = 0, cell = 0, water, bright, dim, swimmers = [], bubbles = [];

/** The same scatter every time, so the water doesn't change when the page does. */
function scatter(seed) {
  return () => {
    seed = seed + 0x6d2b79f5 | 0;
    let n = Math.imul(seed ^ seed >>> 15, 1 | seed);
    n = n + Math.imul(n ^ n >>> 7, 61 | n) ^ n;
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}

/** Light falls from the top middle, as it does in the logo, and never quite reaches the bottom. */
function paintWater() {
  const picture = new OffscreenCanvas(W, H), p = picture.getContext("2d"), image = p.createImageData(W, H);
  const random = scatter(7), patches = Array.from({ length: 997 }, random);
  const reach = 560 / cell, lamp = Math.max(W * .42, 420 / cell);
  for (let y = 0, i = 0; y < H; y++) {
    const down = Math.exp(-y / reach);
    for (let x = 0; x < W; x++, i += 4) {
      const beam = Math.exp(-(((x - W / 2) / lamp) ** 2)) * down;
      const grain = (random() - .5) * .07 + (patches[((x >> 2) * 31 + (y >> 2) * 57) % 997] - .5) * .08;
      const light = Math.max(0, .1 + .22 * down + .5 * beam + grain * (.35 + down));
      image.data[i] = 1;
      image.data[i + 1] = 22 + 78 * light;
      image.data[i + 2] = 34 + 108 * light;
      image.data[i + 3] = 255;
    }
  }
  p.putImageData(image, 0, 0);
  return picture;
}

function resize() {
  const { clientWidth: width, clientHeight: height } = document.body;
  const square = width < 700 ? 2 : 4;
  const w = Math.ceil(width / square), h = Math.ceil(height / square);
  if (w === W && h === H) return;
  const before = W;
  if (square !== cell) swimmers = [];
  [W, H, cell] = [w, h, square];
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = `${W * cell}px`;
  canvas.style.height = `${H * cell}px`;
  water = paintWater();

  const stretch = STRETCH / cell;
  const across = Math.max(1, Math.round(W * cell / 1500));
  const seabed = document.querySelector(".seabed").offsetHeight + 68;
  const count = Math.max(1, Math.floor((H - (seabed + 200) / cell) / stretch)) * across;
  for (const s of swimmers) s.x *= W / before;
  swimmers.length = Math.min(swimmers.length, count);
  for (let i = swimmers.length; i < count; i++) {
    const [stroke, size, start, direction] = LINEUP[i % LINEUP.length];
    const { [size]: [row, width, height], ...rest } = STROKES[stroke];
    swimmers.push({
      ...rest, ...SIZES[size], stroke, size, direction, row, width, height,
      x: start * W - width / 2, home: Math.floor(i / across) * stretch + 64 / cell, time: i * 1.37, breath: 2 + i % 4,
    });
  }
  draw();
}

function step(dt) {
  for (const s of swimmers) {
    s.time += dt;
    const phase = s.time / s.seconds % 1;
    // Breaststroke surges on the kick and then glides. Treading water barely moves.
    const pace = s.stroke === "breast" ? 1 + .75 * Math.sin((phase - .55) * 2 * Math.PI) : s.stroke === "tread" ? .22 : 1;
    s.x += s.direction * s.speed * pace * dt;
    if (s.direction > 0 && s.x > W + 8) s.x = -s.width - 8;
    if (s.direction < 0 && s.x < -s.width - 8) s.x = W + 8;

    if ((s.breath -= dt) < 0) {
      s.breath = Math.random() < .6 ? .16 : 2.5 + 3 * Math.random();
      const [mx, my] = s.mouth;
      bubbles.push({
        x: s.x + s.width * (s.direction > 0 ? mx : 1 - mx), y: top(s) + s.height * my, age: 0, sway: 6.28 * Math.random(),
        size: s.size === "far" ? 1 : 1 + Math.round(Math.random() * (s.size === "near" ? 2 : 1)), haze: s.haze,
      });
    }
  }
  for (const b of bubbles) { b.age += dt; b.y -= (9 + 3 * b.size) * dt; }
  bubbles = bubbles.filter(b => b.age < 4.5 && b.y > 0);
}

const top = s => s.home + Math.sin(s.time * .7) * (s.stroke === "tread" ? 3 : 1.5);

function draw() {
  g.globalAlpha = 1;
  g.drawImage(water, 0, 0);
  if (!bright) return;
  for (const size in SIZES) {
    for (const s of swimmers) {
      if (s.size !== size) continue;
      const frame = Math.floor(s.time / s.seconds * s.frames) % s.frames;
      const sheet = (s === swimmers[0] ? bright : dim)[s.direction];
      const sx = s.direction > 0 ? frame * s.width : sheet.width - (frame + 1) * s.width;
      g.globalAlpha = s.haze;
      g.drawImage(sheet, sx, s.row, s.width, s.height, Math.round(s.x), Math.round(top(s)), s.width, s.height);
    }
  }
  for (const b of bubbles) {
    const x = Math.round(b.x + Math.sin(b.age * 2.4 + b.sway) * 1.5), y = Math.round(b.y);
    g.globalAlpha = b.haze * Math.min(1, b.age * 5, (4.5 - b.age) * 1.2) * .8;
    g.fillStyle = "#1c7ca6";
    g.fillRect(x, y, b.size, b.size);
    if (b.size > 1) { g.fillStyle = "#4aa9cf"; g.fillRect(x, y, 1, 1); }
  }
}

const picture = new Image();
picture.src = new URL("gorillas.webp", import.meta.url);
new ResizeObserver(resize).observe(document.body);

let last = 0;
function tick(now) {
  if (still.matches) { last = 0; return; }
  if (now - last >= 60) {
    if (last) step(Math.min(.12, (now - last) / 1000));
    last = now;
    draw();
  }
  requestAnimationFrame(tick);
}

/** The picture as drawn and mirrored, by the direction it swims in. */
function bothWays(picture) {
  const mirrored = new OffscreenCanvas(picture.width, picture.height), m = mirrored.getContext("2d");
  m.scale(-1, 1);
  m.drawImage(picture, -picture.width, 0);
  return { 1: picture, [-1]: mirrored };
}

/** The same gorillas in softer light, for the ones that swim behind small text. */
function soften(picture) {
  const soft = new OffscreenCanvas(picture.width, picture.height), s = soft.getContext("2d");
  s.drawImage(picture, 0, 0);
  const image = s.getImageData(0, 0, soft.width, soft.height), px = image.data, MOST = 120;
  for (let i = 0; i < px.length; i += 4) {
    const light = Math.max(px[i], px[i + 1], px[i + 2]);
    const keep = light ? MOST * (1 - Math.exp(-light / MOST)) / light : 1;
    px[i] *= keep; px[i + 1] *= keep; px[i + 2] *= keep;
  }
  s.putImageData(image, 0, 0);
  return soft;
}

await picture.decode();
bright = bothWays(picture);
dim = bothWays(soften(picture));
if (W) draw();
requestAnimationFrame(tick);
still.addEventListener("change", () => requestAnimationFrame(tick));
