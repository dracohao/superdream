// Route 117 • The Day Care
export const name = "Pokémon Day Care";
export const indoor = true;
// LOCALID_DAYCARE_LADY. The live event owns her position, facing and dialogue.
export const actors = { 1: 4 };

export default function dayCare({ T, root, map, random }) {
  const { PI, sin, cos, exp, min, max, abs, hypot, floor } = Math;
  const half = PI / 2,
    tau = 2 * PI,
    sides = [-1, 1];
  const pick = (list) => list[floor(random() * list.length)];
  const vary = (a) => (random() * 2 - 1) * a;
  const smooth = T.MathUtils.smoothstep;
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const ink = 0x25283e,
    wine = 0x842c3d,
    plum = 0x562d39,
    bark = 0x783b32;
  const cedar = 0xa4502f,
    oak = 0xc87539,
    maple = 0xe59a52,
    honey = 0xffbf68;
  const gold = 0xffb834,
    straw = 0xffda7a,
    cream = 0xffe8ac,
    milk = 0xfff7d9;
  const cherry = 0xda4234,
    salmon = 0xff714a,
    rose = 0xf25576,
    blush = 0xffad8c;
  const deep = 0x143e4b,
    pine = 0x17605f,
    teal = 0x1f9183,
    mint = 0x75d5ab;
  const jade = 0x309652,
    lime = 0x94cb42,
    sky = 0x68cce1,
    blue = 0x3276ad;
  const palette = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), t);
  const light = (a, k) => color(a).clone().multiplyScalar(k);

  // Indexed pieces in tile space. Keep the joins on turned and upholstered
  // surfaces smooth, with separate normals at the cut edges of the wood.
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const frame = new T.Matrix4(),
    p = new T.Vector3(),
    n = new T.Vector3();
  let xyz = [],
    rgb = [],
    normal = [],
    triangles = [];
  function finish(label) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setIndex(triangles);
    g.computeVertexNormals();
    const normals = g.attributes.normal;
    for (let i = 0; i < normals.count; i++) {
      n.fromArray(normal, i * 3);
      if (n.lengthSq()) normals.setXYZ(i, n.x, n.y, n.z);
      const k = 0.91 + 0.105 * normals.getY(i) + 0.044 * normals.getZ(i);
      rgb[3 * i] *= k;
      rgb[3 * i + 1] *= k;
      rgb[3 * i + 2] *= 0.25 + 0.75 * k;
    }
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    xyz = [];
    normal = [];
    rgb = [];
    triangles = [];
  }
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
  const top = (x, y, z, draw, yaw = 0) => at(x, y, z, draw, yaw, -half);
  function point(x, y, z, c, k = 1, nx = 0, ny = 0, nz = 0) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    const col = color(c);
    normal.push(n.x, n.y, n.z);
    rgb.push(col.r * k, col.g * k, col.b * (0.13 + 0.87 * k));
    return xyz.push(p.x, p.y, p.z) / 3 - 1;
  }
  const quad = (a, b, c, d) => triangles.push(a, b, c, a, c, d);
  function join(lo, hi) {
    for (let i = 0; i < lo.length; i++) {
      const j = (i + 1) % lo.length;
      quad(lo[i], lo[j], hi[j], hi[i]);
    }
  }
  function fan(center, ring, flip = false) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        b = ring[(i + 1) % ring.length];
      triangles.push(center, flip ? b : a, flip ? a : b);
    }
  }
  function sheet(cols, rows, sample) {
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = point(...sample(i / cols, j / rows));
        if (i && j) quad(k - cols - 2, k - cols - 1, k, k - 1);
      }
  }
  function rounded(w, d, r, steps) {
    r = min(r, 0.48 * w, 0.48 * d);
    return seq(4 * (steps + 1), (i) => {
      const j = floor(i / (steps + 1)),
        a = half * (j + (i % (steps + 1)) / steps);
      const u = sin(a),
        v = cos(a);
      return [
        (j < 2 ? 1 : -1) * (w / 2 - r) + u * r,
        (j === 0 || j === 3 ? 1 : -1) * (d / 2 - r) + v * r,
        u,
        v,
      ];
    });
  }
  function slab(c, x, y, z, w, h, d, r = 0.034) {
    const edge = rounded(w, d, r, r > 0.2 ? 5 : r > 0.075 ? 3 : 1);
    const b = min(r * 0.6, h * 0.34, d * 0.18, w * 0.18, 0.034);
    const row = (t, lift, dir, k) =>
      edge.map(([u, v, a, f]) =>
        point(x + u - t * a, y + lift, z + v - t * f, c, k, dir ? 0 : a, dir, dir ? 0 : f),
      );
    const bottom = row(b, -h / 2, -1, 0.55),
      lo = row(0, b - h / 2, 0, 0.71);
    const hi = row(0, h / 2 - b, 0, 1),
      lid = row(b, h / 2, 1, 1.1);
    join(bottom, lo);
    join(lo, hi);
    join(hi, lid);
    fan(point(x, y - h / 2, z, c, 0.55, 0, -1, 0), bottom, true);
    fan(point(x, y + h / 2, z, c, 1, 0, 1, 0), lid);
  }
  const panel = (c, x, y, z, w, h, d, r) => at(x, y, z, () => slab(c, 0, 0, 0, w, d, h, r), 0, half);
  function turn(x, y, z, profile, count = 12) {
    const circle = seq(count, (i) => [sin((tau * i) / count), cos((tau * i) / count)]);
    for (let i = 1; i < profile.length; i++) {
      const [a, r] = profile[i - 1],
        [b, s, c] = profile[i];
      const row = (t, R, k) =>
        circle.map(([u, v]) => point(x + R * u, y + t, z + R * v, c, k, u * (b - a), r - s, v * (b - a)));
      join(row(a, r, 0.81), row(b, s, 1.05));
    }
    for (const end of sides) {
      const [t, r, c = profile[1][2]] = end < 0 ? profile[0] : profile.at(-1);
      const k = end < 0 ? 0.6 : 1;
      fan(
        point(x, y + t, z, c, k, 0, end, 0),
        circle.map(([u, v]) => point(x + r * u, y + t, z + r * v, c, k, 0, end, 0)),
        end < 0,
      );
    }
  }
  function rod(c, a, b, r, count = 7) {
    const d = new T.Vector3(...b).sub(new T.Vector3(...a));
    const saved = frame.clone(),
      h = d.length();
    frame.multiply(
      new T.Matrix4()
        .makeRotationFromQuaternion(
          new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()),
        )
        .setPosition(...a),
    );
    turn(
      0,
      0,
      0,
      [
        [0, r],
        [h, r, c],
      ],
      count,
    );
    frame.copy(saved);
  }
  function orb(c, x, y, z, w, h = w, d = w, count = 9) {
    const stacks = Math.ceil(count * 0.55);
    let prev;
    for (let i = 1; i < stacks; i++) {
      const a = (PI * i) / stacks - half,
        v = sin(a);
      const row = seq(count, (j) => {
        const u = sin((tau * j) / count) * cos(a),
          f = cos((tau * j) / count) * cos(a);
        return point(x + u * w, y + v * h, z + f * d, c, 0.91 + 0.25 * v, u / w, v / h, f / d);
      });
      if (prev) join(prev, row);
      else fan(point(x, y - h, z, c, 0.61, 0, -1, 0), row, true);
      prev = row;
    }
    fan(point(x, y + h, z, c, 1.16, 0, 1, 0), prev);
  }
  // Inlay and embroidery face local +Z. On a work surface, positive Y
  // in the drawing goes towards the back of the room.
  function patch(c, line, z = 0) {
    const ids = line.map(([x, y]) => point(x, y, z, c));
    const faces = T.ShapeUtils.triangulateShape(
      line.map(([x, y]) => new T.Vector2(x, y)),
      [],
    );
    for (const [a, b, d] of faces) triangles.push(ids[a], ids[b], ids[d]);
  }
  function rect(c, x, y, z, w, h, r = 0) {
    if (r)
      fan(
        point(x, y, z, c),
        rounded(w, h, r, 3).map(([u, v]) => point(x + u, y - v, z, c)),
      );
    else {
      const a = point(x - w / 2, y - h / 2, z, c);
      point(x + w / 2, y - h / 2, z, c);
      point(x + w / 2, y + h / 2, z, c);
      point(x - w / 2, y + h / 2, z, c);
      quad(a, a + 1, a + 2, a + 3);
    }
  }
  function oval(c, x, y, z, w, h = w, angle = 0, count = 16) {
    const edge = seq(count, (i) => {
      const u = cos((tau * i) / count) * w,
        v = sin((tau * i) / count) * h;
      return point(x + u * cos(angle) - v * sin(angle), y + u * sin(angle) + v * cos(angle), z, c);
    });
    fan(point(x, y, z, c), edge);
  }
  function stroke(c, path, width, z = 0) {
    let last;
    for (let i = 0; i < path.length; i++) {
      const [x, y] = path[i],
        a = path[max(0, i - 1)],
        b = path[min(i + 1, path.length - 1)];
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        k = (width * 0.5) / hypot(dx, dy);
      const v = point(x - dy * k, y + dx * k, z, c);
      point(x + dy * k, y - dx * k, z, c);
      if (i) quad(last, last + 1, v + 1, v);
      last = v;
    }
  }
  function star(c, x, y, z, r) {
    patch(
      c,
      seq(10, (i) => {
        const a = (tau * i) / 10,
          d = i % 2 ? 0.49 * r : r;
        return [x - sin(a) * d, y + cos(a) * d];
      }),
      z,
    );
  }
  function paw(c, x, y, z, r, a = 0) {
    at(
      x,
      y,
      z,
      () => {
        oval(c, 0, -0.34 * r, 0, 0.7 * r, 0.51 * r);
        for (let i = -1; i <= 1; i++)
          oval(c, i * 0.59 * r, (i ? 0.31 : 0.61) * r, 0, 0.23 * r, 0.315 * r, -i * 0.45, 9);
      },
      0,
      0,
      a,
    );
  }
  function egg(c, x, y, z, r) {
    const shape = (tint, w, d) =>
      fan(
        point(x, y, d, tint),
        seq(28, (i) => {
          const a = (tau * i) / 28;
          return point(x + cos(a) * w * (1 - 0.17 * sin(a)), y + sin(a) * w * 1.29, d, tint);
        }),
      );
    shape(pine, r, z);
    shape(milk, r * 0.89, z + 0.004);
    oval(c, x - 0.39 * r, y + 0.34 * r, z + 0.008, r * 0.26, r * 0.34, -0.62);
    oval(c, x + 0.35 * r, y - 0.41 * r, z + 0.008, r * 0.37, r * 0.33);
    oval(c, x + 0.26 * r, y + 0.72 * r, z + 0.008, r * 0.16, r * 0.2, 0.42);
    oval(c, x - 0.48 * r, y - 0.65 * r, z + 0.008, r * 0.175, r * 0.15);
  }

  const mid = (map.width - 1) / 2,
    east = map.width - 0.5,
    south = map.height - 0.5;
  const door = (map.warps[0].x + map.warps[1].x) / 2;
  const lady = map.events.find((e) => e.id === 1);
  const deskZ = lady.z + 1;
  const blocks = [];
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) if (map.solid(x, z)) blocks.push([x, z]);

  // Cutaway base and the blue carpet. Sunlight crosses the nap in the
  // direction of the garden panes, with a soft penumbra under the sills.
  for (const [y, w, d, h, c] of [
    [-0.52, 0.25, 0.34, 0.28, deep],
    [-0.38, 0.37, 0.4, 0.075, gold],
    [-0.255, 0.4, 0.42, 0.19, bark],
    [-0.146, 0.44, 0.46, 0.075, maple],
    [-0.076, 0.42, 0.44, 0.078, cedar],
    [-0.044, 0.27, 0.25, 0.077, plum],
  ])
    slab(c, mid, y, 4, map.width + w, h, map.height + d, 0.22);

  function carpet(x, z, base) {
    let dist = min(x + 0.5, east - x, south - z);
    for (const [u, v] of blocks) {
      if (abs(u - x) > 1.7 || abs(v - z) > 1.7) continue;
      const round = u === 0 && v > 4;
      dist = min(
        dist,
        round
          ? max(0, hypot(x - u, z - v) - 0.245)
          : hypot(max(0, abs(u - x) - 0.376), max(0, abs(v - z) - 0.39)),
      );
    }
    const u = x + 0.79 * (z - 1.2);
    const beam = smooth(u, 4.2, 4.92) * (1 - smooth(u, 8.84, 9.66));
    const pane = smooth(abs(sin(((u - 4.55) * PI) / 1.21)), 0, 0.54);
    const light =
      beam *
      (0.28 + 0.72 * pane) *
      exp(-(((z - 4.68) / 1.93) ** 4)) *
      (0.45 + 0.55 * smooth(abs(z - 4.74), 0.01, 0.23));
    const t = 0.46 * exp(-dist * 4.5) + 0.2 * exp(-(((x - lady.x) / 0.37) ** 2 + ((z - lady.z) / 0.4) ** 2));
    const brush = 0.94 + 0.042 * sin(x * 2.8 - z * 4.8) + 0.036 * sin(x * 15 + z * 9) + vary(0.048);
    const glow =
      0.15 * exp(-(((x - 2) / 2.4) ** 2 + ((z - 4.9) / 1.8) ** 2)) + 0.08 * max(0, cos(1.8 * x + z));
    return mix(base, 0xffebad, 0.47 * light + glow).multiplyScalar(brush * (1 - t));
  }
  sheet(102, 72, (u, v) => {
    const x = u * map.width - 0.5,
      z = south - 8.4 * v;
    return [x, 0, z, carpet(x, z, 0x527eaf)];
  });
  // The small broken twill disappears in the window reflections.
  for (let row = 0; row < 23; row++)
    for (let i = 0; i < 21; i++) {
      const x = -0.13 + i * 0.53 + (row % 2) * 0.25,
        z = 1.8 + 0.286 * row;
      if (map.solid(Math.round(x), Math.round(z)) || (x > 6.48 && z > 3.43) || random() < 0.42) continue;
      const a = carpet(x, z, 0x527eaf);
      top(x, 0.003, z, () => {
        stroke(
          light(a, 1.15),
          [
            [-0.125, 0.043],
            [0, -0.026],
            [0.125, 0.043],
          ],
          0.023,
        );
        stroke(
          light(a, 0.82),
          [
            [-0.08, -0.022],
            [0, -0.065],
            [0.08, -0.022],
          ],
          0.017,
        );
      });
    }
  for (const [x, w] of [
    [0.49, 1.98],
    [4.51, 2.02],
  ])
    top(x, 0.006, 8.31, () => {
      rect(deep, 0, 0, 0, w, 0.129);
      rect(sky, 0, 0, 0.003, w, 0.033);
    });
  finish("Blue twill • sunlight and carpet pile");

  // Rounded play rug over the green 204 tiles. Sample its surface up to
  // the hem so the table and fence cast the same coloured contact shade.
  const rugX = 8.99,
    rugZ = 5.56,
    rw = 4.91,
    rd = 4.08,
    rr = 0.48;
  sheet(44, 38, (u, v) => {
    const dz = rd * (0.5 - v),
      arc = max(0, abs(dz) - rd / 2 + rr);
    const dx = (2 * u - 1) * (rw / 2 - rr + Math.sqrt(max(0, rr * rr - arc * arc)));
    const x = rugX + dx,
      z = rugZ + dz;
    const edge = hypot(max(0, abs(dx) - rw / 2 + rr), max(0, abs(dz) - rd / 2 + rr));
    const base = mix(0x96c854, 0x27856a, smooth(edge, rr - 0.32, rr - 0.23));
    return [x, 0.01, z, carpet(x, z, base)];
  });
  function hem(w, d, r, c, width, z) {
    const edge = rounded(w, d, r, 6);
    const row = (t) => edge.map(([x, y, nx, ny]) => point(x - nx * t, -y + ny * t, z, c));
    join(row(0), row(width));
  }
  top(rugX, 0.014, rugZ, () => {
    hem(rw - 0.09, rd - 0.09, 0.45, 0xc1e579, 0.044, 0);
    hem(rw - 0.41, rd - 0.41, 0.31, straw, 0.035, 0.002);
    for (const s of sides) {
      for (let i = -10; i <= 10; i++) rect(mint, i * 0.18, s * 1.898, 0.002, 0.086, 0.025);
      for (let i = -8; i <= 8; i++) rect(mint, s * 2.31, i * 0.178, 0.002, 0.025, 0.086);
    }
  });
  function daisy(x, y, z, r, tint = milk) {
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5;
      oval(tint, x + 0.57 * r * cos(a), y + 0.57 * r * sin(a), z, r * 0.46, r * 0.335, a, 9);
    }
    oval(gold, x, y, z + 0.004, 0.33 * r);
  }
  function laurel(x, y, z, r, c) {
    for (const s of sides) {
      const stem = seq(16, (j) => {
        const a = j * 0.09;
        return [x + s * r * sin(a), y + r * (0.29 - cos(a))];
      });
      stroke(c, stem, r * 0.048, z);
      for (let i = 2; i < 16; i += 3) {
        const [u, v] = stem[i];
        for (const t of sides) {
          const a = i * 0.09 + t * 0.57;
          oval(
            c,
            u + s * r * 0.15 * cos(a),
            v + r * 0.15 * sin(a),
            z + 0.003,
            r * 0.185,
            r * 0.069,
            s * a,
            11,
          );
        }
      }
    }
  }
  top(
    8.15,
    0.018,
    5.39,
    () => {
      laurel(0, -0.12, 0, 1.03, 0x55a448);
      egg(0x5aaa53, 0, 0, 0.007, 0.55);
      for (const s of sides) {
        daisy(s * 0.785, 0.82, 0.002, 0.161);
        star(cream, s * 0.37, 0.919, 0.002, 0.123);
        star(straw, s * 0.765, 0.39, 0.002, 0.094);
      }
    },
    -0.12,
  );
  for (const [x, z, r] of [
    [9.62, 4.27, 0.11],
    [10.6, 4.06, 0.18],
    [7.18, 4.1, 0.12],
    [10.86, 7.08, 0.17],
    [9.57, 6.87, 0.14],
    [8.96, 6.53, 0.104],
    [7.46, 6.6, 0.13],
  ]) {
    top(x, 0.019, z, () => daisy(0, 0, 0, r));
  }
  finish("Meadow rug • laurel and wildflowers");

  // One mat and a pair of downward chevrons span both Route 117 warps.
  top(door, 0.012, south - 0.505, () => {
    rect(wine, 0, 0, 0, 2.1, 0.987, 0.116);
    rect(cherry, 0, 0, 0.004, 2.025, 0.931, 0.096);
    rect(salmon, 0, 0, 0.008, 1.91, 0.817, 0.06);
    hem(1.957, 0.875, 0.084, straw, 0.035, 0.012);
    for (const s of sides) {
      for (let i = -4; i <= 4; i++) rect(honey, s * 1.067, i * 0.091, 0.004, 0.112, 0.048);
      paw(cream, s * 0.661, 0, 0.014, 0.189, -s * 0.16);
    }
    for (const y of [0.222, 0.016])
      stroke(
        milk,
        [
          [-0.31, y],
          [0, y - 0.183],
          [0.31, y],
        ],
        0.081,
        0.014,
      );
  });
  for (const [x, z, a] of [
    [2.51, 7.07, -0.28],
    [2.16, 6.51, 0.26],
    [2.28, 5.96, 0.08],
    [1.98, 5.39, 0.17],
  ]) {
    top(x, 0.007, z, () => paw(mix(carpet(x, z, 0x527eaf), cream, 0.42), 0, 0, 0, 0.139, a));
  }
  for (let i = 0; i < 2; i++) {
    const y = -0.076 - i * 0.159,
      z = south + 0.239 + i * 0.225;
    slab(cedar, door, y - 0.099, z, 2.125, 0.21, 0.38, 0.079);
    slab(i ? maple : honey, door, y, z, 2.167, 0.055, 0.376, 0.061);
    slab(gold, door, y + 0.031, z + 0.103, 1.868, 0.014, 0.032, 0.009);
  }
  finish("Route 117 • twin threshold");

  // Curved side returns fall below the sightline well before the entrance.
  for (const s of sides) {
    const x = mid + s * (map.width / 2 + 0.071);
    const height = (t) => 0.155 + 3.21 * (1 - smooth(t, 0, 0.316));
    for (const [lo, hi, width, c] of [
      [-0.146, -0.061, 0.219, teal],
      [-0.061, 0.012, 0.239, cedar],
      [0.012, 0.06, 0.27, honey],
    ]) {
      const edge = (t, u) => [x + u * width, height(t), 0.28 + 8.3 * t];
      for (const sign of sides)
        sheet(44, 1, (t, v) => {
          const [a, h, b] = edge(sign === 1 ? 1 - t : t, sign * 0.5);
          return [a, h + lo + (hi - lo) * v, b, c, 0.69 + 0.36 * v];
        });
      sheet(44, 1, (t, v) => {
        const [a, h, b] = edge(t, v - 0.5);
        return [a, h + hi, b, c];
      });
    }
    sheet(2, 44, (u, v) => [
      x - s * 0.093,
      -0.03 + u * (height(s > 0 ? 1 - v : v) - 0.113),
      0.28 + 8.3 * (s > 0 ? 1 - v : v),
      0xe9c38f,
      0.58 + 0.42 * u,
    ]);
    for (const z of [3.17, 5.38, 8.44]) {
      turn(
        x,
        0,
        z,
        [
          [0, 0.149],
          [0.203, 0.14, bark],
          [0.245, 0.155, oak],
          [0.276, 0.115, gold],
        ],
        10,
      );
      orb(honey, x, 0.27, z, 0.089, 0.068, 0.089);
    }
  }
  for (const [x, w] of [
    [0.47, 1.93],
    [4.49, 1.91],
    [8.58, 5.84],
  ]) {
    slab(cedar, x, 0.044, south + 0.054, w, 0.14, 0.155, 0.032);
    slab(honey, x, 0.117, south + 0.051, w, 0.036, 0.172, 0.028);
  }
  // The notch at (2,1) behind the Lady is open floor. Recess the
  // staff alcove into row zero. There is no rear warp.
  for (const [x, w, z] of [
    [0.42, 1.897, 1.203],
    [2, 1.35, 0.285],
    [6.041, 6.825, 1.203],
    [10.48, 2.056, 0.601],
  ]) {
    slab(x === 2 ? deep : 0xffdc9e, x, 1.655, (z - 0.49) / 2, w, 3.32, z + 0.49, 0.072);
    for (const [y, h, c] of [
      [0.45, 0.88, pine],
      [0.103, 0.2, bark],
      [0.818, 0.125, cedar],
      [0.909, 0.077, honey],
      [3.07, 0.123, oak],
      [3.164, 0.043, honey],
      [3.273, 0.153, bark],
    ])
      slab(c, x, y, z, w, h, 0.108, 0.022);
  }
  for (const [x, w] of [
    [0.439, 1.874],
    [6.041, 6.825],
  ]) {
    for (let j = 0; j < floor(w / 0.301); j++)
      rect(teal, x - w / 2 + 0.184 + 0.301 * j, 0.513, 1.268, 0.255, 0.543, 0.052);
  }
  slab(bark, mid, 3.367, 0.358, 12.366, 0.178, 1.816, 0.11);
  slab(maple, mid, 3.45, 0.358, 12.4, 0.079, 1.854, 0.108);
  slab(cedar, mid, 3.491, 0.36, 12.255, 0.042, 1.716, 0.07);
  for (const x of [-0.406, 1.328, 2.672, 4.063, 9.478, 11.41]) {
    slab(cedar, x, 1.66, 1.164, 0.181, 3.326, 0.278, 0.044);
    slab(maple, x, 1.81, 1.309, 0.091, 2.21, 0.045, 0.022);
    for (const y of [0.92, 2.88, 3.032])
      slab(y === 2.88 ? oak : honey, x, y, 1.197, 0.268, 0.099, 0.304, 0.031);
  }
  panel(pine, 2, 1.201, 0.36, 1.21, 2.241, 0.124, 0.18);
  for (const x of [1.64, 1.88, 2.12, 2.36]) panel(deep, x, 1.108, 0.428, 0.221, 2.03, 0.041, 0.068);
  slab(oak, 2, 0.039, 0.424, 1.315, 0.079, 0.135, 0.029);
  finish("Honeywood • curved walls and staff recess");

  // A shallow, layered view of the paddock. The window crown and curtains
  // are real curved surfaces. No transparent quads across the planting.
  at(6.77, 0, 1.264, () => {
    const crown = (u) => 2.49 + 0.713 * Math.sqrt(max(0, 1 - u * u));
    const glow = (c) => light(c, 1.62);
    const arch = seq(33, (i) => [2.392 * cos((i * PI) / 32), 2.49 + 0.713 * sin((i * PI) / 32)]);
    sheet(40, 9, (u, v) => {
      const h = (crown(2 * u - 1) - 0.941) * v;
      return [4.788 * (u - 0.5), 0.941 + h, 0.029, glow(mix(0xffed9c, 0x52bced, smooth(h, 1.04, 2.29)))];
    });
    oval(glow(0xffdc55), 0.604, 2.255, 0.037, 0.178, 0.178, 0, 24);
    for (const [x, y, r] of [
      [-0.74, 2.578, 0.157],
      [-1.69, 2.29, 0.132],
    ]) {
      for (let k = -1; k <= 1; k++)
        oval(glow(milk), x + k * r, y - 0.04 * abs(k), 0.042 + 0.004 * k, r * 1.54, r * (1 - abs(k) * 0.53));
    }
    for (let j = 0; j < 4; j++) {
      const c = [0x77b6bf, 0x50a89c, 0x69bd5e, 0xb5d956][j];
      sheet(44, 1, (u, v) => {
        const t = 0.105 * sin(16 * u + 4.2 * j) + 0.085 * cos(6 * u + j) + vary(0.038);
        return [
          4.79 * (u - 0.5),
          0.951 + v * (1.13 - 0.178 * j + t),
          0.053 + j * 0.009,
          glow(c),
          0.61 + 0.5 * v,
        ];
      });
    }
    // The mill sits between the two far hills and the orchard. Keep the
    // sweep of the sails inside the second light of the window.
    at(
      -0.57,
      2.047,
      0.065,
      () => {
        patch(glow(cream), [
          [-0.17, -0.62],
          [0.17, -0.62],
          [0.105, 0],
          [-0.105, 0],
        ]);
        patch(
          maple,
          [
            [0.052, -0.62],
            [0.17, -0.62],
            [0.105, 0],
            [0.041, 0],
          ],
          0.002,
        );
        patch(
          cherry,
          [
            [-0.156, -0.021],
            [0.156, -0.021],
            [0, 0.147],
          ],
          0.004,
        );
        rect(deep, 0, -0.226, 0.004, 0.065, 0.099, 0.029);
        for (let i = 0; i < 4; i++)
          at(
            0,
            0,
            0.007,
            () => {
              rect(bark, 0, 0.157, 0, 0.023, 0.318);
              patch(
                0xffdfa2,
                [
                  [0.009, 0.105],
                  [0.067, 0.122],
                  [0.1, 0.309],
                  [0.009, 0.309],
                ],
                0.003,
              );
              rect(salmon, 0.054, 0.277, 0.005, 0.085, 0.033);
            },
            0,
            0,
            0.52 + i * half,
          );
        oval(oak, 0, 0, 0.013, 0.048);
        oval(straw, 0, 0, 0.016, 0.026);
      },
      0,
      0,
      0,
      0.91,
    );
    for (let j = 0; j < 34; j++) {
      const x = vary(2.19),
        h = 0.076 + random() * 0.149;
      oval(
        glow(pick([0x449e66, 0x278271, 0x6eb842])),
        x,
        1.527 + vary(0.119),
        0.086 + 0.0007 * j,
        h,
        h * 1.33,
      );
    }
    for (let i = -8; i <= 8; i++) rect(glow(cream), i * 0.268, 1.302, 0.114, 0.072, 0.289, 0.018);
    for (const y of [1.241, 1.37]) rect(glow(honey), 0, y, 0.119, 4.624, 0.051);
    for (let j = 0; j < 65; j++)
      oval(pick([milk, straw, lime, rose]), vary(2.23), 1.127 + vary(0.132), 0.124, 0.028, 0.041, j, 7);
    for (const s of sides) {
      panel(oak, s * 2.395, 1.673, 0.068, 0.156, 1.723, 0.134, 0.064);
      for (const dx of [0.014, 0.118]) {
        const u = s * 1.655 + dx;
        stroke(
          glow(0xd3ffff),
          [
            [u, 2.07],
            [u + 0.281, 2.45],
          ],
          dx > 0.1 ? 0.031 : 0.077,
          0.13,
        );
      }
    }
    for (const x of [-1.192, 0, 1.192]) {
      const height = crown(x / 2.392) - 0.955;
      panel(cedar, x, 0.94 + height / 2, 0.133, 0.087, height, 0.086, 0.021);
      rect(cream, x, 0.94 + height / 2, 0.18, 0.039, height);
    }
    panel(oak, 0, 2.48, 0.147, 4.85, 0.085, 0.09, 0.022);
    rect(honey, 0, 2.502, 0.196, 4.75, 0.028);
    for (const s of sides)
      stroke(
        oak,
        [
          [0, 2.493],
          [s * 1.91, 2.928],
        ],
        0.064,
        0.169,
      );
    stroke(bark, arch, 0.243, 0.174);
    stroke(maple, arch, 0.157, 0.184);
    stroke(straw, arch, 0.046, 0.192);
    slab(oak, 0, 0.981, 0.075, 5.152, 0.123, 0.317, 0.052);
    slab(cream, 0, 1.047, 0.09, 5.189, 0.043, 0.331, 0.043);
    for (const s of sides) {
      sheet(22, 21, (u, v) => {
        const t = s < 0 ? u : 1 - u,
          fold = cos(t * tau * 3.7 - 0.5);
        const w = 0.25 + 0.8 * v * v + 0.245 * (1 - smooth(v, 0, 0.38));
        const y = 1.138 + v * (1.68 + 0.31 * t) + (1 - v) * 0.042 * fold;
        return [
          s * (2.486 - t * w),
          y,
          0.234 + 0.031 * fold + 0.008 * sin(v * PI),
          v < 0.06 || t > 0.949 ? honey : salmon,
          0.77 + 0.24 * fold + 0.11 * v,
        ];
      });
      panel(gold, s * 2.31, 1.756, 0.256, 0.407, 0.112, 0.073, 0.044);
      orb(straw, s * 2.24, 1.761, 0.281, 0.064);
      rod(honey, [s * 2.24, 1.758, 0.284], [s * 2.167, 1.536, 0.28], 0.019);
      turn(
        s * 2.167,
        1.417,
        0.28,
        [
          [0, 0.056],
          [0.106, 0.023, gold],
          [0.127, 0.04, straw],
        ],
        8,
      );
    }
  });
  finish("Route 117 • morning through the fanlight");

  // Folded leaves with a raised midrib. Dark green at the stem, lime at
  // the turned tips. The flower heads tilt up towards the field camera.
  function leaf(x, y, z, angle, reach, rise, w, c, bow = 0.15) {
    at(
      x,
      y,
      z,
      () => {
        // Single tip vertices survive the packer's 1/768-tile quantisation.
        const base = point(0, 0, 0, c, 0.4);
        let prev;
        for (let j = 1; j <= 4; j++) {
          const t = j / 5,
            span = w * sin(t * PI) ** 0.8;
          const edge = [-1, 0, 1].map((f) => {
            const tint = mix(c, 0xc9ed57, 0.04 + 0.15 * t + (f === 0 ? 0.255 : 0));
            return point(
              f * span,
              t * rise + sin(t * PI) * bow - abs(f) * span * 0.32,
              t * t * reach + f * span * 0.19,
              tint,
              0.47 + 0.68 * t,
            );
          });
          for (let i = 0; i < 2; i++) {
            if (prev) quad(prev[i], edge[i], edge[i + 1], prev[i + 1]);
            else triangles.push(base, edge[i], edge[i + 1]);
          }
          prev = edge;
        }
        const tip = point(0, rise, reach, mix(c, 0xd9ff88, 0.34), 1.16);
        triangles.push(prev[0], tip, prev[1], prev[1], tip, prev[2]);
      },
      angle,
    );
  }
  function rosette(x, y, z, r, num = 13) {
    for (let j = 0; j < num; j++) {
      const t = j / num;
      leaf(
        x,
        y,
        z,
        2.4 * j + z,
        0.52 * r * (1 - 0.74 * t),
        r * (0.05 + 0.69 * t + vary(0.079)),
        r * (0.082 + random() * 0.079),
        pick([0x167053, 0x379942, 0x68ae36, 0x1e9755, 0x94ba33]),
        r * (0.19 + vary(0.07)),
      );
    }
  }
  function bloom(x, y, z, r, c) {
    at(
      x,
      y,
      z,
      () => {
        for (let i = 0; i < 5; i++) {
          const a = (tau * i) / 5;
          at(
            cos(a) * r * 0.58,
            sin(a) * r * 0.58,
            0,
            () => {
              orb(c, 0, 0, 0, r * 0.554, r * 0.412, r * 0.28, 6);
            },
            -0.33,
            0,
            a,
          );
        }
        orb(straw, 0, 0, 0.217 * r, 0.383 * r, 0.383 * r, 0.296 * r, 7);
      },
      vary(0.42),
      -0.86,
      vary(0.65),
    );
  }
  function petals(x, y, z, r) {
    for (let j = 0; j < 5; j++) {
      const a = 2.4 * j,
        u = x + r * 0.311 * sin(a),
        v = z + r * 0.295 * cos(a),
        h = y + r * (0.39 + random() * 0.45);
      rod(jade, [x, y, z], [u, h, v], r * 0.015, 5);
      bloom(u, h, v, r * (0.106 + random() * 0.034), pick([milk, salmon, rose, straw]));
    }
  }
  // Lattice trough in the pair of blocked 234 cells. Keep spreading
  // leaves inside the rim on the aisle side.
  slab(bark, 5.5, 0.082, 1.998, 1.902, 0.153, 0.722, 0.091);
  slab(teal, 5.5, 0.341, 2, 1.853, 0.476, 0.763, 0.136);
  slab(cedar, 5.5, 0.584, 2, 1.926, 0.106, 0.853, 0.117);
  slab(straw, 5.5, 0.64, 2, 1.942, 0.047, 0.871, 0.115);
  slab(plum, 5.5, 0.668, 2, 1.771, 0.043, 0.721, 0.142);
  for (let i = 0; i < 8; i++) {
    const x = 4.846 + i * 0.187;
    for (const s of sides) rod(mint, [x - 0.135 * s, 0.153, 2.39], [x + 0.135 * s, 0.518, 2.39], 0.021, 5);
  }
  for (let j = 0; j < 4; j++) {
    const x = 4.92 + 0.375 * j;
    rosette(x, 0.668, 2, 1.012 + vary(0.096));
    petals(x, 0.674, 2, 1.011 + vary(0.147));
  }
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4;
    leaf(
      4.698 + 0.115 * i,
      0.677,
      2.169,
      0.723 * sin(a),
      0.252 + 0.071 * cos(a),
      0.032 + 0.08 * sin(a),
      0.104,
      i % 2 ? 0x5daf37 : jade,
      0.181,
    );
  }
  function pot(x, y, z, r) {
    turn(
      x,
      y,
      z,
      [
        [0, r * 0.7],
        [0.16 * r, r * 0.756, oak],
        [0.218 * r, r * 0.745, cream],
        [1.176 * r, r, teal],
        [1.267 * r, r * 0.969, deep],
        [1.31 * r, r * 1.073, honey],
        [1.482 * r, r * 1.075, cream],
        [1.496 * r, r * 0.885, bark],
      ],
      16,
    );
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.505;
      at(
        x + r * 0.894 * sin(a),
        y + r * 0.739,
        z + r * 0.894 * cos(a),
        () => {
          patch(straw, [
            [0, r * 0.266],
            [r * 0.145, 0],
            [0, -r * 0.266],
            [-r * 0.145, 0],
          ]);
        },
        a,
        0.19,
      );
    }
  }
  for (const x of [7.08, 7.63, 8.116]) {
    const r = 0.139 + random() * 0.055;
    pot(x, 1.066, 1.321, r);
    rosette(x, 1.066 + 1.49 * r, 1.32, r * 2.87, 10);
  }
  finish("Window garden • trellis and cuttings");

  function citrus(x, y, z, k) {
    at(
      x,
      y,
      z,
      () => {
        rod(bark, [0, 0, 0], [0.068, 0.55, 0], 0.073);
        rod(oak, [0.068, 0.55, 0], [-0.028, 1.037, 0.036], 0.051);
        for (let i = 0; i < 6; i++) {
          const a = 2.4 * i,
            u = 0.275 * sin(a),
            v = 0.252 * cos(a),
            h = 0.61 + 0.085 * i;
          rod(cedar, [0.031, 0.362 + 0.069 * i, 0], [u, h, v], 0.032);
          rosette(u, h, v, 0.65, 9);
          orb(i % 2 ? 0xff921d : gold, u * 1.39, h + 0.053, v * 1.38, 0.107, 0.113, 0.107);
          leaf(u * 1.39, h + 0.143, v * 1.38, a + 0.75, 0.171, 0.041, 0.051, jade, 0.052);
        }
        rosette(-0.028, 1.02, 0.036, 0.807);
      },
      0,
      0,
      0,
      k,
    );
  }
  for (const z of [6, 8]) {
    pot(-0.034, 0, z, 0.354);
    rosette(-0.04, 0.52, z, 1.147);
    for (let i = 0; i < 9; i++)
      leaf(
        -0.034,
        0.529,
        z,
        (i * tau) / 9,
        0.438,
        0.035 + 0.088 * sin(i * 4),
        0.121,
        i % 2 ? jade : 0x80c747,
        0.172,
      );
    if (z === 6) citrus(-0.032, 0.512, z, 0.943);
    else petals(-0.011, 0.512, z, 1.286);
  }
  finish("West pots • kumquat and ginger lilies");

  // A single continuous L follows the 220–223 counter and returns to
  // the wall over 21b. The worktop stays low across the conversation.
  function counterBand(c, y, h, inset) {
    const path = [];
    function corner(x, z, r, start, end, steps) {
      for (let j = 0; j <= steps; j++) {
        const a = start + ((end - start) * j) / steps;
        path.push([x + r * sin(a), z + r * cos(a), sin(a), cos(a)]);
      }
    }
    const r = 0.16 - inset;
    corner(3.869, 2.852, 0.612 - inset, 0, half, 10);
    corner(4.321, 1.506, r, half, PI, 3);
    corner(3.696, 1.506, r, PI, 3 * half, 3);
    for (let j = 0; j <= 5; j++) {
      const a = (half * j) / 5;
      path.push([3.348 + (0.188 + inset) * cos(a), 2.348 + (0.188 + inset) * sin(a), -cos(a), -sin(a)]);
    }
    corner(-0.293, 2.696, r, PI, 3 * half, 3);
    corner(-0.293, 3.304, r, -half, 0, 3);
    const b = min(0.027, h * 0.27);
    const row = (t, dh, d, k) =>
      path.map(([x, z, nx, nz]) => point(x - t * nx, y + dh, z - t * nz, c, k, d ? 0 : nx, d, d ? 0 : nz));
    const bottom = row(b, 0, -1, 0.48),
      lo = row(0, b, 0, 0.7);
    const hi = row(0, h - b, 0, 1),
      lid = row(b, h, 1, 1.074);
    join(bottom, lo);
    join(lo, hi);
    join(hi, lid);
    const faces = T.ShapeUtils.triangulateShape(
      path.map(([x, z, u, v]) => new T.Vector2(x - b * u, z - b * v)),
      [],
    );
    for (const [a, f, d] of faces) triangles.push(lid[a], lid[d], lid[f], bottom[a], bottom[f], bottom[d]);
  }
  for (const row of [
    [bark, 0, 0.131, 0.074],
    [oak, 0.129, 0.085, 0.061],
    [pine, 0.212, 0.458, 0.095],
    [gold, 0.661, 0.038, 0.054],
    [cedar, 0.696, 0.093, 0.029],
    [maple, 0.789, 0.111, 0],
    [cream, 0.897, 0.044, 0.045],
  ]) {
    counterBand(...row);
  }
  for (let i = 0; i < 14; i++) {
    const x = -0.089 + i * 0.291;
    panel(teal, x, 0.438, 3.37, 0.252, 0.389, 0.047, 0.059);
    rect(mint, x, 0.451, 3.397, 0.027, 0.246);
  }
  panel(bark, 2, 0.457, 3.414, 1.278, 0.54, 0.134, 0.206);
  panel(gold, 2, 0.457, 3.487, 1.163, 0.476, 0.065, 0.193);
  rect(deep, 2, 0.457, 3.523, 1.094, 0.416, 0.18);
  egg(lime, 2, 0.462, 3.53, 0.162);
  for (const s of sides) {
    oval(mint, 2 + s * 0.304, 0.478, 3.535, 0.118, 0.053, 0.6 * s);
    oval(lime, 2 + s * 0.357, 0.406, 3.539, 0.11, 0.039, 0.088 * s);
  }
  for (const [x, z, w, d] of [
    [0.261, 2.985, 0.549, 0.342],
    [1.125, 3, 0.284, 0.248],
    [3.34, 3.023, 0.877, 0.386],
    [4.067, 2.314, 0.249, 0.207],
  ]) {
    top(x, 0.944, z, () => {
      oval(honey, 0, 0, 0, w, d, 0, 24);
      oval(maple, 0, 0, 0.003, w * 0.77, d * 0.83, 0, 24);
    });
  }
  top(2, 0.945, 3, () => {
    rect(wine, 0, 0, 0, 1.033, 0.72, 0.183);
    hem(0.988, 0.668, 0.166, blush, 0.023, 0.003);
    oval(gold, 0, 0, 0.002, 0.462, 0.284, 0, 28);
    oval(pine, 0, 0, 0.004, 0.426, 0.241, 0, 28);
    oval(mint, 0, 0, 0.008, 0.385, 0.203, 0, 28);
    paw(cream, 0, 0, 0.012, 0.151);
  });
  turn(
    1.125,
    0.947,
    3,
    [
      [0, 0.218],
      [0.049, 0.224, bark],
      [0.075, 0.209, gold],
      [0.09, 0.172, plum],
      [0.121, 0.188, honey],
      [0.187, 0.16, gold],
      [0.242, 0.086, straw],
      [0.264, 0.021, honey],
      [0.302, 0.018, cedar],
      [0.316, 0.06, gold],
      [0.343, 0.059, straw],
    ],
    16,
  );
  pot(4.061, 0.946, 2.314, 0.152);
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5,
      h = 0.364 + vary(0.08);
    at(
      4.061 + 0.061 * sin(a),
      1.107,
      2.314 + 0.061 * cos(a),
      () => {
        turn(
          0,
          0,
          0,
          [
            [0, 0.027],
            [h, 0.027, [cherry, teal, blue, gold, rose][i]],
            [h + 0.059, 0.01, honey],
            [h + 0.082, 0.004, ink],
          ],
          6,
        );
      },
      a,
      0.207,
    );
  }
  // A woven moss nest of ceramic spotted eggs.
  function spotted(x, y, z, r, c, lean) {
    at(
      x,
      y,
      z,
      () => {
        const rows = 10,
          count = 16;
        let last;
        for (let j = 1; j < rows; j++) {
          const a = (j * PI) / rows - half,
            v = sin(a),
            w = cos(a) * (1 - 0.176 * v);
          const ring = seq(count, (i) =>
            point(sin((tau * i) / count) * w, v * 1.29, cos((tau * i) / count) * w, milk, 0.94 + 0.26 * v),
          );
          if (last) join(last, ring);
          else fan(point(0, -1.29, 0, milk, 0.61), ring, true);
          last = ring;
        }
        fan(point(0, 1.29, 0, milk, 1.14), last);
        for (const [a, v, t] of [
          [0, 0.379, 0.283],
          [1.494, 0.646, 0.21],
          [-1.92, 0.36, 0.362],
          [2.79, -0.137, 0.394],
          [-0.626, -0.295, 0.311],
          [0.916, -0.224, 0.214],
          [-0.6, 0.817, 0.157],
        ]) {
          at(
            0,
            1.29 * v,
            0,
            () => {
              at(
                0,
                0,
                Math.sqrt(1 - v * v) * (1 - 0.176 * v) - 0.053,
                () => {
                  orb(c, 0, 0, 0, t, t * 1.119, 0.099, 8);
                },
                0,
                -Math.asin(v) - 0.075,
              );
            },
            a,
          );
        }
      },
      0.13,
      0,
      lean,
      r,
    );
  }
  at(0.261, 0.952, 2.986, () => {
    turn(
      0,
      0,
      0,
      [
        [0, 0.233],
        [0.065, 0.272, bark],
        [0.226, 0.334, oak],
        [0.253, 0.342, honey],
        [0.289, 0.316, maple],
        [0.274, 0.283, pine],
      ],
      18,
    );
    for (let j = 0; j < 18; j++) {
      const a = (tau * j) / 18;
      rod(
        maple,
        [0.269 * sin(a), 0.05, 0.269 * cos(a)],
        [0.344 * sin(a + 0.163), 0.235, 0.344 * cos(a + 0.163)],
        0.021,
        5,
      );
      leaf(0, 0.244, 0, a, 0.351, 0.016 + vary(0.08), 0.088, pick([jade, lime, mint]), 0.114);
    }
    spotted(-0.104, 0.39, -0.033, 0.157, jade, 0.32);
    spotted(0.123, 0.35, 0.044, 0.146, salmon, -0.29);
  });
  finish("Intake • bell, pencils and nest");

  // Tilt the register towards the aisle on a cedar rest. Curl the two
  // signatures at the gutter and fore-edge, leaving room for the ink.
  at(3.292, 0, 2.977, () => slab(cedar, 0, 1.061, -0.272, 1.06, 0.232, 0.162, 0.038), -0.139);
  at(
    3.292,
    1.13,
    2.977,
    () => {
      panel(wine, 0, 0, 0, 1.389, 0.879, 0.093, 0.067);
      panel(bark, 0, 0, 0.044, 1.338, 0.84, 0.047, 0.052);
      for (const s of sides) {
        for (const t of sides)
          patch(
            gold,
            [
              [s * 0.669, t * 0.253],
              [s * 0.669, t * 0.406],
              [s * 0.531, t * 0.406],
            ],
            0.073,
          );
        for (let i = 0; i < 3; i++)
          panel(
            [honey, cream, 0xe6b677][i],
            s * 0.318,
            0,
            0.079 + i * 0.023,
            0.623 - 0.009 * i,
            0.766 - 0.009 * i,
            0.028,
            0.031,
          );
        const curl = (f) => 0.139 + 0.051 * smooth(f, 0, 0.145) * (1 - smooth(f, 0.842, 1));
        sheet(20, 1, (u, v) => {
          const f = s < 0 ? 1 - u : u;
          const k = 0.813 + 0.23 * sin(PI * f) - 0.216 * exp(-f * 17);
          return [s * (0.012 + 0.599 * f), 0.731 * (v - 0.5), curl(f), milk, k];
        });
        for (const t of sides)
          sheet(20, 1, (u, v) => {
            const f = s === t ? 1 - u : u;
            return [
              s * (0.012 + 0.599 * f),
              t * 0.3655,
              0.133 + v * (curl(f) - 0.133),
              cream,
              0.64 + 0.37 * v,
            ];
          });
        rect(cherry, s * 0.336, 0.271, 0.196, 0.409, 0.025);
        for (const t of sides) oval(gold, s * 0.336 + t * 0.242, 0.271, 0.196, 0.024);
      }
      // Field illustration with a ruled guest list, colour swatches,
      // heart stamps and a vermilion silk place marker.
      egg(jade, -0.319, 0.027, 0.194, 0.157);
      laurel(-0.319, -0.104, 0.196, 0.207, teal);
      star(gold, -0.508, 0.159, 0.197, 0.046);
      star(gold, -0.12, 0.096, 0.197, 0.036);
      rect(pine, -0.304, -0.293, 0.196, 0.232, 0.023);
      for (let i = 0; i < 3; i++) {
        const y = 0.149 - i * 0.164;
        oval([mint, blush, sky][i], 0.135, y, 0.196, 0.059, 0.068);
        paw(pine, 0.136, y, 0.201, 0.036);
        rect(ink, 0.332, y + 0.031, 0.199, 0.212, 0.024);
        rect(0x688598, 0.297, y - 0.017, 0.198, 0.141, 0.017);
        rect(0xbbaf87, 0.328, y - 0.067, 0.195, 0.429, 0.012);
        patch(
          cherry,
          [
            [0.51, y - 0.037],
            [0.456, y + 0.018],
            [0.46, y + 0.052],
            [0.49, y + 0.063],
            [0.51, y + 0.04],
            [0.531, y + 0.063],
            [0.56, y + 0.052],
            [0.564, y + 0.018],
          ],
          0.195,
        );
      }
      patch(
        cherry,
        [
          [-0.048, -0.27],
          [0.021, -0.27],
          [0.041, -0.513],
          [0.002, -0.471],
          [-0.039, -0.524],
        ],
        0.169,
      );
      for (const y of [0.174, 0.061, -0.054, -0.169])
        rod(gold, [-0.044, y, 0.163], [0.045, y, 0.163], 0.011, 6);
    },
    -0.139,
    -1.245,
  );
  finish("Egg register • gilt binding and three entries");

  // The PC is a metatile interaction (004), not an object event.
  // Keep its front edge behind the row-two approach.
  at(10, 0, 1, () => {
    slab(deep, 0, 0.112, 0.016, 0.864, 0.216, 0.777, 0.102);
    slab(teal, 0, 0.475, 0.004, 0.87, 0.626, 0.731, 0.085);
    for (let i = 0; i < 2; i++) {
      panel(pine, 0, 0.345 + i * 0.277, 0.366, 0.733, 0.239, 0.066, 0.046);
      panel(mint, 0, 0.351 + i * 0.277, 0.403, 0.646, 0.187, 0.047, 0.034);
      panel(gold, 0, 0.379 + i * 0.277, 0.444, 0.217, 0.041, 0.047, 0.017);
    }
    slab(oak, 0, 0.803, 0.029, 0.965, 0.116, 0.869, 0.081);
    slab(honey, 0, 0.863, 0.024, 0.958, 0.031, 0.852, 0.074);
    slab(pine, 0, 1.042, -0.081, 0.669, 0.328, 0.438, 0.121);
    panel(0xe3c58c, 0, 1.49, -0.122, 0.764, 0.739, 0.504, 0.166);
    panel(milk, 0, 1.484, 0.06, 0.89, 0.788, 0.317, 0.173);
    panel(0x718997, 0, 1.529, 0.21, 0.764, 0.56, 0.092, 0.112);
    panel(ink, 0, 1.534, 0.248, 0.696, 0.487, 0.073, 0.102);
    rect(deep, 0, 1.534, 0.287, 0.609, 0.41, 0.071);
    rect(teal, 0, 1.629, 0.293, 0.565, 0.155, 0.047);
    for (let i = 0; i < 3; i++) rect(mint, 0.117, 1.597 - i * 0.055, 0.297, 0.184 - 0.032 * i, 0.021);
    for (const x of [0.112, 0.176]) rect(0xc1fff5, x, 1.391, 0.296, 0.046, 0.021);
    oval(mint, -0.137, 1.54, 0.301, 0.116);
    oval(deep, -0.137, 1.54, 0.305, 0.087);
    rect(mint, -0.137, 1.54, 0.308, 0.209, 0.023);
    oval(deep, -0.137, 1.54, 0.311, 0.048);
    oval(milk, -0.137, 1.54, 0.314, 0.031);
    rect(ink, -0.133, 1.174, 0.223, 0.245, 0.027);
    oval(teal, 0.263, 1.174, 0.224, 0.038);
    oval(mint, 0.263, 1.175, 0.23, 0.021);
    at(
      0,
      0.919,
      0.284,
      () => {
        slab(cream, 0, 0, 0, 0.827, 0.077, 0.387, 0.055);
        slab(0x68808d, 0, 0.042, 0, 0.731, 0.017, 0.301, 0.03);
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 8; j++) {
            const space = j >= 2 && j <= 5 && i === 2;
            if (!space || j === 2)
              slab(
                space ? sky : i === 2 && j === 7 ? salmon : milk,
                space ? 0 : (j - 3.5) * 0.086,
                0.063,
                (i - 1) * 0.091,
                space ? 0.324 : 0.071,
                0.042,
                0.076,
                0.012,
              );
          }
      },
      0,
      0.177,
    );
  });
  // Soft goods in a pigeonhole cabinet beside the terminal.
  panel(bark, 10.97, 0.888, 0.759, 0.854, 1.721, 0.223, 0.076);
  for (const x of [10.593, 11.353]) slab(oak, x, 0.926, 1.083, 0.087, 1.711, 0.711, 0.03);
  for (const y of [0.126, 0.62, 1.179, 1.771]) slab(maple, 10.972, y, 1.066, 0.827, 0.096, 0.726, 0.042);
  for (const [i, c] of [teal, mint, cream].entries()) {
    slab(c, 10.973, 0.751 + 0.133 * i, 1.137, 0.588, 0.143, 0.471, 0.067);
    rect(deep, 10.88 + i * 0.078, 0.749 + 0.133 * i, 1.375, 0.048, 0.087);
  }
  for (let i = 0; i < 4; i++) {
    const x = 10.726 + i * 0.149,
      h = 0.372 + vary(0.077);
    slab([salmon, blue, honey, teal][i], x, 1.218 + h / 2, 1.165, 0.137, h, 0.416, 0.035);
    for (const y of [1.293, 1.22 + h - 0.061]) rect(cream, x, y, 1.377, 0.084, 0.028);
  }
  slab(teal, 10.962, 0.376, 1.163, 0.632, 0.356, 0.462, 0.066);
  panel(cream, 10.962, 0.39, 1.403, 0.297, 0.14, 0.022, 0.038);
  paw(pine, 10.96, 0.385, 1.421, 0.068);
  pot(10.866, 1.823, 1.119, 0.198);
  rosette(10.866, 2.11, 1.111, 0.714);
  finish("Guest PC • storage and folded blankets");

  function clock(x, y, z) {
    at(
      x,
      y,
      z,
      () => {
        rod(bark, [0, 0, -0.147], [0, 0, 0], 0.427, 28);
        rod(gold, [0, 0, -0.019], [0, 0, 0.035], 0.382, 28);
        oval(milk, 0, 0, 0.039, 0.34, 0.34, 0, 32);
        for (let j = 0; j < 12; j++) {
          const a = (tau * j) / 12;
          oval(j % 3 ? maple : pine, 0.279 * cos(a), 0.279 * sin(a), 0.045, j % 3 ? 0.016 : 0.033);
        }
        stroke(
          pine,
          [
            [-0.121, 0.116],
            [0, 0],
            [0.159, 0.159],
          ],
          0.034,
          0.049,
        );
        oval(cherry, 0, 0, 0.054, 0.041);
      },
      0,
      -0.12,
    );
  }
  clock(10.331, 2.57, 0.824);
  // Nest badge and twin opal lamps stand high above the Lady's eyes.
  panel(bark, 2, 2.81, 1.18, 1.749, 0.849, 0.237, 0.367);
  panel(maple, 2, 2.817, 1.297, 1.675, 0.779, 0.103, 0.321);
  rect(pine, 2, 2.817, 1.353, 1.571, 0.699, 0.307);
  for (const x of [1.38, 2.62]) star(straw, x, 2.832, 1.366, 0.086);
  laurel(2, 2.843, 1.363, 0.415, mint);
  egg(lime, 2, 2.874, 1.379, 0.223);
  for (const x of [0.591, 3.45]) {
    // Recessed peacock-blue bays, with a fan of honeywood radiating
    // from the lamp bracket and a pair of curved shelf supports.
    panel(cedar, x, 2.126, 1.219, 1.312, 1.855, 0.113, 0.52);
    panel(honey, x, 2.122, 1.268, 1.205, 1.748, 0.053, 0.49);
    rect(deep, x, 2.117, 1.298, 1.126, 1.663, 0.457);
    for (let i = -3; i <= 3; i++)
      at(
        x,
        2.393,
        1.303,
        () => {
          const h = 0.476 + 0.039 * cos(i * 1.7);
          oval(teal, 0, h * 0.63, 0, 0.062, h * 0.38);
          oval(mint, 0, h * 0.76, 0.004, 0.028, 0.078);
        },
        0,
        0,
        i * 0.47,
      );
    for (const s of sides) {
      at(x + s * 0.389, 1.225, 1.19, () => {
        const depth = (u) => 0.197 * (1 - Math.sqrt(1 - u)) + 0.043;
        sheet(8, 1, (u, v) => [(0.5 - v) * 0.078, -0.25 * (1 - u), depth(u), oak, 0.7 + 0.39 * u]);
        for (const t of sides)
          sheet(8, 1, (u, v) => [t * 0.039, -0.25 * (1 - u), (t > 0 ? v : 1 - v) * depth(u), cedar]);
        sheet(1, 1, (u, v) => [(u - 0.5) * 0.078, -0.25, v * depth(0), bark]);
      });
    }
    slab(bark, x, 2.298, 1.337, 0.213, 0.723, 0.113, 0.041);
    rod(cedar, [x, 2.602, 1.337], [x, 2.772, 1.57], 0.043);
    turn(
      x,
      2.05,
      1.57,
      [
        [0, 0.057],
        [0.108, 0.063, oak],
        [0.149, 0.204, gold],
        [0.213, 0.221, straw],
        [0.365, 0.184, light(cream, 1.47)],
        [0.461, 0.142, light(milk, 1.51)],
        [0.512, 0.187, maple],
        [0.584, 0.093, cedar],
        [0.722, 0.036, gold],
      ],
      12,
    );
    // Fluted enamel shade with a rolled brass lip.
    const flare = (u, v) => {
      const a = tau * u,
        scallop = 0.5 - 0.5 * cos(8 * a);
      const r = 0.075 + (0.205 + 0.033 * scallop) * (1 - v) ** 1.55;
      return [x + r * sin(a), 2.509 + 0.137 * v - 0.041 * scallop * (1 - v), 1.57 + r * cos(a)];
    };
    sheet(40, 5, (u, v) => [...flare(u, v), mix(cherry, salmon, v), 0.92 - 0.2 * cos(8 * tau * u)]);
    sheet(40, 1, (u, v) => {
      const [a, b, c] = flare(u, 0);
      return [a, b - 0.032 * (1 - v), c, gold, 0.78 + 0.42 * v];
    });
    orb(honey, x, 2.057, 1.57, 0.088);
    slab(oak, x, 1.268, 1.292, 1.039, 0.105, 0.333, 0.051);
    if (x < 1) {
      for (let i = 0; i < 6; i++) {
        const a = x + (i - 2.5) * 0.137,
          h = 0.346 + vary(0.091);
        slab(pick([cherry, teal, honey, pine]), a, 1.321 + h / 2, 1.321, 0.127, h, 0.261, 0.034);
        rect(cream, a, 1.396, 1.456, 0.077, 0.028);
      }
    } else {
      pot(x, 1.321, 1.345, 0.152);
      rosette(x, 1.541, 1.345, 0.649);
    }
  }
  finish("Nest crest • reading lamps and clock");

  // Scalloped pantiles give the back cut a shallow green eave. Each
  // course overlaps the lower one. Vines follow the ends of the cornice.
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 21; i++) {
      const x = mid + (i - 10) * 0.58;
      const c = light([0x237569, 0x268675, 0x3c9277][j], 1 + vary(0.12));
      sheet(7, 3, (u, v) => {
        const arc = sin(PI * u),
          z = 1.222 - 0.565 * j - 0.638 * v + 0.116 * arc;
        return [
          x + (u - 0.5) * 0.581,
          3.521 + 0.087 * j + 0.064 * v + 0.104 * arc,
          z,
          c,
          0.73 + 0.22 * arc + 0.21 * v,
        ];
      });
      sheet(7, 1, (u, v) => {
        const arc = sin(PI * u);
        return [
          x + (u - 0.5) * 0.581,
          3.509 + 0.087 * j + v * (0.012 + 0.104 * arc),
          1.222 - 0.565 * j + 0.116 * arc,
          pine,
          0.6 + 0.48 * v,
        ];
      });
    }
  slab(pine, mid, 3.752, -0.407, 12.26, 0.224, 0.294, 0.073);
  slab(teal, mid, 3.845, -0.407, 12.292, 0.089, 0.222, 0.043);
  for (const x of [-0.198, 4.059, 9.486, 11.265]) {
    rosette(x, 3.563, 1.163, 1.086);
    rod(pine, [x, 3.583, 1.131], [x, 3.615, 1.446], 0.036, 6);
    for (let j = 0; j < 8; j++) {
      const y = 3.615 - j * 0.114,
        u = x + 0.084 * sin(j * 1.074),
        z = 1.413 + 0.033 * cos(j);
      if (j)
        rod(
          pine,
          [u, y, z],
          [x + 0.084 * sin((j - 1) * 1.074), y + 0.114, 1.413 + 0.033 * cos(j - 1)],
          0.018,
          5,
        );
      for (const s of sides)
        leaf(u, y, z, s * 1.163, 0.243 - 0.012 * j, -0.167, 0.101, pick([jade, lime, teal]), 0.058);
      if (j === 0 || j === 4) bloom(u, y + 0.064, z + 0.106, 0.123, j ? milk : salmon);
    }
  }
  finish("Green scalloped eave • flowering vines");

  // All three stool sprites are passable. Inset the counter cushion
  // in the carpet at 228, and push the two 230 seats under the table.
  function stool(x, z, c) {
    at(x, 0, z, () => {
      for (const s of sides)
        for (const t of sides) {
          rod(cedar, [s * 0.139, 0.016, t * 0.127], [s * 0.115, 0.345, t * 0.108], 0.034, 6);
        }
      turn(0, 0.326, 0, [
        [0, 0.188],
        [0.042, 0.227, oak],
        [0.081, 0.23, honey],
        [0.11, 0.224, c],
        [0.139, 0.211, c],
        [0.161, 0.141, c],
      ]);
      top(0, 0.491, 0, () => paw(cream, 0, 0, 0, 0.102));
    });
  }
  top(lady.x, 0.011, deskZ + 1, () => {
    oval(pine, 0, 0, 0, 0.423, 0.337, 0, 32);
    oval(straw, 0, 0, 0.003, 0.391, 0.302, 0, 32);
    oval(teal, 0, 0, 0.006, 0.366, 0.274, 0, 32);
    paw(cream, 0, 0, 0.009, 0.178);
  });
  stool(9.671, 6.032, teal);
  stool(11.038, 4.666, salmon);

  // The four solid 229/22a/231/232 cells support a child's railway.
  at(
    10.5,
    0,
    5.5,
    () => {
      for (const s of sides)
        for (const t of sides) {
          turn(
            0.613 * s,
            0,
            0.601 * t,
            [
              [0, 0.111],
              [0.05, 0.121, bark],
              [0.109, 0.11, honey],
              [0.157, 0.072, cedar],
              [0.367, 0.074, maple],
              [0.468, 0.13, oak],
              [0.536, 0.123, honey],
              [0.62, 0.109, cedar],
            ],
            10,
          );
        }
      slab(cedar, 0, 0.616, 0, 1.719, 0.13, 1.697, 0.212);
      slab(maple, 0, 0.705, 0, 1.929, 0.13, 1.881, 0.228);
      slab(honey, 0, 0.761, 0, 1.941, 0.051, 1.893, 0.222);
      top(0, 0.791, 0, () => {
        rect(oak, 0, 0, 0, 1.832, 1.757, 0.197);
        rect(0xb7dc68, 0, 0, 0.003, 1.782, 1.707, 0.19);
        hem(1.712, 1.636, 0.204, 0xfce07e, 0.03, 0.006);
        oval(0x52af70, 0, 0, 0.007, 0.752, 0.703, 0, 40);
        oval(0x8eca55, 0, 0, 0.011, 0.498, 0.437, 0, 32);
        for (let i = 0; i < 24; i++) {
          const a = (i * tau) / 24;
          at(0.626 * sin(a), 0.563 * cos(a), 0.014, () => rect(bark, 0, 0, 0, 0.058, 0.254), 0, 0, -a);
        }
        for (const q of sides) {
          const arc = seq(41, (i) => [
            (0.626 + 0.072 * q) * sin((i * tau) / 40),
            (0.563 + 0.072 * q) * cos((i * tau) / 40),
          ]);
          stroke(ink, arc, 0.036, 0.018);
          stroke(0xbeb9ab, arc, 0.014, 0.021);
        }
        oval(0x9cffff, 0.19, -0.102, 0.015, 0.197, 0.129, 0.32);
        oval(0x46bcd5, 0.19, -0.102, 0.019, 0.172, 0.106, 0.32);
        for (const s of sides) star(cream, s * 0.698, 0.682, 0.009, 0.084);
      });
      // Tiny pine grove and a cottage on the island.
      for (const [x, z, h] of [
        [-0.146, -0.193, 0.37],
        [0.046, -0.238, 0.237],
        [-0.327, 0.046, 0.263],
      ]) {
        turn(
          x,
          0.813,
          z,
          [
            [0, 0.026],
            [0.201 * h, 0.026, cedar],
            [0.223 * h, 0.332 * h, pine],
            [0.621 * h, 0.183 * h, teal],
            [0.623 * h, 0.235 * h, jade],
            [h, 0.011, lime],
          ],
          8,
        );
      }
      slab(cream, -0.073, 0.916, 0.062, 0.238, 0.214, 0.231, 0.021);
      patch(
        cream,
        [
          [-0.193, 1.01],
          [0.047, 1.01],
          [-0.073, 1.095],
        ],
        0.176,
      );
      panel(pine, -0.067, 0.882, 0.179, 0.061, 0.149, 0.019, 0.01);
      for (const s of sides)
        at(
          -0.073 + 0.071 * s,
          1.061,
          0.06,
          () => {
            slab(cherry, 0, 0, 0, 0.192, 0.048, 0.29, 0.013);
          },
          0,
          0,
          -s * 0.593,
        );
      // Locomotive and wagons, their axles radial to the wooden track.
      for (let j = 0; j < 3; j++) {
        const a = -0.287 + j * 0.663;
        at(
          0.626 * sin(a),
          0.822,
          0.563 * cos(a),
          () => {
            const c = [cherry, blue, teal][j];
            slab(c, 0, 0.079, 0, 0.343, 0.069, 0.193, 0.023);
            for (const t of sides)
              for (const s of sides) {
                rod(ink, [t * 0.103, 0.062, s * 0.072], [t * 0.103, 0.062, s * 0.119], 0.056, 9);
                rod(gold, [t * 0.103, 0.062, s * 0.118], [t * 0.103, 0.062, s * 0.125], 0.027, 8);
              }
            if (j === 0) {
              rod(cherry, [-0.176, 0.181, 0], [0.027, 0.181, 0], 0.083, 10);
              rod(gold, [-0.185, 0.181, 0], [-0.166, 0.181, 0], 0.064, 10);
              slab(gold, 0.086, 0.205, 0, 0.148, 0.217, 0.187, 0.022);
              rect(deep, 0.091, 0.237, 0.095, 0.083, 0.089, 0.019);
              slab(blue, 0.086, 0.329, 0, 0.195, 0.046, 0.23, 0.022);
              turn(
                -0.108,
                0.241,
                0,
                [
                  [0, 0.034],
                  [0.071, 0.032, ink],
                  [0.104, 0.055, ink],
                  [0.119, 0.056, gold],
                ],
                8,
              );
            } else {
              slab(c, 0, 0.14, 0, 0.296, 0.097, 0.184, 0.021);
              if (j === 1) for (const s of sides) orb(s > 0 ? salmon : gold, s * 0.067, 0.197, 0, 0.066);
              else slab(straw, 0.036, 0.229, 0, 0.124, 0.109, 0.139, 0.014);
            }
          },
          a,
        );
      }
    },
    -0.017,
  );
  finish("Railway table • tucked stools and inset cushion");

  // A low picket return on the 240/241 row, and its short 243 wing.
  // Leave a gap between the two toy groups so the green rug reads through.
  function fence(x, z, width, yaw, n) {
    at(
      x,
      0,
      z,
      () => {
        for (const y of [0.133, 0.369]) slab(cedar, 0, y, -0.016, width, 0.117, 0.109, 0.022);
        for (let i = 0; i < n; i++) {
          const u = width * ((i + 0.5) / n - 0.5),
            h = 0.536 + 0.042 * cos(i * PI);
          const c = i % 2 ? maple : honey;
          panel(c, u, h * 0.48, 0.064, 0.212, h, 0.091, 0.094);
          rect(cream, u, h - 0.089, 0.113, 0.086, 0.03, 0.014);
          oval(cedar, u, 0.136, 0.115, 0.021, 0.021, 0, 7);
          oval(cedar, u, 0.367, 0.115, 0.021, 0.021, 0, 7);
        }
      },
      yaw,
    );
  }
  fence(8.501, 8.169, 5.482, 0, 17);
  fence(5.687, 7.425, 1.479, -half, 5);
  for (const [x, z] of [
    [5.687, 6.63],
    [5.687, 8.162],
    [11.315, 8.162],
  ]) {
    slab(oak, x, 0.302, z, 0.214, 0.587, 0.208, 0.039);
    slab(honey, x, 0.562, z, 0.271, 0.088, 0.263, 0.038);
    turn(x, 0.603, z, [
      [0, 0.095],
      [0.078, 0.077, teal],
      [0.111, 0.113, pine],
    ]);
    orb(gold, x, 0.749, z, 0.104);
  }
  finish("Play corner • pickets and brass finials");

  // Wheeled wooden duck, with the cord coiled inside the play nook.
  at(
    6.121,
    0,
    7.033,
    () => {
      slab(cherry, 0, 0.183, 0, 0.758, 0.114, 0.471, 0.104);
      for (const s of sides)
        for (const t of sides) {
          rod(pine, [s * 0.22, 0.14, t * 0.18], [s * 0.22, 0.14, t * 0.275], 0.136, 12);
          rod(mint, [s * 0.22, 0.14, t * 0.272], [s * 0.22, 0.14, t * 0.288], 0.097, 12);
          rod(straw, [s * 0.22, 0.14, t * 0.283], [s * 0.22, 0.14, t * 0.301], 0.046, 10);
        }
      orb(gold, 0.016, 0.428, 0, 0.339, 0.248, 0.243, 13);
      at(0.298, 0.523, 0, () => orb(gold, 0, 0, 0, 0.163, 0.09, 0.118), 0, 0, 0.62);
      for (const s of sides) {
        orb(straw, 0.113, 0.446, s * 0.191, 0.19, 0.123, 0.064);
        orb(cream, 0.115, 0.463, s * 0.236, 0.109, 0.054, 0.028);
      }
      turn(-0.155, 0.557, 0, [
        [0, 0.138],
        [0.036, 0.158, cherry],
        [0.089, 0.148, salmon],
        [0.123, 0.126, cherry],
      ]);
      orb(gold, -0.173, 0.783, 0, 0.232, 0.222, 0.228, 14);
      orb(salmon, -0.398, 0.743, 0, 0.121, 0.054, 0.135);
      for (const s of sides) {
        orb(ink, -0.259, 0.82, s * 0.21, 0.032, 0.038, 0.023);
        orb(milk, -0.269, 0.837, s * 0.227, 0.01);
        orb(blush, -0.226, 0.752, s * 0.216, 0.047, 0.026, 0.014);
      }
    },
    1.109,
  );
  rod(cherry, [5.955, 0.18, 7.368], [5.956, 0.019, 7.528], 0.019);
  top(6.337, 0.017, 7.612, () => {
    stroke(
      cherry,
      [
        [-0.381, 0.084],
        [-0.296, 0.096],
        [-0.121, 0.042],
        [0.018, 0.095],
        [0.138, 0.081],
        [0.168, -0.028],
        [0.064, -0.105],
      ],
      0.03,
    );
    oval(gold, 0.064, -0.105, 0.004, 0.067);
  });
  // Painted counting rings and picture bricks occupy the low solid strip
  // south of the rug, within the fence rather than on the walkable hem.
  turn(10.893, 0.012, 7.798, [
    [0, 0.231],
    [0.105, 0.238, bark],
    [0.136, 0.221, honey],
    [0.144, 0.046, gold],
    [0.742, 0.047, oak],
  ]);
  for (let j = 0; j < 5; j++) {
    const r = 0.229 - 0.024 * j,
      c = [blue, teal, lime, gold, salmon][j];
    turn(
      10.893,
      0.154 + 0.112 * j,
      7.798,
      [
        [0, r - 0.03],
        [0.021, r, c],
        [0.079, r, c],
        [0.103, r - 0.026, [sky, mint, lime, straw, blush][j]],
      ],
      14,
    );
  }
  orb(cherry, 10.893, 0.747, 7.798, 0.084);
  for (const [x, z, j, c, a] of [
    [9.832, 7.821, 0, blue, 0.076],
    [10.213, 7.81, 0, cherry, -0.105],
    [10.044, 7.811, 1, gold, 0.059],
    [7.068, 7.788, 0, teal, 0.288],
    [7.444, 7.819, 0, salmon, -0.147],
  ]) {
    at(
      x,
      0.164 + j * 0.321,
      z,
      () => {
        slab(c, 0, 0, 0, 0.316, 0.319, 0.318, 0.041);
        top(0, 0.164, 0, () => star(milk, 0, 0, 0, 0.104));
        paw(cream, 0, 0, 0.163, 0.094);
      },
      a,
    );
  }
  finish("Pull-along, stacking rings and painted bricks");
}
