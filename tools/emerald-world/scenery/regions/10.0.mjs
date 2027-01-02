// Mauville • Wattson's dynamo hall
export const name = "Mauville City Gym";
export const indoor = true;
// Wattson, Shawn, Vivian, Ben, Kirk, Gym Guide, Angelo. The field owns poses.
export const actors = { 1: 2, 2: 2, 3: 1, 4: 3, 5: 2, 6: 8, 7: 8 };

// Serializable, in field coordinates. Switch numbers follow the scripts, not
// the order of the coord events. Each beam samples its *first blocking cell*.
// The north half of a horizontal beam and the south pole's cap are walkable.
const switches = [
  [0, 15],
  [4, 12],
  [3, 9],
  [8, 9],
].map(([x, z], i) => ({
  id: "Switch" + (i + 1),
  x,
  y: 0.038,
  z,
  raised: 0x205,
  pressed: 0x206,
}));
const posts = [],
  beams = [];
function post(x, z) {
  const id = "Post-" + x + "-" + z;
  const existing = posts.find((p) => p.id === id);
  if (existing) return existing;
  const p = { id, x, y: 0.81, z };
  posts.push(p);
  return p;
}
function span(bank, x, z, vertical = false) {
  const dx = vertical ? 0 : 1,
    dz = vertical ? 1 : 0;
  const a = post(x, z),
    b = post(x + 3 * dx, z + 3 * dz);
  const red = bank === "red";
  const contact = (p, s) => ({ post: p.id, x: p.x + s * 0.411 * dx, y: p.y, z: p.z + s * 0.411 * dz });
  beams.push({
    id: bank + (vertical ? "-V-" : "-H-") + x + "-" + z,
    bank,
    from: contact(a, 1),
    to: contact(b, -1),
    x: x + dx,
    z: z + dz,
    on: vertical ? (red ? 0x249 : 0x248) : red ? 0x22a : 0x228,
    off: vertical ? 0x21a : red ? 0x23a : 0x238,
    cells: [1, 2].map((i) => ({ x: x + i * dx, z: z + i * dz })),
  });
}
span("green", 3, 14);
span("green", 0, 11);
span("green", 6, 8, true);
span("green", 3, 7);
span("red", 3, 11, true);
span("red", 3, 11);
span("red", 6, 11);
post(3, 6);
post(6, 6);
post(3, 8);
export const anchors = { switches, posts, beams };

