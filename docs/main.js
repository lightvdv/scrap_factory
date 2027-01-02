import {
  game,
  place,
  start,
  tick,
  heroes,
  pads,
  mastery,
  waves,
} from "./game.js";
import { portrait, draw } from "./art.js";
const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  key = "muromagi.xp.1";
let saved;
try {
  const v = JSON.parse(localStorage.getItem(key));
  if (
    Array.isArray(v) &&
    v.length === 3 &&
    v.every((x) => Number.isSafeInteger(x) && x >= 0)
  )
    saved = v;
} catch {}
let g = game(saved),
  id = 1,
  from = null,
  speed = 1,
  paused = false,
  message = "",
  lastXp = "",
  lastUi = "",
  pointer;
const cards = heroes.map((h, i) => {
  const b = document.createElement("button");
  b.className = "card";
  b.style.setProperty("--c", h.color);
  b.innerHTML =
    '<canvas width="160" height="160"></canvas><div><b>' +
    h.name +
    "</b> · " +
    h.element +
    "<span>" +
    h.trait +
    " · " +
    h.skill +
    "</span><em></em></div>";
  portrait(b.firstChild, i);
  b.onclick = () => {
    from = null;
    id = i;
    message = "";
  };
  $("#cards").append(b);
  return b;
});
$("#circle").innerHTML = [0, 2, 1, 0]
  .map(
    (i) =>
      '<span style="color:' +
      heroes[i].color +
      '">' +
      heroes[i].element +
      "</span>",
  )
  .join(" → ");
function hit(e) {
  const r = canvas.getBoundingClientRect();
  return pads.findIndex(
    ([x, y]) =>
      Math.hypot(
        ((e.clientX - r.left) * 900) / r.width - x,
        ((e.clientY - r.top) * 510) / r.height - y,
      ) < 46,
  );
}
function action(i) {
  message = "";
  if (i < 0 || i === from) {
    from = null;
    return;
  }
  if (from === null && g.cats[i]) {
    from = i;
    id = g.cats[i].id;
    return;
  }
  buyOrMove(i);
}
function buyOrMove(i) {
  if (place(g, id, i, from)) {
    from = null;
    message = "";
  } else
    message =
      from === null && g.gold < 40
        ? "Нужно 40 монет. Дождись убийства монстров."
        : "Нужны одинаковые герои с равным числом звёзд.";
}
canvas.onpointerdown = (e) => {
  if (paused) return;
  const i = hit(e);
  pointer = i;
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointerup = (e) => {
  if (paused || pointer === undefined) return;
  const i = hit(e);
  if (pointer !== i && g.cats[pointer]) {
    from = pointer;
    id = g.cats[from].id;
  }
  action(i);
  pointer = undefined;
};
canvas.onpointercancel = () => (pointer = undefined);
$("#speed").onclick = () => {
  $("#speed").textContent = "×" + (speed = speed === 1 ? 2 : 1);
};
$("#go").onclick = () => {
  if (from !== null) {
    const dest = from;
    from = null;
    buyOrMove(dest);
  } else {
    message = "";
    start(g);
  }
};
function dialog(title, end = false) {
  pointer = undefined;
  paused = true;
  $("#modal").hidden = false;
  $("article h2").textContent = title;
  $("article p").textContent =
    "Волна " + g.wave + " из " + waves + ". Опыт героев сохранится.";
  $("#resume").hidden = end;
}
$("#pause").onclick = () => {
  if (!paused) dialog("Пауза");
};
$("#reset").onclick = () => {
  if (!paused) dialog("Начать заново?");
};
$("#resume").onclick = () => {
  paused = false;
  $("#modal").hidden = true;
};
$("#again").onclick = () => {
  g = game(g.xp);
  from = null;
  message = "";
  id = 1;
  $("#resume").click();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !paused && g.phase === "fight") dialog("Пауза");
});
function ui() {
  const xp = g.xp.join();
  if (xp !== lastXp) {
    lastXp = xp;
    try {
      localStorage.setItem(key, JSON.stringify(g.xp));
    } catch {}
    cards.forEach((b, i) => {
      const n = mastery(g.xp[i]);
      b.querySelector("em").textContent =
        "Ур. " +
        (1 + n) +
        " · " +
        (n === 10 ? "Максимум" : g.xp[i] + " / " + 8 * (n + 1) ** 2 + " опыта");
    });
  }
  const state = [
    id,
    from,
    g.phase,
    g.gold,
    g.hp,
    g.wave,
    g.left,
    g.mobs.length,
    message,
    paused,
  ].join("|");
  if (state === lastUi) return;
  lastUi = state;
  const fight = g.phase === "fight",
    el = (fight ? g.wave - 1 : g.wave) % 3,
    a = g.cats[from];
  cards.forEach((b, i) => b.classList.toggle("active", i === id));
  $("#stats").innerHTML =
    '<span style="color:#ff8999">♥ ' +
    g.hp +
    '</span><span style="color:#ffda75">🪙 ' +
    g.gold +
    "</span><span>Волна " +
    g.wave +
    "/" +
    waves +
    "</span>";
  $("#next").textContent =
    (fight
      ? "Осталось " + (g.left + g.mobs.length)
      : "Далее" + ((g.wave + 1) % 5 ? "" : " · Босс")) +
    " · " +
    heroes[el].element +
    " · Бонус ×1,6 у " +
    ["Искры", "Росы", "Листика"][(el + 1) % 3];
  $("#hint").textContent =
    message ||
    (a
      ? heroes[id].name + " · Выбери место для переноса или слияния."
      : heroes[id].name + " · Нажми «+» для призыва или кота для улучшения.");
  const go = $("#go");
  go.textContent = a
    ? a.rank === 1
      ? "Слить ★★ · 40"
      : "Нужен кот " + "★".repeat(a.rank)
    : fight
      ? "Идёт бой"
      : "▶ Волна " + (g.wave + 1);
  if (a?.rank === 3) go.textContent = "Макс. ★★★";
  go.disabled =
    paused ||
    (a ? a.rank !== 1 || g.gold < 40 : fight || !g.cats.some(Boolean));
}
let prev = performance.now();
function frame(t) {
  let dt = Math.min(0.1, (t - prev) / 1000) * speed;
  prev = t;
  if (!paused) {
    while (dt > 0) {
      tick(g, Math.min(dt, 0.02));
      dt -= 0.02;
    }
    if (["won", "lost"].includes(g.phase))
      dialog(g.phase === "won" ? "Роща спасена!" : "Кристалл разбит", true);
    draw(canvas, g, id, from);
  }
  ui();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
