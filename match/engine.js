// All distances are in pitch coordinates. The camera compresses depth by roughly half.
globalThis.MatchEngine = (() => {
  'use strict';
  const scenes = [
    [
      'Blind-side run',
      'Arsenal',
      'Paris',
      'Deliver from wide to a central runner, then score.',
      3,
      [
        [397, 270],
        [280, 163],
        [262, 361],
        [512, 395],
        [486, 267],
        [380, 172],
        [166, 240],
        [580, 338],
        [670, 274],
      ],
      'track',
      'night',
    ],
    [
      'Breaking away',
      'Madrid',
      'Bayern',
      'Beat the recovering line with a forward pass and score.',
      2,
      [
        [365, 231],
        [291, 145],
        [167, 289],
        [358, 378],
        [461, 277],
        [318, 186],
        [85, 326],
        [268, 354],
        [655, 265],
      ],
      'recover',
      'sunset',
    ],
    [
      'False nine',
      'Barcelona',
      'Madrid',
      'Release a runner from No. 9 or exploit his marker stepping out. Score.',
      2,
      [
        [411, 263],
        [353, 151],
        [194, 232],
        [270, 387],
        [481, 254],
        [461, 159],
        [250, 303],
        [431, 363],
        [676, 280],
      ],
      'man',
      'day',
    ],
    [
      'Cutback',
      'City',
      'Arsenal',
      'Play square or back from the byline into the middle and score.',
      3,
      [
        [462, 252],
        [345, 157],
        [285, 307],
        [594, 397],
        [541, 277],
        [475, 181],
        [207, 266],
        [550, 355],
        [679, 294],
      ],
      'press',
      'sunset',
    ],
    [
      'Rotation',
      'Paris',
      'Marseille',
      'Combine wide with support, then play inside and score.',
      1,
      [
        [410, 268],
        [349, 141],
        [167, 172],
        [319, 376],
        [500, 252],
        [433, 154],
        [249, 249],
        [459, 366],
        [670, 261],
      ],
      'shift',
      'night',
    ],
    [
      'Overload',
      'Bayern',
      'Dortmund',
      'Combine on one wing, switch or come inside, then score.',
      3,
      [
        [406, 232],
        [298, 153],
        [174, 355],
        [358, 396],
        [527, 248],
        [487, 172],
        [414, 310],
        [502, 358],
        [676, 274],
      ],
      'block',
      'day',
    ],
  ].map(([title, team, rival, task, carrier, xy, shape, light]) => ({
    title,
    team,
    rival,
    task,
    carrier,
    xy,
    shape,
    light,
  }));
  const nums = [9, 7, 10, 11, 4, 2, 6, 3, 1],
    roles = ['Striker', 'Left wing', 'Playmaker', 'Right wing'];
  const styles = {
    feet: 'To feet',
    driven: 'Driven pass',
    through: 'Through ball',
    lob: 'Lofted pass',
    cross: 'Cross',
    cutback: 'Cutback',
    near: 'Near post',
    far: 'Far post',
    drop: 'Drop short',
    in: 'Cut inside',
    burst: 'In behind',
    wide: 'Go wide',
    late: 'Late run',
    step: 'Step over',
    drive: 'Drive',
    inside: 'Cut inside',
    outside: 'Go wide',
    shot: 'Power',
    finesse: 'Finesse',
    chip: 'Chip',
  };
  const tactics = {
    hold: 'Hold shape',
    track: 'Track runner',
    press: 'Press ball',
    rush: 'Rush keeper',
  };
  const clamp = (n, l, h) => Math.min(h, Math.max(l, n)),
    sq = (n) => n * n,
    dist = (a, b) => Math.sqrt(sq(a.x - b.x) + sq(1.65 * (a.y - b.y))),
    central = (p) => Math.abs(p.y - 274) < 78,
    flank = (p) => (p.y < 274 ? -1 : 1);
  const attackers = [0, 1, 2, 3],
    backs = [4, 5, 6, 7],
    sign = (p, s) => (Math.abs(p.y - 274) < 24 ? s.side : flank(p));
  const fresh = (scene, deck = [0, 3, 6, 9], seed = 3, away = false, mirror = false, difficulty = 1) => {
    const config = scenes[scene];
    const p = config.xy.map(([x, y], i) => ({
      x,
      y: mirror ? 548 - y : y,
      n: nums[i],
      id: i < 4 ? deck[i] : null,
    }));
    if (mirror) {
      [p[1], p[3]] = [p[3], p[1]];
      for (const i of [1, 3]) Object.assign(p[i], { n: nums[i], id: deck[i] });
    }
    const c = config.carrier,
      owner = mirror && (c === 1 || c === 3) ? 4 - c : c;
    return {
      scene,
      mirror,
      deck: deck.slice(),
      p,
      seed: seed >>> 0,
      away,
      side: flank(p[owner]),
      difficulty,
      owner,
      clock: 30,
      turn: 0,
      fx: null,
      light: config.light,
      mission: false,
      combination: 0,
      drawn: false,
      last: null,
      grades: [],
      done: false,
    };
  };
  function rng(seed) {
    let a = Math.imul(seed ^ 0x9e3779b9, 2654435761) >>> 0;
    return () => (a = (Math.imul(a, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  const stat = (s, i) => FTPlayers[s.p[i].id];
  function move(from, to, max) {
    const w = Math.min(1, max / Math.max(1, dist(from, to)));
    return {
      ...from,
      x: clamp(from.x + (to.x - from.x) * w, 49, 665),
      y: clamp(from.y + (to.y - from.y) * w, 127, 418),
    };
  }
  function separate(p, owner) {
    // Reserve the receiver's space, maintain contacts but keep bodies readable.
    for (let round = 0; round < 5; round++)
      for (let i = 0; i < 8; i++)
        for (let j = i + 1; j < 9; j++) {
          const a = p[i],
            b = p[j],
            limit = i < 4 && j < 4 ? 83 : 47;
          const d = dist(a, b);
          if (d >= limit) continue;
          const dx = (a.x - b.x) / (d || 1) || 0.62,
            dy = (a.y - b.y) / (d || 1) || 0.42;
          for (const [c, k, t] of [
            [a, i, 1],
            [b, j, -1],
          ]) {
            if (k === owner || k === 8) continue;
            const ratio = i === owner || j === owner || j === 8 ? 1 : 0.52;
            c.x = clamp(c.x + t * dx * (limit - d) * ratio, 48, 665);
            c.y = clamp(c.y + t * dy * (limit - d) * ratio, 127, 418);
          }
        }
  }
  const line = (s) =>
    s.p
      .slice(4)
      .map((p) => p.x)
      .sort((a, b) => b - a)[1];
  const offside = (s, i) => s.p[i].x > Math.max(s.p[s.owner].x + 18, line(s)) + 2;
  const nearest = (p, a) => Math.min(...backs.map((i) => dist(p[i], a)));
  function lane(p, a, b, high = false) {
    let near = 900,
      index = -1,
      fraction = 0;
    const dx = b.x - a.x,
      dy = (b.y - a.y) * 1.65;
    for (const j of backs) {
      const d = p[j],
        t = ((d.x - a.x) * dx + (d.y - a.y) * 1.65 * dy) / (dx * dx + dy * dy || 1);
      if (t < 0.04 || t > 1.05 || (high && t > 0.13 && t < 0.81)) continue;
      const l = dist(d, { x: a.x + dx * t, y: a.y + (b.y - a.y) * t });
      if (l < near) {
        near = l;
        index = j;
        fraction = clamp(t, 0, 1);
      }
    }
    return { near, index, fraction };
  }
  function runTarget(s, i, style) {
    const p = s.p[i],
      b = s.p[s.owner],
      side = sign(b, s),
      edge = sign(p, s),
      top = Math.max(b.x + 9, line(s) - 3);
    const spot = {
      near: [Math.min(610, top), 274 + side * 47],
      far: [Math.min(top, 626), 274 - side * 69],
      drop: [Math.max(95, Math.min(p.x - 98, b.x + 54)), 274 + edge * 22],
      in: [Math.min(top, p.x + 119), 274 + edge * 32],
      burst: [Math.min(645, top), p.y + (274 - p.y) * 0.22],
      wide: [Math.min(top, p.x + 85), 274 + edge * 127],
      late: [Math.min(495, Math.max(b.x - 87, p.x + 138)), 274 + side * 17],
    }[style];
    return { x: spot[0], y: spot[1] };
  }
  function passTarget(s, i, style) {
    const p = s.p[i],
      b = s.p[s.owner],
      lead = s.last?.runner === i ? s.last : null;
    if (style === 'through') {
      const dx = lead ? lead.dx : 95,
        dy = lead ? lead.dy : (274 - p.y) * 0.45;
      const l = Math.max(1, Math.hypot(dx, dy * 1.65)),
        r = clamp(dist(b, p) * 0.42, 62, 128);
      return move(
        p,
        { x: clamp(p.x + (r * dx) / l, 55, 640), y: clamp(p.y + (r * dy) / l, 130, 413) },
        r,
      );
    }
    if (style === 'cross')
      return move(
        p,
        { x: Math.max(p.x, 582), y: 274 + sign(p, s) * 31 },
        Math.min(90, dist(p, b) * 0.29),
      );
    if (style === 'lob') return move(p, { x: p.x + 54, y: p.y + (274 - p.y) * 0.14 }, 48);
    if (style === 'cutback')
      return move(p, { x: Math.min(b.x - 29, p.x + 30), y: 274 + sign(p, s) * 30 }, 62);
    return { ...p };
  }
  function runs(i) {
    return [
      ['near', 'drop', 'far', 'burst'],
      ['in', 'burst', 'wide', 'far'],
      ['late', 'drop', 'wide', 'burst'],
      ['in', 'burst', 'wide', 'near'],
    ][i];
  }
  function passes(s, i) {
    const b = s.p[s.owner],
      p = s.p[i],
      arr = ['feet', 'through', 'driven', 'lob'];
    if (Math.abs(b.y - 274) > 62 && b.x > 315 && Math.abs(p.y - b.y) > 37) {
      arr.unshift('cross');
      if (b.x >= 445 && p.x < b.x + 15) arr.unshift('cutback');
    }
    return arr;
  }
  const cost = (a) =>
    a.type === 'run'
      ? 3
      : a.type === 'shot'
        ? 1
        : a.type === 'carry'
          ? a.style === 'step'
            ? 2
            : 3
          : ['cross', 'lob', 'through'].includes(a.style)
            ? 3
            : 2;
  function autoDef(s) {
    const b = s.p[s.owner],
      r = rng(s.seed ^ 0x9012ab)();
    if (s.live === true && !s.away && s.difficulty > 0) {
      // Choose a call from the current picture, before any attacking move is known.
      const gap = nearest(s.p, b),
        cover = lane(s.p, b, { x: 710, y: 274 }).near < 43;
      if (b.x > 553 && Math.abs(b.y - 274) < 49 && !cover && gap > 67 && s.p[8].x > b.x + 36)
        return 'rush';
      if (gap < 82 || (gap < 136 && b.x < 400)) return 'press';
      if (s.last?.type === 'run' || isWing(b)) return 'track';
      return cover ? 'hold' : 'press';
    }
    if (b.x > 517 && central(b) && nearest(s.p, b) > 73 && r > 0.39) return 'rush';
    const shape = scenes[s.scene].shape;
    if (resistance(s) === 0 && r < 0.48) return 'hold';
    if (b.x < 380 && (shape === 'press' || shape === 'recover' || r < 0.4)) return 'press';
    if (shape === 'man' || shape === 'track' || r < 0.42) return 'track';
    return shape === 'block' || r < 0.69 ? 'hold' : 'press';
  }
  function attackMovement(s, a) {
    const p = s.p.map((q) => ({ ...q })),
      b = p[s.owner],
      i = a.i,
      side = sign(b, s),
      style = a.style;
    let actor = s.owner;
    if (a.type === 'run') {
      actor = i;
      const k = stat(s, i);
      p[i] = move(p[i], runTarget(s, i, style), 92 + k.pace * 0.97 + (k.trait === 'speed' ? 34 : 0));
      b.x = Math.min(646, b.x + (nearest(s.p, b) > 92 ? 43 : 16));
      b.y += (274 - b.y) * 0.035;
    } else if (a.type === 'pass') {
      actor = i;
      p[i] = passTarget(s, i, style);
    } else if (a.type === 'carry') {
      const k = stat(s, s.owner),
        wide = style === 'outside',
        step = style === 'step',
        direct = style === 'drive';
      const dy = direct
        ? 0
        : wide
          ? side * 80
          : step
            ? b.y < p[closest(s.p, b)].y
              ? -40
              : 40
            : -side * 75;
      const to = {
        x: Math.min(646, b.x + (step ? 64 : direct ? 107 : 70)),
        y: clamp(b.y + dy, 129, 417),
      };
      p[s.owner] = move(b, to, 42 + k.pace * 0.57 + (k.trait === 'speed' ? 12 : 0));
    }
    const ball = p[actor],
      dt = a.type === 'shot' ? 0 : a.type === 'run' ? 1 : a.type === 'pass' ? 0.52 : 0.75;
    for (const j of attackers) {
      if (j === actor || j === s.owner || !dt) continue;
      const m = stat(s, j),
        edge = j === 1 ? -1 : 1;
      let dest =
        j === 0
          ? { x: Math.min(604, Math.max(413, ball.x + 87)), y: 274 - 24 * side }
          : j === 2
            ? { x: clamp(ball.x - 96, 169, 465), y: 274 + side * 25 }
            : { x: clamp(ball.x + 48, 300, 579), y: 274 + edge * 111 };
      if (a.type === 'run' && j === 2 && i === 0) {
        dest.x = 424;
        dest.y = 274 + 16 * side;
      }
      if (a.type === 'run' && i === 0 && style === 'drop' && j !== 2) {
        dest.x = 563;
        dest.y = 274 + edge * 69;
      }
      if (s.scene >= 4 && j === 2 && !s.combination && a.type !== 'run') dest.y = 274 + side * 100;
      if (a.type !== 'pass' && s.last?.runner === j) dest = { x: p[j].x + 14, y: p[j].y };
      dest.x = Math.min(dest.x, Math.max(line(s) - 7, ball.x));
      p[j] = move(p[j], dest, (75 + m.pace * 0.79) * dt);
    }
    return p;
  }
  function closest(p, b) {
    return backs.reduce((u, v) => (dist(p[u], b) < dist(p[v], b) ? u : v));
  }
  // Difficulty changes the strength of the opposition, regardless of who has the ball.
  const resistance = (s) => (s.away ? 2 - s.difficulty : s.difficulty);
  function defence(s, a, p, call) {
    const shape = scenes[s.scene].shape,
      old = s.p,
      b = old[s.owner],
      who = a.type === 'pass' ? a.i : s.owner,
      ball = p[who],
      presser = closest(old, b);
    const speed =
      (0.84 + 0.16 * resistance(s)) * (a.type === 'shot' ? 0.17 : a.type === 'pass' ? 0.55 : 1);
    const coached = s.live === true && !s.away && s.difficulty > 0;
    const mark = new Set(coached ? [s.owner] : []);
    for (const j of [4, 7, 5, 6]) {
      const d = p[j],
        base = scenes[s.scene].xy[j],
        baseY = s.mirror ? 548 - base[1] : base[1];
      let target = {
          x: clamp(490 + (ball.x - 380) * 0.39 + (shape === 'block' ? 41 : 0), 342, 631),
          y: clamp(baseY * 0.75 + ball.y * 0.25, 139, 405),
        },
        step = 79;
      if (j === 6) target.x = clamp(ball.x + 25, 245, 464);
      if (coached) {
        // One player closes the carrier. Each other defender takes a different
        // threat, stepping across the supply line or covering the goal side.
        // Assignments are made from the positions before the ball is released.
        if (j === presser) {
          const ahead = call === 'press' ? 39 : 62;
          const f = Math.min(0.42, ahead / Math.max(80, 710 - b.x));
          target = { x: b.x + ahead, y: b.y + (274 - b.y) * f };
          step = call === 'press' ? 125 : 93;
        } else {
          const threats = attackers.filter((i) => !mark.has(i));
          const danger = (i) => dist(old[i], d) - 0.18 * old[i].x + 0.37 * Math.abs(old[i].y - 274);
          const id = threats.sort((u, v) => danger(u) - danger(v))[0];
          mark.add(id);
          const r = old[id],
            high = r.x > 365 && central(r);
          const cut = !high && b.x > r.x && call === 'track';
          target = cut
            ? { x: r.x + (b.x - r.x) * 0.22, y: r.y + (b.y - r.y) * 0.22 }
            : {
                x: Math.max(r.x + 55, b.x + 26),
                y: r.y + (274 - r.y) * (call === 'hold' ? 0.36 : 0.16),
              };
          step = high ? 105 : 84;
        }
      } else if (call === 'press' && j === presser) {
        target = { x: ball.x + 19, y: ball.y };
        step = 132;
      } else if (call === 'rush' && j === presser) {
        target = { x: ball.x + 37, y: ball.y };
        step = 76;
      } else if (
        call === 'track' ||
        (shape === 'man' && j === 4) ||
        (call === 'press' && j !== presser && shape === 'press')
      ) {
        const sorted = attackers
          .filter((k) => !mark.has(k))
          .sort((u, v) => dist(old[u], d) - dist(old[v], d));
        const k = j === 4 && shape === 'man' ? 0 : sorted[0];
        mark.add(k);
        target = { x: p[k].x + 43, y: p[k].y + (274 - p[k].y) * 0.15 };
        step = call === 'track' ? 100 : 78;
      } else if (j === presser && dist(d, b) < 120) {
        target = { x: ball.x + 56, y: ball.y + (274 - ball.y) * 0.18 };
      } else if (shape === 'recover') {
        target.x = 565;
        step = 100;
      }
      if (!coached && a.type === 'shot' && call === 'hold') {
        target = { x: d.x, y: d.y + (274 - d.y) * 0.48 };
        step = 48;
      }
      if (!coached && a.type === 'shot' && call === 'press' && j === presser) {
        target = { x: ball.x + 46, y: ball.y };
        step = 202;
      }
      if (a.type === 'carry' && a.style === 'step' && j === presser)
        target = { x: b.x - 5, y: b.y - (ball.y - b.y) * 0.7 };
      p[j] = move(d, target, speed * step);
    }
    const keeper = p[8],
      rush = call === 'rush';
    const targetX = rush
      ? clamp(ball.x + 50, 527, 661)
      : clamp(675 - Math.max(0, ball.x - 485) * 0.16, 621, 678);
    // Anticipate the angle of the ball, never the chosen corner.
    const dy = coached
      ? clamp(((ball.y - 274) * (710 - targetX)) / Math.max(95, 710 - ball.x), -17, 17)
      : clamp((ball.y - 274) * 0.24, -24, 24);
    p[8] = {
      ...keeper,
      x: keeper.x + clamp(targetX - keeper.x, -(rush ? 116 : 44), 36) * (a.type === 'shot' ? 0.5 : 1),
      y: keeper.y + clamp(274 + dy - keeper.y, -26, 26),
    };
  }
  const isWing = (p) => Math.abs(p.y - 274) > 67;
  function principle(s, next, a) {
    const o = s.p[s.owner],
      r = next.p[a.i],
      c = s.scene;
    if (a.type === 'run' && a.i === 0 && s.p[4].x - next.p[4].x > 40) next.drawn = true;
    if (a.type !== 'pass' || next.fx.outcome) return;
    const delivery = isWing(o) && central(r) && r.x >= 390,
      link = isWing(o) && isWing(r) && flank(o) === flank(r);
    const split =
      r.x > o.x + 46 &&
      r.x >= 395 &&
      s.p.slice(4, 8).some((d) => d.x > o.x && d.x < r.x && Math.abs(d.y - r.y) < 110);
    const clear = [
      delivery,
      split,
      (s.owner === 0 && r.x > o.x + 35) || (s.drawn && a.i !== 0 && r.x > next.p[4].x),
      delivery && o.x >= 515 && r.x <= o.x + 8,
      s.combination && delivery && flank(o) === s.combination,
      s.combination && flank(o) === s.combination && (central(r) || flank(r) !== flank(o)),
    ][c];
    if (link) next.combination = flank(o);
    if (clear) next.mission = true;
  }
  function shots(s, style, aim) {
    const b = s.p[s.owner],
      g = s.p[8],
      target = {
        x: 712,
        y: aim === 'centre' ? 274 : aim === 'far' ? (b.y >= 274 ? 244 : 304) : b.y >= 274 ? 304 : 244,
      };
    const skill = stat(s, s.owner),
      distance = dist(b, { x: 710, y: 274 });
    const high = style === 'chip',
      bend = style === 'finesse',
      screen = lane(s.p, b, target, high),
      pressure = nearest(s.p, b);
    const signature =
      (high && skill.trait === 'chip') ||
      (bend && skill.trait === 'curve') ||
      (skill.trait === 'finish' && s.last?.type === 'pass');
    const advanced = g.x < 626,
      angle = Math.abs(b.y - 274) / Math.max(56, 715 - b.x),
      exposed = Math.abs(g.y - target.y);
    const block = clamp((29 - screen.near) / 28, 0, 0.94) * (bend ? 0.62 : high ? 0.38 : 0.94);
    const on = clamp(
      0.96 +
        (skill.shot - 82) * 0.005 -
        (distance - 160) * 0.0012 -
        Math.max(0, angle - 0.46) * 0.42 -
        (pressure < 57 ? 0.1 : 0) +
        (bend ? 0.065 : 0) +
        (signature ? 0.08 : 0),
      0.12,
      0.98,
    );
    const score = clamp(
      (high
        ? advanced
          ? 0.9
          : 0.17
        : 0.38 +
          exposed * 0.009 -
          (advanced ? 0.15 : 0) +
          (bend && distance > 197 ? 0.08 : !bend && distance < 186 ? 0.1 : 0)) -
        (resistance(s) - 1) * 0.09 +
        (signature ? 0.085 : 0) -
        (distance - 180) * 0.00075,
      0.06,
      0.97,
    );
    if (s.live === true) {
      // Same finishing geometry for both sides. Distance buys the keeper time,
      // a narrow angle hides the far corner, and defenders can screen a curling shot.
      const range = clamp((distance - 205) / 215, 0, 1);
      const acute = clamp((angle - 0.21) / 0.75, 0, 1);
      const close = clamp((80 - pressure) / 45, 0, 1);
      const obstruction = clamp((39 - screen.near) / 32, 0, 1);
      const covered = block + (1 - block) * obstruction * (high ? 0.1 : bend ? 0.43 : 0.34);
      const accurate = on * (1 - 0.38 * range - 0.18 * acute - 0.11 * close);
      const clear = clamp((290 - distance) / 95, 0, 1) * (1 - close) * (1 - obstruction) * (1 - acute);
      const finish =
        Math.min(0.97, score + 0.085 * clear) *
        (1 - 0.72 * range) *
        (1 - 0.75 * acute) *
        (1 - 0.21 * close);
      return {
        screen,
        block: covered,
        on: accurate,
        score: finish,
        target,
        quality: (1 - covered) * accurate * finish,
        signature,
      };
    }
    return { screen, block, on, score, target, quality: (1 - block) * on * score, signature };
  }
  function passCheck(s, i, style) {
    const b = s.p[s.owner],
      r = passTarget(s, i, style),
      length = dist(b, r),
      skill = stat(s, s.owner);
    const high = ['lob', 'cross'].includes(style),
      signature =
        (style === 'through' && skill.trait === 'thread') ||
        (style === 'cross' && skill.trait === 'cross') ||
        (style === 'lob' && skill.trait === 'vision');
    const l = lane(s.p, b, r, high),
      margin = nearest(s.p, r),
      safe = style === 'driven' ? 18 : high ? 15 : 25;
    const risk = clamp((safe + 7 - l.near) / (safe + 3), 0, 0.94) * (high ? 0.72 : 0.98);
    const base =
      0.99 -
      Math.max(0, length - (style === 'feet' ? 132 : style === 'cutback' ? 195 : 245)) * 0.00077 +
      (skill.pass - 80) * 0.0035 +
      (signature ? 0.13 : 0) -
      (margin < 50 ? 0.11 : 0) -
      (style === 'driven' ? 0.045 : 0) -
      (resistance(s) - 1) * 0.04 -
      (nearest(s.p, b) < 54 ? 0.065 : 0);
    const quality = offside(s, i) ? 0 : clamp(base - risk, 0.04, 0.99);
    return { quality, l, signature, r, margin };
  }
  function value(p, players) {
    return clamp(
      0.13 +
        (p.x - 85) / 710 -
        Math.abs(p.y - 274) * 0.00135 +
        Math.min(115, nearest(players, p)) * 0.0018,
      0,
      1,
    );
  }
  function evaluate(s, a) {
    const b = s.p[s.owner],
      k = stat(s, s.owner);
    if (a.type === 'shot') {
      let q = shots(s, a.style, a.aim);
      return { risk: q.on * (1 - q.block), value: q.quality * 1.32 + 0.19 };
    }
    if (a.type === 'pass') {
      const q = passCheck(s, a.i, a.style);
      let progress = value(q.r, s.p);
      if (isWing(b) && (central(q.r) || flank(q.r) !== flank(b))) progress += 0.12;
      if (nearest(s.p, b) < 68 && q.margin > 80) progress += 0.13;
      return { risk: q.quality, value: progress * q.quality };
    }
    if (a.type === 'run') {
      const t = runTarget(s, a.i, a.style),
        room = nearest(s.p, t);
      const pull = (a.style === 'drop' && s.scene === 2) || (a.style === 'near' && isWing(b));
      const risk = clamp((nearest(s.p, b) - 17) / 85, 0.42, 0.98);
      return { risk, value: risk * (0.39 + Math.min(160, room) * 0.0024 + (pull ? 0.17 : 0.03)) };
    }
    const pressure = nearest(s.p, b),
      risk = clamp(
        (pressure + 34) / 149 + (a.style === 'step' ? 0.13 : 0) + (k.tech - 80) * 0.004,
        0.34,
        0.98,
      );
    return { risk, value: risk * (value(b, s.p) + 0.105) };
  }
  function choices(s) {
    const all = [];
    for (const i of attackers)
      if (i !== s.owner) {
        for (const style of passes(s, i)) all.push({ type: 'pass', style, i });
        for (const style of runs(i)) all.push({ type: 'run', style, i });
      }
    for (const style of ['drive', 'step', 'inside', 'outside']) all.push({ type: 'carry', style });
    for (const style of ['shot', 'finesse', 'chip'])
      for (const aim of ['near', 'far', 'centre']) all.push({ type: 'shot', style, aim });
    return all;
  }
  function best(s) {
    return choices(s)
      .map((a) => ({ a, ...evaluate(s, a) }))
      .sort((a, b) => b.value - a.value);
  }
  function buildAttack(s, list, r) {
    // Compare shooting now with reaching a better shooting position. This uses
    // the visible defence only, without resolving a turn or sampling its result.
    const b = s.p[s.owner],
      space = nearest(s.p, b);
    for (const item of list) {
      const { a, risk, value } = item;
      const variation = r() * [0.31, 0.13, 0.06][s.difficulty];
      if (a.type === 'shot') {
        item.weight =
          (value - 0.19) / 1.32 + variation * 0.72 + (s.clock <= 4 ? 2 : 0.13 + 0.04 * s.turn);
        continue;
      }
      if (a.type === 'run') {
        const runner = attackMovement(s, a)[a.i];
        const draws = a.i === 0 && isWing(b) && central(runner) && runner.x > 500;
        const clean = Math.min(1, nearest(s.p, runner) / 90);
        item.weight =
          0.47 * value +
          variation +
          (!s.turn && space > 74 ? 0.08 + (draws ? 0.2 : 0.1) * clean : -0.15);
        continue;
      }
      const pass = a.type === 'pass',
        owner = pass ? a.i : s.owner;
      const p = attackMovement(s, a),
        spot = p[owner],
        shape = { ...s, p, owner, last: a };
      const quality = Math.max(
        ...['near', 'far'].flatMap((aim) =>
          ['shot', 'finesse', 'chip'].map((style) => shots(shape, style, aim).quality),
        ),
      );
      const room = nearest(s.p, spot);
      const travel = (dist(b, { x: 710, y: 274 }) - dist(spot, { x: 710, y: 274 })) / 485;
      const wall = pass ? 0 : lane(s.p, b, spot).near < 28 ? 0.18 : 0;
      const safety = pass
        ? risk * clamp(room / 76, 0.38, 1)
        : Math.min(risk, clamp(room / 90, 0.38, 0.96));
      item.weight = variation + 0.17 * value + safety * (0.22 + 0.64 * quality + 0.22 * travel) - wall;
      if (!pass && a.style === 'step' && space < 65) item.weight += 0.055;
      if (s.last?.type === a.type && travel < 0.08) item.weight -= 0.075;
    }
    return list.sort((a, b) => b.weight - a.weight)[0].a;
  }
  function cpu(s) {
    const r = rng(s.seed ^ 0x7f123d),
      b = s.p[s.owner],
      list = best(s);
    if (s.live === true && s.away && s.difficulty > 0) return buildAttack(s, list, r);
    for (const item of list) {
      const a = item.a;
      item.weight = item.value + r() * (s.difficulty === 0 ? 0.37 : s.difficulty === 1 ? 0.19 : 0.07);
      if (a.type === 'shot')
        item.weight +=
          (s.clock <= 4 ? 2 : s.turn >= 3 ? 0.29 : 0) + (b.x > 465 && central(b) ? 0.16 : -0.1);
      if (a.type === 'pass') item.weight += (passTarget(s, a.i, a.style).x - b.x) * 0.00047;
      if (a.type === 'run') item.weight += s.turn === 0 ? 0.12 : -0.12;
      if (s.last?.type === a.type && a.type !== 'shot') item.weight -= 0.075;
    }
    return list.sort((a, b) => b.weight - a.weight)[0].a;
  }
  function play(s, a, call = autoDef(s)) {
    if (s.done) throw Error('Possession complete');
    if (!Object.hasOwn(tactics, call)) throw Error('Unavailable defensive call');
    if (
      !choices(s).some((t) => t.type === a.type && t.style === a.style && t.i === a.i && t.aim === a.aim)
    )
      throw Error('Unavailable action');
    const random = rng(s.seed),
      next = {
        ...s,
        turn: s.turn + 1,
        seed: Math.floor(random() * 4294967296),
        clock: Math.max(0, s.clock - cost(a)),
      },
      b = s.p[s.owner];
    const k = stat(s, s.owner),
      p = (next.p = attackMovement(s, a)),
      style = a.style;
    const fx = (next.fx = {
      kind: a.type,
      target: a.i ?? s.owner,
      outcome: '',
      ms: 920,
      call,
      action: { ...a },
      ball: null,
      detail: '',
      text: '',
      signature: '',
    });
    next.last = { type: a.type };
    const finish = (reason, desc, tip, point) => {
      fx.outcome = reason;
      fx.text = desc;
      fx.detail = tip;
      fx.ball = point;
      next.done = true;
    };
    const prevP = s.p,
      under = nearest(prevP, b),
      nextOwner = a.type === 'pass' ? a.i : s.owner;
    defence(s, a, p, call);
    separate(p, nextOwner);
    if (a.type === 'pass') {
      const q = passCheck(s, a.i, style),
        high = style === 'lob' || style === 'cross',
        recipient = p[a.i];
      fx.kind = high ? style : 'pass';
      fx.ms = clamp(
        365 + dist(b, recipient) * (high ? 1.52 : style === 'driven' ? 0.8 : 1.08),
        450,
        1170,
      );
      const read = lane(p, b, recipient, high);
      const onPath = read.near < 18 && read.index !== -1;
      const mark = onPath ? read.index : q.l.near < 28 ? q.l.index : closest(p, recipient);
      const danger = onPath && q.l.near >= 21 ? (high ? 0.16 : 0.34) : 0;
      if (offside(s, a.i))
        finish(
          'offside',
          'Offside',
          'No. ' + recipient.n + ' was beyond the line at release. Check for a deeper runner.',
          { x: recipient.x + 17, y: recipient.y, z: 0 },
        );
      else if (random() > q.quality - danger) {
        const d = p[mark],
          close = q.l.near < 27 || onPath;
        if (!close && dist(d, recipient) > 93)
          finish(
            'wide',
            'Pass out of reach',
            'The delivery ran beyond No. ' + recipient.n + '. Try a shorter option.',
            {
              x: clamp(recipient.x + 71, 60, 696),
              y: clamp(recipient.y + flank(recipient) * 29, 110, 421),
              z: 0,
            },
          );
        else
          finish(
            'interception',
            high ? 'Cleared' : 'Intercepted',
            close
              ? 'No. ' + d.n + ' stepped into the passing lane. Move the marker first.'
              : 'The receiver lost the duel with No. ' + d.n + '. Look for more separation.',
            { x: d.x - 13, y: d.y, z: high ? 41 : 0 },
          );
      } else {
        next.owner = a.i;
        fx.text = styles[style] + ' to No. ' + recipient.n;
        if (q.signature) fx.signature = k.signature;
      }
    } else if (a.type === 'shot') {
      const g = p[8],
        q = shots({ ...s, p }, style, a.aim),
        high = style === 'chip',
        t = q.target,
        keeperOut = g.x < 627;
      fx.kind = style;
      fx.ms = high ? 1020 : style === 'shot' ? 565 : 805;
      const to = { x: 736, y: t.y, z: high ? 17 : style === 'finesse' ? 26 : 5 };
      if (random() < q.block && q.screen.index >= 0) {
        const d = p[q.screen.index];
        fx.ms = 420;
        finish(
          'block',
          'Shot blocked',
          'No. ' + d.n + ' covered the shot. A lateral touch can open the angle.',
          { x: d.x - 10, y: d.y, z: 16 },
        );
      } else if (random() > q.on) {
        finish(
          'wide',
          'Just wide',
          under < 59
            ? 'The shot came under pressure. Draw a defender out before finishing.'
            : 'The angle or distance made the finish difficult. Look for a closer option.',
          { x: 753, y: t.y < 274 ? 211 : 340, z: 12 },
        );
      } else if (random() < q.score) {
        g.y = clamp(g.y + (274 - t.y) * 0.43, 241, 306);
        finish(
          'goal',
          'Goal',
          high ? 'The chip cleared the keeper.' : styles[style] + ' finish by No. ' + b.n + '.',
          to,
        );
      } else {
        g.y = clamp(t.y, 241, 306);
        finish(
          'save',
          'Saved',
          high && !keeperOut
            ? 'The keeper held the line. Save the chip for a rush.'
            : a.aim === 'centre'
              ? 'The keeper covered the middle. Aim for a corner.'
              : 'The keeper reached the shot. Check the other corner or square it.',
          { x: g.x - 35, y: g.y, z: 12 },
        );
      }
      if (q.signature) fx.signature = k.signature;
    } else {
      const carrier = p[s.owner],
        run = a.type === 'run',
        step = style === 'step',
        st = run ? stat(s, a.i) : k;
      fx.kind = run ? 'run' : step ? 'skill' : 'carry';
      fx.ms = run ? 1230 : step ? 895 : 940;
      const special =
        (run && st.trait === 'speed') || (!run && (step ? st.trait === 'trick' : st.trait === 'touch'));
      const j = closest(p, carrier),
        now = dist(p[j], carrier),
        previous = nearest(prevP, b);
      const crossed = lane(prevP, b, carrier).near < 23,
        commit = call === 'press';
      const risk = clamp(
        (78 - Math.min(previous, now)) * 0.009 +
          (commit ? 0.15 : 0) +
          (crossed ? 0.28 : 0) +
          (run ? 0.12 : 0) -
          (step ? 0.18 : 0) -
          (k.tech - 80) * 0.004 -
          (special && !run ? 0.13 : 0) +
          (resistance(s) - 1) * 0.04,
        0,
        0.85,
      );
      const badTouch = now < 71 || crossed || previous < 62;
      if (badTouch && random() < risk) {
        fx.kind = 'tackle';
        finish(
          'tackle',
          'Tackled',
          run
            ? 'Pressure reached the ball while the runner moved. Release it earlier.'
            : 'The defender closed the space. A one-two can beat the press.',
          { x: p[j].x - 11, y: p[j].y, z: 0 },
        );
      } else if (run) {
        next.last = { type: 'run', runner: a.i, dx: p[a.i].x - s.p[a.i].x, dy: p[a.i].y - s.p[a.i].y };
        fx.text = 'No. ' + p[a.i].n + ' · ' + styles[style];
        if (special) fx.signature = st.signature;
      } else {
        fx.text = styles[style];
        if (special) fx.signature = k.signature;
      }
    }
    principle(s, next, a);
    if (!next.done && next.clock === 0)
      finish('time', 'Time up', 'The attack ran out of time. Leave a second for the finish.', {
        x: p[next.owner].x + 18,
        y: p[next.owner].y,
        z: 0,
      });
    const ev = evaluate(s, a),
      top = best(s)[0],
      ratio = clamp(ev.value / Math.max(0.01, top.value), 0, 1);
    const creation = clamp((value(p[next.owner], p) - value(b, prevP)) * 2 + 0.43, 0, 1);
    next.grades = s.grades.concat({
      reading: ratio,
      selection: clamp(ev.value, 0, 1),
      risk: ev.risk,
      creation: a.type === 'shot' ? clamp(ev.value, 0, 1) : creation,
    });
    return next;
  }
  function report(s) {
    const avg = (k) =>
      s.grades.reduce((t, z) => t + clamp(z[k], 0, 1), 0) / Math.max(1, s.grades.length);
    const score = s.fx?.outcome === 'goal',
      mission = !!(s.mission && score);
    const iq = [35 * avg('reading'), 35 * avg('selection'), 20 * avg('risk'), 10 * avg('creation')].map(
      Math.round,
    );
    const mastery = [
      mission ? 40 : 0,
      15 * avg('reading'),
      15 * avg('selection'),
      15 * avg('creation'),
      5 * avg('risk'),
      score ? 10 : 0,
    ].map(Math.round);
    return {
      score,
      mission,
      iq,
      mastery,
      total: iq.reduce((a, b) => a + b, 0),
      points: mastery.reduce((a, b) => a + b, 0),
    };
  }
  return {
    fresh,
    scenes,
    roles,
    styles,
    tactics,
    attackers,
    runs,
    passes,
    stat,
    nearest,
    offside,
    cost,
    autoDef,
    play,
    report,
    cpu,
    best,
    choices,
    runTarget,
    passTarget,
    attackMovement,
    shotTarget: (s, a) => shots(s, a.style, a.aim).target,
    rng,
  };
})();
