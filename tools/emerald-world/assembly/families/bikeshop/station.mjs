import { foundry, mix, tint } from "./foundry.mjs";

const ink = 0x192038,
  iron = 0x33425a,
  slate = 0x54667b,
  edge = 0x8ea4a6;
const deep = 0x104052,
  jade = 0x228889,
  mint = 0x78cec0;
const oxide = 0x793f38,
  copper = 0xcd6739,
  brass = 0xf5ae55,
  ivory = 0xffe7aa;
const fire = tint(0xffd571, 1.95);
const tau = Math.PI * 2;
function noise(x, z) {
  const a = Math.sin(x * 71.13 + z * 177.79) * 43758.5453;
  return a - Math.floor(a);
}

// A bank of ribbed exhaust stacks rises out of the back of the motor bed.
// No geometry projects forward over the service aisle.
function exhaust(m, x, z) {
  const { shell, pipe, turn } = m;
  for (const s of [-1, 1]) {
    const a = x + s;
    shell(a, z - 0.13, 2, 0.73, -0.04, 3.53, ink, 0x37455e, 0.14);
    shell(a, z - 0.09, 1.98, 0.78, 3.38, 3.6, deep, 0x427176);
    for (let j = 0; j < 3; j++) {
      const b = x + s * (0.28 + j * 0.52),
        h = 3.92 - j * 0.22;
      turn(
        b,
        0,
        z + 0.13,
        [
          [1, 0.21, ink],
          [3, 0.21, iron],
          [3.12, 0.255, 0x537583],
          [3.18, 0.25, 0x795244],
          [3.21, 0.213, 0xae7850],
          [h, 0.213, 0x516979],
          [h + 0.1, 0.27, iron],
          [h + 0.19, 0.27, edge],
          [h + 0.22, 0.21, slate],
          [h + 0.22, 0.15, ink],
        ],
        12,
      );
    }
    const b = x + s * 1.84;
    pipe(0x967252, 0.071, [
      [b, 1.4, z + 0.32],
      [b, 3.19, z + 0.32],
      [b - s * 0.15, 3.37, z + 0.32],
      [a, 3.37, z + 0.32],
    ]);
  }
}

// A warm enamel reflector behind each cage, painted out to its rolled rim.
function reflector(m, x, z) {
  m.turn(
    x,
    0.94,
    z,
    [
      [0, 0.342, ink],
      [0.02, 0.33, 0x59727a],
      [0.026, 0.305, 0x3b4051],
      [0.038, 0.26, 0x915538],
      [0.044, 0.15, 0xf6a248],
    ],
    12,
    true,
  );
}

// Glancing wear along a machined edge. A few short chips break the line
// where an operator would lean over the casting.
function scuff(m, x, y, z, w, c) {
  for (let j = 0; j < 5; j++) {
    const a = x + w * (noise(x + j, z) - 0.5),
      r = 0.015 + 0.056 * noise(j, z);
    const h = 0.012 + 0.026 * noise(z, x - j);
    const p = m.point(a - r, y, z, c);
    m.point(a, y - h, z, tint(c, 0.64));
    m.point(a + r, y - h * 0.4, z, c);
    m.point(a + r * 0.4, y + 0.007, z, c);
    m.quad(p, p + 1, p + 2, p + 3);
  }
}

function gauge({ turn, pipe }, x, y, z, r, angle) {
  turn(
    x,
    y,
    z,
    [
      [-0.13, r, ink],
      [0, r, brass],
      [0.025, r * 0.89, ivory],
      [0.028, r * 0.8, iron],
      [0.032, r * 0.72, 0xffefc3],
    ],
    16,
    true,
  );
  for (let i = -3; i <= 3; i++) {
    const t = i * 0.57;
    pipe(
      i > 1 ? copper : iron,
      0.009,
      [0.53, 0.7].map((k) => [x + Math.sin(t) * r * k, y + Math.cos(t) * r * k, z + 0.04]),
      4,
    );
  }
  pipe(
    oxide,
    0.016,
    [-0.16, 0.57].map((k) => [x + Math.sin(angle) * r * k, y + Math.cos(angle) * r * k, z + 0.05]),
    5,
  );
  turn(
    x,
    y,
    z,
    [
      [0.04, 0.033, iron],
      [0.07, 0.026, ink],
    ],
    8,
    true,
  );
}

function bushing({ turn }, x, y, z, r) {
  const profile = [
    [0, 1, deep],
    [0.18, 1, brass],
    [0.23, 0.65, oxide],
  ];
  for (let i = 0; i < 3; i++) {
    const h = 0.25 + i * 0.43;
    profile.push([h, 0.97, 0x95b0af], [h + 0.11, 0.97, 0xfff6d7], [h + 0.4, 0.55, 0xded3ad]);
  }
  profile.push([1.56, 0.55, copper], [1.77, 0.5, brass], [1.85, 0.37, ivory]);
  turn(
    x,
    y,
    z,
    profile.map(([h, w, c]) => [r * h, r * w, c]),
    12,
  );
}

