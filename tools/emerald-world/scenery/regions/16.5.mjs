// Ever Grande • first procession bridge. South lies Sidney's chamber, the
// north gate opens toward Phoebe. Garnet glass, black porphyry, brass fangs.
export const name = "Ever Grande City Hall 1";
export const indoor = true;
export const actors = {};

export default function garnetBridge({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, hypot, exp, floor } = Math;
  const tau = PI * 2,
    half = PI / 2,
    sides = [-1, 1];
  const clamp = (v) => max(0, min(1, v)),
    lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => lerp(a, b, random());
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const soot = 0x140c1d,
    ink = 0x21142b,
    plum = 0x352039,
    aubergine = 0x4c2d49;
  const porphyry = 0x6a3c56,
    mauve = 0x8f5c70,
    dusk = 0xb98a8d,
    shell = 0xe8c6ae;
  const wine = 0x3f0820,
    garnet = 0x7c0d30,
    ruby = 0xb9163b,
    rose = 0xea3a50;
  const umber = 0x4a231d,
    bronze = 0x8a4a22,
    brass = 0xc8832d,
    gold = 0xeeb044;
  const straw = 0xffcf6a,
    cream = 0xffe3a0;
  const paints = new Map();
  const color = (c) => {
    if (c.isColor) return c;
    if (!paints.has(c)) paints.set(c, new T.Color(c));
    return paints.get(c);
  };
  const tint = (c, k) => color(c).clone().multiplyScalar(k);
  const mix = (a, b, t) => color(a).clone().lerp(color(b), clamp(t));
  const flame = new T.Color(2.15, 1.02, 0.24),
    ember = new T.Color(1.75, 0.27, 0.07);
  const hot = new T.Color(2.35, 0.2, 0.15),
    glass = new T.Color(1.6, 0.035, 0.075);
  const violet = new T.Color(0.62, 0.24, 1.35),
    marigold = new T.Color(2.2, 1.05, 0.18);

  // ---- One smooth, indexed surface per architectural piece. Normals split
  // wherever a course repeats a vertex.
  const surface = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  let xyz = [],
    rgb = [],
    indices = [],
    frame = new T.Matrix4();
  const point = new T.Vector3();
  const count = () => xyz.length / 3;
  function local(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, sx = 1, sy = sx, sz = sx) {
    const parent = frame;
    frame = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    frame
      .scale(new T.Vector3(sx, sy, sz))
      .setPosition(x, y, z)
      .premultiply(parent);
    draw();
    frame = parent;
  }
  function v(x, y, z, c) {
    point.set(x, y, z).applyMatrix4(frame).toArray(xyz, xyz.length);
    color(c).toArray(rgb, rgb.length);
    return count() - 1;
  }
  function finish(label) {
    if (!indices.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    // The field's sun grazes walls that face the lens and breaks into bands
    // there. Ease those planes just into shade; glass keeps its own light.
    const nm = g.attributes.normal;
    for (let i = 0; i < nm.count; i++) {
      const q = nm.getZ(i),
        k = 0.36 * T.MathUtils.smoothstep(q, 0.82, 0.97);
      if (!k) continue;
      const l = hypot(nm.getX(i) - k, nm.getY(i), q);
      nm.setXYZ(i, (nm.getX(i) - k) / l, nm.getY(i) / l, q / l);
    }
    const mesh = new T.Mesh(g, surface);
    mesh.name = label;
    root.add(mesh);
    xyz = [];
    rgb = [];
    indices = [];
  }
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  function face(c, ...ps) {
    const s = count();
    for (const [x, y, z, h = c] of ps) v(x, y, z, h);
    for (let i = 2; i < ps.length; i++) indices.push(s, s + i - 1, s + i);
  }
  // A face on the ground, wound up whichever way its outline was written.
  function flat(y, c, ...ps) {
    let area = 0;
    ps.forEach(([x, z], i) => {
      const [u, w] = ps[(i + 1) % ps.length];
      area += x * w - u * z;
    });
    const pts = ps.map(([x, z, h = c]) => [x, y, z, h]);
    face(c, ...(area > 0 ? pts.reverse() : pts));
  }
  // A face toward the south. Points are x, y, z.
  function front(c, ...ps) {
    let area = 0;
    ps.forEach(([x, y], i) => {
      const [u, w] = ps[(i + 1) % ps.length];
      area += x * w - u * y;
    });
    face(c, ...(area > 0 ? ps : ps.reverse()));
  }
  // Revolved courses, [y, radius, colour]. flute(a) scales the radius.
  function turn(x, z, rows, n = 16, flute, phase = 0) {
    let last;
    for (const [y, r, c, f = 0] of rows) {
      if (!r) {
        const m = v(x, y, z, c);
        for (let i = 0; i < n; i++) indices.push(last + i, m, last + ((i + 1) % n));
        continue;
      }
      const s = count();
      for (let i = 0; i < n; i++) {
        const a = phase + (i * tau) / n,
          k = f && flute ? flute(a) : 0;
        v(
          x + r * (1 - f * k) * cos(a),
          y,
          z + r * (1 - f * k) * sin(a),
          k ? tint(c, 1 - ((0.74 * f) / 0.15) * k) : c,
        );
      }
      if (last !== undefined)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          indices.push(last + i, s + i, s + j, last + i, s + j, last + j);
        }
      last = s;
    }
  }
  function slab(x, y, z, w, h, d, c, top = c, bevel = 0.03) {
    const e = min(bevel, w * 0.3, d * 0.3, h * 0.4);
    const out = (r) => [
      [-w / 2 + r, -d / 2 + r],
      [w / 2 - r, -d / 2 + r],
      [w / 2 - r, d / 2 - r],
      [-w / 2 + r, d / 2 - r],
    ];
    const lo = out(0),
      hi = out(e);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4,
        [a, b] = lo[i],
        [p, q] = lo[j],
        [m, n] = hi[i],
        [r, s] = hi[j];
      face(
        c,
        [x + a, y - h, z + b, tint(c, 0.5)],
        [x + a, y - e, z + b],
        [x + p, y - e, z + q],
        [x + p, y - h, z + q, tint(c, 0.5)],
      );
      const lip = mix(c, top, 0.6);
      face(lip, [x + a, y - e, z + b], [x + m, y, z + n], [x + r, y, z + s], [x + p, y - e, z + q]);
    }
    flat(y, top, ...hi.map(([a, b]) => [x + a, z + b]));
  }
  function tube(path, r, c, n = 6) {
    const pts = path.map((p) => new T.Vector3(...p));
    const radius = typeof r === "function" ? r : () => r;
    const tone = typeof c === "function" ? c : () => c;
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
  // The hall's signature: a keeled fang. Root at the origin, tip along +Y,
  // hooking toward +Z. Four facets so the brass always finds a highlight.
  function fang(l, w, hook, c = brass, tip = straw, n = 5) {
    let last;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        k = w * (1 - t) ** 0.72 * (1 + 0.22 * sin(PI * t)),
        z = hook * t * t,
        y = l * t;
      const m = mix(c, tip, t ** 1.4),
        s = count();
      if (i === n) {
        const e = v(0, y, z, tip);
        for (let j = 0; j < 4; j++) indices.push(last + 2 * j, e, last + 2 * j + 1);
        break;
      }
      const ring = [
        [-k, 0],
        [0, k * 0.92],
        [k, 0],
        [0, -k * 0.8],
      ];
      const shade = [1.12, 0.92, 0.66, 0.6];
      for (let j = 0; j < 4; j++)
        for (const [u, q] of [ring[j], ring[(j + 1) % 4]]) v(u, y, z + q, tint(m, shade[j]));
      if (last !== undefined)
        for (let j = 0; j < 4; j++) quad(last + 2 * j, last + 2 * j + 1, s + 2 * j + 1, s + 2 * j);
      last = s;
    }
  }
  function gem(x, y, z, w, h, c, depth = 0.06) {
    const s = [
        [-w, 0],
        [0, -h],
        [w, 0],
        [0, h],
      ],
      k = [0.7, 0.5, 0.92, 1.45];
    for (let i = 0; i < 4; i++) {
      const [a, b] = s[i],
        [p, q] = s[(i + 1) % 4];
      front(tint(c, k[i]), [x + a, y + b, z], [x + p, y + q, z], [x, y, z + depth]);
    }
  }
  function lozenge(x, y, z, w, d, c, edge = c, rise = 0.012) {
    const s = [
        [-w, 0],
        [0, d],
        [w, 0],
        [0, -d],
      ],
      k = [0.66, 0.82, 1.32, 1.1];
    for (let i = 0; i < 4; i++) {
      const [a, b] = s[i],
        [p, q] = s[(i + 1) % 4];
      face(
        c,
        [x + a, y, z + b, tint(edge, k[i])],
        [x + p, y, z + q, tint(edge, k[i])],
        [x, y + rise, z, tint(c, k[i])],
      );
    }
  }

  // ---- Footprint from the cartridge.
  const mid = (map.width - 1) / 2;
  const gate = map.warps.find((w) => w.z < 4),
    exits = map.warps.filter((w) => w.z > 4);
  const open = (z) => range(map.width, (x) => x).filter((x) => !map.solid(x, z));
  const deckRow = open(map.height - 1);
  const west = deckRow[0] - 0.5,
    east = deckRow.at(-1) + 0.5;
  const head = range(map.height, (z) => z).find((z) => z > 3 && map.solid(0, z)) - 0.5;
  const back = range(map.height, (z) => z).find((z) => !map.solid(0, z)) - 0.5;
  const south = map.height - 0.5,
    landing = 14.45;
  const runner = 0.9,
    wall = 1.72,
    deep = -5.6;
  const ranks = [5.95, 8.05, 10.15, 12.25];
  const lamps = [];
  for (const z of ranks.slice(1)) for (const s of sides) lamps.push([mid + s * 2.42, z + 0.2]);
  for (const s of sides) lamps.push([mid + s * 2, head + 0.5]);
  // Painted light: warm pools below each clasp and garnet from the windows.
  function lit(c, x, z) {
    let warm = 0;
    for (const [a, b] of lamps) warm += exp(-((x - a) ** 2 + (z - b) ** 2) * 0.95);
    const red = exp(-((z - back) ** 2) * 0.55) * (0.55 + 0.45 * cos((x - 0.5) * PI));
    const k = 0.8 + 0.52 * min(1.3, warm);
    const o = tint(c, k);
    o.r *= 1 + 0.12 * warm + 0.5 * red;
    o.b *= 1 - 0.1 * min(1, warm);
    return o;
  }

  // ---- Bridge paving. Polished porphyry cut in long shallow treads that
  // recall the cartridge's white steps without raising the walking plane.
  function pave(x0, x1, z0, z1, tone, y = 0) {
    const nx = max(1, Math.ceil((x1 - x0) / 0.3)),
      nz = max(1, Math.ceil((z1 - z0) / 0.25)),
      s = count();
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const x = lerp(x0, x1, i / nx),
          z = lerp(z0, z1, j / nz);
        v(x, y, z, lit(tone(i / nx, j / nz), x, z));
      }
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const a = s + j * (nx + 1) + i;
        quad(a, a + nx + 1, a + nx + 2, a + 1);
      }
  }
  function stone(x0, x1, z0, z1, base) {
    const g = 0.014,
      hue = mix(base, dusk, rand(0, 0.2)),
      k = rand(0.88, 1.1);
    const veins = rand(0, 9);
    flat(-0.012, soot, [x0, z0], [x1, z0], [x1, z1], [x0, z1]);
    // A ground arris, brighter to the east where it catches the key light.
    const e = 0.035,
      o = [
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
    const rim = [1.25, 1.55, 1.18, 0.66];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4,
        c = lit(tint(hue, rim[i] * k), o[i][0], o[i][1]);
      flat(-0.001, c, o[i], o[j], n[j], n[i]);
    }
    pave(n[0][0], n[1][0], n[0][1], n[2][1], (u, t) =>
      tint(
        mix(hue, shell, 0.16 * clamp(1 - 3.4 * abs(u + 0.55 * t - 0.72)) + 0.06 * sin(veins + 7 * u + 3 * t)),
        k * (0.95 + 0.13 * t),
      ),
    );
  }
  for (const s of sides) {
    const a = s < 0 ? west : mid + runner,
      b = s < 0 ? mid - runner : east;
    for (let z = head, j = 0; z < landing - 0.01; z += 0.5, j++)
      stone(a, b, z, min(z + 0.5, landing), j % 2 ? porphyry : aubergine);
  }
  finish("Porphyry treads");

  // The brass runner is one continuous piece of repoussé, from Sidney's
  // stair to the gate. Folded V plates point the way of the procession.
  function plates(z0, z1) {
    const pitch = 0.25,
      fold = 0.3,
      n = 6;
    const tones = [0xc87c20, 0xdc942c, 0xb0671f, 0xeba636];
    // Clip each folded plate to the ends of the run.
    for (let j = floor(z0 / pitch) - 1, k = 0; j * pitch < z1 + fold; j++, k++) {
      const c = tones[((j % 4) + 4) % 4];
      for (const s of sides)
        for (let i = 0; i < n; i++) {
          const u = (i / n) * (runner - 0.13),
            w = ((i + 1) / n) * (runner - 0.13);
          const at = (r, t) => clamp((j * pitch + r * fold + t * pitch - z0) / (z1 - z0)) * (z1 - z0) + z0;
          const sheen = (r, t, z) => {
            const f = 0.6 + 0.4 * cos((r * 2.6 + s * 0.55) * 1.35) + 0.16 * sin(z * 1.8 + r);
            return lit(mix(tint(c, 0.8 + 0.3 * f), 0xffb93e, 0.32 * f * t), mid + s * r, z);
          };
          for (const [p, q, y0, y1] of [
            [0.0, 0.8, 0.002, 0.015],
            [0.8, 1, 0.015, 0.002],
          ]) {
            const pts = [
              [u, at(u, p), y0, p],
              [w, at(w, p), y0, p],
              [w, at(w, q), y1, q],
              [u, at(u, q), y1, q],
            ];
            if (abs(pts[0][1] - pts[3][1]) + abs(pts[1][1] - pts[2][1]) < 0.004) continue;
            const ps = pts.map(([r, z, y, t]) => [
              mid + s * r,
              y,
              z,
              q === 1 ? lit(tint(c, t === 1 ? 0.2 : 0.52), mid, z) : sheen(r, t, z),
            ]);
            face(c, ...(s > 0 ? ps.reverse() : ps));
          }
        }
    }
    // Chevron edges. Every outward tooth bites into a garnet enamel channel.
    for (const s of sides) {
      const e = mid + s * runner,
        m = mid + s * (runner - 0.13),
        o = mid + s * (runner + 0.115);
      flat(0.001, wine, [m, z0], [o, z0], [o, z1], [m, z1]);
      const teeth = Math.round((z1 - z0) / 0.25),
        l = (z1 - z0) / teeth;
      for (let i = 0; i < teeth; i++) {
        const a = z0 + i * l,
          c = a + l / 2,
          b = a + l;
        const y = 0.024,
          hi = lit(straw, e, c),
          lo = lit(bronze, e, c),
          root = lit(brass, e, c);
        const flip = (ps) => face(brass, ...(s < 0 ? ps : ps.reverse()));
        flip([
          [m, 0.012, a, root],
          [m, y, c, hi],
          [e + s * 0.07, 0.006, c, hi],
        ]);
        flip([
          [m, y, c, root],
          [m, 0.012, b, lo],
          [e + s * 0.07, 0.006, c, lo],
        ]);
        lozenge(e + s * 0.055, 0.003, b, 0.034, 0.052, ruby, rose, 0.012);
      }
      for (const [r, w, c, y] of [
        [runner - 0.14, 0.02, straw, 0.027],
        [runner + 0.125, 0.02, brass, 0.012],
      ]) {
        const x = mid + s * r;
        for (let z = z0; z < z1 - 0.01; z += 0.5) {
          const q = min(z1, z + 0.5);
          flat(
            y,
            c,
            [x - w, z, lit(bronze, x, z)],
            [x + w, z, lit(c, x, z)],
            [x + w, q, lit(c, x, q)],
            [x - w, q, lit(bronze, x, q)],
          );
        }
      }
    }
    for (let z = Math.ceil(z0) + 0.5; z < z1 - 0.3; z++) {
      lozenge(mid, 0.018, z, 0.17, 0.31, umber, umber, 0.001);
      lozenge(mid, 0.02, z, 0.14, 0.265, straw, gold, 0.001);
      lozenge(mid, 0.022, z, 0.108, 0.21, ruby, garnet, 0.02);
    }
  }
  plates(4.62, landing);
  plates(wall - 1.1, 2.62);
  finish("Brass runner • chevron repoussé");

  // Cross landing. Paving turns ninety degrees and centres on Sidney's
  // crescent, the last mark of his room before the next challenger.
  const [cx, cz] = [mid, (back + head) / 2 + 0.08],
    disc = 0.94;
  for (let j = 0; j < 2; j++)
    for (let x = -12.5; x < 22.4; x++) {
      const z0 = j ? back + 1 : wall,
        z1 = j ? head : back + 1;
      if (x + 1 > mid - 1 && x < mid + 1 - 0.01) continue;
      for (let i = 0; i < (j ? 1 : 2); i++) {
        const a = lerp(z0, z1, i / (j ? 1 : 2)),
          b = lerp(z0, z1, (i + 1) / (j ? 1 : 2));
        stone(x, x + 1, a, b, (x + i + j) & 1 ? plum : aubergine);
      }
    }
  for (const s of sides)
    stone(s < 0 ? mid - 1.5 : mid + 1, s < 0 ? mid - 1 : mid + 1.5, wall, back + 1, aubergine);
  for (const s of sides)
    stone(s < 0 ? mid - 1.5 : mid + 1, s < 0 ? mid - 1 : mid + 1.5, back + 1, head, plum);
  flat(-0.006, plum, [mid - 1, wall], [mid + 1, wall], [mid + 1, 4.7], [mid - 1, 4.7]);
  function ringFlat(r0, r1, y0, y1, c, d = c, a0 = 0, a1 = tau, n = 56) {
    const s = count();
    for (let i = 0; i <= n; i++) {
      const a = lerp(a0, a1, i / n),
        k = 1 + 0.2 * cos(2 * a + 0.7);
      for (const [r, y, h] of [
        [r0, y0, c],
        [r1, y1, d],
      ]) {
        const x = cx + r * cos(a),
          z = cz + r * sin(a);
        v(x, y, z, lit(tint(h, k), x, z));
      }
      if (i) {
        const b = s + 2 * i;
        quad(b - 2, b, b + 1, b - 1);
      }
    }
  }
  ringFlat(0, disc * 0.8, 0.008, 0.008, garnet, wine);
  ringFlat(disc * 0.8, disc * 0.825, 0.02, 0.02, gold, straw);
  ringFlat(disc * 0.825, disc * 0.97, 0.013, 0.013, umber, soot);
  ringFlat(disc * 0.97, disc, 0.013, 0.026, brass, gold);
  ringFlat(disc, disc * 1.04, 0.026, 0.004, straw, bronze);
  for (let i = 0; i < 28; i++) {
    const a = (i * tau) / 28,
      w = tau / 74,
      r = disc * 0.82,
      q = disc * 0.955;
    flat(
      0.017,
      brass,
      [cx + r * cos(a - w), cz + r * sin(a - w), bronze],
      [cx + q * cos(a), cz + q * sin(a), straw],
      [cx + r * cos(a + w), cz + r * sin(a + w), gold],
    );
  }
  // Facetted garnet field below the moon.
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24,
      b = a + tau / 24,
      r = disc * 0.78,
      m = i % 2 ? 0.5 : 0.62;
    const c = tint(i % 3 ? garnet : ruby, 0.75 + (0.45 * ((i * 7) % 5)) / 4);
    const p = (t, k) => [cx + r * k * cos(t), cz + r * k * sin(t)];
    flat(0.011, tint(c, 1.25), p(a, 1), p(b, 1), p((a + b) / 2, m));
    flat(0.011, tint(c, 0.68), [cx, cz], p(a, 1), p((a + b) / 2, m));
    flat(0.011, tint(c, 0.92), [cx, cz], p((a + b) / 2, m), p(b, 1));
  }
  // Crescent with a raised keel; horns toward the gate.
  {
    const n = 30,
      s = count();
    for (let i = 0; i <= n; i++) {
      const a = lerp(-0.36, PI + 0.36, i / n),
        t = sin((PI * i) / n) ** 0.7;
      const w = 0.235 * t,
        r = 0.53;
      const u = cos(a),
        q = sin(a);
      for (const [k, y, c] of [
        [r, 0.015, bronze],
        [r - w * 0.45, 0.05, straw],
        [r - w, 0.015, brass],
      ])
        v(cx + k * u, y, cz + k * q - 0.05, tint(c, 1 + 0.18 * cos(a * 2)));
      if (i)
        for (const j of [0, 1]) {
          const b = s + 3 * i + j;
          quad(b - 3, b - 2, b + 1, b);
        }
    }
    for (const [x, z, k] of [
      [0, -0.13, 0.15],
      [-0.22, -0.4, 0.06],
      [0.22, -0.4, 0.06],
    ])
      for (let i = 0; i < 4; i++)
        lozenge(
          cx + x,
          0.016 + 0.001 * i,
          cz + z,
          i % 2 ? k * 0.28 : k,
          i % 2 ? k : k * 0.28,
          straw,
          gold,
          0.012,
        );
  }
  // Brass cabochons at the paving joints, and a thin toothed border by the wall.
  for (let x = -2; x < 13; x++) {
    if (abs(x - mid) < 1.6) continue;
    const u = x + 0.5,
      z = back + 1;
    lozenge(u, 0.002, z, 0.14, 0.14, lit(umber, u, z), lit(umber, u, z), 0.002);
    lozenge(u, 0.004, z, 0.11, 0.11, lit(straw, u, z), lit(brass, u, z), 0.006);
    lozenge(u, 0.012, z, 0.062, 0.062, ruby, garnet, 0.02);
  }
  for (const s of sides)
    for (let i = 0; i < 58; i++) {
      const x = mid + s * (1.62 + i * 0.16),
        z = head - 0.02;
      flat(
        0.003,
        brass,
        [x - 0.08, z, lit(bronze, x, z)],
        [x + 0.08, z, lit(brass, x, z)],
        [x, z - 0.17, lit(gold, x, z)],
      );
      if (i % 2) lozenge(x + 0.08, 0.003, z - 0.15, 0.022, 0.035, ruby, garnet, 0.01);
    }
  for (const [a, b] of [
    [4.4, 4.75],
    [landing - 0.12, landing + 0.03],
  ])
    flat(-0.004, umber, [mid - 1.05, a], [mid + 1.05, a], [mid + 1.05, b], [mid - 1.05, b]);
  finish("Cross landing • crescent seal");

  // ---- Balustrades: a comb of standing fangs over a deep moulded kerb.
  function kerb(length, dir = 1, low = false) {
    // Local +X runs along the rail. +Z faces the visitor.
    const rows = [
      [-1.5, 0.3, soot],
      [-1.02, 0.36, ink],
      [-0.95, 0.43, bronze],
      [-0.86, 0.45, gold],
      [-0.8, 0.36, umber],
      [-0.3, 0.37, plum],
      [-0.22, 0.45, brass],
      [-0.14, 0.47, straw],
      [-0.09, 0.43, umber],
      [0.13, 0.43, aubergine],
      [0.165, 0.42, brass],
      [0.185, 0.39, gold],
      [0.185, 0.36, umber],
      [0.17, 0.35, soot],
      [0.17, 0.35, plum],
      [0.17, 0.17, porphyry],
      [0.17, 0.17, bronze],
      [0.2, 0.15, gold],
      [0.2, 0, brass],
    ];
    const n = max(1, Math.round(length / 0.5));
    for (const q of sides) {
      let last;
      for (const [y, d, c] of rows) {
        const s = count();
        for (let i = 0; i <= n; i++)
          v(lerp(-length / 2, length / 2, i / n), y, q * d, tint(c, 1 + 0.1 * sin(i * 2.4)));
        if (last !== undefined)
          for (let i = 0; i < n; i++)
            q > 0
              ? quad(last + i, last + i + 1, s + i + 1, s + i)
              : quad(last + i, s + i, s + i + 1, last + i + 1);
        last = s;
      }
    }
    for (const e of sides) {
      const ps = [
        ...rows.map(([y, d]) => [(e * length) / 2, y, d]),
        ...rows.map(([y, d]) => [(e * length) / 2, y, -d]).reverse(),
      ];
      for (let i = 1; i < rows.length; i++) {
        const [y, d, c] = rows[i - 1],
          [h, k] = rows[i],
          x = (e * length) / 2;
        const f = [
          [x, y, -d],
          [x, h, -k],
          [x, h, k],
          [x, y, d],
        ];
        face(c, ...(e < 0 ? f.reverse() : f));
      }
    }
    const teeth = max(1, Math.round(length / 0.29)),
      step = length / teeth;
    for (let i = 0; i < teeth; i++) {
      const x = (i + 0.5) * step - length / 2,
        tall = i % 2 === 0;
      const h = (tall ? 0.66 : 0.42) * (low ? 0.72 : 1);
      local(
        x,
        0.21,
        0,
        () => {
          slab(0, 0.02, 0, 0.2, 0.05, 0.25, bronze, gold, 0.02);
          fang(h, tall ? 0.115 : 0.085, 0.15, tall ? brass : bronze, tall ? cream : gold);
        },
        dir > 0 ? 0 : PI,
      );
      // Garnet drops set between the roots, visible from above.
      if (tall)
        for (const q of sides) {
          lozenge(x, 0.176, q * 0.26, 0.105, 0.066, umber, umber, 0.002);
          lozenge(x, 0.18, q * 0.26, 0.082, 0.048, hot, garnet, 0.035);
        }
    }
  }
  for (const s of sides) {
    const len = landing - head - 0.48;
    local(mid + s * 2, 0, (head + 0.48 + landing) / 2, () => kerb(len, 1), s < 0 ? half : -half);
    finish("Fang balustrade " + (s < 0 ? "west" : "east"));
    // Gallery parapet along the edge of the drop.
    const a = 1.66,
      b = 17.4;
    local(mid + (s * (a + b)) / 2 + s * 0.8, 0, head + 0.42, () => kerb(b - a, -1, true), 0);
    local(
      mid + s * 5.98,
      0,
      (back + head) / 2 - 0.16,
      () => kerb(head - wall - 0.1, 1, true),
      s < 0 ? half : -half,
    );
    finish("Gallery parapet " + (s < 0 ? "west" : "east"));
  }

  // A flame held in a closed fist of brass.
  function lantern(k = 1, core = flame) {
    turn(
      0,
      0,
      [
        [-0.3 * k, 0.018 * k, straw],
        [-0.23 * k, 0.06 * k, brass],
        [-0.19 * k, 0.035 * k, bronze],
        [-0.17 * k, 0.13 * k, brass],
        [-0.12 * k, 0.17 * k, gold],
        [-0.1 * k, 0.1 * k, umber],
      ],
      10,
    );
    turn(
      0,
      0,
      [
        [-0.13 * k, 0.08 * k, ember],
        [-0.05 * k, 0.15 * k, core],
        [0.05 * k, 0.165 * k, core],
        [0.15 * k, 0.12 * k, mix(core, ember, 0.3)],
        [0.26 * k, 0.055 * k, ember],
        [0.36 * k, 0, ember],
      ],
      16,
    );
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5 + 0.3;
      const P = (t) => [
        k * (0.14 + 0.1 * sin(PI * t) - 0.1 * t * t) * cos(a),
        k * (-0.16 + 0.56 * t),
        k * (0.14 + 0.1 * sin(PI * t) - 0.1 * t * t) * sin(a),
      ];
      tube(
        range(7, (j) => P(j / 6)),
        (t) => k * 0.032 * (1 - 0.85 * t),
        (t) => mix(brass, cream, t),
        4,
      );
    }
  }

  // ---- Fluted columns. Twelve cannelures, a brass clasp at eye level and
  // an open-jawed capital biting on a garnet drum.
  function spike(y, r, h) {
    const n = 6,
      ring = (k, q) => range(n, (i) => [k * cos(((i + q) * tau) / n), k * sin(((i + q) * tau) / n)]);
    const a = ring(r * 0.62, 0),
      b = ring(r, 0.5);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        k = [1.2, 0.62, 0.45, 0.55, 0.8, 1.35][(i + 5) % 6];
      face(
        ruby,
        [a[i][0], y, a[i][1], garnet],
        [b[i][0], y + h * 0.34, b[i][1], tint(ruby, k)],
        [a[j][0], y, a[j][1], garnet],
      );
      face(
        ruby,
        [b[i][0], y + h * 0.34, b[i][1], tint(ruby, k)],
        [0, y + h, 0, tint(hot, 0.55 + 0.5 * k)],
        [b[j][0], y + h * 0.34, b[j][1], tint(garnet, k)],
      );
      face(
        ruby,
        [a[j][0], y, a[j][1], garnet],
        [b[i][0], y + h * 0.34, b[i][1], tint(garnet, k)],
        [b[j][0], y + h * 0.34, b[j][1], tint(garnet, k)],
      );
    }
  }
  const flute = (a) => 0.5 - 0.5 * cos(a * 12);
  function column(x, z, s, detail = true) {
    const n = detail ? 72 : 36,
      top = 4.05;
    local(x, 0, z, () => {
      turn(
        0,
        0,
        [
          [deep, 0.74, soot],
          [deep + 0.5, 0.74, ink],
          [deep + 0.6, 0.62, bronze],
          [deep + 0.7, 0.56, umber],
          [-1.6, 0.46, ink],
        ],
        16,
      );
      turn(
        0,
        0,
        [
          [-1.6, 0.46, ink],
          [-0.5, 0.47, plum],
          [-0.44, 0.55, bronze],
          [-0.34, 0.6, gold],
          [-0.27, 0.53, straw],
          [-0.24, 0.45, umber],
          [-0.08, 0.47, garnet],
          [-0.03, 0.54, brass],
          [0.04, 0.56, straw],
          [0.09, 0.47, bronze],
        ],
        28,
      );
      const f = 0.15,
        tone = (y) => mix(porphyry, mauve, (y / top) * 0.9);
      turn(
        0,
        0,
        [
          [0.09, 0.4, bronze],
          [0.12, 0.4, tone(0), f],
          [0.6, 0.392, tone(0.8), f],
          [1.2, 0.383, tone(1.4), f],
          [1.24, 0.383, tone(1.4), f],
        ],
        n,
        flute,
      );
      turn(
        0,
        0,
        [
          [1.21, 0.4, umber],
          [1.24, 0.44, brass],
          [1.3, 0.455, straw],
          [1.34, 0.42, bronze],
          [1.36, 0.4, garnet],
          [1.5, 0.4, ruby],
          [1.52, 0.42, bronze],
          [1.56, 0.455, gold],
          [1.62, 0.44, straw],
          [1.65, 0.39, umber],
        ],
        28,
      );
      turn(
        0,
        0,
        [
          [1.63, 0.376, tone(1.8), f],
          [2.4, 0.362, tone(2.8), f],
          [3.2, 0.346, tone(3.6), f],
          [3.22, 0.3, umber],
        ],
        n,
        flute,
      );
      turn(
        0,
        0,
        [
          [3.19, 0.37, umber],
          [3.24, 0.43, brass],
          [3.3, 0.435, straw],
          [3.34, 0.36, bronze],
          [3.36, 0.3, wine],
          [3.56, 0.33, hot],
          [3.72, 0.37, ruby],
          [3.78, 0.4, umber],
          [3.8, 0.55, bronze],
          [3.88, 0.61, brass],
          [3.95, 0.62, straw],
          [3.98, 0.57, gold],
          [3.98, 0.56, umber],
          [3.95, 0.53, soot],
          [3.95, 0.53, plum],
          [3.99, 0.4, porphyry],
          [3.99, 0.4, bronze],
          [4.02, 0.37, straw],
          [4.02, 0.34, umber],
          [4.02, 0.34, wine],
          [4.07, 0.22, garnet],
          [4.07, 0.22, bronze],
          [4.13, 0.23, gold],
          [4.17, 0.18, straw],
          [4.17, 0, umber],
        ],
        32,
      );
      for (let i = 0; i < 12; i++)
        local(
          0.45 * cos(((i + 0.5) * tau) / 12),
          3.975,
          0.45 * sin(((i + 0.5) * tau) / 12),
          () => lozenge(0, 0.006, 0, 0.045, 0.062, gold, bronze, 0.015),
          (-(i + 0.5) * tau) / 12 + half,
        );
      spike(4.15, 0.165, 0.46);
      // Teeth close from below and above the glass drum.
      const jaws = detail ? 12 : 8;
      for (let i = 0; i < jaws; i++) {
        const a = (i * tau) / jaws;
        local(0.4 * cos(a), 3.31, 0.4 * sin(a), () => fang(0.36, 0.062, 0.07, brass, cream, 4), half - a);
        local(
          0.49 * cos(a + PI / jaws),
          3.81,
          0.49 * sin(a + PI / jaws),
          () => fang(0.3, 0.06, -0.1, bronze, straw, 4),
          half - a - PI / jaws,
          PI,
        );
        local(0.5 * cos(a), 3.96, 0.5 * sin(a), () => fang(0.3, 0.05, 0.13, brass, cream, 4), half - a);
      }
      if (!detail) return;
      for (let i = 0; i < 12; i++) {
        const a = ((i + 0.5) * tau) / 12;
        local(
          0.405 * cos(a),
          1.43,
          0.405 * sin(a),
          () => gem(0, 0, 0, 0.06, 0.055, i % 2 ? rose : gold, 0.035),
          half - a,
        );
      }
      // The clasp reaches toward the runner and holds its flame outboard of
      // the rail, so it never crosses a trainer in the lane.
      const px = s * 0.56,
        pz = 0.36,
        a = Math.atan2(pz, px);
      const d = (t) => [
        (0.4 + 0.42 * t) * cos(a),
        1.42 - 0.38 * sin(PI * t * 0.8) + 0.02 * t,
        (0.4 + 0.42 * t) * sin(a),
      ];
      tube(
        range(9, (i) => d(i / 8)),
        (t) => 0.062 - 0.024 * t,
        (t) => mix(bronze, straw, t),
        7,
      );
      for (const q of sides)
        tube(
          range(9, (i) => {
            const t = i / 8,
              b = a + q * (1.15 - 0.9 * t),
              r = 0.43 + 0.3 * t * t;
            return [r * cos(b), 1.43 - 0.2 * sin(PI * t), r * sin(b)];
          }),
          (t) => 0.045 * (1 - 0.8 * t),
          (t) => mix(brass, cream, t),
          5,
        );
      const e = d(1);
      local(e[0], e[1] + 0.2, e[2], () => lantern(1.12));
    });
  }
  for (const z of ranks)
    for (const s of sides) {
      // The first pair is set deep in the gulf, crowns just above the deck,
      // so the gallery behind it stays in view from the field lens.
      local(0, z === ranks[0] ? -3.12 : 0, 0, () => column(mid + s * 3.02, z, -s));
      finish("Fluted column • garnet capital");
    }
  for (const z of ranks)
    for (const s of sides) {
      // The leeward files stand further out over the glass.
      column(mid + s * 7.6, z - 0.3, -s, false);
      finish("Outer column");
    }

  // Braced ribs cross the gulf below the deck. Their upper faces are lit;
  // teeth hang from the soffits.
  function rib(z, s) {
    const x0 = mid + s * 3.3,
      x1 = mid + s * 7.4,
      n = 18,
      d = 0.2;
    const y = (t) => -2.5 + 1.15 * sin(PI * t) ** 0.8;
    const s0 = count();
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        x = lerp(x0, x1, t),
        h = y(t);
      for (const [dy, dz, c] of [
        [-0.5, -d * 0.6, ink],
        [-0.06, -d, bronze],
        [0, -d * 0.8, brass],
        [0.01, 0, aubergine],
        [0, d * 0.8, straw],
        [-0.06, d, brass],
        [-0.12, d * 0.7, plum],
        [-0.5, d * 0.6, garnet],
      ])
        v(x, h + dy, z + dz, tint(c, 0.75));
      if (i)
        for (let j = 0; j < 7; j++) {
          const b = s0 + 8 * i + j;
          s > 0 ? quad(b - 8, b - 7, b + 1, b) : quad(b, b + 1, b - 7, b - 8);
        }
    }
    for (let i = 1; i < 13; i++) {
      const t = i / 13;
      local(
        lerp(x0, x1, t),
        y(t) - 0.42,
        z + 0.09,
        () => fang(0.28 + 0.1 * (i % 2), 0.08, 0.05, bronze, gold, 3),
        0,
        PI,
      );
      if (i % 2) gem(lerp(x0, x1, t), y(t) - 0.29, z + d * 0.66, 0.08, 0.1, hot, 0.05);
    }
  }
  for (const z of ranks) for (const s of sides) rib(z - 0.05, s);
  finish("Garnet flying ribs");

  // ---- Glass below. Leaded scales overlap like the plates of a dragon;
  // each keeps a paler crescent, and lamps behind them swell and dim.
  function scales() {
    const w = 1.12,
      h = 0.62,
      r = 0.62;
    for (let j = 0; j < 38; j++)
      for (let i = -11; i < 20; i++) {
        const x = i * w + ((j % 2) * w) / 2,
          z = 0.4 + j * h;
        if (z > 21) continue;
        const under = abs(x - mid) < 1.9;
        if (under) continue;
        const swell = 0.5 + 0.5 * sin(x * 0.83 + 1.7 * sin(z * 0.49)) * cos(z * 0.61 - x * 0.24);
        const edge =
          clamp((abs(x - mid) - 1.6) / 1.5) * clamp((15.5 - abs(x - mid)) / 7) * clamp((20 - z) / 5);
        const k = (0.15 + 0.74 * swell ** 1.6) * (0.25 + 0.75 * edge) * rand(0.78, 1.15);
        const n = 12,
          y = deep + 0.012 * j,
          a = (t) => PI * (t - 0.02) * 1.0;
        const body = mix(tint(garnet, 0.5), glass, k),
          lip = mix(garnet, hot, k * 0.85);
        const c = v(x, y + 0.05, z - 0.12, tint(body, 1.1));
        const s = count();
        for (let q = 0; q <= n; q++) {
          const u = cos(a(q / n)),
            m = sin(a(q / n));
          v(x + r * 0.62 * u, y + 0.07, z + r * 0.62 * m * 1.12, body);
          v(x + r * 0.84 * u, y + 0.1, z + r * 0.88 * m * 1.12, tint(lip, 0.4 + 0.8 * k * (0.5 + 0.5 * m)));
          v(x + r * 0.91 * u, y + 0.09, z + r * 0.94 * m * 1.12, umber);
          v(x + r * 0.91 * u, y + 0.13, z + r * 0.94 * m * 1.12, tint(brass, 0.3 + 0.65 * k));
          v(x + r * u, y + 0.13, z + r * m * 1.12, tint(gold, 0.3 + 0.7 * k));
          v(x + r * u, y, z + r * m * 1.12, soot);
          if (q) {
            const b = s + 6 * q;
            indices.push(c, b, b - 6);
            quad(b - 6, b, b + 1, b - 5);
            quad(b - 5, b + 1, b + 2, b - 4);
            quad(b - 3, b + 3, b + 4, b - 2);
            quad(b - 2, b + 4, b + 5, b - 1);
          }
        }
        // An almond of light at the heart of every scale.
        if (k > 0.22)
          for (const q of sides) {
            const m = [
              [x, z + 0.5],
              [x + q * 0.11, z + 0.24],
              [x, z - 0.02],
            ];
            flat(
              y + 0.085,
              hot,
              ...m.map(([u, t], e) => [u, t, tint(e === 1 ? glass : hot, (q > 0 ? 1.05 : 0.7) * (0.3 + k))]),
            );
          }
      }
  }
  face(wine, [-13, deep - 0.06, 20], [23, deep - 0.06, 20], [23, deep - 0.06, 0], [-13, deep - 0.06, 0]);
  scales();
  finish("Garnet scale vault");

  // The unseen underside of the bridge still cuts a proper silhouette.
  for (const s of sides)
    for (const [y, w] of [
      [-0.7, 0.9],
      [-1.3, 0.55],
      [-2.2, 0.3],
    ])
      slab(mid + s * 1.1, y, (head + landing) / 2, w + 1.2, 0.7, landing - head, ink, plum);
  finish("Bridge soffit");

  // ---- North elevation.
  const crest = 5.35;
  {
    // Courses of dark ashlar, brightest where the windows and lamps spill.
    const x0 = -12.5,
      x1 = 22.5;
    for (let j = 0; j < 9; j++) {
      const y0 = (j * crest) / 9,
        y1 = ((j + 1) * crest) / 9;
      for (let i = 0; i < 36; i++) {
        let a = max(x0, x0 + i - (j % 2) * 0.5),
          b = min(x1, x0 + i + 1 - (j % 2) * 0.5);
        if (y0 < 2.9) {
          if (a < mid && b > mid - 1) b = min(b, mid - 0.95);
          if (b > mid && a < mid + 1) a = max(a, mid + 0.95);
        }
        if (b <= a) continue;
        const c = mix(aubergine, porphyry, rand(0, 0.5)),
          g = 0.014,
          z = wall,
          d = 0.035;
        const q = [
          [a + g + d, y0 + g + d],
          [b - g - d, y0 + g + d],
          [b - g - d, y1 - g - d],
          [a + g + d, y1 - g - d],
        ];
        const o = [
          [a, y0],
          [b, y0],
          [b, y1],
          [a, y1],
        ];
        front(
          c,
          ...q.map(([x, y]) => [
            x,
            y,
            z,
            mix(tint(c, 0.72 + 0.5 * exp(-((y - 1.9) ** 2) * 0.5)), garnet, 0.25 * exp(-((y - 2.5) ** 2))),
          ]),
        );
        for (let e = 0; e < 4; e++) {
          const f = (e + 1) % 4;
          front(
            tint(c, [0.45, 0.9, 1.5, 0.5][e]),
            [...o[e], z - 0.03],
            [...o[f], z - 0.03],
            [...q[f], z],
            [...q[e], z],
          );
        }
      }
    }
    // Below the gallery, the foundation sinks into the glass light.
    face(
      ink,
      [x0, deep, head + 0.4, garnet],
      [x1, deep, head + 0.4, garnet],
      [x1, -0.05, head + 0.4],
      [x0, -0.05, head + 0.4],
    );
    for (let x = x0 + 0.5, i = 0; x < x1; x += 1, i++) {
      if (abs(x - mid) < 2.4) continue;
      slab(x, -1.4, head + 0.5, 0.34, 4.1, 0.4, plum, mauve, 0.08);
      local(x, -1.6, head + 0.72, () => fang(1.1, 0.14, 0.12, brass, straw, 5), 0, PI);
      // Tall slots, so the gulf wall glows as the lens looks down on it.
      const w = 0.2,
        y0 = -4.4,
        y1 = -1.9;
      front(
        glass,
        [x + 0.5 - w, y0, head + 0.43, hot],
        [x + 0.5 + w, y0, head + 0.43, hot],
        [x + 0.5 + w, y1, head + 0.43, garnet],
        [x + 0.5, y1 + 0.42, head + 0.43, wine],
        [x + 0.5 - w, y1, head + 0.43, garnet],
      );
      for (const s of sides)
        tube(
          [
            [x + 0.5 + s * w, y0, head + 0.45],
            [x + 0.5 + s * w, y1, head + 0.45],
            [x + 0.5, y1 + 0.44, head + 0.45],
          ],
          0.034,
          bronze,
          4,
        );
    }
  }
  function moulding(rows, z, a = -12.5, b = 22.5, gap) {
    const runs = gap
      ? [
          [a, mid - gap],
          [mid + gap, b],
        ]
      : [[a, b]];
    for (const [l, r] of runs) {
      const n = Math.ceil(r - l);
      let last;
      for (const [y, d, c] of rows) {
        const s = count();
        for (let i = 0; i <= n; i++) v(lerp(l, r, i / n), y, z + d, c);
        if (last !== undefined) for (let i = 0; i < n; i++) quad(last + i, last + i + 1, s + i + 1, s + i);
        last = s;
      }
    }
  }
  moulding(
    [
      [0, 0.3, soot],
      [0.24, 0.3, plum],
      [0.3, 0.24, mauve],
      [0.32, 0.25, brass],
      [0.38, 0.25, straw],
      [0.4, 0.14, bronze],
      [0.56, 0.12, garnet],
      [0.6, 0.15, brass],
      [0.65, 0.15, gold],
      [0.67, 0, umber],
    ],
    wall,
    -12.5,
    22.5,
    0.98,
  );
  moulding(
    [
      [crest - 0.62, 0, umber],
      [crest - 0.58, 0.12, bronze],
      [crest - 0.52, 0.15, gold],
      [crest - 0.48, 0.1, umber],
      [crest - 0.3, 0.12, garnet],
      [crest - 0.26, 0.3, bronze],
      [crest - 0.18, 0.38, brass],
      [crest - 0.1, 0.4, straw],
      [crest - 0.06, 0.32, umber],
      [crest, 0.3, plum],
      [crest + 0.02, -0.3, porphyry],
      [crest + 0.02, -0.5, ink],
    ],
    wall,
  );
  for (let i = 0; i < 140; i++) {
    const x = -12.4 + i * 0.25;
    if (abs(x - mid) < 1.42) continue;
    local(x, crest - 0.27, wall + 0.24, () => fang(0.24, 0.07, 0.05, brass, cream, 4), 0, PI);
    if (i % 2 === 0)
      local(x, crest, wall + 0.12, () =>
        fang(i % 4 ? 0.34 : 0.56, 0.1, 0.1, i % 4 ? bronze : brass, i % 4 ? gold : cream, 5),
      );
  }
  finish("North elevation • ashlar and toothed cornice");

  // Pointed profile, shared by the gate and every window: an exact two-arc
  // ogive from the left springing over the apex to the right.
  function ogive(w, spring, rise, n = 20) {
    const R = (rise * rise + w * w) / (2 * w),
      a = Math.asin(min(1, rise / R));
    return range(n * 2 + 1, (i) => {
      const t = i <= n ? i / n : (2 * n - i) / n,
        s = i <= n ? -1 : 1;
      return [s * (w - R + R * cos(a * t)), spring + R * sin(a * t)];
    });
  }
  function archway(w, spring, rise, rows, foot = 0, n = 20) {
    let last;
    for (const [r, d, c] of rows) {
      const pts = [[-w - r, foot], ...ogive(w + r, spring, rise + r * 1.25, n), [w + r, foot]],
        s = count();
      for (const [x, y] of pts)
        v(x, y, d, tint(c, 0.8 + 0.28 * clamp(y / (spring + rise)) + 0.1 * (x > 0 ? 1 : -0.4)));
      if (last !== undefined)
        for (let i = 1; i < pts.length; i++) quad(last + i - 1, last + i, s + i, s + i - 1);
      last = s;
    }
  }
  // Lancets of quarried garnet. Lead lines are modelled, and each pane is
  // folded to throw the light a little differently.
  function lancet(x, w = 0.5, foot = 1.0, spring = 2.95, rise = 0.98) {
    local(x, 0, wall, () => {
      archway(
        w,
        spring,
        rise,
        [
          [-0.02, 0.01, umber],
          [0.02, 0.09, bronze],
          [0.06, 0.13, straw],
          [0.1, 0.12, brass],
          [0.12, 0.05, umber],
          [0.16, 0.06, plum],
          [0.2, 0.15, porphyry],
          [0.27, 0.16, mauve],
          [0.31, 0, ink],
        ],
        foot,
        14,
      );
      const bound = (y) => {
        if (y <= spring) return w;
        const R = (rise * rise + w * w) / (2 * w);
        return max(0, w - R + Math.sqrt(max(0, R * R - (y - spring) ** 2)));
      };
      const heart = (px, py) => clamp(1.18 - 0.55 * abs(py - 2.55) - (0.75 * abs(px)) / w);
      const rows = 15,
        y1 = spring + rise;
      for (let j = 0; j < rows; j++)
        for (let i = -3; i < 3; i++) {
          const dy = (y1 - foot) / rows,
            cy = foot + (j + 0.5) * dy,
            c0 = ((i + 0.5 + (j % 2 ? 0.5 : 0)) * w) / 2.5;
          const hx = w / 5,
            k = heart(c0, cy) * rand(0.72, 1.12);
          const pick = random();
          const red =
            pick < 0.12
              ? mix(ember, marigold, 0.4)
              : pick < 0.3
                ? hot
                : pick < 0.82
                  ? glass
                  : new T.Color(0.8, 0.03, 0.2);
          // Violet wells up from the sill, highest beside the threshold.
          const flood = clamp(1.45 - 0.28 * abs(x - mid) - 0.44 * (cy - 2.45) + 0.18 * sin(cy * 3 + c0 * 6));
          const amethyst = mix(0x311750, violet, 0.14 + 0.72 * k);
          const tone = mix(red, amethyst, flood ** 2);
          const pts = [
            [c0 - hx, cy],
            [c0, cy - dy],
            [c0 + hx, cy],
            [c0, cy + dy],
          ].map(([a, b]) => {
            const h = max(foot, min(y1, b)),
              m = bound(h);
            return [max(-m, min(m, a)), h];
          });
          const m = [pts.reduce((s, p) => s + p[0], 0) / 4, pts.reduce((s, p) => s + p[1], 0) / 4];
          for (let q = 0; q < 4; q++) {
            const a = pts[q],
              b = pts[(q + 1) % 4];
            front(
              tone,
              [...a, 0.02, tint(tone, 0.3 + 0.5 * k)],
              [...b, 0.02, tint(tone, 0.3 + 0.5 * k)],
              [...m, 0.06, tint(tone, (0.35 + 1.05 * k) * [0.8, 0.72, 0.95, 1.1][q])],
            );
            if (q < 2 && hypot(a[0] - b[0], a[1] - b[1]) > 0.03) {
              const nx = b[1] - a[1],
                ny = a[0] - b[0],
                l = hypot(nx, ny) / 0.011;
              front(
                umber,
                [a[0] - nx / l, a[1] - ny / l, 0.05],
                [b[0] - nx / l, b[1] - ny / l, 0.05],
                [b[0] + nx / l, b[1] + ny / l, 0.05],
                [a[0] + nx / l, a[1] + ny / l, 0.05],
              );
            }
          }
        }
      // Central brass stem carries three facing fangs and a small moon.
      tube(
        [
          [0, foot, 0.03],
          [0, y1 - 0.1, 0.03],
        ],
        0.022,
        brass,
        6,
      );
      for (const y of [1.45, 2.05, 2.65])
        for (const s of sides)
          local(s * 0.015, y, 0.035, () => fang(0.33, 0.05, 0.03, brass, cream, 4), 0, 0, -s * 1.02);
      moon(0, 3.3, 0.07, 0.17);
      slab(0, foot + 0.02, 0.14, 2 * w + 0.5, 0.15, 0.32, bronze, straw, 0.03);
      for (let i = -3; i <= 3; i++)
        local(i * 0.17, foot - 0.12, 0.24, () => fang(0.17, 0.05, 0.04, brass, straw, 3), 0, PI);
    });
  }
  function moon(x, y, z, r, roll = 0) {
    const n = 22,
      s = count();
    for (let i = 0; i <= n; i++) {
      const a = lerp(-0.42, PI + 0.42, i / n) + roll,
        w = r * 0.44 * sin((PI * i) / n) ** 0.7;
      for (const [k, d, c] of [
        [r, 0, bronze],
        [r - w * 0.5, r * 0.16, cream],
        [r - w, 0, brass],
      ])
        v(x + k * cos(a), y - k * sin(a), z + d, c);
      if (i)
        for (const j of [0, 1]) {
          const b = s + 3 * i + j;
          quad(b - 3, b - 2, b + 1, b);
        }
    }
  }
  function pier(x, w = 0.42) {
    slab(x, 0.72, wall + 0.2, w + 0.16, 0.74, 0.5, plum, mauve, 0.06);
    slab(x, crest - 0.6, wall + 0.1, w, crest - 1.3, 0.26, aubergine, porphyry, 0.04);
    for (const s of [-1, 0, 1])
      tube(
        [
          [x + s * w * 0.28, 0.78, wall + 0.235],
          [x + s * w * 0.28, crest - 0.95, wall + 0.235],
        ],
        0.046,
        s ? porphyry : mauve,
        6,
      );
    for (const [y, h] of [
      [0.86, 0.1],
      [crest - 0.68, 0.13],
    ])
      slab(x, y, wall + 0.16, w + 0.1, h, 0.36, brass, straw, 0.03);
    local(x, 2.05, wall + 0.28, () => {
      slab(0, -0.25, 0, 0.3, 0.1, 0.1, bronze, gold, 0.02);
      for (const s of sides)
        local(s * 0.13, -0.26, 0.04, () => fang(0.42, 0.05, 0.16, brass, cream, 5), 0, 0, -s * 0.3);
      local(0, -0.02, 0.19, () => lantern(0.92));
    });
    // Painted halo on the wall behind the flame.
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12,
        b = a + tau / 12;
      front(
        brass,
        [x, 2.2, wall + 0.238, mix(porphyry, gold, 0.75)],
        [x + 0.2 * cos(a), 2.2 + 0.5 * sin(a), wall + 0.236, aubergine],
        [x + 0.2 * cos(b), 2.2 + 0.5 * sin(b), wall + 0.236, aubergine],
      );
    }
  }
  for (const s of sides)
    for (const [i, d] of [2.62, 4.5, 6.5, 8.5, 10.5, 12.5, 14.5].entries()) {
      lancet(mid + s * d, i ? 0.5 : 0.46);
      if (i) pier(mid + s * (d - 1 + (i === 1 ? 0.06 : 0)));
      finish("Garnet lancet");
    }
  pier(mid - 15.5);
  pier(mid + 15.5);
  finish("Outer piers");

  // The gate itself. Its jaws stop well above and beside the hero.
  function gateway() {
    const w = 0.74,
      spring = 1.82,
      rise = 0.98;
    local(gate.x, 0, wall, () => {
      // A short throat with the next hall's violet at the far end.
      const d = -2.3;
      let last;
      for (const [q, c] of [
        [0.02, aubergine],
        [-0.5, plum],
        [-1.3, mix(plum, violet, 0.22)],
        [d, mix(plum, violet, 0.55)],
      ]) {
        const pts = [[-w, 0], ...ogive(w, spring, rise, 14), [w, 0]],
          s = count();
        for (const [x, y] of pts) v(x, y, q, c);
        if (last !== undefined)
          for (let i = 1; i < pts.length; i++) quad(last + i - 1, last + i, s + i, s + i - 1);
        last = s;
      }
      const pts = [[-w, 0], ...ogive(w, spring, rise, 14), [w, 0]],
        m = [0, 1.15, d];
      pts.push(pts[0]);
      for (let i = 1; i < pts.length; i++)
        front(
          violet,
          [...m, new T.Color(1.35, 0.8, 1.9)],
          [...pts[i - 1], d, tint(violet, 0.4)],
          [...pts[i], d, tint(violet, 0.4)],
        );
      flat(
        0.001,
        violet,
        [-w, d, tint(violet, 0.7)],
        [w, d, tint(violet, 0.7)],
        [w, -0.9, plum],
        [-w, -0.9, plum],
      );
      for (const s of sides) {
        flat(0.002, plum, [s * w, -1.1], [s * 0.86, 0.8], [s * w, 0.8]);
        for (const z of [-0.45, -1.2]) {
          tube(
            [
              [s * (w - 0.03), 0.02, z],
              [s * (w - 0.03), spring, z],
            ],
            0.05,
            bronze,
            6,
          );
          local(s * (w - 0.1), 1.5, z, () => lantern(0.55, marigold));
        }
      }
      for (const z of [-0.45, -1.2])
        tube(
          ogive(w - 0.03, spring, rise - 0.03, 10).map(([x, y]) => [x, y, z]),
          0.05,
          brass,
          6,
        );
      // Recessed orders: brass, garnet enamel, fluted plum, brass.
      archway(
        w,
        spring,
        rise,
        [
          [0, -0.05, umber],
          [0, 0.1, bronze],
          [0.035, 0.2, straw],
          [0.08, 0.2, brass],
          [0.1, 0.13, umber],
          [0.13, 0.14, wine],
          [0.2, 0.19, ruby],
          [0.27, 0.14, garnet],
          [0.3, 0.13, umber],
          [0.32, 0.27, brass],
          [0.37, 0.31, straw],
          [0.43, 0.28, bronze],
          [0.45, 0.2, soot],
          [0.5, 0.22, plum],
          [0.56, 0.33, porphyry],
          [0.66, 0.33, mauve],
          [0.72, 0.22, plum],
          [0.74, 0.2, soot],
          [0.77, 0.33, bronze],
          [0.82, 0.37, gold],
          [0.88, 0.34, brass],
          [0.92, 0, umber],
        ],
        0,
        26,
      );
      // Upper jaw follows the arc, normal to the opening.
      const outer = ogive(w + 0.06, spring, rise + 0.075, 10);
      for (let i = 1; i < outer.length - 1; i++) {
        const [x, y] = outer[i],
          [a, b] = outer[i - 1],
          [p, q] = outer[i + 1];
        const dir = Math.atan2(q - b, p - a),
          big = i === 10 ? 1.25 : i % 2 ? 0.72 : 1;
        local(x, y, 0.17, () => fang(0.27 * big, 0.072, 0.06, brass, cream, 5), 0, 0, dir + PI);
      }
      for (let i = 0; i < 6; i++)
        for (const s of sides)
          gem(s * (w + 0.2), 0.5 + i * 0.24, 0.18, 0.055, 0.085, i % 2 ? hot : gold, 0.05);
      const jewel = ogive(w + 0.2, spring, rise + 0.25, 7);
      jewel.forEach(([x, y], i) => gem(x, y, 0.18, 0.055, 0.075, i % 2 ? gold : hot, 0.05));
      // Flanking tusks spring from the ground and clasp the keystone lamp.
      for (const s of sides) {
        slab(s * 1.28, 0.3, 0.3, 0.52, 0.32, 0.56, plum, mauve, 0.06);
        slab(s * 1.28, 0.4, 0.3, 0.42, 0.1, 0.46, bronze, straw, 0.03);
        const P = (t) => [
          s * (1.27 + 0.2 * sin(PI * t) - 0.84 * t ** 2.6),
          0.38 + 3.62 * t - 0.35 * t ** 3,
          0.34 + 0.15 * sin(PI * t),
        ];
        tube(
          range(27, (i) => P(i / 26)),
          (t) => 0.17 * (1 - t) ** 0.62 + 0.012,
          (t) => mix(mix(bronze, gold, min(1, t * 1.8)), cream, (t - 0.55) * 2),
          9,
        );
        // The lowest collar carries a cupped lamp. Curl its flame back
        // towards the brass, with a pale inner wick on the near face.
        const [x, y, z] = P(0.12);
        local(x, y, z + 0.32, () => {
          tube(
            [
              [0, 0, -0.24],
              [0, -0.1, -0.14],
              [0, -0.06, 0],
            ],
            0.052,
            bronze,
          );
          turn(
            0,
            0,
            [
              [-0.105, 0.024, bronze],
              [-0.06, 0.09, gold],
              [0, 0.21, plum],
              [0.055, 0.245, brass],
              [0.08, 0.23, straw],
              [0.065, 0, wine],
            ],
            12,
          );
          for (const dir of sides)
            local(0.17 * dir, 0.04, 0.05, () => fang(0.32, 0.068, 0.05, gold, cream, 5), 0, 0, -0.32 * dir);
          tube(
            range(13, (i) => {
              const t = i / 12;
              return [s * (0.095 * sin(t * tau) * t - 0.04 * t), 0.05 + 0.78 * t, 0.03 * sin(t * PI)];
            }),
            (t) => max(0.004, 0.15 * (1 - t) * (0.55 + sin(PI * min(1, t * 1.8)))),
            (t) => mix(0x763ce4, 0xffbcfa, t),
            10,
          );
          tube(
            [
              [0, 0.09, 0.11],
              [0, 0.24, 0.186],
              [0.04 * s, 0.39, 0.18],
              [-0.025 * s, 0.56, 0.125],
            ],
            (t) => max(0.004, 0.092 * (1 - t)),
            (t) => mix(0xffefba, 0xffbbef, t),
            8,
          );
        });
        for (const t of [0.12, 0.3, 0.48])
          tube(
            range(13, (i) => {
              const a = (i * tau) / 12,
                p = P(t),
                r = 0.17 * (1 - t) ** 0.62 + 0.02;
              return [p[0] + r * cos(a), p[1] + 0.02 * s, p[2] + r * sin(a)];
            }),
            0.024,
            (i) => garnet,
            5,
          );
      }
    });
  }
  gateway();
  finish("Fanged gate");

  // Rose window above. The petals are teeth and the heart is Sidney's moon.
  function roseWindow() {
    const y = 4.72,
      r = 0.98;
    local(mid, y, wall + 0.3, () => {
      const disc = (r0, r1, z0, z1, c, e, n = 48) => {
        const s = count();
        for (let i = 0; i <= n; i++) {
          const a = (i * tau) / n,
            k = 1 + 0.2 * sin(a + 0.5);
          v(r0 * cos(a), r0 * sin(a), z0, tint(c, k));
          v(r1 * cos(a), r1 * sin(a), z1, tint(e, k));
          if (i) {
            const b = s + 2 * i;
            quad(b - 1, b + 1, b, b - 2);
          }
        }
      };
      const seams = [
        [1.3, -0.32, soot],
        [1.3, 0.28, plum],
        [1.22, 0.36, porphyry],
        [1.14, 0.34, bronze],
        [1.1, 0.4, straw],
        [1.05, 0.38, brass],
        [1.02, 0.28, umber],
        [r, 0.27, wine],
      ];
      for (let i = 1; i < seams.length; i++)
        disc(seams[i][0], seams[i - 1][0], seams[i][1], seams[i - 1][1], seams[i][2], seams[i - 1][2]);
      for (let i = 0; i < 12; i++) {
        const a = (i * tau) / 12,
          b = a + tau / 24,
          c = b + tau / 24;
        const p = (k, t, z) => [k * r * cos(t), k * r * sin(t), z];
        const g = i % 2 ? hot : glass;
        front(
          g,
          [...p(0.36, a, 0.16), tint(g, 1.1)],
          [...p(0.68, b - 0.11, 0.19), tint(g, 1.25)],
          [...p(1, b, 0.23), tint(g, 0.45)],
          [...p(0.72, a, 0.16), tint(g, 0.5)],
        );
        front(
          g,
          [...p(0.36, c, 0.16), tint(g, 0.9)],
          [...p(0.72, c, 0.16), tint(g, 0.4)],
          [...p(1, b, 0.23), tint(g, 0.35)],
          [...p(0.68, b - 0.11, 0.19), tint(g, 1.1)],
        );
        front(
          ember,
          [...p(0.74, a, 0.17), marigold],
          [...p(1, a - 0.11, 0.2), ember],
          [...p(1, a + 0.11, 0.2), ember],
        );
        tube([p(0.36, a, 0.2), p(0.72, a, 0.22), p(1, b, 0.27)], 0.02, brass, 5);
        tube([p(0.36, a, 0.2), p(0.72, a, 0.22), p(1, a - tau / 24, 0.27)], 0.02, gold, 5);
        local(1.1 * cos(a), 1.1 * sin(a), 0.36, () => fang(0.38, 0.1, 0.08, brass, cream, 5), 0, 0, a - half);
        local(
          1.13 * cos(b),
          1.13 * sin(b),
          0.32,
          () => fang(0.24, 0.075, 0.06, bronze, gold, 5),
          0,
          0,
          b - half,
        );
      }
      disc(0.0, 0.34, 0.2, 0.2, new T.Color(1.9, 0.16, 0.1), garnet, 24);
      disc(0.33, 0.39, 0.3, 0.3, gold, straw, 24);
      disc(0.39, 0.42, 0.3, 0.16, brass, umber, 24);
      moon(0, 0.015, 0.24, 0.26);
    });
  }
  roseWindow();
  finish("Crescent rose window");

  // ---- Newels take the place of the cartridge's two golden rail ends.
  function newel(x, z, s) {
    local(x, 0, z, () => {
      turn(
        0,
        0,
        [
          [-1.4, 0.3, soot],
          [-0.1, 0.52, ink],
          [0.02, 0.52, plum],
          [0.08, 0.47, mauve],
          [0.1, 0.4, brass],
          [0.17, 0.42, straw],
          [0.21, 0.33, umber],
        ],
        8,
        null,
        PI / 8,
      );
      turn(
        0,
        0,
        [
          [0.2, 0.3, porphyry, 0.15],
          [0.36, 0.28, mauve, 0.15],
        ],
        48,
        flute,
      );
      turn(
        0,
        0,
        [
          [0.34, 0.29, bronze],
          [0.4, 0.35, gold],
          [0.45, 0.35, straw],
          [0.48, 0.22, umber],
        ],
        20,
      );
      for (let i = 0; i < 8; i++) {
        const a = (i * tau) / 8;
        local(0.29 * cos(a), 0.43, 0.29 * sin(a), () => fang(0.27, 0.055, 0.09, brass, cream, 4), half - a);
      }
      local(0, 0.7, 0, () => lantern(1.05));
    });
  }
  for (const s of sides) slab(mid + s * 2.02, -0.003, head + 0.3, 1.02, 0.5, 0.66, umber, plum, 0.03);
  for (const s of sides) newel(mid + s * 2, head + 0.6, s);
  finish("Bridge newels");

  // ---- South. The whole three-tile threshold is passable, then the hall
  // drops by a broad stair into the shadow around Sidney's door.
  if (exits.length !== east - west) throw Error("The south threshold has moved");
  slab(mid, 0.022, south + 0.08, east - west, 0.03, 0.46, bronze, straw, 0.012);
  slab(mid, 0.027, south + 0.08, east - west - 0.03, 0.01, 0.4, umber, wine, 0.004);
  for (let i = 0; i < 18; i++) {
    const x = west + ((i + 0.5) * (east - west)) / 18;
    for (const s of sides)
      flat(
        0.032,
        brass,
        [x - 0.08, south + 0.08 + s * 0.195, bronze],
        [x + 0.08, south + 0.08 + s * 0.195, gold],
        [x, south + 0.08 + s * 0.06, straw],
      );
    if (i % 6 === 2) {
      const u = x + (east - west) / 36;
      lozenge(u, 0.033, south + 0.08, 0.15, 0.12, straw, gold, 0.004);
      lozenge(u, 0.036, south + 0.08, 0.11, 0.085, hot, ruby, 0.02);
    }
  }
  for (let i = 0; i < 15; i++) {
    const y = -0.17 * (i + 1),
      z = landing + 0.2 + i * 0.4,
      k = max(0.1, 1 - i * 0.068);
    slab(mid, y, z, 3.9, 0.5, 0.42, tint(plum, k), tint(i % 2 ? porphyry : aubergine, k), 0.03);
    // The runner folds over every nosing, its chevrons unbroken.
    const h = y + 0.014,
      a = z - 0.19,
      b = z + 0.21;
    flat(h - 0.004, tint(wine, k), [mid - 1.03, a], [mid + 1.03, a], [mid + 1.03, b], [mid - 1.03, b]);
    for (const s of sides) {
      const flip = (c, q, ...ps) => flat(h + q, tint(c, k), ...ps.map(([x, w]) => [mid + s * x, w]));
      flip(0xc87c20, 0, [0, a], [0.77, a], [0.77, a + 0.06], [0, a + 0.19]);
      flip(0xeba636, 0, [0, a + 0.19], [0.77, a + 0.06], [0.77, a + 0.22], [0, a + 0.35]);
      flip(0xb0671f, 0, [0, a + 0.35], [0.77, a + 0.22], [0.77, b - 0.035], [0, b - 0.035]);
      flip(umber, 0.002, [0, a + 0.175], [0.77, a + 0.045], [0.77, a + 0.065], [0, a + 0.195]);
      flip(umber, 0.002, [0, a + 0.335], [0.77, a + 0.205], [0.77, a + 0.225], [0, a + 0.355]);
      flip(straw, 0.003, [0, b - 0.035], [0.9, b - 0.035], [0.9, b], [0, b]);
      for (const w of [a + 0.1, a + 0.27]) {
        flip(gold, 0.004, [0.77, w - 0.08], [0.77, w + 0.08], [0.96, w]);
        lozenge(mid + s * 0.99, h + 0.004, w + 0.085, 0.032, 0.045, tint(ruby, k), tint(rose, k), 0.01);
      }
      face(
        brass,
        ...[
          [0, h, b],
          [0, h - 0.15, b + 0.004],
          [0.9, h - 0.15, b + 0.004],
          [0.9, h, b],
        ].map(([x, u, w]) => [mid + s * x, u, w, tint(x ? bronze : brass, k)]),
      );
      slab(mid + s * 2, y + 0.46, z, 0.56, 0.9, 0.415, tint(plum, k), tint(aubergine, k), 0.04);
      slab(mid + s * 2, y + 0.485, z, 0.3, 0.03, 0.4, tint(bronze, k), tint(brass, k), 0.01);
      if (i % 2 === 0)
        local(mid + s * 2, y + 0.47, z, () => fang(0.52, 0.11, 0.14, tint(brass, k), tint(straw, k), 5));
      else lozenge(mid + s * 2, y + 0.488, z, 0.1, 0.13, tint(hot, k), tint(ruby, k), 0.03);
    }
    lozenge(mid, h + 0.006, z, 0.13, 0.15, tint(straw, k), tint(gold, k), 0.002);
    lozenge(mid, h + 0.01, z, 0.095, 0.11, tint(ruby, k), tint(garnet, k), 0.02);
  }
  for (const s of sides) newel(mid + s * 2, landing + 0.06, s);
  finish("South stair • Sidney");
}
