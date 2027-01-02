import { pads, colors, names, radius, points, level } from "./game.js?v=2";
const canvas = document.querySelector("canvas"),
  ctx = canvas.getContext("2d");
const map = new Image(),
  cat = document.querySelector(".hero img");
map.src = "grove.webp";
function oval(x, y, w, h, c, line) {
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  ctx.fillStyle = c;
  ctx.fill();
  if (line) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = line;
    ctx.stroke();
  }
}
function monster(m) {
  const color = colors[m.id];
  ctx.save();
  ctx.translate(m.x, m.y);
  oval(0, 0, 37, 11, "#37203b66");
  ctx.translate(0, -32 + 4 * Math.sin(m.d / 21));
  if (m.boss) ctx.scale(1.45, 1.45);
  const grad = ctx.createRadialGradient(-10, -11, 1, 0, 0, 36);
  grad.addColorStop(0, color);
  grad.addColorStop(1, "#291536");
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(10 * d, -17);
    ctx.quadraticCurveTo(30 * d, -19, 31 * d, -43);
    ctx.quadraticCurveTo(44 * d, -13, 26 * d, 0);
    ctx.fillStyle = m.boss ? "#ffc750" : "#46255e";
    ctx.fill();
  }
  oval(0, 0, 33, 30, grad, m.slow > 0 ? "#c0ffff" : "#281831");
  oval(0, 3, 24, 17, "#171028");
  ctx.shadowColor = color;
  ctx.shadowBlur = 9;
  for (const d of [-1, 1]) oval(10 * d, 2, 4, 8, "#fff5c4");
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#1d1630";
  ctx.fillRect(-33, -52, 66, 10);
  ctx.fillStyle = color;
  ctx.fillRect(-31, -50, (62 * m.hp) / m.max, 6);
  ctx.restore();
}
export function draw(g, selected, show) {
  if (!map.naturalWidth || !cat.naturalWidth) return;
  ctx.drawImage(map, 0, 0);
  const focus = g.cats[selected];
  if (show) {
    const [x, y] = pads[focus.pad];
    oval(x, y, radius(focus), radius(focus), "#f7e58a18", "#fffadea6");
  }
  pads.forEach(([x, y], j) => {
    if (g.cats.some((c) => c.pad === j)) return;
    oval(x, y, 56, 22, "#21363666", "#fff0b9ad");
    oval(x, y, 44, 16, "#fff8bc21");
  });
  for (const m of g.mobs) if (m.hp > 0) monster(m);
  g.cats.forEach((c, i) => {
    const [x, y] = pads[c.pad],
      col = colors[c.id];
    oval(x, y, 74, 25, "#162c35aa", selected === i ? "#ffed96" : col);
    ctx.drawImage(cat, x - 83, y - 152, 166, 163);
    ctx.font = "bold 22px system-ui";
    ctx.textAlign = "center";
    ctx.fillStyle = "#10162bef";
    ctx.beginPath();
    ctx.roundRect(x - 76, y + 6, 152, 36, 16);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.fillText(
      names[i] + " · " + level(c) + (points(c) ? " ↑" : ""),
      x,
      y + 32,
    );
  });
  for (const f of g.fx) {
    const color = colors[f.id];
    ctx.save();
    if (f.burst) {
      ctx.globalAlpha = f.life / 0.35;
      for (let i = 0; i < 10; i++)
        oval(
          f.x + Math.cos(i * 2.4) * (0.35 - f.life) * 170,
          f.y + Math.sin(i * 2.4) * (0.35 - f.life) * 170,
          6,
          6,
          color,
        );
    } else {
      ctx.globalAlpha = f.life / 0.22;
      ctx.shadowBlur = 16;
      ctx.shadowColor = color;
      ctx.beginPath();
      ctx.moveTo(f.x, f.y);
      ctx.quadraticCurveTo((f.x + f.tx) / 2, f.ty - 65, f.tx, f.ty);
      ctx.lineWidth = 9;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "white";
      ctx.stroke();
      oval(f.tx, f.ty, 14, 14, "white", color);
      if (f.splash) oval(f.tx, f.ty, f.splash, f.splash, color + "30", color);
    }
    ctx.restore();
  }
}