// The four-wide machine occupies the entire cooling bed. Expose the intake
// impeller through a flared enamel bell with two banks of copper windings.
function dynamo(m, x, z) {
  const { turn, shell, pipe } = m;
  shell(x, z - 1.42, 4, 3.82, -0.1, 0.27, ink, slate, 0.18);
  shell(x, z - 1.4, 3.88, 3.63, 0.26, 0.41, deep, jade, 0.15);
  const y = 1.65;
  for (const s of [-1, 1]) {
    scuff(m, x + s, 0.218, z + 0.495, 1.48, edge);
    pipe(0x3a5769, 0.052, [
      [x + s * 0.29, 0.16, z + 0.447],
      [x + s * 1.58, 0.16, z + 0.447],
    ]);
  }
  turn(
    x,
    y,
    z,
    [
      [-2.93, 1.27, ink],
      [-2.79, 1.45, jade],
      [-2.6, 1.45, mint],
      [-2.53, 1.31, deep],
      [-0.61, 1.31, iron],
      [-0.54, 1.48, deep],
      [-0.4, 1.48, jade],
      [-0.33, 1.43, mint],
      [-0.26, 1.43, deep],
      [-0.16, 1.48, jade],
      [0.01, 1.47, jade],
      [0.14, 1.38, mint],
      [0.19, 1.3, jade],
      [0.2, 1.22, deep],
      [0.23, 1.19, brass],
      [0.22, 1.12, ivory],
      [0.16, 1.08, oxide],
      [0.04, 1.04, ink],
    ],
    48,
    true,
  );
  // A second, narrow brass bead runs inside the lip.
  turn(
    x,
    y,
    z,
    [
      [0.075, 1.04, oxide],
      [0.094, 1.028, brass],
      [0.087, 1.016, oxide],
    ],
    48,
    true,
    false,
  );
  for (let i = 0; i < 16; i++) {
    const t = (i * tau) / 16,
      u = Math.cos(t),
      v = Math.sin(t);
    const cx = x + u * 1.32,
      cy = y + v * 1.32;
    pipe(
      i % 4 ? tint(copper, 0.8 + 0.29 * noise(t, z)) : jade,
      0.145,
      [
        [cx, cy, z - 2.61],
        [cx, cy, z - 0.5],
      ],
      9,
    );
    turn(
      cx,
      cy,
      z,
      [
        [0.14, 0.067, deep],
        [0.21, 0.061, ink],
        [0.23, 0.047, brass],
      ],
      6,
      true,
    );
  }
  for (const dz of [-2.19, -1.1])
    turn(
      x,
      y,
      z,
      [
        [dz - 0.12, 1.34, oxide],
        [dz - 0.08, 1.49, brass],
        [dz - 0.045, 1.5, ivory],
        [dz + 0.055, 1.5, oxide],
        [dz + 0.08, 1.49, brass],
        [dz + 0.12, 1.34, oxide],
      ],
      40,
      true,
      false,
    );
  for (let i = 0; i < 12; i++) {
    const t = (i * tau) / 12;
    let prev;
    for (const [r, twist] of [
      [0.32, 0],
      [0.72, 0.28],
      [1.045, 0.4],
    ]) {
      const blade = (offset, h, c) =>
        m.point(x + r * Math.cos(t + twist + offset), y + r * Math.sin(t + twist + offset), z + h, c);
      const a = blade(0, 0.09, 0x663439);
      blade(0.28, 0.18, copper);
      blade(0.35, 0.19, brass);
      if (prev !== undefined) {
        m.quad(prev, a, a + 1, prev + 1);
        m.quad(prev + 1, a + 1, a + 2, prev + 2);
      }
      prev = a;
    }
  }
  turn(
    x,
    y,
    z,
    [
      [0.05, 0.53, ink],
      [0.24, 0.54, deep],
      [0.31, 0.49, mint],
      [0.34, 0.4, jade],
      [0.36, 0.33, deep],
      [0.39, 0.31, copper],
      [0.45, 0.24, brass],
      [0.47, 0.17, ivory],
    ],
    24,
    true,
  );
  for (const s of [-1, 1]) {
    const a = x + s * 1.66;
    shell(a, z - 1.22, 0.57, 3.12, 0.39, 1.29, iron, deep, 0.11);
    for (let i = 0; i < 7; i++) shell(a, z - 0.32 - i * 0.32, 0.62, 0.16, 1.24, 1.54, deep, jade, 0.05);
    pipe(
      copper,
      0.17,
      [
        [a, 0.4, z + 0.12],
        [a, 1.96, z + 0.12],
        [a, 2.22, z + 0.04],
        [a, 2.36, z - 0.18],
        [a, 2.4, z - 0.43],
        [a, 2.4, z - 2.39],
        [a, 2.48, z - 2.65],
        [a, 2.74, z - 2.74],
      ],
      12,
    );
    for (const h of [0.54, 0.69, 1.69, 1.91])
      turn(a, h, z + 0.12, [
        [0, 0.21, oxide],
        [0.04, 0.215, brass],
        [0.1, 0.19, copper],
      ]);
    gauge(m, a, 1.24, z + 0.36, 0.28, s * 0.76);
    pipe(brass, 0.029, [
      [a + s * 0.08, 0.72, z + 0.278],
      [a + s * 0.08, 1.02, z + 0.278],
    ]);
    pipe(oxide, 0.042, [
      [a - s * 0.112, 1.92, z + 0.232],
      [a - s * 0.112, 2.24, z + 0.136],
      [a - s * 0.112, 2.46, z - 0.095],
      [a - s * 0.112, 2.53, z - 0.46],
      [a - s * 0.112, 2.53, z - 2.43],
    ]);
    for (const dz of [-1.1, -2.19])
      turn(
        a,
        2.4,
        z + dz,
        [
          [-0.08, 0.17, oxide],
          [-0.042, 0.204, brass],
          [0.04, 0.204, brass],
          [0.08, 0.17, oxide],
        ],
        12,
        true,
        false,
      );
    turn(a, 1.39, z - 2.74, [
      [0, 0.3, ink],
      [1.21, 0.3, jade],
      [1.33, 0.31, mint],
    ]);
    bushing(m, a, 2.7, z - 2.74, 0.31);
    pipe(brass, 0.055, [
      [a, 3.23, z - 2.74],
      [a - s * 0.18, 3.39, z - 2.74],
      [x + s * 0.68, 3.39, z - 2.74],
      [x + s * 0.52, 3.22, z - 2.74],
      [x + s * 0.52, 2.76, z - 2.74],
    ]);
  }
}

