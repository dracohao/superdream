import { aside } from "../ledgeLand.mjs";
// Route 112 • the two foothills of Mt. Chimney
export const name = "Route 112";

// Town stand-ins for the live object graphics. The two Magma members share
// their hide flag. Plots 7–10 and the Nugget (12) belong to the prop stream.
export const actors = {
  1: 2,
  6: 2, // grunts at the rail
  2: 2,
  5: 2,
  11: 2, // Brice, Trent, walking hiker
  3: 3,
  4: 1, // Larry, Carol
  13: 8,
  14: 4, // Bryant, Shayla
};

export default function route112({ T, root, map, random, tree, path, sign, flower }) {
  const { sin, cos, PI, min, max, abs, floor, hypot, round } = Math;
  const { lerp, smoothstep } = T.MathUtils;
  const tau = PI * 2;
  const range = (a, b) => lerp(a, b, random());
  const jitter = (r) => range(-r, r);
  const choose = (list) => list[floor(random() * list.length)];
  const ink = 0x253047,
    steel = 0x345363,
    teal = 0x23757a,
    jade = 0x52a8a0;
  const ivory = 0xffedc0,
    brass = 0xf2ab41,
    rust = 0x963733,
    clay = 0xe66129;
  const colors = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, k) => paint(a).clone().lerp(paint(b), k);

  // Split long cliff runs on the compiler's five-tile culling boundaries.
  // Keep the cinder floor in the foot-shadow pass with the rest of the trail.
  const cells = new Map();
  let cell;
  function at(x, z, material = 0) {
    const key = floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5) + 4096 * material;
    if (!cells.has(key)) cells.set(key, { p: [], c: [], i: [], material });
    cell = cells.get(key);
  }
  function point(x, y, z, tint, gain = 1) {
    const c = paint(tint);
    cell.c.push(gain * c.r, gain * c.g, gain * c.b);
    return cell.p.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    cell.i.push(a, b, c, a, c, d);
  }
  function skirt(a, b, n) {
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      quad(a + j, b + j, b + k, a + k);
    }
  }
  function cap(a, n, top) {
    for (let i = 2; i < n; i++) {
      if (top) cell.i.push(a, a + i, a + i - 1);
      else cell.i.push(a, a + i - 1, a + i);
    }
  }

  // A rolled edge with an octagonal plan, used from lintels down to rivets.
  function slab(x, y, z, w, h, d, c, bevel = 0.036, slope = 0) {
    const r = min(bevel, w * 0.21, d * 0.21, h * 0.42);
    const a = cell.p.length / 3;
    for (const [dy, inset, gain] of [
      [-h / 2, r, 0.57],
      [r - h / 2, 0, 0.83],
      [h / 2 - r, 0, 1],
      [h / 2, r, 1.06],
    ]) {
      const u = w / 2 - inset,
        v = d / 2 - inset,
        k = 1.45 * r - inset;
      for (const [i, j] of [
        [k - u, -v],
        [u - k, -v],
        [u, k - v],
        [u, v - k],
        [u - k, v],
        [k - u, v],
        [-u, v - k],
        [-u, k - v],
      ])
        point(x + i, y + dy + j * slope, z + j, c, gain);
    }
    cap(a, 8, false);
    for (let i = 0; i < 24; i += 8) skirt(a + i, a + i + 8, 8);
    cap(a + 24, 8, true);
  }

  function rod(p, q, r, c, n = 7, end = r) {
    const axis = new T.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize();
    const u = abs(axis.y) < 0.94 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0);
    u.cross(axis).normalize();
    const v = u.clone().cross(axis);
    const a = cell.p.length / 3;
    for (const [pos, radius] of [
      [p, r],
      [q, end],
    ]) {
      for (let j = 0; j < n; j++) {
        const t = (tau * j) / n,
          s = radius * cos(t),
          f = radius * sin(t);
        point(pos[0] + u.x * s + v.x * f, pos[1] + u.y * s + v.y * f, pos[2] + u.z * s + v.z * f, c);
      }
    }
    skirt(a, a + n, n);
    cap(a, n, false);
    cap(a + n, n, true);
  }
  const pole = (x, y, z, h, r, c, end = r) => rod([x, y, z], [x, y + h, z], r, c, 8, end);
  const disc = (x, y, z, r, c, d = 0.06) => rod([x, y, z - d], [x, y, z], r, c, 16);

  // Broken columns of old lava. A split in the footprint continues through
  // the iron-rich middle band and across the bleached upper bevel.
  const basalt = [0x432f3e, 0x73505a, 0x99605a, 0xbd7860, 0xdc9e74];
  const tuff = [0x502f39, 0x8d433c, 0xb4593d, 0xd8814e, 0xedb274];
  const shale = [0x342c40, 0x564350, 0x79535a, 0x976967, 0xc68b73];
  const moss = [0x324339, 0x53653e, 0x758747, 0x99b74c, 0xbfd95c];
  function crag(x, y, z, w, h, d, palette = basalt) {
    const n = h > 0.54 ? 8 : 6,
      a = cell.p.length / 3;
    const angle = random() * tau,
      lean = jitter(0.18),
      tilt = jitter(0.135);
    const ridge = range(0.55, 0.77);
    for (const [f, k, color] of [
      [-0.09, 1, 0],
      [0.19, 0.97, 1],
      [ridge, 0.83, 2],
      [0.91, 0.7, 3],
      [1, 0.48, 4],
    ]) {
      const first = cell.p.length / 3;
      for (let i = 0; i < n; i++) {
        const t = (tau * i) / n + angle;
        const radius = k * (1 + 0.11 * sin(3 * t + x) + 0.087 * cos(4 * t + z) + jitter(0.035));
        const dx = radius * cos(t),
          dz = radius * sin(t);
        point(
          x + w * (dx + f * lean),
          y + h * (f + dx * tilt + jitter(0.036)),
          z + dz * d,
          palette[color],
          0.93 + 0.105 * sin(t * 2 + x) + jitter(0.067),
        );
      }
      if (first !== a) skirt(first - n, first, n);
    }
    cap(a + 4 * n, n, true);
  }
  function chip(x, y, z, r, h, tint) {
    const a = random() * tau,
      b = cell.p.length / 3,
      d = range(0.46, 0.85);
    const top = point(x + r * 0.18, y + h, z, tint, 1.1);
    for (let i = 0; i < 6; i++) {
      const t = (tau * i) / 6,
        u = r * cos(t),
        v = r * d * sin(t);
      point(x + u * cos(a) - v * sin(a), y, z + v * cos(a) + u * sin(a), tint, range(0.48, 0.9));
      cell.i.push(top, b + 1 + ((i + 1) % 6), b + i + 1);
    }
  }

  // Folded leaf fans and the scarlet flower spikes in the warmer cracks.
  function tuft(x, y, z, s, bloom = false) {
    const tint = choose([0x7eb333, 0x98c440, 0x47ac65, 0x579b34, 0xccce48]);
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4 + x + jitter(0.3),
        u = cos(a),
        v = sin(a);
      const l = s * range(0.6, 1.2),
        h = s * range(0.55, 1.27);
      const leaf = (t, wide, k, c) =>
        point(x + l * u * t - v * s * wide, y + h * k, z + l * v * t + u * s * wide, c);
      const p = leaf(0, 0, 0, 0x1b5245),
        shade = mix(0x186148, tint, 0.44);
      const b = leaf(0.48, -0.168, 0.68, shade),
        c = leaf(0.54, 0, 0.92, tint);
      const d = leaf(0.48, 0.168, 0.7, shade),
        e = leaf(1, 0, 0.84, mix(tint, 0xffed84, 0.38));
      quad(p, d, e, c);
      quad(p, c, e, b);
    }
    if (!bloom) return;
    for (let j = -1; j <= 1; j++) {
      const u = x + s * 0.41 * j,
        v = z + jitter(0.21) * s,
        h = s * range(1.3, 1.96);
      rod([x, y, z], [u, y + h, v], 0.043 * s, 0x578442, 5);
      pole(u, y + h - 0.42 * s, v, 0.38 * s, 0.076 * s, 0xda3d25, 0.175 * s);
      pole(u, y + h - 0.04 * s, v, 0.27 * s, 0.17 * s, 0xff772b, 0.096 * s);
      pole(u, y + h + 0.22 * s, v, 0.114 * s, 0.086 * s, 0xffd947, 0.029 * s);
    }
  }

  // Low branches on the windward side, lemon-green candles on the tips.
  function cedar(x, y, z, s) {
    pole(x, -0.06, z, y + s * 1.68, 0.117 * s, 0x633b2c, 0.045 * s);
    for (let j = 0; j < 5; j++) {
      const r = s * (0.77 - 0.099 * j),
        top = y + s * (1.07 + j * 0.34);
      const phase = 1.79 * j + z + x;
      const n = 18,
        start = cell.p.length / 3;
      for (const [k, f, c] of [
        [0.24, -0.65, 0x143e3b],
        [1, -0.62, 0x286548],
        [0.74, -0.43, 0x5d9c35],
        [0.26, -0.1, 0x8dbe38],
      ]) {
        const a = cell.p.length / 3;
        for (let i = 0; i < n; i++) {
          const t = phase + (tau * i) / n,
            tip = i % 2,
            wind = sin(t * 3 + x);
          const len = r * k * (0.82 + 0.19 * tip + 0.18 * wind);
          point(
            x + len * cos(t) + s * j * 0.026,
            top + s * (f + k * (-0.064 * tip + 0.101 * wind)),
            z + len * sin(t),
            mix(c, 0xbfde43, (j * 0.032 + 0.09 * tip) * k),
            0.84 + 0.218 * tip,
          );
        }
        if (a !== start) skirt(a - n, a, n);
      }
      const apex = point(x + s * (0.05 + j * 0.026), top + 0.07 * s, z, 0xa7cf46);
      for (let i = 0; i < n; i++) cell.i.push(apex, apex - n + ((i + 1) % n), apex - n + i);
    }
  }

  // Each section crosses a talus toe, a dark undercut, two broken courses
  // and the lip. Vary the bedding plane slowly along the whole escarpment.
  function scarp(nodes, backX, backZ, palette = tuff, lowBack = false) {
    const rows = [];
    const [x0, z0] = nodes[0],
      [x1, z1] = nodes.at(-1);
    const reverse = (x1 - x0) * backZ > (z1 - z0) * backX;
    let distance = 0;
    for (let i = 1; i < nodes.length; i++) {
      const [x, z, h] = nodes[i - 1],
        [u, v, k] = nodes[i];
      const length = hypot(u - x, v - z),
        count = Math.ceil(length / 0.31);
      for (let j = i === 1 ? 0 : 1; j <= count; j++) {
        const f = j === count ? 1 : j === 0 ? 0 : (j + jitter(0.24)) / count;
        const t = distance + f * length;
        const a = lerp(x, u, f),
          b = lerp(z, v, f),
          height = lerp(h, k, f);
        const fault = sin(t * 3.6 + z * 0.31) + 0.48 * sin(t * 7.2) + jitter(0.37);
        const cut = max(0, fault - 0.62);
        const shelf = 0.47 + 0.082 * cos(t * 1.83) + 0.04 * sin(t * 4.6);
        const lip = 0.96 + 0.04 * sin(t * 3.7) - 0.065 * cut + jitter(0.025);
        const side = min(1, 0.67 / hypot(backX, backZ));
        const strip = [];
        const add = (d, y, c, l) => {
          const offset = d + side * (0.068 * fault + 0.113 * cut + jitter(0.018));
          strip.push([
            a + backX * offset,
            y * height - 0.019,
            b + backZ * offset,
            c,
            l * (1 - 0.26 * cut + jitter(0.049)),
          ]);
        };
        add(-0.12 * side, -0.08, palette[0], 0.6);
        add(-0.045 * side, 0.12, palette[1], 0.81);
        add(0.057 * side, shelf - 0.096, palette[2], 1);
        add(0.105 * side, shelf, palette[3], 0.92);
        add(0.152 * side, shelf + 0.022, palette[1], 0.83);
        add(0.125 * side, shelf + 0.074, palette[2], 1);
        add(0.196 * side, lip - 0.144, palette[3], 0.97);
        add(0.279 * side, lip - 0.041, palette[4], 0.95);
        add(0.41 * side, lip, palette[4], 1.04);
        add(0.76, lowBack ? 0.36 : lip * 0.91, palette[3], 0.94);
        add(1, lowBack ? 0.17 : 0.75, palette[2], 0.82);
        add(1.06, -0.08, palette[0], 0.7);
        rows.push(strip);
      }
      distance += length;
    }
    // Close each cut end and share normals along the run within a chunk.
    let last, previous;
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i],
        prev = rows[i - 1],
        count = row.length;
      at(row[0][0], row[0][2]);
      const start = last === cell ? previous : cell.p.length / 3;
      if (last !== cell) for (const p of prev) point(...p);
      const end = cell.p.length / 3;
      for (const p of row) point(...p);
      for (let j = 1; j < count; j++) {
        if (reverse) quad(start + j - 1, start + j, end + j, end + j - 1);
        else quad(start + j - 1, end + j - 1, end + j, start + j);
      }
      if (i === 1) cap(start, count, reverse);
      if (i === rows.length - 1) cap(end, count, !reverse);
      last = cell;
      previous = end;
    }
  }

  // Carry the meadow path through both seams, splitting at the pass.
  path(
    [
      [-1, 49.5],
      [1.6, 49.5],
      [3, 50.5],
      [6, 50.5],
    ],
    0.96,
  );
  path(
    [
      [6.35, 50.48],
      [6.61, 48.1],
      [6.47, 46],
      [6.46, 44.6],
    ],
    0.77,
  );
  path(
    [
      [40, 49.5],
      [36, 49.5],
      [34.8, 50.34],
      [32, 50.5],
      [26, 50.41],
      [20.55, 50.5],
      [20.52, 47.7],
      [20.5, 43.26],
    ],
    1.02,
  );

  // Base wash suppresses the default blades under bare lava and thresholds.
  path(
    [
      [20.5, 43],
      [20.5, 39],
    ],
    1.09,
  );
  path(
    [
      [10, 37.4],
      [15, 37.86],
      [21, 37.48],
      [24.4, 35.7],
      [26.5, 30.2],
      [29.35, 27.95],
    ],
    3.27,
  );
  path(
    [
      [11, 35.5],
      [11, 37.1],
    ],
    1.25,
  );
  path(
    [
      [12.3, 39.42],
      [16, 39.84],
      [23.7, 40.04],
    ],
    1.78,
  );
  path(
    [
      [21.3, 34.13],
      [25.27, 30.64],
      [30.61, 28.24],
    ],
    2.14,
  );
  path(
    [
      [22, 9.65],
      [22, 11.3],
      [24.1, 11.51],
      [25.13, 10.87],
    ],
    0.67,
  );
  path(
    [
      [27.14, 6],
      [29.86, 6],
    ],
    0.52,
  );

  // A continuous, fine-grained apron. Its value falls off in the hollows
  // and lightens where boots wear through the black scoria to ochre ash.
  function cinders() {
    const warm = (x, z) =>
      0.52 +
      0.21 * sin(x * 1.67 + z) * cos(z * 2.5 - x) +
      0.113 * sin(5 * x - 4.7 * z) +
      0.096 * sin(7 * x + 11 * z);
    function ground(x, z) {
      const pocket = min(hypot(x - 11, z - 36), hypot(x - 28.5, z - 27) * 0.72);
      const shade = smoothstep(pocket, 0.35, 1.85);
      const wear = min(
        abs(z - 37.42 + 0.3 * sin(0.82 * x)) + max(0, x - 21, 11 - x),
        abs(x - 20.47) + max(0, 37.2 - z),
        abs(x - 26.3 + (z - 31) * 0.53) + max(0, z - 35.2),
      );
      const c = mix(0xa85949, 0xe29864, warm(x, z) + jitter(0.12));
      c.lerp(paint(0xf9ba78), 0.74 * (1 - smoothstep(wear, 0.1, 1.25)));
      const lip = smoothstep(z + 0.19 * cos(x * 3 + z) + 0.07 * sin(14 * x + z), 39.64, 40.9);
      c.lerp(paint(0xe8bd74), lip);
      return c.multiplyScalar((0.54 + 0.46 * shade) * range(0.92, 1.06));
    }
    // Extend each irregular course under the flanking rocks and rail,
    // including the ground beneath the solid cable car sign.
    const limits = [
      [23, 32],
      [23, 33],
      [23, 33],
      [22, 32],
      [22, 31],
      [21, 30],
      [20, 30],
      [19, 28],
      [17, 28],
      [10, 28],
      [8, 28],
      [8, 27],
      [8, 27],
      [9, 26],
      [11, 25],
      [13, 25],
      [22, 25],
    ];
    for (const [i, [left, right]] of limits.entries()) {
      const z = 26 + i;
      for (let x = left; x <= right; x++) {
        at(x, z, 1);
        const n = 5;
        for (let j = 0; j <= n; j++)
          for (let i = 0; i <= n; i++) {
            const u = x - 0.5 + i / n + (i && i < n ? jitter(0.072) : 0);
            const v = z - 0.5 + j / n + (j && j < n ? jitter(0.072) : 0);
            const p = point(u, 0.014, v, ground(u, v));
            if (i && j) quad(p - n - 2, p - 1, p, p - n - 1);
          }
        if (map.solid(x, z)) continue;
        for (let j = 0; j < 3; j++) {
          const u = x + jitter(0.43),
            v = z + jitter(0.43);
          for (let k = 0; k < 5; k++) {
            const r = range(0.023, 0.115) * (k ? 0.66 : 1);
            chip(
              u + jitter(0.127),
              0.013,
              v + jitter(0.123),
              r,
              r * 0.27,
              choose([0xe7a36e, 0xffc787, 0xb3694b, 0xb97156, 0xf2b076]),
            );
          }
        }
      }
    }
  }
  cinders();

  // The folds recede towards the northwest. Leave a saddle under the
  // cable, then pick up the ridges again behind the station.
  scarp(
    [
      [-0.6, 34, 2],
      [5, 31, 3.6],
      [9, 30, 4.4],
      [13, 31, 3.5],
      [18, 28, 3.4],
      [21, 26, 2.3],
      [25, 24, 1],
      [30, 23, 1.55],
      [34, 25, 3.16],
      [36.1, 30, 2.3],
    ],
    0,
    -3.95,
    basalt,
  );
  scarp(
    [
      [-0.6, 26, 4.2],
      [3, 24, 5.2],
      [8, 26, 3.52],
      [13, 25, 2.3],
      [18, 23, 2.2],
      [22, 20, 2.95],
      [27, 21, 3.3],
      [31, 20, 2.18],
      [35, 23, 2.62],
    ],
    0,
    -2.39,
    shale,
  );
  scarp(
    [
      [-0.5, 19, 6.9],
      [4, 18, 4.7],
      [8, 20, 3.3],
      [12, 18, 4.1],
      [17, 20, 3.46],
      [20.8, 18, 2.16],
      [23, 17, 1.8],
      [28, 18, 1.4],
    ],
    0,
    -1.46,
  );
  scarp(
    [
      [-0.5, 37.9, 1.5],
      [5, 35.7, 3.5],
      [9.3, 33.8, 4.15],
      [13.5, 33, 3.16],
      [16.2, 33.87, 3.28],
      [20.1, 30.3, 2.98],
      [22, 26.7, 1.46],
    ],
    -0.75,
    -4.4,
  );
  scarp(
    [
      [28, 26, 2.26],
      [32, 27, 2.42],
      [33.6, 31, 1.58],
      [36.12, 33.4, 2.25],
    ],
    0,
    -5,
  );
  scarp(
    [
      [29.4, 42, 1.43],
      [32, 39, 2.54],
      [32.17, 35, 2.65],
      [33.3, 32, 1.71],
      [33, 26, 1.51],
      [32, 22, 1.85],
    ],
    3.6,
    0,
    basalt,
  );
  for (const [x, z, w, h, d] of [
    [3, 28, 3, 5.3, 3],
    [5, 30, 2, 5, 3],
    [7, 29, 2.36, 5.9, 2.31],
    [8.4, 31.3, 1.95, 5.1, 2.1],
    [13.9, 28.1, 2.6, 4.3, 2.1],
    [15, 30.86, 1.92, 4.6, 1.6],
    [16.7, 31.75, 1.06, 3.75, 1.7],
    [18.4, 28.4, 1.54, 4.37, 1.66],
    [19.85, 29.3, 1.26, 3.76, 1.4],
    [20.9, 27.79, 1.05, 2.27, 1.34],
    [28.16, 19.52, 2.12, 3.7, 2.24],
    [30.84, 20.7, 2.19, 3.22, 1.6],
    [34, 24, 2.21, 4.15, 2.91],
    [35.34, 32.12, 1.27, 2.34, 2.13],
    [31.86, 35.3, 1.66, 2.85, 2.7],
    [30.42, 37.72, 1.6, 2.9, 1.66],
  ]) {
    at(x, z);
    crag(x, 0, z, w, h, d, basalt);
    crag(x - w * 0.52, 0, z + d * 0.62, w * 0.55, h * 0.82, d * 0.49, tuff);
    cedar(x + w * 0.22, h * 0.82, z, range(0.54, 0.96));
  }
  scarp(
    [
      [6.2, 38.6, 2],
      [8.34, 36.29, 3.1],
      [9.57, 36.19, 2.7],
      [9.93, 35.22, 2.79],
      [12.08, 35.17, 2.83],
      [12.43, 36.16, 2.7],
      [14.28, 36.27, 1.91],
      [14.58, 35.27, 1.98],
      [16.38, 35.15, 2.29],
      [16.6, 34.36, 2.17],
      [18.86, 34.24, 1.81],
      [19.29, 34.3, 1.76],
      [19.44, 32.32, 1.03],
      [21.36, 32.28, 1.21],
      [21.58, 30.16, 1.26],
      [22.49, 29.75, 1.11],
      [23.96, 28.38, 0.91],
    ],
    -0.46,
    -3.36,
  );
  scarp(
    [
      [22.7, 41.28, 0.4],
      [24.94, 40.37, 0.94],
      [26.24, 38.33, 1.01],
      [27.01, 37.12, 1.49],
      [27.42, 34.65, 1.27],
      [29.33, 32.35, 0.95],
      [30.21, 30.49, 0.72],
      [32.72, 29.22, 0.79],
      [33.03, 27, 1.77],
    ],
    4.61,
    0,
  );
  // Above the berry grove the mountain opens out onto green slopes.
  scarp(
    [
      [-0.45, 10, 2.3],
      [8.12, 12, 2.8],
      [14.7, 11.9, 2.14],
      [18.87, 11, 3.8],
      [21.06, 8.5, 3.9],
      [24, 7, 1.81],
      [25.43, 6.48, 1.03],
    ],
    0,
    -5,
    basalt,
  );
  scarp(
    [
      [14.2, 14.42, 2.14],
      [17, 13, 1.1],
      [19.34, 12.3, 2.1],
      [20.38, 11.25, 2.52],
      [20.78, 9.33, 2.73],
      [23.04, 9.29, 2.69],
      [23.43, 10.28, 2.43],
      [24.39, 10.29, 1.9],
      [24.61, 9.31, 1.92],
      [26.17, 8.91, 1.01],
      [26.18, 8.38, 0.93],
    ],
    -1.79,
    -2.76,
  );
  scarp(
    [
      [27.9, 15.22, 0.96],
      [26.55, 14.14, 0.73],
      [25.29, 14.02, 0.39],
      [23.13, 13.99, 0.53],
      [22.4, 13.14, 0.51],
      [20.13, 13.07, 0.71],
      [16, 14.44, 2.16],
    ],
    0,
    3.96,
    basalt,
  );
  // Keep the pair of approach lanes continuous along the gates of the pass.
  scarp(
    [
      [3.5, 45.81, 1.18],
      [5.47, 45.28, 1.7],
      [6.65, 43.78, 1.16],
      [7.64, 45.22, 1.8],
      [9.8, 45.52, 0.94],
    ],
    0,
    -3.75,
    basalt,
  );
  scarp(
    [
      [2.1, 42, 2.83],
      [5, 41, 2.62],
      [9, 42, 1.84],
      [10.28, 40.61, 0.5],
    ],
    0,
    -1.14,
    shale,
    true,
  );

  // Fiery Path. The arch is a real recess, with three successive vaults
  // fading to plum-black, a hot inner sill and fluted rock on either jamb.
  function tunnel(x, z) {
    at(x, z);
    const arch = [
      [-1.08, -0.05],
      [-1.09, 0.62],
      [-0.94, 1.41],
      [-0.68, 2.09],
      [-0.28, 2.38],
      [0.19, 2.42],
      [0.69, 2.12],
      [0.98, 1.45],
      [1.08, 0.64],
      [1.04, -0.05],
    ];
    const start = cell.p.length / 3,
      n = arch.length;
    for (const [r, depth, color] of [
      [0.66, -0.49, 0x130d1b],
      [0.8, -0.28, 0x2b1929],
      [0.91, -0.14, 0x522637],
      [1, 0.24, 0x462634],
      [1.09, 0.44, 0x693338],
      [1.29, 0.37, 0xc5683e],
      [1.49, 0.14, 0xec9354],
      [1.58, -0.48, 0x924133],
    ]) {
      const b = cell.p.length / 3;
      for (let j = 0; j < n; j++) {
        const [dx, h] = arch[j];
        const tint = depth < 0 && r < 0.95 ? mix(color, 0xf35c27, 0.41 * max(0, 1 - h)) : color;
        point(x + r * dx, h * r, z + depth + 0.044 * sin(4 * j + 3 * r), tint, 0.84 + 0.19 * sin(j * 4.14));
        if (j && b !== start) quad(b - n + j - 1, b - n + j, b + j, b + j - 1);
      }
    }
    const p = point(x, -0.081, z - 0.47, 0x3d1a22);
    for (let j = 1; j < n; j++) cell.i.push(p, start + j, start + j - 1);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const u = x + s * (1.15 + i * 0.35),
          v = z + 0.25 - 0.14 * i;
        crag(u, 0, v, 0.34 + 0.082 * i, range(1.89, 2.58) - 0.24 * i, 0.39, i % 2 ? basalt : shale);
        crag(u + 0.18 * s, 0, v + 0.216, 0.31, range(0.33, 0.78), 0.21, tuff);
      }
      tuft(x + 1.58 * s, 0, z + 0.403, 0.294, true);
      for (let i = 0; i < 7; i++)
        chip(x + s * range(0.56, 1.17), 0.016, z + range(0.32, 1.09), range(0.06, 0.19), 0.089, 0xe99543);
    }
    for (let i = 2; i <= 7; i++) {
      const [u, v] = arch[i];
      crag(x + 1.22 * u, v * 0.993, z + 0.19, 0.43, range(0.54, 0.93), 0.37, i % 3 ? tuff : basalt);
    }
    for (const s of [-1, 1]) {
      crag(x + s * 1.056, 1.984, z - 0.29, 0.68, 1.56, 0.612, basalt);
      crag(x + s * 1.54, 1.71, z - 0.29, 0.61, 1.08, 0.63, tuff);
      tuft(x + s * 0.91, 3.18, z + 0.12, 0.48, true);
      tuft(x + s * 1.42, 2.48, z + 0.11, 0.45);
    }
    crag(x, 2.95, z - 0.23, 1.1, 1.06, 0.74, tuff);
    for (let i = 0; i < 7; i++) tuft(x + jitter(0.66), 3.79 + jitter(0.064), z - 0.02, range(0.24, 0.36));
    // Graduated, inward-facing wedge of shadow on the walkable threshold.
    at(x, z, 1);
    const a = cell.p.length / 3;
    for (const [v, w, c] of [
      [-0.52, 1.22, 0x421929],
      [0.14, 1.22, 0x682b29],
      [0.62, 0.95, 0xb75b38],
      [1.06, 0.66, 0xd8905e],
    ]) {
      for (const s of [-1, 1]) point(x + s * w, 0.026, z + v, c);
      const b = cell.p.length / 3 - 2;
      if (b !== a) quad(b - 2, b, b + 1, b - 1);
    }
  }
  for (const { x, z, to } of map.warps) if (to === "24.14") tunnel(x, z);

  // Cooling joints exposed where the softer red tuff has fallen away.
  // Each fan shares a buried foot. Split tops dip across the grain and
  // the oxidised rind wraps round the fracture onto the cooler face.
  function joint(x, z, h, r, lean, dip) {
    at(x, z);
    const phase = 0.21 * sin(3 * x + z);
    let last;
    for (const [y, width, c] of [
      [-0.08, 1.14, 0x483445],
      [0.29, 1.05, 0x594154],
      [0.59, 1, 0x766072],
      [0.64, 0.93, 0x463950],
      [0.67, 0.99, 0x92747b],
      [0.91, 0.97, 0x705667],
      [0.95, 0.95, 0xb46748],
      [0.985, 0.89, 0xe9a768],
      [1, 0.73, 0xe4ae78],
    ]) {
      const first = cell.p.length / 3;
      for (let i = 0; i < 6; i++) {
        const a = phase + (tau * i) / 6,
          u = cos(a),
          v = sin(a);
        const radius = r * width * (1 + 0.075 * sin(3 * a + x));
        const split = r * (dip * u - 0.26 * v + 0.08 * sin(a * 3 + z));
        point(
          x + radius * u + lean * y,
          y * h + split * y,
          z + radius * v - 0.12 * y,
          c,
          0.92 + 0.16 * cos(2 * a + x),
        );
      }
      if (last !== undefined) skirt(last, first, 6);
      last = first;
    }
    cap(last, 6, true);
  }
  // Step down to the path on opposite sides of the two mouths.
  for (const column of [
    [13.06, 36.04, 2.44, 0.42, -0.09, 0.28],
    [13.61, 35.96, 3.19, 0.48, 0.14, -0.31],
    [14.01, 36.02, 2.65, 0.34, 0.065, -0.43],
    [13.43, 36.09, 1.79, 0.37, 0.08, 0.22],
    [14.04, 36.15, 1.23, 0.29, 0.13, -0.32],
    [19.07, 12.14, 1.54, 0.42, -0.22, 0.25],
    [19.54, 11.88, 2.43, 0.46, -0.27, 0.42],
    [19.87, 11.32, 3.02, 0.52, -0.09, -0.24],
    [20.19, 10.91, 2.57, 0.38, 0.1, -0.35],
    [19.98, 11.87, 1.22, 0.32, 0.12, 0.32],
  ])
    joint(...column);

  // Lower ropeway terminal. A tall winch hall and a lower glazed wing
  // share one folded orange roof. The two entry tiles sit inside the bay.
  function station() {
    at(29, 26);
    const eave = 27.36,
      center = 28.5;
    slab(29.48, 1.38, 24.83, 5.71, 2.82, 3.53, ivory, 0.12);
    slab(29.48, 0.33, 24.8, 5.81, 0.66, 3.64, steel, 0.08);
    slab(29.48, 1.93, 24.77, 5.86, 1.95, 3.68, 0xecd19a, 0.12);
    // Deep opening with warm safety strips and a dark stair beyond.
    slab(center, 1.15, 26.59, 2.22, 2.3, 0.16, ink);
    for (let i = 0; i < 4; i++)
      slab(center, 0.09 + i * 0.117, 26.696 - i * 0.045, 2.05, 0.084, 0.175, 0x546673, 0.012);
    for (const s of [-1, 1]) {
      slab(center + s * 1.391, 1.19, 27.04, 0.57, 2.41, 0.53, ivory);
      slab(center + s * 1.325, 0.32, 27.08, 0.77, 0.65, 0.59, teal);
      slab(center + s * 1.123, 1.16, 27.32, 0.192, 2.32, 0.19, steel);
      slab(center + s * 1.036, 1.06, 27.31, 0.047, 2.08, 0.093, brass);
      for (let j = 0; j < 3; j++)
        slab(center + s * 1.269, 1.07 + j * 0.15, 27.358, 0.22, 0.073, 0.054, 0xc15c28);
      disc(center + s * 1.368, 1.81, 27.423, 0.145, steel, 0.15);
      disc(center + s * 1.368, 1.81, 27.474, 0.106, 0xffce5b);
      disc(center + s * 1.368, 1.81, 27.497, 0.069, 0xfff7bf);
    }
    slab(31.03, 1.36, 27.05, 2.61, 2.75, 0.6, ivory, 0.071);
    slab(31.08, 0.329, 27.06, 2.58, 0.631, 0.68, teal);
    slab(31.02, 1.46, 27.38, 2.29, 1.53, 0.12, steel);
    for (let j = 0; j < 4; j++) {
      const x = 30.195 + j * 0.552;
      slab(x, 1.455, 27.45, 0.498, 1.351, 0.043, 0x4d99ac);
      slab(x, 1.86, 27.483, 0.486, 0.503, 0.035, 0x72c5d3);
      slab(x, 1.68, 27.513, 0.547, 0.068, 0.066, ivory);
      slab(x, 1.03, 27.477, 0.477, 0.446, 0.042, 0x356884);
      rod([x - 0.184, 1.17, 27.503], [x + 0.04, 1.54, 27.503], 0.021, 0x9cdfda, 5);
    }
    slab(31.06, 0.711, 27.47, 2.48, 0.135, 0.214, 0xffbb69);
    slab(31, 2.31, 27.42, 2.69, 0.135, 0.27, teal);
    // Barrel vault with raised standing seams and a pitched service roof.
    const roof = [
      [26.34, 2.78],
      [26.41, 3.29],
      [26.66, 3.65],
      [27.1, 3.93],
      [27.68, 4.06],
      [29.19, 4.06],
      [29.83, 3.94],
      [30.21, 3.71],
      [32.53, 2.74],
      [32.65, 2.61],
    ];
    function vault(z1, z2, lift, c, thickness) {
      const start = cell.p.length / 3;
      for (let i = 0; i < roof.length; i++) {
        const [x, y] = roof[i],
          a = start + 4 * i;
        for (const [z, h, l] of [
          [z1, 0, 0.89],
          [z2, 0, 1],
          [z2, -thickness, 0.79],
          [z1, -thickness, 0.64],
        ])
          point(x, y + lift + h, z, c, l);
        if (i) {
          quad(a - 4, a - 3, a + 1, a);
          quad(a - 3, a - 2, a + 2, a + 1);
          quad(a - 2, a - 1, a + 3, a + 2);
          quad(a - 1, a - 4, a, a + 3);
        }
        if (!i) quad(a, a + 3, a + 2, a + 1);
        if (i === roof.length - 1) quad(a, a + 1, a + 2, a + 3);
      }
    }
    const front = eave + 0.24;
    for (let j = 0; j < 2; j++) {
      const z = j ? 23.08 : eave;
      const a = cell.p.length / 3;
      for (const [x, y] of roof) {
        const b = point(x, 2.46, z, 0xc68453);
        point(x, y - 0.096, z, ivory);
        if (a !== b) {
          if (j) quad(b - 2, b - 1, b + 1, b);
          else quad(b - 2, b, b + 1, b - 1);
        }
      }
    }
    vault(22.86, front, -0.084, steel, 0.154);
    vault(22.89, front + 0.04, 0.075, clay, 0.193);
    for (let i = 0; i < 9; i++) {
      const z = 22.88 + i * 0.584;
      vault(z, z + 0.078, 0.113, i % 8 ? 0xff9c41 : brass, 0.088);
    }
    vault(front + 0.01, front + 0.125, 0.09, 0xffb850, 0.141);
    vault(front + 0.034, front + 0.092, -0.094, ivory, 0.073);
    // Two inset bands of blue glass across the sloping roof.
    for (const z of [24.12, 25.87]) {
      function inset(x, w, d, h, c) {
        const start = cell.p.length;
        slab(x, 3.71 + h, z, w, 0.09, d, c, 0.024);
        for (let i = start; i < cell.p.length; i += 3) cell.p[i + 1] -= 0.418 * (cell.p[i] - 30.21);
      }
      inset(31.23, 1.89, 0.95, 0.133, steel);
      for (let i = 0; i < 4; i++) inset(30.569 + i * 0.441, 0.381, 0.806, 0.174, i % 2 ? 0x5eacb8 : 0x72c3c9);
      for (const s of [-1, 1]) inset(31.23 + s * 0.885, 0.067, 0.996, 0.224, ivory);
    }
    // A pair of sill planters bookend the open door.
    for (const [x, w] of [
      [26.84, 0.73],
      [31.17, 1.92],
    ]) {
      slab(x, 0.172, 27.493, w, 0.31, 0.341, rust, 0.056);
      slab(x, 0.334, 27.493, w + 0.063, 0.087, 0.411, 0xe38242);
      slab(x, 0.383, 27.493, w - 0.05, 0.067, 0.339, 0x4f3835);
      for (let j = 0; j <= w * 6; j++) {
        const u = x - w * 0.41 + 0.136 * j;
        tuft(u, 0.422, 27.54, 0.143 + 0.018 * sin(j * 2));
        const y = 0.598 + 0.036 * sin(j * 1.73);
        pole(u, 0.41, 27.6, y - 0.41, 0.018, 0x467242);
        for (let k = 0; k < 5; k++) {
          const a = (tau * k) / 5;
          rod(
            [u, y, 27.62],
            [u + 0.062 * cos(a), y + 0.062 * sin(a), 27.657],
            0.022,
            j % 3 ? 0xffba2d : 0xff6754,
            5,
            0.042,
          );
        }
        disc(u, y, 27.683, 0.035, ivory);
      }
    }
    // Enamel ropeway roundel above striped entry visor.
    slab(center, 2.31, 27.46, 3.66, 0.187, 0.56, steel, 0.079);
    slab(center, 2.448, 27.501, 3.76, 0.158, 0.564, teal, 0.056);
    for (let i = 0; i < 13; i++)
      slab(26.76 + i * 0.29, 2.451, 27.776, 0.284, 0.105, 0.07, i % 2 ? brass : ivory, 0.02);
    for (const s of [-1, 1]) {
      slab(center + s * 1.02, 2.897, 27.419, 0.88, 0.335, 0.117, teal);
      for (let j = 0; j < 3; j++)
        slab(center + s * 1.025, 2.796 + 0.101 * j, 27.492, 0.731, 0.044, 0.116, 0x7fcfc3);
    }
    disc(center, 3.067, 27.604, 0.622, ink, 0.266);
    disc(center, 3.067, 27.671, 0.546, brass, 0.085);
    disc(center, 3.067, 27.704, 0.469, ivory);
    rod([28.14, 3.39, 27.734], [28.87, 3.244, 27.734], 0.029, ink);
    slab(center, 3.223, 27.734, 0.075, 0.187, 0.053, ink);
    slab(center, 2.982, 27.746, 0.523, 0.367, 0.078, rust);
    for (const s of [-1, 1]) slab(center + s * 0.12, 3.018, 27.807, 0.17, 0.137, 0.057, ivory);
    slab(center, 0.021, 27.07, 2.046, 0.043, 0.674, 0x3f454b);
    for (let i = 0; i < 7; i++) {
      const x = center + (i - 3) * 0.34;
      slab(x, 0.039, 27.64, 0.332, 0.071, 0.85, i % 2 ? 0xe5b889 : 0xf1cda0, 0.024);
      slab(x, 0.082, 27.84, 0.259, 0.031, 0.091, 0xffb733, 0.009);
    }
  }
  station();

  // Sheave trains sit on the shoulders of tapered, cross-braced trestles.
  const towers = [
    [4, 8.44, 17],
    [12, 6.31, 21],
    [24, 4.22, 26],
    [26.6, 3.13, 25.68],
  ];
  for (const [x, h, z] of towers.slice(0, 3)) {
    at(x, z);
    for (const s of [-1, 1]) {
      const leg = (y) => [x + s * (0.608 - (0.398 * y) / h), y, z];
      slab(x + s * 0.608, 0.193, z, 0.74, 0.46, 0.94, 0x625963, 0.088);
      slab(x + s * 0.608, 0.432, z, 0.548, 0.19, 0.752, brass);
      rod(leg(0.44), leg(h - 0.23), 0.154, steel, 8, 0.113);
      rod(leg(0.59), leg(h * 0.38), 0.171, teal, 8, 0.15);
      rod(leg(h * 0.36), leg(h * 0.45), 0.163, ivory);
      for (let j = 0; j < 4; j++) {
        const a = 0.55 + (j * (h - 0.94)) / 4,
          b = a + (h - 0.94) / 4;
        const to = leg(b);
        to[0] = 2 * x - to[0];
        rod(leg(a), to, 0.053, jade, 6);
      }
      rod([x + s * 0.29, h - 1.09, z], [x, h - 0.34, z + s * 0.82], 0.067, steel);
      const v = z + s * 0.68;
      slab(x, h - 0.26, v, 1.37, 0.14, 0.16, steel);
      for (let j = -1; j <= 1; j++) {
        disc(x + j * 0.43, h - 0.184, v + 0.085, 0.197, ink, 0.194);
        disc(x + j * 0.43, h - 0.184, v + 0.114, 0.129, brass);
        disc(x + j * 0.43, h - 0.184, v + 0.15, 0.058, steel);
      }
    }
    slab(x, h - 0.42, z, 0.39, 0.213, 2.19, teal);
    pole(x, h - 0.35, z, 0.468, 0.115, ivory);
    pole(x, h + 0.08, z, 0.179, 0.124, 0xe9331a, 0.073);
  }
  function cable(i, t, s) {
    const a = towers[i],
      b = towers[i + 1];
    return [
      lerp(a[0], b[0], t),
      lerp(a[1], b[1], t) - [0.81, 1.35, 0.19][i] * t * (1 - t),
      lerp(a[2], b[2], t) + s * 0.68,
    ];
  }
  for (const s of [-1, 1]) {
    at(26.35, 25.68);
    const drumZ = 25.68 + s * 0.68;
    rod([26.19, 3.16, drumZ], [26.86, 3.16, drumZ], 0.34, steel, 12);
    rod([26.135, 3.16, drumZ], [26.215, 3.16, drumZ], 0.27, brass, 12);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 10; j++) {
        const p = cable(i, j / 10, s),
          q = cable(i, (j + 1) / 10, s);
        at(p[0], p[2]);
        rod(p, q, 0.044, ink, 6);
      }
    }
    at(2, 16);
    rod([-0.41, 9.36, 14.8 + s * 0.68], cable(0, 0, s), 0.044, ink, 6);
  }

  // A suspended cabin on the downhill line. The hanger stays plumb.
  function gondola([x, y, z]) {
    at(x, z);
    const body = (dy, w, h, d, c, r) => slab(x, y + dy, z, w, h, d, c, r);
    rod([x - 0.33, y + 0.1, z - 0.14], [x + 0.33, y - 0.045, z + 0.14], 0.11, steel);
    for (const s of [-1, 1]) {
      rod([x, y, z], [x + s * 0.44, y - 0.666, z], 0.058, brass);
      disc(x + 0.22 * s, y + 0.137 - 0.048 * s, z + 0.13 * s + 0.045, 0.118, steel, 0.14);
    }
    body(-0.7, 1.79, 0.206, 1.31, 0xfff2cb, 0.086);
    body(-0.831, 1.91, 0.156, 1.41, 0xcb3925, 0.064);
    body(-1.188, 1.732, 0.692, 1.224, ink, 0.12);
    for (let i = -1; i <= 1; i++) {
      slab(x + 0.513 * i, y - 1.185, z + 0.626, 0.442, 0.533, 0.073, 0x4594a9);
      slab(x + 0.513 * i, y - 1.055, z + 0.663, 0.424, 0.223, 0.043, 0x8de2e0);
      slab(x + 0.513 * i, y - 1.356, z + 0.658, 0.428, 0.163, 0.047, 0x2c637e);
    }
    for (const s of [-1, 1]) {
      slab(x + s * 0.857, y - 1.196, z, 0.067, 0.518, 0.941, 0x6fc3cf);
      slab(x + s * 0.813, y - 1.177, z + 0.569, 0.081, 0.677, 0.152, ivory);
    }
    body(-1.513, 1.787, 0.151, 1.292, ivory);
    body(-1.787, 1.792, 0.475, 1.281, 0xde3822, 0.16);
    body(-2.019, 1.56, 0.145, 1.194, rust);
    for (const s of [-1, 1]) disc(x + 0.57 * s, y - 1.77, z + 0.677, 0.082, brass);
    disc(x, y - 1.762, z + 0.679, 0.134, ivory);
  }
  gondola(cable(1, 0.813, 1));

  // The stone stairs cross just two columns. Cut shallow treads into
  // ground level, rising visually against the stepped side walls.
  scarp(
    [
      [11.84, 42.23, 1.1],
      [14.22, 42.32, 1.27],
      [16, 42.31, 1.14],
      [17.8, 43.27, 1.54],
      [19.49, 43.3, 1.22],
    ],
    0,
    -1.52,
    tuff,
    true,
  );
  scarp(
    [
      [21.56, 43.18, 1.25],
      [24.97, 43.33, 1.51],
      [26.23, 42.29, 1.78],
      [27.89, 42.2, 1.94],
      [29.15, 41.08, 1.64],
      [30.98, 41.08, 1.87],
    ],
    0,
    -1.58,
    tuff,
    true,
  );
  for (let i = 0; i < 9; i++) {
    const z = 40.74 + i * 0.334;
    at(20.5, z);
    slab(20.5, 0.021, z, 2.04, 0.069, 0.329, 0x695759, 0.017);
    slab(20.5, 0.057, z - 0.019, 2.02, 0.041, 0.287, i % 3 ? 0xd6b39b : 0xe1c3a5, 0.015, -0.068);
    slab(20.5, 0.079, z + 0.079, 1.98, 0.024, 0.054, ivory, 0.008);
    if (i % 2 === 0)
      for (const s of [-1, 1]) {
        const y = 0.29 + 0.082 * i,
          x = 20.5 + 1.163 * s;
        slab(x, y * 0.5, z, 0.352, y, 0.684, 0x865552);
        slab(x, y, z, 0.396, 0.113, 0.676, 0xda9f6f);
        pole(x, y, z, 0.232, 0.099, steel);
        pole(x, y + 0.22, z, 0.085, 0.119, brass);
        if (i) rod([x, y + 0.218, z], [x, y + 0.054, z - 0.668], 0.051, 0x684430);
      }
  }
  // Short spur west of the grassy turn by Larry. A narrow tread on its
  // north side runs alongside the tall grass, just behind the crest.
  scarp(
    [
      [22.72, 47.2, 0.71],
      [24.46, 47.29, 0.83],
      [25.11, 48.18, 1.17],
      [29.1, 48.22, 1.24],
      [29.84, 49.2, 0.86],
      [31.34, 49.28, 0.73],
    ],
    0,
    -1.48,
    basalt,
    true,
  );
  for (const [x, z, s] of [
    [23.5, 46.22, 0.46],
    [26.85, 46.63, 0.72],
    [29.46, 46.64, 0.78],
    [30.85, 47.61, 0.75],
  ]) {
    at(x, z);
    crag(x, 0, z, s, 0.77 * s, s * 0.83, tuff);
    tuft(x + 0.08, s * 0.61, z, 0.35);
  }
  aside([cells], () => {
    // West-to-east hops. Each strip has a sloping grassy back, a russet
    // lip and a steep exposed eastern face. The Nugget lane is one tile.
    for (const [x, start] of [
      [10, 45],
      [13, 42],
      [15, 43],
      [17, 43],
    ]) {
      const ridge = [];
      for (let z = 52.4; z > start; z -= 0.8) ridge.push([x + 0.29 + jitter(0.052), z, range(0.43, 0.55)]);
      ridge.push([x + 0.29, start - 0.39, 0.56]);
      scarp(ridge, -0.77, 0, tuff, true);
      for (let z = start; z <= 52; z++) {
        at(x, z);
        crag(x - 0.08, 0.08, z, 0.27, range(0.27, 0.42), 0.63, moss);
        if (random() < 0.61) tuft(x - 0.184, 0.36, z + jitter(0.26), range(0.16, 0.27));
        for (let j = 0; j < 5; j++)
          chip(x + range(0.3, 0.47), 0, z + jitter(0.43), range(0.043, 0.132), range(0.076, 0.122), 0xb97454);
      }
    }
    scarp(
      [
        [9.69, 45.26, 0.58],
        [12.4, 45.33, 0.52],
        [12.48, 44.31, 0.59],
      ],
      0,
      -0.78,
      basalt,
      true,
    );
    scarp(
      [
        [15.22, 43.27, 0.44],
        [16.86, 43.24, 0.48],
      ],
      0,
      -0.74,
      basalt,
      true,
    );
  });
  // Entrance rail, with no rail or bollard across x=26,27.
  function rail(left, right, z, painted) {
    const color = painted ? steel : 0xa37351;
    for (let x = left; x <= right; x++) {
      at(x, z);
      const h = painted ? 0.84 : 0.625;
      const u = x - (x === left ? 0.36 : 0),
        v = x + (x === right ? 0.36 : 1);
      for (const y of [0.2, h - 0.175]) rod([u, y, z], [v, y, z], 0.067, painted ? jade : ivory);
      for (const a of x === right ? [u, v] : [u]) {
        pole(a, 0, z, h, 0.103, color);
        pole(a, h - 0.1, z, 0.125, 0.138, painted ? brass : ivory, 0.096);
        if (painted) slab(a, 0.098, z, 0.316, 0.224, 0.333, 0x715258);
      }
    }
  }
  rail(24, 25, 30, true);
  rail(28, 29, 30, true);
  rail(18, 34, 53, false);
  for (const { x, z } of map.signs) {
    sign(x, z);
    at(x, z);
    // Enamel trail markers name the forks by silhouette, even at scale.
    if (x === 4) {
      rod([x + 0.26, 0.915, z + 0.105], [x - 0.228, 0.915, z + 0.105], 0.024, teal);
      for (const s of [-1, 1])
        rod([x - 0.245, 0.915, z + 0.105], [x - 0.13, 0.915 + 0.068 * s, z + 0.105], 0.027, teal);
    } else {
      disc(x, 1.147, z + 0.087, 0.208, steel, 0.087);
      disc(x, 1.147, z + 0.1, 0.188, ivory, 0.035);
      if (x === 22) {
        rod([x - 0.146, 1.302, z + 0.119], [x + 0.156, 1.23, z + 0.119], 0.017, ink);
        pole(x, 1.182, z + 0.118, 0.087, 0.017, ink);
        slab(x, 1.118, z + 0.118, 0.226, 0.153, 0.047, rust, 0.014);
        for (const s of [-1, 1]) slab(x + s * 0.052, 1.138, z + 0.146, 0.063, 0.055, 0.026, ivory);
      } else {
        const a = point(x - 0.179, 1.091, z + 0.104, rust);
        point(x + 0.179, 1.091, z + 0.104, rust);
        point(x + 0.042, 1.262, z + 0.104, clay);
        point(x - 0.038, 1.262, z + 0.104, clay);
        quad(a, a + 1, a + 2, a + 3);
        disc(x, 1.307, z + 0.111, 0.027, 0xe5902d);
      }
    }
    tuft(x - 0.32, 0, z, 0.193);
    for (let i = 0; i < 4; i++) flower(x + 0.34 + jitter(0.088), z + 0.08 + jitter(0.142), 0xffad31);
  }

  // Use the town canopy for the distant mass and slimmer alpine trees
  // between the shelf and the paths. Never plant on the live berry soil.
  for (const [x, z, s] of [
    [19, 3, 1.22],
    [22.7, 3.8, 1.3],
    [25.03, 4.6, 0.95],
    [27.65, 3.66, 1.2],
    [30.71, 3.79, 1.08],
    [33, 4.42, 0.9],
    [35.76, 3.25, 1.28],
    [38.68, 4.47, 1.05],
    [38.29, 14.84, 0.74],
    [34.63, 15.74, 0.85],
    [31.01, 16.16, 0.67],
    [27.33, 16.72, 0.72],
    [3.3, 38.7, 1.19],
    [6.41, 39, 1.02],
    [8.22, 40.39, 0.9],
    [10.72, 41.91, 0.83],
    [1.1, 43, 1.14],
    [3.79, 43.87, 1.28],
    [9.64, 44, 0.98],
    [8.72, 45.77, 0.69],
    [3.64, 46.27, 0.66],
    [0.37, 45.09, 0.72],
    [22.33, 28.88, 0.74],
    [32.42, 28.6, 0.69],
    [34.18, 38.47, 1.17],
    [35.98, 41.19, 0.92],
    [32.33, 40.77, 0.96],
    [38.43, 43.13, 0.88],
    [1.27, 57.14, 0.75],
    [4.12, 57.65, 1.04],
    [7.44, 57.31, 0.92],
    [10.72, 56.41, 1.01],
    [13.37, 56.66, 1.09],
    [16.28, 56.82, 0.87],
    [19.32, 57.03, 0.91],
    [22.26, 57.07, 0.97],
    [25.87, 56.78, 0.85],
    [28.9, 56.45, 1],
    [32.32, 56.34, 0.81],
    [34.86, 55.95, 0.68],
  ])
    tree(x, z, s);
  for (const [x, y, z, s] of [
    [8.85, 2.15, 35.32, 0.94],
    [12.92, 2.1, 35.32, 0.68],
    [15.4, 1.74, 34.66, 0.99],
    [16.82, 2.85, 32.35, 0.93],
    [18.74, 1.75, 33.59, 0.71],
    [20.52, 1.02, 30.14, 0.78],
    [21.49, 0, 32.05, 1.08],
    [21.61, 0, 30.61, 1.27],
    [22.13, 0, 30.51, 0.98],
    [23.49, 0, 29.19, 1.18],
    [24.36, 0, 28.01, 0.93],
    [25.39, 0, 27.13, 0.83],
    [31.65, 0, 29.58, 0.788],
    [30.33, 0, 30.74, 1.11],
    [29.94, 0, 31.52, 0.87],
    [28.92, 0.92, 33.78, 0.83],
    [27.77, 1.19, 35.71, 0.86],
    [27.15, 1, 37.4, 0.72],
    [29.48, 1.31, 36.26, 1.01],
    [26.38, 0.62, 40.56, 1],
    [28.8, 0.92, 40.47, 1.14],
    [7.93, 0, 37.31, 0.87],
    [9.55, 0, 39.41, 0.82],
    [9.01, 0, 46.62, 1.13],
    [8.28, 0, 45.49, 1.16],
    [4.59, 0, 46.03, 1.1],
    [4.91, 0, 44.44, 1.28],
    [6.39, 1.38, 43.02, 1.08],
    [8.53, 1.03, 43.46, 1.3],
    [2.09, 0, 46.92, 0.98],
    [17.86, 2.42, 10.27, 1.13],
    [20.76, 2.48, 9.06, 0.89],
    [24.86, 0.97, 8.31, 1.12],
    [24.93, 0, 6.11, 0.95],
    [26.01, 0, 5.02, 0.68],
    [31.16, 0, 5.04, 0.72],
    [34.04, 0, 5.19, 0.9],
    [38.01, 0, 5.85, 1.2],
    [39.28, 0, 6.45, 1.09],
  ]) {
    at(x, z);
    cedar(x, y, z, s);
  }

  // Boulders in the tall grass, tiny encounter patches on the south
  // lip of the northern route, and the line of brush at the forest edge.
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const t = map.tile(x, z);
      if (t === 0xe0) {
        at(x, z);
        crag(x, 0, z, 0.54, 0.71, 0.46, basalt);
        tuft(x - 0.31, 0, z + 0.34, 0.23);
      }
      if (t === 0x25) {
        at(x, z);
        for (let j = 0; j < 11; j++) tuft(x + jitter(0.44), 0, z + jitter(0.43), range(0.205, 0.325));
      }
      if (t === 0xc6 || t === 0x16 || t === 0x17 || t === 0x3b8 || t === 0x218 || t === 0x203) {
        if (
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].every(([u, v]) => map.solid(x + u, z + v))
        )
          continue;
        if (x >= 23 && x <= 32 && z >= 23 && z <= 27) continue;
        at(x, z);
        const low = !map.solid(x, z - 1);
        const size = low ? range(0.37, 0.56) : range(0.61, 0.96);
        const green = random() < 0.75;
        crag(x, 0, z, 0.538, size * 0.79, 0.46, green ? moss : basalt);
        for (let j = 0; j < 4; j++) {
          const a = 2.4 * j + x,
            dx = 0.21 * cos(a),
            dz = 0.19 * sin(a);
          tuft(x + dx, size * (green ? 0.56 : 0.45), z + dz, range(0.24, 0.36), green && !low && j === 2);
        }
        for (let j = 0; j < 4; j++) {
          const a = random() * tau;
          tuft(
            x + 0.376 * cos(a),
            0.041,
            z + 0.355 * sin(a),
            range(0.21, 0.361),
            !low && j === 0 && random() < 0.36,
          );
        }
      }
    }
  // The flanking scree piles also catch the feet of the larger cliffs.
  for (const [x, z, w, h] of [
    [9.03, 36.23, 0.54, 0.91],
    [12.8, 36.26, 0.64, 0.53],
    [14.07, 36.11, 0.55, 0.73],
    [16.09, 35.13, 0.47, 0.47],
    [18.32, 34.13, 0.6, 0.62],
    [19.16, 33.36, 0.54, 0.76],
    [21, 32.66, 0.61, 0.63],
    [23.46, 29.51, 0.64, 0.6],
    [27.1, 36.27, 0.43, 0.66],
    [26.97, 37.32, 0.59, 0.41],
    [28.12, 34.47, 0.61, 0.58],
    [25.82, 39.57, 0.58, 0.51],
    [17.58, 43.08, 0.51, 0.62],
    [22.5, 43.31, 0.65, 0.46],
    [24.33, 43.23, 0.65, 0.49],
    [25.27, 43.16, 0.45, 0.71],
    [30.44, 42.05, 0.56, 0.69],
    [31.32, 42.11, 0.54, 0.49],
    [24.21, 47.24, 0.72, 0.45],
    [25.43, 48.17, 0.61, 0.49],
    [30.73, 49.12, 0.5, 0.46],
    [23.73, 10.19, 0.48, 0.47],
    [25.32, 9.19, 0.61, 0.78],
    [26.18, 8.49, 0.46, 0.48],
    [5.15, 46.36, 0.54, 0.71],
    [7.99, 46, 0.54, 0.79],
    [8.86, 47.83, 0.54, 0.6],
    [4.62, 47.21, 0.61, 0.76],
  ]) {
    at(x, z);
    crag(x, 0, z, w, h, w * 0.72, choose([tuff, basalt, shale]));
    tuft(x - 0.3 * w, 0.68 * h, z + 0.25 * w, 0.276, random() < 0.36);
    for (let j = 0; j < 9; j++) {
      const u = x + jitter(0.72),
        v = z + range(0.22, 0.59);
      const r = range(0.079, 0.21);
      chip(u, 0.009, v, r, r * range(0.52, 1.12), choose([0xab6551, 0xdf945f, 0x975757, 0xe2a366]));
    }
  }

  // Jagged Pass narrows between the cedars. Half-buried risers and
  // paired ochre waymarks distinguish the pass from the eastbound jumps.
  at(6.5, 46);
  for (let i = 0; i < 7; i++) {
    const z = 46.92 - 0.32 * i;
    const len = 1.57 + 0.12 * cos(5 * i);
    slab(6.5 + jitter(0.064), 0.023, z, len, 0.084, 0.231, 0xc48854, 0.034);
    for (const s of [-1, 1]) pole(6.5 + 0.62 * s, 0, z, 0.074, 0.04, 0x695058);
  }
  for (const s of [-1, 1]) {
    const x = 6.5 + 1.137 * s;
    pole(x, 0, 46.31, 0.972, 0.126, 0x83482f);
    pole(x, 0.73, 46.31, 0.113, 0.132, brass);
    pole(x, 0.89, 46.31, 0.117, 0.154, ivory, 0.093);
    rod([x, 0.53, 46.31], [x - 0.072 * s, 0.43, 45.03], 0.057, 0xb87940);
    pole(x - 0.072 * s, 0, 45.03, 0.639, 0.104, 0x614135);
    crag(x + s * 0.66, 0, 45.19, 0.58, 1.41, 0.46, basalt);
    tuft(x + s * 0.27, 0, 46.66, 0.221, true);
  }

  // Exposed spurs interrupt the long layers. Root low ground cover
  // directly in the fractured cap instead of scattering it on the lane.
  function outcrop(x, y, z, w, h, d, green = false) {
    at(x, z);
    crag(x, y, z, w, h, d, green ? moss : choose([basalt, tuff, shale]));
    for (let j = 0; j < 4; j++) {
      const s = range(0.2, 0.48),
        a = j * 2.41 + x;
      const u = x + w * s * cos(a),
        v = z + d * s * sin(a);
      tuft(u, y + h * range(0.877, 0.952), v, min(w * 0.64, range(0.32, 0.56)), j === 0 && random() < 0.58);
    }
  }
  for (const pile of [
    [17.51, 0, 11.42, 2.22, 3.27, 1.87],
    [19.33, 0, 11.39, 1.01, 2.01, 1.24],
    [20.09, 0, 12.83, 0.84, 0.94, 0.58],
    [17.24, 0, 12.85, 1.26, 1.85, 0.81],
    [16.34, 1, 9.74, 1.59, 3.16, 1.14],
    [18.41, 1.3, 9.09, 1.41, 2.77, 1.6],
    [21.78, 0, 13.42, 0.76, 0.63, 0.56],
    [23.05, 0, 14.64, 0.95, 0.93, 0.73],
    [24.5, 0, 14.96, 1.08, 1.14, 0.83],
    [25.62, 0, 14.28, 0.68, 0.71, 0.64],
    [22.09, 0, 15.42, 1.39, 1.67, 1.2],
    [19.73, 0, 15, 1.46, 2.31, 1.54],
    [24.51, 0, 16.48, 1.44, 1.97, 1.21],
    [26.6, 0, 15.96, 1.24, 1.49, 1.1],
    [29.49, 0, 14.97, 1.34, 1.1, 0.82, true],
    [32.47, 0, 13.79, 0.98, 0.93, 0.69, true],
    [34.32, 0, 13.16, 0.92, 0.82, 0.86, true],
    [38.05, 0, 12.76, 1.22, 1.04, 1, true],
    [26.29, 0, 5.06, 0.82, 0.68, 0.51, true],
    [28.33, 0, 4.95, 1.34, 0.71, 0.57, true],
    [30.13, 0, 5.08, 1.1, 0.67, 0.57, true],
    [32.56, 0, 5.27, 0.97, 0.93, 0.63, true],
    [8.26, 1.92, 34.94, 1.47, 1.88, 1.29],
    [13.44, 1.29, 35.16, 1.18, 1.72, 0.92],
    [15.68, 1.51, 34.31, 0.87, 1.12, 0.73],
    [17.39, 1.42, 33.19, 0.96, 1.19, 0.93],
    [18.74, 0.93, 32.35, 0.74, 1.59, 1.17],
    [20.21, 0.65, 31.12, 1.08, 1.05, 0.74],
    [30.49, 0.71, 32.41, 0.89, 1.1, 1.32],
    [29.12, 0.72, 34.75, 0.91, 1.31, 1.03],
    [28.75, 0.78, 36.93, 1.19, 1.02, 1.32],
    [27.56, 0.36, 39.32, 1.09, 1.48, 1.44],
    [24.42, 0, 40.71, 1.17, 0.93, 0.64],
    [22.95, 0, 41.23, 0.64, 0.76, 0.53],
    [22.95, 0, 47.13, 0.49, 0.67, 0.61],
    [24.8, 0, 47.75, 0.58, 0.93, 0.55],
    [26.98, 0, 48.01, 0.61, 0.69, 0.43],
    [30.17, 0, 48.42, 0.86, 0.82, 0.76],
    [31.02, 0, 48.03, 0.52, 0.81, 0.68],
    [10.21, 0, 45.15, 0.51, 0.68, 0.62, true],
    [12.46, 0, 44.4, 0.53, 0.73, 0.65],
    [16.18, 0, 43.01, 0.51, 0.69, 0.51, true],
    [33.34, 0, 42.19, 1.21, 1.58, 0.93],
    [37.4, 0, 43.73, 1.52, 1.61, 1.05],
    [39.12, 0, 44.13, 1.43, 1.23, 0.97],
    [37.64, 0, 54.11, 1.87, 1.23, 1.28],
  ])
    outcrop(...pile);
  for (const [x, z, s] of [
    [15, 5, 1.27],
    [18, 5, 1.22],
    [12.5, 6, 1.49],
    [20, 1, 1.29],
    [28, 1, 1.37],
    [35, 1, 1.47],
    [18, 8, 0.88],
    [32, 37, 0.84],
    [37.68, 40.93, 0.98],
  ])
    tree(x, z, s);

  // Round off the ends where the stone stair returns into the hill.
  outcrop(11.27, 0, 40.63, 1.06, 1.31, 0.83);
  outcrop(12.18, 0, 41.28, 0.76, 1.14, 0.93, true);
  outcrop(23.8, 0, 41.49, 0.89, 0.78, 0.65);
  outcrop(25.14, 0, 41.47, 0.96, 0.89, 0.69, true);
  outcrop(32.8, 0, 30.93, 1.22, 1.15, 1.13);
  outcrop(32.53, 0, 33.03, 1.31, 1.93, 1.14);

  // Cream and orange blooms group around the road bends. Leave the
  // eastern entry to Route 111 and the westward hiker's patrol open.
  for (const [x, z] of [
    [2.67, 48.5],
    [3.19, 52.84],
    [8.82, 52.61],
    [10.98, 47.24],
    [12.36, 51.29],
    [16.48, 50.18],
    [18.21, 49.61],
    [18.85, 44.71],
    [22.63, 45.18],
    [24.41, 49.09],
    [32.09, 48.29],
    [35.27, 46.28],
    [37.28, 51.19],
    [22.79, 52.49],
    [27.47, 52.3],
    [31.76, 52.37],
    [26.39, 7.36],
    [31.83, 8.51],
    [37.89, 10.54],
  ]) {
    const color = choose([0xffbf36, 0xff8038, 0xffeec0, 0xff9461]);
    for (let j = 0; j < 19; j++) {
      const u = x + jitter(0.59),
        v = z + jitter(0.27);
      if (map.tile(round(u), round(v)) !== 1) continue;
      flower(u, v, j % 4 ? color : 0xfff0ae);
    }
  }
  // Broken pumice at the road shoulders, thinning where traffic turns.
  function gravel(x, z) {
    at(x, z, 1);
    for (let i = 0; i < 6; i++) {
      const r = range(0.028, 0.102);
      chip(
        x + jitter(0.233),
        0.004,
        z + jitter(0.122),
        r,
        0.25 * r,
        choose([0xcea065, 0xebbb77, 0xf9d391, 0xd69359]),
      );
    }
  }
  for (let i = 0; i < 106; i++) {
    const x = range(20, 39.42);
    const z = 50.46 - smoothstep(x, 34.69, 36.15);
    const side = choose([-1, 1]);
    if (x > 21.6 || side > 0) gravel(x, z + side * range(0.64, 1.04));
  }
  for (let i = 0; i < 33; i++) {
    gravel(20.5 + choose([-1, 1]) * range(0.71, 1.03), range(43.94, 49.54));
    const x = range(0.11, 5.83);
    gravel(x, 49.48 + smoothstep(x, 1.41, 3.01) + choose([-1, 1]) * range(0.59, 0.98));
  }

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, i, material: kind } of cells.values()) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geometry.setIndex(i);
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, material);
    mesh.userData.fieldMaterial = kind;
    mesh.castShadow = kind === 0;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
