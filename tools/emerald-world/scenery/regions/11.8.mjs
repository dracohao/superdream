// The two flats share the same north elevation, stairs and joinery.
export const name = "Rustboro City Flat 1 · 1F";
export const indoor = true;
export const actors = { 1: 2, 2: 4 };

export const paint = {
  ink: 0x25243c,
  plum: 0x512b39,
  walnut: 0x703637,
  cedar: 0x9d4930,
  oak: 0xc47238,
  caramel: 0xe19449,
  honey: 0xffbe64,
  straw: 0xffdf89,
  linen: 0xffe7ba,
  cream: 0xfff8df,
  brass: 0xc27a32,
  gold: 0xffbc39,
  pine: 0x16424b,
  deep: 0x1b6066,
  teal: 0x218c87,
  jade: 0x4aba98,
  ice: 0xabf1d9,
  wine: 0x922c3b,
  red: 0xd54132,
  coral: 0xff7045,
  peach: 0xffac75,
  steel: 0x637587,
  silver: 0xc3dee0,
};
const {
  ink,
  plum,
  walnut,
  cedar,
  oak,
  caramel,
  honey,
  straw,
  linen,
  cream,
  brass,
  gold,
  pine,
  deep,
  teal,
  jade,
  ice,
  wine,
  red,
  coral,
  peach,
  steel,
  silver,
} = paint;
const { PI, sin, cos, floor, min, max, abs, exp, sqrt } = Math;
const tau = PI * 2,
  half = PI / 2,
  sides = [-1, 1];