// Smaller paired-tile oil transformers share the generator's ceramics.
function transformer(m, x, z) {
  const { turn, shell, pipe } = m;
  shell(x, z - 0.5, 1.99, 1.98, -0.04, 0.22, ink, slate, 0.12);
  turn(
    x,
    0,
    z - 0.5,
    [
      [0.19, 0.88, ink],
      [0.32, 0.9, jade],
      [0.39, 0.82, mint],
      [0.48, 0.76, deep],
      [1.44, 0.76, jade],
      [1.52, 0.89, deep],
      [1.63, 0.91, jade],
      [1.71, 0.85, mint],
      [1.74, 0.77, jade],
      [1.77, 0.57, deep],
      [1.8, 0.52, copper],
      [1.83, 0.49, brass],
      [1.85, 0.42, oxide],
    ],
    24,
  );
  for (let i = 0; i < 7; i++)
    turn(
      x,
      0.5 + i * 0.135,
      z - 0.5,
      [
        [0, 0.75, oxide],
        [0.04, 0.8, copper],
        [0.09, 0.8, brass],
        [0.13, 0.75, oxide],
      ],
      24,
      false,
      false,
    );
  for (const s of [-1, 1]) {
    bushing(m, x + s * 0.4, 1.8, z - 0.5, 0.22);
    const a = x + s * 0.86;
    pipe(jade, 0.108, [
      [a, 0.2, z - 0.24],
      [a, 1.68, z - 0.24],
      [a - s * 0.06, 1.87, z - 0.24],
      [a - s * 0.23, 1.94, z - 0.24],
      [x + s * 0.4, 1.94, z - 0.46],
    ]);
    pipe(brass, 0.038, [
      [x + s * 0.4, 2.18, z - 0.5],
      [x + s * 0.4, 2.29, z - 0.71],
      [x + s * 0.4, 2.29, z - 1.16],
      [x + s * 0.4, 2.11, z - 1.4],
      [x + s * 0.4, 0.18, z - 1.4],
    ]);
  }
  shell(x, z + 0.2, 0.72, 0.28, 0.32, 1.59, deep, jade, 0.1);
  scuff(m, x, 1.525, z + 0.342, 0.42, mint);
  scuff(m, x, 0.159, z + 0.495, 1.52, edge);
  for (const s of [-1, 1]) {
    const a = x + s * 0.86;
    for (const y of [0.39, 1.46])
      turn(
        a,
        y,
        z - 0.24,
        [
          [0, 0.119, oxide],
          [0.035, 0.135, brass],
          [0.103, 0.128, copper],
        ],
        9,
      );
    pipe(copper, 0.033, [
      [x + s * 0.29, 0.71, z + 0.37],
      [x + s * 0.29, 0.47, z + 0.36],
      [x + s * 0.43, 0.32, z + 0.25],
      [x + s * 0.68, 0.32, z + 0.07],
      [a, 0.38, z - 0.17],
    ]);
  }
  for (let i = -1; i <= 1; i++)
    pipe(
      0x402e38,
      0.03,
      [
        [x - 0.22, 1.864, z - 0.5 + i * 0.097],
        [x + 0.22, 1.864, z - 0.5 + i * 0.097],
      ],
      6,
    );
  gauge(m, x, 1.09, z + 0.41, 0.3, noise(x, z) * 2 - 1);
}

