import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial } from "three";

const { sin, cos, abs, hypot, PI, min, max, floor, round } = Math;
const tau = PI * 2;
const sat = (v) => min(1, max(0, v));
const ramp = (t) => sat(t) ** 2 * (3 - 2 * sat(t));
const mix = (a, b, t) => new Color(a).lerp(new Color(b), sat(t));
const hash = (x, z) => {
  const n = sin(x * 132.37 + z * 71.53) * 47271.73;
  return n - floor(n);
};

// Brush splits indexed faces into five-tile cells. Share the rings of each
// outcrop and the grid of the surrounding reef through those cuts.
function patch(scene, name) {
  const xyz = [],
    rgb = [],
    indices = [];
  function point(x, y, z, tint) {
    const c = tint.isColor ? tint : new Color(tint);
    rgb.push(c.r, c.g, c.b);
    return xyz.push(x, y, z) / 3 - 1;
  }
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  const tri = (a, b, c) => indices.push(a, b, c);
  function join(a, b, closed = true) {
    for (let i = 0; i < a.length - (closed ? 0 : 1); i++) {
      const j = (i + 1) % a.length;
      quad(a[i], b[i], b[j], a[j]);
    }
  }
  function finish() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(xyz, 3));
    g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
    g.setIndex(indices);
    if (name === "Seabed") {
      g.computeVertexNormals();
      const n = g.attributes.normal,
        sums = new Map();
      const key = (i) => round(xyz[3 * i] * 6) + ":" + round(xyz[3 * i + 2] * 10);
      for (let i = 0; i < n.count; i++) {
        const k = key(i),
          a = sums.get(k) ?? [0, 0, 0];
        a[0] += n.getX(i);
        a[1] += n.getY(i);
        a[2] += n.getZ(i);
        sums.set(k, a);
      }
      for (let i = 0; i < n.count; i++) n.setXYZ(i, ...sums.get(key(i)));
      g.normalizeNormals();
    }
    const mesh = new Mesh(g, new MeshBasicMaterial({ vertexColors: true }));
    mesh.name = name;
    mesh.userData.fieldMaterial = 1;
    scene.add(mesh);
  }
  return { point, tri, quad, join, finish };
}

