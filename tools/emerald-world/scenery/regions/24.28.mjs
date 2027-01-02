// Seafloor Cavern, Room 1. The rock at (5,10) is a flag-controlled prop.
// 1 and 2 have live Strength poses. Only the two male Aqua grunts use rigs.
export const name = "Seafloor Cavern";
export const indoor = true;
export const actors = { 1: 0, 2: 0, 4: 3, 5: 3 };

export default function grotto({ T, root, map, random }) {
  const { sin, cos, atan2, sqrt, hypot, exp, abs, min, max, round, floor, PI } = Math;
  const { width, height, tile, solid, warps } = map;
  const { smoothstep: smooth, lerp } = T.MathUtils;
  const tau = 2 * PI;
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const range = (a, b) => lerp(a, b, random());
  const jitter = (r) => range(-r, r);
  const pick = (a) => a[floor(random() * a.length)];
  const sat = (t) => min(1, max(0, t));
  const sq = (x) => x * x;
  const pigments = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const blend = (a, b, t) => paint(a).clone().lerp(paint(b), sat(t));
  const ink = 0x19172e,
    shale = 0x42354e,
    wine = 0x723e4b,
    copper = 0xc5754b;
  const honey = 0xffbd60,
    ivory = 0xffedb6,
    brine = 0x123648,
    kelp = 0x16645c;
  const mint = 0x86ffcf,
    foam = 0xbeffef;

  // Material 6 takes the field's foot shadows and fine ground grain. Resolve
  // normals on whole surfaces before partitioning for the five-tile frustum bins.
  const pos = [],
    rgb = [],
    indices = [];
  function point(x, y, z, c, light = 1) {
    const p = paint(c);
    rgb.push(p.r * light, p.g * light, p.b * light);
    return pos.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => indices.push(a, b, c);
  const quad = (a, b, c, d) => indices.push(a, b, d, b, c, d);
  function join(a, b, closed = true) {
    const count = closed ? a.length : a.length - 1;
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % a.length;
      quad(a[i], b[i], b[j], a[j]);
    }
  }
  function cap(loop, center) {
    loop.forEach((v, i) => tri(v, center, loop[(i + 1) % loop.length]));
  }
  // Rounded chips, moss lobes and small shell beads.
  function pebble(x, y, z, w, h, d, c, angle = 0, n = 6) {
    const u = cos(angle),
      v = sin(angle);
    const ring = (r, dy, light) =>
      seq(n, (i) => {
        const a = (i * tau) / n,
          l = r * (1 + 0.083 * sin(3 * a + x));
        const dx = w * cos(a) * l,
          dz = d * sin(a) * l;
        return point(x + u * dx - v * dz, y + h * dy, z + v * dx + u * dz, c, light);
      });
    const lo = ring(0.79, -0.54, 0.39),
      mid = ring(1, 0.17, 0.78),
      hi = ring(0.66, 0.8, 1.06);
    join(lo, mid);
    join(mid, hi);
    cap(hi, point(x, y + h, z, c, 1.15));
    cap([...lo].reverse(), point(x, y - h, z, c, 0.31));
  }

  // 2f1 is also used as uncollided filler *outside* the sealed perimeter.
  // Use the connected floor, including all possible positions after a reset,
  // a smash or a push. No event contributes to the static obstacle mask.
  const north = warps.find((w) => tile(w.x, w.z) === 0x306);
  const south = warps.filter((w) => w !== north);
  const cells = [],
    walls = [],
    stairs = [],
    shelf = [];
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const walk = (x, z) => inside(x, z) && !solid(x, z) && tile(x, z) !== 0x2f1;
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (tile(x, z) === 0x204) stairs.push({ x, z });
      if (tile(x, z) === 0x211 || tile(x, z) === 0x23c) shelf.push({ x, z });
      const region = walk(x, z) ? cells : walls;
      region.push({ x, z });
    }
  function distance(x, z, set) {
    let d = 100;
    for (const p of set) {
      const dx = max(0, abs(p.x - x) - 0.5);
      if (dx * dx < d) d = min(d, dx * dx + sq(max(0, abs(p.z - z) - 0.5)));
    }
    return sqrt(d);
  }
  const gap = (x, z) => distance(x, z, cells);
  const portal = (x, z) =>
    (abs(x - north.x) < 0.82 && z < north.z && z > north.z - 1.93) ||
    south.some((w) => abs(w.x - x) < 0.72 && z > w.z && z < w.z + 1.94);
  const pool = (x, z) => hypot((x - 8.58) / 2.38, (z - 13.91 + 0.19 * sin(x * 2)) / 1.46);

  // Scoured ochre on the low route, pale shell limestone on the east shelf.
  // The gravel washes out in the centre of the lanes. Keep every sole at y=0.
  function sand(x, z) {
    const east = 1 - smooth(distance(x, z, shelf), 0.035, 0.95);
    const broad = sin(2.41 * x + z) * cos(z * 3.46 - x) + 0.54 * sin(1.2 * x - 1.74 * z);
    const grain = sin(9 * z - 5 * x) * sin(8 * x + 4 * z + broad) + 0.37 * cos(x * 14 + 24 * z);
    const edge = distance(x, z, walls) - gap(x, z) + 0.065 * grain + 0.036 * broad;
    const gold = blend(0xe19b64, 0xffcd81, east);
    const c = blend(0x875362, gold, 0.77 + 0.15 * broad + 0.074 * grain + 0.17 * smooth(edge, 0.28, 0.72));
    c.lerp(paint(0xffde97), (0.16 + 0.09 * grain) * smooth(broad, 0.16, 1.18));
    c.lerp(blend(0x4e3748, 0x555074, east), 0.79 * (1 - smooth(edge, -0.12, 0.44)));
    c.multiplyScalar(0.56 + 0.44 * smooth(edge, -0.09, 0.24));
    // Broken reflections of the tide across the higher eastern passage.
    const strand = cos(8.2 * z + 2.1 * x + 0.85 * broad + 0.37 * grain);
    c.multiplyScalar(1 + east * (0.13 * broad + 0.18 * smooth(strand, 0.69, 1)));
    if (abs(x - north.x) < 1.3 && z < north.z + 1)
      c.lerp(paint(ink), 1 - smooth(z, north.z - 0.32, north.z + 0.91));
    for (const w of south) c.lerp(paint(honey), 0.65 * exp(-3 * (sq(w.x - x) + sq(w.z - z))));
    return c;
  }
  // Stagger the samples and share them across tile edges.
  const samples = new Map();
  function soil(i, j) {
    const key = i + 512 * j;
    if (samples.has(key)) return samples.get(key);
    const x = (i + jitter(0.23)) / 7,
      z = (j + jitter(0.23)) / 7;
    const id = point(x, -0.008 + jitter(0.003), z, sand(x, z));
    samples.set(key, id);
    return id;
  }
  for (let j = 6; j < height * 7; j++)
    for (let i = 13; i < width * 7; i++) {
      const x = (i + 0.5) / 7,
        z = (j + 0.5) / 7;
      if (gap(x, z) > (portal(x, z) ? 0.09 : 0.32)) continue;
      quad(soil(i, j), soil(i, j + 1), soil(i + 1, j + 1), soil(i + 1, j));
    }
  function flake(x, y, z, r, d, c, a, k = 1) {
    const loop = seq(6, (i) => {
      const t = (i * tau) / 6,
        u = r * cos(t) * range(0.74, 1.2),
        v = d * sin(t);
      return point(
        x + cos(a) * u - sin(a) * v,
        y,
        z + cos(a) * v + sin(a) * u,
        c,
        k * (0.81 - 0.25 * sin(t)),
      );
    });
    cap(loop, point(x, y + 0.004, z, c, 1.14 * k));
  }
  for (let i = 0; i < 540; i++) {
    const p = pick(cells),
      x = p.x + jitter(0.5),
      z = p.z + jitter(0.5);
    if (tile(p.x, p.z) === 0x204 || warps.some((w) => hypot(w.x - x, w.z - z) < 0.67)) continue;
    const edge = distance(x, z, walls);
    if (edge > 0.29 && random() < 0.52) continue;
    const a = jitter(0.6) - 0.42,
      r = range(0.04, 0.145) * (edge < 0.34 ? 1 : 0.67);
    const c = blend(sand(x, z), pick([ivory, honey, 0x965661, shale]), range(0.24, 0.62));
    for (let j = 0; j < 3; j++) {
      const w = r / (1 + 0.83 * j),
        u = x + jitter(0.16),
        v = z + jitter(0.13);
      flake(u, -0.003 + j * 0.001, v, w, w * range(0.34, 0.72), c, a + jitter(0.41), range(0.79, 1.11));
    }
  }
  // Faint parallel scrapes in the worn stone through both narrow turns.
  for (const [x, z, a, len] of [
    [8.96, 11, 0, 6.1],
    [12, 9, PI / 2, 3.24],
    [4, 15.2, PI / 2, 3.07],
  ]) {
    for (let i = 0; i < 29; i++) {
      const s = jitter(len * 0.46),
        t = pick([-1, 1]) * range(0.14, 0.29);
      const u = x + s * cos(a) - t * sin(a),
        v = z + s * sin(a) + t * cos(a);
      flake(
        u,
        0.003,
        v,
        range(0.07, 0.32),
        range(0.009, 0.018),
        sand(u, v),
        a + jitter(0.067),
        pick([0.68, 1.27]),
      );
    }
  }
  const groundEnd = indices.length;

  // Columnar jointing. Seed a few high buttresses, then pack progressively
  // smaller pillars into the gaps. Clip their shared fracture planes against
  // the *squares* of the route, including the pockets at (5,10) and (13,11).
  const sites = [];
  function site(x, z, space, h) {
    const d = gap(x, z);
    if (d < 0.21 || d > 3.4 || pool(x, z) < 0.96 || portal(x, z)) return;
    if (sites.some((p) => hypot(p.x - x, p.z - z) < space)) return;
    sites.push({ x, z, d, h });
  }
  for (const [x, z, h] of [
    [3.67, 1.32, 4.1],
    [4.79, 1.53, 3.4],
    [7.26, 1.47, 3.06],
    [8.2, 0.69, 4.28],
    [10.76, 0.18, 3.7],
    [12.82, 0.61, 2.66],
    [15.8, 1.83, 3.52],
    [16.7, 3.13, 4.36],
    [3.45, 4.22, 2.51],
    [2.62, 6.28, 4.22],
    [3.86, 7.87, 3.37],
    [5.28, 8.77, 2.12],
    [1.96, 10.26, 3.21],
    [2.66, 12.67, 2.57],
    [2.18, 16.28, 3.65],
    [18.54, 6.32, 3.64],
    [19.38, 8.82, 2.35],
    [20.1, 11.04, 3.36],
    [6.31, 14.72, 2.62],
    [7.41, 12.92, 1.44],
    [10.96, 14.69, 2.54],
    [8.37, 9.84, 2.24],
    [7.25, 9.74, 1.53],
    [9.6, 9.73, 1.82],
    [5, 5, 0.65],
    [6.06, 6.17, 1.48],
    [6.04, 7.05, 0.81],
    [13, 12, 0.54],
    [17, 9, 0.91],
    [18, 11, 0.87],
  ])
    site(x, z, 0, h);
  for (const space of [1.17, 0.83, 0.61, 0.415]) {
    for (let i = 0; i < 2100; i++) {
      const x = range(0.5, 21.5),
        z = range(-1.83, 21.5);
      if (space < 0.8 && gap(x, z) > 0.94) continue;
      site(x, z, space);
    }
  }
  // Keep the two portals parted, even where a large cell borders a stair.
  const cuts = cells.slice();
  for (const { x, z } of south) cuts.push({ x, z: z + 1 }, { x, z: z + 2 });
  cuts.push({ x: north.x, z: north.z - 1 }, { x: north.x, z: north.z - 2 });
  function joint({ x, z }) {
    let outline = seq(8, (i) => [1.23 * cos((i * tau) / 8), 1.23 * sin((i * tau) / 8)]);
    function clip(u, v, b) {
      const next = [];
      let [px, pz] = outline.at(-1),
        prev = px * u + pz * v - b;
      for (const [dx, dz] of outline) {
        const k = dx * u + dz * v - b;
        if (k < 0 !== prev < 0) {
          const t = prev / (prev - k);
          next.push([lerp(px, dx, t), lerp(pz, dz, t)]);
        }
        if (k < 0) next.push([dx, dz]);
        px = dx;
        pz = dz;
        prev = k;
      }
      outline = next;
    }
    for (const p of sites) {
      const dx = p.x - x,
        dz = p.z - z,
        l = dx * dx + dz * dz;
      if (l > 0 && l < 6.1) clip(dx, dz, 0.5 * l);
    }
    for (const p of cuts) {
      const dx = p.x - x,
        dz = p.z - z;
      if (abs(dx) > 1.76 || abs(dz) > 1.76) continue;
      const u = dx - min(0.5, max(-0.5, dx)),
        v = dz - min(0.5, max(-0.5, dz));
      const d = hypot(u, v);
      if (d < 0.06) return [];
      clip(u, v, d * (d - 0.026));
    }
    if (pool(x, z) < 2.3) {
      const u = (8.58 - x) / 1.76,
        v = (13.85 - z) / 0.87,
        r = hypot(u, v);
      clip(u / 1.76, v / 0.87, r * (r - 1));
    }
    // Recess the fossil bed into the north face of the push corridor.
    if (z > 9.34 && z < 10.23 && abs(x - 8.61) < 0.9) clip(0, 1, 10.25 - z);
    return outline.filter(([u, v], i) => {
      const [a, b] = outline[(i + 1) % outline.length];
      return hypot(a - u, b - v) > 0.045;
    });
  }

  // A south-facing cutaway. Test the entire crown, not just the centre of
  // each pillar: a tall lip one row down can obscure the feet of both grunts.
  function headroom(x, z) {
    let h = 5;
    for (const p of cells) {
      const dz = z - p.z,
        dx = abs(x - p.x);
      if (dz > 0.47 && dz < 6 && dx < 2) h = min(h, 0.94 * dz - 0.085 + 3.5 * max(0, dx - 0.55 - 0.14 * dz));
    }
    return max(0.36, h);
  }
  const crowns = [],
    faces = [],
    lights = [];
  // An occasional vertical split with a thin, warm edge. Interpolate on
  // the two actual triangles of a facet so the vein follows its lean.
  function fissure(a, b, c, d, nx, nz, w) {
    function sample(s, t, color) {
      const f = max(0, s + t - 1);
      const at = (i) =>
        pos[a * 3 + i] * (1 - s - t + f) +
        pos[b * 3 + i] * (t - f) +
        pos[c * 3 + i] * f +
        pos[d * 3 + i] * (s - f);
      return point(at(0) + nx * 0.007, at(1), at(2) + nz * 0.007, color);
    }
    let prev;
    for (const [s, t, k] of [
      [0.39, 1, 0.54],
      [0.42, 0.76, 1],
      [0.55, 0.63, 0.68],
      [0.53, 0.39, 0.83],
      [0.69, 0.13, 0.09],
    ]) {
      const row = [sample(s - w * k, t, 0x9e665d), sample(s, t, ink), sample(s + w * k, t, shale)];
      if (prev) join(row, prev, false);
      prev = row;
    }
  }
  function glow(x, y, z, r, c, power) {
    lights.push({ x, y, z, r, c: paint(c).clone().multiplyScalar(power) });
  }
  function pillar(p) {
    const { x, z, d } = p,
      poly = joint(p);
    if (poly.length < 3) return;
    const outer = smooth(d, 1.42, 3.5);
    const limit = min(...poly.map(([u, v]) => headroom(x + u, z + v)));
    const wave = 0.5 + 0.27 * sin(x * 2 + z * 0.42) + 0.23 * cos(z * 2.82 - x);
    const rimHeight = 0.31 + 2 * smooth(abs(x - 8.61), 0.82, 2.35);
    const h = min(
      limit,
      z > 13.29 && z < 16.5 ? rimHeight : 5,
      p.h ?? (range(0.58, 1.36) + 1.44 * wave + 0.48 * d) * (1 - 0.89 * outer),
    );
    p.height = h;
    p.outline = poly;
    const wet = pool(x, z) < 1.69 || d > 1.61;
    const moss = wet ? 0.41 : 0.16;
    const base = blend(0x34334d, 0x804359, 0.23 + 0.51 * wave + jitter(0.28));
    const top = blend(0x565178, 0xb87260, wave * 0.66 + jitter(0.21));
    if (random() < moss) top.lerp(paint(0x418575), 0.45);
    const value = (1 - 0.79 * outer) * range(0.74, 1.18);
    const tilt = jitter(0.29),
      pitch = jitter(0.22),
      split = range(0.3, 0.74);
    const corners = [];
    // Paired points nick the arrises without rounding away the flat facets.
    for (let i = 0; i < poly.length; i++) {
      const [u, v] = poly[i],
        k = range(0.73, 0.98);
      const chip = min(0.22 * h, range(0.01, 0.108) + max(0, u * tilt + v * pitch));
      const seam = split + jitter(0.07) + 0.073 * u;
      for (const j of [i + poly.length - 1, i + 1]) {
        const [a, b] = poly[j % poly.length],
          t = range(0.059, 0.164);
        corners.push({ u: lerp(u, a, t), v: lerp(v, b, t), k, chip, seam });
      }
    }
    const ring = (s, y, c, light, rough = 0) =>
      corners.map(({ u, v, k, chip, seam }) => {
        const r = s * (1 - rough * (1 - k));
        return point(x + u * r, y(chip, seam), z + v * r, c, light * value * (0.53 + 0.5 * k));
      });
    // The spring exposes a blue marl bed. Higher, drier fractures carry
    // iron oxide instead. Let the mineral peter out across the bevels.
    const spring = 1 - smooth(pool(x, z), 1, 1.56);
    const ore = blend(0xf0a36a, 0x6bddcd, spring);
    const deposit = (u, v) => smooth(sin(2.8 * (x + u) + 1.7 * z) + 0.63 * cos(5 * (z + v) - x), -0.51, 1.3);
    const body = ring(0.99, () => -0.68, brine, 0.29);
    const foot = ring(0.998, () => 0.038, wet ? brine : shale, 0.61);
    const waist = ring(0.97, (c, s) => (h - c) * s, blend(base, brine, 0.71 * spring), 0.94, 0.2);
    join(body, foot);
    if ((h > 1.16 && d < 1.76 && wave > 0.42) || (spring > 0.2 && h > 0.38)) {
      // A narrow dipping bed below the main split, pinched at one end.
      const bed = (t, r, c, k) =>
        corners.map(({ u, v, chip, seam }) => {
          const m = deposit(u, v);
          const y = lerp(0.038, (h - chip) * seam, 0.57 + 0.09 * sin(x + 2 * u + v) + t * (0.04 + 0.13 * m));
          return point(x + r * u, y, z + r * v, blend(c, ore, k * m), value);
        });
      const cut = bed(-1, 0.925, ink, 0),
        lip = bed(0, 0.965, base, 0.59),
        capstone = bed(1, 0.956, base, 0.09);
      join(foot, cut);
      join(cut, lip);
      join(lip, capstone);
      join(capstone, waist);
    } else join(foot, waist);
    let last = waist;
    if (h > 0.64 && random() < 0.68) {
      const line = ring(0.872, (c, s) => (h - c) * s + 0.026, ink, 0.63, 0.24);
      const ledge = ring(0.968, (c, s) => (h - c) * s + 0.057, random() < 0.27 ? copper : base, 1.03, 0.3);
      join(waist, line);
      join(line, ledge);
      last = ledge;
    }
    const shoulder = ring(0.928, (c) => h - c - 0.06, base, 1.19, 0.28);
    const rim = ring(0.84, (c) => h - c, top, 1.2, 0.26);
    const plane = ring(0.68, (c) => h - 0.82 * c, top, 0.86, 0.12);
    if (spring > 0.45 && z < 13.6) {
      // A scalloped salt line on the back wall just over the falls.
      const salt = corners.map(({ u, v }, i) => {
        const t = 0.42 + 0.23 * sin(5 * (x + u) + v);
        const coord = (j) => lerp(pos[3 * last[i] + j], pos[3 * shoulder[i] + j], t);
        return point(coord(0), coord(1), coord(2), blend(base, 0x8fe6cb, 0.28 + 0.46 * deposit(u, v)), value);
      });
      join(last, salt);
      join(salt, shoulder);
    } else join(last, shoulder);
    join(shoulder, rim);
    if (d < 1.9 && (p.h || spring > 0.2 || wave > 0.64)) {
      // A broken vein on the sloping arris, fading into the cap.
      const trace = corners.map(({ u, v }, i) => {
        const m = deposit(u, v),
          t = 0.19 + 0.47 * m;
        const coord = (j) => lerp(pos[3 * rim[i] + j], pos[3 * plane[i] + j], t);
        return point(coord(0), coord(1), coord(2), blend(top, ore, 0.68 * m * m), value);
      });
      join(rim, trace);
      join(trace, plane);
    } else join(rim, plane);
    cap(plane, point(x, h - 0.042, z, top, value * 0.87));
    const radius = min(
      ...poly.map(([u, v], i) => {
        const [a, b] = poly[(i + 1) % poly.length];
        return abs(a * v - b * u) / hypot(a - u, b - v);
      }),
    );
    if (radius > 0.146 && d < 2.39) crowns.push({ x, z, h, radius, wet, limit, poly });
    for (let i = 1; i < corners.length; i += 2) {
      const a = corners[i],
        b = corners[(i + 1) % corners.length];
      const dx = b.u - a.u,
        dz = b.v - a.v,
        len = hypot(dx, dz);
      if (len < 0.18 || dx > 0.24 * len) continue;
      const u = x + 0.46 * (a.u + b.u),
        v = z + 0.46 * (a.v + b.v);
      const nx = dz / len,
        nz = -dx / len,
        high = h - max(a.chip, b.chip);
      const j = (i + 1) % corners.length;
      if (high > 1.14 && len > 0.415 && sin(11 * u + 15 * v) > 0.06)
        fissure(last[i], shoulder[i], shoulder[j], last[j], nx, nz, 0.031 / len);
      const room = gap(u, v);
      if (high > 0.58 && room > 0.12 && room < 2 && !portal(u, v))
        faces.push({ x: u, z: v, nx, nz, len, high });
    }
  }
  for (const p of sites) pillar(p);
  function buried(x, y, z) {
    return sites.some((p) => {
      if (!(p.height > y + 0.12) || abs(x - p.x) > 1.24 || abs(z - p.z) > 1.24) return false;
      const dx = (x - p.x) * 1.14,
        dz = (z - p.z) * 1.14;
      return p.outline.every(([u, v], i) => {
        const [a, b] = p.outline[(i + 1) % p.outline.length];
        return (a - u) * (dz - v) >= (b - v) * (dx - u);
      });
    });
  }

  // Room 2 is the only mouth facing the camera. The rock folds over a
  // recessed, dark throat entirely behind the warp tile.
  function vault(x, z) {
    const path = [
      [-0.73, -0.17],
      [-0.74, 0.59],
      [-0.66, 1.18],
      [-0.46, 1.56],
      [-0.13, 1.79],
      [0.17, 1.87],
      [0.54, 1.58],
      [0.73, 1.19],
      [0.76, 0.48],
      [0.76, -0.16],
    ];
    const strip = (r, d, c, l) =>
      path.map(([u, h], i) => {
        const a = PI * min(1, max(0, (i - 1) / 7));
        return point(x + u - r * cos(a), h + sin(a) * r, z + d, c, l * (0.81 + 0.21 * sin(a)));
      });
    const back = strip(0.25, -1.53, 0x0e0a21, 0.28);
    cap(back, point(x, 0.67, z - 1.56, 0x100f28));
    let prev = back;
    for (const [r, d, c, l] of [
      [0.06, -1.19, ink, 0.39],
      [0, -0.73, brine, 0.71],
      [0.09, -0.587, 0x588383, 0.97],
      [0.142, -0.554, 0xc69d81, 1.06],
      [0.23, -0.59, 0x77505c, 1.1],
      [0.31, -0.63, shale, 1.1],
      [0.51, -0.81, 0x62495b, 1.18],
      [0.91, -1.12, shale, 0.63],
    ]) {
      const next = strip(r, d, c, l);
      join(next, prev, false);
      prev = next;
    }
    quad(
      point(x - 0.99, -0.05, z - 0.34, ink),
      point(x - 0.99, -0.06, z - 1.6, ink),
      point(x + 0.99, -0.06, z - 1.6, ink),
      point(x + 0.99, -0.05, z - 0.34, ink),
    );
    // Overlapping, tilted pennants of lava form the broken brow.
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.22,
        w = range(0.19, 0.32),
        h = range(0.53, 1.13) - 0.032 * i;
      const dx = sin(a),
        dy = cos(a);
      const u = x + 1.07 * dx,
        v = 1.04 + 1.23 * dy,
        d = z - 0.952 + 0.093 * cos(i * 4);
      const facet = pick([0x735368, 0x574060, 0x794a57, 0x514159]);
      const ring = (t, k, c, l) =>
        seq(6, (j) => {
          const q = (tau * j) / 6 + a * 0.39;
          return point(
            u + t * dx * 0.52 + dy * k * w * cos(q),
            v + t * dy - dx * k * w * cos(q),
            d + k * 0.34 * sin(q) - 0.15 * t,
            c,
            l,
          );
        });
      const a0 = ring(-0.27, 0.51, shale, 0.64),
        a1 = ring(-0.13, 1, facet, 0.96);
      const a2 = ring(h * 0.82, 1.09, facet, 0.69),
        a3 = ring(h, 0.78, 0x916177, 0.96);
      cap(a0.slice().reverse(), point(u - dx * 0.16, v - dy * 0.34, d, ink));
      join(a0, a1);
      join(a1, a2);
      join(a2, a3);
      cap(a3, point(u + h * dx * 0.52, v + h * dy + 0.05, d - 0.15 * h, facet));
    }
    for (const side of [-1, 1]) {
      glow(x + side * 0.67, 0.41, z - 0.49, 0.94, 0x08a9ab, 0.43);
      for (let i = 0; i < 4; i++) {
        const u = x + side * (0.77 + 0.15 * i),
          v = z - 0.63 - jitter(0.08);
        pebble(u, 0.03, v, 0.17, 0.17 + 0.063 * i, 0.15, shale);
      }
    }
  }
  vault(north.x, north.z);

  // The two arrow warps descend away from the floor. The internal staircase
  // instead has shallow risers flush enough for a live boulder to roll over.
  function treads({ x, z }, exit) {
    const n = exit ? 7 : 5;
    for (let i = 0; i < n; i++) {
      const d = exit ? z + 0.38 + i * 0.207 : z - 0.49 + i * 0.2;
      const y = exit ? 0.01 - 0.087 * i : 0.032 - 0.006 * i;
      const w = exit ? 0.537 - 0.028 * i : 0.454 + jitter(0.013);
      const k = exit ? 1.12 - 0.14 * i : 0.94;
      const c = exit ? blend(honey, shale, i * 0.3) : 0xcb7951;
      const row = (offset, dy, tint, l) =>
        [-1, -0.88, -0.4, 0.21, 0.84, 1].map((s) =>
          point(
            x + s * w,
            y + dy,
            d + offset + 0.015 * sin(s * 5 + i),
            tint,
            k * l * (1 - 0.48 * abs(s) ** 4),
          ),
        );
      const a = row(-0.03, 0, wine, 0.84),
        b = row(0.102, 0, c, 1);
      const edge = row(0.14, 0.007, ivory, 1.29),
        lip = row(0.18, -0.004, honey, 1.04);
      const wall = row(0.193, exit ? -0.113 : -0.019, shale, 0.44);
      for (const [lo, hi] of [
        [a, b],
        [b, edge],
        [edge, lip],
        [lip, wall],
      ])
        join(lo, hi, false);
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < (exit ? 5 : 3); i++) {
        const u = x + side * (exit ? 0.72 - 0.025 * i : 0.492);
        const d = z + (exit ? 0.775 + 0.29 * i : -0.33 + 0.33 * i);
        pebble(
          u,
          exit ? -0.085 * i : 0.001,
          d,
          exit ? 0.189 : 0.06,
          exit ? 0.27 : 0.036,
          exit ? 0.25 : 0.18,
          exit ? shale : 0x805255,
          0.05,
        );
      }
    }
    if (!exit) return;
    // Chips of calcite in the sunlit sill pick out the down direction.
    for (const [offset, c, k] of [
      [0.035, wine, 1],
      [0, ivory, 1.94],
    ]) {
      const a = point(x, 0.019 - offset * 0.2, z + 0.392 + offset, c, k);
      const b = point(x, 0.019 - offset * 0.2, z + 0.237 + offset, c, k);
      for (const side of [-1, 1]) {
        const tip = point(x + side * 0.372, 0.016 - offset * 0.2, z + 0.071 + offset, c, k);
        const heel = point(x + side * 0.286, 0.016 - offset * 0.2, z + 0.044 + offset, c, k);
        if (side === 1) quad(a, tip, heel, b);
        else quad(a, b, heel, tip);
      }
    }
    glow(x, 0.015, z + 0.43, 0.87, 0xff9f38, 0.33);
  }
  for (const w of south) treads(w, true);
  for (const s of stairs) treads(s, false);

  // A tide fissure inside the large southern ridge. The sea is below the
  // walkable shelf, including at the sides of the room. No surfable tiles.
  function ripple(x, y, z, r, d, c, a, sweep, w) {
    const arc = seq(15, (i) => {
      const t = i / 14,
        q = a + t * sweep;
      const u = cos(q),
        v = sin(q),
        k = 1 + 0.038 * sin(q * 5 + z) + 0.019 * sin(q * 8);
      const edge = w * (0.11 + sin(PI * t));
      return [-1, 1].map((j) =>
        point(x + (r * k + j * edge) * u, y, z + (d * k + j * edge) * v, c, 0.77 + 0.23 * sin(PI * t)),
      );
    });
    for (let i = 1; i < arc.length; i++) join(arc[i - 1], arc[i], false);
  }
  const sea = -0.57;
  let prev;
  for (let j = -7; j <= 40; j++) {
    const row = seq(44, (i) => {
      const x = (i - 4) * 0.61 + jitter(0.11),
        z = j * 0.61 + jitter(0.12);
      const d = gap(x, z),
        a = 0.5 + 0.5 * cos(3 * z + sin(3 * x - z)) * sin(x + z);
      const c = blend(0x11546a, 0x28c8bc, a);
      c.lerp(paint(0x0b142b), smooth(d, 2, 4.31));
      c.lerp(paint(ink), 1 - smooth(d, 0.34, 1.6));
      return point(x, sea + jitter(0.026), z, c);
    });
    if (prev)
      for (let i = 1; i < row.length; i++) {
        if (gap((i - 4.5) * 0.61, (j - 0.5) * 0.61) < 3.82) quad(prev[i - 1], row[i - 1], row[i], prev[i]);
      }
    prev = row;
  }
  for (let i = 0; i < 520; i++) {
    const x = range(-2, 24),
      z = range(-4, 24),
      d = gap(x, z);
    if (d < 2.21 || d > 3.27) continue;
    flake(
      x,
      sea + 0.034,
      z,
      range(0.061, 0.45),
      range(0.009, 0.034),
      pick([0x77f8ea, 0x49babb]),
      jitter(0.14),
      0.73 * (1 - smooth(d, 2.6, 5)),
    );
  }
  const level = -0.176;
  const center = point(8.58, level, 13.85, 0x092849);
  let last;
  for (const [r, c, k] of [
    [0.28, 0x113e69, 0.86],
    [0.61, 0x087e90, 1],
    [0.87, 0x49e5c7, 1.04],
    [1.04, 0x239298, 0.93],
    [1.21, 0x155267, 0.79],
    [1.62, brine, 0.35],
  ]) {
    const row = seq(42, (i) => {
      const q = (tau * i) / 42,
        l = r * (1 + 0.044 * sin(4 * q + r) + 0.028 * sin(q * 7 + 2));
      const x = 8.58 + 1.77 * l * cos(q),
        z = 13.85 + 0.91 * l * sin(q);
      const plume = exp(-sq((x - 8.06 + 0.09 * sin(19 * z)) / 0.39)) + exp(-sq((x - 9.47) / 0.18));
      const wash = blend(c, 0x8dffed, 0.83 * plume * exp(-sq((z - 13.38) / 0.38)));
      return point(x, level + jitter(0.009), z, wash, k * range(0.81, 1.15));
    });
    if (last) join(row, last);
    else cap(row, center);
    last = row;
  }
  for (let i = 0; i < 43; i++) {
    const x = 8.54 + jitter(1.76),
      z = 13.85 + jitter(0.75);
    flake(x, level + 0.013, z, range(0.036, 0.18), range(0.008, 0.023), pick([foam, 0x66e6de]), jitter(0.14));
  }
  for (let i = 0; i < 6; i++) {
    const r = range(0.87, 1.05);
    ripple(8.58, level + 0.018, 13.85, 1.76 * r, 0.91 * r, foam, i * 1.04, range(0.36, 1.13), 0.023);
  }
  // Short broken curtains and scalloped lace where a spring enters the pool.
  for (const [x, w, h] of [
    [7.78, 0.084, 0.31],
    [8.06, 0.154, 0.43],
    [8.28, 0.04, 0.33],
    [9.47, 0.068, 0.27],
  ]) {
    let before;
    for (let j = 0; j <= 9; j++) {
      const t = j / 9;
      const row = seq(6, (i) => {
        const u = i * 0.4 - 1,
          v = sin(t * PI * 0.5);
        const c = blend(0x1183a3, 0x91ffed, 0.28 + 0.26 * cos(u * 5) + 0.41 * t + 0.11 * sin(9 * t + u));
        return point(
          x + w * u * (1 + t * 0.24),
          h - (h - level) * t * t,
          12.71 + 0.68 * v + 0.022 * cos(u * 6),
          c,
        );
      });
      if (before) join(before, row, false);
      before = row;
    }
    for (let j = 0; j < 8; j++) {
      const a = range(0.024, 0.083);
      pebble(
        x + jitter(w * 1.5),
        level + range(0.01, 0.069),
        13.4 + jitter(0.085),
        a,
        a * 0.79,
        a,
        foam,
        0,
        5,
      );
    }
    ripple(x, level + 0.023, 13.42, 3 * w, 1.69 * w, foam, -0.46, 3.81, 0.017);
  }
  // Interference arcs downstream of the two separate falls.
  ripple(8.04, level + 0.017, 13.39, 0.73, 0.4, 0x78fce0, 0.32, 1.95, 0.014);
  ripple(8.07, level + 0.016, 13.42, 0.86, 0.46, 0x4ad4cd, 0.65, 1.13, 0.009);
  ripple(9.47, level + 0.015, 13.4, 0.39, 0.24, 0x92fff1, 1.29, 1.85, 0.012);
  glow(8.27, 0.21, 13.61, 2.14, 0x12fce9, 0.19);

  // Bracket fungi. Each pleated fan rolls from the dark attachment across
  // tide-coloured growth rings, under the ivory lip and back along the gills.
  function fan(x, y, z, a, r) {
    const u = cos(a),
      v = sin(a),
      phase = range(0, tau);
    const n = r > 0.327 ? 16 : 8,
      wave = jitter(0.19);
    if (
      buried(x + 0.9 * r * u, y, z + 0.9 * r * v) &&
      buried(x + r * (0.61 * u + 0.6 * v), y, z + r * (0.61 * v - 0.6 * u)) &&
      buried(x + r * (0.61 * u - 0.6 * v), y, z + r * (0.61 * v + 0.6 * u))
    )
      return;
    function at(t, k, h, c, l) {
      const scallop = 0.052 * sin(7 * t + phase) + 0.024 * cos(13 * t);
      const w = r * k * (1 + scallop) * (0.93 + 0.13 * cos(t * 2.8));
      const side = sin(t) * w * 1.18,
        out = cos(t) * w;
      const curl = 0.073 * cos(3 * t + phase) + 0.033 * sin(9 * t) + wave * sin(t);
      return point(x + u * out + v * side, y + r * h + k * r * curl, z + v * out - u * side, c, l);
    }
    let prev;
    const cyan = blend(0x119080, 0x0bb4c2, random());
    for (const [k, h, c, l] of [
      [0.046, 0.08, brine, 0.68],
      [0.38, 0.223, 0x117f7c, 0.94],
      [0.57, 0.197, cyan, 1.14],
      [0.686, 0.136, 0x086b70, 0.85],
      [0.824, 0.107, cyan, 1.19],
      [0.919, 0.117, mint, 1.19],
      [1, 0.083, foam, 1.58],
      [0.984, -0.037, 0xffe79a, 1.21],
      [0.62, -0.16, 0x389b92, 0.91],
      [0.05, -0.39, brine, 0.41],
    ]) {
      if (n === 8 && (k === 0.686 || k === 0.919)) continue;
      const row = seq(n + 1, (i) => {
        const t = 2.96 * (i / n - 0.5);
        const gill = h < 0 && i % 2;
        return at(t, k, h - (gill ? 0.052 : 0), c, l * (gill ? 0.6 : 1 + 0.084 * sin(t * 5 + phase)));
      });
      if (prev) join(prev, row, false);
      prev = row;
    }
    if (r < 0.25) return;
    for (let j = 0; j < 7; j++) {
      const t = jitter(1.27),
        k = range(0.42, 0.87),
        s = range(0.025, 0.078);
      const h = 0.251 - max(0, k - 0.54) * 0.38;
      const spot = seq(5, (i) =>
        at(t + s * sin((tau * i) / 5), k + s * 0.48 * cos((i * tau) / 5), h, ivory, 1.27),
      );
      cap(spot.reverse(), at(t, k, h + 0.021, foam, 1.52));
    }
    glow(x + 0.57 * r * u, y, z + 0.57 * r * v, 2.22 * r, 0x09e6c2, 0.17);
  }
  function colony(x, y, z, a, r, n) {
    const u = cos(a),
      v = sin(a);
    for (let j = 0; j < n; j++) {
      const s = j === 0 ? 0 : (j % 2 ? 1 : -1) * range(0.42, 0.85);
      const k = j === 0 ? 1 : range(0.39, 0.73);
      const tx = x + v * s * r,
        tz = z - u * s * r,
        h = y + r * (j === 0 ? 0 : 0.55 * (j - 2.46));
      const w = min(r * k, gap(tx, tz) * 0.88);
      if (w < 0.116 || h < 0.1 || h + 0.36 * w > headroom(tx, tz)) continue;
      fan(tx, h, tz, a + 0.68 * s, w);
    }
  }
  // Large rosettes frame the throat; smaller colonies follow exposed
  // fracture faces down to the tide line.
  colony(4.88, 1.63, 1.71, 1.24, 0.61, 5);
  colony(7.11, 1.12, 1.52, 1.89, 0.52, 4);
  colony(6.54, 2.41, 1.23, 1.33, 0.49, 3);
  for (const w of south)
    for (const s of [-1, 1]) colony(w.x + s * 0.95, 0.36, w.z + 1.08, 1.64 + s * 0.57, 0.409, 3);
  const groups = [];
  for (const f of faces) {
    const { x, z, nx, nz, len, high } = f;
    if ((z < 1.99 && abs(x - north.x) < 2) || nz < 0.13 || len < 0.31) continue;
    if (groups.some((p) => hypot(p.x - x, p.z - z) < 1.22)) continue;
    const w = min(gap(x, z) * 0.92, len * 0.947, 0.57);
    if (w < 0.23 || high < 0.72 || random() < 0.19) continue;
    groups.push(f);
    colony(x, high * range(0.62, 0.91), z, atan2(nz, nx), w, high > 1.19 ? 4 : 3);
  }

  // The damp rock supports little hanging gardens, ochre tube sponges and
  // lime-green sea spleenwort. Keep them rooted in the bevels of the crowns.
  function tuft(x, y, z, r, n) {
    const phase = range(0, tau),
      lime = random() < 0.37;
    for (let i = 0; i < n; i++) {
      const a = phase + i * 2.39996,
        u = cos(a),
        v = sin(a);
      const len = r * range(0.51, 1.19),
        h = r * range(0.57, 1.41);
      const bend = jitter(0.27),
        w = r * range(0.091, 0.216);
      const green = pick([0x237d52, 0x489447, 0x227b66, 0x417f42]);
      const tip = lime ? 0xe7dd62 : pick([0x8acc69, 0x7be4a1, 0xbdce4f]);
      let prev;
      for (const t of [0, 0.39, 0.72, 1]) {
        const l = len * (0.1 * t + 0.9 * t * t);
        const c = t < 0.5 ? blend(0x163e44, green, t * 2) : blend(green, tip, (t - 0.5) * 2);
        const row = [-1, 0, 1].map((j) => {
          const d = (0.038 + 0.962 * sin(t * PI)) * w * j + len * bend * t * t;
          return point(
            x + u * l - v * d,
            y + h * (1.65 * t - 1.18 * t * t) - abs(j) * 0.26 * w,
            z + v * l + u * d,
            c,
            j === 0 ? 1.28 : 0.81,
          );
        });
        if (prev) join(row, prev, false);
        prev = row;
      }
    }
  }
  function tubes(x, y, z, r, n) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.39,
        u = cos(a),
        v = sin(a),
        l = i === 0 ? 0 : range(0.38, 0.62) * r;
      const w = range(0.16, 0.28) * r,
        h = i === 0 ? r * 1.48 : r * range(0.65, 1.23);
      const color = pick([0xf65538, 0xe24732, 0xff7937]);
      const row = (k, t, c) =>
        seq(7, (j) => {
          const b = (tau * j) / 7,
            d = l * (1 + 0.43 * t);
          return point(
            x + u * d + w * k * cos(b),
            y + h * t + w * 0.13 * sin(2 * b + a),
            z + v * d + w * k * sin(b),
            c,
          );
        });
      const base = row(1.12, -0.13, wine),
        neck = row(0.84, 0.68, color);
      const lip = row(1, 1, 0xffbd52),
        rim = row(0.66, 1.02, ivory),
        mouth = row(0.42, 0.73, wine);
      join(base, neck);
      join(neck, lip);
      join(lip, rim);
      join(rim, mouth);
      cap(mouth, point(x + 1.29 * l * u, y + 0.66 * h, z + 1.29 * l * v, ink));
    }
  }
  function tendril(x, y, z, h) {
    let prev;
    for (let i = 0; i <= 8; i++) {
      const t = i / 8,
        u = x + 0.057 * sin(6 * t + x),
        v = z + 0.067 * sin(2 * t + 0.5);
      const w = 0.019 * (1 - 0.63 * t);
      const row = [-1, 1].map((s) => point(u + w * s, y - h * t, v, kelp));
      if (prev) join(row, prev, false);
      prev = row;
      if (i > 0) {
        const k = i % 2 ? 1 : -1,
          r = 0.11 - 0.064 * t;
        const c = blend(0x239662, 0xc4dc57, t);
        const l = point(u + 0.34 * r * k, y - h * t - 0.72 * r, v + 0.34 * r, c, 1.17);
        const tip = point(u + 1.12 * r * k, y - h * t - 1.37 * r, v + 0.12 * r, c, 1.29);
        const m = point(u + 0.82 * r * k, y - h * t - 0.37 * r, v + 0.06 * r, c, 0.84);
        if (k > 0) quad(row[1], l, tip, m);
        else quad(row[0], m, tip, l);
      }
    }
  }
  for (const { x, z, h, radius, wet, limit, poly } of crowns) {
    if (radius < 0.198 || random() > (wet ? 0.69 : 0.43)) continue;
    const [dx, dz] = pick(poly);
    const cx = x + 0.47 * dx,
      cz = z + 0.47 * dz;
    const r = min(radius * range(0.83, 1.63), 0.42, gap(cx, cz) * 0.65);
    if (r < 0.113) continue;
    const lichen = pick([0x388168, 0x54874b, 0x216c5c, 0x568348]);
    const y = h - 0.068;
    for (let j = 0; j < 4; j++) {
      const d = (tau * j) / 4,
        w = r * range(0.43, 0.88);
      pebble(cx + 0.48 * r * cos(d), y - 0.03, cz + 0.43 * r * sin(d), w, w * 0.49, w * 0.77, lichen, d, 5);
    }
    const size = min(r * 1.31, max(0.059, limit - y + 0.06));
    if (size > 0.139) {
      if (random() < 0.27) tubes(cx, y, cz, size * 0.74, 4);
      else tuft(cx, y, cz, size, 7);
    }
    if (h > 1.26 && random() < 0.39 && gap(x, z) > radius + 0.21) {
      for (const s of [-1, 1])
        tendril(x + s * r * 0.36, h - 0.027, z + radius * 0.88, range(0.38, 0.84) * min(1.5, h));
    }
  }
  // Drapes over the arch, giving a gradation from blue shadow to new growth.
  for (const s of [-1, 1]) {
    const x = north.x + s * 1.06,
      z = north.z - 0.53;
    for (let i = 0; i < 4; i++) tendril(x + 0.109 * i, 2.37 + jitter(0.16), z, range(0.55, 1.24));
    tuft(x, 2.33, z - 0.21, 0.36, 10);
  }
  for (const w of south)
    for (const s of [-1, 1]) {
      const x = w.x + 0.876 * s,
        z = w.z + 0.89;
      tuft(x, 0.17, z, 0.29, 8);
      tubes(x, 0.176, z, 0.19, 4);
    }

  // A fossil in the rock directly over the crossing. Wind a ridged shell
  // along a logarithmic spiral, with a calcified outer rim and hollow lip.
  function ammonite(x, y, z, r) {
    pebble(x, y, z - 0.16, r * 1.29, r * 1.24, 0.207, 0x705161, 0.04, 10);
    let prev;
    for (let i = 0; i <= 126; i++) {
      const t = i / 126,
        a = t * PI * 3.82 - 0.36;
      const k = exp(2.43 * (t - 1)),
        u = cos(a),
        v = sin(a);
      const rib = 0.5 + 0.5 * cos(39 * t * tau);
      const shell = blend(0xb2603b, 0xffde8c, 0.32 + 0.56 * rib);
      const row = seq(9, (j) => {
        const b = (tau * j) / 9,
          q = 0.68 * k * (0.93 + 0.42 * cos(b) * (0.91 + 0.12 * rib));
        return point(
          x + r * u * q,
          y + r * v * q,
          z + 0.042 + 0.092 * k * sin(b),
          shell,
          0.83 + 0.21 * sin(b) - 0.16 * v,
        );
      });
      if (prev) join(prev, row);
      prev = row;
    }
    const a = PI * 3.82 - 0.36;
    cap(prev, point(x + r * 0.63 * cos(a), y + r * 0.63 * sin(a), z + 0.033, wine));
  }
  ammonite(8.63, 0.937, 10.301, 0.56);

  // Broken ribs of the vault, cut away on the camera side. Blue tips under
  // the eaves are dripstone, with sparse strings of leaves in the cracks.
  function eave(x, y, z, w, h, a) {
    const u = cos(a),
      v = sin(a);
    const sweep = (s, d, b, c, k) => point(x + s * u - d * v, y + b, z + s * v + d * u, c, k);
    for (let j = -6; j <= 6; j++) {
      const t = j / 6,
        s = 0.92 * w * t,
        b = h * (1 - sq(t));
      const d = jitter(0.043) + 0.054 * cos(j * 3),
        size = range(0.76, 1.26);
      const r = 0.155 * w * size,
        l = range(0.097, 0.47);
      const c = blend(0x45354e, 0x9f5a51, 0.48 + jitter(0.36));
      const band = (dy, k, tint, light) =>
        seq(7, (i) => {
          const q = (i * tau) / 7 + 0.26 * j;
          return sweep(
            s + r * k * cos(q) + t * dy * 0.29,
            d + 0.351 * k * sin(q) - 0.11 * dy,
            b + dy - 0.074 * cos(q),
            tint,
            light,
          );
        });
      const tooth = l * (1.05 + 0.49 * cos(j * 3.6));
      const lo = band(-tooth, 0.26, 0x36445b, 0.74),
        belly = band(-0.019, 1.01, c, 0.85);
      const lip = band(0.09, 1.08, c, 1.24),
        brow = band(0.61 * size, 0.97, shale, 0.79);
      const peak = band(0.68 * size, 0.86, 0x88647a, 1.16);
      cap(lo.slice().reverse(), sweep(s - t * tooth * 0.28, d + 0.092, b - tooth - 0.13, brine, 0.91));
      join(lo, belly);
      join(belly, lip);
      join(lip, brow);
      join(brow, peak);
      cap(peak, sweep(s + t * 0.2, d - 0.13, b + 0.71 * size, shale, 0.92));
      if (j % 3 === 0) tendril(x + s * u - 0.33 * v, y + b + 0.14, z + s * v + 0.33 * u, range(0.53, 1.03));
    }
  }
  eave(11.74, 1.46, 0.931, 2.04, 1.18, 0.031);
  eave(3.59, 1.34, 8.32, 1.47, 1.19, 0.48);
  eave(17.98, 1.63, 6.59, 1.51, 1.53, 1.13);

  // Talus and red wrack in the angle between rock and soil. Reserve the
  // entire width of each square, not just its centre line.
  for (const { x, z } of walls) {
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      if (!walk(x + dx, z + dz) || portal(x, z) || random() > 0.57) continue;
      const offset = jitter(0.26);
      const u = x + 0.37 * dx + offset * dz,
        v = z + 0.37 * dz - offset * dx;
      if (buried(u, 0.14, v)) continue;
      for (let i = 0; i < 5; i++) {
        const t = jitter(0.24),
          a = u + t * dz,
          b = v - t * dx;
        const r = min(gap(a, b) * 0.78, range(0.039, 0.134));
        if (r > 0.026)
          pebble(a, 0.018, b, r, r * range(0.48, 1.63), r, pick([shale, 0x967072, 0x8c6259]), t, 5);
      }
      if (gap(u, v) > 0.125 && random() < 0.62) {
        if (random() < 0.47) tubes(u, 0.016, v, 0.097, 3);
        else tuft(u, 0.017, v, 0.087, 6);
      }
    }
  }

  const shellStart = indices.length;
  function cockle(x, z, r, a) {
    const u = cos(a),
      v = sin(a);
    let prev;
    for (const [k, h, c] of [
      [0.17, 0, copper],
      [0.61, 0.19, honey],
      [0.91, 0.11, ivory],
      [1, 0.04, 0xeb9766],
    ]) {
      const row = seq(15, (i) => {
        const t = i / 7 - 1,
          q = t * 0.93,
          l = k * r * (1 - 0.052 * (i % 2));
        const dx = sin(q) * l,
          dz = cos(q) * l;
        return point(
          x + dx * u + dz * v,
          0.003 + h * r * (1 - t * t * 0.71),
          z + dz * u - dx * v,
          c,
          i % 2 ? 0.7 : 1.2,
        );
      });
      if (prev) join(prev, row, false);
      prev = row;
    }
  }
  // Wash lines on the eastern gallery are interrupted by banks of shells.
  for (const [x, z, a] of [
    [9.84, 2.48, 1.06],
    [13.28, 3.74, 0.31],
    [14.83, 6.18, -0.41],
    [15.89, 8.74, 0.22],
    [16.97, 11.19, -0.28],
    [15.62, 12.76, 0.51],
    [9.42, 6.45, -0.43],
    [7.79, 17.72, 0.26],
    [12.54, 15.02, -0.47],
    [6.61, 3.39, 0.47],
    [4.61, 12.42, 0.09],
  ]) {
    for (let i = 0; i < 3; i++) {
      const u = x + jitter(0.12),
        v = z + i * 0.141;
      const c = sand(u, v),
        d = range(0.11, 0.23);
      ripple(u, 0.002, v, range(0.39, 0.84), d, c, a, 2.34, 0.019);
      ripple(u, 0.003, v, range(0.41, 0.76), d * 0.87, c.multiplyScalar(0.77), a + 0.16, 1.91, 0.012);
    }
    for (let i = 0; i < 7; i++) {
      const u = x + jitter(0.56),
        v = z + jitter(0.42);
      if (!walk(round(u), round(v)) || distance(u, v, walls) < 0.129) continue;
      if (i < 2) cockle(u, v, range(0.088, 0.158), jitter(PI));
      else
        flake(
          u,
          0.002,
          v,
          range(0.038, 0.083),
          range(0.017, 0.04),
          pick([ivory, 0xbf745b, 0xffcb72]),
          jitter(0.83),
        );
    }
  }

  // Soft blue-green bounce on adjoining facets. Limit each light to the
  // nearby columns rather than tinting every surface in the cavern.
  const bins = new Map();
  for (const l of lights) {
    for (let i = floor(l.x - l.r); i <= l.x + l.r; i++)
      for (let j = floor(l.z - l.r); j <= l.z + l.r; j++) {
        const key = i + 64 * j;
        if (!bins.has(key)) bins.set(key, []);
        bins.get(key).push(l);
      }
  }
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i],
      y = pos[i + 1],
      z = pos[i + 2];
    for (const l of bins.get(floor(x) + 64 * floor(z)) ?? []) {
      const w = sq(max(0, 1 - (sq(x - l.x) + sq(y - l.y) + sq(z - l.z)) / sq(l.r)));
      rgb[i] += w * l.c.r;
      rgb[i + 1] += w * l.c.g;
      rgb[i + 2] += w * l.c.b;
    }
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const normal = geo.attributes.normal.array;
  const chunks = new Map();
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3,
      b = indices[i + 1] * 3,
      c = indices[i + 2] * 3;
    const x = floor((pos[a] + pos[b] + pos[c] + 1.5) / 15);
    const z = floor((pos[a + 2] + pos[b + 2] + pos[c + 2] + 1.5) / 15);
    const kind = i < groundEnd || i >= shellStart ? 6 : 0,
      key = x + 64 * z + 4096 * kind;
    if (!chunks.has(key)) chunks.set(key, { p: [], n: [], c: [], ix: [], ids: new Map(), kind });
    const chunk = chunks.get(key);
    for (const v of [a, b, c]) {
      if (!chunk.ids.has(v)) {
        chunk.ids.set(v, chunk.p.length / 3);
        chunk.p.push(pos[v], pos[v + 1], pos[v + 2]);
        chunk.n.push(normal[v], normal[v + 1], normal[v + 2]);
        chunk.c.push(rgb[v], rgb[v + 1], rgb[v + 2]);
      }
      chunk.ix.push(chunk.ids.get(v));
    }
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, n, c, ix, kind } of chunks.values()) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(ix);
    const mesh = new T.Mesh(g, material);
    mesh.userData.fieldMaterial = kind;
    root.add(mesh);
  }
}