function lantern({ turn, pipe }, x, z) {
  turn(x, 0.57, z, [
    [0, 0.17, ink],
    [0.08, 0.2, copper],
    [0.13, 0.155, brass],
    [0.17, 0.14, fire],
    [0.48, 0.14, fire],
    [0.51, 0.2, brass],
    [0.59, 0.2, deep],
    [0.71, 0.1, jade],
  ]);
  for (const dx of [-0.09, 0.09])
    pipe(
      oxide,
      0.012,
      [
        [x + dx, 0.69, z + 0.11],
        [x + dx, 1.1, z + 0.11],
      ],
      5,
    );
}

// Closed service bays are backed by a cast rib. Alternate intake louvres,
// return loops and capillary lines under a common cornice.
function bulkhead(m, x, z, w, lights) {
  const { shell, pipe, turn } = m;
  shell(x, z - 0.15, w, 0.7, -0.08, 1.86, ink, slate, 0.08);
  shell(x, z, w, 0.98, -0.08, 0.21, ink, deep);
  shell(x, z - 0.04, w, 0.91, 1.61, 1.89, deep, jade);
  const a = x,
    span = w,
    r = span / 2 - 0.22;
  const kind = noise(a * 2.9, z + 0.43);
  scuff(m, a, 1.82, z + 0.418, span - 0.34, 0x95b8a2);
  if (span > 1) scuff(m, a, 0.148, z + 0.492, span - 0.28, 0x8a7966);
  if (span >= 2) {
    if (kind < 0.34) {
      for (let j = 0; j < 3; j++) {
        const b = r - 0.16 * j,
          h = 1.42 - j * 0.21;
        pipe([copper, brass, deep][j], 0.077, [
          [a - b, 0.16, z + 0.32],
          [a - b, h - 0.24, z + 0.32],
          [a - b + 0.07, h - 0.07, z + 0.32],
          [a - b + 0.24, h, z + 0.32],
          [a + b - 0.24, h, z + 0.32],
          [a + b - 0.07, h - 0.07, z + 0.32],
          [a + b, h - 0.24, z + 0.32],
          [a + b, 0.16, z + 0.32],
        ]);
      }
      shell(a, z + 0.28, 0.54, 0.22, 0.2, 0.73, deep, 0x478282);
      gauge(m, a, 0.69, z + 0.39, 0.205, kind * 4 - 1);
    } else {
      shell(a, z + 0.19, 2 * r, 0.15, 0.36, 1.45, ink, ink);
      for (let j = 0; j < 6; j++) {
        const h = 0.39 + j * 0.166;
        const a0 = m.point(a - r + 0.06, h, z + 0.39, 0x506376);
        m.point(a + r - 0.06, h, z + 0.39, iron);
        m.point(a + r - 0.06, h + 0.108, z + 0.265, 0x788992);
        m.point(a - r + 0.06, h + 0.108, z + 0.265, edge);
        m.quad(a0, a0 + 1, a0 + 2, a0 + 3);
      }
      if (kind > 0.76)
        for (let j = 0; j < 2; j++)
          pipe(j ? copper : brass, 0.024, [
            [a - r, 1.54, z + 0.41],
            [a - 0.39, 1.28 - j * 0.11, z + 0.43],
            [a + 0.1, 1.21 - j * 0.12, z + 0.44],
            [a + 0.52, 1.28 - j * 0.08, z + 0.43],
            [a + r, 1.56, z + 0.41],
          ]);
    }
    for (const s of [-1, 1]) {
      const b = a + s * (r + 0.09);
      shell(b, z + 0.195, 0.19, 0.34, 0.16, 1.71, deep, 0x408487, 0.052);
      shell(b, z + 0.24, 0.236, 0.5, 0.23, 0.46, iron, slate, 0.05);
    }
  }
  if (span < 2 || kind > 0.46) {
    const b = span < 2 ? a : a - r;
    if (span < 2) {
      for (const s of [-1, 1]) {
        const dx = b + s * 0.32;
        pipe(0x527685, 0.048, [
          [dx, 0.16, z + 0.24],
          [dx, 1.7, z + 0.24],
        ]);
        turn(
          dx,
          0.32,
          z + 0.24,
          [
            [0, 0.072, deep],
            [0.12, 0.072, brass],
          ],
          7,
        );
      }
    }
    if (span < 2) reflector(m, b, z + 0.202);
    lantern(m, b, z + 0.297);
    lights.push([b, z + 1.24, 1]);
  }
  // Recessed cable tray
  shell(a, z - 0.04, span - 0.04, 0.77, 1.88, 1.94, iron, ink);
  for (const s of [-1, 1]) {
    pipe(s < 0 ? slate : copper, 0.064, [
      [a - span / 2, 1.98, z + s * 0.132],
      [a + span / 2, 1.98, z + s * 0.132],
    ]);
    shell(a + s * span * 0.36, z, 0.09, 0.55, 1.91, 2.056, deep, edge, 0.026);
  }
}

