// node match/tests/quick.cjs
'use strict';
const assert = require('node:assert/strict');
require('../roster.js');
require('../engine.js');
require('../quick.js');
const { MatchEngine: E, QuickPlay: Q } = globalThis;
const routes = [[0], [0], [0, 1], [0], [2, 0], [2, 0]];
const targets = (scene, mirror) => routes[scene].map((i) => (mirror && i === 1 ? 3 : i));

// A technique must be chosen without seeing either random draws or the opponent's move.
const saved = {};
const forbidden = () => assert.fail('The helper inspected a hidden roll or simulated a move');
for (const name of ['play', 'rng', 'cpu', 'autoDef']) {
  saved[name] = E[name];
  E[name] = forbidden;
}
for (const scene of E.scenes.keys())
  for (const mirror of [false, true]) {
    const s = E.fresh(scene, undefined, 42, false, mirror);
    const before = JSON.stringify(s);
    const visible = Object.create(s, { seed: { get: forbidden }, fx: { get: forbidden } });
    const legal = E.choices(s);
    for (const i of E.attackers.filter((i) => i !== s.owner)) {
      const a = Q.pass(visible, i);
      assert.equal(a.type, 'pass');
      assert.equal(a.i, i);
      assert(legal.some((m) => m.type === 'pass' && m.i === i && m.style === a.style));
      assert(E.cost(Q.pass({ ...s, clock: 3 }, i)) < 3);
    }
    assert.equal(Q.shoot(visible).type, 'shot');
    assert.equal(Q.dribble(visible).type, 'carry');
    assert(E.cost(Q.dribble({ ...s, clock: 3 })) < 3);
    assert(Object.hasOwn(E.tactics, Q.defend(visible)));
    assert.equal(JSON.stringify(s), before);
  }
Object.assign(E, saved);

const open = E.fresh(0);
open.owner = 0;
Object.assign(open.p[0], { x: 558, y: 274 });
open.p.slice(4, 8).forEach((p, i) => Object.assign(p, { x: 350, y: 154 + i * 69 }));
assert.equal(Q.defend(open), 'rush');
open.p[8].x = 604;
assert.equal(Q.shoot(open).style, 'chip');
Object.assign(open.p[8], { x: 676, y: 304 });
assert.equal(Q.shoot(open).aim, 'far');
Object.assign(open.p[4], { x: 588, y: 277 });
assert.equal(Q.dribble(open).style, 'step');
assert.equal(Q.defend(open), 'press');
assert.equal(Q.pass(E.fresh(0), 0).style, 'cross');
assert.equal(Q.pass(E.fresh(1), 0).style, 'through');
const byline = E.play(E.fresh(3), { type: 'run', style: 'near', i: 0 });
assert.equal(Q.pass(byline, 2).style, 'cutback');
assert.throws(() => Q.pass(open, open.owner), /teammate/);

// A player using only automatic deliveries and finishing can still clear every objective.
for (const scene of E.scenes.keys())
  for (const mirror of [false, true]) {
    let won = false;
    for (let seed = 1; seed <= 64 && !won; seed++) {
      let s = E.fresh(scene, undefined, seed, false, mirror);
      for (const receiver of targets(scene, mirror)) {
        s = E.play(s, Q.pass(s, receiver));
        if (s.done) break;
      }
      if (!s.done) won = E.report(E.play(s, Q.shoot(s))).mission;
    }
    assert(won, 'Cannot complete ' + E.scenes[scene].title + ' mirror=' + mirror);
  }

// Six alternating attacks per match. All 81 lineups, both flanks and three difficulties.
const results = new Set(),
  calls = new Set(),
  scores = [0, 0];
let possessions = 0;
for (let match = 0; match < 81; match++) {
  const deck = [0, 3, 6, 9].map((id, i) => id + (Math.floor(match / 3 ** i) % 3));
  const opponent = deck.map((id, i) => 3 * i + ((id + 1) % 3));
  const score = [0, 0];
  for (let round = 0; round < 6; round++) {
    const away = !!(round % 2),
      scene = (match + Math.floor(round / 2) * 2) % 6;
    const mirror = !!((Math.floor(match / 6) + round) % 2);
    let s = E.fresh(
      scene,
      away ? opponent : deck,
      10243 * match + round * 1753 + 7,
      away,
      mirror,
      Math.floor(match / 9) % 3,
    );
    const plan = targets(scene, mirror);
    if ((match + round) % 4 === 0) plan.unshift('dribble');
    while (!s.done) {
      assert(s.turn < 30, 'Possession failed to end');
      const clock = s.clock;
      if (away) {
        const call = Q.defend(s);
        calls.add(call);
        s = E.play(s, E.cpu(s), call);
      } else {
        const target = plan.shift();
        const action =
          target === 'dribble' ? Q.dribble(s) : target == null ? Q.shoot(s) : Q.pass(s, target);
        s = E.play(s, action);
      }
      assert(s.clock < clock);
    }
    assert.notEqual(s.fx.outcome, 'time');
    if (E.report(s).score) {
      score[+away]++;
      scores[+away]++;
    }
    possessions++;
  }
  results.add(Math.sign(score[0] - score[1]));
}
assert.deepEqual(calls, new Set(Object.keys(E.tactics)));
assert.deepEqual(results, new Set([-1, 0, 1]));
console.log(
  'PASS: 12 tactical objectives, 81 matches,',
  possessions,
  'possessions, goals',
  scores.join(' to '),
);
