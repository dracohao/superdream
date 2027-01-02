// Route 131 • the Salt Wind
export const name = "Route 131";

// Fallback rigs only. The eight swimmers and their patrols come from BPEE.
export const actors = {
  1: 2,
  2: 2, // Richard, Herman
  3: 7,
  4: 4, // Susie, Kara
  5: 1,
  6: 3, // Reli and Ian
  7: 2,
  8: 7, // Kevin, Talia
};

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = {
  kind: "beach",
  firm: () => () => true,
  sand: (map) => map.solid,
  bank: () => () => false,
  beyond: (x, z) => (z < 0 ? true : undefined),
};

export default function route131(brush, lay) {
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
  // Wallace the cartridge substitutes Route131_SkyPillar, opens the reef
  // and places the cave mouth on the same warp. Both use General/Pacifidlog.
  const door = map.warps.find((w) => w.to === "24.77");
  const raised = tile(door.x, door.z) === 0xa7;
  const SEA = 0,
    ROCK = 1,
    DEEP = 2,
    SAND = 3;
  const cells = new Uint8Array(width * height);
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const zone = (x, z) => (inside(x, z) ? cells[x + z * width] : SEA);
  for (let z = 0; z < height; ++z)
    for (let x = 0; x < width; ++x) {
      const t = tile(x, z);
      // Enclosed mountain crowns lack the collision bit. The wave returns
      // around the beach, on the other hand, are still navigable ocean.
      cells[x + z * width] =
        solid(x, z) || t === 0x71
          ? ROCK
          : t === 0x14f || t === 0x156
            ? DEEP
            : t === 0x124 || t === 0xa7
              ? SAND
              : SEA;
    }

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
  const pool = raised ? () => -8 : distanceTo(DEEP);
  const sand = raised ? distanceTo(SAND) : () => -8;
  const wind = (x, z) =>
    0.51 * sin(3.8 * z + 1.2 * x + 1.6 * sin(0.9 * x - 0.7 * z)) +
    0.31 * sin(7.4 * z - 1.62 * x + 0.7 * cos(2.75 * x + z)) +
    0.18 * cos(11.2 * z + 3.1 * x + 1.4 * cos(x + z));
  const drift = (x, z) =>
    0.6 * sin(0.48 * x - z * 0.83 + 1.27 * cos(0.72 * x + 0.35 * z)) +
    0.4 * cos(1.36 * x + 1.58 * z + 1.7 * cos(0.77 * z - x));
  const slipX = (x, z) => 0.09 * cos(2.1 * z + 0.71 * x) + 0.049 * sin(5.3 * x - 3 * z);
  const slipZ = (x, z) => 0.09 * sin(1.84 * x - 0.63 * z) + 0.041 * cos(4.4 * z + 4 * x);
  const surface = (x, z) => 0.009 + 0.012 * wind(x, z);

  function seaVertex(x, z) {
    const edge = min(x + 0.5, width - 0.5 - x, z + 0.5, height - 0.5 - z);
    const u = x - slipX(x, z),
      v = z - slipZ(x, z);
    const r = min(reef(u, v), 0.25 + 2 * max(-4, edge));
    const b = sand(u, v),
      depth = pool(u, v);
    const w = wind(x, z),
      d = drift(x, z);
    // The darker filament swings from the eastern approach to the floats
    // of Pacifidlog. Break it into patches of blue over the sand fans.
    const lane = z - 23.8 - 2.1 * sin(x * 0.15) - 1.37 * cos(x * 0.31 + z * 0.27);
    const shade = 0.5 + 0.24 * d + 0.26 * cos(0.26 * x + z * 0.43 + sin(x * 0.51));
    const shelf = max(r, b) + 0.58 * d + 0.34 * w;
    const c = mix(0x047ecf, 0x13b8e6, shade)
      .lerp(color(0x1755bd), 0.55 * exp(-0.16 * lane * lane))
      .lerp(color(0x0ac6d4), smooth(shelf, -5.2, -1.36))
      .lerp(color(0x64eedb), smooth(shelf, -2.05, -0.24))
      .lerp(color(0xbaf7d8), smooth(b + 0.2 * w, -1.64, -0.06));
    if (depth > -1.1) {
      const lip = depth + 0.11 * d + 0.08 * w;
      const sink = hypot(x - door.x, (z - door.z) * 1.21);
      c.lerp(color(0x53e9f0), smooth(lip, -1, -0.35))
        .lerp(color(0x0a81d4), smooth(lip, -0.42, 0.12))
        .lerp(color(0x103da6), smooth(lip, 0.06, 0.7))
        .lerp(color(0x1b277c), smooth(lip + d * 0.6, 0.38, 2.37))
        .lerp(color(0x0c164f), 1 - smooth(sink + 0.21 * w, 0.4, 3.8));
    }
    const ripple = sin(9 * z + 1.35 * x + 2 * d + sin(1.61 * x));
    c.multiplyScalar(0.987 + 0.202 * w + 0.065 * d + 0.065 * ripple);
    const ledge = smooth(r + 0.062 * w, -0.055, 0.38);
    if (r > -0.78)
      c.lerp(color(0x096382), smooth(r + 0.065 * w, -0.76, 0.02))
        .lerp(color(0x38645e), ledge)
        .lerp(color(0x9a8772), smooth(r, 0.17, 0.55));
    if (b > -0.54) {
      const beach = mix(0xd7a267, 0xffe2a2, 0.59 + 0.29 * d + 0.1 * w)
        .lerp(color(0x76c9ae), 1 - smooth(b, 0.03, 0.49))
        .multiplyScalar(1 - 0.38 * smooth(r, -0.63, -0.03));
      if (abs(x - door.x) < 0.85 && abs(z - door.z) < 0.92)
        beach.lerp(color(0x906550), 1 - smooth(z - door.z, -0.24, 0.92));
      c.lerp(beach, smooth(b + 0.068 * w, -0.23, 0.15));
    }
    if (edge < 0)
      c.lerp(color(0x148bcb), smooth(-edge, 0, 3.8)).lerp(color(0x2362b2), smooth(-edge, 3.8, 17));
    const y =
      edge < 0
        ? -0.21 * smooth(-edge, 0, 1.4)
        : (surface(x, z) + 0.01 * smooth(b, 0.02, 0.36) + ledge * (0.19 + 0.037 * w)) * smooth(edge, 0, 0.46);
    return { x, y, z, c, beach: b > 0.04 };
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
  function swash(a, b) {
    if (a.z < door.z + 0.52) return;
    strip(a, b, ({ x, z }) => {
      const d = 0.07 + 0.086 * cos(3 * x + 4 * z) + 0.03 * sin(13 * x - 6 * z);
      const tide = smooth(z - door.z, 0.58, 1.39);
      const wash = mix(0x9ce2c9, milk, tide);
      return [
        [d - 0.105, 0.037 * tide, 0xece8b6],
        [d, 0.046 * tide, wash],
        [d + 0.09, 0.036 * tide, wash],
        [d + 0.19, 0.016 * tide, 0x92e9d9],
      ];
    });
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

  // Waves hitting the windward faces throw fans of spray above the foam.
  // The thin sheets fold back toward the rock before shredding into drops.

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
  function loft(x, y, z, rx, rz, h, rings, n, angle, grain = 0, lean = 0, salt = false) {
    const phase = range(0, tau);
    let last;
    rings.forEach(([level, scale, tint], j) => {
      const row = next();
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n,
          u = cos(a),
          v = sin(a);
        const edge = 0.58 * sin(3 * a + phase) + 0.42 * cos(5 * a - phase);
        // Carry the same split up through successive beds. A broken,
        // oblique salt cap exposes the cool faces between sunlit ridges.
        const flute = salt ? cos(3 * a + phase) : 0;
        const split = salt ? smooth(level, 0.33, 0.84) : 0;
        const r = scale * (1 + 0.26 * flute * split) * (1 + grain * (edge + 0.17 * cos(7 * a + j)));
        const dx = rx * u * r,
          dz = rz * v * r;
        const dip = grain * scale * (0.43 * u + 0.17 * sin(3 * a + phase + 0.27 * j));
        const brightness = 1 + grain * (0.37 * u + 0.55 * sin(7 * a + phase));
        const cut = salt ? 0.054 * sin(a + phase) * smooth(level, 0.74, 1) : 0;
        const face = salt ? mix(tint, 0x654b68, split * (0.32 - 0.31 * flute)) : tint;
        point(
          x + cos(angle) * dx - sin(angle) * dz + lean * level,
          y + h * (level + dip + cut),
          z + sin(angle) * dx + cos(angle) * dz,
          face,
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
  function rocks() {
    const used = new Uint8Array(width * height);
    if (raised) {
      // The arch, jambs and the recess behind them replace these blocks.
      for (let j = door.z - 1; j <= door.z; j++)
        for (let i = door.x - 1; i <= door.x + 1; i++) used[i + j * width] = 1;
    }
    const free = (x, z) => zone(x, z) === ROCK && !used[x + z * width];
    function place(x, z, w, d, dark) {
      for (let j = z; j < z + d; j++) for (let i = x; i < x + w; i++) used[i + j * width] = 1;
      const u = x + w * 0.5 - 0.5,
        v = z + d * 0.5 - 0.5;
      at(u, v);
      const back = v < 7 && (u < 19 || (raised && u > 27 && u < 46));
      const bluff = v >= 32 && u < 17 && reef(u, v) > 1;
      const windward = v < 14 && u > 1 && u < 57;
      const wide = min(w, d) > 1;
      const height = back
        ? range(1.55, 2.92)
        : bluff
          ? range(1, 1.79)
          : dark
            ? range(0.46, 0.91)
            : wide
              ? range(0.76, windward ? 1.5 : 1.1)
              : range(0.35, 0.73);
      const c = dark ? basalt : pick([umber, chalk, umber, basalt]);
      const rx = w * range(0.41, 0.497),
        rz = d * range(0.39, 0.481);
      const h = height * (wide || back ? 1 : 0.88);
      const slide = -rx * range(0.03, 0.23);
      const spread = max(1, w / d),
        n = max(1, floor(w / d));
      for (let j = 0; j < n; j++)
        lay.rock({
          x: u + ((j - (n - 1) / 2) * w) / n,
          z: v + jitter(0.1),
          h: 1.2 * h * (j % 2 ? 0.75 : 1),
          r: 0.9 * min((rx / n) * 1.2, rz * 1.2),
          warm: 0.3,
          cap: wide && random() < 0.6 ? 0.9 : 0,
        });
      if (wide && random() < 0.7)
        lay.rock({
          x: u + (random() < 0.5 ? -0.4 : 0.4) * w,
          z: v + 0.42 * d,
          h: h * range(0.35, 0.6),
          r: 0.3 * min(rx, rz) + 0.1,
          warm: 0.3,
        });
      const top = h - 0.038;
      if (wide && (back || bluff || random() < 0.4))
        garden(u + slide, top - 0.1, v, range(0.56, 1.07), random() < 0.68);
    }
    for (let z = 0; z < height - 1; ++z)
      for (let x = 0; x < width - 1; ++x) {
        if (!free(x, z) || !free(x + 1, z) || !free(x, z + 1) || !free(x + 1, z + 1)) continue;
        const t = tile(x, z);
        if (t === 0x150 || t === 0x15a) place(x, z, 2, 2, true);
        else if (t === 0x175 && tile(x + 1, z + 1) === 0x17e) place(x, z, 2, 2, false);
      }
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        if (!free(x, z)) continue;
        let w = 1,
          d = 1;
        const length = random() < 0.48 ? 3 : 4;
        while (w < length && free(x + w, z)) w++;
        while (d < 3 && Array.from({ length: w }, (_, i) => free(x + i, z + d)).every(Boolean)) d++;
        place(x, z, w, d, false);
      }
  }

  // Salt needles split along a common dipping bed. Warm free faces, cold
  // wet joint, a thin seam of white and an asymmetric, fluted crown.
  function needle(x, z, radius, h, lean, far = false) {
    at(x, z);
    const vein = far ? 0xb2d8dc : 0xfff2c6;
    const base = far ? 0x1d6fb5 : 0x8a7460;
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
    loft(x, -0.18, z, radius, radius * 0.82, h, rings, 9, -0.31, 0.21, lean, !far);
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
        !far,
      );
    }
  }
  function saltCoast() {
    for (const [x, z, r, h] of [
      [3, -3, 2.5, 8],
      [10, -6, 3, 6],
      [18, -4, 1.7, 5.9],
      [24, -8, 2.8, 8.7],
      [28, -11, 1.2, 5.2],
      [44, -5, 2.5, 7.4],
      [47, -7, 1.4, 5.1],
      [52, -2.8, 1.7, 4.7],
      [57, -6, 2.4, 7.4],
      [24, 46, 1.5, 4.4],
      [52, 48, 2.1, 6.6],
    ])
      needle(x, z, r, h, -h * 0.21, true);
    for (const [x, z, r, h] of [
      [3.3, 3.6, 1.52, 5.3],
      [6, 3.1, 1.24, 4.3],
      [11.1, 2.4, 1.36, 5.1],
      [15.12, 7.36, 0.79, 2.94],
      [5.24, 10.1, 0.76, 2.23],
      [26, 11.35, 0.77, 2.49],
      [46.2, 9.2, 0.84, 2.8],
      [54, 12.24, 0.79, 2.34],
      [22.1, 16.31, 0.66, 2.38],
      [45.6, 18.27, 0.93, 2.79],
      [44, 18.1, 0.71, 1.94],
      [38.22, 21.37, 0.8, 1.98],
      [30.15, 34.36, 1.05, 2.44],
      [49.97, 36.54, 1.27, 3.01],
      [22.6, 36.46, 0.88, 2.36],
      [54.34, 12.4, 0.5, 1.87],
      [4.7, 37.9, 1.34, 4.12],
      [10.9, 37.9, 1.21, 3.19],
    ])
      needle(x, z, r, h, -r * 0.59);

    // Fan palms stand well behind the brows overlooking the town channel.
    for (const [x, z, h] of [
      [1.7, 4.5, 4.1],
      [5.52, 4.55, 3.86],
      [8.6, 3.95, 4.42],
      [13.36, 1.68, 4.93],
      [15.43, 1, 3.97],
      [2.7, 37.9, 3.53],
      [7.3, 37.5, 3.31],
      [8.95, 38.1, 3.65],
    ]) {
      at(x, z);
      palm(x, 0.14, z, h, range(-0.89, -0.39));
    }
  }

  // Plaited outriggers on the last rocks before Pacifidlog. A vermilion
  // swallowtail and its smaller streamers all pull to the west.
  function pennant(x, y, z, length, width, phase, paint) {
    const k = next();
    for (let i = 0; i <= 15; i++) {
      const t = i / 15,
        bend = sin(7.6 * t + phase);
      const px = x - length * t,
        py = y + 0.12 * bend * t - 0.08 * sin(PI * t);
      const pz = z + length * (0.26 * t + 0.11 * t * cos(t * 8 + phase));
      for (let j = 0; j < 5; j++) {
        const dy = (j / 4 - 0.5) * width;
        const notch = smooth(t, 0.49, 1) * length * (1 - abs(j - 2) * 0.5) * 0.24;
        // A bound hem and a pale chevron follow the fold of the sail.
        const stripe = i - abs(j - 2);
        const c =
          i < 2
            ? jade
            : stripe === 2
              ? shell
              : stripe === 3
                ? mango
                : j === 4
                  ? 0xffcf5a
                  : j === 0
                    ? 0xa21f39
                    : paint;
        point(
          px + notch,
          py + dy * (1 - 0.41 * t),
          pz - dy * (0.67 + 0.42 * bend),
          c,
          1 + 0.15 * bend - 0.1 * cos(j),
        );
        const q = k + i * 5 + j;
        if (i && j) quad(q - 6, q - 5, q, q - 1);
      }
    }
  }
  function mast(x, z, top) {
    at(x, z);
    const p = (h) => [x - h * 0.084, h, z + h * 0.057];
    stem(p(0.09), p(top), 0.102, 0.072, 0x613f36, 0xbf8053, 9);
    stem(p(top - 0.77), p(top - 0.44), 0.094, 0.093, vermilion, 0xee6e36);
    for (const h of [top - 0.82, top - 0.43, top - 0.1, top - 0.03]) {
      stem(p(h), p(h + 0.054), 0.106, 0.106, 0xb0743f, shell, 9);
    }
    const [u, v, w] = p(top);
    pebble(u, v, w, 0.122, 0.218, mango);
    pennant(u, v - 0.24, w, 1.56, 0.43, x, vermilion);
    pennant(u, v - 0.53, w, 1.14, 0.177, x + 0.8, 0xfa9235);
    const end = [x + 0.43, top - 0.75, z + 0.17];
    stem(p(top - 1.23), end, 0.063, 0.043, 0x6c3928, 0xac7341);
    let a = p(top - 0.16);
    for (let i = 1; i <= 7; i++) {
      const t = i / 7,
        h = top - 0.16 - 0.59 * t - 0.21 * sin(PI * t);
      const b = [lerp(u, end[0], t), h, lerp(w, end[2], t)];
      stem(a, b, 0.014, 0.014, shell, mango, 4);
      if (i % 2) pebble(b[0], h - 0.049, b[2], 0.064, 0.112, i === 3 ? jade : mango);
      a = b;
    }
  }

  // The deep bowl is closed on the header layout. Only the submerged
  // rings are visible here. No dry threshold in a water cell.
  function sunkenRings() {
    const { x, z } = door;
    at(x, z);
    for (const r of [1.24, 1.47, 2.34, 2.52, 3.28]) {
      for (let i = 0; i < 80; i++) {
        const a = (tau * i) / 80,
          b = (tau * (i + 0.94)) / 80;
        const spoke = i % 10 === 0;
        if (!spoke && random() < 0.22) continue;
        const c = r > 3 ? 0x2257ad : spoke ? 0x1e6fba : 0x183980;
        const k = next();
        for (const t of [a, b])
          for (const s of [r, r + (spoke ? 0.17 : 0.067)]) {
            const v = z + sin(t) * 0.8 * s;
            const u = x + cos(t) * s + 0.068 * sin(7 * v);
            point(u, surface(u, v) + 0.017, v, c, 1 + 0.17 * wind(u, v));
          }
        quad(k, k + 2, k + 3, k + 1);
      }
    }
  }

  // The stepped tower above the ridge is seen in pieces between the
  // salt needles. Recessed arcades leave open sky between the buttresses.
  function tower(x, z) {
    at(x, z);
    function course(y, radius, h, c) {
      loft(
        x,
        y,
        z,
        radius,
        radius,
        h,
        [
          [0, 0.94, 0x6c5145],
          [0.14, 1, c],
          [0.87, 1, c],
          [1, 0.94, 0xe6bf7d],
        ],
        12,
        PI / 12,
      );
    }
    course(-0.41, 2.48, 2.99, 0xb49069);
    course(0.19, 2.7, 0.43, 0x9f7959);
    course(0.62, 2.61, 0.23, jade);
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      loft(
        x + 2.34 * cos(a),
        0.83,
        z + 2.34 * sin(a),
        0.25,
        0.31,
        1.84,
        [
          [0, 1.47, 0xbe8454],
          [0.17, 1.24, 0xffdc94],
          [0.87, 0.91, 0xd39455],
          [0.92, 1.12, jade],
          [1, 1.34, 0xf2c272],
        ],
        6,
        a,
      );
    }
    for (let level = 0; level < 3; level++) {
      const y = 2.58 + level * 2.67,
        r = 2.61 - level * 0.2;
      course(y, r, 0.32, 0xd4a66a);
      course(y + 0.32, r * 0.97, 0.24, jade);
      course(y + 0.56, r * 0.94, 0.11, mango);
      if (level < 2) course(y + 0.67, r * 0.72, 2.04, 0x644953);
      for (let i = 0; i < 12; i++) {
        const a = ((i + 0.5) * tau) / 12;
        const h = level === 2 ? range(0.27, 1.96) : 2.09;
        const u = x + r * 0.84 * cos(a),
          v = z + r * 0.84 * sin(a);
        loft(
          u,
          y + 0.65,
          v,
          0.31,
          0.28,
          h,
          [
            [0, 1.24, 0xbd874c],
            [0.11, 1.14, shell],
            [0.18, 0.92, 0xc88e55],
            [0.84, 0.77, 0xe1bc82],
            [0.92, 1.22, 0x975d3f],
            [1, 1.38, shell],
          ],
          6,
          a,
        );
        if (i % 3 === 0) garden(u, y + 0.64, v, 0.68, false);
      }
    }
  }

  function entrance() {
    const { x, z } = door;
    tower(x, -3.32);
    for (const [u, v, h] of [
      [30.8, 3.3, 4.17],
      [32.16, 4.8, 3.54],
      [40.3, 4.5, 3.84],
      [43, 2.3, 4.66],
    ])
      needle(u, v, 1.24, h, -0.46);
    at(x, z);
    crag(x, z - 1.32, 1.96, 0.735, 3.16, umber);
    // A shadowed throat set back from the walkable warp. Keep the lower
    // arch open all the way up to the head of the last northbound step.
    for (const side of [-1, 1]) {
      const j = next();
      for (const [u, depth] of [
        [0.76, -0.36],
        [1.45, -0.61],
        [1.42, 0.12],
        [0.76, 0.19],
      ])
        for (const level of [0, 1.31]) point(x + side * u, level, z + depth, level ? 0x573f42 : 0x372c3a);
      for (let i = 0; i < 4; i++) {
        const a = j + i * 2,
          b = j + ((i + 1) % 4) * 2;
        if (side > 0) quad(a, a + 1, b + 1, b);
        else quad(b, b + 1, a + 1, a);
      }
    }
    for (let i = 0; i < 4; i++) {
      const v = z - 0.24 + i * 0.367;
      const r = 0.61 + 0.081 * i;
      loft(
        x + 0.028 * sin(5 * i),
        0.014,
        v,
        r,
        0.223,
        0.052 - i * 0.006,
        [
          [0, 1, 0x85503c],
          [0.68, 0.98, 0xac714e],
          [1, 0.91, mix(0x51424b, 0xe9b880, i / 3)],
        ],
        8,
        0.02,
        0.046,
      );
    }
    const center = point(x, 0.96, z - 0.34, 0x100f28);
    const arch = (angle, r, depth, c) =>
      point(x + cos(angle) * r, 1.29 + 1.15 * sin(angle) * r, z + depth, c);
    for (let i = 0; i <= 20; i++) {
      const a = (i * PI) / 20;
      const k = arch(a, 0.76, -0.36, 0x191635);
      arch(a, 0.76, 0.19, 0x523b44);
      if (i) {
        tri(center, k - 2, k);
        quad(k - 2, k - 1, k + 1, k);
      }
    }
    const q = next();
    for (const [u, y] of [
      [-0.76, 0],
      [0.76, 0],
      [0.76, 1.29],
      [-0.76, 1.29],
    ])
      point(x + u, y, z - 0.355, y ? 0x15132c : 0x2c2437);
    quad(q, q + 1, q + 2, q + 3);
    // Individual arch stones with a shaded intrados and an inset gold
    // key. They stay above the player's head on the last northward step.
    for (let i = 0; i < 11; i++) {
      const key = i === 5,
        h = key ? 1.43 : range(1.19, 1.29);
      const c = key ? jade : pick([0xdda767, 0xebbc79, 0xd29661]);
      const k = next();
      for (const t of [i + 0.018, i + 0.982]) {
        const a = (t * PI) / 11;
        arch(a, 0.725, -0.36, 0x674338);
        arch(a, 0.725, 0.27, 0x865139);
        arch(a, 0.79, 0.34, shell);
        arch(a, h - 0.08, 0.34, c);
        arch(a, h, 0.27, 0xfee09b);
        arch(a, h, -0.37, 0xa77a55);
      }
      for (let j = k; j < k + 5; j++) quad(j, j + 1, j + 7, j + 6);
      for (let j = k + 1; j < k + 5; j++) {
        tri(k, j, j + 1);
        tri(k + 6, j + 7, j + 6);
      }
    }
    for (const side of [-1, 1]) {
      const u = x + side;
      loft(
        u,
        -0.04,
        z,
        0.34,
        0.42,
        1.43,
        [
          [0, 1.05, 0x5a5448],
          [0.19, 1.07, 0xcf9960],
          [0.24, 0.9, shell],
          [0.29, 0.84, jade],
          [0.8, 0.78, 0x289082],
          [0.84, 1, mango],
          [0.9, 1.14, 0xa86b47],
          [1, 1.14, shell],
        ],
        8,
        PI / 8,
      );
      stem([u, 0.45, z + 0.342], [u, 0.98, z + 0.342], 0.045, 0.043, mango, shell);
      crag(x + side * 1.94, z - 0.52, 1.01, 0.97, 2.84, chalk, -0.09);
      garden(x + side * 1.83, 0.23, z + 0.322, 0.548, true);
      garden(x + side * 1.62, 2.55, z - 0.36, 0.91, false);
      palm(x + side * 2.68, 0.21, z - 1.21, side > 0 ? 3.86 : 4.21, side > 0 ? -0.16 : -0.66);
    }
    for (let i = 0; i < 16; i++) {
      const p = (t) => [x + 0.224 * cos(t), 2.54 + 0.224 * sin(t), z + 0.386];
      stem(p((tau * i) / 16), p((tau * (i + 1)) / 16), 0.038, 0.038, mango, shell);
    }
    pebble(x, 2.43, z + 0.393, 0.115, 0.22, mango);
    garden(x - 0.59, 2.86, z - 1.24, 0.967, true);
    garden(x + 0.4, 2.96, z - 1.24, 0.85, false);
    star(x - 1.56, 0.027, z + 1.96, 0.192);
    // Beach cobbles and shell grit stop short of the dismount.
    at(x, z, 1);
    for (let i = 0; i < 170; i++) {
      const u = x + jitter(2.47),
        v = z + range(0.58, 2.58);
      const r = range(0.016, 0.093);
      fleck(u, 0.043, v, r, r * 0.55, jitter(0.44), pick([shell, 0xdf9357, 0xfff0c6]));
      if (i < 28 && abs(u - x) > 1.09 && sand(u, v) > 0.22)
        pebble(u, 0.021, v, range(0.07, 0.21), range(0.055, 0.16), pick([shell, 0xcc9267, 0xc67651]));
    }
  }

  rocks();
  saltCoast();

  mast(1.17, 11.66, 2.26);
  mast(4, 29.81, 1.94);
  mast(21, 16.49, 1.87);
  mast(44.89, 18.72, 2.08);
  // High rollers break in the lee of the northern wall. Use a much
  // lower, intermittent fold across the playable water.
  if (raised) {
    coasts(SAND, swash);
    entrance();
  } else {
    sunkenRings();
  }

  // Clear collision bits inside the reef push the shoreline boulders
  // aside. Close exposed crowns with the same stratified rock as the
  // headlands, after placing the gardens so their seed stays unchanged.
  for (let z = 1; z < height - 1; z++)
    for (let x = 1; x < width - 1; x++) {
      if (tile(x, z) !== 0x71 || solid(x, z) || lay.cover(x, z) >= 0) continue;
      at(x, z);
      crag(x, z, 0.88, 0.86, range(0.48, 0.72), umber);
    }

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
