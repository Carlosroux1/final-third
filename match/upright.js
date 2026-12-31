// View behind the attackers. Turf and chalk share the simulation's perspective.
globalThis.uprightStadium = function uprightStadium(ctx, light = 'night') {
  const night = light !== 'day' && light !== 'sunset';
  const dusk = light === 'sunset';
  const R = Math.round;
  let seed = 9317;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = (list) => list[Math.floor(random() * list.length)];
  const project = (x, y) => [300 + (y - 274) * (1.54 + (710 - x) * 0.00027), 153 + (710 - x) * 0.73];
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const gradient = (x, y, x1, y1, ...colors) => {
    const g = ctx.createLinearGradient(x, y, x1, y1);
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
    return g;
  };
  function glow(x, y, w, h, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    rect(-1, -1, 2, 2, g);
    ctx.restore();
  }
  function path(points, color, width) {
    ctx.beginPath();
    for (const [i, [x, y]] of points.entries()) {
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    if (width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.fill();
    }
  }
  function oval(x, y, w, h, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.save();
  ctx.lineJoin = 'round';

  // Four tiers behind the goal, divided by access stairs.
  const red = ['#681338', '#d92746', '#ff6752'];
  const blue = ['#132a5b', '#235496', '#549ee4'];
  const white = ['#5e8099', '#b8ccd9', '#fff6da'];
  const navy = ['#0b192c', '#273953', '#485174'];
  const stairs = [65, 218, 382, 535];
  rect(0, 0, 600, 75, '#091b33');
  for (const x of stairs) {
    for (let y = 0; y < 72; y += 7) {
      rect(x - 9, y, 18, 6, '#30445e');
      rect(x - 9, y, 18, 2, '#6b859a');
    }
    rect(x - 1, 0, 3, 72, '#052032');
    rect(x, 0, 1, 72, '#8ea5b6');
  }
  for (const [y, z, step] of [
    [0, 1, 8],
    [12, 1, 8],
    [22, 1, 8],
    [31, 2, 14],
    [49, 2, 16],
  ]) {
    for (let x = -3 + (y % 7); x < 608; x += step) {
      if (stairs.some((a) => Math.abs(x - a) < 12)) continue;
      const team = x < 382 ? red : blue;
      const shirt = pick([team, team, team, navy, navy, white, white]);
      const skin = pick(['#e9a470', '#ca7249', '#ffd49a', '#9e5747']);
      const hair = pick(['#111733', '#341c2b', '#1a202f', '#89432f', '#d59156']);
      const top = y + R(random() * 4) - 2;
      const pix = (a, b, w, h, c) => rect(x + a * z, top + b * z, w * z, h * z, c);
      pix(-4, 3, 8, 9, '#081832');
      pix(-3, 5, 6, 7, shirt[0]);
      pix(-2, 5, 5, 5, shirt[1]);
      pix(-1, 4, 2, 2, skin);
      pix(-2, 0, 4, 4, '#632f3b');
      pix(-1, 1, 3, 3, skin);
      pix(-2, -1, 3, 2, hair);
      pix(-2, 0, 4, 1, hair);
      if (random() < 0.19) {
        pix(-2, -1, 4, 2, team[1]);
        pix(-3, 0, 3, 1, white[2]);
      }
      if (random() < 0.29) {
        pix(-3, 5, 6, 1, white[2]);
        pix(1, 5, 1, 4, team[1]);
        pix(1, 6, 1, 1, white[2]);
      }
      const scarf = random() < 0.1;
      for (const edge of [-4, 3]) {
        const raised = scarf || random() < 0.28;
        pix(edge, raised ? 3 : 6, 1, 4, shirt[1]);
        if (raised) pix(edge, scarf ? -2 : 0, 1, scarf ? 5 : 3, skin);
      }
      if (scarf) {
        pix(-5, -4, 10, 2, team[1]);
        for (let u = -4; u < 5; u += 4) pix(u, -4, 1, 2, white[2]);
      }
    }
    rect(0, 0, 600, y + 14, '#03143325');
  }
  for (const [x, y, width] of [
    [13, 23, 34],
    [114, 15, 44],
    [282, 25, 34],
    [415, 19, 43],
    [554, 24, 29],
  ]) {
    const kit = x < 382 ? red : blue;
    path(
      [
        [x - 5, 66],
        [x, y],
      ],
      '#0b1830',
      3,
    );
    path(
      [
        [x - 4, 66],
        [x + 1, y],
      ],
      '#b7c2c3',
      1,
    );
    for (let i = 0; i < width; i += 2) {
      const a = y + 2 * R(1.65 * Math.sin((i / width) * Math.PI * 2));
      rect(x + i, a, 2, 20, kit[1]);
      if (width > 40) {
        rect(x + i, a + 7, 2, 6, white[2]);
      } else {
        for (let j = 0; j < 4; j++) {
          if ((Math.floor(i / 6) + j) % 2) rect(x + i, a + j * 5, 2, 5, white[2]);
        }
      }
      rect(x + i, a, 2, 2, '#ffffff44');
      if (i > width * 0.28 && i < width * 0.65) rect(x + i, a, 2, 20, '#091b3647');
    }
  }
  rect(0, 0, 600, 66, night ? '#05203b53' : dusk ? '#6127383d' : '#d0fff410');
  rect(0, 0, 600, 5, '#0c2037');
  for (const x of stairs) {
    rect(x - 35, 0, 70, 12, '#041227');
    rect(x - 34, 10, 68, 2, '#39567c');
    for (let i = -4; i <= 4; i++) {
      rect(x + 7 * i - 3, 1, 5, 7, night ? '#73caff' : '#5f7f98');
      rect(x + 7 * i - 3, 2, 5, 4, night ? '#ffffff' : '#c9dee4');
    }
    if (night) {
      glow(x, 2, 82, 62, '#6acedb78');
      glow(x, 6, 48, 15, '#dfffff94');
    }
  }
  for (let i = 0; i < (night ? 12 : 3); i++) {
    const x = R(random() * 600),
      y = R(random() * 43 + 11);
    rect(x - 3, y, 8, 2, '#cdffffa9');
    rect(x, y - 3, 2, 8, '#cdffffa9');
    rect(x, y, 2, 2, '#ffffff');
    glow(x, y, 8, 8, '#daffff8c');
  }
  // Rail, animated-looking LED chevrons and run-off beyond the goal.
  rect(0, 61, 600, 25, '#0c1d30');
  rect(0, 61, 600, 2, '#697f94');
  for (let x = 10; x < 600; x += 20) rect(x, 64, 2, 4, '#47647e');
  rect(0, 67, 600, 2, '#7aa2b0');
  for (let side of [-1, 1]) {
    for (let i = 4; i < 21; i++) {
      const x = 300 + side * (15 + 14 * i);
      const colors = ['#237c8c', '#2697a4', '#33c7af', '#63f6d4', '#d3fff6', '#095769', '#0a3349'];
      const points = [
        [0, 72],
        [7, 72],
        [2, 77],
        [7, 82],
        [0, 82],
        [-5, 77],
      ];
      path(
        points.map(([a, b]) => [x + side * a, b]),
        colors[i % 7],
      );
    }
  }
  for (let y = 71; y < 85; y += 3) rect(0, y, 600, 1, '#0b14354d');
  rect(0, 85, 600, 5, '#06182b');
  rect(0, 87, 600, 2, '#305974');

  // The grass expands towards the bottom with the same slope as the touchlines.
  const grass = night
    ? ['#094038', '#13835e', '#138e5c', '#1b8b55', '#0d654c']
    : dusk
      ? ['#294538', '#618d43', '#538d45', '#2a8051', '#165547']
      : ['#114531', '#3c9b50', '#42a950', '#30934c', '#207840'];
  rect(0, 90, 600, 570, gradient(0, 90, 0, 660, ...grass));
  for (let i = 0; i < 10; i += 2) {
    const top = project(710 - i * 75, 274)[1];
    rect(0, top, 600, 75 * 0.73, '#c0ff9420');
  }
  for (let i = -4; i < 4; i += 2) {
    const y = 274 + 51 * i;
    path([project(710, y), project(710, y + 51), project(0, y + 51), project(0, y)], '#d1ffae0b');
  }
  glow(300, 345, 412, 364, night ? '#37fc9f20' : dusk ? '#ffdf7656' : '#96f86c29');
  rect(0, 90, 600, 570, gradient(0, 0, 600, 0, '#0b2a3a26', '#0b2a3a00', '#0b2a3a00', '#0b2a3a26'));
  if (!night) {
    const tint = dusk ? '#241f543d' : '#08446d24';
    path(
      [
        [0, 90],
        [600, 90],
        [600, 144],
        [296, 177],
        [0, dusk ? 330 : 239],
      ],
      tint,
    );
    path(
      [
        [0, 660],
        [600, 660],
        [600, dusk ? 538 : 590],
        [150, 654],
      ],
      tint,
    );
    if (dusk) {
      glow(4, 70, 465, 371, '#ffab5483');
      rect(0, 0, 600, 660, gradient(0, 0, 600, 660, '#ffbd5d1f', '#973c2600', '#24114622'));
    }
  }
  rect(0, 90, 600, 30, gradient(0, 90, 0, 120, '#041c2ac4', '#092f3a00'));
  for (let i = 0; i < 15100; i++) {
    const x = Math.floor(random() * 300) * 2;
    const y = 90 + Math.floor(random() * 285) * 2;
    rect(
      x,
      y,
      random() < 0.7 ? 2 : 4,
      random() < 0.56 ? 1 : 2,
      random() < 0.57 ? '#08284115' : '#d8ffbc14',
    );
  }
  for (const [x, y, w, h, count] of [
    [300, 161, 74, 30, 350],
    [300, 299, 16, 11, 40],
    [300, 377, 92, 32, 115],
  ]) {
    for (let i = 0; i < count; i++) {
      const a = random() * 2 * Math.PI,
        d = random();
      rect(
        R(x + w * d * Math.cos(a)),
        R(y + h * d * Math.sin(a)),
        pick([2, 3, 4]),
        pick([1, 2]),
        pick(['#edbe6625', '#a8763a22', '#15332526']),
      );
    }
  }

  // The D is sampled in field coordinates to meet the box exactly at x=410.
  const chalk = night ? '#e9ffe5dc' : '#fffcecde';
  const edge = 410,
    spot = 510,
    radius = 166.67;
  const angle = Math.acos((spot - edge) / radius);
  const arc = [];
  for (let i = 0; i <= 44; i++) {
    const a = ((2 * i) / 44 - 1) * angle;
    arc.push(project(spot - radius * Math.cos(a), 274 + 64 * Math.sin(a)));
  }
  path(arc, chalk, 2.6);
  path(
    [
      [0, 153],
      [600, 153],
    ],
    chalk,
    3,
  );
  for (const [x, side] of [
    [edge, 115],
    [610, 59],
  ]) {
    path(
      [
        project(710, 274 - side),
        project(x, 274 - side),
        project(x, 274 + side),
        project(710, 274 + side),
      ],
      chalk,
      2.8,
    );
  }
  oval(...project(spot, 274), 4.2, 3.6, chalk);

  // A deep, tapered roof and rear net sit behind the two front posts.
  const left = project(710, 237),
    right = project(710, 311);
  const a = [left[0], 96],
    b = [right[0], 96];
  const c = [250, 79],
    d = [350, 79],
    e = [247, 132],
    f = [353, 132];
  const shift = night ? 5 : dusk ? 31 : 14;
  path([e, f, [f[0] + shift, 140], [right[0] + shift, 164], [left[0] + shift, 164], left], '#041c3440');
  path([left, [left[0] + shift, 164], [right[0] + shift, 164], right], '#061f3944', 3);
  path([left, e, f, right], '#173449a6', 5);
  path([left, e, f, right], '#c1dcdba3', 2);
  function mesh(v0, v1, v2, v3, cols, rows, tint, thread) {
    const mix = (u, v, t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
    path([v0, v1, v2, v3], tint);
    for (let i = 1; i < cols; i++) path([mix(v0, v1, i / cols), mix(v3, v2, i / cols)], thread, 1);
    for (let i = 1; i < rows; i++) path([mix(v0, v3, i / rows), mix(v1, v2, i / rows)], thread, 1);
  }
  mesh(c, d, f, e, 20, 11, '#9dd4e420', '#e0fffea6');
  mesh(a, c, e, left, 3, 9, '#8ec6e53f', '#ddfffebb');
  mesh(b, d, f, right, 3, 9, '#8ec6e53f', '#ddfffebb');
  mesh(a, b, d, c, 20, 4, '#ccf5ff47', '#f1ffffc4');
  path([a, c, d, b], '#f1fffee3', 2);
  path([c, e, f, d], '#bcdfe5c2', 1.5);
  path([left, a, b, right], '#08213ed9', 8);
  path([left, a, b, right], '#93cbd6', 6);
  path([left, a, b, right], '#fffef6', 4);
  rect(a[0] - 2, 94, 4, 5, '#ffffff');
  rect(b[0] - 2, 94, 4, 5, '#ffffff');
  ctx.restore();
};