// Cut away the near side of a corridor. Keep the cable and its saddles
// below the projected feet of a character in the row immediately behind.
function trunk(m, x, z, w, d, low) {
  const along = d > w,
    length = Math.max(w, d),
    h = low ? 0.21 : 0.79;
  const at = (u, v, y) => (along ? [x + v, y, z + u] : [x + u, y, z + v]);
  function bed(u, v, a, b, y, t, c, k) {
    const [cx, , cz] = at(u, v, y);
    m.shell(cx, cz, along ? b : a, along ? a : b, y, t, c, k, Math.min(0.06, a * 0.2, b * 0.2));
  }
  bed(0, 0, length, 1, -0.1, h, ink, 0x28384c);
  for (const s of [-1, 1]) bed(0, s * 0.393, length, 0.19, h - 0.08, h + 0.128, iron, slate);
  for (let i = -1; i <= 1; i++) {
    const path = [];
    for (let j = 0; j <= length; j++)
      path.push(
        at(j - length / 2, 0.153 * i + 0.045 * Math.sin((j + (along ? z : x) - length / 2) * 1.7), h + 0.066),
      );
    m.pipe([0x38787b, 0xb5633e, 0x637789][i + 1], i ? 0.061 : 0.084, path, 7, along ? [0, 0, 1] : [1, 0, 0]);
  }
  if (length > 1)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const u = (noise(x + j, z + side) - 0.5) * (length - 0.3);
        const [a, y, b] = at(u, side * 0.414, h + 0.133);
        m.strip(a, y, b, along ? 0.038 : 0.128, along ? 0.128 : 0.038, j ? 0x435469 : 0x819092, 0.014);
      }
    }
  const n = Math.ceil(length / 3);
  for (let j = 0; j < n; j++) {
    const u = ((j + 0.5) * length) / n - length / 2;
    bed(u, 0, 0.145, 0.76, h + 0.12, h + 0.185, iron, edge);
    for (const s of [-1, 1]) bed(u, s * 0.38, 0.21, 0.16, h + 0.12, h + 0.201, iron, 0xaa8360);
  }
}

function gate(m, x, z, code) {
  const c = code % 2 ? 0x2786ff : 0x35d775;
  m.shell(x, z, 1, 1, 0, 0.36, ink, iron);
  for (const side of [-1, 1]) {
    m.shell(x + side * 0.235, z, 0.46, 0.98, 0.32, 0.71, deep, slate);
    m.strip(x + side * 0.235, 0.718, z, 0.14, 0.8, c);
    for (const dz of [-0.22, 0.22]) m.strip(x + side * 0.235, 0.722, z + dz, 0.35, 0.05, ink, 0.032 * side);
  }
}

function plate(m, x, z, code) {
  const c = code === 558 ? 0x38e77c : code === 566 ? 0x328cff : 0xff4933;
  m.turn(
    x,
    0,
    z,
    [
      [0.003, 0.48, ink],
      [0.006, 0.443, iron],
      [0.009, 0.42, edge],
      [0.011, 0.4, c],
      [0.013, 0.35, c],
      [0.015, 0.34, ink],
      [0.018, 0.303, deep],
      [0.021, 0.27, c],
      [0.023, 0.23, tint(c, 1.2)],
    ],
    24,
  );
  for (let i = 0; i < 4; i++) {
    const t = (i * tau) / 4;
    m.strip(x + 0.37 * Math.cos(t), 0.017, z + 0.37 * Math.sin(t), 0.06, 0.06, ivory);
  }
}

