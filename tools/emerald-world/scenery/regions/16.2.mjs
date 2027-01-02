// Glacia's room • a white winter palace on an axis of blue glacial glass.
import {
  leagueKit,
  tau,
  half,
  sides,
  range,
  lerp,
  smooth,
  polar,
  tint,
  mix,
  step,
  umber,
} from "./leagueKit.mjs";

export const name = "Glacia’s Room";
export const indoor = true;
export const actors = { 1: 4 };

export default function glacia({ root, map, random }) {
  const k = leagueKit({ root, random });
  k.expect(map, 13, 14);
  const {
    rand,
    pick,
    vary,
    local,
    flat,
    mirror,
    face,
    shape,
    cut,
    rect,
    panel,
    block,
    kite,
    star,
    disc,
    band,
    ribbon,
    mould,
    lathe,
    grid,
    tube,
    orb,
    crystal,
    petal,
  } = k;
  const { abs, sin, cos, max, min, PI, hypot } = Math;
  const navy = 0x15315f,
    deep = 0x1d5596,
    glacier = 0x2f82dc,
    ice = 0x78bdf8,
    frost = 0xb0dcff,
    snow = 0xd6e8ff,
    pearl = 0xc0d4f8,
    marble = 0xa4bdea,
    shade = 0x7690c6,
    slate = 0x566c9c;
  const gold = k.metal(0xd9b56c),
    pale = k.metal(0xf6e2a9),
    brass = k.metal(0x9b7646);
  const white = tint(0xf4ffff, 1.9),
    cyan = tint(0x8fe6ff, 1.6),
    azure = tint(0x46a8ff, 1.4),
    blue = tint(0x2b6bf0, 1.2);
  const flames = [white, cyan, azure, blue],
    glow = tint(0xc6f1ff, 1.45);

  // Honed octagons keep the lanes calm. Blue keystones pick out the grid,
  // then stop at the sheet of old ice that runs from door to door.
  const edgeShade = (x, z) => {
    const d = abs(x - 6),
      bay = z > 3.3 && z < 8.7 ? smooth(4.62, 3.95, d) : 1;
    return (0.74 + 0.26 * bay) * (0.74 + 0.26 * smooth(2.3, 3.6, z)) * (0.97 + 0.05 * sin(1.7 * x - 0.8 * z));
  };
  const pave = k.paving(k.hallFloor, edgeShade);
  pave(
    slate,
    [
      [-1, 0],
      [13, 0],
      [13, 14],
      [-1, 14],
    ],
    -8,
  );
  const p = 0.94,
    c = 0.2;
  for (let i = -8; i < 9; i++)
    for (let j = 0; j < 16; j++) {
      const x = 6 + (i + 0.5) * p,
        z = 0.52 + j * p,
        h = p / 2 - 0.011;
      const tone = vary([0xb2c9f3, 0xa5bdec, 0xc0d4f8][(((i * 2 + j * 5) % 3) + 3) % 3], 0.05);
      pave(
        (u, w) => mix(tone, snow, 0.3 + 0.25 * sin(2.4 * (u + w) + i)),
        [
          [-h + c, -h],
          [h - c, -h],
          [h, -h + c],
          [h, h - c],
          [h - c, h],
          [-h + c, h],
          [-h, h - c],
          [-h, -h + c],
        ].map(([u, w]) => [x + u, z + w]),
      );
      const X = x + p / 2,
        Z = z + p / 2,
        r = c - 0.012;
      pave((i + j) % 2 ? glacier : deep, [
        [X - r, Z],
        [X, Z - r],
        [X + r, Z],
        [X, Z + r],
      ]);
      pave(
        (i + j) % 2 ? frost : pale,
        [
          [X - r * 0.4, Z],
          [X, Z - r * 0.4],
          [X + r * 0.4, Z],
          [X, Z + r * 0.4],
        ],
        1,
      );
    }
  // Glacial glass. Large broken planes, pale fractures and an upside-down
  // colonnade painted under the surface make it read as reflective depth.
  const axis = 1.12,
    jag = (i) => axis + 0.1 * sin(i * 0.83) + 0.07 * sin(i * 2.1) + 0.035 * sin(i * 4.4);
  for (let i = 0; i < 46; i++) {
    const z = 0.9 + i * 0.28,
      Z = z + 0.28;
    if (Z > 13.5) break;
    const L = 6 - jag(i),
      l = 6 - jag(i + 1),
      R = 6 + jag(i + 20),
      r = 6 + jag(i + 21),
      tone = (x, w) =>
        mix(
          mix(0x1668d8, 0x1248a8, smooth(0, 1.1, abs(x - 6))),
          0x4aaeff,
          0.32 + 0.3 * sin(w * 0.9 + x * 1.4) * cos(x * 3 - w * 0.5),
        );
    pave(
      white,
      [
        [L - 0.05, z],
        [R + 0.05, z],
        [r + 0.05, Z],
        [l - 0.05, Z],
      ],
      2,
    );
    for (let j = 0; j < 4; j++)
      pave(
        tone,
        [
          [lerp(L, R, j / 4), z],
          [lerp(L, R, (j + 1) / 4), z],
          [lerp(l, r, (j + 1) / 4), Z],
          [lerp(l, r, j / 4), Z],
        ],
        3,
      );
  }
  flat(6, 0, 0, () => {
    // Reflected lancets shimmer from the north windows.
    for (let i = 0; i < 9; i++) {
      const x = rand(-0.85, 0.85),
        y = -rand(2.9, 12.9),
        h = rand(0.5, 1.1),
        w = rand(0.09, 0.2);
      shape(
        (u, v) => mix(0x58b4ff, 0x1a62cc, abs(v - y) / h),
        [
          [x - w, y],
          [x - w * 0.8, y - h * 0.6],
          [x, y - h],
          [x + w * 0.7, y - h * 0.5],
          [x + w, y + 0.05],
          [x + w * 0.3, y + h * 0.55],
          [x - w * 0.5, y + h * 0.4],
        ],
        4 * step,
      );
    }
    for (let i = 0; i < 26; i++) {
      let x = rand(-0.95, 0.95),
        y = -rand(2.6, 13.1),
        a = rand(0, tau);
      const path = [[x, y]];
      for (let j = 0; j < 4; j++) {
        a += rand(-0.7, 0.7);
        x = max(-1, min(1, x + 0.23 * cos(a)));
        y = max(-13.4, min(-2.6, y + 0.23 * sin(a)));
        path.push([x, y]);
      }
      ribbon(i % 3 ? frost : white, path, (t) => 0.022 * (1 - t) + 0.004, 5 * step);
    }
    for (let i = 0; i < 40; i++)
      disc(frost, rand(0.008, 0.026), 5 * step, rand(-0.95, 0.95), -rand(2.6, 13.3), 7);
  });
  flat(6, 0, 6.5, () => {
    const oct = (w, h, q) => [
      [-w + q, -h],
      [w - q, -h],
      [w, -h + q],
      [w, h - q],
      [w - q, h],
      [-w + q, h],
      [-w, h - q],
      [-w, -h + q],
    ];
    ribbon(pale, oct(2.4, 2.9, 0.8), 0.05, 6 * step, true);
    ribbon(deep, oct(2.31, 2.81, 0.77), 0.09, 6 * step, true);
    ribbon(frost, oct(2.23, 2.73, 0.74), 0.025, 6 * step, true);
    for (const s of sides)
      for (const t of sides)
        local(s * 1.83, t * 2.33, 0, () => {
          // Frost ferns grow into the four corners.
          for (const [a, l] of [
            [0, 0.52],
            [0.55, 0.4],
            [-0.55, 0.4],
          ]) {
            const d = Math.atan2(-t, -s) + a;
            ribbon(glacier, [[0, 0], polar(d, l)], (u) => 0.03 * (1 - u) + 0.006, 6 * step);
            for (let i = 1; i < 5; i++)
              for (const q of sides)
                ribbon(
                  glacier,
                  [polar(d, (l * i) / 5), polar(d + q * 0.32, (l * i) / 5 + 0.11 - 0.013 * i)],
                  0.013,
                  6 * step,
                );
          }
          star(pale, 0, 0, 7 * step, 0.12, 0.34, 6);
          disc(deep, 0.03, 8 * step, 0, 0, 8);
        });
    for (let i = 0; i < 12; i++)
      local(
        0,
        0,
        0,
        () => {
          shape(
            i % 2 ? pale : frost,
            [
              [-0.07, 1.66],
              [0, i % 2 ? 1.9 : 2.06],
              [0.07, 1.66],
            ],
            6 * step,
          );
        },
        { roll: (i * tau) / 12 },
      );
    k.seal(2, 1.64, 6 * step, {
      field: 0x2a66c4,
      inner: 0x5f9ff0,
      lacquer: 0x2560b4,
      mark: 0xf5fcff,
      dark: navy,
      tick: pale,
    });
  });
  k.finish("White octagons • glacial glass and snow seal");

  // Soft wind-packed snow. It rolls over an edge instead of sitting as a box.
  function drift(x, y, z, w, d, h, seed = 0) {
    grid(
      max(6, Math.round(w * 7)),
      6,
      (u, t) => {
        const a = 2 * u - 1,
          b = 2 * t - 1,
          e = (1 - abs(a) ** 6) * (1 - abs(b) ** 3),
          wob = 0.74 + 0.2 * sin(u * w * 4.1 + seed) + 0.12 * sin(u * w * 9 + seed * 3 + b);
        return [
          x + (a * w) / 2,
          y + h * max(0, e) ** 0.6 * wob - 0.02,
          z + (b * d) / 2 + 0.045 * sin(u * w * 5 + seed) * abs(b),
          mix(0x9fbff0, 0xe4f0ff, max(0, e) ** 0.5),
        ];
      },
      { flip: true },
    );
  }
  const icicle = (x, y, z, r, h) =>
    lathe(
      x,
      y,
      z,
      [
        [0, -h, white],
        [r * 0.35, -h * 0.6, frost],
        [r * 0.8, -h * 0.2, ice],
        [r, 0, glacier],
      ],
      6,
    );

  mirror(6, (s) => {
    block(marble, 3.8, -0.3, 1.72, 5.7, 0.42, 1.5, { bevel: 0.035 });
    block(gold, 3.8, 0.03, 2.455, 5.7, 0.05, 0.06, { bevel: 0.015 });
    block(shade, 3.95, 0, 0.72, 5.6, 4.1, 0.7);
    for (const [x, w, h] of [
      [3.05, 0.76, 2.0],
      [5.25, 0.8, 2.0],
    ]) {
      // Each window has sky, a frozen ridge, stone tracery and real reveal.
      cut(
        marble,
        k.archOutline(1.1, 3.9, w, h, { point: 0.42, foot: 0.5 }).map(([u, y]) => [u + x, y]),
        1.36,
        0.3,
        0,
        { side: shade },
      );
      const at = (u, y) => [x + u, y];
      shape(
        (u, y) => mix(tint(0xbfe9ff, 1.25), 0x3377cf, smooth(1.2, 3.2, y)),
        rect(x, 1.85, w * 2, 3.0),
        1.08,
      );
      // Two ranges behind the mullions. Let the high peak wander between lights.
      const summit = x < 4 ? -0.19 : 0.4;
      for (const [z, base, cap, ridge] of [
        [
          1.1,
          0x709ed5,
          snow,
          [
            [-1, 1.34],
            [-0.67, 1.7],
            [-0.52, 1.61],
            [summit, 1.92],
            [summit + 0.27, 1.54],
            [0.78, 1.68],
            [1, 1.39],
          ],
        ],
        [
          1.115,
          0x4276b3,
          ice,
          [
            [-1, 1.26],
            [-0.6, 1.41],
            [-summit, 1.18],
            [0.64, 1.49],
            [1, 1.35],
          ],
        ],
      ]) {
        const top = ridge.map(([u, y]) => at(u * w, y));
        shape((u, y) => mix(base, cap, smooth(1.05, 1.65, y)), [at(-w, 0.4), ...top, at(w, 0.4)], z);
      }
      const peak = at(summit * w, 1.92);
      shape(snow, [at(-0.52 * w, 1.61), peak, at((summit - 0.06) * w, 1.66)], 1.106);
      shape(frost, [peak, at((summit + 0.27) * w, 1.54), at((summit - 0.06) * w, 1.66)], 1.106);
      for (let i = 0; i < 9; i++)
        star(white, x + rand(-w, w) * 0.85, rand(1.8, 2.6), 1.12, rand(0.025, 0.055), 0.3);
      mould(
        k.archPath(w, h, { point: 0.42, foot: 0.5 }).map(([u, y]) => at(u, y)),
        [
          [-0.05, 1.12, deep],
          [-0.03, 1.34, ice],
          [0.01, 1.405, frost],
          [0.036, 1.42, pale],
          [0.074, 1.41, gold],
          [0.095, 1.37, slate],
          [0.17, 1.415, 0x70bada],
          [0.19, 1.45, snow],
          [0.225, 1.45, pearl],
          [0.26, 1.36, shade],
        ],
      );
      for (const u of [-0.27, 0.27]) panel(snow, x + (u * w) / 0.78, 1.45, 1.24, 0.055, 2.1, 0.1, 0.02);
      for (const u of [-0.52, 0, 0.52])
        mould(
          k
            .archPath(w / 3 - 0.02, 2.1, { n: 8, point: 0.5, foot: 2.02 })
            .map(([a, y]) => at(a + (u * w) / 0.78, y)),
          [
            [-0.02, 1.17, shade],
            [0, 1.25, snow],
            [0.045, 1.25, snow],
            [0.055, 1.17, shade],
          ],
        );
      local(x, 2.64, 1.2, () => {
        mould(
          range(20, (i) => polar((i * tau) / 20, 0.17)),
          [
            [-0.02, -0.04, shade],
            [0, 0.05, snow],
            [0.05, 0.05, pale],
            [0.07, -0.04, shade],
          ],
          true,
        );
        k.insignia(2, 0.19, 0.02, deep, white);
      });
      block(pearl, x, 0.36, 1.42, 1.9, 0.14, 0.36, { bevel: 0.04 });
      drift(x, 0.5, 1.42, 1.7, 0.3, 0.11, x);
    }
    for (const x of [1.94, 4.16, 6.36]) {
      k.column(x, 0.1, 1.5, 0.23, 3.5, pearl, { dark: shade, cap: snow, metal: pale });
      for (const y of [1.3])
        lathe(
          x,
          y,
          1.5,
          [
            [0.22, 0, brass],
            [0.26, 0.03, pale],
            [0.26, 0.1, gold],
            [0.22, 0.13, brass],
          ],
          18,
        );
    }
    // A pale-gold cornice supports a heavy, melting eave.
    for (const [y, h, z, d, c0] of [
      [3.6, 0.12, 1.3, 1.0, shade],
      [3.72, 0.1, 1.36, 1.1, gold],
      [3.82, 0.3, 1.38, 1.08, pearl],
      [4.12, 0.09, 1.44, 1.2, pale],
      [4.2, 0.16, 1.46, 1.26, snow],
    ])
      block(c0, 3.6, y, z, 6.5, h, d, { bevel: 0.035 });
    for (let i = 0; i < 12; i++) {
      const x = 1.5 + i * 0.46;
      kite(i % 2 ? deep : glacier, x, 3.97, 1.925, 0.15, 0.085, 0.03);
    }
    drift(3.62, 4.34, 1.36, 6.5, 1.35, 0.3, 2);
    for (let i = 0; i < 26; i++)
      icicle(1.45 + i * 0.21, 4.16, 2.03 + 0.02 * sin(i), rand(0.03, 0.055), rand(0.12, 0.42));
    for (const x of [4.16, 6.36]) {
      block(pearl, x, 4.3, 1.4, 0.42, 0.4, 0.42, { bevel: 0.05 });
      for (let i = 0; i < 5; i++)
        crystal(
          x + rand(-0.1, 0.1),
          4.68,
          1.4 + rand(-0.1, 0.1),
          0.09,
          rand(0.35, 0.85),
          pick([ice, frost, glacier]),
          { lean: [rand(-0.2, 0.2), rand(-0.1, 0.1)] },
        );
    }
  });
  k.finish("North wall • winter windows and frozen eaves");

  // Folded ice relief. The perimeter sinks into the stone and the ridge
  // rises towards the tip, leaving one long blue plane and a frosted lip.
  function lancet(base, left, tip, right, z, depth) {
    const a = [...base, z],
      b = [...left, z],
      c = [...tip, z],
      d = [...right, z];
    const crest = [lerp(base[0], tip[0], 0.58), lerp(base[1], tip[1], 0.58), z + depth];
    face([0x5787bf, ice, frost], [a, b, crest]);
    face([frost, snow, ice], [b, c, crest]);
    face([ice, frost, 0x528cc7], [c, d, crest]);
    face([0x4976ab, ice, 0x70bada], [d, a, crest]);
  }

  k.portal({
    stone: pearl,
    dark: slate,
    runner: 0x2a68b8,
    trim: pale,
    glow: tint(0x9be2ff, 1.35),
    treads: marble,
    H: 3.3,
    W: 1.6,
    w: 0.74,
    spring: 1.6,
    point: 0.42,
    rows: [
      [0, -0.12, navy],
      [0, 0.025, brass],
      [0.035, 0.085, pale],
      [0.08, 0.085, gold],
      [0.105, 0.025, navy],
      [0.16, 0.045, 0x23629e],
      [0.25, 0.132, 0x84d4ef],
      [0.27, 0.145, snow],
      [0.31, 0.116, frost],
      [0.34, 0.06, slate],
      [0.365, 0.098, gold],
      [0.39, 0.1, pale],
      [0.425, 0.012, shade],
    ],
  });
  mirror(6, (s) => {
    k.column(1.5, 0, 2.3, 0.2, 3.1, pearl, { dark: shade, cap: snow, metal: pale });
    // The two fans echo the wings of the swans below the windows.
    lancet([0.47, 2.995], [0.89, 2.61], [1.22, 1.84], [1.17, 2.61], 2.415, 0.1);
    lancet([0.53, 3.04], [0.98, 2.91], [1.26, 2.69], [1.2, 3.02], 2.415, 0.085);
    // A steep white gable, crocketed with ice.
    cut(
      pearl,
      [
        [0, 3.2],
        [1.85, 3.2],
        [1.85, 3.36],
        [0, 5.35],
      ],
      2.36,
      0.7,
      0.0,
      { side: shade },
    );
    tube(
      pale,
      [
        [1.95, 3.3, 2.4],
        [0, 5.42, 2.4],
      ],
      0.06,
      { m: 7 },
    );
    tube(
      snow,
      [
        [1.9, 3.46, 2.2],
        [0, 5.55, 2.2],
      ],
      0.13,
      { m: 9 },
    );
    for (let i = 0; i < 6; i++) {
      const t = 0.08 + i * 0.16;
      crystal(lerp(1.92, 0, t), lerp(3.45, 5.55, t), 2.24, 0.075, 0.36, i % 2 ? ice : frost, {
        n: 5,
        lean: [0.14, 0],
      });
    }
    crystal(1.55, 3.4, 2.3, 0.13, 0.95, glacier, { tip: white });
    crystal(1.76, 3.4, 2.36, 0.08, 0.5, ice, { lean: [0.15, 0] });
    for (let i = 0; i < 8; i++) icicle(0.12 + i * 0.2, 3.24, 2.44, rand(0.025, 0.042), rand(0.1, 0.26));
  });
  cut(
    gold,
    [
      [6, 2.72],
      [6.17, 2.98],
      [6, 3.21],
      [5.83, 2.98],
    ],
    2.59,
    0.18,
    0.018,
    { edge: pale, side: brass },
  );
  kite(ice, 6, 2.98, 2.587, 0.13, 0.19, 0.09);
  crystal(6, 5.4, 2.2, 0.14, 0.95, ice, { turn: 0, tip: white });
  local(6, 4.02, 2.38, () => {
    const round = (r, rows) =>
      mould(
        range(48, (i) => polar((i * tau) / 48, r)),
        rows,
        true,
      );
    disc(0x5aaeea, 0.66, 0.02, 0, 0, 48, deep);
    for (let i = 0; i < 12; i++)
      shape(
        i % 2 ? glacier : 0x2a70bb,
        [[0, 0], polar((i * tau) / 12 - 0.14, 0.64), polar((i * tau) / 12 + 0.14, 0.64)],
        0.026,
      );
    round(0.62, [
      [0, 0.02, navy],
      [0.03, 0.1, pale],
      [0.08, 0.11, gold],
      [0.1, 0.05, navy],
      [0.15, 0.05, glacier],
      [0.18, 0.1, snow],
      [0.26, 0.1, snow],
      [0.3, 0, shade],
    ]);
    k.insignia(2, 0.66, 0.034, deep, 0xffffff);
    for (let i = 0; i < 12; i++) {
      const [x, y] = polar((i * tau) / 12, 0.84);
      kite(i % 2 ? pale : ice, x, y, 0.1, 0.05, 0.09, 0.04);
    }
  });
  k.finish("Gabled gate • snow-crystal rose");

  // Swans cut from one clear block. Broad wing planes catch blue and white.
  function swan(x, z, yaw, size) {
    local(
      x,
      0.12,
      z,
      () => {
        lathe(
          0,
          0,
          0,
          [
            [0.52, 0, shade],
            [0.52, 0.14, pearl],
            [0.46, 0.2, pale],
            [0.46, 0.25, gold],
            [0.38, 0.28, deep],
            [0.38, 0.3, glacier],
            [0, 0.31, frost],
          ],
          8,
        );
        lathe(
          0,
          0.52,
          0,
          [
            [0, -0.22, deep],
            [0.2, -0.2, glacier],
            [0.33, -0.04, ice],
            [0.32, 0.1, frost],
            [0.16, 0.2, snow],
            [0, 0.22, snow],
          ],
          12,
          { scale: [0.74, 1, 1.2] },
        );
        tube(
          (t) => mix(ice, snow, t),
          [
            [0, 0.6, 0.3],
            [0, 0.82, 0.52],
            [0, 1.12, 0.42],
            [0, 1.36, 0.3],
            [0, 1.46, 0.44],
            [0, 1.4, 0.58],
          ],
          (t) => 0.1 - 0.045 * t,
          { n: 18, m: 9 },
        );
        orb(snow, 0, 1.41, 0.55, 0.088, 10);
        tube(
          gold,
          [
            [0, 1.4, 0.6],
            [0, 1.34, 0.78],
          ],
          (t) => 0.042 * (1 - t) + 0.006,
          { m: 6 },
        );
        for (const s of sides)
          for (let i = 0; i < 6; i++)
            petal(
              s * (0.17 + 0.03 * i),
              0.56 + 0.045 * i,
              0.26 - 0.05 * i,
              -half + s * (0.12 + 0.13 * i),
              0.72 - 0.03 * i,
              0.13,
              0.16 + 0.075 * i,
              i % 2 ? ice : frost,
              white,
              0.1,
            );
        for (let i = -2; i <= 2; i++) petal(0, 0.6, -0.3, -half + i * 0.24, 0.34, 0.07, 0.24, ice, white, 0);
      },
      { yaw, scale: size },
    );
  }
  mirror(6, (s) => {
    k.cresset(3.05, 0.12, 1.98, flames, { lacquer: 0x2866b5, stone: shade, scale: 0.9 });
    swan(5.2, 1.92, -0.35, 0.86);
    for (const [x, z, h] of [
      [4.12, 2.2, 0.42],
      [4.3, 2.12, 0.62],
      [4.42, 2.26, 0.3],
      [6.1, 2.2, 0.36],
      [6.24, 2.05, 0.56],
    ])
      crystal(x, 0.1, z, 0.08, h, pick([ice, glacier]), { tip: white, lean: [rand(-0.08, 0.08), 0] });
  });
  k.finish("Ice swans and blue fires");

  // Glacier wells. The highest shards sit south, clear of the north lane.
  k.bay((s) => {
    flat(5.55, 0, 6, () =>
      shape(
        (x, y) => mix(0x1668d8, 0x4aaeff, 0.32 + 0.3 * sin(3 * x + y) * sin(2.6 * y)),
        rect(0, 0, 2.3, 5.4),
        -0.26,
      ),
    );
    k.curb([
      [-0.36, -0.3, navy],
      [-0.36, 0.08, slate],
      [-0.32, 0.13, pale],
      [-0.27, 0.14, gold],
      [-0.25, 0.1, slate],
      [-0.22, 0.15, snow],
      [-0.07, 0.15, pearl],
      [0, 0.08, shade],
      [0, -0.02, slate],
    ]);
    flat(0, 0, 0, () => {
      for (let i = 0; i < 12; i++) {
        let x = rand(4.95, 6.3),
          y = -rand(4.1, 7.9),
          a = rand(0, 6);
        const path = [[x, y]];
        for (let j = 0; j < 3; j++) {
          a += rand(-0.6, 0.6);
          path.push([
            (x = max(4.9, min(6.4, x + 0.26 * cos(a)))),
            (y = max(-8.1, min(-3.9, y + 0.26 * sin(a)))),
          ]);
        }
        ribbon(white, path, (t) => 0.02 * (1 - t) + 0.004, -0.252);
      }
    });
    for (const [x, z, n, h] of [
      [5.9, 4.7, 5, 0.55],
      [5.35, 5.6, 6, 0.8],
      [6.05, 6.35, 7, 1.5],
      [5.45, 7.25, 7, 1.45],
      [6.1, 7.75, 7, 2.35],
    ])
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / (n - 1),
          d = i ? rand(0.14, 0.3) : 0,
          q = i ? rand(0.35, 0.7) : 1;
        crystal(
          x + d * cos(a),
          -0.27,
          z + d * sin(a),
          (0.09 + h * 0.05) * (i ? 0.8 : 1.15),
          h * q + 0.2,
          pick([glacier, ice, ice, frost]),
          { lean: [cos(a) * d * 1.1, sin(a) * d * 0.7], tip: white, foot: deep },
        );
      }
    drift(6.1, -0.27, 5.4, 0.7, 0.9, 0.2, 1);
    drift(5.15, -0.27, 6.5, 0.5, 0.8, 0.16, 5);
    drift(5.6, -0.27, 8.05, 1.5, 0.4, 0.17, 3);
    drift(5.75, 0.11, 3.65, 1.3, 0.26, 0.13, 2);
    drift(5.8, 0.11, 8.35, 1.3, 0.27, 0.15, 6);
    drift(4.64, 0.11, 5.1, 0.22, 1.3, 0.07, 3);
    drift(4.64, 0.11, 7.3, 0.22, 0.9, 0.06, 1);
  });
  k.finish("Glacier wells • split ice and snow lips");

  mirror(6, (s) => {
    block(shade, 7.0, -1.2, 7.3, 0.86, 1.62, 12.6, { bevel: 0.05 });
    block(gold, 6.98, 0.38, 7.3, 0.92, 0.05, 12.55, { bevel: 0.015 });
    block(pearl, 7.0, 0.43, 7.3, 0.98, 0.1, 12.6, { bevel: 0.035 });
    for (let i = 0; i < 12; i++)
      local(
        6.555,
        0.16,
        1.55 + i * 1.04,
        () => {
          cut(marble, rect(0, 0, 0.84, 0.34, 0.07), 0.02, 0.03, 0.025);
          kite(i % 2 ? glacier : gold, 0, 0, 0.022, 0.16, 0.09, 0.03);
        },
        { yaw: -half },
      );
    // Slender ice arcade. Its openings leave pointed pools of light.
    local(
      7.0,
      0.53,
      0,
      () => {
        for (let i = 0; i < 4; i++) {
          const z = 2.75 + i * 2.94,
            o = k.archOutline(1.47, 2.62, 1.16, 1.0, { point: 0.32 }).map(([u, y]) => [u + z, y]);
          cut(pearl, o, 0.16, 0.32, 0, {
            side: 0x689acf,
            front: (u, y) => mix(0x78a5d9, snow, smooth(1.25, 2.62, y)),
          });
          for (const f of [1, -1])
            local(
              0,
              0,
              0,
              () => {
                const arch = k.archPath(1.16, 1, { point: 0.32 }).map(([u, y]) => [f * z + u, y]);
                mould(
                  arch,
                  f > 0
                    ? [
                        [-0.05, 0.12, deep],
                        [-0.034, 0.205, frost],
                        [0, 0.218, pale],
                        [0.026, 0.21, gold],
                        [0.047, 0.17, slate],
                        [0.06, 0.16, shade],
                      ]
                    : [
                        [-0.05, 0.12, slate],
                        [-0.03, 0.2, pale],
                        [0.03, 0.21, gold],
                        [0.06, 0.16, shade],
                      ],
                );
              },
              { yaw: f > 0 ? 0 : PI },
            );
          mirror(z, () => {
            lancet([0.22, 2.53], [0.58, 2.27], [0.97, 2.06], [0.82, 2.44], 0.156, 0.076);
            lancet([0.56, 2.55], [0.87, 2.45], [1.13, 2.32], [1.08, 2.55], 0.156, 0.067);
          });
          for (const u of [-0.74, 0.74])
            for (const f of [0.165])
              local(z + u * 1.55, 2.12, f, () => {
                disc(glacier, 0.16, 0, 0, 0, 16, deep);
                k.insignia(2, 0.16, 0.006, deep, white);
              });
          block(pale, z, 2.62, 0, 2.94, 0.06, 0.46, { bevel: 0.02 });
          block(snow, z, 2.68, 0, 2.94, 0.1, 0.52, { bevel: 0.03 });
          drift(z, 2.76, 0, 2.86, 0.6, 0.22, i * 2);
          for (let j = 0; j < 9; j++)
            icicle(z - 1.3 + j * 0.32, 2.66, 0.25, rand(0.025, 0.045), rand(0.1, 0.3));
        }
        for (let i = 0; i < 5; i++) {
          const z = 1.28 + i * 2.94;
          block(pearl, z, 0, 0, 0.44, 2.72, 0.5, { bevel: 0.05, corner: 0.08 });
          block(gold, z, 0.3, 0, 0.48, 0.06, 0.54, { bevel: 0.02, corner: 0.08 });
          block(gold, z, 2.3, 0, 0.48, 0.06, 0.54, { bevel: 0.02, corner: 0.08 });
          crystal(z, 2.76, 0, 0.14, 0.74, i % 2 ? ice : glacier, { turn: 0, tip: white });
        }
      },
      { yaw: -half },
    );
  });
  k.finish("Snow-capped ice arcades");

  k.terrace({ stone: marble, dark: slate, trim: gold, edge: pale, runner: 0x2a68b8, bed: 0x9cb9e2 });
  mirror(6, (s) => {
    drift(4.05, -0.24, 12.55, 4.75, 1.75, 0.26, 3);
    for (const [x, z, h] of [
      [2.35, 12.9, 0.62],
      [3.5, 12.35, 0.5],
      [4.5, 13.0, 0.8],
      [5.7, 12.5, 0.66],
    ]) {
      // Little frosted firs with folded, snow-loaded skirts.
      tube(
        umber,
        [
          [x, -0.1, z],
          [x, h * 0.5, z],
        ],
        0.035,
        { m: 5 },
      );
      for (let j = 0; j < 4; j++)
        lathe(
          x,
          0.02 + h * (0.08 + j * 0.24),
          z,
          [
            [h * (0.42 - 0.09 * j), 0, 0x2f7f93],
            [h * (0.43 - 0.09 * j), 0.02, 0x63b1c0],
            [h * (0.2 - 0.035 * j), h * 0.16, frost],
            [0.01, h * 0.34, white],
          ],
          7,
          { phase: j * 0.4 },
        );
    }
    for (let i = 0; i < 9; i++)
      crystal(
        rand(1.95, 6.2),
        -0.1,
        rand(11.95, 13.2),
        rand(0.05, 0.1),
        rand(0.2, 0.42),
        pick([ice, glacier, frost]),
        { lean: [rand(-0.12, 0.12), rand(-0.1, 0.1)], tip: white },
      );
    for (let i = 0; i < 9; i++)
      k.flower(
        2.1 + i * 0.5,
        0.03,
        11.92 + 0.1 * sin(i * 2.4),
        0.11,
        i % 2 ? 0x8fb6f2 : 0xeaf4ff,
        pale,
        6,
        2,
      );
    for (const z of [11.72, 13.42]) {
      block(pearl, 1.68, 0, z, 0.42, 0.26, 0.42, { bevel: 0.05, corner: 0.1 });
      block(gold, 1.68, 0.26, z, 0.36, 0.04, 0.36, { bevel: 0.015, corner: 0.08 });
    }
    crystal(1.68, 0.3, 11.72, 0.1, 0.36, ice, { turn: 0, tip: white });
    k.cresset(1.68, 0.28, 13.42, flames, { lacquer: 0x2866b5, stone: shade, scale: 0.52, fireHeight: 1.15 });
  });
  k.finish("Entrance • frosted garden");
}
