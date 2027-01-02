// Route 132 • the Blue Race
// Westward sea race out of Pacifidlog, combed around three sand shoals.
export const name = "Route 132";

// Fallback rigs only. Positions, patrols and facings come from BPEE.
export const actors = {
  1: 2,
  2: 7, // Gilbert and Dana, swimming
  4: 3,
  5: 2, // Kiyo on the north shoal, Ronald on the sandbar
  6: 8,
  7: 4,
  8: 7,
  9: 2, // Paxton, Darcy, Makayla, Jonathan on the ring
};

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = {
  kind: "beach",
  firm: () => () => true,
  sand: (map) => map.solid,
  bank: () => () => false,
  beyond: (x, z) => (z < 0 ? true : undefined),
  // The counterflow at the western elbow hooks east, then climbs north.
  // Paint the existing sea mesh, with the convex lip downstream.
  froth(x, z) {
    const lip = (across, along, span) => {
      const t = across / span;
      return Math.max(0, 1 - t * t) * Math.max(0, 1 - 4 * Math.abs(along + 0.34 * t * t));
    };
    const hook = lip(z - 28, x - 7.2, 0.49);
    const climb = lip(x - 8.56, 26.29 - z, 1);
    return Math.max(lip(z - 17.78, 55.5 - x, 1.1), hook, climb, 0.78 * lip(x - 9.74, 24.46 - z, 0.99));
  },
};

