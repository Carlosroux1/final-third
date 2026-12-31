// Run with node match/tests/engine.cjs. No browser or test dependencies.
'use strict';
const assert = require('node:assert/strict');
require('../roster.js');
require('../engine.js');
const { MatchEngine: E, FTPlayers } = globalThis;
assert.equal(E.scenes.length, 6);
assert.equal(FTPlayers.length, 12);
const outcomes = new Set(),
  automatic = new Set(),
  cpuMoves = new Set();
let games = 0,
  goals = 0,
  verified = 0;

function tick(s, a, call = E.autoDef(s)) {
  const before = JSON.stringify(s);
  const z = E.play(s, a, call);
  assert.equal(JSON.stringify(s), before, 'Replay state mutated');
  assert.equal(z.turn, s.turn + 1);
  assert.equal(z.clock, Math.max(0, s.clock - E.cost(a)));
  assert(z.clock < s.clock && (z.done || z.clock > 0));
  assert.equal(z.done, !!z.fx.outcome);
  assert.equal(z.fx.call, call);
  assert(z.fx.ms > 0 && z.fx.text && Object.hasOwn(E.tactics, call));
  assert.equal(z.p.length, 9);
  for (const p of z.p) assert(p.x > 0 && p.x < 710 && p.y > 99 && p.y < 444);
  if (!z.done) assert.equal(z.owner, a.type === 'pass' ? a.i : s.owner);
  else {
    outcomes.add(z.fx.outcome);
    const { x, y, z: height } = z.fx.ball;
    assert(x >= 0 && x <= 800 && y >= 0 && y <= 444 && height >= 0);
    assert.throws(() => E.play(z, a), /complete/i);
  }
  assert.equal(z.grades.length, z.turn);
  for (const k of ['reading', 'selection', 'risk', 'creation']) {
    const grade = z.grades.at(-1)[k];
    assert(Number.isFinite(grade) && grade >= 0 && grade <= 1, k);
  }
  const r = E.report(z);
  assert.equal(r.score, z.fx.outcome === 'goal');
  assert.equal(r.mission, r.score && z.mission);
  for (const [parts, total] of [
    [r.iq, r.total],
    [r.mastery, r.points],
  ]) {
    assert(parts.every((v) => Number.isInteger(v) && v >= 0));
    assert.equal(
      parts.reduce((x, y) => x + y),
      total,
    );
    assert(total >= 0 && total <= 100);
  }
  return z;
}

// Two different build-ups per situation, not just alternate shots. Resolve tactical
// targets through the live menu, then try seeds and finishes without editing state.
const routes = [
  [
    [[0, 'cross']],
    [
      [0, 'near'],
      [0, 'cross'],
    ],
  ],
  [[[0, 'through']], [[3, 'through']]],
  [
    [
      [0, 'drop'],
      [1, 'through'],
    ],
    [
      [0, 'feet'],
      [1, 'through'],
    ],
  ],
  [
    [[0, 'cutback']],
    [
      [2, 'late'],
      [2, 'cutback'],
    ],
  ],
  [
    [
      [2, 'feet'],
      [0, 'through'],
    ],
    [
      [2, 'feet'],
      [1, 'feet'],
      [0, 'cross'],
    ],
  ],
  [
    [
      [2, 'feet'],
      [0, 'through'],
    ],
    [
      [2, 'feet'],
      [1, 'lob'],
    ],
  ],
];
function solve(scene, mirror, route) {
  seeds: for (let seed = 1; seed <= 256; seed++) {
    let s = E.fresh(scene, undefined, seed, false, mirror);
    for (const [target, style] of route) {
      const i = mirror && (target === 1 || target === 3) ? 4 - target : target;
      const a = E.choices(s).find((m) => m.i === i && m.style === style);
      if (!a) continue seeds;
      s = tick(s, a);
      if (s.done) continue seeds;
    }
    if (!s.mission) continue;
    for (const a of E.choices(s).filter((x) => x.type === 'shot')) {
      if (E.report(tick(s, a)).mission) return seed;
    }
  }
  assert.fail(E.scenes[scene].title + ' mirror=' + mirror + ' unreachable ' + JSON.stringify(route));
}

