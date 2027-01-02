// The inspection gallery between Magma Hideout 2F 1R and the shortcut to 1F.
export const name = "Magma Hideout · 2F 2R";
export const indoor = true;
// Grunts 8, 7, 6 and 15. The field supplies graphics 119/120 and the hide
// flag. ItemMaxElixir (3) and ItemFullRestore (6) are live field props.
export const actors = { 1: 2, 2: 2, 4: 2, 5: 7 };

export default function gallery({ T, root, map, random }) {
  const { PI, floor, round, min, max, abs, sqrt, hypot, sin, cos, exp, atan2 } = Math;
  const tau = 2 * PI,
    smooth = T.MathUtils.smoothstep;
  const between = (a, b) => a + (b - a) * random();
  const choose = (a) => a[floor(random() * a.length)];
  const sat = (x) => min(1, max(0, x));
  const sq = (x) => x * x;
  const bell = (x) => exp(-x * x);
  const palette = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const wash = (c, d, t) => paint(c).clone().lerp(paint(d), sat(t));
  const dye = (c, k) => paint(c).clone().multiplyScalar(k);
  const coal = 0x211a30,
    soot = 0x352238,
    mulberry = 0x683142,
    rust = 0x9e4f3e;
  const iron = 0x373143,
    steel = 0x606078,
    pewter = 0x9c9aa1,
    patina = 0x52727b;
  const oxblood = 0x751e34,
    red = 0xbf2838,
    flare = 0xf34b36,
    copper = 0xc76536;
  const brass = 0xf7a443,
    cream = 0xffe1aa,
    porcelain = 0xfff1ce,
    glass = 0x63efe0;
  const amber = dye(0xff9c2c, 1.72),
    filament = dye(0xffe095, 2.12);

  // One indexed mesh per field culling cell and pass. The ground pass (6)
  // receives actor contacts, including on the metal plates and stair nosings.
  const bins = new Map();
  let g;
  function at(x, z, kind = 0) {
    const key = floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5) + 4096 * kind;
    if (!bins.has(key)) bins.set(key, { p: [], c: [], ix: [], kind, seam: new Map() });
    g = bins.get(key);
  }
  function v(x, y, z, c, k = 1) {
    const tint = paint(c);
    g.c.push(k * tint.r, k * tint.g, k * tint.b);
    return g.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => g.ix.push(a, b, c);
  const quad = (a, b, c, d) => g.ix.push(a, b, c, a, c, d);
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function lid(a, n, o, back = false) {
    for (let i = 0; i < n; i++) {
      const j = a + ((i + 1) % n);
      if (back) tri(a + i, j, o);
      else tri(a + i, o, j);
    }
  }
  function pipe(c, r, points, n = 7) {
    const line = points.map((p) => new T.Vector3(...p));
    let u = new T.Vector3(1, 0, 0);
    let last;
    for (let i = 0; i < line.length; i++) {
      const p = line[i],
        a = line[i - 1] || p,
        b = line[i + 1] || p;
      const axis = b.clone().sub(a).normalize();
      if (abs(u.dot(axis)) > 0.96) u.set(0, abs(axis.y) < 0.85 ? 1 : 0, abs(axis.y) < 0.85 ? 0 : 1);
      const w = u.clone().cross(axis).normalize();
      u = axis.clone().cross(w);
      const radius = points[i][3] ?? r,
        tint = points[i][4] ?? c,
        start = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const t = (tau * j) / n,
          q = u.clone().multiplyScalar(cos(t)).addScaledVector(w, sin(t));
        v(p.x + q.x * radius, p.y + q.y * radius, p.z + q.z * radius, tint, 0.88 + 0.12 * q.y);
      }
      if (i) join(last, start, n);
      if (!i || i === line.length - 1) lid(start, n, v(p.x, p.y, p.z, tint), !i);
      last = start;
    }
  }
  // Convex silhouettes in the deck plane, or on a south-facing fascia.
  function press(c, x, y, z, shape, h = 0, bevel = 0, angle = 0, front = false) {
    const n = shape.length,
      co = cos(angle),
      si = sin(angle);
    const ring = (level, t, k) => {
      const start = g.p.length / 3;
      for (const [a, b] of shape) {
        const dx = (a * co - b * si) * t,
          dz = (b * co + a * si) * t;
        if (front) v(x + dx, y - dz, z + level, c, k);
        else v(x + dx, y + level, z + dz, c, k);
      }
      return start;
    };
    if (h) {
      const base = ring(-h, 1, 0.45),
        edge = ring(bevel ? -min(h * 0.48, 0.04) : 0, 1, 0.82);
      join(base, edge, n);
      if (bevel) join(edge, ring(0, 1 - bevel, 1.18), n);
    }
    const cap = ring(0, 1 - bevel, 1);
    for (let i = 2; i < n; i++) tri(cap, cap + i, cap + i - 1);
  }
  function panel(c, x, y, z, w, d, h = 0, r = 0, angle = 0, front = false) {
    const a = w * 0.5,
      b = d * 0.5,
      s = min(r, a * 0.94, b * 0.94);
    const shape = s
      ? [
          [-a + s, -b],
          [a - s, -b],
          [a, -b + s],
          [a, b - s],
          [a - s, b],
          [-a + s, b],
          [-a, b - s],
          [-a, -b + s],
        ]
      : [
          [-a, -b],
          [a, -b],
          [a, b],
          [-a, b],
        ];
    press(
      c,
      x,
      y,
      z,
      shape,
      h,
      h && s ? min(0.12, 0.05 / max(a, b), (h * 0.5) / max(a, b)) : 0,
      angle,
      front,
    );
  }
  function face(c, x, y, z, w, h, d = 0, r = 0, angle = 0) {
    panel(c, x, y, z, w, h, d, r, angle, true);
  }
  const disk = (c, x, y, z, r, h = 0, n = 12, front = false) =>
    press(
      c,
      x,
      y,
      z,
      Array.from({ length: n }, (_, i) => [r * cos((i * tau) / n), r * sin((i * tau) / n)]),
      h,
      h ? 0.1 : 0,
      0,
      front,
    );

  // Distinguish the open ash, north galleries, molten inlet and equipment
  // plinths. Preserve even the isolated non-colliding pieces of high shelf.
  const { width, height, warps, solid, tile } = map;
  const magma = new Set([0x213, 0x215, 0x21c, 0x289, 0x2bd, 0x346, 0x347]);
  const molten = (x, z) => magma.has(tile(x, z));
  const plant = (x, z) => tile(x, z) >= 0x382 && tile(x, z) <= 0x3a9 && z <= 4 && solid(x, z);
  const gate = (x, z) => warps.some((p) => abs(x - p.x) <= 1 && z === p.z + 1);
  const cliff = (x, z) => solid(x, z) && !molten(x, z) && !plant(x, z) && !gate(x, z);
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const open = (x, z) => inside(x, z) && !solid(x, z);
  const steps = [],
    plants = [],
    floorCells = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (open(x, z)) floorCells.push([x, z]);
      if (tile(x, z) === 0x2af) steps.push([x, z]);
      if (tile(x, z) === 0x3a8) plants.push([x + 1.5, z]);
    }
  function distance(x, z, test, reach = 2) {
    let best = reach * reach;
    for (let j = round(z) - reach; j <= round(z) + reach; j++) {
      const dz = max(0, abs(j - z) - 0.5);
      if (dz * dz >= best) continue;
      for (let i = round(x) - reach; i <= round(x) + reach; i++) {
        const d = sq(max(0, abs(i - x) - 0.5)) + dz * dz;
        if (d < best && test(i, j)) best = d;
      }
    }
    return sqrt(best);
  }
  function stroke(list, r, ...points) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        u = points[i][0] - x,
        w = points[i][1] - z;
      list.push([x, z, u, w, 1 / (u * u + w * w), r]);
    }
  }
  function along(list, x, z) {
    let d = 16;
    for (const [a, b, u, w, inv, r] of list) {
      const t = sat(((x - a) * u + (z - b) * w) * inv);
      d = min(d, (sq(x - a - u * t) + sq(z - b - w * t)) / (r * r));
    }
    return sqrt(d);
  }
  // Fresh breaks run across the grain of the older solidified lobes.
  const faults = [],
    tracks = [];
  stroke(faults, 0.62, [2, 11], [4.8, 10.6], [6, 7], [4.3, 5.5], [6.9, 3.1]);
  stroke(faults, 0.54, [10.9, 10.2], [13.2, 11.1], [14.7, 13.5], [18, 12.1], [19.3, 13.7], [23.5, 12.1]);
  stroke(faults, 0.46, [14.7, 13.5], [16.5, 13.95], [18.5, 15.45], [21.8, 15.85]);
  stroke(faults, 0.45, [10.3, 26], [12.9, 23.5], [14, 19.8], [16.3, 21.5], [17, 24.2]);
  stroke(faults, 0.63, [27.3, 23.7], [30, 21], [34, 20.3], [36, 22], [40, 20.25], [45, 21.2]);
  stroke(faults, 0.48, [33.4, 20.6], [32, 22.1], [31, 25]);
  stroke(faults, 0.71, [30.9, 8.6], [33.1, 5.8], [31.8, 2.8], [33.4, -1]);
  stroke(faults, 0.62, [30.2, 11.4], [32, 13.4], [35, 12.6], [36.6, 14.4], [38, 9.2]);
  stroke(faults, 0.48, [34, 12.9], [35.3, 9.7], [37.6, 7.3]);
  stroke(faults, 0.51, [43.8, 3.7], [44.2, 7.4], [42, 10], [43.6, 13.4], [42.9, 16.1]);
  stroke(faults, 0.59, [10, -1], [13.4, 1], [14.8, 2.7], [18.1, 2.4], [21.2, 4], [24.6, 1.2], [29, 0.1]);
  stroke(faults, 0.53, [1.8, 20], [3.4, 16.8], [5.5, 16.3], [5.8, 19.5], [7.52, 21.9]);
  stroke(tracks, 0.82, [8, 14], [8.35, 11.7], [8.64, 9], [8.51, 6.6], [10.8, 5.95], [14, 6.95], [16, 7]);
  stroke(tracks, 0.86, [27, 15], [26.14, 12.2], [26.17, 10], [27.7, 7.5], [28.42, 5.36]);
  stroke(tracks, 0.73, [26.9, 8.31], [24.1, 8.15], [21, 7.42]);
  stroke(tracks, 0.81, [40, 14], [40, 6.42], [40.37, 4.12], [38.65, 3.39], [36.73, 3.55], [36, 4.18]);
  const lamps = [
    [7.39, 6.3],
    [9.69, 11.28],
    [13.15, 15.43],
    [21, 17.39],
    [24.4, 11.62],
    [29.61, 8.32],
    [31.55, 16.42],
    [37.12, 16.4],
    [38.34, 1.41],
    [11.61, 20.12],
  ];
  function lampLight(x, z) {
    let e = 0;
    for (const [u, w] of lamps) e += exp(-1.62 * (sq(x - u) + sq(z - w)));
    return e;
  }
  function heat(x, z) {
    return bell(along(faults, x, z) + 0.15 * sin(6 * z + 5 * x) + 0.12 * sin(x * 9 - 7 * z));
  }
  const swirl = (x, z) =>
    sin(2.7 * x - 3 * z + 0.7 * cos(z * 6 + x * 3)) + 0.34 * cos(6 * x + 9 * z) + 0.14 * sin(18 * z - 9 * x);
  function ground(x, z) {
    const u = round(x),
      w = round(z),
      rock = cliff(u, w),
      melt = molten(u, w);
    const dist = distance(x, z, open),
      tint = swirl(x, z);
    if (melt) {
      const depth = smooth(distance(x, z, (i, j) => !molten(i, j)) + 0.025 * tint, 0, 0.31);
      const r = hypot((x - 19) * 0.66, z - 6.1);
      const pool = 0.32 + 0.21 * tint + 0.23 * sin(14 * r + 1.6 * tint) + 0.27 * bell(r * 0.8);
      const c = wash(0xe41c0a, 0xffad18, pool).multiplyScalar(1.04 + 0.71 * sat(pool));
      return [-0.01 - depth * (0.245 + 0.027 * tint), wash(0x461d31, c, smooth(depth, 0.04, 0.78))];
    }
    if (rock && dist > 0.015) {
      const hot = heat(x, z);
      const c = wash(0x180f26, 0xff450b, sq(hot)).multiplyScalar(0.68 + 1.45 * hot);
      c.g += 0.4 * hot ** 6;
      return [-0.012 - 0.047 * smooth(dist, 0, 0.4), c];
    }
    if (z < 0.55) return [-0.009, dye(coal, 0.57 + 0.16 * tint)];
    const margin = distance(x, z, solid, 1);
    const ash = z > 14.5,
      edge = smooth(margin + 0.043 * tint, 0, 0.71);
    const wear = ash ? 0.32 + 0.36 * edge : bell(along(tracks, x, z) + 0.11 * tint);
    const grain = sin(11 * x + 13 * z) * sin(21 * z - 4 * x);
    const c = wash(
      ash ? 0x754248 : 0x854443,
      ash ? 0xc58362 : 0xe7a36d,
      0.14 + 0.7 * wear + 0.127 * tint + 0.063 * grain,
    );
    c.lerp(paint(0x432434), 0.82 * (1 - edge)).multiplyScalar(
      0.78 + 0.18 * edge + 0.08 * tint + 0.045 * grain,
    );
    const hot = bell(distance(x, z, molten) / 0.69),
      light = lampLight(x, z);
    c.r += 0.52 * hot + 0.57 * light;
    c.g += 0.062 * hot + 0.19 * light;
    c.b += 0.021 * light;
    for (const [a, b] of steps) {
      const reflection = bell((x - a) / 0.68) * bell((z - b) / 1.01);
      c.r += 0.48 * reflection;
      c.g += 0.138 * reflection;
    }
    for (const { x: a, z: b } of warps) {
      const glint = bell((abs(x - a) - 0.87) / 0.54) * bell((z - b - 0.53) / 0.81);
      c.r += glint * 0.65;
      c.g += glint * 0.209;
    }
    for (const [a, b] of plants) {
      const glow = exp(-1.73 * (sq(x - a - 0.91) + sq(z - b - 0.64)));
      c.g += glow * 0.21;
      c.b += glow * 0.24;
    }
    return [-0.009, c];
  }

  // A shared irregular ground skin descends into the inlet. Only the walks
  // and the liquid need fine colour samples. Leave the remote rock in shade.
  const n = 6;
  function sample(i, j) {
    const key = i + j * 512;
    if (g.seam.has(key)) return g.seam.get(key);
    const a = i % n ? 0.25 * sin(i * 33.54 + j * 21.68) : 0,
      b = j % n ? 0.25 * cos(i * 14.31 - j * 29.14) : 0;
    const x = (i + a) / n - 0.5,
      z = (j + b) / n - 0.5;
    const [y, c] = ground(x, z),
      index = v(x, y, z, c);
    g.seam.set(key, index);
    return index;
  }
  const dense = (x, z) => inside(x, z) && (!solid(x, z) || molten(x, z));
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (warps.some((p) => x === p.x && z === p.z + 1)) continue; // stairwell
      const fine = dense(x, z);
      at(x, z, open(x, z) ? 6 : 0);
      const point = (i, j) => sample(x * n + i, z * n + j);
      if (fine) {
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++)
            quad(point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j));
      } else {
        const o = point(n / 2, n / 2);
        for (const [i, j, dx, dz] of [
          [0, 0, 1, 0],
          [n, 0, 0, 1],
          [n, n, -1, 0],
          [0, n, 0, -1],
        ]) {
          const k = dense(x + dz, z - dx) ? 1 : n / 2;
          for (let t = 0; t < n; t += k)
            tri(point(i + t * dx, j + t * dz), o, point(i + (t + k) * dx, j + (t + k) * dz));
        }
      }
    }

  // Clip the cooling joints to one another, then cut the faces touching
  // walkable squares back to the closest point on the actual wall.
  function clip(poly, a, b, d) {
    const out = [];
    let [x, z] = poly[poly.length - 1],
      s = x * a + z * b - d;
    for (const [u, w] of poly) {
      const t = u * a + w * b - d;
      if (t > 0 !== s > 0) {
        const k = s / (s - t);
        out.push([x + (u - x) * k, z + (w - z) * k]);
      }
      if (t <= 0) out.push([u, w]);
      x = u;
      z = w;
      s = t;
    }
    return out;
  }
  function fractures(x0, z0, x1, z1, spacing, region, build) {
    const seeds = [];
    for (let z = z0; z < z1; z += spacing * 0.84)
      for (let x = x0; x < x1; x += spacing * 1.13) {
        const a = x + between(-0.54, 0.54) * spacing,
          b = z + between(-0.39, 0.39) * spacing;
        if (region(round(a), round(b))) seeds.push([a, b]);
      }
    for (const [x, z] of seeds) {
      const r = spacing * 1.09;
      let poly = [
        [-r, -r],
        [r, -r],
        [r, r],
        [-r, r],
      ];
      for (const [u, w] of seeds) {
        if (abs(u - x) > 3 * r || abs(w - z) > 3 * r || (u === x && w === z)) continue;
        const a = u - x,
          b = (w - z) * 1.33;
        poly = clip(poly, a, b, (a * a + b * (w - z)) * 0.5);
      }
      const reach = Math.ceil(1.42 * r);
      for (let j = round(z) - reach; j <= round(z) + reach; j++)
        for (let i = round(x) - reach; i <= round(x) + reach; i++) {
          if (region(i, j)) continue;
          const a = i - x + max(-0.5, min(0.5, x - i)),
            b = j - z + max(-0.5, min(0.5, z - j));
          if (a * a + b * b < 2 * r * r) poly = clip(poly, a, b, a * a + b * b);
        }
      // Keep short edges from collapsing after the field's position packing.
      const pts = poly.filter(([a, b], i) => {
        const [u, w] = poly[(i + 1) % poly.length];
        return hypot(u - a, w - b) > 0.033 * spacing;
      });
      if (pts.length < 3) continue;
      let u = 0,
        w = 0;
      for (const [a, b] of pts) {
        u += a / pts.length;
        w += b / pts.length;
      }
      at(x + u, z + w);
      build(
        x + u,
        z + w,
        pts.map(([a, b]) => [a - u, b - w]),
      );
    }
  }

  // Ease down the cutaway towards every walk to the north. The gallery is
  // seen from +Z, so exposed back faces can rise well above the front lip.
  function limit(x, z) {
    let h = 4.6;
    for (let j = floor(z); j >= max(1, floor(z) - 4); j--)
      for (let i = round(x) - 2; i <= round(x) + 2; i++) {
        if (!open(i, j)) continue;
        const dz = z - j - 0.5,
          dx = max(0, abs(x - i) - 0.47);
        if (dz >= -0.03) h = min(h, 0.21 + 0.93 * max(0, dz) + 1.45 * dx);
      }
    return h;
  }
  const clinker = [0x54213a, 0x34243a, 0x48263a, 0x622439, 0x3f1d32, 0x462238];
  const ridge = [0x814040, 0xa74d40, 0x77374a, 0x9c4434, 0x723a48];
  fractures(0.1, 0.15, width, height, 1.02, cliff, (x, z, poly) => {
    const d = distance(x, z, open, 4),
      bank = distance(x, z, molten, 3);
    const hot = heat(x, z),
      pool = bell(bank / 0.88);
    const far = min(d, bank) > 2.74 && hot < 0.21;
    const cool = 1 - smooth(min(d, bank), 0.74, 3.96);
    const h =
      (1.41 + 0.45 * swirl(x * 0.47, z * 0.57) + between(-0.48, 0.65)) *
      (0.62 + 0.61 * smooth(d, 0, 2.9)) *
      (1 - 0.37 * hot);
    const peak = min(h + (z < 1.52 ? 0.86 : 0), limit(x, z), bank * 2.2 + 1.1);
    const rock = choose(clinker),
      high = wash(rock, choose(ridge), between(0.38, 0.92));
    // Broad runs of quenched glass along the inlet. Leave warm
    // ironstone in the broken shoulders above the pool.
    const glass = smooth(swirl(0.58 * x, 0.39 * z) + 0.32 * cos(x - z), -0.63, 0.59);
    high.lerp(paint(0x48415a), 0.69 * glass);
    const shoulder = between(0.33, 0.63),
      slope = between(-0.19, 0.19);
    const profile = far
      ? [
          [-0.12, 0.99, coal, 0.32],
          [0.7, 0.96, rock, 0.55],
          [0.94, 0.83, high, 0.79],
          [1, 0.64, high, 0.75],
        ]
      : [
          [-0.12, 1, coal, 0.39],
          [0, 1, coal, 0.59],
          [0.043, 0.988, mulberry, 0.84],
          [0.125, 0.983, mulberry, 0.56],
          [shoulder - 0.09, 0.88, rock, 0.76],
          [shoulder - 0.042, 0.89, soot, 0.65],
          [shoulder, 0.98, rock, 0.95],
          [shoulder + 0.05, 0.964, high, 0.81],
          [0.85, 0.87, rock, 0.82],
          [0.954, 0.79, high, 1.04],
          [1, 0.63, high, 0.93],
        ];
    const cols = poly.map(([a, b]) => {
      const u = x + a,
        w = z + b,
        lit = lampLight(u, w),
        edge = limit(u, w);
      const p = min(peak * (1 + slope * a + 0.15 * swirl(u, w)), edge, 3.6 - 3.08 * lit);
      const e = heat(u, w) * smooth(distance(u, w, open, 1), 0, 0.54);
      const seam = min(0.51 * e, 0.58 * edge);
      return [a, b, max(p, seam + 0.15), e, seam, lit, between(0.76, 1.15)];
    });
    // The outermost ring shares a recessed incandescent edge with the
    // neighbouring plate. The bank darkens rapidly above that channel.
    for (let j = 0; j < profile.length; j++) {
      const [t, r, c, k] = profile[j],
        start = g.p.length / 3;
      for (const [a, b, p, e, seam, lit, shade] of cols) {
        const inset = t <= 0 ? 0 : t < 0.06 ? 0.095 : 0.206;
        const s = r * (1 - inset * e),
          u = x + a * s,
          w = z + b * s;
        const y = t < 0 ? t : seam + t * (p - seam);
        const tint = dye(c, k * (0.27 + cool * 0.73) * shade);
        const split = smooth(a - 0.63 * b + slope, -0.21, 0.54) * cool;
        if (t === 0.954) tint.lerp(paint(0xc58976), 0.23 * split);
        if (t === shoulder + 0.05) tint.lerp(paint(0xb5573d), 0.31 * split);
        const glow = (t <= 0 ? 2.1 : t < 0.06 ? 1.69 : t < 0.14 ? 0.29 : 0.104) * e ** 3;
        const light = lit * bell((y - 0.72) / 0.63);
        tint.r += glow + 0.54 * light + 0.44 * pool * exp(-2 * y);
        tint.g += glow * (t <= 0 ? 0.33 : 0.092) + 0.17 * light + 0.055 * pool * exp(-2 * y);
        tint.b += 0.013 * glow + 0.021 * light;
        v(u, y, w, tint);
      }
      if (j) join(start - cols.length, start, cols.length);
    }
    lid(g.p.length / 3 - cols.length, cols.length, v(x, peak * 1.068, z, high, 0.25 + 0.55 * cool));
  });

  function shard(x, y, z, w, h, d, c, base = soot, n = 6, tilt = 0) {
    const angle = random() * tau,
      start = g.p.length / 3;
    for (let j = 0; j < n; j++) {
      const t = angle + (tau * j) / n,
        k = between(0.77, 1.15);
      v(x + w * cos(t) * k, y, z + d * sin(t) * k, base);
    }
    for (let j = 0; j < n; j++) {
      const t = angle + (tau * j) / n,
        k = between(0.44, 0.82);
      v(x + w * (cos(t) * k + tilt), y + h * between(0.63, 0.91), z + d * sin(t) * k, c, between(0.68, 1.03));
    }
    join(start, start + n, n);
    lid(start + n, n, v(x + w * tilt, y + h, z, c, 1.13));
  }

  // The middle of the pool has torn open. Rafts retain a cooler top skin
  // while their fractured sides pick up the yellow of the melt below.
  fractures(13, 4, 25.6, 8.7, 0.51, molten, (x, z, poly) => {
    const d = distance(x, z, (i, j) => !molten(i, j));
    const drift = sin(x * 2.9 + sin(4 * z)) + cos(z * 4.8 - 0.9 * x);
    const r = 0.97 - smooth(d, 0.11, 1.04) * (0.59 + 0.22 * drift);
    if (r < 0.26 || d < 0.19 || (d > 0.67 && random() < 0.43)) return;
    const top = -0.185 + 0.024 * drift + between(-0.022, 0.015);
    const color = wash(0x48223b, 0xb92a21, 1.1 - r);
    for (const [t, y, c] of [
      [1, -0.32, amber],
      [0.93, top - 0.046, 0xff4d0a],
      [0.77, top, color],
    ]) {
      const start = g.p.length / 3;
      for (const [u, w] of poly) v(x + u * r * t, y + 0.036 * w, z + w * r * t, c);
      if (t !== 1) join(start - poly.length, start, poly.length);
    }
    lid(g.p.length / 3 - poly.length, poly.length, v(x, top + 0.017, z, color, 0.76));
  });
  for (const [x, z, r] of [
    [14.81, 5.41, 0.37],
    [17.45, 4.72, 0.28],
    [19.28, 5.62, 0.67],
    [18.56, 7.2, 0.35],
    [23.39, 5.1, 0.47],
  ]) {
    at(x, z);
    for (let j = 0; j < 5; j++) {
      const arc = [],
        a = random() * tau,
        radius = r * between(0.43, 1.13);
      for (let i = 0; i <= 9; i++) {
        const t = a + i * 0.14,
          k = radius * (1 + 0.09 * sin(4 * t));
        arc.push([
          x + cos(t) * k,
          -0.205 + 0.009 * sin(t),
          z + sin(t) * k * 0.65,
          0.005 + 0.024 * sin((i * PI) / 9),
          j % 2 ? amber : 0xff5c13,
        ]);
      }
      pipe(amber, 0.02, arc, 5);
    }
    for (let i = 0; i < 13; i++) {
      const t = random() * tau,
        f = random(),
        s = between(0.009, 0.031);
      const a = x + cos(t) * r * f,
        b = z + sin(t) * r * f;
      const h = -0.2 + (i < 6 ? 0 : between(0.29, 1.41));
      shard(a, h, b, s * 1.2, s * (i < 6 ? 2 : 2.8), s, i % 2 ? filament : amber, flare, 4, 0.54);
    }
  }
  // Loose, cooling tongues pile up against the toe of each scarp.
  for (const [x, z] of floorCells) {
    const edge = distance(x, z, cliff, 1);
    if (edge > 0.93 || z === 0) continue;
    at(x, z);
    for (let i = 0; i < 12; i++) {
      const a = x + between(-0.83, 0.83),
        b = z + between(-0.83, 0.83);
      if (!cliff(round(a), round(b))) continue;
      const r = min(between(0.06, 0.33), distance(a, b, open, 1) + 0.067);
      const hot = heat(a, b);
      const c = wash(choose(ridge), flare, 0.54 * hot);
      shard(a, -0.046, b, r, r * between(0.8, 2.16), r * 0.87, c, choose(clinker), 6, 0.12);
      if (random() < 0.23) {
        for (let j = 0; j < 3; j++) {
          const s = between(0.025, 0.068);
          shard(
            a + j * 0.046,
            r * 0.54,
            b + 0.07,
            s,
            s * between(2.7, 5.3),
            s * 0.93,
            j === 1 ? amber : brass,
            red,
            5,
            j - 1,
          );
        }
      }
    }
  }
  // Scuffed silt, mica and small pieces of spalled rock. Keep the grunts'
  // sightlines and both item approaches free of raised props.
  for (const [x, z] of floorCells) {
    if (!z || tile(x, z) === 0x2af) continue;
    at(x, z, 6);
    for (let i = 0; i < 9; i++) {
      const u = x + between(-0.5, 0.5),
        w = z + between(-0.5, 0.5),
        d = distance(u, w, solid, 1);
      if (d > between(0.14, 0.51) && random() < 0.83) continue;
      const r = between(0.015, 0.091) * (d > 0.36 ? 0.56 : 1);
      const c = choose([0xcd805c, 0xf6b569, 0x823c38, 0x713e41, 0xed9651]);
      const o = v(u, -0.003, w, c, 0.91);
      for (let j = 0; j < 5; j++) {
        const t = (tau * j) / 5,
          a = r * cos(t),
          b = r * 0.54 * sin(t);
        v(u + a + 0.24 * b, -0.007, w + b, c, 0.72 + 0.32 * cos(t));
      }
      lid(o + 1, 5, o);
      if (d < 0.18 && random() < 0.46) shard(u, -0.012, w, r, r * 0.75, r * 0.8, choose(ridge), mulberry, 5);
    }
  }

  // Stamped volcano crest. The raised border, trapezoidal vent and open
  // foot of the mountain are separate from the red enamel underneath.
  function crest(x, y, z, r, front = false) {
    const shape = (t, points, c) => {
      const id = points.map(([a, b]) =>
        front ? v(x + a * r, y - b * r, z + t, c) : v(x + a * r, y + t, z + b * r, c),
      );
      for (let j = 2; j < id.length; j++) tri(id[0], id[j], id[j - 1]);
    };
    for (const s of [-1, 1]) {
      const half = [
        [-0.98, 0.59],
        [-0.34, -0.68],
        [0, -0.31],
        [-0.44, 0.59],
      ];
      const fin = [
        [-0.44, 0.59],
        [0, -0.31],
        [0, 0.22],
        [-0.2, 0.59],
      ];
      for (const p of [half, fin])
        shape(0.004, s === 1 ? p : p.map(([a, b]) => [-a, b]).reverse(), porcelain);
    }
    shape(
      0.008,
      [
        [-0.23, -0.69],
        [0.23, -0.69],
        [0, -0.44],
      ],
      amber,
    );
  }

  // The main deck bends twice around the central buttress. Miter adjoining
  // spans at their tangent bisectors so both side channels continue through
  // the turns. The service grilles have a lower bed below the individual bars.
  function deck(nodes, width) {
    const tangents = nodes
      .slice(1)
      .map(([x, z], i) => new T.Vector2(x - nodes[i][0], z - nodes[i][1]).normalize());
    const offset = nodes.map((_, i) => {
      const a = tangents[i] || tangents[i - 1],
        b = tangents[i - 1] || a;
      const t = a.clone().add(b).normalize();
      return [t.y / t.dot(a), -t.x / t.dot(a)];
    });
    let seq = 0;
    for (let j = 0; j < tangents.length; j++) {
      const [x, z] = nodes[j],
        dx = nodes[j + 1][0] - x,
        dz = nodes[j + 1][1] - z;
      const len = hypot(dx, dz),
        pieces = max(1, round(len / 1.07));
      const angle = atan2(-dx, dz);
      function pos(u, s) {
        const t = s / len;
        return [
          x + t * dx + u * ((1 - t) * offset[j][0] + t * offset[j + 1][0]),
          z + t * dz + u * ((1 - t) * offset[j][1] + t * offset[j + 1][1]),
        ];
      }
      for (let i = 0; i < pieces; i++, seq++) {
        const start = (len * i) / pieces,
          end = (len * (i + 1)) / pieces,
          mid = (start + end) * 0.5,
          span = end - start;
        const [a, b] = pos(0, mid),
          w = width * 0.5;
        at(a, b, 6);
        const strip = (c, y, u0, u1, s0 = start, s1 = end, k = 1) => {
          const mark = (u, s, f) => {
            const [X, Z] = pos(u, s);
            return v(X, y, Z, c, f);
          };
          quad(mark(u0, s0, k), mark(u0, s1, 1), mark(u1, s1, 1), mark(u1, s0, k));
        };
        strip(0x4f2b32, -0.006, -w - 0.041, w + 0.041);
        strip(0x201829, -0.003, -w, w);
        const grate = seq % 4 === 2;
        const tint = choose([0x655563, 0x7f6462, 0x82665f, 0x745f68, 0x665666]);
        strip(tint, 0.003, -w + 0.124, w - 0.124, start + 0.018, end - 0.018, 0.74);
        strip(0xd49064, 0.006, -w + 0.12, w - 0.12, start + 0.021, start + 0.048);
        for (const s of [-1, 1]) {
          const lane = (t) => s * (w - t);
          strip(oxblood, 0.005, lane(0.04) - 0.039, lane(0.04) + 0.039);
          strip(red, 0.009, lane(0.053) - 0.031, lane(0.053) + 0.031, start + 0.016, end - 0.016);
          strip(brass, 0.012, lane(0.112) - 0.012, lane(0.112) + 0.012, start + 0.058, end - 0.058);
          strip(coal, 0.007, lane(0.195) - 0.042, lane(0.195) + 0.042, start + 0.11, end - 0.11);
          strip(copper, 0.009, lane(0.195) - 0.011, lane(0.195) + 0.011, start + 0.19, end - 0.19);
          const [u, t] = pos(lane(0.194), start + 0.108);
          disk(pewter, u, 0.014, t, 0.039, 0, 6);
          if (seq % 3 === 0)
            strip(cream, 0.014, lane(0.05) - 0.027, lane(0.05) + 0.027, mid - 0.104, mid + 0.104);
        }
        if (grate) {
          panel(iron, a, 0.008, b, width - 0.56, span * 0.77, 0, 0.053, angle);
          panel(coal, a, 0.011, b, width - 0.65, span * 0.68, 0, 0.038, angle);
          for (let k = -3; k <= 3; k++) {
            const [u, t] = pos(0, mid + k * 0.084 * span);
            panel(k % 2 ? steel : patina, u, 0.015, t, width - 0.615, 0.037, 0, 0, angle);
          }
        } else {
          for (const s of [-1, 1])
            for (const k of [-1, 0, 1]) {
              const [u, t] = pos(s * 0.134, mid + k * 0.166 * span);
              panel(0x603d44, u, 0.008, t, 0.184, 0.052, 0, 0, angle - 0.46 * s);
              panel(0xc68d70, u, 0.011, t - 0.009, 0.159, 0.023, 0, 0, angle - 0.46 * s);
            }
        }
      }
    }
  }
  deck(
    [
      [8, 14.46],
      [8, 16],
      [8.78, 16.78],
      [16.52, 16.78],
      [18.96, 19.22],
      [23.19, 19.22],
      [24.91, 17.5],
      [38.96, 17.5],
      [39.74, 16.72],
      [39.74, 14.74],
      [40, 13.46],
    ],
    1.31,
  );
  deck(
    [
      [10, 16.84],
      [10, 21.67],
    ],
    1.36,
  );
  deck(
    [
      [27, 15.46],
      [27, 17.57],
    ],
    1.31,
  );
  for (const [x, z] of [
    [10, 16.78],
    [27, 17.5],
  ]) {
    at(x, z, 6);
    disk(coal, x, 0.014, z, 1.04, 0.038, 8);
    disk(copper, x, 0.019, z, 0.969, 0, 8);
    disk(oxblood, x, 0.023, z, 0.913, 0, 8);
    disk(iron, x, 0.026, z, 0.719, 0, 16);
    disk(0xd48a59, x, 0.03, z, 0.638, 0, 20);
    disk(red, x, 0.033, z, 0.59, 0, 20);
    crest(x, 0.033, z, 0.441);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      disk(cream, x + cos(a) * 0.816, 0.031, z + sin(a) * 0.816, 0.048, 0, 6);
    }
  }

  // Pin the handrails into the cliff, never across a traversable edge.
  function rail(x1, x2, z, h, bays) {
    at((x1 + x2) * 0.5, z);
    for (let j = 0; j <= bays; j++) {
      const x = x1 + ((x2 - x1) * j) / bays;
      panel(iron, x, 0.131, z, 0.187, 0.22, 0.23, 0.032);
      panel(oxblood, x, h, z, 0.105, 0.124, h - 0.083, 0.019);
      panel(brass, x, h - 0.118, z, 0.114, 0.137, 0.066);
      panel(red, x, h + 0.055, z, 0.174, 0.182, 0.092, 0.033);
      if (j === bays) continue;
      const next = x + (x2 - x1) / bays;
      pipe(
        iron,
        0.029,
        [
          [x, 0.19, z],
          [next, 0.19, z],
        ],
        5,
      );
      if (h > 0.5) {
        pipe(
          steel,
          0.02,
          [
            [x, 0.2, z],
            [(x + next) * 0.5, h - 0.085, z],
            [next, 0.2, z],
          ],
          5,
        );
        pipe(
          copper,
          0.025,
          [
            [x, h - 0.2, z],
            [next, h - 0.2, z],
          ],
          6,
        );
      }
    }
    pipe(
      red,
      0.047,
      [
        [x1 - 0.077, h, z],
        [x2 + 0.077, h, z],
      ],
      8,
    );
    pipe(
      0xff9550,
      0.017,
      [
        [x1 - 0.065, h + 0.039, z + 0.016],
        [x2 + 0.065, h + 0.039, z + 0.016],
      ],
      5,
    );
  }
  rail(10.71, 16.98, 15.466, 0.78, 5);
  rail(18.65, 23.38, 17.46, 0.71, 4);
  rail(30.23, 38.22, 16.464, 0.76, 6);
  rail(29.39, 39.82, 18.544, 0.34, 8);
  rail(12.16, 14.94, 17.553, 0.33, 3);
  rail(19.35, 23.04, 21.56, 0.32, 3);

  for (const [x, z] of steps) {
    at(x, z, 6);
    panel(coal, x, -0.002, z, 1.075, 1.05, 0, 0.042);
    for (let i = 0; i < 5; i++) {
      const w = z + 0.4 - i * 0.2,
        y = -0.001 + i * 0.009;
      panel(iron, x, y, w, 0.925, 0.193, 0.04, 0.021);
      panel(i % 2 ? 0xa47255 : 0xb88b67, x, y + 0.005, w - 0.024, 0.882, 0.122);
      panel(brass, x, y + 0.011, w + 0.055, 0.892, 0.046);
      for (const s of [-1, 1]) disk(coal, x + s * 0.33, y + 0.012, w - 0.028, 0.022, 0, 6);
    }
    at(x, z);
    for (const s of [-1, 1]) {
      const a = x + 0.535 * s;
      panel(oxblood, a, 0.143, z, 0.124, 1.012, 0.225, 0.025);
      for (const dir of [-1, 1]) {
        const b = z + 0.407 * dir,
          level = 0.568 - 0.119 * dir;
        panel(iron, a, level, b, 0.093, 0.132, level, 0.019);
        panel(red, a, 0.18, b, 0.16, 0.19, 0.123, 0.029);
        disk(brass, a, level + 0.048, b, 0.086, 0.107, 8);
        disk(filament, a, level + 0.063, b, 0.059, 0, 8);
      }
      for (const f of [0.51, 1])
        pipe(
          f === 1 ? red : copper,
          0.037,
          [
            [a, 0.687 * f, z - 0.415],
            [a, 0.449 * f, z + 0.415],
          ],
          7,
        );
    }
  }

  // Both warps are southern thresholds. Drop the stair into shadow past the
  // last tile and leave the lintel cut away between the two illuminated jambs.
  for (const { x, z } of warps) {
    at(x, z, 6);
    panel(coal, x, 0.003, z + 0.03, 1.33, 1.04, 0, 0.081);
    panel(oxblood, x, 0.008, z + 0.044, 1.248, 0.986, 0, 0.069);
    panel(iron, x, 0.012, z + 0.079, 1.067, 0.874, 0, 0.055);
    for (const b of [-0.141, 0.108]) {
      for (const sign of [-1, 1]) {
        const a = x + sign * 0.185;
        panel(copper, a, 0.016, z + b + 0.027, 0.46, 0.17, 0, 0, -sign * 0.53);
        panel(porcelain, a, 0.021, z + b, 0.45, 0.122, 0, 0, -sign * 0.53);
      }
    }
    at(x, z);
    panel(0x130f1f, x, -0.63, z + 1, 1.04, 1.05);
    face(coal, x, -0.302, z + 0.5, 1.03, 0.654);
    for (const s of [-1, 1]) {
      panel(coal, x + 0.544 * s, 0.033, z + 0.99, 0.104, 1.02, 0.697);
      panel(soot, x + 1.04 * s, 0.017, z + 1, 0.92, 1.011, 0.071);
    }
    for (let j = 0; j < 5; j++) {
      const c = wash(steel, 0x150e23, j * 0.25),
        y = 0.014 - j * 0.127;
      panel(c, x, y, z + 0.606 + j * 0.2, 1.017, 0.2, 0.149);
      panel(j === 0 ? cream : mulberry, x, y + 0.006, z + 0.523 + j * 0.2, 1.016, 0.026);
    }
    for (const s of [-1, 1]) {
      const a = x + s * 0.889,
        b = z + 0.84;
      panel(soot, x + 1.28 * s, 0.324, b + 0.111, 0.48, 0.94, 0.43, 0.08);
      panel(iron, a, 0.26, b, 0.68, 0.754, 0.31, 0.112);
      panel(oxblood, a, 0.78, b, 0.535, 0.634, 0.61, 0.07);
      panel(red, a, 0.9, b, 0.572, 0.665, 0.209, 0.088);
      panel(copper, a, 0.942, b, 0.41, 0.413, 0.048, 0.069);
      disk(iron, a, 0.979, b, 0.178, 0.06, 10);
      disk(amber, a, 1.053, b, 0.124, 0.096, 10);
      disk(filament, a, 1.06, b, 0.091, 0, 10);
      // Guard the recessed lens with two nickel ears and a ceramic seat.
      disk(cream, a, 0.991, b, 0.149, 0.018, 12);
      for (const side of [-1, 1]) {
        const u = a + 0.214 * side;
        panel(iron, u, 0.986, b, 0.082, 0.347, 0.124, 0.037);
        panel(pewter, u, 1.011, b, 0.061, 0.231, 0.04, 0.028);
      }
      for (const j of [0, 1, 2]) {
        const t = z + 0.645 + j * 0.248;
        panel(iron, x + s * 0.616, 0.14, t, 0.11, 0.23, 0.19, 0.023);
        panel(amber, x + s * 0.616, 0.153, t, 0.072, 0.136);
      }
      pipe(red, 0.054, [
        [a, 0.449, b + 0.115],
        [x + s * 1.247, 0.508, b + 0.135],
        [x + s * 1.475, 0.61, b + 0.28],
      ]);
    }
  }

  // Twin extraction stations occupy the two 4 x 3 equipment stamps in the
  // ROM. The left half is a ventilated double cabinet. The right half is a
  // recessed impeller with an instrument desk facing the walk.
  for (const [x, z] of plants) {
    at(x, z);
    const a = x - 0.967,
      b = x + 0.971;
    panel(iron, x, 0.122, z - 0.89, 3.989, 2.7, 0.213, 0.112);
    panel(oxblood, x, 0.244, z - 0.84, 3.92, 2.59, 0.138, 0.095);
    panel(steel, x, 0.32, z - 0.85, 3.84, 2.52, 0.102, 0.093);
    for (const s of [-1, 1]) {
      const u = x + s * 1.5;
      // Chimneys, flanges and swan necks sunk into the rear bulkhead.
      disk(iron, u, 1.98, z - 1.96, 0.284, 1.78, 12);
      disk(red, u, 2.31, z - 1.96, 0.223, 0.48, 12);
      disk(pewter, u, 2.36, z - 1.96, 0.277, 0.113, 12);
      disk(iron, u, 2.388, z - 1.96, 0.18, 0, 12);
      for (let j = -1; j <= 1; j++) {
        const p = u + 0.174 * j;
        pipe(
          j === 0 ? red : copper,
          0.069,
          [
            [p, 1.9, z - 1.38],
            [p, 2.246, z - 1.46],
            [p, 2.42, z - 1.65],
            [p, 2.42, z - 2.15],
            [p, 2.31, z - 2.43],
            [p, 1.84, z - 2.6],
          ],
          8,
        );
      }
      panel(iron, u, 2.41, z - 2.38, 0.588, 0.141, 0.19, 0.041);
    }
    panel(iron, a, 1.979, z - 0.8, 1.86, 2.013, 1.78, 0.134);
    panel(red, a, 2.08, z - 0.827, 1.923, 1.995, 0.272, 0.136);
    panel(0xffcd94, a, 2.132, z - 0.824, 1.88, 1.93, 0.093, 0.128);
    const east = x > width / 2;
    panel(east ? 0xaebdc1 : cream, a, 2.166, z - 0.826, 1.69, 1.764, 0.046, 0.126);
    // Red service stripe interrupted by a countersunk slotted top hatch.
    panel(red, a - 0.48, 2.173, z - 0.827, 0.205, 1.731);
    panel(copper, a - 0.645, 2.174, z - 0.827, 0.04, 1.69);
    panel(steel, a + 0.14, 2.185, z - 0.874, 1.041, 1.023, 0.038, 0.108);
    panel(iron, a + 0.14, 2.195, z - 0.874, 0.948, 0.928, 0, 0.087);
    for (let j = -3; j <= 3; j++) {
      panel(j % 2 ? 0x857782 : pewter, a + 0.14, 2.246, z - 0.874 + j * 0.118, 0.83, 0.069, 0.073, 0.015);
    }
    // A bank of return bends on the eastern cooler, rising from
    // paired sockets astride the slotted inspection cover.
    if (east) {
      for (const dz of [-0.623, 0.623]) {
        panel(iron, a + 0.14, 2.234, z - 0.874 + dz, 0.976, 0.191, 0.092, 0.053);
      }
      for (let i = -1; i <= 1; i++) {
        const u = a + 0.14 + i * 0.312,
          t = z - 0.874,
          h = 2.49 - 0.061 * abs(i);
        for (const s of [-1, 1]) disk(brass, u, 2.277, t + s * 0.623, 0.101, 0.065, 8);
        pipe(
          copper,
          0.069,
          [
            [u, 2.245, t - 0.623],
            [u, h - 0.092, t - 0.613],
            [u, h, t - 0.491],
            [u, h, t + 0.491],
            [u, h - 0.092, t + 0.613],
            [u, 2.245, t + 0.623],
          ],
          8,
        );
      }
    }
    for (const s of [-1, 1]) {
      const u = a + s * 0.441;
      face(0xa96951, u, 1.064, z + 0.255, 0.861, 1.444, 0.1, 0.083);
      face(0xedc796, u, 1.086, z + 0.281, 0.825, 1.373, 0.083, 0.069);
      face(0xffe3b6, u, 1.48, z + 0.294, 0.663, 0.376, 0, 0.031);
      face(oxblood, u, 1.502, z + 0.305, 0.568, 0.069);
      face(iron, u, 0.792, z + 0.309, 0.547, 0.433, 0, 0.047);
      for (let i = 0; i < 4; i++) face(steel, u, 0.64 + i * 0.096, z + 0.337, 0.491, 0.043, 0.043, 0.012);
      face(iron, u - s * 0.29, 1.163, z + 0.306, 0.102, 0.242, 0.043, 0.019);
      face(pewter, u - s * 0.29, 1.188, z + 0.356, 0.046, 0.144, 0.055, 0.013);
      face(red, u, 1.961, z + 0.186, 0.807, 0.1);
      for (const t of [-1, 1]) disk(cream, u + t * 0.322, 1.957, z + 0.205, 0.024, 0, 6, true);
    }
    face(iron, a, 1.935, z + 0.219, 0.611, 0.301, 0.071, 0.054);
    face(red, a, 1.935, z + 0.229, 0.552, 0.239, 0, 0.039);
    crest(a, 1.954, z + 0.23, 0.167, true);
    // Angled corner posts and a ribbed collar around the fan well.
    panel(iron, b, 1.42, z - 0.965, 1.86, 1.86, 1.24, 0.205);
    panel(oxblood, b, 1.57, z - 0.96, 1.901, 1.94, 0.479, 0.226);
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const u = b + s * 0.699,
          w = z - 0.96 + t * 0.713;
        panel(cream, u, 1.733, w, 0.36, 0.361, 0.742, 0.067);
        disk(iron, u, 1.757, w, 0.066, 0.04, 6);
        disk(brass, u, 1.766, w, 0.042, 0, 6);
      }
    const f = z - 0.96;
    for (const [r, y, h, c] of [
      [0.955, 1.593, 0.197, iron],
      [0.928, 1.713, 0.154, copper],
      [0.9, 1.813, 0.17, red],
      [0.858, 1.843, 0.06, flare],
      [0.764, 1.856, 0.063, cream],
      [0.721, 1.866, 0, steel],
      [0.667, 1.873, 0, coal],
    ])
      disk(c, b, y, f, r, h, 32);
    for (let j = 0; j < 10; j++) {
      const t = (tau * j) / 10;
      const blade = (r, angle, y, c) => v(b + r * cos(t + angle), y, f + r * sin(t + angle), c);
      quad(
        blade(0.168, -0.4, 1.922, iron),
        blade(0.17, 0.03, 1.881, patina),
        blade(0.624, 0.47, 1.89, steel),
        blade(0.647, 0.08, 1.927, pewter),
      );
      disk(cream, b + cos(t) * 0.822, 1.852, f + sin(t) * 0.822, 0.026, 0, 6);
    }
    disk(copper, b, 1.966, f, 0.22, 0.112, 14);
    disk(iron, b, 2.013, f, 0.169, 0.071, 12);
    disk(brass, b, 2.023, f, 0.075, 0.021, 6);
    for (let j = 0; j < 3; j++) {
      const t = (j * PI) / 3;
      pipe(
        iron,
        0.019,
        [
          [b - 0.711 * cos(t), 1.875, f - 0.711 * sin(t)],
          [b - 0.159 * cos(t), 1.986, f - 0.159 * sin(t)],
          [b + 0.159 * cos(t), 1.986, f + 0.159 * sin(t)],
          [b + 0.711 * cos(t), 1.875, f + 0.711 * sin(t)],
        ],
        5,
      );
    }
    // Recessed live gauges, plotting trace and rocker switches.
    panel(iron, b, 1.412, z + 0.131, 1.41, 0.477, 1.213, 0.086);
    face(steel, b, 1.102, z + 0.392, 1.339, 0.56, 0.12, 0.072);
    face(coal, b - 0.186, 1.118, z + 0.408, 0.851, 0.398, 0, 0.043);
    face(0x168489, b - 0.186, 1.118, z + 0.413, 0.769, 0.324, 0, 0.03);
    for (let j = 0; j < 6; j++) {
      const h = 0.06 + 0.179 * sq(cos(j * 0.725 + x));
      face(glass, b - 0.49 + 0.082 * j, 0.999 + h * 0.5, z + 0.418, 0.052, h);
    }
    for (const s of [-1, 1]) {
      disk(iron, b + 0.431, 1.122 + s * 0.116, z + 0.421, 0.106, 0.044, 12, true);
      disk(porcelain, b + 0.431, 1.122 + s * 0.116, z + 0.427, 0.081, 0, 12, true);
      face(red, b + 0.431, 1.122 + s * 0.116, z + 0.435, 0.023, 0.102, 0, 0, s * 0.748);
      for (let j = 0; j < 3; j++) {
        face(j === 2 ? amber : glass, b + 0.055, 1.032 + j * 0.087, z + 0.431, 0.141, 0.042);
        face(
          j === 2 ? flare : cream,
          b + s * (0.154 + j * 0.1),
          0.679,
          z + 0.417,
          0.066,
          0.106,
          0.077,
          0.012,
        );
      }
      pipe(copper, 0.048, [
        [b + s * 0.807, 0.325, z + 0.29],
        [b + s * 0.807, 0.861, z + 0.29],
        [b + s * 0.807, 1.021, z + 0.19],
        [b + s * 0.807, 1.039, z - 0.11],
      ]);
      disk(iron, b + s * 0.807, 0.53, z + 0.29, 0.076, 0.091, 8);
    }
    panel(red, b, 1.491, z + 0.114, 1.438, 0.516, 0.113, 0.074);
    panel(iron, b, 1.506, z + 0.141, 1.248, 0.32, 0, 0.033);
    for (let j = 0; j < 8; j++)
      panel(
        j === 6 ? amber : j < 3 ? glass : pewter,
        b - 0.506 + j * 0.146,
        1.544,
        z + 0.158,
        0.089,
        0.161,
        0.046,
        0.019,
      );
    for (let j = 0; j < 4; j++)
      face(j === 0 ? amber : steel, b - 0.323 + 0.21 * j, 0.442, z + 0.415, 0.14, 0.041);
    for (let j = 0; j < 13; j++)
      panel(j % 2 ? coal : brass, x - 1.67 + j * 0.278, 0.33, z + 0.348, 0.146, 0.096, 0, 0, 0.37);
  }

  // Small hooded survey lights pick out changes of direction in the tunnel.
  for (const [x, z] of lamps) {
    at(x, z);
    disk(iron, x, 0.716, z, 0.105, 0.774, 8);
    disk(oxblood, x, 0.806, z, 0.177, 0.147, 8);
    disk(brass, x, 0.848, z, 0.145, 0.05, 8);
    disk(amber, x, 1.184, z, 0.115, 0.342, 8);
    disk(filament, x, 1.078, z, 0.12, 0.141, 8);
    for (let j = 0; j < 4; j++) {
      const t = j * PI * 0.5 + 0.78;
      panel(iron, x + 0.124 * cos(t), 1.187, z + 0.124 * sin(t), 0.03, 0.031, 0.368);
    }
    disk(red, x, 1.264, z, 0.175, 0.113, 8);
    disk(copper, x, 1.302, z, 0.091, 0.054, 8);
  }

  // Back the skylines with a continuous folded wall. This carries the
  // silhouette past the top of the cartridge at the two northern landings.
  const slopes = [-0.49, -1.21, -2.76, -3.98, -5.96, -7.34, -9, -10.72, -13.39, -16.87, -22.25];
  function fold(i, t) {
    const x = i * 1.19,
      z = slopes[t],
      k = swirl(x * 0.68, z * 0.78);
    const h = t === 0 ? -0.046 : 1.58 + 0.42 * k + 0.22 * min(10, -z);
    return v(x + 0.29 * k, h, z + (t === 0 ? 0 : 0.32 * k), wash(coal, mulberry, 0.34 + 0.34 * k), 0.53);
  }
  for (let i = -5; i < 48; i++)
    for (let j = 1; j < slopes.length; j++) {
      at(floor(i / 9) * 10.71 + 5, slopes[j] < -10 ? -16 : -5);
      quad(fold(i, j - 1), fold(i + 1, j - 1), fold(i + 1, j), fold(i, j));
    }

  // Glossy obsidian splinters and pockets of coals on the cooler, layered
  // country rock. Grow them in slanting fans, with the tall blades at back.
  const seams = [
    [5.84, 17.21, 1.65],
    [7.97, 20.51, 0.93],
    [13.49, 19.41, 1.37],
    [14.9, 14.77, 1.52],
    [18.9, 16.55, 1.32],
    [22.8, 16.36, 1.41],
    [24.1, 12.8, 1.24],
    [29.66, 10.36, 1.49],
    [32.68, 15.47, 1.55],
    [36.36, 15.48, 1.22],
    [37.98, 10.28, 1.75],
    [41.97, 8.68, 1.66],
    [41.63, 16.5, 1.15],
    [42.16, 3.27, 1.7],
    [34.65, 2.77, 1.28],
    [28.17, 1.03, 1.88],
    [21.35, 2.76, 2.16],
    [16.27, 2.77, 2.1],
    [7.62, 3.41, 1.61],
    [6.24, 9.51, 1.63],
    [10.75, 9.67, 1.41],
    [11.78, 12.67, 1.19],
    [20.88, 10.97, 1.66],
    [31.8, 6.11, 1.86],
    [23.6, 22.67, 1.28],
    [27.77, 20.93, 1.67],
    [34.39, 20.67, 1.38],
    [39.04, 20.4, 1.22],
  ];
  for (const [x, z, height] of seams) {
    at(x, z);
    for (let i = -3; i <= 3; i++) {
      const a = x + 0.259 * i,
        b = z + 0.147 * abs(i) + between(-0.27, 0.18);
      const d = distance(a, b, open, 1);
      if (!cliff(round(a), round(b)) || d < 0.22) continue;
      const h = min(limit(a, b) * 0.96, height * between(0.97, 1.61) * (1 - 0.13 * abs(i)));
      const r = min(0.52 * d, between(0.177, 0.366));
      const glow = i % 3 === 0;
      const profile = [
        [-0.12, 1, soot],
        [0.38, 1.04, mulberry],
        [0.56, 0.791, coal],
        [0.593, 0.805, glow ? 0xff4a17 : rust],
        [0.616, 0.867, glow ? 0xff8b1e : mulberry],
        [0.64, 0.85, 0x351f37],
        [0.87, 0.64, 0x332438],
        [0.976, 0.431, 0x654357],
      ];
      const start = g.p.length / 3;
      for (const [t, k, c] of profile) {
        const ring = g.p.length / 3;
        for (let j = 0; j < 6; j++) {
          const angle = (tau * j) / 6 + 0.44 * i;
          const u = cos(angle),
            w = sin(angle),
            s = r * t * i * 0.273;
          v(a + r * u * k + s, h * t * (1 + 0.084 * u), b + r * w * k - t * r * 0.36, c, 0.89 + 0.18 * u);
        }
        if (ring > start) join(ring - 6, ring, 6);
      }
      lid(g.p.length / 3 - 6, 6, v(a + r * i * 0.302, h, b - 0.33 * r, 0x986058));
      if (glow)
        for (let j = 0; j < 3; j++) {
          const s = between(0.011, 0.023);
          shard(
            a + between(-0.35, 0.35),
            h + between(0.026, 0.483),
            b + between(-0.25, 0.24),
            s,
            s * 2,
            s,
            filament,
            flare,
            4,
            -0.57,
          );
        }
    }
  }

  // A ragged chilled lip follows the actual inlet, including the two
  // one-cell peninsulas holding the collectible balls. Along the bank
  // the lava has pulled into overlapping ropes around still-liquid eyes.
  for (let z = 4; z <= 8; z++)
    for (let x = 13; x <= 25; x++) {
      if (!molten(x, z)) continue;
      at(x, z);
      for (const [dx, dz] of [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ]) {
        if (molten(x + dx, z + dz)) continue;
        for (let i = 0; i < 6; i++) {
          const r = between(0.087, 0.23),
            d = between(0.34, 0.433),
            s = (i - 2.5) / 6;
          const a = x + d * dx + s * dz,
            b = z + d * dz - s * dx;
          const h = min(0.4, 0.245 + between(0.21, 0.83) * r);
          shard(a, -0.24, b, r, h, 0.79 * r, choose([0x482439, 0x602636, 0x703039, 0x392039]), 0xff6514, 7);
          if (random() < 0.48) {
            const f = r * 0.286;
            shard(a - 0.78 * r * dx, -0.147, b - 0.78 * r * dz, f, f * 1.37, f, red, amber, 4);
          }
        }
      }
    }
  for (const [x, z, r] of [
    [15.31, 5.3, 0.34],
    [18.61, 6.18, 0.65],
    [19.31, 7.56, 0.27],
    [22.36, 5.42, 0.48],
  ]) {
    at(x, z);
    for (let j = 0; j < 4; j++) {
      const line = [],
        t0 = between(0, tau);
      for (let i = 0; i <= 14; i++) {
        const t = t0 + 0.197 * i,
          k = (0.71 + 0.212 * j) * (1 + 0.11 * sin(5 * t) + 0.113 * sin(2 * t));
        const w = 0.015 + 0.071 * sin((i * PI) / 14) ** 2;
        line.push([
          x + cos(t) * r * k,
          -0.208 + 0.038 * sin(3 * t),
          z + sin(t) * r * k * 0.56,
          w,
          i % 7 === 1 ? 0xff6114 : j === 0 ? amber : 0xa52518,
        ]);
      }
      pipe(red, 0.044, line, 6);
    }
    shard(x, -0.255, z, 0.35 * r, 0.286 * r, 0.28 * r, filament, amber, 9);
  }

  // Opposing temperature probes hang from the cabinet housings. Braced
  // elbows and ceramic insulators keep the cable clear of the pool.
  for (const [x, z] of plants) {
    // (26,4) is an open notch beside the east housing. Finish the bend
    // behind its north edge before dropping the probe into the inlet.
    const s = x < 20 ? 1 : -1,
      u = x + 3.32 * s;
    at(u, z);
    pipe(
      iron,
      0.164,
      [
        [x + 1.64 * s, 1.14, z - 0.81],
        [u - 0.239 * s, 1.31, z - 0.81],
        [u, 1.31, z - 0.57],
        [u, 1.31, z + 0.54],
        [u, 1.164, z + 0.747],
        [u, 0.975, z + 0.79],
      ],
      10,
    );
    pipe(red, 0.06, [
      [x + 1.69 * s, 1.344, z - 0.81],
      [u - 0.239 * s, 1.51, z - 0.81],
      [u, 1.51, z - 0.57],
      [u, 1.51, z + 0.54],
      [u, 1.3, z + 0.927],
      [u, 0.97, z + 0.946],
    ]);
    disk(iron, u, 0.991, z + 0.79, 0.23, 0.173, 10);
    disk(brass, u, 1.003, z + 0.79, 0.24, 0.071, 10);
    for (let i = 0; i < 4; i++) disk(i === 0 ? red : cream, u, 0.874 - i * 0.125, z + 0.79, 0.158, 0.109, 9);
    disk(steel, u, 0.921, z + 0.79, 0.098, 1.092, 10);
    disk(amber, u, 0.09, z + 0.79, 0.136, 0.245, 10);
    for (let i = 0; i < 9; i++) {
      const t = (tau * i) / 9,
        r = between(0.13, 0.263);
      shard(
        u + r * cos(t),
        between(-0.06, 0.255),
        z + 0.79 + r * sin(t),
        0.018,
        0.049,
        0.017,
        amber,
        flare,
        4,
      );
    }
  }

  // Twin leads hang between consecutive posts on the narrow east stair.
  for (const [x, z] of steps) {
    if (!steps.some(([a, b]) => a === x && b === z + 3)) continue;
    at(x, z + 1.5);
    for (const s of [-1, 1]) {
      const a = x + 0.489 * s;
      for (const j of [0, 1]) {
        const path = [];
        for (let i = 0; i <= 8; i++) {
          const t = i / 8,
            sag = 4 * t * (1 - t);
          path.push([
            a - 0.026 * s * sag,
            0.41 + 0.24 * t - (0.179 + 0.038 * j) * sag - 0.152 * j,
            z + 0.41 + 2.18 * t,
          ]);
        }
        pipe(j ? iron : red, j ? 0.029 : 0.042, path, 7);
      }
      for (const b of [z + 0.452, z + 2.53]) {
        panel(oxblood, a, 0.143, b, 0.123, 0.16, 0.17, 0.022);
        panel(brass, a, 0.149, b, 0.131, 0.092);
      }
      for (let i = 0; i < 3; i++) {
        panel(0x733833, x + s * 0.36, 0.001, z + 0.694 + i * 0.142, 0.121, 0.071, 0, 0, s * 0.48);
        panel(0xfcb859, x + s * 0.36, 0.005, z + 0.68 + i * 0.142, 0.113, 0.042, 0, 0, s * 0.48);
      }
    }
  }

  // Low tongues of black glass intrude into the dust, interleaved with
  // little amber flakes. Keep the chip relief below the walking surface
  // of the adjoining inspection plates.
  for (const [x, z] of floorCells) {
    if (!z || tile(x, z) === 0x2af) continue;
    at(x, z, 6);
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      if (!cliff(x + dx, z + dz) || random() < 0.27) continue;
      const offset = between(-0.33, 0.33),
        len = between(0.12, 0.37);
      const a = x + dx * 0.49 + dz * offset,
        b = z + dz * 0.49 - dx * offset;
      const c = choose([0xad634e, 0x7d4843, 0x703443]);
      for (let j = 0; j < 5; j++) {
        const u = between(0.018, len),
          t = between(-0.16, 0.16);
        const p = a - u * dx + t * dz,
          q = b - u * dz - t * dx;
        const r = between(0.027, 0.106) * (1 - (0.51 * u) / len);
        if (!open(round(p), round(q))) continue;
        const shade = choose([c, 0xb5694a, 0x743a36, 0xe88f52, 0x3b2835]);
        const center = v(p, -0.001, q, shade, 1.07);
        for (let i = 0; i < 5; i++) {
          const f = (tau * i) / 5,
            k = between(0.65, 1.23) * r;
          v(p + k * (cos(f) + 0.43 * sin(f)), -0.006, q + k * 0.57 * sin(f), shade, 0.73 + 0.24 * cos(f));
        }
        lid(center + 1, 5, center);
      }
      if (random() < 0.5) continue;
      const bend = between(-0.7, 0.7);
      let last;
      for (let i = 0; i <= 5; i++) {
        const t = i / 5,
          u = t * len,
          r = (1 - t) * 0.108 + 0.013,
          k = bend * (t * t - 0.31 * t);
        const start = g.p.length / 3;
        for (const s of [-1, 0, 1]) {
          const w = (s + k) * r;
          v(
            a - dx * u + dz * w,
            -0.004 + (s ? 0 : 0.007),
            b - dz * u - dx * w,
            s ? mulberry : c,
            1 - 0.22 * s,
          );
        }
        if (i) {
          quad(last, last + 1, start + 1, start);
          quad(last + 1, last + 2, start + 2, start + 1);
        }
        last = start;
      }
    }
  }

  // Overlapping terraces break the skyline above the extraction plant.
  for (let tier = 0; tier < 3; tier++) {
    const w = 1.48 + 0.37 * tier;
    for (let i = 0; i * w < 47; i++) {
      const x = 1 + w * i + between(-0.26, 0.26),
        z = -1.62 - tier * 2.52 + between(-0.45, 0.33);
      const lean = between(-0.64, 0.64),
        r = w * between(0.64, 1.03);
      const h = between(1.89, 3.61) + 1.04 * tier + 0.51 * cos(0.91 * x + tier);
      const tint = choose(clinker),
        cap = choose(ridge),
        count = 8;
      const glint = bell((x - 36.7) / 2.06) + bell((x - 16.3) / 1.89) + bell((x - 24.6) / 1.76);
      at(x, z);
      const rows = [
        [-0.14, 1, coal],
        [0.45, 0.9, soot],
        [0.59, 0.79, tint],
        [0.64, 0.83, mulberry],
        [0.688, 0.91, tint],
        [0.89, 0.73, tint],
        [0.963, 0.59, cap],
        [1, 0.44, tint],
      ];
      for (const [t, k, c] of rows) {
        const ring = g.p.length / 3;
        for (let j = 0; j < count; j++) {
          const a = (tau * j) / count + 0.46 * i,
            u = cos(a),
            b = sin(a);
          const glow = glint * bell((t - 0.64) / 0.16) * sat(b - u * 0.44);
          const color = dye(c, 0.39 + 0.11 * b + 0.14 * u);
          color.r += glow * (t === 0.64 ? 0.65 : 0.12);
          color.g += glow * 0.048;
          v(
            x + lean * t + r * k * u,
            h * t * (1 + 0.106 * u + 0.08 * b),
            min(-0.504, z + r * k * b * 0.83 - t * 0.41),
            color,
          );
        }
        if (t > 0) join(ring - count, ring, count);
      }
      lid(g.p.length / 3 - count, count, v(x + lean, h * 1.05, z - 0.41, cap, 0.58));
    }
  }

  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  for (const { p, c, ix, kind } of bins.values()) {
    if (!ix.length) continue;
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, material);
    mesh.userData.fieldMaterial = kind;
    root.add(mesh);
  }
}
