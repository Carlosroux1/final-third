// Short, simultaneous runs before the next touch. No simulation or random draws:
// timing a pass reads actual player positions at that instant.
globalThis.RunPlay = (() => {
  'use strict';
  const E = globalThis.MatchEngine;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const distance = (a, b) => Math.hypot(a.x - b.x, 1.65 * (a.y - b.y));
  const limit = (a, b, reach) => {
    const f = Math.min(1, reach / Math.max(1, distance(a, b)));
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
  };

  // Closest approach during two simultaneous runs, in the engine's pitch units.
  function separation(a, b, c, d) {
    const x = a.x - c.x,
      y = 1.65 * (a.y - c.y);
    const u = b.x - d.x - x,
      v = 1.65 * (b.y - d.y) - y;
    const t = clamp(-(x * u + y * v) / (u * u + v * v || 1), 0, 1);
    return Math.hypot(x + u * t, y + v * t);
  }

  function plan(s) {
    const old = s.p,
      p = old.map((q) => ({ ...q })),
      b = p[s.owner];
    const shape = E.scenes[s.scene].shape;
    const side = Math.sign(b.y - 274) || s.side || 1;
    const near = side < 0 ? 1 : 3,
      far = 4 - near;
    const wide = Math.abs(b.y - 274) > 67;
    const drops = shape === 'man' && s.owner === 2 && !s.turn;
    const line = [4, 5, 6, 7, 8].filter((j) => !drops || j !== 4).sort((i, j) => p[j].x - p[i].x);
    const depth = p[line[1]].x;
    // Lay the run just inside the current line. The two covering players keep
    // their depth, so even a pass released during the run stays onside.
    const top = Math.min(642, Math.max(depth, b.x + 18) - 7);
    const channel = 274 + side * 39;
    const changeSide = s.turn % 2 ? -side : side;
    const targets = [];
    function aim(i, x, y, label) {
      if (i === s.owner || targets.some((t) => t.i === i)) return;
      targets.push({ i, x: clamp(x, 50, top), y: clamp(y, 134, 414), label });
    }

    if (drops) {
      // The central forward checks short as the winger leaves the touchline.
      aim(0, b.x + 101, 274 + side * 23, 'Drop short');
      aim(near, top, 274 + side * 53, 'Diagonal run');
      aim(far, top - 19, 274 - side * 65, 'Inside run');
    } else if (shape === 'recover' && b.x < 330 && !wide) {
      aim(near, top, 274 + side * 45, 'Diagonal run');
      aim(0, top, 274 - side * 61, 'Channel run');
      aim(far, top - 52, 274 - side * 133, 'Wide run');
    } else if (wide) {
      const combine = (shape === 'shift' || shape === 'block') && !s.combination;
      if (combine) aim(2, b.x - 84, 274 + side * 91, 'Wide support');
      if (s.owner === 2 && b.x < 510) {
        aim(near, b.x + 134, 274 + side * 131, 'Overlap');
      }
      if (b.x >= 565) {
        aim(2, b.x - 139, 274 + side * 8, 'Cutback support');
        aim(0, b.x - 82, 274 + side * 42, 'Near-post run');
      }
      if (s.turn % 2 && b.x > 410) {
        aim(far, Math.min(595, top - 10), 274 - side * 46, 'Far-post run');
        aim(0, Math.min(618, top), channel, 'Near-post run');
      } else {
        aim(0, Math.min(586, top - 9), channel, b.x > 430 ? 'Near-post run' : 'Inside run');
        aim(far, Math.min(544, top - 46), 274 - side * 60, 'Far-post run');
      }
      aim(2, Math.max(205, b.x - 96), 274 + side * 18, 'Late run');
      aim(near, b.x + 100, 274 + side * 118, 'Overlap');
    } else {
      // A central carrier needs both a runner beyond the line and a short outlet.
      const split = s.owner === 0 || s.turn % 2;
      if (split) aim(far, top, 274 - side * 55, 'Diagonal run');
      aim(0, top, 274 + changeSide * 35, 'Channel run');
      aim(near, top - 14, 274 + side * (split ? 85 : 58), 'Inside run');
      aim(far, top - 45, 274 - side * 117, 'Wide run');
      aim(2, Math.max(215, b.x - 109), 274 - changeSide * 42, 'Support run');
    }
    // When the front line is already set, a winger checks towards the ball
    // rather than standing alongside the other forwards.
    if (s.turn && targets.every((t) => distance(old[t.i], t) < 92)) {
      const t = targets.find((q) => q.i === far) || targets.find((q) => q.i === near);
      if (t) {
        t.x = Math.max(95, old[t.i].x - 102);
        t.y = 274 + (t.i === 1 ? -1 : 1) * 96;
        t.label = 'Check short';
      }
    }

    // Reserve passing lanes in priority order. If the preferred path crosses a
    // teammate, try nearby lanes before shortening the run.
    const reserved = [s.owner, 8];
    function place(i, goal, reach, minimumX, maximumX, attacking) {
      const a = old[i];
      const desired = limit(a, goal, reach);
      const ownerGap = Math.min(70, distance(a, b));
      let best,
        bestCost = Infinity;
      function candidate(x, y) {
        const to = limit(a, { x, y }, reach);
        to.x = clamp(to.x, minimumX, maximumX);
        to.y = clamp(to.y, 127, 418);
        if (!attacking && separation(a, to, b, b) < ownerGap - 1e-6) return;
        let cost = distance(desired, to);
        if (cost >= bestCost) return;
        for (const j of reserved) {
          const teammate = attacking && j < 4;
          const cushion = !attacking && j === s.owner ? Math.min(75, distance(a, old[j])) : 0;
          const spacing = teammate ? 92 : Math.max(48, cushion);
          const clearance = teammate ? 74 : Math.max(32, cushion);
          const end = distance(to, p[j]),
            pass = separation(a, to, old[j], p[j]);
          cost += Math.max(0, spacing - end) * 24 + Math.max(0, clearance - pass) * 15;
          if (cost >= bestCost) return;
        }
        if (attacking) {
          for (let j = 4; j <= 7; j++) {
            const gap = separation(a, to, old[j], old[j]);
            cost += Math.max(0, 34 - gap) * 2.5;
          }
        }
        if (cost < bestCost) {
          bestCost = cost;
          best = to;
        }
      }
      candidate(desired.x, desired.y);
      if (bestCost > 0.1) {
        candidate(a.x, a.y);
        for (const radius of [23, 47, 75, 108, 145, 184]) {
          if (bestCost < radius - 2 && distance(a, goal) < reach) break;
          for (let j = 0; j < 12; j++) {
            const theta = (j * Math.PI) / 6;
            candidate(
              desired.x + radius * Math.cos(theta),
              desired.y + (side * radius * Math.sin(theta)) / 1.65,
            );
          }
        }
      }
      if (best) Object.assign(p[i], best);
      reserved.push(i);
    }
    let runner = targets[0],
      impact = -1;
    for (const t of targets) {
      const pace = E.stat(s, t.i).pace;
      const reach = (s.turn ? 80 : 114) + pace * 0.85;
      place(t.i, t, reach, 49, top, true);
      const length = distance(p[t.i], old[t.i]);
      const priority = length * (t === targets[0] ? 1.75 : 1);
      if (priority > impact) {
        runner = t;
        impact = priority;
      }
    }
    // The centre-back and fullbacks shadow a marker, while the spare man
    // protects the gap behind them. No possession or clock change occurs here.
    const marked = new Set();
    for (const j of [4, 5, 7, 6]) {
      const a = old[j];
      const assigned = targets
        .filter((t) => !marked.has(t.i))
        .sort((u, v) => distance(old[u.i], a) - distance(old[v.i], a))[0];
      const i = j === 4 && s.owner !== 0 ? 0 : assigned?.i;
      const track = i != null && (j === 4 || distance(a, old[i]) < 211);
      if (track) marked.add(i);
      const zone =
        j === 6
          ? { x: b.x + 50, y: 274 + (b.y - 274) * 0.52 }
          : { x: depth - 20, y: 274 + (a.y - 274) * 0.68 + (b.y - 274) * 0.18 };
      const dest = track ? { x: p[i].x + 48, y: 274 + (p[i].y - 274) * 0.77 } : zone;
      const pull = shape === 'man' && j === 4 ? 0.64 : shape === 'track' ? 0.49 : 0.36;
      const goal = { x: a.x + (dest.x - a.x) * pull, y: a.y + (dest.y - a.y) * pull };
      if (shape === 'recover' && !s.turn) goal.x = Math.max(goal.x, a.x + 43);
      const anchor = j === line[0] || j === line[1];
      place(j, goal, shape === 'man' && j === 4 ? 82 : 64, anchor ? depth : 48, 665, false);
    }
    const longest = Math.max(...targets.map((t) => distance(p[t.i], old[t.i])));
    return {
      p,
      runner: runner.i,
      label: runner.label,
      ms: clamp(Math.round(1140 + 4.8 * longest), 1400, 2200),
    };
  }
  return Object.freeze({ plan });
})();