// Broken spalls and oxidised offcuts sit only on the blocked rubble tiles.
function rubble(m, x, z) {
  m.strip(x, 0, z, 1, 1, 0x394152);
  for (let j = 0; j < 5; j++)
    m.strip(
      x + noise(x + j, z) * 0.76 - 0.38,
      0.005,
      z + noise(z, j + x) * 0.82 - 0.41,
      0.15,
      0.055,
      0x635a58,
      0.041,
    );
  for (let j = 0; j < 5; j++) {
    const u = noise(x + j, z),
      v = noise(z - j, x);
    const a = x + (j ? 0.306 * Math.sin(j * 2.51) : 0);
    const b = z + (j ? 0.306 * Math.cos(j * 2.51) : 0);
    const r = j ? 0.09 + u * 0.09 : 0.31;
    const c = j % 3 ? 0x966049 : 0x526479;
    const n = 6;
    let prev;
    for (const k of [0, 0.64, 1]) {
      let first;
      for (let i = 0; i < n; i++) {
        const t = (i * tau) / n + u;
        const size = r * (0.68 + 0.31 * noise(i, v)) * (1 - 0.46 * k ** 3);
        const p = m.point(
          a + size * Math.cos(t),
          r * k * (1 + v * 0.38 + Math.cos(t) * 0.27),
          b + size * Math.sin(t),
          tint(c, 0.35 + k * (0.73 + noise(i, u) * 0.54)),
        );
        first ??= p;
      }
      if (prev !== undefined)
        for (let i = 0; i < n; i++) {
          const l = (i + 1) % n;
          m.quad(prev + i, first + i, first + l, prev + l);
        }
      prev = first;
    }
    m.quad(prev, prev + 5, prev + 4, prev + 3);
    m.quad(prev, prev + 3, prev + 2, prev + 1);
  }
}

// The worn centre of the walkway catches warm light. Share samples across
// tile boundaries so the contact falloff continues through every junction.
function deck(scene, tiles, blocked, lights, codeAt) {
  const m = foundry(scene, 1),
    shared = new Map();
  function shade(x, z) {
    let distance = 2,
      warmth = 0;
    for (let u = Math.round(x) - 1; u <= Math.round(x) + 1; u++)
      for (let v = Math.round(z) - 1; v <= Math.round(z) + 1; v++)
        if (blocked(u, v))
          distance = Math.min(
            distance,
            Math.hypot(Math.max(0, Math.abs(x - u) - 0.5), Math.max(0, Math.abs(z - v) - 0.5)),
          );
    for (const [u, v, k] of lights) warmth += k * Math.exp(-0.81 * (x - u) ** 2 - 0.61 * (z - v) ** 2);
    const patina = 0.49 + 0.26 * Math.sin(x * 1.24 + z * 0.93) + 0.19 * Math.sin(z * 2.4 - x * 0.78);
    const c = mix(0x506887, 0x95a59f, patina);
    return tint(
      mix(c, 0xffca78, Math.min(0.9, warmth * 0.73)),
      (0.29 + 0.72 * (1 - Math.exp(-3 * distance))) * (0.94 + 0.12 * noise(x, z)),
    );
  }
  function sample(x, z) {
    const key = Math.round(x * 6) * 4096 + Math.round(z * 6);
    if (!shared.has(key)) shared.set(key, m.point(x, 0, z, shade(x, z)));
    return shared.get(key);
  }
  for (const [x, z, code] of tiles) {
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        const a = x - 0.5 + i / 3,
          b = z - 0.5 + j / 3;
        m.quad(sample(a, b), sample(a, b + 1 / 3), sample(a + 1 / 3, b + 1 / 3), sample(a + 1 / 3, b));
      }
    const c = shade(x, z);
    if (!(z % 2)) {
      m.strip(x, 0.003, z - 0.49, 1, 0.018, tint(c, 0.52));
      m.strip(x, 0.004, z - 0.47, 1, 0.016, tint(c, 1.16));
    }
    if ((x + Math.floor(z / 2)) % 2 === 0) {
      m.strip(x - 0.49, 0.003, z, 0.016, 1, tint(c, 0.53));
      if (!(z % 2)) for (const s of [0.33, 0.4]) m.strip(x - s, 0.005, z - 0.41, 0.038, 0.032, tint(c, 0.48));
    }
    if ([558, 566, 574].includes(code)) {
      plate(m, x, z, code);
      continue;
    }
    if (blocked(x, z - 1) && ![704, 705, 706, 707, 600].includes(codeAt(x, z - 1))) {
      m.strip(x, 0.005, z - 0.33, 1, 0.18, iron);
      const k = codeAt(x, z - 1);
      if (k >= 740 && k <= 747) {
        for (let i = -2; i <= 2; i++)
          m.strip(x + i * 0.2, 0.009, z - 0.107, 0.099, 0.15, i === 1 ? 0xc89851 : 0xf0b654, 0.053);
      }
      for (let i = -3; i <= 3; i++) m.strip(x + i * 0.142, 0.007, z - 0.33, 0.079, 0.146, ink);
      m.strip(x, 0.008, z - 0.22, 1, 0.028, 0xb59058);
    } else if (blocked(x, z + 1)) {
      m.strip(x, 0.005, z + 0.297, 0.97, 0.045, 0xcda058);
    }
    const a = noise(x, z),
      b = noise(z, x);
    // Long drag scratches and worn flecks along the perimeter paint.
    if (a > 0.69)
      for (let j = 0; j < 3; j++) {
        const u = x + (b - 0.5) * 0.4 + j * 0.054,
          v = z + noise(z, j) * 0.21;
        m.strip(u, 0.004, v, 0.012, 0.08 + 0.14 * noise(x, j), tint(c, 0.7), 0.035);
      }
    if (blocked(x - 1, z) || blocked(x + 1, z)) {
      const u = x + (blocked(x - 1, z) ? -0.325 : 0.325);
      m.strip(u, 0.006, z, 0.036, 0.95, tint(c, 1.34));
      for (let j = 0; j < 4; j++)
        m.strip(
          u,
          0.008,
          z + 0.78 * noise(x + j, z) - 0.39,
          0.052,
          0.012 + 0.058 * noise(z, j),
          tint(c, 0.86),
          0.01,
        );
    }
    for (let i = 0; i < 4; i++) {
      const u = x + (a - 0.5) * 0.7 + 0.16 * noise(i, x),
        v = z + (b - 0.5) * 0.62 + 0.16 * noise(i, z);
      const r = 0.024 + 0.077 * noise(u, v);
      const p = m.point(u - r, 0.006, v, tint(c, 0.74));
      m.point(u, 0.006, v + r * 0.35, tint(c, 0.87));
      m.point(u + r, 0.006, v - r * 0.21, tint(c, 1.09));
      m.point(u, 0.006, v - r * 0.22, tint(c, 1.21));
      m.quad(p, p + 1, p + 2, p + 3);
    }
  }
  m.flush();
}

