// Rustboro • a lapidary's hall. The marble, inlays and carpets stay at shoe
// level, even where the cartridge draws the north edge of a raised object.
export const name = "Rustboro City Gym";
export const indoor = true;
export const actors = { 1: 4, 2: 3, 3: 3, 4: 8, 5: 2 };

export default function rustboro({ T, root, map, random }) {
  const { PI, sin, cos, hypot, exp, floor, min, max } = Math;
  const tau = 2 * PI;
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const pick = (a) => a[floor(random() * a.length)];
  const sides = [-1, 1];
  const navy = 0x26324a,
    basalt = 0x454860,
    shale = 0x777484;
  const pine = 0x1a4b50,
    jade = 0x31837a,
    sea = 0x78c7aa;
  const brass = 0xb46a32,
    gold = 0xf2ab44,
    pale = 0xffdc87,
    cream = 0xffebbf;
  const wine = 0x712e38,
    clay = 0xb84c38,
    umber = 0x703e39;

  // Emit directly into the packer's five-tile bins. A shared index is used
  // on continuous surfaces, splitting at cuts for crisp mineral facets.
  const bins = new Map(),
    palette = new Map();
  function pigment(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const tint = (c, k) => pigment(c).clone().multiplyScalar(k);
  function bin(x, z) {
    const key = floor((x + 0.5) / 5) + 16 * floor((z + 0.5) / 5);
    if (!bins.has(key)) bins.set(key, { p: [], n: [], c: [], i: [] });
    return bins.get(key);
  }
  function vertex(b, p, n, c) {
    const i = b.p.length / 3;
    b.p.push(...p);
    b.n.push(...n);
    pigment(c).toArray(b.c, b.c.length);
    return i;
  }
  const u = new T.Vector3(),
    v = new T.Vector3();
  function face(points, colors, normals) {
    const [a, d, e] = points,
      b = bin(a[0], a[2]);
    if (!normals) {
      u.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
      v.set(e[0] - a[0], e[1] - a[1], e[2] - a[2]);
      u.cross(v).normalize();
    }
    const n = normals ? null : u.toArray(),
      start = b.p.length / 3;
    for (let i = 0; i < points.length; i++) {
      vertex(b, points[i], normals ? normals[i] : n, Array.isArray(colors) ? colors[i] : colors);
      if (i >= 2) b.i.push(start, start + i - 1, start + i);
    }
  }

  // Profiles are drawn clockwise on the floor. A positive quarter turn
  // about X takes the same carving to the front of a wall or plinth.
  const flat = (x, y, z) => [x, y, z];
  const front = (x, y, z) => [x, -z, y];
  const at =
    (x, y, z, basis = flat) =>
    (a, b, c) => {
      const p = basis(a, b, c);
      return [x + p[0], y + p[1], z + p[2]];
    };
  function cap(loop, h, color, frame = flat) {
    const p = loop.map(([x, z]) => frame(x, h, z));
    const triangles = T.ShapeUtils.triangulateShape(
      loop.map(([x, z]) => new T.Vector2(x, z)),
      [],
    );
    const b = bin(p[0][0], p[0][2]);
    const origin = frame(0, 0, 0);
    const n = new T.Vector3(...frame(0, 1, 0))
      .sub(new T.Vector3(...origin))
      .normalize()
      .toArray();
    const start = b.p.length / 3;
    p.forEach((q, i) => vertex(b, q, n, typeof color === "function" ? color(...loop[i]) : color));
    for (const [a, d, e] of triangles) b.i.push(start + a, start + e, start + d);
  }
  const rect = (x, z, w, d) => [
    [x - w / 2, z - d / 2],
    [x + w / 2, z - d / 2],
    [x + w / 2, z + d / 2],
    [x - w / 2, z + d / 2],
  ];
  // Concentric offsets of an orthogonal outline, including reentrant bends.
  function round(loop, r, steps = 3) {
    const curve = [];
    loop.forEach(([x, z], i) => {
      const [a, b] = loop[(i + loop.length - 1) % loop.length],
        [c, d] = loop[(i + 1) % loop.length];
      const dx = Math.sign(x - a),
        dz = Math.sign(z - b);
      const ex = Math.sign(c - x),
        ez = Math.sign(d - z),
        turn = dx * ez - dz * ex;
      if (!turn) return;
      const cx = x + r * (ex - dx),
        cz = z + r * (ez - dz);
      for (let k = 0; k <= steps; k++) {
        const angle = (k * PI * 0.5) / steps;
        const nx = -dz * cos(angle) - ez * sin(angle),
          nz = dx * cos(angle) + ex * sin(angle);
        curve.push([cx - turn * r * nx, cz - turn * r * nz, nx, nz]);
      }
    });
    return curve;
  }
  function mould(curve, rows, top, frame = flat) {
    let prev, rim;
    for (const [h, inset, color] of rows) {
      rim = curve.map(([x, z, nx, nz]) => [x + nx * inset, z + nz * inset]);
      const curr = rim.map(([x, z]) => frame(x, h, z));
      if (prev)
        curr.forEach((q, i) => {
          const j = (i + 1) % curve.length;
          face([prev[i], q, curr[j], prev[j]], color);
        });
      prev = curr;
    }
    if (top != null) cap(rim, rows.at(-1)[0], top, frame);
  }
  function slab(x, y, z, w, h, d, c, r = 0.06, frame = flat) {
    const bevel = min(r * 0.65, h * 0.38);
    mould(
      round(rect(x, z, w, d), r, 2),
      [
        [y - h / 2, bevel],
        [y - h / 2 + bevel, 0, tint(c, 0.73)],
        [y + h / 2 - bevel, 0, c],
        [y + h / 2, bevel, tint(c, 1.12)],
      ],
      c,
      frame,
    );
  }
  // Turned bronze, stone and enamel. Each row gives the height, radius
  // and colour of the band leading up to it.
  function turn(frame, rows, count = 16, smooth = true) {
    const dirs = range(count, (i) => [cos((tau * i) / count), sin((tau * i) / count)]);
    let prev;
    rows.forEach(([y, r, c], k) => {
      const ring = dirs.map(([x, z]) => frame(r * x, y, r * z));
      if (k) {
        const [h, s] = rows[k - 1],
          l = hypot(y - h, s - r);
        const origin = frame(0, 0, 0);
        const ns =
          smooth &&
          dirs.map(([x, z]) =>
            frame((x * (y - h)) / l, (s - r) / l, (z * (y - h)) / l).map((a, i) => a - origin[i]),
          );
        ring.forEach((q, i) => {
          const j = (i + 1) % count;
          face([prev[i], q, ring[j], prev[j]], c, ns && [ns[i], ns[i], ns[j], ns[j]]);
        });
      }
      prev = ring;
    });
    const [h, r, c] = rows.at(-1);
    cap(
      dirs.map(([x, z]) => [r * x, r * z]),
      h,
      c,
      frame,
    );
  }
  function diamond(frame, x, z, w, d, h, c) {
    cap(
      [
        [x, z - d],
        [x + w, z],
        [x, z + d],
        [x - w, z],
      ],
      h,
      c,
      frame,
    );
  }

  const { width, height } = map,
    last = height - 1;
  const gate = (map.warps[0].x + map.warps[1].x) / 2;
  const stone = (x, z) => z >= 6 && z <= 15 && x >= 0 && x < width && map.solid(x, z);
  const bases = [];
  for (let z = 2; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (map.solid(x, z)) bases.push([x, z]);
    }

  // Travertine. Soft contact shade wraps around the stone corners, so
  // the long, one-tile passages stay legible with or without a shadow map.
  function marble(x, z, c = 0xeac593) {
    let dist = min(z - 1.42, x + 0.56, width - 0.44 - x, height - 0.44 - z);
    for (const [a, b] of bases) {
      const dx = Math.abs(a - x),
        dz = Math.abs(b - z);
      if (dx < 1.9 && dz < 1.9) dist = min(dist, hypot(max(0, dx - 0.43), max(0, dz - 0.43)));
    }
    const grain = sin(3 * z + cos(4 * x) + x * 5) + 0.45 * cos(x * 16 - z * 7);
    const light = max(0, cos(z * 1.74 - x * 0.53 + 0.16 * sin(x * 3 + z))) ** 3;
    const shade = 0.55 * exp(-max(0, dist) * 5.1);
    return tint(c, 0.93 + 0.024 * grain + 0.18 * light).lerp(pigment(0x573b49), shade);
  }
  // Stagger the honed ashlar around the original inlays. The joint is
  // a pair of narrow eased edges sharing a low point, even at T junctions.
  const axis = (a, b, i, n) =>
    i === 0 ? a : i === n ? b : a + 0.018 + ((b - a - 0.036) * (i - 1)) / (n - 2);
  for (let j = -3; j <= 23; j++) {
    const z = 1.88 + j * 0.76,
      north = max(-0.5, z - 0.38),
      south = min(height - 0.5, z + 0.38);
    const phase = -0.7 + 0.5 * (j % 2) + Math.abs(floor(j / 2) % 2);
    for (let i = -1; i <= 6; i++) {
      const west = max(-0.5, phase + i * 2),
        east = min(width - 0.5, phase + i * 2 + 2);
      if (west >= east) continue;
      const b = bin((west + east) / 2, z),
        w = Math.ceil((east - west) * 4) + 2;
      const warmth = 0.5 + 0.5 * cos(j * 4.23 + i * 7.74);
      const c = pigment(0xe6bd92).clone().lerp(pigment(0xf4d6a6), warmth);
      for (let v = 0; v <= 6; v++)
        for (let u = 0; u <= w; u++) {
          const x = axis(west, east, u, w),
            t = axis(north, south, v, 6);
          const edge = !u || u === w || !v || v === 6;
          const vein = t - z + 0.14 * sin(x * 2.8 + j) + 0.055 * cos(x * 5 - j) + 0.08 * (x - west);
          const tone = edge
            ? 0.71
            : 1 + 0.12 * exp(-95 * vein * vein) - 0.066 * exp(-42 * (vein + 0.13) ** 2);
          const k = vertex(b, [x, edge ? -0.009 : 0, t], [0, 1, 0], tint(marble(x, t, c), tone));
          if (u && v) b.i.push(k - w - 2, k - 1, k, k, k - w - 1, k - w - 2);
        }
    }
  }

  // The two colours of cross on the cartridge become broken, interlocking
  // limestone and fired-clay inlays, with flecks of shell in the aggregate.
  for (let j = 0; j < 24; j++)
    for (let i = 0; i < 12; i++) {
      const x = i - 0.2 + 0.5 * (j % 2),
        z = 1.88 + j * 0.76;
      if (x > 10.15 || z > 19.12 || map.solid(Math.round(x), Math.round(z))) continue;
      const c = pick([0xe5b98a, 0xf2d19f, 0xeecb9c, 0xe2b48a]);
      const cross = [];
      for (let q = 0; q < 4; q++) {
        const a = (q * PI) / 2;
        for (const [u, v] of [
          [0.12, -0.12],
          [0.29, -0.105],
          [0.32, 0],
          [0.29, 0.105],
        ]) {
          cross.push([x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)]);
        }
      }
      cap(cross, 0.003, (x, z) => marble(x, z, c).lerp(marble(x, z), 0.42));
      diamond(flat, x, z, 0.06, 0.074, 0.006, marble(x, z, 0xeabe87));
    }
  for (let i = 0; i < 1250; i++) {
    const x = random() * 10.9 - 0.45,
      z = random() * 17.8 + 1.6;
    const r = 0.008 + random() ** 3 * 0.041;
    if (!map.solid(Math.round(x), Math.round(z))) {
      face(
        [
          [x - r, 0.005, z],
          [x + r * 0.5, 0.005, z + r * 0.64],
          [x + r, 0.005, z - r * 0.41],
        ],
        marble(x, z, pick([0xffe5b0, 0xf6d49f, 0xd99d70])),
      );
    }
  }

  // Follow only the exposed sides of the maze. Each component is one
  // continuous coping, including the long inside return at the east end.
  const boundary = new Map(),
    directions = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];
  for (let z = 6; z <= 15; z++)
    for (let x = 0; x < width; x++) {
      if (!stone(x, z)) continue;
      const corners = rect(x, z, 1, 1);
      directions.forEach(([dx, dz], i) => {
        if (!stone(x + dx, z + dz)) boundary.set(String(corners[i]), corners[(i + 1) % 4]);
      });
    }
  const crown = 0.79;
  while (boundary.size) {
    const loop = [];
    let p = boundary.values().next().value;
    while (boundary.has(String(p))) {
      loop.push(p);
      const key = String(p);
      p = boundary.get(key);
      boundary.delete(key);
    }
    const curve = round(loop, 0.258, 4);
    mould(
      curve,
      [
        [-0.025, 0.046],
        [0.075, 0.018, navy],
        [0.16, 0.06, basalt],
        [0.184, 0.073, pine],
        [0.37, 0.086, jade],
        [0.42, 0.084, sea],
        [0.48, 0.066, pine],
        [0.51, 0.045, umber],
        [0.545, 0.025, brass],
        [0.585, 0.014, pale],
        [0.704, 0.014, 0xbc7634],
        [0.754, 0.043, gold],
        [0.78, 0.084, 0xffd576],
        [0.781, 0.116, 0xb97438],
        [crown, 0.14, 0xf8b759],
      ],
      (x, z) => tint(0xd79455, 0.96 + 0.14 * cos(z * 2 + x) + 0.095 * sin(5 * x - 7 * z)),
    );
    // Small brass clasps let the green schist read around both axes.
    for (let i = 0; i < loop.length; i++) {
      const [x, z] = loop[i],
        [a, b] = loop[(i + 1) % loop.length];
      const dx = a - x,
        dz = b - z;
      const side = (s, h, t) => [(x + a) / 2 + dx * s + dz * t, h, (z + b) / 2 + dz * s - dx * t];
      for (const [r, t, c] of [
        [0.115, -0.076, pine],
        [0.083, -0.068, gold],
        [0.047, -0.06, pale],
      ]) {
        face(
          [side(0, 0.303 + r, t), side(r * 0.83, 0.303, t), side(0, 0.303 - r, t), side(-r * 0.83, 0.303, t)],
          c,
        );
      }
    }
  }

  // Fracture planes, a lighter quartz growth at the tip, and a dark root
  // where each crystal sinks into its matrix.
  function crystal(x, y, z, r, h, angle, lean, colors) {
    const [dark, mid, light, tip] = colors;
    const ring = (s, w) =>
      range(6, (i) => {
        const a = angle + (tau * i) / 6;
        return [
          x + r * w * cos(a) + lean * s * cos(angle),
          y + h * s,
          z + r * w * sin(a) + lean * s * sin(angle),
        ];
      });
    const base = ring(-0.08, 0.73),
      belt = ring(0.24, 1),
      shoulder = ring(0.73, 0.91);
    const peak = [x + lean * cos(angle), y + h, z + lean * sin(angle)];
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6,
        k = 0.74 + 0.31 * cos(angle + (tau * i) / 6) + 0.13 * random();
      const edge = tint(light, k);
      face([base[i], belt[i], belt[j], base[j]], [dark, tint(mid, k), tint(mid, k), dark]);
      face([belt[i], shoulder[i], shoulder[j], belt[j]], [tint(mid, k), edge, edge, tint(mid, k)]);
      face([shoulder[i], peak, shoulder[j]], [edge, tip, tint(tip, k)]);
    }
  }
  const quartz = [0x173a4b, 0x238783, 0x7be5c3, 0xe1ffdc];
  const citrine = [0x8d3740, 0xe96228, 0xffbd36, 0xfff1a2];
  function rock(x, y, z, r, h, d, c, finish) {
    const angle = random() * 6;
    const foot = [],
      cut = [],
      top = [];
    for (let i = 0; i < 7; i++) {
      const a = angle + (i * tau) / 7,
        s = 0.85 + 0.22 * random(),
        dx = s * r * cos(a),
        dz = s * d * sin(a);
      foot.push([x + dx * 0.89, y - h * 0.05, z + dz * 0.89]);
      cut.push([x + dx, y + h * (0.37 + 0.31 * random()), z + dz]);
      top.push([x + dx * 0.62 + r * 0.16, y + h * (0.89 + 0.11 * random()), z + dz * 0.57]);
    }
    // Split the two display stones along a tilted bedding plane.
    const specimen = finish === "slice";
    if (specimen) {
      const plane = (a, b, t) => [x + a, y + h * 0.81 - 0.54 * t + b, z + t + 0.54 * b];
      const loop = top.map(([a, , b]) => [(a - x - r * 0.16) * 1.46, (b - z) * 1.37]);
      cap(loop, 0, 0x614456, plane);
      loop.forEach(([a, b], i) => {
        top[i] = plane(a, 0, b);
        cut[i][1] = min(cut[i][1], top[i][1] - 0.043);
      });
      shell(plane, 0.161, x < 5 ? 0.42 : 2.35);
    }
    for (let i = 0; i < 7; i++) {
      const j = (i + 1) % 7,
        k = 0.74 + 0.28 * random();
      if (finish === "buried") continue;
      face([foot[i], cut[i], cut[j], foot[j]], [tint(c, 0.29), tint(c, k), tint(c, k), tint(c, 0.29)]);
      if (finish === "vein" || specimen) {
        // Follow the actual fracture edges so the vein folds around corners.
        const seam = (m, t) => cut[m].map((a, n) => a + (top[m][n] - a) * (t + 0.11 * sin(m * 2 + x)));
        const rows = [
          [cut[i], cut[j]],
          [seam(i, 0.28), seam(j, 0.28)],
          [seam(i, 0.39), seam(j, 0.39)],
          [top[i], top[j]],
        ];
        const hues = [tint(c, k), 0xf3c992, specimen ? 0xbd7a54 : tint(c, 1.32 * k)];
        for (let m = 0; m < 3; m++) face([rows[m][0], ...rows[m + 1], rows[m][1]], hues[m]);
      } else face([cut[i], top[i], top[j], cut[j]], tint(c, k * 1.16));
      if (!specimen) face([top[i], [x + 0.1 * r, y + h * 1.04, z], top[j]], tint(c, 1.15 + k * 0.17));
    }
  }

  // Folded, recurved leaves. One sheet per blade, with a pale midrib.
  function rosette(x, y, z, size, count = 9) {
    const phase = random() * tau;
    for (let i = 0; i < count; i++) {
      const a = phase + i * 2.4,
        dx = cos(a),
        dz = sin(a);
      const age = i / count,
        l = size * (0.68 + random() * 0.34),
        w = l * (0.105 + 0.09 * random());
      const color = pick([0x61a23e, 0x438c4e, 0x8fbd39, 0x37925e]);
      const point = (t, s) => {
        const reach = l * t * (0.28 + age * 0.89);
        return [
          x + reach * dx - s * w * dz,
          y + l * (t * (1 - age * 1.13) + sin(t * PI) * 0.26) - Math.abs(s) * w * 0.47,
          z + reach * dz + s * w * dx,
        ];
      };
      const base = point(0, 0),
        tip = point(1, 0),
        ridge = point(0.51, 0),
        end = point(0.83, 0);
      const paleLeaf = tint(color, 1.32);
      for (const s of sides) {
        const side = point(0.48, s),
          outer = point(0.8, s * 0.57);
        const leaf = s === 1 ? color : tint(color, 0.73);
        const patch = (p, c) => {
          if (s === 1) {
            p.reverse();
            c.reverse();
          }
          face(p, c);
        };
        patch([base, ridge, side], [pine, paleLeaf, leaf]);
        patch([ridge, end, outer, side], [paleLeaf, paleLeaf, leaf, leaf]);
        patch([end, tip, outer], [paleLeaf, 0xb2d54c, leaf]);
      }
    }
  }
  function geode(x, y, z, s, c = quartz) {
    if (y === crown) {
      // Bands of agate where the cut intersects a pocket of crystals.
      // The dark contact at the centre sinks the growth into its bed.
      const size = min(s, x < 1 ? 0.59 : x < 8 ? 0.712 : 1);
      const rings = [0.14, 0.29, 0.369, 0.397, 0.45, 0.511];
      const shades = [pine, 0x865042, 0xc07a3f, 0xe7af5a, 0xbf7335, 0xe29a46];
      const b = bin(x, z),
        first = b.p.length / 3;
      for (let j = 0; j < rings.length; j++)
        for (let i = 0; i < 19; i++) {
          const a = (tau * i) / 19,
            l = size * rings[j] * (1 + 0.11 * sin(3 * a + x) + 0.09 * cos(5 * a - z));
          const k = vertex(b, [x + l * cos(a), y + 0.002, z + l * 0.749 * sin(a)], [0, 1, 0], shades[j]);
          const next = first + j * 19 + ((i + 1) % 19);
          if (j) b.i.push(k - 19, next - 19, next, k - 19, next, k);
        }
    }
    rock(x, y, z, s * 0.31, s * 0.17, s * 0.24, basalt);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4,
        t = i / 5;
      crystal(
        x + s * 0.25 * t * cos(a),
        y + 0.065 * s,
        z + s * 0.18 * t * sin(a),
        s * (0.112 - 0.05 * t),
        s * (0.56 - 0.33 * t),
        a,
        s * (0.075 + 0.23 * t),
        c,
      );
    }
    rosette(x - 0.224 * s, y + 0.03 * s, z + 0.045 * s, s * 0.349, 7);
    rosette(x + 0.17 * s, y + 0.018 * s, z + 0.13 * s, s * 0.271, 6);
  }

  // A sliced ammonite. One turn back gives the inner wall. The ivory
  // septa bow forward between the septal neck and the outer lip.
  function shell(frame, r, offset) {
    const count = r > 0.35 ? 29 : 22,
      arc = 10.85 / count,
      pitch = 0.21,
      inner = exp(-pitch * tau) + 0.023;
    const point = (i, t, h) => {
      const a = offset + i * arc + 0.105 * sin(PI * t),
        w = r * exp(pitch * arc * (i - count));
      const d = w * (inner + t * (1 - inner));
      return frame(d * cos(a), h > 0 ? max(0.003, w * h) : min(-0.002, w * h), d * sin(a));
    };
    for (let i = 0; i < count; i++) {
      const c = i % 3 === 0 ? 0xe6ac64 : 0xf3c884;
      const row = (k) => [
        point(k, 0, -0.009),
        point(k, 0.49, 0.079),
        point(k, 0.88, 0.055),
        point(k, 1, -0.009),
      ];
      const a = row(i),
        b = row(i + 0.23),
        d = row(i + 1);
      const bone = [0xbf7951, cream, 0xffefbe, pale],
        cell = [umber, c, 0xd79152, 0xffdf96];
      for (let k = 0; k < 3; k++) {
        face([a[k], b[k], b[k + 1], a[k + 1]], [bone[k], bone[k], bone[k + 1], bone[k + 1]]);
        face(
          [b[k], d[k], d[k + 1], b[k + 1]],
          [cell[k], tint(cell[k], 0.66), tint(cell[k + 1], 0.74), cell[k + 1]],
        );
      }
      if (i === count - 1)
        for (let k = 0; k < 3; k++) {
          const foot = (t) => point(count, t, -0.018);
          const steps = [0, 0.49, 0.88, 1];
          face([d[k], foot(steps[k]), foot(steps[k + 1]), d[k + 1]], brass);
        }
    }
  }
  const beds = [
    [0, 8.34, 0.29],
    [0, 13.7, 0.23],
    [3.28, 6.46, 0.39],
    [7.73, 6.38, 0.36],
    [9.48, 9.8, 0.42],
    [8.37, 12.53, 0.28],
    [9.56, 14.55, 0.37],
    [4, 9.63, 0.23],
    [2.65, 11, 0.25],
    [6.42, 9.47, 0.33],
    [2.85, 14.13, 0.41],
    [6.39, 15, 0.22],
  ];
  const bedRadius = (r) => r * (r > 0.35 ? 1.42 : 1.12);
  for (const [x, z, r] of beds) {
    const angle = tau * random();
    // Weathered ironstone lenses feather into the sawn sandstone.
    const wide = r > 0.35;
    const radius = bedRadius(r);
    const profile = wide
      ? [
          [0.69, 0x87483e],
          [0.77, 0xb76242],
          [0.81, 0xf5bf77],
          [0.93, 0xbc7949],
          [1, 0xd99450],
        ]
      : [
          [0.73, 0xc57a46],
          [0.82, 0xf7bc67],
          [1, 0xd99450],
        ];
    const segments = wide ? 22 : 15,
      b = bin(x, z);
    const center = vertex(b, [x, crown + 0.005, z], [0, 1, 0], wide ? 0x593844 : 0xa65e3d);
    for (const [d, c] of profile) {
      const first = b.p.length / 3;
      for (let i = 0; i < segments; i++) {
        const a = (tau * i) / segments;
        const l = d * radius * (1 + 0.073 * cos(3 * a + x) + 0.054 * sin(5 * a - z));
        const k = vertex(
          b,
          [x + l * cos(a), crown + (d === 1 ? -0.002 : 0.005), z + l * sin(a)],
          [0, 1, 0],
          c,
        );
        const next = first + ((i + 1) % segments);
        if (first === center + 1) b.i.push(center, next, k);
        else b.i.push(k - segments, next - segments, next, k - segments, next, k);
      }
    }
    shell(at(x, crown + 0.005, z), wide ? r * 1.14 : r * 0.92, angle);
  }
  for (const [x, z, s, c] of [
    [0, 6.46, 0.68],
    [0, 10.7, 0.82, citrine],
    [0, 14.94, 0.69],
    [4.52, 6.55, 0.94, citrine],
    [6.8, 6, 0.83],
    [9.54, 6.92, 1.1],
    [9.37, 11.26, 0.78, citrine],
    [6.35, 12, 0.79],
    [9.76, 13.08, 0.79],
    [3.83, 10.98, 0.78],
    [6.86, 9.96, 0.91, citrine],
    [2.18, 13.14, 0.83],
    [3.85, 15, 0.79, citrine],
    [6.89, 15, 0.72],
  ])
    geode(x, crown, z, s, c);
  for (let z = 6; z <= 15; z++)
    for (let x = 0; x < width; x++) {
      if (!stone(x, z)) continue;
      const u = x + random() * 0.48 - 0.24,
        v = z + random() * 0.48 - 0.24;
      for (let i = 0; i < 6; i++) {
        const a = random() * tau,
          d = random() * 0.24,
          r = 0.024 + 0.054 * random();
        const dx = u + d * cos(a),
          dz = v + d * sin(a);
        if (Math.abs(x - dx) > 0.32 || Math.abs(z - dz) > 0.32) continue;
        // Retain the stone draws even where the saw exposes a clean fossil.
        const buried = beds.some(([a, b, size]) => hypot(dx - a, dz - b) < bedRadius(size) * 1.12 + r);
        if (i < 2)
          rock(
            dx,
            crown,
            dz,
            r,
            0.72 * r,
            0.78 * r,
            pick([0xc77a38, 0xe5aa53, 0x975943]),
            buried ? "buried" : undefined,
          );
        else {
          const c = pick([brass, 0xfccf75, 0xf0a54b]);
          if (!buried) diamond(flat, dx, dz, r * 0.74, r * 0.41, crown + 0.005, c);
        }
      }
    }

  // The sign events are the two globes, read from the tile to the south.
  // Their stepped ledges frame enamel tablets below a turned, split sphere.
  function statue(x, z) {
    // A squat pedestal and slightly forward socket keep the trainer on
    // row 17 visible over the globe from the field camera to the south.
    const frame = at(x, 0, z + 0.059);
    mould(
      round(rect(x, z, 0.89, 0.86), 0.156),
      [
        [0, 0.06],
        [0.04, 0, basalt],
        [0.099, 0, 0x606378],
        [0.138, 0.058, 0xb8a18b],
        [0.169, 0.066, navy],
        [0.192, 0.051, gold],
        [0.215, 0.11, brass],
        [0.574, 0.137, 0x586078],
        [0.612, 0.064, basalt],
        [0.633, 0.041, gold],
        [0.687, 0.026, shale],
        [0.752, 0.073, 0xb9b3a0],
      ],
      0xddd1af,
    );
    for (const s of sides) {
      turn(
        at(x + s * 0.253, 0, z + 0.255),
        [
          [0.195, 0.05],
          [0.239, 0.059, brass],
          [0.542, 0.04, 0xbcb599],
          [0.604, 0.055, pale],
        ],
        8,
        false,
      );
    }
    const tablet = at(x, 0.393, z + 0.319, front);
    slab(0, 0, 0, 0.413, 0.046, 0.293, brass, 0.045, tablet);
    slab(0, 0.023, 0, 0.368, 0.014, 0.244, pine, 0.033, tablet);
    diamond(tablet, 0, -0.038, 0.082, 0.054, 0.034, pale);
    diamond(tablet, 0, -0.038, 0.04, 0.026, 0.037, jade);
    for (const s of sides) diamond(tablet, s * 0.116, -0.038, 0.012, 0.019, 0.034, gold);
    cap(rect(0, 0.05, 0.204, 0.017), 0.035, pale, tablet);

    turn(frame, [
      [0.75, 0.256],
      [0.805, 0.221, brass],
      [0.837, 0.222, pale],
      [0.865, 0.166, navy],
    ]);
    const center = 1.095;
    const ball = at(x, center, z + 0.059);
    turn(
      ball,
      [
        [-0.285, 0.126],
        [-0.238, 0.218, 0xb4ae94],
        [-0.154, 0.286, 0xe2d2ad],
        [-0.043, 0.324, cream],
        [-0.034, 0.334, brass],
        [0.034, 0.334, navy],
        [0.043, 0.324, gold],
        [0.138, 0.298, 0x28636b],
        [0.221, 0.239, 0x458d85],
        [0.284, 0.16, sea],
        [0.318, 0.072, 0xb9ddbb],
        [0.325, 0.025, cream],
      ],
      20,
    );
    turn(
      at(x, center, z + 0.059, front),
      [
        [0.296, 0.121],
        [0.343, 0.117, navy],
        [0.362, 0.089, gold],
        [0.371, 0.064, brass],
        [0.388, 0.051, cream],
      ],
      16,
    );
  }
  for (const { x, z } of map.signs) statue(x, z);

  // The mosaic between the statues shares the centreline of the two exits.
  function seal(x, z) {
    const point = (a, r) => [x + r * cos(a), 0.011, z + r * sin(a)];
    const color = (p, c) => marble(p[0], p[2], c);
    const rings = [0, 0.178, 0.227, 0.311, 0.37, 0.823, 0.886, 0.952, 1.107, 1.146];
    for (let i = 0; i < 48; i++) {
      const a = (tau * i) / 48,
        b = (tau * (i + 1)) / 48;
      const fill = i === 0 || i === 23 || i === 24 || i === 47 ? 0xae7056 : i < 24 ? 0xfadca0 : 0xd89063;
      const hues = [
        0xffe1a7,
        0xe5a665,
        0xb46d50,
        0xffda8d,
        fill,
        0xbb7858,
        0xfbdc9d,
        i % 2 ? 0xd79b69 : 0xf0bf85,
        0xc08256,
      ];
      for (let k = 0; k < hues.length; k++) {
        const r = rings[k],
          l = rings[k + 1];
        const p = [point(a, r), point(b, l), point(a, l)];
        if (r) p.splice(1, 0, point(b, r));
        face(
          p,
          p.map((q) => color(q, hues[k])),
        );
      }
    }
    for (const s of sides)
      for (let i = 0; i < 3; i++) {
        diamond(flat, x + s * (1.275 + i * 0.221), z, 0.094, 0.191 - 0.042 * i, 0.012, 0xc28159);
      }
  }
  seal(gate, 17.19);

  // Both arrows sit on the last playable row, clear of the descent.
  const mat = at(gate, 0, last);
  mould(
    round(rect(0, 0, 1.985, 0.987), 0.11),
    [
      [0.001, 0],
      [0.015, 0.014, wine],
      [0.021, 0.047, clay],
    ],
    0xda4931,
    mat,
  );
  for (const [w, d, y, c] of [
    [1.837, 0.816, 0.024, pale],
    [1.783, 0.756, 0.027, 0xd9462b],
  ]) {
    cap(rect(0, 0, w, d), y, c, mat);
  }
  for (const s of sides) {
    for (let i = 0; i < 5; i++) diamond(mat, 0.782 * s, 0.132 * (i - 2), 0.048, 0.06, 0.031, gold);
    const x = 0.467 * s;
    cap(
      [
        [x - 0.214, -0.129],
        [x, 0.011],
        [x + 0.214, -0.129],
        [x + 0.214, -0.019],
        [x, 0.161],
        [x - 0.214, -0.019],
      ],
      0.031,
      cream,
      mat,
    );
  }

  // Roxanne's court. The two stone cheeks occupy (3,2..3) and (7,2..3).
  // The centre of the dais is flush so all three approaches still work.
  mould(
    round(rect(5, 2.46, 4.96, 2.07), 0.36, 5),
    [
      [0.001, 0],
      [0.017, 0.032, brass],
      [0.021, 0.074, pale],
      [0.024, 0.103, shale],
    ],
    (x, z) => tint(0xffe8bb, 0.91 + 0.075 * cos(x * 4 - z * 3)),
  );
  // A fan of bookmatched marble leads from the aisle to the leader.
  // Keep the middle three approaches flush with the court.
  const fanPoint = (a, d) => [5 + 0.86 * d * cos(a), 2.62 + 0.76 * d * sin(a)];
  for (let i = 0; i < 13; i++) {
    const left = (PI * i) / 13,
      right = (PI * (i + 1)) / 13;
    const wedge = (r, R, pad, h, c) =>
      cap(
        [
          fanPoint(left + pad, r),
          fanPoint(left + pad, R),
          fanPoint(right - pad, R),
          fanPoint(right - pad, r),
        ],
        h,
        c,
      );
    wedge(0.08, 0.96, 0, 0.027, 0xce905e);
    wedge(0.1, 0.89, 0.006, 0.03, i % 2 ? 0xfce1a7 : 0xf5ca8b);
    wedge(0.91, 0.955, 0.003, 0.03, pale);
  }
  for (const [w, d, h, c] of [
    [2.16, 1.1, 0.027, gold],
    [2.07, 1.02, 0.03, cream],
    [1.94, 0.91, 0.033, 0xbd5335],
  ]) {
    mould(round(rect(5, 2.055, w, d), 0.22, 5), [[h, 0]], c);
  }
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const x = 5 + s * (i === 1 ? 0.925 : 1.17),
        z = 2.65 + i * 0.286;
      const star = range(10, (k) => {
        const a = (k * PI) / 5 - PI / 2,
          r = k % 2 ? 0.069 : 0.141;
        return [x + r * cos(a), z + r * sin(a)];
      });
      cap(star, 0.032, i === 2 ? clay : brass);
    }
    const x = 5 + s * 2;
    mould(
      round(rect(x, 2.506, 0.975, 1.948), 0.282, 3),
      [
        [0.013, 0.024],
        [0.077, 0, navy],
        [0.114, 0.006, basalt],
        [0.148, 0.041, shale],
        [0.166, 0.064, pale],
        [0.196, 0.091, brass],
        [0.264, 0.113, pine],
        [0.323, 0.099, jade],
        [0.351, 0.071, sea],
        [0.37, 0.036, brass],
        [0.404, 0.009, gold],
        [0.45, 0.009, 0xc98955],
        [0.482, 0.043, 0xffdc99],
        [0.493, 0.079, cream],
        [0.493, 0.103, brass],
      ],
      0xd89665,
    );
    const clasp = at(x, 0.26, 3.37, front);
    turn(
      clasp,
      [
        [-0.037, 0.111],
        [0.038, 0.118, brass],
        [0.058, 0.095, pale],
        [0.061, 0.077, pine],
        [0.083, 0.049, sea],
      ],
      8,
      false,
    );
    rock(x + 0.042 * s, 0.49, 2.24, 0.421, 0.49, 0.68, 0x706679, "vein");
    rock(x - 0.147 * s, 0.49, 2.958, 0.275, 0.294, 0.313, 0x92564a, "slice");
    geode(x, 0.823, 2.238, 1.31);
    rosette(x + 0.156 * s, 0.51, 2.92, 0.33);
  }

  // Sandstone piers with a coved capital and bronze collars.
  function pier(x, z, h, r) {
    turn(
      at(x, 0, z),
      [
        [-0.03, r],
        [0.16, r, navy],
        [0.27, r * 0.81, shale],
        [0.32, r * 0.87, pale],
        [0.43, r * 0.69, brass],
        [0.52, r * 0.64, 0xeab781],
        [h - 0.59, r * 0.55, 0xe79566],
        [h - 0.51, r * 0.62, 0xffc580],
        [h - 0.45, r * 0.62, pine],
        [h - 0.4, r * 0.73, gold],
        [h - 0.19, r * 0.85, umber],
        [h - 0.13, r, pale],
        [h, r, clay],
      ],
      12,
      false,
    );
  }

  // A segmented arch of alternating voussoirs. Local negative Z is up
  // on the elevation, so the same stonework can wrap around the side bays.
  function arch(frame, r, w, depth, count) {
    const edge = (t, h, d) => frame(h * cos(t), d, -h * sin(t));
    for (let i = 0; i < count; i++) {
      const a = (PI * i) / count + 0.004,
        b = (PI * (i + 1)) / count - 0.004;
      const key = i === (count - 1) / 2;
      const front = depth + (key ? 0.076 : 0);
      const c = key ? gold : i % 2 ? 0xda8358 : 0xe89863;
      const inner = r - (key ? 0.08 : 0),
        outer = r + w + (key ? 0.079 : 0);
      const rows = [
        [inner, 0],
        [inner, front - 0.035, umber],
        [inner + 0.036, front, pale],
        [outer - 0.036, front, c],
        [outer, front - 0.038, brass],
        [outer, 0, clay],
      ];
      for (let j = 1; j < rows.length; j++) {
        const [l, d] = rows[j - 1],
          [m, e, color] = rows[j];
        face([edge(a, l, d), edge(a, m, e), edge(b, m, e), edge(b, l, d)], color);
      }
      for (const t of [a, b]) {
        const p = [
          edge(t, inner, 0),
          edge(t, outer, 0),
          edge(t, outer, front - 0.038),
          edge(t, inner, front - 0.035),
        ];
        face(t === a ? p : p.reverse(), umber);
      }
    }
  }

  // Clerestory glass, graduating from sun-warmed ivory to lagoon blue.
  function windowBay(frame, r) {
    const bottom = -1.04 * r;
    const glass = (h) =>
      pigment(0xffdf88)
        .clone()
        .lerp(pigment(0x6acdc4), max(0, (h / r + 0.16) * 0.91));
    const point = (x, h, d) => frame(x, d, -h);
    for (let i = 0; i < 16; i++) {
      const x = -r * cos((i * PI) / 16),
        a = -r * cos(((i + 1) * PI) / 16);
      const h = r * sin((i * PI) / 16),
        k = r * sin(((i + 1) * PI) / 16);
      face(
        [point(x, bottom, 0.024), point(a, bottom, 0.024), point(a, k, 0.024), point(x, h, 0.024)],
        [0xf49955, 0xf49955, glass(k), glass(h)],
      );
    }
    // Two overlapping silhouettes of the Rusturf foothills in the glass.
    for (let j = 0; j < 2; j++) {
      const line = j
        ? [-0.31, -0.12, -0.41, -0.19, -0.46, -0.28, -0.07, -0.24, -0.39]
        : [0, 0.15, -0.11, 0.28, 0.51, 0.19, 0.03, 0.16, 0];
      const d = 0.042 + j * 0.018,
        c = j ? 0x369585 : 0x8fd3af;
      for (let i = 0; i < 8; i++) {
        const x = r * (i * 0.25 - 1),
          a = x + r * 0.25;
        face(
          [point(x, bottom, d), point(a, bottom, d), point(a, line[i + 1] * r, d), point(x, line[i] * r, d)],
          [pine, pine, c, c],
        );
      }
    }
    for (const s of sides) {
      slab(s * (r + 0.067), 0.081, -bottom / 2, 0.15, 0.162, -bottom + 0.06, brass, 0.051, frame);
      slab(s * r * 0.42, 0.083, 0.058 * r, 0.048, 0.046, 1.968 * r, pine, 0.019, frame);
    }
    slab(0, 0.1, 0, 2 * r, 0.062, 0.061, pine, 0.025, frame);
    slab(0, 0.135, -bottom, 2 * r + 0.42, 0.31, 0.164, 0xffc789, 0.067, frame);
    arch(frame, r, 0.19, 0.186, 11);
    diamond(frame, 0, 0, 0.162, 0.234, 0.142, brass);
    diamond(frame, 0, 0, 0.109, 0.164, 0.146, pale);
  }

  // The gym's interlocking stone badge, cut in relief over a sun wheel.
  function crest() {
    const frame = at(5, 2.38, 1.143, front);
    turn(
      frame,
      [
        [0, 1.409],
        [0.106, 1.432, umber],
        [0.165, 1.379, gold],
        [0.17, 1.316, pale],
        [0.162, 1.255, brass],
        [0.201, 1.214, pine],
        [0.21, 1.161, gold],
        [0.212, 1.126, 0x1a555b],
      ],
      48,
    );
    for (let i = 0; i < 32; i++) {
      const a = (tau * i) / 32,
        dx = cos(a),
        dz = sin(a);
      const ray = (r, w) => frame(dx * r - dz * w, 0.222, dz * r + dx * w);
      face(
        [ray(0.68, 0), ray(0.891, 0.067), ray(i % 2 ? 0.981 : 1.089, 0), ray(0.891, -0.067)],
        i % 2 ? jade : 0x83bd95,
      );
    }
    turn(
      frame,
      [
        [0.218, 0.831],
        [0.254, 0.798, brass],
        [0.26, 0.766, pale],
        [0.266, 0.733, navy],
      ],
      40,
    );
    for (const s of sides) {
      const edge = [
        [-0.1, -0.56],
        [0.125, -0.794],
        [0.719, -0.201],
        [0.13, 0.391],
        [-0.096, 0.169],
        [0.274, -0.201],
      ];
      const outer = edge.map(([x, z]) => frame(s * x, 0.31, s * z));
      const inner = edge.map(([x, z], i) =>
        frame(
          s * (x + [0.092, 0, -0.116, 0, 0.092, -0.115][i]),
          0.407,
          s * (z + [0, 0.116, 0, -0.116, 0, 0][i]),
        ),
      );
      cap(
        edge.map(([x, z]) => [x * s, z * s]),
        0.308,
        brass,
        frame,
      );
      for (let i = 0; i < 6; i++) {
        const j = (i + 1) % 6;
        face([outer[i], inner[i], inner[j], outer[j]], [0xffc551, pale, cream, 0xeb9636, brass, 0xffcb63][i]);
      }
      // Fill between the two beveled arms.
      for (const ids of [
        [0, 5, 2, 1],
        [2, 5, 4, 3],
      ])
        face(
          ids.map((i) => inner[i]),
          gold,
        );
    }
  }

  slab(5, 1.89, 0.338, 11.16, 3.81, 1.605, 0xbe5a44, 0.14);
  slab(5, 0.383, 1.161, 10.97, 0.76, 0.222, 0x794448, 0.078);
  slab(5, 0.772, 1.192, 10.97, 0.112, 0.25, 0xe69660, 0.046);
  slab(5, 3.713, 0.49, 11.41, 0.224, 1.8, umber, 0.1);
  slab(5, 3.83, 0.49, 11.51, 0.117, 1.83, pale, 0.05);
  slab(5, 3.949, 0.49, 11.48, 0.18, 1.85, clay, 0.077);
  for (const s of sides) {
    windowBay(at(5 + 3.32 * s, 1.936, 1.146, front), 1.011);
    pier(5 + 1.762 * s, 1.17, 3.746, 0.32);
    slab(5 + s * 5, 0.931, 1.807, 0.954, 1.91, 1.312, 0xb56149, 0.146);
    pier(5 + s * 5, 1.851, 3.892, 0.457);
    rosette(5 + 4.887 * s, 1.846, 2.033, 0.478, 14);
  }
  crest();

  // Overlapping barrel tiles on the cut roof. The ochre noses are visible
  // high above the player even from the steepest camera angle.
  for (let i = 0; i < 31; i++) {
    const x = 5 + (i - 15) * 0.366;
    const c = pick([clay, 0xc75739, 0xcd5437, 0xc85134]);
    for (let j = 0; j < 3; j++) {
      const z = 1.47 - j * 0.61;
      const tile = (k, t) => {
        const a = (k * PI) / 7;
        return [
          x + (0.184 - 0.021 * t) * cos(a),
          4.03 + j * 0.108 + 0.159 * sin(a) + 0.059 * t,
          z - 0.674 * t,
        ];
      };
      for (let k = 0; k < 7; k++) {
        const a = tile(k, 0),
          b = tile(k + 1, 0),
          d = tile(k, 1),
          e = tile(k + 1, 1);
        face([a, d, e, b], [tint(c, 1.2), c, c, tint(c, 1.2)]);
        face([a, b, [x, 4.004 + j * 0.108, z]], j ? umber : 0xe6784a);
      }
    }
    if (i % 2 === 0) slab(x, 3.575, 1.232, 0.261, 0.22, 0.318, 0xce7042, 0.058);
  }
  turn(
    at(5, 4.308, 0.403),
    [
      [0, 0.56],
      [0.105, 0.526, umber],
      [0.14, 0.46, gold],
      [0.234, 0.383, pine],
      [0.256, 0.33, pale],
    ],
    8,
    false,
  );
  geode(5, 4.549, 0.403, 1.15, citrine);

  // Cupped flowers tucked into creeping vines. Leaves are folded down
  // the centre to pick up the side light even in front of a dark recess.
  function blossom(x, y, z, r) {
    const c = pick([0xf76f48, 0xffb63a, 0xffe3a5]);
    for (let i = 0; i < 5; i++) {
      const a = (tau * i) / 5;
      const p = (u, v, h) => [
        x + r * (u * cos(a) - v * sin(a)),
        y + r * (h - v * cos(a) - u * sin(a)) * 0.7,
        z + r * (h + v * cos(a) + u * sin(a)) * 0.7,
      ];
      face([p(0, 0, 0), p(0.7, 0.43, 0.21), p(1, 0, 0.46), p(0.7, -0.43, 0.21)], [brass, c, cream, c]);
    }
    rock(x, y + 0.21 * r, z + 0.19 * r, 0.33 * r, 0.39 * r, 0.34 * r, gold);
  }
  function ivy(x, y, z, length) {
    const phase = tau * random();
    const stem = (i) => [x + 0.056 * sin(phase + i * 0.63), y - i * 0.104, z + 0.022 * cos(i * 0.91)];
    for (let i = 0; i < length; i++) {
      const [a, b, d] = stem(i),
        [e, f, g] = stem(i + 1);
      face(
        [
          [a - 0.011, b, d],
          [e - 0.011, f, g],
          [e + 0.011, f, g],
          [a + 0.011, b, d],
        ],
        pine,
      );
      const s = i % 2 ? 1 : -1,
        r = (1 - i * 0.049) * (0.133 + random() * 0.072);
      const c = pick([0x418738, 0x83b537, 0x25855b, 0x529940]);
      const base = [a, b, d],
        end = [a + s * r, b - r * 0.97, d + r * 0.35],
        ridge = [a + s * r * 0.68, b - r * 0.43, d + r * 0.42];
      const l = [a + s * r * 0.86, b + r * 0.081, d + r * 0.22],
        m = [a + s * r * 0.12, b - r * 0.86, d + r * 0.14];
      face(
        s === 1 ? [ridge, end, l, base] : [ridge, base, l, end],
        s === 1 ? [c, 0xa6ce4b, c, pine] : [c, pine, c, 0xa6ce4b],
      );
      face(s === 1 ? [base, m, end, ridge] : [base, ridge, end, m], tint(c, 0.69));
      if (random() < 0.13) blossom(a + 0.046 * s, b - 0.043, d + 0.093, 0.069);
    }
  }
  for (const s of sides) {
    const x = 5 + s * 5;
    // Corner pedestals occupy the two blocked end tiles on row two.
    slab(x, 0.23, 1.996, 0.996, 0.354, 0.986, basalt, 0.119);
    slab(x, 0.435, 1.98, 0.992, 0.107, 0.976, brass, 0.046);
    slab(x, 1.744, 1.872, 0.998, 0.167, 1.216, 0xf0a564, 0.076);
    const tablet = at(x, 1.065, 2.471, front);
    diamond(tablet, 0, 0, 0.342, 0.51, 0.008, brass);
    diamond(tablet, 0, 0, 0.272, 0.409, 0.014, pine);
    diamond(tablet, 0, 0, 0.164, 0.26, 0.023, gold);
    rosette(x, 1.862, 2.234, 0.44, 12);
    ivy(x + s * 0.264, 1.908, 2.5, 7);
    for (const dx of [0.04, 0.32, 0.59]) {
      const a = 5 + s * (5.05 - dx);
      rosette(a, 4.036, 1.252, 0.445, 10);
      ivy(a, 3.846, 1.51, 6 + floor(random() * 6));
    }
    for (const dx of [1.596, 1.93]) {
      rosette(5 + dx * s, 4.028, 1.258, 0.318);
      ivy(5 + dx * s, 3.765, 1.47, 5);
    }
  }

  function lamp(x, y, z, r) {
    const lampFrame = (a, h, b) => [x + r * a, y + r * h, z + r * b];
    turn(
      lampFrame,
      [
        [-0.04, 0.74],
        [0.04, 0.76, brass],
        [0.17, 0.58, pale],
        [0.26, 0.6, pine],
        [0.38, 0.42, brass],
        [0.53, 0.53, 0xffb039],
        [0.91, 0.64, 0xffde69],
        [1.29, 0.51, 0xfff8b2],
        [1.34, 0.76, brass],
        [1.45, 0.78, gold],
        [1.53, 0.78, pine],
        [1.78, 0.448, jade],
        [1.845, 0.232, sea],
        [1.92, 0.206, brass],
        [2.04, 0.122, gold],
        [2.131, 0.04, pale],
      ],
      8,
      false,
    );
    for (let i = 0; i < 4; i++) {
      const a = (PI * (i + 0.5)) / 2;
      const rib = (h, d, w) => lampFrame(d * cos(a) - w * sin(a), h, d * sin(a) + w * cos(a));
      for (const [h, d, k, e] of [
        [0.378, 0.42, 0.91, 0.65],
        [0.91, 0.65, 1.339, 0.527],
      ]) {
        face([rib(h, d, -0.046), rib(k, e, -0.046), rib(k, e, 0.046), rib(h, d, 0.046)], umber);
      }
    }
  }

  // Shallow side galleries. Keeping the lanterns outboard and the
  // parapet low lets the light reach all the way across the narrow maze.
  for (const s of sides) {
    const x = 5 + s * 6.014;
    lamp(5 + 5 * s, 3.885, 1.851, 0.377);
    mould(
      round(rect(x, 10, 0.997, 19.18), 0.22),
      [
        [-0.56, 0.15],
        [-0.28, 0.096, navy],
        [-0.196, 0.034, shale],
        [0.124, 0.02, basalt],
        [0.21, 0.078, pine],
        [0.313, 0.118, jade],
        [0.394, 0.146, sea],
        [0.51, 0.147, clay],
        [0.623, 0.061, 0xc4734e],
        [0.665, 0.02, brass],
        [0.736, 0.02, 0xf2ba74],
        [0.796, 0.082, pale],
      ],
      umber,
    );
    for (const a of sides) {
      slab(x + a * 0.381, 0.806, 10.19, 0.162, 0.232, 18.73, 0xdc8450, 0.066);
    }
    for (let i = 0; i <= 5; i++) {
      const z = 1.66 + i * 3.476,
        h = i === 0 ? 2.92 : i % 2 ? 1.61 : 1.29;
      pier(x, z, h, 0.481);
      if (i % 2 || i === 0) lamp(x, h - 0.01, z, 0.362);
      else geode(x, h, z, 1.13, citrine);
      if (i === 5) break;
      for (let j = 0; j < 9; j++) {
        const a = x + 0.32 * (random() - 0.5),
          b = z + 0.51 + j * 0.306;
        const r = 0.28 + random() * 0.32;
        rock(a, 0.783, b, r * 0.61, r * 0.47, r * 0.53, pick([basalt, pine, 0x577361]));
        rosette(a, 0.839, b, r, 8);
        if (random() < 0.58) {
          const u = a - 0.109 * s,
            v = b + 0.094;
          for (let k = 0; k < 3; k++) {
            const t = k * 2.4;
            blossom(
              u + 0.087 * cos(t),
              0.954 + r * 0.33 + random() * 0.06,
              v + 0.105 * sin(t),
              0.07 + 0.033 * random(),
            );
          }
        }
      }
    }
  }

  // Four sandstone treads from the double warp down to the fan landing.
  const sill = last + 0.5,
    run = 0.32,
    drop = 0.138,
    foot = sill + 4 * run,
    level = -4 * drop;
  for (let i = 0; i < 4; i++) {
    const depth = run + 0.018,
      z = sill + i * run + depth / 2,
      y = -i * drop;
    mould(
      round(rect(gate, z, 2.035, depth), 0.045, 2),
      [
        [y - drop - 0.026, 0.018],
        [y - 0.063, 0.018, 0x994943],
        [y - 0.057, 0, brass],
        [y - 0.025, 0, 0xce774c],
        [y - 0.005, 0.022, 0xffcb78],
      ],
      (x, b) => tint(0xd98b54, 0.81 + (b - z) * 0.67),
    );
    cap(rect(gate, z + 0.082, 1.985, 0.04), y, gold);
    for (const s of sides) diamond(flat, gate + s * 0.855, z - 0.037, 0.044, 0.057, y, pale);
  }

  // Lower courses of the cutaway, mitred around the stair opening.
  for (const s of sides) {
    const a = s === 1 ? gate + 1 : -1.45,
      b = s === 1 ? 11.45 : gate - 1;
    const x = (a + b) / 2;
    mould(
      round(rect(x, 19.69, b - a, 0.434), 0.147),
      [
        [-0.713, 0.07],
        [-0.517, 0.012, navy],
        [-0.423, 0.045, basalt],
        [-0.381, 0.038, brass],
        [-0.15, 0.043, pine],
        [-0.083, 0.017, sea],
        [0.099, 0.017, clay],
        [0.163, 0.075, 0xffad61],
      ],
      0xc47645,
    );
    const post = gate + 1.185 * s,
      head = sill + 0.177;
    const rail = (x, y, z) => [x, y < 0 ? y : y - 0.38 * (z - head), z];
    mould(
      round(rect(post, (sill + foot) / 2, 0.366, foot - sill), 0.083, 2),
      [
        [-0.81, 0.018],
        [0.094, 0.018, 0x96574d],
        [0.129, 0.018, pine],
        [0.163, 0, brass],
        [0.209, 0, 0xe59a55],
        [0.255, 0.035, pale],
      ],
      0xf3b464,
      rail,
    );
    cap(rect(post, sill + 0.674, 0.117, 0.728), 0.26, brass, rail);
    cap(rect(post, sill + 0.674, 0.075, 0.681), 0.265, jade, rail);
    turn(
      at(post, 0, head),
      [
        [0.255, 0.149],
        [0.287, 0.152, pine],
        [0.333, 0.113, gold],
        [0.389, 0.068, pale],
      ],
      8,
      false,
    );
    turn(
      at(post, level, foot),
      [
        [-0.28, 0.224],
        [0.082, 0.224, basalt],
        [0.122, 0.186, brass],
        [0.39, 0.172, jade],
        [0.413, 0.21, pale],
        [0.464, 0.21, brass],
        [0.497, 0.173, gold],
      ],
      8,
      false,
    );
    lamp(post, level + 0.497, foot, 0.177);
  }
  slab(5, -0.396, 9.49, 11.36, 0.734, 20.022, navy, 0.166);
  slab(5, -0.73, 9.83, 13.056, 0.194, 20.708, 0x1e2738, 0.094);

  // The arena extracts the north gallery with its own random stream.
  // Only the field has south-facing warps and a planted forecourt.
  if (map.warps.some((w) => w.z === last)) {
    const fan = (angle, r, y) => [gate + r * cos(angle), level + y, foot - 0.035 + 0.87 * r * sin(angle)];
    // Sunburst picks up the rays of the crest above the leader's court.
    // The joints between the stone wedges show the darker mortar bed.
    const profile = [
      [0, -0.012],
      [0.254, -0.012, 0xf7b964],
      [0.58, -0.012, 0xa4563e],
      [0.625, -0.012, gold],
      [1.24, -0.012, umber],
      [1.285, -0.012, 0xb5704a],
      [1.925, -0.012, umber],
      [1.98, -0.012, pale],
      [2.28, -0.012, pine],
      [2.338, -0.012, gold],
      [2.45, -0.012, 0xc67f54],
      [2.51, -0.063, 0xf6b567],
      [2.51, -0.131, brass],
      [2.465, -0.172, jade],
      [2.465, -0.33, basalt],
    ];
    for (let i = 0; i < 36; i++) {
      const a = (i * PI) / 36,
        b = ((i + 1) * PI) / 36;
      for (let j = 1; j < profile.length; j++) {
        const [r, y] = profile[j - 1],
          [R, h, c] = profile[j];
        const p = [fan(a, r, y), fan(b, R, h), fan(a, R, h)];
        if (r) p.splice(1, 0, fan(b, r, y));
        face(p, c);
      }
      if (i % 4 === 2) {
        face([fan(a - 0.155, 0.252, 0), fan(a + 0.155, 0.252, 0), fan(a, 0.527, 0)], [gold, pale, gold]);
      }
      if (i % 2) {
        face(
          [fan(a, 2.036, 0), fan(a + 0.048, 2.13, 0), fan(a, 2.224, 0), fan(a - 0.048, 2.13, 0)],
          [pale, gold, pale, brass],
        );
      }
    }
    for (const [r, R, n] of [
      [0.625, 1.24, 9],
      [1.285, 1.925, 15],
    ]) {
      for (let i = 0; i < n; i++) {
        const a = (i * PI) / n + 0.008,
          b = ((i + 1) * PI) / n - 0.008;
        const c = pick([0xe2ab7c, 0xe9b67d, 0xdca276, 0xdfae89]);
        const shade = (t) => tint(c, 0.86 + 0.14 * sin(t));
        for (let j = 0; j < 3; j++) {
          const u = a + ((b - a) * j) / 3,
            v = a + ((b - a) * (j + 1)) / 3;
          const l = shade(u),
            h = shade(v);
          face(
            [fan(u, r + 0.012, 0), fan(v, r + 0.012, 0), fan(v, R - 0.007, 0), fan(u, R - 0.007, 0)],
            [tint(l, 0.82), tint(h, 0.82), h, l],
          );
        }
      }
    }
    for (const s of sides) {
      const edge = s === 1 ? 11.48 : -1.48,
        inside = gate + 1.374 * s;
      const z = foot - 0.44,
        x = (inside + edge) / 2,
        w = Math.abs(edge - inside);
      mould(
        round(rect(x, z, w, 1.012), 0.318, 4),
        [
          [-0.87, 0.054],
          [-0.682, 0, basalt],
          [-0.61, 0.06, brass],
          [-0.403, 0.086, pine],
          [-0.326, 0.054, jade],
          [-0.282, 0, sea],
          [-0.211, 0, clay],
          [-0.173, 0.047, 0xfab571],
          [-0.173, 0.121, 0xd27f51],
          [-0.257, 0.153, umber],
        ],
        0x3e5150,
      );
      const count = Math.round(w / 0.48);
      for (let i = 0; i < count; i++) {
        const a = inside + s * (0.366 + ((w - 0.732) * i) / (count - 1)),
          b = z + 0.23 * (random() - 0.5);
        const size = 0.44 + random() * 0.217;
        rock(a, -0.255, b, 0.68 * size, 0.38 * size, 0.48 * size, pick([basalt, pine, 0x517367]));
        if (i === 1 || i === count - 2)
          geode(a, -0.088, b, i === 1 ? 1.04 : 0.91, i === 1 ? quartz : citrine);
        else {
          rosette(a, -0.158, b, size, 8);
          if (i % 3 === 0)
            for (let j = 0; j < 3; j++) {
              const t = 2.4 * j + s;
              blossom(
                a + 0.125 * cos(t),
                -0.046 + size * 0.33 - 0.046 * j,
                b + 0.11 + 0.125 * sin(t),
                0.128 - 0.018 * j,
              );
            }
          if (i % 4 === 2) {
            rosette(a, -0.176, z + 0.337, 0.318, 6);
            ivy(a, -0.12, z + 0.519, 5);
          }
        }
      }
    }
  }

  // An agate bed under the cutaway. Follow the corner radii around the
  // galleries so the striations continue out of frame on either aspect.
  const surround = { p: [], n: [], c: [], i: [] };
  bins.set("surround", surround);
  const rim = round(rect(5, 10, 12, 20), 0.6, 8);
  const outline = [];
  rim.forEach(([x, z, nx, nz], i) => {
    const [a, b] = rim[(i + 1) % rim.length];
    // Only the long south edge needs fine sampling around the landing.
    const pitch = z === height ? 0.32 : z === 0 ? 12 : 0.79;
    const steps = Math.ceil(hypot(a - x, b - z) / pitch);
    for (let j = 0; j < steps; j++)
      outline.push([x + ((a - x) * j) / steps, z + ((b - z) * j) / steps, nx, nz]);
  });
  const size = outline.length;
  vertex(surround, [5, -0.856, 10], [0, 1, 0], navy);
  for (const [d, c] of [
    [0, 0x192d42],
    [0.89, 0x304c62],
    [1.49, 0x386373],
    [1.58, 0x487f88],
    [1.64, 0x356679],
    [1.94, 0x3b7380],
    [2.51, 0x528b88],
    [2.64, 0x508685],
    [2.7, 0x679d91],
    [2.76, 0x386f75],
    [2.94, 0x366c78],
    [3.25, 0x427f83],
    [4.38, 0x44757b],
    [4.57, 0x4e8888],
    [4.71, 0x3a6d76],
    [6.39, 0x33566c],
    [6.54, 0x396777],
    [6.7, 0x305869],
    [10, 0x244256],
    [23, 0x234355],
  ]) {
    const start = surround.p.length / 3;
    const base = pigment(0x101724)
      .clone()
      .lerp(pigment(0x254049), 1 - exp(-d * 0.34));
    for (let i = 0; i < size; i++) {
      const [x, z, nx, nz] = outline[i];
      const wave = 0.24 * sin(0.97 * x + 0.84 * z + 0.53 * d) + 0.112 * cos(1.6 * z + 2.1 * x - d);
      const bulge = z === height ? 1.91 * exp(-0.123 * (x - gate) ** 2) : 0;
      const r = d + (wave + bulge) * min(1, d);
      const color = base.clone().lerp(tint(c, 1 + wave * 0.38), T.MathUtils.smoothstep(z, 4, 14));
      vertex(surround, [x - r * nx, -0.856, z - r * nz], [0, 1, 0], color);
      const a = start + i,
        b = start + ((i + 1) % size);
      if (d) surround.i.push(a - size, b - size, b, a - size, b, a);
      else surround.i.push(0, b, a);
    }
  }

  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: T.DoubleSide });
  for (const { p, n, c, i } of bins.values()) {
    const geometry = new T.BufferGeometry();
    for (const [key, data] of [
      ["position", p],
      ["normal", n],
      ["color", c],
    ]) {
      geometry.setAttribute(key, new T.Float32BufferAttribute(data, 3));
    }
    geometry.setIndex(i);
    root.add(new T.Mesh(geometry, material));
  }
}
