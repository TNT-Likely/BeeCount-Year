// Draw with a bounded particle budget independent of the ledger size.
function orbitJournal() {
  const rot = 0.063 * T + sx * 0.12 + dial - 0.37,
    bank = clamp(0.607 + incline + sy * 0.05, 0.36, 0.88),
    tilt = -0.33 + sy * 0.08;
  const position = (j, p = 0) => {
    let k = (j + 1) / orbitDays.length,
      v = 0.24 + 1.54 * sqrt(k),
      theta = rot + TAU * (4.1 * sqrt(k) + 0.00063 * j);
    return orbit(theta, v + p, 0.096 * sin(k * 11 + T * 0.31), tilt, bank);
  };
  nodes = [];
  add(X, Y, U * 2.14, '#19599f', 0.45);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let band = 0; band < 19; band++) {
    let pts = [];
    for (let j = 0; j < orbitDays.length; j += 0.68) pts.push(project(...position(j, (band - 9) * 0.007)));
    trace(pts, band === 9 ? '#71ddff96' : '#6987fc24', band === 9 ? 1.12 : 0.73);
  }
  const trailPoints = [];
  for (let j = 0; j < orbitDays.length; j++) {
    let a = orbitDays[j],
      p = project(...position(j)),
      u = p[2],
      col = a.m % 2 ? '#ffce83' : '#87d9ff',
      t = trail.day === j;
    if (j >= streakStart && j <= lastDay) trailPoints.push(p);
    nodes.push([p[0], p[1]]);
    if (!a.qty) {
      c.beginPath();
      c.arc(p[0], p[1], max(1.23, U * 0.009 * u), 0, TAU);
      c.lineWidth = 0.6;
      c.strokeStyle = '#92a2c476';
      c.stroke();
      continue;
    }
    const radius = U * (0.0072 + 0.0042 * sqrt(a.qty / peakDayCount) * 3) * u;
    glow(p[0], p[1], max(radius * 4.7, 2.7), col, 0.43);
    disk(p[0], p[1], max(0.92, radius), t ? '#fff5ce' : col);
  }
  trace(trailPoints, '#ffe7a1d9', 1.49);
  c.restore();
  for (let i = 0; i < dust.length; i += gl ? 2 : 4) {
    const d = dust[i],
      j = (i * 21.31) % orbitDays.length,
      xx = position(j, d[2] * 1.63);
    xx[1] += d[2] * 1.24;
    point(...xx, d[3] * 1.34, i % 5 ? mint : ivory, d[4] * 0.63);
  }
  let trackI = 0;
  for (let j = 0; j < orbitDays.length; j++) {
    let d = orbitDays[j];
    for (let k = 0; k < d.particles; k++) {
      let f = tracks[trackI],
        p = position(j, f.d * 0.029);
      p[1] += f.h * 0.57;
      record(
        trackI++,
        p,
        j <= lastDay && j >= streakStart ? ivory : d.m % 2 ? amber : mint,
        f.s * 1.11,
        0.5 + 0.24 * cos(f.a + T),
      );
    }
  }
  flush();
  ray(X, Y, U * 0.45, '#95dfff', 1.23);
  for (let j of storyDay) {
    let [x, y] = nodes[j];
    ray(x, y, U * (j === trail.day ? 0.29 : 0.121), '#ffc763', 1.52);
  }
  const [x, y] = nodes[trail.day],
    r0 = U * 0.065 + 2;
  c.save();
  c.lineWidth = 1.26;
  c.strokeStyle = '#fff0bd';
  c.beginPath();
  c.arc(x, y, r0, 0, TAU);
  c.stroke();
  for (let j = 0; j < 4; j++) {
    let k = (j * PI) / 2 + T * 0.3;
    trace(
      [1.35, 2.2].map((r) => [x + cos(k) * r * r0, y + sin(k) * r * r0]),
      '#ffcc77',
      1.2,
    );
  }
  c.restore();
  add(x, y, U * 0.49, '#ffbe62', 0.67);
  ray(x, y, U * 0.206, '#ffd885', 1.45);
  txt(orbitDays[trail.day].key, x, y - r0 - 13, clamp(U * 0.075, 10, 17), '#fff3d4', 600, 'mono');
}
const dawn = ['#506bef', '#ff9b5a', '#42acff', '#f07951'],
  lightTime = ['#c3d9ff', '#ffe5ad', '#d7f7ff', '#ffbe63'];
