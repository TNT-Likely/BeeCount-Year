// Appended to the player's sphere renderer and ring stage inside createOrbitArt.
const phase = 1;
const gold = {
  color: [1, 0.7, 0.4],
  shadow: [0.24, 0.55, 0.99],
  hex: '#ffb655',
  roll: -0.4,
  pitch: 0.215,
  turn: 0.46,
};
const sea = {
  color: [0.43, 0.81, 1],
  shadow: [0.46, 0.34, 0.86],
  hex: '#71cfff',
  roll: 0.26,
  pitch: 0.2,
  turn: 0.18,
};
const violet = {
  color: [0.92, 0.57, 1],
  shadow: [0.43, 0.31, 0.82],
  hex: '#db8dff',
  roll: -0.42,
  pitch: 0.24,
  turn: 0.71,
};
const wishes = [sea, gold, violet];
let ink = gold;
function look() {
  return ink;
}
function ringedPlanet(x, y, radius, tone) {
  X = x;
  Y = y;
  U = radius;
  ink = tone;
  hero();
}

function comet() {
  const x = X - 0.82 * U,
    y = Y + 0.34 * U;
  c.save();
  c.translate(x, y);
  c.rotate(-0.38);
  c.globalCompositeOperation = 'lighter';
  glow(1.1 * U, 0, 2.2 * U, '#4f8cff', 0.44, 0.21);
  const trail = gradient(c.createLinearGradient(0, 0, U * 3.5, 0), [
    '#efffff',
    '#78dfff',
    '#7d6bff80',
    '#926bff00',
  ]);
  for (let i = 1; i <= 360; i++) {
    const end = (1.4 + 2.1 * rstatic(i)) * U;
    const spread = (rstatic(i + 401) + rstatic(i + 1604) - 1) * end * 0.42;
    c.globalAlpha = 0.02 + 0.17 * rstatic(i + 802);
    c.strokeStyle = trail;
    c.lineWidth = U * (0.002 + 0.013 * rstatic(i + 1203));
    c.beginPath();
    c.moveTo(0, (rstatic(i + 2005) - 0.5) * U * 0.22);
    c.quadraticCurveTo(end * 0.41, spread * 0.25 + U * 0.13, end, spread - U * 0.12);
    c.stroke();
    const t = 0.26 + rstatic(i + 2406) * 0.62;
    disk(end * t, spread * t, U * 0.011, '#c3dcff');
  }
  c.restore();
  add(x, y, U * 1.17, '#5388ff', 0.88);
  ray(x, y, U * 1.03, '#92eaff', 2);
  add(x, y, U * 0.43, '#eeffff', 1);
}

function sun() {
  planet('profile', X, Y, U, 0.82, [1, 0.47, 0.18], [0.92, 0.35, 0.19], -0.4, 396);
  c.save();
  c.globalCompositeOperation = 'lighter';
  glow(X, Y, 2.65 * U, '#ff6320', 0.93);
  for (let i = 1; i <= 320; i++) {
    const a = (i * TAU) / 320;
    const radius = U * (0.95 + 0.07 * rstatic(i + 901));
    c.globalAlpha = 0.03 + 0.26 * rstatic(i);
    glow(X + radius * cos(a), Y + radius * sin(a), U * (0.06 + 0.31 * rstatic(i + 500)), '#ff8328');
  }
  c.restore();
  add(X, Y, U * 2.03, '#ff920d', 0.95);
  ray(X - U * 0.8, Y - U * 0.6, U, '#ffe69c', 1.5);
}

