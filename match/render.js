// All public coordinates use the same 800 x 444 plane as the match engine.
// Ball x/y refer to the point on the turf below it. Height z is in pixels.
function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const pitch = document.createElement('canvas');
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const depth = (y) => 0.745 + y * 0.00092;
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  const between = (t, start, end) => ease(clamp((t - start) / (end - start)));
  const shot = (kind) => ['shot', 'chip', 'finesse'].includes(kind);
  const strike = (kind) => shot(kind) || ['pass', 'cross', 'lob'].includes(kind);
  const faces = (i) => (i < 4 ? 1 : -1);
  let scene,
    active,
    portrait = false;
  function setPortrait(next) {
    if (next === portrait) return;
    portrait = next;
    scene = null;
    canvas.width = portrait ? 1200 : 1600;
    canvas.height = portrait ? 1320 : 888;
  }
  function project(p) {
    if (!portrait) return p;
    const f = 710 - p.x;
    return {
      ...p,
      x: 300 + (p.y - 274) * (1.54 + f * 0.00027),
      y: 153 + f * 0.73,
      scale: 0.8 + f * 0.00049,
    };
  }

  function background(light = 'night') {
    const w = canvas.width,
      h = canvas.height;
    if (pitch.width !== w || pitch.height !== h || scene !== light) {
      pitch.width = w;
      pitch.height = h;
      const back = pitch.getContext('2d');
      back.scale(2, 2);
      if (portrait) uprightStadium(back, light);
      else stadium(back, light);
      scene = light;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(pitch, 0, 0);
    ctx.setTransform(2, 0, 0, 2, 0, 0);
  }

  function oval(x, y, rx, ry, fill, stroke, lineWidth = 1) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }

  function atBall(s) {
    const b = s.fx?.ball;
    if (b && s.fx.outcome) return { x: b.x, y: b.y, z: b.z || 0 };
    const p = s.p[s.owner] || s.p[0];
    return { x: p.x + 18 * faces(s.owner), y: p.y, z: 0 };
  }

  function drawBall(b) {
    const size = portrait ? 1.08 : 0.9 + 0.1 * depth(b.y);
    ctx.save();
    ctx.translate(b.x, b.y - 8 - b.z);
    ctx.scale(size, size);
    ctx.rotate((b.x + b.y * 0.5) * 0.1);
    oval(0, 0, 9, 9, '#f9ffff', '#081628', 2);
    for (let i = 0; i < 5; i++) {
      ctx.rotate(Math.PI * 0.4);
      oval(0, 7.2, 2.6, 1.7, '#18253a');
    }
    oval(0, 0, 3.5, 3.5, '#122238');
    ctx.restore();
  }

  function paint(s, players, selected, b, time, trail = null) {
    background(s.light);
    if (portrait) {
      players = players.map((p) => {
        const q = project(p);
        q.dir = p.building ? p.dir : q.x < 300 ? 1 : -1;
        if (p.pose === 'dive') q.dir = q.x < 300 ? -1 : 1;
        return q;
      });
      b = project(b);
      // Keep the ball at the visible boot as the screen depth axis changes.
      if (!s.done && time === 1) b.x += 13 * players[s.owner].dir;
      else if (time < 1) {
        const close = players.slice(0, 4).find((p) => Math.hypot(p.x - b.x, p.y - b.y) < 20);
        if (close) {
          const gap = Math.hypot(close.x - b.x, close.y - b.y);
          b.x += 13 * close.dir * (1 - between(gap, 13, 20));
        }
      }
    }
    if (trail) showRun(trail);
    const sorted = players.slice().sort((a, b) => a.y - b.y);
    for (const p of sorted) {
      const d = p.scale ?? depth(p.y);
      const wide = p.pose === 'dive' ? p.phase * 10 : 0;
      oval(p.x + 3, p.y, (23 + wide) * d, 6.3 * d, '#03253d4c');
      if (selected === p.i) {
        oval(p.x, p.y, 31 * d, 9 * d, '#3cfdc531', '#063b37', 7);
        oval(p.x, p.y, 31 * d, 9 * d, null, '#6effda', 4);
      }
    }
    oval(b.x, b.y, 10, 3.5, b.z > 48 ? '#06251954' : '#06251993');
    for (const p of sorted) {
      const attacking = p.i < 4;
      const slot = attacking !== !!s.away ? 0 : 1;
      const kit = p.i === 8 ? 'keeper' : ['home', 'away', 'violet'][s.clubs?.[slot] ?? slot];
      footballer(
        ctx,
        p.x,
        p.y,
        p.scale ?? depth(p.y),
        kit,
        p.n,
        p.dir,
        p.pose,
        p.phase,
        attacking ? p.id : undefined,
      );
    }
    // A brief flex of the back net when the ball crosses the goal line.
    if (s.fx?.outcome === 'goal' && time > 0.81 && time < 1) {
      const flex = Math.sin(((time - 0.81) * Math.PI) / 0.19);
      const y = b.y - 8 - b.z,
        x = b.x;
      ctx.save();
      ctx.globalAlpha = flex * 0.85;
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#efffff';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * 4 - 4, y - 16);
        ctx.quadraticCurveTo(x + i * 4 + flex * 18, y, x + i * 4 + 2, y + 14);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawBall(b);
  }

  // Forward motion is measured in pitch units. The runner accelerates before
  // the covering defender, who reacts after a short delay.
  function buildUp(before, plan, t) {
    const index = plan.runner;
    const players = [],
      p = before.p.map((a, i) => {
        const end = plan.p[i],
          dx = end.x - a.x,
          dy = end.y - a.y;
        const distance = Math.hypot(dx, dy * 1.65);
        const start = i === index ? 0 : i < 4 ? 0.09 + i * 0.035 : 0.15 + (i % 3) * 0.04;
        const q = clamp((t - start) / (1 - start));
        const f = 0.33 * q + 0.67 * ease(q);
        const moving = q > 0 && q < 1 && distance > 4;
        const pos = { ...a, x: mix(a.x, end.x, f), y: mix(a.y, end.y, f) };
        const dir = (portrait ? dy : dx) > 0 ? 1 : -1;
        players.push({
          ...pos,
          i,
          dir: moving ? dir : faces(i),
          pose: moving ? 'run' : 'idle',
          phase: f * distance * 0.109,
          building: moving,
        });
        return pos;
      });
    const state = { ...before, p, live: true };
    const dx = plan.p[index].x - before.p[index].x,
      dy = plan.p[index].y - before.p[index].y;
    if (dx > 20 && t > 0.05) state.last = { ...before.last, runner: index, dx, dy };
    paint(state, players, before.owner, atBall(before), 1, { a: before.p[index], b: plan.p[index], t });
    return state;
  }

  function showRun({ a, b, t }) {
    const from = project(a),
      to = project(b);
    const dx = to.x - from.x,
      dy = to.y - from.y,
      length = Math.hypot(dx, dy);
    if (length < 23) return;
    ctx.save();
    ctx.translate(from.x, from.y);
    ctx.rotate(Math.atan2(dy, dx));
    const fading = ctx.createLinearGradient(0, 0, length, 0);
    fading.addColorStop(0, '#75ffe011');
    fading.addColorStop(0.65, '#6dffed70');
    fading.addColorStop(1, '#e2fff890');
    ctx.fillStyle = fading;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length - 3, -6);
    ctx.lineTo(length - 3, 6);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.setLineDash([5, 8]);
    ctx.lineDashOffset = -t * 26;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length - 8, 0);
    ctx.strokeStyle = '#cafffae8';
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#d6fff5';
    ctx.lineWidth = 3;
    for (const end of [length - 12, length - 3]) {
      ctx.beginPath();
      ctx.moveTo(end - 6, -7);
      ctx.lineTo(end, 0);
      ctx.lineTo(end - 6, 7);
      ctx.stroke();
    }
    ctx.restore();
  }

  function reaches(fx) {
    return fx && (fx.outcome === 'save' || (shot(fx.kind) && ['goal', 'wide'].includes(fx.outcome)));
  }

  function draw(s, selected = -1) {
    cancel();
    const b = atBall(s);
    const players = s.p.map((p, i) => {
      const keeper = i === 8 && reaches(s.fx);
      const celebrates = i < 4 && s.fx?.outcome === 'goal';
      const pose = keeper ? 'dive' : celebrates ? 'cheer' : 'idle';
      return { ...p, i, dir: faces(i), pose, phase: 1 };
    });
    paint(s, players, selected, b, 1);
  }

  // Record paths once. A defender is a fraction late to react, an off-ball
  // runner arcs into space and the passer plants before the follow-through.
  function action(before, after) {
    const fx = after.fx;
    const owner = before.owner;
    const kick = strike(fx.kind);
    const a = atBall(before),
      b = atBall(after);
    const dx = b.x - a.x,
      dy = b.y - a.y,
      distance = Math.hypot(dx, dy * 1.6);
    const scorer = fx.outcome === 'goal';
    const save = fx.outcome === 'save';
    const stops = ['interception', 'block', 'tackle'].includes(fx.outcome);
    const release = kick ? Math.min(0.21, 115 / Math.max(1, fx.ms || 800)) : 0;
    const contact = scorer ? 0.83 : fx.outcome ? 0.94 : 0.98;
    const lob = fx.kind === 'lob' || fx.kind === 'cross';
    const loft =
      fx.kind === 'chip'
        ? 66
        : lob
          ? Math.min(91, distance * 0.235)
          : fx.kind === 'finesse'
            ? 20
            : fx.kind === 'shot'
              ? 11
              : 2.5;
    const arc = Math.min(loft, distance * 0.3, Math.min(a.y, b.y) - 36);
    const cross = fx.kind === 'cross' ? Math.sign(dy) * 13 : 0;
    const curl = fx.kind === 'finesse' ? (b.y < 274 ? 14 : -14) : 0;
    const shotDir = dx < -12 ? -1 : 1;
    const paths = after.p.map((p, i) => {
      const from = before.p[i];
      const vx = p.x - from.x,
        vy = p.y - from.y;
      const len = Math.hypot(vx, vy * 1.52);
      const shooter = i === owner && kick;
      const keeper = i === 8 && reaches(fx);
      const begin = shooter ? release : keeper ? 0.29 : i >= 4 ? 0.075 : 0;
      const end = scorer ? 0.88 : i === after.owner || keeper ? contact : 1;
      const turn = Math.abs(vx) > 11 ? Math.sign(vx) : faces(i);
      const bend =
        i !== owner && i < 4 && len > 65 ? (from.y < 274 ? 1 : -1) * Math.min(19, len * 0.09) : 0;
      return { from, p, i, len, shooter, keeper, begin, end, turn, bend };
    });

    return function frame(t) {
      const players = paths.map(({ from, p, i, len, shooter, keeper, begin, end, turn, bend }) => {
        const u = clamp((t - begin) / (end - begin));
        const moving = u > 0 && u < 1 && len > 7;
        const f = 0.42 * u + 0.58 * ease(u);
        let x = mix(from.x, p.x, f),
          y = mix(from.y, p.y, f) + bend * Math.sin(Math.PI * f);
        if (fx.kind === 'skill' && i === owner)
          y += (from.y > 274 ? -1 : 1) * 12 * Math.sin(2 * Math.PI * f);
        let dir = moving ? turn : faces(i),
          pose = moving ? 'run' : 'idle',
          phase = f * len * 0.093;
        if (shooter && t < 2 * release) {
          pose = 'kick';
          phase = t / (2 * release);
          dir = shotDir;
        } else if (keeper && t > 0.27) {
          pose = 'dive';
          phase = between(t, 0.27, save ? 0.91 : 0.81);
          dir = -1;
        } else if (scorer && i < 4 && t > 0.85) {
          pose = 'cheer';
          phase = between(t, 0.85, 1);
        } else if (stops && i >= 4 && Math.hypot(p.x - b.x, p.y - b.y) < 42 && t > 0.72) {
          pose = 'kick';
          phase = (t - 0.72) / 0.28;
          dir = -1;
        }
        return { i, n: p.n, id: p.id, x, y, pose, phase, dir };
      });
      let ball;
      if (!kick) {
        const p = players[owner];
        const sweep = Math.sin(Math.PI * t);
        const touches = Math.max(1, Math.round(paths[owner].len / 70));
        const rhythm = Math.sin(2 * Math.PI * t * touches);
        const back = paths[owner].turn < 0 ? between(t, 0, 0.22) - between(t, 0.75, 1) : 0;
        const carry = {
          x: p.x + (18 + 6 * rhythm) * (1 - 2 * back),
          y: p.y + (fx.kind === 'skill' ? 11 * Math.sin(2 * Math.PI * t) : sweep * 2),
          z: 2 * rhythm * rhythm,
        };
        const transfer = stops || owner !== after.owner ? between(t, 0.58, 0.95) : between(t, 0.87, 1);
        ball = {
          x: mix(carry.x, b.x, transfer),
          y: mix(carry.y, b.y, transfer),
          z: mix(carry.z, b.z, transfer),
        };
      } else {
        const u = clamp((t - release) / (contact - release));
        const f = u + 0.11 * u * (1 - u);
        const bend = Math.sin(Math.PI * f);
        // A backwards pass requires the passer to bring the ball across first.
        const sx = a.x + (shotDir < 0 ? -36 * between(t, 0, release) : 0);
        ball = {
          x: mix(sx, b.x, f) + bend * cross,
          y: mix(a.y, b.y, f) + bend * curl,
          z: mix(a.z, b.z, f) + 4 * arc * f * (1 - f),
        };
        if (scorer && t > contact) {
          const bounce = Math.sin((Math.PI * (t - contact)) / (1 - contact));
          ball.x += 9 * bounce;
          ball.z += 3 * bounce;
        }
      }
      paint(after, players, -1, ball, t);
    };
  }

  function cancel() {
    if (!active) return;
    const old = active;
    active = null;
    cancelAnimationFrame(old.raf);
    old.resolve();
  }

  function animate(before, after, speed = 1) {
    cancel();
    if (!before || !after.fx || !(speed > 0) || reduced?.matches || after.fx.ms === 0) {
      draw(after);
      return Promise.resolve();
    }
    const lead = after.fx.runIn;
    // Only replays start from the original shape. Live play is already at release.
    const buildup = lead && !before.atRelease ? lead.ms * lead.t : 0;
    const released = buildup ? { ...before, p: lead.release } : before;
    const render = action(released, after);
    const duration = (after.fx.ms || 800) / speed;
    return new Promise((resolve, reject) => {
      const job = { resolve };
      active = job;
      let start;
      function tick(now) {
        if (active !== job) return;
        if (start === undefined) start = now;
        const t = reduced?.matches ? 1 : clamp((now - start - buildup / speed) / duration);
        try {
          if (buildup && !reduced?.matches && (now - start) * speed < buildup) {
            buildUp(before, lead, ((now - start) * speed) / lead.ms);
            job.raf = requestAnimationFrame(tick);
            return;
          }
          if (t === 1) {
            active = null;
            draw(after);
            resolve();
            return;
          }
          render(t);
          job.raf = requestAnimationFrame(tick);
        } catch (error) {
          active = null;
          reject(error);
        }
      }
      job.raf = requestAnimationFrame(tick);
    });
  }

  return { draw, animate, cancel, buildUp, project, setPortrait, isPortrait: () => portrait };
}
