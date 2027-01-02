// Sky Pillar • The wind clock
// The two staircases share their event table across the layout swap.
export const name = "Sky Pillar · 2F";
export const indoor = true;
export const actors = {};

export default function skyPillar({ T, root, map, random }) {
  const { abs, cos, sin, PI, hypot, min, max, floor, round, exp } = Math;
  const tau = 2 * PI,
    range = (a, b) => a + (b - a) * random();
  const pick = (list) => list[floor(random() * list.length)];
  const clamp = (t) => max(0, min(1, t));
  const ink = 0x17213e,
    dusk = 0x344263,
    lapis = 0x405679;
  const pine = 0x104754,
    jade = 0x19837a,
    glaze = 0x49ba98,
    foam = 0x96e2bc;
  const bronze = 0x8b4a35,
    ochre = 0xd58a3b,
    gold = 0xffc65c,
    light = 0xffefac;
  const pigments = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const shade = (c, v) => paint(c).clone().multiplyScalar(v);
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), clamp(t));
  const sun = shade(0xffdc76, 2.3),
    neon = shade(0x66ffed, 2.1);

  // Shared normals on turned profiles, split normals at masonry joints.
  // Finish each architectural group separately for the field frustum.
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: T.DoubleSide });
  const xyz = [],
    rgb = [],
    indices = [];
  function vertex(x, y, z, c, k = 1) {
    const p = paint(c);
    rgb.push(k * p.r, k * p.g, k * p.b);
    return xyz.push(x, y, z) / 3 - 1;
  }
  function finish(label) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const m = new T.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    m.name = label;
    root.add(m);
    xyz.length = rgb.length = indices.length = 0;
  }
  function quad(a, b, c, d) {
    indices.push(a, b, d, b, c, d);
  }
  function face(a, b, c, d, color, end = color) {
    quad(vertex(...a, color), vertex(...b, color), vertex(...c, end), vertex(...d, end));
  }
  function join(lo, hi, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(lo + i, hi + i, hi + j, lo + j);
    }
  }
  function lid(ring, n, center) {
    for (let i = 0; i < n; i++) indices.push(center, ring + ((i + 1) % n), ring + i);
  }
  // A profile can also face south to make a boss or horizontal bearing.
  function turn(x, y, z, rows, n = 12, front = false, cap = true) {
    const put = (u, h, v, c, k) =>
      front ? vertex(x + u, y - v, z + h, c, k) : vertex(x + u, y + h, z + v, c, k);
    let prev;
    for (const [h, r, c] of rows) {
      const start = xyz.length / 3;
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) * tau) / n,
          s = cos(a + 0.78);
        put(r * cos(a), h, r * sin(a), c, 0.88 + 0.15 * s + 0.31 * max(0, s) ** 12);
      }
      if (prev !== undefined) join(prev, start, n);
      prev = start;
    }
    const [h, , c] = rows.at(-1);
    if (cap) lid(prev, n, put(0, h, 0, c, 0.96));
  }
  function slab(x, y, z, w, h, d, c, cut = 0.08, bevel = 0.032) {
    const b = min(bevel, h * 0.39, w * 0.18, d * 0.18);
    function rim(height, inset, k) {
      const i = xyz.length / 3,
        u = w * 0.5 - inset,
        v = d * 0.5 - inset;
      const f = min(cut, u * 0.75, v * 0.75);
      for (const [a, t] of [
        [u, -v + f],
        [u, v - f],
        [u - f, v],
        [-u + f, v],
        [-u, v - f],
        [-u, -v + f],
        [-u + f, -v],
        [u - f, -v],
      ])
        vertex(x + a, height, z + t, c, k);
      return i;
    }
    const base = rim(y, 0, 0.46),
      shoulder = rim(y + h - b, 0, 0.94),
      top = rim(y + h, b, 1.24);
    join(base, shoulder, 8);
    join(shoulder, top, 8);
    lid(top, 8, vertex(x, y + h, z, c, 1));
  }
  // Curved rods, cords and the hoops of the suspended instrument.
  function rod(points, r, c, n = 6, closed = false) {
    const path = points.map((p) => new T.Vector3(...p));
    const a = new T.Vector3(),
      b = new T.Vector3(),
      axis = new T.Vector3();
    const start = xyz.length / 3,
      count = path.length;
    path.forEach((p, i) => {
      const next = path[i + 1] || (closed ? path[0] : p);
      const last = path[i - 1] || (closed ? path.at(-1) : p);
      axis.subVectors(next, last).normalize();
      if (!i) a.set(0, 1, 0);
      if (abs(axis.dot(a)) > 0.97) a.set(1, 0, 0);
      b.crossVectors(a, axis).normalize();
      a.crossVectors(axis, b).normalize();
      for (let j = 0; j < n; j++) {
        const f = (tau * j) / n,
          u = r * cos(f),
          v = r * sin(f);
        vertex(
          p.x + a.x * u + b.x * v,
          p.y + a.y * u + b.y * v,
          p.z + a.z * u + b.z * v,
          c,
          0.89 + 0.26 * cos(f),
        );
      }
      if (i) join(start + (i - 1) * n, start + i * n, n);
    });
    if (closed) join(start + (count - 1) * n, start, n);
  }
  // Raised, folded lozenges. The long axis runs from the root to the tip.
  function blade(base, tip, width, ridge, c, highlight, t = 0.48) {
    const mid = base.map((v, i) => v + (tip[i] - v) * t);
    const left = mid.map((v, i) => v - width[i]),
      right = mid.map((v, i) => v + width[i]);
    const high = mid.map((v, i) => v + ridge[i]);
    const a = vertex(...base, c, 0.57),
      b = vertex(...left, c),
      d = vertex(...right, c, 0.75);
    const f = vertex(...tip, highlight),
      o = vertex(...high, highlight);
    indices.push(a, d, o, d, f, o, f, b, o, b, a, o);
  }
  function gem(x, y, z, w, h, c, glow) {
    blade([x, y - h, z], [x, y + h, z], [w, 0, 0], [0, 0, w * 0.65], c, glow);
  }

  const { width, height, firstVisit } = map;
  const cx = (width - 1) / 2,
    gates = [...map.warps].sort((a, b) => a.x - b.x);
  const cells = [],
    well = [],
    rubble = [];
  const open = (x, z) => x >= 0 && x < width && z >= 0 && z < height && !map.solid(x, z);
  const fragile = (id) => id === 0x236 || id === 0x237;
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const id = map.tile(x, z),
        cell = { x, z, id };
      if (map.solid(x, z)) {
        if ([0x238, 0x239, 0x23a, 0x240, 0x241, 0x242, 0x249, 0x24d, 0x24a].includes(id)) well.push(cell);
        if ([0x20f, 0x217, 0x21f].includes(id)) rubble.push(cell);
      } else cells.push(cell);
    }
  const west = min(...well.map((p) => p.x)) - 0.5,
    east = max(...well.map((p) => p.x)) + 0.5;
  const north = min(...well.map((p) => p.z)) - 0.5,
    south = max(...well.map((p) => p.z)) + 0.5;
  const cz = (north + south) / 2;
  const safe = (u, v) => open(round(u), round(v)) && !fragile(map.tile(round(u), round(v)));

  // Soft mineral blooms across adjacent stones, contact darkening at rubble,
  // and an old blue shadow along the foot of the north wall (0x235).
  function limestone(x, z) {
    const r = hypot(x - cx, z - cz);
    const cloud =
      0.46 + 0.19 * sin(x * 1.2 + z * 0.73) + 0.16 * cos(z * 1.9 - x * 0.31) + 0.11 * sin(4 * x + 3 * z);
    let c = mix(0x58a69b, 0xefdba2, cloud);
    c = mix(c, 0x336f72, 0.79 * clamp((abs(x - cx) - 5.68) * 0.94) + 0.47 * clamp((r - 7) * 1.6));
    c = mix(c, 0x54826e, 0.73 * clamp(z - 12.47));
    c = mix(c, 0x3d5c74, 0.78 * clamp(2.92 - z));
    const edge = max(abs(x - cx) - 3, abs(z - cz) - 3);
    c = mix(c, 0x348480, 0.53 * exp(-edge * edge * 3.5));
    let contact = 0;
    for (const p of rubble) contact = max(contact, 1.35 - hypot(x - p.x, z - p.z) * 1.45);
    return mix(c, 0x233d47, contact);
  }
  // Disturb shared corners, pinning all edges along the well, perimeter,
  // rubble, steps and fracture cells to their exact cartridge boundaries.
  function corner(x, z) {
    for (const i of [-0.5, 0.5])
      for (const j of [-0.5, 0.5]) if (!safe(x + i, z + j) || map.tile(x + i, z + j) !== 0x234) return [x, z];
    return [x + 0.185 * sin(57 * x + 23 * z), z + 0.11 * cos(4 * x + 39 * z)];
  }
  // Staggered, hand-cut flags. End a course at any changed floor type
  // so a live trapdoor always has a full, completely level tile to itself.
  function flag(x, z, w, back) {
    const l = x - 0.5,
      r = l + w,
      a = z - 0.5,
      b = z + 0.5;
    const shift = range(-0.115, 0.115),
      k = range(0.91, 1.08);
    const loop = [];
    const corners = [corner(r, a), corner(r, b), corner(l, b), corner(l, a)];
    if (w === 2) {
      corners.splice(2, 0, corner(l + 1, b));
      corners.push(corner(l + 1, a));
    }
    const count = corners.length;
    for (let i = 0; i < count; i++) {
      const [u, v] = corners[i],
        cut = range(0.022, 0.12);
      if (w === 2 && (i === 2 || i === 5)) {
        loop.push([u, v]);
        continue;
      }
      for (const j of [(i + count - 1) % count, (i + 1) % count]) {
        const dx = corners[j][0] - u,
          dz = corners[j][1] - v;
        const d = cut / hypot(dx, dz);
        loop.push([u + dx * d, v + dz * d]);
      }
    }
    const mid = vertex(l + w * 0.5 + shift, 0, z + shift, limestone(l + w * 0.5, z), k * 1.07);
    for (const [inset, y, lightness] of [
      [0.005, -0.032, 0.47],
      [0.024, 0, 0.98],
    ]) {
      for (const [u, v] of loop) {
        const px = u + (u < l + w * 0.5 ? inset : -inset),
          pz = v + (v < z ? inset : -inset);
        vertex(px, y, pz, limestone(px, pz), k * lightness * (back ? 0.89 : 1) * range(0.87, 1.14));
      }
    }
    join(mid + 1, mid + 1 + loop.length, loop.length);
    lid(mid + 1 + loop.length, loop.length, mid);
    face([l, -0.034, a], [l, -0.034, b], [r, -0.034, b], [r, -0.034, a], 0x58726c);
  }
  function bed(x, z) {
    // Only a violet slate colour change here. Reserve all moving rims
    // and fractures for IceGym above this coplanar surface.
    const tone = mix(0x524d73, 0x897a99, 0.48 + 0.31 * sin(z * 3.7 + x));
    const o = vertex(x + 0.113 * sin(z * 6 + x), 0, z - 0.09, tone, 0.87);
    const n = 12;
    for (const [r, c] of [
      [0.5, 0x39364f],
      [0.47, 0xbcadbd],
      [0.428, tone],
      [0.237, tone],
    ]) {
      for (let i = 0; i < n; i++) {
        const a = ((i - 1.5) * tau) / n,
          u = cos(a),
          v = sin(a);
        const s = sin(14 * i + 21 * x + 18 * z + 23 * r),
          k = (r / max(abs(u), abs(v))) * (r < 0.44 ? 1 + s * 0.05 : 1);
        vertex(x + u * k, 0, z + v * k, c, 0.99 + (r < 0.47 ? 0.19 : 0.11) * s - 0.13 * v);
      }
    }
    for (let i = 0; i < 3; i++) join(o + 1 + n * i, o + 1 + n * (i + 1), n);
    lid(o + 1 + 3 * n, n, o);
  }
  const paved = new Set();
  for (const { x, z, id } of [...cells, ...rubble]) {
    if (fragile(id)) {
      bed(x, z);
      continue;
    }
    if (paved.has(x + width * z)) continue;
    const pair =
      (id === 0x234 || id === 0x235) &&
      x + 1 < width &&
      map.tile(x + 1, z) === id &&
      open(x + 1, z) &&
      random() < 0.62;
    if (pair) paved.add(x + 1 + width * z);
    flag(x, z, pair ? 2 : 1, id === 0x235 || id === 0x217);
  }

  // Flush remnants of the great compass. Clip the gilded sweep to the
  // safe runs on the return trip without touching the moving tiles.
  function inlay(r, w, y, c) {
    const count = 224;
    let last;
    for (let i = 0; i <= count; i++) {
      const a = (tau * i) / count,
        u = cos(a),
        v = sin(a);
      const x = cx + r * u,
        z = cz + r * v;
      if (
        ![r - w, r + w].every((s) => safe(cx + s * u, cz + s * v)) ||
        !safe(x + 0.048 * u, z + 0.048 * v) ||
        !safe(x - 0.048 * u, z - 0.048 * v)
      ) {
        last = undefined;
        continue;
      }
      const p = vertex(x - w * u, y, z - w * v, c, 0.95 + 0.12 * cos(a * 11));
      vertex(x + w * u, y, z + w * v, c, 1.06);
      if (last !== undefined) quad(last, p, p + 1, last + 1);
      last = p;
    }
  }
  inlay(4.78, 0.125, 0.004, 0x256565);
  inlay(4.78, 0.038, 0.008, 0xe7b65d);
  inlay(4.99, 0.023, 0.005, 0x538477);
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32,
      u = cos(a),
      v = sin(a),
      major = i % 4 === 0;
    const x = cx + 4.78 * u,
      z = cz + 4.78 * v,
      h = major ? 0.47 : 0.21,
      w = major ? 0.23 : 0.098;
    if (![1, -1].every((s) => safe(x + s * h, z + h) && safe(x + s * h, z - h)) || !safe(x, z)) continue;
    function kite(l, b, y, c) {
      face(
        [x - l * u, y, z - l * v],
        [x - b * v, y, z + b * u],
        [x + l * u, y, z + l * v],
        [x + b * v, y, z - b * u],
        c,
      );
    }
    kite(h, w, 0.012, pine);
    kite(0.81 * h, 0.74 * w, 0.016, gold);
    if (major) kite(0.6 * h, 0.5 * w, 0.02, jade);
  }
  finish("Celadon flags and compass inlay");

  // Wind-blown tufts rooted in the masonry. Fold leaves along a pale
  // midrib and turn the tips of the hanging ones out towards the light.
  function tuft(x, y, z, s, flowers = false) {
    const n = 7;
    for (let j = 0; j < n; j++) {
      const a = j * 2.4 + range(-0.28, 0.28),
        u = cos(a),
        v = sin(a);
      const r = range(0.54, 1.08) * s,
        w = range(0.13, 0.28) * s;
      const h = s * range(0.55, 1.02) * (1.23 - (0.47 * r) / s);
      blade(
        [x, y, z],
        [x + r * u, y + h, z + r * v],
        [-v * w, 0, u * w],
        [0, s * 0.29, 0],
        pick([0x194f4c, 0x297551, 0x52954b]),
        pick([0x9ed248, 0xaddb69, 0x6ac477, 0xe0e762]),
      );
    }
    if (flowers)
      for (let i = 0; i < 3; i++) {
        const a = (i * tau) / 3,
          u = x + cos(a) * s * 0.42,
          v = z + sin(a) * s * 0.42;
        const h = s * range(0.72, 1.08);
        turn(
          u,
          y + h,
          v,
          [
            [-0.22 * s, 0.055 * s, 0xcf452f],
            [0.02 * s, 0.22 * s, 0xff773b],
            [0.12 * s, 0.12 * s, gold],
          ],
          5,
        );
      }
  }
  function vine(x, y, z, length, scale = 1) {
    const line = [],
      n = Math.ceil(length / 0.14),
      bow = range(-0.32, 0.32);
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        u = x + bow * t + 0.062 * sin(7 * t),
        v = z + 0.06 * cos(t * 9);
      const h = y - t * length;
      line.push([u, h, v]);
      const s = scale * (1 - t * 0.54),
        k = j % 2 === 0 ? 1 : -1;
      blade(
        [u, h, v],
        [u + k * 0.22 * s, h - 0.33 * s, v + 0.105 * s],
        [-0.12 * s, -k * 0.08 * s, 0],
        [0, 0, 0.09 * s],
        pick([pine, 0x257358, 0x499557]),
        pick([0x6fc963, 0x99c947, 0x64bb8d]),
        0.34,
      );
    }
    rod(line, 0.017 * scale, 0x395b38, 4);
  }
  // Cushions of moss and little star-shaped blooms on the coping.
  function garden(x, y, z, s, flowering) {
    for (let i = 0; i < 7; i++) {
      const a = i * 2.41,
        d = s * (i / 7) ** 0.55;
      const u = x + d * cos(a),
        v = z + 0.67 * d * sin(a),
        r = s * range(0.24, 0.53);
      turn(
        u,
        y,
        v,
        [
          [-0.046, r * 0.92, pine],
          [0.04, r, 0x438051],
          [r * 0.63, r * 0.59, pick([0x90b640, 0x669c43, 0x66b769])],
        ],
        6,
      );
    }
    tuft(x + 0.29 * s, y + s * 0.19, z, s * 0.98);
    tuft(x - 0.53 * s, y + s * 0.16, z + 0.1 * s, s * 0.64);
    if (flowering)
      for (let i = 0; i < 4; i++) {
        const u = x + cos(i * 2.21) * s * 0.72,
          v = z + sin(i * 2.21) * s * 0.51,
          h = y + s * (i * 0.07 + 0.31);
        const r = s * range(0.177, 0.3),
          petal = i === 0 ? light : 0xff694a;
        for (let j = 0; j < 5; j++) {
          const a = (j * tau) / 5 + i,
            dx = r * cos(a),
            dz = r * sin(a);
          blade(
            [u, h, v],
            [u + dx, h + 0.44 * r, v + dz],
            [-0.49 * dz, 0, 0.49 * dx],
            [0, r * 0.2, 0],
            0xf67b29,
            petal,
            0.66,
          );
        }
        turn(
          u,
          h,
          v,
          [
            [0, r * 0.35, ochre],
            [0.43 * r, r * 0.277, sun],
          ],
          5,
        );
      }
  }

  // Broken basalt. Split the shoulders at each hewn face, keep the
  // weathered bevel continuous. Scatter lighter flakes at the root.
  function rock(x, z, r, h, base) {
    const n = r < 0.11 ? 5 : 7,
      a = range(0, tau),
      lean = range(-0.3, 0.3);
    const ring = Array.from({ length: n }, (_, i) => {
      const b = a + ((i + range(-0.16, 0.16)) * tau) / n,
        d = range(0.81, 1.03) * r;
      const u = d * cos(b),
        v = d * sin(b);
      const t = range(0.52, 0.74) + 0.09 * cos(b),
        m = 0.9 + 0.14 * cos(b + a) + 0.096 * sin(b);
      return [
        [x + u, -0.026, z + v],
        [x + u * 0.83 + lean * r * t, h * t, z + v * 0.87 - 0.093 * r],
        [x + u * 0.62 + lean * r, h * m, z + v * 0.58 - 0.12 * r],
      ];
    });
    const color = mix(base, lapis, random() * 0.65);
    for (let i = 0; i < n; i++) {
      const [p, q, u] = ring[i],
        [v, w, t] = ring[(i + 1) % n];
      const k = range(0.65, 1.12);
      face(v, p, q, w, ink, shade(color, k));
      if (r < 0.3) {
        face(w, q, u, t, shade(color, k), shade(0x9bb8ac, k));
        continue;
      }
      // A pale rind shears away along an oblique seam. Both adjoining
      // faces take the same sample at each corner, even at the split.
      const seam = (a, b, f) => {
        const cut = 0.49 + 0.24 * sin(13 * b[0] + 7 * b[2]) + f;
        return a.map((v, j) => v + cut * (b[j] - v));
      };
      const l = seam(q, u, 0),
        m = seam(w, t, 0);
      const L = seam(q, u, 0.109),
        M = seam(w, t, 0.109);
      face(w, q, l, m, shade(color, k), shade(0x385575, k));
      face(m, l, L, M, shade(0x537785, k), shade(0xc5c598, k));
      face(M, L, u, t, shade(0x709d92, k), shade(0xccdbbc, k));
    }
    const lidStart = xyz.length / 3;
    for (const [, , u] of ring) vertex(...u, 0xadc8b8, range(0.76, 1.08));
    lid(lidStart, n, vertex(x + lean * r, h * 0.98, z - 0.12 * r, 0x8eafa9));
  }
  for (const { x, z, id } of rubble) {
    const big = id === 0x20f,
      flip = random() < 0.5 ? 1 : -1;
    slab(x, -0.028, z, 0.93, 0.055, 0.89, 0x334d50, 0.26, 0.018);
    rock(x + 0.11 * flip, z - 0.11, big ? 0.361 : 0.318, big ? 0.84 : range(0.53, 0.72), 0x495378);
    rock(x - 0.235 * flip, z + 0.09, 0.235, range(0.29, 0.53), 0x344d65);
    rock(x + 0.2 * flip, z + 0.25, 0.196, range(0.23, 0.36), 0x45616c);
    for (let j = 0; j < 5; j++) {
      const u = range(-0.32, 0.32);
      rock(x + u, z + range(0.29, 0.416), range(0.049, 0.091), range(0.076, 0.14), 0x59677a);
    }
    tuft(x - 0.27 * flip, 0.061, z - 0.19, 0.207, id === 0x217 || random() < 0.23);
    tuft(x - 0.05, 0.067, z + 0.288, 0.187);
    tuft(x + 0.319 * flip, 0.054, z + 0.043, 0.129);
  }
  // Ochre and pale mineral flecks collect between the paving stones.
  for (const { x, z, id } of cells) {
    if (fragile(id) || z < 2) continue;
    const dx = range(-0.26, 0.26),
      dz = range(-0.32, 0.32);
    for (let i = 0; i < 7; i++) {
      const u = x + dx + range(-0.133, 0.133),
        v = z + dz + range(-0.117, 0.117);
      const r = range(0.016, 0.076),
        c = mix(limestone(u, v), i % 3 ? pine : light, range(0.13, 0.41));
      if (abs(hypot(u - cx, v - cz) - 4.85) < 0.24) continue;
      face(
        [u - r, 0.006, v],
        [u - r * 0.53, 0.006, v + r * 0.42],
        [u + r, 0.006, v - r * 0.16],
        [u + r * 0.26, 0.006, v - r * 0.69],
        c,
      );
    }
    if (random() < 0.28 && (x === 0 || x === width - 1 || z === 2 || z === height - 1)) {
      for (let i = 0; i < 3; i++) {
        const u = x + range(-0.32, 0.32),
          v = z + range(-0.32, 0.32);
        const a = range(0, tau),
          dx = cos(a) * 0.101,
          dz = sin(a) * 0.101;
        blade(
          [u - dx, 0.008, v - dz],
          [u + dx, 0.011, v + dz],
          [-0.41 * dz, 0, 0.41 * dx],
          [0, 0.011, 0],
          pick([ochre, 0x9b963e, 0x68854b]),
          pick([gold, 0xc1cc56, light]),
        );
      }
    }
  }
  finish("Scree, fern and windfall");

  // Fluted malachite piers. Alternate recessed blue channels and flutes
  // that widen into the lotus collar, with thin spun gold between drums.
  function column(x, z, y, h, r, broken = false) {
    const top = y + h;
    const course = (rows) =>
      turn(
        x,
        0,
        z,
        rows.map(([d, u, c]) => [d, r * u, c]),
        12,
      );
    slab(x, y - 0.12, z, 2.58 * r, 0.34, 2.58 * r, pine, 0.16, 0.065);
    course([
      [y + 0.17, 1.26, ink],
      [y + 0.26, 1.26, dusk],
      [y + 0.32, 1.2, glaze],
      [y + 0.35, 1.15, bronze],
      [y + 0.42, 1.15, gold],
      [y + 0.47, 1.03, light],
      [y + 0.49, 1.05, pine],
      [y + 0.65, 0.89, jade],
    ]);
    const n = 24,
      shoulder = broken ? top - 0.22 : top - 0.68;
    let prev;
    for (const [height, d, c] of [
      [y + 0.59, 0.88, pine],
      [y + 0.91, 0.96, glaze],
      [shoulder - 0.19, 0.8, 0x328e88],
      [shoulder, 0.86, broken ? foam : pine],
    ]) {
      const i = xyz.length / 3;
      for (let j = 0; j < n; j++) {
        const a = (j * tau) / n,
          u = cos(a),
          v = sin(a),
          flute = j % 3 === 0;
        const offset = broken && height > y + 0.91 ? r * (0.28 * u - 0.18 * v + 0.17 * sin(j * 1.2)) : 0;
        const radius = r * d * (flute ? 0.82 : 1);
        vertex(x + u * radius, height + offset, z + v * radius, flute ? pine : c, 0.9 + 0.22 * cos(a + 0.8));
      }
      if (prev !== undefined) join(prev, i, n);
      prev = i;
    }
    if (broken) {
      lid(prev, n, vertex(x, top - 0.32, z, 0x538e7b));
      tuft(x, top - 0.28, z, r * 0.75, true);
      return;
    }
    course([
      [shoulder - 0.09, 0.92, bronze],
      [shoulder - 0.03, 0.94, gold],
      [shoulder, 0.9, pine],
      [top - 0.38, 1.19, glaze],
      [top - 0.32, 1.22, foam],
      [top - 0.27, 1.24, bronze],
      [top - 0.19, 1.27, gold],
      [top - 0.14, 1.22, light],
      [top - 0.11, 1.26, pine],
      [top, 1.18, jade],
      [top + 0.035, 0.99, glaze],
    ]);
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4,
        u = cos(a),
        v = sin(a);
      blade(
        [x + 0.83 * r * u, top - 1.11, z + 0.83 * r * v],
        [x + 1.26 * r * u, top - 0.36, z + 1.26 * r * v],
        [r * 0.32 * v, 0, -r * 0.32 * u],
        [0.16 * r * u, 0, 0.16 * r * v],
        jade,
        j % 2 ? foam : gold,
        0.7,
      );
    }
    gem(x, y + 0.83, z + 0.91 * r, 0.27 * r, 0.34, gold, light);
    gem(x, y + 0.85, z + 1.05 * r, 0.135 * r, 0.21, bronze, 0x56e0c5);
  }

  // Cut right down through the centre of the tower. All four sides
  // recede towards the same indigo vanishing point below the wind clock.
  const corners = [
    [west, north],
    [east, north],
    [east, south],
    [west, south],
  ];
  face([west, -7, north], [west, -7, south], [east, -7, south], [east, -7, north], 0x10102f);
  // The lower drum should remain visible between the cables even from
  // the south edge. Its reflected light fades into the dark below.
  const drum = [
    [-6.96, 2.66, ink],
    [-5.85, 2.77, 0x19395b],
    [-5.13, 2.79, 0x287477],
    [-5.04, 2.74, 0x6eb0a4],
    [-4.97, 2.72, 0x254555],
    [-4.91, 2.69, 0x629385],
    [-4.84, 2.67, 0x9fc3a3],
    [-4.8, 2.74, 0xb1814c],
    [-4.78, 3.12, ink],
  ];
  for (let i = 0; i < drum.length; i++) {
    const [h, r, c] = drum[i],
      start = xyz.length / 3;
    for (let j = 0; j < 48; j++) {
      const a = (j * tau) / 48;
      vertex(cx + cos(a) * r, h, cz + sin(a) * r, c, 0.69 - 0.25 * sin(a));
    }
    if (i) join(start, start - 48, 48);
  }
  for (let i = 0; i < 4; i++) {
    const [x, z] = corners[i],
      [x1, z1] = corners[(i + 1) % 4];
    const u = Math.sign(x1 - x),
      v = Math.sign(z1 - z),
      span = hypot(x1 - x, z1 - z);
    const pt = (s, h, t) => [x + s * u - t * v, h, z + s * v + t * u];
    const layers = [
      [-7, 0, ink],
      [-4.9, 0, 0x1a3159],
      [-3.3, 0, 0x295a77],
      [-2.85, 0.15, 0x447684],
      [-2.75, 0.16, 0xa77d4b],
      [-2.6, 0.025, ink],
      [-1.08, 0.025, 0x2e656e],
      [-0.89, 0.155, jade],
      [-0.8, 0.17, ochre],
      [-0.72, 0.15, pine],
      [-0.29, 0, 0x328783],
      [-0.24, 0.1, bronze],
      [-0.17, 0.12, gold],
      [-0.125, 0.1, ink],
      [-0.048, 0.19, jade],
      [0.058, 0.19, glaze],
      [0.088, 0.14, foam],
      [0.088, 0.055, 0x96c995],
      [0.042, 0, pine],
      [-0.055, 0, ink],
    ];
    for (let j = 1; j < layers.length; j++) {
      const [h, d, c] = layers[j - 1],
        [h1, d1, c1] = layers[j];
      // Carve five flutes behind the descending leaves. The narrow
      // shoulders catch the green sky light and fade into cobalt below.
      if (h === -2.6) {
        for (let bay = 1; bay < span; bay++) {
          let last;
          for (const offset of [-0.5, -0.43, -0.36, 0, 0.36, 0.43, 0.5]) {
            const s = bay + offset,
              rib = abs(offset) === 0.43;
            const crest = 0.5 + 0.5 * cos(s * 2.7 + i);
            const top = mix(0x144564, 0x63ccbc, rib ? 0.44 + 0.36 * crest : 0.05);
            const start = xyz.length / 3;
            vertex(...pt(s, h, d), 0x121634);
            vertex(...pt(s, -1.62 - 0.43 * abs(offset), rib ? 0.086 : d), rib ? 0x326287 : 0x182c51);
            vertex(...pt(s, h1, d1), top);
            if (last !== undefined) {
              quad(last, start, start + 1, last + 1);
              quad(last + 1, start + 1, start + 2, last + 2);
            }
            last = start;
          }
        }
        for (const a of [0, span - 0.5])
          face(pt(a, h, d), pt(a + 0.5, h, d), pt(a + 0.5, h1, d1), pt(a, h1, d1), ink, 0x144564);
      } else face(pt(0, h, d), pt(span, h, d), pt(span, h1, d1), pt(0, h1, d1), c, c1);
    }
    for (let j = 1; j < span; j++) {
      const s = j % 2 ? 0.6 : 1;
      blade(
        pt(j, -0.88, 0.12),
        pt(j, -0.96 - s * 1.48, 0.12),
        [-u * 0.23, 0, -v * 0.23],
        [-v * 0.1, 0, u * 0.1],
        0x155567,
        j === 3 ? light : foam,
        0.33,
      );
      const glint = j === 3 ? sun : glaze;
      blade(
        pt(j, -0.86, 0.14),
        pt(j, -1.58, 0.149),
        [-u * 0.074, 0, -v * 0.074],
        [-v * 0.066, 0, u * 0.066],
        ochre,
        glint,
        0.47,
      );
      if (j % 2 === 0) rod([pt(j, -1, 0.2), pt(j, -1.94, 0.2)], 0.036, ochre, 5);
    }
    const [px, , pz] = pt(0.46, 0, 0.46);
    column(px, pz, -5.23, 5.41, 0.34);
    turn(
      px,
      0.18,
      pz,
      [
        [0, 0.31, pine],
        [0.06, 0.28, gold],
        [0.1, 0.24, foam],
        [0.14, 0.16, glaze],
      ],
      10,
    );
    tuft(px, 0.295, pz, 0.29, i === 1 || i === 3);
    for (const distance of [0.81, 1.08, 4.96]) {
      const [u, , v] = pt(distance, 0, 0.235);
      tuft(u, 0.055, v, 0.17);
      if (i !== 2) vine(u, 0.12, v, range(0.61, 1.53), 0.84);
    }
    const [gx, , gz] = pt(1.04, 0, 0.355);
    garden(gx, 0.038, gz, 0.223, i % 2 === 0);
    for (const distance of [1.72, 4.28]) {
      const [u, , v] = pt(distance, 0, 0.12);
      turn(
        u,
        0.081,
        v,
        [
          [-0.014, 0.085, bronze],
          [0.024, 0.087, gold],
          [0.055, 0.045, light],
        ],
        6,
      );
    }
  }
  // Two inclined brass hoops turn about a faceted star. Cables feed
  // into the four corner bearings and stay well below the walk.
  const axleY = -1.78,
    axleZ = cz - 0.38;
  function orbit(t, r, tilt, yaw) {
    const u = r * cos(t),
      v = r * sin(t);
    return [
      cx + u * cos(yaw) - v * cos(tilt) * sin(yaw),
      axleY + v * sin(tilt),
      axleZ + u * sin(yaw) + v * cos(tilt) * cos(yaw),
    ];
  }
  function hoop(radius, tilt, yaw, thickness, c) {
    rod(
      Array.from({ length: 56 }, (_, j) => orbit((tau * j) / 56, radius, tilt, yaw)),
      thickness,
      c,
      7,
      true,
    );
  }
  hoop(1.94, -0.18, 0, 0.092, ochre);
  hoop(2.02, -0.18, 0, 0.035, gold);
  hoop(1.84, -0.18, 0, 0.029, light);
  hoop(1.52, 0.68, -0.73, 0.058, 0xe2a044);
  hoop(1.57, 0.68, -0.73, 0.019, light);
  hoop(1.35, -0.72, 0.83, 0.044, gold);
  for (let j = 0; j < 32; j++) {
    const a = (j * tau) / 32,
      major = j % 4 === 0;
    const [x, y, z] = orbit(a, 1.94, -0.18, 0);
    if (j % 8 === 4) {
      const u = Math.sign(cos(a)),
        v = Math.sign(sin(a));
      rod(
        [
          [x, y, z],
          [cx + 1.96 * u, y + 0.27, cz + 1.97 * v],
          [cx + 2.54 * u, -0.37, cz + 2.54 * v],
        ],
        0.035,
        gold,
      );
      turn(
        x,
        y,
        z,
        [
          [-0.14, 0.08, bronze],
          [0, 0.18, gold],
          [0.084, 0.115, foam],
          [0.16, 0.054, neon],
        ],
        8,
      );
    } else {
      const w = major ? 0.145 : 0.044;
      blade(
        orbit(a, 2.076, -0.18, 0),
        orbit(a, major ? 1.48 : 1.75, -0.18, 0),
        [sin(a) * w, 0, -cos(a) * w],
        [0, 0.12, 0],
        ochre,
        major ? light : gold,
      );
    }
  }
  const spindle = [
    [-1.43, 0.022, bronze],
    [-0.74, 0.18, ochre],
    [-0.65, 0.31, gold],
    [-0.54, 0.27, pine],
    [-0.39, 0.44, jade],
    [-0.07, 0.61, glaze],
    [0.055, 0.63, foam],
    [0.12, 0.66, ochre],
    [0.205, 0.66, gold],
    [0.24, 0.56, light],
    [0.31, 0.55, jade],
    [0.46, 0.46, 0x00c9bd],
    [0.65, 0.31, neon],
    [0.68, 0.326, gold],
    [0.73, 0.283, light],
    [0.76, 0.234, pine],
    [0.83, 0.216, 0x0ecdbc],
    [1.22, 0.012, neon],
  ];
  turn(cx, axleY, axleZ, spindle, 8);
  for (let j = 0; j < 8; j++) {
    const a = (tau * j) / 8,
      u = cos(a),
      v = sin(a),
      r = j % 2 === 0 ? 1.33 : 0.92;
    blade(
      [cx + 0.49 * u, axleY + 0.17, axleZ + 0.49 * v],
      [cx + u * r, axleY - 0.1, axleZ + v * r],
      [-v * 0.186, 0, u * 0.186],
      [0, 0.21, 0],
      jade,
      light,
      0.29,
    );
    blade(
      [cx + 0.58 * u, axleY + 0.25, axleZ + 0.58 * v],
      [cx + 0.25 * u, axleY + 0.72, axleZ + 0.25 * v],
      [v * 0.078, 0, -u * 0.078],
      [0.096 * u, 0.03, 0.096 * v],
      ochre,
      light,
      0.29,
    );
  }
  for (let i = 0; i < 64; i++) {
    const r = range(0.011, 0.033);
    gem(
      range(west + 0.4, east - 0.4),
      range(-4.35, -0.36),
      range(north + 0.32, south - 0.32),
      r,
      r * 1.78,
      i % 3 ? glaze : gold,
      i % 3 ? neon : sun,
    );
  }
  finish("Wind clock • descending colonnade");

  // North gallery. Build the voussoirs around the aperture, leaving
  // the entire warp tile as a landing. Only the treads BEYOND it change Y.
  function portal({ x, z, to }) {
    const up = to === "24.81",
      focus = up ? sun : neon;
    const front = z + 0.28,
      edge = z - 0.5;
    for (let i = 0; i < 8; i++) {
      const h = (i + 1) * (up ? 0.15 : -0.15);
      const color = up ? mix(0xcab382, light, i * 0.09) : mix(0x8cb2b8, ink, i * 0.15);
      slab(x, h - 0.245, edge - 0.15 - i * 0.295, 1.96, 0.245, 0.304, color, 0.025, 0.022);
      slab(
        x,
        h - 0.047,
        edge - (up ? 0.023 : 0.217) - i * 0.295,
        1.77,
        0.055,
        0.054,
        up ? gold : 0x99c0c7,
        0.012,
        0.009,
      );
    }
    face([x - 1, -1.38, edge], [x + 1, -1.38, edge], [x + 1, -0.036, edge], [x - 1, -0.036, edge], ink, dusk);
    face(
      [x - 1, -1.3, z - 2.84],
      [x + 1, -1.3, z - 2.84],
      [x + 1, 1.66, z - 2.84],
      [x - 1, 1.66, z - 2.84],
      up ? light : ink,
      up ? sun : 0x30406b,
    );
    for (const s of [-1, 1]) {
      slab(x + s * 0.736, -0.124, z, 0.47, 0.124, 1.03, lapis, 0.022);
      slab(x + s * 1.125, -1.45, z - 1.38, 0.48, 3.26, 3.28, pine);
      column(x + s * 1.13, z - 0.015, -0.04, 1.94, 0.38);
      tuft(x + s * 1.44, 0.035, z + 0.32, 0.168, s === 1);
      const rail = x + s * 0.76;
      rod(
        [
          [rail, 0.024, front],
          [rail, 0.024, z - 0.32],
          [rail, up ? 0.236 : 0.057, edge],
          [rail, up ? 1.41 : -1.13, z - 2.82],
        ],
        0.043,
        gold,
      );
    }
    const count = 18;
    function arch(a, r, d) {
      return [x + r * cos(a), 1.61 + r * (sin(a) + 0.12 * (1 - abs(cos(a))) ** 3), front + d];
    }
    for (let i = 0; i < count; i++) {
      const a = (PI * i) / count,
        b = (PI * (i + 1)) / count;
      const crown = i === 8 || i === 9,
        k = crown ? 0.072 : 0;
      const color = crown ? ochre : mix(0x217277, glaze, 0.26 + 0.12 * (i % 3));
      const section = [
        [0.865, -3.31, ink],
        [0.865, -0.012, pine],
        [0.89, 0.039, gold],
        [0.95, 0.05, light],
        [0.977, -0.01, ink],
        [1, -0.006, color],
        [1.04, 0.084 + k, color],
        [1.226, 0.084 + k, color],
        [1.26, 0.019 + k, foam],
        [1.284, -0.018, bronze],
        [1.32, 0.016, gold],
        [1.36, -0.04, light],
        [1.36, -0.15, bronze],
        [1.31, -0.18, pine],
        [1.31, -3.31, jade],
        [0.865, -3.31, ink],
      ];
      for (let j = 1; j < section.length; j++) {
        const [r, v, c] = section[j - 1],
          [r1, v1, c1] = section[j];
        face(arch(a, r, v), arch(a, r1, v1), arch(b, r1, v1), arch(b, r, v), c, c1);
      }
      if (i > 0) rod([arch(a, 1.025, 0.086 + k), arch(a, 1.246, 0.086 + k)], 0.012, pine, 4);
      for (let j = 0; j < 6; j++) {
        const d = -0.167 - j * 0.524;
        const tint = mix(jade, pine, 0.33 + 0.31 * cos(i * 5 - j * 1.8));
        face(
          arch(a, 1.38, d),
          arch(a, 1.32, d - 0.521),
          arch(b, 1.32, d - 0.521),
          arch(b, 1.38, d),
          glaze,
          tint,
        );
        face(arch(a, 1.31, d), arch(a, 1.38, d), arch(b, 1.38, d), arch(b, 1.31, d), pine, tint);
      }
    }
    rod(
      [
        [x, 3.138, front - 0.21],
        [x, 3.17, z - 2.77],
        [x, 3.36, z - 3.04],
      ],
      0.075,
      gold,
      8,
    );
    turn(
      x,
      3.054,
      z - 2.748,
      [
        [0, 0.291, pine],
        [0.116, 0.276, glaze],
        [0.203, 0.219, gold],
        [0.224, 0.137, bronze],
        [0.41, 0.141, focus],
        [0.66, 0.015, light],
      ],
      8,
    );
    for (const s of [-1, 1]) {
      const u = x + s * 0.93;
      rod(
        [
          [u, 2.67, front - 0.17],
          [u, 2.635, z - 2.99],
        ],
        0.064,
        glaze,
      );
      vine(x + s * 1.17, 2.32, front + 0.09, s < 0 ? 0.92 : 0.54, 0.8);
    }
    // Inlaid stair nosings repeat the direction even at close range.
    for (const d of [-0.13, 0.13]) {
      const v = z + 0.08 + d,
        a = up ? -1 : 1;
      for (const s of [-1, 1]) {
        const p = x + s * 0.32;
        const l = v - 0.105 * a,
          t = v + 0.084 * a;
        const line = [
          [x, 0.012, t],
          [p, 0.012, l],
          [p, 0.012, l + 0.094],
          [x, 0.012, t + 0.094],
        ];
        face(...(s > 0 ? line.reverse() : line), up ? gold : 0xb4ffea);
      }
    }
    const h = 2.94;
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.41,
        u = sin(a),
        v = cos(a),
        r = i === 0 ? 0.78 : 0.6 - 0.05 * abs(i);
      blade(
        [x + 0.13 * u, h + 0.13 * v, front],
        [x + r * u, h + r * v, front],
        [0.095 * v, -0.095 * u, 0],
        [0, 0, 0.085],
        bronze,
        gold,
      );
    }
    turn(
      x,
      h,
      front,
      [
        [0, 0.32, pine],
        [0.164, 0.316, bronze],
        [0.199, 0.29, gold],
        [0.208, 0.24, light],
        [0.215, 0.213, ink],
        [0.23, 0.188, up ? ochre : jade],
        [0.3, 0.125, focus],
      ],
      14,
      true,
    );
    finish(up ? "Sun stair • 3F" : "Evening stair • 1F");
  }

  // Ribbed hanging lamps, enamel caps and a red silk drop.
  function lantern(x, y, z, s) {
    const rows = [
      [-0.76, 0.014, 0xe6452a],
      [-0.5, 0.059, 0xfa6033],
      [-0.47, 0.05, gold],
      [-0.39, 0.039, bronze],
      [-0.34, 0.16, ochre],
      [-0.29, 0.18, light],
      [-0.24, 0.2, 0xff802c],
      [-0.05, 0.255, sun],
      [0.145, 0.244, sun],
      [0.24, 0.166, 0xff9735],
      [0.265, 0.244, gold],
      [0.305, 0.25, pine],
      [0.405, 0.108, glaze],
      [0.475, 0.048, gold],
    ];
    turn(
      x,
      y,
      z,
      rows.map(([h, r, c]) => [s * h, s * r, c]),
      8,
    );
    for (let j = 0; j < 4; j++) {
      const a = (j * PI) / 2 + 0.42;
      rod(
        [
          [-0.29, 0.18],
          [-0.04, 0.25],
          [0.128, 0.246],
          [0.263, 0.165],
        ].map(([h, r]) => [x + cos(a) * r * s, y + h * s, z + sin(a) * r * s]),
        s * 0.015,
        ochre,
        4,
      );
    }
  }
  const [left, right] = gates;
  for (const [a, b] of [
    [-1.22, left.x - 0.89],
    [left.x + 0.89, right.x - 0.89],
    [right.x + 0.89, width + 0.22],
  ]) {
    const x = (a + b) * 0.5,
      w = b - a;
    slab(x, -3, 0.27, w, 5.51, 1.47, 0x264064, 0.13);
    slab(x, -0.23, 1.21, w + 0.06, 0.218, 0.65, ink);
    slab(x, -0.13, 0.89, w + 0.06, 0.39, 0.56, pine);
    slab(x, 0.21, 1.04, w, 0.094, 0.33, ochre, 0.04);
    for (let j = 0; j < 3; j++) {
      const r = w / (j === 1 ? 4 : 5);
      for (let k = 0; k < round(w / r); k++)
        slab(
          a + r * (k + 0.5),
          0.31 + j * 0.585,
          0.98,
          r - 0.012,
          0.579,
          0.2,
          mix(0x256567, 0x55a189, random() * 0.53),
          0.033,
          0.021,
        );
    }
    slab(x, 2.06, 0.99, w, 0.12, 0.34, ink);
    slab(x, 2.17, 0.96, w, 0.092, 0.46, gold);
    slab(x, 2.24, 0.56, w + 0.17, 0.294, 1.63, pine);
    slab(x, 2.52, 0.56, w + 0.18, 0.132, 1.72, glaze);
    const n = Math.ceil(w / 0.34);
    for (let j = 0; j < n; j++) {
      const u = a + ((j + 0.5) * w) / n;
      rod(
        [
          [u, 2.58, 1.433],
          [u, 2.79, 0.44],
          [u, 2.72, -0.25],
        ],
        0.103,
        j % 2 ? jade : 0x257571,
        7,
      );
    }
    slab(x, 2.73, 0.35, w + 0.25, 0.139, 0.23, ochre);
    for (const s of [-1, 1]) garden(x + s * w * 0.254, 2.646, 1.076, 0.303, s === 1);
  }
  for (const x of [0.22, 5, 8, 12.78]) {
    rod(
      [
        [x, 2.33, 1.09],
        [x, 2.29, 1.378],
        [x, 1.826, 1.378],
      ],
      0.031,
      bronze,
    );
    lantern(x, 1.45, 1.378, 0.84);
    garden(x, 0.235, 1.172, 0.291, true);
    vine(x - 0.21, 2.63, 1.407, range(0.65, 1.33), 0.84);
  }
  // Cloisonné wings frame the central solar seal.
  for (const s of [-1, 1])
    for (let j = 0; j < 4; j++) {
      const y = 1.57 - j * 0.212,
        dx = 1.33 - j * 0.16;
      blade(
        [cx + s * 0.34, y - 0.13, 1.118],
        [cx + s * dx, y + 0.37, 1.125],
        [s * 0.08, -0.13, 0],
        [0, 0, 0.097],
        j % 2 ? jade : ochre,
        j % 2 ? foam : gold,
      );
    }
  turn(
    cx,
    1.27,
    1.108,
    [
      [0, 0.63, pine],
      [0.13, 0.612, bronze],
      [0.17, 0.571, gold],
      [0.182, 0.493, light],
      [0.186, 0.456, pine],
      [0.196, 0.418, dusk],
      [0.212, 0.29, jade],
    ],
    24,
    true,
  );
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4,
      u = cos(a),
      v = sin(a),
      r = j % 2 === 0 ? 0.53 : 0.39;
    blade(
      [cx, 1.27, 1.357],
      [cx + r * u, 1.27 + r * v, 1.357],
      [v * 0.094, -u * 0.094, 0],
      [0, 0, 0.073],
      ochre,
      light,
      0.34,
    );
  }
  gem(cx, 1.27, 1.424, 0.112, 0.231, 0x06ad8e, neon);
  finish("Gilt wings • north gallery");
  gates.forEach(portal);

  // Outer colonnade. Put the tall stems outside the riding lanes. Keep
  // the south sill low and carry the rest of that elevation downwards.
  for (const side of [-1, 1]) {
    const edge = cx + (side * width) / 2,
      x = edge + side * 0.91;
    const bays = [0.42, 4.76, 9.22, 13.76];
    // The two collapsed stems appear only after the intact ascent
    // (layout 434). Collision and the lane surfaces always come from map.
    const ruin = firstVisit ? -1 : side === 1 ? 1 : 2;
    slab(edge + side * 0.64, -4.88, 6.64, 1.28, 4.819, 14.58, dusk, 0.12);
    slab(edge + side * 0.51, -0.124, 6.72, 1.02, 0.185, 14.31, pine, 0.06);
    for (let i = 0; i < bays.length; i++) {
      const z = bays[i],
        broken = i === ruin;
      const h = broken ? 2.17 : [4.72, 4.21, 3.87, 3.52][i];
      column(x, z, -0.1, h, 0.598, broken);
      if (!broken) {
        turn(
          x,
          h - 0.054,
          z,
          [
            [0, 0.544, ink],
            [0.09, 0.5, jade],
            [0.24, 0.35, glaze],
            [0.26, 0.337, ochre],
            [0.36, 0.284, gold],
            [0.43, 0.15, pine],
            [0.89, 0.021, gold],
          ],
          10,
        );
        for (let j = 0; j < 4; j++) {
          const a = (j * PI) / 2 + PI / 4;
          tuft(x + 0.45 * cos(a), h - 0.07, z + 0.45 * sin(a), range(0.21, 0.336), i % 2 === 1);
        }
        vine(x - side * 0.49, h - 0.13, z + 0.45, range(1, 1.83));
      }
      garden(edge + side * 0.372, 0.396, z + 0.661, 0.268, true);
      if (i === bays.length - 1) continue;
      const next = bays[i + 1],
        span = next - z,
        mid = (z + next) * 0.5;
      for (let j = 0; j < 5; j++) {
        const u = z + ((j + 0.5) * span) / 5;
        slab(edge + side * 0.248, -0.2, u, 0.484, 0.51, span / 5 - 0.011, 0x298379, 0.071);
        slab(edge + side * 0.248, 0.31, u, 0.491, 0.094, span / 5 - 0.011, 0x8fc79c, 0.057);
        if (j === 2) garden(edge + side * 0.303, 0.391, u, 0.203, i === 0);
      }
      slab(edge + side * 0.377, 0.18, mid, 0.73, 0.068, span, ochre, 0.032);
      // Sweeping stone brackets rise from the parapet towards the piers.
      for (const s of [-1, 1]) {
        const path = [
          [0, 0.36],
          [0.46, 0.46],
          [0.85, 0.64],
          [1.17, 0.87],
          [1.42, 1.36],
          [1.94, 1.49],
        ];
        const curve = path.map(([t, y]) => [x, y, mid + s * t]);
        rod(curve, 0.13, jade, 8);
        rod(
          curve.map(([u, y, v]) => [u, y + 0.12, v]),
          0.035,
          gold,
        );
        tuft(x, -0.064, mid + s * 1.31, 0.37, s === side);
      }
      if (i !== 1 && !broken && i + 1 !== ruin) {
        const line = Array.from({ length: 13 }, (_, j) => {
          const t = j / 12;
          return [x, 2.89 - 0.53 * sin(t * PI), z + span * t];
        });
        rod(line, 0.023, ochre, 5);
        rod(
          [
            [x, 2.37, mid],
            [x, 2.164, mid],
          ],
          0.019,
          gold,
          5,
        );
        lantern(x, 1.864, mid, 0.68);
      }
    }
    finish(side < 0 ? "West colonnade" : "East colonnade");
  }
  const sill = height - 0.5;
  slab(cx, -8.62, sill + 0.48, width + 2.16, 8.591, 0.96, dusk);
  slab(cx, -0.308, sill + 0.316, width + 2.24, 0.297, 0.625, pine);
  const facade = [1, 4.67, 8.33, 12];
  for (let i = 1; i < facade.length; i++) {
    const x = (facade[i - 1] + facade[i]) * 0.5;
    for (const [r, c] of [
      [1.77, 0x1d5364],
      [1.62, 0x3d8982],
      [1.51, ochre],
    ]) {
      const arc = Array.from({ length: 17 }, (_, j) => {
        const a = (j * PI) / 16;
        return [x + r * cos(a), r * sin(a) - 2.05, sill + 1.012];
      });
      rod(arc, r < 1.6 ? 0.052 : 0.117, c, 6);
    }
    gem(x, -0.508, sill + 1.126, 0.21, 0.356, bronze, light);
    gem(x, -0.508, sill + 1.241, 0.113, 0.241, pine, glaze);
  }
  for (let i = 0; i < width; i++) {
    slab(i, -0.111, sill + 0.255, 0.995, 0.265, 0.503, jade, 0.047);
    slab(i, 0.14, sill + 0.257, 0.991, 0.064, 0.489, 0x81bd98, 0.044);
    if (i % 3 === 0) garden(i, 0.179, sill + 0.263, 0.212, i % 2 === 0);
    if (i % 4 === 1) vine(i + 0.46, -0.14, sill + 1.082, range(0.87, 1.68));
  }
  slab(cx, 0.204, sill + 0.135, width, 0.032, 0.049, gold, 0.012);
  slab(cx, -0.273, sill + 0.845, width + 2, 0.108, 0.272, ochre, 0.04);
  for (const x of facade) {
    column(x, sill + 1, -8.62, 8.38, 0.4);
    turn(
      x,
      -0.239,
      sill + 1,
      [
        [0, 0.38, lapis],
        [0.071, 0.31, gold],
        [0.094, 0.262, glaze],
        [0.136, 0.175, foam],
      ],
      10,
    );
    gem(x, -0.44, sill + 1.49, 0.123, 0.302, ochre, gold);
  }
  finish("South parapet");

  // Air beyond the cutaway. Model successive banks of sunlit cumulus
  // below the walk so the silhouettes separate as the player moves.
  const sky = [
    [-19, 15, 0x387dce],
    [-16, 5, 0x71bed8],
    [-13, 2, 0xffd491],
    [-12, -1, 0xffd08d],
    [-9, -8.6, 0xb6cddd],
    [-3, -8.6, 0x8cd5db],
    [6, -8.6, 0x598ecc],
    [13, -8.6, 0x626fb0],
    [20, -8.6, 0x81bada],
    [29, -8.6, 0xb5dadd],
  ];
  for (let i = 1; i < sky.length; i++) {
    const [a, y, c] = sky[i - 1],
      [b, h, d] = sky[i];
    face([44, y, a], [-31, y, a], [-31, h, b], [44, h, b], c, d);
  }
  // Two staggered silhouettes, then low streamers of gold-lit vapour.
  // Both are behind the stair roofs and the near bank of cloud.
  for (const [z, h, c, d] of [
    [-11, 1.94, 0x91a1c7, 0xd49786],
    [-9, 0.32, 0x527ea0, 0x6a7496],
  ]) {
    let last;
    for (let i = -44; i <= 44; i++) {
      const x = cx + i * 0.685,
        f = cos(0.81 * x + z) * 0.49 + 0.41 * sin(x * 1.86 - z) + 0.13 * sin(i * 7.7);
      const peak = h + f + 1.96 * max(0, cos(0.51 * x + z)) ** 5;
      const k = vertex(x, -8.61, z + 0.4 * 8.61, 0xa2d1dc);
      vertex(x, peak - 0.42, z - 0.4 * (peak - 0.42), mix(c, d, 0.43 + f * 0.27));
      vertex(x, peak, z - 0.4 * peak, mix(d, 0xffc683, clamp(f) * 0.57));
      if (last !== undefined) {
        quad(last, k, k + 1, last + 1);
        quad(last + 1, k + 1, k + 2, last + 2);
      }
      last = k;
    }
  }
  for (let i = 0; i < 31; i++) {
    const x = range(-13, 28),
      z = range(-8.86, -7.36),
      y = range(-2.2, 2.4);
    const w = range(0.52, 3.17),
      h = range(0.028, 0.117);
    blade([x - w, y, z], [x + w, y + 0.14, z], [0, -h, 0], [0, 0, 0.09], 0xeac8ae, 0xffefc9, 0.61);
  }
  function cloud(x, y, z, r) {
    const n = 11,
      s = range(0.48, 0.76);
    let last;
    for (const [h, k, c] of [
      [-0.53, 0.56, 0x7688bf],
      [-0.18, 0.94, 0x94b6db],
      [0, 1, 0xb6cfe6],
      [0.32, 0.83, 0xffebd0],
      [0.51, 0.51, 0xfff7de],
    ]) {
      const start = xyz.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n;
        vertex(x + r * k * cos(a), y + r * h, z + r * s * k * sin(a), c, 0.95 + 0.16 * cos(a + 0.82));
      }
      if (last !== undefined) join(last, start, n);
      last = start;
    }
    lid(last, n, vertex(x, y + 0.59 * r, z, 0xfff6df));
  }
  for (const [u, v, size] of [
    [-7, -4, 2.9],
    [-6, 4, 2.1],
    [-8, 10, 2.73],
    [-3, 15, 3.1],
    [4, 17, 2.5],
    [12, 17, 3.15],
    [18, 13, 2.7],
    [22, 8, 3.2],
    [18, 3, 2.1],
    [21, -3, 3.4],
    [14, -5, 2.76],
    [6, -6, 3.3],
    [0, -6, 1.7],
  ]) {
    for (let i = -2; i <= 2; i++) {
      const r = size * range(0.74, 1.24) * (1 - 0.21 * abs(i));
      const x = u + i * size * 0.81,
        y = -5.38 + range(-0.47, 1.7);
      let z = v + range(-1, 1);
      if (z > 11 && x > -2 - r && x < 15 + r) z = max(z, sill + 1.72 + r * 0.79);
      cloud(x, y, z, r);
      if (i % 2 === 0) cloud(x + 0.52 * r, y + 0.21 * r, z + 0.46 * r, r * 0.52);
    }
  }
  finish("Cloud sea");
}
