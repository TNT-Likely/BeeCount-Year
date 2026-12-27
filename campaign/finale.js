function drawFinale(progress) {
  if (hold) {
    home();
    return;
  }
  const gather = clamp(progress / 0.48);
  const formed = ease(clamp((progress - 0.34) / 0.14));
  const flight = ease(clamp((progress - 0.66) / 0.34));
  const x = X + U * (1.12 * flight - 0.16 * sin(TAU * flight));
  const y = Y - U * (1.48 * flight + 0.12 * sin(TAU * flight));
  const scale = 1 - 0.97 * flight;
  c.save();
  c.translate(x, y);
  c.rotate(0.27 * sin(PI * flight));
  c.scale(scale, scale);
  c.translate(-X, -Y);

  // Each speck follows the same wing and body coordinates as the resting bee.
  if (gather < 1) {
    const yaw = sx * 0.27 + sin(T * 0.63) * 0.133 + sin(dial) * 0.76;
    const pitch = sy * 0.19 + incline * 0.52;
    const flap = 0.21 + 0.27 * sin(T * 3.56);
    const size = clamp(U / 187, 0.71, 1.49);
    for (let i = 0; i < beeData.length; i += gl ? 2 : 4) {
      const particle = beeData[i];
      const track = tracks[i % tracks.length];
      const delay = 0.3 * track.v;
      const blend = ease(clamp((gather - delay) / (0.87 - delay)));
      const angle = track.a + i * 0.0023 + gather * 1.4;
      const radius = 0.32 + 2.5 * track.v;
      const [bx, by, bz] = beePos(particle, yaw, pitch, flap);
      point(
        lerp(cos(angle) * radius, bx, blend),
        lerp(sin(angle) * radius * 0.72, by, blend),
        lerp(track.d * 2.4, bz, blend),
        particle[4] * size,
        particle[3],
        (1 - formed) * (0.22 + 0.54 * blend) * (0.86 + 0.14 * cos(i + T * 2)),
      );
    }
    flush();
  }
  if (formed > 0) {
    c.globalAlpha *= formed * (1 - ease(clamp((flight - 0.82) / 0.18)));
    home();
  }
  c.restore();
  if (flight > 0.68) ray(x, y, U * 0.34, '#ffdb8c', ease((flight - 0.68) / 0.32));
}

function moviePoster(wish) {
  const { name, motto } = OrbitPersonality.profile(OrbitPersonality.fromStory(R), locale);
  const saved = { c, W, H, D, X, Y, U, T, speed, sx, sy, dial, incline, mobile, phase };
  const positions = tracks.map(({ x, y, z }) => [x, y, z]);
  const paper = make(1080, 1440);
  try {
    c = paper.getContext('2d');
    W = paper.width;
    H = paper.height;
    D = 1;
    X = 540;
    Y = 359;
    U = 224;
    T = 0.55;
    phase = 1;
    mobile = false;
    speed = sx = sy = dial = incline = 0;
    background();
    home();
    c.fillStyle = gradient(c.createLinearGradient(0, 540, 0, 1290), ['#05091900', '#050919f2']);
    c.fillRect(0, 540, W, H - 540);
    txt(String(R.year).split('').join(' '), X, 734, 32, '#ffd493', 500, 'mono');
    txt(name, X, 829, 92, '#fff0d4', 600, 'serif', 'center', 948);
    txt(motto, X, 928, 39, '#ffe2b3', 500, 'sans', 'center', 932);
    txt(wish, X, 1000, 36, '#d2dcec', 400, 'sans', 'center', 948);
    trace(
      [
        [140, 1080],
        [940, 1080],
      ],
      '#ffde9959',
      1.5,
    );
    const scan = L('Scan to find your planet', '扫码测测你的星球', '掃碼測測你的星球');
    txt(scan, 390, 1209, 38, '#ffdea3', 500, 'sans', 'center', 490);
    txt('@HOST@', 390, 1285, 30, '#b4c8e8', 400, 'mono', 'center', 490);
    c.imageSmoothingEnabled = false;
    c.drawImage(inviteMark, 701, 1135, 222, 222);
    return paper.toDataURL('image/png');
  } finally {
    ({ c, W, H, D, X, Y, U, T, speed, sx, sy, dial, incline, mobile, phase } = saved);
    for (const [i, track] of tracks.entries()) [track.x, track.y, track.z] = positions[i];
  }
}
