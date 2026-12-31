// Preview an instruction, never a simulated outcome. All geometry is in pitch units.
(() => {
  'use strict';
  const mint = '#75ffda',
    white = '#fbffff',
    gold = '#ffdc58',
    edge = '#062436df';
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
  function overlay(canvas, paint) {
    const c = canvas.getContext('2d');
    c.save();
    try {
      c.setTransform(canvas.width / 800, 0, 0, canvas.height / 444, 0, 0);
      c.clearRect(0, 0, 800, 444);
      c.lineCap = c.lineJoin = 'round';
      paint(c);
    } finally {
      c.restore();
    }
  }

  function stroke(c, color, width) {
    c.strokeStyle = edge;
    c.lineWidth = width + 3.5;
    c.stroke();
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }

  function mark(c, p, color, shot = false, size = 1) {
    c.beginPath();
    c.ellipse(p.x, p.y, (shot ? 12 : 17) * size, (shot ? 12 : 7.5) * size, 0, 0, 2 * Math.PI);
    c.fillStyle = shot ? '#0a223893' : color + '36';
    c.fill();
    stroke(c, color, 3.5 * size);
    if (shot) {
      c.beginPath();
      c.arc(p.x, p.y, 4, 0, Math.PI * 2);
      c.fillStyle = gold;
      c.fill();
    }
  }

  // Trim by distance along the arc so lofted and ground passes have equal arrowheads.
  function arrow(
    c,
    from,
    to,
    color,
    { dashed = false, shot = false, arc = 0, curl = 0, cross = 0, step = 0 } = {},
  ) {
    const dx = to.x - from.x,
      dy = to.y - from.y;
    const points = [];
    let length = 0;
    for (let i = 0; i <= 56; i++) {
      const t = i / 56,
        wave = Math.sin(Math.PI * t);
      const x = from.x + dx * t + wave * cross;
      const y = from.y + dy * t + wave * curl - 4 * t * (1 - t) * arc + step * Math.sin(2 * Math.PI * t);
      if (i) length += Math.hypot(x - points[i - 1].x, y - points[i - 1].y);
      points.push({ x, y, length });
    }
    const at = (d) => {
      const i = points.findIndex((p) => p.length >= d);
      if (i <= 0) return i < 0 ? to : from;
      const a = points[i - 1],
        b = points[i],
        k = (d - a.length) / (b.length - a.length || 1);
      return { x: a.x + k * (b.x - a.x), y: a.y + k * (b.y - a.y) };
    };
    if (Math.hypot(dx, dy) > 28) {
      const inset = shot ? 16 : Math.min(20, length * 0.22);
      // A steep cross can crest just over the destination. Stop on first entry
      // into the target, otherwise the descending arrow can point backwards.
      const end = points.find((p) => Math.hypot(to.x - p.x, to.y - p.y) <= inset).length;
      const begin = Math.min(length * 0.22, 16);
      const head = Math.min(18, (end - begin) * 0.55);
      const tip = at(end),
        neck = at(end - head * 0.75),
        start = at(begin);
      c.beginPath();
      c.moveTo(start.x, start.y);
      for (const p of points) if (p.length > begin && p.length < end - head * 0.75) c.lineTo(p.x, p.y);
      c.lineTo(neck.x, neck.y);
      if (dashed) c.setLineDash([13, 11]);
      stroke(c, color, 5);
      c.setLineDash([]);
      c.save();
      c.translate(tip.x, tip.y);
      c.rotate(Math.atan2(tip.y - neck.y, tip.x - neck.x));
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(-head, -head * 0.52);
      c.lineTo(-head * 0.77, 0);
      c.lineTo(-head, head * 0.52);
      c.closePath();
      c.strokeStyle = edge;
      c.lineWidth = 4;
      c.stroke();
      c.fillStyle = color;
      c.fill();
      c.restore();
    }
    mark(c, to, color, shot, clamp(length / 62, 0.64, 1));
  }

  globalThis.drawMove = (canvas, s, a) =>
    overlay(canvas, (c) => {
      if (!s || !a || s.done) return;
      const E = globalThis.MatchEngine,
        b = s.p[s.owner];
      if (a.type === 'run' || a.type === 'carry') {
        const run = a.type === 'run',
          i = run ? a.i : s.owner;
        // attackMovement creates a new position array. No defence or random rolls.
        const from = s.p[i],
          to = E.attackMovement(s, a)[i];
        const len = Math.hypot(to.x - from.x, (to.y - from.y) * 1.52);
        arrow(c, from, to, mint, {
          dashed: run,
          curl: run && len > 65 ? (from.y < 274 ? 1 : -1) * Math.min(19, len * 0.09) : 0,
          step: a.style === 'step' ? (b.y > 274 ? -12 : 12) : 0,
        });
        return;
      }
      const shot = a.type === 'shot';
      const target = shot ? E.shotTarget(s, a) : E.passTarget(s, a.i, a.style);
      const start = { x: b.x + (target.x < b.x - 12 ? -18 : 18), y: b.y - 8 };
      // Project the intended strike onto the goal plane, accounting for its height.
      const height = a.style === 'chip' ? 17 : a.style === 'finesse' ? 26 : 5;
      const to = shot ? { x: target.x, y: target.y - height - 8 } : target;
      const dy = target.y - b.y,
        dist = Math.hypot(target.x - start.x, dy * 1.6);
      const high = a.style === 'cross' || a.style === 'lob';
      const loft = high
        ? Math.min(91, dist * 0.235)
        : a.style === 'chip'
          ? 66
          : a.style === 'finesse'
            ? 20
            : shot
              ? 11
              : 2.5;
      arrow(c, start, to, shot ? gold : white, {
        shot,
        arc: Math.min(loft, dist * 0.3, Math.min(b.y, target.y) - 36),
        cross: a.style === 'cross' ? Math.sign(dy) * 13 : 0,
        curl: a.style === 'finesse' ? (target.y < 274 ? 14 : -14) : 0,
      });
    });

  // Show assignments against the current positions. Never inspect the next CPU action.
  globalThis.drawDefence = (canvas, s, call) =>
    overlay(canvas, (c) => {
      if (!s || s.done || !call) return;
      const p = s.p,
        b = p[s.owner],
        backs = [4, 7, 5, 6];
      const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.65);
      if (call === 'rush') {
        const g = p[8];
        arrow(
          c,
          g,
          {
            x: g.x + clamp(clamp(b.x + 50, 527, 661) - g.x, -116, 36),
            y: g.y + clamp(274 + clamp((b.y - 274) * 0.24, -24, 24) - g.y, -26, 26),
          },
          gold,
        );
      } else if (call === 'press') {
        const nearest = [4, 5, 6, 7].reduce((u, v) => (dist(p[u], b) < dist(p[v], b) ? u : v));
        arrow(c, p[nearest], { x: b.x + 19, y: b.y }, mint);
      } else if (call === 'hold') {
        for (const i of backs) mark(c, p[i], mint);
      } else if (call === 'track') {
        const free = new Set([0, 1, 2, 3]);
        for (const i of backs) {
          const target =
            i === 4 && MatchEngine.scenes[s.scene].shape === 'man'
              ? 0
              : [...free].sort((a, b) => dist(p[i], p[a]) - dist(p[i], p[b]))[0];
          free.delete(target);
          c.beginPath();
          c.moveTo(p[i].x, p[i].y);
          c.lineTo(p[target].x, p[target].y);
          c.setLineDash([9, 10]);
          stroke(c, mint, 3);
          c.setLineDash([]);
          mark(c, p[i], mint, false, 0.8);
        }
      }
    });
})();
