// Record target geometry without browser, canvas or third-party dependencies.
'use strict';
const assert = require('node:assert/strict');
require('../roster.js');
require('../engine.js');
require('../routes.js');
const E = MatchEngine;
let clears = 0,
  checks = 0;
const rings = [];
const finite = (...v) => assert(v.every(Number.isFinite));
const noop = () => {};
const ctx = {
  save: noop,
  restore: noop,
  beginPath: noop,
  closePath: noop,
  fill: noop,
  stroke: noop,
  rotate: finite,
  translate: finite,
  moveTo: finite,
  lineTo: finite,
  arc: finite,
  setLineDash: noop,
  setTransform(...v) {
    assert.deepEqual(v, [2, 0, 0, 2, 0, 0]);
  },
  clearRect(...v) {
    assert.deepEqual(v, [0, 0, 800, 444]);
    clears++;
    rings.length = 0;
  },
  ellipse(x, y, ...args) {
    finite(x, y, ...args);
    rings.push({ x, y });
  },
};
const canvas = { width: 1600, height: 888, getContext: () => ctx };
for (const scene of E.scenes.keys())
  for (const mirror of [false, true]) {
    const s = E.fresh(scene, undefined, 42, false, mirror),
      before = JSON.stringify(s);
    for (const a of E.choices(s)) {
      const index = a.i ?? s.owner;
      const target = a.type === 'shot' ? E.shotTarget(s, a) : E.attackMovement(s, a)[index];
      const height = a.type !== 'shot' ? 0 : a.style === 'chip' ? 25 : a.style === 'finesse' ? 34 : 13;
      drawMove(canvas, s, a);
      assert.deepEqual(rings, [{ x: target.x, y: target.y - height }]);
      checks++;
    }
    for (const call of Object.keys(E.tactics)) {
      drawDefence(canvas, s, call);
      assert.equal(rings.length, call === 'track' || call === 'hold' ? 4 : 1);
      checks++;
    }
    for (const clear of [drawMove, drawDefence]) {
      clear(canvas, s, null);
      assert.equal(rings.length, 0);
      checks++;
    }
    assert.equal(JSON.stringify(s), before);
  }
assert.equal(clears, checks);
console.log('PASS:', checks, 'route overlays and clears across both flanks');
