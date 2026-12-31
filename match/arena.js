// Draw the upper tiers and floodlights once, behind the translucent match surface.
(() => {
  const canvas = document.getElementById('arena');
  const c = canvas.getContext('2d', { alpha: false });
  const tall = matchMedia('(orientation:portrait)');
  function draw() {
    let seed = 9513;
    const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    const w = (canvas.width = tall.matches ? 820 : 1760),
      h = (canvas.height = tall.matches ? 1536 : 1040);
    const fill = (x, y, a, b, k) => {
      c.fillStyle = k;
      c.fillRect(x, y, a, b);
    };
    const light = (x, y, r, color) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(4,7,22,0)');
      fill(x - r, y - r, 2 * r, 2 * r, g);
    };
    fill(0, 0, w, h, '#060a1b');
    light(w * 0.81, h * 0.13, w * 0.65, '#392b7a');
    light(w * 0.13, h * 0.11, w * 0.68, '#0d5362');
    const y = (x) => h * (0.18 + 0.25 * Math.sin((x * Math.PI) / w));
    function rail(offset, color, size) {
      c.beginPath();
      for (let x = 0; x <= w; x += 4) c.lineTo(x, y(x) + offset);
      c.strokeStyle = color;
      c.lineWidth = size;
      c.stroke();
    }
    for (let k = 0; k < 12; k++) rail(-102 + k * 7, k % 3 ? '#0a1225' : '#172544', 6);
    for (let x = -20; x < w; x += 55) {
      c.strokeStyle = '#071425';
      c.lineWidth = 8;
      c.beginPath();
      c.moveTo(x, y(x) - 23);
      c.lineTo(x + 31, y(x + 31) - 106);
      c.lineTo(x + 55, y(x + 55) - 23);
      c.stroke();
    }
    rail(-110, '#445982', 3);
    rail(-14, '#010619', 22);
    for (let k = 0; k < 3; k++) {
      const offset = 31 + k * 107;
      for (let x = 0; x < w; x += 6) {
        const col = x < w * 0.5 ? [42, 165, 183] : [115, 117, 222];
        for (let i = 0; i < 16; i++) {
          if ((x + 22 * k) % 161 < 11) continue;
          const s = rnd(),
            l = rnd();
          const hue =
            s < 0.46
              ? '#081531'
              : s < 0.74
                ? '#254375'
                : l > 0.84
                  ? '#9fdffb'
                  : `rgb(${col.map((a) => Math.floor(a * l)).join(',')})`;
          fill(x, y(x) + offset + i * 5, 4 + rnd() * 5, 3 + rnd() * 5, hue);
          if (rnd() < 0.013) light(x, y(x) + offset + i * 5, 13, '#c3f9ff');
        }
      }
      rail(offset + 91, '#010a1a', 18);
      rail(offset + 86, '#2b78a0', 2);
      rail(offset + 97, '#4266a9', 3);
    }
    for (let i = 0; i < 17; i++) {
      const x = (w * (i + 0.55)) / 17,
        yy = y(x);
      c.save();
      c.translate(x, yy);
      c.rotate(Math.atan((y(x + 16) - yy) / 16));
      fill(-w / 48, -18, w / 24, 35, '#42638e');
      for (let j = 0; j < 9; j++)
        for (let k = 0; k < 3; k++) fill(((j - 4.4) * w) / 439, k * 10 - 15, w / 520, 8, '#f4fcff');
      c.restore();
      c.globalCompositeOperation = 'screen';
      light(x, yy, 95, i < 9 ? '#60ffeab5' : '#9ca7ffc9');
      light(x, yy, 31, '#bfe6ff88');
      const rays = c.createLinearGradient(0, yy, 0, yy + 500);
      rays.addColorStop(0, '#87defa33');
      rays.addColorStop(1, '#6790dd00');
      c.beginPath();
      c.moveTo(x - 35, yy);
      c.lineTo(x + 35, yy);
      c.lineTo(x * 0.47 + w * 0.265 + 180, yy + 500);
      c.lineTo(x * 0.47 + w * 0.265 - 180, yy + 500);
      c.closePath();
      c.fillStyle = rays;
      c.fill();
      c.globalCompositeOperation = 'source-over';
    }
    const base = h * 0.75;
    const grass = c.createLinearGradient(0, base, 0, h);
    grass.addColorStop(0, '#0a3d45');
    grass.addColorStop(1, '#050e21');
    fill(0, base, w, h - base, grass);
    for (let x = 0; x < w; x += w / 12) {
      c.beginPath();
      c.moveTo(x, base);
      c.lineTo(x + w / 24, base);
      c.lineTo(w / 2 + 3 * (x + w / 24 - w / 2), h);
      c.lineTo(w / 2 + 3 * (x - w / 2), h);
      c.closePath();
      c.fillStyle = '#05152945';
      c.fill();
    }
    for (let i = 0; i < 1600; i++) fill(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2, '#e3f8ff22');
    const shade = c.createLinearGradient(0, 0, 0, h);
    for (const [pos, col] of [
      [0, '#050b20a6'],
      [0.23, '#07132c57'],
      [0.53, '#0710269d'],
      [0.8, '#040b1bb8'],
      [1, '#030517c7'],
    ])
      shade.addColorStop(pos, col);
    fill(0, 0, w, h, shade);
    light(w * 0.18, h * 0.76, w * 0.47, '#015e6b61');
    light(w * 0.84, h * 0.72, w * 0.48, '#4e2e9555');
  }
  draw();
  tall.addEventListener('change', draw);
})();

