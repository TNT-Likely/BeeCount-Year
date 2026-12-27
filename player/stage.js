const amber = [1, 0.58, 0.21],
  mint = [0.31, 0.84, 1],
  ivory = [1, 0.88, 0.68],
  blue = [0.26, 0.52, 1],
  pink = [1, 0.4, 0.34];
const tracks = Array.from({ length: 1800 }, (_, i) => ({
  a: r(0, TAU),
  r: r(1.31, 2.065),
  s: r(0.76, 2.35),
  d: r(-1, 1),
  h: r(-0.056, 0.056),
  v: r(0.2, 1),
  t: r(0, TAU),
  color: i % 5 == 1 ? mint : i % 3 ? amber : ivory,
}));
const dust = Array.from({ length: 16500 }, (_, i) => {
  const j = rand(),
    d = rand();
  let rad = j < 0.31 ? r(1.32, 1.86) : j < 0.62 ? r(1.53, 1.67) : j < 0.88 ? r(1.69, 1.93) : r(1.22, 2.32);
  return [
    r(0, TAU),
    rad,
    (rand() + rand() - 1) * (j > 0.88 ? 0.38 : 0.11) * d,
    r(0.25, 1.16),
    r(0.18, 0.96),
    rad < 1.48 ? (d > 0.6 ? mint : blue) : d > 0.6 ? ivory : amber,
  ];
});
let ringPhase = 0,
  dial = 0,
  incline = 0;
