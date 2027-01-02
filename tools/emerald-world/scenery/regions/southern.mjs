// Southern Island. One stone, bark and undergrowth palette on either side
// of the cut in the trees. Distances are measured between ROM tile centres.
import { smooth, tau, dice, ROCK } from "../natureKit.mjs";

const { sin, cos, floor, round, abs, min, max, hypot } = Math;
export function garden({ T, root, map, tree }) {
  const rand = dice(1953 + map.number),
    pick = rand.pick,
    turn = () => rand(0, tau);
  const paints = new Map(),
    parts = new Map();
  function tint(c) {
    if (c.isColor) return c;
    if (!paints.has(c)) paints.set(c, new T.Color(c));
    return paints.get(c);
  }
  const mix = (a, b, t) => tint(a).clone().lerp(tint(b), t);
  let cell;
  function at(x, z, material = 0) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), material].join();
    if (!parts.has(key)) parts.set(key, { p: [], c: [], i: [], material });
    cell = parts.get(key);
  }
  function point(x, y, z, hue, light = 1) {
    const { r, g, b } = tint(hue);
    cell.c.push(r * light, g * light, b * light);
    return cell.p.push(x, y, z) / 3 - 1;
  }
  const next = () => cell.p.length / 3;
  const tri = (a, b, c) => cell.i.push(a, b, c);
  const quad = (a, b, c, d) => cell.i.push(a, b, c, a, c, d);
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function finish() {
    const paint = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    for (const { p, c, i, material } of parts.values()) {
      if (!i.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      g.setIndex(i);
      g.computeVertexNormals();
      const m = new T.Mesh(g, paint);
      m.userData.fieldMaterial = material;
      root.add(m);
    }
  }

  // Stop the foot of each bluff short of walkable centres and the space
  // between them. A full diagonal gets a little more room than an aisle.
  function clearance(x, z) {
    let room = 3;
    for (let a = round(x) - 2; a <= round(x) + 2; a++)
      for (let b = round(z) - 2; b <= round(z) + 2; b++) {
        if (map.solid(a, b) || map.water(a, b)) continue;
        const u = abs(x - a),
          v = abs(z - b);
        const dx = map.solid(a + Math.sign(x - a), b) ? u : max(0, u - 0.5);
        const dz = map.solid(a, b + Math.sign(z - b)) ? v : max(0, v - 0.5);
        room = min(room, hypot(dx, dz));
      }
    return max(0.02, room - 0.34);
  }

  // Shore schist, cut by bedding planes. The same lobes continue through
  // successive sections, but cracks wander along the exposed seams.
  function stone(x, y, z, w, h, d, iron, lichen = iron, material = ROCK) {
    if (h > 0.26) {
      const q = min(1, clearance(x, z) / (1.13 * max(w, d)));
      w *= q;
      d *= q;
      h *= 0.6 + 0.4 * q;
    }
    const outer = cell;
    at(x, z, material);
    const turn = rand(-0.38, 0.38),
      cs = cos(turn),
      sn = sin(turn);
    const n = w > 0.42 ? 13 : 8,
      p = rand(0, tau),
      q = rand(0, tau),
      lean = rand(-0.19, 0.15);
    const layers =
      h > 0.46
        ? [
            [0.91, -0.26, 0.44],
            [1, 0.12, 0.55],
            [0.94, 0.31, 0.8],
            [0.97, 0.35, 0.54],
            [0.99, 0.39, 0.93],
            [0.88, 0.72, 0.85],
            [0.86, 0.82, 1.02],
            [0.77, 0.92, 0.87],
            [0.53, 0.99, 1.04],
          ]
        : [
            [0.91, -0.32, 0.56],
            [1, 0.24, 0.72],
            [0.86, 0.7, 0.91],
            [0.56, 0.94, 1],
          ];
    let previous;
    for (const [r, t, l] of layers) {
      const base = next();
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          c = cos(a),
          s = sin(a),
          vein = sin(3 * a + p) + 0.49 * sin(5 * a + q);
        const f = r * (1 + 0.089 * vein + 0.027 * sin(2 * a + t * 9 + q));
        const u = w * (c * f + lean * t),
          v = d * (s * f + 0.1 * t * cos(p));
        const rise = h * (t + r * (0.087 * c + 0.049 * vein + 0.027 * sin(q + 4 * a + 2 * t)));
        const crown = smooth(0.62, 0.92, t + 0.12 * vein);
        point(
          x + cs * u - sn * v,
          y + rise,
          z + cs * v + sn * u,
          mix(iron, lichen, crown),
          l * (1 + 0.076 * vein),
        );
      }
      if (previous != null) join(previous, base, n);
      previous = base;
    }
    const top = point(x + w * lean, y + h, z, lichen, 1.05);
    for (let i = 0; i < n; i++) tri(previous + i, top, previous + ((i + 1) % n));
    cell = outer;
  }

  // Use parallel transported sections on the roots and the mooring lines.
  function sweep(nodes, hue, n = 6, ridge = 0) {
    let u = new T.Vector3(1, 0, 0);
    let last;
    nodes.forEach(([x, y, z, r], j) => {
      const a = nodes[max(j - 1, 0)],
        b = nodes[min(j + 1, nodes.length - 1)];
      const axis = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (abs(u.dot(axis)) > 0.94) u.set(0, 0, 1);
      const v = axis.clone().cross(u).normalize();
      u = v.clone().cross(axis);
      const start = next();
      for (let i = 0; i < n; i++) {
        const p = (i * tau) / n,
          l = 1 + ridge * cos(i * 2.6 + 0.31 * j);
        const h = r * cos(p) * l,
          k = r * sin(p) * l;
        point(x + u.x * h + v.x * k, y + u.y * h + v.y * k, z + u.z * h + v.z * k, hue, l * l);
      }
      if (last != null) join(start, last, n);
      last = start;
    });
  }

  // A folded leaf curls down from its central vein. Change the curl,
  // colour break and width for the petals, beach plants and shade ferns.
  function leaf(x, y, z, a, len, rise, bend, wide, c0, c1) {
    const u = cos(a),
      v = sin(a),
      j = next();
    point(x, y, z, c0, 0.68);
    for (const side of [-1, 0, 1]) {
      const d = wide * side;
      point(
        x + u * len * 0.52 - v * d,
        y + rise * 0.56 + bend + 0.26 * abs(d),
        z + v * len * 0.52 + u * d,
        mix(c0, c1, 0.42),
        side < 0 ? 0.86 : 1.1,
      );
    }
    point(x + u * len, y + rise, z + v * len, c1);
    quad(j, j + 2, j + 4, j + 1);
    quad(j, j + 3, j + 4, j + 2);
  }
  function fan(x, y, z, r, n = 10, dark = 0x175e51, pale = 0x9ecc56) {
    if (y < 1.2 && r > 0.18) r = min(r, max(0.178, clearance(x, z) + 0.05));
    const start = turn();
    for (let i = 0; i < n; i++) {
      const t = i / n,
        k = r * rand(0.8, 1.19);
      leaf(
        x,
        y,
        z,
        start + i * 2.4,
        k * (1 - 0.63 * t),
        k * (0.09 + 0.81 * t),
        k * (0.24 - 0.2 * t),
        k * 0.148,
        dark,
        mix(dark, pale, 0.35 + 0.65 * t),
      );
    }
  }
  function orchid(x, y, z, r, petal = 0xffefcc) {
    const p = turn();
    for (let i = 0; i < 6; i++)
      leaf(x, y, z, p + (i * tau) / 6, r, 0.36 * r, 0.24 * r, 0.39 * r, 0xf59853, petal);
    for (let i = 0; i < 4; i++)
      leaf(x, y, z, p + 0.5 + i * 1.57, 0.53 * r, 0.72 * r, 0.03 * r, 0.33 * r, 0xffc950, 0xfffed6);
  }
  function drift(x, y, z, r, shade = false) {
    for (let i = 0; i < 8; i++) {
      const q = turn(),
        a = x + r * rand() * 0.71 * cos(q),
        b = z + r * rand() * 0.65 * sin(q);
      const s = r * rand(0.23, 0.412);
      fan(a, y, b, s, 8, 0x186651, shade ? 0x9cc96c : 0xd4e955);
      if (i % 3 !== 2)
        orchid(
          a,
          y + s * 0.79,
          b,
          s * 0.42,
          shade ? pick([0xc4c8ff, 0xf5f2ff, 0xb8edff]) : pick([0xffb245, 0xffd789, 0xfff5e0]),
        );
    }
  }

  // Fan-shaped foliage with a curl just above the water. The blades are
  // wider in the damp shade of a rock than on the upper, windswept ledges.
  function sedge(x, y, z, r, dark, light) {
    at(x, z);
    for (let j = 0; j < 15; j++) {
      const a = j * 2.4 + turn(),
        u = cos(a),
        v = sin(a);
      const h = r * rand(0.28, 0.98),
        w = h * rand(0.21, 0.93),
        n = r * rand(0.04, 0.093);
      leaf(
        x + 0.13 * r * u,
        y,
        z + 0.13 * r * v,
        a,
        w,
        h,
        0.062 * r,
        n,
        dark,
        mix(dark, light, rand(0.36, 1)),
      );
    }
  }
  // The island is cut off from the rest of the cartridge. Carry a wooded
  // slope out over the north edge, including behind the high camera.
  function ridge() {
    for (let i = 0; i <= 7; i++)
      for (let j = 0; j <= 5; j++) {
        const a = -2 + i * 4.7,
          b = -0.36 - j * 4.81;
        at(a, b);
        const k = next();
        for (let h = 0; h <= 1; h++)
          for (let v = 0; v <= 1; v++) {
            const x = a + 4.7 * v,
              z = b - 4.81 * h;
            point(x, -0.113 - 0.084 * z + 0.091 * sin(0.941 * x + z), z, 0x246558);
          }
        quad(k, k + 1, k + 3, k + 2);
      }
    for (let j = 0; j < 3; j++)
      for (let i = 0; i <= 9; i++)
        tree(i * 3.23 + rand(-0.98, 0.98), -5.4 - 5.21 * j + rand(-1, 1), rand(1.56, 2.04));
  }

  // Rolled banks below the tree line. Frost the top in moss, then break
  // the contour with the silhouettes of individual leaf clusters.
  function bank(x, z, r, fresh = false) {
    r = min(r, 0.84 * clearance(x, z));
    const h = r * rand(0.4, 0.78);
    stone(x, -0.06, z, r, h, r * rand(0.7, 1.1), 0x174444, fresh ? 0x679544 : 0x32754d, 0);
    for (let j = 0; j < 8; j++) {
      const a = j * 2.4,
        d = rand(0.25, 0.99);
      const u = x + r * d * cos(a),
        v = z + r * d * sin(a) * 0.84;
      fan(
        u,
        h * (1.01 - 0.49 * d * d) - 0.1,
        v,
        r * rand(0.31, 0.61),
        10,
        pick([0x084855, 0x114c44, 0x1a5744]),
        fresh ? 0xaedc54 : pick([0x5eac6b, 0x65b149, 0x9bc54b]),
      );
    }
  }

  // Broad buttresses on the older trees curl out over the mulch. Keep
  // tapering bores buried at the ends and wrap the roots in ferns.
  function elder(x, z, s) {
    tree(x, z, s);
    at(x, z);
    const bark = 0x71403a;
    const k = s * 0.85;
    for (let i = 0; i < 7; i++) {
      const a = turn(),
        u = k * cos(a),
        v = k * sin(a);
      sweep(
        [
          [x, 0.92 * k, z, 0.18 * k],
          [x + 0.14 * u, 0.38 * k, z + 0.13 * v, 0.16 * k],
          [x + 0.39 * u, 0.13 * k, z + 0.33 * v, 0.134 * k],
          [x + 0.71 * u + 0.16 * v, 0.085 * k, z + 0.7 * v - 0.16 * u, 0.078 * k],
          [x + u, -0.05, z + v, 0.027 * k],
        ],
        bark,
        8,
        0.13,
      );
      fan(x + 0.52 * u, 0.014, z + 0.48 * v, 0.28 * k, 9);
    }
  }
  // Swept trunk bends over the trail. A fringe of hanging rootlets, with
  // small pale bracts on a few strands, catches the light under the crown.
  function bower(x, z, side, s) {
    at(x, z);
    const b = 0x794a3a;
    function limb(pts) {
      sweep(
        pts.map(([u, h, v, r]) => [x + side * s * u, h * s, z + v * s, r * s]),
        b,
        11,
        0.135,
      );
    }
    limb([
      [0, -0.2, 0, 0.54],
      [-0.2, 0.53, 0.07, 0.39],
      [-0.14, 1.38, 0, 0.3],
      [0.34, 2.22, 0.14, 0.27],
      [1.09, 2.65, 0.15, 0.21],
      [1.84, 2.82, 0, 0.15],
      [2.6, 3.12, -0.14, 0.05],
    ]);
    limb([
      [0.03, 1.62, 0, 0.21],
      [-0.31, 2.28, -0.11, 0.2],
      [-1.06, 2.85, 0, 0.07],
    ]);
    for (let i = 0; i < 15; i++) {
      const t = rand(0.24, 2.34),
        h = (2.2 + 0.43 * t) * s,
        a = x + side * s * t,
        u = z + s * (0.15 - 0.074 * t) + rand(-0.16, 0.16);
      const k = s * rand(0.22, 0.74);
      fan(a, h - 0.025, u, rand(0.28, 0.48) * s, 10);
      if (i % 2) continue;
      sweep(
        [
          [a, h, u, 0.021],
          [a + 0.04, h - k * 0.5, u + 0.03, 0.014],
          [a - 0.035, h - k, u + 0.08, 0.008],
        ],
        0x526435,
        5,
      );
      for (let j = 0; j < 6; j++)
        leaf(
          a,
          h - (0.22 + 0.15 * j) * k,
          u + 0.05,
          j * 2.5,
          0.09 * s,
          -0.11 * s,
          0.02,
          0.046,
          j > 2 ? 0x988fd3 : 0x4b9361,
          j > 2 ? 0xfff1ff : 0xc2d860,
        );
    }
  }

  function trail(points, r) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [u, v] = points[i],
        len = hypot(u - x, v - z);
      for (let j = 0; j < len * 5; j++) {
        const t = rand(),
          d = (rand() > 0.5 ? 1 : -1) * r * rand(0.79, 1.21);
        const a = x + (u - x) * t - (d * (v - z)) / len,
          b = z + (v - z) * t + (d * (u - x)) / len;
        if (map.solid(round(a), round(b)) || map.bank(a, b) < 0) continue;
        at(a, b, 1);
        const k = rand(0.036, 0.106);
        stone(a, 0.002, b, k, 0.49 * k, k * 0.66, 0xc39463, pick([0xf6d89c, 0xd9ae78, 0xe99958]));
        if (rand() < 0.5) fan(a, 0, b, rand(0.12, 0.22), 5, 0x518641, 0xc7db51);
      }
    }
  }
  return {
    at,
    point,
    next,
    tri,
    quad,
    join,
    finish,
    mix,
    rand,
    pick,
    turn,
    stone,
    sweep,
    fan,
    ridge,
    sedge,
    orchid,
    drift,
    bank,
    elder,
    bower,
    trail,
  };
}
