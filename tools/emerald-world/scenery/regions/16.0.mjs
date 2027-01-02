// Sidney's room • a garnet stage cut by leaning blades of smoked glass.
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

export const name = "Sidney’s Room";
export const indoor = true;
export const actors = { 1: 2 };

export default function sidney({ root, map, random }) {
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
    crystal,
  } = k;
  const { abs, sin, cos, max, min } = Math;
  const jet = 0x15111d,
    onyx = 0x292331,
    basalt = 0x3b3344,
    slate = 0x574b60,
    wine = 0x4c1029,
    garnet = 0x85152f,
    claret = 0xa81f38;
  const ruby = 0xd92c42,
    coral = 0xff6a4d,
    ivory = 0xfff0cf,
    smoke = 0x2d1d30;
  const ember = tint(0xffb347, 1.9),
    hot = tint(0xfff0a8, 2.2),
    blaze = tint(0xff6a2a, 1.7),
    blood = tint(0xe0283a, 1.15);
  const flames = [hot, ember, blaze, blood];
  const stair = [
    [-1, 0],
    [1, 0],
  ];

  // Black marble chevrons converge on the trainer. The light through the
  // blades crosses them, so keep the polish and the brass hairlines quiet.
  const edgeShade = (x, z) => {
    const d = abs(x - 6),
      bay = z > 3.3 && z < 8.7 ? smooth(4.6, 4.05, d) : 1;
    return (
      (0.68 + 0.32 * bay) *
      (0.74 + 0.26 * smooth(2.3, 3.4, z)) *
      (0.96 + 0.1 * sin(1.9 * (x + z) + 0.4 * sin(2 * x)))
    );
  };
  const pave = k.paving(k.hallFloor, edgeShade);
  pave(
    jet,
    [
      [-1, 0],
      [13, 0],
      [13, 14],
      [-1, 14],
    ],
    -8,
  );
  const pitch = 0.62,
    slope = 0.58,
    joint = 1.36;
  for (let j = -7; j < 22; j++)
    for (const s of sides)
      for (let i = 0; i < 5; i++) {
        const at = (d, t) => [6 + s * d, j * pitch + d * slope + t];
        const off = (j & 1) * 0.5 * joint,
          a = max(0, i * joint - off),
          b = (i + 1) * joint - off;
        if (b <= a) continue;
        const kind = ((j % 4) + 4) % 4,
          base = vary([onyx, 0x33293a, wine, 0x2b2432][kind], 0.13),
          g = 0.011;
        pave(
          (x, z) => mix(base, kind === 2 ? garnet : basalt, 0.32 * (0.5 + 0.5 * sin(3.1 * x - 2 * z + j))),
          [at(a + (a ? g : 0), g), at(b - g, g), at(b - g, pitch - g), at(a + (a ? g : 0), pitch - g)],
        );
        if (kind === 2)
          pave(
            tint(bronze, 0.9),
            [at(a, pitch - 0.032), at(b, pitch - 0.032), at(b, pitch - 0.006), at(a, pitch - 0.006)],
            1,
          );
        // A long, soft gleam gives each slab its polish.
        if (kind !== 2)
          pave(
            mix(base, 0x8d7282, 0.24),
            [
              at(a + 0.1, pitch * 0.7),
              at(b - 0.14, pitch * 0.78),
              at(b - 0.14, pitch * 0.85),
              at(a + 0.1, pitch * 0.74),
            ],
            1,
          );
      }
  // The painted court is a cage of brass teeth around the moon seal.
  flat(6, 0, 6.5, () => {
    const frame = (w, h, c) => [
      [-w + c, -h],
      [w - c, -h],
      [w, -h + c],
      [w, h - c],
      [w - c, h],
      [-w + c, h],
      [-w, h - c],
      [-w, -h + c],
    ];
    shape(
      (x, y) => mix(0x3a1226, 0x661a31, 0.5 + (0.32 * y) / 2.9 + 0.18 * sin(2 * x)),
      frame(2.36, 2.86, 0.38),
      2 * step,
    );
    ribbon(gold, frame(2.38, 2.88, 0.4), 0.055, 3 * step, true);
    ribbon(jet, frame(2.29, 2.79, 0.37), 0.1, 3 * step, true);
    ribbon(bronze, frame(2.215, 2.715, 0.34), 0.03, 3 * step, true);
    const tooth = (x, y, a, s) =>
      shape(
        gold,
        [
          [-0.075, 0],
          [0.075, 0],
          [0.012, 0.2],
        ].map(([u, w]) => [x + s * (u * cos(a) - w * sin(a)), y + s * (u * sin(a) + w * cos(a))]),
        4 * step,
      );
    for (const s of sides) {
      for (let i = 0; i < 13; i++) tooth(-1.62 + 0.27 * i, s * -2.69, s > 0 ? 0 : Math.PI, 1);
      for (let i = 0; i < 17; i++) tooth(s * 2.19, -2.16 + 0.27 * i, s * half, 1);
      for (const t of sides) {
        kite(gilt, s * 2.05, t * 2.55, 4 * step, 0.1, 0.1);
        kite(claret, s * 2.05, t * 2.55, 5 * step, 0.055, 0.055);
      }
      // Long slashes leave the roundel towards all four corners.
      for (const t of sides)
        for (let i = 0; i < 3; i++) {
          const o = 0.13 * i,
            y0 = 1.78 - 0.1 * i;
          ribbon(
            i ? tint(claret, 1.1 - 0.2 * i) : ruby,
            [
              [s * (0.72 + o * 1.5), t * (y0 + 0.02)],
              [s * (1.7 + o * 0.5), t * (2.42 - 0.33 * i)],
            ],
            (u) => 0.07 * (1 - u) + 0.008,
            3 * step,
          );
        }
    }
    k.seal(0, 1.72, 4 * step, {
      field: 0x5c1c33,
      inner: 0x8c2a40,
      lacquer: garnet,
      mark: ivory,
      dark: jet,
      tick: gilt,
    });
  });
  k.carpet(6, 9.62, 13.5, 1.66, claret, 2);
  k.carpet(6, 1.4, 3.42, 1.4, claret, 2);
  flat(6, 0, 0, () => {
    for (let i = 0; i < 4; i++) {
      const y = -13.1 + i * 0.92;
      for (const [c, o, l] of [
        [wine, 0, 4],
        [gilt, 0.11, 5],
      ])
        ribbon(
          c,
          [
            [-0.5, y + o],
            [0, y + 0.36 + o],
            [0.5, y + o],
          ],
          c === gilt ? 0.035 : 0.16,
          l * step,
        );
    }
    ribbon(
      gilt,
      [
        [-0.44, -3.2],
        [0, -2.86],
        [0.44, -3.2],
      ],
      0.04,
      5 * step,
    );
  });
  k.finish("Garnet stage • marble chevrons and moon seal");

  // North wall. The composition repeats the arena: hoop, stair and two fires.
  for (const s of sides) {
    block(slate, 6 + s * 3.8, -0.3, 1.72, 5.7, 0.42, 1.5, { bevel: 0.03 });
    block(bronze, 6 + s * 3.8, 0.02, 2.455, 5.7, 0.05, 0.06, { bevel: 0.015 });
    for (let i = 0; i < 9; i++)
      block(i % 2 ? garnet : wine, 6 + s * (1.75 + i * 0.62), 0.1, 2.12, 0.56, 0.035, 0.58, { bevel: 0.015 });
  }
  for (const s of sides) block(basalt, 6 + s * 3.75, 0, 0.75, 5.7, 4.35, 0.7, { bevel: 0.05 });
  const H = 4.32;
  mirror(6, (s) => {
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < 6; i++) {
        const x = 1.95 + i * 0.84 + (j % 2) * 0.42;
        if (x > 6.45) continue;
        panel(
          vary(j < 1 ? slate : [0x4a2a42, 0x52304a, 0x412a45][(i + j) % 3], 0.16),
          x,
          0.36 + j * 0.47,
          1.16,
          0.81,
          0.44,
          0.08,
          0.03,
        );
      }
    // Leaning smoked glass, soldered in brass and lit from behind.
    for (const [x0, w] of [[4.42, 1.72]]) {
      cut(jet, rect(x0 + w / 2, 2.0, w + 0.22, 3.3), 1.2, 0.1, 0.05);
      cut(bronze, rect(x0 + w / 2, 2.0, w + 0.1, 3.18), 1.22, 0.05, 0.035);
      for (let i = -4; i < 5; i++)
        for (let j = 0; j < 4; j++) {
          const y0 = 0.44 + j * 0.8,
            lean = 0.52,
            a = x0 + i * 0.43 + j * 0.2;
          const poly = k.clip(
            [
              [a, y0],
              [a + 0.4, y0],
              [a + 0.4 + lean * 0.8, y0 + 0.76],
              [a + lean * 0.8, y0 + 0.76],
            ],
            rect(x0 + w / 2, 2.0, w, 3.08),
          );
          if (!poly.length) continue;
          const c = pick([wine, garnet, claret, 0x5f1631, smoke, ruby]),
            g = rand(0.7, 1.35);
          shape(
            (x, y) =>
              mix(tint(c, g * 0.55), tint(c, g * 1.7), smooth(3.6, 0.3, y) + 0.25 * sin(5 * x + y * 3)),
            poly,
            1.235,
          );
        }
      for (const y of [1.22, 2.02, 2.82]) panel(gold, x0 + w / 2, y, 1.262, w, 0.035, 0.03, 0.01);
    }
    // Three-sided marble piers with fanged feet.
    for (const x of [2.02, 4.2, 6.36]) {
      block(onyx, x, 0.1, 1.34, 0.44, H - 0.5, 0.5, { bevel: 0.06, corner: 0.13, front: slate });
      block(slate, x, 0.1, 1.36, 0.58, 0.34, 0.62, { bevel: 0.05, corner: 0.12 });
      block(gold, x, 0.44, 1.36, 0.53, 0.07, 0.57, { bevel: 0.03, corner: 0.1 });
      block(gold, x, 3.42, 1.36, 0.54, 0.08, 0.58, { bevel: 0.03, corner: 0.1 });
      for (let i = 0; i < 5; i++) kite(i % 2 ? garnet : gold, x, 0.85 + i * 0.52, 1.6, 0.1, 0.23, 0.05);
      for (const o of [-0.17, 0, 0.17])
        face(
          [bronze, gilt, gold],
          [
            [x + o - 0.08, 3.42, 1.67],
            [x + o, 3.06, 1.68],
            [x + o + 0.08, 3.42, 1.67],
          ].reverse(),
        );
    }
  });
  // Brass tooth frieze. Each fang is folded to catch one hard highlight.
  mirror(6, (s) => {
    block(jet, 4.0, 3.52, 1.06, 5.4, 0.86, 0.82, { bevel: 0.05 });
    panel(garnet, 4.0, 3.96, 1.5, 5.3, 0.5, 0.06, 0.03);
    for (const [y, h, c, z] of [
      [3.6, 0.09, gilt, 1.6],
      [4.3, 0.12, gold, 1.62],
      [4.47, 0.16, slate, 1.7],
    ])
      panel(c, 4.0, y, z, 5.42, h, 0.6, 0.03);
    for (let i = 0; i < 16; i++) {
      const x = 1.5 + i * 0.325,
        h = i % 4 === 2 ? 0.56 : 0.43;
      face(
        [gold, umber, gilt],
        [
          [x - 0.15, 4.24, 1.51],
          [x, 4.24 - h, 1.6],
          [x, 4.24, 1.65],
        ],
      );
      face(
        [gilt, gold, bronze],
        [
          [x, 4.24, 1.65],
          [x, 4.24 - h, 1.6],
          [x + 0.15, 4.24, 1.51],
        ],
      );
      if (i % 2) kite(ruby, x + 0.162, 3.78, 1.505, 0.055, 0.09, 0.03);
    }
    for (let i = 0; i < 6; i++)
      crystal(1.95 + i * 0.88, 4.53, 1.22, 0.12, i % 2 ? 0.38 : 0.62, i % 2 ? garnet : basalt, {
        n: 4,
        turn: half,
        tip: gold,
      });
  });
  k.finish("North wall • smoked glass and brass teeth");

  k.portal({
    stone: 0x4a2a42,
    dark: jet,
    runner: claret,
    glow: tint(0xb42a35, 1.25),
    treads: slate,
    H: 3.12,
  });
  block(jet, 6, 3.1, 1.72, 3.6, 0.1, 1.5, { bevel: 0.03 });
  for (let i = 0; i < 9; i++)
    block(i % 2 ? wine : garnet, 6 + (i - 4) * 0.385, 3.17, 1.74, 0.35, 0.06, 1.36, { bevel: 0.025 });
  block(gold, 6, 3.05, 2.44, 3.66, 0.1, 0.12, { bevel: 0.03 });
  for (let i = -5; i <= 5; i++)
    face(
      [gold, bronze, gilt],
      [
        [6 + i * 0.3 - 0.1, 3.06, 2.49],
        [6 + i * 0.3, 2.84, 2.52],
        [6 + i * 0.3 + 0.1, 3.06, 2.49],
      ],
    );
  mirror(6, (s) => {
    // The portal's shoulders step up like clenched jaws.
    for (let i = 0; i < 4; i++)
      block(
        i % 2 ? garnet : slate,
        1.66 - 0.02 * i,
        0.0 + i * 0.74,
        2.36,
        0.5 - 0.05 * i,
        0.72,
        0.36 - 0.03 * i,
        { bevel: 0.06, corner: 0.1 },
      );
    for (let i = 0; i < 4; i++)
      kite(i % 2 ? gilt : ruby, 1.66 - 0.02 * i, 0.36 + i * 0.74, 2.545 - 0.015 * i, 0.1, 0.2, 0.05);
    local(1.66, 2.96, 2.3, () => crystal(0, 0, 0, 0.17, 0.74, garnet, { n: 5, turn: 0, tip: coral }));
  });
  for (let i = -4; i <= 4; i++)
    if (i) {
      const a = half - i * 0.3,
        [x, y] = polar(a, 1.02, 0, 1.72);
      local(
        6 + x,
        y,
        2.5,
        () => {
          face(
            [gold, bronze, gilt],
            [
              [-0.1, 0, 0],
              [0, 0.04, 0.06],
              [0, 0.42, 0],
            ],
          );
          face(
            [gilt, gold, gilt],
            [
              [0, 0.04, 0.06],
              [0.1, 0, 0],
              [0, 0.42, 0],
            ],
          );
        },
        { roll: a - half },
      );
    }
  // Two swept blades grow from each side of the moon housing. Each
  // station gives x, height, depth, half-height and half-thickness,
  // then the strength of the reflection along the blade.
  // The ridge faces the court and the gold edge turns towards the camera.
  mirror(6, () => {
    const blade = (stations, enamel) => {
      const profile = [
        [-1, 0, jet],
        [-0.65, 0.74, smoke],
        [0.03, 1, enamel],
        [0.16, 0.98, wine],
        [0.76, 0.58, garnet],
        [0.84, 0.49, bronze],
        [0.91, 0.34, gilt],
        [1, 0, bronze],
        [0.88, -0.36, onyx],
        [0.63, -0.7, basalt],
        [0, -1, jet],
      ];
      let previous;
      for (const [x, y, z, h, d, light, collar, fold = 0] of stations) {
        const ring = profile.map(([v, w, c]) => ({
          // Fold the collar into a point over the enamel ridge.
          point: [x + fold * max(0, w), y + v * h, z + w * d],
          color: tint(collar ?? c, light),
        }));
        if (previous)
          for (let i = 0; i < ring.length; i++) {
            const j = (i + 1) % ring.length;
            const strip = [previous[i], ring[i], ring[j], previous[j]];
            if (!h) strip.splice(2, 1);
            face(
              strip.map((a) => a.color),
              strip.map((a) => a.point),
            );
          }
        previous = ring;
      }
    };
    blade(
      [
        [0.92, 4.55, 1.43, 0.28, 0.17, 0.42],
        [1.46, 4.64, 1.48, 0.51, 0.34, 0.64],
        [1.55, 4.73, 1.5, 0.55, 0.37, 0.7, umber, 0.17],
        [1.59, 4.75, 1.5, 0.6, 0.4, 1, gold, 0.17],
        [1.68, 4.8, 1.49, 0.6, 0.4, 0.86, bronze, 0.17],
        [1.71, 4.81, 1.47, 0.55, 0.36, 0.54, null, 0.17],
        [1.98, 4.91, 1.41, 0.56, 0.37, 1.18],
        [2.43, 5.23, 1.24, 0.52, 0.32, 0.84],
        [2.79, 5.58, 1.04, 0.41, 0.24, 0.52],
        [3.07, 5.94, 0.86, 0.25, 0.15, 0.88],
        [3.36, 6.57, 0.61, 0, 0, 1.52],
      ],
      ruby,
    );
    blade(
      [
        [1.12, 4.25, 1.4, 0.21, 0.15, 0.38],
        [2.12, 4.42, 1.51, 0.31, 0.27, 0.57],
        [2.86, 4.57, 1.48, 0.35, 0.28, 0.96],
        [3.54, 4.79, 1.35, 0.31, 0.21, 0.52],
        [4.1, 5.06, 1.17, 0.21, 0.14, 0.88],
        [4.78, 5.61, 0.85, 0, 0, 1.26],
      ],
      claret,
    );
  });
  // A great split hoop holds the bitten moon above the door.
  local(6, 4.28, 1.72, () => {
    const hoop = (r, rows) =>
      mould(
        range(64, (i) => polar((i * tau) / 64, r)),
        rows,
        true,
      );
    disc(jet, 1.42, -0.1, 0, 0, 48);
    mould(
      range(48, (i) => polar((i * tau) / 48, 1.42)),
      [
        [0, -0.1, onyx],
        [0.05, -0.2, bronze],
        [0.05, -0.26, gold],
        [0.05, -0.32, smoke],
        [0, -0.6, jet],
      ],
      true,
    );
    for (let i = 0; i < 16; i++) {
      const a = (i * tau) / 16,
        b = a + tau / 16,
        c = pick([garnet, claret, ruby, wine]);
      face(
        [tint(c, 0.5), tint(c, 1.5), tint(c, 0.95)],
        [
          [0, 0, -0.06],
          [...polar(a, 1.0), -0.06],
          [...polar(b, 1.0), -0.06],
        ],
      );
      ribbon(umber, [polar(a, 0.3), polar(a, 1.0)], 0.025, -0.05);
    }
    hoop(1.0, [
      [-0.02, -0.08, umber],
      [0.02, 0.06, gilt],
      [0.07, 0.08, gold],
      [0.1, 0.02, umber],
      [0.2, 0.02, garnet],
      [0.24, 0.1, gilt],
      [0.33, 0.12, gold],
      [0.4, 0.02, bronze],
      [0.45, -0.1, umber],
    ]);
    for (let i = 0; i < 24; i++)
      local(
        0,
        0,
        0,
        () => {
          const l = i % 3 ? 0.2 : 0.36;
          face(
            [bronze, gilt, gold],
            [
              [-0.08, 1.42, -0.05],
              [0, 1.4, 0.08],
              [0, 1.44 + l, -0.02],
            ].reverse(),
          );
          face(
            [gold, gilt, umber],
            [
              [0, 1.4, 0.08],
              [0.08, 1.42, -0.05],
              [0, 1.44 + l, -0.02],
            ],
          );
          if (i % 3 === 0) kite(ivory, 0, 1.16, 0.05, 0.045, 0.09, 0.04);
        },
        { roll: (i * tau) / 24 },
      );
    k.insignia(0, 0.94, -0.045, wine, ivory);
  });
  k.finish("Moon portal • split hoop and jaw frame");

  // Arena banners and fires stand on the solid dais, clear of the crosswalk.
  mirror(6, (s) => {
    k.banner(3.1, 3.5, 1.52, 1.12, 1.6, garnet, {
      trim: gold,
      art: () => {
        for (let i = 0; i < 3; i++)
          ribbon(
            gilt,
            [
              [-0.36, 0.1 - i * 0.24],
              [0, -0.2 - i * 0.24],
              [0.36, 0.1 - i * 0.24],
            ],
            0.075,
            0.02,
          );
        kite(ivory, 0, 0.36, 0.02, 0.1, 0.2, 0.03);
      },
    });
    k.cresset(3.1, 0.12, 1.98, flames, { lacquer: garnet, stone: slate, scale: 0.94 });
    // Obsidian talons rake out of the dais in the outer bay.
    for (const [x, z, h, r, dx] of [
      [5.0, 1.86, 1.25, 0.17, -0.42],
      [5.36, 1.74, 1.7, 0.2, -0.34],
      [5.78, 1.86, 1.12, 0.16, 0.3],
    ]) {
      k.tube(
        (t) => mix(jet, t > 0.82 ? gilt : garnet, smooth(0.2, 0.95, t)),
        [
          [x, 0.08, z],
          [x + dx * 0.55, h * 0.42, z + 0.16],
          [x + dx * 0.35, h * 0.82, z + 0.1],
          [x - dx * 0.35, h, z - 0.08],
        ],
        (t) => r * (1 - t) ** 0.8 + 0.006,
        { n: 12, m: 7 },
      );
      lathe(
        x,
        0.1,
        z,
        [
          [r * 1.7, 0, umber],
          [r * 1.6, 0.09, gilt],
          [r * 1.05, 0.14, gold],
          [r, 0.1, jet],
        ],
        12,
      );
    }
  });
  k.finish("Fires, chevrons and obsidian talons");

  // Side wells. Low footlights rake up through a rising fan of smoked glass.
  k.bay((s) => {
    flat(5.55, 0, 0, () =>
      shape((x, y) => mix(jet, 0x43182a, smooth(-8.4, -4, y)), rect(0, -6, 2.3, 5.2), -0.5),
    );
    k.curb([
      [-0.42, -0.55, jet],
      [-0.42, 0.1, onyx],
      [-0.38, 0.15, umber],
      [-0.33, 0.19, gilt],
      [-0.28, 0.19, gold],
      [-0.25, 0.15, umber],
      [-0.23, 0.2, slate],
      [-0.07, 0.2, basalt],
      [-0.02, 0.15, onyx],
      [0, -0.02, jet],
    ]);
    // Footlights sit against the lane so they skim across the blades.
    for (let i = 0; i < 9; i++) {
      const z = 4.36 + i * 0.41;
      block(umber, 5.05, -0.5, z, 0.17, 0.3, 0.3, { bevel: 0.03 });
      block(gold, 5.06, -0.22, z, 0.16, 0.06, 0.26, { bevel: 0.02 });
      block(blaze, 5.07, -0.17, z, 0.1, 0.05, 0.19, { bevel: 0.02, front: ember });
    }
    for (let i = 0; i < 7; i++) {
      const z = 4.3 + i * 0.62,
        h = 0.62 + i * 0.46,
        c = [garnet, smoke, claret, wine, ruby, smoke, garnet][i];
      local(
        5.82,
        -0.5,
        z,
        () => {
          const o = [
              [-0.52, 0],
              [0.5, 0],
              [0.86, h],
              [0.3, h * 1.16],
            ],
            l = o.map(([x, y]) => [x * 1.0, y]);
          cut(bronze, l, 0.055, 0.11, 0.02, { front: (x, y) => mix(umber, gilt, y / h) });
          const inner = k.inset(l, 0.055);
          for (const z0 of [0.06, -0.06])
            shape(
              (x, y) => mix(tint(c, 1.9), tint(c, 0.55), smooth(0, h * 0.95, y) + 0.16 * sin(9 * x + 4 * y)),
              inner,
              z0,
            );
          ribbon(
            tint(coral, 1.2),
            [
              [-0.3, 0.1],
              [0.62, h * 0.98],
            ],
            (u) => 0.03 * (1 - u) + 0.008,
            0.066,
          );
          ribbon(
            tint(coral, 0.8),
            [
              [-0.05, 0.1],
              [0.7, h * 0.82],
            ],
            0.012,
            0.066,
          );
        },
        { yaw: -0.3 - 0.045 * i },
      );
    }
    for (let i = 0; i < 16; i++)
      crystal(
        rand(5.25, 6.3),
        -0.52,
        rand(4.2, 8.2),
        rand(0.05, 0.12),
        rand(0.1, 0.34),
        pick([garnet, smoke, ruby]),
        { n: 5, lean: [rand(-0.1, 0.1), rand(-0.1, 0.1)] },
      );
  });
  k.finish("Side wells • rising smoked-glass fans");

  // Tall diagonal blades admit the low sun in hard, raking strips.
  mirror(6, (s) => {
    block(onyx, 7.0, -1.2, 7.3, 0.86, 1.62, 12.6, { bevel: 0.06, corner: 0.1 });
    block(gold, 6.98, 0.4, 7.3, 0.7, 0.07, 12.5, { bevel: 0.03 });
    block(slate, 7.0, 0.46, 7.3, 0.78, 0.1, 12.5, { bevel: 0.04 });
    for (let i = 0; i < 12; i++) {
      const z = 1.8 + i * 1.0;
      local(
        6.55,
        0.1,
        z,
        () => {
          cut(basalt, rect(0, 0, 0.78, 0.42, 0.08), 0.02, 0.04, 0.03);
          kite(i % 2 ? gold : garnet, 0, 0, 0.025, 0.2, 0.13, 0.05);
        },
        { yaw: -half },
      );
    }
    local(
      7.0,
      0.54,
      0,
      () => {
        for (let i = 0; i < 6; i++) {
          const z = 1.5 + i * 2.02,
            h = 3.1 - 0.24 * i,
            lean = 1.15,
            w = 0.74;
          const o = [
            [z, 0],
            [z + w, 0],
            [z + w + lean, h * 0.93],
            [z + w * 0.4 + lean, h],
          ];
          cut(jet, o, 0.13, 0.26, 0.04, { side: basalt, edge: slate });
          for (const f of [0.135, -0.135]) {
            shape(bronze, k.inset(o, 0.1), f);
            shape(
              (x, y) => mix(tint(garnet, 1.5), wine, y / h + 0.2 * sin(4 * y + x)),
              k.inset(o, 0.13),
              f * 1.03,
            );
            ribbon(
              gold,
              [
                [z + 0.3, 0.12],
                [z + w * 0.7 + lean * 0.93, h * 0.9],
              ],
              0.03,
              f * 1.06,
            );
          }
          // Cast brackets grip each blade at its foot.
          for (const x of [z + 0.06, z + w - 0.04])
            local(x, 0, 0, () => block(gold, 0, 0, 0, 0.2, 0.26, 0.42, { bevel: 0.05 }));
        }
      },
      { yaw: -half, scale: [1, 1, 1] },
    );
  });
  k.finish("Blade colonnade");

  k.terrace({ stone: slate, dark: onyx, runner: claret, bed: 0x3a1322 });
  mirror(6, (s) => {
    for (let i = 0; i < 62; i++) {
      const x = rand(1.95, 6.2),
        z = rand(11.9, 13.2);
      crystal(
        x,
        -0.26,
        z,
        rand(0.06, 0.15),
        rand(0.16, 0.3) + (z - 11.8) * 0.16,
        pick([garnet, smoke, wine, ruby, onyx]),
        { n: 5, lean: [rand(-0.18, 0.18), rand(-0.14, 0.14)] },
      );
    }
    for (let i = 0; i < 12; i++)
      k.orb(pick([ember, blaze]), rand(1.9, 6.2), -0.2, rand(11.9, 13.2), rand(0.035, 0.07), 6);
    for (const z of [11.72, 13.42]) block(slate, 1.68, 0, z, 0.4, 0.3, 0.4, { bevel: 0.06, corner: 0.1 });
    crystal(1.68, 0.3, 11.72, 0.11, 0.34, ruby, { n: 5, turn: 0, tip: coral });
    k.cresset(1.68, 0.28, 13.42, flames, { lacquer: garnet, stone: slate, scale: 0.52, fireHeight: 1.15 });
  });
  k.finish("Entrance • ember beds and stair");
}
