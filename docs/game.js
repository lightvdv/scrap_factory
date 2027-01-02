export const names = ["Финн", "Мира", "Тим"];
export const elements = ["Огонь", "Вода", "Природа", "Без стихии"];
export const colors = ["#ff8a5a", "#63d5ff", "#a6ed72", "#ffda88"];
export const skills = [
  [
    ["Искра", "Огненный удар наносит на 25% больше урона."],
    ["Взрыв", "Соседние враги получают 50% урона."],
    ["Инферно", "Радиус взрыва +40%, урон по соседям до 85%."],
  ],
  [
    ["Капля", "Замедляет цель на 30% на 2 секунды."],
    ["Прилив", "Дальность атаки +30%."],
    ["Шторм", "Урон по замедленным целям +80%."],
  ],
  [
    ["Росток", "Скорость стрельбы +25%."],
    ["Шипы", "Каждый третий выстрел наносит двойной урон."],
    ["Чаща", "Каждый второй выстрел наносит двойной урон."],
  ],
];
export const thresholds = [0, 5, 24, 60, 110, 180, 280, 420, 600, 820];
export const level = (c) => thresholds.filter((v) => c.xp >= v).length;
export const points = (c) => Math.min(3, level(c) - 1) - c.rank;
export function learn(c, element, tier) {
  if (
    !skills[element]?.[tier] ||
    tier !== c.rank ||
    !points(c) ||
    (tier && c.id !== element)
  )
    return false;
  c.id = element;
  c.rank++;
  return true;
}
export function reset(g, i) {
  if (g.phase !== "ready") return;
  Object.assign(g.cats[i], { rank: 0, id: 3, shots: 0, cd: 0 });
}
export const pads = [
  [494, 365],
  [927, 353],
  [635, 655],
  [705, 350],
  [1138, 574],
  [373, 651],
  [884, 604],
  [795, 907],
];
export const route = [
  [145, 167],
  [223, 210],
  [331, 238],
  [442, 229],
  [673, 202],
  [919, 191],
  [1116, 200],
  [1240, 221],
  [1319, 256],
  [1360, 303],
  [1367, 340],
  [1346, 380],
  [1289, 420],
  [1187, 450],
  [1030, 466],
  [805, 460],
  [541, 450],
  [384, 464],
  [267, 493],
  [183, 533],
  [125, 590],
  [111, 637],
  [134, 686],
  [190, 734],
  [284, 772],
  [414, 791],
  [554, 788],
  [792, 770],
  [1010, 763],
  [1142, 773],
  [1253, 810],
  [1384, 819],
];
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
  a === 3 || a === b ? 1 : (b + 1) % 3 === a ? 1.6 : 0.6;
// Fire beats nature, nature beats water, water beats fire.
export const radius = (c) => 312 * (c.id === 1 && c.rank >= 2 ? 1.3 : 1);
export const waves = 10;
export function game(saved = []) {
  const cats = names.map((name, i) => {
    const c = { name, xp: 0, id: 3, rank: 0, pad: i, shots: 0, cd: 0 },
      v = saved?.[i];
    if (Number.isSafeInteger(v?.xp) && v.xp >= 0) {
      c.xp = v.xp;
      for (let t = 0; t < 3 && t < v.rank; t++) learn(c, v.id, t);
    }
    return c;
  });
  return { cats, hp: 10, wave: 0, phase: "ready", mobs: [], fx: [] };
}
export function move(g, i, pad) {
  if (!pads[pad] || !g.cats[i] || g.cats.some((c) => c.pad === pad))
    return false;
  g.cats[i].pad = pad;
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

  g.fx = g.fx.filter((f) => (f.life -= dt) > 0);
  if (g.left && (g.timer -= dt) <= 0) {
    const boss = g.wave % 5 === 0 && g.left === 1;
    const hp = Math.round((82 + g.wave * 12) * (boss ? 3 : 1));
    g.mobs.push({ hp, max: hp, boss, id: (g.wave - 1) % 3, d: 0, slow: 0 });
    g.left--;
    g.timer = 1.08 - g.wave * 0.025;
  }
  for (const m of g.mobs) {
    m.slow -= dt;
    m.d +=
      dt * (145 + g.wave * 6) * (m.boss ? 0.72 : 1) * (m.slow > 0 ? 0.7 : 1);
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

  for (const c of g.cats) {
    if ((c.cd -= dt) > 0) continue;
    const [x, y] = pads[c.pad];
    const target = g.mobs.find(
      (m) => m.hp > 0 && distance(m, x, y) <= radius(c),
    );
    if (!target) continue;
    c.cd = c.id === 2 ? 0.44 : 0.55;
    c.shots++;
    c.xp++;
    const critical =
      c.id === 2 && c.rank >= 2 && c.shots % (c.rank === 2 ? 3 : 2) === 0;
    const power =
      14 *
      (1 + (level(c) - 1) * 0.075) *
      (c.id === 0 ? 1.25 : 1) *
      (critical ? 2 : 1);
    const splash = c.id === 0 && c.rank >= 2 ? (c.rank === 3 ? 189 : 135) : 0;
    g.fx.push({
      x: x + 51,
      y: y - 88,
      tx: target.x,
      ty: target.y - 28,
      id: c.id,
      life: 0.22,
      splash,
    });
    for (const m of g.mobs) {
      if (
        m.hp <= 0 ||
        (m !== target && (!splash || distance(m, target.x, target.y) > splash))
      )
        continue;
      const bonus = c.id === 1 && c.rank === 3 && m.slow > 0 ? 1.8 : 1;
      if (c.id === 1) m.slow = 2;
      m.hp -=
        power *
        multiplier(c.id, m.id) *
        bonus *
        (m === target ? 1 : c.rank === 3 ? 0.85 : 0.5);
      if (m.hp <= 0)
        g.fx.push({ x: m.x, y: m.y - 22, id: m.id, life: 0.35, burst: true });
    }
  }
  g.mobs = g.mobs.filter((m) => m.hp > 0);
  if (!g.left && !g.mobs.length) {
    g.phase = g.wave === waves ? "won" : "ready";
    g.fx = [];
  }
}
