/* The standings arrive locked. encrypt.py in the smellrrankleaderboard repo locks them; change both together. */

const race = document.querySelector(".race");
const form = race.querySelector(".lock");
const input = form.querySelector("input");
const note = race.querySelector("#lock-note");
const open = race.querySelector(".race-open");
const REMEMBER = "leaderboard.passcode";
const DAY = 864e5;

// Private windows can refuse storage. The page then just asks every time.
const memory = {
  get() { try { return localStorage.getItem(REMEMBER); } catch { return null; } },
  set(passcode) { try { localStorage.setItem(REMEMBER, passcode); } catch {} },
  forget() { try { localStorage.removeItem(REMEMBER); } catch {} },
};

const tidy = passcode => passcode.normalize("NFKC").toLowerCase().trim().split(/\s+/).join(" ");
const bytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));

async function download() {
  const reply = await fetch(race.dataset.standings);
  if (!reply.ok) throw new Error(`Standings: HTTP ${reply.status}`);
  return reply.json();
}

/** The standings, or null if the passcode is wrong. */
async function unlock(locked, passcode) {
  const typed = await crypto.subtle.importKey("raw", new TextEncoder().encode(tidy(passcode)), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: bytes(locked.salt), iterations: locked.iterations },
    typed, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  let plain;
  try {
    plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(locked.iv) }, key, bytes(locked.data));
  } catch {
    return null;
  }
  return JSON.parse(new TextDecoder().decode(plain));
}

/* ---- Words ---- */

const APEX = ["MASTER", "GRANDMASTER", "CHALLENGER"];
const TIERS = ["Iron", "Bronze", "Silver", "Gold", "Platinum", "Emerald", "Diamond", "Master+"];
const whole = new Intl.NumberFormat("en");
const signed = new Intl.NumberFormat("en", { signDisplay: "exceptZero" });
const plural = (n, word) => `${whole.format(n)} ${word}${n === 1 ? "" : "s"}`;

const division = rank => {
  const tier = rank.tier[0] + rank.tier.slice(1).toLowerCase();
  return APEX.includes(rank.tier) ? tier : `${tier} ${rank.division}`;
};

function ago(time) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(time)) / 6e4));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${plural(minutes, "minute")} ago`;
  if (minutes < 48 * 60) return `${plural(Math.round(minutes / 60), "hour")} ago`;
  return `${plural(Math.round(minutes / 1440), "day")} ago`;
}

function clock({ startsAt, endsAt, timezone, started }) {
  const now = Date.now(), end = new Date(endsAt);
  if (now >= end) return "The race is over.";
  if (started) {
    const days = Math.ceil((end - now) / DAY);
    return days === 1 ? "Last day" : `${plural(days, "day")} left`;
  }
  if (now >= new Date(startsAt)) return "Waiting for the first placement game";
  return `Starts ${new Intl.DateTimeFormat("en", { month: "long", day: "numeric", timeZone: timezone }).format(new Date(startsAt))}`;
}

/* Days are plain dates like "2027-03-01", counted in the race's own timezone. */
const dayNumber = date => Date.parse(date) / DAY;
const today = timezone => dayNumber(new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: timezone }).format(new Date()));
const shortDay = day => new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(day * DAY));

/** LP gained by the end of a day. Everyone is on 0 until their first game. */
function gainedBy(player, day) {
  let gained = 0;
  for (const [date, value] of player.days) {
    if (dayNumber(date) > day) break;
    gained = value;
  }
  return gained;
}

/* ---- Standings ---- */

function element(tag, className, ...children) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  e.append(...children);
  return e;
}

function opgg({ name, riotId, region }) {
  const tag = riotId.lastIndexOf("#");
  const link = element("a", "opgg", "OP.GG");
  link.href = `https://op.gg/lol/summoners/${region}/${encodeURIComponent(`${riotId.slice(0, tag)}-${riotId.slice(tag + 1)}`)}`;
  link.target = "_blank";
  link.rel = "noreferrer";
  link.setAttribute("aria-label", `${name} on OP.GG`);
  return link;
}

