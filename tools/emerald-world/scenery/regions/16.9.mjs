// Ever Grande • the league's cloud bridge. On the cartridge this hall joins
// the lobby (south) to Sidney's chamber (north). Pearl inlay, shell basins and
// rails that are themselves running water, high above a sunlit cloud sea.
export const name = "Ever Grande City Hall 5";
export const indoor = true;
export const actors = {};

export default function pearlBridge({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, hypot, exp, floor, sqrt, ceil } = Math;
  const tau = PI * 2,
    half = PI / 2,
    sides = [-1, 1];
  const clamp = (v, a = 0, b = 1) => max(a, min(b, v)),
    lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const rand = (a, b) => lerp(a, b, random());
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

  const tone = (c, k) => new T.Color(c).multiplyScalar(k);
  const ink = 0x16304a,
    abyss = 0x123f5c,
    lagoon = 0x1f6680,
    teal = 0x2c8c98,
    sea = 0x46b6bd;
  const shade = 0x8f9cc0,
    stoneBlue = 0xb9c6de,
    ivory = 0xe3e6ee,
    chalk = 0xf6f7fb;
  const umber = 0x5a2f1c,
    bronze = 0x99561f,
    brass = 0xd18d30,
    gold = 0xf0b548,
    straw = 0xffd98a;
  const coral = 0xee6247,
    blush = 0xf79a83,
    garnet = 0x8c1433;
  const deepWater = tone(0x2f9ae0, 1.15),
    water = tone(0x6fd0ff, 1.25),
    foam = 0xf2ffff;
  const paints = new Map();
  const color = (c) => {
    if (c.isColor) return c;
    if (!paints.has(c)) paints.set(c, new T.Color(c));
    return paints.get(c);
  };
  const tint = (c, k) => color(c).clone().multiplyScalar(k);
  const mix = (a, b, t) => color(a).clone().lerp(color(b), clamp(t));
  // Mother of pearl: one hue drifts into the next across a single piece.
  const pinks = [0xffd3df, 0xd9ceff, 0xc2f2ea, 0xfff0d2];
  const nacre = (x, z, k = 1) => {
    const t = ((((0.62 * x + 0.41 * z + 0.3 * sin(2.3 * z - x)) % 1) + 1) % 1) * 4,
      i = floor(t);
    return tint(mix(pinks[i % 4], pinks[(i + 1) % 4], smooth(0, 1, t - i)), k);
  };
  const moonlight = new T.Color(1.9, 1.62, 1.2);

  // ---- Workshop. kind 0 is carved and lit, 5 is soft light.
  const surface = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const bins = new Map();
  let bin,
    frame = new T.Matrix4();
  const point = new T.Vector3();
  const use = (kind = 0) => {
    if (!bins.has(kind)) bins.set(kind, { xyz: [], rgb: [], indices: [] });
    bin = bins.get(kind);
  };
  use(0);
  const as = (kind, draw) => {
    const keep = bin;
    use(kind);
    draw();
    bin = keep;
  };
  const count = () => bin.xyz.length / 3;
  function local(x, y, z, draw, { yaw = 0, pitch = 0, roll = 0, s = 1 } = {}) {
    const parent = frame;
    frame = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    frame
      .scale(new T.Vector3(s, s, s))
      .setPosition(x, y, z)
      .premultiply(parent);
    draw();
    frame = parent;
  }
  function v(x, y, z, c) {
    point.set(x, y, z).applyMatrix4(frame).toArray(bin.xyz, bin.xyz.length);
    color(c).toArray(bin.rgb, bin.rgb.length);
    return count() - 1;
  }
  function finish(label) {
    for (const [kind, b] of bins) {
      if (!b.indices.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(b.xyz, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(b.rgb, 3));
      g.setIndex(b.indices);
      g.computeVertexNormals();
      const mesh = new T.Mesh(g, surface);
      mesh.name = label;
      if (kind) mesh.userData.fieldMaterial = kind;
      root.add(mesh);
    }
    bins.clear();
    use(0);
  }
  const quad = (a, b, c, d) => bin.indices.push(a, b, c, a, c, d);
  // f(u, t, i, j) gives [x, y, z, colour]. The hint is the visible side.
  function sheet(nu, nv, f, hint = [0, 1, 0]) {
    const s = count(),
      P = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const p = f(i / nu, j / nv, i, j);
        P.push(p);
        v(...p);
      }
    let turn = 0;
    const at = (i, j) => P[j * (nu + 1) + i];
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = at(i, j),
          b = at(i + 1, j),
          c = at(i, j + 1);
        const p = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          q = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        turn +=
          (p[1] * q[2] - p[2] * q[1]) * hint[0] +
          (p[2] * q[0] - p[0] * q[2]) * hint[1] +
          (p[0] * q[1] - p[1] * q[0]) * hint[2];
        // No hint: a closed form about its own origin.
        if (!hint[0] && !hint[1] && !hint[2])
          turn +=
            (p[1] * q[2] - p[2] * q[1]) * a[0] +
            (p[2] * q[0] - p[0] * q[2]) * a[1] +
            (p[0] * q[1] - p[1] * q[0]) * a[2];
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = s + j * (nu + 1) + i,
          b = a + 1,
          c = a + nu + 1,
          d = c + 1;
        turn > 0 ? quad(a, b, d, c) : quad(a, c, d, b);
      }
  }
  function flat(y, c, ...ps) {
    let area = 0;
    ps.forEach(([x, z], i) => {
      const [u, w] = ps[(i + 1) % ps.length];
      area += x * w - u * z;
    });
    const s = count(),
      pts = area > 0 ? [...ps].reverse() : ps;
    for (const [x, z, h = c, r = y] of pts) v(x, r, z, h);
    for (let i = 2; i < pts.length; i++) bin.indices.push(s, s + i - 1, s + i);
  }
  function front(c, ...ps) {
    let area = 0;
    ps.forEach(([x, y], i) => {
      const [u, w] = ps[(i + 1) % ps.length];
      area += x * w - u * y;
    });
    const s = count(),
      pts = area > 0 ? ps : [...ps].reverse();
    for (const [x, y, z, h = c] of pts) v(x, y, z, h);
    for (let i = 2; i < pts.length; i++) bin.indices.push(s, s + i - 1, s + i);
  }
  // Revolved courses, [y, radius, colour, fluting]. Rows climb.
  function turn(rows, n = 20, teeth = 0) {
    let last;
    for (const [y, r, c, f = 0] of rows) {
      const s = count();
      if (!r) {
        const m = v(0, y, 0, c);
        for (let i = 0; i < n; i++) bin.indices.push(last + i, m, last + ((i + 1) % n));
        continue;
      }
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n,
          k = f ? (0.5 - 0.5 * cos(a * teeth)) ** 0.7 : 0;
        v(r * (1 - f * k) * cos(a), y, r * (1 - f * k) * sin(a), f ? mix(c, shade, 0.55 * k) : c);
      }
      if (last !== undefined)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          quad(last + i, s + i, s + j, last + j);
        }
      last = s;
    }
  }
  function ball(r, c, n = 18, squash = 1) {
    const m = ceil(n / 2),
      f = typeof c === "function" ? c : () => c;
    turn(
      range(m + 1, (i) => {
        const a = -half + (PI * i) / m;
        return [r * squash * sin(a), i === m ? 0 : max(0.002, r * cos(a)), f(sin(a))];
      }),
      n,
    );
  }
  function slab(x, y, z, w, h, d, c, top = c, bevel = 0.03) {
    const e = min(bevel, w * 0.3, d * 0.3, h * 0.4),
      o = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ];
    for (let i = 0; i < 4; i++) {
      const [a, b] = o[i],
        [p, q] = o[(i + 1) % 4],
        nx = (a + p) / 2,
        nz = (b + q) / 2;
      const P = (s, t, inset, r, k) => [x + s * (w / 2 - inset), r, z + t * (d / 2 - inset), k];
      sheet(1, 1, (u, t) => P(lerp(a, p, u), lerp(b, q, u), 0, t ? y - e : y - h, t ? c : tint(c, 0.6)), [
        nx,
        0,
        nz,
      ]);
      sheet(1, 1, (u, t) => P(lerp(a, p, u), lerp(b, q, u), t * e, t ? y : y - e, mix(c, top, 0.7)), [
        nx,
        1,
        nz,
      ]);
    }
    flat(y, top, ...o.map(([a, b]) => [x + a * (w / 2 - e), z + b * (d / 2 - e)]));
  }
  function tube(path, r, c, n = 6) {
    const pts = path.map((p) => new T.Vector3(...p));
    const radius = typeof r === "function" ? r : () => r,
      tone = typeof c === "function" ? c : () => c;
    let last,
      up = new T.Vector3(0, 1, 0);
    pts.forEach((p, i) => {
      const d = (pts[i + 1] ?? p)
        .clone()
        .sub(pts[i - 1] ?? p)
        .normalize();
      if (abs(d.dot(up)) > 0.95) up = abs(d.x) > 0.8 ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0);
      const a = up.clone().cross(d).normalize(),
        b = d.clone().cross(a);
      up = b.clone();
      const t = i / (pts.length - 1),
        k = max(0.0004, radius(t)),
        s = count();
      for (let j = 0; j < n; j++) {
        const q = (j * tau) / n,
          m = k * cos(q),
          w = k * sin(q);
        v(p.x + m * a.x + w * b.x, p.y + m * a.y + w * b.y, p.z + m * a.z + w * b.z, tone(t));
      }
      if (last !== undefined)
        for (let j = 0; j < n; j++) {
          const e = (j + 1) % n;
          quad(last + j, last + e, s + e, s + j);
        }
      last = s;
    });
  }
  const dome = (x, y, z, r, c, rim = c, n = 12) => {
    const h = 0.55 * r,
      s = count();
    for (const [k, t] of [
      [1, 0],
      [0.72, 0.7],
      [0, 1],
    ])
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n;
        v(x + k * r * cos(a), y + h * t, z + k * r * sin(a), t ? c : rim);
      }
    for (const o of [0, n])
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        quad(s + o + i, s + o + n + i, s + o + n + j, s + o + j);
      }
  };
  // A brass-edged cockle, hinge at the origin and fan along +Y, facing +Z.
  function cockle(
    r,
    ribs,
    { c = nacre, belly = 0.24, spread = 1.32, relief = 0.075, edge = true, n = 7 } = {},
  ) {
    const per = 6,
      N = ribs * per;
    const lip = (a) => r * (1 + 0.055 * abs(sin(a * ribs * PI)) ** 0.8);
    const P = (u, t) => {
      const a = lerp(-spread, spread, u),
        wave = abs(sin(u * ribs * PI)),
        R = lip(u) * lerp(0.1, 1, t);
      return [R * sin(a), R * cos(a), belly * r * sin(PI * t * 0.86) + relief * r * t * wave];
    };
    sheet(
      N,
      n,
      (u, t) => {
        const wave = abs(sin(u * ribs * PI)),
          [x, y, z] = P(u, t);
        return [
          x,
          y,
          z,
          mix(
            tint(c(u * 2.2 + 0.2, t * 1.4), 0.62 + 0.42 * wave),
            blush,
            0.2 * exp(-(((t - 0.55) / 0.09) ** 2)) + 0.24 * (1 - t) ** 2,
          ),
        ];
      },
      [0, 0, 1],
    );
    sheet(
      N,
      1,
      (u, t) => {
        const p = P(u, 1);
        return [p[0], p[1], t ? -0.02 : p[2], bronze];
      },
      [0, 1, 0.1],
    );
    if (edge)
      tube(
        range(N + 1, (i) => {
          const p = P(i / N, 1);
          return [p[0], p[1], p[2] + 0.01];
        }),
        0.026 * sqrt(r),
        gold,
        5,
      );
    // The hinge: two small ears and a scroll.
    for (const s of sides)
      front(
        brass,
        [0, -0.05 * r, min(0.05, relief), bronze],
        [s * 0.3 * r, -0.02 * r, min(0.05, relief), brass],
        [s * 0.24 * r, 0.16 * r, min(0.07, relief * 1.2), straw],
        [0, 0.14 * r, relief < 0.05 ? 0.028 : 0.1, gold],
      );
  }
  // Lustre: cream crown, rose and lilac round the limb, one crisp glint.
  function pearl(r, n = 28) {
    sheet(
      n,
      n / 2,
      (u, t) => {
        const a = u * tau,
          q = PI * t,
          x = sin(q) * cos(a),
          y = cos(q),
          z = sin(q) * sin(a);
        const limb = 1 - clamp(0.8 * y + 0.6 * z),
          glint = smooth(0.93, 0.985, 0.42 * x + 0.78 * y + 0.46 * z);
        const body = mix(
          mix(0xfff2dc, 0xf6b9bd, 1.15 * limb),
          0xa9b4ee,
          1.3 * (limb - 0.55) + 0.25 * max(0, -x),
        );
        return [r * x, r * y, r * z, mix(tint(body, 0.98), moonlight, glint)];
      },
      [0, 0, 0],
    );
  }
  // Four brass talons close on a lit pearl.
  function clasp(r = 0.24, claws = 5) {
    turn(
      [
        [-0.3 * r, 0.5 * r, umber],
        [-0.1 * r, 0.9 * r, bronze],
        [0.1 * r, 1.02 * r, gold],
        [0.2 * r, 0.8 * r, straw],
        [0.3 * r, 0.55 * r, bronze],
      ],
      14,
    );
    as(5, () => local(0, 1.12 * r, 0, () => pearl(r)));
    for (let i = 0; i < claws; i++) {
      const a = (i * tau) / claws + 0.31;
      tube(
        range(8, (j) => {
          const t = j / 7,
            q = -1.1 + 1.6 * t,
            k = r * (1.12 + 0.1 * sin(PI * t));
          return [k * cos(q) * cos(a), 1.12 * r + k * sin(q), k * cos(q) * sin(a)];
        }),
        (t) => r * 0.13 * (1 - 0.8 * t),
        (t) => mix(brass, straw, t),
        5,
      );
    }
  }

  // ---- Water. A sheet leaves its lip, bends, and breaks into strands.
  // lip(u) gives the edge, (dx, dz) the throw.
  function fall(lip, dx, dz, drop, { throws = 0.7, nu = 16, seed = 0, k = 1 } = {}) {
    const streak = (u) => 0.5 + 0.28 * sin(u * 17 + seed) + 0.22 * sin(u * 41 + 2.1 * seed);
    const place = (u, t, lift = 0) => {
      const [x, y, z] = lip(u),
        out = throws * (1 - exp(-3.1 * t)) * (1 + 0.12 * sin(u * 9 + seed)) + lift,
        d = drop * t ** 1.55;
      const fray = 0.06 * t * sin(u * 23 + seed + 5 * t);
      return [x + dx * out + dz * fray, y - d + 0.035 * sin(PI * min(1, t * 8)), z + dz * out - dx * fray];
    };
    as(5, () => {
      sheet(
        nu,
        16,
        (u, t) => {
          const g = streak(u + 0.015 * sin(t * 9 + seed)),
            pulse = 0.5 + 0.5 * sin(16 * t ** 0.7 + 5 * g + u * 6);
          const c = mix(
            mix(deepWater, water, 0.3 + 0.85 * g),
            foam,
            smooth(0.42, 0.95, g) * (0.35 + 0.5 * t) + 0.5 * smooth(0.45, 1, t) + 0.22 * pulse * t,
          );
          return [...place(u, t), tint(c, k * (1.02 + 0.2 * t))];
        },
        [dx, 0.35, dz],
      );
      // Ropes of foam ride just ahead of the curtain.
      const m = max(4, ceil(nu * 0.8));
      for (let i = 0; i < m; i++) {
        const u = (i + 0.5 + 0.3 * sin(i * 4.7 + seed)) / m,
          a = 0.02 + 0.14 * (0.5 + 0.5 * sin(i * 7.1 + seed)),
          b = min(1, a + 0.55 + 0.35 * (0.5 + 0.5 * sin(i * 3.3)));
        tube(
          range(9, (j) => place(u, lerp(a, b, j / 8), 0.028)),
          (t) => 0.021 * sin(PI * clamp(t * 0.92 + 0.04)) ** 0.6 + 0.003,
          (t) => tint(mix(water, foam, 0.4 + 0.5 * t), k * 1.1),
          5,
        );
      }
    });
  }
  // A lively pool surface over any mapped area.
  const ripple = (a, b) => 0.5 + 0.5 * sin(5.2 * a + 1.7 * sin(3.1 * b)) * cos(4.3 * b - 1.3 * sin(2.2 * a));
  const pool = (x, z) => {
    const r = ripple(x, z),
      s = ripple(1.9 * x + 3, 2.2 * z - 1);
    return mix(mix(deepWater, water, 0.25 + 0.8 * r), foam, 0.75 * smooth(0.8, 0.99, s));
  };

  // ---- Footprint from the cartridge.
  const mid = (map.width - 1) / 2;
  const gate = map.warps.find((w) => w.z < 4),
    exits = map.warps.filter((w) => w.z > 4);
  const deck = range(map.width, (x) => x).filter((x) => !map.solid(x, map.height - 1));
  const west = deck[0] - 0.5,
    east = deck.at(-1) + 0.5;
  const head = range(map.height, (z) => z).find((z) => z > 3 && map.solid(0, z)) - 0.5;
  const back = range(map.height, (z) => z).find((z) => !map.solid(0, z)) - 0.5;
  if (gate?.x !== mid || exits.length !== east - west || head !== 4.5 || back !== 2.5)
    throw Error("Hall 5 footprint has moved");
  const south = map.height - 0.5,
    landing = 14.45,
    runner = 0.9,
    wall = 1.72,
    cloudbase = -5.6;
  const ranks = [6.75, 9.45, 12.15];
  const lamps = [];
  for (const z of ranks) for (const s of sides) lamps.push([mid + s * 2.4, z]);
  for (const s of sides) lamps.push([mid + s * 2, head + 0.5]);
  const lit = (c, x, z) => {
    let warm = 0;
    for (const [a, b] of lamps) warm += exp(-((x - a) ** 2 + (z - b) ** 2) * 0.9);
    const o = tint(c, 0.88 + 0.2 * min(1, warm));
    o.b *= 1 - 0.08 * min(1, warm);
    return o;
  };

  // ---- Paving: polished pearlstone, a ground arris, and nacre let into it.
  function stone(x0, x1, z0, z1, base) {
    const g = 0.013,
      e = 0.035,
      k = rand(0.93, 1.05),
      hue = mix(base, stoneBlue, rand(0, 0.3)),
      vein = rand(0, 9);
    flat(-0.014, lagoon, [x0, z0], [x1, z0], [x1, z1], [x0, z1]);
    const o = [
      [x0 + g, z0 + g],
      [x1 - g, z0 + g],
      [x1 - g, z1 - g],
      [x0 + g, z1 - g],
    ];
    const n = [
      [x0 + g + e, z0 + g + e],
      [x1 - g - e, z0 + g + e],
      [x1 - g - e, z1 - g - e],
      [x0 + g + e, z1 - g - e],
    ];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      flat(-0.001, lit(tint(hue, [0.95, 1.12, 0.82, 0.72][i] * k), ...o[i]), o[i], o[j], n[j], n[i]);
    }
    const w = n[1][0] - n[0][0],
      d = n[2][1] - n[1][1];
    sheet(max(1, ceil(w / 0.24)), max(1, ceil(d / 0.24)), (u, t) => {
      const x = n[0][0] + u * w,
        z = n[0][1] + t * d;
      const thread = smooth(0.12, 0, abs(sin(vein + 2.1 * x + 1.3 * z + 0.5 * sin(3 * x))));
      return [x, 0, z, lit(tint(mix(hue, shade, 0.34 * thread), k), x, z)];
    });
  }
  for (const s of sides) {
    const a = s < 0 ? west : mid + runner + 0.13,
      b = s < 0 ? mid - runner - 0.13 : east,
      c = (a + b) / 2;
    for (let z = head, j = 0; z < landing - 0.01; z += 0.5, j++) {
      const q = min(z + 0.5, landing);
      stone(a, b, z, q, j % 2 ? chalk : ivory);
      const m = (z + q) / 2,
        h = (q - z) * 0.33;
      if (j % 2) {
        // A nacre almond between two brass seeds.
        const leaf = (k, y, f) =>
          flat(
            y,
            brass,
            ...range(12, (i) => {
              const t = (i / 12) * tau,
                x = c + k * 0.17 * cos(t),
                w = m + k * h * sin(t) * abs(sin(t)) ** 0.35 * 0.78;
              return [x, w, f(x, w)];
            }),
          );
        leaf(1.18, 0.003, (x, z) => lit(brass, x, z));
        leaf(1, 0.005, (x, z) => nacre(x * 3, z * 3, 1.12));
      } else for (const q of sides) dome(c + q * 0.12, 0.001, m, 0.028, coral, bronze, 8);
    }
  }
  finish("Pearlstone treads");

  // The league's brass runner, folded chevrons as in every procession hall.
  function plates(z0, z1) {
    const pitch = 0.25,
      fold = 0.3,
      n = 6,
      tones = [0xc98426, 0xdc9b38, 0xb87224, 0xeaad4a],
      w0 = runner - 0.13;
    for (let j = floor((z0 - fold) / pitch), k = 0; j * pitch < z1; j++, k++) {
      const c = tones[((j % 4) + 4) % 4];
      const at = (r, t) => clamp(j * pitch + r * fold + t * pitch, z0, z1);
      for (const s of sides)
        for (const [p, q, y0, y1] of [
          [0, 0.8, 0.003, 0.016],
          [0.8, 1, 0.016, 0.003],
        ]) {
          if (at(w0, q) - at(0, p) < 0.004) continue;
          sheet(n, 1, (u, t) => {
            const r = u * w0,
              x = mid + s * r,
              z = at(r, t ? q : p);
            const sheen = 0.82 + 0.22 * cos((r * 2.6 + s * 0.5) * 1.35) + 0.06 * sin(z * 1.8 + r);
            // Sidney's garnet catches first along the folds inside the throat.
            const ember = smooth(back + 0.1, wall - 0.75, z);
            const metal = mix(c, mix(0x381e36, garnet, 0.42 + 0.45 * t), ember);
            return [
              x,
              t ? y1 : y0,
              z,
              q === 1
                ? tint(metal, t ? 0.24 : 0.55)
                : lit(mix(tint(metal, sheen), straw, (0.2 - 0.16 * ember) * t), x, z),
            ];
          });
        }
    }
    for (const s of sides) {
      const m = mid + s * (runner - 0.13),
        o = mid + s * (runner + 0.13);
      flat(0.001, abyss, [m, z0], [o, z0], [o, z1], [m, z1]);
      const teeth = Math.round((z1 - z0) / 0.25),
        l = (z1 - z0) / teeth;
      for (let i = 0; i < teeth; i++) {
        const a = z0 + i * l,
          c = a + l / 2,
          b = a + l,
          e = mid + s * (runner + 0.055);
        flat(0, brass, [m, a, brass, 0.014], [m, c, straw, 0.026], [e, c, straw, 0.006]);
        flat(0, brass, [m, c, brass, 0.026], [m, b, bronze, 0.014], [e, c, bronze, 0.006]);
        dome(
          mid + s * (runner + 0.065),
          0.002,
          b === z1 ? b - 0.03 : b,
          0.034,
          nacre(i * 0.37, s, 1.2),
          brass,
          8,
        );
      }
      for (const [r, y, c] of [
        [runner - 0.14, 0.028, straw],
        [runner + 0.13, 0.014, gold],
      ]) {
        const x = mid + s * r;
        flat(y, c, [x - 0.018, z0, bronze], [x + 0.018, z0], [x + 0.018, z1], [x - 0.018, z1, bronze]);
      }
    }
    // Pearls along the spine: an oval cabochon in a brass and coral collar.
    for (let z = ceil(z0) + 0.5; z < z1 - 0.3; z++) {
      if (abs(z - south) < 0.3) continue; // the threshold crosses here
      const oval = (a, b, y, f) =>
        flat(
          y,
          brass,
          ...range(24, (i) => {
            const t = (i * tau) / 24;
            return [mid + a * cos(t), z + b * sin(t), f(t)];
          }),
        );
      oval(0.2, 0.285, 0.019, () => umber);
      oval(0.182, 0.266, 0.021, (t) => mix(gold, straw, 0.5 + 0.5 * cos(t)));
      oval(0.148, 0.23, 0.023, () => coral);
      oval(0.126, 0.206, 0.025, () => gold);
      sheet(20, 4, (u, t) => {
        const a = u * tau,
          k = cos(t * half),
          x = mid + 0.108 * k * cos(a),
          w = z + 0.186 * k * sin(a);
        return [x, 0.025 + 0.035 * sin(t * half), w, nacre(x * 4 + z * 0.37, w * 2.4, 1.14 + 0.2 * t)];
      });
    }
  }
  plates(4.72, landing);
  plates(wall - 2.35, back + 0.02);
  finish("Brass runner • chevrons and pearls");

  // ---- Cross landing: seigaiha, the overlapping-wave pattern, in nacre.
  const [cx, cz] = [mid, 3.62],
    disc = 1.0,
    reach = 6.15;
  {
    const r = 0.5,
      x0 = mid - reach,
      x1 = mid + reach,
      z0 = back - 0.02,
      z1 = head;
    flat(-0.02, teal, [x0, wall], [x1, wall], [x1, 5.02], [x0, 5.02]);
    // Later rows overlap earlier ones by a hair of height.
    const rows = 9;
    for (let j = 0; j < rows; j++)
      for (let i = -1; i < 26; i++) {
        const x = x0 + i * r + ((j % 2) * r) / 2,
          z = z1 + 0.1 - (rows - 1 - j) * 0.25 - 0.02,
          R = (r / 2) * 1.02;
        if (z + 0.02 < z0 || x + R < x0 || x - R > x1) continue;
        const y = -0.016 + j * 0.0027,
          hue = rand(0, 1),
          k = rand(0.94, 1.05);
        // Annular bands share edges, so nothing in the inlay is coplanar.
        const bands = [
          [1, 0.945, 0],
          [0.945, 0.7, 1],
          [0.7, 0.655, 0],
          [0.655, 0.43, 2],
          [0.43, 0.39, 0],
          [0.39, 0.17, 1],
          [0.17, 0, 3],
        ];
        for (const [q0, q1, b] of bands)
          sheet(14, 1, (u, t) => {
            const a = PI + u * PI,
              q = R * (t ? q1 : q0),
              px = clamp(x + q * cos(a), x0, x1),
              pz = clamp(z + 1.06 * q * sin(a), z0, z1);
            const c =
              b === 0
                ? mix(brass, gold, u)
                : b === 3
                  ? blush
                  : b === 2
                    ? mix(sea, 0x9be0de, 0.3 + 0.3 * sin(hue * 9) + 0.4 * t)
                    : nacre(px * 1.1 + hue, pz * 0.9, k * (t ? 0.9 : 1.02));
            // Ease the tiny rings into one blue-green field beyond the central shell.
            const wash = 0.48 + 0.29 * smooth(1, 3.6, abs(px - mid));
            const glaze = mix(lagoon, sea, 0.46 + 0.36 * cos(0.95 * px + 2.6 * pz));
            return [px, y, pz, lit(mix(c, glaze, wash), px, pz)];
          });
      }
    // Border courses beside wall and drop.
    for (const [a, b] of [
      [wall + 0.3, back + 0.05],
      [head - 0.08, head + 0.06],
    ]) {
      // Stops either side of the runner.
      for (const [l, r] of [
        [x0, mid - 1.04],
        [mid + 1.04, x1],
      ]) {
        flat(0.0085, lagoon, [l, a], [r, a], [r, b], [l, b]);
        for (const z of [a, b])
          flat(0.0125, gold, [l, z - 0.018], [r, z - 0.018], [r, z + 0.018, bronze], [l, z + 0.018, bronze]);
      }
      for (let x = x0 + 0.12; x < x1; x += 0.24)
        if (abs(x - mid) > 1.08) dome(x, 0.0085, (a + b) / 2, 0.034, nacre(x, 0, 1.15), brass, 8);
    }
  }
  function ring(r0, r1, y0, y1, c, d = c, n = 64) {
    sheet(n, 1, (u, t) => {
      const a = u * tau,
        r = t ? r1 : r0,
        k = 0.94 + 0.13 * cos(2 * a + 0.7);
      return [cx + r * cos(a), t ? y1 : y0, cz + r * sin(a), tint(t ? d : c, k)];
    });
  }
  flat(
    0.0145,
    lagoon,
    ...range(48, (i) => [cx + disc * 1.13 * cos((i * tau) / 48), cz + disc * 1.13 * sin((i * tau) / 48)]),
  );
  ring(disc * 1.06, disc * 1.13, 0.026, 0.006, gold, bronze);
  ring(disc * 0.94, disc * 1.06, 0.018, 0.018, coral, 0xd94a37);
  ring(disc * 0.9, disc * 0.94, 0.026, 0.026, straw, gold);
  ring(0, disc * 0.9, 0.0155, 0.0155, 0x1b5f86, abyss);
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32;
    dome(cx + disc * cos(a), 0.017, cz + disc * sin(a), 0.034, chalk, brass, 8);
  }
  {
    // The same waves close in from the rim, two ranks deep.
    for (const [n, R, q, y] of [
      [18, 0.78, 0.152, 0.0185],
      [18, 0.9, 0.165, 0.0215],
    ])
      for (let i = 0; i < n; i++) {
        const a0 = ((i + (R < 0.8 ? 0.5 : 0)) * tau) / n;
        for (const [p0, p1, c, d] of [
          [1, 0.84, foam, foam],
          [0.84, 0.6, water, sea],
          [0.6, 0.48, foam, foam],
          [0.48, 0, teal, sea],
        ])
          sheet(14, 1, (u, t) => {
            const b = a0 + half + u * PI,
              p = q * disc * (t ? p1 : p0);
            const x = cx + R * disc * cos(a0) + p * cos(b),
              z = cz + R * disc * sin(a0) + p * sin(b);
            return [x, y, z, t ? d : c];
          });
      }
    // The scallop itself, laid flat with its fan to the gate.
    local(
      cx,
      0.023,
      cz + 0.36,
      () =>
        cockle(0.8, 11, { belly: 0.018, relief: 0.022, spread: 1.12, n: 9, c: (a, b) => nacre(a, b, 1.12) }),
      { pitch: -half },
    );
    local(cx, 0.036, cz + 0.25, () => {
      ball(0.115, (t) => mix(0xe8b7c4, chalk, smooth(-0.4, 0.8, t)), 18, 0.28);
    });
  }
  finish("Wave landing • scallop seal");

  // ---- Rails that carry the water. Coral lips, a pearl kerb, live runnel.
  function flume(length, { spouts = true, nz = ceil(length / 0.12) } = {}) {
    // Local +X follows the rail. +Z faces the walk.
    const rows = [
      [-0.9, 0.3, ink],
      [-0.42, 0.4, lagoon],
      [-0.36, 0.46, bronze],
      [-0.3, 0.47, gold],
      [-0.26, 0.4, umber],
      [-0.24, 0.4, stoneBlue],
      [0.12, 0.4, chalk],
      [0.15, 0.43, bronze],
      [0.19, 0.45, gold],
      [0.22, 0.43, coral],
      [0.275, 0.41, blush],
      [0.3, 0.36, coral],
      [0.3, 0.28, 0xcf4334],
      [0.285, 0.255, gold],
      [0.26, 0.235, straw],
      [0.2, 0.225, teal],
      [0.13, 0.22, lagoon],
    ];
    for (const q of sides)
      for (let i = 1; i < rows.length; i++) {
        const [y0, d0, c0] = rows[i - 1],
          [y1, d1, c1] = rows[i];
        sheet(
          ceil(length),
          1,
          (u, t) => [
            lerp(-length / 2, length / 2, u),
            t ? y1 : y0,
            q * (t ? d1 : d0),
            mix(c0, c1, 0.5 + 0.35 * (t ? 1 : -1)),
          ],
          d1 < d0 && y1 >= 0.27 ? [0, 1, 0.2 * q] : y1 < y0 ? [0, 0.2, -q] : [0, 0.15, q],
        );
      }
    as(5, () =>
      sheet(4, nz, (u, t) => {
        const x = lerp(-length / 2, length / 2, t),
          z = lerp(-0.225, 0.225, u);
        const flow = sin(x * 5.3 + 3 * sin(z * 9)) * 0.5 + 0.5,
          lace = ripple(x * 0.62, z * 5);
        return [
          x,
          0.2 + 0.014 * flow,
          z,
          mix(
            mix(deepWater, water, 0.3 + 0.7 * flow),
            foam,
            0.85 * smooth(0.72, 0.98, lace) + 0.3 * smooth(0.16, 0.22, abs(z)),
          ),
        ];
      }),
    );
    for (const e of sides)
      for (let i = 1; i < rows.length; i++)
        sheet(
          1,
          1,
          (u, t) => {
            const [y, d, c] = rows[t ? i : i - 1];
            return [(e * length) / 2, y, lerp(-d, d, u), mix(c, lagoon, 0.3)];
          },
          [e, 0, 0],
        );
    const n = Math.round(length / 0.5),
      step = length / n;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * step - length / 2;
      // Shell niches on the inner face and pearls seated along both lips.
      local(x, -0.02, 0.405, () => {
        front(
          teal,
          ...range(13, (j) => {
            const a = (j * PI) / 12;
            return [0.13 * cos(a), 0.1 * sin(a) + 0.005, 0.004, mix(teal, abyss, 0.5 + 0.5 * sin(a))];
          }),
        );
        tube(
          range(11, (j) => {
            const a = (j * PI) / 10;
            return [0.14 * cos(a), 0.11 * sin(a), 0.01];
          }),
          0.012,
          gold,
          4,
        );
        ball(0.034, chalk, 8);
      });
      for (const q of sides) dome(x + step / 2, 0.285, q * 0.34, 0.042, chalk, gold, 10);
      if (i % 2 === 0)
        for (const q of sides)
          tube(
            range(7, (j) => {
              const t = j / 6;
              return [x, 0.29 + 0.15 * sin(PI * t), q * lerp(0.42, 0, t)];
            }),
            (t) => 0.03 - 0.012 * t,
            (t) => mix(brass, straw, t),
            5,
          );
      if (i % 2 === 0) dome(x, 0.43, 0, 0.05, gold, brass, 10);
    }
  }
  const z0 = head + 0.72,
    long = landing - z0;
  for (const s of sides) {
    local(mid + s * 2, 0, (z0 + landing) / 2, () => flume(long), { yaw: s < 0 ? half : -half });
    finish("Water rail " + (s < 0 ? "west" : "east"));
  }

  // Newels in place of the cartridge's two golden rail ends.
  function newel(scale = 1) {
    turn(
      [
        [-8, 0.34, sea],
        [-0.7, 0.34, stoneBlue],
        [-0.2, 0.5, lagoon],
        [-0.12, 0.52, gold],
        [-0.06, 0.46, chalk],
        [0.14, 0.43, chalk],
        [0.18, 0.46, brass],
        [0.24, 0.47, straw],
        [0.28, 0.4, coral],
        [0.34, 0.36, coral],
        [0.36, 0.3, umber],
      ],
      24,
    );
    turn(
      [
        [0.34, 0.27, ivory, 0.16],
        [0.62, 0.25, chalk, 0.16],
        [0.63, 0.28, bronze],
        [0.68, 0.33, gold],
        [0.71, 0.3, straw],
        [0.73, 0.2, umber],
      ],
      48,
      12,
    );
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6 + 0.26;
      local(
        0.17 * cos(a),
        0.68,
        0.17 * sin(a),
        () => cockle(0.33 * scale, 5, { n: 4, belly: -0.22, spread: 1.0 }),
        { yaw: half - a, pitch: 0.42 },
      );
    }
    local(0, 0.8, 0, () => clasp(0.19));
  }
  for (const s of sides)
    for (const z of [head + 0.52, landing + 0.1]) local(mid + s * 2, 0, z, () => newel());
  finish("Shell newels");

  // ---- Shell basins on fluted columns. Aqueducts feed them from outside;
  // each spills forward into the clouds.
  function basin(R, fall0, s, seed) {
    const ribs = 14,
      n = ribs * 6;
    const lip = (a) => 1 + 0.085 * abs(sin((a * ribs) / 2)) ** 0.8;
    const P = (a, r, y) => [
      r * R * lip(a) ** clamp(r * 1.2) * cos(a),
      y * R,
      r * R * lip(a) ** clamp(r * 1.2) * sin(a),
    ];
    const outer = [
        [0.2, -0.62],
        [0.48, -0.55],
        [0.78, -0.33],
        [0.96, -0.06],
        [1, 0.05],
      ],
      inner = [
        [1, 0.05],
        [0.93, 0.055],
        [0.86, -0.03],
        [0.7, -0.12],
      ];
    sheet(
      n,
      4,
      (u, t, i, j) => {
        const a = u * tau,
          k = abs(sin((a * ribs) / 2));
        return [...P(a, ...outer[j]), tint(nacre(u * 3 + seed, t * 0.8, 1), 0.56 + 0.4 * k)];
      },
      [0, -1, 0],
    );
    sheet(n, 3, (u, t, i, j) => {
      const a = u * tau,
        k = abs(sin((a * ribs) / 2));
      return [
        ...P(a, ...inner[j]),
        j === 0 ? straw : j === 1 ? gold : nacre(u * 3 + seed, t, 0.8 + 0.25 * k),
      ];
    });
    tube(
      range(n + 1, (i) => {
        const p = P((i / n) * tau, 1.0, 0.06);
        return p;
      }),
      0.024,
      straw,
      5,
    );
    as(5, () =>
      sheet(48, 7, (u, t) => {
        const a = u * tau,
          r = 0.9 * t,
          x = r * R * cos(a),
          z = r * R * sin(a);
        const rings = 0.5 + 0.5 * sin(r * 26 - 1.2 * sin(3 * a + seed));
        return [
          x,
          -0.045 * R + 0.012 * rings,
          z,
          mix(
            mix(deepWater, water, 0.3 + 0.7 * rings),
            foam,
            0.7 * smooth(0.8, 1, rings) * smooth(1, 0.2, r) + 0.55 * smooth(0.8, 0.9, r),
          ),
        ];
      }),
    );
    turn(
      [
        [-0.08 * R, 0.3, bronze],
        [0.04, 0.28, gold],
        [0.09, 0.2, straw],
        [0.12, 0.16, bronze],
        [0.2, 0.14, chalk],
        [0.26, 0.2, brass],
      ],
      20,
    );
    local(0, 0.32, 0, () => clasp(0.23, 5));
    // Spill notch, thrown to the south and a little outward.
    const mouth = half - s * 0.5,
      w = 0.62;
    fall(
      (u) => {
        const p = P(mouth + (u - 0.5) * w * 2 * -1, 1.02, 0.085);
        return p;
      },
      cos(mouth),
      sin(mouth),
      fall0,
      { throws: 0.62, nu: 18, seed },
    );
  }
  function column(top, r = 0.4, leaves = true) {
    // Shafts simply go on down into the cloud.
    const y0 = -9,
      h = top - y0,
      tone = (t) => mix(0x7fb9cc, chalk, smooth(0.2, 0.8, t));
    turn(
      range(9, (i) => {
        const t = i / 8;
        return [y0 + h * t, r * (1 - 0.1 * t), tone(t), 0.17];
      }),
      64,
      16,
    );
    for (const y of [top - 1.55, top - 0.16])
      turn(
        [
          [y - 0.12, r * 0.9, umber],
          [y - 0.09, r * 1.13, bronze],
          [y - 0.04, r * 1.2, gold],
          [y, r * 1.08, coral],
          [y + 0.07, r * 1.08, blush],
          [y + 0.11, r * 1.2, gold],
          [y + 0.15, r * 1.12, straw],
          [y + 0.17, r * 0.9, umber],
        ],
        28,
      );
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10;
      local(r * 1.08 * cos(a), top - 1.52, r * 1.08 * sin(a), () => ball(0.045, chalk, 8));
    }
    if (!leaves) return;
    // Acanthus of small cockles below the bowl.
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      local(r * 0.82 * cos(a), top - 0.02, r * 0.82 * sin(a), () => cockle(0.36, 5, { n: 4, belly: -0.3 }), {
        yaw: half - a,
        pitch: 0.5,
      });
    }
  }
  const turn_ = (x, y, out) => {
    for (const q of sides)
      local(x, y - 0.02, q * 0.32, () => {
        ball(0.085, gold, 12);
      });
    sheet(
      8,
      1,
      (u, t) => {
        const z = lerp(-0.32, 0.32, u);
        return [x - out * 0.01, t ? y - 0.02 : y - 0.34 + 0.5 * z * z, z, t ? straw : brass];
      },
      [-out, 0, 0],
    );
  };
  // Slender aqueduct, x0 inboard to x1 outboard, arch below and water above.
  function aqueduct(xa, xb, y, seed) {
    const n = 28,
      d = 0.29,
      out = xb > xa ? 1 : -1,
      X = (u) => lerp(xa, xb, u),
      Y = (u) => y + 0.16 * u;
    const span = (u) => {
      const q = (u * 2) % 1;
      return 0.3 + 0.72 * (1 - sqrt(max(0, 1 - (2 * q - 1) ** 2)));
    };
    for (const q of sides) {
      sheet(56, 1, (u, t) => [X(u), t ? Y(u) - span(u) : Y(u) - 0.03, q * d, mix(chalk, shade, t * 0.7)], [
        0,
        0,
        q,
      ]);
      sheet(n, 1, (u, t) => [X(u), Y(u) + (t ? 0.05 : -0.05), q * (d + 0.06), t ? straw : bronze], [
        0,
        0.1,
        q,
      ]);
      sheet(n, 1, (u, t) => [X(u), Y(u) + 0.05, q * lerp(d + 0.06, d - 0.09, t), t ? gold : coral]);
      tube(
        range(57, (i) => {
          const u = i / 56;
          return [X(u), Y(u) - span(u), q * (d + 0.01)];
        }),
        0.03,
        brass,
        5,
      );
    }
    as(5, () =>
      sheet(3, 44, (u, t) => {
        const x = X(t),
          z = lerp(-0.2, 0.2, u),
          f = 0.5 + 0.5 * sin(x * 6 + 4 * z + seed);
        return [
          x,
          Y(t) + 0.01 + 0.012 * f,
          z,
          mix(
            mix(deepWater, water, 0.3 + 0.7 * f),
            foam,
            0.8 * smooth(0.75, 0.98, ripple(x * 0.8 + seed, z * 5)),
          ),
        ];
      }),
    );
    for (let i = 1; i < 10; i++)
      for (const q of sides) dome(X(i / 10), Y(i / 10) + 0.05, q * (d - 0.01), 0.036, chalk, gold, 8);
    // A tongue of water drops into the bowl.
    fall((u) => [xa, Y(0) + 0.02, lerp(-0.17, 0.17, u)], -out, 0, 0.2, { throws: 0.3, nu: 6, seed });
    turn_(xa, Y(0), out);
  }
  for (const [i, z] of ranks.entries())
    for (const s of sides) {
      const x = mid + s * 3.3,
        top = 0.62;
      local(x, 0, z, () => {
        column(top);
        local(0, top + 0.5, 0, () => basin(0.74, 7.2, s, i * 2.3 + s));
      });
      finish("Shell basin");
      local(0, 0, z, () => {
        aqueduct(x + s * 0.72, mid + s * 13.5, 1.28, i + s);
      });
      for (const [j, u] of [8.4, 13.4].entries())
        local(mid + s * u, 0, z, () => column(j ? 0.95 : 0.82, 0.32, false));
      finish("Feeder aqueduct");
    }

  // ---- The landing's southern edge is one long cascade.
  {
    const a = 2.62,
      b = 5.85;
    for (const s of sides) {
      const X = (u) => mid + s * lerp(a, b, u);
      local(mid + (s * (a + b)) / 2, 0, head + 0.44, () => flume(b - a), { yaw: PI });
      sheet(8, 1, (u, t) => [X(u), t ? -7 : -0.8, head + 0.5, t ? sea : lagoon], [0, 0, 1]);
      for (let i = 0; i < 3; i++) {
        const u0 = (i + 0.1) / 3,
          u1 = (i + 0.9) / 3,
          m = (u0 + u1) / 2,
          w = abs(X(u1) - X(u0));
        // A half shell pours each sheet clear of the masonry.
        local(X(m), -0.12, head + 0.84, () => {
          sheet(36, 4, (u, t) => {
            const q = lerp(-1, 1, u),
              k = abs(sin(u * 9 * PI)),
              r = 0.5 + 0.5 * t;
            return [
              q * w * 0.54 * r,
              -0.16 * (1 - t) - 0.07 * (1 - q * q) * (1 - t) + 0.035 * k * t,
              t * 0.42 * sqrt(max(0, 1 - 0.72 * q * q)) * (1 + 0.05 * k),
              tint(nacre(u * 2 + i, t, 1.02), 0.62 + 0.4 * k),
            ];
          });
          tube(
            range(37, (j) => {
              const u = j / 36,
                q = lerp(-1, 1, u),
                k = abs(sin(u * 9 * PI));
              return [q * w * 0.54, 0.035 * k + 0.01, 0.42 * sqrt(max(0, 1 - 0.72 * q * q)) * (1 + 0.05 * k)];
            }),
            0.024,
            gold,
            5,
          );
        });
        fall(
          (u) => {
            const q = lerp(-0.92, 0.92, u);
            return [X(m) + q * w * 0.5, -0.06, head + 0.86 + 0.4 * sqrt(max(0, 1 - 0.72 * q * q))];
          },
          0,
          1,
          6.6,
          { throws: 0.75, nu: 26, seed: i * 1.7 + s },
        );
      }
      finish("Gallery cascade");
      // End of the walk: a low rail and a corner basin beyond it.
      local(mid + s * 6.02, 0, (back + head) / 2 + 0.1, () => flume(head - wall + 0.1), {
        yaw: s < 0 ? half : -half,
      });
      local(mid + s * 6.1, 0, head + 0.5, () => newel());
      finish("Gallery end");
    }
  }

  // ---- Gatehouse. A single storey, so the cloud sea carries on behind it.
  const crest = 4.05,
    wing = 6.9;
  {
    // Fish-scale faience, deep at the foot and paler toward the light.
    const w = 0.42,
      rows = 19;
    for (const s of sides) {
      sheet(4, 4, (u, t) => [mid + s * lerp(0.9, wing, u), t * crest, wall - 0.05, lagoon], [0, 0, 1]);
      for (let j = rows - 1; j >= 0; j--)
        for (let i = 0; i < 16; i++) {
          const x = 1.0 + i * w + ((j % 2) * w) / 2,
            y = 0.16 + j * 0.205;
          if (x > wing - 0.1 || hypot(x, y - 1.7) < 1.75) continue;
          const c = mix(
              mix(lagoon, teal, y / crest + rand(-0.12, 0.25)),
              random() < 0.09 ? 0x9fdcd8 : sea,
              rand(0, 0.3),
            ),
            n = 10;
          const pts = range(n + 1, (m) => {
            const a = PI + (m * PI) / n;
            return [
              mid + s * x + w * 0.485 * cos(a),
              y + 0.2 + 0.27 * sin(a),
              wall + 0.012 + (0.03 * j) / rows,
            ];
          });
          const lid = wall + 0.012 + (0.03 * j) / rows,
            top = [-1, 1].map((q) => [
              mid + s * x - q * w * 0.485,
              min(y + 0.42, crest - 0.1),
              lid,
              tint(c, 0.5),
            ]);
          front(
            c,
            ...pts.map(([a, b, d], m) => [
              a,
              b,
              d + 0.012 * sin((PI * m) / n),
              tint(c, 0.8 + 0.5 * sin((PI * m) / n)),
            ]),
            ...top,
          );
          tube(
            pts.map(([a, b, d]) => [a, b, d + 0.014]),
            0.011,
            brass,
            3,
          );
        }
    }
    finish("Fish-scale faience");
    const mould = (rows, gap = 0) => {
      for (const [l, r] of gap
        ? [
            [mid - wing, mid - gap],
            [mid + gap, mid + wing],
          ]
        : [[mid - wing - 0.25, mid + wing + 0.25]])
        for (let i = 1; i < rows.length; i++) {
          const [y0, d0, c0] = rows[i - 1],
            [y1, d1, c1] = rows[i];
          sheet(
            ceil(r - l),
            1,
            (u, t) => [lerp(l, r, u), t ? y1 : y0, wall + (t ? d1 : d0), mix(c0, c1, t ? 0.85 : 0.15)],
            [0, d1 < d0 ? 1 : 0.05, 0.6],
          );
        }
    };
    mould(
      [
        [0, 0.34, lagoon],
        [0.16, 0.34, stoneBlue],
        [0.22, 0.3, chalk],
        [0.24, 0.3, gold],
        [0.29, 0.3, straw],
        [0.31, 0.16, bronze],
        [0.33, 0.1, umber],
      ],
      1.0,
    );
    mould([
      [crest - 0.5, 0, umber],
      [crest - 0.46, 0.1, bronze],
      [crest - 0.4, 0.13, gold],
      [crest - 0.37, 0.09, coral],
      [crest - 0.23, 0.11, blush],
      [crest - 0.2, 0.15, gold],
      [crest - 0.16, 0.3, stoneBlue],
      [crest - 0.06, 0.38, chalk],
      [crest - 0.02, 0.4, gold],
      [crest + 0.02, 0.36, straw],
      [crest + 0.03, 0.3, ivory],
      [crest + 0.03, -0.75, stoneBlue],
    ]);
    slab(mid, crest + 0.02, wall - 0.75, 2 * wing + 0.5, 0.5, 0.3, stoneBlue, chalk);
    // The roof walk is inlaid too; it fills the lens at the gate.
    for (const s of sides) {
      const X = (u) => mid + s * lerp(0.75, wing + 0.12, u);
      for (const [a, b, y, c] of [
        [-0.34, -0.98, 0.034, gold],
        [-0.37, -0.95, 0.038, lagoon],
      ])
        sheet(8, 1, (u, t) => [X(u), crest + y, wall + (t ? b : a), c]);
      for (let i = 0; i < 26; i++)
        for (let j = 0; j < 2; j++) {
          const x = mid + s * (0.95 + i * 0.24 + j * 0.12),
            z = wall - 0.5 - j * 0.24;
          for (const [p, q, b] of [
            [1, 0.9, 0],
            [0.9, 0.5, 1],
            [0.5, 0.42, 0],
            [0.42, 0, 2],
          ])
            sheet(10, 1, (u, t) => {
              const a = PI + u * PI,
                w = 0.125 * (t ? q : p);
              return [
                x + w * cos(a),
                crest + 0.045 + j * -0.003,
                z + w * 1.05 * sin(a) + 0.1,
                b ? (b > 1 ? sea : nacre(x, z, 0.98)) : gold,
              ];
            });
        }
      for (let i = 0; i < 13; i++) dome(X((i + 0.5) / 13), crest + 0.04, wall - 0.43, 0.04, chalk, coral, 8);
    }
    // Breaking waves along the parapet, running in toward the great shell.
    for (const s of sides)
      for (let i = 0; i < 12; i++) {
        const x = mid + s * (2.15 + i * 0.42);
        if (abs(x - mid) > wing) continue;
        local(x, crest + 0.02, wall + 0.12, () => {
          tube(
            range(20, (j) => {
              const t = j / 19,
                a = lerp(-0.5, 4.9, t),
                r = 0.2 * (1 - 0.74 * t);
              return [-s * (0.02 + 0.16 * t ** 0.5) - s * r * cos(a) * -1, 0.17 + r * sin(a), 0];
            }),
            (t) => 0.062 * (1 - 0.72 * t),
            (t) => mix(stoneBlue, foam, t * 1.4),
            6,
          );
          ball(0.055, chalk, 8);
        });
        local(x + s * 0.21, crest - 0.3, wall + 0.11, () => ball(0.05, chalk, 10));
      }
    finish("Gatehouse cornice");
  }
  // Water niches: gilded shell, falling veil, and a pearl-rimmed trough.
  function niche(x, seed) {
    local(x, 0, wall, () => {
      const w = 0.5,
        spring = 1.85,
        arch = (r) => [
          [-w - r, 0.3],
          ...range(17, (i) => {
            const a = PI - (i * PI) / 16;
            return [(w + r) * cos(a), spring + (w + r) * sin(a)];
          }),
          [w + r, 0.3],
        ];
      const N = arch(0).length - 1;
      sheet(
        6,
        10,
        (u, t) => {
          const q = lerp(-1, 1, u),
            y = lerp(0.3, spring + w * sqrt(max(0, 1 - q * q)), t);
          return [q * w, y, 0.055 - 0.0 * q, mix(abyss, 0x2f93ad, 0.25 + 0.75 * t)];
        },
        [0, 0, 1],
      );
      const order = [
        [0, 0.06, umber],
        [0.02, 0.16, bronze],
        [0.05, 0.19, straw],
        [0.08, 0.16, gold],
        [0.1, 0.12, coral],
        [0.17, 0.13, blush],
        [0.19, 0.17, gold],
        [0.22, 0.2, chalk],
        [0.34, 0.2, chalk],
        [0.38, 0.08, shade],
      ];
      for (let i = 1; i < order.length; i++) {
        const A = arch(order[i - 1][0]),
          B = arch(order[i][0]);
        sheet(
          N,
          1,
          (u, t, m) => [...(t ? B : A)[m], order[t ? i : i - 1][1], order[t ? i : i - 1][2]],
          [0, 0, 1],
        );
      }
      for (let i = 0; i <= 12; i++) {
        const a = PI - (i * PI) / 12;
        local((w + 0.28) * cos(a), spring + (w + 0.28) * sin(a), 0.205, () =>
          ball(0.036, nacre(i * 0.3, seed, 1.15), 8),
        );
      }
      local(0, spring - 0.12, 0.1, () =>
        cockle(0.52, 9, { belly: 0.3, c: (a, b) => mix(brass, straw, 0.35 + 0.6 * b) }),
      );
      fall((u) => [lerp(-0.33, 0.33, u), spring - 0.1, 0.27], 0, 1, 1.48, { throws: 0.1, nu: 14, seed });
      // Trough, within the solid wall tile.
      const T0 = 0.16,
        D = 0.7;
      sheet(
        28,
        5,
        (u, t, i, j) => {
          const [r, y] = [
              [0.82, 0.02],
              [0.94, 0.1],
              [1, 0.3],
              [1.04, 0.36],
              [0.97, 0.39],
              [0.9, 0.33],
            ][j],
            a = u * PI,
            k = abs(sin(u * 9 * PI));
          return [
            0.74 * r * cos(a),
            y,
            0.06 + (D - T0) * r * (1 + 0.06 * k * r) * sin(a),
            [stoneBlue, ivory, chalk, gold, straw, bronze][j],
          ];
        },
        [0, 0.4, 1],
      );
      as(5, () =>
        sheet(18, 4, (u, t) => {
          const a = u * PI,
            X = 0.68 * t * cos(a),
            Z = 0.06 + 0.5 * t * sin(a);
          return [
            X,
            0.335,
            Z,
            mix(
              pool(x + X * 2, Z * 3),
              foam,
              0.8 * exp(-(((Z - 0.32) / 0.09) ** 2)) * smooth(0.5, 0.3, abs(X)),
            ),
          ];
        }),
      );
    });
  }
  function pilaster(x) {
    local(x, 0, wall + 0.13, () => {
      slab(0, 0.42, 0.06, 0.5, 0.44, 0.42, stoneBlue, chalk);
      turn(
        [
          [0.4, 0.24, gold],
          [0.47, 0.25, straw],
          [0.5, 0.2, bronze],
        ],
        20,
      );
      turn(
        range(5, (i) => [0.5 + i * 0.72, 0.2 - 0.006 * i, chalk, 0.17]),
        48,
        12,
      );
      turn(
        [
          [3.32, 0.2, bronze],
          [3.38, 0.25, gold],
          [3.42, 0.22, coral],
          [3.5, 0.22, blush],
          [3.54, 0.26, straw],
          [3.57, 0.22, chalk],
          [3.6, 0, chalk],
        ],
        20,
      );
      // Clasping light at shoulder height.
      turn(
        [
          [2.06, 0.2, bronze],
          [2.12, 0.25, gold],
          [2.2, 0.23, straw],
          [2.24, 0.2, bronze],
        ],
        20,
      );
      tube(
        range(8, (i) => {
          const t = i / 7;
          return [0, 2.14 - 0.16 * sin(PI * t), 0.2 + 0.2 * t];
        }),
        0.035,
        brass,
        6,
      );
      local(0, 2.2, 0.4, () => clasp(0.15));
    });
  }
  for (const s of sides) {
    for (const [i, x] of [3.55, 5.55].entries()) {
      niche(mid + s * x, i * 2 + s);
      finish("Water niche");
    }
    for (const x of [2.45, 4.55, 6.6]) pilaster(mid + s * x);
    finish("Pearl pilasters");
    // Corner tourelle, water spilling from its crown to the clouds outside.
    local(mid + s * 7.25, 0, wall + 0.1, () => {
      const r = 0.62;
      turn(
        range(8, (i) => [lerp(-9, 4.1, i / 7), r, mix(0x7fb9cc, chalk, i / 5), 0.1]),
        64,
        16,
      );
      for (const y of [0.2, 1.9, 3.95])
        turn(
          [
            [y - 0.05, r, umber],
            [y, r * 1.13, gold],
            [y + 0.05, r * 1.08, coral],
            [y + 0.13, r * 1.08, blush],
            [y + 0.18, r * 1.15, straw],
            [y + 0.2, r * 0.9, umber],
          ],
          32,
        );
      local(0, 4.76, 0, () => basin(0.9, 10.2, -s * -1, 4 + s));
    });
    finish("Corner tourelle");
  }

  // The archway: a scallop taller than the wall, opened by the door.
  {
    const w = 0.76,
      spring = 1.62;
    const jamb = (r) => [
      [-w - r, 0],
      ...range(25, (i) => {
        const a = PI - (i * PI) / 24;
        return [(w + r) * cos(a), spring + (w + r) * sin(a)];
      }),
      [w + r, 0],
    ];
    local(gate.x, 0, wall, () => {
      const N = jamb(0).length - 1;
      // Throat, warming from daylight to Sidney's garnet.
      const depth = -2.5;
      for (const [a, b, c, d] of [
        [0.1, -0.7, stoneBlue, 0x6d5d84],
        [-0.7, -1.6, 0x6d5d84, 0x7a2448],
        [-1.6, depth, 0x7a2448, 0xc22445],
      ])
        sheet(N, 1, (u, t, m) => [...jamb(0)[m], t ? b : a, t ? d : c], [0, -1, 0]);
      as(5, () => {
        const pts = jamb(0),
          s = v(0, 1.3, depth + 0.02, new T.Color(1.9, 0.5, 0.36));
        const e = pts.map(([x, y]) => v(x, y, depth + 0.02, new T.Color(0.62, 0.05, 0.13)));
        for (let i = 0; i < e.length; i++) bin.indices.push(s, e[(i + 1) % e.length], e[i]);
      });
      flat(0.001, stoneBlue, [-w, depth, garnet], [w, depth, garnet], [w, 0.8, ivory], [-w, 0.8, ivory]);
      const order = [
        [0, 0.06, umber],
        [0, 0.2, bronze],
        [0.035, 0.3, straw],
        [0.08, 0.3, gold],
        [0.1, 0.23, umber],
        [0.12, 0.24, coral],
        [0.2, 0.28, blush],
        [0.22, 0.28, gold],
        [0.25, 0.22, bronze],
      ];
      for (let i = 1; i < order.length; i++) {
        const A = jamb(order[i - 1][0]),
          B = jamb(order[i][0]);
        sheet(N, 1, (u, t, m) => [...(t ? B : A)[m], order[t ? i : i - 1][1], order[t ? i : i - 1][2]], [
          0,
          i === 1 ? -0.2 : 0,
          1,
        ]);
      }
      for (let i = 0; i <= 16; i++) {
        const a = PI - (i * PI) / 16;
        local((w + 0.16) * cos(a), spring + (w + 0.16) * sin(a), 0.28, () => ball(0.045, chalk, 10));
      }
      for (const s of sides)
        for (let i = 0; i < 5; i++) local(s * (w + 0.16), 0.3 + i * 0.27, 0.28, () => ball(0.045, chalk, 10));
      // Fan of the great shell. Ribs swell outward and roll to a scalloped lip.
      const ribs = 15,
        r0 = w + 0.25,
        r1 = 2.42,
        per = 8;
      const F = (u, t) => {
        const a = lerp(-0.12, PI + 0.12, u),
          k = abs(sin(u * ribs * PI)) ** 0.8;
        // Shorten the valleys, keeping the crown seat and the jambs fixed.
        const flute = 0.05 * k - 0.085 * (1 - k) * sin(PI * u);
        const r = lerp(r0, r1 * (1 + flute), t);
        return [
          -r * cos(a),
          spring + r * sin(a),
          0.2 + 0.34 * sin(PI * t * 0.62) + 0.13 * k * (0.25 + 0.75 * t),
          k,
        ];
      };
      sheet(
        ribs * per,
        10,
        (u, t) => {
          const [x, y, z, k] = F(u, t);
          const lining = mix(0x531e43, garnet, k);
          const pearl = nacre(u * 1.3 + 0.1, t * 0.72, 1.08);
          const lip = smooth(0.68, 0.94, t);
          const body = mix(lining, pearl, smooth(0.08, 0.74, t));
          const reflected = mix(body, 0xffefd5, lip * 0.74);
          return [x, y, z, tint(reflected, 0.42 + 0.67 * k)];
        },
        [0, 0, 1],
      );
      sheet(
        ribs * per,
        1,
        (u, t) => {
          const [x, y, z] = F(u, 1);
          return [x, y, t ? 0.02 : z, t ? shade : bronze];
        },
        [0, 1, 0],
      );
      tube(
        range(ribs * per + 1, (i) => {
          const p = F(i / ribs / per, 1);
          return [p[0], p[1], p[2] + 0.01];
        }),
        0.05,
        (t) => mix(gold, straw, 0.5 + 0.5 * sin(t * 40)),
        6,
      );
      for (let i = 1; i < ribs; i++)
        tube(
          range(9, (j) => {
            const p = F(i / ribs, 0.06 + (0.92 * j) / 8);
            return [p[0], p[1], p[2] + 0.012];
          }),
          (t) => 0.012 + 0.016 * t,
          gold,
          4,
        );
      for (let i = 0; i < ribs; i++) {
        const p = F((i + 0.5) / ribs, 0.9);
        local(p[0], p[1], p[2] + 0.02, () => ball(0.07, nacre(i * 0.31, 0.2, 1.2), 10));
      }
      // Crown pearl, held in talons at the tip of the fan.
      local(0, spring + r1 + 0.02, 0.42, () => {
        for (const s of sides)
          for (const k of [0, 1])
            tube(
              range(16, (j) => {
                const t = j / 15,
                  a = lerp(-1.4, 3.6, t),
                  r = (0.34 - 0.1 * k) * (1 - 0.78 * t);
                return [
                  s * (0.3 + 0.34 * k + 0.2 * t + r * cos(a) * 0.7),
                  -0.02 - 0.1 * k + r * sin(a),
                  0.02,
                ];
              }),
              (t) => 0.062 * (1 - 0.75 * t),
              (t) => mix(brass, straw, t),
              6,
            );
        clasp(0.34, 5);
      });
      // Fluted jambs carry the shell.
      for (const s of sides)
        local(s * 1.36, 0, 0.28, () => {
          slab(0, 0.3, 0, 0.62, 0.32, 0.5, stoneBlue, chalk);
          turn(
            [
              [0.28, 0.27, gold],
              [0.36, 0.28, straw],
              [0.4, 0.22, bronze],
            ],
            24,
          );
          turn(
            [
              [0.4, 0.225, ivory, 0.17],
              [1.28, 0.21, chalk, 0.17],
            ],
            48,
            12,
          );
          turn(
            [
              [1.26, 0.22, bronze],
              [1.32, 0.29, gold],
              [1.38, 0.3, coral],
              [1.46, 0.33, blush],
              [1.52, 0.37, straw],
              [1.56, 0.33, gold],
              [1.62, 0.2, chalk],
              [1.64, 0, chalk],
            ],
            24,
          );
        });
    });
  }
  finish("Scallop archway");

  // ---- South threshold, all three tiles open, then a stair into the clouds.
  slab(mid, 0.024, south + 0.06, east - west, 0.03, 0.4, bronze, straw, 0.012);
  slab(mid, 0.03, south + 0.06, east - west - 0.04, 0.01, 0.32, umber, lagoon, 0.004);
  for (let i = 0; i < 15; i++) {
    const x = west + (i + 0.5) * 0.2;
    dome(x, 0.029, south + 0.06, i % 5 === 2 ? 0.085 : 0.04, nacre(i * 0.3, 1, 1.2), gold, 12);
  }
  for (let i = 0; i < 17; i++) {
    const y = -0.21 * (i + 1),
      z = landing + 0.2 + i * 0.4,
      w = 3.05;
    const haze = (c) => mix(c, 0xf3d3d6, smooth(4, 17, i) * 0.75);
    slab(mid, y, z, w, 0.5, 0.44, haze(stoneBlue), haze(i % 2 ? chalk : ivory), 0.03);
    for (const s of sides) {
      const a = z - 0.19,
        b = z + 0.2,
        X = (r) => mid + s * r,
        h = y + 0.008;
      flat(h, haze(abyss), [X(0), a], [X(1.03), a], [X(1.03), b], [X(0), b]);
      const V = (c, p, q, dy) =>
        flat(h + dy, haze(c), [X(0), p + 0.13], [X(0.77), p], [X(0.77), min(q, b)], [X(0), min(q + 0.13, b)]);
      V(0xc98426, a, a + 0.12, 0.003);
      V(0xeaad4a, a + 0.12, a + 0.24, 0.004);
      V(0xb87224, a + 0.24, a + 0.36, 0.003);
      flat(h + 0.008, haze(straw), [X(0), b - 0.035], [X(0.9), b - 0.035], [X(0.9), b], [X(0), b]);
      for (const q of [a + 0.1, a + 0.28])
        flat(h + 0.006, haze(gold), [X(0.77), q - 0.08], [X(0.77), q + 0.08], [X(0.95), q]);
      dome(X(1.27), y + 0.002, z, 0.05, haze(coral), haze(gold), 8);
      // Stepped pools take the rails' water down beside the treads.
      slab(mid + s * 2, y + 0.3, z, 0.92, 0.8, 0.44, haze(stoneBlue), haze(coral), 0.05);
      as(5, () =>
        sheet(5, 3, (u, t) => {
          const x = lerp(-0.3, 0.3, u),
            f = ripple(x * 3 + i, t * 2);
          return [
            mid + s * 2 + x,
            y + 0.315 + 0.01 * f,
            lerp(z - 0.2, z + 0.2, t),
            haze(
              mix(
                mix(deepWater, water, 0.3 + 0.7 * f),
                foam,
                0.7 * smooth(0.6, 1, 1 - t) + 0.4 * smooth(0.7, 1, f),
              ),
            ),
          ];
        }),
      );
      fall((u) => [mid + s * 2 + lerp(-0.29, 0.29, u), y + 0.33, z + 0.2], 0, 1, 0.22, {
        throws: 0.06,
        nu: 7,
        seed: i + s,
        k: 1,
      });
      for (const q of sides) dome(mid + s * 2 + q * 0.385, y + 0.302, z, 0.045, haze(chalk), haze(gold), 8);
    }
    if (i % 3 === 2) finish("Cloud stair");
  }
  for (const s of sides)
    for (const y of [-0.9])
      slab(mid + s * 0.9, y, (head + landing) / 2, 2.6, 1.2, landing - head, lagoon, lagoon);
  finish("Bridge soffit");

  // ---- Cloud sea. Cumulus heads are one smooth union, warm where they face
  // the sun, lavender in their folds, with blue water far below the breaks.
  {
    const x0 = mid - 22.4,
      x1 = mid + 22.4,
      za = -31.2,
      zb = 25.2,
      puffs = [];
    const put = (x, z, r, y) => puffs.push([x, y, z, r]);
    // Each cumulus is a broad heart with smaller heads budding from it.
    for (let z = za; z < zb; z += 2.5)
      for (let x = x0; x < x1; x += 2.5) {
        const X = x + rand(-1, 1),
          Z = z + rand(-1, 1),
          open = sin(X * 0.33 + 1.3 * sin(Z * 0.21)) * cos(Z * 0.37 + 0.4 * X);
        if (open > 0.66) continue;
        const R = rand(1.25, 2.15) * (1 - 0.3 * max(0, open)),
          lift = 1.9 * smooth(6, 13, abs(X - mid)) * random() + 1.3 * smooth(0, -9, Z) * random();
        const y = cloudbase - 1.55 - 0.9 * max(0, open) + lift;
        put(X, Z, R, y);
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4 + rand(-0.4, 0.4),
            d = R * rand(0.45, 1.1),
            r = R * rand(0.24, 0.5);
          put(X + d * cos(a), Z + d * sin(a), r, y + 0.78 * sqrt(max(0.1, R * R - d * d)) + rand(-0.1, 0.22));
        }
      }
    // Spray billows where the water lands, and banks round the last steps.
    for (const s of sides) {
      for (let i = 0; i < 9; i++)
        put(
          mid + s * rand(2.7, 6.1),
          head + rand(1.5, 2.2),
          rand(0.5, 0.85),
          cloudbase - 0.2 + rand(-0.1, 0.35),
        );
      for (const z of ranks)
        for (let i = 0; i < 4; i++)
          put(mid + s * rand(3.3, 4.6), z + rand(1, 1.7), rand(0.4, 0.7), cloudbase + rand(-0.2, 0.3));
      for (let i = 0; i < 12; i++)
        put(mid + s * rand(2.4, 5), 17.5 + rand(0, 4), rand(0.7, 1.3), -4.6 + rand(-0.4, 0.9));
    }
    for (let i = 0; i < 12; i++)
      put(mid + rand(-2.6, 2.6), 21 + rand(0, 2), rand(0.7, 1.2), -4.2 + rand(-0.2, 0.5));
    const cell = 3,
      cells = new Map(),
      key = (a, b) => a * 1000 + b;
    for (const p of puffs)
      for (let a = floor((p[0] - p[3]) / cell); a <= floor((p[0] + p[3]) / cell); a++)
        for (let b = floor((p[2] - p[3]) / cell); b <= floor((p[2] + p[3]) / cell); b++) {
          if (!cells.has(key(a, b))) cells.set(key(a, b), []);
          cells.get(key(a, b)).push(p);
        }
    const floorY = -9.5;
    const height = (x, z) => {
      let h = floorY,
        k = 0.09;
      for (const [a, y, c, r] of cells.get(key(floor(x / cell), floor(z / cell))) ?? []) {
        const d = r * r - (x - a) ** 2 - (z - c) ** 2;
        if (d <= 0) continue;
        const q = y + sqrt(d) * 0.92 - 0.25 * exp(-d * 9),
          t = clamp(0.5 + (0.5 * (q - h)) / k);
        h = lerp(h, q, t) + k * t * (1 - t);
      }
      return h + 0.05 * sin(5.1 * x + 2 * sin(3 * z)) * sin(4.7 * z + 1.4 * sin(2.6 * x)) * smooth(-8, -6, h);
    };
    const peach = 0xffeddc,
      rose = 0xf7c4c6,
      lilac = 0xa9a4dc,
      dusk = 0x7f8fd0,
      ocean = 0x3f9ccb;
    // Past the modelled banks the haze closes over a plain far layer.
    for (const [a, b, c, d] of [
      [x0 - 32, x0 + 0.4, za, zb],
      [x1 - 0.4, x1 + 32, za, zb],
      [x0 - 32, mid, za - 32, za + 0.4],
      [mid, x1 + 32, za - 32, za + 0.4],
    ]) {
      as(5, () =>
        sheet(16, 18, (u, t) => {
          const x = lerp(a, b, u),
            z = lerp(c, d, t);
          return [
            x,
            -6.3 + 0.5 * sin(x * 0.7 + sin(z)) * sin(z * 0.6),
            z,
            tint(mix(lilac, peach, 0.55 + 0.45 * sin(x * 0.9 + 2 * sin(z * 0.5))), 1.1),
          ];
        }),
      );
      as(5, () => sheet(4, 4, (u, t) => [lerp(a, b, u), -9.52, lerp(c, d, t), ocean]));
      finish("Far cloud");
    }
    const patch = (xa, xb, a, b, step) =>
      as(5, () => {
        const nu = Math.round((xb - xa) / step),
          nv = Math.round((b - a) / step);
        sheet(nu, nv, (u, t, i, j) => {
          const x = lerp(xa, xb, u),
            z = lerp(a, b, t);
          // Fine edges meet the coarse grid without a crack.
          const seamX = step < 0.3 && j % 2 && abs(abs(x - mid) - 11.2) < 0.01,
            seamZ = step < 0.3 && i % 2 && abs(z - 4.4) < 0.01;
          const y = seamX
            ? (height(x, z - step) + height(x, z + step)) / 2
            : seamZ
              ? (height(x - step, z) + height(x + step, z)) / 2
              : height(x, z);
          // Folds darken by comparing with the neighbourhood.
          let ring = 0;
          for (const [p, q] of [
            [0.45, 0],
            [-0.45, 0],
            [0, 0.45],
            [0, -0.45],
          ])
            ring += max(-8, height(x + p, z + q));
          const bump = y - ring / 4,
            sunny = smooth(-0.5, 0.6, (height(x - 0.25, z - 0.1) - height(x + 0.25, z + 0.1)) * 1.1 + 0.25);
          let c = mix(
            mix(dusk, lilac, smooth(-7.6, -6.2, y)),
            rose,
            smooth(-6.3, -5.3, y) * 0.7 + 0.4 * sunny,
          );
          c = mix(c, peach, smooth(-0.05, 0.3, bump) * 0.85 + 0.3 * sunny * smooth(-6.2, -4.8, y));
          c = mix(c, 0x8f92d6, 0.85 * smooth(0.02, -0.42, bump));
          c = mix(ocean, c, smooth(-9.2, -7.4, y));
          return [x, max(-9.5, y), z, tint(c, 1.18)];
        });
      });
    for (const [a, b] of [
      [4.4, 11.2],
      [11.2, 18],
      [18, zb],
    ])
      for (const [l, r] of [
        [mid - 11.2, mid],
        [mid, mid + 11.2],
      ]) {
        patch(l, r, a, b, 0.2);
        finish("Cloud sea");
      }
    for (const [l, r] of [
      [x0, mid - 11.2],
      [mid + 11.2, x1],
    ]) {
      patch(l, r, 4.4, zb, 0.4);
      finish("Cloud banks");
    }
    for (const [l, r] of [
      [x0, mid],
      [mid, x1],
    ]) {
      patch(l, r, za, 4.4, 0.4);
      finish("Clouds beyond the gate");
    }
  }
}
