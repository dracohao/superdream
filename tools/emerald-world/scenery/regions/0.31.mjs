import { aside } from "../ledgeLand.mjs";
// Route 116 · From the Pinap grove to the two mouths of Rusturf Tunnel.
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

export const name = "Route 116";

// The five saplings, four plots and five item balls belong to the live prop pass.
export const actors = {
  3: 3,
  6: 3,
  11: 2,
  13: 2,
  16: 7,
  17: 1,
  18: 3,
  19: 8,
  21: 2,
  22: 8,
  23: 4,
  24: 3,
  27: 3,
  28: 2,
};

// The brush's cottage instance is already packed by the time house() returns.
// This route has only one. Work on a private copy of the same source so we
// can index its bevels before baking it into the cell with the log store.
export default function route116({
  T,
  root,
  cottage,
  map,
  random,
  tree,
  path,
  buildings = [],
  sign,
  flower,
}) {
  const { PI, cos, sin, abs, floor, ceil, max, min, hypot, sqrt } = Math;
  const tau = 2 * PI;
  const between = (a, b) => a + (b - a) * random();
  const jitter = (s) => between(-s, s);
  const pick = (a) => a[floor(a.length * random())];
  const ink = 0x302c42,
    iron = 0x344158,
    pine = 0x19545a,
    enamel = 0x268583;
  const bark = 0x633b37,
    cedar = 0xa65735,
    oak = 0xc77840,
    honey = 0xf3b85a;
  const cream = 0xffe8ad,
    brass = 0xcf8534,
    rust = 0xb44833;
  const rose = [0xff7865, 0xff9a86, 0xffcfa3, 0xffedc1];
  const butter = [0xffb735, 0xffdc65, 0xfff3b7, 0xfff8dd];
  const fern = [0x237451, 0x438d3f, 0x75ab33, 0x98c642];
  const pigments = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, f) => color(a).clone().lerp(color(b), f);

  // Keep the five-tile visibility cells on the trail. Fold the little
  // off-map hedge strips into their edge cells. Pair the sparse, overlapping
  // summits in the distance, where a single rock already spans two cells.
  const cells = new Map();
  let cell;
  function at(x, z) {
    const backdrop = (x >= 42 && z < 4.5) || (x >= 84 && z < 14.5);
    const key = backdrop
      ? 1024 + floor((x + 0.5) / 10) + (z >= 4.5 ? 64 : 0)
      : floor((x + 0.5) / 5) + 64 * floor((min(map.height - 1, max(0, z)) + 0.5) / 5);
    if (!cells.has(key)) cells.set(key, { p: [], c: [], i: [], solids: [] });
    cell = cells.get(key);
  }
  function point(x, y, z, hue, light = 1) {
    const c = color(hue);
    cell.c.push(c.r * light, c.g * light, c.b * light);
    return cell.p.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    cell.i.push(a, b, c, a, c, d);
  }
  function stitch(a, b, n) {
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      quad(a + j, b + j, b + k, a + k);
    }
  }
  function cap(i, n, top) {
    for (let j = 1; j < n - 1; j++) {
      if (top) cell.i.push(i, i + j + 1, i + j);
      else cell.i.push(i, i + j, i + j + 1);
    }
  }

  // Eroded profiles. The same fault lines travel all the way up the
  // strata, with a small lateral offset and a tilted crown.
  function form(x, y, z, w, h, d, rows, n = 8, rough = 0) {
    const seed = x * 5.76 + z * 9.11,
      tilt = sin(seed * 3.16);
    const start = cell.i.length;
    let prev;
    for (const [v, r, tint, shade = 1] of rows) {
      const first = cell.p.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n + seed;
        const f = sin(a * 3 - seed + v * 0.72) + 0.46 * cos(a * 5 + seed);
        const u = r * (1 + rough * f);
        point(
          x + w * (u * cos(a) + rough * v * tilt),
          y + h * (v + rough * r * (0.52 * sin(a + seed) + 0.22 * f)),
          z + d * u * sin(a),
          typeof tint === "function" ? tint(a) : tint,
          shade * (1 + 0.062 * f),
        );
      }
      if (prev !== undefined) stitch(prev, first, n);
      else if (y > 0) cap(first, n, false);
      prev = first;
    }
    cap(prev, n, true);
    // A raised base has a cap. For a ground profile allow for the full
    // vertical displacement of the rough first ring before treating it as shut.
    if (y > 0 || y + rough * h * 0.9 <= 0) cell.solids.push(start, cell.i.length);
  }
  function oval(x, y, z, w, h, d, c, n = 7) {
    form(
      x,
      y - h,
      z,
      w,
      h * 2,
      d,
      [
        [0, 0.32, c, 0.48],
        [0.36, 1, c, 0.77],
        [0.77, 0.85, c],
        [1, 0.35, c, 1.12],
      ],
      n,
    );
  }
  function pebble(x, z, w, h, d, c, y = -0.014) {
    const rows =
      w < 0.15
        ? [
            [0, 1, c, 0.57],
            [1, 0.61, c, 1.04],
          ]
        : [
            [0, 1, c, 0.5],
            [0.68, 0.91, c, 0.86],
            [1, 0.63, c, 1.08],
          ];
    form(x, y, z, w, h, d, rows, w < 0.15 ? 5 : 7, 0.105);
  }

  // Round rope, rivets and limbs, or squared timbers with knocked-off edges.
  function beam(a, b, w, c, depth = 0, taper = 1, n = 8) {
    const t = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const u = abs(t.z) > 0.98 ? new T.Vector3(1, 0, 0) : new T.Vector3(t.y, -t.x, 0).normalize();
    const v = u.clone().cross(t);
    const first = cell.p.length / 3;
    if (depth) n = 8;
    for (const p of [a, b]) {
      for (let i = 0; i < n; i++) {
        const angle = ((i + 0.5) * tau) / n;
        const r = p === a ? 1 : taper;
        const dx = r * (depth ? (w * T.MathUtils.clamp(2.1 * cos(angle), -1, 1)) / 2 : w * cos(angle));
        const dz = r * (depth ? (depth * T.MathUtils.clamp(2.1 * sin(angle), -1, 1)) / 2 : w * sin(angle));
        point(
          p[0] + dx * u.x + dz * v.x,
          p[1] + dx * u.y + dz * v.y,
          p[2] + dx * u.z + dz * v.z,
          c,
          0.9 + 0.1 * cos(angle),
        );
      }
    }
    const start = cell.i.length;
    cap(first, n, false);
    stitch(first, first + n, n);
    cap(first + n, n, true);
    cell.solids.push(start, cell.i.length);
  }
  function block(x, y, z, w, h, d, c) {
    beam([x, y - h / 2, z], [x, y + h / 2, z], w, c, d);
  }
  function ring(x, y, z, r, size, c, count = 18) {
    // One continuous rolled rim, with no doubled joints or internal end caps.
    const first = cell.p.length / 3,
      start = cell.i.length;
    for (let j = 0; j < count; j++) {
      const a = (j * tau) / count;
      for (let i = 0; i < 6; i++) {
        const b = ((i + 0.5) * tau) / 6,
          d = r + size * cos(b);
        point(x + d * cos(a), y + d * sin(a), z + size * sin(b), c, 0.9 + 0.1 * cos(b));
      }
      stitch(first + 6 * j, first + 6 * ((j + 1) % count), 6);
    }
    cell.solids.push(start, cell.i.length);
  }

  // A pale folded midrib between a cool underside and a sunlit tip.
  function leaf(x, y, z, a, len, rise, w, curl, c, rootIndex) {
    const u = cos(a),
      v = sin(a);
    const p = (t, side, lift, k) =>
      point(x + t * len * u - side * w * v, y + t * rise + lift, z + t * len * v + side * w * u, c, k);
    const base = rootIndex ?? p(0, 0, 0, 0.33);
    const i = p(0.47, -1, curl, 0.72);
    p(0.49, 0, curl + 0.46 * w, 1.16);
    p(0.47, 1, curl, 0.83);
    p(1, 0, 0, 1.23);
    cell.i.push(base, i + 1, i, base, i + 2, i + 1, i, i + 1, i + 3, i + 1, i + 2, i + 3);
  }
  function fan(x, y, z, s, n = 9, palette = fern) {
    const a = between(0, tau),
      base = point(x, y, z, palette[0], 0.33);
    for (let j = 0; j < n; j++)
      leaf(
        x,
        y,
        z,
        a + j * 2.4,
        s * between(0.54, 1),
        s * (0.12 + (0.8 * j) / n),
        s * between(0.13, 0.23),
        s * 0.32,
        pick(palette),
        base,
      );
  }

  // The little domes sit in a rosette or grow out of a larger shrub.
  // Keep their scalloped widest ring and sunlit shoulders, converging to
  // one shaded root under the leaves instead of a second buried skirt.
  function bud(x, y, z, r, h, c, n, shade) {
    const first = point(x, y - h, z, shade, 0.56),
      top = point(x, y + h, z, c, 1.18);
    const start = cell.i.length;
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n + x * 5.76 + z * 9.11,
        f = sin(3 * a + x);
      const w = r * (1 + 0.065 * f);
      const i = point(x + w * cos(a), y + h * (0.11 + 0.09 * f), z + w * sin(a), c, 0.91 + 0.08 * f);
      const k = first + 2 + ((j + 1) % n);
      cell.i.push(first, i, k, top, k, i);
    }
    cell.solids.push(start, cell.i.length);
  }
  function blossom(x, y, z, r, c) {
    const base = point(x, y, z, c, 0.33);
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5 + x;
      leaf(x, y, z, a, r, r * (0.22 - 0.49 * sin(a)), r * 0.41, 0.14 * r, c, base);
    }
    bud(x, y + r * 0.17, z + r * 0.12, 0.28 * r, 0.22 * r, honey, 5, honey);
  }
  function bush(x, z, r, h, blooms, y = 0) {
    // Only the broad, interior shrubs cover an entire turf patch. Grow
    // right up to the perimeter of the smaller flowering hedges at gates.
    if (r > 0.7 && y === 0)
      path(
        [
          [x, z],
          [x, z],
        ],
        0.31,
      );
    const base = pick([0x196457, 0x245851, 0x185845]);
    const mid = pick([0x418d42, 0x318247, 0x558f35]);
    const top = mix(mid, 0xcfe552, between(0.21, 0.55));
    form(
      x,
      y - 0.04,
      z,
      r,
      h,
      r * 0.94,
      [
        [0, 0.66, base, 0.56],
        [0.38, 1, base],
        [0.7, 0.92, mid],
        [0.91, 0.67, top],
        [1, 0.31, top],
      ],
      9,
      0.097,
    );
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4 + x,
        t = between(0.21, 0.97),
        s = r * between(0.23, 0.45);
      const u = x + r * t * cos(a),
        v = z + 0.91 * r * t * sin(a);
      const b = y + h * (0.97 - 0.46 * t * t) - 0.05;
      const c = mix(top, mid, t * 0.84);
      bud(u, b + s * 0.07, v, s, s * 0.71, c, 6, base);
      const stalk = point(u, b + 0.23 * s, v, c, 0.33);
      for (let j = -1; j <= 1; j++)
        leaf(
          u,
          b + 0.23 * s,
          v,
          a + j * 1.26,
          s * 1.34,
          between(0.16, 0.74) * s,
          s * 0.48,
          0.37 * s,
          j ? c : top,
          stalk,
        );
      if (blooms && i % 2 === 0) blossom(u, b + s * 0.95, v, min(0.105, s * 0.73), pick(blooms));
    }
  }
  function ivy(x, y, z, len) {
    const n = ceil(len / 0.13);
    let prev;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        u = i ? x + 0.052 * sin(x + i * 0.91) : x,
        h = y - t * len;
      const v = z + 0.056 * t,
        r = 0.019 - 0.004 * t;
      const ring = cell.p.length / 3;
      for (let j = 0; j < 5; j++) point(u + r * cos((j * tau) / 5), h, v + r * sin((j * tau) / 5), 0x386537);
      if (i) stitch(ring, prev, 5);
      else cap(ring, 5, true);
      prev = ring;
      if (!i) continue;
      if (i === n) cap(ring, 5, false);
      const s = 0.22 - 0.091 * t;
      leaf(u, h, v, i % 2 ? 0.32 : PI - 0.32, s, -0.82 * s, 0.53 * s, 0.034, pick(fern));
      if (i % 5 === 2) blossom(u, h, v + 0.066, 0.063, pick(butter));
    }
  }

  // Follow both easy gaps into the encounter meadows, then let the high
  // grass take over. Rustboro's last stretch ends at (39.9, 9.8), radius .96.
  function track(nodes, radius) {
    path(nodes, radius);
    for (let i = 1; i < nodes.length; i++) {
      const [x, z] = nodes[i - 1],
        dx = nodes[i][0] - x,
        dz = nodes[i][1] - z;
      const l = hypot(dx, dz);
      for (let j = 0; j < l * 5; j++) {
        const t = random(),
          r = radius * between(0.67, 1.13) * pick([-1, 1]);
        const u = x + dx * t - (dz * r) / l,
          v = z + dz * t + (dx * r) / l;
        if (map.solid(Math.round(u), Math.round(v))) continue;
        at(u, v);
        const s = between(0.035, 0.128);
        pebble(
          u,
          v,
          s,
          0.02 + 0.18 * s,
          s * between(0.4, 0.8),
          pick([0xd59659, 0xe4ac71, 0xf4cd90, 0xffda99]),
        );
      }
    }
  }
  track(
    [
      [-0.95, 9.8],
      [1.4, 9.95],
      [3.05, 9.68],
    ],
    0.96,
  );
  track(
    [
      [2.47, 9.95],
      [4.16, 8.85],
      [5.55, 7.03],
      [7.64, 5.72],
      [9.52, 5.29],
      [11, 5.37],
    ],
    0.6,
  );
  track(
    [
      [2.13, 9.99],
      [2.45, 11.77],
      [3.32, 13.06],
      [3.59, 14.35],
    ],
    0.55,
  );
  track(
    [
      [17.88, 10.92],
      [19.13, 11.75],
      [19.92, 13.7],
      [21.53, 14.78],
      [22.36, 14.84],
    ],
    0.53,
  );
  track(
    [
      [14.64, 16.77],
      [16.3, 16.17],
      [18.31, 15.91],
      [19.92, 13.7],
    ],
    0.49,
  );
  track(
    [
      [36.91, 15.76],
      [37.85, 14.52],
      [38.32, 12.72],
      [38.11, 10.54],
      [38, 8.07],
    ],
    0.76,
  );
  track(
    [
      [35.24, 10.82],
      [38.11, 10.54],
      [40.39, 11.04],
      [43.31, 11.23],
      [45.94, 10.53],
      [46.98, 9.42],
      [47, 8],
    ],
    0.79,
  );
  track(
    [
      [46.28, 10.49],
      [48.68, 11.33],
      [50.4, 12.08],
      [51.94, 12.06],
      [52, 11],
    ],
    0.47,
  );

  // Narrow, intermittent treads under the Cut gates. Leave the jump
  // landings, the blind pocket at (22,9) and the trainer lanes at x28/33 open.
  track(
    [
      [35.37, 10.79],
      [33.64, 10.26],
      [32, 10],
      [30.18, 10.13],
      [29.96, 7.42],
      [30, 4.67],
    ],
    0.34,
  );
  track(
    [
      [30, 10.38],
      [29.28, 11.06],
      [27.1, 11.05],
      [27.04, 9.25],
      [24.03, 9],
      [23.1, 8.12],
      [23.14, 6.39],
      [21, 6],
      [21.1, 4.34],
      [20.06, 3.59],
    ],
    0.31,
  );
  track(
    [
      [29.99, 4.32],
      [28.29, 4.19],
      [28, 6],
      [25.92, 6.14],
      [23.14, 6.39],
    ],
    0.28,
  );
  track(
    [
      [30, 7.42],
      [31.78, 7.2],
      [33.01, 6.86],
    ],
    0.28,
  );
  track(
    [
      [17.91, 3.43],
      [20.06, 3.59],
      [21.75, 3.36],
    ],
    0.43,
  );
  track(
    [
      [65, 10],
      [65.14, 11.31],
      [66.73, 11.97],
      [69.6, 12.06],
      [71.73, 12.87],
      [74, 13.08],
      [76.81, 12.64],
    ],
    0.51,
  );
  track(
    [
      [72, 11],
      [71.73, 12.87],
    ],
    0.42,
  );
  for (const { x, z } of map.signs) {
    if (![3, 0x1b].includes(map.tile(x, z))) continue;
    const first = root.children.length;
    sign(x, z);
    // The brush emits unindexed rounded boards. The untextured field
    // material needs only the positions and original corner normals.
    for (const part of root.children.slice(first))
      part.geometry = mergeVertices(part.geometry.deleteAttribute("uv"), 1e-6);
  }

  // The hop faces point west and south. Roll the turf right down the back
  // of each bank, exposing only a thin lip of ochre on the landing side.
  function bank(x, z, dx, dz, length) {
    for (let j = 0; j < length; j++) {
      const u = x + j * dx,
        v = z + j * dz;
      at(u, v);
      let prev;
      for (let i = 0; i <= 5; i++) {
        const t = j - 0.5 + i / 5;
        const h = 0.378 + 0.042 * sin(t * 3.3 + x) + 0.026 * cos(9 * t);
        const p = 0.066 * sin(4 * t) + 0.021 * cos(13 * t + z);
        const a = cell.p.length / 3;
        for (const [o, r, c] of [
          [0.36, -0.11, 0x68423f],
          [0.33, 0.29, 0x96523a],
          [0.295, 0.69, 0xe09a54],
          [0.32, 0.77, 0xfad37a],
          [0.365, 0.83, 0x537d36],
          [0.32, 1, 0x99bc37],
          [0.16, 1.07, 0xc3d94c],
          [-0.23, 0.72, 0x91b73b],
          [-0.47, -0.12, 0x578c36],
        ])
          point(x + t * dx - (p + o) * dz, h * r, z + t * dz + (p + o) * dx, c, 1 + 0.07 * sin(t * 16));
        if (prev !== undefined) for (let q = 0; q < 8; q++) quad(prev + q, a + q, a + q + 1, prev + q + 1);
        if (t === -0.5 || t === length - 0.5) cap(a, 9, t === -0.5);
        prev = a;
      }
      for (let i = 0; i < 5; i++) {
        const t = jitter(0.43),
          s = between(0.04, 0.117);
        pebble(
          u + t * dx - 0.407 * dz,
          v + t * dz + 0.407 * dx,
          s,
          s * 1.26,
          s,
          pick([oak, 0xde945d, 0x976048]),
        );
        if (i < 3) fan(u + t * dx, 0.318, v + t * dz, between(0.135, 0.235), 6);
      }
    }
  }
  aside([cells], () => {
    bank(16, 2, 0, 1, 6);
    bank(16, 7, 1, 0, 6);
    bank(21, 8, 0, 1, 5);
    bank(21, 12, 1, 0, 15);
  });

  // The orchard fence sits behind the dynamic soil, clear of both end caps.
  at(19, 1);
  for (let i = 0; i < 6; i++) {
    const x = 17.3 + 0.88 * i;
    const h = between(0.62, 0.81);
    beam([x, 0, 1.37], [x + jitter(0.07), h, 1.34], 0.075, bark, 0, 0.76);
    oval(x, h, 1.34, 0.084, 0.05, 0.082, honey);
    for (let k = 0; k < 3 && i < 5; k++) {
      const y = 0.21 + k * 0.145;
      const p = [x + 0.44, y - 0.06, 1.34 + 0.107 * (k % 2 ? 1 : -1)];
      beam([x, y, 1.34], p, 0.047, oak);
      beam(p, [x + 0.88, y, 1.34], 0.047, cedar);
    }
  }

  // Keep the bulk of the high canopies upstage. The central island is
  // backed by a short coppice so the top trail is visible from the fork.
  for (const [x, z, s] of [
    [0.75, 2.22, 1.14],
    [3.75, 0.26, 1.25],
    [7.42, 0.94, 1.05],
    [10.6, 0.14, 1.03],
    [13.47, -0.39, 1.18],
    [16.46, -0.27, 0.91],
    [20.87, -0.78, 1.13],
    [24.18, 0.42, 1.18],
    [28.29, 0.16, 1.27],
    [31.86, 0.53, 0.92],
    [34.69, 0.2, 1.02],
    [37.68, 0.22, 0.97],
    [0.45, 5.43, 0.66],
    [3.79, 3.42, 0.89],
    [6.17, 2.53, 0.72],
    [11.85, 2.14, 0.78],
    [23.61, 2.58, 0.66],
    [27.33, 2.36, 0.63],
    [31.59, 3.04, 0.72],
    [36.13, 3.02, 0.76],
    [8.01, 10.88, 0.67],
    [10.54, 11.94, 0.57],
    [13.35, 12.72, 0.54],
    [0.43, 16.45, 0.68],
    [2.79, 17.7, 0.69],
    [6.14, 19.1, 0.73],
    [9.66, 19.34, 0.59],
    [29.17, 19.04, 0.61],
    [32.66, 19.05, 0.53],
    [36.08, 19.43, 0.64],
    [39.14, 19.05, 0.71],
    [42.32, 17.61, 0.74],
    [45.91, 17.56, 0.86],
    [49.22, 18.26, 0.87],
    [53.19, 19.14, 0.67],
    [57.53, 19.57, 0.69],
    [60.96, 19.05, 0.7],
    [64.2, 18.17, 0.83],
    [67.4, 17.48, 0.78],
    [70.24, 17.66, 0.71],
  ])
    tree(x, z, s);
  for (let x = 1; x <= 72; x += between(2.39, 3.42)) tree(x, 22.76 + jitter(0.46), between(0.9, 1.32));
  // The compiler already extends the orchard canopy from x=3.6 to 32.4.
  for (const x of [0.74, 35.63, 38.73]) tree(x, -3.86 + jitter(0.58), between(1.1, 1.39));

  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < 72; x++) {
      const t = map.tile(x, z);
      at(x, z);
      const fringe = t === 0x1c6 || t === 0x1c7;
      if (t === 13 || fringe) {
        // Tree-shadow variants carry the same encounter behavior as 00D.
        // The brush already supplies the dense layer on the ordinary tiles.
        for (let j = 0; j < (fringe ? 28 : 5); j++) {
          const u = x + jitter(0.47),
            v = z + jitter(0.47);
          const h = between(0.26, 0.53) * (x === 10 && z === 17 ? 0.64 : 1);
          const base = point(u, -0.008, v, 0x4e9847, 0.33);
          for (let k = 0; k < 5; k++)
            leaf(
              u,
              -0.008,
              v,
              k * 2.4 + random(),
              h * between(0.32, 0.71),
              h * between(0.68, 1.06),
              0.046,
              h * 0.15,
              pick([0x4e9847, 0x64a53d, 0x93bf43, 0x9ec646]),
              base,
            );
        }
        continue;
      }
      if (!map.solid(x, z)) continue;
      if (t === 0x17 || t === 0xc6) {
        // Low flowering brambles have a much broader, lower silhouette than
        // the individually removable saplings. Never fill the gates with trunks.
        bush(x + jitter(0.04), z + jitter(0.025), 0.49, between(0.49, 0.71), t === 0xc6 ? butter : rose);
        fan(x - 0.22, 0.06, z + 0.24, 0.267);
        fan(x + 0.26, 0.04, z + 0.23, 0.23);
      } else if ((t >= 0x1d4 && t <= 0x1f3) || t === 0x33b || t === 0x33c) {
        const front = !map.solid(x, z - 1) || z === 0;
        const edge = front || !map.solid(x - 1, z) || !map.solid(x + 1, z) || !map.solid(x, z + 1);
        if (!edge && random() < 0.58) continue;
        const low = front || z >= 13 || (x >= 6 && z >= 8);
        const h = low ? between(0.43, 0.74) : between(0.81, 1.36);
        const u = x + jitter(edge ? 0.047 : 0.18),
          v = z + jitter(0.081);
        if (edge && random() < 0.24) {
          pebble(u, v, 0.546, h * 0.84, 0.51, pick([0x918568, 0xb28465, 0x8f806f]));
          fan(u, h * 0.69, v - 0.056, 0.39);
          fan(u - 0.23, 0.04, v + 0.26, 0.32);
        } else
          bush(u, v, edge ? between(0.46, 0.505) : 0.76, h, random() < 0.34 ? pick([rose, butter]) : null);
      }
    }
  // The south edge remains playable all the way through z19 here.
  for (let x = 12; x <= 27; x++) {
    at(x, 20);
    bush(x + jitter(0.085), 20.25, 0.68, between(0.46, 0.87), random() < 0.4 ? butter : null, -0.07);
  }
  // A shadowed second tier closes the gaps below the tall canopy behind
  // the orchard, without encroaching on the harvest row in front of it.
  for (let x = 6; x < 38; x += between(0.86, 1.35)) {
    const z = between(-1.56, -0.74);
    at(x, z);
    bush(x, z, between(0.79, 1.05), between(1.04, 1.72), null, -0.08);
  }

  // Drifts of daisies, with low folded foliage at the feet of each spray.
  for (const [x, z, w, d, palette] of [
    [0.84, 8.02, 1.05, 0.35, rose],
    [1.02, 12.54, 0.98, 0.52, butter],
    [3.56, 6.54, 1.32, 0.42, rose],
    [5.21, 11.31, 0.51, 0.75, butter],
    [7.39, 4.38, 1.47, 0.42, butter],
    [13.82, 4.88, 1.26, 0.7, rose],
    [15.05, 2.94, 0.48, 0.88, butter],
    [18.78, 4.59, 0.71, 0.31, butter],
    [25.74, 4.14, 0.62, 0.3, rose],
    [14.73, 18.82, 1.34, 0.72, butter],
    [18.22, 18.23, 1.93, 1.04, rose],
    [21.48, 18.58, 0.67, 0.82, butter],
    [20.13, 9.28, 0.5, 0.66, rose],
    [17.23, 13.84, 1.22, 0.83, butter],
    [21.65, 13.19, 1, 0.34, rose],
    [33.42, 13.16, 0.66, 0.4, butter],
    [39.83, 16.44, 0.52, 0.88, rose],
    [40.79, 14.59, 0.62, 0.86, butter],
    [36.05, 9.57, 0.73, 0.43, rose],
    [41.2, 9.2, 0.74, 0.62, butter],
    [43.96, 12.73, 1.53, 0.48, rose],
    [49.08, 12.83, 1.24, 0.47, butter],
    [51.22, 14.49, 0.91, 0.83, rose],
    [53.1, 16.61, 0.71, 0.53, butter],
    [68.61, 13.21, 0.74, 0.32, butter],
    [75.87, 14.18, 1.06, 0.4, rose],
    [78.75, 12.74, 0.53, 0.44, butter],
  ]) {
    for (let j = 0; j < 14 + w * d * 28; j++) {
      const a = j * 2.4,
        r = sqrt(random()),
        u = x + w * r * cos(a),
        v = z + d * r * sin(a);
      const tx = Math.round(u),
        tz = Math.round(v);
      if (map.solid(tx, tz) || map.tile(tx, tz) === 13 || map.events.some((e) => e.x === tx && e.z === tz))
        continue;
      at(u, v);
      flower(u, v, pick(palette));
      if (j % 4 === 0) fan(u, 0.01, v, between(0.09, 0.21), 6);
    }
  }

  // Banded tuff with cooler, violet seams, a broken lime wash on the
  // shoulders, and pockets of turf where the ledge is wide enough.
  const shale = [0x957270, 0x9f7e72, 0xad7861, 0xb98666, 0x887076];
  function outcrop(x, z, w, h, d, moss = false) {
    at(x, z);
    // Cool the high, distant stone. Expose warm iron oxide in the divide.
    const distant = T.MathUtils.smoothstep(h, 3.5, 6.4);
    const body = mix(pick(shale), 0x736689, 0.54 * distant);
    const face = mix(body, 0xffcf87, 0.34 - 0.16 * distant);
    const cap = moss ? pick([0x89ab43, 0x9bac38, 0x72a139]) : face;
    const split = between(0.26, 0.52);
    const profile = [
      [0, 0.99, 0x4e4154],
      [split - 0.08, 1.03, body, 0.88],
      [split, 0.9, body],
      [split + 0.018, 0.9, 0x604759],
      [split + 0.066, 0.99, body, 0.79],
    ];
    if (h > 1.36) {
      const seam = max(split + 0.13, 0.647 + 0.042 * cos(7 * x - z));
      // A lens of pale quartz pinches out along the fractured shoulder.
      const vein = h > 2 && z > 5 ? max(0, cos(x * 1.23 - z * 0.42)) : 0;
      const quartz = (a) => mix(face, 0xffedbb, vein * (0.48 + 0.46 * sin(3 * a + x)));
      profile.push(
        [seam - 0.052, 0.93, body],
        [seam - 0.018, 0.945, quartz, 0.86 + 0.21 * vein],
        [seam, 0.917, 0x734c50],
        [seam + 0.016, 0.92, body, 0.94],
      );
    }
    profile.push(
      [0.76, 0.91, body],
      [0.86, 0.82, face],
      [0.91, 0.85, moss ? 0x477442 : body],
      [0.98, 0.73, cap],
      [1, 0.48, cap, 1.11],
    );
    form(x, -0.08, z, w, h + 0.08, d, profile, h > 1.36 ? 12 : 9, 0.106);
    if (moss) {
      for (let j = 0; j < 4; j++) {
        const a = j * 2.4,
          r = between(0.14, 0.54);
        fan(x + w * r * cos(a), h * 0.961, z + d * r * sin(a), min(0.57, w * between(0.33, 0.7)));
      }
    }
  }

  // Continuous folded rock faces. A single crease crosses several
  // stations before it disappears under the next projecting spur.
  function ridge(line) {
    let prev;
    for (let k = 1; k < line.length; k++) {
      const [x, z, h] = line[k - 1],
        [u, v, b] = line[k];
      const m = ceil(hypot(u - x, v - z) / 0.39);
      for (let i = k === 1 ? 0 : 1; i <= m; i++) {
        const t = i / m,
          a = x + t * (u - x),
          f = z + t * (v - z);
        const height = (h + t * (b - h)) * (1 + jitter(0.052));
        const q = 0.36 + 0.067 * sin(3 * a + z) + 0.023 * sin(7 * f + a),
          j = jitter(0.081);
        const wash = 0.5 + 0.31 * sin(0.79 * a + f) + 0.19 * cos(2.7 * a + f);
        const hue = mix(0x786078, 0xce9162, 0.12 + 0.76 * wash + j);
        const lode = mix(hue, 0xffdf9b, 0.13 + 0.72 * max(0, sin(1.32 * a - 0.68 * f)));
        const moss = cos(a * 2.41 + f) > 0.03;
        const profile = [
          [-0.09, 0, 0x503e52],
          [0.17, 0.057, 0x89605d],
          [q - 0.071, 0.109, hue],
          [q, 0.19, 0x704e53],
          [q + 0.035, 0.091, 0x694758],
          [q + 0.097, 0.04, hue],
          [0.705, 0.09, hue],
          [0.765, 0.161, lode],
          [0.817, 0.19, hue],
          [0.896, 0.25, moss ? 0x507044 : 0xc5956e],
          [0.927, 0.22, moss ? 0x72a13d : 0xc89570],
          [1, 0.4, moss ? 0xa2c244 : 0xebbc85],
          [1.04, 0.88, moss ? 0x85a445 : 0xc58868],
          [0.91, 1.48, 0x947065],
          [-0.09, 1.48, 0x5b4555],
        ].map(([r, o, c]) => [a + j * r, r * height, f - o * min(1, height) - abs(j), c]);
        if (prev) {
          at(a, f);
          const start = cell.p.length / 3;
          for (let r = 0; r < profile.length; r++) {
            point(...prev[r]);
            point(...profile[r]);
            const s = start + 2 * r;
            if (r) quad(s - 2, s - 1, s + 1, s);
          }
          if (moss && random() < 0.51) fan(a, height * 0.966, f - 0.48, between(0.23, 0.55));
        }
        prev = profile;
      }
    }
  }

  // High distant silhouettes and the nearer, staggered basalt buttresses.
  for (let x = 45.7; x < 106; x += between(2.6, 4.7)) {
    outcrop(x, -2.1 + jitter(1.4), between(2.6, 4.6), between(5.6, 9), between(3, 4.65), random() < 0.6);
  }
  ridge([
    [41.7, 3.8, 2.9],
    [44, 4.8, 3.64],
    [49, 5.14, 4.1],
    [53, 4.67, 5.1],
    [58, 5.12, 3.9],
    [62, 6.6, 4.28],
    [67.86, 6.78, 3.74],
    [69.9, 3.42, 3.7],
    [74, 3.3, 3.23],
    [78, 4.5, 4.8],
    [83, 4.46, 3.79],
    [88, 6, 4.4],
    [94, 6, 3.78],
    [101, 7, 5],
  ]);
  for (const row of [
    [42.37, 2.77, 1.37, 4.65, 2.79],
    [44.65, 3.78, 1.83, 4.22, 2.51],
    [48.13, 3.69, 3.29, 5.86, 2.65],
    [51.81, 4.19, 1.66, 4.61, 1.59],
    [56.45, 2.92, 3.37, 5.26, 2.7],
    [60.45, 4.84, 2.42, 5.65, 2.35],
    [64.89, 4.16, 3.52, 6.28, 3.37],
    [68.22, 3.72, 1.51, 4.48, 2.29],
    [72.75, 1.97, 3.06, 4.86, 1.64],
    [76.46, 3.43, 1.68, 4.36, 1.62],
    [81.26, 2.58, 3.82, 5.3, 2.89],
    [83.62, 7.44, 1.86, 4.23, 3.42],
    [85.13, 10.19, 2.58, 4.71, 3.07],
    [88.72, 8.74, 3.64, 6.13, 3.76],
    [93.24, 9.16, 3.59, 5.52, 4.47],
    [98.56, 9.25, 4.68, 4.45, 3.8],
  ])
    outcrop(...row, true);

  // Verdanturf starts at (80,20). Its north edge is entirely rock, with the
  // town's own tunnel immediately behind it. Stop our rocks short of the seam.
  ridge([
    [81.64, 12.43, 2.53],
    [83.8, 15.74, 3.52],
    [86.7, 15.21, 4.36],
    [89, 16.36, 3.84],
    [93.86, 15.38, 4.25],
    [97.06, 15.35, 3.3],
    [102, 15.47, 4.37],
  ]);
  ridge([
    [72.43, 19.29, 0.71],
    [76.39, 19.38, 1.23],
    [80.1, 19.37, 1.46],
    [83.12, 19.39, 2.43],
    [85.2, 19.31, 2.05],
    [88.2, 19.38, 2.65],
    [91.49, 19.37, 1.94],
    [95.8, 19.31, 2.82],
    [97, 19.31, 1.56],
    [101, 19.34, 2.58],
  ]);
  for (let x = 82; x <= 101; x += between(1.67, 2.5))
    outcrop(
      x,
      abs(x - 97) < 2.86 ? 13.46 : 16.25 + jitter(0.26),
      between(1.49, 2.22),
      between(2.56, 4.21),
      1.96,
      true,
    );

  // The central divide runs between the X Special shelf and the second
  // entrance. Lower the spurs south of the traversable upper pockets.
  for (const row of [
    [57.87, 8.16, 1.31, 2.86, 2.57],
    [60.15, 9.29, 2.51, 3.54, 2.57],
    [62.64, 8.54, 1.28, 3.64, 2.15],
    [61.67, 12.41, 1.17, 2.77, 1.63],
    [62.54, 14.13, 0.96, 1.64, 1.41],
    [61.39, 15.67, 0.76, 0.95, 1.13],
    [56.92, 11.92, 1.16, 1.62, 1.36],
    [59.44, 11.41, 1.98, 2.25, 0.93],
    [81.81, 11.94, 1.03, 2.1, 2.69],
    [80.74, 13.06, 0.91, 1.42, 1.21],
    [69.14, 5.21, 1.15, 2.71, 1.09],
    [67.57, 6.6, 0.86, 3.14, 1.95],
    [41.82, 4.32, 0.81, 2.76, 1.19],
    [42.97, 6.37, 1.06, 2.26, 1.2],
    [43.74, 7.65, 0.97, 1.23, 0.88],
    [50.02, 8.41, 0.53, 1.36, 1.74],
    [51.61, 7.15, 0.87, 2.12, 1.37],
  ])
    outcrop(...row, random() < 0.62);
  ridge([
    [42.6, 6.74, 2.04],
    [44.7, 7.33, 2.94],
    [46.2, 6.62, 3.35],
    [47.88, 6.61, 3.44],
    [49.99, 7.43, 3],
    [51.91, 6.19, 2.47],
    [54.42, 6.28, 2.71],
    [56.68, 6.21, 2.42],
    [58.71, 7.4, 2.5],
  ]);
  ridge([
    [62.25, 9.44, 2.3],
    [63.67, 8.76, 3.22],
    [65.84, 8.61, 3.39],
    [67.77, 9.46, 2.92],
    [68.37, 6.43, 2.46],
    [70.33, 4.17, 2.11],
    [73.98, 4.28, 2.52],
    [75.33, 5.32, 2.78],
    [77.05, 5.96, 2.7],
    [78.5, 5.43, 2.37],
    [79.52, 5.41, 2.52],
    [80.75, 6.24, 2.18],
    [82.23, 6.82, 2.64],
  ]);

  // The cartridge changes elevation across four stairways. The field rig
  // walks at y=0, so suggest the rise with receding treads and taller cheeks.
  for (const [x, z, w] of [
    [52, 11, 2.3],
    [53, 8, 2.8],
    [72, 11, 6.27],
    [72, 8, 3.5],
  ]) {
    for (const side of [-1, 1]) {
      for (let i = 0.83; i <= w + 0.15; i += 0.59) {
        const u = x + side * i;
        if (!map.solid(Math.round(u), z) || map.tile(Math.round(u), z) === 0x1b0) continue;
        const center = u * 0.65 + Math.round(u) * 0.35;
        const h = between(0.4, 0.72);
        outcrop(center, z, 0.47, h, 0.476, random() < 0.4);
        pebble(center + 0.09, z + 0.32, 0.27, 0.29, 0.24, 0xaf8267);
      }
    }
    at(x, z);
    path(
      [
        [x, z - 0.63],
        [x, z + 0.65],
      ],
      0.52,
    );
    for (let j = 0; j < 5; j++) {
      const v = z + 0.42 - j * 0.205,
        h = 0.037 + 0.019 * j,
        w = 1.02 - 0.048 * j;
      block(x, h / 2, v, w, h, 0.204, j % 2 ? 0xba8762 : 0xd3a174);
      block(x, h, v + 0.072, w - 0.06, 0.012, 0.041, 0xf8ce90);
    }
    for (const side of [-1, 1]) {
      beam([x + 0.54 * side, 0.09, z + 0.5], [x + 0.47 * side, 0.27, z - 0.45], 0.128, 0x856057, 0.138);
      oval(x + 0.54 * side, 0.114, z + 0.47, 0.09, 0.143, 0.105, 0xd9985a);
    }
  }
  // Stony ground on the two upper terraces. Let the brush suppress grass,
  // then break the wash with islands of split, flush sandstone.
  for (const [a, b, z] of [
    [53, 56, 7],
    [51, 55, 9],
    [52, 55, 10],
    [55, 55, 11],
    [55, 55, 12],
    [55, 55, 13],
    [55, 59, 14],
    [57, 60, 15],
    [57, 60, 16],
    [71, 73, 5],
    [71, 75, 6],
    [69, 81, 7],
    [77, 81, 8],
    [70, 72, 9],
    [79, 81, 9],
    [69, 72, 10],
    [75, 77, 10],
  ]) {
    path(
      [
        [a - 0.11, z],
        [b + 0.11, z],
      ],
      0.61,
    );
    for (let x = a; x <= b; x++) {
      at(x, z);
      for (let i = 0; i < 6; i++) {
        const r = 0.047 + 0.31 * random() ** 2,
          u = x + jitter(0.51),
          v = z + jitter(0.47);
        pebble(
          u,
          v,
          r,
          between(0.023, 0.052),
          r * between(0.35, 0.68),
          pick([0xcf9961, 0xe6b379, 0xeebe83, 0xffda96, 0xdca570]),
        );
      }
    }
  }
  // Foreground shelf faces must not hide the item on the single-tile spur.
  for (const [x, z, w, h] of [
    [54, 12, 0.49, 0.62],
    [54, 13, 0.53, 0.69],
    [54, 14, 0.53, 0.61],
    [54.29, 15, 0.65, 0.72],
    [56, 15, 0.55, 0.57],
    [56, 16, 0.48, 0.57],
    [61, 16, 0.49, 0.68],
    [73.56, 9.6, 0.91, 0.81],
    [76.92, 9, 0.52, 0.52],
    [77.79, 9, 0.54, 0.62],
    [78.61, 9.88, 0.49, 0.64],
    [79.43, 10, 0.59, 0.72],
    [80.26, 10, 0.56, 0.67],
    [81, 10, 0.59, 0.65],
  ])
    outcrop(x, z, w, h, w, true);
  // Close the inside corners of the wall, particularly the thin neck above
  // the south stairs and the dogleg between the second cave and the HP Up.
  for (const [x, z, w, h, d] of [
    [41.08, 0.36, 0.56, 2.3, 1.28],
    [41.16, 5, 0.63, 1.44, 0.52],
    [42.16, 7, 0.62, 1.21, 0.56],
    [50.38, 10, 0.81, 0.93, 0.54],
    [51.14, 10.09, 0.51, 0.6, 0.47],
    [56.05, 8, 0.53, 0.64, 0.55],
    [56.19, 9.4, 0.57, 1.07, 1.55],
    [56.24, 11.37, 0.66, 1.29, 1.62],
    [56.28, 13, 0.68, 0.95, 0.53],
    [60.17, 14.06, 0.58, 0.88, 0.56],
    [63.07, 11.46, 0.45, 1.13, 1.18],
    [63.06, 12.82, 0.53, 0.77, 0.75],
    [68.06, 10, 0.54, 0.94, 0.56],
    [69.15, 9, 0.54, 0.65, 0.49],
    [70.05, 6, 0.57, 1.43, 0.56],
    [74.67, 5, 1.15, 1.36, 0.52],
    [76.64, 6, 1.09, 1.01, 0.51],
    [77.76, 6, 0.57, 0.73, 0.49],
    [73, 9, 0.49, 0.66, 0.52],
    [76, 8, 0.49, 0.69, 0.5],
    [75.6, 9, 1.09, 0.66, 0.55],
    [78, 10, 0.53, 0.42, 0.47],
    [81.32, 7, 0.67, 1.14, 0.6],
    [82.01, 9.01, 0.57, 1.48, 1.17],
    [80.15, 12.12, 0.53, 0.87, 0.71],
    [95.86, 16, 0.68, 0.8, 0.98],
    [98.28, 16, 0.83, 1.23, 1.17],
    [97, 17.14, 0.8, 0.65, 0.62],
  ])
    outcrop(x, z, w, h, d, random() < 0.55);
  for (let x = 72; x <= 81; x++) {
    const z = x < 77 ? 15 : 14;
    outcrop(x, z, 0.66, between(0.47, 0.72), 0.54, true);
    outcrop(x, 16.67 + jitter(0.12), 1.17, between(0.89, 1.43), 1.27, random() < 0.46);
  }

  function lantern(x, y, z) {
    beam([x, y + 0.37, z - 0.29], [x, y + 0.37, z], 0.038, iron);
    ring(x, y + 0.297, z, 0.066, 0.015, brass, 9);
    form(
      x,
      y - 0.219,
      z,
      0.136,
      0.47,
      0.136,
      [
        [0, 0.72, iron],
        [0.08, 1, brass],
        [0.17, 0.89, 0xffad37],
        [0.58, 0.94, 0xfff8a2, 1.73],
        [0.74, 0.91, 0xffcf4b, 1.47],
        [0.78, 1.29, iron],
        [0.86, 1.23, pine],
        [1, 0.34, enamel],
      ],
      8,
    );
    for (const side of [-1, 1]) {
      beam([x + 0.098 * side, y - 0.169, z + 0.072], [x + 0.11 * side, y + 0.13, z + 0.074], 0.014, bark);
    }
  }

  // One voussoir, including a pale chipped bevel. Keep the mortar separate
  // from the arch lining so the barrel vault darkens continuously inward.
  function wedge(x, y, z, a, b, r, R, depth, c) {
    const p = (angle, s, f, k) => point(x + s * cos(angle), y + s * sin(angle), z + f, c, k);
    let prev;
    for (const [f, m, k] of [
      [-depth, 0, 0.38],
      [-0.047, 0, 0.78],
      [0, 0.034, 1.12],
    ]) {
      const i = p(a + m, r + m, f, k);
      p(a + m, R - m, f, k);
      p(b - m, R - m, f, k);
      p(b - m, r + m, f, k);
      if (prev !== undefined) {
        for (let j = 0; j < 4; j++) {
          const l = (j + 1) % 4;
          quad(prev + j, prev + l, i + l, i + j);
        }
      }
      prev = i;
    }
    quad(prev, prev + 1, prev + 2, prev + 3);
  }
  function tunnel(x, z, west) {
    const spring = 1.29,
      trim = west ? enamel : rust;
    for (const side of [-1, 1]) {
      outcrop(x + side * 1.84, z - 0.61, 0.98, between(2.04, 2.46), 0.96, true);
      outcrop(x + side * 1.47, z - 0.16, 0.56, 1.16, 0.59, true);
      outcrop(x + side * 1.45, z - 1.04, 0.62, 2.88, 0.98, true);
    }
    at(x, z);
    form(
      x,
      2.21,
      z - 0.88,
      1.68,
      0.91,
      1.04,
      [
        [0, 0.85, 0x785451],
        [0.34, 1, 0xad745b],
        [0.58, 0.88, 0xdd9b67],
        [0.68, 0.91, 0x467143],
        [0.93, 0.86, 0x78a13d],
        [1, 0.58, 0xa8c74c],
      ],
      11,
      0.126,
    );
    for (let j = -2; j <= 2; j++) fan(x + j * 0.467, 2.98, z - 0.63 + jitter(0.23), between(0.29, 0.61));
    // The mouth tapers into a set-back dark recess, open at the warp.
    const outline = [[1, 0]];
    for (let j = 0; j <= 22; j++) outline.push([cos((j * PI) / 22), 1 + sin((j * PI) / 22)]);
    outline.push([-1, 0]);
    let prev;
    for (const [f, r, c] of [
      [-1.02, 0.61, 0x030410],
      [-0.43, 0.74, 0x211c32],
      [0.13, 0.79, 0x473344],
      [0.25, 0.84, 0x63444a],
      [0.26, 1.21, 0x584344],
    ]) {
      const i = cell.p.length / 3;
      for (const [u, v] of outline) point(x + u * r, v ? spring + (v - 1) * r : 0, z + f, c);
      if (prev === undefined) {
        const mid = point(x, 0.77, z + f, 0x060614);
        for (let k = 0; k < outline.length; k++) cell.i.push(mid, i + k, i + ((k + 1) % outline.length));
      } else for (let k = 1; k < outline.length; k++) quad(prev + k - 1, i + k - 1, i + k, prev + k);
      prev = i;
    }
    path(
      [
        [x, z - 1],
        [x, z + 0.18],
      ],
      0.86,
    );
    const floorStart = point(x - 0.86, 0.024, z + 0.34, 0x493341);
    point(x + 0.86, 0.024, z + 0.34, 0x493341);
    point(x + 0.81, 0.024, z - 1.36, 0x070715);
    point(x - 0.81, 0.024, z - 1.36, 0x070715);
    quad(floorStart, floorStart + 1, floorStart + 2, floorStart + 3);
    const stones = west ? [0xcb8c60, 0xba7655, 0xcc8863, 0xdea774] : [0x979181, 0xbc8b69, 0xc49d75, 0x978177];
    for (let j = 0; j < 13; j++) {
      const key = j === 6,
        a = (j * PI) / 13,
        b = ((j + 1) * PI) / 13;
      wedge(
        x,
        spring,
        z + (key ? 0.473 : between(0.345, 0.39)),
        a + 0.007,
        b - 0.007,
        key ? 0.763 : 0.835,
        key ? 1.376 : between(1.177, 1.249),
        0.98,
        key ? 0xffcd77 : pick(stones),
      );
      wedge(x, spring, z + 0.302, a, b, 0.762, 0.835, 0.19, iron);
    }
    // Stepped enamel wings keyed into the stone, with a rolled brass edge.
    // The upper ends tuck behind the survey disk. Keep the lantern hooks clear.
    for (const side of [-1, 1]) {
      const angle = (a) => PI / 2 + side * a;
      const band = (a, b, r, R, f, c) =>
        wedge(x, spring, z + f, angle(side < 0 ? b : a), angle(side < 0 ? a : b), r, R, f - 0.31, c);
      for (let j = 0; j < 4; j++) {
        const a = 0.13 + j * 0.193,
          b = a + 0.19;
        band(a, b, 1.006 + 0.019 * j, 1.276 - 0.018 * j, 0.443, trim);
        band(a + 0.009, b - 0.009, 1.201 - 0.018 * j, 1.292 - 0.018 * j, 0.462, honey);
      }
      const a = angle(0.765);
      oval(x + 1.122 * cos(a), spring + 1.122 * sin(a), z + 0.448, 0.049, 0.049, 0.032, cream);
    }
    // A pair of recessed braces visible in silhouette from the road.
    for (const f of [-0.51, -0.19]) {
      block(x, 1.81, z + f, 1.46, 0.124, 0.116, 0x372235);
      for (const side of [-1, 1]) {
        const u = x + side * (0.71 + 0.074 * f);
        block(u, 0.896, z + f, 0.09, 1.81, 0.12, ink);
        beam([u, 1.27, z + f], [x + side * 0.35, 1.78, z + f], 0.089, bark, 0.078);
      }
    }
    // Sealed timbers, iron shoes and copper straps carry the arch springs.
    for (const side of [-1, 1]) {
      const u = x + side * 1.016;
      block(u, 0.7, z - 0.012, 0.47, 1.44, 0.76, bark);
      block(u, 0.81, z + 0.334, 0.321, 1.15, 0.151, cedar);
      block(u, 0.821, z + 0.411, 0.216, 1.07, 0.019, oak);
      for (const y of [0.175, 0.46, 1.17, 1.32]) {
        block(
          u,
          y,
          z + 0.135,
          y === 0.175 ? 0.58 : 0.468,
          y === 0.175 ? 0.368 : 0.116,
          0.66,
          y === 0.175 ? 0x887171 : iron,
        );
        for (const d of [-0.136, 0.136]) oval(u + d, y, z + 0.465, 0.037, 0.037, 0.025, brass);
      }
      block(u, 1.404, z + 0.21, 0.67, 0.088, 0.61, trim);
      block(u, 0.35, z + 0.216, 0.54, 0.083, 0.58, 0xd4a066);
      block(u, 0.824, z + 0.428, 0.062, 0.64, 0.021, cedar);
      for (const k of [-1, 1]) {
        const a = u + 0.084 * k;
        beam([a - 0.035, 0.752, z + 0.439], [a + 0.035, 0.902, z + 0.439], 0.043, honey, 0.016);
      }
      lantern(u + side * 0.16, 1.727, z + 0.527);
      ivy(x + 1.64 * side, 2.072, z + 0.303, between(0.58, 1.24));
      for (let k = 0; k < 3; k++) fan(u + side * (0.34 + 0.19 * k), 0.04, z + 0.294, 0.36);
    }
    // Brass survey medallion, enamel band and chisel-cut mountain silhouette.
    const y = spring + 1.107;
    beam([x, y, z + 0.425], [x, y, z + 0.568], 0.246, pine, 0, 1, 24);
    ring(x, y, z + 0.571, 0.23, 0.024, honey);
    for (const k of [-1, 1])
      beam([x + 0.149 * k, y - 0.064, z + 0.577], [x, y + 0.093, z + 0.577], 0.049, cream, 0.032);
    oval(x + 0.087, y + 0.076, z + 0.588, 0.036, 0.036, 0.026, honey);
    // Inlaid, disused rails stop before the trigger lane. No projecting
    // sleepers under Briney, the sign, or the Devon employee.
    for (let j = 0; j < 6; j++) {
      const v = z - 0.59 + j * 0.305;
      block(x, 0.023, v, 1.09, 0.036, 0.143, j < 3 ? ink : bark);
      for (const side of [-1, 1]) oval(x + 0.43 * side, 0.045, v, 0.028, 0.014, 0.032, brass);
    }
    for (const side of [-1, 1]) {
      block(x + 0.339 * side, 0.049, z + 0.096, 0.077, 0.032, 1.79, iron);
      block(x + 0.339 * side, 0.068, z + 0.25, 0.039, 0.011, 1.42, 0xbda789);
    }
  }

  // The two Terra Cave warps are solid in the base layout. Recess the split
  // red strata into the rock face, leaving the approach usable if it opens.
  function fault(x, z, terra) {
    const low = z === 15 || z === 11;
    const h = terra ? 1.76 : low ? 0.68 : 1.19;
    const r = terra ? 0.9 : 0.48;
    at(x, z);
    const blue = [0x496082, 0x5b7d91, 0x688fa2, 0x8896ac];
    const red = [0x9d4d42, 0xc26749, 0xca7646, 0x9a4436];
    const back = terra ? z - 0.87 : z - 0.176;
    form(
      x,
      -0.05,
      back,
      r,
      h,
      0.46,
      [
        [0, 1, ink],
        [0.62, 0.94, 0x29243c],
        [1, 0.63, iron],
      ],
      9,
      0.072,
    );
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const u = x + side * r * (terra ? 0.91 + 0.064 * sin(1.43 * j) : 0.57 + 0.13 * sin(1.43 * j)),
          y = h * j * 0.235;
        const c = pick(terra ? red : blue);
        form(
          u,
          y - 0.054,
          terra ? z - 0.13 : z + 0.12,
          terra ? 0.395 : 0.53 * r,
          h * 0.429,
          terra ? 0.57 : 0.335,
          [
            [0, 0.9, iron],
            [0.4, 1, c],
            [0.74, 0.93, c],
            [1, 0.58, mix(c, terra ? 0xffba61 : 0x80e5db, 0.31)],
          ],
          7,
          0.14,
        );
      }
    }
    for (let j = 0; j < 6; j++) {
      const t = j / 6,
        u = x + r * 0.103 * sin(1.8 * j);
      const next = x + r * 0.103 * sin(1.8 * (j + 1));
      if (terra) {
        // Two halves of the same cracked slab. The whole face is behind
        // the trigger, even if the field script changes collision at runtime.
        for (const s of [-1, 1]) {
          const c = [0x75404a, 0x9c5141, 0xba694d][(j + (s + 1) / 2) % 3];
          const a = cell.p.length / 3;
          for (const [k, edge] of [
            [j, u],
            [j + 1, next],
          ]) {
            const y = (k * h) / 6,
              b = back + 0.48 + 0.031 * cos(3 * k + s);
            point(edge + s * (0.047 + 0.025 * cos(k * 4)), y, b, 0x733742);
            point(edge + s * 0.127, y, b + 0.028, c, 1.16);
            point(x + s * 0.78, y, back + 0.41, c, 0.76);
          }
          for (let k = a; k < a + 2; k++) {
            if (s > 0) quad(k, k + 1, k + 4, k + 3);
            else quad(k, k + 3, k + 4, k + 1);
          }
        }
      }
      beam(
        [u, t * h, back + 0.472],
        [next, ((j + 1) * h) / 6, back + 0.472],
        terra ? 0.014 : 0.025,
        terra ? 0xf47235 : 0x5496a2,
        0,
        0.84,
        5,
      );
    }
    fan(x - 0.19, h * 0.966, back, r * 0.67);
  }
  for (const { x, z } of map.signs) if (map.tile(x, z) === 0x1b0) fault(x, z, false);
  for (const { x, z, to } of map.warps) {
    if (to === "24.4") tunnel(x, z, x === 47);
    if (to === "24.104") fault(x, z, true);
  }

  const finish = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });

  // solids holds pairs of index offsets, end exclusive. Leaves, cliff
  // folds and the arch lining stay double sided. Compute shading normals
  // on the intact mesh, then test the winding at the packer's precision.
  // The shadow pass looks in from (1.62, 1, .43).
  function exterior(g, solids, transform) {
    const { position } = g.attributes,
      indices = g.index.array;
    const a = new T.Vector3(),
      b = new T.Vector3(),
      c = new T.Vector3();
    const used = new Uint8Array(position.count);
    function packed(v, i) {
      v.fromBufferAttribute(position, i);
      if (transform) v.applyMatrix4(transform);
      v.multiplyScalar(768).round();
    }
    let end = 0,
      range = 0;
    for (let j = 0; j < indices.length; j += 3) {
      while (range < solids.length && j >= solids[range + 1]) range += 2;
      const u = indices[j],
        v = indices[j + 1],
        w = indices[j + 2];
      packed(a, u);
      packed(b, v);
      packed(c, w);
      if (max(a.y, b.y, c.y) < Math.round(-0.068 * 768)) continue; // below the apron
      const { x, y, z } = b.sub(a).cross(c.sub(a));
      if (!x && !y && !z) continue;
      if (range < solids.length && j >= solids[range] && 1.62 * x + y + 0.43 * z < 0) {
        // Bound rays to the field eye at both pitch extremes, including
        // portrait, the raised door camera and wide lateral views. With
        // dy=1, dz spans [-.1,4.5] and |dx| <= 1.4*hypot(1,dz).
        if (y - 0.1 * z + 1.41 * abs(x) < 0 && y + 4.5 * z + 6.46 * abs(x) < 0) continue;
      }
      used[u] = used[v] = used[w] = 1;
      indices[end++] = u;
      indices[end++] = v;
      indices[end++] = w;
    }
    // The packer writes every vertex even if nothing indexes it.
    const remap = new Uint32Array(position.count);
    let count = 0;
    for (let i = 0; i < used.length; i++) if (used[i]) remap[i] = count++;
    for (const [name, attr] of Object.entries(g.attributes)) {
      for (let i = 0; i < used.length; i++) if (used[i]) attr.copyAt(remap[i], attr, i);
      const values = attr.array.subarray(0, count * attr.itemSize);
      g.setAttribute(name, new T.BufferAttribute(values, attr.itemSize));
    }
    for (let j = 0; j < end; j++) indices[j] = remap[indices[j]];
    g.setIndex(new T.BufferAttribute(indices.subarray(0, end), 1));
    return g;
  }

  // The exported beams and stone courses split every bevel into flat faces
  // (and UV islands). Join only coincident, identically painted corners of
  // adjacent bevels. Area weighting keeps the broad faces of the wood flat.
  function joinBevels(source, transform) {
    const { position, normal, color } = source.attributes;
    const p = [],
      c = [],
      indices = [],
      corners = new Map();
    const a = new T.Vector3(),
      n = new T.Vector3(),
      rgb = new T.Color();
    const remap = new Int32Array(position.count);
    for (let i = 0; i < position.count; i++) {
      a.fromBufferAttribute(position, i);
      n.fromBufferAttribute(normal, i);
      rgb.fromBufferAttribute(color, i);
      const key = [a.x, a.y, a.z, rgb.r, rgb.g, rgb.b].join();
      if (!corners.has(key)) corners.set(key, []);
      const candidates = corners.get(key);
      // Two-segment roundovers turn 45° per face. Preserve sharp corners,
      // opposing sheets and the ends of intersecting boards.
      let corner = candidates.find((v) => v.normals.every((m) => m.dot(n) > 0.5));
      if (!corner) {
        corner = { index: p.length / 3, normals: [] };
        candidates.push(corner);
        p.push(a.x, a.y, a.z);
        c.push(rgb.r, rgb.g, rgb.b);
      }
      corner.normals.push(n.clone());
      remap[i] = corner.index;
    }
    for (const j of source.index.array) indices.push(remap[j]);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return exterior(g, [0, indices.length], transform);
  }

  // The rest house has the same red fired-clay roof as Littleroot. In the
  // last bay of its five-tile footprint, tuck a log store under a copper lean-to.
  function restHouse(x, z) {
    buildings.push([x, z]);
    const home = cottage.clone();
    home.scale.set(0.76, 0.8, 0.67);
    home.position.set(x - 0.76, 0, z);
    home.updateMatrixWorld(true);
    for (const part of home.children) {
      if (part.name === "gallery") part.visible = false;
      if (["wood", "lime", "plain"].includes(part.name)) {
        part.geometry = joinBevels(part.geometry, part.matrixWorld);
        part.material = finish;
      }
    }
    root.add(home);
    const u = x + 1.86;
    at(u, z);
    block(u, 0.168, z - 1.34, 1.19, 0.34, 3.36, 0x967464);
    block(u, 0.34, z - 1.34, 1.29, 0.103, 3.42, bark);
    for (const s of [-1, 1]) {
      for (const v of [z + 0.19, z - 1.22, z - 2.94]) {
        block(u + s * 0.557, 1.06, v, 0.13, 2.01, 0.166, bark);
        block(u + s * 0.557, 0.52, v, 0.158, 0.156, 0.188, iron);
      }
      beam([u + s * 0.55, 1.86, z + 0.21], [u + s * 0.55, 2.18, z - 3.15], 0.156, oak, 0.143);
    }
    for (let j = 0; j < 15; j++)
      block(u + 0.536, 1.119, z - 0.035 - 0.196 * j, 0.089, 1.51, 0.174, j % 3 ? cedar : oak);
    for (let j = 0; j < 9; j++) {
      const a = u - 0.615 + j * 0.156;
      beam([a, 1.944, z + 0.421], [a, 2.293, z - 3.24], 0.19, j % 2 ? pine : enamel, 0.147);
      beam([a + 0.074, 2.025, z + 0.42], [a + 0.074, 2.37, z - 3.26], 0.028, 0x5cb1a0);
    }
    block(u, 1.941, z + 0.39, 1.482, 0.14, 0.148, pine);
    block(u, 1.971, z + 0.464, 1.507, 0.05, 0.048, honey);
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 4 - (j % 2); i++) {
        const a = u + (i - 1.5 + (j % 2) * 0.5) * 0.224,
          h = 0.504 + j * 0.196,
          v = z + 0.21 + jitter(0.094);
        beam([a, h, z - 0.831], [a, h, v], 0.114, pick([bark, oak, cedar]), 0, 1, 9);
        beam([a, h, v], [a, h, v + 0.014], 0.092, 0xf5bc73);
        beam([a, h, v + 0.015], [a, h, v + 0.024], between(0.028, 0.053), 0xce7940);
      }
    // Wheel and spokes off an old mine cart, crossed tools on the fascia.
    const cx = u - 0.24;
    ring(cx, 0.452, z + 0.397, 0.35, 0.05, bark);
    ring(cx, 0.452, z + 0.403, 0.396, 0.019, iron);
    for (let i = 0; i < 6; i++) {
      const a = (PI * i) / 6,
        w = 0.327 * cos(a),
        h = 0.327 * sin(a);
      beam([cx + w, 0.452 + h, z + 0.399], [cx - w, 0.452 - h, z + 0.399], 0.024, oak);
    }
    beam([cx, 0.452, z + 0.32], [cx, 0.452, z + 0.474], 0.076, brass);
    block(u, 1.644, z + 0.348, 0.87, 0.453, 0.104, iron);
    block(u, 1.644, z + 0.411, 0.777, 0.389, 0.039, pine);
    for (const s of [-1, 1]) {
      beam([u - 0.166 * s, 1.508, z + 0.45], [u + 0.17 * s, 1.779, z + 0.45], 0.023, honey);
      beam([u + 0.073 * s, 1.812, z + 0.45], [u + 0.222 * s, 1.673, z + 0.45], 0.042, cream, 0, 0.46);
    }
    fan(u + 0.402, 0.062, z + 0.303, 0.33);
    ivy(u + 0.57, 1.847, z + 0.435, 0.62);
  }
  const door = map.warps.find((e) => e.to === "21.0");
  restHouse(door.x, door.z);

  // The meadow brush also grows three curved blades per tuft on solid
  // tiles. Run its bare-earth strokes through the *interiors* of the rock
  // masses. Leave a grassy rim at the feet of the cliffs, including the
  // south face seen from Verdanturf. No stroke reaches a traversable tile.
  for (const [x, z, u, v, r] of [
    [44, 1, 100, 1, 2.06],
    [45, 3, 68, 3, 1.95],
    [48, 5, 51, 5, 1.24],
    [58.5, 5, 67, 5, 1.51],
    [59, 7, 63, 7, 1.52],
    [60, 9, 61, 11, 1.51],
    [77, 3, 99, 3, 1.71],
    [84, 6, 99, 6, 2.42],
    [84.3, 10, 99, 10, 2.26],
    [85, 13, 99, 13, 1.91],
    [85, 16.4, 94, 16.4, 1.95],
    [37, 6, 38.8, 6, 0.95],
  ])
    path(
      [
        [x, z],
        [u, v],
      ],
      r,
    );

  // Seep gardens cling to the projecting seams. Dark, drooping leaves
  // below the sill, curled lime shoots and little apricot blooms above.
  function garden(x, y, z, r, drop, palette) {
    at(x, z);
    form(
      x,
      y - 0.28 * r,
      z - 0.27 * r,
      r,
      0.44 * r,
      0.54 * r,
      [
        [0, 0.58, 0x684551],
        [0.45, 0.97, 0x996252],
        [0.61, 1, 0xd69357],
        [0.67, 0.98, 0x326744],
        [0.91, 1, 0x6c9534],
        [1, 0.68, 0xa8c84e],
      ],
      9,
      0.092,
    );
    for (let j = 0; j < 9; j++) {
      const u = (j - 4) * 0.197,
        a = x + u * r;
      const b = z + r * (0.19 - 0.31 * u * u);
      const s = r * between(0.24, 0.47);
      fan(a, y + 0.058 * r, b - 0.124 * r, s, 7);
      if (j % 3 === 1) ivy(a, y + 0.11 * r, b, drop * between(0.59, 1.24));
      if (j % 2 === 0) {
        beam([a, y + 0.086 * r, b], [a + 0.042, y + s, b + 0.056], 0.015, 0x527932, 0, 0.68, 5);
        blossom(a + 0.042, y + s, b + 0.056, 0.069 + 0.041 * r, pick(palette));
      }
    }
  }
  for (const [x, y, z, r, drop, p] of [
    [42.61, 1.63, 7.27, 0.66, 0.92, rose],
    [44.01, 0.71, 8.19, 0.49, 0.45, butter],
    [45.1, 2.06, 8.13, 0.68, 0.87, rose],
    [46.22, 2.84, 8.02, 0.54, 0.46, butter],
    [48.3, 2.58, 7.95, 0.59, 0.53, rose],
    [49.19, 1.75, 8.19, 0.64, 0.71, butter],
    [50.14, 0.93, 9.78, 0.39, 0.66, rose],
    [51.4, 1.56, 8.19, 0.56, 1.07, butter],
    [53.37, 2.41, 6.12, 0.84, 1.21, rose],
    [55.04, 1.07, 6.18, 0.48, 0.61, butter],
    [57.75, 2.04, 10.09, 0.81, 1.08, rose],
    [59.78, 2.97, 11.25, 1.06, 1.34, butter],
    [61.55, 1.5, 13.72, 0.63, 0.73, rose],
    [63.05, 1.79, 10.15, 0.69, 0.98, butter],
    [64.36, 2.89, 10.07, 0.74, 0.53, rose],
    [66.88, 1.87, 10.17, 0.63, 0.99, rose],
    [67.88, 2.51, 8.16, 0.58, 0.78, butter],
    [69.32, 1.96, 6.01, 0.51, 0.86, rose],
    [71.79, 2.18, 4.15, 0.94, 1.09, butter],
    [73.41, 1.12, 4.25, 0.55, 0.61, rose],
    [75.71, 2.39, 5.28, 0.83, 1.38, rose],
    [77.74, 1.31, 6.02, 0.52, 0.74, butter],
    [80.57, 1.99, 6.13, 0.61, 1.12, butter],
    [82.32, 2.89, 9.87, 0.91, 1.23, rose],
    [81.14, 1.24, 12.51, 0.41, 0.65, butter],
  ])
    garden(x, y, z, r, drop, p);

  // Frame Verdanturf's tunnel from behind. In this direction the player
  // sees the backs of the mountains just above the town's own cliff line.
  for (const [x, w, h] of [
    [80.91, 0.85, 1.58],
    [82.71, 1.37, 2.83],
    [84.13, 0.87, 2.56],
    [86.41, 1.22, 2.23],
    [89.9, 1.45, 3.04],
    [91.58, 0.93, 2.31],
    [94.14, 1.42, 2.76],
    [95.47, 0.68, 2.41],
    [99.37, 1.29, 2.53],
  ]) {
    outcrop(x, 18.57, w, h, 0.74, true);
    garden(x - 0.13, h * 0.72, 19.14, 0.54 * w, h * 0.36, butter);
  }

  // Talus collects in little fans against the walls. Fine fragments trail
  // into the footpath, with larger sunlit slabs kept on the solid side.
  for (const [x, z] of [
    [42.03, 7.26],
    [43.57, 8.22],
    [44.41, 8.28],
    [45.26, 8.18],
    [48.71, 8.17],
    [49.67, 8.75],
    [50, 10.24],
    [51.28, 10.94],
    [53.64, 11.13],
    [54.01, 14.22],
    [54.26, 15.28],
    [56.44, 15.38],
    [56.11, 12.35],
    [57.77, 13.21],
    [60.37, 14.11],
    [52.28, 6.49],
    [54.7, 6.39],
    [56.31, 8.19],
    [63.17, 11.62],
    [63.46, 10.28],
    [66.63, 10.22],
    [67.74, 10.34],
    [69.25, 11.24],
    [71.07, 11.14],
    [73.38, 11.27],
    [76.47, 11.32],
    [78.26, 11.29],
    [80.07, 12.23],
    [69.26, 6.21],
    [72.44, 4.32],
    [74.61, 5.27],
    [76.73, 6.25],
    [78.38, 6.29],
    [80.52, 6.31],
    [81.77, 9.45],
  ]) {
    at(x, z);
    for (let j = 0; j < 23; j++) {
      const a = j * 2.4,
        r = sqrt(random());
      const u = x + r * 0.74 * cos(a),
        v = z + r * 0.52 * sin(a) + 0.22;
      const tx = Math.round(u),
        tz = Math.round(v);
      const solid = map.solid(tx, tz);
      if (map.tile(tx, tz) === 0x1b0 || map.tile(tx, tz) === 0xaf) continue;
      const s = solid ? between(0.077, 0.32) : between(0.026, 0.103);
      pebble(
        u,
        v,
        s,
        s * between(0.59, 1.16),
        s * between(0.57, 0.97),
        pick([0xb38360, 0xf2b566, 0x8c6d65, 0xcf9566]),
      );
      if (j % 6 === 0) fan(u, 0.016, v, solid ? 0.33 : 0.19);
      if (j % 5 === 1) flower(u, v, pick(butter));
    }
  }

  for (const { p, c, i, solids } of cells.values()) {
    if (!i.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    exterior(g, solids);
    const mesh = new T.Mesh(g, finish);
    mesh.name = "Route 116 · hillside";
    root.add(mesh);
  }
}