function orbit(a, r, h = 0, ang = -0.41, ob = 0.235) {
  let xx = cos(a) * r,
    zz = sin(a) * r,
    yy = zz * ob + h;
  return [xx * cos(ang) - yy * sin(ang), yy * cos(ang) + xx * sin(ang), zz * sqrt(1 - ob * ob)];
}
function curve(r, phi, to, ang, ob, k = 0) {
  let path = [];
  for (let i = 0; i <= 140; i++) {
    const p = orbit(lerp(phi, to, i / 140), r, k, ang, ob);
    path.push(project(...p));
  }
  return path;
}
function hero() {
  const hue = look();
  let ang = hue.roll + sy * 0.042 + sx * 0.037 + incline * 0.32,
    ob = clamp(hue.pitch + sy * 0.057 + incline, 0.048, 0.59),
    yaw = ringPhase + sx * 0.05 + dial;
  let size = clamp(U / 152, 0.76, 1.92);
  const xx = X - U * 0.505,
    yy = Y - U * 0.863;
  add(X - 0.27 * U, Y - 0.44 * U, U * 1.85, hue.hex, 0.24);
  add(X + 0.5 * U, Y + 0.42 * U, 1.6 * U, '#136cac', 0.32);
  add(xx, yy, 1.13 * U, hue.hex, 0.45);
  function lines(back) {
    const start = back ? PI : 0,
      end = back ? TAU : PI;
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 34; i++) {
      const rad =
        [1.2, 1.415, 1.493, 1.62, 1.695, 1.84, 1.947, 2.14, 2.29, 2.54][i] ?? 1.29 + rstatic(i * 7) * 0.85;
      let p = curve(rad, start, end, ang, ob);
      c.globalAlpha = i < 10 ? 0.27 : 0.065;
      trace(p, rad < 1.49 ? '#7bceff' : hue.hex, i < 10 ? 0.7 : 0.53);
    }
    for (let [r, clr, op, w] of [
      [1.58, '#ee6818', 0.086, 0.204],
      [1.626, '#ff7e1a', 0.176, 0.076],
      [1.624, '#ffd181', 0.32, 0.013],
      [1.79, '#ed8428', 0.106, 0.104],
      [1.76, '#ffaf64', 0.34, 0.009],
      [1.454, '#308bfa', 0.13, 0.148],
      [1.438, '#79d5ff', 0.32, 0.01],
    ]) {
      const p = curve(r, start, end, ang, ob);
      c.globalAlpha = op;
      trace(p, clr, U * w);
    }
    for (let j = 0; j < 120; j++) {
      let r = 1.26 + 1.0 * rstatic(j * 12 + 9),
        q = (((j * 0.6683 + (T * 0.009) / (r * r) + yaw / PI) % 1) + 1) % 1;
      let a = start + PI * q,
        b = min(end, a + 0.21 + rstatic(179 * j) * 0.87);
      let p = [];
      for (let k = 0; k <= 22; k++)
        p.push(project(...orbit(lerp(a, b, k / 22), r, (rstatic(j + 5) - 0.5) * 0.102, ang, ob)));
      c.globalAlpha = 0.074 + rstatic(j) * 0.26;
      trace(p, r < 1.45 ? '#8acfff' : hue.hex, j % 9 ? 0.36 : 0.89);
    }
    c.restore();
  }
  lines(true);
  planet('sun', X, Y, U, T * 0.006 + dial * 0.145 + sx * 0.031 + hue.turn, hue.color, hue.shadow, ang, 780);
  c.save();
  c.globalCompositeOperation = 'lighter';
  const g = c.createLinearGradient(xx, yy, X + 0.56 * U, Y + 0.74 * U);
  g.addColorStop(0, '#fff1bb');
  g.addColorStop(0.3, hue.hex + 'a6');
  g.addColorStop(0.68, '#589de440');
  g.addColorStop(1, '#2f8bff5e');
  for (let [w, a] of [
    [0.12, 0.045],
    [0.046, 0.1],
    [0.012, 0.34],
    [0.004, 0.8],
  ]) {
    c.globalAlpha = a;
    c.strokeStyle = g;
    c.lineWidth = max(0.67, U * w);
    c.beginPath();
    c.arc(X, Y, U, 0, TAU);
    c.stroke();
  }
  c.restore();
  ray(xx, yy, U * 0.66, hue.hex, 1.4);
  add(xx, yy, U * 0.18, '#fff0bd', 0.9);
  lines(false);
  const stride = gl ? 1 : 2;
  for (let i = 0; i < dust.length; i += stride) {
    let [a, rr, h, s, l, col] = dust[i],
      q = a + (T * 0.08) / (rr * rr) + yaw;
    let p = orbit(q, rr, h, ang, ob);
    point(
      ...p,
      s * size,
      l > 0.8 ? ivory : col === amber ? hue.color : col === blue ? hue.shadow : col,
      l * (s > 0.8 ? 1 : 0.76),
    );
  }
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i],
      a = t.a + (T * 0.15) / (t.r * t.r) + yaw,
      loc = orbit(a, t.r, t.h, ang, ob);
    record(i, loc, t.color === amber ? hue.color : t.color, t.s * size, 0.66 + 0.26 * sin(t.t + T));
    if (i % 47 === 2 && phase === 1 && loc[2] > 0.12) {
      const p = project(...loc);
      ray(p[0], p[1], (0.061 + 0.031 * t.v) * U, t.r < 1.52 ? '#79c9ff' : hue.hex, 1);
    }
  }
  flush(U);
  const left = project(-1.41 + 0.07 * sy, 0.256 - 0.075 * sx, 1.67);
  planet('luna', left[0], left[1], U * 0.105, 0.13 + T * 0.004, [1, 0.72, 0.45], [0.4, 0.5, 0.74], -0.5, 155);
  const right = project(1.112 - sx * 0.05, -1.12 - 0.089 * sy, 0.22);
  planet('tiny', right[0], right[1], U * 0.056, 0.32, [1, 0.81, 0.53], [0.38, 0.65, 0.91], 0.23, 88);
}
function record(i, xyz, col, s, a) {
  let t = tracks[i];
  t.x = xyz[0];
  t.y = xyz[1];
  t.z = xyz[2];
  if (phase === 1) point(...xyz, s, col, a);
}
function tunnel() {
  let bill = bills[ticket],
    rot = -0.15 + sx * 0.037 + dial * 0.23;
  let stretch = clamp(U / 150, 0.67, 1.38);
  add(X, Y, U * 1.97, bill.tone, 0.26);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 74; i++) {
    let pts = [],
      f = rstatic(i + 11),
      q = rstatic(i * 3 + 112),
      a = q * TAU + T * 0.052 + rot;
    let radius = 1.12 + 0.19 * q + f * 0.21,
      w = 0.1 + rstatic(i * 77);
    for (let j = 0; j <= 50; j++) {
      let t = a + j * 0.02 * w,
        k = (1 - j * 0.006) * radius;
      pts.push(project(k * cos(t), k * sin(t), 0.19 + q * 2 + 0.019 * j));
    }
    c.globalAlpha = 0.28 * f;
    trace(pts, i % 3 ? bill.tone : '#a0cfff', 0.6);
  }
  for (let i = 0; i < 40; i++) {
    let pts = [],
      q = rstatic(i + 20),
      a = (i / 40) * TAU + T * 0.11;
    for (let j = 0; j < 24; j++) {
      let z = j * 0.072 + q * 5 - 1.8,
        k = a + z * 0.38;
      pts.push(project(cos(k) * 1.22, sin(k) * 1.22, z));
    }
    c.globalAlpha = q * 0.13;
    trace(pts, bill.tone, 0.6);
  }
  c.restore();
  for (let i = 0; i < dust.length; i += gl ? 1 : 3) {
    const [ang, rr, h, s, a, col] = dust[i],
      z = ((i * 0.395 + T * 0.32) % 9) - 3.4;
    const q = ang + rot + z * 0.53 + T * 0.1,
      rad = rr * 0.68 + h + 0.032 * sin(z * 5);
    point(rad * cos(q), rad * sin(q), z, s * stretch * 0.91, i % 6 ? bill.ink : mint, a * 0.74);
  }
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i],
      z = ((7 * t.v + T * 0.36) % 8) - 2.9,
      k = t.a + rot + z * 0.61 + T * 0.18,
      rad = t.r * 0.688 + t.h;
    record(i, [cos(k) * rad, sin(k) * rad, z], i % 3 ? bill.ink : ivory, t.s * stretch, 0.78);
  }
  flush();
  for (let i = 0; i < 7; i++) {
    let a = (TAU * i) / 7 + T * 0.16 + rot,
      k = 1.2 + 0.19 * sin(7 * a + i);
    ray(X + U * k * cos(a), Y + U * k * sin(a), U * (0.09 + 0.17 * rstatic(i + 2)), bill.tone, 0.9);
  }
  const node = $('#pass');
  if (node && !node.hidden) {
    const k = mobile ? 1.68 : 1.43;
    let w = U * k;
    node.style.width = w + 'px';
    node.style.left = X - w * 0.5 + 'px';
    node.style.top = Y - w * 0.659 + sin(T * 1.35) * 0.033 * U + 'px';
    node.style.transform =
      'perspective(870px) rotateZ(' +
      (4 - 4 * sx + sin(T) * 1.7) +
      'deg) rotateY(' +
      (-16 + sx * 13 + sin(T * 0.68) * 7 + sin(dial * 1.44) * 22) +
      'deg) rotateX(' +
      (-5 - sy * 10) +
      'deg)';
  }
}
function passArt() {
  const b = bills[ticket],
    color = b.tone,
    canvas = $('#pass'),
    save = c;
  c = canvas.getContext('2d');
  c.clearRect(0, 0, 660, 870);
  c.save();
  c.beginPath();
  c.roundRect(8, 8, 644, 854, 35);
  c.closePath();
  c.clip();
  const grad = c.createLinearGradient(0, 0, 660, 860);
  grad.addColorStop(0, '#172038');
  grad.addColorStop(0.43, '#0a1022');
  grad.addColorStop(0.67, '#080c14');
  grad.addColorStop(1, '#1e2335');
  c.fillStyle = grad;
  c.fillRect(0, 0, 660, 870);
  glow(536, 60, 414, color, 0.23);
  glow(41, 514, 363, color, 0.13);
  for (let i = 0; i < 1920; i++) {
    c.fillStyle = i % 2 ? '#ffffff14' : '#00000027';
    c.fillRect(660 * rstatic(i), 870 * rstatic(31 * i), 1.7, 1.7);
  }
  c.beginPath();
  c.roundRect(11, 11, 638, 848, 31);
  c.strokeStyle = color;
  c.lineWidth = 4;
  c.stroke();
  c.beginPath();
  c.roundRect(24, 24, 612, 822, 22);
  c.strokeStyle = color + '64';
  c.lineWidth = 1;
  c.stroke();
  function textAt(s, x, y, size, font = 'Menlo,monospace', col = color, align = 'left', weight = 500) {
    c.textAlign = align;
    c.fillStyle = col;
    c.font = weight + ' ' + size + 'px ' + font;
    c.fillText(s, x, y);
  }
  textAt(embedded ? String(R.year).split('').join(' ') : 'B E E C O U N T', 54, 83, 24);
  textAt('Nº ' + b.id, 606, 83, 24, 'Menlo,monospace', color, 'right');
  trace(
    [
      [53, 112],
      [607, 112],
    ],
    color + '65',
    1.6,
  );
  c.save();
  c.beginPath();
  c.rect(42, 130, 576, 315);
  c.clip();
  for (let i = 0; i < 166; i++)
    disk(47 + 560 * rstatic(i * 13 + 89), 143 + 190 * rstatic(43 * i + 41), 0.4 + 1.8 * rstatic(i), color);
  let ax = [320, 420, 244][ticket],
    ay = 245;
  glow(ax, ay, 148, color, 0.52);
  const diskCol = c.createLinearGradient(ax, 166, ax, 352);
  diskCol.addColorStop(0, '#fff8d2');
  diskCol.addColorStop(1, color);
  disk(ax, ay, 79, diskCol);
  for (let j = 0; j < 50; j++) {
    let path = [];
    const v = j / 50;
    for (let i = 0; i <= 128; i++) {
      let x = 42 + i * 4.5,
        y =
          306 +
          143 * v +
          28 * sin(x * 0.011 + v * 4 + ticket) +
          10 * cos(x * 0.017 - v * 7 + ticket) +
          sin(x * 0.045) * 6 +
          3 * sin(x * 0.12 + v * 9);
      if (ticket === 2) y = 300 + v * 153 + sin(x * 0.038 + j * 0.71) * 5 + sin(x * 0.067 + j * 0.21) * 2;
      if (ticket === 1) y = 332 + v * 132 + 9 * sin(x * 0.012 + v * 2);
      path.push([x, y]);
    }
    c.beginPath();
    for (let p of path) c.lineTo(...p);
    c.lineTo(620, 458);
    c.lineTo(40, 458);
    c.closePath();
    c.fillStyle = '#0e1120';
    c.fill();
    trace(path, color + 'c9', 1.48);
  }
  // Illustrate the day with an abstract orbit, without inventing purchases.
  c.save();
  c.translate(ax, ay);
  c.rotate(-0.35);
  for (let k = 0; k < 3; k++) {
    c.beginPath();
    c.ellipse(0, 0, 135 + k * 11, 26 + k * 3, 0, 0, Math.PI * 2);
    c.lineWidth = 2;
    c.strokeStyle = color;
    c.stroke();
  }
  const mark = b.index * 2.4;
  disk(146 * cos(mark), 29 * sin(mark), 8, '#fff3cb');
  c.restore();
  c.restore();
  textAt(b.name, 329, 537, 59, '"Songti SC",serif', '#fff2d3', 'center', 600);
  textAt(b.fullDate + '   /   ' + b.qty + ' ENTRIES', 329, 596, 26, 'Menlo,monospace', color, 'center');
  c.setLineDash([10, 10]);
  trace(
    [
      [40, 646],
      [620, 646],
    ],
    color + 'a0',
    2,
  );
  c.setLineDash([]);
  textAt(
    'DAY  ' + String(b.index + 1).padStart(3, '0'),
    56,
    738,
    45,
    '"Avenir Next",sans-serif',
    '#fff0d4',
    'left',
    550,
  );
  textAt(b.label, 603, 734, 24, '"PingFang SC",sans-serif', color, 'right');
  for (let x = 58, i = 1; x < 598; i++) {
    let w = 2 + round(rstatic(i) * 7);
    c.fillStyle = color + 'b8';
    c.fillRect(x, 780, w, 33);
    x += w + 2 + rstatic(i * 6) * 6;
  }
  c.globalCompositeOperation = 'destination-out';
  disk(5, 646, 21, 'black');
  disk(655, 646, 21, 'black');
  c.restore();
  c = save;
}
let orbits = 0,
  orbitTo = 0;
