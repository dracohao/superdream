import { aside } from "../ledgeLand.mjs";
// Route 102, west to Petalburg. Only the six people use town rigs.
export const name = "Route 102";
export const actors = { 1: 3, 2: 3, 3: 3, 4: 1, 5: 3, 9: 3 };

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = { kind: "lake" };

export default function ({ T, root, map, random, tree, path, sign, flower, boulder }, lay) {
  const { sin, cos, PI } = Math,
    tau = 2 * PI;
  const jitter = (r) => (2 * random() - 1) * r;
  const pick = (a) => a[Math.floor(random() * a.length)];
  for (const s of map.signs) sign(s.x, s.z);

  const lanes = [];
  function lane(points, radius) {
    lanes.push({ points, radius });
    path(points, radius);
  }
  // Leave breaks in the worn earth where the wild grass closes over the trail.
  lane(
    [
      [-1, 7.4],
      [3, 7.8],
      [6, 8.4],
      [9, 8],
      [11, 6],
      [12, 4.6],
      [15, 4],
      [19, 4.4],
      [22, 4.7],
      [26, 4.5],
      [29, 4.25],
      [32.8, 4.6],
    ],
    0.71,
  );
  lane(
    [
      [18.6, 4.3],
      [18.5, 6.8],
      [17, 8.2],
    ],
    0.49,
  );
  lane(
    [
      [23, 4.6],
      [23.9, 3.5],
      [25.3, 3.45],
    ],
    0.43,
  );
  lane(
    [
      [9, 8],
      [8.8, 10],
      [9.12, 12.3],
    ],
    0.42,
  );
  lane(
    [
      [35.2, 4.6],
      [35.6, 7],
      [37.4, 8.3],
      [40.6, 8.12],
      [44, 8.7],
      [47, 9.5],
      [51, 10],
    ],
    0.73,
  );
  lane(
    [
      [38, 8.4],
      [37.1, 10.6],
      [37, 12.6],
      [35, 15.4],
      [33.2, 16],
      [30, 16.4],
      [27.2, 16],
      [25.7, 14.6],
      [25.1, 12],
      [24, 10.8],
      [22.5, 10.8],
    ],
    0.68,
  );
  lane(
    [
      [25, 11.7],
      [22.9, 11.55],
      [20.6, 12.25],
      [19.3, 14.3],
    ],
    0.44,
  );

  // Small indexed batches. Bake the cool underside and warm growing tips
  // into each form so they still read in the forest's indirect light.
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83 });
  const p = [],
    c = [],
    idx = [],
    tint = new T.Color();
  function point(x, y, z, color, k = 1) {
    p.push(x, y, z);
    tint.setHex(color);
    c.push(tint.r * k, tint.g * k, tint.b * k);
    return p.length / 3 - 1;
  }
  function quad(a, b, d, e) {
    idx.push(a, b, d, a, d, e);
  }
  function flush(name) {
    if (!idx.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new T.Mesh(g, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    p.length = c.length = idx.length = 0;
  }
  // Horizontal loops run clockwise viewed from above, joined bottom to top.
  function belt(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      quad(a[i], b[i], b[j], a[j]);
    }
  }
  function oval(x, y, z, w, h, d, color, n = 7, phase = 0) {
    let prev;
    for (const [r, v, k] of [
      [0.72, -0.67, 0.53],
      [1, 0.04, 0.85],
      [0.68, 0.74, 1.03],
    ]) {
      const ring = Array.from({ length: n }, (_, i) => {
        const a = (i * tau) / n + phase;
        return point(x + w * r * cos(a), y + v * h, z + d * r * sin(a), color, k);
      });
      if (prev) belt(prev, ring);
      else {
        const base = point(x, y - h, z, color, 0.4);
        ring.forEach((q, i) => idx.push(base, q, ring[(i + 1) % n]));
      }
      prev = ring;
    }
    const tip = point(x, y + h, z, color, 1.08);
    prev.forEach((q, i) => idx.push(tip, prev[(i + 1) % n], q));
  }
  // Folded lance with a raised midrib and a drooping or upright tip.
  function leaf(x, y, z, a, l, w, h, color, lift = 0.52) {
    const u = cos(a),
      v = sin(a);
    const at = (s, t, b, k) =>
      point(x + u * l * s - v * w * t, y + b * h, z + v * l * s + u * w * t, color, k);
    const o = at(0, 0, 0, 0.37),
      left = at(0.47, 1, 0.64, 0.78),
      right = at(0.47, -1, 0.64, 0.67);
    const rib = at(0.49, 0, 0.87, 1),
      tip = at(1, 0, lift, 1.14);
    idx.push(o, left, rib, rib, left, tip, o, rib, right, right, rib, tip);
  }
  function spray(x, z, s, y = 0) {
    const phase = random() * tau;
    for (let i = 0; i < 8; i++) {
      const r = s * (0.76 + jitter(0.23));
      leaf(
        x,
        y,
        z,
        phase + i * 2.4,
        r,
        r * 0.21,
        s * (0.55 + 0.065 * i),
        pick([0x469854, 0x79b937, 0x97cb49, 0x399366]),
        0.48 + i * 0.09,
      );
    }
  }

  // Two islands of water lilies. A notched, fluted rim dips through the
  // waterline, with the centre lifted clear of the shoreline's sheet trim.
  function lily(x, z, r, phase, bloom) {
    const y = lay.waterline;
    const hub = point(x, y + 0.103, z, 0x497f46);
    let prev;
    for (let i = 0; i <= 14; i++) {
      const t = phase + i * 0.407,
        k = 1 + jitter(0.052);
      const q = point(
        x + r * k * cos(t),
        y + 0.012 + 0.016 * sin(t * 3) + 0.006 * (i % 2),
        z + r * 0.87 * k * sin(t),
        i % 2 ? 0x75b568 : 0xadd55c,
      );
      if (i) idx.push(hub, q, prev);
      prev = q;
    }
    if (!bloom) return;
    // Open outer petals lie back, the inner whorl cups the saffron centre.
    for (let i = 0; i < 16; i++) {
      const inner = i >= 9,
        a = phase + (inner ? ((i - 9) * tau) / 7 + 0.32 : (i * tau) / 9);
      const at = (d, w, h, c) =>
        point(x + r * (d * cos(a) - w * sin(a)), y + 0.096 + r * h, z + r * (d * sin(a) + w * cos(a)), c);
      const foot = at(0, 0, 0, 0xc84170);
      const flank = (side) =>
        at(
          inner ? 0.32 : 0.49,
          side * (inner ? 0.14 : 0.2),
          inner ? 0.35 : 0.22,
          inner ? 0xffaca0 : 0xf37598,
        );
      const l = flank(1),
        b = flank(-1);
      const fold = at(inner ? 0.27 : 0.44, 0, inner ? 0.29 : 0.14, 0xffc7b2);
      const tip = at(inner ? 0.46 : 0.84, 0, (inner ? 0.62 : 0.31) + 0.065 * cos(a * 3), 0xfff3de);
      idx.push(foot, l, fold, fold, l, tip, foot, fold, b, b, fold, tip);
    }
    oval(x, y + 0.103 + r * 0.22, z, r * 0.21, r * 0.24, r * 0.21, 0xffba32, 9);
  }
  for (const [x, z, r, bloom] of [
    [40.28, 2.61, 0.39, true],
    [40.89, 2.32, 0.23],
    [40.73, 3.03, 0.19],
    [43.57, 5.38, 0.45, true],
    [43.02, 5.92, 0.26],
    [43.91, 4.79, 0.21],
    [41.5, 5.6, 0.22],
  ]) {
    lily(x, z, r, random() * tau, bloom);
  }
  for (const [x, z] of [
    [39.61, 3.4],
    [40.14, 6.26],
    [43.18, 2.55],
    [44.43, 3.77],
    [45.21, 6.09],
  ]) {
    for (let i = 0; i < 6; i++) {
      const [u, v] = lay.hug(x + jitter(0.3), z + jitter(0.24), 0.02 + 0.16 * random());
      leaf(
        u,
        lay.waterline - 0.04,
        v,
        i * 2.4,
        0.25,
        0.049,
        0.47 + jitter(0.14),
        i % 2 ? 0x699649 : 0xa8bd53,
        1.3,
      );
      if (i < 2) {
        const h = 0.64 + jitter(0.13);
        oval(u, h * 0.5, v, 0.018, h * 0.65, 0.018, 0x788832, 5);
        oval(u, h, v, 0.046, 0.166, 0.046, 0x994928, 6);
      }
    }
  }
  flush("102 • Reflecting pool");

  // The jump face points south on the three shelves and east at the
  // pond approach. A low grassy ramp meets a sharply undercut ochre edge.
  function ledge(x, z, length, east = false) {
    const n = length * 5;
    const X = (u, v) => x + (east ? v : u),
      Z = (u, v) => z + (east ? -u : v);
    let last;
    for (let i = 0; i <= n; i++) {
      const u = i / 5 - 0.5,
        v = jitter(0.046);
      const h = (0.38 + jitter(0.043)) * Math.min(1, 0.24 + Math.min(i, n - i) * 0.41);
      const row = [
        [-0.54, -0.04, 0x8fbd48],
        [-0.25, h * 0.58, 0xa7ca4d],
        [0.09, h, 0xbfce51],
        [0.215, h * 0.94, 0x89b83b],
        [0.21, h * 0.72, 0x61852d],
        [0.15, h * 0.65, 0x864c32],
        [0.24, h * 0.47, 0xc1894d],
        [0.33, h * 0.16, 0xebba73],
        [0.45, -0.046, 0xb77b43],
      ].map(([d, y, color]) => point(X(u, v + d), y, Z(u, v + d), color, 1 + jitter(0.08)));
      if (last) for (let j = 1; j < row.length; j++) quad(last[j - 1], last[j], row[j], row[j - 1]);
      last = row;
      if (i % 2 === 0) {
        const r = 0.105 + random() * 0.095;
        oval(
          X(u, 0.33),
          0.059,
          Z(u, 0.33),
          east ? 0.13 : r * 1.37,
          r * 0.59,
          east ? r * 1.37 : 0.13,
          pick([0xce9558, 0xedc17a, 0xaa7142]),
          6,
          i,
        );
        if (random() < 0.44) spray(X(u, -0.02), Z(u, -0.02), 0.19, h * 0.79);
      }
    }
    for (const u of [-0.43, length - 0.57]) {
      oval(X(u, 0), 0.07, Z(u, 0), 0.25, 0.17, 0.235, 0x949449);
      spray(X(u, 0), Z(u, 0), 0.34, 0.1);
    }
  }
  aside([p, c, idx], () => {
    ledge(8, 13, 4);
    ledge(16, 6, 2);
    ledge(20, 6, 6);
    ledge(34, 8, 5, true);
  });
  flush("102 • Jump banks");

  // Two loamy planting pockets, blue Oran and pink Pecha.
  for (const { x, z, id, gfx } of map.events) {
    if (gfx === 60) {
      const pink = id === 8;
      oval(x, 0.017, z, 0.56, 0.101, 0.44, 0x905235, 11);
      for (let i = 0; i < 16; i++) {
        const a = (i * tau) / 16;
        oval(
          x + 0.46 * cos(a),
          0.073,
          z + 0.37 * sin(a),
          0.073,
          0.045,
          0.071,
          pick([0xb77645, 0x6e422b, 0xc88c51]),
          5,
          i,
        );
      }
      oval(x, 0.41, z, 0.091, 0.49, 0.089, 0x8c5133);
      oval(x, 0.68, z, 0.362, 0.34, 0.34, pink ? 0x579637 : 0x288556, 9);
      for (let i = 0; i < 29; i++) {
        const a = i * 2.4,
          r = 0.54 - i * 0.009;
        leaf(
          x,
          0.43 + i * 0.022,
          z,
          a,
          r,
          0.124,
          0.225,
          pink ? pick([0x88bc37, 0x469339, 0xbbdb45]) : pick([0x54ba58, 0x25855d, 0x80c93a]),
          0.2 + i * 0.031,
        );
      }
      for (let i = 0; i < 7; i++) {
        const a = 0.52 + i * 2.4,
          u = x + 0.36 * cos(a),
          v = z + 0.35 * sin(a),
          h = 0.55 + i * 0.056;
        oval(u, h, v, 0.124, pink ? 0.148 : 0.116, 0.124, pink ? 0xff7281 : 0x3674cc, 9);
        oval(u - 0.04, h + 0.054, v + 0.089, 0.029, 0.025, 0.023, pink ? 0xffd5b2 : 0x94ddff, 5);
        for (let j = 0; j < 3; j++) leaf(u, h + 0.112, v, j * 2.09, 0.1, 0.028, 0.04, 0x9cc937);
      }
    }
    if (gfx === 59) {
      // Potion pickup in the cul-de-sac beneath the western ledge.
      const r = 0.235;
      let last;
      for (const [a, color] of [
        [-1.54, 0x958b84],
        [-1.08, 0xe1d7bf],
        [-0.6, 0xfff4dd],
        [-0.12, 0xfff4dd],
        [-0.105, 0x242638],
        [0.105, 0x242638],
        [0.12, 0xc82e25],
        [0.65, 0xf23423],
        [1.16, 0xff5d39],
        [1.54, 0xffac68],
      ]) {
        const ring = Array.from({ length: 16 }, (_, i) =>
          point(
            x + r * cos(a) * cos((i * tau) / 16),
            r * (1 + sin(a)),
            z + r * cos(a) * sin((i * tau) / 16),
            color,
          ),
        );
        if (last) belt(last, ring);
        else {
          const base = point(x, 0, z, 0x958b84);
          ring.forEach((q, i) => idx.push(base, q, ring[(i + 1) % 16]));
        }
        last = ring;
      }
      const top = point(x, 2 * r, z, 0xffac68);
      last.forEach((q, i) => idx.push(top, last[(i + 1) % 16], q));
      oval(x, r, z + r, 0.092, 0.092, 0.038, 0x232536, 10);
      oval(x, r, z + r + 0.022, 0.062, 0.062, 0.032, 0xfff9d8, 10);
      oval(x - 0.081, 0.356, z + 0.172, 0.038, 0.025, 0.02, 0xffdfbf);
    }
  }
  flush("102 • Orchard and pickup");

  // Each two-tile tree base owns one trunk. The northern overhangs on
  // walkable cells deliberately carry no trees. Lower the near edge to
  // keep the player visible in the narrow switchbacks.
  function forest(x, z) {
    return (
      x >= 0 &&
      z >= 0 &&
      x < map.width &&
      z < map.height &&
      map.solid(x, z) &&
      map.tile(x, z) >= 0x1d4 &&
      map.tile(x, z) <= 0x1e7
    );
  }
  for (let x = 0; x < map.width; x++) {
    for (let z = 0; z < map.height; z++) {
      // The two copses by Rick start on odd columns.
      if (!forest(x, z) || ![0x1d4, 0x1d6].includes(map.tile(x, z))) continue;
      const front = z > 0 && !forest(x, z - 1);
      const u = x + 0.5 + jitter(0.23),
        v = z + 0.5 + jitter(0.15);
      tree(u, v + (front ? 0.19 : 0), (front ? 0.73 : 1.04) + jitter(0.118));
      for (const [dx, dz] of [
        [0, -1],
        [0, 2],
        [-1, 0],
        [2, 0],
      ]) {
        if (forest(x + dx, z + dz) || x + dx < 0 || x + dx >= map.width || z + dz < 0 || z + dz >= map.height)
          continue;
        const a = x + 0.5 + (dx - 0.5) * 0.534,
          b = z + 0.5 + (dz - 0.5) * 0.534;
        for (let i = 0; i < 3; i++) {
          const X = a + (dx === 0 ? jitter(0.74) : jitter(0.12)),
            Z = b + (dx === 0 ? jitter(0.12) : jitter(0.74));
          const s = (0.23 + random() * 0.29) * (0.79 + 0.21 * cos(a * 1.31 + b * 0.74));
          if (i === 0 && random() < 0.39) boulder(X, Z, s * 0.78);
          else {
            oval(X, 0.063, Z, s * 0.81, s * 0.46, s * 0.77, pick([0x388349, 0x518f39, 0x75ae3c]), 7, i);
            spray(X, Z, s * 1.13, 0.082 + s * 0.19);
          }
        }
        if (random() < 0.42) {
          const hue = pick(x > 34 ? [0xffafaa, 0xffefcb] : [0xffab56, 0xffda73, 0xfff2bc]);
          for (let i = 0; i < 5; i++)
            flower(
              a + (dx === 0 ? jitter(0.57) : Math.sign(dx) * 0.31 + jitter(0.11)),
              b + (dx === 0 ? Math.sign(dz) * 0.31 + jitter(0.11) : jitter(0.57)),
              hue,
            );
        }
      }
      z++;
    }
    if (x % 10 === 9) flush("102 • Woodland " + x);
  }

  // Taller seed-bearing clumps break up the compiler's grass layer.
  // Include the partially hidden encounter tiles along the southern edge.
  for (let x = 0; x < map.width; x++) {
    for (let z = 0; z < map.height; z++) {
      if (![13, 0x1c6, 0x1c7].includes(map.tile(x, z))) continue;
      for (let i = 0; i < 7; i++) {
        const u = x + jitter(0.46),
          v = z + jitter(0.46),
          h = 0.28 + random() * 0.21;
        const a = random() * tau;
        for (let j = 0; j < 5; j++)
          leaf(
            u,
            0.005,
            v,
            a + j * 2.4,
            0.12 + random() * 0.15,
            0.047,
            h,
            pick([0x51a53b, 0x79bb32, 0x379750, 0x96c83e]),
            0.78 + random() * 0.53,
          );
        if (random() < 0.09) {
          oval(u, h * 0.56, v, 0.014, h * 0.64, 0.014, 0xa2c34b, 4);
          oval(u, h * 1.19, v, 0.028, 0.091, 0.028, 0xf7d56a, 5);
        }
      }
    }
    if (x % 10 === 9) flush("102 • Wild grass " + x);
  }

  // Worn edges catch loose chips in little groups, leaving the center
  // quiet. Keep these below ankle height even on the narrow side paths.
  for (const { points, radius } of lanes) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        dx = points[i][0] - x,
        dz = points[i][1] - z;
      const len = Math.hypot(dx, dz);
      for (let d = random(); d < len; d += 0.47 + random()) {
        const off = pick([-1, 1]) * radius * (0.87 + jitter(0.18));
        const u = x + (d * dx - off * dz) / len,
          v = z + (d * dz + off * dx) / len;
        if (map.solid(Math.round(u), Math.round(v))) continue;
        for (let j = 0; j < 3; j++) {
          const r = (0.088 + jitter(0.031)) / (1 + j * 0.63);
          oval(
            u + jitter(0.19),
            0.018,
            v + jitter(0.14),
            r,
            0.014 + r * 0.17,
            r * 0.71,
            pick([0xdeaa65, 0xf1ce84, 0xf8dc98, 0xc79854]),
            5,
            j,
          );
        }
      }
    }
  }
  flush("102 • Trail gravel");
}
