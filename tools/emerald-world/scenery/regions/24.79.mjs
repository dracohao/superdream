// Sky Pillar, hall of the first storm. The two frescoes read in walking
// order, first across the well from the doorway, then along the north aisle.
export const name = "Sky Pillar 1F";
export const indoor = true;
export const actors = {};

export default function skyPillar({ T, root, map, random }) {
  const { PI, sin, cos, exp, hypot, min, max, abs, floor, round } = Math;
  const { width, height, tile, solid, warps, firstVisit } = map;
  const tau = 2 * PI,
    sides = [-1, 1];
  const between = (a, b) => a + (b - a) * random();
  const jitter = (a) => between(-a, a);
  const pick = (a) => a[floor(random() * a.length)];
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  // Triangulate the thin stone inclusions at the compiler's precision.
  const snap = (x) => round(x * 768) / 768;
  const pigment = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!pigment.has(c)) pigment.set(c, new T.Color(c));
    return pigment.get(c);
  }
  const wash = (a, b, t) =>
    paint(a)
      .clone()
      .lerp(paint(b), min(1, max(0, t)));
  const tint = (c, k) => paint(c).clone().multiplyScalar(k);
  const ink = 0x141633,
    lapis = 0x303662,
    iris = 0x565887,
    slate = 0x64768c;
  const pine = 0x144251,
    jade = 0x277d7a,
    patina = 0x51af99,
    seafoam = 0x9fdfbc;
  const shade = 0x553347,
    bronze = 0x98543b,
    ochre = 0xd48a3f;
  const gold = 0xffbf54,
    straw = 0xffe29a,
    sun = tint(0xffeb9a, 1.92);
  const rose = 0xee5544,
    shell = 0xffefc5;

  // Lay the same flags under the collapse on both visits. Contact shading
  // comes from the occupied cells, not the seed used to scatter the chips.
  const rubble = [],
    well = [];
  for (let z = 0; z < height; ++z)
    for (let x = 0; x < width; ++x) {
      if (!solid(x, z)) continue;
      const id = tile(x, z);
      if (id === 0x207 || id === 0x20f || id === 0x21f) rubble.push({ x, z, id });
      if (id === 0x238 || id === 0x24a) well.push({ x, z });
    }
  const [nw, se] = well;
  const cx = (nw.x + se.x) / 2,
    cz = (nw.z + se.z) / 2;
  const radius = (se.x - nw.x + 1) / 2;
  const stair = warps.find((w) => tile(w.x, w.z) === 0x244);
  const exits = warps.filter((w) => w.to === "24.78");
  const door = (exits[0].x + exits[1].x) / 2,
    south = exits[0].z + 0.5;
  const north = stair.z + 0.5,
    west = -0.5,
    east = width - 0.5;

  // One indexed surface per neighbourhood. Duplicate a vertex at a sharp
  // arris, share it across a rolled lip, a leaf or a painted gradient.
  const batches = new Map();
  let g;
  function area(x, z) {
    const key = floor((x + 0.5) / 5) + "," + floor((z + 0.5) / 5);
    if (!batches.has(key)) batches.set(key, { p: [], rgb: [], i: [] });
    g = batches.get(key);
  }
  function point([x, y, z], c, k = 1) {
    const a = paint(c);
    g.rgb.push(a.r * k, a.g * k, a.b * k);
    return g.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => g.i.push(a, b, c);
  const quad = (a, b, c, d) => g.i.push(a, b, c, a, c, d);
  function band(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      quad(a[i], b[i], b[j], a[j]);
    }
  }
  function top(a, center) {
    for (let i = 0; i < a.length; i++) tri(a[i], center, a[(i + 1) % a.length]);
  }
  function face(a, b, c, d, col, hi = col) {
    quad(point(a, col), point(b, col), point(c, hi), point(d, hi));
  }
  function mould(x, z, profile, n = 10, phase = PI / n) {
    let prev;
    for (const [y, r, c] of profile) {
      const ring = seq(n, (i) => {
        const a = (i * tau) / n + phase;
        return point([x + r * cos(a), y, z + r * sin(a)], c, 0.92 + 0.08 * cos(a * 3));
      });
      if (prev) band(prev, ring);
      prev = ring;
    }
    const [h, , color] = profile.at(-1);
    top(prev, point([x, h, z], color));
  }
  function corners(x, z, w, d, r) {
    const a = x - w / 2,
      b = x + w / 2,
      u = z - d / 2,
      v = z + d / 2;
    return [
      [a + r, u],
      [b - r, u],
      [b, u + r],
      [b, v - r],
      [b - r, v],
      [a + r, v],
      [a, v - r],
      [a, u + r],
    ];
  }
  // Split the side normals from the chamfer so the brass catches a thin
  // line of light even in the lee of the east colonnade.
  function ashlar(x, z, w, d, y, h, c, r = 0.07, edge = tint(c, 1.23)) {
    const e = min(r, w * 0.22, d * 0.22, h * 0.48);
    const lip = y + h - e,
      base = corners(x, z, w, d, e * 1.18);
    const low = tint(c, 0.63);
    for (let i = 0; i < 8; i++) {
      const [u, v] = base[i],
        [p, q] = base[(i + 1) % 8];
      face([p, y, q], [u, y, v], [u, lip, v], [p, lip, q], low, c);
    }
    const a = base.map(([u, v]) => point([u, lip, v], c));
    const b = corners(x, z, w - 1.55 * e, d - 1.55 * e, e * 0.57).map(([u, v]) => point([u, y + h, v], edge));
    band(a, b);
    top(b, point([x, y + h, z], c));
  }

  // The entire walking plane, even the chipped rims of the flags, is at
  // zero. Paint the joints into the surface instead of stacking decals or
  // inferring fractures from the room above. IceGym owns 236/237.
  function limestone(x, z, base) {
    const salt = 0.49 + 0.21 * sin(x * 2.1 + z) * sin(z * 3.2 - x) + 0.11 * cos(z * 8 + x * 5);
    const blue = 0.5 + 0.5 * cos(1.57 * z - 0.71 * x + 0.33 * sin(z * 4));
    const light = exp(-0.69 * (x - door) ** 2 - 0.38 * (z - south) ** 2);
    const spill = exp(-1.3 * (x - stair.x) ** 2 - 0.94 * (z - north) ** 2);
    const bay = max(0, cos(((z - 3.05 - x * 0.26) * tau) / 3));
    const sky = bay * exp(-0.24 * min(x - west, east - x) ** 2);
    const rim = max(abs(x - cx), abs(z - cz)) - radius;
    const edge = min(x - west, east - x, south - z, z - north, rim);
    let ao = 0.99 - 0.56 * exp(-max(0, edge) * 4);
    if (tile(round(x), round(z)) === 0x2be || z < north + 0.55) ao *= 1 - 0.22 * exp(-1.7 * abs(z - north));
    for (const r of rubble) {
      const d = (x - r.x + 0.04) ** 2 + (z - r.z + 0.035) ** 2;
      if (d < 1.6) ao *= 1 - 0.75 * exp(-4.7 * d);
    }
    const stain = 0.5 + 0.24 * sin(x * 6 - z * 8) + 0.26 * cos(z * 5 + x * 4);
    let c = wash(base, 0x569182, blue * 0.31 + 0.23 * exp(-rim * 2));
    c = wash(c, 0x398065, stain * 0.76 * exp(-edge * 1.25));
    c = wash(c, 0x60b5b1, 0.39 * exp(-rim * 1.3) + 0.24 * sky);
    c = wash(c, 0xffda88, light * 0.86 + spill * 0.85 + 0.34 * sky);
    c = wash(0x373958, c, ao);
    return tint(c, 0.66 + 0.59 * salt + 0.22 * sky + 0.26 * light + 0.17 * spill + jitter(0.068));
  }
  function flag(a, b, u, v) {
    const x = (a + b) / 2,
      z = (u + v) / 2,
      w = b - a,
      d = v - u;
    area(x, z);
    const clay = pick([0xbcaa92, 0xcabea3, 0xb5aba0, 0xb1aba6, 0xd5c5a6, 0xb5b2a0]);
    const cornersXZ = [
      [a, u],
      [b, u],
      [b, v],
      [a, v],
    ];
    const cuts = seq(4, () => between(0.027, 0.13));
    let prev;
    for (const [inset, k] of [
      [0, 0.45],
      [0.016, 0.78],
      [0.042, 1.1],
      [0.16 * d, 1],
    ]) {
      const ring = [];
      for (let j = 0; j < 4; j++) {
        const [s, t] = cornersXZ[j],
          [p, q] = cornersXZ[(j + 1) % 4];
        const dx = Math.sign(p - s),
          dz = Math.sign(q - t);
        const d1 = cuts[j],
          d2 = cuts[(j + 1) % 4];
        const steps = j % 2 ? 3 : 5;
        for (let i = 0; i < steps; i++) {
          const f = i / (steps - 1),
            chip = (1 - f) * d1 - f * d2;
          const wear = inset > 0 && i > 0 && i < steps - 1 ? jitter(inset * 0.32) : 0;
          const X =
            s + (p - s) * f + Math.sign(x - s) * inset * (1 - 2 * f * abs(dx)) + dx * chip - dz * wear;
          const Z =
            t + (q - t) * f + Math.sign(z - t) * inset * (1 - 2 * f * abs(dz)) + dz * chip + dx * wear;
          ring.push(point([snap(X), 0, snap(Z)], limestone(X, Z, clay), k));
        }
      }
      // The outside contour clips each corner. Fill its triangle in the
      // same plane with the darker mortar colour.
      if (!prev) {
        for (const [j, i] of [0, 5, 8, 13].entries()) {
          const [X, Z] = cornersXZ[j];
          tri(ring[(i + 15) % 16], ring[i], point([X, 0, Z], limestone(X, Z, clay), 0.4));
        }
      } else band(prev, ring);
      prev = ring;
    }
    const core = limestone(x, z, clay);
    // Thin lenticular mineral inclusions in the plane of selected stones.
    // Triangulate the remaining surface so no two pigments fight for depth.
    if (w < 1 || d < 0.8 || random() < 0.36) {
      top(prev, point([x + jitter(0.042 * w), 0, z + jitter(0.05 * d)], core));
      return;
    }
    const contour = prev.map((i) => new T.Vector2(g.p[i * 3], g.p[i * 3 + 2]));
    const holes = [],
      ids = prev.slice();
    const x0 = x + jitter((w - 0.92) * 0.46),
      y0 = z + jitter((d - 0.61) * 0.24);
    const dir = pick(sides);
    for (let j = 0; j < 4; j++) {
      const xx = x0 + jitter(0.117),
        zz = y0 + (j - 1.5) * 0.062;
      const r = between(0.018, 0.126),
        k = between(0.007, 0.026);
      const loop = [
        [-r, 0],
        [-r * 0.22, -k],
        [r, -0.005],
        [r * 0.41, k],
      ].map(([dx, dz]) => new T.Vector2(snap(xx + dx), snap(zz + dz + dir * 0.29 * (xx + dx - x0))));
      holes.push(loop);
      const c = tint(core, pick([0.62, 0.79, 1.23, 1.39]));
      const q = loop.map((p) => {
        ids.push(point([p.x, 0, p.y], core));
        return point([p.x, 0, p.y], c);
      });
      quad(q[3], q[2], q[1], q[0]);
    }
    for (const loop of [contour, ...holes]) for (const p of loop) p.multiplyScalar(768).round();
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(contour, holes)) tri(ids[k], ids[j], ids[i]);
  }

  // The procession of gold feathers is set flush into the green stone.
  // Rotate the same mitred band around the four sides of the shaft.
  // 288 packed units, divisible by both the 12 bays and the bevels.
  const border = 0.375;
  function inlay() {
    for (const [tx, tz] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      const pos = (u, t) => [
        cx + tx * u * (radius + t) + tz * (radius + t),
        0,
        cz + tz * u * (radius + t) - tx * (radius + t),
      ];
      for (let i = 0; i < 12; i++) {
        const sample = (s, v) => pos((i + s) / 6 - 1, v * border);
        const [x, , z] = sample(0.5, 0.5);
        area(x, z);
        const picket = (u, v, c) => point(sample(u, v), c, between(0.71, 1.08));
        const c = wash(jade, patina, 0.47 + 0.36 * sin(i * 12 + tz));
        // Each strip has a single owner all the way to its corner seam.
        for (const [a, b, lo, hi] of [
          [0, 1 / 6, ink, pine],
          [1 / 6, 0.25, ochre, straw],
          [0.75, 5 / 6, gold, ochre],
          [5 / 6, 1, pine, slate],
        ]) {
          face(sample(0, a), sample(1, a), sample(1, b), sample(0, b), lo, hi);
        }
        const edge = (a, b, u, v, col) =>
          quad(picket(a, u, col), picket(b, u, col), picket(b, v, col), picket(a, v, col));
        const left = 1 / 12,
          right = 11 / 12;
        edge(0, left, 0.25, 0.75, pine);
        edge(right, 1, 0.25, 0.75, pine);
        const a = picket(left, 0.25, jade),
          b = picket(0.5, 0.25, c),
          e = picket(right, 0.25, pine);
        const f = picket(right, 0.75, jade),
          h = picket(0.5, 0.75, c),
          k = picket(left, 0.75, pine);
        const l = picket(left, 0.5, c),
          r = picket(right, 0.5, c);
        tri(a, b, l);
        tri(e, r, b);
        tri(f, h, r);
        tri(k, l, h);
        const stone = i % 3 === 1 ? gold : lapis;
        quad(
          picket(left, 0.5, stone),
          picket(0.5, 0.25, i % 3 === 1 ? straw : iris),
          picket(right, 0.5, stone),
          picket(0.5, 0.75, stone),
        );
      }
    }
  }
  inlay();
  const ground = (x, z) => !solid(x, z) || rubble.some((r) => r.x === x && r.z === z);
  for (let z = stair.z; z < height; z++) {
    for (let x = 0; x < width;) {
      if (!ground(x, z)) {
        x++;
        continue;
      }
      const aisle = z >= nw.z && z <= se.z;
      const cap = z === nw.z - 1 || z === se.z + 1;
      let end = x + 1;
      while (end < width && ground(end, z) && !(cap && (end === nw.x || end === se.x + 1))) end++;
      // The cap above/below the opening also owns the two mitred ends.
      let l = x - 0.5,
        r = end - 0.5,
        u = z - 0.5,
        v = z + 0.5;
      if (aisle || cap) {
        if (x === se.x + 1) l += border;
        if (end === nw.x) r -= border;
        if (cap && x === nw.x) {
          l -= border;
          r += border;
          if (z < cz) v -= border;
          else u += border;
        }
      }
      let left = l;
      const n = max(1, round((r - l) / between(1.26, 1.97)));
      for (let i = 1; i <= n; i++) {
        const right = i === n ? r : l + ((r - l) * i) / n + jitter(0.24);
        flag(left, right, u, v);
        left = right;
      }
      x = end;
    }
  }

  // Paint in shallow relief. A common register for gilding and outlines
  // keeps the layers separate after packing to 1/768 tile. Coordinates in
  // the cartoons below run from the upper left to the lower right.
  function fresco(x, y, z, w, h, units, rake = 0) {
    function vertex(u, v, depth, col) {
      const p = u / units,
        t = v / 240;
      const light = 1 - 0.2 * t - 0.14 * cos(p * tau) + 0.062 * sin(0.09 * u + 0.13 * v);
      return point([x + w * p, y - h * t, z + rake * t + depth * 0.0045], col, light);
    }
    function shape(col, d, ps) {
      const contour = ps.map(([u, v]) => new T.Vector2(u, v));
      const ids = ps.map(([u, v]) => vertex(u, v, d, col));
      for (const [a, b, c] of T.ShapeUtils.triangulateShape(contour, [])) tri(ids[c], ids[b], ids[a]);
    }
    function stroke(col, d, r, p) {
      let l, rgt;
      for (let i = 0; i < p.length; i++) {
        const [x, y, b = r] = p[i],
          [a, c] = p[i - 1] ?? p[i],
          [e, f] = p[i + 1] ?? p[i];
        const k = b / hypot(e - a, f - c),
          u = (f - c) * k,
          v = (a - e) * k;
        const L = vertex(x + u, y + v, d, col),
          R = vertex(x - u, y - v, d, col);
        if (i) quad(l, rgt, R, L);
        l = L;
        rgt = R;
      }
    }
    function arc(c, d, x, y, r, s, a = 0, b = tau, n = 32) {
      stroke(
        c,
        d,
        s,
        seq(n + 1, (i) => [x + r * cos(a + ((b - a) * i) / n), y + r * sin(a + ((b - a) * i) / n)]),
      );
    }
    function disc(c, d, x, y, r, ry = r, n = 24) {
      const a = vertex(x, y, d, c);
      const ring = seq(n, (i) => vertex(x + r * cos((i * tau) / n), y + ry * sin((i * tau) / n), d, c));
      top(ring, a);
    }
    function star(c, d, x, y, r) {
      shape(
        c,
        d,
        seq(8, (i) => {
          const a = (i * PI) / 4,
            t = (i % 2 ? 0.25 : 1) * r;
          return [x + t * cos(a), y + 1.25 * t * sin(a)];
        }),
      );
    }
    function spiral(c, d, x, y, r, dir = 1) {
      stroke(
        c,
        d,
        3,
        seq(23, (i) => {
          const a = i * 0.321,
            t = 1 - i / 25;
          return [x + r * t * cos(a) * dir, y - r * t * sin(a), 1 + t * 3.8];
        }),
      );
    }
    function nimbus(x, y, r) {
      for (let i = 0; i < 24; i++) {
        const a = (tau * i) / 24,
          tip = r * (i % 2 ? 1.3 : 1.58);
        const at = (u, v) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)];
        shape(i % 2 ? ochre : gold, 2, [at(r, -3), at(tip, 0), at(r, 3)]);
      }
      disc(bronze, 2, x, y, r);
      disc(gold, 3, x, y, r - 2);
      arc(ink, 4, x, y, r - 7, 1.9);
      disc(0xffde75, 5, x, y, r - 11);
    }
    function ground(a, b) {
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 24; i++) {
          const u = (i * units) / 24,
            v = j * 80;
          const ids = [
            [u, v],
            [u, v + 80],
            [u + units / 24, v + 80],
            [u + units / 24, v],
          ].map(([s, t]) => vertex(s, t, 0, wash(a, b, t / 240)));
          quad(...ids);
        }
      for (let i = 0; i < 48; i++) {
        const x = between(5, units - 5),
          y = between(6, 191);
        if (i % 4) disc(straw, 1, x, y, 1.6, 1.6, 5);
        else star(gold, 1, x, y, 4);
      }
    }
    return { shape, stroke, arc, disc, star, spiral, nimbus, ground };
  }

  function clash() {
    // The wall leans away at the top to open the painting to the high
    // camera. A bolt separates the two profiles, foam tips face the lava.
    const {
      shape: P,
      stroke: S,
      disc: D,
      star,
      spiral,
      nimbus,
      ground,
    } = fresco(cx - 2.7, -0.39, cz - radius + 0.105, 5.4, 2.65, 600, 0.82);
    ground(0x232153, 0x645782);
    nimbus(300, 68, 40);
    P(ink, 6, [
      [312, 34],
      [268, 108],
      [292, 110],
      [277, 158],
      [321, 97],
      [304, 95],
      [326, 52],
    ]);
    P(sun, 7, [
      [314, 32],
      [275, 105],
      [297, 105],
      [280, 155],
      [317, 99],
      [299, 99],
    ]);
    for (const x of [103, 498]) star(straw, 4, x, 34, 9);
    for (const x of [177, 423]) star(gold, 4, x, 54, 6);

    const surf = 0x46cde0,
      blue = 0x3661bf,
      red = 0xff4942,
      magma = 0xed6231;
    // Rain over the western sea.
    for (let i = 0; i < 11; i++) {
      const x = 19 + i * 20,
        y = 11 + ((i * 27) % 49);
      S(0x7cbdee, 2, 1.9, [
        [x, y, 1],
        [x - 13, y + 21],
      ]);
    }
    P(ink, 7, [
      [0, 56],
      [42, 82],
      [102, 86],
      [151, 74],
      [193, 79],
      [228, 96],
      [264, 125],
      [266, 142],
      [234, 145],
      [253, 158],
      [221, 183],
      [163, 199],
      [47, 191],
      [0, 172],
    ]);
    P(blue, 8, [
      [0, 66],
      [75, 95],
      [153, 78],
      [189, 82],
      [223, 99],
      [260, 127],
      [260, 137],
      [191, 134],
      [133, 152],
      [37, 170],
      [0, 154],
    ]);
    P(0x609bed, 9, [
      [66, 106],
      [145, 81],
      [189, 84],
      [228, 106],
      [165, 97],
      [116, 113],
    ]);
    P(shell, 10, [
      [51, 181],
      [157, 145],
      [192, 137],
      [257, 138],
      [225, 145],
      [198, 157],
      [238, 154],
      [249, 159],
      [213, 180],
      [163, 191],
    ]);
    P(ink, 11, [
      [183, 157],
      [222, 145],
      [246, 146],
      [224, 152],
    ]);
    S(red, 11, 4, [
      [1, 85],
      [56, 111],
      [93, 109],
      [127, 113],
      [157, 121],
    ]);
    S(red, 11, 3, [
      [1, 148],
      [73, 127],
      [117, 127],
      [142, 120],
    ]);
    S(red, 11, 3, [
      [111, 91],
      [130, 108],
      [160, 118],
      [207, 112],
      [252, 123],
    ]);
    D(red, 12, 161, 120, 20);
    D(ink, 13, 161, 120, 13);
    D(gold, 14, 161, 120, 7);
    D(ink, 15, 163, 120, 3);
    P(ink, 12, [
      [180, 113],
      [221, 116],
      [204, 126],
      [192, 124],
    ]);
    P(sun, 13, [
      [190, 116],
      [214, 118],
      [204, 123],
      [196, 122],
    ]);
    D(ink, 14, 204, 120, 2, 3, 8);
    P(0x24468c, 12, [
      [0, 133],
      [44, 125],
      [86, 137],
      [105, 160],
      [51, 178],
      [0, 174],
    ]);
    S(red, 13, 3, [
      [0, 142],
      [43, 137],
      [81, 149],
      [90, 171],
    ]);
    D(red, 14, 45, 140, 13);
    D(ink, 15, 45, 140, 7);
    for (let i = 0; i < 3; i++) {
      const x = i * 85;
      P(i % 2 ? 0x2e85ac : 0x217598, 16, [
        [x, 208],
        [x + 16, 176],
        [x + 41, 157],
        [x + 66, 157],
        [x + 77, 171],
        [x + 56, 168],
        [x + 47, 184],
        [x + 72, 200],
        [x + 91, 195],
        [x + 96, 229],
        [x, 229],
      ]);
      S(surf, 17, 5, [
        [x, 211, 1],
        [x + 17, 178],
        [x + 43, 157],
        [x + 64, 156],
        [x + 78, 170, 1],
      ]);
      spiral(shell, 18, x + 57, 169, 15, -1);
      S(surf, 18, 3, [
        [x + 8, 222, 1],
        [x + 28, 204],
        [x + 39, 179, 1],
      ]);
      D(shell, 18, x + 26, 148, 3);
    }
    // The eastern land rises in ridges of red armour and ivory blades.
    P(ink, 7, [
      [600, 166],
      [556, 164],
      [524, 194],
      [395, 186],
      [341, 162],
      [337, 141],
      [356, 138],
      [323, 132],
      [337, 101],
      [374, 90],
      [420, 62],
      [485, 60],
      [545, 31],
      [523, 80],
      [578, 62],
      [551, 108],
      [600, 97],
    ]);
    for (let i = 0; i < 3; i++) {
      const x = 463 + 32 * i,
        y = 70 + 31 * i;
      P(0x9aa4c1, 8, [
        [x, y],
        [x + 74, y - 32],
        [x + 42, y + 20],
        [x + 9, y + 30],
      ]);
      P(shell, 9, [
        [x, y],
        [x + 74, y - 32],
        [x + 38, y + 1],
      ]);
    }
    P(0xc13437, 10, [
      [330, 126],
      [341, 105],
      [386, 92],
      [420, 67],
      [472, 64],
      [506, 104],
      [534, 123],
      [546, 177],
      [463, 192],
      [396, 178],
      [347, 158],
      [345, 146],
      [387, 140],
    ]);
    P(magma, 11, [
      [330, 126],
      [341, 104],
      [397, 88],
      [423, 68],
      [451, 66],
      [425, 93],
      [363, 118],
    ]);
    P(ink, 12, [
      [350, 115],
      [388, 108],
      [421, 89],
      [410, 119],
      [391, 127],
      [376, 124],
    ]);
    P(sun, 13, [
      [365, 115],
      [405, 105],
      [398, 119],
      [385, 120],
    ]);
    D(ink, 14, 383, 114, 3.5, 5, 8);
    S(ink, 12, 4, [
      [455, 64],
      [431, 91],
      [456, 128],
      [433, 159],
      [453, 181],
    ]);
    S(ink, 12, 4, [
      [479, 79],
      [466, 96],
      [491, 126],
      [472, 158],
      [498, 186],
    ]);
    S(ink, 12, 4, [
      [382, 138],
      [419, 133],
      [436, 145],
      [473, 145],
    ]);
    D(ink, 13, 456, 129, 15);
    D(magma, 14, 456, 129, 7);
    P(ink, 14, [
      [332, 130],
      [376, 130],
      [421, 137],
      [386, 148],
      [344, 153],
    ]);
    for (let i = 0; i < 4; i++) {
      const x = 339 + i * 16;
      P(shell, 15, [
        [x, 132],
        [x + 14, 133],
        [x + 6, 145 - i],
      ]);
    }
    P(shell, 15, [
      [344, 154],
      [389, 149],
      [417, 141],
      [388, 160],
      [365, 163],
    ]);
    for (let i = 0; i < 5; i++) {
      const x = 322 + i * 55,
        y = 160 + 13 * sin(i * 4.6);
      P(0x912e43, 16, [
        [x - 22, 229],
        [x + 10, y + 25],
        [x + 26, y - 7],
        [x + 28, y + 22],
        [x + 52, y + 7],
        [x + 46, 193],
        [min(x + 77, 600), 228],
      ]);
      P(magma, 17, [
        [x - 4, 225],
        [x + 25, y + 5],
        [x + 20, y + 35],
        [x + 46, y + 16],
        [x + 39, 208],
      ]);
      S(gold, 18, 3, [
        [x + 9, 218, 1],
        [x + 21, 200],
        [x + 38, y + 26, 1],
      ]);
    }
    P(lapis, 19, [
      [0, 216],
      [163, 213],
      [250, 205],
      [300, 189],
      [350, 205],
      [549, 218],
      [600, 215],
      [600, 240],
      [0, 240],
    ]);
    P(gold, 20, [
      [239, 221],
      [281, 198],
      [300, 154],
      [320, 199],
      [362, 221],
      [300, 208],
    ]);
    star(sun, 21, 300, 195, 13);
    for (const x of [74, 161, 439, 526]) star(straw, 21, x, 222, 5);
    S(ochre, 22, 2, [
      [0, 234],
      [600, 234],
    ]);
  }

  function descent(x, w) {
    const {
      shape: P,
      stroke: S,
      disc: D,
      star,
      nimbus,
      spiral,
      ground,
    } = fresco(x, 3.56, 1.09, w, 2.99, 800, 0.17);
    ground(0x242355, 0x417791);
    nimbus(609, 115, 70);
    // Long comet tails follow the sweep of the upper coil.
    for (const [u, v] of [
      [145, 19],
      [325, 38],
      [538, 26],
      [767, 65],
    ]) {
      S(gold, 2, 2, [
        [u, v, 1],
        [u - 79, v + 34, 4],
      ]);
      star(straw, 3, u - 79, v + 34, 10);
    }
    function cloud(x, y, s, d) {
      P(0x628dad, d, [
        [x - 94 * s, y + 30 * s],
        [x - 48 * s, y + 15 * s],
        [x - 26 * s, y - 13 * s],
        [x + 27 * s, y - 14 * s],
        [x + 49 * s, y + 15 * s],
        [x + 100 * s, y + 30 * s],
      ]);
      S(0xb7ddd3, d + 1, 3, [
        [x - 90 * s, y + 31 * s, 1],
        [x - 44 * s, y + 14 * s],
        [x - 23 * s, y - 11 * s],
        [x + 5 * s, y - 20 * s],
        [x + 30 * s, y - 9 * s],
        [x + 47 * s, y + 16 * s],
        [x + 93 * s, y + 31 * s, 1],
      ]);
      spiral(straw, d + 2, x + 12 * s, y + 2 * s, 19 * s);
    }
    cloud(705, 150, 0.91, 4);
    cloud(99, 105, 0.94, 4);
    cloud(367, 149, 0.82, 4);
    // A continuous body tapered to the tail. Split the scales along the
    // tangent and lay the ring marks across it, including the tight bends.
    const knots = [
      [16, 136, 1],
      [80, 165, 7],
      [151, 171, 11],
      [208, 135, 14],
      [255, 85, 17],
      [303, 74, 20],
      [350, 93, 21],
      [417, 147, 22],
      [467, 148, 23],
      [503, 119, 23],
      [490, 75, 24],
      [427, 56, 25],
      [395, 81, 26],
      [417, 127, 27],
      [473, 177, 27],
      [545, 174, 27],
      [584, 144, 27],
    ];
    const spline = new T.CatmullRomCurve3(knots.map((k) => new T.Vector3(...k)));
    const B = (t, u = 0, v = 0) => {
      const p = spline.getPointAt(t),
        a = spline.getTangentAt(t);
      return [p.x + u * a.x - v * a.y, p.y + u * a.y + v * a.x];
    };
    for (const t of [0.208, 0.309, 0.449, 0.571, 0.726, 0.888]) {
      P(ink, 7, [B(t, -25), B(t, -52, -52), B(t, 15, -33), B(t, 31)]);
      P(0xe5553c, 8, [B(t, -21), B(t, -45, -47), B(t, 12, -30), B(t, 22)]);
    }
    for (const [lo, hi, level] of [
      [0, 0.735, 9],
      [0.735, 1, 16],
    ]) {
      for (const [c, layer, k, dy] of [
        [ink, 0, 1.18, 0],
        [0x138669, 1, 1, 0],
        [0x57d68c, 2, 0.56, -0.34],
        [0xb9f59c, 3, 0.085, -0.69],
      ]) {
        const n = round(88 * (hi - lo));
        S(
          c,
          level + layer,
          1,
          seq(n + 1, (i) => {
            const t = lo + ((hi - lo) * i) / n,
              r = spline.getPointAt(t).z;
            return [...B(t, 0, dy * r), max(1.05, r * k)];
          }),
        );
      }
      for (let i = 0; i < 17; i++) {
        const t = 0.109 + i * 0.053;
        if (t < lo || t > hi) continue;
        const r = spline.getPointAt(t).z;
        S(pine, level + 4, 2, [B(t, 0, -r), B(t, -4, 0), B(t, 0, r)]);
        if (i % 2) {
          const [a, b] = B(t, -11, 0.19 * r);
          D(gold, level + 4, a, b, r * 0.51);
          D(pine, level + 5, a, b, r * 0.27);
        } else S(gold, level + 4, 2.6, [B(t, -18, 0), B(t, -5, 0)]);
      }
    }
    // Swept crown, jaw, fangs and trailing red membranes.
    P(ink, 22, [
      [579, 108],
      [510, 43],
      [583, 64],
      [566, 17],
      [622, 74],
      [701, 100],
      [697, 134],
      [673, 145],
      [622, 137],
      [681, 165],
      [662, 180],
      [583, 155],
      [550, 120],
    ]);
    P(0x179666, 23, [
      [588, 115],
      [525, 52],
      [592, 73],
      [575, 33],
      [620, 79],
      [692, 103],
      [690, 128],
      [669, 136],
      [620, 125],
      [596, 134],
      [649, 166],
      [581, 143],
      [559, 120],
    ]);
    P(0x73e28c, 24, [
      [587, 101],
      [526, 52],
      [607, 83],
      [628, 83],
      [691, 104],
      [642, 105],
    ]);
    P(rose, 24, [
      [521, 47],
      [576, 63],
      [590, 74],
      [544, 58],
    ]);
    P(rose, 24, [
      [581, 148],
      [606, 130],
      [666, 164],
      [657, 172],
    ]);
    P(ink, 25, [
      [594, 88],
      [658, 111],
      [619, 119],
      [601, 107],
    ]);
    P(gold, 26, [
      [608, 98],
      [644, 110],
      [621, 113],
    ]);
    D(ink, 27, 625, 107, 2.4, 4, 8);
    D(ink, 26, 680, 114, 4, 2, 8);
    S(gold, 25, 3, [
      [572, 97],
      [583, 116],
      [607, 119],
    ]);
    P(shell, 25, [
      [652, 134],
      [665, 137],
      [663, 149],
    ]);
    P(shell, 25, [
      [629, 147],
      [641, 150],
      [638, 139],
    ]);
    P(ink, 26, [
      [599, 122],
      [549, 141],
      [505, 116],
      [544, 159],
      [605, 143],
    ]);
    P(rose, 27, [
      [594, 129],
      [543, 145],
      [514, 126],
      [546, 154],
      [593, 141],
    ]);
    cloud(228, 188, 1.07, 28);
    cloud(73, 193, 0.67, 28);
    cloud(655, 194, 0.86, 28);
    for (const u of [32, 365, 754]) star(sun, 29, u, 197, 9);
    for (const v of [5, 235])
      S(gold, 30, 2.2, [
        [0, v],
        [800, v],
      ]);
  }

  // Bent, folded blades. The field light hits the back of the leaves
  // trailing down from the coping.
  function leaf(x, y, z, a, r, h, w, c) {
    const dx = cos(a),
      dz = sin(a);
    const at = (t, s, b, color) => point([x + dx * r * t - dz * s, y + b, z + dz * r * t + dx * s], color);
    const p = at(0, 0, 0, tint(c, 0.35)),
      q = at(0.51, 0, h * 0.7 + 0.24 * r, tint(c, 1.3));
    const tip = at(1, 0, h, wash(c, 0xffed7a, 0.32));
    const l = at(0.39, w, h * 0.61 + 0.105 * r, tint(c, 0.61)),
      u = at(0.5, -w, h * 0.63 + 0.13 * r, c);
    tri(p, l, q);
    tri(p, q, u);
    tri(l, tip, q);
    tri(q, tip, u);
  }
  function tuft(x, y, z, r, n = 11) {
    for (let i = 0; i < n; i++) {
      const t = i / n;
      leaf(
        x,
        y,
        z,
        2.4 * i + x,
        r * between(0.69, 1.08) * (1 - t * 0.61),
        r * (0.08 + t + jitter(0.16)),
        r * between(0.108, 0.225),
        pick([0x248569, 0x459b5c, 0x88be4c, 0xd3da4f, 0x6eb657]),
      );
    }
  }
  function trail(x, y, z, length, dx, dz) {
    const steps = max(4, round(length / 0.129));
    const twist = x * 3 + z * 1.4;
    for (let i = 0; i < steps; i++) {
      const t = i / steps,
        k = 1 - 0.62 * t,
        a = sin(twist + i * 0.86) * 0.072;
      const u = x + dz * a + dx * (0.08 * t + 0.044 * sin(i * 0.6)),
        v = z - dx * a + dz * (0.08 * t + 0.044 * sin(i * 0.6));
      const angle = Math.atan2(dz, dx) + (i % 2 ? 1 : -1) * (1.16 + 0.42 * sin(twist + i * 2.1));
      leaf(
        u,
        y - length * t,
        v,
        angle,
        0.2 * k,
        -0.238,
        0.122 * k,
        tint(pick([0x99bd42, 0x68ae4a, 0x32a366, 0x298069]), k),
      );
    }
  }
  function rosette(x, y, z, r) {
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5 + x;
      const p = (t, b, s, c) =>
        point([x + r * (t * cos(a) - s * sin(a)), y + r * b, z + r * (t * sin(a) + s * cos(a))], c);
      const root = p(0.04, 0, 0, bronze),
        l = p(0.64, 0.34, 0.35, rose),
        u = p(0.64, 0.34, -0.35, rose);
      const tip = p(1, 0.53, 0.08, 0xffaf70),
        ridge = p(0.68, 0.47, 0, 0xff6845);
      tri(root, l, ridge);
      tri(root, ridge, u);
      tri(l, tip, ridge);
      tri(ridge, tip, u);
    }
    mould(
      x,
      z,
      [
        [y, r * 0.27, ochre],
        [y + 0.63 * r, r * 0.22, sun],
      ],
      5,
    );
  }
  function garden(x, y, z, r, bloom = true) {
    tuft(x, y, z, r, 16);
    for (let j = 0; j < 5; j++) {
      const a = 2.4 * j + x;
      const u = x + cos(a) * r * 0.58,
        v = z + sin(a) * r * 0.58;
      tuft(u, y - 0.04, v, r * between(0.41, 0.69), 7);
      if (bloom && j % 2 === 0) rosette(u, y + r * 0.37, v, r * between(0.213, 0.31));
    }
  }
  function flame(x, y, z, r) {
    const profile = [
      [0, 0.94, pine],
      [0.22, 1, patina],
      [0.27, 0.82, bronze],
      [0.45, 0.74, gold],
      [0.55, 0.49, shade],
      [0.65, 0.54, rose],
      [1.28, 0.72, gold],
      [1.82, 0.39, sun],
      [2.13, 0.09, sun],
    ];
    mould(
      x,
      z,
      profile.map(([h, w, c]) => [y + r * h, r * w, c]),
      8,
    );
    for (let i = 0; i < 7; i++)
      leaf(x, y + r * 0.39, z, (i * tau) / 7, r * 0.9, r * 1.02, r * 0.31, i % 2 ? gold : ochre);
  }

  function shaft() {
    area(cx, cz);
    // Each course recedes further into the indigo well. Cut the corners
    // inside the blocked footprint, leaving the four paths full width.
    const ring = (r, y, cut, c) => corners(cx, cz, 2 * r, 2 * r, cut).map(([x, z]) => point([x, y, z], c));
    let prev = ring(radius, -0.2, 0.04, ink);
    for (const [dr, y, cut, c] of [
      [0, 0.043, 0.04, jade],
      [0.032, 0.083, 0.07, seafoam],
      [0.063, 0.089, 0.1, patina],
      [0.08, 0.089, 0.116, pine],
      [0.097, 0.092, 0.132, gold],
      [0.134, 0.092, 0.157, straw],
      [0.15, 0.089, 0.17, bronze],
      [0.213, 0.085, 0.2, jade],
      [0.248, 0.034, 0.225, pine],
      [0.248, -0.116, 0.225, lapis],
      [0.224, -0.135, 0.214, ochre],
      [0.224, -0.207, 0.214, gold],
      [0.21, -0.238, 0.19, bronze],
      [0.19, -0.26, 0.18, pine],
      [0.12, -0.32, 0.155, ink],
      [0.064, -0.4, 0.13, iris],
      [0.064, -1.9, 0.13, lapis],
      [0.064, -3.41, 0.13, ink],
      [0.27, -3.47, 0.28, iris],
      [0.27, -3.59, 0.28, slate],
      [0.12, -3.67, 0.17, lapis],
      [0.08, -6.5, 0.15, ink],
      [0.12, -10, 0.15, 0x080f2b],
    ]) {
      const next = ring(radius - dr, y, cut, c);
      band(prev, next);
      prev = next;
    }
    top(prev, point([cx, -10, cz], 0x171735));
    // Sloped plaster backing and side returns. The lower bronze course
    // projects beyond the picture as a drip ledge.
    const wall = cz - radius;
    for (const s of sides) {
      const x = cx + s * 2.7;
      face(
        [x, -3.07, wall + 0.03],
        [x, -3.07, wall + 0.94],
        [x, -0.36, wall + 0.11],
        [x, -0.36, wall + 0.03],
        ink,
        jade,
      );
    }
    ashlar(cx, wall + 0.58, 5.55, 1.1, -3.27, 0.237, bronze, 0.052, gold);
    ashlar(cx, wall + 0.58, 5.44, 0.98, -3.45, 0.19, pine, 0.06, patina);
    clash();
    // A second, unlit gallery diminishes into the shaft. Push the piers
    // forward of the wall so their parallax survives the climb past it.
    for (const t of [-1, 0, 1]) {
      const x = cx + t * 1.7;
      arch(x, -4.53, wall + 0.93, 0.696, 0.78, 0.147, 0.66, 9, 0x384478);
      arch(x, -4.53, wall + 0.879, 0.618, 0.711, 0.072, 0.64, 15, 0x395f7c);
    }
    for (const t of [-1.5, -0.5, 0.5, 1.5])
      mould(
        cx + t * 1.7,
        wall + 0.74,
        [
          [-9.9, 0.117, ink],
          [-5.8, 0.144, lapis],
          [-4.77, 0.155, iris],
          [-4.71, 0.19, 0x3c677d],
          [-4.6, 0.225, 0x49617c],
          [-4.55, 0.225, lapis],
          [-4.46, 0.218, 0x8f734f],
        ],
        8,
      );
    // Perspective shafts and oxidised buttresses down both side walls.
    for (const s of sides) {
      const x = cx + s * (radius - 0.18);
      for (let i = -2; i <= 2; i++) {
        const z = cz + i * 1.09;
        mould(
          x,
          z,
          [
            [-8, 0.115, ink],
            [-3.5, 0.13, lapis],
            [-3.27, 0.155, iris],
            [-2.84, 0.13, lapis],
            [-1.13, 0.132, jade],
            [-0.7, 0.18, patina],
            [-0.62, 0.24, pine],
            [-0.47, 0.245, ochre],
            [-0.42, 0.2, bronze],
            [-0.31, 0.23, ink],
          ],
          8,
        );
      }
    }
    for (let i = 0; i < 66; i++) {
      const x = cx + jitter(2.38),
        z = cz + jitter(1.88),
        y = between(-6.4, -3.55);
      const s = between(0.009, 0.033),
        c = pick([0x67c5d2, 0x545dc4, 0xba964a]);
      face([x - s, y, z], [x, y - 0.9 * s, z + s], [x + s, y, z], [x, y + 2 * s, z - s], lapis, c);
    }
    // Corner shrines and hanging gardens, intentionally below a rider's
    // waist where the northern path passes behind them.
    for (const dx of sides)
      for (const dz of sides) {
        const x = cx + dx * (radius - 0.39),
          z = cz + dz * (radius - 0.39);
        area(x, z);
        ashlar(x, z, 0.766, 0.766, -0.6, 0.76, lapis, 0.122, slate);
        ashlar(x, z, 0.65, 0.65, 0.145, 0.09, bronze, 0.036, gold);
        flame(x, 0.235, z, dz < 0 ? 0.175 : 0.246);
        tuft(x - dx * 0.286, 0.14, z, 0.28);
        garden(x, 0.14, z - dz * 0.276, 0.235, dz > 0);
        trail(x - dx * 0.27, 0.15, z - dz * 0.29, between(0.96, 1.64), -dx, -dz);
        trail(x - dx * 0.13, 0.08, z - dz * 0.38, between(0.66, 1.23), -dx, -dz);
      }
    for (const s of sides) {
      for (const t of [-1.39, 0.72, 1.75]) {
        const x = cx + s * (radius - 0.204),
          z = cz + t + jitter(0.15);
        tuft(x, 0.071, z, 0.18, 11);
        trail(x, 0.094, z, between(0.6, 1.76), -s, 0);
      }
    }
  }

  // Rolled courses of oxidised metal. Run the profile along the crown
  // of the back wall, and turn it through 90 degrees over the galleries.
  function coping(x, y, z, w, d, n, side = 0) {
    const at = (u, v, h) => (side ? [x + side * v, y + h, z - side * u] : [x + u, y + h, z + v]);
    const profile = [
      [-0.5, -0.08, pine],
      [-0.46, 0.02, patina],
      [-0.43, 0.05, jade],
      [-0.31, 0.057, pine],
      [-0.24, 0.105, jade],
      [-0.09, 0.16, patina],
      [0.068, 0.137, jade],
      [0.225, 0.06, pine],
      [0.34, 0.044, lapis],
      [0.393, 0.065, bronze],
      [0.415, 0.077, gold],
      [0.442, 0.078, straw],
      [0.454, 0.066, bronze],
      [0.5, 0.039, jade],
      [0.5, -0.114, pine],
    ];
    for (let i = 0; i < n; i++) {
      const center = w * ((i + 0.5) / n - 0.5),
        r = w / (2 * n);
      const tone = 0.94 + 0.117 * sin(x * 4 + z + i * 2.6);
      let prev;
      for (const t of [-1, -0.83, 0.7, 1]) {
        const joint = abs(t) === 1;
        const row = profile.map(([v, h, c]) =>
          point(at(center + t * r, v * d, h - (joint ? 0.04 : 0)), c, tone * (joint ? 0.57 : 1)),
        );
        if (prev) for (let j = 1; j < row.length; j++) quad(prev[j - 1], prev[j], row[j], row[j - 1]);
        prev = row;
      }
    }
  }
  function finial(x, y, z, r) {
    mould(
      x,
      z,
      [
        [y, r, lapis],
        [y + 0.091, r * 0.94, pine],
        [y + 0.16, r * 0.78, patina],
        [y + 0.21, r * 0.81, bronze],
        [y + 0.266, r * 0.72, gold],
        [y + 0.29, r * 0.55, straw],
        [y + 0.38, r * 0.4, jade],
        [y + 0.468, r * 0.49, patina],
        [y + 0.59, r * 0.24, ochre],
        [y + 0.713, r * 0.058, straw],
      ],
      8,
    );
  }

  // Elliptical archivolts, with individually keyed wedge stones. Positive
  // depth runs out toward the hero, the opening itself remains unobstructed.
  function arch(x, y, z, r, rise, width, depth, n, c) {
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.017) * PI) / n,
        b = ((i + 0.983) * PI) / n;
      const place = (t, k, v) => [x + (r + k) * cos(t), y + (rise + k) * sin(t), z + v];
      const keystone = i === (n - 1) / 2 && n <= 13;
      const col = keystone ? gold : tint(c, i % 2 ? 0.87 : 1.04),
        mid = keystone ? 0.07 : 0;
      const f = place(a, 0, mid),
        p = place(a, width, mid),
        q = place(b, width, mid),
        s = place(b, 0, mid);
      if (y > 0 && n === 11) {
        // On the rising stair, the broad stones retain a rolled inner
        // edge. The outer arris has broken back towards the west.
        const cut = 0.026 + 0.046 * (0.5 + 0.5 * cos(i * 4.38)) + (0.024 * i) / n;
        const reach = mid + 0.075 - cut * 0.46;
        const u = place(a + 0.018, cut, reach),
          v = place(a + 0.018, width - cut, reach);
        const w = place(b - 0.018, width - cut * 0.59, reach),
          t = place(b - 0.018, cut, reach);
        const glaze = keystone ? straw : wash(col, seafoam, 0.24 + 0.2 * sin(i * 2.32));
        face(f, u, t, s, patina, seafoam);
        face(u, v, w, t, glaze, keystone ? gold : iris);
        face(v, p, q, w, col, glaze);
        face(f, p, v, u, lapis, col);
        face(t, w, q, s, col, lapis);
      } else face(f, p, q, s, col, tint(col, 1.16));
      face(place(a, 0, -depth), f, s, place(b, 0, -depth), tint(col, 0.4), tint(col, 0.68));
      face(p, place(a, width, -depth), place(b, width, -depth), q, col, tint(col, 1.17));
    }
  }
  function column(x, z, b, h, r) {
    const y = b + h;
    mould(
      x,
      z,
      [
        [b, r * 1.06, lapis],
        [b + 0.13, r * 1.08, iris],
        [b + 0.19, r * 0.9, slate],
        [b + 0.29, r * 0.89, pine],
        [b + 0.39, r * 0.95, patina],
        [b + 0.42, r * 0.86, gold],
        [b + 0.49, r * 0.81, bronze],
        [b + 0.55, r * 0.7, pine],
        [b + h * 0.45, r * 0.685, jade],
        [y - 0.63, r * 0.65, patina],
        [y - 0.57, r * 0.76, bronze],
        [y - 0.51, r * 0.85, gold],
        [y - 0.42, r * 0.75, pine],
        [y - 0.31, r * 0.96, patina],
        [y - 0.18, r * 1.08, jade],
        [y - 0.12, r * 1.18, ochre],
        [y - 0.071, r * 1.18, gold],
        [y, r * 1.05, seafoam],
      ],
      12,
    );
    // Slender, inset ribs with lozenge ends.
    for (let j = 0; j < 8; j++) {
      const a = ((j + 0.5) * tau) / 8,
        u = cos(a) * r,
        v = sin(a) * r;
      const P = (e, t, s) => [x + t * u - s * v, e, z + t * v + s * u];
      const k = point(P(y - 0.67, 0.725, 0), gold),
        l = point(P(b + 0.55, 0.71, 0), ochre);
      const a1 = point(P(y - 0.87, 0.68, 0.099), jade),
        a2 = point(P(y - 0.87, 0.68, -0.099), jade);
      const b1 = point(P(b + 0.87, 0.711, 0.084), pine),
        b2 = point(P(b + 0.87, 0.711, -0.084), pine);
      tri(k, a1, a2);
      quad(a2, a1, b1, b2);
      tri(b2, b1, l);
    }
  }
  function stairs() {
    const { x, z } = stair;
    area(x, z);
    // The first tread is behind the warp centre. A rising flight in a
    // deep reveal remains readable through the arch from the south.
    for (let i = 0; i < 9; i++) {
      const d = z - 0.47 - i * 0.214;
      ashlar(
        x,
        d,
        1.29,
        0.229,
        -0.18,
        0.32 + i * 0.131,
        wash(0x334667, jade, i * 0.1),
        0.032,
        wash(0x93d5c2, straw, i * 0.125),
      );
      ashlar(x, d + 0.102, 1.24, 0.024, 0.081 + i * 0.131, 0.041, i % 3 ? patina : gold, 0.008);
    }
    for (const s of sides) {
      const a = x + 0.73 * s;
      ashlar(x + 0.575 * s, 1.04, 0.15, 0.919, -0.35, 0.452, pine, 0.035, ochre);
      ashlar(x + 0.723 * s, 0.987, 0.22, 0.999, -0.31, 2.37, lapis, 0.049, jade);
      face([a, -0.04, -1.44], [a, -0.04, 0.98], [a, 2.69, 0.98], [a, 2.69, -1.44], ink, pine);
    }
    face(
      [x - 0.74, 0.44, -1.44],
      [x + 0.74, 0.44, -1.44],
      [x + 0.74, 2.74, -1.44],
      [x - 0.74, 2.74, -1.44],
      sun,
      patina,
    );
    arch(x, 1.97, 1.15, 0.66, 0.82, 0.126, 2.45, 21, patina);
    arch(x, 1.97, 1.22, 0.788, 0.948, 0.094, 0.35, 17, gold);
    arch(x, 1.97, 1.19, 0.885, 1.045, 0.305, 0.38, 11, slate);
    arch(x, 1.97, 1.229, 1.17, 1.33, 0.115, 0.32, 23, jade);
    const art = fresco(x - 0.52, 4.02, 1.32, 1.04, 1.08, 240);
    art.shape(bronze, 0, [
      [120, 5],
      [193, 127],
      [120, 239],
      [47, 127],
    ]);
    art.shape(gold, 1, [
      [120, 14],
      [183, 127],
      [120, 229],
      [57, 127],
    ]);
    art.shape(pine, 2, [
      [120, 45],
      [157, 125],
      [120, 196],
      [83, 125],
    ]);
    art.star(sun, 3, 120, 122, 38);
    for (const s of sides) {
      const u = x + 0.996 * s;
      column(u, 1.084, 0, 2.11, 0.32);
      ashlar(u, 1.04, 0.792, 0.76, 2.06, 0.155, lapis, 0.057, patina);
      flame(u, 2.215, 1.13, 0.215);
      tuft(u + 0.17 * s, 0.067, 1.27, 0.22);
    }
    // Flush brass sill just inside the dark jambs.
    ashlar(x, 1.443, 0.997, 0.099, -0.064, 0.072, ochre, 0.018, straw);
  }
  function northWall() {
    const gate = stair.x;
    for (const [l, r] of [
      [west - 0.46, gate - 0.65],
      [gate + 0.65, east + 0.46],
    ]) {
      const w = r - l,
        x = (l + r) * 0.5;
      area(x, 0);
      ashlar(x, 0.21, w, 1.613, -0.69, 4.28, lapis, 0.115, iris);
      ashlar(x, 0.79, w, 0.93, -0.48, 0.72, pine, 0.065, jade);
      ashlar(x, 1.038, w, 0.57, 0.228, 0.18, slate, 0.048, patina);
      ashlar(x, 1.134, w, 0.41, 0.405, 0.087, bronze, 0.029, straw);
      ashlar(x, 0.992, w, 0.447, 0.487, 0.102, pine, 0.032);
      for (let i = 0; i < floor(w * 3); i++) {
        const u = l + 0.193 + i * 0.33;
        const p = fresco(u - 0.115, 0.39, 1.33, 0.23, 0.14, 240);
        p.shape(i % 3 ? lapis : gold, 0, [
          [0, 120],
          [120, 7],
          [240, 120],
          [120, 233],
        ]);
      }
      if (x < gate) descent(0.036, 8.565);
      else {
        // The last panel is the green delta seal, beside the stair.
        const p = fresco(gate + 1.38, 3.56, 1.091, 2.07, 2.995, 218, 0.164);
        p.ground(0x232153, 0x417791);
        p.nimbus(109, 116, 65);
        p.disc(pine, 6, 109, 116, 53);
        p.shape(patina, 7, [
          [109, 61],
          [164, 144],
          [54, 144],
        ]);
        p.shape(straw, 8, [
          [109, 77],
          [148, 137],
          [70, 137],
        ]);
        p.shape(jade, 9, [
          [109, 91],
          [134, 131],
          [84, 131],
        ]);
        p.star(sun, 10, 109, 118, 9);
        for (const y of [26, 207]) p.star(gold, 5, 109, y, 10);
      }
    }
    area(gate, 0);
    // Masonry over the vault, closing the spandrels against the sky.
    for (let i = 0; i < 20; i++) {
      const p = (j, y, z) => {
        const a = (j * PI) / 20;
        return [gate + 0.71 * cos(a), y ?? 1.97 + 0.88 * sin(a), z];
      };
      face(p(i + 1, null, 1.02), p(i, null, 1.02), p(i, 3.62, 1.02), p(i + 1, 3.62, 1.02), ink, lapis);
    }
    ashlar(gate, 0.14, 1.5, 1.6, 2.82, 0.81, lapis, 0.073);
    for (let i = 0; i < 10; i++) {
      const x = -0.2 + 1.49 * i;
      area(x, 0);
      ashlar(x, 0.262, 1.485, 1.824, 3.56, 0.133, bronze, 0.035, gold);
      ashlar(x, 0.211, 1.485, 1.91, 3.686, 0.237, jade, 0.068, patina);
      ashlar(x, 0.2, 1.479, 2.017, 3.9, 0.127, lapis, 0.039, pine);
      coping(x, 4.034, 0.2, 1.49, 2.031, 4);
      if (i % 3 !== 1) {
        garden(x + 0.377, 4.073, 0.826, 0.405, i % 2 === 0);
        trail(x + 0.469, 4.094, 1.233, between(0.58, 1.2), 0, 1);
        trail(x + 0.356, 4.086, 1.233, between(0.39, 0.67), 0, 1);
      }
      if (i === 0 || i === 9 || i === 6 || i === 7) finial(x + (i === 6 ? 0.383 : 0), 4.158, -0.045, 0.395);
      else if (i % 2) garden(x - 0.3, 4.141, -0.073, 0.473, false);
    }
    for (const x of [west + 0.23, east + 0.24]) {
      area(x, 1);
      column(x, 0.982, 0, 3.72, 0.414);
      ashlar(x, 0.94, 0.96, 0.926, 3.669, 0.33, pine, 0.106, patina);
      tuft(x, 4, 0.94, 0.44);
    }
    stairs();
  }

  function gallery() {
    for (const s of sides) {
      const edge = s < 0 ? west : east;
      const x = edge + s * 0.47;
      for (let j = 0; j < 4; j++) {
        const z = north + 1.5 + j * 3;
        area(edge, z);
        // True openings admit the raking field sun between the buttresses.
        // The inner sill always ends at the collision edge.
        ashlar(x, z, 0.94, 3, -1.88, 2.17, lapis, 0.13, iris);
        ashlar(x, z, 0.91, 2.98, 0.269, 0.106, bronze, 0.033, gold);
        ashlar(x, z, 0.93, 2.976, 0.36, 0.165, jade, 0.054, patina);
        for (const t of sides) {
          const u = z + t * 1.17;
          mould(
            x,
            u,
            [
              [0.51, 0.13, pine],
              [0.635, 0.11, ochre],
              [0.67, 0.091, gold],
              [1.78, 0.072, jade],
              [1.9, 0.13, patina],
              [2.13, 0.14, pine],
            ],
            8,
          );
        }
        for (const t of sides) {
          const at = (y, d, l) => [x + d * s, y, z + t * l];
          face(
            at(1.07, -0.22, 1.23),
            at(1.96, -0.22, 0.73),
            at(2.18, -0.22, 0.37),
            at(2.18, -0.22, 1.36),
            lapis,
            jade,
          );
          face(
            at(1.07, -0.22, 1.23),
            at(1.96, -0.22, 0.73),
            at(1.96, 0.34, 0.73),
            at(1.07, 0.34, 1.23),
            ochre,
            gold,
          );
        }
        ashlar(x, z, 0.85, 2.997, 2.054, 0.267, pine, 0.057, patina);
        ashlar(x, z, 0.89, 2.995, 2.306, 0.124, lapis, 0.034);
        coping(x, 2.435, z, 3, 0.91, 7, -s);
        column(x, z - 1.5, 0, 2.42, 0.397);
        ashlar(x, z - 1.5, 0.914, 0.95, 2.29, 0.266, lapis, 0.084, patina);
        if (j % 2) finial(x, 2.595, z - 1.5, 0.346);
        else garden(x, 2.575, z - 1.456, 0.393);
        garden(x, 2.536, z + between(-0.66, 0.37), between(0.247, 0.437), j % 3 !== 1);
        trail(x - s * 0.407, 2.481, z - 1.07, between(0.54, 1.06), -s, 0);
        trail(x - s * 0.401, 2.501, z - 0.93, between(0.31, 0.68), -s, 0);
        tuft(x - s * 0.133, 0.49, z + 0.826, 0.285, 9);
        if (j % 2 === 0) flame(x - s * 0.156, 0.525, z - 0.483, 0.19);
      }
    }
  }

  function entrance() {
    area(door, south);
    for (let i = 0; i < 5; i++) {
      ashlar(
        door,
        south + 0.172 + i * 0.32,
        2,
        0.339,
        -1.45,
        1.45 - i * 0.161,
        slate,
        0.045,
        wash(0xffd887, lapis, i / 4),
      );
    }
    for (const s of sides) {
      const x = door + s * 1.42;
      const z = south + 0.417;
      area(x, z);
      ashlar(x, z, 0.84, 0.823, -1.36, 1.73, lapis, 0.073, iris);
      ashlar(x, z, 0.89, 0.832, 0.36, 0.17, jade, 0.048, patina);
      flame(x, 0.53, z, 0.27);
      tuft(x + s * 0.31, 0.529, z + 0.095, 0.26);
      for (let i = 0; i < 4; i++) {
        const u = door + s * (2.52 + i * 1.428);
        area(u, south);
        ashlar(u, z + 0.057, 1.42, 0.935, -1.62, 1.782, pine, 0.078, patina);
        ashlar(u, z + 0.035, 1.42, 0.88, 0.155, 0.077, bronze, 0.03, gold);
        ashlar(u, z + 0.053, 1.417, 0.89, 0.222, 0.155, slate, 0.058, 0x89afaa);
        if (i % 2) {
          mould(
            u,
            z,
            [
              [-0.14, 0.367, lapis],
              [0.429, 0.36, jade],
              [0.54, 0.393, patina],
              [0.59, 0.326, pine],
              [0.65, 0.29, gold],
              [0.69, 0.24, bronze],
            ],
            8,
          );
          tuft(u, 0.68, z, 0.33);
        }
        garden(u + s * 0.481, 0.34, z, 0.345, i % 2 === 0);
        tuft(u + s * 0.619, 0.354, z - 0.133, 0.217);
        const clump = 0.48 + 0.31 * cos(u * 3.58);
        trail(u + s * clump, 0.36, z + 0.53, between(0.48, 1.49), 0, 1);
        trail(u + s * (clump - 0.184), 0.36, z + 0.53, between(0.39, 0.84), 0, 1);
        const seal = fresco(u - 0.48, 0.139, z + 0.532, 0.96, 1.27, 166);
        seal.shape(0x173451, 0, [
          [12, 0],
          [154, 0],
          [154, 162],
          [83, 225],
          [12, 162],
        ]);
        seal.shape(jade, 1, [
          [18, 0],
          [148, 0],
          [148, 156],
          [83, 210],
          [18, 156],
        ]);
        seal.shape(pine, 2, [
          [28, 0],
          [138, 0],
          [138, 151],
          [83, 191],
          [28, 151],
        ]);
        seal.star(i % 2 ? patina : ochre, 3, 83, 94, 49);
      }
    }
    // A paired gate flag spans both south-arrow metatiles. Its gilt
    // feather points down the steps, away from the ascending stair.
    area(door, south);
    const tileAt = (u, v, y) => [door + u, y, south - v];
    function strip(a, b, u, v, y, c, k = c) {
      face(tileAt(a, u, y), tileAt(b, u, y), tileAt(b, v, y), tileAt(a, v, y), c, k);
    }
    strip(-1, 1, 0, 1, 0.004, ochre, straw);
    strip(-0.948, 0.948, 0.042, 0.961, 0.008, lapis, pine);
    strip(-0.874, 0.874, 0.071, 0.919, 0.012, pine, jade);
    for (const s of sides) {
      for (const [y, v, c] of [
        [0.016, 0.093, bronze],
        [0.02, 0.144, straw],
        [0.024, 0.27, ochre],
      ]) {
        const a = (u, h) => tileAt(s * u, v + h, y);
        const end = c === ochre ? 0.552 : 0.767;
        face(a(0, 0), a(end, 0.36), a(end + 0.068, 0.5), a(0, 0.136), c, c === straw ? sun : c);
      }
      const a = (x, v) => tileAt(s * x, v, 0.027);
      face(a(0.055, 0.54), a(0.435, 0.725), a(0.617, 0.853), a(0.326, 0.81), patina, seafoam);
    }
    face(
      tileAt(0, 0.536, 0.027),
      tileAt(0.123, 0.663, 0.027),
      tileAt(0, 0.867, 0.027),
      tileAt(-0.123, 0.663, 0.027),
      gold,
      sun,
    );
  }

  function rock(x, z, r, h, base) {
    const n = 7,
      a = random() * tau,
      shear = jitter(0.12);
    const ring = seq(n, (i) => {
      const b = a + (i * tau) / n,
        k = between(0.82, 1);
      return [r * cos(b) * k, r * sin(b) * k];
    });
    let prev;
    for (const [t, w, c] of [
      [-0.07, 0.91, ink],
      [0.26, 1, slate],
      [0.73, 0.84, base],
      [0.98, 0.49, wash(base, shell, 0.37)],
    ]) {
      const row = ring.map(([u, v], i) =>
        point(
          [x + w * u + r * shear * t, h * (t + jitter(0.062)), z + w * v],
          c,
          0.81 + 0.21 * sin(a + i * 2.1 + t),
        ),
      );
      // A tilted mineral seam exposed where the larger blocks split.
      // Interpolate the original faces so the footprint stays intact.
      if (t === 0.73 && r > 0.3) {
        let lower = prev;
        for (const offset of [0, 0.105]) {
          const vein = row.map((id, i) => {
            const tilt = sin(a * 3 + (i * tau) / n);
            const k = 0.41 + 0.32 * tilt + offset;
            const p = seq(3, (j) => g.p[3 * prev[i] + j] * (1 - k) + g.p[3 * id + j] * k);
            const mineral = offset ? straw : pine;
            return point(p, wash(base, mineral, (0.5 + 0.48 * tilt) * 0.68));
          });
          band(lower, vein);
          lower = vein;
        }
        band(lower, row);
      } else if (prev) band(prev, row);
      prev = row;
    }
    top(prev, point([x + r * shear, h * 1.042, z], wash(base, straw, 0.43)));
  }
  function collapse({ x, z, id }) {
    area(x, z);
    // The 2F crack at (0,8) is directly above a *solid* 20f. Keep the
    // obstruction but let the fall finish on stone between the pieces.
    if (x === 0 && z === 8) {
      rock(x - 0.343, z - 0.336, 0.146, 0.457, slate);
      rock(x + 0.078, z - 0.367, 0.126, 0.26, iris);
      rock(x - 0.373, z + 0.027, 0.12, 0.307, slate);
      rock(x + 0.33, z + 0.326, 0.145, 0.22, 0x8c8998);
      rock(x + 0.35, z + 0.055, 0.097, 0.159, slate);
      rock(x - 0.186, z + 0.387, 0.105, 0.157, iris);
      return;
    }
    // The 21f cell is a loose cluster. 20f and its shaded counterpart
    // 207 are a single fallen voussoir with smaller fragments at its foot.
    const small = id === 0x21f,
      s = pick(sides);
    const c = pick([0x9a8c96, 0x87869e, 0x748197, 0x638686]);
    rock(x + s * 0.091, z - 0.096, small ? 0.305 : 0.378, small ? 0.454 : 0.643, c);
    rock(x - s * 0.255, z + 0.144, 0.217, between(0.208, 0.32), slate);
    rock(x + s * 0.21, z + 0.299, 0.164, between(0.142, 0.266), c);
    if (small) rock(x - s * 0.298, z - 0.303, 0.176, 0.216, iris);
    if (random() < 0.62) tuft(x - s * 0.243, 0.015, z - 0.207, 0.206, 7);
    for (let j = 0; j < 4; j++)
      rock(x + jitter(0.394), z + between(0.29, 0.419), between(0.043, 0.074), between(0.045, 0.092), c);
  }

  shaft();
  northWall();
  gallery();
  entrance();
  if (!firstVisit) rubble.forEach(collapse);

  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const [key, { p, rgb, i }] of batches) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    geometry.setIndex(i);
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, material);
    mesh.name = "Sky Pillar 1F · " + key;
    root.add(mesh);
  }
}
