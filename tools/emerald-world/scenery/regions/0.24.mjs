// Route 109. The landing, the bathing beach and the four outer sand bars.
export const name = "Route 109";

// Live graphics take priority. Keep the launch and Zigzagoon out of the
// human fallback table. The compiler owns the two removable pickups (10, 23).
export const actors = {
  1: 0,
  2: 8,
  3: 3,
  4: 7,
  5: 2,
  6: 8,
  7: 3,
  8: 1,
  9: 1,
  11: 1,
  12: 1,
  13: 2,
  14: 3,
  15: 1,
  16: 4,
  17: 7,
  18: 8,
  19: 2,
  20: 0,
  21: 1,
  22: 3,
  24: 8,
};

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = {
  kind: "beach",
  sand: (map) => (x, z) => !map.water(x, z) && !map.solid(x, z),
  bank: () => () => false,
};

export default function route109(brush, lay) {
  const { T, map, root, random, sign } = brush;
  const { sin, cos, hypot, abs, floor, min, max, PI } = Math;
  const tau = PI * 2;
  const { smoothstep: smooth, lerp } = T.MathUtils;
  const rand = (a, b) => lerp(a, b, random());
  const pick = (a) => a[floor(random() * a.length)];
  const paint = new Map();
  function tint(c) {
    if (c.isColor) return c;
    if (!paint.has(c)) paint.set(c, new T.Color(c));
    return paint.get(c);
  }
  const mix = (a, b, f) => tint(a).clone().lerp(tint(b), f);
  const ivory = 0xfff5d6,
    coral = 0xf34c39,
    marigold = 0xffb438;
  const deep = 0x193949,
    lagoon = 0x158b91,
    oak = 0x8e4935,
    cane = 0xe4a35c;

  // Local indexed surfaces keep the compiler's five-tile visibility granularity.
  // Ground paint receives the same light, grain and foot shadows as Littleroot.
  const cells = new Map();
  let cell;
  function at(x, z, ground = false) {
    const id = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), +ground].join(",");
    if (!cells.has(id)) cells.set(id, { xyz: [], rgb: [], faces: [], ground });
    cell = cells.get(id);
  }
  function v(x, y, z, c, f = 1) {
    const { r, g, b } = tint(c);
    cell.rgb.push(f * r, f * g, f * b);
    return cell.xyz.push(x, y, z) / 3 - 1;
  }
  const next = () => cell.xyz.length / 3;
  const tri = (a, b, c) => cell.faces.push(a, b, c);
  const quad = (a, b, c, d) => cell.faces.push(a, b, c, a, c, d);
  function band(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function lid(a, n, top = true) {
    for (let i = 1; i < n - 1; i++)
      if (top) tri(a, a + i + 1, a + i);
      else tri(a, a + i, a + i + 1);
  }
  function finish() {
    const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    for (const { xyz, rgb, faces, ground } of cells.values()) {
      if (!faces.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
      g.setIndex(faces);
      g.computeVertexNormals();
      const mesh = new T.Mesh(g, mat);
      mesh.name = ground ? "Tide and strand" : "Seashore";
      mesh.userData.fieldMaterial = ground ? 1 : 0;
      mesh.castShadow = !ground;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
    cells.clear();
  }

  // Horizontal profiles. Each ring has its own value, from the contact
  // shade through the shoulder to the sunlit bevel.
  function turn(x, y, z, rx, rz, rows, n = 9) {
    for (const [h, r, color, value] of rows) {
      const k = next();
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n;
        v(x + rx * r * cos(a), y + h, z + rz * r * sin(a), color, value);
      }
      if (h === rows[0][0]) lid(k, n, false);
      else band(k - n, k, n);
    }
    lid(next() - n, n);
  }
  function bead(x, y, z, rx, ry, rz, c, n = 7) {
    turn(
      x,
      y,
      z,
      rx,
      rz,
      [
        [-ry, 0.26, c, 0.56],
        [-0.28 * ry, 1, c, 0.81],
        [0.58 * ry, 0.87, c],
        [ry, 0.29, c, 1.12],
      ],
      n,
    );
  }
  function rod(points, radius, c, n = 6) {
    const path = points.map((p) => new T.Vector3(...p));
    const u = new T.Vector3(1, 0, 0);
    for (let j = 0; j < path.length; j++) {
      const t = path[min(j + 1, path.length - 1)]
        .clone()
        .sub(path[max(0, j - 1)])
        .normalize();
      if (abs(u.dot(t)) > 0.97) u.set(0, 1, 0);
      u.addScaledVector(t, -u.dot(t)).normalize();
      const w = u.clone().cross(t);
      const r = Array.isArray(radius) ? radius[j] : radius;
      const k = next();
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n;
        const p = path[j]
          .clone()
          .addScaledVector(u, r * cos(a))
          .addScaledVector(w, r * sin(a));
        v(p.x, p.y, p.z, c, 0.9 + 0.1 * cos(3 * a));
      }
      if (j) band(k - n, k, n);
      else lid(k, n, false);
    }
    lid(next() - n, n);
  }
  function board(x, y, z, width, height, depth, color, radius = 0.024, angle = 0) {
    const s = sin(angle),
      c = cos(angle);
    const b = min(width * 0.23, height * 0.31, depth * 0.23, radius);
    for (const [h, inset, f] of [
      [0, b, 0.6],
      [b, 0, 0.8],
      [height - b, 0, 0.95],
      [height, b, 1.08],
    ]) {
      const w = width * 0.5 - inset,
        d = depth * 0.5 - inset,
        k = next();
      for (const [a, l] of [
        [-w, -d],
        [w, -d],
        [w, d],
        [-w, d],
      ])
        v(x + a * c - l * s, y + h, z + l * c + a * s, color, f);
      if (h) band(k - 4, k, 4);
      else lid(k, 4, false);
    }
    lid(next() - 4, 4);
  }
  // A tapered brush mark, from a single grain to a curved breaker.
  function dab(x, y, z, r, w, angle, color, bend = 0, n = 3) {
    const c = cos(angle),
      s = sin(angle);
    const p = (u, d) => v(x + c * u - s * d, y, z + s * u + c * d, color);
    const k = p(-r, bend);
    for (let i = 1; i < n; i++) {
      const t = (2 * i) / n - 1,
        b = bend * t * t,
        h = w * (1 - t * t);
      const j = p(r * t, b + h);
      p(r * t, b - h);
      if (i === 1) tri(k, j, j + 1);
      else quad(j - 2, j, j + 1, j - 1);
    }
    const end = p(r, bend);
    tri(end - 2, end, end - 1);
  }

  // The wave-edge metatiles are Surf, even where their art contains sand.
  // The two flat north lips (11c) on the little cays are walkable instead.
  const { width, height } = map;
  const beach = (x, z) => {
    if (x < 0 || x >= width || z >= height) return false;
    const t = map.tile(x, max(0, z));
    return (
      t === 3 ||
      t === 0x13 ||
      t === 0x11c ||
      t === 0x124 ||
      t === 0x13d ||
      t === 0x13e ||
      (t >= 0x294 && t <= 0x2f7)
    );
  };
  const rocks = [],
    umbrellas = [],
    mats = [],
    ledges = [];
  const shore = new Map();
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = map.tile(x, z);
      if (t === 0x150 || t === 0x175 || (t === 0x158 && z === 0))
        rocks.push([x + 0.5, z + (t === 0x158 ? -0.5 : 0.5), t !== 0x175]);
      if (map.solid(x, z) && [0x74, 0x79, 0xb4, 0x172, 0x174, 0x17a, 0x17b, 0x17c, 0x182, 0x184].includes(t))
        ledges.push([x, z, t === 0xb4]);
      if (t === 0x2e2 || t === 0x2e4 || t === 0x2e6) {
        // Use the outer corners beside the sign and the little girl's lane.
        const east = x === 15 && z === 6,
          south = x === 11 && z === 8;
        umbrellas.push([x + (east ? 1.5 : 0.5), z + (south ? 1.5 : 0.5), t]);
      }
      if (t === 0x2e0 || t === 0x2e1) mats.push([x, z + 1, t === 0x2e0]);
      if (!beach(x, z)) continue;
      // Directed edges put the dry side on the right, including around islands.
      for (const [dx, dz] of [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ]) {
        if (beach(x + dx, z + dz)) continue;
        const a = [x + (dx + dz) / 2, z + (dz - dx) / 2];
        shore.set(String(a), [x + (dx - dz) / 2, z + (dz + dx) / 2]);
      }
    }

  // Signed distance at the cartridge tile centres. Interpolate across the
  // stair steps; all five land masses retain their actual wading limits.
  const distances = [];
  for (let z = 0; z <= height; z++) {
    const row = [];
    for (let x = 0; x <= width; x++) {
      const dry = beach(x, z);
      let d = 49;
      for (let b = -6; b <= 6; b++)
        for (let a = -6; a <= 6; a++) {
          if (a * a + b * b < d && beach(x + a, z + b) !== dry) d = a * a + b * b;
        }
      row.push((dry ? 1 : -1) * (Math.sqrt(d) - 0.5));
    }
    distances.push(row);
  }
  function distance(x, z) {
    if (x < 0 || x >= width || z >= height) return -6.5;
    z = max(0, z);
    const i = floor(x),
      j = floor(z),
      a = distances[j],
      b = distances[j + 1];
    return lerp(lerp(a[i], a[i + 1], x - i), lerp(b[i], b[i + 1], x - i), z - j);
  }
  const swell = (x, z) =>
    0.43 * sin(1.73 * z + 0.88 * x + sin(x * 1.8)) +
    0.31 * cos(4.84 * z - 0.81 * x) +
    0.26 * sin(9.8 * z + x * 2.76 + sin(z * 3.7));
  // The brush filters out the PP Up and Potion before calling this module.
  const reserved = [...map.events, ...map.warps, ...map.signs, { x: 27, z: 46 }, { x: 25, z: 6 }];
  const clear = (x, z, r) => !reserved.some((p) => hypot(x - p.x, z - p.z) < r);
  function surface(x, z) {
    const flow = swell(x, z);
    const shoal = 0.46 * sin(x * 0.83 - z * 0.52) + 0.34 * cos(0.88 * z + sin(x * 1.11)) + flow * 0.35;
    const d = distance(x, z) + flow * 0.094;
    if (d < 0.18) {
      // Turquoise shelves on the sheltered side of the reefs and long
      // bands of cobalt in the continuous westbound Surf channel.
      const reef = min(abs(x - 4 - 0.8 * sin(z * 0.5)), abs(x - 36 + 1.9 * cos(z * 0.3)));
      const shallows = max(d, -1.1 - 0.74 * reef - 3 * smooth(z, 38, 46) * (x < 12 ? 1 : 0));
      const c = mix(0x16468f, 0x197dc1, 0.52 + 0.33 * shoal + 0.14 * flow);
      c.lerp(tint(0x0cbcc9), smooth(shallows + 0.96 * shoal, -5.9, -1.6));
      c.lerp(tint(0x62e5d1), smooth(d + 0.29 * flow, -2.1, -0.46));
      c.lerp(tint(0xc5f4de), smooth(d, -0.51, -0.05));
      c.lerp(tint(0xdeaf78), smooth(d, -0.07, 0.18));
      return c.multiplyScalar(1 + 0.092 * flow);
    }
    const drifts = sin(4.3 * z + 1.4 * x + sin(2 * x - z)) * 0.42 + flow * 0.45 + shoal * 0.13;
    const c = mix(0xd6935f, 0xf0c786, smooth(d + 0.15 * drifts, 0.1, 1.13));
    c.lerp(tint(0xffe6ad), (0.51 + 0.42 * drifts) * smooth(d, 0.68, 2.2));
    const house = hypot(max(0, abs(x - 12) - 2.25), max(0, abs(z - 3.83) - 1.19));
    let ao = 0.55 + 0.45 * smooth(house, 0, 0.66);
    for (const [u, w] of umbrellas) {
      const r = hypot(x - u, z - w);
      ao = min(ao, 0.6 + 0.4 * smooth(r, 0, 0.48));
    }
    return c.multiplyScalar(ao * (0.966 + 0.065 * drifts + 0.025 * sin(x * 16 + z * 12)));
  }

  // Coastal plants grow in the lee of the rocks, on the cafe's timber
  // planters and in low mats of morning glory above the high tide line.
  function leaf(x, y, z, angle, r, h, w, color) {
    const u = cos(angle),
      l = sin(angle);
    function p(t, b, dy, k) {
      return v(x + u * t * r - l * w * b, y + h * t + dy, z + l * t * r + u * w * b, color, k);
    }
    const k = p(0, 0, 0, 0.29),
      lift = r * 0.44;
    p(0.44, -1, lift, 0.68);
    p(0.39, 0, lift + w * 0.48, 0.97);
    p(0.44, 1, lift, 0.83);
    p(0.81, -0.67, lift * 0.69, 0.85);
    p(0.8, 0, lift * 0.69 + w * 0.38, 1.13);
    p(0.81, 0.67, lift * 0.69, 0.99);
    p(1, 0, 0, 1.32);
    for (let j = k + 1; j < k + 3; j++) {
      tri(k, j + 1, j);
      quad(j, j + 1, j + 4, j + 3);
      tri(j + 3, j + 4, k + 7);
    }
  }
  function rosette(x, y, z, r, n = 8) {
    const start = rand(0, tau);
    for (let j = 0; j < n; j++) {
      const l = j / n;
      leaf(
        x,
        y,
        z,
        start + 2.4 * j,
        r * (1 - 0.57 * l),
        r * (l - 0.09),
        r * rand(0.12, 0.27),
        pick([0x247b57, 0x368c4c, 0x78ae37, 0x9cc844, 0x52a346]),
      );
    }
  }
  function hibiscus(x, y, z, r, c) {
    for (let i = 0; i < 5; i++) {
      const a = (tau * i) / 5;
      const p = (d, s, h, color) =>
        v(
          x + r * (cos(a) * d - sin(a) * s),
          y + r * (h - sin(a) * d * 0.43),
          z + r * (sin(a) * d + cos(a) * s) * 0.83,
          color,
        );
      const k = p(0, 0, 0, 0xb83b38);
      p(0.65, -0.45, 0.19, c);
      p(0.93, -0.31, 0.37, c);
      p(1.02, 0.14, 0.51, mix(c, ivory, 0.4));
      p(0.66, 0.43, 0.34, c);
      tri(k, k + 2, k + 1);
      tri(k, k + 3, k + 2);
      tri(k, k + 4, k + 3);
    }
    bead(x, y + r * 0.22, z + r * 0.11, r * 0.23, r * 0.36, r * 0.23, marigold, 5);
  }

  // Reefs have a dark wet foot, a copper fracture running through the
  // shoulder and a bleached cap. Tidal rocks show only the lowest ledges.
  function stone(x, z, r, h, blue, y = -0.05) {
    const a = rand(0, tau),
      n = 9;
    const body = blue ? pick([0x376083, 0x445679, 0x466487]) : pick([0xb26d51, 0x96605b, 0xba7e5e, 0x936b64]);
    const cap = blue ? 0x87b6bb : mix(body, 0xffdd99, 0.52);
    const rows = [
      [0, 1, 0x213e55],
      [0.24, 1.02, blue ? 0x29445b : 0x603e49],
      [0.31, 0.92, body],
      [0.65, 0.81, body],
      [0.71, 0.8, mix(body, cap, 0.46)],
      [0.74, 0.78, body],
      [0.94, 0.52, cap],
      [1, 0.33, cap],
    ];
    const shape = Array.from({ length: n }, () => rand(0.74, 1.14));
    for (const [t, w, c] of rows) {
      const k = next();
      for (let j = 0; j < n; j++) {
        const b = (j * tau) / n + a,
          l = r * w * shape[j];
        const pitch = 0.102 * sin(b * 2 + a) + 0.049 * cos(b * 3 - t);
        v(
          x + cos(b) * l + 0.25 * r * t * sin(a),
          y + h * (t + pitch),
          z + 0.91 * sin(b) * l + 0.16 * r * t * cos(a),
          c,
          0.78 + 0.19 * cos(3 * b + a) + 0.12 * t,
        );
      }
      if (t) band(k - n, k, n);
    }
    lid(next() - n, n);
  }
  function palm(x, y, z, h, dir, porch = false) {
    const dx = dir * (porch ? 0.113 : 0.24) * h;
    const trunk = (t) => [x + dx * (1 - (1 - t) ** 2), y + h * t, z - 0.12 * h * t];
    rod(
      [trunk(0), trunk(0.26), trunk(0.55), trunk(0.8), trunk(1)],
      [0.115 * h, 0.072 * h, 0.059 * h, 0.047 * h, 0.06 * h],
      0x995134,
      8,
    );
    for (let j = 0; j < 9; j++) {
      const t = 0.08 + 0.094 * j;
      rod([trunk(t), trunk(t + 0.042)], [h * (0.084 - 0.029 * t), h * (0.095 - 0.035 * t)], 0xc6854d, 8);
    }
    const [cx, cy, cz] = trunk(1);
    for (let j = 0; j < 12; j++) {
      const a = j * 2.4 + x,
        u = cos(a),
        w = sin(a);
      // Keep the porch crowns narrow and upright above the solid posts.
      const r = rand(0.53, 0.78) * h * (1 - 0.026 * j) * (porch ? 0.56 : 1);
      const dy = h * (porch ? 0.044 * j - 0.21 : 0.049 * j - 0.37);
      const c = mix(pick([0x137963, 0x338641, 0x2f995c]), 0xabc833, j / 14);
      const frond = (t, b, k) => {
        const spread = 0.022 + 0.185 * sin(PI * t);
        const d = r * (t + 0.58 * spread * abs(b));
        const s = r * spread * b;
        return v(
          cx + u * d - w * s,
          cy + dy * t + r * (0.37 * sin(t * PI) - 0.64 * spread * abs(b)),
          cz + (w * d + u * s) * (porch ? 0.62 : 1),
          c,
          k,
        );
      };
      let k = frond(0, 0, 0.44);
      for (let i = 1; i <= 9; i++) {
        const t = i / 9,
          m = frond(t, 0, 1.02 + 0.17 * t);
        for (const side of [-1, 1]) {
          const a = frond(t - 0.107, side * 0.78, 0.54 + 0.32 * t);
          const b = frond(t - 0.029, side, 0.88 + 0.24 * t);
          const d = frond(t - 0.01, side * 0.43, 0.81 + 0.25 * t);
          if (side === 1) {
            quad(k, a, b, d);
            tri(k, d, m);
          } else {
            quad(k, d, b, a);
            tri(k, m, d);
          }
        }
        k = m;
      }
    }
    for (let j = 0; j < 4; j++)
      bead(cx + 0.15 * cos(2 * j), cy - 0.09, cz + 0.15 * sin(2 * j), 0.117, 0.16, 0.126, 0xbc822e);
  }
  function reef(x, z, blue) {
    const r = rand(0.71, 0.91),
      h = blue ? rand(0.31, 0.56) : rand(0.89, 1.47);
    at(x, z, true);
    lay.stack({
      x,
      z,
      h: 1.2 * h,
      r: 0.92 * r,
      warm: blue ? 0.12 : 0.4,
      cap: !blue && random() < 0.5 ? 0.9 : 0,
    });
    at(x, z);
    if (!blue && random() < 0.31) {
      if (z < 40 && random() < 0.35) palm(x, h * 0.82, z, rand(1.55, 2.49), x < 20 ? -1 : 1);
      for (let i = 0; i < 6; i++) {
        const a = i * 2.4;
        rosette(x + 0.32 * r * cos(a), h * 0.83, z + 0.32 * r * sin(a), rand(0.25, 0.54));
      }
    }
  }

  // The larger stacks surround inset, non-solid 071 cells. Form the
  // horseshoe one ledge at a time, leaving these little tide pools open.
  function ledge(x, z, crown) {
    const h = crown ? 1.28 : rand(0.42, 1.04);
    at(x, z, true);
    lay.stack({ x, z, h: 1.2 * h, r: 0.62, warm: 0.4, cap: crown ? 0.9 : 0 });
    at(x, z);
    if (crown) {
      palm(x, h * 0.81, z, x < 20 ? rand(1.04, 1.2) : rand(1.79, 2.39), x < 20 ? -1 : 1);
      for (let j = 0; j < 6; j++) rosette(x + 0.22 * cos(j), h * 0.79, z + 0.22 * sin(j), rand(0.26, 0.55));
    }
  }

  function parasol(x, z, t) {
    const c = t === 0x2e2 ? 0x118fd7 : t === 0x2e4 ? coral : 0x63bd37;
    const lining = mix(c, deep, 0.24),
      r = rand(0.89, 0.955),
      y = rand(2.59, 2.66);
    const yaw = rand(0, tau),
      tilt = rand(-0.07, 0.07);
    // The parasols have no collision. Put the pole at the intersection
    // of four corners, with headroom for the two rows of tubers.
    at(x, z, true);
    dab(x, 0.014, z, 0.265, 0.151, 0, 0xd1a168);
    dab(x, 0.017, z, 0.151, 0.094, 0, 0x986042);
    at(x, z);
    rod(
      [
        [x, 0, z],
        [x, y, z],
      ],
      [0.048, 0.033],
      cane,
      9,
    );
    for (const h of [0.055, 0.117, 1.46, 1.63, y - 0.12])
      rod(
        [
          [x, h, z],
          [x, h + 0.069, z],
        ],
        0.059,
        h === 1.46 ? ivory : oak,
        9,
      );
    const segments = 10;
    for (let j = 0; j < segments; j++) {
      const a = yaw + (tau * j) / segments;
      const panel = j % 2 ? ivory : c;
      const radial = (t, f, drop = 0) => {
        const angle = a + (f * tau) / segments,
          billow = sin(f * PI);
        const d = t * r * (1 - 0.027 * billow);
        return [
          x + cos(angle) * d,
          y -
            0.46 * t ** 1.65 +
            0.047 * billow * sin(t * PI) +
            (tilt * cos(angle) + 0.32 * sin(angle)) * d -
            drop,
          z + sin(angle) * d,
        ];
      };
      const seam = [radial(0.04, 0), radial(0.33, 0), radial(0.63, 0), radial(0.85, 0), radial(1, 0)];
      rod(seam, 0.011, mix(c, ivory, 0.54), 5);
      rod([[x, 1.63, z], radial(0.63, 0, 0.012)], 0.016, cane, 5);
      // Individual gores billow between ribs. The piping follows the sag
      // of the scallops all the way around the valance.
      // A woven border reverses colour across the seams. Keep it in the
      // fabric so it follows both the tilt and the scalloped silhouette.
      const trim = t === 0x2e2 ? (j % 2 ? mix(c, deep, 0.12) : ivory) : panel;
      const rows = [
        [0.036, 0, trim, 0.82],
        [0.33, 0, panel, 1.02],
        [0.63, 0, panel, 1.06],
        ...(t === 0x2e2
          ? [
              [0.69, 0, trim, 0.96],
              [0.76, 0, trim, 1],
            ]
          : []),
        [0.85, 0, panel, 1],
        [0.94, 0, panel, 0.96],
        [1, 0, panel, 0.93],
        [1, 0.022, j % 2 ? 0xf1ca83 : lining, 0.93],
        [0.994, 0.136, panel, 0.86],
        [0.991, 0.158, j % 2 ? c : ivory, 1],
      ];
      for (const [t, drop, col, k] of rows) {
        for (let i = 0; i <= 6; i++) {
          const f = i / 6;
          const p = v(
            ...radial(t, f, drop * (0.37 + 0.63 * sin(PI * f))),
            col,
            k * (0.89 + 0.13 * sin(PI * f)),
          );
          if (i && t > 0.036) quad(p - 8, p - 7, p, p - 1);
        }
      }
      const end = radial(1, 0, 0.044);
      bead(...end, 0.026, 0.044, 0.026, marigold, 5);
    }
    turn(
      x,
      y - 0.077,
      z,
      0.12,
      0.12,
      [
        [0, 1, lining],
        [0.094, 0.94, c],
        [0.13, 0.56, ivory],
        [0.21, 0.34, cane],
      ],
      12,
    );
    bead(x, y + 0.135, z, 0.052, 0.047, 0.052, marigold);
  }

  // Folded canvas and low woven sun mats use the walkable 2e0 / 2e1 runs.
  // Even the four side-by-side along Hailey's sightline can be crossed.
  function lounger(x, z, towel) {
    const a = rand(-0.115, 0.115),
      u = cos(a),
      w = sin(a);
    const c = towel ? pick([0x11aec1, 0x33b8ae]) : pick([0x2e73a2, 0x4362ae, 0x1a7e98]);
    const width = towel ? 0.39 : 0.336,
      len = towel ? 1.02 : 0.91;
    const local = (s, t, h) => [x + u * s - w * t, h, z + w * s + u * t];
    at(x, z, true);
    const k = next();
    for (const [s, t] of [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ])
      v(...local(s * (width + 0.047) - 0.022, t * (len + 0.043) + 0.023, 0.014), 0xc88b56);
    quad(k, k + 1, k + 2, k + 3);
    at(x, z);
    for (let j = -4; j <= 4; j++) {
      const thread = towel ? (abs(j) === 3 ? ivory : abs(j) === 4 ? lagoon : c) : j % 2 ? ivory : c;
      for (let i = 0; i <= 12; i++) {
        const t = i / 6 - 1;
        for (let side = 0; side < 2; side++) {
          const s = (j + side - 0.5) / 4.5;
          const y = 0.026 + 0.006 * cos(t * 7 + s) + 0.005 * s * s + 0.012 * (t + 1) ** 2;
          const k = v(...local(s * width, t * len, y), thread, 0.95 + 0.048 * sin(i + j));
          if (i && side) quad(k - 3, k - 1, k, k - 2);
        }
      }
    }
    for (const side of [-1, 1]) {
      if (towel) {
        for (let j = 0; j < 2; j++) {
          const t = side * (len - 0.122 - j * 0.073);
          const h = side > 0 ? 0.07 : 0.038;
          rod([local(-width, t, h), local(0, t, h - 0.008), local(width, t, h)], j ? 0.012 : 0.021, ivory);
        }
      }
      rod(
        [local(side * width, -len, 0.026), local(side * width, 0, 0.047), local(side * width, len, 0.083)],
        0.018,
        towel ? c : cane,
      );
      for (let j = -7; j <= 7; j++) {
        const s = (j * width) / 8;
        const h = side === 1 ? 0.083 : 0.04;
        rod(
          [local(s, side * len, h), local(s + 0.017, side * (len + rand(0.052, 0.118)), 0.021)],
          0.009,
          j % 2 ? ivory : c,
          4,
        );
      }
    }
    // Rolled towel at the quiet end; the hidden caches remain unobstructed.
    if (clear(x, z - len, 0.55)) {
      const y = 0.092,
        t = -0.86 * len;
      rod(
        [local(-width, t, y), local(-width * 0.85, t, y), local(width * 0.85, t, y), local(width, t, y)],
        [0.046, 0.069, 0.069, 0.046],
        ivory,
        10,
      );
      for (const s of [-0.67, -0.53, 0.53, 0.67])
        rod([local(width * s - 0.014, t, y), local(width * s + 0.014, t, y)], 0.071, c, 10);
    }
  }

  function sunhat(x, z, ribbon) {
    at(x, z);
    // Soft undulation around the straw brim and a crimped crown.
    for (const [r, y, c] of [
      [0.281, 0.049, 0xba763d],
      [0.286, 0.072, 0xeab566],
      [0.265, 0.079, 0xffd583],
      [0.175, 0.088, 0xeab566],
      [0.155, 0.104, ribbon],
      [0.15, 0.152, ribbon],
      [0.139, 0.202, 0xfac56b],
      [0.111, 0.228, 0xffda8e],
      [0.066, 0.21, cane],
    ]) {
      const k = next();
      for (let j = 0; j < 24; j++) {
        const a = (j * tau) / 24;
        v(x + r * cos(a), y + 0.27 * r * r * sin(3 * a), z + r * 0.95 * sin(a), c, j % 2 ? 1 : 0.93);
      }
      if (y > 0.049) band(k - 24, k, 24);
    }
    lid(next() - 24, 24);
    hibiscus(x - 0.1, 0.137, z + 0.103, 0.067, ivory);
  }
  function sandals(x, z, c) {
    at(x, z);
    for (const side of [-1, 1]) {
      const a = -0.33 + side * 0.215;
      const foot = (s, h, t) => [x + side * 0.111 + s * cos(a) - t * sin(a), h, z + s * sin(a) + t * cos(a)];
      const k = next();
      for (const [h, color] of [
        [0.013, deep],
        [0.048, c],
        [0.058, ivory],
      ])
        for (let j = 0; j < 12; j++) {
          const b = (j * tau) / 12;
          v(...foot(0.078 * cos(b) * (1 - 0.17 * sin(b)), h, 0.152 * sin(b)), color);
        }
      band(k, k + 12, 12);
      band(k + 12, k + 24, 12);
      lid(k + 24, 12);
      rod([foot(-0.066, 0.053, 0.03), foot(0, 0.105, -0.061), foot(0.066, 0.053, 0.03)], 0.016, c);
    }
  }

  function castle(x, z, s) {
    at(x, z, true);
    dab(x, 0.016, z, 0.66 * s, 0.58 * s, 0, 0xcd9053, 0, 7);
    dab(x, 0.018, z, 0.61 * s, 0.52 * s, 0, 0xf7cd80, 0, 7);
    at(x, z);
    const sand = 0xe6ae63,
      edge = 0xffdd92;
    const tower = (u, w, h, r) => {
      const X = x + u * s,
        Z = z + w * s;
      turn(
        X,
        0,
        Z,
        r * s,
        r * s,
        [
          [0.014, 1.36, 0xb77743],
          [0.091 * s, 1.12, sand],
          [h * s * 0.76, 0.9, sand],
          [h * s * 0.84, 1.045, edge],
          [h * s, 1, edge],
          [h * s + 0.006, 0.71, 0xc07e46],
        ],
        12,
      );
      for (let j = 0; j < 6; j++) {
        const a = (tau * j) / 6;
        board(
          X + 0.79 * r * s * cos(a),
          h * s - 0.01,
          Z + 0.79 * r * s * sin(a),
          r * s * 0.51,
          s * 0.068,
          r * s * 0.51,
          edge,
          0.012,
          a,
        );
      }
      bead(X, h * s * 0.61, Z + 0.96 * s * r, 0.027 * s, 0.057 * s, 0.012 * s, 0x986036);
    };
    board(x, 0.018, z, 0.51 * s, 0.26 * s, 0.44 * s, sand, 0.062);
    board(x, 0.217 * s, z, 0.54 * s, 0.084 * s, 0.45 * s, edge, 0.028);
    tower(0, -0.09, 0.577, 0.169);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) tower(a * 0.234, b * 0.194, b > 0 ? 0.286 : 0.36, 0.111);
    // Sunken arch and rim, a twig mast and a swallowtail flag.
    board(x, 0.022, z + 0.226 * s, 0.129 * s, 0.139 * s, 0.018 * s, 0x88502e, 0.008);
    bead(x, 0.15 * s, z + 0.226 * s, 0.065 * s, 0.063 * s, 0.013 * s, 0x88502e);
    const arch = [];
    for (let i = 0; i <= 8; i++)
      arch.push([x + 0.079 * s * cos((i * PI) / 8), (0.15 + 0.077 * sin((i * PI) / 8)) * s, z + 0.24 * s]);
    rod(arch, 0.015 * s, edge, 5);
    rod(
      [
        [x, 0.56 * s, z - 0.09 * s],
        [x + 0.034 * s, 0.936 * s, z - 0.082 * s],
      ],
      0.012 * s,
      oak,
    );
    const flag = (u, h, w) => v(x + u * s, h * s, z + w * s, coral);
    const k = flag(0.03, 0.93, -0.08);
    flag(0.03, 0.787, -0.08);
    flag(0.156, 0.815, -0.014);
    flag(0.156, 0.95, -0.014);
    flag(0.321, 0.919, -0.059);
    flag(0.22, 0.868, -0.037);
    flag(0.32, 0.785, -0.052);
    quad(k, k + 1, k + 2, k + 3);
    tri(k + 3, k + 2, k + 5);
    tri(k + 3, k + 5, k + 4);
    tri(k + 5, k + 2, k + 6);
    for (let j = 0; j < 19; j++) {
      const a = rand(0, tau),
        r = rand(0.37, 0.56) * s;
      bead(x + r * cos(a), 0.034, z + 0.73 * r * sin(a), 0.052, 0.041, 0.037, j % 2 ? edge : sand, 5);
    }
  }
  function pail(x, z) {
    at(x, z);
    turn(
      x,
      0.016,
      z,
      0.124,
      0.124,
      [
        [0, 0.71, 0xb83a39],
        [0.203, 1, coral],
        [0.211, 1.09, marigold],
        [0.239, 1.1, marigold],
        [0.246, 0.88, 0xae382b],
        [0.168, 0.8, 0x7a3030],
      ],
      12,
    );
    const bail = [];
    for (let i = 0; i <= 10; i++)
      bail.push([
        x + 0.136 * cos((i * PI) / 10),
        0.194 + 0.133 * sin((i * PI) / 10),
        z + 0.058 * sin((i * PI) / 10),
      ]);
    rod(bail, 0.012, ivory);
    rod(
      [
        [x + 0.13, 0.03, z + 0.19],
        [x + 0.36, 0.049, z + 0.12],
      ],
      0.026,
      lagoon,
    );
    board(x + 0.113, 0.016, z + 0.19, 0.15, 0.037, 0.135, 0x48b6c5, 0.025, -0.26);
  }

  // Bleached, tide-worn forks. The grain follows the same bends as the limb.
  function driftwood(x, z, angle, s) {
    const u = cos(angle),
      w = sin(angle);
    const q = (a, h, b) => [x + s * (u * a - w * b), s * h * 0.586, z + s * (u * b + w * a)];
    at(x, z, true);
    dab(x, 0.017, z, 0.86 * s, 0.146 * s, angle, 0xbb8356, 0.06, 6);
    at(x, z);
    const limb = [
      q(-0.73, 0.079, 0.08),
      q(-0.49, 0.113, 0.056),
      q(-0.15, 0.086, -0.026),
      q(0.18, 0.113, -0.093),
      q(0.53, 0.074, 0),
      q(0.81, 0.091, 0.086),
    ];
    rod(
      limb,
      [0.045, 0.093, 0.118, 0.097, 0.069, 0.023].map((r) => s * r * 0.85),
      0xb48050,
      9,
    );
    for (const side of [-1, 1]) {
      const k = side > 0 ? 3 : 2;
      const fork = [
        limb[k],
        q(0.26 * side, 0.142, 0.071 * side),
        q(0.41 * side, 0.223, 0.21 * side),
        q(0.61 * side, 0.216, 0.268 * side),
      ];
      rod(fork, [0.067 * s, 0.053 * s, 0.038 * s, 0.016 * s], 0xddaa70);
      rod([fork[2], q(0.433 * side, 0.247, 0.117 * side)], [0.024 * s, 0.012 * s], 0xe1bd86);
    }
    for (let i = 0; i < 5; i++) {
      const t = i * 0.62;
      rod(
        limb.map(([x, y, z], j) => {
          const d = 0.85 * s * [0.042, 0.09, 0.118, 0.097, 0.069, 0.021][j];
          return [x - w * d * cos(t), y + d * sin(t), z + u * d * cos(t)];
        }),
        0.012 * s,
        i % 2 ? 0x956037 : 0xecbe85,
        4,
      );
    }
    for (let j = 0; j < 5; j++) {
      const [a, , b] = q(rand(-0.61, 0.51), 0, rand(0.11, 0.23));
      bead(a, 0.028, b, 0.054, 0.04, 0.039, 0xdfba8c, 6);
    }
  }

  // Seashore House. The two visible roof corners overhang walkable sand
  // behind the shop, so the wall itself starts one row further south.
  function seashoreHouse(x, z) {
    brush.buildings?.push([x, z]);
    at(x, z);
    const pine = 0x185564,
      blue = 0x285976,
      plaster = 0xffdf99;
    const plank = (dx, y, dz, ...style) => board(x + dx, y, z + dz, ...style);
    const pole = (dx, dy, dz, h, r, c) =>
      rod(
        [
          [x + dx, dy, z + dz],
          [x + dx, dy + h, z + dz],
        ],
        r,
        c,
        10,
      );
    plank(0, 0, -1.32, 4.58, 0.29, 1.59, oak, 0.081);
    plank(0, 0.21, -1.32, 4.52, 1.94, 1.56, plaster, 0.075);
    for (let i = 0; i < 13; i++) {
      const h = 0.275 + i * 0.143;
      const c = i < 3 ? lagoon : pick([0xffda8a, 0xf1bc78, 0xffd48e]);
      for (const side of [-1, 1]) plank(side * 1.395, h, -1.132, 1.77, 0.147, 2.01, c, 0.016);
    }
    for (const side of [-1, 1]) {
      for (const dz of [-2.03, -0.18, 0.205]) {
        const u = 2.106 * side;
        pole(u, 0, dz, 2.19, 0.119, oak);
        for (const h of [0.08, 0.31, 1.73, 1.86]) pole(u, h, dz, 0.081, 0.141, h < 1 ? pine : cane);
        for (const h of [0.32, 0.36, 0.4]) pole(u, h, dz, 0.031, 0.13, ivory);
      }
      // Deep glazed service windows with different colours on each pane.
      const u = 1.316 * side;
      plank(u, 0.71, -0.083, 1.225, 1.069, 0.163, pine, 0.048);
      plank(u, 0.782, -0.003, 1.085, 0.914, 0.085, deep);
      for (const a of [-1, 1]) {
        const q = u + 0.254 * a;
        plank(q, 0.842, 0.048, 0.459, 0.77, 0.045, 0x61c7cd);
        plank(q, 1.314, 0.074, 0.459, 0.297, 0.021, 0x337c9d);
        plank(q, 1.284, 0.095, 0.471, 0.047, 0.046, ivory);
        for (let i = 0; i < 2; i++) {
          const y = 1.13 + i * 0.058;
          rod(
            [
              [x + q - 0.19, y, z + 0.078],
              [x + q + 0.013, y + 0.121, z + 0.078],
            ],
            0.012,
            0xb6eee0,
            4,
          );
        }
        plank(u + a * 0.57, 0.756, 0.059, 0.095, 1.012, 0.14, oak);
      }
      plank(u, 0.815, 0.076, 0.075, 0.866, 0.077, ivory);
      plank(u, 0.68, 0.082, 1.276, 0.112, 0.372, cane);
      plank(u, 0.588, 0.064, 1.104, 0.109, 0.23, oak);
      for (let i = 0; i < 7; i++) {
        const dx = u + (i - 3) * 0.154;
        rosette(x + dx, 0.776, z + 0.181, 0.163, 6);
        if (i % 2 === 0) hibiscus(x + dx, 0.926, z + 0.207, 0.099, i === 2 ? marigold : coral);
      }
      // Brass sconce and a striped ceramic pot of broad tropical leaves.
      const a = side * 0.672;
      plank(a, 1.273, 0.176, 0.162, 0.39, 0.16, oak);
      pole(a, 1.329, 0.304, 0.207, 0.101, 0xffc43d);
      for (const y of [1.291, 1.539]) pole(a, y, 0.304, 0.05, 0.122, pine);
      const px = x + side * 1.81;
      turn(
        px,
        0.01,
        z + 0.288,
        0.221,
        0.221,
        [
          [0, 0.67, deep],
          [0.12, 0.9, lagoon],
          [0.227, 1, ivory],
          [0.288, 1, lagoon],
          [0.323, 1.1, pine],
          [0.372, 1.09, lagoon],
        ],
        12,
      );
      rosette(px, 0.354, z + 0.288, 0.463, 12);
      for (const d of [-1, 1]) hibiscus(px + d * 0.14, 0.633, z + 0.49, 0.111, d === side ? coral : ivory);
    }
    // A bevelled cedar surround and dark recess behind the open threshold.
    plank(0, 0.04, -0.468, 1.332, 1.971, 0.205, oak, 0.071);
    plank(0, 0.042, -0.364, 1.148, 1.838, 0.123, deep, 0.048);
    plank(0, 0.018, -0.296, 0.941, 1.729, 0.038, 0x281e33);
    for (const side of [-1, 1]) {
      plank(side * 0.566, 0.054, -0.15, 0.16, 1.739, 0.508, oak);
      plank(side * 0.51, 0.054, 0.169, 0.071, 1.739, 0.094, cane);
      plank(side * 0.574, 0.117, 0.213, 0.045, 1.647, 0.067, ivory);
      plank(side * 1.357, 0, -0.085, 1.52, 0.308, 0.56, pine);
    }
    for (let i = 0; i < 5; i++) plank((i - 2) * 0.236, 0.005, 0.136, 0.232, 0.047, 0.893, 0xd28b4b, 0.01);
    plank(0, 1.797, 0.186, 1.46, 0.141, 0.328, pine);
    plank(0, 1.911, 0.196, 1.54, 0.083, 0.352, ivory);

    // Curled striped canvas shade above the serving windows.
    for (let j = 0; j < 22; j++) {
      const c = j % 2 ? ivory : 0xe55237;
      for (let i = 0; i <= 5; i++) {
        const t = i / 5,
          dx = (j + t - 11) * 0.208;
        const k = v(x + dx, 2.184, z - 0.028, c, 0.68);
        v(x + dx, 2.139, z + 0.223, c, 0.91);
        v(x + dx, 2.01, z + 0.484, c);
        v(x + dx, 1.896 - 0.06 * sin(PI * t), z + 0.513, c, 0.93);
        v(x + dx, 1.867 - 0.06 * sin(PI * t), z + 0.51, marigold);
        if (i) for (let b = 0; b < 4; b++) quad(k + b - 5, k + b - 4, k + b + 1, k + b);
      }
    }
    // An indigo pitched roof, rolled wave tiles overlapping towards the
    // eaves. Leave a pale line of reflected sky at each course.
    plank(0, 2.058, -0.853, 4.93, 0.163, 2.408, pine, 0.061);
    plank(0, 2.184, -0.853, 5.04, 0.106, 2.487, 0xe7a951);
    const ridge = z - 1.12;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const slope = (u, t, d) => [
          x + u,
          3.273 - 0.166 * (i + t) + d,
          ridge + (side > 0 ? 0.261 : -0.161) * (i + t),
        ];
        const k = next();
        for (const dx of [-2.48, 2.48]) {
          v(...slope(dx, 0, -0.067), deep);
          v(...slope(dx, 1.08, -0.067), deep);
          v(...slope(dx, 1.08, 0.016), blue);
          v(...slope(dx, 0, 0.016), blue);
        }
        for (let j = 0; j < 4; j++) {
          const l = (j + 1) % 4;
          if (side === 1) quad(k + j, k + j + 4, k + l + 4, k + l);
          else quad(k + j, k + l, k + l + 4, k + j + 4);
        }
        for (let j = 0; j < 25; j++) {
          const u = (j - 12) * 0.196;
          const tile = pick([0x635aa0, 0x745da0, 0x595897, 0x63528c, 0x6866aa]);
          const c = mix(tile, i < 2 ? 0x9996de : 0x253463, 0.11 * abs(i - 2));
          for (let l = 0; l <= 6; l++) {
            const a = (l * PI) / 6,
              h = 0.025 + 0.061 * sin(a),
              dx = u - 0.098 * cos(a);
            const p = v(...slope(dx, -0.072, h), c, 0.62);
            v(...slope(dx, 0.88, h + 0.018), c, 1.06);
            v(...slope(dx, 1.051, h + 0.028), mix(c, 0xcfc0ff, 0.24));
            v(...slope(dx, 1.086, -0.018), c, 0.51);
            if (l)
              for (let q = p; q < p + 3; q++)
                if (side === 1) quad(q - 4, q - 3, q + 1, q);
                else quad(q - 4, q, q + 1, q - 3);
          }
        }
      }
      const u = x + side * 2.437;
      const k = v(u, 2.2, ridge - 0.966, pine);
      v(u, 3.32, ridge, blue);
      v(u, 2.2, ridge + 1.56, pine);
      if (side > 0) tri(k, k + 1, k + 2);
      else tri(k, k + 2, k + 1);
      rod(
        [
          [u, 2.247, ridge - 0.994],
          [u, 3.362, ridge],
          [u, 2.247, ridge + 1.63],
        ],
        0.095,
        0x494471,
        9,
      );
      for (const dz of [-0.966, 1.567])
        rod(
          [
            [u, 2.284, ridge + dz],
            [u, 3.32, ridge],
          ],
          0.041,
          ivory,
        );
    }
    rod(
      [
        [x - 2.53, 3.354, ridge],
        [x + 2.53, 3.354, ridge],
      ],
      0.112,
      0x504776,
      12,
    );
    for (let j = -7; j <= 7; j++)
      rod(
        [
          [x + j * 0.33 - 0.15, 3.354, ridge],
          [x + j * 0.33 + 0.15, 3.354, ridge],
        ],
        0.132,
        0x8572a7,
        10,
      );
    // Glazed breakers rise from the shoulders of the shell. Bed the
    // broad backs into the rolls, then pick out the curls in sea glass.
    for (const side of [-1, 1]) {
      const wave = (u, t, lift) => [x + side * u, 3.273 - 0.166 * t + lift, ridge + 0.261 * t];
      const curl = [
        [0.24, 5.34],
        [0.66, 5.13],
        [0.92, 4.67],
        [1.04, 4.02],
        [1.16, 3.59],
        [1.32, 3.39],
        [1.5, 3.43],
        [1.64, 3.69],
        [1.69, 4.02],
        [1.64, 4.29],
        [1.53, 4.41],
        [1.43, 4.28],
        [1.41, 4.06],
      ];
      const radii = [
        0.114, 0.153, 0.186, 0.18, 0.168, 0.151, 0.125, 0.108, 0.092, 0.079, 0.066, 0.055, 0.036,
      ];
      rod(
        curl.map(([u, t]) => wave(u, t, 0.084)),
        radii,
        lagoon,
        10,
      );
      rod(
        curl.map(([u, t], i) => wave(u, t, radii[i] + 0.077)),
        [0.027, 0.046, 0.065, 0.062, 0.057, 0.053, 0.049, 0.045, 0.041, 0.037, 0.032, 0.026, 0.018],
        0xb4f3de,
        7,
      );
      rod(
        [
          [0.69, 5.21],
          [1.12, 5.25],
          [1.55, 5.1],
          [1.92, 4.73],
          [2.17, 4.06],
        ].map(([u, t]) => wave(u, t, 0.087)),
        [0.086, 0.11, 0.098, 0.074, 0.018],
        0x56c5c1,
        8,
      );
    }
    // Enamel shell crest, copper ribs and pearl over the door.
    const cy = 2.48,
      cz = z + 0.48;
    for (const [r, d, c] of [
      [0.479, 0, pine],
      [0.425, 0.049, marigold],
      [0.368, 0.097, lagoon],
    ])
      rod(
        [
          [x, cy, cz + d - 0.101],
          [x, cy, cz + d],
        ],
        r,
        c,
        32,
      );
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.265;
      const p = (t) => [
        x + 0.28 * sin(a) * t,
        cy - 0.181 + (0.123 + 0.277 * cos(a)) * t,
        cz + 0.114 + 0.102 * sin(t * PI),
      ];
      rod([p(0), p(0.48), p(0.91), p(1)], [0.017, 0.053, 0.058, 0.032], i % 2 ? 0xffdfa0 : ivory, 8);
    }
    bead(x, cy - 0.167, cz + 0.177, 0.089, 0.093, 0.059, ivory);
  }

  function shell(x, z, r, star) {
    const a = rand(0, tau),
      c = pick(star ? [0xfd7643, 0xf6a339] : [0xffb79c, ivory, 0xf29775]);
    at(x, z, true);
    dab(x - 0.027, 0.017, z, r * 1.07, r * 0.67, a, 0xc18b5d);
    at(x, z);
    if (star) {
      const k = v(x, 0.023 + r * 0.34, z, 0xffc264);
      for (let j = 0; j < 10; j++) {
        const t = a + (j * PI) / 5,
          h = r * (j % 2 ? 0.39 : 1);
        v(x + h * cos(t), 0.021, z + h * sin(t), c);
      }
      for (let j = 0; j < 10; j++) tri(k, k + 1 + ((j + 1) % 10), k + 1 + j);
    } else {
      const k = v(x, 0.02, z, 0xcb8058);
      for (let j = 0; j <= 12; j++) {
        const b = a + (j - 6) * 0.18,
          h = j % 2 ? 0.76 : 1;
        const p = v(x + r * cos(b) * 0.61, 0.017 + h * r * 0.47, z + r * sin(b) * 0.61, c, h);
        v(x + r * cos(b) * 1.32, 0.024, z + r * sin(b) * 1.32, ivory, h);
        if (j) {
          tri(k, p, p - 2);
          quad(p - 2, p, p + 1, p - 1);
        }
      }
    }
  }
  function beachcombing() {
    for (let i = 0; i < 4450; i++) {
      const x = rand(6, 36),
        z = rand(0, i < 3200 ? 25 : 60),
        d = distance(x, z);
      if (d < 0.33 || map.solid(Math.round(x), Math.round(z))) continue;
      at(x, z, true);
      const patch = surface(x, z);
      if (random() < 0.26) {
        // Slender sand ripples, warmer on their lee side.
        const r = rand(0.137, 0.46),
          a = 0.28 * sin(2 * z + x);
        dab(x, 0.012, z, r, 0.031, a, mix(patch, oak, 0.16), 0.071, 5);
        dab(x, 0.014, z + 0.036, r * 0.87, 0.019, a, mix(patch, ivory, 0.51), 0.06, 5);
      }
      const grains = rand(2, 6);
      for (let j = 0; j < grains; j++) {
        const u = x + rand(-0.21, 0.21),
          w = z + rand(-0.107, 0.107);
        const h = rand(0.013, 0.064),
          c = mix(patch, pick([ivory, ivory, oak]), rand(0.17, 0.51));
        dab(u, 0.013 + random() * 0.003, w, h, h * 0.7, rand(0, tau), c, 0, 2);
      }
      if (
        d < 1.35 &&
        random() < 0.14 &&
        clear(x, z, 0.52) &&
        !mats.some(([u, w]) => abs(x - u) < 0.66 && abs(z - w) < 1.24)
      )
        shell(x, z, rand(0.062, 0.159), random() < 0.31);
    }
    // Eroded, intermittent footprints lead up from the landing and turn
    // towards the house. Each print is a heel and a wider ball of the foot.
    for (const [x, z, u, w] of [
      [20.44, 23.2, 21.9, 18.9],
      [18.67, 21.84, 16, 17],
      [13.23, 9.65, 12.04, 5.8],
      [21, 5.38, 18.61, 0.17],
      [27.66, 46.76, 26.2, 44],
      [31.92, 4.7, 29.43, 1.11],
      [24, 12.27, 28.44, 9.51],
    ]) {
      const a = Math.atan2(w - z, u - x),
        n = hypot(w - z, u - x) / 0.387;
      for (let i = 0; i < n; i++) {
        if (random() < 0.19) continue;
        const s = i % 2 ? 0.105 : -0.105;
        const X = lerp(x, u, i / n) - sin(a) * s,
          Z = lerp(z, w, i / n) + cos(a) * s;
        at(X, Z, true);
        const c = mix(surface(X, Z), 0xb57543, rand(0.28, 0.54));
        dab(X, 0.018, Z, 0.073, 0.06, a + s, c);
        dab(X - 0.093 * cos(a), 0.018, Z - 0.093 * sin(a), 0.045, 0.042, a, c);
      }
    }
    for (const [x, z] of [
      [9.45, 2.5],
      [15.51, 4.45],
      [26.49, 2.55],
      [32.53, 2.45],
      [32.5, 11.54],
      [30.46, 15.52],
      [14.5, 18.54],
      [31.54, 30.47],
      [28.51, 43.55],
      [26.53, 46.54],
      [7.51, 42.55],
      [20.5, 52.49],
      [21.48, 56.48],
    ]) {
      at(x, z);
      const c = pick([0xff6562, 0xffac53, 0xffe7c4]);
      for (let j = 0; j < 16; j++) {
        const a = 2.4 * j,
          r = rand(0, 0.56),
          u = x + r * cos(a),
          w = z + r * 0.68 * sin(a);
        if (distance(u, w) < 0.49 || !clear(u, w, 0.66)) continue;
        const h = rand(0.133, 0.316) * (1 - 0.86 * r);
        rosette(u, 0.008, w, h, 7);
        if (j % 3 === 0) hibiscus(u, h * 0.65, w + 0.037, h * 0.37, c);
      }
    }
  }

  // Loose runners of sea purslane trail out from the flower patches.
  // Keep the pointed blades close to the sand along the walking lanes.
  function runners(x, z, a, length) {
    const u = cos(a),
      w = sin(a);
    for (let j = 0; j < length * 18; j++) {
      const t = rand(-1, 1),
        d = length * t * 0.5,
        b = sin(4 * d) * 0.16 + rand(-0.23, 0.23);
      const X = x + u * d - w * b,
        Z = z + w * d + u * b;
      if (
        distance(X, Z) < 0.51 ||
        !clear(X, Z, 0.58) ||
        mats.some(([p, q]) => abs(X - p) < 0.64 && abs(Z - q) < 1.19)
      )
        continue;
      const k = 0.74 - 0.48 * abs(t) + random() * 0.32;
      at(X, Z, true);
      dab(X, 0.014, Z, 0.247 * k, 0.113 * k, a, 0xd2a262, 0.024, 5);
      at(X, Z);
      for (let i = 0; i < 5; i++) {
        const theta = 2.4 * i + t,
          h = rand(0.071, 0.153) * k;
        const dx = h * cos(theta),
          dz = h * sin(theta);
        const p = v(X, 0.013, Z, 0x395334);
        v(X + dx * 0.37 - dz * 0.25, 0.014 + 0.57 * h, Z + dz * 0.37 + dx * 0.25, 0x6d9b30);
        v(X + dx * 0.37 + dz * 0.25, 0.014 + 0.57 * h, Z + dz * 0.37 - dx * 0.25, 0x93b640);
        v(X + dx, h + 0.019, Z + dz, 0xcedd68);
        tri(p, p + 1, p + 2);
        tri(p + 1, p + 3, p + 2);
      }
      if (j % 4 === 0) {
        leaf(X, 0.011, Z, a + t, 0.192 * k, 0.042, 0.074 * k, 0x61983d);
        leaf(X, 0.011, Z, a + t + 2.3, 0.159 * k, 0.053, 0.06 * k, 0x9fbc42);
        hibiscus(X, 0.105 * k, Z, 0.077 * k, j % 3 ? ivory : 0xff9372);
      }
    }
  }

  for (const rock of rocks) reef(...rock);
  for (const stack of ledges) ledge(...stack);
  for (const shade of umbrellas) parasol(...shade);
  for (const mat of mats) lounger(...mat);
  for (const { x, z } of map.warps) seashoreHouse(x, z);
  for (const { x, z } of map.signs) {
    // Other background events here are buried items.
    if (!map.solid(x, z)) continue;
    sign(x, z);
    at(x, z);
    for (const side of [-1, 1]) rosette(x + 0.23 * side, 0.009, z + 0.08, 0.176);
  }
  castle(24.5, 17.5, 1);
  pail(25.44, 17.51);
  castle(31.5, 7.5, 0.85);
  castle(26.5, 32.5, 0.78);
  pail(27.43, 32.51);
  driftwood(16.72, 22.53, 0.097, 1.08);
  driftwood(28.29, 18.52, -0.16, 0.79);
  driftwood(33.52, 8.45, 1.34, 0.98);
  driftwood(10.53, 12.13, 1.29, 0.75);
  driftwood(30.64, 33.45, 0.116, 0.69);
  driftwood(27.33, 47.44, 0.04, 0.91);
  driftwood(19.43, 58.53, -0.132, 1.02);
  beachcombing();
  for (const side of [-1, 1]) {
    const x = 12 + side * 2.164;
    at(x, 4.78);
    palm(x, 0, 4.78, side < 0 ? 2.78 : 2.72, side, true);
    for (let j = 0; j < 9; j++) {
      const u = x + 0.223 * cos(j * 2.4),
        w = 4.76 + 0.44 * sin(j * 2.4);
      rosette(u, 0.01, w, rand(0.27, 0.48));
      if (j % 2) hibiscus(u, 0.29, w + 0.12, 0.118, pick([coral, ivory, marigold]));
    }
  }
  sunhat(14.19, 9.64, coral);
  sunhat(21.81, 13.53, deep);
  sunhat(17.19, 52.55, lagoon);
  sunhat(25.81, 19.58, coral);
  sandals(13.43, 10.56, lagoon);
  sandals(23.54, 9.47, coral);
  sandals(25.45, 20.52, lagoon);
  sandals(29.6, 32.52, coral);
  for (const bed of [
    [9.56, 2.14, 1.03, 3.2],
    [15.72, 3.93, -0.74, 2.3],
    [20.33, 1.31, 0.4, 2.7],
    [27.54, 2.2, -0.3, 3.81],
    [32.44, 2.48, 0.5, 4.39],
    [32.24, 10.62, 1.68, 3.5],
    [30.44, 15.33, -1.22, 2.9],
    [13.66, 18.42, 0.36, 2.81],
    [17.13, 22.76, 0.21, 1.99],
    [26.22, 21.57, -0.25, 1.72],
    [31.36, 30.92, 0.78, 2.46],
    [7.76, 42.28, -0.48, 1.69],
    [28.29, 43.87, 1.46, 2.16],
    [26.09, 46.61, 0.54, 1.68],
    [20.19, 52.48, 0.33, 2.25],
    [21.39, 56.75, -0.65, 2.3],
  ])
    runners(...bed);

  // Supply a complete outdoor terrain pass on this brush only. A default
  // meadow would intersect the sea at y=0 and cover it with grass blades.
  function terrain() {
    if (!cells.size) return;
    finish();
  }
  if (brush.terrain) brush.terrain = terrain;
  terrain();
}
