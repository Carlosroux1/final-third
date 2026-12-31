// Render once per lighting change. Match positions use this same 800 x 444 space.
function stadium(ctx, lighting = 'night') {
  const c = ctx,
    night = lighting !== 'day' && lighting !== 'sunset',
    dusk = lighting === 'sunset';
  const round = Math.round,
    PI = Math.PI;
  let seed = 8177;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const pick = (a) => a[Math.floor(rand() * a.length)];
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function grad(x, y, X, Y, ...colors) {
    const g = c.createLinearGradient(x, y, X, Y);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function light(x, y, w, h, color) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    rect(-1, -1, 2, 2, g);
    c.restore();
  }
  function path(points, color, width) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let n = 2; n < points.length; n += 2) c.lineTo(points[n], points[n + 1]);
    if (width) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  function oval(x, y, w, h, color) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, PI * 2);
    c.fill();
  }

  c.save();
  // Four banks of supporters, with staggered rows, stairs and a visiting section.
  const skin = [
    ['#6e383a', '#af6047'],
    ['#b66043', '#e79566'],
    ['#cf8058', '#ffd29a'],
    ['#8b4940', '#d98458'],
  ];
  const red = ['#8c1a32', '#e42c40', '#ff6856'],
    blue = ['#122442', '#244b85', '#457ec7'],
    cream = ['#64829f', '#c4ccda', '#fcf1d6'],
    black = ['#11182d', '#25334b', '#344665'];
  const stairs = [116, 333, 519, 730];
  rect(0, 0, 800, 69, '#091428');
  for (const x of stairs) {
    for (let step = 0; step < 8; step++) {
      const y = step * 8;
      rect(x - 11, y, 22, 6, '#334358');
      rect(x - 11, y, 22, 2, '#788793');
    }
    rect(x - 1, 0, 2, 64, '#142331');
    rect(x, 0, 1, 64, '#81939e');
  }
  for (let row = 0; row < 4; row++) {
    const y = [0, 11, 28, 49][row],
      spacing = [8, 8, 14, 16][row];
    const scale = [1, 1, 2, 2][row],
      top = y - (row < 2 ? 0 : 8);
    for (let x = -5 + (row % 2) * 7; x < 806; x += spacing) {
      if (stairs.some((col) => Math.abs(x - col) < 14)) continue;
      const home = x < 519;
      const team = home ? red : blue;
      const shirt = pick([team, team, team, home ? cream : blue, black, cream, black]);
      const face = pick(skin),
        hair = pick(['#161226', '#452633', '#161b2a', '#8c5035', '#ce8750']);
      const t = top + pick([-2, -1, 0, 1, 2]);
      const b = (i, j, w, h, col) => rect(x + i * scale, t + j * scale, w * scale, h * scale, col);
      // Back of seat, shoulders, collar and scarf
      b(-4, 3, 8, 10, '#08172a');
      b(-3, 5, 6, 8, shirt[0]);
      b(-2, 5, 5, 6, shirt[1]);
      b(1, 5, 2, 1, shirt[2]);
      b(-1, 4, 2, 2, face[0]);
      if (rand() < 0.3) {
        b(-3, 5, 6, 1, cream[2]);
        b(1, 5, 1, 4, team[1]);
        b(1, 7, 1, 1, cream[2]);
      }
      // Head, hair, team cap
      b(-2, 0, 4, 4, '#111326');
      b(-2, 1, 4, 3, face[0]);
      b(-1, 1, 3, 3, face[1]);
      b(-1, 4, 2, 1, face[0]);
      b(-2, 0, 4, 1, hair);
      b(-2, 1, 1, 1, hair);
      b(-1, -1, 3, 1, hair);
      b(1, 2, 1, 1, face[0]);
      if (rand() < 0.2) {
        b(-2, -1, 4, 2, team[1]);
        b(0, 0, 3, 1, cream[1]);
      }
      // Supporting gestures
      const scarf = rand() < 0.085 && row > 0;
      for (const side of [-1, 1]) {
        const arm = scarf || rand() < 0.29,
          edge = side < 0 ? -4 : 3;
        if (arm) {
          b(edge, 3, 1, 4, shirt[1]);
          b(edge, 1, 1, 2, face[0]);
          b(edge, scarf ? -2 : 0, 1, scarf ? 4 : 2, face[1]);
        } else b(edge, 6, 1, 3, shirt[1]);
      }
      if (scarf) {
        b(-5, -4, 10, 2, team[1]);
        b(-5, -4, 2, 2, cream[2]);
        b(3, -4, 2, 2, cream[2]);
        b(-1, -4, 2, 1, cream[2]);
      }
    }
    if (row < 3) rect(0, 0, 800, y + 16, '#0720432a');
  }
  rect(0, 0, 800, 65, grad(0, 0, 0, 65, '#06172c6b', '#001e3335', '#020e245e'));

  function flag(x, y, length, col, type) {
    const h = Math.floor(length * 0.55);
    path([x - 6, 61, x, y - 1], '#0b1e33', 3);
    path([x - 5, 61, x + 1, y - 1], '#b6a8a0', 1);
    for (let i = 0; i < length; i += 2) {
      const u = i / length,
        wave = Math.sin(u * PI * 2.1);
      const xx = x + i,
        yy = y + 2 * round(1.6 * wave + u);
      rect(xx, yy, 2, h, col[1]);
      if (type === 0) rect(xx, yy + Math.floor(h / 3), 2, Math.floor(h / 3), '#fef1dd');
      if (type === 1) {
        for (let j = 0; j < 4; j++)
          if ((j + Math.floor(u * 6)) % 2 === 0) rect(xx, yy + j * 5, 2, 5, '#fbe8e2');
      }
      if (type === 2) {
        rect(xx, yy + 4, 2, h - 8, '#f6e9db');
        rect(xx, yy + 6, 2, h - 12, '#d02541');
      }
      rect(xx, yy, 2, 1, '#fff6dd78');
      rect(xx, yy + h - 2, 2, 2, '#30193147');
      if (u > 0.31 && u < 0.66) rect(xx, yy, 2, h, '#07112942');
      if (u > 0.75) rect(xx, yy, 2, h, '#ffeabc1d');
    }
  }
  flag(37, 18, 36, red, 1);
  flag(213, 12, 44, red, 0);
  flag(443, 23, 28, red, 0);
  flag(556, 12, 40, blue, 2);
  flag(764, 25, 34, blue, 0);
  rect(0, 0, 800, 64, night ? '#0718313c' : dusk ? '#75374832' : '#c6edff0a');
  rect(0, 0, 800, 6, '#0e2031');
  for (const x of [116, 333, 519, 730]) {
    rect(x - 38, 0, 76, 9, '#132438');
    rect(x - 37, 8, 74, 2, '#304663');
    if (night) light(x, 0, 93, 72, '#75d7ff95');
    for (let i = -4; i <= 4; i++) {
      rect(x + i * 8 - 3, 0, 6, 7, night ? '#73caff' : '#5c7b94');
      rect(x + i * 8 - 3, 1, 6, 4, night ? '#fbffff' : '#a0bac3');
    }
    if (night) light(x, 4, 64, 17, '#c6ffff7a');
  }
  for (let i = 0; i < 13; i++) {
    const x = round(rand() * 800),
      y = round(rand() * 41 + 12);
    if (!night && i > 2) continue;
    rect(x - 3, y, 8, 2, '#aaf5ff73');
    rect(x, y - 3, 2, 8, '#aaf5ff73');
    rect(x, y, 2, 2, '#f5ffff');
    light(x, y, 9, 9, '#bdedff6a');
  }
  // Front rail and LED boards. Hand-drawn block letters render identically on phones and desktop.
  rect(0, 57, 800, 10, '#102237');
  rect(0, 57, 800, 2, '#617688');
  for (let x = 4; x < 800; x += 25) rect(x, 58, 3, 7, '#364960');
  rect(0, 64, 800, 2, '#648192');
  rect(0, 66, 800, 22, grad(0, 66, 0, 88, '#08283a', '#0a1728', '#0d2c40'));
  const letters = {
    F: [31, 16, 16, 30, 16, 16, 16],
    I: [7, 2, 2, 2, 2, 2, 7],
    N: [17, 25, 25, 21, 19, 19, 17],
    A: [14, 17, 17, 31, 17, 17, 17],
    L: [16, 16, 16, 16, 16, 16, 31],
    T: [31, 4, 4, 4, 4, 4, 4],
    H: [17, 17, 17, 31, 17, 17, 17],
    R: [30, 17, 17, 30, 20, 18, 17],
    D: [30, 17, 17, 17, 17, 17, 30],
  };
  function board(x) {
    let secondWord = false;
    for (const ch of 'FINAL THIRD') {
      if (ch === ' ') {
        x += 5;
        secondWord = true;
        continue;
      }
      const w = ch === 'I' ? 3 : 5;
      const color = secondWord ? '#62efd3' : '#e8fff6';
      for (let j = 0; j < 7; j++)
        for (let i = 0; i < w; i++)
          if (letters[ch][j] & (1 << (w - i - 1)))
            rect(x + i * 2 + Math.floor((7 - j) / 3), 70 + j * 2, 2, 2, color);
      x += w * 2 + 2;
    }
    for (let i = 0; i < 3; i++) {
      const a = x + 11 + i * 8;
      path([a + 6, 70, a + 12, 70, a + 6, 84, a, 84], ['#146577', '#219f9d', '#5ff1cf'][i]);
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = i * 164;
    board(x + 8);
    rect(x, 66, 2, 22, '#051826');
  }
  // Keep a clear gap around the corner post.
  rect(656, 66, 53, 22, '#0b2639');
  rect(656, 66, 2, 22, '#051826');
  rect(709, 66, 2, 22, '#051826');
  for (let k = 0; k < 7; k++) {
    const x = 718 + 11 * k;
    path(
      [x, 70, x + 6, 70, x + 12, 77, x + 6, 84, x, 84, x + 6, 77],
      ['#1d5366', '#1e7480', '#1c9091', '#2aaea7', '#36c1b4', '#4fdbc6', '#65f8d5'][k],
    );
  }
  for (let y = 67; y < 88; y += 3) rect(0, y, 800, 1, '#06112732');
  rect(0, 87, 800, 2, '#30545f');
  rect(0, 89, 800, 5, '#071a2a');

  // Perspective mowing stripes and quiet two-tone turf grain.
  const gx = (y) => 682 + ((y - 94) * 54) / 350;
  const stripe = (i, y) => gx(y) - i * (65 + (y - 94) * 0.0305);
  const turf = night
    ? ['#13735d', '#178d5e', '#1b945e', '#158456', '#11624d']
    : dusk
      ? ['#48623e', '#609044', '#469047', '#2c8050', '#1a594d']
      : ['#26733e', '#3c9b50', '#42a950', '#30934c', '#207840'];
  rect(0, 94, 800, 350, grad(0, 94, 0, 444, ...turf));
  for (let i = -3; i < 13; i += 2) {
    path(
      [stripe(i, 94), 94, stripe(i + 1, 94), 94, stripe(i + 1, 444), 444, stripe(i, 444), 444],
      '#cfff9519',
    );
  }
  light(403, 273, 487, 247, night ? '#39e89c1e' : dusk ? '#ffd86832' : '#a3fe6926');
  rect(0, 94, 800, 350, grad(0, 0, 800, 0, '#08283729', '#16392d00', '#01332900', '#0b283422'));
  if (!night) {
    const tint = dusk ? '#18274940' : '#06385125';
    path([0, 94, 800, 94, 800, 108, dusk ? 416 : 321, 129, 0, dusk ? 234 : 175], tint);
    path([0, 444, 800, 444, 800, dusk ? 330 : 378, 480, 423, 0, 429], tint);
    if (dusk) {
      light(4, 75, 520, 319, '#ffab4f63');
      rect(0, 0, 800, 444, grad(0, 0, 800, 444, '#ffbe5c19', '#973c2600', '#301c581f'));
    }
  }
  path([gx(99), 99, 800, 99, 800, 444, 736, 444], '#0b37292e');
  rect(0, 94, 800, 18, grad(0, 94, 0, 112, '#031828b8', '#03182812', '#03182800'));
  for (let i = 0; i < 12300; i++) {
    const x = Math.floor(rand() * 400) * 2,
      y = 94 + Math.floor(rand() * 175) * 2;
    rect(x, y, rand() < 0.74 ? 2 : 4, rand() < 0.64 ? 1 : 2, rand() < 0.58 ? '#0a283916' : '#e3f29e17');
  }
  // Slightly worn patches along the goal line and at the penalty spot.
  for (const [x, y, w, h, n] of [
    [686, 274, 42, 52, 300],
    [520, 274, 13, 8, 32],
    [425, 270, 70, 88, 80],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = rand() * 2 * PI,
        d = rand();
      rect(
        round(x + Math.cos(a) * d * w),
        round(y + Math.sin(a) * d * h),
        pick([2, 3, 4]),
        pick([1, 2]),
        pick(['#bbb75c28', '#8b713626', '#042f3017']),
      );
    }
  }

  const chalk = night ? '#e9ffe5dc' : '#fffcecde';
  c.lineJoin = 'round';
  path([0, 99, gx(99), 99, 736, 444], chalk, 2.5);
  path([gx(120), 120, 420, 120, 430, 428, gx(428), 428], chalk, 2.5);
  path([gx(197), 197, 610, 197, 628, 351, gx(351), 351], chalk, 2.5);
  // Clip the D to the actual sloped 18-yard line rather than rounding both endpoint angles.
  c.save();
  c.beginPath();
  c.moveTo(0, 120);
  c.lineTo(420, 120);
  c.lineTo(430, 428);
  c.lineTo(0, 428);
  c.closePath();
  c.clip();
  c.strokeStyle = chalk;
  c.lineWidth = 2.5;
  c.beginPath();
  c.ellipse(520, 274, 152, 79, 0, 0, 2 * PI);
  c.stroke();
  c.restore();
  oval(520, 274, 4.1, 2.6, chalk);
  c.strokeStyle = chalk;
  c.lineWidth = 2.5;
  c.beginPath();
  c.ellipse(gx(99), 99, 15, 8, 0, PI * 0.474, PI);
  c.stroke();
  path([gx(99), 99, 697, 100], '#02212e55', 2);
  rect(681, 69, 4, 30, '#112332');
  rect(682, 69, 2, 30, '#fffde2');
  path([684, 69, 702, 73, 684, 80], '#ff521d');
  path([684, 69, 696, 72, 684, 76], '#ffc238');

  // The goal mouth runs between (704,237) and (716,311). Mesh recedes behind it.
  const dx = night ? 14 : dusk ? 30 : 20,
    dy = night ? 10 : dusk ? 16 : 13;
  const shade = night ? '#082a3948' : '#08263960';
  path(
    [704, 237, 751, 237, 751 + dx, 237 + dy, 763 + dx, 311 + dy, 716 + dx, 311 + dy, 716, 311],
    shade,
  );
  path([704, 237, 704 + dx, 237 + dy, 716 + dx, 311 + dy, 716, 311], '#06213455', 3);
  path([704, 237, 751, 237, 763, 311, 716, 311], '#082d3882', 3);
  // Far side, rear panel, roof, and near side each have their own weave.
  function panel(a, b, d, e, cols, rows, color, thread) {
    path([...a, ...b, ...d, ...e], color);
    const p = (s, t, r) => [s[0] + (t[0] - s[0]) * r, s[1] + (t[1] - s[1]) * r];
    for (let i = 1; i < cols; i++) path([...p(a, b, i / cols), ...p(e, d, i / cols)], thread, 1);
    for (let j = 1; j < rows; j++) path([...p(a, e, j / rows), ...p(b, d, j / rows)], thread, 1);
  }
  const far = [704, 237],
    topFar = [704, 183],
    near = [716, 311],
    topNear = [716, 257],
    rearFar = [751, 237],
    highFar = [737, 183],
    rearNear = [763, 311],
    highNear = [749, 257];
  panel(topFar, highFar, rearFar, far, 7, 10, '#d6edff13', '#cbebff4a');
  panel(highFar, highNear, rearNear, rearFar, 14, 10, '#f5ffff17', '#e8ffff8b');
  panel(topFar, highFar, highNear, topNear, 7, 14, '#dcfefa35', '#e2fffdab');
  panel(topNear, highNear, rearNear, near, 7, 10, '#cbefff31', '#e5ffffb0');
  path([...far, ...rearFar, ...rearNear, ...near], '#cce7ea9c', 2);
  path([...topFar, ...highFar, ...highNear, ...rearNear], '#e2fbfc', 2);
  path([...topNear, ...highNear], '#edfaff', 2);
  path([...highFar, ...rearFar], '#d3eff598', 1.5);
  path([...far, ...topFar, ...topNear, ...near], '#17374ca8', 7);
  path([...far, ...topFar, ...topNear, ...near], '#add4de', 5);
  path([703, 237, 703, 182, 715, 256, 715, 311], '#fffded', 3);
  c.restore();
}