export function basin(reading, scene, beds, { vent, chamber, passage }) {
  const { width: w, height: h, cells, exits } = reading;
  const reef = patch(scene, "Reef"),
    sand = patch(scene, "Seabed");
  const { point, tri, quad, join } = reef;
  const cell = (x, z) => (x >= 0 && z >= 0 && x < w && z < h ? z * w + x : -1);
  const open = (x, z) => cell(x, z) >= 0 && beds[cell(x, z)] !== "reef";
  const code = (x, z) => cells[cell(x, z)]?.word & 1023;
  const anchors = [];
  for (let z = 0; z < h; z++)
    for (let x = 0; x < w; x++) {
      if (code(x, z) === 624) anchors.push({ x, z, seal: true });
    }
  for (const { x, z } of exits) anchors.push({ x, z, south: cells[cell(x, z)].behavior === 109 });

  const ink = 0x101333,
    blue = vent ? 0x442946 : 0x253664;
  const shale = vent ? 0x93505a : 0x595589,
    ochre = vent ? 0xff9665 : 0xe69c76;
  const lime = vent ? 0xffc681 : 0xffdc92;
  const water = (x, z) => 0.5 + 0.25 * sin(0.78 * x + 0.43 * z) + 0.25 * cos(1.12 * z - 0.37 * x);
  const dist = (x, z) => {
    let d = 4;
    for (let j = round(z) - 4; j <= round(z) + 4; j++)
      for (let i = round(x) - 4; i <= round(x) + 4; i++)
        if (open(i, j)) d = min(d, hypot(max(0, abs(i - x) - 0.5), max(0, abs(j - z) - 0.5)));
    return d;
  };
  // Broad bows of sand across the flow, with a short, steep lee side.
  const phase = (x, z) => 5.8 * z + 2.15 * sin(0.97 * x + 0.65 * z) + 0.61 * cos(1.7 * x - z);
  function bed(x, z) {
    const d = dist(x, z),
      light = water(x, z),
      ripple = phase(x, z);
    const bank = ramp((d + 0.05 + 0.095 * sin(3 * x + 2 * z)) / 0.72);
    const ledge =
      bank * (0.33 + 0.54 * light + 0.13 * sin(3.7 * x - 1.9 * z)) + ramp((d - 1) / 2) * (0.35 + light);
    let y = ledge - 0.085 + 0.023 * sin(ripple) + 0.029 * cos(1.3 * x + z);
    let c = mix(chamber ? 0x488599 : 0x429da7, 0xffe4a4, 0.26 + 0.56 * light + 0.11 * cos(ripple));
    c.lerp(new Color(blue), ramp((d + 0.23) / 0.66) * 0.89);
    c.lerp(mix(shale, ochre, 0.45 * light), bank * 0.68).lerp(new Color(ink), ramp((d - 1.2) / 2) * 0.87);
    for (const a of anchors) {
      const u = x - a.x,
        v = z - a.z;
      if (a.south) {
        const hole = ramp((1.29 - hypot(u, (v - 0.99) * 1.19)) / 0.49);
        y -= hole * (ledge + 2.02);
        c.lerp(new Color(0x080923), hole);
      } else {
        const wall = ramp((0.4 - v) / 0.65) * ramp((v + 2.2) / 1.1) * ramp((1.86 - abs(u)) / 0.68);
        y *= 1 - wall;
        c.lerp(new Color(ink), wall);
      }
    }
    // The submerged shelf rolls over before the sheer face begins.
    const fall = ramp((z - h + 1.45) / 0.92);
    y -= fall * (1.4 + 0.85 * cos(x * 1.63) + 0.29 * sin(4 * x));
    return [x, y, z, c.lerp(new Color(ink), 0.95 * fall)];
  }
  // Match normals across tile cuts, including the duplicate boundary
  // samples of adjacent open cells.
  const grid = new Map();
  function sample(i, j) {
    const k = j * (3 * w + 1) + i;
    if (!grid.has(k)) {
      const z = j / 5 - 0.5,
        x = i / 3 - 0.5 + (chamber ? 2.87 * ramp((i / 3 - w + 2) / 2) : 0);
      grid.set(k, { v: bed(x, z) });
    }
    return grid.get(k);
  }
  for (let z = 0; z < h; z++)
    for (let x = 0; x < w; x++) {
      const lane = open(x, z),
        mesh = lane ? sand : reef;
      // In the solid interior of the bank there is no ripple silhouette.
      // A coarse fan reuses every border sample of the adjoining fine cells.
      if (!lane && dist(x, z) > 1.6) {
        const center = point(...bed((sample(x * 3, 0).v[0] + sample(x * 3 + 3, 0).v[0]) / 2, z)),
          rim = [];
        function edge(i, j) {
          const a = sample(x * 3 + i, z * 5 + j);
          rim.push((a.id ??= point(...a.v)));
        }
        for (let i = 0; i < 3; i++) edge(i, 0);
        for (let j = 0; j < 5; j++) edge(3, j);
        for (let i = 3; i > 0; i--) edge(i, 5);
        for (let j = 5; j > 0; j--) edge(0, j);
        rim.forEach((p, i) => tri(p, center, rim[(i + 1) % rim.length]));
        continue;
      }
      let last;
      for (let j = 0; j <= 5; j++) {
        const row = [];
        for (let i = 0; i <= 3; i++) {
          const a = sample(x * 3 + i, z * 5 + j);
          row.push(lane ? sand.point(...a.v) : (a.id ??= point(...a.v)));
        }
        if (last) mesh.join(last, row, false);
        last = row;
      }
    }

  // The outer bank rises out of sight on the far side of the canyon.
  // Flute it in the same direction as the larger shoulders below.
  if (chamber) {
    for (const edge of [0, 3 * w]) {
      let last;
      for (let j = 0; j <= 5 * h; j++) {
        const [x, y, z, c] = sample(edge, j).v;
        const row = [point(x, y, z, c)];
        for (let k = 1; k <= 3; k++) {
          const flute = 0.5 + 0.25 * cos(2 * z + k) + 0.25 * sin(3 * z);
          row.push(point(x + (edge ? -1 : 1) * (0.24 + 0.58 * flute), y + k * 3.8, z, mix(ink, blue, flute)));
        }
        if (last) edge ? join(row, last, false) : join(last, row, false);
        last = row;
      }
    }
  }

  // The last lip breaks away into a blue ravine. Keep the two cliff faces
  // in the outermost cells, including the folds below the playable shelf.
  for (const north of [false, true]) {
    let last;
    const levels = north ? [0, 0.65, 1.25, 2.6, 4.7, 8, 12] : [0, 0.36, 0.6, 1.6, 2, 3.8, 6, 9];
    for (const depth of levels) {
      const ring = [];
      for (let i = 0; i <= w * 3; i++) {
        const [x, y, z, c] = sample(i, north ? 0 : h * 5).v;
        const flute = 0.5 + 0.3 * cos(2.8 * x + 0.23 * depth) + 0.2 * sin(5 * x - depth * 0.12);
        const dy = north ? depth : -depth;
        const tint = mix(ink, 0x38579b, flute).lerp(new Color(north ? 0x256080 : 0x09203e), ramp(depth / 9));
        if (!north && depth < 3)
          tint.lerp(new Color(shale), flute * (depth === 0.6 || depth === 2 ? 0.63 : 0.18));
        ring.push(
          point(
            x,
            y + dy,
            (north ? 1 : -1) * ramp(depth * 0.88) * (north ? 0.06 + 0.7 * flute : 1.39 + 0.87 * flute) + z,
            depth ? tint : c,
          ),
        );
      }
      if (last) north ? join(ring, last, false) : join(last, ring, false);
      last = ring;
    }
  }

  // Beyond the drop the trench broadens into long banks of blue silt.
  // Keep the distant slope coarse, with most of its detail at the break.
  let previous;
  for (const run of [-4.8, -4, 8.66]) {
    const row = [];
    for (let i = 0; i <= 2 * w; i++) {
      const x = i / 2 - 0.5 + (chamber ? 2.87 * ramp((i / 2 - w + 2) / 2) : 0),
        z = h + run;
      const swell = water(x, z),
        crease = 0.53 * sin(2.41 * x + 0.7 * run);
      const y = -6.4 + 0.06 * run + 1.53 * swell + crease;
      const c = mix(0x09152e, 0x283d6a, swell * 0.72 + 0.19 * crease);
      row.push(point(x, y, z, c));
    }
    if (previous) join(previous, row, false);
    previous = row;
  }

  // Windward noses, undercut bellies and a warm mineral layer. The same
  // angular clefts travel up the courses, displaced by the bedding tilt.
  function shelf(x, y, z, w, d, h, seed, far = false) {
    w = min(w, (x + 0.45) * 0.69);
    if (z < reading.height) d = min(d, (reading.height - 0.51 - z) * 0.78, (z + 0.49) * 0.78);
    const n = far ? 8 : h < 0.58 ? 7 : 11,
      tilt = 0.18 * sin(seed * 23),
      sweep = 0.18 * cos(seed * 54);
    const light = water(x, z),
      tint = mix(shale, ochre, 0.16 + 0.63 * light);
    const rows = far
      ? [
          [0, 0.83, ink],
          [0.68, 1, blue],
          [0.92, 0.87, shale],
          [1, 0.53, tint],
        ]
      : h < 0.58
        ? [
            [0, 0.81, ink],
            [0.58, 1, shale],
            [0.83, 0.92, tint],
            [1, 0.61, mix(tint, lime, 0.34)],
          ]
        : [
            [0, 0.79, ink],
            [0.32, 0.94, blue],
            [0.41, 0.92, tint],
            [0.46, 0.82, blue],
            [0.6, 0.91, shale],
            [0.77, 1, tint],
            [0.83, 1.01, mix(tint, lime, 0.69)],
            [0.94, 0.89, tint],
            [1, 0.57, mix(tint, lime, 0.45)],
          ];
    let last;
    for (const [level, radius, color] of rows) {
      const ring = [];
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n + seed,
          notch = hash(i, seed);
        const r = radius * (0.91 + 0.18 * notch + 0.078 * sin(3 * a + level * 2) + 0.053 * cos(a * 5));
        const u = r * cos(a),
          v = r * sin(a);
        const lift = level * min(1, 1.9 / h) * (0.092 * sin(2 * a + seed) + 0.06 * notch) * radius;
        const tint = mix(color, ink, far ? 0.5 : 0.04).multiplyScalar(0.53 + 0.67 * notch);
        if (y < -1) tint.lerp(new Color(0x112551), ramp((-y - h * 0.35) / 8));
        ring.push(point(x + w * (u + sweep * level + tilt * v), y + h * (level + lift), z + d * v, tint));
      }
      if (last) join(last, ring);
      last = ring;
    }
    const tip = point(
      x + w * sweep,
      y + h * 1.04,
      z,
      y + h < -1 ? 0x525684 : mix(tint, far ? ink : lime, far ? 0.69 : 0.27),
    );
    last.forEach((p, i) => tri(p, tip, last[(i + 1) % n]));
  }

  // Green > blue > red is the native diveBend material selection. Folded
  // midribs stay attached at the root, tips trail the prevailing current.
  function kelp(x, y, z, size, seed) {
    for (let k = 0; k < (size < 0.68 ? 4 : 7); k++) {
      const a = k * 2.4 + seed,
        len = size * (0.46 + 0.69 * hash(k, seed)),
        drift = cos(a) * 0.57;
      let last;
      for (let j = 0; j <= 7; j++) {
        const t = j / 7,
          bend = sin(t * 6 + seed * 9 + 0.45 * k);
        const u = x + len * (drift * t + 0.21 * t * t + 0.115 * t * bend),
          v = z + len * 0.44 * sin(a) * t;
        const width = (0.006 + 0.064 * sin(PI * t) ** 0.65) * size * (1 + 0.22 * bend);
        const c = mix(0x063b39, k % 3 ? 0x48db91 : 0x91eead, t ** 1.3);
        const reach = z > h ? 1 : min(1, (h - 0.51 - z) / (0.66 * size));
        const row = [-1, 0, 1].map((s) =>
          point(
            u + s * width,
            y + len * t * (1 - 0.26 * t * abs(drift)) + 0.025 * s * bend,
            z + (v - z + width * (s * bend + (s ? 0 : 0.58))) * reach,
            c.clone().multiplyScalar((s < 0 ? 0.59 : s ? 1 : 1.18) * (y < -1 ? 0.26 : 1)),
          ),
        );
        if (last) join(row, last, false);
        last = row;
      }
    }
  }

  // A fan of bifurcating sea rods. The smaller branches lighten towards
  // the exposed tips, and occupy different planes through the crown.
  function coral(x, y, z, size, seed) {
    function branch(x, y, z, a, len, r, depth) {
      const u = x + sin(a) * len,
        v = z + 0.24 * len * cos(7 * a + seed),
        b = y + cos(a) * len;
      const tint = [0xffc17d, 0xff613a, 0xec2451][depth];
      const row = (x, y, z, r, c) =>
        Array.from({ length: 4 }, (_, j) => {
          const t = (tau * j) / 4;
          return point(
            x + r * cos(t) * cos(a),
            y - r * cos(t) * sin(a),
            z + r * sin(t),
            new Color(c).multiplyScalar(y < -1 ? 0.49 : 1.78),
          );
        });
      const tip = row(u, b, v, r * 0.77, tint);
      join(row(x, y, z, r, depth === 2 ? 0x591b43 : mix(tint, 0x902251, 0.46)), tip);
      if (depth)
        for (const k of [-1, 1]) {
          const next = 0.73 * a + k * (0.28 + 0.44 * hash(x + k, y));
          branch(u, b, v, next, len * (0.55 + 0.39 * hash(y, k + z)), r * 0.74, depth - 1);
        }
      else {
        const end = point(u + r * sin(a), b + r * cos(a), v, 0xffe5b3);
        tip.forEach((p, i) => tri(p, end, tip[(i + 1) % tip.length]));
      }
    }
    for (const k of [-1, 0, 1])
      branch(x, y, z, k * 0.89 + 0.15 * sin(seed), size * (k ? 0.33 : 0.43), size * 0.075, 2);
  }

  function cups(x, y, z, size, seed) {
    for (let k = 0; k < 4; k++) {
      let last;
      const a = 2.4 * k + seed,
        r = size * (0.066 + 0.065 * hash(seed, k)),
        len = r * (2 + hash(k, seed) * 2.4);
      for (const [t, w, c] of [
        [0, 0.74, 0x892349],
        [0.86, 1, 0xff7742],
        [1, 0.84, 0xffdf79],
        [0.93, 0.57, 0xffae4a],
        [0.52, 0.41, 0x561742],
      ]) {
        const row = Array.from({ length: 6 }, (_, i) =>
          point(
            x + r * w * cos((tau * i) / 6) + (0.1 + t * 0.16) * size * cos(a),
            y + len * t,
            z + r * w * sin((tau * i) / 6) + (0.1 + t * 0.16) * size * sin(a),
            c,
          ),
        );
        if (last) join(last, row);
        last = row;
      }
    }
  }

  function star(x, y, z, r, seed) {
    const center = point(x, y + 0.34 * r, z, 0xffdb8e);
    const ring = Array.from({ length: 10 }, (_, i) => {
      const t = seed + (tau * i) / 10,
        d = r * (i % 2 ? 0.36 : 1);
      return point(x + d * cos(t), y + (i % 2 ? 0.09 : 0) * r, z + d * sin(t), i % 2 ? 0xd53d27 : 0xff9b42);
    });
    ring.forEach((p, i) => tri(p, center, ring[(i + 1) % 10]));
  }

  // Dark spurs recede down the chasm. Break up the silhouette with
  // smaller ledges, remnant colonies and long streamers near the light.
  for (let x = 1; x < w - 1; x += 1.12 + hash(x, h)) {
    const s = hash(x, w),
      v = h - 1.22;
    const gap = anchors.some((a) => a.south && abs(a.x - x) < 1.64);
    if (gap) continue;
    const crest = 0.25 + s * 0.77,
      fall = 3 + 6 * hash(w, x);
    shelf(x, -fall, v, 1 + s, 0.55, fall - 0.84, s, true);
    shelf(x, -1.68, v, 0.75 + 0.36 * s, 0.52, 1.68 + crest, s + 0.3);
    shelf(x, -2.8, v + 0.12, 1.12, 0.44, 2.45 + s, s + 0.5);
    shelf(x + 0.37, -4.8, v + 0.21, 0.7, 0.31, 2.62 - s, s + 0.1);
    if (s > 0.37) {
      kelp(x, crest - 0.32, v, 0.85 + 0.68 * s, s);
      coral(x + 0.28, crest - 0.27, v + 0.14, 0.87, s);
    } else cups(x, crest - 0.24, v, 0.88, s);
    if (s > 0.24) kelp(x + 0.49, -2.7 - s, v + 0.22, 1.08, s + 0.7);
    if (s < 0.7) {
      shelf(x - 0.31, -8.4, v + 0.14, 0.83 + s, 0.43, 3.3 + 1.9 * s, s + 0.43);
      kelp(x - 0.32, -5.4 + 1.9 * s, v, 1.31, s + 0.6);
    }
  }

  for (let x = 1; x < w - 1; x += 1.14 + hash(x, w)) {
    const s = hash(h, x),
      v = h + 0.18 + 2.12 * hash(x, h);
    if (s < 0.31) continue;
    shelf(x, -6.86, v, 1.04 + s * 0.52, 0.93, 2.97 + s * 1.31, s);
    shelf(x - 0.47, -6.5, v + 0.73, 0.84, 0.58, 2.13 + s, s + 0.62);
    kelp(x, -3.94 + s * 1.31, v, 0.94 + 0.61 * s, s + 0.7);
    if (s > 0.64) coral(x - 0.47, -4.29 + s, v + 0.85, 1.22, s);
  }

  // Shell corals grow in overlapping scalloped plates along the ledge.
  function plates(x, y, z, r, seed) {
    for (let k = 0; k < 5; k++) {
      const a = seed + 2.4 * k,
        w = r * (0.37 + 0.66 * hash(k, seed));
      const u = x + 0.7 * r * cos(a),
        v = z + 0.59 * r * sin(a),
        b = y + 0.06 + k * r * 0.12;
      const tip = point(u, b - 0.26 * r, v, 0x9c2244);
      let last;
      for (const [scale, hue] of [
        [0.67, 0xf95032],
        [0.89, 0xff983d],
        [1, 0xffda92],
      ]) {
        const row = Array.from({ length: 11 }, (_, i) => {
          const t = (tau * i) / 11 + a,
            d = w * scale * (0.92 + 0.09 * cos(3 * t + seed) + 0.04 * sin(5 * t));
          return point(
            u + d * cos(t),
            b + d * (0.25 + 0.09 * cos(t * 3)),
            v + 0.82 * d * sin(t),
            new Color(hue).multiplyScalar(1.24),
          );
        });
        if (last) join(row, last);
        else row.forEach((p, i) => tri(p, tip, row[(i + 1) % 11]));
        last = row;
      }
    }
  }

  // Short pairs of tapering drift lines on the bowed sand.
  function drift(x, z, len) {
    for (const offset of [0, 0.14]) {
      let last;
      for (let k = 0; k <= 14; k++) {
        const t = k / 14,
          u = x + len * (t - 0.5) * (offset ? 0.66 : 1);
        const v = z + offset + 0.15 * sin(u * 1.76 + 0.4 * z) - 0.13 * (t - 0.5);
        const tone = bed(u, v)[3],
          r = 0.002 + 0.047 * sin(PI * t);
        const row = [-1, 0, 1].map((j) =>
          point(
            u,
            bed(u, v + r * j)[1] + (j ? 0.005 : 0.016),
            v + r * j,
            j ? tone : mix(tone, 0xffefb2, 0.57),
          ),
        );
        if (last) join(row, last, false);
        last = row;
      }
    }
  }

  // Tie the gardens to the exposed shoulders. Larger colonies collect
  // on alternating headlands, with a skirt of broken shell in the sand.
  for (let z = 0; z < h; z++)
    for (let x = 0; x < w; x++) {
      const seed = hash(x, z + w),
        s = hash(z + 7, x),
        d = dist(x, z);
      if (anchors.some((a) => hypot(x - a.x, z - a.z) < (a.south ? 1.66 : 1.86))) continue;
      if (open(x, z)) {
        if (beds[cell(x, z)] === "opening") continue;
        const side = [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ].find(([i, j]) => !open(x + i, z + j));
        if (!side && (seed < 0.19 || (passage && s < 0.65)))
          drift(x + 0.2 * s, z + 0.28 * (s - 0.5), 1.6 + s);
        if (side && seed < 0.86) {
          for (let k = 0; k < 7; k++) {
            const u = x + side[0] * 0.18 + 0.91 * (hash(k, seed) - 0.5),
              v = z + side[1] * 0.18 + 0.76 * (hash(s, k) - 0.5);
            const y = bed(u, v)[1],
              r = 0.031 + 0.103 * hash(u, v);
            const tip = point(u, y + r * 0.57, v, mix(lime, ochre, s));
            const rim = Array.from({ length: 5 }, (_, i) =>
              point(u + r * cos((i * tau) / 5), y - 0.023, v + 0.69 * r * sin((i * tau) / 5), shale),
            );
            rim.forEach((p, i) => tri(p, tip, rim[(i + 1) % 5]));
          }
          if (s < 0.13) {
            const u = x + 0.45 * (s - seed),
              v = z + 0.5 * (seed - 0.5);
            star(u, bed(u, v)[1] + 0.027, v, 0.15 + 0.085 * seed, seed * 7);
          }
        }
        continue;
      }
      if (x < 1 || z < 1 || (z === h - 1 && !open(x, z - 1)) || x > w - 2 || d > 3.2) continue;
      const front = open(x, z - 1),
        near = d < 0.98,
        fan = code(x, z) === 540 || (passage && code(x, z) === 538 && water(x, z) < 0.08);
      if (!near && seed < 0.63 && !fan) continue;
      const u = x + 0.18 * (seed - 0.5),
        v = min(h - 1.22, z + 0.22 * (s - 0.5));
      const size = near ? 0.68 + 0.49 * s : 0.9 + 0.65 * seed;
      const rise = front ? 0.38 + 0.19 * s : near ? 0.79 + 0.85 * seed : 1.1 + 1.46 * s;
      const base = bed(u, v)[1] - 0.39;
      shelf(u, base, v, size * (near ? 0.75 : 1), size * (front ? 0.46 : 0.69), rise, seed, d > 2.1);
      if (d > 2.1) continue;
      const y = base + rise * 0.97;
      if (near && seed > 0.24) {
        const side = open(x - 1, z) ? -1 : open(x + 1, z) ? 1 : 0;
        const a = u + side * 0.47,
          b = v + (side ? 0.26 : front ? -0.36 : 0.42);
        shelf(a, -0.12, b, 0.32 + 0.26 * s, 0.28 + 0.15 * seed, 0.27 + 0.28 * s, seed + 0.7);
        if (seed > 0.58) cups(a, 0.12 + 0.2 * s, b, 0.59 + 0.37 * seed, s);
      }
      if (fan || (!front && seed > 0.73)) {
        coral(u, y, v + 0.12, (fan ? 0.93 : 0.62) + 0.57 * s, seed);
        if (fan) coral(u + 0.31, y, v + 0.22, 0.53, s);
      }
      if (!front && (s > 0.44 || fan)) kelp(u - 0.18, y - 0.07, v - 0.09, 0.74 + seed * 1.15, s);
      else if (!front && s < 0.25) plates(u, y, v + 0.18, 0.32 + 0.12 * seed, s);
      else if (near && s < 0.3) cups(u, y, v, front ? 0.64 : 1, seed);
      else if (near) kelp(u, y, v, front ? 0.36 : 0.67, s);
    }

  // Matching voussoirs follow the descending well and the standing arch
  // at its other end. A sunken sill on the well leaves the near side open.
  for (const { x, z, south, seal } of anchors) {
    const span = seal ? 1.09 : 0.87;
    const origin = south ? z + 0.63 : z + 0.32;
    const local = (u, v, d, c) =>
      south ? point(x + u, d, origin - v, c) : point(x + u, 0.81 + v, origin + d, c);
    function course(a, b, inner, outer, depth, tint) {
      let last;
      for (const [angle, wear] of [
        [a, 0.048],
        [a + 0.036, 0],
        [b - 0.036, 0],
        [b, 0.048],
      ]) {
        const row = [
          [inner, -0.48, blue],
          [inner, depth - 0.08, shale],
          [inner + 0.046, depth - 0.02, ochre],
          [inner + 0.082, depth, lime],
          [outer - 0.06, depth, tint],
          [outer, depth - 0.08, tint],
          [outer, -0.48, blue],
        ].map(([r, d, c]) => local(r * sin(angle), r * cos(angle), d - wear, c));
        if (last) join(last, row, false);
        if (angle === a || angle === b) {
          const center = local(
            (inner + outer) * 0.5 * sin(angle),
            (inner + outer) * 0.5 * cos(angle),
            -0.08,
            blue,
          );
          const cap = angle === a ? row : row.slice().reverse();
          cap.forEach((p, i) => tri(p, center, cap[(i + 1) % cap.length]));
        }
        last = row;
      }
    }
    for (let k = -5; k <= 5; k++) {
      const step = PI / 11,
        r = hash(k, z);
      course(
        (k - 0.5) * step,
        (k + 0.5) * step,
        span - 0.21,
        span + 0.17 + 0.055 * r + (k ? 0 : 0.14),
        0.26 + 0.086 * r + (k ? 0 : 0.08),
        mix(ochre, lime, r * 0.73),
      );
    }
    if (south) {
      // Descending masonry, with the low end lost in the throat.
      let last;
      for (let j = 0; j < 5; j++) {
        const r = span - 0.2 - 0.064 * j;
        const row = Array.from({ length: 23 }, (_, i) => {
          const a = PI * (i / 22 - 0.5);
          return local(r * sin(a), r * cos(a), 0.04 - 0.19 * j, mix(shale, ink, j / 3));
        });
        if (last) join(row, last, false);
        last = row;
      }
    } else {
      // A recessed dark throat or a sealed, salt-stained face. The arch
      // itself stands entirely behind the swimmer on the approach.
      const center = local(0, 0, -0.18, seal ? 0x946358 : 0x050624);
      const rim = [];
      for (let i = 0; i <= 16; i++) {
        const a = PI * (i / 16 - 0.5);
        rim.push(local(span * sin(a), span * cos(a), -0.19, ink));
      }
      rim.push(local(span, -1, -0.19, ink), local(-span, -1, -0.19, ink));
      rim.forEach((p, i) => tri(p, center, rim[(i + 1) % rim.length]));
      for (const side of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const v = -0.93 + 0.31 * j,
            r = span + (j === 1 ? -0.02 : 0.05);
          const row = (t) =>
            [
              [r - 0.26, -0.46, ink],
              [r - 0.26, 0.22, shale],
              [r - 0.2, 0.3, ochre],
              [r + 0.17, 0.3, lime],
              [r + 0.24, 0.22, ochre],
              [r + 0.24, -0.46, shale],
            ].map(([u, d, c]) => local(side * u, v + t, d - 0.065 * abs(t - 0.15) * 6, c));
          const a = row(0),
            b = row(0.15),
            c = row(0.31);
          if (side < 0) {
            join(a, b, false);
            join(b, c, false);
          } else {
            join(c, b, false);
            join(b, a, false);
          }
        }
      }
      if (seal) {
        // Fluted fossil in the stone, with a raised whorl and worn ribs.
        let last;
        for (let i = 0; i <= 54; i++) {
          const t = i / 54,
            a = t * PI * 3.7,
            r = 0.055 + 0.58 * t * t;
          const ridge = i % 2 ? 0.87 : 1;
          const row = [
            [-r * 0.39, -0.177, blue],
            [-r * 0.14, 0.06 * ridge, mix(ochre, lime, i % 2)],
            [0, 0.13 * ridge, lime],
            [r * 0.19, 0.04 * ridge, ochre],
            [r * 0.28, -0.17, shale],
          ].map(([w, d, c]) => local((r + w) * sin(a), (r + w) * cos(a) - 0.03, d, c));
          if (last) join(last, row, false);
          last = row;
        }
      }
    }
    // Shallow courses emerge from the silt on the approach. Follow the
    // same axis through the masonry at either end of the passage.
    for (let i = 0; i < 3; i++) {
      const v = z + (south ? -1 : 1) * ((south ? 0.54 : 0.37) + i * 0.18);
      const y = 0.047 - 0.04 * i;
      const width = span - 0.077 + i * 0.043;
      let last;
      for (const [j, dy, c] of [
        [-0.102, -0.19, blue],
        [-0.078, 0, ochre],
        [0.061, 0, shale],
        [0.103, -0.19, blue],
      ]) {
        const row = Array.from({ length: 6 }, (_, k) => {
          const t = k / 5;
          return point(
            x + width * (2 * t - 1),
            y + dy - 0.065 * cos(t * tau),
            v + j + 0.055 * sin(PI * t),
            mix(c, ink, 0.12 + 0.22 * hash(k, i)),
          );
        });
        if (last) join(last, row, false);
        last = row;
      }
    }
    if (!south) {
      shelf(x, 1.58, z - 0.49, 1.58, 0.68, 0.77, hash(x, z));
      if (seal) {
        shelf(x + 0.25, 1.64, z - 1.32, 1.1, 0.79, 1.38, hash(z, x));
        kelp(x + 0.61, 2.91, z - 1.34, 1.26, hash(z, x));
        cups(x - 0.06, 2.89, z - 1.19, 0.84, hash(x, z));
      }
      plates(x - 0.35, 2.24, z - 0.33, 0.36, hash(z, x));
      coral(x + 0.48, 2.3, z - 0.35, 0.94, hash(x, z));
    }
    for (const side of [-1, 1]) {
      const u = x + side * (span + 0.63);
      shelf(u, -0.28, z, 0.73, 0.72, south ? 0.92 : 2.14, hash(u, z));
      kelp(u, south ? 0.48 : 1.56, z, side > 0 ? 1.39 : 0.83, hash(z, u));
      if (side < 0) plates(u + side * 0.18, south ? 0.51 : 1.63, z + 0.24, 0.34, hash(u, z));
      else cups(u + side * 0.18, south ? 0.53 : 1.63, z + 0.24, 0.84, hash(u, z));
    }
  }
  sand.finish();
  reef.finish();
}
