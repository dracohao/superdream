// Sootopolis • the Rain Hall
export const name = "Sootopolis City Gym 1F";
export const indoor = true;
export const actors = {
  1: 8, // Juan
  2: 2, // Gym Guide
};

export default function rainHall({ T, root, map, random }) {
  const { PI, sin, cos, sqrt, hypot, abs, min, max, exp, floor, ceil } = Math;
  const tau = 2 * PI,
    half = PI / 2,
    sides = [-1, 1];
  const list = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const between = (a, b) => a + random() * (b - a);
  const lerp = (a, b, t) => a + (b - a) * t;
  const saturate = (t) => max(0, min(1, t));
  const night = 0x0d1b37,
    ink = 0x132a47,
    iron = 0x164456,
    petrol = 0x135c6a;
  const jade = 0x149486,
    jadeite = 0x68dbb3,
    mint = 0xadffe3,
    ice = 0xdbfbff;
  const sapphire = 0x173d89,
    cobalt = 0x1f65af,
    lagoon = 0x14accc,
    aqua = 0x52e7f5;
  const violet = 0x5d519a,
    pearl = 0xfff4d5,
    shell = 0xe6c5aa,
    china = 0x99bbc4;
  const bronze = 0xb26934,
    gold = 0xf2ac42,
    gilt = 0xffda7a;
  const garnet = 0x86244b,
    coral = 0xf05258,
    peach = 0xffac76;
  const colors = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const tint = (c, t) => color(c).clone().multiplyScalar(t);
  const mix = (a, b, t) => color(a).clone().lerp(color(b), t);
  const light = tint(0xffde82, 1.67),
    glint = tint(0xfff9eb, 2.2);
  const seaLight = tint(0x82fff7, 1.6);

  // Build continuous profiles with shared normals. Split at mouldings and
  // facets. Keep assemblies local for the field compiler's spatial batches.
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide });
  let pos = [],
    rgb = [],
    idx = [],
    frame = new T.Matrix4();
  const p = new T.Vector3();
  function place(x, y, z, draw, yaw = 0, pitch = 0, scale = 1) {
    const parent = frame;
    const basis = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, 0, "YXZ"));
    basis.scale(new T.Vector3(scale, scale, scale)).setPosition(x, y, z);
    frame = parent.clone().multiply(basis);
    draw();
    frame = parent;
  }
  function vertex(x, y, z, c) {
    const i = pos.length / 3;
    p.set(x, y, z).applyMatrix4(frame).toArray(pos, pos.length);
    color(c).toArray(rgb, rgb.length);
    return i;
  }
  function finish(label) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = label;
    root.add(mesh);
    pos = [];
    rgb = [];
    idx = [];
  }
  function patch(n, m, draw, wrap = false) {
    const start = pos.length / 3,
      stride = wrap ? n : n + 1;
    for (let j = 0; j <= m; j++)
      for (let i = 0; i < stride; i++) {
        draw(i / n, j / m, i, j);
        if (j && i < n) {
          const a = start + (j - 1) * stride + i,
            b = start + (j - 1) * stride + ((i + 1) % stride);
          idx.push(a, b, a + stride, b, b + stride, a + stride);
        }
      }
  }
  function face(c, ...points) {
    const start = pos.length / 3;
    for (const q of points) vertex(q[0], q[1], q[2], q[3] ?? c);
    for (let i = 2; i < points.length; i++) idx.push(start, start + i - 1, start + i);
  }
  // Drawing plane faces south. A quarter turn lays the same marquetry in the floor.
  function oval(x, y, z, rx, ry, c, n = 16, edge = c) {
    const a = vertex(x, y, z, c);
    for (let i = 0; i < n; i++) {
      const t = (tau * i) / n;
      vertex(x + rx * cos(t), y + ry * sin(t), z, edge);
      idx.push(a, a + i + 1, a + 1 + ((i + 1) % n));
    }
  }
  function arc(x, y, z, rx, ry, w, c, start = 0, end = tau, n = 32) {
    patch(n, 1, (u, v) => {
      const t = lerp(start, end, u),
        d = w * (0.5 - v);
      vertex(x + (rx + d) * cos(t), y + (ry + d) * sin(t), z, c);
    });
  }
  function turn(x, z, rows, n = 12) {
    patch(
      n,
      rows.length - 1,
      (u, v, i, j) => {
        const [y, r, c] = rows[j],
          a = tau * u;
        vertex(x + r * cos(a), y, z - r * sin(a), c);
      },
      true,
    );
    const [y, r, c] = rows[rows.length - 1];
    const a = vertex(x, y, z, c);
    for (let i = 0; i < n; i++) idx.push(a, a - n + i, a - n + ((i + 1) % n));
  }
  function jewel(x, y, z, r, h, c, n = 8) {
    const tip = max(0.0028, r * 0.1);
    turn(
      x,
      z,
      [
        [y - h, tip, tint(c, 0.37)],
        [y - 0.37 * h, r * 0.84, tint(c, 0.68)],
        [y + 0.14 * h, r, c],
        [y + 0.74 * h, r * 0.65, mix(c, pearl, 0.28)],
        [y + h, tip, glint],
      ],
      n,
    );
  }
  // Transport the cross-section along each tendril, including its return curl.
  function stem(path, r, c, n = 5) {
    const v = path.map((a) => new T.Vector3(...a));
    const axis = new T.Vector3(),
      a = new T.Vector3(),
      b = new T.Vector3();
    patch(
      n,
      v.length - 1,
      (u, f, i, j) => {
        if (!i) {
          axis.subVectors(v[min(j + 1, v.length - 1)], v[max(0, j - 1)]).normalize();
          if (!j) a.set(...(abs(axis.z) > 0.9 ? [1, 0, 0] : [0, 0, 1]));
          b.crossVectors(axis, a).normalize();
          a.crossVectors(b, axis);
        }
        const dx = r * cos(u * tau),
          dy = r * sin(u * tau),
          q = v[j];
        vertex(q.x + a.x * dx + b.x * dy, q.y + a.y * dx + b.y * dy, q.z + a.z * dx + b.z * dy, c);
      },
      true,
    );
  }
  const curve = (n, fn) => list(n + 1, (i) => fn(i / n));
  function scroll(points, r, c, n = 10, k = 5) {
    const spline = new T.CatmullRomCurve3(points.map((q) => new T.Vector3(...q)));
    stem(
      curve(n, (t) => spline.getPoint(t).toArray()),
      r,
      c,
      k,
    );
  }
  function lozenge(x, y, z, w, h, c) {
    face(c, [x, y - h, z], [x + w, y, z], [x, y + h, z, pearl], [x - w, y, z]);
  }

  // Three separate sheets and the three *changing* waterfalls belong to
  // IceGym. The two permanent stair treads at z=20,21 belong to the foyer.
  const spans = [
    [1.5, 3.5, 5.5],
    [3.5, 5.5, 0.5],
    [5.5, 9.5, 5.5],
    [9.5, 11.5, 0.5],
    [11.5, 14.5, 3.5],
    [14.5, 16.5, 0.5],
    [16.5, 19.5, 1.5],
    [19.5, 21.5, 0.5],
    [21.5, 25.5, 3.5],
  ];
  const cx = map.events.find((e) => e.id === 1).x;
  // A single continuous vault below the full course. No bright bottom
  // through an opened tile or a gap between two moving surfaces.
  patch(20, 28, (u, v) => {
    const x = -0.5 + u * map.width,
      z = map.height - 0.5 - v * map.height;
    const a = sin(0.73 * x + z) * cos(0.91 * z - 0.65 * x);
    vertex(x, -1.72 + 0.12 * a, z, mix(0x050a20, 0x0c2c49, 0.38 + 0.31 * a));
  });
  finish("Submerged vault");

  // The ironwork hangs on the outside of the actual half-tile boundaries.
  // Each run has local +Z pointing into the water, never into a live cell.
  function bank(x, z, length, yaw, railHeight, sections, label, corner) {
    place(
      x,
      0,
      z,
      () => {
        const profile = [
          [0.01, -1.78, night],
          [0.01, -0.43, iron],
          [0.018, -0.21, petrol],
          [0.018, -0.09, jade],
          [0.036, -0.054, china],
          [0.065, -0.025, pearl],
          [0.177, -0.025, shell],
          [0.198, -0.046, gold],
          [0.207, -0.115, bronze],
          [0.195, -0.16, ink],
          [0.18, -0.38, iron],
          [0.16, -0.6, night],
        ];
        // Rime collects along the inner bevel, fading into warm stone at the joints.
        patch(ceil(length * 2), profile.length - 1, (q, v, i, j) => {
          const t = 1 - q;
          const [d, h, c] = profile[j];
          // Mitre the moulding. Trim the inside corners of each sluice.
          const m = corner ? corner : (t * 2 - 1) * (railHeight > 0.5 ? 1 : -1);
          const wash = sin(PI * t) * (0.62 + 0.25 * cos(4 * t * length + x) + 0.13 * sin(z + 9 * t * length));
          const glaze = j === 3 ? lagoon : j === 4 ? aqua : ice;
          vertex((t - 0.5) * length + m * d, h, d, j >= 3 && j <= 6 ? mix(c, glaze, wash) : c);
        });
        const trim = corner ? 0.202 : 0;
        place(corner * trim * 0.5, 0, 0, () => railing(length - trim, railHeight, sections));
      },
      yaw,
    );
    finish(label);
  }
  function railing(length, h, count) {
    const d = 0.132,
      w = (length - 0.27) / count;
    const end = (length - 0.27) * 0.5;
    for (const [y, r, c] of [
      [0.062, 0.026, petrol],
      [h - 0.048, 0.047, iron],
      [h, 0.035, gold],
    ]) {
      stem(
        [
          [-end, y, d],
          [end, y, d],
        ],
        r,
        c,
        7,
      );
    }
    for (let i = 0; i <= count; i++) {
      const x = -end + i * w;
      turn(
        x,
        d,
        [
          [-0.04, 0.098, ink],
          [0.056, 0.104, bronze],
          [0.093, 0.082, gilt],
          [0.134, 0.052, iron],
          [h - 0.065, 0.048, petrol],
          [h, 0.082, gold],
          [h + 0.053, 0.063, gilt],
        ],
        7,
      );
      if (i === 0 || i === count) jewel(x, h + 0.093, d, 0.063, 0.093, jadeite);
      if (i === count) break;
      const mid = x + w / 2;
      for (const s of sides) {
        const q = (u, v) => [mid + s * w * u, 0.07 + (h - 0.12) * v, d];
        scroll(
          [q(0, 0.04), q(0.12, 0.64), q(0.32, 0.84), q(0.39, 0.52), q(0.3, 0.3), q(0.24, 0.47)],
          0.021,
          petrol,
          8,
          4,
        );
        scroll([q(0.47, 0.04), q(0.25, 0.07), q(0.12, 0.4), q(0, 1)], 0.014, gold, 5, 4);
      }
      lozenge(mid, h * 0.56, d + 0.024, min(0.067, w * 0.105), h * 0.24, gilt);
      lozenge(mid, h * 0.56, d + 0.029, min(0.042, w * 0.07), h * 0.16, jade);
    }
  }
  for (const [i, [start, end, width]] of spans.entries()) {
    for (const s of sides) {
      const long = width > 0.5;
      bank(
        cx + s * width,
        (start + end) * 0.5,
        end - start,
        s * half,
        long ? 0.6 : 0.39,
        long ? (end - start === 2 ? 2 : 3) : 1,
        "Gilded side galleries",
        0,
      );
      if (!i) continue;
      const prev = spans[i - 1][2],
        len = abs(width - prev);
      const near = width < prev;
      bank(
        cx + s * (min(prev, width) + len / 2),
        start,
        len,
        near ? 0 : PI,
        near ? 0.32 : 0.54,
        ceil(len / 1.52),
        "Wave balustrade",
        near ? s : -s,
      );
    }
  }

  // The stones are permanent collision, including the two on the north
  // edges which the cartridge draws with an ice lip (0x216).
  function skerry(x, z) {
    const n = 9,
      phase = random() * tau;
    // Bevelled shoulders fill the corners down to the vault so the
    // outcrops still read as solid ground from the high camera.
    const foot = [
      [-0.47, -0.385],
      [-0.397, -0.475],
      [0.38, -0.474],
      [0.478, -0.361],
      [0.473, 0.362],
      [0.411, 0.478],
      [-0.348, 0.477],
      [-0.475, 0.39],
    ];
    const strata = [
      [-0.84, 0.99, night],
      [-0.078, 1, iron],
      [-0.036, 0.954, 0x598eaa],
      [0.042, 0.81, 0x31546e],
    ];
    patch(
      8,
      3,
      (u, v, i, j) => {
        const [dx, dz] = foot[(8 - i) % 8],
          [y, k, c] = strata[j];
        vertex(x + dx * k, y, z + dz * k, c);
      },
      true,
    );
    band(x, 0.035, z, 0.78, 0.78, iron);
    const outline = list(n, (i) => {
      const a = phase + (tau * (i + between(-0.16, 0.16))) / n;
      return [cos(a) * between(0.345, 0.446), sin(a) * between(0.345, 0.446), between(-0.07, 0.07)];
    });
    const course = [
      [-1.76, 0.62, night],
      [-0.25, 0.95, iron],
      [0.008, 1, ink],
      [0.085, 1, petrol],
      [0.27, 0.86, 0x437593],
      [0.36, 0.79, 0x608baf],
      [0.385, 0.8, china],
      [0.51, 0.54, 0x729bbb],
      [0.558, 0.5, 0xafd5de],
      [0.63, 0.28, ice],
    ];
    const dx = between(-0.1, 0.1),
      dz = between(-0.1, 0.1);
    const rings = course.map(([y, r, c], i) =>
      outline.map(([u, v, d], j) => {
        const lean = i / 9,
          k = lean ** 2;
        // A windward shelf of clear ice under the milky crown. The lee
        // side exposes the schist. Keep the entire shelf inside the stone foot.
        const wind = 0.5 + 0.5 * cos(phase + (tau * j) / n + x * 0.8 + z);
        const lip = i === 6 ? 0.12 * wind : i === 8 ? 0.16 * wind : 0;
        const rind = mix(0x3964a1, 0x36cbd8, wind);
        const pigment =
          i === 5
            ? rind
            : i === 6
              ? mix(rind, ice, 0.68)
              : i === 7
                ? mix(0x245b92, 0x63e0e3, wind)
                : i === 8
                  ? mix(china, ice, wind)
                  : c;
        return [x + dx * k + (r + lip) * u, y + d * lean, z + dz * k + (r + lip) * v, pigment];
      }),
    );
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        f = between(0.63, 1.12);
      for (let k = 1; k < course.length; k++) {
        const a = rings[k - 1],
          b = rings[k];
        const facet = (q) => [q[0], q[1], q[2], tint(q[3], f)];
        face(null, facet(a[i]), facet(b[i]), facet(b[j]), facet(a[j]));
      }
      const last = rings[rings.length - 1];
      face(ice, last[i], [x + dx, 0.68, z + dz], last[j]);
    }
    for (let i = 0; i < 3; i++) {
      const a = phase + i * 2.3,
        r = between(0.079, 0.123),
        h = between(0.15, 0.327);
      turn(
        x + 0.356 * cos(a),
        z + 0.356 * sin(a),
        [
          [-0.19, r, night],
          [0.04, r, ink],
          [h * 0.8, r * 0.72, china],
          [h, 0.32 * r, ice],
        ],
        5,
      );
    }
    finish("Blue schist • fixed outcrop");
  }
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const tile = map.tile(x, z);
      if (tile === 0x203 || tile === 0x216) skerry(x, z);
    }

  // The gallery windows repeat in broken vertical bands across the pools.
  // Use a continuous pigment field, with the darker pier shadows and the
  // gold of the lanterns pulled out into individual, tapering wavelets.
  const water = -0.365;
  const lamps = [
    [1.09, 4.58],
    [1.09, 10.52],
    [1.09, 15.53],
    [1.17, 20.66],
  ];
  const bayLength = 24.9 / 6;
  const sconces = [1, 3, 5].map((i) => 0.6 + bayLength * i);
  function reflection(u, z) {
    const wave = 0.12 * sin(u * 5 + z * 17) + 0.07 * cos(z * 31 - u * 3);
    const t = u + wave,
      bay = cos(1.51 * z + 0.52 * t + 0.28 * sin(5 * t));
    const caustic = sin(z * 8 + 5 * t + 1.3 * sin(7 * z - t)) * cos(9 * t - z * 3);
    let c = mix(0x0d375f, 0x0989a3, saturate(0.36 + 0.4 * bay + 0.18 * caustic));
    c.lerp(color(0x39e6cf), 0.61 * exp(-((t - 6.9) ** 2) * 1.4) * (0.57 + 0.43 * bay));
    c.lerp(color(0x3b61a9), 0.58 * exp(-((t - 4.8) ** 2)) * (0.45 - 0.41 * bay));
    for (const [x, y] of lamps) {
      const d = (t - x) ** 2 * 3 + (z - y - 0.66) ** 2 * 0.7;
      c.lerp(color(0x55cfc8), 0.61 * exp(-d));
      c.lerp(color(0xffce6b), 0.38 * exp(-d * 4));
    }
    for (const y of sconces) {
      const d = 4 * (t - 6.72) ** 2 + 1.4 * (z - y - 1.16) ** 2;
      c.lerp(color(gilt), 0.52 * exp(-d * 1.5));
    }
    return c.multiplyScalar(0.49 + 0.58 * saturate((8.06 - u) * 2.3) + 0.13 * caustic);
  }
  for (const s of sides) {
    for (const [start, end, width] of spans) {
      const w = 8.03 - width,
        len = end - start;
      const back = start === 1.5 ? 0.62 : start;
      patch(ceil(w * 4), ceil((end - back) * 6), (u, v) => {
        const d = width + w * (s < 0 ? 1 - u : u),
          z = lerp(end, back, v);
        const shade = 0.44 + 0.56 * saturate((d - width) * 2.5);
        vertex(cx + d * s, water, z, reflection(d, z).multiplyScalar(shade));
      });
      for (let i = 0; i < 6 * w * len; i++) {
        const d = between(width + 0.28, 7.73),
          z = between(start + 0.085, end - 0.085);
        const l = min(d - width - 0.04, 8 - d, between(0.08, 0.4));
        const k = random(),
          c =
            k < 0.13
              ? d < 2
                ? gilt
                : mint
              : mix(reflection(d, z), k < 0.56 ? iron : aqua, between(0.08, 0.37));
        const x = cx + s * d,
          h = water + between(0.004, 0.019),
          b = between(0.009, 0.033);
        face(c, [x - l, h, z + b], [x, h, z + b * 0.79], [x + l, h, z - b], [x + 0.04, h, z - b]);
      }
      finish("Reflections • clerestory and lamplight");
    }
  }
  function ripples(x, z, r) {
    place(
      x,
      water + 0.026,
      z,
      () => {
        for (let i = 0; i < 6; i++) {
          const a = i * 2.4,
            rad = r * (0.74 + i * 0.09);
          arc(
            0,
            0,
            0.002 * i,
            rad,
            rad * 0.77,
            between(0.012, 0.033),
            i % 3 === 0 ? mint : 0x3dc5ce,
            a,
            a + between(0.68, 2.2),
            9,
          );
        }
      },
      0,
      -half,
    );
  }
  // Folded enamel and living petals share the same upturned silhouette.
  function petal(x, y, z, a, len, h, w, bend, base, tip, k = 5) {
    const dx = sin(a),
      dz = cos(a);
    patch(2, k, (u, t) => {
      const f = 0.045 + 0.955 * sin(PI * t) ** 0.71;
      const offset = (1 - 2 * u) * w * f,
        d = len * t;
      const up = h * t + bend * sin(t * PI) + (u === 0.5 ? 0 : w * 0.35 * f);
      const pigment = mix(base, tip, t * t * 0.68 + t * 0.32);
      vertex(
        x + dx * d + dz * offset,
        y + up,
        z + dz * d - dx * offset,
        pigment.multiplyScalar(u === 0.5 ? 0.81 : u === 1 ? 1.1 : 0.96),
      );
    });
  }
  function lotus(x, y, z, r, outer, tip) {
    for (let i = 0; i < 13; i++) {
      const a = (tau * i) / 7,
        inner = i >= 7;
      petal(
        x,
        y,
        z,
        inner ? a + 0.41 : a,
        r * (inner ? 0.62 : 1),
        r * (inner ? 0.71 : 0.29),
        r * (inner ? 0.24 : 0.32),
        -r * 0.125,
        inner ? mix(outer, peach, 0.54) : outer,
        tip,
        3,
      );
    }
    jewel(x, y + 0.38 * r, z, 0.28 * r, 0.25 * r, gold);
  }
  function lilies(x, z, r, hue) {
    ripples(x, z, r * 0.86);
    const angle = random() * tau;
    for (let i = 0; i < 6; i++) {
      const a = angle + i * 2.4,
        d = i ? r * between(0.4, 0.81) : 0;
      const u = x + cos(a) * d,
        v = z + sin(a) * d;
      const rad = r * between(0.28, 0.51),
        f = random() * tau;
      const edge = mix(0x39a86a, 0xa2d95c, random());
      place(
        u,
        water + 0.025 + 0.009 * i,
        v,
        () => {
          patch(10, 2, (p, t) => {
            const b = f + 5.87 * p,
              k = rad * (0.034 + 0.966 * t) * (1 + 0.073 * sin(3 * b));
            vertex(
              cos(b) * k,
              0.84 * sin(b) * k,
              0.028 * t * t + 0.013 * sin(3 * b) * t,
              mix(0x13695c, edge, t * t),
            );
          });
        },
        0,
        -half,
      );
    }
    lotus(x, water + 0.112, z, 0.45 * r, hue, pearl);
    if (r > 0.7) lotus(x + 0.54 * r, water + 0.11, z + 0.36 * r, 0.245 * r, coral, peach);
    finish("Lotus and floating heart");
  }
  for (const s of sides) {
    for (const [u, z, r] of [
      [6.48, 4.35, 0.68],
      [6.6, 8.81, 0.53],
      [4.77, 10.48, 0.68],
      [5.74, 13.82, 0.85],
      [3.05, 15.39, 0.54],
      [4.86, 19.83, 0.87],
      [2.45, 21, 0.43],
      [5.32, 22.37, 0.64],
      [6.67, 24.72, 0.53],
    ]) {
      lilies(cx + s * u, z + between(-0.12, 0.12), r * between(0.86, 1.04), random() < 0.72 ? coral : violet);
    }
  }

  function marble(left, right, back, front) {
    patch(ceil((right - left) * 6), ceil((front - back) * 6), (u, v) => {
      const x = lerp(left, right, u),
        z = lerp(front, back, v);
      // Calcite follows the same bedding across the two cuts by the stair.
      const k = sin(3.6 * x + 2 * z + 0.9 * cos(4 * x - 3 * z));
      const diagonal = sin(1.85 * x - 2.4 * z + 0.51 * k);
      const vein = exp(-27 * (diagonal - 0.4) ** 2);
      const bed = 0.84 * x + 1.39 * z + 0.34 * sin(2 * x - z) + 0.09 * k;
      const seam = sin(bed);
      const c = mix(0xb2c8ce, 0xfff8e4, 0.71 + 0.18 * diagonal - 0.22 * vein + 0.07 * k)
        .lerp(color(0x719097), 0.64 * exp(-32 * seam ** 2))
        .lerp(color(shell), 0.41 * exp(-24 * (seam - 0.29) ** 2));
      const xEdge = (z < 4 ? 5.5 : 3.5) - abs(x - cx);
      let ao = 0.67 + 0.33 * saturate(min(xEdge, front - z + 0.29) * 2);
      for (const sign of map.signs) ao *= 1 - 0.67 * exp(-3.6 * ((x - sign.x) ** 2 + (z - sign.z) ** 2));
      if (z < 4) ao *= 1 - 0.45 * exp(-2 * (z - 1.47) ** 2);
      vertex(x, 0, z, c.multiplyScalar(ao));
    });
  }
  function band(x, y, z, w, d, c) {
    face(
      c,
      [x - w / 2, y, z + d / 2],
      [x + w / 2, y, z + d / 2],
      [x + w / 2, y, z - d / 2],
      [x - w / 2, y, z - d / 2],
    );
  }
  function inlay(x, back, front, extent, east = back) {
    for (const s of sides) {
      const u = x + s * (extent - 0.167);
      const depth = front - (s > 0 ? east : back),
        z = front - depth / 2;
      band(u, 0.004, z, 0.245, depth, petrol);
      band(u, 0.008, z, 0.167, depth, jade);
      for (const d of [-0.112, 0.112, 0.231]) band(u - s * d, 0.012, z, 0.025, depth, gold);
      const n = floor(depth / 0.45);
      for (let i = 0; i < n; i++) {
        const t = z - depth / 2 + ((i + 0.5) * depth) / n;
        place(u, 0.015, t, () => lozenge(0, 0, 0, 0.078, 0.146, i % 2 ? pearl : gilt), 0, -half);
      }
    }
  }
  // A fluted drop, like the glass centrepiece of the great fan.
  function drop(x, y, z, r, edge, body, shine) {
    const profile = [
      [-0.86, 0.08],
      [-0.8, 0.34],
      [-0.59, 0.56],
      [-0.27, 0.65],
      [0.04, 0.61],
      [0.34, 0.463],
      [0.61, 0.283],
      [0.9, 0.121],
      [1.24, 0.01],
    ];
    for (const k of [1, 0.84]) {
      patch(4, profile.length - 1, (u, v, i, j) => {
        const [dy, w] = profile[j],
          t = 2 * u - 1;
        const c = k === 1 ? edge : mix(body, shine, saturate(0.72 * (1 - v) + 0.31 * t + 0.06 * sin(9 * v)));
        // Preserve a two-step tip in the archive's 1/768 tile units.
        vertex(
          x + t * max(0.004, r * w * k),
          y + dy * r * k,
          z + (k === 1 ? 0 : 0.004 + r * 0.006 * (1 - abs(t))),
          c,
        );
      });
    }
    oval(x + 0.27 * r, y + 0.02 * r, z + 0.01 + r * 0.006, r * 0.074, r * 0.16, glint, 10);
    oval(x + 0.19 * r, y + 0.29 * r, z + 0.01 + r * 0.006, r * 0.042, r * 0.05, glint, 8);
  }
  function rose(x, z, w, d) {
    place(
      x,
      0.004,
      z,
      () => {
        oval(0, 0, 0, w, d, iron, 64, petrol);
        for (const [k, c, width] of [
          [0.99, gold, 0.03],
          [0.91, gilt, 0.023],
          [0.51, gold, 0.042],
        ]) {
          arc(0, 0, 0.004, w * k, d * k, width, c, 0, tau, 64);
        }
        for (let i = 0; i < 24; i++) {
          const a = (i * PI) / 12,
            q = (r, t, h) => [cos(a + t) * w * r, sin(a + t) * d * r, h];
          face(
            i % 2 ? jade : jadeite,
            q(0.47, -0.09, 0.006),
            q(0.88, 0, 0.006),
            q(0.47, 0.09, 0.006),
            q(0.36, 0, 0.006),
          );
          const [u, v] = q(0.79, 0.13, 0);
          oval(u, v, 0.007, 0.035, 0.028, i % 2 ? gold : pearl, 6);
        }
        oval(0, 0, 0.01, w * 0.467, d * 0.467, sapphire, 40, lagoon);
        drop(0, 0, 0.013, d * 0.379, pearl, cobalt, aqua);
      },
      0,
      -half,
    );
  }
  marble(2.5, 13.5, 1.29, 3.495);
  inlay(cx, 1.5, 3.5, 5.5);
  rose(cx, 2.378, 1.97, 1.064);
  for (const s of sides) {
    for (const i of [0, 1, 2, 3, 4]) {
      const d = 2.3 + i * 0.57;
      place(
        cx + s * d,
        0.006,
        3,
        () => {
          lozenge(0, 0, 0, 0.224, 0.286, bronze);
          lozenge(0, 0, 0.004, 0.18, 0.247, i % 2 ? petrol : jade);
          oval(0, 0, 0.007, 0.063, 0.074, pearl, 8);
        },
        0,
        -half,
      );
    }
  }
  finish("Juan • mother-of-pearl orchestra");

  const stair = map.warps.find((w) => w.to === "15.1");
  marble(4.5, stair.x - 0.5, 21.5, 25.5);
  marble(stair.x - 0.5, 11.5, stair.z + 0.5, 25.5);
  inlay(cx, 21.5, 25.5, 3.5, stair.z + 0.506);
  for (const s of sides) {
    const u = cx + s * 2;
    place(
      u,
      0.004,
      23.96,
      () => {
        for (let i = 0; i < 7; i++) {
          const r = 0.92 + i * 0.06,
            a = 0.34 + 0.074 * i;
          arc(0, 0, 0, r, r, [0.06, 0.025, 0.012][i % 3], i % 3 ? gold : jade, a, PI - a, 23);
        }
        for (const k of sides) {
          for (const m of sides) {
            lancet(0, k * 0.783, m * 0.134, k * 1.137, 0.043, -m * k * 0.05, 0.007, bronze, gold, 6);
          }
          lozenge(0, k * 1.094, 0.011, 0.084, 0.193, petrol);
          lozenge(0, k * 1.094, 0.015, 0.052, 0.126, gilt);
        }
        for (let i = 0; i < 9; i++) {
          const a = 0.475 + (i * (PI - 0.95)) / 8;
          lozenge(0.82 * cos(a), 0.82 * sin(a), 0.004, 0.054, 0.074, i % 2 ? gold : jade);
        }
        oval(0, 0, 0.002, 0.697, 0.697, china, 32, petrol);
        arc(0, 0, 0.006, 0.618, 0.618, 0.033, gilt, 0, tau, 32);
      },
      0,
      -half,
    );
  }
  // The apron is always present. Its shallow nosings read as a stair in
  // raking light, with the central tread on the avatar's contact plane.
  band(cx, -0.032, 20.503, 1, 1.994, iron);
  for (let i = 0; i < 7; i++) {
    const z = 19.505 + (i * 1.995) / 7;
    const c = mix(ice, china, 0.13 + 0.08 * i);
    face(c, [7.5, 0, z + 0.285], [8.5, 0, z + 0.285], [8.5, -0.028, z, china], [7.5, -0.028, z, china]);
    band(cx, 0.002, z + 0.264, 1, 0.036, i % 3 === 0 ? gold : pearl);
  }
  const exit = map.warps.filter((w) => w.to === "0.7");
  const door = (exit[0].x + exit[1].x) / 2;
  // A velvet runner spreads into the double exit. The quayside end
  // remains low so the guide and the left statue can be approached.
  const hem = (t) => 0.44 + 0.593 * t + 0.105 * sin(t * PI * 2);
  const runX = (t) => lerp(cx, door, t * t * (3 - 2 * t));
  const rug = [
    [-1, garnet],
    [-0.932, bronze],
    [-0.897, gilt],
    [-0.814, garnet],
    [-0.76, peach],
    [-0.69, coral],
    [0, 0xcc234a],
    [0.69, coral],
    [0.76, peach],
    [0.814, garnet],
    [0.897, gilt],
    [0.932, bronze],
    [1, garnet],
  ];
  patch(rug.length - 1, 28, (u, v, i) => {
    const [d, c] = rug[i],
      t = 1 - v;
    vertex(runX(t) + hem(t) * d, 0.019, 21.51 + 3.99 * t, tint(c, 0.95 + 0.05 * cos(23 * t)));
  });
  for (let i = 0; i < 12; i++)
    for (const s of sides) {
      const t = (i + 0.5) / 12;
      place(
        runX(t) + hem(t) * s * 0.788,
        0.023,
        21.51 + 3.99 * t,
        () => {
          lozenge(0, 0, 0, 0.034, 0.08, gilt);
        },
        0,
        -half,
      );
    }
  place(
    runX(0.64),
    0.023,
    24.06,
    () => {
      for (const s of sides)
        for (let i = 0; i < 3; i++) {
          face(
            i === 0 ? gilt : peach,
            [s * 0.085, -0.39 + 0.127 * i, 0],
            [s * (0.29 + 0.099 * i), -0.21 + 0.157 * i, 0],
            [s * (0.35 + 0.092 * i), -0.06 + 0.16 * i, 0],
            [s * 0.083, -0.275 + 0.125 * i, 0],
          );
        }
      drop(0, 0.045, 0.004, 0.365, gilt, garnet, peach);
    },
    0,
    -half,
  );
  function chevron(x, y, z, w, c) {
    for (const s of sides)
      face(
        c,
        [x, y, z],
        [x + s * w, y, z - w * 0.43],
        [x + s * w * 0.96, y, z - w * 0.64],
        [x, y, z - w * 0.215],
      );
  }
  for (const d of [0, 0.22]) chevron(door, 0.026, 25.38 - d, 0.49, d ? gilt : pearl);
  finish("Garnet runner • double city exit");

  function stairwell({ x, z }) {
    // From the warp centre the flight drops to the north into the arcade.
    // The entire south lip is flush and the west side is open.
    place(x, 0, z, () => {
      band(0, 0, 0.28, 1, 0.44, china);
      for (let i = 0; i < 6; i++) {
        const t = i / 6,
          depth = 0.098,
          y = -0.066 * i,
          v = 0.06 - i * depth;
        const c = mix(ice, iron, t);
        band(0, y, v - depth * 0.5, 0.919, depth, c);
        band(0, y + 0.004, v - 0.012, 0.91, 0.021, gilt);
        face(
          iron,
          [-0.46, y, v - depth],
          [-0.46, y - 0.066, v - depth],
          [0.46, y - 0.066, v - depth],
          [0.46, y, v - depth],
        );
      }
      for (const s of sides) {
        const u = s * 0.466;
        band(u, 0.007, 0.01, 0.068, 0.976, gold);
        face(ink, [u, -0.72, -0.52], [u, 0, -0.52], [u, 0, 0.15], [u, -0.72, 0.15]);
        turn(
          u,
          -0.421,
          [
            [-0.45, 0.083, night],
            [0.113, 0.092, bronze],
            [0.166, 0.073, gilt],
            [0.58, 0.044, petrol],
            [0.63, 0.082, gold],
            [0.694, 0.057, gilt],
          ],
          8,
        );
        jewel(u, 0.75, -0.421, 0.065, 0.118, light);
      }
      chevron(0, 0.015, 0.431, 0.259, petrol);
      const hood = (t) => [-0.462 * cos(PI * t), 0.49 + 0.385 * sin(PI * t), -0.434];
      for (let i = 0; i < 14; i++) {
        const a = hood(i / 14),
          b = hood((i + 1) / 14);
        face(ink, [a[0], -0.63, a[2]], [b[0], -0.63, b[2]], b, a);
      }
      stem(curve(14, hood), 0.041, gold, 6);
      for (let i = 0; i < 3; i++) {
        const v = 0.27 + i * 0.112;
        face(
          gilt,
          [-0.19, v, -0.406],
          [0.14, v, -0.406],
          [0.14, v + 0.047, -0.406],
          [-0.19, v + 0.047, -0.406],
        );
      }
      for (const u of [-0.159, 0.16])
        stem(
          [
            [u, 0.183, -0.396],
            [u, 0.61, -0.396],
          ],
          0.025,
          pearl,
        );
      lozenge(0, 0.73, -0.389, 0.083, 0.098, aqua);
    });
    finish("Descent • B1F");
  }
  stairwell(stair);

  // Recessed dedication plates and two lacquered gym crests held by
  // curling leaves of gilt bronze. Leave the visitor side of each clear.
  for (const { x, z } of map.signs) {
    place(x, 0, z, () => {
      turn(
        0,
        0,
        [
          [0.01, 0.448, ink],
          [0.082, 0.457, petrol],
          [0.119, 0.424, gold],
          [0.153, 0.372, gilt],
          [0.199, 0.336, iron],
          [0.292, 0.306, petrol],
          [0.53, 0.277, jade],
          [0.607, 0.305, petrol],
          [0.626, 0.368, bronze],
          [0.69, 0.379, gilt],
          [0.726, 0.34, iron],
          [0.77, 0.32, petrol],
          [0.836, 0.215, gold],
        ],
        16,
      );
      for (const s of sides) {
        scroll(
          [
            [s * 0.112, 0.786, 0.13],
            [s * 0.342, 0.881, 0.08],
            [s * 0.435, 1.221, -0.066],
            [s * 0.319, 1.314, -0.124],
            [s * 0.273, 1.228, -0.122],
          ],
          0.034,
          gold,
          12,
          6,
        );
        for (let i = 0; i < 3; i++) {
          petal(
            s * 0.063,
            0.744,
            -0.13 + i * 0.064,
            s * 1.37,
            0.34 - i * 0.042,
            0.663 - i * 0.121,
            0.09,
            -0.094,
            bronze,
            gilt,
          );
        }
      }
      place(
        0,
        0.421,
        0.327,
        () => {
          for (const [w, h, d, c] of [
            [0.268, 0.176, 0, gold],
            [0.232, 0.144, 0.008, ink],
          ]) {
            face(c, [-w, -h, d], [w, -h, d], [w, h, d], [-w, h, d]);
          }
          for (let i = 0; i < 3; i++) {
            const w = 0.119 + 0.05 * sin(i * 3),
              v = -0.065 - 0.03 * i;
            face(gilt, [-w, v, 0.014], [w, v, 0.014], [w, v + 0.014, 0.014], [-w, v + 0.014, 0.014]);
          }
          drop(0, 0.039, 0.015, 0.079, gold, cobalt, mint);
        },
        0,
        -0.432,
      );
      const y = 1.054,
        r = 0.285;
      turn(
        0,
        0,
        list(15, (i) => {
          const a = (i - 7) * 0.211;
          return [
            y + r * sin(a),
            r * cos(a),
            i < 6 ? pearl : i === 6 || i === 7 ? night : i < 11 ? 0xde304a : coral,
          ];
        }),
        20,
      );
      place(0, y - 0.01, 0.28, () => {
        oval(0, 0, 0, 0.099, 0.099, ink);
        oval(0, 0, 0.006, 0.068, 0.068, pearl);
        oval(0, 0, 0.011, 0.039, 0.039, ice);
      });
      jewel(0.112, y + 0.142, 0.212, 0.039, 0.022, glint);
    });
    finish(x < cx ? "West gym statue" : "East gym statue");
  }

  // The glasshouse. A sloping wall catches the sky through the cutaway.
  // Each flower is made of bowed lancets: dark leading, an outer coloured
  // edge and a much lighter vein, tapering back into the crown.
  function lancet(ax, ay, bx, by, width, bow, z, c0, c1, k = 8) {
    const len = hypot(bx - ax, by - ay),
      nx = (ay - by) / len,
      ny = (bx - ax) / len;
    patch(4, k, (u, t, i) => {
      const pulse = sin(PI * t) ** 0.83;
      const d = bow * sin(t * PI) + (1 - 2 * u) * max(0.004, width * (0.024 + 0.976 * pulse));
      const rim = i === 0 || i === 4;
      const c = mix(c0, c1, t);
      if (rim) c.multiplyScalar(0.49);
      else c.multiplyScalar(0.83 + 0.36 * sin(t * 6 + u * 4) + 0.35 * pulse);
      vertex(lerp(ax, bx, t) + d * nx, lerp(ay, by, t) + d * ny, z + (rim ? 0 : 0.014 * pulse), c);
    });
  }
  function collar(width, profile) {
    patch(1, profile.length - 1, (u, t, i, j) => {
      const [y, z, c] = profile[j];
      vertex((u - 0.5) * width, y, z, c);
    });
  }
  function bay(x, z, w, h, yaw) {
    place(
      x,
      0,
      z,
      () => {
        collar(w, [
          [-1.7, 0, night],
          [-0.35, 0.06, petrol],
          [-0.21, 0.12, jade],
          [-0.14, 0.16, gilt],
          [-0.055, 0.155, bronze],
          [0.04, 0.115, iron],
          [0.392, 0.125, petrol],
          [0.45, 0.19, gold],
          [0.511, 0.194, gilt],
          [0.54, 0.12, iron],
        ]);
        place(
          0,
          0.47,
          0.04,
          () => {
            const r = w * 0.5,
              top = h - 0.47;
            const arch = (t) => top * (0.59 + 0.41 * sqrt(max(0, 1 - t * t)));
            patch(16, 9, (u, v) => {
              const t = 2 * u - 1,
                y = arch(t) * v;
              const glow = exp(-7.8 * (t * t + (v - 0.48) ** 2));
              const c = mix(lagoon, sapphire, saturate(1.21 * v - 0.17));
              c.lerp(color(0x96f9df), glow);
              const glass = 0.48 + 0.47 * sin(PI * v) ** 0.7 + 0.12 * cos(13 * t - 4 * v);
              vertex(t * r, y, -0.05 * t * t, c.multiplyScalar(glass));
            });
            for (const s of sides) {
              lancet(
                s * 0.067,
                0.025,
                s * 0.69 * r,
                0.85 * top,
                0.184 * r,
                s * 0.31 * r,
                0.034,
                petrol,
                seaLight,
              );
              lancet(
                s * 0.52 * r,
                0.011,
                s * 0.99 * r,
                0.59 * top,
                0.137 * r,
                s * 0.136 * r,
                0.041,
                sapphire,
                jadeite,
              );
              lancet(
                s * 0.73 * r,
                0.028,
                s * 0.17 * r,
                0.56 * top,
                0.117 * r,
                s * 0.26 * r,
                0.058,
                violet,
                aqua,
              );
              scroll(
                [
                  [s * 0.082 * r, 0, 0.104],
                  [s * 0.576 * r, 0.316 * top, 0.104],
                  [s * 0.64 * r, 0.715 * top, 0.104],
                  [s * 0.445 * r, 0.891 * top, 0.102],
                  [s * 0.16 * r, 0.834 * top, 0.102],
                  [s * 0.04 * r, 0.683 * top, 0.102],
                ],
                0.042,
                iron,
                14,
              );
              scroll(
                [
                  [s * 0.058 * r, 0.014, 0.116],
                  [s * 0.496 * r, 0.366 * top, 0.116],
                  [s * 0.508 * r, 0.611 * top, 0.116],
                  [s * 0.32 * r, 0.712 * top, 0.116],
                  [s * 0.211 * r, 0.636 * top, 0.116],
                  [s * 0.29 * r, 0.574 * top, 0.116],
                ],
                0.022,
                gilt,
                13,
              );
              scroll(
                [
                  [s * 0.95 * r, 0.06, 0.109],
                  [s * 0.81 * r, 0.47 * top, 0.109],
                  [s * 0.728 * r, 0.727 * top, 0.109],
                  [s * 0.45 * r, 0.944 * top, 0.109],
                ],
                0.047,
                petrol,
                12,
              );
              for (let i = 0; i < 3; i++) {
                const a = 0.24 + i * 0.122;
                lozenge(s * r * a, (0.226 + 0.116 * i) * top, 0.138, 0.05, 0.102, i === 1 ? gilt : mint);
              }
            }
            lancet(0, 0, 0, 0.636 * top, 0.158 * r, 0, 0.058, sapphire, ice);
            lancet(0, 0.454 * top, 0, top, 0.131 * r, 0, 0.066, peach, light);
            for (const [d, c, b] of [
              [0, iron, 0.086],
              [-0.096, gold, 0.033],
              [-0.162, jade, 0.022],
            ]) {
              stem(
                curve(20, (t) => [r * cos(t * PI), top * (0.59 + 0.41 * sin(t * PI)) + d, 0.028]),
                b,
                c,
                6,
              );
            }
            for (const s of sides)
              stem(
                [
                  [s * r, 0, 0.025],
                  [s * r, top * 0.59, 0.025],
                ],
                0.083,
                iron,
              );
            oval(0, 0.612 * top, 0.103, 0.28, 0.334, bronze, 18, gilt);
            drop(0, 0.608 * top, 0.113, 0.27, iron, cobalt, mint);
          },
          0,
          -0.339,
        );
      },
      yaw,
    );
    finish("Lagoon glass • water iris");
  }
  function column(x, z, h) {
    turn(
      x,
      z,
      [
        [-1.28, 0.323, night],
        [-0.261, 0.336, iron],
        [-0.136, 0.363, bronze],
        [-0.052, 0.339, gilt],
        [0.057, 0.283, petrol],
        [0.366, 0.286, jade],
        [0.418, 0.285, iron],
        [0.51, 0.33, gold],
        [0.633, 0.292, gilt],
        [0.737, 0.24, bronze],
        [0.86, 0.202, ink],
        [h * 0.55, 0.157, petrol],
        [h - 0.76, 0.195, jade],
        [h - 0.64, 0.223, gilt],
        [h - 0.537, 0.262, bronze],
        [h - 0.23, 0.322, iron],
        [h - 0.133, 0.372, gold],
        [h - 0.08, 0.361, gilt],
        [h, 0.263, petrol],
      ],
      12,
    );
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4,
        u = cos(a),
        v = sin(a);
      stem(
        [
          [x + u * 0.215, 0.62, z + v * 0.215],
          [x + u * 0.159, h * 0.5, z + v * 0.159],
          [x + u * 0.211, h - 0.673, z + v * 0.211],
          [x + u * 0.32, h - 0.228, z + v * 0.32],
        ],
        0.038,
        i % 2 ? gold : pearl,
        5,
      );
    }
    jewel(x, h + 0.117, z, 0.186, 0.314, jadeite);
    finish("Brass-bound pier");
  }

  for (const s of sides) {
    const x = cx + 8 * s;
    for (let i = 0; i < 6; i++) {
      const z = 0.6 + i * bayLength,
        h = 3.8 - 0.165 * i;
      bay(x, z + bayLength * 0.5, bayLength, h, -s * half);
      column(x, z, h - 0.91);
    }
    column(x, 25.5, 2.34);
    bay(cx + 6 * s, 0.6, 4.04, 4.18, 0);
    column(cx + 4 * s, 0.688, 3.86);
  }

  // Great scallop above the leader. The ribs flare from a common hinge,
  // each holding one gradated pane of glass with a warm rolled perimeter.
  function fanlight() {
    const n = 13;
    const rib = (t, v, dz = 0) => {
      const a = PI * t,
        wave = sin(a);
      const flute = sin(n * a) ** 2;
      const r = 3.96 + 0.18 * flute;
      return [
        r * cos(a) * v,
        0.52 + (0.66 + 3.51 * wave + 0.239 * flute) * v,
        -0.19 * v + 0.08 * flute * v + dz,
      ];
    };
    collar(8.09, [
      [-0.86, 0.25, ink],
      [0.11, 0.27, petrol],
      [0.186, 0.26, gold],
      [0.264, 0.1, bronze],
      [0.362, 0.04, iron],
      [1.61, -0.138, ink],
    ]);
    for (let i = 0; i < n; i++) {
      const edge = i % 2 ? violet : cobalt;
      patch(8, 13, (u, v) => {
        const [x, y, z] = rib((i + u) / n, 0.023 + 0.977 * v);
        const f = 0.49 + 0.55 * sin(u * PI) ** 0.68 + 0.26 * exp(-((v - 0.617) ** 2) * 48);
        const c = mix(0x104d78, aqua, saturate(v * 1.63));
        c.lerp(color(edge), saturate((v - 0.69) * 3.1));
        c.lerp(color(gilt), saturate((v - 0.94) * 11));
        vertex(x, y, z, c.multiplyScalar(f));
      });
      const [x, y] = rib((i + 0.5) / n, 0.912);
      lancet(
        0,
        0.54,
        x,
        y,
        0.092 + 0.092 * sin(((i + 0.5) * PI) / n),
        0,
        -0.007,
        i % 2 ? petrol : sapphire,
        i % 2 ? light : mint,
      );
      const [a, b] = rib((i + 0.5) / n, 0.799);
      lozenge(a, b, 0.077, 0.061, 0.106, glint);
      stem(
        curve(7, (t) => rib((i + t) / n, 1, 0.016)),
        0.085,
        iron,
        7,
      );
      stem(
        curve(7, (t) => rib((i + t) / n, 1, 0.097)),
        0.036,
        gilt,
        5,
      );
      stem(
        curve(7, (t) => rib((i + t) / n, 0.934, 0.014)),
        0.023,
        bronze,
        5,
      );
    }
    for (let i = 0; i <= n; i++) {
      stem([rib(i / n, 0.02, 0.032), rib(i / n, 1, 0.032)], 0.049, iron, 6);
      stem([rib(i / n, 0.124, 0.079), rib(i / n, 1, 0.079)], 0.022, gilt, 5);
      const [x, y, z] = rib(i / n, 1, 0.09);
      jewel(x, y, z, 0.097, 0.139, gold);
    }
    // Pearls, cabochons and the two counterturning stems of the setting.
    for (const s of sides) {
      for (const [w, h, c] of [
        [0.083, 0, iron],
        [0.035, 0.083, gilt],
      ]) {
        scroll(
          [
            [0, 0.56, 0.107 + h],
            [s * 1.546, 0.933, 0.107 + h],
            [s * 2.19, 1.778, 0.107 + h],
            [s * 1.964, 2.365, 0.107 + h],
            [s * 1.441, 2.367, 0.107 + h],
            [s * 1.314, 1.954, 0.107 + h],
            [s * 1.571, 1.831, 0.107 + h],
            [s * 1.706, 2.031, 0.107 + h],
          ],
          w,
          c,
          28,
          7,
        );
      }
      for (let i = 0; i < 5; i++) {
        const q = rib((i + 0.5) / n, 0.82, 0.19),
          len = 0.31 + i * 0.065;
        const x = -s * q[0];
        stem(
          [
            [x, q[1], q[2]],
            [x, q[1] - len, q[2]],
          ],
          0.014,
          gold,
          4,
        );
        jewel(x, q[1] - len, q[2], 0.063, 0.124, i % 2 ? light : seaLight);
      }
      jewel(s * 1.706, 2.031, 0.215, 0.118, 0.116, peach);
    }
    const y = 2.636;
    oval(0, y, 0.162, 1.119, 1.336, ink, 56, petrol);
    oval(0, y, 0.17, 0.998, 1.178, cobalt, 52, sapphire);
    for (const [r, d, w, c] of [
      [1.091, 0.183, 0.058, gold],
      [0.986, 0.203, 0.028, gilt],
      [0.904, 0.219, 0.024, jadeite],
    ]) {
      stem(
        curve(48, (t) => [r * cos(t * tau), y + 1.19 * r * sin(t * tau), d]),
        w,
        c,
        6,
      );
    }
    for (let i = 0; i < 24; i++) {
      const a = (i * PI) / 12;
      jewel(
        1.071 * cos(a),
        y + 1.277 * sin(a),
        0.236,
        i % 3 ? 0.035 : 0.065,
        i % 3 ? 0.044 : 0.079,
        i % 3 ? pearl : light,
        6,
      );
    }
    drop(0, y - 0.111, 0.244, 0.906, light, sapphire, seaLight);
    for (const s of sides) {
      scroll(
        [
          [s * 0.585, y - 0.073, 0.27],
          [s * 0.53, y - 0.487, 0.27],
          [s * 0.302, y - 0.771, 0.27],
          [0, y - 0.868, 0.27],
        ],
        0.021,
        gilt,
        10,
      );
    }
  }
  place(cx, 0, 0.994, fanlight, 0, -0.124);
  finish("Rainfall • scalloped rose window");
  for (const s of sides) {
    // The two solid spans either side of Juan are the bases of the urns.
    place(cx + 3.5 * s, 0, 1.933, () => {
      turn(
        0,
        0,
        [
          [0.003, 0.483, ink],
          [0.074, 0.492, iron],
          [0.12, 0.447, gilt],
          [0.228, 0.32, bronze],
          [0.336, 0.263, ink],
          [0.451, 0.327, jade],
          [0.71, 0.484, petrol],
          [0.84, 0.452, jade],
          [0.991, 0.358, jadeite],
          [1.053, 0.428, bronze],
          [1.114, 0.464, gilt],
          [1.14, 0.394, ink],
        ],
        16,
      );
      for (const k of sides) {
        scroll(
          [
            [k * 0.341, 0.537, 0],
            [k * 0.601, 0.632, 0],
            [k * 0.751, 1.139, 0],
            [k * 0.598, 1.284, 0],
            [k * 0.474, 1.178, 0],
            [k * 0.559, 1.068, 0],
          ],
          0.053,
          gold,
          14,
          7,
        );
      }
      drop(0, 0.726, 0.487, 0.182, gilt, sapphire, aqua);
      for (let j = 0; j < 21; j++) {
        const a = j * 2.4,
          f = j / 21,
          l = 1 - f * 0.74;
        petal(
          0,
          1.122,
          0,
          a,
          l * (0.788 + 0.117 * sin(6 * j)),
          f * 1.27 - 0.492,
          0.16,
          0.359,
          0x134e5c,
          j % 3 ? 0x77c84c : jadeite,
          7,
        );
      }
      for (const [u, y, v, r] of [
        [0, 2.051, -0.083, 0.369],
        [-0.41, 1.531, -0.06, 0.313],
        [0.4, 1.62, -0.077, 0.321],
        [0.041, 1.411, 0.212, 0.261],
      ]) {
        stem(
          [
            [0, 1, 0],
            [u * 0.44, 1.33, v * 0.84],
            [u, y, v],
          ],
          0.034,
          0x458f52,
        );
        lotus(u, y, v, r, garnet, u > 0 ? peach : 0xffcbad);
      }
    });
    finish("Coral lilies • twin handled urn");
  }

  function lantern(x, y, z, r) {
    turn(
      x,
      z,
      [
        [y - 0.27 * r, 0.26 * r, iron],
        [y, 0.52 * r, bronze],
        [y + 0.15 * r, 0.84 * r, gold],
        [y + 0.35 * r, 0.95 * r, peach],
        [y + 0.94 * r, 0.82 * r, light],
        [y + 1.41 * r, 0.47 * r, glint],
        [y + 1.81 * r, 0.09 * r, light],
      ],
      9,
    );
  }
  // Graduated candelabra mark the three locks, from a single light up
  // to a spray of three. Keep every arm over its own reflecting pool.
  function girandole(x, z, s, n) {
    place(
      x,
      0,
      z,
      () => {
        turn(
          0,
          0,
          [
            [-0.64, 0.275, night],
            [-0.31, 0.279, petrol],
            [-0.24, 0.241, jade],
            [-0.147, 0.216, bronze],
            [-0.109, 0.228, gilt],
            [0.05, 0.174, iron],
            [0.204, 0.118, petrol],
            [0.268, 0.135, gold],
            [0.344, 0.085, gilt],
            [0.586, 0.055, iron],
            [0.701, 0.093, gold],
          ],
          9,
        );
        for (const k of sides) {
          scroll(
            [
              [0, 0.028, 0],
              [0.175 * k, 0.271, 0],
              [0.144 * k, 0.511, 0],
              [0, 0.675, 0],
              [-0.19 * k, 0.829, 0],
              [-0.198 * k, 0.986, 0],
            ],
            0.026,
            gold,
            9,
          );
          jewel(0.166 * k, 0.326, 0, 0.041, 0.081, aqua, 6);
        }
        for (let i = 0; i < n; i++) {
          const d = (i - (n - 1) / 2) * 0.398;
          const h = 1.004 + 0.147 * n - abs(d) * 0.826,
            r = d === 0 ? 0.219 : 0.159;
          if (d === 0) {
            stem(
              [
                [0, 0.662, 0],
                [0, h, 0],
              ],
              0.064,
              iron,
              7,
            );
          } else {
            scroll(
              [
                [0, 0.46, 0],
                [d * 0.381, 0.653, 0],
                [d, 0.701, 0],
                [d, h, 0],
              ],
              0.043,
              gold,
              9,
            );
            jewel(d, 0.61, 0, 0.056, 0.137, seaLight, 6);
          }
          lantern(d, h, 0, r);
          for (const k of sides) {
            scroll(
              [
                [d, h - 0.066, 0],
                [d + k * r * 0.98, h + 0.39 * r, 0.017],
                [d + k * r * 0.91, h + r, 0.01],
                [d + k * r * 0.75, h + 1.48 * r, 0],
              ],
              0.018,
              bronze,
              7,
              4,
            );
          }
        }
      },
      s * 0.21,
    );
    ripples(x, z, 0.52);
    finish("Opaline candelabrum");
  }
  for (const s of sides)
    for (const [i, [d, z]] of lamps.entries()) {
      girandole(cx + s * d, z, s, max(1, 3 - i));
    }

  // Scalloped, pendant glass lamps cantilever out from alternate piers.
  for (const s of sides)
    for (const z of sconces) {
      place(
        cx + s * 8,
        0,
        z,
        () => {
          const d = 1.279;
          scroll(
            [
              [0, 1.21, 0],
              [0.41, 1.35, 0],
              [0.628, 2.107, 0],
              [1, 2.35, 0],
              [1.313, 2.217, 0],
              [d, 2, 0],
            ],
            0.051,
            iron,
            14,
            6,
          );
          scroll(
            [
              [0, 1.63, 0],
              [0.57, 2.386, 0],
              [1.014, 2.447, 0],
              [1.4, 2.17, 0],
              [d, 2, 0],
            ],
            0.026,
            gold,
            13,
          );
          scroll(
            [
              [0.46, 1.442, 0],
              [0.8, 1.603, 0],
              [0.912, 1.952, 0],
              [0.773, 1.951, 0],
              [0.688, 1.811, 0],
            ],
            0.029,
            bronze,
            9,
          );
          turn(
            d,
            0,
            [
              [1.342, 0.061, bronze],
              [1.395, 0.092, gilt],
              [1.468, 0.233, peach],
              [1.655, 0.334, light],
              [1.756, 0.359, pearl],
              [1.807, 0.377, gold],
              [1.874, 0.213, petrol],
              [1.948, 0.132, jade],
              [2.036, 0.081, gilt],
            ],
            10,
          );
          for (let i = 0; i < 6; i++) {
            const a = (i * PI) / 3;
            const q = (r, h) => [d + cos(a) * r, h, r * sin(a)];
            stem([q(0.061, 1.36), q(0.341, 1.59), q(0.378, 1.791), q(0.136, 1.952)], 0.02, bronze, 4);
            stem([q(0.341, 1.56), q(0.341, 1.298)], 0.013, gilt, 4);
            jewel(...q(0.341, 1.224), 0.053, 0.115, seaLight, 5);
          }
          jewel(d, 1.182, 0, 0.091, 0.198, light, 7);
        },
        s < 0 ? 0 : PI,
      );
      for (let i = 0; i < 12; i++) {
        const x = cx + s * (6.71 + 0.16 * sin(4 * i)),
          v = z + 0.53 + i * 0.104;
        const d = 0.12 + 0.16 * sin(i * 1.91) ** 2;
        face(
          i % 4 ? 0x97e8cb : gilt,
          [x - d, water + 0.016, v + 0.02],
          [x + d, water + 0.016, v],
          [x, water + 0.016, v - 0.021],
        );
      }
      finish("Pendant glass • curled brackets");
    }

  // Cast, fluted shells with a hammered lip. The streams widen into
  // transparent-looking curtains by reflecting alternating blue and gold
  // strips of the gallery. Water here never reaches a puzzle panel.
  function shellBowl(y, r, lobes) {
    const rows = [
      [0.18, -0.39, bronze],
      [0.28, -0.31, gilt],
      [0.47, -0.27, petrol],
      [0.68, -0.215, jade],
      [0.91, -0.107, mint],
      [1, -0.046, bronze],
      [1, 0, gilt],
      [0.945, 0.026, pearl],
      [0.892, -0.03, seaLight],
      [0.026, -0.03, lagoon],
    ];
    patch(
      lobes * 4,
      rows.length - 1,
      (u, v, i, j) => {
        const [w, h, c] = rows[j],
          f = cos(u * tau * lobes);
        const d = r * w * (0.962 + 0.038 * f);
        vertex(d * cos(u * tau), y + r * (h + w * 0.025 * f), -d * sin(u * tau), tint(c, 1 + 0.17 * f));
      },
      true,
    );
    for (let i = 0; i < lobes; i++) {
      const a = (tau * i) / lobes;
      stem(
        [
          [0.284 * r * cos(a), y - 0.32 * r, 0.284 * r * sin(a)],
          [0.68 * r * cos(a), y - 0.209 * r, 0.68 * r * sin(a)],
          [r * cos(a), y - 0.042 * r, r * sin(a)],
        ],
        0.022,
        gold,
        4,
      );
    }
  }
  function fountain(x, z) {
    place(x, 0, z, () => {
      const foam = 0xb7fff5;
      turn(
        0,
        0,
        [
          [-0.65, 0.47, ink],
          [-0.317, 0.536, iron],
          [-0.214, 0.461, petrol],
          [-0.162, 0.414, gold],
          [-0.084, 0.339, gilt],
          [0.067, 0.22, petrol],
          [0.37, 0.233, iron],
          [0.422, 0.231, bronze],
          [0.472, 0.247, gold],
          [0.57, 0.163, petrol],
          [0.672, 0.112, jade],
          [0.861, 0.164, gilt],
          [0.916, 0.135, bronze],
          [1.132, 0.17, iron],
        ],
        12,
      );
      for (const [y, r, lobes, below] of [
        [0.337, 1.122, 12, water],
        [1.128, 0.542, 9, 0.312],
      ]) {
        shellBowl(y, r, lobes);
        for (let i = 0; i < lobes; i++) {
          const a = (i * tau) / lobes;
          const point = (t, u) => {
            const d = r * (0.942 + t * 0.391 + 0.052 * sin(PI * t));
            const b = a + u * (0.058 + 0.036 * t + 0.012 * cos(t * 7 + i));
            return [d * cos(b), lerp(y + 0.012, below, t * t) + 0.087 * sin(t * PI), d * sin(b)];
          };
          patch(3, 7, (u, t, k) => {
            const c = [lagoon, ice, 0x58c8ef, jadeite][k];
            vertex(...point(t, 2 * u - 1), tint(c, 1.02 + 0.24 * cos(19 * t + i)));
          });
          stem(
            curve(7, (t) => point(t, 1.024)),
            0.012,
            i % 3 ? mint : seaLight,
            4,
          );
          const [dx, dy, dz] = point(1, 0);
          for (let j = 0; j < 3; j++) {
            const size = between(0.037, 0.087);
            jewel(
              dx + between(-0.1, 0.1),
              dy + between(0.008, 0.046),
              dz + between(-0.1, 0.1),
              size,
              size * 0.81,
              j % 2 ? mint : foam,
              5,
            );
          }
          if (r > 1)
            place(
              dx,
              dy + 0.018,
              dz,
              () => arc(0, 0, 0, 0.224, 0.18, 0.021, foam, -a - 1.08, -a + 1.08, 8),
              0,
              -half,
            );
        }
      }
      // Pearl finial enclosed by a crown of small ballistic jets.
      turn(
        0,
        0,
        [
          [1.07, 0.154, iron],
          [1.34, 0.101, jade],
          [1.405, 0.162, gold],
          [1.468, 0.202, bronze],
          [1.594, 0.258, gilt],
          [1.634, 0.241, petrol],
        ],
        9,
      );
      for (let i = 0; i < 7; i++) {
        const a = (tau * i) / 7;
        stem(
          curve(12, (t) => [
            (0.124 + 0.31 * t) * cos(a),
            1.602 + 0.884 * t - 1.35 * t * t,
            (0.124 + 0.31 * t) * sin(a),
          ]),
          0.025,
          i % 2 ? seaLight : ice,
          5,
        );
        petal(0, 1.41, 0, a, 0.268, 0.302, 0.119, -0.073, bronze, gilt);
      }
      jewel(0, 1.826, 0, 0.247, 0.291, light, 12);
      for (let i = 0; i < 22; i++) {
        const a = between(0, tau),
          d = between(1.31, 1.65),
          r = between(0.011, 0.041);
        jewel(cos(a) * d, water + between(0.036, 0.34), sin(a) * d, r, r * 1.63, i % 2 ? mint : ice, 4);
      }
    });
    ripples(x, z, 1.67);
    finish("Pearl fountain • double cascade");
  }
  for (const s of sides) fountain(cx + s * 4.34, 17.812);

  // Cutaway at the south face. A low gallery retains the reflecting
  // pools. The runner folds over the sill only between the two jambs.
  const south = exit[0].z + 0.5;
  for (const s of sides) {
    const edge = cx + s * 3.5,
      jamb = door + s,
      width = abs(edge - jamb);
    place(cx + s * 5.75, 0, south, () => {
      collar(4.5, [
        [-1.85, 0.255, night],
        [-1.34, 0.25, iron],
        [-1.21, 0.33, bronze],
        [-1.137, 0.33, gilt],
        [-1.076, 0.27, iron],
        [-0.47, 0.262, petrol],
        [-0.196, 0.295, jade],
        [-0.133, 0.329, gold],
        [-0.056, 0.314, pearl],
        [-0.033, 0.258, china],
        [-0.009, 0.045, pearl],
        [-0.034, -0.024, gold],
        [-0.54, -0.04, iron],
      ]);
      railing(4.382, 0.364, 3);
    });
    place((edge + jamb) / 2, 0, south, () => {
      collar(width, [
        [-1.85, 0.27, night],
        [-1.34, 0.25, iron],
        [-1.21, 0.33, bronze],
        [-1.137, 0.33, gilt],
        [-1.076, 0.27, iron],
        [-0.467, 0.272, petrol],
        [-0.4, 0.31, gilt],
        [-0.349, 0.307, bronze],
        [-0.192, 0.266, iron],
        [-0.102, 0.34, china],
        [-0.017, 0.345, pearl],
        [0.017, 0.296, gold],
        [0.025, 0.198, gilt],
        [0.022, 0.099, petrol],
        [0.002, -0.011, iron],
      ]);
      const count = Math.round(width);
      for (let i = 0; i < count; i++) {
        const x = -width / 2 + ((i + 0.5) * width) / count;
        arc(x, -0.942, 0.294, 0.394, 0.429, 0.044, jadeite, 0, PI, 16);
        drop(x, -0.765, 0.304, 0.166, gilt, sapphire, aqua);
      }
      railing(width - 0.18, 0.281, count);
    });
    turn(
      jamb,
      0.12 + south,
      [
        [-1.81, 0.181, ink],
        [-1.053, 0.169, petrol],
        [-0.965, 0.19, gold],
        [-0.876, 0.17, gilt],
        [0.012, 0.169, petrol],
        [0.085, 0.183, gold],
        [0.158, 0.136, gilt],
        [0.263, 0.099, iron],
        [0.338, 0.109, bronze],
        [0.389, 0.116, gold],
      ],
      10,
    );
    jewel(jamb, 0.44, 0.12 + south, 0.087, 0.118, light);
    finish("Lagoon retaining wall and exit jamb");
  }
  for (let i = 0; i < 3; i++) {
    const z = south + i * 0.201,
      y = -0.145 * i,
      w = 2 - 0.063 * i;
    const r = w * 0.5;
    band(door, y, z + 0.102, w, 0.204, i ? china : bronze);
    band(door, y + 0.012, z + 0.092, w - 0.274, 0.188, i ? garnet : coral);
    band(door, y + 0.017, z + 0.175, w, 0.038, gilt);
    face(
      iron,
      [door - r, y - 0.15, z + 0.201],
      [door + r, y - 0.15, z + 0.201],
      [door + r, y, z + 0.201, shell],
      [door - r, y, z + 0.201, shell],
    );
  }
  place(door, 0, south + 0.595, () => {
    collar(1.874, [
      [-1.85, -0.211, night],
      [-1.321, -0.176, iron],
      [-0.46, 0, petrol],
      [-0.41, 0, iron],
    ]);
  });
  finish("Threshold • Sootopolis City");
}
