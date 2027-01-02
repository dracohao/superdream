// Slateport • Oceanic Museum. The cartridge owns admission, both crowds and
// every interaction. Coordinates are tile centres, including the stair landing.
export const name = "Slateport City · Oceanic Museum 1F";
export const indoor = true;
export const actors = {
  1: 4,
  7: 4, // ticket clerks
  2: 3,
  3: 3,
  4: 3,
  5: 7,
  6: 3,
  8: 3,
  13: 3, // Aqua, including the familiar grunt
  9: 7,
  10: 8,
  11: 2,
  12: 1,
  14: 8, // patrons and reporter
};

const { PI, cos, sin, abs, exp, hypot, min, max } = Math;
const tau = 2 * PI,
  half = PI / 2,
  both = [-1, 1];
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const clamp = (x) => min(1, max(0, x));
const ink = 0x17273f,
  navy = 0x183959,
  marine = 0x145670,
  teal = 0x11797c;
const spruce = 0x184449,
  jade = 0x26b497,
  surf = 0x57e2cb,
  foam = 0xc6fff2;
const blue = 0x175ca5,
  aqua = 0x21bfe0,
  ice = 0x88f6ff,
  linen = 0xfff7d7;
const plum = 0x452637,
  rosewood = 0x793634,
  oak = 0xba5c32,
  honey = 0xe99847;
const bronze = 0x995631,
  brass = 0xedab42,
  gilt = 0xffdc7b,
  sand = 0xf9d291;
const wine = 0x872840,
  red = 0xda3740,
  coral = 0xff6441,
  peach = 0xffaa71;

