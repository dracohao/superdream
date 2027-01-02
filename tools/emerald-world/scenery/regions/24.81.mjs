// Sky Pillar 3F • the wind dial
export const name = "Sky Pillar 3F";
export const indoor = true;

export default function skyPillar({ T, root, map, random }) {
  const { width, height, tile, solid, warps, firstVisit } = map;
  const { PI, floor, min, max, abs, sin, cos, hypot, exp, sqrt } = Math;
  const tau = 2 * PI,
    sides = [-1, 1];
  const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const lerp = (a, b, t) => a + (b - a) * t;
  const range = (a, b) => lerp(a, b, random());
  const smooth = T.MathUtils.smoothstep;
  const colors = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const shade = (c, k) => paint(c).clone().multiplyScalar(k);
  const mix = (c, d, k) =>
    paint(c)
      .clone()
      .lerp(paint(d), max(0, min(1, k)));
  const ink = 0x101832,
    lapis = 0x263560,
    dusk = 0x504d7c,
    slate = 0x556985;
  const deep = 0x123c50,
    pine = 0x105456,
    jade = 0x21897b,
    patina = 0x5eb99c,
    foam = 0xb4ebcb;
  const clay = 0x854330,
    copper = 0xbd7137,
    brass = 0xe1a144,
    gold = 0xffcb64,
    wheat = 0xffe699;
  const ivory = 0xffefcd,
    gleam = shade(0xffeda4, 1.85),
    opal = shade(0x66ffef, 1.64);

  // Work in the local plane of each bay. Normals span the rings of a
  // turned surface, but break at stone joints and at cut metal edges.
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide });
  let pos = [],
    rgb = [],
    ix = [];
  let ox = 0,
    oz = 0,
    ca = 1,
    sa = 0;
  function bay(x, z, angle, fn) {
    const prev = { ox, oz, ca, sa };
    ox = x;
    oz = z;
    ca = cos(angle);
    sa = sin(angle);
    fn();
    ox = prev.ox;
    oz = prev.oz;
    ca = prev.ca;
    sa = prev.sa;
  }
  function v(x, y, z, c, k = 1) {
    const p = paint(c);
    rgb.push(k * p.r, k * p.g, k * p.b);
    return pos.push(ox + ca * x + sa * z, y, oz + ca * z - sa * x) / 3 - 1;
  }
  const next = () => pos.length / 3;
  function face(c, ...pts) {
    const a = next();
    for (const [x, y, z, d = c, k = 1] of pts) v(x, y, z, d, k);
    for (let i = 2; i < pts.length; i++) ix.push(a, a + i - 1, a + i);
  }
  function join(a, b, n, loop = true) {
    for (let i = 0; i < (loop ? n : n - 1); i++) {
      const j = (i + 1) % n;
      ix.push(a + i, b + i, b + j, a + i, b + j, a + j);
    }
  }
  function fan(a, b, n) {
    for (let i = 0; i < n; i++) ix.push(a + i, b, a + ((i + 1) % n));
  }
  function finish(label) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    pos = [];
    rgb = [];
    ix = [];
  }
  function turn(x, z, rows, n = 10, ratio = 1, phase = 0) {
    for (const [j, [y, r, c]] of rows.entries()) {
      const b = next();
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n + phase;
        v(x + r * cos(a), y, z + ratio * r * sin(a), c);
      }
      if (j) join(b - n, b, n);
    }
    const [y, , c] = rows.at(-1);
    fan(next() - n, v(x, y, z, c), n);
  }
  function bead(x, y, z, r, h, c, n = 8) {
    const base = next();
    for (const t of [-0.12, 0.35]) {
      const d = t < 0 ? r : r * 0.92;
      for (let i = 0; i < n; i++)
        v(x + d * cos((tau * i) / n), y + t * h, z + d * sin((tau * i) / n), c, t < 0 ? 0.78 : 1);
    }
    join(base, base + n, n);
    const tip = v(x, y - h, z, shade(c, 0.36));
    for (let i = 0; i < n; i++) ix.push(base + ((i + 1) % n), tip, base + i);
    fan(base + n, v(x, y + h, z, mix(c, ivory, 0.52)), n);
  }
  // Parallel-transport a small polygonal section around scrolls and tendrils.
  function wire(path, r, c, n = 5) {
    const points = path.map(([x, y, z]) => new T.Vector3(x, y, z));
    let u = new T.Vector3(0, 0, 1);
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        axis = points[min(points.length - 1, i + 1)]
          .clone()
          .sub(points[max(0, i - 1)])
          .normalize();
      if (abs(axis.dot(u)) > 0.997) u = abs(axis.y) < 0.8 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0);
      const w = axis.clone().cross(u).normalize();
      u = w.clone().cross(axis);
      const b = next(),
        t = i / (points.length - 1);
      const radius = typeof r === "function" ? r(t) : r;
      const color = typeof c === "function" ? c(t) : c;
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          h = cos(a) * radius,
          k = -sin(a) * radius;
        v(p.x + u.x * h + w.x * k, p.y + u.y * h + w.y * k, p.z + u.z * h + w.z * k, color);
      }
      if (i) join(b - n, b, n);
    }
  }
  function hoop(x, y, z, rx, ry, r, c, n = 24) {
    wire(
      list(n + 1, (i) => [x + rx * cos((tau * i) / n), y + ry * sin((tau * i) / n), z]),
      r,
      c,
    );
  }
  // A horizontal run of stone, with the moulding defined in section.
  function ledge(l, r, back, profile, ends = true) {
    const points = profile.slice();
    const [y, , c] = points.at(-1);
    points.push([y, back, c]);
    for (let i = 1; i < points.length; i++) {
      const [h, d, t] = points[i - 1],
        [H, D, C] = points[i];
      face(t, [l, h, d], [r, h, d], [r, H, D, C], [l, H, D, C]);
    }
    if (!ends) return;
    for (const s of sides) {
      const end = points.map(([h, d, t]) => [s < 0 ? l : r, h, d, shade(t, 0.77)]);
      end.unshift([s < 0 ? l : r, points[0][0], back, ink]);
      if (s > 0) end.splice(1, end.length - 1, ...end.slice(1).reverse());
      face(ink, ...end);
    }
  }

  // The six by six void is bounded by different lip and wall metatiles.
  // In 435 the northeast wall uses 241 instead of 242. Scan both layouts.
  const rubble = [],
    pit = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!solid(x, z)) continue;
      const t = tile(x, z);
      if ([0x20f, 0x217, 0x21f].includes(t)) rubble.push({ x, z, t });
      if ([0x238, 0x239, 0x23a, 0x240, 0x241, 0x242, 0x249, 0x24d, 0x24a].includes(t)) pit.push({ x, z });
    }
  const west = min(...pit.map((p) => p.x)) - 0.5,
    east = max(...pit.map((p) => p.x)) + 0.5;
  const north = min(...pit.map((p) => p.z)) - 0.5,
    south = max(...pit.map((p) => p.z)) + 0.5;
  const cx = (west + east) / 2,
    cz = (north + south) / 2,
    span = (east - west) / 2;
  const left = -0.5,
    right = width - 0.5,
    front = height - 0.5;
  const sill = warps[0].z + 0.5;

  // Warm limestone with cloudy mineral stains, a cooler wash below the
  // arches and contact colour around the exact scatter of fallen blocks.
  function stone(x, z) {
    let shadow = 1;
    for (const p of rubble) shadow = min(shadow, 0.31 + 0.69 * smooth(hypot(x - p.x, z - p.z), 0.28, 0.95));
    const edge = min(x - left, right - x, front - z);
    const well = max(abs(x - cx), abs(z - cz)) - span;
    const vein = sin(3.6 * x + 1.83 * z + 0.65 * cos(4 * z - x));
    const patch = sin(x * 1.64 - z * 0.77 + vein * 0.48) * cos(z * 1.52 + 0.3 * sin(x * 3));
    const dust = sin(x * 20 + z * 5) * sin(z * 17 - x * 3);
    const sun = smooth(cos(2.33 * z - 0.62 * x + 0.23 * vein), -0.83, 0.89);
    const stain = 0.48 + 0.165 * patch + 0.091 * vein + 0.135 * dust + 0.18 * sun;
    const wall = smooth(z, sill - 0.2, sill + 1.53);
    let c = mix(0x82a8a2, 0xf2d5a1, stain);
    c = mix(0x528682, c, smooth(min(edge, well), 0.02, 1.16));
    c = mix(0x4d6478, c, 0.25 + 0.75 * wall);
    return shade(
      c,
      shadow * (0.83 + 0.145 * sun + 0.053 * patch + 0.064 * dust) * (0.67 + 0.33 * smooth(edge, 0, 0.53)),
    );
  }
  // Clip broad, offset courses against their neighbouring stones. The
  // bevels are painted into the joints so every fall and bike cell stays
  // planar, including both stones under the central drop from 4F.
  function clip(poly, a, b, d) {
    const result = [];
    let p = poly.at(-1);
    for (const q of poly) {
      const u = p[0] * a + p[1] * b - d,
        w = q[0] * a + q[1] * b - d;
      if (u > 0 !== w > 0) {
        const t = u / (u - w);
        result.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t)]);
      }
      if (w <= 0) result.push(q);
      p = q;
    }
    return result;
  }
  const flags = [];
  function flag(poly, k) {
    if (poly.length >= 3) flags.push({ poly, k });
  }
  function pave(poly, k, joins) {
    // Split the neighbour opposite a cut edge at exactly the same point.
    // Otherwise the 1/768 tile archive rounding can open a hairline seam.
    const cut = [];
    for (let i = 0; i < poly.length; i++) {
      const [x, z] = poly[i],
        [u, w] = poly[(i + 1) % poly.length];
      cut.push([x, z]);
      if (abs(x - u) < 1e-7 || abs(z - w) < 1e-7) continue;
      for (const [a, b] of joins) {
        if ((a - x) * (u - a) > 1e-8 && abs((b - z) * (u - x) - (a - x) * (w - z)) < 1e-7) cut.push([a, b]);
      }
    }
    poly = cut;
    // Tiny remnants at a corner have no room for an inset after packing.
    const area = poly.reduce((sum, [x, z], i) => {
      const [u, w] = poly[(i + 1) % poly.length];
      return sum + x * w - z * u;
    }, 0);
    if (area < 0.025) {
      face(
        ink,
        ...poly
          .slice()
          .reverse()
          .map(([x, z]) => [x, 0, z, stone(x, z), k * 0.84]),
      );
      return;
    }
    // Insert two points along the long edges for chipped joint highlights.
    const corners = poly;
    poly = [];
    for (let i = 0; i < corners.length; i++) {
      const [a, b] = corners[i],
        [d, e] = corners[(i + 1) % corners.length];
      poly.push([a, b]);
      if (hypot(a - d, b - e) > 0.51)
        for (const t of [1 / 3, 2 / 3]) poly.push([lerp(a, d, t), lerp(b, e, t)]);
    }
    const n = poly.length;
    let x = 0,
      z = 0;
    for (const [u, w] of poly) {
      x += u / n;
      z += w / n;
    }
    const pigment = stone(x, z);
    for (const f of [1, 0.963, 0.87, 0.5]) {
      for (const [u, w] of poly) {
        const X = lerp(x, u, f),
          Z = lerp(z, w, f);
        const highlight = 0.5 + 0.47 * sin(1.7 * (u - x) + 0.42 * (w - z));
        const l = f === 1 ? 0.55 : f === 0.963 ? 0.9 + 0.33 * highlight : 1;
        v(X, 0, Z, stone(X, Z), k * l);
      }
      if (f < 1) join(next() - 2 * n, next() - n, n);
    }
    fan(next() - n, v(x, 0, z, pigment, k), n);
  }
  const trim = 0.24,
    W = west - trim,
    E = east + trim,
    N = north - trim,
    S = south + trim;
  const seeds = [];
  for (let j = 0; j < 13; j++)
    for (let i = 0; i < 11; i++) {
      const x = -0.54 + i * 1.36 + (j % 2) * 0.61 + range(-0.31, 0.31);
      const z = 1.74 + j * 0.962 + range(-0.21, 0.21);
      seeds.push([x, z]);
    }
  for (const [x, z] of seeds) {
    let poly = [
      [left, sill],
      [right, sill],
      [right, front],
      [left, front],
    ];
    for (const [u, w] of seeds) {
      const a = u - x,
        b = (w - z) * 1.35;
      if ((!a && !b) || a * a + b * b > 12) continue;
      poly = clip(poly, a, b, (a * (u + x) + b * (w + z)) * 0.5);
    }
    const k = range(0.91, 1.09);
    const mid = clip(clip(poly, 0, 1, S), 0, -1, -N);
    if (!clip(clip(mid, 1, 0, E), -1, 0, -W).length) {
      flag(poly, k);
      continue;
    }
    flag(clip(poly, 0, 1, N), k);
    flag(clip(poly, 0, -1, -S), k);
    flag(clip(mid, 1, 0, W), k);
    flag(clip(mid, -1, 0, -E), k);
  }
  const joins = new Map();
  for (const { poly } of flags)
    for (const [x, z] of poly)
      if (min(abs(x - W), abs(x - E), abs(z - N), abs(z - S)) < 1e-7)
        joins.set(x.toFixed(6) + "," + z.toFixed(6), [x, z]);
  const cuts = [...joins.values()];
  for (const { poly, k } of flags) pave(poly, k, cuts);

  // Flush marquetry runs around the shaft. These are pieces of the floor,
  // with mitred corners, so there is no second plane fighting the stone.
  for (let j = 0; j < 4; j++) {
    const a = (j * PI) / 2;
    bay(cx - span * sin(a), cz - span * cos(a), a, () => {
      const inlay = (u, d, c) => [u * (span + d), 0, -d, c];
      for (const [l, r, c, d] of [
        [0, 0.04, deep, pine],
        [0.168, 0.192, copper, gold],
        [0.192, trim, 0x778c79, 0xaab89f],
      ]) {
        face(c, inlay(-1, l, c), inlay(1, l, c), inlay(1, r, d), inlay(-1, r, d));
      }
      for (let i = -6; i < 6; i++) {
        const p = i / 6,
          q = (i + 1) / 6;
        const a = inlay(p, 0.04, deep),
          b = inlay(q, 0.04, pine);
        const c = inlay(q, 0.168, jade),
          d = inlay(p, 0.168, pine);
        const m = inlay(p + 0.022, 0.104, brass),
          n = inlay(q - 0.022, 0.104, gold);
        const u = inlay((p + q) * 0.5, 0.04, patina),
          w = inlay((p + q) * 0.5, 0.168, patina);
        face(pine, a, m, d);
        face(pine, c, n, b);
        face(pine, a, u, m);
        face(pine, u, b, n);
        face(pine, d, m, w);
        face(pine, w, n, c);
        face(
          brass,
          m,
          inlay((p + q) * 0.5, 0.04, copper),
          n,
          inlay((p + q) * 0.5, 0.168, i % 3 ? wheat : foam),
        );
      }
    });
  }
  finish("Sun-worn flags");

  // Folded blades grow in fans, with one side of each rib catching sun.
  const leafColors = [0x22846b, 0x5da33c, 0x92c943, 0x3aba88, 0xb3d963];
  function spray(x, y, z, size, count = 11, bloom = false) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + range(-0.4, 0.4),
        length = size * range(0.49, 1);
      const dx = cos(a) * length,
        dz = sin(a) * length;
      const up = length * range(0.22, 0.92),
        w = range(0.12, 0.27),
        h = length * range(0.18, 0.36);
      const c = leafColors[floor(random() * leafColors.length)];
      const base = [x, y, z, pine],
        tip = [x + dx, y + up, z + dz, mix(c, wheat, 0.22)];
      const mid = [x + 0.51 * dx, y + 0.7 * up + h, z + 0.51 * dz, c];
      for (const s of sides) {
        const p = [mid[0] + s * w * dz, mid[1] - h * 0.53, mid[2] - s * w * dx, c, s < 0 ? 0.61 : 1.12];
        if (s < 0) {
          face(c, base, p, mid);
          face(c, mid, p, tip);
        } else {
          face(c, base, mid, p);
          face(c, mid, tip, p);
        }
      }
    }
    if (bloom)
      for (let i = 0; i < 4; i++) {
        const X = x + size * 0.54 * cos(2.4 * i),
          Z = z + size * 0.49 * sin(2.4 * i);
        const Y = y + range(0.62, 0.95) * size;
        const r = size * range(0.09, 0.16);
        const color = i % 3 ? 0xff7442 : 0xffb625;
        wire(
          [
            [x, y, z],
            [X, Y - r * 0.68, Z],
          ],
          0.012,
          0x639541,
          3,
        );
        for (let j = 0; j < 5; j++) {
          const a = (tau * j) / 5,
            u = r * cos(a),
            w = r * sin(a);
          face(
            color,
            [X, Y - 0.73 * r, Z, 0xb43727],
            [X + u * 0.8 - w * 0.54, Y, Z + w * 0.8 + u * 0.54],
            [X + u * 1.22, Y + 0.44 * r, Z + w * 1.22, wheat],
            [X + u * 0.8 + w * 0.54, Y, Z + w * 0.8 - u * 0.54],
          );
        }
        bead(X, Y, Z, r * 0.41, r * 0.5, gleam, 5);
      }
  }
  function ivy(x, y, z, len, drift) {
    const n = Math.ceil(len * 8);
    const path = list(n + 1, (i) => [
      x + (drift * i) / n + 0.055 * sin(i * 1.32),
      y - (len * i) / n,
      z + 0.048 * cos(i * 1.2),
    ]);
    wire(path, (t) => 0.023 - 0.015 * t, 0x3d703f, 4);
    for (let i = 1; i <= n; i++) {
      const [u, h, d] = path[i];
      const dx = (i % 2 ? 1 : -1) * range(0.12, 0.22) * (1 - (0.5 * i) / n),
        dz = range(0.02, 0.12);
      const c = leafColors[i % 5];
      const l = [u + dx * 0.16, h - 0.117, d + dz * 0.48],
        r = [u + dx * 0.93, h + 0.024, d + dz * 0.32];
      const p = [u, h, d, pine],
        m = [u + dx * 0.52, h - 0.056, d + dz + 0.025, c],
        t = [u + dx, h - 0.183, d + dz, mix(c, foam, 0.22)];
      if (dx < 0) [l[0], r[0]] = [r[0], l[0]];
      face(c, p, l, m);
      face(c, p, m, r);
      face(c, l, t, m);
      face(c, m, t, r);
    }
  }

  // Pointed arches with a rolled bronze lip. The inner returns are deep
  // enough to read as a tunnel when viewed from either outer gallery.
  function arch(x, y, z, w, h, thick, depth, c, trim, n = 18) {
    function point(a, j) {
      const t = PI * a,
        d = j === 0 ? 0 : j === 1 ? 0.13 : j === 2 ? 0.79 : 1;
      return [
        x + (w + d * thick) * cos(t),
        y + (h + d * thick) * sin(t) * (1 - 0.24 * abs(cos(t))),
        z + (j === 1 || j === 2 ? 0.035 : 0),
      ];
    }
    // Share each rail along the curve. Break the normal where it turns
    // onto the soffit or the outer face of the vault.
    const rail = (j, d, color) => {
      const base = next();
      for (let i = 0; i <= n; i++) {
        const [X, Y, Z] = point(i / n, j);
        v(X, Y, Z - d, color, 0.92 + 0.08 * cos((i * PI) / 2));
      }
      return base;
    };
    join(rail(0, depth, deep), rail(0, 0, shade(c, 0.53)), n + 1, false);
    join(rail(3, 0, mix(c, ivory, 0.14)), rail(3, depth, c), n + 1, false);
    for (let j = 0; j < 3; j++) {
      const color = j === 0 ? trim : j === 1 ? c : shade(c, 0.75);
      join(rail(j, 0, color), rail(j + 1, 0, color), n + 1, false);
    }
  }

  function column(x, z, bottom, h, r, flutes = 0) {
    const f = (t, k, c) => [bottom + t * h, r * k, c];
    turn(
      x,
      z,
      [
        f(0, 1.22, lapis),
        f(0.075, 1.22, deep),
        f(0.108, 1.12, patina),
        f(0.12, 1.04, copper),
        f(0.143, 1.04, gold),
        f(0.18, 0.8, pine),
        f(0.27, 0.74, jade),
        f(0.69, 0.66, deep),
        f(0.78, 0.77, jade),
        f(0.8, 0.9, brass),
        f(0.83, 0.92, wheat),
        f(0.84, 0.96, deep),
        f(0.9, 1.19, patina),
        f(0.94, 1.21, pine),
        f(0.96, 1.27, brass),
        f(1, 1.26, gold),
      ],
      10,
      1,
      PI / 10,
    );
    for (let i = 0; i < flutes; i++) {
      const a = (tau * i) / flutes,
        X = r * cos(a),
        Z = r * sin(a);
      const p = [x + 0.8 * X, bottom + 0.175 * h, z + 0.8 * Z, brass],
        q = [x + 0.77 * X, bottom + 0.78 * h, z + 0.77 * Z, gold];
      const m = [x + 0.86 * X, bottom + 0.43 * h, z + 0.86 * Z, patina];
      for (const s of sides) {
        const e = [x + 0.69 * X + 0.14 * s * Z, bottom + 0.45 * h, z + 0.69 * Z - 0.14 * s * X, jade];
        face(pine, p, ...(s < 0 ? [e, m] : [m, e]));
        face(jade, m, ...(s < 0 ? [e, q] : [q, e]));
      }
    }
  }
  function lance(x, y, z, w, h, c, light) {
    const low = [x, y - h, z, c],
      high = [x, y + h, z, light],
      m = [x, y, z + 0.61 * w, light];
    const l = [x - w, y, z, c],
      r = [x + w, y, z, mix(c, light, 0.57)];
    face(c, low, r, m);
    face(c, m, r, high);
    face(c, low, m, l);
    face(c, l, m, high);
  }

  function portal({ x, z, to }) {
    const up = tile(x, z) === 0x244;
    bay(x, z, 0, () => {
      // A flush threshold at the warp, with stairs entirely behind it.
      const warm = up ? gold : foam;
      for (const [a, b, c, d] of [
        [-0.5, 0.24, slate, deep],
        [0.24, 0.29, brass, warm],
        [0.29, 0.46, pine, jade],
        [0.46, 0.5, brass, wheat],
      ]) {
        face(c, [-0.612, 0, a], [-0.612, 0, b, d], [0.612, 0, b, d], [0.612, 0, a]);
      }
      for (let i = 0; i < 7; i++) {
        const y = (i + 1) * (up ? 0.108 : -0.114),
          top = -0.5 - i * 0.24;
        const c = mix(up ? 0xbf9865 : 0x62978f, up ? 0xfbe1a3 : ink, i / 6);
        const riser = up ? mix(clay, slate, i / 7) : lapis;
        const lip = up ? mix(wheat, ivory, i / 7) : mix(foam, deep, i / 6);
        ledge(
          -0.608,
          0.608,
          top - 0.24,
          [
            [y - 0.123, top, riser],
            [y - 0.034, top, riser],
            [y - 0.027, top, lip],
            [y, top - 0.035, lip],
            [y, top - 0.042, c],
          ],
          false,
        );
        if (!up) face(ink, [-0.61, y + 0.114, top], [0.61, y + 0.114, top], [0.61, y, top], [-0.61, y, top]);
      }
      const high = up ? 0xffbe62 : ink;
      face(
        lapis,
        [-0.61, -1, -2.18],
        [0.61, -1, -2.18],
        [0.61, 1.66, -2.18, high],
        [-0.61, 1.66, -2.18, high],
      );
      // Ridged teal tiles over the stair barrel, with bright standing seams.
      for (let j = 0; j < 5; j++) {
        const d = 0.092 - 0.458 * j;
        arch(0, 1.63, d, 0.607, 0.735, 0.227, 0.46, j % 2 ? pine : deep, jade, 12);
        arch(0, 1.63, d + 0.014, 0.77, 0.899, 0.086, 0.065, jade, patina, 12);
      }
      wire(
        [
          [0, 2.584, -2.26],
          [0, 2.61, 0.25],
        ],
        0.072,
        brass,
        7,
      );
      for (const s of sides) {
        wire(
          [
            [s * 0.74, 1.93, -2.23],
            [s * 0.74, 1.935, 0.23],
          ],
          0.063,
          patina,
        );
        spray(0.51 * s, 2.11, -1.88, 0.42, 13, s < 0);
      }
      turn(
        0,
        -2.04,
        [
          [2.46, 0.26, deep],
          [2.6, 0.24, jade],
          [2.65, 0.197, gold],
          [2.81, 0.18, pine],
          [2.9, 0.26, patina],
          [2.95, 0.22, brass],
          [3.23, 0.05, gold],
        ],
        8,
      );
      bead(0, 3.26, -2.04, 0.074, 0.13, gleam);
      for (const s of sides) {
        const X = s * 0.604;
        const wall = [
          [X, -1, -2.18],
          [X, -1, 0.28],
          [X, 1.68, 0.28, deep],
          [X, 1.68, -2.18, high],
        ];
        face(lapis, ...(s < 0 ? wall.reverse() : wall));
        ledge(min(X, s * 1.19), max(X, s * 1.19), -1.14, [
          [-0.18, 0.43, ink],
          [0.1, 0.43, deep],
          [0.21, 0.43, slate],
          [0.3, 0.39, lapis],
          [1.38, 0.29, pine],
          [1.53, 0.38, patina],
          [1.64, 0.38, deep],
        ]);
        column(s * 0.895, 0.194, 0, 1.65, 0.236, 8);
        wire(
          [
            [s * 0.62, 0, 0.31],
            [s * 0.62, 1.64, 0.31],
          ],
          0.038,
          brass,
        );
        // The three small facing chevrons repeat the rise or descent of
        // the stone treads even when the rear of the arch is off camera.
        for (let i = 0; i < 3; i++) {
          const y = 0.57 + i * 0.249,
            delta = up ? 0.108 : -0.108;
          wire(
            [
              [s * 0.986, y, 0.397],
              [s * 0.895, y + delta, 0.402],
              [s * 0.804, y, 0.397],
            ],
            0.022,
            warm,
          );
        }
      }
      arch(0, 1.63, 0.26, 0.607, 0.736, 0.36, 0.627, deep, brass);
      arch(0, 1.63, 0.39, 0.675, 0.82, 0.276, 0.15, jade, gold);
      arch(0, 1.63, 0.347, 0.954, 1.096, 0.131, 0.59, lapis, patina);
      arch(0, 1.63, 0.246, 0.833, 0.963, 0.166, 0.18, deep, brass);
      for (let j = 0; j < 3; j++) {
        const d = 0.304 - 0.362 * j;
        arch(0, 1.63, d, 1.04, 1.182, 0.079, 0.098, jade, j === 0 ? gold : patina);
      }
      wire(
        [
          [0, 2.876, -0.496],
          [0, 2.892, 0.275],
        ],
        0.069,
        brass,
      );
      for (const s of sides) {
        wire(
          [
            [s * 0.558, 2.584, -0.461],
            [s * 0.566, 2.578, 0.243],
          ],
          0.037,
          brass,
        );
        spray(s * 0.926, 1.601, -0.734, 0.376, 13, s > 0);
      }
      // Upswept, feathered crest around the suspended sunstone.
      for (const s of sides) {
        for (let j = 0; j < 3; j++) {
          const a = [s * 0.133, 2.59 - j * 0.104, 0.415, copper];
          const b = [s * (0.55 + 0.08 * j), 2.643 - j * 0.13, 0.472, jade];
          const t = [s * (1.08 + 0.132 * j), 2.91 - 0.31 * j, 0.318, wheat];
          const d = [s * 0.69, 2.373 - 0.134 * j, 0.466, deep];
          const e = [s * 0.57, 2.521 - 0.131 * j, 0.498, patina];
          const feather = (c, p, q, r) => face(c, p, ...(s < 0 ? [r, q] : [q, r]));
          feather(gold, a, e, b);
          feather(patina, b, e, t);
          feather(pine, d, t, e);
          feather(jade, a, d, e);
          wire([a, b, t], (f) => 0.037 - 0.019 * f, brass);
        }
        wire(
          [
            [s * 1.12, 2.07, 0.32],
            [s * 1.12, 1.78, 0.32],
          ],
          0.017,
          brass,
        );
        bead(s * 1.12, 1.715, 0.32, 0.069, 0.14, up ? gold : patina);
      }
      hoop(0, 2.787, 0.424, 0.304, 0.304, 0.047, gold);
      lance(0, 2.787, 0.438, 0.195, 0.366, up ? clay : jade, up ? gleam : opal);
      bead(0, 2.787, 0.546, 0.081, 0.11, up ? gleam : opal);
      finish(up ? "Ascent to " + to : "Descent to " + to);
    });
  }
  for (const warp of warps) portal(warp);

  // Through the open rose windows, the cloud deck lies several storeys below.
  function rose(y, z, r) {
    hoop(0, y, z, r, r, 0.046, brass);
    for (let i = 0; i < 4; i++) {
      const a = PI * 0.5 * i;
      hoop(0.533 * r * cos(a), y + 0.533 * r * sin(a), z, 0.45 * r, 0.45 * r, 0.027, gold, 14);
    }
    lance(0, y, z + 0.008, 0.18 * r, 0.47 * r, deep, opal);
    for (const s of sides) {
      wire(
        [
          [s * r, y, z],
          [s * 1.21 * r, y - 0.32 * r, z],
          [s * 1.31 * r, y - 0.98 * r, z],
          [s * 1.31 * r, y - 1.78 * r, z],
        ],
        0.04,
        jade,
      );
    }
  }
  for (const X of [1, 5, 9, 13])
    bay(X, 1, 0, () => {
      ledge(-0.925, 0.925, -0.65, [
        [-0.25, 0.48, ink],
        [0.14, 0.48, lapis],
        [0.2, 0.46, brass],
        [0.27, 0.42, pine],
        [0.48, 0.415, jade],
        [0.51, 0.49, deep],
        [0.58, 0.49, patina],
      ]);
      for (const s of sides) {
        column(0.824 * s, -0.06, 0.56, 1.53, 0.121);
        wire(
          [
            [s * 0.29, 0.58, 0.22],
            [s * 0.31, 0.9, 0.22],
            [s * 0.47, 1.31, 0.22],
          ],
          0.033,
          brass,
        );
      }
      arch(0, 2, 0.11, 0.72, 0.77, 0.183, 0.32, deep, gold);
      arch(0, 2, 0.145, 0.856, 0.906, 0.06, 0.069, copper, gold, 14);
      wire(
        [
          [0, 2.18, 0.22],
          [0, 2.775, 0.084],
        ],
        0.042,
        brass,
      );
      bead(0, 2.474, 0.149, 0.082, 0.151, patina, 6);
      for (const s of sides) {
        wire(
          [
            [s * 0.395, 2.02, 0.22],
            [s * 0.621, 2.124, 0.185],
            [s * 0.725, 2.113, 0.115],
          ],
          0.027,
          gold,
        );
        wire(
          [
            [s * 0.32, 0.58, 0.037],
            [s * 0.378, 1.33, 0.088],
            [s * 0.75, 1.514, 0.12],
          ],
          0.036,
          deep,
        );
      }
      rose(1.64, 0.22, 0.548);
      spray(-0.48, 0.55, 0.046, 0.444, 17, true);
      spray(0.51, 0.55, 0.145, 0.331);
      ivy(-0.77, 1.405, 0.204, 0.865, 0.16);
      spray(-0.081, 0.552, 0.247, 0.206, 11);
      spray(0.485, 0.54, -0.3, 0.492, 12, X > 5);
      finish("Morning rose");
    });

  // The west return spans the extra wall tile beside the down stair.
  ledge(left - 0.73, 0.102, 0.15, [
    [-0.65, 1.5, ink],
    [0.13, 1.5, deep],
    [0.24, 1.474, brass],
    [0.28, 1.466, jade],
    [0.57, 1.453, pine],
    [0.62, 1.471, patina],
  ]);
  column(-0.326, 0.925, 0.61, 1.47, 0.244, 8);
  spray(-0.381, 0.61, 1.036, 0.451, 16, true);
  spray(-0.411, 2.045, 0.94, 0.506, 18, true);
  ivy(-0.326, 2.09, 1.193, 1.3, 0.156);
  arch(-0.555, 1.961, 1.157, 0.375, 0.485, 0.141, 0.195, pine, gold, 12);
  finish("West return");

  // Low cutaway on the camera side. The tall pierced gallery sits outboard
  // of the collision boundary, so the outermost lanes remain fully visible.
  function pinnacle(x, z, y, k) {
    turn(
      x,
      z,
      [
        [y, 0.22 * k, deep],
        [y + 0.14 * k, 0.27 * k, patina],
        [y + 0.19 * k, 0.19 * k, brass],
        [y + 0.27 * k, 0.11 * k, gold],
        [y + 0.39 * k, 0.12 * k, pine],
        [y + 0.71 * k, 0.041 * k, jade],
      ],
      8,
    );
    bead(x, y + 0.725 * k, z, 0.068 * k, 0.118 * k, gold, 6);
  }
  for (const s of sides) {
    const X = s < 0 ? left - 0.58 : right + 0.58;
    for (let j = 0; j < 4; j++) {
      const center = 2.69 + j * 3.16;
      bay(X, center, (-s * PI) / 2, () => {
        ledge(
          -1.58,
          1.58,
          -0.53,
          [
            [-7.95, 0.54, ink],
            [-0.53, 0.55, deep],
            [-0.11, 0.58, pine],
            [0.08, 0.58, slate],
            [0.15, 0.58, brass],
            [0.19, 0.56, deep],
            [0.318, 0.56, jade],
            [0.353, 0.536, patina],
            [0.354, 0.465, brass],
            [0.36, 0.434, pine],
            [0.36, 0.043, jade],
            [0.36, -0.333, deep],
            [0.36, -0.431, patina],
          ],
          false,
        );
        for (const u of [-1, 1]) {
          wire(
            [
              [u * 1.53, 0.36, 0.38],
              [u * 0.616, 0.367, 0.377],
              [0, 0.384, 0.235],
              [u * 0.616, 0.37, -0.12],
              [u * 1.53, 0.37, -0.23],
            ],
            0.022,
            copper,
            4,
          );
          spray(0.672 * u, 0.344, -0.216, 0.42, 14, true);
        }
        turn(
          0,
          0.024,
          [
            [0.353, 0.209, lapis],
            [0.396, 0.195, brass],
            [0.448, 0.155, pine],
          ],
          8,
        );
        // Keep a silhouette of the broken arcade on the return visit.
        const broken = !firstVisit && j === (s < 0 ? 2 : 1);
        if (!broken) {
          arch(0, 1.855, 0.15, 1.39, 0.98, 0.238, 0.36, jade, gold);
          arch(0, 1.855, 0.164, 1.583, 1.173, 0.065, 0.102, copper, wheat, 16);
          for (const d of [-0.21, 0.126]) {
            wire(
              list(21, (i) => {
                const t = (i * PI) / 20;
                return [1.628 * cos(t), 1.855 + 1.22 * sin(t) * (1 - 0.24 * abs(cos(t))), d];
              }),
              0.029,
              brass,
              4,
            );
          }
          for (const t of sides) {
            arch(0.628 * t, 1.195, 0.117, 0.618, 0.856, 0.089, 0.135, pine, brass, 12);
            wire(
              [
                [t * 1.247, 0.35, 0.15],
                [t * 1.247, 1.21, 0.15],
              ],
              0.056,
              brass,
            );
          }
          hoop(0, 2.249, 0.11, 0.363, 0.359, 0.05, gold, 18);
          lance(0, 2.25, 0.14, 0.1, 0.257, jade, opal);
          wire(
            [
              [0, 0.35, 0.14],
              [0, 1.23, 0.14],
              [0, 1.89, 0.14],
            ],
            0.054,
            brass,
          );
          for (const t of sides) {
            wire(
              [
                [t * 0.64, 2, 0.12],
                [t * 0.64, 1.71, 0.12],
              ],
              0.015,
              gold,
              4,
            );
            bead(t * 0.64, 1.64, 0.12, 0.058, 0.17, gold, 6);
          }
        } else {
          for (const t of sides) {
            wire(
              [
                [t * 1.35, 0.39, 0.07],
                [t * 1.35, 1.16, 0.07],
                [t * 1.14, 1.53, 0.032],
              ],
              0.11,
              pine,
            );
            ivy(t * 1.16, 1.53, 0.11, 0.92, -0.22 * t);
          }
        }
        for (const t of sides) {
          spray(t * 1.02, 0.36, 0.033, range(0.38, 0.54), 12, t * s === 1);
          if (t * s === -1) ivy(t * 1.16, broken ? 1.48 : 1.94, 0.257, range(0.79, 1.34), -t * 0.21);
        }
        finish("Gallery of the trade winds");
      });
    }
    for (let j = 0; j <= 4; j++) {
      const z = 1.11 + j * 3.16;
      turn(
        X,
        z,
        [
          [-8.64, 0.366, ink],
          [-4.31, 0.482, deep],
          [-0.84, 0.581, lapis],
          [-0.52, 0.58, pine],
          [-0.378, 0.542, brass],
          [0.33, 0.468, slate],
        ],
        8,
      );
      column(X, z, -0.24, 2.23, 0.334, 8);
      pinnacle(X, z, 1.99, j === 0 || j === 4 ? 1.65 : 1.17);
      spray(X, 1.936, z, 0.53, 18, j % 2 === 1);
      finish("Garden buttress");
    }
  }
  for (let j = 0; j < 5; j++) {
    const x = left + (width * (j + 0.5)) / 5,
      w = width / 10;
    bay(x, front + 0.49, PI, () => {
      ledge(
        -w,
        w,
        -0.24,
        [
          [-1.07, 0.47, ink],
          [-0.43, 0.49, lapis],
          [-0.05, 0.49, pine],
          [0.055, 0.488, brass],
          [0.11, 0.45, patina],
          [0.14, 0.4, jade],
        ],
        false,
      );
      for (const d of [-0.19, 0.24])
        wire(
          [
            [-w, 0.151, d],
            [w, 0.151, d],
          ],
          0.024,
          brass,
        );
      for (const s of sides) {
        wire(
          [
            [0, 0.15, 0.04],
            [s * 0.43, 0.15, 0.204],
            [s * 1.17, 0.15, 0.04],
            [s * 0.43, 0.15, -0.156],
            [0, 0.15, 0.04],
          ],
          0.024,
          brass,
          4,
        );
        spray(s * 1.077, 0.138, -0.035, range(0.24, 0.4), 12, j % 2 === 0);
      }
      turn(
        0,
        0,
        [
          [0.138, 0.17, deep],
          [0.166, 0.188, gold],
          [0.242, 0.096, jade],
          [0.29, 0.041, foam],
        ],
        8,
      );
      finish("Low parapet");
    });
  }

  // The underside is visible looking over the south walk. A continuous
  // shell behind the corbels closes the seam between merlons.
  ledge(left - 1.114, right + 1.114, front + 0.23, [
    [-8.55, front + 0.45, ink],
    [-4.27, front + 0.6, lapis],
    [-3.82, front + 0.71, deep],
    [-1.14, front + 0.722, pine],
    [-0.89, front + 0.762, slate],
    [-0.74, front + 0.766, brass],
    [-0.62, front + 0.817, deep],
    [-0.241, front + 0.879, jade],
    [-0.186, front + 0.874, brass],
    [-0.097, front + 0.87, gold],
    [0.026, front + 0.849, jade],
    [0.081, front + 0.828, patina],
    [0.123, front + 0.73, jade],
  ]);
  for (let j = 0; j <= 5; j++) {
    const x = left + (width * j) / 5;
    column(x, front + 0.677, -4.197, 4.07, 0.218, 6);
    ivy(x, -0.118, front + 1.008, range(0.82, 1.85), 0.19);
    if (j < 5) {
      const mid = x + width / 10;
      arch(mid, -2.776, front + 0.941, 1.172, 1.501, 0.198, 0.237, deep, brass, 14);
      lance(mid, -0.664, front + 0.866, 0.261, 0.455, deep, gold);
      wire(
        [
          [x + 0.12, -0.263, front + 0.889],
          [mid, -0.814, front + 0.954],
          [x + 2.681, -0.263, front + 0.889],
        ],
        0.033,
        brass,
      );
    }
  }
  finish("Underside of the gallery");

  // The tower is open to the sky. Long layers of shaded vapour and
  // backlit, billowing cloud tops stay well below the parapet.
  const skyBands = [
    [-30, 0x2560bd],
    [-14, 0x3a9dea],
    [-6, 0x70cffa],
    [1, 0xffe6bd],
    [7, 0x74c4ef],
    [17, 0x417ed2],
    [31, 0x516cb3],
  ];
  for (let i = 1; i < skyBands.length; i++) {
    const [z, c] = skyBands[i - 1],
      [Z, C] = skyBands[i];
    face(c, [-26, -10, z], [-26, -10, Z, C], [39, -10, Z, C], [39, -10, z]);
  }
  function cloud(x, y, z, r, h) {
    const n = 10;
    for (const [t, k, c] of [
      [-0.56, 0.48, 0x7b9ccd],
      [-0.25, 0.93, 0x9cc8e2],
      [0.18, 1, 0xffe2bd],
      [0.76, 0.67, 0xfff2d8],
      [0.96, 0.34, 0xfff7de],
    ]) {
      const b = next();
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          d = k * r * (1 + 0.071 * cos(3 * a + x));
        v(x + d * cos(a), y + h * t, z + d * 0.67 * sin(a), mix(0x8ab4df, c, 0.68 + 0.32 * cos(a)));
      }
      if (t > -0.56) join(b - n, b, n);
    }
    fan(next() - n, v(x, y + h, z, ivory), n);
  }
  for (const [x, y, z, r] of [
    [-8, -6, -10, 4],
    [2, -6.5, -12, 3.3],
    [16, -5, -12, 3.4],
    [-6, -4.8, -4, 2.7],
    [8, -6.8, -6, 1.8],
    [19, -6, -2, 3.3],
    [-9, -5.3, 5, 4.2],
    [21, -5.7, 8, 3.74],
    [-3, -6.2, 12, 3.3],
    [8, -6.8, 14.5, 2.7],
    [18, -5.3, 15, 3.4],
  ]) {
    cloud(x, y - 0.71, z, 1.65 * r, 0.74 * r);
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8,
        k = r * range(0.3, 0.72);
      cloud(x + r * 1.21 * cos(a), y + range(-0.44, 0.2), z + 0.79 * r * sin(a), k, k * range(0.39, 0.93));
    }
    cloud(x + r * 0.28, y - 0.37, z + 0.09 * r, r * 0.95, r * 0.79);
  }
  finish("Cloud sea");

  // A broken capital for the single-block metatile, and clusters of
  // slate for the scree. Keep their highest point over the blocked centre.
  function block(x, z, r, h, tint, n, angle) {
    const phase = angle + range(-0.4, 0.4);
    const shape = list(n, (i) => {
      const a = phase + (tau * (i + range(-0.13, 0.13))) / n;
      return [r * cos(a) * range(0.83, 1), r * sin(a) * range(0.77, 1)];
    });
    const rings = [
      [-0.03, 0.95, ink],
      [h * 0.22, 1, deep],
      [h * 0.68, 0.93, tint],
      [h, 0.61, mix(tint, ivory, 0.29)],
    ];
    const layers = rings.map(([y, k, c], j) =>
      shape.map(([u, d]) => [
        x + k * u + sin(angle) * j * r * 0.048,
        y + (j ? h * (range(-0.121, 0.074) + (0.13 * sin(angle) * u) / r) : 0),
        z + k * d - j * 0.044 * r,
        c,
      ]),
    );
    // The outer glaze survives in patches around a flaked limestone core.
    // Pin the crown and foot so the fern roots keep their old seats.
    if (r >= 0.3) {
      const shoulder = layers[2];
      const seam = shoulder.map(([u, y, w], i) => {
        const [X, Y, Z] = layers[3][i],
          t = 0.24 + 0.19 * cos(i * 1.7 + phase);
        return [lerp(u, X, t), lerp(y, Y, t), lerp(w, Z, t), mix(deep, jade, 0.44 + 0.37 * sin(i + phase))];
      });
      const lip = seam.map(([u, y, w], i) => [
        u,
        y + 0.041 * h,
        w,
        mix(brass, foam, 0.55 + 0.36 * cos(phase - i)),
      ]);
      layers.splice(3, 0, seam, lip);
    }
    for (let i = 0; i < n; i++) {
      const a = (i + 1) % n;
      for (let j = 0; j < layers.length - 1; j++) {
        const top = layers[j + 1],
          base = layers[j];
        face(tint, base[i], top[i], top[a], base[a]);
      }
      face(tint, layers.at(-1)[i], [x, h * 1.043, z, mix(tint, ivory, 0.43)], layers.at(-1)[a]);
    }
  }
  function fall({ x, z, t }) {
    const a = range(0, tau),
      c = mix(slate, jade, range(0.05, 0.5));
    const heap = t !== 0x20f;
    block(x, z, heap ? 0.3 : 0.392, heap ? 0.46 : 0.64, c, 7, a);
    const count = heap ? 4 : 3;
    for (let j = 0; j < count; j++) {
      const d = a + (tau * j) / count + 0.08;
      block(
        x + 0.293 * cos(d),
        z + 0.28 * sin(d),
        range(0.141, 0.205),
        range(0.186, heap ? 0.419 : 0.333),
        mix(c, dusk, random() * 0.72),
        5,
        d,
      );
    }
    for (let j = 0; j < 7; j++) {
      const r = range(0.043, 0.097),
        d = j * 2.41 + a;
      block(x + 0.383 * cos(d), z + 0.37 * sin(d), r, r * range(0.76, 1.46), mix(c, brass, 0.23), 5, d);
    }
    if (t === 0x217) {
      // Pair of sheared column drums at the two outer stair passages.
      turn(
        x - 0.07,
        z + 0.01,
        [
          [0.22, 0.252, pine],
          [0.48, 0.234, jade],
          [0.5, 0.25, brass],
          [0.558, 0.25, gold],
          [0.58, 0.257, pine],
          [0.65, 0.251, patina],
          [0.68, 0.203, slate],
        ],
        8,
      );
      spray(x - 0.099, 0.635, z, 0.176, 8);
    }
    if (t !== 0x217) {
      // Ferns in the crevices vary with the size of the fallen fragment.
      const u = x + 0.137 * cos(a),
        w = z + 0.13 * sin(a);
      spray(u, heap ? 0.379 : 0.535, w, range(0.228, 0.326), 10, sin(a) > 0.1);
    }
    spray(x - 0.247, 0.047, z + 0.216, 0.209, 8);
    if (sin(a) > 0.04) spray(x + 0.179, 0.076, z + 0.246, 0.192, 7);
    finish("Fallen masonry");
  }
  for (const p of rubble) fall(p);

  // Four clipped corners, as on the cartridge. All raised trim lies on
  // the shaft side of the boundary. The dial hangs below it in open air.
  const cut = 0.43;
  function rim(r, h, c) {
    const d = r - cut;
    for (const [u, w] of [
      [-d, -r],
      [d, -r],
      [r, -d],
      [r, d],
      [d, r],
      [-d, r],
      [-r, d],
      [-r, -d],
    ])
      v(cx + u, h, cz + w, c);
  }
  const profile = [
    [-8.5, span, ink],
    [-5, span, lapis],
    [-4.95, span - 0.18, deep],
    [-4.67, span - 0.18, dusk],
    [-4.56, span, lapis],
    [-2, span, ink],
    [-1.3, span, deep],
    [-1.19, span - 0.17, jade],
    [-1.1, span - 0.17, copper],
    [-1.05, span - 0.15, brass],
    [-0.93, span - 0.09, pine],
    [-0.5, span - 0.045, deep],
    [-0.44, span - 0.183, copper],
    [-0.367, span - 0.21, gold],
    [-0.26, span - 0.21, jade],
    [-0.19, span - 0.255, pine],
    [-0.071, span - 0.255, jade],
    [0.015, span - 0.214, foam],
    [0.032, span - 0.175, brass],
    [0.037, span - 0.048, deep],
    [0, span, patina],
  ];
  for (let i = 0; i < profile.length; i++) {
    const [y, r, c] = profile[i];
    const b = next();
    rim(r, y, c);
    // Leave the north face between the two cornices for the deep reveals.
    if (y === -2 || y === -1.3) {
      join(b + 1, b - 7, 7, false);
      ix.push(b + 7, b - 1, b - 8, b + 7, b - 8, b);
    } else if (i) join(b, b - 8, 8);
  }
  fan(next() - profile.length * 8, v(cx, -8.56, cz, 0x080f2a), 8);

  // Three scalloped bays recede behind the existing north arches.
  // Carry a single sweep of morning light across the cut stone.
  const reveal = span - cut;
  for (let i = -1; i <= 1; i++) {
    let last;
    for (let j = 0; j <= 16; j++) {
      const u = j / 8 - 1,
        x = ((2 * i + u) * reveal) / 3;
      const bow = 1 - u * u,
        sky = bow * (0.68 - 0.24 * i);
      const spring = -2.84 + 1.34 * sqrt(bow) * (1 - 0.24 * abs(u));
      const start = next();
      for (const [y, d, c] of [
        [-4.56, 0, lapis],
        [-4.23, 0.17, ink],
        [-3.84, 0.32, mix(ink, 0x415693, sky * 0.51)],
        [spring - 0.79, 0.32, mix(ink, 0x35688e, sky * 0.72)],
        [spring - 0.58, 0.19, mix(deep, 0x85d9cf, sky * 0.8)],
        [spring - 0.46, 0.12, mix(lapis, 0x65a7b0, sky)],
        [spring, 0.04, ink],
        [-1.3, 0, deep],
      ])
        v(cx + x, y, north - d * bow, c);
      if (last !== undefined) join(last, start, 8, false);
      last = start;
    }
  }
  // The upper lip is chamfered over the four blocked corner cells.
  for (const sx of sides)
    for (const sz of sides) {
      const X = cx + sx * span,
        Z = cz + sz * span;
      const a = [X - sx * cut, 0, Z, jade],
        b = [X, 0, Z - sz * cut, patina];
      face(pine, [X, 0, Z], ...(sx * sz > 0 ? [b, a] : [a, b]));
      const x = X - sx * 0.325,
        z = Z - sz * 0.325;
      turn(
        x,
        z,
        [
          [-0.48, 0.274, pine],
          [0.022, 0.3, slate],
          [0.092, 0.254, jade],
          [0.116, 0.235, gold],
          [0.16, 0.21, deep],
          [0.179, 0.145, patina],
        ],
        8,
      );
      bead(x, 0.201, z, 0.102, 0.112, opal);
      spray(x - 0.178 * sx, 0.058, z + 0.063 * sz, 0.235, 10, true);
    }
  finish("Eight-sided shaft");
  for (let j = 0; j < 4; j++) {
    const a = (j * PI) / 2;
    bay(cx - span * sin(a), cz - span * cos(a), a, () => {
      // Arcade receding down the inner wall.
      for (let i = -1; i <= 1; i++) {
        const x = i * 1.66;
        arch(x, -2.84, 0.154, 0.725, 1.34, 0.12, 0.141, lapis, deep, 12);
        for (const s of sides)
          wire(
            [
              [x + s * 0.733, -4.73, 0.158],
              [x + s * 0.733, -2.82, 0.158],
            ],
            0.048,
            deep,
          );
        if (j === 0) {
          // The pendants hang from the keystones, clear of the recess.
          wire(
            [
              [x, -1.45, 0.113],
              [x, -2.23, 0.113],
            ],
            0.032,
            brass,
          );
          lance(x, -2.22, 0.052, 0.259, 0.684, 0x103358, patina);
          lance(x, -2.19, 0.186, 0.079, 0.308, copper, wheat);
        } else lance(x, -2.22, 0.052, 0.259, 0.684, 0x134061, 0x46a798);
      }
      for (const x of [-2.49, -0.83, 0.83, 2.49]) {
        column(x, 0.14, -4.79, 3.496, 0.151);
        bead(x, -1.774, 0.291, 0.077, 0.165, jade);
      }
      for (let k = -3; k <= 3; k++) {
        const x = k * 0.666;
        lance(x, -0.694, 0.092, 0.108, 0.176, copper, k % 2 ? gold : patina);
        for (const s of sides) {
          wire(
            [
              [x, -0.705, 0.089],
              [x + s * 0.235, -0.844, 0.102],
              [x + s * 0.333, -0.719, 0.093],
            ],
            0.02,
            brass,
            4,
          );
        }
      }
      for (const s of sides) {
        const x = s * range(1.28, 2.21);
        spray(x, -0.007, 0.258, 0.25, 11, j % 2 === 0);
        for (let q = 0; q < 3; q++)
          ivy(x + s * 0.112 * q, 0.035, 0.27, range(0.53, 1.58), range(-0.21, 0.24));
      }
      finish("Inner arcade");
    });
  }
  // Slender chains meet a brass ecliptic. A second, inclined ring passes
  // behind the long cut crystal, leaving the deep well visible between.
  function orbit(t, r, slope, phase = 0) {
    return [cx + r * cos(t), -1.49 + r * slope * sin(t + phase), cz + r * sin(t)];
  }
  for (let i = 0; i < 4; i++) {
    const t = ((i + 0.5) * PI) / 2;
    const p = orbit(t, 1.871, 0);
    wire(
      list(15, (j) => {
        const f = j / 14,
          r = lerp(1.871, 3.763, f);
        return [cx + r * cos(t), lerp(p[1], -0.11, f) - 0.22 * sin(f * PI), cz + r * sin(t)];
      }),
      0.031,
      brass,
    );
    bead(...p, 0.111, 0.177, gold);
    for (let j = 1; j < 6; j++) {
      const f = j / 6,
        r = lerp(1.871, 3.763, f);
      bead(
        cx + r * cos(t),
        lerp(p[1], -0.11, f) - 0.22 * sin(f * PI),
        cz + r * sin(t),
        0.053,
        0.068,
        copper,
        5,
      );
    }
  }
  for (const [r, slope, phase, w, c] of [
    [1.87, 0, 0, 0.061, brass],
    [1.686, 0, 0, 0.028, patina],
    [1.465, 0.69, 0.84, 0.045, gold],
    [1.35, -0.61, 0.84, 0.029, jade],
  ]) {
    wire(
      list(65, (i) => orbit((i * tau) / 64, r, slope, phase)),
      w,
      c,
      6,
    );
  }
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32;
    const p = orbit(a, 1.86, 0),
      q = orbit(a, i % 4 === 0 ? 1.32 : 1.68, 0);
    wire([p, q], i % 4 ? 0.023 : 0.046, i % 4 ? copper : gold, 4);
    if (i % 4 === 0) bead(...q, 0.077, 0.119, i % 8 === 0 ? opal : gold, 6);
  }
  for (const s of sides) {
    const p = orbit(0.57 + (PI * s) / 2, 1.465, 0.69, 0.84);
    bead(...p, 0.117, 0.139, wheat);
  }
  function crystal() {
    const rings = [
      [-2.89, 0.002, deep],
      [-1.74, 0.327, pine],
      [-1.36, 0.49, jade],
      [-1.19, 0.5, patina],
      [-0.56, 0.162, opal],
      [-0.37, 0.01, gleam],
    ];
    for (let i = 0; i < 7; i++) {
      const side = (a) =>
        rings.map(([y, r, c]) => [cx + r * cos(a), y, cz + r * sin(a), c, 0.91 + 0.24 * cos(a)]);
      const a = side((i * tau) / 7),
        b = side(((i + 1) * tau) / 7);
      for (let j = 0; j < 5; j++) face(patina, a[j], a[j + 1], b[j + 1], b[j]);
      wire([a[2], b[2]], 0.049, brass);
      wire([a[3], b[3]], 0.025, gold);
      wire([a[2], a[3]], 0.035, gold);
      wire([a[2], a[1], a[0]], (t) => 0.024 - 0.014 * t, copper, 4);
    }
  }
  crystal();
  finish("Wind dial");
}