// Carry the cut face down into the cable vault. A receding skirt of trusses
// and water mains disappears into the shadows under the playable floor.
function foundation(m, x, z) {
  const dark = 0x181f36;
  for (const s of [-1, 1]) {
    m.point(x + 0.5 * s, -9, z + 0.38, dark);
    m.point(x + 0.5 * s, -1, z + 0.38, 0x303c53);
    const a = m.point(x + 0.5 * s, 0, z + 0.38, ink);
    if (s === 1) {
      m.quad(a - 5, a - 2, a - 1, a - 4);
      m.quad(a - 4, a - 1, a, a - 3);
    }
  }
  for (const [h, c, r] of [
    [-0.4, 0x41516a, 0.14],
    [-0.74, 0x654249, 0.1],
  ])
    m.pipe(
      c,
      r,
      [
        [x - 0.5, h, z + 0.46],
        [x + 0.5, h, z + 0.46],
      ],
      7,
    );
  // Below the deck the larger insulated return mains pass behind
  // suspended risers. Keep the whole assembly in the foundation shadow.
  for (const [h, r, c] of [
    [-2.64, 0.39, 0x303952],
    [-3.31, 0.208, 0x422e3c],
  ]) {
    m.pipe(
      c,
      r,
      [
        [x - 0.5, h, z + 0.83],
        [x + 0.5, h, z + 0.83],
      ],
      9,
    );
    if (x % 3 === 1)
      m.pipe(
        0x4a4650,
        r + 0.04,
        [
          [x - 0.07, h, z + 0.83],
          [x + 0.07, h, z + 0.83],
        ],
        9,
      );
  }
  if (x % 3 === 0) {
    m.shell(x, z + 0.46, 0.52, 0.52, -6.94, -0.03, dark, iron);
    m.shell(x, z + 0.47, 0.62, 0.66, -0.36, -0.04, ink, slate);
    m.pipe(0x324460, 0.112, [
      [x, -2, z + 0.7],
      [x, -0.5, z + 0.7],
    ]);
    m.turn(
      x,
      0,
      z + 1.34,
      [
        [-7, 0.174, ink],
        [-4, 0.174, iron],
        [-3.54, 0.208, 0x4a3b46],
        [-3.48, 0.216, 0x80503c],
        [-3.41, 0.18, iron],
        [-2.12, 0.18, iron],
      ],
      8,
      false,
      false,
    );
    m.pipe(
      iron,
      0.18,
      [
        [x, -2.12, z + 1.34],
        [x, -1.89, z + 1.27],
        [x, -1.73, z + 1.07],
        [x, -1.73, z + 0.5],
      ],
      8,
    );
    m.turn(
      x,
      -1.16,
      z + 0.7,
      [
        [0, 0.17, ink],
        [0.11, 0.17, 0x87513d],
      ],
      8,
    );
  } else {
    const s = x % 3 === 1 ? 1 : -1;
    m.pipe(
      0x2b3750,
      0.09,
      [
        [x - 0.5 * s, -2.34, z + 0.52],
        [x + 0.5 * s, -0.78, z + 0.52],
      ],
      5,
    );
  }
}

