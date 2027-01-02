// Phoebe's room • a violet lacquer shrine, black water and drifting spirit fire.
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
  gold,
  gilt,
} from "./leagueKit.mjs";

export const name = "Phoebe’s Room";
export const indoor = true;
export const actors = { 1: 7 };

export default function phoebe({ root, map, random }) {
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
    petal,
  } = k;
  const { abs, sin, cos, max, min, PI } = Math;
  const night = 0x150f2b,
    ink = 0x231a42,
    plum = 0x3d2160,
    violet = 0x5d3190,
    iris = 0x7c48b8,
    lilac = 0xa87fdb,
    haze = 0xd3b5f2;
  const bone = 0xf4e4c4,
    bark = 0xc9ab8c,
    marigold = 0xff9a1f,
    saffron = 0xffc531,
    rust = 0xd9581b,
    leaf = 0x3f8a5c,
    moss = 0x74ae52;
  const water = 0x0c1230,
    moon = tint(0xaed0ff, 1.35);
  const white = tint(0xe4fbff, 2.0),
    cyan = tint(0x72d8ff, 1.65),
    azure = tint(0x4a86ff, 1.45),
    veil = tint(0x8d5cff, 1.2);
  const spirits = [white, cyan, azure, veil],
    ghosts = [white, tint(0xc6a4ff, 1.7), tint(0x9358ff, 1.4), tint(0x6a35d8, 1.1)];

  // Long lacquer boards run with the aisle. Their butt joints are gold pins.
  const edgeShade = (x, z) => {
    const d = abs(x - 6),
      bay = z > 3.3 && z < 8.7 ? smooth(4.62, 3.9, d) : 1;
    return (0.66 + 0.34 * bay) * (0.7 + 0.3 * smooth(2.3, 3.5, z)) * (1.02 + 0.08 * sin(1.3 * x + 0.7 * z));
  };
  const pave = k.paving(k.hallFloor, edgeShade);
  pave(
    night,
    [
      [-1, 0],
      [13, 0],
      [13, 14],
      [-1, 14],
    ],
    -8,
  );
  const board = 0.46;
  for (let i = -2; i < 31; i++) {
    const x = -0.62 + i * board;
    for (let z = 0.3 - ((((i * 7) % 5) + 5) % 5) * 0.5; z < 14; z += 2.52) {
      const c = vary([0x4b2977, 0x57308a, 0x462670, 0x613897][(((i * 3 + Math.round(z)) % 4) + 4) % 4], 0.09),
        g = 0.008;
      pave(
        (u, w) => mix(c, lilac, 0.1 + 0.1 * sin(2.2 * w + i)),
        [
          [x + g, z + g],
          [x + board - g, z + g],
          [x + board - g, z + 2.52 - g],
          [x + g, z + 2.52 - g],
        ],
      );
      const u = x + rand(0.09, 0.3),
        l = rand(0.5, 1.5),
        q = z + rand(0.2, 0.8);
      pave(
        mix(c, haze, 0.3),
        [
          [u, q],
          [u + 0.035, q + 0.2],
          [u + 0.03, q + l],
          [u, q + l * 0.8],
        ],
        1,
      );
      for (const o of [0.09, board - 0.09])
        pave(
          gold,
          [
            [x + o - 0.018, z + 0.07],
            [x + o, z + 0.045],
            [x + o + 0.018, z + 0.07],
            [x + o, z + 0.095],
          ],
          1,
        );
    }
  }
  // Two curling incense trails replace the hard rectangle of the court.
  flat(6, 0, 6.5, () => {
    const lobes = range(96, (i) => {
      const a = (i * tau) / 96,
        w = 1 + 0.045 * cos(8 * a);
      const n = 3.2,
        q = (abs(cos(a)) ** n + abs(sin(a)) ** n) ** (-1 / n);
      return [2.34 * q * w * cos(a), 2.8 * q * w * sin(a)];
    });
    shape((x, y) => mix(0x2b1a50, 0x4a2a7c, 0.5 + 0.4 * sin(1.4 * x + y)), lobes, 2 * step);
    ribbon(gold, lobes, 0.05, 3 * step, true);
    ribbon(
      plum,
      lobes.map(([x, y]) => [x * 0.955, y * 0.96]),
      0.07,
      3 * step,
      true,
    );
    ribbon(
      lilac,
      lobes.map(([x, y]) => [x * 0.925, y * 0.935]),
      0.02,
      3 * step,
      true,
    );
    for (const s of sides)
      for (const t of sides) {
        const curl = (ox, oy, r, n, dir) =>
          range(26, (i) => {
            const u = i / 25,
              a = dir * u * n + (s > 0 ? 0 : PI);
            return [s * ox + r * (1 - 0.82 * u) * cos(a), t * (oy + r * (1 - 0.82 * u) * sin(a * s * 1))];
          });
        ribbon(
          lilac,
          curl(1.42, 2.08, 0.42, 5.6, 1),
          (u) => 0.015 + 0.07 * sin(PI * min(1, u * 1.3)) * (1 - 0.4 * u),
          4 * step,
        );
        ribbon(gilt, curl(0.72, 2.32, 0.2, 5.2, -1), (u) => 0.012 + 0.035 * (1 - u), 4 * step);
        for (let i = 0; i < 4; i++)
          disc(
            i % 2 ? gilt : haze,
            0.045 - 0.007 * i,
            4 * step,
            s * (0.32 - 0.1 * i + (i === 3 ? 0.02 : 0)),
            t * (2.42 + 0.02 * i),
            10,
          );
      }
    // Marigold petals surround the watching spirit.
    for (let i = 0; i < 28; i++)
      local(
        0,
        0,
        0,
        () => {
          shape(
            i % 2 ? rust : marigold,
            [
              [-0.13, 1.62],
              [-0.1, 1.86],
              [0, 1.98],
              [0.1, 1.86],
              [0.13, 1.62],
            ],
            (i % 2 ? 3 : 4) * step,
          );
          shape(
            i % 2 ? marigold : saffron,
            [
              [-0.05, 1.66],
              [0, 1.9],
              [0.05, 1.66],
            ],
            (i % 2 ? 4 : 5) * step,
          );
        },
        { roll: (i * tau) / 28 },
      );
    k.seal(1, 1.66, 5 * step, {
      field: 0x3c2468,
      inner: 0x7148ab,
      lacquer: 0x6a2fae,
      mark: 0xe9ddff,
      dark: night,
      tick: gilt,
    });
  });
  k.carpet(6, 9.62, 13.5, 1.6, 0x2c2f86, 2);
  k.carpet(6, 1.4, 3.42, 1.36, 0x2c2f86, 2);
  flat(6, 0, 0, () => {
    for (const y of [-10.25, -11.4, -12.55]) {
      for (let i = 0; i < 8; i++)
        local(
          0,
          y,
          0,
          () =>
            shape(
              i % 2 ? marigold : saffron,
              [
                [-0.07, 0.12],
                [-0.05, 0.27],
                [0, 0.34],
                [0.05, 0.27],
                [0.07, 0.12],
              ],
              5 * step,
            ),
          { roll: (i * tau) / 8 },
        );
      disc(gilt, 0.11, 5 * step, 0, y, 16);
      disc(rust, 0.07, 6 * step, 0, y, 16);
      for (const s of sides) kite(gilt, s * 0.44, y + 0.42 - 0.99 * (y < -12), 5 * step, 0.05, 0.16);
    }
  });
  k.finish("Violet lacquer • incense court and spirit seal");

  // A string of blossom hung between two pins. Bells mark the lowest point.
  function garland(a, b, sag, r = 0.085, gap = 0.125) {
    const at = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)];
    const n = Math.ceil((Math.hypot(...a.map((x, i) => b[i] - x)) + sag) / gap);
    tube(
      leaf,
      range(9, (i) => at(i / 8)),
      r * 0.3,
      { n: 10, m: 4 },
    );
    for (let i = 0; i <= n; i++) {
      const [x, y, z] = at(i / n),
        c = [marigold, saffron, rust, marigold][i % 4];
      lathe(
        x,
        y,
        z,
        [
          [r * 0.3, -r * 0.8, tint(c, 0.55)],
          [r * 1.02, -r * 0.3, tint(c, 0.85)],
          [r * 1.05, r * 0.15, c],
          [r * 0.72, r * 0.5, tint(c, 1.15)],
          [r * 0.3, r * 0.72, tint(saffron, 1.2)],
          [0, r * 0.6, rust],
        ],
        9,
        { phase: i },
      );
    }
  }
  const lantern = (x, y, z, r, glow = cyan, string = 0.5) => {
    tube(
      umber,
      [
        [x, y + r, z],
        [x, y + r + string, z],
      ],
      0.014,
      { m: 4 },
    );
    lathe(
      x,
      y,
      z,
      [
        [r * 0.5, -r * 1.05, gold],
        [r * 0.55, -r * 0.95, gilt],
        [r * 0.56, -r * 0.88, tint(glow, 0.8)],
        [r * 0.92, -r * 0.42, glow],
        [r, 0, tint(glow, 1.12)],
        [r * 0.92, r * 0.42, glow],
        [r * 0.56, r * 0.88, tint(glow, 0.75)],
        [r * 0.55, r * 0.95, gilt],
        [r * 0.4, r * 1.08, umber],
        [0, r * 1.1, umber],
      ],
      12,
    );
    for (let i = 0; i < 6; i++)
      local(
        x,
        y,
        z,
        () =>
          tube(
            plum,
            range(5, (j) => {
              const a = lerp(-1.1, 1.1, j / 4);
              return [0, r * sin(a), r * 1.01 * cos(a)];
            }),
            0.013,
            { n: 5, m: 4 },
          ),
        { yaw: (i * tau) / 6 },
      );
    tube(
      rust,
      [
        [x, y - r, z],
        [x, y - r * 2, z],
      ],
      0.022,
      { m: 5 },
    );
  };

  // North wall. Moon paper behind lacquer lattice, under a swept shrine eave.
  mirror(6, (s) => {
    block(plum, 3.8, -0.3, 1.72, 5.7, 0.42, 1.5, { bevel: 0.03 });
    block(gold, 3.8, 0.03, 2.455, 5.7, 0.05, 0.06, { bevel: 0.015 });
    for (let i = 0; i < 6; i++)
      block(vary(violet, 0.1), 1.42 + i * 0.95, 0.1, 1.72, 0.9, 0.035, 1.42, { bevel: 0.02 });
    block(ink, 3.95, 0, 0.72, 5.6, 3.9, 0.7);
    for (const [x0, w] of [
      [1.95, 1.94],
      [4.34, 1.9],
    ]) {
      const x = x0 + w / 2;
      // Sample the paper inside the frame too, so the lantern has a cool
      // pool of moonlight behind it and the reeds read against pale silk.
      grid(8, 10, (u, t) => {
        const y = 0.4 + 3.1 * t,
          dx = (u - 0.5) * w;
        const d = Math.hypot(dx + (x0 < 3 ? -0.18 : 0.23), (y - 1.94) * 0.78);
        return [x + dx, y, 1.1, mix(moon, 0x453981, smooth(0.08, 1.28, d))];
      });
      // Reeds and a crescent are painted on the back of the paper.
      for (let i = 0; i < 11; i++) {
        const u = x0 + rand(0.1, w - 0.1),
          h = rand(0.5, 1.35),
          d = rand(-0.25, 0.25);
        ribbon(
          tint(0x4e4aa0, rand(0.7, 1.1)),
          range(6, (j) => [u + d * (j / 5) ** 2, 0.42 + (h * j) / 5]),
          (t) => 0.05 * (1 - t) + 0.004,
          1.105,
        );
      }
      for (let i = 0; i <= 4; i++)
        panel(i % 4 ? violet : plum, x0 + (w * i) / 4, 1.95, 1.2, i % 4 ? 0.05 : 0.15, 3.2, 0.1, 0.02);
      for (const y of [0.42, 1.32, 2.42, 3.02, 3.5])
        panel(y === 0.42 ? plum : violet, x, y, 1.19, w, y === 0.42 ? 0.3 : 0.055, 0.1, 0.02);
      for (let i = 0; i < 4; i++) {
        ribbon(
          iris,
          [
            [x0 + (w * (i + 0.1)) / 4, 2.45],
            [x0 + (w * (i + 0.5)) / 4, 2.99],
            [x0 + (w * (i + 0.9)) / 4, 2.45],
          ],
          0.035,
          1.185,
        );
        kite(gold, x0 + (w * (i + 0.5)) / 4, 0.43, 1.205, 0.13, 0.07, 0.03);
      }
    }
    // Turned lacquer posts with carved bone collars.
    for (const x of [1.92, 4.14, 6.38]) {
      lathe(
        x,
        0.1,
        1.4,
        [
          [0.36, 0, ink],
          [0.36, 0.12, plum],
          [0.3, 0.16, gold],
          [0.3, 0.22, gilt],
          [0.22, 0.28, plum],
          [0.2, 0.9, violet],
          [0.19, 2.7, iris],
          [0.24, 2.74, gold],
          [0.24, 2.82, gilt],
          [0.19, 2.86, bark],
          [0.27, 3.02, bone],
          [0.2, 3.18, bark],
          [0.3, 3.34, bone],
          [0.33, 3.42, bone],
        ],
        16,
      );
      for (let i = 0; i < 7; i++)
        local(x, 0, 1.4, () => petal(0, 0.5, 0.19, -half, 0.2, 0.07, 0.32, bone, bone, 0), {
          yaw: (i - 3) * 0.42,
        });
      for (const y of [1.25, 2.1]) {
        lathe(
          x,
          y,
          1.4,
          [
            [0.21, 0, gold],
            [0.24, 0.04, gilt],
            [0.21, 0.08, gold],
          ],
          16,
        );
        kite(gilt, x, y + 0.04, 1.63, 0.07, 0.12, 0.03);
      }
    }
    // Curved roof tiles, high at the outer tip. The camera reads every rib.
    const roof = (u, t) => {
      const x = lerp(0, 7.25, u),
        sag = 0.62 * u ** 3;
      return [x, 3.62 + sag + 0.82 * t - 0.12 * sin(PI * t), 2.12 - 1.35 * t];
    };
    grid(36, 6, (u, t) => [...roof(u, t), mix(plum, violet, t * 0.8 + 0.15)]);
    for (let i = 0; i <= 24; i++)
      tube(
        (t) => mix(violet, iris, 0.3 + 0.6 * t),
        range(5, (j) => {
          const a = roof(i / 24, j / 4);
          return [a[0], a[1] + 0.035, a[2]];
        }),
        0.06,
        { n: 6, m: 6 },
      );
    for (let i = 0; i <= 24; i++) {
      const [x, y, z] = roof(i / 24, 0);
      lathe(
        x,
        y + 0.03,
        z + 0.03,
        [
          [0.085, -0.03, gold],
          [0.085, 0.03, gilt],
          [0, 0.035, gilt],
        ],
        10,
      );
      local(x, y + 0.035, z + 0.05, () => {
        disc(gold, 0.088, 0, 0, 0, 12);
        disc(plum, 0.058, 0.006, 0, 0, 12);
        disc(gilt, 0.026, 0.01, 0, 0, 8);
      });
    }
    tube(
      gold,
      range(14, (i) => {
        const a = roof(i / 13, 0);
        return [a[0], a[1] - 0.1, a[2] - 0.02];
      }),
      0.055,
      { n: 26 },
    );
    tube(
      plum,
      range(14, (i) => {
        const a = roof(i / 13, 1);
        return [a[0], a[1] + 0.1, a[2]];
      }),
      0.15,
      { n: 26, m: 9 },
    );
    tube(
      gilt,
      range(14, (i) => {
        const a = roof(i / 13, 1);
        return [a[0], a[1] + 0.27, a[2]];
      }),
      0.045,
      { n: 26, m: 6 },
    );
    {
      const [x, y, z] = roof(1, 1);
      tube(
        (t) => mix(gold, gilt, t),
        [
          [x - 0.2, y + 0.15, z],
          [x + 0.15, y + 0.4, z],
          [x + 0.22, y + 0.8, z],
          [x - 0.08, y + 1, z],
          [x - 0.16, y + 0.78, z],
        ],
        (t) => 0.12 * (1 - t) + 0.02,
        { n: 14 },
      );
    }
    for (let i = 0; i < 9; i++) {
      const [x, y] = roof(0.23 + i * 0.083, 0);
      block(i % 2 ? bark : bone, x, y - 0.42, 1.66, 0.13, 0.16, 0.62, { bevel: 0.03 });
      block(plum, x, y - 0.26, 1.6, 0.5, 0.1, 0.5, { bevel: 0.03 });
    }
    garland([1.98, 3.2, 1.72], [4.14, 3.2, 1.72], 0.5);
    garland([4.14, 3.2, 1.72], [6.36, 3.3, 1.72], 0.55);
    lantern(3.04, 2.18, 1.86, 0.23, tint(0xffc25a, 1.7), 0.5);
    lantern(5.27, 2.2, 1.86, 0.23, tint(0xffc25a, 1.7), 0.5);
  });
  k.finish("North wall • moon paper and swept lacquer eaves");

  k.portal({
    stone: violet,
    dark: night,
    runner: 0x2c2f86,
    glow: tint(0x5a7ff0, 1.35),
    treads: plum,
    H: 2.96,
    W: 1.5,
    w: 0.74,
    point: 0.32,
    spring: 1.55,
    rows: [
      [0, -0.12, night],
      [0, 0.02, umber],
      [0.04, 0.08, gilt],
      [0.09, 0.08, gold],
      [0.12, 0.02, night],
      [0.2, 0.02, iris],
      [0.25, 0.09, bone],
      [0.36, 0.11, bone],
      [0.41, 0.02, bark],
    ],
  });
  // The long silk and the shorter plum mantle share a rail and gather
  // into the flower clasp. The woven borders follow the folds themselves.
  tube(
    gold,
    [
      [4.35, 2.98, 2.59],
      [7.65, 2.98, 2.59],
    ],
    0.047,
    { m: 8 },
  );
  mirror(6, (s) => {
    block(bronze, 1.68, 2.91, 2.51, 0.13, 0.14, 0.32, { bevel: 0.02 });
    const rows = [
      0, 0.08, 0.16, 0.24, 0.32, 0.4, 0.48, 0.55, 0.6, 0.62, 0.66, 0.72, 0.8, 0.87, 0.91, 0.93, 0.95, 0.98, 1,
    ];
    for (const mantle of [false, true]) {
      const folds = mantle ? 2 : 3;
      grid(
        folds * 8,
        rows.length - 1,
        (u, v, i, j) => {
          const t = rows[j],
            fall = smooth(0.62, 1, t);
          const pull = smooth(0, 0.62, t) * (1 - 0.45 * fall);
          const phase = tau * folds * u + 0.7 * sin(5 * t + s) + 0.45 * fall;
          const crest = 0.5 - 0.5 * cos(phase);
          const x = mantle
            ? lerp(1.02 + 0.62 * u, 1.15 + 0.24 * u, pull - 0.28 * fall)
            : lerp(0.2 + 1.3 * u, 0.98 + 0.5 * u, pull);
          const hem = mantle ? 0.24 + 0.37 * (1 - u) : 0.13 * (1 - u);
          const y = 2.98 - 2.85 * t + fall * (hem + 0.09 * (1 - crest));
          const z =
            2.59 +
            0.065 * pull +
            smooth(0, 0.12, t) * ((mantle ? 0.13 : 0) + (0.115 - 0.075 * pull) * (crest - 0.5));
          const valley = mantle ? plum : mix(0x352680, 0x1268b3, sin(PI * t));
          const high = mantle ? lilac : mix(0x94faff, 0x9885ff, smooth(0.36, 0.92, t));
          const silk = mix(valley, high, crest ** 2);
          const trim = mantle ? gilt : moon;
          return [x, y, z, i === 0 || t === 0.93 || t === 1 ? trim : silk];
        },
        { flip: true },
      );
    }
    lathe(
      1.22,
      1.16,
      2.66,
      [
        [0.2, 0, gold],
        [0.24, 0.05, gilt],
        [0.2, 0.1, gold],
      ],
      14,
    );
    k.flower(1.2, 1.23, 2.86, 0.17, marigold, saffron, 9, 3);
    tube(
      violet,
      [
        [1.62, 0, 2.2],
        [1.62, 3.05, 2.2],
      ],
      0.16,
      { m: 12 },
    );
    for (const y of [0.02, 0.7, 2.3])
      lathe(
        1.62,
        y,
        2.2,
        [
          [0.18, 0, umber],
          [0.21, 0.03, gilt],
          [0.21, 0.11, gold],
          [0.17, 0.14, umber],
        ],
        16,
      );
    // Two horns of carved bone rise above the gate like open hands.
    for (let i = 0; i < 3; i++)
      tube(
        (t) => mix(bark, bone, smooth(0, 0.3, t)),
        [
          [1.05 - 0.3 * i, 3.1, 1.95],
          [1.5 - 0.24 * i, 3.65 + 0.1 * i, 2.02],
          [1.62 - 0.38 * i, 4.3 + 0.24 * i, 1.96],
          [1.3 - 0.42 * i, 4.85 + 0.28 * i, 1.86],
        ],
        (t) => (0.15 - 0.02 * i) * (1 - t) ** 0.7 + 0.008,
        { n: 14, m: 8 },
      );
  });
  block(plum, 6, 2.95, 1.9, 3.7, 0.2, 1.1, { bevel: 0.06 });
  block(gold, 6, 3.0, 2.44, 3.76, 0.09, 0.08, { bevel: 0.02 });
  for (let i = 0; i < 13; i++)
    block(i % 2 ? iris : violet, 6 + (i - 6) * 0.28, 3.12, 1.98, 0.25, 0.07, 0.92, { bevel: 0.03 });
  local(6, 4.02, 2.26, () => {
    const round = (r, rows) =>
      mould(
        range(56, (i) => polar((i * tau) / 56, r)),
        rows,
        true,
      );
    cut(
      night,
      range(48, (i) => polar((i * tau) / 48, 0.98)),
      -0.03,
      0.24,
      0.03,
    );
    disc(tint(0x8a5fe0, 1.25), 0.86, 0, 0, 0, 48, 0x3d2270);
    for (let i = 0; i < 16; i++)
      shape(
        i % 2 ? 0x6b43b5 : 0x5a35a0,
        [[0, 0], polar((i * tau) / 16 - 0.1, 0.84), polar((i * tau) / 16 + 0.1, 0.84)],
        0.004,
      );
    round(0.82, [
      [0, 0.0, umber],
      [0.03, 0.1, gilt],
      [0.08, 0.11, gold],
      [0.11, 0.04, umber],
      [0.17, 0.05, violet],
      [0.21, 0.13, bone],
      [0.29, 0.13, bone],
      [0.33, 0, bark],
    ]);
    k.insignia(1, 0.8, 0.012, 0x2a1650, 0xf2e9ff);
    for (let i = 0; i < 20; i++) {
      const [x, y] = polar((i * tau) / 20, 1.17);
      local(
        x,
        y,
        0.03,
        () =>
          lathe(
            0,
            0,
            0,
            [
              [0.03, 0, rust],
              [0.115, 0.03, marigold],
              [0.09, 0.1, saffron],
              [0, 0.12, gilt],
            ],
            9,
          ),
        { pitch: half },
      );
    }
  });
  garland([4.5, 3.05, 2.66], [7.5, 3.05, 2.66], 0.3, 0.095);
  k.finish("Spirit gate • blue drapes and carved horns");

  mirror(6, (s) => {
    k.cresset(2.98, 0.12, 2.0, ghosts, { lacquer: violet, stone: plum, scale: 0.92 });
    // A quiet altar of candles, bone bowls and marigolds in the outer bays.
    block(plum, 5.25, 0.1, 1.9, 1.45, 0.3, 0.62, { bevel: 0.05, corner: 0.1 });
    block(gold, 5.25, 0.4, 1.9, 1.5, 0.05, 0.66, { bevel: 0.02, corner: 0.1 });
    block(iris, 5.25, 0.45, 1.9, 1.36, 0.05, 0.54, { bevel: 0.02, corner: 0.08 });
    for (const [x, h] of [
      [4.76, 0.34],
      [4.98, 0.52],
      [5.2, 0.27],
      [5.62, 0.44],
      [5.8, 0.24],
    ]) {
      lathe(
        x,
        0.5,
        1.86,
        [
          [0.075, 0, bone],
          [0.07, h, bone],
          [0.05, h - 0.02, saffron],
          [0, h - 0.02, saffron],
        ],
        10,
      );
      k.flame(x, 0.48 + h, 1.86, 0.05, 0.24, spirits);
    }
    for (let i = 0; i < 7; i++)
      k.flower(
        4.68 + i * 0.19,
        0.52,
        2.12 + 0.04 * sin(i * 2),
        0.12,
        [marigold, saffron, rust][i % 3],
        gilt,
        7,
        3,
      );
  });
  k.finish("Altars and violet fires");

  // Black water. Every memorial floats clear of it over a ring of light.
  const tablet = (x, y, z, h, yaw, roll) =>
    local(
      x,
      y,
      z,
      () => {
        const w = h * 0.31,
          o = [
            [-w * 0.82, 0],
            [w * 0.82, 0],
            [w, h * 0.14],
            [w * 0.94, h * 0.84],
            [w * 0.52, h * 1.0],
            [0, h * 1.07],
            [-w * 0.52, h],
            [-w * 0.94, h * 0.84],
            [-w, h * 0.14],
          ];
        cut(bark, o, 0.075, 0.15, 0.035, { front: bone, edge: 0xfff3d8, side: 0x9c7f77 });
        ribbon(gold, k.inset(o, w * 0.2), 0.022, 0.08, true);
        // A raised, split-cut moonstone set in the existing round socket.
        const cy = h * 0.74;
        disc(plum, w * 0.4, 0.08, 0, cy, 18, gold);
        const rim = [
          [0, -0.33],
          [0.23, -0.09],
          [0.18, 0.17],
          [0, 0.34],
          [-0.18, 0.17],
          [-0.23, -0.09],
        ];
        const stone = rim.map(([u, v]) => [w * u, cy + w * v, 0.08]);
        const facets = [veil, azure, cyan, white, moon, azure];
        stone.forEach((a, i) =>
          face(
            [facets[i], facets[i], white],
            [a, stone[(i + 1) % stone.length], [-0.04 * w, cy + 0.05 * w, 0.08 + 0.2 * w]],
          ),
        );
        for (let i = 0; i < 4; i++) {
          const u = h * (0.53 - 0.1 * i),
            a = w * [0.5, 0.36, 0.52, 0.27][i];
          ribbon(
            plum,
            [
              [-a, u],
              [-a * 0.2, u + 0.02],
              [a * 0.3, u - 0.015],
              [a, u + 0.01],
            ],
            0.026,
            0.08,
          );
        }
        lathe(
          0,
          -0.03,
          0,
          [
            [w * 0.4, -0.08, umber],
            [w * 0.85, -0.03, gold],
            [w * 0.85, 0.03, gilt],
          ],
          12,
          { scale: [1, 1, 0.45] },
        );
      },
      { yaw, roll },
    );
  // Broken wakes leave still water between the stones. The small flames
  // make a single curl, the tablets a longer pair of receding wavelets.
  const ripple = (x, z, r, c = cyan) =>
    flat(x, 0, z, () => {
      const phase = 3 * z + x;
      for (let i = 0; i < (r > 0.3 ? 2 : 1); i++) {
        const path = range(23, (j) => {
          const a = phase + PI * i + ((i ? 3.5 : 4.8) * j) / 22;
          return polar(a, r * (0.72 + 0.32 * i + 0.05 * sin(3 * a + z)));
        });
        ribbon(
          (t) => mix(0x243366, c, (i ? 0.19 : 0.55) * sin(PI * t)),
          path,
          (t) => 0.004 + (i ? 0.019 : 0.032) * sin(PI * t),
          -0.233 + 0.004 * i,
        );
      }
    });
  k.bay((s) => {
    grid(10, 22, (u, t) => {
      const x = 4.4 + 2.3 * u,
        z = 8.7 - 5.4 * t;
      const wash = sin(PI * u) * sin(PI * t);
      const sheen = 0.5 + 0.5 * sin(6 * z + s * 2 * x + sin(7 * x));
      return [x, -0.24, z, mix(water, mix(0x343082, 0x167e98, sheen), wash * wash)];
    });
    k.curb([
      [-0.38, -0.3, night],
      [-0.38, 0.06, ink],
      [-0.34, 0.12, gold],
      [-0.29, 0.13, gilt],
      [-0.26, 0.08, umber],
      [-0.23, 0.13, violet],
      [-0.06, 0.13, plum],
      [0, 0.06, ink],
      [0, -0.02, night],
    ]);
    for (const [x, y, z, h, a, r] of [
      [5.36, 0.1, 5.0, 0.62, -0.35, 0.07],
      [5.95, 0.3, 5.72, 0.9, -0.25, -0.06],
      [5.32, 0.16, 6.55, 0.84, -0.4, -0.08],
      [6.02, 0.42, 7.2, 1.25, -0.3, 0.05],
    ]) {
      tablet(x, y, z, h, a, r);
      ripple(x, z, 0.38);
    }
    for (const [x, y, z, r] of [
      [5.75, 0.4, 4.72, 0.1],
      [5.2, 0.5, 5.75, 0.115],
      [5.75, 0.92, 6.45, 0.13],
      [5.3, 0.72, 7.55, 0.15],
      [6.2, 1.5, 7.85, 0.16],
    ]) {
      k.flame(x, y, z, r, r * 4.3, spirits, 0.05);
      orb(white, x, y + r * 0.55, z, r * 0.5, 8);
      ripple(x, z, 0.2, azure);
      tube(
        veil,
        [
          [x, y - 0.02, z],
          [x + 0.05, y - r * 1.5, z],
          [x - 0.02, y - r * 2.6, z],
        ],
        (t) => r * 0.34 * (1 - t) + 0.004,
        { n: 6, m: 5 },
      );
    }
    for (const [x, z, r] of [
      [5.05, 5.35, 0.2],
      [5.6, 6.1, 0.23],
      [5.12, 7.95, 0.22],
      [6.15, 4.95, 0.2],
      [5.72, 7.75, 0.17],
    ]) {
      k.pad(x, -0.22, z, r, rand(0, 6), 0x2f7d6b, 0x7ec58a);
    }
    k.lotus(5.6, -0.2, 6.1, 0.2, 0x9c62d8, 0xf0d2ff, saffron);
    k.lotus(5.12, -0.2, 7.95, 0.19, 0xc577d8, 0xffe0f4, saffron);
    k.lotus(6.15, -0.2, 4.95, 0.16, 0x9c62d8, 0xf0d2ff, saffron);
    for (let i = 0; i < 26; i++)
      petal(
        rand(4.95, 6.35),
        -0.225,
        rand(4.1, 8.1),
        rand(0, tau),
        0.08,
        0.03,
        0.02,
        pick([marigold, saffron, rust]),
      );
    // Blooms gather in the clipped corners, below the player's sight line.
    for (const z of [4.02, 7.98])
      for (let i = 0; i < 6; i++)
        k.flower(
          4.98 + 0.2 * i,
          0.12,
          z + (z < 6 ? -0.31 : 0.31) + 0.03 * sin(i * 3),
          rand(0.1, 0.15),
          pick([marigold, saffron, rust]),
          gilt,
          8,
          3,
        );
  });
  k.finish("Black water • floating memorials and spirit fire");

  // Low side galleries. Open posts carry lanterns without blocking the sun.
  mirror(6, (s) => {
    block(ink, 7.0, -1.2, 7.3, 0.86, 1.62, 12.6, { bevel: 0.05 });
    block(violet, 7.0, 0.42, 7.3, 0.96, 0.09, 12.6, { bevel: 0.035 });
    block(gold, 6.98, 0.37, 7.3, 0.92, 0.05, 12.55, { bevel: 0.015 });
    for (let i = 0; i < 25; i++)
      local(
        6.555,
        -0.02,
        1.45 + i * 0.49,
        () => {
          panel(plum, 0, 0.2, 0.02, 0.42, 0.3, 0.05, 0.025);
          kite(i % 2 ? gold : bone, 0, 0.2, 0.025, 0.1, 0.1, 0.03);
        },
        { yaw: -half },
      );
    for (let i = 0; i < 5; i++) {
      const z = 1.7 + i * 2.72,
        h = 2.7;
      lathe(
        7.0,
        0.5,
        z,
        [
          [0.25, 0, ink],
          [0.25, 0.1, gold],
          [0.17, 0.18, plum],
          [0.13, 0.8, violet],
          [0.12, h - 0.3, iris],
          [0.17, h - 0.24, gilt],
          [0.17, h - 0.15, gold],
          [0.1, h - 0.1, bark],
          [0.2, h + 0.06, bone],
          [0.1, h + 0.24, bone],
          [0, h + 0.44, gilt],
        ],
        12,
      );
      tube(
        violet,
        [
          [7.0, 0.5 + h - 0.5, z],
          [6.75, 0.5 + h - 0.3, z],
          [6.5, 0.5 + h - 0.42, z],
        ],
        0.045,
        { n: 8 },
      );
      lantern(6.5, 0.5 + h - 0.92, z, 0.17, i % 2 ? cyan : tint(0xffc25a, 1.7), 0.3);
      if (i < 4) garland([7.0, h + 0.32, z + 0.12], [7.0, h + 0.32, z + 2.6], 0.72, 0.085, 0.14);
    }
  });
  mirror(6, (s) => {
    for (let i = 0; i < 24; i++)
      flat(7, 0.512, 1.62 + i * 0.52, () => {
        cut(i % 2 ? plum : iris, rect(0, 0, 0.66, 0.42, 0.1), 0.014, 0.014, 0.012);
        kite(i % 2 ? gold : lilac, 0, 0, 0.016, 0.15, 0.1, 0.02);
      });
  });
  k.finish("Lantern galleries and marigold strings");

  k.terrace({ stone: violet, dark: ink, runner: 0x2c2f86, bed: 0x120f2e });
  mirror(6, (s) => {
    flat(4.05, 0, 12.55, () =>
      shape((x, y) => mix(water, 0x2b3270, 0.35 + 0.3 * sin(2 * x + 3 * y)), rect(0, 0, 4.7, 1.7), -0.2),
    );
    for (const [x, z, r, c] of [
      [2.25, 12.3, 0.3, 1],
      [3.05, 12.85, 0.26, 0],
      [3.95, 12.2, 0.32, 1],
      [4.75, 12.8, 0.3, 1],
      [5.6, 12.3, 0.27, 0],
      [6.1, 12.95, 0.24, 1],
    ]) {
      k.pad(x, -0.18, z, r, rand(0, 6), 0x2f7d6b, 0x7ec58a);
      k.pad(x + 0.3, -0.182, z + 0.14, r * 0.66, rand(0, 6), 0x276a68, 0x5fae83);
      if (c) k.lotus(x, -0.16, z, r * 0.85, pick([0x9c62d8, 0xc577d8]), 0xf6daff, saffron);
      else {
        lathe(
          x,
          -0.15,
          z,
          [
            [0.13, 0, bone],
            [0.16, 0.08, bone],
            [0.13, 0.07, cyan],
            [0, 0.07, cyan],
          ],
          12,
        );
        k.flame(x, -0.09, z, 0.075, 0.36, spirits);
      }
    }
    for (let i = 0; i < 24; i++)
      petal(
        rand(1.8, 6.3),
        -0.18,
        rand(11.8, 13.3),
        rand(0, tau),
        0.09,
        0.035,
        0.02,
        pick([marigold, saffron, rust]),
      );
    for (const z of [11.72, 13.42]) {
      block(plum, 1.68, 0, z, 0.42, 0.26, 0.42, { bevel: 0.05, corner: 0.1 });
      block(gold, 1.68, 0.26, z, 0.36, 0.04, 0.36, { bevel: 0.015, corner: 0.08 });
    }
    k.flower(1.68, 0.3, 11.72, 0.17, marigold, saffron, 9, 3);
    k.cresset(1.68, 0.28, 13.42, ghosts, { lacquer: violet, stone: plum, scale: 0.52, fireHeight: 1.15 });
  });
  k.finish("Entrance • lotus pools");
}