export function flat({ T, root, map, random }, upstairs) {
  const pick = (list) => list[floor(random() * list.length)];
  const jitter = (range) => (random() * 2 - 1) * range;
  const { width, height, warps } = map;
  const mid = (width - 1) / 2,
    south = height - 0.5,
    east = width - 0.5;
  const stair = warps.find((w) => w.to !== "0.3");
  const doors = warps.filter((w) => w.to === "0.3");
  const bays = [];
  for (let x = 0; x < width; x++)
    if (map.tile(x, 0) === 0x33a)
      bays.push([x === 4 ? 4.16 : x === 8 ? 7.93 : east - 0.76, x === 4 ? 1.93 : x === 8 ? 2.55 : 1.36]);

  // Pack curved surfaces into indexed, vertex-coloured pieces. Coordinates in
  // a turned part, a tabletop or an upright panel share the same local frame.
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 });
  const p = new T.Vector3(),
    n = new T.Vector3(),
    frame = new T.Matrix4();
  const colors = new Map();
  let pos = [],
    norm = [],
    rgb = [],
    idx = [];
  const tint = (c, k) => new T.Color(c).multiplyScalar(k);
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, scale = 1) {
    const saved = frame.clone();
    frame.multiply(
      new T.Matrix4()
        .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
        .scale(p.setScalar(scale))
        .setPosition(x, y, z),
    );
    draw();
    frame.copy(saved);
  }
  const top = (x, y, z, draw, angle = 0) => at(x, y, z, draw, angle, -half);
  function vertex(c, x, y, z, nx, ny, nz, k = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    const col = colors.get(c);
    const a = k * (0.94 + 0.07 * n.y + 0.036 * n.z);
    const gleam =
      c === silver || c === brass || c === gold
        ? 0.36 * max(0, n.x * 0.53 + n.y * 0.66 + n.z * 0.53) ** 18
        : 0;
    rgb.push(col.r * a + gleam, col.g * a + gleam * 0.83, col.b * (0.085 + 0.915 * a) + gleam * 0.59);
    norm.push(n.x, n.y, n.z);
    return pos.push(p.x, p.y, p.z) / 3 - 1;
  }
  const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  function bridge(a, b, count) {
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      quad(a + i, a + j, b + j, b + i);
    }
  }
  function cap(a, count, apex, down = false) {
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      idx.push(apex, a + (down ? j : i), a + (down ? i : j));
    }
  }
  function finish(label) {
    const g = new T.BufferGeometry();
    for (const [key, data] of [
      ["position", pos],
      ["normal", norm],
      ["color", rgb],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(data, 3));
    g.setIndex(idx);
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = label;
    root.add(mesh);
    pos = [];
    norm = [];
    rgb = [];
    idx = [];
  }

  // The flats and rounded shoulders meet on tangent rings. A separate top
  // normal holds the highlight even on fine cabinet mouldings.
  function corners(w, d, radius, steps) {
    const r = min(w * 0.49, d * 0.49, radius),
      loop = [];
    for (let j = 0; j < 4; j++)
      for (let i = 0; i <= steps; i++) {
        const a = half * (j + i / steps),
          s = sin(a),
          t = cos(a);
        loop.push([
          (j < 2 ? 1 : -1) * (w / 2 - r) + s * r,
          (j === 0 || j === 3 ? 1 : -1) * (d / 2 - r) + t * r,
          s,
          t,
        ]);
      }
    return loop;
  }
  function slab(c, x, y, z, w, h, d, r = 0.034, bevel = 0.026) {
    const loop = corners(w, d, r, r > 0.16 ? 4 : r > 0.065 ? 2 : 1);
    const b = min(r * 0.68, h * 0.39, w * 0.21, d * 0.21, bevel);
    for (let j = 0; j < 4; j++) {
      const edge = j === 0 || j === 3,
        sign = j < 2 ? -1 : 1;
      const a = pos.length / 3,
        v = y + sign * (h / 2 - (edge ? 0 : b));
      for (const [u, f, s, t] of loop)
        vertex(
          c,
          x + u - (edge ? b * s : 0),
          v,
          z + f - (edge ? b * t : 0),
          edge ? 0 : s,
          edge ? sign : 0,
          edge ? 0 : t,
          [0.52, 0.73, 0.98, 1.09][j],
        );
      if (j) bridge(a - loop.length, a, loop.length);
    }
    const count = loop.length,
      last = pos.length / 3;
    cap(last - count * 4, count, vertex(c, x, y - h / 2, z, 0, -1, 0, 0.56), true);
    cap(last - count, count, vertex(c, x, y + h / 2, z, 0, 1, 0));
  }
  const panel = (c, x, y, z, w, h, d, r, b) => at(x, y, z, () => slab(c, 0, 0, 0, w, d, h, r, b), 0, half);

  function orb(c, x, y, z, w, h = w, d = w, count = 8) {
    const rows = max(4, Math.ceil(count / 2));
    for (let j = 1; j < rows; j++) {
      const a = (j * PI) / rows - half,
        v = sin(a),
        start = pos.length / 3;
      for (let i = 0; i < count; i++) {
        const u = sin((i * tau) / count) * cos(a),
          f = cos((i * tau) / count) * cos(a);
        vertex(c, x + u * w, y + v * h, z + f * d, u / w, v / h, f / d, 0.95 + 0.24 * v);
      }
      if (j > 1) bridge(start - count, start, count);
    }
    const last = pos.length / 3;
    cap(last - (rows - 1) * count, count, vertex(c, x, y - h, z, 0, -1, 0, 0.62), true);
    cap(last - count, count, vertex(c, x, y + h, z, 0, 1, 0, 1.16));
  }
  // Revolve a profile of height, radius and glaze. Duplicate the ring only
  // where the glaze changes or the turned wood has a sharp shoulder.
  function turn(x, y, z, rows, count = 10) {
    let previous;
    for (let j = 0; j < rows.length; j++) {
      const [v, r, c] = rows[j],
        low = rows[max(j - 1, 0)],
        high = rows[min(j + 1, rows.length - 1)];
      const sharp = j && j < rows.length - 1 && (low[2] !== c || low[0] === v || high[0] === v);
      const ring = (color, rise, dr) => {
        const a = pos.length / 3;
        for (let i = 0; i < count; i++) {
          const s = sin((i * tau) / count),
            t = cos((i * tau) / count);
          vertex(
            color,
            x + s * r,
            y + v,
            z + t * r,
            rise * s,
            dr,
            rise * t,
            0.81 + (0.24 * j) / (rows.length - 1),
          );
        }
        return a;
      };
      if (j)
        bridge(
          previous,
          ring(low[2], sharp ? v - low[0] : high[0] - low[0], sharp ? low[1] - r : low[1] - high[1]),
          count,
        );
      if (!j || sharp) previous = ring(c, high[0] - v, r - high[1]);
      else previous = pos.length / 3 - count;
      if (!j || j === rows.length - 1) {
        const col = j ? (c ?? low[2]) : c,
          sign = j ? 1 : -1;
        const edge = ring(col, 0, sign);
        cap(edge, count, vertex(col, x, y + v, z, 0, sign, 0), !j);
      }
    }
  }
  const disc = (c, x, y, z, r, h, count = 12) =>
    turn(
      x,
      y,
      z,
      [
        [-h / 2, r, c],
        [h / 2, r],
      ],
      count,
    );
  function line(c, points, radius, segments = 8, sides = 6) {
    const curve = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)));
    const tube = new T.TubeGeometry(curve, segments, radius, sides);
    const { position: v, normal: n } = tube.attributes,
      start = pos.length / 3;
    for (let i = 0; i < v.count; i++)
      vertex(c, v.getX(i), v.getY(i), v.getZ(i), n.getX(i), n.getY(i), n.getZ(i));
    for (const i of tube.index.array) idx.push(start + i);
  }
  const rod = (c, a, b, r, count) => line(c, [a, b], r, 1, count);
  // Thin marquetry, lettering and embroidery in an XY plane.
  function art(c, points, z) {
    const a = pos.length / 3;
    for (const [x, y, value = 1] of points) vertex(c, x, y, z, 0, 0, 1, value);
    const triangles = T.ShapeUtils.triangulateShape(
      points.map(([x, y]) => new T.Vector2(x, y)),
      [],
    );
    for (const face of triangles) idx.push(a + face[0], a + face[1], a + face[2]);
  }
  function rect(c, x, y, z, w, h, r = 0) {
    const a = pos.length / 3;
    if (r) {
      const loop = corners(w, h, r, r > 0.1 ? 4 : 2);
      for (const [u, v] of loop) vertex(c, x + u, y - v, z, 0, 0, 1);
      cap(a, loop.length, vertex(c, x, y, z, 0, 0, 1));
    } else {
      for (const [u, v] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        vertex(c, x + (w * u) / 2, y + (h * v) / 2, z, 0, 0, 1);
      quad(a, a + 1, a + 2, a + 3);
    }
  }
  function spot(c, x, y, z, r, h = r, count = 12) {
    const start = pos.length / 3;
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count;
      vertex(c, x + r * cos(a), y + h * sin(a), z, 0, 0, 1);
    }
    cap(start, count, vertex(c, x, y, z, 0, 0, 1));
  }
  function trim(c, x, y, z, w, d, radius, thickness) {
    const loop = corners(w, d, radius, 5),
      start = pos.length / 3;
    for (const t of [0, thickness])
      for (const [u, v, s, f] of loop) vertex(c, x + u - t * s, y, z + v - t * f, 0, 1, 0);
    bridge(start, start + loop.length, loop.length);
  }
  function star(c, x, y, z, r, points = 4, angle = 0) {
    const shape = [];
    for (let j = 0; j < 2 * points; j++) {
      const a = angle + (j * PI) / points,
        d = j % 2 ? r * 0.41 : r;
      shape.push([x + d * sin(a), y + d * cos(a)]);
    }
    art(c, shape, z);
  }

  // Short contact shadows and pools of late sunlight follow the furniture
  // and the three arched panes, including where a beam crosses the rug.
  const contacts = [];
  for (let z = 1; z < height; z++)
    for (let x = 0; x < width; x++) if (map.solid(x, z)) contacts.push([x, z, 0.62, 0.64, 0.58]);
  for (const ev of map.events) if (ev.gfx >= 143) contacts.push([ev.x, ev.z + 0.053, 0.347, 0.284, 0.78]);
  const tables = upstairs
    ? [
        [
          3,
          2.731,
          [
            [-1.352, -0.38, -half],
            [1.352, -0.38, half],
            [1.352, 0.38, half],
          ],
        ],
      ]
    : [
        [
          1.5,
          1.833,
          [
            [-0.769, -0.74, -half - 0.214],
            [0.874, 0.418, half],
          ],
        ],
        [
          10.5,
          1.807,
          [
            [-0.874, -0.416, -half],
            [0.874, -0.416, half],
            [0.874, 0.416, half],
          ],
        ],
      ];
  function legs(w, draw) {
    for (const s of sides) for (const t of sides) draw(s * (w / 2 - 0.389), t * 0.602);
  }
  for (const [x, w] of tables) legs(w, (u, v) => contacts.push([x + u, 4.5 + v, 0.151, 0.138, 0.91]));
  const glow = (x, z) => {
    let light = 0,
      shade = 0;
    for (const [cx, w] of bays) {
      const v = z - 1,
        u = (x - cx + 0.47 * v) / (w * 0.54);
      const cut = min((1 - abs(u)) * 5, (4.56 - v - 1.36 * u * u) * 3, (v - 0.28) * 3);
      const rails = 0.69 + 0.31 * min(1, abs(u) * 12, abs(v - 2.96) * 6);
      light = max(light, max(0, min(1, cut)) * rails * (0.9 + 0.1 * sin(x * 9 + z * 3) * cos(z * 9)));
    }
    for (const [u, v, w, d, k] of contacts) {
      const dist = ((x - u) / w) ** 2 + ((z - v) / d) ** 2;
      if (dist < 6) shade = max(shade, k * exp(-dist));
    }
    const edge = min(x + 0.6, east + 0.1 - x, south + 0.16 - z, z - 0.54);
    return (0.88 + 0.49 * light + 0.031 * sin(z * 2 + x)) * (1 - shade) * (1 - 0.63 * exp(-max(0, edge) * 3));
  };

  function parquet() {
    // A pale checked floor in narrow alternating cuts of maple and ash.
    const palette = upstairs
      ? [0xf3d68e, 0xffedab, 0xedc986, 0xffe3a1]
      : [0xf3c477, 0xffe09a, 0xe4b779, 0xffdc8f];
    slab(walnut, mid, -0.204, (south + 1.5) / 2, width + 0.16, 0.352, south - 1.5 + 0.04, 0.07);
    slab(oak, mid, -0.06, 4.5, width, 0.111, 6, 0.04);
    for (let j = 0; j < height - 2; j++)
      for (let i = 0; i < width; i++) {
        const vertical = (i + j) % 2;
        at(
          i,
          0,
          j + 2,
          () => {
            for (const side of sides) {
              const color = palette[vertical + (random() < 0.42 ? 2 : 0)];
              const seed = random() * tau,
                a = pos.length / 3;
              for (let v = 0; v <= 4; v++)
                for (let u = 0; u <= 7; u++) {
                  const x = (u / 7 - 0.5) * 0.996,
                    z = side * 0.25 + (0.5 - v / 4) * 0.496;
                  const k = vertical ? glow(i + z, j + 2 - x) : glow(i + x, j + 2 + z);
                  vertex(
                    color,
                    x,
                    0,
                    z,
                    0,
                    1,
                    0,
                    k * (0.961 + 0.059 * sin(1.1 * v + seed + 0.6 * u) - (v === 0 || !u ? 0.073 : 0)),
                  );
                  const b = a + v * 8 + u;
                  if (v && u) quad(b - 9, b - 8, b, b - 1);
                }
              // Taper the occasional streak along the growth rings.
              if (random() < 0.66) {
                const x = jitter(0.21),
                  z = side * 0.25 + jitter(0.16),
                  len = 0.08 + random() * 0.18;
                const l = vertical ? glow(i + z, j + 2 - x) : glow(i + x, j + 2 + z);
                const v = pos.length / 3;
                for (const [u, f] of [
                  [-len, 0],
                  [0.04, 0.011],
                  [len, 0],
                  [0.027, -0.006],
                ])
                  vertex(color, x + u, 0.0025, z + f, 0, 1, 0, l * (side < 0 ? 0.82 : 1.21));
                quad(v, v + 1, v + 2, v + 3);
              }
            }
          },
          vertical * half,
        );
      }
    finish("Hand-laid parquet · fanlight pools");
  }

  // A folded blade with a raised vein and a tip that hangs below the shoulder.
  function leaf(c, x, y, z, angle, length, w, rise) {
    at(
      x,
      y,
      z,
      () => {
        const a = pos.length / 3;
        const blade = [
          [0, 0, 0, 0],
          [-w, rise * 0.7 + 0.05, length * 0.46, -1],
          [0, rise * 0.78 + 0.108, length * 0.5, 0],
          [w, rise * 0.7 + 0.05, length * 0.46, 1],
          [0, rise, length, 0],
        ];
        for (const [u, v, f, s] of blade)
          vertex(c, u, v, f, s * 0.47, 1, -rise / length + (0.7 * f) / length, 0.62 + (0.57 * f) / length);
        idx.push(a, a + 1, a + 2, a, a + 2, a + 3, a + 1, a + 4, a + 2, a + 2, a + 4, a + 3);
      },
      angle,
    );
  }
  function bloom(c, x, y, z, r) {
    at(
      x,
      y,
      z,
      () => {
        for (let i = 0; i < 5; i++) {
          // Cupped petals share the bud. Only the coloured face is visible.
          const a = (tau * i) / 5,
            s = sin(a),
            t = cos(a);
          const pt = (u, v, z, k) =>
            vertex(
              c,
              r * (u * t + v * s),
              r * (v * t - u * s),
              r * z,
              u * t - s * 0.22,
              -u * s - t * 0.22,
              1,
              k,
            );
          const start = pt(0, 0.101, -0.11, 0.48);
          pt(0.364, 0.462, 0.067, 0.74);
          pt(0.348, 0.861, 0.224, 1.04);
          pt(0.112, 1, 0.277, 1.24);
          pt(-0.214, 0.963, 0.23, 1.12);
          pt(-0.39, 0.752, 0.142, 0.96);
          pt(-0.341, 0.379, 0.054, 0.82);
          cap(start, 7, pt(0, 0.641, 0.183, 0.941));
        }
        orb(gold, 0, 0, 0.208 * r, 0.337 * r, 0.337 * r, 0.256 * r, 6);
      },
      jitter(0.46),
      -0.96 + jitter(0.36),
      jitter(0.5),
    );
  }
  function bouquet(x, y, z, scale = 1, c = teal) {
    at(
      x,
      y,
      z,
      () => {
        turn(0, 0, 0, [
          [0, 0.09, deep],
          [0.04, 0.116, c],
          [0.16, 0.103, c],
          [0.19, 0.066, cream],
          [0.226, 0.05, c],
          [0.25, 0.073, gold],
          [0.266, 0.072, pine],
        ]);
        for (let i = 0; i < 8; i++) {
          const a = i * 2.4,
            h = 0.36 + random() * 0.17;
          leaf(pick([pine, teal, 0x639f42, 0x96bc3d]), 0, 0.256, 0, a, 0.14, 0.055, jitter(0.08));
          const u = 0.109 * sin(a),
            v = 0.096 * cos(a);
          rod(deep, [0, 0.23, 0], [u, h, v], 0.009, 4);
          bloom([coral, cream, red, straw][i % 4], u, h, v, 0.071);
        }
      },
      0,
      0,
      0,
      scale,
    );
  }
  function topiary(x, z) {
    at(
      x,
      0,
      z,
      () => {
        turn(
          0,
          0,
          0,
          [
            [0.004, 0.245, pine],
            [0.05, 0.281, deep],
            [0.09, 0.286, cream],
            [0.29, 0.324, linen],
            [0.33, 0.33, teal],
            [0.397, 0.352, straw],
            [0.42, 0.351, walnut],
          ],
          12,
        );
        line(
          cedar,
          [
            [0, 0.4, 0],
            [-0.04, 0.71, 0],
            [0.037, 0.98, -0.04],
            [0, 1.4, 0],
          ],
          0.069,
          6,
          8,
        );
        for (let i = 0; i < 9; i++) leaf(i % 2 ? jade : teal, 0, 0.413, 0, i * 2.4, 0.24, 0.082, -0.043);
        orb(0x347048, 0, 1.23, 0, 0.381, 0.405, 0.377, 10);
        for (let i = 0; i < 13; i++) {
          const a = 2.4 * i;
          orb(
            i % 2 ? 0x73a831 : 0x8bc33e,
            0.241 * sin(a),
            1.169 + 0.169 * sin(i * 4),
            0.242 * cos(a),
            0.19,
            0.193,
            0.187,
            7,
          );
        }
        for (let i = 0; i < 51; i++) {
          const a = 2.4 * i,
            v = i / 51,
            r = 0.31 * sqrt(1 - (2 * v - 1) ** 2);
          const c = pick(
            v < 0.29
              ? [0x267354, 0x389153, 0x4da346]
              : v < 0.68
                ? [0x5ba33c, 0x72b941, 0x9acb48]
                : [0xa9d43c, 0xcadd56, 0x76bf3d],
          );
          leaf(c, 0.74 * r * sin(a), 0.96 + 0.62 * v, 0.74 * r * cos(a), a, 0.188, 0.097, 0.31 * v - 0.162);
          if (i % 7 === 3)
            orb(i % 3 ? coral : gold, (r + 0.113) * sin(a), 0.89 + 0.76 * v, (r + 0.113) * cos(a), 0.081);
        }
      },
      jitter(1),
      0,
      0,
      0.95 + jitter(0.066),
    );
  }
  function windowBox(x, z, angle) {
    at(
      x,
      0,
      z,
      () => {
        slab(pine, 0, -0.087, 0, 1.76, 0.29, 0.387, 0.063);
        slab(teal, 0, 0.044, 0, 1.84, 0.09, 0.444, 0.04);
        slab(walnut, 0, 0.089, 0, 1.73, 0.036, 0.36);
        for (let j = -3; j <= 3; j++) {
          const u = j * 0.25;
          for (let i = 0; i < 8; i++)
            leaf(
              pick([deep, teal, jade, 0x84b944, 0x54983b]),
              u,
              0.108,
              0,
              i * 2.4 + j,
              0.26 + jitter(0.06),
              0.093,
              jitter(0.17),
            );
          if (j % 2) {
            for (let i = 0; i < 3; i++)
              bloom(
                pick([peach, cream, coral, red]),
                u + jitter(0.09),
                0.236 + jitter(0.053),
                jitter(0.11),
                0.099,
              );
          } else {
            const end = -0.22 + jitter(0.12);
            line(
              pine,
              [
                [u, 0.2, 0],
                [u, 0.138, 0.236],
                [u + 0.081, end, 0.27],
              ],
              0.013,
              4,
              4,
            );
            for (let i = 0; i < 5; i++)
              leaf(
                i % 2 ? jade : 0x5ba74b,
                u + 0.047,
                0.14 + ((end - 0.11) * i) / 5,
                0.247,
                i % 2 ? 0.95 : -0.95,
                0.142,
                0.075,
                -0.095,
              );
          }
        }
      },
      angle,
    );
  }
  // Hanging ivy breaks the silhouette where the cutaway meets the street.
  function ivy(x, s) {
    at(
      x,
      2.597,
      1.064,
      () => {
        rod(brass, [0, 0.409, -0.331], [0, 0.397, 0.155], 0.025);
        for (const t of sides) rod(walnut, [0, 0.401, 0.123], [t * 0.193, 0.041, 0.123], 0.011, 4);
        turn(
          0,
          0,
          0.123,
          [
            [-0.139, 0.087, deep],
            [-0.084, 0.178, teal],
            [0.07, 0.224, honey],
            [0.114, 0.23, cedar],
            [0.131, 0.192, walnut],
          ],
          10,
        );
        for (let j = 0; j < 3; j++) {
          const len = [1.143, 0.687, 0.812][j],
            u = (j - 1) * 0.171;
          const stem = (v) => [
            u + 0.065 * sin(8 * v + j),
            0.167 - len * v,
            0.22 + 0.205 * sin(2.2 * v + j * 0.18),
          ];
          line(
            pine,
            Array.from({ length: 9 }, (_, i) => stem(i / 8)),
            0.012,
            8,
            4,
          );
          for (let i = 0; i < 10; i++) {
            const [a, b, c] = stem(i / 10),
              angle = (i % 2 ? 1 : -1) * (0.78 + jitter(0.45));
            const hue = pick([teal, 0x4e9e45, 0x85be45, 0xb7d83f]);
            leaf(hue, a, b, c, angle, 0.167 - i * 0.004, 0.086, -0.098);
          }
        }
        for (let i = 0; i < 11; i++) {
          const a = i * 2.4;
          leaf(i % 2 ? jade : 0x89ba43, 0, 0.132, 0.117, a, 0.312, 0.113, 0.135 + jitter(0.147));
          if (i % 3 === 0) bloom(i % 2 ? cream : coral, 0.19 * sin(a), 0.26, 0.147 + 0.184 * cos(a), 0.082);
        }
      },
      -s * 0.24,
    );
  }
  function light(x, y, z) {
    turn(
      x,
      y,
      z,
      [
        [0, 0.089, pine],
        [0.106, 0.061, brass],
        [0.137, 0.131, gold],
        [0.174, 0.114, cream],
        [0.3, 0.143, linen],
        [0.387, 0.104, teal],
        [0.418, 0.156, deep],
        [0.495, 0.047, brass],
        [0.54, 0.034],
      ],
      8,
    );
    for (let i = 0; i < 5; i++) {
      const a = (tau * i) / 5;
      rod(
        brass,
        [x + 0.119 * sin(a), y + 0.151, z + 0.119 * cos(a)],
        [x + 0.131 * sin(a), y + 0.4, z + 0.131 * cos(a)],
        0.012,
        4,
      );
    }
    orb(straw, x, y + 0.542, z, 0.042);
  }

  // Three miniature relief landscapes sit behind the window casings.
  // The eye line drops one storey upstairs, revealing the distant ridge and
  // the oxidised copper lantern at the centre of Devon's roof.
  function bay(x, w, index) {
    const r = w / 2 - 0.109,
      foot = index === 2 ? 1.55 : 0.86;
    const shoulder = 3.03 - r * 0.6,
      skyline = upstairs ? 1.66 : 1.96;
    at(x, 0, 0.476, () => {
      const arch = (radius, depth, base, c, k = 1) => {
        const center = vertex(c, 0, shoulder - 0.14, depth, 0, 0.32, 1, k * 1.25);
        const a = pos.length / 3;
        for (const s of sides) vertex(c, s * radius, base, depth, 0, 0.32, 1, k * 1.63);
        for (let i = 0; i <= 20; i++) {
          const t = (PI * i) / 20;
          vertex(
            c,
            radius * cos(t),
            shoulder + 0.6 * radius * sin(t),
            depth,
            0,
            0.32,
            1,
            k * (1.21 - 0.44 * sin(t)),
          );
        }
        cap(a, 23, center);
      };
      arch(r + 0.12, 0.008, foot - 0.08, cedar);
      arch(r + 0.074, 0.019, foot, straw);
      arch(r + 0.045, 0.027, foot, pine);
      arch(r, 0.034, foot, upstairs ? 0x70ccee : 0x83dfeb, 1.34);
      const edge = (radius, depth) =>
        Array.from({ length: 17 }, (_, i) => [
          radius * cos((i * PI) / 16),
          shoulder + 0.6 * radius * sin((i * PI) / 16),
          depth,
        ]);
      line(oak, edge(r + 0.107, 0.075), 0.069, 20);
      line(honey, edge(r + 0.071, 0.114), 0.032, 20);
      line(deep, edge(r, 0.104), 0.044, 20);
      for (const s of sides) {
        const h = shoulder - foot;
        slab(cedar, s * (r + 0.085), foot + h / 2, 0.093, 0.142, h + 0.024, 0.157);
        slab(straw, s * (r + 0.059), foot + h / 2, 0.176, 0.042, h + 0.043, 0.042, 0.012);
        slab(deep, s * r, foot + h / 2, 0.102, 0.078, h + 0.069, 0.094, 0.014);
        slab(caramel, s * (r + 0.06), shoulder, 0.128, 0.198, 0.081, 0.183);
      }
      // Broken skyline, bright clouds and birds in the upper glass.
      if (index < 2) {
        for (const s of sides) {
          const u = s * r * 0.47,
            y = shoulder + 0.14 + jitter(0.062);
          for (const [dx, dy, size] of [
            [-0.114, 0, 0.101],
            [0, 0.029, 0.163],
            [0.128, -0.013, 0.089],
          ])
            orb(tint(cream, 1.44), u + dx, y + dy, 0.055, size, 0.41 * size, 0.016, 8);
        }
        for (let i = 0; i < 2; i++) {
          const u = -0.4 + r * 0.26 * i,
            y = shoulder + 0.31 - i * 0.135;
          art(
            deep,
            [
              [u - 0.083, y + 0.037],
              [u - 0.026, y + 0.03],
              [u, y],
              [u + 0.05, y + 0.043],
              [u + 0.1, y + 0.04],
              [u + 0.037, y + 0.013],
              [u, y - 0.034],
              [u - 0.044, y + 0.014],
            ],
            0.074,
          );
        }
      }
      for (let j = 0; j < 2; j++) {
        const points = [
          [-r, foot],
          [r, foot],
        ];
        for (let i = 10; i >= 0; i--)
          points.push([(i / 5 - 1) * r, max(foot + 0.14, skyline + 0.15 - j * 0.21 + jitter(0.15)), 1.23]);
        art(j ? 0x58a89b : 0x87b9c3, points, 0.058 + 0.008 * j);
      }
      for (let i = -1; i <= 1; i++) {
        const u = i * r * 0.625,
          span = r * 0.336;
        const y = max(foot + 0.23, skyline - 0.23 + jitter(0.15));
        rect(i ? 0xffd292 : 0xe59a68, u, (foot + y) / 2, 0.077, span * 2, y - foot);
        for (const s of sides) rect(pine, u + s * span * 0.44, y - 0.134, 0.082, span * 0.356, 0.129);
        rect(walnut, u, y, 0.087, span * 2.09, 0.054);
        rect(cedar, u + span * 0.58, y + 0.1, 0.089, span * 0.228, 0.36);
        art(
          i ? 0xdf5736 : 0x267577,
          [
            [u - span * 1.08, y],
            [u - span * 0.44, y + 0.187, 1.3],
            [u + span * 0.45, y + 0.187, 1.4],
            [u + span * 1.08, y],
          ],
          0.093,
        );
        rect(peach, u, y + 0.181, 0.097, span * 0.94, 0.026);
      }
      if (index === 1)
        at(-0.326, skyline + 0.029, 0.097, () => {
          rect(linen, 0, -0.13, 0, 0.467, 0.513);
          for (let i = -1; i <= 1; i++) rect(teal, i * 0.136, -0.048, 0.008, 0.082, 0.239, 0.04);
          rect(brass, 0, 0.114, 0.015, 0.53, 0.05);
          spot(teal, 0, 0.137, 0.011, 0.251, 0.234, 18);
          for (const s of sides)
            line(
              ice,
              [
                [s * 0.143, 0.141, 0.022],
                [s * 0.096, 0.313, 0.022],
                [0, 0.375, 0.022],
              ],
              0.009,
              5,
              4,
            );
          rect(walnut, 0, 0.415, 0.017, 0.029, 0.208);
          spot(gold, 0, 0.456, 0.024, 0.043);
        });
      for (let i = 0; i < 11; i++) {
        const u = 0.79 * r * sin(2.4 * i),
          size = min(r * 0.192, 0.11 + random() * 0.123);
        orb(
          pick([0x409c65, 0x73b748, 0xbedf55]),
          u,
          foot + 0.139 + random() * (upstairs ? 0.072 : 0.294),
          0.124,
          size,
          size * 0.87,
          0.042,
        );
      }
      // Brass spokes, divided lights and a deep stepped sill.
      slab(pine, 0, shoulder, 0.166, 2 * r, 0.069, 0.081, 0.014);
      slab(straw, 0, shoulder + 0.026, 0.211, 2 * r, 0.021, 0.026, 0.009);
      slab(deep, 0, (foot + shoulder) / 2, 0.185, 0.072, shoulder - foot, 0.094, 0.013);
      for (let i = 1; i < 4; i++) {
        const a = (i * PI) / 4;
        rod(brass, [0, shoulder, 0.166], [r * cos(a), shoulder + 0.6 * r * sin(a), 0.124], 0.017);
      }
      orb(gold, 0, shoulder, 0.215, 0.075, 0.073, 0.034);
      slab(walnut, 0, foot - 0.042, 0.173, w + 0.177, 0.122, 0.441, 0.045);
      slab(caramel, 0, foot + 0.037, 0.186, w + 0.212, 0.071, 0.49, 0.044);
      slab(straw, 0, foot + 0.067, 0.419, w + 0.146, 0.036, 0.039, 0.016);
      if (index === 1) bouquet(-0.853, foot + 0.073, 0.273, 0.87, red);
      if (index === 0) bouquet(0.647, foot + 0.073, 0.262, 0.74);
    });
    finish(["Western casement", "Devon skyline", "East fanlight"][index]);
  }

  function walls() {
    for (const [l, r] of [
      [-0.64, stair.x - 0.876],
      [stair.x + 0.876, east + 0.144],
    ]) {
      const x = (l + r) / 2,
        w = r - l;
      slab(upstairs ? 0xffde86 : 0xf4c458, x, 1.58, 0.192, w, 3.45, 0.554, 0.024);
      for (const [y, h, d, c] of [
        [0.36, 0.94, 0.326, deep],
        [0.099, 0.156, 0.479, walnut],
        [0.185, 0.058, 0.492, caramel],
        [0.706, 0.076, 0.369, teal],
        [0.779, 0.103, 0.435, cedar],
        [0.851, 0.044, 0.446, honey],
        [3.103, 0.117, 0.312, oak],
        [3.169, 0.044, 0.389, straw],
        [3.254, 0.138, 0.451, cedar],
        [3.343, 0.065, 0.492, caramel],
      ])
        slab(c, x, y, 0.342, w + 0.028, h, d);
      slab(walnut, x, 3.299, 0.019, w, 0.08, 0.203);
      slab(oak, x, 3.342, 0.022, w, 0.048, 0.187);
      for (let u = l + 0.11; u < r; u += 0.56) slab(teal, u, 0.456, 0.522, 0.049, 0.483, 0.047, 0.014);
      // Reveals of warm stone peek through the plaster between the windows.
      for (let j = 0; j < 10; j++)
        for (let u = l + 0.203 + (j % 2) * 0.26; u < r - 0.24; u += 0.495) {
          if (random() > 0.29 || bays.some(([cx, w]) => abs(cx - u) < w / 2 + 0.25)) continue;
          rect(pick([0xf5ad52, 0xf8c56d, 0xffdb82]), u, 1.019 + j * 0.214, 0.477, 0.45, 0.173, 0.034);
        }
    }
    for (const s of sides) {
      const x = mid + s * (width / 2 + 0.088);
      slab(cedar, x, 0.126, 4.412, 0.215, 0.632, 6.355, 0.057);
      slab(deep, x, 0.289, 4.412, 0.234, 0.202, 6.355, 0.044);
      slab(honey, x, 0.412, 4.412, 0.249, 0.054, 6.37);
      slab(oak, x, 0.454, 4.412, 0.287, 0.07, 6.419);
      for (const z of [1.48, 4.33, 7.5]) {
        slab(walnut, x, 0.193, z, 0.298, 0.741, 0.298);
        slab(brass, x, 0.511, z, 0.327, 0.057, 0.324);
        slab(caramel, x, 0.57, z, 0.308, 0.079, 0.309);
      }
      slab(cedar, x, 1.592, 0.62, 0.238, 3.463, 0.841);
      for (let i = 0; i < 5; i++)
        slab(i % 2 ? caramel : oak, x, 1.406 - i * 0.202, 1.107 + i * 0.105, 0.257, 0.239, 0.221);
      windowBox(x + s * 0.313, upstairs ? 4.9 : 3.57, s * half);
      ivy(x, s);
    }
    // Cut away the south wall to below ankle height, split at the street door.
    const runs = doors.length
      ? [
          [-0.66, doors[0].x - 0.5],
          [doors[1].x + 0.5, east + 0.16],
        ]
      : [[-0.66, east + 0.16]];
    for (const [l, r] of runs) {
      const x = (l + r) / 2,
        w = r - l;
      for (const [y, h, d, c] of [
        [-0.28, 0.139, 0.2, plum],
        [-0.186, 0.056, 0.212, brass],
        [-0.054, 0.219, 0.194, deep],
        [0.06, 0.048, 0.239, honey],
        [0.109, 0.064, 0.258, oak],
      ])
        slab(c, x, y, south + 0.088, w, h, d);
      for (let u = l + 0.33; u < r; u += 0.48) orb(gold, u, -0.059, south + 0.187, 0.032, 0.032, 0.013, 6);
    }
    for (const x of [2.58, 11.42]) windowBox(x, south + 0.421, 0);
    finish("Cutaway · panelled dado and balcony planters");
    bays.forEach(([x, w], i) => bay(x, w, i));
  }

  function stairs() {
    // The whole trigger square is level. Both flights start past its north edge.
    at(stair.x, 0, stair.z - 0.5, () => {
      const sign = upstairs ? -1 : 1,
        run = upstairs ? 0.296 : 0.244,
        rise = 0.156;
      const back = -run * 8,
        railTop = upstairs ? 0.36 : 1.898;
      slab(cedar, 0, -0.155, 0.5, 1.93, 0.301, 1.019);
      slab(caramel, 0, -0.023, 0.5, 1.748, 0.046, 1.021);
      slab(plum, 0, (railTop - 1.5) / 2, back - 0.056, 1.893, railTop + 1.5, 0.115);
      if (upstairs) {
        slab(deep, 0, -0.417, back + 0.034, 1.757, 1.297, 0.068);
        for (const y of [0.061, -0.163, -0.408, -0.649])
          slab(walnut, 0, y, back + 0.097, 1.746, 0.061, 0.073);
      }
      for (let j = 0; j < 8; j++) {
        const h = (j + 1) * rise * sign,
          z = -run * (j + 0.5);
        const c = tint(upstairs ? teal : red, 1 - j * 0.084);
        slab(walnut, 0, h - 0.146, z, 1.701, 0.24, run + 0.01);
        slab(tint(caramel, 1 - j * 0.08), 0, h - 0.031, z, 1.694, 0.062, run + 0.024);
        slab(c, 0, h - 0.093, z, 0.93, 0.19, run + 0.036, 0.018);
        for (const s of sides) slab(straw, s * 0.384, h + 0.011, z, 0.034, 0.013, run + 0.018, 0.005);
        const lip = z + (upstairs ? -0.261 : 0.415) * run;
        rod(brass, [-0.59, h + 0.017, lip], [0.59, h + 0.017, lip], 0.015);
        if (upstairs) slab(pine, 0, h + 0.006, lip + 0.028, 0.924, 0.009, 0.052, 0.004);
      }
      for (const s of sides) {
        for (let j = 0; j < 9; j++) {
          const z = -0.5 * run - j * run,
            y = sign * rise * (j + 1);
          slab(deep, s * 0.871, (y - 1.14) / 2, z, 0.16, y + 1.84, run + 0.017);
          if (!(j % 2)) slab(cedar, s * 0.864, y + 0.354, z, 0.189, 0.696, 0.113);
        }
        const a = [s * 0.867, 0.704, 0.031],
          b = [s * 0.867, 0.704 + sign * rise * 8, back];
        rod(caramel, a, b, 0.089, 8);
        // Side returns mask the cut into the well at oblique viewing angles.
        slab(walnut, s * 0.966, railTop / 2 - 0.048, back / 2, 0.127, railTop + 0.26, -back);
        slab(oak, s * 0.966, railTop + 0.08, back / 2, 0.151, 0.09, -back);
        slab(deep, s * 0.852, 1.517, 0.021, 0.251, 3.384, 0.313);
        slab(oak, s * 0.821, 1.582, 0.171, 0.203, 3.222, 0.113);
        for (const y of [0.189, 0.835, 2.859, 3.144]) slab(honey, s * 0.834, y, 0.082, 0.29, 0.088, 0.38);
        slab(pine, s * 0.907, 0.349, 0.581, 0.334, 0.697, 0.891);
        slab(caramel, s * 0.911, 0.713, 0.571, 0.368, 0.076, 0.921);
        slab(pine, s * 0.835, 0.373, 0.691, 0.158, 0.753, 0.916);
        slab(oak, s * 0.835, 0.764, 0.669, 0.19, 0.089, 0.934);
        slab(cedar, s * 0.828, 0.419, 0.991, 0.226, 0.857, 0.226);
        slab(gold, s * 0.828, 0.819, 0.991, 0.241, 0.083, 0.241);
        light(s * 0.828, 0.853, 0.991);
      }
      // Deep-set header leaves the entire run visible from the high field eye.
      slab(cedar, 0, railTop, back, 1.964, 0.161, 0.251);
      slab(honey, 0, railTop + 0.09, back, 1.95, 0.037, 0.279);
      slab(upstairs ? deep : wine, 0, 0.003, 0.521, 1.102, 0.018, 1.04);
      trim(gold, 0, 0.016, 0.521, 1.04, 0.982, 0.079, 0.037);
      top(0, 0.019, 0.52, () => {
        for (const y of [-0.078, 0.107])
          art(
            straw,
            [
              [-0.236, y - 0.091],
              [0, y + 0.054],
              [0.236, y - 0.091],
              [0.236, y + 0.008],
              [0, y + 0.161],
              [-0.236, y + 0.008],
            ],
            0,
          );
      });
    });
    finish(upstairs ? "Descending flight" : "Upper flight");
  }

  function builtIns() {
    // Low storage and a cushioned window bench occupy the solid north row.
    // Brass lattice fronts catch light beneath the sill.
    slab(cedar, 5.976, 0.274, 0.967, 6.007, 0.552, 0.901, 0.07);
    slab(walnut, 5.976, 0.085, 1.415, 6.051, 0.109, 0.073);
    slab(caramel, 5.976, 0.526, 0.998, 6.009, 0.081, 0.953, 0.061);
    for (let i = 0; i < 5; i++) {
      const x = 3.585 + i * 1.19;
      panel(pine, x, 0.32, 1.412, 1.132, 0.346, 0.042);
      for (let j = -5; j <= 5; j++) rect(j % 2 ? oak : brass, x + 0.09 * j, 0.32, 1.439, 0.045, 0.242);
      for (const u of sides) rect(honey, x + 0.502 * u, 0.323, 1.441, 0.019, 0.277);
    }
    const cloth = upstairs ? 0x6393af : teal;
    for (let j = 0; j < 2; j++) {
      const x = 4.226 + j * 3.414;
      slab(deep, x, 0.625, 1.014, 2.32, 0.142, 0.77, 0.107);
      slab(ice, x, 0.677, 1.014, 2.317, 0.048, 0.766, 0.108);
      slab(cloth, x, 0.707, 1.014, 2.298, 0.091, 0.762, 0.108);
      // A narrow band of double ikat between the loose cushions.
      top(x, 0.755, 1.014, () => {
        const dye = upstairs ? 0x47437f : pine;
        for (const s of sides) {
          rect(dye, 0, s * 0.234, 0, 2.15, 0.052);
          rect(upstairs ? 0xafe4fa : ice, 0, s * 0.234, 0.003, 2.15, 0.016);
        }
        for (const i of [-1, 0, 1]) {
          const u = i * 0.392;
          art(
            dye,
            [
              [u - 0.196, 0],
              [u, 0.187],
              [u + 0.196, 0],
              [u, -0.187],
            ],
            0.003,
          );
          art(
            i ? linen : peach,
            [
              [u - 0.135, 0],
              [u, 0.119],
              [u + 0.135, 0],
              [u, -0.119],
            ],
            0.006,
          );
          star(dye, u, 0, 0.009, 0.083, upstairs ? 5 : 4);
        }
      });
      for (const u of sides) {
        at(
          x + u * 0.816,
          0.916,
          0.988,
          () => {
            panel(u * j > 0 ? coral : straw, 0, 0, 0, 0.432, 0.434, 0.173, 0.129, 0.063);
            star(u * j > 0 ? linen : red, 0, 0, 0.09, 0.125, upstairs ? 5 : 4);
            spot(gold, 0, 0, 0.095, 0.042);
          },
          -u * 0.24,
          -0.42,
          -u * 0.225,
        );
      }
    }
    for (let j = 0; j < 3; j++)
      at(
        5.812,
        0.615 + j * 0.078,
        1.072,
        () => {
          slab([wine, deep, red][j], 0, 0, 0, 0.461, 0.078, 0.312);
          rect(linen, 0, 0.003, 0.158, 0.388, 0.042);
        },
        jitter(0.27),
      );
    bouquet(6.351, 0.567, 0.986, 1.146, deep);

    // A sunburst station clock, a little brass pendulum and two sconces.
    at(5.899, 2.217, 0.571, () => {
      panel(cedar, 0, -0.423, 0, 0.44, 0.778, 0.144, 0.17);
      panel(plum, 0, -0.462, 0.081, 0.326, 0.57, 0.055, 0.151);
      rod(brass, [0, -0.201, 0.12], [0.04, -0.628, 0.123], 0.021);
      orb(gold, 0.04, -0.614, 0.131, 0.104, 0.104, 0.056);
      at(
        0,
        0,
        0.04,
        () =>
          turn(
            0,
            0,
            0,
            [
              [-0.132, 0.396, walnut],
              [-0.041, 0.461, cedar],
              [0.017, 0.437, gold],
              [0.062, 0.402, deep],
              [0.097, 0.361, cream],
            ],
            28,
          ),
        0,
        half,
      );
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6;
        spot(i % 3 ? oak : wine, 0.299 * sin(a), 0.299 * cos(a), 0.146, i % 3 ? 0.017 : 0.032);
      }
      rod(pine, [0, 0, 0.167], [-0.158, 0.101, 0.167], 0.028);
      rod(pine, [0, 0, 0.167], [0.142, 0.213, 0.167], 0.017);
      orb(red, 0, 0, 0.191, 0.047, 0.047, 0.032);
    });
    for (const x of [5.239, 6.567]) {
      rod(brass, [x, 1.481, 0.459], [x, 1.481, 0.764], 0.043);
      light(x, 1.471, 0.764);
    }
    finish("Reading bench · pendulum clock");
  }

  function rug() {
    const x = upstairs ? 9 : 10.5,
      z = upstairs ? 5.5 : 4.5;
    const w = upstairs ? 4.78 : 5.779,
      d = 3.788;
    const border = upstairs ? 0xe26154 : 0xc05b31;
    at(x, 0, z, () => {
      slab(border, 0, 0.005, 0, w, 0.016, d, 0.372);
      trim(honey, 0, 0.015, 0, w - 0.05, d - 0.05, 0.367, 0.067);
      trim(linen, 0, 0.016, 0, w - 0.136, d - 0.136, 0.316, 0.049);
      trim(straw, 0, 0.016, 0, w - 0.396, d - 0.396, 0.208, 0.032);
      // Dense only in the nap so the weave, sun pools and contact shading
      // are continuous across the broad field of the carpet.
      const a = pos.length / 3;
      const cols = Math.ceil(w * 8);
      for (let j = 0; j <= 30; j++)
        for (let i = 0; i <= cols; i++) {
          const u = (i / cols - 0.5) * (w - 0.519),
            v = (0.5 - j / 30) * (d - 0.519);
          const k = glow(x + u, z + v) * (0.997 + jitter(0.043) + 0.033 * (j % 2));
          vertex(upstairs ? 0xffab77 : 0xf8a35c, u, 0.016, v, 0, 1, 0, k);
          const b = a + j * (cols + 1) + i;
          if (i && j) quad(b - cols - 2, b - cols - 1, b, b - 1);
        }
      trim(honey, 0, 0.019, 0, w - 0.56, d - 0.56, 0.182, 0.048);
      // Citrus sprays worked in two tones of wool around the breakfast set.
      if (!upstairs)
        for (const s of sides)
          top(s * 2.346, 0.021, 0, () => {
            for (const t of sides) {
              const sprig = (c, points, h) =>
                art(
                  c,
                  points.map(([u, v]) => [s * u, t * v]),
                  h,
                );
              sprig(
                0xc46838,
                [
                  [0, 1.23],
                  [-0.199, 0.806],
                  [-0.215, 0.457],
                  [-0.046, 0.123],
                  [-0.164, 0.469],
                  [-0.16, 0.797],
                ],
                0,
              );
              for (const [u, v, d] of [
                [-0.166, 0.846, -1],
                [-0.188, 0.627, 1],
                [-0.154, 0.412, -1],
              ]) {
                const blade = [
                  [u, v],
                  [u + 0.058 * d, v + 0.131],
                  [u + 0.263 * d, v + 0.216],
                  [u + 0.191 * d, v + 0.05],
                ];
                sprig(t === d ? 0xb75736 : 0xcc7331, blade, 0.003);
                sprig(straw, [blade[0], [u + 0.157 * d, v + 0.104], blade[2], blade[3]], 0.006);
              }
            }
            spot(linen, -0.036, 0, 0.004, 0.172);
            spot(0xd95132, -0.036, 0, 0.008, 0.132);
            star(straw, -0.036, 0, 0.012, 0.095, 6);
          });
      for (const s of sides) {
        for (let j = -8; j <= 8; j++) {
          const u = (j * (w - 0.93)) / 16;
          top(u, 0.021, s * (d / 2 - 0.169), () => star(j % 2 ? peach : linen, 0, 0, 0, 0.061));
        }
        for (let j = -13; j <= 13; j++) {
          const v = j * 0.114;
          rod(
            j % 2 ? linen : honey,
            [s * (w / 2 - 0.012), 0.01, v],
            [s * (w / 2 + 0.063 + jitter(0.016)), 0.007, v + jitter(0.022)],
            0.018,
            4,
          );
        }
        for (const t of sides)
          top(s * (w / 2 - 0.537), 0.022, t * (d / 2 - 0.537), () => {
            const color = upstairs ? wine : deep;
            if (upstairs) {
              star(color, 0, 0, 0, 0.233, 5, s * 0.33);
              star(straw, 0, 0, 0.004, 0.172, 5, s * 0.33);
            } else {
              for (let j = 0; j < 6; j++) {
                const a = (tau * j) / 6;
                spot(linen, 0.127 * sin(a), 0.127 * cos(a), 0, 0.082);
              }
              spot(color, 0, 0, 0.005, 0.093);
              spot(gold, 0, 0, 0.009, 0.052);
            }
          });
      }
    });
    finish(upstairs ? "Walda’s star rug" : "Apricot breakfast rug");
  }

  function chair(x, z, angle) {
    // The ROM's chair graphics sit on open tiles. Tuck the seats under the
    // apron, keeping the back splats and legs out of the paths between tiles.
    at(
      x,
      0,
      z,
      () => {
        for (const s of sides)
          for (const t of sides) {
            const u = s * 0.192,
              v = t * 0.208;
            rod(cedar, [1.16 * u, 0.021, 1.02 * v], [u, 0.381, v], 0.036);
            orb(brass, u * 1.15, 0.056, v * 1.017, 0.038, 0.047, 0.038, 6);
          }
        slab(walnut, 0, 0.356, 0, 0.531, 0.092, 0.523, 0.095);
        slab(red, 0, 0.426, 0, 0.536, 0.092, 0.521, 0.126, 0.036);
        slab(coral, 0, 0.475, 0, 0.457, 0.039, 0.425, 0.112);
        for (const s of sides) {
          rod(cedar, [s * 0.208, 0.321, 0.199], [s * 0.226, 0.855, 0.23], 0.037);
          orb(gold, s * 0.226, 0.855, 0.23, 0.046);
        }
        panel(wine, 0, 0.716, 0.224, 0.424, 0.238, 0.069, 0.085);
        panel(coral, 0, 0.717, 0.257, 0.365, 0.19, 0.048, 0.083);
        star(straw, 0, 0.728, 0.284, 0.073);
        line(
          cedar,
          [
            [-0.238, 0.845, 0.204],
            [0, 0.891, 0.25],
            [0.238, 0.845, 0.204],
          ],
          0.042,
        );
      },
      angle,
    );
  }
  // Paired brass links hold a swivelling socket. The two shades share
  // the same fitting, with silk pleats upstairs and broad enamel flutes below.
  function taskLamp(x, y, z) {
    const body = upstairs ? 0x534383 : pine,
      shade = upstairs ? 0x9880e3 : teal;
    at(x, y, z, () => {
      turn(
        0,
        0,
        0,
        [
          [0, 0.172, body],
          [0.043, 0.173, gold],
          [0.059, 0.157, body],
          [0.091, 0.119, shade],
          [0.108, 0.061, brass],
          [0.168, 0.051],
        ],
        10,
      );
      const heel = [0, 0.149, 0],
        elbow = [-0.108, 0.553, -0.024],
        tip = [0.323, 0.826, 0.113];
      for (const s of sides)
        at(0, 0, s * 0.032, () => {
          rod(brass, heel, elbow, 0.022);
          rod(gold, elbow, tip, 0.019);
        });
      for (const [u, v, w] of [heel, elbow, tip]) {
        at(u, v, w, () => disc(body, 0, 0, 0, 0.062, 0.124, 8), 0, half);
        orb(gold, u, v, w + 0.062, 0.033, 0.033, 0.017, 6);
      }
      at(
        ...tip,
        () => {
          turn(
            0,
            0,
            0,
            [
              [-0.279, 0.242, straw],
              [-0.25, 0.212, linen],
              [-0.084, 0.056, body],
              [-0.066, 0.081, brass],
              [0.009, 0.042],
            ],
            16,
          );
          const ribs = upstairs ? 12 : 8;
          fabric(shade, 2 * ribs, 4, (u, v) => {
            const a = u * tau,
              fold = cos(a * ribs);
            const r = 0.253 - 0.167 * v + 0.035 * sin(PI * v) + fold * (upstairs ? 0.015 : 0.006);
            return [r * sin(a), -0.253 + 0.181 * v, r * cos(a), 0.94 + 0.24 * fold + 0.12 * v];
          });
          disc(brass, 0, -0.072, 0, 0.111, 0.026, 16);
          disc(gold, 0, -0.256, 0, 0.269, 0.023, 24);
          orb(cream, 0, -0.273, 0, 0.157, 0.061, 0.157, 10);
        },
        0,
        -0.34,
        0.29,
      );
    });
  }

  function table(x, w, chairs) {
    at(x, 0, 4.5, () => {
      const foot = map.tile(Math.round(x), 3) === 0x37c ? 0.016 : 0;
      legs(w, (u, v) =>
        turn(
          u,
          foot,
          v,
          [
            [0, 0.084, walnut],
            [0.069, 0.09, brass],
            [0.107, 0.077, cedar],
            [0.295, 0.057, oak],
            [0.383, 0.096, oak],
            [0.441, 0.062, brass],
            [0.486, 0.09, cedar],
            [0.69, 0.092],
          ],
          8,
        ),
      );
      for (const [u, v, angle] of chairs) chair(u, v, angle);
      slab(cedar, 0, 0.645, 0, w - 0.217, 0.194, 1.26, 0.085);
      slab(caramel, 0, 0.615, 0, w - 0.195, 0.038, 1.31);
      slab(walnut, 0, 0.726, 0, w, 0.112, 1.454, 0.139);
      slab(honey, 0, 0.792, 0, w + 0.01, 0.076, 1.466, 0.156);
      trim(oak, 0, 0.835, 0, w - 0.092, 1.373, 0.139, 0.066);
      trim(linen, 0, 0.836, 0, w - 0.253, 1.207, 0.098, 0.026);
    });
  }

  // Sample cloth with the local tangents of its folds. Cross the two
  // tangents in the same order as the triangle winding.
  function fabric(c, columns, rows, sample) {
    const point = (u, v) => new T.Vector3(...sample(u, v));
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= columns; i++) {
        const u = i / columns,
          v = j / rows;
        const du = point(min(u + 0.001, 1), v).sub(point(max(0, u - 0.001), v));
        const dv = point(u, min(v + 0.001, 1)).sub(point(u, max(0, v - 0.001)));
        const [x, y, z, k] = sample(u, v);
        const a = vertex(c, x, y, z, ...du.cross(dv).toArray(), k);
        if (i && j) quad(a - columns - 2, a - columns - 1, a, a - 1);
      }
  }

  // Support row 1 behind the furniture without closing the stairwell.
  for (const [l, r] of [
    [-0.51, stair.x - 0.92],
    [stair.x + 0.92, east + 0.014],
  ])
    slab(walnut, (l + r) / 2, -0.147, 0.975, r - l, 0.287, 1.109);
  parquet();
  walls();
  stairs();
  builtIns();
  // Herb box beneath the narrow eastern window.
  at(12.99, 0.012, 1.017, () => {
    turn(
      0,
      0,
      0,
      [
        [0, 0.231, pine],
        [0.076, 0.297, teal],
        [0.121, 0.287, cream],
        [0.441, 0.346, teal],
        [0.484, 0.369, deep],
        [0.536, 0.368, caramel],
        [0.562, 0.304, walnut],
      ],
      12,
    );
    for (let i = 0; i < 19; i++) {
      const a = i * 2.4,
        r = 0.12 + 0.079 * sin(i);
      leaf(
        pick([teal, 0x7fb23c, 0x398841, 0x9ec843]),
        r * sin(a),
        0.56,
        r * cos(a),
        a,
        0.273,
        0.109,
        0.097 + 0.203 * cos(a * 3),
      );
    }
    for (let i = 0; i < 6; i++) {
      const x = 0.194 * sin(2.4 * i),
        z = 0.173 * cos(2.4 * i),
        h = 0.783 + jitter(0.078);
      rod(teal, [0, 0.51, 0], [x, h, z], 0.011, 4);
      bloom(upstairs ? 0xe285a7 : coral, x, h, z, 0.099);
    }
  });
  finish("Herbs beneath the east window");
  rug();
  for (let u = 0; u < width; u++) if (map.tile(u, 7) === 0x34f || map.tile(u, 7) === 0x34e) topiary(u, 7);
  finish("Pair of citrus trees");
  for (const spec of tables) table(...spec);
  finish(upstairs ? "Craft table · three chairs" : "Two café tables · five chairs");
  return {
    at,
    top,
    finish,
    slab,
    panel,
    orb,
    turn,
    disc,
    line,
    rod,
    art,
    rect,
    spot,
    trim,
    star,
    taskLamp,
    bouquet,
    light,
    pick,
    jitter,
    fabric,
    doors,
  };
}