export default function route132(brush, lay) {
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
  const V = (...a) => new T.Vector3(...a);
  const hemp = 0xe8cf97,
    twine = 0xb98a55,
    canes = [0xf0b851, 0xe5a344, 0xf6cb6c, 0xd9a14e];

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

  // ---- What the cartridge says about each cell -----------------------
  // Behaviours 0x50...0x53 push east, west, north and south. Ankle-deep
  // shoal is 0x17 and the dry bar 0x21; both are crossed on foot.
  const SEA = 0,
    ROCK = 1,
    DEEP = 2,
    SHOAL = 3,
    DRY = 4;
  const wading = new Set([
    0x19e, 0x246, 0x23e, 0x23f, 0x195, 0x196, 0x197, 0x185, 0x186, 0x18d, 0x18e, 0x19b, 0x19c, 0x19d, 0x19f,
    0x1a5, 0x1a6, 0x1a7, 0x1ae,
  ]);
  const headings = [
    [1, 0],
    [-1, 0],
    [0, -1],
    [0, 1],
  ];

  // The first columns of Pacifidlog, so reefs and shelves cross the seam.
  const over = [
    ...Array(8).fill("#######"),
    ".....##",
    ...Array(20).fill("......."),
    "##.....",
    "##.....",
    "..#####",
    ...Array(8).fill("#######"),
  ];
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const cells = new Uint8Array(width * height);
  const flow = new Float32Array(width * height * 2);
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = tile(x, z),
        k = x + z * width;
      // Enclosed crowns lack the collision bit but nobody can reach them.
      cells[k] =
        solid(x, z) || t === 0x71 || t === 0xbf
          ? ROCK
          : t === 0x14f
            ? DEEP
            : t === 0x124
              ? DRY
              : wading.has(t)
                ? SHOAL
                : SEA;
      const push = headings[map.behavior(x, z) - 0x50];
      if (push && cells[k] === SEA) flow.set(push, 2 * k);
    }
  const zone = (x, z) =>
    inside(x, z)
      ? cells[x + z * width]
      : x >= width && x < width + 7 && z >= 0 && z < height && over[z][x - width] === "#"
        ? ROCK
        : SEA;
  const local = (x, z) => (inside(x, z) ? cells[x + z * width] : SEA);
  // Boulders that stand on the three shoals rather than in open water.
  const beached = (x, z) =>
    zone(x, z) === ROCK && ((x > 3 && x < 15 && z > 12 && z < 16) || (x > 40 && x < 58 && z > 21 && z < 35));
  const onSand = (x, z) => beached(x, z) && [0xa3, 0xa4, 0xab, 0xac].includes(tile(x, z));

  // Interpolate signed distances at the tile centres. A little refraction
  // moves both the colour break and the mesh together, even at patch seams.
  const PAD = 7,
    wide = width + 2 * PAD,
    tall = height + 2 * PAD;
  function distanceTo(test) {
    const mask = new Uint8Array(wide * tall);
    for (let z = 0; z < tall; z++)
      for (let x = 0; x < wide; x++) mask[x + z * wide] = +test(x - PAD, z - PAD);
    const field = new Float32Array(wide * tall);
    for (let z = 0; z < tall; z++)
      for (let x = 0; x < wide; x++) {
        const land = mask[x + z * wide];
        let d = 49;
        for (let j = max(0, z - 6); j <= min(tall - 1, z + 6); j++)
          for (let i = max(0, x - 6); i <= min(wide - 1, x + 6); i++)
            if (mask[i + j * wide] !== land) d = min(d, (i - x) ** 2 + (j - z) ** 2);
        field[x + wide * z] = (land ? 1 : -1) * (sqrt(d) - 0.5);
      }
    return (x, z) => {
      const u = clamp(x + PAD, 0, wide - 1.001),
        v = clamp(z + PAD, 0, tall - 1.001);
      const i = floor(u),
        j = floor(v),
        k = i + wide * j;
      return lerp(
        lerp(field[k], field[k + 1], u - i),
        lerp(field[k + wide], field[k + wide + 1], u - i),
        v - j,
      );
    };
  }
  const reef = distanceTo((x, z) => zone(x, z) === ROCK);
  const pool = distanceTo((x, z) => zone(clamp(x, 0, width - 1), z) === DEEP);
  // Wave phases continue from Route 131, whose origin lies 100 cells east.
  const home = width + 20;
  const wind = (x, z) => {
    x -= home;
    return (
      0.51 * sin(3.8 * z + 1.2 * x + 1.6 * sin(0.9 * x - 0.7 * z)) +
      0.31 * sin(7.4 * z - 1.62 * x + 0.7 * cos(2.75 * x + z)) +
      0.18 * cos(11.2 * z + 3.1 * x + 1.4 * cos(x + z))
    );
  };
  const drift = (x, z) => {
    x -= home;
    return (
      0.6 * sin(0.48 * x - z * 0.83 + 1.27 * cos(0.72 * x + 0.35 * z)) +
      0.4 * cos(1.36 * x + 1.58 * z + 1.7 * cos(0.77 * z - x))
    );
  };
  const slipX = (x, z) => (x -= home) && 0.09 * cos(2.1 * z + 0.71 * x) + 0.049 * sin(5.3 * x - 3 * z);
  const slipZ = (x, z) => (x -= home) && 0.09 * sin(1.84 * x - 0.63 * z) + 0.041 * cos(4.4 * z + 4 * x);
  const surface = (x, z) => 0.009 + 0.012 * wind(x, z);

  const wadeAt = distanceTo((x, z) => [SHOAL, DRY].includes(zone(x, z)) || beached(x, z));
  const dryAt = distanceTo((x, z) => zone(x, z) === DRY || onSand(x, z));
  const scallop = (x, z) =>
    0.07 * sin(2.3 * x + 1.1 * sin(1.7 * z)) + 0.06 * cos(2.9 * z - 0.8 * x) + 0.03 * sin(6.1 * x + 4.7 * z);
  const wade = (x, z) => wadeAt(x, z) + 0.3 + scallop(x, z);
  const dry = (x, z) => dryAt(x, z) + 0.37 + 0.8 * scallop(x + 3, z);

  // ---- The race ------------------------------------------------------
  // Blend the four tile headings into one stream, then turn it aside at
  // the rocks so every ribbon below parts around the reefs.
  const stream = new Float32Array(width * height * 2);
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      let a = 0,
        b = 0,
        sum = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const u = clamp(x + i, 0, width - 1),
            v = clamp(z + j, 0, height - 1);
          if (zone(u, v) === ROCK || zone(u, v) === SHOAL) continue;
          const w = i || j ? (i && j ? 0.035 : 0.1) : 1;
          a += w * flow[2 * (u + v * width)];
          b += w * flow[2 * (u + v * width) + 1];
          sum += w;
        }
      if (sum) stream.set([a / sum, b / sum], 2 * (x + z * width));
    }
  function current(x, z) {
    const u = clamp(x, 0, width - 1.001),
      v = clamp(z, 0, height - 1.001);
    const i = floor(u),
      j = floor(v),
      k = 2 * (i + j * width),
      s = u - i,
      t = v - j;
    const at = (o) =>
      lerp(
        lerp(stream[k + o], stream[k + 2 + o], s),
        lerp(stream[k + 2 * width + o], stream[k + 2 * width + 2 + o], s),
        t,
      );
    let a = at(0),
      b = at(1);
    const r = reef(x, z);
    if (r > -0.95) {
      const e = 0.08,
        gx = reef(x + e, z) - reef(x - e, z),
        gz = reef(x, z + e) - reef(x, z - e);
      const g = hypot(gx, gz) || 1,
        into = (a * gx + b * gz) / g;
      if (into > 0) {
        const k = (into * smooth(r, -0.95, -0.2)) / g;
        a -= gx * k;
        b -= gz * k;
      }
    }
    return [a, b, hypot(a, b)];
  }
  const lattice = Float32Array.from({ length: 4096 }, random);
  function mottle(x, z) {
    const i = floor(x),
      j = floor(z),
      s = x - i,
      t = z - j;
    const at = (u, v) => lattice[(u & 63) + 64 * (v & 63)];
    const a = s * s * (3 - 2 * s),
      b = t * t * (3 - 2 * t);
    return lerp(lerp(at(i, j), at(i + 1, j), a), lerp(at(i, j + 1), at(i + 1, j + 1), a), b);
  }
  // Smear a speckle field along the stream. Lanes of light and shadow
  // draw out in the direction of travel and vanish in still water.
  function lanes(x, z) {
    let sum = 0,
      n = 0;
    for (const side of [-1, 1]) {
      let u = x,
        v = z;
      for (let i = 0; i < 9; i++) {
        const [a, b, speed] = current(u, v);
        if (speed < 0.12) break;
        u += (side * 0.24 * a) / speed;
        v += (side * 0.24 * b) / speed;
        sum += mottle(u * 2.7, v * 2.7) + 0.5 * mottle(u * 1.1 + 9, v * 1.1);
        n++;
      }
    }
    return n ? (sum / n - 0.75) * 4.2 : 0;
  }

  // Shelf distance at the shared border, as Pacifidlog evaluates it.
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

  function seaVertex(x, z, streaks = true) {
    const edge = min(x + 0.5, width - 0.5 - x, z + 0.5, height - 0.5 - z);
    const u = x - slipX(x, z),
      v = z - slipZ(x, z),
      east = x - home;
    const own = reef(u, v);
    const meet =
      smooth(x, width - 5.5, width - 0.5) *
      (1 - smooth(own, -1.1, -0.3) * (1 - smooth(x, width - 1.2, width - 0.5)));
    const r = min(lerp(own, seam(v), meet), 0.25 + 2 * max(-4, edge));
    const w = wind(x, z),
      d = drift(x, z),
      depth = pool(u, v),
      b = wade(x, z);
    const speed = min(1, current(x, z)[2]) * smooth(width - x, 0.5, 9);
    const lane = z - 23.8 - 2.1 * sin(east * 0.15) - 1.37 * cos(east * 0.31 + z * 0.27);
    const shade = 0.5 + 0.24 * d + 0.26 * cos(0.26 * east + z * 0.43 + sin(east * 0.51));
    const shelf = r + 0.58 * d + 0.34 * w;
    const c = mix(0x047ecf, 0x13b8e6, shade)
      .lerp(color(0x1755bd), 0.55 * exp(-0.16 * lane * lane))
      .lerp(color(0x0a5ccb), 0.62 * speed)
      .lerp(color(0x0ac6d4), smooth(shelf, -5.2, -1.36) * (1 - 0.72 * speed))
      .lerp(color(0x64eedb), smooth(shelf, -2.05, -0.24) * (1 - 0.66 * speed))
      .lerp(color(0x18b4d6), 0.7 * smooth(b + 0.3 * d, -2.1, -0.7) * (1 - 0.4 * speed))
      .lerp(color(0x8ff3dc), smooth(b + 0.2 * w, -1.05, -0.02));
    // The ring's lagoon drops away to a blue eye.
    if (x > 22 && x < 33 && z > 25 && z < 32)
      c.lerp(color(0x18b0dc), smooth(-b + 0.2 * d, 0.5, 1.3) * 0.6).lerp(
        color(0x0c5cc0),
        smooth(-b + 0.25 * d + 0.1 * w, 1, 2.3) * 0.85,
      );
    if (depth > -1.1) {
      const lip = depth + 0.11 * d + 0.08 * w;
      c.lerp(color(0x2fc4ee), 0.7 * smooth(lip, -1, -0.35))
        .lerp(color(0x0a72cc), smooth(lip, -0.42, 0.12))
        .lerp(color(0x103da6), smooth(lip, 0.06, 0.8))
        .lerp(color(0x18297f), smooth(lip + d * 0.6, 0.6, 2.9));
    }
    const ripple = sin(9 * z + 1.35 * east + 2 * d + sin(1.61 * east));
    c.multiplyScalar(0.987 + (0.202 - 0.14 * speed) * w + 0.065 * d + 0.065 * (1 - speed) * ripple);
    if (streaks && speed > 0.1) {
      const l = clamp(lanes(x, z), -1, 1) * speed;
      c.lerp(color(l > 0 ? 0x27bdea : 0x0a3a9c), abs(l) * (l > 0 ? 0.55 : 0.5));
    }
    const ledge = smooth(r + 0.062 * w, -0.055, 0.38) * (1 - smooth(b, -0.2, 0.1));
    if (r > -0.78)
      c.lerp(color(0x096382), smooth(r + 0.065 * w, -0.76, 0.02))
        .lerp(color(0x38645e), ledge)
        .lerp(mix(0xa58560, 0xe6bf85, 0.52 + 0.3 * d + 0.22 * w), smooth(r + 0.05 * w, 0.15, 0.55));
    if (edge < 0) c.lerp(color(0x1a9cd2), smooth(-edge, 0, 5)).lerp(color(0x3a86c8), smooth(-edge, 5, 20));
    // Skirts pass over the streamed neighbours' north and south of the
    // map, and duck beneath them past either end.
    const y =
      edge < 0
        ? -(x < -0.5 || x > width - 0.5
            ? 0.25
            : lerp(0.11, 0.25, smooth(abs(x - width / 2), width / 2 - 1.5, width / 2 - 0.5))) *
          smooth(-edge, 0, 1.4)
        : (surface(x, z) + ledge * (0.19 + 0.037 * w) - 0.11 * smooth(b, 0.05, 0.4)) * smooth(edge, 0, 0.46);
    return { x, y, z, c };
  }
  function sea() {
    const inland = Array.from({ length: 41 }, (_, i) => i / 4);
    const outer = [0, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 5.5, 7.5, 10];
    const reverse = outer.map((x) => 10 - x).reverse();
    const axis = (start, end) =>
      start < -10 || start > end ? [0, 5, 10] : start === -10 ? reverse : start === end ? outer : inland;
    for (let z0 = -30; z0 < height + 20; z0 += 10)
      for (let x0 = -30; x0 < width + 30; x0 += 10) {
        const xs = axis(x0, width),
          zs = axis(z0, height);
        at(x0 + 4.5, z0 + 4.5, 0, 10);
        const k = next();
        for (const j of zs)
          for (const i of xs) {
            let x = x0 + i - 0.5,
              z = z0 + j - 0.5;
            if (i && i < 10) x += 0.052 * sin(53.6 * x + 47.2 * z);
            if (j && j < 10) z += 0.056 * cos(45.2 * x - 67.7 * z);
            const p = seaVertex(x, z);
            point(p.x, p.y, p.z, p.c);
          }
        const n = xs.length;
        for (let j = 1; j < zs.length; ++j)
          for (let i = 1; i < n; ++i) {
            const a = k + (j - 1) * n + i - 1,
              b = a + n;
            if ((i + j) % 2) quad(a, b, b + 1, a + 1);
            else quad(b, b + 1, a + 1, a);
          }
      }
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
        if (local(x, z) !== kind) continue;
        if (local(x, z - 1) !== kind) edge(x, z, 0);
        if (local(x + 1, z) !== kind) edge(x + 1, z, 1);
        if (local(x, z + 1) !== kind) edge(x + 1, z + 1, 2);
        if (local(x - 1, z) !== kind) edge(x, z + 1, 3);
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
  function spume(a, b) {
    const chop = ({ x, z }) =>
      0.5 + 0.24 * sin(4.6 * x - 4 * z) + 0.17 * cos(8 * z + 7 * x) + 0.09 * cos(18 * x - 13 * z);
    strip(a, b, (p) => {
      const lobe = chop(p),
        h = 0.039 + 0.075 * lobe;
      const d = 0.042 + 0.32 * lobe ** 1.4 + 0.028 * sin(4.1 * p.z + p.x);
      const pearl = mix(0x49cbbf, milk, smooth(lobe, 0.11, 0.71));
      return [
        [-0.27, 0.2, 0x78755c],
        [-0.13, 0.164, 0x307166],
        [-0.048, h, 0x184e5f],
        [0.006, 0.039, 0x46aeaa],
        [d * 0.61, h, pearl],
        [d, 0.048, pearl, 1.16],
        [d + 0.04, 0.03, fizz],
        [d + 0.091, 0.001, mint],
      ];
    });
    const d = 0.23 + 0.22 * chop(a) + 0.087 * sin(6 * a.z + 3 * a.x);
    if (chop(a) > 0.42)
      strip(a, b, (p) => {
        const k = 0.23 + 0.22 * chop(p) + 0.087 * sin(6 * p.z + 3 * p.x);
        return [
          [k, 0.031, fizz],
          [k + 0.055 * chop(p), 0.033, milk],
        ];
      });
    for (let j = 0; j < 3; j++) {
      const u = d + range(-0.11, 0.26),
        v = jitter(0.13);
      const x = a.x + u * a.nx - v * a.nz,
        z = a.z + u * a.nz + v * a.nx;
      fleck(x, 0.047 + jitter(0.013), z, range(0.022, 0.094), range(0.013, 0.047), -0.28, j ? milk : fizz);
      if (j === 0 && chop(a) > 0.63)
        drop(a.x + 0.14 * a.nx, 0.06 + 0.084 * chop(a), a.z + 0.14 * a.nz, range(0.026, 0.061), milk);
    }
  }
  // Wind shear. In section the crest rolls forward, doubles under the
  // white lip, and hollows out before the fan of aerated water.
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

  // ---- Shoals and the dry bar ----------------------------------------
  // Trace one level of a distance field and hand out evenly spaced knots
  // with outward normals. The sand sheets are cut on the same line.
  function contour(field, box, draw, step = 0.2, pace = 0.17) {
    const [x0, z0, x1, z1] = box,
      nx = Math.round((x1 - x0) / step),
      nz = Math.round((z1 - z0) / step);
    const grid = new Float32Array((nx + 1) * (nz + 1));
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) grid[i + j * (nx + 1)] = field(x0 + i * step, z0 + j * step) || 1e-6;
    const links = new Map();
    const id = (i, j, side) => 2 * (i + j * (nx + 1)) + side;
    const place = (k) => {
      const side = k % 2,
        q = (k - side) / 2,
        i = q % (nx + 1),
        j = floor(q / (nx + 1));
      const a = grid[q],
        b = grid[side ? q + nx + 1 : q + 1],
        t = a / (a - b);
      return [x0 + step * (i + (side ? 0 : t)), z0 + step * (j + (side ? t : 0))];
    };
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const q = i + j * (nx + 1),
          v = [grid[q], grid[q + 1], grid[q + nx + 2], grid[q + nx + 1]];
        const e = [id(i, j, 0), id(i + 1, j, 1), id(i, j + 1, 0), id(i, j, 1)],
          cut = [];
        for (let s = 0; s < 4; s++) if (v[s] > 0 !== v[(s + 1) % 4] > 0) cut.push([e[s], v[s] > 0]);
        for (let s = 0; s < cut.length; s += 2) {
          const [a, b] = cut[s][1] ? [cut[s][0], cut[s + 1][0]] : [cut[s + 1][0], cut[s][0]];
          links.set(a, b);
        }
      }
    while (links.size) {
      const first = links.keys().next().value,
        raw = [];
      for (let k = first; links.has(k);) {
        raw.push(place(k));
        const n = links.get(k);
        links.delete(k);
        k = n;
      }
      if (raw.length < 5) continue;
      raw.push(raw[0]);
      const loop = [];
      let need = 0;
      for (let i = 1; i < raw.length; i++) {
        const [a, b] = raw[i - 1],
          [c, d] = raw[i],
          len = hypot(c - a, d - b);
        while (need < len) {
          loop.push([lerp(a, c, need / len), lerp(b, d, need / len)]);
          need += pace;
        }
        need -= len;
      }
      const knots = loop.map(([x, z]) => {
        const e = 0.15,
          gx = field(x + e, z) - field(x - e, z),
          gz = field(x, z + e) - field(x, z - e);
        const g = hypot(gx, gz) || 1;
        return { x, z, nx: -gx / g, nz: -gz / g };
      });
      knots.forEach((a, i) => {
        at(a.x, a.z);
        draw(a, knots[(i + 1) % knots.length], i);
      });
    }
  }
  const northShoal = [2.4, 8, 16.6, 19.8],
    ring = [17.4, 21, 37.6, 36.6],
    bar = [39.4, 21, 59.6, 36.6];
  const shoals = [northShoal, ring, bar];
  // Sheets of triangles whose rim vertices are pulled onto the contour.
  function sheet(field, [x0, z0, x1, z1], step, shade) {
    const nx = Math.round((x1 - x0) / step),
      nz = Math.round((z1 - z0) / step);
    const spot = (x, z) => {
      let d = field(x, z);
      if (abs(d) < step * 0.8)
        for (let k = 0; k < 2; k++) {
          const e = 0.06,
            gx = (field(x + e, z) - field(x - e, z)) / (2 * e),
            gz = (field(x, z + e) - field(x, z - e)) / (2 * e);
          const g = max(0.3, gx * gx + gz * gz),
            s = clamp(d / g, -step * 0.55, step * 0.55);
          if (d < 0 || d < step * 0.42) {
            x -= s * gx;
            z -= s * gz;
          }
          d = field(x, z);
        }
      return { x, z, d };
    };
    const rows = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) rows.push(spot(x0 + i * step, z0 + j * step));
    for (let j = 1; j <= nz; j++)
      for (let i = 1; i <= nx; i++) {
        const k = (j - 1) * (nx + 1) + i - 1,
          l = k + nx + 1;
        const four = [rows[k], rows[l], rows[l + 1], rows[k + 1]];
        for (const f of (i + j) % 2
          ? [
              [0, 1, 2],
              [0, 2, 3],
            ]
          : [
              [0, 1, 3],
              [1, 2, 3],
            ]) {
          const t = f.map((n) => four[n]);
          if (min(...t.map((q) => q.d)) < -0.05 || max(...t.map((q) => q.d)) < 0.02) continue;
          at(floor((x0 + i * step) / 5) * 5, floor((z0 + j * step) / 5) * 5, 1);
          const key = part;
          tri(
            ...t.map((q) => {
              q.at ??= new Map();
              if (!q.at.has(key)) {
                const v = shade(q.x, q.z, q.d);
                q.at.set(key, point(q.x, v.y, q.z, v.c, v.light));
              }
              return q.at.get(key);
            }),
          );
        }
      }
  }
  // Ripples in the bed run across the set of the current.
  const comb = (x, z) => {
    const bend = 1.3 * sin(0.62 * z + 0.5 * sin(0.7 * x)) + 0.5 * sin(1.5 * z + x);
    const s = sin(7.2 * (x + 0.22 * bend) + 0.9 * z);
    return s > 0 ? s ** 1.7 : -(abs(s) ** 0.8);
  };
  function shallows(x, z, d) {
    const w = wind(x, z),
      k = drift(x, z),
      r = reef(x, z),
      s = dry(x, z);
    const deepen = smooth(d + 0.18 * k + 0.1 * w, 0.05, 1.5);
    const c = mix(0x5fe6dc, 0xa5f3d9, smooth(d + 0.08 * w, 0.02, 0.42))
      .lerp(color(0xd9f0c4), 0.78 * deepen)
      .lerp(color(0xf4e1a6), 0.62 * smooth(k + 0.3 * w, -0.25, 0.95) * smooth(d, 0.5, 1.3))
      .lerp(color(0x74dcd2), 0.6 * smooth(-k + 0.3 * w, 0.2, 0.95));
    const lines = comb(x, z) * smooth(d, 0.12, 0.7);
    c.multiplyScalar(1 + 0.075 * lines + 0.03 * w);
    c.lerp(color(0xf6e3a7), 0.55 * smooth(s, -0.7, -0.05));
    if (r > -0.75) c.lerp(color(0x4bb3ad), 0.75 * smooth(r + 0.06 * w, -0.62, 0.05));
    return { y: 0.006 + 0.006 * lines * smooth(d, 0.1, 0.4) + 0.012 * smooth(d, 0, 0.3), c };
  }
  function strand(x, z, d) {
    const w = wind(x, z),
      k = drift(x, z),
      r = reef(x, z);
    const c = mix(0xdcae6c, 0xf7d58f, smooth(d + 0.1 * w, 0.02, 0.3)).lerp(
      color(0xffe9b4),
      0.8 * smooth(d + 0.3 * k, 0.45, 1.3),
    );
    const lines = sin(8.3 * (z + 0.16 * sin(1.7 * x + z)) - 2.6 * x + 1.4 * sin(0.8 * x));
    c.multiplyScalar(1 + 0.065 * lines * smooth(d, 0.35, 0.8) + 0.04 * w);
    if (r > -0.6) c.lerp(color(0x9c6f4c), 0.6 * smooth(r + 0.05 * w, -0.5, 0.05));
    return { y: 0.022 + 0.02 * smooth(d, 0.05, 0.7) + 0.006 * lines * smooth(d, 0.35, 0.8), c };
  }
  // Seas break white where the race climbs onto the sand. East and north
  // faces take the full weight of it, the western lee only laps.
  function shoalSurf(a, b, i) {
    const weight = ({ x, z, nx, nz }) => {
      const [u, v, speed] = current(x + 0.5 * nx, z + 0.5 * nz);
      const lee = x > 21.5 && x < 33 && z > 25 && z < 31.5 ? 0 : 1;
      return lee * clamp(0.42 + 0.5 * speed * max(-0.35, -(u * nx + v * nz)) + 0.22 * max(0, -nz), 0.16, 1);
    };
    const lace = ({ x, z }) =>
      max(0.04, 0.46 + 0.36 * sin(1.9 * x - 2.3 * z + sin(z)) + 0.24 * cos(5.2 * z + 4.7 * x));
    strip(a, b, (p) => {
      const f = weight(p),
        l = lace(p),
        h = 0.02 + 0.09 * f * (0.2 + 0.8 * l),
        d = 0.025 + 0.38 * f * l;
      return [
        [-0.13 - 0.16 * l * f, 0.024, 0xb9f3dc],
        [-0.02 - 0.09 * l, 0.03 + 0.3 * h, 0xcffbea],
        [0.0, h, milk, 1.12],
        [d * 0.55, h * 0.82, milk, 1.05],
        [d, 0.026, fizz],
        [d + 0.11, 0.004, mint],
      ];
    });
    if (i % 3 === 0 && weight(a) > 0.4) {
      const u = range(-0.4, -0.18);
      fleck(a.x + u * a.nx, 0.04, a.z + u * a.nz, range(0.03, 0.1), 0.022, Math.atan2(a.nx, -a.nz), 0xe9fff2);
      if (random() < 0.5) drop(a.x, 0.07 + 0.08 * weight(a), a.z, range(0.02, 0.045), milk);
    }
  }
  // A second, broken line of foam drags back over the flats.
  function backwash(field, box, inset, gate) {
    contour(
      (x, z) => field(x, z) - inset,
      box,
      (a, b) => {
        const k = (p) => sin(2.1 * p.x - 1.4 * p.z) + 0.7 * sin(4.3 * p.z + 1.1 * p.x) - gate;
        if (k(a) < 0 || k(b) < 0 || reef(a.x, a.z) > -0.15 || dry(a.x, a.z) > 0.1) return;
        strip(a, b, (p) => {
          const w = 0.012 + 0.032 * min(1, k(p));
          return [
            [-w, 0.03, 0xdffbe6],
            [w, 0.034, milk],
          ];
        });
      },
    );
  }
  function lapping(a, b) {
    strip(a, b, ({ x, z }) => {
      const l = max(0.02, 0.45 + 0.4 * sin(2.3 * x + 1.9 * z) + 0.22 * cos(6.1 * z - 3.6 * x));
      return [
        [-0.1 - 0.08 * l, 0.03, 0xe3b978],
        [-0.03, 0.033, 0xd3a86c],
        [0, 0.035, 0xe9efc6],
        [0.012 + 0.05 * l, 0.041, milk],
        [0.02 + 0.11 * l, 0.034, 0xe2f8e2],
        [0.05 + 0.2 * l, 0.02, 0xc4eed2],
      ];
    });
  }
  // ---- Ribbons, scales and wakes in the race --------------------------
  const open = (x, z) =>
    x > -0.42 && z > -0.4 && x < width - 0.7 && z < height - 0.7 && reef(x, z) < -0.1 && wade(x, z) < -0.12;
  function trace(x, z, ahead, behind) {
    const go = (len, side) => {
      const path = [];
      let u = x,
        v = z;
      for (let s = 0; s < len; s += 0.14) {
        const [a, b, speed] = current(u, v);
        if (speed < 0.3) break;
        u += (side * 0.14 * a) / speed;
        v += (side * 0.14 * b) / speed;
        if (!open(u, v)) break;
        path.push([u, v]);
      }
      return path;
    };
    return [...go(behind, -1).reverse(), [x, z], ...go(ahead, 1)];
  }
  // Tapered from a full head downstream to a hair upstream.
  function ribbon(path, w, tint, y, soft, bow = 0) {
    const n = path.length - 1;
    if (n < 3) return;
    at(...path[floor(n / 2)], 0);
    const k = next();
    path.forEach(([x, z], i) => {
      const [u, v] = path[max(0, i - 1)],
        [s, t] = path[min(n, i + 1)],
        len = hypot(s - u, t - v) || 1;
      const px = -(t - v) / len,
        pz = (s - u) / len,
        q = i / n;
      const body = w * (0.06 + q ** 0.85 * sqrt(max(0, 1 - max(0, (q - 0.8) / 0.2) ** 2)));
      const off = bow * sin(PI * q),
        h = surface(x, z) + y;
      const X = x + px * off,
        Z = z + pz * off;
      const core = color(tint);
      if (soft) {
        const c = seaVertex(X, Z, false).c;
        const a = c.clone().lerp(core, soft * smooth(q, 0, 0.45) * (1 - smooth(q, 0.86, 1)));
        point(X - px * body, h - 0.006, Z - pz * body, c);
        point(X, h, Z, a);
        point(X + px * body, h - 0.006, Z + pz * body, c);
      } else {
        const l = 0.8 + 0.24 * q;
        point(X - px * body, h, Z - pz * body, core, l * 0.94);
        point(X, h + 0.35 * w, Z, core, l);
        point(X + px * body, h, Z + pz * body, core, l * 0.9);
      }
      if (i) for (const j of [k + i * 3 - 3, k + i * 3 - 2]) quad(j, j + 1, j + 4, j + 3);
    });
  }
  // A standing scale: a crescent bowed downstream, hollow in front, with
  // tails swept back along both flanks. It reads as an arrow from above.
  function scale(x, z, size) {
    const [a, b, speed] = current(x, z);
    if (speed < 0.8) return;
    const u = a / speed,
      v = b / speed;
    for (const s of [-1, 0, 1])
      if (!open(x - v * s * 0.5 * size + u * 0.2, z + u * s * 0.5 * size + v * 0.2)) return;
    at(x, z);
    const k = next(),
      n = 14,
      tilt = jitter(0.14),
      lift = 0.036 * size,
      sea = seaVertex(x, z).c;
    const lit = sea.clone().lerp(color(0x3fd0ea), 0.5),
      dim = sea.clone().lerp(color(0x0b48a8), 0.34);
    for (let i = 0; i <= n; i++) {
      const s = (2 * i) / n - 1,
        side = 0.43 * size * s,
        lead = -0.4 * size * abs(s) ** 1.6 + tilt * side;
      const crest = (1 - s * s) ** 0.7 * (0.8 + 0.2 * sin(7 * s + 3 * x));
      const crown = lit.clone().lerp(color(milk), smooth(crest, 0.1, 0.62));
      for (const [d, h, c] of [
        [-0.42, 0, sea],
        [-0.16, 0.45, lit],
        [-0.035, 1, crown],
        [0.012, 0.9, crown],
        [0.04, 0.25, dim],
        [0.17, 0, sea],
      ]) {
        const f = lead + d * size * (0.2 + 0.8 * crest);
        point(x + u * f - v * side, surface(x, z) + 0.016 + lift * h * crest, z + v * f + u * side, c);
      }
      if (i) for (let j = k + (i - 1) * 6; j < k + i * 6 - 1; j++) quad(j, j + 6, j + 7, j + 1);
    }
    for (let j = 0; j < 5; j++) {
      const back = -range(0.25, 0.9) * size,
        side = jitter(0.27) * size;
      fleck(
        x + u * back - v * side,
        surface(x, z) + 0.034,
        z + v * back + u * side,
        range(0.03, 0.1),
        0.012,
        Math.atan2(v, u),
        j % 2 ? fizz : milk,
      );
    }
  }
  function millrace() {
    for (let z = 0; z < height - 1; z += 0.82)
      for (let x = -0.3; x < width - 1; x += 0.82) {
        const u = x + jitter(0.4),
          v = z + jitter(0.4);
        if (!open(u, v) || current(u, v)[2] < 0.45) continue;
        const t = random();
        if (t < 0.3)
          ribbon(
            trace(u, v, range(1, 2.4), range(1.6, 3.4)),
            range(0.1, 0.22),
            random() < 0.62 ? 0x35cdec : 0x0a45ad,
            0.012,
            range(0.55, 0.9),
            jitter(0.08),
          );
        else if (t < 0.52)
          ribbon(
            trace(u, v, range(0.5, 1.3), range(0.9, 2.4)),
            range(0.016, 0.034),
            pick([milk, fizz, fizz, 0x6fe2ee]),
            0.021,
            0,
            jitter(0.1),
          );
        else if (t < 0.8)
          ribbon(
            trace(u, v, range(0.12, 0.4), range(0.3, 0.75)),
            range(0.018, 0.036),
            pick([milk, fizz]),
            0.023,
            0,
          );
      }
    let row = 0;
    for (let z = 0.2; z < height - 1; z += 1.55, row++)
      for (let x = (row % 2) * 1.05; x < width - 1; x += 2.1)
        if (random() < 0.74) scale(x + jitter(0.36), z + jitter(0.3), range(0.62, 1.08));
    // Where moving water shears against still, it winds up into curls.
    for (let i = 0; i < 900; i++) {
      const x = range(0, width - 1),
        z = range(0, height - 1),
        [, , speed] = current(x, z);
      if (speed < 0.3 || speed > 0.62 || !open(x, z) || reef(x, z) > -0.7 || wade(x, z) > -0.8) continue;
      eddy(x, z, range(0.14, 0.3), random() < 0.5 ? 1 : -1);
    }
  }
  function eddy(x, z, r, spin) {
    at(x, z);
    const k = next(),
      start = range(0, tau),
      n = 18;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        a = start + spin * t * 8.2,
        q = r * (0.12 + 0.88 * t),
        w = 0.014 * sin(PI * min(1, t * 1.15 + 0.02)) + 0.003;
      const c = t < 0.5 ? fizz : 0x5fdce6;
      for (const s of [-1, 1])
        point(x + (q + s * w) * cos(a), surface(x, z) + 0.026, z + (q + s * w) * 0.8 * sin(a), c);
      if (i)
        spin > 0
          ? quad(k + 2 * i - 2, k + 2 * i, k + 2 * i + 1, k + 2 * i - 1)
          : quad(k + 2 * i - 2, k + 2 * i - 1, k + 2 * i + 1, k + 2 * i);
    }
  }
  // Pressure cushion on the upstream face, two foam tails downstream.
  function rockWake(x, z, rx, rz) {
    const [a, b, speed] = (() => {
      let sum = [0, 0];
      for (const [i, j] of [
        [2, 0],
        [-2, 0],
        [0, 2],
        [0, -2],
        [1.6, 1.6],
        [-1.6, 1.6],
        [1.6, -1.6],
        [-1.6, -1.6],
      ]) {
        if (!inside(Math.round(x + i), Math.round(z + j))) continue;
        const c = current(x + i, z + j);
        sum = [sum[0] + c[0] / 8, sum[1] + c[1] / 8];
      }
      return [...sum, hypot(...sum)];
    })();
    if (speed < 0.35) return;
    const u = a / speed,
      v = b / speed,
      reach = abs(u) * rx + abs(v) * rz,
      half = abs(v) * rx + abs(u) * rz;
    for (const side of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const s = side * half * (1.12 + 0.1 * j),
          f = reach * (0.15 + 0.42 * j);
        const px = x + u * f - v * s,
          pz = z + v * f + u * s;
        if (!open(px, pz)) continue;
        const path = trace(px, pz, 2.5 - 0.5 * j, 0).reverse();
        ribbon(path, 0.085 - 0.02 * j, j ? fizz : milk, 0.028, 0, side * 0.1);
      }
    at(x, z);
    const k = next(),
      n = 14;
    let used = 0;
    for (let i = 0; i <= n; i++) {
      const t = (i / n - 0.5) * 2.1,
        cs = -cos(t),
        sn = sin(t),
        thick = 0.34 * max(0, cos(t * 1.36)) ** 0.6;
      for (const [q, h, c] of [
        [0, 0.03, 0x1b7fbe],
        [0.25, 0.15, 0x7be6e6],
        [0.55, 0.13, milk],
        [1, 0.02, 0x38bfe4],
      ]) {
        const f = cs * (reach * 1.04 + q * thick),
          s = sn * (half * 1.04 + q * thick);
        point(x + u * f - v * s, 0.01 + h * max(0, cos(t * 1.36)) * speed, z + v * f + u * s, c);
      }
      if (i) for (let j = k + i * 4 - 4; j < k + i * 4 - 1; j++, used++) quad(j, j + 1, j + 5, j + 4);
    }
    for (let j = 0; j < 7; j++) {
      const t = jitter(0.8);
      drop(
        x - u * cos(t) * (reach + 0.14) - v * sin(t) * half,
        range(0.09, 0.27),
        z - v * cos(t) * (reach + 0.14) + u * sin(t) * half,
        range(0.018, 0.042),
        j % 2 ? milk : fizz,
      );
    }
    if (open(x + u * (reach + 0.55), z + v * (reach + 0.55)))
      eddy(x + u * (reach + 0.5), z + v * (reach + 0.5), 0.24, 1);
  }

  // ---- Rock worked by the race ----------------------------------------
  // Fins are blunt into the current and drawn out behind it. Hard beds
  // stand proud of soft ones, over a deep notch at the tide line.
  const honey = [0x18505f, 0x3f6d62, 0x9a6350, 0xcb925f, 0xf0c583, 0xffecbd];
  const rosy = [0x1b4a62, 0x476a63, 0x8f5550, 0xc27f64, 0xe9ae80, 0xffdfb2];
  const slate = [0x123c62, 0x22645f, 0x4c5f74, 0x72838a, 0x9caa9f, 0xd4d8ba];
  function fin(x, z, len, half, h, hues, angle, haze = 0, y = -0.05) {
    const [wet, weed, seam, clay, sun, salt] = haze ? hues.map((c) => mix(c, 0x7db2d2, haze)) : hues;
    const beds = 2 + Math.round(min(2, h * 0.5)),
      rows = [
        [0, 0.97, wet, 0],
        [0.1, 1.02, weed, 0],
        [0.17, 0.87, weed, 0],
        [0.22, 0.84, seam, 0],
      ];
    // Uneven beds, each parted by a crack that only opens on some sides.
    const cuts = Array.from(
      { length: beds + 1 },
      (_, i) => 0.23 + 0.72 * ((i + (i && i < beds ? jitter(0.24) : 0)) / beds) ** 0.9,
    );
    for (let i = 0; i < beds; i++) {
      const a = cuts[i],
        b = cuts[i + 1],
        w = 1 - 0.42 * ((i + 0.4) / beds) ** 1.5;
      const face = mix(clay, sun, (i + random()) / beds);
      rows.push(
        [a + 0.015, w * range(0.95, 1.02), face, 0],
        [lerp(a, b, 0.55), w * range(0.9, 0.97), mix(face, sun, 0.4), 0],
        [b - 0.045, w * range(0.84, 0.9), mix(face, sun, 0.6), 0],
        [b - 0.02, w * 0.81, seam, 1],
        [b, w * 0.81, i === beds - 2 ? salt : clay, 1],
      );
    }
    rows.push([0.965, 0.55, sun, 0], [0.99, 0.45, salt, 0], [1, 0.3, salt, 0]);
    const n = 14,
      u = cos(angle),
      v = sin(angle),
      phase = range(0, tau),
      lean = range(0.1, 0.2) * h;
    let last;
    rows.forEach(([t, s, c, crack], j) => {
      const row = next();
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          cs = cos(a),
          sn = sin(a);
        // +cs runs downstream. The tail narrows and drops away.
        const nose = cs > 0 ? 1 + 0.1 * cs : 0.86,
          pinch = cs > 0 ? 1 - 0.52 * cs * cs : 1;
        const shut = crack * 0.11 * smooth(sin(2 * a + phase + 5 * t), -0.3, 0.7);
        const rough = 1 + shut + 0.075 * sin(3 * a + phase + t * 2) + 0.045 * cos(5 * a - phase + 3 * t);
        const f = len * cs * nose * s * rough + lean * t * t,
          w = half * sn * pinch * s * rough;
        const fall = t > 0.2 ? 1 - 0.24 * max(0, cs) * t - 0.07 * sin(2 * a + phase) : 1;
        point(
          x + u * f - v * w,
          y + h * t * fall,
          z + v * f + u * w,
          c,
          1 + 0.05 * sin(4 * a + j) - 0.04 * cs,
        );
      }
      if (j) join(last, row, n);
      last = row;
    });
    cap(last, n, point(x + u * lean, y + h * 0.985, z + v * lean, salt));
    return [x + u * lean, y + h * 0.99, z + v * lean];
  }
  // Rows of acorn barnacles and blue mussels on a wetted shoulder.
  function crust(x, z, rx, rz, h, count) {
    for (let i = 0; i < count; i++) {
      const a = range(-0.35, 3.5),
        r = range(0.018, 0.05);
      pebble(
        x + rx * cos(a),
        h + jitter(0.09),
        z + rz * sin(a),
        r,
        r * 1.5,
        pick([0xf3ecd0, 0xdcd3bd, 0x2d466f, 0x243a5c]),
        0.8,
      );
    }
  }
  function heading(x, z) {
    let a = 0,
      b = 0;
    for (let i = 0; i < 8; i++) {
      const c = current(x + 1.7 * cos((i * PI) / 4), z + 1.7 * sin((i * PI) / 4));
      a += c[0];
      b += c[1];
    }
    return hypot(a, b) > 1.6 ? Math.atan2(b, a) : undefined;
  }

  const wakes = [];
  function rocks() {
    const used = new Uint8Array(width * height);
    const free = (x, z) => inside(x, z) && zone(x, z) === ROCK && !used[x + z * width];
    const claim = (x, z, w, d) => {
      for (let j = z; j < z + d; j++) for (let i = x; i < x + w; i++) used[i + j * width] = 1;
      return [x + w * 0.5 - 0.5, z + d * 0.5 - 0.5];
    };
    // Low basalt with a tide pool. The sea runs clean over its shoulders.
    function boulder(x, z) {
      const [u, v] = claim(x, z, 2, 2),
        set = heading(u, v),
        north = v < 4 && u < 60;
      at(u, v);
      const h = north ? range(0.7, 1.25) : range(0.48, 0.82),
        a = set ?? -0.2 + jitter(0.3);
      const cs = abs(cos(a));
      crag(u + jitter(0.05), v, lerp(0.68, 0.84, cs), lerp(0.82, 0.64, cs), h, basalt, -0.06);
      const side = pick([-1, 1]);
      crag(
        u + side * range(0.32, 0.46),
        v + range(0.16, 0.36),
        range(0.34, 0.46),
        range(0.3, 0.4),
        h * range(0.5, 0.86),
        basalt,
        -0.04,
      );
      if (random() < 0.55)
        crag(
          u - side * 0.36,
          v - range(0.1, 0.3),
          0.4,
          0.36,
          h * range(1.02, 1.32),
          pick([basalt, umber]),
          -0.08,
        );
      crust(u, v, 0.7, 0.66, 0.17, 7);
      if (random() < 0.2)
        loft(
          u - 0.05,
          h - 0.075,
          v,
          0.33,
          0.25,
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
          0.1,
        );
      else if (random() < 0.4) turf(u - 0.04, h - 0.06, v, 0.62);
      if (random() < 0.3) coral(u + range(-0.4, 0.4), 0.06, v + 0.66, range(0.26, 0.42));
      wakes.push([u, v, 0.86, 0.82]);
    }
    function cone(x, z) {
      const [u, v] = claim(x, z, 2, 2),
        set = heading(u, v),
        north = v < 4 && u < 60,
        south = v > 34;
      at(u, v);
      const a = set ?? (north ? PI + jitter(0.4) : PI + jitter(0.8));
      const h = north ? range(1.7, 3) : south ? range(0.95, 1.4) : range(1.05, 1.5),
        hue = pick([honey, honey, rosy]);
      crag(u + 0.08, v - 0.03, 0.86, 0.8, h * 0.36, umber, -0.03);
      const along = abs(cos(a));
      const top = fin(u - 0.06, v - 0.1, lerp(0.6, 0.74, along), lerp(0.66, 0.54, along), h, hue, a);
      fin(u + 0.4, v + 0.32, 0.38, 0.26, h * range(0.42, 0.62), hue, a + jitter(0.2));
      if (random() < 0.6) fin(u - 0.45, v + 0.4, 0.33, 0.22, h * range(0.3, 0.45), pick([honey, slate]), a);
      crust(u, v, 0.82, 0.77, 0.12, 6);
      for (let j = 0; j < 4; j++) {
        const t = range(0, PI),
          r = range(0.07, 0.14);
        pebble(
          u + 0.78 * cos(t),
          0.06,
          v + 0.74 * sin(t),
          r,
          r * 1.5,
          pick([hue[2], hue[3], hue[4], 0x56836a]),
        );
      }
      const g = random();
      if (g < 0.34) garden(top[0], top[1] - 0.02, top[2], range(0.42, 0.6), g < 0.2);
      else if (g < 0.6) turf(top[0], top[1] - 0.02, top[2], 0.5);
      if (random() < 0.3) coral(u + jitter(0.4), 0.06, v + 0.72, range(0.26, 0.42));
      wakes.push([u, v, 0.84, 0.78]);
    }
    // Shell-white blocks stranded on the shoals. A short drift of sand
    // and a skirt of oysters gather behind each one.
    function outcrop(x, z, w, d, top = 1.12, bare = false) {
      const [u, v] = claim(x, z, w, d),
        wet = dry(u, v + d / 2) < 0.1;
      at(u, v);
      const rx = w * 0.455,
        rz = d * 0.43,
        h = top * range(0.86, 1),
        a = PI + jitter(0.2);
      const pale = [wet ? 0x4d9b97 : 0xa57850, wet ? 0x8a9a7e : 0xb88a5c, 0xb08067, 0xe3b987, 0xffeabf];
      crag(u, v, rx * 0.97, rz, h * 0.42, pale, -0.03);
      const parts = max(2, Math.round(w * d * 0.55));
      for (let i = 0; i < parts; i++) {
        const t = parts === 1 ? 0 : i / (parts - 1) - 0.5;
        const px = u + (w >= d ? t * (w - 1.15) : jitter(0.18)),
          pz = v - 0.06 + (w >= d ? jitter(0.12) : t * (d - 1.1));
        const s = i === floor(parts / 2) ? 1 : range(0.6, 0.86);
        const crown = fin(
          px,
          pz,
          0.62 * s + 0.06,
          min(0.56, rz * 0.8) * s,
          h * s,
          i % 2 ? rosy : honey,
          a + jitter(0.24),
          0,
          -0.02,
        );
        if (bare && i < 2) continue;
        if (random() < 0.5) turf(crown[0], crown[1] - 0.03, crown[2], 0.46);
        else if (random() < 0.6) garden(crown[0], crown[1] - 0.03, crown[2], 0.44, true);
      }
      for (let i = 0; i < 5 * w; i++) {
        const t = range(-0.2, PI + 0.2),
          r = range(0.035, 0.1);
        pebble(
          u + rx * cos(t) * 0.98,
          0.02,
          v + rz * sin(t) * 0.98,
          r,
          r * range(0.8, 1.4),
          pick([0xf3e2bd, 0xd8a77c, 0xc9b49a, 0xffefd0]),
        );
      }
      if (wet)
        for (let i = 0; i < 2 + w; i++) {
          const t = range(0.3, 2.8);
          oyster(u + rx * cos(t) * 0.94, 0.05, v + rz * sin(t) * 0.96, range(0.055, 0.095), t);
        }
      stones.push([u, v, rx, rz, wet]);
    }
    const stones = [];
    // Bigger holms and the two headlands. Height builds away from the
    // water, so no crown leans across the lane to its north.
    function mass(x, z, w, d, cliff) {
      const [u, v] = claim(x, z, w, d);
      at(u, v);
      const inland = max(0, reef(u, v)),
        north = v < 8;
      const h = cliff
        ? (north ? 1.35 + 0.62 * inland + (7 - v) * 0.16 : min(0.95 + 0.3 * inland, 2.1)) + jitter(0.16)
        : north
          ? x === 15
            ? 1.2
            : range(1.7, 2.6)
          : range(1, 1.4);
      const hue = pick([umber, chalk, chalk]),
        rx = w * (cliff ? 0.5 : 0.43),
        rz = d * (cliff ? 0.49 : 0.44);
      crag(u, v, rx, rz, h * 0.78, hue, -0.05 * rx);
      const steps = cliff ? 2 : 2 + floor((w * d) / 3);
      let best = [u, h * 0.74, v];
      for (let i = 0; i < steps; i++) {
        const len = min(1.3, w * range(0.3, 0.4)),
          slack = max(0, w / 2 - len * 1.12);
        const px = u + (cliff ? range(-0.27, 0.27) * w : 0.12 + jitter(slack)),
          pz = v + (d > 1 ? range(-0.2, 0.1) * d : 0);
        const top = fin(
          px,
          pz,
          len,
          min(0.95, d * range(0.28, 0.38)),
          h * range(0.84, 1.12),
          pick([honey, honey, rosy]),
          PI + jitter(0.35),
        );
        if (top[1] > best[1]) best = top;
      }
      crag(u - w * 0.27, v + d * 0.24, w * 0.24, d * 0.23, h * range(0.4, 0.62), hue, -0.05);
      if (!cliff)
        for (let j = 0; j < 3; j++) {
          const px = u + range(-1, 1) * max(0, w / 2 - 0.62),
            pz = v + range(-0.2, 1) * max(0, d / 2 - 0.5);
          crag(
            px,
            pz,
            range(0.3, 0.55),
            range(0.26, 0.42),
            h * range(0.55, 0.84),
            pick([chalk, umber]),
            -0.05,
          );
          if (j) turf(px - 0.05, h * 0.7, pz, range(0.4, 0.6));
        }
      if (random() < 0.75) turf(best[0], best[1] - 0.03, best[2], range(0.55, 0.85));
      if (random() < 0.7)
        garden(u + range(-0.3, 0.3) * w, h * 0.72, v + 0.22 * d, range(0.5, 0.85), random() < 0.6);
      if (reef(u, v + d / 2) < 0.4)
        for (let j = 0; j < 3 * w; j++) {
          const t = range(0, PI),
            r = range(0.08, 0.19);
          pebble(
            u + rx * cos(t) * 0.96,
            0.07,
            v + rz * sin(t) * 0.97,
            r,
            r * 1.4,
            pick([hue[2], hue[3], hue[4]]),
          );
        }
      if (!cliff) wakes.push([u, v, rx, rz]);
    }

    for (const [x, z, w, d] of [
      [4, 14, 3, 2],
      [7, 13, 2, 2],
      [5, 13, 2, 1],
      [9, 13, 3, 2],
      [12, 14, 3, 2],
    ])
      outcrop(x, z, w, d);
    for (const [x, z, w, d, h, bare] of [
      [51, 23, 2, 3, 0.82, true],
      [54, 23, 2, 2],
      [47, 24, 2, 2],
      [49, 26, 2, 2],
      [41, 27, 2, 2],
      [44, 28, 2, 2],
      [45, 30, 2, 2],
      [51, 31, 2, 2],
      [45, 33, 2, 2],
      [54, 33, 2, 2],
    ])
      outcrop(x, z, w, d, h, bare);
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        if (!free(x, z) || !free(x + 1, z) || !free(x, z + 1) || !free(x + 1, z + 1)) continue;
        if (tile(x, z) === 0x150 && tile(x + 1, z + 1) === 0x159) boulder(x, z);
        else if (tile(x, z) === 0x175 && tile(x + 1, z + 1) === 0x17e) cone(x, z);
      }
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        if (!free(x, z)) continue;
        const cliff = (x > 67 && z < 8) || (x > 64 && z > 31);
        let w = 1,
          d = 1;
        const span = cliff ? 2 + floor(random() * 2) : 4;
        while (w < span && free(x + w, z)) w++;
        while (d < 3 && Array.from({ length: w }, (_, i) => free(x + i, z + d)).every(Boolean)) d++;
        mass(x, z, w, d, cliff);
      }
  }
  function oyster(x, y, z, r, a) {
    const k = next(),
      n = 9;
    for (const [q, h, c] of [
      [1, 0, 0x7c6f77],
      [0.86, 0.3, 0xcdbfae],
      [0.7, 0.22, 0xfff3e2],
    ])
      for (let i = 0; i < n; i++) {
        const t = (tau * i) / n,
          s = r * q * (1 + 0.14 * sin(4 * t));
        point(
          x + cos(a) * s * cos(t) * 1.3 - sin(a) * s * sin(t),
          y + r * h,
          z + sin(a) * s * cos(t) * 1.3 + cos(a) * s * sin(t),
          c,
        );
      }
    join(k, k + n, n);
    join(k + n, k + 2 * n, n);
    cap(k + 2 * n, n, point(x, y + 0.1 * r, z, 0xf5cfd6));
    if (random() < 0.4) pebble(x, y + 0.1 * r, z, r * 0.24, r * 0.42, 0xffffff, 1);
  }

  // ---- Horizon --------------------------------------------------------
  // The lost northern reef: tall fins, all raked the same way by the sea.
  function collar(x, z, rx, rz) {
    const k = next(),
      n = 44,
      phase = range(0, tau);
    for (let i = 0; i <= n; i++) {
      const a = (tau * i) / n,
        l = 0.5 + 0.3 * sin(5 * a + phase) + 0.2 * sin(9 * a - phase);
      for (const [q, h, c] of [
        [-0.2, -0.1, 0x5bd0dc],
        [0, -0.02, 0xd8f7f2],
        [0.1 + 0.3 * l, -0.05, 0xc4f0ee],
        [0.4 + 0.4 * l, -0.105, 0x3fb4d6],
      ])
        point(x + (rx + q) * cos(a), h, z + (rz + q) * sin(a), c);
      if (i) for (let j = k + i * 4 - 4; j < k + i * 4 - 1; j++) quad(j, j + 4, j + 5, j + 1);
    }
  }
  function skyline() {
    let x = -9;
    while (x < width - 6) {
      const z = range(-12, -5),
        h = range(2.2, 4.8),
        haze = 0.3 + 0.03 * -z;
      at(x, z);
      fin(
        x,
        z,
        range(1.3, 2.7),
        range(0.8, 1.4),
        h,
        pick([honey, rosy, slate]),
        PI + jitter(0.2),
        haze,
        -0.4,
      );
      if (random() < 0.7)
        fin(
          x + range(1.2, 2.4),
          z + range(0.4, 1.4),
          range(0.7, 1.3),
          range(0.5, 0.8),
          h * range(0.34, 0.6),
          honey,
          PI,
          haze,
          -0.3,
        );
      x += range(6.5, 12);
    }
    for (const [x, z, h] of [
      [6, 45.5, 2.4],
      [23, 46.5, 2.1],
      [41, 45, 2.7],
      [58, 47, 2.4],
      [70, 46, 3.4],
    ]) {
      at(x, z);
      fin(x, z, range(1.4, 2.3), 1.1, h, honey, PI, 0.2, -0.4);
    }
  }
  // The Race Gate. The sea has bored right through the northern holm.
  function gate(x, z) {
    const n = 15,
      m = 84;
    at(x, z);
    const first = next();
    for (let i = 0; i <= m; i++) {
      const t = i / m,
        a = PI * (1.06 - 1.12 * t),
        thick = 0.56 + 0.34 * abs(cos(a)) ** 2 + 0.05 * sin(9 * t) + 0.1 * exp(-60 * (t - 0.43) ** 2);
      const cx = x + 1.62 * cos(a) - 0.3 * sin(a),
        cy = -0.12 + 3.85 * max(0, sin(a)) ** 0.8;
      for (let j = 0; j < n; j++) {
        const b = (tau * j) / n,
          rough = 1 + 0.06 * sin(3 * b + 11 * t) + 0.05 * cos(5 * b - 7 * t);
        const px = cx + cos(a) * thick * rough * cos(b),
          py = cy + sin(a) * thick * rough * cos(b),
          pz = z + thick * 0.92 * rough * sin(b);
        // Beds follow the sections: level in the legs, joints at the crown.
        const q = i % 9,
          bed = floor(i / 9),
          open = q === 8 || (q === 0 && i > 0);
        const c =
          py < 0.16
            ? mix(honey[0], honey[1], smooth(py, 0, 0.16))
            : py < 0.42
              ? honey[1]
              : q === 8
                ? mix(honey[2], honey[3], 0.25)
                : q === 0 && bed % 3 === 1
                  ? honey[5]
                  : mix(honey[3], honey[4], clamp(smooth(py, 0.2, 3.4) + (bed % 2 ? 0.22 : -0.12), 0, 1));
        const step = open ? 0.935 : q === 1 || q === 7 ? 0.985 : 1;
        point(cx + (px - cx) * step, py, z + (pz - z) * step, c);
      }
      if (i) join(first + i * n, first + i * n - n, n);
    }
    turf(x - 0.5, 4.22, z + 0.1, 1);
    garden(x - 0.1, 4.34, z + 0.1, 0.95, true);
    garden(x - 1.15, 3.8, z + 0.3, 0.6, false);
    for (const [dx, dz, s] of [
      [-1.75, 0.75, 0.7],
      [1.8, 0.7, 0.62],
      [1.2, 1, 0.36],
      [-1, 1.05, 0.34],
    ])
      crag(x + dx, z + dz, s, s * 0.7, s * 1.1, umber, -0.05);
  }
  function palms() {
    for (const [x, z, h, lean] of [
      [5.4, 2.3, 2.6, -0.9],
      [4.4, 3, 2, -0.6],
      [54.4, 1.4, 3, -0.9],
      [53.4, 2.1, 2.3, -0.7],
      [63, 0.6, 3, -1],
      [64.4, 0.3, 2.4, -0.8],
      [70.6, 0.8, 3.3, -1],
      [72.6, 2.1, 3, -0.9],
      [74.9, 0.4, 3.6, -1.1],
      [76.8, 2.6, 2.9, -0.8],
      [78.2, 0.9, 3.4, -1],
      [73.6, 38.1, 2.5, -0.8],
      [76.4, 37.5, 2.8, -0.9],
      [78, 38.6, 2.6, -0.7],
      [70.2, 39.2, 2.2, -0.6],
    ]) {
      at(x, z);
      palm(x, min(1.6, 0.45 + 0.35 * max(0, reef(x, z))), z, h, lean);
    }
  }

  // ---- What the race carries ------------------------------------------
  const glazes = [
    [0x0f6b62, 0x35c79d, 0xb9ffd9],
    [0x0f5c93, 0x31b9e5, 0xc9fbff],
    [0xa63a3f, 0xff8558, 0xffe0b5],
    [0x3e3f9c, 0x8481e8, 0xe4dcff],
    [0x4d7a1f, 0xa8d63f, 0xf6ffb8],
    [0xb3641c, 0xffb63d, 0xfff0b0],
  ];
  function flotsam() {
    // Pacifidlog's glass floats fetch up in the lee of the western rocks.
    wakes.forEach(([x, z, rx, rz], i) => {
      const set = heading(x, z);
      if (set === undefined || i % 3) return;
      const a = set + jitter(0.5),
        u = x + cos(a) * rx * 0.98,
        v = z + sin(a) * rz * 0.98;
      at(u, v);
      float(u, 0.035, v, range(0.09, 0.13), glazes[i % glazes.length]);
      if (i % 2) float(u + 0.16, 0.02, v + 0.15, 0.07, glazes[(i + 2) % glazes.length], false);
    });
  }
  // A Pacifidlog outrigger that lost its argument with the current.
  function wreck(x, z) {
    at(x, z);
    const len = 2.5,
      roll = -0.34,
      pitch = 0.1,
      yaw = 0.1;
    const P = (s, u, h) => {
      const a = u * cos(roll) - h * sin(roll),
        b = u * sin(roll) + h * cos(roll);
      return [x + a + yaw * s, 0.64 + b + pitch * s, z + s - yaw * a];
    };
    const n = 9,
      m = 16,
      wood = [0x7f4730, 0xa9653b, 0xd08a4c];
    const skin = (side) => {
      const k = next();
      for (let i = 0; i <= m; i++) {
        const t = i / m,
          s = (t - 0.5) * len,
          beam = 0.3 * sin(PI * clamp(t, 0.02, 0.98)) ** 0.5,
          keel = 0.3 * sin(PI * clamp(t, 0.04, 0.96)) ** 0.4;
        const sheer = 0.2 * abs(2 * t - 1) ** 2.4;
        for (let j = 0; j <= n; j++) {
          const a = (PI * j) / n,
            r = side ? 0.86 : 1;
          const lost = !side && i > 9 && i < 13 && j > 6 ? 0.55 : 1;
          const c = side
            ? mix(0x5e3829, 0x9b6240, sin(a))
            : j === 0 || j === n
              ? 0xffd68a
              : i % 5 === 0
                ? wood[0]
                : wood[1 + (j % 3 === 0)];
          point(
            ...P(s, -beam * r * cos(a), sheer + 0.16 - keel * r * sin(a) * lost),
            c,
            1 + 0.07 * sin(i * 3.1 + j),
          );
        }
        if (i)
          for (let j = 0; j < n; j++)
            quad(
              k + (i - 1) * (n + 1) + j,
              k + (i - 1) * (n + 1) + j + 1,
              k + i * (n + 1) + j + 1,
              k + i * (n + 1) + j,
            );
      }
    };
    skin(0);
    skin(1);
    for (const side of [-1, 1])
      tube(
        Array.from({ length: 13 }, (_, i) => {
          const t = 0.03 + (0.94 * i) / 12;
          return P((t - 0.5) * len, side * 0.3 * sin(PI * t) ** 0.5, 0.175 + 0.2 * abs(2 * t - 1) ** 2.4);
        }),
        0.027,
        0xf0b660,
        5,
      );
    for (const s of [-0.55, 0.1, 0.6])
      stem(P(s, -0.27, 0.13), P(s, 0.27, 0.13), 0.034, 0.034, 0xc98549, 0xe7ab63, 6);
    // Painted eye and prow band, the way the town marks its boats.
    for (const side of [-1, 1]) {
      const [a, b, c] = P(-0.95, side * 0.17, 0.19);
      turn(
        a,
        b,
        c,
        [
          [0.052, 0, 0xffefc6],
          [0.05, 0.02, 0xffefc6],
          [0.024, 0.026, 0x23425c],
        ],
        9,
      );
    }
    stem(P(-0.35, 0.1, 0.1), P(0.05, 0.78, 0.5), 0.036, 0.026, 0xb77443, 0xdc9d5b, 6);
    stem(P(0.42, 0.1, 0.1), P(0.5, 0.62, 0.3), 0.036, 0.012, 0xb77443, 0xf2d090, 6);
    // The mast has gone over the side with a strip of its sail.
    const foot = P(0.12, 0, 0.05),
      head = P(-0.78, -0.5, 0.86);
    stem(foot, head, 0.043, 0.025, 0x8b5638, 0xd7a062, 7);
    // The luff follows the spar. Pull the loose cloth into a belly, with
    // a bite out of its hem and a sun-bleached fold on the ridge.
    const cloth = (t, q) => {
      const along = 0.18 + 0.8 * t,
        billow = sin(PI * q) * sin(PI * t);
      const torn = 1 - 0.33 * max(0, 1 - 16 * abs(t - 0.375)) - 0.15 * abs(sin(11 * t));
      const span = q * (0.54 - 0.19 * t) * lerp(1, torn, q ** 3);
      return [
        lerp(foot[0], head[0], along) + span + 0.12 * billow,
        lerp(foot[1], head[1], along) - 0.61 * span + 0.08 * billow,
        lerp(foot[2], head[2], along) + 0.18 * billow + q * (0.09 * cos(7 * t) - 0.04),
      ];
    };
    const k = next();
    for (let i = 0; i <= 16; i++) {
      const t = i / 16,
        dye = [vermilion, 0xfc693e, shell, shell][i % 4];
      for (let j = 0; j <= 5; j++) {
        point(...cloth(t, j / 5), j === 5 ? mango : dye, 0.9 + 0.22 * sin(j * 0.92 + t));
        const v = k + i * 6 + j;
        if (i && j) quad(v - 7, v - 6, v, v - 1);
      }
    }
    tube(
      Array.from({ length: 17 }, (_, i) => cloth(i / 16, 1)),
      0.012,
      hemp,
      5,
    );
    // The fractured outrigger still hangs from both poles. Lashings
    // follow the sloping float rather than the roll of the hull.
    const rail = (t) => P(0.05 + 0.45 * t, 0.78 - 0.16 * t, 0.5 - 0.2 * t);
    const end = next();
    tube(
      [-0.21, -0.15, 0, 0.5, 1, 1.26, 1.42].map(rail),
      (t) => 0.033 + 0.046 * sin(PI * t),
      (i) => [shell, jade, jade, 0x2aa598, jade, mango, shell][i],
      8,
    );
    cap(end, 8, point(...rail(-0.24), shell));
    cap(end + 48, 8, point(...rail(1.47), shell));
    for (const t of [0, 1])
      for (const d of [-0.04, 0.04])
        stem(rail(t + d - 0.027), rail(t + d + 0.027), 0.084, 0.084, twine, hemp, 9);
    float(...P(0.38, -0.05, 0.22), 0.11, glazes[2]);
    float(...P(0.62, 0.07, 0.2), 0.085, glazes[1]);
  }
  // Ronald's catch, on the ledge just behind him.
  function tackle(x, z, y) {
    at(x, z);
    turn(
      x,
      y,
      z,
      [
        [0.11, 0, 0x1d6d78],
        [0.13, 0.02, 0x2c97a0],
        [0.15, 0.16, 0x3db5b6],
        [0.158, 0.17, shell],
        [0.158, 0.2, shell],
        [0.14, 0.2, 0x246a72],
        [0.135, 0.15, 0x1f7f9c],
      ],
      14,
    );
    turn(
      x,
      y + 0.15,
      z,
      [
        [0.135, 0, 0x5fd4e2],
        [0.01, 0.004, 0x5fd4e2],
      ],
      14,
    );
    fish(x - 0.03, y + 0.1, z, 0.27, [-0.3, 1, 0.25], catches[0]);
    fish(x + 0.04, y + 0.1, z + 0.02, 0.23, [0.4, 1, -0.1], catches[1]);
    tube(
      Array.from({ length: 13 }, (_, i) => {
        const a = (PI * i) / 12;
        return [x + 0.155 * cos(a), y + 0.19 + 0.13 * sin(a), z - 0.05 * sin(a)];
      }),
      0.009,
      0xdfe6dc,
      4,
    );
    turn(
      x + 0.33,
      y - 0.01,
      z + 0.02,
      [
        [0.13, 0, 0x9a5b34],
        [0.14, 0.11, 0xd08a4c],
        [0.145, 0.12, 0xf1c47c],
        [0.1, 0.15, 0xe0a55e],
        [0.015, 0.16, 0xe0a55e],
      ],
      4,
    );
  }

  // Soft-edged shapes seen through the water: coral heads and weed beds.
  function bed(x, z, r, tint, force, flat = 0.72) {
    at(x, z, 0);
    const n = 14,
      phase = range(0, tau),
      mid = point(x, surface(x, z) + 0.03, z, seaVertex(x, z).c.lerp(color(tint), force)),
      k = next();
    for (const q of [0.52, 1])
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          s = r * q * (1 + 0.2 * sin(3 * a + phase) + 0.12 * cos(5 * a));
        const u = x + s * cos(a),
          v = z + s * flat * sin(a),
          c = seaVertex(u, v).c;
        point(u, surface(u, v) + (q < 1 ? 0.028 : 0.012), v, q < 1 ? c.lerp(color(tint), force * 0.86) : c);
      }
    cap(k, n, mid);
    join(k + n, k, n);
  }
  function seabed() {
    for (let i = 0; i < 420; i++) {
      const x = range(0.5, width - 1.5),
        z = range(0.5, height - 1.5);
      if (
        !open(x, z) ||
        reef(x, z) > -0.85 ||
        wade(x, z) > -0.75 ||
        current(x, z)[2] > 0.25 ||
        pool(x, z) > -1
      )
        continue;
      bed(x, z, range(0.35, 0.95), pick([0x066a93, 0x0a7f8e, 0x0b5fa0, 0x3f7f86]), range(0.3, 0.62));
    }
    // The ring's lagoon: a blue eye, coral heads around it, a ray inside.
    for (const [x, z, r, c] of [
      [24.1, 26.9, 0.42, 0xc9617a],
      [24.7, 27.2, 0.3, 0xe08a5e],
      [29.6, 27, 0.46, 0xb8567f],
      [30.1, 27.7, 0.3, 0xdc9a55],
      [24.2, 29.3, 0.36, 0xcf7a58],
      [30.4, 29.7, 0.4, 0xb75a78],
      [27, 30.1, 0.36, 0xd98a62],
      [25.9, 30.2, 0.26, 0xb75a78],
      [27.2, 26.6, 0.3, 0x4a9a72],
    ]) {
      bed(x, z, r * 1.7, 0x0a6f87, 0.6);
      bed(x, z - 0.04, r, c, 0.6);
      for (let j = 0; j < 5; j++)
        fleck(
          x + jitter(r * 0.6),
          surface(x, z) + 0.02,
          z + jitter(r * 0.4),
          range(0.03, 0.07),
          0.025,
          jitter(1),
          mix(c, 0xffe2b8, 0.45),
        );
    }
    ray(27.4, 28.6, 1.05, 2.75);
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * tau + jitter(0.1),
        u = 26.2 + 1.5 * cos(t),
        v = 27.9 + 0.8 * sin(t);
      at(u, v);
      minnow(u + jitter(0.14), v + jitter(0.12), range(0.1, 0.15), t + PI / 2, i % 4 ? 0xff9a4a : 0xffe08a);
    }
  }
  function minnow(x, z, len, a, c) {
    const u = cos(a),
      v = sin(a),
      y = surface(x, z) + 0.024;
    const p = (f, s, l = 1) => point(x + (u * f - v * s) * len, y, z + (v * f + u * s) * len, c, l);
    const k = p(1, 0, 1.1);
    for (const [f, s] of [
      [0.35, 0.3],
      [-0.5, 0.1],
      [-1, 0.36],
      [-0.8, 0],
      [-1, -0.36],
      [-0.5, -0.1],
      [0.35, -0.3],
    ])
      p(f, s, 0.92);
    for (let i = 1; i < 7; i++) tri(k, k + i, k + i + 1);
  }
  function ray(x, z, s, a) {
    at(x, z);
    const u = cos(a),
      v = sin(a),
      top = color(0x17478f),
      rim = color(0x0b2f7c);
    const p = (f, w, c, l = 1) => {
      const X = x + s * (u * f - v * w),
        Z = z + s * (v * f + u * w);
      return point(X, 0.05, Z, c, l);
    };
    const mid = p(0.1, 0, top, 1.18),
      half = [
        [0.56, 0.1],
        [0.5, 0.2],
        [0.3, 0.5],
        [0.08, 0.92],
        [-0.02, 1.02],
        [-0.08, 0.72],
        [-0.24, 0.4],
        [-0.42, 0.1],
      ];
    const k = next(),
      outline = [...half, ...half.map(([f, w]) => [f - 0.05 * w, -w]).reverse()];
    for (const [f, w] of outline) p(f, w, abs(w) > 0.8 ? mix(top, 0x2f7ad0, 0.6) : rim);
    cap(k, outline.length, mid);
    const t = next();
    for (let i = 0; i <= 8; i++)
      for (const e of [-1, 1]) p(-0.4 - 0.12 * i, 0.1 * sin(i * 0.6) + e * 0.022 * (1 - i / 9), rim);
    for (let i = 0; i < 8; i++) quad(t + 2 * i, t + 2 * i + 1, t + 2 * i + 3, t + 2 * i + 2);
    for (const e of [-1, 1])
      for (const [f, w] of [
        [0.28, 0.16],
        [0.16, 0.3],
        [0.02, 0.16],
      ])
        fleck(x + s * (u * f - v * w * e), 0.045, z + s * (v * f + u * w * e), 0.035, 0.02, a, 0x7fc5f2);
  }

  // Glitter follows the wind in still water; the race makes its own.
  function glitter() {
    for (let i = 0; i < width * height * 1.05; i++) {
      const x = range(0.21, width - 1.21),
        z = range(0.1, height - 1.1),
        speed = current(x, z)[2];
      if (!open(x, z) || reef(x, z) > -0.5 || wade(x, z) > -0.45 || speed > 0.4) continue;
      const deep = pool(x, z) > 0.08,
        shallow = reef(x, z) > -1.97,
        tone = drift(x, z);
      const a = -0.18 + 0.21 * sin(0.63 * (x - home) + z) + jitter(0.14),
        s = range(0.11, 0.89),
        glint = random() < 0.13 + 0.16 * tone;
      const c = deep
        ? glint
          ? 0x69d5fc
          : 0x1a5ec9
        : shallow
          ? glint
            ? milk
            : 0x90efd9
          : glint
            ? fizz
            : tone > -0.21
              ? 0x50d6e5
              : 0x117dc2;
      at(x, z, 0, 10);
      if (s > 0.3) ripple(x, z, a, s, range(-0.12, 0.046), range(0.014, 0.046), c);
      for (let j = 0; j < (glint ? 5 : 2); j++) {
        const u = x + jitter(0.41),
          v = z + jitter(0.19);
        fleck(u, surface(u, v) + 0.029, v, range(0.033, 0.17), range(0.012, 0.037), a, j && glint ? milk : c);
      }
      if (glint && random() < 0.28) {
        const r = range(0.062, 0.15);
        fleck(x, 0.052, z, r, 0.026, -0.07, milk, 1.48);
        fleck(x, 0.054, z, 0.023, r * 1.22, -0.07, milk, 1.45);
      }
    }
    for (let i = 0; i < 620; i++) {
      const x = range(0.8, width - 2),
        z = range(0.6, height - 2),
        r = reef(x, z);
      if (
        r > -0.64 ||
        r < -3.4 ||
        pool(x, z) > -0.1 ||
        wade(x, z) > -0.5 ||
        current(x, z)[2] > 0.3 ||
        drift(x, z) < -0.29
      )
        continue;
      at(x, z, 0, 10);
      const phase = range(0, tau);
      for (let j = 0; j < 3; j++) {
        let u = x,
          v = z;
        const a = phase + (j * tau) / 3;
        for (const t of [a, a + 1.09, a + 2.19]) {
          const q = range(0.27, 0.6),
            dx = q * cos(t),
            dz = q * 0.57 * sin(t) - dx * 0.26;
          if (!open(u + dx, v + dz)) break;
          ripple(
            u + dx / 2,
            v + dz / 2,
            Math.atan2(dz, dx),
            hypot(dx, dz),
            0.063,
            range(0.014, 0.044),
            pick([0x62e1d9, 0x81efdc, 0x38c8ce]),
            0.016,
          );
          u += dx;
          v += dz;
          if (random() < 0.29) break;
        }
      }
    }
    coasts(DEEP, (a, b) => {
      if (a.x < 0.3 || reef(a.x, a.z) > -0.44 || wind(a.x, a.z) < -0.27) return;
      strip(a, b, (p) => {
        const d = -0.28 + 0.14 * drift(p.x, p.z);
        return [
          [d - 0.052, 0.031, 0x217edc],
          [d, 0.032, 0x77e4f2],
        ];
      });
    });
  }
  function keepsakes() {
    // Tide wrack on the dry bar: shells, stars, sand dollars, weed.
    for (let i = 0; i < 420; i++) {
      const x = range(42, 54),
        z = range(22.5, 34.5),
        d = dry(x, z);
      if (d < 0.16 || reef(x, z) > -0.04) continue;
      at(x, z, 1);
      const r = range(0.012, 0.042);
      fleck(x, 0.052, z, r, r * 0.6, jitter(1.2), pick([shell, 0xd48b58, 0xfff6dc, 0xc9875c, 0xf7b99a]));
      if (i % 9 === 0) {
        const q = next(),
          n = 11,
          s = range(0.05, 0.085);
        for (const [k, h, c] of [
          [1, 0.035, 0xd9a878],
          [0.8, 0.062, 0xffeacb],
        ])
          for (let j = 0; j < n; j++)
            point(x + s * k * cos((tau * j) / n), h, z + s * k * sin((tau * j) / n), c);
        join(q, q + n, n);
        cap(q + n, n, point(x, 0.07, z, 0xfff6e2));
      }
    }
    for (const [x, z, r] of [
      [46.62, 23.4, 0.15],
      [43.7, 27.5, 0.16],
      [47.4, 31.6, 0.15],
      [52.6, 34.3, 0.14],
      [8.15, 15.8, 0.13],
      [30.4, 24.55, 0.15],
      [23.6, 33.5, 0.14],
      [35.6, 29.6, 0.13],
    ]) {
      at(x, z, 1);
      star(x, dry(x, z) > 0.1 ? 0.034 : 0.014, z, r);
    }
    // Beach grass holds the crest in the lee of the blocks.
    for (const [x, z, s] of [
      [48.78, 24.28, 0.5],
      [47.1, 25.62, 0.44],
      [46.6, 29.6, 0.5],
      [44.3, 27.7, 0.4],
      [46.85, 31.45, 0.46],
      [47.75, 23.62, 0.42],
    ]) {
      if (reef(x, z) < -0.3) continue;
      at(x, z);
      for (let i = 0; i < 9; i++)
        leaf(
          x + jitter(0.12),
          0.02,
          z + jitter(0.07),
          range(2.2, 4.2),
          s * range(0.5, 1),
          s * range(0.4, 0.9),
          s * 0.3,
          0.025,
          0x4f7d3a,
          pick([0xb9cf52, 0xe2dc7a, 0x86b545]),
          false,
        );
    }
  }

  millrace();
  rocks();
  skyline();
  gate(16.5, 0.2);
  palms();
  flotsam();
  wreck(51.5, 23.95);
  tackle(49.35, 26.85, 0.4);
  keepsakes();
  // Rollers stand up against the northern reef and at the race's mouths.

  // Supply the whole outdoor floor instead of growing grass on rock.
  if (brush.terrain) brush.terrain = () => {};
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
    mesh.receiveShadow = true;
    mesh.castShadow = kind === 0;
    root.add(mesh);
  }
}
