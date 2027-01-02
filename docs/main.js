import {
  game,
  start,
  tick,
  move,
  pads,
  skills,
  points,
  thresholds,
  level,
  learn,
  reset,
  elements,
  colors,
  waves,
} from "./game.js?v=2";
import { draw } from "./art.js?v=2";
const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  dialog = $("dialog"),
  key = "muromagi.rpg.2";
let saved,
  offline = false;
try {
  saved = JSON.parse(localStorage.getItem(key));
} catch {
  offline = true;
}
let g = game(saved),
  selected = 0,
  speed = 1,
  detail = null,
  show = false,
  down = null,
  last = "",
  prev = performance.now(),
  stored = "";
function select(i) {
  selected = i;
  detail = null;
  show = true;
}
function hit(e) {
  const r = canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) * 1536) / r.width,
    y = ((e.clientY - r.top) * 1024) / r.height;
  const c = g.cats.findIndex((c) => {
    const [a, b] = pads[c.pad];
    return Math.abs(x - a) < 85 && y > b - 152 && y < b + 44;
  });
  const p = pads.findIndex(
    ([a, b]) => Math.abs(x - a) < 80 && Math.abs(y - b) < 65,
  );
  return { c, p };
}
canvas.onpointerdown = (e) => {
  down = hit(e);
  canvas.setPointerCapture(e.pointerId);
  if (down.c >= 0) select(down.c);
};
canvas.onpointerup = (e) => {
  if (!down) return;
  const { c, p } = hit(e);
  if (c >= 0) select(c);
  else if (p >= 0) move(g, selected, p);
  else show = false;
  down = null;
};
canvas.onpointercancel = () => (down = null);
const tabs = g.cats.map((c, i) => {
  const b = document.createElement("button");
  b.onclick = () => select(i);
  $("nav").append(b);
  return b;
});
const nodes = skills.map((branch, i) => {
  const col = document.createElement("div");
  col.className = "branch";
  col.style.setProperty("--color", colors[i]);
  col.innerHTML = "<span>" + elements[i] + "</span>";
  $("#tree").append(col);
  return branch.map(([name], j) => {
    const b = document.createElement("button");
    b.onclick = () => {
      detail = [i, j];
    };
    col.append(b);
    return b;
  });
});
function update() {
  const data = JSON.stringify(
    g.cats.map(({ xp, id, rank }) => ({ xp, id, rank })),
  );
  if (stored !== data) {
    stored = data;
    try {
      localStorage.setItem(key, data);
    } catch {
      offline = true;
    }
  }
  const state = [
    data,
    selected,
    detail,
    g.phase,
    g.wave,
    g.hp,
    g.left,
    g.mobs.length,
    dialog.open,
  ].join("|");
  if (last === state) return;
  last = state;
  const c = g.cats[selected],
    lvl = level(c),
    n = points(c),
    fight = g.phase === "fight",
    wave = fight ? g.wave : Math.min(waves, g.wave + 1),
    el = (wave - 1) % 3;
  $("#life").textContent = "♦ " + g.hp + "/10";
  $("#wave").innerHTML =
    "Волна " +
    wave +
    ' / 10　<span style="color:' +
    colors[el] +
    '">' +
    elements[el] +
    "</span>" +
    (wave % 5 === 0 ? " · Босс" : "");
  $("#hint").textContent = offline
    ? "Сохранение недоступно в этом браузере"
    : fight
      ? "Осталось врагов — " +
        (g.mobs.length + g.left) +
        " · Сильнее против них — " +
        elements[(el + 1) % 3].toLowerCase()
      : "Выбери кота и нажми на свободный круг для перемещения.";
  $("#go").textContent = fight ? "В бою" : "▶ Начать волну";
  $("#go").disabled = fight || dialog.open;
  tabs.forEach((b, i) => {
    b.classList.toggle("active", i === selected);
    b.textContent = g.cats[i].name + (points(g.cats[i]) ? " ↑" : "");
  });
  $(".hero h2").textContent = c.name;
  $("#class").style.color = colors[c.id];
  $("#class").textContent = "Ур. " + lvl + " · " + elements[c.id];
  $("progress").max = thresholds[lvl] || 1;
  $("progress").value = thresholds[lvl] ? c.xp : 1;
  $("small").textContent =
    c.xp +
    (thresholds[lvl] ? " / " + thresholds[lvl] + " опыта" : " опыта · Макс.");
  $("#points").textContent = "Очки · " + n;
  const can = (i, j) => n && c.rank === j && (!j || c.id === i);
  nodes.forEach((col, i) =>
    col.forEach((b, j) => {
      const known = c.id === i && c.rank > j;
      b.className = known ? "known" : can(i, j) ? "available" : "";
      b.textContent = (known ? "✓ " : can(i, j) ? "+ " : "") + skills[i][j][0];
    }),
  );
  $("#refund").disabled = fight || !c.rank;
  const info = $("#info");
  const infoKey = [selected, c.rank, n, detail, detail ? "" : c.xp].join("|");
  if (info.dataset.key === infoKey) return;
  info.dataset.key = infoKey;
  info.textContent = n
    ? "Выбери подсвеченный навык. Первая способность определит стихию героя."
    : c.rank === 3
      ? "Ветка изучена. Уровни продолжают повышать урон."
      : "Каждое попадание даёт 1 опыт. Следующее очко через " +
        (thresholds[lvl] - c.xp) +
        " попаданий. Нажми на навык для описания.";
  if (detail) {
    const [i, j] = detail;
    info.textContent = skills[i][j][1] + " ";
    if (can(i, j)) {
      const b = document.createElement("button");
      b.textContent = "Изучить · 1 очко";
      b.onclick = () => {
        learn(c, i, j);
        detail = null;
      };
      info.append(b);
    } else
      info.textContent +=
        c.rank && i !== c.id
          ? "Смени путь между волнами."
          : j < c.rank
            ? "Изучено."
            : j > c.rank
              ? "Сначала изучи предыдущий навык."
              : "Нужно 1 очко.";
  }
}
$("#refund").onclick = () => {
  reset(g, selected);
  detail = null;
};
$("#speed").onclick = () => {
  $("#speed").textContent = "×" + (speed = speed === 1 ? 2 : 1);
};
$("#go").onclick = () => {
  start(g);
  show = false;
};
function pause(title, end = false) {
  $("dialog h2").textContent = title;
  $("#resume").hidden = end;
  dialog.showModal();
}
dialog.oncancel = (e) => {
  if ($("#resume").hidden) e.preventDefault();
};
$("#pause").onclick = () => pause("Пауза");
$("#restart").onclick = () => pause("Начать заново?");
$("#resume").onclick = () => dialog.close();
$("#again").onclick = () => {
  g = game(g.cats);
  select(0);
  show = false;
  dialog.close();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !dialog.open && g.phase === "fight") pause("Пауза");
});
function frame(t) {
  let dt = Math.min(0.1, (t - prev) / 1000) * speed;
  prev = t;
  if (!dialog.open) {
    while (dt > 0) {
      tick(g, Math.min(dt, 0.02));
      dt -= 0.02;
    }
    draw(g, selected, show);
    if (["won", "lost"].includes(g.phase))
      pause(g.phase === "won" ? "Роща спасена!" : "Кристалл разбит", true);
  }
  update();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
