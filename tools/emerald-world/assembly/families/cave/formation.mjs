// The crown spans adjacent cells. Only exposed edges need a bedding profile.
const { sin, cos, min, max, abs, PI, exp } = Math;
const sides = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];
const sat = (v) => min(1, max(0, v));
const noise = (x, z) => {
  const n = sin(x * 41.21 + z * 79.73) * 37215.19;
  return n - Math.floor(n);
};
const mix = (a, b, t) => a + (b - a) * t;
const p = (x, y, z, c, k = 1) => [x, y, z, k, c];
const lerp = (a, b, t, c, k) => p(mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t), c, k);

export function formation(reading, tiles, palette, batch, weather, water) {
  const { width, height, cells, id, layout } = reading;
  const artisan = id === "24.99" || id === "24.100";
  const ice = reading.border[0].key === "Cave/897";
  const get = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? tiles[x + z * width] : undefined);
  const gates = [];
  tiles.forEach((t, i) => {
    const c = cells[i];
    t.wet = !t.y && (water(c) || c.behavior === 23 || (c.behavior === 12 && c.key.startsWith("General/")));
    t.shallow = c.behavior === 23;
    t.jump = !t.y && c.behavior === 50;
    if (t.steps) gates.push([i % width, Math.floor(i / width)]);
  });
  const sea = tiles.some((t) => t.wet);
  const [shale, body, edge] = artisan
    ? [0x5b3836, 0xb35939, 0xe69b59]
    : ice
      ? [0x364969, 0x517d95, 0x83babb]
      : sea
        ? [0x293853, 0x56636c, 0xa68664]
        : [0x48313a, 0x925441, 0xc18254];
  const sand = artisan ? 0xd99b5b : sea ? 0xc4a371 : 0xc58d60;
  const moss = sea ? 0x409378 : 0x789043;
  const phase = layout * 0.41;
  // Keep the directional wash on the sand and the thresholds. The stone
  // picks up a softer, broader reflection of the same light.
  function light(c, x, y, z, stone = false) {
    const a = x - 0.52 * y + 0.47 * z + 0.26 * sin(2 * z + x);
    let warm = 0;
    for (const [u, v] of gates) {
      if (abs(x - u) < 3 && abs(z - v) < 3) warm = max(warm, exp(-0.64 * ((u - x) ** 2 + (v - z) ** 2)));
    }
    if (stone) {
      const wash = 0.35 * sin(0.63 * a + phase) + 0.25 * cos(z * 0.68 - x * 0.32);
      c.r *= 0.93 + 0.8 * wash + 0.42 * warm;
      c.g *= 0.95 + 0.59 * wash + 0.31 * warm;
      c.b *= 1 + 0.24 * wash + 0.1 * warm;
      c.r += 0.014;
      c.g += 0.023;
      c.b += 0.053;
      return;
    }
    const broad = 0.5 + 0.26 * sin(0.94 * a + phase) + 0.24 * cos(z * 0.86 - x * 0.37);
    const beam = broad * broad * (0.85 + 0.55 * max(0, cos(a * 3.3 + phase)));
    c.r *= 0.43 + 1.24 * beam + 0.94 * warm;
    c.g *= 0.57 + 0.92 * beam + 0.59 * warm;
    c.b *= 0.91 + 0.57 * beam + 0.18 * warm;
    const cold = 0.024 + 0.035 * (1 - broad);
    c.r += cold * 0.46;
    c.g += cold * 0.69;
    c.b += cold * 1.56;
  }
  const ground = batch("Cave bed", 1, light),
    rock = batch("Strata", 0, (c, x, y, z) => light(c, x, y, z, true)),
    steps = batch("Treads", 0, light);
  const { strip, facet } = rock;
  const rnd = weather(0x73aa + layout);
  const crown = artisan ? 0xb47151 : ice ? 0x77959d : sea ? 0x857b70 : 0xa26a50;
  const fold = (x, z) => 0.58 * sin(0.82 * x + 0.49 * z + phase) + 0.42 * cos(0.91 * z - 0.37 * x);
  const corners = new Map();
  function corner(x, z) {
    const key = x + z * (width + 1);
    if (corners.has(key)) return corners.get(key);
    const near = [get(x - 1, z - 1), get(x - 1, z), get(x, z), get(x, z - 1)];
    const solid = near.map((t) => Number(!!t?.y));
    const [a, b, c, d] = solid,
      n = a + b + c + d;
    const locked = near.some((t) => t?.steps);
    const u = x - 0.5,
      v = z - 0.5;
    const drift = locked ? 0 : 0.105;
    const X = u + drift * sin(x * 4.31 + z * 8.58),
      Z = v + drift * cos(z * 3.58 - x * 6.83);
    const h = max(...near.map((t) => t?.y || 0));
    const wet = near.filter((t) => t?.wet);
    const shade = n === 1 ? 0.51 : n ? 0.24 + 0.13 * (1 - h) : wet.length ? 0.79 : 0.95;
    const floor = p(X, 0, Z, sand, shade);
    const wave = sin(3.3 * X + 2.1 * Z) + cos(1.51 * X - 2.7 * Z);
    const pool = p(
      X,
      -0.065,
      Z,
      wet.length + n < 4 || wet.some((t) => t.shallow) ? 0x52bcb1 : 0x197e93,
      (0.86 + 0.21 * wave) * (n ? 0.44 : 1),
    );
    // Draw the shore inward at convex bends.
    if (!locked && !n && wet.length % 2) {
      const [a, b, c, d] = near.map((t) => Number(!!t?.wet));
      floor[0] = pool[0] = X - 0.233 * (c + d - a - b);
      floor[2] = pool[2] = Z - 0.233 * (b + c - a - d);
    }
    const swell = fold(u, v);
    // Cut across outside corners and let the stone fill inside bends.
    const R = locked ? 0.08 : n === 1 ? 0.29 + 0.045 * swell : n === 3 ? -0.134 : 0.084 + 0.059 * swell;
    const dx = (a + b - c - d) * R,
      dz = (a + d - b - c) * R;
    // Ease the near bank down so it never masks the path behind it.
    const front = b + c > 0 && (near[0]?.y === 0 || near[3]?.y === 0);
    const H =
      (h < 0.45 ? h : (front ? 0.46 : 1.06) * (0.69 + 0.62 * h)) *
      (1 + 0.19 * swell + 0.047 * sin(1.63 * u - 1.28 * v));
    const roll = locked || n !== 2 ? 0 : 0.093 * sin(1.43 * u + 0.93 * v + phase);
    const top = p(X - dx + (dx ? roll : 0), H, Z - dz + (dz ? roll : 0), crown, 1 + 0.19 * swell);
    if (near.includes(undefined)) {
      top[3] = 0.09;
      top[4] = 0x253451;
    } else if (n === 4) {
      let open = 0;
      for (let j = -2; j <= 1; j++) for (let i = -2; i <= 1; i++) if (get(x + i, z + j)?.y === 0) open++;
      // Small freestanding masses still catch reflected light in the middle.
      if (!open) {
        let nearby = 0;
        for (let j = -3; j <= 2; j++) for (let i = -3; i <= 2; i++) if (get(x + i, z + j)?.y === 0) nearby++;
        open = min(2, nearby * 0.14);
      }
      top[3] = 0.1 + 0.13 * min(5, open);
      top[4] = open ? body : 0x344262;
    }
    const q = { floor, pool, top, dx, dz };
    corners.set(key, q);
    return q;
  }
  // A broad shoulder over one recessed seam. Shared sections carry the
  // same fold through bends and along the full length of a shelf.
  function section(q) {
    if (q.profile) return q.profile;
    const {
      floor: [x, , z],
      top,
      dx,
      dz,
    } = q;
    const f = fold(x, z);
    const seam = 0.4 + 0.073 * f + 0.041 * sin(1.86 * x + 0.92 * z);
    const knot = (t, d, c, k) => p(x - dx * d, top[1] * t, z - dz * d, c, k);
    return (q.profile = [
      p(x, -0.087, z, shale, 0.29),
      knot(0.15, -0.18, body, 0.75),
      knot(seam - 0.035, 0.22, shale, 0.76),
      knot(seam + 0.018, -0.13, body, 0.89),
      knot(seam + 0.065, -0.24, ice ? 0x98cacc : sea ? 0x91b6aa : edge, 0.82 + 0.18 * f),
      knot(seam + 0.11, 0.03, body, 0.83),
      knot(0.73 + 0.06 * f, -0.12, body, 0.98),
      knot(0.89 + 0.03 * f, 0.29, crown, 1.18),
      top,
    ]);
  }
  function exposure(A, B, dx, dz, passage) {
    const a = section(A),
      b = section(B);
    for (let i = 0; i < a.length - 1; i++) strip(a[i], b[i], b[i + 1], a[i + 1]);
    if (
      !passage &&
      !ice &&
      dz > 0 &&
      a[6][1] > 0.62 &&
      b[6][1] > 0.62 &&
      noise(a[6][0] + phase, a[6][2]) < (artisan ? 0.025 : 0.09)
    ) {
      const [x, y, z] = lerp(a[6], b[6], 0.47);
      hanging(x, y, z, dx, dz, 0.81);
    }
  }

  function stone(x, y, z, w, h, d, base, cap, lean = 0, needle = false) {
    const n = needle || w < 0.26 ? 5 : 7;
    const angle = rnd() * PI;
    const shape = Array.from({ length: n }, (_, i) => {
      const a = angle - ((i + 0.28 * rnd()) * 2 * PI) / n;
      return [cos(a) * (0.83 + 0.24 * rnd()), sin(a) * (0.82 + 0.25 * rnd()), rnd()];
    });
    let last;
    const profile = [
      [0, 1, base, 0.36],
      [needle ? 0.77 : 0.69, 0.88, base, 1.15],
      [1, needle ? 0.12 : 0.62, cap, 1.16],
    ];
    if (w >= 0.26) profile.splice(1, 0, [0.24, 1, base, 0.84]);
    for (const [t, s, c, k] of profile) {
      const row = shape.map(([u, v, r]) =>
        p(
          x + w * s * u + lean * t,
          y + h * (t + 0.14 * t * (r - 0.5)),
          z + d * s * v,
          c,
          k * (0.74 + 0.49 * r),
        ),
      );
      if (last)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          strip(last[i], last[j], row[j], row[i]);
        }
      last = row;
    }
    for (let i = 1; i < n - 1; i++) strip(last[0], last[i], last[i + 1]);
  }
  function garden(x, y, z, s) {
    stone(x, y - 0.13 * s, z, 0.33 * s, 0.2 * s, 0.24 * s, 0x375739, moss);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        u = x + s * 0.16 * cos(a),
        v = z + s * 0.12 * sin(a);
      const l = (0.13 + 0.21 * rnd()) * s,
        w = l * 0.24;
      const mid = p(u + 0.49 * l * cos(a), y + l * 0.66, v + 0.49 * l * sin(a), moss, 1.42);
      const root = p(u, y, v, 0x294734, 0.64);
      const tip = p(
        u + l * cos(a),
        y + l * (0.54 + 0.51 * rnd()),
        v + l * sin(a),
        i % 3 ? 0xa6bd48 : 0x65b58a,
        1.25,
      );
      for (const sign of [-1, 1]) {
        const side = p(
          mid[0] - sign * w * sin(a),
          mid[1] - 0.036 * s,
          mid[2] + sign * w * cos(a),
          moss,
          sign > 0 ? 0.83 : 1.2,
        );
        if (sign > 0) strip(side, tip, mid, root);
        else strip(mid, tip, side, root);
      }
    }
  }
  // Small ledges carry the damp growth. The trailing stems descend
  // from the projection of the shelf, away from the path center.
  function hanging(x, y, z, dx, dz, s) {
    const X = x + dx * 0.04,
      Z = z + dz * 0.04;
    for (let i = -1; i <= 1; i++) {
      const d = i * s * 0.16,
        r = s * (0.11 + 0.11 * rnd());
      stone(X + dz * d, y - r * 0.48, Z - dx * d, r * 1.28, r, r, 0x355434, moss);
    }
    for (let j = 0; j < 2; j++) {
      let u = X + dx * 0.13 * s + dz * (j - 0.5) * 0.24 * s,
        v = Z + dz * 0.13 * s - dx * (j - 0.5) * 0.24 * s;
      let h = y;
      const n = 3 + Math.floor(rnd() * 5);
      for (let i = 0; i < n && h > 0.17; i++) {
        const d = (rnd() - 0.5) * 0.095,
          a = u + d * dz,
          b = v - d * dx;
        const l = 0.086 * s,
          r = (i % 2 ? 1 : -1) * s * (0.076 + 0.061 * rnd());
        facet(
          0x577538,
          [
            [u - 0.012, h, v],
            [a - 0.008, h - l, b],
            [a + 0.013, h - l, b],
            [u + 0.011, h, v],
          ],
          0.94,
        );
        const tip = [a + r, h - l * 1.45, b + 0.043],
          mid = [u + 0.38 * r, h - 0.54 * l, v + 0.06];
        facet(0xb7cb54, [[u, h, v], mid, tip], 0.91);
        facet(0x608437, [mid, [a, h - l, b], tip], 1.08);
        u = a;
        v = b;
        h -= l;
      }
    }
  }
  // Continue the last band of solid rock beyond the camera. Reuse the
  // boundary vertices so the distant ground cannot show through the rim.
  const enclosed = !reading.connections.length && reading.border[0].key.startsWith("Cave/");
  function continuation(rim, neighbors, layer) {
    const outer = ({ top: [x, y, z] }, dx, dz) =>
      p(x + 8 * dx, dz < 0 ? 3 : 0.5, z + dz * (dz < 0 ? 16 : 8), 0x253451, 0.075);
    const lip = (q) => (layer === "top" ? q.top : p(...q[layer].slice(0, 3), 0x253451, 0.14));
    for (let i = 0; i < 4; i++) {
      if (neighbors[i]) continue;
      const [dx, dz] = sides[i],
        next = (i + 1) % 4;
      const a = rim[i],
        b = rim[next];
      const left = outer(a, dx, dz),
        right = outer(b, dx, dz);
      strip(lip(a), left, right, lip(b));
      if (!neighbors[next]) {
        const [u, v] = sides[next];
        strip(lip(b), right, outer(b, dx + u, dz + v), outer(b, u, v));
      }
      // A descending threshold can reach the border between two walls.
      // Close both ends of the exposed section against the receding sill.
      if (layer !== "top") {
        const close = (q, end, flip) => {
          const row = section(q).map(([x, y, z]) => p(x, y, z, 0x253451, 0.12));
          for (let j = 1; j < row.length; j++) {
            if (flip) strip(end, row[j], row[j - 1]);
            else strip(end, row[j - 1], row[j]);
          }
        };
        if (neighbors[(i + 3) % 4]?.y) close(a, left, true);
        if (neighbors[next]?.y) close(b, right, false);
      }
    }
  }
  function roof(x, z, t, rim, neighbors) {
    const open = neighbors.filter((q) => q?.y === 0).length;
    if (open === 4) {
      const bed = neighbors.every((n) => n.wet) ? "pool" : "floor";
      if (neighbors.every((n) => !n.wet)) beach(x, z, t, rim, neighbors);
      else ground.strip(...rim.map((q) => q[bed]));
      for (let i = 0; i < 4; i++) {
        if (bed === "floor" && neighbors[i].wet) {
          const a = rim[i],
            b = rim[(i + 1) % 4];
          strip(a.pool, b.pool, b.floor, a.floor);
        }
      }
      const h = min(0.92, t.y * (1.26 + 0.55 * rnd()));
      stone(x, -0.085, z, 0.52, h, 0.48, shale, edge, 0.07);
      stone(x - 0.23, 0.01, z + 0.21, 0.28, 0.46 * h, 0.22, body, edge);
      if (!ice && rnd() < 0.18) garden(x + 0.22, 0.08, z + 0.29, 0.77);
      return;
    }
    for (let i = 0; i < 4; i++) {
      const a = rim[i],
        b = rim[(i + 1) % 4];
      if (!neighbors[i]) {
        if (enclosed) continue;
        const foot = (q) => p(q.floor[0], -0.09, q.floor[2], 0x1b2237, 0.28);
        strip(foot(a), foot(b), b.top, a.top);
      } else if (!neighbors[i].y) exposure(a, b, ...sides[i], neighbors[i].steps);
    }
    const [a, b, c, d] = rim.map((q) => q.top);
    // Run the diagonal along the gentler slope at turns.
    if (abs(a[1] - c[1]) < abs(b[1] - d[1])) strip(a, b, c, d);
    else strip(b, c, d, a);
    if (!open || neighbors[3]?.y === 0 || neighbors.some((t) => t?.steps)) return;

    // Keep outcrops in the high parts of a fold, away from passages.
    const rise = fold(x, z);
    if (rise < 0.41 || t.y < 0.45 || noise(z, x + phase) > 0.57) return;
    const h = (a[1] + b[1] + c[1] + d[1]) * 0.25;
    const H = h + 0.16 + 0.29 * rise;
    stone(x, h * 0.54, z, 0.37 + 0.21 * rise, H - h * 0.54, 0.37 + 0.09 * rise, body, crown, 0.09);
    const chance = noise(x + phase, z);
    const rarity = ice ? 0 : (artisan ? 0.06 : sea ? 0.19 : 0.09) * (0.5 + noise(layout, 1));
    if (chance < rarity) {
      for (const side of [-1, 1]) {
        stone(
          x + side * 0.09,
          H - 0.16,
          z,
          0.098,
          side < 0 ? 0.35 : 0.45,
          0.11,
          artisan || sea ? 0x497e81 : 0x966449,
          artisan || sea ? 0x8ebebb : edge,
          side * 0.08,
          true,
        );
      }
    } else if (!ice && chance > 0.78) garden(x, H - 0.05, z, 0.78);
  }

  // Worn sand, wafer-thin shale chips, and sediment sorted by slope.
  function flake(x, z, r, c, k) {
    const v = z + r * (rnd() - 0.5);
    const a = p(x - r, 0.004, z, c, k * 0.69),
      b = p(x - r * rnd() * 0.73, 0.005, v + r * (0.42 + 0.44 * rnd()), c, k * 0.71);
    const d = p(x + r, 0.005, v, c, k),
      e = p(x + r * (rnd() - 0.34), 0.006, z - r * (0.36 + 0.42 * rnd()), c, k * 1.18);
    const m = p(x, 0.009, z, c, k * 1.19);
    ground.strip(a, b, m, e);
    ground.strip(d, e, m, b);
  }
  const field = new Map();
  function beach(x, z, t, rim, neighbors) {
    const wet = t.wet;
    const touch = neighbors.filter((q) => q?.y).length;
    const color = t.color === palette[0] ? sand : t.color === palette[1] ? 0xe2b477 : t.color;
    const middle = p(x, wet ? -0.065 : 0, z, color, 1);
    const layer = wet ? "pool" : "floor";
    const depth = wet && rim.map((q) => Number(q.pool[4] === 0x52bcb1));
    // Sample a continuous wash inside the path. Edge points are shared
    // across the grid, including at bends with only one exposed corner.
    const grid = [];
    const div = 3;
    for (let j = 0; j <= div; j++)
      for (let i = 0; i <= div; i++) {
        const key = ((z * div + j) * (width * div + 1) + x * div + i) * 2 + Number(wet);
        let v = field.get(key);
        if (!v) {
          const u = i / div + (i % div ? 0.135 * (rnd() - 0.5) : 0);
          const w = j / div + (j % div ? 0.135 * (rnd() - 0.5) : 0);
          const at = (k) =>
            mix(mix(rim[0][layer][k], rim[3][layer][k], u), mix(rim[1][layer][k], rim[2][layer][k], u), w);
          const X = at(0),
            Z = at(2);
          const grain = sin(X * 3 + Z * 8 + 2 * sin(X + Z)) + cos(X * 5.9 - Z * 4.3 + sin(3 * Z));
          let value = at(3),
            hue = color;
          if (wet) {
            const q = mix(mix(depth[0], depth[3], u), mix(depth[1], depth[2], u), w);
            hue = q > 0.72 ? 0x44b8b0 : q > 0.26 ? 0x239ca6 : 0x157790;
            value *= 1 + 0.116 * grain + 0.1 * sin(X * 1.4 + 4 * Z);
          } else {
            value = 1.04 - 0.86 * (1 - sat(value)) ** 2 + 0.047 * grain;
            if (t.steps) value *= 0.3;
          }
          v = p(X, middle[1], Z, hue, value);
          field.set(key, v);
        }
        const n = grid.push(v) - 1;
        if (i && j) ground.strip(grid[n - div - 2], grid[n - 1], v, grid[n - div - 1]);
      }
    for (let i = 0; i < 4; i++) {
      const q = neighbors[i],
        [dx, dz] = sides[i];
      const a = rim[i],
        b = rim[(i + 1) % 4];
      if (wet && q && !q.wet && !q.y) {
        const lip = (v, s, c, k) => p(v.floor[0] - s * dx, -0.028, v.floor[2] - s * dz, c, k);
        const l = lip(a, 0.027, edge, 1.22),
          r = lip(b, 0.027, edge, 1.22);
        strip(a.floor, b.floor, r, l);
        strip(l, r, b.pool, a.pool);
      }
      if (t.steps || t.color === 0x392f3c || !q || !(q.y || q.wet !== wet)) continue;
      const shift = 0.54 * (rnd() - 0.5);
      const foot = lerp(a.floor, b.floor, 0.5 + shift);
      const X = foot[0] - 0.079 * dx,
        Z = foot[2] - 0.079 * dz;
      if (!wet) {
        const count = touch > 1 ? 3 : 1;
        for (let j = 0; j < count; j++) {
          const s = (rnd() - 0.5) * 0.41,
            r = 0.024 + 0.074 * rnd() ** 2;
          flake(
            X + s * dz - dx * rnd() * 0.22,
            Z - s * dx - dz * rnd() * 0.22,
            r,
            j % 3 ? 0xdab17c : 0x815037,
            0.61 + 0.49 * rnd(),
          );
        }
      }
      if (!q.steps && (q.y || (wet && !q.wet)) && rnd() < (wet ? 0.1 : artisan ? 0.12 : 0.22)) {
        const s = 0.072 + 0.21 * rnd();
        stone(X, wet ? -0.095 : -0.023, Z, s, s * 0.84, s * 0.82, shale, wet ? moss : edge);
        if (!ice && !wet && rnd() < 0.34) garden(X, s * 0.51, Z, 0.51);
      }
      if (wet) {
        const l = lerp(a.pool, middle, 0.14),
          r = lerp(b.pool, middle, 0.18);
        const m = lerp(l, r, 0.41);
        for (const v of [l, r, m]) v[1] = -0.056;
        ground.facet(0x94f9df, [l, r, [m[0] - dx * 0.046, -0.056, m[2] - dz * 0.046]], 0.81);
      }
    }
    if (t.steps) return;
    if (t.color === 0x392f3c) {
      // Continue the stair through the down-facing mouth, falling
      // into shadow over the far sill.
      for (let j = 0; j < 4; j++) {
        const v = z - 0.49 + j * 0.208,
          w = 0.31 - 0.035 * j;
        ground.facet(
          0x71574a,
          [
            [x - w, 0.007, v, 0.32],
            [x - w, 0.011, v + 0.17],
            [x + w, 0.011, v + 0.17],
            [x + w, 0.007, v, 0.32],
          ],
          0.74 - 0.145 * j,
        );
      }
      return;
    }
    if (t.jump && !wet) {
      // A worn, broken sill marks a one-way drop without raising the path.
      const lip = (u) => {
        const v = z + 0.09 + 0.091 * sin(3 * u + z) + 0.047 * sin(7 * u - 2 * z);
        const w = 0.12 + 0.135 * noise(u, z);
        return [
          p(u, 0.004, v - 0.073, sand, 0.95),
          p(u, 0.016, v, edge, 1.29),
          p(u, 0.009, v + w * 0.57, body, 0.62),
          p(u, 0.004, v + w, sand, 0.96),
        ];
      };
      let last = lip(x - 0.5);
      for (let j = 1; j <= 4; j++) {
        const row = lip(x - 0.5 + j * 0.25);
        for (let i = 0; i < 3; i++) ground.strip(last[i], last[i + 1], row[i + 1], row[i]);
        last = row;
      }
    }
    if (wet) {
      if (rnd() < 0.53) {
        const X = x + 0.48 * (rnd() - 0.5),
          Z = z + 0.48 * (rnd() - 0.5);
        const w = 0.12 + 0.27 * rnd(),
          c = rnd() < 0.22 ? 0xffedb4 : 0x7ed8db;
        ground.facet(
          c,
          [
            [X - w, -0.055, Z],
            [X, -0.055, Z + 0.022],
            [X + w, -0.055, Z - 0.036],
            [X + 0.04, -0.055, Z - 0.023],
          ],
          0.94,
        );
        const start = 6 * rnd(),
          sweep = 0.35 + 0.21 * rnd();
        if (rnd() < 0.31)
          for (let j = 0; j < 9; j++) {
            const arc = (i, k) => [
              X + w * cos(start + sweep * i) * k,
              -0.055,
              Z + 0.46 * w * sin(start + sweep * i) * k,
            ];
            ground.facet(0x64ced1, [arc(j, 1), arc(j, 0.91), arc(j + 1, 0.91), arc(j + 1, 1)], 0.83);
          }
      }
    } else if (rnd() < 0.78) {
      const a = x + 0.83 * (rnd() - 0.5),
        b = z + 0.83 * (rnd() - 0.5);
      flake(a, b, 0.024 + 0.12 * rnd(), color, 0.83 + 0.29 * rnd());
      if (rnd() < 0.44) flake(a + 0.09, b + 0.06, 0.036, 0xffda96, 0.73);
    }
  }

  // A trail of pigment from the cave's brush-tailed inhabitants. Each
  // pass splits at the dry end into thinner bristle marks and flecks.
  function pigment(x, z, dir, side) {
    const ink = side > 0 ? 0x148875 : 0xc44728;
    function paint(t, w, y) {
      const a = 4.4 * t;
      return [x + side * (0.27 + 0.115 * cos(a) + w), y, z + dir * (0.57 + 0.68 * t + 0.065 * sin(a))];
    }
    for (let i = 0; i < 11; i++) {
      const t = i / 11,
        u = (i + 1) / 11;
      const w = 0.069 * (1 - t) + 0.012 * rnd(),
        r = 0.062 * (1 - u) + 0.013 * rnd();
      const band = (a, b, c, d, h, color) => {
        const points = [paint(t, a, h), paint(u, b, h), paint(u, c, h), paint(t, d, h)];
        ground.facet(color, side * dir > 0 ? points : points.reverse(), 0.82 + 0.22 * rnd());
      };
      band(-w, -r, r, w, 0.009, ink);
      if (i < 8) band(w + 0.008, r + 0.008, r + 0.021, w + 0.022, 0.01, ink);
      if (i < 6) band(-w * 0.6, -r * 0.6, -r * 0.29, -w * 0.29, 0.013, side > 0 ? 0x61b398 : 0xf48a38);
    }
    for (let j = 0; j < 7; j++) {
      const [u, , v] = paint(rnd(), (rnd() - 0.5) * 0.36, 0);
      flake(u, v, 0.017 + 0.033 * rnd(), ink, 1.12);
    }
  }

  function lantern(u, v, h, timber) {
    let last;
    for (const [y, r, c] of [
      [0, 0.079, timber],
      [0.046, 0.119, 0xce8a37],
      [0.071, 0.091, timber],
      [0.12, 0.104, 0xffb631],
      [0.238, 0.099, 0xffea89],
      [0.272, 0.132, 0xffc455],
      [0.301, 0.139, timber],
      [0.37, 0.051, timber],
      [0.394, 0.021, 0xf7bc55],
    ]) {
      const row = Array.from({ length: 8 }, (_, i) =>
        p(u + r * cos((-i * PI) / 4), h + y, v + r * sin((-i * PI) / 4), c, y === 0.238 ? 1.86 : 1.09),
      );
      if (last)
        for (let i = 0; i < 8; i++) {
          const j = (i + 1) % 8;
          strip(last[i], last[j], row[j], row[i]);
        }
      last = row;
    }
    for (const s of [-1, 1]) {
      const x = u + s * 0.069;
      facet(
        timber,
        [
          [x - 0.009, h + 0.061, v + 0.084],
          [x + 0.009, h + 0.061, v + 0.084],
          [x + 0.009, h + 0.276, v + 0.084],
          [x - 0.009, h + 0.276, v + 0.084],
        ],
        1,
      );
    }
  }
  // Recessed stringers and rounded nosings sit on either side of
  // the registered foot plane. Portal arches spring behind the warp.
  function passage(x, z, t) {
    const portal = t.color === 0x392f3c;
    const frame = portal && t.steps > 0 && get(x, z - 1)?.y;
    if (artisan) {
      const dir = get(x, z + 1)?.y === 0 && t.steps > 0 ? 1 : -1;
      const q = get(x, z + dir);
      // Keep the original pigment side independent of the number of rocks.
      const red = id === "24.100" || z === 5 || z === 22 || z === 35;
      if (q && !q.y && !q.steps && !q.wet) pigment(x, z, dir, red ? -1 : 1);
    }
    const timber = artisan ? 0x22796f : 0x76422c;
    for (let i = 0; i < 5; i++) {
      const v = z - 0.49 + i * 0.197,
        w = 0.427 - (portal ? 0.027 * (t.steps > 0 ? 4 - i : i) : 0);
      const row = (s, y, c, k) => [p(x - w, y, v + s, c, k), p(x + w, y, v + s, c, k * 0.94)];
      const [a, b] = row(0, 0.005, 0x59332a, 0.57),
        [c, d] = row(0.133, 0.016, 0xc28243, 1.08);
      const [e, f] = row(0.156, 0.016, 0xf7c679, 1.24),
        [g, h] = row(0.193, 0.005, 0x5b332b, 0.48);
      steps.strip(a, c, d, b);
      steps.strip(c, e, f, d);
      steps.strip(e, g, h, f);
    }
    for (const side of [-1, 1]) {
      const u = x + side * 0.449;
      const beam = (s, y) => [u + s, y, z - 0.49];
      const row = (s, y, c, k) => [p(...beam(s, y), c, k), p(u + s, y * 0.61, z + 0.49, c, k)];
      const [a, b] = row(-0.061, 0, timber, 0.39),
        [c, d] = row(-0.051, 0.104, timber, 1.12);
      const [e, f] = row(0.051, 0.104, timber, 1.21),
        [g, h] = row(0.061, 0, timber, 0.44);
      steps.strip(a, b, d, c);
      steps.strip(c, d, f, e);
      steps.strip(e, f, h, g);
      steps.strip(b, h, f, d);
      for (const s of [-0.38, 0.38]) {
        const v = z + s;
        stone(u, 0, v, 0.082, 0.17, 0.082, timber, 0xe3ae56);
      }
    }
    if (portal || (artisan && !get(x, z - 1)?.steps)) {
      for (const side of [-1, 1]) {
        const u = x + side * 0.447,
          v = z + (frame ? 0.03 : -0.344);
        stone(u, 0, v, 0.102, 0.34, 0.096, timber, 0xd09a4f);
        lantern(u, v, 0.292, timber);
      }
    }
    if (!frame) return;
    const center = [x, 0.015, z - 0.29];
    let last;
    for (let i = 0; i <= 13; i++) {
      const a = (PI * i) / 13;
      const arch = (r, v) => [x + r * cos(a), 0.015 + 1.74 * r * max(0, sin(a)) ** 0.68, z + v];
      const row = [
        arch(0.45, -0.28),
        arch(0.48, -0.19),
        arch(0.52, -0.16),
        arch(0.65 + (i === 6 || i === 7 ? 0.055 : 0), -0.18),
        arch(0.71, -0.26),
        arch(0.71, -0.55),
      ];
      if (last) {
        facet(0x101a31, [center, last[0], row[0]], 0.41);
        [0x452d29, 0xf5bb66, i === 7 ? 0xffd478 : timber, 0xc37e44, 0x623925].forEach((color, j) =>
          facet(color, [last[j], last[j + 1], row[j + 1], row[j]], 0.84 + 0.24 * rnd()),
        );
      }
      last = row;
    }
  }

  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = get(x, z);
      const rim = [corner(x, z), corner(x, z + 1), corner(x + 1, z + 1), corner(x + 1, z)];
      const neighbors = sides.map(([dx, dz]) => get(x + dx, z + dz));
      if (enclosed && (!x || !z || x === width - 1 || z === height - 1))
        continuation(rim, neighbors, t.y ? "top" : t.wet ? "pool" : "floor");
      if (t.y) roof(x, z, t, rim, neighbors);
      else {
        beach(x, z, t, rim, neighbors);
        if (t.steps) passage(x, z, t);
      }
    }
  ground.finish();
  rock.finish();
  steps.finish();
}
