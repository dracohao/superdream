// Lavaridge • the upper baths
export const name = "Lavaridge Town Gym 1F";
export const indoor = true;
// Flannery, Cole, Gerald, Axle, Danielle, Gym Guide. The four buried
// trainers share the sand wells. Their reveal belongs to the cartridge.
export const actors = { 1: 4, 2: 2, 3: 8, 4: 2, 5: 1, 6: 8 };

export default function lavaridge({ T, root, map, random }) {
  const { sin, cos, PI, floor, ceil, abs, min, max, exp } = Math;
  const tau = PI * 2,
    half = PI / 2,
    both = [-1, 1];
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const pick = (a) => a[floor(random() * a.length)];
  const jitter = (r) => (2 * random() - 1) * r;
  const ink = 0x282035,
    basalt = 0x414155,
    slate = 0x696175,
    ash = 0x999091;
  const pine = 0x163848,
    marine = 0x17556a,
    tile = 0x167c82,
    jade = 0x38af9c;
  const mint = 0x86dfbb,
    foam = 0xdbffdc,
    wine = 0x722335,
    red = 0xbe3222;
  const chili = 0xee4822,
    persimmon = 0xff7626,
    cream = 0xffedbd,
    butter = 0xffd37a;
  const brass = 0xf1a43b,
    ochre = 0xc66c2e,
    copper = 0x91432b,
    plum = 0x482337;
  const cedar = 0x723233,
    oak = 0xaf5130,
    honey = 0xea8a44;
  const palette = new Map();
  function pigment(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const tint = (c, k) => pigment(c).clone().multiplyScalar(k);
  const blend = (a, b, t) => pigment(a).clone().lerp(pigment(b), t);
  const light = tint(cream, 1.76),
    fire = tint(0xffb839, 1.89);

  // Keep assemblies local to the region compiler's five-tile draw batches.
  const bins = new Map();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  let frame = new T.Matrix4(),
    bin;
  const point = new T.Vector3(),
    normal = new T.Vector3();
  function batch(x, z, draw) {
    const previous = bin;
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5)].join(",");
    if (!bins.has(key)) bins.set(key, { p: [], n: [], c: [], i: [] });
    bin = bins.get(key);
    draw();
    bin = previous;
  }
  function at(x, y, z, draw, yaw = 0, pitch = 0, scale = 1) {
    const old = frame;
    const matrix = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, 0, "YXZ"));
    matrix.scale(new T.Vector3(scale, scale, scale)).setPosition(x, y, z);
    frame = old.clone().multiply(matrix);
    point.setFromMatrixPosition(frame);
    batch(point.x, point.z, draw);
    frame = old;
  }
  const front = (x, y, z, f, lean = 0) => at(x, y, z, f, 0, half - lean);
  function vertex(x, y, z, n, c, k = 1) {
    const i = bin.p.length / 3;
    point.set(x, y, z).applyMatrix4(frame).toArray(bin.p, bin.p.length);
    normal.fromArray(n).transformDirection(frame).toArray(bin.n, bin.n.length);
    const col = pigment(c);
    const lum = k * (0.94 + 0.06 * normal.y);
    bin.c.push(col.r * lum, col.g * lum, col.b * lum);
    return i;
  }
  const up = [0, 1, 0];
  function strip(a, b, closed = true) {
    for (let j = 0; j < a.length - (closed ? 0 : 1); j++) {
      const k = (j + 1) % a.length;
      bin.i.push(a[j], b[j], b[k], a[j], b[k], a[k]);
    }
  }
  const oval = (x, z, w, d, n = 16) =>
    seq(n, (i) => [x + w * cos((tau * i) / n), z + d * sin((tau * i) / n)]);
  function rect(x, z, w, d, r = 0) {
    const l = x - w / 2,
      a = z - d / 2,
      b = x + w / 2,
      h = z + d / 2;
    if (!r)
      return [
        [l, a],
        [b, a],
        [b, h],
        [l, h],
      ];
    return [
      [l + r, a],
      [b - r, a],
      [b, a + r],
      [b, h - r],
      [b - r, h],
      [l + r, h],
      [l, h - r],
      [l, a + r],
    ];
  }
  // Convex inlays, including bevel highlights and individual tesserae.
  function flat(p, y, c, k = 1) {
    const v = p.map(([x, z], i) => vertex(x, y, z, up, Array.isArray(c) ? c[i] : c, k));
    const a = p[0],
      b = p[1],
      d = p.at(-1);
    const reverse = (b[0] - a[0]) * (d[1] - a[1]) > (b[1] - a[1]) * (d[0] - a[0]);
    for (let i = 2; i < v.length; i++) bin.i.push(v[0], v[reverse ? i : i - 1], v[reverse ? i - 1 : i]);
  }
  const dot = (x, y, z, r, c, n = 20) => flat(oval(x, z, r, r, n), y, c);
  const bar = (x, y, z, w, d, c) => flat(rect(x, z, w, d), y, c);
  function arc(x, y, z, r, R, c, start = 0, end = tau, n = 32) {
    const ring = (radius) =>
      seq(n + 1, (i) => {
        const a = start + ((end - start) * i) / n;
        return vertex(x + radius * cos(a), y, z + radius * sin(a), up, c);
      });
    strip(ring(R), ring(r), false);
  }
  function diamond(x, y, z, w, h, c) {
    flat(
      [
        [x - w, z],
        [x, z - h],
        [x + w, z],
        [x, z + h],
      ],
      y,
      c,
    );
  }

  // A lathed profile with optional offsets per ring. Share the shoulders
  // of a smooth form, break the normals at sharp turned edges.
  function lathe(rows, n = 12, ratio = 1, smooth = false, phase = 0) {
    let last;
    for (let j = 0; j < rows.length; j++) {
      const [h, r, c, x = 0, z = 0] = rows[j];
      const lo = rows[max(0, j - 1)],
        hi = rows[min(rows.length - 1, j + 1)];
      const slope = (a, b) => (a[1] - b[1]) / max(0.0001, b[0] - a[0]);
      const ring = (s) =>
        seq(n, (i) => {
          const a = phase + (i * tau) / n,
            u = cos(a),
            v = sin(a);
          return vertex(x + u * r, h, z + v * r * ratio, [u, s, v / ratio], c, 0.92 + 0.08 * u);
        });
      const edge = smooth ? ring(slope(lo, hi)) : j ? ring(slope(lo, rows[j])) : null;
      if (j) strip(last, edge);
      if (j === rows.length - 1)
        flat(
          oval(x, z, r, r * ratio, n).map(([u, v]) => {
            const a = u - x,
              b = (v - z) / ratio;
            return [x + a * cos(phase) - b * sin(phase), z + ratio * (a * sin(phase) + b * cos(phase))];
          }),
          h,
          c,
        );
      else last = smooth ? edge : ring(slope(rows[j], hi));
    }
  }
  // Planed timber, cast bronze and masonry. Each course can flare or recede.
  function mould(x, z, w, d, r, rows) {
    const ring = (s) => rect(x, z, w + 2 * s, d + 2 * s, r);
    for (let j = 1; j < rows.length; j++) {
      const [h, s, c] = rows[j],
        [y, t] = rows[j - 1],
        a = ring(t),
        b = ring(s);
      for (let i = 0; i < a.length; i++) {
        const k = (i + 1) % a.length,
          dx = a[k][0] - a[i][0],
          dz = a[k][1] - a[i][1];
        const n = [dz * (h - y), dx * (b[i][1] - a[i][1]) - dz * (b[i][0] - a[i][0]), -dx * (h - y)];
        const v = (p, y, l) => vertex(p[0], y, p[1], n, c, l);
        const u = v(a[i], y, 0.77),
          q = v(b[i], h, 1),
          e = v(b[k], h, 1),
          g = v(a[k], y, 0.77);
        bin.i.push(u, q, e, u, e, g);
      }
      if (j === rows.length - 1) flat(b, h, c);
    }
  }
  function block(x, y, z, w, h, d, c, r = 0) {
    const bevel = min(0.032, h * 0.25, min(w, d) * 0.13);
    mould(x, z, w, d, r, [
      [y, 0],
      [y + h - bevel, 0, c],
      [y + h, -bevel, tint(c, 1.16)],
    ]);
  }
  // Tapered stems, pipes and roof rolls. A consistent cross-section frame
  // keeps the highlight from twisting as the centre line bends.
  function cane(path, r, c, n = 7) {
    let side, last;
    for (let i = 0; i < path.length; i++) {
      const [x, y, z, s = r, k = c] = path[i];
      const axis = new T.Vector3()
        .fromArray(path[min(i + 1, path.length - 1)])
        .sub(new T.Vector3().fromArray(path[max(i - 1, 0)]))
        .normalize();
      if (!side) side = abs(axis.x) < 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 0, 1);
      const other = side.clone().cross(axis).normalize();
      side = axis.clone().cross(other).normalize();
      const row = seq(n, (j) => {
        const a = (tau * j) / n,
          d = side.clone().multiplyScalar(cos(a)).addScaledVector(other, sin(a));
        return vertex(x + d.x * s, y + d.y * s, z + d.z * s, d.toArray(), k);
      });
      if (last) strip(last, row);
      last = row;
    }
  }

  const pits = map.warps.filter(({ x, z }) => [0x212, 0x213, 0x21d, 0x227].includes(map.tile(x, z)));
  // Four basement records have no hole behaviour here. (4,16) is a
  // column foot. (3,6), (4,18) and (13,17) are unmarked paving.
  const wells = new Set(pits.map(({ x, z }) => z * map.width + x));
  const pitAt = (x, z) => wells.has(z * map.width + x);
  const millstone = [0xe9ab72, 0xefbb81, 0xe9b47f, 0xeeb178, 0xe5a673, 0xf0ba88];
  const dim = (x, z) => {
    let k = 0.966 + 0.08 * sin(x * 1.6 + z * 2.1) + 0.052 * cos(z * 6 - x * 3);
    for (let i = floor(x); i <= ceil(x); i++)
      for (let j = floor(z); j <= ceil(z); j++) {
        if (!map.solid(i, j)) continue;
        const dx = max(0, abs(x - i) - 0.41),
          dz = max(0, abs(z - j) - 0.41);
        k *= 1 - 0.407 * exp(-7 * (dx * dx + dz * dz));
      }
    return k;
  };
  function stone(x, z, w, d) {
    const c = pick(millstone),
      r = 0.027 + random() * 0.052,
      outline = rect(x, z, w - 0.012, d - 0.012, r);
    const shadow = [],
      top = [];
    for (const [u, v] of outline) {
      const k = dim(u, v),
        h = u + jitter(0.004),
        t = v + jitter(0.003);
      shadow.push(vertex(h, -0.016, t, up, c, k * 0.55));
      top.push(vertex(x + (h - x) * 0.96, 0, z + (t - z) * 0.93, up, c, k * (1 + jitter(0.042))));
    }
    strip(shadow, top);
    const m = vertex(x, 0, z, up, c, dim(x, z) * 1.045);
    for (let i = 0; i < 8; i++) bin.i.push(m, top[(i + 1) % 8], top[i]);
    if (random() < 0.32) {
      const u = x + jitter(w * 0.31),
        v = z + jitter(0.13);
      flat(oval(u, v, 0.042 + random() * 0.072, 0.012, 5), 0.002, c, 1.22 * dim(u, v));
      flat(oval(u + 0.091, v + 0.032, 0.03, 0.009, 5), 0.002, c, 0.74 * dim(u, v));
    }
  }
  // Stagger the bond independently on either side of a well, with a shared
  // mortar bed. There is no floor plane through the mouth of a funnel.
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width;) {
      if (map.solid(x, z) || pitAt(x, z)) {
        x++;
        continue;
      }
      const a = x;
      while (x < map.width && !map.solid(x, z) && !pitAt(x, z)) x++;
      batch((a + x - 1) / 2, z, () => {
        bar((a + x - 1) / 2, -0.017, z, x - a, 1, 0xaf7359);
        for (let j = 0; j < 2; j++) {
          let u = a - 0.5;
          while (u < x - 0.5) {
            const remaining = x - 0.5 - u;
            let w = u === a - 0.5 && j === z % 2 ? 0.57 + jitter(0.11) : 1.01 + jitter(0.21);
            if (remaining - w < 0.37) w = remaining;
            stone(u + w / 2, z - 0.25 + 0.5 * j, w, 0.5);
            u += w;
          }
        }
      });
    }

  // Wind-scoured lip, successive slips of ochre, then a dark shaft.
  // Keep the buried trainers' wells visually indistinguishable from the rest.
  for (const { x, z } of pits)
    at(x, 0, z, () => {
      const n = 32,
        seed = random() * tau,
        cast = dim(x, z);
      let last;
      const edge = (i) => {
        const a = (tau * i) / n;
        return 0.016 * sin(5 * a + seed) + 0.012 * cos(3 * a - seed) + 0.009 * sin(9 * a);
      };
      for (const [r, y, c, slope] of [
        [0, -0.015, 0xd49364, 0],
        [0.486, -0.008, 0xb2714c, 0],
        [0.463, 0.024, 0xde8841, -0.7],
        [0.421, 0.062, 0xffc354, -0.18],
        [0.374, 0.052, 0xffda79, 0.25],
        [0.327, 0.016, 0xe99a42, 0.78],
        [0.295, 0.009, 0xffbc51, 0.73],
        [0.242, -0.042, 0xc56a2c, 1.5],
        [0.209, -0.047, 0xe87f2c, 0.84],
        [0.163, -0.099, 0x863127, 2],
        [0.145, -0.127, plum, 3],
        [0.119, -0.26, 0x1b1428, 1],
      ]) {
        const row = seq(n, (i) => {
          const a = (tau * i) / n,
            u = cos(a),
            v = sin(a);
          // Fade out the waviness before the square boundary. The maximum
          // displacement is .037, including the narrow outer run of sand.
          const R = r ? r + edge(i) * min(r * 1.95, (0.494 - r) * 26) : 0.5 / max(abs(u), abs(v));
          const drift = r ? sin(4 * a + seed - r * 18) * r * 0.033 : 0;
          const k = (0.91 + 0.11 * sin(a * 3 + seed) + jitter(0.122) - u * slope * 0.1) * cast;
          return vertex(R * u, y + drift, R * v, [-u * slope, 1, -v * slope], c, k);
        });
        if (last) strip(last, row);
        last = row;
      }
      const center = vertex(0, -0.27, 0, up, 0x100d1a);
      for (let i = 0; i < n; i++) bin.i.push(center, last[(i + 1) % n], last[i]);
      // Broken crescents and little screes spill into the joints.
      for (let i = 0; i < 23; i++) {
        const a = (tau * i) / 23 + seed,
          r = 0.363 + 0.047 * sin(7 * a + seed);
        const y = 0.024 + (0.045 * (r - 0.316)) / 0.094,
          u = cos(a),
          v = sin(a);
        const c = i % 3 === 0 ? 0xb8622f : butter;
        const g = vertex((r - 0.029) * u, y - 0.012, (r - 0.029) * v, up, c, cast * 0.76);
        const h = vertex((r + 0.021) * u, y + 0.017, (r + 0.021) * v, up, c, cast * 1.18);
        const t = vertex(r * u - 0.023 * v, y + 0.014, r * v + 0.023 * u, up, c, cast);
        bin.i.push(g, t, h);
      }
      for (let i = 0; i < 32; i++) {
        const a = random() * tau,
          d = 0.465 + random() * 0.173,
          u = d * cos(a),
          v = d * sin(a);
        if (map.solid(x + Math.round(u), z + Math.round(v))) continue;
        const r = 0.01 + random() ** 2 * 0.042,
          h = d < 0.5 ? 0.029 : 0.007;
        flat(oval(u, v, r, r * 0.78, 5), h, pick([0xc27337, 0xffcc6b, 0xf5a743, 0x935534]), cast);
        if (r > 0.03) flat(oval(u + 0.006, v - 0.005, r * 0.62, r * 0.41, 5), h + 0.004, butter, cast);
      }
    });

  // Cloisonné. Work in a unit disc so the badge can also be set upright.
  function enamel(outline, y, c) {
    const pts = outline.map(([x, z]) => new T.Vector2(x, z));
    const v = outline.map(([x, z]) => vertex(x, y, z, up, c));
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(pts, [])) bin.i.push(v[a], v[d], v[b]);
  }
  function flame(y, c, scale, x = 0, z = 0) {
    const shape = [
      [-0.09, -0.79],
      [0.2, -0.53],
      [0.32, -0.27],
      [0.29, -0.095],
      [0.45, -0.2],
      [0.49, -0.34],
      [0.61, -0.04],
      [0.59, 0.24],
      [0.44, 0.46],
      [0.21, 0.59],
      [-0.1, 0.62],
      [-0.36, 0.53],
      [-0.54, 0.35],
      [-0.62, 0.07],
      [-0.55, -0.24],
      [-0.47, -0.1],
      [-0.36, -0.04],
      [-0.37, -0.22],
      [-0.24, -0.45],
      [-0.07, -0.58],
    ];
    enamel(
      shape.map(([u, v]) => [x + u * scale, z + v * scale]),
      y,
      c,
    );
  }
  function badge() {
    flame(0.023, butter, 1);
    flame(0.03, chili, 0.89, 0, 0.014);
    flame(0.035, brass, 0.59, -0.018, 0.17);
    flame(0.04, cream, 0.29, 0.003, 0.343);
  }
  function ballSeal(r, y) {
    dot(0, y, 0, r, ink, 32);
    for (let i = 0; i < 6; i++)
      arc(0, y + 0.006, 0, r * 0.33, r * 0.9, i % 2 ? butter : chili, (i * PI) / 3, (i * PI) / 3 + 0.84, 10);
    dot(0, y + 0.015, 0, r * 0.26, cream);
  }
  function bathSeal() {
    // The vent symbol on the eastern court repeats the bamboo spouts.
    arc(0, 0.026, -0.052, 0.253, 0.306, cream, 0.22, PI - 0.22, 20);
    flat(oval(0, 0.058, 0.209, 0.041, 16), 0.026, jade);
    for (const x of [-0.126, 0, 0.126]) {
      let last;
      for (let i = 0; i <= 10; i++) {
        const t = i / 10,
          z = -0.004 - t * (x === 0 ? 0.318 : 0.229);
        const u = x + 0.023 * sin(t * tau);
        const row = both.map((s) => vertex(u - s * (0.007 + 0.021 * sin(PI * t)), 0.029, z, up, butter));
        if (last) strip(last, row, false);
        last = row;
      }
    }
  }
  function rosette(x, z, r, type) {
    at(
      x,
      0.004,
      z,
      () => {
        const cool = type === "lotus" || type === "spring",
          main = cool ? marine : wine,
          edge = cool ? tile : red;
        const count = type === "ball" ? 16 : 12;
        dot(0, 0.001, 0, 1, 0x884331, 64);
        dot(0, 0.004, 0, 0.977, brass, 64);
        dot(0, 0.007, 0, 0.934, main, 64);
        dot(0, 0.009, 0, 0.78, cool ? jade : persimmon, 48);
        for (let i = 0; i < count; i++) {
          const a = (i * tau) / count;
          arc(0, 0.011, 0, 0.81, 0.912, i % 2 ? edge : ochre, a + 0.015, a + tau / count - 0.015, 4);
          at(
            0,
            0,
            0,
            () => {
              const w = type === "ball" ? 0.12 : 0.16;
              flat(
                [
                  [0, -0.794],
                  [w, -0.55],
                  [0, -0.22],
                  [-w, -0.55],
                ],
                0.012,
                butter,
              );
              flat(
                [
                  [0, -0.738],
                  [w * 0.72, -0.55],
                  [0, -0.36],
                  [-w * 0.72, -0.55],
                ],
                0.015,
                [cream, i % 2 ? jade : chili, main, i % 2 ? tile : red],
              );
              diamond(0, 0.015, -0.862, 0.069, 0.04, i % 2 ? butter : cream);
            },
            a,
          );
        }
        dot(0, 0.016, 0, 0.465, brass, 40);
        dot(0, 0.019, 0, 0.423, main, 40);
        if (type === "ball") ballSeal(0.4, 0.022);
        else if (type === "flame") at(0, 0.01, 0, badge, 0, 0, 0.51);
        else if (type === "spring") bathSeal();
        else {
          for (let i = 0; i < 8; i++)
            at(
              0,
              0,
              0,
              () => {
                flat(
                  [
                    [0, -0.38],
                    [0.088, -0.214],
                    [0, 0],
                    [-0.088, -0.214],
                  ],
                  0.022,
                  i % 2 ? mint : cream,
                );
              },
              (tau * i) / 8,
            );
          dot(0, 0.025, 0, 0.125, red);
          dot(0, 0.03, 0, 0.081, butter);
        }
      },
      0,
      0,
      r,
    );
  }
  rosette(2.5, 4.43, 1, "flame");
  rosette(8.5, 4.02, 1.31, "lotus");
  rosette(13.61, 4.09, 1.24, "spring");
  rosette(1.49, 12, 1.32, "lotus");
  rosette(1.85, 16.99, 0.87, "flame");
  rosette(13.5, 15.46, 1.33, "ball");

  // Continuous borders stop before every cut in the stone. Single jewels
  // mark the two narrow passages without suggesting another pit.
  for (let z = 2; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (map.solid(x, z) || pitAt(x, z)) continue;
      for (const [u, v, a] of [
        [1, 0, 0],
        [0, 1, -half],
        [-1, 0, PI],
        [0, -1, half],
      ]) {
        if (!map.solid(x + u, z + v) || (z === 18 && x >= 13 && x <= 14)) continue;
        at(
          x + 0.399 * u,
          0,
          z + 0.399 * v,
          () => {
            bar(0, 0.004, 0, 0.123, 1, copper);
            bar(0, 0.007, 0, 0.082, 0.993, brass);
            bar(0, 0.009, 0, 0.041, 0.872, red);
            diamond(0, 0.011, 0, 0.059, 0.135, marine);
            diamond(0, 0.014, 0, 0.026, 0.059, cream);
          },
          a,
        );
      }
    }
  for (const [x, z] of [
    [5.5, 11.7],
    [8.5, 12.7],
    [8.5, 15.5],
  ])
    at(x, 0, z, () => {
      diamond(0, 0.004, 0, 0.531, 0.79, copper);
      diamond(0, 0.008, 0, 0.48, 0.72, butter);
      diamond(0, 0.012, 0, 0.413, 0.63, marine);
      for (const s of both) {
        diamond(0, 0.016, s * 0.298, 0.115, 0.243, jade);
        diamond(s * 0.206, 0.016, 0, 0.15, 0.101, cream);
      }
      diamond(0, 0.016, 0, 0.105, 0.142, chili);
    });

  // Jump-south courses (behaviour 0x3b). A short, overhanging nose and
  // downward chevrons leave the full takeoff and landing rows at grade.
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (map.tile(x, z) !== 0x225) continue;
      let w = 1;
      while (x + w < map.width && map.tile(x + w, z) === 0x226) w++;
      at(x + (w - 1) / 2, 0, z, () => {
        mould(0, 0, w, 1, 0.032, [
          [-0.2, 0],
          [0.055, 0, ink],
          [0.11, -0.029, slate],
          [0.167, -0.043, cedar],
        ]);
        block(0, 0.158, 0.14, w - 0.036, 0.079, 0.627, red);
        bar(0, 0.242, 0.406, w - 0.129, 0.036, butter);
        for (let i = 0; i < w; i++) {
          const u = i - (w - 1) / 2;
          block(u, 0.164, -0.298, 0.984, 0.029, 0.337, honey, 0.02);
          for (const s of both)
            flat(
              [
                [u, 0.318],
                [u + s * 0.259, 0.139],
                [u + s * 0.259, -0.023],
                [u, 0.13],
              ],
              0.244,
              butter,
            );
        }
      });
    }

  // Woven threshold spanning both exits.
  const doors = map.warps.filter((w) => w.to === "0.12");
  const gate = (doors[0].x + doors[1].x) / 2;
  // Inlaid waves curl around the mat. Their taper leaves the approach to
  // each monument and the mouth of the first well clear of markings.
  for (const s of both)
    at(gate + 1.764 * s, 0, 16.926, () => {
      for (let i = 0; i < 3; i++) {
        const r = 0.347 + i * 0.104;
        arc(0, 0.006, 0, r - 0.07, r, copper, 0, PI, 24);
        arc(0, 0.009, 0, r - 0.06, r - 0.012, i === 1 ? red : butter, 0, PI, 24);
        arc(0, 0.006, 0, r - 0.07, r, copper, s > 0 ? PI : tau - 1.01, s > 0 ? PI + 1.01 : tau, 9);
        arc(
          0,
          0.009,
          0,
          r - 0.06,
          r - 0.012,
          i === 1 ? red : butter,
          s > 0 ? PI : tau - 1.01,
          s > 0 ? PI + 1.01 : tau,
          9,
        );
      }
      for (let j = 0; j < 3; j++) {
        const x = s * (0.256 + 0.104 * j);
        diamond(x, 0.009, -0.163 - j * 0.047, 0.048, 0.093, ochre);
      }
      diamond(0, 0.006, 0.011, 0.161, 0.201, copper);
      diamond(0, 0.009, 0.011, 0.131, 0.166, butter);
      diamond(0, 0.012, 0.011, 0.081, 0.109, tile);
    });
  at(gate, 0, doors[0].z, () => {
    flat(rect(0, -0.049, 1.99, 1.18, 0.058), 0.017, wine);
    bar(0, 0.021, -0.04, 1.882, 1.115, chili);
    for (const s of both) {
      bar(s * 0.815, 0.025, -0.04, 0.19, 1.1, butter);
      bar(s * 0.815, 0.028, -0.04, 0.105, 1.1, red);
      for (let i = 0; i < 6; i++) diamond(s * 0.815, 0.031, -0.49 + i * 0.18, 0.056, 0.074, cream);
    }
    for (let j = 0; j < 4; j++)
      for (let i = -3; i <= 3; i++) {
        diamond(i * 0.194, 0.025, -0.424 + j * 0.247, 0.094, 0.12, (i + j) % 2 ? red : 0xf95b25);
      }
    for (const s of both)
      for (let j = 0; j < 2; j++) {
        const t = 0.32 - j * 0.31;
        flat(
          [
            [0, t],
            [s * 0.34, t - 0.171],
            [s * 0.34, t - 0.301],
            [0, t - 0.141],
          ],
          0.033,
          cream,
        );
      }
    for (let i = -10; i <= 10; i++) bar(i * 0.085, 0.02, -0.663, 0.053, 0.097, i % 2 ? brass : butter);
  });

  // The open thermal channels have deep blue sides and a shallow, milky
  // centre. Small, broken reflections follow the flow between the rocks.
  function water(w, d, y) {
    const n = ceil(w * 3);
    let last;
    for (let j = 0; j <= 6; j++) {
      const z = d * (j / 6 - 0.5);
      const row = seq(n + 1, (i) => {
        const x = (i / n - 0.5) * w,
          edge = min(1, i, n - i);
        const c = blend(marine, [marine, tile, jade, 0x63d9bc, jade, tile, marine][j], edge);
        const wave = sin(x * 6.1 + z * 10) * 0.045 + jitter(0.032);
        return vertex(x, y, z, [wave, 1, wave * 0.6], c, 1 + wave * 1.7);
      });
      if (j) strip(last, row, false);
      last = row;
    }
    for (let i = 0; i < w * 5; i++) {
      const x = jitter(w * 0.444),
        z = jitter(d * 0.361),
        l = min(random() ** 2 * 0.195 + 0.027, w * 0.5 - abs(x));
      flat(
        [
          [x - l, z],
          [x - l * 0.09, z - 0.014],
          [x + l, z],
          [x, z + 0.02],
        ],
        y + 0.004,
        pick([mint, jade, foam]),
      );
    }
  }
  function rock(x, y, z, r, h, ratio = 1) {
    const c = pick([basalt, 0x524958, 0x696070, 0x566074, 0x4f5362]);
    const n = 7,
      phase = random() * tau;
    const outline = seq(n, (i) => {
      const a = phase + (tau * (i + jitter(0.173))) / n;
      return [cos(a), sin(a), 0.85 + jitter(0.13), jitter(0.098)];
    });
    let last;
    for (const [t, b, ny, f] of [
      [-0.14, 0.76, -0.36, 0.32],
      [0.36, 1, 0.14, 0.73],
      [0.84, 0.746, 0.59, 1],
      [1, 0.45, 1, 1.35],
    ]) {
      const row = outline.map(([u, v, q, s]) =>
        vertex(
          x + r * (u * q * b + 0.12 * t),
          y + h * (t + s),
          z + r * ratio * v * q * b,
          [u * (1 - ny), ny, v * (1 - ny)],
          c,
          f * (0.93 + u * 0.15),
        ),
      );
      if (last) strip(last, row);
      last = row;
    }
    for (let i = 2; i < n; i++) bin.i.push(last[0], last[i], last[i - 1]);
  }
  // Rolled leaf tips and a lighter midrib. The dark basal fan carries the
  // bright new growth and the five petals of each mountain azalea.
  function spray(x, y, z, r, bloom = false) {
    for (let j = 0; j < 12; j++) {
      const a = j * 2.4 + jitter(0.3),
        u = cos(a),
        v = sin(a);
      const L = r * (0.65 + random() * 0.35),
        w = L * (0.145 + random() * 0.129);
      const h = L * (j < 7 ? 0.52 + jitter(0.22) : 1.38 + jitter(0.26)),
        d = L * (j < 7 ? 1 : 0.59);
      const c = pick(j < 7 ? [0x23684a, 0x368047, 0x3c9256] : [0x68af35, 0xa6c936, 0x73bc50]);
      const leaf = (t, p, s, k, m) =>
        vertex(
          x + u * d * t - v * w * s,
          y + p * h,
          z + v * d * t + u * w * s,
          [m * u - s * v * 0.56, 0.72, m * v + s * u * 0.56],
          c,
          k,
        );
      const base = leaf(0, 0, 0, 0.28, -0.68);
      const mid = leaf(0.46, 0.9, 0, 1.21, -0.23),
        tip = leaf(1, 0.71, 0, 1.45, 0.58);
      const l = leaf(0.49, 0.69, -1, 0.56, -0.16),
        b = leaf(0.49, 0.69, 1, 0.73, -0.16);
      bin.i.push(base, mid, l, l, mid, tip, base, b, mid, mid, b, tip);
    }
    if (!bloom) return;
    for (let i = 0; i < 3; i++) {
      const X = x + r * 0.45 * cos(i * 2.09),
        Z = z + r * 0.45 * sin(i * 2.09);
      const h = y + r * (0.737 + random() * 0.386),
        s = r * (0.213 + random() * 0.112);
      const c = i === 0 ? cream : pick([0xf53d3a, 0xff885a, 0xff562c]);
      for (let j = 0; j < 5; j++) {
        const a = (j * tau) / 5,
          u = cos(a) * s,
          v = sin(a) * s;
        const p = vertex(X, h, Z, up, wine),
          q = vertex(X + u, h + s * 0.48, Z + v, up, c, 1.4);
        const l = vertex(X + 0.594 * u + 0.45 * v, h + s * 0.28, Z + 0.594 * v - 0.45 * u, up, c);
        const b = vertex(X + 0.594 * u - 0.45 * v, h + s * 0.28, Z + 0.594 * v + 0.45 * u, up, c);
        bin.i.push(p, q, l, p, b, q);
      }
      dot(X, h + 0.21 * s, Z, s * 0.33, butter, 6);
    }
  }
  function spring(x, y, z) {
    // Bamboo kakehi, lacquer bindings, a hollow mouth and a thinning jet.
    at(x, y, z, () => {
      lathe(
        [
          [-0.08, 0.131, pine],
          [0.27, 0.127, 0x9caa43],
          [0.293, 0.144, butter],
          [0.328, 0.137, 0x768533],
          [0.67, 0.115, 0xd4b846],
          [0.694, 0.099, butter],
          [0.694, 0.072, cream],
          [0.627, 0.063, ink],
        ],
        9,
      );
      front(
        0,
        0.487,
        0.309,
        () => {
          lathe(
            [
              [-0.44, 0.108, 0x8a6f2e],
              [-0.196, 0.115, 0xb6a036],
              [-0.184, 0.124, cedar],
              [-0.126, 0.124, plum],
              [-0.122, 0.113, brass],
              [-0.04, 0.113, 0xabb139],
              [-0.02, 0.127, brass],
              [0, 0.124, butter],
              [0.006, 0.087, plum],
            ],
            10,
          );
        },
        -0.158,
      );
      cane(
        [
          [0, 0.458, 0.317, 0.067, marine],
          [0, 0.422, 0.396, 0.064, jade],
          [0, 0.368, 0.453, 0.058, mint],
          [0, 0.273, 0.508, 0.047, foam],
          [0, -0.009, 0.556, 0.035, jade],
        ],
        0.044,
        mint,
      );
      for (let i = 0; i < 3; i++) {
        const a = 0.6 + i * 2;
        arc(0, 0.009, 0.551, 0.129, 0.153, foam, a, a + 1.62, 7);
        arc(0, 0.007, 0.551, 0.212, 0.226, mint, a + 0.3, a + 1.83, 8);
      }
      for (let i = 0; i < 8; i++) {
        const a = random() * tau,
          d = 0.044 + random() * 0.058;
        dot(d * cos(a), 0.013 + random() * 0.03, 0.551 + d * sin(a), 0.019 + random() * 0.033, foam, 6);
      }
      // Pairs of tapered, calligraphic wisps over the hot water. Set
      // them along the trough so the falling water stays visible.
      for (const s of both) {
        let last;
        for (let j = 0; j <= 11; j++) {
          const t = j / 11,
            h = s < 0 ? 0.51 : 0.337;
          const u = 0.249 * s + 0.055 * sin(t * tau + s * 0.84);
          const k = 0.002 + 0.022 * sin(PI * t) ** 1.4;
          const row = both.map((q) =>
            vertex(
              u - k * q,
              0.044 + h * t,
              0.438 - 0.16 * t,
              [0.18, 0.72, 1],
              s < 0 ? foam : mint,
              0.66 + 0.71 * sin(PI * t),
            ),
          );
          if (j) strip(last, row, false);
          last = row;
        }
      }
    });
  }
  function channel(w, z, spouts) {
    block(0, -0.21, z, w, 0.288, 1, basalt);
    for (const s of both) {
      block(0, 0.052, z + s * 0.426, w, 0.235, 0.148, cedar);
      bar(0, 0.29, z + s * 0.421, w, 0.071, honey);
      bar(0, 0.295, z + s * 0.393, w, 0.014, butter);
    }
    at(0, 0.174, z, () => water(w - 0.028, 0.736, 0));
    for (const a of spouts) spring(a, 0.174, z - 0.305);
    for (let i = 0; i < w * 2; i++) {
      const x = -w / 2 + 0.24 + i * 0.5 + jitter(0.082),
        side = pick(both);
      if (spouts.some((a) => abs(a - x) < 0.421)) continue;
      const r = 0.13 + random() ** 2 * 0.183;
      rock(x, 0.156, z + side * 0.231, r, r * (0.7 + random() * 0.86), 0.87);
      if (random() < 0.5) spray(x, 0.187 + r * 0.48, z + side * 0.19, r * 0.88 + 0.077, random() < 0.36);
    }
  }
  // On the long runs, turn the flat flower inlay into a fluted
  // celadon cup. The glaze pools dark along the folds under the lip.
  function lotus(h) {
    let last;
    for (const [r, y, lift, ny, c] of [
      [0.126, -0.014, 0, -0.5, pine],
      [0.237, 0.054, 0.045, -0.6, tile],
      [0.272, 0.093, 0.088, 0.15, jade],
      [0.259, 0.106, 0.088, 1, cream],
      [0.222, 0.093, 0.075, 0.76, mint],
      [0.103, 0.042, 0, 1, tile],
    ]) {
      const row = seq(24, (i) => {
        const a = (i * tau) / 24,
          peak = (1 + cos(6 * a)) * 0.5;
        const radius = r + lift * (peak - 0.5) * 0.62;
        return vertex(
          radius * cos(a),
          h + y + lift * peak,
          radius * sin(a),
          [cos(a) * (1 - ny), ny, sin(a) * (1 - ny)],
          c,
          0.68 + 0.42 * peak,
        );
      });
      if (last) strip(last, row);
      last = row;
    }
    lathe(
      [
        [h, 0.105, cedar],
        [h + 0.066, 0.128, ochre],
        [h + 0.091, 0.109, brass],
        [h + 0.11, 0.071, copper],
        [h + 0.171, 0.082, brass],
        [h + 0.226, 0.021, butter],
      ],
      10,
    );
  }
  function post(x, z, h, r, flower) {
    at(x, 0, z, () => {
      mould(0, 0, r * 2, r * 2, 0.048, [
        [0, 0.072],
        [0.232, 0.072, basalt],
        [0.29, 0.036, slate],
        [0.342, 0.029, brass],
        [0.384, 0, cedar],
        [h - 0.141, 0, red],
        [h - 0.1, 0.017, wine],
        [h - 0.079, 0.038, brass],
        [h - 0.04, 0.049, pine],
        [h, 0.013, tile],
      ]);
      if (flower) return lotus(h);
      dot(0, h + 0.006, 0, r * 0.68, brass, 8);
      dot(0, h + 0.01, 0, r * 0.564, pine, 8);
      for (let i = 0; i < 4; i++)
        at(0, h + 0.015, 0, () => diamond(0, 0, -0.062, 0.035, 0.055, butter), i * half);
      dot(0, h + 0.02, 0, 0.031, brass, 8);
    });
  }
  // Low cedar rails and spouts separate the rooms. Each run stops
  // precisely at the walkable cross aisles, including the turn below Cole.
  function divider(x, start, end, spouts) {
    const w = end - start;
    at(
      x,
      0,
      (start + end) / 2,
      () => {
        channel(
          w,
          0,
          spouts.map((t) => t - start - w / 2),
        );
        for (const s of both) {
          block(0, 0.313, s * 0.397, w, 0.187, 0.113, red);
          block(0, 0.51, s * 0.397, w, 0.071, 0.144, oak);
          bar(0, 0.586, s * 0.397, w, 0.052, brass);
          // Bronze saddles fasten the rail at the actual bamboo feeds.
          if (s < 0)
            for (const t of spouts) {
              const u = t - start - w / 2;
              block(u, 0.477, s * 0.397, 0.184, 0.121, 0.164, pine, 0.014);
              bar(u, 0.602, s * 0.397, 0.102, 0.129, brass);
              diamond(u, 0.607, s * 0.397, 0.039, 0.043, copper);
            }
        }
      },
      -half,
    );
    const bays = ceil(w / 3.18);
    for (let i = 0; i <= bays; i++) {
      const z = start + 0.224 + ((w - 0.448) * i) / bays;
      post(x, z, i === bays ? 0.769 : 0.94, 0.221, i === 1 && x !== 16);
    }
  }
  for (const x of [6, 11, 16]) divider(x, 1.5, 6.5, [3.11, 5.04]);
  divider(4, 8.5, 16.5, [10.16, 14.66]);
  divider(7, 8.5, 18.5, [10.14, 14.83, 17.1]);
  for (const x of [10, 16]) divider(x, 8.5, 14.5, [10.18, 12.87]);

  // Paired winners' monuments. The engraved obverse is on the sign cell,
  // facing the interaction square. The high end of the base fills 0x215.
  function finial() {
    lathe(
      [
        [-0.11, 0.213, ink],
        [0.064, 0.226, brass],
        [0.123, 0.168, ochre],
        [0.19, 0.107, butter],
        [0.286, 0.167, ochre],
        [0.37, 0.118, brass],
        [0.465, 0.018, butter],
      ],
      10,
    );
  }
  function monument() {
    block(0, -0.17, -0.5, 0.997, 0.242, 2, basalt, 0.075);
    mould(0, -0.334, 0.73, 1.27, 0.105, [
      [0.058, 0.1],
      [0.174, 0.1, slate],
      [0.22, 0.082, brass],
      [0.289, 0.012, pine],
      [0.636, -0.034, marine],
      [0.674, -0.018, tile],
      [0.721, 0.043, brass],
      [0.779, 0.031, copper],
      [0.874, 0.087, slate],
      [0.921, 0.053, ash],
    ]);
    for (const s of both) {
      block(s * 0.262, 0.263, 0.232, 0.056, 0.43, 0.048, brass);
      block(s * 0.254, 0.925, 0.011, 0.053, 0.037, 0.26, butter);
    }
    front(
      0,
      0.466,
      0.297,
      () => {
        block(0, -0.035, 0, 0.456, 0.062, 0.304, brass, 0.036);
        flat(rect(0, 0, 0.397, 0.253, 0.026), 0.034, plum);
        diamond(-0.124, 0.04, 0, 0.044, 0.073, butter);
        for (let i = 0; i < 3; i++) bar(0.05, 0.04, 0.054 * (i - 1), i === 2 ? 0.135 : 0.16, 0.022, cream);
      },
      0.11,
    );
    at(0, 0.914, -0.384, () => {
      lathe(
        [
          [0, 0.322, marine],
          [0.061, 0.313, jade],
          [0.124, 0.183, brass],
          [0.153, 0.171, copper],
          [0.225, 0.238, brass],
        ],
        12,
      );
      // Folded gilt feathers and a domed enamel ball, tilted to the player.
      front(
        0,
        0.469,
        0,
        () => {
          for (const s of both)
            for (let j = 0; j < 3; j++) {
              const a = 0.203 * j;
              const tip = vertex(s * (0.385 + 0.034 * j), 0.062, -0.504 + a, up, cream);
              const end = vertex(s * 0.132, 0.006, -0.034 + a * 0.64, up, ochre);
              const u = vertex(s * 0.409, 0.043, -0.297 + a, up, brass);
              const v = vertex(s * 0.273, 0.108, -0.161 + a, up, butter);
              const wing = (x, y, z) => bin.i.push(x, s > 0 ? y : z, s > 0 ? z : y);
              wing(end, v, tip);
              wing(v, u, tip);
            }
          lathe(
            [
              [-0.281, 0.088, marine],
              [-0.219, 0.245, tile],
              [-0.084, 0.32, brass],
              [0.01, 0.334, butter],
              [0.063, 0.305, copper],
              [0.098, 0.288, butter],
            ],
            20,
            1,
            true,
          );
          ballSeal(0.273, 0.103);
          diamond(0.119, 0.139, -0.151, 0.031, 0.061, light);
        },
        0.54,
      );
    });
  }
  for (const { x, z } of map.signs) at(x, 0, z, monument);

  // Ribbed paper lanterns, capped in blackened bronze, silk tassels below.
  function lantern() {
    lathe(
      [
        [-0.401, 0.046, red],
        [-0.374, 0.053, chili],
        [-0.276, 0.019, brass],
        [-0.254, 0.062, brass],
        [-0.225, 0.119, ink],
        [-0.186, 0.153, copper],
        [-0.145, 0.191, persimmon],
        [-0.047, 0.217, fire],
        [0.094, 0.207, light],
        [0.174, 0.166, fire],
        [0.21, 0.126, red],
        [0.24, 0.125, ink],
        [0.253, 0.077, brass],
        [0.345, 0.022, plum],
      ],
      12,
      1,
      true,
    );
    for (const [h, r] of [
      [-0.129, 0.2],
      [0, 0.22],
      [0.126, 0.198],
    ])
      lathe(
        [
          [h - 0.008, r, copper],
          [h + 0.008, r, ochre],
        ],
        12,
      );
    front(0, 0.002, 0.222, () => {
      diamond(0, 0, 0, 0.062, 0.094, wine);
      diamond(0, 0.008, 0, 0.024, 0.053, butter);
    });
  }
  function torch(s) {
    // The two blocked strips flank the three-tile carpet for its full depth.
    block(0, -0.21, 0, 1, 0.317, 2, basalt);
    mould(0, 0, 0.773, 1.681, 0.126, [
      [0.074, 0.078],
      [0.193, 0.078, wine],
      [0.259, 0.058, red],
      [0.285, 0.018, brass],
      [0.34, -0.028, pine],
    ]);
    for (const a of both) {
      rock(0.19 * a, 0.35, 0.638, 0.187, 0.189);
      spray(0.128 * a, 0.36, 0.61, 0.259, a === s);
    }
    at(0, 0.294, -0.153, () => {
      lathe(
        [
          [0, 0.39, ink],
          [0.108, 0.389, slate],
          [0.143, 0.328, brass],
          [0.206, 0.3, red],
          [0.5, 0.218, wine],
          [0.556, 0.264, brass],
          [0.591, 0.304, marine],
          [0.727, 0.45, tile],
          [0.759, 0.457, brass],
          [0.792, 0.424, butter],
          [0.812, 0.369, plum],
        ],
        10,
      );
      for (let i = 0; i < 10; i++)
        at(
          0,
          0,
          0,
          () => {
            cane(
              [
                [0, 0.584, 0.297, 0.03],
                [0, 0.723, 0.451, 0.039],
                [0, 0.867, 0.447, 0.013],
              ],
              0.026,
              brass,
              5,
            );
          },
          (tau * i) / 10,
        );
      // Interlocking tongues with warm cores, narrower and paler at the tip.
      lathe(
        [
          [0.789, 0.24, red],
          [1.012, 0.291, chili],
          [1.25, 0.199, persimmon, -0.068 * s],
          [1.43, 0.132, fire, -0.036 * s],
          [1.61, 0.061, fire, 0.076 * s],
          [1.799, 0.01, light, 0.02 * s],
        ],
        12,
        1,
        true,
      );
      for (let i = 0; i < 5; i++)
        at(
          0,
          0,
          0,
          () => {
            lathe(
              [
                [0.785, 0.099, chili, 0, 0.167],
                [0.972, 0.141, persimmon, -0.041, 0.215],
                [1.078, 0.11, fire, -0.017, 0.25],
                [1.213, 0.058, fire, 0.056, 0.266],
                [1.385 + 0.105 * sin(i * 19), 0.009, light, 0.034, 0.336],
              ],
              8,
              1,
              true,
            );
          },
          (i * tau) / 5,
        );
    });
  }
  const leader = map.events.find((e) => e.id === 1);
  at(leader.x, 0, leader.z + 0.5, () => {
    for (const s of both) at(s * 2, 0, 0, () => torch(s));
    flat(rect(0, 0, 3, 2, 0.036), 0.01, plum);
    flat(rect(0, 0, 2.923, 1.93, 0.103), 0.013, brass);
    flat(rect(0, 0, 2.85, 1.862, 0.122), 0.016, wine);
    flat(rect(0, 0, 2.469, 1.601, 0.135), 0.019, red);
    for (const s of both) {
      for (let i = -3; i <= 3; i++) {
        diamond(s * 1.325, 0.021, i * 0.22, 0.083, 0.101, butter);
        diamond(s * 1.325, 0.024, i * 0.22, 0.041, 0.065, tile);
      }
      for (let i = -6; i <= 6; i++) diamond(0.19 * i, 0.021, s * 0.862, 0.081, 0.041, brass);
      for (let i = 0; i < 3; i++)
        arc(
          s * 0.918,
          0.023,
          0,
          0.089 + i * 0.074,
          0.115 + i * 0.074,
          brass,
          s > 0 ? -1.37 : PI - 1.37,
          s > 0 ? 1.37 : PI + 1.37,
          16,
        );
    }
    at(
      0,
      0.015,
      0.03,
      () => {
        dot(0, 0.008, 0, 1, butter, 48);
        dot(0, 0.011, 0, 0.924, marine, 48);
        for (let i = 0; i < 16; i++)
          at(0, 0, 0, () => diamond(0, 0.014, -0.806, 0.061, 0.092, brass), (i * tau) / 16);
        badge();
      },
      0,
      0,
      0.718,
    );
  });

  // The bathhouse eaves sweep up at the ends. Continuous glazed pans
  // under round ridge tiles, with turned brass heads at the drip line.
  function eave(w, h, z, depth, rise) {
    const n = ceil(w / 0.331);
    const lift = (x) => 0.187 * ((2 * x) / w) ** 8 * min(1, rise * 3);
    const slope = (t) => rise * (1 - t) ** 2;
    for (let i = 0; i < n; i++) {
      const x = w * (i / n - 0.5),
        u = x + w / n;
      let prior;
      const c = pick([0x155368, 0x225365, 0x1a6573, 0x266b73]);
      for (let j = 0; j <= 4; j++) {
        const t = j / 4;
        const edge = [x, u].map((a) =>
          vertex(
            a,
            h + lift(a) + slope(t),
            z + t * depth,
            [-Math.sign(a) * lift(a) * 3, 1, (2 * rise * (1 - t)) / depth],
            j === 0 ? pine : c,
            0.77 + 0.25 * t,
          ),
        );
        if (j) strip(prior, edge, false);
        prior = edge;
      }
      const line = seq(6, (j) => {
        const t = j * 0.2;
        return [x, h + lift(x) + slope(t), z + t * depth, 0.056, j === 5 ? jade : tile];
      });
      cane(line, 0.061, tile, 8);
      front(x, h + lift(x), z + depth + 0.004, () => {
        dot(0, 0, 0, 0.061, pine, 8);
        dot(0, 0.005, 0, 0.039, brass, 8);
      });
    }
    for (const [dh, dz, r, c] of [
      [-0.059, depth, 0.071, oak],
      [-0.127, depth - 0.041, 0.05, brass],
      [rise, 0, 0.093, pine],
      [rise + 0.066, 0, 0.034, brass],
    ])
      cane(
        seq(n + 1, (i) => {
          const x = w * (i / n - 0.5);
          return [x, h + dh + lift(x), z + dz];
        }),
        r,
        c,
      );
    for (const s of both) {
      const x = s * w * 0.494;
      at(x, h + rise + lift(x), z, finial, 0, 0, rise > 0.3 ? 0.73 : 0.45);
    }
  }

  // Three backlit screens tell one story, from dawn over the caldera
  // to a crimson sky. The ridges and strips of mist are cut into layers.
  function landscape(w, scene) {
    const sky = [0xf99b5b, 0xffbe5e, 0xf77c59][scene];
    flat(rect(0, 0, w, 1.93), 0, [sky, sky, butter, cream]);
    const sx = w * [-0.217, 0.15, 0.217][scene];
    dot(sx, 0.01, -0.322, 0.469, light, 36);
    dot(sx, 0.014, -0.322, 0.395, scene === 1 ? persimmon : chili, 36);
    const ridge = (profile, y, c, d) => {
      for (let j = 1; j < profile.length; j++) {
        const [x, z] = profile[j - 1],
          [u, v] = profile[j];
        flat(
          [
            [x, z],
            [u, v],
            [u, 0.956],
            [x, 0.956],
          ],
          y,
          [c, c, d, d],
        );
      }
    };
    ridge(
      seq(14, (i) => [(i / 13 - 0.5) * w, 0.053 + 0.23 * sin(i * 0.93 + 2 * scene) + jitter(0.121)]),
      0.021,
      0xdc6d46,
      0x914258,
    );
    const a = (1 - scene) * 0.146 * w;
    ridge(
      [
        [-w * 0.5, 0.618],
        [a - 0.89, 0.206],
        [a - 0.315, -0.339],
        [a - 0.236, -0.524],
        [a + 0.214, -0.545],
        [a + 0.463, -0.204],
        [a + 0.878, 0.181],
        [w * 0.5, 0.404],
      ],
      0.028,
      0x6b4052,
      pine,
    );
    flat(
      [
        [a - 0.216, -0.498],
        [a + 0.19, -0.523],
        [a + 0.772, 0.116],
        [a + 0.101, -0.278],
      ],
      0.032,
      red,
    );
    enamel(
      [
        [a - 0.36, -0.291],
        [a - 0.236, -0.524],
        [a + 0.214, -0.545],
        [a + 0.44, -0.219],
        [a + 0.204, -0.363],
        [a + 0.155, -0.298],
        [a + 0.011, -0.418],
        [a - 0.124, -0.345],
        [a - 0.096, -0.443],
      ],
      0.04,
      butter,
    );
    for (let i = 0; i < 6; i++) {
      const u = a - 0.038 * i * i * (scene === 2 ? -1 : 1),
        z = -0.583 - 0.061 * i;
      flat(oval(u, z, 0.072 + 0.056 * i, 0.055 + i * 0.005, 10), 0.05 + 0.003 * i, cream);
    }
    ridge(
      seq(15, (i) => [(i / 14 - 0.5) * w, 0.441 + 0.175 * cos(i * 0.834 + scene) + jitter(0.086)]),
      0.07,
      tile,
      pine,
    );
    for (const s of both) {
      for (let j = 0; j < 3; j++) {
        const x = (j === 1 ? 0.307 : 0.26) * s * w,
          z = 0.1 + j * 0.089 + s * 0.02;
        flat(rect(x, z, w * (0.31 - j * 0.068), 0.049, 0.021), 0.074, butter);
      }
      // Dark conifers dissolve into the foreground.
      for (let i = 0; i < 6; i++) {
        const x = s * w * (0.203 + 0.046 * i),
          h = 0.17 + 0.36 * (i / 6) + random() * 0.18;
        for (let j = 0; j < 3; j++) {
          const z = 0.877 - h * 0.23 * j;
          flat(
            [
              [x - h * 0.297, z],
              [x, z - 0.71 * h],
              [x + h * 0.297, z],
            ],
            0.078 + 0.003 * j,
            pine,
          );
        }
      }
    }
    for (let i = -1; i <= 1; i += 2) {
      bar(i * w * 0.413, 0.106, 0, 0.068, 1.93, cedar);
      bar(i * w * 0.37, 0.11, 0, 0.024, 1.93, copper);
    }
    for (const s of both) bar(0, 0.112, s * 0.883, w, 0.036, brass);
  }
  function timber(x, z, h) {
    at(x, 0, z, () => {
      mould(0, 0, 0.332, 0.393, 0.041, [
        [0, 0.088],
        [0.276, 0.088, basalt],
        [0.409, 0.026, slate],
        [0.446, 0.038, brass],
        [0.534, 0.012, plum],
        [h - 0.41, 0, red],
        [h - 0.356, 0.03, brass],
        [h - 0.283, 0.033, wine],
        [h - 0.181, 0.106, oak],
        [h - 0.11, 0.102, brass],
        [h, 0.135, cedar],
      ]);
      block(0.092, 0.554, 0.191, 0.041, h - 0.985, 0.024, chili);
    });
  }
  at(8, 0, 0, () => {
    block(0, -0.25, -0.17, 17.59, 3.407, 0.667, cedar);
    block(0, 0.106, 0.137, 17.43, 0.563, 0.156, wine);
    block(0, 0.623, 0.193, 17.494, 0.112, 0.208, brass);
    for (const [j, x, w] of [
      [0, -5.5, 6],
      [1, 0.5, 4],
      [2, 5.5, 4],
    ]) {
      front(x, 1.725, 0.169, () => landscape(w, j));
      for (const s of both) {
        block(x + s * (w / 2 - 0.033), 0.525, 0.298, 0.146, 2.254, 0.204, oak);
        at(x + s * (w / 2 - 0.395), 2.353, 0.574, lantern);
      }
    }
    for (const x of [-8.66, -2, 3, 8.33]) {
      timber(x, 0.217, 3.012);
      for (const s of both) block(x + s * 0.212, 0.625, 0.221, 0.108, 2.18, 0.297, copper);
    }
    block(0, 2.691, 0.212, 17.59, 0.238, 0.671, red);
    block(0, 2.762, 0.539, 17.59, 0.05, 0.058, brass);
    for (let i = -15; i <= 15; i++) block(i * 0.561, 2.864, 0.485, 0.185, 0.157, 0.53, oak, 0.016);
    eave(18.24, 3.096, -0.481, 1.295, 0.584);
    channel(17, 0.988, [-5.5, 0.5, 5.5]);
    for (const x of [-8.16, -2, 3, 8.15]) {
      rock(x, 0.112, 0.847, 0.536, 0.636, 0.894);
      spray(x, 0.472, 0.824, 0.531, true);
      for (const s of both) spray(x + s * 0.348, 0.214, 1.015, 0.354);
    }
  });

  // Rear edge of the middle screen is a second spring garden. Keep the
  // high ornament back from the sightline to the wells on row six.
  at(8, 0, 7, () => {
    channel(17, 0, [-6.5, -2.5, 0.5, 5]);
    block(0, -0.247, 0.966, 17, 1.297, 0.979, cedar);
    block(0, 0.142, 1.403, 16.978, 0.208, 0.159, plum);
    block(0, 0.36, 1.41, 16.991, 0.068, 0.139, brass);
    for (let i = 0; i < 17; i++) {
      const x = i - 8;
      front(x, 0.674, 1.458, () => {
        bar(0, 0.002, 0, 0.991, 0.482, red);
        // Nested bronze fans on a field of red lacquer.
        for (const s of both)
          for (let j = 0; j < 3; j++) {
            const r = 0.236 - 0.068 * j;
            arc(s * 0.249, 0.009, 0.169, r - 0.034, r, j === 2 ? persimmon : brass, PI, tau, 10);
          }
        diamond(0, 0.012, -0.073, 0.081, 0.124, butter);
      });
    }
    for (const x of [-8.448, -4, -1, 2, 8.263]) {
      block(x, 0.012, 1.083, 0.345, 1.169, 0.744, red, 0.031);
      block(x, 0.142, 1.13, 0.384, 0.23, 0.73, pine, 0.041);
      at(x, 0.771, 1.397, lantern, 0, 0, 0.771);
    }
    eave(17.41, 1.205, 0.543, 0.823, 0.22);
    for (const x of [-7.7, -3.91, -0.6, 2.247, 7.54]) {
      rock(x, 0.161, -0.02, 0.415, 0.463);
      spray(x, 0.431, 0.004, 0.348, true);
    }
  });

  // Gold fan crest and pendant bells above Flannery's carpet.
  at(leader.x, 0, 8, () => {
    for (const s of both) {
      timber(s * 1.776, 0.039, 1.978);
      at(s * 1.776, 2.039, 0.039, finial, 0, 0, 0.73);
      at(s * 1.482, 1.386, 0.232, lantern);
      cane(
        [
          [s * 1.783, 1.911, 0.18],
          [s * 1.476, 1.72, 0.209],
          [s * 1.07, 1.659, 0.24],
          [s * 0.714, 1.771, 0.23],
        ],
        0.038,
        brass,
      );
    }
    at(
      0,
      1.91,
      0.144,
      () => {
        for (let i = -4; i <= 4; i++)
          at(
            0,
            0,
            0,
            () => {
              flat(
                [
                  [-0.157, -1.171],
                  [0.157, -1.171],
                  [0.091, -0.636],
                  [-0.091, -0.636],
                ],
                0,
                i % 2 ? red : chili,
              );
              diamond(0, 0.011, -1.004, 0.091, 0.189, butter);
            },
            i * 0.287,
          );
        lathe(
          [
            [-0.138, 0.761, cedar],
            [0, 0.86, brass],
            [0.084, 0.867, ochre],
            [0.118, 0.808, butter],
            [0.144, 0.741, pine],
          ],
          40,
        );
        arc(0, 0.155, 0, 0.647, 0.681, brass, 0, tau, 40);
        at(0, 0.166, 0, badge, 0, 0, 0.821);
      },
      0,
      half - 0.244,
      0.862,
    );
  });

  // Bamboo and stone lanterns frame the cut sides of the hall. Keep
  // planting outside the playfield even along the free western edge.
  function bamboo(h) {
    const dx = jitter(0.184),
      dz = jitter(0.235);
    const nodes = ceil(h / 0.52),
      r = 0.043 + random() * 0.026;
    const row = [];
    for (let j = 0; j <= nodes; j++) {
      const t = j / nodes,
        x = t * dx,
        y = t * h,
        z = t * dz,
        w = r * (1 - 0.366 * t);
      if (j)
        row.push(
          [dx * (t - 0.051 / h), y - 0.051, dz * (t - 0.051 / h), w, 0x98b13b],
          [dx * (t - 0.04 / h), y - 0.04, dz * (t - 0.04 / h), w * 1.25, butter],
        );
      row.push([x, y, z, w * 1.1, 0x506c2e]);
      if (t > 0.43) {
        const a = random() * tau,
          X = x + cos(a) * 0.19,
          Z = z + sin(a) * 0.19;
        cane(
          [
            [x, y - 0.013, z],
            [X, y + 0.191, Z],
          ],
          0.018,
          0x59742c,
          5,
        );
        spray(X, y + 0.156, Z, 0.206 + random() * 0.153);
      }
    }
    cane(row, r, jade, 7);
  }
  function stoneLamp() {
    lathe(
      [
        [0, 0.286, basalt],
        [0.157, 0.266, slate],
        [0.241, 0.188, ash],
        [0.589, 0.106, slate],
        [0.67, 0.218, basalt],
        [0.734, 0.286, ash],
        [0.791, 0.207, ink],
        [1.055, 0.207, fire],
        [1.073, 0.334, pine],
        [1.135, 0.358, marine],
        [1.176, 0.217, tile],
        [1.295, 0.084, jade],
      ],
      8,
      1,
      false,
      PI / 8,
    );
    for (let i = 0; i < 8; i++) {
      const a = (tau * (i + 0.5)) / 8;
      block(0.206 * cos(a), 0.762, 0.206 * sin(a), 0.038, 0.307, 0.038, ink);
    }
    at(0, 1.312, 0, finial, 0, 0, 0.458);
  }
  at(8, -0.052, 9, () => {
    mould(0, 0, 18.24, 19.69, 0.271, [
      [-1.12, -0.241],
      [-0.876, -0.081, ink],
      [-0.754, -0.033, pine],
      [-0.641, -0.03, marine],
      [-0.598, 0.016, brass],
      [-0.422, 0.016, plum],
      [-0.276, -0.038, cedar],
    ]);
  });
  for (const s of both) {
    const x = 8 + s * 8.881;
    at(x, 0, 9, () => {
      block(0, -0.366, 0, 0.774, 0.458, 19.432, basalt, 0.084);
      block(s * 0.306, 0.086, 0, 0.173, 0.263, 19.233, cedar);
      block(-s * 0.333, -0.061, 0, 0.112, 0.29, 19.073, oak);
      bar(-s * 0.333, 0.233, 0, 0.046, 19.073, brass);
    });
    for (let i = 0; i < 35; i++) {
      const z = 0.015 + i * 0.529,
        u = x + 0.026 * s + jitter(0.054),
        r = 0.274 + random() * 0.099;
      rockAt(u, z, r);
      if (i % 8 === 3) {
        at(x, 0.118, z, stoneLamp);
      } else if ([1, 10, 17, 24, 30].includes(i)) {
        for (let j = -1; j <= 1; j++)
          at(x + s * (0.136 + jitter(0.093)), 0.163, z + j * 0.263, () => bamboo(1.062 + random() * 1.061));
      }
      if (i % 8 !== 3) at(x, 0.282, z, () => spray(0, 0, 0, 0.302 + random() * 0.139, random() < 0.49));
    }
  }
  function rockAt(x, z, r) {
    at(x, 0.051, z, () => {
      rock(0, 0, 0, r, r * (0.676 + random() * 0.55), 1.45);
      rock(jitter(0.193), 0, 0.223, r * 0.634, 0.247);
    });
  }

  // The near edge is cut below ankle height, including in front of
  // the pit at (10,18). Only the exit mat continues down the steps.
  for (const [a, b] of [
    [-1.198, gate - 1],
    [gate + 1, 17.198],
  ]) {
    const w = b - a;
    at((a + b) / 2, 0, 18.612, () => {
      mould(0, 0, w, 0.308, 0.056, [
        [-0.413, 0],
        [-0.336, 0, pine],
        [-0.274, 0, brass],
        [-0.076, 0, red],
        [0.008, 0, cedar],
        [0.094, -0.018, honey],
      ]);
      bar(0, 0.098, 0, w - 0.125, 0.146, red);
      bar(0, 0.101, 0, w - 0.127, 0.039, brass);
      const n = ceil(w / 1.04);
      for (let i = 0; i < n; i++) {
        const x = w * ((i + 0.5) / n - 0.5);
        diamond(x, 0.105, 0, 0.144, 0.094, marine);
        diamond(x, 0.11, 0, 0.066, 0.046, butter);
      }
    });
  }
  at(gate, 0, 18.5, () => {
    for (let j = 0; j < 3; j++) {
      const y = -j * 0.169,
        z = 0.126 + j * 0.24;
      block(0, y - 0.37, z, 2, 0.364, 0.259, basalt);
      bar(0, y, z, 1.744, 0.244, j ? wine : red);
      for (const s of both) bar(s * 0.821, y + 0.004, z, 0.047, 0.245, brass);
    }
  });
  for (const [key, { p, n, c, i }] of bins) {
    const g = new T.BufferGeometry();
    for (const [attr, data] of [
      ["position", p],
      ["normal", n],
      ["color", c],
    ])
      g.setAttribute(attr, new T.Float32BufferAttribute(data, 3));
    g.setIndex(i);
    const mesh = new T.Mesh(g, mat);
    mesh.name = "Upper baths " + key;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
}
