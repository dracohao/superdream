// Route 119 • Weather Institute. Distances are cartridge tiles, +Z faces the lobby.
export const indoor = true;
export const name = "Weather Institute 1F";
// Aqua pair, the two institute workers and the wandering boy. The field
// renderer resolves their live graphics and handles the story flags.
export const actors = { 1: 2, 2: 4, 3: 8, 4: 8, 5: 3 };

const { sin, cos, PI, min, max, abs, hypot, exp } = Math;
const tau = 2 * PI,
  half = PI / 2,
  sides = [-1, 1];
const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const navy = 0x192f48,
  ink = 0x122637,
  blue = 0x205270,
  ocean = 0x176474;
const teal = 0x0e8281,
  jade = 0x32b39a,
  mint = 0x8de8cc,
  frost = 0xbdfff3;
const iron = 0x52687b,
  alloy = 0x94b5bc,
  pearl = 0xd3e6da,
  chalk = 0xfff9de;
const maple = 0xdf8841,
  honey = 0xffbe63,
  oak = 0xa25932,
  bark = 0x62353a;
const bronze = 0xb36a35,
  brass = 0xf3ac41,
  lemon = 0xffe394,
  ivory = 0xffe2ae;
const poppy = 0xe54332,
  coral = 0xff7746,
  wine = 0x9b3441,
  sky = 0x46d7ed;
const leaf = 0x4cae56,
  lime = 0xa5d943,
  pine = 0x20785a;

