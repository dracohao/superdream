// Aqua Hideout • the pump floor and the submerged lock
export const name = "Aqua Hideout B2F";
export const indoor = true;
// Matt, Grunt4, Grunt6 and Grunt8. #3 belongs to the pickup system.
// #4 is driven by SurfRide and graphic 141, with no human stand-in.
export const actors = { 1: 2, 2: 3, 4: 0, 5: 4, 6: 3 };

export default function launchBay({ T, root, map, random }) {
  const { PI, cos, sin, max, min, floor, abs, exp, hypot, round, ceil } = Math;
  const tau = 2 * PI,
    sides = [-1, 1],
    smooth = T.MathUtils.smoothstep;
  const { tile, solid, warps, width, height } = map;
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const range = (a, b) => a + (b - a) * random();
  const palette = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const tint = (c, l) => color(c).clone().multiplyScalar(l);
  const mix = (a, b, t) =>
    color(a)
      .clone()
      .lerp(color(b), min(1, max(0, t)));
  const ink = 0x101c34,
    pitch = 0x132b41,
    navy = 0x233f60,
    sea = 0x1a627d;
  const iron = 0x516c89,
    zinc = 0x7797ad,
    silver = 0xacc8d2,
    shell = 0xe1ede3;
  const blue = 0x2673ae,
    teal = 0x12858c,
    jade = 0x38c4bc,
    azure = 0x42bdec;
  const plum = 0x602d40,
    rust = 0x9e472e,
    copper = 0xd76d30,
    amber = 0xffad35;
  const gold = 0xffce60,
    cream = 0xffefbb,
    red = 0xcd3c36,
    coral = 0xff6848;
  const ice = tint(0x83faff, 1.95),
    lamp = tint(0xdefff9, 2.27),
    sun = tint(0xffdb76, 2.12);
  const signal = tint(0xff6248, 2.3);

  // Build continuous lathed and swept surfaces first. Split into the region
  // compiler's culling cells only after resolving the shared edge normals.
  const pos = [],
    rgb = [],
    indices = [];
  const frame = new T.Matrix4(),
    p = new T.Vector3();
  const next = () => pos.length / 3;
  function local(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, scale = 1) {
    const old = frame.clone();
    frame.multiply(
      new T.Matrix4()
        .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
        .scale(p.setScalar(scale))
        .setPosition(x, y, z),
    );
    draw();
    frame.copy(old);
  }
  function point(x, y, z, c, l = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    const a = color(c);
    rgb.push(a.r * l, a.g * l, a.b * l);
    return pos.push(p.x, p.y, p.z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    indices.push(a, b, d, b, c, d);
  }
  function connect(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, flip = false) {
    for (let i = 1; i < n - 1; i++) {
      if (flip) indices.push(a, a + i, a + i + 1);
      else indices.push(a, a + i + 1, a + i);
    }
  }
  // Clockwise cross sections viewed from above. Warm bounce catches the
  // curved edges even on the unlit side of a drum.
  function turn(x, y, z, rows, n = 14, depth = 1) {
    let prev;
    for (const [h, r, c] of rows) {
      const a = next();
      for (let j = 0; j < n; j++) {
        const t = (tau * j) / n;
        point(
          x + r * cos(t),
          y + h,
          z + r * depth * sin(t),
          c,
          0.85 + 0.15 * sin(t + 0.7) + 0.25 * max(0, cos(3 * t - 0.45)) ** 8,
        );
      }
      if (prev !== undefined) connect(prev, a, n);
      prev = a;
    }
    cap(prev, n);
  }
  function dial(x, y, z, rows, n, scale = 1) {
    local(x, y, z, () => turn(0, 0, 0, rows, n), 0, PI / 2, 0, scale);
  }
  function pin(x, y, z, r, h, c, n = 8) {
    turn(
      x,
      y,
      z,
      [
        [0, r, c],
        [h, r * 0.92, c],
      ],
      n,
    );
  }
  function stroke(nodes, r, c, n = 6, loop = false) {
    const path = nodes.map(([x, y, z]) => new T.Vector3(x, y, z));
    const m = path.length,
      a = next();
    let u = new T.Vector3(1, 0, 0);
    for (let i = 0; i < m; i++) {
      const t = path[i + 1] ?? path[loop ? 0 : m - 1];
      const axis = t
        .clone()
        .sub(path[i - 1] ?? path[loop ? m - 1 : 0])
        .normalize();
      if (abs(axis.dot(u)) > 0.98) u.set(0, 1, 0);
      const v = u.cross(axis).normalize();
      u = axis.clone().cross(v);
      const [x, y, z, w = r, k = c] = nodes[i];
      const start = next();
      for (let j = 0; j < n; j++) {
        const s = (tau * j) / n,
          h = w * cos(s),
          d = w * sin(s);
        point(
          x + u.x * h + v.x * d,
          y + u.y * h + v.y * d,
          z + u.z * h + v.z * d,
          k,
          0.91 + 0.09 * cos(2 * s),
        );
      }
      if (i) connect(start - n, start, n);
    }
    if (loop) connect(next() - n, a, n);
    else {
      cap(a, n, true);
      cap(next() - n, n);
    }
  }
  const rod = (a, b, r, c, n) => stroke([a, b], r, c, n);
  function ring(x, y, z, r, w, c, n = 20) {
    stroke(
      seq(n, (i) => [x + r * cos((tau * i) / n), y, z + r * sin((tau * i) / n)]),
      w,
      c,
      6,
      true,
    );
  }
  // Radiused pressed panels, gasketed at the foot with a brighter rolled lip.
  function panel(x, y, z, w, h, d, c, b = 0.047) {
    const r = min(b, w * 0.21, d * 0.21, h * 0.37),
      start = next();
    for (const [rise, inset, l] of [
      [0, r, 0.49],
      [r, 0, 0.75],
      [h - r, 0, 0.94],
      [h, r, 1.08],
    ]) {
      const a = w * 0.5 - inset,
        f = d * 0.5 - inset,
        k = r * 0.81;
      const i = next();
      for (const [u, v] of [
        [-a + k, -f],
        [a - k, -f],
        [a, -f + k],
        [a, f - k],
        [a - k, f],
        [-a + k, f],
        [-a, f - k],
        [-a, -f + k],
      ])
        point(x + u, y + rise, z + v, c, l);
      if (i !== start) connect(i - 8, i, 8);
    }
    cap(start, 8, true);
    cap(start + 24, 8);
  }
  // Inlaid paint, with a square or sheared end. No thickness on walkways.
  function stripe(x, z, y, w, d, c, shear = 0) {
    const a = next();
    point(x - w / 2 - shear, y, z - d / 2, c);
    point(x - w / 2 + shear, y, z + d / 2, c);
    point(x + w / 2 + shear, y, z + d / 2, c);
    point(x + w / 2 - shear, y, z - d / 2, c);
    quad(a, a + 1, a + 2, a + 3);
  }
  function line(x0, z0, x1, z1, y, w, c) {
    const dx = x1 - x0,
      dz = z1 - z0,
      k = (0.5 * w) / hypot(dx, dz);
    const a = next();
    for (const [x, z, s] of [
      [x0, z0, -1],
      [x0, z0, 1],
      [x1, z1, 1],
      [x1, z1, -1],
    ])
      point(x - dz * k * s, y, z + dx * k * s, c);
    quad(a, a + 1, a + 2, a + 3);
  }
  function arc(x, y, z, r, w, a, b, c, n) {
    for (let j = 0; j <= n; j++) {
      const t = a + ((b - a) * j) / n,
        i = next();
      for (const h of [r - w / 2, r + w / 2]) point(x + h * cos(t), y, z + h * sin(t), c);
      if (j) quad(i - 2, i, i + 1, i - 1);
    }
  }
  function chevron(x, z, y, w, c) {
    for (const s of sides) line(x - s * 0.012, z - w * 0.24, x + s * w * 0.5, z + w * 0.1, y, w * 0.16, c);
  }
  function caution(x, y, z, length, depth, count) {
    stripe(x, z, y, length, depth, ink);
    const stride = length / count;
    for (let i = 0; i < count; i++)
      stripe(x - length / 2 + (i + 0.5) * stride, z, y + 0.004, stride * 0.52, depth, gold, 0.21 * stride);
  }

  // The stair and transporter tiles are distinct behaviours in the ROM.
  // The roundels use one, two or three ticks for the three reciprocal pairs.
  const pads = warps
    .filter((w) => tile(w.x, w.z) === 0x2df)
    .map((w) => {
      const key = w.to !== "24.25" ? 0 : w.z === 13 ? 3 : w.x === 5 || (w.z === 8 && w.x === 31) ? 1 : 2;
      return { ...w, key, hue: [0x68ff99, 0x5defff, 0xffb131, 0xef79ff][key] };
    });
  const gantries = warps.filter((w) => tile(w.x, w.z) === 0x2bc);
  const blocked = (x, z) => x < 0 || z < 0 || x >= width || z >= height || solid(x, z);
  const wet = (x, z) => tile(x, z) >= 0x147 && tile(x, z) <= 0x19a;
  const floods = [
    [3, 4.2],
    [12, 2.2],
    [18, 2.2],
    [10, 5],
    [24.6, 3.2],
    [31, 3],
    [16, 10.5],
    [23.7, 7],
    [27, 11],
    [3, 13.5],
    [10, 13.5],
    [25.8, 17.7],
    [30, 16.5],
    [24, 19.5],
  ];
  function deck(x, z, tx, tz) {
    // Occlusion falls off the actual footprint, including the small return
    // on the side of Matt's landing. Lamp spill follows the walking lanes.
    let d = 1.6,
      wash = 0;
    for (let v = tz - 2; v <= tz + 2; v++)
      for (let u = tx - 2; u <= tx + 2; u++) {
        if (!blocked(u, v)) continue;
        d = min(d, hypot(max(0, abs(u - x) - 0.5), max(0, abs(v - z) - 0.5)));
      }
    for (const [u, v] of floods) wash += exp(-0.54 * (u - x) ** 2 - 0.81 * (v - z) ** 2);
    const weave =
      sin(x * 2.7 + 1.1 * z) * cos(z * 3.1 - x * 0.9) * 0.057 +
      0.049 * sin(x * 13 + z * 6) * cos(z * 9 - x * 10);
    const study = x > 9.5 && x < 13.5 && z > 4.5 && z < 9.5;
    const a = mix(0x243d5b, study ? 0x63ad9f : 0xabb095, 0.17 + 0.48 * smooth(d, 0.03, 1.6) + weave);
    a.lerp(color(0x86e5ed), min(0.75, wash * 0.69));
    a.multiplyScalar(0.54 + 0.46 * smooth(d, 0, 0.74) + range(-0.027, 0.027));
    for (const pad of pads) {
      const r = hypot(x - pad.x, z - pad.z);
      if (r < 1.55) a.lerp(color(pad.hue), 0.62 * exp(-1.92 * r * r));
    }
    return a;
  }
  function surface(x0, z0, w, d, n, m, paint) {
    for (let k = 0; k <= m; k++)
      for (let j = 0; j <= n; j++) {
        const x = x0 + (w * j) / n,
          z = z0 + (d * k) / m;
        const a = point(x, 0, z, paint(x, z));
        if (j && k) quad(a - n - 2, a - 1, a, a - n - 1);
      }
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (blocked(x, z) || wet(x, z)) continue;
      surface(x - 0.5, z - 0.5, 1, 1, 5, 5, (u, v) => deck(u, v, x, z));
      if (tile(x, z) === 0x2df || tile(x, z) === 0x2bc) continue;
      // Flecks of metal in the rolling direction, small patches of worn tread.
      if (random() < 0.42) {
        const u = x + range(-0.28, 0.28),
          v = z + range(-0.29, 0.29);
        for (let i = 0; i < 6; i++)
          stripe(
            u + range(-0.08, 0.08),
            v + range(-0.14, 0.14),
            0.004,
            range(0.026, 0.15),
            range(0.012, 0.022),
            i % 3 ? 0x738f93 : 0xb8c4b5,
            0.013,
          );
      }
    }
  // Wide expansion joints spaced independently of the cartridge cells.
  function seam(x, z, w) {
    stripe(x, z, 0.006, w, 0.032, 0x48616a);
    stripe(x, z + 0.03, 0.005, w, 0.021, 0xaabdb6);
    for (let i = -w * 0.5 + 0.24; i < w * 0.5 - 0.15; i += 1.62)
      for (const s of sides) stripe(x + i, z + 0.09 * s, 0.007, 0.056, 0.043, 0x506578, 0.012);
  }
  for (const a of [
    [3, 5.19, 4.94],
    [10, 3.64, 6.92],
    [10, 8.89, 6.92],
    [24, 5.94, 16.94],
    [24, 11.39, 16.94],
    [17.95, 14.43, 6.02],
    [7, 12.6, 12.91],
    [26.11, 18.22, 4.56],
    [26.51, 20.97, 3.94],
  ])
    seam(...a);
  // The operator's mat has lozenges woven through it and a bound edge.
  for (let i = 0; i < 16; i++) {
    const z = 4.73 + 0.297 * i;
    for (let j = 0; j < 8; j++) {
      const x = 9.82 + 0.46 * j + 0.23 * (i % 2);
      if (blocked(round(x), round(z))) continue;
      for (const s of sides) line(x, z - 0.11, x + s * 0.188, z, 0.007, 0.026, 0x648e8e);
    }
  }
  stripe(9.57, 7, 0.006, 0.056, 4.89, 0x386374);
  stripe(11.5, 4.55, 0.006, 3.92, 0.067, 0x386374);
  // Painted equipment clear zones, with cut corners at the toe.
  function footprint(x, z, w, d) {
    for (const s of sides) {
      const a = x + (s * w) / 2,
        b = z + d / 2;
      line(a, b - 0.17, a, z - d / 2, 0.008, 0.047, cream);
      line(a, b - 0.17, a - s * 0.17, b, 0.008, 0.047, cream);
      line(a - s * 0.17, b, a - s * 0.47, b, 0.008, 0.047, cream);
    }
  }
  for (const x of [21.5, 27.5]) footprint(x, 3.52, 4.38, 4.38);
  for (const [x, z] of [
    [17.5, 7.5],
    [21.5, 8.5],
    [25.5, 8.5],
    [28.5, 8.5],
  ])
    footprint(x, z, 2.23, 2.27);
  // Narrow twin tracks carry the launch trolley out of the eastern store.
  for (const [a, b, z] of [
    [1, 13.45, 14.14],
    [15, 20.52, 15.02],
    [24.36, 28.43, 17.56],
  ]) {
    for (const s of sides) {
      stripe((a + b) / 2, z + 0.16 * s, 0.009, b - a, 0.054, navy);
      stripe((a + b) / 2, z + 0.16 * s, 0.012, b - a, 0.018, zinc);
    }
  }
  // Slotted bilge drains at the foot of the shell.
  function drain(x, z, length, yaw = 0) {
    local(
      x,
      0,
      z,
      () => {
        stripe(0, 0, 0.009, length, 0.291, 0x445667);
        stripe(0, 0, 0.011, length - 0.06, 0.226, 0x81999e);
        const n = floor(length / 0.122);
        for (let j = 1; j < n; j++) {
          const u = length * (j / n - 0.5);
          stripe(u, 0, 0.014, 0.061, 0.184, 0x344457, 0.013);
          if (j % 6 === 1) stripe(u - 0.038, 0, 0.015, 0.021, 0.197, silver, 0.013);
        }
      },
      yaw,
    );
  }
  for (const [x, z, w] of [
    [1.01, 6.63, 3.58],
    [7.08, 7.37, 2.87],
    [15, 5.46, 5.5],
    [15.04, 12.66, 4.41],
    [31.976, 5.07, 4.424],
    [32.008, 11.74, 2.72],
    [28.18, 19.686, 2.129],
  ])
    drain(x, z, w, PI / 2);
  drain(5.472, 11.991, 2.979);
  drain(14, 15.994, 0.937);
  drain(21.6, 10.164, 2.591);
  drain(27.445, 10.164, 4.669);
  drain(26.223, 15.927, 2.724);
  // Stencilled B2 in the maintenance lane and the loading circle.
  function stencil(x, z, scale) {
    const glyphs = [
      [
        [-0.683, 0.43],
        [-0.683, -0.43],
        [-0.272, -0.43],
        [-0.152, -0.31],
        [-0.152, -0.126],
        [-0.289, 0.012],
        [-0.152, 0.144],
        [-0.152, 0.314],
        [-0.267, 0.43],
        [-0.728, 0.43],
      ],
      [
        [-0.681, 0.006],
        [-0.259, 0.006],
      ],
      [
        [0.116, -0.238],
        [0.116, -0.331],
        [0.226, -0.437],
        [0.571, -0.437],
        [0.678, -0.33],
        [0.678, -0.123],
        [0.116, 0.259],
        [0.116, 0.43],
        [0.748, 0.43],
      ],
    ];
    local(
      x,
      0.017,
      z,
      () => {
        for (const g of glyphs)
          for (let j = 1; j < g.length; j++) line(...g[j - 1], ...g[j], 0, 0.142, 0xe8d8a5);
        stripe(0, -0.739, 0, 1.674, 0.051, 0xd6ca9c);
        stripe(0, 0.739, 0, 1.674, 0.051, 0xd6ca9c);
      },
      0,
      0,
      0,
      scale,
    );
  }
  stencil(17.224, 4.176, 1.213);
  stencil(26.305, 19.527, 0.919);
  for (let i = 0; i < 4; i++) {
    const t = (i * PI) / 2;
    arc(26.305, 0.013, 19.527, 1.194, 0.058, t + 0.143, t + 1.428, cream, 13);
    arc(26.305, 0.015, 19.527, 1.29, 0.142, t + 0.49, t + 1.081, 0x406473, 6);
  }
  // Paired painted service lines fold around the pump beds. Wear in the
  // walks breaks up the tread pattern long before it reaches the doors.
  for (const s of sides) {
    const x = 24.5 + s * 0.421;
    stripe(x, 3.733, 0.013, 0.049, 3.732, 0x4e706d);
    stripe(x, 3.733, 0.016, 0.021, 3.612, 0xc6cead);
    stripe(23.492 + s * 0.594, 8.869, 0.013, 0.052, 3.516, 0x607d78);
  }
  for (const [x, z, w] of [
    [24.58, 6.62, 14.06],
    [28.342, 12.566, 6.259],
    [8.858, 13.736, 4.963],
    [9.868, 4.098, 4.376],
    [26.078, 16.435, 2.721],
    [3.167, 4.823, 3.42],
    [16.967, 10.795, 3.982],
  ]) {
    const n = floor(w / 0.192);
    for (let j = 0; j < n; j++)
      for (let i = -1; i < 2; i++) {
        if (random() < 0.18) continue;
        const u = x - w / 2 + (w / n) * (j + 0.5) + 0.067 * i,
          v = z + 0.117 * i,
          s = i === 0 ? 1 : -1;
        line(u - 0.047, v - 0.036 * s, u + 0.047, v + 0.036 * s, 0.01, 0.032, 0x68837e);
        line(u - 0.047, v - 0.036 * s - 0.022, u + 0.047, v + 0.036 * s - 0.022, 0.011, 0.019, 0xabbaa1);
      }
  }
  const floorEnd = indices.length;

  // The boat's keel, dive and wake are all referenced to exactly zero.
  // Paint the light paths into a level surface, including the bright flecks.
  function water(x, z, crest) {
    const dz = z - (x < 13.5 ? 15.5 : 16.5);
    const edge = min(dz, 22.5 - z, x - 0.5, 22.5 - x, hypot(x - 13.5, z - 16.5));
    const wave = sin(16 * z + 2.3 * x + sin(4 * x)) + 0.49 * cos(x * 5 - 33 * z);
    const swell =
      0.36 * sin(x * 1.7 + z * 4 + wave * 0.63) + 0.24 * cos(x * 2.9 - 7 * z) + 0.4 * cos(z * 2.1 + x * 0.68);
    const v = z + 0.051 * wave,
      u = x + 0.156 * wave;
    const shoal = exp(-0.98 * edge);
    const c = mix(0x082353, 0x0c78b7, 0.39 + 0.32 * swell + 0.28 * sin(u * 0.87 + v * 0.5));
    c.lerp(color(0x0abfbb), shoal * 0.77);
    const ray = sin(1.6 * u + v * 0.35 + 0.24 * sin(4 * x));
    c.lerp(color(0x59dfe6), (0.12 + 0.12 * swell) * max(0, ray) ** 4);
    for (const a of [2.2, 6.3, 12.55, 16.2, 19.65, 22.38]) {
      if (abs(a - u) > 1.8) continue;
      const g = exp(-2.4 * (a - u) ** 2 - 0.57 * dz);
      c.lerp(color(0x50f7ed), g * (0.65 + 0.23 * wave));
      c.lerp(color(ice), max(0, wave - 1.18) * g * 2.1);
    }
    for (const a of [8.65, 10.01, 20.22, 21.86]) {
      const g = exp(-5 * (a - u - 0.24 * swell) ** 2 - 0.47 * dz);
      c.lerp(color(0x122855), g * 0.78);
      if (wave > 0.41) c.lerp(color(gold), g * (wave - 0.41) * 0.96);
    }
    const caustic = cos(17 * v + sin(7 * x) + 2 * x) + cos(7 * u - 11 * v + sin(x * 3));
    c.lerp(color(0x48bdca), max(0, caustic - 1.4) * 0.31);
    if (crest) {
      const flash =
        sin(4.16 * x + 1.9 * v) + 0.68 * sin(x * 8 - 4 * v) + 0.57 * cos(28 * v + x) + 0.31 * cos(x + 17 * v);
      c.lerp(color(ice), smooth(flash, 1.45, 2.24) * 0.93);
    }
    c.multiplyScalar(0.33 + 0.67 * smooth(edge, 0.02, 0.52));
    const lip = abs(edge - 0.22 - 0.037 * wave);
    return c.lerp(color(0x78ffff), (1 - smooth(lip, 0.01, 0.072)) * (0.63 + 0.18 * wave));
  }
  // Group samples either side of a wandering crest. A thin bright line
  // needs only three rows of vertices even at a shallow viewing angle.
  function ripples(z0, w, d) {
    const cols = w * 8 + 1,
      rows = d * 6;
    for (let i = 0; i <= rows * 3; i++)
      for (let j = 0; j < cols; j++) {
        const x = 0.5 + j / 8,
          b = z0 + floor((i + 1) / 3) / 6,
          s = ((i + 1) % 3) - 1;
        const chop = 0.023 * sin(x * 3 + b * 14) + 0.018 * sin(x * 1.76 - b * 9);
        const z =
          i === 0 || i === rows * 3
            ? b
            : b + chop * smooth(min(b - z0, z0 + d - b), 0, 0.14) + s * (0.024 + 0.011 * cos(x * 7 - b * 6));
        const a = point(x, 0, z, water(x, z, !s));
        if (i && j) quad(a - cols - 1, a - 1, a, a - cols);
      }
  }
  ripples(15.5, 13, 1);
  ripples(16.5, 22, 6);
  const waterEnd = indices.length;

  function pad({ x, z, hue, key }) {
    const lit = tint(hue, 2.18);
    local(x, 0, z, () => {
      turn(
        0,
        0,
        0,
        [
          [-0.014, 0.515, ink],
          [0.024, 0.498, iron],
          [0.045, 0.46, silver],
          [0.046, 0.421, navy],
          [0.039, 0.36, ink],
          [0.042, 0.328, lit],
          [0.047, 0.29, lamp],
          [0.049, 0.22, 0xe9fffe],
        ],
        36,
      );
      for (let j = 0; j < 4; j++) {
        const a = (j * PI) / 2;
        arc(0, 0.051, 0, 0.397, 0.062, a + 0.13, a + 1.44, lit, 9);
        arc(0, 0.053, 0, 0.44, 0.085, a - 0.078, a + 0.078, ink, 2);
        pin(0.44 * cos(a), 0.053, 0.44 * sin(a), 0.019, 0.011, shell);
      }
      arc(0, 0.053, 0, 0.213, 0.023, 0, tau, hue, 28);
      if (key)
        for (let i = 0; i < key; i++) {
          stripe((i - (key - 1) / 2) * 0.094, 0, 0.056, 0.053, 0.192, sea, 0.028);
          stripe((i - (key - 1) / 2) * 0.094, 0, 0.059, 0.023, 0.145, hue, 0.02);
        }
      else chevron(0, 0.02, 0.056, 0.255, teal);
      for (const s of sides) {
        arc(0, 0.013, 0, 0.579, 0.031, (PI / 2) * s - 0.61, (PI / 2) * s + 0.61, hue, 10);
        for (let i = 0; i < 3; i++) stripe(s * 0.561, -0.15 + i * 0.15, 0.015, 0.094, 0.058, hue);
      }
    });
  }
  pads.forEach(pad);

  // Button lamps, ventilators and the handwheel on the lock doors.
  function vent(x, y, z, w, h, count) {
    panel(x, y, z, w, 0.042, h, ink, 0.02);
    for (let i = 0; i < count; i++)
      stripe(x, z + h * ((i + 0.5) / count - 0.5), y + 0.047, w * 0.87, (h * 0.46) / count, iron, 0.021);
  }
  function fan(x, y, z, r) {
    local(
      x,
      y,
      z,
      () => {
        turn(
          0,
          0,
          0,
          [
            [0, 1, ink],
            [0.09, 0.99, iron],
            [0.132, 0.924, silver],
            [0.14, 0.84, navy],
            [0.09, 0.8, ink],
          ],
          24,
        );
        for (let j = 0; j < 8; j++)
          local(
            0,
            0,
            0,
            () => {
              const a = next();
              for (const [u, v, h, c] of [
                [-0.12, 0.14, 0.109, navy],
                [-0.26, 0.58, 0.174, iron],
                [-0.19, 0.733, 0.173, silver],
                [0.139, 0.765, 0.125, zinc],
                [0.035, 0.24, 0.102, sea],
              ])
                point(u, h, v, c);
              indices.push(a, a + 1, a + 2, a, a + 2, a + 3, a, a + 3, a + 4);
            },
            (tau * j) / 8,
          );
        for (const d of [0.41, 0.627, 0.804]) ring(0, 0.199, 0, d, 0.023, 0x304760, 20);
        turn(
          0,
          0,
          0,
          [
            [0.107, 0.245, navy],
            [0.205, 0.226, iron],
            [0.269, 0.182, silver],
            [0.28, 0.089, navy],
          ],
          12,
        );
        pin(0, 0.28, 0, 0.071, 0.036, gold);
      },
      0,
      0,
      0,
      r,
    );
  }
  function port(x, y, z, r, rotor = false) {
    local(
      x,
      y,
      z,
      () => {
        dial(
          0,
          0,
          0,
          [
            [-0.06, 1, ink],
            [0.04, 1, navy],
            [0.118, 0.94, zinc],
            [0.142, 0.83, shell],
            [0.148, 0.735, iron],
            [0.129, 0.68, ink],
            [0.127, 0.62, sea],
            [0.123, 0.57, 0x1e92b3],
          ],
          24,
        );
        if (rotor) local(0, 0, 0.123, () => fan(0, 0, 0, 0.655), 0, PI / 2);
        else {
          dial(
            0,
            0,
            0.123,
            [
              [0, 0.59, teal],
              [0.084, 0.48, azure],
              [0.126, 0.34, sea],
              [0.145, 0.19, navy],
            ],
            20,
          );
          rod([-0.37, 0.095, 0.206], [-0.075, 0.373, 0.205], 0.048, ice);
          rod([0.088, -0.427, 0.197], [0.41, -0.136, 0.19], 0.026, jade);
        }
        for (let j = 0; j < 8; j++)
          dial(
            0.834 * cos((j * tau) / 8),
            0.834 * sin((j * tau) / 8),
            0.141,
            [
              [0, 0.058, navy],
              [0.061, 0.044, cream],
            ],
            6,
          );
      },
      0,
      0,
      0,
      r,
    );
  }
  // A cutaway pressure shell. The tops of cross walls are low on the
  // north side so that the last row of walkable tiles remains visible.
  function wall(left, right, front, back, h, lights) {
    const x = (left + right) / 2,
      w = right - left,
      d = front - back;
    panel(x, -0.54, front - d / 2, w, h * 0.4 + 0.54, d, ink, 0.09);
    panel(x, -0.25, front - 0.44, w, h + 0.25, 0.84, navy, 0.087);
    panel(x, 0.047, front - 0.046, w - 0.07, 0.175, 0.123, iron);
    panel(x, 0.185, front - 0.002, w - 0.05, 0.057, 0.066, teal);
    panel(x, h - 0.19, front - 0.4, w + 0.025, 0.185, 0.89, iron, 0.055);
    panel(x, h - 0.025, front - 0.428, w - 0.09, 0.074, 0.69, zinc);
    panel(x, h + 0.026, front - 0.46, w - 0.25, 0.054, 0.34, navy);
    for (const s of sides)
      rod(
        [left + 0.16, h + 0.08, front - 0.46 + s * 0.071],
        [right - 0.16, h + 0.08, front - 0.46 + s * 0.071],
        0.043,
        s > 0 ? teal : copper,
        7,
      );
    const n = ceil(w / 2.47);
    for (let j = 0; j <= n; j++) {
      const u = left + 0.136 + (j * (w - 0.272)) / n;
      panel(u, 0.045, front - 0.008, 0.21, h - 0.097, 0.232, iron, 0.05);
      panel(u, 0.19, front + 0.109, 0.116, h - 0.5, 0.034, navy);
      panel(u, h - 0.35, front - 0.38, 0.307, 0.429, 1.027, zinc, 0.059);
      panel(u, h + 0.059, front - 0.36, 0.175, 0.057, 0.768, iron);
      panel(u, 0.026, front + 0.03, 0.272, 0.289, 0.288, zinc);
      if (j < n && d > 1.04)
        vent(
          u + w / (2 * n),
          0.401 * h,
          back + (d - 0.85) / 2,
          min(1.25, (0.71 * w) / n),
          (d - 0.873) * 0.76,
          4,
        );
    }
    for (const u of lights) {
      panel(u, h - 0.422, front + 0.035, 1.262, 0.25, 0.198, ink);
      panel(u, h - 0.362, front + 0.126, 1.078, 0.138, 0.087, ice);
      panel(u, h - 0.313, front + 0.168, 0.942, 0.052, 0.041, lamp);
      panel(u, h - 0.137, front + 0.037, 1.294, 0.075, 0.297, sea);
      for (const s of sides) panel(u + s * 0.56, h - 0.386, front + 0.13, 0.075, 0.205, 0.106, amber);
    }
  }
  for (const { x, z } of gantries) {
    local(x, 0, z, () => {
      panel(0, -0.41, -0.35, 2.84, 0.408, 2.214, ink);
      // The warp centre stays at foot level. Stairs rise away from it.
      for (let i = 0; i < 7; i++) {
        const h = 0.024 + i * 0.203,
          v = -0.186 - i * 0.211;
        panel(0, -0.12, v, 1.59, h + 0.12, 0.239, iron, 0.02);
        stripe(0, v, h + 0.004, 1.49, 0.16, 0x99b5be);
        stripe(0, v + 0.071, h + 0.009, 1.49, 0.044, i % 3 ? shell : sun);
        if (i) panel(0, h - 0.138, v + 0.119, 1.45, 0.044, 0.023, navy);
      }
      for (const s of sides) {
        panel(s * 1.111, -0.385, -0.5, 0.711, 1.714, 1.986, navy, 0.092);
        panel(s * 1.114, 1.245, -0.5, 0.722, 0.196, 2.031, zinc);
        panel(s * 1.121, 0.018, 0.477, 0.483, 1.216, 0.205, iron);
        panel(s * 1.121, 0.244, 0.581, 0.163, 0.897, 0.054, ice);
        panel(s * 1.114, 1.421, -0.51, 0.448, 0.084, 1.73, sea);
        stroke(
          [
            [s * 0.83, 0.071, 0.26],
            [s * 0.83, 0.47, 0.26],
            [s * 0.83, 0.571, 0.204],
            [s * 0.83, 1.733, -1.245],
            [s * 0.83, 1.76, -1.409],
            [s * 0.83, 1.277, -1.409],
          ],
          0.05,
          amber,
          8,
        );
        pin(s * 1.122, 1.457, 0.229, 0.12, 0.103, ink);
        pin(s * 1.122, 1.559, 0.229, 0.098, 0.079, ice);
      }
      chevron(0, 0.212, 0.014, 0.583, cream);
      chevron(0, 0.435, 0.014, 0.583, cream);
    });
  }
  wall(0.43, 1.6, 3.31, 1.5, 1.48, []);
  wall(4.4, 6.04, 3.31, 1.5, 1.48, [5.15]);
  wall(6.38, 10.6, 1.31, -0.5, 1.61, [9.14]);
  wall(13.4, 16.6, 1.31, -0.5, 1.61, [15.46]);
  wall(19.4, 29.53, 1.3, -0.5, 1.86, [24.61]);
  // Three isolated, collision-free cap cells sit north of the solid fascia.
  wall(29.47, 32.77, -0.69, -1.64, 1.25, [31.1]);
  wall(29.47, 32.77, 1.31, 0.56, 0.78, [31.22]);
  wall(0.37, 14.05, 11.31, 9.51, 1.49, [2.1, 5.24, 11.84]);
  wall(24.04, 32.87, 15.3, 13.51, 1.59, [25.28, 28.96, 31.66]);
  for (const [x, y, z, r] of [
    [1.22, 0.78, 3.36, 0.354],
    [15.43, 0.674, 1.35, 0.423],
    [3.78, 0.736, 11.341, 0.51],
    [10.91, 0.703, 11.342, 0.439],
    [12.91, 0.693, 11.342, 0.413],
    [30.26, 0.743, 15.343, 0.457],
  ])
    port(x, y, z, r, x === 10.91 || x === 30.26);
  function spine(x, start, end, h) {
    const z = (start + end) * 0.5,
      d = end - start;
    panel(x, -0.52, z, 0.92, h + 0.52, d, navy, 0.084);
    panel(x, h - 0.093, z, 0.99, 0.156, d, iron);
    panel(x, h + 0.033, z, 0.695, 0.079, d - 0.12, zinc);
    panel(x, h + 0.089, z, 0.396, 0.061, d - 0.18, ink);
    for (const s of sides)
      rod(
        [x + s * 0.071, h + 0.152, start + 0.15],
        [x + s * 0.071, h + 0.152, end - 0.15],
        0.046,
        s > 0 ? teal : iron,
        7,
      );
    for (let i = start + 0.305; i < end; i += 2.19) {
      panel(x, 0.009, i, 1.024, h + 0.152, 0.292, iron);
      panel(x, h + 0.149, i, 0.862, 0.076, 0.303, silver);
      stripe(x, i, h + 0.231, 0.56, 0.092, ice);
    }
  }
  spine(0, 1.5, 17, 0.998);
  spine(6, -0.5, 11.45, 0.927);
  spine(14, -0.5, 15.483, 0.95);
  spine(24, 13.847, 15.49, 1.141);
  spine(33, -1.61, 23.49, 1.09);
  spine(0, 22.22, 23.47, 0.71);

  // The two large motor housings are arched shells. Running the plating
  // round the shoulder makes a long broken reflection over each flywheel.
  function generator(x) {
    local(x, 0, 2.84, () => {
      panel(0, -0.36, 0, 3.98, 0.519, 3.33, ink, 0.106);
      panel(0, 0.095, 0, 3.87, 0.157, 3.24, silver);
      panel(0, 0.214, 0, 3.33, 0.255, 3.14, iron, 0.097);
      panel(0, -0.31, 1.906, 1.945, 0.539, 1.469, ink, 0.09);
      panel(0, 0.21, 1.902, 1.863, 0.135, 1.418, zinc);
      const n = 32;
      for (const [z, k, c] of [
        [-1.52, 0.95, navy],
        [-1.38, 1, iron],
        [-1.306, 1.02, navy],
        [-1.25, 1.02, silver],
        [-1.08, 1.02, shell],
        [-1.04, 1, navy],
        [-0.99, 1, zinc],
        [-0.18, 1, silver],
        [0.424, 1, shell],
        [0.55, 1, blue],
        [0.81, 1, blue],
        [0.86, 1, shell],
        [0.91, 1, iron],
        [0.96, 1.022, navy],
        [1.05, 1.022, silver],
        [1.14, 1.02, shell],
        [1.173, 1, zinc],
        [1.24, 0.935, iron],
        [1.25, 0.925, navy],
        [1.275, 0.851, sea],
      ]) {
        const a = next();
        for (let i = 0; i < n; i++) {
          const t = (tau * i) / n;
          // Cool return from the aisle, worn through to primer at the
          // front band beside the service latches.
          const bounce = max(0, cos(t - (x < 24 ? 1.01 : 2.13))) ** 12;
          const wear = z === 0.81 && (i === (x < 24 ? 4 : 11) || i === 6);
          const enamel = wear ? mix(rust, zinc, 0.34) : mix(c, 0x62e3ff, 0.49 * bounce);
          point(
            1.48 * k * cos(t),
            0.839 + 1.079 * k * sin(t),
            z,
            enamel,
            0.6 + 0.36 * sin(t) + 0.32 * max(0, cos(4 * t - 0.64)) ** 6,
          );
        }
        if (z > -1.52) {
          // Here the hoop runs in the XY plane, from the wall to the aisle.
          connect(a, a - n, n);
        }
      }
      cap(next() - n, n, true);
      // A split band follows the same ellipse as the motor housing.
      // Its rolled ends disappear into the motor bed.
      for (const s of sides) {
        let last;
        for (let j = -3; j <= 7; j++) {
          const t = (j * tau) / n,
            u = s * 1.48 * cos(t),
            v = 1.079 * sin(t);
          const a = next();
          for (const [z, k, c] of [
            [0.213, 0.992, ink],
            [0.237, 1.02, navy],
            [0.27, 1.026, zinc],
            [0.315, 1.023, shell],
            [0.344, 0.992, iron],
          ])
            point(k * u, 0.839 + k * v, z, c);
          if (last !== undefined)
            for (let i = 0; i < 4; i++) {
              if (s > 0) quad(last + i, a + i, a + i + 1, last + i + 1);
              else quad(last + i, last + i + 1, a + i + 1, a + i);
            }
          last = a;
        }
        local(
          s * 0.849,
          1.722,
          0.275,
          () => {
            panel(0, -0.093, 0, 0.287, 0.144, 0.529, navy);
            panel(0, 0.033, 0, 0.214, 0.079, 0.293, iron);
            rod([-0.156, 0.108, 0.081], [0.156, 0.108, 0.081], 0.045, copper, 8);
            panel(0, 0.105, -0.032, 0.127, 0.042, 0.211, amber, 0.016);
            pin(0, 0.044, -0.195, 0.043, 0.046, silver, 6);
          },
          0,
          0,
          -s * 0.476,
        );
      }
      panel(0, 1.854, -0.233, 1.044, 0.107, 1.193, navy, 0.064);
      fan(0, 1.945, -0.247, 0.501);
      for (const s of sides) {
        vent(s * 1.713, 0.255, 0, 0.368, 2.85, 17);
        for (let i = 0; i < 2; i++) {
          const a = s * (1.255 + i * 0.11);
          stroke(
            [
              [a, 0.16, -1.132],
              [a, 1.184, -1.132],
              [a, 1.41, -0.976],
              [a, 1.456, -0.71],
              [a, 1.456, 0.66],
              [a, 1.33, 0.86],
              [a, 0.274, 0.89],
            ],
            0.054,
            i ? navy : copper,
            7,
          );
        }
        turn(s * 0.855, 0.264, 1.423, [
          [0, 0.134, ink],
          [0.153, 0.141, copper],
          [0.192, 0.095, gold],
          [0.652, 0.095, coral],
          [0.709, 0.116, iron],
          [0.971, 0.116, shell],
          [1.061, 0.062, zinc],
        ]);
        stroke(
          [
            [s * 0.855, 1.267, 1.423],
            [s * 0.855, 1.365, 1.423],
            [s * 0.855, 1.45, 1.343],
            [s * 0.855, 1.45, 1.16],
          ],
          0.073,
          iron,
        );
        for (let k = 0; k < 4; k++) {
          const u = s * (0.948 + 0.101 * k);
          dial(
            u,
            0.613,
            1.277,
            [
              [0, 0.036, ink],
              [0.036, 0.033, k === 2 ? sun : ice],
            ],
            8,
          );
        }
        panel(s * 0.694, 0.314, 2.232, 0.294, 0.477, 0.534, navy);
        caution(s * 0.694, 0.795, 2.232, 0.263, 0.25, 2);
      }
      dial(
        0,
        0.948,
        1.192,
        [
          [0, 0.765, ink],
          [0.179, 0.791, iron],
          [0.241, 0.785, silver],
          [0.286, 0.698, navy],
          [0.392, 0.652, iron],
          [0.417, 0.642, zinc],
          [0.492, 0.642, amber],
          [0.53, 0.642, navy],
          [0.853, 0.642, silver],
          [0.906, 0.671, navy],
          [0.99, 0.675, zinc],
          [1.044, 0.635, shell],
          [1.06, 0.58, iron],
          [1.091, 0.523, navy],
          [1.106, 0.481, ink],
        ],
        28,
      );
      local(0, 0.948, 2.292, () => fan(0, 0, 0, 0.511), 0, PI / 2);
      for (let i = 0; i < 8; i++) {
        const t = ((i + 0.5) * PI) / 4;
        dial(
          0.729 * cos(t),
          0.948 + 0.729 * sin(t),
          1.465,
          [
            [0, 0.057, navy],
            [0.065, 0.05, gold],
          ],
          6,
        );
      }
      // The east unit has a guarded oil sight tube on its inboard side.
      if (x > 24) {
        for (const z of [-0.793, -0.065])
          turn(
            -0.885,
            1.584,
            z,
            [
              [0, 0.137, iron],
              [0.235, 0.132, navy],
              [0.301, 0.096, amber],
            ],
            8,
          );
        stroke(
          [
            [-0.885, 1.84, -0.793],
            [-0.885, 1.976, -0.793],
            [-0.885, 2.02, -0.728],
            [-0.885, 2.02, -0.457, 0.058, jade],
            [-0.885, 2.02, -0.414, 0.058, ice],
            [-0.885, 2.02, -0.131, 0.058, silver],
            [-0.885, 1.976, -0.065],
            [-0.885, 1.84, -0.065],
          ],
          0.058,
          teal,
          8,
        );
        for (const z of [-0.687, -0.201])
          rod([-0.885, 2.02, z - 0.033], [-0.885, 2.02, z + 0.033], 0.079, copper, 8);
      }
      panel(0, 1.6, 1.585, 0.487, 0.101, 0.291, navy);
      stripe(0, 1.586, 1.708, 0.384, 0.133, ice);
      caution(0, 0.014, 2.703, 1.79, 0.111, 10);
    });
  }
  generator(21.5);
  generator(27.5);

  function gauge(x, y, z, r) {
    local(
      x,
      y,
      z,
      () => {
        turn(
          0,
          0,
          0,
          [
            [0, 1, ink],
            [0.16, 1, iron],
            [0.24, 0.881, cream],
            [0.243, 0.742, shell],
          ],
          14,
        );
        arc(0, 0.263, 0, 0.638, 0.18, 3.43, 4.986, sea, 7);
        arc(0, 0.263, 0, 0.638, 0.18, 5.09, 5.967, red, 4);
        line(0, 0.096, 0.31, -0.503, 0.285, 0.126, ink);
        pin(0, 0.29, 0, 0.148, 0.067, red);
      },
      0,
      0,
      0,
      r,
    );
  }
  function controls(x, y, z, w) {
    local(
      x,
      y,
      z,
      () => {
        panel(0, 0, 0, 1, 0.108, 0.513, iron);
        panel(0.182, 0.084, 0, 0.529, 0.048, 0.395, ink);
        for (const s of sides) gauge(-0.247, 0.102, s * 0.117, 0.109);
        for (let i = 0; i < 5; i++) {
          const led = [ice, ice, jade, sun, signal][i];
          stripe(i * 0.086, -0.083, 0.138, 0.044, 0.106, led);
          pin(i * 0.086, 0.136, 0.078, 0.032, i === 4 ? 0.049 : 0.023, i === 4 ? red : zinc, 6);
        }
      },
      0,
      0,
      0,
      w,
    );
  }
  // Condensers have a sight glass, paired pipes and an inclined gauge rack.
  function condenser(x, z, high) {
    const k = high ? 1.26 : 1;
    local(x, 0, z, () => {
      panel(0, -0.29, 0, 1.967, 0.483, 1.976, pitch, 0.08);
      panel(0, 0.12, 0, 1.946, 0.262, 1.91, iron, 0.064);
      panel(0, 0.324, 0, 1.811, 0.192, 1.836, silver, 0.057);
      panel(0, 0.42, -0.19, 1.586, 0.183, 1.241, navy);
      turn(
        0.165,
        0.542,
        -0.239,
        [
          [0, 0.492, ink],
          [0.116, 0.54, iron],
          [0.173, 0.534, zinc],
          [0.223, 0.477, navy],
          [0.254, 0.459, teal],
          [0.364 * k, 0.461, azure],
          [0.572 * k, 0.455, sea],
          [0.61 * k, 0.493, navy],
          [0.662 * k, 0.497, shell],
          [0.76 * k, 0.462, silver],
          [0.793 * k, 0.37, zinc],
        ],
        20,
      );
      fan(0.165, 0.545 + 0.79 * k, -0.239, 0.354);
      for (const s of sides) {
        const a = s < 0 ? -0.646 : 0.735;
        stroke(
          [
            [a, 0.487, 0.293],
            [a, 0.84, 0.293],
            [a, 0.934, 0.25],
            [a, 0.973, 0.136],
            [a, 0.973, -0.492],
            [a, 0.927, -0.603],
            [a, 0.821, -0.663],
            [a, 0.449, -0.663],
          ],
          s < 0 ? 0.111 : 0.069,
          s < 0 ? gold : copper,
          9,
        );
        for (const b of [-0.49, 0.113])
          rod([a, 0.973, b], [a, 0.973, b + 0.069], s < 0 ? 0.133 : 0.091, iron, 9);
      }
      for (let i = 0; i < 5; i++) panel(-0.58, 0.183 + i * 0.055, 0.96, 0.532, 0.029, 0.028, ink);
      vent(-0.602, 0.496, 0.639, 0.44, 0.472, 5);
      panel(0.285, 0.489, 0.61, 1.172, 0.197, 0.586, sea);
      local(0.279, 0.683, 0.611, () => controls(0, 0, 0, 1.11), 0, 0.21);
      panel(0.36, 0.231, 0.951, 0.846, 0.108, 0.034, navy);
      panel(0.36, 0.253, 0.973, 0.674, 0.048, 0.026, ice);
    });
  }
  function relay(x, z, high, drawers) {
    const h = high ? 1.269 : 0.843;
    local(x, 0, z, () => {
      panel(0, -0.11, 0, 0.971, h + 0.107, 0.95, navy);
      panel(0, h - 0.118, 0, 0.966, 0.173, 0.955, zinc);
      panel(0, 0.052, 0.452, 0.841, h - 0.12, 0.096, iron);
      if (drawers) {
        for (let i = 0; i < 3; i++) {
          panel(0, 0.091 + (i * (h - 0.14)) / 3, 0.521, 0.777, (h - 0.194) / 3, 0.058, i === 0 ? teal : sea);
          panel(0, 0.183 + (i * (h - 0.163)) / 3, 0.563, 0.296, 0.053, 0.061, silver);
        }
        vent(0, h + 0.053, 0, 0.692, 0.625, 5);
      } else {
        panel(0, 0.38, 0.513, 0.602, h - 0.452, 0.056, ink);
        for (let i = 0; i < 4; i++)
          panel(
            (i - 1.5) * 0.119,
            0.42,
            0.548,
            0.073,
            (h - 0.515) * (0.55 + 0.33 * sin(i * 7)),
            0.033,
            i === 3 ? sun : ice,
          );
        controls(0, h + 0.019, 0.147, 0.88);
        vent(0, h + 0.05, -0.25, 0.728, 0.229, 3);
        for (const s of sides)
          dial(
            s * 0.208,
            0.228,
            0.511,
            [
              [0, 0.086, navy],
              [0.056, 0.072, s === 1 ? coral : gold],
            ],
            8,
          );
      }
    });
  }
  // Read the machine heads and intermediate cabinets, not the long shadow
  // tiles north and east of them (those remain part of the patrol route).
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      switch (tile(x, z)) {
        case 0x288:
          condenser(x + 0.5, z + 0.5, false);
          break;
        case 0x253:
          condenser(x + 0.5, z + 1.486, true);
          break;
        case 0x230:
        case 0x231:
        case 0x232:
          if (solid(x, z)) relay(x, z, z !== 8, tile(x, z) === 0x232);
      }
    }
  // Chart desk behind the paired sentries. Tuck the pivot seat and
  // wastebasket inside the three solid cells on row six.
  local(11.49, 0, 6, () => {
    panel(0, -0.11, 0, 1.982, 0.224, 0.964, ink);
    for (const s of sides) {
      panel(s * 0.76, 0.068, -0.04, 0.252, 0.639, 0.681, sea);
      panel(s * 0.76, 0.147, 0.298, 0.264, 0.499, 0.046, zinc);
      panel(s * 0.76, 0.369, 0.327, 0.146, 0.058, 0.037, iron);
    }
    panel(0, 0.679, 0, 1.971, 0.14, 0.836, rust);
    panel(0, 0.771, 0, 1.968, 0.073, 0.81, cream);
    local(
      -0.209,
      0.849,
      -0.071,
      () => {
        stripe(0, 0, 0, 1.008, 0.537, blue);
        for (const u of [-0.48, 0.48]) rod([u, 0.038, -0.281], [u, 0.038, 0.281], 0.041, shell, 8);
        arc(-0.206, 0.007, 0, 0.166, 0.018, 0, tau, ice, 16);
        arc(-0.206, 0.008, 0, 0.088, 0.016, 0, tau, shell, 12);
        for (let i = 0; i < 4; i++) stripe(0.226, -0.122 + i * 0.065, 0.009, 0.311 - i * 0.041, 0.021, shell);
      },
      0.127,
    );
    turn(
      0.622,
      0.84,
      -0.108,
      [
        [0, 0.106, iron],
        [0.206, 0.133, shell],
        [0.21, 0.102, cream],
        [0.185, 0.089, plum],
      ],
      12,
    );
    local(0.741, 0.953, -0.11, () => ring(0, 0, 0, 0.065, 0.023, shell, 10), 0, PI / 2);
    turn(-0.512, 0.037, 0.283, [
      [0, 0.214, iron],
      [0.084, 0.13, zinc],
      [0.331, 0.068, iron],
      [0.353, 0.213, plum],
      [0.456, 0.226, red],
      [0.491, 0.203, coral],
    ]);
    turn(1.511, -0.12, 0, [
      [0, 0.232, navy],
      [0.524, 0.314, zinc],
      [0.604, 0.321, shell],
      [0.627, 0.263, iron],
      [0.476, 0.211, ink],
    ]);
  });

  // Ribbed freight cases stacked end-on. The topmost cargo row starts
  // right against a trainer lane, so the higher lashings sit at the far end.
  function casework(x, from, to, h, hue, strap) {
    const d = to - from + 0.93;
    local(x, 0, (from + to) / 2, () => {
      panel(0, -0.105, 0, 0.98, h + 0.027, d + 0.025, plum);
      panel(0, 0.03, 0, 0.95, h - 0.053, d, hue, 0.059);
      const face = d / 2;
      for (const s of sides) {
        panel(s * 0.418, 0.021, 0, 0.101, h + 0.008, d + 0.054, copper);
        panel(s * 0.418, h - 0.037, 0, 0.097, 0.085, d + 0.028, amber);
        panel(s * 0.307, h - 0.068, 0, 0.049, 0.073, d - 0.082, rust);
        for (const end of sides) panel(s * 0.419, h + 0.016, end * (face - 0.063), 0.112, 0.073, 0.135, iron);
        panel(s * 0.301, 0.093, face, 0.045, h - 0.15, 0.03, plum);
      }
      for (let i = 0; i < 3; i++)
        panel((i - 1) * 0.176, h - 0.052, 0, 0.071, 0.068, d - 0.126, mix(hue, coral, 0.36));
      for (let i = 0; i < 3; i++) panel(0, 0.115 + (i * (h - 0.24)) / 2, face, 0.732, 0.058, 0.061, plum);
      for (const s of sides) {
        const z = s * (face - 0.419);
        panel(0, h - 0.009, z, 0.966, 0.06, 0.114, strap);
        panel(-0.25, h + 0.051, z, 0.142, 0.027, 0.149, silver);
        stripe(-0.25, z, h + 0.082, 0.076, 0.071, navy);
      }
      stripe(0.118, face - 0.223, h + 0.023, 0.309, 0.192, cream);
      for (let i = 0; i < 5; i++)
        stripe(0.02 + i * 0.043, face - 0.227, h + 0.028, i % 3 ? 0.019 : 0.034, 0.112, navy);
    });
  }
  for (const row of [
    [2, 6, 8, 1.05, red, navy],
    [3, 6, 8, 0.867, 0xba4934, navy],
    [4, 7, 8, 0.783, red, navy],
    [21, 14, 15, 0.878, red, navy],
    [22, 13, 15, 0.941, rust, iron],
    [23, 12, 15, 0.838, red, navy],
    [29, 18.16, 20, 0.783, red, navy],
    [30, 18.271, 20, 0.653, 0xba4934, sea],
    [31, 18.45, 19, 0.415, red, navy],
    [32, 18.4, 19, 0.496, rust, navy],
  ])
    casework(...row);
  panel(31.5, -0.089, 17.78, 1.91, 0.146, 0.362, iron);
  caution(31.5, 0.066, 17.806, 1.749, 0.169, 11);
  function belt(x, y, z) {
    // Life ring with four bindings and a slack grab line.
    stroke(
      seq(32, (i) => {
        const t = (i * tau) / 32;
        return [x + 0.271 * cos(t), y, z + 0.271 * sin(t), 0.073, i % 8 < 2 ? cream : coral];
      }),
      0.073,
      red,
      8,
      true,
    );
    stroke(
      seq(28, (i) => {
        const t = (i * tau) / 28;
        const r = 0.346 + 0.054 * sin(t * 2) ** 2;
        return [x + r * cos(t), y - 0.023, z + r * sin(t)];
      }),
      0.014,
      cream,
      5,
      true,
    );
  }
  belt(2, 1.177, 7);
  belt(22, 1.071, 14);
  belt(30, 0.785, 19);
  for (const [x, z, y] of [
    [23, 13.66, 0.923],
    [3, 7, 0.949],
    [29, 19, 0.87],
  ]) {
    for (let j = 0; j < 3; j++)
      ring(x, y + 0.009 * j, z, 0.178 + 0.057 * j, 0.032, j === 0 ? rust : gold, 15);
    stroke(
      [
        [x + 0.237, y + 0.014, z],
        [x + 0.279, y, z + 0.237],
        [x + 0.135, y, z + 0.441],
        [x - 0.181, y, z + 0.623],
        [x - 0.245, y, z + 0.799],
      ],
      0.031,
      gold,
    );
  }

  // Docking rail. The return either side of (23,19) is deliberately open.
  // A flat yellow sill is all that separates Matt and the launch slot.
  function rail(x, z, length, h = 0.45, reverse = false, yaw = 0) {
    local(
      x,
      0,
      z,
      () => {
        const sign = reverse ? -1 : 1;
        panel(0, -0.447, 0, length, 0.529, 0.953, ink);
        panel(0, 0.036, 0, length, 0.08, 0.922, iron);
        stripe(0, -0.318 * sign, 0.125, length - 0.09, 0.079, amber);
        const n = ceil(length / 1.33);
        for (let j = 0; j < n; j++) {
          const u = ((j + 0.5) * length) / n - length / 2;
          vent(u, 0.114, -0.078 * sign, length / n - 0.078, 0.238, 3);
          if (j % 2 === 0 || n === 1) {
            panel(u, 0.089, 0.375 * sign, 0.67, 0.132, 0.147, teal);
            panel(u, 0.16, 0.43 * sign, 0.569, 0.076, 0.074, ice);
          }
        }
        for (let j = 0; j <= n; j++) {
          const u = (j * (length - 0.222)) / n - length / 2 + 0.111;
          panel(u, 0.108, 0.221 * sign, 0.128, h - 0.045, 0.128, navy);
          panel(u, 0.115, 0.221 * sign, 0.204, 0.112, 0.181, zinc);
          panel(u, h - 0.021, 0.221 * sign, 0.131, 0.071, 0.133, amber);
        }
        const end = length / 2 - 0.05,
          v = 0.221 * sign,
          y = h + 0.062;
        rod([-end, h * 0.59 + 0.047, v], [end, h * 0.59 + 0.047, v], 0.029, iron, 8);
        if (reverse || yaw) rod([-end, y, v], [end, y, v], 0.049, silver, 8);
        else {
          // A burnished reach beside each crane, interrupted by the dark
          // sleeve and worn copper lip of the pipe union.
          const joint = z === 15 ? 2.37 : 1.74;
          stroke(
            [
              [-end, y, v, 0.049, zinc],
              [joint - 1.34, y, v, 0.049, 0x8ce4ef],
              [joint - 0.128, y, v, 0.049, shell],
              [joint - 0.104, y, v, 0.082, iron],
              [joint + 0.033, y, v, 0.082, navy],
              [joint + 0.059, y, v, 0.077, copper],
              [joint + 0.104, y, v, 0.049, zinc],
              [end, y, v, 0.049, silver],
            ],
            0.049,
            silver,
            8,
          );
        }
      },
      yaw,
    );
  }
  rail(7, 15, 13, 0.409);
  rail(18.98, 16, 9.06, 0.403);
  rail(23, 17.5, 2, 0.493, false, -PI / 2);
  rail(23, 21.5, 3.99, 0.47, false, -PI / 2);
  rail(11.5, 23, 22, 0.32, true);
  rail(28.5, 22, 8, 0.306, true);
  panel(28.5, -0.484, 22.986, 8, 0.692, 1.007, navy);
  // Feed pipes in the open return. Short ceramic insulators pick up the
  // same cold light as the locking ring on the last transporter.
  for (const s of sides) {
    const z = 22.961 + s * 0.165;
    rod([24.421, 0.204, z], [32.635, 0.204, z], 0.134, s === 1 ? sea : copper, 9);
    for (const x of [24.89, 27.16, 29.66, 31.967])
      rod([x - 0.079, 0.204, z], [x + 0.079, 0.204, z], 0.153, iron, 9);
  }
  for (const x of [25.184, 28.498, 31.678]) panel(x, 0.178, 22.96, 0.262, 0.199, 0.861, zinc);
  panel(24, -0.49, 22.484, 0.984, 0.917, 1.966, iron);
  vent(24, 0.424, 22.521, 0.634, 1.461, 8);
  for (const x of [1.25, 5.68, 12.79, 15.18, 18.12]) {
    turn(x, 0.152, x > 14 ? 15.976 : 14.976, [
      [0, 0.159, ink],
      [0.079, 0.157, amber],
      [0.106, 0.109, navy],
      [0.262, 0.106, iron],
      [0.295, 0.152, navy],
      [0.359, 0.139, zinc],
    ]);
  }
  // Rubber fenders hung from the rail, half-submerged. The hollow centre
  // shows a sliver of the tide stripe when viewed from inside the bay.
  for (const x of [1.82, 4.761, 7.273, 10.967, 12.29, 15.689, 17.873, 20.634]) {
    const z = x < 14 ? 15 : 16;
    for (const s of sides) {
      stroke(
        [
          [x + s * 0.151, 0.469, z + 0.212],
          [x + s * 0.141, 0.478, z + 0.269],
          [x + s * 0.073, 0.279, z + 0.537],
          [x + s * 0.065, 0.155, z + 0.558],
        ],
        0.021,
        copper,
        5,
      );
    }
    local(
      x,
      0.045,
      z + 0.576,
      () => {
        ring(0, 0, 0, 0.169, 0.071, pitch, 14);
        ring(0, 0.05, 0, 0.151, 0.014, iron, 14);
      },
      0,
      PI / 2,
    );
  }
  for (const [x, z] of [
    [4.39, 15],
    [18.79, 16],
  ]) {
    for (const s of sides)
      stroke(
        [
          [x + s * 0.274, -0.146, z + 0.573],
          [x + s * 0.274, 0.429, z + 0.555],
          [x + s * 0.274, 0.585, z + 0.47],
          [x + s * 0.274, 0.62, z + 0.286],
          [x + s * 0.274, 0.424, z + 0.171],
        ],
        0.038,
        gold,
      );
    for (const y of [0.121, 0.303]) rod([x - 0.272, y, z + 0.556], [x + 0.272, y, z + 0.556], 0.025, iron);
  }
  local(
    22.5,
    0,
    19,
    () => {
      stripe(0, -0.19, 0.012, 0.989, 0.409, iron);
      caution(0, 0.019, -0.116, 0.945, 0.159, 6);
      for (const s of sides) stripe(0.472 * s, -0.621, 0.012, 0.054, 0.817, gold);
    },
    -PI / 2,
  );

  // Tidal gates set into the western cut. Receding ribs and crest lamps
  // mark the deep channel beyond the visible slip.
  local(
    0.375,
    0,
    19.591,
    () => {
      panel(0, -0.534, -0.669, 5.396, 2.852, 0.559, pitch, 0.15);
      panel(0, -0.029, -0.361, 5.009, 2.115, 0.169, ink);
      for (let i = 0; i < 3; i++) {
        const r = 2.414 + i * 0.118,
          y = 1.11 + i * 0.117,
          v = -0.277 + 0.136 * i;
        stroke(
          [
            [-r, -0.141, v],
            [-r, y * 0.77, v],
            [-r * 0.933, y * 1.17, v],
            [-0.795 * r, 1.388 * y, v],
            [-0.632 * r, 1.493 * y, v],
            [0.632 * r, 1.493 * y, v],
            [0.795 * r, 1.388 * y, v],
            [0.933 * r, 1.17 * y, v],
            [r, 0.77 * y, v],
            [r, -0.141, v],
          ],
          0.11,
          [sea, navy, zinc][i],
          8,
        );
      }
      for (const s of sides) {
        panel(s * 2.475, 0.007, -0.132, 0.553, 1.02, 0.425, iron);
        for (let j = 0; j < 4; j++)
          panel(s * 2.466, 0.17 + j * 0.226, 0.086, 0.372, 0.122, 0.061, s < 0 ? signal : ice);
      }
      panel(0, 1.905, -0.097, 3.484, 0.385, 0.347, navy);
      caution(0, 2.303, -0.121, 3.251, 0.209, 16);
      for (let i = -1; i <= 1; i++) panel(i, 1.933, 0.086, 0.69, 0.111, 0.073, ice);
    },
    PI / 2,
  );

  // A dogged handwheel on the quay office bulkhead.
  local(27.09, 0.855, 15.447, () => {
    dial(
      0,
      0,
      -0.084,
      [
        [0, 0.847, ink],
        [0.09, 0.835, navy],
        [0.139, 0.76, amber],
        [0.153, 0.717, iron],
        [0.157, 0.672, sea],
        [0.177, 0.593, blue],
        [0.195, 0.424, 0x164d91],
      ],
      30,
    );
    local(
      0,
      0,
      0.104,
      () => {
        turn(
          0,
          0,
          0,
          [
            [0, 0.213, navy],
            [0.116, 0.197, zinc],
            [0.179, 0.118, amber],
            [0.208, 0.077, cream],
          ],
          10,
        );
        ring(0, 0.134, 0, 0.493, 0.056, coral);
        for (let i = 0; i < 5; i++) {
          const a = (tau * i) / 5 + 0.23;
          rod([0.123 * cos(a), 0.106, 0.123 * sin(a)], [0.49 * cos(a), 0.134, 0.49 * sin(a)], 0.041, silver);
        }
      },
      0,
      PI / 2,
    );
    for (const s of sides) {
      for (let j = 0; j < 3; j++) {
        const u = 1.189 - 0.073 * j;
        panel(s * u, 0.187 - 0.171 * j, 0.011, 0.798 - 0.173 * j, 0.11, 0.115, j ? zinc : ice);
      }
    }
  });
  // Direction marks painted down the uninterrupted run from the paired pad.
  for (let j = 0; j < 3; j++)
    local(26.46 + j * 0.369, 0.012, 16.994, () => chevron(0, 0, 0, 0.632, cream), PI / 2);
  for (let j = 0; j < 3; j++)
    local(23.927 + j * 0.294, 0.013, 20.39, () => chevron(0, 0, 0, 0.447, cream), PI / 2);

  // Two independent slewing jibs, with the fall lines *north* of the
  // submarine's westbound course. Local +Z points out along the boom.
  function crane(x, z, yaw, length, flag) {
    local(
      x,
      0,
      z,
      () => {
        turn(
          0,
          0.095,
          0,
          [
            [0, 0.522, ink],
            [0.113, 0.529, navy],
            [0.202, 0.487, silver],
            [0.242, 0.407, iron],
            [0.431, 0.354, sea],
            [0.486, 0.426, ink],
            [0.571, 0.428, amber],
            [0.589, 0.377, navy],
            [0.676, 0.38, iron],
            [0.699, 0.339, silver],
          ],
          20,
        );
        for (let j = 0; j < 10; j++)
          pin(0.447 * cos((j * tau) / 10), 0.3, 0.447 * sin((j * tau) / 10), 0.036, 0.049, navy, 6);
        panel(0, 0.698, 0, 0.651, 0.658, 0.725, copper, 0.079);
        panel(0, 1.147, 0, 0.699, 0.29, 0.758, amber);
        for (const s of sides) {
          panel(s * 0.337, 0.837, 0, 0.074, 0.31, 0.412, navy);
          for (let i = 0; i < 3; i++) panel(s * 0.382, 0.882 + i * 0.079, 0, 0.024, 0.034, 0.314, zinc);
          stroke(
            [
              [s * 0.259, 1.343, 0.041],
              [s * 0.146, 2.55, -0.164],
              [s * 0.138, 2.631, -0.171],
            ],
            0.071,
            gold,
            7,
          );
          rod([s * 0.264, 1.306, -0.324], [s * 0.146, 2.55, -0.17], 0.046, copper);
        }
        panel(0, 2.482, -0.17, 0.431, 0.211, 0.278, amber);
        panel(0, 1.241, -0.411, 0.717, 0.432, 0.382, navy);
        vent(0, 1.659, -0.446, 0.548, 0.216, 3);
        // Open Warren truss, tapered head, reeved hoist and a red hook block.
        const n = 6;
        const edge = (s, t, k) => [
          s * (0.182 - 0.069 * t),
          1.227 + 0.806 * t + k * (0.383 - 0.159 * t),
          length * t,
        ];
        for (const s of sides) {
          for (const k of [0, 1]) rod(edge(s, 0, k), edge(s, 1, k), 0.054, k ? gold : copper);
          for (let j = 0; j < n; j++) {
            const a = j / n,
              b = (j + 1) / n;
            rod(edge(s, a, j % 2), edge(s, b, 1 - (j % 2)), 0.034, amber);
            if (s === 1) rod(edge(-1, a, 1), edge(1, b, 1), 0.027, copper, 5);
          }
          rod([s * 0.121, 2.581, -0.104], edge(s, 0.691, 1), 0.02, pitch);
          rod([s * 0.141, 2.61, -0.125], edge(s, 1, 1), 0.018, pitch);
          rod([s * 0.094, 2.126, length], [s * 0.073, 0.965, length], 0.015, ink);
        }
        for (const [d, h, r] of [
          [0, 1.371, 0.218],
          [length, 2.142, 0.173],
          [length, 0.931, 0.133],
        ]) {
          rod([-0.189, h, d], [0.189, h, d], r, navy, 12);
          for (const s of sides) {
            rod([s * 0.177, h, d], [s * 0.215, h, d], r * 0.867, h < 1 ? red : amber, 12);
            rod([s * 0.214, h, d], [s * 0.232, h, d], r * 0.399, silver);
          }
        }
        panel(0, 0.744, length, 0.226, 0.177, 0.189, red);
        stroke(
          [
            [0, 0.78, length],
            [0, 0.691, length],
            [0.078, 0.617, length],
            [0.082, 0.552, length],
            [0.043, 0.501, length],
            [-0.044, 0.506, length],
            [-0.106, 0.57, length],
            [-0.119, 0.637, length, 0.015],
          ],
          0.034,
          iron,
        );
        // Telescope, paired navigation lights and a swallowed-tail burgee
        // sewn from curved strips. Keep the flag over the crane foundation.
        turn(
          0,
          2.631,
          -0.17,
          [
            [0, 0.091, ink],
            [0.163, 0.085, silver],
            [0.204, 0.079, ink],
            [0.297, 0.075, signal],
            [0.334, 0.041, sun],
          ],
          10,
        );
        if (!flag) return;
        const mast = [0.242, 2.637, -0.119];
        rod([0, 2.579, -0.15], mast, 0.057, iron);
        rod(mast, [0.242, 3.557, -0.119], 0.029, silver);
        pin(0.242, 3.545, -0.119, 0.057, 0.072, sun);
        const sail = (u, v) => [
          0.242 + 0.139 * sin(6 * u) * u,
          3.451 - 0.102 * u + 0.069 * sin(7 * u) - 0.485 * v,
          -0.112 + u * (0.856 - 0.24 * (1 - abs(v * 2 - 1))),
        ];
        for (let j = 0; j <= 10; j++) {
          for (let k = 0; k <= 6; k++) {
            const u = j / 10,
              v = k / 6;
            const a = point(
              ...sail(u, v),
              j === 3 || j === 4 ? cream : k === 0 || k === 6 ? azure : blue,
              0.86 + 0.31 * sin(u * 7),
            );
            if (k && j) quad(a - 8, a - 7, a, a - 1);
          }
        }
      },
      yaw,
      0,
      0,
      flag ? 1 : 0.831,
    );
  }
  crane(8.565, 15.245, 0.71, 3.57, false);
  crane(21.764, 16.211, -1.19, 3.517, true);

  // Seal the narrow joints between the foundations, without extending
  // concrete under the launch channel or into the void north of the store.
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++)
      if (solid(x, z) && tile(x, z) !== 0x201) stripe(x, z, -0.068, 1, 1, pitch);

  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const normal = geometry.attributes.normal.array;
  const cells = new Map();
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3,
      b = indices[i + 1] * 3,
      c = indices[i + 2] * 3;
    const cx = max(0, floor(((pos[a] + pos[b] + pos[c]) / 3 + 0.5) / 5));
    const cz = max(0, floor(((pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3 + 0.5) / 5));
    const layer = i < floorEnd ? "Deck" : i < waterEnd ? "Water" : "Plant";
    // A rail can span the whole slip. Keep long faces in one small batch
    // instead of enlarging every nearby pump and water patch's cull bounds.
    const span = (axis) =>
      max(pos[a + axis], pos[b + axis], pos[c + axis]) - min(pos[a + axis], pos[b + axis], pos[c + axis]);
    const id = span(0) > 2.4 || span(2) > 2.4 ? layer + " spans" : [layer, cx, cz].join(" ");
    if (!cells.has(id)) cells.set(id, { layer, remap: new Map(), p: [], c: [], n: [], idx: [] });
    const cell = cells.get(id);
    for (let j = i; j < i + 3; j++) {
      const k = indices[j] * 3;
      if (!cell.remap.has(k)) {
        cell.remap.set(k, cell.p.length / 3);
        for (let t = k; t < k + 3; t++) {
          cell.p.push(pos[t]);
          cell.n.push(normal[t]);
          cell.c.push(rgb[t]);
        }
      }
      cell.idx.push(cell.remap.get(k));
    }
  }
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.69, side: T.DoubleSide });
  for (const [name, cell] of cells) {
    const g = new T.BufferGeometry();
    for (const [k, a] of [
      ["position", cell.p],
      ["normal", cell.n],
      ["color", cell.c],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
    g.setIndex(cell.idx);
    const m = new T.Mesh(g, material);
    m.name = name;
    if (cell.layer === "Deck") m.userData.fieldMaterial = 1;
    m.castShadow = cell.layer === "Plant";
    m.receiveShadow = true;
    root.add(m);
  }
}
