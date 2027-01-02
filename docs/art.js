import { pads, route, heroes, radius } from "./game.js";
let ctx;
const ink = "#171932",
  cream = "#fff3d5",
  gold = "#ffdc75";
function oval(x, y, w, h, c, s, l = 3) {
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, 7);
  ctx.fillStyle = c;
  ctx.fill();
  if (s) {
    ctx.strokeStyle = s;
    ctx.lineWidth = l;
    ctx.stroke();
  }
}
function path(points, c, s, l = 3) {
  ctx.beginPath();
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  if (c) {
    ctx.closePath();
    ctx.fillStyle = c;
    ctx.fill();
  }
  if (s) {
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.strokeStyle = s;
    ctx.lineWidth = l;
    ctx.stroke();
  }
}
function label(x, y, t, c, size) {
  ctx.fillStyle = c;
  ctx.textAlign = "center";
  ctx.font = "900 " + size + "px system-ui";
  ctx.fillText(t, x, y);
}
function cat(x, y, id, k) {
  const { color: c, fur: f } = heroes[id];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  oval(0, 19, 24, 15, "#544392", ink);
  for (const d of [-1, 1]) {
    path(
      [
        [d * 11, -14],
        [d * 30, -31],
        [d * 28, 0],
      ],
      f,
      ink,
    );
    path(
      [
        [d * 16, -13],
        [d * 27, -24],
        [d * 24, -7],
      ],
      "#ef8780",
    );
  }
  oval(0, 1, 29, 22, f, ink);
  oval(0, 10, 17, 12, cream);
  for (const d of [-1, 1]) {
    oval(12 * d, 2, 3.6, id === 1 ? 2 : 5, ink);
    oval(12 * d - 1, 0, 1.3, 1.3, "white");
    oval(20 * d, 9, 4, 2, "#ef8882");
    if (id === 0)
      path(
        [
          [7 * d, -4],
          [16 * d, -8],
        ],
        null,
        ink,
        2,
      );
    path(
      [
        [0, 10],
        [d * 4, 13],
        [d * 7, 10],
      ],
      null,
      ink,
      1.8,
    );
  }
  oval(0, 8, 3, 2, ink);
  path(
    [
      [-23, -17],
      [-11, -41],
      [13, -48],
      [7, -36],
      [22, -17],
    ],
    "#514495",
    ink,
  );
  path(
    [
      [-18, -25],
      [16, -25],
      [21, -16],
      [-22, -16],
    ],
    c,
  );
  oval(0, -16, 30, 5, "#7260bc", ink);
  path(
    [
      [0, -26],
      [7, -17],
      [0, -9],
      [-7, -17],
    ],
    c,
    ink,
    2,
  );
  oval(12, -46, 4, 4, gold);
  oval(0, 27, 6, 6, c, ink, 2);
  ctx.restore();
}
export function portrait(canvas, id) {
  ctx = canvas.getContext("2d");
  cat(80, 99, id, 1.84);
}
const bg = document.createElement("canvas");
bg.width = 1800;
bg.height = 1020;
function forest() {
  ctx = bg.getContext("2d");
  ctx.scale(2, 2);
  let seed = 19;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const g = ctx.createRadialGradient(440, 260, 40, 440, 260, 540);
  g.addColorStop(0, "#3b8978");
  g.addColorStop(1, "#193e53");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 900, 510);
  for (let i = 0; i < 2500; i++) {
    const x = r() * 900,
      y = r() * 510;
    oval(
      x,
      y,
      1 + r() * 10,
      1 + r() * 4,
      r() < 0.5 ? "#98d99519" : "#10204821",
    );
    if (r() < 0.14)
      path(
        [
          [x - 4, y - 5],
          [x, y],
          [x + 3, y - 6],
        ],
        null,
        "#81cfa456",
        2,
      );
  }
  function tree(x, y, s) {
    oval(x, y, 31 * s, 13 * s, "#0c253b77");
    for (let i = 0; i < 3; i++) {
      const w = (32 - 5 * i) * s,
        b = y - 7 - i * 17 * s;
      path(
        [
          [x - w, b],
          [x - w * 0.6, b - 18 * s],
          [x - w * 0.72, b - 16 * s],
          [x, b - 45 * s],
          [x + w, b],
          [x, b + 6 * s],
        ],
        ["#155055", "#196461", "#248571"][i],
        "#102f45",
        3,
      );
      path(
        [
          [x - w * 0.7, b - 6 * s],
          [x, b - 42 * s],
          [x - 4, b - 14 * s],
        ],
        "#68b78455",
      );
    }
  }
  for (let y = 0; y < 600; y += 31)
    for (let x = 0; x < 930; x += 35)
      if (
        y < 48 ||
        y > 525 ||
        x < 80 ||
        x > 790 ||
        (((y > 172 && y < 229) || (y > 326 && y < 394)) && r() < 0.37)
      )
        tree(x + r() * 27, y + r() * 24, 0.6 + r() * 0.67);
  for (const [w, c] of [
    [75, "#153a41"],
    [68, "#905941"],
    [61, "#f4ce8b"],
    [51, "#daac74"],
  ])
    path(route, null, c, w);
  for (let i = 1; i < route.length; i++) {
    const [x, y] = route[i - 1],
      [a, b] = route[i];
    for (let j = 0; j < Math.hypot(a - x, b - y) / 4; j++) {
      const t = r();
      oval(
        x + (a - x) * t + r() * 30 - 15,
        y + (b - y) * t + r() * 30 - 15,
        r() * 8,
        r() * 4,
        r() < 0.5 ? "#f9cf8d" : "#c99364",
      );
    }
  }
  for (const [x, y, d] of [
    [55, 91, 1],
    [565, 91, 1],
    [425, 255, -1],
    [370, 419, 1],
    [740, 419, 1],
  ])
    for (let i = 0; i < 2; i++)
      path(
        [
          [x + i * 12, y - 9],
          [x + i * 12 + 8 * d, y],
          [x + i * 12, y + 9],
        ],
        null,
        "#fff0bfad",
        5,
      );
  for (let i = 0; i < 90; i++) {
    let x = r() * 900,
      y = r() * 510;
    if (Math.min(...[91, 255, 419].map((a) => Math.abs(y - a))) < 44) continue;
    oval(x, y, 2, 2, "#ffffb0");
    oval(x, y, 6, 6, "#ecfd8730");
  }
  for (const [x, y] of pads) {
    oval(x, y + 6, 39, 31, "#13233d99");
    oval(x, y, 36, 30, "#444766", "#212541");
    oval(x, y - 4, 35, 29, "#8984a2", ink);
    oval(x, y - 4, 29, 23, "#494e72", "#ccc1c8", 2);
    label(x, y + 5, "+", cream, 28);
  }
  oval(818, 420, 48, 26, "#413856", ink);
  oval(818, 413, 46, 23, "#7559aa", "#d8b2ff");
  for (let d of [-1, 1])
    path(
      [
        [816 + 38 * d, 417],
        [813 + 42 * d, 376],
        [818 + 22 * d, 394],
        [818, 424],
      ],
      "#9054da",
      ink,
    );
  path(
    [
      [818, 430],
      [789, 381],
      [818, 336],
      [847, 381],
    ],
    "#ba86ff",
    ink,
    4,
  );
  path(
    [
      [818, 340],
      [817, 389],
      [792, 381],
    ],
    "#f4e5ff",
  );
  path(
    [
      [818, 426],
      [817, 389],
      [844, 381],
    ],
    "#7139d0",
  );
}
forest();
export function draw(canvas, g, id, from) {
  ctx = canvas.getContext("2d");
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.drawImage(bg, 0, 0, 900, 510);
  const c = heroes[id].color;
  if (from !== null) {
    const [x, y] = pads[from];
    oval(x, y, radius(g.cats[from]), radius(g.cats[from]), c + "20", c, 2);
  }
  pads.forEach(([x, y], i) => {
    const a = g.cats[i];
    if (
      i === from ||
      (a?.id === id && a.rank === (g.cats[from]?.rank || 1) && a.rank < 3)
    )
      oval(x, y, 38, 32, c + "33", c, 3);
    if (!a) return;
    cat(x, y - 15, a.id, 0.85 + 0.07 * a.rank);
    oval(x, y + 17, 11 + a.rank * 6, 10, ink);
    label(x, y + 22, "★".repeat(a.rank), gold, 14);
  });
  for (const m of g.mobs) {
    if (m.hp <= 0) continue;
    ctx.save();
    ctx.translate(m.x, m.y + Math.sin(m.d * 0.1) * 2);
    if (m.boss) ctx.scale(1.5, 1.5);
    const color = heroes[m.id].color;
    oval(0, 13, 20, 7, "#45253366");
    for (let d of [-1, 1])
      path(
        [
          [6 * d, -10],
          [16 * d, -24],
          [17 * d, 0],
        ],
        m.boss ? gold : color,
        ink,
      );
    oval(0, 0, 19, 16, color, m.slow > 0 ? "white" : ink);
    oval(0, 3, 14, 9, ink);
    for (let d of [-1, 1]) oval(6 * d, 2, 2, 4, "white");
    ctx.fillStyle = ink;
    ctx.fillRect(-18, -30, 36, 6);
    ctx.fillStyle = color;
    ctx.fillRect(-17, -29, (34 * m.hp) / m.max, 4);
    ctx.restore();
  }
  for (const f of g.fx) {
    const col = heroes[f.id].color;
    if (f.reward) {
      label(f.x, f.y - 45 + f.life * 44, "+" + f.reward, gold, 18);
      continue;
    }
    ctx.globalAlpha = f.life / 0.18;
    const line = [
      [f.x, f.y - 24],
      [f.tx, f.ty],
    ];
    path(line, null, col, 7);
    path(line, null, "white", 2);
    oval(f.tx, f.ty, 12, 12, col, "white", 2);
    ctx.globalAlpha = 1;
  }
}