export default function downstairs(brush) {
  const {
    at,
    top,
    finish,
    slab,
    panel,
    orb,
    turn,
    disc,
    line,
    rod,
    art,
    rect,
    spot,
    trim,
    star,
    taskLamp,
    bouquet,
    light,
    jitter,
    doors: exits,
  } = flat(brush, false);

  // Tea for two. The south-east corner retains the cartridge's coffee cup.
  function plate(x, z, r) {
    turn(
      x,
      0.833,
      z,
      [
        [0, r * 0.701, deep],
        [0.026, r * 0.927, cream],
        [0.049, r, teal],
        [0.061, r * 0.988, linen],
        [0.064, r * 0.92, cream],
        [0.039, r * 0.734, cream],
      ],
      18,
    );
  }
  function coffee(x, z, angle) {
    plate(x, z, 0.219);
    at(
      x,
      0.874,
      z,
      () => {
        turn(
          0,
          0,
          0,
          [
            [0, 0.081, pine],
            [0.022, 0.093, teal],
            [0.131, 0.124, cream],
            [0.16, 0.131, deep],
            [0.181, 0.125, linen],
            [0.181, 0.106, walnut],
            [0.149, 0.104, plum],
          ],
          16,
        );
        line(
          deep,
          [
            [0.104, 0.125, 0],
            [0.192, 0.14, 0],
            [0.201, 0.067, 0],
            [0.103, 0.043, 0],
          ],
          0.023,
        );
        top(0, 0.154, 0, () => {
          spot(caramel, 0, 0, 0, 0.088, 0.085);
          spot(cream, -0.023, 0.01, 0.004, 0.034, 0.03);
          spot(cream, 0.023, 0.01, 0.004, 0.034, 0.03);
          art(
            cream,
            [
              [-0.053, 0.002],
              [0, -0.063],
              [0.053, 0.002],
            ],
            0.005,
          );
        });
      },
      angle,
    );
  }
  function roll(x, z, angle) {
    at(
      x,
      0.91,
      z,
      () => {
        orb(oak, 0, 0, 0, 0.218, 0.081, 0.092, 10);
        for (let i = -1; i <= 1; i++) {
          orb(i ? caramel : honey, i * 0.106, 0.043, 0, i ? 0.093 : 0.081, i ? 0.071 : 0.084, 0.106);
          rod(straw, [i * 0.098 - 0.027, 0.116, -0.04], [i * 0.098 + 0.023, 0.117, 0.026], 0.012, 4);
        }
      },
      angle,
    );
  }
  at(10.5, 0, 4.5, () => {
    coffee(0.412, 0.262, -0.262);
    coffee(-0.455, -0.178, 2.95);
    plate(-0.268, 0.299, 0.271);
    roll(-0.265, 0.336, 0.41);
    roll(-0.309, 0.198, 0.04);
    bouquet(0.029, 0.833, -0.376, 0.95, coral);
    top(
      0.026,
      0.838,
      0.273,
      () => {
        rect(silver, 0, 0, 0, 0.036, 0.33, 0.017);
        spot(steel, 0, 0.154, 0.004, 0.04, 0.061);
      },
      0.146,
    );
  });
  // Small seat by the stairs. Postcards of the city, a fountain pen and a
  // pot of violets on a braided placemat.
  at(1.5, 0.833, 4.5, () => {
    top(
      -0.158,
      0.005,
      0.071,
      () => {
        rect(linen, 0, 0, 0, 0.836, 0.567, 0.019);
        rect(cream, 0, 0, 0.004, 0.794, 0.521, 0.013);
        rect(ice, -0.195, 0, 0.008, 0.344, 0.435);
        spot(straw, -0.278, 0.121, 0.011, 0.058);
        art(
          teal,
          [
            [-0.367, -0.21],
            [-0.367, -0.032],
            [-0.217, 0.113],
            [-0.026, -0.082],
            [-0.026, -0.21],
          ],
          0.015,
        );
        rect(peach, -0.171, -0.121, 0.019, 0.183, 0.158);
        art(
          red,
          [
            [-0.289, -0.057],
            [-0.173, 0.061],
            [-0.049, -0.057],
          ],
          0.022,
        );
        rect(pine, -0.174, -0.155, 0.026, 0.046, 0.107);
        for (let j = 0; j < 4; j++)
          rect(cedar, 0.176, 0.034 - j * 0.05, 0.012, 0.259 - (j === 3 ? 0.09 : 0), 0.013);
        rect(coral, 0.294, 0.151, 0.01, 0.094, 0.097);
        star(straw, 0.294, 0.151, 0.015, 0.039);
      },
      -0.23,
    );
    top(0.333, 0.007, -0.241, () => {
      spot(cedar, 0, 0, 0, 0.239);
      spot(linen, 0, 0, 0.004, 0.213);
    });
    bouquet(0.333, 0.014, -0.241, 1.165, 0x4772ae);
    rod(deep, [-0.47, 0.029, 0.443], [0.101, 0.029, 0.402], 0.025);
    rod(gold, [-0.527, 0.031, 0.449], [-0.412, 0.031, 0.439], 0.025);
    orb(gold, 0.101, 0.029, 0.402, 0.036);
  });
  finish("Breakfast · coffee and correspondence");
  at(1.5, 0.833, 4.5, () => {
    taskLamp(-0.592, 0.002, -0.413);
    // Walnut writing surface with maple feather inlay.
    top(0, -0.001, 0, () => {
      rect(cedar, 0, 0, 0, 1.53, 1.136, 0.079);
      rect(0xb9663d, 0, 0, 0.003, 1.471, 1.078, 0.068);
      for (const s of sides) {
        art(
          0xc77742,
          [
            [-0.618, s * 0.428],
            [-0.239, s * 0.479],
            [0.389, s * 0.438],
            [0.541, s * 0.477],
            [0.384, s * 0.466],
            [-0.228, s * 0.507],
          ],
          0.005,
        );
        art(
          0x9c4930,
          [
            [s * 0.598, -0.267],
            [s * 0.652, -0.09],
            [s * 0.617, 0.194],
            [s * 0.627, -0.078],
          ],
          0.006,
        );
        for (const t of sides) {
          const points = [
            [0.714, 0.208],
            [0.704, 0.429],
            [0.592, 0.51],
            [0.642, 0.403],
          ];
          art(
            caramel,
            points.map(([u, v]) => [s * u, t * v]),
            0.005,
          );
          art(
            straw,
            [
              [s * 0.701, t * 0.321],
              [s * 0.685, t * 0.432],
              [s * 0.635, t * 0.478],
            ],
            0.007,
          );
        }
      }
    });
  });
  finish("Writing desk · walnut and enamel");

  function drawers(x, w) {
    slab(walnut, x, 0.434, 1.032, w, 0.82, 0.763, 0.049);
    for (const j of [0, 1]) {
      const y = 0.273 + j * 0.356;
      panel(oak, x, y, 1.418, w - 0.078, 0.324, 0.055, 0.047);
      rect(caramel, x, y, 1.45, w - 0.164, 0.231, 0.044);
      panel(brass, x, y, 1.461, 0.254, 0.137, 0.034, 0.031);
      rect(linen, x, y + 0.018, 1.481, 0.184, 0.048, 0.015);
      rod(plum, [x - 0.094, y - 0.023, 1.503], [x + 0.094, y - 0.023, 1.503], 0.024);
    }
    slab(honey, x, 0.861, 1.032, w + 0.045, 0.082, 0.826, 0.063);
  }

  // Split freezer, rounded porcelain doors, enamel magnets and steel pulls.
  function icebox() {
    at(10, 0.001, 0.968, () => {
      slab(pine, 0, 0.092, 0, 0.887, 0.172, 0.77, 0.101);
      slab(0x74a79c, 0, 1.118, -0.052, 0.982, 2.014, 0.716, 0.135, 0.063);
      panel(deep, 0, 1.118, 0.288, 0.971, 2.008, 0.084, 0.094);
      for (const [y, h] of [
        [0.767, 1.298],
        [1.79, 0.691],
      ]) {
        panel(0xb6ddd0, 0, y, 0.372, 0.979, h, 0.181, 0.098, 0.057);
        panel(cream, 0, y + 0.018, 0.438, 0.932, h - 0.063, 0.096, 0.115, 0.036);
        for (const s of sides) orb(steel, -0.354, y + s * 0.123, 0.501, 0.051, 0.052, 0.066);
        rod(silver, [-0.354, y - 0.136, 0.548], [-0.354, y + 0.136, 0.548], 0.039, 9);
      }
      panel(teal, 0.21, 1.916, 0.491, 0.259, 0.086, 0.044, 0.041);
      rect(ice, 0.21, 1.913, 0.516, 0.154, 0.019);
      at(
        0.116,
        1.115,
        0.498,
        () => {
          rect(straw, 0, 0, 0, 0.293, 0.326);
          for (let j = 0; j < 3; j++) rect(cedar, 0, 0.045 - j * 0.061, 0.007, 0.176, 0.016);
          orb(red, 0, 0.137, 0.02, 0.052, 0.054, 0.026);
        },
        0,
        0,
        0.197,
      );
      star(coral, -0.15, 1.704, 0.491, 0.089, 5);
      orb(jade, 0.282, 0.714, 0.496, 0.056, 0.056, 0.031);
      turn(
        0.044,
        2.124,
        -0.044,
        [
          [0, 0.187, pine],
          [0.053, 0.244, teal],
          [0.163, 0.319, cream],
          [0.189, 0.327, straw],
        ],
        14,
      );
      for (let i = 0; i < 7; i++)
        orb(
          [red, gold, 0x93c83e][i % 3],
          0.032 + 0.191 * sin(i * 2.4),
          2.338 + jitter(0.021),
          -0.051 + 0.163 * cos(i * 2.4),
          0.104,
          0.116,
          0.096,
        );
      orb(coral, 0.027, 2.436, -0.014, 0.122);
    });
  }
  function sink() {
    drawers(12.024, 0.904);
    slab(cedar, 11.02, 0.436, 1.02, 1.053, 0.802, 0.796);
    for (const s of sides) {
      panel(teal, 11.02 + s * 0.249, 0.425, 1.423, 0.47, 0.676, 0.072, 0.057);
      panel(deep, 11.02 + s * 0.249, 0.413, 1.462, 0.361, 0.521, 0.037, 0.046);
      orb(gold, 11.02 + s * 0.102, 0.608, 1.49, 0.042);
    }
    // Build the lip around an actual recessed basin.
    slab(cream, 11.52, 0.916, 0.713, 2.042, 0.149, 0.201);
    slab(cream, 11.52, 0.916, 1.399, 2.042, 0.149, 0.166);
    slab(cream, 10.574, 0.916, 1.061, 0.149, 0.149, 0.547);
    slab(cream, 12.009, 0.916, 1.061, 1.061, 0.149, 0.547);
    slab(steel, 11.064, 0.833, 1.061, 0.877, 0.066, 0.542, 0.103);
    slab(0x88cbc8, 11.064, 0.871, 1.061, 0.809, 0.041, 0.496, 0.106);
    disc(steel, 11.214, 0.897, 1.071, 0.053, 0.013, 10);
    trim(silver, 11.064, 0.995, 1.063, 0.921, 0.597, 0.094, 0.066);
    disc(brass, 11.04, 1.024, 0.712, 0.084, 0.091);
    line(
      silver,
      [
        [11.04, 1.056, 0.712],
        [11.04, 1.39, 0.73],
        [11.04, 1.479, 0.869],
        [11.04, 1.416, 1.063],
        [11.04, 1.304, 1.073],
      ],
      0.043,
      13,
      8,
    );
    disc(steel, 11.04, 1.31, 1.073, 0.054, 0.081);
    for (const s of sides) {
      disc(silver, 11.036 + s * 0.259, 1.052, 0.699, 0.051, 0.144);
      disc(s < 0 ? red : teal, 11.036 + s * 0.259, 1.128, 0.696, 0.073, 0.031);
    }
    for (let j = 0; j < 4; j++)
      turn(
        12.056,
        1.001 + 0.046 * j,
        1.128,
        [
          [0, 0.147, cream],
          [0.031, 0.199, teal],
          [0.056, 0.207, cream],
          [0.069, 0.184, cream],
          [0.047, 0.149],
        ],
        14,
      );
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 5; i++) {
        const u = 10.642 + 0.331 * i,
          y = 1.088 + j * 0.313;
        rect((i + j) % 2 ? 0x9cdad0 : cream, u, y, 0.497, 0.324, 0.304, 0.033);
        if ((i + j) % 2) star(teal, u, y, 0.501, 0.088);
      }
    slab(cedar, 11.218, 2.231, 0.699, 1.411, 0.107, 0.449);
    slab(honey, 11.218, 2.272, 0.706, 1.453, 0.037, 0.472);
    rod(brass, [10.575, 2.118, 0.731], [11.878, 2.118, 0.731], 0.029);
    for (let i = 0; i < 4; i++) {
      const x = 10.645 + 0.271 * i,
        h = 0.198 + 0.132 * (i % 2);
      turn(
        x,
        2.29,
        0.702,
        [
          [0, 0.103, i % 2 ? teal : linen],
          [0.033, 0.119, i % 2 ? teal : linen],
          [h, 0.11, brass],
          [h + 0.033, 0.09, oak],
          [h + 0.067, 0.118, cedar],
        ],
        10,
      );
      rect(straw, x, 2.374, 0.821, 0.12, 0.081, 0.019);
    }
    for (const x of [10.774, 11.225, 11.675]) {
      rod(walnut, [x, 1.795, 0.738], [x, 2.13, 0.738], 0.03);
      at(
        x,
        1.786,
        0.738,
        () => {
          turn(
            0,
            0,
            0,
            [
              [-0.061, 0.171, cedar],
              [0.01, 0.194, brass],
              [0.061, 0.177, caramel],
              [0.068, 0.125],
            ],
            14,
          );
        },
        0.124,
        half,
      );
    }
    bouquet(11.751, 2.288, 0.702, 0.664, red);
  }
  // An enamel room number with the tenants' brass keys below it.
  at(0.181, 2.132, 0.584, () => {
    panel(cedar, 0, 0, 0, 1.033, 0.923, 0.154, 0.181);
    panel(gold, 0, 0, 0.082, 0.951, 0.856, 0.086, 0.166);
    panel(deep, 0, 0, 0.126, 0.886, 0.794, 0.055, 0.148);
    for (const s of sides) star(straw, s * 0.289, 0.03, 0.163, 0.087);
    rect(cream, 0.018, 0.012, 0.161, 0.093, 0.47, 0.029);
    rect(cream, 0.017, -0.218, 0.163, 0.264, 0.061, 0.026);
    art(
      cream,
      [
        [-0.141, 0.129],
        [-0.005, 0.256],
        [0.048, 0.249],
        [0.006, 0.129],
        [-0.112, 0.062],
      ],
      0.164,
    );
    for (const s of sides) {
      const u = s * 0.191;
      orb(brass, u, -0.403, 0.164, 0.044, 0.045, 0.063);
      line(
        gold,
        Array.from({ length: 13 }, (_, i) => [
          u + 0.078 * sin((i * PI) / 6),
          -0.469 + 0.078 * cos((i * PI) / 6),
          0.191,
        ]),
        0.017,
        12,
        5,
      );
      rod(gold, [u, -0.526, 0.185], [u, -0.72, 0.185], 0.022);
      rect(gold, u - 0.034, -0.68, 0.189, 0.094, 0.043);
    }
  });
  icebox();
  sink();
  drawers(0, 0.912);
  bouquet(-0.026, 0.904, 1.023, 1.42, red);
  drawers(9.241, 0.477);
  turn(9.235, 0.911, 1.142, [
    [0, 0.134, teal],
    [0.257, 0.174, cream],
    [0.293, 0.177, gold],
  ]);
  for (const s of [-1, 0, 1]) {
    rod(cedar, [9.235, 0.996, 1.144], [9.235 + s * 0.128, 1.453, 1.144], 0.021);
    orb(oak, 9.235 + s * 0.139, 1.492, 1.144, 0.051, 0.087, 0.032);
  }
  finish("Street kitchen · icebox and copperware");

  // Twin street triggers share one turquoise mat and a brass-edged stoop.
  const x = (exits[0].x + exits[1].x) / 2;
  at(x, 0, exits[0].z, () => {
    slab(deep, 0, 0.006, 0, 1.949, 0.021, 0.903, 0.139);
    trim(ice, 0, 0.019, 0, 1.837, 0.792, 0.138, 0.065);
    top(0, 0.023, 0, () => {
      rect(teal, 0, 0, 0, 1.604, 0.573, 0.117);
      for (const exit of exits)
        at(exit.x - x, 0, 0.007, () => {
          art(
            cream,
            [
              [-0.195, 0.104],
              [0, -0.037],
              [0.195, 0.104],
              [0.195, -0.009],
              [0, -0.166],
              [-0.195, -0.009],
            ],
            0,
          );
        });
      for (const s of sides) star(straw, 0, 0.106 * s, 0.007, 0.083);
    });
    slab(cedar, 0, -0.086, 0.634, 2.041, 0.161, 0.332);
    slab(gold, 0, -0.001, 0.558, 2.021, 0.018, 0.056);
    slab(oak, 0, -0.219, 0.907, 2.158, 0.129, 0.324);
    slab(honey, 0, -0.153, 1.026, 2.14, 0.029, 0.063);
    for (const s of sides) {
      slab(pine, s * 1.161, 0.026, 0.589, 0.293, 0.671, 0.293, 0.042);
      slab(caramel, s * 1.161, 0.372, 0.589, 0.347, 0.092, 0.347);
      light(s * 1.161, 0.416, 0.589);
    }
  });
  finish("Turquoise mat · street steps");
}