function standings(board) {
  const lastYear = `${new Date(board.startsAt).getUTCFullYear() - 1} rank`;
  const weekAgo = today(board.timezone) - 7;

  const rankCell = (rank, none) => rank ? [division(rank), element("small", "", `${whole.format(rank.lp)} LP`)] : [none];
  const record = p => {
    const games = p.wins + p.losses;
    return [`${p.wins}–${p.losses}`, element("small", "", games ? `${Math.round(p.wins / games * 100)}% won` : "No games")];
  };
  const columns = [
    ["", "place", p => [String(p.place)]],
    ["Player", "player-name", p => [p.name, element("small", "", `${p.riotId} `, opgg(p))]],
    ...board.started ? [
      ["LP gained", "number gained", p => [signed.format(p.gained)]],
      ["Past 7 days", "number extra", p => [signed.format(p.gained - gainedBy(p, weekAgo))]],
      ["Rank now", "number extra", p => rankCell(p.rank, "Not placed yet")],
    ] : [],
    [lastYear, "number extra", p => rankCell(p.before, "Unranked")],
    ["Won–lost", "number extra", record],
  ];

  const head = element("tr", "", ...columns.map(([label, className]) => {
    const th = element("th", className.replace(/\b(place|gained|player-name)\b/, ""), label || element("span", "vh", "Place"));
    th.scope = "col";
    return th;
  }));
  const rows = board.players.map(player => {
    const row = element("tr", board.started && player.place === 1 && player.gained > 0 ? "leading" : "");
    for (const [label, className, cell] of columns) {
      const td = element(label === "Player" ? "th" : "td", className, element("span", "", ...cell(player)));
      if (label === "Player") td.scope = "row";
      td.dataset.label = label;
      row.append(td);
    }
    return row;
  });
  race.querySelector(".standings thead").replaceChildren(head);
  race.querySelector(".standings tbody").replaceChildren(...rows);
}

/* ---- The climb: from the seabed up, one band of water per tier ---- */

function svg(tag, attributes, ...children) {
  const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) e.setAttribute(name, value);
  e.append(...children);
  return e;
}

function climb(board) {
  const section = race.querySelector(".climb");
  const box = section.querySelector(".climb-chart");
  const players = board.players.filter(p => p.days.length);
  const last = Math.min(today(board.timezone), dayNumber(board.endsAt.slice(0, 10)) - 1);
  // Start the day before the first game, with everyone on 0.
  const first = Math.min(...players.map(p => dayNumber(p.days[0][0]))) - 1;
  if (!players.length || last - first < 2) return; // too early to be a climb
  section.hidden = false;

  // Tiers only match LP gained until ranks are reset a second time.
  const tiers = players.every(p => p.seasons === 1);
  const highest = Math.max(...players.flatMap(p => p.days.map(([, gained]) => gained)));
  const bands = Math.max(2, Math.ceil((highest + 1) / 400));
  const top = bands * 400;
  const lowest = Math.min(0, ...players.flatMap(p => p.days.map(([, gained]) => gained)));
  let chosen = players[0], day = null;

  function draw() {
    const width = box.clientWidth, narrow = width < 600, height = narrow ? 340 : 460;
    const measure = document.createElement("canvas").getContext("2d");
    measure.font = '700 15px "Courier Prime", monospace';
    const nameWidth = Math.min(width * .3, Math.max(...players.map(p => measure.measureText(p.name).width)));
    const plot = { left: tiers && narrow ? 28 : 88, right: width - nameWidth - 26, top: 8, bottom: height - 30 };
    const x = d => plot.left + (d - first) / (last - first) * (plot.right - plot.left);
    const y = lp => plot.bottom - (lp - lowest) / (top - lowest) * (plot.bottom - plot.top);
    const chart = svg("svg", { height, viewBox: `0 0 ${width} ${height}`, tabindex: 0, role: "img",
      "aria-label": `LP gained by each player from ${shortDay(first)} to ${shortDay(last)}. Use the arrow keys to read each day.` });

    for (let band = 0; band < bands; band++) {
      const light = 8 + 26 * band / Math.max(7, bands - 1);
      chart.append(
        svg("rect", { x: plot.left, y: y((band + 1) * 400), width: plot.right - plot.left, height: y(band * 400) - y((band + 1) * 400),
          fill: `color-mix(in srgb, var(--dim) ${light}%, var(--water))`, "shape-rendering": "crispEdges" }));
      // Past Master there are no more tiers, only LP.
      const label = tiers ? (narrow ? TIERS[band]?.[0] : TIERS[band]) : whole.format(band * 400);
      if (label) chart.append(svg("text", { x: plot.left - 12, y: tiers ? (y(band * 400) + y((band + 1) * 400)) / 2 + 5 : y(band * 400) + 5, "text-anchor": "end" }, label));
    }

    const ticks = Math.min(last - first, Math.max(1, Math.floor((plot.right - plot.left) / 110)));
    for (let i = 0; i <= ticks; i++) {
      const d = Math.round(first + (last - first) * i / ticks);
      chart.append(svg("text", { x: x(d), y: height - 6, "text-anchor": i === 0 ? "start" : "middle" }, shortDay(d)));
    }

    // Names sit level with the end of their line, pushed apart where they would touch.
    const names = players.map(p => ({ p, y: y(p.gained) })).sort((a, b) => b.y - a.y);
    names.forEach((n, i) => { n.at = i ? Math.min(n.y, names[i - 1].at - 18) : Math.min(n.y, plot.bottom - 4); });
    const over = plot.top + 6 - names.at(-1).at;
    if (over > 0) names.reverse().forEach((n, i, all) => { n.at = i ? Math.max(n.at, all[i - 1].at + 18) : n.at + over; });

    const cross = svg("line", { class: "cross", y1: plot.top, y2: plot.bottom, visibility: "hidden" });
    const groups = new Map();
    for (const { p, at } of names) {
      let path = `M${plot.left} ${Math.round(y(0))}`;
      for (const [date, gained] of p.days) path += `H${Math.round(x(dayNumber(date)))}V${Math.round(y(gained))}`;
      path += `H${Math.round(plot.right)}`;
      const ey = Math.round(y(p.gained)), ex = Math.round(plot.right);
      let name = p.name;
      while (measure.measureText(name).width > nameWidth && name.length > 1) name = name.slice(0, -1);
      const group = svg("g", {},
        svg("path", { class: "line", d: path }),
        svg("path", { class: "leader", d: `M${ex + 6} ${ey}L${ex + 14} ${at}`, fill: "none" }),
        svg("rect", { class: "bubble", x: ex - 5, y: ey - 5, width: 10, height: 10, stroke: "var(--water)", "stroke-width": 2, "paint-order": "stroke" }),
        svg("rect", { class: "shine", x: ex - 5, y: ey - 5, width: 5, height: 5 }),
        svg("text", { class: "name", x: ex + 18, y: at + 5 }, name === p.name ? name : `${name.slice(0, -1)}…`));
      groups.set(p, group);
      chart.append(group);
    }
    chart.append(cross);

    const tip = element("div", "climb-tip");
    tip.hidden = true;

    function show() {
      for (const [p, group] of groups) group.classList.toggle("on", p === chosen);
      chart.insertBefore(groups.get(chosen), cross); // on top of the other lines
      tip.hidden = day === null;
      cross.setAttribute("visibility", day === null ? "hidden" : "visible");
      if (day === null) return;
      const at = Math.round(x(day));
      cross.setAttribute("x1", at);
      cross.setAttribute("x2", at);
      const order = [...players].sort((a, b) => gainedBy(b, day) - gainedBy(a, day));
      tip.replaceChildren(element("p", "", shortDay(day)), ...order.map(p =>
        element("div", p === chosen ? "on" : "", element("b", "", whole.format(gainedBy(p, day))), ` ${p.name}`)));
      const left = at + 14 + tip.offsetWidth > width ? at - 14 - tip.offsetWidth : at + 14;
      tip.style.transform = `translate(${Math.max(0, left)}px, ${plot.top + 8}px)`;
    }

    const point = event => {
      const at = chart.getBoundingClientRect();
      day = Math.min(last, Math.max(first, Math.round(first + (event.clientX - at.left - plot.left) / (plot.right - plot.left) * (last - first))));
      const distance = p => Math.abs(y(gainedBy(p, day)) - (event.clientY - at.top));
      chosen = players.reduce((near, p) => distance(p) < distance(near) ? p : near);
      show();
    };
    const leave = () => { day = null; chosen = players[0]; show(); };
    chart.addEventListener("pointermove", point);
    chart.addEventListener("pointerdown", point);
    chart.addEventListener("pointerleave", leave);
    chart.addEventListener("blur", leave);
    chart.addEventListener("keydown", event => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!step) return;
      event.preventDefault();
      day = Math.min(last, Math.max(first, (day ?? last + 1) + step));
      show();
    });

    box.replaceChildren(chart, tip);
    show();
  }

  let drawn = 0;
  new ResizeObserver(() => {
    if (!box.clientWidth || box.clientWidth === drawn) return;
    drawn = box.clientWidth;
    draw();
  }).observe(box);
}

