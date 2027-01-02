import test from "node:test";
import assert from "node:assert/strict";
import { game, start, tick, place, multiplier, mastery } from "../docs/game.js";
test("element cycle", () => {
  for (const [a, b] of [
    [0, 2],
    [2, 1],
    [1, 0],
  ]) {
    assert.equal(multiplier(a, b), 1.6);
    assert.equal(multiplier(b, a), 0.6);
    assert.equal(multiplier(a, a), 1);
  }
});
test("merge conserves cost, movement is free", () => {
  const g = game();
  for (let n = 0; n < 2; n++) assert.ok(place(g, 0, 0));
  assert.ok(!place(g, 0, 0));
  assert.ok(place(g, 0, 1, 0));
  assert.equal(g.cats[1].rank, 2);
  assert.equal(g.gold, 40);
  assert.ok(place(g, 1, 0));
  assert.ok(!place(g, 1, 1, 0));
  assert.ok(!place(g, 1, 2));
});
function wave(g) {
  start(g);
  for (let i = 0; i < 4000 && g.phase === "fight"; i++) tick(g, 0.02);
  assert.notEqual(g.phase, "fight");
}
test("wins and retains xp", () => {
  const g = game();
  for (let i of [0, 2, 3, 5, 7, 4, 6, 8, 1]) {
    for (let j = 0; j < 2; j++) place(g, (i + 1) % 3, i);
    if (g.gold < 40) wave(g);
  }
  while (g.phase === "ready") wave(g);
  assert.equal(g.phase, "won");
  assert.ok(game(g.xp).xp.some((x) => mastery(x) > 0));
});
test("can lose", () => {
  const g = game();
  place(g, 0, 1);
  for (let i = 0; i < 10 && g.phase === "ready"; i++) wave(g);
  assert.equal(g.phase, "lost");
});

test("both bends end on their respective horizontal lanes", async () => {
  const { route } = await import("../docs/game.js");
  assert.deepEqual(route[25], [648, 255]);
  assert.equal(route[50][1], 419);
  assert.equal(route[38][0], 158);
});
