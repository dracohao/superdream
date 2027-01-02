// Cave of Origin · the tide gate. The escort ends outside in Sootopolis.
export const name = "Cave of Origin";
export const indoor = true;
export const actors = {};

export default function entrance({ T, root, map, random }) {
  const { PI, sin, cos, atan2, sqrt, hypot, abs, exp, min, max, floor } = Math;
  const TAU = PI * 2,
    smooth = T.MathUtils.smoothstep;
  const range = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const bell = (t) => exp(-t * t);
  const sq = (t) => t * t;
  const sat = (t) => min(1, max(0, t));
  const { x: axis, z: north } = map.warps.find((w) => w.to === "24.38");
  const { z: south } = map.warps.find((w) => w.to === "0.7");
  const mid = (north + south) / 2,
    sides = [-1, 1];
  // Use coordinates across the causeway relative to the common warp axis.
  let edge = 0.5;
  while (axis + edge + 0.5 < map.width && !map.solid(axis + edge + 0.5, floor(mid))) edge++;
  const pigments = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), sat(t));
  const tint = (c, k) => paint(c).clone().multiplyScalar(k);
  const ink = 0x132041,
    deep = 0x153763,
    blue = 0x226796,
    turquoise = 0x33bfbe;
  const foam = 0xacf5e7,
    shell = 0xfff0cb,
    pearl = 0xfffcdf,
    silver = 0x92b7ce;
  const bronze = 0x9c552d,
    gold = 0xf4ad46,
    gilt = 0xffdf82,
    coral = 0xe96543;

  // The walk uses the field's contact-shadow material. Split by length so
  // the opposite gate and its planting can leave the camera frustum.
  const batches = new Map();
  let batch;
  function use(z, kind = 0) {
    const key = floor((z + 0.5) / 5) * 10 + kind;
    if (!batches.has(key)) batches.set(key, { p: [], c: [], i: [], kind });
    batch = batches.get(key);
  }
  const count = () => batch.p.length / 3;
  function vertex(x, y, z, c, k = 1) {
    const a = paint(c);
    batch.c.push(a.r * k, a.g * k, a.b * k);
    return batch.p.push(axis + x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    batch.i.push(a, b, d, b, c, d);
  }
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, p, down = false) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (down) batch.i.push(a + i, a + j, p);
      else batch.i.push(a + i, p, a + j);
    }
  }
  // Turn mouldings and cut-stone drums on a common axis. Each stop gives
  // elevation, radius, pigment, then optional flute depth and brightness.
  function turn(x, y, z, profile, n = 12, ratio = 1, phase = 0, flutes = n / 2) {
    let row;
    for (const [h, r, c, d = 0, k = 1] of profile) {
      const b = count();
      for (let i = 0; i < n; i++) {
        const a = (TAU * i) / n,
          rib = d * (1 - cos(a * flutes)) * 0.5;
        vertex(
          x + r * (1 - rib) * cos(a + phase),
          y + h,
          z + r * ratio * (1 - rib) * sin(a + phase),
          c,
          k * (1 - rib * 2.4),
        );
      }
      if (row !== undefined) join(row, b, n);
      row = b;
    }
    const [h, , c, , k = 1] = profile.at(-1);
    cap(row, n, vertex(x, y + h, z, c, k));
  }
  function bead(x, y, z, w, h, d, c, n = 8) {
    const rings = n >= 10 ? 8 : n <= 7 ? 3 : 4;
    let row;
    for (let i = 1; i < rings; i++) {
      const a = PI * (i / rings - 0.5),
        b = count();
      for (let j = 0; j < n; j++) {
        const u = (TAU * j) / n;
        vertex(
          x + w * cos(a) * cos(u),
          y + h * sin(a),
          z + d * cos(a) * sin(u),
          c,
          0.83 + 0.25 * sin(a) + 0.08 * sin(u),
        );
      }
      if (i > 1) join(row, b, n);
      else cap(b, n, vertex(x, y - h, z, c, 0.54), true);
      row = b;
    }
    cap(row, n, vertex(x, y + h, z, c, 1.1));
  }
  // A parallel frame keeps the grooves continuous through a curling volute.
  function tube(nodes, n = 6) {
    const line = nodes.map((p) => new T.Vector3(...p.slice(0, 3)));
    let axis = new T.Vector3(0, 0, 1);
    for (let i = 0; i < nodes.length; i++) {
      const [x, y, z, r, c] = nodes[i],
        b = count();
      const t = (line[i + 1] || line[i])
        .clone()
        .sub(line[i - 1] || line[i])
        .normalize();
      if (abs(axis.dot(t)) > 0.98) axis.set(1, 0, 0);
      const side = axis.clone().cross(t).normalize();
      axis = t.clone().cross(side);
      for (let j = 0; j < n; j++) {
        const a = (TAU * j) / n,
          u = cos(a) * r,
          v = sin(a) * r;
        vertex(x + axis.x * u + side.x * v, y + axis.y * u + side.y * v, z + axis.z * u + side.z * v, c);
      }
      if (i) join(b - n, b, n);
      if (!i || i === nodes.length - 1) cap(b, n, vertex(x, y, z, c), !i);
    }
  }

  // Limestone worn to warm sand down the centre. The two darker 31b
  // shoulders run all the way to the south cut. Darken the joints locally
  // and carry the blue bounce from the springs up under the jambs.
  const posts = [north + 3.4, mid, south - 3.4];
  function paving(x, z) {
    const u = abs(x),
      v = abs(z - mid);
    const mottle = sin(5 * z + 1.8 * x) * cos(6 * x - z) + 0.32 * sin(21 * x - 7 * z);
    const shoulder = smooth(u + 0.05 * mottle, 1.31, 2.14);
    const c = mix(0xe6bf92, 0x55839a, shoulder);
    c.lerp(paint(0xacbae0), 0.54 * (1 - smooth(z, north + 1, mid)));
    const jamb = smooth(u, 0.39, 1.12) * (1 - smooth(7.5 - v, 0, 1.42));
    c.lerp(paint(0x244466), max(0.73 * smooth(u, 2.1, edge), 0.84 * jamb));
    c.multiplyScalar(0.93 + 0.077 * mottle + 0.058 * sin(2.8 * x - 3.1 * z));
    for (const p of posts) c.multiplyScalar(1 - 0.48 * bell((z - p) / 0.72) * bell((u - edge) / 0.46));
    return c;
  }
  // Clip irregular flagstones against their neighbours. The under-bed
  // shows in the hairline gaps between rolled, chipped rims.
  const sites = [];
  for (let i = 0; i < 19; i++)
    for (let j = 0; j < 5; j++)
      sites.push([j - 2 + range(-0.4, 0.4), north + 0.88 + i * 0.79 + range(-0.28, 0.28)]);
  function flagstone(x, z) {
    let loop = [
      [-edge, north + 0.5],
      [edge, north + 0.5],
      [edge, south + 0.51],
      [-edge, south + 0.51],
    ];
    for (const [u, v] of sites) {
      const dx = u - x,
        dz = v - z;
      if ((!dx && !dz) || abs(dx) > 3 || abs(dz) > 3) continue;
      const clip = ([a, b]) => dx * (a - 0.5 * (x + u)) + dz * (b - 0.5 * (z + v));
      const out = [];
      for (let k = 0; k < loop.length; k++) {
        const p = loop[k],
          q = loop[(k + 1) % loop.length],
          a = clip(p),
          b = clip(q);
        if (a <= 0) out.push(p);
        if (a > 0 !== b > 0) out.push(p.map((r, j) => r + ((q[j] - r) * a) / (a - b)));
      }
      loop = out;
    }
    use(z, 6);
    const tone = range(0.88, 1.09),
      h = range(-0.008, -0.004);
    const rim = [];
    for (let i = 0; i < loop.length; i++) {
      const [a, b] = loop[i],
        [u, v] = loop[(i + 1) % loop.length];
      const n = Math.ceil(hypot(u - a, v - b) / 0.145);
      for (let k = 0; k < n; k++)
        rim.push([a + ((u - a) * k) / n, b + ((v - b) * k) / n, range(0.055, 0.128)]);
    }
    // Near-coincident bisectors can make a submillimetre edge.
    for (let i = rim.length - 1; i >= 0; i--) {
      const [a, b] = rim[i],
        [u, v] = rim[(i + 1) % rim.length];
      if (hypot(u - a, v - b) < 0.006) rim.splice(i, 1);
    }
    const n = rim.length;
    let row;
    for (const [f, y, k] of [
      [0.009, -0.025, 0.31],
      [0.023, h - 0.01, 0.73],
      [0.075, h, 1.02],
      [0.47, h + 0.002, 1],
    ]) {
      const b = count();
      for (const [u, v, chip] of rim) {
        const t = f === 0.075 ? chip : f,
          a = u + t * (x - u),
          d = v + t * (z - v);
        vertex(a, y, d, paving(a, d), k * tone);
      }
      if (row !== undefined) join(row, b, n);
      row = b;
    }
    cap(row, n, vertex(x, h + 0.003, z, paving(x, z), tone));
  }
  use(mid, 6);
  const bed = vertex(-edge, -0.019, north + 0.352, 0x60505a);
  vertex(-edge, -0.019, south + 0.481, 0x60505a);
  vertex(edge, -0.019, south + 0.481, 0x60505a);
  vertex(edge, -0.019, north + 0.352, 0x60505a);
  quad(bed, bed + 1, bed + 2, bed + 3);
  for (const [x, z] of sites) flagstone(x, z);

  // Flat inlays follow a curve. All depths are resolvable after the field
  // compiler quantizes the room to 768 subdivisions per tile.
  function ribbon(line, h, c) {
    for (let i = 0; i < line.length; i++) {
      const [x, z, r, k = 1] = line[i],
        a = line[max(i - 1, 0)],
        b = line[min(i + 1, line.length - 1)];
      const angle = atan2(b[1] - a[1], b[0] - a[0]),
        u = sin(angle) * r,
        v = cos(angle) * r;
      const p = vertex(x - u, h, z + v, c, k);
      vertex(x + u, h, z - v, c, k);
      if (i) quad(p - 2, p, p + 1, p - 1);
    }
  }
  function disc(x, z, r, h, c, n = 48) {
    const row = count();
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n;
      vertex(x + r * cos(a), h, z + r * sin(a), c, 0.93 + 0.08 * sin(3 * a + 0.8));
    }
    cap(row, n, vertex(x, h, z, c, 1.04));
  }
  function diamond(x, z, w, d, a, h, c) {
    const b = count();
    for (const [u, v] of [
      [w, 0],
      [0, -d],
      [-w, 0],
      [0, d],
    ])
      vertex(x + u * cos(a) - v * sin(a), h, z + v * cos(a) + u * sin(a), c);
    quad(b, b + 1, b + 2, b + 3);
  }
  function band(z) {
    return 1.53 + 0.46 * bell((z - mid) / 1.36);
  }
  for (const s of sides) {
    use(mid, 6);
    for (const [off, r, h, c] of [
      [0, 0.129, 0.002, deep],
      [0, 0.099, 0.005, blue],
      [-0.087, 0.014, 0.008, gilt],
      [0.084, 0.013, 0.008, gold],
    ]) {
      ribbon(
        Array.from({ length: 101 }, (_, i) => {
          const z = north + 0.51 + i * 0.1498;
          return [s * (band(z) + off), z, r, 0.89 + 0.12 * sin(3 * z)];
        }),
        h,
        c,
      );
    }
    for (let j = 0; j < 30; j++) {
      const z = north + 0.76 + 0.499 * j;
      diamond(
        s * band(z),
        z,
        0.058,
        0.154,
        -s * (band(z + 0.1) - band(z - 0.1)) * 5,
        0.009,
        j % 3 ? foam : gold,
      );
    }
  }
  // Cloisonné tide seal. A curling breaker passes in front of the sun,
  // with the rays and little foam pearls set individually into the stone.
  use(mid, 6);
  for (const [r, h, c] of [
    [1.47, 0.002, bronze],
    [1.435, 0.005, gilt],
    [1.38, 0.008, deep],
    [1.205, 0.011, gold],
    [1.162, 0.014, 0x508f9c],
    [1.115, 0.017, 0xffdfa1],
  ])
    disc(0, mid, r, h, c, 80);
  for (let i = 0; i < 36; i++) {
    const a = (TAU * i) / 36;
    diamond(
      1.29 * cos(a),
      mid + 1.29 * sin(a),
      i % 3 ? 0.052 : 0.081,
      0.091,
      a,
      0.012,
      i % 3 ? turquoise : gilt,
    );
  }
  for (let i = 0; i <= 10; i++) {
    const a = -PI + i * 0.3;
    diamond(0.424 + 0.464 * cos(a), mid - 0.289 + 0.464 * sin(a), 0.109, 0.042, a, 0.02, 0xea964d);
  }
  disc(0.424, mid - 0.289, 0.384, 0.022, bronze);
  disc(0.424, mid - 0.289, 0.35, 0.025, coral);
  disc(0.424, mid - 0.289, 0.237, 0.028, 0xff9341);
  // The breaker curls back on itself, then sweeps into a second,
  // smaller swell at the east rim. Close the silhouette along the dial.
  const wave = new T.Path();
  wave.moveTo(-1.112, 0);
  wave.bezierCurveTo(-0.89, -0.13, -0.83, -0.61, -0.414, -0.58);
  wave.bezierCurveTo(-0.183, -0.56, -0.051, -0.369, -0.099, -0.122);
  wave.bezierCurveTo(-0.256, -0.365, -0.482, -0.228, -0.46, -0.042);
  wave.bezierCurveTo(-0.418, 0.289, -0.067, 0.476, 0.426, 0.228);
  wave.bezierCurveTo(0.676, 0.102, 0.91, 0.064, 1.112 * cos(0.204), 1.112 * sin(0.204));
  const outline = wave.getPoints(14);
  for (let i = 1; i < 40; i++) {
    const a = 0.204 + ((PI - 0.204) * i) / 40;
    outline.push(new T.Vector2(1.112 * cos(a), 1.112 * sin(a)));
  }
  const start = count();
  for (const p of outline) vertex(p.x, 0.029, mid + p.y, mix(deep, blue, 0.9 - 0.69 * p.y));
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(outline, []))
    batch.i.push(start + a, start + c, start + b);
  function current(x, z, u, v, a, b, e, f, w, c, h) {
    const line = new T.CubicBezierCurve(
      new T.Vector2(x, z),
      new T.Vector2(u, v),
      new T.Vector2(a, b),
      new T.Vector2(e, f),
    );
    ribbon(
      line.getPoints(24).map((p, i) => [p.x, mid + p.y, 0.003 + w * sin((PI * i) / 24)]),
      h,
      c,
    );
  }
  current(-0.683, -0.281, -0.89, 0.32, -0.18, 1.29, 0.922, 0.344, 0.115, turquoise, 0.032);
  current(-0.54, -0.113, -0.51, 0.46, 0.094, 0.664, 0.759, 0.222, 0.052, 0x52dacf, 0.032);
  current(-1.027, 0.157, -0.95, 0.589, -0.51, 1.047, 0.06, 1.056, 0.052, 0x41a4ba, 0.032);
  current(-0.991, -0.037, -0.632, -0.664, -0.25, -0.637, -0.121, -0.175, 0.083, foam, 0.032);
  current(-0.475, -0.054, -0.336, 0.519, 0.104, 0.382, 0.656, 0.179, 0.018, pearl, 0.035);
  current(-0.744, -0.19, -0.834, 0.371, -0.216, 1.27, 0.785, 0.462, 0.015, gilt, 0.035);
  for (const [x, z, r] of [
    [-0.901, -0.247, 0.066],
    [-0.793, -0.367, 0.084],
    [-0.652, -0.474, 0.12],
    [-0.473, -0.531, 0.127],
    [-0.31, -0.473, 0.098],
    [-0.195, -0.381, 0.084],
    [-0.126, -0.266, 0.063],
    [-0.597, -0.719, 0.044],
    [-0.343, -0.721, 0.058],
    [-0.117, -0.503, 0.039],
    [-0.139, -0.043, 0.035],
    [0.641, 0.196, 0.091],
    [0.751, 0.146, 0.062],
    [0.84, 0.108, 0.043],
    [0.934, 0.129, 0.027],
    [0.371, 0.468, 0.037],
    [0.536, 0.386, 0.025],
  ])
    disc(x, mid + z, r, 0.038, pearl, 12);
  // Flecks of mica, shell chips and little breaks in the paving.
  for (let i = 0; i < 610; i++) {
    const x = range(-edge, edge),
      z = range(north + 0.56, south + 0.46);
    if (hypot(x, z - mid) < 1.51 || abs(abs(x) - band(z)) < 0.15) continue;
    use(z, 6);
    const r = range(0.009, 0.046) * (abs(x) < 1.3 ? 0.67 : 1);
    diamond(x, z, r * 1.58, r * 0.68, range(-0.8, 0.8), 0.002, tint(paving(x, z), pick([0.61, 0.75, 1.39])));
  }

  // Stairs start beyond the traveller's level landing. The deep end of
  // each flight dissolves into a different light. Bow the worn leading
  // edges and roll the nosing over into the shadow of the next riser.
  for (const s of sides) {
    const z = s < 0 ? north : south;
    use(z, 6);
    const total = s < 0 ? 12 : 17;
    for (let j = 0; j < total; j++) {
      if (j === 1) use(z);
      const landing = j === 0,
        rise = s < 0 ? 0.062 : 0.103;
      const h = 0.006 - rise * j;
      const d = landing ? -0.501 : 0.499 + (j - 1) * 0.345;
      const width = (s < 0 ? 0.61 : 0.55) + max(0, j - 2) * (s < 0 ? 0.023 : 0.158);
      const c = s < 0 ? mix(0x527389, 0x0e1637, j / 5) : mix(0xe59944, 0xffb749, j / 8);
      const length = landing ? 1 : 0.345;
      let row;
      const cut = landing
        ? [
            [0, 0, 0.64],
            [0.07, 0, 0.98],
            [0.195, 0, 0.91],
            [0.36, 0, 0.92],
            [0.51, 0, 1],
            [0.68, 0, 0.98],
            [0.84, 0, 0.86],
          ]
        : [
            [-0.024, 0, 0.46],
            [0.048, 0, 0.65],
            [0.135, 0, 0.85],
            [0.21, 0, 0.86],
          ];
      for (const [v, y, k] of [
        ...cut,
        [length - 0.053, 0, 1],
        [length - 0.022, 0, 1.3],
        [length, -0.015, 0.83],
        [length, -rise - 0.021, 0.29],
      ]) {
        const b = count();
        for (let i = 0; i <= 24; i++) {
          const t = i / 12 - 1,
            u = t * width,
            dip = landing ? 0 : 0.012 * (1 - t * t) * smooth(j + v, 0.99, 1.35);
          const trim = v === length - 0.022 && j < 5;
          vertex(
            u,
            h + y - 0.24 * dip,
            z + s * (d + v + dip),
            trim ? (s < 0 ? silver : gilt) : c,
            k * (1 - 0.61 * abs(t) ** 4),
          );
          if (i && row !== undefined) {
            if (s > 0) quad(row + i - 1, b + i - 1, b + i, row + i);
            else quad(row + i - 1, row + i, b + i, b + i - 1);
          }
        }
        row = b;
      }
    }
    use(z, 6);
    // Recessed stringers catch slivers of daylight between the treads
    // and the uneven bank. One gold shell marks each level landing.
    for (const side of sides) {
      const b = count();
      for (let j = 0; j <= total; j++) {
        const d = 0.194 + j * 0.345,
          y = -0.24 - j * (s < 0 ? 0.062 : 0.103);
        vertex(0, y, z + s * d, blue);
        vertex(side * (1.065 + j * 0.146), y, z + s * d, s < 0 ? ink : gold);
        if (j) {
          const k = b + 2 * j;
          if (s === side) quad(k - 2, k, k + 1, k - 1);
          else quad(k - 2, k - 1, k + 1, k);
        }
      }
    }
    for (const [d, w, c] of [
      [-0.406, 0.034, bronze],
      [-0.358, 0.014, gilt],
      [0.369, 0.029, gold],
    ]) {
      ribbon(
        [
          [-0.536, z + s * d, w],
          [0.536, z + s * d, w],
        ],
        0.01,
        c,
      );
    }
    for (let j = -3; j <= 3; j++) {
      const a = j * 0.346;
      diamond(0.278 * sin(a), z + s * (0.249 * cos(a) - 0.064), 0.034, 0.113, -s * a, 0.011, gilt);
    }
    disc(0, z - s * 0.077, 0.087, 0.015, bronze, 20);
    disc(0, z - s * 0.077, 0.066, 0.019, foam, 20);
  }

  // Pearls rest in open lotus cups. Highlight, warm reflected crescent
  // and dark setting are separate shells, legible even in the blue shade.
  const lamps = [];
  function lamp(x, y, z, r) {
    lamps.push([x, y + r * 0.82, z, r]);
    turn(
      x,
      y,
      z,
      [
        [-0.09 * r, 0.71 * r, bronze],
        [0, 0.84 * r, gold],
        [0.15 * r, 1.06 * r, gilt],
        [0.3 * r, 0.94 * r, bronze],
        [0.66 * r, 1.13 * r, gold, 0.22],
        [0.72 * r, 1.07 * r, gilt, 0.27],
      ],
      16,
    );
    const light = tint(0xffdd86, 2.21);
    bead(x, y + 1.19 * r, z, 0.83 * r, 0.93 * r, 0.83 * r, light, 14);
    bead(x + 0.22 * r, y + 1.69 * r, z + 0.53 * r, 0.18 * r, 0.14 * r, 0.16 * r, tint(pearl, 2.4));
    for (let i = 0; i < 8; i++) {
      const a = (TAU * i) / 8;
      tube(
        [
          [x + 0.76 * r * cos(a), y + r * 0.22, z + 0.76 * r * sin(a), r * 0.154, bronze],
          [x + 0.93 * r * cos(a), y + r * 0.62, z + 0.93 * r * sin(a), r * 0.172, gilt],
          [x + 0.94 * r * cos(a), y + r * 1.14, z + 0.94 * r * sin(a), r * 0.032, gold],
        ],
        5,
      );
    }
  }
  // Alternating ribs and turquoise reveals cut into tapered travertine.
  function pier(x, z, r, h) {
    const neck = h - 0.4 * r;
    turn(
      x,
      0,
      z,
      [
        [-0.45, r, deep],
        [-0.02, r, blue],
        [0.094 * r, r, silver],
        [0.15 * r, 0.92 * r, shell],
        [0.31 * r, 0.92 * r, shell],
        [0.43 * r, 0.76 * r, silver],
        [0.49 * r, 0.72 * r, deep],
        [0.65 * r, 0.77 * r, blue],
        [0.72 * r, 0.79 * r, turquoise],
        [0.76 * r, 0.75 * r, gold],
        [0.8 * r, 0.65 * r, gilt],
      ],
      12,
      1,
      PI / 12,
    );
    turn(
      x,
      0,
      z,
      [
        [0.74 * r, 0.63 * r, deep],
        [0.87 * r, 0.696 * r, shell, 0.05],
        [1.01 * r, 0.64 * r, silver, 0.18],
        [neck - 0.36 * r, 0.54 * r, pearl, 0.19],
        [neck - 0.2 * r, 0.57 * r, shell, 0.04],
        [neck - 0.18 * r, 0.63 * r, bronze],
        [neck - 0.11 * r, 0.65 * r, gilt],
        [neck, 0.66 * r, deep],
      ],
      24,
      1,
      PI / 24,
    );
    turn(
      x,
      0,
      z,
      [
        [neck - 0.04 * r, 0.72 * r, blue],
        [neck + 0.11 * r, 0.77 * r, turquoise, 0.12],
        [neck + 0.21 * r, 0.94 * r, silver],
        [h - 0.088 * r, 1.008 * r, shell],
        [h, 0.938 * r, pearl],
      ],
      12,
      1,
      PI / 12,
    );
    for (let i = 0; i < 6; i++) {
      const a = (TAU * i) / 6 + PI / 6;
      bead(
        x + 0.763 * r * cos(a),
        0.561 * r,
        z + 0.763 * r * sin(a),
        0.076 * r,
        0.108 * r,
        0.076 * r,
        gilt,
        6,
      );
    }
  }
  // Sweep a bevelled beam with a shallow saddle, rising ends and receding
  // cornice. A separate blue fascia carries the carved foam scrolls.
  function beam(x, y, z, w, r, sag) {
    const section = [
      [-0.24, -0.19, deep],
      [0.24, -0.19, deep],
      [0.299, -0.132, silver],
      [0.307, -0.071, shell],
      [0.274, -0.028, gold],
      [0.264, 0.024, bronze],
      [0.264, 0.257, blue],
      [0.32, 0.286, gilt],
      [0.36, 0.34, shell],
      [0.346, 0.409, pearl],
      [0.25, 0.46, shell],
      [-0.25, 0.46, shell],
      [-0.34, 0.38, silver],
      [-0.27, 0.03, blue],
    ];
    const n = section.length,
      steps = 32;
    for (let i = 0; i <= steps; i++) {
      const u = (i * 2) / steps - 1,
        lift = sag * u ** 4,
        a = count();
      for (const [d, h, c] of section) {
        const t = 0.971 + 0.029 * smooth(h, -0.03, 0.41);
        vertex(x + w * u * t, y + lift + h * r, z + d * r, c, 0.91 + 0.067 * cos(12 * u));
      }
      if (i) join(a - n, a, n);
      if (!i || i === steps) cap(a, n, vertex(x + w * u * 0.982, y + lift + 0.123 * r, z, silver), !i);
    }
    for (const s of sides) {
      const line = [];
      for (let i = 0; i <= 24; i++) {
        const u = i / 24;
        line.push([x + s * u * w * 0.992, y + sag * u ** 4 + 0.452 * r, z, 0.076 * r, blue]);
      }
      tube(line);
      // Swallowtail bronze shoes bind the stone ends. Inlay round
      // mother-of-pearl bosses along the ridge visible from above.
      for (const u of [0.804, 0.87]) {
        const a = x + s * u * w,
          h = y + sag * u ** 4;
        tube(
          [
            [-0.308, 0.29],
            [-0.273, 0.43],
            [0, 0.53],
            [0.286, 0.434],
            [0.351, 0.32],
            [0.29, 0.13],
          ].map(([d, t]) => [a, h + t * r, z + d * r, r * 0.027, gold]),
          6,
        );
      }
      for (const u of [0.452, 0.593, 0.722, 0.934]) {
        const a = x + s * u * w,
          h = y + sag * u ** 4 + 0.517 * r;
        bead(a, h, z, 0.054 * r, 0.03 * r, 0.054 * r, gold);
        bead(a, h + 0.024 * r, z, 0.03 * r, 0.021 * r, 0.03 * r, pearl);
      }
      for (let j = 0; j < 3; j++) {
        const scroll = [];
        for (let i = 0; i <= 21; i++) {
          const t = i / 21,
            a = 0.93 + TAU * t,
            rad = (1 - t) * 0.095 + 0.015;
          const u = 0.86 - 0.262 * j + t * 0.035 - rad * cos(a);
          scroll.push([
            x + s * w * u,
            y + sag * u ** 4 + (0.14 + rad * sin(a)) * r,
            z + 0.265 * r,
            r * (0.024 - 0.014 * t),
            i < 5 ? gold : gilt,
          ]);
        }
        tube(scroll, 5);
      }
    }
  }

  const gate = north - 0.796;
  // Recessed archivolts in the throat of the cave. The front of the
  // opening stays behind row 5, with a clear sightline to both approaches.
  use(gate);
  function arch(z, r, w, h, depth, c) {
    const n = 32;
    for (let i = 0; i <= n; i++) {
      const a = (PI * i) / n,
        b = count(),
        value = 0.93 + 0.064 * sin(a * 14);
      for (const [radius, d, k] of [
        [r, -depth, 0.48],
        [r, depth * 0.72, 0.59],
        [r + 0.04, depth, 0.95],
        [r + w - 0.04, depth, 1],
        [r + w, depth * 0.74, 0.85],
        [r + w, -depth, 0.63],
      ]) {
        vertex(radius * cos(a), h + radius * sin(a), z + d, c, value * k);
      }
      if (i) join(b, b - 6, 6);
    }
  }
  for (let j = 0; j < 4; j++) {
    const z = gate - 0.468 - j * 0.66,
      r = 0.61 + 0.052 * j;
    const c = j ? mix(blue, ink, j * 0.27) : 0x205880;
    arch(z, r, 0.41, 1.29, 0.347, c);
    for (const s of sides)
      turn(
        s * (r + 0.427),
        0,
        z,
        [
          [-1.4, 0.46, ink],
          [0.21, 0.46, c],
          [1.29, 0.46, c],
          [1.78, 0.46, deep],
        ],
        8,
        1.56,
        PI / 8,
      );
  }
  arch(gate + 0.097, 0.66, 0.176, 1.29, 0.193, shell);
  arch(gate + 0.129, 0.825, 0.096, 1.29, 0.19, gold);
  for (const s of sides) {
    pier(1.092 * s, gate + 0.31, 0.571, 2.29);
    pier(2.109 * s, north + 0.025, 0.527, 1.36);
    lamp(s * 2.109, 1.36, north + 0.025, 0.305);
  }
  beam(0, 2.32, gate - 0.05, 2.84, 1.29, 0.32);
  // Ridged scallop tympanum. Each radial fold thickens towards its
  // scalloped rim and turns back under a narrow gilt lip.
  const hinge = 2.55;
  const fanPoint = (a, t, back) => {
    const f = cos(22 * a),
      r = (1 + 0.046 * f) * t;
    return [
      sin(a) * r * 1.23,
      hinge + cos(a) * r,
      gate + 0.416 + t * 0.438 + (back ? -0.154 : 0.054 * f) * t,
    ];
  };
  for (let i = 0; i <= 88; i++) {
    const a = (PI * (i - 44)) / 88,
      b = count();
    for (const [t, back, c] of [
      [0.09, true, deep],
      [0.96, true, blue],
      [1, true, gold],
      [1, false, gilt],
      [0.91, false, pearl],
      [0.5, false, shell],
      [0.09, false, silver],
    ]) {
      vertex(...fanPoint(a, t, back), c, 0.71 + 0.31 * cos(22 * a) + 0.14 * sin(a));
    }
    if (i) join(b, b - 7, 7);
  }
  for (let j = -5; j <= 5; j++) {
    const a = (PI * j) / 11;
    tube(
      [0.28, 0.45, 0.72, 0.96].map((t) => [...fanPoint(a, t, false), 0.018, t < 0.65 ? gold : gilt]),
      5,
    );
  }
  bead(0, hinge + 0.045, gate + 0.605, 0.433, 0.446, 0.231, deep, 16);
  bead(0, hinge + 0.057, gate + 0.7, 0.362, 0.369, 0.223, gold, 16);
  bead(0, hinge + 0.085, gate + 0.837, 0.286, 0.291, 0.226, tint(foam, 1.47), 18);
  bead(0.072, hinge + 0.221, gate + 1.019, 0.064, 0.061, 0.053, tint(pearl, 2.39));
  for (const s of sides) {
    // Carry both column bases on one submerged footing so the joints
    // between neighbouring drums never open onto the room silhouette.
    turn(
      s * 1.672,
      0,
      north - 0.419,
      [
        [-1.17, 1.102, ink],
        [-0.124, 1.131, deep],
        [-0.083, 1.086, blue],
      ],
      10,
      1.078,
    );
    // Scalloped returns turn the opening into the one-cell landing.
    turn(
      s * 1.084,
      0,
      north + 0.091,
      [
        [-0.61, 0.579, ink],
        [0.02, 0.579, blue],
        [0.122, 0.581, silver],
        [0.184, 0.53, shell],
        [0.215, 0.481, gilt],
      ],
      8,
      0.784,
      PI / 8,
    );
    turn(
      s * 1.084,
      0.214,
      north + 0.091,
      [
        [0, 0.309, deep],
        [0.024, 0.292, blue],
        [0.046, 0.236, gold],
        [0.062, 0.197, turquoise],
      ],
      12,
      0.82,
    );
    bead(s * 1.084, 0.271, north + 0.091, 0.131, 0.071, 0.119, pearl, 10);
    // Bells suspended from each carved end.
    for (const u of [2.38, 2.62]) {
      const h = 2.32 + 0.32 * (u / 2.84) ** 4,
        y = h - (u < 2.5 ? 0.51 : 0.74);
      tube([
        [s * u, h, gate, 0.027, gold],
        [s * u, y, gate, 0.017, bronze],
      ]);
      turn(
        s * u,
        y,
        gate,
        [
          [-0.18, 0.116, gilt],
          [-0.139, 0.12, gold],
          [-0.12, 0.086, bronze],
          [-0.043, 0.076, gold],
          [0.012, 0.032, gilt],
        ],
        8,
      );
      bead(s * u, y - 0.191, gate, 0.042, 0.056, 0.042, coral);
    }
    // A scalloped parapet between the piers leaves the springs exposed.
    // The southern pair is cut away above its bases for the field camera.
    for (const z of [...posts, south + 0.45]) {
      use(z);
      const short = z === mid || z > south,
        h = short ? 1.227 : 1.814,
        x = s * (edge + (short ? 0.612 : 0.848));
      pier(x, z, 0.596, h);
      if (!short) {
        beam(x, h + 0.114, z, 0.812, 0.75, 0.142);
        turn(
          x,
          h + 0.434,
          z,
          [
            [0, 0.375, deep],
            [0.071, 0.42, blue],
            [0.153, 0.325, gilt],
          ],
          10,
        );
      }
      lamp(x, h + (short ? 0 : 0.583), z, short ? 0.264 : 0.216);
    }
    for (let j = 0; j < 4; j++) {
      const start = [north + 0.29, ...posts][j],
        end = [...posts, south + 0.45][j];
      use(start);
      const pts = [];
      for (let k = 0; k <= 18; k++) {
        const t = k / 18,
          y = 0.115 + 0.226 * (2 * t - 1) ** 4;
        pts.push([
          s * (edge + 0.153),
          y,
          start + (end - start) * t,
          0.16,
          mix(silver, shell, 0.56 + 0.39 * sin(PI * t)),
        ]);
      }
      tube(pts, 9);
      tube(
        pts.map(([x, y, z]) => [x, y + 0.148, z, 0.034, gold]),
        6,
      );
      tube(
        pts.map(([x, y, z]) => [x, y - 0.205, z, 0.188, blue]),
        8,
      );
      tube(
        pts.map(([x, y, z]) => [x, y - 0.441, z, 0.176, deep]),
        7,
      );
    }
    // Low return walls flank the one-tile Sootopolis landing.
    for (let i = 0; i < 3; i++) {
      turn(
        s * (0.94 + 0.643 * i),
        0,
        south + 0.955,
        [
          [-0.82, 0.539, ink],
          [0.09, 0.52, blue],
          [0.166, 0.516, silver],
          [0.218, 0.468, shell],
        ],
        8,
        1.164,
        PI / 8,
      );
    }
    turn(
      s * 0.913,
      0,
      south + 0.977,
      [
        [-0.5, 0.38, ink],
        [0.27, 0.382, blue],
        [0.32, 0.411, gold],
        [0.42, 0.372, shell],
        [0.47, 0.284, pearl],
      ],
      10,
    );
    bead(s * 0.913, 0.498, south + 0.977, 0.196, 0.179, 0.196, foam, 12);
  }

  // Spring water, with rings under the falls and broken reflections of
  // the lamp cups. Keep the surface below the plinth of the walking lane.
  const falls = [
    [-1, 6.87, 1.27, 0.32],
    [1, 10.37, 1.88, 0.47],
    [-1, 14.51, 2.28, 0.52],
    [1, 18.71, 1.08, 0.34],
  ];
  const pool = -0.238;
  for (const s of sides) {
    use(mid);
    for (let j = 0; j <= 144; j++) {
      const z = 4 + j / 8;
      for (let i = 0; i <= 20; i++) {
        const u = 2.49 + i * 0.133,
          x = s * u;
        const curl = sin(z * 12 + 3 * sin(5 * x)) * sin(8 * x + z) + 0.59 * sin(z * 34 + x * 5);
        const c = mix(0x0c2b57, 0x14bec5, bell((u - 3.47) / 0.762) * (0.71 + 0.127 * curl));
        for (const [side, v] of falls)
          if (s === side) {
            const d = hypot(u - 3.63, z - v);
            c.lerp(paint(foam), bell(d / 0.89) * (0.52 + 0.21 * cos(d * 33)));
          }
        const b = vertex(x, pool + 0.011 * curl, z, c);
        if (j && i) {
          if (s > 0) quad(b - 22, b - 1, b, b - 21);
          else quad(b - 22, b - 21, b, b - 1);
        }
      }
    }
    for (let i = 0; i < 146; i++) {
      const u = range(2.78, 4.55),
        z = range(5, 21),
        r = range(0.027, 0.14);
      const warm = posts.some((v) => abs(z - v) < 0.48);
      diamond(
        s * u,
        z,
        r,
        r * 0.158,
        range(-0.19, 0.19),
        pool + 0.029,
        warm ? pick([gold, bronze, gilt]) : pick([turquoise, foam, 0x208494]),
      );
    }
  }
  for (const [s, z, h, w] of falls) {
    use(z);
    // Each filament passes over a rounded shelf, accelerates into a
    // narrower stream, then fans out again at the plunge pool.
    const sheet = (v, t) => [
      s * (4.604 - 1.06 * t + 0.16 * v * v),
      h - (h - pool) * t * t,
      z + w * v * (1 - 0.33 * sin(t * PI)) + 0.043 * sin(t * 6 + v * 3),
    ];
    for (let i = 0; i <= 18; i++) {
      const v = i / 9 - 1;
      for (let j = 0; j <= 10; j++) {
        const t = j / 10,
          p = sheet(v, t);
        const white = sat(
          0.17 + 0.21 * cos(22 * v + t) + 0.53 * v * v + 0.53 * bell((t - 0.24) * 9) + 0.7 * t ** 6,
        );
        const b = vertex(...p, mix(0x1886b7, 0xc5fff4, white), 1.25);
        if (i && j) {
          if (s > 0) quad(b - 12, b - 11, b, b - 1);
          else quad(b - 12, b - 1, b, b - 11);
        }
      }
    }
    for (let j = 0; j < 7; j++) {
      const v = range(-1, 1);
      tube(
        Array.from({ length: 8 }, (_, i) => {
          const [x, y, d] = sheet(v, 0.13 + i * 0.124);
          return [x - s * 0.027, y + 0.014, d, 0.019 * (1 + 0.58 * cos(i * 1.2)), tint(foam, 1.47)];
        }),
        4,
      );
    }
    for (let j = 0; j < 2; j++) {
      const r = 0.49 + j * 0.23;
      tube(
        Array.from({ length: 27 }, (_, i) => {
          const a = (TAU * i) / 26;
          return [
            s * (3.68 + r * 0.81 * cos(a)),
            pool + 0.028,
            z + r * sin(a),
            0.014 + 0.009 * sin(3 * a + j),
            foam,
          ];
        }),
        4,
      );
    }
    for (let j = 0; j < 44; j++) {
      const a = range(0, TAU),
        r = random(),
        w = 0.021 + 0.124 * sq(1 - r);
      bead(
        s * (3.61 + 0.42 * cos(a) * sqrt(r)),
        pool + 0.049 + 0.24 * r ** 4,
        z + 0.48 * sin(a) * sqrt(r),
        w * 1.23,
        w,
        w,
        pick([foam, pearl, tint(foam, 1.26)]),
        5,
      );
    }
  }

  // Cool fractured basalt outside the old white masonry. Offset the
  // beds along their dip. Rounded upper lips pick up skylight, dark seams
  // split the larger blocks, and a narrow turquoise skirt catches spray.
  const shale = [0x3b4d76, 0x53668c, 0x4c6390, 0x415881, 0x4b5684, 0x425881];
  const moss = [0x6fa843, 0x40944e, 0x60a149, 0x90b83c, 0x359062];
  function rock(x, y, z, w, h, d, c, n = 9, green = false) {
    const phase = range(0, TAU),
      dip = range(-0.124, 0.124),
      lean = range(-0.14, 0.14);
    const radii = Array.from({ length: n }, () => range(0.82, 1.095));
    const top = green ? pick(moss) : mix(c, 0x99c1cb, 0.14);
    const face = mix(c, ink, 0.4);
    const layers =
      w < 0.34
        ? [
            [0, 1, face],
            [0.71, 0.976, c],
            [1, 0.51, top],
          ]
        : [
            [0, 0.81, ink],
            [0.135, 1, face],
            [0.59, 0.99, c],
            [0.78, 0.946, c],
            [0.88, 0.931, green ? 0x275445 : mix(c, top, 0.44)],
            [0.959, 0.81, top],
            [1, 0.52, top],
          ];
    let row;
    for (const [t, r, hue] of layers) {
      const b = count();
      for (let i = 0; i < n; i++) {
        const a = phase + (i * TAU) / n,
          u = cos(a),
          v = sin(a);
        // A split below the cap pinches out along the bedding. Leave
        // the crown and foot intact where the garden meets the rock.
        const cut = w < 0.34 ? 0 : smooth(sin(2 * a + z) + 0.56 * cos(3 * a - x), -0.85, 0.83);
        const recess = t === 0.78 ? cut : t === 0.59 ? 0.21 * cut : 0;
        const l = r * radii[i] * (1 + 0.037 * sin(i * 9 + t * 5)) * (1 - 0.23 * recess);
        const k = 0.824 + 0.16 * cos(4 * a) + 0.088 * sin(10 * a + 2 * t) + 0.1 * t;
        const key = max(0, 0.83 * u + 0.55 * v);
        const exposure =
          w < 0.34
            ? 1
            : (0.64 + 0.59 * key + 0.21 * t) * (1 - 0.73 * recess) * (t === 0.88 ? 1 + 0.59 * cut : 1);
        vertex(
          x + w * (l * u + lean * t),
          y + h * (t + dip * l * u + 0.039 * sin(a * 3)),
          z + d * (l * v - 0.081 * t),
          hue,
          k * exposure,
        );
      }
      if (row !== undefined) join(row, b, n);
      row = b;
    }
    cap(row, n, vertex(x + w * lean, y + 1.04 * h, z - 0.08 * d, top, 1.09));
  }
  // Folded, recurved leaves. The two halves of the blade share a midrib
  // but have different edge colour, from dark wet jade to yellow-green.
  function leaf(x, y, z, a, l, w, h, c) {
    const u = cos(a),
      v = sin(a),
      twist = range(-0.43, 0.43);
    const b = vertex(x, y, z, 0x124049);
    for (const t of [0.39, 0.72]) {
      const width = w * sin(PI * t) ** 0.7 * (h < 0 ? 1.16 : 1.31 - 0.24 * t);
      const hue = mix(0x124049, c, smooth(t, -0.12, 0.89));
      for (const j of [-1, 0, 1]) {
        const f = width * j + twist * t * t * l;
        vertex(
          x + l * t * u - v * f,
          y + h * t + l * 0.399 * sin(PI * t) + width * (twist * j - 0.39 * abs(j)),
          z + l * t * v + u * f,
          hue,
          j === 0 ? 1.42 : 0.77 + 0.17 * j,
        );
      }
    }
    const tip = vertex(x + l * (u - v * twist), y + h, z + l * (v + u * twist), c, 1.16);
    batch.i.push(b, b + 2, b + 1, b, b + 3, b + 2);
    quad(b + 1, b + 2, b + 5, b + 4);
    quad(b + 2, b + 3, b + 6, b + 5);
    batch.i.push(b + 4, b + 5, tip, b + 5, b + 6, tip);
  }
  function tuft(x, y, z, r, n = 9) {
    const phase = range(0, TAU);
    for (let i = 0; i < n; i++) {
      const t = i / n;
      leaf(
        x,
        y,
        z,
        phase + i * 2.4,
        r * (0.99 - 0.57 * t),
        r * range(0.102, 0.201),
        r * (0.15 + 0.92 * t),
        pick([0x5fb444, 0x99d447, 0x179367, 0x40bc83, 0xb2cf52]),
      );
    }
  }
  function bloom(x, y, z, r, c) {
    const phase = range(0, TAU);
    const center = vertex(x, y, z, c, 0.49);
    for (let i = 0; i < 5; i++) {
      const a = phase + (i * TAU) / 5,
        u = cos(a) * r,
        v = sin(a) * r;
      const b = count();
      for (const [t, w, h] of [
        [0.56, 0.45, 0.27],
        [0.962, 0.22, 0.41],
        [0.962, -0.22, 0.41],
        [0.56, -0.45, 0.27],
      ]) {
        vertex(x + u * t - v * w, y + h * r + 0.28 * v, z + v * t + u * w, c, 0.6 + 0.54 * t);
      }
      batch.i.push(center, b, b + 1, center, b + 1, b + 2, center, b + 2, b + 3);
    }
    const row = count();
    for (let i = 0; i < 5; i++) {
      const a = phase + (i * TAU) / 5;
      vertex(x + 0.38 * r * cos(a), y + 0.25 * r, z + 0.38 * r * sin(a), gold);
    }
    cap(row, 5, vertex(x, y + 0.71 * r, z, gilt, 1.44));
  }
  function garden(x, y, z, r, flowering) {
    const c = pick([0xff6860, 0xffae42, 0xff8465, 0xffefa4, 0x8ee8fb]);
    for (let i = 0; i < 5; i++) {
      const a = 2.4 * i,
        u = x + 0.44 * r * cos(a),
        d = z + 0.37 * r * sin(a);
      const size = r * range(0.24, 0.43);
      bead(u, y - 0.046, d, size, 0.47 * size, 0.86 * size, pick(moss), 7);
      if (i < 3) tuft(u, y, d, r * range(0.38, 0.71), 7);
      if (flowering && i % 2 === 0) {
        for (let j = 0; j < 3; j++)
          bloom(u + 0.127 * cos(2 * j), y + 0.12, d + 0.108 * sin(2 * j), range(0.058, 0.092), c);
      }
    }
  }
  function vine(x, y, z, l) {
    const a = range(0, TAU);
    const stem = [];
    for (let i = 0; i <= 9; i++) {
      const t = i / 9,
        u = x + 0.102 * sin(a + t * 5),
        d = z + 0.105 * cos(a + t * 4);
      stem.push([u, y - t * l, d, 0.023 - 0.014 * t, 0x42733d]);
      if (i) leaf(u, y - t * l, d, a + PI * i, 0.211 - 0.087 * t, 0.073, -0.14, pick(moss));
    }
    tube(stem, 4);
  }
  // Layer the banks according to the nested solid ledges in the ROM.
  // Recesses between outcrops let the field sun through to the pale walk.
  for (const s of sides) {
    for (let z = 3; z < 24;) {
      use(z);
      const d = range(0.78, 1.46),
        h = range(1.05, 2.47),
        x = s * range(5.045, 5.39);
      rock(x, -1, z, 1.103, 1 + h, d * 1.35, pick(shale), 10, true);
      rock(x + s * 0.18, h - 0.34, z + 0.04, 1.08, range(0.59, 1.54), d, pick(shale), 9, true);
      garden(x - s * 0.61, h - 0.041, z + 0.37, 0.691, random() > 0.44);
      for (let j = 0; j < 2; j++)
        vine(x - s * 1.04, h + 0.094, z + range(-0.43, 0.43), h * range(0.42, 0.89));
      z += d * 1.39;
    }
    for (let z = 4.93; z < 21.84; z += range(0.44, 0.88)) {
      if (falls.some(([side, v]) => s === side && abs(v - z) < 0.66)) continue;
      use(z);
      const x = s * range(3.965, 4.42),
        r = range(0.41, 0.92);
      rock(x, -0.69, z, r, 0.61 + r * 0.72, r * 1.32, pick(shale), 8, true);
      if (random() > 0.23) garden(x - s * 0.178, r * 0.72 - 0.12, z, r * 0.911, true);
    }
    for (let i = 0; i < 95; i++) {
      const x = s * range(2.915, 4.08),
        z = range(5.25, 21.6),
        r = 0.07 + 0.22 * random() ** 2;
      use(z);
      rock(x, pool - 0.143, z, r, r + 0.108, r * 0.883, pick(shale), 6, i % 4 === 0);
      if (i % 5 === 0) tuft(x, pool + 0.49 * r, z, r * 1.29, 6);
    }
    for (let j = 0; j < 2; j++) {
      for (let z = 1; z < 27; z += range(1.5, 2.76)) {
        use(z);
        const x = s * (6.57 + 2.41 * j + range(-0.31, 0.39));
        const layer = map.tile(axis + s * (5 + 2 * j), floor(z));
        const h = range(2.1, 3.76) + 0.31 * j + (layer === 0x333 ? 0.33 : 0);
        rock(x, -1.71, z, 1.992, 1.71 + h, 2.38, mix(pick(shale), ink, 0.48 + j * 0.31), 10);
        for (let l = 0; l < 3; l++) {
          const w = range(0.52, 1.39);
          rock(
            x + range(-0.84, 0.842),
            h - 0.672,
            z + range(-1, 1),
            w,
            0.87 + w * 0.71,
            w * 1.34,
            mix(0x43557c, ink, 0.59 + 0.36 * j),
            8,
          );
        }
      }
    }
    for (const [side, z, h, w] of falls) {
      if (s !== side) continue;
      use(z);
      rock(4.772 * s, -0.54, z, 0.641, h + 0.49, w * 1.55, 0x357187, 9, true);
      for (const v of sides) garden(4.38 * s, h - 0.094, z + v * w * 1.26, 0.56, true);
    }
  }
  use(north);
  for (const s of sides) {
    rock(2.971 * s, -0.73, north - 0.968, 1.53, 2.69, 1.156, 0x394e7f, 10, true);
    rock(3.307 * s, -0.39, north - 0.778, 0.81, 3.29, 0.99, 0x477689, 9, true);
    garden(3.16 * s, 2.833, north - 0.25, 0.742, true);
    for (let j = 0; j < 3; j++) vine(s * (2.87 + j * 0.242), 2.84, north + 0.217, range(0.49, 1.68));
    for (let j = 0; j < 5; j++) {
      const u = 1.76 + 0.58 * j,
        h = range(2.89, 4.35);
      rock(s * u, -0.862, north - 2.501, 0.864, h + 1, 1.58, pick(shale), 8);
      rock(s * u, h - 0.25, north - 2.8, 0.775, range(0.7, 1.93), 1.177, 0x27355c, 8);
    }
    for (let i = 0; i < 6; i++) {
      const x = s * range(0.72, 5.98),
        z = range(-0.66, 1.29);
      rock(x, -1.1, z, 1.82, range(3.11, 5.56), 1.48, 0x19254b, 8);
    }
    // Gaps outside the south opening are banked with fern-covered stone.
    use(south);
    for (let j = 0; j < 4; j++) {
      const x = s * (1.61 + j * 0.898),
        z = south + 1.813;
      rock(x, -1.09, z, 0.784, 1.48 + 0.21 * j, 1.118, 0x547c85, 10, true);
      garden(x, 0.36 + 0.214 * j, z - 0.49, 0.743, true);
      rock(x + s * 0.66, -1.53, z + 1.33, 1.18, 2.31, 1.43, 0x536799, 8, true);
      tuft(x + s * 0.61, 0.765, z + 0.988, 0.721);
    }
    use(north);
  }

  // Nacreous seams crop out in small fans where the cliff has split.
  // Facets catch the cool light in different bands on each crystal.
  const crystalLights = [];
  function calcite(x, y, z, r) {
    crystalLights.push([x, y + 0.63 * r, z, r]);
    use(z);
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4,
        h = r * (j ? range(0.4, 0.82) : 1.19),
        w = h * range(0.114, 0.189);
      const u = cos(a),
        v = sin(a),
        tilt = j ? range(0.29, 0.77) : 0.084;
      const ox = x + (j ? 0.21 : 0) * r * u,
        oz = z + (j ? 0.21 : 0) * r * v;
      for (let k = 0; k < 6; k++) {
        const f = (TAU * k) / 6 + a,
          g = f + TAU / 6;
        const value = 0.717 + 0.274 * sin(2 * f) + 0.119 * cos(f);
        const b = count();
        for (const [t, size, c] of [
          [0, 1, deep],
          [0.29, 1, blue],
          [0.79, 0.832, 0x53efcd],
        ]) {
          for (const q of [f, g]) {
            vertex(
              ox + h * tilt * t * u + w * size * cos(q),
              y + h * t,
              oz + h * tilt * t * v + w * size * sin(q),
              c,
              value,
            );
          }
          const i = count() - 2;
          if (i > b) quad(i - 2, i, i + 1, i - 1);
        }
        const tip = vertex(ox + h * tilt * u, y + h, oz + h * tilt * v, foam, 2.12 * value);
        batch.i.push(b + 4, tip, b + 5);
      }
    }
  }
  // A broken ledge behind the lintel hides the back of the vault.
  use(north - 2);
  rock(0.07, 2.32, north - 2.66, 2.412, 1.346, 1.281, 0x293962, 11);
  // Moss follows the broken front of the quartz bed, under the two
  // hanging gardens. Return both ends into the stone behind the beam.
  for (let i = 0; i <= 32; i++) {
    const x = (i - 16) * 0.119,
      b = count();
    const split = 0.11 * sin(5 * x) + 0.055 * cos(11 * x + 0.7);
    const lip = north - 1.42 + split - 0.77 * smooth(abs(x), 1.13, 1.9) - 0.32 * bell(x / 0.43);
    const crest = 3.54 + 0.041 * sin(6 * x) + 0.028 * cos(13 * x) - 0.12 * bell(x / 0.37);
    for (const [y, d, c] of [
      [2.62, -0.89, ink],
      [2.98, -0.31, 0x243456],
      [3.13, -0.23, 0x47618a],
      [3.21, -0.34, 0x20334d],
      [3.31, 0.01, 0x487776],
      [crest - 0.061, 0, 0x569448],
      [crest, -0.14, 0x98bf53],
      [crest - 0.07, -0.91, 0x255550],
    ]) {
      vertex(x, y, lip + d, c, 0.69 + 0.21 * sin(x * 4 + 0.72) + split);
    }
    if (i) join(b - 8, b, 8);
    if (!i || i === 32) cap(b, 8, vertex(x, 3.23, lip - 0.55, ink), !i);
  }
  calcite(-0.29, 3.47, north - 2.55, 1.095);
  for (const s of sides) {
    for (let j = 0; j < 5; j++) {
      const z = 2.59 + j * 4.55 + range(-0.43, 0.43),
        x = s * range(5.372, 5.78);
      const y = range(2.77, 3.43);
      use(z);
      rock(x, 0.26, z, 1.01, y - 0.21, 1.23, pick(shale), 8, true);
      calcite(x - 0.39 * s, y - 0.212, z + 0.19, range(0.771, 1.29));
      garden(x - 0.53 * s, y - 0.113, z + 0.741, 0.576, false);
      for (let k = 0; k < 4; k++) {
        const d = z + range(-0.549, 0.633),
          r = range(0.168, 0.323);
        rock(x - 0.81 * s, y - 0.278, d, r, 0.27, r * 1.31, 0x53778f, 7, k % 2 === 0);
      }
    }
    for (let j = 0; j < 3; j++) {
      const z = 7.16 + 4.551 * j + (s > 0 ? 0.985 : -0.529);
      calcite(s * 3.953, -0.269, z, 0.944);
    }
    use(south + 2);
    for (let j = 0; j < 5; j++) {
      const u = s * (2.082 + j * 0.551),
        z = south + 2.846 + range(-0.26, 0.26);
      garden(u, 0.737, z, 0.643, true);
    }
  }
  // Plant the lip of the quartz shelf, leaving a gap above the pearl.
  use(north - 2);
  for (const s of sides) {
    garden(s * 0.807, 3.532, north - 1.998, 0.65, true);
    for (let j = 0; j < 4; j++) vine(s * (0.376 + j * 0.237), 3.516, north - 1.532, range(0.36, 0.85));
  }

  // Tiny sunlit grains pick out the depth of the air. Keep even the
  // glints outside the space occupied by a rider on the edge tiles.
  for (let i = 0; i < 197; i++) {
    const x = range(-4.2, 4.2),
      z = i < 124 ? range(15, 22) : range(3, 10),
      y = range(0.23, 3.5);
    if (abs(x) < edge && z > north - 0.5 && z < south + 2.56) continue;
    use(z);
    const r = range(0.009, 0.026),
      c = tint(z < mid ? foam : gilt, 2.19);
    const b = vertex(x - r, y, z, c);
    vertex(x, y, z - r, c);
    vertex(x + r, y, z, c);
    vertex(x, y, z + r, c);
    cap(b, 4, vertex(x, y + 1.64 * r, z, c));
    cap(b, 4, vertex(x, y - 1.64 * r, z, c), true);
  }

  // There is no alpha in a field pack. Integrate low-lying spray onto
  // the surfaces behind it along the indoor sightline. The two mouths
  // have opposite colour temperatures. The warm fan follows the stair
  // into the city, while the blue vapour pools in the descending vault.
  function scatter(p, c) {
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i] - axis,
        y = p[i + 1],
        z = p[i + 2],
        u = abs(x),
        v = z - 0.71 * y;
      const rim = smooth(u, 4, 9);
      const distance = 1 - 0.83 * rim;
      let r = c[i] * distance,
        g = c[i + 1] * distance,
        b = c[i + 2] * distance;
      // Carry the green of each quartz fan onto its own wet shelf.
      for (const [a, h, d, size] of crystalLights) {
        const dist = sq(x - a) + sq(y - h) + sq(z - d);
        if (dist > 4 * sq(size)) continue;
        const flux = 0.49 * exp((-3 * dist) / sq(size)) * distance;
        g += flux;
        b += flux * 0.91;
      }
      const light = bell((south + 0.21 - v) / 3.26);
      const spread = 0.71 + sat((south - v) / 5) * 1.16;
      const ray = (x + 0.443 * (south - v)) / spread;
      const shaft =
        light * (0.84 * bell(ray) + 0.52 * bell((ray - 0.98) * 3.41) + 0.44 * bell((ray + 1.34) * 6));
      r += shaft * (0.317 + r * 0.69);
      g += shaft * (0.167 + g * 0.42);
      b += shaft * (0.046 + b * 0.13);
      for (const [a, h, d, radius] of lamps) {
        if (abs(x - a) > 1.68 || abs(z - d) > 1.68) continue;
        const glow = (sq(radius) * 0.64) / (sq(x - a) + sq(y - h) + sq(z - d) + 0.064);
        r += glow * 1.55;
        g += glow * 0.52;
        b += glow * 0.094;
      }
      const eddy = 0.219 * sin(x * 3.7 + v * 1.49) + 0.131 * cos(x * 6 + v * 5) + 0.084 * sin(x * 11 - v * 3);
      const rolling = 0.5 + 0.5 * sin(8 * v + 1.62 * sin(3 * x + v) + eddy);
      const low = bell(max(0, y) / 0.449);
      const veil = low * bell((v - north - 0.05 + 0.74 * eddy) / 0.815) * bell(x / 2.38);
      const drift = 0.122 * sin(3.06 * x) + 0.046 * cos(5.3 * x);
      const wisp = (d, a) => bell((d + drift) / a);
      const mist =
        veil * (0.123 + 0.414 * rolling) +
        low *
          bell(x / 1.78) *
          (0.43 * wisp(v - north + 1.112, 0.194) +
            0.29 * wisp(v - north + 0.587, 0.113) +
            0.57 * wisp(v - north - 0.486, 0.152) +
            0.37 * wisp(v - south - 0.764, 0.23)) +
        low * bell((v - south - 1.315 + eddy) / 0.685) * bell(x / 1.64) * (0.096 + 0.41 * rolling);
      const sun = low * bell(x / 1.798) * smooth(v + eddy, south - 0.286, south + 2.89);
      r += mist * 0.77 + sun * 2.24;
      g += mist * 1.17 + sun * 1.66;
      b += mist * 1.18 + sun * 0.786;
      c[i] = min(2.49, r);
      c[i + 1] = min(2.49, g);
      c[i + 2] = min(2.49, b);
    }
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, i, kind } of batches.values()) {
    // Lower the eastern lip at two fissures along the sun vector.
    // Keep these breaks centred on the seal and southern landing.
    if (kind === 0)
      for (let k = 0; k < p.length; k += 3) {
        const x = p[k] - axis,
          z = p[k + 2] - 0.265 * x;
        const slot = max(bell((z - mid) / 1.64), bell((z - south + 0.93) / 1.39));
        const f = smooth(x, 3.82, 4.83) * slot;
        p[k + 1] *= 1 - 0.599 * f;
      }
    scatter(p, c);
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geo.setIndex(i);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, material);
    mesh.userData.fieldMaterial = kind;
    mesh.name = kind === 6 ? "Origin · pilgrim way" : "Origin · spring vault";
    mesh.castShadow = kind === 0;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