function newborn() {
  const paths = [
    [1.44, -0.31],
    [1.77, 0.22],
  ];
  add(X, Y, U * 1.98, '#31f9cc', 0.55);
  for (const [radius, angle] of paths) {
    trace(curve(radius, PI, TAU, angle, 0.43), '#8cffe452', 0.75);
    const [x, y] = project(...orbit(PI + 0.22, radius, 0, angle, 0.43));
    ray(x, y, U * 0.29, '#adffe9', 1.5);
  }
  planet('profile', X, Y, U * 0.86, 0.36, [0.49, 1, 0.77], [0.27, 0.71, 0.95], -0.4, 396);
  ray(X - U * 0.43, Y - U * 0.74, U * 0.84, '#85ffd8', 1.55);
  for (const [radius, angle] of paths) {
    trace(curve(radius, 0, PI, angle, 0.43), '#8cffe488', 0.95);
  }
  planet('moon', X + U * 1.17, Y - U * 0.52, U * 0.22, 0.42, gold.color, gold.shadow, -0.4, 128);
}

function blackHole() {
  ringedPlanet(X, Y, U, violet);
  const edge = c.createRadialGradient(X, Y, 0.66 * U, X, Y, 1.08 * U);
  edge.addColorStop(0, '#02010a');
  edge.addColorStop(0.7, '#080417');
  edge.addColorStop(0.8, '#e283ff');
  edge.addColorStop(0.84, '#fffdd8');
  edge.addColorStop(1, '#843bff00');
  disk(X, Y, U * 1.08, edge);
  c.save();
  c.translate(X, Y);
  c.rotate(violet.roll);
  c.globalCompositeOperation = 'lighter';
  glow(0, U * 0.09, 2.35 * U, violet.hex, 0.78, 0.12);
  c.restore();
  for (const [angle, radius, height, size, light] of dust) {
    if (angle > PI) continue;
    const p = orbit(angle, radius, height, violet.roll, 0.045);
    point(...p, size * 0.83, light > 0.74 ? ivory : violet.color, light * 0.85);
  }
  flush();
}

function paintProfile(index, x, y, radius) {
  X = x;
  Y = y;
  U = radius;
  switch (index) {
    case 0:
      return comet();
    case 2:
      return sun();
    case 3:
      return ringedPlanet(X, Y, U, sea);
    case 4:
      return newborn();
    case 5:
      return blackHole();
    default:
      return ringedPlanet(X, Y, U, gold);
  }
}

const columns = [0.27, 0.73];

function paint({ kind, sender, guest, index, guess, actual }) {
  if (!tex) readMap();
  X = W * 0.5;
  Y = H * 0.302;
  U = min(W / 5.5, H * 0.164);
  mobile = W < 490;
  background();
  if (kind === 'compare') {
    const radius = min(W * 0.095, H * 0.067);
    paintProfile(guess, W * columns[0], H * 0.24, radius);
    paintProfile(actual, W * columns[1], H * 0.24, radius);
    return;
  }
  if (kind === 'pair') {
    const radius = min(W / 6.95, H * 0.116);
    const left = wishes[sender],
      right = wishes[guest];
    ringedPlanet(W * 0.5 - radius * 1.31, H * 0.269, radius, { ...left, roll: -0.42 });
    ringedPlanet(W * 0.5 + radius * 1.31, H * 0.323, radius * 0.9, {
      ...right,
      roll: 0.26,
      turn: right.turn + 0.25,
    });
    ray(W * 0.5, H * 0.297, radius * 0.56, '#ffd995', 1.4);
    return;
  }
  paintProfile(kind === 'profile' ? index : 1, X, Y, U);
}

function draw(scene) {
  if (!root.clientWidth || !root.clientHeight) return;
  W = root.clientWidth;
  H = root.clientHeight;
  D = min(2, devicePixelRatio || 1);
  screenCanvas.width = round(W * D);
  screenCanvas.height = round(H * D);
  c.setTransform(D, 0, 0, D, 0, 0);
  paint(scene);
}

