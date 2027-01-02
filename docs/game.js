export const heroes = [
  {
    name: "Искра",
    element: "Огонь",
    color: "#ff895e",
    fur: "#ffad59",
    trait: "Вспыльчивая",
    skill: "Взрыв по площади",
    damage: 17,
    delay: 1.1,
  },
  {
    name: "Роса",
    element: "Вода",
    color: "#62d9ff",
    fur: "#aecffa",
    trait: "Невозмутимая",
    skill: "Замедляет на 40%",
    damage: 11,
    delay: 0.74,
  },
  {
    name: "Листик",
    element: "Природа",
    color: "#a6ea69",
    fur: "#f6e6be",
    trait: "Непоседа",
    skill: "Быстрые выстрелы",
    damage: 7,
    delay: 0.33,
  },
];
export const pads = [
  [155, 171],
  [323, 48],
  [425, 172],
  [610, 173],
  [804, 182],
  [310, 329],
  [102, 320],
  [530, 330],
  [705, 478],
];
export const route = [
  [0, 91],
  [648, 91],
];
function turn(x, y, direction) {
  for (let i = 1; i <= 24; i++) {
    const t = -Math.PI / 2 + (direction * Math.PI * i) / 24;
    route.push([x + 82 * Math.cos(t), y + 82 * Math.sin(t)]);
  }
}
turn(648, 173, 1);
route.push([240, 255]);
turn(240, 337, -1);
route.push([817, 419]);
export const length = route
  .slice(1)
  .reduce(
    (s, [x, y], i) => s + Math.hypot(x - route[i][0], y - route[i][1]),
    0,
  );
function position(m) {
  let d = m.d;
  for (let i = 1; i < route.length; i++) {
    let [x, y] = route[i - 1],
      dx = route[i][0] - x,
      dy = route[i][1] - y,
      l = Math.hypot(dx, dy);
    if (d <= l) {
      m.x = x + (dx * d) / l;
      m.y = y + (dy * d) / l;
      return;
    }
    d -= l;
  }
}
export const multiplier = (a, b) =>
  a === b ? 1 : (b + 1) % 3 === a ? 1.6 : 0.6;
// Fire beats nature, nature beats water, water beats fire.
export const mastery = (x) => Math.min(10, Math.floor(Math.sqrt(x / 8)));
export const radius = (c) => 155 + c.rank * 12;
export const waves = 10;
export function game(xp = [0, 0, 0]) {
  return {
    xp,
    gold: 120,
    hp: 10,
    wave: 0,
    phase: "ready",
    cats: pads.map(() => null),
    mobs: [],
    fx: [],
    time: 0,
  };
}
export function place(g, id, i, from = null) {
  if (!["ready", "fight"].includes(g.phase) || i === from) return false;
  const source = from === null ? { id, rank: 1, cd: 0 } : g.cats[from],
    dest = g.cats[i];
  if (!source || source.id !== id || !pads[i] || (from === null && g.gold < 40))
    return false;
  if (dest && (dest.id !== id || dest.rank !== source.rank || dest.rank >= 3))
    return false;
  if (from === null) g.gold -= 40;
  else g.cats[from] = null;
  g.cats[i] = {
    ...source,
    rank: source.rank + Number(!!dest),
    cd: Math.max(source.cd, dest?.cd || 0),
  };
  return true;
}
export function start(g) {
  if (g.phase !== "ready" || !g.cats.some(Boolean)) return;
  g.phase = "fight";
  g.wave++;
  g.left = 7 + g.wave;
  g.timer = 0;
}
const distance = (m, x, y) => Math.hypot(m.x - x, m.y - y);
export function tick(g, dt) {
  if (g.phase !== "fight") return;
  g.time += dt;
  g.fx = g.fx.filter((f) => (f.life -= dt) > 0);
  if (g.left && (g.timer -= dt) <= 0) {
    const boss = g.wave % 5 === 0 && g.left === 1;
    const hp = Math.round((68 + g.wave ** 2 * 2.6) * (boss ? 3 : 1));
    g.mobs.push({ hp, max: hp, boss, id: (g.wave - 1) % 3, d: 0, slow: 0 });
    g.left--;
    g.timer = 0.93 - g.wave * 0.036;
  }
  for (const m of g.mobs) {
    m.slow -= dt;
    m.d +=
      dt * (70 + g.wave * 5) * (m.boss ? 0.72 : 1) * (m.slow > 0 ? 0.6 : 1);
    if (m.d >= length) {
      m.hp = 0;
      g.hp = Math.max(0, g.hp - (m.boss ? 5 : 1));
      if (!g.hp) {
        g.phase = "lost";
        return;
      }
    } else position(m);
  }
  g.mobs.sort((a, b) => b.d - a.d);
  g.cats.forEach((c, i) => {
    if (!c || (c.cd -= dt) > 0) return;
    const [x, y] = pads[i],
      h = heroes[c.id];
    const target = g.mobs.find(
      (m) => m.hp > 0 && distance(m, x, y) <= radius(c),
    );
    if (!target) return;
    c.cd = h.delay;
    g.fx.push({ x, y, tx: target.x, ty: target.y, id: c.id, life: 0.18 });
    for (const m of g.mobs) {
      if (
        m.hp <= 0 ||
        (m !== target && (c.id !== 0 || distance(m, target.x, target.y) > 88))
      )
        continue;
      if (c.id === 1) m.slow = 1.6;
      m.hp -=
        h.damage *
        2.25 ** (c.rank - 1) *
        (1 + mastery(g.xp[c.id]) * 0.08) *
        multiplier(c.id, m.id) *
        (m === target ? 1 : 0.55);
      if (m.hp <= 0) {
        g.gold += m.boss ? 25 : 5;
        g.xp[c.id] += m.boss ? 5 : 1;
        g.fx.push({
          x: m.x,
          y: m.y,
          id: c.id,
          life: 0.65,
          reward: m.boss ? 25 : 5,
        });
      }
    }
  });
  g.mobs = g.mobs.filter((m) => m.hp > 0);
  if (!g.left && !g.mobs.length) {
    g.gold += 15;
    g.phase = g.wave === waves ? "won" : "ready";
    g.fx = [];
  }
}
