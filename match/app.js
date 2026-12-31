(() => {
  'use strict';
  const E = MatchEngine,
    $ = (id) => document.getElementById(id),
    ui = $('front'),
    match = $('match'),
    dlg = $('dialog'),
    body = $('dialogBody'),
    pad = $('action'),
    lineup = $('lineup'),
    markers = $('markers'),
    canvas = $('pitch'),
    renderer = createRenderer(canvas);
  const homeDeck = [0, 3, 6, 9],
    awayDeck = [2, 4, 7, 11],
    no = [9, 7, 10, 11],
    levels = ['Casual', 'Standard', 'Expert'];
  const key = 'ft-matchday-1.',
    today = () => new Date().toISOString().slice(0, 10);
  const memory = {};
  function warn(text) {
    $('notice').hidden = !text;
    $('notice').textContent = text;
  }
  function read(k, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key + k) ?? 'null') ?? memory[k] ?? fallback;
    } catch {
      return memory[k] ?? fallback;
    }
  }
  function save(k, value) {
    memory[k] = value;
    try {
      if (value === null) localStorage.removeItem(key + k);
      else localStorage.setItem(key + k, JSON.stringify(value));
    } catch {
      warn('Saving is unavailable. Progress lasts until this tab closes.');
    }
  }
  const chooseSeed = () => Math.floor(Math.random() * 4294967295) >>> 0;
  const dailyKey = (d) => 'daily.' + d;
  function todayScenes(date) {
    const roll = E.rng(Number(date.replaceAll('-', ''))),
      order = [0, 1, 2, 3, 4, 5];
    for (let i = 5; i > 0; i--) {
      const j = Math.floor(roll() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order.map((id, i) => ({ id, mirror: !!(i % 2), seed: Math.floor(roll() * 4294967295) }));
  }
  let game = null,
    s = null,
    active = 0,
    view = 'home',
    page = '',
    skill = '',
    locked = false,
    session = 0,
    temp = null,
    draftSlot = 0,
    team = 0,
    secret = null,
    speed = read('speed', 1);
  function block(tag, box, txt = '', cls = '') {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (txt) el.textContent = txt;
    box.append(el);
    return el;
  }
  const div = (box, cls, txt) => block('div', box, txt, cls),
    para = (box, t, cls) => block('p', box, t, cls);
  function btn(box, label, fn, cls = '', hint = '') {
    const b = block('button', box, label, cls);
    b.type = 'button';
    if (hint) block('small', b, hint);
    b.onclick = () => {
      if (b.isConnected && !b.disabled) fn();
    };
    return b;
  }
  function portrait(box, id, blue) {
    const c = block('canvas', box);
    c.setAttribute('aria-hidden', 'true');
    ftPortrait(c, id, blue);
    return c;
  }
  function change(name, playing = false) {
    view = name;
    session++;
    locked = false;
    renderer.cancel();
    ui.hidden = playing;
    match.hidden = !playing;
    ui.replaceChildren();
    $('banner').hidden = true;
    dlg.close();
    window.scrollTo(0, 0);
  }
  function modal(title) {
    $('dialogName').textContent = title;
    body.replaceChildren();
    if (!dlg.open) dlg.showModal();
    return body;
  }
  function stat(box, label, value) {
    const d = div(box, 'stat');
    block('span', d, label);
    block('b', d, value);
  }
  function title(box, label, heading, desc) {
    const h = div(box, 'heads'),
      t = div(h, 'stack');
    t.style.gap = '5px';
    if (label) div(t, 'kicker', label);
    block('h1', t, heading);
    if (desc) para(t, desc);
    return h;
  }
  function showSpeed() {
    $('speed').textContent = speed === 0 ? 'Skip' : speed + '×';
    $('speed').title = 'Animation speed · ' + (speed === 0 ? 'instant' : speed + '×');
  }
  $('speed').onclick = () => {
    speed = speed === 1 ? 2 : speed === 2 ? 0 : 1;
    save('speed', speed);
    showSpeed();
  };
  $('dismiss').onclick = () => dlg.close();
  dlg.onclick = (e) => {
    if (e.target === dlg && outside(e, dlg.getBoundingClientRect())) dlg.close();
  };
  function outside(e, r) {
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  }
  function how() {
    modal('How to play');
    for (const [t, x] of [
      [
        'Direct a run',
        'Select any teammate on the pitch or the player strip. Send them towards a post, into space or back towards the ball. Watch who follows.',
      ],
      [
        'Move the ball',
        'Tap the receiver and choose Pass here. To feet is direct. Through ball leads their run. Cross or cut back from wide. You can switch targets before committing.',
      ],
      [
        'Finish',
        'Select the ball carrier and shoot. Pick the technique and aim. A chip works best when the keeper has come out.',
      ],
      [
        'Defend',
        'Track a run, press the ball, protect the middle or send the keeper. Your call changes the next play.',
      ],
      [
        'Match rules',
        'Three attacks per team. Each starts with 30 seconds. Only actions use time. Goals, turnovers and timeouts end a possession. The team with more goals wins. A tie ends level.',
      ],
      [
        'Player traits',
        'Draft four specialists. Their pace, touch, passing, finishing and signature skills affect the simulation. The player strip shows a dot beside the ball carrier.',
      ],
    ]) {
      const d = div(body, '');
      block('strong', d, t);
      para(d, x);
    }
    btn(body, 'Got it', () => dlg.close(), 'primary');
  }
  function leave() {
    if (!game || view !== 'play' || game.mode !== 'daily' || s?.done) return home();
    modal('Leave this attack?');
    para(body, 'This daily attempt will count as missed. You can still play the remaining attacks.');
    btn(body, 'Keep playing', () => dlg.close(), 'primary');
    btn(body, 'Leave attack', home, 'danger');
  }
  function menu() {
    modal('Match menu');
    btn(body, view === 'play' ? 'Resume' : 'Close', () => dlg.close(), 'primary');
    btn(body, 'How to play', how);
    if (game && view === 'play') btn(body, 'Player profiles', profiles);
    if (view !== 'home') btn(body, 'Back to home', leave);
    const link = block('a', body, 'Classic Final Third', 'btn ghost');
    link.href = '../';
    link.target = '_blank';
    link.rel = 'noopener';
  }
  $('brand').onclick = leave;
  $('menu').onclick = menu;
  $('help').onclick = how;
  function home() {
    change('home');
    game = s = null;
    secret = null;
    const d = div(ui, 'hero'),
      poster = block('canvas', d);
    poster.width = 1600;
    poster.height = 888;
    poster.setAttribute('aria-hidden', 'true');
    // Compose the title illustration separately from the playable pitch.
    const art = poster.getContext('2d');
    art.scale(2, 2);
    stadium(art, 'night');
    for (const [x, y, size, kit, n, dir, pose, phase, id] of [
      [681, 240, 1.48, 'keeper', 1, -1, 'idle', 0],
      [623, 264, 1.88, 'away', 4, -1, 'run', 4],
      [509, 372, 2.92, 'home', 9, 1, 'kick', 0.67, 0],
    ]) {
      art.beginPath();
      art.ellipse(x, y, 24 * size, 5 * size, 0, 0, Math.PI * 2);
      art.fillStyle = '#06221c75';
      art.fill();
      footballer(art, x, y, size, kit, n, dir, pose, phase, id);
    }
    art.beginPath();
    art.arc(602, 306, 17, 0, Math.PI * 2);
    art.fillStyle = '#f5fbff';
    art.fill();
    art.lineWidth = 3;
    art.strokeStyle = '#0b1825';
    art.stroke();
    art.translate(602, 306);
    art.fillStyle = '#0b1825';
    art.fillRect(-5, -5, 10, 10);
    for (let i = 0; i < 5; i++) {
      art.rotate((Math.PI * 2) / 5);
      art.fillRect(-4, -17, 8, 5);
    }
    const copy = div(d, 'hero-copy');
    div(copy, 'kicker', 'Football IQ');
    block('h1', copy).innerHTML = 'FINAL<br><span>THIRD</span>';
    para(copy, 'Turn-based football');
    const pending = read('fixture', null);
    if (pending?.frames?.length && pending.results.length < 6) {
      const row = div(ui, 'row');
      btn(
        row,
        'Resume ' +
          (pending.mode === 'local' ? 'local ' : '') +
          'match  ·  ' +
          pending.score.join(' – '),
        () => resume(pending),
        'primary',
      );
      btn(row, 'Discard', () => replaceGame(home), 'compact ghost');
    }
    const c = div(ui, 'duo');
    btn(c, 'Play match', () => replaceGame(() => draft('cpu')), 'primary large', 'You vs CPU');
    btn(c, 'Two players', () => replaceGame(() => draft('local')), 'large', 'Pass and play');
    const r = div(ui, 'modes'),
      rows = read(dailyKey(today()), []);
    btn(r, 'Daily six', daily, '', rows.length ? rows.length + ' of 6 played' : 'One try each');
    btn(r, 'Free play', practice, '', 'Choose an attack');
    btn(r, 'Training', () => startSingle('train', 0, false, 8), '', 'Guided attack');
    const f = div(ui, 'footer');
    btn(f, 'How to play', how, 'ghost');
    block('span', f, '·');
    const link = block('a', f, 'Classic game');
    link.href = '../';
  }
  function replaceGame(next) {
    if (!read('fixture', null)) return next();
    modal('Replace saved match?');
    para(body, 'Your unfinished match is saved on this browser. A new match will replace it.');
    btn(body, 'Keep match', () => dlg.close(), 'primary');
    btn(
      body,
      'Discard saved match',
      () => {
        save('fixture', null);
        dlg.close();
        next();
      },
      'danger',
    );
  }
  function draft(kind) {
    temp = { mode: kind, decks: [homeDeck.slice(), awayDeck.slice()], difficulty: 1 };
    draftSlot = 0;
    team = 0;
    showDraft();
  }
  function showDraft() {
    change('draft');
    const local = temp.mode === 'local',
      deck = temp.decks[team],
      head = title(
        ui,
        local ? 'Player ' + (team + 1) + ' · ' + (team ? 'City' : 'Rovers') : 'Rovers vs City',
        'Pick your four',
      );
    btn(
      head,
      'Back',
      () => {
        if (team) {
          team = 0;
          showDraft();
        } else home();
      },
      'ghost',
    );
    const squad = div(ui, 'squad');
    deck.forEach((id, i) => {
      const b = btn(squad, '', () => {
        draftSlot = i;
        showDraft();
      });
      b.setAttribute('aria-pressed', String(i === draftSlot));
      block('small', b, no[i] + ' · ' + ['ST', 'LW', 'AM', 'RW'][i]);
      portrait(b, id, !!team);
      block('span', b, FTPlayers[id].name);
    });
    const row = div(ui, 'line');
    block('h3', row, E.roles[draftSlot]);
    btn(
      row,
      'Shuffle',
      () => {
        temp.decks[team] = deck.map((id, i) => i * 3 + Math.floor(Math.random() * 3));
        showDraft();
      },
      'ghost',
    );
    const list = div(ui, 'trio choices');
    const data = FTPlayers.filter((x) => x.role === draftSlot);
    for (const k of data) {
      const b = btn(list, '', () => {
        deck[draftSlot] = k.id;
        showDraft();
      });
      b.setAttribute('aria-pressed', String(deck[draftSlot] === k.id));
      portrait(b, k.id, !!team);
      block('strong', b, k.name);
      block('span', b, k.signature, 'ability');
      const stats = div(b, 'stats');
      for (const [key, name] of Object.entries({
        pace: 'Pace',
        tech: 'Tech',
        pass: 'Pass',
        shot: 'Shot',
      })) {
        const st = div(stats, '');
        block('small', st, name);
        block('b', st, k[key]);
      }
    }
    const bio = div(ui, 'bio'),
      who = FTPlayers[deck[draftSlot]];
    block('strong', bio, who.signature);
    para(bio, who.description);
    if (!local) {
      const level = div(ui, 'levels');
      levels.forEach((name, i) =>
        btn(level, name, () => {
          temp.difficulty = i;
          showDraft();
        }).setAttribute('aria-pressed', String(i === temp.difficulty)),
      );
    }
    btn(
      ui,
      local && !team ? 'Pick City’s squad' : 'Kick off',
      () => {
        if (local && !team) {
          team = 1;
          draftSlot = 0;
          return showDraft();
        }
        const seed = chooseSeed(),
          roll = E.rng(seed);
        if (!local) temp.decks[1] = deck.map((_, j) => j * 3 + Math.floor(roll() * 3));
        const order = [0, 1 + Math.floor(roll() * 2), 3 + Math.floor(roll() * 3)];
        game = {
          ...temp,
          score: [0, 0],
          results: [],
          round: 0,
          fixtures: order.flatMap((id) =>
            [false, true].map((mirror) => ({ id, mirror, seed: Math.floor(roll() * 4294967295) })),
          ),
        };
        startAttack();
      },
      'primary',
    );
  }
  function practice() {
    change('practice');
    btn(
      title(ui, 'Free play', 'Choose an attack', 'Score and complete the tactical objective.'),
      'Back',
      home,
      'ghost',
    );
    const grid = div(ui, 'grid');
    E.scenes.forEach((x, i) => {
      const b = btn(
        grid,
        '',
        () => {
          modal(x.title);
          para(body, x.team + ' against ' + x.rival);
          para(body, x.task);
          const row = div(body, 'duo');
          btn(row, 'Original side', () => startSingle('free', i, false, chooseSeed()), 'primary');
          btn(row, 'Mirror play', () => startSingle('free', i, true, chooseSeed()));
        },
        'fixture',
      );
      const span = block('span', b);
      block('b', span, x.title);
      block('small', span, x.team + ' v ' + x.rival);
      block('b', b, '0' + (i + 1), 'num');
    });
  }
  function daily() {
    change('daily');
    const date = today(),
      rows = read(dailyKey(date), []),
      fixtures = todayScenes(date);
    const count = rows.length;
    btn(
      title(
        ui,
        'Daily six · ' + date,
        count === 6 ? 'Daily results' : 'Attack ' + (count + 1) + ' of 6',
      ),
      'Back',
      home,
      'ghost',
    );
    if (count < 6) {
      const c = E.scenes[fixtures[count].id];
      block('h2', ui, c.title);
      para(ui, c.team + ' v ' + c.rival + ' · ' + c.task);
      para(ui, 'One attempt per attack. Leaving or refreshing counts as a miss.');
      btn(
        ui,
        'Start attack',
        () => {
          const latest = read(dailyKey(date), []);
          if (today() !== date || latest.length !== count) return daily();
          const token = chooseSeed();
          latest.push({ missed: true, token, total: 0, points: 0, mission: false, score: false });
          save(dailyKey(date), latest);
          game = {
            mode: 'daily',
            date,
            token,
            fixtures,
            round: count,
            score: [0, 0],
            decks: [homeDeck, awayDeck],
            difficulty: 1,
            results: [],
          };
          startAttack();
        },
        'primary',
      );
    } else {
      div(ui, 'tally', Math.round(rows.reduce((t, r) => t + r.total, 0) / 6) + ' / 100');
      para(ui, 'Football IQ · ' + rows.filter((r) => r.mission).length + ' of 6 objectives completed');
    }
    rows.forEach((r, i) =>
      stat(
        ui,
        E.scenes[fixtures[i].id].title,
        r.missed ? 'Missed' : (r.mission ? 'Cleared' : r.score ? 'Goal' : 'Stopped') + ' · ' + r.total,
      ),
    );
    if (count === 6) btn(ui, 'Free play', practice, 'primary');
  }
  function startSingle(kind, id, mirror, seed) {
    game = {
      mode: kind,
      fixtures: [{ id, mirror, seed }],
      round: 0,
      score: [0, 0],
      decks: [homeDeck, awayDeck],
      difficulty: 1,
      results: [],
    };
    startAttack();
  }
  const fixture = () => game.mode === 'cpu' || game.mode === 'local',
    side = () => (fixture() ? game.round % 2 : 0);
  function startAttack() {
    change('play', true);
    if (!fixture()) game.score = [0, 0];
    const f = game.fixtures[game.round];
    s = E.fresh(f.id, game.decks[side()], f.seed, !!side(), f.mirror, game.difficulty);
    game.frames = [s];
    secret = null;
    resetView();
    persist();
    show();
  }
  function resume(old) {
    change('play', true);
    game = old;
    s = old.frames.at(-1);
    secret = null;
    resetView();
    show();
  }
  function persist() {
    if (fixture()) save('fixture', game.results.length === 6 ? null : game);
  }
  function resetView() {
    active = s.turn === 0 && s.owner !== 0 ? 0 : s.owner;
    page = 'base';
    skill = '';
    locked = false;
    secret = null;
  }
  function teamName(i) {
    return i ? 'City' : 'Rovers';
  }
  function defending() {
    return (game.mode === 'cpu' && s.away) || (game.mode === 'local' && !secret);
  }
  function board(current = s, playback = false) {
    const c = E.scenes[current.scene];
    $('red').textContent = fixture() ? 'ROV' : c.team.slice(0, 3).toUpperCase();
    $('blue').textContent = fixture() ? 'CTY' : c.rival.slice(0, 3).toUpperCase();
    const display = game.score.slice();
    if (playback) {
      display.fill(0);
      if (fixture())
        game.results.slice(0, game.round).forEach((r, i) => {
          if (r.res.score) display[i % 2]++;
        });
      if (current.fx?.outcome === 'goal') display[side()]++;
    }
    $('score').textContent = display.join('  ');
    $('count').textContent = fixture()
      ? 'Attack ' + (game.round + 1) + '/6'
      : game.mode === 'daily'
        ? 'Daily ' + (game.round + 1) + '/6'
        : game.mode === 'train'
          ? 'Training'
          : 'Free play';
    $('clock').textContent = current.clock + 's';
    $('clock').style.color = current.clock <= 5 ? 'var(--gold)' : '';
  }
  function profiles() {
    modal('Your attack');
    for (const i of E.attackers) {
      const k = E.stat(s, i),
        r = div(body, 'who');
      portrait(r, k.id, s.away);
      const label = div(r, '', k.name + ' · ' + k.signature);
      block('small', label, E.roles[i]);
      para(
        body,
        k.description +
          ' Pace ' +
          k.pace +
          ' · Technique ' +
          k.tech +
          ' · Pass ' +
          k.pass +
          ' · Shot ' +
          k.shot,
      );
    }
  }
  function guide() {
    if (s.turn === 0) return 'Select No. 9 and send him to the near post. Watch his marker.';
    if (s.last?.runner === 0 && s.owner === 3 && E.passes(s, 2).includes('cutback'))
      return 'Tap No. 10, then Pass here and Cutback. Look for the space behind No. 9.';
    if (s.owner === 2) return 'Shoot with finesse and aim for the far post.';
    return 'Tap a teammate for a run or a pass. Select the ball carrier to shoot.';
  }
  function instruction() {
    const ctx = $('context');
    ctx.replaceChildren();
    if (s.done) return;
    if (game.mode === 'train') {
      para(ctx, guide(), 'callout');
      return;
    }
    if (!fixture()) {
      const scene = E.scenes[s.scene];
      div(ctx, 'kicker', scene.title);
      para(ctx, s.mission ? 'Tactic complete. Finish the move.' : scene.task);
      return;
    }
    const def = defending(),
      club = teamName(def ? 1 - side() : side());
    div(ctx, 'kicker', club + (def ? ' · Defend' : ' · Attack'));
    if (game.mode === 'local' && page === 'handover') return;
    if (!s.turn)
      para(
        ctx,
        def
          ? 'Choose how to defend against No. ' + no[s.owner] + '.'
          : 'Tap any teammate to make a run or receive a pass.',
      );
    else para(ctx, s.fx.text + (game.mode !== 'local' ? ' · ' + E.tactics[s.fx.call] : ''));
  }
  function switchTo(i) {
    if (locked || s.done || defending()) return;
    const passing = page === 'receivers' || page === 'passes';
    active = i;
    page = i === s.owner ? 'base' : passing ? 'passes' : 'base';
    show();
  }
  function label(i) {
    const p = s.p[i],
      k = E.stat(s, i),
      b = btn(
        markers,
        '',
        () => switchTo(i),
        (active === i ? 'chosen ' : '') + (i === s.owner ? 'has' : ''),
      );
    block('span', b, p.n);
    b.setAttribute('aria-label', 'Select ' + k.name + ', number ' + p.n);
    const h = (0.745 + p.y * 0.00092) * 68;
    b.style.left = p.x / 8 + '%';
    b.style.top = (p.y - h * 0.51) / 4.44 + '%';
    b.style.setProperty('--up', (h * 0.49 + 8) / 8 + 'cqw');
  }
  function avoidCollisions() {
    const rects = [];
    for (const b of markers.children) {
      b.hidden = false;
      const r = b.getBoundingClientRect();
      if (
        rects.some((d) => d.left < r.right && d.right > r.left && d.top < r.bottom && d.bottom > r.top)
      )
        b.hidden = true;
      else rects.push(r);
    }
  }
  new ResizeObserver(() => {
    if (!match.hidden) avoidCollisions();
  }).observe(canvas);
  function players() {
    lineup.replaceChildren();
    markers.replaceChildren();
    if (!s.done && !defending() && !locked) {
      for (const i of [active, ...E.attackers.filter((x) => x !== active)]) label(i);
      avoidCollisions();
    }
    for (let i = 0; i < 4; i++) {
      const k = E.stat(s, i),
        b = btn(
          lineup,
          '',
          () => {
            if (s.done || defending()) profiles();
            else switchTo(i);
          },
          active === i && !s.done && !defending() ? 'selected' : '',
        );
      b.disabled = locked;
      portrait(b, k.id, s.away);
      const desc = block('span', b, k.name);
      block('small', desc, (s.owner === i ? '● ' : '') + no[i] + ' ' + ['ST', 'LW', 'AM', 'RW'][i]);
      b.setAttribute(
        'aria-label',
        (s.done || defending() ? 'View ' : 'Control ') + k.name + (s.owner === i ? ' on the ball' : ''),
      );
    }
  }
  function banner(t, gold = false) {
    const b = $('banner');
    b.hidden = !t;
    b.textContent = t;
    b.className = gold ? 'gold' : '';
  }
  function sub(newPage) {
    page = newPage;
    show();
  }
  function heading(label, back, idx = active) {
    const row = div(pad, 'line'),
      w = div(row, 'who');
    if (idx >= 0) {
      block('b', w, no[idx]);
      block('span', w, label);
    } else block('span', w, label);
    if (back) btn(row, 'Back', back, 'back');
    return row;
  }
  function actionButton(container, label, a) {
    const b = btn(container, label, () => commit(a, secret || E.autoDef(s)), '', E.cost(a) + 's');
    if (a.type === 'run') b.setAttribute('aria-label', label + ' run · ' + E.cost(a) + 's');
  }
  function attackUI() {
    const on = active === s.owner,
      k = E.stat(s, active);
    if (page === 'handover') {
      heading('Pass to ' + teamName(side()), null, -1);
      para(pad, 'Defence locked. Choose the attacking move.');
      btn(pad, 'Ready', () => sub('base'), 'primary');
      return;
    }
    if (page === 'base' && on) {
      const row = heading(k.name);
      block('span', row, E.nearest(s.p, s.p[active]) < 68 ? 'Pressured' : 'On ball', 'sub');
      const list = div(pad, 'actions three');
      for (const [label, id] of [
        ['Dribble', 'carry'],
        ['Pass', 'receivers'],
        ['Shoot', 'shoot'],
      ])
        btn(list, label, () => sub(id));
    } else if (page === 'base') {
      const row = heading(k.name);
      block('span', row, 'Off the ball', 'sub');
      const a = div(pad, 'actions');
      for (const style of E.runs(active))
        actionButton(a, E.styles[style], { type: 'run', style, i: active });
      const foot = div(pad, 'row');
      btn(foot, 'Pass here', () => sub('passes'), 'primary');
      btn(foot, 'Ball · ' + no[s.owner], () => switchTo(s.owner));
    } else if (page === 'receivers') {
      heading('Choose receiver', () => sub('base'));
      const group = div(pad, 'actions three');
      for (const i of E.attackers)
        if (i !== s.owner) btn(group, E.stat(s, i).name, () => switchTo(i), '', 'No. ' + no[i]);
    } else if (page === 'passes') {
      heading('To ' + k.name, () => sub('base'));
      const types = E.passes(s, active),
        a = div(pad, 'actions');
      for (const style of types) actionButton(a, E.styles[style], { type: 'pass', i: active, style });
      if (game.mode === 'train' && E.offside(s, active)) para(pad, 'This runner is offside.', 'danger');
    } else if (page === 'carry') {
      heading('Dribble', () => sub('base'));
      const list = div(pad, 'actions');
      for (const style of ['drive', 'inside', 'outside', 'step'])
        actionButton(list, E.styles[style], { type: 'carry', style });
    } else if (page === 'shoot') {
      heading('Shot type', () => sub('base'));
      const list = div(pad, 'actions three');
      for (const style of ['shot', 'finesse', 'chip'])
        btn(list, E.styles[style], () => {
          skill = style;
          sub('aim');
        });
    } else if (page === 'aim') {
      heading(E.styles[skill] + ' · Aim', () => sub('shoot'));
      const list = div(pad, 'actions three');
      for (const aim of ['near', 'centre', 'far'])
        actionButton(list, aim === 'centre' ? 'Centre' : E.styles[aim], {
          type: 'shot',
          style: skill,
          aim,
        });
    }
  }
  function defendUI() {
    const local = game.mode === 'local';
    heading(local ? 'Defensive call' : 'Your defence', null, -1);
    const group = div(pad, 'actions');
    for (const [call, name] of Object.entries(E.tactics))
      btn(
        group,
        name,
        () => {
          if (local) {
            secret = call;
            sub('handover');
          } else commit(E.cpu(s), call);
        },
        '',
        { hold: 'Protect space', press: 'Close down', track: 'Follow runs', rush: 'Narrow angle' }[call],
      );
    if (local) para(pad, 'Pass the device after choosing. Your call stays hidden.', 'sub');
  }
  function show() {
    if (locked) return;
    const hide = page === 'handover';
    board();
    renderer.draw(s, defending() || s.done || hide ? -1 : active);
    players();
    instruction();
    pad.replaceChildren();
    banner('');
    if (s.done) {
      endUI();
      return;
    }
    if (hide) {
      markers.replaceChildren();
      for (const b of lineup.children) b.disabled = true;
    }
    if (defending()) defendUI();
    else attackUI();
  }
  async function commit(a, call) {
    if (locked || s.done) return;
    const id = session,
      after = E.play(s, a, call);
    locked = true;
    markers.replaceChildren();
    for (const el of [...pad.querySelectorAll('button'), ...lineup.children]) el.disabled = true;
    banner(after.fx.signature || E.styles[a.style], !!after.fx.signature);
    await renderer.animate(s, after, speed);
    if (session !== id) return;
    s = after;
    game.frames.push(s);
    if (s.done) {
      const res = E.report(s);
      if (res.score) game.score[side()]++;
      if (game.mode === 'daily') {
        const rows = read(dailyKey(game.date), []);
        if (rows[game.round]?.token === game.token) {
          rows[game.round] = { ...res, token: game.token };
          save(dailyKey(game.date), rows);
        }
      }
      if (fixture()) game.results.push({ res, frames: game.frames });
    }
    resetView();
    persist();
    show();
  }
  function details() {
    const res = E.report(s);
    modal(game.mode === 'cpu' && s.away ? 'CPU attack review' : 'Decision review');
    para(
      body,
      'Football IQ scores the options at the time of each choice. The result of a shot is separate.',
    );
    stat(body, 'Football IQ', res.total + ' / 100');
    ['Reading', 'Selection', 'Risk', 'Creation'].forEach((name, i) =>
      stat(body, name, res.iq[i] + ' / ' + [35, 35, 20, 10][i]),
    );
    if (!fixture()) {
      stat(body, 'Mastery', res.points + ' / 100');
      ['Tactic and goal', 'Reading', 'Decisions', 'Creation', 'Risk management', 'Finishing'].forEach(
        (name, i) => stat(body, name, res.mastery[i] + ' / ' + [40, 15, 15, 15, 5, 10][i]),
      );
    }
    para(body, 'These scores describe this simulation only.');
    for (const [index, state] of game.frames.slice(1).entries()) {
      const action = state.fx.action;
      stat(body, index + 1 + '. ' + E.styles[action.style], state.fx.text);
    }
  }
  function endUI() {
    const r = E.report(s),
      mode = game.mode;
    const result = fixture()
      ? s.fx.text
      : r.mission
        ? 'Objective complete'
        : r.score
          ? 'Goal · Tactic missed'
          : s.fx.text;
    banner(s.fx.text, r.score);
    block('h2', pad, result);
    const hint = !fixture() && !s.mission && r.score ? E.scenes[s.scene].task : s.fx.detail;
    para(pad, hint);
    const group = div(pad, 'duo');
    btn(group, 'Replay', () => replay(game.frames));
    btn(
      group,
      game.mode === 'cpu' && s.away ? 'CPU IQ ' + r.total : 'IQ ' + r.total + ' · Review',
      details,
    );
    if (fixture()) {
      btn(
        pad,
        game.round === 5 ? 'Full time' : 'Next attack · ' + teamName(1 - side()),
        () => {
          if (game.round === 5) return summary();
          game.round++;
          startAttack();
        },
        'primary',
      );
    } else if (mode === 'daily')
      btn(pad, game.round === 5 ? 'See results' : 'Next daily attack', daily, 'primary');
    else {
      const row = div(pad, 'row');
      btn(row, 'Retry', startAttack, 'primary');
      btn(row, mode === 'train' ? 'Free play' : 'Attacks', practice);
    }
  }
  async function replay(frames, returnToSummary = false) {
    if (locked) return;
    const id = ++session;
    locked = true;
    markers.replaceChildren();
    lineup.replaceChildren();
    $('context').replaceChildren();
    pad.replaceChildren();
    const done = () => {
      session++;
      renderer.cancel();
      locked = false;
      if (returnToSummary) summary();
      else show();
    };
    heading('Replay', null, -1);
    const detail = para(pad, '');
    btn(pad, 'Close replay', done);
    renderer.draw(frames[0], -1);
    board(frames[0], true);
    banner('Replay');
    for (let i = 1; i < frames.length; i++) {
      if (session !== id) return;
      const f = frames[i];
      detail.textContent = i + ' / ' + (frames.length - 1) + ' · ' + E.styles[f.fx.action.style];
      await renderer.animate(frames[i - 1], f, speed || 1);
      if (session !== id) return;
      board(f, true);
      banner(f.fx.text);
      await new Promise((resolve) => setTimeout(resolve, 420));
    }
    if (session === id) done();
  }
  function summary() {
    change('summary');
    const [a, b] = game.score;
    title(ui, 'Full time', a === b ? 'Honours even' : teamName(a > b ? 0 : 1) + ' win');
    div(ui, 'tally', 'ROV  ' + a + ' – ' + b + '  CTY');
    for (let j = 0; j < 2; j++) {
      const list = game.results.filter((_, i) => i % 2 === j);
      stat(
        ui,
        teamName(j) + ' · Attacking IQ',
        Math.round(list.reduce((v, r) => v + r.res.total, 0) / list.length) + ' / 100',
      );
    }
    const list = div(ui, 'grid');
    game.results.forEach((v, i) =>
      btn(
        list,
        i + 1 + '. ' + teamName(i % 2) + ' · ' + v.frames.at(-1).fx.text,
        () => {
          change('play', true);
          s = v.frames.at(-1);
          game.round = i;
          replay(v.frames, true);
        },
        'fixture',
        'Replay',
      ),
    );
    const row = div(ui, 'row');
    btn(row, 'New match', () => draft(game.mode), 'primary');
    btn(row, 'Home', home);
  }
  showSpeed();
  home();
})();