function solar() {
  const roll = -0.28 + sy * 0.13 + incline * 0.26,
    bank = clamp(0.685 + incline, 0.43, 0.81);
  c.save();
  c.globalCompositeOperation = 'lighter';
  add(X, Y, U * 1.44, '#ff9b42', 0.29);
  for (let j = 0; j < cats.length; j++) {
    const color = cats[j].color,
      rad = 1.21 + j * 0.069;
    c.globalAlpha = 0.5;
    trace(curve(rad, 0, TAU, roll, bank), color + 'bb', 0.85);
    c.globalAlpha = 0.2;
    trace(curve(rad + 0.22, 0, TAU, roll, bank), color + '77', 0.65);
  }
  c.restore();
  let pset = [];
  nodes = [];
  for (let i = 0; i < cats.length; i++) {
    let a = PI * 0.63 + (i * TAU) / cats.length + orbits + sin(T * 0.49) * 0.061 + sx * 0.031;
    let xyz = orbit(a, 1.21 + 0.069 * i, 0, roll, bank),
      [x, y, k] = project(...xyz),
      s = U * clamp(sqrt(cats[i].weight) * 0.55, 0.136, 0.44) * k;
    pset.push({ x, y, s, i, xyz });
    nodes.push([x, y + s + min(22, max(15, U * 0.13)), s, y]);
  }
  let asset = 0;
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i];
    while (asset + 1 < cats.length && i >= cats[asset].edge) asset++;
    const a = t.a + T * 0.171,
      rad = 1.21 + 0.069 * asset + t.h * 0.42;
    record(
      i,
      orbit(a, rad, t.d * 0.012, roll, bank),
      cats[asset].tint,
      t.s * clamp(U / 183, 0.72, 1.3),
      0.64 + 0.16 * sin(T + t.t),
    );
  }
  for (let i = 0; i < dust.length; i += gl ? 2 : 4) {
    const [a, rr, h, s, l] = dust[i];
    let q = orbit(a + T * 0.042, rr * 0.825, h * 0.82, roll, bank);
    point(...q, s * 1.12, i % 3 ? amber : mint, l * 0.48);
  }
  flush();
  add(X, Y, U * 0.8, '#ff9a31', 0.57);
  ray(X, Y, U * 0.86, '#ffa944', 1.43);
  add(X, Y, U * 0.33, '#ffe099', 1.17);
  disk(X, Y, U * 0.114, '#fff7c2');
  for (let o of pset.sort((a, b) => a.xyz[2] - b.xyz[2])) {
    const { x, y, s, i } = o,
      cat = cats[i],
      selected = category === i;
    add(x, y, s * 1.76, cat.color, selected ? 0.45 : 0.25);
    if (selected) {
      c.beginPath();
      c.arc(x, y, s + 7, 0, TAU);
      c.strokeStyle = cat.color + 'bd';
      c.lineWidth = 1;
      c.stroke();
    }
    planet(
      'cat' + i,
      x,
      y,
      s,
      T * 0.012 + i * 0.168,
      cat.tint,
      cat.tint.map((a) => 0.39 + 0.49 * a),
      -0.46 + i * 0.21,
      270,
    );
    c.beginPath();
    c.arc(x, y, s, 0, TAU);
    c.strokeStyle = cat.color + '8c';
    c.lineWidth = 1;
    c.stroke();
    if (i === 0 || i === 3) {
      for (let k = 0; k < 7; k++) {
        const ring = [];
        for (let j = 0; j <= 90; j++) {
          let p = orbit(j * 0.03491, 1.33 + k * 0.044, 0, -0.37, 0.246);
          ring.push([x + p[0] * s, y + p[1] * s]);
        }
        trace(ring, k === 4 ? cat.color : cat.color + '66', 0.85);
      }
    }
    if (selected) ray(x - s * 0.5, y - s * 0.865, s * 0.64, cat.color, 0.96);
  }
  placeLabels();
}
function curveAmt(i) {
  let x = clamp(i, 0, 10.99999),
    j = floor(x),
    f = x - j;
  const series = trail.layer ? wages : spend;
  return lerp(series[j], series[j + 1], ease(f));
}
function wave(i, d) {
  let center = (i - 5.5) / 5.5;
  let v = curveAmt(i),
    rise = v / peaks[trail.layer];
  let h = 1.44 * rise * exp(-d * d * 2.3);
  const pulse = sin(d * 7 + T * 0.84 + i * 0.47) * 0.085 + sin(d * 11 + i + T * 0.52) * 0.041;
  const x = 1.748 * center - 0.29 * d - 0.038 * sy;
  let y = 0.4 - 0.445 * d - h + pulse * abs(d) + 0.105 * cos(2.2 * i + d * 4 + T * 0.57) * d;
  let z = -1.6 * d;
  return spin(x, y, z, sx * 0.083 + sin(dial) * 0.21, 0.032 + sy * 0.087 + incline * 0.25);
}
function tide() {
  nodes = [];
  let w = clamp(U / 178, 0.72, 1.34);
  const pos = project(...wave(mon, 0));
  add(pos[0], pos[1], U * 1.12, '#127fce', 0.28);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let k = 0; k <= 88; k++) {
    let d = (k - 44) / 44,
      pts = [];
    for (let j = 0; j <= 165; j++) pts.push(project(...wave(j / 15, d)));
    c.globalAlpha = 0.14 + 0.26 * (1 - abs(d));
    trace(pts, d > 0 ? '#278ce8' : d > -0.3 ? '#65d7ff' : '#3d66ca', w * (k % 5 ? 0.57 : 1));
    if (k === 44) {
      c.globalAlpha = 0.16;
      trace(pts, '#ffb11e', w * 8);
      c.globalAlpha = 0.94;
      trace(pts, '#ffcb80', w * 1.9);
    }
  }
  for (let j = 0; j <= 132; j++) {
    let pts = [];
    for (let d = -1; d <= 1.001; d += 0.037) pts.push(project(...wave(j / 12, d)));
    c.globalAlpha = j % 12 ? 0.082 : 0.41;
    trace(pts, j % 12 ? '#2484e7' : '#54daff', 0.65 * w);
  }
  c.restore();
  for (let i = 0; i < dust.length; i += gl ? 2 : 4) {
    const [a, rr, h, s, f] = dust[i];
    const p = wave((a * 11) / TAU, f * 2.13 - 1.08);
    p[1] += h * 0.34;
    point(...p, w * s * 1.29, i % 12 ? mint : ivory, 0.42 + 0.15 * sin(i + T));
  }
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i],
      p = wave((i * 11) / tracks.length, t.h * 0.94);
    p[1] += t.d * 0.026;
    record(i, p, t.s > 1.8 ? ivory : amber, t.s * w, 0.71 + 0.29 * sin(t.a + T));
  }
  flush();
  let baseline = Y + U * 0.98;
  for (let i = 0; i < 12; i++) {
    const p = project(...wave(i, 0)),
      x = p[0],
      y = p[1],
      chosen = mon === i;
    nodes.push([x, baseline, y]);
    const tail = c.createLinearGradient(0, y, 0, baseline);
    tail.addColorStop(0, chosen ? '#fff3b5' : '#bcecfc88');
    tail.addColorStop(1, chosen ? '#ffd992' : '#bcecfc14');
    c.save();
    if (!chosen) c.setLineDash([1.5, 4]);
    trace(
      [
        [x, y],
        [x, baseline - 21],
      ],
      tail,
      chosen ? 1.35 : 0.8,
    );
    c.restore();
    disk(x, y, chosen ? 4.4 : 2.48, '#ffefbd');
    ray(x, y, U * (chosen ? 0.27 : 0.057), '#ffb34b', 0.96);
    if (chosen) {
      c.strokeStyle = '#ffda84';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(x, y, 9, 0, TAU);
      c.stroke();
      c.textAlign = 'center';
      c.font = '600 ' + clamp(U * 0.095, 12, 19) + 'px "Avenir Next", sans-serif';
      c.fillStyle = '#ffe8b9';
      c.fillText(
        i >= R.monthCount ? L('Upcoming', '未开始', '未開始') : amount((trail.layer ? wages : spend)[i]),
        x,
        y - 21,
        U * 1.52,
      );
    }
  }
  placeLabels();
}
const beeData = [];
function beeSample(x, y, z, shade, s, kind = 0, wing = false) {
  beeData.push([x, y, z, shade, s, kind, wing]);
}
function wingArea(side, part, a, k) {
  let center = part === 0 ? 0.769 : 0.68,
    cy = part === 0 ? -0.398 : 0.122,
    angle = part === 0 ? -0.549 : 0.18;
  const X = k * cos(a) * (part === 0 ? 0.846 : 0.575),
    Y = k * sin(a) * (part === 0 ? 0.331 : 0.227) * (1 + 0.18 * cos(a));
  return [side * (center + X * cos(angle) - Y * sin(angle)), cy + Y * cos(angle) + X * sin(angle)];
}
function lineSample(x1, y1, x2, y2, n, sc = 1) {
  for (let i = 0; i < n; i++) {
    const f = i / n;
    beeSample(
      lerp(x1, x2, f) + r(-0.007, 0.007),
      lerp(y1, y2, f) + r(-0.008, 0.008),
      0.17,
      ivory,
      r(0.47, 1.89) * sc,
      1,
    );
  }
}
function makeBee() {
  for (let side of [-1, 1]) {
    for (let part = 0; part < 2; part++) {
      for (let i = 0; i < (part ? 1740 : 3890); i++) {
        let a = r(0, TAU),
          k = i % 3 === 0 ? r(0.955, 1.015) : sqrt(rand());
        let [x, y] = wingArea(side, part, a, k),
          z = 0.04 + 0.144 * (1 - k * k) + r(-0.025, 0.025);
        let edge = k > 0.954;
        beeSample(
          x,
          y,
          z,
          edge ? (i % 3 ? ivory : mint) : i % 4 ? mint : ivory,
          r(0.38, edge ? 2.1 : 1.54),
          edge ? 2 : 0,
          true,
        );
      }
      for (let i = 0; i < 9; i++) {
        let a = i * 0.598 + 0.06;
        const p = wingArea(side, part, a, 0.964);
        for (let j = 0; j < 72; j++) {
          let t = j / 71;
          beeSample(
            lerp(0.137 * side, p[0], t),
            lerp(-0.14, p[1], t) + sin(t * PI) * 0.09 + r(-0.005, 0.005),
            0.1,
            i % 3 ? mint : ivory,
            r(0.48, 1.3),
            1,
            true,
          );
        }
      }
    }
    for (let i = 0; i < 174; i++) {
      let k = rand();
      beeSample(
        side * (0.11 + 0.255 * k * k) + r(-0.008, 0.008),
        -0.535 - 0.431 * k + 0.078 * k * k * k,
        0.12,
        ivory,
        r(0.7, 1.99),
        1,
      );
    }
    for (let j = 0; j < 3; j++) {
      let a = 0.02 + j * 0.139,
        b = 0.485 + j * 0.04;
      lineSample(0.21 * side, a, b * side, a + 0.275, 85, 0.85);
      lineSample(b * side, a + 0.275, (b + 0.105 - j * 0.065) * side, a + 0.526, 87, 0.72);
    }
  }
  for (let i = 0; i < 10450; i++) {
    const region = i % 10 < 2 ? 0 : i % 10 < 5 ? 1 : 2,
      a = rand() * TAU,
      b = r(-1, 1),
      rho = sqrt(1 - b * b);
    let rad = [0.238, 0.321, 0.36][region] * (region === 2 ? 1 - b * 0.295 : 1),
      y = [-0.488, -0.062, 0.548][region] + b * [0.237, 0.302, 0.5][region];
    let x = rad * rho * cos(a),
      z = rad * rho * sin(a),
      u = y + 0.24 * x * x + 0.09 * z;
    const stripe = region === 2 && ((u > 0.368 && u < 0.492) || (u > 0.669 && u < 0.8));
    if (stripe && z > 0 && rand() < 0.91) continue;
    if (region === 0 && z > 0 && abs(x) > 0.098 && b < 0.25 && b > -0.6 && rand() > 0.07) continue;
    let edge = abs(z) < 0.075 || y < -0.68;
    beeSample(
      x + r(-0.012, 0.012),
      y + r(-0.012, 0.012),
      z,
      stripe ? blue : edge ? (i % 2 ? amber : ivory) : i % 4 ? amber : ivory,
      r(0.46, edge ? 2.29 : 2.01),
      edge ? 2 : 1,
    );
  }
}
makeBee();
function beePos(p, yaw, pitch, flap) {
  let [x, y, z] = p;
  if (p[6]) {
    const k = abs(x) - 0.18;
    z += k * sin(flap);
    x -= Math.sign(x) * k * (1 - cos(flap));
    y += 0.075 * sin(T * 3.56) * k;
  }
  return spin(x, y, z, yaw, pitch);
}
function home() {
  let yaw = sx * 0.27 + sin(T * 0.63) * 0.133 + sin(dial) * 0.76,
    pitch = sy * 0.19 + incline * 0.52,
    flap = 0.21 + 0.27 * sin(T * 3.56),
    strength = clamp(U / 187, 0.71, 1.49);
  add(X, Y, U * 1.61, '#fe8f36', 0.21);
  add(X - U * 0.75, Y - U * 0.42, U * 0.91, '#0b82fc', 0.21);
  add(X + U * 0.75, Y - U * 0.42, U * 0.91, '#0b82fc', 0.21);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let j = 0; j < 3; j++) {
    let pts = [],
      rad = [1.135, 1.155, 1.372][j];
    for (let i = 0; i <= 240; i++)
      pts.push(project(...spin(cos((i * TAU) / 240) * rad, sin((i * TAU) / 240) * rad, -0.12, yaw, pitch)));
    trace(pts, j === 0 ? '#ffd27850' : '#ffd27826', 0.77);
  }
  for (let i = 0; i < 120; i++) {
    const a = (i * PI) / 60 + 0.016 * T,
      s = i % 10 === 0 ? 0.06 : 0.015;
    trace(
      [1.188, 1.188 + s].map((rad) => project(...spin(cos(a) * rad, sin(a) * rad, -0.12, yaw, pitch))),
      i % 10 ? '#ffe7b94f' : '#ffe7b9a3',
      0.95,
    );
  }
  c.restore();
  for (let i = 0; i < beeData.length; i += gl ? 1 : 2) {
    const d = beeData[i],
      v = beePos(d, yaw, pitch, flap);
    let k = clamp(0.58 + v[2] * 0.79, 0.18, 0.88) * (d[5] === 0 ? 0.53 : 1) * (gl ? 1 : 1.4);
    point(...v, d[4] * strength, d[3], k * (0.83 + 0.18 * cos(T * 2 + i)));
  }
  for (let i = 0; i < tracks.length; i++) {
    let d = beeData[(i * 97 + 41) % beeData.length],
      p = beePos(d, yaw, pitch, flap),
      t = tracks[i];
    p[2] += 0.012 * cos(T + t.a);
    record(
      i,
      p,
      d[6] ? (i % 3 ? mint : ivory) : ivory,
      t.s * 1.29 * strength,
      0.82 + 0.16 * cos(T * 1.8 + t.t),
    );
  }
  flush();
  for (let side of [-1, 1]) {
    let tip = project(...spin(side * 0.367, -0.838, 0.12, yaw, pitch));
    ray(tip[0], tip[1], U * 0.113, '#ffb95a');
    side === 1 && ray(X, Y - U * 0.12, U * 0.22, '#ff8d35');
    let wing = project(...beePos([side * 1.372, -0.814, 0.04, 0, 0, 0, true], yaw, pitch, flap));
    ray(wing[0], wing[1], U * 0.117, '#76d1ff', 0.86);
  }
}