/* ---- Opening the page ---- */

function show(board) {
  form.hidden = true;
  note.textContent = "";
  open.hidden = false;
  race.querySelector(".race-clock").textContent = clock(board);
  race.querySelector(".race-checked").textContent = `Ranks checked ${ago(board.checkedAt)}.`;
  standings(board);
  document.fonts.load('700 15px "Courier Prime"').finally(() => climb(board));
}

const BROKEN = "The leaderboard didn't load. Try again in a few minutes.";

form.addEventListener("submit", async event => {
  event.preventDefault();
  const button = form.querySelector("button");
  button.disabled = true;
  note.textContent = "Opening…";
  try {
    const board = await unlock(await download(), input.value);
    if (board) {
      memory.set(input.value);
      show(board);
    } else {
      note.textContent = "That passcode isn't right. Check the spelling and try again.";
      input.select();
    }
  } catch (error) {
    console.error(error);
    note.textContent = BROKEN;
  }
  button.disabled = false;
});

race.querySelector("[data-lock]").addEventListener("click", () => {
  memory.forget();
  location.reload();
});

(async () => {
  const remembered = memory.get();
  if (!remembered) { form.hidden = false; return; }
  note.textContent = "Opening…";
  try {
    const board = await unlock(await download(), remembered);
    if (board) return show(board);
    memory.forget();
    note.textContent = "The passcode has changed. Ask for the new one.";
  } catch (error) {
    console.error(error);
    note.textContent = BROKEN;
  }
  form.hidden = false;
})();
