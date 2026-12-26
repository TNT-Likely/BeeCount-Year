function surface(pts, fill, contour, width = 1) {
  c.beginPath();
  for (let i = 0; i < pts.length; i++) c.lineTo(...pts[i]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (contour) {
    c.strokeStyle = contour;
    c.lineWidth = width;
    c.stroke();
  }
}
function vault(glaze = false) {
  chosenMoment();
  const t = galleryPose,
    selected = trail.exhibit,
    tint = artifacts[selected].color;
  const lean = clamp(sin(dial) * 0.24 + sx * 0.064, -0.32, 0.32),
    lookZ = Y - 0.089 * U;
  const v = (x, y, z) => {
    let a = 4.8 / (4.8 + z);
    return [X + ((x - (t - 1) * 1.273) * a + lean * z * 0.23) * U, lookZ + (y + incline * 0.12) * U * a];
  };
  const inner = U * 2.42;
  c.save();
  const l = X - inner,
    topY = lookZ - 1.87 * U;
  const grad = gradient(c.createLinearGradient(l, topY, X + inner, topY), [
    '#01050b00',
    '#091023cd',
    '#101429',
    '#071022e8',
    '#01050b00',
  ]);
  c.fillStyle = grad;
  c.fillRect(l, topY, inner * 2, 3.37 * U);
  add(X, lookZ - 0.47 * U, U * 1.82, tint, 0.32);
  const floorgrad = gradient(c.createLinearGradient(X, lookZ + 0.45 * U, X, lookZ + 1.55 * U), [
    '#071122f7',
    '#0a1125',
    '#080e1dbd',
    '#04071600',
  ]);
  surface([v(-4, 1, 4), v(4, 1, 4), v(4, 1, -2.4), v(-4, 1, -2.4)], floorgrad);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let j = -10; j <= 10; j++) {
    trace([v(j * 0.53, 1, 4), v(j * 0.53, 1, -2.4)], '#c1ddfc35', 0.66);
    trace([v(j * 0.53, -1.24, 4), v(j * 0.53, -1.24, -2.4)], '#f8c58733', 0.7);
  }
  for (let j = 0; j < 22; j++) {
    const z = j * 0.274 - 1.9;
    trace([v(-5, 1, z), v(5, 1, z)], j % 4 ? '#b1cdea2f' : '#ebbe824b', j % 4 ? 0.49 : 0.8);
  }
  for (let j = 0; j < 8; j++) {
    const z = j * 0.7 - 1.52;
    let arch = [v(-2.38, 1, z), v(-2.38, -0.01, z)];
    for (let k = 0; k <= 96; k++)
      arch.push(v(2.38 * cos(PI + (PI * k) / 96), 1.59 * sin(PI + (PI * k) / 96), z));
    arch.push(v(2.38, 1, z));
    trace(arch, j % 2 ? '#fae3bf76' : '#c68a4976', 1.29);
    for (let dir of [-1, 1]) {
      const [x, y] = v(2.36 * dir, 1, z);
      ray(x, y, U * 0.125, '#ffbd74', 0.75);
      let a = v(dir * 2.34, -0.41, z),
        b = v(dir * 2.34, 1, z);
      trace([a, b], tint + 'cc', 1.1);
      glow(a[0], (a[1] + b[1]) / 2, U * 0.024, tint, 0.47, 21);
    }
  }
  c.restore();
  nodes = [];
  const set = [];
  for (let j = 0; j < 3; j++) {
    const d = j - t,
      center = (j - 1) * 1.273,
      z = abs(d) * 1.5 + 0.07;
    const [x, y] = v(center, 0.016, z);
    const a = (clamp(1 - d * d * 0.077, 0.6, 1) * 4.8) / (4.8 + z),
      r = U * a;
    set.push({ x, y, r, j, d, center, z });
    nodes.push([x, y, r * 0.48]);
  }
  for (let k of set.sort((a, b) => b.z - a.z)) {
    const { x, y, r, j, d, z } = k,
      cur = artifacts[j],
      co = cur.color,
      on = j === selected,
      f = clamp(1 - abs(d) * 0.29, 0.35, 1),
      lit = trail.collected & badgeStep(j);
    c.save();
    c.translate(x, y);
    c.scale(1 - 0.12 * abs(d), 1);
    c.globalAlpha = f;
    add(0, r * 0.989, r * 0.65, co, 0.29);
    add(0, -r * 0.2, r * 0.972, co, on ? 0.24 : 0.1);
    let a = 0;
    for (let b = 0; b < 5; b++) {
      a = (0.44 + b * 0.024) * r;
      c.beginPath();
      c.moveTo(-a, 0.94 * r);
      c.lineTo(-a, -0.404 * r);
      c.arc(0, -0.404 * r, a, PI, TAU);
      c.lineTo(a, 0.94 * r);
      if (!b) {
        const w = gradient(c.createLinearGradient(0, -r, 0, r), [
          '#152938',
          co + '47',
          '#040a17',
          '#030615',
        ]);
        c.fillStyle = w;
        c.fill();
      }
      c.strokeStyle = co + (b ? (b === 2 ? 'aa' : '57') : 'b5');
      c.lineWidth = b === 2 ? max(r * 0.009, 0.7) : 0.74;
      c.stroke();
    }
    c.save();
    c.beginPath();
    c.moveTo(-0.435 * r, 0.933 * r);
    c.arc(0, -r * 0.405, 0.435 * r, PI, TAU);
    c.lineTo(0.435 * r, 0.933 * r);
    c.clip();
    for (let i = 0; i < 159; i++) {
      const dx = (rstatic(11 * j + 9 * i) - 0.5) * r,
        dy = (rstatic(17 * i + j) - 0.5) * r * 1.81;
      disk(dx, dy, rstatic(i * 68) * r * 0.0052, co + 'a6');
    }
    glow(0, r * 0.68, r * 0.4, co, 0.66, 0.066);
    const glowY = -0.073 * r + 0.035 * r * sin(T * 1.63 + j);
    c.save();
    c.translate(0, glowY);
    c.scale(r, r);
    if (j === 0) {
      glow(0, -0.02, 0.59, co, 0.65);
      const bd = gradient(c.createLinearGradient(0, -0.33, 0, 0.09), ['#fffde0', '#ffd284', '#ff7664']);
      disk(0, -0.142, 0.228, bd);
      for (let k = 0; k < 8; k++) {
        let pts = [];
        for (let i = 0; i <= 70; i++) {
          const u = i / 70 - 0.5,
            a = 0.075 * sin(u * 7 + k * 0.67) + 0.059 * sin(u * 23 + 2 * k) + 0.02 * cos(u * 43 + k);
          pts.push([u, 0.029 * k + a - 0.019]);
        }
        surface([...pts, [0.5, 0.44], [-0.5, 0.44]], '#091529', co + '78', 0.004);
      }
      c.beginPath();
      c.arc(0, 0.038, 0.242, 0, PI);
      c.fillStyle = '#160c0f';
      c.fill();
      c.strokeStyle = co;
      c.lineWidth = 0.012;
      c.stroke();
      trace(
        [
          [-0.259, 0.033],
          [0.257, 0.033],
        ],
        '#ffdeaf',
        0.031,
      );
      trace(
        [
          [-0.11, 0.291],
          [0.11, 0.291],
        ],
        '#ffca8d',
        0.024,
      );
      for (let j = 0; j < 3; j++) {
        let pts = [];
        for (let i = 0; i < 40; i++) {
          const t = i / 40;
          pts.push([-0.073 + j * 0.076 + 0.016 * cos(t * 8 + T * 2 + j * 2), 0.009 - 0.21 * t]);
        }
        trace(pts, '#fff7c7ad', 0.006);
      }
      trace(
        [
          [0.076, 0.019],
          [0.329, -0.224],
        ],
        '#fff0c8',
        0.011,
      );
      trace(
        [
          [0.052, 0.017],
          [0.253, -0.252],
        ],
        '#ffda95',
        0.011,
      );
    } else if (j === 1) {
      for (let j = 0; j < 17; j++) {
        let q = (PI * j) / 8.5 + T * 0.47,
          face = sin(q),
          p = [0.267 * cos(q), -0.044 + face * 0.109],
          side = [0.267 * cos(q + PI / 8.5), -0.044 + 0.109 * sin(q + PI / 8.5)];
        surface([[0, -0.455], p, side], face < 0 ? '#0b376f6e' : '#38d8be44', '#86fee6bd', 0.004);
        surface([[0, 0.36], p, side], face < 0 ? '#0d448e93' : '#42e8ce48', '#8eefff9a', 0.003);
      }
      glow(0, -0.066, 0.168, co, 0.92);
    } else {
      const w = 0.532,
        h = (w * 870) / 660;
      let q = $('#pass');
      c.rotate(0.062 * sin(T * 0.71));
      c.drawImage(q, -w * 0.5, -h * 0.57, w, h);
    }
    c.restore();
    const yText = 0.446 * r;
    txt(cur.caption, 0, yText, max(10, r * 0.082), lit ? '#fffbd8' : co, 600, 'serif', 'center', r * 0.76);
    txt(
      j === 1 ? recordRun + ' DAYS' : cur.date,
      0,
      yText + r * 0.119,
      max(8, r * 0.054),
      '#c1cbda',
      400,
      'mono',
      'center',
      r * 0.74,
    );
    c.restore();
    for (let i = 0; i < 3; i++) {
      const rr = 0.47 + i * 0.044,
        yt = 0.831 + i * 0.049;
      c.beginPath();
      c.ellipse(0, r * yt, rr * r, r * 0.064, 0, 0, TAU);
      c.fillStyle = '#060c1b';
      c.fill();
      c.strokeStyle = co + 'b0';
      c.lineWidth = 0.93;
      c.stroke();
    }
    glow(0, r * 0.824, r * 0.55, co, 0.86, 0.066);
    glow(0, r * 1.141, r * 0.218, co, 0.39, 1.44);
    if (lit) {
      ray(0, -0.739 * r, 0.14 * r, co, 1.54);
      txt('✦', 0, -0.705 * r, 0.126 * r, '#fff7da');
    }
    c.restore();
  }
  for (let i = 0; i < tracks.length; i++) {
    let f = tracks[i],
      j = i % 3,
      x = (j - 1) * 1.273 + f.d * 0.53,
      z = 0.35 + f.h * 5 + abs(j - t) * 1.5,
      yy = 1.01 - ((f.v + T * 0.053) % 1) * 1.82;
    let pt = v(x, yy, z);
    record(
      i,
      [(pt[0] - X) / U, (pt[1] - Y) / U, 0],
      artifacts[j].rgb,
      f.s * 0.9,
      0.46 + 0.37 * sin(f.a + T * 1.38),
    );
  }
  flush();
  c.restore();
}
function flower() {
  const wish = dreams[trail.dream],
    co = wish.accent,
    tone = wish.light,
    sz = 0.64 + 0.38 * sqrt(bloomPose / 20),
    scale = clamp(U / 140, 0.65, 1.9);
  const yaw = T * 0.141 + dial + sx * 0.27 + trail.dream * 0.31,
    up = clamp(0.994 + sy * 0.076 + incline, 0.79, 1.37),
    arcs = 7 + trail.dream;
  function petal(j, t, u) {
    let band = floor(j / arcs),
      v = band * 0.18,
      a = (j * TAU) / arcs + band * 0.39 + yaw;
    let w = sin(PI * t) ** 0.76,
      open = bloomPose / 20;
    const r = t * (1.38 - v * 2.13) * sz * (0.84 + 0.18 * open) + 0.06,
      b = u * w * (0.416 - v * 0.44) * sz;
    let h =
      -0.19 -
      0.57 * t +
      0.46 * sin(PI * t) -
      v * t +
      0.238 * w * u * u +
      0.218 * open * t +
      0.033 * sin(a * 3 + t * 5 + T);
    return [
      r * cos(a) - b * sin(a),
      h * cos(up) - (r * sin(a) + b * cos(a)) * sin(up),
      h * sin(up) + (r * sin(a) + b * cos(a)) * cos(up),
    ];
  }
  add(X, Y, U * 1.41, co, 0.28);
  add(X - 0.37 * U, Y + 0.12 * U, U * 1.14, '#3659f7', 0.23);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let j = 0; j < arcs * 3; j++) {
    for (let d = 0; d <= 14; d++) {
      const p = [],
        u = (d - 7) / 7;
      for (let k = 0; k <= 36; k++) p.push(project(...petal(j, k / 36, u)));
      c.globalAlpha = d === 0 || d === 14 ? 0.67 : d === 7 ? 0.55 : 0.19;
      trace(p, j >= arcs * 2 ? '#fff1ac' : j >= arcs ? '#77e3ff' : co, d % 7 ? 0.49 * scale : 1.12 * scale);
    }
  }
  for (let j = 0; j < 3; j++) {
    let p = [];
    for (let k = 0; k <= 200; k++)
      p.push(
        project(
          ...orbit(
            (k * TAU) / 200,
            1.47 + j * 0.071,
            0.018,
            0.077,
            clamp(0.73 + sin(j + T * 0.39) * 0.11, 0.55, 0.93),
          ),
        ),
      );
    c.globalAlpha = 0.22;
    trace(p, co, 0.89);
  }
  c.restore();
  for (let j = 0; j < dust.length; j += gl ? 2 : 4) {
    const [a, r, h, s, l] = dust[j];
    let i = j % (arcs * 3),
      t = (a / TAU + T * 0.112) % 1;
    let xyz = petal(i, t, clamp(h * 17, -1, 1));
    xyz[1] += h * 0.34;
    point(...xyz, s * 1.34 * scale, j % 7 ? (i >= arcs ? mint : tone) : ivory, l * 0.86);
  }
  for (let j = 0; j < tracks.length; j++) {
    const f = tracks[j],
      xyz = petal(j % (arcs * 3), (f.v + T * 0.057) % 1, f.d);
    record(j, xyz, j % 7 ? tone : ivory, f.s * scale, 0.8);
  }
  flush();
  ray(X, Y - U * 0.056, U * 0.5, '#ffe48e', 1.36);
  for (let i = 0; i < arcs; i++) {
    let p = project(...petal(i, 0.993, 0));
    ray(p[0], p[1], U * 0.109, co, 1);
  }
}