export default function institute({ T, root, map, random }) {
  const mix = (a, b, f) => new T.Color(a).lerp(new T.Color(b), f);
  const pick = (a) => a[Math.floor(random() * a.length)];
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 });
  const v = new T.Vector3(),
    color = new T.Color();
  let p, n, rgb, indices;

  // Batch by furnishing so the compiler can cull the wings independently.
  function piece(name, x, z, draw) {
    p = [];
    n = [];
    rgb = [];
    indices = [];
    draw();
    const g = new T.BufferGeometry();
    for (const [key, a] of [
      ["position", p],
      ["normal", n],
      ["color", rgb],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
    g.setIndex(indices);
    const m = new T.Mesh(g, material);
    m.name = name;
    m.position.set(x, 0, z);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
  }
  function pose(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, scale = 1) {
    const first = p.length;
    draw();
    const q = new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    for (let j = first; j < p.length; j += 3) {
      v.fromArray(p, j).multiplyScalar(scale).applyQuaternion(q);
      p[j] = v.x + x;
      p[j + 1] = v.y + y;
      p[j + 2] = v.z + z;
      v.fromArray(n, j).applyQuaternion(q).toArray(n, j);
    }
  }
  const flat = (x, y, z, draw, yaw = 0) => pose(x, y, z, draw, yaw, -half);
  function vertex(x, y, z, c, nx, ny, nz, k = 1) {
    const id = p.length / 3;
    p.push(x, y, z);
    v.set(nx, ny, nz).normalize().toArray(n, n.length);
    color.set(c);
    rgb.push(color.r * k, color.g * k, color.b * (0.13 + 0.87 * k));
    return id;
  }
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  function join(a, b, loop = true) {
    for (let i = 0; i < a.length - (loop ? 0 : 1); i++) {
      const j = (i + 1) % a.length;
      quad(a[i], a[j], b[j], b[i]);
    }
  }
  function fan(a, mid, reverse = false) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      indices.push(mid, a[reverse ? j : i], a[reverse ? i : j]);
    }
  }
  // Soft edged housings. The two return bands catch warm light above a cool foot.
  function slab(c, x, y, z, w, h, d, radius = 0.047, bevel = 0.024) {
    const r = min(radius, 0.43 * w, 0.43 * d),
      b = min(bevel, h * 0.41, r * 0.69);
    const steps = r > 0.22 ? 5 : r > 0.065 ? 3 : 1;
    function rim(dy, t, up, k) {
      const row = [];
      for (let i = 0; i < 4; i++)
        for (let j = 0; j <= steps; j++) {
          const a = (i + j / steps) * half,
            u = sin(a),
            f = cos(a);
          row.push(
            vertex(
              x + (i < 2 ? 1 : -1) * (w / 2 - r) + (r - t) * u,
              y + dy,
              z + (i === 0 || i === 3 ? 1 : -1) * (d / 2 - r) + (r - t) * f,
              c,
              up ? 0 : u,
              up,
              up ? 0 : f,
              k,
            ),
          );
        }
      return row;
    }
    const foot = rim(-h / 2, b, -1, 0.56),
      low = rim(-h / 2 + b, 0, 0, 0.73);
    const lip = rim(h / 2 - b, 0, 0, 1),
      top = rim(h / 2, b, 1, 1.12);
    join(foot, low);
    join(low, lip);
    join(lip, top);
    fan(foot, vertex(x, y - h / 2, z, c, 0, -1, 0, 0.57), true);
    fan(top, vertex(x, y + h / 2, z, c, 0, 1, 0), false);
  }
  const panel = (c, x, y, z, w, h, d, r) => pose(x, y, z, () => slab(c, 0, 0, 0, w, d, h, r), 0, half);

  // Each ring gives elevation, radius, glaze and light. The profile follows
  // the surface continuously around turned ceramics, glass lips and tubing.
  function turn(x, y, z, rings, count = 16) {
    let last;
    for (const [i, [h, r, c, k = 1]] of rings.entries()) {
      const [a, u] = rings[max(0, i - 1)],
        [b, f] = rings[min(rings.length - 1, i + 1)];
      const edge = [];
      const row = list(count, (j) => {
        const dx = sin((tau * j) / count),
          dz = cos((tau * j) / count);
        const X = x + r * dx,
          Z = z + r * dz;
        if (!i || i === rings.length - 1) edge.push(vertex(X, y + h, Z, c, 0, i ? 1 : -1, 0, k));
        const gleam =
          c === alloy || c === brass || c === sky ? 0.33 * max(0, cos((3 * tau * j) / count - 0.7)) ** 6 : 0;
        return vertex(X, y + h, Z, c, dx * (b - a), u - f, dz * (b - a), k + gleam);
      });
      if (last) join(last, row);
      if (edge.length) fan(edge, vertex(x, y + h, z, c, 0, i ? 1 : -1, 0, k), !i);
      last = row;
    }
  }
  const drum = (c, x, y, z, r, h, count = 12) =>
    turn(
      x,
      y,
      z,
      [
        [-h / 2, r, c, 0.72],
        [h / 2, r, c, 1.06],
      ],
      count,
    );
  function oval(c, x, y, z, w, h = w, d = w, steps = 10) {
    const rows = max(4, Math.ceil(steps * 0.55));
    let prev;
    for (let i = 1; i < rows; i++) {
      const a = (PI * i) / rows - half,
        t = sin(a);
      const row = list(steps, (j) => {
        const u = sin((tau * j) / steps) * cos(a),
          f = cos((tau * j) / steps) * cos(a);
        return vertex(x + w * u, y + h * t, z + d * f, c, u / w, t / h, f / d, 0.93 + 0.29 * t + 0.1 * u);
      });
      if (prev) join(prev, row);
      else fan(row, vertex(x, y - h, z, c, 0, -1, 0, 0.54), true);
      prev = row;
    }
    fan(prev, vertex(x, y + h, z, c, 0, 1, 0, 1.2));
  }
  function tube(c, r, path, sides = 6) {
    // Parallel-transport a circular section around each bend.
    let prev, normal;
    const pts = path.map((a) => new T.Vector3(...a));
    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i],
        axis = pts[min(i + 1, pts.length - 1)]
          .clone()
          .sub(pts[max(i - 1, 0)])
          .normalize();
      normal ??= abs(axis.y) > 0.88 ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0);
      const lateral = new T.Vector3().crossVectors(axis, normal).normalize();
      normal = new T.Vector3().crossVectors(lateral, axis);
      const row = list(sides, (j) => {
        const a = (tau * j) / sides;
        const dir = normal.clone().multiplyScalar(cos(a)).addScaledVector(lateral, sin(a));
        // Carry a cold skylight and a narrow warm return around the duct elbow.
        const finish = typeof c === "function" ? c(dir) : c;
        return vertex(
          pt.x + r * dir.x,
          pt.y + r * dir.y,
          pt.z + r * dir.z,
          finish,
          dir.x,
          dir.y,
          dir.z,
          0.94 + 0.22 * cos(a),
        );
      });
      if (prev) join(prev, row);
      prev = row;
    }
  }
  // Small reliefs in the local XY plane. Use flat() to set them into a floor.
  function shape(c, path, z = 0) {
    const pts = path.map(([x, y]) => new T.Vector2(x, y));
    const row = path.map(([x, y], i) => vertex(x, y, z, Array.isArray(c) ? c[i] : c, 0, 0, 1));
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(pts, [])) indices.push(row[a], row[b], row[d]);
  }
  const rect = (c, x, y, z, w, h) =>
    shape(
      c,
      [
        [x - w / 2, y - h / 2],
        [x + w / 2, y - h / 2],
        [x + w / 2, y + h / 2],
        [x - w / 2, y + h / 2],
      ],
      z,
    );
  function arc(c, x, y, z, r, width = r, start = 0, end = tau, count = 24) {
    let prev;
    const mid = width >= r && vertex(x, y, z, c, 0, 0, 1);
    for (let i = 0; i <= count; i++) {
      const a = start + ((end - start) * i) / count,
        u = cos(a),
        f = sin(a);
      const outer = vertex(x + u * r, y + f * r, z, c, 0, 0, 1);
      if (width >= r) {
        if (i) indices.push(mid, prev, outer);
        prev = outer;
      } else {
        const inner = vertex(x + u * (r - width), y + f * (r - width), z, c, 0, 0, 1);
        if (i) quad(prev[0], outer, inner, prev[1]);
        prev = [outer, inner];
      }
    }
  }
  const dot = (c, x, y, z, r) => arc(c, x, y, z, r, r, 0, tau, r < 0.08 ? 9 : 24);
  function line(c, points, z, w) {
    let prev;
    for (const [i, [x, y]] of points.entries()) {
      const [a, b] = points[max(0, i - 1)],
        [u, f] = points[min(points.length - 1, i + 1)];
      const k = (w * 0.5) / hypot(u - a, f - b);
      const row = sides.map((s) => vertex(x + s * (b - f) * k, y + s * (u - a) * k, z, c, 0, 0, 1));
      if (i) quad(prev[0], row[0], row[1], prev[1]);
      prev = row;
    }
  }
  function sun(x, y, z, r) {
    for (let i = 0; i < 12; i++)
      pose(
        x,
        y,
        z,
        () => {
          shape(
            [brass, lemon, honey],
            [
              [-0.12 * r, 1.14 * r],
              [0.12 * r, 1.14 * r],
              [0, (i % 2 ? 1.49 : 1.74) * r],
            ],
          );
        },
        0,
        0,
        (i * tau) / 12,
      );
    oval(honey, x, y, z, r, r, r * 0.46, 16);
    arc(lemon, x, y, z + r * 0.36, 0.72 * r, 0.09 * r, 0.48, 2.62, 12);
  }
  function cloud(c, x, y, z, r) {
    for (const [u, f, s] of [
      [-0.51, 0.02, 0.37],
      [-0.18, 0.2, 0.46],
      [0.27, 0.12, 0.37],
      [0.58, 0, 0.28],
      [0.02, -0.07, 0.43],
    ])
      oval(c, x + u * r, y + f * r, z + (u === 0.02 ? 0.12 : 0) * r, 1.13 * s * r, s * r, 0.8 * s * r);
  }
  function crest(x, y, z, r) {
    pose(
      x,
      y,
      z,
      () => {
        sun(0.19, 0.1, 0, 0.39);
        cloud(chalk, -0.12, -0.17, 0.13, 0.65);
        for (let i = 0; i < 2; i++)
          line(
            i ? mint : frost,
            [
              [-0.31, -0.48],
              [0.32 - i * 0.14, -0.48],
              [0.45 - i * 0.14, -0.4],
            ],
            0.17,
            0.046,
          );
      },
      0,
      0,
      0,
      r,
    );
  }

  // One continuous pour of coloured terrazzo. Bake the cool contact shadow
  // from the actual collision footprint, then wash in pools of window light.
  const W = map.width,
    D = map.height;
  const sq = (x) => x * x;
  const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b);
  function floorColor(x, z) {
    let distance = min(x + 0.5, W - 0.5 - x, z + 0.5, D - 0.5 - z);
    const X = Math.round(x),
      Z = Math.round(z);
    for (let i = X - 1; i <= X + 1; i++)
      for (let j = Z - 1; j <= Z + 1; j++)
        if (map.solid(i, j))
          distance = min(distance, hypot(max(0, abs(i - x) - 0.42), max(0, abs(j - z) - 0.42)));
    const lab = smooth(x, 6.75, 7.6) * (1 - smooth(z, 7.5, 9));
    const tint = mix(0xeec28b, 0x98cfca, lab);
    const shafts = 0.13 * sin(x * 1.48 + z * 1.12) + 0.09 * cos(z * 3.61 + x * 3.95);
    const light =
      exp(-sq((z - 11.1) * 0.86)) * exp(-sq((x - 14) * 0.27)) +
      exp(-sq((x + 0.71 * z - 7) * 0.55) - sq((z - 3) * 0.34)) +
      exp(-sq((x - 1.35) * 0.7) - sq((z - 4) * 0.48));
    tint.lerp(new T.Color(0xffefb7), light * (0.4 + shafts));
    const k = smooth(distance, 0.02, 0.84);
    tint.lerp(new T.Color(0x446380), 0.51 * (1 - k));
    const grain = 0.024 * sin(x * 19 + z * 13) * cos(z * 26 - x * 2) + 0.023 * sin(z * 4 - x * 3);
    return tint.multiplyScalar(0.94 + light * 0.11 + grain + 0.027 * cos(3 * x + z));
  }
  piece("Lacquered cutaway", 9.5, 6, () => {
    slab(navy, 0, -0.37, 0, 20.26, 0.46, 13.26, 0.27, 0.09);
    slab(brass, 0, -0.206, 0, 20.32, 0.055, 13.32, 0.26);
    slab(ocean, 0, -0.116, 0, 20.39, 0.143, 13.39, 0.25);
    slab(oak, 0, -0.057, 0, 20.19, 0.071, 13.19, 0.13);
    for (const s of sides) {
      slab(bark, s * 10.09, 0.081, 0, 0.2, 0.245, 12.95);
      slab(maple, s * 10.09, 0.22, 0, 0.22, 0.078, 12.99);
      slab(lemon, s * 10.09, 0.259, 0, 0.045, 0.014, 12.95);
      slab(oak, 5.55 * s, 0.045, 6.52, 9, 0.13, 0.16);
      slab(honey, 5.55 * s, 0.118, 6.52, 9, 0.035, 0.17);
    }
  });
  for (let x0 = 0; x0 < W; x0 += 5)
    for (let z0 = 0; z0 < D; z0 += 5) {
      piece("Sunlit terrazzo", x0 - 0.5, z0 - 0.5, () => {
        let prev;
        for (let j = 0; j <= 5 * min(5, D - z0); j++) {
          const row = list(5 * min(5, W - x0) + 1, (i) => {
            const x = i / 5,
              z = j / 5;
            return vertex(x, -0.009, z, floorColor(x + x0 - 0.5, z + z0 - 0.5), 0, 1, 0);
          });
          if (prev) join(row, prev, false);
          prev = row;
        }
      });
    }
  function compass(r, c, light) {
    arc(c, 0, 0, 0, r, 0.034, 0, tau, 56);
    arc(light, 0, 0, 0.002, r - 0.065, 0.019, 0, tau, 56);
    for (let i = 0; i < 16; i++)
      pose(
        0,
        0,
        0.003,
        () => {
          if (i % 2) rect(c, 0, 0.84 * r, 0, 0.025, 0.076);
          else {
            const t = i % 4 ? 0.5 : 0.82;
            shape(c, [
              [-0.106 * r, 0.17 * r],
              [0, 0.17 * r],
              [0, t * r],
            ]);
            shape(light, [
              [0, 0.17 * r],
              [0.106 * r, 0.17 * r],
              [0, t * r],
            ]);
          }
        },
        0,
        0,
        (i * tau) / 16,
      );
    dot(c, 0, 0, 0.006, 0.21 * r);
    dot(light, 0, 0, 0.009, 0.135 * r);
  }
  piece("Compass and pressure contours", 0, 0, () => {
    flat(5, -0.005, 7.48, () => compass(1.15, 0xba7952, 0xffdf97));
    flat(16.64, -0.005, 11.18, () => compass(1.02, 0xcd905c, 0xffe7ab));
    // Sweeping inlays wrap the corners. No painted paths through furniture.
    for (const x of [11.5, 16.5])
      flat(x, -0.005, 5, () => {
        for (const [r, w, c] of [
          [1.9, 0.035, 0x599d9d],
          [1.99, 0.022, 0xdef5d8],
        ]) {
          for (const f of [0, PI]) arc(c, 0, 0, 0, r, w, f + 0.42, f + PI - 0.42, 32);
        }
        for (const s of sides) {
          // The green seats are passable metatiles, including Grunt 4's start.
          dot(ocean, s * 1.42, 0, 0.002, 0.39);
          dot(0x5eaa75, s * 1.42, 0, 0.005, 0.353);
          arc(0xb4e480, s * 1.42, 0, 0.008, 0.305, 0.024);
        }
      });
    for (let i = 0; i < 3; i++)
      flat(0, -0.004, 0, () => {
        line(
          i === 1 ? 0xffdf9f : 0xd4975f,
          list(47, (j) => {
            const x = j * 0.13 - 0.45;
            return [x, -11.61 - i * 0.173 + 0.42 * cos(1.04 * x + 0.25 * i) + 0.61 * exp(-sq(x - 1.72))];
          }),
          0,
          0.025,
        );
      });
    for (const s of sides)
      for (const dx of [1.23, 1.33])
        slab(dx === 1.23 ? ivory : maple, 5 + s * dx, -0.004, 5.96, 0.041, 0.009, 8.6);
  });

  // Glazed pots and arching, folded leaves, each with a lighter crease.
  function plant(x, y, z, size = 1, flowers = false) {
    pose(
      x,
      y,
      z,
      () => {
        turn(0, 0, 0, [
          [0, 0.22, bark],
          [0.06, 0.26, bronze],
          [0.11, 0.25, ivory],
          [0.34, 0.321, chalk],
          [0.36, 0.343, teal],
          [0.411, 0.345, jade],
          [0.438, 0.31, lemon],
          [0.44, 0.265, bark],
        ]);
        for (let i = 0; i < 18; i++) {
          const a = i * 2.4 + random() * 0.43,
            r = 0.51 - 0.017 * i + 0.1 * random(),
            h = 0.34 + 0.042 * i + 0.17 * random();
          const width = 0.09 + random() * 0.061,
            c = pick(i < 7 ? [pine, teal, leaf] : [leaf, lime, 0x72c43a]);
          let last;
          for (let j = 0; j <= 6; j++) {
            const t = j / 6,
              u = 0.06 + r * t,
              f = t * h + r * sin(t * PI) * 0.67;
            const w = width * (0.064 + sin(t * PI) ** 0.75);
            const slope = h + r * 0.67 * PI * cos(t * PI),
              fold = hypot(slope, r) * 0.58;
            const row = [-1, 0, 1].map((s) =>
              vertex(
                sin(a) * u + cos(a) * w * s,
                0.402 + f - 0.041 * abs(s) * sin(t * PI),
                cos(a) * u - sin(a) * w * s,
                c,
                -sin(a) * slope + cos(a) * s * fold,
                r,
                -cos(a) * slope - sin(a) * s * fold,
                (0.5 + 0.83 * t) * (s === 0 ? 1.21 : 0.93),
              ),
            );
            if (last) join(row, last, false);
            last = row;
          }
        }
        if (flowers)
          for (let j = 0; j < 3; j++) {
            const a = j * 2.1,
              X = 0.28 * sin(a),
              Z = 0.27 * cos(a),
              Y = 1 + 0.081 * j;
            tube(pine, 0.016, [
              [0, 0.47, 0],
              [X, Y, Z],
            ]);
            for (let i = 0; i < 5; i++)
              oval(
                j === 1 ? lemon : coral,
                X + 0.063 * sin((i * tau) / 5),
                Y,
                Z + 0.063 * cos((i * tau) / 5),
                0.06,
                0.043,
                0.057,
                6,
              );
            oval(brass, X, Y + 0.033, Z, 0.047, 0.041, 0.047, 7);
          }
      },
      0,
      0,
      0,
      size,
    );
  }
  function sconce(x, y, z) {
    panel(bronze, x, y, z, 0.22, 0.48, 0.13);
    drum(brass, x, y + 0.21, z + 0.085, 0.157, 0.084);
    turn(x, y, z + 0.085, [
      [-0.2, 0.113, bronze],
      [-0.17, 0.13, honey],
      [-0.11, 0.142, lemon, 1.39],
      [0.12, 0.144, chalk, 1.7],
      [0.17, 0.122, lemon],
    ]);
    drum(brass, x, y - 0.202, z + 0.085, 0.14, 0.07);
  }
  function wall(x, z, w, h, d) {
    slab(ocean, x, h * 0.5, z - d / 2, w, h, d, 0.083);
    panel(ivory, x, h * 0.51, z - 0.025, w - 0.12, h * 0.88, 0.09, 0.12);
    slab(teal, x, h * 0.131, z, w - 0.045, h * 0.254, 0.137);
    slab(maple, x, h * 0.257, z + 0.041, w, 0.077, 0.16);
    slab(brass, x, h * 0.27 + 0.029, z + 0.066, w, 0.028, 0.121);
    slab(oak, x, 0.087, z + 0.03, w, 0.174, 0.19);
    slab(brass, x, h - 0.086, z - d / 2, w + 0.012, 0.075, d + 0.076);
    slab(blue, x, h, z - d / 2, w + 0.055, 0.144, d + 0.124, 0.07);
    slab(teal, x, h + 0.074, z - d / 2, w - 0.06, 0.054, d + 0.036, 0.067);
    slab(jade, x, h + 0.108, z - 0.018, w - 0.18, 0.027, 0.044);
    slab(ocean, x, h + 0.111, z - d + 0.058, w - 0.18, 0.027, 0.071);
    const bays = Math.max(1, Math.round(w / 4));
    for (let i = 0; i <= bays; i++) {
      const X = x + (i / bays - 0.5) * (w - 0.413);
      slab(blue, X, h + 0.098, z - d / 2, 0.154, 0.058, d + 0.099);
      for (const s of sides) drum(brass, X, h + 0.137, z - d / 2 + s * d * 0.316, 0.04, 0.028, 8);
    }
  }
  piece("North gallery", 0, 0, () => {
    wall(7.5, 0.406, 16, 3.04, 0.863);
    wall(18.99, 0.406, 1.01, 3.04, 0.863);
    for (const x of [3, 7, 12.12, 15.19, 18.93]) sconce(x, 2.17, 0.483);
    for (const [x, w] of [
      [0.5, 1.97],
      [5, 4.89],
      [9.99, 4.99],
      [15, 0.967],
      [19, 0.962],
    ]) {
      slab(ocean, x, 0.436, 0.857, w, 0.872, 1.063, 0.084);
      slab(honey, x, 0.912, 0.864, w, 0.098, 1.098, 0.055);
    }
    slab(ocean, 9.506, 1.844, 0.902, 3.837, 2.109, 0.974);
    plant(15, 0.958, 1.04, 0.77);
  });
  // Two rows of solid cells divide the lab and lobby. Step the partition
  // down on its north side so a player at z=7 stays above the cut line.
  for (const [x, w] of [
    [1.5, 4],
    [13.5, 12],
  ])
    piece("Lobby half wall", x, 8.58, () => {
      wall(0, 0, w, 1.53, 0.385);
      slab(ocean, 0, 0.252, -0.719, w, 0.506, 0.695);
      slab(maple, 0, 0.518, -0.719, w, 0.073, 0.696);
      for (const dz of [-0.89, -0.704, -0.52]) {
        slab(dz === -0.704 ? teal : brass, 0, 0.581, dz, w - 0.12, 0.108, 0.16, 0.06);
      }
    });
  for (const x of [3, 7])
    piece("Gallery screen", x, 0, () => {
      slab(ocean, 0, 0.354, 8.08, 0.714, 0.718, 1.124, 0.097);
      slab(maple, 0, 0.748, 8.08, 0.758, 0.079, 1.15, 0.103);
      slab(honey, 0, 0.795, 8.08, 0.274, 0.035, 1.116);
      slab(ocean, 0, 0.398, 3.4, 0.682, 0.8, 4.24, 0.13);
      slab(maple, 0, 0.816, 3.4, 0.74, 0.098, 4.25, 0.108);
      slab(honey, 0, 0.88, 3.4, 0.277, 0.038, 4.21);
      for (const z of [1.66, 5.07, 9.05]) {
        const h = z < 2 ? 2.64 : z < 6 ? 1.61 : 1.36;
        slab(ocean, 0, h * 0.5, z, 0.806, h, 0.814, 0.155);
        panel(teal, 0, h * 0.5, z + 0.396, 0.619, h - 0.26, 0.069, 0.11);
        for (const s of sides) slab(jade, 0.331 * s, h * 0.48, z + 0.342, 0.058, h * 0.82, 0.087);
        slab(brass, 0, h - 0.106, z, 0.862, 0.093, 0.864, 0.124);
        slab(blue, 0, h, z, 0.897, 0.172, 0.881, 0.154);
        slab(maple, 0, h + 0.082, z, 0.741, 0.049, 0.742, 0.14);
        if (z > 2) plant(0, h + 0.103, z, 0.64, z > 7);
      }
      for (let j = 0; j < 5; j++) {
        const z = 2.19 + j * 0.53;
        slab(jade, 0, 1.19, z, 0.16, 0.658, 0.09);
        slab(brass, 0, 1.2, z, 0.185, 0.082, 0.115);
      }
      slab(ocean, 0, 1.535, 3.36, 0.304, 0.136, 3.2);
      slab(honey, 0, 1.605, 3.36, 0.276, 0.055, 3.18);
    });
  for (const [x, z] of [
    [1, 7],
    [19, 7],
    [19, 2],
    [8, 12],
    [11, 12],
  ]) {
    piece("Rain lilies", x, z, () =>
      plant(0, 0, z === 7 ? 0.075 : 0, z === 12 ? 0.78 : z === 7 ? 0.73 : 1.06, z !== 7),
    );
  }

  function dial(x, y, z, r, angle) {
    dot(ink, x, y, z, r);
    arc(brass, x, y, z + 0.005, 0.986 * r, 0.104 * r);
    dot(chalk, x, y, z + 0.009, r * 0.805);
    for (let i = 0; i < 9; i++) {
      const a = -0.55 + i * 0.53;
      line(
        i < 2 ? poppy : blue,
        [
          [x + 0.52 * r * cos(a), y + 0.52 * r * sin(a)],
          [x + 0.706 * r * cos(a), y + 0.706 * r * sin(a)],
        ],
        z + 0.013,
        r * 0.075,
      );
    }
    line(
      wine,
      [
        [x, y],
        [x + 0.67 * r * cos(angle), y + 0.67 * r * sin(angle)],
      ],
      z + 0.017,
      r * 0.103,
    );
    dot(ocean, x, y, z + 0.02, r * 0.13);
  }
  function scope(x, y, z, w, h, c, phase) {
    panel(navy, x, y, z, w, h, 0.065, 0.056);
    rect(ink, x, y, z + 0.036, w * 0.905, h * 0.78);
    line(
      c,
      list(23, (i) => {
        const f = i / 22;
        return [
          x + (f - 0.5) * w * 0.83,
          y + h * (0.116 * sin(f * 10 + phase) + 0.093 * cos(f * 21 + phase) + 0.056 * f),
        ];
      }),
      z + 0.043,
      0.023,
    );
    for (let j = 0; j < 3; j++)
      rect(j ? teal : c, x - w * 0.32 + j * 0.065, y - h * 0.29, z + 0.048, 0.042, 0.022);
  }
  function vials(x, y, z, count) {
    const w = 0.137 * count + 0.081;
    slab(oak, x, y + 0.03, z, w, 0.061, 0.23);
    for (const s of sides) slab(bronze, x + s * (w / 2 - 0.035), y + 0.136, z, 0.042, 0.222, 0.185);
    slab(honey, x, y + 0.213, z, w, 0.044, 0.21);
    for (let j = 0; j < count; j++) {
      const X = x + (j - (count - 1) * 0.5) * 0.137,
        h = 0.36 + 0.035 * (j % 3);
      const c = [sky, coral, lime, 0x9980e9, brass][j % 5],
        t = h * (0.61 + 0.19 * random());
      turn(
        X,
        y,
        z,
        [
          [0.06, 0.025, teal],
          [0.106, 0.049, c, 0.89],
          [t, 0.049, c, 1.34],
          [t + 0.014, 0.05, frost],
          [h, 0.05, alloy],
          [h + 0.009, 0.061, frost],
          [h + 0.046, 0.061, c],
        ],
        9,
      );
      rect(frost, X - 0.017, y + h - 0.081, z + 0.05, 0.014, 0.112);
    }
  }
  function flask(x, y, z, r, c) {
    turn(
      x,
      y,
      z,
      [
        [0, r * 0.68, blue],
        [0.04, r, c],
        [r * 0.78, r * 0.93, c, 1.22],
        [r * 1.07, r * 0.74, c, 1.48],
        [r * 1.17, r * 0.68, frost],
        [r * 1.79, r * 0.31, alloy],
        [r * 2.27, r * 0.31, pearl],
        [r * 2.3, r * 0.43, chalk],
        [r * 2.48, r * 0.43, mint],
        [r * 2.51, r * 0.24, ocean],
      ],
      12,
    );
    oval(chalk, x - 0.35 * r, y + r * 0.92, z + r * 0.793, r * 0.132, 0.24 * r, 0.108 * r, 7);
  }

  // Tilted pressure vessels. The metal rings, suspended condensate and
  // specular crescents leave the experiment visible in the opaque field pass.
  function chamber(wet) {
    const accent = wet ? sky : brass,
      halo = wet ? frost : lemon;
    const trim = wet ? teal : coral;
    pose(
      0,
      1.517,
      -0.082,
      () => {
        pose(
          0,
          0,
          0,
          () =>
            turn(
              0,
              0,
              0,
              [
                [-0.49, 0.49, ink],
                [-0.43, 0.68, iron],
                [-0.34, 0.797, teal],
                [-0.27, 0.81, navy],
                [-0.265, 0.853, brass],
                [-0.205, 0.867, lemon],
                [-0.189, 0.851, bronze],
                [-0.147, 0.83, ocean],
                [-0.079, 0.831, jade],
                [0.008, 0.877, alloy],
                [0.058, 0.869, pearl],
                [0.099, 0.809, iron],
                [0.092, 0.737, navy],
                [0.066, 0.722, ink],
                [0.06, 0.707, trim],
                [0.057, 0.675, accent, 1.48],
                [0.038, 0.656, halo],
                [0.011, 0.634, teal],
              ],
              40,
            ),
          0,
          half,
        );
        const rim = list(41, (j) => {
          const a = (tau * j) / 40,
            t = (1 + sin(a)) * 0.5;
          return vertex(
            0.639 * cos(a),
            0.639 * sin(a),
            0.023,
            wet ? mix(0x24bfd4, 0x303573, t) : mix(0xff8041, 0x39b9ce, t),
            0,
            0,
            1,
          );
        });
        const mid = vertex(0, 0, 0.023, wet ? blue : 0xffcf5c, 0, 0, 1);
        for (let i = 0; i < 40; i++) indices.push(mid, rim[i], rim[i + 1]);
        for (let j = 0; j < 12; j++) {
          const a = (j * tau) / 12,
            dx = 0.787 * cos(a),
            dy = 0.787 * sin(a);
          dot(ink, dx, dy, 0.1, 0.042);
          dot(j % 3 ? brass : halo, dx, dy, 0.107, 0.029);
          arc(j % 3 ? navy : trim, 0, 0, 0.102, 0.798, 0.029, a + 0.105, a + 0.39, 5);
        }
        if (wet) {
          arc(sky, 0, 0, 0.061, 0.54, 0.01, 0.41, 1.63);
          for (let i = 0; i < 9; i++) {
            const u = 0.39 * sin(i * 2.4),
              t = -0.14 - (i % 3) * 0.106;
            const a = u + (u < 0 ? -0.06 : 0.06);
            line(
              i % 2 ? sky : frost,
              [
                [a, t],
                [a - 0.038, t - 0.085],
              ],
              0.162,
              0.028,
            );
          }
          cloud(0x7999cc, 0.05, 0.2, 0.144, 0.56);
          cloud(0xc7e8f5, -0.18, 0.087, 0.237, 0.406);
          shape(
            [lemon, brass, lemon, chalk, lemon, chalk],
            [
              [0.08, 0.07],
              [-0.112, -0.212],
              [0.04, -0.19],
              [-0.093, -0.489],
              [0.254, -0.097],
              [0.114, -0.111],
            ],
            0.337,
          );
        } else {
          sun(0.065, 0.101, 0.185, 0.292);
          cloud(chalk, -0.192, -0.161, 0.251, 0.408);
          cloud(ivory, 0.275, -0.19, 0.129, 0.291);
          for (let i = 0; i < 2; i++)
            line(
              lemon,
              list(14, (j) => [(j - 6.5) * 0.049, -0.381 - i * 0.078 + 0.028 * sin(j * 0.49)]),
              0.18,
              0.02,
            );
        }
        for (const s of sides) {
          const a = s < 0 ? 2.22 : -0.91;
          tube(
            halo,
            0.02,
            list(13, (i) => {
              const t = a + i * 0.057;
              return [0.607 * cos(t), 0.607 * sin(t), 0.187 + 0.057 * sin((i * PI) / 12)];
            }),
          );
          arc(chalk, 0, 0, 0.243, 0.565, 0.025, a + 0.089, a + 0.269, 7);
          oval(chalk, 0.544 * cos(a + 0.42), 0.544 * sin(a + 0.42), 0.232, 0.039, 0.039, 0.018, 7);
        }
      },
      0,
      -0.697,
    );
    for (const s of sides) {
      const x = s * 0.789;
      tube(
        bronze,
        0.079,
        [
          [x, 0.798, -0.59],
          [x, 1.057, -0.584],
          [x, 1.376, -0.338],
          [x, 1.51, -0.07],
        ],
        9,
      );
      drum(brass, x, 0.929, -0.59, 0.11, 0.13);
      oval(trim, x, 1.464, -0.067, 0.132, 0.144, 0.155);
    }
  }
  for (const wet of [true, false])
    piece(wet ? "Condensation chamber" : "Solar chamber", wet ? 11.5 : 16.5, 5, () => {
      const c = wet ? sky : brass;
      slab(navy, 0, 0.091, 0, 1.693, 0.181, 2.658, 0.175);
      slab(ocean, 0, 0.366, 0, 1.8, 0.518, 2.747, 0.17);
      for (const s of sides) {
        // Seats retract inside the island footprint.
        slab(iron, s * 0.823, 0.224, 0, 0.264, 0.204, 0.58);
        slab(0x79bb53, s * 0.831, 0.427, 0, 0.31, 0.187, 0.646, 0.146);
        panel(teal, s * 0.417, 0.381, 1.374, 0.789, 0.393, 0.052);
        slab(brass, s * 0.417, 0.434, 1.418, 0.32, 0.043, 0.074);
        panel(jade, s * 0.417, 0.199, 1.419, 0.657, 0.024, 0.032);
      }
      slab(bronze, 0, 0.644, 0.049, 1.94, 0.092, 2.765, 0.216);
      slab(maple, 0, 0.721, 0.049, 1.963, 0.113, 2.809, 0.214);
      slab(ivory, 0, 0.79, 0.049, 1.944, 0.045, 2.788, 0.202);
      slab(ocean, 0, 0.853, -0.147, 1.871, 0.119, 1.97, 0.248);
      slab(navy, 0, 0.931, -0.197, 1.716, 0.083, 1.758, 0.255);
      for (const s of sides) {
        slab(blue, s * 0.397, 0.939, -1.007, 0.726, 0.241, 0.36, 0.109);
        for (let j = -2; j <= 2; j++) slab(alloy, s * 0.397 + j * 0.101, 1.065, -1.007, 0.042, 0.037, 0.307);
        slab(c, s * 0.398, 0.953, -1.193, 0.459, 0.041, 0.031);
      }
      chamber(wet);
      // A pair of measuring stations on the forward end of each double desk.
      for (const s of sides)
        pose(
          s * 0.444,
          0.942,
          1.036,
          () => {
            panel(teal, 0, 0, 0, 0.826, 0.577, 0.22, 0.105);
            panel(alloy, 0, 0, 0.107, 0.761, 0.514, 0.04, 0.081);
            if (s < 0) scope(0, 0.044, 0.144, 0.676, 0.316, c, wet ? 0.36 : 2.16);
            else {
              dial(-0.122, 0.036, 0.139, 0.181, wet ? 0.94 : 2.45);
              dial(0.197, 0.046, 0.139, 0.13, wet ? 2.66 : 0.47);
            }
            for (let j = 0; j < 5; j++)
              dot([poppy, brass, frost, teal, ink][j], -0.25 + j * 0.124, -0.176, 0.144, 0.033);
          },
          -s * 0.055,
          -1.14,
        );
    });

  function books(x, y, z, count, w) {
    for (let i = 0; i < count; i++) {
      const X = x + w * ((i + 0.5) / count - 0.5),
        h = 0.257 + 0.14 * random();
      slab(
        pick([teal, poppy, navy, brass, ocean, leaf]),
        X,
        y + h / 2,
        z,
        w / count - 0.013,
        h,
        0.242,
        0.011,
      );
      rect(ivory, X, y + h * 0.68, z + 0.123, w / count - 0.035, 0.038);
    }
  }
  for (const i of [0, 1])
    piece(i ? "Sampling hood" : "Distillation hood", 8.55 + 1.94 * i, 1.88, () => {
      slab(ocean, 0, 0.422, 0, 1.89, 0.843, 1.024, 0.092);
      slab(navy, 0, 0.102, 0, 1.82, 0.187, 1.083);
      panel(blue, 0, 0.481, 0.521, 1.72, 0.496, 0.039);
      books(-0.412, 0.267, 0.539, 6, 0.748);
      for (const y of [0.394, 0.633]) {
        panel(jade, 0.407, y, 0.571, 0.782, 0.197, 0.073);
        slab(honey, 0.407, y, 0.636, 0.31, 0.045, 0.062);
      }
      slab(maple, 0, 0.864, 0, 1.93, 0.114, 1.144, 0.079);
      slab(pearl, 0, 0.936, 0, 1.913, 0.049, 1.121);
      panel(ocean, 0, 1.59, -0.484, 1.82, 1.31, 0.129);
      rect([teal, teal, 0x34889c, blue], 0, 1.54, -0.416, 1.622, 1.114);
      for (const s of sides) {
        slab(alloy, s * 0.85, 1.546, -0.19, 0.1, 1.18, 0.678);
        slab(brass, s * 0.85, 1.574, 0.165, 0.059, 1.135, 0.056);
        const X = s * 0.386;
        const steel = (d) => {
          const band = max(0, 0.866 * hypot(d.y, d.z) - 0.5 * d.x);
          return mix(mix(navy, alloy, 0.25 + 0.24 * d.x), frost, 0.8 * band ** 18);
        };
        tube(
          steel,
          0.161,
          [
            [X, 2.485, -0.296],
            [X, 2.717, -0.296],
            [X, 2.851, -0.345],
            [X, 2.917, -0.477],
            [X, 2.959, -0.697],
            [X, 2.959, -1.32],
          ],
          12,
        );
        drum(alloy, X, 2.643, -0.296, 0.182, 0.059);
        for (const dz of [-0.721, -1.183])
          pose(
            X,
            2.959,
            dz,
            () =>
              turn(
                0,
                0,
                0,
                [
                  [-0.061, 0.167, ink],
                  [-0.038, 0.178, bronze],
                  [0.015, 0.178, i ? teal : brass],
                  [0.037, 0.176, lemon],
                  [0.051, 0.167, iron],
                ],
                12,
              ),
            0,
            half,
          );
      }
      // Flared extraction cowl, recessed light and louvres.
      slab(navy, 0, 2.109, -0.171, 1.922, 0.153, 0.773, 0.104);
      slab(frost, 0, 2.131, 0.22, 1.681, 0.046, 0.022);
      slab(teal, 0, 2.286, -0.213, 1.911, 0.224, 0.729, 0.096);
      slab(mint, 0, 2.415, -0.242, 1.843, 0.056, 0.691, 0.068);
      slab(ocean, 0, 2.485, -0.283, 1.482, 0.118, 0.576, 0.139);
      for (let j = -2; j <= 2; j++) slab(navy, j * 0.081, 2.551, -0.277, 0.043, 0.023, 0.366);
      for (const s of sides) dot(s < 0 ? lemon : lime, s * 0.786, 2.29, 0.159, 0.045);
      for (let j = 0; j < 2; j++) rect(navy, 0, 2.256 + j * 0.077, 0.156, 1.21, 0.042);
      // Back-tilted manometer between the risers, seated into the vent grille.
      pose(
        0,
        2.627,
        -0.165,
        () => {
          panel(navy, 0, 0, 0, 0.42, 0.396, 0.17, 0.154);
          dial(0, 0, 0.09, 0.179, i ? 0.84 : 2.18);
        },
        0,
        -0.73,
      );
      if (!i) {
        flask(-0.359, 0.962, -0.037, 0.265, sky);
        flask(0.356, 0.962, 0.146, 0.184, 0xce61a0);
        tube(alloy, 0.036, [
          [-0.359, 1.624, -0.037],
          [-0.359, 1.799, -0.037],
          [-0.227, 1.872, -0.037],
          [0.207, 1.692, 0.146],
          [0.356, 1.621, 0.146],
          [0.356, 1.412, 0.146],
        ]);
        tube(
          brass,
          0.026,
          list(46, (j) => [0.061 + 0.131 * cos(j * 0.68), 1.721 - j * 0.011, -0.157 + 0.131 * sin(j * 0.68)]),
        );
        drum(bronze, 0.061, 1.089, -0.157, 0.17, 0.253);
      } else {
        vials(-0.214, 0.96, 0.26, 5);
        flask(0.514, 0.96, 0.036, 0.211, lime);
        slab(honey, -0.216, 1.416, -0.201, 1.073, 0.056, 0.355);
        for (let j = 0; j < 3; j++) flask(-0.53 + j * 0.311, 1.447, -0.199, 0.124, [coral, sky, brass][j]);
      }
    });

  // Green phosphor radar with range rings, sweep and a discontinuous front.
  function radar(x, y, z, r) {
    dot(ink, x, y, z, r);
    shape(
      0x1c756c,
      [
        [x, y],
        [x + r * 0.732, y + r * 0.634],
        [x + r * 0.353, y + r * 0.89],
      ],
      z + 0.004,
    );
    for (const f of [0.28, 0.57, 0.86]) arc(jade, x, y, z + 0.009, f * r, 0.013, 0, tau, 32);
    line(
      frost,
      [
        [x, y],
        [x + 0.354 * r, y + 0.87 * r],
      ],
      z + 0.013,
      0.018,
    );
    for (let j = 0; j < 9; j++)
      dot(
        j < 4 ? lemon : mint,
        x + r * (0.16 + 0.27 * sin(j * 0.59)),
        y + r * (0.66 - j * 0.155),
        z + 0.017,
        0.039 * r,
      );
  }
  function terminal(x, y, z, s, pc = false) {
    pose(
      x,
      y,
      z,
      () => {
        slab(iron, 0, 0.081, -0.038, 0.738, 0.159, 0.551, 0.093);
        panel(pearl, 0, 0.523, -0.037, 0.967, 0.84, 0.596, 0.14);
        panel(blue, 0, 0.539, 0.256, 0.852, 0.668, 0.099, 0.116);
        panel(ink, 0, 0.536, 0.298, 0.764, 0.558, 0.049, 0.096);
        if (pc) {
          rect([0x386577, 0x386577, 0x61cdd7, 0x61cdd7], 0, 0.54, 0.324, 0.686, 0.468);
          dot(chalk, 0, 0.548, 0.33, 0.149);
          arc(poppy, 0, 0.548, 0.334, 0.148, 0.148, 0, PI, 16);
          rect(ocean, 0, 0.549, 0.339, 0.305, 0.032);
          dot(navy, 0, 0.549, 0.345, 0.058);
          dot(chalk, 0, 0.549, 0.35, 0.036);
        } else {
          radar(-0.11, 0.545, 0.326, 0.262);
          for (let i = 0; i < 6; i++)
            rect(i % 3 ? jade : honey, 0.251, 0.704 - 0.062 * i, 0.331, 0.128 - 0.05 * (i % 2), 0.023);
        }
        dot(lime, 0.364, 0.16, 0.266, 0.027);
        for (let i = -3; i <= 3; i++) slab(iron, 0.087 * i, 0.944, -0.051, 0.037, 0.014, 0.269);
        slab(navy, 0, 0.064, 0.472, 0.867, 0.122, 0.33);
        flat(0, 0.138, 0.38, () => {
          for (let j = 0; j < 3; j++)
            for (let i = 0; i < 7; i++)
              rect(j === 2 && i === 6 ? coral : pearl, -0.336 + i * 0.111, -j * 0.093, 0, 0.092, 0.067);
        });
      },
      0,
      -0.088,
      0,
      s,
    );
  }
  piece("Storage PC • tile 004", 2, 1.044, () => {
    slab(ocean, 0, 0.381, 0, 0.83, 0.766, 0.748, 0.084);
    panel(teal, 0, 0.428, 0.374, 0.714, 0.54, 0.042);
    panel(ink, 0, 0.473, 0.399, 0.473, 0.102, 0.033);
    slab(brass, 0, 0.582, 0.429, 0.39, 0.037, 0.045);
    slab(ivory, 0, 0.811, 0, 0.926, 0.122, 0.806, 0.074);
    terminal(0, 0.874, -0.113, 0.868, true);
  });
  piece("Forecast station", 13.5, 1, () => {
    slab(navy, 0, 0.41, 0, 1.814, 0.784, 0.817, 0.094);
    panel(oak, 0, 0.426, 0.392, 1.731, 0.674, 0.086);
    for (let j = 0; j < 3; j++) {
      panel(maple, 0.347, 0.217 + j * 0.221, 0.443, 0.852, 0.192, 0.052);
      slab(brass, 0.347, 0.227 + j * 0.221, 0.487, 0.26, 0.048, 0.044);
    }
    books(-0.48, 0.152, 0.358, 5, 0.674);
    slab(honey, 0, 0.831, 0, 1.947, 0.125, 0.986, 0.111);
    terminal(0.229, 0.897, -0.119, 1);
    slab(iron, -0.55, 1.249, -0.02, 0.451, 0.703, 0.587, 0.072);
    for (let i = 0; i < 4; i++) rect(navy, -0.55, 1.125 + i * 0.076, 0.279, 0.316, 0.038);
    dot(lime, -0.653, 1.511, 0.278, 0.037);
    drum(navy, -0.55, 1.649, -0.02, 0.168, 0.111);
    drum(coral, -0.55, 1.732, -0.02, 0.127, 0.099);
  });

  // The blanket curls over the sides. Its stitched channels follow the
  // same surface as the woven sun stripes, including around the foot.
  piece("Rest bed • four script targets", 0.5, 2.497, () => {
    slab(bark, 0, 0.172, 0, 1.674, 0.316, 1.872, 0.189);
    slab(maple, 0, 0.324, 0, 1.795, 0.162, 1.941, 0.153);
    slab(chalk, 0, 0.473, 0, 1.72, 0.254, 1.837, 0.165, 0.084);
    panel(oak, 0, 0.609, -0.867, 1.715, 0.9, 0.158, 0.153);
    panel(maple, 0, 0.738, -0.777, 1.517, 0.513, 0.072, 0.14);
    for (const s of sides) {
      drum(brass, s * 0.817, 0.699, -0.86, 0.064, 0.882);
      oval(honey, s * 0.817, 1.147, -0.86, 0.093);
      pose(
        s * 0.346,
        0.645,
        -0.503,
        () => {
          slab(0xffefd1, 0, 0, 0, 0.666, 0.178, 0.499, 0.183, 0.076);
          oval(chalk, 0, 0.046, 0, 0.316, 0.083, 0.248);
        },
        -s * 0.114,
        0.155,
      );
    }
    let prev;
    const folds = [
      -0.2, -0.16, -0.119, -0.037, 0.018, 0.064, 0.095, 0.29, 0.339, 0.386, 0.64, 0.702, 0.743, 0.796, 0.856,
      0.906, 0.94, 0.968, 0.983,
    ];
    for (const [j, z] of folds.entries()) {
      const row = list(35, (i) => {
        const t = (i - 17) / 17,
          x = t * (1.049 - 0.146 * t ** 6) * 0.946;
        const curl = abs(t) ** 8,
          foot = max(0, (z - 0.796) / 0.187);
        const rib = 0.5 + 0.5 * cos(x * 21);
        const y =
          0.696 +
          0.016 * rib +
          0.014 * cos(z * 7 + x * 3) +
          0.065 * exp(-sq(14 * (z + 0.059))) -
          0.244 * curl -
          0.278 * foot ** 3;
        const c =
          j < 3
            ? ivory
            : j < 5
              ? lemon
              : j === 5
                ? honey
                : j === 6
                  ? coral
                  : j === 11
                    ? lemon
                    : j === 12
                      ? brass
                      : 0xf25831;
        return vertex(
          x,
          y,
          z + 0.016 * cos(4 * x),
          c,
          2 * t ** 7,
          0.58,
          foot ** 2 * 2,
          0.9 + 0.119 * rib - 0.21 * curl,
        );
      });
      if (prev) join(row, prev, false);
      prev = row;
    }
    slab(oak, 0, 0.45, 0.963, 1.822, 0.145, 0.079, 0.045);
  });
  piece("Night shift shelf", 0.5, 1, () => {
    // A twin-bell clock, dog-eared journals and a reading light.
    for (const s of sides) {
      tube(brass, 0.026, [
        [-0.425 + s * 0.101, 1.119, 0.036],
        [-0.425 + s * 0.151, 0.958, 0.076],
      ]);
      oval(coral, -0.425 + s * 0.147, 1.405, 0.032, 0.103, 0.074, 0.101);
    }
    pose(
      -0.425,
      1.202,
      0.046,
      () => {
        oval(poppy, 0, 0, 0, 0.234, 0.236, 0.132);
        dial(0, 0, 0.119, 0.198, 1.057);
        line(
          blue,
          [
            [0, 0],
            [-0.086, 0.034],
          ],
          0.142,
          0.02,
        );
      },
      0,
      -0.295,
    );
    for (let j = 0; j < 2; j++)
      pose(
        0.219 + 0.058 * j,
        1.013 + 0.108 * j,
        0.071,
        () => {
          slab(j ? teal : wine, 0, 0, 0, 0.479, 0.106, 0.342);
          rect(ivory, 0, 0, 0.172, 0.414, 0.058);
          flat(0, 0.058, 0, () => rect(honey, 0.019, 0.04, 0, 0.234, 0.052));
          rect(coral, -0.129, -0.018, 0.177, 0.061, 0.114);
        },
        0.119 - 0.344 * j,
      );
    turn(0.729, 0.958, 0.02, [
      [0, 0.121, bronze],
      [0.053, 0.129, brass],
      [0.091, 0.028, bronze],
      [0.314, 0.026, brass],
      [0.338, 0.178, lemon],
      [0.39, 0.172, chalk, 1.36],
      [0.586, 0.105, honey],
      [0.618, 0.036, bronze],
    ]);
  });
  piece("Stair to 2F", 17, 1, () => {
    // The first riser begins behind the warp. Both the return position
    // and the step onto the trigger remain at the field engine's y = 0.
    slab(navy, 0, 1.404, -1.458, 2.043, 2.828, 0.175);
    for (let i = 0; i < 6; i++) {
      const z = -0.559 - 0.151 * i,
        h = 0.216 * (i + 1);
      slab(blue, 0, h / 2, z, 1.4, h, 0.179);
      slab(i % 2 ? pearl : alloy, 0, h, z, 1.411, 0.058, 0.165);
      slab(honey, 0, h - 0.013, z + 0.079, 1.378, 0.047, 0.037);
    }
    for (const s of sides) {
      const x = 0.997 * s;
      slab(ocean, x, 1.451, -0.717, 0.953, 2.91, 1.473, 0.098);
      slab(blue, x, 2.934, -0.717, 0.979, 0.112, 1.496, 0.092);
      for (const dz of [-1.21, -0.263]) slab(brass, x, 2.994, dz, 0.757, 0.035, 0.06);
      slab(teal, x, 0.592, 0.194, 0.854, 1.185, 0.572, 0.146);
      slab(brass, x, 1.18, 0.197, 0.877, 0.087, 0.612, 0.118);
      slab(blue, x, 1.27, 0.194, 0.9, 0.103, 0.628, 0.106);
      tube(
        brass,
        0.055,
        [
          [0.645 * s, 1.999, -1.288],
          [0.645 * s, 0.776, 0.105],
          [0.645 * s, 0.681, 0.27],
          [0.645 * s, 0.126, 0.27],
        ],
        9,
      );
      for (let i = 0; i < 2; i++) {
        const y = 1.88 + i * 0.267;
        line(
          i ? lemon : mint,
          [
            [x - 0.223, y - 0.127],
            [x, y + 0.054],
            [x + 0.223, y - 0.127],
          ],
          0.026,
          0.077,
        );
      }
      oval(lemon, x, 1.357, 0.189, 0.112, 0.091, 0.12);
    }
    // Enamel 2F marker mounted on the stairwell's back wall.
    pose(
      0,
      2.444,
      -1.122,
      () => {
        slab(navy, 0, 0, -0.162, 1.108, 0.477, 0.344);
        panel(ocean, 0, 0, 0, 1.166, 0.61, 0.108, 0.115);
        line(
          chalk,
          [
            [-0.342, 0.105],
            [-0.291, 0.171],
            [-0.138, 0.171],
            [-0.086, 0.103],
            [-0.111, 0.035],
            [-0.312, -0.097],
            [-0.312, -0.152],
            [-0.056, -0.152],
          ],
          0.065,
          0.059,
        );
        line(
          chalk,
          [
            [0.102, -0.165],
            [0.102, 0.171],
            [0.338, 0.171],
          ],
          0.065,
          0.064,
        );
        rect(chalk, 0.199, 0.008, 0.069, 0.212, 0.061);
      },
      0,
      -0.402,
    );
  });

  // Route 119 seen from above the falls. Three receding ridges, a bend of
  // water and a canopy in relief behind the window's projecting mullions.
  function vista(x, y, z, w, h, bridge) {
    pose(
      x,
      y,
      z,
      () => {
        panel(oak, 0, 0, -0.036, w + 0.193, h + 0.2, 0.138, 0.115);
        panel(honey, 0, 0, 0.025, w + 0.102, h + 0.109, 0.081, 0.076);
        rect(
          bridge ? [0xffeca7, 0xffeca7, 0x41c9df, 0x4099ce] : [0xffe6ad, 0xb5edec, 0x338cbb, 0x38588e],
          0,
          0,
          0.072,
          w,
          h,
        );
        const r = h * 0.157;
        sun(0.252 * w, 0.214 * h, 0.087, r);
        cloud(chalk, 0.15 * w, 0.146 * h, 0.135, r * 1.26);
        cloud(frost, -0.271 * w, 0.228 * h, 0.107, r * 1.14);
        if (bridge) {
          for (let i = 0; i < 4; i++)
            arc(
              [coral, lemon, lime, sky][i],
              -1.088,
              -0.192,
              0.098,
              0.626 - i * 0.054,
              0.056,
              0.087,
              PI - 0.087,
              30,
            );
          cloud(chalk, -1.84, 0.181, 0.147, 0.339);
          for (let i = 0; i < 5; i++)
            line(
              frost,
              [
                [-2.032 + 0.092 * i, 0.082],
                [-2.075 + 0.092 * i, -0.029],
              ],
              0.155,
              0.026,
            );
        }
        for (let i = 0; i < 3; i++) {
          let a, b;
          const count = Math.ceil(w * 11);
          for (let j = 0; j <= count; j++) {
            const t = j / count,
              u = (t - 0.5) * w;
            const f =
              (0.012 -
                0.113 * i +
                0.084 * sin(u * 4 + i * 1.88) +
                0.029 * sin(u * 9 + i) +
                0.054 * random()) *
              h;
            const t0 = vertex(u, -0.5 * h, 0.17 + 0.027 * i, [0x98e6cf, 0x52b898, 0x179181][i], 0, 0, 1);
            const t1 = vertex(u, f, 0.17 + 0.027 * i, [0x598eaa, 0x197688, 0x387751][i], 0, 0, 1);
            if (j) quad(a, t0, t1, b);
            a = t0;
            b = t1;
          }
        }
        if (bridge) {
          let prev;
          for (let i = 0; i <= 20; i++) {
            const t = i / 20,
              X = 0.39 + 0.282 * sin(t * 5 - 0.56);
            const row = sides.map((s) =>
              vertex(
                X + s * (0.048 + 0.43 * t * t),
                -h * (0.148 + 0.351 * t),
                0.23,
                s > 0 ? sky : frost,
                0,
                0,
                1,
              ),
            );
            if (prev) join(row, prev, false);
            prev = row;
          }
          line(
            bark,
            [
              [0.021, -0.228],
              [0.55, -0.336],
              [1.226, -0.216],
            ],
            0.25,
            0.063,
          );
          for (const X of [0.067, 1.172]) rect(bronze, X, -0.297, 0.266, 0.062, 0.344);
          line(
            lemon,
            [
              [0.067, -0.14],
              [0.332, -0.209],
              [0.614, -0.239],
              [0.817, -0.202],
              [1.172, -0.14],
            ],
            0.263,
            0.02,
          );
        }
        const count = Math.ceil(6 * w);
        for (let i = 0; i < count; i++) {
          const X = ((i + 0.5) / count - 0.5) * (w - 0.188);
          if (bridge && X > -0.233 && X < 0.72) continue;
          oval(
            pick([pine, leaf, 0x88c940, lime]),
            X,
            -h * 0.414,
            0.244,
            0.15,
            0.083 + 0.118 * random(),
            0.076,
            8,
          );
        }
        if (!bridge) {
          // The falls peek through a notch below the sun. Split the white water
          // around a shelf of slate, then spread into the green of the valley.
          shape(
            [ocean, sky, frost, sky],
            [
              [0.27, -0.62],
              [0.87, -0.62],
              [0.58, -0.18],
              [0.43, -0.18],
            ],
            0.233,
          );
          line(
            frost,
            [
              [0.47, -0.19],
              [0.44, -0.37],
              [0.39, -0.42],
              [0.34, -0.61],
            ],
            0.24,
            0.04,
          );
          line(
            mint,
            [
              [0.56, -0.19],
              [0.57, -0.33],
              [0.65, -0.46],
              [0.71, -0.59],
            ],
            0.241,
            0.028,
          );
          shape(
            [blue, pine, teal],
            [
              [0.49, -0.43],
              [0.73, -0.35],
              [0.91, -0.58],
            ],
            0.246,
          );
          for (const [u, v, l] of [
            [-1.22, 0.66, 0.34],
            [-1.07, 0.55, 0.19],
            [-0.48, 0.19, 0.39],
            [-0.35, 0.32, 0.16],
            [1.21, 0.29, 0.32],
          ]) {
            shape(
              [frost, sky, pearl],
              [
                [u, v],
                [u - 0.19 * l, v - l],
                [u - 0.19 * l + 0.031, v - l],
              ],
              0.277,
            );
            oval(mint, u - 0.19 * l + 0.015, v - l, 0.277, 0.023, 0.04, 0.014, 7);
          }
        }
        const panes = bridge ? 3 : 2;
        for (let i = 0; i <= panes; i++) {
          const X = (i / panes - 0.5) * w;
          panel(ocean, X, 0, 0.271, 0.064, h + 0.03, 0.063);
          rect(mint, X + 0.016, 0, 0.307, 0.012, h);
          if (i) {
            const u = X - 0.271,
              f = h * 0.5;
            shape(
              [0xafeedd, 0xbceadd, 0xc6fffb, 0xc8feff],
              [
                [u, f],
                [u + 0.099, f],
                [u - 0.043, f - 0.219],
                [u - 0.143, f - 0.219],
              ],
              0.1,
            );
          }
        }
        slab(maple, 0, -h * 0.5, 0.217, w + 0.211, 0.083, 0.36);
        slab(lemon, 0, h * 0.5, 0.198, w + 0.091, 0.063, 0.246);
      },
      0,
      -0.402,
    );
  }
  piece("River outlook", 5, 0.783, () => vista(0, 1.981, 0, 2.766, 1.586, false));
  piece("Observation gallery", 15.49, 8.852, () => vista(0, 0.871, 0, 6.233, 1.101, true));
  piece("Cup anemometer", 19.009, 9.056, () => {
    turn(0, 0, 0, [
      [0, 0.411, navy],
      [0.091, 0.434, iron],
      [0.168, 0.396, brass],
      [0.193, 0.389, teal],
      [0.599, 0.349, ocean],
      [0.688, 0.332, jade],
      [0.735, 0.278, pearl],
      [0.771, 0.105, bronze],
      [0.901, 0.077, brass],
      [1.583, 0.051, alloy],
      [1.623, 0.103, brass],
      [1.714, 0.109, honey],
    ]);
    dial(0, 0.422, 0.391, 0.207, 1.394);
    for (let j = 0; j < 3; j++)
      pose(
        0,
        1.681,
        0,
        () => {
          tube(brass, 0.028, [
            [0, 0, 0],
            [0.317, 0, 0],
          ]);
          pose(
            0.332,
            0,
            0,
            () =>
              turn(
                0,
                0,
                0,
                [
                  [-0.126, 0.033, bronze],
                  [-0.098, 0.093, coral],
                  [-0.042, 0.136, poppy],
                  [0, 0.142, lemon],
                  [0.007, 0.121, bronze],
                  [0.014, 0.084, wine],
                  [0.019, 0.046, bark],
                ],
                12,
              ),
            0,
            half,
          );
        },
        0.34 + (j * tau) / 3,
      );
    oval(lemon, 0, 1.759, 0, 0.071);
  });

  function chart(x, y, z, w, h) {
    pose(
      x,
      y,
      z,
      () => {
        panel(oak, 0, 0, 0, w, h, 0.091, 0.082);
        panel(pearl, 0, 0, 0.056, w - 0.094, h - 0.094, 0.064);
        rect([ocean, teal, blue, ocean], 0, 0, 0.093, w - 0.184, h - 0.183);
        for (let i = 0; i < 5; i++)
          line(
            i === 2 ? honey : mint,
            list(27, (j) => {
              const t = j / 26;
              return [
                (t - 0.5) * (w - 0.245),
                h * ((i - 2) * 0.111 + 0.075 * cos(8 * t + i * 0.474) + 0.057 * sin(13 * t + i * 0.68)),
              ];
            }),
            0.099,
            0.016,
          );
        for (const [u, v] of [
          [0.233, 0.139],
          [-0.316, -0.081],
          [0.064, -0.171],
        ])
          oval(coral, u * w, v * h, 0.116, 0.047);
      },
      0,
      -0.207,
    );
  }
  piece("Weather log and clocks", 0, 0.689, () => {
    chart(13.564, 2.381, 0, 2.04, 0.941);
    chart(0.532, 2.006, 0.026, 1.703, 1.063);
    dial(2.04, 2.328, -0.194, 0.384, 2.388);
    for (const x of [3, 7]) {
      slab(teal, x, 1.41, 0.891, 0.77, 2.726, 0.823, 0.113);
      slab(brass, x, 2.79, 0.891, 0.811, 0.11, 0.884, 0.126);
      slab(blue, x, 2.889, 0.891, 0.852, 0.124, 0.919, 0.143);
    }
  });

  // Reception is inset into the solid south-facing wall. The entire
  // three-row public promenade (including the boy's wander range) stays open.
  piece("Weather bureau reception", 9.682, 9.01, () => {
    slab(navy, 0, 0.108, -0.019, 3.399, 0.211, 0.783, 0.219);
    slab(teal, 0, 0.427, -0.038, 3.53, 0.579, 0.871, 0.258);
    slab(jade, 0, 0.256, -0.046, 3.565, 0.068, 0.917, 0.264);
    for (let j = -4; j <= 4; j++) {
      const x = j * 0.321;
      rect(ocean, x, 0.476, 0.401, 0.035, 0.299);
      rect(mint, x + 0.035, 0.476, 0.401, 0.018, 0.299);
    }
    slab(brass, 0, 0.716, -0.045, 3.613, 0.105, 0.964, 0.293);
    slab(oak, 0, 0.807, -0.072, 3.722, 0.146, 1.062, 0.305);
    slab(honey, 0, 0.888, -0.072, 3.722, 0.042, 1.062, 0.304);
    slab(maple, 0, 0.907, -0.073, 3.583, 0.027, 0.942, 0.25);
    // Weather crest above the desk and a pair of swept brass wings.
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        const u = s * (0.629 - i * 0.064);
        line(
          i === 0 ? brass : teal,
          [
            [u, 1.356 - i * 0.104],
            [u + s * (0.588 - i * 0.083), 1.356 - i * 0.104],
            [u + s * (0.743 - i * 0.083), 1.483 - i * 0.104],
          ],
          -0.387,
          0.071,
        );
      }
    }
    pose(
      -0.017,
      1.566,
      -0.412,
      () => {
        pose(
          0,
          0,
          0,
          () =>
            turn(
              0,
              0,
              0,
              [
                [-0.105, 0.632, navy],
                [0.023, 0.671, bronze],
                [0.06, 0.667, brass],
                [0.095, 0.608, lemon],
                [0.091, 0.574, ocean],
                [0.096, 0.537, blue],
              ],
              40,
            ),
          0,
          half,
        );
        crest(0.018, 0.031, 0.117, 0.694);
      },
      0,
      -0.434,
    );
    terminal(-1.193, 0.921, -0.126, 0.689);
    // Service bell, ledger and pencil cup.
    turn(0.298, 0.922, 0.172, [
      [0, 0.182, navy],
      [0.054, 0.177, bark],
      [0.066, 0.143, brass],
      [0.144, 0.122, brass],
      [0.189, 0.07, lemon],
      [0.198, 0.026, bronze],
      [0.231, 0.026, bronze],
      [0.235, 0.05, brass],
      [0.252, 0.049, lemon],
    ]);
    pose(
      0.923,
      0.935,
      0.076,
      () => {
        slab(wine, 0, 0, 0, 0.626, 0.061, 0.47);
        for (const s of sides) {
          slab(chalk, s * 0.142, 0.053, 0, 0.277, 0.063, 0.417, 0.03);
          flat(s * 0.142, 0.089, 0, () => {
            for (let j = -2; j <= 2; j++) rect(j === 2 ? coral : alloy, 0, 0.056 * j, 0, 0.191, 0.015);
          });
        }
      },
      -0.121,
    );
    drum(jade, 1.361, 1.053, -0.067, 0.105, 0.261);
    for (let i = -1; i <= 1; i++)
      tube([poppy, honey, teal][i + 1], 0.021, [
        [1.361, 1.017, -0.07],
        [1.361 + i * 0.103, 1.386 - 0.062 * i, -0.068 + 0.045 * i],
      ]);
    plant(2.046, 0, -0.041, 1.017, true);
  });
  piece("Barograph and lending shelf", 1.031, 8.969, () => {
    slab(ocean, 0, 0.433, 0, 2.921, 0.862, 0.802, 0.159);
    panel(blue, 0, 0.471, 0.388, 2.713, 0.543, 0.04, 0.053);
    for (const x of [-0.832, 0.019, 0.864]) books(x, 0.209, 0.354, 6, 0.782);
    slab(honey, 0, 0.874, -0.019, 3.032, 0.105, 0.913, 0.109);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.891;
      pose(
        x,
        1.339,
        -0.213,
        () => {
          panel(ocean, 0, 0, 0, 0.852, 0.751, 0.181, 0.187);
          dial(0, 0, 0.099, 0.333, [2.51, 1.923, 0.17][i]);
        },
        0,
        -0.443,
      );
    }
    for (let i = 0; i < 3; i++)
      slab([wine, ivory, teal][i], -0.468, 0.968 + i * 0.085, 0.196, 0.592, 0.081, 0.366);
    vials(0.701, 0.923, 0.23, 4);
  });

  // Both entrance warps share a flush mat. The woven chevrons face south.
  piece("Entrance runner", 9.5, 11.901, () => {
    flat(0, -0.005, 0, () => {
      rect(wine, 0, 0.132, 0, 2.042, 1.459);
      rect(poppy, 0, 0.136, 0.003, 1.939, 1.361);
      for (const s of sides) {
        rect(lemon, s * 0.891, 0.133, 0.006, 0.037, 1.341);
        for (let i = 0; i < 5; i++) {
          const y = i * 0.232 - 0.289;
          shape(
            honey,
            [
              [s * 0.737, y + 0.084],
              [s * 0.672, y],
              [s * 0.737, y - 0.084],
              [s * 0.804, y],
            ],
            0.006,
          );
        }
      }
      for (const y of [0.435, 0.184])
        line(
          lemon,
          [
            [-0.424, y],
            [0, y - 0.193],
            [0.424, y],
          ],
          0.009,
          0.076,
        );
    });
  });
}