// Original match shirts reuse the three on-pitch colour schemes.
function clubShirt(i) {
  const main = ['#e32342', '#142f72', '#773fd6'][i],
    trim = ['#fff7e9', '#e34055', '#eadffd'][i];
  const bands = [
    '<path d="M32 23v53M45 23v53M58 23v53M71 23v53" stroke="#ff7581" opacity=".45" stroke-width="2"/>',
    '<path fill="#e74154" d="M42 16h16v57H42z"/><path fill="#f7faff" d="M40 18h2v55h-2zM58 18h2v55h-2z"/>',
    '<path fill="#b796ff" d="M25 16l25 23 25-23v11L50 50 25 27z"/><path fill="#fff" d="M25 16l25 23 25-23v4L50 43 25 20z"/>',
  ][i];
  return `<svg class="shirt" viewBox="0 0 100 86" aria-hidden="true"><defs><linearGradient id="cloth${i}" x1="0" x2=".8" y2="1"><stop stop-color="#fff" stop-opacity=".36"/><stop offset=".48" stop-color="#abe0ff" stop-opacity=".04"/><stop offset="1" stop-color="#060c35" stop-opacity=".52"/></linearGradient></defs>
    <path d="M29 10 13 16 2 40l19 8 8-15M71 10l16 6 11 24-19 8-8-15" fill="${i === 0 ? trim : main}"/>
    <path d="M3 37l19 8M97 37l-19 8" stroke="${i === 0 ? main : trim}" stroke-width="4"/>
    <path fill="${main}" d="M24 12 38 6h24l14 6-2 28 2 37q-26 5-52 0l2-37z"/>${bands}
    <path fill="#111735" stroke="${trim}" stroke-width="3" d="M38 6q12 4 24 0-12 27-24 0Z"/>
    <path fill="#fff" d="M60 28h9v6l-4.5 4-4.5-4zM33 28h6v2h-6z"/>
    <path fill="url(#cloth${i})" d="M38 6q11 23 24 0l25 10 11 24-19 8-5-8 2 37q-26 5-52 0l2-37-5 8-19-8 11-24z"/>
    <path fill="#0b152b" opacity=".25" d="M24 15l8 53-6-14v-15L20 45zM76 15l-9 53 7-14v-15l6 6z"/>
    </svg>`;
}
