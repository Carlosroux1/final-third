// Paint small pixel-art frames once. A bounded cache keeps the running cycles
// cheap on phones even when all nine players change direction.
function footballer(ctx, x, y, scale, team, num, dir, pose, phase, portrait) {
  const keyFrame =
    pose === 'run'
      ? Math.round((phase * 8) / Math.PI) % 16
      : Math.round(Math.min(1, Math.max(0, phase || 0)) * 12);
  const cache = footballer.frames || (footballer.frames = new Map());
  const key = [team, num, dir, pose, keyFrame, portrait].join(':');
  let tile = cache.get(key);
  if (!tile) {
    tile = document.createElement('canvas');
    tile.width = 64;
    tile.height = 48;
    const c = tile.getContext('2d');
    c.translate(32, 39);
    const frame = pose === 'run' ? (keyFrame * Math.PI) / 8 : keyFrame / 12;
    paint(c, frame);
    // 384 uncompressed tiles take 4.5 MiB before browser overhead.
    if (cache.size >= 384) cache.delete(cache.keys().next().value);
    cache.set(key, tile);
  }
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(dir < 0 ? -1 : 1, 1);
  ctx.imageSmoothingEnabled = false;
  const z = scale * 2;
  ctx.drawImage(tile, -32 * z, -39 * z, 64 * z, 48 * z);
  ctx.restore();

  function paint(c, frame) {
    const R = Math.round,
      min = Math.min,
      max = Math.max;
    const home = team === 'home' || team === 'violet',
      gk = team === 'keeper';
    const id = portrait ?? (+num || 1) + (home ? 0 : gk ? 5 : 3);
    const run = pose === 'run',
      dive = pose === 'dive' ? frame : 0;
    const p = run ? Math.sin(frame) : 0;
    const stroke = pose === 'kick' ? frame : 0;
    const wind = stroke < 1 / 3 ? Math.sin(stroke * Math.PI * 3) : 0;
    const kick = stroke < 1 / 3 ? 0 : Math.sin((stroke - 1 / 3) * 1.5 * Math.PI);
    const follow = stroke <= 0.5 ? 0 : Math.sin((stroke - 0.5) * 2 * Math.PI);
    const celebrate = pose === 'cheer' ? frame : 0;
    const ink = '#101729',
      white = '#fffcf4';
    const red =
      team === 'violet'
        ? ['#57259b', '#8732ce', '#bb68ff', '#ecbaff']
        : ['#9d143b', '#e31d3b', '#ff4650', '#ff8f7d'];
    const navy = ['#121a40', '#1e3162', '#314e84', '#6283ae'];
    const snow = ['#829cae', '#d2e3e8', white, white];
    const gold = ['#c26113', '#ffad11', '#ffdc35', '#fff38b'];
    const shirt = home ? red : gk ? gold : navy;
    const trim = home ? snow : shirt;
    const shorts = home ? snow : navy;
    const look =
      portrait != null && typeof globalThis.ftLook === 'function' ? globalThis.ftLook(portrait) : null;
    const skin =
      look?.skin ||
      [
        ['#603133', '#9d5040', '#cd7854', '#ec9e6b'],
        ['#a65949', '#e69668', '#ffbe8a', '#ffe2a9'],
        ['#422330', '#744039', '#a2563d', '#d68158'],
        ['#834037', '#be6947', '#ef975e', '#ffc78e'],
        ['#a65f50', '#e48d72', '#ffb98d', '#ffdfaa'],
      ][id % 5];
    const hair =
      look?.hair ||
      (id % 5 === 4
        ? ['#743b24', '#be712f', '#f4b54a']
        : id % 5 === 1
          ? ['#391c21', '#623329', '#93523a']
          : ['#181323', '#342430', '#594047']);

    function box(a, b, w, h, color) {
      c.fillStyle = color;
      c.fillRect(R(a), R(b), w, h);
    }
    function bar(a, b, u, v, w, color) {
      const n = max(1, R(max(Math.abs(u - a), Math.abs(v - b))));
      const d = (w - 1) >> 1;
      for (let i = 0; i <= n; i++)
        box(a + ((u - a) * i) / n - d, b + ((v - b) * i) / n - d, w, w, color);
    }
    if (dive) {
      c.translate(R(-3 * dive), R(-12 + 2 * dive));
      c.rotate((dive * Math.PI) / 2);
      c.translate(0, 12);
    }
    const bob = run ? -R(1.5 * Math.abs(p)) : 0;
    const S = R((run ? 2 : gk ? 1 : 0) - 2 * kick + wind - 2 * dive);
    c.translate(0, bob);

    function leg(far) {
      const side = far ? 1 : -1,
        a = side * 2,
        b = -12;
      const swing = side * p;
      const lift = run ? max(0, side * Math.cos(frame)) : 0;
      const shot = far ? kick : 0;
      const u = R(
        a + 1 + side * (gk ? 2 : 1) + swing * 3 + lift * 1.5 + shot * 2 - (far ? 4 * wind : 0),
      );
      const v = R(-8 - 2 * max(0, swing) - lift - 3 * shot);
      const t = R(side * (gk ? 5 : 4) + swing * 4 - 4 * lift + shot * 7 - (far ? 9 * wind : kick));
      const j = R(
        -2 -
          5 * lift -
          3 * shot -
          (far ? 7 * follow + 4 * wind : 0) -
          2 * dive * side -
          min(0, bob) * (1 - lift),
      );
      bar(a, b, u, v, 4, ink);
      bar(u, v, t, j, 4, ink);
      bar(a, b, u, v, 2, skin[far ? 1 : 2]);
      bar(u, v + 1, t, j, 2, shirt[far ? 1 : 2]);
      box(u, v + 1, 2, 1, home ? white : gk ? gold[3] : red[2]);
      box(u, v - 1, 1, 1, skin[3]);
      bar(a, b, u, v - 2, 3, shorts[far ? 1 : 2]);
      box(a - 1, -11, 1, 2, home ? red[1] : navy[3]);
      const shoe = gk ? white : id % 2 ? '#c7ff41' : '#ff7853';
      box(t - 1, j - 1, 4, 3, ink);
      box(t + 2, j, 2, 2, ink);
      box(t, j, 3, 1, shoe);
      box(t - 1, j, 1, 1, white);
    }
    function arm(far) {
      const side = far ? 1 : -1,
        ax = S + side * 4,
        ay = -21,
        shift = -side * p;
      const ex = R(ax + side * (1 + (gk ? 2 : 0)) + shift * 3 + side * 3 * kick + 2 * side * celebrate);
      const ey = R(ay + 4 - Math.abs(p) - kick * 2 - 10 * dive - 8 * celebrate);
      const wx = R(
        ex + (run ? 3 : 1) + shift * 2 + side * 2 * kick - 3 * side * dive + side * celebrate,
      );
      const wy = R(
        ey + (gk ? 2 : 3) - 4 * Math.abs(p) - shift * 2 - 2 * kick - 8 * dive - 7 * celebrate,
      );
      bar(ax, ay, ex, ey, 4, ink);
      bar(ex, ey, wx, wy, 3, ink);
      bar(ex, ey, wx, wy, 1, gk ? gold[2] : skin[2]);
      bar(ex - 1, ey, wx - 1, wy, 1, gk ? gold[0] : skin[1]);
      bar(ax, ay, (ax + ex) / 2, (ay + ey) / 2, 3, trim[far ? 1 : 2]);
      box(ax - 1, ay - 1, 3, 1, trim[3]);
      box(ex, ey, 1, 1, gk ? white : skin[3]);
      if (gk) {
        box(wx - 2, wy - 2, 5, 5, ink);
        box(wx - 1, wy - 1, 3, 3, white);
        box(wx - 1, wy - 1, 3, 1, '#4bd6da');
        box(wx + 2, wy, 1, 1, white);
      } else {
        box(wx - 1, wy, 2, 2, skin[2]);
        box(wx, wy, 1, 1, skin[3]);
        if (id % 2 === 0) box(wx - 1, wy - 1, 2, 1, white);
      }
    }
    // Draw the far limbs underneath the shirt and then the near shoulder.
    leg(true);
    leg(false);
    arm(true);
    box(-4, -14, 9, 4, ink);
    box(-3, -14, 7, 3, shorts[1]);
    box(-2, -13, 6, 2, shorts[2]);
    box(0, -12, 1, 2, shorts[0]);
    for (let i = 0; i < 10; i++) {
      const a = R(S * (1 - i / 9)),
        b = -23 + i,
        w = i < 2 ? 3 : i < 5 ? 4 : 3;
      box(a - w - 1, b, 2 * w + 3, 1, ink);
      box(a - w, b, 2 * w + 1, 1, shirt[1]);
      box(a - w, b, 1, 1, shirt[0]);
      box(a + w - 1, b, 2, 1, shirt[2]);
      if (!home && !gk) {
        box(a, b, 2, 1, red[1]);
        box(a + 2, b, 1, 1, white);
      }
    }
    box(-3, -14, 7, 1, shirt[0]);
    box(S - 2, -23, 5, 1, home ? white : shirt[3]);
    box(S, -24, 3, 2, skin[1]);
    box(S + 1, -22, 1, 1, skin[2]);
    arm(false);

    // Each glyph is a 3x5 bit mask. Reverse its pixels before mirroring the kit.
    const digits = [31599, 11415, 29671, 29647, 23497, 31183, 31215, 29257, 31727, 31695];
    const text = String(num || 1).slice(-2),
      left = R(S / 2) + (text.length === 1 ? -1 : -3);
    for (let i = 0; i < text.length; i++) {
      const glyph = digits[+text[i]] || 0;
      for (let l = 0; l < 15; l++) {
        if (!(glyph & (1 << (14 - l)))) continue;
        const dx = i * 4 + (l % 3);
        box(
          left + (dir < 0 ? text.length * 4 - 2 - dx : dx),
          -20 + Math.floor(l / 3),
          1,
          1,
          gk ? ink : white,
        );
      }
    }
    c.translate(S + 1, -29);
    box(-4, -2, 8, 6, ink);
    box(-3, 3, 6, 2, ink);
    box(-3, -3, 6, 7, skin[1]);
    box(-1, -2, 4, 6, skin[2]);
    box(2, -1, 1, 3, skin[3]);
    box(3, 1, 1, 1, skin[2]);
    box(-4, 0, 2, 2, skin[1]);
    box(-3, 0, 1, 1, skin[3]);
    box(1, -1, 2, 1, hair[0]);
    box(1, 0, 2, 1, white);
    box(2, 0, 1, 1, ink);
    box(1, 2, 2, 1, skin[0]);
    box(1, 3, 1, 1, skin[3]);
    if (portrait == null ? id % 3 === 0 : [5, 6, 8, 11].includes(id)) {
      box(-2, 2, 2, 2, hair[1]);
      box(-1, 3, 4, 1, hair[0]);
      box(0, 3, 2, 1, hair[1]);
    }
    box(-4, -3, 7, 2, hair[0]);
    box(-4, -2, 3, 2, hair[0]);
    box(-3, -4, 5, 1, hair[1]);
    if (portrait != null) {
      // Keep the pitch sprites recognisable against their draft portraits.
      const [dark, mid, sheen, high] = hair;
      if ([0, 6, 8].includes(id)) {
        const top = id === 0 ? -4 : -5;
        box(-4, top, 8, -2 - top, mid);
        for (const dx of [-4, -1, 2]) {
          box(dx, top - 1, 2, 2, dark);
          box(dx + 1, top, 1, 1, sheen);
          box(dx, -3, 1, 1, dark);
        }
        if (id !== 0) box(-5, -4, 2, 3, dark);
        if (id === 8) box(0, -5, 2, 1, high);
      } else if (id === 1 || id === 10) {
        box(-4, -3, 3, 3, ink);
        box(-3, -5, 7, 2, sheen);
        box(-2, -5, 6, 1, high);
        if (id === 10) {
          box(-4, -5, 2, 2, sheen);
          for (const dx of [-4, -2, 1, 3]) box(dx, -6, 1, 1, high);
          box(-1, -3, 3, 1, sheen);
        }
      } else if (id === 2 || id === 7) {
        box(-4, -4, 8, 2, mid);
        box(-2, -5, 6, 1, sheen);
        box(-1, -5, 2, 1, high);
        box(-4, -3, 2, 2, dark);
        if (id === 7) {
          box(2, -3, 2, 2, mid);
          box(0, -4, 2, 1, white);
          box(1, -3, 1, 1, white);
        }
      } else if (id === 3 || id === 4) {
        box(-4, -4, 6, 1, mid);
        box(-3, -5, 4, 1, sheen);
        box(-5, -2, 2, 5, dark);
        box(-6, -1, 1, 4, mid);
        box(-4, -2, 7, 1, id === 3 ? red[2] : white);
        if (id === 3) {
          box(-7, -1, 3, 1, red[2]);
          box(-8, 0, 2, 1, red[1]);
        } else {
          box(-6, -3, 2, 3, dark);
          box(-7, -2, 1, 4, mid);
          box(-7, 2, 1, 1, gold[2]);
          box(-5, 3, 1, 1, gold[2]);
        }
      } else if (id === 5) {
        box(-4, -2, 2, 2, skin[0]);
        box(-3, -4, 5, 1, dark);
        box(-1, -4, 3, 1, mid);
      } else if (id === 9) {
        box(-4, -4, 7, 2, dark);
        for (const dx of [-4, -2, 0, 2]) {
          box(dx, -4, 1, 2, sheen);
          box(dx + 1, -5, 1, 1, mid);
        }
        box(-5, -2, 1, 5, mid);
      } else if (id === 11) {
        box(-4, -4, 6, 1, mid);
        box(-6, -5, 3, 3, dark);
        box(-6, -5, 2, 1, sheen);
        box(-4, -3, 1, 2, red[2]);
      }
    } else if (id % 4 === 0) {
      box(-3, -5, 6, 2, hair[0]);
      box(-1, -5, 4, 1, hair[2]);
      box(-2, -4, 4, 1, hair[1]);
      box(-4, -2, 2, 2, hair[1]);
    } else if (id % 4 === 1) {
      box(-4, -4, 8, 2, hair[0]);
      box(-3, -5, 5, 1, hair[1]);
      box(-5, -3, 2, 2, hair[1]);
      box(-2, -4, 5, 1, hair[2]);
      box(0, -3, 3, 1, hair[1]);
      box(-2, -2, 2, 2, hair[1]);
    } else if (id % 4 === 2) {
      box(-4, -3, 7, 1, hair[1]);
      box(-2, -4, 4, 1, hair[2]);
      box(-4, -1, 2, 1, skin[0]);
    } else {
      box(-5, -3, 8, 2, hair[0]);
      box(-3, -5, 6, 2, hair[0]);
      box(-4, -4, 3, 1, hair[2]);
      box(0, -5, 2, 1, hair[2]);
      box(-5, -2, 1, 3, hair[1]);
      box(-3, -3, 4, 1, hair[1]);
    }
  }
}
