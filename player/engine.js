'use strict';
const $ = (q) => document.querySelector(q),
  root = $('#universe'),
  screenCanvas = $('#stars'),
  sky = $('#cloud'),
  TAU = Math.PI * 2,
  { sqrt, cos, sin, abs, pow, sqrt: rootOf, PI, exp, min, max, floor, round, atan2, asin } = Math;
let c = screenCanvas.getContext('2d', { alpha: false }),
  W = 712,
  H = 600,
  D = 1,
  X = 450,
  Y = 300,
  U = 150,
  T = 0,
  slide = 0,
  sx = 0,
  sy = 0,
  speed = 0,
  mobile = false,
  seed = 7036,
  off = 0,
  bat = 0;
let hold = matchMedia('(prefers-reduced-motion: reduce)').matches,
  secret = true,
  idx = 0,
  category = 0,
  mon = 0,
  ticket = 0;
function rand() {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
}
function r(a = 0, b = 1) {
  return a + (b - a) * rand();
}
function clamp(x, a = 0, b = 1) {
  return min(b, max(a, x));
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
function ease(t) {
  return t * t * (3 - 2 * t);
}
function make(w, h = w) {
  let a = document.createElement('canvas');
  a.width = w;
  a.height = h;
  return a;
}
function gradient(g, arr) {
  arr.forEach((color, i) => g.addColorStop(i / (arr.length - 1), color));
  return g;
}
function disk(x, y, rad, color) {
  c.beginPath();
  c.arc(x, y, rad, 0, TAU);
  c.fillStyle = color;
  c.fill();
}
function glow(x, y, rad, color, alpha = 1, stretch = 1) {
  if (rad < 0.1 || alpha <= 0) return;
  c.save();
  c.globalAlpha *= clamp(alpha);
  c.translate(x, y);
  c.scale(1, stretch);
  const f = c.createRadialGradient(0, 0, 0, 0, 0, rad);
  f.addColorStop(0, color);
  f.addColorStop(0.21, color + '9c');
  f.addColorStop(0.57, color + '32');
  f.addColorStop(1, color + '00');
  disk(0, 0, rad, f);
  c.restore();
}
function ray(x, y, rad, color, p = 1) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  glow(x, y, rad, color, 0.16 * p);
  glow(x, y, rad * 0.53, color, 0.38 * p);
  glow(x, y, rad * 1.77, color, 0.41 * p, 0.013);
  glow(x, y, rad * 0.25, '#ffe6b6', 0.48 * p, 0.1);
  c.translate(x, y);
  c.rotate(PI / 2);
  glow(0, 0, rad * 0.32, color, 0.53 * p, 0.034);
  glow(0, 0, rad * 0.085, '#fff2cf', 0.9 * p);
  disk(0, 0, max(rad * 0.028, 0.84), '#fff9ee');
  c.restore();
}
function trace(pts, col, width = 1, close = false) {
  if (!pts.length) return;
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  if (close) c.closePath();
  c.strokeStyle = col;
  c.lineWidth = width;
  c.stroke();
}
function add(x, y, rad, col, opacity) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  glow(x, y, rad, col, opacity);
  c.restore();
}
function project(x, y, z, sc = U, cx = X, cy = Y) {
  const k = 8.4 / (8.4 - z);
  return [cx + sc * x * k, cy + sc * y * k, k];
}
function spin(x, y, z, a, b) {
  const xx = x * cos(a) - z * sin(a),
    zz = z * cos(a) + x * sin(a);
  return [xx, y * cos(b) - zz * sin(b), zz * cos(b) + y * sin(b)];
}
let tex, texW, texH;
function readMap() {
  const m = $('#atlas');
  texW = m.naturalWidth;
  texH = m.naturalHeight;
  const b = make(texW, texH).getContext('2d', { willReadFrequently: true });
  b.drawImage(m, 0, 0);
  tex = b.getImageData(0, 0, texW, texH).data;
}
// A unit sphere, projected per texel. Cache normals and sunlight separately from the moving longitude.
const orbs = new Map();
function planet(
  key,
  x,
  y,
  rad,
  rotate = 0,
  lit = [1, 0.62, 0.29],
  dark = [0.29, 0.52, 0.9],
  tilt = -0.4,
  res = 208,
) {
  if (rad < 1) return;
  let obj = orbs.get(key);
  if (!obj) {
    const size = res,
      nn = size * size,
      buf = make(size),
      cx = buf.getContext('2d'),
      data = cx.createImageData(size, size);
    const uv = new Int32Array(nn),
      lighting = new Float32Array(nn * 5),
      a = cos(tilt),
      b = sin(tilt);
    for (let j = 0, k = 0; j < size; j++)
      for (let i = 0; i < size; i++, k++) {
        let xx = ((i + 0.5) / size) * 2 - 1,
          yy = ((j + 0.5) / size) * 2 - 1,
          rr = xx * xx + yy * yy;
        if (rr > 1) {
          uv[k] = -1;
          continue;
        }
        let z = sqrt(1 - rr),
          hx = xx * a + yy * b,
          hy = yy * a - xx * b;
        const u = atan2(hx, z) / TAU + 0.5,
          v = asin(hy) / PI + 0.5;
        uv[k] = min(texH - 1, floor(v * texH)) * texW + floor(u * texW);
        const hero = key.startsWith('sun'),
          facing = -xx * 0.5 - yy * 0.866,
          normal = facing * (hero ? 0.775 : 0.893) - z * (hero ? 0.632 : 0.45);
        let light = pow(clamp(normal + 0.032), 0.68),
          edge = exp(-7.4 * z),
          atmo = exp(-3.74 * z) * (0.06 + pow(clamp(facing + 0.04), 4) * 1.16);
        let shadow = 0.3 + 0.7 * clamp((0.2 - normal) * 2);
        lighting[k * 5] = light * 1.43;
        lighting[k * 5 + 1] = 1.15 * atmo + edge * 1.85 * (0.44 + 0.65 * facing);
        lighting[k * 5 + 2] = (0.04 + 0.14 * clamp(hx + 0.2) + 0.15 * clamp(-hy)) * (0.96 - 0.67 * light);
        lighting[k * 5 + 3] =
          edge * (0.34 - 0.38 * facing) + 0.33 * pow(1 - z, 2.2) * clamp(0.28 + 0.45 * hx - 0.4 * hy);
        lighting[k * 5 + 4] = shadow * (hero ? 1.5 : 0.47);
        data.data[k * 4 + 3] = 255 * clamp((1 - rr) * size * 0.24);
      }
    obj = { buf, cx, data, uv, lighting, last: NaN };
    orbs.set(key, obj);
  }
  const { buf, cx, data, uv, lighting: g } = obj,
    shift = round((((rotate % 1) + 1) % 1) * texW);
  if (obj.last !== shift || obj.tone !== lit[1]) {
    obj.last = shift;
    obj.tone = lit[1];
    const dst = data.data;
    for (let k = 0, t = 0; k < uv.length; k++, t += 5) {
      let p = uv[k];
      if (p < 0) continue;
      let u = (p + ((p % texW) + shift >= texW ? shift - texW : shift)) * 4;
      let h = tex[u],
        lights = tex[u + 1],
        glare = g[t + 1],
        shine = (61 + h * 0.92) * g[t],
        detail = (18 + h * 0.56) * g[t + 2],
        ocean = detail + g[t + 3] * 186;
      let gold = shine + glare * 244 + lights * g[t + 4],
        white = glare * 32 + max(0, shine - 136) * 0.31;
      const j = k * 4;
      dst[j] = 4 + gold * lit[0] + ocean * dark[0] + white;
      dst[j + 1] = 5 + gold * lit[1] + ocean * dark[1] + white;
      dst[j + 2] = 10 + gold * lit[2] + ocean * dark[2] + white;
    }
    cx.putImageData(data, 0, 0);
  }
  c.drawImage(buf, x - rad, y - rad, rad * 2, rad * 2);
}
const field = Array.from({ length: 1910 }, () => [
  rand(),
  rand(),
  pow(rand(), 4) * 1.36 + 0.2,
  r(0, TAU),
  rand(),
]);
function background() {
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.fillStyle = '#030610';
  c.fillRect(0, 0, W, H);
  let w = max(W * 1.14, H * 1.77),
    h = w * 0.5625;
  c.globalAlpha = 0.9;
  c.drawImage(sky, (W - w) * (mobile ? 0.59 : 0.5) + sx * 8, (H - h) * 0.5 + sy * 8, w, h);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'lighter';
  glow(X + 0.24 * U, Y - 0.14 * U, 2.7 * U, '#20518d', 0.16);
  for (let i = 0; i < field.length; i++) {
    const [u, v, rad, a, z] = field[i];
    let xx = (u - 0.5) * W * 1.14,
      yy = (v - 0.5) * H * 1.16,
      k = 1 + speed * z * 1.35;
    let x = W * 0.5 + xx * k + sx * (8 + z * 26) + cos(T * 0.04 + a) * 3,
      y = H * 0.5 + yy * k + sy * (8 + z * 26) + sin(T * 0.04 + a) * 2;
    if (x < 0 || x > W || y < 0 || y > H) continue;
    let size = rad * (0.28 + z * 0.57) * (mobile ? 0.79 : 1);
    c.globalAlpha = (0.38 + 0.22 * sin(a + T * (0.52 + 0.84 * z))) * (0.52 + rad * 0.42);
    let color = z < 0.23 ? '#ffc180' : z > 0.58 ? '#badaff' : '#ffffff';
    if (speed > 0.02) {
      c.strokeStyle = color;
      c.lineWidth = max(0.3, size * 0.8);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + xx * speed * z * 0.17, y + yy * speed * z * 0.17);
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fillRect(x, y, size, size);
    }
    if (i % 119 === 3) ray(x, y, rstatic(i) * 7 + 4, color, 0.74);
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
}
function rstatic(i) {
  let t = sin(i * 134.6) * 721.51;
  return t - floor(t);
}
// Perspective 3D particle renderer. Geometry and motion are shared with a software path for previews.
const fx = make(1),
  MAX = 30000,
  verts = new Float32Array(MAX * 8);
