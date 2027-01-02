// Drake's room • a storm-lit naval hall of bronze prows and dragon scale.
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

export const name = "Drake’s Room";
export const indoor = true;
export const actors = { 1: 2 };

export default function drake({ root, map, random }) {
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
  const pitch = 0x2a1a22,
    walnut = 0x4c2a26,
    teak = 0x7a412a,
    cedar = 0xa85f32,
    honey = 0xd08a42,
    ochre = 0xc9822c,
    amber = 0xe8a63a,
    clay = 0xa34f28;
  const sail = 0xf2dcae,
    canvas = 0xd9b782,
    rope = 0xd8a761,
    spruce = 0x124a45,
    emerald = 0x1f7d60,
    jade = 0x3fae80,
    foam = 0xd4fff0;
  const abyss = 0x0b2c42,
    sea = 0x135a72,
    swell = 0x2590a0,
    storm = 0x26365f,
    cloud = 0x5a6b9b,
    bone = 0xefdcb4;
  const patina = k.metal(0x3f9a83);
  const hot = tint(0xfff0a6, 2.2),
    ember = tint(0xffb23d, 1.9),
    blaze = tint(0xff6726, 1.65),
    red = tint(0xd63a24, 1.15),
    flames = [hot, ember, blaze, red];
  const bolt = tint(0xf0fbff, 2.2);

  // Pointed glazed scales overlap towards the entrance. Colour travels over
  // them in wide bands, like light moving along one enormous flank.
  const edgeShade = (x, z) => {
    const d = abs(x - 6),
      bay = z > 3.3 && z < 8.7 ? smooth(4.62, 3.9, d) : 1;
    return (0.68 + 0.32 * bay) * (0.7 + 0.3 * smooth(2.3, 3.5, z)) * (0.98 + 0.05 * sin(1.2 * x - 0.7 * z));
  };
  const pave = k.paving(k.hallFloor, edgeShade);
  pave(
    walnut,
    [
      [-1, 0],
      [13, 0],
      [13, 14],
      [-1, 14],
    ],
    -8,
  );
  const W = 0.74,
    D = 0.47,
    T = 0.3,
    bow = (u) => T * abs(u) ** 1.75,
    cuts = 8;
  for (let j = 0; j < 30; j++)
    for (let i = -1; i < 19; i++) {
      const x = -0.6 + (i + (j % 2) / 2) * W,
        z = 0.6 + j * D,
        h = W / 2 - 0.008;
      const t = 0.5 + 0.5 * sin(0.62 * x + 0.9 * z + 1.1 * sin(0.5 * z)),
        rare = (i * 7 + j * 5) % 23 === 0;
      const c = vary(
        rare ? 0x4d8f78 : mix(mix(clay, ochre, smooth(0, 0.55, t)), amber, smooth(0.6, 1, t) * 0.7),
        0.1,
      );
      // Exact strips follow both arcs, so neighbours meet without overlap.
      for (let q = 0; q < cuts; q++) {
        const u = -1 + (2 * q) / cuts,
          w = u + 2 / cuts,
          lo = (v) => z + D * 0.5 - bow(v) - 0.008,
          hi = (v) => z - D * 0.5 - bow(1 - abs(v)) + 0.008;
        const strip = (hue, a, b, layer = 0) => {
          const at = (v, k) => lerp(hi(v), lo(v), k);
          pave(
            hue,
            [
              [x + u * h, at(u, a)],
              [x + w * h, at(w, a)],
              [x + w * h, at(w, b)],
              [x + u * h, at(u, b)],
            ],
            layer,
          );
        };
        const g = 1 - 0.2 * abs(u + 1 / cuts);
        strip(tint(c, 0.58 * g), 0, 0.22);
        strip((X, Z) => tint(c, g * lerp(0.72, 1.08, smooth(z - 0.35, z + 0.2, Z))), 0.22, 0.86);
        strip(mix(c, 0xffdf98, 0.5), 0.86, 1);
      }
      pave(
        tint(c, 1.22),
        [
          [x - 0.045, z - 0.02],
          [x, z - 0.2],
          [x + 0.045, z - 0.02],
          [x, z + 0.1],
        ],
        1,
      );
    }
  // A ship-shaped deck, bow towards the captain.
  flat(6, 0, 6.5, () => {
    const hull = (w, n, s) => [
      ...range(13, (i) => {
        const t = i / 12;
        return [w * cos(t * half) ** 0.62, 0.6 + (n - 0.6) * sin(t * half) ** 1.0];
      }),
      ...range(13, (i) => {
        const t = 1 - i / 12;
        return [-w * cos(t * half) ** 0.62, 0.6 + (n - 0.6) * sin(t * half)];
      }).slice(1),
      [-w, -s + 0.55],
      [-w + 0.55, -s],
      [w - 0.55, -s],
      [w, -s + 0.55],
    ];
    const o = hull(2.4, 2.98, 2.86);
    shape(spruce, o, 2 * step);
    const deck = hull(2.2, 2.74, 2.68);
    for (let i = 0; i < 17; i++)
      for (let j = -1; j < 5; j++) {
        const x = -2.24 + i * 0.264,
          y = -2.9 + (j + (i % 3) / 3) * 1.4,
          c = vary([teak, 0x8a4b2d, cedar][(i + j + 3) % 3], 0.1);
        const q = k.clip(
          deck.map((a) => a),
          rect(x + 0.132, y + 0.7, 0.254, 1.39),
        );
        if (q.length) {
          shape((u, v) => mix(c, honey, 0.12 + 0.12 * sin(3 * v + i)), q, 3 * step);
          const g = k.clip(deck, rect(x + rand(0.08, 0.19), y + 0.7, 0.012, 1.0));
          if (g.length) shape(tint(c, 0.68), g, 4 * step);
        }
      }
    ribbon(gold, o, 0.055, 4 * step, true);
    ribbon(jade, k.inset([...o], 0.1), 0.025, 4 * step, true);
    // Twisted rope is inlaid between two bronze cords.
    const line = k.inset([...o], 0.165),
      n = line.length;
    ribbon(umber, line, 0.1, 4 * step, true);
    for (let i = 0; i < n; i++) {
      const a = line[i],
        b = line[(i + 1) % n],
        l = hypot(b[0] - a[0], b[1] - a[1]),
        m = max(1, Math.round(l / 0.11)),
        u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      for (let j = 0; j < m; j++) {
        const t = (l * (j + 0.5)) / m,
          x = a[0] + u[0] * t,
          y = a[1] + u[1] * t;
        shape(
          j % 2 ? rope : sail,
          [
            [-0.05, -0.034],
            [0.015, -0.034],
            [0.05, 0.034],
            [-0.015, 0.034],
          ].map(([q, r]) => [x + u[0] * q - u[1] * r, y + u[1] * q + u[0] * r]),
          5 * step,
        );
      }
    }
    for (const s of sides)
      for (const [x, y, a] of [
        [1.72, -2.1, 0.8],
        [1.5, 1.86, -0.8],
      ])
        local(s * x, y, 0, () => {
          // engraved waves
          for (let i = 0; i < 3; i++)
            ribbon(
              i ? jade : gilt,
              range(12, (j) => [(-0.34 + 0.06 * j) * s, 0.13 * i - 0.13 + 0.06 * sin(j * 1.15)]),
              (t) => 0.012 + 0.03 * sin(PI * t),
              5 * step,
            );
        });
    for (let i = 0; i < 16; i++)
      local(
        0,
        0,
        0,
        () => {
          const l = i % 4 ? (i % 2 ? 1.78 : 1.86) : 2.02;
          shape(
            i % 2 ? jade : gilt,
            [
              [-0.085, 1.6],
              [0, l],
              [0, 1.6],
            ],
            5 * step,
          );
          shape(
            i % 2 ? emerald : bronze,
            [
              [0, 1.6],
              [0, l],
              [0.085, 1.6],
            ],
            5 * step,
          );
        },
        { roll: (i * tau) / 16 },
      );
    k.seal(3, 1.62, 6 * step, {
      field: 0x174d4a,
      inner: 0x2f8a6c,
      lacquer: 0x1f7d5a,
      mark: 0xffe3a6,
      dark: 0x0c2a30,
      tick: gilt,
    });
  });
  k.carpet(6, 9.62, 13.5, 1.62, emerald, 2);
  k.carpet(6, 1.4, 3.42, 1.36, emerald, 2);
  flat(6, 0, 0, () => {
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 3; j++) {
        const x = (j - 1) * 0.34 + (i % 2) * 0.17 - 0.085,
          y = -10.05 - i * 0.47;
        ribbon(
          i % 2 ? jade : gilt,
          range(9, (q) => {
            const a = PI + (q * PI) / 8;
            return [x + 0.16 * cos(a), y + 0.17 * sin(a)];
          }),
          0.028,
          4 * step,
        );
      }
  });
  k.finish("Ochre dragon scale • captain's deck");

  // North wall. Heavy stern timbers frame a living storm.
  mirror(6, (s) => {
    block(teak, 3.8, -0.3, 1.72, 5.7, 0.42, 1.5, { bevel: 0.035 });
    block(bronze, 3.8, 0.03, 2.455, 5.7, 0.05, 0.06, { bevel: 0.015 });
    for (let i = 0; i < 6; i++)
      block(vary(cedar, 0.12), 3.8, 0.105, 1.12 + i * 0.23, 5.6, 0.03, 0.21, { bevel: 0.012 });
    block(walnut, 3.95, 0, 0.72, 5.6, 4.0, 0.7);
    for (const [x, w, h] of [
      [3.08, 0.8, 1.75],
      [5.24, 0.8, 1.75],
    ]) {
      cut(
        teak,
        k.archOutline(1.12, 3.9, w, h, { foot: 0.55 }).map(([u, y]) => [u + x, y]),
        1.34,
        0.26,
        0,
        { side: walnut },
      );
      for (let i = 0; i < 9; i++)
        for (const q of sides) {
          const y = 0.2 + i * 0.42;
          if (y < 3.8)
            panel(vary(i % 2 ? cedar : teak, 0.1), x + q * 0.99, y, 1.375, 0.23, 0.38, 0.05, 0.018);
        }
      shape(
        (u, y) => mix(storm, tint(0x8aa4d6, 0.9), smooth(3.0, 1.0, y) * 0.8 + 0.12 * sin(3 * u + y)),
        rect(x, 1.75, w * 2, 2.9),
        1.09,
      );
      for (let i = 0; i < 6; i++) {
        const cx = x + rand(-w, w),
          cy = rand(1.9, 2.5),
          r = rand(0.25, 0.42);
        for (let j = 0; j < 4; j++)
          disc(
            mix(storm, cloud, rand(0.2, 0.95)),
            r * rand(0.55, 0.9),
            1.095 + 0.004 * (i + j),
            max(x - w + 0.1, min(x + w - 0.1, cx + r * (j - 1.5) * 0.7)),
            cy + 0.09 * sin(j * 2),
            14,
            tint(storm, rand(0.8, 1.3)),
          );
      }
      const strike = [
        [x + 0.28 * s, 2.45],
        [x + 0.02, 1.98],
        [x + 0.2, 1.9],
        [x - 0.1, 1.42],
        [x + 0.05, 1.36],
        [x - 0.2, 0.95],
      ];
      ribbon(tint(0x86baff, 1.3), strike, (t) => 0.12 * (1 - t) + 0.03, 1.14);
      ribbon(bolt, strike, (t) => 0.055 * (1 - t) + 0.012, 1.145);
      ribbon(bolt, [strike[2], [x + 0.42, 1.62], [x + 0.5, 1.4]], (t) => 0.03 * (1 - t) + 0.006, 1.145);
      for (let j = 0; j < 3; j++) {
        const top = range(17, (i) => [
          x - w + (w * i) / 8,
          0.92 - 0.13 * j + 0.1 * sin(i * 1.3 + 2 * j) + 0.05 * sin(i * 2.9),
        ]);
        shape(
          (u, y) => mix([sea, abyss, sea][j], [swell, swell, foam][j], smooth(0.6, 1.05, y + 0.12 * j)),
          [[x + w, 0.45], ...[...top].reverse(), [x - w, 0.45]],
          1.15 + 0.02 * j,
        );
        ribbon(foam, top, 0.02, 1.156 + 0.02 * j);
      }
      mould(
        k.archPath(w, h, { foot: 0.55 }).map(([u, y]) => [u + x, y]),
        [
          [-0.05, 1.1, pitch],
          [-0.02, 1.33, copper],
          [0.04, 1.41, gilt],
          [0.09, 1.41, gold],
          [0.12, 1.35, umber],
          [0.15, 1.4, honey],
          [0.24, 1.4, cedar],
          [0.27, 1.33, walnut],
        ],
      );
      for (const u of [-0.27, 0.27]) panel(honey, x + u, 1.62, 1.23, 0.06, 2.2, 0.1, 0.018);
      for (const y of [1.14, 1.76]) panel(honey, x, y, 1.225, 1.6, 0.055, 0.1, 0.018);
      block(honey, x, 0.4, 1.42, 1.98, 0.15, 0.34, { bevel: 0.045 });
      for (let i = 0; i < 5; i++)
        kite(i % 2 ? emerald : gold, x + (i - 2) * 0.37, 0.33, 1.4, 0.13, 0.06, 0.03);
    }
    for (const x of [1.98, 4.16, 6.38]) {
      block(walnut, x, 0.1, 1.4, 0.46, 3.5, 0.46, { bevel: 0.06, corner: 0.1 });
      block(cedar, x, 0.1, 1.42, 0.58, 0.34, 0.56, { bevel: 0.05, corner: 0.1 });
      for (const y of [0.46, 1.7, 3.1]) {
        block(gold, x, y, 1.42, 0.53, 0.12, 0.52, { bevel: 0.03, corner: 0.1 });
        for (const u of [-0.14, 0.14]) orb(gilt, x + u, y + 0.06, 1.69, 0.035, 8);
      }
      for (let i = 0; i < 4; i++)
        petal(x, 2.62 - 0.26 * i, 1.63, half, 0.02 + 0.15, 0.1, 0.24, i % 2 ? emerald : jade, gilt, 0);
    }
    for (const [y, h, z, d, c0] of [
      [3.6, 0.16, 1.3, 1.0, cedar],
      [3.76, 0.07, 1.34, 1.08, gold],
      [3.83, 0.32, 1.34, 1.0, walnut],
      [4.15, 0.1, 1.4, 1.14, gilt],
      [4.25, 0.16, 1.42, 1.2, teak],
    ])
      block(c0, 3.4, y, z, 6.8, h, d, { bevel: 0.035 });
    for (let i = 0; i < 17; i++) {
      const x = 1.6 + i * 0.31;
      ribbon(
        i % 2 ? gold : jade,
        range(7, (q) => {
          const a = PI + (q * PI) / 6;
          return [x + 0.14 * cos(a), 4.1 + 0.22 * sin(a)];
        }),
        0.035,
        1.85,
      );
    }
  });
  k.finish("Stern timbers • storm windows");

  // Weathered sails belly out over the cornice and are lashed to one yard.
  mirror(6, (s) => {
    tube(
      (t) => mix(walnut, cedar, t * 0.5),
      [
        [1.5, 5.78, 1.75],
        [4, 5.88, 1.75],
        [6.95, 5.7, 1.75],
      ],
      (t) => 0.115 - 0.035 * t,
      { n: 14, m: 9 },
    );
    for (const x of [1.75, 2.9, 4.05, 5.2, 6.35]) {
      lathe(
        x,
        5.72,
        1.75,
        [
          [0.15, 0, rope],
          [0.17, 0.06, sail],
          [0.17, 0.16, rope],
          [0.15, 0.24, rope],
        ],
        12,
      );
    }
    for (const x of [4.05]) {
      tube(
        walnut,
        [
          [x, 4.3, 1.42],
          [x, 6.35, 1.42],
        ],
        0.1,
        { m: 9 },
      );
      lathe(
        x,
        6.3,
        1.42,
        [
          [0.16, 0, gold],
          [0.18, 0.08, gilt],
          [0.08, 0.16, gold],
          [0.12, 0.3, copper],
          [0, 0.5, gilt],
        ],
        10,
      );
    }
    for (const [x0, x1] of [
      [1.75, 4.02],
      [4.08, 6.35],
    ]) {
      // Bias the folds towards the lashings. The three woven chevrons
      // follow the same cloth all the way round the belly of the sail.
      const at = (u, t) => {
        const span = sin(PI * u),
          belly = span ** 0.7 * sin(PI * t);
        const pleat = cos(PI * (6 * u + 0.44 * t * s + x0)) + 0.38 * sin(11 * PI * u - 2 * t);
        const drop = 0.29 * max(0, 1 - 3.2 * abs(u - 0.5)) * sin(PI * t);
        const head = 5.84 - 0.016 * (lerp(x0, x1, u) - 4) ** 2;
        return [
          lerp(x0 + 0.06 * t, x1 - 0.06 * t, u),
          lerp(head, 4.42, t) + 0.16 * span * t * t - drop,
          1.77 + 0.16 * t + belly * (0.72 + 0.115 * pleat),
        ];
      };
      // Share positions along the seams, but keep crisp dye boundaries.
      const hems = [
        [0, 0.29, 4],
        [0.29, 0.336, 1, emerald],
        [0.336, 0.38, 1],
        [0.38, 0.42, 1, amber],
        [0.42, 0.46, 1],
        [0.46, 0.54, 1, emerald],
        [0.54, 1, 5],
      ];
      for (const [a, b, rows, dye] of hems)
        grid(
          22,
          rows,
          (u, v) => {
            const t = lerp(a, b, v);
            const weave = dye ?? mix(canvas, sail, 0.22 + 0.74 * sin(PI * u) * sin(PI * t));
            return [...at(u, t), tint(weave, 0.91 + 0.12 * cos(PI * (6 * u + 0.44 * t * s + x0)))];
          },
          { flip: true },
        );
      for (const u of [0.0, 1])
        tube(
          rope,
          range(7, (i) => at(u, i / 6)),
          0.032,
          { m: 5 },
        );
      tube(
        rope,
        range(9, (i) => at(i / 8, 1)),
        0.036,
        { m: 5 },
      );
      for (const u of [0, 1]) {
        const e = at(u, 1);
        tube(rope, [e, [e[0], 3.95, 1.95]], 0.022, { m: 5 });
        lathe(
          e[0],
          3.9,
          1.95,
          [
            [0.07, 0, umber],
            [0.08, 0.05, gilt],
            [0.05, 0.1, gold],
          ],
          8,
        );
      }
    }
  });
  k.finish("Storm sails and lashed yards");

  k.portal({
    stone: teak,
    dark: pitch,
    runner: emerald,
    glow: tint(0xf0a850, 1.25),
    treads: cedar,
    H: 3.05,
    W: 1.6,
  });
  mirror(6, (s) => {
    for (let i = 0; i < 6; i++)
      panel(vary(i % 2 ? cedar : teak, 0.1), 1.34, 0.28 + i * 0.48, 2.47, 0.44, 0.45, 0.06, 0.025);
    block(walnut, 0.8, 3.02, 1.9, 1.7, 0.18, 1.12, { bevel: 0.05 });
    block(gold, 0.8, 2.97, 2.44, 1.72, 0.07, 0.09, { bevel: 0.02 });
    // Bronze dragon prow: swan neck, wedge jaw, swept horns and scale mane.
    local(1.92, 0.1, 2.06, () => {
      const neck = [
        [0, 0, 0],
        [0.1, 0.75, 0.12],
        [-0.02, 1.5, -0.02],
        [-0.08, 2.2, 0.02],
        [-0.06, 2.74, 0.3],
        [-0.04, 2.8, 0.62],
      ];
      tube(
        (t) => mix(patina, bronze, smooth(0.05, 0.5, t)),
        neck,
        (t) => 0.3 - 0.13 * t,
        { n: 26, m: 12 },
      );
      const curve = new k.T.CatmullRomCurve3(neck.map((a) => new k.T.Vector3(...a)));
      for (let i = 0; i < 19; i++) {
        const p = curve.getPoint(0.04 + i * 0.045),
          r = 0.3 - 0.13 * (0.04 + i * 0.045); // belly plates and nape crest
        kite(i % 2 ? gilt : gold, p.x, p.y, p.z + r * 0.97, r * 0.62, 0.1, 0.035);
        for (const q of sides)
          petal(
            p.x + q * r * 0.8,
            p.y + 0.05,
            p.z + r * 0.3,
            q > 0 ? 0.3 : PI - 0.3,
            0.17,
            0.085,
            -0.1,
            i % 2 ? copper : patina,
            gilt,
            0,
          );
        if (i > 3)
          face(
            [umber, gold, bronze],
            [
              [p.x - 0.04, p.y - 0.1, p.z - r * 0.8],
              [p.x, p.y + 0.2, p.z - r - 0.24],
              [p.x + 0.04, p.y + 0.12, p.z - r * 0.8],
            ],
          );
      }
      local(
        -0.04,
        2.83,
        0.6,
        () => {
          lathe(
            0,
            0,
            0,
            [
              [0, -0.23, umber],
              [0.17, -0.16, bronze],
              [0.25, 0, gold],
              [0.2, 0.15, gilt],
              [0, 0.21, gilt],
            ],
            12,
            { scale: [1, 1, 1.15] },
          );
          const jaw = (y, h, l, w, c) => {
            for (const q of sides) {
              face(
                [c, tint(c, 1.15), c],
                [
                  [0, y + h, 0.05],
                  [0, y + h * 0.3, l],
                  [q * w, y, 0.1],
                ],
              );
              face(
                [tint(c, 0.6), tint(c, 0.7), tint(c, 0.6)],
                [
                  [q * w, y, 0.1],
                  [0, y + h * 0.3, l],
                  [0, y - 0.05, 0.1],
                ],
              );
              face(
                [c, c, c],
                [
                  [0, y + h, 0.05],
                  [q * w, y, 0.1],
                  [q * w, y, -0.12],
                ],
              );
            }
          };
          jaw(0.02, 0.17, 0.68, 0.24, gold);
          jaw(-0.17, 0.06, 0.55, 0.2, bronze);
          face(
            [red, blaze, ember],
            [
              [-0.13, -0.09, 0.12],
              [0.13, -0.09, 0.12],
              [0, -0.09, 0.5],
            ],
            [0, 1, 0],
          );
          for (const q of sides) {
            for (let i = 0; i < 4; i++)
              face(
                [bone, bone, sail],
                [
                  [q * (0.17 - 0.035 * i) - 0.025, 0.02, 0.2 + i * 0.1],
                  [q * (0.17 - 0.035 * i) + 0.025, 0.02, 0.2 + i * 0.1],
                  [q * (0.17 - 0.035 * i), -0.09, 0.22 + i * 0.1],
                ],
                [0, 0.2, 1],
              );
            kite(ember, q * 0.17, 0.1, 0.2, 0.05, 0.04, 0.03);
            orb(gilt, q * 0.06, 0.13, 0.55, 0.035, 6);
            tube(
              (t) => mix(bronze, gilt, t),
              [
                [q * 0.13, 0.12, -0.05],
                [q * 0.3, 0.36, -0.22],
                [q * 0.36, 0.62, -0.24],
                [q * 0.28, 0.84, -0.08],
              ],
              (t) => 0.075 * (1 - t) + 0.008,
              { n: 10 },
            );
            tube(
              (t) => mix(copper, gilt, t),
              [
                [q * 0.2, 0.02, -0.05],
                [q * 0.42, 0.08, -0.24],
                [q * 0.52, 0.24, -0.38],
              ],
              (t) => 0.055 * (1 - t) + 0.006,
              { n: 8 },
            );
            for (let i = 0; i < 3; i++)
              petal(
                q * 0.18,
                -0.02 - 0.07 * i,
                -0.04,
                q > 0 ? 0.75 + 0.25 * i : PI - 0.75 - 0.25 * i,
                0.36,
                0.08,
                0.06,
                patina,
                jade,
                0,
              );
          }
        },
        { pitch: 0.28 },
      );
      lathe(
        0,
        -0.02,
        0,
        [
          [0.46, 0, umber],
          [0.46, 0.1, bronze],
          [0.42, 0.14, gilt],
          [0.36, 0.2, gold],
          [0.34, 0.3, patina],
        ],
        16,
      );
    });
  });
  // Folded bronze fins. Each section gives height, left and right
  // edges, and depth at the rim. The chased ridge tapers with the blade.
  function fin(rows) {
    const sections = rows.map(([y, l, r, z]) => {
      const point = (u, d) => [lerp(l, r, u), y, z + (r - l) * d];
      return [
        point(0, 0),
        point(0.08, 0.055),
        point(0.58, 0.22),
        point(0.93, 0.05),
        point(1, 0),
        point(0.5, -0.14),
      ];
    });
    const colours = [
      [bronze, gold],
      [spruce, patina],
      [jade, spruce],
      [gilt, gold],
      [bronze, walnut],
      [walnut, bronze],
    ];
    for (let j = 1; j < sections.length; j++) {
      const a = sections[j - 1],
        b = sections[j];
      colours.forEach(([lo, hi], i) => {
        const next = (i + 1) % a.length;
        face([lo, hi, hi, lo], [a[i], a[next], b[next], b[i]]);
      });
    }
    face(umber, sections[0].slice().reverse());
    face(gilt, sections.at(-1));
  }

  // Fan the crest out from the axle behind the handles. The lower
  // blades bite into the cornice and the tallest pair frame the spoke.
  mirror(6, () => {
    fin([
      [4.06, 0.12, 0.87, 1.69],
      [4.82, 0.2, 0.94, 1.73],
      [5.42, 0.28, 0.73, 1.8],
      [6.03, 0.25, 0.45, 1.88],
      [6.42, 0.12, 0.145, 1.94],
    ]);
    fin([
      [4.03, 0.54, 1.24, 1.78],
      [4.82, 0.68, 1.41, 1.87],
      [5.28, 0.86, 1.44, 1.9],
      [5.72, 1.16, 1.53, 1.94],
      [6.08, 1.62, 1.65, 1.98],
    ]);
    fin([
      [3.79, 0.87, 1.43, 1.84],
      [4.33, 1.06, 1.8, 1.97],
      [4.68, 1.37, 1.94, 2.08],
      [5.08, 1.64, 1.68, 2.14],
    ]);
  });
  // The captain's wheel takes the place of the arena's rose window.
  local(6, 4.24, 2.18, () => {
    const hoop = (r, rows) =>
      mould(
        range(56, (i) => polar((i * tau) / 56, r)),
        rows,
        true,
      );
    cut(
      walnut,
      range(40, (i) => polar((i * tau) / 40, 0.52)),
      -0.12,
      1.1,
      0.02,
    );
    hoop(0.78, [
      [-0.02, -0.1, pitch],
      [0, 0.06, walnut],
      [0.03, 0.1, gilt],
      [0.07, 0.1, gold],
      [0.09, 0.06, umber],
      [0.11, 0.1, cedar],
      [0.24, 0.1, honey],
      [0.26, 0.06, umber],
      [0.28, 0.1, gold],
      [0.32, 0.1, gilt],
      [0.35, -0.04, walnut],
      [0.35, -0.12, pitch],
    ]);
    for (let i = 0; i < 8; i++)
      local(
        0,
        0,
        0,
        () => {
          local(0, 0, 0.0, () =>
            lathe(
              0,
              0,
              0,
              [
                [0.06, 0.3, gold],
                [0.075, 0.36, gilt],
                [0.05, 0.41, cedar],
                [0.085, 0.54, honey],
                [0.05, 0.66, cedar],
                [0.07, 0.72, gilt],
                [0.07, 0.8, gold],
              ],
              10,
            ),
          );
          local(0, 0, 0.02, () =>
            lathe(
              0,
              0,
              0,
              [
                [0.06, 1.08, gold],
                [0.08, 1.13, gilt],
                [0.05, 1.17, cedar],
                [0.09, 1.31, honey],
                [0.075, 1.42, cedar],
                [0.04, 1.48, gold],
                [0, 1.52, gilt],
              ],
              10,
            ),
          );
          kite(gilt, 0, 0.95, 0.102, 0.05, 0.09, 0.03);
          for (const q of sides) orb(gilt, q * 0.33, 0.89, 0.1, 0.026, 6);
        },
        { roll: (i * tau) / 8 },
      );
    hoop(0.36, [
      [-0.02, 0.02, umber],
      [0.0, 0.13, gilt],
      [0.05, 0.14, gold],
      [0.08, 0.02, bronze],
    ]);
    disc(0x174d4a, 0.37, 0.08, 0, 0, 32, 0x2a8266);
    k.insignia(3, 0.4, 0.092, 0x0c2a30, gilt);
  });
  k.finish("Bronze prows and captain's wheel");

  const coil = (x, y, z, r, c = rope, turns = 4) => {
    for (let j = 0; j < turns; j++)
      tube(
        (t) => (Math.floor(t * 26) % 2 ? c : tint(c, 0.78)),
        range(15, (i) => {
          const a = (i * tau) / 14;
          return [x + (r - 0.012 * j) * cos(a), y + 0.055 + j * 0.085, z + (r - 0.012 * j) * sin(a)];
        }),
        0.05,
        { n: 26, m: 5 },
      );
  };
  function barrel(x, y, z, r, h) {
    lathe(
      x,
      y,
      z,
      [
        [r * 0.82, 0, walnut],
        [r * 0.95, h * 0.2, teak],
        [r, h * 0.5, cedar],
        [r * 0.95, h * 0.8, teak],
        [r * 0.84, h, honey],
        [r * 0.74, h, umber],
        [r * 0.74, h - 0.04, cedar],
        [0, h - 0.04, honey],
      ],
      14,
    );
    for (const t of [0.14, 0.36, 0.64, 0.86])
      lathe(
        x,
        y + h * t,
        z,
        [
          [r * (0.83 + 0.19 * sin(PI * t)), -0.025, umber],
          [r * (0.86 + 0.19 * sin(PI * t)), 0, gold],
          [r * (0.83 + 0.19 * sin(PI * t)), 0.025, bronze],
        ],
        14,
      );
  }
  mirror(6, (s) => {
    k.cresset(3.08, 0.12, 1.98, flames, { lacquer: emerald, stone: teak, scale: 0.92 });
    barrel(5.0, 0.12, 1.82, 0.27, 0.66);
    barrel(5.95, 0.12, 1.78, 0.25, 0.6);
    coil(5.47, 0.13, 2.04, 0.24);
    block(cedar, 5.5, 0.13, 1.62, 0.42, 0.4, 0.34, { bevel: 0.04 });
    block(gold, 5.5, 0.28, 1.62, 0.45, 0.06, 0.37, { bevel: 0.02 });
    for (let i = 0; i < 3; i++)
      tube(
        (t) => mix(sail, amber, t > 0.9 ? 1 : 0),
        [
          [4.93 + i * 0.08, 0.6, 1.8],
          [4.86 + i * 0.13, 1.2 + 0.1 * i, 1.72],
        ],
        0.045,
        { m: 7 },
      );
  });
  k.finish("Harpoon-room fires and stores");

  // A sea serpent surfaces through both side wells. Its tallest loop is south.
  k.bay((s) => {
    flat(0, 0, 0, () => {});
    grid(
      12,
      30,
      (u, t) => {
        const x = lerp(4.75, 6.55, u),
          z = lerp(3.7, 8.35, t),
          w = sin(3.1 * z + 1.7 * x) * 0.5 + sin(5.3 * x - 2 * z) * 0.3;
        return [
          x,
          -0.27 + 0.075 * w,
          z,
          mix(mix(abyss, sea, 0.55 + 0.45 * w), foam, smooth(0.5, 0.8, w) * 0.55),
        ];
      },
      { flip: true },
    );
    k.curb([
      [-0.38, -0.36, pitch],
      [-0.38, 0.07, walnut],
      [-0.34, 0.12, bronze],
      [-0.29, 0.14, gilt],
      [-0.26, 0.1, umber],
      [-0.23, 0.14, cedar],
      [-0.06, 0.14, teak],
      [0, 0.06, walnut],
      [0, -0.02, pitch],
    ]);
    const loops = [
      [
        [5.25, -0.4, 4.35],
        [5.4, 0.1, 4.5],
        [5.62, 0.32, 4.75],
        [5.85, 0.05, 5.0],
        [5.95, -0.4, 5.12],
      ],
      [
        [6.05, -0.45, 5.3],
        [5.85, 0.45, 5.5],
        [5.55, 0.82, 5.85],
        [5.25, 0.4, 6.2],
        [5.12, -0.45, 6.35],
      ],
      [
        [5.2, -0.5, 6.75],
        [5.4, 0.75, 6.95],
        [5.75, 1.4, 7.25],
        [6.1, 0.7, 7.6],
        [6.25, -0.5, 7.75],
      ],
    ];
    loops.forEach((path, n) => {
      const r0 = [0.13, 0.2, 0.27][n],
        curve = new k.T.CatmullRomCurve3(path.map((a) => new k.T.Vector3(...a)));
      tube((t) => mix(spruce, emerald, 0.3 + 0.7 * sin(PI * t)), path, r0, { n: 26, m: 12 });
      const m = 14 + n * 5;
      for (let i = 1; i < m; i++) {
        const t = i / m,
          p = curve.getPoint(t),
          d = curve.getTangent(t),
          side = new k.T.Vector3(0, 1, 0).cross(d).normalize(),
          up = d.clone().cross(side).normalize();
        const at = (a, r, f = 0) => [
          p.x + side.x * r * sin(a) + up.x * r * cos(a) + d.x * f,
          p.y + side.y * r * sin(a) + up.y * r * cos(a) + d.y * f,
          p.z + side.z * r * sin(a) + up.z * r * cos(a) + d.z * f,
        ];
        for (let j = -3; j <= 3; j++) {
          const a = j * 0.52 + (i % 2) * 0.26,
            L = r0 * 0.5;
          face(
            [emerald, jade, i % 2 ? amber : jade, tint(jade, 1.1)],
            [
              at(a, r0 * 1.0, -L * 0.8),
              at(a + 0.27, r0 * 1.03, 0),
              at(a, r0 * 1.1, L),
              at(a - 0.27, r0 * 1.03, 0),
            ],
            at(a, 1).map((v, q) => v - [p.x, p.y, p.z][q]),
          );
        }
        face(
          [bronze, gilt, gold],
          [at(0, r0, -r0 * 0.4), at(0, r0 * 1.85, r0 * 0.5), at(0, r0, r0 * 0.4)],
          [side.x, side.y, side.z],
        );
      }
      for (const e of [path[0], path.at(-1)])
        flat(e[0], -0.2, e[2], () => {
          band(foam, r0 * 1.05, r0 * 1.45, 0, 0, tau, 18, swell);
          band(foam, r0 * 1.8, r0 * 1.9, 0, 0.4, 3.3, 12);
        });
    });
    for (const [x, z, h] of [
      [4.98, 5.1, 0.28],
      [6.2, 6.5, 0.75],
      [5.05, 7.6, 0.4],
      [5.5, 8.0, 0.55],
      [6.2, 4.45, 0.35],
    ])
      for (let i = 0; i < 3; i++)
        crystal(
          x + rand(-0.1, 0.1),
          -0.34,
          z + rand(-0.1, 0.1),
          rand(0.1, 0.16),
          h * rand(0.6, 1.1) + 0.15,
          pick([0x3a4560, 0x52607a, 0x2f3a55]),
          { n: 5, tip: 0x91a6b8 },
        );
  });
  k.finish("Storm wells • surfacing serpents");

  // Bone ribs rise from bronze rail shoes, curving out like an open hull.
  mirror(6, (s) => {
    block(walnut, 7.0, -1.2, 7.3, 0.86, 1.62, 12.6, { bevel: 0.05 });
    block(gold, 6.98, 0.37, 7.3, 0.92, 0.05, 12.55, { bevel: 0.015 });
    for (let i = 0; i < 9; i++)
      block(vary(i % 2 ? cedar : honey, 0.08), 7.0, 0.42, 1.7 + i * 1.4, 0.98, 0.1, 1.38, { bevel: 0.03 });
    for (let i = 0; i < 12; i++)
      local(
        6.55,
        0.14,
        1.55 + i * 1.04,
        () => {
          cut(teak, rect(0, 0, 0.86, 0.36, 0.08), 0.02, 0.03, 0.025);
          disc(gold, 0.13, 0.022, 0, 0, 14);
          disc(i % 2 ? emerald : clay, 0.095, 0.026, 0, 0, 14);
          kite(gilt, 0, 0, 0.028, 0.05, 0.06, 0.02);
        },
        { yaw: -half },
      );
    for (let i = 0; i < 6; i++) {
      const z = 1.75 + i * 2.2;
      lathe(
        7.0,
        0.5,
        z,
        [
          [0.34, 0, umber],
          [0.34, 0.1, gold],
          [0.27, 0.16, gilt],
          [0.25, 0.3, bronze],
          [0.28, 0.36, gilt],
          [0.22, 0.42, copper],
        ],
        12,
      );
      // Broad webbing from rail to rib, swept aft at the ends of the hull.
      const height = [2.22, 1.75, 1.38, 1.52, 1.94, 2.48][i];
      local(
        7.24,
        0.46,
        z,
        () => {
          fin([
            [0, -0.3, 0.73, 0.14],
            [0.34, -0.23, 0.82, 0.06],
            [0.55 * height, -0.15, 0.53, -0.12],
            [0.83 * height, -0.09, 0.26, -0.24],
            [height, -0.07, -0.04, -0.28],
          ]);
        },
        { yaw: -half },
      );
      const p = [
        [7.0, 0.8, z],
        [7.42, 1.5, z - 0.02],
        [7.55, 2.3, z - 0.06],
        [7.3, 3.05, z - 0.1],
        [6.85, 3.6, z - 0.12],
      ];
      tube(
        (t) => mix(0xc09a72, bone, smooth(0, 0.4, t)),
        p,
        (t) => 0.2 * (1 - 0.72 * t),
        { n: 16, m: 9 },
      );
      lathe(
        6.85,
        3.56,
        z - 0.12,
        [
          [0.09, -0.05, umber],
          [0.1, 0.02, gilt],
          [0.055, 0.1, gold],
          [0, 0.22, gilt],
        ],
        8,
      );
      for (const [x, y] of [
        [7.36, 1.36],
        [7.53, 2.16],
      ])
        lathe(
          x,
          y,
          z - 0.04,
          [
            [0.18, -0.05, umber],
            [0.22, -0.02, gilt],
            [0.22, 0.04, gold],
            [0.17, 0.08, umber],
          ],
          10,
        );
      if (i < 5) {
        tube(
          rope,
          [
            [7.4, 1.42, z],
            [7.3, 1.12, z + 1.1],
            [7.4, 1.42, z + 2.2],
          ],
          0.036,
          { n: 10, m: 5 },
        );
        // Lacquer shields hang between the ribs, facing into the hall.
        local(
          6.9,
          1.0,
          z + 1.1,
          () => {
            lathe(
              0,
              0,
              0,
              [
                [0.4, -0.05, umber],
                [0.42, 0, gold],
                [0.36, 0.04, gilt],
                [0.34, 0.03, i % 2 ? clay : emerald],
                [0.15, 0.1, i % 2 ? ochre : jade],
                [0.14, 0.12, gilt],
                [0, 0.2, gold],
              ],
              20,
            );
            for (let j = 0; j < 8; j++) {
              const a = (j * tau) / 8;
              orb(gilt, 0.39 * cos(a), 0.035, 0.39 * sin(a), 0.025, 5);
            }
          },
          { yaw: -half, pitch: 1.05 },
        );
      }
    }
  });
  k.finish("Sea-serpent ribs, shields and mooring rope");

  k.terrace({ stone: teak, dark: walnut, runner: emerald, bed: abyss });
  mirror(6, (s) => {
    grid(
      30,
      10,
      (u, t) => {
        const x = lerp(1.7, 6.42, u),
          z = lerp(11.7, 13.42, t),
          w = sin(2.6 * x + 2.4 * z) * 0.5 + sin(4.7 * z - 2 * x) * 0.35;
        return [
          x,
          -0.17 + 0.07 * w,
          z,
          mix(mix(abyss, sea, 0.55 + 0.45 * w), foam, smooth(0.5, 0.82, w) * 0.6),
        ];
      },
      { flip: true },
    );
    for (const [x, z, h] of [
      [2.35, 12.9, 0.36],
      [3.7, 12.2, 0.26],
      [5.95, 12.9, 0.5],
    ])
      for (let i = 0; i < 4; i++)
        crystal(
          x + rand(-0.16, 0.16),
          -0.25,
          z + rand(-0.12, 0.12),
          rand(0.1, 0.17),
          h * rand(0.6, 1.1) + 0.1,
          pick([0x3a4560, 0x52607a]),
          { n: 5, tip: 0x91a6b8 },
        );
    // A bronze anchor rests across the front well.
    local(4.55, 0.02, 12.62, () =>
      flat(0, 0, 0, () => {
        tube(
          gold,
          [
            [-0.62, 0.05, 0.06],
            [0.55, -0.02, 0.1],
          ],
          0.065,
          { m: 8 },
        );
        tube(
          bronze,
          [
            [-0.32, -0.24, 0.08],
            [-0.32, 0.32, 0.08],
          ],
          0.05,
          { m: 7 },
        );
        mould(
          range(16, (i) => polar((i * tau) / 16, 0.1, -0.74, 0.055)),
          [
            [-0.03, 0.02, umber],
            [0, 0.1, gilt],
            [0.04, 0.1, gold],
            [0.07, 0.02, umber],
          ],
          true,
        );
        tube(
          gold,
          range(9, (i) => polar(-1.15 + i * 0.29, 0.56, 0.02, -0.02).concat(0.1)),
          (t) => 0.075 * (1 - 0.4 * abs(2 * t - 1)),
          { n: 14, m: 8 },
        );
        for (const q of sides) {
          const [x, y] = polar(q * 1.15, 0.56, 0.02, -0.02);
          face(
            [gilt, gold, bronze],
            [
              [x - 0.2, y - q * 0.02, 0.12],
              [x + 0.12, y + q * 0.16, 0.12],
              [x + 0.1, y - q * 0.16, 0.12],
            ],
            [0, 0, 1],
          );
        }
      }),
    );
    coil(3.02, -0.02, 12.72, 0.24, rope, 3);
    lathe(
      3.02,
      -0.24,
      12.72,
      [
        [0.34, 0, walnut],
        [0.34, 0.2, teak],
        [0, 0.22, cedar],
      ],
      12,
    );
    for (const z of [11.72, 13.42]) {
      block(cedar, 1.68, 0, z, 0.42, 0.26, 0.42, { bevel: 0.05, corner: 0.1 });
      block(gold, 1.68, 0.26, z, 0.36, 0.04, 0.36, { bevel: 0.015, corner: 0.08 });
    }
    lathe(
      1.68,
      0.3,
      11.72,
      [
        [0.1, 0, bronze],
        [0.09, 0.14, gold],
        [0.17, 0.2, gilt],
        [0.17, 0.26, gold],
        [0, 0.3, gilt],
      ],
      12,
    );
    k.cresset(1.68, 0.28, 13.42, flames, { lacquer: emerald, stone: teak, scale: 0.52, fireHeight: 1.15 });
  });
  k.finish("Entrance • anchor well");
}