// Balance two lines at a word or CJK character boundary, keeping punctuation on the preceding line.
function caption(text, english, y, quote = false) {
  c.font = quote
    ? '600 20px "Songti SC","STSong","Noto Serif CJK SC",serif'
    : '400 17px "Avenir Next","PingFang SC","Microsoft YaHei",sans-serif';
  const parts = english ? text.split(' ') : text.match(/.[，。、！？；：」”]?/gu);
  const space = english ? ' ' : '';
  let rows = [text];
  let width = c.measureText(text).width;
  if (width > 456) {
    for (let i = 1; i < parts.length; i++) {
      const left = parts.slice(0, i).join(space);
      const right = parts.slice(i).join(space);
      const longest = max(c.measureText(left).width, c.measureText(right).width);
      if (longest < width) {
        width = longest;
        rows = [left, right];
      }
    }
  }
  rows.forEach((row, i) => {
    const center = y + (i - (rows.length - 1) / 2) * (quote ? 27 : 25);
    if (quote) txt(row, 270, center, 20, '#ffd695', 600, 'serif', 'center', 456);
    else txt(row, 270, center, 17, '#d2dcec', 400, 'sans', 'center', 456);
  });
}

function poster(scene) {
  const { year, title, line, label, qr, host, lang, kind, scan, names, labels, motto } = scene;
  const saved = { c, W, H, D, X, Y, U, mobile, ink };
  const paper = make(1080, 1440);
  try {
    c = paper.getContext('2d');
    W = 540;
    H = 720;
    D = 2;
    c.scale(D, D);
    paint(scene);
    c.fillStyle = gradient(c.createLinearGradient(0, 280, 0, 690), ['#05091900', '#050919ef']);
    c.fillRect(0, 280, W, H - 280);

    const english = lang === 'en';
    const traditional = lang === 'zh-TW';
    const pair = english ? 'Two Stars, One Plan' : traditional ? '雙 星 之 約' : '双 星 之 约';
    const profile = english ? 'Spending Personality' : traditional ? '消 費 人 格' : '消 费 人 格';
    const brand = english ? 'A Year in Orbit' : traditional ? '一 筆 一 光 年' : '一 笔 一 光 年';
    const source = kind === 'compare' ? label : kind === 'pair' ? pair : profile;
    const heading = String(year).split('').join(' ') + '    /    ' + source;
    txt(heading, 270, 55, 15, '#ffda98', 600, 'serif', 'center', 460);
    if (kind === 'compare') {
      columns.forEach((position, i) => {
        const x = round(position * W);
        txt(labels[i], x, 268, 16, '#c4d6ed', 500, 'sans', 'center', 210);
        txt(names[i], x, 305, 25, '#ffdc9d', 600, 'serif', 'center', 216);
      });
      txt(title, 270, 396, 33, '#fff0d4', 600, 'serif', 'center', 466);
      caption(line, english, 464);
    } else if (kind === 'profile' && motto) {
      txt(label, 270, 342, 16, '#ffcf89', 500, 'sans', 'center', 450);
      txt(title, 270, 388, 35, '#fff0d4', 600, 'serif', 'center', 466);
      caption(line, english, 441);
      caption(traditional ? '「' + motto + '」' : '“' + motto + '”', english, 504, true);
    } else {
      txt(label, 270, 377, 18, '#ffcf89', 500, 'sans', 'center', 450);
      txt(title, 270, 431, 34, '#fff0d4', 600, 'serif', 'center', 466);
      caption(line, english, 489);
    }

    trace(
      [
        [72, 549],
        [468, 549],
      ],
      '#ffde9959',
      0.8,
    );
    txt(brand + '   /   BeeCount', 194, 597, 17, '#ffe0a6', 600, 'serif', 'center', 245);
    txt(scan, 194, 633, 16, '#f2efdc', 500, 'sans', 'center', 245);
    txt(host, 194, 664, 14, '#a7bfdc', 400, 'mono', 'center', 245);
    // 37 modules (including the quiet zone) at exactly six physical pixels per module.
    c.imageSmoothingEnabled = false;
    c.drawImage(qr, 350, 575, 111, 111);
    return paper.toDataURL('image/png');
  } finally {
    ({ c, W, H, D, X, Y, U, mobile, ink } = saved);
  }
}

return { draw, poster };
