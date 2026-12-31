// One tap selects the technique. The user still chooses the action and the receiver.
// Only current positions, the previous run and the engine's pre-action ratings are used.
globalThis.QuickPlay = (() => {
  'use strict';
  const E = globalThis.MatchEngine;
  const distance = (p, q) => Math.hypot(p.x - q.x, (p.y - q.y) * 1.65);
  const width = (p) => Math.abs(p.y - 274);
  const flank = (p) => Math.sign(p.y - 274);
  const goal = { x: 710, y: 274 };

  function choose(s, type, rate, receiver) {
    if (s.done) throw Error('Possession complete');
    const list = E.best(s).filter(({ a }) => a.type === type && a.i === receiver);
    if (!list.length) throw RangeError('Choose another teammate');
    // Keep enough time to finish whenever a quicker delivery or touch allows it.
    const inTime = list.filter(({ a }) => E.cost(a) < s.clock);
    let result,
      best = -Infinity;
    for (const item of inTime.length ? inTime : list) {
      const score = rate(item);
      if (score > best) {
        best = score;
        result = item.a;
      }
    }
    return result;
  }

  function pass(s, i) {
    const b = s.p[s.owner],
      r = s.p[i];
    return choose(
      s,
      'pass',
      ({ a, value, risk }) => {
        const spot = E.passTarget(s, i, a.style);
        const length = distance(b, r),
          room = E.nearest(s.p, spot);
        // The engine's risk field is the chance of completing a delivery.
        let score = 0.67 * value + 0.33 * risk;
        if (a.style === 'through') {
          if (s.last?.runner === i && room > 43) score += 0.11;
          if (r.x > b.x && spot.x > r.x + 40 && room > 66) score += 0.04;
          if (spot.x > s.p[8].x - 20 && width(spot) < 45) score -= 0.18;
        }
        // Give a forward dropping into midfield a clean first touch. On the next
        // pass, lead the winger into space beyond the forward.
        if (s.owner === 0 && (i === 1 || i === 3) && spot.x > b.x + 35 && risk > 0.55) score += 0.12;
        if (a.style === 'cross' && width(spot) > 67 && flank(b) === flank(spot)) score -= 0.14;
        if (a.style === 'feet' && (length < 154 || (E.scenes[s.scene].shape === 'man' && i === 0)))
          score += 0.065;
        if (a.style === 'driven' && E.nearest(s.p, b) < 65) score += 0.04;
        if (a.style === 'lob' && length < 150) score -= 0.07;
        if (width(b) > 67 && width(r) < 78 && r.x > 347) {
          if (a.style === 'cross' && spot.x > 390 && (b.x < 550 || r.x > b.x - 120)) score += 0.08;
          if (a.style === 'cutback' && b.x >= 515 && spot.x < b.x) score += 0.14;
        }
        // Preserve a wide supporting option during a rotation or overload.
        if (
          !s.combination &&
          ['shift', 'block'].includes(E.scenes[s.scene].shape) &&
          width(b) > 67 &&
          width(r) > 67 &&
          flank(b) === flank(r) &&
          width(spot) > 67 &&
          flank(spot) === flank(b)
        )
          score += 0.16;
        return score;
      },
      i,
    );
  }

  function shoot(s) {
    // Engine ratings already account for shot angle, blocks, the keeper and the player's specialty.
    return choose(s, 'shot', ({ value }) => value);
  }

  function dribble(s) {
    const b = s.p[s.owner],
      pressure = E.nearest(s.p, b);
    return choose(s, 'carry', ({ a, value }) => {
      const dest = E.attackMovement(s, a)[s.owner];
      const gain = distance(b, goal) - distance(dest, goal);
      const room = Math.min(E.nearest(s.p, dest), distance(s.p[8], dest));
      const mid = { x: (b.x + dest.x) / 2, y: (b.y + dest.y) / 2 };
      const feint = a.style === 'step';
      let score = value * 0.55 + gain * 0.0025 + Math.min(room, 112) * 0.0018;
      if (distance(b, dest) < 25) score -= 0.6;
      if (E.nearest(s.p, mid) < 32 && !feint) score -= 0.35;
      if (room < 37) score -= 0.32;
      if (feint && pressure < 75) score += 0.12;
      if (width(dest) > 137) score -= 0.1;
      return score;
    });
  }

  function defend(s) {
    const b = s.p[s.owner],
      g = s.p[8],
      gap = E.nearest(s.p, b);
    const cover = s.p.slice(4, 8).some((d) => d.x > b.x && Math.abs(d.y - b.y) < 45);
    if (b.x > 518 && width(b) < 61 && !cover && gap > 60 && g.x > b.x + 25 && g.x > 626) return 'rush';
    if (gap < 60 || (b.x < 370 && gap < 126)) return 'press';
    if (s.last?.type === 'run' || (width(b) > 68 && b.x > 365)) return 'track';
    return 'hold';
  }
  return Object.freeze({ pass, shoot, dribble, defend });
})();
