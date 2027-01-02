import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  tick,
  game,
  move,
  learn,
  points,
  level,
  reset,
  multiplier,
  radius,
} from "../docs/game.js";
test("element cycle and neutral", () => {
  for (const [a, b] of [
    [0, 2],
    [2, 1],
    [1, 0],
  ]) {
    assert.equal(multiplier(a, b), 1.6);
    assert.equal(multiplier(b, a), 0.6);
    assert.equal(multiplier(a, a), 1);
    assert.equal(multiplier(3, a), 1);
  }
});
test("three unique movable heroes, no duplicate positions", () => {
  const g = game();
  assert.equal(g.cats.length, 3);
  assert.ok(g.cats.every((c) => c.id === 3));
  assert.ok(!move(g, 1, 2));
  assert.ok(move(g, 1, 5));
  assert.ok(move(g, 2, 1));
});
test("xp before first kill and first skill after five hits", () => {
  const g = game(),
    c = g.cats[0];
  start(g);
  while (!c.xp && g.phase === "fight") tick(g, 0.02);
  assert.equal(c.xp, 1);
  assert.equal(g.left + g.mobs.length, 8);
  assert.equal(learn(c, 2, 0), false);
  while (c.xp < 5 && g.phase === "fight") tick(g, 0.02);
  assert.ok(learn(c, 2, 0));
  assert.equal(points(c), 0);
  reset(g, 0);
  assert.equal(c.rank, 1);
});
test("skill prerequisites, persistence and refund", () => {
  const g = game([{ xp: 60 }]),
    c = g.cats[0],
    r = radius(c);
  assert.equal(level(c), 4);
  assert.ok(!learn(c, 1, 2));
  assert.ok(learn(c, 1, 0));
  assert.ok(!learn(c, 0, 1));
  assert.ok(learn(c, 1, 1));
  assert.ok(radius(c) > r);
  assert.ok(learn(c, 1, 2));
  assert.equal(game(g.cats).cats[0].rank, 3);
  reset(g, 0);
  assert.equal(points(c), 3);
  assert.equal(c.id, 3);
});
function run(team) {
  const g = game();
  for (let w = 1; w <= 10 && g.phase === "ready"; w++) {
    start(g);
    for (let step = 0; step < 4000 && g.phase === "fight"; step++) {
      tick(g, 0.02);
      if (team) g.cats.forEach((c, i) => learn(c, team[i], c.rank));
    }
    if (w === 1 && !team) assert.ok(g.cats.every((c) => points(c) > 0));
  }
  return g.phase;
}
test("can win with complementary paths", () =>
  assert.equal(run([1, 0, 2]), "won"));
test("ignoring progression can lose", () => assert.equal(run(), "lost"));
