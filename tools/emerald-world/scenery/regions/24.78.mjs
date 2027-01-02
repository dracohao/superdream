// Sky Pillar • the windward landing
export const name = "Sky Pillar";
// LOCALID_SKY_PILLAR_WALLACE. Graphic 133, movement and visibility belong to the field.
export const actors = { 1: 8 };

// The sea is drawn by shoreline.mjs.
export const shore = {
  kind: "cliff",
  bank: () => () => false,
  beyond: () => true,
  meadow: false,
  sand: (map) => (x, z) => z > 19 && !map.solid(x, z) && !map.water(x, z),
};

export default function landing({ T, root, map, random, path }, lay) {
  const { sin, cos, PI, min, max, abs, exp, floor, hypot, sqrt, round } = Math;
  const { smoothstep: smooth, lerp } = T.MathUtils;
  const tau = PI * 2,
    sq = (v) => v * v,
    bell = (v) => exp(-v * v);
  const rand = (a, b) => lerp(a, b, random());
  const pick = (list) => list[floor(random() * list.length)];
  const { width, height, warps, tile, solid } = map;
  const tower = warps.find((w) => w.to === "24.79");
  const cave = warps.find((w) => w.to === "24.77");
  const deep = 0x15142e,
    ink = 0x252647,
    dusk = 0x42416b,
    slate = 0x5f627e;
  const copper = 0x944d37,
    bronze = 0xc47a42,
    gold = 0xf3b444,
    glint = 0xffe694;
  const petrol = 0x174861,
    jade = 0x187676,
    glaze = 0x37aba0,
    mint = 0x85debb;
  const shale = 0x62465b,
    clay = 0xb36e57,
    shell = 0xffdda3,
    salt = 0xffefbc;
  const fern = 0x237559,
    moss = 0x77a943,
    lime = 0xc2db5b;
  const pigments = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) =>
    paint(a)
      .clone()
      .lerp(paint(b), max(0, min(1, t)));
  const light = (c, s) => paint(c).clone().multiplyScalar(s);

  // Assemble by the compiler's five-tile sectors. Keep the field's soil
  // lighting on the strand and ordinary sun-facing normals on the masonry.
  const groups = new Map();
  function batch(x, z, kind = 0) {
    const span = kind && (x < -0.5 || z < -0.5 || x > width + 0.5 || z > height + 0.5) ? 20 : 5;
    const key = [floor((x + 0.5) / span), floor((z + 0.5) / span), kind, span].join("/");
    if (!groups.has(key)) groups.set(key, { p: [], c: [], i: [], kind });
    return groups.get(key);
  }
  function point(g, x, y, z, c, k = 1) {
    const rgb = paint(c);
    g.c.push(rgb.r * k, rgb.g * k, rgb.b * k);
    return g.p.push(x, y, z) / 3 - 1;
  }
  function face(g, c, points, k) {
    const a = g.p.length / 3;
    for (let i = 0; i < points.length; ++i) {
      point(g, ...points[i], c, k?.[i]);
      if (i > 1) g.i.push(a, a + i - 1, a + i);
    }
  }
  function stitch(g, a, b, n, loop = true) {
    for (let i = 0; i < n - (loop ? 0 : 1); i++) {
      const j = (i + 1) % n;
      g.i.push(a + i, b + i, b + j, a + i, b + j, a + j);
    }
  }
  // Rings wind from east towards south. For a relief the axis points out
  // of the south wall and the second radius runs down the face.
  function turn(x, y, z, profile, n = 12, relief = false) {
    const g = batch(x, z);
    let last;
    for (const [h, r, c, k = 1] of profile) {
      const b = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const a = ((j + 0.5) * tau) / n,
          u = r * cos(a),
          v = r * sin(a);
        point(g, x + u, y + (relief ? -v : h), z + (relief ? h : v), c, k);
      }
      if (last !== undefined) stitch(g, last, b, n);
      last = b;
    }
    for (let j = 2; j < n; j++) g.i.push(last, last + j, last + j - 1);
  }
  function cord(c, points, r, n = 6) {
    const g = batch(points[0][0], points[0][2]);
    let u, last;
    for (let i = 0; i < points.length; i++) {
      const a = new T.Vector3(...points[max(0, i - 1)]);
      const tangent = new T.Vector3(...points[min(i + 1, points.length - 1)]).sub(a).normalize();
      u ??= abs(tangent.y) > 0.94 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
      const v = u.clone().cross(tangent).normalize();
      u = tangent.clone().cross(v);
      const b = g.p.length / 3,
        [x, y, z, w = r] = points[i];
      for (let j = 0; j < n; j++) {
        const t = (tau * j) / n,
          s = w * cos(t),
          f = w * sin(t);
        point(g, x + s * u.x + f * v.x, y + s * u.y + f * v.y, z + s * u.z + f * v.z, c);
      }
      if (i) stitch(g, last, b, n);
      last = b;
    }
  }
  // Polygonal drums with crisp corners and a separately lit cap. Profiles
  // can shear, terrace or flare a footprint without rounding its silhouette.
  function courses(x, z, outline, profile, cap) {
    const g = batch(x, z),
      n = outline.length;
    const ring = ([h, s]) => outline.map(([a, b]) => [x + a * s, h, z + b * s]);
    let row = ring(profile[0]);
    for (let i = 1; i < profile.length; i++) {
      const next = ring(profile[i]),
        c = profile[i][2];
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        face(g, c, [row[j], next[j], next[k], row[k]], [0.78, 1, 1, 0.78]);
      }
      row = next;
    }
    if (cap) face(g, cap, row.reverse());
  }
  function plinth(c, x, y, z, w, h, d, r = 0.07) {
    const a = w * 0.5,
      b = d * 0.5,
      s = min(r, a * 0.55, b * 0.55),
      bevel = min(0.046, h * 0.27);
    const base = [
      [-a + s, -b],
      [a - s, -b],
      [a, -b + s],
      [a, b - s],
      [a - s, b],
      [-a + s, b],
      [-a, b - s],
      [-a, -b + s],
    ];
    courses(
      x,
      z,
      base,
      [
        [y - h / 2, 1],
        [y + h / 2 - bevel, 1, c],
        [y + h / 2, 1 - bevel / max(a, b), light(c, 1.18)],
      ],
      c,
    );
  }
  function gem(x, y, z, w, h, d, c) {
    const g = batch(x, z),
      a = g.p.length / 3;
    point(g, x, y, z + d, c, 1.2);
    for (let j = 0; j < 4; j++)
      point(g, x + w * cos((j * PI) / 2), y + h * sin((j * PI) / 2), z, c, j === 3 ? 0.52 : 0.97);
    for (let j = 0; j < 4; j++) g.i.push(a, a + j + 1, a + ((j + 1) % 4) + 1);
  }

  // The two sand colours and shadow tiles belong to one continuous beach.
  // Cover the brush's default turf including the undersides of the skerries.
  path(
    [
      [0, height / 2],
      [width, height / 2],
    ],
    height,
  );
  const cells = [],
    rocks = [],
    reefs = [],
    shore = [],
    channel = [],
    headlands = [];
  const water = (x, z) =>
    map.water
      ? map.water(x, z)
      : [0x170, 0x172, 0x174, 0x178, 0x179, 0x180, 0x181, 0x189, 0x190, 0x192, 0x198, 0x19a].includes(
          tile(x, z),
        );
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = tile(x, z);
      if (t === 0x150 || t === 0x15a) reefs.push([x + 0.5, z + 0.5]);
      if (water(x, z)) {
        if (solid(x, z)) headlands.push({ x, z });
        else channel.push({ x, z });
        continue;
      }
      if (t >= 0x150 && t < 0x170) continue;
      const pebble = t === 0xe2 || t === 0x2bc;
      if (pebble) rocks.push([x, z]);
      cells.push({ x, z, t, pebble });
    }
  const land = new Set(cells.map((p) => p.x + p.z * width));
  const dry = (x, z) => x >= 0 && x < width && z >= 0 && z < height && land.has(x + z * width);
  for (const { x, z } of cells) {
    if (!dry(x - 1, z) || !dry(x + 1, z) || !dry(x, z - 1) || !dry(x, z + 1)) shore.push([x, z]);
  }
  // Signed distance to the salt line, softened across neighboring cliff
  // tiles. The same wash drives turquoise shallows, froth and damp sand.
  function coast(x, z) {
    let d = 64;
    for (const [a, b] of shore) d = min(d, sq(a - x) + sq(b - z));
    const ripple = 0.074 * sin(6 * x + 2.6 * z) + 0.05 * cos(8 * z - x) + 0.05 * sin(4 * z + 4 * x);
    if (dry(round(x), round(z))) return -max(0.19, 0.54 - sqrt(d), sqrt(d) - 0.36) + ripple;
    return sqrt(d) - 0.61 + ripple;
  }
  // Wear from the cave skirts the western end of the outcrop. No raised
  // steps on Wallace's crossing or the line he takes to the door.
  const walk = [
    [17, 13],
    [17, 14.45],
    [15.4, 14.87],
    [13, 14],
    [12, 12],
    [11.88, 10],
    [13.98, 7.46],
    [14, 5],
  ];
  function trail(x, z) {
    let d = 20;
    for (let j = 1; j < walk.length; j++) {
      const [a, b] = walk[j - 1],
        dx = walk[j][0] - a,
        dz = walk[j][1] - b;
      const t = min(1, max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
      d = min(d, sq(x - a - t * dx) + sq(z - b - t * dz));
    }
    return sqrt(d);
  }
  function sand(x, z) {
    const brush =
      sin(2 * x - z) * cos(3.5 * z + 0.3 * x) + 0.51 * cos(6 * x + 4.2 * z) + 0.27 * sin(10 * x - 6 * z);
    const worn = smooth(trail(x, z) + brush * 0.15, 0.28, 1.84);
    const c = mix(0xf7d590, 0xd99b63, 0.12 + 0.51 * worn + 0.17 * brush);
    const mossy = sin(0.87 * x + z * 1.74) * 0.5 + 0.5 * cos(3 * x + z) + 0.43 * brush;
    c.lerp(paint(0x96ae53), worn * smooth(mossy, 0.33, 1.78) * 0.76);
    const umbra = smooth(x - z + 0.12 * brush, 5.6, 7.9) * (1 - smooth(x - z, 15, 17));
    c.lerp(paint(0x995f5d), umbra * 0.34);
    let ao = 1;
    for (const [a, b] of rocks) ao = min(ao, 0.38 + 0.62 * smooth(hypot(x - a, z - b), 0.2, 0.85));
    const apron = hypot(max(0, abs(x - tower.x) - 2.2), max(0, z - tower.z));
    const ledge = hypot(max(0, abs(x - cave.x) - 2.6), max(0, abs(z - 11.5) - 1.58));
    for (let v = round(z) - 1; v <= round(z) + 1; v++)
      for (let u = round(x) - 1; u <= round(x) + 1; u++) {
        if (dry(u, v) && solid(u, v)) ao = min(ao, 0.49 + 0.51 * smooth(hypot(x - u, z - v), 0.36, 1.22));
      }
    return c.multiplyScalar(
      ao * (0.49 + 0.51 * smooth(min(apron, ledge), 0.02, 0.81)) * (0.97 + 0.055 * brush),
    );
  }
  function tide(x, z, d) {
    const w = sin(z * 4.5 + x * 1.3 + 0.7 * cos(x + z)) + 0.42 * sin(x * 2 - z * 9);
    const sweep = cos(z * 1.2 + 0.4 * sin(x * 0.8)) * 0.32 + 0.23 * sin(x + z * 1.67);
    const blue = mix(0x204889, 0x208fc5, 0.46 + sweep + 0.19 * w);
    blue.lerp(paint(0x2dc6be), 1 - smooth(d + 0.17 * w, 0.28, 3.8));
    return blue.lerp(paint(0xb5f3dc), 0.67 * bell((d - 0.14) * 4));
  }
  // Shared, sub-tile vertices for the high water mark. Outside the island
  // switch to a broad swell, extending past the far edge of the field view.
  for (let v = -40; v < 40; v += 5)
    for (let u = -30; u < 60; u += 5) {
      const near = u >= -5 && u <= 30 && v >= -5 && v <= 25;
      const n = near ? 20 : 4,
        g = batch(u + 2, v + 2, 1);
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          const x = u - 0.5 + (i * 5) / n,
            z = v - 0.5 + (j * 5) / n,
            d = near ? coast(x, z) : 8;
          const c = tide(x, z, d);
          if (d < 0.16) c.lerp(sand(x, z), 1 - smooth(d, -0.24, 0.16));
          const a = point(g, x, 0.012, z, c);
          // The shore draws the south beach.
          if (i && j && z < 18.7) g.i.push(a - n - 2, a - 1, a, a - n - 2, a, a - n - 1);
        }
    }
  // Crests are short tapering strokes, following the prevailing crosswind.
  function crest(x, z, y, w, d, c, a) {
    const g = batch(x, z, 1),
      cs = cos(a),
      sn = sin(a);
    const p = (s, t) => [x + w * cs * s - d * sn * t, y, z + w * sn * s + d * cs * t];
    face(g, c, [p(-1, 0), p(-0.31, 1), p(0.56, 0.84), p(1, -0.38), p(0.14, -0.63)]);
  }
  {
  }

  // Sea purslane, bent sword leaves and copper poppies. The central fold
  // catches the sun while the root sits in cool reflected sky.
  function tuft(x, y, z, size, bloom = false) {
    const g = batch(x, z),
      phase = random() * tau;
    const blue = random() < 0.37;
    const base = blue ? petrol : 0x225546,
      mid = blue ? 0x309781 : fern;
    const tips = blue ? [mint, 0x72c58e, 0xadd875] : [lime, 0x87c84f, 0xe1e56a];
    const count = 6 + floor(random() * 4);
    for (let i = 0; i < count; i++) {
      const a = phase + i * 2.4,
        length = rand(0.38, 0.92) * size;
      const rise = length * rand(0.63, 1.37),
        w = length * rand(0.107, 0.24);
      const tip = pick(tips),
        gain = rand(0.67, 1.14),
        u = sin(a) * w,
        v = -cos(a) * w;
      const dx = length * (0.68 * cos(a) - 0.41),
        dz = length * (sin(a) * 0.57 + 0.12);
      const b = point(g, x, y, z, base, 0.62);
      point(g, x + dx * 0.36 - u, y + rise * 0.62, z + dz * 0.36 - v, mid, gain);
      point(g, x + dx * 0.37, y + rise * 0.71, z + dz * 0.37, mix(mid, tip, 0.42), gain);
      point(g, x + dx * 0.36 + u, y + rise * 0.62, z + dz * 0.36 + v, mid, gain);
      point(g, x + dx, y + rise * rand(0.54, 1.15), z + dz, tip, gain);
      g.i.push(b, b + 1, b + 2, b, b + 2, b + 3, b + 1, b + 4, b + 2, b + 2, b + 4, b + 3);
    }
    if (!bloom) return;
    const coral = random() < 0.53;
    const petal = coral ? 0xff6341 : salt,
      heart = coral ? 0xcb3242 : 0xfdaa2d;
    for (let i = 0; i < 3; i++) {
      const u = x + size * rand(-0.38, 0.17),
        v = z + size * rand(-0.18, 0.16);
      const h = y + size * rand(0.68, 0.93),
        r = rand(0.11, 0.188) * size;
      cord(
        fern,
        [
          [x, y, z],
          [u, h, v],
        ],
        0.012,
        3,
      );
      const b = point(g, u, h, v, heart);
      for (let k = 0; k < 10; k++) {
        const a = (k * PI) / 5 + phase,
          R = k % 2 ? r : r * 0.47;
        point(g, u + R * cos(a), h + R * (0.26 - 0.53 * sin(a)), v + R * sin(a), petal, k % 2 ? 1.27 : 0.7);
        g.i.push(b, b + ((k + 1) % 10) + 1, b + k + 1);
      }
      turn(
        u,
        h + 0.006,
        v,
        [
          [0, r * 0.32, bronze],
          [r * 0.39, r * 0.22, glint],
        ],
        5,
      );
    }
  }
  function vine(x, y, z, h) {
    const g = batch(x, z),
      phase = random() * tau,
      nodes = [];
    const n = max(4, round(h * 9));
    for (let j = 0; j <= n; j++) {
      const f = j / n,
        s = j % 2 ? -1 : 1,
        u = x + 0.059 * sin(phase + f * 6) - 0.14 * f * f,
        v = z + 0.08 * sin(f * PI);
      const k = y - h * f,
        w = rand(0.075, 0.123) * (1.18 - 0.55 * f),
        c = pick([fern, moss, 0x429965]);
      nodes.push([u, k, v]);
      const p = point(g, u, k, v, petrol);
      point(g, u + 0.98 * s * w, k + 0.014, v + w * 0.33, c);
      point(g, u + s * w * 0.64, k - w * 0.76, v + w * 0.92, light(c, 1.25));
      point(g, u - 0.14 * s * w, k - w * 0.85, v + 0.04, c, 0.68);
      point(g, u + s * w * 1.19, k - w * 1.8, v + w * 0.79, mix(c, lime, 0.5));
      g.i.push(p, p + 1, p + 2, p, p + 2, p + 3, p + 1, p + 4, p + 2, p + 2, p + 4, p + 3);
    }
    cord(fern, nodes, 0.015, 4);
  }
  // Limit the edge of a rock along its radius. The player can move
  // between tile centres, so allow for the full width of the lane.
  const open = cells.filter((p) => !solid(p.x, p.z));
  const lanes = open.concat(channel);
  function margin(x, z, u, v) {
    let scale = 1;
    for (const p of lanes) {
      const dx = p.x - x,
        dz = p.z - z;
      if (abs(dx) > abs(u) + 0.46 || abs(dz) > abs(v) + 0.46) continue;
      if ((dx * u < 0 && abs(dx) > 0.46) || (dz * v < 0 && abs(dz) > 0.46)) continue;
      const a = (abs(dx) - 0.46) / max(0.001, abs(u)),
        b = (abs(dz) - 0.46) / max(0.001, abs(v));
      const t = max(a, b);
      if (t > 0 && abs(dz - t * v) <= 0.461 && abs(dx - t * u) <= 0.461) scale = min(scale, t);
    }
    return scale;
  }
  // Irregular beds of rose basalt. Split the profile just under the
  // overhanging lip, with a cool salt stain below it and lichen above.
  const crowns = [];
  function crag(x, y, z, rx, rz, h, green = 0, wet = false) {
    const g = batch(x, z),
      phase = rand(0, tau),
      n = h > 0.93 ? 10 : 8;
    const tilt = rand(-0.15, 0.1),
      shift = rand(-0.117, 0.081);
    const color = wet ? mix(slate, petrol, random()) : mix(shale, clay, rand(0.37, 0.91));
    const upper = wet ? mix(0x55899a, slate, 0.6) : mix(color, 0xf5b67b, rand(0.34, 0.79));
    const cap = mix(upper, moss, green),
      outline = [];
    if (y < 0 && !wet) {
      for (const p of open) {
        if (abs(x - p.x) < rx + 0.24 && z > p.z) {
          const grade = (z > 14 && z < 19) || (x < 15 && z > 10 && z < 12) ? 0.443 : 0.574;
          h = min(h, (z - p.z) * grade + 0.014);
        }
      }
    }
    for (let i = 0; i < n; i++) {
      const a = phase + (tau * (i + rand(-0.16, 0.16))) / n;
      const r = rand(0.89, 1.1) / max(0.82, abs(sin(a)), abs(cos(a)));
      const clip = y < 0 ? margin(x, z, cos(a) * r * rx, sin(a) * r * rz) : 1;
      outline.push([cos(a) * r * clip, sin(a) * r * clip, rand(0.74, 1.21), rand(-0.06, 0.075)]);
    }
    let last;
    const bed = rand(0.33, 0.58);
    const layers =
      h > 0.63
        ? [
            [0, 0.99, wet ? petrol : ink],
            [bed - 0.091, 0.971, color],
            [bed, 0.935, mix(color, upper, 0.28)],
            [bed + 0.018, 0.911, mix(color, ink, 0.77)],
            [bed + 0.052, 0.996, mix(color, ink, 0.31)],
            [bed + 0.126, 0.985, color],
            [0.798, 0.909, mix(upper, color, 0.52)],
            [0.83, 0.904, upper],
            [0.856, 0.852, mix(upper, cap, 0.25)],
            [0.945, 0.781, cap],
            [0.978, 0.66, cap],
          ]
        : [
            [0, 1, wet ? petrol : ink],
            [0.62, 0.962, color],
            [0.88, 0.81, upper],
            [0.97, 0.61, cap],
          ];
    for (const [k, s, c] of layers) {
      const b = g.p.length / 3;
      for (const [dx, dz, gain, lift] of outline) {
        const u = x + rx * (dx * s + shift * k),
          v = z + rz * (dz * s - 0.055 * k);
        // Keep the returns behind the carved jambs of the two openings.
        const door = v > 18 ? 15 : cave.x,
          doorZ = v > 18 ? 20 : cave.z;
        const inMouth = v > doorZ - 0.75 && v < doorZ + 0.7;
        const px =
          inMouth && y < 0 && abs(x - door) > 0.6 && abs(u - door) < 0.728
            ? door + Math.sign(x - door) * 0.728
            : u;
        const pz = inMouth && y < 0 && abs(x - door) <= 0.6 ? min(v, doorZ - 0.71 + 0.04 * k) : v;
        point(g, px, y + h * (k + (lift + tilt * dx) * k), pz, c, gain * (1 - 0.12 * dx));
      }
      if (last !== undefined) stitch(g, last, b, n);
      last = b;
    }
    const mid = point(g, x + shift * rx, y + h * 1.026, z - rz * 0.08, cap, 1.14);
    for (let j = 0; j < n; j++) g.i.push(last + j, mid, last + ((j + 1) % n));
    if (rx > 0.54 && !wet) crowns.push({ g, last, mid, n, cap, green, rx, rz });
    if (green > 0.23) {
      const s = min(rx, rz) * (wet ? 0.46 : 1);
      tuft(x + shift * rx, y + h * 0.93, z - rz * 0.08, rand(0.39, 0.72) * s, random() < 0.43);
      if (green > 0.62) tuft(x - 0.34 * rx, y + h * 0.89, z + rz * 0.09, s * 0.51, true);
    }
  }
  function chip(x, y, z, r, c) {
    const g = batch(x, z),
      a = rand(-0.5, 0.5),
      h = r * rand(0.18, 0.44);
    const b = g.p.length / 3;
    for (let j = 0; j < 6; j++) {
      const t = (j * tau) / 6,
        u = r * cos(t),
        v = r * 0.68 * sin(t);
      point(g, x + u * cos(a) - v * sin(a), y, z + v * cos(a) + u * sin(a), c, 0.51);
    }
    point(g, x + r * 0.19, y + h, z - r * 0.12, c, 1.22);
    for (let j = 0; j < 6; j++) g.i.push(b + j, b + 6, b + ((j + 1) % 6));
  }
  // The little two-by-two reef heads are completely separate from the
  // landing. Foam wraps around them, leaving open water in the channels.
  for (const [x, z] of reefs) {
    lay.stack({ x, z, h: rand(0.9, 1.5), r: 0.86, warm: 0.3, cap: random() < 0.4 ? 0.9 : 0 });
  }
  // Solid sand in the pillar's long shadow belongs to the crag too. The
  // adjacent walkable shadow tiles are kept clear all the way down to z=12.
  const spine = [];
  const cliff = ({ x, z, pebble }) => solid(x, z) && !pebble && !(abs(x - tower.x) <= 2 && z <= tower.z);
  const shelf = cells.filter(cliff);
  function clearance(x, z) {
    let d = 100;
    for (const p of open) d = min(d, sq(p.x - x) + sq(p.z - z));
    return sqrt(d);
  }
  for (const p of shelf) p.depth = clearance(p.x, p.z);
  for (const { x, z, depth } of shelf.sort((a, b) => b.depth - a.depth)) {
    if (abs(x - cave.x) <= 3 && z >= 9 && z <= 13) continue;
    if (abs(x - 15) <= 1 && z >= 19 && z <= 20) continue;
    if (spine.some(([a, b, r]) => hypot(x - a, z - b) < r * 0.8)) continue;
    const east = x > 20,
      north = z < 2,
      front = z >= 16;
    const r = min(1.54, depth - 0.34) * rand(0.92, 1.06);
    const px = x + rand(-0.092, 0.092),
      pz = z + rand(-0.09, 0.09);
    const h = min(
      front ? 0.64 + 0.47 * (depth - 1) : north ? 0.85 : 3.1,
      (0.62 + min(1.8, depth - 1) * 0.97 + 0.41 * cos(z * 1.3 + x * 0.6) + random() * 0.66) *
        (east ? 1.14 : 1),
    );
    const green = smooth(sin(x * 1.65 + z * 0.47) + cos(z * 1.5) + random(), -0.17, 2.2);
    const wet = !front && (x < 6 || x > 24);
    crag(px, -0.09, pz, r, r * rand(0.9, 1.08), h + 0.13, green, wet);
    spine.push([px, pz, r]);
    if (r > 1 || random() < 0.46) {
      const a = rand(0, tau),
        u = x + 0.57 * r * cos(a),
        v = z + 0.57 * r * sin(a);
      if (clearance(u, v) > 0.72) {
        const t = margin(x, z, u - x, v - z);
        crag(
          lerp(x, u, t * 0.91),
          -0.06,
          lerp(z, v, t * 0.91),
          r * 0.63,
          r * 0.58,
          h * rand(0.43, 0.81),
          green * 0.71,
          wet,
        );
      }
    }
  }
  for (const [x, z] of rocks) {
    const h = rand(0.48, 0.7);
    crag(x, -0.04, z, 0.528, 0.5, h + 0.04, rand(0.08, 0.37));
    crag(x - 0.28, -0.027, z + 0.23, 0.257, 0.203, h * 0.49);
    for (let j = 0; j < 4; j++) {
      const a = random() * tau;
      chip(x + 0.48 * cos(a), 0.013, z + 0.45 * sin(a), rand(0.049, 0.126), pick([clay, shale, shell]));
    }
    tuft(x + 0.31, 0.014, z + 0.21, 0.31, random() < 0.58);
  }
  // Drift gardens at the feet of the cliffs, with a clear track through
  // the narrower western pass. Keep the flowers off the actor centres.
  for (const { x, z } of open) {
    if (tile(x, z) === 0xa7) continue;
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2,
        u = x + round(cos(a)),
        v = z + round(sin(a));
      if (!dry(u, v) || !solid(u, v) || (v === tower.z && u === tower.x)) continue;
      const bush = cos(x * 0.99 + z * 2) + sin(x * 0.72 - z * 1.19) > 0.06;
      for (let k = 0; k < 4; k++) {
        const t = rand(-0.43, 0.43),
          r = rand(0.423, 0.501);
        const px = x + r * cos(a) - t * sin(a),
          pz = z + r * sin(a) + t * cos(a);
        if (trail(px, pz) < 0.85) continue;
        if (bush || random() < 0.16) tuft(px, 0.01, pz, rand(0.14, 0.29), k === 0);
        else chip(px, 0.009, pz, rand(0.04, 0.14), pick([shale, clay, 0xd69969]));
      }
    }
    for (let k = 0; k < 9; k++) {
      const u = x + rand(-0.5, 0.5),
        v = z + rand(-0.5, 0.5),
        d = trail(u, v);
      const c = pick([0xf9ce89, 0xd09060, 0xeab476, 0xffe3ad]);
      if (random() < 0.71)
        crest(u, v, 0.016, rand(0.023, 0.145), rand(0.008, 0.038), c, -0.4 + 0.3 * sin(u + v));
      else if (d > 0.54) chip(u, 0.01, v, rand(0.025, 0.096), c);
    }
  }

  // Arch sections run from the left foot over the crown to the right foot.
  // Join successive sections in depth so the reveal really is hollow.
  function arch(x, z, r, spring, rise, bands, n = 14, gap = 0) {
    const g = batch(x, z);
    function section(i, [w, d, c], side) {
      const t = PI * min(1, max(0, (i - 1 + side) / n));
      return [x - (r + w) * cos(t), i === 0 || i === n + 2 ? 0.01 : spring + (rise + w) * sin(t), z + d];
    }
    for (let i = 0; i < n + 2; i++) {
      const offset = gap && i > 0 && i <= n ? gap : 0;
      const k = gap ? rand(0.81, 1.1) : 1;
      for (let j = 1; j < bands.length; j++) {
        const a = bands[j - 1],
          b = bands[j];
        const salt = gap ? 0.5 + 0.5 * cos(i * 3.7 + x) : 0;
        const c = light(mix(b[2], 0x81d9bd, salt * 0.37), k);
        const a0 = section(i, a, offset),
          a1 = section(i + 1, a, -offset);
        const b0 = section(i, b, offset),
          b1 = section(i + 1, b, -offset);
        face(g, c, [a0, a1, b1, b0], [0.88, 1, 1, 0.88]);
        if (offset && j > 1) {
          face(g, c, [a0, b0, [b0[0], b0[1], z - 0.15], [a0[0], a0[1], z - 0.15]], [0.72, 0.71, 0.3, 0.3]);
          face(g, c, [b1, a1, [a1[0], a1[1], z - 0.15], [b1[0], b1[1], z - 0.15]], [0.72, 0.71, 0.3, 0.3]);
        }
      }
    }
  }
  function throat(x, z, r, spring, rise) {
    const g = batch(x, z),
      back = z - 0.56;
    face(
      g,
      deep,
      [
        [x - r, 0, back],
        [x + r, 0, back],
        [x + r, spring + rise, back],
        [x - r, spring + rise, back],
      ],
      [0.55, 0.55, 0.11, 0.11],
    );
    face(
      g,
      ink,
      [
        [x - r, 0.021, back],
        [x - r, 0.021, z + 0.17],
        [x + r, 0.021, z + 0.17],
        [x + r, 0.021, back],
      ],
      [0.19, 1, 1, 0.19],
    );
    arch(
      x,
      z,
      r,
      spring,
      rise,
      [
        [0, -0.57],
        [0, -0.21, deep],
        [0, 0.051, ink],
        [0.12, 0.064, slate],
      ],
      14,
    );
    // Receding bands inside the passage, entirely behind the landing.
    for (let j = 0; j < 3; j++) {
      const d = -0.458 + 0.055 * j,
        u = r * (0.61 + 0.111 * j);
      arch(x, z, u, spring * (0.81 + j * 0.058), rise * (0.61 + 0.12 * j), [
        [0, d - 0.067],
        [0, d, deep],
        [0.026, d, light(petrol, 0.26 + j * 0.18)],
        [0.11, d, ink],
      ]);
    }
  }
  // The cave on the approach has a low saddle behind it. Its back edge
  // falls away under the camera rays from the traversable row at z=8.
  function grotto(x, z, main) {
    const s = main ? 1 : 0.978;
    crag(x, -0.1, z - 1.12, 1.44 * s, 0.47, 1.23 * s, 0.1);
    for (const side of [-1, 1]) {
      crag(x + side * 1.25 * s, -0.1, z - 0.73, 0.61 * s, 0.81, 2.13 * s, 0.24);
      crag(x + side * 1.44 * s, -0.1, z - 0.16, 0.59 * s, 0.548, 1.53 * s, 0.44);
      crag(x + side * 1.29 * s, -0.1, z + 0.109, 0.34 * s, 0.29, 0.82 * s, 0.09);
    }
    // Keep a dark rear wall and the foot of the arch behind the warp.
    const r = 0.705 * s,
      spring = 1.19 * s,
      rise = 0.858 * s;
    throat(x, z, r, spring, rise);
    arch(
      x,
      z,
      r,
      spring,
      rise,
      [
        [0.014, -0.04],
        [0.014, 0.122, shale],
        [0.074, 0.201, clay],
        [0.29, 0.241, 0xd48a65],
        [0.38, 0.131, 0xf8bd81],
        [0.39, -0.37, shale],
      ],
      9,
      0.022,
    );
    if (!main) return;
    arch(
      x,
      z,
      r,
      spring,
      rise,
      [
        [0.011, 0.116],
        [0.027, 0.152, bronze],
        [0.061, 0.19, gold],
      ],
      18,
    );
    for (const side of [-1, 1]) {
      plinth(shale, x + side * 0.91, 0.602, z + 0.094, 0.394, 1.201, 0.427, 0.058);
      plinth(jade, x + side * 0.91, 0.614, z + 0.29, 0.206, 1.153, 0.097, 0.033);
      plinth(bronze, x + side * 0.91, 0.256, z + 0.144, 0.426, 0.151, 0.449, 0.034);
      plinth(ink, x + side * 0.91, 0.12, z + 0.13, 0.474, 0.211, 0.456);
      plinth(petrol, x + side * 0.916, 1.18, z + 0.15, 0.46, 0.16, 0.31);
      plinth(gold, x + side * 0.916, 1.245, z + 0.15, 0.47, 0.047, 0.32);
      gem(x + side * 0.92, 1.06, z + 0.28, 0.088, 0.13, 0.051, glint);
      tuft(x + side * 1.17, 0.035, z + 0.37, 0.53, true);
      vine(x + side * 1.24, 1.57, z + 0.42, side < 0 ? 0.72 : 0.5);
    }
    gem(x, 2.241, z + 0.22, 0.252, 0.373, 0.115, petrol);
    gem(x, 2.248, z + 0.313, 0.161, 0.237, 0.092, gold);
    gem(x, 2.251, z + 0.394, 0.082, 0.119, 0.05, mint);
  }
  for (const [dx, z, rx, rz, h, green] of [
    [-0.08, 9.59, 1.75, 0.88, 0.79, 0.62],
    [1.6, 9.75, 0.79, 0.83, 0.72, 0.38],
    [-1.33, 10.43, 1.25, 1.08, 1.38, 0.24],
    [1.42, 10.74, 1.34, 1.12, 1.47, 0.36],
    [0, 11.37, 1.69, 1.04, 2.13, 0.58],
    [-0.23, 11.83, 1.53, 0.56, 2.7, 0.36],
    [-1.61, 11.87, 1.03, 0.98, 2.04, 0.78],
    [1.57, 11.88, 0.98, 1.01, 2.16, 0.21],
    [-2.53, 11.91, 0.87, 1.22, 1.49, 0.37],
    [2.7, 11.34, 0.77, 1.48, 1.31, 0.69],
    [-2.56, 12.96, 0.88, 0.57, 0.89, 0.8],
    [2.46, 12.79, 0.94, 0.72, 1.05, 0.39],
    [-1.9, 10.07, 0.61, 0.52, 0.66, 0.26],
    [2.98, 10.04, 0.52, 0.61, 0.74, 0.35],
    [1.98, 9.07, 0.52, 0.53, 0.61, 0.26],
  ])
    crag(cave.x + dx, -0.09, z, rx, rz, h, green);
  // Split lintel, spanning only the upper part of the portal.
  crag(cave.x, 2.169, cave.z - 0.406, 1.21, 0.554, 0.66, 0.7);
  grotto(cave.x, cave.z, true);
  // The southern beach has a second 0xa7 graphic, but no warp event.
  crag(15, -0.09, 18.98, 1.4, 0.41, 1.72, 0.39);
  crag(15, 2.07, 19.63, 1.01, 0.43, 0.39, 0.15);
  grotto(15, 20, false);
  for (const [x, y, z, l] of [
    [14.91, 1.45, 12.84, 0.83],
    [15.33, 1.97, 12.44, 0.57],
    [18.36, 2.03, 12.71, 0.65],
    [18.52, 1.97, 12.68, 0.94],
    [19.95, 1.12, 13.22, 0.82],
  ]) {
    vine(x, y, z, l);
    tuft(x, y - 0.13, z - 0.12, 0.39, true);
  }
  // An old setting of the wind rose has almost disappeared under the
  // sand. Each stone has a separate rolled edge and irregular sun wear.
  function arc(x, z, r0, r1, a, b, h, c, n = 8) {
    const g = batch(x, z),
      start = g.p.length / 3;
    for (let i = 0; i <= n; i++) {
      const t = lerp(a, b, i / n),
        u = cos(t),
        v = sin(t);
      point(g, x + r0 * u, h, z + r0 * v, c, 0.78);
      point(g, x + r1 * u, h, z + r1 * v, c, 1.08);
      if (i) {
        const k = start + 2 * i;
        g.i.push(k - 2, k, k + 1, k - 2, k + 1, k - 1);
      }
    }
  }
  function flag(x, z, shape, c, y) {
    const g = batch(x, z),
      a = g.p.length / 3;
    for (const [u, v] of shape) point(g, x + u, 0.011, z + v, shale, 0.6);
    for (const [u, v] of shape) point(g, x + u * 0.928, y, z + v * 0.928, c);
    stitch(g, a, a + shape.length, shape.length);
    face(g, c, shape.map(([u, v]) => [x + 0.928 * u, y, z + 0.928 * v]).reverse());
  }
  function rose(x, z, r, whole) {
    const n = whole ? 28 : 14,
      g = batch(x, z);
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / 28 + 0.008,
        b = (tau * (i + 1)) / 28 - 0.008,
        mid = (a + b) / 2;
      if (i === 4 || (i >= 15 && random() < 0.29)) continue;
      const inner = 0.77 * r,
        outer = r * rand(0.94, 1.03),
        u = 0.88 * r * cos(mid),
        v = 0.88 * r * sin(mid);
      const shape = [
        [inner, a],
        [outer, a],
        [outer, mid],
        [outer, b],
        [inner, b],
      ].map(([s, t]) => [s * cos(t) - u, s * sin(t) - v]);
      flag(x + u, z + v, shape, pick([0xbf855d, 0xdba976, 0xf6cc87, 0xc69378]), rand(0.032, 0.045));
      if (i % 3 !== 0) arc(x, z, r * 0.804, r * 0.842, a, b, 0.048, jade, 3);
      if (i % 2) arc(x, z, r * 0.851, r * 0.869, a, b, 0.049, gold, 3);
    }
    for (let i = 0; i < (whole ? 16 : 8); i++) {
      const a = (i * PI) / 8,
        cs = cos(a) * r,
        sn = sin(a) * r;
      const v = (s, t, h) => [x + s * cs - t * sn, h, z + s * sn + t * cs];
      const d = i % 2 ? 0.49 : 0.706;
      face(g, i % 2 ? bronze : petrol, [
        v(0.18, 0, 0.025),
        v(0.31, 0.065, 0.03),
        v(d, 0, 0.025),
        v(0.31, -0.065, 0.03),
      ]);
      face(g, i % 2 ? glint : glaze, [v(0.18, 0, 0.033), v(0.31, 0.065, 0.034), v(d, 0, 0.033)]);
    }
    arc(x, z, r * 0.55, r * 0.569, 0, whole ? tau : PI, 0.021, bronze, 48);
    arc(x, z, r * 0.157, r * 0.233, 0, whole ? tau : PI, 0.036, gold, 32);
    arc(x, z, r * 0.124, r * 0.157, 0, whole ? tau : PI, 0.035, jade, 32);
  }
  rose(tower.x, tower.z + 1.99, 1.59, true);
  rose(cave.x, cave.z + 0.07, 0.83, false);
  for (let j = 0; j < 43; j++) {
    const k = rand(1.78, 6.28),
      i = floor(k),
      q = k - i;
    const x = lerp(walk[i][0], walk[i + 1][0], q) + rand(-0.64, 0.64);
    const z = lerp(walk[i][1], walk[i + 1][1], q) + rand(-0.64, 0.64);
    if (solid(round(x), round(z))) continue;
    const w = rand(0.11, 0.302),
      a = rand(-0.61, 0.1);
    const shape = Array.from({ length: 7 }, (_, j) => {
      const t = (j * tau) / 7,
        u = cos(t) * rand(0.8, 1.16),
        v = sin(t) * rand(0.49, 0.77);
      return [w * (u * cos(a) - v * sin(a)), w * (v * cos(a) + u * sin(a))];
    });
    flag(x, z, shape, pick([0xedbc7d, 0xf9ce8c, 0xdfa670, 0xe7ae76]), rand(0.023, 0.037));
  }

  // The five-tile tower. Each storey narrows slightly above a belt of
  // projecting green tiles. Paired slots repeat up into the sky.
  const X = tower.x,
    Z = tower.z,
    center = Z - 2.73;
  const octagon = [
    [-1.42, -2.66],
    [1.42, -2.66],
    [2.28, -1.88],
    [2.28, 1.84],
    [1.58, 2.66],
    [-1.58, 2.66],
    [-2.28, 1.84],
    [-2.28, -1.88],
  ];
  // The same salt runs cross several courses. Cut back only the
  // projecting cornice, keeping the load-bearing drum continuous.
  function belt(k, rows, level) {
    const g = batch(X, center);
    const rim = octagon.flatMap(([a, b], i) => {
      const [u, v] = octagon[(i + 1) % 8];
      const cuts = i === 4 ? [0, 0.16, 0.22, 0.36, 0.6, 0.65, 0.69, 0.84] : i % 2 ? [0, 0.43] : [0];
      return cuts.map((t) => [lerp(a, u, t), lerp(b, v, t)]);
    });
    const crest = rows.at(-1)[0];
    let prev;
    for (const [y, s, c] of rows) {
      const row = rim.map(([a, b], j) => {
        const gust = sin(j * 1.63 + level * 2.8);
        const loss = max(0, cos(j * 0.88 - level * 2.4)) * (0.62 + 0.38 * gust);
        const chip = loss * smooth(s, 1.04, 1.08);
        const scale = k * (s - 0.087 * chip);
        const stain = 0.5 + 0.5 * sin(a * 4 + b * 3 + level * 1.8 + 0.38 * (crest - y));
        const top = crest - y < 0.95;
        const hue = top
          ? mix(c ?? ink, 0x9dcbb0, 0.32 * stain + 0.24 * chip)
          : mix(c ?? ink, 0x548e96, 0.32 * stain * stain);
        return [X + a * scale, y - 0.112 * chip, center + b * scale, hue];
      });
      if (prev)
        for (let j = 0; j < row.length; j++) {
          const l = (j + 1) % row.length,
            p = g.p.length / 3;
          for (const m of [j, l]) {
            point(g, ...prev[m].slice(0, 3), row[m][3], 0.76);
            point(g, ...row[m]);
          }
          g.i.push(p, p + 1, p + 2, p + 2, p + 1, p + 3);
        }
      prev = row;
    }
  }
  const front = (k) => center + 2.66 * k;
  function pinion(x, y, z, s, length, c, trim) {
    // Hammered fins rise into a point like the leading edge of a wave.
    const g = batch(x, z),
      a = g.p.length / 3;
    for (let i = 0; i <= 10; i++) {
      const t = i / 10,
        u = x + s * t * length,
        v = y + length * (0.16 * t + 0.49 * t * t * t);
      const d = z - 0.32 * t * t,
        w = length * (0.158 - 0.149 * t * t);
      point(g, u, v - w, d, petrol);
      point(g, u, v + w * 0.23, d + w * 0.51, c);
      point(g, u, v + w * 0.67, d + w * 0.35, trim);
      point(g, u, v + w, d - 0.09, c);
      point(g, u, v - w * 0.8, d - 0.16, ink);
      if (i) stitch(g, a + 5 * i - 5, a + 5 * i, 5);
    }
  }
  function port(x, y, z, s) {
    const g = batch(x, z);
    const outline = [
      [-0.31, -0.39],
      [0.31, -0.39],
      [0.31, 0.17],
      [0.18, 0.37],
      [0, 0.49],
      [-0.18, 0.37],
      [-0.31, 0.17],
    ];
    for (const [scale, depth, c] of [
      [1.29, 0.026, ink],
      [1.14, 0.053, jade],
      [0.93, 0.085, bronze],
      [0.8, 0.093, deep],
    ]) {
      face(
        g,
        c,
        outline.map(([a, b]) => [x + a * scale, y + b * scale, z + depth]),
      );
    }
    gem(x, y + 0.02, z + 0.102, 0.084, 0.27, 0.032, mint);
    plinth(petrol, x, y - 0.43, z + 0.034, 0.92, 0.162, 0.32);
    plinth(gold, x, y - 0.365, z + 0.068, 0.84, 0.045, 0.29);
    pinion(x - s * 0.04, y + 0.58, z + 0.18, s, 0.67, glaze, mint);
  }
  for (let i = 0; i < 5; i++) {
    const k = 1 - i * 0.049,
      low = 2.35 + i * 3.49,
      y = low + 3.49,
      z = front(k);
    belt(
      k,
      [
        [low - 0.1, 0.985],
        [low + 0.28, 1, dusk],
        [low + 0.36, 1.007, slate],
        [low + 0.41, 1.007, ink],
        [low + 1.02, 1.002, dusk],
        [low + 1.06, 0.994, ink],
        [low + 1.59, 0.994, 0x4e5271],
        [low + 1.63, 0.984, ink],
        [y - 0.89, 0.977, dusk],
        [y - 0.74, 0.99, petrol],
        [y - 0.52, 1.075, jade],
        [y - 0.44, 1.088, glaze],
        [y - 0.38, 1.088, bronze],
        [y - 0.308, 1.085, gold],
        [y - 0.26, 1.082, ink],
        [y - 0.16, 1.07, jade],
        [y + 0.014, 0.944, glaze],
        [y + 0.064, 0.928, petrol],
      ],
      i,
    );
    for (const s of [-1, 1]) {
      port(X + s * 0.95 * k, low + 1.764, z, s);
      const px = X + s * 1.65 * k;
      turn(
        px,
        low,
        z - 0.18,
        [
          [-0.035, 0.39, ink],
          [0.23, 0.394, jade],
          [0.34, 0.308, glaze],
          [0.47, 0.28, petrol],
          [1.97, 0.237, jade],
          [2.29, 0.29, glaze],
          [2.38, 0.33, gold],
          [2.5, 0.361, petrol],
          [2.61, 0.384, glaze],
          [2.71, 0.39, jade],
        ],
        10,
      );
      for (const wall of [-1, 1]) {
        const u = X + s * 2.168 * k;
        turn(
          u,
          low,
          center + wall * 1.64 * k,
          [
            [-0.18, 0.31, ink],
            [0.42, 0.36, jade],
            [0.48, 0.316, gold],
            [2.16, 0.28, petrol],
            [2.38, 0.344, glaze],
            [2.6, 0.393, ink],
            [2.88, 0.427, jade],
          ],
          9,
        );
      }
      // Surviving tips lean out over the broken eaves.
      const reach = s < 0 ? [1.47, 0.86, 1.31, 1.04, 0.78] : [1.29, 1.52, 0.81, 1.41, 1.12];
      pinion(X + s * 1.52 * k, y - 0.5, z + 0.144, s, reach[i] * k, glaze, gold);
    }
    for (let j = -5; j <= 5; j++) {
      const u = X + j * 0.28 * k;
      gem(u, y - 0.664, z + 0.173, 0.093, 0.132, 0.062, j % 2 ? bronze : mint);
    }
    gem(X, low + 1.669, z + 0.086, 0.29, 0.697, 0.097, ink);
    gem(X, low + 1.669, z + 0.154, 0.161, 0.429, 0.099, jade);
    gem(X, low + 1.669, z + 0.237, 0.079, 0.212, 0.036, gold);
  }

  // Leave the warp square free inside the thickness of the door. The
  // cartridge switches the seal on entry. Its two leaves sit in the jambs,
  // with the round device above them visible on either visit.
  plinth(ink, X, 1.21, center - 0.26, 4.42, 2.53, 4.62, 0.66);
  throat(X, Z, 0.79, 1.405, 0.955);
  // Let the light from the threshold die away on the ascending treads.
  // The first riser is beyond the player footprint, inside the reveal.
  for (let j = 0; j < 4; j++) {
    const y = 0.077 + j * 0.109,
      z = Z - 0.334 - j * 0.063;
    const gain = 1 - j * 0.206;
    plinth(light(0x346985, gain), X, y, z, 1.22 - j * 0.12, 0.119, 0.083, 0.018);
    plinth(light(0x86dfc9, gain), X, y + 0.041, z + 0.035, 1.17 - j * 0.119, 0.024, 0.026, 0.008);
  }
  for (const s of [-1, 1]) {
    const x = X + 1.55 * s;
    plinth(dusk, x, 1.283, Z - 0.68, 1.558, 2.63, 1.64, 0.21);
    plinth(ink, x, 0.214, Z - 0.7, 1.633, 0.411, 1.74, 0.23);
    plinth(jade, x, 0.428, Z - 0.69, 1.623, 0.09, 1.731, 0.215);
    plinth(copper, X + s * 0.757, 1.061, Z - 0.179, 0.104, 2.11, 0.441, 0.038);
    for (const h of [0.29, 0.61, 1.33]) plinth(gold, X + s * 0.739, h, Z - 0.167, 0.125, 0.071, 0.46);
  }
  arch(
    X,
    Z,
    0.776,
    1.408,
    0.96,
    [
      [0, -0.114],
      [0, 0.154, petrol],
      [0.05, 0.238, gold],
      [0.111, 0.218, bronze],
      [0.15, 0.223, ink],
      [0.33, 0.206, ink],
      [0.401, 0.155, jade],
      [0.43, -0.18, dusk],
    ],
    24,
  );
  arch(
    X,
    Z,
    0.776,
    1.408,
    0.96,
    [
      [0.143, 0.2],
      [0.143, 0.248, petrol],
      [0.193, 0.326, glaze],
      [0.353, 0.294, jade],
      [0.397, 0.219, glaze],
      [0.39, 0.068, dusk],
    ],
    12,
    0.028,
  );
  for (let j = 0; j < 12; j++) {
    const t = ((j + 0.5) * PI) / 12;
    gem(X - 1.028 * cos(t), 1.406 + 1.211 * sin(t), Z + 0.309, 0.059, 0.081, 0.032, gold);
  }
  // Scalloped stone buttresses, ceramic flutes and the first gilded belt.
  for (const s of [-1, 1]) {
    const x = X + s * 1.792,
      z = Z - 0.12;
    plinth(ink, x, 0.21, z, 0.986, 0.419, 1.035, 0.19);
    plinth(jade, x, 0.403, z, 0.998, 0.173, 1.051, 0.19);
    plinth(gold, x, 0.486, z, 0.921, 0.079, 0.973, 0.17);
    turn(
      x,
      0,
      z,
      [
        [0.48, 0.53, petrol],
        [0.581, 0.492, glaze],
        [0.78, 0.389, jade],
        [0.86, 0.392, petrol],
        [2.24, 0.329, dusk],
        [2.291, 0.35, glaze],
        [2.398, 0.425, jade],
        [2.49, 0.447, gold],
        [2.54, 0.446, copper],
        [2.573, 0.465, ink],
        [2.841, 0.503, jade],
        [2.929, 0.561, glaze],
        [3.038, 0.54, petrol],
        [3.101, 0.412, gold],
        [3.19, 0.401, bronze],
      ],
      12,
    );
    for (let j = -2; j <= 2; j++) {
      const u = sin(j * 0.578),
        v = cos(j * 0.578);
      cord(
        j === 0 ? gold : glaze,
        [
          [x + 0.385 * u, 0.804, z + 0.385 * v, 0.043],
          [x + 0.36 * u, 1.206, z + 0.36 * v, 0.067],
          [x + 0.341 * u, 2.173, z + 0.341 * v, 0.045],
          [x + 0.336 * u, 2.319, z + 0.336 * v, 0.06],
        ],
        0.048,
      );
    }
    for (const h of [0.81, 1.437, 2.239]) {
      turn(
        x,
        h,
        z,
        [
          [-0.041, 0.398, bronze],
          [0, 0.412, gold],
          [0.042, 0.397, glint],
        ],
        12,
      );
    }
    gem(x, 1.43, z + 0.392, 0.242, 0.39, 0.081, petrol);
    gem(x, 1.43, z + 0.46, 0.137, 0.266, 0.073, gold);
    gem(x, 1.43, z + 0.527, 0.074, 0.143, 0.04, glint);
    plinth(ink, X + s * 1.037, 0.246, Z + 0.091, 0.59, 0.48, 0.73, 0.091);
    plinth(gold, X + s * 1.037, 0.479, Z + 0.091, 0.562, 0.071, 0.72, 0.089);
    plinth(petrol, X + s * 1.037, 0.632, Z + 0.092, 0.5, 0.225, 0.653, 0.082);
    plinth(ink, X + s * 1.039, 1.361, Z + 0.103, 0.551, 0.21, 0.69, 0.083);
    plinth(gold, X + s * 1.036, 1.438, Z + 0.11, 0.568, 0.078, 0.719, 0.096);
    // Fine stepped gilt inset on the return between arch and colonnade.
    for (const j of [0, 1, 2]) {
      const u = X + s * 1.345,
        h = 1.883 + j * 0.215;
      gem(u, h, Z + 0.152, 0.081, 0.131, 0.028, petrol);
      gem(u, h, Z + 0.176, 0.04, 0.071, 0.018, j === 1 ? glint : glaze);
    }
    // Stepped side fins turn up from the broad sun seal.
    for (let j = 0; j < 3; j++) {
      pinion(
        X + s * (0.38 + j * 0.14),
        3.203 - j * 0.171,
        Z + 0.461 - j * 0.046,
        s,
        1.92 - j * 0.33,
        [glaze, jade, petrol][j],
        j === 1 ? mint : gold,
      );
    }
    tuft(x + 0.33 * s, 0.03, z + 0.406, 0.62, true);
    tuft(x - 0.32 * s, 0.03, z + 0.519, 0.391);
    crag(x + 0.306 * s, -0.063, z + 0.348, 0.267, 0.244, 0.29, 0.43);
  }
  // The seal is a boss of nested beaten metal, inset enamel and a high
  // central cabochon. Keep its cut line readable from the field camera.
  const boss = 3.154;
  turn(
    X,
    boss,
    Z,
    [
      [-0.08, 0.642, ink],
      [0.304, 0.713, petrol],
      [0.442, 0.704, jade],
      [0.493, 0.663, glaze],
      [0.531, 0.651, bronze],
      [0.574, 0.614, glint],
      [0.571, 0.557, gold],
      [0.549, 0.528, copper],
      [0.55, 0.499, ink],
      [0.587, 0.459, petrol],
    ],
    40,
    true,
  );
  for (let j = 0; j < 16; j++) {
    const a = (j * tau) / 16;
    gem(X + 0.408 * cos(a), boss + 0.408 * sin(a), Z + 0.573, 0.049, 0.063, 0.034, j % 2 ? glaze : glint);
  }
  plinth(gold, X, boss, Z + 0.597, 1.242, 0.121, 0.072, 0.03);
  turn(
    X,
    boss,
    Z,
    [
      [0.622, 0.319, ink],
      [0.699, 0.309, gold],
      [0.735, 0.251, glint],
      [0.74, 0.215, petrol],
      [0.779, 0.18, glaze],
      [0.837, 0.126, mint],
      [0.865, 0.064, 0xe7ffcd],
    ],
    28,
    true,
  );
  gem(X, 2.575, Z + 0.443, 0.214, 0.286, 0.128, gold);
  gem(X, 2.557, Z + 0.571, 0.096, 0.149, 0.032, glint);
  gem(X, 3.849, Z + 0.252, 0.151, 0.37, 0.111, gold);
  // Wind chimes and split silk tails pulled to the west. Each ribbon has
  // its own camber, edge piping and a taper that rolls out into the wind.
  function streamer(x, y, z, length, c, phase) {
    const g = batch(x, z),
      a = g.p.length / 3;
    for (let i = 0; i <= 14; i++) {
      const t = i / 14,
        p = t * 8 + phase;
      const u = x - length * (0.41 * t + 0.59 * t * t),
        v = y - 0.46 * sin(PI * t * 0.77) - 0.14 * t + 0.124 * t * sin(p);
      const d = z + 0.12 * t + 0.139 * sin(p) * t,
        w = 0.083 * sin(PI * (0.12 + t * 0.856));
      for (const k of [-1, -0.71, 0.61, 1]) {
        point(
          g,
          u,
          v + k * w,
          d + 0.048 * cos(k * 1.6) + w * k * cos(p),
          abs(k) === 1 ? gold : c,
          0.88 + 0.18 * sin(p + k),
        );
      }
      if (i) stitch(g, a + i * 4 - 4, a + i * 4, 4, false);
    }
  }
  for (const s of [-1, 1]) {
    const x = X + s * 2.27,
      z = Z + 0.096;
    cord(
      bronze,
      [
        [x, 4.328, z],
        [x, 3.82, z],
        [x - 0.055, 3.44, z + 0.052],
      ],
      0.021,
    );
    turn(
      x - 0.055,
      3.28,
      z + 0.052,
      [
        [-0.088, 0.196, bronze],
        [-0.049, 0.201, glint],
        [0.002, 0.185, gold],
        [0.071, 0.137, jade],
        [0.234, 0.115, glaze],
        [0.279, 0.065, gold],
      ],
      10,
    );
    gem(x - 0.073, 3.146, z + 0.11, 0.063, 0.117, 0.042, gold);
    streamer(x - 0.068, 3.13, z + 0.105, s === 1 ? 0.71 : 1.27, 0xe65034, s);
    streamer(x - 0.068, 3.11, z + 0.071, s === 1 ? 0.51 : 0.96, glaze, s * 1.7);
    if (s < 0) {
      vine(x + 0.19, 3.44, z + 0.076, 1.17);
      vine(x + 0.069, 3.51, z + 0.055, 0.834);
    }
  }
  for (const [i, h] of [
    [-2, 0.042],
    [-1, 0.046],
    [0, 0.05],
    [1, 0.046],
    [2, 0.042],
  ]) {
    const stone = mix(0x4a6576, 0xe4a461, 0.97 - 0.38 * abs(i));
    if (i) plinth(stone, X + i * 0.339, h * 0.46, Z + 0.258, 0.332, h, 0.801, 0.059);
    else {
      // Set a small enamel lozenge directly into the middle tread.
      // The brass bezel and the stone share the same perimeter.
      const z = Z + 0.258,
        g = batch(X, z),
        y = h * 0.96;
      const lip = [
        [-0.107, -0.4],
        [0.107, -0.4],
        [0.166, -0.341],
        [0.166, 0.341],
        [0.107, 0.4],
        [-0.107, 0.4],
        [-0.166, 0.341],
        [-0.166, -0.341],
      ];
      courses(X, z, lip, [
        [-0.002, 1],
        [y - 0.014, 1, bronze],
        [y, 0.965, gold],
      ]);
      const start = g.p.length / 3;
      for (const [u, v] of lip) point(g, X + 0.965 * u, y, z + 0.965 * v, stone);
      for (const [r, lift, c] of [
        [1, 0, bronze],
        [0.89, 0.006, glint],
        [0.72, 0.007, petrol],
      ]) {
        const a = g.p.length / 3;
        for (const [u, v] of [
          [0, -0.31],
          [0.129, 0],
          [0, 0.239],
          [-0.129, 0],
        ])
          point(g, X + r * u, y + lift, z + r * v, c);
        if (r === 1) {
          // Join each pair of clipped corners to one point of the kite.
          for (let j = 0; j < 4; j++) {
            const b = start + 2 * j,
              end = start + ((2 * j + 2) % 8);
            g.i.push(b, a + j, b + 1, b + 1, a + j, end, end, a + j, a + ((j + 1) % 4));
          }
        } else stitch(g, a - 4, a, 4);
      }
      const tip = point(g, X, y + 0.016, z - 0.031, mint);
      for (let j = 0; j < 4; j++) g.i.push(tip - 4 + j, tip, tip - 4 + ((j + 1) % 4));
    }
    plinth(gold, X + i * 0.339, h + 0.009, Z + 0.549, 0.294, 0.02, 0.05, 0.016);
  }

  // Lichen, salt flakes and ribbons of sea oats are sampled on the actual
  // sloping triangles of the rock caps. Bias the growth to the lee side.
  function oats(x, y, z, s) {
    const g = batch(x, z);
    for (let j = 0; j < 10; j++) {
      const phase = rand(-1, 1),
        r = s * rand(0.4, 1.09);
      const u = x + rand(-0.21, 0.21) * s,
        v = z + rand(-0.28, 0.28) * s;
      const tip = u - r * rand(0.3, 1.04),
        w = r * 0.092;
      const b = point(g, u - w, y - 0.021, v, petrol);
      point(g, u + w, y - 0.021, v, fern);
      point(g, lerp(u, tip, 0.28) - w * 0.61, y + r * 0.63, v + phase * r * 0.19, moss);
      point(g, lerp(u, tip, 0.28) + w * 0.61, y + r * 0.63, v + phase * r * 0.19, lime);
      point(g, tip, y + r * 0.86, v + phase * r * 0.5, j % 4 ? lime : glint);
      g.i.push(b, b + 1, b + 2, b + 2, b + 1, b + 3, b + 2, b + 3, b + 4);
    }
  }
  for (const { g, last, mid, n, cap, green, rx, rz } of crowns) {
    const read = (i) => new T.Vector3().fromArray(g.p, 3 * i);
    const origin = read(mid),
      s = min(rx, rz);
    const height = origin.z > 15 && origin.z < 18 ? 0.52 : 1;
    const leafy = green > 0.26 || sin(origin.x * 1.31 + origin.z) * 0.5 + green > 0.41;
    const stain = leafy ? mix(fern, moss, rand(0.07, 0.68)) : mix(shale, cap, 0.51);
    for (let j = 0; j < n; j++) {
      const a = read(last + j),
        b = read(last + ((j + 1) % n));
      const shadow = 0.5 + 0.5 * cos((j * 2 * PI) / n + origin.z);
      if (shadow < 0.21) continue;
      function pos(u, v) {
        const p = a.clone().lerp(b, u).lerp(origin, v);
        return [p.x, p.y + 0.007, p.z];
      }
      const c = mix(cap, stain, shadow * rand(0.32, 0.71));
      const edge = rand(0.12, 0.31),
        t = rand(0.23, 0.77);
      face(g, c, [
        pos(t - 0.21, 0.11),
        pos(t - 0.09, edge + 0.047),
        pos(t + 0.29, edge),
        pos(t + 0.22, 0.082),
      ]);
      const u = rand(0.18, 0.81),
        f = rand(0.44, 0.8);
      face(g, light(cap, 1.2), [pos(u - 0.16, f), pos(u + 0.03, f + 0.047), pos(u + 0.18, f - 0.017)]);
      if (!leafy || shadow < 0.59 || s < 0.49 || random() < 0.25) continue;
      const [x, y, z] = pos(0.58, 0.19);
      if (j % 2) oats(x, y, z, s * height * rand(0.25, 0.55));
      else tuft(x, y - 0.047, z, s * height * rand(0.29, 0.52), random() < 0.32);
    }
  }

  // Broken wind standards on the headlands. The old halyards bow with
  // the same gust as the chimes on the gate. Their feet are sunk in rock.
  function standard(x, z, top, cloth) {
    const g = batch(x, z);
    turn(
      x,
      top,
      z,
      [
        [-2.56, 0.402, ink],
        [-1.18, 0.385, dusk],
        [-0.46, 0.314, petrol],
        [-0.36, 0.36, jade],
        [-0.31, 0.368, gold],
        [-0.263, 0.37, copper],
        [-0.226, 0.394, petrol],
        [-0.154, 0.49, glaze],
        [-0.074, 0.496, jade],
        [0, 0.45, mint],
      ],
      8,
    );
    for (let i = -1; i <= 1; i++) {
      const u = x + 0.22 * i,
        v = z + (i ? 0.24 : 0.317);
      gem(u, top - 0.749, v, 0.084, 0.32, 0.055, glaze);
      gem(u, top - 0.716, v + 0.054, 0.045, 0.139, 0.021, gold);
    }
    turn(
      x,
      top,
      z,
      [
        [0, 0.318, ink],
        [0.061, 0.307, bronze],
        [0.148, 0.237, gold],
        [0.19, 0.154, petrol],
        [0.274, 0.133, jade],
        [0.81, 0.091, glaze],
        [0.85, 0.128, gold],
        [0.89, 0.105, copper],
        [1.11, 0.016, glint],
      ],
      9,
    );
    const end = rand(1.12, 1.59);
    // Double hem and a cut-away swallowtail.
    for (let k = 0; k < 2; k++) {
      const start = g.p.length / 3,
        s = k ? 1 : -1;
      for (let j = 0; j <= 14; j++) {
        for (const f of [0, 0.61, 0.81, 1]) {
          const t = j / 14,
            u = t * end * (1 - (1 - f) * t * t * t * 0.23);
          const wave = 5.7 * u + 0.72 * top;
          const y = top + 0.591 - 0.08 * u + 0.175 * sin(wave) * t;
          const v = z + 0.134 + 0.17 * sin(u * 4.04) + 0.073 * f * cos(wave);
          const c = f === 1 || (j > 3 && j < 6 && f === 0) ? glint : cloth;
          point(g, x - u, y + s * f * 0.18, v, c, 0.87 + 0.26 * cos(wave));
        }
        if (j) {
          const b = start + 4 * j;
          stitch(g, k ? b : b - 4, k ? b - 4 : b, 4, false);
        }
      }
    }
    streamer(x, top + 0.347, z + 0.112, 0.91, glaze, z);
    vine(x - 0.21, top - 0.042, z + 0.445, 1.02);
    tuft(x + 0.268, top - 0.052, z + 0.123, 0.41, true);
  }
  standard(6.43, 7.78, 3.19, 0xe54a2e);
  standard(18.68, 4.95, 2.576, 0xee5730);
  standard(22.48, 12.19, 2.97, 0xe86934);

  // A handful of corner tiles have ocean behaviour and solid collision.
  for (const { x, z } of headlands) crag(x, -0.075, z, 0.636, 0.62, rand(0.62, 1.18), 0.19, true);
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const [key, { p, c, i, kind }] of groups) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geometry.setIndex(i);
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, material);
    mesh.name = "Sky Pillar / " + key;
    if (kind) mesh.userData.fieldMaterial = kind;
    root.add(mesh);
  }
}