let gl = null,
  buffer,
  count = 0,
  pipeline;
function setupGPU() {
  try {
    gl = fx.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
    });
    if (!gl) return;
    function shader(type, source) {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      return s;
    }
    const pipelineV = shader(
      gl.VERTEX_SHADER,
      `#version 300 es
 layout(location=0) in vec4 pos;
 layout(location=1) in vec4 tint;
 uniform vec4 projection;
 uniform vec3 focus;
 out vec4 color;
 void main(){
 float sz=8.4/(8.4-pos.z);
 vec2 xy=focus.xy+projection.z*sz*pos.xy;
 gl_Position=vec4(xy/projection.xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
 gl_PointSize=max(1.,pos.w*projection.w*sz*3.5);
 float occ=pos.z<0.?smoothstep(focus.z-1.,focus.z+1.,length(xy-focus.xy)):1.;
 color=vec4(tint.rgb*tint.a*occ,tint.a*occ);
 }`,
    );
    const pipelineF = shader(
      gl.FRAGMENT_SHADER,
      `#version 300 es
 precision highp float;
 in vec4 color;
 out vec4 frag;
 void main(){
 vec2 q=gl_PointCoord-.5;
 float d=dot(q,q);
 float g=exp(-d*96.)+.135*exp(-d*15.);
 frag=color*g;
 }`,
    );
    pipeline = gl.createProgram();
    gl.attachShader(pipeline, pipelineV);
    gl.attachShader(pipeline, pipelineF);
    gl.linkProgram(pipeline);
    if (!gl.getProgramParameter(pipeline, gl.LINK_STATUS)) throw Error('GPU');
    gl.useProgram(pipeline);
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, verts.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 2; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    fx.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      gl = null;
    });
  } catch (e) {
    gl = null;
  }
}
function point(x, y, z, diam, col, a) {
  if (a <= 0.002 || count >= MAX) return;
  let j = count++ * 8;
  verts[j] = x;
  verts[j + 1] = y;
  verts[j + 2] = z;
  verts[j + 3] = diam;
  verts[j + 4] = col[0];
  verts[j + 5] = col[1];
  verts[j + 6] = col[2];
  verts[j + 7] = a;
}
const dots = new Map();
function glowing(col) {
  let key = col.join(':');
  if (dots.has(key)) return dots.get(key);
  let s = make(48),
    d = s.getContext('2d'),
    g = d.createRadialGradient(24, 24, 0, 24, 24, 24);
  let rgb = col.map((i) => round(i * 255)).join(',');
  for (let [t, o] of [
    [0, 1],
    [0.13, 0.84],
    [0.3, 0.21],
    [0.52, 0.055],
    [1, 0],
  ])
    g.addColorStop(t, 'rgba(' + rgb + ',' + o + ')');
  d.fillStyle = g;
  d.fillRect(0, 0, 48, 48);
  dots.set(key, s);
  return s;
}
function flush(occlude = 0) {
  if (!count) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  if (gl) {
    const a = gl;
    let ratio = min(1.65, D);
    if (fx.width !== round(W * ratio) || fx.height !== round(H * ratio)) {
      fx.width = round(W * ratio);
      fx.height = round(H * ratio);
      a.viewport(0, 0, fx.width, fx.height);
    }
    a.clearColor(0, 0, 0, 0);
    a.clear(a.COLOR_BUFFER_BIT);
    a.uniform4f(a.getUniformLocation(pipeline, 'projection'), W, H, U, ratio);
    a.uniform3f(a.getUniformLocation(pipeline, 'focus'), X, Y, occlude);
    a.bufferSubData(a.ARRAY_BUFFER, 0, verts, 0, count * 8);
    a.drawArrays(a.POINTS, 0, count);
    c.drawImage(fx, 0, 0, W, H);
  } else {
    const v = verts,
      alpha = c.globalAlpha;
    for (let j = 0; j < count * 8; j += 8) {
      const k = 8.4 / (8.4 - v[j + 2]),
        dx = v[j] * U * k,
        dy = v[j + 1] * U * k;
      if (v[j + 2] < 0 && dx * dx + dy * dy < occlude * occlude) continue;
      const x = X + dx,
        y = Y + dy,
        s = v[j + 3] * k;
      if (x < 0 || x > W || y < 0 || y > H) continue;
      c.globalAlpha = clamp(v[j + 7]) * alpha;
      if (s < 1.6) {
        c.fillStyle = v[j + 4] < 0.72 ? '#88d5ff' : v[j + 6] > 0.64 ? '#ffefd8' : '#ffac54';
        c.fillRect(x, y, max(0.48, s * 0.92), max(0.48, s * 0.92));
      } else {
        let a = glowing([v[j + 4], v[j + 5], v[j + 6]]);
        c.drawImage(a, x - s * 1.8, y - s * 1.8, s * 3.6, s * 3.6);
      }
    }
  }
  c.restore();
  count = 0;
}

function txt(
  s,
  x,
  y,
  size,
  col = '#fff0d7',
  weight = 500,
  face = 'sans',
  align = 'center',
  limit = Infinity,
) {
  c.save();
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = col;
  const font =
    face === 'serif'
      ? '"Songti SC","STSong","Noto Serif CJK SC",serif'
      : face === 'mono'
        ? 'Menlo,monospace'
        : '"Avenir Next","PingFang SC","Microsoft YaHei",sans-serif';
  c.font = weight + ' ' + size + 'px ' + font;
  if (c.measureText(s).width > limit)
    c.font = weight + ' ' + floor((size * limit) / c.measureText(s).width) + 'px ' + font;
  c.fillText(s, x, y);
  c.restore();
}

function look() {
  return {
    color: [1, 0.685, 0.37],
    shadow: [0.27, 0.58, 1],
    hex: '#ffaf57',
    roll: -0.443 + 0.08 * sin(R.active),
    pitch: 0.18 + (0.09 * R.active) / orbitDays.length,
    turn: (R.entries % 100) / 100,
  };
}
