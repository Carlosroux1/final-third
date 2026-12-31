'use strict';
const assert = require('node:assert/strict');
require('../roster.js');
require('../engine.js');
require('../commentary.js');
const E = MatchEngine,
  R = MatchRead;
const outcomes = new Set(),
  styles = new Set(),
  calls = Object.keys(E.tactics);
const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.65);
let checks = 0;
function validate(s, a, call) {
  const z = E.play(s, a, call);
  const original = JSON.stringify([s, z]);
  const { attack, defence } = R.recap(s, z);
  const hint = R.tell(s);
  for (const [line, max] of [
    [attack, 48],
    [defence, 48],
    [hint, 48],
    [R.defence(s, call), 35],
  ]) {
    assert(line.length > 4 && line.length <= max && !/undefined|null|NaN|[<>]/.test(line), line);
  }
  assert.deepEqual(R.recap(s, z), { attack, defence });
  assert.equal(R.tell({ ...s, seed: 123, away: !s.away, difficulty: 2 }), hint);
  assert.equal(JSON.stringify([s, z]), original);
  assert(attack.startsWith(E.stat(s, a.type === 'run' ? a.i : s.owner).name));
  if (a.type === 'pass') assert(attack.endsWith('No. ' + s.p[a.i].n));
  if (a.type === 'shot')
    assert(attack.includes({ near: 'near post', far: 'far post', centre: 'middle' }[a.aim]));
  if (defence.includes('followed')) {
    assert.equal(a.type, 'run');
    const d = z.p.find((v) => defence.startsWith('No. ' + v.n + ' '));
    assert(dist(d, z.p[a.i]) < 86);
  }
  if (['block', 'interception', 'tackle'].includes(z.fx.outcome)) {
    const d = z.p.find((v) => defence.startsWith('No. ' + v.n + ' '));
    assert(d && d.n < 7 && dist(d, z.fx.ball) < 14);
  }
  if (defence.includes('came off')) assert(z.p[8].x < s.p[8].x - 16);
  if (defence.includes('offside')) assert(E.offside(s, a.i));
  if (hint.includes('is free')) {
    const i = s.p.findIndex((v) => hint.startsWith('No. ' + v.n + ' '));
    assert(i !== s.owner && !E.offside(s, i) && E.nearest(s.p, s.p[i]) > 100);
  }
  checks++;
  outcomes.add(z.fx.outcome);
  styles.add(a.style);
  return z;
}
for (let scene = 0; scene < 6; scene++)
  for (const mirror of [false, true])
    for (let n = 0; n < 3; n++) {
      const s = E.fresh(scene, [n, 3 + n, 6 + n, 9 + n], 31 + scene + n, mirror, mirror, n);
      assert.equal(new Set(calls.map((call) => R.defence(s, call))).size, 4);
      assert(R.defence(s, 'press').includes('No. ' + s.p[s.owner].n));
      for (const a of E.choices(s)) for (const call of calls) validate(s, a, call);
      for (let t = 0; t < 8; t++) {
        let u = { ...s, seed: t * 31337 + scene };
        while (!u.done) u = validate(u, E.cpu(u), calls[(u.turn + t) % 4]);
      }
    }
const s = E.fresh(0);
const off = E.fresh(0);
off.p[0].x = 656;
validate(off, { type: 'pass', style: 'feet', i: 0 }, 'hold');
validate({ ...s, clock: 1 }, { type: 'carry', style: 'step' }, 'hold');
assert.deepEqual(
  outcomes,
  new Set(['', 'interception', 'offside', 'tackle', 'goal', 'save', 'wide', 'block', 'time']),
);
assert.deepEqual(styles, new Set(Object.keys(E.styles)));
console.log('PASS', checks, 'recaps,', styles.size, 'styles,', calls.length, 'calls, all outcomes');
