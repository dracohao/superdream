// The Champion's room • a pearl theatre held inside one cresting wave.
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
  bronze,
  copper,
  gold,
  gilt,
} from "./leagueKit.mjs";

export const name = "Champion’s Room";
export const indoor = true;
// Wallace, then the rival and Birch who follow the player in for the ending.
export const actors = { 1: 2, 2: 3, 3: 8 };

export default function champion({ root, map, random }) {
  const k = leagueKit({ root, random });
  k.expect(map, 13, 13);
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
    petal,
  } = k;
  const { abs, sin, cos, max, min, PI, hypot, atan2 } = Math;
  const ink = 0x08304f,
    navy = 0x0d4470,
    blue = 0x126c9c,
    teal = 0x0c7f8f,
    lagoon = 0x1fa3ae,
    aqua = 0x45c8cb,
    mint = 0x9cf0e2,
    foam = 0xe9fffb;
  const pearl = 0xf3e6d8,
    shell = 0xffefdf,
    blush = 0xf5c2c6,
    lilac = 0xb9b5e4,
    rose = 0xf07898,
    ruby = 0xb01633,
    wine = 0x6d0f2c,
    leaf = 0x2f9a5f,
    sprout = 0x9bd35a,
    fern = 0x15665a;
  const spray = tint(0xe8ffff, 1.5),
    sunlit = tint(0xfff3c4, 1.6);
  const cx = 6,
    cz = 6.5;

  // The octagon exactly joins the corners of the cartridge's walkable tiles.
  const deck = [
    [4.5, 2.5],
    [7.5, 2.5],
    [10.5, 5.5],
    [10.5, 7.5],
    [7.5, 10.5],
    [4.5, 10.5],
    [1.5, 7.5],
    [1.5, 5.5],
  ];
  const bridge = [
      [4.5, 10.5],
      [7.5, 10.5],
      [7.5, 12.5],
      [4.5, 12.5],
    ],
    door = [
      [5.22, 1],
      [6.78, 1],
      [6.78, 2.5],
      [5.22, 2.5],
    ];
  const pave = k.paving(
    [deck, bridge, door],
    (x, z) =>
      (0.8 + 0.2 * smooth(5.6, 4.2, hypot(x - cx, z - cz))) *
      (0.8 + 0.2 * smooth(2.2, 3.4, z)) *
      (1 + 0.05 * sin(2 * x + z)),
  );
  pave(
    ink,
    [
      [0, 0],
      [12, 0],
      [12, 13],
      [0, 13],
    ],
    -8,
  );
  // Mosaic courses turn around the seal while three long swells cross them.
  const swell = (x, z) => {
    const r = hypot(x - cx, z - cz),
      a = atan2(z - cz, x - cx);
    return sin(3 * a + 1.55 * r + 0.22 * sin(2.6 * r));
  };
  const glaze = (x, z) => {
    const w = swell(x, z);
    return w < 0 ? mix(teal, blue, smooth(0, -1, w)) : mix(lagoon, mix(aqua, mint, 0.55), smooth(0, 1, w));
  };
  for (let j = 0; j < 17; j++) {
    const r = 1.62 + j * 0.29,
      R = r + 0.29,
      n = Math.round((tau * (r + 0.14)) / 0.46),
      g = 0.008;
    for (let i = 0; i < n; i++) {
      const a = ((i + (j % 2) / 2) * tau) / n,
        b = a + tau / n,
        e = g / r,
        m = (a + b) / 2,
        q = rand(0.93, 1.08);
      const at = (t, l) => [cx + l * cos(t), cz + l * sin(t)],
        c = glaze(...at(m, r + 0.14));
      pave(
        (x, z) => tint(mix(c, glaze(x, z), 0.55), q),
        [
          at(a + e, r + g),
          at(m, (r + g) * 1.0),
          at(b - e, r + g),
          at(b - e, R - g),
          at(m, R - g),
          at(a + e, R - g),
        ],
      );
    }
  }
  // The gold wave: tapering spirals, each breaking into its own curl.
  const sweep = (path, width, c, layer) => {
    for (let i = 1; i < path.length; i++) {
      const n = path.length - 1,
        off = (j) => {
          const a = path[max(0, j - 1)],
            b = path[min(n, j + 1)],
            l = hypot(b[0] - a[0], b[1] - a[1]),
            w = width(j / n) / 2;
          return [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w];
        };
      const a = path[i - 1],
        b = path[i],
        u = off(i - 1),
        w = off(i);
      pave(
        c,
        [
          [a[0] - u[0], a[1] - u[1]],
          [b[0] - w[0], b[1] - w[1]],
          [b[0] + w[0], b[1] + w[1]],
          [a[0] + u[0], a[1] + u[1]],
        ],
        layer,
      );
    }
  };
  for (let i = 0; i < 3; i++) {
    const spiral = (o, r0, r1) =>
      range(46, (j) => {
        const t = j / 45,
          r = lerp(r0, r1, t),
          a = (i * tau) / 3 + o - (1.55 / 3) * r - 0.073 * sin(2.6 * r);
        return [cx + r * cos(a), cz + r * sin(a)];
      });
    sweep(spiral(0, 1.9, 5.6), (t) => 0.05 + 0.15 * sin(PI * min(1, t * 1.15)), bronze, 1);
    sweep(spiral(0, 1.9, 5.6), (t) => 0.03 + 0.11 * sin(PI * min(1, t * 1.15)), gold, 2);
    sweep(spiral(0.13, 2.0, 5.5), (t) => 0.02 + 0.03 * sin(PI * t), gilt, 2);
    sweep(spiral(-0.12, 2.1, 5.4), (t) => 0.02 + 0.05 * sin(PI * t), shell, 2);
    for (const [r, size, d] of [
      [2.75, 0.36, 1],
      [3.72, 0.46, 1],
    ]) {
      const a = (i * tau) / 3 - (1.55 / 3) * r - 0.073 * sin(2.6 * r) + 0.28,
        x = cx + r * cos(a),
        z = cz + r * sin(a);
      const curl = range(30, (j) => {
        const t = j / 29,
          q = a - 1.6 + d * t * 8.2,
          l = size * (1 - 0.86 * t);
        return [x + l * cos(q), z + l * sin(q)];
      });
      sweep(curl, (t) => 0.085 * (1 - 0.75 * t), bronze, 3);
      sweep(curl, (t) => 0.058 * (1 - 0.75 * t), gilt, 4);
      flat(x, 0, z, () => disc(shell, 0.035, 5 * step, 0, 0, 10));
    }
  }
  flat(cx, 0, cz, () => {
    const at = (i) => i * step;
    for (let i = 0; i < 24; i++)
      local(
        0,
        0,
        0,
        () => {
          shape(
            i % 2 ? gilt : shell,
            [
              [-0.13, 1.5],
              [-0.1, i % 2 ? 1.72 : 1.84],
              [0, i % 2 ? 1.79 : 1.95],
              [0.1, i % 2 ? 1.72 : 1.84],
              [0.13, 1.5],
            ],
            at(i % 2 ? 4 : 3),
          );
          if (!(i % 2))
            shape(
              teal,
              [
                [-0.055, 1.6],
                [0, 1.88],
                [0.055, 1.6],
              ],
              at(5),
            );
        },
        { roll: (i * tau) / 24 },
      );
    disc(0x1b93a0, 1.62, at(6), 0, 0, 80, 0x0f6f88);
    for (const [r, R, c, i] of [
      [1.36, 1.62, ink, 7],
      [1.385, 1.595, teal, 8],
      [1.36, 1.385, gilt, 8],
      [1.595, 1.625, gold, 8],
      [1.27, 1.285, aqua, 7],
    ])
      band(c, r, R, at(i), 0, tau, 96);
    for (let i = 0; i < 32; i++) {
      const a = (i * tau) / 32;
      if (i % 8 === 0) {
        const [x, y] = polar(a, 1.49);
        disc(gold, 0.115, at(9), x, y, 18);
        disc(shell, 0.085, at(10), x, y, 18);
        disc(rose, 0.035, at(11), x, y, 10);
      } else
        shape(
          i % 2 ? mint : gilt,
          [polar(a - 0.045, 1.49), polar(a, 1.43), polar(a + 0.045, 1.49), polar(a, 1.55)],
          at(9),
        );
    }
    // Pearl fins fan from the drop, matching the emblem in Wallace's arena.
    for (const s of sides)
      for (let i = 0; i < 6; i++) {
        const a0 = -0.42 + 0.24 * i,
          l = 1.22 - 0.07 * abs(i - 2),
          q = range(14, (j) => {
            const t = j / 13,
              r = lerp(0.3, l, t),
              a = a0 + 0.5 * t * (1 - t) - 0.16 * t;
            return [s * r * cos(a), r * sin(a)];
          });
        ribbon(i % 2 ? shell : foam, q, (t) => 0.015 + 0.12 * sin(PI * t) ** 0.8 * (1 - 0.3 * t), at(7));
        ribbon(i % 2 ? lilac : aqua, q.slice(3), (t) => 0.022 * (1 - t) + 0.004, at(8));
      }
    disc(ink, 0.37, at(8), 0, 0, 40);
    band(gilt, 0.3, 0.36, at(9), 0, tau, 40);
    disc(navy, 0.3, at(9), 0, 0, 40);
    const drop = (r) => [
      ...range(17, (i) => {
        const a = -PI - 0.42 + (i * (PI + 0.84)) / 16;
        return [r * cos(a), r * sin(a) - r * 0.25];
      }),
      [0, r * 1.62],
    ];
    shape((x, y) => mix(foam, aqua, 0.5 - y * 2.4 + x), drop(0.155), at(10));
    shape(
      foam,
      [
        [-0.08, -0.09],
        [-0.045, -0.13],
        [-0.02, 0.02],
        [-0.05, 0.05],
      ],
      at(11),
    );
  });
  // Ruby runner from the arena. Flat pearl nosings recall the cartridge's
  // broad stair without lifting anybody's feet away from their live tile.
  for (const [z, Z] of [
    [1.2, 4.42],
    [9.0, 12.5],
  ]) {
    for (let i = 0; i < 9; i++) {
      const y = z + 0.3 + i * 0.44;
      if (y > Z - 0.1) break;
      for (const s of sides) {
        pave(
          shell,
          [
            [cx + s * 0.82, y],
            [cx + s * 1.44, y],
            [cx + s * 1.44, y + 0.055],
            [cx + s * 0.82, y + 0.055],
          ],
          5,
        );
        pave(
          tint(blue, 0.8),
          [
            [cx + s * 0.82, y + 0.055],
            [cx + s * 1.44, y + 0.055],
            [cx + s * 1.44, y + 0.09],
            [cx + s * 0.82, y + 0.09],
          ],
          5,
        );
      }
    }
    k.carpet(6, z, Z, 1.58, ruby, 6);
    flat(6, 0, 0, () => {
      for (let y = z + 0.42; y < Z - 0.2; y += 0.72) {
        for (const s of sides)
          ribbon(
            gilt,
            range(12, (i) => {
              const t = i / 11,
                a = t * 4.6;
              return [s * (0.17 + 0.15 * (1 - 0.8 * t) * cos(a)), -y + 0.15 * (1 - 0.8 * t) * sin(a)];
            }),
            (t) => 0.035 * (1 - 0.6 * t),
            8 * step,
          );
        kite(gilt, 0, -y, 8 * step, 0.05, 0.12);
      }
    });
  }
  k.finish("Tidal mosaic • pearl fins and golden swells");

  // A single oval basin. Its shaded ripples, foam rings and depth are sculpted.
  const RX = 7.25,
    RZ = 5.65,
    oval = (a, r = 1, x = 0) => [
      cx + (RX + x) * r * cos(a),
      cz - (a > PI ? RZ + 0.45 : RZ) * r * sin(a) - x * sin(a),
    ];
  const wet = -0.32;
  grid(112, 13, (u, t) => {
    const a = u * tau,
      r = lerp(0.4, 1.0, t),
      [x, z] = oval(a, r),
      w = 0.5 + 0.5 * sin(2.3 * x + 1.4 * sin(1.7 * z)) * sin(2.8 * z - 1.1 * sin(1.3 * x)),
      edge = smooth(0.86, 1, r);
    return [
      x,
      wet + 0.035 * w,
      z,
      mix(mix(mix(navy, blue, 0.35), lagoon, w * 0.8), mint, smooth(0.8, 1, w) * 0.55 + edge * 0.3),
    ];
  });
  // The pool continues beneath the open arches behind its northern edge.
  grid(64, 3, (u, t) => {
    const [x, z] = oval(lerp(0.1, PI - 0.1, u), lerp(0.985, 1.13, t));
    return [x, wet - 0.012, z, mix(lagoon, teal, t)];
  });
  for (let i = 0; i < 95; i++) {
    const a = rand(0, tau),
      [x, z] = oval(a, rand(0.68, 0.95)),
      l = rand(0.12, 0.4);
    if (abs(x - 6) < 1.9) continue;
    flat(x, wet + 0.042, z, () =>
      ribbon(
        pick([mint, foam, aqua]),
        range(6, (j) => [(j / 5 - 0.5) * l, 0.02 * sin(j * 1.6 + i)]),
        (t) => 0.026 * sin(PI * t) + 0.003,
      ),
    );
  }
  // Carved lip around the stage and bridge, outside the walkable edge.
  const lip = [
    [-0.34, wet - 0.1, navy],
    [-0.33, -0.1, teal],
    [-0.3, 0.02, gold],
    [-0.27, 0.05, gilt],
    [-0.24, 0.04, umber],
    [-0.21, 0.085, pearl],
    [-0.05, 0.085, shell],
    [-0.01, 0.04, pearl],
    [0, -0.02, ink],
  ];
  flat(0, 0, 0, () => {
    mould(
      [
        [4.5, -12.5],
        [4.5, -10.5],
        [1.5, -7.5],
        [1.5, -5.5],
        [4.5, -2.5],
      ],
      lip,
    );
    mould(
      [
        [7.5, -2.5],
        [10.5, -5.5],
        [10.5, -7.5],
        [7.5, -10.5],
        [7.5, -12.5],
      ],
      lip,
    );
  });
  mirror(6, (s) => {
    for (const [x, z, a] of [
      [4.5, 5.5, 0],
      [4.5, 7.5, 0],
      [1.5, 10.5, 0],
    ]) {
      lathe(
        x + 0.16,
        wet,
        z + (z > 9 ? 0.1 : 0),
        [
          [0.27, 0, navy],
          [0.27, 0.3, teal],
          [0.23, 0.35, gold],
          [0.23, 0.4, gilt],
          [0.17, 0.43, pearl],
          [0.2, 0.5, shell],
          [0, 0.52, shell],
        ],
        16,
      );
      orb(shell, x + 0.16, wet + 0.62, z + (z > 9 ? 0.1 : 0), 0.13, 14);
      lathe(
        x + 0.16,
        wet + 0.53,
        z + (z > 9 ? 0.1 : 0),
        [
          [0.15, 0, gold],
          [0.14, 0.05, gilt],
        ],
        14,
      );
    }
    for (let i = 0; i < 9; i++) {
      const t = (i + 0.5) / 9,
        x = lerp(1.62, 4.62, t),
        z = lerp(10.62, 7.62, t);
      local(
        x + 0.11,
        -0.02,
        z + 0.11,
        () => {
          disc(i % 2 ? gilt : mint, 0.062, 0.02, 0, 0, 10);
        },
        { yaw: PI / 4 },
      );
    }
  });
  // Basin rim, mosaic skirt and the infinity-edge falls below it.
  flat(0, 0, 0, () => {
    for (const s of sides) {
      const n = 34,
        path = range(n + 1, (i) => {
          const a =
              s > 0 ? lerp(PI + 0.02, 1.5 * PI - 0.235, i / n) : lerp(1.5 * PI + 0.235, tau - 0.02, i / n),
            [x, z] = oval(a);
          return [x, -z];
        });
      mould(path, [
        [-0.2, wet - 0.1, navy],
        [-0.2, -0.12, teal],
        [-0.17, -0.06, gold],
        [-0.12, -0.05, gilt],
        [-0.09, -0.09, umber],
        [-0.05, -0.03, pearl],
        [0.14, -0.03, shell],
        [0.2, -0.09, pearl],
        [0.2, -0.2, lilac],
        [0.15, -0.24, gold],
        [0.16, -0.31, gilt],
        [0.1, -0.33, ink],
        [0.1, -0.95, navy],
        [0.2, -1.0, gold],
        [0.24, -1.06, gilt],
        [0.24, -1.16, teal],
        [0.12, -1.4, ink],
      ]);
    }
  });
  for (const s of sides)
    for (let i = 0; i < 15; i++) {
      const a = 1.5 * PI + s * (0.3 + i * 0.087),
        [x, z] = oval(a),
        dx = cos(a) * RZ,
        dz = -sin(a) * RX,
        l = hypot(dx, dz),
        fall = i % 5 === 2 || i % 5 === 3;
      local(
        x + (dx / l) * 0.1,
        0,
        z + (dz / l) * 0.1,
        () => {
          if (fall) {
            grid(
              8,
              10,
              (u, t) => [
                lerp(-0.3, 0.3, u),
                -0.03 - 1.45 * t,
                0.13 + 0.1 * sin(PI * t * 0.5) + 0.02 * sin(u * 17),
                mix(
                  sin(u * 23 + i) > 0.1 ? aqua : lagoon,
                  foam,
                  0.25 + 0.55 * (t > 0.88 ? 1 : 0) + 0.3 * max(0, sin(u * 31)),
                ),
              ],
              { flip: true },
            );
            for (let j = 0; j < 5; j++) orb(foam, -0.24 + j * 0.12, -1.44, 0.27, rand(0.07, 0.12), 7);
          } else {
            cut(teal, rect(0, -0.64, 0.5, 0.46, 0.07), 0.06, 0.05, 0.025);
            for (let j = 0; j < 3; j++)
              ribbon(
                [gilt, shell, aqua][j],
                range(9, (q) => {
                  const t = (q * PI) / 8;
                  return [(0.19 - 0.055 * j) * cos(t), -0.8 + (0.3 - 0.09 * j) * sin(t)];
                }),
                0.03,
                0.07,
              );
          }
        },
        { yaw: atan2(dx, dz) },
      );
    }
  k.finish("Oval basin • carved lip and infinity falls");

  // Fluted archways alternate between open sea and full sheets of water. Their
  // roofline falls towards both sides, so the low eastern light still enters.
  const stops = [75.96, 55, 36, 18, 1].map((d) => (d * PI) / 180),
    top = (a) => lerp(1.25, 4.05, smooth(-0.15, 1.32, a));
  const arcade = (s) => {
    for (let i = 0; i < 4; i++) {
      const A = oval(stops[i]),
        B = oval(stops[i + 1]),
        dx = B[0] - A[0],
        dz = B[1] - A[1],
        L = hypot(dx, dz) / 2,
        h = min(top(stops[i]), top(stops[i + 1]) + (i < 2 ? 0.34 : 0.14)),
        w = L - 0.3,
        spring = h - w - 0.42,
        pour = i % 2 === 0;
      local(
        (A[0] + B[0]) / 2 - 6,
        wet,
        (A[1] + B[1]) / 2,
        () => {
          const H = h - wet,
            S = spring - wet;
          cut(pearl, k.archOutline(L + 0.06, H, w, S, { foot: 0.02 }), 0.02, 0.42, 0, { side: lilac });
          for (let j = 0; j < 8; j++)
            for (const q of sides) {
              const y = 0.28 + j * 0.44;
              if (y < H - w * 0.4)
                panel(vary(j % 2 ? shell : blush, 0.04), q * (L - 0.14), y, 0.05, 0.24, 0.4, 0.05, 0.02);
            }
          if (pour) {
            const n = 26;
            grid(
              n,
              16,
              (u, t) => {
                const x = lerp(-w, w, u),
                  y = lerp(S + w * 0.93, 0.02, t),
                  st =
                    0.5 +
                    0.27 * sin(u * 37 + 2.4 * sin(t * 4 + u * 9)) +
                    0.23 * sin(u * 71 - 3 * t + 2 * sin(t * 7 + u * 5)),
                  e = sin(PI * u);
                return [
                  x,
                  y,
                  -0.22 + 0.24 * t * t + 0.05 * sin(u * 29 + t),
                  mix(
                    mix(blue, aqua, st),
                    foam,
                    smooth(0.62, 1, st) * 0.75 + 0.4 * smooth(0.85, 1, t) + 0.12 * (1 - e),
                  ),
                ];
              },
              { flip: true },
            );
            for (let j = 0; j < 34; j++) {
              const x = rand(-w * 0.94, w * 0.94),
                t = rand(0.03, 0.8),
                l = rand(0.12, 0.5),
                y = (q) => lerp(S + w * 0.93, 0.02, q),
                z = (q) => -0.12 + 0.24 * q * q;
              if (y(t) > S + Math.sqrt(max(0, w * w - x * x)) - 0.04) continue;
              tube(
                j % 4 ? foam : spray,
                [
                  [x, y(t), z(t)],
                  [x + 0.02 * sin(j), y(min(0.98, t + l * 0.5)), z(min(0.98, t + l * 0.5))],
                  [x + 0.035 * sin(j), y(min(0.99, t + l)), z(min(0.99, t + l))],
                ],
                (q) => 0.004 + 0.02 * sin(PI * q),
                { n: 6, m: 4 },
              );
            }
            for (let j = 0; j < 15; j++)
              orb(j % 3 ? foam : mint, rand(-w, w), 0.06, rand(0.04, 0.34), rand(0.06, 0.14), 8, 0.75);
          } else {
            const sea = S * 0.52;
            shape(
              (x, y) => mix(tint(0xb6f1ff, 1.35), 0x1777d6, smooth(sea, S + w, y)),
              rect(0, (S + w) / 2, 2 * w, S + w),
              -0.3,
            );
            for (let c = 0; c < 3; c++) {
              const u = rand(-w * 0.6, w * 0.6),
                y = sea + rand(0.35, 0.8);
              for (let j = 0; j < 4; j++)
                disc(
                  foam,
                  0.1 + 0.06 * ((j % 2) + 1),
                  -0.285 + 0.002 * j,
                  max(-w + 0.17, min(w - 0.17, u + (j - 1.5) * 0.14)),
                  y + ((0.03 * j) % 0.07),
                  12,
                  0xcdeffc,
                );
            }
            shape((x, y) => mix(teal, 0x44c9e0, y / sea), rect(0, sea / 2, 2 * w, sea), -0.27);
            shape(
              0x4d92bd,
              [
                [-w, sea],
                [w, sea],
                [w * 0.7, sea + 0.12],
                [w * 0.35, sea + 0.3],
                [w * 0.1, sea + 0.16],
                [-w * 0.3, sea + 0.22],
                [-w * 0.7, sea + 0.06],
              ],
              -0.275,
            );
            for (let j = 0; j < 12; j++) {
              const x = rand(-w * 0.8, w * 0.8),
                y = rand(0.1, sea - 0.05),
                l = rand(0.08, 0.3);
              ribbon(
                j % 3 ? mint : sunlit,
                [
                  [max(-w, x - l), y],
                  [min(w, x + l), y],
                ],
                (t) => 0.028 * sin(PI * t) + 0.002,
                -0.265,
              );
            }
          }
          mould(k.archPath(w, S, { foot: 0.02, n: 20 }), [
            [-0.05, -0.24, blue],
            [-0.02, -0.02, aqua],
            [0.0, 0.07, gilt],
            [0.05, 0.09, gold],
            [0.08, 0.04, umber],
            [0.1, 0.09, shell],
            [0.2, 0.1, pearl],
            [0.24, 0.03, lilac],
          ]);
          local(0, S + w + 0.06, 0.1, () => {
            for (let j = -2; j <= 2; j++)
              shape(
                j % 2 ? pearl : shell,
                [
                  [0, -0.13],
                  polar(half + j * 0.34 - 0.17, 0.24),
                  polar(half + j * 0.34, 0.27),
                  polar(half + j * 0.34 + 0.17, 0.24),
                ],
                0.02 + 0.004 * j,
              );
            orb(gilt, 0, -0.1, 0.04, 0.055, 8);
          });
          // Trailing garden gathered from the shoulder of each arch.
          for (let j = 0; j < 26; j++) {
            const q = j % 2 ? 1 : -1,
              y = H - 0.3 - rand(0, 0.95),
              x = q * (L - 0.06 - rand(0, 0.3));
            petal(
              x,
              y,
              0.12,
              half + rand(-1.3, 1.3),
              rand(0.13, 0.23),
              0.06,
              -rand(0.03, 0.13),
              pick([fern, leaf, leaf]),
              pick([sprout, leaf]),
            );
            if (j % 5 === 0) k.flower(x, y + 0.02, 0.2, 0.085, pick([rose, blush, shell]), gilt, 6, 2);
          }
        },
        { yaw: atan2(-dz, dx) },
      );
      const x = A[0] - 6,
        z = A[1],
        hh = top(stops[i]) + 0.1;
      if (i) k.column(x, wet, z + 0.12, 0.2, hh - wet, shell, { dark: lilac, cap: pearl, flutes: 10 });
    }
  };
  mirror(6, (s) => {
    arcade(s);
    block(pearl, 1.84, wet, 1.3, 0.5, 3.6, 0.5, { bevel: 0.04 });
    const [x, z] = oval(stops[4]);
    k.column(x - 6, wet, z + 0.1, 0.24, 1.3 - wet, shell, { dark: lilac, cap: pearl });
  });
  k.finish("Fluted sea arcade • horizon and waterfalls");

  // A long glass breaker crowns the walls. The gold thread is its turning edge.
  mirror(6, (s) => {
    const section = [
      [-0.42, -0.1, navy],
      [-0.44, 0.22, blue],
      [-0.3, 0.52, teal],
      [-0.05, 0.7, lagoon],
      [0.22, 0.7, aqua],
      [0.44, 0.54, mint],
      [0.54, 0.32, foam],
      [0.45, 0.2, foam],
      [0.36, 0.34, aqua],
      [0.2, 0.42, teal],
      [0.08, 0.26, blue],
      [0.1, -0.1, navy],
    ];
    const at = (u, j) => {
      const a = lerp(1.5, -0.06, u),
        [x, z] = oval(a),
        dx = -cos(a) * RZ,
        dz = sin(a) * RX,
        l = hypot(dx, dz),
        g = (0.72 + 0.34 * sin(PI * min(1, u * 1.15)) + 0.1 * sin(u * 24)) * (1 - 0.45 * smooth(0.82, 1, u)),
        [d, y, c] = section[j];
      return [x - 6 + (dx / l) * d * g, top(a) + 0.06 + y * g, z + (dz / l) * d * g, c];
    };
    // Carry the breaker through the ridge behind the crown.
    const glass = (u, j) => {
      const p = at(u, j),
        light = 0.5 + 0.5 * cos(u * 18 - j * 0.65 + s * 0.45);
      p[3] = mix(tint(p[3], 0.62 + 0.38 * light), sunlit, 0.32 * smooth(0.32, 0, u) * smooth(1, 5, j));
      return p;
    };
    grid(70, section.length - 1, (u, t, i, j) => glass(u, j), { flip: true });
    grid(
      5,
      section.length - 1,
      (u, t, i, j) => {
        const [x, y, z, c] = glass(0, j);
        return [x * u, y + 0.085 * (1 - u * u), z, c];
      },
      { flip: true },
    );
    tube(
      gilt,
      range(36, (i) => {
        const p = at(i / 35, 1);
        return [p[0], p[1] - 0.14, p[2]];
      }),
      0.045,
      { n: 60, m: 6 },
    );
    tube(
      gold,
      range(36, (i) => {
        const p = at(i / 35, 11);
        return [p[0], p[1], p[2] + 0.02];
      }),
      0.055,
      { n: 60, m: 6 },
    );
    for (let i = 0; i < 64; i++) {
      const p = at(rand(0.02, 0.97), 6);
      orb(
        i % 4 ? foam : mint,
        p[0] + rand(-0.05, 0.05),
        p[1] + rand(-0.05, 0.06),
        p[2] + rand(-0.05, 0.05),
        rand(0.03, 0.085),
        7,
      );
    }
    // Its two ends relax into gilded nautilus scrolls.
    const [x, z] = oval(-0.06);
    local(x - 6, 1.26, z + 0.16, () => {
      tube(
        (t) => mix(aqua, shell, t),
        range(24, (i) => {
          const t = i / 23,
            a = half + t * 9.4,
            r = 0.36 * (1 - 0.84 * t);
          return [r * cos(a), 0.34 + r * sin(a), 0.02 + 0.12 * t];
        }),
        (t) => 0.115 * (1 - 0.75 * t),
        { n: 44, m: 8 },
      );
      orb(gilt, 0.0, 0.34, 0.16, 0.06, 10);
    });
  });
  k.finish("Cresting roof • glass breaker and sea scrolls");

  k.portal({
    stone: 0x27486b,
    dark: 0x50355c,
    runner: ruby,
    glow: tint(0xffda88, 2.35),
    treads: tint(0xffdfa2, 1.45),
    H: 3.1,
    W: 1.66,
    w: 0.76,
    spring: 1.62,
    rows: [
      [0, -0.12, ink],
      [0, 0.02, umber],
      [0.04, 0.08, gilt],
      [0.09, 0.08, gold],
      [0.12, 0.02, copper],
      [0.21, 0.03, sunlit],
      [0.25, 0.09, shell],
      [0.35, 0.11, shell],
      [0.4, 0.02, lilac],
    ],
  });
  mirror(6, (s) => {
    k.column(1.52, 0, 2.3, 0.21, 3.16, shell, { dark: lilac, cap: pearl });
    for (let i = 0; i < 4; i++)
      k.flower(1.2 + rand(-0.1, 0.1), 0.72 + i * 0.56, 2.48, 0.1, i % 2 ? rose : blush, gilt, 6, 2);
    tube(
      leaf,
      [
        [1.24, 0.05, 2.46],
        [1.14, 0.9, 2.48],
        [1.27, 1.7, 2.48],
        [1.18, 2.5, 2.48],
      ],
      0.026,
      { m: 5 },
    );
    for (let i = 0; i < 20; i++)
      petal(
        1.2 + 0.05 * sin(i),
        0.15 + i * 0.125,
        2.49,
        i % 2 ? 0.1 : PI - 0.1,
        0.17,
        0.055,
        0.06,
        leaf,
        sprout,
      );
  });
  block(pearl, 6, 3.08, 1.86, 3.8, 0.2, 1.22, { bevel: 0.06 });
  block(gilt, 6, 3.04, 2.45, 3.82, 0.07, 0.08, { bevel: 0.02 });
  block(0x125a77, 6, 3.28, 1.86, 3.5, 0.08, 1.02, { bevel: 0.03 });
  // Repeat the floor seal's fins in mother-of-pearl on the blue sill.
  flat(cx, 3.36, 2.31, () => {
    for (const s of sides)
      for (let i = 0; i < 3; i++) {
        const plume = range(14, (j) => {
          const t = j / 13;
          return [s * lerp(0.36, 1.61 - 0.12 * i, t), 0.17 + 0.15 * i + 0.07 * sin(t * PI * 1.5) - 0.06 * t];
        });
        ribbon(
          (t) => mix(i === 1 ? gold : aqua, shell, t),
          plume,
          (t) => 0.009 + 0.075 * sin(PI * t),
          0.005,
        );
      }
  });
  // The final turn of the mosaic climbs the enamel spandrels.
  mirror(cx, () => {
    const volute = range(28, (i) => {
      const t = i / 27,
        a = 2.76 + 8 * t,
        r = 0.29 * (1 - 0.94 * t);
      return [0.92 + r * cos(a), 2.79 + r * sin(a)];
    });
    ribbon(
      (t) => mix(gilt, shell, t),
      [[0.08, 2.87], [0.35, 2.85], [0.53, 2.86], ...volute],
      (t) => 0.012 + 0.048 * (1 - t),
      2.432,
    );
    kite(gilt, 0.41, 2.97, 2.426, 0.15, 0.04, 0.024);
  });
  kite(gold, cx, 2.89, 2.42, 0.17, 0.24, 0.18);
  kite(mint, cx, 2.89, 2.49, 0.085, 0.14, 0.17);

  // A vaulted backplate joins the two breakers behind the shell.
  local(cx, 3.24, 1.61, () => {
    const vault = range(33, (i) => [2.04 * cos((PI * i) / 32), 2.32 * sin((PI * i) / 32)]);
    shape((x, y) => mix(ink, teal, y / 2.32), vault);
    mould(vault, [
      [-0.13, 0, navy],
      [-0.08, 0.06, gold],
      [-0.04, 0.07, gilt],
      [0, 0, bronze],
    ]);
  });

  // Pitch the scallop back so the sill clears the drop from above.
  local(
    cx,
    3.94,
    2.08,
    () => {
      const fold = (u, t) => {
        const a = lerp(-0.22, PI + 0.22, u),
          rib = abs(sin(u * PI * 11));
        const r = lerp(0.42, 1.83 + 0.16 * rib - 0.22 * abs(cos(a)) ** 2, t);
        const nacre = mix(0xa5688e, 0xffb076, smooth(0.22, 0.74, t));
        const sheen = mix(tint(0xffdf9a, 1.6), foam, t);
        return [
          1.13 * r * cos(a),
          0.83 * r * sin(a),
          0.17 * rib * t + 0.24 * t * t - 0.1,
          mix(nacre, sheen, rib * (0.72 + 0.28 * cos(8 * t + 2 * a))),
        ];
      };
      grid(66, 8, fold, { flip: true });
      // Rolled gold follows the actual scalloped edge, including the valleys.
      const rim = range(67, (i) => fold(i / 66, 1).slice(0, 3));
      tube(gold, rim, 0.031, { n: 99, m: 5 });
      for (let i = 0; i <= 11; i++) {
        const seam = range(9, (j) => fold(i / 11, j / 8).slice(0, 3));
        tube(gilt, seam, (t) => 0.024 + 0.018 * t, { n: 8, m: 6 });
        orb(i % 2 ? shell : gilt, ...rim[i * 6], 0.066, 8);
      }
      mould(
        range(44, (i) => polar((i * tau) / 44, 0.44)),
        [
          [-0.03, 0.02, ink],
          [0, 0.2, gilt],
          [0.05, 0.22, gold],
          [0.08, 0.1, umber],
          [0.1, 0.14, wine],
          [0.17, 0.14, ruby],
          [0.2, 0.18, gilt],
          [0.25, -0.09, gold],
        ],
        true,
      );
      disc(ink, 0.45, 0.04, 0, 0, 44, blue);
      // Cut turquoise, with a pale table and deeper pavilion.
      const stone = [
        [0, 0.41],
        [-0.24, 0.1],
        [-0.29, -0.09],
        [-0.2, -0.26],
        [0, -0.34],
        [0.2, -0.26],
        [0.29, -0.09],
        [0.24, 0.1],
      ];
      const table = stone.map(([x, y]) => [x * 0.52, y * 0.56, 0.36]);
      const facets = [foam, mint, lagoon, blue, navy, teal, aqua, spray];
      stone.forEach(([x, y], i) => {
        const j = (i + 1) % stone.length;
        face([facets[i], facets[i], mint, aqua], [[x, y, 0.04], [...stone[j], 0.04], table[j], table[i]]);
        face([aqua, mint, foam], [table[i], table[j], [-0.04, 0.03, 0.4]]);
      });
    },
    { pitch: -0.34 },
  );
  k.finish("Scallop crown • ruby stair and ocean drop");

  // Glazed bowls and floating beds make the edge a garden, not a backdrop.
  const bowl = (x, z, r, lush) => {
    lathe(
      x,
      wet,
      z,
      [
        [r * 0.6, 0, ink],
        [r * 0.5, 0.14, teal],
        [r * 0.62, 0.18, gilt],
        [r * 0.62, 0.23, gold],
        [r * 0.95, 0.4, blue],
        [r * 1.12, 0.56, lagoon],
        [r * 1.2, 0.59, gilt],
        [r * 1.18, 0.66, gold],
        [r * 1.02, 0.66, umber],
        [r, 0.6, fern],
        [0, 0.64, fern],
      ],
      20,
    );
    for (let i = 0; i < 12; i++)
      local(
        x,
        wet,
        z,
        () =>
          ribbon(
            i % 2 ? aqua : gilt,
            [
              [-0.045, 0.3],
              [0, 0.48],
              [0.045, 0.3],
            ],
            0.02,
            r * 0.93,
          ),
        { yaw: (i * tau) / 12 },
      );
    for (let i = 0; i < 46 * lush; i++) {
      const a = i * 2.4,
        q = r * 0.98 * (i / 46 / lush) ** 0.5,
        l = rand(0.18, 0.34);
      petal(
        x + q * cos(a),
        wet + 0.63,
        z + q * sin(a),
        a,
        l,
        l * 0.3,
        rand(0.12, 0.42) * lush,
        pick([fern, leaf, leaf, 0x4caa55]),
        pick([sprout, leaf]),
        rand(0.2, 0.7),
      );
    }
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + 1,
        q = r * 0.72 * (i / 6) ** 0.5,
        h = wet + 0.86 + 0.13 * lush * (1 - i / 8);
      tube(
        leaf,
        [
          [x + q * cos(a), wet + 0.6, z + q * sin(a)],
          [x + q * cos(a) * 1.1, h, z + q * sin(a) * 1.1],
        ],
        0.018,
        { m: 4 },
      );
      k.lotus(x + q * cos(a) * 1.1, h, z + q * sin(a) * 1.1, 0.19, pick([rose, 0xf59ab4]), 0xfff0ee, gilt);
    }
  };
  mirror(6, (s) => {
    for (const [x, z, r, l] of [
      [2.62, 2.16, 0.34, 0.8],
      [4.3, 3.35, 0.33, 0.8],
      [5.75, 6.55, 0.34, 0.8],
      [2.72, 11.5, 0.4, 0.85],
      [4.15, 10.45, 0.42, 0.95],
      [5.4, 9.05, 0.38, 0.9],
    ])
      bowl(x, z, r, l);
    for (const [x, z, r] of [
      [3.4, 11.45, 0.3],
      [3.42, 9.95, 0.27],
      [4.85, 9.75, 0.28],
      [4.72, 8.4, 0.25],
      [5.9, 7.7, 0.28],
      [5.35, 5.0, 0.27],
      [3.45, 2.62, 0.24],
      [6.3, 5.4, 0.24],
    ]) {
      k.pad(x, wet + 0.04, z, r, rand(0, 6), 0x2e9a72, sprout);
      k.pad(x + r * 1.2, wet + 0.037, z + 0.16, r * 0.66, rand(0, 6), 0x1f8270, 0x74cf8d);
      if (random() < 0.8)
        k.lotus(x, wet + 0.07, z, r * 0.74, pick([rose, 0xd98be0, 0xf59ab4]), 0xffeef4, gilt);
    }
    // Papyrus grows only where its height cannot cover an approach tile.
    for (const [x, z] of [
      [6.1, 8.35],
      [6.55, 7.1],
      [5.2, 4.1],
    ])
      for (let i = 0; i < 9; i++) {
        const a = rand(0, tau),
          q = rand(0, 0.17),
          h = rand(0.55, 1.0),
          u = x + q * cos(a),
          w = z + q * sin(a);
        tube(
          leaf,
          [
            [u, wet, w],
            [u + 0.06 * cos(a), wet + h * 0.6, w],
            [u + 0.16 * cos(a), wet + h, w + 0.08 * sin(a)],
          ],
          (t) => 0.016 * (1 - 0.5 * t),
          { n: 5, m: 4 },
        );
        for (let j = 0; j < 7; j++)
          petal(
            u + 0.16 * cos(a),
            wet + h,
            w + 0.08 * sin(a),
            (j * tau) / 7,
            0.13,
            0.018,
            -0.03,
            sprout,
            gilt,
            0.2,
          );
      }
  });
  k.finish("Lotus bowls and living water garden");

  // Red steps leave the south warp and pass through the basin rim.
  for (let i = 0; i < 4; i++) {
    const y = -0.24 * (i + 1),
      z = 12.62 + 0.36 * i;
    block(shell, 6, y - 0.4, z + 0.1, 3.02, 0.4, 0.5, { bevel: 0.035 });
    block(ruby, 6, y - 0.39, z + 0.11, 1.58, 0.4, 0.5, { bevel: 0.03 });
    for (const s of sides) {
      block(gilt, 6 + s * 0.72, y - 0.388, z + 0.113, 0.06, 0.4, 0.5, { bevel: 0.02 });
      block(aqua, 6 + s * 1.12, y - 0.2, z + 0.36, 0.5, 0.07, 0.015, { bevel: 0.005 });
    }
  }
  panel(pearl, 6, -0.12, 12.5, 3.02, 0.24, 0.1, 0);
  panel(tint(ruby, 0.8), 6, -0.12, 12.52, 1.58, 0.24, 0.1, 0);
  mirror(6, (s) => {
    for (let i = 0; i < 2; i++) {
      const z = 12.72 + i * 0.95,
        y = -0.44 - 0.56 * i;
      block(pearl, 1.74, y - 0.7, z + 0.2, 0.42, 1.0, 0.82, { bevel: 0.06, corner: 0.1 });
      lathe(
        1.74,
        y + 0.3,
        z + 0.2,
        [
          [0.17, 0, gold],
          [0.19, 0.05, gilt],
          [0.13, 0.09, gold],
        ],
        14,
      );
      orb(shell, 1.74, y + 0.5, z + 0.2, 0.15, 14);
    }
  });
  k.finish("South stair • pearl newels");
}