function clockSea() {
  const sel = trail.part,
    hue = dawn[sel],
    hotColor = lightTime[sel],
    hideGuess = trail.guess < 0;
  const p = sunPose + sin(dial) * 0.62;
  const dx = 0.315 * sin(PI * 0.62 * p) + sx * 0.047,
    dy = 0.33 + [-0.48, -0.33, -0.78, -0.26][sel] + sy * 0.041;
  const hor = Y + U * 0.34,
    skyx = X + dx * U,
    sy0 = Y + dy * U,
    rad = 0.46 * U;
  add(skyx, sy0, U * 2.18, hue, 0.57);
  add(X, hor, U * 1.55, hue, 0.45);
  c.save();
  c.globalCompositeOperation = 'lighter';
  const start = 0.88 * PI,
    end = 2.12 * PI,
    bend = (t) => start + (end - start) * t;
  const cp = (a, r) => [X + cos(a) * U * r, hor + sin(a) * U * r];
  for (let k = 0; k < 5; k++) {
    let pp = [];
    for (let i = 0; i < 160; i++) pp.push(cp(bend(i / 159), 1.3 + k * 0.044));
    trace(pp, k === 2 ? hotColor + '95' : hotColor + '3f', k === 2 ? 1.18 : 0.68);
  }
  for (let i = 0; i <= 120; i++) {
    const a = bend(i / 120),
      j = floor(i / 5),
      t = min(3, floor(i / 30));
    const r = i % 5 === 0 ? 0.087 : 0.03;
    trace(
      [cp(a, 1.36), cp(a, 1.36 + r)],
      hotColor + (i % 5 === 0 ? 'be' : '73'),
      i % 5 === 0 ? 1.43 : 0.74,
    );
    if (i % 5 === 0 && i < 120) {
      let h = hideGuess ? 0.03 : (0.238 * clockCount[j]) / max(1, ...clockCount),
        col = t === sel ? hotColor : '#7ea2db';
      trace([cp(a, 1.235 - h), cp(a, 1.26)], col + 'ba', max(1, U * 0.011));
      if (i % 15 === 0) {
        const [x, y] = cp(a, 1.56);
        txt(pad(j), x, y, clamp(U * 0.064, 9, 15), hotColor, 500, 'mono');
      }
    }
  }
  let arc = [];
  for (let j = 0; j <= 36; j++) arc.push(cp(bend((sunPose + j / 36) / 4), 1.39));
  trace(arc, hotColor, 2.28);
  c.restore();
  c.save();
  c.beginPath();
  c.rect(0, 0, W, hor);
  c.clip();
  add(skyx, sy0, rad * 2, hue, 0.64);
  if (sel === 0) {
    planet('tMoon', skyx, sy0, rad, T * 0.006, [0.7, 0.8, 1], [0.21, 0.31, 0.8], 0.4, 462);
    ray(skyx - rad * 0.51, sy0 - rad * 0.86, U * 0.296, '#dbeaff');
  } else {
    const sunG = gradient(c.createLinearGradient(skyx, sy0 - rad, skyx, sy0 + rad), [
      '#fffaf2',
      hotColor,
      hue,
    ]);
    disk(skyx, sy0, rad, sunG);
    c.globalCompositeOperation = 'lighter';
    glow(skyx, sy0, rad * 1.8, hotColor, 0.29);
    c.globalCompositeOperation = 'source-over';
  }
  for (let k = 0; k < 4; k++) {
    c.beginPath();
    let n = 264;
    for (let i = 0; i <= n; i++) {
      const x = (i / n) * 4.35 - 2.175,
        v = abs(x - dx),
        rise =
          0.013 +
          v *
            (0.11 + 0.07 * k) *
            (0.71 +
              0.215 * sin(6 * x + 4 * k) +
              0.171 * sin(12 * x + 2 * k) +
              0.067 * sin(46 * x - 2 * k) +
              0.044 * rstatic(i + k));
      c.lineTo(X + x * U, hor - (rise - 0.051 * k) * U);
    }
    c.lineTo(X + 2.2 * U, hor);
    c.lineTo(X - 2.2 * U, hor);
    c.closePath();
    const mg = c.createLinearGradient(X - U * 2.18, 0, X + 2.18 * U, 0),
      co = ['#5d607e5c', '#2629439e', '#15172dd7', '#080e20'][k];
    mg.addColorStop(0, '#00000000');
    mg.addColorStop(0.26, co);
    mg.addColorStop(0.72, co);
    mg.addColorStop(1, '#00000000');
    c.fillStyle = mg;
    c.fill();
  }
  c.restore();
  c.save();
  c.globalCompositeOperation = 'lighter';
  glow(skyx, hor, U * 1.89, hotColor, 0.93, 0.021);
  for (let i = 0; i < 1220; i++) {
    let d = rstatic(i + 0.2),
      v = d * d,
      rx = (rstatic(i * 19 + 11) - 0.5) * 3.69;
    const f = exp(-((rx - dx) ** 2) / (0.03 + 0.095 * v)),
      width = (0.018 + 0.175 * rstatic(44 * i + 2)) * (0.25 + v);
    const y = hor + U * (v * 0.86 + 0.004 * sin(56 * d + T * 0.89 + 4 * rx) + 0.004),
      x = X + U * rx;
    c.globalAlpha = (0.107 + 0.71 * f) * (1 - v) * (0.52 + 0.48 * sin(i + T * 1.89));
    c.fillStyle = f > 0.34 ? hotColor : hue;
    c.fillRect(x, y, width * U, max(0.43, U * (0.0025 + 0.004 * v)));
  }
  c.restore();
  for (let i = 0; i < tracks.length; i++) {
    let t = tracks[i],
      q = t.d * 1.89,
      a = sin(t.t + T * 1.3),
      z = sin(i * 25.6) * 1.1,
      y = t.v ** 3 * 0.895;
    record(
      i,
      [q + sx * 0.04, 0.337 + y + a * 0.012 - abs(q) * t.h, z],
      abs(q - dx) < 0.26 ? ivory : sel === 0 || sel === 2 ? mint : amber,
      t.s * 1.09,
      (1 - y) * (0.38 + 0.19 * a),
    );
  }
  flush();
  nodes = [];
  for (let j = 0; j < 4; j++) nodes.push(cp(bend((j + 0.5) / 4), 1.36));
  let chosenPos = cp(bend((sunPose + 0.5) / 4), 1.39);
  ray(...chosenPos, U * 0.17, hotColor, 1.43);
}
function doubleYear() {
  const { old, newer, labels } = comparison(trail.compare);
  const angle = -0.42 + 0.089 * sin(T * 0.39) + incline * 0.76 + sin(dial) * 0.38;
  const pos = (q, r, h = 0) => orbit(q, r, h, angle, 0.365);
  const rad = 1.09,
    orbitA = 0.306 + 0.16 * sin(0.27 * T) + sx * 0.12 + dial * 0.29;
  nodes = [];
  c.save();
  c.globalCompositeOperation = 'lighter';
  add(X, Y, U * 1.27, '#428aff', 0.32);
  for (let k = 0; k < 70; k++) {
    let pts = [];
    for (let j = 0; j <= 120; j++) {
      const q = (j * TAU) / 120,
        w = 0.37 * sin(q + T * 0.33 + k * 0.06) * sin(q + T * 0.11);
      const z = pos(
        q,
        rad + 0.13 * cos(k * 0.41) + w + 0.06 * sin(q * 3 + 0.6 * k),
        0.14 * sin(k / 8) * sin(q * 2 + k * 0.02),
      );
      pts.push(project(...z));
    }
    c.globalAlpha = 0.054 + 0.09 * rstatic(k * 53);
    trace(pts, k % 2 ? '#56cfff' : '#ffac55', max(0.64, 0.00428 * U));
  }
  c.restore();
  for (let i = 0; i < dust.length; i += gl ? 1 : 3) {
    let [a, r, h, s, l] = dust[i];
    let q = a + T * 0.22;
    let p = pos(
      q,
      rad + h * 2 + 0.27 * sin(q + T * 0.217) * sin(q * 3 + r * 4 + T * 0.13),
      h * 2 + 0.12 * cos(2 * q + 0.71 * T),
    );
    point(...p, s * 1.14, sin(q) > 0.06 ? mint : amber, l * 0.83);
  }
  for (let i = 0; i < tracks.length; i++) {
    let t = tracks[i],
      a = t.a + T * 0.19;
    record(
      i,
      pos(a, rad + t.d * 0.215, t.h * 3 + 0.16 * cos(2 * a + T * 0.57)),
      i % 2 ? mint : amber,
      t.s * 1.03,
      0.62,
    );
  }
  flush();
  ray(X, Y, U * 0.51, '#fff1ce', 0.88);
  let twins = [];
  for (let i = 0; i < 2; i++) {
    const p = pos((i ? 0 : PI) + orbitA, 0.886),
      [x, y, k] = project(...p),
      r = U * k * (0.385 + 0.165 * sqrt(abs(i ? newer : old) / max(1, abs(old), abs(newer))));
    nodes.push([x, y, r]);
    twins.push({ x, y, r, i, p });
  }
  for (let item of twins.sort((a, b) => a.p[2] - b.p[2])) {
    const { x, y, r, i } = item,
      hue = i ? '#ffb34f' : '#64cfff';
    add(x, y, r * 1.58, hue, 0.39);
    planet(
      'sunYear' + i,
      x,
      y,
      r,
      0.139 + i * 0.322 + T * 0.012 + dial * 0.052,
      i ? amber : mint,
      i ? [0.47, 0.51, 0.87] : [0.34, 0.19, 0.89],
      i ? 0.5 : -0.3,
      455,
    );
    c.save();
    c.shadowBlur = r * 0.14;
    c.shadowColor = hue;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.lineWidth = 1.1;
    c.strokeStyle = hue + 'ad';
    c.stroke();
    c.restore();
    ray(x - 0.51 * r, y - 0.86 * r, r * 0.56, hue, 1.27);
    const a = mobile ? 11 : clamp(U * 0.08, 11, 17);
    txt(labels[i], x, y, a, hue, 600, 'mono');
    txt(amount(i ? newer : old), x, y + a * 1.36, a * 1.14, '#fff9f0', 600, 'sans', 'center', 1.7 * r);
  }
}