export default function museum({ T, root, map, random }) {
  const { width, height } = map,
    south = height - 0.5,
    mid = (width - 1) / 2;
  const stair = map.warps.find((w) => w.to === "9.8");
  const pick = (a) => a[Math.floor(random() * a.length)];
  const range = (a, b) => a + random() * (b - a);
  const colors = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), clamp(t));
  // Like the field pass, show both faces of the thin leaves and glass.
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.7,
    side: T.DoubleSide,
  });
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const p = V(),
    n = V();
  let frame = new T.Matrix4();
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, scale = 1) {
    const old = frame;
    frame = old.clone().multiply(
      new T.Matrix4()
        .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
        .scale(p.setScalar(scale))
        .setPosition(x, y, z),
    );
    draw();
    frame = old;
  }

  // Merge by fixture so the packer's five-tile culling cells stay useful.
  let pos = [],
    normal = [],
    rgb = [],
    index = [];
  function finish(label, ground = false) {
    const g = new T.BufferGeometry();
    for (const [key, data] of Object.entries({ position: pos, normal, color: rgb }))
      g.setAttribute(key, new T.Float32BufferAttribute(data, 3));
    g.setIndex(index);
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = !ground;
    mesh.receiveShadow = true;
    if (ground) mesh.userData.fieldMaterial = 6;
    root.add(mesh);
    pos = [];
    normal = [];
    rgb = [];
    index = [];
  }
  function vertex(c, x, y, z, nx, ny, nz, value = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    const a = color(c);
    // Cool bounce in recesses, broad warm reflections on the spun brass.
    let k = value * (0.93 + 0.07 * n.y) * (1 - 0.22 * exp(-max(0.0, p.y) * 5));
    let glint = 0;
    if (c === brass || c === bronze || c === gilt) {
      const h = 0.6 * n.x + 0.56 * n.y + 0.57 * n.z;
      k *= 0.89 + 0.16 * sin(n.x * 8 + n.y * 3);
      glint = 0.59 * max(0, h) ** 9 + 0.31 * max(0, -n.x) ** 12;
    }
    rgb.push(a.r * k + glint, a.g * (0.96 * k + 0.04) + glint * 0.86, a.b * (0.8 * k + 0.2) + glint * 0.55);
    normal.push(n.x, n.y, n.z);
    return pos.push(p.x, p.y, p.z) / 3 - 1;
  }
  const quad = (a, b, c, d) => index.push(a, b, c, a, c, d);
  function strip(a, b, loop = true) {
    for (let i = 0; i < a.length - (loop ? 0 : 1); i++) {
      const j = (i + 1) % a.length;
      quad(a[i], a[j], b[j], b[i]);
    }
  }
  function fan(m, row, reverse = false) {
    for (let i = 0; i < row.length; i++) {
      const a = row[i],
        b = row[(i + 1) % row.length];
      if (reverse) index.push(m, b, a);
      else index.push(m, a, b);
    }
  }
  // Surface normal is du cross dv. Shared samples keep the lighting continuous.
  function patch(cols, rows, sample) {
    const grid = seq(rows + 1, (j) =>
      seq(cols + 1, (i) => {
        const [x, y, z, c, k] = sample(i / cols, j / rows);
        return { point: V(x, y, z), c, k };
      }),
    );
    let prev;
    for (let j = 0; j <= rows; j++) {
      const row = grid[j].map(({ point: q, c, k }, i) => {
        const u = grid[j][min(i + 1, cols)].point.clone().sub(grid[j][max(0, i - 1)].point);
        const v = grid[min(j + 1, rows)][i].point.clone().sub(grid[max(0, j - 1)][i].point);
        u.cross(v);
        return vertex(c, q.x, q.y, q.z, u.x, u.y, u.z, k);
      });
      if (prev) strip(prev, row, false);
      prev = row;
    }
  }
  function slab(c, x, y, z, w, h, d, r = 0.04, bevel = 0.024) {
    r = min(r, w * 0.49, d * 0.49);
    const b = min(h * 0.42, r * 0.78, bevel),
      steps = r > 0.19 ? 5 : r > 0.07 ? 3 : 1;
    const corners = seq(4 * (steps + 1), (i) => {
      const j = Math.floor(i / (steps + 1)),
        a = half * (j + (i % (steps + 1)) / steps);
      return [(j < 2 ? 1 : -1) * (w / 2 - r), ([0, 3].includes(j) ? 1 : -1) * (d / 2 - r), sin(a), cos(a)];
    });
    const row = (v, t, ny, k) =>
      corners.map(([u, f, s, q]) =>
        vertex(c, x + u + s * t, y + v, z + f + q * t, ny ? 0 : s, ny, ny ? 0 : q, k),
      );
    const low = row(-h / 2, r - b, -1, 0.64),
      foot = row(-h / 2 + b, r, 0, 0.74);
    const edge = row(h / 2 - b, r, 0, 1),
      top = row(h / 2, r - b, 1, 1.07);
    strip(low, foot);
    strip(foot, edge);
    strip(edge, top);
    fan(vertex(c, x, y - h / 2, z, 0, -1, 0, 0.64), low, true);
    fan(vertex(c, x, y + h / 2, z, 0, 1, 0), top);
  }
  const panel = (c, x, y, z, w, h, d, r) => at(x, y, z, () => slab(c, 0, 0, 0, w, d, h, r), 0, half);
  // Spun profiles run from the foot to the lip. Each station can take its
  // own colour and light level, with independent caps for crisp rims.
  function turn(c, x, y, z, profile, count = 16, caps = true) {
    let prev;
    profile.forEach(([h, r, col = c, k = 1], j) => {
      const a = profile[max(0, j - 1)],
        b = profile[min(profile.length - 1, j + 1)];
      const dy = b[0] - a[0],
        dr = a[1] - b[1];
      const row = seq(count, (i) => {
        const s = sin((tau * i) / count),
          q = cos((tau * i) / count);
        return vertex(col, x + r * s, y + h, z + r * q, s * dy, dr, q * dy, k);
      });
      if (prev) strip(prev, row);
      prev = row;
      if (caps && (!j || j === profile.length - 1)) {
        const up = j ? 1 : -1;
        fan(
          vertex(col, x, y + h, z, 0, up, 0, k),
          seq(count, (i) =>
            vertex(col, x + r * sin((tau * i) / count), y + h, z + r * cos((tau * i) / count), 0, up, 0, k),
          ),
          !j,
        );
      }
    });
  }
  const disc = (c, x, y, z, r, h, count = 14, base = r) =>
    turn(
      c,
      x,
      y,
      z,
      [
        [-h / 2, base, c, 0.8],
        [h / 2, r],
      ],
      count,
    );
  const button = (c, x, y, z, r, d = 0.025, count = 14) =>
    at(x, y, z, () => disc(c, 0, 0, 0, r, d, count), 0, half);
  function oval(c, x, y, z, w, h = w, d = w, sides = 9, rings = 5) {
    let prev;
    for (let j = 1; j < rings; j++) {
      const a = PI * (j / rings - 0.5),
        sy = sin(a),
        r = cos(a);
      const row = seq(sides, (i) => {
        const u = r * sin((tau * i) / sides),
          v = r * cos((tau * i) / sides);
        return vertex(c, x + w * u, y + h * sy, z + d * v, u / w, sy / h, v / d, 0.91 + 0.14 * sy);
      });
      if (prev) strip(prev, row);
      else fan(vertex(c, x, y - h, z, 0, -1, 0, 0.68), row, true);
      prev = row;
    }
    fan(vertex(c, x, y + h, z, 0, 1, 0, 1.1), prev);
  }
  // Parallel-transport the section along a line, branch, helix or bent pipe.
  function tube(c, points, r, sides = 6) {
    const path = points.map((q) => V(...q));
    let prev, u;
    path.forEach((q, i) => {
      const t = path[min(i + 1, path.length - 1)]
        .clone()
        .sub(path[max(0, i - 1)])
        .normalize();
      if (!u) u = abs(t.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0);
      const v = t.clone().cross(u).normalize();
      u = v.clone().cross(t);
      const radius = points[i][3] ?? r;
      const row = seq(sides, (j) => {
        const dir = u
          .clone()
          .multiplyScalar(cos((tau * j) / sides))
          .addScaledVector(v, sin((tau * j) / sides));
        return vertex(
          c,
          q.x + radius * dir.x,
          q.y + radius * dir.y,
          q.z + radius * dir.z,
          dir.x,
          dir.y,
          dir.z,
        );
      });
      if (prev) strip(prev, row);
      prev = row;
      if (!i || i === path.length - 1) {
        const s = i ? 1 : -1;
        fan(vertex(c, q.x, q.y, q.z, t.x * s, t.y * s, t.z * s), row, !i);
      }
    });
  }
  const arc = (c, x, y, z, r, t, a = 0, b = tau, count = 24) =>
    tube(
      c,
      seq(count + 1, (i) => {
        const angle = a + ((b - a) * i) / count;
        return [x + sin(angle) * r, y, z + cos(angle) * r];
      }),
      t,
    );
  const hoop = (c, x, y, z, r, t, a = 0, b = tau, count = 24) =>
    at(x, y, z, () => arc(c, 0, 0, 0, r, t, a, b, count), 0, half);
  // Thin inlay on the local x/y face. Rotate by -pi/2 to set into the deck.
  function enamel(c, z, points) {
    const ids = points.map(([x, y]) => vertex(c, x, y, z, 0, 0, 1));
    for (let i = 1; i < ids.length - 1; i++) {
      const [x, y] = points[0],
        [u, v] = points[i],
        [s, t] = points[i + 1];
      if ((u - x) * (t - y) > (v - y) * (s - x)) index.push(ids[0], ids[i], ids[i + 1]);
      else index.push(ids[0], ids[i + 1], ids[i]);
    }
  }
  function star(x, y, z, r, c, points = 5, inside = 0.44) {
    at(x, y, z, () => {
      for (let i = 0; i < points; i++) {
        const a = (tau * i) / points,
          b = PI / points;
        const tip = (a, f) => [r * f * sin(a), r * f * cos(a)];
        enamel(c, 0, [[0, 0], tip(a - b, inside), tip(a, 1), tip(a + b, inside)]);
      }
    });
  }

  // Cream terrazzo, sea-glass borders and a mariner's compass. Shade the
  // continuous floor against the actual footprints, including the open bays.
  const islands = map.signs.filter((s) => s.z > 1);
  function edge(x, z) {
    return min(x + 0.5, width - 0.5 - x, south - z, z - 1.17);
  }
  function floorLight(x, z) {
    let d = edge(x, z);
    for (const a of islands) d = min(d, hypot(x - a.x, z - a.z) - 0.455);
    for (const a of [5, 8, 11, 14]) d = min(d, hypot(max(0, abs(x - a) - 0.42), max(0, 5.62 - z)));
    for (const a of [6.5, 12.5]) d = min(d, hypot(max(0, abs(x - a) - 1.42), max(0, abs(z - 6) - 0.42)));
    const contact = exp(-max(0, d) * 6);
    const mottling = 0.051 * cos(2 * x + z) * sin(3 * z - x) + 0.025 * sin(x * 10 + z * 13);
    const pool = 0.14 * cos(1.54 * x - 0.88 * z) * cos(0.72 * z);
    return 1.19 + pool + mottling - 0.72 * contact - 0.1 * exp(-abs(d) * 1.2);
  }
  const coast = (x, z) => min(x + 0.5, width - 0.5 - x) + 0.24 * cos(z * 1.2) + 0.12 * sin(z * 2.7);
  slab(ink, mid, -0.31, 4, width + 0.66, 0.42, 9.66, 0.28, 0.07);
  slab(rosewood, mid, -0.158, 4, width + 0.603, 0.22, 9.588, 0.2);
  slab(brass, mid, -0.093, 4, width + 0.572, 0.045, 9.547, 0.18);
  slab(oak, mid, -0.051, 4, width + 0.53, 0.075, 9.51, 0.14);
  finish("Mahogany cutaway");
  patch(164, 68, (u, v) => {
    const x = width * u - 0.5,
      z = south - 8.8 * v;
    const a = coast(x, z),
      l = clamp((a - 1.05) / 1.85);
    const ivory = mix(0xffdc9c, 0xffedc4, 0.54 + 0.32 * sin(1.7 * x - 0.9 * z) * cos(z));
    const seaGlass = mix(0x409c98, 0x95d8b3, 0.48 + 0.33 * cos(z * 4.2 + x));
    return [x, -0.007, z, mix(seaGlass, ivory, l * l * (3 - 2 * l)), floorLight(x, z)];
  });
  for (const side of both) {
    for (const [offset, w, c] of [
      [0.31, 0.045, gilt],
      [0.42, 0.08, teal],
      [1.36, 0.08, linen],
      [1.46, 0.044, brass],
    ]) {
      patch(1, 64, (u, v) => {
        const z = south - v * 7.14;
        const a = offset - coast(-0.5, z) + w * (u - 0.5) * -side;
        const x = mid + side * (width / 2 - a);
        return [x, -0.003, z, c, floorLight(x, z)];
      });
    }
  }
  for (let i = 0; i < 720; i++) {
    const x = range(-0.42, 19.42),
      z = range(1.45, south - 0.04);
    if (hypot(x - mid, z - 4.02) < 1.55) continue;
    const r = range(0.009, 0.041),
      a = range(0, tau);
    const c = coast(x, z) > 1.6 ? pick([0xe5bb80, linen, 0xf3c899]) : pick([0x9cdacb, 0x419e9a, 0x74c4ab]);
    const row = seq(4, (j) => {
      const t = a + j * half,
        dx = r * cos(t),
        dz = -r * 0.62 * sin(t);
      return vertex(c, x + dx + 0.55 * dz, -0.004, z + dz, 0, 1, 0, floorLight(x, z));
    });
    quad(...row);
  }
  finish("Ground shell and sea glass", true);

  // Low-contrast shell inlay: a shoal bending towards the compass. Keep the
  // open floor quiet beneath the actors and reserve strong reds for the lane.
  for (const s of both) {
    for (let j = 0; j < 9; j++) {
      const t = j / 8,
        x = mid + s * (2.07 + 3.06 * t);
      const z = 3.8 + 0.587 * sin(t * 5.1 - 0.46) + 0.236 * cos(j * 4);
      const size = 0.59 + 0.34 * cos(j * 4.1);
      at(
        x,
        0.002,
        z,
        () => {
          const curve = (u) => 0.018 * sin(PI * 1.5 * u);
          patch(10, 2, (u, v) => {
            const f = 0.011 + 0.083 * sin(PI * u) ** 0.81;
            return [
              (u - 0.5) * 0.369,
              curve(u) + (2 * v - 1) * f,
              0,
              mix(0xfcdea9, 0xc1ae80, 0.52 + 0.276 * sin(u * PI)),
              1.13 + 0.27 * v,
            ];
          });
          for (const k of both)
            enamel(0xc7ae78, 0, [
              [-0.183, 0],
              [-0.296, 0.083 * k],
              [-0.281, 0],
            ]);
          enamel(linen, 0.004, [
            [0.064, 0.026],
            [0.091, 0.043],
            [0.124, 0.012],
            [0.072, 0],
          ]);
        },
        s < 0 ? 0 : PI,
        -half,
        Math.atan(0.772 * cos(t * 5.1 - 0.46)),
        size,
      );
    }
  }
  for (const { x, z } of islands) {
    for (const [r, w, c] of [
      [0.49, 0.056, teal],
      [0.563, 0.034, bronze],
      [0.615, 0.021, linen],
    ])
      patch(36, 1, (u, v) => {
        const a = tau * u,
          d = r + w * (1 - v);
        const i = x + d * sin(a),
          j = z + d * cos(a);
        return [i, 0.002, j, c, floorLight(i, j)];
      });
  }
  finish("Pearl shoals and pedestal inlays", true);

  function compass() {
    const z = 4.02;
    function band(r0, r1, y, c) {
      patch(80, 1, (u, v) => {
        const a = u * tau,
          r = r1 - v * (r1 - r0);
        return [mid + r * sin(a), y, z + r * cos(a), c, 1.12 + 0.11 * sin(a * 3)];
      });
    }
    band(0.221, 1.5, -0.001, 0xc1dfbd);
    band(1.445, 1.48, 0.002, brass);
    band(1.215, 1.423, 0.002, marine);
    band(1.145, 1.202, 0.002, teal);
    band(0.86, 0.904, 0.002, teal);
    band(0.76, 0.851, 0.002, linen);
    at(
      mid,
      0,
      z,
      () => {
        for (let j = 0; j < 48; j++) {
          const t = (tau * j) / 48;
          at(
            0,
            0,
            0,
            () => {
              const w = j % 6 ? 0.015 : 0.057,
                r = j % 6 ? 1.293 : 1.233;
              enamel(j % 6 ? foam : gilt, 0.005, [
                [-w, 1.39],
                [w, 1.39],
                [w * 0.66, r],
                [-w * 0.66, r],
              ]);
              if (j % 6) return;
              const major = j % 12 === 0,
                l = major ? 1.196 : 0.84;
              enamel(linen, 0.004, [
                [-0.207, 0.35],
                [0, l + 0.02],
                [0.207, 0.35],
                [0, 0.19],
              ]);
              enamel(major ? marine : bronze, 0.006, [
                [0, 0.205],
                [-0.183, 0.348],
                [0, l],
              ]);
              enamel(major ? jade : brass, 0.006, [
                [0, 0.205],
                [0.183, 0.348],
                [0, l],
              ]);
            },
            0,
            0,
            t,
          );
        }
      },
      0,
      -half,
    );
    // Set concentric inlays just under the field's .012 boot offset.
    for (const [r, h, c] of [
      [0.32, 6, marine],
      [0.261, 7, gilt],
      [0.186, 8, coral],
      [0.106, 9, linen],
    ]) {
      const y = h / 768;
      fan(
        vertex(c, mid, y, z, 0, 1, 0),
        seq(28, (i) => vertex(c, mid + r * sin((tau * i) / 28), y, z + r * cos((tau * i) / 28), 0, 1, 0)),
      );
    }
  }
  compass();
  // Double ticket lane. Keep the entire trigger row, down to the edge of
  // both counters, flush with the soles. Arrows sit on the actual exits.
  const runner = (c, y, w, l, r) => slab(c, mid, y, 8.56 - l / 2, w, 0.006, l, r, 0.0016);
  runner(wine, -0.007, 1.942, 2.99, 0.28);
  runner(coral, -0.003, 1.867, 2.938, 0.25);
  runner(gilt, 0.001, 1.765, 2.88, 0.214);
  runner(0xd3433d, 0.005, 1.69, 2.84, 0.195);
  for (const x of [9, 10]) {
    for (const z of [8.1, 8.3])
      at(
        x,
        0.011,
        z,
        () => {
          for (const s of both)
            enamel(linen, 0, [
              [0, -0.094],
              [s * 0.224, 0.066],
              [s * 0.224, 0.153],
              [0, -0.005],
            ]);
        },
        0,
        -half,
      );
    for (const z of [5.97, 6.51, 7.05, 7.59])
      at(x + (x - mid) * 0.44, 0.011, z, () => star(0, 0, 0, 0.077, gilt, 4), 0, -half);
  }
  finish("Compass rose and admission carpet", true);

  // Cut the gunwale down below the sightline as it comes towards the player.
  for (const s of both) {
    const x = mid + s * (width / 2 + 0.15),
      a = mid + s * 5.61;
    for (const [y, h, w, c] of [
      [0.121, 0.24, 0.195, marine],
      [0.242, 0.048, 0.216, brass],
      [0.302, 0.085, 0.242, oak],
    ]) {
      slab(c, x, y, 4.06, w, h, 9.206, 0.048);
      slab(c, a, y * 0.43, 8.641, 9.081, h * 0.43, w, 0.048);
    }
    for (let i = 0; i < 6; i++) {
      const z = 1.41 + i * 1.388;
      disc(rosewood, x, 0.251, z, 0.14, 0.279, 10);
      disc(brass, x, 0.394, z, 0.143, 0.059, 10);
      disc(gilt, x, 0.431, z, 0.089, 0.028, 10);
      if (i < 5)
        tube(
          honey,
          seq(9, (j) => [x, 0.358 - 0.136 * sin((PI * j) / 8), z + (1.388 * j) / 8]),
          0.029,
        );
    }
    for (let i = 0; i < 7; i++) {
      const k = mid + s * (1.126 + i * 1.445);
      slab(rosewood, k, 0.097, 8.641, 0.211, 0.246, 0.228);
      slab(brass, k, 0.223, 8.641, 0.237, 0.054, 0.263);
    }
    finish("Gallery rail");
  }
  slab(bronze, mid, -0.021, 8.624, 2.058, 0.055, 0.141);
  for (const x of [9, 10]) slab(brass, x, 0.006, 8.613, 0.913, 0.024, 0.088);
  finish("Street threshold");

  // Folded leaves. The ridge twists as the blade unfurls away from its stem.
  function blade(x, y, z, angle, reach, h, w, base, tip, droop = 0.25) {
    at(
      x,
      y,
      z,
      () => {
        patch(2, 6, (u, v) => {
          const s = 2 * u - 1,
            width = w * (0.04 + sin(PI * v) ** 0.7);
          const bend = reach * v * v,
            twist = 0.36 * sin(4 * v + angle);
          return [
            width * s + 0.08 * reach * sin(5 * v),
            h * (v - droop * v ** 4) + width * (s * twist - 0.31 * abs(s)),
            bend - width * (0.38 * abs(s) + s * twist),
            mix(base, tip, v * v),
            0.71 + 0.32 * v + 0.21 * (1 - abs(s)),
          ];
        });
      },
      angle,
    );
  }
  function garden(x, z, size) {
    at(
      x,
      0,
      z,
      () => {
        turn(
          marine,
          0,
          0,
          0,
          [
            [0, 0.253],
            [0.07, 0.28],
            [0.128, 0.248],
            [0.491, 0.347, teal],
            [0.56, 0.318, jade],
            [0.59, 0.354, brass],
            [0.651, 0.356, gilt],
            [0.66, 0.298, plum],
          ],
          18,
        );
        arc(brass, 0, 0.226, 0, 0.278, 0.019);
        arc(surf, 0, 0.476, 0, 0.346, 0.015);
        for (let j = 0; j < 18; j++) {
          const t = j * 2.4,
            f = j / 17;
          blade(
            0.07 * sin(t),
            0.61,
            0.07 * cos(t),
            t,
            0.55 - 0.42 * f,
            range(0.56, 0.87) + 0.61 * f,
            range(0.074, 0.142),
            pick([spruce, 0x1a7758, 0x117467]),
            pick([0x7eee82, 0xc1de46, 0x7fcf49, 0x32d7a1]),
            0.53 - 0.48 * f,
          );
        }
        for (let i = 0; i < 4; i++) {
          const a = i * 2.4,
            x = 0.31 * cos(a),
            z = 0.28 * sin(a),
            h = 1.21 + 0.19 * cos(3 * a);
          tube(
            0x609a40,
            [
              [0, 0.63, 0],
              [x * 0.4, h - 0.21, z * 0.75],
              [x, h, z],
            ],
            0.016,
            5,
          );
          at(
            x,
            h,
            z,
            () => {
              for (let j = 0; j < 3; j++)
                blade(0, 0, 0, (tau * j) / 3, 0.119, 0.24, 0.063, coral, gilt, 0.08);
            },
            a,
            0.39,
          );
        }
      },
      0,
      0,
      0,
      size,
    );
  }
  // A deep reef behind the brass mullions. Depth comes from overlapping
  // silhouettes, a raked caustic wash and shoals on separate focal planes.
  function fish(x, y, z, size, c, dir) {
    at(
      x,
      y,
      z,
      () => {
        oval(c, 0, 0, 0, 0.158, 0.086, 0.047, 9, 5);
        enamel(c, 0, [
          [-0.1, 0],
          [-0.248, 0.083],
          [-0.222, -0.074],
        ]);
        enamel(peach, 0, [
          [-0.108, 0.048],
          [-0.082, 0.124],
          [0.053, 0.057],
        ]);
        enamel(mix(c, linen, 0.55), dir * 0.048, [
          [-0.01, 0],
          [-0.096, -0.047],
          [-0.047, 0.009],
        ]);
        oval(ink, 0.085, 0.018, dir * 0.038, 0.018, 0.018, 0.012, 6, 3);
      },
      dir < 0 ? PI : 0,
      0,
      0.11 * sin(x * 4),
      size,
    );
  }
  function manta(x, y, z, size) {
    at(
      x,
      y,
      z,
      () => {
        tube(navy, [
          [-0.28, 0, 0, 0.057],
          [-0.73, 0.019, 0, 0.036],
          [-1.19, 0.209, 0, 0.023],
          [-1.65, 0.207, 0, 0.014],
          [-2.09, 0.059, 0, 0.005],
        ]);
        for (const s of both) {
          patch(14, 10, (u, v) => {
            if (s < 0) u = 1 - u;
            const w = sin(half * v);
            const tail = -0.58 + 0.72 * w ** 0.7 - 0.52 * w ** 3;
            const nose = 0.53 + 0.12 * sin(v * PI) - 0.886 * w ** 4;
            const light = 0.81 + 0.17 * cos(v * PI) + 0.14 * sin(u * PI);
            return [
              tail + (nose - tail) * u,
              s * (0.043 + 0.905 * v + 0.08 * sin(v * 5)) - 0.1 * v,
              0.016 + 0.211 * (1 - w) * sin(u * PI) + 0.118 * v * v,
              mix(navy, 0x349ab8, u ** 2),
              light,
            ];
          });
          tube(
            marine,
            [
              [0.37, s * 0.077, 0.061, 0.104],
              [0.503, s * 0.15, 0.048, 0.068],
              [0.72, s * 0.17, 0.065, 0.017],
            ],
            0.04,
            8,
          );
          oval(gilt, 0.427, s * 0.114, 0.137, 0.041, 0.028, 0.023, 7, 4);
          oval(ink, 0.439, s * 0.113, 0.154, 0.017, 0.018, 0.012, 6, 3);
          for (let i = 0; i < 8; i++) {
            const t = i / 8;
            oval(
              0x7fe5da,
              0.28 - 0.33 * t * t,
              s * (0.23 + 0.451 * t),
              0.205 - 0.138 * t,
              0.024,
              0.023,
              0.012,
              6,
              3,
            );
          }
        }
        oval(marine, -0.025, 0, 0.057, 0.535, 0.173, 0.182, 12, 7);
        tube(0x4bbdc2, [
          [-0.57, 0, 0.061, 0.013],
          [-0.19, 0, 0.233, 0.023],
          [0.187, 0, 0.212, 0.011],
        ]);
      },
      0,
      -0.3,
      -0.13,
      size,
    );
  }
  function reef(left, right, scene) {
    const x = (left + right) / 2,
      w = right - left;
    slab(spruce, x, 1.91, -0.266, w + 0.084, 3.85, 0.394, 0.069);
    patch(Math.ceil(w * 10), 17, (u, v) => {
      const a = w * u + left,
        h = 0.46 + v * 3.18;
      const wave = sin(a * 4.9 - h * 2.25) + 0.5 * sin(a * 10.7 - h * 4.8) + 0.38 * cos(a * 16 - h * 7);
      // Narrow shafts fork under the moving surface, fading into the reef.
      const ray = a - 0.48 * h + 0.059 * sin(5 * a + h);
      const light = cos(ray * 3.6) + 0.53 * sin(ray * 8.3 + scene) + 0.22 * cos(14 * ray);
      const glow = 0.87 + 0.09 * wave + v * (0.17 + 0.48 * max(0, light - 0.36));
      const tint = mix(mix(0x15345e, 0x106195, v * 1.52), 0x50efda, clamp(v ** 2 + 0.117 * light * v));
      return [a, h, -0.052, tint, glow];
    });
    for (let k = 0; k < 3; k++) {
      patch(44, 3, (u, v) => {
        const a = left + u * w;
        const ripple = 0.115 * cos(3 * a + k) + 0.19 * sin(1.96 * a + k * 4) + 0.136 * cos(5 * a + k * 13);
        return [
          a,
          0.53 + v * (1.04 - 0.196 * k + ripple),
          -0.031 + 0.028 * k,
          mix(ink, [0x246589, 0x175378, spruce][k], v),
        ];
      });
    }
    for (let i = 0; i < 7; i++) {
      const a = range(left + 0.48, right - 0.48);
      for (let j = 0; j < 4; j++) {
        const h = range(0.48, 1.47);
        blade(
          a,
          0.95,
          0.077,
          range(-1.01, 1.01),
          range(0.17, 0.37),
          h,
          0.112,
          marine,
          pick([teal, jade, 0x288b90]),
          0.13,
        );
      }
    }
    for (let i = 0; i < 4; i++) {
      const a = range(left + 0.4, right - 0.4);
      for (let j = 0; j < 5; j++) {
        const r = range(0.021, 0.056);
        const xx = a + 0.176 * sin(j + i),
          yy = range(1.48, 1.96) + 0.319 * j;
        if (j % 2) hoop(0x76eada, xx, yy, 0.074, r, 0.009, 0, tau, 9);
        else oval(ice, xx, yy, 0.076, r * 0.51, r * 0.54, 0.016, 6, 4);
      }
    }
    if (scene === 1) manta(x + 0.7, 2.527, 0.099, 1.084);
    for (let j = 0; j < 11; j++) {
      const large = j < 4,
        t = j * 0.925;
      const a = x + (scene === 1 ? -2.085 + 0.656 * sin(t) : w * 0.328 * sin(t));
      const y = (scene === 1 ? 2.4 : 2.47 + 0.251 * cos(t * 1.87)) + 0.447 * cos(t + 0.58 * j);
      fish(
        a,
        y,
        0.153,
        large ? 1.36 : range(0.56, 0.98),
        large ? pick([gilt, coral, honey]) : foam,
        scene === 2 ? -1 : 1,
      );
    }
    // Rounded arch under the cap, with inset pinstripes and bolted spandrels.
    const arch = (u) => 3.58 - 0.92 * abs(2 * u - 1) ** 5;
    patch(48, 2, (u, v) => [left + w * u, arch(u) + (3.819 - arch(u)) * v, 0.198, mix(teal, spruce, v)]);
    for (const [d, r, c] of [
      [-0.033, 0.036, gilt],
      [0.054, 0.067, bronze],
      [0.132, 0.022, brass],
    ])
      tube(
        c,
        seq(49, (i) => [left + (w * i) / 48, arch(i / 48) + d, 0.223]),
        r,
        8,
      );
    for (const [y, h, d, c] of [
      [3.751, 0.1, 0.62, oak],
      [3.812, 0.069, 0.67, gilt],
      [3.906, 0.16, 0.734, rosewood],
      [3.998, 0.088, 0.79, honey],
      [0.48, 0.968, 1.523, marine],
      [0.995, 0.1, 1.598, brass],
      [1.078, 0.092, 1.674, oak],
    ])
      slab(c, x, y, y < 2 ? 0.301 : -0.005, w + 0.12, h, d, 0.045);
    // Bullnose cap with a recessed mahogany strip and brass fasteners.
    slab(rosewood, x, 4.044, -0.006, w - 0.17, 0.032, 0.529, 0.108);
    slab(oak, x, 4.061, -0.01, w - 0.266, 0.028, 0.444, 0.094);
    for (const s of both) {
      const bolt = x + s * (w * 0.5 - 0.347);
      disc(bronze, bolt, 4.079, 0, 0.113, 0.024, 10);
      disc(gilt, bolt, 4.101, 0, 0.075, 0.029, 8);
      slab(brass, x, 4.052, 0.329 * s, w - 0.058, 0.023, 0.04, 0.016);
      tube(
        honey,
        seq(21, (i) => [
          x + (i / 20 - 0.5) * (w - 1.16),
          4.076,
          s * (0.087 + 0.035 * sin(i * 0.567) + 0.02 * sin(i * 1.66)),
          0.004 + 0.01 * sin((i * PI) / 20),
        ]),
        0.012,
        5,
      );
    }
    for (const offset of [-1, 1]) {
      const px = x + offset * (w / 2 - 0.323);
      button(bronze, px, 3.556, 0.23, 0.094, 0.034, 10);
      button(gilt, px, 3.556, 0.254, 0.062, 0.029, 8);
    }
    finish(["Western reef", "Manta gallery", "Eastern reef"][scene]);
  }
  reef(-0.5, 4.92, 0);
  reef(7.08, 14.46, 1);
  reef(14.46, 19.5, 2);
  for (const x of [-0.395, 4.912, 7.088, 14.46, 19.395]) {
    slab(rosewood, x, 2.007, 0.069, 0.331, 3.914, 0.734, 0.091);
    slab(oak, x, 2.272, 0.423, 0.208, 2.92, 0.114, 0.044);
    for (const [y, h, w, c] of [
      [1.191, 0.16, 0.451, bronze],
      [1.315, 0.092, 0.419, brass],
      [3.419, 0.088, 0.406, brass],
      [3.58, 0.238, 0.487, oak],
      [3.747, 0.091, 0.562, gilt],
    ])
      slab(c, x, y, 0.103, w, h, 0.853, 0.067);
    // Amber coach lantern in a brass cage.
    tube(
      bronze,
      [
        [x, 2.999, 0.437],
        [x, 3.131, 0.624],
        [x, 3.113, 0.773],
        [x, 3.021, 0.822],
      ],
      0.032,
    );
    turn(
      gilt,
      x,
      2.705,
      0.82,
      [
        [-0.312, 0.067, bronze],
        [-0.246, 0.154, brass],
        [-0.175, 0.143, honey],
        [0.091, 0.176, linen, 1.65],
        [0.141, 0.174, gilt],
        [0.189, 0.212, bronze],
        [0.285, 0.077, brass],
        [0.321, 0.059],
      ],
      8,
    );
    for (let j = 0; j < 4; j++) {
      const a = (tau * (j + 0.5)) / 4;
      tube(
        bronze,
        [
          [x + 0.149 * sin(a), 2.481, 0.82 + 0.149 * cos(a)],
          [x + 0.187 * sin(a), 2.88, 0.82 + 0.187 * cos(a)],
        ],
        0.013,
        5,
      );
    }
    finish("Reef lantern");
  }
  for (const x of [0.238, 4.544, 7.537, 14.797, 18.813]) {
    const size = x < 1 || x > 18 ? 1.056 : 0.806;
    at(x, 1.122, 0.723, () => garden(0, 0, size));
    finish("Conservatory foliage");
  }

  // The stair tile itself is a landing. The first riser is behind its
  // northern edge, in the blocked row. No lintel crosses the camera ray.
  at(stair.x, 0, stair.z, () => {
    slab(navy, 0, 0.702, -2.306, 2.031, 1.404, 0.648);
    slab(rosewood, 0, 0.023, -1.274, 1.993, 0.066, 1.508);
    for (let j = 0; j < 9; j++) {
      const z = -0.643 - j * 0.172,
        y = 0.166 * (j + 1);
      slab(oak, 0, y - 0.098, z, 1.594, 0.19, 0.198);
      slab(honey, 0, y - 0.026, z, 1.631, 0.067, 0.208);
      slab(wine, 0, y - 0.101, z + 0.013, 1.047, 0.183, 0.204);
      slab(red, 0, y, z + 0.011, 1.032, 0.031, 0.203);
      slab(brass, 0, y - 0.142, z + 0.119, 1.082, 0.027, 0.032, 0.008);
    }
    // Recessed upper landing. The run continues out of view between posts.
    slab(marine, 0, 2.19, -2.74, 2.055, 1.43, 0.291);
    panel(ink, 0, 2.087, -2.581, 1.539, 1.254, 0.101, 0.203);
    slab(oak, 0, 1.419, -2.306, 2.018, 0.135, 0.676, 0.033);
    slab(wine, 0, 1.494, -2.35, 1.031, 0.031, 0.47);
    for (let j = 0; j < 4; j++)
      slab(mix(honey, plum, j * 0.3), 0, 1.535 + j * 0.114, -2.344 - 0.048 * j, 1.153, 0.116, 0.105);
    for (const s of both) {
      slab(rosewood, s * 0.834, 2.164, -2.248, 0.337, 1.509, 0.612, 0.052);
      slab(brass, s * 0.834, 2.817, -2.248, 0.379, 0.096, 0.654, 0.058);
      slab(honey, s * 0.834, 2.909, -2.248, 0.406, 0.098, 0.681, 0.066);
      slab(teal, 0.848 * s, 0.449, -0.788, 0.639, 0.897, 2.426, 0.076);
      slab(oak, 0.848 * s, 0.929, -0.764, 0.656, 0.11, 2.489, 0.093);
      panel(marine, 0.848 * s, 0.476, 0.418, 0.478, 0.694, 0.065, 0.094);
      panel(brass, 0.848 * s, 0.457, 0.441, 0.391, 0.559, 0.05, 0.071);
      panel(spruce, 0.848 * s, 0.457, 0.466, 0.336, 0.504, 0.033, 0.063);
      star(0.848 * s, 0.479, 0.489, 0.143, gilt, 8, 0.412);
      for (const y of [0.107, 0.855]) slab(brass, s * 0.848, y, 0.302, 0.635, 0.058, 0.381, 0.062);
      for (let i = 0; i < 4; i++) {
        const z = 0.256 - i * 0.684;
        const rail = 1.33 + 0.649 * max(0, -0.396 - z);
        disc(bronze, s * 0.741, (rail + 0.913) / 2, z, 0.059, rail - 0.913, 9);
        disc(brass, s * 0.741, rail - 0.074, z, 0.095, 0.108, 10);
      }
      tube(
        rosewood,
        [
          [s * 0.741, 1.323, 0.321],
          [s * 0.741, 1.342, -0.396],
          [s * 0.741, 2.32, -1.905],
        ],
        0.083,
        9,
      );
      oval(brass, s * 0.741, 1.417, 0.312, 0.119);
      tube(
        gilt,
        [
          [s * 0.741, 1.397, 0.29],
          [s * 0.741, 1.42, -0.385],
          [s * 0.741, 2.397, -1.9],
        ],
        0.019,
      );
      for (const z of [0.164, 0.364])
        at(
          0,
          0.004,
          z,
          () =>
            enamel(brass, 0, [
              [0, 0.106],
              [s * 0.253, -0.048],
              [s * 0.253, -0.141],
              [0, 0.001],
            ]),
          0,
          -half,
        );
    }
    // Enamel "2F" on a pitched plaque to the right of the portal.
    at(
      0.853,
      1.727,
      -0.382,
      () => {
        panel(brass, 0, 0, 0, 0.578, 0.377, 0.079, 0.082);
        panel(marine, 0, 0, 0.046, 0.513, 0.321, 0.038, 0.066);
        tube(
          linen,
          [
            [-0.183, 0.057, 0.078],
            [-0.131, 0.102, 0.078],
            [-0.056, 0.084, 0.078],
            [-0.056, 0.036, 0.078],
            [-0.179, -0.091, 0.078],
            [-0.038, -0.091, 0.078],
          ],
          0.023,
        );
        tube(
          linen,
          [
            [0.044, -0.104, 0.078],
            [0.044, 0.091, 0.078],
            [0.188, 0.091, 0.078],
          ],
          0.023,
        );
        tube(
          linen,
          [
            [0.044, 0.003, 0.078],
            [0.159, 0.003, 0.078],
          ],
          0.021,
        );
      },
      0,
      -0.343,
    );
    disc(bronze, 0.853, 1.302, -0.382, 0.045, 0.733, 9);
  });
  finish("Stairs to Oceanic Museum 2F");

  // One continuous bent counter per booth. The small inside radii are
  // concave so the two staff tiles and both open backs are unobstructed.
  function counterTop(x, c, y, h, inset) {
    const a = 1.975 - inset,
      b = 1.065 + inset,
      front = 1.439 - inset;
    const path = [
      [-a, front],
      [-a, -front],
      [a, -front],
      [a, front],
      [b, front],
      [b, -0.576 - inset],
      [-b, -0.576 - inset],
      [-b, front],
    ];
    const rim = [];
    path.forEach(([u, v], i) => {
      const last = path[(i + 7) % 8],
        next = path[(i + 1) % 8];
      const ax = Math.sign(u - last[0]),
        az = Math.sign(v - last[1]);
      const bx = Math.sign(next[0] - u),
        bz = Math.sign(next[1] - v);
      const dir = ax * bz - az * bx,
        radius = dir < 0 ? 0.044 + inset : 0.19 - inset;
      for (let j = 0; j <= 4; j++) {
        const t = (j * half) / 4,
          nx = az * cos(t) + bz * sin(t),
          nz = -ax * cos(t) - bx * sin(t);
        rim.push([u + radius * (-ax + bx + dir * nx), v + radius * (-az + bz + dir * nz), nx, nz]);
      }
    });
    const round = min(h * 0.32, 0.024);
    const ring = (dy, r, k, up) =>
      rim.map(([u, v, nx, nz]) =>
        vertex(c, x + u - r * nx, y + dy, 7 + v - r * nz, up ? 0 : nx, up, up ? 0 : nz, k),
      );
    const foot = ring(0, round, 0.72, -1),
      low = ring(round, 0, 0.78, 0);
    const lip = ring(h - round, 0, 0.99, 0),
      top = ring(h, round, 1.1, 1);
    strip(low, foot);
    strip(lip, low);
    strip(top, lip);
    const outline = rim.map(([u, v, nx, nz]) => new T.Vector2(u - round * nx, v - round * nz));
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(outline, []))
      index.push(top[d], top[b], top[a], foot[a], foot[b], foot[d]);
  }
  function lifeRing(x, y, z, r) {
    hoop(linen, x, y, z, r, r * 0.245, 0, tau, 28);
    for (let j = 0; j < 4; j++) {
      const a = j * half + 0.78;
      hoop(red, x, y, z, r, r * 0.266, a - 0.289, a + 0.289, 5);
    }
  }
  function price() {
    panel(bronze, 0, 0, 0, 0.659, 0.34, 0.104, 0.077);
    panel(gilt, 0, 0, 0.045, 0.62, 0.309, 0.047, 0.061);
    panel(marine, 0, 0, 0.079, 0.574, 0.266, 0.038, 0.047);
    // Raised admission price on the mechanical register.
    for (const stroke of [
      [
        [-0.234, -0.089],
        [-0.234, 0.09],
        [-0.139, 0.09],
        [-0.119, 0.058],
        [-0.138, 0.016],
        [-0.234, 0.016],
      ],
      [
        [-0.262, -0.012],
        [-0.134, -0.012],
      ],
      [
        [-0.262, -0.048],
        [-0.134, -0.048],
      ],
      [
        [0.044, 0.089],
        [-0.058, 0.089],
        [-0.062, 0.011],
        [0.02, 0.011],
        [0.055, -0.027],
        [0.038, -0.082],
        [-0.063, -0.082],
      ],
      [
        [0.138, 0.085],
        [0.203, 0.085],
        [0.229, 0.049],
        [0.229, -0.042],
        [0.2, -0.088],
        [0.138, -0.088],
        [0.109, -0.048],
        [0.109, 0.046],
        [0.138, 0.085],
      ],
    ])
      tube(
        linen,
        stroke.map(([x, y]) => [x, y, 0.11]),
        0.016,
        5,
      );
  }
  function register(s) {
    slab(plum, 0, 0.049, 0, 0.703, 0.093, 0.565, 0.068);
    slab(bronze, 0, 0.122, 0, 0.671, 0.07, 0.523, 0.072);
    slab(teal, 0, 0.2, -0.034, 0.647, 0.179, 0.405, 0.105);
    slab(spruce, 0, 0.281, -0.087, 0.611, 0.164, 0.297, 0.075);
    for (const i of both) disc(brass, i * 0.21, 0.382, -0.112, 0.027, 0.17, 8);
    at(0, 0.566, -0.121, price, 0, -0.548);
    at(
      0,
      0.213,
      0.167,
      () => {
        slab(brass, 0, 0, 0, 0.565, 0.062, 0.218, 0.045);
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 6; i++)
            disc(i === 5 ? coral : linen, (i - 2.5) * 0.088, 0.051, (j - 0.5) * 0.093, 0.031, 0.042, 7);
      },
      0,
      0.425,
    );
    tube(
      brass,
      [
        [s * 0.289, 0.192, -0.007],
        [s * 0.393, 0.198, -0.007],
        [s * 0.393, 0.337, 0.118],
      ],
      0.023,
    );
    oval(red, s * 0.393, 0.337, 0.118, 0.052);
  }
  function lamp() {
    turn(
      bronze,
      0,
      0,
      0,
      [
        [0, 0.18],
        [0.045, 0.181, brass],
        [0.071, 0.124],
        [0.114, 0.063, gilt],
        [0.177, 0.051],
      ],
      14,
    );
    tube(
      brass,
      [
        [0, 0.16, 0],
        [0, 0.48, 0],
        [0, 0.571, 0.041],
        [0, 0.605, 0.148],
        [0, 0.59, 0.22],
        [0, 0.524, 0.275],
      ],
      0.028,
      8,
    );
    oval(gilt, 0, 0.498, 0.269, 0.047);
    oval(linen, 0, 0.375, 0.269, 0.174, 0.073, 0.114);
    at(
      0,
      0.401,
      0.269,
      () => {
        patch(12, 6, (u, v) => {
          const a = (0.5 - v) * PI;
          const r = 0.162 * (0.75 + 0.25 * sin(PI * u) ** 0.3);
          return [
            (u - 0.5) * 0.488,
            r * cos(a),
            r * sin(a),
            mix(spruce, 0x41eeb2, v),
            0.98 + 0.07 * cos(u * 13 * PI),
          ];
        });
        for (const s of both)
          tube(
            gilt,
            seq(13, (i) => [
              (i / 12 - 0.5) * 0.488,
              0,
              s * 0.162 * (0.75 + 0.25 * sin((i * PI) / 12) ** 0.3),
            ]),
            0.013,
          );
      },
      0,
      0.194,
    );
  }
  function ticket(x, y, z, yaw, c) {
    at(
      x,
      y,
      z,
      () => {
        panel(linen, 0, 0, 0, 0.263, 0.131, 0.024, 0.017);
        enamel(c, 0.015, [
          [-0.115, -0.052],
          [-0.051, -0.052],
          [-0.051, 0.052],
          [-0.115, 0.052],
        ]);
        for (let i = 0; i < 3; i++) {
          const v = 0.031 - i * 0.031;
          enamel(i === 0 ? c : bronze, 0.015, [
            [-0.028, v],
            [0.089, v],
            [0.089, v + 0.01],
            [-0.028, v + 0.01],
          ]);
        }
      },
      yaw,
      -half,
    );
  }
  function bell() {
    disc(plum, 0, 0.019, 0, 0.122, 0.039);
    turn(brass, 0, 0, 0, [
      [0.037, 0.096],
      [0.058, 0.1],
      [0.105, 0.082],
      [0.131, 0.055, gilt],
      [0.137, 0.021],
    ]);
    disc(bronze, 0, 0.153, 0, 0.016, 0.064, 8);
    oval(gilt, 0, 0.183, 0, 0.039, 0.018, 0.039);
  }
  for (const s of both) {
    const x = mid + s * 3,
      outer = x + s * 1.5,
      inner = x - s * 1.5;
    let level = 0;
    for (const [c, h, d] of [
      [plum, 0.109, 0.04],
      [brass, 0.039, 0.06],
      [teal, 0.44, 0.095],
      [rosewood, 0.091, 0.041],
      [brass, 0.044, 0.014],
      [oak, 0.09, 0],
      [0xffbd6f, 0.049, 0.015],
    ]) {
      counterTop(x, c, level, h, d);
      level += h;
    }
    for (const u of [inner, outer]) {
      panel(spruce, u, 0.361, 8.351, 0.57, 0.364, 0.043, 0.078);
      panel(marine, u, 0.361, 8.381, 0.511, 0.306, 0.034, 0.053);
      lifeRing(u, 0.364, 8.419, 0.136);
      for (const side of both) {
        for (let j = 0; j < 5; j++) {
          const v = 5.907 + j * 0.536;
          at(
            u + side * 0.389,
            0.362,
            v,
            () => {
              panel(spruce, 0, 0, 0, 0.428, 0.328, 0.036, 0.069);
              panel(marine, 0, 0, 0.021, 0.36, 0.271, 0.03, 0.064);
              button(brass, 0, 0, 0.055, 0.033, 0.021, 7);
            },
            side * half,
          );
        }
      }
      slab(0xe9954d, u, 0.867, 7, 0.701, 0.015, 2.526, 0.179);
      slab(0xffc980, u, 0.878, 7, 0.635, 0.015, 2.457, 0.157);
    }
    slab(honey, x, 0.868, 6, 2.776, 0.016, 0.595, 0.111);
    slab(0xffce89, x, 0.879, 6, 2.701, 0.014, 0.543, 0.083);
    at(inner, 0.889, 6.118, () => register(s), -0.15 * s);
    at(outer, 0.887, 5.945, lamp, -0.57 * s);
    at(inner, 0.888, 7.525, bell);
    // Ticket fan, tear-off stock and a green leather admissions ledger.
    for (let i = 0; i < 3; i++)
      ticket(
        inner - s * 0.065 + i * 0.064 * s,
        0.909 + i * 0.026,
        6.889 + 0.024 * i,
        s * (0.67 - i * 0.427),
        coral,
      );
    for (let i = 0; i < 2; i++) {
      const a = outer + 0.115 * (i ? 1 : -1);
      disc(linen, a, 0.972, 7.589, 0.112, 0.171, 12);
      disc(oak, a, 1.059, 7.589, 0.051, 0.009, 10);
      disc(plum, a, 1.064, 7.589, 0.025, 0.01, 8);
      arc(i ? teal : red, a, 0.975, 7.589, 0.113, 0.019, 0, tau, 12);
    }
    at(
      x,
      0.893,
      6,
      () => {
        slab(spruce, 0, 0.034, 0, 0.663, 0.079, 0.406, 0.039);
        for (const sign of both) {
          at(
            sign * 0.146,
            0.092,
            0,
            () => {
              slab(linen, 0, 0, 0, 0.291, 0.036, 0.364, 0.024);
              at(
                0,
                0.021,
                0,
                () => {
                  for (let j = 0; j < 5; j++) {
                    const v = 0.119 - 0.056 * j,
                      w = 0.105 - 0.017 * (j % 2);
                    enamel(j === 0 ? red : bronze, 0, [
                      [-w, v],
                      [w, v],
                      [w, v + 0.014],
                      [-w, v + 0.014],
                    ]);
                  }
                },
                0,
                -half,
              );
            },
            0,
            0,
            sign * 0.09,
          );
        }
        tube(
          marine,
          [
            [0.22, 0.151, -0.133],
            [0.053, 0.131, 0.103],
          ],
          0.017,
        );
      },
      s * 0.106,
    );
    for (let i = 0; i < 3; i++) {
      const a = outer - 0.025 * i;
      slab([marine, coral, jade][i], a, 0.923 + 0.064 * i, 6.77, 0.444, 0.061, 0.621, 0.047);
      slab(linen, a, 0.93 + 0.064 * i, 6.801, 0.411, 0.038, 0.594, 0.023);
    }
    at(outer - 0.051, 1.089, 6.75, () => star(0, 0, 0, 0.141, gilt), 0, -half);
    finish(s < 0 ? "West ticket office" : "East ticket office");
  }

  // Each ROM sign gets its own sloping card. Paired samples have separate
  // pictograms for the specimen and the process that produced it.
  function placard(x, y, z, c, icon, size = 1) {
    at(
      x,
      y,
      z,
      () => {
        panel(bronze, 0, 0, 0, 0.485, 0.229, 0.048, 0.031);
        panel(gilt, 0, 0, 0.026, 0.464, 0.211, 0.021, 0.026);
        panel(linen, 0, 0, 0.039, 0.423, 0.176, 0.018, 0.019);
        button(c, -0.124, 0, 0.052, 0.068, 0.012, 12);
        at(-0.124, 0, 0.062, () => {
          if (icon === "rays") star(0, 0, 0, 0.052, linen, 6, 0.49);
          if (icon === "wave")
            for (const v of [-0.017, 0.017])
              tube(
                linen,
                seq(7, (i) => [(i - 3) * 0.014, v + 0.009 * sin(i * 1.04), 0.001]),
                0.006,
                4,
              );
          if (icon === "stone")
            enamel(linen, 0, [
              [-0.039, 0.016],
              [-0.022, 0.04],
              [0.032, 0.04],
              [0.043, 0.018],
              [0, -0.044],
            ]);
          if (icon === "current")
            tube(
              linen,
              seq(14, (i) => {
                const r = 0.047 - i * 0.0029;
                return [r * sin(i * 0.694), r * cos(i * 0.694), 0];
              }),
              0.006,
              4,
            );
          if (icon === "depth") {
            tube(
              linen,
              [
                [0, 0.048, 0],
                [0, -0.038, 0],
              ],
              0.007,
              4,
            );
            enamel(linen, 0, [
              [-0.036, -0.006],
              [0.036, -0.006],
              [0, -0.048],
            ]);
          }
          if (icon === "globe") {
            hoop(linen, 0, 0, 0, 0.043, 0.006, 0, tau, 10);
            enamel(linen, 0, [
              [-0.04, -0.007],
              [0.04, -0.007],
              [0.04, 0.007],
              [-0.04, 0.007],
            ]);
          }
        });
        for (let j = 0; j < 3; j++) {
          const u = -0.024,
            v = 0.04 - 0.041 * j,
            w = [0.174, 0.199, 0.127][j];
          enamel(j ? navy : c, 0.051, [
            [u, v],
            [u + w, v],
            [u + w, v + 0.016],
            [u, v + 0.016],
          ]);
        }
      },
      0,
      -0.841,
      0,
      size,
    );
  }
  function shell(x, y, z, size, c) {
    at(
      x,
      y,
      z,
      () => {
        const spiral = (t) => {
          const a = t * PI * 3.86,
            r = 0.101 + 0.862 * t ** 1.82;
          return [r * sin(a), r * cos(a), 0.121 * t, 0.046 + 0.256 * t * t];
        };
        tube(
          c,
          seq(46, (i) => spiral(i / 45)),
          0.12,
          8,
        );
        const ribs = size > 0.15 ? 24 : 15;
        for (let j = 0; j < ribs; j++) {
          const t = 0.58 + (0.406 * j) / (ribs - 1),
            a = t * PI * 3.86;
          const [x, y, z, r] = spiral(t);
          tube(
            mix(c, bronze, 0.36),
            seq(7, (i) => {
              const u = PI * (i / 7 - 0.42),
                d = r * sin(u);
              return [x + d * sin(a), y + d * cos(a), z + r * cos(u)];
            }),
            0.0046 / size,
            4,
          );
        }
      },
      0,
      -0.82,
      -0.51,
      size,
    );
  }
  function fossil() {
    // Eroded sandstone cast. The crests bend around one another, with
    // shadow in the troughs and pale mineral seams on the broken edge.
    at(
      0,
      0.197,
      -0.013,
      () => {
        const bed = (u, v) => {
          const x = (u - 0.5) * (1.607 + 0.071 * sin(12 * v) + 0.027 * cos(17 * v));
          const y = (v - 0.5) * (0.889 + 0.065 * cos(11 * u) + 0.046 * sin(17 * u));
          const a = 31 * v + 1.13 * sin(7 * u + 3 * v) + 0.661 * cos(14 * u - 6 * v);
          const crest = (0.5 + 0.5 * cos(a)) ** 1.45;
          return [
            x,
            y,
            0.045 + 0.066 * crest + 0.02 * sin(8 * u),
            mix(0xad623f, 0xffda90, crest),
            0.834 + 0.17 * u + 0.147 * v,
          ];
        };
        patch(27, 42, bed);
        for (const s of both) {
          patch(27, 3, (u, v) => {
            const [x, y, h] = bed(s < 0 ? u : 1 - u, (s + 1) * 0.5);
            return [x, y, -0.146 + v * (0.146 + h), v > 0.394 ? oak : bronze, 0.65 + 0.35 * v];
          });
          patch(42, 3, (u, v) => {
            const [x, y, h] = bed((s + 1) * 0.5, s > 0 ? u : 1 - u);
            return [x, y, -0.146 + v * (0.146 + h), v > 0.394 ? oak : bronze, 0.61 + 0.46 * v];
          });
        }
      },
      0,
      -0.928,
    );
    shell(-0.433, 0.259, 0.139, 0.248, linen);
    shell(0.567, 0.149, 0.294, 0.123, gilt);
    for (let j = 0; j < 3; j++) {
      const x = 0.063 + j * 0.109;
      oval(0x875040, x, 0.154, 0.281, 0.072, 0.048, 0.059, 6, 4);
      oval(sand, x, 0.176, 0.283, 0.061, 0.042, 0.047, 6, 4);
    }
  }
  function coralFan(x, y, z, h, c) {
    at(
      x,
      y,
      z,
      () => {
        const branch = (x, y, z, h, r, angle, level) => {
          const xx = x + h * sin(angle),
            yy = y + h * cos(angle);
          const a = [xx, yy, z + 0.04, r * 0.66];
          tube(c, [[x, y, z, r], [x + (xx - x) * 0.46, y + (yy - y) * 0.64, z, r * 0.81], a], r, 6);
          if (level)
            for (const s of both)
              branch(
                xx,
                yy,
                a[2],
                h * range(0.58, 0.806),
                r * 0.688,
                angle * 0.48 + s * range(0.31, 0.98),
                level - 1,
              );
          else oval(peach, xx, yy, a[2], r * 0.83, r * 0.88, r * 0.86, 6, 3);
        };
        branch(0, 0, 0, 0.329, 0.071, 0.142, 3);
      },
      0.226,
      0,
      0,
      h,
    );
  }
  function sediment() {
    const strata = [0x593b48, 0x884443, 0xe48953, 0xffd47d, 0xac5250, 0x633943, 0xc1805a, 0xffdb94];
    function profile(u, j) {
      const x = (u - 0.5) * 1.602,
        y = 0.068 * j + 0.058 * sin(5 * u + j * 0.27) + 0.027 * sin(11 * u - 0.135 * j);
      return [x, y];
    }
    for (let j = 0; j < strata.length; j++) {
      patch(28, 1, (u, v) => {
        const [x, y] = profile(u, j + v);
        return [x, y, 0.274 + 0.014 * sin(u * 29), strata[j], 0.655 + 0.401 * v];
      });
      for (const s of both)
        patch(2, 1, (u, v) => {
          const [x, y] = profile((s + 1) / 2, j + v);
          return [x, y, s * (0.274 - 0.651 * u) - 0.051, strata[j], 0.724 + 0.28 * v];
        });
    }
    patch(28, 7, (u, v) => {
      const [x, y] = profile(u, 8);
      return [x, y + 0.05 * sin(4 * v) * sin(u * 12), 0.274 + 0.014 * sin(u * 29) - v * 0.704, sand];
    });
    for (let i = 0; i < 28; i++) {
      const u = random(),
        [x, y] = profile(u, 8),
        r = range(0.018, 0.07);
      oval(pick([linen, peach, bronze]), x, y, range(-0.171, 0.278), r, r * 0.715, r * 0.79, 6, 3);
    }
    coralFan(-0.36, 0.488, -0.175, 0.66, coral);
    coralFan(-0.62, 0.5, -0.156, 0.39, peach);
    for (let i = 0; i < 5; i++)
      blade(0.127, 0.464, -0.063, range(-1.51, 0.41), 0.26, range(0.32, 0.528), 0.048, teal, jade, 0.12);
    // A split drilling core on a depth scale beside its source layers.
    for (let j = 0; j < 8; j++) disc(strata[j], 0.512, 0.526 + j * 0.071, -0.121, 0.105, 0.072, 10);
    for (const v of [0.488, 1.071]) disc(brass, 0.512, v, -0.121, 0.138, 0.058, 12);
    for (const s of both) disc(foam, 0.512 + s * 0.107, 0.778, -0.121, 0.014, 0.57, 6);
    shell(-0.067, 0.157, 0.352, 0.114, linen);
  }
  function beach() {
    // Catchment in miniature: outcrop, river, grains and a curling strand.
    slab(blue, 0, 0.05, 0, 1.755, 0.098, 0.862, 0.163);
    const shore = (u, v) => {
      const x = u * 1.558 - 0.779,
        z = 0.372 - 0.779 * v;
      const line = 0.636 + 0.082 * sin(v * 6) - 0.083 * cos(v * 3);
      const h = 0.086 + 0.16 * (1 - u) + 0.035 * sin(7 * v + 3 * u) + 0.071 * v;
      return [x * line + 0.779 * (line - 1), h, z, mix(0xffe9b9, honey, (1 - u) * 0.59)];
    };
    patch(18, 14, shore);
    patch(18, 1, (u, v) => {
      const [x, y, z] = shore(u, 0);
      return [x, 0.061 + (y - 0.061) * v, z, peach, 0.81 + 0.33 * v];
    });
    patch(1, 14, (u, v) => {
      const [x, y, z] = shore(1, v);
      return [x, y + u * (0.081 - y), z, sand, 1 - 0.25 * u];
    });
    // The inlet follows the sand line. Roll three breakers back into
    // the dark end of the glass, thinning each lip along its length.
    patch(20, 18, (u, v) => {
      const [x, , z] = shore(1, v);
      const reach = 0.847 - 5 * max(0, abs(z) - 0.28) ** 2;
      const swell = cos(18 * u + 2 * sin(v * 6));
      const rim = min(1, 20 * u, 20 * (1 - u), 18 * v, 18 * (1 - v));
      return [
        x - 0.046 + (reach - x + 0.046) * u,
        0.096 + rim * (0.009 + 0.004 * swell),
        z,
        mix(surf, 0x1557ac, u ** 0.85),
        1 + 0.13 * swell,
      ];
    });
    for (const [start, end, offset] of [
      [0, 1, 0],
      [0.03, 0.76, 0.125],
      [0.48, 0.98, 0.253],
    ]) {
      patch(5, 18, (u, v) => {
        const [x, , z] = shore(1, start + (end - start) * v);
        const curl = sin(PI * v) ** 0.6,
          lip = sin(PI * u) * curl;
        return [
          x + offset + 0.079 * u + 0.025 * sin(8 * v + offset * 21),
          0.093 + 0.046 * lip,
          z,
          mix(aqua, linen, lip ** 2 + 0.24 * (1 - u)),
        ];
      });
    }
    // A basalt needle and its worn neighbour just offshore.
    for (const [x, z, h, r] of [
      [0.619, -0.209, 0.223, 0.111],
      [0.736, -0.125, 0.091, 0.056],
    ]) {
      turn(
        ink,
        x,
        0.096,
        z,
        [
          [0, r],
          [0.21 * h, r * 0.89, marine],
          [0.79 * h, r * 0.56, 0x86505a],
          [h, r * 0.37, peach],
        ],
        6,
      );
    }
    for (const [x, z, h] of [
      [-0.561, -0.161, 0.403],
      [-0.36, -0.211, 0.566],
      [-0.136, -0.22, 0.33],
    ]) {
      turn(
        0x794854,
        x,
        0.195,
        z,
        [
          [0, 0.224],
          [h * 0.416, 0.179, 0x946157],
          [h * 0.752, 0.11, 0xcc825c],
          [h, 0.037, sand],
        ],
        7,
      );
    }
    tube(
      aqua,
      [
        [-0.291, 0.561, -0.114, 0.039],
        [-0.364, 0.338, -0.026, 0.066],
        [-0.247, 0.233, 0.067, 0.053],
        [0.018, 0.178, 0.136, 0.044],
        [0.168, 0.149, 0.153, 0.064],
        [0.266, 0.115, 0.156, 0.076],
      ],
      0.04,
    );
    tube(honey, [
      [-0.576, 0.193, 0.172, 0.043],
      [-0.606, 0.456, 0.182, 0.038],
      [-0.697, 0.708, 0.197, 0.029],
    ]);
    for (let j = 0; j < 8; j++)
      blade(-0.697, 0.693, 0.197, (tau * j) / 8, 0.256, 0.206, 0.069, spruce, j % 2 ? 0x94da46 : jade, 0.945);
    at(-0.167, 0.267, 0.256, () => star(0, 0, 0, 0.091, coral), 0, -half, 0.23);
    for (let j = 0; j < 23; j++) {
      const [x, y, z] = shore(random() * 0.949, random()),
        r = range(0.012, 0.036);
      oval(pick([linen, honey, peach]), x, y + 0.007, z, r, r * 0.67, r, 5, 3);
    }
  }
  function sounder() {
    // Brass bathymeter with a gimballed drum, weighted line and dial.
    disc(marine, 0, 0.062, 0, 0.461, 0.107, 28);
    disc(brass, 0, 0.128, 0, 0.431, 0.039, 28);
    disc(teal, 0, 0.173, 0, 0.369, 0.069, 20);
    disc(bronze, 0, 0.352, -0.086, 0.093, 0.384, 12);
    at(
      -0.108,
      0.537,
      -0.057,
      () => {
        button(rosewood, 0, 0, 0, 0.298, 0.174, 22);
        button(gilt, 0, 0, 0.084, 0.268, 0.036, 24);
        button(linen, 0, 0, 0.116, 0.229, 0.035, 24);
        for (let i = 0; i <= 12; i++) {
          const a = (i - 6) * 0.319;
          tube(
            i < 10 ? marine : red,
            [
              [0.157 * sin(a), 0.157 * cos(a), 0.142],
              [0.204 * sin(a), 0.204 * cos(a), 0.142],
            ],
            0.012,
            5,
          );
        }
        tube(
          red,
          [
            [0.062, -0.031, 0.163],
            [-0.116, 0.093, 0.163],
          ],
          0.017,
        );
        button(brass, 0, 0, 0.17, 0.041, 0.033, 10);
      },
      0,
      -0.538,
    );
    at(
      0.36,
      0.541,
      -0.018,
      () => {
        button(ink, 0, 0, 0, 0.141, 0.23);
        for (let j = 0; j < 5; j++) hoop(honey, 0, 0, j * 0.041 - 0.08, 0.144, 0.022, 0, tau, 16);
        for (const s of both) {
          button(bronze, 0, 0, s * 0.138, 0.187, 0.047);
          hoop(brass, 0, 0, s * 0.168, 0.167, 0.018, 0, tau, 14);
        }
        for (let i = 0; i < 4; i++)
          tube(
            brass,
            [
              [0, 0, 0.181],
              [0.161 * sin(half * i), 0.161 * cos(half * i), 0.181],
            ],
            0.016,
          );
        button(gilt, 0, 0, 0.197, 0.046, 0.048);
      },
      0.412,
    );
    tube(
      brass,
      [
        [0.155, 0.151, -0.131],
        [0.357, 0.287, -0.183],
        [0.303, 0.523, -0.139],
      ],
      0.043,
    );
    tube(
      linen,
      [
        [0.404, 0.672, 0.036],
        [0.606, 0.661, 0.019],
        [0.606, 0.336, 0.019],
      ],
      0.012,
    );
    turn(
      brass,
      0.606,
      0.267,
      0.019,
      [
        [-0.179, 0.013],
        [-0.039, 0.073],
        [0.058, 0.053],
        [0.113, 0.021],
      ],
      9,
    );
    // The compiler packs opaque RGB only. Describe the bell jar by its
    // rim, return edges, reflections and finial, leaving the dial visible.
    for (const r of [0.701, 0.753]) arc(r > 0.74 ? brass : foam, 0, 0.072, 0, r, 0.021, 0, tau, 34);
    for (const a of [-1.48, 1.48, 2.374, -2.374, -1.18]) {
      tube(
        a === -1.18 ? linen : ice,
        seq(14, (j) => {
          const t = (half * j) / 13,
            r = 0.72 * cos(t);
          return [sin(a) * r, 0.081 + 1.06 * sin(t), cos(a) * r, 0.006 + 0.011 * (1 - j / 14)];
        }),
        0.016,
      );
    }
    disc(bronze, 0, 1.131, 0, 0.126, 0.052, 14);
    oval(brass, 0, 1.197, 0, 0.074);
  }

  const cases = [
    [2, "Ripple-mark fossil", fossil, bronze, "wave", "current"],
    [9, "Ocean soil", sediment, red, "stone", "depth"],
    [12, "Beach sand", beach, teal, "stone", "wave"],
    [16, "Depth-measuring machine", sounder, blue, "depth", "current"],
  ];
  for (const [left, label, display, c, iconA, iconB] of cases) {
    const x = left + 0.5;
    at(x, 0, 0.799, () => {
      for (const [y, h, w, d, tint] of [
        [0.083, 0.166, 1.971, 1.29, plum],
        [0.204, 0.081, 1.925, 1.247, brass],
        [0.58, 0.716, 1.832, 1.231, marine],
        [0.946, 0.091, 1.924, 1.254, bronze],
        [1.035, 0.119, 1.977, 1.273, oak],
        [1.112, 0.066, 1.964, 1.266, brass],
        [1.155, 0.061, 1.908, 1.22, navy],
      ])
        slab(tint, 0, y, 0, w, h, d, 0.117);
      // Fluted enamel fans flare from the medallion into a scalloped rim.
      for (const side of both) {
        for (let i = 0; i < 5; i++) {
          patch(4, 4, (u, v) => {
            const t = (i + (side < 0 ? u : 1 - u)) / 5,
              rib = sin(PI * u);
            const y = 0.315 + 0.51 * t + 0.024 * rib;
            return [
              side * (0.12 + v * 0.633),
              0.589 + (y - 0.589) * (0.18 + 0.82 * v),
              0.612 + 0.041 * rib * min(1, 4 * (1 - v)),
              mix(marine, jade, 0.63 * v),
              0.81 + 0.39 * rib + 0.22 * t,
            ];
          });
        }
      }
      for (const s of both) {
        disc(bronze, s * 0.847, 0.583, 0.528, 0.084, 0.72, 10);
        for (const y of [0.281, 0.883]) disc(gilt, s * 0.847, y, 0.528, 0.094, 0.082, 10);
      }
      button(brass, 0, 0.592, 0.638, 0.187, 0.058, 16);
      button(mix(c, navy, 0.52), 0, 0.592, 0.674, 0.158, 0.029, 16);
      star(0, 0.592, 0.694, 0.131, gilt, 8, 0.48);
      slab(ice, 0, 1.191, 0, 1.867, 0.025, 1.165, 0.119);
      slab(mix(c, navy, 0.56), 0, 1.207, 0, 1.837, 0.019, 1.122, 0.114);
      at(0, 1.217, 0, display, 0, 0, 0, display === sounder ? 0.88 : 1);
      for (const s of both) placard(0.5 * s, 1.272, 0.516, c, s < 0 ? iconA : iconB, 1.24);
    });
    finish(label);
  }
  for (const [x, w] of [
    [0.79, 2.544],
    [4.236, 1.472],
    [8.005, 1.968],
    [11, 0.998],
    [14.508, 1.939],
    [18.484, 2.01],
  ]) {
    for (const [y, h, c] of [
      [0.098, 0.19, rosewood],
      [0.217, 0.057, brass],
      [0.817, 0.063, teal],
    ])
      slab(c, x, y, 1.084, w, h, 0.131, 0.029);
    for (let i = -1; i <= 1; i++) {
      const z = 1.062;
      tube(
        i ? teal : brass,
        seq(23, (j) => [x + w * (j / 22 - 0.493), 0.533 + 0.119 * sin((tau * j) / 22) + 0.081 * i, z]),
        0.015,
        5,
      );
    }
  }
  finish("Wave mouldings");

  // Hydraulics benches. A cut-away glass wall behind the fluid, with slim
  // specular strokes at the sides, keeps the experiment visible from above.
  function vessel() {
    patch(17, 6, (u, v) => {
      const a = (u - 0.5) * PI * 1.03;
      return [
        0.352 * sin(a),
        0.051 + v * 0.629,
        -0.352 * cos(a),
        mix(blue, 0x35dcea, v),
        0.76 + 0.29 * sin(a * 6),
      ];
    });
    for (const s of both) {
      disc(brass, 0.322 * s, 0.386, -0.147, 0.027, 0.773, 9);
      disc(gilt, 0.322 * s, 0.767, -0.147, 0.054, 0.053, 9);
      tube(
        ice,
        [
          [s * 0.304, 0.047, 0.176],
          [s * 0.304, 0.685, 0.176],
        ],
        0.01,
      );
      tube(linen, [
        [s * 0.262, 0.279, 0.235, 0.004],
        [s * 0.262, 0.507, 0.235, 0.014],
        [s * 0.262, 0.613, 0.235, 0.007],
      ]);
    }
    for (const [y, c, r] of [
      [0.049, teal, 0.03],
      [0.687, ice, 0.019],
      [0.726, brass, 0.022],
    ])
      arc(c, 0, y, 0, 0.351, r, 0, tau, 30);
    for (let i = 0; i < 16; i++) {
      const a = random() * tau,
        r = range(0.212, 0.329),
        s = range(0.01, 0.029);
      oval(i % 2 ? foam : ice, r * sin(a), range(0.125, 0.642), r * cos(a), s, s, s, 6, 4);
    }
  }
  function waterfall() {
    vessel();
    disc(blue, 0, 0.114, 0, 0.344, 0.128, 24);
    disc(aqua, 0, 0.184, 0, 0.343, 0.044, 24);
    // Raised spillway with a bent lip and strands of water around the float.
    tube(
      bronze,
      [
        [-0.23, 0.229, -0.21],
        [-0.231, 0.665, -0.209],
        [-0.187, 0.771, -0.197],
        [0.175, 0.771, -0.197],
        [0.231, 0.665, -0.209],
        [0.23, 0.229, -0.21],
      ],
      0.033,
    );
    for (let i = -4; i <= 4; i++) {
      const x = 0.048 * i;
      tube(
        i % 2 ? ice : aqua,
        [
          [x, 0.741, -0.19],
          [x, 0.714, -0.11],
          [x, 0.604, -0.059],
          [x, 0.382, -0.018],
          [x * 1.14, 0.234, 0.067],
          [x * 1.182, 0.218, 0.144],
        ],
        0.035,
        6,
      );
    }
    for (let i = 0; i < 17; i++) {
      const a = range(0, tau),
        r = range(0.073, 0.224);
      oval(
        i % 3 ? foam : ice,
        r * sin(a),
        0.231,
        0.062 + r * cos(a),
        0.052,
        range(0.034, 0.086),
        0.049,
        6,
        4,
      );
    }
    oval(0xf8272b, 0, 0.536, 0.099, 0.154, 0.154, 0.154, 18, 10);
    oval(peach, -0.029, 0.648, 0.201, 0.063, 0.029, 0.031);
    oval(linen, -0.047, 0.668, 0.203, 0.027, 0.021, 0.019);
  }
  function whirlpool() {
    vessel();
    const funnel = (t) => 0.132 + 0.423 * (1 - (1 - t) ** 3);
    const radius = (t) => 0.043 + 0.301 * t;
    turn(
      blue,
      0,
      0,
      0,
      [
        [0.026, 0.343],
        [0.254, 0.343, 0x107acc],
        [0.524, 0.343, aqua],
      ],
      28,
      false,
    );
    turn(
      blue,
      0,
      0,
      0,
      seq(11, (i) => {
        const t = 1 - i / 10;
        return [funnel(t), radius(t), mix(ink, 0x25aef6, t), 0.83 + 0.19 * t];
      }),
      30,
      false,
    );
    disc(ink, 0, 0.119, 0, 0.052, 0.034);
    for (let j = 0; j < 5; j++) {
      tube(
        j % 2 ? ice : foam,
        seq(29, (i) => {
          const t = 0.99 - i * 0.0315,
            a = (tau * j) / 5 - 5.822 * t;
          return [radius(t) * sin(a), funnel(t) + 0.009, radius(t) * cos(a), 0.005 + 0.014 * t];
        }),
        0.018,
        5,
      );
    }
    // The blower and a little pinwheel on the back of the tank.
    at(
      0,
      0.668,
      -0.253,
      () => {
        button(navy, 0, 0, 0, 0.142, 0.112, 16);
        hoop(brass, 0, 0, 0.067, 0.145, 0.015, 0, tau, 16);
        for (let j = 0; j < 4; j++)
          at(
            0,
            0,
            0.079,
            () =>
              enamel(foam, 0, [
                [0, 0],
                [0.061, 0.059],
                [0.01, 0.118],
                [-0.034, 0.097],
              ]),
            0,
            0,
            half * j,
          );
        button(brass, 0, 0, 0.093, 0.037, 0.028);
      },
      0,
      -0.164,
    );
  }

  function spectrum() {
    // White light is split at a triangular prism over a deep blue sample.
    turn(
      blue,
      0,
      0,
      0,
      [
        [0.026, 0.324, navy],
        [0.211, 0.347, blue],
        [0.32, 0.354, aqua],
        [0.352, 0.345, ice],
      ],
      20,
    );
    for (let j = 0; j < 3; j++)
      arc(foam, 0, 0.358, 0, 0.113 + 0.087 * j, 0.01, -1.65 + j * 0.683, 0.187 + j * 0.72, 11);
    const tri = [
      [-0.148, 0.493],
      [0.139, 0.493],
      [0.008, 0.762],
    ];
    for (const z of [-0.101, 0.099]) {
      enamel(z > 0 ? 0x1689ad : aqua, z, tri);
      if (z > 0) {
        enamel(ice, z + 0.004, [tri[0], tri[2], [-0.035, 0.559]]);
        enamel(blue, z + 0.004, [tri[1], tri[2], [-0.035, 0.559]]);
      }
      tube(
        foam,
        [...tri, tri[0]].map(([x, y]) => [x, y, z]),
        0.015,
      );
    }
    for (let j = 0; j < 3; j++) {
      const [x, y] = tri[j],
        [a, b] = tri[(j + 1) % 3];
      patch(1, 1, (u, v) => [x + (a - x) * u, y + (b - y) * u, 0.099 - 0.2 * v, j === 2 ? ice : blue]);
      tube(
        ice,
        [
          [x, y, -0.103],
          [x, y, 0.101],
        ],
        0.015,
      );
    }
    tube(
      brass,
      [
        [-0.289, 0.196, -0.067],
        [-0.339, 0.713, -0.05],
      ],
      0.027,
    );
    // Turn the lantern barrel along the incident ray. A brass hood
    // surrounds the milk-glass lens at the mouth of the collimator.
    at(
      -0.298,
      0.703,
      -0.049,
      () => {
        turn(
          brass,
          0,
          0,
          0,
          [
            [-0.102, 0.041, bronze],
            [-0.074, 0.08, gilt],
            [-0.05, 0.083, navy],
            [0.021, 0.075, marine],
            [0.068, 0.099, brass],
            [0.083, 0.097, gilt],
            [0.086, 0.068, ink],
            [0.096, 0.054, linen],
          ],
          12,
        );
      },
      -0.225,
      0,
      -1.916,
      0.84,
    );
    tube(
      linen,
      [
        [-0.234, 0.679, -0.035],
        [-0.051, 0.614, 0.009],
      ],
      0.026,
      8,
    );
    const spectrum = [red, coral, 0xffdc38, 0x66e265, aqua, 0x153fe1];
    spectrum.forEach((c, i) => {
      const t = i / 5;
      tube(
        c,
        [
          [0.019, 0.591, 0.108],
          [0.156 + 0.159 * (1 - t), 0.61 - 0.134 * t, 0.098 + 0.114 * t],
          [0.313 - 0.193 * t, 0.545 - 0.19 * t, 0.129 + 0.134 * t],
        ],
        0.019,
        6,
      );
    });
    disc(brass, 0.018, 0.418, -0.071, 0.023, 0.174, 8);
  }
  function salinity() {
    turn(
      marine,
      0,
      0,
      0,
      [
        [0.02, 0.343],
        [0.09, 0.349, aqua],
        [0.122, 0.329, surf],
      ],
      22,
    );
    for (let j = 0; j < 13; j++) {
      const a = (tau * j) / 13;
      oval(
        pick([navy, bronze, 0x805966]),
        0.247 * cos(a),
        0.144,
        0.231 * sin(a),
        0.086,
        range(0.075, 0.134),
        0.107,
        6,
        4,
      );
    }
    // Cubic cleavage, with cool seams and pearly stepped faces.
    for (const [x, y, z, r, a] of [
      [-0.158, 0.328, -0.039, 0.236, 0.29],
      [0.128, 0.302, 0.032, 0.259, -0.18],
      [0.071, 0.488, -0.104, 0.279, 0.22],
      [-0.097, 0.566, -0.03, 0.199, 0.41],
      [-0.034, 0.293, 0.179, 0.136, 0.26],
    ]) {
      at(
        x,
        y,
        z,
        () => {
          slab(0x90dbf5, 0, 0, 0, r, r, r, 0.029);
          slab(foam, 0, 0.009, 0.003, r * 0.944, r, r, 0.022);
          for (const s of [1, 0.56]) {
            const w = r * 0.68 * s;
            slab(s === 1 ? ice : linen, 0, r * 0.502 + 0.019 - 0.008 * s, 0, w, 0.017, w, 0.013);
          }
        },
        a * 2,
        a,
        -a,
      );
    }
    for (const [x, y, z, r] of [
      [-0.241, 0.767, -0.059, 0.069],
      [0.242, 0.622, 0.071, 0.062],
      [0.036, 0.848, -0.062, 0.056],
    ]) {
      turn(
        aqua,
        x,
        y,
        z,
        [
          [-r, r * 0.47, blue],
          [0, r, aqua],
          [r * 1.81, r * 0.08, ice],
        ],
        9,
      );
      oval(linen, x - 0.026, y + 0.016, z + 0.044, 0.011, 0.026, 0.013, 6, 3);
    }
  }
  function planet() {
    disc(bronze, 0, 0.064, 0, 0.213, 0.093);
    disc(gilt, 0, 0.116, 0, 0.145, 0.042);
    disc(brass, 0, 0.164, 0, 0.047, 0.148);
    at(
      0,
      0.497,
      0,
      () => {
        hoop(gilt, 0, 0, 0, 0.353, 0.019, 0, tau, 36);
        disc(brass, 0, 0, 0, 0.022, 0.798, 8);
        for (const s of both) oval(bronze, 0, s * 0.381, 0, 0.041);
        oval(blue, 0, 0, 0, 0.307, 0.307, 0.307, 28, 18);
        // Raised coastlines fitted to the globe, using spherical coordinates.
        const globe = (u, v, r) => [r * cos(v) * sin(u), r * sin(v), r * cos(v) * cos(u)];
        for (const [lng, lat, rx, ry, phase] of [
          [-0.91, 0.65, 0.632, 0.429, 0.4],
          [-0.446, 0.189, 0.266, 0.354, 2],
          [-0.379, -0.279, 0.352, 0.538, 1],
          [0.63, 0.725, 0.711, 0.418, 3],
          [0.526, 0.083, 0.429, 0.54, 4],
          [1.203, 0.482, 0.538, 0.338, 5],
          [1.417, -0.52, 0.273, 0.211, 0],
          [-2.517, 0.378, 0.58, 0.781, 3.7],
          [0.119, 1.451, 0.732, 0.11, 0],
        ]) {
          const iceCap = lat > 1.4;
          const peak = globe(lng, lat, 0.333);
          const center = vertex(iceCap ? linen : 0x5cac52, ...peak, ...peak);
          let prev;
          for (let j = 1; j <= 5; j++) {
            const v = j / 5;
            const samples = iceCap ? 12 : 22;
            const row = seq(samples, (i) => {
              const a = (tau * i) / samples;
              const f = v * (0.88 + 0.138 * sin(5 * a + phase) + 0.118 * sin(9 * a - 3 * phase));
              const x = lng + rx * f * cos(a),
                y = lat + ry * f * sin(a);
              const q = globe(x, y, 0.321 + 0.012 * (1 - v));
              return vertex(iceCap ? linen : mix(0x5cac52, 0xd4e574, v), ...q, ...q);
            });
            if (prev) strip(row, prev);
            else fan(center, row);
            prev = row;
          }
        }
        arc(foam, 0, 0, 0, 0.312, 0.007, 0, tau, 32);
      },
      0.278,
      -0.28,
      -0.374,
    );
  }

  const floorDisplays = [
    [2, 4, "Waterfall experiment", waterfall, red, "wave"],
    [2, 7, "Whirlpool experiment", whirlpool, blue, "current"],
    [15, 4, "Oceanic minifact 1 · Light", spectrum, teal, "rays"],
    [18, 4, "Oceanic minifact 2 · Salt", salinity, marine, "stone"],
    [18, 7, "Oceanic minifact 3 · Sea and land", planet, jade, "globe"],
  ];
  for (const [x, z, label, display, c, icon] of floorDisplays) {
    at(x, 0, z, () => {
      turn(
        ink,
        0,
        0,
        0,
        [
          [0, 0.406],
          [0.053, 0.45, plum],
          [0.12, 0.45, bronze],
          [0.14, 0.432, brass],
          [0.167, 0.378, gilt],
          [0.201, 0.344, marine],
          [0.374, 0.369, teal],
          [0.418, 0.411, spruce],
          [0.449, 0.45, rosewood],
          [0.496, 0.456, honey],
          [0.517, 0.429, brass],
          [0.524, 0.398, navy],
        ],
        24,
      );
      for (let i = 0; i < 12; i++) {
        const a = (tau * i) / 12;
        tube(
          jade,
          [
            [0.345 * sin(a), 0.205, 0.345 * cos(a)],
            [0.372 * sin(a), 0.386, 0.372 * cos(a)],
          ],
          0.017,
          5,
        );
      }
      at(0, 0.528, -0.024, display);
      at(0, 0.493, 0.349, () => slab(bronze, 0, 0, 0, 0.386, 0.133, 0.116), 0, -0.34);
      placard(0, 0.558, 0.351, c, icon);
    });
    finish(label);
  }
}