export default function mauville({ T, root, map, random }) {
  const { sin, cos, PI, hypot, abs, max, min, exp, floor } = Math;
  const tau = PI * 2,
    sides = [-1, 1],
    up = [0, 1, 0];
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const pick = (a) => a[floor(random() * a.length)];
  const ink = 0x18263c,
    plum = 0x382841,
    marine = 0x163d51,
    petrol = 0x15606a;
  const teal = 0x258882,
    jade = 0x5fc5ac,
    frost = 0xc7eee1,
    ivory = 0xfff4d5;
  const bronze = 0x803e2d,
    copper = 0xc46b35,
    gold = 0xf2ad42,
    silk = 0xffdd86;
  const wine = 0x852a37,
    red = 0xe64932,
    orange = 0xff8326,
    lemon = 0xffde33;
  const shadow = 0x484269,
    steel = 0x778fa5,
    china = 0xa9c8d0;
  const palette = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const tint = (c, f) => paint(c).clone().multiplyScalar(f);
  const mix = (c, b, t) => paint(c).clone().lerp(paint(b), t);
  const glow = (c) => tint(c, 1.84);
  const mint = glow(0x64ffd7),
    ember = glow(0xff7250),
    sun = glow(0xffe276);

  // One indexed mesh per assembly. Keep all mouldings in the same local
  // XZ drawing plane, then tip that plane up for wall reliefs and plaques.
  let P = [],
    N = [],
    C = [],
    I = [];
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: T.DoubleSide });
  function finish(label) {
    const g = new T.BufferGeometry();
    for (const [k, a] of [
      ["position", P],
      ["normal", N],
      ["color", C],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
    g.setIndex(I);
    const m = new T.Mesh(g, material);
    m.name = label;
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    P = [];
    N = [];
    C = [];
    I = [];
    return m;
  }
  let basis = new T.Matrix4();
  function at(x, y, z, fn, yaw = 0, pitch = 0, scale = 1) {
    const parent = basis;
    const r = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, 0, "YXZ"));
    r.scale(new T.Vector3(scale, scale, scale)).setPosition(x, y, z);
    basis = parent.clone().multiply(r);
    fn();
    basis = parent;
  }
  const front = (x, y, z, fn, tilt = 0) => at(x, y, z, fn, 0, PI / 2 - tilt);
  const p = new T.Vector3(),
    n = new T.Vector3(),
    v = new T.Vector3();
  function vertex(x, y, z, normal, c) {
    const i = P.length / 3;
    p.set(x, y, z).applyMatrix4(basis).toArray(P, P.length);
    n.fromArray(normal).transformDirection(basis).toArray(N, N.length);
    paint(c).toArray(C, C.length);
    return i;
  }
  function face(points, colors) {
    const [a, b, c] = points;
    p.fromArray(a);
    const normal = n.fromArray(b).sub(p).cross(v.fromArray(c).sub(p)).normalize().toArray();
    const start = P.length / 3;
    points.forEach((q, i) => {
      vertex(...q, normal, Array.isArray(colors) ? colors[i] : colors);
      if (i >= 2) I.push(start, start + i - 1, start + i);
    });
  }
  function inlay(loop, y, c) {
    const start = P.length / 3;
    loop.forEach(([x, z], i) => vertex(x, y, z, up, Array.isArray(c) ? c[i] : c));
    const tris = T.ShapeUtils.triangulateShape(
      loop.map(([x, z]) => new T.Vector2(x, z)),
      [],
    );
    for (const [a, b, d] of tris) I.push(start + a, start + d, start + b);
  }
  // Rounded ends carry their own radial normals. Opposite edges of a
  // rolled lip share vertices along the curve, split across the crease.
  const circle = (count) =>
    range(count, (i) => {
      const a = (tau * i) / count;
      return [0, 0, cos(a), sin(a)];
    });
  function corners(x, z, w, d, r, k = 3) {
    return range(4 * (k + 1), (i) => {
      const j = floor(i / (k + 1)),
        a = ((j + (i % (k + 1)) / k) * PI) / 2;
      return [
        x + (j === 0 || j === 3 ? 1 : -1) * (w / 2 - r),
        z + (j < 2 ? 1 : -1) * (d / 2 - r),
        cos(a),
        sin(a),
      ];
    });
  }
  function mould(loop, rows, cap) {
    const count = loop.length;
    for (let j = 1; j < rows.length; j++) {
      const [h, r] = rows[j - 1],
        [y, R, c] = rows[j],
        base = P.length / 3;
      loop.forEach(([x, z, dx, dz], i) => {
        const normal = [dx * (y - h), r - R, dz * (y - h)];
        const a = base + 2 * i,
          b = base + 2 * ((i + 1) % count);
        const col = typeof c === "function" ? c(dx, dz, i) : c;
        vertex(x + r * dx, h, z + r * dz, normal, Array.isArray(col) ? col[0] : col);
        vertex(x + R * dx, y, z + R * dz, normal, Array.isArray(col) ? col[1] : col);
        I.push(a, a + 1, b + 1, a, b + 1, b);
      });
    }
    if (cap != null) {
      const [h, r] = rows.at(-1);
      inlay(
        loop.map(([x, z, dx, dz]) => [x + r * dx, z + r * dz]),
        h,
        cap,
      );
    }
  }
  const turn = (rows, cap, k = 16) => mould(circle(k), rows, cap);
  const outline = (x, z, w, d, r, k) =>
    corners(x, z, w, d, r, k).map(([a, b, u, v]) => [a + r * u, b + r * v]);
  const rect = (x, z, w, d) => [
    [x - w / 2, z - d / 2],
    [x + w / 2, z - d / 2],
    [x + w / 2, z + d / 2],
    [x - w / 2, z + d / 2],
  ];
  function block(x, y, z, w, h, d, r, c, k = 2) {
    const b = min(r * 0.54, h * 0.3, 0.058);
    mould(
      corners(x, z, w, d, r, k),
      [
        [y, r - b],
        [y + b, r, tint(c, 0.62)],
        [y + h - b, r, [tint(c, 0.76), c]],
        [y + h, r - b, tint(c, 1.23)],
      ],
      c,
    );
  }
  function arc(x, z, y, r, w, c, a = 0, b = tau, k = 32) {
    let last;
    for (let i = 0; i <= k; i++) {
      const t = a + ((b - a) * i) / k,
        u = cos(t),
        v = sin(t);
      const q = vertex(x + r * u, y, z + r * v, up, c);
      vertex(x + (r + w) * u, y, z + (r + w) * v, up, c);
      if (i) I.push(last, q, q + 1, last, q + 1, last + 1);
      last = q;
    }
  }
  function dot(x, z, y, r, c, k = 10) {
    inlay(
      range(k, (i) => [x + r * cos((tau * i) / k), z + r * sin((tau * i) / k)]),
      y,
      c,
    );
  }
  // Continuous, mitred copper traces, including the 45° bends at junctions.
  function line(pts, y, w, c) {
    let last;
    const side = (a, b) => {
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        l = hypot(dx, dz);
      return [-dz / l, dx / l];
    };
    pts.forEach(([x, z], i) => {
      const a = side(pts[max(i - 1, 0)], pts[max(i, 1)]);
      const b = side(pts[min(i, pts.length - 2)], pts[min(i + 1, pts.length - 1)]);
      const f = (w * 0.5) / (1 + a[0] * b[0] + a[1] * b[1]),
        u = (a[0] + b[0]) * f,
        v = (a[1] + b[1]) * f;
      const q = vertex(x + u, y, z + v, up, c);
      vertex(x - u, y, z - v, up, c);
      if (i) I.push(last, q, q + 1, last, q + 1, last + 1);
      last = q;
    });
  }
  function pipe(pts, r, c, steps = pts.length * 2, k = 7) {
    const curve = new T.CatmullRomCurve3(pts.map((a) => new T.Vector3(...a)));
    const g = new T.TubeGeometry(curve, steps, r, k);
    const { position: a, normal: b } = g.attributes,
      start = P.length / 3;
    for (let i = 0; i < a.count; i++)
      vertex(a.getX(i), a.getY(i), a.getZ(i), [b.getX(i), b.getY(i), b.getZ(i)], c);
    for (const i of g.index.array) I.push(start + i);
  }
  function flash(x, z, y, s, c) {
    inlay(
      [
        [-0.04, -0.5],
        [0.32, -0.5],
        [0.07, -0.115],
        [0.346, -0.115],
        [-0.22, 0.522],
        [-0.071, 0.082],
        [-0.33, 0.082],
      ].map(([u, v]) => [x + s * u, z + s * v]),
      y,
      c,
    );
  }
  const glint = (x, z, y, r, c) =>
    inlay(
      [
        [x - r, z],
        [x - r * 0.22, z - r * 0.24],
        [x, z - r * 1.38],
        [x + r * 0.22, z - r * 0.24],
        [x + r, z],
        [x + r * 0.22, z + r * 0.24],
        [x, z + r * 1.38],
        [x - r * 0.22, z + r * 0.24],
      ],
      y,
      c,
    );

  // The walking surface follows the shoulders of the ROM layout. In
  // particular the eastern catwalk is only one tile deep behind the bench.
  const { width, height } = map;
  const mid = (width - 1) / 2,
    exit = (map.warps[0].x + map.warps[1].x) / 2;
  const hard = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++)
      if (map.solid(x, z) && !beams.some((b) => b.cells.some((q) => q.x === x && q.z === z)))
        hard.push([x, z]);
  const bays = [
    [3, 7, 2, 8],
    [7, 10, 8, 13],
    [0, 3, 9, 17],
    [3, 7, 8, 17],
    [7, 10, 15, 17],
    [2, 8, 17, 21],
  ];
  function terrazzo(x, z) {
    let d = min(x + 0.5, width - 0.5 - x, height - 0.5 - z);
    for (const [a, b] of hard) {
      if (abs(x - a) > 1.65 || abs(z - b) > 1.65) continue;
      d = min(d, hypot(max(0, abs(x - a) - 0.39), max(0, abs(z - b) - 0.39)));
    }
    // A lozenge weave, rubbed thin near the walls. Cool contact shading
    // surrounds each foot even in the diffuse shadow of the window bays.
    const grain = 0.023 * sin(4 * x + 3 * z + sin(z * 5)) + 0.035 * (random() - 0.5);
    const a = abs(x + z - Math.round(x + z)),
      b = abs(x - z - Math.round(x - z));
    const cut = min(a, b),
      edge = exp(-((cut - 0.185) ** 2) * 390);
    const diamond = T.MathUtils.smoothstep(cut, 0.11, 0.33) * min(1, d * 1.7);
    const light = 0.165 * max(0, cos(z * 2.17 - x * 1.06 + sin(x * 1.8) * 0.07)) ** 4;
    return mix(0xffe4a1, 0xffbc32, 0.57 * diamond)
      .multiplyScalar(0.893 + grain + light - 0.042 * edge)
      .lerp(paint(0x62324a), 0.72 * exp(-max(0, d) * 3.86));
  }
  for (const [x0, x1, z0, z1] of bays) {
    const density = 8,
      stride = (x1 - x0) * density + 1;
    for (let j = 0; j <= (z1 - z0) * density; j++)
      for (let i = 0; i < stride; i++) {
        const x = x0 - 0.5 + i / density,
          z = z0 - 0.5 + j / density;
        const q = vertex(x, 0, z, up, terrazzo(x, z));
        if (j && i) I.push(q - stride - 1, q - 1, q, q - stride - 1, q, q - stride);
      }
    for (let i = 0; i < (z1 - z0) * (x1 - x0) * 5; i++) {
      const x = x0 - 0.46 + random() * (x1 - x0 - 0.08),
        z = z0 - 0.46 + random() * (z1 - z0 - 0.08);
      const r = 0.012 + 0.028 * random() ** 2;
      inlay(
        [
          [x - r, z],
          [x + 0.4 * r, z - 0.71 * r],
          [x + r, z + 0.33 * r],
          [x, z + r * 0.77],
        ],
        0.003,
        pick([0xeab56d, 0xffedad, 0xffe19a, 0xf5c880]),
      );
    }
    const floorMesh = finish("Sunstone • " + x0 + "," + z0);
    floorMesh.userData.fieldMaterial = 6;
    floorMesh.castShadow = false;
  }

  // The floor under each discharge is flush. Two coloured enamel fillets
  // run between the actual terminals, including both vertical spans.
  const circuit = (bank) => (bank === "red" ? [wine, red, ember] : [marine, 0x079675, mint]);
  for (const b of beams) {
    const [edge, core] = circuit(b.bank);
    const a = b.from,
      d = b.to,
      horizontal = a.z === d.z;
    at(
      (a.x + d.x) / 2,
      0,
      (a.z + d.z) / 2,
      () => {
        inlay(rect(0, 0, 2.42, 0.274), 0.007, bronze);
        inlay(rect(0, 0, 2.42, 0.233), 0.01, silk);
        inlay(rect(0, 0, 2.42, 0.184), 0.013, edge);
        for (const s of sides) {
          inlay(rect(0, s * 0.055, 2.4, 0.035), 0.016, core);
          for (let j = 0; j < 3; j++) {
            const x = s * (0.86 - 0.16 * j);
            line(
              [
                [x + s * 0.05, -0.116],
                [x, 0],
                [x + s * 0.05, 0.116],
              ],
              0.019,
              0.049,
              j === 0 ? ivory : gold,
            );
          }
        }
        arc(0, 0, 0.017, 0.162, 0.034, bronze, 0, tau, 16);
        dot(0, 0, 0.02, 0.164, edge, 16);
        dot(0, 0, 0.023, 0.117, core, 16);
        at(0, 0, 0, () => flash(0, 0, 0.026, 0.2, ivory), horizontal ? 0 : PI / 2);
      },
      horizontal ? 0 : -PI / 2,
    );
  }
  // The foot of each key branches to the local bus. Keep the trainer
  // lanes and the northern passage free of raised cable runs.
  const feeds = [
    [
      [0, 13.73],
      [0.42, 13.31],
      [0.42, 11.65],
      [0, 11.23],
    ],
    [
      [5.34, 12],
      [6, 11.34],
      [6, 11],
    ],
    [
      [2.5, 9],
      [2.23, 9.27],
      [2.23, 10.28],
      [2.95, 11],
    ],
    [
      [8.6, 9],
      [9, 9.4],
      [9, 11],
    ],
  ];
  for (const [i, { x, z }] of switches.entries()) {
    const lead = [[x, z], ...feeds[i]];
    line(lead, 0.006, 0.128, 0xb0643a);
    line(lead, 0.009, 0.086, gold);
    line(lead, 0.012, 0.031, ivory);
    for (const [x, z] of lead.slice(1, -1)) {
      dot(x, z, 0.015, 0.086, copper);
      dot(x, z, 0.018, 0.057, silk);
      dot(x, z, 0.021, 0.026, bronze, 7);
    }
  }
  finish("Recessed busbars");

  const keys = [];
  for (const key of switches) {
    const { x, z, y } = key;
    at(x, 0, z, () => {
      // Clip the corners around the round key. Keep the contact ring
      // and the full travel of the separate moving prop unobstructed.
      mould(
        corners(0, 0, 0.952, 0.952, 0.19, 1),
        [
          [-0.006, 0.19],
          [0.012, 0.174, marine],
          [0.016, 0.156, gold],
        ],
        petrol,
      );
      turn(
        [
          [0.015, 0.438],
          [0.021, 0.416, silk],
          [0.022, 0.397, copper],
          [0.019, 0.374, ink],
        ],
        ink,
        24,
      );
      for (const s of sides)
        for (const t of sides) {
          at(s * 0.337, 0.015, t * 0.337, () =>
            turn(
              [
                [0, 0.029],
                [0.006, 0.025, bronze],
              ],
              gold,
              6,
            ),
          );
          dot(s * 0.337, t * 0.337, 0.024, 0.012, bronze, 6);
        }
    });
    finish(key.id + " • well");
    at(x, y, z, () => {
      turn(
        [
          [-0.035, 0.366],
          [-0.015, 0.366, wine],
          [-0.005, 0.339, orange],
          [0, 0.305, red],
        ],
        wine,
        24,
      );
      arc(0, 0, 0.002, 0.269, 0.014, orange, 0.027, PI - 0.031, 12);
      arc(0, 0, 0.002, 0.269, 0.014, silk, PI + 0.05, tau - 0.091, 12);
      flash(0, 0, 0.004, 0.533, bronze);
      flash(0, -0.02, 0.009, 0.52, sun);
      flash(0.006, -0.063, 0.012, 0.348, ivory);
    });
    keys.push(finish(key.id));
  }

  // Glazed bells share a copper spindle. The unused insulators at the
  // north throat end lower, leaving daylight between successive caps.
  const metal = (x, z) => tint(gold, 0.62 + 0.24 * z + 0.8 * max(0, cos(x * 8 - 0.3)) ** 6);
  const glaze = (x, z) => {
    const c = mix(0x7394b8, 0xfff2ce, 0.48 - 0.35 * x + 0.17 * z);
    return [c, mix(c, ivory, 0.52)];
  };
  for (const pole of posts) {
    const { id, x, y, z } = pole;
    const sockets = beams.flatMap((b) => {
      const tip = b.from.post === id ? b.from : b.to.post === id ? b.to : null;
      return tip ? [{ dx: Math.sign(tip.x - x), dz: Math.sign(tip.z - z), bank: b.bank }] : [];
    });
    const junction = sockets.length > 1;
    const width = junction ? 0.814 : 0.738;
    at(x, 0, z, () => {
      mould(
        corners(0, 0, width, width, 0.168, 1),
        [
          [-0.018, 0.157],
          [0.056, 0.168, ink],
          [0.096, 0.142, marine],
          [0.116, 0.139, metal],
          [0.182, 0.121, [petrol, teal]],
          [0.217, 0.085, jade],
        ],
        petrol,
      );
      for (const s of sides)
        for (const t of sides) {
          const u = s * (width / 2 - 0.132),
            v = t * (width / 2 - 0.132);
          at(u, 0.216, v, () =>
            turn(
              [
                [0, 0.041],
                [0.017, 0.032, bronze],
              ],
              silk,
              6,
            ),
          );
        }
      const spindle = [
        [0.21, 0.232],
        [0.254, 0.241, metal],
        [0.284, 0.167, bronze],
      ];
      const bells = [[0.284, 0.304]];
      if (sockets.length) bells.push([0.472, junction ? 0.292 : 0.26]);
      for (const [h, r] of bells) {
        spindle.push(
          [h + 0.034, r - 0.018, 0x505473],
          [h + 0.067, r, steel],
          [h + 0.097, r - 0.014, glaze],
          [h + 0.14, 0.171, [ivory, frost]],
          [h + 0.154, 0.155, bronze],
          [h + 0.188, 0.155, metal],
        );
      }
      turn(spindle, undefined, 12);

      // The shroud carries a fired enamel sector facing each real socket.
      // Leave the annulus clear for the host's live contact overlay.
      at(0, sockets.length ? 0 : -0.188, 0, () => {
        const r = junction ? 0.351 : 0.314;
        turn(
          [
            [0.649, 0.15],
            [0.692, r - 0.064, bronze],
            [0.724, r - 0.013, metal],
            [0.758, r, marine],
            [0.876, r, [marine, petrol]],
            [0.913, r - 0.012, teal],
            [0.944, r - 0.038, metal],
            [0.953, r - 0.051, silk],
          ],
          undefined,
          16,
        );
        const rim = circle(16).map(([, , u, v]) => [u, v]);
        rim.forEach(([u, v], i) => {
          const [a, b] = rim[(i + 1) % rim.length];
          const socket = sockets.find(({ dx, dz }) => dx * (u + a) + dz * (v + b) > 1.75);
          const [edge, c] = socket ? circuit(socket.bank) : [ink, petrol];
          const point = (x, z, r) => [x * r, 0.953, z * r];
          face(
            [point(u, v, r - 0.051), point(u, v, 0.184), point(a, b, 0.184), point(a, b, r - 0.051)],
            [c, edge, edge, c],
          );
        });
        turn(
          [
            [0.953, 0.184],
            [0.99, 0.169, glaze],
            [1.008, 0.127, ivory],
            [1.008, 0.089, bronze],
          ],
          ink,
          16,
        );
        turn(
          [
            [1.005, 0.079],
            [1.029, 0.079, metal],
            [1.042, 0.064, silk],
          ],
          gold,
          6,
        );
        at(0, 0, 0, () => inlay(rect(0, 0, 0.096, 0.026), 1.045, bronze), PI / 4);
      });
      for (const { dx, dz, bank } of sockets) {
        const [edge, core] = circuit(bank);
        at(
          0,
          y,
          0,
          () => {
            turn(
              [
                [0.265, 0.128],
                [0.356, 0.128, edge],
                [0.375, 0.11, core],
                [0.394, 0.108, metal],
                [0.411, 0.084, silk],
                [0.411, 0.058, bronze],
              ],
              ink,
              10,
            );
          },
          Math.atan2(dx, dz),
          PI / 2,
        );
      }
    });
    finish(id);
  }

  // Only these seven strokes may cross a walking lane above the floor.
  // The static archive has no tile observer. A Three host can call the
  // returned sync(tile) after loading or stepping on a switch. Sample each
  // span independently so a cleared gym can have both banks extinguished.
  let arcs, indicators;
  function discharge(beam) {
    const { from: a, to: b } = beam;
    const [, core, light] = circuit(beam.bank);
    const length = hypot(b.x - a.x, b.z - a.z);
    const stroke = [
      [0, 0],
      [0.12, 0.04],
      [0.18, -0.068],
      [0.31, 0.075],
      [0.35, -0.035],
      [0.47, 0.12],
      [0.5, -0.061],
      [0.66, 0.037],
      [0.72, -0.07],
      [0.85, 0.065],
      [0.91, -0.025],
      [1, 0],
    ];
    at(
      a.x,
      a.y,
      a.z,
      () => {
        const phase = beam.x * 7 + beam.z;
        const bolt = stroke.map(([t, r], i) => [length * t, r * (1 + 0.41 * cos(i * 11 + phase))]);
        for (const [w, c, h] of [
          [0.125, core, 0],
          [0.076, light, 0.012],
          [0.029, glow(ivory), 0.024],
        ]) {
          line(bolt, h, w, c);
        }
        for (const [i, s] of [
          [2, -1],
          [7, 1],
        ]) {
          const [x, z] = bolt[i];
          line(
            [
              [x, z],
              [x + 0.066, z + s * 0.083],
              [x + 0.12, z + s * 0.049],
              [x + 0.235, z + s * 0.134],
            ],
            0.016,
            0.021,
            light,
          );
          glint(x + 0.248, z + s * 0.137, 0.024, 0.045, glow(ivory));
        }
      },
      a.x === b.x ? -PI / 2 : 0,
      0.62,
    );
    for (const tip of [a, b]) {
      const { x, z } = posts.find((p) => p.id === tip.post);
      const angle = Math.atan2(tip.z - z, tip.x - x);
      for (let j = -1; j <= 1; j++) {
        const t = angle + j * 0.5;
        arc(x, z, 0.977, 0.209, 0.089, j ? light : glow(ivory), t - 0.207, t + 0.207, 5);
      }
    }
    const m = finish(beam.id);
    m.castShadow = false;
    return m;
  }
  function sync(tile = map.tile) {
    arcs ??= beams.map(discharge);
    indicators ??= switches.map(({ x, z, id }) => {
      arc(x, z, 0.025, 0.374, 0.066, mint);
      for (const s of sides) glint(x + s * 0.414, z, 0.029, 0.05, glow(ivory));
      return finish(id + " • closed contact");
    });
    beams.forEach((b, i) => {
      arcs[i].visible = (tile(b.x, b.z) & 1023) === b.on;
    });
    switches.forEach((s, i) => {
      const down = (tile(s.x, s.z) & 1023) === s.pressed;
      keys[i].position.y = down ? -0.015 : 0;
      indicators[i].visible = down;
    });
  }

  // The case is continuous around both shoulders of the cutaway. Cast
  // bronze feet, a recessed indigo shadow line and a rolled enamel rim.
  const hull = [];
  const perimeter = [
    [1.69, -0.12],
    [7.31, -0.12],
    [7.31, 6.14],
    [10.22, 6.14],
    [10.22, 17.28],
    [8.24, 17.28],
    [8.24, 20.78],
    [0.76, 20.78],
    [0.76, 17.28],
    [-1.22, 17.28],
    [-1.22, 7.14],
    [1.69, 7.14],
  ];
  perimeter.forEach(([x, z], i) => {
    const [a, b] = perimeter.at(i - 1),
      [c, d] = perimeter[(i + 1) % perimeter.length];
    const u = Math.sign(x - a),
      v = Math.sign(z - b),
      s = Math.sign(c - x),
      t = Math.sign(d - z);
    const dir = u * t - s * v;
    for (let j = 0; j <= 5; j++) {
      const l = cos((j * PI) / 10),
        q = sin((j * PI) / 10);
      const dx = l * v + q * t,
        dz = -l * u - q * s;
      hull.push([x + 0.4 * (s - u + dir * dx), z + 0.4 * (t - v + dir * dz), dx, dz]);
    }
  });
  // Inset corners bend inward, so their radius shrinks as the lip flares.
  mould(
    hull,
    [
      [-1.16, -0.12],
      [-1.01, 0.036, plum],
      [-0.91, 0.088, marine],
      [-0.86, 0.088, copper],
      [-0.78, 0.012, gold],
      [-0.66, 0, ink],
      [-0.28, 0, [marine, petrol]],
      [-0.216, 0.08, jade],
      [-0.163, 0.088, marine],
      [-0.097, 0.086, copper],
      [-0.056, 0.024, silk],
      [-0.043, -0.092, teal],
    ],
    marine,
  );
  finish("Enamel and brass case");

  function lamp(x, y, z, r) {
    at(
      x,
      y,
      z,
      () => {
        turn(
          [
            [0, 0.13],
            [0.1, 0.12, marine],
            [0.15, 0.146, gold],
            [0.18, 0.137, silk],
            [0.243, 0.184, orange],
            [0.341, 0.176, sun],
            [0.403, 0.115, glow(ivory)],
            [0.427, 0.095, gold],
            [0.466, 0.05, copper],
          ],
          silk,
          10,
        );
      },
      0,
      0,
      r,
    );
  }

  // Folded leaves with a bright keel and a curling point. Flower petals
  // sit on a separate whorl well clear of the darker, overhanging leaves.
  function blade(angle, h, lift, reach, w, c) {
    at(
      0,
      h,
      0,
      () => {
        let left, spine, right;
        for (let i = 0; i <= 4; i++) {
          const t = i / 4,
            a = sin(PI * t),
            y = lift * (t * 0.74 + 0.57 * a),
            z = reach * t;
          const side = w * a ** 0.72,
            slope = lift * (0.74 + 0.57 * PI * cos(PI * t));
          const value = 0.42 + 0.67 * t + 0.21 * a,
            col = tint(c, value);
          const ridge = vertex(0, y + w * 0.34 * a, z, [0, reach, -slope], mix(col, silk, 0.17 * t));
          const ear = (s) =>
            vertex(s * side, y, z, [s * 0.45 * reach, reach, -slope], s < 0 ? col : tint(col, 0.66));
          const lo = i === 0 || i === 4 ? ridge : ear(-1),
            hi = i === 0 || i === 4 ? ridge : ear(1);
          if (i > 0) {
            if (i !== 4) I.push(left, lo, ridge, spine, ridge, hi);
            if (i !== 1) I.push(left, ridge, spine, spine, hi, right);
          }
          left = lo;
          spine = ridge;
          right = hi;
        }
      },
      angle,
    );
  }
  function flower(x, y, z, r) {
    at(
      x,
      y,
      z,
      () => {
        for (let i = 0; i < 6; i++) {
          const a = (i * tau) / 6,
            u = cos(a),
            v = sin(a);
          face(
            [
              [0.13 * u, 0, 0.13 * v],
              [0.64 * u - 0.34 * v, 0.18, 0.64 * v + 0.34 * u],
              [u, 0.39, v],
              [0.64 * u + 0.34 * v, 0.18, 0.64 * v - 0.34 * u],
            ],
            [red, orange, silk, lemon],
          );
        }
        turn(
          [
            [0, 0.35],
            [0.24, 0.247, sun],
            [0.305, 0.188, copper],
          ],
          gold,
          7,
        );
      },
      random(),
      0.36,
      r,
    );
  }
  function spray(x, y, z, r, bloom = false) {
    at(
      x,
      y,
      z,
      () => {
        const angle = random() * tau;
        for (let j = 0; j < 14; j++) {
          const f = j / 14;
          blade(
            angle + 2.4 * j,
            0.086 * f,
            0.22 + 0.52 * f + 0.18 * random(),
            0.59 - 0.33 * f + 0.135 * random(),
            0.128 + 0.06 * random(),
            pick(j < 6 ? [0x147063, 0x238660, 0x3f994f] : [0xb2d946, 0x60c843, 0x89bc38, 0x49bd79]),
          );
        }
        if (bloom)
          for (let j = 0; j < 3; j++) {
            const a = angle + j * 2.19;
            flower(0.257 * cos(a), 0.55 + j * 0.086, 0.257 * sin(a), 0.122 + j * 0.019);
          }
      },
      0,
      0,
      r,
    );
  }
  // Lip of the sunken planter, with a tendril trailing down the outside
  // of the case. The central vein tips out of the wall on each leaf.
  function vine(x, y, z, yaw, r) {
    at(
      x,
      y,
      z,
      () => {
        const a = random() * tau;
        const tip = (t) => [0.105 * sin(a + 5.3 * t), -0.93 * t, 0.14 * sin(t * PI * 0.59)];
        pipe(
          range(6, (i) => tip(i / 5)),
          0.017,
          0x719432,
          8,
          5,
        );
        for (let j = 0; j < 9; j++) {
          const [u, v, w] = tip(j / 9),
            s = j % 2 ? 1 : -1,
            l = 0.214 - 0.013 * j;
          const c = pick([0x9dc739, 0x57b54e, 0x338355, 0x36ad78]);
          const stem = [u, v, w],
            point = [u + s * l, v - 0.85 * l, w + l * 0.45];
          const rib = [u + s * l * 0.58, v - 0.35 * l, w + l * 0.65];
          const top = [u + s * l * 0.81, v + 0.037, w + l * 0.22],
            low = [u + s * 0.038, v - 0.69 * l, w + l * 0.18];
          const facets = [
            [stem, top, rib, [petrol, tint(c, 1.19), c]],
            [rib, top, point, [c, tint(c, 1.19), jade]],
            [stem, rib, low, [teal, tint(c, 0.87), tint(c, 0.58)]],
            [rib, point, low, [tint(c, 0.87), c, tint(c, 0.58)]],
          ];
          for (const [a, b, d, hues] of facets) {
            if (s < 0) face([a, b, d], hues);
            else face([d, b, a], hues.reverse());
          }
        }
      },
      yaw,
      0,
      r,
    );
  }
  function planter(x, z, w, d, y, r) {
    const bend = min(0.241, d * 0.39);
    mould(
      corners(x, z, w, d, bend),
      [
        [-0.11, bend - 0.07],
        [0.044, bend, marine],
        [y - 0.095, bend - 0.018, teal],
        [y - 0.069, bend + 0.015, gold],
        [y, bend + 0.015, silk],
        [y, bend - 0.067, copper],
      ],
      plum,
    );
    const count = max(1, Math.round(w / (r * 0.84)));
    for (let j = 0; j < count; j++)
      spray(
        x + w * ((j + 0.5) / count - 0.5),
        y,
        z - 0.134 + (random() - 0.5) * 0.072,
        r * (0.79 + 0.14 * random()),
        j % 3 === 0,
      );
  }

  // The side rails sit outside the collision boundary. Lower cutaways at
  // the elbows keep the cross-aisles visible from the field camera.
  function rail(x, z, w, h, angle = 0) {
    at(
      x,
      0,
      z,
      () => {
        mould(
          corners(0, 0, w, 0.58, 0.207),
          [
            [-0.073, 0.2],
            [0.08, 0.214, marine],
            [0.126, 0.166, gold],
            [h - 0.105, 0.166, teal],
            [h - 0.062, 0.216, frost],
            [h, 0.163, jade],
          ],
          petrol,
        );
        inlay(outline(0, 0, w - 0.157, 0.296, 0.117), h + 0.005, marine);
        line(
          [
            [-w * 0.5 + 0.147, 0],
            [w * 0.5 - 0.147, 0],
          ],
          h + 0.011,
          0.057,
          gold,
        );
        const count = Math.ceil(w / 1.9);
        for (let j = 0; j <= count; j++) {
          const u = (j / count - 0.5) * (w - 0.46);
          at(u, h, 0, () => {
            turn(
              [
                [0, 0.159],
                [0.067, 0.147, metal],
                [0.091, 0.116, ink],
                [0.124, 0.098, sun],
              ],
              ivory,
              10,
            );
          });
        }
      },
      angle,
    );
  }
  for (const s of sides) {
    rail(mid + s * 2.31, s < 0 ? 4.17 : 3.67, s < 0 ? 6.58 : 5.58, 0.71, PI / 2);
    rail(mid + s * 5.31, s < 0 ? 12.45 : 11.95, s < 0 ? 9.46 : 10.46, 0.46, PI / 2);
    rail(mid + s * 3.31, 18.62, 4.04, 0.41, PI / 2);
    rail(mid + s * 4.16, 16.81, 2.201, 0.27);
    for (const z of [17.45, 19.63]) lamp(mid + s * 3.31, 0.4, z, 0.91);
    for (const z of s < 0 ? [9.25, 12.95, 15.93] : [8.46, 10.16, 15.94])
      spray(mid + s * 5.383, 0.46, z, 0.536, z > 12);
    for (const z of [11.45, 15.74]) {
      spray(mid + s * 5.408, 0.445, z, 0.568, true);
      vine(mid + s * 5.61, 0.44, z, (s * PI) / 2, 0.924);
    }
    spray(mid + s * 3.416, 0.399, 18.79, 0.602, true);
    spray(mid + s * 2.417, 0.685, 4.04, 0.578, true);
    spray(mid + s * 4.163, 0.26, 16.942, 0.596, true);
    vine(mid + s * 4.164, 0.259, 17.157, 0, 0.861);
    // Narrow brass fillet on the floor side of the balustrade. Stop
    // short of each corner to keep the switch and post bases distinct.
    for (const [x, z, d] of [
      [1.806, 4.706, 1.61],
      [4.788, 9.718, 1.36],
      [4.788, 12.01, 0.79],
      [4.788, 15.828, 1.17],
      [2.806, 18.239, 2.881],
    ]) {
      const u = mid + x * s;
      line(
        [
          [u, z - d / 2],
          [u, z + d / 2],
        ],
        0.006,
        0.054,
        copper,
      );
      line(
        [
          [u, z - d / 2],
          [u, z + d / 2],
        ],
        0.01,
        0.023,
        silk,
      );
      for (const k of sides) {
        dot(u, z + (k * d) / 2, 0.013, 0.055, bronze);
        dot(u, z + (k * d) / 2, 0.017, 0.033, silk, 7);
      }
    }
    finish(s < 0 ? "West gallery" : "East gallery");
  }

  // Arched clerestories. The low sun in the upper glass dissolves to
  // lagoon blue at the sill, with a pair of reflected diagonal streaks.
  function windowBay(x, y, z, w, h) {
    front(x, y, z, () => {
      const crown = (r, b) => [
        [-r, b],
        ...range(17, (i) => [-r * cos((PI * i) / 16), -h + w * 0.5 - r * sin((PI * i) / 16)]),
        [r, b],
      ];
      const r = w / 2;
      inlay(crown(r, 0.04), 0, ink);
      inlay(crown(r - 0.044, -0.018), 0.016, gold);
      inlay(crown(r - 0.084, -0.052), 0.03, petrol);
      const glass = crown(r - 0.122, -0.104);
      inlay(
        glass,
        0.044,
        glass.map(([, t]) => mix(0x55cdd0, sun, min(1, (-t / h) * 1.23))),
      );
      for (const j of [0, 0.15]) {
        const f = j === 0 ? 0.115 : 0.036;
        inlay(
          [
            [-r + 0.136, -h * 0.41 + j],
            [-r + 0.136, -h * 0.41 + j + f],
            [r - 0.136, -h * 0.61 + j + f],
            [r - 0.136, -h * 0.61 + j],
          ],
          0.054,
          glow(0xffefb1),
        );
      }
      for (const s of sides) {
        const a = s * (r - 0.1) * 0.46;
        inlay(rect(a, -(h - 0.16) / 2 - 0.043, 0.043, h - 0.26), 0.065, copper);
        inlay(rect(a - 0.009, -(h - 0.16) / 2 - 0.043, 0.018, h - 0.26), 0.071, silk);
      }
      inlay(rect(0, -h * 0.691, w - 0.135, 0.056), 0.075, copper);
      inlay(rect(0, -h * 0.697, w - 0.145, 0.024), 0.08, silk);
      glint(0, -h * 0.69, 0.086, min(0.125, w * 0.11), ivory);
    });
    block(x, y - 0.136, z, w + 0.152, 0.185, 0.36, 0.08, teal);
    block(x, y + 0.041, z, w + 0.073, 0.064, 0.32, 0.06, silk);
  }
  function casing(x, z, w, h) {
    block(x, -0.068, z - 0.47, w, h, 0.94, 0.2, petrol);
    block(x, 0.013, z - 0.38, w + 0.012, 0.288, 0.83, 0.158, marine);
    block(x, 0.287, z - 0.397, w + 0.016, 0.084, 0.896, 0.13, copper);
    block(x, 0.358, z - 0.392, w + 0.034, 0.043, 0.926, 0.13, silk);
    block(x, h - 0.348, z - 0.427, w + 0.111, 0.126, 1.004, 0.135, gold);
    block(x, h - 0.237, z - 0.433, w + 0.163, 0.226, 1.061, 0.172, teal);
    inlay(outline(x, z - 0.421, w - 0.138, 0.748, 0.166), h - 0.005, marine);
    line(
      [
        [x - w * 0.5 + 0.21, z - 0.421],
        [x + w * 0.5 - 0.21, z - 0.421],
      ],
      h + 0.002,
      0.058,
      copper,
    );
    // The two short windows sit above cast kickplates. The back panel
    // behind the leader has its own return under the hanging wheel.
    if (w < 4) {
      block(x, 0.003, z + 0.176, w - 0.144, 0.15, 0.438, 0.113, petrol);
      inlay(outline(x, z + 0.231, w - 0.305, 0.231, 0.092), 0.16, marine);
      for (const s of sides) {
        for (let j = 0; j < 3; j++) dot(x + s * (1.021 + j * 0.198), z + 0.258, 0.169, 0.034, gold, 6);
      }
    }
    const vent = w * 0.232;
    inlay(outline(x, z - 0.429, vent * 2 + 0.176, 0.604, 0.16), h + 0.01, copper);
    inlay(outline(x, z - 0.429, vent * 2 + 0.103, 0.522, 0.131), h + 0.015, ink);
    for (let j = -6; j <= 6; j++) {
      const u = x + (j * vent) / 6.56;
      inlay(outline(u, z - 0.429, 0.071, 0.399, 0.033, 2), h + 0.021, petrol);
      inlay(rect(u + 0.019, z - 0.421, 0.021, 0.321), h + 0.026, j % 2 ? teal : jade);
    }
    for (const s of sides) {
      const u = x + s * (w * 0.5 - 0.15);
      const strap = x + s * w * 0.312;
      block(strap, h - 0.056, z - 0.427, 0.156, 0.087, 0.977, 0.062, copper);
      for (const d of sides) dot(strap, z - 0.427 + d * 0.288, h + 0.037, 0.044, silk, 8);
      at(u, 0.39, z, () => {
        turn(
          [
            [0, 0.163],
            [0.123, 0.146, metal],
            [0.166, 0.1, silk],
            [h - 0.91, 0.1, copper],
            [h - 0.84, 0.144, gold],
            [h - 0.7, 0.169, metal],
          ],
          gold,
          10,
        );
      });
    }
  }
  // Wattson's flywheel. Twelve skewed vanes catch the light at the throat,
  // with a dark polarity ring, ceramic studs and a raised lightning strike.
  function dynamo() {
    turn(
      [
        [-0.32, 1.23],
        [-0.086, 1.31, marine],
        [0, 1.273, metal],
        [0.028, 1.219, silk],
        [0.028, 1.15, copper],
        [0.005, 1.068, bronze],
      ],
      ink,
      48,
    );
    for (let i = 0; i < 24; i++) {
      const a = (i * tau) / 24;
      dot(1.186 * cos(a), 1.186 * sin(a), 0.036, 0.033, i % 2 ? bronze : ivory, 7);
      arc(0, 0, 0.018, 1.017, 0.06, i % 2 ? teal : mint, a + 0.019, a + 0.243, 4);
    }
    for (let i = 0; i < 12; i++) {
      at(
        0,
        0,
        0,
        () => {
          const a = [0.6, 0.072, -0.15],
            b = [0.962, 0.02, 0.001],
            c = [0.858, 0.021, 0.4],
            d = [0.631, 0.09, 0.062];
          face([a, d, c, b], [petrol, teal, jade, marine]);
          face([a, [a[0], a[1] + 0.039, a[2]], [b[0], b[1] + 0.039, b[2]], b], bronze);
          face(
            [
              [a[0], a[1] + 0.039, a[2]],
              [0.63, 0.11, -0.115],
              [0.967, 0.059, 0.05],
              [b[0], b[1] + 0.039, b[2]],
            ],
            [gold, copper, gold, silk],
          );
        },
        (i * PI) / 6,
      );
    }
    turn(
      [
        [0.024, 0.69],
        [0.102, 0.683, metal],
        [0.159, 0.615, silk],
        [0.164, 0.556, copper],
        [0.193, 0.493, teal],
      ],
      marine,
      40,
    );
    arc(0, 0, 0.202, 0.442, 0.022, mint);
    flash(0.02, 0.034, 0.211, 1.04, plum);
    flash(0, 0, 0.222, 1.025, gold);
    flash(0, -0.028, 0.235, 0.972, sun);
    flash(0.015, -0.106, 0.24, 0.621, ivory);
    for (const s of sides) glint(0.366 * s, 0.162 * s, 0.235, 0.073, glow(ivory));
  }
  casing(mid, 0.825, 5.37, 3.24);
  for (const s of sides) {
    windowBay(mid + s * 1.85, 0.654, 0.846, 1.158, 2.082);
    lamp(mid + s * 2.417, 3.186, 0.392, 1.127);
    spray(mid + s * 1.946, 3.221, 0.474, 0.621, true);
    vine(mid + s * 2.053, 3.213, 0.949, 0, 0.683);
    for (let j = 0; j < 3; j++) {
      const x = mid + s * (0.764 + j * 0.182);
      pipe(
        [
          [x, 0.062, 1.132],
          [x, 0.515, 1.094],
          [x, 0.731, 0.995],
          [x - s * 0.314, 1.156, 1.01],
        ],
        0.071,
        j === 1 ? gold : copper,
      );
    }
    // Solid side returns of the leader's two-tile podium.
    const x = mid + 1.505 * s;
    mould(
      corners(x, 2.405, 0.94, 2.117, 0.188),
      [
        [0, 0.18],
        [0.174, 0.176, marine],
        [0.213, 0.169, gold],
        [0.433, 0.14, teal],
        [0.512, 0.2, copper],
        [0.541, 0.16, silk],
        [0.559, 0.097, petrol],
      ],
      ink,
    );
    for (let i = 0; i < 5; i++) {
      block(x, 0.558, 1.716 + i * 0.237, 0.537, 0.075, 0.125, 0.056, i % 2 ? teal : jade, 1);
    }
    spray(x + 0.074 * s, 0.55, 1.816, 0.822, true);
    lamp(x, 0.556, 3.054, 1.18);
  }
  at(mid, 1.852, 1.086, dynamo, 0, PI / 2 - 0.139, 0.862);
  for (const [w, d, y, c, r] of [
    [2.21, 2.17, 0.006, bronze, 0.21],
    [2.088, 2.116, 0.009, gold, 0.183],
    [1.963, 2.018, 0.012, marine, 0.153],
    [1.828, 1.872, 0.015, silk, 0.132],
    [1.76, 1.792, 0.018, 0xe89927, 0.1],
  ]) {
    inlay(outline(mid, 2.386, w, d, r), y, c);
  }
  for (const s of sides) {
    const x = mid + s * 0.678;
    for (let i = 0; i < 6; i++) glint(x, 1.773 + i * 0.225, 0.021, 0.064, silk);
    line(
      [
        [x, 1.689],
        [x + s * 0.091, 1.778],
        [x + s * 0.091, 2.968],
        [x, 3.06],
      ],
      0.023,
      0.022,
      silk,
    );
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8;
    arc(mid, 2.411, 0.021, 0.442, 0.105, i % 2 ? 0xf5b135 : 0xedab28, a, a + PI / 10, 4);
  }
  arc(mid, 2.411, 0.022, 0.389, 0.023, 0xffc543);
  flash(mid, 2.411, 0.022, 0.618, 0xffc543);
  // Inlaid fan at the lip of the court.
  for (let i = 0; i < 15; i++) {
    const a = (PI * i) / 15,
      b = a + PI / 15;
    arc(mid, 3.433, 0.013, 0.314, 0.547, i % 2 ? gold : 0xffcd63, a, b, 3);
    arc(mid, 3.433, 0.017, 0.846, 0.044, copper, a, b, 3);
    if (i % 2) arc(mid, 3.433, 0.018, 0.663, 0.022, ivory, a, b, 3);
  }
  dot(mid, 3.433, 0.021, 0.316, bronze, 24);
  dot(mid, 3.433, 0.024, 0.267, petrol, 24);
  flash(mid, 3.433, 0.029, 0.415, silk);
  finish("Wattson • dynamo and winners’ court");

  // The two stepped northern recesses terminate at different rows. Light
  // wells and copper return pipes make both edges readable over the coils.
  for (const s of sides) {
    const x = s < 0 ? 0.813 : 8.187,
      z = s < 0 ? 8.078 : 7.078;
    casing(x, z, 3.498, 2.122);
    windowBay(x, 0.527, z + 0.039, 1.741, 1.239);
    for (const side of sides) {
      const a = x + side * 1.176;
      for (let j = 0; j < 2; j++) {
        const u = a + side * (j - 0.5) * 0.194;
        pipe(
          [
            [u, 0.05, z + 0.177],
            [u, 1.33 - 0.2 * j, z + 0.177],
            [u + 0.057 * side, 1.514 - 0.2 * j, z + 0.176],
            [u + 0.291 * side, 1.591 - 0.2 * j, z + 0.033],
            [u + 0.345 * side, 1.602 - 0.2 * j, z - 0.165],
          ],
          0.075,
          j ? copper : gold,
        );
        at(u, 0.95, z + 0.177, () => {
          turn(
            [
              [0, 0.094],
              [0.092, 0.094, marine],
              [0.12, 0.085, silk],
            ],
            bronze,
            8,
          );
        });
      }
    }
    planter(x, z + 0.095, 1.814, 0.483, 0.474, 0.68);
    spray(x + s * 1.294, 2.111, z - 0.408, 0.77, true);
    vine(x + s * 1.313, 2.088, z + 0.135, 0, 0.632);
    lamp(x - s * 1.381, 2.105, z - 0.427, 0.97);
    finish(s < 0 ? "Vivian • west clerestory" : "Shawn • east clerestory");
  }

  // Low switchboard on the solid southeast return. Recess its meters
  // into the sloping hood so the entire z=12 crosswalk stays visible.
  function meter(x, y, z, t) {
    front(
      x,
      y,
      z,
      () => {
        turn(
          [
            [-0.08, 0.247],
            [0.018, 0.244, metal],
            [0.041, 0.218, silk],
            [0.051, 0.191, ink],
          ],
          ivory,
          20,
        );
        for (let i = -4; i <= 4; i++) {
          const a = -PI / 2 + i * 0.301;
          arc(
            0,
            0,
            0.056,
            i % 2 ? 0.133 : 0.105,
            i % 2 ? 0.029 : 0.057,
            i > 2 ? red : marine,
            a - 0.055,
            a + 0.055,
            2,
          );
        }
        line(
          [
            [0, 0.058],
            [0.122 * sin(t), 0.058 - 0.19 * cos(t)],
          ],
          0.063,
          0.022,
          red,
        );
        dot(0, 0.058, 0.069, 0.038, ink);
      },
      0.783,
    );
  }
  at(8.287, 0, 13.5, () => {
    block(0, -0.037, 0, 3.451, 0.446, 1.961, 0.185, marine);
    block(0, 0.34, 0, 3.354, 0.108, 1.898, 0.174, copper);
    block(0, 0.423, 0, 3.309, 0.119, 1.817, 0.167, gold);
    block(0, 0.504, 0, 3.203, 0.163, 1.736, 0.145, teal);
    for (const s of sides) {
      at(s * 1.078, 0.652, -0.265, () => {
        turn(
          [
            [0, 0.32],
            [0.096, 0.32, marine],
            [0.15, 0.23, gold],
            [0.274, 0.23, copper],
            [0.302, 0.284, gold],
            [0.356, 0.252, metal],
            [0.36, 0.183, ink],
          ],
          teal,
          12,
        );
        for (let j = 0; j < 6; j++) {
          arc(0, 0, 0.373, 0.045, 0.114, j % 2 ? marine : frost, (j * PI) / 3, (j * PI) / 3 + 0.65, 4);
        }
      });
      pipe(
        [
          [s * 1.13, 0.686, -0.627],
          [s * 0.803, 0.79, -0.697],
          [s * 0.624, 0.706, -0.314],
          [s * 0.37, 0.708, 0],
        ],
        0.046,
        gold,
      );
      for (let i = 0; i < 5; i++)
        inlay(outline(s * (0.886 + 0.129 * i), 0.429, 0.071, 0.541, 0.03, 2), 0.676, marine);
    }
    block(0, 0.622, -0.283, 1.57, 0.229, 0.625, 0.094, marine);
    front(
      0,
      0.803,
      0.219,
      () => {
        block(0, -0.192, 0, 1.625, 0.223, 0.664, 0.097, petrol);
      },
      0.783,
    );
    for (let i = -1; i <= 1; i++) {
      meter(i * 0.522, 0.803, 0.219, 0.2 - 0.63 * i);
      front(i * 0.523, 0.261, 0.991, () => {
        dot(0, 0, 0, 0.097, ink);
        dot(0, 0, 0.008, 0.059, [mint, sun, ember][i + 1]);
      });
    }
  });
  finish("Three-phase switchboard");

  // Winner's plaques. Both are approached from the south, leaving the
  // twin warp tiles and the space between the statues unobstructed.
  for (const { x, z } of map.signs) {
    at(x, 0, z, () => {
      mould(
        corners(0, 0, 0.85, 0.844, 0.146),
        [
          [-0.06, 0.127],
          [0.123, 0.153, ink],
          [0.212, 0.103, metal],
          [0.244, 0.116, silk],
          [0.662, 0.076, [marine, petrol]],
          [0.713, 0.146, copper],
          [0.792, 0.15, metal],
          [0.845, 0.089, silk],
        ],
        teal,
      );
      front(
        0,
        0.467,
        0.412,
        () => {
          block(0, -0.03, 0, 0.591, 0.069, 0.347, 0.053, gold);
          inlay(outline(0, 0, 0.526, 0.275, 0.03, 2), 0.044, bronze);
          for (let j = 0; j < 3; j++)
            inlay(rect(0.037, -0.073 + j * 0.071, j === 0 ? 0.228 : 0.283, 0.026), 0.051, silk);
          flash(-0.168, 0, 0.055, 0.149, sun);
        },
        0.1,
      );
      turn(
        [
          [0.831, 0.285],
          [0.874, 0.264, marine],
          [0.928, 0.169, metal],
          [1.069, 0.133, copper],
        ],
        silk,
      );
      // Swept, individually fluted wings and a two-piece enamel badge.
      front(
        0,
        1.24,
        -0.026,
        () => {
          for (const s of sides)
            for (let i = 0; i < 3; i++) {
              const a = 0.486 - 0.028 * i,
                b = 0.464 - 0.174 * i;
              const foot = [s * 0.082, 0.013, 0.026 + i * 0.084],
                tip = [s * a, 0.089, -b];
              const edge = [s * (a - 0.046), 0.113, -b + 0.174],
                keel = [s * (a - 0.151), 0.153, -b + 0.168];
              const fold = [s * 0.239, 0.064, -0.237 + i * 0.127];
              const feather = (a, b, c, hues) => {
                if (s < 0) face([a, b, c], hues);
                else face([a, c, b], [hues[0], hues[2], hues[1]]);
              };
              feather(foot, fold, keel, [bronze, gold, ivory]);
              feather(fold, tip, keel, [gold, ivory, silk]);
              feather(foot, keel, edge, [bronze, gold, copper]);
              feather(keel, tip, edge, [gold, silk, copper]);
            }
          turn(
            [
              [-0.217, 0.084],
              [-0.16, 0.195, teal],
              [-0.082, 0.246, metal],
              [0.044, 0.277, gold],
              [0.1, 0.25, silk],
              [0.117, 0.215, ink],
            ],
            marine,
            20,
          );
          for (let i = 0; i < 2; i++)
            arc(0, 0, 0.128, 0.065, 0.135, i ? red : ivory, i * PI + 0.138, (i + 1) * PI - 0.138, 12);
          dot(0, 0, 0.14, 0.087, ink, 16);
          dot(0, 0, 0.146, 0.058, silk, 16);
          glint(-0.088, -0.113, 0.151, 0.041, glow(ivory));
        },
        0.415,
      );
    });
    finish(x < exit ? "LeftGymStatue" : "RightGymStatue");
  }

  // A gilded field marking bridges the two aisles at the foot of the
  // puzzle. The quiet centre leaves room for the moving trainer.
  at(exit, 0, 16.414, () => {
    for (const s of sides) {
      const lane = [
        [s * 1.01, 0],
        [s * 1.657, 0],
        [s * 2.144, -0.491],
        [s * 2.144, -1.607],
        [s * 1.5, -2.251],
      ];
      line(lane, 0.004, 0.087, copper);
      line(lane, 0.008, 0.039, silk);
      arc(0, 0, 0.006, 0.826, 0.13, gold, ((s - 1) * PI) / 2 + 0.149, ((s + 1) * PI) / 2 - 0.149, 22);
      arc(0, 0, 0.011, 0.951, 0.038, copper, ((s - 1) * PI) / 2 + 0.149, ((s + 1) * PI) / 2 - 0.149, 22);
      line(
        [
          [s * 0.36, 0],
          [s * 0.983, 0],
        ],
        0.016,
        0.087,
        copper,
      );
      for (let i = -2; i <= 2; i++) {
        const a = (s * PI) / 2 + 0.301 * i;
        glint(0.72 * cos(a), 0.72 * sin(a), 0.011, 0.052, ivory);
      }
    }
    arc(0, 0, 0.015, 0.304, 0.079, copper);
    arc(0, 0, 0.019, 0.297, 0.044, silk);
    flash(0, 0, 0.017, 0.458, copper);
  });
  const frontZ = height - 0.5;
  for (const s of sides) {
    const edge = exit + s * 2.057;
    rail(edge, frontZ + 0.306, 1.922, 0.178);
    for (let j = 0; j < 4; j++) {
      const x = edge + s * (j - 1.5) * 0.419;
      spray(x, 0.172, frontZ + 0.358, 0.434 + 0.092 * random(), j % 2 === 0);
      if (j % 2 === 0) vine(x, 0.179, frontZ + 0.607, 0, 0.641);
    }
    lamp(exit + 1.242 * s, 0.169, frontZ + 0.276, 0.759);
  }
  // Two brass-nosed steps lead out past the last row of walkable tiles.
  for (let j = 0; j < 3; j++) {
    const d = 0.264 + j * 0.311;
    block(exit, -0.981, frontZ + d, 2.251 + j * 0.276, 0.948 - j * 0.139, 0.526, 0.157, petrol);
    block(exit, -0.127 - j * 0.139, frontZ + d, 2.294 + j * 0.276, 0.082, 0.549, 0.141, gold);
  }
  for (const [w, d, y, c] of [
    [2.12, 1.431, 0.006, bronze],
    [2.014, 1.364, 0.009, gold],
    [1.938, 1.31, 0.013, wine],
    [1.755, 1.14, 0.017, red],
  ]) {
    inlay(outline(exit, frontZ - 0.621, w, d, 0.122), y, c);
  }
  for (const s of sides) {
    const x = exit + s * 0.5;
    for (let j = 0; j < 2; j++)
      line(
        [
          [x - 0.209, frontZ - 0.824 + j * 0.225],
          [x, frontZ - 0.678 + j * 0.225],
          [x + 0.209, frontZ - 0.824 + j * 0.225],
        ],
        0.021,
        0.071,
        j ? silk : ivory,
      );
    for (let j = 0; j < 8; j++) glint(exit + s * 0.786, frontZ - 0.113 - j * 0.143, 0.022, 0.039, gold);
  }
  finish("Mauville • entrance and paired exits");
  return sync;
}
