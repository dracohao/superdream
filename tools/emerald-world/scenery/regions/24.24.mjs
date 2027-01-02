// Aqua Hideout B1F • the pressure locks
export const name = "Aqua Hideout B1F";
export const indoor = true;
// Grunts 2, 3, 5 and 7. The field resolves graphics 117/118 and all five
// item events (including both disguised Electrode) from the live save.
export const actors = { 1: 3, 2: 3, 4: 7, 9: 7 };

export default function hideout({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, floor, round, hypot, exp } = Math;
  const tau = 2 * PI,
    sides = [-1, 1];
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const range = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const colors = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, t) =>
    paint(a)
      .clone()
      .lerp(paint(b), min(1, max(0, t)));
  const ink = 0x102139,
    deep = 0x193452,
    blue = 0x205379,
    sea = 0x157589;
  const jade = 0x259c97,
    mint = 0x77e6ca,
    ice = 0xbafff5,
    foam = 0xefffee;
  const iron = 0x486682,
    steel = 0x82abb9,
    enamel = 0xc4dcd9,
    bone = 0xffebbe;
  const bronze = 0xa75932,
    brass = 0xe89738,
    gold = 0xffc650,
    light = 0xffed90;
  const wine = 0x833145,
    poppy = 0xe93f32,
    coral = 0xff8051,
    oak = 0x753e37;

  // Keep the deck in field material 1 for foot contacts. The hard surfaces
  // use the field key light. Group locally for the compiler's 5x5 culler.
  const parts = new Map();
  let part;
  function at(x, z, material = 0) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), material].join();
    if (!parts.has(key)) parts.set(key, { p: [], c: [], i: [], material });
    part = parts.get(key);
  }
  const count = () => part.p.length / 3;
  function v(x, y, z, c, k = 1) {
    const col = paint(c);
    part.c.push(col.r * k, col.g * k, col.b * k);
    return part.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => part.i.push(a, b, c);
  const quad = (a, b, c, d) => part.i.push(a, b, c, a, c, d);
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function lid(a, n, bottom = false) {
    for (let j = 1; j < n - 1; j++)
      if (bottom) tri(a, a + j, a + j + 1);
      else tri(a, a + j + 1, a + j);
  }
  const vec = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  function place(x, y, z, draw, yaw = 0, pitch = 0) {
    const p = part.p,
      first = p.length;
    draw();
    const q = yaw.isQuaternion ? yaw : new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, "YXZ"));
    for (let i = first; i < p.length; i += 3) {
      vec.fromArray(p, i).applyQuaternion(q);
      p[i] = vec.x + x;
      p[i + 1] = vec.y + y;
      p[i + 2] = vec.z + z;
    }
  }
  // Machined profiles, from glass lenses to riveted steel pressure vessels.
  function spin(x, y, z, profile, n = 12, closed = true) {
    let last;
    for (const [h, r, c] of profile) {
      const base = count();
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n;
        v(
          x + r * cos(a),
          y + h,
          z + r * sin(a),
          typeof c === "function" ? c(a) : c,
          0.94 + 0.06 * cos(3 * a + 0.6),
        );
      }
      if (last !== undefined) join(last, base, n);
      else if (closed) lid(base, n, true);
      last = base;
    }
    if (closed) lid(last, n);
  }
  function stud(x, y, z, r, h, c, n = 8) {
    spin(
      x,
      y,
      z,
      [
        [0, r, c],
        [h, r * 0.86, c],
      ],
      n,
    );
  }
  function ring(x, y, z, r, tube, c, n = 16, facets = 6) {
    const a = count();
    for (let j = 0; j < facets; j++) {
      const t = (tau * j) / facets,
        radius = r + tube * cos(t);
      const b = count();
      for (let i = 0; i < n; i++) {
        const angle = (i * tau) / n;
        v(x + radius * cos(angle), y + tube * sin(t), z + radius * sin(angle), c, 0.8 + 0.2 * sin(t));
      }
      if (j) join(b - n, b, n);
    }
    join(count() - n, a, n);
  }
  function beam(a, b, r, c, n = 7) {
    const axis = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = axis.length();
    place(
      ...a,
      () =>
        spin(
          0,
          0,
          0,
          [
            [0, r, c],
            [len, r, c],
          ],
          n,
        ),
      new T.Quaternion().setFromUnitVectors(up, axis.normalize()),
    );
  }
  // Sweep around elbows without a seam or a ball at every bend.
  function pipe(nodes, r, c, n = 8) {
    const path = nodes.map((p) => new T.Vector3(...p));
    let cross = new T.Vector3(0, 0, 1);
    for (let j = 0; j < path.length; j++) {
      const p = path[j];
      const axis = (path[j + 1] || p)
        .clone()
        .sub(path[j - 1] || p)
        .normalize();
      if (abs(cross.dot(axis)) > 0.98) cross.set(0, 1, 0);
      const right = cross.clone().cross(axis).normalize();
      cross = axis.clone().cross(right);
      const start = count();
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n;
        vec
          .copy(p)
          .addScaledVector(cross, r * cos(a))
          .addScaledVector(right, r * sin(a));
        v(vec.x, vec.y, vec.z, c, 0.87 + 0.13 * sin(a));
      }
      if (j) join(start - n, start, n);
      else lid(start, n, true);
      if (j === path.length - 1) lid(start, n);
    }
  }
  function panel(x, y, z, w, h, d, c, bevel = 0.055) {
    const a = w / 2,
      b = d / 2,
      r = min(bevel, a * 0.46, b * 0.46),
      lip = min(r * 0.68, h * 0.3);
    const start = count();
    for (const [dy, inset, k] of [
      [0, 0, 0.56],
      [h - lip, 0, 0.88],
      [h, lip, 1.08],
    ]) {
      const f = a - inset,
        g = b - inset,
        t = r - inset * 0.55,
        base = count();
      for (const [u, s] of [
        [f, -g + t],
        [f, g - t],
        [f - t, g],
        [-f + t, g],
        [-f, g - t],
        [-f, -g + t],
        [-f + t, -g],
        [f - t, -g],
      ])
        v(x + u, y + dy, z + s, c, k);
      if (base !== start) join(base - 8, base, 8);
    }
    // All of the plates have their backs against the hull or the ground.
    lid(start + 16, 8);
  }
  // Flat paint and marquetry have independent edges and vertical normals.
  function rect(x, y, z, w, d, c) {
    const a = w / 2,
      b = d / 2;
    quad(v(x - a, y, z - b, c), v(x - a, y, z + b, c), v(x + a, y, z + b, c), v(x + a, y, z - b, c));
  }
  function ribbon(points, y, width, c) {
    for (let j = 0; j < points.length; j++) {
      const [x, z] = points[j],
        a = points[j - 1] || points[j],
        b = points[j + 1] || points[j];
      const dx = b[0] - a[0],
        dz = b[1] - a[1];
      const r = ((points[j][2] ?? width) * 0.5) / hypot(dx, dz);
      const i = v(x + dz * r, y, z - dx * r, c);
      v(x - dz * r, y, z + dx * r, c);
      if (j) quad(i - 2, i - 1, i + 1, i);
    }
  }
  function arc(x, y, z, r, w, c, start = 0, end = tau, n = 24) {
    const base = count();
    for (let i = 0; i <= n; i++) {
      const a = start + ((end - start) * i) / n;
      for (const s of sides) v(x + (r + s * w * 0.5) * cos(a), y, z + (r + s * w * 0.5) * sin(a), c);
      const j = base + 2 * i;
      if (i) quad(j - 2, j, j + 1, j - 1);
    }
  }

  // The basin interiors have zero collision bits but water behaviour 0x12.
  const water = (x, z) => [0x14f, 0x2a7, 0x2ae, 0x2af].includes(map.tile(x, z));
  const clear = (x, z) => !map.solid(x, z) && !water(x, z);
  const pads = map.warps.filter((w) => map.tile(w.x, w.z) === 0x2df);
  const stair = map.warps.filter((w) => map.tile(w.x, w.z) !== 0x2df);
  const closeToPad = (x, z, r) => pads.some((w) => hypot(x - w.x, z - w.z) < r);
  const rowColors = [0x52d9ff, 0x52ed9b, 0xffc145, 0xff564c];
  const bay = (z) => max(0, min(3, floor((z - 2) / 4)));
  const office = (x, z) => x >= 15 && x <= 24 && z >= 8 && z <= 11;
  function deckColor(x, z, base) {
    const t = 0.14 * sin(1.9 * x + 0.36 * z) * sin(z * 1.5 - x * 0.73) + 0.06 * cos(x * 8.4 - z * 7.1);
    let c = mix(base, 0xffffce, 0.095 + t * 0.47);
    let shade = 1 + 0.47 * t;
    for (let i = floor(x); i <= floor(x) + 1; i++)
      for (let j = floor(z); j <= floor(z) + 1; j++) {
        if (clear(i, j)) continue;
        const d = hypot(max(0, abs(x - i) - 0.5), max(0, abs(z - j) - 0.5));
        shade *= 1 - 0.47 * exp(-d * d * 8);
      }
    for (const p of pads) {
      const d = hypot(x - p.x, z - p.z);
      if (d < 1.22) {
        c = mix(c, 0x48ecff, 0.67 * exp(-d * d * 2.3));
        shade = max(shade, 0.8);
      }
    }
    return c.multiplyScalar(max(0.26, shade));
  }

  // Continuous pools of painted light across the deck. No per-tile seams.
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const underFurniture = [
        0x205, 0x249, 0x24a, 0x20c, 0x20d, 0x214, 0x215, 0x3e8, 0x3e1, 0x3f0, 0x3f1, 0x3f8, 0x3f9, 0x3c3,
        0x3c5, 0x3f3, 0x3f4,
      ].includes(map.tile(x, z));
      if (!clear(x, z) && !underFurniture) {
        const outside = map.tile(x, z) === 0x201 || z === 23 || (x >= 40 && z === 20);
        if (!water(x, z) && !outside && !stair.some((w) => w.x === x && w.z - 1 === z)) {
          at(x, z);
          rect(x, -0.115, z, 1, 1, ink);
        }
        continue;
      }
      at(x, z, 1);
      const isOffice = office(x, z);
      const crew = (z >= 6 && z <= 11 && x >= 5 && x <= 10) || (z >= 14 && x >= 16 && x <= 30);
      const tint = isOffice
        ? x < 17
          ? 0xb35b4d
          : 0x378586
        : crew
          ? 0x86b7b5
          : x > 40
            ? mix(0x688ca8, rowColors[bay(z)], 0.14)
            : 0x95afba;
      const start = count();
      for (let j = 0; j <= 3; j++)
        for (let i = 0; i <= 3; i++) {
          const u = x - 0.5 + i / 3,
            s = map.tile(x, z) === 0x2cc ? z - 0.163 + j * 0.221 : z - 0.5 + j / 3;
          const p = v(u, 0, s, deckColor(u, s, tint));
          if (i && j) quad(p - 5, p - 1, p, p - 4);
        }
      if (underFurniture || isOffice || closeToPad(x, z, 1.06) || map.tile(x, z) === 0x2cc) continue;
      for (let i = 0; i < 2; i++) {
        const u = range(-0.38, 0.38),
          s = range(-0.39, 0.39);
        const col = new T.Color().fromArray(
          part.c,
          3 * (start + round(u * 3 + 1.5) + 4 * round(s * 3 + 1.5)),
        );
        ribbon(
          [
            [x + u - 0.056, z + s, 0.008],
            [x + u, z + s - 0.01, 0.019],
            [x + u + range(0.03, 0.1), z + s - 0.01, 0.004],
          ],
          0.003,
          0.01,
          col.multiplyScalar(pick([0.77, 1.28])),
        );
      }
    }
  // Recessed brass expansion joints and pairs of catches, at hull frames.
  function seam(x, lo, hi) {
    for (let z = lo; z <= hi; z++) {
      if (!clear(round(x), z) || !clear(floor(x), z) || closeToPad(x, z, 0.92)) continue;
      at(x, z);
      rect(x, 0.004, z, 0.025, 1, 0x557488);
      rect(x + 0.019, 0.004, z, 0.012, 1, 0xbbd4ce);
      if (z === lo || z === hi) for (const s of sides) rect(x + s * 0.064, 0.006, z, 0.045, 0.12, brass);
    }
  }
  for (const s of [
    [4.5, 5, 11],
    [10.5, 2, 11],
    [16.5, 2, 5],
    [28, 2, 5],
    [30, 2, 5],
    [28.5, 8, 13],
    [5.5, 14, 21],
    [10.5, 14, 21],
    [15.5, 14, 21],
    [26.5, 16, 21],
    [30.5, 16, 21],
  ])
    seam(...s);

  // Two currents curl around a pearl under the lens. All 21 cores use the
  // same engraving, even the one-way returns. Only the berth carries a colour.
  function iris(x, z) {
    at(x, z);
    const edge = x > 40 ? rowColors[bay(z)] : gold;
    arc(x, 0.007, z, 0.533, 0.029, blue, 0, tau, 32);
    spin(
      x,
      0,
      z,
      [
        [0.002, 0.497, ink],
        [0.027, 0.48, blue],
        [0.043, 0.455, brass],
        [0.044, 0.427, light],
        [0.036, 0.413, deep],
        [0.032, 0.358, ink],
        [0.041, 0.342, ice],
        [0.034, 0.312, 0x22ddff],
        [0.023, 0.297, 0x1343ac],
        [0.02, 0.235, 0x0761d7],
        [0.019, 0.121, 0x00caff],
        [0.02, 0.058, ice],
      ],
      32,
      false,
    );
    stud(x, 0.009, z, 0.063, 0.018, foam, 12);
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2;
      arc(x, 0.041, z, 0.386, 0.036, edge, a + 0.16, a + 1.28, 7);
      arc(x, 0.044, z, 0.389, 0.018, foam, a + 0.18, a + 0.61, 4);
      place(
        x,
        0,
        z,
        () => {
          rect(0, 0.047, 0.433, 0.063, 0.115, ink);
          rect(0, 0.05, 0.433, 0.038, 0.075, ice);
          tri(v(0, 0.009, 0.491, light), v(-0.048, 0.009, 0.592, bronze), v(0.048, 0.009, 0.592, bronze));
        },
        a,
      );
    }
    for (const s of sides) {
      const line = seq(19, (i) => {
        const t = i / 18,
          a = 3.62 * t - 0.45,
          r = 0.065 + 0.217 * t;
        return [x + s * r * cos(a), z + s * r * sin(a), 0.009 + 0.05 * sin(t * PI)];
      });
      ribbon(line, 0.028, 0.03, ice);
      arc(x, 0.03, z, 0.272, 0.019, 0x46ebff, s * 1.57 + 0.15, s * 1.57 + 1.47, 10);
    }
  }
  for (const { x, z } of pads) iris(x, z);

  function valve(x, y, z, r) {
    // Wheel faces the player, raked back to show the hand grip from above.
    place(
      x,
      y,
      z,
      () => {
        spin(
          0,
          -0.17,
          0,
          [
            [0, r * 0.47, deep],
            [0.056, r * 0.43, brass],
            [0.08, r * 0.2, bronze],
            [0.19, r * 0.19, brass],
          ],
          10,
        );
        for (let i = 0; i < 5; i++) {
          const a = (tau * i) / 5;
          beam([0, 0, 0], [r * cos(a), 0, r * sin(a)], r * 0.08, poppy, 5);
        }
        ring(0, 0, 0, r, r * 0.147, poppy, 16);
        stud(0, 0.012, 0, r * 0.23, 0.034, light, 6);
      },
      0,
      1.04,
    );
  }
  function lamp(x, y, z, c = light) {
    panel(x, y, z, 0.32, 0.42, 0.22, ink, 0.08);
    panel(x, y + 0.054, z + 0.08, 0.227, 0.316, 0.18, brass, 0.061);
    panel(x, y + 0.1, z + 0.14, 0.179, 0.227, 0.14, c);
    panel(x, y + 0.19, z + 0.17, 0.222, 0.034, 0.119, bronze);
  }
  function stairwell(x, z, upward) {
    at(x, z);
    const c = upward ? mint : gold;
    // The warp occupies the landing. Both flights start *behind* its
    // centre. Leave all of the metatiles immediately below them level.
    rect(x, 0.006, z + 0.16, 0.98, 0.65, deep);
    for (let j = 0; j < 2; j++) {
      const s = upward ? -1 : 1;
      const t = z + 0.18 + j * 0.19;
      ribbon(
        [
          [x - 0.26, t - s * 0.06],
          [x, t + s * 0.048],
          [x + 0.26, t - s * 0.06],
        ],
        0.012,
        0.067,
        c,
      );
    }
    panel(x, -0.78, z - 1.23, 2.45, 2.75, 0.3, ink, 0.13);
    // Layered inner seal. The top of the well catches the warning light
    // while the tread at the vanishing point falls away into blue.
    place(
      x,
      0,
      z - 1.067,
      () => {
        quad(
          v(-0.57, 0, -1.408, blue),
          v(-0.57, 0, 0.354, ink),
          v(0.57, 0, 0.354, ink),
          v(0.57, 0, -1.408, blue),
        );
        arc(0, 0.009, -1.187, 0.421, 0.049, steel, PI, tau, 16);
        for (const s of sides) {
          rect(s * 0.421, 0.009, -0.653, 0.048, 1.074, steel);
          for (let j = 0; j < 3; j++) rect(s * 0.337, 0.014, -1.165 + j * 0.131, 0.051, 0.067, c);
        }
      },
      0,
      PI / 2,
    );
    for (let j = 0; j < 6; j++) {
      const dy = upward ? 0.155 * j : -0.067 * j;
      const u = upward ? z - 0.299 - j * 0.151 : z - 0.118 - j * 0.181;
      const col = upward ? mix(enamel, iron, j / 7) : mix(steel, deep, j / 5);
      panel(x, dy - 0.183, u, 1.26, 0.182, upward ? 0.166 : 0.212, col, 0.025);
      rect(x, dy + 0.004, u + 0.042, 1.19, 0.047, j < 4 ? c : steel);
    }
    for (const s of sides) {
      const a = x + s * 0.985;
      panel(a, -0.49, z - 0.335, 0.906, 2.29, 1.43, blue, 0.16);
      panel(a, 0.01, z + 0.28, 0.705, 1.71, 0.34, sea, 0.09);
      panel(a, 1.6, z - 0.28, 0.92, 0.267, 1.55, steel, 0.106);
      panel(a, 1.78, z - 0.28, 0.76, 0.125, 1.36, enamel, 0.09);
      panel(a, 0, z + 0.288, 0.769, 0.26, 0.396, deep);
      lamp(a, 0.86, z + 0.435, c);
      pipe(
        [
          [x + s * 0.461, 0.01, z + 0.27],
          [x + s * 0.461, 0.47, z + 0.27],
          [x + s * 0.461, 0.59, z + 0.18],
          [x + s * 0.461, 0.61, z - 0.09],
          [x + s * 0.461, upward ? 1.26 : 0.2, z - 0.97],
        ],
        0.044,
        brass,
      );
      stud(x + s * 0.461, 0, z + 0.27, 0.079, 0.102, steel);
      panel(a, 1.884, z - 0.274, 0.427, 0.05, 0.77, blue);
      for (let k = 0; k < 3; k++) rect(a, 1.94, z - 0.472 + 0.192 * k, 0.32, 0.094, c);
    }
    // Compound arch recessed behind the steps.
    const curve = [
      [x - 0.674, 0, z - 0.85],
      ...seq(7, (i) => [x + 0.674 * cos(PI - (i * PI) / 6), 1.31 + 0.585 * sin((i * PI) / 6), z - 0.85]),
      [x + 0.674, 0, z - 0.85],
    ];
    pipe(curve, 0.127, iron);
    pipe(
      curve.map(([a, b, d]) => [a, b, d + 0.113]),
      0.037,
      c,
      6,
    );
    panel(x, 1.81, z - 0.91, 0.62, 0.265, 0.4, deep);
    for (let i = -1; i <= 1; i++) stud(x + i * 0.15, 2.065, z - 0.91, 0.05, 0.027, c);
  }
  for (const { x, z, to } of stair) stairwell(x, z, to === "24.23");

  // A cutaway hull. Deep reveals in the north walls, low watertight
  // coamings to the south, rolled gunwales along the left and right.
  function bulkhead(left, right, z, h) {
    const span = right - left + 1,
      n = Math.ceil(span / 3.5);
    for (let j = 0; j < n; j++) {
      const w = span / n,
        a = left - 0.5 + w * j,
        b = a + w,
        x = (a + b) / 2;
      at(x, z);
      panel(x, -0.58, z - 0.18, w, h + 0.44, 0.96, deep, 0.07);
      panel(x, 0.09, z + 0.202, w - 0.068, h - 0.329, 0.332, blue, 0.095);
      panel(x, 0.23, z + 0.286, w - 0.262, h - 0.65, 0.17, sea, 0.086);
      panel(x, -0.03, z + 0.253, w - 0.012, 0.242, 0.43, ink);
      panel(x, 0.13, z + 0.413, w - 0.091, 0.074, 0.11, brass, 0.024);
      panel(x, h - 0.27, z - 0.135, w - 0.018, 0.29, 1.1, iron, 0.089);
      panel(x, h - 0.094, z - 0.117, w - 0.043, 0.159, 1.05, steel, 0.08);
      panel(x, h - 0.025, z + 0.245, w - 0.169, 0.116, 0.199, enamel, 0.048);
      // Folded straps bridge adjacent cap plates. The exposed bend
      // catches light from the tanks along the south partition.
      if (j && z === 13) {
        panel(a, h + 0.036, z - 0.157, 0.284, 0.092, 0.772, deep, 0.026);
        panel(a, h + 0.111, z - 0.157, 0.189, 0.052, 0.69, 0x82cedd, 0.019);
        for (const v of [-0.39, 0.071]) stud(a, h + 0.15, z + v, 0.054, 0.044, bronze, 6);
      }
      // Louvered covers on the cable raceway.
      rect(x, h + 0.07, z - 0.213, w * 0.52, 0.29, deep);
      const vents = Math.floor(w * 3.4);
      for (let i = 0; i < vents; i++)
        rect(x + w * 0.47 * ((i + 0.5) / vents - 0.5), h + 0.075, z - 0.209, 0.068, 0.236, steel);
      for (const s of sides) {
        rect(x + w * 0.372 * s, h + 0.072, z - 0.218, 0.123, 0.37, brass);
        stud(x + w * 0.372 * s, h + 0.077, z - 0.215, 0.044, 0.016, deep, 6);
      }
      for (const edge of [a + 0.103, b - 0.103]) {
        panel(edge, 0.12, z + 0.307, 0.161, h - 0.24, 0.28, steel, 0.064);
        for (const y of [0.25, h - 0.32]) beam([edge, y, z + 0.447], [edge, y, z + 0.478], 0.046, brass, 6);
      }
      beam([a, h - 0.126, z - 0.73], [b, h - 0.126, z - 0.73], 0.095, bronze);
      for (const u of [-0.34, 0.34])
        beam(
          [x + w * u - 0.066, h - 0.126, z - 0.73],
          [x + w * u + 0.066, h - 0.126, z - 0.73],
          0.115,
          brass,
          8,
        );
    }
  }
  // Split the back walls at real stair throats.
  for (const [a, b, z, h] of [
    [1, 6, 3, 1.97],
    [8, 13, 1, 2.03],
    [15, 24, 1, 2.03],
    [26, 32, 1, 2.03],
    [41, 49, 1, 1.96],
    [15, 24, 7, 1.49],
    [26, 32, 7, 1.47],
    [1, 24, 13, 1.39],
    [26, 32, 15, 1.5],
  ]) {
    let lo = a;
    for (const w of stair.filter((w) => w.z === z && w.x >= a && w.x <= b)) {
      if (w.x - 2 >= lo) bulkhead(lo, w.x - 2, z, h);
      lo = w.x + 2;
    }
    if (lo <= b) bulkhead(lo, b, z, h);
  }
  function rim(x, z, len, h, side) {
    at(x, z);
    place(
      x,
      0,
      z,
      () => {
        panel(0, -0.625, 0, len + 0.023, h + 0.52, 0.89, deep, 0.095);
        panel(0, h - 0.21, 0, len, 0.191, 0.929, blue, 0.07);
        panel(0, h - 0.089, 0, len - 0.023, 0.128, 0.78, steel, 0.076);
        panel(0, h + 0.013, 0, len - 0.124, 0.074, 0.53, iron, 0.064);
        beam([-len / 2, h + 0.062, 0.058], [len / 2, h + 0.062, 0.058], 0.085, sea);
        for (const s of sides) {
          const u = (len / 2 - 0.26) * s;
          beam([u - 0.076, h + 0.061, 0.058], [u + 0.076, h + 0.061, 0.058], 0.102, brass, 8);
          stud(u, h + 0.031, -0.263, 0.046, 0.031, ink, 6);
        }
      },
      side ? PI / 2 : 0,
    );
  }
  function run(a, b, fn) {
    const n = Math.ceil((b - a) / 3.2),
      d = (b - a) / n;
    for (let j = 0; j < n; j++) fn(a + (j + 0.5) * d, d);
  }
  for (const [x, a, b] of [
    [0, 2, 21],
    [7, 0, 3],
    [14, 0, 11],
    [25, 0, 15],
    [33, 0, 21],
    [40, 0, 18],
    [50, 0, 18],
  ])
    run(a - 0.5, b + 0.5, (z, d) => rim(x, z, d, z < 3 ? 1.14 : 0.66, true));
  for (const [a, b, z] of [
    [1, 13, 12],
    [15, 32, 6],
    [15, 24, 12],
    [26, 32, 14],
    [1, 32, 22],
    [41, 49, 19],
  ])
    run(a - 0.5, b + 0.5, (x, d) => rim(x, z, d, 0.19, false));

  function cleat(x, z) {
    panel(x, 0.128, z, 0.52, 0.105, 0.32, ink);
    for (const s of sides) stud(x + s * 0.119, 0.222, z, 0.074, 0.098, bronze);
    panel(x, 0.288, z, 0.531, 0.104, 0.136, brass);
    for (const s of sides) stud(x + s * 0.131, 0.378, z, 0.044, 0.034, light, 6);
  }
  function buoy(x, y, z) {
    ring(x, y, z, 0.287, 0.093, poppy, 20);
    for (let i = 0; i < 4; i++)
      place(
        x,
        y,
        z,
        () => {
          beam([-0.055, 0, 0.286], [0.055, 0, 0.286], 0.095, bone, 8);
        },
        (i * PI) / 2,
      );
  }
  function wharf(a, b, z, side, tint) {
    run(a - 0.5, b + 0.5, (x, d) => {
      at(x, z);
      panel(x, -0.52, z, d + 0.016, 0.563, 0.977, deep, 0.069);
      panel(x, -0.021, z, d - 0.041, 0.109, 0.88, iron);
      panel(x, 0.043, z + side * 0.228, d - 0.046, 0.089, 0.38, sea);
      rect(x, 0.138, z + side * 0.325, d - 0.098, 0.063, tint);
      const q = z - side * 0.27;
      panel(x, 0.054, q, d - 0.094, 0.062, 0.237, ink);
      for (let j = 0; j < 7; j++) rect(x + (j - 3) * d * 0.119, 0.12, q, 0.044, 0.205, steel);
      for (const s of sides) {
        const u = x + s * (d * 0.5 - 0.186);
        spin(
          u,
          0.07,
          z,
          [
            [0, 0.126, ink],
            [0.065, 0.122, blue],
            [0.081, 0.075, steel],
            [0.27, 0.067, steel],
            [0.286, 0.079, brass],
            [0.32, 0.074, gold],
          ],
          8,
        );
      }
      // Keep the two rails below nearby pad rims in projection.
      beam([x - d * 0.5, 0.325, z], [x + d * 0.5, 0.325, z], 0.044, enamel);
      beam([x - d * 0.5, 0.207, z], [x + d * 0.5, 0.207, z], 0.026, brass, 5);
    });
  }
  function basin(a, b, z, depth, after) {
    const center = z + (depth - 1) * 0.5;
    wharf(a - 1, b + 1, z - 1, 1, after);
    wharf(a - 1, b + 1, z + depth, -1, after);
    for (const x of [a - 1, b + 1]) {
      at(x, center);
      panel(x, -0.47, center, 0.956, 0.612, depth + 0.052, iron);
      panel(x, 0.086, center, 0.784, 0.093, depth - 0.04, deep);
      const q = center + depth * 0.5 - 0.488;
      if (x === a - 1) {
        spin(
          x,
          0.15,
          q,
          [
            [0, 0.361, sea],
            [0.08, 0.352, steel],
            [0.158, 0.282, deep],
            [0.194, 0.24, bronze],
          ],
          12,
        );
        place(x, 0.42, q, () => valve(0, 0, 0, 0.252), 0, -0.956);
      } else buoy(x, 0.247, q);
      if (depth > 1) cleat(x, z);
    }

    // Continuous colour under the rails. The narrow streaks split, taper
    // and gather again on the lee side of each mooring.
    function surface(x, s) {
      const u = (x - a + 0.5) / (b - a + 1),
        t = (s - z + 0.5) / depth;
      const wake = sin(4.5 * x + 2.6 * s + 0.4 * sin(10 * s)) + cos(7 * s - x);
      const glow = 0.19 + 0.137 * wake + 0.29 * sin(u * PI) + 0.17 * sin(7 * u);
      const col = mix(0x102562, 0x00a5bd, glow);
      col.lerp(paint(0x68efe0), 0.52 * exp(-5 * t));
      const f = 0.51 + 0.49 * sin(t * PI) ** 0.43;
      return v(x, -0.146 + wake * 0.008, s, col, f);
    }
    for (let i = a; i <= b; i++) {
      at(i, center);
      const n = 6 * depth;
      for (let j = 0; j <= n; j++)
        for (let k = 0; k <= 5; k++) {
          const q = surface(i - 0.5 + k / 5, z - 0.5 + j / 6);
          if (k && j) quad(q - 7, q - 1, q, q - 6);
        }
      for (let j = 0; j < depth * 6; j++) {
        const x = i + range(-0.41, 0.12),
          s = z + range(-0.42, depth - 0.6);
        const l = range(0.14, 0.42);
        ribbon(
          [
            [x, s, 0.006],
            [x + l * 0.37, s - 0.049, 0.027],
            [x + l, s + 0.01, 0.005],
          ],
          -0.118,
          0.025,
          pick([0x40c4d0, 0x138ea9, 0x58d2d0, ice]),
        );
      }
      for (const s of sides) {
        const t = center + s * (depth * 0.5 - 0.061);
        ribbon(
          seq(9, (k) => [i - 0.5 + k / 8, t + 0.027 * sin(i * 8 + k), 0.045 + 0.023 * sin(i * 3 + k)]),
          -0.121,
          0.027,
          0x8bede0,
        );
      }
      if (i % 3 === 0)
        for (let j = 0; j < 2; j++) {
          const x = i + 0.16 * j,
            s = z - 0.17 + 0.04 * j;
          arc(x, -0.11, s, 0.21 + 0.085 * j, 0.023, ice, 0.23, 2.49, 10);
        }
    }
  }
  basin(2, 14, 17, 2, gold);
  for (let j = 1; j <= 3; j++) {
    const z = 5 + 4 * j,
      tint = rowColors[j];
    basin(42, 48, z - 2, 1, tint);
    // Signal lamps and the number of enamel stripes identify each bank
    // even at low saturation. There are no destination clues on the pads.
    for (const x of [42, 45, 48]) {
      at(x, z);
      panel(x, 0.135, z - 1.286, 0.825, 0.091, 0.265, ink);
      for (let k = 0; k < j; k++)
        panel(x + 0.176 * (k - (j - 1) / 2), 0.22, z - 1.286, 0.127, 0.037, 0.18, tint, 0.025);
    }
  }
  for (const [x, z] of [
    [3.92, 16],
    [7, 16],
    [12, 16],
    [4, 19],
    [10, 19],
    [14, 19],
  ]) {
    at(x, z);
    cleat(x, z + (z === 16 ? -0.269 : 0.269));
  }
  // The long tank doubles as a practice berth. Hawsers pass over the
  // rail and around a pair of dark rubber fenders at the waterline.
  for (const [x, z, s] of [
    [7, 16, 1],
    [12, 16, 1],
    [4, 19, -1],
    [10, 19, -1],
  ]) {
    at(x, z);
    place(
      x,
      0,
      z,
      () => {
        const rope = 0xffcb76;
        ring(0, 0.234, -0.269, 0.149, 0.03, rope, 14, 5);
        pipe(
          [
            [0.131, 0.229, -0.249],
            [0.129, 0.33, -0.123],
            [0.088, 0.406, 0],
            [0.069, 0.355, 0.218],
            [0.034, 0.117, 0.473],
            [0.041, 0.048, 0.664],
          ],
          0.035,
          rope,
          6,
        );
        ring(0, -0.04, 0.731, 0.204, 0.081, ink, 16);
        ring(0, 0.01, 0.731, 0.209, 0.027, iron, 16, 5);
        for (const i of sides) beam([i * 0.193, -0.025, 0.693], [i * 0.193, -0.025, 0.77], 0.084, brass);
      },
      s > 0 ? 0 : PI,
    );
  }
  // Sweep the same brass guide through all four selection lanes.
  for (const z of [5, 9, 13, 17]) {
    at(45, z);
    for (const x of [43.5, 46.5]) {
      for (const s of sides) rect(x, 0.011, z + s * 0.07, 1.93, 0.023, deep);
      rect(x, 0.011, z, 1.92, 0.048, rowColors[bay(z)]);
      for (let j = -1; j <= 1; j++) rect(x + j * 0.15, 0.014, z, 0.045, 0.194, brass);
    }
  }

  // Strapped timber freight. Each group occupies exactly two columns.
  function freight(x, z, rows) {
    const d = rows - 0.106;
    at(x, z);
    panel(x, -0.083, z, 1.96, 0.218, d, ink, 0.097);
    panel(x, 0.046, z, 1.911, 0.94, d - 0.02, oak, 0.076);
    for (let j = 0; j < 7; j++) {
      const u = x + (j - 3) * 0.258,
        c = pick([0xb65e2f, 0xd47b3b, 0xdb8c44, 0xc87331]);
      panel(u, 0.943, z, 0.249, 0.121, d - 0.043, c, 0.025);
      rect(u + 0.084, 1.068, z, 0.011, d - 0.155, brass);
      if (j % 2 === 0) {
        const v = z + range(-0.32, 0.31);
        ribbon(
          [
            [u - 0.032, v - 0.29, 0.009],
            [u + 0.031, v, 0.021],
            [u + 0.014, v + 0.28, 0.004],
          ],
          1.069,
          0.01,
          bronze,
        );
      }
      panel(u, 0.199, z + d / 2 - 0.01, 0.249, 0.689, 0.091, c, 0.021);
    }
    for (const s of sides) {
      panel(x, 0.15, z + s * (d / 2 - 0.055), 1.966, 0.151, 0.176, bronze, 0.028);
      panel(x, 0.906, z + s * (d / 2 - 0.055), 1.966, 0.158, 0.179, brass, 0.028);
      const a = x + s * 0.565;
      panel(a, 1.061, z, 0.145, 0.056, d + 0.024, blue, 0.023);
      panel(a, 0.131, z + d / 2 + 0.016, 0.145, 0.967, 0.078, blue, 0.021);
      for (const j of sides) stud(a, 1.114, z + j * (d * 0.5 - 0.132), 0.042, 0.028, gold, 6);
    }
    place(
      x,
      1.07,
      z + 0.147,
      () => {
        rect(0, 0, 0, 0.59, 0.4, bone);
        for (let j = 0; j < 3; j++) rect(-0.074, 0.006, j * 0.074 - 0.08, 0.272, 0.023, bronze);
        rect(0.17, 0.005, 0, 0.091, 0.174, poppy);
      },
      -0.157,
    );
  }
  for (const [x, z, d] of [
    [21.5, 2, 3],
    [23.5, 2.5, 4],
    [41.5, 2, 3],
    [46.5, 2, 3],
    [48.5, 2.5, 4],
  ])
    freight(x, z, d);

  // The lock instruments share a vitreous scale with the impeller.
  function pressure(x, y, z, r, angle) {
    arc(x, y, z, r * 0.8, r * 0.208, ice, 2.61, 5.09, 12);
    arc(x, y, z, r * 0.8, r * 0.208, coral, 5.21, 6.79, 7);
    ribbon(
      [
        [x, z],
        [x + r * 0.71 * cos(angle), z + r * 0.71 * sin(angle)],
      ],
      y + 0.005,
      r * 0.135,
      bone,
    );
    stud(x, y - 0.015, z, r * 0.184, 0.037, brass);
  }
  function port(x, y, z, r, meter = false) {
    place(
      x,
      y,
      z,
      () => {
        spin(
          0,
          -0.095,
          0,
          [
            [0, r * 1.034, deep],
            [0.11, r * 1.04, blue],
            [0.172, r * 0.963, brass],
            [0.19, r * 0.886, gold],
            [0.175, r * 0.78, bronze],
            [0.133, r * 0.741, ink],
            [0.139, r * 0.598, meter ? deep : 0x126e95],
            [0.15, r * 0.41, meter ? blue : 0x19bccd],
          ],
          20,
        );
        for (let j = 0; j < 8; j++) {
          const a = (tau * (j + 0.5)) / 8;
          stud(0.876 * r * cos(a), 0.188, 0.876 * r * sin(a), 0.056 * r, 0.025, iron, 6);
        }
        if (meter) {
          // Seat the instrument in the recess behind the brass bezel.
          spin(
            0,
            0.03,
            0,
            [
              [0, r * 0.71, ink],
              [0.056, r * 0.69, deep],
              [0.064, r * 0.63, blue],
            ],
            20,
          );
          pressure(0, 0.099, 0, r * 0.641, 4.53 + 0.61 * sin(x));
        } else {
          // Tiny bubbles and two facets of reflected light on the glass.
          arc(0, 0.157, 0, 0.556 * r, 0.07 * r, ice, 3.57, 4.56, 7);
          arc(0, 0.157, 0, 0.5 * r, 0.044 * r, mint, 0.5, 1.23, 6);
          for (const [u, s, d] of [
            [-0.26, 0.27, 0.093],
            [-0.19, 0.02, 0.055],
            [0.164, -0.27, 0.073],
          ])
            stud(u * r, 0.154, s * r, r * d, 0.008, foam);
        }
      },
      0,
      1.415,
    );
  }
  for (const [x, y, z, r, mark] of [
    [26.97, 1.01, 1.35, 0.564, false],
    [31.04, 1.01, 1.35, 0.564, false],
    [44.15, 1.013, 1.35, 0.735, true],
    [2.93, 0.701, 13.35, 0.51, true],
    [8.05, 0.701, 13.35, 0.463, false],
    [10.04, 0.701, 13.35, 0.463, false],
    [14.4, 0.701, 13.35, 0.481, false],
    [20.05, 0.702, 13.35, 0.513, true],
    [28, 0.761, 15.35, 0.54, true],
    [31.89, 0.76, 15.35, 0.466, false],
  ]) {
    at(x, z);
    port(x, y, z, r, mark);
  }
  // Double feed into the first lock and the long manifold over the quay.
  for (const x of [26, 32]) {
    at(x, 2);
    panel(x, -0.11, 2.48, 0.933, 0.251, 1.938, ink);
    for (const s of sides) {
      const a = x + s * 0.202;
      const c = s < 0 ? poppy : bronze;
      pipe(
        [
          [a, 0.014, 3.238],
          [a, 0.398, 3.238],
          [a, 0.564, 3.157],
          [a, 0.635, 3.014],
          [a, 0.635, 1.685],
          [a, 0.707, 1.528],
          [a, 1.359, 1.432],
        ],
        0.163,
        c,
        10,
      );
      for (const z of [1.811, 2.856]) beam([a, 0.635, z - 0.063], [a, 0.635, z + 0.063], 0.191, brass, 10);
      stud(a, 0.133, 3.238, 0.206, 0.107, steel);
    }
    place(x, 0.923, 2.31, () => valve(0, 0, 0, 0.292), 0, -0.705);
  }
  for (const [a, b, z] of [
    [3.8, 7.26, 13],
    [10.81, 13.63, 13],
    [15.43, 19.13, 13],
    [20.95, 23.86, 13],
    [28.92, 31.12, 15],
  ]) {
    const x = (a + b) / 2;
    at(x, z);
    for (const s of sides) {
      const y = 0.701 + s * 0.115;
      beam([a, y, z + 0.384], [b, y, z + 0.384], 0.089, s > 0 ? brass : bronze, 8);
      for (const u of [a + 0.095, b - 0.095])
        beam([u - 0.075, y, z + 0.384], [u + 0.075, y, z + 0.384], 0.116, steel);
    }
    valve(x, 0.72, z + 0.511, 0.307);
    lamp(a + 0.37, 0.513, z + 0.357);
  }
  for (const [x, z] of [
    [1.32, 13],
    [4.61, 13],
    [6.56, 13],
    [11.8, 13],
    [18.39, 13],
    [26.27, 15],
    [32.46, 15],
    [20.03, 1],
    [1.11, 3],
    [10.46, 1],
    [43.03, 1],
    [45.175, 1],
  ]) {
    at(x, z);
    lamp(x, 0.552, z + 0.328);
  }

  // Deck paint on the long, skinny corridors. Give the landing a brass
  // compass inlaid directly into the nonslip surface.
  for (const [a, b, z] of [
    [1, 14, 14],
    [1, 14, 21],
    [26, 30, 21],
    [1, 4, 11],
    [11, 13, 11],
  ]) {
    const s = z === 14 ? -1 : 1;
    run(a - 0.5, b + 0.5, (x, d) => {
      at(x, z);
      rect(x, 0.01, z + s * 0.314, d, 0.053, blue);
      rect(x, 0.011, z + s * 0.217, d, 0.043, bone);
      for (let j = -1; j <= 1; j++) rect(x + j * 0.21, 0.012, z + s * 0.31, 0.098, 0.08, brass);
    });
  }
  function compass(x, z, r) {
    at(x, z);
    arc(x, 0.007, z, r, 0.028, sea, 0, tau, 44);
    arc(x, 0.007, z, r * 0.93, 0.029, brass, 0, tau, 44);
    arc(x, 0.007, z, r * 0.61, 0.022, enamel, 0, tau, 32);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      place(
        x,
        0,
        z,
        () => {
          const b = (i % 2 ? 0.62 : 0.899) * r;
          tri(v(-r * 0.102, 0.01, -0.232 * r, sea), v(0, 0.01, -0.099 * r, blue), v(0, 0.01, -b, blue));
          tri(v(0, 0.01, -b, brass), v(0, 0.01, -0.099 * r, bone), v(r * 0.102, 0.01, -r * 0.232, brass));
          rect(0, 0.012, -r, 0.047, 0.139, bronze);
        },
        a,
      );
    }
    arc(x, 0.015, z, 0.133 * r, 0.052, gold, 0, tau, 16);
  }
  compass(29, 3.645, 0.934);
  compass(28, 18.43, 1.947);
  compass(3.236, 8.24, 1.32);
  // Linear scuppers, set flush along the sides of the drill floor.
  for (const [x, a, b] of [
    [1, 5, 10],
    [13, 3, 10],
    [15, 3, 4],
    [32, 16, 18],
    [26, 9, 12],
  ]) {
    run(a - 0.45, b + 0.45, (z, d) => {
      at(x, z);
      const u = x + ([1, 15, 26].includes(x) ? -0.287 : 0.309);
      rect(u, 0.005, z, 0.191, d, iron);
      const n = Math.ceil(5 * d);
      for (let j = 0; j < n; j++) rect(u, 0.009, z + d * ((j + 0.5) / n - 0.5), 0.123, 0.046, deep);
    });
  }

  function panelMeter(x, y, z, r) {
    place(
      x,
      y,
      z,
      () => {
        spin(
          0,
          -0.035,
          0,
          [
            [0, r, deep],
            [0.057, r, brass],
            [0.082, r * 0.838, bone],
          ],
          12,
        );
        arc(0, 0.087, 0, r * 0.666, r * 0.119, poppy, 4.61, 6.41, 6);
        ribbon(
          [
            [0, 0],
            [r * 0.221, -r * 0.565],
          ],
          0.09,
          r * 0.148,
          ink,
        );
        stud(0, 0.09, 0, r * 0.132, 0.017, bronze);
      },
      0,
      1.14,
    );
  }
  // Recessed radio racks correspond to the two variants of control cabinet.
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const tile = map.tile(x, z);
      if (tile !== 0x230 && tile !== 0x231) continue;
      at(x, z);
      panel(x, -0.102, z + 0.064, 0.969, 1.442, 0.692, deep);
      panel(x, 0.112, z + 0.172, 0.904, 1.241, 0.543, steel);
      panel(x, 0.704, z + 0.386, 0.81, 0.585, 0.132, ink);
      if (tile === 0x230) {
        for (const s of sides) panelMeter(x + s * 0.185, 1.038, z + 0.442, 0.153);
      } else {
        for (let k = 0; k < 5; k++) {
          const h = 0.067 + 0.22 * random();
          panel(x + 0.129 * (k - 2), 0.84, z + 0.457, 0.076, h, 0.023, k === 4 ? coral : mint);
        }
      }
      for (let k = 0; k < 5; k++) {
        panel(x, 0.245 + k * 0.063, z + 0.441, 0.59, 0.034, 0.039, iron);
        stud(x + (k - 2) * 0.136, 1.355, z + 0.267, 0.049, 0.067, k === 1 ? coral : gold);
      }
      panel(x, 0.599, z + 0.378, 0.811, 0.089, 0.231, blue);
    }

  // Pump room. The impeller nose narrows from four cells to two at row
  // eleven. Leave the catwalk and the Max Elixir south of it completely free.
  at(30.5, 9.5);
  place(30.5, 0, 9, () => {
    panel(0, -0.091, -0.121, 3.954, 0.36, 3.206, deep, 0.162);
    panel(0, 0.192, 0.021, 3.72, 0.23, 2.849, steel, 0.153);
    panel(0, -0.07, 1.702, 1.941, 0.352, 1.514, deep, 0.192);
    panel(0, 0.208, 1.749, 1.754, 0.165, 1.283, steel, 0.146);
    // Two long, unequal highlights roll down the curved enamel.
    const glaze = (a) =>
      mix(mix(sea, ice, 0.54 * max(0, cos(a - 4.08)) ** 18), 0x66d7ff, 0.45 * max(0, cos(a - 5.68)) ** 9);
    place(
      0,
      1.202,
      -1.644,
      () => {
        spin(
          0,
          0,
          0,
          [
            [0, 1.16, deep],
            [0.185, 1.22, steel],
            [0.264, 1.2, enamel],
            [0.32, 1.14, glaze],
            [2.43, 1.14, glaze],
            [2.49, 1.176, brass],
            [2.63, 1.175, gold],
            [2.7, 1.11, enamel],
            [2.84, 0.958, steel],
            [2.891, 0.804, iron],
            [3.082, 0.72, blue],
            [3.418, 0.72, sea],
            [3.523, 0.784, steel],
            [3.625, 0.783, enamel],
            [3.722, 0.709, brass],
            [3.732, 0.619, bronze],
            [3.664, 0.569, ink],
          ],
          24,
        );
        for (const y of [0.738, 2.129]) {
          ring(0, y, 0, 1.139, 0.045, blue, 24, 5);
          ring(0, y + 0.059, 0, 1.144, 0.025, steel, 24, 5);
        }
        for (let i = 0; i < 8; i++) {
          const a = (tau * i) / 8;
          stud(cos(a) * 0.673, 3.734, sin(a) * 0.673, 0.037, 0.032, iron, 6);
          // Twisted vanes set inside the brass bezel.
          const start = count();
          for (let j = 0; j <= 4; j++) {
            const t = j / 4,
              angle = a + 0.562 * t,
              r = 0.141 + 0.412 * t;
            v(cos(angle) * r, 3.706 + t * 0.072, sin(angle) * r, steel);
            v(cos(angle + 0.466) * r, 3.675 + t * 0.019, sin(angle + 0.466) * r, sea);
            if (j) {
              const p = start + 2 * j;
              quad(p - 2, p - 1, p + 1, p);
            }
          }
        }
        spin(
          0,
          3.649,
          0,
          [
            [0, 0.21, ink],
            [0.122, 0.216, brass],
            [0.187, 0.164, gold],
            [0.23, 0.092, bone],
          ],
          12,
        );
      },
      0,
      PI / 2,
    );
    for (const s of sides) {
      pipe(
        [
          [s * 1.514, 0.382, 1.139],
          [s * 1.514, 0.911, 1.139],
          [s * 1.514, 1.17, 1.063],
          [s * 1.514, 1.276, 0.911],
          [s * 1.514, 1.276, -1.31],
        ],
        0.214,
        bronze,
        10,
      );
      for (const z of [-0.99, 0.772])
        beam([s * 1.514, 1.276, z - 0.083], [s * 1.514, 1.276, z + 0.083], 0.257, brass, 10);
      valve(s * 1.506, 0.88, 1.358, 0.245);
      beam([s * 0.701, 1.826, 1.193], [s * 0.701, 1.826, 1.482], 0.145, deep);
      beam([s * 0.701, 1.826, 1.477], [s * 0.701, 1.826, 1.554], 0.109, mint);
    }
    // Copper bypass from the high shoulder to the starboard feed.
    pipe(
      [
        [0.696, 1.95, -0.391],
        [0.696, 2.205, -0.391],
        [0.741, 2.286, -0.391],
        [0.849, 2.322, -0.391],
        [1.271, 2.322, -0.391],
        [1.427, 2.258, -0.391],
        [1.514, 2.084, -0.391],
        [1.514, 1.391, -0.391],
      ],
      0.089,
      bronze,
    );
    for (const [x, y] of [
      [0.696, 2.047],
      [1.514, 1.425],
      [1.514, 1.934],
    ])
      spin(
        x,
        y,
        -0.391,
        [
          [0, 0.141, deep],
          [0.054, 0.14, brass],
          [0.112, 0.115, gold],
        ],
        8,
      );
    beam([0.893, 2.322, -0.391], [1.187, 2.322, -0.391], 0.101, enamel, 10);
    // Paired clamp feet seat the nose flange on the plinth.
    for (const s of sides) {
      panel(s * 0.554, 0.342, 1.822, 0.259, 0.456, 0.39, iron);
      panel(s * 0.554, 0.374, 2.067, 0.268, 0.083, 0.238, blue);
      stud(s * 0.554, 0.446, 2.106, 0.072, 0.062, brass, 6);
    }
    spin(
      0,
      2.292,
      -0.23,
      [
        [0, 0.486, blue],
        [0.118, 0.477, deep],
        [0.183, 0.437, brass],
        [0.209, 0.349, light],
        [0.221, 0.317, blue],
      ],
      16,
    );
    pressure(0, 2.52, -0.23, 0.312, 5.34);
  });
  // Air bottles, pressure dial and service grille in the west wing.
  at(5.5, 3.5);
  panel(5.5, -0.11, 3.41, 1.961, 0.434, 2.12, deep);
  for (const [x, z, r, h] of [
    [5.742, 3.732, 0.401, 1.38],
    [4.951, 3.724, 0.301, 1.091],
    [5.067, 4.207, 0.259, 0.833],
  ]) {
    spin(
      x,
      0.247,
      z,
      [
        [0, r, steel],
        [0.13, r, blue],
        [0.188, r, iron],
        [h * 0.75, r, steel],
        [h * 0.86, r * 0.956, enamel],
        [h * 0.94, r * 0.746, enamel],
        [h, r * 0.339, steel],
        [h + 0.083, r * 0.339, bronze],
      ],
      12,
    );
    ring(x, 0.247 + h * 0.594, z, r, 0.037, brass, 12, 5);
    stud(x, h + 0.328, z, r * 0.28, 0.064, poppy);
  }
  pipe(
    [
      [5.744, 1.727, 3.732],
      [5.935, 1.862, 3.732],
      [6.206, 1.806, 3.732],
      [6.36, 1.626, 3.732],
      [6.36, 0.461, 3.732],
    ],
    0.061,
    brass,
  );
  panel(5.963, 0.234, 4.053, 0.953, 0.866, 0.831, blue);
  panel(5.963, 1.062, 4.053, 0.986, 0.124, 0.846, steel);
  for (const s of sides) panelMeter(5.963 + s * 0.213, 1.214, 4.249, 0.189);
  for (let j = 0; j < 5; j++) rect(5.962 + (j - 2) * 0.137, 1.191, 3.899, 0.072, 0.203, ink);

  // A plotted coastal sounding on vellum. The charts are all turned a few
  // degrees on their tables and have different strings of islands.
  function chart(x, y, z, w, d, angle) {
    place(
      x,
      y,
      z,
      () => {
        rect(0, 0, 0, w, d, bone);
        rect(0, 0.004, 0, w * 0.907, d * 0.833, 0x72bfc1);
        for (let i = 0; i < 5; i++) {
          const u = (i - 2) * 0.149 * w,
            s = range(-0.163, 0.165) * d;
          const r = d * range(0.06, 0.151);
          stud(u, 0.005, s, r, 0.007, light, 7);
          stud(u, 0.012, s, r * 0.692, 0.006, jade, 6);
        }
        ribbon(
          [
            [-w * 0.384, d * 0.298],
            [-w * 0.275, d * 0.066],
            [0, d * 0.149],
            [w * 0.279, -d * 0.263],
          ],
          0.021,
          0.014,
          poppy,
        );
        for (const s of sides)
          beam([s * w * 0.493, 0.012, -d * 0.491], [s * w * 0.493, 0.012, d * 0.491], 0.032, 0xf8d494);
      },
      angle,
    );
  }
  function notebook(x, y, z, angle) {
    place(
      x,
      y,
      z,
      () => {
        panel(0, 0, 0, 0.694, 0.047, 0.49, iron, 0.033);
        rect(0, 0.053, 0.013, 0.554, 0.251, ink);
        for (let j = 0; j < 3; j++) rect(0, 0.056, -0.046 + j * 0.072, 0.464, 0.022, steel);
        place(
          0,
          0.035,
          -0.197,
          () => {
            panel(0, -0.031, -0.221, 0.683, 0.068, 0.452, ink, 0.031);
            rect(0, 0.041, -0.221, 0.592, 0.337, sea);
            arc(-0.117, 0.046, -0.221, 0.115, 0.015, mint, 0, tau, 14);
            ribbon(
              [
                [-0.117, -0.221],
                [-0.068, -0.297],
              ],
              0.05,
              0.013,
              ice,
            );
            for (let j = 0; j < 4; j++)
              rect(0.148, 0.046, -0.313 + j * 0.057, 0.166 - 0.082 * (j % 2), 0.021, j === 1 ? gold : ice);
          },
          0,
          1.562,
        );
      },
      angle,
    );
  }
  function workbench(x, z) {
    at(x, z);
    // The upper row of each ROM desk is walkable. Put the monitor and
    // rear lip entirely on the lower two blocked cells.
    for (const s of sides) {
      panel(x + s * 0.683, -0.074, z, 0.409, 0.825, 0.697, deep, 0.061);
      panel(x + s * 0.683, 0.074, z, 0.347, 0.583, 0.768, steel);
      for (let j = 0; j < 2; j++) {
        panel(x + s * 0.683, 0.148 + j * 0.241, z + 0.343, 0.309, 0.199, 0.068, sea);
        panel(x + s * 0.683, 0.233 + j * 0.241, z + 0.384, 0.134, 0.041, 0.051, brass);
      }
    }
    panel(x, 0.667, z, 1.971, 0.129, 0.923, bronze, 0.089);
    panel(x, 0.765, z, 1.944, 0.085, 0.892, enamel, 0.063);
    const s = x === 6.5 || x === 22.5 ? -1 : 1;
    notebook(x - s * 0.408, 0.851, z + 0.136, -s * 0.067);
    chart(x + s * 0.328, 0.856, z + 0.094, 0.555, 0.417, -s * 0.116);
    spin(
      x + s * 0.735,
      0.851,
      z - 0.173,
      [
        [0, 0.098, deep],
        [0.181, 0.114, sea],
        [0.194, 0.101, bone],
        [0.195, 0.086, oak],
      ],
      9,
    );
    place(x + s * 0.846, 0.942, z - 0.173, () => ring(0, 0, 0, 0.054, 0.019, sea, 9, 5), 0, PI / 2);
  }
  for (const [x, z] of [
    [6.5, 7],
    [8.5, 9],
    [17.5, 19],
    [22.5, 19],
    [17.5, 15.5],
    [22.5, 15.5],
  ]) {
    if (z === 15.5) {
      at(x, z);
      panel(x, -0.062, z, 1.828, 0.379, 1.844, blue, 0.13);
      panel(x, 0.251, z, 1.73, 0.458, 1.634, oak, 0.125);
      panel(x, 0.642, z, 1.953, 0.097, 1.952, bronze, 0.09);
      chart(x, 0.749, z, 1.695, 1.449, x < 20 ? 0.046 : -0.055);
      for (const s of sides) stud(x + s * 0.787, 0.772, z + s * 0.641, 0.064, 0.069, brass);
    } else workbench(x, z);
  }
  for (const x of [5, 10]) {
    const z = x === 5 ? 7 : 9;
    at(x, z);
    spin(
      x,
      -0.037,
      z,
      [
        [0, 0.239, deep],
        [0.45, 0.303, steel],
        [0.55, 0.309, enamel],
        [0.58, 0.256, steel],
        [0.531, 0.217, ink],
      ],
      12,
    );
    for (let i = 0; i < 3; i++) {
      const u = x + 0.176 * (i - 1);
      beam([x, 0.314, z], [u, 0.708 + i * 0.063, z + range(-0.103, 0.113)], 0.054, bone);
    }
  }

  // Folding stools retract into the deck on passable tiles.
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (![0x21d, 0x336].includes(map.tile(x, z))) continue;
      at(x, z);
      spin(
        x,
        0,
        z,
        [
          [0.001, 0.314, iron],
          [0.018, 0.277, steel],
          [0.023, 0.222, wine],
          [0.029, 0.194, 0xd76743],
        ],
        10,
      );
      rect(x, 0.033, z, 0.176, 0.029, bronze);
    }

  // The captain's cabin. A braided border and the red velvet bay remain
  // when all four pickup sprites have disappeared.
  for (const k of [0, 1]) {
    const w = k ? 0.022 : 0.046,
      color = k ? bone : gold;
    for (const s of sides) {
      const z = 9.5 + s * (1.842 - k * 0.116);
      for (const f of sides) {
        const x = 20.5 + (f * 7.689) / 4;
        at(x, z);
        rect(x, 0.006, z, 7.689 / 2, w, color);
      }
      at(15.5, 9.5);
      rect(15.5 + s * (0.876 - k * 0.109), 0.006, 9.5, w, 3.86, color);
      rect(15.5, 0.006, 9.5 + s * (1.828 - k * 0.112), 1.649, w, color);
    }
  }
  for (let j = 0; j < 12; j++) {
    const x = 17.191 + j * 0.591;
    at(x, 11.036);
    place(
      x,
      0,
      11.036,
      () => {
        rect(0, 0.006, 0, 0.118, 0.118, brass);
        rect(0, 0.01, 0, 0.064, 0.064, blue);
      },
      PI / 4,
    );
  }

  // Twin marine specimen vitrines at the head of the item alcove.
  for (const x of [15, 16]) {
    at(x, 8);
    panel(x, -0.068, 7.934, 0.967, 0.363, 0.966, oak);
    panel(x, 0.241, 7.934, 0.934, 1.326, 0.837, blue);
    panel(x, 0.427, 8.213, 0.831, 0.964, 0.273, 0x1789aa);
    for (const s of sides) {
      panel(x + s * 0.416, 0.241, 8.336, 0.053, 1.244, 0.091, brass);
      panel(x, 0.881 + s * 0.481, 8.313, 0.844, 0.066, 0.129, brass);
    }
    place(
      x,
      0.878,
      8.356,
      () => {
        // Pearl nautilus cut in low relief behind the glass.
        const curl = seq(28, (i) => {
          const a = (9.68 * i) / 27,
            r = 0.021 + 0.024 * a;
          return [r * cos(a), r * sin(a)];
        });
        ribbon(curl, 0, 0.091, ice);
        ribbon(curl, 0.012, 0.028, gold);
        ribbon(
          [
            [-0.289, 0.33],
            [-0.067, -0.362],
          ],
          0.018,
          0.051,
          mint,
        );
        ribbon(
          [
            [0.024, 0.343],
            [0.234, -0.304],
          ],
          0.019,
          0.02,
          ice,
        );
      },
      0,
      PI / 2,
    );
    panel(x, 1.49, 7.935, 0.981, 0.131, 0.919, bronze);
    panel(x, 1.606, 7.935, 0.992, 0.079, 0.942, brass);
    panel(x, 1.675, 7.958, 0.812, 0.051, 0.672, sea);
  }
  at(18.5, 8.5);
  port(18.5, 0.898, 7.336, 0.444, true);
  for (const x of [17.626, 19.374]) lamp(x, 0.647, 7.332);
  panel(18.5, -0.124, 8.508, 1.827, 0.336, 1.671, oak, 0.196);
  for (const s of sides)
    for (const f of sides) stud(18.5 + s * 0.703, 0.112, 8.5 + f * 0.731, 0.112, 0.481, brass);
  panel(18.5, 0.459, 8.5, 1.943, 0.211, 1.867, bronze, 0.174);
  panel(18.5, 0.634, 8.5, 1.976, 0.091, 1.894, light, 0.124);
  panel(18.5, 0.709, 8.5, 1.819, 0.053, 1.748, oak, 0.107);
  panel(18.5, 0.753, 8.5, 1.562, 0.031, 1.432, sea, 0.081);
  chart(18.501, 0.79, 8.46, 1.07, 0.869, -0.257);
  spin(
    19.204,
    0.756,
    9.156,
    [
      [0, 0.125, ink],
      [0.046, 0.123, brass],
      [0.066, 0.093, light],
    ],
    10,
  );
  ribbon(
    [
      [19.15, 9.19],
      [19.252, 9.117],
    ],
    0.834,
    0.021,
    poppy,
  );

  // The settee tiles have elevation 4 and cannot be entered from the
  // surrounding elevation 3 floor despite having no solid bit.
  at(21, 8.5);
  panel(21, 0.01, 8.5, 0.914, 0.249, 1.881, oak, 0.114);
  for (const z of [8.088, 8.912]) {
    panel(20.907, 0.237, z, 0.722, 0.247, 0.796, 0x294670, 0.137);
    panel(20.907, 0.441, z, 0.728, 0.075, 0.802, iron, 0.091);
    panel(20.907, 0.481, z, 0.696, 0.064, 0.76, blue, 0.103);
    for (const s of sides) stud(20.89, 0.543, z + s * 0.162, 0.027, 0.011, steel);
  }
  panel(21.274, 0.179, 8.5, 0.317, 0.782, 1.899, deep, 0.115);
  panel(21.281, 0.867, 8.5, 0.324, 0.119, 1.842, blue, 0.103);
  for (const z of [7.635, 9.365]) {
    panel(20.917, 0.16, z, 0.778, 0.497, 0.218, deep, 0.098);
    panel(20.918, 0.599, z, 0.754, 0.085, 0.216, bronze, 0.089);
  }

  // Ship in dry dock on the forward shelf. Taper bow and stern independently.
  at(23.5, 8);
  panel(23.5, -0.06, 7.989, 1.937, 0.785, 0.921, blue, 0.091);
  for (const s of sides) {
    panel(23.5 + s * 0.456, 0.071, 8.372, 0.847, 0.531, 0.134, sea);
    panel(23.5 + s * 0.456, 0.412, 8.45, 0.273, 0.065, 0.051, brass);
    stud(23.5 + s * 0.415, 0.741, 8, 0.104, 0.198, bronze);
  }
  panel(23.5, 0.671, 7.989, 1.981, 0.145, 0.943, brass);
  place(
    23.5,
    0.883,
    8,
    () => {
      const outline = [
        [0.814, 0],
        [0.534, 0.179],
        [0.237, 0.226],
        [-0.478, 0.209],
        [-0.738, 0.136],
        [-0.738, -0.136],
        [-0.478, -0.209],
        [0.237, -0.226],
        [0.534, -0.179],
      ];
      let prior;
      for (const [y, k, c] of [
        [0, 0.747, wine],
        [0.116, 0.921, poppy],
        [0.162, 0.943, ink],
        [0.317, 1, blue],
        [0.339, 1, bone],
        [0.35, 0.947, gold],
      ]) {
        const start = count();
        for (const [u, s] of outline) v(u * k, y + max(0, u - 0.368) * 0.119, s * k, c);
        if (prior !== undefined) join(prior, start, outline.length);
        else lid(start, outline.length, true);
        prior = start;
      }
      lid(prior, outline.length);
      panel(-0.075, 0.331, 0, 0.692, 0.137, 0.329, bone);
      panel(0.074, 0.462, 0, 0.284, 0.123, 0.263, enamel);
      for (let i = 0; i < 4; i++) panel(-0.304 + i * 0.151, 0.395, 0.167, 0.083, 0.055, 0.023, blue);
      for (let i = 0; i < 2; i++) {
        const u = -0.317 + 0.151 * i;
        spin(
          u,
          0.448,
          0,
          [
            [0, 0.067, bronze],
            [0.231, 0.067, poppy],
            [0.292, 0.067, ink],
          ],
          8,
        );
      }
      beam([0.325, 0.364, 0], [0.325, 0.882, 0], 0.019, brass);
      tri(v(0.322, 0.88, 0, poppy), v(0.114, 0.807, -0.066, coral), v(0.322, 0.742, 0, wine));
    },
    -0.077,
  );

  // Broad salt-tolerant foliage breaks up the drafting room. Leaves lean
  // toward the camera to keep the path behind each planter visible.
  function planter(x, z, h) {
    at(x, z);
    spin(
      x,
      -0.044,
      z,
      [
        [0, 0.271, deep],
        [0.122, 0.332, blue],
        [0.423, 0.391, sea],
        [0.452, 0.418, brass],
        [0.521, 0.415, gold],
        [0.543, 0.351, oak],
      ],
      10,
    );
    for (let j = 0; j < 17; j++) {
      const a = j * 2.4 + range(-0.29, 0.29),
        inner = j / 17;
      const r = range(0.443, 0.534) - inner * 0.221;
      const rise = h * (0.384 + 0.572 * inner) * range(0.8, 1.031);
      const tip = pick([0x91ce3e, 0x40c883, 0x8fda5b, 0xd9dd44, 0x6ce0a4]);
      for (let k = 0; k <= 4; k++) {
        const t = k / 4,
          l = r * (0.232 + 0.768 * t * t),
          ang = a + 0.34 * t;
        const u = x + l * cos(ang),
          s = z + l * sin(ang) + 0.118 * sin(PI * t);
        const w = 0.006 + 0.125 * sin(PI * t) ** 0.68;
        const y = 0.482 + rise * (1 - (1 - t * 1.316) ** 2);
        const col = mix(0x08433f, tip, t * t);
        const n = count();
        v(u + w * sin(ang), y - w * 0.39, s - w * cos(ang), col, 0.78);
        v(u, y + w * 0.37, s, mix(col, mint, 0.08), 1.21);
        v(u - w * sin(ang), y - w * 0.43, s + w * cos(ang), col);
        if (k) {
          quad(n - 3, n - 2, n + 1, n);
          quad(n - 2, n - 1, n + 2, n + 1);
        }
      }
    }
    for (let k = 0; k < 3; k++) {
      const a = (tau * k) / 3,
        u = x + 0.158 * cos(a),
        s = z + 0.081 + 0.158 * sin(a);
      const y = 0.455 + h * range(0.643, 0.834);
      beam([x, 0.442, z], [u, y, s], 0.016, 0x469751, 5);
      spin(
        u,
        y,
        s,
        [
          [0, 0.034, bronze],
          [0.071, 0.086, coral],
          [0.126, 0.058, gold],
          [0.165, 0.019, light],
        ],
        6,
      );
    }
  }
  for (const [x, z, h] of [
    [16, 16, 0.783],
    [24, 15, 0.916],
    [24, 16, 0.701],
    [24, 19, 0.851],
    [25, 19, 0.751],
  ])
    planter(x, z, h);

  const surface = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 });
  for (const batch of parts.values()) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(batch.p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(batch.c, 3));
    g.setIndex(batch.i);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, surface);
    mesh.userData.fieldMaterial = batch.material;
    mesh.receiveShadow = true;
    mesh.castShadow = batch.material === 0;
    root.add(mesh);
  }
}
