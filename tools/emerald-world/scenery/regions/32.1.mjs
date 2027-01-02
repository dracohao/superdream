// Route 119 • Weather Institute, upper forecasting room.
// ROM objects own the occupation, evacuation and gift sequence. Keep both
// populations mapped even when they're hidden or moved by the script.
export const name = "Weather Institute 2F";
export const indoor = true;
export const actors = {
  1: 3,
  2: 3,
  3: 7, // Aqua lookouts and Shelly
  4: 2,
  5: 8,
  6: 2, // workers and weather scientist
  7: 3,
  8: 7, // reinforcements
};

const { PI, cos, sin, abs, exp, min, max, hypot, floor } = Math;
const tau = 2 * PI,
  half = PI / 2,
  sides = [-1, 1];
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const clamp = (v) => max(0, min(1, v));
const ink = 0x17243c,
  navy = 0x193955,
  ocean = 0x12566a,
  pine = 0x106060;
const teal = 0x128785,
  jade = 0x28b39b,
  mist = 0x84dfcd,
  frost = 0xc3fff0;
const sky = 0x50bfde,
  blue = 0x296297,
  steel = 0x819ba7,
  silver = 0xc8dfdd;
const plum = 0x532539,
  mahogany = 0x8f422f,
  cedar = 0xbd663a,
  honey = 0xef9e50;
const brass = 0xc57a32,
  gold = 0xffbf48,
  gleam = 0xffe195,
  ivory = 0xfff5d7;
const wine = 0x9a2a43,
  red = 0xe53b39,
  poppy = 0xff6743,
  lemon = 0xffec57;

