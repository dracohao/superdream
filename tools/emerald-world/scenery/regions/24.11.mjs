import { aside } from "../ledgeLand.mjs";
// Petalburg Woods • Route 104
export const name = "Petalburg Woods";

// Only people use the town rigs. The two Cut events and four pickups have
// flags of their own and must not leave permanent people on the trail.
export const actors = { 3: 2, 4: 8, 8: 3, 9: 3, 10: 3, 11: 3, 13: 1 };

export default function woods({ T, root, map, random, tree, path, sign, flower }) {
  const { sin, cos, PI, floor, hypot, abs, round, min, max } = Math;
  const tau = PI * 2;
  const between = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const angle = () => random() * tau;
  const tile = (x, z) => map.tile(round(x), round(z));
  // The two grass metatiles under the south edge of a crown also roll encounters.
  const tall = (id) => id === 0xd || id === 0x1c6 || id === 0x1c7;
  const timber = (x, z) => map.solid(round(x), round(z)) && tile(x, z) >= 0x1c6 && tile(x, z) < 0x200;
  const jumper = (id) => id === 0x87 || id === 0xd5 || id === 0xd6;

  // Keep detail local to the compiler's five-tile culling cells. All the
  // pigments below are sRGB swatches, all shading is applied in linear space.
  const cells = new Map(),
    pigment = new Map();
  let pos, rgb, indices;
  function cell(x, z) {
    const key = floor((x + 0.5) / 5) + 32 * floor((z + 0.5) / 5);
    if (!cells.has(key)) cells.set(key, [[], [], []]);
    const patch = cells.get(key);
    pos = patch[0];
    rgb = patch[1];
    indices = patch[2];
  }
  function point(x, y, z, hex, l = 1) {
    if (!pigment.has(hex)) pigment.set(hex, new T.Color(hex));
    const c = pigment.get(hex);
    rgb.push(c.r * l, c.g * l, c.b * l);
    return pos.push(x, y, z) / 3 - 1;
  }
  function join(a, b, n) {
    for (let i = 0; i < n; ++i) {
      const j = (i + 1) % n;
      indices.push(a + i, b + i, b + j, a + i, b + j, a + j);
    }
  }
  function cap(a, n, center) {
    for (let i = 0; i < n; ++i) indices.push(a + i, center, a + ((i + 1) % n));
  }

  // Irregular sections of fieldstone, buried shingle and moss hummocks.
  // Rotate the long axis separately from the tilt of the crown.
  function stone(x, y, z, w, h, d, c, moss = c, turn = 0, n = 8) {
    const p = angle(),
      a = cos(turn),
      b = sin(turn),
      tilt = between(-0.2, 0.2);
    const start = pos.length / 3;
    const layers =
      h < 0.09
        ? [
            [1, 0, 0.64],
            [0.73, 0.83, 1],
          ]
        : [
            [0.89, -0.36, 0.42],
            [1, 0.27, 0.69],
            [0.86, 0.72, 0.84],
            [0.54, 0.94, 1],
          ];
    for (const [r, t, light] of layers) {
      const k = pos.length / 3;
      for (let i = 0; i < n; ++i) {
        const q = (tau * i) / n;
        const lobe = sin(3 * q + p) + 0.54 * sin(5 * q - p);
        const R = r * (1 + 0.094 * lobe);
        const u = w * (R * cos(q) + t * 0.09),
          v = d * R * sin(q);
        const lift = t + r * (0.051 * lobe + tilt * cos(q));
        const hue = t > 0.8 || (t > 0.6 && lobe > 0.24) ? moss : c;
        point(x + u * a - v * b, y + h * lift, z + v * a + u * b, hue, light + 0.08 * lobe);
      }
      if (k > start) join(k - n, k, n);
    }
    cap(pos.length / 3 - n, n, point(x, y + h, z, moss, 1.06));
  }

  // Swept stalks and roots. Parallel transport keeps the ribs continuous
  // where a root dives back into the bank.
  function branch(nodes, c, n = 6, bark = false) {
    let side = new T.Vector3(1, 0, 0);
    nodes.forEach(([x, y, z, r], i) => {
      const a = nodes[max(0, i - 1)],
        b = nodes[min(nodes.length - 1, i + 1)];
      const axis = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (abs(axis.dot(side)) > 0.98) side.set(0, 0, 1);
      const across = side.cross(axis).normalize();
      side = axis.clone().cross(across);
      const k = pos.length / 3;
      for (let j = 0; j < n; ++j) {
        const q = (tau * j) / n,
          u = r * cos(q),
          v = r * sin(q);
        point(
          x + side.x * u + across.x * v,
          y + side.y * u + across.y * v,
          z + side.z * u + across.z * v,
          bark ? [0x754033, 0x693734, 0x4d3032, 0x924832, 0xd28c51, 0x995536][j] : c,
          0.76 + 0.19 * cos(q * 3) + (0.15 * i) / (nodes.length - 1),
        );
      }
      if (i) join(k - n, k, n);
      if (i === nodes.length - 1) cap(k, n, point(x, y, z, c));
    });
  }

  // Cupped lance leaves with a bright folded midrib. A shorter five-vertex
  // version gives the encounter grass a dark foot and a wind-combed tip.
  function leaf(x, y, z, q, r, h, w, arch, c, tip) {
    const a = cos(q),
      b = sin(q);
    if (y > 0.19 && timber(x, z) && !timber(x + a * r, z + b * r)) {
      r *= 0.64;
      w *= 0.84;
    }
    const P = (t, u, v, color, l) =>
      point(x + a * t * r + b * w * u, y + t * h + v, z + b * t * r - a * w * u, color, l);
    const k = P(0, 0, 0, c, 0.38);
    P(0.39, -1, arch, c, 0.74);
    P(0.42, 0, arch + w * 0.44, c, 1.18);
    P(0.39, 1, arch, c, 0.9);
    P(0.76, -0.68, 0.72 * arch, c, 0.94);
    P(0.8, 0, 0.65 * arch + w * 0.23, tip, 0.95);
    P(0.76, 0.68, 0.72 * arch, c, 1.05);
    P(1, 0, 0, tip, 1.09);
    indices.push(
      k,
      k + 1,
      k + 2,
      k,
      k + 2,
      k + 3,
      k + 1,
      k + 4,
      k + 2,
      k + 2,
      k + 4,
      k + 5,
      k + 2,
      k + 5,
      k + 3,
      k + 3,
      k + 5,
      k + 6,
      k + 4,
      k + 7,
      k + 5,
      k + 5,
      k + 7,
      k + 6,
    );
  }
  function tuft(x, y, z, size, c, tips, count) {
    const p = angle();
    for (let i = 0; i < count; ++i) {
      const q = p + 2.4 * i,
        a = cos(q),
        b = sin(q);
      const h = size * between(0.63, 1.26),
        r = h * between(0.34, 0.85);
      let u = r * a + h * 0.19,
        v = r * b - 0.1 * h;
      if (size > 0.24 && !tall(tile(x + u, z + v))) {
        u *= 0.48;
        v *= 0.48;
      }
      const w = h * between(0.087, 0.17);
      const k = point(x - w * b, y, z + w * a, 0x185443, 0.72);
      point(x + w * b, y, z - w * a, 0x185443, 0.72);
      point(x + 0.32 * u - 0.72 * w * b, y + 0.68 * h, z + 0.32 * v + 0.72 * w * a, c, 0.9);
      point(x + 0.32 * u + 0.72 * w * b, y + 0.68 * h, z + 0.32 * v - 0.72 * w * a, c);
      point(x + u, y + h, z + v, tips, 1.07);
      indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3, k + 2, k + 4, k + 3);
    }
  }
  function rosette(x, y, z, s, c, tip, count = 9) {
    const p = angle();
    for (let i = 0; i < count; ++i) {
      const t = i / count,
        l = s * between(0.83, 1.12);
      leaf(
        x,
        y,
        z,
        p + i * 2.4,
        l * (1 - 0.64 * t),
        l * (0.13 + 0.89 * t),
        l * between(0.14, 0.25),
        l * (0.21 - 0.15 * t),
        c,
        tip,
      );
    }
  }

  // Chanterelles and tiers of bracket fungi. The cream gills turn out
  // under the orange rim and the bowl darkens towards its centre.
  function mushroom(x, y, z, r, c, shelf = false) {
    const p = angle(),
      n = 9,
      h = shelf ? 0.18 : 1.32;
    const rings = [
      [0.24, -0.28, 0x96714d],
      [0.19, h * 0.72, 0xffdda0],
      [0.53, h, 0xffd484],
      [1, h + 0.26, 0xffe395],
      [0.96, h + 0.42, c],
      [0.63, h + 0.53, c],
      [0.28, h + 0.48, c],
    ];
    for (let j = shelf ? 2 : 0; j < rings.length; ++j) {
      const [w, t, hue] = rings[j],
        k = pos.length / 3;
      for (let i = 0; i < n; ++i) {
        const a = (tau * i) / n,
          wave = sin(3 * a + p) + 0.7 * sin(2 * a - p);
        const R = r * w * (1 + 0.088 * wave);
        point(
          x + cos(a) * R + 0.13 * r * t,
          y + r * t + R * (0.14 * cos(a + p) + 0.083 * wave),
          z + sin(a) * R,
          hue,
          0.72 + 0.27 * w + 0.12 * wave,
        );
      }
      if (j > (shelf ? 2 : 0)) join(k - n, k, n);
    }
    cap(pos.length / 3 - n, n, point(x + 0.15 * r, y + r * (h + 0.32), z, 0xae4722));
  }
  function caps(x, y, z, s) {
    const c = pick([0xf17738, 0xf9b037, 0xe6522f]);
    mushroom(x, y, z, 0.174 * s, c);
    mushroom(x - 0.225 * s, y, z + 0.12 * s, 0.122 * s, c);
    mushroom(x + 0.21 * s, y, z + 0.173 * s, 0.087 * s, 0xffb436);
  }

  function fern(x, y, z, s) {
    const p = angle();
    for (let j = 0; j < 6; ++j) {
      const q = p + j * 2.4,
        a = cos(q),
        b = sin(q),
        r = s * between(0.74, 1);
      const spine = (t) => [
        x + a * r * t,
        y + r * (0.17 * t + 1.68 * t * (1 - t)),
        z + b * r * t,
        r * (0.017 - 0.01 * t),
      ];
      branch([0, 0.24, 0.5, 0.76, 1].map(spine), 0xa8c444, 4);
      for (let i = 1; i <= 6; ++i) {
        const t = i * 0.136,
          [u, v, w] = spine(t);
        const d = r * (0.23 - 0.1 * t + 0.06 * sin(5 * t));
        for (const side of [-1, 1]) {
          leaf(
            u,
            v - 0.012,
            w,
            q + side * (1.21 - 0.53 * t),
            d,
            d * (0.64 - 1.38 * t),
            0.246 * d,
            0.18 * d,
            j % 2 ? 0x529e52 : 0x80b634,
            0xd4e858,
          );
        }
      }
    }
  }

  // Fluted, broken snags and fallen nurse logs share their bark profile.
  // End grain is built into the cross section, following the split edge.
  function deadwood(x, z, r, length, q = null) {
    cell(x, z);
    const upright = q === null,
      a = cos(q),
      b = sin(q),
      p = angle(),
      n = 18;
    const at = (d, u, v) =>
      upright
        ? [x + u + 0.08 * d, d, z + v]
        : [x + a * d - b * u, r * 0.69 + v - 0.074 * d + 0.091 * sin(d * 2), z + b * d + a * u];
    const rings = [
      [upright ? 1.45 : 0.93, -0.07, 0x533334],
      [1.06, 0.17, 0x6f4438],
      [0.93, 0.56, 0x855138],
      [0.99, 0.94, 0x96593a],
      [0.92, 1, 0x653635],
      [0.81, 1, 0xf1b666],
      [0.68, 0.989, 0xe19a56],
      [0.61, 0.984, 0xab6037],
      [0.55, 0.98, 0xf4b86a],
      [0.36, 0.979, 0xd18a4e],
      [0.31, 0.977, 0xaa5736],
      [0.25, 0.976, 0xe7a45f],
    ];
    rings.forEach(([radius, t, c], j) => {
      const k = pos.length / 3;
      for (let i = 0; i < n; ++i) {
        const theta = (tau * i) / n,
          flute = sin(theta * 7 + p) + 0.34 * sin(theta * 4 - p);
        const w = r * radius * (1 + 0.094 * flute);
        const edge = 0.11 * sin(3 * theta + p) + (i === 1 || i === 11 ? 0.32 : 0);
        const d = t * length + r * edge * radius * min(1, t ** 6);
        const end = j >= 5,
          moss = !upright && sin(theta) > 0.49 && j < 4;
        const col = end && (i === 7 || (i === 14 && radius > 0.51)) ? 0x693e31 : moss ? 0x8cae40 : c;
        point(
          ...at(d, w * cos(theta), w * sin(theta)),
          col,
          end ? 1 : 0.83 + 0.35 * flute + 0.12 * sin(5 * theta + t * 2),
        );
      }
      if (j) join(k - n, k, n);
      else if (!upright) {
        const core = point(...at(-0.07 * length, 0, 0), 0xb37741);
        for (let i = 0; i < n; ++i) indices.push(k + i, k + ((i + 1) % n), core);
      }
    });
    cap(pos.length / 3 - n, n, point(...at(0.973 * length, -0.06 * r, 0), 0x9c5034));
    if (upright) {
      for (let j = 0; j < 6; ++j) {
        const t = p + j * 1.047,
          u = cos(t) * r,
          v = sin(t) * r;
        branch(
          [
            [x + 0.62 * u, 0.53 * length, z + 0.62 * v, 0.24 * r],
            [x + 1.16 * u, 0.4 * r, z + 1.16 * v, 0.32 * r],
            [x + 1.7 * u, 0.1 * r, z + 1.62 * v, 0.19 * r],
            [x + 2.13 * u, -0.052, z + 1.9 * v, 0.06 * r],
          ],
          0x734537,
          6,
          true,
        );
      }
    }
    for (let j = 0; j < 4; ++j) {
      const t = 0.42 + j * 0.117;
      const side = upright ? j * 0.4 + 0.52 : a > 0 ? 0.37 : PI - 0.37;
      const [u, v, w] = at(length * t, r * 0.95 * cos(side), r * 0.95 * sin(side));
      mushroom(u, v, w, r * (j === 1 ? 0.56 : 0.34), j % 2 ? 0xd95b2c : 0xe48b32, true);
    }
    for (let j = 0; j < 6; ++j) {
      const [u, v, w] = upright
        ? at(length * 0.83, -r * 0.76, (random() - 0.5) * r)
        : at(length * (0.15 + 0.122 * j), r * between(-0.4, 0.4), r * 0.86);
      stone(u, v, w, r * 0.4, r * 0.34, r * 0.36, 0x497543, 0x9cb541);
      if (j % 2) rosette(u, v + 0.21 * r, w, r * 0.67, 0x80aa29, 0xe0d94f, 6);
    }
  }

  // Worn edges follow the same bends as the soil brush. Scuff marks stop
  // at the grass and the foot of each one-way drop.
  const lanes = [];
  function trail(width, nodes) {
    path(nodes, width);
    for (let j = 1; j < nodes.length; ++j) {
      const [x, z] = nodes[j - 1],
        dx = nodes[j][0] - x,
        dz = nodes[j][1] - z,
        d = hypot(dx, dz);
      lanes.push({ x, z, dx, dz, width, d });
      for (let i = 0; i < d * 11; ++i) {
        const t = random(),
          r = width * between(0.67, 1.19) * (random() < 0.5 ? -1 : 1);
        const u = x + t * dx - (r * dz) / d,
          v = z + t * dz + (r * dx) / d;
        if (tile(u, v) !== 1) continue;
        cell(u, v);
        if (abs(r) > width && random() < 0.32) {
          tuft(u, -0.012, v, between(0.09, 0.18), 0x82a63a, 0xdddb70, 5);
        } else {
          const l = between(0.023, 0.096);
          stone(
            u,
            -0.009,
            v,
            l,
            0.014 + l * 0.21,
            0.63 * l,
            pick([0xc58a55, 0xf3c885, 0xe9b671, 0xeabf89]),
            0xffd89a,
            angle(),
            6,
          );
        }
      }
    }
  }
  function onTrail(u, v) {
    return lanes.some(({ x, z, dx, dz, width, d }) => {
      const t = min(1, max(0, ((u - x) * dx + (v - z) * dz) / (d * d)));
      return hypot(u - x - t * dx, v - z - t * dz) < width * 0.91;
    });
  }
  // Main walk from the western south gate, past Lyle and the Devon scene.
  trail(0.79, [
    [16.5, 43],
    [16.5, 37],
    [16.18, 35.1],
    [15.12, 34],
    [12.5, 33.95],
    [9.7, 34.32],
    [7.27, 33.8],
  ]);
  trail(0.61, [
    [8.1, 24.18],
    [10.47, 24.54],
    [13.44, 24.78],
    [17.6, 26.12],
    [20.94, 26.26],
    [23.53, 26.62],
    [25.53, 26.24],
    [26.45, 24.63],
    [26.57, 20.25],
    [26.22, 18.12],
    [24.96, 16.89],
    [22.25, 16.25],
    [17.23, 16.02],
    [14.43, 17.04],
    [11.4, 16.77],
    [10.7, 16.58],
  ]);
  trail(0.53, [
    [6.21, 15.16],
    [5.64, 14.22],
    [5.45, 12.66],
  ]);
  trail(0.78, [
    [10.92, 9.82],
    [13.14, 9.19],
    [14.54, 7.17],
    [14.5, 5],
    [14.5, 0],
  ]);
  // Shortcuts terminate at both banks of the ledges. The eastern trail
  // thins out after the Cut passage into the much less travelled glade.
  trail(0.51, [
    [17.04, 26.32],
    [17.82, 28.07],
    [18.08, 29.44],
  ]);
  trail(0.6, [
    [17.7, 30.65],
    [17.32, 32.18],
    [16.14, 33.9],
  ]);
  trail(0.5, [
    [13.76, 24.82],
    [13.27, 22.64],
  ]);
  trail(0.46, [
    [13.58, 21.5],
    [13.94, 19.08],
    [14.27, 17.16],
  ]);
  trail(0.47, [
    [15.54, 16.12],
    [15.99, 14.55],
  ]);
  trail(0.48, [
    [15.86, 13.34],
    [15.62, 10.54],
    [13.49, 9.34],
  ]);
  trail(0.45, [
    [15.53, 10.5],
    [17, 10.38],
    [19.22, 10.52],
    [20.42, 10.31],
  ]);
  trail(0.45, [
    [26.93, 8.98],
    [28.21, 8.15],
    [31.76, 7.6],
    [33.27, 5.78],
    [35.92, 4.71],
    [37.44, 4.49],
  ]);
  trail(0.41, [
    [35.26, 6.24],
    [36.24, 7.67],
    [36.04, 9.27],
  ]);
  trail(0.43, [
    [43.97, 6.45],
    [43.43, 7.59],
  ]);
  trail(0.47, [
    [43.27, 8.7],
    [42.02, 10.12],
    [39.36, 10.36],
  ]);
  trail(0.4, [
    [42.31, 10.41],
    [41.98, 12.85],
    [42.42, 16.95],
    [43.52, 19.45],
  ]);
  trail(0.46, [
    [44.11, 20.7],
    [44.67, 22.66],
    [45, 24.12],
  ]);
  trail(0.42, [
    [34.62, 21.14],
    [35.22, 23.25],
    [36.81, 24.13],
    [37.8, 25.32],
    [37.95, 26.66],
  ]);
  trail(0.45, [
    [32.64, 29.22],
    [33.36, 30.72],
    [33.21, 31.54],
  ]);
  trail(0.61, [
    [27.84, 34.8],
    [30.47, 34.47],
    [33.12, 34.31],
    [35.21, 35.21],
    [36.43, 37.22],
    [36.5, 43],
  ]);
  trail(0.47, [
    [33.49, 32.52],
    [33.64, 34.41],
  ]);

  // Undercut banks have a continuous, sloping north approach and exposed
  // strata only on the south. A broken string of turf hangs over the lip.
  function drop(left, right, z) {
    cell((left + right) / 2, z);
    const n = (right - left + 1) * 7;
    let previous;
    for (let i = 0; i <= n; ++i) {
      const x = left - 0.52 + ((right - left + 1.04) * i) / n;
      const h = 0.38 + 0.024 * sin(x * 4.1) + 0.032 * cos(x * 7) + 0.014 * random();
      const v = z + 0.13 + 0.074 * cos(x * 3.6) + 0.04 * sin(x * 7.5);
      const grain = between(0.81, 1.11),
        k = pos.length / 3;
      const rows = [
        [z - 0.55, -0.03, 0x72973b],
        [z - 0.28, 0.68 * h, 0x86b64a],
        [v - 0.17, h, 0xb2d752],
        [v, h + 0.015, 0xb9d853],
        [v + 0.046, 0.81 * h, 0x669237],
        [v - 0.039, 0.745 * h, 0x74452e],
        [v + 0.007, 0.58 * h, 0xbe7641],
        [v + 0.019, 0.31 * h, 0x97583c],
        [v + 0.055, -0.07, 0x583638],
      ];
      rows.forEach(([w, y, c]) => point(x, y, w, c, grain));
      if (i) {
        for (let j = k + 1; j < pos.length / 3; ++j) {
          const b = previous + j - k;
          indices.push(b - 1, b, j - 1, b, j, j - 1);
        }
      }
      previous = k;
      if (random() < 0.33) {
        stone(x, 0.008, v + 0.072, between(0.08, 0.31), between(0.06, 0.21), 0.127, 0x925037, 0xc7824c, 0, 7);
      }
      if (random() < 0.2) {
        for (let j = -2; j <= 2; ++j)
          leaf(
            x,
            h,
            v - 0.085,
            1.54 + j * 0.39,
            between(0.16, 0.24),
            between(-0.23, -0.06),
            0.062,
            0.076,
            0x86b127,
            0xbacb47,
          );
      }
      if (random() < 0.58) tuft(x, h - 0.037, v - 0.12, between(0.077, 0.162), 0x77a630, 0xe1e778, 5);
    }
    for (const s of [-1, 1]) {
      const x = s < 0 ? left - 0.37 : right + 0.37;
      stone(x, 0, z, 0.32, 0.42, 0.43, 0x875445, 0x8ead42);
      rosette(x, 0.2, z + 0.18, 0.29, 0x468539, 0xc3da56);
    }
  }
  for (let z = 0; z < map.height; ++z)
    for (let x = 0; x < map.width; ++x) {
      if (!jumper(tile(x, z)) || jumper(tile(x - 1, z))) continue;
      let end = x;
      while (jumper(tile(end + 1, z))) ++end;
      aside([cells], () => drop(x, end, z));
    }

  // Paired grey walls on the cartridge. Bell-shaped verdigris hoods and
  // amber glass pick the openings out against the dark forest behind.
  function lantern(x, z) {
    const patina = 0x28615c,
      brass = 0xe29a3e,
      dark = 0x314045;
    const courses = [
      [0.24, 0.38, dark],
      [0.225, 0.59, 0x73604b],
      [0.196, 0.62, brass],
      [0.176, 0.68, dark],
      [0.136, 0.7, 0xffb134],
      [0.17, 0.87, 0xffec8c],
      [0.133, 1, 0xffcf55],
      [0.244, 1.006, dark],
      [0.255, 1.044, brass],
      [0.244, 1.076, patina],
      [0.141, 1.136, 0x388076],
      [0.081, 1.248, patina],
      [0.037, 1.252, brass],
    ];
    const n = 8;
    courses.forEach(([r, h, c], j) => {
      const k = pos.length / 3;
      for (let i = 0; i < n; ++i) {
        const q = (tau * (i + 0.5)) / n;
        point(x + cos(q) * r, h, z + sin(q) * r, c, j >= 4 && j <= 6 ? 1.8 : 1);
      }
      if (j) join(k - n, k, n);
    });
    cap(pos.length / 3 - n, n, point(x, 1.34, z, 0xffc45d));
    for (let i = 0; i < 4; ++i) {
      const q = (PI * (i + 0.5)) / 2,
        u = 0.145 * cos(q),
        v = 0.145 * sin(q);
      branch(
        [
          [x + u, 0.67, z + v, 0.018],
          [x + u * 1.18, 0.88, z + v * 1.18, 0.015],
          [x + u, 0.999, z + v, 0.018],
        ],
        dark,
        5,
      );
    }
  }
  for (const { x, z } of map.warps) {
    if (tile(x - 1, z) === tile(x, z)) continue;
    const cx = x + 0.5,
      out = tile(x, z) === 0x203 ? -1 : 1;
    cell(cx, z);
    for (const s of [-1, 1]) {
      const u = cx + s * 1.39;
      for (let j = 0; j < 4; ++j) {
        const v = u + s * 0.473 * j;
        stone(v, 0.014, z, 0.39, 0.38, 0.332, 0x58616b, 0x92988a);
        stone(v, 0.244, z, 0.35, between(0.17, 0.25), 0.304, 0x838c8d, j === 3 ? 0x97b646 : 0xb8b7a3);
      }
      stone(u, 0.315, z, 0.364, 0.245, 0.36, 0x566668, 0xaeaa92);
      lantern(u, z);
      rosette(u + 0.32 * s, 0.06, z - 0.22 * out, 0.4, 0x398552, 0xb5cf46);
      caps(u + s * 0.94, 0.006, z - 0.31 * out, 0.78);
    }
    // A split sill and a few old flagstones, disappearing into the track.
    for (const [u, v, w, d] of [
      [-0.56, -0.53, 0.18, 0.117],
      [0.26, -0.42, 0.32, 0.14],
      [-0.36, -0.052, 0.47, 0.22],
      [0.48, 0.036, 0.35, 0.21],
      [-0.14, 0.39, 0.58, 0.25],
      [0.58, 0.45, 0.177, 0.16],
      [0.21, 0.82, 0.37, 0.166],
      [-0.37, 0.94, 0.25, 0.14],
    ]) {
      stone(
        cx + u,
        -0.024,
        z + v * out,
        w,
        0.057,
        d,
        0xb88155,
        pick([0xeec886, 0xecc599, 0xecad70]),
        between(-0.21, 0.21),
      );
    }
  }
  for (const { x, z } of map.signs) {
    if (tile(x, z) !== 0x1b) continue;
    sign(x, z);
    cell(x, z);
    stone(x, 0, z, 0.33, 0.13, 0.22, 0x775446, 0x89ac38);
    caps(x + 0.27, 0.01, z + 0.1, 0.62);
    rosette(x - 0.22, 0.006, z + 0.04, 0.25, 0x659835, 0xe5d85e);
  }

  // A low, uninterrupted verge traces the *solid* outline. Build across
  // tile seams, so turns in the path have billowing masses, never a hedge
  // of identical spheres. The north-facing sections are deliberately low.
  const edges = [];
  for (let z = 0; z < map.height; ++z)
    for (let x = 0; x < map.width; ++x) {
      if (!timber(x, z)) continue;
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (!map.solid(x + a, z + b)) edges.push([x, z, a, b]);
      }
    }
  const snags = [
    [12.66, 36.67, 0.59, 1.12],
    [20.78, 37, 0.39, 0.81],
    [7.77, 22.66, 0.56, 1.15],
    [14.8, 28.68, 0.46, 0.85],
    [24.7, 21.09, 0.46, 1.23],
    [28.62, 17.43, 0.61, 1.68],
    [19.24, 14.73, 0.51, 1.22],
    [2.86, 12.48, 0.48, 1.13],
    [9.11, 6.66, 0.6, 1.33],
    [17.22, 4, 0.43, 1.09],
    [29.79, 6.69, 0.43, 1.05],
    [39.88, 8.5, 0.46, 0.86],
    [40.6, 18.72, 0.55, 1.19],
    [36.41, 26.63, 0.45, 1.07],
    [30.68, 30.64, 0.51, 1.16],
    [38.69, 32.62, 0.61, 1.24],
    [43.03, 35.07, 0.46, 1.09],
  ];
  const logs = [
    [10.4, 29.25, 0.43, 2.42, -0.18],
    [25.3, 29.34, 0.46, 2.6, 3.32],
    [21.96, 22.37, 0.53, 2.15, 0.14],
    [5.72, 22.8, 0.42, 1.19, 0.02],
    [12.42, 14.89, 0.47, 2.49, 3.16],
    [21.55, 14.47, 0.46, 2.57, 0.12],
    [23.21, 8.24, 0.42, 2.21, 3.19],
    [29.17, 11.56, 0.44, 2.75, 0.05],
    [37.48, 16.32, 0.48, 2.54, 0.31],
    [37.71, 22.47, 0.4, 2.13, 0.15],
    [29.11, 31.84, 0.55, 1.92, 3.24],
    [37.94, 32.35, 0.39, 2.61, 0.1],
  ];
  function nearWood(x, z) {
    if (snags.some(([u, v, r]) => hypot(u - x, v - z) < r + 0.27)) return true;
    return logs.some(([u, v, r, l, q]) => {
      const d = max(0, min(l, (x - u) * cos(q) + (z - v) * sin(q)));
      return hypot(u + d * cos(q) - x, v + d * sin(q) - z) < r + 0.21;
    });
  }

  for (const [x, z, a, b] of edges) {
    const t = between(-0.27, 0.27),
      u = x - b * t,
      v = z + a * t;
    const west = x < 16,
      wave = 0.5 + 0.26 * cos(u * 1.26 - v * 0.7) + 0.24 * sin(v * 1.73 + u * 0.56);
    const s = (b === -1 ? 0.74 : 1) * (0.66 + 0.36 * wave);
    cell(u, v);
    const rock = random() < 0.33;
    const moss = rock ? pick([0x97b64f, 0x78aa43, 0x9aab69]) : pick([0x77b33f, 0x438f47, 0x5c9f37]);
    const wood = nearWood(u, v),
      h = wood ? 0.27 : s * between(0.43, 0.81);
    stone(
      u - 0.15 * a,
      -0.04,
      v - 0.15 * b,
      between(0.68, 0.91),
      h,
      between(0.53, 0.67),
      rock ? 0x655e5e : 0x18594a,
      moss,
      Math.atan2(a, -b),
      10,
    );
    const dx = u + 0.412 * a,
      dz = v + 0.412 * b;
    if (!wood) {
      const c = wave > 0.49 ? 0x609f38 : 0x258359;
      if (!rock) rosette(u, h * 0.79, v, s * between(0.54, 0.89), c, west ? 0xd1df53 : 0xafe468, 14);
      for (let i = -1; i <= 1; ++i) {
        const spread = between(-0.14, 0.14) + i * 0.36;
        const cx = u - b * spread + a * 0.22,
          cz = v + a * spread + b * 0.22;
        if (!timber(cx, cz)) continue;
        const y = h * between(0.49, 0.71);
        if (rock) tuft(cx, y, cz, 0.24, 0x88bb30, 0xe0de64, 7);
        else rosette(cx, y, cz, s * between(0.32, 0.56), 0x338949, i === 1 ? 0xadc942 : 0x87db69, 8);
        for (let j = -2; j <= 2; ++j) {
          const q = Math.atan2(b, a) + j * 0.47;
          leaf(cx, y + 0.07, cz, q, between(0.23, 0.42), between(-0.19, -0.05), 0.079, 0.088, c, 0xcde455);
        }
      }
    }
    const r = random();
    if (r < 0.19) caps(dx, 0.045, dz, between(0.68, 1.13));
    else if (r < 0.28 && b !== -1) fern(dx, 0.121, dz, between(0.42, 0.68));
    else {
      stone(dx, 0, dz, 0.23, 0.174, 0.21, rock ? 0x7b6c60 : 0x48653f, moss, angle());
      rosette(dx, 0.136, dz, 0.31, 0x629b23, 0xecde57, 7);
    }
  }
  for (const s of snags) deadwood(...s);
  for (const l of logs) deadwood(...l);

  // Buttresses bend around the moss bank. Each section runs from buried
  // soil up over a narrow bark ridge and back into the soil on the far side.
  function spur(x, z, q, length, h, bend) {
    cell(x, z);
    const a = cos(q),
      b = sin(q);
    const profile = [
      [-1, -0.09, 0x513539],
      [-0.84, 0.24, 0x714038],
      [-0.55, 0.8, 0x874b37],
      [-0.24, 1, 0xc4814f],
      [0.02, 0.91, 0x80402e],
      [0.36, 0.97, 0xad653d],
      [0.7, 0.57, 0x794032],
      [1, -0.09, 0x493234],
    ];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8,
        d = length * t;
      const offset = bend * sin(t * 4.2) * t;
      const w = h * (0.43 - 0.36 * t + 0.06 * sin(9 * t));
      const rise = h * (1 - t) ** 0.94 * (1 + 0.07 * cos(10 * t)) - 0.055 * t;
      const start = pos.length / 3;
      for (const [side, f, c] of profile) {
        const v = offset + side * w;
        const moss = i >= 3 && i <= 5 && side < 0 && f > 0.5;
        const k = point(
          x + a * d - b * v,
          f < 0 ? f : rise * f,
          z + b * d + a * v,
          moss ? (side < -0.4 ? 0x508038 : 0x9bb646) : c,
        );
        if (i && k > start) {
          const j = k - profile.length;
          indices.push(j - 1, j, k, j - 1, k, k - 1);
        }
      }
    }
  }

  // Hart's-tongue ferns. The blue outer blades droop while the lime
  // centre is still unrolling. Ripple the margins independently of the rib.
  function hart(x, z, s, p) {
    cell(x, z);
    for (let j = 0; j < 9; j++) {
      const q = p + j * 2.4,
        a = cos(q),
        b = sin(q);
      const length = s * (1 + 0.13 * sin(j * 7 + p));
      const reach = length * (0.91 - 0.079 * j);
      for (let i = 0; i <= 10; i++) {
        const t = i / 10,
          r = reach * t ** 1.38;
        const y = length * (t * (0.38 + j * 0.112) + 2.3 * t * (1 - t)) - 0.055;
        const w = length * (0.025 + 0.14 * sin(PI * t) ** 0.68) * (1 - 0.045 * j);
        const k = pos.length / 3;
        for (const side of [-1, -0.055, 0.055, 1]) {
          const wave = sin(i * 2.5 + j + side);
          const v = w * side * (1 + 0.19 * wave) + 0.09 * r * sin(4 * t + j);
          const rib = abs(side) < 0.1;
          point(
            x + a * r - b * v,
            y + w * (rib ? 0.24 : 0.33 * wave),
            z + b * r + a * v,
            rib ? 0xb6de69 : j > 5 ? 0x87c841 : side < 0 ? 0x15796a : 0x36af76,
            0.34 + 0.79 * t,
          );
        }
        if (i) for (let m = k; m < k + 3; m++) indices.push(m - 4, m - 3, m, m - 3, m + 1, m);
      }
    }
  }
  // Two unfurling croziers rise above the darker outer leaves.
  for (const [x, z, s, dir] of [
    [23.58, 21.19, 1.08, 1],
    [12.02, 36.31, 0.92, 1],
    [37.34, 32.68, 0.96, -1],
  ]) {
    cell(x, z);
    for (const f of [1, 0.79]) {
      const r = s * f,
        u = x - dir * (1 - f) * 1.37;
      const stem = [
        [u, -0.04, z, 0.052 * r],
        [u - dir * 0.12 * r, 0.87 * r, z, 0.043 * r],
        [u, 1.53 * r, z, 0.038 * r],
      ];
      for (let i = 1; i <= 14; i++) {
        const q = i * 0.46,
          w = (0.169 - 0.011 * i) * r;
        stem.push([
          u + dir * (0.169 * r - w * cos(q)),
          1.53 * r + w * sin(q),
          z + 0.04 * r * sin(q),
          (0.036 - 0.0011 * i) * r,
        ]);
      }
      branch(stem, f === 1 ? 0xc6d94c : 0x90bf3f, 5);
    }
  }
  for (const [x, z, q, l, h, b] of [
    [12.66, 36.67, 2.83, 1.84, 0.84, 0.31],
    [12.66, 36.67, 1.99, 1.1, 0.68, -0.17],
    [24.7, 21.09, 2.47, 1.78, 1.02, -0.25],
    [24.7, 21.09, 1.64, 1.24, 0.73, 0.18],
    [19.24, 14.73, 2.67, 0.71, 0.84, -0.1],
    [19.24, 14.73, 0.22, 1.51, 0.84, 0.32],
    [28.62, 17.43, 1.58, 1.64, 1.09, 0.27],
    [38.69, 32.62, 2.88, 1.68, 1.03, -0.19],
  ])
    spur(x, z, q, l, h, b);
  for (const pocket of [
    [11.49, 36.19, 0.93, 0.8],
    [13.03, 37.13, 0.58, 2],
    [23.49, 21.09, 1.06, 0.2],
    [24.12, 22.07, 0.69, 3],
    [20.68, 14.72, 0.82, 1],
    [28.54, 18.65, 1.02, 2],
    [37.49, 32.78, 0.87, 4],
    [8.42, 14.71, 0.8, 1.3],
    [21.06, 22.75, 0.8, 0.4],
    [30.14, 12.27, 0.96, 2.1],
  ])
    hart(...pocket);

  // The broad crowns use the shared tree instances (including their field
  // camera cutaway). Keep the two-tile Devon lane and the Cut line in clear sky.
  const exposed = new Set([9.01, 21.94, 29.81, 39.17, 17.23]);
  for (const [x, z, s] of [
    [2, 2, 1.64],
    [6.4, 1, 1.29],
    [11.4, 1.77, 1.56],
    [17.94, 1, 1.26],
    [23, 2, 1.66],
    [27.84, 0.93, 1.36],
    [32.83, 0.71, 1.48],
    [38.13, 1.56, 1.31],
    [43, 0.8, 1.67],
    [47, 2.45, 1.45],
    [1, 6.78, 1.05],
    [4.84, 5, 1.47],
    [8.9, 4.77, 0.94],
    [10.98, 3.71, 0.84],
    [19.65, 6.19, 1.17],
    [23.14, 5.27, 1.01],
    [28.55, 4.34, 0.92],
    [0.93, 10.92, 1.06],
    [47, 7.12, 0.61],
    [1.18, 15.86, 1.03],
    [0.17, 19.9, 1.39],
    [47, 11.75, 0.91],
    [47, 16.86, 1.5],
    [39.14, 8.42, 0.7],
    [9.01, 14.37, 0.74],
    [12.9, 14.75, 0.68],
    [20.13, 14.76, 0.68],
    [23.66, 14.75, 0.65],
    [29.82, 14.11, 1.06],
    [33, 12.22, 0.74],
    [32.21, 17.02, 1.23],
    [35.62, 14.64, 0.8],
    [39.17, 14.37, 0.68],
    [37.26, 18.2, 0.98],
    [40.37, 21.67, 1.02],
    [29.68, 20.53, 1.1],
    [4.04, 22.59, 0.61],
    [9.36, 22.41, 0.76],
    [17.23, 22.18, 0.66],
    [21.94, 22.59, 0.64],
    [1.68, 24.5, 0.97],
    [0.33, 28.34, 1.28],
    [2.54, 32.32, 1.05],
    [46.92, 21.07, 1.29],
    [46.66, 25.6, 1.09],
    [45.72, 30.13, 1.29],
    [37.8, 29.06, 0.63],
    [29.81, 25.34, 0.87],
    [12.91, 30.34, 0.66],
    [21.11, 30.35, 0.62],
    [24.36, 30.08, 0.61],
    [27.52, 31.16, 0.86],
    [30.34, 29.08, 0.88],
    [40.58, 32.55, 0.72],
    [44.28, 33.01, 0.9],
    [1.16, 36.9, 1.57],
    [5.89, 37.65, 1.08],
    [10.04, 38.61, 1.02],
    [12.96, 40.55, 0.74],
    [20.92, 40.68, 0.89],
    [23.19, 38.47, 0.76],
    [26.46, 39.48, 0.89],
    [30.14, 39.21, 0.87],
    [32.6, 40.43, 0.77],
    [40.37, 41.32, 0.77],
    [42.63, 39.43, 0.92],
    [46.28, 37.56, 1.46],
    [4.98, 42.21, 1.52],
    [10.36, 42.69, 1.42],
    [22.13, 43, 1.18],
    [27.28, 43, 1.38],
    [32.21, 43.37, 1.16],
    [41.88, 43.75, 1.1],
    [46.58, 42.39, 1.32],
  ]) {
    tree(x, z, s);
    if (exposed.has(x)) {
      for (const q of [0.42, 1.77, 2.85]) {
        const dir = q + 0.32 * sin(x + q);
        if (timber(x + cos(dir), z + sin(dir))) spur(x, z, dir, 1.13, 0.56, 0.18 * cos(z + q));
      }
    }
  }

  // Fill the dark pockets between roots with low, broad tiers of foliage.
  // These are set back a full tile from the light-catching edge plants.
  for (let z = 1; z < map.height - 1; z += 1.22)
    for (let x = 1; x < map.width - 1; x += 1.21) {
      const u = x + between(-0.39, 0.39),
        v = z + between(-0.41, 0.41);
      if (
        !timber(u, v) ||
        nearWood(u, v) ||
        !timber(u + 1, v) ||
        !timber(u - 1, v) ||
        !timber(u, v - 1) ||
        !timber(u, v + 1)
      )
        continue;
      cell(u, v);
      const s = between(0.78, 1.05),
        h = between(0.49, 0.88);
      stone(u, -0.01, v, s, h, s * 0.96, 0x134642, 0x20664c, angle());
      for (let i = 0; i < 4; ++i) {
        const q = angle(),
          t = between(0.19, 0.54);
        const ox = u + s * cos(q) * t,
          oz = v + s * sin(q) * t;
        if (
          !timber(ox, oz) ||
          !timber(ox + 0.35, oz) ||
          !timber(ox - 0.35, oz) ||
          !timber(ox, oz + 0.35) ||
          !timber(ox, oz - 0.35)
        )
          continue;
        rosette(
          ox,
          h * (0.94 - 0.55 * t),
          oz,
          s * between(0.48, 0.82),
          i % 2 ? 0x216249 : 0x277942,
          i === 1 ? 0xa1d342 : 0x69b257,
          10,
        );
      }
    }

  // Dark iris-green swathes and glints of lime follow the same gust across
  // several encounter tiles. Jittered clumps keep a legible, ragged edge.
  for (let z = 0; z < map.height; ++z)
    for (let x = 0; x < map.width; ++x) {
      if (!tall(tile(x, z))) continue;
      cell(x, z);
      for (let i = 0; i < 13; ++i) {
        const u = x + between(-0.411, 0.411),
          v = z + between(-0.412, 0.412);
        const wind = sin(u * 2.06 + v * 1.75 + 0.52 * cos(v * 4)) * cos(v * 1.69 - u * 0.86);
        const c = wind > 0.27 ? 0x599c28 : wind < -0.23 ? 0x157552 : 0x328839;
        const tip = wind > 0.17 ? 0xc4dc42 : 0x82c84e;
        tuft(u, -0.012, v, between(0.32, 0.44) + wind * 0.079, c, tip, 6);
        if (i < 2) rosette(u, 0, v, between(0.29, 0.42), c, tip, 6);
      }
    }

  // Small pockets of light on the floor. Pale stars by the two signs,
  // coral in the western runs and a drift of lilac on the shaded east loop.
  for (const [x, z, w, h, c] of [
    [15.04, 36.66, 0.92, 0.82, 0xffac42],
    [18.9, 36.36, 0.79, 1, 0xfff5ca],
    [14.12, 32.63, 0.97, 0.66, 0xfff3aa],
    [19.54, 32, 1.13, 0.63, 0xff805f],
    [5.9, 32.32, 0.75, 0.64, 0xffb82e],
    [13.7, 25.98, 1.82, 0.66, 0xff7949],
    [16.57, 27.89, 0.46, 1.06, 0xffdda3],
    [23.42, 26.96, 1.18, 0.42, 0xffce45],
    [25.84, 23.77, 0.57, 0.73, 0xffebbb],
    [27.27, 18.07, 0.43, 1.34, 0xff9e3b],
    [22.64, 16.23, 2.16, 0.61, 0xffec94],
    [12.32, 18.39, 0.64, 0.86, 0xff9875],
    [6.85, 13.67, 0.64, 1.29, 0xffa83e],
    [4.87, 8.68, 1.2, 0.64, 0xffe496],
    [11.87, 8.99, 0.94, 0.61, 0xfffabe],
    [12.73, 6.37, 0.95, 0.57, 0xffb237],
    [16.76, 6.91, 0.74, 1.19, 0xff9590],
    [17.8, 10.6, 1.11, 0.42, 0xffedac],
    [28.02, 8.56, 1.03, 0.56, 0xc6a8ff],
    [32.47, 5.53, 0.62, 1.58, 0xffafa3],
    [35.72, 7.57, 0.86, 1.24, 0xffdc68],
    [44.96, 6.54, 0.65, 0.59, 0xffe19c],
    [41.23, 11.65, 1.21, 0.8, 0xc9a7ff],
    [42.83, 18.9, 0.75, 0.58, 0xffeca1],
    [35.57, 21.1, 0.67, 1.14, 0xffbda1],
    [37.5, 24, 0.91, 0.82, 0xbda4ff],
    [32.1, 30.16, 0.43, 1.35, 0xffc048],
    [33.57, 33.74, 1.67, 0.61, 0xc391ff],
    [34.45, 36.29, 0.59, 1.26, 0xffeca6],
    [29.67, 34.33, 1.38, 0.54, 0xb296f7],
  ]) {
    cell(x, z);
    for (let i = 0; i < 23; ++i) {
      const q = angle(),
        r = random() ** 0.63;
      const u = x + w * r * cos(q),
        v = z + h * r * sin(q);
      if (![1, 0x1ce, 0x1cf].includes(tile(u, v)) || onTrail(u, v)) continue;
      flower(u, v, i % 5 ? c : 0xfff5dc);
      tuft(u, -0.01, v, between(0.07, 0.14), 0x6fa634, 0xbbd44d, 4);
    }
  }

  // Coppice shoots either side of the Cut line. Frame the pickup hollows
  // with red and ivory wood anemones. Leave the middle free for live objects.
  for (const { x, z, gfx } of map.events) {
    cell(x, z);
    if (gfx === 82) {
      const side = z === 10 ? -1 : 1;
      const v = z + 0.39 * side;
      stone(x, 0, v, 0.31, 0.129, 0.197, 0x774432, 0xd29454);
      for (let j = -1; j <= 1; ++j) {
        const u = x + j * 0.25;
        branch(
          [
            [x, 0.05, v, 0.07],
            [u, 0.21, v, 0.046],
            [u + 0.036, 0.37, v + 0.026, 0.027],
          ],
          0x905127,
        );
        rosette(u, 0.28, v + 0.025, 0.31, 0x41973e, 0xcbe348);
      }
      for (let j = 0; j < 11; ++j) {
        stone(
          x + between(-0.42, 0.42),
          -0.003,
          z + between(-0.24, 0.24),
          0.061,
          0.021,
          0.024,
          0xb77937,
          0xf5c074,
          angle(),
          5,
        );
      }
    } else if (gfx === 59) {
      for (let j = 0; j < 7; ++j) {
        const q = j * 0.69 - 0.5,
          u = x + 0.36 * cos(q),
          v = z - 0.36 * sin(q);
        rosette(u, 0, v, 0.185, 0x369751, 0xc6dc54, 6);
        flower(u, v, j % 2 ? 0xffefcb : 0xff5345);
      }
    }
  }

  // Dried leaves gather along the quiet margins of the path. Low clover
  // and an occasional fern soften the change to the taller encounter blades.
  for (let z = 0; z < map.height; ++z)
    for (let x = 0; x < map.width; ++x) {
      if (map.solid(x, z) || tile(x, z) !== 1) continue;
      cell(x, z);
      const edge = [
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0],
      ].some(([u, v]) => tall(tile(x + u, z + v)));
      const swirl = sin(2 * z - 1.3 * x) + cos(1.1 * z + 1.8 * x);
      for (let j = 0; j < (edge ? 12 : 5); ++j) {
        const u = x + between(-0.51, 0.51),
          v = z + between(-0.49, 0.49);
        const trail = onTrail(u, v);
        if (!trail && (edge || swirl > 0.4) && j % 2 === 0) {
          rosette(u, -0.007, v, between(0.09, 0.187), 0x78ad3e, 0xc4db59, 5);
        } else if (random() < (trail ? 0.07 : 0.27) + 0.11 * swirl) {
          const r = between(0.072, 0.179);
          const c = pick([0xdf8b38, 0xf6cb60, 0xa5af3e, 0xe7692a]);
          leaf(u, 0.004, v, swirl + between(-1.6, 1.6), r, 0.009, r * 0.26, 0.018, c, 0xffcf68);
        }
      }
    }
  for (const [x, z] of [
    [14.12, 36.33],
    [19.28, 34.84],
    [14, 31.65],
    [25.39, 24.53],
    [27.44, 16.82],
    [12.19, 18.86],
    [7.32, 14.52],
    [11.8, 7.67],
    [16.98, 8.37],
    [31.05, 7.76],
    [37.8, 10.81],
    [41.59, 12.42],
    [34.07, 22.13],
    [34.16, 35.33],
  ]) {
    cell(x, z);
    fern(x, 0.006, z, 0.55);
  }

  // The eastern trail touches the last strip of trees. Step the forest
  // down into shadow past the cartridge boundary for wider views.
  for (const side of [-1, 1]) {
    for (let z = 2; z < map.height; z += 4.94) {
      const x = side < 0 ? -2.7 : map.width + 2.53;
      tree(x, z, between(1.38, 1.78));
      for (let i = 0; i < 3; ++i) {
        const u = x - 1.7 * side,
          v = z + i * 1.71 - 1.23;
        cell(u, v);
        stone(u, -0.12, v, 1.8, between(0.91, 1.44), 1.72, 0x154d46, 0x296c4f);
        for (let j = 0; j < 5; ++j) {
          const q = angle();
          rosette(u + 0.95 * cos(q), 0.61, v + 0.95 * sin(q), 0.84, 0x27654a, 0x73ae41, 10);
        }
      }
    }
  }

  const paint = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const [p, c, i] of cells.values()) {
    if (!i.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    root.add(new T.Mesh(g, paint));
  }
}