for (const scene of E.scenes.keys())
  for (const mirror of [false, true]) {
    const seeds = routes[scene].map((route) => solve(scene, mirror, route));
    verified += seeds.length;
    console.log(
      E.scenes[scene].title,
      mirror ? 'mirrored' : 'normal',
      'winning seeds',
      seeds.join(', '),
    );
    const tally = { goals: 0, stops: 0 };
    // Exercise every one of the 3^4 legal squads for each scene and flank.
    for (let n = 0; n < 81; n++) {
      const deck = [0, 3, 6, 9].map((id, i) => id + (Math.floor(n / 3 ** i) % 3));
      const difficulty = (deck.reduce((x, y) => x + y) + scene + Number(mirror)) % 3;
      let s = E.fresh(scene, deck, 1103 + n * 17291, true, mirror, difficulty);
      assert.deepEqual(
        s.p.slice(0, 4).map((p) => p.id),
        deck,
      );
      const limit = s.clock;
      while (!s.done) {
        assert(s.turn < limit, 'Non-terminating possession');
        const a = E.cpu(s),
          call = E.autoDef(s);
        assert.deepEqual(E.cpu(s), a);
        cpuMoves.add(a.type);
        automatic.add(call);
        const z = tick(s, a, call);
        assert.deepEqual(z, E.play(s, a), 'Seed or default defence is not reproducible');
        s = z;
      }
      games++;
      if (E.report(s).score) {
        goals++;
        tally.goals++;
      } else tally.stops++;
    }
    assert(tally.goals && tally.stops, 'No variation in CPU outcomes for ' + scene);
  }
assert.deepEqual(cpuMoves, new Set(['run', 'pass', 'carry', 'shot']));
assert.deepEqual(automatic, new Set(Object.keys(E.tactics)));

const start = E.fresh(0);
const pass = { type: 'pass', style: 'feet', i: 0 };
for (const action of [
  {},
  { ...pass, i: start.owner },
  { ...pass, i: 8 },
  { ...pass, style: 'teleport' },
  { type: 'run', style: 'near', i: start.owner },
  { type: 'shot', style: 'chip', aim: 'stands' },
]) {
  assert.throws(() => E.play(start, action), /unavailable/i);
}
const plans = Object.keys(E.tactics).map((call) => tick(start, pass, call));
assert.equal(new Set(plans.map((z) => JSON.stringify(z.p.slice(4)))).size, plans.length);
const rush = tick(start, pass, 'rush');
assert(rush.p[8].x < tick(start, pass, 'hold').p[8].x);
const beyond = E.fresh(0);
beyond.p[0].x = 650;
assert(E.offside(beyond, 0));
assert.equal(tick(beyond, pass).fx.outcome, 'offside');
const late = { ...start, clock: 1 };
assert(
  Array.from({ length: 32 }, (_, seed) => seed).some(
    (seed) => tick({ ...late, seed }, { type: 'carry', style: 'step' }, 'hold').fx.outcome === 'time',
  ),
);
const shots = E.choices(start).filter((a) => a.type === 'shot');
assert.equal(new Set(shots.map((a) => a.style + '/' + a.aim)).size, 9);
for (const a of shots) {
  const z = tick(start, a);
  assert(z.done && z.fx.kind === a.style && !E.report(z).mission);
}
// The same shooting decision can finish differently without changing the IQ grade.
const tries = Array.from({ length: 64 }, (_, seed) =>
  E.report(tick({ ...start, seed }, { type: 'shot', style: 'finesse', aim: 'far' }, 'hold')),
);
assert(tries.some((r) => r.score) && tries.some((r) => !r.score));
assert.equal(new Set(tries.map((r) => r.total)).size, 1);
assert.equal(new Set(tries.map((r) => r.points)).size, 2);
for (const reason of ['goal', 'block', 'wide', 'save', 'interception', 'tackle', 'offside', 'time']) {
  assert(outcomes.has(reason), 'Untested outcome: ' + reason);
}
console.log(
  'PASS:',
  verified,
  'routes,',
  games,
  'CPU possessions,',
  goals,
  'goals,',
  outcomes.size,
  'outcomes',
);

// A stronger opponent must actually improve when the CPU attacks too.
assert.throws(() => E.play(start, pass, 'imaginary'), /unavailable/i);
const scored = [0, 1, 2].map((level) => {
  let tally = 0;
  for (let k = 0; k < 120; k++) {
    let game = E.fresh(k % 6, undefined, 8710 + k * 34565, true, !!(k % 2), level);
    while (!game.done) game = E.play(game, E.cpu(game), 'hold');
    tally += Number(E.report(game).score);
  }
  return tally;
});
assert(scored[0] < scored[1] && scored[1] < scored[2], scored.join(','));
console.log('CPU goals vs hold, 120 attempts at each difficulty:', scored);
// Different defensive calls should affect same-turn shots.

let changed = 0;
for (let seed = 1; seed <= 120; seed++) {
  const ss = E.fresh(3, undefined, seed);
  const strike = { type: 'shot', style: 'finesse', aim: 'far' };
  const differences = ['hold', 'press', 'track'].map((call) => E.play(ss, strike, call).fx.outcome);
  if (new Set(differences).size > 1) changed++;
}
assert(changed > 0, 'Defensive adjustments did not affect shots');
console.log('Shots changed by marking or pressure:', changed);