export default function forecastRoom({ T, root, map, random }) {
  const { width, height } = map;
  const mid = (width - 1) / 2,
    south = height - 0.5;
  const stair = map.warps.find((w) => w.to === "32.0");
  const pick = (a) => a[floor(random() * a.length)];
  const colors = new Map();
  function rgb(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const blend = (a, b, t) => rgb(a).clone().lerp(rgb(b), t);
  const light = (a, k) => rgb(a).clone().multiplyScalar(k);

  // Build in the compiler's five-tile sectors. One opaque surface throughout,
  // including the phosphors, enamel highlights and pools of reflected light.
  const sectors = new Map();
  const p = new T.Vector3(),
    normal = new T.Vector3();
  let origin = new T.Vector3(),
    rotation = new T.Quaternion(),
    batch;
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0) {
    const o = origin,
      q = rotation;
    origin = new T.Vector3(x, y, z).applyQuaternion(q).add(o);
    rotation = q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, "YXZ")));
    draw();
    origin = o;
    rotation = q;
  }
  const onTop = (x, y, z, draw, yaw = 0) => at(x, y, z, draw, yaw, -half);
  function begin(x, y, z) {
    p.set(x, y, z).applyQuaternion(rotation).add(origin);
    const key = floor((p.x + 0.5) / 5) + "," + floor((p.z + 0.5) / 5);
    if (!sectors.has(key)) sectors.set(key, { position: [], color: [], normal: [], index: [] });
    batch = sectors.get(key);
  }
  function vertex(c, x, y, z, nx = 0, ny = 0, nz = 1, k = 1) {
    p.set(x, y, z).applyQuaternion(rotation).add(origin);
    normal.set(nx, ny, nz).normalize().applyQuaternion(rotation);
    const col = rgb(c);
    const glint =
      c === brass || c === steel || c === silver
        ? 0.34 * max(0, normal.x * 0.55 + normal.y * 0.5 + normal.z * 0.67) ** 12
        : 0;
    const shade = k * (0.96 + 0.06 * normal.y);
    batch.position.push(p.x, p.y, p.z);
    batch.normal.push(normal.x, normal.y, normal.z);
    batch.color.push(
      col.r * shade + glint,
      col.g * shade + glint,
      col.b * (0.09 + 0.91 * shade) + glint * 0.91,
    );
    return batch.position.length / 3 - 1;
  }
  const quad = (a, b, c, d) => batch.index.push(a, b, c, a, c, d);
  function connect(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      quad(a[i], a[j], b[j], b[i]);
    }
  }
  function cap(center, row, reverse = false) {
    for (let i = 0; i < row.length; i++) {
      const a = row[i],
        b = row[(i + 1) % row.length];
      if (reverse) batch.index.push(center, b, a);
      else batch.index.push(center, a, b);
    }
  }
  function finish() {
    const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.66 });
    for (const [key, b] of sectors) {
      const g = new T.BufferGeometry();
      for (const attr of ["position", "normal", "color"])
        g.setAttribute(attr, new T.Float32BufferAttribute(b[attr], 3));
      g.setIndex(b.index);
      const mesh = new T.Mesh(g, material);
      mesh.name = "Forecast room • " + key;
      mesh.receiveShadow = mesh.castShadow = true;
      root.add(mesh);
    }
  }

  // Rounded perimeter, starting at the south tangent and turning east.
  function edge(w, d, r, steps) {
    r = min(w * 0.49, d * 0.49, r);
    const row = [];
    for (let i = 0; i < 4; i++)
      for (let j = 0; j <= steps; j++) {
        const a = half * (i + j / steps),
          u = sin(a),
          v = cos(a);
        row.push([
          (i < 2 ? 1 : -1) * (w / 2 - r) + r * u,
          (i === 0 || i === 3 ? 1 : -1) * (d / 2 - r) + r * v,
          u,
          v,
        ]);
      }
    return row;
  }
  function slab(c, x, y, z, w, h, d, r = 0.06, bevel = 0.032) {
    begin(x, y, z);
    const profile = edge(w, d, r, r > 0.23 ? 4 : r > 0.085 ? 3 : 1);
    const b = min(bevel, h * 0.4, r * 0.72, w * 0.19, d * 0.19);
    const row = (dy, t, ny, k) =>
      profile.map(([a, f, u, v]) =>
        vertex(c, x + a - t * u, y + dy, z + f - t * v, ny ? 0 : u, ny, ny ? 0 : v, k),
      );
    const bottom = row(-h / 2, b, -1, 0.56),
      base = row(b - h / 2, 0, 0, 0.73);
    const lip = row(h / 2 - b, 0, 0, 0.99),
      surface = row(h / 2, b, 1, 1.12);
    connect(bottom, base);
    connect(base, lip);
    connect(lip, surface);
    cap(vertex(c, x, y - h / 2, z, 0, -1, 0, 0.52), bottom, true);
    cap(vertex(c, x, y + h / 2, z, 0, 1, 0), surface);
  }
  const panel = (c, x, y, z, w, h, d, r) => at(x, y, z, () => slab(c, 0, 0, 0, w, d, h, r), 0, half);
  // Continuous turns for instrument bodies, handles and ceramic vessels.
  // Each entry specifies height, radius and the colour up to that ring.
  function turn(x, y, z, profile, n = 12) {
    begin(x, y, z);
    const dir = range(n, (i) => [sin((i * tau) / n), cos((i * tau) / n)]);
    for (let i = 1; i < profile.length; i++) {
      const [h, r] = profile[i - 1],
        [a, b, c] = profile[i];
      const row = (dy, s, k) =>
        dir.map(([u, v]) => vertex(c, x + s * u, y + dy, z + s * v, u * (a - h), r - b, v * (a - h), k));
      connect(row(h, r, 0.79), row(a, b, 1.08));
    }
    for (const [j, sign] of [
      [0, -1],
      [profile.length - 1, 1],
    ]) {
      const [h, r, c = profile[1][2]] = profile[j];
      cap(
        vertex(c, x, y + h, z, 0, sign, 0),
        dir.map(([u, v]) => vertex(c, x + r * u, y + h, z + r * v, 0, sign, 0)),
        sign < 0,
      );
    }
  }
  const drum = (c, x, y, z, r, h, n) =>
    turn(
      x,
      y,
      z,
      [
        [-h / 2, r],
        [h / 2, r, c],
      ],
      n,
    );
  function rod(c, a, b, r, n = 7) {
    const d = new T.Vector3(...b).sub(new T.Vector3(...a));
    const o = origin,
      q = rotation,
      len = d.length();
    origin = new T.Vector3(...a).applyQuaternion(q).add(o);
    rotation = q
      .clone()
      .multiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()));
    drum(c, 0, len * 0.5, 0, r, len, n);
    origin = o;
    rotation = q;
  }
  function oval(c, x, y, z, w, h = w, d = w, n = 9) {
    begin(x, y, z);
    const stacks = max(4, Math.ceil(n * 0.5));
    let prev;
    for (let i = 1; i < stacks; i++) {
      const a = (PI * i) / stacks - half,
        v = sin(a);
      const row = range(n, (j) => {
        const u = sin((tau * j) / n) * cos(a),
          f = cos((tau * j) / n) * cos(a);
        return vertex(c, x + w * u, y + h * v, z + d * f, u / w, v / h, f / d, 0.93 + 0.25 * v);
      });
      if (prev) connect(prev, row);
      else cap(vertex(c, x, y - h, z, 0, -1, 0, 0.63), row, true);
      prev = row;
    }
    cap(vertex(c, x, y + h, z, 0, 1, 0, 1.18), prev);
  }

  // Front-facing inlay. Local +Y is north when laid on a horizontal surface.
  function shape(c, points, z) {
    begin(...points[0], z);
    const row = points.map(([x, y], i) => vertex(Array.isArray(c) ? c[i] : c, x, y, z));
    const tri = T.ShapeUtils.triangulateShape(
      points.map(([x, y]) => new T.Vector2(x, y)),
      [],
    );
    for (const [i, j, k] of tri) batch.index.push(row[i], row[j], row[k]);
  }
  function patch(c, x, y, z, w, h, r = 0, top = c) {
    begin(x, y, z);
    const sample = (u, v) => vertex(c === top ? c : blend(c, top, 0.5 + v / h), x + u, y + v, z);
    if (!r) {
      quad(sample(-w / 2, -h / 2), sample(w / 2, -h / 2), sample(w / 2, h / 2), sample(-w / 2, h / 2));
      return;
    }
    const row = edge(w, h, r, r > 0.18 ? 4 : 2).map(([u, v]) => sample(u, -v));
    cap(sample(0, 0), row);
  }
  function border(c, x, y, z, w, h, r, t) {
    begin(x, y, z);
    const outline = edge(w, h, r, 4);
    const row = (k) => outline.map(([a, b, u, v]) => vertex(c, x + a - k * u, y - b + k * v, z));
    connect(row(0), row(t));
  }
  function arc(c, x, y, z, r, t = r, start = 0, end = tau, n = 24) {
    begin(x, y, z);
    if (r < 0.1) n = min(n, 10);
    const solid = t >= r,
      center = solid && vertex(c, x, y, z);
    let prev;
    for (let i = 0; i <= n; i++) {
      const a = start + ((end - start) * i) / n,
        u = cos(a),
        v = sin(a);
      const j = vertex(c, x + r * u, y + r * v, z);
      if (!solid) vertex(c, x + (r - t) * u, y + (r - t) * v, z);
      if (i > 0) {
        if (solid) batch.index.push(center, prev, j);
        else quad(prev, j, j + 1, prev + 1);
      }
      prev = j;
    }
  }
  // Mitered ribbons for isobars, waves, charts and the eye of the storm.
  function stroke(c, points, t, z) {
    begin(...points[0].slice(0, 2), z);
    const dirs = points.slice(1).map(([x, y], i) => {
      const u = x - points[i][0],
        v = y - points[i][1],
        l = hypot(u, v);
      return [v / l, -u / l];
    });
    points.forEach(([x, y, size = t], i) => {
      const a = dirs[i - 1] ?? dirs[0],
        b = dirs[i] ?? dirs.at(-1);
      const s = (0.5 * size) / max(0.54, 1 + a[0] * b[0] + a[1] * b[1]);
      const u = (a[0] + b[0]) * s,
        v = (a[1] + b[1]) * s;
      const k = vertex(c, x + u, y + v, z);
      vertex(c, x - u, y - v, z);
      if (i) quad(k - 2, k, k + 1, k - 1);
    });
  }

  // The pale terrazzo carries soft shadows right up to each solid footprint.
  // Warm stripes from the high clerestory run across the cooler stone.
  function deck() {
    slab(ink, mid, -0.48, 5.21, 20.82, 0.42, 11.32, 0.48, 0.1);
    slab(brass, mid, -0.295, 5.21, 20.88, 0.082, 11.37, 0.46);
    slab(ocean, mid, -0.162, 5.71, 20.92, 0.219, 10.42, 0.45);
    slab(mahogany, mid, -0.068, 5.71, 20.64, 0.119, 10.408, 0.26);
    for (const [a, b] of [
      [-0.85, stair.x - 2 / 3],
      [stair.x + 2 / 3, width - 0.15],
    ])
      slab(ocean, (a + b) / 2, -0.154, 0.04, b - a, 0.25, 1.156, 0.065);
    const bases = [];
    for (let z = 0; z < height; z++) for (let x = 0; x < width; x++) if (map.solid(x, z)) bases.push([x, z]);
    const N = 6;
    function stone(x, z) {
      let dist = min(x + 0.58, width - 0.42 - x, south + 0.05 - z);
      for (const [a, b] of bases) {
        const u = max(0, abs(x - a) - 0.39),
          v = max(0, abs(z - b) - 0.4);
        if (u < dist && v < dist) dist = min(dist, hypot(u, v));
      }
      const wash =
        0.5 + 0.23 * cos(x * 1.08 + z * 0.49) + 0.16 * sin(z * 2 - x * 0.27) + 0.08 * sin(x * 6 + z * 3);
      const stripe = clamp(1.36 - abs(sin(0.72 * (x + z * 1.34))) * 1.94);
      const sun = stripe * clamp(0.86 - 0.077 * abs(x - 11) - 0.071 * abs(z - 6));
      const c = blend(0xb4c9c9, 0xffe6be, 0.12 + 0.54 * wash + 0.26 * sun);
      c.multiplyScalar(
        (1 - 0.48 * exp(-dist * 4.4) - 0.12 * exp(-dist * 1.6)) *
          (0.94 + 0.18 * sun + 0.021 * cos(x * 37 - z * 21) + 0.016 * sin(z * 35 + x * 63)),
      );
      return c;
    }
    for (let i = 0; i < width; i += 5)
      for (let j = 0; j < height; j += 5) {
        const n = min(width - i, 5) * N,
          m = min(height - j, 5) * N;
        begin(i, 0, j);
        for (let b = 0; b <= m; b++)
          for (let a = 0; a <= n; a++) {
            const x = i - 0.5 + a / N,
              z = j - 0.5 + b / N;
            const p = vertex(stone(x, z), x, 0, z, 0, 1, 0);
            const shaft = z <= stair.z - 0.5 && abs(x - 0.5 / N - stair.x) < 2 / 3;
            if (a && b && !shaft) quad(p - n - 2, p - 1, p, p - n - 1);
          }
      }
    // Pairs of fine brass expansion joints and occasional shell chips.
    onTop(mid, 0.002, 5, () => {
      border(ocean, 0, -0.57, 0, 19.91, 9.78, 0.38, 0.116);
      border(brass, 0, -0.57, 0.002, 19.6, 9.47, 0.34, 0.022);
      for (let i = 0; i < 580; i++) {
        const x = (random() - 0.5) * 19.32,
          v = (random() - 0.5) * 10.15;
        if (map.solid(Math.round(x + mid), Math.round(5 - v))) continue;
        const r = 0.008 + 0.026 * random() ** 2;
        shape(
          blend(stone(x + mid, 5 - v), i % 3 ? ivory : teal, 0.22),
          [
            [x - r, v],
            [x + r * 0.3, v + r * 0.65],
            [x + r, v - r * 0.51],
            [x - r * 0.45, v - r * 0.48],
          ],
          0,
        );
      }
    });
  }

  // The Institute's mark: sun breaking through three curled streamlines.
  function sunburst(x, y, z, r, col, ray) {
    arc(col, x, y, z, r);
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      stroke(
        ray,
        [
          [x + 1.17 * r * cos(a), y + 1.17 * r * sin(a), 0.19 * r],
          [x + 1.52 * r * cos(a), y + 1.52 * r * sin(a), 0.105 * r],
        ],
        0,
        z,
      );
    }
  }
  function windMark(x, y, z, s, c) {
    at(x, y, z, () => {
      sunburst(0.05, 0.18, 0, s * 0.33, gold, gleam);
      for (let i = 0; i < 3; i++) {
        const a = 0.73 * s - i * 0.12 * s,
          h = -i * 0.151 * s;
        const line = range(22, (j) => {
          const f = j / 21;
          return [
            a * (f * 2 - 1),
            h + s * (0.096 * sin(f * tau + 0.74) + 0.075),
            s * (0.025 + 0.09 * sin(PI * f)),
          ];
        });
        stroke(c, line, 0, 0.005);
      }
    });
  }
  function compass() {
    // The east landing and the cross-aisle are entirely flush. No props in
    // the 15→19 / 19→16 sightlines or north and south of the x=10 lookout.
    onTop(17.22, 0.0015, 6, () => {
      const sea = 0x528e92,
        mint = 0x91c2ae;
      arc(sea, 0, 0, 0, 1.92, 0.05, 0, tau, 80);
      arc(mint, 0, 0, 0, 1.795, 1.795, 0, tau, 72);
      arc(ivory, 0, 0, 0.0015, 1.74, 0.028, 0, tau, 72);
      arc(sea, 0, 0, 0.0015, 1.23, 0.042, 0, tau, 56);
      for (let i = 0; i < 32; i++)
        at(
          0,
          0,
          0.003,
          () => {
            if (i % 4 === 0) {
              const y = i % 8 ? 1.47 : 1.842;
              shape(
                i % 8 ? sea : ocean,
                [
                  [-0.23, 0.93],
                  [0, y],
                  [0, 1.07],
                ],
                0,
              );
              shape(
                ivory,
                [
                  [0.23, 0.93],
                  [0, y],
                  [0, 1.07],
                ],
                0,
              );
            } else patch(i % 2 ? sea : ivory, 0, 1.598, 0, 0.041, i % 2 ? 0.107 : 0.158);
          },
          0,
          0,
          (tau * i) / 32,
        );
      arc(gleam, 0, 0, 0.0045, 1.107, 0.092, 0, tau, 52);
      arc(pine, 0, 0, 0.0045, 1.02, 1.02, 0, tau, 52);
      windMark(0, -0.04, 0.0062, 1.1, ivory);
    });
    // Amber sight marks frame Shelly at the one-cell gap in the partition.
    // The red runner runs out into the aisle on both sides of that gap.
    onTop(4, 0.0015, 6, () => {
      const ends = [
        [-2.28, -0.59],
        [2.87, -0.59],
        [3.45, 0],
        [2.87, 0.59],
        [-2.28, 0.59],
        [-2.87, 0],
      ];
      shape(wine, ends, 0);
      shape(
        red,
        ends.map(([x, y]) => [x * 0.961, y * 0.84]),
        0.0015,
      );
      for (const s of sides) {
        stroke(
          gleam,
          [
            [-2.68, 0],
            [-2.248, s * 0.451],
            [2.818, s * 0.451],
            [3.265, 0],
          ],
          0.038,
          0.003,
        );
        for (let i = 0; i < 5; i++) {
          const x = s * (1.11 + i * 0.218);
          shape(
            i % 2 ? gold : gleam,
            [
              [x, 0.17],
              [x + 0.093, 0],
              [x, -0.17],
              [x - 0.093, 0],
            ],
            0.003,
          );
        }
      }
      arc(wine, 0, 0, 0.0045, 0.866, 0.866, 0, tau, 40);
      arc(gleam, 0, 0, 0.006, 0.805, 0.053, 0, tau, 40);
      arc(0xf35c37, 0, 0, 0.006, 0.71, 0.71, 0, tau, 36);
      for (let i = 0; i < 8; i++)
        at(
          0,
          0,
          0.0075,
          () => {
            shape(
              gleam,
              [
                [-0.084, 0.395],
                [0, 0.66],
                [0.084, 0.395],
              ],
              0,
            );
          },
          0,
          0,
          (tau * i) / 8,
        );
      arc(wine, 0, 0, 0.0075, 0.364);
      arc(gold, 0, 0, 0.009, 0.265);
    });
    for (const x of [8.5, 13.5])
      for (const z of [4, 8])
        onTop(x, 0.003, z, () => {
          border(0x719793, 0, 0, 0, 2.46, 3.39, 0.325, 0.065);
          border(ivory, 0, 0, 0.002, 2.304, 3.233, 0.285, 0.03);
          for (const s of sides)
            for (const t of sides) patch(brass, s * 1.19, t * 1.03, 0.003, 0.092, 0.276, 0.03);
        });
  }

  // Folded fronds and little coral flower spikes soften the machined edges.
  function foliage(x, y, z, s, bloom = false, outward = 0) {
    for (let i = 0; i < 17; i++) {
      const f = i / 17,
        a = 2.4 * i;
      const len = (0.56 - 0.31 * f) * (0.76 + random() * 0.24) * s * (1 + 0.42 * min(0, outward * sin(a)));
      const h = (0.09 + 0.72 * f + random() * 0.19) * s,
        w = (0.078 + random() * 0.055) * s;
      const c = pick([0x258564, 0x69b346, 0x9dc539, 0x146e58, 0x359855]);
      at(
        x,
        y,
        z,
        () => {
          begin(0, 0, 0);
          const spine = range(6, (j) => {
            const t = j / 5,
              b = 0.255 * s * sin(t * PI);
            const v = t * h + b,
              u = len * (t * 0.5 + 0.5 * t * t);
            const slope = h + 0.255 * PI * s * cos(t * PI);
            const k = vertex(blend(c, lemon, 0.18), 0, v, u, 0, len * (t + 0.5), -slope, 0.52 + 0.75 * t);
            if (j > 0 && j < 5)
              for (const side of sides) {
                const wj = w * sin(t * PI) ** 0.8;
                vertex(
                  c,
                  side * wj,
                  v - wj * 0.34,
                  u + wj * 0.18,
                  side * 0.29 * s,
                  len * (t + 0.5),
                  -slope,
                  0.44 + 0.89 * t,
                );
              }
            return k;
          });
          for (const a of [1, 2]) {
            for (let j = 1; j <= 5; j++) {
              const b = spine[j - 1],
                d = spine[j];
              const row = [b, d];
              if (j !== 5) row.push(d + a);
              if (j !== 1) row.push(b + a);
              if (a === 1) row.reverse();
              if (row.length === 4) quad(...row);
              else batch.index.push(...row);
            }
          }
        },
        a,
      );
    }
    if (bloom)
      for (let i = 0; i < 3; i++) {
        const a = i * 2.4,
          u = x + cos(a) * s * 0.22,
          v = z + sin(a) * s * 0.22,
          h = y + (0.54 + 0.19 * random()) * s;
        rod(0x649f42, [x, y, z], [u, h, v], 0.014 * s, 5);
        for (let j = 0; j < 5; j++) {
          const b = (tau * j) / 5;
          oval(
            i === 1 ? gold : poppy,
            u + 0.074 * s * cos(b),
            h + 0.047 * s * sin(b),
            v + 0.049 * s * sin(b),
            0.065 * s,
            0.061 * s,
            0.066 * s,
            6,
          );
        }
        oval(gleam, u, h + 0.04 * s, v - 0.028 * s, 0.052 * s, 0.052 * s, 0.052 * s, 6);
      }
  }
  function planter(x, y, z, s, flowers) {
    turn(x, y, z, [
      [0, 0.23 * s],
      [0.33 * s, 0.32 * s, teal],
      [0.37 * s, 0.35 * s, brass],
      [0.425 * s, 0.345 * s, ivory],
      [0.432 * s, 0.286 * s, plum],
    ]);
    foliage(x, y + 0.42 * s, z, s, flowers);
  }

  function lamp(x, y, z, s = 1) {
    panel(mahogany, x, y, z, 0.32 * s, 0.67 * s, 0.14 * s, 0.15 * s);
    panel(gold, x, y, z + 0.074 * s, 0.26 * s, 0.596 * s, 0.115 * s, 0.123 * s);
    panel(light(ivory, 1.94), x, y, z + 0.147 * s, 0.181 * s, 0.446 * s, 0.136 * s, 0.087 * s);
    for (const a of sides)
      slab(brass, x, y + a * 0.188 * s, z + 0.187 * s, 0.236 * s, 0.051 * s, 0.111 * s, 0.023 * s);
  }
  function shell() {
    for (const [x, w, z] of [
      [1.615, 4.53, -0.916],
      [10.025, 11.89, 0],
      [19.103, 1.594, 0],
    ])
      at(x, 0, z, () => {
        panel(ocean, 0, 1.78, 0.248, w, 3.72, 0.58, 0.148);
        panel(0xf1cd97, 0, 1.92, 0.549, w - 0.045, 3.397, 0.1, 0.099);
        panel(pine, 0, 0.644, 0.636, w - 0.05, 1.33, 0.106, 0.048);
        slab(cedar, 0, 1.301, 0.658, w, 0.136, 0.231);
        slab(gold, 0, 3.593, 0.41, w + 0.032, 0.111, 0.784);
        slab(navy, 0, 3.74, 0.408, w + 0.091, 0.242, 0.876, 0.132);
        slab(teal, 0, 3.887, 0.408, w + 0.098, 0.1, 0.896, 0.123);
        onTop(0, 3.94, 0.408, () => {
          border(pine, 0, 0, 0, w - 0.086, 0.664, 0.106, 0.053);
          border(mist, 0, 0, 0.003, w - 0.208, 0.536, 0.092, 0.017);
          for (const s of sides)
            for (const t of sides) arc(gold, s * (w / 2 - 0.23), t * 0.154, 0.006, 0.041);
          for (let i = -floor(w * 0.5 - 0.59); i <= floor(w * 0.5 - 0.59); i++) {
            for (let j = -3; j <= 3; j++) patch(pine, i + j * 0.089, 0, 0.006, 0.041, 0.29, 0.019);
          }
        });
      });
    // Close the deeper window bay on both returns and below its sill.
    for (const [x, z, w, d] of [
      [-0.639, 0.03, 0.379, 1.566],
      [3.948, 0.066, 0.778, 1.808],
      [19.631, 0.49, 0.389, 0.518],
    ]) {
      slab(ocean, x, 1.873, z, w, 3.815, d, 0.139);
      slab(gold, x, 3.816, z, w + 0.028, 0.095, d + 0.018, 0.091);
      slab(teal, x, 3.908, z, w + 0.05, 0.126, d + 0.056, 0.107);
    }
    slab(pine, 1.492, 0.59, 0.059, 4.109, 1.194, 0.804);
    slab(cedar, 1.492, 1.182, 0.083, 4.152, 0.116, 0.806);
    // Rail height follows the cutaway towards the camera.
    for (const side of sides) {
      const x = mid + side * (width / 2 + 0.149);
      slab(navy, x, 0.235, 5.494, 0.334, 0.56, 10.297, 0.122);
      slab(cedar, x, 0.521, 5.494, 0.381, 0.117, 10.32, 0.09);
      slab(honey, x, 0.59, 5.494, 0.349, 0.063, 10.334, 0.077);
      slab(gold, x - side * 0.165, 0.426, 5.53, 0.043, 0.041, 10.22, 0.018);
      for (let i = 0; i < 6; i++) {
        const z = 0.875 + 1.872 * i;
        turn(
          x,
          0,
          z,
          [
            [0, 0.205],
            [0.504, 0.177, pine],
            [0.564, 0.216, brass],
            [0.632, 0.212, gold],
            [0.697, 0.194, ocean],
            [0.73, 0.157, teal],
          ],
          8,
        );
        if (i > 0 && i !== 3)
          foliage(x + side * 0.058, 0.701, z, i === 5 ? 0.721 : 0.63, i === 1 || i === 5, side);
      }
      for (let i = 0; i < 3; i++) {
        const h = 3.348 - 0.863 * i;
        slab(ocean, x, h * 0.5, 0.908 + 0.444 * i, 0.39, h, 0.446, 0.064);
        slab(brass, x, h, 0.908 + 0.444 * i, 0.416, 0.085, 0.456, 0.056);
      }
    }
    slab(navy, mid, 0.067, south + 0.12, 20.488, 0.215, 0.269, 0.108);
    slab(cedar, mid, 0.182, south + 0.12, 20.52, 0.089, 0.282, 0.102);
    slab(gold, mid, 0.231, south + 0.12, 20.36, 0.028, 0.056, 0.016);
    for (const x of [1, 4, 8.5, 13.5, 17]) {
      slab(ocean, x, 0.18, south + 0.12, 1.17, 0.259, 0.36, 0.126);
      for (const t of sides) slab(brass, x + t * 0.479, 0.216, south + 0.12, 0.059, 0.24, 0.39, 0.027);
      for (let j = -1; j <= 1; j++) patch(mist, x + j * 0.22, 0.179, south + 0.306, 0.138, 0.039, 0.017);
    }
  }

  function descent({ x, z }) {
    // Keep the entire (17,1) tile level. Only the vanishing stairs behind its
    // north edge drop away. Both rails terminate inside the solid cheeks.
    at(x, 0, z, () => {
      // Two solid plinths close the gaps between the archive and the returns.
      for (const s of sides) {
        const u = s * 2;
        turn(u, 0, 0.047, [
          [0, 0.402],
          [0.107, 0.439, navy],
          [0.18, 0.406, brass],
          [0.266, 0.354, teal],
          [0.583, 0.378, ocean],
          [0.638, 0.431, gold],
          [0.703, 0.42, cedar],
        ]);
        planter(u, 0.707, 0.047, 0.912, true);
        panel(mahogany, u, 2.49, -0.324, 0.812, 1.76, 0.124, 0.237);
        panel(teal, u, 2.49, -0.251, 0.742, 1.682, 0.095, 0.231);
        patch(ink, u, 2.49, -0.198, 0.613, 1.502, 0.177);
        for (let i = 0; i < 3; i++) {
          const v = 2.945 - i * 0.445;
          arc(brass, u, v, -0.187, 0.197);
          oval([poppy, gold, mist][i], u, v, -0.177, 0.159, 0.159, 0.086);
          oval(ivory, u + 0.057, v + 0.072, -0.113, 0.043, 0.037, 0.016, 7);
        }
      }
      panel(ink, 0, 1.64, -1.487, 2.62, 3.43, 0.16, 0.216);
      panel(navy, 0, 1.53, -1.371, 2.079, 3.085, 0.08, 0.245);
      for (const s of sides) {
        const u = s * 1.13;
        slab(pine, u, 1.623, -0.506, 0.796, 3.29, 1.824, 0.136, 0.069);
        slab(teal, u, 1.56, 0.356, 0.623, 3.196, 0.144, 0.07);
        for (const y of [0.131, 0.288, 2.76, 2.89])
          slab(y === 0.288 || y === 2.76 ? gold : navy, u, y, -0.494, 0.824, 0.112, 1.876);
        for (const t of sides) slab(mist, u + 0.245 * t, 1.542, 0.432, 0.041, 2.29, 0.038, 0.018);
        lamp(u, 2.026, 0.385, 0.844);
        rod(brass, [s * 0.656, 0.39, -1.369], [s * 0.656, 0.758, 0.379], 0.048);
        for (const v of [-0.48, 0.37]) drum(brass, s * 0.656, 0.325, v, 0.046, 0.714);
        oval(gold, s * 0.656, 0.77, 0.379, 0.086);
        slab(ocean, u, 3.219, -0.014, 0.766, 0.117, 0.849, 0.134);
        slab(brass, u, 3.293, -0.014, 0.703, 0.052, 0.793, 0.125);
        slab(teal, u, 3.358, -0.014, 0.626, 0.086, 0.721, 0.107);
      }
      for (let i = 0; i < 6; i++) {
        const k = (i + 1) / 6,
          v = -1.261 + 0.139 * i,
          h = -0.044 * (6 - i);
        slab(blend(ink, steel, k * k), 0, h - 0.031, v, 1.442, 0.062, 0.14, 0.012);
        slab(blend(ocean, ivory, k * k), 0, h + 0.003, v + 0.052, 1.403, 0.008, 0.028, 0.005);
      }
      slab(navy, 0, 3.258, -1.211, 3.243, 0.674, 1.342, 0.161, 0.09);
      slab(gold, 0, 3.623, -1.211, 3.278, 0.09, 1.39, 0.102);
      slab(teal, 0, 3.735, -1.211, 3.305, 0.163, 1.409, 0.105);
      onTop(0, 3.819, -1.211, () => {
        border(pine, 0, 0, 0, 3.094, 1.168, 0.124, 0.047);
        windMark(0, -0.066, 0.003, 0.918, ivory);
        for (const s of sides)
          for (let i = -1; i <= 1; i++)
            patch(mist, s * 1.112, i * 0.139, 0.004, i === 0 ? 0.547 : 0.372, 0.041, 0.016);
      });
      // Project the tilted destination plate clear of the lintel's lip.
      at(
        0,
        3.017,
        -0.36,
        () => {
          panel(brass, 0, 0, 0.008, 1.94, 0.797, 0.194, 0.214);
          patch(ink, 0, 0, 0.11, 1.821, 0.703, 0.177);
          stroke(
            mist,
            [
              [-0.704, 0.038],
              [-0.498, -0.154],
              [-0.292, 0.038],
            ],
            0.077,
            0.12,
          );
          stroke(
            mist,
            [
              [-0.498, -0.143],
              [-0.498, 0.211],
            ],
            0.079,
            0.12,
          );
          stroke(
            ivory,
            [
              [-0.097, 0.111],
              [0.033, 0.21],
              [0.033, -0.2],
            ],
            0.071,
            0.12,
          );
          patch(ivory, 0.031, -0.2, 0.121, 0.29, 0.062);
          stroke(
            ivory,
            [
              [0.371, -0.226],
              [0.371, 0.198],
              [0.693, 0.198],
            ],
            0.071,
            0.12,
          );
          patch(ivory, 0.514, 0.023, 0.122, 0.283, 0.07);
        },
        0,
        -0.52,
      );
      onTop(0, 0.003, 1.13, () => {
        patch(ocean, 0, 0, 0, 1.398, 1.131, 0.155);
        border(jade, 0, 0, 0.003, 1.31, 1.05, 0.118, 0.056);
        for (const v of [-0.196, 0.079])
          stroke(
            gleam,
            [
              [-0.295, v],
              [0, v + 0.164],
              [0.295, v],
            ],
            0.078,
            0.006,
          );
      });
    });
  }

  function dial(x, y, z, r, needle) {
    arc(brass, x, y, z, r);
    arc(gleam, x, y, z + 0.006, r * 0.921);
    arc(ink, x, y, z + 0.011, r * 0.819);
    arc(mist, x, y, z + 0.016, r * 0.69, r * 0.095, -0.589, 3.721);
    arc(poppy, x, y, z + 0.018, r * 0.69, r * 0.095, -0.589, 0.52, 8);
    for (let i = 0; i <= 10; i++) {
      const a = -0.589 + i * 0.431,
        u = cos(a) * r,
        v = sin(a) * r;
      stroke(
        ivory,
        [
          [x + 0.732 * u, y + 0.732 * v],
          [x + (i % 2 ? 0.588 : 0.49) * u, y + (i % 2 ? 0.588 : 0.49) * v],
        ],
        r * 0.061,
        z + 0.022,
      );
    }
    stroke(
      gold,
      [
        [x - r * 0.23 * cos(needle), y - r * 0.23 * sin(needle), r * 0.134],
        [x + r * 0.696 * cos(needle), y + r * 0.696 * sin(needle), r * 0.034],
      ],
      0,
      z + 0.027,
    );
    arc(ivory, x, y, z + 0.03, r * 0.112);
  }
  function trace(x, y, z, w, h, c, phase) {
    const data = range(27, (i) => {
      const t = i / 26;
      return [
        x + w * (t - 0.5),
        y + h * (0.25 * sin(11 * t + phase) + 0.13 * cos(33 * t) + 0.09 * sin(19 * t + phase)),
      ];
    });
    patch(ink, x, y, z, w + 0.06, h + 0.051, 0.044);
    for (const s of sides) patch(ocean, x, y + s * h * 0.22, z + 0.003, w, 0.012);
    stroke(c, data, 0.016, z + 0.008);
    arc(gleam, ...data.at(-1), z + 0.012, 0.024);
  }
  function coast() {
    // Layered shallows, plateau, ridges and a summit crater. Small outlying
    // islands on the right leave an ocean basin for the live-looking echo.
    const land = [
      [-2.31, 0.63],
      [-2.04, 0.922],
      [-1.672, 0.851],
      [-1.297, 1.005],
      [-1.089, 0.842],
      [-0.93, 0.925],
      [-0.708, 0.792],
      [-0.454, 0.876],
      [-0.391, 0.693],
      [-0.046, 0.64],
      [0.057, 0.52],
      [0.298, 0.629],
      [0.552, 0.414],
      [0.467, 0.26],
      [0.273, 0.169],
      [0.193, -0.068],
      [-0.063, -0.011],
      [-0.151, 0.203],
      [-0.312, 0.168],
      [-0.325, -0.102],
      [-0.61, -0.194],
      [-0.811, -0.095],
      [-1.013, -0.19],
      [-1.043, -0.386],
      [-1.217, -0.408],
      [-1.375, -0.282],
      [-1.51, -0.417],
      [-1.401, -0.544],
      [-1.644, -0.739],
      [-1.888, -0.686],
      [-1.929, -0.859],
      [-2.176, -0.953],
      [-2.293, -0.821],
      [-2.111, -0.585],
      [-2.153, -0.32],
      [-2.01, -0.16],
      [-2.065, 0.123],
      [-2.311, 0.203],
    ];
    for (const [i, s, c] of [
      [0, 1.093, 0x177893],
      [1, 1.034, 0x5de2c5],
      [2, 1, 0x23a78a],
      [3, 0.884, 0x68cb83],
    ])
      shape(
        c,
        land.map(([x, y]) => [-1 + (x + 1) * s, 0.1 + (y - 0.1) * s]),
        0.227 + 0.004 * i,
      );
    for (const [x, y, r] of [
      [-0.69, -0.86, 0.119],
      [0.105, -0.84, 0.07],
      [0.32, -0.92, 0.1],
      [0.47, -0.876, 0.056],
      [1.98, -0.688, 0.147],
      [2.276, -0.493, 0.059],
      [2.437, 0.107, 0.119],
      [1.741, 0.817, 0.122],
      [1.931, 0.855, 0.07],
    ]) {
      arc(mist, x, y, 0.229, r);
      arc(jade, x, y, 0.235, r * 0.73);
    }
    for (const [x, y, w, h] of [
      [-1.736, 0.22, 0.229, 0.312],
      [-1.427, 0.23, 0.25, 0.48],
      [-1.11, 0.18, 0.292, 0.347],
      [-0.875, 0.32, 0.216, 0.325],
      [-1.869, -0.291, 0.126, 0.226],
      [-0.21, 0.389, 0.163, 0.166],
    ]) {
      shape(
        0x319474,
        [
          [x - w, y],
          [x - 0.21 * w, y + h],
          [x + 0.26 * w, y + h],
          [x + w, y],
        ],
        0.242,
      );
      shape(
        0xb7eb79,
        [
          [x - w, y],
          [x - 0.21 * w, y + h],
          [x + 0.26 * w, y + h],
          [x + 0.32 * w, y + h * 0.77],
          [x - w * 0.38, y + 0.03],
        ],
        0.246,
      );
    }
    stroke(
      0x148493,
      [
        [-0.663, 0.668],
        [-0.512, 0.48],
        [-0.546, 0.343],
        [-0.776, 0.272],
        [-0.729, 0.037],
        [-0.893, -0.115],
      ],
      0.046,
      0.249,
    );
    stroke(
      0x148493,
      [
        [-1.273, 0.021],
        [-1.473, -0.05],
        [-1.755, 0.049],
        [-1.831, -0.088],
        [-2.074, -0.13],
      ],
      0.039,
      0.249,
    );
    for (const [x, y] of [
      [-1.831, -0.088],
      [-0.512, 0.48],
      [-0.729, 0.037],
      [-0.115, 0.315],
      [-0.69, -0.86],
      [1.98, -0.688],
    ])
      patch(frost, x, y, 0.254, 0.095, 0.095, 0.022);
  }
  function cyclone(x, y, z, s) {
    at(x, y, z, () => {
      for (let i = 0; i < 3; i++) {
        const path = range(44, (j) => {
          const t = j / 43,
            r = s * (0.131 + 0.847 * t ** 1.6),
            a = (i * tau) / 3 + 4.87 * t;
          return [r * cos(a), r * sin(a) * 0.856, s * (0.013 + 0.19 * sin(PI * t) ** 0.61)];
        });
        for (const [k, c] of [0xf34246, 0xff883e, lemon].entries())
          stroke(
            light(c, 1.27),
            path.map(([u, v, r]) => [u, v, r * (1 - k * 0.329)]),
            0,
            0.006 * k,
          );
      }
      arc(red, 0, 0, 0.017, s * 0.189);
      arc(gleam, 0, 0, 0.021, s * 0.134);
      arc(ink, 0, 0, 0.025, s * 0.073);
    });
  }
  function radar() {
    at(
      9.5,
      2.648,
      1.339,
      () => {
        panel(ink, 0, 0, 0, 6.458, 3.259, 0.419, 0.47);
        panel(gold, 0, 0, 0.141, 6.354, 3.177, 0.182, 0.415);
        panel(pine, 0, 0, 0.189, 6.275, 3.089, 0.109, 0.395);
        patch(0x0e1b40, 0, 0, 0.248, 5.924, 2.814, 0.284, 0x16647b);
        // Broad traces of the storm bands in the deep water, behind the coast.
        for (const [i, r] of [1.13, 1.29, 1.47].entries()) {
          const wave = range(47, (j) => {
            const a = -0.71 + j * 0.081,
              t = r + 0.066 * sin(4 * a + i * 0.48) + 0.028 * sin(7 * a);
            return [1.176 + t * cos(a), -0.271 + 0.85 * t * sin(a), 0.028 * sin((PI * j) / 46) + 0.003];
          });
          stroke([0x31899a, 0x246e89, 0x205e7b][i], wave, 0, 0.253 + 0.002 * i);
        }
        // Bevel reflections taper into the deep blue at the bottom of the CRT.
        for (const [x, w] of [
          [-2.36, 0.31],
          [-1.95, 0.072],
          [1.65, 0.5],
        ]) {
          shape(
            [0x194664, 0x205472, 0x488e9e, 0x69b9c2],
            [
              [x - 0.39, 0.31],
              [x + w - 0.46, 0.31],
              [x + w, 1.36],
              [x, 1.36],
            ],
            0.25,
          );
        }
        border(mist, 0, 0, 0.251, 5.924, 2.814, 0.284, 0.029);
        // Recessed dark glass, with the luminous relief slightly above it.
        at(0, 0, 0.035, () => {
          coast();
          const mint = light(0x72ffea, 1.5);
          const cx = 0.165,
            cy = 0;
          const wedge = range(25, (i) => {
            const a = 0.08 + (i * 0.927) / 24;
            return [cx + 1.317 * cos(a), cy + 1.317 * sin(a)];
          });
          shape(
            [teal, ...wedge.map((_, i) => blend(0x166186, 0x65ffbe, (i / 24) ** 2))],
            [[cx, cy], ...wedge],
            0.256,
          );
          for (const r of [0.359, 0.673, 0.984, 1.304])
            arc(r > 1.3 ? mint : mist, cx, cy, 0.262, r, r > 1.3 ? 0.024 : 0.014, 0, tau, 72);
          for (let i = 0; i < 48; i++) {
            const a = (i * tau) / 48,
              u = cos(a),
              v = sin(a),
              r = i % 3 ? 1.276 : 1.21;
            stroke(
              mint,
              [
                [cx + 1.3 * u, cy + 1.3 * v],
                [cx + r * u, cy + r * v],
              ],
              i % 3 ? 0.016 : 0.024,
              0.265,
            );
          }
          stroke(
            mist,
            [
              [-2.817, 0],
              [2.817, 0],
            ],
            0.012,
            0.267,
          );
          stroke(
            mist,
            [
              [cx, -1.323],
              [cx, 1.323],
            ],
            0.012,
            0.267,
          );
          stroke(frost, [[cx, 0], wedge.at(-1)], 0.035, 0.27);
          arc(light(frost, 2), cx, cy, 0.273, 0.065);
          // Forecast track from the sea toward the northern headland.
          for (let i = 1; i <= 9; i++) {
            const t = i / 10;
            arc(gleam, 1.176 - 1.423 * t, -0.271 + t * t * 1.001, 0.275, 0.033);
          }
          cyclone(1.176, -0.271, 0.279, 0.933);
          for (const [x, y] of [
            [-0.461, 0.46],
            [-1.719, -0.391],
            [2.237, 0.509],
          ]) {
            arc(light(lemon, 1.6), x, y, 0.274, 0.096, 0.027);
            arc(gleam, x, y, 0.275, 0.034);
          }
          for (const s of sides) {
            for (let j = 0; j < 5; j++)
              patch(
                j === 0 ? gold : mint,
                2.704 * s,
                1.085 - 0.131 * j,
                0.26,
                j % 2 ? 0.124 : 0.197,
                0.045,
                0.016,
              );
            trace(2.272 * s, -1.119, 0.265, 0.919, 0.259, s > 0 ? gold : mint, s + 0.56);
          }
        });
        for (const s of sides) {
          for (let j = 0; j < 12; j++)
            patch(j === 4 ? poppy : teal, 3.036 * s, 0.959 - j * 0.173, 0.254, 0.078, 0.091, 0.022);
          for (const d of sides) arc(brass, s * 2.981, d * 1.359, 0.255, 0.049);
        }
      },
      0,
      -0.441,
    );
  }

  function archives() {
    for (let bay = 0; bay < 5; bay++) {
      const x = 5.5 + 2 * bay;
      at(x, 0, 2.015, () => {
        slab(ink, 0, 0.552, 0, 1.986, 1.104, 0.804, 0.082);
        slab(cedar, 0, 1.088, 0, 1.992, 0.122, 0.923, 0.068);
        slab(gold, 0, 1.157, 0, 1.992, 0.037, 0.869, 0.052);
        for (const s of sides) {
          const u = 0.446 * s;
          panel(ocean, u, 0.257, 0.433, 0.855, 0.349, 0.095, 0.045);
          patch(steel, u, 0.27, 0.484, 0.314, 0.119, 0.017);
          patch(ivory, u, 0.275, 0.488, 0.233, 0.069);
          rod(brass, [u - 0.126, 0.18, 0.522], [u + 0.126, 0.18, 0.522], 0.024);
          slab(teal, s * 0.921, 0.542, 0.409, 0.114, 1.006, 0.134, 0.037);
        }
        slab(honey, 0, 0.47, 0.427, 1.794, 0.052, 0.138, 0.021);
        let u = -0.839;
        while (u < 0.705) {
          const w = 0.104 + random() * 0.092,
            h = 0.358 + 0.161 * random();
          const c = pick([blue, red, teal, steel, 0x519c78, gold, mahogany]);
          patch(c, u + w * 0.5, 0.499 + h * 0.5, 0.418, w - 0.008, h, 0.016, blend(c, ivory, 0.117));
          patch(ivory, u + w * 0.5, 0.56, 0.425, w - 0.027, 0.034);
          if (w > 0.16) patch(gleam, u + w * 0.5, 0.81, 0.425, w - 0.074, 0.076, 0.009);
          u += w;
        }
        for (let i = 0; i < 8; i++) patch(mahogany, i * 0.113 - 0.384, 1.078, 0.484, 0.074, 0.033, 0.013);
      });
    }
    for (const s of sides) {
      const x = 9.5 + s * 4.111;
      at(
        x,
        2.353,
        1.314,
        () => {
          panel(pine, 0, 0, 0, 1.672, 2.857, 0.408, 0.24);
          panel(teal, 0, 0, 0.157, 1.543, 2.693, 0.17, 0.226);
          patch(navy, 0, 0, 0.254, 1.399, 2.55, 0.172);
          dial(0, 0.495, 0.265, 0.618, s > 0 ? 0.62 : 2.051);
          trace(0, -0.468, 0.272, 1.124, 0.405, s === 1 ? sky : gold, s + 0.89);
          for (let i = 0; i < 11; i++) {
            const h = 0.12 + 0.217 * (0.5 + 0.49 * sin(i * 0.61 + s));
            patch(
              i > 8 ? poppy : i > 6 ? lemon : jade,
              (i - 5) * 0.104,
              h * 0.5 - 1.114,
              0.278,
              0.071,
              h,
              0.019,
            );
          }
        },
        0,
        -0.453,
      );
      planter(x + s * 0.395, 1.181, 2.046, 0.643, true);
    }
    radar();
  }

  // Small weather theatres. Each is a recess with its own horizon,
  // overlapping ridges, foreground, suspended relief and instrument glass.
  const clouds = [
    [-0.67, 0.014, 0.322],
    [-0.276, 0.186, 0.414],
    [0.153, 0.283, 0.536],
    [0.613, 0.058, 0.352],
  ];
  function cloud(x, y, z, s, c) {
    for (const [u, v, r] of clouds) oval(c, x + u * s, y + v * s, z, s * r, s * r * 0.914, s * r * 0.529, 10);
    oval(c, x, y - 0.104 * s, z + 0.043 * s, 0.837 * s, 0.227 * s, 0.241 * s, 11);
  }
  function bolt(x, y, z, s) {
    const line = [
      [-0.041, 0.393],
      [0.16, 0.393],
      [0.032, 0.132],
      [0.179, 0.155],
      [-0.174, -0.318],
      [-0.041, 0.009],
      [-0.193, -0.018],
    ];
    shape(
      light(lemon, 1.8),
      line.map(([u, v]) => [x + s * u, y + s * v]),
      z,
    );
    shape(
      light(ivory, 2),
      line.map(([u, v]) => [x + 0.47 * s * u, y + 0.875 * s * v]),
      z + 0.004,
    );
  }
  function weather(kind) {
    const sunny = kind === 0,
      rain = kind === 1,
      winter = kind === 3,
      storm = kind === 2;
    const [horizon, skyColor, far, near] = [
      [0xffd46e, 0x49c3e5, 0x49a17b, 0x196a58],
      [0x96ffdf, 0x276197, 0x207d85, 0x18496c],
      [0xfa8d68, 0x372a76, 0x56538e, 0x19365d],
      [0xffe0b7, 0x3872c5, 0x5892c5, 0x23588c],
    ][kind];
    patch(light(horizon, 1.19), 0, 0, 0, 1.52, 0.802, 0.096, skyColor);
    if (sunny) sunburst(0.265, 0.099, 0.014, 0.174, light(gold, 1.6), light(gleam, 1.88));
    if (winter) arc(light(ivory, 1.56), -0.489, 0.199, 0.009, 0.108);
    for (let i = 0; i < 2; i++) {
      const ridge = range(19, (j) => {
        const x = (j - 9) * 0.081;
        return [x, (i ? -0.259 : -0.166) + 0.047 * cos(j * 1.291 + i + kind) + 0.063 * sin(j * 0.721 - kind)];
      });
      shape(i ? near : far, [[-0.729, -0.369], ...ridge, [0.729, -0.369]], 0.018 + i * 0.017);
    }
    if (winter || sunny)
      for (const [x, y, w] of [
        [-0.411, winter ? 0.086 : -0.062, 0.261],
        [0.017, winter ? 0.204 : 0.015, 0.337],
        [0.338, winter ? 0.035 : -0.099, 0.256],
      ]) {
        shape(
          far,
          [
            [x - w, -0.275],
            [x, y],
            [x + w, -0.275],
          ],
          0.023,
        );
        shape(
          near,
          [
            [x - w, -0.275],
            [x, y],
            [x - 0.023, -0.134],
            [x + 0.051, -0.275],
          ],
          0.026,
        );
        shape(
          winter ? ivory : gleam,
          [
            [x - w * 0.395, y - (y + 0.275) * 0.395],
            [x, y],
            [x + w * 0.394, y - (y + 0.275) * 0.394],
            [x + 0.03, y - 0.084],
            [x - 0.016, y - 0.123],
            [x - 0.04, y - 0.08],
          ],
          0.03,
        );
      }
    if (sunny) {
      cloud(-0.324, 0.131, 0.056, 0.262, ivory);
      cloud(0.52, -0.031, 0.067, 0.191, ivory);
    } else if (winter) {
      for (let j = 0; j < 21; j++)
        arc(frost, 0.696 * sin(7 * j), 0.021 + 0.306 * cos(j * 9), 0.057, j % 3 ? 0.016 : 0.024);
    } else {
      for (let j = 0; j < 12; j++) {
        const u = (j - 5.5) * 0.107,
          v = -0.055 + 0.115 * cos(j * 5);
        stroke(
          frost,
          [
            [u, v],
            [u - 0.061, v - 0.116],
          ],
          0.018,
          0.059,
        );
      }
      cloud(-0.279, 0.138, 0.07, 0.356, storm ? 0x827aca : 0xc1e1ed);
      cloud(0.291, 0.131, 0.079, 0.382, storm ? 0x615898 : 0x81cedd);
      if (storm) bolt(0.035, -0.116, 0.194, 0.884);
      for (let i = 0; i < 3; i++) {
        const u = i * 0.427 - 0.426;
        stroke(
          i % 2 ? mist : frost,
          range(11, (j) => [u + (j - 5) * 0.026, -0.302 + 0.025 * sin(j * 0.628)]),
          0.019,
          0.061,
        );
      }
    }
  }

  function keys(x, y, z, w) {
    at(
      x,
      y,
      z,
      () => {
        slab(ocean, 0, 0.047, 0, w, 0.084, 0.384, 0.061);
        onTop(0, 0.094, 0, () => {
          patch(steel, 0, 0, 0, w - 0.062, 0.324, 0.031);
          const count = w > 1 ? 11 : 7,
            step = (w - 0.107) / count;
          for (let j = 0; j < 3; j++)
            for (let i = 0; i < count; i++) {
              if (j === 2 && abs(i - (count - 1) / 2) <= 1) continue;
              patch(
                i === count - 1 ? (j === 1 ? poppy : gold) : ivory,
                (i - (count - 1) / 2) * step,
                0.092 * (1 - j),
                0.006,
                step - 0.016,
                0.072,
                0.011,
              );
            }
          patch(ivory, 0, -0.092, 0.006, step * 3 - 0.018, 0.069, 0.011);
        });
      },
      0,
      -0.069,
    );
  }
  function consoleUnit(kind) {
    const stripe = [gold, mist, poppy, sky][kind];
    slab(ocean, 0, 0.927, -0.638, 1.403, 0.294, 0.851, 0.163);
    slab(steel, 0, 1.046, -0.654, 1.617, 0.257, 0.869, 0.13);
    onTop(0, 1.178, -0.963, () => {
      patch(navy, 0, 0, 0, 1.384, 0.193, 0.073);
      for (let j = -6; j <= 6; j++) patch(j === 4 ? stripe : teal, j * 0.099, 0, 0.006, 0.041, 0.118, 0.016);
    });
    // Keep the highest edge well inside the desk. The path on row 6
    // should stay visible down to the player's heels behind both monitors.
    at(
      0,
      1.26,
      -0.364,
      () => {
        panel(ink, 0, 0, 0, 1.881, 1.152, 0.424, 0.216);
        panel(ivory, 0, 0, 0.127, 1.837, 1.108, 0.273, 0.193);
        panel(teal, 0, 0.018, 0.224, 1.712, 0.987, 0.143, 0.133);
        patch(ink, 0, 0.018, 0.301, 1.626, 0.922, 0.118);
        border(stripe, 0, 0.018, 0.304, 1.587, 0.876, 0.114, 0.021);
        at(0, 0.018, 0.308, () => weather(kind));
        for (let i = 0; i < 3; i++)
          arc(i === 0 ? red : i === 1 ? gold : jade, 0.623 + i * 0.068, -0.469, 0.276, 0.022);
        for (const s of sides)
          for (let i = -2; i <= 2; i++) patch(steel, s * 0.878, i * 0.101, 0.266, 0.019, 0.061, 0.008);
      },
      0,
      -0.741,
    );
    keys(-0.086, 0.837, 0.426, 1.092);
    slab(navy, 0.645, 0.841, 0.425, 0.248, 0.02, 0.362, 0.041);
    oval(ivory, 0.645, 0.897, 0.415, 0.079, 0.076, 0.121);
    patch(ocean, 0.645, 0.908, 0.536, 0.016, 0.067);
  }

  function gaugeRack(x, z) {
    at(x, 0.844, z, () => {
      slab(ink, 0, 0.043, 0, 0.694, 0.087, 0.278, 0.068);
      for (let i = -1; i <= 1; i++) {
        const u = i * 0.203,
          h = i === 0 ? 0.432 : i === -1 ? 0.27 : 0.34;
        turn(
          u,
          0.069,
          0,
          [
            [0, 0.075],
            [0.05, 0.084, steel],
            [h, 0.076, [jade, sky, poppy][i + 1]],
            [0.47, 0.076, frost],
            [0.492, 0.088, silver],
            [0.539, 0.077, brass],
          ],
          9,
        );
        rod(ivory, [u + 0.041, 0.156, 0.063], [u + 0.041, 0.541, 0.063], 0.009, 5);
        for (let k = 0; k < 4; k++)
          patch(ink, u - 0.015, 0.221 + 0.066 * k, 0.079, k % 2 ? 0.033 : 0.053, 0.012);
      }
    });
  }
  function windMeter(x, y, z, s) {
    turn(x, y, z, [
      [0, 0.181 * s],
      [0.065 * s, 0.194 * s, navy],
      [0.103 * s, 0.152 * s, brass],
      [0.127 * s, 0.082 * s, gold],
      [0.532 * s, 0.032 * s, steel],
      [0.576 * s, 0.078 * s, ink],
      [0.624 * s, 0.044 * s, red],
    ]);
    for (let i = 0; i < 3; i++)
      at(
        x,
        y + 0.537 * s,
        z,
        () => {
          rod(steel, [0, 0, 0], [0.263 * s, 0, 0], 0.018 * s, 6);
          at(
            0.267 * s,
            0,
            0,
            () => {
              turn(
                0,
                0,
                0,
                [
                  [-0.091 * s, 0.027 * s],
                  [-0.067 * s, 0.071 * s, poppy],
                  [-0.018 * s, 0.101 * s, red],
                  [0.009 * s, 0.107 * s, gold],
                  [0.012 * s, 0.084 * s, mahogany],
                ],
                10,
              );
            },
            0,
            half,
          );
        },
        (i * tau) / 3 - 0.17,
      );
  }
  function mug(x, y, z, c) {
    turn(x, y, z, [
      [0, 0.074],
      [0.033, 0.096, c],
      [0.201, 0.101, c],
      [0.218, 0.107, ivory],
      [0.22, 0.083, mahogany],
    ]);
    for (let i = 0; i < 6; i++) {
      const node = (j) => [x + 0.078 + 0.086 * sin((PI * j) / 6), y + 0.12 + 0.07 * cos((PI * j) / 6), z];
      rod(c, node(i), node(i + 1), 0.018, 5);
    }
  }
  function chart(x, z, angle) {
    onTop(
      x,
      0.847,
      z,
      () => {
        patch(mahogany, 0, 0, 0, 0.742, 0.514, 0.036);
        patch(ivory, 0.016, 0.012, 0.007, 0.669, 0.47);
        for (let i = 0; i < 4; i++) {
          const line = range(23, (j) => {
            const a = (j * tau) / 22;
            return [-0.073 + (0.061 + i * 0.054 + 0.023 * cos(3 * a)) * cos(a), (0.039 + 0.034 * i) * sin(a)];
          });
          stroke(i === 0 ? red : steel, line, 0.011, 0.011);
        }
        for (let j = 0; j < 5; j++)
          patch(j === 0 ? red : ocean, 0.259, 0.116 - j * 0.041, 0.012, j % 2 ? 0.066 : 0.091, 0.012);
        patch(steel, 0, 0.236, 0.016, 0.226, 0.059, 0.02);
        rod(gold, [-0.201, -0.199, 0.032], [0.219, -0.119, 0.032], 0.018);
        rod(ink, [-0.235, -0.205, 0.032], [-0.198, -0.199, 0.032], 0.012);
      },
      angle,
    );
  }

  // The green chairs have passable metatiles. Slide their wheels and backs
  // under the overhang, leaving the adjacent tile free (including x=10).
  function seat(x, z, s) {
    turn(
      x,
      0,
      z,
      [
        [0.014, 0.227],
        [0.063, 0.21, ink],
        [0.092, 0.084, steel],
        [0.332, 0.053, steel],
        [0.363, 0.167, navy],
      ],
      9,
    );
    slab(pine, x, 0.396, z, 0.344, 0.089, 0.483, 0.139);
    slab(0x70bb57, x, 0.461, z, 0.358, 0.091, 0.487, 0.133);
    for (const t of sides)
      rod(steel, [x + s * 0.116, 0.403, z + t * 0.174], [x + s * 0.188, 0.608, z + t * 0.174], 0.024, 6);
    slab(pine, x + s * 0.187, 0.616, z, 0.088, 0.232, 0.506, 0.043);
    slab(0x6ab84e, x + s * 0.19, 0.642, z, 0.095, 0.207, 0.478, 0.042);
  }
  function worktop(w) {
    const full = w > 1;
    for (const end of sides)
      for (const s of sides) {
        const u = s * (w * 0.5 - 0.182);
        turn(
          u,
          0,
          end * 1.21,
          [
            [0, 0.083],
            [0.089, 0.097, navy],
            [0.59, 0.076, teal],
            [0.684, 0.097, brass],
          ],
          8,
        );
      }
    slab(mahogany, 0, 0.677, 0, w - 0.109, 0.161, 2.778, 0.088);
    slab(brass, 0, 0.744, 0, w - 0.021, 0.065, 2.824, 0.156);
    slab(honey, 0, 0.787, 0, w, 0.094, 2.85, 0.154);
    onTop(0, 0.836, 0, () => {
      border(gleam, 0, 0, 0, w - 0.077, 2.757, 0.107, 0.023);
      for (let j = 0; j < (full ? 18 : 9); j++) {
        const x = (random() - 0.5) * (w - 0.294),
          v = random() * 1.784 - 0.984;
        stroke(
          j % 2 ? 0xf9c071 : 0xe58b40,
          [
            [x, v, 0.003],
            [x + 0.019, v + 0.148, 0.013],
            [x, v + 0.343, 0.003],
          ],
          0,
          0,
        );
      }
    });
    // Drawer units at the foot, with a central knee recess on both sides.
    slab(ocean, 0, 0.322, 0.988, w - 0.211, 0.526, 0.488, 0.072);
    for (const s of sides) {
      const x = s * (w - 0.244) * 0.244;
      panel(teal, x, 0.36, 1.241, (w - 0.273) * 0.471, 0.366, 0.07, 0.054);
      patch(gold, x, 0.467, 1.284, (w - 0.283) * 0.204, 0.047, 0.017);
    }
    if (full) {
      slab(ink, 0, 0.339, -0.898, 1.251, 0.539, 0.482, 0.081);
      for (const s of sides) slab(steel, s * 0.788, 0.347, -0.71, 0.044, 0.077, 0.924, 0.018);
    }
  }
  function benches() {
    for (const [kind, [x, z]] of [
      [8.5, 4],
      [13.5, 4],
      [8.5, 8],
      [13.5, 8],
    ].entries()) {
      at(x, 0, z, () => {
        worktop(1.904);
        for (const s of sides)
          if ([0x25e, 0x256].includes(map.tile(x + s * 1.5, z))) seat(s * 0.774, 0.013, s);
        consoleUnit(kind);
        if (kind === 0 || kind === 3) {
          chart(kind === 0 ? -0.29 : 0.316, 0.992, kind === 0 ? 0.19 : -0.235);
          if (kind === 0) windMeter(0.487, 0.836, 1.024, 0.922);
          else mug(-0.44, 0.836, 0.986, red);
        } else {
          gaugeRack(-0.337, 0.995);
          if (kind === 1) planter(0.527, 0.836, 0.954, 0.464, false);
          else chart(0.445, 0.985, -0.13);
        }
      });
    }
  }

  // Research office. The tall cross section ends north of the dialogue.
  // Across from it, the camera-facing partition is cut down to sill height.
  function partition() {
    const x = 4;
    for (const [z, d, h] of [
      [2.927, 5.056, 1.097],
      [8.511, 3.913, 0.539],
    ]) {
      slab(ink, x, 0.078, z, 0.884, 0.21, d, 0.113);
      slab(teal, x, h * 0.5, z, 0.71, h, d - 0.024, 0.103);
      for (const s of sides) {
        slab(brass, x + s * 0.353, h - 0.111, z, 0.029, 0.056, d - 0.18, 0.012);
        for (let j = 0; j < 4; j++)
          slab(pine, x + s * 0.36, h * 0.463, z + d * (j - 1.5) * 0.23, 0.061, h * 0.494, 0.113, 0.029);
      }
      slab(cedar, x, h, z, 0.821, 0.13, d, 0.136);
      slab(gold, x, h + 0.068, z, 0.717, 0.021, d - 0.113, 0.136);
    }
    // Twin cable risers stepping down to a bank of storm-warning lamps.
    for (let i = 0; i < 4; i++) {
      const z = 1.159 + i * 0.69,
        h = 3.916 - 0.583 * i;
      slab(ocean, x, h * 0.5, z, 0.809, h, 0.764, 0.13);
      slab(teal, x, h, z, 0.851, 0.126, 0.801, 0.147);
      for (const s of sides) drum(brass, x + s * 0.394, (h + 1.091) * 0.5, z, 0.041, h - 1.103, 8);
      slab(gleam, x, h + 0.073, z, 0.23, 0.026, 0.552, 0.062);
    }
    turn(
      x,
      1.148,
      4.928,
      [
        [0, 0.37],
        [0.22, 0.379, navy],
        [0.256, 0.39, gold],
        [0.4, 0.352, teal],
        [0.436, 0.376, brass],
        [0.524, 0.286, ink],
        [0.584, 0.227, red],
        [0.807, 0.214, poppy],
        [0.939, 0.192, light(gold, 1.5)],
        [0.974, 0.172, brass],
      ],
      14,
    );
    oval(gleam, x - 0.116, 1.89, 5.104, 0.034, 0.126, 0.028);
    at(x, 1.371, 5.293, () => dial(0, 0, 0, 0.211, 1.024), 0, -0.23);
    foliage(x, 1.155, 3.984, 0.769, true);
    for (const z of [7.481, 8.213, 8.926, 9.736]) foliage(x, 0.589, z, 0.699, z === 8.213 || z === 9.736);
    turn(x, 0.55, 6.898, [
      [0, 0.302],
      [0.119, 0.324, navy],
      [0.172, 0.277, brass],
      [0.194, 0.239, red],
    ]);
    onTop(x, 0.751, 6.898, () => arc(light(gleam, 1.7), 0, 0, 0, 0.172));
  }
  function panorama() {
    at(
      1.521,
      2.662,
      0.041,
      () => {
        panel(mahogany, 0, 0, 0, 3.756, 2.578, 0.292, 0.352);
        panel(gold, 0, 0, 0.082, 3.64, 2.484, 0.183, 0.327);
        panel(pine, 0, 0, 0.145, 3.546, 2.375, 0.112, 0.311);
        patch(0xffb56c, 0, 0, 0.209, 3.343, 2.189, 0.233, 0x293973);
        // Break in the rain over the western ridge.
        arc(0xd89888, -0.94, 0.073, 0.215, 0.566);
        arc(0xffbd78, -0.94, 0.073, 0.22, 0.468);
        arc(light(gleam, 1.61), -0.94, 0.073, 0.225, 0.387);
        for (let j = 0; j < 3; j++) {
          const line = range(33, (i) => {
            const x = (i - 16) * 0.101;
            return [
              x,
              -0.316 -
                0.174 * j +
                0.093 * cos(x * 5 + j) +
                0.132 * cos(x * 2.81 + j * 2) +
                0.033 * sin(42 * x),
            ];
          });
          const base = [0xb58b99, 0x547595, 0x166472][j];
          const ridge = [0x675689, 0x274478, 0x103854][j];
          const depth = 0.239 + j * 0.03;
          begin(0, 0, depth);
          for (const [i, [x, y]] of line.entries()) {
            const k = vertex(base, x, -0.96, depth);
            vertex(blend(ridge, base, 0.5 * exp(-4 * (x + 0.94) ** 2)), x, y, depth);
            if (i) quad(k - 2, k, k + 1, k - 1);
          }
        }
        cloud(-1, 0.54, 0.328, 0.619, 0xa681ac);
        cloud(0.259, 0.558, 0.332, 0.625, 0x7775ac);
        cloud(1, 0.493, 0.383, 0.542, 0x52578f);
        for (let i = 0; i < 32; i++) {
          const u = random() * 2.927 - 1.387,
            v = 0.619 - random() * 1.162;
          stroke(
            0xa3cee6,
            [
              [u, v, 0.021],
              [u - 0.094, v - 0.191, 0.006],
            ],
            0,
            0.433,
          );
        }
        bolt(0.982, -0.043, 0.512, 1.456);
        for (const [u, v, l] of [
          [-1.41, 0.48, 0.59],
          [-0.31, 0.9, 0.49],
          [-0.17, 0.9, 0.28],
          [1.44, 0.71, 0.75],
        ]) {
          shape(
            [0xc6faff, 0x80bacc, 0x708cba, 0xaff3ff],
            [
              [u, v],
              [u - 0.37 * l, v - l],
              [u - 0.37 * l + 0.018, v - l],
              [u + 0.096, v],
            ],
            0.557,
          );
        }
        for (const s of sides) {
          slab(pine, s * 0.592, 0, 0.528, 0.069, 2.255, 0.105, 0.026);
          slab(gold, s * 0.593, 0, 0.589, 0.028, 2.225, 0.028, 0.011);
        }
        slab(cedar, 0, -1.094, 0.361, 3.681, 0.152, 0.656, 0.098);
      },
      0,
      -0.334,
    );
  }
  function sideOffices() {
    panorama();
    at(1.5, 0, 1.015, () => {
      slab(ocean, 0, 0.383, 0, 1.751, 0.728, 0.717, 0.108);
      slab(honey, 0, 0.805, 0, 1.962, 0.153, 0.903, 0.117);
      for (const s of sides) {
        panel(teal, s * 0.416, 0.413, 0.366, 0.764, 0.499, 0.058, 0.067);
        patch(brass, s * 0.416, 0.534, 0.402, 0.278, 0.063, 0.02);
      }
      slab(steel, -0.641, 1.156, 0, 0.359, 0.541, 0.569, 0.058);
      for (let j = 0; j < 4; j++) patch(ink, -0.647, 1.021 + 0.056 * j, 0.295, 0.21, 0.023);
      arc(jade, -0.648, 1.327, 0.295, 0.041);
      at(
        0.223,
        1.38,
        -0.064,
        () => {
          panel(ink, 0, 0, 0, 1.142, 0.796, 0.353, 0.101);
          panel(ivory, 0, 0, 0.129, 1.115, 0.755, 0.227, 0.093);
          patch(navy, 0, 0, 0.254, 0.992, 0.638, 0.059);
          trace(0, 0.117, 0.26, 0.814, 0.231, mist, 1.24);
          trace(0, -0.137, 0.26, 0.814, 0.139, poppy, 0.441);
        },
        0,
        -0.417,
      );
      keys(0.255, 0.886, 0.24, 0.821);
    });
    for (const z of [4, 9])
      at(1, 0, z, () => {
        worktop(0.935);
        seat(-0.225, 0.006, -1);
        slab(steel, 0, 1.017, -0.739, 0.593, 0.365, 0.517, 0.084);
        at(
          0,
          1.237,
          -0.689,
          () => {
            panel(ink, 0, 0, 0, 0.873, 0.814, 0.373, 0.153);
            panel(ivory, 0, 0, 0.147, 0.842, 0.786, 0.229, 0.143);
            patch(navy, 0, 0, 0.269, 0.736, 0.683, 0.111);
            if (z === 4) {
              for (const r of [0.104, 0.194, 0.289]) arc(teal, 0, 0, 0.276, r, 0.012);
              cyclone(0, 0, 0.277, 0.302);
            } else dial(0, 0, 0.276, 0.31, 1.263);
          },
          0,
          -0.785,
        );
        keys(0, 0.837, 0.084, 0.741);
        if (z === 4) {
          gaugeRack(0, 0.584);
          mug(-0.139, 0.836, 1.083, ivory);
        } else {
          chart(0, 0.653, -0.111);
          windMeter(0.103, 0.836, 1.079, 0.715);
        }
      });
  }

  deck();
  compass();
  shell();
  descent(stair);
  archives();
  partition();
  sideOffices();
  benches();
  finish();
}
