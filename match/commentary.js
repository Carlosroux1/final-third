// Read only the public pitch and the resolved move. No predictions of CPU choices.
(() => {
  'use strict';
  const E = MatchEngine;
  const backs = [4, 5, 6, 7];
  const distance = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.65);
  const middle = (p) => Math.abs(p.y - 274) < 70;
  const number = (p) => 'No. ' + p.n;
  const closest = (s, p) => backs.reduce((a, b) => (distance(s.p[a], p) < distance(s.p[b], p) ? a : b));
  const room = (s, p) => Math.min(E.nearest(s.p, p), distance(p, s.p[8]));

  function defence(s, call) {
    return {
      press: 'Close down ' + number(s.p[s.owner]),
      track: 'Follow the runners',
      hold: 'Protect the middle',
      rush: 'Send the keeper out',
    }[call];
  }

  function tell(s) {
    const b = s.p[s.owner],
      name = number(b);
    if (middle(b) && b.x >= 505 && room(s, b) > 78) return name + ' has space in front of goal';
    if (s.p[8].x < 615 && b.x > 400) return 'The keeper is off his line';
    const free = E.attackers
      .filter((i) => i !== s.owner && !E.offside(s, i))
      .map((i) => s.p[i])
      .filter((p) => p.x >= 330 && room(s, p) > 100)
      .sort((a, b) => b.x - a.x + 95 * (Number(middle(b)) - Number(middle(a))))[0];
    if (free) return number(free) + (middle(free) ? ' is free in the middle' : ' is free out wide');
    if (E.nearest(s.p, b) < 65) return number(s.p[closest(s, b)]) + ' is tight to ' + name;
    if (!middle(b)) return name + ' has the ball out wide';
    if (room(s, b) > 100) return name + ' has room in the middle';
    return name + ' has the ball centrally';
  }

  const runs = {
    near: 'made a near-post run',
    far: 'made a far-post run',
    drop: 'dropped short',
    in: 'ran inside',
    burst: 'made a run in behind',
    wide: 'made a wide run',
    late: 'made a late run',
  };
  const intentions = {
    near: 'run to the near post',
    far: 'run to the far post',
    drop: 'drop short',
    in: 'run inside',
    burst: 'run in behind',
    wide: 'go wide',
    late: 'make a late run',
  };
  const deliveries = {
    feet: 'passed to the feet of',
    through: 'played a through ball for',
    driven: 'drove a pass towards',
    lob: 'lofted a pass towards',
    cutback: 'cut the ball back for',
    cross: 'crossed for',
  };
  const carries = {
    step: 'tried a stepover',
    inside: 'cut inside',
    outside: 'dribbled wide',
    drive: 'drove forward',
  };
  const shots = { shot: 'drove a shot', finesse: 'curled a shot', chip: 'chipped the ball' };
  const aims = { centre: 'down the middle', near: 'at the near post', far: 'at the far post' };

  function attack(before, after) {
    const a = after.fx.action,
      player = E.stat(before, before.owner).name;
    if (a.type === 'shot') return player + ' ' + shots[a.style] + ' ' + aims[a.aim];
    if (a.type === 'pass') {
      const delivery =
        a.style === 'feet' && after.owner !== a.i ? 'aimed a pass at' : deliveries[a.style];
      return player + ' ' + delivery + ' ' + number(before.p[a.i]);
    }
    if (a.type === 'run') {
      const who = E.stat(before, a.i).name;
      const dest = E.runTarget(before, a.i, a.style),
        old = before.p[a.i],
        now = after.p[a.i];
      if (
        distance(old, dest) - distance(now, dest) < 5 ||
        (a.style === 'burst' && now.x <= old.x) ||
        (a.style === 'drop' && now.x >= old.x)
      )
        return who + ' tried to ' + intentions[a.style];
      return who + ' ' + runs[a.style];
    }
    const old = before.p[before.owner],
      now = after.p[before.owner];
    if (a.style !== 'step' && distance(old, now) < 5)
      return player + ' tried to ' + E.styles[a.style].toLowerCase();
    return player + ' ' + carries[a.style];
  }

  function reaction(before, after) {
    const { outcome, call, action: a, ball, kind } = after.fx;
    const old = before.p,
      p = after.p;
    const carrier = p[after.owner],
      keeper = p[8],
      cameOut = old[8].x - keeper.x > 16;
    if (outcome === 'save')
      return cameOut ? 'The keeper rushed out to save it' : 'The keeper saved the shot';
    if (outcome === 'goal')
      return cameOut ? 'The shot beat the advancing keeper' : 'The shot beat the keeper';
    if (outcome === 'offside') return number(p[a.i]) + ' was offside at release';
    if (outcome === 'wide')
      return a.type === 'shot' ? 'The shot went wide' : 'The ball ran beyond ' + number(p[a.i]);
    if (outcome === 'time') return 'Time ran out on the attack';
    if (['interception', 'block', 'tackle'].includes(outcome)) {
      // Engine contact points are at the defenders’ feet, slightly ahead of the sprite.
      const who = number(p[closest(after, ball)]);
      if (outcome === 'block') return who + ' blocked the shot';
      if (outcome === 'tackle') return who + ' tackled ' + number(old[before.owner]);
      return who + (kind === 'cross' || kind === 'lob' ? ' cleared the ball' : ' intercepted the pass');
    }
    if (call === 'rush') {
      if (cameOut) return 'The keeper came off his line';
      if (keeper.x - old[8].x > 12) return 'The keeper dropped back';
      return keeper.x < 626 ? 'The keeper stayed out' : 'The keeper held his position';
    }
    if (a.type === 'run' && (call === 'track' || (before.scene === 2 && a.i === 0))) {
      const from = old[a.i],
        to = p[a.i];
      // Only call it tracking if the same marker moved with a genuine run and stayed close.
      const i = closest(after, to);
      const dot =
        (p[i].x - old[i].x) * (to.x - from.x) + 1.65 ** 2 * (p[i].y - old[i].y) * (to.y - from.y);
      if (
        distance(old[i], from) < 110 &&
        distance(p[i], to) < 86 &&
        distance(old[i], p[i]) > 14 &&
        dot > 0.65 * distance(old[i], p[i]) * distance(from, to)
      ) {
        return number(p[i]) + ' followed ' + number(to);
      }
      if (room(after, to) > 103 && !E.offside(after, a.i))
        return number(to) + ' finished the run in space';
    }
    const i = closest(after, carrier),
      who = number(p[i]),
      target = number(carrier);
    const gap = distance(p[i], carrier);
    if (gap < 72 && distance(old[i], carrier) - gap > 10) return who + ' closed down ' + target;
    if (gap < 72) return who + ' is tight to ' + target;
    if (call === 'press') {
      const j = closest(before, old[before.owner]);
      if (distance(old[j], carrier) - distance(p[j], carrier) > 10)
        return number(p[j]) + ' moved towards ' + target;
      return target + ' stayed clear of the press';
    }
    if (a.type === 'pass' && room(after, carrier) > 94) return 'The defence gave ' + target + ' space';
    if (call === 'track') {
      const marked = E.attackers
        .filter((j) => j !== after.owner && E.nearest(p, p[j]) < 73)
        .sort((u, v) => p[v].x - p[u].x)[0];
      if (marked !== undefined)
        return number(p[closest(after, p[marked])]) + ' is marking ' + number(p[marked]);
    }
    const shift = backs.reduce((sum, j) => sum + p[j].x - old[j].x, 0) / backs.length;
    if (shift > 18) return 'The defence dropped deeper';
    if (shift < -18) return 'The defence pushed up';
    return who + ' is closest to ' + target;
  }

  function recap(before, after) {
    return { attack: attack(before, after), defence: reaction(before, after) };
  }
  globalThis.MatchRead = { recap, defence, tell };
})();
