// Victory Road • the sun wells beneath Ever Grande
export const name = "Victory Road 1F";
export const indoor = true;
// Edgar, Hope, Albert, entrance Wally, exit Wally, Katelynn and Quincy.
// 5 and 6 are the live Max Elixir and PP Up. The Ultra Ball is hidden.
export const actors = { 1: 2, 2: 4, 3: 8, 4: 3, 7: 3, 8: 7, 9: 2 };

export default function victoryRoad({ T, root, map, random }) {
  const { width, height, tile, solid, warps } = map;
  const { PI, sin, cos, abs, min, max, hypot, sqrt, round, floor, exp } = Math;
  const tau = 2 * PI,
    sides = [-1, 1],
    smooth = T.MathUtils.smoothstep;
  const range = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const sat = (t) => min(1, max(0, t));
  const bell = (d) => exp(-d * d);
  const paints = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!paints.has(c)) paints.set(c, new T.Color(c));
    return paints.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), sat(t));
  const lit = (c, k) => paint(c).clone().multiplyScalar(k);
  const ink = 0x191732,
    night = 0x2b2440,
    violet = 0x53405a,
    slate = 0x645363;
  const umber = 0x65383c,
    rust = 0x994834,
    sienna = 0xbe7148,
    sandstone = 0xe4ac72;
  const honey = 0xffca68,
    ivory = 0xffebae,
    copper = 0xce7034,
    bronze = 0x72332b;
  const brass = 0xf5a83e,
    gold = lit(0xffd367, 1.32),
    fire = lit(0xffec93, 2.21);
  const petrol = 0x123d4a,
    teal = 0x176760,
    jade = 0x1db397,
    mint = 0x76ebbf;
  const sky = lit(0x96fffb, 1.65),
    moss = 0x639944,
    lime = 0xbcd956,
    rose = 0xf14256;

  // Keep shared normals across each bevel and make meshes at the field
  // compiler's culling scale. Only the final bake flattens the batches.
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const chunks = new Map();
  let batch;
  function at(x, z) {
    const key = floor((x + 0.5) / 5) + 32 * floor((z + 0.5) / 5);
    if (!chunks.has(key)) chunks.set(key, { p: [], c: [], i: [] });
    batch = chunks.get(key);
  }
  const next = () => batch.p.length / 3;
  function point(x, y, z, c, k = 1) {
    const a = paint(c);
    batch.c.push(a.r * k, a.g * k, a.b * k);
    return batch.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => batch.i.push(a, b, c);
  const quad = (a, b, c, d) => batch.i.push(a, b, d, b, c, d);
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, center, n) {
    for (let i = 0; i < n; i++) tri(a + i, center, a + ((i + 1) % n));
  }
  // Profiles run from foot to crown. Two colors on one shoulder give the
  // cut bronze a hairline of light even in the shadow of the opposite bank.
  function turn(x, z, rows, n = 10, angle = 0) {
    let last;
    for (const [y, r, c, k] of rows) {
      const b = next();
      for (let i = 0; i < n; i++) {
        const a = angle + (tau * i) / n;
        point(x + r * cos(a), y, z + r * sin(a), c, k);
      }
      if (last !== undefined) join(last, b, n);
      last = b;
    }
    const [y, , c, k] = rows.at(-1);
    cap(last, point(x, y, z, c, k), n);
  }
  function bead(x, y, z, r, h, c, n = 6) {
    const foot = point(x, y - h, z, c, 0.42),
      b = next();
    for (let i = 0; i < n; i++) point(x + r * cos((i * tau) / n), y, z + r * sin((i * tau) / n), c, 0.94);
    for (let i = 0; i < n; i++) tri(foot, b + i, b + ((i + 1) % n));
    cap(b, point(x, y + h, z, c, 1.23), n);
  }
  // Swept wire for cast scrolls, ladder rails, tendrils and signet borders.
  function wire(path, n = 5) {
    let u;
    const pts = path.map(([x, y, z]) => new T.Vector3(x, y, z));
    path.forEach(([x, y, z, r, c], i) => {
      const t = pts[min(i + 1, pts.length - 1)]
        .clone()
        .sub(pts[max(0, i - 1)])
        .normalize();
      if (!u) u = abs(t.y) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
      const v = u.clone().cross(t).normalize();
      u = t.clone().cross(v);
      const b = next();
      for (let j = 0; j < n; j++) {
        const l = r * cos((tau * j) / n),
          m = r * sin((tau * j) / n);
        point(x + u.x * l + v.x * m, y + u.y * l + v.y * m, z + u.z * l + v.z * m, c);
      }
      if (i) join(b - n, b, n);
    });
  }
  function slab(x, y, z, w, d, h, c, edge, cut = 0.046, angle = 0) {
    const u = cos(angle),
      v = sin(angle),
      t = min(0.87 * w, 0.87 * d, cut);
    const bevel = min(t * 0.48, h * 0.46, 0.032);
    for (const [dy, inset, dye] of [
      [-h, 0, lit(c, 0.42)],
      [-bevel, 0, edge],
      [0, bevel, c],
    ]) {
      const a = w - inset,
        f = d - inset,
        q = t - 0.5 * inset,
        b = next();
      for (const [l, m] of [
        [-a + q, -f],
        [a - q, -f],
        [a, -f + q],
        [a, f - q],
        [a - q, f],
        [-a + q, f],
        [-a, f - q],
        [-a, -f + q],
      ]) {
        point(x + u * l - v * m, y + dy, z + v * l + u * m, dye);
      }
      if (dy !== -h) join(b - 8, b, 8);
    }
    cap(next() - 8, point(x, y, z, c, 1.06), 8);
  }
  function stone(x, y, z, w, h, d, c, top, angle = 0, n = 7) {
    const u = cos(angle),
      v = sin(angle),
      phase = range(0, tau);
    const tilt = range(-0.19, 0.19),
      lean = range(-0.18, 0.16);
    const layers =
      h > 0.32
        ? [
            [-0.32, 0.93, 0.34],
            [0.38, 1, 0.69],
            [0.8, 0.84, 0.92],
            [0.96, 0.64, 1],
          ]
        : [
            [-0.28, 0.97, 0.46],
            [0.76, 0.79, 0.97],
          ];
    for (const [f, r, k] of layers) {
      const b = next(),
        dye = mix(c, top, smooth(f, 0.3, 0.97));
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n;
        const rad = r * (1 + 0.12 * cos(3 * a + phase) + 0.08 * sin(5 * a + phase + f));
        const l = w * (rad * cos(a) + lean * f),
          m = d * rad * sin(a);
        point(
          x + u * l - v * m,
          y + h * (f + tilt * sin(a + 0.5) * rad),
          z + u * m + v * l,
          dye,
          k * (0.94 + 0.11 * cos(a * 4 + phase)),
        );
      }
      if (f > 0) join(b - n, b, n);
    }
    cap(next() - n, point(x, y + h, z, top), n);
  }
  // Flush hammered inlays, and the reflections of those inlays in the pools.
  function lozenge(x, y, z, a, r, w, c) {
    const u = cos(a),
      v = sin(a),
      b = next();
    point(x + u * r, y, z + v * r, c);
    point(x + v * w, y, z - u * w, c, 1.13);
    point(x - u * r, y, z - v * r, c, 0.78);
    point(x - v * w, y, z + u * w, c, 0.91);
    quad(b, b + 1, b + 2, b + 3);
  }
  function arc(x, y, z, r, w, c, start = 0, sweep = tau, n = 36, ratio = 1) {
    for (let i = 0; i <= n; i++) {
      const a = start + (sweep * i) / n,
        b = next();
      for (const l of [r - w, r + w]) point(x + l * cos(a), y, z + l * sin(a) * ratio, c);
      if (i) quad(b - 2, b, b + 1, b - 1);
    }
  }

  const gates = warps.filter((p) => tile(p.x, p.z) === 0x207);
  const shafts = warps.filter((p) => tile(p.x, p.z) === 0x205);
  const step = (x, z) => tile(x, z) === 0x204;
  const jump = (t) => [0x238, 0x350, 0x240, 0x249, 0x24c, 0x251, 0x24d].includes(t);
  const bridge = (t) => (t >= 0x2bb && t <= 0x2bd) || (t >= 0x2c3 && t <= 0x2c5);
  const bridges = [],
    stairs = [],
    open = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!solid(x, z) || jump(tile(x, z))) open.push([x, z]);
      if (step(x, z) && !step(x, z - 1)) {
        let last = z;
        while (step(x, last + 1)) last++;
        stairs.push([x, z, last]);
      }
      if (bridge(tile(x, z)) && !bridge(tile(x - 1, z)) && !bridge(tile(x, z - 1))) {
        let last = x;
        while (bridge(tile(last + 1, z))) last++;
        bridges.push([x, last, z]);
      }
    }
  // The exterior warps both face south, including the exit by the League.
  // Cut a bright passage behind the step trigger, beyond the playable floor.
  const portal = (x, z) => gates.some((g) => abs(x - g.x) < 1 && z > g.z && z < g.z + 4);
  const bank = (x, z) => solid(x, z) && !jump(tile(x, z)) && !portal(x, z);
  function distance(x, z, toBank, limit = 3) {
    let d = limit * limit;
    const u = round(x),
      v = round(z);
    for (let j = v - limit; j <= v + limit; j++)
      for (let i = u - limit; i <= u + limit; i++) {
        if (bank(i, j) !== toBank) continue;
        const a = max(0, abs(i - x) - 0.5),
          b = max(0, abs(j - z) - 0.5);
        d = min(d, a * a + b * b);
      }
    return sqrt(d);
  }
  // Limit the silhouette on the near side of every walkable square. The
  // field camera looks north. A tall backdrop can share a wall with a low sill.
  function headroom(x, z) {
    let h = 4.5;
    for (let j = round(z) - 4; j <= round(z); j++)
      for (let i = round(x) - 1; i <= round(x) + 1; i++) {
        if (!bank(i, j)) h = min(h, 0.15 + 0.95 * max(0, z - j - 0.27) + 2 * max(0, abs(x - i) - 0.36));
      }
    return h;
  }
  const wash = (x, z) =>
    0.52 * sin(2.5 * x + 1.7 * z) * cos(z * 2.1 - x) + 0.29 * cos(4 * z - 3 * x) + 0.19 * sin(8 * x + 7 * z);
  const grain = (x, z) => sin(12 * x + 8 * z) * cos(15 * z - 7 * x);
  const ell = (x, z, u, v, a, b) => hypot((x - u) / a, (z - v) / b);
  // Sky holes follow the three rooms of the ascent. Spill from the same
  // light wells picks out the quartz, the path and the edges of the lilies.
  const wells = [
    [15, 39, 3.5, 4.1],
    [12.7, 28, 3.1, 2.6],
    [5.3, 21.9, 3.6, 4.4],
    [8.6, 14, 3.3, 2.3],
    [22.7, 31.6, 3, 3.9],
    [33, 26.3, 4.3, 3.8],
    [31.2, 16.3, 4.4, 4.7],
    [32, 6, 3, 3.5],
    [39, 4, 3.1, 3],
    [40, 38, 4, 3],
    [20, 16, 4.6, 3.1],
    [10, 36, 2.3, 2.2],
    [40, 25, 2.9, 3],
  ];
  function sun(x, z) {
    let s = 0;
    for (const [u, v, a, b] of wells) {
      const h = (x - u + 0.48 * (z - v)) / a,
        k = (z - v) / b;
      s = max(s, 1 - h * h - k * k);
    }
    return smooth(s + 0.15 * wash(x, z) + 0.09 * grain(x, z), 0.02, 0.93);
  }
  // Dry footpaths are brushed in world space through stairs, underpasses
  // and the two narrow lanes where Wally can stop the player.
  const paths = [];
  function road(r, ...p) {
    for (let i = 1; i < p.length; i++) {
      const [x, z] = p[i - 1],
        a = p[i][0] - x,
        b = p[i][1] - z;
      paths.push([x, z, a, b, 1 / (a * a + b * b), r]);
    }
  }
  road(
    0.8,
    [15, 40],
    [15.14, 36],
    [14.87, 30.6],
    [13, 29.3],
    [13, 25.5],
    [3, 25.5],
    [2.54, 22],
    [3, 15],
    [5, 14.6],
    [9, 14],
  );
  road(0.6, [5.4, 38.3], [5.67, 31], [8, 30], [13, 30], [15, 31]);
  road(0.56, [9, 34.3], [9, 38.5], [6, 38.54]);
  road(0.62, [8, 30], [8.32, 22.9], [16, 22.8], [18, 23.4], [18, 27.4]);
  road(
    0.58,
    [16, 22.8],
    [16, 17.4],
    [39, 17.6],
    [39.9, 23],
    [40, 33.8],
    [33.5, 35.4],
    [26, 35.3],
    [22, 38.7],
  );
  road(0.48, [18, 25], [28.3, 24.4], [28.1, 34.9]);
  road(0.53, [9, 34.4], [21, 34.5], [21, 39.7]);
  road(0.69, [21, 32], [21, 27.44], [33, 27.57], [33, 31.5], [36.9, 31.5], [37, 24.7], [31.6, 24.3]);
  road(0.82, [31.6, 24.3], [31.16, 18], [30.86, 8], [31.6, 4.23], [37, 4], [39, 5]);
  road(0.51, [31, 39], [39, 39], [42, 38]);
  function wear(x, z) {
    let d = 3;
    for (const [u, v, a, b, k, r] of paths) {
      const t = sat(((x - u) * a + (z - v) * b) * k);
      const dx = x - u - a * t,
        dz = z - v - b * t;
      d = min(d, sqrt(dx * dx + dz * dz) - r);
    }
    return d + 0.17 * wash(x, z) + 0.062 * grain(x, z);
  }

  // 1F has no Surf cells. The pools are cut exclusively into the bedrock
  // flanking the spans. Negative distances lie inside the waterline.
  const columns = [
    [13.02, 36.85, 2.12],
    [18.08, 36.86, 2.12],
    [11.74, 27.81, 1.83],
    [14.96, 27.82, 1.83],
    [0.92, 22.08, 2.43],
    [0.96, 17.25, 1.57],
    [5.01, 11.94, 2.17],
    [10.6, 11.9, 2.17],
    [18.99, 31.03, 1.68],
    [23.05, 31.03, 1.68],
    [20.06, 25.97, 1.23],
    [34.86, 26, 1.24],
    [17.61, 20.59, 1.52],
    [25.03, 14.76, 2.1],
    [40.65, 20.64, 1.72],
    [28.04, 15.3, 2.21],
    [34.94, 15.31, 2.21],
    [28.96, 9.86, 2.29],
    [33.06, 9.86, 2.29],
    [37.12, 1.8, 2.68],
    [40.87, 1.8, 2.68],
    [41.01, 35.86, 1.6],
  ];
  for (const { x, z } of gates) for (const s of sides) columns.push([x + s * 1.49, z + 1.88, 1.66]);
  const water = -0.225;
  const pools = [
    [
      [6.92, 19.33, 2.68, 1.16],
      [5.54, 20.6, 1.61, 1.58],
      [5.24, 22.68, 1.42, 2.39],
    ],
    [
      [12.29, 36.72, 1.02, 0.88],
      [11.38, 36.94, 1.03, 0.44],
    ],
    [
      [24.6, 31.7, 1.26, 2.69],
      [23.71, 30.1, 1.4, 1.06],
    ],
    [
      [21.43, 14.74, 3.42, 1.52],
      [19.85, 15.77, 1.44, 1.6],
    ],
    [[36.14, 20.57, 1.63, 2.27]],
    [
      [35.38, 8.55, 2.22, 1.88],
      [34.8, 10.63, 1.22, 2.14],
    ],
  ];
  function shore(x, z) {
    let d = 6;
    for (const pool of pools)
      for (const [u, v, a, b] of pool) {
        if (abs(x - u) > a + 3 || abs(z - v) > b + 3) continue;
        const r = (ell(x, z, u, v, a, b) - 1) * min(a, b);
        d = min(d, r) - 0.085 * sat(1 - abs(d - r) / 0.34) ** 2;
      }
    return d + 0.115 * wash(x, z) + 0.036 * grain(x, z);
  }
  function floorColor(x, z, edge) {
    const w = wash(x, z),
      f = grain(x, z),
      beam = sun(x, z),
      d = wear(x, z);
    const lane = 1 - smooth(d, -0.3, 0.22);
    const rich = 0.5 + 0.27 * sin(x * 1.06 - z * 0.9) + 0.22 * w;
    const rock = mix(0x73505a, 0xb17557, rich);
    const dust = mix(0xb87854, 0xeeb672, 0.26 + 0.25 * w + 0.44 * beam + 0.11 * f);
    let c = mix(rock, dust, lane);
    const green = smooth(0.53 - edge + 0.26 * w + 0.08 * f, -0.1, 0.4);
    c = mix(c, mix(0x356153, 0x91ad49, beam * 0.67 + w * 0.43), green * (0.5 + 0.28 * sin(2 * x + z)));
    c = mix(c, 0xffdf8b, 0.32 * beam * (0.5 + 0.5 * lane));
    c = mix(c, night, 0.73 * (1 - smooth(edge, 0, 0.45)));
    c.multiplyScalar(
      (0.82 + 0.17 * beam + 0.09 * w + 0.046 * f + 0.05 * sin(48 * x - 5 * z)) * (1 - 0.13 * bell(d * 7)),
    );
    return c;
  }
  // Layered porphyry, worn to a buff ridge and dropping off into cool
  // shadow beyond the gallery. Adjacent patches sample identical seams.
  function ridge(x, z, d) {
    const w = wash(x, z),
      r = grain(x, z),
      l = shore(x, z);
    const depth = d + 0.084 * w + 0.032 * r;
    const h = min(headroom(x, z), (0.82 + 0.29 * sin(1.52 * x - z) + 0.21 * w) * 1.47 + 0.52 * d);
    let y = h * (0.67 * smooth(depth, 0.025, 0.39) + 0.33 * smooth(depth, 0.36, 0.85)) - 0.04;
    y = min(y, 0.115 + 2.7 * smooth(l, 0.02, 0.75), 0.08 + 2.5 * smooth(masonry(x, z), 0, 0.6));
    y = min(y, 0.17 + 2.9 * smooth(columnGap(x, z), 0.46, 1.15));
    y = mixHeight(y, -0.55, smooth(-l, 0.01, 0.39) * smooth(d, 0.03, 0.25));
    const band = 0.5 + 0.5 * cos(y * 9 + 2 * w + x * 0.6);
    let c = mix(0x3a304e, 0x926166, 0.34 + 0.34 * w + 0.25 * band + 0.13 * r);
    c = mix(c, 0x343052, 0.68 * (1 - smooth(depth, 0.07, 0.32)));
    c = mix(c, 0x193953, 0.86 * (1 - smooth(l, 0.08, 0.45)));
    c = mix(c, 0x44885e, 0.63 * smooth(w, 0.1, 0.62) * smooth(y, 0.1, 0.7));
    c = mix(c, 0x191931, smooth(d, 1.13, 3.72));
    return [y, c];
  }
  function mixHeight(a, b, t) {
    return a + (b - a) * t;
  }
  function masonry(x, z) {
    let d = 8;
    for (const [a, b, j] of bridges) d = min(d, max(a - 0.55 - x, x - b - 0.55, abs(z - j - 0.5) - 1.22));
    for (const [u, a, b] of stairs) d = min(d, max(abs(x - u) - 0.69, a - 0.52 - z, z - b - 0.52));
    for (const g of gates) d = min(d, max(abs(x - g.x) - 1.72, g.z + 0.45 - z, z - g.z - 2.6));
    return d;
  }
  function columnGap(x, z) {
    let d = 6;
    for (const [u, v] of columns) d = min(d, (u - x) ** 2 + (v - z) ** 2);
    return sqrt(d);
  }
  const div = 5;
  // Sparse deep rock and a denser cut along the rim. The same displaced
  // sample is shared by adjacent faces even on a five-tile batch boundary.
  function sample(i, j) {
    const x0 = i / div - 0.5,
      z0 = j / div - 0.5;
    const x = x0 + (i % div ? 0.061 * sin(13 * i + 4 * j) : 0);
    const z = z0 + (j % div ? 0.061 * cos(7 * i - 11 * j) : 0);
    const d = distance(x, z, false, 4);
    if (d > 0.001) {
      const [y, c] = ridge(x, z, d);
      return point(x, y, z, c);
    }
    const edge = distance(x, z, true, 2);
    return point(x, -0.014 + 0.005 * wash(x, z), z, floorColor(x, z, edge));
  }
  for (let z0 = -5; z0 < height + 5; z0 += 5)
    for (let x0 = -5; x0 < width + 5; x0 += 5) {
      at(x0 + 2, z0 + 2);
      const samples = new Map();
      function get(i, j) {
        const key = i + 512 * j;
        if (!samples.has(key)) samples.set(key, sample(i, j));
        return samples.get(key);
      }
      for (let z = z0; z < z0 + 5; z++)
        for (let x = x0; x < x0 + 5; x++) {
          if (tile(x, z) === 0x205) continue;
          const d = distance(x, z, false, 6);
          if (d >= 5.8) continue;
          if (d > 2.25) {
            const a = x * div,
              b = z * div,
              center = sample(a + 2, b + 3);
            for (let i = 0; i < div; i++) {
              tri(center, get(a + i + 1, b), get(a + i, b));
              tri(center, get(a + i, b + div), get(a + i + 1, b + div));
              tri(center, get(a, b + i), get(a, b + i + 1));
              tri(center, get(a + div, b + i + 1), get(a + div, b + i));
            }
            continue;
          }
          for (let j = z * div; j < (z + 1) * div; j++)
            for (let i = x * div; i < (x + 1) * div; i++) {
              const a = get(i, j),
                b = get(i, j + 1),
                c = get(i + 1, j + 1),
                d = get(i + 1, j);
              if (random() < 0.5) quad(a, b, c, d);
              else quad(b, c, d, a);
            }
        }
    }

  // The sun seal repeats in the bridge joints, the thresholds and the
  // paving of the west landing. All engraving sits within boot clearance.
  function seal(x, y, z, r, bright) {
    const metal = bright ? gold : sandstone,
      enamel = bright ? teal : umber;
    arc(x, y, z, r * 0.89, r * 0.09, enamel);
    arc(x, y + 0.004, z, r * 0.94, r * 0.016, metal);
    arc(x, y + 0.004, z, r * 0.81, r * 0.023, metal);
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16,
        l = (i % 2 ? 0.42 : 0.51) * r;
      lozenge(x + l * cos(a), y, z + l * sin(a), a, (i % 2 ? 0.124 : 0.235) * r, 0.075 * r, metal);
      if (i % 2 === 0)
        lozenge(
          x + 0.879 * r * cos(a),
          y + 0.005,
          z + 0.879 * r * sin(a),
          a,
          0.05 * r,
          0.07 * r,
          bright ? mint : ivory,
        );
    }
    arc(x, y, z, 0.18 * r, 0.055 * r, enamel, 0, tau, 20);
    lozenge(x, y + 0.003, z, 0, 0.128 * r, 0.128 * r, metal);
  }
  function finial(x, z, h, bright) {
    turn(
      x,
      z,
      [
        [-0.1, 0.14, ink],
        [0.089, 0.14, bronze],
        [0.134, 0.126, brass],
        [0.154, 0.089, bronze],
        [h - 0.145, 0.081, teal],
        [h - 0.107, 0.12, copper],
        [h - 0.064, 0.113, gold],
        [h - 0.04, 0.073, bronze],
      ],
      8,
      PI / 8,
    );
    bead(x, h + 0.023, z, 0.091, 0.135, bright ? fire : mint, 8);
  }
  function parapet(left, right, z, side) {
    const span = right - left,
      center = (left + right) * 0.5;
    at(center, z);
    const h = side < 0 ? 0.61 : 0.395;
    const count = Math.round(span / 0.88);
    const curve = (t) => h + 0.084 * sin(t * PI);
    for (const [y, r, c] of [
      [0, 0.059, bronze],
      [0.038, 0.031, gold],
      [-0.185, 0.023, copper],
    ]) {
      const rail = [];
      for (let j = 0; j <= count * 3; j++) {
        const t = j / (count * 3);
        rail.push([left + span * t, curve(t) + y, z, r, c]);
      }
      wire(rail, 6);
    }
    for (let j = 0; j <= count; j++) {
      const x = left + (span * j) / count;
      if (!j || j === count) finial(x, z, h + 0.086, true);
      else {
        turn(
          x,
          z,
          [
            [-0.04, 0.084, ink],
            [0.154, 0.092, copper],
            [0.19, 0.048, gold],
            [curve(j / count), 0.048, bronze],
            [curve(j / count) + 0.067, 0.061, brass],
          ],
          6,
        );
      }
      if (!j) continue;
      const cx = x - (span / count) * 0.5,
        w = (span / count) * 0.46,
        top = curve((j - 0.5) / count);
      for (const s of sides) {
        wire(
          [
            [cx + s * w, 0.112, z, 0.039, bronze],
            [cx + s * w * 0.72, top * 0.55, z, 0.033, copper],
            [cx + s * w * 0.34, top - 0.134, z, 0.026, brass],
            [cx, top - 0.048, z, 0.027, gold],
          ],
          5,
        );
      }
      bead(cx, top - 0.178, z, 0.073, 0.098, jade);
    }
  }
  // The crossing tiles have elevation F and can be traversed on either
  // axis. Recess the rail to a line of brass studs where the lower road
  // crosses the upper deck. Never build a baluster across one of those lanes.
  for (const [a, b, j] of bridges) {
    const z = j + 0.5;
    for (let x = a; x <= b; x++) {
      at(x, z);
      const under = !solid(x, j - 1) || !solid(x, j + 2);
      for (let k = 0; k < 3; k++) {
        const u = x + (k - 1) / 3,
          y = range(0.014, 0.024);
        const timber = lit(pick([0xb2623b, 0xbf6a3e, 0xc47b48, 0xca8550]), under ? 0.76 : 1.05);
        slab(u, y, z, 0.165, 0.983, 0.12, timber, umber, 0.032, range(-0.007, 0.007));
        for (let i = 0; i < 4; i++) {
          lozenge(
            u + range(-0.12, 0.12),
            y + 0.003,
            z + range(-0.43, 0.43),
            PI * 0.5 + range(-0.035, 0.035),
            range(0.08, 0.36),
            range(0.005, 0.017),
            lit(timber, random() < 0.5 ? 1.26 : 0.68),
          );
        }
        for (const s of sides) bead(u, y + 0.008, z + s * 0.716, 0.026, 0.013, brass, 5);
      }
      for (const s of sides) {
        slab(x, 0.035, z + s * 0.868, 0.499, 0.085, 0.058, petrol, copper, 0.025);
        for (const l of [-0.065, 0.065]) {
          wire(
            [
              [x - 0.5, 0.04, z + s * 0.868 + l, 0.011, brass],
              [x + 0.5, 0.04, z + s * 0.868 + l, 0.011, gold],
            ],
            4,
          );
        }
        for (const k of [-1, 0, 1])
          lozenge(x + k * 0.33, 0.044, z + s * 0.868, 0, 0.127, 0.047, k ? brass : mint);
      }
    }
    for (const s of sides) {
      const edge = s < 0 ? j - 1 : j + 2;
      for (let x = a; x <= b;) {
        if (!bank(x, edge)) {
          x++;
          continue;
        }
        const start = x;
        while (x <= b && bank(x, edge)) x++;
        parapet(start - 0.305, x - 0.695, z + s * 1.018, s);
      }
      const x = s < 0 ? a - 0.26 : b + 0.26;
      at(x, z);
      slab(x, 0.03, z, 0.112, 0.976, 0.074, teal, bronze, 0.046);
      for (let k = -3; k <= 3; k++) lozenge(x, 0.038, z + 0.226 * k, PI * 0.5, 0.095, 0.059, gold);
    }
    const x = (a + b) * 0.5;
    at(x, z);
    turn(
      x,
      z,
      [
        [0.009, 0.4, bronze],
        [0.032, 0.39, copper],
        [0.037, 0.35, petrol],
      ],
      24,
    );
    seal(x, 0.042, z, 0.346, true);
  }
  // Separate sawtooth nosings catch the sky. The tall returns on each
  // side do the climbing, keeping every stair centre on the actor plane.
  for (const [x, a, b] of stairs) {
    at(x, (a + b) / 2);
    const length = b - a + 1;
    for (let i = 0; i < length * 4; i++) {
      const z = a - 0.375 + i * 0.25,
        t = i / (4 * length);
      const c = mix(sandstone, 0x996253, t * 0.7 + range(-0.16, 0.16));
      slab(x, 0.024, z, 0.506, 0.122, 0.088, c, umber, 0.039);
      wire(
        [
          [x - 0.45, 0.026, z + 0.082, 0.014, sienna],
          [x, 0.028, z + 0.082, 0.014, ivory],
          [x + 0.45, 0.026, z + 0.082, 0.014, sandstone],
        ],
        4,
      );
      for (const s of sides) {
        slab(x + s * 0.568, 0.36 - 0.21 * t, z, 0.108, 0.13, 0.39, slate, umber, 0.032);
        lozenge(x + s * 0.568, 0.37 - 0.21 * t, z, PI * 0.5, 0.082, 0.041, brass);
      }
    }
    for (const s of sides) {
      const u = x + s * 0.57;
      finial(u, a - 0.41, 0.56, false);
      finial(u, b + 0.4, 0.37, false);
      wire(
        [
          [u, 0.406, a - 0.45, 0.041, bronze],
          [u, 0.365, a - 0.26, 0.04, gold],
          [u, 0.179, b + 0.34, 0.041, copper],
          [u, 0.145, b + 0.46, 0.042, gold],
        ],
        6,
      );
    }
  }
  // Each B1F warp opens into an actual lined shaft. Looking south into the
  // cut shows the rungs in perspective against a progressively darker well.
  for (const { x, z } of shafts) {
    at(x, z);
    const n = 20;
    let last;
    for (const [r, y, c] of [
      [0.51, -0.018, umber],
      [0.487, 0.014, sandstone],
      [0.44, 0.03, brass],
      [0.404, 0.027, petrol],
      [0.356, 0.04, honey],
      [0.346, -0.074, bronze],
      [0.345, -0.46, night],
      [0.32, -0.85, ink],
    ]) {
      const b = next();
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n + PI / 4,
          u = cos(a),
          v = sin(a),
          d = r / max(abs(u), abs(v));
        const l = r === 0.51 ? d : min(d, r * 1.19);
        point(x + u * l, y, z + v * l, c, j % 5 === 0 ? 0.65 : 1);
      }
      if (last !== undefined) join(last, b, n);
      last = b;
    }
    cap(last, point(x, -0.85, z, ink), n);
    for (const s of sides) {
      const u = x + s * 0.221;
      wire(
        [
          [u, -0.74, z + 0.12, 0.038, night],
          [u, 0.086, z - 0.138, 0.041, copper],
          [u, 0.185, z - 0.192, 0.043, gold],
          [u, 0.2, z - 0.33, 0.044, brass],
          [u, 0.04, z - 0.435, 0.043, bronze],
        ],
        7,
      );
      for (const t of sides) bead(x + s * 0.36, 0.034, z + t * 0.354, 0.046, 0.03, brass);
    }
    for (let j = 0; j < 5; j++) {
      const y = 0.046 - 0.157 * j,
        v = z - 0.121 + 0.048 * j;
      wire(
        [
          [x - 0.221, y, v, 0.029, bronze],
          [x, y, v, 0.036, lit(honey, 1.18 - 0.18 * j)],
          [x + 0.221, y, v, 0.029, copper],
        ],
        7,
      );
    }
  }

  // South and west jumps. A rising shale lip, pale chipped arris and dark
  // undercut point toward the landing. The corner at 17,38 works both ways.
  function shelf(x, z, len, dx, dz) {
    const n = len * 5;
    at(x + dz * len * 0.5, z - dx * len * 0.5);
    for (let i = 0; i <= n; i++) {
      const t = i / 5 - 0.5,
        u = x + dz * t,
        v = z - dx * t;
      const h = 0.23 + 0.051 * sin(t * 6) + 0.024 * cos(19 * t);
      const b = next(),
        off = 0.038 * cos(t * 9);
      for (const [l, y, c] of [
        [-0.464, 0, 0x97614c],
        [-0.19, 0.49, 0xba7e52],
        [-0.062, 0.93, sandstone],
        [-0.014, 1, honey],
        [0.094, 0.87, sienna],
        [0.159, 0.37, umber],
        [0.264, 0.065, night],
        [0.48, -0.1, slate],
      ]) {
        point(u + dx * (l + off), y * h, v + dz * (l + off), c, range(0.83, 1.05));
      }
      if (i) for (let j = 0; j < 7; j++) quad(b - 8 + j, b - 7 + j, b + 1 + j, b + j);
    }
  }
  for (const [x, z] of open) {
    const id = tile(x, z);
    if (!jump(id)) continue;
    if (id === 0x24c || id === 0x240) shelf(x, z, id === 0x24c ? 3 : 2, 0, 1);
    if (id === 0x249 || id === 0x350 || (id === 0x238 && !jump(tile(x, z - 1)))) {
      let end = z;
      while (tile(x, end + 1) === 0x238 || tile(x, end + 1) === 0x240) end++;
      shelf(x, z, end - z + 1, -1, 0);
    }
  }

  // Embossed feathers on the two spring heads. Each is a twisted ribbon
  // with a peaked gold spine, cloisonné blue underneath and a split tip.
  function wings(x, y, z, r) {
    for (const s of sides)
      for (let k = 0; k < 5; k++) {
        const end = 1.43 - 0.159 * k,
          base = -0.18 * k + 0.32;
        for (let i = 0; i <= 7; i++) {
          const t = i / 7,
            w = (0.12 * sin(PI * t) ** 0.68 + 0.015) * (1 - 0.34 * t);
          const u = x + s * r * (0.21 + end * t),
            v = y + r * (base + 0.22 * t + 0.46 * t ** 3);
          const d = z - r * (0.18 * t * t + 0.04 * k),
            b = next();
          for (const [l, h, c] of [
            [-1, 0, bronze],
            [-0.65, 0.02, teal],
            [0.13, 0.076, brass],
            [0.77, 0.035, gold],
            [1, 0, copper],
          ]) {
            point(u, v + l * w * r, d + h * r, c, 0.77 + 0.29 * t);
          }
          if (i)
            for (let j = 0; j < 4; j++) {
              if (s > 0) quad(b - 5 + j, b + j, b + 1 + j, b - 4 + j);
              else quad(b - 5 + j, b - 4 + j, b + 1 + j, b + j);
            }
        }
      }
    // Domed solar disc and sixteen cut rays.
    const n = 32;
    for (const [l, d, c] of [
      [0.55, 0, bronze],
      [0.535, 0.09, brass],
      [0.48, 0.13, gold],
      [0.437, 0.1, bronze],
      [0.418, 0.123, petrol],
      [0.26, 0.15, teal],
      [0.243, 0.18, gold],
      [0.198, 0.21, jade],
    ]) {
      const b = next();
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n;
        point(x + r * l * cos(a), y + r * l * sin(a), z + r * d, c);
      }
      if (l !== 0.55) join(b, b - n, n);
    }
    const b = next() - n,
      jewel = point(x, y + r * 0.04, z + r * 0.35, sky);
    for (let i = 0; i < n; i++) tri(b + i, b + ((i + 1) % n), jewel);
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16,
        b = next();
      for (const [angle, l, d] of [
        [a - 0.11, 0.28, 0.16],
        [a, 0.399, 0.14],
        [a + 0.11, 0.28, 0.16],
        [a, 0.31, 0.19],
      ]) {
        point(x + r * l * cos(angle), y + r * l * sin(angle), z + r * d, i % 2 ? brass : ivory);
      }
      tri(b, b + 1, b + 3);
      tri(b + 3, b + 1, b + 2);
    }
  }

  // Basalt votive columns. Eight flutes terminating in hammered leaves,
  // split stone drums, a cast lotus cup and a cut beryl lit from within.
  function column(x, z, h) {
    at(x, z);
    const r = min(0.416, h * 0.224),
      y = h - 0.31;
    const rock = pick([0x826373, 0x7e6460, 0x847073]);
    turn(
      x,
      z,
      [
        [-0.23, r * 1.16, ink],
        [0.125, r * 1.17, slate],
        [0.197, r * 1.11, sandstone],
        [0.224, r * 0.965, umber],
        [0.31, r * 0.935, rock],
        [0.376, r * 0.9, brass],
        [0.419, r * 0.79, bronze],
        [y * 0.67, r * 0.707, slate],
        [y - 0.224, r * 0.72, 0xb28c74],
        [y - 0.184, r * 0.88, bronze],
        [y - 0.116, r * 0.91, copper],
        [y - 0.085, r * 1.09, honey],
        [y, r * 1.08, bronze],
        [y + 0.041, r, brass],
        [y + 0.067, r * 0.834, petrol],
      ],
      16,
      PI / 16,
    );
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8,
        u = cos(a),
        v = sin(a);
      for (const [l, f, w, c] of [
        [0.82, 0.39, 0.22, petrol],
        [0.78, 0.49, 0.222, teal],
        [0.738, y - 0.33, 0.16, petrol],
        [0.77, y - 0.178, 0.067, brass],
      ]) {
        const b = next();
        for (const s of [-1, 0, 1]) {
          const d = r * (l + (s === 0 ? 0.075 : 0));
          point(x + d * u - r * v * w * s, f, z + d * v + r * u * w * s, c, s === 0 ? 1.38 : 0.84);
        }
        if (f !== 0.39) {
          quad(b - 3, b, b + 1, b - 2);
          quad(b - 2, b + 1, b + 2, b - 1);
        }
      }
      const b = next();
      for (const [l, f, w, c] of [
        [0.42, 0.04, 0, bronze],
        [0.82, 0.112, 0.216, copper],
        [0.923, 0.222, 0, gold],
        [0.82, 0.112, -0.216, brass],
        [0.93, 0.12, 0, honey],
      ]) {
        point(x + r * (l * u - v * w), y + f, z + r * (l * v + u * w), c);
      }
      for (let k = 0; k < 4; k++) tri(b + k, b + 4, b + ((k + 1) % 4));
      bead(x + u * r * 1.06, y - 0.042, z + v * r * 1.06, 0.04, 0.052, mint, 5);
    }
    turn(
      x,
      z,
      [
        [y + 0.046, r * 0.36, teal],
        [y + 0.14, r * 0.58, jade],
        [y + 0.25, r * 0.49, mint],
        [y + 0.359, r * 0.22, sky],
        [y + 0.377, r * 0.15, sky],
      ],
      8,
      PI / 8,
    );
    bead(x, y + 0.413, z, 0.053, 0.072, fire);
  }
  for (const p of columns) column(...p);
  // Two open half-palmettes on the approach capitals, sweeping away
  // from the centre line. Fold the bronze backs around green enamel.
  for (const [x, z, h] of columns.slice(0, 2)) {
    at(x, z);
    const s = x < 15 ? -1 : 1;
    for (let k = 0; k < 3; k++) {
      const a = 0.29 + k * 0.48;
      for (let j = 0; j <= 5; j++) {
        const t = j / 5,
          l = t * (0.74 - 0.064 * k),
          w = 0.009 + 0.136 * sin(PI * t);
        const b = next();
        for (const q of [-1, -0.74, 0, 0.74, 1]) {
          point(
            x + s * (0.18 + l * sin(a) + q * w * cos(a)),
            h - 0.21 + l * cos(a) - q * w * sin(a),
            z - 0.13 - 0.15 * t * t + 0.084 * (1 - abs(q)),
            q === 0 ? mint : abs(q) === 1 ? gold : teal,
          );
        }
        if (j)
          for (let m = b; m < b + 4; m++) {
            if (s > 0) quad(m - 5, m - 4, m + 1, m);
            else quad(m - 5, m, m + 1, m - 4);
          }
      }
    }
  }
  // The last turn to Ever Grande. The high wall carries the matching
  // half of the winged disc over the player as the passage opens south.
  at(39, 2);
  for (let i = -3; i <= 3; i++) {
    const h = 2.29 + 0.76 * cos(i * 0.48);
    turn(
      39 + i * 0.47,
      1.21,
      [
        [-0.12, 0.38, ink],
        [h - 0.16, 0.34, slate],
        [h, 0.285, sandstone],
      ],
      7,
    );
  }
  // A fluted apron fans out beneath the disc. The deep returns bury
  // into the uneven rock, with a narrow enamel face on each bronze rib.
  for (let i = -3; i <= 3; i++) {
    const edge = abs(i) / 3,
      toe = 0.36 + 0.78 * edge;
    const crown = 1.53 + 0.24 * edge;
    for (const [y, z, w, c] of [
      [-0.09, 2.47, 0.205, night],
      [toe - 0.13, 2.34, 0.19, slate],
      [toe, 2.31, 0.181, copper],
      [toe + 0.065, 2.3, 0.173, gold],
      [toe + 0.112, 2.28, 0.169, petrol],
      [toe + 0.17, 2.23, 0.163, teal],
      [crown - 0.09, 2.08, 0.145, teal],
      [crown - 0.04, 2.075, 0.146, copper],
      [crown, 2.04, 0.144, honey],
      [crown + 0.04, 1.73, 0.13, bronze],
    ]) {
      const b = next(),
        x = 39 + i * (0.225 + 0.085 * (z - 1.49));
      for (const [u, d] of [
        [-1, -0.68],
        [-1, -0.08],
        [-0.74, 0],
        [-0.54, 0.021],
        [0, 0.066],
        [0.54, 0.021],
        [0.74, 0],
        [1, -0.08],
        [1, -0.68],
      ]) {
        const enamel = i % 2 ? petrol : jade;
        const dye = c === teal ? (abs(u) > 0.7 ? brass : enamel) : c;
        point(x + w * u, y, z + d - 0.045 * edge, dye, 1 - 0.32 * abs(u));
      }
      if (y > 0) for (let j = b; j < b + 8; j++) quad(j - 9, j - 8, j + 1, j);
    }
  }
  wings(39, 2.14, 1.68, 1.02);
  for (const { x, z } of gates) {
    at(x, z);
    // A fan of light on the sill leads down and out of the cutaway.
    for (let i = 0; i < 9; i++) {
      const v = z - 0.32 + i * 0.277;
      const c = i < 3 ? mix(0xad7355, sandstone, i * 0.45) : mix(honey, fire, (i - 3) / 4);
      slab(x, 0.008 + 0.002 * (8 - i), v, 0.494 + 0.036 * i, 0.135, 0.086, c, bronze, 0.033);
    }
    for (const s of sides) {
      for (let i = 0; i < 5; i++) {
        const u = x + s * (0.668 + 0.09 * i),
          v = z + 0.662 + i * 0.41;
        slab(u, 0.145 + 0.076 * i, v, 0.19, 0.229, 0.56, slate, umber, 0.066, -s * 0.186);
        slab(u, 0.185 + 0.076 * i, v, 0.163, 0.214, 0.066, brass, bronze, 0.077, -s * 0.186);
      }
      wire(
        [
          [x + s * 0.31, 0.036, z - 0.23, 0.043, petrol],
          [x, 0.036, z + 0.019, 0.047, teal],
          [x - s * 0.31, 0.036, z - 0.23, 0.043, petrol],
        ].map(([u, y, v, r, c]) => [u, y, v + s * 0.127, r, c]),
        6,
      );
      finial(x + s * 0.685, z + 0.75, 0.58, true);
    }
    for (let i = 0; i < 6; i++) {
      const v = z + 2.22 + 0.26 * i;
      slab(x, 0.018, v, 0.71 - i * 0.039, 0.166, 0.09, mix(fire, petrol, i * 0.2), brass, 0.04);
    }
  }
  seal(15, 0.003, 38.08, 1.06, true);
  seal(2.53, 0.003, 23.04, 0.897, false);
  seal(31, 0.003, 9, 0.94, false);

  // Fold a leaf along its rib. The same section, cupped and turned up,
  // makes the waxy pink petals floating on the spring.
  function leaf(x, y, z, a, l, w, h, bend, c, tip, cup = -0.25) {
    const u = cos(a),
      v = sin(a),
      base = point(x, y, z, c, 0.62);
    for (let j = 1; j < 4; j++) {
      const t = j / 4,
        f = sin(PI * t),
        b = next(),
        dye = mix(c, tip, t);
      for (const k of [-1, 0, 1]) {
        const q = (k + 0.31 * t) * w * f ** 0.74;
        point(
          x + u * l * t - v * q,
          y + h * t + f * (bend + abs(k) * w * cup),
          z + v * l * t + u * q,
          dye,
          k === 0 ? 1.17 : k < 0 ? 1 : 0.74,
        );
      }
      if (j === 1) {
        tri(base, b + 1, b);
        tri(base, b + 2, b + 1);
      } else {
        quad(b - 3, b - 2, b + 1, b);
        quad(b - 2, b - 1, b + 2, b + 1);
      }
    }
    const b = next() - 3,
      end = point(x + u * l, y + h, z + v * l, tip);
    tri(b, b + 1, end);
    tri(b + 1, b + 2, end);
  }
  function bloom(x, y, z, r, pale) {
    for (let i = 0; i < 10; i++) {
      const k = i < 5 ? 1 : 0.65;
      leaf(
        x,
        y,
        z,
        (tau * i) / 5 + (i < 5 ? 0 : 0.6),
        k * r,
        k * 0.43 * r,
        (i < 5 ? 0.34 : 0.81) * r,
        -0.085 * r,
        pale ? 0xee7d31 : 0xcd2252,
        pale ? ivory : 0xffb9ab,
        0.29,
      );
    }
    bead(x, y + r * 0.6, z, r * 0.31, r * 0.34, fire);
  }
  // Sky broken into bands by the ripples. The mineral rim darkens into
  // lapis and the oblique skylight opens into an almost white reflection.
  function poolColor(x, z, d) {
    const w = wash(x, z),
      f = grain(x, z),
      l = sin(3 * x + 19 * z + 3 * w);
    let c = mix(0x131d52, 0x086089, 0.35 + 0.24 * w + 0.21 * f + 0.25 * l);
    c = mix(c, 0x16d6bf, 0.78 * bell((d + 0.27 + 0.064 * f) / 0.19));
    c = mix(c, 0x68f6d3, 0.28 * bell((d + 0.12) / 0.08));
    const stripe = sin(3 * x + z * 1.9 + 0.45 * f + 0.28 * l);
    c = mix(c, 0x0fbfcf, 0.38 + 0.24 * stripe + 0.21 * w);
    c = mix(c, sky, 0.69 * smooth(stripe, 0.76, 1) * smooth(-d, 0.12, 0.61) * (0.72 + 0.28 * l));
    return lit(c, 0.38 + 0.76 * smooth(-d, 0, 0.29));
  }
  function ripple(x, z, r, y, c) {
    for (let i = 0; i < 3; i++) {
      const a = 2.095 * i + range(0.11, 0.7);
      arc(x, y, z, r, range(0.008, 0.024), c, a, range(0.66, 1.46), 10, 0.79);
    }
  }
  function lily(x, z, r, flower) {
    const y = water + 0.024,
      a = range(0, tau);
    const center = point(x, y, z, teal);
    for (let j = 0; j <= 11; j++) {
      const t = a + (5.87 * j) / 11,
        b = next(),
        d = r * range(0.9, 1.04);
      point(
        x + d * cos(t),
        y + range(0.004, 0.029),
        z + 0.93 * d * sin(t),
        mix(moss, lime, 0.51 + 0.44 * cos(t)),
      );
      if (j) tri(center, b, b - 1);
    }
    if (flower) bloom(x, y + 0.023, z, r * 0.76, false);
  }
  const activeWater = new Set(),
    res = 8;
  for (const pool of pools)
    for (const [u, v, a, b] of pool) {
      for (let j = floor(v - b - 1); j <= v + b + 1; j++)
        for (let i = floor(u - a - 1); i <= u + a + 1; i++) {
          const key = i + j * width;
          if (activeWater.has(key) || !bank(i, j)) continue;
          activeWater.add(key);
          at(i, j);
          for (let iz = 0; iz <= res; iz++)
            for (let ix = 0; ix <= res; ix++) {
              const x = i - 0.5 + ix / res,
                z = j - 0.5 + iz / res,
                d = shore(x, z);
              const b = point(x, water, z, poolColor(x, z, d));
              if (ix && iz) quad(b - res - 2, b - 1, b, b - res - 1);
            }
          for (let k = 0; k < 26; k++) {
            const x = i + range(-0.5, 0.5),
              z = j + range(-0.5, 0.5),
              d = shore(x, z);
            if (d > -0.21 || distance(x, z, false, 1) < 0.19) continue;
            lozenge(
              x,
              water + 0.009,
              z,
              range(-0.16, 0.16),
              range(0.041, 0.193),
              range(0.007, 0.029),
              pick([0x1a819a, 0x30d5df, 0x219fcd, 0x93f2e2, sky]),
            );
            if (k === 0) {
              lozenge(x, water + 0.012, z, 1.51, 0.097, 0.016, sky);
              lozenge(x, water + 0.013, z, 0.04, 0.086, 0.012, fire);
            }
          }
        }
    }
  for (const [x, z, r] of [
    [5.08, 21.47, 0.234],
    [5.75, 23.8, 0.17],
    [8.16, 19.34, 0.24],
    [11.9, 36.87, 0.194],
    [24.3, 32.34, 0.238],
    [21.47, 14.83, 0.24],
    [36.78, 20.52, 0.19],
    [34.86, 10.85, 0.215],
  ]) {
    at(x, z);
    lily(x, z, r, true);
    lily(x + r * 1.41, z - r * 0.9, r * 0.66, false);
    lily(x + r * 1.54, z + r * 0.44, r * 0.51, false);
    ripple(x, z, r * 2.2, water + 0.013, mint);
  }
  // Carved spillway. The curtain thins as it falls, with a separate
  // parabolic ribbon at each side and a crown of spray at the impact.
  function fountain(x, z, h, r) {
    at(x, z);
    for (let i = -2; i <= 2; i++) {
      const y = h + r * (0.7 - 0.11 * abs(i));
      turn(
        x + i * r * 0.355,
        z - 0.19,
        [
          [0, r * 0.345, ink],
          [y - 0.14, r * 0.31, slate],
          [y - 0.075, r * 0.31, umber],
          [y, r * 0.262, sandstone],
        ],
        7,
      );
    }
    wings(x, h + 0.25 * r, z + 0.138, r * 0.667);
    slab(x, h, z + 0.312, 0.38 * r, 0.305, 0.148, teal, brass, 0.104);
    for (const s of sides) {
      wire(
        [
          [x + s * r * 0.37, h + 0.115, z + 0.13, 0.06, brass],
          [x + s * r * 0.321, h + 0.04, z + 0.494, 0.047, gold],
          [x + s * r * 0.254, h + 0.012, z + 0.62, 0.035, copper],
        ],
        6,
      );
    }
    const impact = z + 0.623 + 0.72 * r;
    for (let j = 0; j <= 13; j++) {
      const t = j / 13,
        b = next();
      for (let k = -5; k <= 5; k++) {
        const u = k / 5;
        point(
          x + u * r * (0.261 - 0.098 * t + 0.034 * sin(12 * t + 5 * u) * t),
          h + 0.022 - (h - water + 0.052) * t * t,
          z + 0.616 + 0.72 * r * t + 0.043 * sin(6 * t + 11 * u) * t,
          mix(
            abs(k) === 5 ? sky : k % 2 === 0 ? 0x1dd3d9 : 0x166ca7,
            sky,
            0.45 * t * t + 0.27 * sin(9 * t + u),
          ),
        );
      }
      if (j) for (let k = 0; k < 10; k++) quad(b - 11 + k, b + k, b + k + 1, b - 10 + k);
    }
    for (let k = 0; k < 43; k++) {
      const t = range(0, tau),
        q = range(0.067, 0.376) * r,
        f = range(0.022, 0.073);
      bead(
        x + cos(t) * q,
        water + range(0.008, 0.21) * r,
        impact + sin(t) * q,
        f,
        f * range(0.53, 1.81),
        pick([mint, sky, ivory]),
        5,
      );
    }
    for (let i = 0; i < 5; i++) ripple(x, impact, 0.23 + 0.109 * i, water + 0.014, pick([sky, 0x48ecde]));
  }
  fountain(6.42, 18.09, 1.04, 1.04);
  fountain(24.42, 29.34, 0.86, 0.78);

  // Broken lava beds. Use one sector pattern through all the seams in a
  // stack, so the ochre vein bends around the same faults as the dark rock.
  const baseStone = [0x49344c, 0x594257, 0x644358, 0x433b57, 0x3c354e];
  const capStone = [0xa87464, 0xb07c6c, 0x917078, 0x936466, 0x836171];
  function crag(x, z, w, h, d, a, deep, wet) {
    const u = cos(a),
      v = sin(a),
      n = pick([6, 7, 8]),
      phase = range(0, tau);
    const tilt = range(-0.19, 0.17),
      bevel = range(0.53, 0.84);
    const face = mix(pick(baseStone), ink, deep),
      top = mix(pick(capStone), 0x27213e, deep);
    const vein = mix(face, top, 0.78),
      patina = mix(top, 0x48855c, wet);
    const bands =
      deep > 0.65 || h < 0.64
        ? [
            [-0.22, 0.87, night],
            [0.46, 1, face],
            [0.88, 0.85, top],
            [1, 0.62, patina],
          ]
        : [
            [-0.24, 0.87, ink],
            [0.27, 1, face],
            [0.41, 0.91, vein],
            [0.46, 0.89, face],
            [0.51, 0.981, face],
            [0.847, 0.914, top],
            [0.957, 0.8, patina],
            [1, bevel * 0.92, patina],
          ];
    for (const [t, r, c] of bands) {
      const b = next();
      for (let i = 0; i < n; i++) {
        const angle = (tau * i) / n + 0.089 * cos(i * 5 + phase);
        const f = r * (1 + 0.129 * sin(phase + 3 * angle) + 0.051 * cos(5 * angle + phase + t));
        const l = w * f * cos(angle),
          m = d * f * sin(angle);
        const y = h * (t + f * (tilt * cos(angle) + 0.06 * sin(phase + angle * 3)));
        point(
          x + l * u - m * v,
          y,
          z + l * v + m * u,
          c,
          0.924 + 0.115 * cos(angle + phase) + 0.094 * sin(angle * 3 + t),
        );
      }
      if (t > 0) join(b - n, b, n);
    }
    cap(next() - n, point(x, h, z, patina, 1.08), n);
  }
  function rosette(x, y, z, r, shade = false) {
    const a = range(0, tau),
      c = pick(shade ? [0x589452, 0x80b652, mint] : [0xa5d14a, lime, 0x70cd77]);
    for (let i = 0; i < 8; i++) {
      const l = r * range(0.53, 1.08);
      leaf(x, y, z, a + i * 2.4, l, l * range(0.135, 0.273), l * range(0.07, 0.93), l * 0.332, 0x104749, c);
    }
  }
  function vine(x, y, z, len, r, side = 1) {
    const count = max(4, round(len * 9)),
      p = [];
    for (let j = 0; j <= count; j++) {
      const t = j / count,
        u = x + side * (0.103 * sin(6 * t) + 0.093 * t),
        v = z + r * (1 - (1 - t) ** 3);
      const h = y - len * t + 0.115 * sin(PI * t);
      p.push([u, h, v, 0.021 - 0.011 * t, 0x49613a]);
      const s = j % 2 ? 1 : -1;
      const l = range(0.104, 0.186) * (1 - 0.51 * t);
      leaf(u, h, v, s * 1.18 + 1.58, l, 0.58 * l, -0.98 * l, 0.38 * l, 0x136350, t > 0.64 ? lime : moss);
    }
    wire(p, 4);
  }
  // Small cleaved points show the source of the cut stones in the columns.
  function quartz(x, y, z, r) {
    const a = range(0, tau),
      blue = random() > 0.31;
    for (let k = 0; k < 5; k++) {
      const t = a + 2.4 * k,
        l = k ? r * range(0.27, 0.82) : r,
        f = k ? r * range(0.16, 0.45) : 0;
      const u = cos(t),
        v = sin(t),
        b = next();
      const left = blue ? teal : 0x934164,
        right = blue ? 0x36ede1 : 0xff995c;
      const tip = point(x + u * f * 1.93, y + l, z + v * f * 1.93, blue ? sky : fire);
      for (let j = 0; j < 5; j++) {
        const a = t + (tau * j) / 5,
          dx = l * 0.202 * cos(a),
          dz = l * 0.202 * sin(a);
        const c = mix(left, right, 0.48 + 0.44 * cos(j * 3));
        point(x + u * f + dx, y - 0.155 * l, z + v * f + dz, left, 0.53);
        point(x + u * f * 1.65 + dx, y + l * (0.66 + 0.11 * sin(j)), z + v * f * 1.65 + dz, c, 1.22);
      }
      for (let i = 0; i < 5; i++) {
        const p = b + 1 + 2 * i,
          q = b + 1 + 2 * ((i + 1) % 5);
        quad(p, p + 1, q + 1, q);
        tri(p + 1, tip, q + 1);
      }
    }
  }
  // Height and horizontal clearances include the near edge of each stack.
  // Keep the spillways, portals, ladder approaches and upper rails distinct.
  function room(x, z) {
    return min(
      masonry(x, z) + 0.04,
      columnGap(x, z) - 0.39,
      hypot(x - 6.42, z - 18.1) - 1,
      hypot(x - 24.42, z - 29.34) - 0.71,
      hypot(x - 39, z - 1.53) - 1.68,
    );
  }
  const centers = [];
  for (let i = 0; i < 5200; i++) {
    const x = range(-3, width + 3),
      z = range(-3, height + 3);
    if (!bank(round(x), round(z))) continue;
    const l = shore(x, z),
      d = distance(x, z, false, 5);
    if (l < 0.035 || d < 0.22 || d > 4.52) continue;
    const r = min(0.89 * d + 0.045, 0.38 + 0.46 * d, room(x, z), l + 0.31) * range(0.66, 1.04);
    if (r < 0.189) continue;
    if (centers.some(([u, v, q]) => (u - x) ** 2 + (v - z) ** 2 < (0.758 * (q + r)) ** 2)) continue;
    centers.push([x, z, r]);
    at(x, z);
    const rough = wash(x, z),
      beam = sun(x, z),
      deep = smooth(d, 1.17, 4.25);
    const h = min(
      headroom(x, z) * 0.96,
      range(0.82, 1.54) * (1.02 + 0.73 * d),
      0.51 + 2.95 * smooth(l, 0, 0.84),
    );
    const green = sat(0.21 + 0.51 * beam + 0.41 * rough + (l < 0.7 ? 0.5 : 0) - deep);
    const a = range(-0.52, 0.52);
    crag(x, z, r, h, r * range(0.61, 0.96), a, deep, green);
    if (deep > 0.63) continue;
    if (green > 0.32 && r > 0.31) {
      const c = mix(0x2a704f, lime, green * 0.64);
      for (let j = 0; j < 4; j++) {
        const t = 2.399 * j,
          f = r * range(0.19, 0.43);
        stone(
          x + r * 0.414 * cos(t),
          h * 0.964,
          z + r * 0.29 * sin(t),
          f,
          0.077 + 0.21 * f,
          f * 0.83,
          teal,
          c,
          a,
          6,
        );
      }
      if (random() < 0.55) rosette(x, h * 0.99, z, r * 0.61, true);
      if (h > 1 && r > 0.47 && random() < 0.46)
        for (let j = 0; j < 3; j++) {
          vine(x + (j - 1) * 0.196, h + 0.074, z + 0.23 * r, range(0.57, 1.19), r * 0.69, j === 0 ? -1 : 1);
        }
    } else if (r > 0.39 && random() < 0.151) quartz(x, h - 0.02, z, min(r, 0.62));
  }
  function wildflowers(x, y, z, r) {
    const c = pick([rose, 0xff7933, 0xffb821, 0xff7895]);
    for (let j = 0; j < 4; j++) {
      const t = 2.4 * j,
        u = x + r * 0.41 * cos(t),
        v = z + r * 0.46 * sin(t);
      const h = r * range(0.44, 1.23);
      wire(
        [
          [x, y, z, 0.024, teal],
          [u, y + h, v, 0.013, lime],
        ],
        4,
      );
      for (let k = 0; k < 4; k++)
        bead(
          u + 0.108 * r * cos((k * PI) / 2),
          y + h,
          v + 0.108 * r * sin((k * PI) / 2),
          r * 0.127,
          r * 0.164,
          c,
          4,
        );
      bead(u, y + h + r * 0.105, v, 0.091 * r, 0.123 * r, fire, 4);
    }
  }
  // Closer to the path the scale breaks down into small facets, moss
  // cushions, broad spears and a last scattered line of loose shingle.
  const directions = [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ];
  for (const [x, z] of open)
    for (const [dx, dz] of directions) {
      if (!bank(x + dx, z + dz) || bridge(tile(x, z)) || step(x, z)) continue;
      for (let j = 0; j < 3; j++) {
        const t = (j - 1) * 0.329 + range(-0.116, 0.116),
          e = range(0.537, 0.689);
        const u = x + dx * e + dz * t,
          v = z + dz * e - dx * t;
        if (room(u, v) < 0.055) continue;
        at(u, v);
        const l = shore(u, v),
          r = range(0.118, 0.28),
          w = wash(u, v);
        const green = sat(0.33 + 0.485 * w + 0.36 * sun(u, v) + (l < 0.57 ? 0.36 : 0));
        const h = r * range(0.63, 1.44);
        const wet = random() < green;
        stone(
          u,
          0.016,
          v,
          r,
          h,
          r * range(0.68, 1),
          pick(baseStone),
          wet ? mix(0x28684c, lime, green * 0.57) : pick(capStone),
          range(0, tau),
          6,
        );
        if (wet && random() < 0.55) {
          rosette(u, 0.07, v, r * range(1.15, 1.93), w < 0);
          if (random() < 0.235) wildflowers(u, 0.115, v, r * range(1.15, 1.57));
        } else if (!wet && random() < 0.095) quartz(u, 0.09, v, r * 1.96);
      }
    }
  // Fern and orchid banks nestled against the water and the old stonework.
  for (const [x, z, h] of columns) {
    at(x, z);
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4 + 1,
        u = x + 0.48 * cos(a),
        v = z + 0.452 * sin(a);
      if (!bank(round(u), round(v)) || distance(u, v, false, 1) < 0.166 || masonry(u, v) < 0.11) continue;
      const r = range(0.191, 0.337);
      stone(u, 0.063, v, r, 0.29, r * 0.84, teal, moss);
      rosette(u, 0.19, v, r * 1.24);
      if (j % 2 === 0) wildflowers(u, 0.215, v, r * 1.24);
    }
    if (h >= 1.8) vine(x - 0.196, h - 0.364, z + 0.26, h * 0.42, 0.128);
  }
  for (const [x, z, y, r] of [
    [5.81, 18.13, 1.51, 0.36],
    [7.16, 18.1, 1.49, 0.46],
    [23.92, 29.29, 1.18, 0.38],
    [24.93, 29.32, 1.18, 0.35],
    [38.16, 1.29, 2.68, 0.46],
    [39.74, 1.28, 2.68, 0.54],
  ]) {
    at(x, z);
    rosette(x, y, z, r);
    wildflowers(x, y, z, r * 0.77);
    vine(x, y + 0.03, z, r * 1.88, 0.27);
  }
  for (let i = 0; i < 1380; i++) {
    const pool = pick(pools),
      [u, v, a, b] = pick(pool),
      t = range(0, tau);
    const x = u + a * cos(t) + range(-0.22, 0.22),
      z = v + b * sin(t) + range(-0.22, 0.22);
    const d = shore(x, z);
    if (d < -0.245 || d > 0.19 || room(x, z) < 0.08 || distance(x, z, false, 1) < 0.19) continue;
    at(x, z);
    const r = range(0.084, 0.246),
      h = r * range(0.84, 1.86);
    const c = pick([0x559691, 0x28847a, 0x777173, 0x46665b, 0x81ac54]);
    stone(x, water - 0.027, z, r, h, r * 0.84, petrol, c, t, 6);
    if (random() < 0.154) rosette(x, water + h * 0.67, z, r * 1.35, true);
  }

  // Flush fragments in the path, like the warm broken flagging in town.
  // Little fans of chips collect on the outside of each turn.
  for (const [x, z] of open) {
    const id = tile(x, z);
    if (step(x, z) || bridge(id) || jump(id) || id === 0x205 || id === 0x207) continue;
    at(x, z);
    for (let j = 0; j < 6; j++) {
      const u = x + range(-0.5, 0.5),
        v = z + range(-0.5, 0.5),
        d = wear(u, v);
      if (hypot(u - 15, v - 38.08) < 1.11 || hypot(u - 2.53, v - 23.04) < 0.93 || hypot(u - 31, v - 9) < 0.99)
        continue;
      if (d < -0.25 && random() < 0.71) continue;
      const edge = distance(u, v, true, 1),
        a = range(-0.7, 0.55),
        g = sun(u, v);
      const r = (0.039 + 0.146 * random() ** 2) * (edge < 0.28 ? 0.69 : 1);
      const c = mix(edge < 0.25 ? 0x604555 : 0xab6953, 0xffce88, range(0.03, 0.51) + g * 0.28);
      stone(u, -0.012, v, r, edge < 0.173 ? r * 0.454 : 0.018, r * range(0.42, 0.83), umber, c, a, 5);
      for (let k = 0; k < 3; k++) {
        const f = range(0.018, 0.058);
        lozenge(
          u + range(-0.186, 0.186),
          -0.004,
          v + range(-0.17, 0.17),
          a + k * 0.17,
          f,
          f * 0.56,
          lit(c, pick([0.6, 0.82, 1.21, 1.5])),
        );
      }
    }
  }

  for (const { p, c, i } of chunks.values()) {
    if (!i.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    root.add(new T.Mesh(g, material));
  }
}
