// Magma Hideout, 2F 1R • the excavation galleries
export const name = "Magma Hideout · 2F 1R";
export const indoor = true;

// Grunts 4 and 5 patrol around the excavator. 14 looks east and 3 north.
// The field owns their graphics (119/120) and FLAG_HIDE_MAGMA_HIDEOUT_GRUNTS.
// The three Strength objects at the approach are on 1F, across warp 1.
export const actors = { 1: 2, 2: 2, 3: 1, 4: 2 };

export default function galleries({ T, root, map, random }) {
  const { sin, cos, abs, min, max, hypot, exp, floor, round, PI } = Math;
  const { width, height, solid, tile, warps } = map;
  const { smoothstep: smooth, lerp } = T.MathUtils;
  const tau = 2 * PI,
    sq = (x) => x * x;
  const rand = (a, b) => lerp(a, b, random());
  const pick = (a) => a[floor(random() * a.length)];
  const pigments = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const blend = (a, b, t) =>
    paint(a)
      .clone()
      .lerp(paint(b), min(1, max(0, t)));
  const ink = 0x211a30,
    coal = 0x322137,
    wine = 0x672639,
    red = 0xb42732;
  const enamel = 0xe23c30,
    copper = 0xcb673f,
    brass = 0xf4a540,
    bone = 0xffdf9c;
  const iron = 0x353247,
    slate = 0x575064,
    steel = 0xa38d81,
    ivory = 0xf9d59e;
  const amber = new T.Color(2.4, 0.69, 0.07),
    lamp = new T.Color(2.45, 1.48, 0.46);

  const position = [],
    color = [],
    index = [];
  function pt(x, y, z, c, gain = 1) {
    const p = paint(c);
    color.push(p.r * gain, p.g * gain, p.b * gain);
    return position.push(x, y, z) / 3 - 1;
  }
  const next = () => position.length / 3;
  function quad(a, b, c, d) {
    index.push(a, b, d, b, c, d);
  }
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }

  const doors = warps.filter((w) => tile(w.x, w.z) === 0x25e);
  const south = warps.find((w) => tile(w.x, w.z) === 0x309);
  const rig = (x, z) => x >= 14 && x <= 17 && z >= 16 && z <= 18;
  // Cut the tunnels back through the rock. The extra throat is visible
  // through the arch, but the threshold is on the actual warp cell.
  function gallery(x, z) {
    if (x === south.x && z > south.z && z <= south.z + 2) return true;
    return x >= 0 && z >= 0 && x < width && z < height && (!solid(x, z) || rig(x, z));
  }
  const inside = (x, z) => gallery(round(x), round(z));
  const stair = (x, z) => tile(round(x), round(z)) === 0x2af;
  const runs = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!stair(x, z) || stair(x - 1, z) || stair(x, z - 1)) continue;
      let w = 1,
        d = 1;
      while (stair(x + w, z)) w++;
      while (stair(x, z + d)) d++;
      runs.push([x + (w - 1) * 0.5, z + (d - 1) * 0.5, w, d]);
    }
  // Signed distance to the stepped excavation. Also used for the ash
  // caught against the cliff toes and for fitting the larger slag heaps.
  function clearance(x, z, limit = 2) {
    const u = round(x),
      v = round(z),
      room = gallery(u, v),
      n = Math.ceil(limit);
    let d = limit;
    for (let j = v - n; j <= v + n; j++)
      for (let i = u - n; i <= u + n; i++) {
        if (gallery(i, j) === room) continue;
        d = min(d, hypot(max(0, abs(x - i) - 0.5), max(0, abs(z - j) - 0.5)));
      }
    return room ? d : -d;
  }
  // Cut the near lip down along each switchback. A high wall behind
  // one walk is also foreground for the walk immediately to its north.
  function cut(x, z, h) {
    for (let j = floor(z); j >= z - 3.6; j--) {
      const rise = 0.06 + 1.13 * max(0, z - j - 0.19);
      if (rise >= h) break;
      for (let i = round(x) - 1; i <= round(x) + 1; i++) {
        if (gallery(i, j)) h = min(h, rise + 3.8 * max(0, abs(x - i) - 0.44));
      }
    }
    return h;
  }
  function segment(x, z, a, b) {
    const u = b[0] - a[0],
      v = b[1] - a[1];
    const k = max(0, min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v)));
    return hypot(x - a[0] - k * u, z - a[1] - k * v);
  }

  // The melt runs through the *closed* seams between galleries. Each
  // control point carries the local half-width. Separate lobes die back
  // into thin threads of glass rather than encircling the whole room.
  const flows = [
    [
      [1.1, -1, 0.35],
      [3.5, 2.3, 0.74],
      [4.9, 3, 0.41],
      [5.8, 4.8, 0.04],
    ],
    [
      [10.3, 1.95, 0.04],
      [12.1, 1.23, 0.36],
      [13.8, -0.32, 0.66],
      [17.7, -1.2, 0.23],
    ],
    [
      [15.8, 2.1, 0.05],
      [17.6, 2.63, 0.32],
      [20.3, 1.7, 0.53],
      [22.1, 0.32, 0.14],
    ],
    [
      [29.6, -0.6, 0.52],
      [28.82, 1.7, 0.55],
      [30.35, 4, 0.91],
      [30.1, 7.68, 0.32],
      [28.74, 10.3, 0.1],
    ],
    [
      [2.41, 4.6, 0.08],
      [2.75, 7.66, 0.43],
      [4.23, 9.32, 0.11],
      [2.67, 11.68, 0.66],
      [3.44, 14.4, 0.13],
    ],
    [
      [6.1, 7, 0.015],
      [8.5, 7.06, 0.16],
      [11.8, 6.97, 0.05],
    ],
    [
      [14, 7, 0.018],
      [16.7, 7.06, 0.17],
      [17.8, 6.97, 0.08],
      [20.31, 7, 0.023],
    ],
    [
      [4.5, 12.05, 0.28],
      [5.62, 14.1, 0.42],
      [6.27, 15.95, 0.37],
      [5.03, 18.52, 0.7],
      [5.38, 22.2, 0.18],
      [7.83, 24.02, 0.87],
      [7.12, 27.83, 0.48],
      [9.41, 31.4, 0.3],
    ],
    [
      [12.06, 12.93, 0.018],
      [14.6, 12.59, 0.39],
      [16.43, 12.26, 0.2],
      [18.72, 12.6, 0.33],
      [20.61, 12.26, 0.06],
    ],
    [
      [27.63, 13.16, 0.09],
      [25.63, 13.85, 0.71],
      [24.42, 14.88, 0.07],
    ],
    [
      [30, 14.2, 0.43],
      [27.74, 16.8, 0.91],
      [26.64, 19.6, 0.46],
      [27.74, 21.14, 0.75],
      [24.82, 23.15, 0.43],
      [25.2, 25.85, 0.61],
      [23.6, 28.46, 0.9],
      [24.25, 32.7, 0.27],
    ],
    [
      [13.72, 21.46, 0.05],
      [15.34, 22.19, 0.29],
      [16.02, 21.55, 0.33],
      [18.9, 21.88, 0.03],
    ],
    [
      [18.67, 25, 0.03],
      [20.3, 24.97, 0.13],
      [22.2, 25.1, 0.02],
    ],
    [
      [7.92, 27.2, 0.23],
      [9.83, 29.83, 0.41],
      [10.41, 32.1, 0.57],
      [9.52, 34.54, 0.12],
    ],
    [
      [13.73, 28.78, 0.02],
      [15.7, 28.42, 0.35],
      [17.76, 28.74, 0.26],
      [20.2, 28.32, 0.09],
    ],
    [
      [22.71, 28.44, 0.22],
      [21.9, 30.82, 0.44],
      [20.03, 31.49, 0.12],
      [19.84, 33.52, 0.48],
      [21.35, 35.48, 0.68],
      [20.6, 37.4, 0.15],
    ],
    [
      [10.48, 36.64, 0.5],
      [12.54, 35.13, 0.44],
      [15.31, 34.56, 0.06],
    ],
  ];
  function heat(x, z) {
    let hot = 0;
    for (const flow of flows)
      for (let i = 1; i < flow.length; i++) {
        const a = flow[i - 1],
          b = flow[i];
        if (
          x < min(a[0], b[0]) - 2 ||
          x > max(a[0], b[0]) + 2 ||
          z < min(a[1], b[1]) - 2 ||
          z > max(a[1], b[1]) + 2
        )
          continue;
        const r = (a[2] + b[2]) * 0.5;
        hot = max(
          hot,
          (0.67 + 0.33 * smooth(r, 0.05, 0.58)) * (1 - smooth(segment(x, z, a, b), r * 0.45, 0.42 + 1.9 * r)),
        );
      }
    return hot;
  }
  // Where two cliffs are back to back, expose the molten core of the
  // ridge between separate, low shells of clinker.
  const vents = [
    [7.94, 7, 1.34, 0.23],
    [16.85, 7.04, 2.44, 0.16],
    [14.86, 12.53, 2.23, 0.38],
    [18.43, 12.51, 1.81, 0.29],
    [16.53, 21.83, 1.94, 0.35],
    [20.68, 25, 1.61, 0.18],
    [16.99, 28.55, 2.17, 0.33],
  ];
  function vent(x, z) {
    let f = 0;
    for (const [u, v, w] of vents) if (abs(z - v) < 1.11) f = max(f, 1 - smooth(abs(x - u) / w, 0.34, 1));
    return f;
  }

  const roads = [
    [
      [8, 2],
      [8.44, 4.33],
      [13.74, 4.67],
      [17.55, 5.34],
      [22.28, 5.38],
      [22.5, 7],
      [21.69, 9.41],
      [16.03, 9.98],
      [10.7, 9.61],
      [9.54, 10.53],
      [9.5, 13],
      [10.22, 16.03],
      [11.36, 19],
      [13.88, 19.71],
      [18.43, 19.81],
      [20.5, 20.45],
      [20.5, 22],
      [19.94, 23.44],
      [17.23, 24.02],
      [17, 25.62],
      [16.13, 26.6],
      [12.93, 26.66],
      [12.13, 27.34],
      [12, 29.9],
      [12.71, 31.71],
      [16.56, 31.87],
      [17, 33.66],
    ],
    [
      [10.26, 15.47],
      [12.72, 14.87],
      [17, 14.66],
      [20.36, 15.18],
      [21.72, 17.65],
      [20.28, 20.19],
    ],
    [
      [11, 23],
      [11.63, 25.24],
      [13.4, 26.65],
    ],
  ];
  const ash = [0x9b574d, 0x9b4c40, 0xc57551, 0xe6a266, 0xad624f, 0xecbb85];
  function ground(x, z) {
    const edge = clearance(x, z, 1.55);
    let d = 2;
    for (const road of roads)
      for (let i = 1; i < road.length; i++) {
        const a = road[i - 1],
          b = road[i];
        if (z >= min(a[1], b[1]) - 2 && z <= max(a[1], b[1]) + 2) d = min(d, segment(x, z, a, b));
      }
    const ripple = sin(3.2 * x + 1.1 * z + sin(4 * z)) * 0.48 + cos(4 * z - 1.38 * x) * 0.52;
    const wind = sin(1.43 * z + 0.64 * x + 0.65 * ripple) * cos(0.76 * x - 0.39 * z);
    const grit = sin(z * 17 + x * 2) * cos(13 * x - 6 * z);
    const track = 1 - smooth(d + 0.14 * ripple + 0.17 * wind, 0.23, 1.52);
    const vein = sin(13.8 * z - 5 * x + 1.7 * ripple + 2 * wind);
    const dust =
      0.31 + 0.16 * wind + 0.091 * ripple + 0.045 * vein + 0.049 * grit + 0.34 * track + rand(-0.048, 0.048);
    const p = blend(0x763946, 0xf5aa6d, dust);
    // Soot under the two tracks, oil in the service bay, and light
    // from the narrow pool of hot rock at each step in the cliff.
    const motor = hypot(max(0, abs(x - 15.5) - 1.8), max(0, abs(z - 17) - 1.19));
    const light = smooth(edge, -0.09, 1.07) * (0.22 + 0.78 * smooth(motor, 0.03, 0.94));
    const c = blend(0x411d35, p, 0.105 + 0.895 * light);
    const glow = heat(x, z);
    c.r += 0.29 * glow;
    c.g += 0.045 * glow;
    for (const w of doors)
      if (abs(x - w.x) < 1.13 && z > w.z - 1.62 && z < w.z + 0.82)
        c.lerp(paint(ink), 1 - smooth(z - w.z, -0.65, 0.74));
    if (z > 33.23 && abs(x - south.x) < 1) c.lerp(paint(ink), smooth(z, 33.23, 34.68));
    return c;
  }
  // Jitter the sampling within each patch, sharing the boundary points.
  // Nothing raises the live movement plane, including the two patrols.
  const rows = new Map();
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!gallery(x, z)) continue;
      const row = [];
      for (let j = 0; j <= 5; j++)
        for (let i = 0; i <= 5; i++) {
          const key = x * 5 + i + 256 * (z * 5 + j);
          if (!rows.has(key)) {
            const u = x - 0.5 + i * 0.2 + (i % 5 ? rand(-0.064, 0.064) : 0);
            const v = z - 0.5 + j * 0.2 + (j % 5 ? rand(-0.064, 0.064) : 0);
            rows.set(key, pt(u, 0, v, ground(u, v)));
          }
          const k = row.push(rows.get(key)) - 1;
          if (i && j) quad(row[k - 7], row[k - 1], row[k], row[k - 6]);
        }
    }
  function scale(x, y, z, w, d, q, c) {
    const u = cos(q),
      v = sin(q),
      n = 6,
      a = next();
    for (let i = 0; i < n; i++) {
      const t = (tau * i) / n,
        dx = w * cos(t) * rand(0.73, 1.16),
        dz = d * sin(t) * rand(0.79, 1.2);
      pt(x + dx * u - dz * v, y, z + dx * v + dz * u, c, 0.94 + 0.12 * sin(t));
    }
    for (let i = 1; i < n - 1; i++) index.push(a, a + i + 1, a + i);
  }
  // Worn lapilli and brush-like drifts of crushed pumice. Distinguish
  // the pale flecks of 310/311 with larger, mica-bright clusters.
  for (let z = 1; z < 34; z++)
    for (let x = 0; x < width; x++) {
      if (solid(x, z) || stair(x, z) || tile(x, z) === 0x25e || tile(x, z) === 0x256) continue;
      const mica = [0x310, 0x311].includes(tile(x, z));
      for (let i = 0; i < (mica ? 7 : 3); i++) {
        const u = x + rand(-0.49, 0.49),
          v = z + rand(-0.49, 0.49);
        const s = rand(0.036, 0.125) * (mica ? 1.4 : 1),
          q = rand(-0.52, 0.31);
        const c = blend(ground(u, v), mica ? bone : pick(ash), rand(0.25, 0.66));
        scale(u, 0.004, v, s, 0.56 * s, q, c.clone().multiplyScalar(0.68));
        scale(u + 0.012, 0.009, v - 0.014, s * 0.88, s * 0.4, q, c);
        for (let j = 0; j < 2; j++)
          scale(
            u + rand(-0.25, 0.25),
            0.006,
            v + rand(-0.16, 0.16),
            s * rand(0.23, 0.53),
            s * 0.21,
            q,
            blend(c, pick(ash), 0.36),
          );
      }
    }
  // Thin forks of old cooling cracks. Silt still fills all but a fine
  // dark core on the walking surface, with a flaked edge on the lit side.
  function fracture(x, z, q, size, width, fork) {
    for (let i = 0; i < 6; i++) {
      const w = max(0.0025, (width * (6 - i)) / 6);
      q += rand(-0.71, 0.71);
      const u = x + size * cos(q),
        v = z + size * sin(q);
      if (clearance(u, v, 0.26) < 0.14 || stair(u, v) || stair(x, z) || rig(round(u), round(v))) break;
      const stain = ground(u, v);
      const shade = blend(stain, 0x4b2339, 0.6),
        glint = blend(stain, ivory, 0.26);
      const a = next();
      for (const [X, Z, m] of [
        [x, z, w],
        [u, v, w * 0.82],
      ]) {
        for (const [t, c] of [
          [-1, glint],
          [0, shade],
          [1.36, shade],
        ])
          pt(X - t * m * sin(q), 0.008, Z + t * m * cos(q), c);
      }
      quad(a, a + 1, a + 4, a + 3);
      quad(a + 1, a + 2, a + 5, a + 4);
      if (i === 2 && fork) fracture(x, z, q + 1.32, size * 0.62, w * 0.81, false);
      x = u;
      z = v;
    }
  }
  const floorEnd = index.length;

  // The basalt breaks on two planes. The outer skin of a pillow is
  // blue-black, with an iron-rich fracture and a thin sunlit arris.
  const rind = [0x331f34, 0x482538, 0x51283a, 0x412137, 0x592635];
  const flint = [0x763547, 0x88504b, 0x6d3a47, 0x633048, 0x965044];
  const oxide = [0xad5241, 0xbd5b43, 0xa04b41, 0xcf7249, 0x853945];
  function rock(x, y, z, w, h, d, q, base, top, n = 7, band = false) {
    const u = cos(q),
      v = sin(q),
      phi = rand(0, tau);
    const lean = rand(-0.18, 0.18),
      dip = rand(-0.17, 0.17),
      slope = rand(-0.16, 0.16);
    const small = h < 0.39,
      a = next();
    // Small grit and sparks need only a broken rim and a raised tip.
    if (h < 0.1 && w < 0.102) {
      for (let i = 0; i < n; i++) {
        const t = (tau * i) / n + phi,
          r = rand(0.82, 1.12);
        const X = w * cos(t) * r,
          Z = d * sin(t) * r;
        pt(x + X * u - Z * v, max(0.002, y), z + X * v + Z * u, base, 0.76 + 0.23 * cos(t));
        index.push(a + i, a + n, a + ((i + 1) % n));
      }
      pt(x + w * lean, y + h, z + d * dip, top, rand(1, 1.22));
      return;
    }
    // Fit projections on the outer corners of the bends to the actual
    // haul road. Leave the boot lane clear over its entire width.
    let west = -Infinity,
      east = Infinity,
      north = -Infinity,
      south = Infinity;
    if (h > 0.1) {
      for (let j = round(z) - 2; j <= round(z) + 2; j++)
        for (let i = round(x) - 2; i <= round(x) + 2; i++) {
          if (!gallery(i, j)) continue;
          if (abs(x - i) > abs(z - j)) {
            if (x > i) west = max(west, i + 0.393);
            else east = min(east, i - 0.393);
          } else if (z > j) north = max(north, j + 0.393);
          else south = min(south, j - 0.393);
        }
    }
    const fit = (p, b, c) => (p < b ? b + (p - b) * 0.08 : p > c ? c + (p - c) * 0.08 : p);
    // Reserve the lamp recesses in the rock on either side of the doors.
    for (const door of doors) {
      if (abs(z - door.z + 0.28) > 1.21 || abs(x - door.x) > 2.31 || h < 0.56) continue;
      if (x > door.x) west = max(west, door.x + 1.065);
      else east = min(east, door.x - 1.065);
    }
    function corner(U, H, V, c, k) {
      U = fit(U, west, east);
      V = fit(V, north, south);
      const limit = cut(U, V, H);
      if (H > limit) H = limit + 0.082 * (H - limit);
      return pt(U, H, V, c, k);
    }
    const ring = small
      ? [
          [1, 0, 0.25],
          [0.72, 0.79, 0.99],
        ]
      : y < -0.4
        ? [
            [1, 0, 0.32],
            [0.9, 0.68, 0.71],
            [0.68, 0.969, 1.07],
          ]
        : [
            [0.93, 0, 0.25],
            [1, 0.28, 0.58],
            ...(band
              ? [
                  [0.92, 0.44, 0.78],
                  [0.915, 0.51, 1.1],
                  [0.81, 0.55, 0.36],
                ]
              : []),
            [0.925, 0.785, 0.62],
            [0.773, 0.946, 1.25],
            [0.647, 0.995, 0.87],
          ];
    const seam = blend(top, copper, rand(0.19, 0.69));
    // The oxide layer thins over broad runs of blue-black glass.
    const glass = small ? 0 : smooth(sin(0.82 * x + 1.13 * z) + 0.46 * cos(2 * x - z), -0.92, 0.96);
    const cap = blend(top, 0x494259, 0.12 * glass + 0.49 * glass * glass);
    for (let i = 0; i < n; i++) {
      const t = (tau * i) / n + phi;
      const r = rand(0.88, 1.12),
        rx = r * cos(t),
        rz = r * sin(t);
      const fault = 0.49 * sin(3 * t + phi) + 0.4 * cos(2 * t - phi);
      for (let j = 0; j < ring.length; j++) {
        const [R, f, k] = ring[j],
          b = R * (1 + 0.054 * fault * sin(7 * f));
        const X = w * (rx * b + f * lean),
          Z = d * (rz * b + f * dip);
        const U = x + X * u - Z * v,
          V = z + X * v + Z * u;
        const H = y + h * (f + f * (slope * rx + 0.055 * fault + 0.055 * rz) + 0.043 * fault * sin(f * PI));
        const lip = smooth(rx * u - rz * v + 0.47 * fault, -0.42, 0.87);
        const c =
          f === 0.946
            ? blend(cap, 0xe2986a, 0.31 * lip)
            : f >= 0.93
              ? cap
              : f === 0.51
                ? blend(base, seam, 0.32 + 0.68 * lip)
                : blend(base, cap, f * 0.35);
        corner(U, H, V, c, k * (0.94 + 0.15 * fault + 0.067 * rx));
      }
    }
    const m = ring.length;
    const mx = x + w * lean * u - d * dip * v,
      mz = z + w * lean * v + d * dip * u;
    const center = corner(mx, y + h * 1.01, mz, cap, 1.03);
    for (let i = 0; i < n; i++) {
      const l = a + i * m,
        r = a + ((i + 1) % n) * m;
      for (let j = 1; j < m; j++) quad(l + j - 1, l + j, r + j, r + j - 1);
      index.push(l + m - 1, center, r + m - 1);
    }
  }

  // Dark floor of the cooling trench. A lobe has a cooler solidified
  // bank, a dipped red meniscus and two uneven lanes of flowing melt.
  // Close the trench locally. Restrict each section to a culling cell
  // so the far side of the cave does not keep the near bank on screen.
  for (let z = -5; z < 40; z += 5)
    for (let x = -5; x < 35; x += 5) {
      if (clearance(x + 2, z + 2, 10) < -8.7) continue;
      const bed = next();
      for (let j = 0; j <= 5; j++)
        for (let i = 0; i <= 5; i++) {
          const u = x + i - 0.5,
            v = z + j - 0.5,
            f = heat(u, v);
          const k = bed + i + 6 * j;
          pt(u, -0.32 + 0.08 * f, v, blend(0x1e1227, 0x96302f, f * f));
          if (i && j) quad(k - 7, k - 1, k, k - 6);
        }
    }
  const embers = [];
  const fire = [
    [-1.52, -0.56, ink],
    [-1.29, -0.24, 0x472036],
    [-1.03, -0.095, 0xaa2c26],
    [-0.84, -0.134, 0xff4216],
    [-0.41, -0.096, new T.Color(1.88, 0.21, 0.016)],
    [-0.16, -0.077, amber],
    [0.04, -0.076, new T.Color(2.43, 0.47, 0.024)],
    [0.47, -0.101, new T.Color(1.85, 0.19, 0.012)],
    [0.83, -0.136, 0xf9401e],
    [1.06, -0.09, 0x902033],
    [1.27, -0.24, coal],
    [1.52, -0.56, ink],
  ];
  for (const flow of flows) {
    const spine = [];
    for (let i = 1; i < flow.length; i++) {
      const [x, z, r] = flow[i - 1],
        [u, v, s] = flow[i],
        n = Math.ceil(hypot(x - u, z - v) * 6);
      for (let j = 0; j < n; j++) spine.push([lerp(x, u, j / n), lerp(z, v, j / n), lerp(r, s, j / n)]);
    }
    spine.push(flow.at(-1));
    let previous;
    for (let i = 0; i < spine.length; i++) {
      const [x, z, w] = spine[i],
        [x1, z1] = spine[max(0, i - 2)],
        [x2, z2] = spine[min(spine.length - 1, i + 2)];
      const q = Math.atan2(z2 - z1, x2 - x1),
        u = cos(q),
        v = sin(q);
      const width = w * (0.98 + 0.118 * cos(1.2 * i) + rand(-0.12, 0.12));
      const bend = w * (0.17 * sin(i * 0.68) + rand(-0.079, 0.079));
      const k = next();
      const lift = vent(x, z) * 0.229;
      for (const [r, y, c] of fire) {
        const d = r * width + bend;
        const bank = abs(r) > 1.4;
        pt(
          x - v * d,
          bank ? y : y + lift + rand(-0.012, 0.012),
          z + u * d,
          c,
          bank ? 0.45 : rand(0.83, 1.11),
        );
      }
      if (i)
        for (let j = 1; j < fire.length; j++) {
          const l = previous + j;
          quad(l - 1, l, k + j, k + j - 1);
        }
      previous = k;
      if (w < 0.14) continue;
      if (random() < 0.24) {
        const t = w * rand(-0.76, 0.75),
          s = w * rand(0.11, 0.4);
        rock(x - v * t, -0.151 + lift, z + u * t, s * 1.39, 0.126, s * 0.81, q, 0xb73223, pick(rind), 5);
      }
      if (random() < 0.25) embers.push([x, z, w]);
    }
  }

  // Sintered crust out to the dark of the cave. Taller formations group
  // in fans at the bends and split the river into pockets of light.
  for (let z = -4; z < 40; z += 0.97)
    for (let x = -4; x < 37; x += rand(0.78, 1.45)) {
      const u = x + rand(-0.38, 0.38),
        v = z + rand(-0.36, 0.36);
      const edge = -clearance(u, v, 6);
      if (edge < 0.79 || edge > 5.9) continue;
      const hot = heat(u, v),
        k = smooth(edge, 1.3, 5.7);
      if (hot > 0.85 || (v < 2 && abs(u - 8) < 1.21)) continue;
      const peak = sin(0.91 * u + 0.51 * v) * cos(v * 0.76 - 0.34 * u);
      const d = min(rand(0.9, 1.53), edge - 0.06) * (1 - 0.78 * hot);
      const h = 0.27 + (1.34 + 0.98 * peak + rand(-0.32, 0.38)) * (1 - 0.72 * k) * (1 - 0.83 * hot);
      const c = blend(pick(flint), ink, 0.18 + 0.81 * k);
      rock(u, -0.41, v, d, h, d * rand(0.67, 0.99), rand(0, PI), ink, c, random() < 0.4 ? 6 : 8);
    }
  for (const [x, z, q, n, size] of [
    [5.58, 1.83, -0.23, 7, 1.1],
    [11.36, 0.52, -0.41, 6, 0.99],
    [16.26, 2.14, 0.28, 5, 0.83],
    [23.68, 1.09, -0.25, 9, 1.1],
    [28.23, 3.28, 0.91, 5, 0.84],
    [30.54, 9, 1.11, 7, 1],
    [3.59, 10.8, 1.7, 6, 0.9],
    [28.83, 13.45, 1.1, 8, 0.99],
    [4.67, 15.28, 1.1, 6, 0.91],
    [6.06, 20.67, 1.14, 9, 1],
    [27.04, 21.7, -1.23, 5, 1],
    [8.81, 25.16, 1.17, 6, 0.86],
    [23.26, 26.99, -0.94, 5, 0.78],
    [10.56, 30.88, 1.12, 7, 1],
    [21.93, 33.75, 1.67, 7, 0.97],
  ]) {
    for (let i = 0; i < n; i++) {
      const f = i - (n - 1) * 0.5,
        t = f * 0.46 * size,
        s = rand(-0.26, 0.26);
      const u = x + t * cos(q) - s * sin(q),
        v = z + t * sin(q) + s * cos(q);
      if (clearance(u, v, 1) > -0.52 || heat(u, v) > 0.69) continue;
      const w = size * rand(0.33, 0.5),
        h = size * (rand(2.84, 3.65) - abs(f) * 0.43);
      rock(u, -0.35, v, w, h, w * rand(0.7, 1.08), q, pick(rind), pick(flint), 6, true);
    }
  }

  // Join consecutive cliff edges before placing the buttresses. Their
  // lengths, dip, and spacing are independent of the collision grid.
  const walls = [];
  for (const [dx, dz] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]) {
    const border = (x, z) => gallery(x, z) && !gallery(x + dz, z - dx);
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        if (!border(x, z) || border(x - dx, z - dz)) continue;
        let n = 1;
        while (border(x + n * dx, z + n * dz)) n++;
        walls.push([x + (dz - dx) * 0.5, z - (dx + dz) * 0.5, dx, dz, n]);
      }
  }
  for (const [x, z, u, v, n] of walls) {
    const q = Math.atan2(v, u);
    const sample = (t, s) => [x + u * t + v * s, z + v * t - u * s];
    // A fluted sill joins across the small gaps between larger crags.
    let last;
    for (let i = 0; i <= 4 * n; i++) {
      const [X, Z] = sample(i / 4, 0);
      const capHeight =
        (0.26 + 0.13 * u + 0.04 * cos(X * 5 + Z * 4)) * (1 - 0.61 * heat(X, Z)) * (1 - 0.58 * vent(X, Z));
      const k = next();
      for (const [s, y, c] of [
        [-0.021, -0.11, coal],
        [-0.026, 0.16, 0x603040],
        [0.047, 0.83, 0x853d3d],
        [0.14, 1, 0xaa5745],
        [0.31, 0.72, coal],
        [0.4, -0.34, ink],
      ]) {
        const [U, V] = sample(i / 4, s + rand(-0.019, 0.019));
        pt(U, y < 0 ? y : cut(U, V, y * capHeight), V, c, rand(0.76, 1.12));
      }
      if (i) for (let j = 1; j < 6; j++) quad(last + j - 1, k + j - 1, k + j, last + j);
      last = k;
    }
    let t = 0;
    while (t < n) {
      const len = min(n - t, rand(0.54, 1.35)),
        mid = t + len * 0.5;
      t += len;
      const [U, V] = sample(mid, 0.44);
      const split = vent(U, V),
        hot = max(heat(U, V), split);
      const f = 0.5 + 0.31 * sin(U * 1.27 - V * 0.68) + 0.17 * sin(4 * V + 2.56 * U);
      const portal = doors.some((w) => abs(w.x - U) < 1.25 && abs(w.z - V + 0.09) < 1.16);
      const h = (0.84 + 0.47 * u + 0.68 * f + rand(-0.16, 0.24)) * (1 - 0.85 * hot) * (portal ? 0.06 : 1);
      const reach = rand(0.38, 0.59) * (1 - 0.44 * hot) * (1 - 0.39 * split);
      const [X, Z] = sample(mid, reach * 0.94);
      const w = min(0.74, len * 0.68 + 0.09);
      const top = blend(pick(oxide), pick(flint), rand(0.07, 0.68));
      // Restrict the depth where a passage is cut in both sides.
      const depth = min(reach, 0.93 - reach);
      rock(X, -0.31, Z, w, h + 0.31, depth, q, pick(rind), top, pick([6, 7, 8]), random() < 0.56);
      if (random() < 0.7) {
        const [b, c] = sample(mid + rand(-0.17, 0.17), 0.19);
        rock(
          b,
          -0.1,
          c,
          w * rand(0.4, 0.86),
          0.15 + h * rand(0.28, 0.81),
          0.232 - 0.103 * split,
          q,
          pick(rind),
          pick(oxide),
          6,
        );
      }
      for (let i = 0; i < 3; i++) {
        const along = max(0.13, min(n - 0.13, mid + rand(-0.46, 0.46)));
        const [b, c] = sample(along, rand(-0.03, 0.14)),
          r = rand(0.065, 0.215);
        rock(b, -0.031, c, r * 1.26, r * rand(0.8, 1.66), r * 0.78, q, pick(rind), pick(oxide), 5);
      }
      for (let i = 0; i < 5; i++) {
        const [b, c] = sample(mid + rand(-0.48, 0.48), rand(-0.34, -0.08));
        if (!inside(b, c) || stair(b, c)) continue;
        const r = rand(0.023, 0.079);
        rock(
          b,
          -0.012,
          c,
          r * 1.14,
          r * rand(0.47, 0.98),
          r * 0.73,
          q + rand(-0.5, 0.5),
          pick(rind),
          pick(ash),
          5,
        );
      }
    }
  }

  // Glassy ejecta, with a few incandescent cores above the wider vents.
  for (const [x, z, w] of embers) {
    for (let i = 0; i < 3; i++) {
      const u = x + rand(-w, w),
        v = z + rand(-w, w),
        r = rand(0.009, 0.032);
      rock(u, rand(0.14, 1.33), v, r, min(0.099, r * rand(1.8, 3.5)), r, 0, 0xff5322, amber, 4);
    }
  }

  // Partially submerged plates along the margins of each molten tongue.
  // The dark broken tops are dry. A hairline of orange shows in the cuts.
  for (const [x, z, w, r] of vents) {
    for (const s of [-1, 1]) {
      for (let i = -w; i < w; i += rand(0.19, 0.44)) {
        const u = x + i,
          f = vent(u, z),
          v = z + s * (r * rand(0.78, 1.14) + 0.09);
        const a = rand(0.13, 0.38),
          d = rand(0.09, 0.23);
        const y = -0.16 + 0.25 * f;
        rock(u, y - 0.11, v, a, 0.19, d, rand(-0.44, 0.44), 0xde3d20, pick(rind), 6);
        rock(
          u + 0.055,
          y - 0.031,
          v + s * d * 0.51,
          a * 0.82,
          0.146,
          d * 0.69,
          rand(-0.36, 0.31),
          wine,
          pick(flint),
          5,
        );
      }
    }
  }
  // Fans of shattered, iron-stained scoria. Coppery faces catch just
  // the edge of the light where the glass has split away from the wall.
  for (const [x, z, q] of [
    [6.33, 2.37, 0.17],
    [10.54, 2.36, -0.33],
    [17.88, 3.43, -0.25],
    [25.62, 2.32, 0.11],
    [5.78, 7.39, 0.13],
    [13.11, 7.44, -0.1],
    [24.08, 7.44, 0.18],
    [27.73, 9.53, -0.96],
    [7.3, 15.2, 1.43],
    [12.33, 13.42, 0.13],
    [21.43, 13.34, -0.24],
    [25.59, 17.7, 1.54],
    [8.67, 23.32, 0.35],
    [15.11, 22.55, 0.02],
    [22.77, 25.37, -0.25],
    [11.39, 32.26, 1.47],
    [15.12, 29.37, -0.13],
    [19.21, 29.39, 0.12],
    [18.65, 32.57, 1.25],
  ]) {
    for (let i = -3; i <= 3; i++) {
      const t = i * 0.176,
        u = x + t * cos(q),
        v = z + t * sin(q);
      if (inside(u, v)) continue;
      const r = rand(0.125, 0.216),
        h = rand(0.48, 1.18) - abs(i) * 0.108;
      rock(
        u,
        -0.106,
        v,
        r,
        h,
        r * 0.78,
        q,
        pick(rind),
        pick([0xdc6b38, 0xffae42, 0xf68844, 0xb22f28]),
        5,
        true,
      );
    }
  }

  // Scatter these last, independently of the cliff silhouettes.
  const cracks = index.length;
  for (let i = 0; i < 330; i++) {
    const x = rand(4, 29),
      z = rand(3, 33.42);
    if (clearance(x, z, 0.6) < 0.16 || rig(round(x), round(z))) continue;
    fracture(x, z, rand(0, tau), rand(0.105, 0.315), rand(0.011, 0.029), random() < 0.66);
  }
  const crackEnd = index.length;

  // Forged parts. Sweep a bevel around the end plates, keeping a sharp
  // break between the painted sides, the rolled rim and the machined face.
  const lights = [];
  function flare(x, y, z, r, power) {
    lights.push({ x, y, z, r, power });
  }
  function casting(x, y, z, outline, depth, c, b = 0.026, deck = false) {
    const n = outline.length,
      h = depth * 0.5,
      a = next();
    b = min(b, h * 0.67);
    const radius = min(...outline.map(([u, v]) => hypot(u, v)));
    const inset = 1 - min(0.31, b / radius);
    for (const [s, f, k] of [
      [inset, -h, 0.52],
      [1, b - h, 0.71],
      [1, h - b, 0.96],
      [inset, h, 1.15],
    ]) {
      for (const [u, v] of outline) {
        if (deck) pt(x + s * u, y + f, z - s * v, c, k);
        else pt(x + s * u, y + s * v, z + f, c, k * (v > 0 ? 1 : 0.84));
      }
    }
    for (let i = 0; i < 3; i++) join(a + (i + 1) * n, a + i * n, n);
    const l = a + 3 * n;
    for (let i = 1; i < n - 1; i++) index.push(a, a + i + 1, a + i, l, l + i, l + i + 1);
  }
  function plate(x, y, z, w, h, d, c, r = 0.04, deck = false) {
    const a = w * 0.5,
      b = (deck ? d : h) * 0.5;
    r = min(a * 0.77, b * 0.77, r);
    const profile = [
      [-a + r, -b],
      [a - r, -b],
      [a, r - b],
      [a, b - r],
      [a - r, b],
      [r - a, b],
      [-a, b - r],
      [-a, r - b],
    ];
    casting(x, y, z, profile, deck ? h : d, c, min(0.042, r * 0.63), deck);
  }
  const vec = (a) => new T.Vector3(...a);
  function tube(path, r, c, n = 7) {
    const points = path.map(vec),
      a = next();
    let cross;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const t = points[min(i + 1, points.length - 1)]
        .clone()
        .sub(points[max(i - 1, 0)])
        .normalize();
      if (!cross) cross = abs(t.y) < 0.87 ? vec([0, 1, 0]) : vec([0, 0, 1]);
      const v = t.clone().cross(cross).normalize();
      cross = v.clone().cross(t).normalize();
      const s = Array.isArray(r) ? r[i] : r;
      for (let j = 0; j < n; j++) {
        const q = (tau * j) / n;
        const u = p
          .clone()
          .addScaledVector(cross, s * cos(q))
          .addScaledVector(v, s * sin(q));
        pt(u.x, u.y, u.z, c, 0.92 + 0.13 * cos(q));
      }
      if (i) join(a + n * i, a + n * (i - 1), n);
    }
    const b = next() - n;
    for (let j = 1; j < n - 1; j++) index.push(a, a + j + 1, a + j, b, b + j, b + j + 1);
  }
  const rod = (a, b, r, c, n) => tube([a, b], r, c, n);
  const pin = (x, y, z, r, d, c, n = 10) => rod([x, y, z - d * 0.5], [x, y, z + d * 0.5], r, c, n);
  const drum = (x, y, z, r, h, c, n = 16) => rod([x, y - h * 0.5, z], [x, y + h * 0.5, z], r, c, n);
  function face(c, ...points) {
    const k = next();
    for (const p of points) pt(...p, c);
    for (let i = 1; i < points.length - 1; i++) index.push(k, k + i, k + i + 1);
  }
  // Paired peaks and an inset crater, stamped on the keystones and hood.
  function badge(x, y, z, s, deck = false) {
    function stamp(c, points, h) {
      face(
        c,
        ...points.map(([u, v]) => (deck ? [x + u * s, y + h, z - v * s] : [x + u * s, y + v * s, z + h])),
      );
    }
    stamp(
      bone,
      [
        [-1, -0.65],
        [-0.6, -0.65],
        [-0.36, 0.004],
        [-0.42, 0.77],
      ],
      0,
    );
    stamp(
      bone,
      [
        [0.42, 0.77],
        [0.36, 0.004],
        [0.6, -0.65],
        [1, -0.65],
      ],
      0,
    );
    stamp(
      bone,
      [
        [-0.42, 0.77],
        [-0.36, 0.004],
        [0, -0.32],
        [0, 0.28],
      ],
      0,
    );
    stamp(
      bone,
      [
        [0, 0.28],
        [0, -0.32],
        [0.36, 0.004],
        [0.42, 0.77],
      ],
      0,
    );
    stamp(
      enamel,
      [
        [-0.33, -0.64],
        [0.33, -0.64],
        [0, -0.21],
      ],
      0.006,
    );
  }
  function beacon(x, y, z, s = 1) {
    drum(x, y + 0.07 * s, z, 0.125 * s, 0.14 * s, iron, 8);
    drum(x, y + 0.15 * s, z, 0.136 * s, 0.043 * s, brass, 8);
    tube(
      [
        [x, y + 0.17 * s, z],
        [x, y + 0.34 * s, z],
        [x, y + 0.39 * s, z],
      ],
      [0.104 * s, 0.099 * s, 0.066 * s],
      lamp,
      9,
    );
    drum(x, y + 0.4 * s, z, 0.108 * s, 0.047 * s, iron, 8);
    for (const d of [-1, 1])
      rod([x + d * 0.096 * s, y + 0.15 * s, z], [x + d * 0.096 * s, y + 0.4 * s, z], 0.014 * s, slate, 5);
    flare(x, y + 0.28 * s, z, 1.26 * s, 0.34);
  }
  function arrow(x, y, z, w, c) {
    for (const d of [-1, 1]) {
      const p = [
        [x, y, z + 0.07],
        [x + d * w, y, z - 0.06],
        [x + d * w, y, z + 0.02],
        [x, y, z + 0.155],
      ];
      face(c, ...(d > 0 ? p.reverse() : p));
    }
  }
  // Lines from the work lights are suspended from wall dogs. The
  // cable sags independently of the stiffer conduit carrying the power.
  function harness(z, ...anchors) {
    for (let i = 0; i < anchors.length; i++) {
      const [x, h] = anchors[i];
      const v = z + 0.051;
      plate(x, h * 0.5, v, 0.182, h, 0.237, iron, 0.034, true);
      plate(x, h * 0.52, v + 0.073, 0.142, h * 0.77, 0.164, red, 0.047, true);
      plate(x, h - 0.132, v, 0.273, 0.283, 0.332, enamel, 0.044);
      pin(x, h - 0.154, v + 0.177, 0.071, 0.043, slate, 8);
      pin(x, h - 0.154, v + 0.207, 0.036, 0.039, brass, 6);
      if (i % 2 === 0) beacon(x, h + 0.014, v, 0.81);
      else plate(x, h, v, 0.282, 0.063, 0.309, brass, 0.042, true);
      if (i === 0) continue;
      const [u, y] = anchors[i - 1];
      for (const s of [-1, 1]) {
        const cable = [];
        for (let j = 0; j <= 8; j++) {
          const t = j / 8,
            sag = sin(PI * t) * (s < 0 ? 0.338 : 0.144);
          cable.push([lerp(u + 0.047, x - 0.047, t), lerp(y, h, t) - 0.143 - sag + 0.057 * s, v + 0.021]);
        }
        tube(cable, s < 0 ? 0.043 : 0.029, s < 0 ? iron : copper, 6);
      }
    }
  }
  harness(7.455, [9.52, 0.86], [12.39, 1.15], [15.45, 0.89], [18.29, 0.92], [21.37, 1.06]);
  harness(13.453, [10.89, 1.22], [13.58, 0.83], [17.35, 1.21], [19.41, 0.91], [22.74, 1.54]);
  harness(29.454, [13.22, 1.27], [15.66, 0.92], [18.23, 0.81], [20.25, 1.23]);
  // The five copper stair runs occupy precisely the 2AF strips. Recess
  // the tread pans and rake only the jambs and handrails. This keeps the
  // soles and the contact shadows together as the live avatar crosses.
  for (const [x, z, w, d] of runs) {
    const back = z - d * 0.5,
      front = z + d * 0.5;
    plate(x, -0.03, z, w + 0.09, 0.076, d + 0.045, ink, 0.058, true);
    for (let i = 0; i < d * 4; i++) {
      const v = back + 0.125 + i * 0.25,
        y = 0.024 + 0.013 * (1 - i / (4 * d));
      plate(x, y, v, w - 0.04, 0.024, 0.21, i % 2 ? 0x75524b : 0x80534b, 0.024, true);
      plate(x, y + 0.013, v + 0.075, w - 0.072, 0.026, 0.056, brass, 0.012, true);
      for (let j = 0; j < w; j++) {
        const u = x + (j + 0.5) - w * 0.5;
        for (let k = -2; k <= 2; k++)
          face(
            0x39293a,
            [u + k * 0.146 - 0.017, y + 0.014, v - 0.082],
            [u + k * 0.146 - 0.017, y + 0.014, v + 0.031],
            [u + k * 0.146 + 0.017, y + 0.014, v + 0.031],
            [u + k * 0.146 + 0.017, y + 0.014, v - 0.082],
          );
      }
    }
    for (const s of [-1, 1]) {
      const u = x + s * (w * 0.5 + 0.077);
      plate(u, 0.14, z, 0.205, 0.34, d + 0.11, iron, 0.057, true);
      rod([u, 0.35, front + 0.04], [u, 0.65, back - 0.04], 0.098, red, 8);
      for (const [v, h] of [
        [back, 0.71],
        [front, 0.43],
      ]) {
        plate(u, h * 0.5, v, 0.239, h, 0.252, red, 0.041, true);
        plate(u, h - 0.032, v, 0.264, 0.105, 0.27, iron, 0.037, true);
        drum(u, h + 0.044, v, 0.092, 0.064, amber, 8);
        flare(u, h + 0.096, v, 0.86, 0.17);
      }
      rod([u, 0.66, back], [u, 0.96, back], 0.043, slate);
      rod([u, 0.43, front], [u, 0.68, front], 0.043, slate);
      tube(
        [
          [u, 0.83, back],
          [u, 0.987, back + 0.011],
          [u, 0.993, back + 0.103],
          [u, 0.697, front - 0.07],
          [u, 0.67, front],
          [u, 0.55, front],
        ],
        0.047,
        brass,
        8,
      );
    }
  }

  // A deep horseshoe vault at each non-animated door. The near edge
  // of the ring sits behind the warp, even on the shallower landing.
  for (const { x, z } of doors) {
    const f = z - 0.83,
      radius = 0.685,
      rise = 1.34;
    const curve = (q, r, v) => [x + cos(q) * r, rise + sin(q) * r, v];
    // The tunnel lining runs to a cool, occluded rear wall.
    const mouth = [[x + radius, 0]];
    for (let i = 0; i <= 16; i++) mouth.push(curve((PI * i) / 16, radius, 0).slice(0, 2));
    mouth.push([x - radius, 0]);
    const rear = pt(x, 0.7, z - 1.2, ink, 0.37);
    for (let i = 1; i < mouth.length; i++) {
      const [u, y] = mouth[i - 1],
        [v, h] = mouth[i];
      const a = pt(u, y, f, 0x633142),
        b = pt(v, h, f, 0x633142);
      const c = pt(v, h, z - 1.193, ink, 0.37),
        d = pt(u, y, z - 1.193, ink, 0.37);
      quad(a, b, c, d);
      index.push(d, c, rear);
      if (i === 1) index.push(d, rear, pt(x - radius, 0, z - 1.193, ink, 0.37));
    }
    for (const s of [-1, 1]) {
      const u = x + s * 0.829;
      plate(u, 0.69, f, 0.324, 1.43, 0.49, wine, 0.084);
      plate(u, 0.71, f + 0.19, 0.232, 1.31, 0.22, enamel, 0.042);
      plate(u, 0.241, z - 0.06, 0.332, 0.48, 1.377, iron, 0.122, true);
      plate(u, 0.507, z - 0.028, 0.276, 0.135, 1.24, red, 0.094, true);
      plate(u, 0.584, z + 0.144, 0.157, 0.029, 0.642, brass, 0.043, true);
      pin(u, 0.277, z + 0.632, 0.072, 0.041, steel, 8);
      for (const y of [0.17, 0.47, 1.32]) plate(u, y, f + 0.02, 0.372, 0.142, 0.61, iron, 0.033);
      plate(u, 0.917, f + 0.328, 0.132, 0.49, 0.06, brass, 0.028);
      plate(u, 0.917, f + 0.37, 0.083, 0.389, 0.05, lamp, 0.028);
      flare(u, 0.93, f + 0.43, 1.57, 0.41);
      for (const y of [0.54, 1.25]) pin(u, y, f + 0.312, 0.039, 0.076, steel, 6);
      for (let i = 0; i < 2; i++) {
        const y = 1.57 + 0.101 * i;
        tube(
          [
            [u, y, f],
            [x + s * 1.18, y - 0.12, f + 0.06],
            [x + s * 1.62, y - 0.26, f - 0.04],
            [x + s * 2.08, y - 0.12, f - 0.37],
            [x + s * 2.48, y - 0.31, f - 0.77],
          ],
          0.049,
          i ? copper : iron,
        );
      }
    }
    for (let i = 0; i < 13; i++) {
      const k = next(),
        left = (PI * i) / 13,
        right = (PI * (i + 1)) / 13;
      const outer = i === 6 ? 1.14 : i % 3 === 0 ? 1.04 : 0.994;
      for (const q of [left, right]) {
        for (const [r, v, c] of [
          [radius, -0.21, ink],
          [radius, 0.212, wine],
          [radius + 0.054, 0.285, brass],
          [0.77, 0.29, red],
          [outer - 0.05, 0.29, i % 3 === 0 ? iron : enamel],
          [outer, 0.225, copper],
          [outer, -0.26, wine],
        ])
          pt(...curve(q, r, f + v), c);
      }
      for (let j = 1; j < 7; j++) quad(k + j - 1, k + j, k + 7 + j, k + 6 + j);
      pin(...curve((left + right) * 0.5, 0.884, f + 0.31), 0.036, 0.043, steel, 6);
    }
    // Three steel saddles clamp the projecting keys to the barrel.
    for (const i of [3, 6, 9]) {
      const k = next();
      for (const q of [i + 0.16, i + 0.84]) {
        const r = i === 6 ? 1.14 : 1.04;
        for (const [v, h, c] of [
          [0.203, -0.04, iron],
          [0.203, 0.019, brass],
          [0.155, 0.055, steel],
          [-0.152, 0.055, slate],
          [-0.207, 0.019, iron],
          [-0.207, -0.04, ink],
        ])
          pt(...curve((PI * q) / 13, r + h, f + v), c);
      }
      for (let j = 1; j < 6; j++) quad(k + j - 1, k + j, k + 6 + j, k + 5 + j);
      for (let j = 1; j < 5; j++) index.push(k, k + j + 1, k + j, k + 6, k + 6 + j, k + 7 + j);
    }
    // Recessed steel landing with progressively cooler treads inside.
    plate(x, -0.013, z - 0.36, 0.94, 0.055, 1.71, ink, 0.046, true);
    for (let j = 0; j < 7; j++) {
      const v = z + 0.372 - 0.211 * j;
      plate(x, 0.021, v, 0.796, 0.026, 0.17, blend(steel, iron, 0.38 + j * 0.103), 0.023, true);
    }
    plate(x, 2.287, f + 0.312, 0.512, 0.427, 0.13, red, 0.096);
    badge(x, 2.28, f + 0.38, 0.205);
    for (const s of [-1, 1]) {
      plate(x + s * 0.512, 0.012, z + 0.03, 0.061, 0.03, 1.18, steel, 0.016, true);
      for (let i = 0; i < 3; i++)
        plate(x + s * 0.46, 0.019, z + 0.136 + i * 0.143, 0.062, 0.032, 0.069, amber, 0.012, true);
    }
    plate(x, 0.009, z + 0.591, 1.16, 0.023, 0.154, iron, 0.04, true);
    plate(x, 0.024, z + 0.606, 1.02, 0.015, 0.032, brass, 0.009, true);
  }
  // Looking out of the cut-away southern portal. Two bright chevrons
  // lead onto the south-arrow cell and the rail runs into shadow beyond.
  {
    const { x, z } = south;
    for (const s of [-1, 1]) {
      const u = x + s * 0.68;
      plate(u, 0.15, z + 1.05, 0.322, 0.47, 1.48, wine, 0.111, true);
      plate(u, 0.36, z + 1.05, 0.295, 0.145, 1.54, enamel, 0.036, true);
      plate(u, 0.27, z + 0.43, 0.39, 0.55, 0.37, iron, 0.063, true);
      beacon(u, 0.55, z + 0.43, 0.85);
      rod([x + s * 0.46, 0.03, z + 0.18], [x + s * 0.46, 0.03, z + 2.12], 0.036, steel);
    }
    for (let i = 0; i < 7; i++)
      plate(x, 0.016, z + 0.54 + 0.195 * i, 0.9, 0.033, 0.152, blend(slate, ink, i / 5), 0.019, true);
    for (let i = 0; i < 2; i++) arrow(x, 0.026, z - 0.1 + i * 0.224, 0.324, i ? lamp : brass);
  }

  // One parked machine on 380/381 + 36D/36E and their two lower rows.
  // The round reduction gear, striped fascia, paired vents and green
  // readout align with the two halves of the cartridge silhouette.
  {
    // Keep the idlers behind the cutting edge of the curled bucket.
    // Their shoe impressions continue a short way into the ash.
    for (const x of [13.885, 15.234]) {
      plate(x, 0.344, 16.827, 0.443, 0.6, 1.903, iron, 0.15);
      for (const z of [15.947, 17.707]) {
        for (const s of [-1, 1]) {
          const u = x + s * 0.214;
          rod([u, 0.34, z], [u + s * 0.047, 0.34, z], 0.252, slate, 12);
          rod([u, 0.34, z], [u + s * 0.06, 0.34, z], 0.132, brass, 8);
        }
        for (let i = 0; i <= 5; i++) {
          const q = (PI * i) / 5;
          rod(
            [x - 0.246, 0.34 + 0.265 * cos(q), z + (z < 17 ? -1 : 1) * 0.262 * sin(q)],
            [x + 0.246, 0.34 + 0.265 * cos(q), z + (z < 17 ? -1 : 1) * 0.262 * sin(q)],
            0.071,
            i % 2 ? slate : iron,
            6,
          );
        }
      }
      for (let j = 0; j < 12; j++) {
        if (j < 10) plate(x, 0.61, 16.1 + j * 0.161, 0.522, 0.086, 0.135, slate, 0.032, true);
        for (const s of [-1, 1]) {
          const v = 18.55 + j * 0.155 + rand(-0.014, 0.014);
          const c = blend(ground(x, v), wine, 0.43 * (1 - j / 12));
          scale(x + s * 0.093, 0.012, v + s * 0.038, 0.126, 0.052, -0.41 * s, c);
        }
      }
    }
    plate(14.56, 0.604, 16.985, 1.676, 0.297, 2.12, wine, 0.131, true);
    plate(14.56, 0.86, 16.875, 1.846, 0.53, 2.29, 0xd28a44, 0.168, true);
    plate(14.56, 1.047, 16.875, 1.9, 0.196, 2.32, ivory, 0.165, true);
    // Circular transmission cover, spiral vanes and countersunk screws.
    const hub = 14.446,
      axle = 16.526;
    for (const [r, y, h, c] of [
      [0.73, 1.16, 0.114, copper],
      [0.658, 1.226, 0.084, ivory],
      [0.545, 1.268, 0.066, iron],
      [0.474, 1.304, 0.041, ink],
      [0.215, 1.36, 0.11, red],
      [0.126, 1.43, 0.055, brass],
    ])
      drum(hub, y, axle, r, h, c, 24);
    for (let i = 0; i < 10; i++) {
      const q = (tau * i) / 10;
      const fan = (angle, r, y) => [hub + r * cos(angle), y, axle + r * sin(angle)];
      face(
        i % 2 ? steel : slate,
        fan(q, 0.187, 1.344),
        fan(q + 0.31, 0.189, 1.341),
        fan(q + 0.62, 0.468, 1.334),
        fan(q + 0.27, 0.464, 1.374),
      );
      drum(...fan(q, 0.604, 1.278), 0.035, 0.035, slate, 6);
    }
    drum(hub, 1.466, axle, 0.062, 0.044, iron, 6);
    for (const x of [13.734, 15.201]) {
      tube(
        [
          [x, 1.103, 15.866],
          [x, 1.226, 15.866],
          [x, 1.25, 15.933],
          [x, 1.25, 16.199],
          [x, 1.209, 16.231],
          [x, 1.102, 16.231],
        ],
        0.029,
        iron,
        6,
      );
    }
    // Forward operator blister. Dark turquoise laminated glass, baked
    // skylight in the upper pane and a light line on the rubber gasket.
    plate(14.765, 1.051, 17.83, 1.041, 0.984, 0.755, iron, 0.134);
    casting(
      14.76,
      1.214,
      17.918,
      [
        [-0.453, -0.242],
        [0.451, -0.242],
        [0.389, 0.251],
        [-0.346, 0.251],
      ],
      0.685,
      0x245269,
      0.034,
    );
    face(0x5ba8ab, [14.349, 1.031, 18.264], [15.146, 1.439, 18.264], [14.451, 1.439, 18.264]);
    face(0xbce4cb, [14.493, 1.441, 18.269], [14.373, 1.176, 18.269], [14.716, 1.441, 18.269]);
    rod([14.941, 0.965, 18.276], [14.916, 1.461, 18.276], 0.033, ink, 6);
    plate(14.76, 1.51, 17.87, 1.1, 0.128, 0.91, red, 0.102, true);
    plate(14.76, 1.572, 17.87, 1.024, 0.047, 0.8, enamel, 0.09, true);
    plate(14.783, 1.602, 18.141, 0.664, 0.047, 0.122, wine, 0.041, true);
    for (let i = 0; i < 4; i++)
      plate(14.554 + i * 0.155, 1.636, 18.156, 0.124, 0.052, 0.092, bone, 0.02, true);
    plate(14.755, 0.983, 18.279, 0.82, 0.067, 0.071, slate, 0.026);
    for (let i = 0; i < 3; i++) pin(15.019 + i * 0.05, 1.086, 18.273, 0.016, 0.035, 0x87ebae, 6);
    plate(14.764, 0.789, 18.193, 1.08, 0.359, 0.205, red, 0.067);
    for (let i = 0; i < 6; i++) {
      const x = 14.28 + i * 0.156;
      face(
        i % 2 ? bone : iron,
        [x, 0.744, 18.3],
        [x + 0.156, 0.744, 18.3],
        [x + 0.223, 0.89, 18.3],
        [x + 0.067, 0.89, 18.3],
      );
    }
    for (const x of [14.396, 15.133]) {
      pin(x, 0.573, 18.25, 0.139, 0.154, iron);
      pin(x, 0.573, 18.334, 0.087, 0.052, lamp);
      flare(x, 0.574, 18.4, 0.94, 0.207);
    }
    // Armoured generator sled. A service seam runs all the way round
    // the fuel tank. Raised gills let the charcoal recesses show through.
    const cx = 16.542,
      cz = 17.044;
    for (const [w, d, y, h, c, b] of [
      [1.699, 2.258, 0.177, 0.354, iron, 0.21],
      [1.795, 2.372, 0.37, 0.167, wine, 0.23],
      [1.673, 2.242, 0.747, 0.744, 0xd59d61, 0.21],
      [1.742, 2.338, 1.098, 0.144, red, 0.193],
      [1.72, 2.287, 1.251, 0.212, ivory, 0.215],
      [1.467, 2.031, 1.382, 0.089, copper, 0.174],
      [1.427, 2, 1.422, 0.077, enamel, 0.151],
    ])
      plate(cx, y, cz, w, h, d, c, b, true);
    for (const s of [-1, 1]) {
      const u = cx + s * 0.393;
      plate(u, 0.763, 18.174, 0.722, 0.626, 0.073, ivory, 0.07);
      plate(u, 0.759, 18.214, 0.541, 0.409, 0.056, ink, 0.045);
      for (let i = 0; i < 4; i++) plate(u, 0.634 + 0.09 * i, 18.26, 0.511, 0.032, 0.055, slate, 0.012);
      for (const y of [0.54, 0.936]) pin(u + 0.305 * s, y, 18.22, 0.031, 0.039, iron, 6);
      for (let i = 0; i < 5; i++) {
        const x = cx + s * 0.484,
          z = 16.17 + i * 0.093;
        plate(x, 1.463, z, 0.276, 0.04, 0.071, wine, 0.017, true);
        plate(x, 1.489, z - 0.02, 0.251, 0.022, 0.021, copper, 0.008, true);
      }
      tube(
        [
          [cx + s * 0.73, 0.26, 18.298],
          [cx + s * 0.82, 0.34, 18.28],
          [cx + s * 0.882, 0.46, 18.133],
          [cx + s * 0.88, 0.626, 17.942],
          [cx + s * 0.856, 1.13, 17.93],
        ],
        0.056,
        iron,
      );
    }
    plate(cx, 1.471, 17.28, 1.096, 0.049, 1.07, 0x8e212a, 0.164, true);
    plate(cx, 1.496, 17.28, 1.037, 0.042, 0.997, wine, 0.164, true);
    badge(cx, 1.521, 17.276, 0.412, true);
    for (const d of [-1, 1]) {
      for (const s of [-1, 1]) drum(cx + s * 0.403, 1.524, 17.28 + d * 0.393, 0.023, 0.026, steel, 6);
      plate(cx + d * 0.638, 1.476, 17.11, 0.065, 0.083, 0.272, iron, 0.027, true);
      plate(cx + d * 0.638, 1.515, 17.11, 0.078, 0.036, 0.117, steel, 0.014, true);
    }
    plate(cx, 1.477, 16.326, 0.386, 0.055, 0.386, red, 0.073, true);
    drum(cx, 1.524, 16.326, 0.119, 0.063, iron, 10);
    drum(cx, 1.562, 16.326, 0.084, 0.043, copper, 10);
    plate(cx, 1.591, 16.326, 0.14, 0.026, 0.033, steel, 0.012, true);
    beacon(17.116, 1.46, 17.835, 0.875);
    // Exhaust and supply lines disappear into the drive housing.
    drum(16.058, 1.538, 16.234, 0.137, 0.24, iron, 10);
    tube(
      [
        [16.058, 1.61, 16.234],
        [16.058, 1.783, 16.234],
        [16.098, 1.845, 16.234],
        [16.244, 1.912, 16.234],
      ],
      0.085,
      slate,
      9,
    );
    for (let i = 0; i < 3; i++) {
      const z = 16.185 + i * 0.266;
      tube(
        [
          [15.962, 1.114, z],
          [15.758, 1.433, z],
          [15.587, 1.472, z],
          [15.384, 1.408, z],
          [15.271, 1.266, z],
          [15.25, 1.02, z],
        ],
        0.063,
        i === 1 ? red : iron,
        8,
      );
    }

    // Folded knuckle boom. Paired cheeks around a central ram, with the
    // return hose bent over the hinge and a separate pivot at the bucket.
    const pivot = [15.458, 1.257, 17.652],
      elbow = [14.083, 2.396, 17.708],
      wrist = [13.778, 0.743, 18.116];
    drum(15.474, 1.11, 17.614, 0.242, 0.466, iron, 12);
    function linkage(a, b, r, c) {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        length = hypot(dx, dy);
      const u = (dy * r) / length,
        v = (-dx * r) / length;
      const profile = [
        [-dx * 0.5 + u, -dy * 0.5 + v],
        [dx * 0.5 + u, dy * 0.5 + v],
        [dx * 0.5 - u, dy * 0.5 - v],
        [-dx * 0.5 - u, -dy * 0.5 - v],
      ];
      casting((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5, profile, 0.244, c, 0.04);
    }
    linkage(pivot, elbow, 0.188, enamel);
    linkage(elbow, wrist, 0.123, 0xe59937);
    for (const [x, y, z] of [pivot, elbow, wrist]) {
      pin(x, y, z, 0.213, 0.511, wine, 12);
      pin(x, y, z + 0.255, 0.166, 0.088, brass, 10);
      pin(x, y, z + 0.314, 0.093, 0.055, iron, 8);
      pin(x, y, z + 0.35, 0.042, 0.022, steel, 6);
    }
    tube(
      [
        [15.753, 1.12, 17.681],
        [15.642, 1.525, 17.662],
        [14.358, 2.535, 17.68],
        [14.088, 2.638, 17.714],
        [13.906, 2.537, 17.749],
        [13.806, 2.33, 17.795],
        [13.698, 1.22, 17.936],
      ],
      0.043,
      iron,
      7,
    );
    rod([15.596, 1.595, 17.906], [14.953, 2.099, 17.941], 0.083, 0xc87634);
    rod([14.953, 2.099, 17.941], [14.323, 2.446, 17.914], 0.044, steel);
    rod([14.136, 2.214, 18.013], [14.075, 1.466, 18.112], 0.071, iron);
    rod([14.075, 1.466, 18.112], [13.862, 0.773, 18.301], 0.039, steel);
    // Curved bucket shell and cutting teeth curled back towards the cab.
    const scoop = [
      [13.74, 0.824],
      [13.562, 0.521],
      [13.61, 0.319],
      [13.751, 0.195],
      [14.179, 0.175],
      [14.055, 0.384],
    ];
    for (let i = 1; i < scoop.length; i++) {
      const [x, y] = scoop[i - 1],
        [u, v] = scoop[i];
      face(slate, [x, y, 18.083], [u, v, 18.083], [u, v, 18.42], [x, y, 18.42]);
    }
    for (const z of [18.081, 18.417]) {
      casting(
        13.816,
        0.443,
        z,
        scoop.map(([x, y]) => [x - 13.816, y - 0.443]),
        0.067,
        iron,
        0.021,
      );
      pin(13.779, 0.651, z, 0.082, 0.101, brass, 7);
    }
    tube(
      [
        [13.59, 0.392, 18.464],
        [13.738, 0.214, 18.464],
        [14.161, 0.193, 18.464],
      ],
      0.032,
      steel,
      6,
    );
    for (let j = 0; j < 3; j++)
      rod([14.093, 0.212, 18.121 + 0.149 * j], [14.338, 0.071, 18.121 + 0.149 * j], 0.061, brass, 5);
  }

  // Bake short-range firelight into the mineral faces, including the
  // underside of the cooled crust. The pack keeps linear values up to 2.54.
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i],
      y = position[i + 1],
      z = position[i + 2];
    let glow = y > 0 ? 0.406 * heat(x, z) * exp(-y * 1.83) : 0;
    for (const p of lights) {
      if (abs(p.z - z) > p.r || abs(p.x - x) > p.r) continue;
      const d = (sq(x - p.x) + sq(y - p.y) + sq(z - p.z)) / sq(p.r);
      if (d < 1) glow += p.power * sq(1 - d);
    }
    color[i] = min(2.5, color[i] + glow);
    color[i + 1] = min(2.5, color[i + 1] + 0.188 * glow);
    color[i + 2] = min(2.5, color[i + 2] + 0.023 * glow);
  }

  // Smooth once across culling boundaries. Keep the contact-shadow
  // receiver separate from the rock, machinery and tunnel casings.
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const normals = geometry.attributes.normal.array;
  const cells = new Map();
  for (let k = 0; k < index.length; k += 3) {
    const a = index[k] * 3,
      b = index[k + 1] * 3,
      c = index[k + 2] * 3;
    const x = floor((position[a] + position[b] + position[c] + 1.5) / 15);
    const z = floor((position[a + 2] + position[b + 2] + position[c + 2] + 1.5) / 15);
    const kind = k < floorEnd || (k >= cracks && k < crackEnd) ? 6 : 0;
    const key = x + z * 64 + kind * 4096;
    if (!cells.has(key)) cells.set(key, { kind, ids: new Map(), p: [], c: [], n: [], ix: [] });
    const cell = cells.get(key);
    for (const id of [a, b, c]) {
      if (!cell.ids.has(id)) {
        cell.ids.set(id, cell.p.length / 3);
        cell.p.push(position[id], position[id + 1], position[id + 2]);
        cell.c.push(color[id], color[id + 1], color[id + 2]);
        cell.n.push(normals[id], normals[id + 1], normals[id + 2]);
      }
      cell.ix.push(cell.ids.get(id));
    }
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { kind, p, c, n, ix } of cells.values()) {
    const g = new T.BufferGeometry();
    for (const [name, data] of [
      ["position", p],
      ["color", c],
      ["normal", n],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(data, 3));
    g.setIndex(ix);
    const mesh = new T.Mesh(g, material);
    mesh.name = kind ? "Magma Hideout · volcanic ash" : "Magma Hideout · excavation";
    mesh.userData.fieldMaterial = kind;
    mesh.castShadow = !kind;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
