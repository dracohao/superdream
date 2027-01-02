import { aside } from "../ledgeLand.mjs";
// Route 104 — Pretty Petal, the Petalburg Woods crossings and Briney's cove.
export const name = "Route 104";

// Only people get moving town rigs. The other object events are the launch,
// ten berry plots, four pickups and the sapling on the east bank.
export const actors = {
  1: 3,
  2: 1,
  3: 7,
  4: 3,
  5: 4,
  6: 1,
  7: 0,
  8: 8,
  9: 2,
  16: 4,
  22: 4,
  23: 1,
  24: 1,
  25: 3,
  26: 7,
  28: 3,
  32: 3,
  33: 2,
  34: 7,
};

// The sea and its beach are drawn by shoreline.mjs; the pond in the wood is the map's own.
export const shore = {
  kind: "beach",
  water: (map) => (x, z) => map.water(x, z) && map.behavior(x, z) !== 0x10,
};
export const pools = [{ kind: "lake", water: (map) => (x, z) => map.behavior(x, z) === 0x10 }];

export default function ({ T, root, map, random, tree, path, sign, flower }, lay) {
  const { sin, cos, PI, abs, floor, hypot, min, max } = Math;
  const tau = 2 * PI;
  const range = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const smooth = T.MathUtils.smoothstep;
  const ink = 0x382d40,
    oak = 0x915039,
    wood = 0xb86b3c,
    honey = 0xf4b861;
  const marine = 0x184859,
    jade = 0x208386,
    ivory = 0xffedbd,
    coral = 0xe55041;
  const paint = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!paint.has(c)) paint.set(c, new T.Color(c));
    return paint.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), t);

  // Keep geometry local to the compiler's five-tile visibility buckets. Share
  // vertices along curved surfaces, split them at trim and planking seams.
  const cells = new Map();
  let cell;
  function at(x, z) {
    const id = floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5);
    if (!cells.has(id)) cells.set(id, { p: [], c: [], i: [] });
    cell = cells.get(id);
  }
  function point(x, y, z, c, k = 1) {
    const { r, g, b } = color(c);
    cell.c.push(r * k, g * k, b * k);
    return cell.p.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    cell.i.push(a, b, c, a, c, d);
  }
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, top = true) {
    for (let i = 2; i < n; i++) {
      if (top) cell.i.push(a, a + i, a + i - 1);
      else cell.i.push(a, a + i - 1, a + i);
    }
  }

  // Tapered stems, mooring lines, crooked limbs and the rolled metal trim.
  // Transport the radial axis around each bend to avoid twisting the section.
  function sweep(points, r, c, n = 7) {
    const p = points.map((v) => new T.Vector3(...v));
    let u = new T.Vector3(1, 0, 0);
    for (let i = 0; i < p.length; i++) {
      const t = p[min(i + 1, p.length - 1)]
        .clone()
        .sub(p[max(0, i - 1)])
        .normalize();
      if (abs(u.dot(t)) > 0.96) u.set(0, 1, 0);
      u.addScaledVector(t, -u.dot(t)).normalize();
      const v = u.clone().cross(t);
      const s = Array.isArray(r) ? r[i] : r;
      const a = cell.p.length / 3;
      for (let j = 0; j < n; j++) {
        const b = (j * tau) / n,
          x = s * cos(b),
          z = s * sin(b);
        point(
          p[i].x + u.x * x + v.x * z,
          p[i].y + u.y * x + v.y * z,
          p[i].z + u.z * x + v.z * z,
          c,
          0.88 + 0.12 * cos(b),
        );
      }
      if (i) join(a - n, a, n);
      else cap(a, n, false);
      if (i === p.length - 1) cap(a, n);
    }
  }
  const post = (x, z, y, h, r, c, n = 9) =>
    sweep(
      [
        [x, y, z],
        [x, y + h, z],
      ],
      r,
      c,
      n,
    );
  function ring(x, y, z, r, w, c, flat = false, segments = 20) {
    const line = [];
    for (let j = 0; j <= segments; j++) {
      const a = (j * tau) / segments;
      line.push([x + r * cos(a), y + (flat ? 0 : r * sin(a)), z + (flat ? r * sin(a) : 0)]);
    }
    sweep(line, w, c, 6);
  }
  function board(x, y, z, w, h, d, c, bevel = 0.025) {
    const W = w / 2,
      D = d / 2,
      b = min(bevel, W * 0.6, D * 0.6, h * 0.4);
    const a = cell.p.length / 3;
    for (const [lift, inset, k] of [
      [0, b, 0.5],
      [b, 0, 0.76],
      [h - b, 0, 0.87],
      [h, b, 1],
    ]) {
      const u = W - inset,
        v = D - inset;
      for (const [i, j] of [
        [-u, -v],
        [u, -v],
        [u, v],
        [-u, v],
      ])
        point(x + i, y + lift, z + j, c, k);
    }
    cap(a, 4, false);
    for (let i = a; i < a + 12; i += 4) join(i, i + 4, 4);
    cap(a + 12, 4);
  }

  // Horizontal sections with a painted gradient up the side. Distort all the
  // rings of a crag together so that its veins follow the same fractures.
  function form(x, y, z, w, h, d, sections, n = 9, rough = 0) {
    const phase = x * 23 + z * 11;
    let a;
    for (const [t, r, c, k = 1] of sections) {
      a = cell.p.length / 3;
      for (let j = 0; j < n; j++) {
        const angle = (j * tau) / n;
        const f = sin(3 * angle + phase) + 0.6 * cos(5 * angle + phase + t * 0.8);
        const radius = r * (1 + rough * f);
        point(
          x + w * (radius * cos(angle) + rough * t),
          y + h * (t + 0.41 * rough * r * f),
          z + d * radius * sin(angle),
          c,
          k * (0.96 + 0.04 * f),
        );
      }
      if (t !== sections[0][0]) join(a - n, a, n);
      else cap(a, n, false);
    }
    cap(a, n);
  }
  function bud(x, y, z, w, h, d, c, n = 7) {
    form(
      x,
      y,
      z,
      w,
      h,
      d,
      [
        [-1, 0.28, c, 0.54],
        [-0.25, 1, c, 0.74],
        [0.56, 0.85, c],
        [1, 0.27, c, 1.13],
      ],
      n,
    );
  }
  function stone(x, z, w, h, d, moss = false, y = -0.06, bank = false) {
    const body = pick([0x927677, 0xad8971, 0x827471, 0xb78a66]);
    const face = moss ? pick([0x73a342, 0x578939, 0x9aba41]) : mix(body, 0xffdfa6, 0.32);
    if (bank) {
      const cut = 0.47 + 0.12 * sin(1.6 * x + z);
      form(
        x,
        y,
        z,
        w,
        h,
        d,
        [
          [0, 0.93, 0x574056],
          [cut - 0.09, 1, body, 0.81],
          [cut, 0.98, mix(body, 0xffd896, 0.59)],
          [cut + 0.05, 0.92, 0x805459],
          [0.77, 0.89, body],
          [0.88, 0.76, face, 0.83],
          [1, 0.47, face],
        ],
        8,
        0.117,
      );
      return;
    }
    form(
      x,
      y,
      z,
      w,
      h,
      d,
      [
        [0, 0.93, 0x513d50],
        [0.41, 1, body, 0.77],
        [0.77, 0.89, body],
        [0.88, 0.76, face, 0.83],
        [1, 0.47, face],
      ],
      8,
      0.117,
    );
  }

  // A folded leaf with a lighter rib and a tip that dips back down.
  function leaf(x, y, z, a, l, h, w, c, lift = 0.12) {
    const u = cos(a),
      v = sin(a);
    const p = (t, b, r, k) =>
      point(x + u * l * t - v * w * b, y + h * t + r, z + v * l * t + u * w * b, c, k);
    const i = p(0, 0, 0, 0.32);
    p(0.43, -1, lift, 0.66);
    p(0.43, 0, lift + w * 0.4, 1);
    p(0.43, 1, lift, 0.79);
    p(1, 0, 0, 1.18);
    cell.i.push(i, i + 2, i + 1, i, i + 3, i + 2, i + 1, i + 2, i + 4, i + 2, i + 3, i + 4);
  }
  function plant(x, y, z, s, n = 9) {
    const a = random() * tau;
    for (let j = 0; j < n; j++) {
      leaf(
        x,
        y,
        z,
        a + j * 2.4,
        s * range(0.45, 1),
        s * (0.18 + (0.72 * j) / n),
        0.2 * s,
        pick([0x25775c, 0x409541, 0x83b93a, 0x9dcc46]),
        s * 0.29,
      );
    }
  }
  const petals = [0xff754e, 0xffac96, 0xffc533, 0xfff2b1, 0xff788b];
  function daisy(x, y, z, r, c, front = false) {
    for (let i = 0; i < 7; i++) {
      const a = (tau * i) / 7,
        dx = 0.69 * r * cos(a),
        dz = 0.69 * r * sin(a);
      bud(
        x + dx,
        y + (front ? dz : 0.04 * r),
        z + (front ? 0 : dz),
        r * 0.4,
        r * (front ? 0.4 : 0.2),
        r * (front ? 0.2 : 0.4),
        c,
        6,
      );
    }
    bud(x, y + (front ? 0 : 0.19 * r), z + (front ? 0.2 * r : 0), 0.38 * r, 0.33 * r, 0.34 * r, 0xffb528);
  }

  // Follow the actual worn tracks. Keep the east approach and the narrow
  // northern gap aligned with the first passable cells on the adjoining maps.
  const tracks = [
    [
      [
        [15.7, -0.5],
        [15.5, 3.15],
        [20, 3.51],
        [24.55, 3.45],
        [24.52, 8.7],
      ],
      0.91,
    ],
    [
      [
        [30.55, 21.3],
        [30.47, 24.34],
        [21.4, 24.64],
        [12.8, 24.45],
        [5.55, 24.54],
        [5.28, 18.2],
      ],
      0.93,
    ],
    [
      [
        [10.46, 24.5],
        [10.58, 27.6],
        [10.5, 30.18],
      ],
      0.92,
    ],
    [
      [
        [10.5, 37.97],
        [10.47, 43.36],
        [16.3, 43.58],
        [23.16, 43.53],
      ],
      0.94,
    ],
    [
      [
        [22.86, 43.8],
        [23.02, 47.9],
        [22.92, 50.65],
      ],
      1.27,
    ],
    [
      [
        [23.14, 50.43],
        [20.87, 51.9],
        [17.2, 51.52],
        [17, 50.11],
      ],
      0.7,
    ],
    [
      [
        [17.36, 51.44],
        [14.2, 51.62],
      ],
      0.65,
    ],
    [
      [
        [16.84, 51.44],
        [16.5, 54.73],
      ],
      0.71,
    ],
    [
      [
        [39.55, 62.03],
        [33.86, 62.07],
        [29.52, 62.22],
      ],
      0.83,
    ],
    [
      [
        [32.81, 62.16],
        [29.65, 62.46],
      ],
      1.51,
    ],
    [
      [
        [29.63, 61.77],
        [28.59, 62.59],
      ],
      1.79,
    ],
    [
      [
        [29.16, 62.91],
        [28.7, 66.12],
        [28.51, 70.44],
      ],
      0.63,
    ],
  ];
  for (const [nodes, r] of tracks) {
    path(nodes, r);
    for (let j = 1; j < nodes.length; j++) {
      const [x, z] = nodes[j - 1],
        dx = nodes[j][0] - x,
        dz = nodes[j][1] - z,
        l = hypot(dx, dz);
      for (let k = 0; k < l * 7; k++) {
        const t = random(),
          o = range(0.65, 1.05) * r * (random() < 0.5 ? 1 : -1);
        const u = x + t * dx - (dz / l) * o,
          v = z + t * dz + (dx / l) * o;
        if (map.solid(Math.round(u), Math.round(v))) continue;
        at(u, v);
        const s = range(0.025, 0.13);
        form(
          u,
          -0.012,
          v,
          s,
          0.033 + s * 0.16,
          s * range(0.36, 0.79),
          [
            [0, 1, oak],
            [0.64, 0.96, 0xc4804b],
            [1, 0.62, pick([0xeab774, 0xf1cf97, 0xc69569])],
          ],
          6,
          0.12,
        );
      }
    }
  }

  // Water and shore share a continuous color field. The coastline is traced
  // between the ocean and sand cells, including the long shoal at low tide.
  const surf = [
    [13.93, 54.5],
    [13.53, 55.08],
    [13.76, 56.13],
    [14.42, 57.06],
    [14.31, 59.91],
    [13.42, 61.24],
    [13.33, 64.86],
    [13.55, 66.17],
    [14.35, 67.1],
    [14.5, 69.54],
    [15.33, 71.04],
    [15.51, 72.6],
    [16.41, 73.22],
    [18.45, 73.91],
    [20.67, 74.67],
    [23.68, 75.29],
    [26.3, 75.62],
    [28.72, 76.05],
    [30.99, 76.88],
  ];
  const cape = [
    [-0.6, 38],
    [3.95, 38.12],
    [4.13, 39.94],
    [5.9, 41.51],
    [6, 43.94],
    [7, 44.87],
    [7.05, 45.84],
    [8.7, 46.09],
    [10.05, 46.23],
    [11, 46.89],
    [13.82, 47.18],
    [14.11, 48.04],
    [14, 50.09],
  ];
  const bank = [
    [14, 53.21],
    [14.32, 54],
    [15.34, 54],
    [17.67, 54],
    [19, 54.1],
    [19.06, 57.69],
    [20.04, 58.6],
    [20.08, 59.74],
    [21.03, 60.92],
    [21.11, 61.67],
    [22.92, 62.11],
    [23.29, 63.46],
    [24, 64.23],
    [24.16, 65.76],
    [26, 66.27],
    [26.13, 69.86],
    [27.39, 70.013],
    [29.64, 70.08],
    [30.99, 70.13],
    [31, 77.75],
  ];
  const pEdge = [
    [19.61, 8.48],
    [19.52, 11.23],
    [18.91, 11.58],
    [15.8, 11.65],
    [15.28, 12.41],
    [13.49, 12.75],
    [13.28, 14.25],
    [11.8, 14.77],
    [11.56, 16.25],
    [11.54, 21.5],
  ];
  function edge(line, z) {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1],
        [x, y] = line[i];
      if (z <= y) return a + (x - a) * max(0, (z - b) / (y - b));
    }
    return line.at(-1)[0];
  }
  function shore(x, z) {
    let d = Infinity;
    for (let j = 1; j < surf.length; j++) {
      const [u, v] = surf[j - 1],
        dx = surf[j][0] - u,
        dz = surf[j][1] - v;
      const t = min(1, max(0, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)));
      d = min(d, (x - u - t * dx) ** 2 + (z - v - t * dz) ** 2);
    }
    return Math.sqrt(d) * (x < edge(surf, z) || z < 54.5 || z > 76.88 ? -1 : 1);
  }
  const seaEdge = (z) =>
    z < 49.8
      ? edge(cape, z)
      : z < 53.4
        ? 14.12
        : z < 54.4
          ? 14.12 + 4.88 * (z - 53.4)
          : z < 69.54
            ? edge(bank, z)
            : z < 70.46
              ? 26.13 + (4.87 * (z - 69.54)) / 0.92
              : 31;
  const west = (z) => edge(pEdge, z) + 0.046 * sin(z * 5);
  const east = (z) => 37.5 + 0.089 * cos(z * 3) + 0.035 * sin(z * 9);
  const wave = (x, z) =>
    0.47 * sin(x * 2 + sin(z * 2.2) + z * 0.7) + 0.34 * cos(z * 4.1 + x * 0.82) + 0.19 * sin(z * 10 + x * 2);
  function water(x, z, pond) {
    const noise = wave(x, z);
    if (pond) {
      const d = min(x - west(z), east(z) - x, z - 8.46, 21.52 - z);
      const bridge = min(
        max(abs(x - 24.48) - 1, z - 16.52),
        max(14.48 - z, abs(x - 30.5) - 1),
        max(abs(z - 15.52) - 1, abs(x - 27.5) - 3.1),
      );
      const light = mix(0x1f909d, 0x3175a4, smooth(d + noise, 1, 6));
      return light
        .lerp(color(0x78d9bf), 1 - smooth(d + noise * 0.33, 0, 1.87))
        .lerp(color(0x183d54), 0.64 * (1 - smooth(bridge, -0.07, 0.7)))
        .multiplyScalar(0.97 + 0.11 * noise);
    }
    const d = (z < 54.5 ? min(x - 13.93, z - 53.68) : shore(x, z)) + 0.065 * noise;
    const shelf = min(-d, abs(x - 6.1) + max(0, 49 - z), seaEdge(z) - x + max(0, z - 51));
    const col = mix(0x2056a0, 0x269bc4, smooth(x * 0.41 + noise + 0.5 * sin(z * 0.76), -2, 6.8));
    col.lerp(color(0x36c3c1), 1 - smooth(shelf + noise * 0.4, 0.27, 4));
    col.lerp(color(0xa6e5c9), smooth(d, -1.7, -0.03));
    col.lerp(color(0xe7bb81), smooth(d, -0.13, 0.27));
    col.lerp(color(0xffdb92), smooth(d, 0.18, 1.39));
    if (d > 0) col.lerp(color(0xb17259), 0.46 * (1 - smooth(seaEdge(z) - x, 0.2, 1.27)));
    return col.multiplyScalar(1 + noise * (d > 0 ? 0.063 : 0.108));
  }
  // Wide buried brush strokes keep meadow blades out of the water and beach.
  for (const [x, z, u, v, r] of [
    [25.83, 14.98, 31.22, 14.98, 6.36],
    [16.31, 16.97, 19.96, 16.97, 4.35],
    [14, 16.94, 14, 19.35, 2.08],
    [-3, 42, 0, 42, 3.55],
    [0.3, 44.56, 2.36, 44.56, 3.44],
    [-2, 52, 7.27, 52, 5.1],
    [11.02, 50.75, 11.02, 53.7, 2.87],
    [2, 61.69, 10.38, 61.69, 8.28],
    [3, 70.5, 15.4, 70.5, 8.97],
    [16, 58, 16, 64, 3],
    [18.75, 64.36, 18.75, 68.2, 3.76],
    [19.81, 70.78, 19.81, 74.31, 5.25],
    [23.8, 75.08, 26.9, 75.08, 4.42],
  ]) {
    path(
      [
        [x, z],
        [u, v],
      ],
      r,
    );
  }
  path(
    [
      [12.46, 15.6],
      [12.46, 20.57],
      [36.57, 20.57],
      [36.57, 9.43],
      [20.44, 9.43],
      [20.44, 12.47],
      [16.27, 12.47],
      [14.42, 13.65],
      [13.38, 15.72],
    ],
    0.93,
  );
  path(
    [
      [0.12, 39.43],
      [2.88, 39.58],
      [5.3, 42.32],
      [6.41, 45.76],
      [9.34, 47.55],
      [13.18, 48.11],
      [13.21, 52.43],
    ],
    0.99,
  );
  path(
    [
      [17.88, 55.14],
      [18.54, 58.91],
      [19.63, 60.71],
      [22.05, 63.58],
      [23.41, 65.33],
      [25.11, 67.27],
      [25.22, 70.85],
      [29.84, 71.26],
      [30.09, 78.89],
      [0, 78.68],
    ],
    1.17,
  );

  // Thin, tapering strokes catch reflected sky. Group the brighter glints
  // in broken chains rather than spreading an even sparkle over the surface.
  function glint(x, z, w, d, c, y = 0.044) {
    const a = point(x - w, y, z, c, 0.69);
    point(x - w * 0.19, y, z + d, c);
    point(x + w, y, z - d * 0.41, c, 0.85);
    point(x + w * 0.15, y, z - d, c);
    quad(a, a + 1, a + 2, a + 3);
  }
  // Sea stacks and the lower, foam-ringed reefs use distinct silhouettes.
  // Preserve the narrow Surf channel west of the breakwater.
  for (let z = 47; z < 80; z++)
    for (let x = 0; x < 32; x++) {
      const id = map.tile(x, z);
      if (![0x150, 0x152, 0x175, 0x71].includes(id)) continue;
      const large = id === 0x71,
        reef = id === 0x150 || id === 0x152;
      const u = x + (large ? 0 : 0.5),
        v = z + (large ? 0 : 0.5);
      lay.stack({
        x: u,
        z: v,
        h: large ? 2.1 : reef ? 0.8 : 1.25,
        r: large ? 1.25 : range(0.66, 0.78),
        warm: reef ? 0.15 : 0.45,
        cap: large || random() < 0.35 ? 0.9 : 0,
      });
    }
  // Salt-worn shells and little coral stars sit clear of the five buried items.
  for (let j = 0; j < 480; j++) {
    const z = range(55, 76.3),
      x = range(edge(surf, z), seaEdge(z));
    if (shore(x, z) < 0.29 || map.solid(Math.round(x), Math.round(z))) continue;
    at(x, z);
    const c = pick([0xffecae, 0xffcd81, 0xe6b275, 0xffefc7]);
    const w = range(0.025, 0.145),
      d = range(0.01, 0.036);
    if (j % 7 !== 0) glint(x, z, w, d, c, 0.037);
    if (j % 21 === 1) {
      const a = random() * tau;
      for (let k = 0; k < 5; k++) {
        const t = a + (tau * k) / 5;
        leaf(x, 0.04, z, t, 0.167, 0.001, 0.036, 0xff8052, 0.019);
        bud(x + 0.053 * cos(t), 0.071, z + 0.053 * sin(t), 0.014, 0.012, 0.014, ivory, 5);
      }
    } else if (j % 7 === 0) {
      const a = random() * tau;
      // Fluted cockle, with a buried hinge and a rolled porcelain edge.
      const size = 0.145 + 0.045 * cos(5 * x + z);
      const hinge = point(x, 0.006, z, 0xb55e45);
      for (let k = -5; k <= 5; k++) {
        const b = a + k * 0.19,
          rib = abs(k % 2),
          r = size * (1 - 0.012 * k * k - 0.074 * rib);
        const u = r * cos(b),
          v = r * sin(b);
        const i = point(
          x + 0.57 * u,
          0.081 - 0.021 * rib - 0.001 * k * k,
          z + 0.57 * v,
          mix(c, coral, 0.24),
          1 - 0.33 * rib,
        );
        point(x + u, 0.05 - 0.008 * rib, z + v, ivory, 1 - 0.24 * rib);
        point(x + 0.93 * u, 0.008, z + 0.93 * v, 0xd69061);
        if (k > -5) {
          cell.i.push(hinge, i, i - 3);
          quad(i - 3, i, i + 1, i - 2);
          quad(i - 2, i + 1, i + 2, i - 1);
        }
      }
    }
  }

  // Low stepped shelves give the beach a cut bank. Gaps are the two sets
  // of stair metatiles. Leave the one-way ledges east of the grass much lower.
  function shelf(line, breaks, high) {
    for (let j = 1; j < line.length; j++) {
      if (breaks.includes(j)) continue;
      const [x, z] = line[j - 1],
        [u, v] = line[j];
      const count = Math.ceil(hypot(u - x, v - z) / 0.71);
      for (let i = 0; i <= count; i++) {
        const a = x + ((u - x) * i) / count,
          b = z + ((v - z) * i) / count;
        at(a, b);
        const h = range(0.42, 0.77) * high + 0.11;
        stone(a, b, 0.52, h, 0.49, true, -0.06, line === bank);
        if (random() < 0.48) plant(a, h - 0.11, b, 0.3);
        // Alternate low split flakes and thicker knobs along the sand cut.
        const flake = line === bank ? 0.5 + 0.5 * sin(a * 3.1 - b * 2.3) : 0;
        stone(a - 0.29, b + 0.21, 0.29 - 0.095 * flake, h * (0.52 - 0.22 * flake), 0.35 - 0.073 * flake);
      }
    }
  }
  shelf(cape, [], 1.21);
  shelf(bank, [3, 17], 0.97);
  aside([cells], () =>
    shelf(
      [
        [28, 48.87],
        [28, 55],
        [30, 55],
        [30, 57],
        [33, 57],
      ],
      [],
      0.34,
    ),
  );
  for (const [x, z] of [
    [16.5, 54],
    [28.5, 70],
  ]) {
    at(x, z);
    for (let i = 0; i < 4; i++) {
      const v = z - 0.48 + i * 0.31;
      board(x, 0, v, 1.82, 0.089 - i * 0.013, 0.305, i % 2 ? 0xe1c292 : 0xffddad);
      for (const side of [-1, 1]) board(x + side * 0.86, 0.02, v, 0.12, 0.13 - i * 0.019, 0.31, 0xb48a6a);
    }
  }

  // Individual lily pads have a notch and a cupped edge. Small rushes
  // break the reflection at the pond margin and around the rain pools.
  function lily(x, z, s) {
    const a = range(0, tau);
    const k = point(x, 0.062, z, 0x398a58);
    for (let i = 0; i <= 10; i++) {
      const t = a + i * 0.57;
      point(x + s * cos(t), 0.074 + 0.018 * sin(3 * t), z + s * sin(t), 0x95c84d);
      if (i) cell.i.push(k, k + i + 1, k + i);
    }
    if (random() < 0.21) daisy(x, 0.113, z, 0.106, 0xffabb4);
  }
  for (const [x, z, w, d] of [
    [18.5, 5.5, 0.96, 0.87],
    [21.5, 7.5, 0.99, 0.86],
    [27.5, 6.5, 0.97, 0.81],
    [28.7, 2.65, 1.02, 0.98],
    [29.43, 3.43, 1, 0.94],
  ]) {
    at(x, z);
    path(
      [
        [x - 0.22, z],
        [x + 0.22, z],
      ],
      0.68,
    );
    form(
      x,
      0.016,
      z,
      w,
      0.019,
      d,
      [
        [0, 1, 0x638d66],
        [0.52, 0.94, 0xe4d492],
        [0.82, 0.89, 0x6fc3b6],
        [1, 0.71, 0x6aaabd],
      ],
      18,
      0.092,
    );
    glint(x, z, 0.51, 0.028, 0xaeefe2, 0.042);
    glint(x - 0.26, z + 0.12, 0.24, 0.017, 0xfff4cd, 0.042);
  }
  for (const [x, z] of [
    [13.2, 15.29],
    [14.3, 20.71],
    [18.35, 12.63],
    [20.25, 19.1],
    [21.11, 10.2],
    [27.09, 10.07],
    [27.79, 20.45],
    [34.55, 9.57],
    [36.5, 13.29],
    [35.57, 19],
    [33.2, 20.67],
  ]) {
    at(x, z);
    for (let i = 0; i < 6; i++)
      lily(
        x + 0.34 * cos(i * 2.4) * Math.sqrt(i),
        z + 0.28 * sin(i * 2.4) * Math.sqrt(i),
        range(0.113, 0.26),
      );
  }
  for (let i = 0; i < 110; i++) {
    const side = i % 4;
    const x = side < 2 ? range(side ? 12 : 20, 37) : side === 2 ? 37.52 : 11.53;
    const z = side < 2 ? (side ? 21.52 : 8.47) : range(side === 2 ? 9 : 15, 21.4);
    if ((z < 9 && (abs(x - 24.5) < 1.6 || abs(x - 29) < 0.8)) || (z > 21 && abs(x - 30.5) < 1.45)) continue;
    at(x, z);
    plant(x, 0, z, range(0.21, 0.54));
    if (random() < 0.42) {
      const s = range(0.42, 0.84);
      post(x, z, 0, s, 0.016, 0x738831, 5);
      bud(x, s, z, 0.049, 0.132, 0.049, 0xaa5734);
    }
  }

  // Cross-grain planks turn through both elbows of the floating boardwalk.
  // Short posts and loose rope stay at the outside edges of the twin battle.
  function deck(x, z, w, d, across) {
    at(x, z);
    const length = across ? w : d,
      width = across ? d : w;
    const count = Math.round(length / 0.32);
    board(x, -0.083, z, w, 0.135, d, 0x5b3531);
    for (let i = 0; i < count; i++) {
      const t = length * ((i + 0.5) / count - 0.5),
        l = range(-0.03, 0.03),
        b = length / count - 0.014;
      const c = pick([0xd79353, 0xe9a85e, 0xc9814c, 0xf0b767, 0xd99855]);
      const u = across ? x + t : x,
        v = across ? z : z + t;
      board(u, 0.017, v, across ? b : w + l, range(0.057, 0.065), across ? d + l : b, c, 0.017);
      for (const side of [-1, 1]) {
        const f = side * (width / 2 - 0.17);
        post(across ? u : x + f, across ? z + f : v, 0.077, 0.017, 0.029, ink, 6);
      }
      const q = range(-0.55, 0.55),
        g = range(-0.11, 0.11);
      if (across)
        sweep(
          [
            [u + g, 0.083, v + q - 0.3],
            [u + g + 0.011, 0.083, v + q],
            [u + g, 0.083, v + q + 0.2],
          ],
          [0.003, 0.011, 0.003],
          wood,
          4,
        );
      else glint(u + q, v + g, 0.28, 0.011, wood, 0.084);
    }
  }
  deck(24.5, 12.5, 2, 8, false);
  deck(27.5, 15.5, 4, 2, true);
  deck(30.5, 18, 2, 7, false);
  deck(13, 51.5, 3.4, 2, true);
  function mooring(x, z, h) {
    post(x, z, -0.04, h, 0.106, oak);
    post(x, z, h - 0.2, 0.08, 0.118, marine);
    for (const k of [0, 0.043]) post(x, z, h - 0.22 + k, 0.036, 0.126, 0xeac47e);
    post(x, z, h - 0.065, 0.06, 0.116, wood);
    post(x, z, h - 0.009, 0.013, 0.083, honey);
  }
  for (const [x, z, u, v, n] of [
    [23.57, 8.68, 23.57, 16.41, 4],
    [25.43, 8.68, 25.43, 14.59, 3],
    [29.56, 16.45, 29.56, 21.36, 3],
    [31.44, 14.58, 31.44, 21.36, 4],
    [25.43, 14.59, 31.44, 14.58, 3],
    [23.57, 16.41, 29.56, 16.45, 3],
    [11.43, 50.65, 14.24, 50.65, 2],
  ]) {
    for (let i = 0; i <= n; i++) {
      const dx = (u - x) / n,
        dz = (v - z) / n,
        a = x + i * dx,
        b = z + i * dz;
      at(a, b);
      if ((i && i < n) || x === u || z < 14 || z > 40) mooring(a, b, 0.58);
      if (i < n && (z < 16 || x === u || z > 40))
        sweep(
          [
            [a, 0.43, b],
            [a + dx * 0.48, 0.263, b + dz * 0.48],
            [a + dx, 0.43, b + dz],
          ],
          0.026,
          0xb57842,
        );
    }
  }
  at(12, 52);
  mooring(11.45, 52.35, 0.7);
  mooring(14.21, 52.35, 0.66);
  for (const r of [0.26, 0.19, 0.12]) ring(13.8, 0.111, 52, r, 0.032, honey, true);

  function lifering(x, y, z, s) {
    ring(x, y, z, s, 0.239 * s, ivory);
    for (let j = 0; j < 4; j++) {
      const a = (j * PI) / 2;
      sweep(
        [a - 0.24, a, a + 0.24].map((t) => [x + s * cos(t), y + s * sin(t), z]),
        s * 0.257,
        coral,
        9,
      );
    }
  }

  // Graphics 88 is the live launch, including the docked pose.
  // Brass-framed arched lights with painted reflections, divided panes and
  // visibly deep sills. The same opening profile is used for both front doors.
  function arch(x, y, z, w, h, c) {
    const r = w * 0.5;
    const base = point(x - r, y, z, c, 0.7);
    point(x + r, y, z, c, 0.78);
    for (let i = 0; i <= 12; i++) {
      const a = (i * PI) / 12;
      point(x + r * cos(a), y + h - r + r * sin(a), z, c, 1 + 0.1 * sin(a));
      cell.i.push(base, base + i + 1, base + i + 2);
    }
  }
  function opening(x, z, w, door, shop) {
    const y = door ? 0.035 : 0.69,
      h = door ? 1.96 : 1.24;
    const trim = shop ? oak : marine;
    arch(x, y, z, w + 0.21, h + 0.11, trim);
    arch(x, y + 0.035, z + 0.019, w + 0.108, h + 0.028, door ? ink : ivory);
    arch(x, y + 0.076, z + 0.042, w, h - 0.067, door ? 0x183742 : 0x33647a);
    const line = [[x + w * 0.5, y, z + 0.065]];
    for (let j = 0; j <= 12; j++) {
      const a = (j * PI) / 12;
      line.push([x + w * 0.5 * cos(a), y + h - w * 0.5 + w * 0.5 * sin(a), z + 0.065]);
    }
    line.push([x - w * 0.5, y, z + 0.065]);
    sweep(line, 0.045, door ? honey : trim);
    if (door) {
      for (let i = -2; i <= 2; i++)
        board(x + i * 0.18, 0.07, z + 0.075, 0.171, 1.06, 0.045, shop ? 0x226961 : 0x9d5432);
      board(x, 0.97, z + 0.093, 0.94, 0.081, 0.064, trim);
      bud(x + 0.308, 0.839, z + 0.16, 0.061, 0.061, 0.055, honey);
      board(x, 0, z + 0.198, 1.22, 0.086, 0.45, 0xd5b287);
    }
    const base = door ? 1.136 : y + 0.099,
      height = y + h - base;
    arch(x, base, z + 0.101, w * 0.83, height - 0.075, shop ? 0xffc274 : 0x83cfdb);
    board(x, base + 0.28, z + 0.119, w * 0.9, 0.052, 0.052, ivory);
    board(x, base, z + 0.122, 0.048, height - 0.055, 0.059, ivory);
    for (const s of [-0.23, 0.12]) {
      sweep(
        [
          [x + s * w, base + 0.39, z + 0.115],
          [x + (s + 0.127) * w, base + 0.53, z + 0.115],
        ],
        0.019,
        0xffffdc,
        5,
      );
    }
    if (!door) board(x, y - 0.091, z + 0.045, w + 0.37, 0.106, 0.26, ivory);
  }

  // Courses of overlapping scalloped tiles. Each has a rounded barrel,
  // a lifted lip and a dark return at the eave, with separate ridge caps.
  function roof(x, y, z, width, depth, shop) {
    const tiles = shop ? [0xe34f3d, 0xf36b51, 0xdb4142, 0xe45544] : [0xd98937, 0xf0af53, 0xd8933b, 0xee9f43];
    const count = shop ? 23 : 19;
    const pitch = width / count;
    // A long low rear slope leaves a line of sight to the path at the back.
    const ridge = z + 0.48,
      peak = y + 0.7;
    for (const side of [-1, 1]) {
      const eave = z + side * depth * 0.5,
        base = side === 1 ? y : 1.47;
      const profile = (t) => base + (peak - base) * t - 0.11 * sin(PI * t);
      const end = (t) => eave + (ridge - eave) * t;
      for (let row = 0; row < 6; row++) {
        for (let i = 0; i < count; i++) {
          const u = x - width / 2 + i * pitch;
          // Salt bleaching gathers in broad patches across adjacent courses.
          const wash = 0.5 + 0.29 * sin(u * 2.3 + row * 0.64) + 0.21 * cos(u * 3.7 - row * 0.41);
          const c = mix(pick(tiles), shop ? 0xffaf79 : 0xffdb84, 0.24 * wash);
          const first = cell.p.length / 3;
          for (const [delta, k] of [
            [-0.035, 0.42],
            [-0.035, 1],
            [0.18, 0.91],
          ]) {
            const t = row / 6 + delta;
            for (let j = 0; j <= 4; j++) {
              const arch = sin((PI * j) / 4);
              const h = profile(t) + 0.064 * arch + (k === 1 ? 0.049 : k < 0.5 ? -0.018 : 0);
              point(u + (pitch * j) / 4, h, end(t) + side * (0.047 * arch), c, k * (0.86 + 0.14 * arch));
            }
          }
          for (let j = 0; j < 10; j++) {
            if (j === 4 || j === 9) continue;
            const b = first + j;
            if (side > 0) quad(b, b + 1, b + 6, b + 5);
            else quad(b, b + 5, b + 6, b + 1);
          }
        }
      }
      board(x, base - 0.22, eave, width + 0.047, 0.197, 0.188, shop ? oak : marine, 0.048);
      board(x, base - 0.126, eave + side * 0.084, width + 0.055, 0.057, 0.053, ivory);
      for (let i = 0; i < count; i += 2)
        board(x - width / 2 + (i + 0.5) * pitch, base - 0.286, eave - side * 0.16, 0.108, 0.128, 0.41, wood);
      for (const s of [-1, 1]) {
        const a = x + s * (width / 2 - 0.263);
        const k = cell.p.length / 3;
        for (let j = 0; j <= 6; j++) {
          point(a, 1.32, end(j / 6), shop ? oak : marine);
          point(a, profile(j / 6), end(j / 6), shop ? 0xcb5841 : 0xb97035);
          const b = k + 2 * j;
          if (j && s === side) quad(b - 2, b, b + 1, b - 1);
          if (j && s !== side) quad(b - 2, b - 1, b + 1, b);
        }
        sweep(
          [0, 0.28, 0.58, 1].map((t) => [a, profile(t) + 0.053, end(t)]),
          0.076,
          shop ? 0xab3c34 : marine,
        );
      }
    }
    for (let i = 0; i < count; i++) {
      const u = x - width / 2 + i * pitch;
      sweep(
        [
          [u, peak + 0.046, ridge],
          [u + pitch + 0.013, peak + 0.046, ridge],
        ],
        [0.153, 0.129],
        shop ? 0xcf3e35 : 0xbd6035,
        10,
      );
    }
  }
  function cottage(x, z, shop) {
    const center = x + (shop ? 0.5 : 0),
      w = shop ? 5.76 : 4.71;
    const face = z - 0.53,
      back = z - 2.23;
    const depth = face - back,
      mid = (face + back) / 2;
    at(center, mid);
    board(center, -0.07, mid, w, 1.52, depth, shop ? 0xffdd99 : 0x498b8a, 0.086);
    board(center, 1.38, mid + depth * 0.29, w, 0.89, depth * 0.42, shop ? 0xffdd99 : 0x498b8a, 0.055);
    for (let i = 0; i < 11; i++)
      board(
        center,
        0.23 + i * 0.18,
        face,
        w - 0.024,
        0.178,
        0.057,
        shop ? pick([0xffdfaa, 0xffe5b6]) : pick([0x40858a, 0x3a7f88, 0x438e94]),
      );
    board(center, 0.04, mid, w + 0.079, 0.32, depth + 0.13, ink);
    const stones = shop ? 13 : 11;
    for (let i = 0; i < stones; i++)
      board(
        center + w * ((i + 0.5) / stones - 0.5),
        0.083,
        face + 0.053,
        w / stones - 0.022,
        0.26,
        0.15,
        pick([0xc88463, 0xab6b56, 0xbb866b]),
        0.06,
      );
    for (const s of [-1, 1]) {
      const u = center + s * (w * 0.5 - 0.08);
      board(u, 0.13, face, 0.186, 2.1, 0.214, shop ? oak : ivory);
      board(u, 0.21, back + 0.025, 0.12, 1.17, 0.17, oak);
    }
    board(center, 0.43, mid, w + 0.08, 0.09, depth + 0.13, shop ? wood : ivory);
    for (const dx of shop ? [-1.39, 1.35, 2.48] : [-1.48, 1.48]) {
      const a = x + dx;
      opening(a, face + 0.038, shop ? 0.778 : 0.91, false, shop);
      if (shop) {
        board(a, 0.399, face + 0.21, 1.047, 0.278, 0.41, 0xaf4f38, 0.048);
        board(a, 0.566, face + 0.21, 1.104, 0.11, 0.432, honey);
        for (let i = -1; i <= 1; i++) {
          plant(a + i * 0.32, 0.57, face + 0.29, 0.31, 8);
          daisy(a + i * 0.32, 0.82 + range(-0.05, 0.1), face + 0.428, 0.154, pick(petals), true);
        }
      }
    }
    opening(x, face + 0.057, 0.96, true, shop);
    roof(center, 2.43, mid + 0.095, w + 0.51, depth + 0.79, shop);
    if (shop) {
      // Rose-and-cream canvas wraps over the door in a shallow ogee.
      for (let j = -4; j <= 4; j++) {
        const u = x + j * 0.21,
          c = j % 2 ? ivory : 0xed6356;
        let prev;
        for (const [h, d] of [
          [2.248, 0.04],
          [2.233, 0.35],
          [2.16, 0.53],
          [2.08, 0.68],
          [1.97, 0.74],
        ]) {
          const a = point(u - 0.105, h, face + d, c);
          point(u + 0.105, h, face + d, c);
          if (prev !== undefined) quad(prev, a, a + 1, prev + 1);
          prev = a;
        }
        // Bias binding follows the scallop and turns under its hem.
        for (let k = -3; k <= 3; k++) {
          const q = k / 3,
            dip = (1 - q * q) ** 0.5,
            a = u + 0.105 * q;
          const i = point(a, 1.97, face + 0.74, c);
          point(a, 1.931 - 0.115 * dip, face + 0.743 + 0.024 * dip, c, 0.87);
          point(a, 1.905 - 0.115 * dip, face + 0.745 + 0.024 * dip, honey);
          point(a, 1.92 - 0.115 * dip, face + 0.705 + 0.024 * dip, oak);
          if (k > -3) for (let b = i; b < i + 3; b++) quad(b - 4, b - 3, b + 1, b);
        }
      }
      bud(x, 2.81, face + 0.46, 0.635, 0.631, 0.305, marine, 16);
      ring(x, 2.81, face + 0.677, 0.561, 0.041, honey);
      daisy(x, 2.81, face + 0.76, 0.46, 0xffe4b0, true);
      // Carved sprays splay out of the painted surround onto the roof.
      for (const side of [-1, 1]) {
        for (const [reach, rise, w] of [
          [0.87, 0.49, 0.145],
          [1.14, 0.24, 0.18],
          [0.99, -0.075, 0.125],
        ]) {
          const i = point(x + side * 0.39, 2.68, face + 0.5, marine);
          const u = x + side * (reach + 0.39) * 0.5,
            h = 2.68 + 0.55 * rise;
          point(u, h - w, face + 0.47, jade);
          point(u, h, face + 0.606, 0x9acc69);
          point(u, h + w, face + 0.46, 0x439e76);
          point(x + side * reach, 2.68 + rise, face + 0.29, 0xbad76b);
          for (const [a, b, d] of [
            [0, 1, 2],
            [0, 2, 3],
            [1, 4, 2],
            [2, 4, 3],
          ])
            cell.i.push(i + a, i + (side > 0 ? b : d), i + (side > 0 ? d : b));
        }
      }
      for (const s of [-1, 1]) {
        const a = x + s * 0.831;
        sweep(
          [
            [a, 1.47, face + 0.07],
            [a, 2.027, face + 0.636],
          ],
          0.036,
          wood,
        );
        post(a, face + 0.61, 1.71, 0.36, 0.024, oak);
        bud(a, 1.687, face + 0.61, 0.096, 0.165, 0.089, 0xffbd40);
        post(a, face + 0.61, 1.788, 0.052, 0.112, marine);
      }
    } else {
      lifering(x + 0.81, 1.319, face + 0.23, 0.23);
      // Weatherboard lookout, glazed roundel and copper gull vane.
      bud(x, 2.609, face + 0.456, 0.494, 0.504, 0.321, marine, 15);
      ring(x, 2.609, face + 0.749, 0.361, 0.053, ivory);
      bud(x, 2.609, face + 0.758, 0.312, 0.312, 0.066, 0x63bdd0, 12);
      board(x, 2.288, face + 0.829, 0.045, 0.646, 0.04, honey);
      board(x, 2.585, face + 0.832, 0.656, 0.048, 0.04, honey);
      board(x - 1.5, 2.11, mid + 0.18, 0.48, 1.41, 0.5, 0x965441, 0.056);
      board(x - 1.5, 3.462, mid + 0.18, 0.59, 0.142, 0.63, 0xc67446);
      board(x - 1.5, 3.597, mid + 0.18, 0.438, 0.03, 0.47, ink);
      post(x + 0.53, mid + 0.58, 3.19, 0.632, 0.038, marine);
      // A forked signal pennant bends around the vane spindle.
      post(x + 0.53, mid + 0.58, 3.39, 0.068, 0.066, honey);
      for (const [dx, dy, dz, h] of [
        [0, 0, 0, 0.31],
        [0.23, 0.04, 0.085, 0.32],
        [0.5, 0.01, 0.1, 0.29],
        [0.71, -0.06, 0.018, 0.28],
        [0.94, -0.04, -0.063, 0.26],
        [1.21, 0.045, -0.08, 0.31],
      ]) {
        const u = x + 0.53 + dx,
          v = mid + 0.58 + dz,
          top = 3.77 + dy;
        const i = point(u, top, v, 0xff9761);
        point(u - (dx > 1 ? 0.22 : 0), top - h * 0.51, v + 0.027, coral);
        point(u, top - h, v, 0xb33137);
        if (dx) {
          quad(i - 3, i - 2, i + 1, i);
          quad(i - 2, i - 1, i + 2, i + 1);
        }
      }
      bud(x + 0.53, 3.854, mid + 0.58, 0.1, 0.12, 0.1, honey);
      for (const s of [-1, 1])
        sweep(
          [
            [x + 0.53, 3.85, mid + 0.58],
            [x + 0.53 + s * 0.2, 4.063, mid + 0.58],
            [x + 0.53 + s * 0.44, 4.107, mid + 0.527],
          ],
          [0.047, 0.086, 0.008],
          ivory,
        );
      board(x - 1.4, 0.42, face + 0.135, 1.42, 0.134, 0.31, wood);
    }
  }
  for (const { x, z, to } of map.warps) {
    if (to === "17.0" || to === "17.1") cottage(x, z, to === "17.1");
  }
  for (const { x, z } of map.signs) {
    // The remaining background events are hidden pickups.
    if (map.tile(x, z) === 3 || map.tile(x, z) === 0x1b) sign(x, z);
  }

  // Tilted tufts concentrate a dark band at the roots of encounter grass.
  // Match all three encounter tile types, including the fringes in the west.
  function thicket(x, z) {
    for (let j = 0; j < 19; j++) {
      const u = x + range(-0.47, 0.47),
        v = z + range(-0.47, 0.47);
      const bend = sin(4 * u + 2 * v) * 0.25;
      const h = range(0.29, 0.55) + bend * 0.21;
      for (let k = 0; k < 4; k++) {
        const a = k * 2.4 + range(-0.52, 0.52);
        const dx = h * (cos(a) * 0.59 + 0.26 + bend),
          dz = h * (sin(a) * 0.7 - 0.08);
        const w = range(0.036, 0.059),
          s = w * sin(a),
          t = w * cos(a);
        const c = pick([0x4b9831, 0x25894d, 0x66ac30]);
        const i = point(u + s, -0.013, v - t, 0x114339);
        point(u - s, -0.013, v + t, 0x15573d);
        point(u + dx * 0.37 + s * 0.76, h * 0.69, v + dz * 0.34 - t * 0.76, c, 0.82);
        point(u + dx * 0.37 - s * 0.76, h * 0.69, v + dz * 0.34 + t * 0.76, c);
        point(u + dx, h * range(0.88, 1.18), v + dz, 0xc4df48);
        quad(i, i + 1, i + 3, i + 2);
        cell.i.push(i + 2, i + 3, i + 4);
      }
    }
  }
  // Layered rosettes along the exposed root line and mossy stone margins.
  function shrub(x, y, z, s) {
    form(
      x,
      y,
      z,
      s,
      s * 0.93,
      s * 0.81,
      [
        [0, 0.88, 0x143d42],
        [0.41, 1, 0x287248],
        [0.77, 0.81, 0x539839],
        [1, 0.43, 0x9fc447],
      ],
      8,
      0.15,
    );
    for (let j = 0; j < 23; j++) {
      const a = j * 2.4,
        t = j / 23,
        r = s * (0.67 - t * 0.51);
      leaf(
        x + r * cos(a),
        y + s * (0.19 + t * 0.61),
        z + 0.92 * r * sin(a),
        a,
        s * range(0.38, 0.64),
        s * (t - 0.17) * 0.52,
        s * 0.151,
        mix(0x297f4a, 0xacce39, t),
        s * 0.21,
      );
    }
  }
  function forest(x, z) {
    const t = map.tile(x, z);
    return (
      map.solid(x, z) &&
      ((t >= 0x1d4 && t <= 0x1f5) || t === 0xc6 || t === 0xc7 || t === 0x16 || t === 0x17 || t === 0x40)
    );
  }
  // Offset the tall crowns behind a lower, irregular margin, especially on
  // the camera side of paths. The three portals have their own branch work.
  const portals = [
    [10.5, 30, 1],
    [10.5, 38, -1],
    [32.5, 42, -1],
  ];
  const grove = [];
  for (let j = 0; j < 2800; j++) {
    const u = random() * map.width - 0.5,
      v = random() * map.height - 0.5;
    const x = Math.round(u),
      z = Math.round(v);
    if (!forest(x, z) || !forest(x, z - 1) || !forest(x, z - 2)) continue;
    if ((x < 1 && v > 36) || z < 2 || portals.some(([a, b]) => hypot(u - a, v - b) < 2.54)) continue;
    if (v > 30 && v < 35 && abs(u - 10.5) < 3.21) continue;
    const s = range(0.82, 1.33);
    if (grove.some(([a, b, h]) => hypot(a - u, b - v) < 1.91 * (h + s))) continue;
    if ((!forest(x - 1, z) && x !== 0) || (!forest(x + 1, z) && x !== 39)) continue;
    grove.push([u, v, s]);
    // Limit the crown's projected spread near north-facing clearings.
    // Keep full-size trees in deeper stands and smaller ones by the water.
    let size = s;
    for (let b = z - 5; b <= z + 2; b++)
      for (let a = x - 3; a <= x + 3; a++) {
        if (map.solid(a, b)) continue;
        const dx = u - a,
          dz = v - b;
        while (size > 0.49 && hypot(dx, dz - 2 * size + 1.28) < 2.85 * size) size -= 0.042;
      }
    tree(u, v, size);
  }
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const id = map.tile(x, z);
      at(x, z);
      if (id === 0xd || id === 0x1c6 || id === 0x1c7) thicket(x, z);
      if (id === 4 || id === 0x206 || id === 0x207) {
        const c = pick(petals);
        for (let i = 0; i < 14; i++) {
          const a = random() * tau,
            r = Math.sqrt(random()) * 0.52;
          const u = x + cos(a) * r,
            v = z + sin(a) * r;
          if (i % 3 === 0) plant(u, 0, v, 0.18, 6);
          flower(u, v, i % 4 ? c : pick(petals));
        }
      }
      if (id === 0x149) {
        // Whitewashed boundary fence beside the woods.
        post(x, z, 0, 0.67, 0.117, 0xccb794, 7);
        post(x, z, 0.58, 0.146, [0.146, 0.107], ivory, 7);
        for (const y of [0.209, 0.437]) board(x, y, z - 0.054, 1.003, 0.108, 0.136, 0xf3d79d);
        plant(x - 0.24, 0, z + 0.11, 0.27);
      }
      if (forest(x, z)) {
        if (portals.some(([a, b]) => abs(x - a) < 1.84 && abs(z - b) < 1.06)) continue;
        const margin = !forest(x + 1, z) || !forest(x - 1, z) || !forest(x, z - 1) || !forest(x, z + 1);
        if (!margin && random() < 0.72) continue;
        const u = x + range(-0.12, 0.12),
          v = z + range(-0.14, 0.14);
        const s = !forest(x, z - 1) ? range(0.48, 0.65) : range(0.7, margin ? 0.81 : 1.22);
        if (margin && random() < 0.38) {
          stone(u, v, 0.57, s, 0.55, true);
          plant(u + 0.16, s * 0.75, v + 0.12, 0.42);
        } else {
          const inDoorway = portals.some(([a, b, side]) => side < 0 && abs(a - x) < 1 && z === b - 2);
          shrub(u, -0.049, v, inDoorway ? 0.36 : s);
        }
        if (margin) plant(u - 0.28, 0, v + 0.32, 0.422);
      }
    }

  // Players approach the two south mouths under boughs. At the north end,
  // tall boughs would hide the player, so the same lanterns sit on stumps.
  for (const [x, z, back] of portals) {
    at(x, z);
    for (const s of [-1, 1]) {
      const u = x + 1.59 * s,
        c = 0x633839;
      if (back > 0) {
        post(u, z, 0, 0.613, [0.284, 0.203], c);
        post(u, z, 0.56, 0.084, 0.237, wood);
        post(u, z, 0.634, 0.24, 0.12, 0xffba37, 6);
        post(u, z, 0.723, 0.09, 0.129, 0xfff9a1, 6);
        post(u, z, 0.867, 0.16, [0.223, 0.034], marine, 6);
        for (let j = 0; j < 5; j++)
          plant(u + s * range(-0.37, 0.49), 0, z + range(-0.47, 0.56), range(0.27, 0.51));
        continue;
      }
      sweep(
        [
          [u, -0.12, z],
          [u, 0.4, z],
          [u + s * 0.124, 1.18, z + 0.03],
          [u, 2.14, z + 0.16],
          [u - s * 0.48, 2.98, z],
          [x + s * 0.2, 3.33, z + back * 0.57],
        ],
        [0.623, 0.439, 0.366, 0.329, 0.24, 0.084],
        c,
        11,
      );
      for (let j = 0; j < 7; j++) {
        const a = j * 0.89;
        sweep(
          [
            [u + 0.27 * cos(a), 1.43, z + 0.25 * sin(a)],
            [u + 0.44 * cos(a), 0.359, z + 0.42 * sin(a)],
            [u + 0.607 * cos(a), 0.07, z + 0.799 * sin(a)],
            [u + 0.71 * cos(a), -0.1, z + 1.09 * sin(a)],
          ],
          [0.071, 0.143, 0.091, 0.023],
          j % 2 ? 0x754433 : 0x855034,
        );
      }
      shrub(u + s * 0.44, 0.015, z, 0.73);
      shrub(u + s * 0.242, 2.56, z, 1.32);
      shrub(u - s * 0.61, 2.91, z + back * 0.27, 0.94);
      for (let j = 0; j < 6; j++) {
        const a = u + s * range(-0.95, 0.91),
          b = z + 0.79 + range(-0.16, 0.14);
        const h = range(0.36, 1.17);
        sweep(
          [
            [a, 3.45, b - 0.262],
            [a, 3.07, b],
            [a + 0.079, 3.14 - h, b],
          ],
          0.022,
          0x31583a,
          5,
        );
        for (let k = 0; k < 8; k++)
          leaf(a + 0.06, 3.34 - (h * k) / 8, b, k % 2 ? 0.3 : 2.98, 0.184, -0.16, 0.074, 0x82ac31, 0.034);
      }
      // Brass oil lamps tucked against the jambs.
      const p = u - s * 0.293,
        q = z + 0.441;
      sweep(
        [
          [u, 2.21, z],
          [p, 2.28, q],
          [p, 2.071, q],
        ],
        0.045,
        marine,
      );
      post(p, q, 1.666, 0.107, [0.167, 0.19], ink, 6);
      post(p, q, 1.755, 0.269, [0.144, 0.127], 0xffb128, 6);
      post(p, q, 1.818, 0.124, 0.146, 0xffed91, 6);
      post(p, q, 1.987, 0.148, [0.244, 0.05], marine, 6);
      for (let j = 0; j < 6; j++)
        plant(u + s * range(-0.38, 0.5), 0.008, z + range(-0.78, 0.8), range(0.25, 0.48));
    }
    for (let j = 0; j < 13; j++) {
      const u = x + range(-0.86, 0.86),
        v = z - back * range(-0.23, 1.96);
      form(
        u,
        -0.018,
        v,
        0.24,
        0.066,
        0.16,
        [
          [0, 0.99, 0x5e4843],
          [0.74, 1, 0x95705b],
          [1, 0.81, 0xc09f75],
        ],
        7,
        0.122,
      );
    }
  }

  // Rich turned soil and empty furrows between the planted berry slots.
  const fruit = { 10: 0xf9503c, 12: 0xffbc44, 13: 0x5997ff, 15: 0xff9185, 18: 0x5997ff, 20: 0xf9503c };
  for (const { id, x, z, gfx } of map.events) {
    at(x, z);
    if (gfx === 60) {
      form(
        x,
        0,
        z,
        0.59,
        0.097,
        0.56,
        [
          [0, 1, 0x553139],
          [0.67, 0.97, 0x8c4c30],
          [1, 0.74, 0x763f32],
        ],
        11,
        0.069,
      );
      for (let j = 0; j < 4; j++) {
        const a = x - 0.27 + 0.18 * j;
        sweep(
          [
            [a, 0.081, z - 0.325],
            [a, 0.104, z],
            [a, 0.075, z + 0.334],
          ],
          0.039,
          0xb87241,
          6,
        );
      }
      if (fruit[id]) {
        plant(x, 0.072, z, 0.443);
        post(x, z, 0.06, 0.6, [0.082, 0.045], oak);
        shrub(x, 0.35, z, 0.396);
        for (let i = 0; i < 6; i++) {
          const a = (i * PI) / 3 + 0.35,
            u = x + 0.329 * cos(a),
            v = z + 0.317 * sin(a);
          bud(u, 0.586, v, 0.12, 0.141, 0.12, fruit[id]);
          leaf(u, 0.71, v, a + 0.75, 0.159, 0.06, 0.054, 0x97c43b, 0.048);
        }
      }
    } else if (gfx === 82) {
      post(x, z, 0, 0.843, [0.122, 0.059], oak);
      shrub(x, 0.51, z, 0.43);
      shrub(x, 0.76, z, 0.29);
      plant(x, 0.008, z, 0.26);
    } else if (gfx === 59) {
      form(
        x,
        0.284,
        z,
        0.174,
        0.174,
        0.174,
        [
          [-1, 0.26, ivory],
          [-0.61, 0.82, ivory],
          [-0.14, 1, ivory],
          [-0.12, 1.02, ink],
          [0.14, 1.02, ink],
          [0.16, 1, coral],
          [0.67, 0.77, coral],
          [1, 0.24, coral],
        ],
        12,
      );
      bud(x, 0.284, z + 0.169, 0.074, 0.074, 0.036, ink);
      bud(x, 0.284, z + 0.197, 0.045, 0.045, 0.019, ivory);
      plant(x, 0.013, z - 0.09, 0.214, 6);
    }
  }

  // A cooler interior behind the south portals. The curved walls and ribs
  // recede into the mass of the woods, starting beyond the actual warp.
  for (const [x, z] of portals.slice(1)) {
    at(x, z);
    for (let j = 0; j <= 5; j++) {
      const t = j / 5,
        a = cell.p.length / 3;
      for (let i = 0; i <= 18; i++) {
        const angle = (PI * i) / 18,
          r = 1 - 0.31 * t + 0.046 * sin(i * 1.3 + j);
        const h = 2.92 * r * sin(angle);
        point(
          x + 1.46 * r * cos(angle),
          h - 0.025,
          z - 0.31 - 1.69 * t,
          mix(0x245542, 0x132538, t),
          0.41 + 0.6 * cos(angle) ** 2,
        );
        if (i && j) quad(a + i - 20, a + i - 1, a + i, a + i - 19);
      }
      if (j === 5) {
        const middle = point(x, 0.66, z - 2.21, 0x132739);
        for (let i = 0; i < 18; i++) cell.i.push(middle, a + i, a + i + 1);
        cell.i.push(middle, a + 18, a);
      }
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const u = x + s * (1.17 - 0.062 * j),
          v = z - 0.48 - j * 0.32;
        plant(u, 0.005, v, 0.45);
        bud(u - s * 0.27, 0.51 + 0.41 * sin(j * 4.1), v, 0.031, 0.034, 0.031, 0xffda68);
      }
      // Copper clasps, ivy and hanging clusters at the spring of the arch.
      for (let i = 0; i < 8; i++) {
        const u = x + s * (0.23 + i * 0.209),
          v = z + 0.16 + 0.21 * sin(i * 1.21);
        const h = 2.72 + 0.22 * cos(5 * i);
        sweep(
          [
            [u, 3.34, v - 0.27],
            [u, 2.91, v],
            [u + 0.143, h, v],
          ],
          0.023,
          0x244b3c,
          5,
        );
        for (let k = 0; k < 7; k++)
          leaf(u + 0.08, h + 0.063 * k, v, k % 2 ? 0.45 : 2.78, 0.237, -0.117, 0.092, 0x60a33d, 0.08);
        if (i % 3 === 1) bud(u + 0.144, h - 0.07, v, 0.049, 0.102, 0.049, honey);
      }
    }
  }

  // Small working details around the two doorways. Keep the public side of
  // the shop clear for the florist, and the landing clear for the rival.
  for (const [x, z] of [
    [3.24, 18.06],
    [8.04, 18.07],
    [4.53, 15.04],
    [6.28, 15.06],
    [7.56, 15.07],
  ]) {
    at(x, z);
    form(
      x,
      0,
      z,
      0.268,
      0.462,
      0.267,
      [
        [0, 0.68, 0x6e4039],
        [0.78, 0.91, 0xe16c42],
        [0.79, 1, 0x9d4834],
        [0.93, 1, 0xf5a555],
        [1, 0.84, 0x683d36],
      ],
      10,
    );
    plant(x, 0.412, z, 0.388);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4,
        u = x + 0.214 * cos(a),
        v = z + 0.202 * sin(a),
        h = range(0.74, 1.09);
      sweep(
        [
          [x, 0.409, z],
          [u, h, v],
        ],
        0.018,
        0x438447,
        5,
      );
      daisy(u, h, v, 0.114, pick(petals), true);
    }
  }
  at(17, 50);
  for (const s of [-1, 1]) {
    const x = 17 + s * 2.118;
    for (let j = 0; j < 7; j++) board(x, 0.793 + j * 0.146, 49.593, 0.226, 0.122, 0.118, 0xc47142);
    for (let j = 0; j < 4; j++) plant(x - s * 0.26 * j, 0, 49.88, 0.235);
  }
  function barrel(x, z, r) {
    const h = r * 2.64;
    form(
      x,
      0,
      z,
      r,
      h,
      r,
      [
        [0, 0.78, oak],
        [0.4, 1, wood],
        [0.78, 0.95, wood],
        [1, 0.811, honey],
      ],
      12,
    );
    for (const t of [0.15, 0.78]) ring(x, h * t, z, r * 0.923, 0.026, marine, true, 12);
    ring(x, h, z, r * 0.781, 0.023, oak, true, 12);
    for (let i = -1; i <= 1; i++) glint(x, h * 0.18 * i + z, r * 0.73, 0.009, oak, h + 0.006);
  }
  barrel(15.31, 50.14, 0.291);
  barrel(15.81, 50.19, 0.214);
  ring(15.31, 0.814, 50.14, 0.176, 0.042, honey, true, 14);
  // Warm sprays of flowers by the tracks and drifts of sea oats. Taller
  // windblown palms are rooted in the solid headland, clear of the stairs.
  for (const [x, z, r, c] of [
    [14.51, 4.67, 1.2, 0xffd947],
    [21.53, 5.54, 0.83, 0xff9062],
    [31.63, 5.44, 0.87, 0xffcc53],
    [14.65, 23.23, 1.31, 0xffecb6],
    [23, 25.98, 1.29, 0xffa794],
    [8.18, 26.93, 0.96, 0xffbe3c],
    [11.86, 27.52, 0.67, 0xfff6c5],
    [22.63, 42.22, 1, 0xff8f78],
    [25.65, 46.38, 1, 0xffc44d],
    [32, 47, 1.34, 0xffda5a],
    [20.58, 52.97, 0.94, 0xffda47],
    [34.39, 59.84, 1.24, 0xffae60],
    [31.42, 64.66, 1.13, 0xfff1c3],
    [26.71, 64.68, 0.91, 0xff935a],
    [27.23, 68.28, 0.85, 0xffd04b],
    [30.48, 68.79, 0.97, 0xff9365],
  ]) {
    at(x, z);
    for (let j = 0; j < 24; j++) {
      const a = random() * tau,
        b = r * Math.sqrt(random()),
        u = x + b * cos(a),
        v = z + b * 0.512 * sin(a);
      if (map.solid(Math.round(u), Math.round(v))) continue;
      if (j % 3 === 0) plant(u, 0.003, v, range(0.134, 0.274), 6);
      flower(u, v, j % 5 ? c : ivory);
    }
  }
  for (let j = 0; j < 82; j++) {
    const z = range(55.4, 75.74),
      x = seaEdge(z) - range(0.435, 1.08);
    if (shore(x, z) < 0.68 || abs(z - 70) < 0.64) continue;
    at(x, z);
    if (j % 3) {
      plant(x, 0.031, z, 0.267);
      for (let i = 0; i < 4; i++) {
        const u = x + range(-0.21, 0.22),
          h = range(0.18, 0.44);
        sweep(
          [
            [x, 0.016, z],
            [u, h, z],
            [u - 0.08, h + 0.117, z],
          ],
          [0.014, 0.009, 0.003],
          0xa6ac40,
          4,
        );
        bud(u - 0.072, h + 0.097, z, 0.03, 0.08, 0.027, honey, 5);
      }
    } else stone(x, z, 0.235, 0.235, 0.161);
  }
  for (const [x, z, h] of [
    [31.92, 73.41, 3.16],
    [32.06, 76.06, 2.43],
  ]) {
    at(x, z);
    const trunk = (t) => [x + 0.147 * sin(t * 4) - 0.207 * t * t, t * h, z + 0.179 * t];
    for (let i = 0; i < 13; i++) {
      const t = i / 13;
      sweep(
        [trunk(t), trunk(t + 0.084)],
        [0.177 - 0.05 * t, 0.145 - 0.05 * t],
        i % 2 ? 0xa26539 : 0xcc8344,
        8,
      );
    }
    const [u, y, v] = trunk(1);
    for (let i = 0; i < 11; i++) {
      const a = 2.4 * i,
        l = range(1.12, 1.68),
        dy = range(-0.84, 0.35);
      const spine = (t) => [u + l * t * cos(a), y + 0.49 * sin(PI * t) + t * dy, v + l * t * sin(a)];
      sweep([0, 0.33, 0.66, 1].map(spine), [0.047, 0.039, 0.027, 0.011], 0x63863a, 5);
      for (let j = 1; j <= 10; j++)
        for (const s of [-1, 1]) {
          const t = j / 11;
          leaf(
            ...spine(t),
            a + s * 1.03,
            0.305 * sin(PI * t) + 0.127,
            -0.251,
            0.087,
            mix(0x167250, 0xaac834, (dy + 0.88) * 0.56 + 0.24 * t),
            0.11,
          );
        }
    }
    for (let i = 0; i < 4; i++)
      bud(u + 0.16 * cos(1.57 * i), y - 0.115, v + 0.166 * sin(1.57 * i), 0.13, 0.17, 0.133, wood);
  }

  // Forest continues beyond the west shoulder and the northeastern grove.
  // Leave the seamless east connection south of these stands unobstructed.
  for (let z = 2; z < 37; z += 3.59) {
    tree(-1.74, z, range(0.92, 1.26));
    tree(41.12, z, range(0.81, 1.21));
  }

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, i } of cells.values()) {
    if (!i.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
}
