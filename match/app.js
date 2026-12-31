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
    locked = false,
    session = 0,
    temp = null,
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
    rememberShape();
    stopRun();
    clearTimeout(autoTimer);
    replaying = false;
    view = name;
    document.body.dataset.view = name;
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
  const { clubs, icon, crest } = FTDesign;
  const target = $('path'),
    responses = $('response'),
    teamline = $('teamline');
  const myRole = ['Striker', 'Left wing', 'Playmaker', 'Right wing'];
  const fullNames = ['Striker', 'Left winger', 'Playmaker', 'Right winger'];

  const localName = (i) => 'Player ' + (i + 1);
  const gameClub = (i) => game?.clubs?.[i] ?? i;
  function appendIcon(el, key, first = false) {
    el.insertAdjacentHTML(first ? 'afterbegin' : 'beforeend', icon(key));
    return el;
  }
  function backButton(el, fn) {
    return appendIcon(btn(el, 'Back', fn, 'ghost back'), 'back', true);
  }
  function rowButton(box, symbol, label, help, fn, style = '') {
    const b = btn(box, '', fn, 'option ' + style);
    if (symbol) appendIcon(b, symbol);
    const t = div(b, 'opt-label');
    block('b', t, label);
    if (help) block('small', t, help);
    appendIcon(b, 'next');
    return b;
  }
  function setSpeed() {
    const b = $('speed');
    if (b) b.textContent = 'Animations · ' + (speed === 0 ? 'Instant' : speed + '×');
  }
  $('dismiss').onclick = () => dlg.close();
  dlg.onclick = (e) => {
    if (e.target === dlg) {
      const r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        dlg.close();
    }
  };
  const quick = () => game?.mode === 'cpu' && game.quick === true;
  let autoTimer,
    replaying = false;
  const tall = matchMedia('(orientation: portrait) and (max-width: 1024px)');
  function setCamera() {
    const up = quick() && tall.matches;
    renderer.setPortrait(up);
    match.classList.toggle('upright', up);
    match.classList.toggle('simple', quick());
    canvas.setAttribute(
      'aria-label',
      up
        ? 'Football pitch, attacking the goal at the top'
        : 'Football pitch, attacking the goal on the right',
    );
  }
  tall.addEventListener('change', () => {
    if (view === 'play' && quick() && !locked) show();
  });
  // One short piece of off-ball play per decision. The match clock only
  // advances on a committed action. Clicking during a run uses the live shape.
  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let movement = null,
    animationTick = 0,
    heldUntil = 0;
  function stopRun() {
    cancelAnimationFrame(animationTick);
    animationTick = 0;
    movement = null;
    match.dataset.running = 'false';
  }
  function rememberShape() {
    if (movement && movement.t > 0 && !movement.instant && view === 'play' && !locked) {
      game.staged = movement.t;
      persist();
    }
  }
  window.addEventListener('pagehide', rememberShape);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) rememberShape();
  });
  markers.addEventListener(
    'pointerdown',
    () => {
      heldUntil = performance.now() + 540;
    },
    { passive: true },
  );
  markers.addEventListener(
    'pointerup',
    () => {
      heldUntil = performance.now() + 100;
    },
    { passive: true },
  );
  function prepareRun() {
    if (!quick() || defending() || s.done || s.clock <= 2) return;
    const origin = game.frames.at(-1);
    if (!movement || movement.origin !== origin) {
      const plan = RunPlay.plan(origin);
      if (!plan) return;
      movement = { origin, plan, t: game.staged || 0, stamp: 0 };
    }
    if (lessMotion.matches || !speed) {
      movement.t = 1;
      movement.instant = true;
    }
    s = renderer.buildUp(origin, movement.plan, movement.t);
  }
  function startRun() {
    if (!movement || !quick() || locked || defending() || s.done) return;
    const m = movement;
    cancelAnimationFrame(animationTick);
    const runner = markers.querySelector('[data-index="' + m.plan.runner + '"]');
    if (runner) runner.classList.add('runner');
    if (m.t >= 1) {
      match.dataset.running = 'false';
      return;
    }
    match.dataset.running = 'true';
    m.stamp = 0;
    function tick(now) {
      if (m !== movement || locked || !quick() || view !== 'play') return;
      const elapsed = m.stamp ? Math.min(80, now - m.stamp) : 0;
      m.stamp = now;
      if (!dlg.open && !document.hidden && now > heldUntil) {
        m.t = speed && !lessMotion.matches ? Math.min(1, m.t + (elapsed * speed) / m.plan.ms) : 1;
        s = renderer.buildUp(m.origin, m.plan, m.t);
        updateRunTargets();
      }
      if (m.t < 1) animationTick = requestAnimationFrame(tick);
      else match.dataset.running = 'false';
    }
    animationTick = requestAnimationFrame(tick);
  }
  function updateRunTargets() {
    // Preserve target nodes on a moving pitch, including through pointer-down.
    for (const i of E.attackers) {
      if (i === s.owner) continue;
      const el = markers.querySelector('[data-index="' + i + '"]');
      if (!el || E.offside(s, i) !== el.classList.contains('offside')) {
        players();
        markers.querySelector('[data-index="' + movement.plan.runner + '"]')?.classList.add('runner');
        return;
      }
    }
    avoidCollisions();
  }

  function how() {
    modal('How to play');
    const easy = view === 'home' || quick();
    for (const [symbol, t, x] of easy
      ? [
          [
            'pass',
            'Tap a teammate to pass',
            'Gold marks the ball. Watch the dashed run. Tap a teammate or their name during the run or once they’re in space.',
          ],
          [
            'carry',
            'Dribble or shoot',
            'Dribble to get past a defender. Shoot to go for goal. Your player chooses the technique and aim.',
          ],
          [
            'hold',
            'Three attacks each',
            'Take your time. Only moves use the clock. Your team defends automatically when the other side attacks.',
          ],
          [
            'run',
            'Want to call every move?',
            'Open the match menu and choose Full controls for runs, pass types, shot placement and manual defending.',
          ],
        ]
      : [
          [
            'cpu',
            'A short match',
            'Each side gets three attacks. The team with more goals wins. You control the four attackers and call tactics for the defence.',
          ],
          [
            'pass',
            'On the ball',
            'Choose Pass, Dribble or Shoot. Pick a teammate for a pass. The line on the pitch previews the move. The green button plays it.',
          ],
          [
            'run',
            'Without the ball',
            'Choose Make a run and pick a teammate. The ball stays with your current player while the defence reacts.',
          ],
          [
            'hold',
            'Defending',
            'The attacking side always plays to the right. Pick a tactic and confirm it. Against the AI, you’ll see both moves after each turn.',
          ],
          [
            'free',
            'The clock',
            'Thinking is free. Each action spends some of the 30 seconds. A shot, lost ball or empty clock ends the attack.',
          ],
        ]) {
      const info = div(body, 'helpitem');
      appendIcon(info, symbol);
      const text = div(info, '');
      block('b', text, t);
      para(text, x);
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
    modal(view === 'play' ? 'Match menu' : 'Settings');
    const simpleMenu = view === 'play' && quick();
    if (simpleMenu) btn(body, 'Resume', () => dlg.close(), 'primary');
    if (game?.mode === 'cpu' && view === 'play' && !replaying) {
      btn(
        body,
        quick() ? 'Full controls' : 'One-touch controls',
        () => {
          if (movement) game.staged = movement.t;
          cancelAnimationFrame(animationTick);
          match.dataset.running = 'false';
          game.quick = !quick();
          s = { ...s, live: quick() };
          persist();
          dlg.close();
          if (!locked) {
            resetView();
            show();
          }
        },
        'mode-toggle',
        quick()
          ? 'Choose runs, pass types, aim and defence'
          : 'Tap to pass, dribble or shoot. Auto defence.',
      );
      if (quick() && s.done) {
        btn(body, 'Decision review', details);
      }
    }
    let settings = body;
    if (simpleMenu) {
      settings = block('details', body, '', 'more-settings');
      block('summary', settings, 'More options');
    }
    if (game && view === 'play') btn(settings, 'Player profiles', profiles);
    const b = btn(settings, '', () => {
      speed = speed === 1 ? 2 : speed === 2 ? 0 : 1;
      save('speed', speed);
      setSpeed();
    });
    b.id = 'speed';
    setSpeed();
    if (!simpleMenu) btn(body, 'How to play', how);
    if (view !== 'home') btn(body, 'Back to home', leave);
    const l = block('a', settings, 'Classic Final Third', 'btn ghost');
    l.href = '../';
    l.target = '_blank';
    l.rel = 'noopener';
    if (!simpleMenu) btn(body, view === 'play' ? 'Resume' : 'Done', () => dlg.close(), 'primary');
  }
  $('brand').onclick = leave;
  $('menu').onclick = menu;
  $('help').onclick = how;
  function moreModes() {
    modal('More modes');
    const rows = read(dailyKey(today()), []);
    for (const [symbol, label, caption, fn] of [
      ['duo', 'Two players', 'Take turns on this device', () => replaceGame(() => draft('local'))],
      ['train', 'Training', 'Learn the full controls', () => startSingle('train', 0, false, 8)],
      [
        'daily',
        'Daily six',
        rows.length ? rows.length + ' of 6 played' : 'Six challenges, one try each',
        daily,
      ],
      ['free', 'Free play', 'Practise a specific attack', practice],
    ])
      rowButton(body, symbol, label, caption, fn);
  }
  function home() {
    change('home');
    game = s = null;
    secret = null;
    const d = div(ui, 'cover'),
      poster = block('canvas', d);
    poster.width = 1200;
    poster.height = 620;
    poster.setAttribute('aria-hidden', 'true');
    drawCover(poster);
    const copy = div(d, 'titleblock');
    div(copy, 'competition', 'Turn-based football');
    block('h1', copy).innerHTML = 'Final<br><em>Third</em>';
    const box = div(ui, 'homepanel');
    const pending = read('fixture', null);
    const resumeGame = pending?.frames?.length && pending.results.length < 6;
    if (resumeGame) {
      rowButton(
        box,
        'replay',
        'Resume match',
        clubs[pending.clubs?.[0] ?? 0].name +
          ' ' +
          pending.score.join(' – ') +
          ' ' +
          clubs[pending.clubs?.[1] ?? 1].name +
          ' · Attack ' +
          (pending.round + 1) +
          '/6',
        () => resume(pending),
        'primary',
      );
    }
    const picker = div(box, 'quick-picker');
    const lead = div(picker, 'line');
    block('h2', lead, resumeGame ? 'New match' : 'Choose your team');
    block('span', lead, 'vs AI', 'kicker');
    const tabs = div(picker, 'clubtabs');
    let chosen = 0;
    function select(i) {
      chosen = i;
      for (const [index, el] of [...tabs.children].entries())
        el.setAttribute('aria-pressed', String(index === i));
      kick.replaceChildren();
      block('span', kick, 'Play as ' + clubs[i].name);
      appendIcon(kick, 'next');
    }
    for (const [i, club] of clubs.entries()) {
      const tile = btn(tabs, '', () => select(i), 'club');
      tile.style.setProperty('--club', club.color);
      tile.insertAdjacentHTML('beforeend', clubShirt(i));
      const labels = div(tile, '');
      block('b', labels, club.name);
      block('small', labels, club.style);
    }
    const kick = btn(
      picker,
      '',
      () =>
        replaceGame(() => {
          setupTeams('cpu', chosen);
          kickoff();
        }),
      resumeGame ? 'rematch' : 'primary',
    );
    kick.id = 'kick';
    select(0);
    const links = div(box, 'home-links');
    btn(links, 'Match settings', () => draft('cpu', chosen), 'ghost');
    btn(links, 'More modes', moreModes, 'ghost');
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
  const rolesHelp = [
    'Finish chances in the box.',
    'Beat the full-back or cross from the left.',
    'Find runners and play the final pass.',
    'Attack the right side or cut in to shoot.',
  ];
  function setupTeams(kind, index = 0) {
    team = 0;
    temp = { mode: kind, clubs: [index, index === 0 ? 1 : 0], difficulty: 1 };
    temp.sets = clubs.map((x) => x.deck.slice());
  }
  function draft(kind, index = 0) {
    setupTeams(kind, index);
    showDraft();
  }
  function resolveDeck(i) {
    const club = temp.clubs[i];
    if (i === 0) return temp.sets[club].slice();
    const other = temp.sets[temp.clubs[0]];
    return temp.sets[club].map((id, r) =>
      other[r] === id ? FTPlayers.find((k) => k.role === r && k.id !== id).id : id,
    );
  }
  function swapSlot(i) {
    const index = temp.clubs[team],
      selected = resolveDeck(team)[i];
    modal('Choose your ' + fullNames[i].toLowerCase());
    para(body, rolesHelp[i]);
    const list = div(body, 'choices');
    for (const k of FTPlayers.filter((x) => x.role === i)) {
      const taken = team === 1 && resolveDeck(0)[i] === k.id;
      const card = btn(
        list,
        '',
        () => {
          if (taken) return;
          temp.sets[index][i] = k.id;
          dlg.close();
          showDraft();
          ui.querySelector('[data-slot="' + i + '"]').focus({ preventScroll: true });
        },
        'player-choice',
      );
      card.setAttribute('aria-pressed', String(k.id === selected));
      card.disabled = taken;
      portrait(card, k.id, index);
      const t = div(card, 'choicebody'),
        head = div(t, 'line');
      block('b', head, k.name);
      block('span', head, taken ? 'Player 1' : selected === k.id ? 'Starting' : 'Select', 'transfer');
      block('small', t, k.description);
      const stats = div(t, 'ratings');
      for (const [prop, label] of [
        ['pace', 'Pace'],
        ['tech', 'Control'],
        ['pass', 'Pass'],
        ['shot', 'Shot'],
      ]) {
        const cell = div(stats, '');
        block('small', cell, label);
        block('b', cell, k[prop]);
      }
    }
    btn(body, 'Keep ' + FTPlayers[selected].name, () => dlg.close(), 'ghost');
  }
  function showDraft() {
    const samePick = view === 'draft' && ui.dataset.player === String(team);
    const top = samePick ? scrollY : 0;
    const focusIndex = samePick
      ? [...ui.querySelectorAll('.club, .opponent, .levels button')].indexOf(document.activeElement)
      : -1;
    change('draft');
    ui.dataset.player = String(team);
    const local = temp.mode === 'local',
      ci = temp.clubs[team],
      club = clubs[ci],
      deck = resolveDeck(team);
    const hdr = div(ui, 'line screenhead');
    backButton(hdr, () => {
      if (!team) return home();
      team = 0;
      showDraft();
    });
    div(hdr, 'kicker', local ? localName(team) + ' of 2' : 'Match setup');
    const pane = div(ui, 'draft-layout'),
      pick = div(pane, 'pick');
    block('h1', pick, local ? localName(team) + ' · Pick a club' : 'Choose your team');
    const tabs = div(pick, 'clubtabs');
    clubs.forEach((c, i) => {
      const taken = team && i === temp.clubs[0];
      const b = btn(
        tabs,
        '',
        () => {
          if (taken || ci === i) return;
          if (temp.clubs[1 - team] === i) temp.clubs[1 - team] = ci;
          temp.clubs[team] = i;
          showDraft();
        },
        'club',
      );
      b.style.setProperty('--club', c.color);
      b.insertAdjacentHTML('beforeend', crest(i));
      const cols = div(b, '');
      block('b', cols, c.name);
      block('small', cols, taken ? 'Player 1' : c.style);
      b.disabled = !!taken;
      b.setAttribute('aria-pressed', String(ci === i));
    });
    const deckBox = div(pane, 'deckbox');
    const blurb = div(deckBox, 'line');
    block('h2', blurb, 'Starting four');
    block('span', blurb, 'Tap a player to swap', 'sub');
    const pitch = div(deckBox, 'formation');
    pitch.innerHTML =
      '<svg viewBox="0 0 420 260" preserveAspectRatio="none" aria-hidden="true"><g stroke="currentColor" stroke-width="1.5" fill="none"><path d="M0 6H420M99 6v76h222V6M155 6v25h110V6M165 82c19 32 71 32 90 0M0 254h420M148 254a62 62 0 1 1 124 0"/><circle cx="210" cy="57" r="2"/></g></svg>';
    deck.forEach((id, i) => {
      const k = FTPlayers[id],
        tile = btn(pitch, '', () => swapSlot(i), 'starter');
      tile.dataset.slot = i;
      tile.setAttribute('aria-label', 'Swap ' + myRole[i] + ', ' + k.name);
      tile.style.setProperty('--club', club.color);
      const p = div(tile, 'face');
      portrait(p, k.id, ci);
      appendIcon(p, 'swap');
      block('b', tile, k.name);
      block('small', tile, myRole[i]);
    });
    const setup = div(pane, 'settings');
    const altered = deck.some((id, i) => id !== club.deck[i]);
    if (altered) {
      const hint = div(pick, 'line');
      para(hint, 'Custom lineup', 'teamhint');
      btn(
        hint,
        'Reset lineup',
        () => {
          temp.sets[ci] = club.deck.slice();
          showDraft();
        },
        'ghost reset',
      );
    } else para(pick, club.summary, 'teamhint');
    const opponent = clubs[temp.clubs[1 - team]];
    if (!local) {
      const vs = div(setup, 'line');
      block('b', vs, 'AI opponent', 'opplabel');
      const nextClub = btn(
        vs,
        '',
        () => {
          const available = clubs.map((_, i) => i).filter((i) => ci !== i && temp.clubs[1] !== i);
          temp.clubs[1] = available[0];
          showDraft();
        },
        'ghost opponent',
      );
      nextClub.setAttribute('aria-label', 'Switch AI opponent, currently ' + opponent.name);
      nextClub.insertAdjacentHTML('afterbegin', crest(temp.clubs[1]));
      block('span', nextClub, opponent.name);
      block('small', nextClub, 'Change');
      appendIcon(nextClub, 'swap');
      const levelsRow = div(setup, 'levels');
      levelsRow.setAttribute('role', 'group');
      levelsRow.setAttribute('aria-label', 'AI difficulty');
      levels.forEach((name, i) =>
        btn(levelsRow, name, () => {
          temp.difficulty = i;
          showDraft();
        }).setAttribute('aria-pressed', String(i === temp.difficulty)),
      );
      para(
        setup,
        [
          'The AI gives you more room and takes more risks.',
          'The AI tracks runs and presses loose touches.',
          'The AI closes space faster and finishes better.',
        ][temp.difficulty],
        'sub',
      );
    } else {
      para(
        setup,
        team
          ? 'Player 1 has ' + opponent.name + '. You defend first.'
          : 'Choose your team, then hand the device to Player 2.',
      );
    }
    const kick = btn(
      setup,
      local && !team ? 'Next · Player 2' : 'Kick off',
      () => {
        if (local && !team) {
          team = 1;
          return showDraft();
        }
        replaceGame(kickoff);
      },
      'primary kick',
    );
    appendIcon(kick, 'next');
    if (top) window.scrollTo(0, top);
    if (focusIndex >= 0)
      ui.querySelectorAll('.club, .opponent, .levels button')[focusIndex]?.focus({
        preventScroll: true,
      });
  }
  function fixtures(vary = false) {
    const roll = E.rng(chooseSeed()),
      order = [0, 1 + Math.floor(roll() * 2), 3 + Math.floor(roll() * 3)];
    // Pair identical situations on opposite flanks, but vary the opening
    // so a rematch doesn't always start with the same crossing opportunity.
    if (vary)
      for (let j = order.length - 1; j > 0; j--) {
        const k = Math.floor(roll() * (j + 1));
        [order[k], order[j]] = [order[j], order[k]];
      }
    return order.flatMap((id) => {
      const left = vary && roll() < 0.5;
      return [left, !left].map((mirror) => ({ id, mirror, seed: Math.floor(roll() * 4294967295) }));
    });
  }
  function kickoff() {
    game = {
      mode: temp.mode,
      quick: temp.mode === 'cpu',
      decks: [resolveDeck(0), resolveDeck(1)],
      clubs: temp.clubs.slice(),
      difficulty: temp.difficulty,
      score: [0, 0],
      results: [],
      round: 0,
      fixtures: fixtures(temp.mode === 'cpu'),
    };
    startAttack();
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
    s.clubs = game.clubs || [0, 1];
    if (quick()) s.live = true;
    delete game.staged;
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
    if (game.mode === 'cpu') s = { ...s, live: quick() };
    if (!quick() && game.staged && !s.away && !s.done) {
      const plan = RunPlay.plan(s);
      movement = { origin: game.frames.at(-1), plan, t: game.staged, stamp: 0 };
      s = { ...renderer.buildUp(s, plan, game.staged), live: false };
    }
    secret = null;
    resetView();
    show();
  }
  function persist() {
    if (fixture()) save('fixture', game.results.length === 6 ? null : game);
  }
  let currentAction = null,
    defenceChoice = null;
  function resetView() {
    active = s.owner;
    page = 'base';
    currentAction = null;
    defenceChoice = null;
    locked = false;
    secret = null;
  }
  function teamName(i) {
    return clubs[gameClub(i)].name;
  }
  function defending() {
    return (game.mode === 'cpu' && s.away) || (game.mode === 'local' && !secret);
  }
  function teamLabel(i) {
    if (game.mode === 'local') return localName(i);
    return i ? 'AI' : 'You';
  }
  function matchLabel(i) {
    return fixture() ? teamName(i) : [E.scenes[s.scene].team, E.scenes[s.scene].rival][i];
  }
  // The short view uses names, since shirt numbers aren't shown there.
  function quickRecap() {
    const info = MatchRead.recap(game.frames.at(-2), s);
    const names = (text) =>
      text.replace(/No\. (\d+)/g, (_, num) => {
        const i = no.indexOf(+num);
        return i >= 0 ? E.stat(s, i).name : s.away ? 'Your defender' : 'A defender';
      });
    return {
      attack: names(info.attack),
      defence: names(info.defence)
        .replace(/^A defender is tight to (.+)$/, '$1 is under pressure')
        .replace(/^A defender is closest to (.+)$/, 'A defender is near $1')
        .replace(/^A defender moved towards (.+)$/, 'A defender approached $1'),
    };
  }
  function board(current = s, playback = false) {
    const display = game.score.slice();
    if (playback) {
      display.fill(0);
      if (fixture())
        game.results.slice(0, game.round).forEach((r, i) => {
          if (r.res.score) display[i % 2]++;
        });
      if (current.fx?.outcome === 'goal') display[side()]++;
    }
    for (const [i, id] of ['red', 'blue'].entries()) {
      const b = $(id);
      b.replaceChildren();
      const c = gameClub(i);
      if (fixture()) b.insertAdjacentHTML('beforeend', crest(c));
      b.style.setProperty('--club', clubs[c].color);
      const t = div(b, 'teamname');
      block('small', t, teamLabel(i));
      block('b', t, matchLabel(i));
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
    const player = game.mode === 'local' ? teamLabel(defending() ? 1 - side() : side()) : 'You';
    $('phase').textContent = playback
      ? 'Replay'
      : s.done
        ? 'Attack over'
        : player +
          (defending()
            ? player === 'You'
              ? ' defend'
              : ' · Defend'
            : player === 'You'
              ? ' attack'
              : ' · Attack');
    if (quick() && !playback) {
      $('phase').textContent = s.done ? 'Attack over' : s.away ? teamName(1) + ' attack' : 'Your attack';
    }
    match.dataset.phase = defending() ? 'defence' : 'attack';
    teamline.replaceChildren();
    const c = gameClub(side());
    match.style.setProperty('--time-left', (current.clock / 30) * 100 + '%');
    match.style.setProperty('--home-ink', clubs[gameClub(0)].color);
    match.style.setProperty('--away-ink', clubs[gameClub(1)].color);
    if (quick() && !playback) {
      if (!current.done && !s.away) {
        const holder = E.stat(current, current.owner);
        const onBall = div(teamline, 'balltag active-player');
        portrait(onBall, holder.id, c);
        const name = div(onBall, 'who-now');
        block('small', name, 'On the ball');
        block('b', name, holder.name);
        if (movement && current.clock > 2) {
          const run = div(teamline, 'runner-read');
          const copy = div(run, 'who-now');
          block('small', copy, movement.plan.label);
          block('b', copy, E.stat(current, movement.plan.runner).name);
          appendIcon(run, 'run');
        } else {
          block(
            'span',
            teamline,
            current.turn ? quickRecap().defence : 'Look for a free teammate',
            'sub',
          );
        }
      }
    } else if (!current.done) {
      const tag = div(teamline, 'balltag');
      tag.style.setProperty('--club', clubs[c].color);
      appendIcon(tag, 'ball');
      block('b', tag, no[current.owner] + ' ' + E.stat(current, current.owner).name);
      block('span', tag, 'has the ball');
      block('small', teamline, fixture() ? teamName(side()) : matchLabel(side()), 'ballclub');
    } else if (playback || !fixture()) {
      block('b', teamline, matchLabel(side()) + ' · ' + current.fx.text);
      if (current.fx.signature) block('small', teamline, current.fx.signature, 'special');
    }
  }
  function profiles() {
    modal(matchLabel(side()) + ' attackers');
    for (const i of E.attackers) {
      const k = E.stat(s, i),
        r = div(body, 'who');
      portrait(r, k.id, gameClub(side()));
      const label = div(r, '', k.name + ' · ' + k.signature);
      block('small', label, E.roles[i]);
      para(
        body,
        k.description +
          ' Pace ' +
          k.pace +
          ' · Control ' +
          k.tech +
          ' · Pass ' +
          k.pass +
          ' · Shot ' +
          k.shot,
      );
    }
  }
  function guide() {
    if (!s.turn) {
      if (page === 'run')
        return active === 0
          ? 'Choose Near post. Send Valença on his run.'
          : 'Select Valença to send No. 9 towards the near post.';
      if (page === 'player' && active === 0)
        return 'Choose Run with Valença to move him without the ball.';
      if (page !== 'base') return 'Go back to Make a run to try the guided move.';
      return 'Choose Make a run. Use No. 9 to pull a defender away.';
    }
    if (s.last?.runner === 0 && s.owner === 3 && E.passes(s, 2).includes('cutback')) {
      if (page === 'pass')
        return active === 2
          ? 'Pick Cutback to play behind the defence.'
          : 'Select Rahal, No. 10, to receive the ball.';
      if (page === 'player' && active === 2) return 'Choose Pass to Rahal, then Cutback.';
      return 'Choose Pass and send a cutback to No. 10.';
    }
    if (s.owner === 2)
      return page === 'shot'
        ? 'Try Finesse and aim for the far post.'
        : 'Choose Shoot to finish with No. 10.';
    return 'Try a pass, dribble or shot. Only confirmed moves use time.';
  }
  function recap() {
    responses.replaceChildren();
    if (quick() || s.turn === 0 || page !== 'base' || (defending() && defenceChoice)) return;
    const info = MatchRead.recap(game.frames.at(-2), s);
    // Anchor the defender mentioned in the move recap to his position on the pitch.
    const n = Number(info.defence.match(/^No\. (\d+)/)?.[1]);
    const back = s.p.slice(4, 8).find((p) => p.n === n);
    if (back) {
      const tag = block('div', markers, '', 'opponent-tag back-number');
      block('span', tag, n);
      tag.dataset.index = s.p.indexOf(back);
      tag.setAttribute('aria-hidden', 'true');
      tag.style.setProperty('--club', clubs[gameClub(1 - side())].color);
      avoidCollisions();
    }
    for (const [i, txt] of [
      [side(), info.attack],
      [1 - side(), info.defence],
    ]) {
      const row = div(responses, 'event');
      const who = block('b', row, teamLabel(i));
      who.style.color = clubs[gameClub(i)].color;
      block('span', row, txt);
    }
  }
  function instruction() {
    const ctx = $('context');
    ctx.replaceChildren();
    if (quick() || s.done || page === 'handover') return;
    if (game.mode === 'train') {
      div(ctx, 'guide', guide());
      return;
    }
    if (!fixture()) {
      const scene = E.scenes[s.scene];
      div(ctx, 'guide', s.mission ? 'Tactic complete. Finish the move.' : scene.task);
      return;
    }
    if (defending() && !defenceChoice) div(ctx, 'guide', MatchRead.tell(s) + '.');
    else if (!s.turn && page === 'base' && !defending())
      div(ctx, 'guide', 'Only confirmed moves use time. Tap a teammate or choose an action.');
  }
  const hints = {
    feet: 'Play directly to the receiver.',
    through: 'Lead the runner into space.',
    driven: 'Hit a fast, firm pass.',
    lob: 'Lift the ball over a defender.',
    cross: 'Send the ball into the box.',
    cutback: 'Pull it back towards the middle.',
    near: 'Attack the post closest to the ball.',
    far: 'Run across goal to the far post.',
    drop: 'Come short for a pass.',
    in: 'Leave the wing and run inside.',
    burst: 'Run towards the defensive line.',
    wide: 'Stretch the defence out wide.',
    late: 'Arrive behind the first runner.',
    step: 'Feint to beat a pressing defender.',
    drive: 'Carry the ball straight ahead.',
    inside: 'Dribble towards the middle.',
    outside: 'Move towards the touchline.',
    shot: 'Strike hard and low.',
    finesse: 'Curl the shot around a defender.',
    chip: 'Lift the ball over a rushing keeper.',
  };
  const actionLabels = { pass: 'Pass', run: 'Make a run', carry: 'Dribble', shot: 'Shoot' };
  function choicesFor(type, i) {
    if (type === 'run') return E.runs(i);
    if (type === 'pass') return E.passes(s, i);
    return type === 'carry' ? ['drive', 'inside', 'outside', 'step'] : ['shot', 'finesse', 'chip'];
  }
  function openAction(type, i) {
    if (locked) return;
    const targeted = ['pass', 'run'].includes(type);
    active = targeted ? (i ?? E.attackers.find((n) => n !== s.owner)) : s.owner;
    page = type;
    const style = type === 'pass' ? 'feet' : choicesFor(type, active)[0];
    currentAction = { type, style };
    if (targeted) currentAction.i = active;
    if (type === 'shot') currentAction.aim = 'far';
    show();
  }
  function switchTo(i) {
    if (locked || s.done || defending() || page === 'handover') return;
    if (i === s.owner) return mainActions();
    if (page === 'pass' || page === 'run') return openAction(page, i);
    active = i;
    currentAction = null;
    page = 'player';
    show();
  }
  function mainActions() {
    active = s.owner;
    currentAction = null;
    defenceChoice = null;
    page = 'base';
    show();
  }
  function quickTarget(i) {
    const carrier = i === s.owner,
      off = !carrier && E.offside(s, i);
    const name = E.stat(s, i).name;
    const b =
      carrier || off
        ? block('div', markers, '', 'opponent-tag ' + (carrier ? 'has' : 'offside'))
        : btn(markers, '', () => playNow(QuickPlay.pass(s, i)), 'pass-target');
    const tag = block('span', b, off ? 'Offside' : name);
    if (carrier) appendIcon(tag, 'ball', true);
    if (!carrier && !off) b.setAttribute('aria-label', 'Pass to ' + name);
    b.dataset.index = i;
  }
  function label(i) {
    const p = s.p[i],
      k = E.stat(s, i),
      d = defending();
    const b = d
      ? block('div', markers, '', 'opponent-tag' + (s.owner === i ? ' has' : ''))
      : btn(
          markers,
          '',
          () => switchTo(i),
          (active === i ? 'chosen ' : '') + (i === s.owner ? 'has' : ''),
        );
    const t = block('span', b, p.n);
    if (i === s.owner) t.insertAdjacentHTML('afterbegin', icon('ball'));
    if (!d) b.setAttribute('aria-label', 'Select ' + k.name + ', number ' + p.n);
    b.dataset.index = i;
  }
  // Keep tap targets separate even when a runner cuts across the ball carrier.
  // A short stem connects any displaced number to the player it belongs to.
  function avoidCollisions() {
    const { width, height } = markers.getBoundingClientRect();
    if (!width || !s) return;
    const up = renderer.isPortrait();
    const scale = width / (up ? 600 : 800);
    const size = (p) => (0.745 + p.y * 0.00092) * 68 * scale;
    const used = [],
      boxes = [],
      people = s.p.map((p) => {
        const q = renderer.project(p);
        const h = up ? q.scale * 68 * scale : size(p);
        return { x: q.x * scale, y: q.y * scale - h * 0.48, w: 30 * scale, h: h * 0.92 };
      });
    const overlaps = (a, b, pad = 0) =>
      Math.abs(a.x - b.x) < (a.w + b.w) / 2 + pad && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + pad;
    for (const b of markers.querySelectorAll('[data-index]')) {
      b.hidden = false;
      const i = +b.dataset.index,
        p = s.p[i],
        def = i >= 4;
      const tag = b.querySelector('span');
      const point = people[i],
        r = tag.getBoundingClientRect();
      const dy = point.h / 2 + 5 + r.height / 2;
      const room = r.width / 2 + point.w / 2 + 6;
      const base = def || (quick() && up) ? 1 : -1;
      const options = [
        [0, dy * base],
        [-room, -6],
        [room, -6],
        [0, -dy * base],
      ];
      for (const dx of [25, 46, 64, 86, 108, 132])
        for (const side of [1, -1]) for (const y of [-dy, 0, dy]) options.push([side * dx, y]);
      if (quick()) {
        // Crowded penalty areas sometimes need a second row of name tags.
        for (const dy2 of [48, 68, 92]) {
          for (const dx of [0, 25, -25, 50, -50, 75, -75, 100, -100]) {
            options.push([dx, dy2], [dx, -dy2]);
          }
        }
      }
      let best = null;
      for (const [dx, y] of options) {
        const mark = { x: point.x + dx, y: point.y + y, w: r.width, h: r.height };
        if (
          mark.x < r.width / 2 + 1 ||
          mark.x > width - r.width / 2 - 1 ||
          mark.y < r.height / 2 + 1 ||
          mark.y > height - r.height / 2 - 1
        )
          continue;
        const tap = {
          x: point.x + dx,
          y:
            point.y +
            (quick()
              ? y - Math.sign(y) * Math.min(6, Math.abs(y) / 2)
              : Math.abs(y) > dy / 2
                ? y * 0.52
                : y),
          w: 44,
          h: 44,
        };
        if (!def && boxes.some((q) => overlaps(q, tap, 1))) continue;
        if (used.some((q) => overlaps(q, mark, 2))) continue;
        const crossesPlayer =
          quick() &&
          people.some((person, k) => {
            if (k === i) return false;
            const x = person.x - point.x,
              v = person.y - point.y;
            const f = (x * dx + v * y) / (dx * dx + y * y || 1);
            return (
              f > 0.08 &&
              f < 1 &&
              Math.abs(x - dx * f) < person.w * 0.72 &&
              Math.abs(v - y * f) < person.h * 0.48
            );
          });
        const cost =
          (crossesPlayer ? 110 : 0) +
          (b.previous && Math.hypot(b.previous.x - dx, b.previous.y - y) > 18 ? 13 : 0) +
          people.filter((q) => overlaps(q, mark, 1)).length * 130 +
          Math.abs(dx) +
          Math.abs(y) +
          (dx ? 10 : 0) +
          (y * base < 0 ? 15 : 0);
        if (!best || cost < best.cost) best = { tap, mark, cost };
      }
      if (!best) {
        b.hidden = true;
        continue;
      }
      const { tap, mark } = best;
      if (quick()) b.previous = { x: mark.x - point.x, y: mark.y - point.y };
      if (!def) boxes.push(tap);
      used.push(mark);
      b.style.left = tap.x + 'px';
      b.style.top = tap.y + 'px';
      tag.style.left = mark.x - tap.x + 22 + 'px';
      tag.style.top = mark.y - tap.y + 22 + 'px';
      const line = b.querySelector('i') || block('i', b);
      const dx = point.x - mark.x,
        dyLine = point.y - mark.y;
      line.style.left = tag.style.left;
      line.style.top = tag.style.top;
      line.style.width = Math.max(0, Math.hypot(dx, dyLine) - point.w / 2) + 'px';
      line.style.transform = 'rotate(' + Math.atan2(dyLine, dx) + 'rad)';
      line.hidden = Math.abs(dx) < 1 && Math.abs(dyLine) <= dy + 2;
      if (quick()) {
        // Keep the actual player clickable even if his tag needed to move.
        const spot = b.querySelector('u') || block('u', b);
        spot.style.left = 22 + point.x - tap.x + 'px';
        spot.style.top = 22 + point.y - tap.y + 'px';
      }
    }
  }
  new ResizeObserver(() => {
    if (!match.hidden) avoidCollisions();
  }).observe(canvas);
  function players() {
    lineup.replaceChildren();
    lineup.removeAttribute('aria-label');
    markers.replaceChildren();
    if (s.done || locked || page === 'handover') return;
    if (quick()) {
      if (!defending()) {
        for (const i of [...new Set([s.owner, ...E.attackers])]) quickTarget(i);
        avoidCollisions();
      }
      return;
    }
    for (const i of [...new Set([active, s.owner, ...E.attackers])]) label(i);
    avoidCollisions();
    if (defending() || !['base', 'run', 'pass'].includes(page)) return;
    const root = page === 'base';
    for (let i = 0; i < 4; i++) {
      if (!root && i === s.owner) continue;
      const k = E.stat(s, i),
        b = btn(lineup, '', () => switchTo(i), i === active ? 'selected' : '');
      portrait(b, k.id, gameClub(side()));
      const text = div(b, '');
      block('b', text, k.name);
      block('small', text, no[i] + ' · ' + (root && i === s.owner ? 'Ball' : myRole[i]));
      b.setAttribute(
        'aria-label',
        'Select ' + k.name + ', number ' + no[i] + (s.owner === i ? ', on the ball' : ''),
      );
      b.setAttribute('aria-pressed', String(active === i));
    }
  }
  function banner(t, gold = false) {
    const b = $('banner');
    b.hidden = !t;
    b.textContent = t;
    b.className = gold ? 'gold' : '';
  }
  function heading(label, back) {
    const r = div(pad, 'line heading');
    block('h2', r, label);
    if (back) backButton(r, back);
    return r;
  }
  function mainChoice(list, symbol, label, desc, fn) {
    const b = btn(list, '', fn, 'mainchoice');
    appendIcon(b, symbol);
    const text = div(b, '');
    block('b', text, label);
    block('small', text, desc);
    return b;
  }
  function sendButton(txt, fn, time) {
    const b = btn(pad, '', fn, 'primary confirm');
    b.id = 'commit';
    block('b', b, txt);
    if (time) block('span', b, time + 's');
    appendIcon(b, 'next');
    return b;
  }
  function attackUI() {
    if (page === 'handover') {
      heading('Pass to ' + teamName(side()));
      para(pad, 'Defence locked. Hand the device to ' + teamLabel(side()) + ' to attack.');
      btn(pad, 'Ready', mainActions, 'primary');
      return;
    }
    if (page === 'base') {
      const list = div(pad, 'actions mainmoves');
      for (const [type, ico, cap] of [
        ['pass', 'pass', 'Find a teammate'],
        ['run', 'run', 'Move a teammate'],
        ['carry', 'carry', 'Move with the ball'],
        ['shot', 'shoot', 'Pick your finish'],
      ]) {
        mainChoice(list, ico, actionLabels[type], cap, () => openAction(type));
      }
      return;
    }
    const k = E.stat(s, active);
    if (page === 'player') {
      heading(k.name + ' · No. ' + no[active], mainActions);
      rowButton(pad, 'pass', 'Pass to ' + k.name, 'Move the ball', () => openAction('pass', active));
      rowButton(pad, 'run', 'Run with ' + k.name, E.stat(s, s.owner).name + ' keeps the ball', () =>
        openAction('run', active),
      );
      return;
    }
    const a = currentAction,
      headingText =
        page === 'pass'
          ? 'Choose a receiver'
          : page === 'run'
            ? 'Choose a runner'
            : page === 'carry'
              ? 'Dribble with ' + k.name
              : 'Choose a shot';
    const title = heading(headingText, mainActions);
    if (page === 'pass' || page === 'run') {
      $('context').append(title);
      lineup.setAttribute('aria-label', headingText);
    }
    const opt = choicesFor(page, active);
    const group = div(pad, 'picks ' + (opt.length === 3 || opt.length === 6 ? 'three' : ''));
    for (const style of opt) {
      const b = btn(group, E.styles[style], () => {
        a.style = style;
        show();
      });
      b.setAttribute('aria-pressed', String(style === a.style));
    }
    if (page === 'shot') {
      block('b', pad, 'Aim', 'label');
      const aim = div(pad, 'picks three');
      for (const i of ['near', 'centre', 'far']) {
        btn(aim, i === 'centre' ? 'Centre' : E.styles[i], () => {
          a.aim = i;
          show();
        }).setAttribute('aria-pressed', String(a.aim === i));
      }
    }
    const offside = page === 'pass' && E.offside(s, active);
    const warning = offside
      ? k.name + ' is offside. Choose another receiver.'
      : E.cost(a) >= s.clock && page !== 'shot'
        ? 'This move uses the remaining time.'
        : null;
    para(pad, warning || hints[a.style], warning ? 'warning' : 'reason');
    const deliveries = {
      feet: 'Pass to',
      through: 'Through ball to',
      driven: 'Driven pass to',
      lob: 'Loft to',
      cutback: 'Cut back to',
      cross: 'Cross to',
    };
    const text =
      page === 'pass'
        ? deliveries[a.style] + ' ' + k.name
        : page === 'run'
          ? 'Send ' + k.name
          : page === 'carry'
            ? E.styles[a.style]
            : 'Shoot · ' + E.styles[a.style];
    sendButton(text, () => commit(a, secret || E.autoDef(s)), E.cost(a));
  }
  const defDesc = {
    hold: 'Keep the middle compact. Leaves room out wide.',
    track: 'Follow runners. A decoy can pull you out of shape.',
    press: 'Close the ball carrier. A quick pass can beat the press.',
    rush: 'Cut the angle. Watch for a chip over the keeper.',
  };
  function defendUI() {
    const local = game.mode === 'local';
    heading(local ? teamName(1 - side()) + ' · Defensive call' : 'Choose your defence');
    const group = div(pad, 'actions mainmoves');
    for (const [call, name] of Object.entries(E.tactics)) {
      const b = mainChoice(group, call, name, MatchRead.defence(s, call), () => {
        defenceChoice = call;
        show();
      });
      b.setAttribute('aria-pressed', String(defenceChoice === call));
    }
    if (defenceChoice) {
      para(pad, defDesc[defenceChoice], 'reason');
      sendButton(local ? 'Lock defence' : E.tactics[defenceChoice], () => {
        if (local) {
          secret = defenceChoice;
          defenceChoice = null;
          page = 'handover';
          show();
        } else commit(E.cpu(s), defenceChoice);
      });
    } else
      para(
        pad,
        local
          ? 'Choose secretly, then pass the device.'
          : 'Pick a tactic. The AI plays its move when you confirm.',
        'reason',
      );
  }
  function playNow(a) {
    if (!quick() || locked || s.done || defending() || view !== 'play') return;
    commit(a, E.autoDef(s));
  }
  function autoTurn() {
    clearTimeout(autoTimer);
    const frame = s,
      run = session;
    function step() {
      if (session !== run || frame !== s || !quick() || !s.away || s.done || locked || view !== 'play')
        return;
      if (dlg.open || document.hidden) {
        autoTimer = setTimeout(step, 180);
        return;
      }
      commit(E.cpu(s), QuickPlay.defend(s));
    }
    autoTimer = setTimeout(step, speed === 0 ? 125 : s.turn ? 480 / speed : 825 / speed);
  }
  function simpleUI() {
    if (defending()) {
      const strip = div(pad, 'auto-watch');
      block('h2', strip, 'Your team is defending');
      para(
        strip,
        s.turn ? quickRecap().attack + '.' : 'Watch the play. Your defenders move automatically.',
      );
      autoTurn();
      return;
    }
    const available = !!markers.querySelector('button:not([hidden])');
    const hint = block(
      'h2',
      pad,
      available ? 'Tap a teammate to pass' : 'Dribble or shoot',
      'pass-prompt',
    );
    const choices = div(pad, 'two-actions');
    const dribble = btn(choices, 'Dribble', () => playNow(QuickPlay.dribble(s)));
    appendIcon(dribble, 'carry', true);
    const shoot = btn(choices, 'Shoot', () => playNow(QuickPlay.shoot(s)), 'primary');
    appendIcon(shoot, 'shoot', true);
    if (s.clock <= 2) {
      hint.textContent = 'Last chance to shoot';
      dribble.disabled = true;
      for (const b of markers.querySelectorAll('button')) b.disabled = true;
    }
  }
  function show() {
    if (locked) return;
    clearTimeout(autoTimer);
    setCamera();
    const hide = page === 'handover';
    prepareRun();
    board();
    if (!movement || !quick()) renderer.draw(s, defending() || s.done || hide ? -1 : active);
    drawMove(target, s, null);
    if (!s.done && !hide) {
      if (currentAction) drawMove(target, s, currentAction);
      else if (defenceChoice) drawDefence(target, s, defenceChoice);
    }
    players();
    instruction();
    recap();
    pad.replaceChildren();
    pad.classList.remove('scored');
    banner('');
    match.dataset.page = s.done ? 'end' : defending() ? 'defend' : page;
    if (s.done) endUI();
    else if (quick()) {
      simpleUI();
      startRun();
    } else if (defending()) defendUI();
    else attackUI();
    // Bring the final action into reach on compact phones without losing the pitch.
    const bottom = pad.getBoundingClientRect().bottom;
    if (!quick() && bottom > innerHeight && innerWidth <= 530) {
      const delta = Math.min(bottom - innerHeight + 8, Math.max(0, canvas.getBoundingClientRect().top));
      if (delta > 0) window.scrollBy(0, delta);
    }
  }
  async function commit(a, call) {
    if (locked || s.done) return;
    const id = session,
      after = E.play(s, a, call);
    if (movement && movement.t > 0) after.fx.runIn = { ...movement.plan, t: movement.t, release: s.p };
    stopRun();
    delete game.staged;
    locked = true;
    markers.replaceChildren();
    drawMove(target, s, null);
    for (const el of [...pad.querySelectorAll('button'), ...lineup.children]) el.disabled = true;
    banner(
      quick()
        ? a.type === 'pass'
          ? 'Pass to ' + E.stat(s, a.i).name
          : a.type === 'shot'
            ? 'Shot'
            : a.type === 'carry'
              ? 'Dribble'
              : E.stat(s, a.i).name + ' runs'
        : after.fx.signature || E.styles[a.style],
      !quick() && !!after.fx.signature,
    );
    await renderer.animate({ ...s, atRelease: true }, after, speed);
    if (session !== id) return;
    s = after;
    if (game.mode === 'cpu') s.live = quick();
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
    modal(game.mode === 'cpu' && s.away ? 'AI attack review' : 'Decision review');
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
      const info = MatchRead.recap(game.frames[index], state);
      const line = div(body, 'playlog');
      block('b', line, teamLabel(side()) + ' · ' + info.attack);
      para(line, teamLabel(1 - side()) + ' · ' + E.tactics[state.fx.call] + ' · ' + info.defence);
    }
  }
  function endUI() {
    const r = E.report(s),
      mode = game.mode;
    if (quick()) {
      const box = div(pad, 'quick-result');
      const result = r.score ? (s.away ? teamName(1) + ' scored' : 'You scored!') : s.fx.text;
      block('h2', box, result, r.score ? 'goal-caption' : '');
      const info = quickRecap();
      const tip = {
        block: 'Try passing around the defender.',
        save: 'Try a different angle next time.',
        tackle: 'Pass before the defender reaches you.',
        interception: 'Look for a teammate with more space.',
        time: 'Get a shot away before the clock runs out.',
      };
      para(
        box,
        r.score
          ? info.attack + '.'
          : s.away
            ? info.defence + '.'
            : tip[s.fx.outcome] || info.defence + '.',
      );
      const row = div(pad, 'result-row');
      btn(row, 'Replay', () => replay(game.frames), 'ghost');
      const next = btn(
        row,
        game.round === 5 ? 'Full time' : 'Next attack · ' + (s.away ? 'You' : teamName(1)),
        () => {
          if (game.round === 5) return summary();
          game.round++;
          startAttack();
        },
        'primary',
      );
      appendIcon(next, 'next');
      return;
    }
    const result = fixture()
      ? s.fx.text
      : r.mission
        ? 'Objective complete'
        : r.score
          ? 'Goal · Tactic missed'
          : s.fx.text;
    if (r.score) pad.classList.add('scored');
    block('h2', pad, result);
    const hint =
      game.mode === 'cpu' && s.away
        ? (r.score ? 'The AI scored. ' : 'You stopped the AI. ') +
          E.tactics[s.fx.call] +
          ' was your last call.'
        : !fixture() && !s.mission && r.score
          ? E.scenes[s.scene].task
          : s.fx.detail;
    para(pad, hint);
    const group = div(pad, 'duo');
    btn(group, 'Replay', () => replay(game.frames));
    btn(
      group,
      game.mode === 'cpu' && s.away ? 'AI review · ' + r.total : 'IQ ' + r.total + ' · Review',
      details,
    );
    if (fixture()) {
      btn(
        pad,
        game.round === 5
          ? 'Full time'
          : 'Next attack · ' +
              (game.mode === 'cpu' ? (side() ? 'You attack' : 'You defend') : teamName(1 - side())),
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
    replaying = true;
    setCamera();
    locked = true;
    markers.replaceChildren();
    lineup.replaceChildren();
    $('context').replaceChildren();
    responses.replaceChildren();
    drawMove(target, s, null);
    pad.replaceChildren();
    const done = () => {
      session++;
      renderer.cancel();
      locked = false;
      replaying = false;
      if (returnToSummary) summary();
      else show();
    };
    heading('Replay');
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
  function replayList(list) {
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
  }
  function matchStats(end) {
    const stats = [0, 1].map((side) => {
      const actions = game.results
        .filter((_, i) => i % 2 === side)
        .flatMap((turn) => turn.frames.slice(1).map((f) => f.fx));
      const shots = actions.filter((f) => f.action.type === 'shot');
      const passes = actions.filter((f) => f.action.type === 'pass');
      return [
        shots.length,
        shots.filter((f) => ['save', 'goal'].includes(f.outcome)).length,
        passes.filter((f) => !f.outcome).length,
      ];
    });
    const chart = div(end, 'match-stats');
    for (const [i, title] of ['Shots', 'On target', 'Passes completed'].entries()) {
      const a = stats[0][i],
        b = stats[1][i];
      const row = div(chart, 'stat-pair');
      for (const [side, n] of [a, b].entries()) {
        if (side === 1) block('span', row, title);
        const stat = div(row, 'stat-team');
        block('b', stat, String(n));
        const bar = div(stat, 'stat-track');
        const fill = div(bar, '');
        fill.style.width = (n / Math.max(a, b, 1)) * 100 + '%';
        fill.style.background = clubs[gameClub(side)].color;
      }
    }
  }
  function summary() {
    change('summary');
    const [a, b] = game.score;
    if (quick()) {
      const end = div(ui, 'quick-summary');
      div(end, 'kicker', 'Full time');
      block('h1', end, a === b ? 'Draw' : a > b ? 'You win!' : teamName(1) + ' win');
      const result = div(end, 'tally', a + ' – ' + b);
      for (const i of [0, 1]) {
        const club = div(result, 'result-club');
        club.insertAdjacentHTML('beforeend', crest(gameClub(i)));
        block('small', club, teamName(i));
        if (!i) result.prepend(club);
      }
      matchStats(end);
      const row = div(end, 'duo');
      btn(row, 'Home', home);
      btn(
        row,
        'Rematch',
        () => {
          game.round = 0;
          game.results = [];
          game.score = [0, 0];
          game.fixtures = fixtures(true);
          startAttack();
        },
        'primary',
      );
      const replays = block('details', end, '', 'review-list');
      block('summary', replays, 'Watch replays');
      const list = div(replays, 'grid');
      replayList(list);
      return;
    }
    title(ui, 'Full time', a === b ? 'Honours even' : teamName(a > b ? 0 : 1) + ' win');
    div(ui, 'tally', teamName(0) + '  ' + a + ' – ' + b + '  ' + teamName(1));
    for (let j = 0; j < 2; j++) {
      const list = game.results.filter((_, i) => i % 2 === j);
      stat(
        ui,
        teamName(j) + ' · Attacking IQ',
        Math.round(list.reduce((v, r) => v + r.res.total, 0) / list.length) + ' / 100',
      );
    }
    const list = div(ui, 'grid');
    replayList(list);
    const row = div(ui, 'row');
    btn(row, 'New match', () => draft(game.mode), 'primary');
    btn(row, 'Home', home);
  }

  home();
})();
