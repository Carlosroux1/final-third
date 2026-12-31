// node match/tests/challenge.cjs
// Engine-level scenarios, before any between-touch movement supplied by the UI.
'use strict';
const assert = require('node:assert/strict');
require('../roster.js');
require('../engine.js');
require('../quick.js');
const { MatchEngine: E, QuickPlay: Q } = globalThis;

// Legacy saves and manual matches stay on the original rules. A truthy string
// from a malformed save must not opt in to a different match engine.
for (const scene of E.scenes.keys()) {
  const s = E.fresh(scene),
    a = Q.shoot(s);
  for (const live of [false, 'true']) {
    const other = { ...s, live };
    assert.deepEqual(E.best(other), E.best(s));
    assert.deepEqual(E.cpu(other), E.cpu(s));
    assert.equal(E.autoDef(other), E.autoDef(s));
    assert.deepEqual(E.play(other, a), { ...E.play(s, a), live });
  }
}

function chance(x, y, blocked = false) {
  const s = E.fresh(1);
  s.live = true;
  s.owner = 0;
  Object.assign(s.p[0], { x, y });
  for (let i = 4; i < 8; i++) s.p[i].x = 97 + i * 14;
  if (blocked) Object.assign(s.p[4], { x: 624, y: 274 });
  Object.assign(s.p[8], { x: 678, y: 274 });
  return E.best(s).find((q) => q.a.type === 'shot').value;
}
const clear = chance(570, 274);
assert(clear > 1);
assert(chance(570, 274, true) < 0.6 * clear);
assert(chance(310, 274) < 0.4 * clear);
assert(chance(610, 385) < 0.4 * clear);

// Identical close-out for all nine finishes. Defenders cannot pre-read the aim.
for (const scene of E.scenes.keys()) {
  const s = { ...E.fresh(scene), live: true };
  const defenders = E.choices(s)
    .filter((a) => a.type === 'shot')
    .map((a) => E.play(s, a).p.slice(4, 8));
  for (const p of defenders) assert.deepEqual(p, defenders[0]);
  // CPU attacks do not upgrade the user's own defenders.
  const cpu = { ...s, away: true },
    a = Q.dribble(cpu),
    call = Q.defend(cpu);
  assert.deepEqual(E.play(cpu, a, call).p, E.play({ ...cpu, live: false }, a, call).p);
}

const cases = 360;
function benchmark(difficulty, live) {
  const totals = { direct: 0, striker: 0, planned: 0, cpu: 0 };
  const actions = new Set();
  let turns = 0;
  for (let i = 0; i < cases; i++) {
    const scene = i % 6,
      mirror = !!(Math.floor(i / 6) % 2);
    for (const kind of Object.keys(totals)) {
      const away = kind === 'cpu';
      const deck = away ? [2, 4, 7, 11] : [0, 3, 6, 9];
      let s = { ...E.fresh(scene, deck, 89781 * i + 5231, away, mirror, difficulty), live };
      const passTo =
        kind === 'planned'
          ? [[0], [0], [0, mirror ? 3 : 1], [0], [2, 0], [2, 0]][scene]
          : kind === 'striker'
            ? [0]
            : [];
      while (!s.done) {
        const a = away ? E.cpu(s) : passTo.length ? Q.pass(s, passTo.shift()) : Q.shoot(s);
        const call = away ? Q.defend(s) : E.autoDef(s);
        if (away) {
          actions.add(a.type);
          turns++;
        }
        const clock = s.clock;
        s = E.play(s, a, call);
        assert(s.clock < clock && s.turn <= 30);
      }
      assert.notEqual(s.fx.outcome, 'time');
      totals[kind] += Number(E.report(s).score);
    }
  }
  if (live && difficulty > 0) assert.deepEqual(actions, new Set(['shot', 'run', 'carry', 'pass']));
  return { ...totals, cpuTurns: turns / cases };
}
const old = benchmark(1, false);
const [casual, standard, expert] = [0, 1, 2].map((d) => benchmark(d, true));
console.table({ old, casual, standard, expert });
assert(standard.direct < old.direct * 0.4 && standard.striker < old.striker * 0.8);
assert(standard.cpuTurns > old.cpuTurns);
assert(standard.cpu >= standard.planned && casual.planned > casual.cpu);
assert(casual.cpu < standard.cpu && standard.cpu < expert.cpu);
for (const row of [casual, standard, expert]) {
  assert(row.planned > row.direct * 2 && row.planned > cases * 0.12);
  assert(row.cpu > cases * 0.1 && row.cpu < cases * 0.8);
}
console.log('PASS: ' + cases + ' possessions per script, 6 scenes, both flanks.');