function portal(m, x, z) {
  m.shell(x, z - 0.17, 0.999, 0.64, -0.07, 1.88, ink, 0x101428);
  for (const s of [-1, 1]) {
    const u = x + s * 0.425;
    m.shell(u, z + 0.26, 0.142, 0.46, 0, 1.6, deep, jade, 0.04);
    m.pipe(brass, 0.029, [
      [u, 0.09, z + 0.46],
      [u, 1.22, z + 0.46],
      [u - s * 0.05, 1.4, z + 0.46],
      [x + s * 0.18, 1.53, z + 0.46],
      [x, 1.53, z + 0.46],
    ]);
  }
  m.shell(x, z, 0.98, 0.866, 1.57, 1.89, deep, jade);
  m.pipe(fire, 0.045, [
    [x - 0.26, 1.65, z + 0.454],
    [x + 0.26, 1.65, z + 0.454],
  ]);
  for (let i = -2; i <= 2; i++) m.strip(x + i * 0.165, 1.895, z, 0.082, 0.6, deep);
}

export function powerStation(scene, r, codes, at, solid) {
  scene.name = "New Mauville Inside";
  const { width, height } = r;
  const m = foundry(scene),
    tiles = [],
    lights = [];
  const each = (fn) => {
    for (let z = 0; z < height; z++) for (let x = 0; x < width; x++) fn(x, z, at(x, z));
  };
  const code = (x, z) => codes[at(x, z)];
  const blocked = (x, z) => solid(at(x, z));
  const used = new Set();
  function footprint(x, z, w, d, first) {
    for (let j = 0; j < d; j++)
      for (let i = 0; i < w; i++)
        if (!blocked(x + i, z - j) || code(x + i, z - j) !== first + i - 8 * j) return false;
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) used.add(at(x + i, z - j));
    return true;
  }
  each((x, z, i) => {
    const k = codes[i];
    if (k === 520) return;
    if (blocked(x, z) && (code(x, z + 1) ?? 520) === 520) {
      foundation(m, x, z);
      m.flush();
    }
    if (!blocked(x, z)) {
      tiles.push([x, z, k]);
      if ([96, 101].includes(r.cells[i].behavior)) {
        m.shell(x, z, 0.99, 0.98, 0, 0.012, deep, jade);
        for (const dz of [-0.39, 0.39]) m.strip(x, 0.019, z + dz, 1, 0.04, brass);
        lights.push([x, z + 0.5, 1]);
      }
    } else if (code(x, z + 1) === 630) {
      used.add(i);
      portal(m, x, z);
    } else if (k === 744 && footprint(x, z, 4, 4, k)) {
      dynamo(m, x + 1.5, z);
      m.flush();
      if ([0, 1, 2, 3].every((dx) => blocked(x + dx, z - 4) && code(x + dx, z - 4) === 543)) {
        for (let dx = 0; dx < 4; dx++) used.add(at(x + dx, z - 4));
        exhaust(m, x + 1.5, z - 4);
      }
      for (const dx of [0, 3]) lights.push([x + dx, z + 1.4, 1.2]);
    } else if (k === 740 && footprint(x, z, 2, 2, k)) {
      transformer(m, x + 0.5, z);
      lights.push([x + 0.5, z + 1.2, 1.1]);
    } else if ((k >= 704 && k <= 707) || k === 600) {
      used.add(i);
      rubble(m, x, z);
    } else if (k >= 710 && k <= 719) {
      used.add(i);
      gate(m, x, z, k);
    }
    m.flush();
  });
  function wall(x, z) {
    if (!blocked(x, z) || code(x, z) === 520 || used.has(at(x, z))) return;
    if (z && !blocked(x, z - 1)) return "cut";
    if (z + 1 < height && !blocked(x, z + 1)) return "bay";
    return "spine";
  }
  each((x, z, i) => {
    const k = wall(x, z);
    if (!k) return;
    let w = 1,
      d = 1;
    while (w < 3 && wall(x + w, z) === k) w++;
    if (w === 1 && k === "spine") while (d < 3 && wall(x, z + d) === k) d++;
    for (let j = 0; j < w * d; j++) used.add(i + j * (d > 1 ? width : 1));
    const a = x + (w - 1) / 2,
      b = z + (d - 1) / 2;
    if (k === "bay") bulkhead(m, a, b, w, lights);
    else trunk(m, a, b, w, d, k === "cut");
    m.flush();
  });
  deck(scene, tiles, blocked, lights, code);
}
