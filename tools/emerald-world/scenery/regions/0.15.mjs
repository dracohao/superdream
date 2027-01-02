// Pacifidlog Town • five bamboo rafts moored in the lee of two reefs
export const name = "Pacifidlog Town";

// Fallback rigs only. Live positions and facings come from BPEE.
export const actors = { 1: 1, 2: 2, 3: 3 };

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = {
  kind: "beach",
  firm: () => () => true,
  sand: (map) => map.solid,
  bank: () => () => false,
  water: (map) => (x, z) => map.water(x, z) || (x > 4 && x < 10 && z > 30 && z < 33),
  beyond: (x, z) => (z < 0 ? true : undefined),
};

export default function pacifidlog(brush) {
  const { T, root, map, random } = brush;
  const { width, height, tile, solid } = map;
  const { PI, sin, cos, abs, hypot, max, min, floor, sqrt, exp } = Math;
  const { smoothstep: smooth, lerp, clamp } = T.MathUtils;
  const tau = 2 * PI;
  const range = (a, b) => lerp(a, b, random());
  const jitter = (r) => range(-r, r);
  const pick = (a) => a[floor(random() * a.length)];
  const palette = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), t);
  const milk = 0xe0fff9,
    fizz = 0x8aede6,
    mint = 0x53d9d8;
  const shell = 0xffebbd,
    mango = 0xffb335,
    vermilion = 0xf34328,
    jade = 0x137772;

  // Keep patches local for the field frustum. Cyan vertices on material
  // zero travel with the Surf wake. Sand receives the field's foot shadows.
  const patches = new Map();
  let part;
  function at(x, z, kind = 0, span = 5) {
    const key = [floor((x + 0.5) / span), floor((z + 0.5) / span), kind, span].join();
    if (!patches.has(key)) patches.set(key, { p: [], c: [], i: [], kind });
    part = patches.get(key);
  }
  const next = () => part.p.length / 3;
  function point(x, y, z, c, k = 1) {
    const { r, g, b } = color(c);
    part.c.push(k * r, k * g, k * b);
    return part.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => part.i.push(a, b, c);
  const quad = (a, b, c, d) => part.i.push(a, b, c, a, c, d);
  function join(a, b, n) {
    for (let i = 0; i < n; ++i) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, center) {
    for (let i = 0; i < n; i++) tri(a + i, center, a + ((i + 1) % n));
  }

  // The header layout has an enclosed deep-water basin. On the way to
  // Collision and elevation both follow these plates. The front lip hangs
  // over the row below, where only the gangway cell is on foot.
  const rafts = [
    { x0: 0, x1: 4, z0: 11, z1: 14, door: [2, 12], step: [3, 15], trade: "nets" },
    { x0: 14, x1: 18, z0: 12, z1: 14, door: [16, 13], step: [16, 15], trade: "glass" },
    { x0: 6, x1: 11, z0: 14, z1: 17, step: [8, 18], trade: "center" },
    { x0: 1, x1: 5, z0: 21, z1: 23, door: [3, 22], step: [3, 24], trade: "shells" },
    { x0: 15, x1: 19, z0: 20, z1: 22, door: [17, 21], step: [17, 23], trade: "smoke" },
    { x0: 10, x1: 14, z0: 23, z1: 25, door: [12, 24], step: [12, 26], trade: "kelp" },
  ];
  for (const r of rafts) {
    if (
      tile(...r.step) !== 0x22a ||
      (r.door && !map.warps.some((w) => w.x === r.door[0] && w.z === r.door[1]))
    )
      throw Error("Raft does not match the cartridge at " + r.step);
    Object.assign(r, {
      x: (r.x0 + r.x1) / 2,
      z: (r.z0 + r.z1) / 2 + 0.04,
      w: (r.x1 - r.x0) / 2 + 0.47,
      d: (r.z1 - r.z0) / 2 + 0.75,
    });
    // Trim the outer pair inside the streamed seams, where water is level.
    const slip = r.x0 === 0 ? 0.06 : r.x1 === width - 1 ? -0.06 : 0;
    r.x += slip;
    r.w -= abs(slip);
  }
  const spans = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = tile(x, z);
      if (t === 0x258) spans.push({ x, z: z + 0.5, along: true });
      if (t === 0x250) spans.push({ x: x + 0.5, z, along: false });
    }

  const SEA = 0,
    ROCK = 1;
  const cells = new Uint8Array(width * height);
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const zone = (x, z) => (inside(x, z) ? cells[x + z * width] : SEA);
  const aboard = (x, z) => rafts.some((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 - 1 && z <= r.z1);
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++)
      cells[x + z * width] =
        solid(x, z) && !aboard(x, z) && !(x > 4 && x < 10 && z > 30 && z < 33) ? ROCK : SEA;

  // Interpolate signed distances at the tile centres. A little refraction
  // moves both the colour break and the mesh together, even at patch seams.
  function distanceTo(kind) {
    const field = new Float32Array(cells.length);
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        const land = zone(x, z) === kind;
        let d = 49;
        for (let j = max(0, z - 6); j <= min(height - 1, z + 6); j++)
          for (let i = max(0, x - 6); i <= min(width - 1, x + 6); i++)
            if ((zone(i, j) === kind) !== land) d = min(d, (i - x) ** 2 + (j - z) ** 2);
        field[x + width * z] = (land ? 1 : -1) * (sqrt(d) - 0.5);
      }
    return (x, z) => {
      const u = clamp(x, 0, width - 1),
        v = clamp(z, 0, height - 1);
      const i = min(floor(u), width - 2),
        j = min(floor(v), height - 2);
      const k = i + width * j;
      return (
        lerp(
          lerp(field[k], field[k + 1], u - i),
          lerp(field[k + width], field[k + width + 1], u - i),
          v - j,
        ) + min(0, x + 0.5, z + 0.5, width - 0.5 - x, height - 0.5 - z)
      );
    };
  }
  const reef = distanceTo(ROCK);
  // Wave phases continue from Route 131, whose origin is one town east.
  const wind = (x, z) => {
    x -= width;
    return (
      0.51 * sin(3.8 * z + 1.2 * x + 1.6 * sin(0.9 * x - 0.7 * z)) +
      0.31 * sin(7.4 * z - 1.62 * x + 0.7 * cos(2.75 * x + z)) +
      0.18 * cos(11.2 * z + 3.1 * x + 1.4 * cos(x + z))
    );
  };
  const drift = (x, z) => {
    x -= width;
    return (
      0.6 * sin(0.48 * x - z * 0.83 + 1.27 * cos(0.72 * x + 0.35 * z)) +
      0.4 * cos(1.36 * x + 1.58 * z + 1.7 * cos(0.77 * z - x))
    );
  };
  const slipX = (x, z) => (x -= width) && 0.09 * cos(2.1 * z + 0.71 * x) + 0.049 * sin(5.3 * x - 3 * z);
  const slipZ = (x, z) => (x -= width) && 0.09 * sin(1.84 * x - 0.63 * z) + 0.041 * cos(4.4 * z + 4 * x);

  // Shore cells just over the eastern border, one string per row. The
  // underwater shelf meets the one that Route 131 paints from its side.
  const over = [
    ...Array(7).fill("#######"),
    "..##...",
    "..##...",
    "....###",
    "....###",
    "##..###",
    "##.....",
    ...Array(15).fill("......."),
    "......#",
    "...##.#",
    "##.##..",
    "##.....",
    "#####..",
    ...Array(7).fill("#######"),
  ];
  const border = over.map((row, z) => {
    let d = 49;
    for (let j = max(0, z - 6); j <= min(39, z + 6); j++)
      for (let i = 0; i < 7; i++)
        if ((over[j][i] === "#") !== (row[0] === "#")) d = min(d, i * i + (j - z) ** 2);
    return (row[0] === "#" ? 1 : -1) * (sqrt(d) - 0.5);
  });
  function seam(z) {
    const v = clamp(z, 0, 38.999),
      i = floor(v);
    return lerp(border[i], border[i + 1], v - i);
  }

  // Distance to the nearest hull. Water draws down around the bamboo so
  // the lashings, float ends and foam stay visible at every camera angle.
  const slab = (x, z, a, b, w, d, r) => {
    const u = abs(x - a) - w + r,
      v = abs(z - b) - d + r;
    return hypot(max(u, 0), max(v, 0)) + min(0, max(u, v)) - r;
  };
  function hull(x, z) {
    let d = 9;
    for (const r of rafts) d = min(d, slab(x, z, r.x, r.z, r.w, r.d, 0.62));
    for (const s of spans)
      d = min(d, slab(x, z, s.x, s.z, s.along ? 0.43 : 0.96, s.along ? 0.96 : 0.43, 0.1));
    return d;
  }
  const inboard = (x) => smooth(min(x + 0.5, width - 0.5 - x), 0, 0.14);
  const surface = (x, z) =>
    0.009 + 0.012 * wind(x, z) - 0.118 * (1 - smooth(hull(x, z), 0.02, 0.72)) * inboard(x);

  function seaVertex(x, z) {
    const edge = min(x + 0.5, width - 0.5 - x, z + 0.5, height - 0.5 - z);
    const u = x - slipX(x, z),
      v = z - slipZ(x, z);
    const own = reef(u, v);
    const meet = smooth(x, width - 5.5, width - 0.5) * (1 - smooth(own, -1.1, -0.3));
    const r = min(lerp(own, seam(v), meet), 0.25 + 2 * max(-4, edge));
    const w = wind(x, z),
      d = drift(x, z),
      east = x - width;
    const lane = z - 23.8 - 2.1 * sin(east * 0.15) - 1.37 * cos(east * 0.31 + z * 0.27);
    const shade = 0.5 + 0.24 * d + 0.26 * cos(0.26 * east + z * 0.43 + sin(east * 0.51));
    const shelf = r + 0.58 * d + 0.34 * w;
    // The anchorage is a sunlit coral bank. The current from the east
    // still winds a thread of deep blue between the houses.
    const bank = smooth(edge, 0.4, 4.2) * smooth(z, 9, 13) * (1 - smooth(z, 26, 31));
    const c = mix(0x047ecf, 0x13b8e6, shade)
      .lerp(color(0x1755bd), (0.55 - 0.23 * bank) * exp(-0.16 * lane * lane))
      .lerp(color(0x0ac6d4), smooth(shelf, -5.2, -1.36))
      .lerp(color(0x64eedb), smooth(shelf, -2.05, -0.24))
      .lerp(color(0x35d8d5), bank * smooth(d + 0.5 * w, -0.35, 0.85) * 0.66)
      .lerp(color(0x9df3d4), bank * smooth(d + 0.7 * w, 0.52, 1.36) * 0.54);
    const ripple = sin(9 * z + 1.35 * east + 2 * d + sin(1.61 * east));
    c.multiplyScalar(0.987 + 0.202 * w + 0.065 * d + 0.065 * ripple);
    const h = hull(x, z);
    // Broken blue shade in the drawdown, longest on the western side.
    const lee = min(h, hull(x + 0.47, z - 0.1) + 0.1);
    const near = inboard(x);
    c.lerp(color(0x0c5fa6), 0.69 * near * (1 - smooth(lee + 0.09 * w, 0.05, 0.52))).lerp(
      color(0x0a2f66),
      0.74 * near * (1 - smooth(h + 0.05 * w, -0.02, 0.2)),
    );
    const ledge = smooth(r + 0.062 * w, -0.055, 0.38);
    if (r > -0.78)
      c.lerp(color(0x096382), smooth(r + 0.065 * w, -0.76, 0.02))
        .lerp(color(0x38645e), ledge)
        .lerp(mix(0xa58560, 0xe6bf85, 0.52 + 0.3 * d + 0.22 * w), smooth(r + 0.05 * w, 0.15, 0.55));
    if (edge < 0)
      c.lerp(color(0x148bcb), smooth(-edge, 0, 3.8)).lerp(color(0x2362b2), smooth(-edge, 3.8, 17));
    const y =
      edge < 0
        ? -0.145 * smooth(-edge, 0, 1.4)
        : (surface(x, z) + ledge * (0.19 + 0.037 * w)) * smooth(edge, 0, 0.46);
    return { x, y, z, c };
  }

  // The shoreline walks clockwise with rock on the right. Keep the two
  // shores separate where a gap closes diagonally. Two rounds of corner
  // cutting preserve the one-tile passages at the western dogleg.
  function coasts(kind, draw) {
    const starts = new Map();
    function edge(x, z, dir) {
      const key = z * (width + 1) + x;
      if (!starts.has(key)) starts.set(key, []);
      starts.get(key).push(dir);
    }
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        if (zone(x, z) !== kind) continue;
        if (zone(x, z - 1) !== kind) edge(x, z, 0);
        if (zone(x + 1, z) !== kind) edge(x + 1, z, 1);
        if (zone(x, z + 1) !== kind) edge(x + 1, z + 1, 2);
        if (zone(x - 1, z) !== kind) edge(x, z + 1, 3);
      }
    while (starts.size) {
      const first = starts.keys().next().value;
      let k = first,
        dir = starts.get(k)[0],
        loop = [];
      do {
        const dirs = starts.get(k);
        if (dirs.length === 1) dir = dirs[0];
        else if (k !== first) dir = (dir + 1) % 4;
        dirs.splice(dirs.indexOf(dir), 1);
        if (!dirs.length) starts.delete(k);
        loop.push([(k % (width + 1)) - 0.5, floor(k / (width + 1)) - 0.5]);
        k += [1, width + 1, -1, -width - 1][dir];
      } while (k !== first);
      for (let pass = 0; pass < 2; pass++) {
        const curve = [];
        loop.forEach(([x, z], i) => {
          const [u, v] = loop[(i + 1) % loop.length];
          for (const t of [0.25, 0.75]) curve.push([lerp(x, u, t), lerp(z, v, t)]);
        });
        loop = curve;
      }
      const knots = loop.map(([x, z], i) => {
        const [u, v] = loop[(i + loop.length - 1) % loop.length];
        const [s, t] = loop[(i + 1) % loop.length];
        const d = hypot(s - u, t - v);
        return { x: x + slipX(x, z), z: z + slipZ(x, z), nx: (t - v) / d, nz: (u - s) / d };
      });
      knots.forEach((p, i) => {
        const q = knots[(i + 1) % knots.length];
        if (p.x < -0.32 || p.x > width - 0.68 || p.z < -0.32 || p.z > height - 0.68) return;
        at(p.x, p.z);
        draw(p, q);
      });
    }
  }

  function strip(a, b, profile) {
    const k = next();
    for (const p of [a, b]) {
      for (const [offset, y, tint, light] of profile(p))
        point(p.x + offset * p.nx, y, p.z + offset * p.nz, tint, light);
    }
    const n = (next() - k) / 2;
    for (let j = k; j < k + n - 1; j++) quad(j, j + n, j + n + 1, j + 1);
  }
  function fleck(x, y, z, w, d, angle, tint, gain = 1) {
    const u = cos(angle),
      v = sin(angle);
    const i = point(x - w * u, y, z - w * v, tint, 0.83 * gain);
    point(x - d * v - 0.19 * w * u, y, z + d * u - 0.19 * w * v, tint, gain);
    point(x + w * u, y, z + w * v, tint, 0.92 * gain);
    point(x + d * v + 0.14 * w * u, y, z - d * u + 0.14 * w * v, tint, 1.13 * gain);
    quad(i, i + 1, i + 2, i + 3);
  }
  function drop(x, y, z, r, c) {
    const k = point(x + r * 0.59, y - r, z, c, 0.74);
    point(x + r, y, z, c);
    point(x - r * 1.46, y + r, z, c, 1.25);
    point(x, y, z + r * 0.83, c);
    tri(k, k + 1, k + 2);
    tri(k, k + 3, k + 1);
    tri(k + 1, k + 3, k + 2);
    tri(k + 2, k + 3, k);
  }

  // Shallow, broken ribbons of refracted light. Thicker strokes on the
  // sunward sides of the shoals, long blue shadows in the main fairway.
  function ripple(x, z, angle, len, bow, width, tint, y = 0.025) {
    const u = cos(angle),
      v = sin(angle),
      steps = 3 + floor(len * 4);
    const k = next();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        s = len * (t - 0.5),
        wave = sin(PI * t);
      const d = bow * wave + 0.014 * sin(t * 8);
      const px = x + u * s - v * d,
        pz = z + v * s + u * d;
      const h = surface(px, pz) + y;
      const a = point(px, h, pz, tint, 0.82 + 0.15 * wave);
      const w = max(0.003, width * (0.08 + wave));
      point(px - v * w, h, pz + u * w, tint, 0.89 + 0.23 * wave);
      if (a > k) quad(a - 2, a - 1, a + 1, a);
    }
  }

  // Polygonal sections have a consistent handedness in the XZ plane.
  // A section may slide off-axis, so beds can lean out over undercuts.
  function loft(x, y, z, rx, rz, h, rings, n, angle, grain = 0, lean = 0) {
    const phase = range(0, tau);
    let last;
    rings.forEach(([level, scale, tint], j) => {
      const row = next();
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n,
          u = cos(a),
          v = sin(a);
        const edge = 0.58 * sin(3 * a + phase) + 0.42 * cos(5 * a - phase);
        const r = scale * (1 + grain * (edge + 0.17 * cos(7 * a + j)));
        const dx = rx * u * r,
          dz = rz * v * r;
        const dip = grain * scale * (0.43 * u + 0.17 * sin(3 * a + phase + 0.27 * j));
        const brightness = 1 + grain * (0.37 * u + 0.55 * sin(7 * a + phase));
        point(
          x + cos(angle) * dx - sin(angle) * dz + lean * level,
          y + h * (level + dip),
          z + sin(angle) * dx + cos(angle) * dz,
          tint,
          brightness,
        );
      }
      if (j) join(last, row, n);
      last = row;
    });
    const [level, , tint] = rings.at(-1);
    cap(last, n, point(x + lean * level, y + h * level, z, tint, 1.04));
  }

  function pebble(x, y, z, radius, h, c, ratio = 0.74) {
    const n = 6,
      a = range(0, tau);
    const k = next();
    for (let j = 0; j < 2; ++j)
      for (let i = 0; i < n; ++i) {
        const t = (tau * i) / n;
        const r = (j ? 0.61 : 1) * radius * range(0.85, 1.14);
        const u = r * cos(t),
          v = r * sin(t) * ratio;
        point(
          x + u * cos(a) - v * sin(a),
          y + h * (j * 0.82 - 0.1 + jitter(0.11)),
          z + u * sin(a) + v * cos(a),
          c,
          j ? 1 : 0.44,
        );
      }
    join(k, k + n, n);
    cap(k + n, n, point(x, y + h, z, c, 1.16));
  }

  function stem(a, b, r, s, foot, tip, n = 6) {
    const axis = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const side = new T.Vector3(1, 0, 0);
    if (abs(axis.x) > 0.92) side.set(0, 0, 1);
    const back = side.clone().cross(axis).normalize();
    side.crossVectors(axis, back);
    const k = next();
    for (const [p, w, c] of [
      [a, r, foot],
      [b, s, tip],
    ]) {
      for (let j = 0; j < n; j++) {
        const t = (j * tau) / n,
          u = cos(t) * w,
          v = sin(t) * w;
        point(
          p[0] + u * side.x + v * back.x,
          p[1] + u * side.y + v * back.y,
          p[2] + u * side.z + v * back.z,
          c,
        );
      }
    }
    join(k, k + n, n);
    cap(k + n, n, point(...b, tip));
  }

  // Leaves are folded along the rib, with a different light on each side.
  // On the large wind palms cut separate fingers into the trailing edge.
  function leaf(x, y, z, a, length, rise, bend, width, base, end, palm) {
    const n = palm ? 10 : 3;
    const u = cos(a),
      v = sin(a);
    const k = next();
    for (let j = 0; j < n; j++) {
      const t = j / n,
        curve = sin(t * PI);
      const w = width * (0.11 + curve ** 0.68);
      const c = mix(base, end, 0.12 + 0.87 * t);
      const px = x + u * length * t - bend * t * 0.33,
        pz = z + v * length * t;
      const py = y + rise * t + bend * curve;
      for (const side of [-1, 0, 1]) {
        const d = w * side * (palm && (j + side + 1) % 3 === 0 ? 0.38 : 1);
        const sweep = abs(d) * (palm ? 0.38 : 0.16);
        point(
          px - v * d + u * sweep,
          py - 0.43 * abs(d),
          pz + u * d + v * sweep,
          c,
          side === 0 ? 1.18 : side < 0 ? 0.76 : 0.97,
        );
      }
      const q = k + j * 3;
      if (j) for (const i of [q, q + 1]) quad(i - 3, i - 2, i + 1, i);
    }
    const tip = point(x + u * length - 0.33 * bend, y + rise, z + v * length, end, 1.1);
    tri(tip - 3, tip - 2, tip);
    tri(tip - 2, tip - 1, tip);
  }
  function garden(x, y, z, size, bloom) {
    pebble(x, y - 0.055, z, size * 0.43, 0.14 * size, 0x497432);
    const root = pick([0x164941, 0x326c39, 0x155753]);
    const top = pick([0x92ca3e, 0xbedd55, 0x65c76a]);
    const phase = range(0, tau);
    for (let i = 0; i < 10; i++) {
      const t = i / 10;
      leaf(
        x,
        y,
        z,
        phase + i * 2.4,
        size * (0.64 - 0.38 * t),
        size * (0.09 + 0.51 * t),
        range(0.11, 0.28) * size,
        0.123 * size,
        root,
        mix(top, 0xffe58b, 0.26 * t),
        false,
      );
    }
    if (!bloom) return;
    for (let j = 0; j < 3; j++) {
      const a = j * 2.09 + phase,
        r = size * range(0.12, 0.27);
      const u = x + r * cos(a),
        v = z + r * sin(a),
        h = y + size * range(0.41, 0.71);
      stem([x, y, z], [u, h, v], 0.025 * size, 0.014 * size, 0x38652e, 0x92b838, 4);
      const c = j ? vermilion : 0xff8729;
      for (let i = 0; i < 5; i++) {
        const a = (i * tau) / 5;
        leaf(u, h, v, a, 0.141 * size, 0.085 * size, 0.028 * size, 0.062 * size, c, 0xff8656, false);
      }
      pebble(u, h, v, 0.057 * size, 0.115 * size, mango);
    }
  }
  function palm(x, y, z, h, tilt) {
    const trunk = (t) => [x + tilt * (1 - cos(1.81 * t)), y + t * h, z + 0.09 * sin(t * 3.1)];
    const n = Math.ceil(h * 3.7);
    for (let j = 0; j < n; j++) {
      const r = 0.16 - (0.079 * j) / n;
      stem(trunk(j / n), trunk((j + 1) / n), r * 0.91, r * 1.08, 0x704438, j % 2 ? 0xcd9050 : 0xaa733d, 8);
    }
    const [u, v, w] = trunk(1),
      scale = 0.54 + h * 0.19;
    for (let j = 0; j < 13; j++) {
      const a = j * 2.4,
        t = (j + 0.5) / 13;
      const tip = mix(0x55af47, 0xd5e64c, t);
      leaf(
        u,
        v,
        w,
        a,
        (1.62 - 0.55 * t - 0.34 * cos(a)) * scale,
        scale * (t * 1.45 - 1.09),
        scale * (0.68 - 0.28 * t),
        scale * range(0.22, 0.36),
        j < 6 ? 0x0e6148 : 0x25873b,
        tip,
        true,
      );
    }
    for (let j = 0; j < 4; j++)
      pebble(u + 0.17 * cos(j * 1.64), v - 0.28, w + 0.17 * sin(j * 1.64), 0.122, 0.24, j ? 0xa86b31 : mango);
  }

  function coral(x, y, z, s) {
    const c = pick([0xff622d, 0xf34840, 0xff9428]);
    const a = jitter(0.59);
    const p = (u, v) => [x + u * s * cos(a), y + v * s, z + u * s * sin(a) + jitter(0.033)];
    const base = p(0, 0.22);
    stem([x, y - 0.091, z], base, s * 0.19, s * 0.123, 0x883344, c);
    for (const side of [-1, 0, 1]) {
      const u = side * range(0.31, 0.49),
        h = range(0.29, 0.47) - abs(u) * 0.26;
      const fork = p(u, h);
      stem(base, fork, 0.11 * s, 0.069 * s, 0xd43532, c, 5);
      const knee = p(u * 1.23, h + 0.22);
      stem(fork, knee, 0.088 * s, 0.069 * s, c, c, 5);
      for (const i of [-1, 1]) {
        const end = p(u * 1.24 + i * 0.135, h + range(0.31, 0.55));
        stem(knee, end, 0.066 * s, 0.039 * s, c, 0xffb573, 5);
        pebble(end[0], end[1] - 0.035 * s, end[2], 0.054 * s, 0.083 * s, 0xffb573);
      }
    }
  }

  function star(x, y, z, r) {
    const a = range(0, tau),
      center = point(x, y + 0.108, z, 0xffb141);
    for (let i = 0; i < 10; i++) {
      const t = a + (i * PI) / 5,
        l = i % 2 ? 0.41 : 1;
      const u = r * l * cos(t),
        v = r * l * sin(t);
      point(x + u, y + 0.003, z + v, 0xac382e);
      point(x + 0.88 * u, y + 0.043, z + 0.88 * v, i % 2 ? 0xeb3a29 : 0xff7821);
    }
    for (let i = 0; i < 10; i++) {
      const j = center + 1 + 2 * i,
        k = center + 1 + 2 * ((i + 1) % 10);
      quad(j, j + 1, k + 1, k);
      tri(j + 1, center, k + 1);
      if (i % 2) continue;
      const t = a + (i * PI) / 5;
      pebble(x + 0.49 * r * cos(t), y + 0.054, z + 0.49 * r * sin(t), 0.023, 0.036, shell);
    }
  }
  function turf(x, y, z, size) {
    const k = range(0, tau);
    for (let i = 0; i < 7; i++) {
      const a = k + i * 2.4,
        r = size * range(0.13, 0.37);
      const u = x + 0.28 * size * cos(a),
        v = z + 0.215 * size * sin(a);
      const c = pick([0x4ba346, 0x91c037, 0x8eb239, 0x478b4a]);
      pebble(u, y - 0.09, v, r, 0.088 + r * 0.71, c);
      for (let j = 0; j < 4; j++) {
        const angle = a + j * 1.83,
          m = 0.44 * r;
        const dx = u + m * cos(angle),
          dz = v + m * sin(angle);
        const w = 0.069 * size,
          h = r * range(0.94, 1.58);
        const q = point(dx - w, y + 0.22 * r, dz, 0x365d36);
        point(dx - w * 1.34, y + h, dz + w, pick([0xddeb55, 0xa1c83a, 0xffc64a]));
        point(dx + w, y + 0.24 * r, dz + w, c);
        tri(q, q + 1, q + 2);
      }
    }
  }

  const basalt = [0x103765, 0x1a656b, 0x465b72, 0x798688, 0xa6af99];
  const umber = [0x1d4c5e, 0x4e6567, 0x906558, 0xbd906c, 0xefd097];
  const chalk = [0x24576a, 0x507574, 0xad8271, 0xe2b684, 0xffe6b6];
  function crag(x, z, rx, rz, h, colors, slope = 0, y = -0.034, angle = jitter(0.22)) {
    const [wet, weed, seam, clay, crown] = colors;
    const band = range(0.32, 0.56),
      dip = range(0.62, 0.85);
    const ledge = mix(clay, crown, random());
    const rings = [
      [0, 0.9, wet],
      [0.21, 1, weed],
      [band, 0.91, seam],
      [band + 0.036, 0.89, ledge],
      [band + 0.092, 0.86, seam],
      [band + 0.15, 0.95, seam],
      [0.82, dip, clay],
      [0.97, dip * 0.93, ledge],
      [1, dip * 0.74, crown],
    ];
    loft(x, y, z, rx, rz, h, rings, 6 + floor(random() * 4), angle, range(0.14, 0.237), slope);
  }

  // Bedded rocks occupy contiguous footprints. Reserve the paired submerged
  // boulders first, then split the large promontories along fault lines.

  // ---- Bamboo -------------------------------------------------------
  const hemp = 0xe8cf97,
    twine = 0xb98a55,
    pith = 0xffefbf,
    hollow = 0x5b3428;
  const canes = [0xf0b851, 0xe5a344, 0xf6cb6c, 0xd9a14e, 0xeec15c, 0xd8b45a];
  const russet = [0xb8693f, 0xa95a3b, 0xc67d48, 0xb4714a];
  const V = (...a) => new T.Vector3(...a);

  // A swept section along a polyline. Frames are carried from one sample
  // to the next, so sagging ropes and closed hoops never pinch.
  function tube(path, radius, tint, n = 6, closed = false) {
    const p = path.map((a) => V(...a)),
      m = p.length,
      k = next();
    let side = V(0, 1, 0),
      first;
    for (let i = 0; i < m; i++) {
      const a = p[closed ? (i + m - 1) % m : max(0, i - 1)];
      const b = p[closed ? (i + 1) % m : min(m - 1, i + 1)];
      const dir = b.clone().sub(a).normalize();
      if (!i && abs(dir.y) > 0.9) side.set(1, 0, 0);
      side.addScaledVector(dir, -side.dot(dir)).normalize();
      const back = side.clone().cross(dir);
      const r = typeof radius === "function" ? radius(i / (m - 1)) : radius;
      const c = typeof tint === "function" ? tint(i, i / (m - 1)) : tint;
      for (let j = 0; j < n; j++) {
        const t = (j * tau) / n,
          u = r * cos(t),
          v = r * sin(t);
        point(
          p[i].x + u * side.x + v * back.x,
          p[i].y + u * side.y + v * back.y,
          p[i].z + u * side.z + v * back.z,
          c,
        );
      }
      if (i) join(k + (i - 1) * n, k + i * n, n);
    }
    if (closed) join(k + (m - 1) * n, k, n);
  }
  // Culm walls swell at the nodes. The cut ends show pith around a dark bore.
  function culm(a, b, r, c = pick(canes), n = 7) {
    const A = V(...a),
      B = V(...b),
      len = A.distanceTo(B),
      axis = B.clone().sub(A).normalize();
    const side = abs(axis.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0);
    side.addScaledVector(axis, -side.dot(axis)).normalize();
    const back = side.clone().cross(axis);
    const node = range(0.3, 0.42),
      rows = [[0, 1, 0.9]];
    for (let s = node * range(0.35, 0.8); s < len - 0.05; s += node * range(0.86, 1.12))
      rows.push([s - 0.027, 0.985, 0.97], [s, 1.12, 0.61], [s + 0.02, 1.13, 1.17], [s + 0.042, 0.985, 1.02]);
    rows.push([len, 1, 0.95]);
    let last;
    for (const [s, k, light] of rows) {
      const row = next(),
        o = A.clone().addScaledVector(axis, s);
      for (let j = 0; j < n; j++) {
        const t = (j * tau) / n,
          u = r * k * cos(t),
          v = r * k * sin(t);
        point(
          o.x + u * side.x + v * back.x,
          o.y + u * side.y + v * back.y,
          o.z + u * side.z + v * back.z,
          c,
          light * (1 + 0.05 * sin(s * 7 + j)),
        );
      }
      if (last !== undefined) join(last, row, n);
      last = row;
    }
    for (const [o, s] of [
      [A, -1],
      [B, 1],
    ]) {
      const ring = (k, c, d) => {
        const row = next();
        for (let j = 0; j < n; j++) {
          const t = (s * j * tau) / n,
            u = r * k * cos(t),
            v = r * k * sin(t);
          point(
            o.x + u * side.x + v * back.x + d * axis.x,
            o.y + u * side.y + v * back.y + d * axis.y,
            o.z + u * side.z + v * back.z + d * axis.z,
            c,
          );
        }
        return row;
      };
      const rim = ring(1, pith, 0.001 * s),
        lip = ring(0.62, pith, 0.002 * s);
      join(rim, lip, n);
      const bore = ring(0.62, hollow, 0.003 * s);
      cap(
        bore,
        n,
        point(o.x - 0.03 * s * axis.x, o.y - 0.03 * s * axis.y, o.z - 0.03 * s * axis.z, 0x3a2224),
      );
    }
  }
  // Turned forms share one profile: radius, height, colour.
  function turn(x, y, z, rows, n = 12, squash = 1) {
    let last;
    for (const [r, h, c, wave = 0] of rows) {
      const row = next();
      for (let j = 0; j < n; j++) {
        const t = (j * tau) / n;
        point(x + r * cos(t), y + h, z + r * squash * sin(t), c, wave && j % 2 ? 1 - wave : 1 + wave * 0.4);
      }
      if (last !== undefined) join(last, row, n);
      last = row;
    }
    const [, h, c] = rows.at(-1);
    cap(last, n, point(x, y + h, z, c));
  }
  // Hand-blown floats. Deep colour gathers in the lower wall and one soft
  // window of sky sits high on the sunny side. A net of six cords holds it.
  const glazes = {
    nets: [0x0f6b62, 0x35c79d, 0xb9ffd9],
    glass: [0x0f5c93, 0x31b9e5, 0xc9fbff],
    shells: [0xa63a3f, 0xff8558, 0xffe0b5],
    smoke: [0x3e3f9c, 0x8481e8, 0xe4dcff],
    kelp: [0x4d7a1f, 0xa8d63f, 0xf6ffb8],
    center: [0x9c2b3c, 0xf5574d, 0xffd2bd],
  };
  function float(x, y, z, r, glaze, net = true) {
    const [deep, body, light] = glaze,
      n = 11,
      rings = 8;
    const sun = V(0.42, 0.74, 0.52).normalize();
    let last = 0;
    for (let i = 0; i <= rings; i++) {
      const e = (PI * i) / rings - PI / 2,
        row = next();
      for (let j = 0; j < n; j++) {
        const t = (j * tau) / n,
          a = V(cos(e) * cos(t), sin(e), cos(e) * sin(t));
        const spot = smooth(a.dot(sun), 0.72, 0.97);
        const c = mix(deep, body, smooth(a.y, -0.9, 0.35)).lerp(
          color(light),
          spot * 0.92 + 0.2 * smooth(-a.y, 0.3, 0.95),
        );
        point(x + r * a.x, y + r * a.y, z + r * a.z, c, 1.04);
      }
      if (i) join(last, row, n);
      last = row;
    }
    if (!net) return;
    const k = r * 1.035,
      cord = max(0.007, r * 0.062);
    for (const h of [-0.36, 0.38]) {
      const q = k * sqrt(1 - h * h);
      tube(
        Array.from({ length: 12 }, (_, i) => [
          x + q * cos((i * tau) / 12),
          y + h * k,
          z + q * sin((i * tau) / 12),
        ]),
        cord,
        hemp,
        4,
        true,
      );
    }
    for (let j = 0; j < 6; j++) {
      const t = (j * tau) / 6 + 0.3;
      tube(
        [-0.99, -0.7, -0.36, 0, 0.38, 0.72, 0.99].map((h, i) => {
          const q = k * sqrt(1 - h * h),
            a = t + (i % 2 ? 0.13 : -0.13);
          return [x + q * cos(a), y + k * h, z + q * sin(a)];
        }),
        cord,
        (i) => (i % 2 ? hemp : twine),
        4,
      );
    }
    turn(
      x,
      y + r * 0.95,
      z,
      [
        [r * 0.16, 0, twine],
        [r * 0.2, r * 0.1, hemp],
        [r * 0.1, r * 0.2, hemp],
      ],
      7,
    );
  }
  function hang(a, b, sag, r = 0.015, tint = hemp, n = 9) {
    const at = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)];
    tube(
      Array.from({ length: n + 1 }, (_, i) => at(i / n)),
      r,
      (i) => (i % 2 ? tint : mix(tint, twine, 0.55)),
      4,
    );
    return at;
  }
  function coil(x, y, z, r, turns = 3) {
    const n = turns * 11;
    tube(
      Array.from({ length: n + 1 }, (_, i) => {
        const t = i / 11,
          a = (i * tau) / 11;
        const q = r * (1 - 0.13 * (floor(t) % 2));
        return [x + q * cos(a), y + 0.021 + t * 0.031, z + q * sin(a)];
      }),
      0.024,
      (i) => (i % 2 ? hemp : 0xd1ad70),
      5,
    );
  }

  // ---- Rafts --------------------------------------------------------
  function rounded(x, z, w, d, r, step = 0.19) {
    const raw = [];
    const corner = (a, b, start) => {
      const n = max(2, Math.ceil((r * PI) / 2 / step));
      for (let i = 0; i <= n; i++) {
        const t = start + ((PI / 2) * i) / n;
        raw.push([a + r * cos(t), b + r * sin(t), cos(t), sin(t)]);
      }
    };
    corner(x + w - r, z + d - r, 0);
    corner(x - w + r, z + d - r, PI / 2);
    corner(x - w + r, z - d + r, PI);
    corner(x + w - r, z - d + r, PI * 1.5);
    const loop = [];
    raw.forEach((a, i) => {
      const b = raw[(i + 1) % raw.length];
      const n = max(1, Math.round(hypot(a[0] - b[0], a[1] - b[1]) / step));
      for (let j = 0; j < n; j++) {
        const t = j / n;
        loop.push({
          x: lerp(a[0], b[0], t),
          z: lerp(a[1], b[1], t),
          nx: lerp(a[2], b[2], t),
          nz: lerp(a[3], b[3], t),
        });
      }
    });
    return loop;
  }
  // Lace each hull with a wandering lip of foam. Lengths buried beneath a
  // neighbouring float are left out.
  function wash(loop) {
    const chop = ({ x, z }) =>
      0.5 + 0.26 * sin(4.6 * x - 5 * z) + 0.15 * cos(9 * z + 7 * x) + 0.11 * cos(19 * x - 13 * z);
    loop.forEach((a, i) => {
      const b = loop[(i + 1) % loop.length];
      if (
        hull(a.x + 0.14 * a.nx, a.z + 0.14 * a.nz) < 0.08 ||
        hull(b.x + 0.14 * b.nx, b.z + 0.14 * b.nz) < 0.08
      )
        return;
      at(a.x, a.z);
      const line = (p) => {
        const t = chop(p),
          d = 0.055 + 0.15 * max(0, t) ** 1.3;
        const pearl = mix(0x7fe3da, milk, smooth(t, 0.05, 0.5));
        const y = (o) => surface(p.x + p.nx * o, p.z + p.nz * o);
        return [
          [-0.06, y(0) + 0.012, 0x1d6f8e],
          [0.012, y(0) + 0.034, 0x74d2cf],
          [d * 0.55, y(d * 0.55) + 0.041 + 0.02 * t, pearl],
          [d, y(d) + 0.034, pearl, 1.12],
          [d + 0.034, y(d + 0.034) + 0.02, fizz],
          [d + 0.08, y(d + 0.08) + 0.002, mint],
        ];
      };
      strip(a, b, line);
      if (chop(a) > 0.48 && chop(b) > 0.4)
        strip(a, b, (p) => {
          const d = 0.23 + 0.16 * chop(p) + 0.03 * sin(8 * p.x + 5 * p.z);
          const y = surface(p.x + p.nx * d, p.z + p.nz * d) + 0.02;
          return [
            [d, y, fizz],
            [d + 0.035 * smooth(chop(p), 0.38, 0.7), y + 0.003, milk],
          ];
        });
      if (random() < 0.4) {
        const d = range(0.2, 0.43),
          x = a.x + d * a.nx,
          z = a.z + d * a.nz;
        fleck(
          x,
          surface(x, z) + 0.026,
          z,
          range(0.02, 0.07),
          range(0.012, 0.034),
          jitter(0.5),
          random() < 0.5 ? milk : fizz,
        );
      }
    });
  }
  // A twist of five strands around the two outer rails.
  function lash(x, z, nx, nz, y = -0.02, rx = 0.135, ry = 0.142) {
    for (let k = -1; k <= 1; k++) {
      const s = k * 0.043;
      tube(
        Array.from({ length: 9 }, (_, i) => {
          const t = (i * tau) / 9,
            u = rx * cos(t);
          return [
            x + nx * u - nz * (s + 0.012 * sin(t)),
            y + ry * sin(t),
            z + nz * u + nx * (s + 0.012 * sin(t)),
          ];
        }),
        0.025,
        k ? 0xd9b578 : hemp,
        4,
        true,
      );
    }
  }
  function shadeAt(r, x, z) {
    let d;
    if (r.door) d = slab(x, z, r.door[0], r.door[1] - 0.55, 1.32, 0.95, 0.55);
    else d = slab(x, z, 8.48, 13.85, 2, 1.5, 0.1);
    const sign = r.door ? 1 : 1 - 0.42 * exp(-9 * (abs(x - 7) + abs(z - 16.05)));
    return sign * (0.45 + 0.55 * smooth(d, -0.1, 0.52)) * (1 - 0.12 * exp(-3 * max(0, d - 0.3)));
  }
  function raft(r) {
    const { x, z, w, d } = r;
    const loop = rounded(x, z, w, d, 0.62);
    at(x, z);
    const hub = point(x, -0.026, z, 0x6d3e2b),
      k = next();
    for (const p of loop) point(p.x, -0.026, p.z, 0x5a3228);
    cap(k, loop.length, hub);

    // Split culms lie crown up. Each run has staggered butt joints pegged
    // to the bearers, with dry straw, honey and salt-bleached stems mixed.
    const pitch = 0.163,
      rows = floor((2 * d - 0.1) / pitch);
    for (let j = 0; j < rows; j++) {
      const v = -d + 0.05 + pitch * (j + 0.5) + (2 * d - 0.1 - rows * pitch) / 2;
      const t = max(0, abs(v) - d + 0.62);
      const reach = w - 0.62 + sqrt(max(0, 0.62 * 0.62 - t * t)) - 0.025;
      let u = -reach;
      while (u < reach - 0.02) {
        let end = u + range(1.15, 2.35);
        if (end > reach - 0.7) end = reach;
        const tint = mix(pick(canes), pick([0xffe09a, 0xe0b566, 0xcf9144, 0xe9cf86]), random() * 0.62);
        const xs = [u + 0.008];
        for (let s = u + range(0.16, 0.4); s < end - 0.09; s += range(0.37, 0.47))
          xs.push(s - 0.025, s, s + 0.025);
        xs.push(end - 0.008);
        const lift = jitter(0.0045),
          cup = range(0.026, 0.034),
          slant = jitter(0.006);
        let last;
        xs.forEach((s, i) => {
          const knot = i % 3 === 2 && i < xs.length - 1;
          const row = next(),
            cut = i === 0 || i === xs.length - 1;
          for (const [o, h, l] of [
            [-0.078, -0.022, 0.56],
            [-0.052, 0.55 * cup, 0.88],
            [-0.012, cup, 1.06],
            [0.036, 0.8 * cup, 1.02],
            [0.078, -0.022, 0.66],
          ])
            point(
              x + s,
              h + lift + (knot ? 0.006 : 0),
              z + v + o + slant * (s - u),
              tint,
              l * shadeAt(r, x + s, z + v) * (knot ? 0.68 : cut ? 0.8 : 1.02 + 0.05 * sin(5 * s + j)),
            );
          if (i) for (let q = 0; q < 4; q++) quad(last + q, last + q + 1, row + q + 1, row + q);
          last = row;
        });
        for (const s of [u + 0.07, end - 0.07]) {
          if (abs(s) > reach - 0.16) continue;
          const c = shadeAt(r, x + s, z + v);
          if (c > 0.7) fleck(x + s, 0.037, z + v, 0.019, 0.017, 0.2, 0x7d4a30, 1);
        }
        u = end;
      }
    }
    // The buoyancy: fat stems beneath the deck, trimmed by eye.
    for (const side of [-1, 1])
      for (let v = -d + 0.56; v < d - 0.48; v += 0.215) {
        at(x + side * w, z + v);
        const e = range(0.09, 0.2);
        culm(
          [x + side * (w - 0.3), -0.083, z + v],
          [x + side * (w + e), -0.083 + jitter(0.012), z + v + jitter(0.02)],
          range(0.079, 0.096),
          pick([...canes, ...russet]),
        );
      }
    // Bent rails. The lower one has gone silver-green at the water line.
    const pieces = 6,
      n = loop.length;
    for (let i = 0; i < pieces; i++) {
      const from = floor((i * n) / pieces),
        to = floor(((i + 1) * n) / pieces);
      const part = [];
      for (let j = from; j <= to; j++) part.push(loop[j % n]);
      const c = pick(canes),
        low = pick(russet),
        m = part[floor(part.length / 2)];
      at(m.x, m.z);
      tube(
        part.map((p) => [p.x + 0.03 * p.nx, 0.037, p.z + 0.03 * p.nz]),
        (t) => 0.069 + 0.004 * cos(t * 40),
        (j) => ((from + j) % 3 === 0 ? mix(c, 0x7c4930, 0.55) : c),
        7,
      );
      tube(
        part.map((p) => [p.x + 0.07 * p.nx, -0.078, p.z + 0.07 * p.nz]),
        0.089,
        (j) => ((from + j) % 4 === 0 ? mix(low, 0x3b5b4c, 0.6) : mix(low, 0x7b8752, 0.22)),
        7,
      );
    }
    for (let i = 2; i < n; i += 5) {
      const p = loop[i];
      if (abs(p.x - r.step[0]) < 0.62 && p.nz > 0.5) continue;
      at(p.x, p.z);
      lash(p.x + 0.042 * p.nx, p.z + 0.042 * p.nz, p.nx, p.nz);
    }
    gangway(r.step[0], z + d);
    wash(rounded(x, z, w + 0.13, d + 0.15, 0.7));
  }
  function gangway(x, z) {
    at(x, z);
    for (const side of [-1, 1])
      culm([x + side * 0.455, 0.031, z - 0.13], [x + side * 0.445, -0.006, z + 0.86], 0.051, 0xb4714a);
    for (let j = 0; j < 7; j++) {
      const s = j * 0.131 - 0.03;
      culm(
        [x - 0.43 + jitter(0.02), 0.012 - s * 0.026, z + s],
        [x + 0.43 + jitter(0.02), 0.012 - s * 0.026, z + s],
        0.057,
        j % 3 === 1 ? 0xffdc88 : pick(canes),
      );
    }
    for (const side of [-1, 1])
      for (const s of [0.03, 0.69]) lash(x + side * 0.452, z + s, 1, 0, 0.012, 0.074, 0.068);
  }

  // ---- Bobbing spans ------------------------------------------------
  // Every pair of cells is an independent float. No two ride at quite the
  // same trim; slack cords and a coloured buoy take up the gaps.
  function span(s, index) {
    const { x, z, along } = s;
    const trim = jitter(0.017),
      roll = jitter(0.012),
      yaw = jitter(0.016);
    const P = (u, v, y) => {
      const a = u - yaw * v,
        b = v + yaw * u,
        h = y + trim * u + (roll * v) / 0.4;
      return along ? [x + b, h, z + a] : [x + a, h, z + b];
    };
    at(x, z);
    const old = index % 3 === 1;
    for (const u of [-0.63, 0.63]) culm(P(u, -0.53, -0.152), P(u, 0.53, -0.152), 0.064, 0x8f5439);
    for (let i = 0; i < 6; i++) {
      const v = (i - 2.5) * 0.148;
      culm(
        P(-0.945 + jitter(0.045), v, -0.064),
        P(0.945 + jitter(0.045), v, -0.064 + jitter(0.006)),
        range(0.074, 0.081),
        old && i % 5 ? pick([...russet, 0xe2a653]) : i === 0 || i === 5 ? pick(russet) : pick(canes),
        8,
      );
    }
    for (const u of [-0.67, 0, 0.67])
      for (let k = -1; k <= 1; k++) {
        const path = [];
        for (let i = 0; i <= 24; i++) {
          const v = -0.46 + (i * 0.92) / 24,
            q = ((v / 0.148 + 30) % 1) - 0.5;
          path.push(
            P(
              u + k * 0.038 + 0.008 * sin(i),
              v,
              -0.054 + 0.073 * sqrt(max(0.05, 1 - (q * 1.72) ** 2)) * (i % 24 ? 1 : 0.3),
            ),
          );
        }
        path.unshift(P(u + k * 0.038, -0.485, -0.09));
        path.push(P(u + k * 0.038, 0.485, -0.09));
        tube(path, 0.017, k ? 0xdcb877 : hemp, 4);
      }
    for (const side of [-1, 1]) {
      hang(P(-0.67, side * 0.47, -0.03), P(0, side * 0.48, -0.03), 0.055, 0.014);
      hang(P(0, side * 0.48, -0.03), P(0.67, side * 0.47, -0.03), 0.055, 0.014);
    }
    const side = index % 2 ? 1 : -1,
      end = index % 4 < 2 ? 0.38 : -0.36;
    const buoy = P(end, side * 0.585, -0.045);
    if (
      hull(buoy[0], buoy[2]) > 0.06 &&
      rafts.every((r) => hypot(buoy[0] - r.step[0], buoy[2] - r.step[1]) > 0.75)
    )
      float(...buoy, 0.098, pick(Object.values(glazes)));
    wash(along ? rounded(x, z, 0.47, 0.98, 0.13, 0.16) : rounded(x, z, 0.98, 0.47, 0.13, 0.16));
  }

  // ---- Leaf huts ----------------------------------------------------
  // The roof is one low shell: s runs from the tied crown to the eaves.
  const crown = [
    [0, 2.71, 0.05],
    [0.12, 2.64, 0.18],
    [0.3, 2.47, 0.4],
    [0.5, 2.21, 0.635],
    [0.7, 1.89, 0.82],
    [0.86, 1.62, 0.94],
    [1, 1.4, 1.02],
    [1.15, 1.2, 1.09],
  ];
  function shell2(s) {
    let i = 1;
    while (i < crown.length - 1 && s > crown[i][0]) i++;
    const [a, y0, r0] = crown[i - 1],
      [b, y1, r1] = crown[i],
      t = (s - a) / (b - a);
    return [lerp(y0, y1, t), lerp(r0, r1, t)];
  }
  function roof(cx, cz, leaves) {
    const RX = 1.67,
      RZ = 1.3;
    const on = (a, s, lift = 0) => {
      const [y, r] = shell2(s),
        [y2, r2] = shell2(s + 0.04);
      const slope = Math.atan2(y - y2, (r2 - r) * 1.5);
      const facet = 1 + 0.025 * cos(8 * a);
      const out = lift * sin(slope);
      return [
        cx + cos(a) * (RX * r * facet + out),
        y + lift * cos(slope),
        cz + sin(a) * (RZ * r * facet + out),
      ];
    };
    at(cx, cz);
    // Under-thatch, closed at the walls so no light leaks through the eave.
    const n = 24,
      levels = [0.04, 0.2, 0.4, 0.6, 0.8, 1.03];
    let last;
    levels.forEach((s, i) => {
      const row = next();
      for (let j = 0; j < n; j++) point(...on((j * tau) / n, s, -0.035), mix(0x35512a, 0x24483a, i / 6));
      if (i) join(last, row, n);
      last = row;
    });
    const inner = next();
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n;
      point(cx + cos(a) * 1.16, 1.5, cz + sin(a) * 0.84, 0x2c2a2b);
    }
    join(last, inner, n);
    const courses = 8;
    for (let k = courses - 1; k >= 0; k--) {
      const s0 = 0.02 + k * 0.117,
        span = 0.235 - 0.004 * k;
      const count = Math.round(7 + 2.15 * k);
      const wide = (tau / count) * 0.66;
      for (let i = 0; i < count; i++) {
        const a = ((i + (k % 2) / 2 + jitter(0.1)) * tau) / count;
        // Leave the leaf bed open where the porch has its own ridge.
        const [tipY, tipR] = shell2(min(1.15, s0 + span * 0.92));
        if (sin(a) > 0 && abs(RX * tipR * cos(a)) < (1.9 - tipY) * 1.39) continue;
        const tint = pick(leaves),
          tone = range(0.86, 1.12),
          dry = abs(sin(k * 12.9 + i * 78.2 + cx * 7.1) * 437.58) % 1 < 0.07;
        // New thatch at the crown, deeper blue-green on the damp skirt.
        const reed = mix(tint, 0x106257, 0.68 * (k / (courses - 1)) ** 1.6);
        const base = mix(reed, 0x163e39, 0.66);
        const tip = dry ? color(0xe7b955) : mix(reed, 0xf2ef86, 0.42 - 0.041 * k);
        const raise = range(0.028, 0.062),
          skew = jitter(0.05);
        const first = next();
        for (const [t, wv] of [
          [0, 0.72],
          [0.34, 1],
          [0.66, 0.93],
          [0.88, 0.58],
          [1, 0.1],
        ]) {
          const c = base.clone().lerp(tip, t ** 1.32);
          for (const side of [-1, -0.52, 0, 0.52, 1]) {
            const e = abs(side);
            const sag = raise * (t * 1.25 - 0.2) + 0.031 * (1 - e * e) - (e > 0.9 ? 0.012 : 0);
            point(
              ...on(a + side * wide * wv + skew * t, s0 + span * t - (e > 0.9 ? 0.014 : 0), sag),
              c,
              tone * (e === 0 ? 1.31 : e > 0.9 ? 0.61 : side < 0 ? 0.86 : 1.04),
            );
          }
        }
        for (let q = 0; q < 4; q++)
          for (let j = 0; j < 4; j++) {
            const v = first + q * 5 + j;
            quad(v, v + 1, v + 6, v + 5);
          }
      }
    }
    // Roped collar and the family's glass float at the peak.
    turn(
      cx,
      2.63,
      cz,
      [
        [0.25, -0.05, 0x4c6b30],
        [0.23, 0.02, 0x7ea243],
        [0.15, 0.07, 0x5d7d36],
        [0.105, 0.09, 0xb07a42],
        [0.12, 0.15, hemp],
        [0.1, 0.17, twine],
        [0.12, 0.2, hemp],
        [0.1, 0.23, twine],
        [0.13, 0.27, hemp],
        [0.19, 0.31, 0xd99b4d],
        [0.13, 0.33, 0x8a5537],
      ],
      11,
    );
  }
  // Two workshops carry their trade up to the ridge. Both pieces socket
  // into the existing collar, behind the netted float and clear of the line.
  function shellCrest(x, z) {
    const n = 36,
      start = next();
    // A fluted fan tipped back towards the sky, with a rolled porcelain rim.
    const bands = [
      [0.09, 0xaf4038],
      [0.32, 0xe25243],
      [0.67, 0xff8865],
      [0.93, 0xffb17a],
      [0.96, 0xffedc3],
      [1, 0xffd89d],
      [0.99, 0xd46b53],
    ];
    bands.forEach(([r, c], j) => {
      for (let i = 0; i <= n; i++) {
        const a = (i / n - 0.5) * 2.62,
          fold = sin((i * PI) / 4) ** 2;
        const v = r * (0.73 + 0.073 * fold);
        const depth = 0.083 * r * fold - 0.09 * sin(PI * r) - (j === 6 ? 0.047 : 0);
        point(
          x + v * sin(a),
          2.91 + 0.69 * v * cos(a) + depth * 0.72,
          z - 0.055 - 0.72 * v * cos(a) + depth * 0.69,
          c,
          0.64 + 0.45 * fold,
        );
        const k = start + j * (n + 1) + i;
        if (i && j) quad(k - n - 2, k - n - 1, k, k - 1);
      }
    });
  }

  function glassCrest(x, z) {
    // A pair of blown breakers. The longer curl sweeps over the globe.
    for (const side of [-1, 1]) {
      const path = [],
        n = side < 0 ? 25 : 16;
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          a = t * (side < 0 ? 4.05 : 3.36);
        const r = (0.42 - 0.31 * t ** 3) * (side < 0 ? 1 : 0.79);
        path.push([
          x + side * (0.14 + r * sin(a)),
          2.93 + 0.79 * (0.42 - r * cos(a)),
          z - 0.04 - 0.61 * (0.42 - r * cos(a)),
        ]);
      }
      tube(
        path,
        (t) => 0.038 + 0.088 * sin(PI * t) ** 2,
        (i, t) => mix(0x174e80, 0x18c1bd, smooth(t, 0.05, 0.63)).lerp(color(0xb3fff2), smooth(t, 0.64, 0.94)),
        9,
      );
      const [u, y, v] = path[n];
      float(u, y, v, 0.069, glazes.glass, false);
      tube(
        path.map(([u, y, v], i) => {
          const d = 0.034 + 0.087 * sin((PI * i) / n) ** 2;
          return [u, y + 0.61 * d, v + 0.79 * d];
        }),
        0.014,
        shell,
        5,
      );
    }
  }
  function hut(r) {
    const [x, front] = r.door,
      z = front - 0.55;
    const glaze = glazes[r.trade];
    const looks = {
      nets: [[0x8cae4a, 0x769e48, 0xa9bd58, 0x6f9a57], 0x1f7f77],
      glass: [[0x57ac85, 0x319986, 0x85c785, 0x559d77], 0x2376ad],
      shells: [[0xa3b74c, 0xbcc55d, 0x8ea54a, 0xc9b95a], 0xd9533f],
      smoke: [[0x6f9d58, 0x86ad55, 0x5a8c57, 0x9db660], 0x6458b8],
      kelp: [[0x93bd45, 0xb1cd52, 0x7cad48, 0xa0c55c], 0xd99426],
    };
    const [leaves, dye] = looks[r.trade];
    const ring = [
      [0.64, 0.95],
      [1.3, 0.44],
      [1.3, -0.5],
      [0.64, -0.98],
      [-0.64, -0.98],
      [-1.3, -0.5],
      [-1.3, 0.44],
      [-0.64, 0.95],
    ].map(([u, v]) => [x + u, z + v]);
    const amber = [0xe2a14c, 0xd38f42, 0xeab35d, 0xc98140];
    at(x, z);
    // Stone-coloured mud sill, raised out of the splash.
    {
      const k = next();
      for (const [g, y, c] of [
        [1.09, 0.02, 0x6d4031],
        [1.08, 0.13, 0x9b6040],
        [1.03, 0.165, 0xc98d55],
        [0.9, 0.17, 0xb1764a],
      ])
        for (const [a, b] of ring) point(x + (a - x) * g, y, z + (b - z) * g, c);
      for (let j = 0; j < 3; j++) join(k + j * 8 + 8, k + j * 8, 8);
    }
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % 8],
        len = hypot(b[0] - a[0], b[1] - a[1]);
      const ux = (b[0] - a[0]) / len,
        uz = (b[1] - a[1]) / len;
      const nx = -uz * -1,
        nz = -ux;
      // Outward normal, whatever the winding.
      const flip = nx * (a[0] + b[0] - 2 * x) + nz * (a[1] + b[1] - 2 * z) < 0 ? -1 : 1;
      const q = (t, y, o) => [a[0] + ux * t + nx * flip * o, y, a[1] + uz * t + nz * flip * o];
      // A bevelled block in wall coordinates.
      const block = (t0, t1, y0, y1, o0, o1, c, e = 0.018) => {
        const f = [
          [t0 + e, y0 + e],
          [t1 - e, y0 + e],
          [t1 - e, y1 - e],
          [t0 + e, y1 - e],
        ];
        const g = [
          [t0, y0],
          [t1, y0],
          [t1, y1],
          [t0, y1],
        ];
        const k = next();
        for (const [t, y] of f) point(...q(t, y, o1), c, 1.05);
        quad(k, k + 1, k + 2, k + 3);
        g.forEach((p, j) => {
          const h = (j + 1) % 4,
            s = next(),
            light = [0.6, 0.85, 1.12, 0.92][j];
          point(...q(...p, o1 - e), c, light);
          point(...q(...g[h], o1 - e), c, light);
          point(...q(...f[h], o1), c, light);
          point(...q(...f[j], o1), c, light);
          quad(s, s + 1, s + 2, s + 3);
          const m = next();
          point(...q(...p, o0), c, light * 0.74);
          point(...q(...g[h], o0), c, light * 0.74);
          point(...q(...g[h], o1 - e), c, light * 0.9);
          point(...q(...p, o1 - e), c, light * 0.9);
          quad(m, m + 1, m + 2, m + 3);
        });
      };
      culm([a[0], 0.1, a[1]], [a[0], 1.56, a[1]], 0.078, 0xb06a3c, 8);
      for (const y of [0.33, 1.2])
        for (const h of [0, 0.035])
          tube(
            Array.from({ length: 9 }, (_, j) => [
              a[0] + 0.088 * cos((j * tau) / 9),
              y + h,
              a[1] + 0.088 * sin((j * tau) / 9),
            ]),
            0.019,
            h ? hemp : twine,
            4,
            true,
          );
      const doorway = i === 7,
        window = i === 0 || i === 6;
      const k = next();
      for (const [t, y] of [
        [0, 0.1],
        [len, 0.1],
        [len, 1.58],
        [0, 1.58],
      ])
        point(...q(t, y, -0.03), 0x6a3b2c);
      quad(k, k + 1, k + 2, k + 3);
      // Reed cladding, alternately polished and rough.
      const reeds = Math.round((len - 0.1) / 0.092);
      for (let j = 0; j < reeds; j++) {
        const t = 0.05 + ((len - 0.1) * (j + 0.5)) / reeds,
          mid = abs(t - len / 2);
        if (doorway && mid < 0.41) continue;
        const parts =
          window && mid < 0.25
            ? [
                [0.13, 0.6],
                [1.19, 1.5],
              ]
            : [[0.13, 1.5]];
        for (const [y0, y1] of parts) {
          const c = pick(amber),
            row = next();
          const ys = [
            y0,
            ...[0.42, 0.77, 1.07, 1.33]
              .map((y) => y + 0.035 * sin(j * 2.4))
              .filter((y) => y > y0 + 0.06 && y < y1 - 0.06)
              .flatMap((y) => [y - 0.02, y, y + 0.02]),
            y1,
          ];
          ys.forEach((y, m) => {
            const node = m % 3 === 2 && m < ys.length - 1;
            const low = 0.72 + 0.28 * smooth(y, 0.1, 0.5),
              high = 1 - 0.45 * smooth(y, 1.12, 1.5);
            for (const [o, h, l] of [
              [-0.044, -0.012, 0.62],
              [0, 0.03, 1.08],
              [0.044, -0.012, 0.74],
            ])
              point(...q(t + o, y, h + (node ? 0.007 : 0)), c, l * low * high * (node ? 0.66 : 1));
          });
          for (let m = 1; m < ys.length; m++)
            for (let e = 0; e < 2; e++) {
              const v = row + m * 3 + e;
              quad(v - 3, v - 2, v + 1, v);
            }
        }
      }
      if (!doorway)
        for (const y of [0.21, 1.31])
          culm(q(-0.03, y, 0.05), q(len + 0.03, y, 0.05), 0.036, y < 1 ? 0x9b5a39 : 0xd89a4d, 6);
      if (window) {
        const m = len / 2;
        block(m - 0.29, m + 0.29, 0.57, 1.22, -0.02, 0.045, 0x7a4632);
        // Sea-glass panes, with the lamp inside catching the lower edge.
        for (let j = 0; j < 2; j++)
          for (let h = 0; h < 2; h++) {
            const t = m - 0.23 + j * 0.24,
              y = 0.63 + h * 0.27;
            const s = next();
            const warm = mix(glaze[2], 0xffe9a5, 0.45),
              cool = mix(glaze[1], 0xb5fff2, 0.38);
            for (const [u, v, c] of [
              [0, 0, warm],
              [0.215, 0, warm],
              [0.215, 0.245, cool],
              [0, 0.245, mix(cool, milk, 0.55)],
            ])
              point(...q(t + u, y + v, 0.052), h ? c : mix(c, warm, 0.4), 1.08);
            quad(s, s + 1, s + 2, s + 3);
          }
        block(m - 0.335, m + 0.335, 0.52, 0.585, 0, 0.15, 0xdda052);
        for (const [t, y] of [[m, 0]]) block(t - 0.017, t + 0.017, 0.6, 1.19, 0.03, 0.073, 0x8f5638, 0.008);
        block(m - 0.25, m + 0.25, 0.87, 0.9, 0.03, 0.07, 0x8f5638, 0.008);
        // Propped shutter of dyed matting.
        const s = next();
        for (let j = 0; j <= 8; j++)
          for (const [y, o, l] of [
            [1.265, 0.07, 0.8],
            [1.21, 0.2, 1],
            [1.13, 0.33, 1.13],
          ])
            point(
              ...q(m - 0.33 + j * 0.0825, y, o + 0.006 * (j % 2)),
              j % 4 === 0 ? shell : dye,
              l * (j % 2 ? 0.9 : 1.05),
            );
        for (let j = 1; j <= 8; j++)
          for (let e = 0; e < 2; e++) {
            const v = s + j * 3 + e;
            quad(v - 3, v - 2, v + 1, v);
          }
        culm(q(m - 0.35, 1.13, 0.335), q(m + 0.35, 1.13, 0.335), 0.021, 0xeebc65, 5);
        for (const e of [-0.3, 0.3])
          stem(q(m + e, 0.6, 0.12), q(m + e, 1.13, 0.325), 0.012, 0.012, 0x8b5135, 0xb47547, 4);
      }
      if (doorway) {
        const m = len / 2;
        block(m - 0.44, m - 0.33, 0.12, 1.28, -0.02, 0.11, 0xb76c3c);
        block(m + 0.33, m + 0.44, 0.12, 1.28, -0.02, 0.11, 0xb76c3c);
        block(m - 0.5, m + 0.5, 1.22, 1.33, -0.02, 0.14, 0xd48a47);
        block(m - 0.56, m + 0.56, 1.33, 1.52, -0.02, 0.3, 0xb87545);
        for (let j = 0; j < 5; j++)
          block(
            m - 0.325 + j * 0.13,
            m - 0.2 + j * 0.13,
            0.15,
            1.215,
            -0.01,
            0.045 + 0.008 * (j % 2),
            [0x8a4b32, 0x9a5938, 0x7f4630, 0xa05f3a, 0x8c4e34][j],
            0.014,
          );
        for (const y of [0.36, 1.06]) culm(q(m - 0.32, y, 0.066), q(m + 0.32, y, 0.066), 0.029, 0xf0bd61, 6);
        // Porthole and a rope pull.
        const c = q(m, 0.76, 0.075);
        const face = c[2];
        for (const [rad, tint, o] of [
          [0.155, 0xf2c36a, 0.012],
          [0.12, 0x7a4632, 0.02],
        ]) {
          const s = next();
          for (let j = 0; j < 16; j++)
            point(c[0] - rad * cos((j * tau) / 16), c[1] + rad * sin((j * tau) / 16), face + o, tint);
          cap(s, 16, point(c[0], c[1], face + o, tint));
        }
        const s = next();
        for (let j = 0; j < 16; j++)
          point(
            c[0] - 0.105 * cos((j * tau) / 16),
            c[1] + 0.105 * sin((j * tau) / 16),
            face + 0.024,
            mix(glaze[1], glaze[2], smooth(sin((j * tau) / 16 - 0.5), -0.6, 1)),
          );
        cap(s, 16, point(c[0] + 0.02, c[1] + 0.03, face + 0.034, 0xfff3c4, 1.1));
        tube(
          Array.from({ length: 9 }, (_, j) => [
            x + 0.235 + 0.035 * cos((j * tau) / 9),
            0.68 + 0.06 * sin((j * tau) / 9),
            face + 0.035,
          ]),
          0.012,
          hemp,
          4,
          true,
        );
      }
    });
    roof(x, z, leaves);
    if (r.trade === "shells") shellCrest(x, z);
    if (r.trade === "glass") glassCrest(x, z);
    float(x, 3.13, z, 0.225, glaze);
    porch(x, z + 0.95, leaves, dye, glaze);
    // Woven welcome mat, flat enough to walk over.
    {
      const k = next(),
        mz = front + 0.69;
      for (const [w, d, c] of [
        [0.46, 0.2, 0xd9b877],
        [0.41, 0.17, dye],
        [0.34, 0.13, dye],
        [0.29, 0.1, shell],
        [0.12, 0.035, dye],
      ])
        for (let j = 0; j < 20; j++) {
          const t = (j * tau) / 20,
            u = abs(cos(t)) ** 0.5 * Math.sign(cos(t)),
            v = abs(sin(t)) ** 0.5 * Math.sign(sin(t));
          point(x + w * u, 0.043, mz + d * v, c, j % 2 ? 0.94 : 1.05);
        }
      for (let j = 0; j < 4; j++) join(k + 20 * j, k + 20 * j + 20, 20);
      cap(k + 80, 20, point(x, 0.044, mz, dye));
    }
    craft(r, x, front, dye, glaze);
  }
  // Gabled porch. Its leaves run crosswise into the main crown.
  function porch(x, z, leaves, dye, glaze) {
    const top = 1.99,
      eave = 1.45,
      half = 0.75,
      back = z - 0.56,
      fore = z + 0.44;
    const pt = (side, t, v, lift = 0) => {
      const bow = 0.07 * sin(PI * t);
      return [x + side * (half * t + lift * 0.6), lerp(top, eave, t) + bow + lift * 0.75, v];
    };
    at(x, z);
    for (const side of [-1, 1]) {
      const k = next();
      for (const v of [back, fore - 0.04])
        for (let i = 0; i < 4; i++) point(...pt(side, i / 3, v, -0.03), 0x33482d);
      for (let i = 0; i < 3; i++) quad(k + i, k + i + 1, k + i + 5, k + i + 4);
      for (let row = 3; row >= 0; row--)
        for (let j = 0; j < 6; j++) {
          const v0 = lerp(back + 0.05, fore - 0.07, (j + (row % 2 ? 0.5 : 0)) / 5.4);
          const t0 = row * 0.235 - 0.03,
            w = 0.118,
            tint = pick(leaves);
          const base = mix(tint, 0x33522c, 0.5),
            tip = mix(tint, 0xeef29a, 0.36);
          const s = next();
          for (const [t, wide] of [
            [0, 0.75],
            [0.4, 1],
            [0.76, 0.82],
            [1, 0.12],
          ])
            for (const e of [-1, 0, 1])
              point(
                ...pt(side, max(0, t0 + 0.38 * t), v0 + e * w * wide, 0.012 + 0.045 * t + (e ? 0 : 0.02)),
                base.clone().lerp(tip, t),
                e ? 0.84 + 0.12 * e : 1.15,
              );
          for (let q = 0; q < 3; q++)
            for (let e = 0; e < 2; e++) {
              const a = s + 3 * q + e;
              if (side > 0) quad(a, a + 1, a + 4, a + 3);
              else quad(a, a + 3, a + 4, a + 1);
            }
        }
      // Barge canes cross above the ridge.
      culm(
        [x + side * 0.87, 1.385, fore + 0.015],
        [x - side * 0.17, 2.19, fore + 0.015 + side * 0.02],
        0.041,
        0xe9ac50,
        7,
      );
      // Slim corner posts share the solid doorstep, inset from the lane.
      culm([x + side * 0.57, 0.03, z + 0.055], [x + side * 0.57, 1.54, z + 0.1], 0.042, 0xc98042, 7);
      stem(
        [x + side * 0.57, 1.24, z + 0.08],
        [x + side * 0.6, 1.5, fore - 0.02],
        0.025,
        0.025,
        0x9a5938,
        0xb87545,
        5,
      );
    }
    culm([x, 2.0, back], [x, 2.0, fore + 0.09], 0.05, 0xd8964a, 7);
    const k = next();
    for (const [u, y, c] of [
      [-0.66, 1.47, 0xc7833f],
      [0.66, 1.47, 0xc7833f],
      [0, 1.97, 0xf0bb65],
    ])
      point(x + u, y, fore - 0.045, c);
    tri(k, k + 1, k + 2);
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) * 0.135,
        h = 0.5 * (1 - abs(u) / 0.67);
      stem([x + u, 1.46, fore - 0.02], [x + u, 1.45 + h, fore - 0.02], 0.036, 0.031, 0xc98542, 0xefb95f, 5);
    }
    culm([x - 0.72, 1.445, fore - 0.02], [x + 0.72, 1.445, fore - 0.02], 0.037, 0xb76c3c, 7);
    for (const [r, c, o] of [
      [0.142, 0x7a4632, 0.012],
      [0.121, 0xffcf78, 0.026],
    ]) {
      const s = next();
      for (let j = 0; j < 18; j++)
        point(x - r * cos((j * tau) / 18), 1.655 + r * sin((j * tau) / 18), fore + o, c);
      cap(s, 18, point(x, 1.655, fore + o, c));
    }
    const s = next();
    for (let j = 0; j < 18; j++)
      point(
        x - 0.096 * cos((j * tau) / 18),
        1.655 + 0.096 * sin((j * tau) / 18),
        fore + 0.031,
        mix(glaze[0], glaze[1], smooth(sin((j * tau) / 18), -0.9, 0.5)),
      );
    cap(s, 18, point(x + 0.025, 1.69, fore + 0.046, glaze[2], 1.1));
    lashKnot(x, 2.03, fore + 0.02);
  }
  function lashKnot(x, y, z) {
    for (const a of [-0.7, 0.7])
      for (let k = -1; k <= 1; k++)
        tube(
          Array.from({ length: 8 }, (_, i) => {
            const t = (i * tau) / 8,
              u = 0.08 * cos(t),
              s = k * 0.031;
            return [x + cos(a) * s - sin(a) * u, y + sin(a) * s + cos(a) * u, z + 0.078 * sin(t)];
          }),
          0.015,
          k ? twine : hemp,
          4,
          true,
        );
  }

  // ---- The five trades ----------------------------------------------
  function basket(x, z, r, h, c = 0xd79a4b) {
    const dark = mix(c, 0x7b4430, 0.5),
      rows = [[r * 0.74, 0, dark, 0.1]];
    for (let j = 1; j <= 7; j++)
      rows.push([r * (0.76 + 0.27 * sin((j / 7) * 2.1)), (h * j) / 7 - 0.02, j % 2 ? c : dark, 0.15]);
    rows.push(
      [r * 1.09, h, pith],
      [r * 1.05, h + 0.03, c],
      [r * 0.88, h + 0.02, c],
      [r * 0.82, h - 0.05, 0x54322b],
    );
    turn(x, 0.02, z, rows, 14);
  }
  function fish(x, y, z, len, dir, c, belly = 0xfff0c9) {
    // Body axis in dir, thickness across it, a forked tail at the far end.
    const d = V(...dir).normalize(),
      up = abs(d.y) > 0.7 ? V(1, 0, 0) : V(0, 1, 0);
    up.addScaledVector(d, -up.dot(d)).normalize();
    const side = up.clone().cross(d),
      k = next(),
      n = 6;
    const rows = [
      [0, 0.02],
      [0.1, 0.1],
      [0.3, 0.165],
      [0.52, 0.14],
      [0.74, 0.055],
      [0.8, 0.045],
    ];
    rows.forEach(([t, w], i) => {
      for (let j = 0; j < n; j++) {
        const a = (j * tau) / n,
          u = w * len * cos(a),
          v = w * 0.55 * len * sin(a),
          s = t * len;
        point(
          x + d.x * s + up.x * u + side.x * v,
          y + d.y * s + up.y * u + side.y * v,
          z + d.z * s + up.z * u + side.z * v,
          cos(a) < -0.3 ? belly : c,
          i === 1 ? 0.82 : 1.05,
        );
      }
      if (i) join(k + (i - 1) * n, k + i * n, n);
    });
    const o = next();
    for (const [t, w] of [
      [0.78, 0],
      [1.02, 0.15],
      [0.92, 0],
      [1.02, -0.15],
    ])
      point(
        x + d.x * t * len + up.x * w * len,
        y + d.y * t * len + up.y * w * len,
        z + d.z * t * len + up.z * w * len,
        c,
        0.85,
      );
    tri(o, o + 1, o + 2);
    tri(o, o + 2, o + 3);
    for (const v of [-1, 1]) {
      const e = [
        x + d.x * 0.11 * len + up.x * 0.035 * len + side.x * v * 0.057 * len,
        y + d.y * 0.11 * len + up.y * 0.035 * len + side.y * v * 0.057 * len,
        z + d.z * 0.11 * len + up.z * 0.035 * len + side.z * v * 0.057 * len,
      ];
      turn(
        e[0],
        e[1] - 0.008,
        e[2],
        [
          [0.011, 0, 0x263044],
          [0.009, 0.014, 0x263044],
        ],
        5,
      );
    }
  }
  const catches = [0xf08a4c, 0x5ca9c4, 0xe9b04b, 0xd9695a, 0x86b9b2];
  function hungFish(a, b, sag, n, size = 0.24) {
    const at = hang(a, b, sag, 0.013);
    for (let i = 0; i < n; i++) {
      const [x, y, z] = at((i + 0.7) / (n + 0.4));
      stem([x, y, z], [x, y - 0.05, z], 0.006, 0.006, hemp, hemp, 4);
      fish(x, y - 0.04, z, size * range(0.86, 1.12), [jitter(0.09), -1, jitter(0.06)], pick(catches));
    }
  }
  function fishNet(origin, u, v, cols, rows, sag, tint, bow = 0.05) {
    // Diamond mesh, u and v being its two edge vectors.
    const P = (i, j) => {
      const s = i / cols,
        t = j / rows;
      const drop = sag * 4 * s * (1 - s) * (0.3 + 0.7 * t),
        out = bow * sin(PI * t) * sin(PI * s);
      return [
        origin[0] + u[0] * s + v[0] * t + out * -u[2],
        origin[1] + u[1] * s + v[1] * t - drop,
        origin[2] + u[2] * s + v[2] * t + out * u[0],
      ];
    };
    const w = 0.0075;
    const cord = (a, b) => {
      const k = next(),
        [x, y, z] = a,
        [p, q, r] = b;
      point(x, y - w, z, tint, 0.8);
      point(x + w, y + w, z + w, tint, 1.1);
      point(p + w, q + w, r + w, tint, 1.1);
      point(p, q - w, r, tint, 0.8);
      quad(k, k + 1, k + 2, k + 3);
    };
    for (let j = 0; j < rows; j++)
      for (let i = j % 2; i <= cols; i += 2) {
        if (i > 0) cord(P(i, j), P(i - 1, j + 1));
        if (i < cols) cord(P(i, j), P(i + 1, j + 1));
      }
    tube(
      Array.from({ length: cols + 1 }, (_, i) => P(i, 0)),
      0.017,
      hemp,
      4,
    );
    tube(
      Array.from({ length: cols + 1 }, (_, i) => P(i, rows)),
      0.013,
      tint,
      4,
    );
    return P;
  }
  function scallop(x, y, z, r, a, c) {
    const k = next(),
      n = 9;
    const foot = point(x - 0.4 * r * sin(a), y + 0.012, z - 0.4 * r * cos(a), mix(c, 0xa04a42, 0.4));
    for (let i = 0; i <= n; i++) {
      const t = a + (i / n - 0.5) * 2.7,
        q = r * (i % 2 ? 0.93 : 1.03);
      point(
        x + 0.55 * q * sin(t),
        y + 0.075 * (r / 0.13) * (i % 2 ? 0.8 : 1),
        z + 0.55 * q * cos(t),
        c,
        i % 2 ? 0.8 : 1.14,
      );
      point(x + q * sin(t), y + 0.013, z + q * cos(t), i % 2 ? c : shell, i % 2 ? 0.86 : 1.1);
      const m = k + 1 + 2 * i;
      if (i) {
        tri(foot, m - 2, m);
        quad(m - 2, m - 1, m + 1, m);
      }
    }
  }
  function lantern(x, z, h, glaze) {
    at(x, z);
    culm([x, -0.13, z], [x + 0.015, h, z], 0.058, 0xb06a3c, 8);
    for (const y of [0.16, 0.2, 0.24, h - 0.1, h - 0.06])
      tube(
        Array.from({ length: 9 }, (_, j) => [
          x + 0.068 * cos((j * tau) / 9),
          y,
          z + 0.068 * sin((j * tau) / 9),
        ]),
        0.02,
        (y * 100) % 8 < 4 ? hemp : twine,
        4,
        true,
      );
    turn(
      x + 0.015,
      h,
      z,
      [
        [0.1, -0.005, 0x8b5135],
        [0.115, 0.02, 0xd9994c],
        [0.08, 0.035, 0x8b5135],
        [0.1, 0.06, mix(glaze[1], 0xffd27a, 0.55)],
        [0.125, 0.13, 0xffe7a0],
        [0.115, 0.2, mix(glaze[2], 0xfff1b5, 0.5)],
        [0.075, 0.245, glaze[1]],
        [0.145, 0.25, 0x5f7f37],
        [0.13, 0.275, 0x93ad4a],
        [0.055, 0.345, 0x7d9c42],
        [0.03, 0.37, hemp],
      ],
      10,
    );
    for (let j = 0; j < 4; j++) {
      const a = (j * PI) / 2 + 0.6,
        p = (r, y) => [x + 0.015 + r * cos(a), h + y, z + r * sin(a)];
      tube([p(0.105, 0.04), p(0.14, 0.13), p(0.125, 0.21), p(0.1, 0.255)], 0.011, 0x7a4632, 4);
    }
  }
  function craft(r, x, front, dye, glaze) {
    const L = x - 1.17,
      R = x + 1.17,
      z = front + 0.2;
    at(x, front);
    if (r.trade === "nets") {
      coil(R, 0.03, z - 0.02, 0.19, 5);
      float(R + 0.02, 0.29, z - 0.03, 0.125, glaze);
      basket(L, z, 0.2, 0.27);
      for (let i = 0; i < 5; i++)
        float(
          L + 0.1 * cos(i * 1.26),
          0.33 + 0.03 * (i % 2),
          z + 0.1 * sin(i * 1.26),
          0.067,
          pick(Object.values(glazes)),
          false,
        );
      fishNet([x + 1.4, 1.34, front - 0.95], [0, 0, 0.82], [0.03, -1.02, 0.02], 10, 11, 0.06, 0x2c9a90, 0.07);
    } else if (r.trade === "glass") {
      // A stepped stand of finished floats, sorted from sea to sky.
      const c = [glazes.glass, glazes.nets, glazes.kelp, glazes.shells, glazes.smoke];
      for (const s of [L, R]) {
        for (const [y, w, d] of [
          [0.13, 0.23, 0.1],
          [0.33, 0.19, -0.03],
        ])
          culm([s - w, y, z + d], [s + w, y, z + d], 0.04, 0xc98042, 6);
        for (const e of [-0.17, 0.17])
          stem([s + e, 0.03, z + 0.12], [s + e, 0.39, z - 0.08], 0.025, 0.025, 0x8b5135, 0xb87545, 5);
        for (let i = 0; i < 3; i++)
          float(s - 0.145 + i * 0.145, 0.235, z + 0.1, 0.067, c[(i + (s > x ? 2 : 0)) % 5], false);
        for (let i = 0; i < 2; i++)
          float(s - 0.08 + i * 0.16, 0.45, z - 0.03, 0.083, c[(i + (s > x ? 0 : 3)) % 5]);
      }
    } else if (r.trade === "shells") {
      basket(L, z, 0.21, 0.24, 0xe2ab5e);
      for (let i = 0; i < 11; i++)
        scallop(
          L + (i < 8 ? 0.125 : 0.045) * cos(i * 0.8),
          0.225 + 0.009 * i,
          z + (i < 8 ? 0.125 : 0.045) * sin(i * 0.8),
          0.1,
          i * 1.7,
          pick([0xff9c7d, 0xffd08d, 0xf26d61, 0xffc1ab]),
        );
      turn(
        R,
        0.02,
        z,
        [
          [0.12, 0, 0x7d3e34],
          [0.2, 0.1, 0xc75f42],
          [0.215, 0.2, 0xe07a4e],
          [0.16, 0.32, 0xd96b48],
          [0.1, 0.37, 0x9b4636],
          [0.125, 0.42, 0xf2a86a],
          [0.09, 0.42, 0x4b2c2b],
          [0.08, 0.34, 0x3a2224],
        ],
        13,
      );
      for (let j = 0; j < 9; j++)
        turn(
          R + 0.214 * cos((j * tau) / 9),
          0.19,
          z + 0.214 * sin((j * tau) / 9),
          [
            [0.021, 0, shell],
            [0.01, 0.026, shell],
          ],
          5,
        );
      star(R - 0.02, 0.045, z + 0.29, 0.1);
    } else if (r.trade === "smoke") {
      // Smoking jar. Two rows of the morning catch hang beside the door.
      turn(
        L,
        0.02,
        z,
        [
          [0.13, 0, 0x4d3d4a],
          [0.2, 0.11, 0x7a5f74],
          [0.2, 0.24, 0x9c7c8e],
          [0.15, 0.33, 0x7a5f74],
          [0.17, 0.36, 0xc9a7a4],
          [0.13, 0.37, 0x3f2c38],
          [0.11, 0.33, 0xf0733d],
        ],
        13,
      );
      for (let j = 0; j < 3; j++)
        stem(
          [L - 0.16, 0.4 + 0.001 * j, z - 0.08 + j * 0.08],
          [L + 0.16, 0.4, z - 0.08 + j * 0.08],
          0.011,
          0.011,
          0x7a4632,
          0x7a4632,
          4,
        );
      for (let j = 0; j < 3; j++)
        fish(L - 0.11 + j * 0.09, 0.425, z - 0.1, 0.23, [0.1, 0, 1], pick([0xd9883f, 0xc9713b]), 0xf0b867);
      basket(R, z, 0.2, 0.22);
      for (let i = 0; i < 5; i++)
        fish(
          R + jitter(0.06),
          0.24 + i * 0.018,
          z - 0.11 + jitter(0.03),
          0.22,
          [jitter(0.7), 0.12, 1],
          pick(catches),
        );
    } else {
      // Kelp dries in long ribbons, then goes into jars by the door.
      for (const [s, h] of [
        [L, 0.36],
        [R, 0.28],
      ]) {
        turn(
          s,
          0.02,
          z,
          [
            [0.12, 0, 0x2c5f5c],
            [0.185, 0.08, 0x3f8b7d],
            [0.2, h * 0.6, 0x57ab93],
            [0.13, h, 0x3f8b7d],
            [0.15, h + 0.04, 0xa9dcb7],
            [0.1, h + 0.04, 0x1d4140],
          ],
          13,
        );
        for (let i = 0; i < 7; i++)
          leaf(
            s,
            h,
            z,
            i * 0.9 + s,
            range(0.17, 0.28),
            range(0.12, 0.3),
            range(0.05, 0.12),
            0.042,
            0x2f6b31,
            pick([0xb7cf3f, 0x8eb83a]),
            false,
          );
      }
    }
    // Below the eaves on each side of the porch.
    const low = front + 0.5,
      y = 1.37;
    for (const side of [-1, 1]) {
      const a = [x + side * 0.66, y, front + 0.52],
        b = [x + side * 1.44, y - 0.02, front + 0.06];
      if (r.trade === "smoke" || (r.trade === "nets" && side > 0)) hungFish(a, b, 0.06, 4, 0.235);
      else {
        const p = hang(a, b, 0.07, 0.011);
        for (let i = 1; i < 5; i++) {
          const [u, v, w] = p(i / 5);
          if (r.trade === "kelp") {
            for (const e of [-1, 1])
              leaf(
                u,
                v,
                w,
                e * 0.5,
                0.05,
                -range(0.27, 0.4),
                0.03,
                0.045,
                0x4d7a2c,
                pick([0xa9b83a, 0xd3b145]),
                false,
              );
          } else {
            const l = 0.08 + 0.05 * (i % 2);
            stem([u, v, w], [u, v - l, w], 0.006, 0.006, hemp, hemp, 4);
            if (r.trade === "shells")
              scallop(u, v - l - 0.07, w, 0.06, 0.1, pick([0xff9c7d, 0xffd08d, 0xffc1ab]));
            else
              turn(
                u,
                v - l - 0.11,
                w,
                [
                  [0.008, 0, glaze[1]],
                  [0.035, 0.045, pick([glaze[2], 0xffc98a, 0x9bf0c4])],
                  [0.022, 0.09, glaze[1]],
                  [0.008, 0.115, hemp],
                ],
                5,
              );
          }
        }
      }
    }
    // Crown-to-stern line with small tumbled-glass drops.
    const px = r.x0 - 0.3 + (r.x0 < 1 ? 0.04 : 0),
      pz = r.z - r.d + 0.22;
    at(px, pz);
    culm([px, -0.13, pz], [px - 0.03, 2.34, pz], 0.06, 0xc98042, 8);
    float(px - 0.03, 2.44, pz, 0.1, glaze);
    const line = hang([px - 0.03, 2.27, pz], [x - 0.16, 2.86, front - 0.55], 0.3, 0.013, hemp, 14);
    for (let i = 1; i < 9; i++) {
      const [u, v, w] = line(i / 9.4),
        c = pick([dye, 0xffc85e, 0x74dccb, 0xff8a63, shell]);
      const k = next();
      point(u - 0.075, v - 0.008, w, c, 1.1);
      point(u + 0.075, v + 0.008, w, c, 1.02);
      point(u + 0.02, v - 0.19, w + 0.035, c, 0.84);
      point(u, v - 0.06, w + 0.035, c, 1.2);
      tri(k, k + 3, k + 1);
      tri(k, k + 2, k + 3);
      tri(k + 1, k + 3, k + 2);
    }
  }
  function dressRaft(r, i) {
    const glaze = glazes[r.trade],
      z = r.z + r.d - 0.12;
    // On the rail line, just outside the corner footing.
    lantern(r.x - r.w + 0.035, z - 0.1, 0.5, glaze);
    if (r.x1 < width - 1) lantern(r.x + r.w - 0.035, z - 0.1, 0.5, glaze);
    const s = r.step[0] < r.x ? 1 : -1;
    const x = r.step[0] + s * range(1.02, 1.18);
    at(x, z);
    coil(x, 0.03, z - 0.015, 0.125, 3);
  }

  // Plank board with a little leaf roof, facing the landing.
  function townSign(x, z) {
    at(x, z);
    for (const side of [-1, 1]) {
      culm([x + side * 0.4, 0.02, z], [x + side * 0.4, 1.06, z], 0.055, 0xb06a3c, 8);
      for (const y of [0.28, 0.32, 0.84])
        tube(
          Array.from({ length: 9 }, (_, j) => [
            x + side * 0.4 + 0.064 * cos((j * tau) / 9),
            y,
            z + 0.064 * sin((j * tau) / 9),
          ]),
          0.017,
          hemp,
          4,
          true,
        );
      for (let j = 0; j < 6; j++)
        leaf(
          x + (j - 2.5) * 0.17,
          1.15,
          z,
          (side * PI) / 2,
          0.27,
          -0.13,
          0.035,
          0.1,
          0x54783a,
          pick([0xa9bd58, 0xbccb60, 0x8cae4a]),
          false,
        );
    }
    culm([x - 0.52, 1.16, z], [x + 0.52, 1.16, z], 0.04, 0xe9ac50, 7);
    for (let j = 0; j < 4; j++)
      culm(
        [x - 0.37, 0.4 + j * 0.135, z + 0.012],
        [x + 0.37, 0.4 + j * 0.135, z + 0.012],
        0.069,
        j % 2 ? 0xf6cb6c : 0xeab35d,
        8,
      );
    // Inlaid raft, wave and sun, cut from shell and sea glass.
    const disc = (u, y, r, c) => {
      const s = next();
      for (let j = 0; j < 14; j++)
        point(x + u - r * cos((j * tau) / 14), y + r * sin((j * tau) / 14), z + 0.087, c);
      cap(s, 14, point(x + u, y, z + 0.094, c, 1.1));
    };
    disc(0.17, 0.73, 0.075, 0xff7a4d);
    disc(-0.13, 0.7, 0.1, 0x5f9f63);
    for (const [y, c] of [
      [0.56, 0x1f8fae],
      [0.47, 0x4fd1cc],
    ])
      tube(
        Array.from({ length: 15 }, (_, j) => [x - 0.3 + j * 0.043, y + 0.024 * sin(j * 1.25), z + 0.09]),
        0.02,
        c,
        5,
      );
    tube(
      [
        [x - 0.26, 0.635, z + 0.09],
        [x - 0.13, 0.625, z + 0.094],
        [x, 0.635, z + 0.09],
      ],
      0.022,
      0x7a4632,
      5,
    );
    float(x + 0.52, 0.1, z + 0.05, 0.1, glazes.nets);
  }

  // ---- Reefs and shore works ----------------------------------------
  const pond = { x0: 5, x1: 9, z0: 31, z1: 32 },
    beach = { x0: 10, x1: 14, z0: 31, z1: 32 };
  const within = (r, x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
  function rocks() {
    const used = new Uint8Array(width * height);
    for (let z = 31; z < 33; z++) for (let x = 5; x < 15; x++) used[x + z * width] = 1;
    const free = (x, z) => zone(x, z) === ROCK && !used[x + z * width];
    function place(x, z, w, d, dark) {
      for (let j = z; j < z + d; j++) for (let i = x; i < x + w; i++) used[i + j * width] = 1;
      const u = x + w * 0.5 - 0.5,
        v = z + d * 0.5 - 0.5;
      at(u, v);
      const north = v < 9,
        wide = min(w, d) > 1;
      const rear = north ? 1 - smooth(v, 1.5, 7) : smooth(v, 33, 38);
      const height = dark
        ? range(0.86, 1.16)
        : north
          ? lerp(range(0.62, 1.28), range(2.3, 4.1), rear)
          : lerp(range(0.36, 0.68), range(0.72, 1.32), rear);
      const c = dark ? pick([basalt, umber]) : pick([umber, chalk, umber, north ? chalk : basalt]);
      const rx = w * range(0.43, 0.505),
        rz = d * range(0.42, 0.495);
      const h = height * (wide || rear > 0.4 ? 1 : 0.84);
      const slide = -rx * range(0.03, 0.2);
      crag(u, v, rx, rz, h, c, slide);
      const cut = random() < 0.5 ? -1 : 1;
      crag(u + cut * w * 0.294, v + 0.16 * d, w * 0.22, d * 0.29, h * range(0.45, 0.92), c, -0.061);
      if (wide && random() < 0.7)
        crag(u - cut * w * 0.28, v - 0.15 * d, w * 0.235, d * 0.292, h * range(0.71, 1.19), c, -0.098);
      for (let j = 0; j < (wide ? 5 : 2); j++) {
        const a = range(-0.41, 3.65),
          r = range(0.09, 0.21) * (wide ? 1.31 : 1);
        pebble(
          u + 0.87 * rx * cos(a),
          0.068,
          v + 0.92 * rz * sin(a),
          r,
          range(0.14, 0.33),
          pick([c[2], c[3], c[4], 0x56836a]),
        );
      }
      if (wide && random() < 0.42) {
        const a = range(0.57, 2.55),
          px = u + rx * cos(a),
          pz = v + rz * sin(a);
        if (pz < 9 || pz > 30) coral(px, 0.086, pz, range(0.33, 0.62));
      }
      const top = h - 0.038,
        choice = random();
      if (wide && (rear > 0.15 || choice < 0.66)) {
        turf(u + slide, top, v, min(1.13, rx));
        if (choice < 0.52) garden(u + slide, top + 0.051, v, range(0.52, 0.98), random() < 0.68);
        else garden(u + slide + 0.24 * rx, top, v + 0.21 * rz, range(0.32, 0.58), random() < 0.3);
      } else if (wide) {
        loft(
          u + slide,
          top - 0.036,
          v,
          0.426 * rx,
          0.316 * rz,
          0.086,
          [
            [0, 1.14, 0x41586a],
            [0.82, 1.06, 0x70847b],
            [1, 0.94, 0xb5ba89],
            [0.68, 0.81, 0x115764],
            [0.69, 0.64, 0x4dcaba],
          ],
          11,
          0.07,
          0.16,
        );
        if (random() < 0.5) star(u + slide + 0.075, top + 0.028, v, 0.2);
      } else if (choice < 0.5) turf(u + slide, top, v, 0.6);
    }
    for (let z = 0; z < height - 1; ++z)
      for (let x = 0; x < width - 1; ++x)
        if (tile(x, z) === 0x175 && free(x, z) && free(x + 1, z + 1)) place(x, z, 2, 2, true);
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        if (!free(x, z)) continue;
        let w = 1,
          d = 1;
        const length = random() < 0.55 ? 3 : 4;
        while (w < length && free(x + w, z)) w++;
        while (d < 3 && Array.from({ length: w }, (_, i) => free(x + i, z + d)).every(Boolean)) d++;
        place(x, z, w, d, false);
      }
  }
  function needle(x, z, radius, h, lean, far = false) {
    at(x, z);
    const vein = far ? 0xb2d8dc : 0xffe8af,
      base = far ? 0x1d6fb5 : 0x8a7460;
    const rings = [
      [0, 1, base],
      [0.21, 0.91, far ? 0x5e8890 : 0xa08672],
      [0.32, 0.74, 0x9f8a80],
      [0.34, 0.87, 0x765f61],
      [0.54, 0.66, 0xc59973],
      [0.58, 0.62, vein],
      [0.605, 0.66, 0x987868],
      [0.69, 0.56, 0xe4c391],
      [0.74, 0.58, vein],
      [0.835, 0.37, 0xf9dbaa],
      [0.93, 0.34, 0xf7d7a3],
      [0.97, 0.29, 0xffedc6],
      [1, 0.155, 0xfffae1],
    ];
    if (far) for (const r of rings) r[2] = mix(r[2], 0x76abce, 0.38);
    loft(x, -0.18, z, radius, radius * 0.82, h, rings, 9, -0.31, 0.21, lean);
    for (const side of [-1, 1]) {
      const r = radius * range(0.36, 0.55);
      loft(
        x + radius * side * 0.68,
        -0.13,
        z + r * 0.46,
        r,
        r,
        h * range(0.58, 0.89),
        rings,
        6,
        jitter(0.5),
        0.18,
        lean * 0.64,
      );
    }
  }
  function coastline() {
    for (const [x, z, r, h] of [
      [4, -6, 2.8, 6.9],
      [13, -4, 2.1, 5.8],
      [17.4, -8, 2.7, 7.6],
      [9, -10, 3, 8.2],
      [6, 46, 2, 3.4],
      [15, 47, 1.7, 3],
    ])
      needle(x, z, r, h, -h * 0.21, true);
    for (const [x, z, r, h] of [
      [2.2, 2.6, 1.3, 5.2],
      [6.9, 1.4, 1.5, 6],
      [10.1, 3.1, 1.05, 4.5],
      [14, 2, 1.36, 5.4],
      [17.5, 1.5, 1.1, 4.7],
    ])
      needle(x, z, r, h, -r * 0.59);
    for (const [x, z, h] of [
      [0.6, 5.2, 3.2],
      [4.45, 4.6, 3.7],
      [5.8, 6.2, 2.9],
      [12.1, 5.4, 3.5],
      [15.6, 4.6, 3.1],
      [18.3, 3.9, 3.6],
    ]) {
      at(x, z);
      palm(x, 0.3, z, h, range(-0.79, -0.34));
    }
  }
  // A walled tidal pool uses only blocked shore cells. Its low weir keeps
  // the catch visible without intruding on the channel to the north.
  function fishery() {
    const z = pond.z0 - 0.36,
      x0 = pond.x0 - 0.42,
      x1 = pond.x1 + 0.42;
    for (const [a, b] of [
      [
        [x0, z],
        [x1, z],
      ],
      [
        [x0, z],
        [x0, 32.5],
      ],
      [
        [x1, z],
        [x1, 32.5],
      ],
    ]) {
      const len = hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.round(len / 0.15);
      for (let i = 0; i <= n; i++) {
        const x = lerp(a[0], b[0], i / n),
          w = lerp(a[1], b[1], i / n),
          post = i % 6 === 0;
        at(x, w);
        culm(
          [x, -0.1, w],
          [x + jitter(0.015), post ? 0.46 : 0.24 + jitter(0.035), w],
          post ? 0.056 : 0.038,
          post ? 0xa95f3c : pick(canes),
          6,
        );
        if (post) lash(x, w, 1, 0, 0.15, 0.068, 0.068);
      }
      at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      for (const y of [0.09, 0.19]) {
        const along = Array.from({ length: n * 2 + 1 }, (_, i) => {
          const t = i / (2 * n),
            s = 0.046 * cos((i * PI) / 2 + y * 30);
          return [
            lerp(a[0], b[0], t) + (a[0] === b[0] ? s : 0),
            y,
            lerp(a[1], b[1], t) + (a[1] === b[1] ? s : 0),
          ];
        });
        tube(along, 0.018, (i) => (i % 3 ? 0xd9a14e : twine), 4);
      }
    }
    // Slow school just under the surface, all following the incoming tide.
    for (let i = 0; i < 17; i++) {
      const t = i * 2.4,
        r = 0.28 + i * 0.098;
      const x = 7 + r * 1.12 * cos(t),
        v = 31.52 + r * 0.43 * sin(t);
      at(x, v);
      fish(
        x,
        0.052,
        v,
        range(0.27, 0.41),
        [-sin(t), 0, 0.55 * cos(t)],
        pick([0xff7b3f, 0xffa64d, 0xf15f4c, 0xffe0a0]),
      );
    }
    for (let i = 0; i < 9; i++) {
      const x = x0 + 0.45 + i * 0.6;
      at(x, z);
      float(x, 0.05, z + 0.17, 0.068, pick(Object.values(glazes)), false);
    }
  }
  function outrigger(x, z, yaw) {
    // Local +u is the bow. Hull lies on two rollers with its float inland.
    const c = cos(yaw),
      s = sin(yaw),
      P = (u, y, v) => [x + u * c - v * s, y, z + u * s + v * c];
    at(x, z);
    for (const u of [-0.72, 0.67]) culm(P(u, 0.33, -0.34), P(u, 0.33, 0.42), 0.058, 0x9a5938);
    const n = 15,
      sections = [];
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * 2 - 1,
        fat = max(0.03, 1 - abs(t) ** 2.6),
        lift = 0.23 * abs(t) ** 3.2;
      const row = next();
      const profile = [
        [-1, 0.3],
        [-1.06, 0.24],
        [-0.86, 0.1],
        [-0.42, 0.01],
        [0, -0.02],
        [0.42, 0.01],
        [0.86, 0.1],
        [1.06, 0.24],
        [1, 0.3],
        [0.82, 0.28],
        [0.55, 0.1],
        [0, 0.06],
        [-0.55, 0.1],
        [-0.82, 0.28],
      ];
      profile.forEach(([v, y], j) =>
        point(
          ...P(t * 1.52, 0.4 + y + lift * (j < 9 ? 1 : 0.9), v * 0.235 * fat),
          j === 0 || j === 8
            ? 0xffd987
            : j > 8
              ? 0x9c603d
              : y > 0.2
                ? 0x2c9a90
                : y > 0.05
                  ? 0xf0e0b4
                  : 0xc4573d,
          j > 8 ? 0.8 : 1,
        ),
      );
      sections.push(row);
      if (i) join(sections[i - 1], row, profile.length);
    }
    for (const u of [-0.5, 0.08, 0.55]) {
      const k = next();
      for (const [a, v] of [
        [-0.075, -0.21],
        [0.075, -0.21],
        [0.075, 0.21],
        [-0.075, 0.21],
      ])
        point(...P(u + a, 0.665, v), 0xe5ac5d);
      quad(k, k + 3, k + 2, k + 1);
    }
    for (const u of [-0.55, 0.5])
      tube(
        [
          [u, 0.72, 0.24],
          [u, 0.8, -0.05],
          [u, 0.79, -0.4],
          [u, 0.68, -0.62],
          [u, 0.5, -0.7],
        ].map((a) => P(...a)),
        0.03,
        0xd8964a,
        6,
      );
    culm(P(-1.02, 0.46, -0.71), P(1.05, 0.5, -0.71), 0.062, 0xe9ac50, 8);
    for (const u of [-0.55, 0.5]) lash(...[P(u, 0, -0.71)[0], P(u, 0, -0.71)[2]], -s, c, 0.48, 0.078, 0.08);
    // Paddle laid across the seats.
    stem(P(-0.75, 0.7, 0.05), P(0.55, 0.71, -0.06), 0.02, 0.02, 0x7a4632, 0xb87545, 6);
    const k = next();
    for (const [u, v] of [
      [0.52, -0.09],
      [0.68, -0.14],
      [0.92, -0.11],
      [0.98, -0.07],
      [0.9, -0.03],
      [0.66, 0.01],
      [0.52, -0.03],
    ])
      point(...P(u, 0.72, v), u > 0.85 ? shell : 0xf05c42);
    cap(k, 7, point(...P(0.74, 0.735, -0.065), 0xf57a4c));
    const eye = P(1.17, 0.7, 0.185);
    float(...eye, 0.045, glazes.nets, false);
  }
  function shoreWorks() {
    const u = 12.2,
      v = 31.65;
    at(u, v);
    // Broad worn landing, stepped enough to keep the hull out of the surf.
    crag(u, v, 2.42, 0.98, 0.34, [0x24576a, 0x507574, 0xad8271, 0xe2b684, 0xffe0a8], -0.02, -0.034, 0);
    for (let j = 0; j < 13; j++) {
      const a = range(-0.1, 3.2);
      pebble(
        u + 2.3 * cos(a),
        0.05,
        v + 0.92 * sin(a),
        range(0.08, 0.2),
        range(0.12, 0.26),
        pick([0xad8271, 0xe2b684, 0x798688, 0xffe6b6]),
      );
    }
    outrigger(11.35, 31.5, 0.1);
    // Drying rack, with the day's catch shining between split-cane rails.
    at(14, 31.8);
    for (const x of [13.13, 14.18]) {
      culm([x - 0.02, 0.2, 32.02], [x + 0.02, 1.42, 31.74], 0.043, 0xb06a3c, 7);
      culm([x + 0.02, 0.2, 31.5], [x - 0.02, 1.42, 31.8], 0.043, 0xb06a3c, 7);
      lash(x, 31.77, 1, 0, 1.33, 0.06, 0.07);
    }
    culm([12.92, 1.37, 31.77], [14.4, 1.37, 31.77], 0.042, 0xe9ac50, 7);
    culm([13.08, 0.8, 31.66], [14.24, 0.8, 31.66], 0.03, 0xe9ac50, 7);
    hungFish([13.12, 1.34, 31.78], [14.18, 1.34, 31.78], 0.015, 5, 0.3);
    hungFish([13.12, 0.79, 31.64], [14.18, 0.79, 31.64], 0.01, 4, 0.24);
    basket(13.36, 32.3, 0.17, 0.42);
    fish(13.33, 0.47, 32.23, 0.23, [0.5, 0.3, 0.7], catches[0]);
    // The near shore is also Pacifidlog's store of spare cane.
    at(3.7, 31.9);
    for (let i = 0; i < 9; i++) {
      const row = i < 4 ? 0 : i < 7 ? 1 : 2,
        k = i - [0, 4, 7][row];
      culm(
        [2.85 + jitter(0.06), 0.52 + row * 0.125, 31.62 + (k + row / 2) * 0.148],
        [4.55 + jitter(0.12), 0.52 + row * 0.125, 31.62 + (k + row / 2) * 0.148],
        0.073,
        pick(canes),
        8,
      );
    }
    for (const x of [3.2, 4.15])
      for (const o of [0, 0.045])
        tube(
          Array.from({ length: 13 }, (_, j) => [
            x + o,
            0.62 + 0.24 * sin((j * tau) / 13),
            31.86 + 0.35 * cos((j * tau) / 13),
          ]),
          0.02,
          hemp,
          4,
          true,
        );
  }

  // ---- Compose ------------------------------------------------------
  rocks();
  coastline();
  shoreWorks();
  fishery();
  rafts.forEach((r, i) => {
    raft(r);
    if (r.door) hut(r);
    dressRaft(r, i);
  });
  spans.forEach(span);
  brush.house(8, 15, "center");
  townSign(7, 16);

  // The sea replaces the default meadow, including beneath every raft.
  brush.terrain = () => {};
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, i, kind } of patches.values()) {
    if (!i.length) continue;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geometry.setIndex(i);
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, material);
    mesh.userData.fieldMaterial = kind;
    root.add(mesh);
  }
}
