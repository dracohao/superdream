// Devon Corporation • research and fossil restoration
import { devon, paint } from "./devon.mjs";

export const indoor = true;
export const name = "Devon Corporation 2F";
export const actors = { 1: 8, 2: 8, 3: 8, 4: 8, 5: 8, 6: 8 };

export default function research(brush) {
  const { map, random } = brush;
  const {
    at,
    top,
    slab,
    panel,
    rim,
    turn,
    drum,
    rod,
    orb,
    art,
    rect,
    arc,
    stroke,
    tint,
    leaf,
    windowBay,
    lamp,
    finish,
  } = devon(brush, 2);
  const {
    ink,
    deep,
    petrol,
    teal,
    jade,
    ice,
    mint,
    iron,
    steel,
    silver,
    white,
    brass,
    gold,
    straw,
    ivory,
    oak,
    honey,
    wine,
    red,
    coral,
    lemon,
  } = paint;
  const { cos, sin, PI } = Math;
  const tau = 2 * PI;
  const both = [-1, 1];

  function tube(c, r, ...nodes) {
    for (let i = 1; i < nodes.length; i++) rod(c, nodes[i - 1], nodes[i], r, 8);
    for (const p of nodes.slice(1, -1)) orb(c, ...p, r, r, r, 8);
  }
  // Inner and outer walls of an open bezel. The front lip is in XY.
  function bezel(outer, inner, depth, c, n) {
    for (let j = 0; j < n; j++)
      at(
        0,
        0,
        0,
        () => {
          for (const [r, tilt, color] of [
            [outer, -PI / 2, c],
            [inner, PI / 2, petrol],
          ])
            at(
              0,
              r * cos(PI / n),
              -depth / 2,
              () => rect(color, 0, 0, 0, 2 * r * sin(PI / n), depth),
              0,
              tilt,
            );
        },
        0,
        0,
        ((j + 0.5) * tau) / n,
      );
  }
  // Mineralised chambers of a coiled shell. Repeat the lab mural in
  // miniature in the activation ring at the fossil scientist's station.
  function ammonite(x, y, z, s) {
    at(x, y, z, () => {
      const spiral = [];
      for (let i = 0; i <= 43; i++) {
        const t = i / 43,
          a = t * PI * 3.81 - 0.91,
          r = s * (0.073 + 0.74 * t * t);
        const p = [cos(a) * r, sin(a) * r, 0],
          size = 0.032 * s + r * 0.349;
        spiral.push([p[0], p[1]]);
        orb(i % 3 ? oak : brass, ...p, size, size, size * 0.72, 8);
        if (i % 2 || i > 27)
          at(
            ...p,
            () => {
              orb(i > 30 ? straw : honey, 0, 0, 0.042 * s, size * 1.02, size * 0.412, size * 0.776, 8);
            },
            0,
            0,
            a - 0.157,
          );
      }
      stroke(straw, spiral, 0.026 * s, s * 0.249);
    });
  }
  // Porcelain-lined steel casements with a recessed transom.
  function labBay(x, w) {
    windowBay(x, 1.096, w);
    at(x, 1.84, 1.096, () => {
      slab(iron, 0, 0.92, 0.158, w + 0.148, 0.124, 0.264, 0.049);
      slab(silver, 0, 0.898, 0.248, w + 0.096, 0.073, 0.129, 0.031);
      for (const side of both) {
        const u = side * (w / 2 - 0.017);
        panel(steel, u, 0, 0.163, 0.114, 1.781, 0.117, 0.025);
        rect(white, u - side * 0.026, 0, 0.226, 0.039, 1.724);
        panel(petrol, u, -0.762, 0.216, 0.137, 0.227, 0.119, 0.029);
        rect(mint, u, -0.697, 0.28, 0.081, 0.033);
      }
      panel(petrol, 0, 0.495, 0.194, w - 0.093, 0.083, 0.083, 0.024);
      rect(ice, 0, 0.511, 0.24, w - 0.159, 0.019);
    });
  }
  labBay(4.68, 1.927);
  labBay(11.43, 1.903);
  labBay(16.632, 1.792);
  for (const u of [3.484, 5.906, 10.17, 12.527, 15.435]) lamp(u, 1.151);
  at(8.041, 1.834, 1.124, () => {
    panel(iron, 0, 0, 0, 3.75, 2.117, 0.174, 0.196);
    panel(silver, 0, 0, 0.104, 3.636, 2.012, 0.094, 0.145);
    panel(deep, 0, 0, 0.156, 3.51, 1.865, 0.052, 0.135);
    const screen = 0x277984;
    for (let j = 0; j < 11; j++) {
      const pts = [];
      for (let i = -12; i <= 12; i++) {
        const u = i * 0.135;
        pts.push([u, 0.144 * (j - 5) + 0.046 * sin(u * 4 + j * 0.5) + 0.053 * sin(j + u * 2)]);
      }
      stroke(screen, pts, 0.018, 0.189);
    }
    // Segmented lock ring around the fossil scan. Leave the inner
    // graduations and instrument traces visible behind the raised rim.
    at(0, 0, 0.185, () => {
      for (const side of both) {
        const x = side * 0.874;
        panel(iron, x, 0, 0.056, 0.228, 0.394, 0.136, 0.063);
        rect(gold, x, 0, 0.129, 0.116, 0.244, 0.034);
        arc(ink, x, 0, 0.136, 0.046);
      }
      at(0, 0, 0.078, () => bezel(0.954, 0.883, 0.084, steel, 48));
      arc(iron, 0, 0, 0.078, 0.954, 0.071, 0, tau, 48);
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2;
        arc(steel, 0, 0, 0.083, 0.963, 0.091, a + 0.041, a + 1.53, 12);
        arc(i < 2 ? white : silver, 0, 0, 0.09, 0.955, 0.029, a + 0.049, a + 1.52, 12);
        arc(teal, 0, 0, 0.096, 0.918, 0.036, a + 0.058, a + 1.51, 12);
        arc(mint, 0, 0, 0.101, 0.917, 0.031, a + 0.586, a + 0.984, 6);
      }
    });
    arc(ink, 0, 0, 0.193, 0.88);
    arc(mint, 0, 0, 0.196, 0.871, 0.028, 0, tau, 40);
    arc(teal, 0, 0, 0.2, 0.734, 0.016, 0, tau, 40);
    for (let i = 0; i < 36; i++)
      at(
        0,
        0,
        0.207,
        () => {
          rect(i % 3 ? steel : ice, 0, 0.796, 0, 0.016, i % 3 ? 0.045 : 0.099);
        },
        0,
        0,
        (i * tau) / 36,
      );
    ammonite(0.068, 0.106, 0.294, 0.685);
    for (const s of both) {
      const x = s * 1.252;
      for (let i = 0; i < 6; i++) {
        const w = 0.099 + 0.391 * random();
        rect(i === 2 ? lemon : mint, x - s * (0.258 - w / 2), 0.68 - i * 0.104, 0.2, w, 0.051);
      }
      for (let i = 0; i < 5; i++) {
        const h = 0.135 + random() * 0.332;
        rect(i === 3 ? coral : jade, x + (i - 2) * 0.107, -0.723 + h / 2, 0.201, 0.072, h);
      }
      rod(brass, [s * 1.734, -1.647, 0.167], [s * 1.734, -1.084, 0.167], 0.053);
      tube(gold, 0.035, [s * 1.734, -1.084, 0.167], [s * 1.734, -0.324, 0.167], [s * 1.955, -0.324, 0.167]);
    }
  });

  function bench(w, d) {
    for (const sx of both) {
      const x = sx * (w * 0.5 - 0.159);
      slab(iron, x, 0.071, 0, 0.221, 0.11, d - 0.059, 0.084);
      slab(silver, x, 0.352, 0, 0.137, 0.529, d - 0.194, 0.048);
      slab(steel, x, 0.269, 0, 0.145, 0.101, d - 0.187, 0.029);
    }
    slab(petrol, 0, 0.497, -0.167, w - 0.123, 0.286, 0.255, 0.066);
    slab(iron, 0, 0.608, 0, w - 0.064, 0.112, d - 0.051, 0.087);
    slab(mint, 0, 0.657, 0, w, 0.045, d, 0.106);
    slab(silver, 0, 0.713, 0, w, 0.095, d, 0.111);
    slab(0xc3d6db, 0, 0.761, 0, w - 0.083, 0.023, d - 0.094, 0.098);
    // Reflected window light across the brushed steel, clipped inside the lip.
    const u = w / 2 - 0.124,
      v = d / 2 - 0.092;
    top(0, 0.775, 0, () => {
      for (const [x, l, c] of [
        [-0.574, 0.18, 0xeff8e9],
        [-0.333, 0.047, white],
        [-0.124, 0.215, 0xa9c0ce],
        [0.224, 0.213, 0xf2faf1],
        [0.487, 0.056, white],
      ]) {
        const a = x * u,
          b = a - 0.324 * v;
        art(
          [c, 0xd7e4df, c, 0xc6d7d9],
          [
            [b, -v],
            [b + l, -v],
            [a + l, v],
            [a, v],
          ],
        );
      }
      for (const s of both) {
        rect(steel, s * u, 0, 0.003, 0.046, v * 1.81);
        for (const t of both) arc(iron, s * u, t * v * 0.836, 0.007, 0.018);
      }
    });
    panel(steel, 0.444, 0.558, d * 0.5 - 0.109, 0.711, 0.138, 0.158, 0.031);
    panel(ink, 0.439, 0.548, d * 0.5 - 0.02, 0.243, 0.036, 0.04, 0.01);
    panel(steel, -0.476, 0.554, d * 0.5 - 0.099, 0.581, 0.152, 0.142, 0.039);
    for (let i = 0; i < 6; i++) rect(ink, -0.661 + i * 0.074, 0.556, d * 0.5 - 0.022, 0.023, 0.079, 0.009);
  }
  // The upper halves of the desk sprites belong to the passable aisles.
  // Mark walkable stool tiles with inlaid circles at shoe level.
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const t = map.tile(x, z);
      if (t === 0x3a7)
        top(x, 0.006, z, () => {
          arc(wine, 0, 0, 0, 0.337);
          arc(honey, 0, 0, 0.003, 0.292, 0.036);
          arc(tint(red, 0.94), 0, 0, 0.003, 0.25);
          arc(coral, 0, 0, 0.006, 0.189, 0.021);
        });
      if (t === 0x39d) {
        turn(x, 0, z, [
          [0, 0.238],
          [0.051, 0.248, iron],
          [0.46, 0.317, steel],
          [0.494, 0.332, white],
          [0.529, 0.334, iron],
          [0.562, 0.31, silver],
          [0.566, 0.217, ink],
        ]);
        for (let j = 0; j < 3; j++)
          at(
            x + (random() - 0.5) * 0.22,
            0.59,
            z + (random() - 0.5) * 0.19,
            () => slab(ivory, 0, 0, 0, 0.127, 0.113, 0.106, 0.038),
            j,
            0.39,
            j * 0.25,
          );
      }
    }

  // Drafting island • a sectioned capture mechanism, exploded on blue
  // paper, and a working nav unit under a hinged inspection lens.
  at(2.5, 0, 4.5, () => {
    bench(1.951, 1.918);
    rim(brass, 0, 0.779, 0, 1.813, 1.776, 0.118, 0.03);
    top(
      -0.152,
      0.788,
      0.013,
      () => {
        rect(0x225178, 0, 0, 0, 1.153, 1.329, 0.023);
        rect(0x317ca0, 0, 0, 0.004, 1.092, 1.267);
        for (const x of [-0.394, 0.076]) {
          stroke(
            0x5db3c7,
            [
              [x, 0.572],
              [x, -0.441],
            ],
            0.012,
            0.008,
          );
          rect(ice, x, -0.504, 0.009, 0.156, 0.029);
        }
        for (const y of [-0.318, 0.177, 0.491]) rect(mint, 0, y, 0.009, 0.956, 0.012);
        for (const r of [0.321, 0.258, 0.091, 0.049]) arc(ice, -0.059, 0.13, 0.012, r, 0.016);
        stroke(
          ice,
          [
            [-0.381, 0.121],
            [-0.159, 0.121],
          ],
          0.041,
          0.016,
        );
        stroke(
          ice,
          [
            [0.013, 0.121],
            [0.268, 0.121],
          ],
          0.041,
          0.016,
        );
        arc(gold, 0.277, -0.334, 0.016, 0.103, 0.026);
        for (let i = 0; i < 3; i++) rect(ice, 0.341, -0.45 - 0.055 * i, 0.018, 0.245, 0.018);
      },
      -0.119,
    );
    for (let i = 0; i < 2; i++) {
      const x = 0.586 + i * 0.124;
      rod(ivory, [x, 0.855, -0.776], [x, 0.855, -0.084], 0.074, 10);
      rod(brass, [x, 0.855, -0.413], [x, 0.855, -0.362], 0.077, 10);
    }
    for (let i = 0; i < 3; i++)
      rod(
        [lemon, coral, iron][i],
        [-0.802 + i * 0.044, 0.801, 0.216],
        [-0.799 + i * 0.055, 0.801, 0.654 + i * 0.058],
        0.019,
        6,
      );
    at(
      0.495,
      0.777,
      0.419,
      () => {
        slab(ink, 0, 0.063, 0, 0.389, 0.121, 0.478, 0.12);
        slab(0x4d86da, 0, 0.119, 0, 0.355, 0.065, 0.453, 0.108);
        top(0, 0.155, 0, () => {
          rect(ink, 0, 0.043, 0, 0.267, 0.264, 0.054);
          rect(mint, 0, 0.043, 0.005, 0.236, 0.222, 0.039);
          arc(white, 0, 0.043, 0.009, 0.077, 0.014);
          art(
            red,
            [
              [-0.037, 0.017],
              [0.063, 0.113],
              [0.023, -0.009],
            ],
            0.012,
          );
          for (const x of [-0.078, 0, 0.078]) arc(x ? gold : coral, x, -0.132, 0.009, 0.029);
        });
      },
      -0.256,
    );
    drum(petrol, -0.684, 0.829, -0.665, 0.157, 0.102);
    tube(
      iron,
      0.039,
      [-0.684, 0.85, -0.665],
      [-0.669, 1.329, -0.644],
      [-0.514, 1.413, -0.191],
      [-0.337, 1.312, -0.021],
    );
    for (const p of [
      [-0.669, 1.329, -0.644],
      [-0.514, 1.413, -0.191],
    ])
      orb(gold, ...p, 0.066);
    // A deep brass lens barrel, open through to the drawing.
    top(-0.114, 1.354, -0.021, () => {
      bezel(0.251, 0.201, 0.083, brass, 24);
      arc(iron, 0, 0, -0.083, 0.251, 0.05);
      arc(petrol, 0, 0, 0, 0.251, 0.05);
      arc(gold, 0, 0, 0.005, 0.244, 0.022);
      arc(white, 0, 0, 0.009, 0.218, 0.021, 0.848, 2.286);
    });
  });

  function terminal(accent, index) {
    at(-0.452, 0.775, -0.066, () => {
      slab(iron, 0, 0.034, -0.071, 0.585, 0.067, 0.302, 0.044);
      slab(steel, 0, 0.17, -0.113, 0.213, 0.24, 0.143, 0.049);
      at(
        0,
        0.331,
        -0.082,
        () => {
          panel(steel, 0, 0, -0.051, 0.652, 0.422, 0.229, 0.101);
          panel(silver, 0, 0, 0.062, 0.709, 0.497, 0.129, 0.091);
          panel(ink, 0, 0.017, 0.123, 0.587, 0.341, 0.051, 0.064);
          rect(deep, 0, 0.017, 0.152, 0.538, 0.294, 0.046);
          rect(accent, 0, 0.214, 0.131, 0.371, 0.036, 0.014);
          art(
            [0x477888, 0x345972, deep],
            [
              [0.013, 0.155],
              [0.209, 0.155],
              [0.209, -0.055],
            ],
            0.155,
          );
          const wave = [];
          for (let i = 0; i <= 24; i++)
            wave.push([
              -0.233 + i * 0.0194,
              0.016 + 0.077 * sin(i * (0.553 + index * 0.087)) * cos(i * 0.29),
            ]);
          stroke(accent, wave, 0.017, 0.158);
          for (let i = 0; i < 3; i++)
            rect(i === 2 ? gold : mint, -0.191 + i * 0.08, 0.124, 0.158, 0.061, 0.017);
          rect(steel, 0, -0.092, 0.157, 0.443, 0.012);
          rect(accent, 0.215, -0.187, 0.138, 0.081, 0.026);
          for (let i = 0; i < 3; i++) rect(iron, -0.221 + 0.033 * i, -0.187, 0.139, 0.016, 0.041);
        },
        0,
        -0.302,
      );
      slab(iron, 0, 0.034, 0.286, 0.619, 0.063, 0.236, 0.042);
      top(0, 0.072, 0.285, () => {
        for (let i = 0; i < 7; i++)
          for (let j = 0; j < 2; j++)
            rect(i === 6 ? accent : silver, (i - 3) * 0.075, 0.063 - 0.063 * j, 0, 0.063, 0.047);
        rect(white, 0, -0.064, 0, 0.256, 0.035);
      });
      orb(steel, 0.397, 0.047, 0.279, 0.066, 0.051, 0.098);
    });
  }

  // Left to right, the upper row covers language, dreams and Match Call.
  function voice() {
    drum(iron, 0, 0.041, 0, 0.223, 0.071);
    drum(gold, 0, 0.081, 0, 0.175, 0.037);
    rod(steel, [0, 0.092, 0], [0, 0.26, 0], 0.05);
    tube(brass, 0.025, [-0.17, 0.39, 0], [-0.17, 0.231, 0], [0.17, 0.231, 0], [0.17, 0.39, 0]);
    orb(petrol, 0, 0.432, 0, 0.142, 0.21, 0.132, 14);
    // Curved grille follows the capsule, with a brass crown over the yoke.
    for (let i = -2; i <= 2; i++) {
      const y = 0.433 + i * 0.048,
        z = 0.132 * Math.sqrt(1 - ((y - 0.432) / 0.21) ** 2);
      for (const side of both) rod(mint, [0, y, z + 0.005], [side * 0.094, y, z - 0.032], 0.012, 6);
    }
    rod(gold, [0, 0.272, 0.089], [0, 0.589, 0.098], 0.017);
    turn(
      0,
      0.601,
      0,
      [
        [0, 0.082],
        [0.021, 0.078, brass],
        [0.044, 0.052, gold],
      ],
      10,
    );
    for (const x of both) orb(gold, x * 0.17, 0.393, 0, 0.047);
    tube(ink, 0.016, [0, 0.085, -0.145], [-0.172, 0.052, -0.27], [-0.482, 0.074, -0.255]);
  }
  function dream() {
    turn(0, 0, 0, [
      [0, 0.298],
      [0.059, 0.302, iron],
      [0.093, 0.29, 0xc999ff],
      [0.119, 0.248, silver],
    ]);
    orb(0x6454ae, 0, 0.288, 0, 0.185, 0.193, 0.185, 16);
    orb(0xe6b2ff, -0.048, 0.361, 0.131, 0.081, 0.082, 0.06);
    for (const s of both)
      at(
        0,
        0.338,
        0,
        () => {
          arc(s === 1 ? gold : ice, 0, 0, 0, 0.312, 0.022, 0, tau, 32);
          orb(straw, 0, 0.306, 0, 0.057);
        },
        s * 0.774,
        -0.345,
        s * 0.648,
      );
    orb(ice, 0.153, 0.536, 0.068, 0.041);
  }
  function aerial() {
    slab(deep, 0, 0.067, 0, 0.493, 0.137, 0.468, 0.113);
    slab(silver, 0, 0.137, 0, 0.45, 0.062, 0.433, 0.085);
    for (let i = 0; i < 4; i++) rect(i === 2 ? lemon : mint, -0.136 + i * 0.069, 0.078, 0.238, 0.043, 0.049);
    rod(iron, [0, 0.153, 0], [0, 0.308, 0], 0.055);
    at(
      0,
      0.317,
      0,
      () => {
        turn(
          0,
          0,
          0,
          [
            [0, 0.049],
            [0.042, 0.151, steel],
            [0.144, 0.269, silver],
            [0.164, 0.269, gold],
            [0.157, 0.238, white],
            [0.066, 0.116, silver],
            [0.051, 0.042, steel],
          ],
          18,
        );
        rod(brass, [0, 0.053, 0], [0, 0.29, 0], 0.023);
        orb(coral, 0, 0.294, 0, 0.055);
      },
      0.478,
      0.615,
    );
    tube(ink, 0.018, [-0.213, 0.063, -0.115], [-0.38, 0.032, -0.224], [-0.608, 0.071, -0.255]);
  }

  function cultures() {
    slab(petrol, 0, 0.061, 0, 0.607, 0.125, 0.563, 0.08);
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.191,
        h = (i + 2) * 0.107 + 0.176;
      turn(
        x,
        0.122,
        -0.038,
        [
          [0, 0.069],
          [h * 0.8, 0.073, [jade, 0x42b9df, coral][i + 1]],
          [h * 0.84, 0.071, ice],
          [h, 0.069, steel],
          [h + 0.041, 0.081, ivory],
        ],
        10,
      );
      rect(ice, x - 0.025, 0.19 + h * 0.35, 0.035, 0.014, h * 0.53);
    }
    for (let i = 0; i < 2; i++) {
      const x = 0.237 - i * 0.474;
      rod(steel, [x, 0.107, 0.097], [x, 0.372, 0.097], 0.018);
      leaf(jade, x, 0.362, 0.094, i ? -0.917 : 1.195, 0.135, 0.082, 0.048, 0.07);
    }
    rod(gold, [-0.268, 0.326, 0.099], [0.268, 0.326, 0.099], 0.022);
  }
  function microscope() {
    slab(iron, 0, 0.041, 0, 0.436, 0.084, 0.54, 0.089);
    tube(silver, 0.061, [0, 0.069, -0.14], [0, 0.341, -0.172], [0, 0.474, -0.073], [0, 0.474, 0.034]);
    for (const s of both) rod(ink, [s * 0.046, 0.32, -0.163], [s * 0.117, 0.32, -0.163], 0.047);
    slab(petrol, 0, 0.183, 0.048, 0.369, 0.042, 0.264, 0.052);
    drum(mint, 0, 0.21, 0.055, 0.067, 0.023);
    at(
      0,
      0.43,
      0.058,
      () => {
        turn(
          0,
          0,
          0,
          [
            [-0.156, 0.048],
            [-0.074, 0.052, iron],
            [-0.038, 0.083, gold],
            [0.128, 0.073, ivory],
            [0.156, 0.048, steel],
            [0.216, 0.049, ink],
            [0.234, 0.071, teal],
          ],
          12,
        );
      },
      -0.357,
      0.216,
    );
    for (const p of [
      [-0.26, 0.051, -0.023],
      [0.28, 0.043, 0.13],
    ])
      drum(steel, ...p, 0.069, 0.078);
  }
  function revival() {
    // The specimen sits inside inclined steel gimbals. Keep the highest
    // point on the south half of the bench, away from the passage at z=6.
    slab(deep, 0, 0.066, 0, 0.817, 0.132, 0.711, 0.149);
    slab(gold, 0, 0.141, 0, 0.786, 0.04, 0.679, 0.129);
    slab(steel, 0, 0.182, 0, 0.781, 0.067, 0.666, 0.162);
    for (const s of both) {
      const x = s * 0.293;
      turn(
        x,
        0.202,
        -0.148,
        [
          [0, 0.085],
          [0.061, 0.091, iron],
          [0.357, 0.075, teal],
          [0.39, 0.082, mint],
          [0.451, 0.081, silver],
        ],
        10,
      );
      tube(
        s === 1 ? coral : mint,
        0.023,
        [x, 0.635, -0.148],
        [x, 0.696, -0.185],
        [s * 0.17, 0.71, -0.185],
        [s * 0.141, 0.621, -0.135],
      );
      for (let i = 0; i < 3; i++) rect(mint, x, 0.302 + 0.092 * i, -0.071, 0.062, 0.025);
    }
    at(
      0,
      0.426,
      0.037,
      () => {
        turn(
          0,
          0,
          0,
          [
            [-0.071, 0.288],
            [-0.041, 0.323, ink],
            [0.037, 0.319, steel],
            [0.071, 0.293, white],
            [0.084, 0.261, teal],
            [0.085, 0.23, deep],
          ],
          24,
        );
        for (const side of both) {
          rod(iron, [side * 0.282, 0, 0], [side * 0.368, 0, 0], 0.081, 10);
          rod(gold, [side * 0.349, 0, 0], [side * 0.381, 0, 0], 0.067, 10);
        }
        top(0, 0.092, 0, () => {
          for (let i = 0; i < 12; i++)
            arc(i % 3 ? ice : gold, 0, 0, 0, 0.29, 0.034, (i * PI) / 6, (i * PI) / 6 + 0.355, 5);
          arc(petrol, 0, 0, 0.003, 0.213);
          ammonite(0.017, 0.021, 0.031, 0.189);
        });
      },
      0,
      0.868,
    );
    for (let i = 0; i < 4; i++) rect(i ? mint : coral, -0.235 + i * 0.083, 0.078, 0.359, 0.057, 0.049);
    rect(gold, 0.163, 0.078, 0.359, 0.149, 0.028);
  }
  const projects = [voice, dream, aerial, cultures, microscope, revival];
  const traces = [mint, 0xe3a1ff, lemon, 0xa9f16d, ice, coral];
  for (let i = 0; i < projects.length; i++) {
    const x = 6.5 + 4 * (i % 3),
      z = i < 3 ? 4 : 7;
    at(x, 0, z, () => {
      bench(1.953, 0.946);
      terminal(traces[i], i);
      top(0.461, 0.781, 0.004, () => {
        rect(iron, 0, 0, 0, 0.811, 0.672, 0.144);
        rect(traces[i], 0, 0, 0.004, 0.76, 0.621, 0.12);
        rect(steel, 0, 0, 0.008, 0.729, 0.587, 0.108);
      });
      at(0.461, 0.79, 0.004, projects[i]);
      for (const s of both) {
        panel(iron, s * 0.863, 0.621, 0.454, 0.119, 0.076, 0.045, 0.017);
        rect(traces[i], s * 0.863, 0.624, 0.48, 0.069, 0.026);
      }
    });
  }
  finish();
}
