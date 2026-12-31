// node match/tests/runs.cjs
'use strict';
const assert = require('node:assert/strict');
require('../roster.js');
require('../engine.js');
require('../quick.js');
require('../runs.js');
const { MatchEngine: E, QuickPlay: Q, RunPlay: R } = globalThis;
const distance = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.65);
let phases = 0,
  routes = 0;
const labels = new Set();

function check(s) {
  const before = JSON.stringify(s);
  const plan = R.plan(s);
  const { p, runner, ms, label } = plan;
  assert.equal(JSON.stringify(s), before);
  assert.deepEqual(R.plan(s), plan);
  assert.equal(p.length, 9);
  assert(E.attackers.includes(runner) && runner !== s.owner);
  assert(ms >= 1400 && ms <= 2200 && label.length > 2);
  assert.deepEqual(p[s.owner], s.p[s.owner]);
  assert.deepEqual(p[8], s.p[8]);
  const teammates = E.attackers.filter((i) => i !== s.owner);
  for (const [i, q] of p.entries()) {
    assert.notEqual(q, s.p[i]);
    assert.deepEqual(q, { ...s.p[i], x: q.x, y: q.y });
    assert(q.x >= 48 && q.x <= 690 && q.y >= 127 && q.y <= 418);
    if (i < 4) assert(!E.offside({ ...s, p }, i), 'Player left offside');
    if (i >= 4) assert(distance(q, s.p[i]) <= 82.00001, 'Unrealistic recovery speed');
  }
  if (!s.turn) {
    labels.add(label);
    assert(distance(p[runner], s.p[runner]) > 85);
    assert(teammates.every((i) => distance(p[i], s.p[i]) > 68));
    assert(p.slice(4, 8).filter((q, j) => distance(q, s.p[j + 4]) > 14).length >= 2);
  }
  for (const f of [0, 0.15, 0.3, 0.5, 0.72, 0.94, 1]) {
    const now = p.map((q, i) => ({
      ...q,
      x: s.p[i].x * (1 - f) + q.x * f,
      y: s.p[i].y * (1 - f) + q.y * f,
    }));
    for (const i of teammates) {
      // A receiver caught ahead by a preceding play must recover by the
      // end. An onside runner must not be caught out by this animation.
      if (!E.offside(s, i)) assert(!E.offside({ ...s, p: now }, i), 'Offside during run');
      for (const j of E.attackers.filter((k) => k !== i)) {
        assert(
          distance(now[i], now[j]) >= Math.min(55, distance(s.p[i], s.p[j])) - 1e-5,
          'Bunched runners',
        );
      }
    }
    assert(
      E.nearest(now, now[s.owner]) >= Math.min(70, E.nearest(s.p, s.p[s.owner])) - 1e-5,
      'Passive movement closed down the carrier',
    );
  }
  phases++;
  return { ...s, p };
}

// The planner gets no seed, hidden defensive call or future outcome.
const forbid = () => assert.fail('Planner read a future result');
const saved = {};
for (const k of ['rng', 'play', 'cpu', 'autoDef']) {
  saved[k] = E[k];
  E[k] = forbid;
}
for (const scene of E.scenes.keys())
  for (const mirror of [false, true]) {
    for (let k = 0; k < 3; k++) {
      const s = E.fresh(scene, [k, k + 3, k + 6, k + 9], 19, false, mirror, k);
      const planned = check(s);
      const visible = Object.create(s, { seed: { get: forbid }, fx: { get: forbid } });
      assert.deepEqual(R.plan(visible).p, planned.p);
      if (scene === 0) assert(planned.p[0].x > s.p[0].x + 90);
      if (scene === 2) {
        assert(planned.p[0].x < s.p[0].x - 65);
        assert(planned.p[4].x < s.p[4].x - 40);
      }
      if (scene >= 4) assert(Math.abs(planned.p[2].y - 274) > 67);
    }
  }
Object.assign(E, saved);
assert(labels.size >= 5);

// Repeated passes and dribbles change the geometry. Check subsequent phases
// starting from actual game states rather than a reset formation.
for (let i = 0; i < 132; i++) {
  const deck = [0, 3, 6, 9].map((n, k) => n + (Math.floor(i / 3 ** k) % 3));
  let s = E.fresh(i % 6, deck, 3145 * i, !!(i % 2), i % 2 === 0, i % 3);
  for (let t = 0; t < 8 && !s.done; t++) {
    s = check(s);
    const choices = E.attackers.filter((j) => j !== s.owner);
    const action = i % 4 === 0 ? E.cpu(s) : i % 4 === 1 ? Q.dribble(s) : Q.pass(s, choices[(i + t) % 3]);
    s = E.play(s, action);
  }
}
const paths = [[0], [0], [0, 1], [0], [2, 0], [2, 0]];
for (const scene of E.scenes.keys())
  for (const mirror of [false, true]) {
    let won = false;
    for (let seed = 1; seed <= 64 && !won; seed++) {
      let s = E.fresh(scene, undefined, seed, false, mirror);
      for (const target of paths[scene]) {
        s = check(s);
        s = E.play(s, Q.pass(s, mirror && target === 1 ? 3 : target));
        if (s.done) break;
      }
      if (!s.done) {
        s = check(s);
        won = E.report(E.play(s, Q.shoot(s))).mission;
      }
    }
    assert(won, 'Unreachable play: ' + E.scenes[scene].title + ' mirror=' + mirror);
    routes++;
  }
console.log(
  'PASS:',
  phases,
  'live phases,',
  routes,
  'scoring routes,',
  labels.size,
  'opening run types',
);

// Compare two simple decisions under the one-touch match rules. Let the run
// finish before each move and reuse the same team, situation and seed.
function settled(state) {
  const { p, runner: i } = R.plan(state);
  const dx = p[i].x - state.p[i].x,
    dy = p[i].y - state.p[i].y;
  return { ...state, p, last: dx > 20 ? { ...state.last, runner: i, dx, dy } : state.last, option: i };
}
let first = 0,
  combo = 0;
for (let n = 0; n < 360; n++) {
  const deck = [
    [0, 5, 6, 9],
    [1, 4, 7, 11],
    [2, 3, 8, 10],
  ][Math.floor(n / 12) % 3];
  const start = settled({
    ...E.fresh(n % 6, deck, 89781 * n + 5231, false, n % 12 >= 6, 1),
    live: true,
  });
  const shot = E.play(start, Q.shoot(start));
  first += Number(E.report(shot).score);
  const pass = E.play(start, Q.pass(start, start.option));
  if (!pass.done) {
    const next = settled(pass);
    combo += Number(E.report(E.play(next, Q.shoot(next))).score);
  }
}
assert(first < 90 && combo > first * 1.75 && combo < 270);
console.log('PASS goals / 360 with completed runs:', { immediateShot: first, passThenShoot: combo });
