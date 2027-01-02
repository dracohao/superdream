// Seafloor Cavern • the tide arches
export const indoor = true;
export const name = "Seafloor Cavern — Room 4";
// Grunt3 and Grunt4. The field owns their poses, sight checks and hide flag.
export const actors = { 1: 2, 2: 4 };

export default function tideArches({ T, root, map, random }) {
  const { sin, cos, PI, hypot, sqrt, min, max, floor, round, abs, exp } = Math;
  const { lerp, smoothstep: smooth } = T.MathUtils;
  const tau = 2 * PI,
    sea = -0.175;
  const range = (a, b) => lerp(a, b, random());
  const jitter = (n) => range(-n, n);
  const pick = (a) => a[floor(random() * a.length)];
  const sq = (a) => a * a;
  const sat = (a) => min(1, max(0, a));
  const bell = (a) => exp(-a * a);
  const palette = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), sat(t));
  const tint = (a, t) => paint(a).clone().multiplyScalar(t);
  const deep = 0x15162e,
    plum = 0x412c4c,
    shale = 0x434261,
    iron = 0x804557;
  const clay = 0xb66047,
    apricot = 0xffae61,
    cream = 0xffe9af,
    citron = 0xffcd5c;
  const reef = 0x164760,
    green = 0x199688,
    spray = 0xb9fff1,
    white = 0xf7fff1;
  const cyan = 0x4af9eb,
    pink = 0xff5261;

  // Accumulate normals before dividing continuous surfaces into field chunks.
  // The floor pass receives live contact shadows and the fine soil grain.
  const pos = [],
    col = [],
    surface = [[], []];
  let faces = surface[0];
  const count = () => pos.length / 3;
  function v(x, y, z, c, l = 1) {
    const { r, g, b } = paint(c);
    col.push(l * r, l * g, l * b);
    return pos.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => faces.push(a, b, c);
  const quad = (a, b, c, d) => faces.push(a, b, c, a, c, d);
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function finish() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(surface[0].concat(surface[1]));
    g.computeVertexNormals();
    const normal = g.attributes.normal.array;
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide });
    for (const [kind, indices] of surface.entries()) {
      const cells = new Map();
      for (let i = 0; i < indices.length; i += 3) {
        const a = 3 * indices[i],
          b = 3 * indices[i + 1],
          c = 3 * indices[i + 2];
        const x = floor(((pos[a] + pos[b] + pos[c]) / 3 + 0.5) / 5);
        const z = max(-1, floor(((pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3 + 0.5) / 5));
        const id = x + 32 * z;
        if (!cells.has(id)) cells.set(id, { lookup: new Map(), p: [], n: [], c: [], f: [] });
        const cell = cells.get(id);
        for (let j = i; j < i + 3; j++) {
          const k = indices[j];
          if (!cell.lookup.has(k)) {
            cell.lookup.set(k, cell.p.length / 3);
            for (let h = 3 * k; h < 3 * k + 3; h++) {
              cell.p.push(pos[h]);
              cell.n.push(normal[h]);
              cell.c.push(col[h]);
            }
          }
          cell.f.push(cell.lookup.get(k));
        }
      }
      for (const { p, n, c, f } of cells.values()) {
        const geo = new T.BufferGeometry();
        geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
        geo.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
        geo.setAttribute("color", new T.Float32BufferAttribute(c, 3));
        geo.setIndex(f);
        const mesh = new T.Mesh(geo, mat);
        mesh.userData.fieldMaterial = kind;
        root.add(mesh);
      }
    }
  }

  // Room 4 has no Surf or forced-current cells. The four weirs occupy
  // 0x38 (jump east) and 0x3b (jump south) only. The deeper streams wind
  // through the solid parts of the cutaway, below the walking shelf.
  function jump(x, z) {
    const id = map.tile(x, z);
    if (id === 0x239) return 1;
    if (id === 0x24c || id === 0x251 || id === 0x24d) return 2;
    return 0;
  }
  // The unused 314 corner at (15,17) is enclosed and at elevation zero.
  const walk = (x, z) => !map.solid(x, z) && map.tile(x, z) !== 0x314;
  const shelf = (x, z) => walk(x, z) || jump(x, z);
  const banks = [],
    jumps = [],
    tiles = [];
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (!shelf(x, z)) continue;
      const dir = jump(x, z);
      if (dir) {
        const dx = dir === 1 ? 1 : 0,
          dz = 1 - dx;
        if (jump(x - dz, z - dx) !== dir) {
          let len = 1;
          while (jump(x + len * dz, z + len * dx) === dir) len++;
          jumps.push({ x, z, dx, dz, len });
        }
      } else tiles.push([x, z]);
      for (const [dx, dz] of [
        [0, 1],
        [0, -1],
        [-1, 0],
        [1, 0],
      ]) {
        if (!shelf(x + dx, z + dz)) banks.push([x + dx * 0.5, z + dz * 0.5, dx, dz]);
      }
    }
  const gates = map.warps.filter((w) => map.tile(w.x, w.z) === 0x306);
  const exit = map.warps.find((w) => map.tile(w.x, w.z) === 0x207);
  function edge(x, z) {
    let d = 16;
    for (const [a, b, dx, dz] of banks) {
      const u = max(0, abs(x - a) - 0.5 * abs(dz)),
        w = max(0, abs(z - b) - 0.5 * abs(dx));
      d = min(d, u * u + w * w);
    }
    return (shelf(round(x), round(z)) ? 1 : -1) * sqrt(d);
  }
  const ripple = (x, z) => 0.033 * sin(4 * x + 1.2 * z) * cos(4.4 * z - x) + 0.02 * cos(9.6 * z + 7 * x);
  function relief(x, z, d) {
    let h = -0.004 + 0.006 * sin(3 * x + 4 * z) * cos(5 * z - x);
    for (const j of jumps) {
      const u = (x - j.x) * j.dx + (z - j.z) * j.dz;
      const a = (x - j.x) * j.dz + (z - j.z) * j.dx;
      if (abs(u) > 0.56 || a < -0.7 || a > j.len - 0.3) continue;
      const t = u + ripple(x, z) * 0.64;
      h += 0.195 * smooth(t, -0.54, -0.135) * (1 - smooth(t, -0.102, 0.016));
      h -= 0.33 * smooth(t, -0.103, 0.044) * (1 - smooth(t, 0.26, 0.5));
    }
    const hole = max(abs(x - exit.x) - 0.54, exit.z + 0.31 - z);
    h -= 0.48 * (1 - smooth(hole, -0.14, 0.04));
    return h - 0.48 * (1 - smooth(d + ripple(x, z), -0.159, 0.089));
  }
  const height = (x, z) => relief(x, z, edge(x, z));

  // Ochre shell sand in the wheel tracks, lilac tidal stains at the
  // margins. Uneven bands survive downsampling to the phone camera.
  const routes = [];
  function trail(r, ...p) {
    for (let i = 1; i < p.length; i++) {
      const [x, z] = p[i - 1],
        dx = p[i][0] - x,
        dz = p[i][1] - z;
      routes.push([x, z, dx, dz, 1 / (dx * dx + dz * dz), r]);
    }
  }
  trail(
    0.94,
    [4, 1],
    [3.42, 3],
    [3.65, 5.2],
    [4.3, 6.14],
    [3.3, 8.3],
    [3.6, 10.15],
    [5.5, 11.44],
    [8.4, 11.67],
    [10.29, 11.52],
    [11, 13.98],
    [10, 15.2],
  );
  trail(0.82, [4.28, 6.2], [6.8, 5.38], [10.9, 5.6], [13.35, 5.16]);
  trail(
    1.06,
    [13, 1],
    [13.13, 3.5],
    [13.7, 6.36],
    [14.3, 8.37],
    [13.55, 10.96],
    [11.76, 11.91],
    [10.29, 11.52],
  );
  trail(0.75, [9, 10], [9.2, 11.62]);
  function wear(x, z) {
    let best = 8;
    for (const [a, b, u, w, inv, r] of routes) {
      const t = sat(((x - a) * u + (z - b) * w) * inv);
      best = min(best, (sq(x - a - t * u) + sq(z - b - t * w)) / (r * r));
    }
    return sqrt(best);
  }
  function sand(x, z, y, d) {
    const fold = sin(2.7 * x + 1.3 * z + sin(4 * z)) * 0.55 + 0.45 * cos(4.2 * z - 2.68 * x);
    const grain = sin(x * 9.4 + z * 12.5 + fold) * sin(15.8 * z - 8.3 * x + fold * 2) + jitter(0.7);
    const path = wear(x, z) + fold * 0.174 + 0.09 * grain;
    const rim = d + 0.08 * fold + 0.034 * grain;
    let c = mix(0xb46757, 0xe09460, 0.5 + 0.44 * fold + 0.19 * grain);
    c.lerp(paint(0xffc777), 0.63 * (1 - smooth(path, 0.42, 1.12)));
    c.lerp(paint(0x914c4a), 0.23 * bell((path - 1.16) * 7));
    c.lerp(paint(0x67516a), 0.93 * (1 - smooth(rim, 0.09, 0.61)));
    c.lerp(paint(0xe88456), 0.62 * bell((rim - 0.15) * 19));
    if (y > 0.017) c.lerp(paint(0xffb95c), smooth(y, 0.02, 0.172));
    if (y < -0.02) c.lerp(paint(reef), smooth(-y, 0.02, 0.19));
    const light = 0.94 + 0.068 * fold + 0.06 * grain + 0.08 * cos(x * 1.85 + z * 0.78);
    for (const w of map.warps) {
      const dist = hypot(x - w.x, (z - w.z) * 0.95);
      c.lerp(paint(plum), 0.75 * (1 - smooth(dist, 0.35, 1.07)));
    }
    return c.multiplyScalar(light * (0.68 + 0.32 * smooth(rim, -0.08, 0.5)));
  }

  // Jitter samples to break up straight banks. Water uses half the
  // linear resolution of the dry shelf and its narrow jump lips.
  function sheet(x0, z0, x1, z1, rate, point) {
    const stride = round((x1 - x0) * rate) + 1,
      rows = round((z1 - z0) * rate) + 1;
    let row = [];
    for (let j = 0; j < rows; j++) {
      const last = row;
      row = [];
      for (let i = 0; i < stride; i++) {
        const x = x0 + (i + jitter(0.21)) / rate,
          z = z0 + (j + jitter(0.21)) / rate;
        row[i] = point(x, z);
        if (!i || !j) continue;
        const a = last[i - 1],
          b = row[i - 1],
          c = row[i],
          d = last[i];
        if (min(a, b, c, d) < 0) continue;
        if ((i + j) % 2) quad(a, b, c, d);
        else quad(b, c, d, a);
      }
    }
  }
  faces = surface[1];
  sheet(1, 0, 16, 16, 10, (x, z) => {
    const d = edge(x, z);
    if (d < -0.32) return -1;
    const h = relief(x, z, d);
    return v(x, h, z, sand(x, z, h, d));
  });
  faces = surface[0];

  // A strand of reflected light, a foam crest or a mineral seam. Following
  // the tangent keeps even very tight spirals continuous.
  function stroke(n, fn) {
    const points = [];
    for (let i = 0; i <= n; i++) points.push(fn(i / n));
    for (let i = 0; i <= n; i++) {
      const [x, y, z, w, c] = points[i];
      const a = points[max(0, i - 1)],
        b = points[min(n, i + 1)];
      const dx = b[0] - a[0],
        dz = b[2] - a[2],
        q = max(0.003, w) / hypot(dx, dz);
      const k = v(x + dz * q, y, z - dx * q, c);
      v(x - dz * q, y, z + dx * q, c);
      if (i) quad(k - 2, k - 1, k + 1, k);
    }
  }
  function bead(x, y, z, rx, h, rz, c, n = 6) {
    const a = count(),
      phase = range(0, tau);
    if (rx < 0.055) n = 4;
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < n; i++) {
        const t = phase + (tau * i) / n,
          r = (j ? 0.72 : 1) * (1 + 0.11 * sin(t * 3 + phase));
        v(x + rx * cos(t) * r, y + h * (j ? 0.69 : -0.22), z + rz * sin(t) * r, c, j ? 1 : 0.58);
      }
    }
    join(a, a + n, n);
    const top = v(x - rx * 0.09, y + h, z + rz * 0.09, c, 1.14);
    for (let i = 0; i < n; i++) tri(a + n + i, top, a + n + ((i + 1) % n));
  }
  const inlet = [8.68, 3.07, 0.94, 1];
  const eddies = [
    inlet,
    [0.24, 8.45, 0.59, -1],
    [16.99, 10.4, 0.84, 1],
    [5.42, 14.45, 0.83, -1],
    [15.18, 14.33, 0.66, -1],
    [2.01, 16.67, 1.09, 1],
  ];
  function tide(x, z) {
    let h = sea + 0.011 * sin(x * 3.2 + z * 5.1) * cos(z * 2.3 - x * 1.8);
    for (const [a, b, r] of eddies) {
      const d = hypot(x - a, z - b) / r;
      if (d < 1) h += r * (0.026 * bell((d - 0.64) * 5) - 0.15 * bell(3.6 * d));
    }
    return h;
  }
  sheet(-4, -5, 22, 21, 5, (x, z) => {
    const d = edge(x, z),
      h = tide(x, z);
    if (abs(x - exit.x) < 0.73 && z > exit.z + 0.38 && z < exit.z + 1.87) return -1;
    // Skip the buried bed everywhere except the cuts through the shelf.
    if (
      d > 0.37 &&
      !jumps.some((j) => {
        const a = (x - j.x) * j.dz + (z - j.z) * j.dx;
        return a > -0.91 && a < j.len - 0.09 && abs((x - j.x) * j.dx + (z - j.z) * j.dz) < 0.83;
      })
    )
      return -1;
    const a = sin(x * 3.5 + z * 1.8 + 1.9 * cos(z * 2.73 - x)) + 0.5 * sin(z * 5.3 - x * 6.7);
    const shine = bell(3.4 * (a + 0.27 * sin(x * 7.4 + z * 6.6)));
    const trench = sin(z * 1.37 - x * 0.79 + 0.5 * a) * cos(1.22 * x + z * 0.4);
    let c = mix(0x102551, 0x057999, 0.53 + 0.43 * trench + 0.12 * a);
    c.lerp(paint(0x17d9d0), 0.12 * shine + 0.62 * smooth(d + 0.08 * a, -0.88, -0.06));
    c.lerp(paint(0x073750), 0.68 * bell(d * 8));
    for (const [u, w, r, dir] of eddies) {
      const dist = hypot(x - u, z - w) / r;
      if (dist > 1.36) continue;
      // The submerged spiral follows the same handedness as the foam.
      const curl = dir * Math.atan2(z - w, x - u) + 5.8 * dist;
      const rim = dist + 0.08 * sin(2 * curl) + 0.04 * a;
      c.lerp(paint(0x101947), 0.86 * (1 - smooth(rim, 0.35, 1.24)));
      c.lerp(paint(0x22e3cc), (0.52 + 0.31 * cos(2 * curl)) * bell((rim - 0.76) * 3.6));
      c.lerp(paint(deep), 1 - smooth(dist, 0.14, 0.46));
    }
    const fade = max(-1.55 - x, x - 19, z - 18, -z - 2.5);
    return v(x, h, z, c.lerp(paint(0x0b1028), smooth(fade, -0.5, 2)));
  });

  function current(points, n, w, light) {
    const line = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)));
    for (let j = 0; j < n; j++) {
      const from = j ? range(0, 0.75) : 0,
        len = j ? range(0.19, 0.48) : 1;
      const offset = jitter(w),
        thick = range(0.012, 0.039);
      stroke(max(8, round(len * line.getLength() * 6)), (t) => {
        const u = from + t * min(len, 1 - from),
          p = line.getPoint(u),
          dir = line.getTangent(u);
        const a = offset + 0.054 * sin(13 * u + j);
        const x = p.x - a * dir.z,
          z = p.z + a * dir.x;
        return [
          x,
          tide(x, z) + 0.013 + j * 0.001,
          z,
          thick * sin(t * PI) * (0.52 + t),
          mix(0x1187ad, light, t),
        ];
      });
    }
  }
  current(
    [
      [8, -1],
      [8.23, 1],
      [7.6, 2.56],
      [7.74, 3.54],
      [8.7, 3.98],
      [9.8, 3.76],
      [10.38, 3.09],
    ],
    10,
    0.32,
    cyan,
  );
  current(
    [
      [0.15, 2],
      [0.7, 4.24],
      [-0.16, 6.4],
      [-0.58, 8.1],
      [-0.18, 9.69],
      [0.9, 11.8],
      [1.62, 13.44],
      [3.72, 14.73],
      [4.48, 16.16],
      [3.3, 17.6],
    ],
    14,
    0.39,
    cyan,
  );
  current(
    [
      [17.5, 2],
      [16.4, 4.65],
      [17.22, 6.87],
      [16.03, 9.84],
      [16.42, 11.6],
      [15.66, 12.58],
      [14.53, 13.4],
      [14.56, 14.84],
      [15.2, 15.3],
    ],
    13,
    0.35,
    cyan,
  );
  current(
    [
      [7, 13.12],
      [6.32, 13.67],
      [6.35, 14.61],
      [5.7, 15.36],
      [3.93, 15.45],
      [2.83, 16.01],
    ],
    7,
    0.21,
    spray,
  );
  for (const eddy of eddies) {
    const [x, z, r, dir] = eddy;
    for (let i = 0; i < 9; i++) {
      const start = ((i % 3) * tau) / 3 + floor(i / 3) * 0.41,
        reach = range(0.93, 1.18);
      stroke(28, (t) => {
        const rad = r * (0.1 + (reach - 0.1) * (1 - t)) * (1 - 0.071 * floor(i / 3));
        const a = start + dir * (t * 4.83 + t * t * 1.23);
        const u = x + rad * cos(a),
          w = z + rad * sin(a);
        const c = i < 3 ? spray : i < 6 ? 0x19bec9 : 0x267ea5;
        const crest = eddy === inlet && i < 3 ? 0.039 + 0.021 * bell((t - 0.34 - 0.09 * i) * 5) : 0.039;
        return [
          u,
          tide(u, w) + 0.035 - 0.0018 * i,
          w,
          r * crest * (1.4 - t) * sin(t * PI),
          mix(c, 0x0c6089, t * t),
        ];
      });
    }
    for (let j = 0; j < 27; j++) {
      const a = range(0, tau),
        h = r * range(0.58, 1.14);
      const u = x + h * cos(a),
        w = z + h * sin(a),
        s = range(0.012, 0.043);
      bead(u, tide(u, w) + 0.022, w, s, 0.014, s * 0.82, pick([cyan, white, spray]), 5);
    }
  }

  // Rounded broken basalt. Adjacent courses share fault angles but recede
  // at different rates, with a wet blue foot and ochre shell limestone on top.
  const crowns = [];
  const rock = [0x485378, 0x765772, 0x915457, 0x44667b, 0x58415f, 0x395868];
  function spire(x, z, rx, rz, h, c = pick(rock), base = -0.46) {
    const phase = range(0, tau);
    const lean = jitter(0.18),
      dip = jitter(0.12),
      H = h - base;
    const fault = range(0.35, 0.57);
    const far = smooth(max(-x + 0.4, x - 16.8, z - 16.4, -z), 0.4, 3.15);
    const n = far > 0.6 ? 9 : h > 1.4 ? 13 : 10;
    const cap = mix(c, pick([0x629686, 0xc38567, 0xad8890, 0x649593]), range(0.22, 0.69));
    const hue = mix(cap, cream, 0.19);
    const rows = [
      [0, 0.98, deep],
      [0.21, 1.02, mix(reef, c, 0.26)],
      [fault - 0.08, 0.94, mix(plum, c, 0.51)],
      [fault - 0.02, 0.84, plum],
      [fault, 0.98, mix(iron, c, 0.63)],
      [fault + 0.052, 0.96, mix(apricot, c, 0.76)],
      [0.79, 0.89, c],
      [0.815, 0.87, mix(c, plum, 0.58)],
      [0.848, 0.92, cap],
      [0.93, 0.86, cap],
      [0.948, 0.83, hue],
      [0.98, 0.69, cap],
      [1, 0.47, mix(cap, shale, 0.16)],
    ];
    for (let j = 0; j < rows.length; j++) {
      if (far > 0.6 && [3, 5, 7, 10].includes(j)) continue;
      const [t, w, color] = rows[j],
        k = count();
      for (let i = 0; i < n; i++) {
        const a = phase + (i * tau) / n;
        const l =
          w * (1 + 0.126 * cos(3 * a + phase) + 0.087 * sin(5 * a + 2 * t) + 0.04 * cos(a * 7 - phase));
        const u = l * cos(a) + lean * t,
          b = l * sin(a) + dip * t;
        const y = base + H * (t + 0.062 * u + 0.038 * sin(3 * a + phase + t * 2));
        const factor = (0.81 + 0.23 * cos(3 * a + t) + 0.14 * sin(5 * a)) * (1 - far * 0.51);
        // Glaze pools in the clefts, leaving dry shell on the broken lip.
        const cleft = 0.5 + 0.5 * cos(4 * a + phase + 0.8 * sin(3 * a + t));
        const glaze = (1 - far) * smooth(H, 0.53, 1.36);
        const stone = mix(color, 0x1b2140, far * 0.68);
        stone.lerp(paint(0x12234b), glaze * (0.64 * cleft ** 3 + 0.19) * (1 - smooth(t, 0.65, 0.98)));
        stone.lerp(paint(0x28beba), glaze * (0.18 + 0.44 * cleft) * bell((y - 0.09) / 0.32));
        if (j === 5 || j === 10)
          stone.lerp(paint(j === 5 ? 0x83eadc : cream), glaze * 0.51 * (1 - cleft) ** 2);
        v(x + rx * u, y, z + rz * b, stone, factor);
      }
      if (j) join(k - n, k, n);
    }
    const k = v(x + rx * lean, h + H * 0.012, z + rz * dip, mix(cap, deep, far * 0.68), 1 - far * 0.6);
    for (let i = 0; i < n; i++) tri(k - n + i, k, k - n + ((i + 1) % n));
    if (min(rx, rz) > 0.51) crowns.push({ k, n, far, c: cap });
  }

  function weir({ x, z, dx, dz, len }) {
    const point = (s, t) => [x + dz * s + dx * t, z + dx * s + dz * t];
    // One unbroken drop per bank, with a shallow projecting nose. The
    // closely spaced flutes roll over towards the downstream side.
    const n = len * 14;
    for (let i = 0; i <= n; i++) {
      const s = i / 14 - 0.5,
        a = 0.022 * cos(s * 7) + 0.02 * sin(s * 13);
      const streak = sin(16 * s + sin(2 * s)),
        k = count();
      for (const [t, h, c] of [
        [-0.38, 0.086, clay],
        [-0.23, 0.191, 0xcd6b3f],
        [-0.143, 0.236, apricot],
        [-0.072, 0.233, cream],
        [-0.052, 0.202, 0x903f37],
        [-0.058, 0.159, plum],
        [-0.066, 0.075, 0x4c354b],
        [0.013, 0.017, 0x247d8d],
        [0.075, -0.104, 0x41ece1],
        [0.123, -0.137, spray],
        [0.211, -0.16, 0x19b6c8],
        [0.324, -0.19, 0x135182],
      ]) {
        const [u, w] = point(s, t + a);
        v(u, h + 0.014 * streak + 0.012 * cos(4 * s), w, c, 0.94 + 0.09 * streak);
      }
      if (i)
        for (let j = k; j < k + 11; j++) {
          if (dz) quad(j - 12, j - 11, j + 1, j);
          else quad(j - 12, j, j + 1, j - 11);
        }
    }
    for (let i = 0; i < len; i++) {
      // Split breakers converge to a foamy point on the landing side.
      for (const side of [-1, 1]) {
        stroke(9, (t) => {
          const [u, w] = point(i + side * 0.39 * (1 - t), 0.007 + 0.3 * t - 0.032 * sin(t * PI));
          return [
            u,
            0.04 - 0.139 * t - 0.033 * sin(PI * t),
            w,
            0.052 * sin(t * PI * 0.81),
            mix(cyan, white, smooth(t, 0.08, 0.73)),
          ];
        });
        const [a, b] = point(i + side * 0.37, -0.26);
        bead(a, 0.152, b, 0.103, 0.07, 0.093, clay);
      }
      for (let j = 0; j < 19; j++) {
        const [a, b] = point(i + jitter(0.46), range(0.086, 0.295)),
          r = range(0.013, 0.048);
        bead(a, -0.12 + random() ** 3 * 0.12, b, r, 0.022, r, pick([cyan, spray, white]), 5);
      }
    }
    for (const s of [-0.53, len - 0.47]) {
      const [a, b] = point(s, -0.12);
      spire(a, b, 0.235, 0.25, range(0.22, 0.32), iron);
    }
  }
  jumps.forEach(weir);

  // Sweep a folded seam of basalt over an elliptical opening. The profile
  // turns back under the arch so side views see a ribbed, blue-lit soffit.
  function arch(x, z, r, h, thick, depth, tunnel = false) {
    const n = tunnel ? 24 : 38,
      phase = range(0, tau);
    const profile = [
      [1, -0.85, shale],
      [1.16, -0.35, iron],
      [1.08, 0.1, 0xad6757],
      [1.05, 0.18, 0x734255],
      [1.13, 0.31, 0x935467],
      [1, 0.65, 0xbf7455],
      [0.84, 0.78, 0xffc371],
      [0.72, 0.8, iron],
      [0.63, 0.94, 0x935155],
      [0.32, 1, 0xb56954],
      [0.21, 0.95, 0xffb866],
      [0.12, 0.91, 0x8a5257],
      [0.02, 0.66, plum],
      [0.08, 0.41, reef],
      [0.01, 0.12, 0x28848a],
      [0.03, -0.17, 0x2d5367],
      [0, -0.82, deep],
    ];
    for (let i = 0; i <= n; i++) {
      const t = (i * PI) / n,
        dx = -cos(t),
        dy = sin(t);
      const u = x + r * dx,
        y = -0.31 + (h + 0.31) * dy;
      const ridge = sin(5 * t + phase) + 0.54 * cos(12 * t) + 0.32 * sin(t * 18);
      const k = count(),
        m = profile.length;
      for (const [a, b, c] of profile) {
        const f = thick * (a * (1 + 0.117 * ridge) + 0.046 * sin(14 * t + b) + 0.054 * cos(7 * t));
        const w = depth * (b + 0.15 * ridge - 0.12 * sin(3 * t));
        const wash = tunnel ? 0 : smooth(b, 0.08, 0.72) * (1 - smooth(a, 0.07, 0.47));
        const caustic = 0.42 + 0.29 * cos(8 * t + b) + 0.24 * sin(17 * t - 3 * b);
        v(
          u + f * dx,
          y + dy * f,
          z + w,
          mix(c, 0x52e7da, wash * caustic),
          0.78 + 0.21 * cos(11 * t + b) + 0.13 * ridge,
        );
      }
      if (i) for (let j = k; j < k + m - 1; j++) quad(j - m, j - m + 1, j + 1, j);
    }
    if (!tunnel) return;
    // The back of the passage is in shadow. Set the lip behind the warp
    // centre so a character standing in the doorway is fully visible.
    for (let j = 0; j <= 6; j++) {
      const k = count(),
        t = j / 6;
      for (let i = 0; i <= n; i++) {
        const a = (i * PI) / n,
          q = 1.26 - 0.98 * t;
        v(
          x - r * cos(a) * q,
          -0.31 + (h + 0.31) * sin(a) * q,
          z - depth * (0.36 + 1.6 * t),
          mix(deep, 0x17627a, 1 - smooth(t, 0, 0.58)),
          0.92 - 0.9 * t,
        );
        if (i && j) quad(k + i - n - 2, k + i - n - 1, k + i, k + i - 1);
      }
    }
    const base = count() - n - 1;
    for (let i = 1; i < n; i++) tri(base, base + i + 1, base + i);
    const b = count();
    for (const [w, light] of [
      [-2, 0.04],
      [0, 0.18],
      [0.92, 0.7],
      [2, 1],
    ]) {
      for (const sign of [-1, 1]) v(x + sign * r * 1.07, -0.061, z + w * depth, shale, light);
      const k = count() - 2;
      if (k > b) quad(k - 2, k, k + 1, k - 1);
    }
  }
  // A falling sheet at the head of the north channel, visible through
  // the arch. Pale outer hairs curl out ahead of the heavier blue core.
  function fall(x, z, h, width) {
    for (let i = 0; i < 32; i++) {
      const u = i / 31 - 0.5,
        a = sin(u * 37),
        k = count();
      for (let j = 0; j <= 12; j++) {
        const t = j / 12;
        const b = t * t,
          l = 1 - t;
        const fold = sin(17 * u + t) + 0.53 * a;
        const c = mix(0x78ffff, 0x075391, 4 * t * l);
        c.lerp(paint(0x2ce5df), 0.74 * smooth(fold, -0.73, 0.64));
        c.lerp(paint(white), 0.81 * smooth(a + 0.26 * fold, 0.43, 1.14) + 0.16 * b);
        v(
          x + width * u * (1 + 0.17 * b),
          h - (h - sea + 0.24) * b,
          z + 0.66 * t + 0.05 * a + 0.15 * cos(u * 9),
          c,
        );
        if (i && j) quad(k + j - 14, k + j - 1, k + j, k + j - 13);
      }
    }
    for (let i = 0; i < 50; i++) {
      const a = jitter(width * 0.63),
        b = jitter(0.26),
        r = range(0.026, 0.135);
      bead(x + a, sea + random() ** 5 * 0.31, z + 0.7 + b, r, r * 1.17, r, pick([spray, white, cyan]));
    }
    for (let i = 0; i < 4; i++)
      stroke(14, (t) => {
        const a = PI * t;
        return [
          x + cos(a) * (0.62 + i * 0.16),
          sea + 0.024,
          z + 0.73 + sin(a) * (0.35 + i * 0.17),
          0.023 * sin(a),
          i % 2 ? cyan : spray,
        ];
      });
  }

  // The large ridge opens to the north. Two separate sea arches cross
  // the inlet and the spillway below the western trainer shelf.
  for (let i = 0; i < 18; i++) {
    const x = -3 + i * 1.42;
    spire(
      x,
      -3.3 + jitter(0.33),
      range(1.25, 2.1),
      range(1.33, 2.2),
      range(1.62, 3.33),
      pick([shale, plum, reef]),
    );
  }
  for (let i = 0; i < 13; i++) {
    const x = -2 + i * 1.65;
    spire(x, -1.5 + jitter(0.18), range(1.1, 1.6), 1.24, range(0.89, 1.7));
  }
  spire(8.19, -1.28, 1.26, 0.92, 1.26, shale);
  spire(8.41, 0.48, 1.28, 0.88, 0.82, reef);
  fall(8.45, 1.01, 0.861, 1.31);
  for (const [x, z, w, d, h] of [
    [6.29, 0.21, 0.91, 1.44, 2.09],
    [6.28, 1.86, 0.73, 1.08, 1.67],
    [6.44, 3.13, 0.9, 0.81, 1.23],
    [7.02, 3.83, 0.78, 0.61, 0.63],
    [9.94, 4.1, 0.63, 0.43, 0.27],
    [11.06, 0.32, 0.89, 1.05, 2.41],
    [10.88, 1.47, 0.86, 1.05, 1.68],
    [10.96, 2.84, 0.63, 0.89, 1.11],
    [11.15, 3.59, 0.43, 0.62, 0.56],
  ])
    spire(x, z, w, d, h);
  arch(8.61, 1.41, 1.68, 1.68, 0.79, 0.58);
  arch(3.17, 15.42, 1.26, 1.17, 0.67, 0.5);
  spire(1.52, 15.47, 0.87, 0.82, 1.27);
  spire(4.69, 15.58, 0.72, 0.81, 0.92);
  spire(4.35, 15.09, 0.53, 0.5, 0.45);
  spire(1.47, 14.65, 0.45, 0.62, 0.62);
  spire(4.93, 16.32, 0.56, 0.68, 0.49);

  // Sea stacks at the far edges, projecting ribs closer to the player.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const z = -1.9 + 1.66 * i + jitter(0.25);
      spire(
        8.5 + side * (11.38 + jitter(0.24)),
        z,
        1.85,
        range(1.4, 2.12),
        range(1.84, 3.41),
        pick([deep, plum, shale, reef]),
      );
      spire(
        8.5 + side * (10.01 + jitter(0.35)),
        z + 0.65,
        range(0.71, 1.1),
        range(0.77, 1.61),
        range(0.51, 1.57),
      );
    }
  }
  for (let i = 0; i < 16; i++)
    spire(-2 + i * 1.49, 19.57 + jitter(0.61), 1.68, 1.43, range(0.5, 1.69), pick([plum, deep, shale]));
  for (const [x, z, w, d, h] of [
    [1.06, 0.03, 1.37, 1.57, 2.18],
    [0.76, 1.96, 0.71, 1.48, 1.67],
    [0.87, 3.25, 0.59, 0.68, 0.85],
    [1.02, 5.33, 0.57, 0.91, 0.74],
    [0.68, 6.33, 0.88, 0.84, 1.23],
    [1.15, 7.19, 0.46, 0.59, 0.49],
    [1.23, 9.67, 0.35, 0.84, 0.44],
    [0.8, 10.93, 0.84, 0.99, 1.13],
    [0.11, 11.87, 0.87, 0.68, 0.71],
    [2.38, 12.17, 0.9, 0.65, 0.32],
    [3.12, 12.56, 0.46, 0.71, 0.26],
    [4.85, 13.01, 0.66, 0.37, 0.19],
    [6.55, 13.24, 0.53, 0.69, 0.33],
    [7.6, 13.64, 0.91, 0.92, 0.84],
    [7.54, 14.87, 0.85, 1.16, 1.53],
    [7.43, 16.39, 0.94, 1.31, 1.11],
    [6.27, 17.09, 0.97, 0.96, 0.45],
    [16.31, 0.16, 1.54, 1.24, 2.38],
    [15.72, 1.96, 1.2, 1.49, 1.73],
    [15.35, 3.85, 0.79, 1.1, 1.22],
    [15.83, 5.02, 0.68, 0.73, 0.8],
    [16.34, 6.54, 0.98, 0.98, 0.94],
    [16.2, 7.68, 0.74, 0.82, 0.72],
    [16.02, 9.22, 0.54, 0.82, 0.4],
    [16.18, 11.42, 0.82, 1.06, 0.63],
    [14.73, 12.35, 0.96, 0.84, 0.55],
    [14.02, 13.16, 0.54, 0.72, 0.72],
    [14.13, 14.49, 0.58, 0.79, 0.79],
    [16.18, 15.12, 1.35, 1.36, 1.24],
    [16.82, 13.48, 1.18, 0.98, 1.73],
    [14.35, 16.21, 0.81, 0.86, 0.75],
    [8.27, 16.29, 0.71, 0.87, 0.62],
    [12.1, 16.44, 0.67, 0.78, 0.4],
    [13.45, 16.23, 0.96, 0.77, 0.31],
    [6.64, 9.55, 0.91, 0.97, 0.93],
    [6.48, 8.44, 0.79, 0.75, 0.62],
    [7.55, 8.03, 1.04, 1.03, 1.17],
    [8.65, 7.75, 1.14, 0.98, 0.79],
    [9.76, 7.85, 1.13, 0.83, 0.91],
    [10.84, 8.19, 1.09, 1.33, 1.28],
    [11.66, 8.97, 0.69, 1.33, 1.17],
    [11.65, 9.94, 0.97, 0.68, 0.7],
    [7.07, 10.19, 0.63, 0.5, 0.48],
    [9, 8.14, 1.14, 0.57, 1.21],
  ])
    spire(x, z, w, d, h);

  const slate = [0x47405a, 0x876068, 0xb37760];
  for (const { x, z } of gates) {
    for (const s of [-1, 1]) {
      spire(x + s * 1.29, z - 1.08, 0.87, 0.88, 1.59);
      spire(x + s * 1.07, z - 0.19, 0.55, 0.58, 1.04);
      spire(x + s * 0.93, z + 0.31, 0.344, 0.287, 0.296);
    }
    arch(x, z - 1.104, 0.765, 1.38, 0.665, 0.535, true);
    // A worn, fluted stone threshold, flush with the warp.
    for (let j = 0; j < 3; j++) {
      const k = count();
      for (let i = 0; i <= 12; i++) {
        const t = i / 6 - 1,
          u = x + t * 0.63,
          w = z - 0.34 + 0.296 * j - 0.115 * t * t;
        for (const [a, b, c] of [
          [-0.155, -0.053, plum],
          [-0.11, 0.013, slate[j]],
          [0.084, 0.028, slate[j]],
          [0.108, 0.024, 0xebae72],
          [0.131, -0.028, iron],
        ]) {
          const m = v(u, b + 0.005 * cos(6 * t), w + a, c, 1 - 0.35 * t * t);
          if (i && (m - k) % 5) quad(m - 6, m - 5, m, m - 1);
        }
      }
    }
  }

  // The south warp is a south-facing exit. Keep the near edge cut away
  // and sink the steps *after* the last foot contact.
  {
    const { x, z } = exit;
    const bottom = count();
    for (const t of [-0.8, 0.8]) {
      v(x + t, -0.16, z + 0.49, plum);
      v(x + t, -0.69, z + 2, deep);
    }
    quad(bottom, bottom + 1, bottom + 3, bottom + 2);
    for (let i = 0; i < 7; i++) {
      const y = 0.018 - 0.075 * max(0, i - 1);
      const w = z + 0.11 + i * 0.205,
        k = count();
      for (let j = 0; j <= 8; j++) {
        const t = j / 4 - 1;
        for (const [d, h, c] of [
          [-0.126, -0.12, deep],
          [-0.114, 0, cream],
          [-0.08, 0.007, 0xb88b71],
          [0.107, 0, shale],
          [0.118, -0.124, plum],
        ]) {
          const m = v(x + t * 0.658, y + h, w + d - 0.053 * t * t, c, (1 - 0.12 * i) * (0.93 - 0.31 * t * t));
          if (j && (m - k) % 5) quad(m - 6, m - 5, m, m - 1);
        }
      }
    }
    for (const s of [-1, 1]) {
      spire(x + s * 0.93, z + 0.97, 0.48, 0.66, 0.24);
      spire(x + s * 1.17, z + 1.79, 0.67, 0.92, 0.54);
    }
    spire(x, z + 2.46, 1.14, 0.84, 0.15, deep);
  }
  // The two paths into Room 5 share the same colour of calcite. Amber
  // marks Room 2, and the open stair back to the entrance has rose spar.
  const mint = [0x22436a, 0x0594a4, 0x41f5de, 0xd3ffed];
  const amber = [0x8d3342, 0xe86a2e, 0xffc638, 0xfff2b6];
  const rose = [0x6c2f63, 0xdd3769, 0xff8166, 0xffedaa];
  const gleams = [];
  function spar(x, y, z, r, h, lx, lz, pal) {
    const n = 5,
      a = range(0, tau);
    // Duplicate the boundaries of the prism for sharp facet highlights.
    for (let i = 0; i < n; i++) {
      const k = count(),
        lum = 0.9 + 0.25 * cos(i * 2.51) + 0.12 * sin(i * 5.74);
      for (const [t, s, c] of [
        [0, 0.7, pal[0]],
        [0.3, 1, pal[1]],
        [0.71, 0.84, pal[2]],
        [0.76, 0.91, pal[3]],
      ]) {
        for (let j = 0; j < 2; j++) {
          const b = ((i + j) * tau) / n + a;
          v(
            x + t * lx + r * s * cos(b),
            y + h * (t + 0.052 * sin(b * 2) * t),
            z + t * lz + r * s * sin(b),
            c,
            lum * (j ? 1.27 : 0.91),
          );
        }
        const b = count() - 2;
        if (b > k) quad(b - 2, b, b + 1, b - 1);
      }
      const q = v(x + lx, y + h, z + lz, pal[3], 1.76);
      tri(q - 2, q, q - 1);
    }
  }
  function cluster(x, y, z, s, pal) {
    bead(x, y - 0.03 * s, z, 0.36 * s, 0.214 * s, 0.28 * s, reef, 8);
    const l = jitter(0.14);
    spar(x, y, z, 0.139 * s, 0.93 * s, s * l, -0.114 * s, pal);
    for (let i = 0; i < 6; i++) {
      const a = 2.4 * i,
        d = range(0.125, 0.26) * s,
        h = range(0.28, 0.76) * s;
      spar(
        x + cos(a) * d,
        y,
        z + sin(a) * d * 0.67,
        0.084 * s,
        h,
        0.204 * s * cos(a),
        0.179 * s * sin(a),
        pal,
      );
    }
    gleams.push([x, y + 0.33 * s, z, 0.985 * s, pal[2]]);
  }
  for (const { x, z, to } of gates) {
    const pal = to === "24.32" ? mint : amber;
    for (const side of [-1, 1]) {
      cluster(x + side * 0.928, 0.191, z + 0.373, 0.73, pal);
      cluster(x + side * 1.29, 1.483, z - 0.81, side < 0 ? 0.74 : 0.48, pal);
    }
  }
  for (const s of [-1, 1]) cluster(exit.x + s * 0.793, 0.12, exit.z + 0.676, 0.65, rose);
  for (const [x, y, z, s, pal] of [
    [6.31, 1.47, 1.98, 1, rose],
    [10.67, 1.51, 1.7, 1.03, mint],
    [11.11, 0.91, 3.08, 0.74, mint],
    [2.06, 1.31, 15.56, 0.83, mint],
    [4.57, 0.75, 15.63, 1.01, rose],
    [7.58, 1.21, 15.04, 1.14, mint],
    [1.05, 0.89, 5.63, 1.02, amber],
    [0.73, 0.94, 6.22, 1.34, mint],
    [0.87, 0.86, 10.98, 0.7, rose],
    [6.45, 0.56, 9.71, 0.88, rose],
    [11.9, 0.81, 9.16, 0.96, amber],
    [15.25, 0.98, 4.13, 0.87, mint],
    [16.38, 0.77, 6.65, 1.03, rose],
    [15.94, 0.28, 9.31, 0.64, mint],
    [14.22, 0.45, 14.49, 0.88, amber],
    [13.33, 0.12, 16.27, 0.57, mint],
    [7.13, 0.35, 3.94, 0.7, mint],
    [7.5, 0.6, 13.69, 0.58, mint],
    [2.27, 0.12, 12.19, 0.5, mint],
    [8.78, 0.91, 7.85, 0.68, mint],
  ])
    cluster(x, y, z, s, pal);

  // Curtains of kelp, each blade creased along a central midrib.
  function kelp(x, y, z, s, warm = false) {
    const bottom = warm ? 0x6c2750 : 0x103d50;
    const mid = warm ? 0xe04940 : pick([0x147869, 0x159678, 0x058078]);
    const top = warm ? 0xffac46 : pick([0xb8dc55, 0x68e493, 0x4adccc, 0xd9e959]);
    for (let i = 0; i < 8; i++) {
      const a = 2.4 * i,
        h = range(0.34, 0.79) * s,
        l = range(0.24, 0.62) * s,
        w = range(0.052, 0.143) * s;
      for (let j = 0; j <= 5; j++) {
        const t = j / 5,
          bend = a + 0.41 * t * t,
          R = l * t * (1 - 0.17 * sin(t * PI));
        const k = count(),
          c = t < 0.5 ? mix(bottom, mid, 2 * t) : mix(mid, top, sq(2 * t - 1));
        for (const side of [-1, 0, 1]) {
          const width = side * w * (0.115 + sin(t * PI) ** 0.7);
          const lift = sin(t * PI * 0.64 + (0.34 * t * l) / s) * h - 0.27 * l * t ** 3;
          v(
            x + cos(bend) * R - sin(bend) * width,
            y + lift - 0.27 * abs(width),
            z + sin(bend) * R + cos(bend) * width,
            c,
            side === 0 ? 1.26 : side === 1 ? 0.83 : 0.63,
          );
        }
        if (j) for (const p of [k, k + 1]) quad(p - 3, p - 2, p + 1, p);
      }
    }
  }
  // Ruffled, hollow cup corals in colonies at the splash line.
  function cups(x, y, z, s) {
    const outer = pick([pink, 0xf98439, 0xf54a4b]);
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4,
        dx = s * 0.174 * cos(a),
        dz = s * 0.174 * sin(a);
      const h = s * range(0.16, 0.45),
        r = s * range(0.054, 0.099);
      const base = count(),
        n = 6;
      for (const [t, w, c] of [
        [0, 0.62, plum],
        [0.69, 0.81, outer],
        [0.96, 1.18, 0xff9253],
        [1, 0.98, cream],
        [0.96, 0.77, citron],
        [0.73, 0.55, 0x93273d],
      ]) {
        const k = count();
        for (let j = 0; j < n; j++) {
          const b = (j * tau) / n + a;
          v(
            x + dx * (0.7 + t * 0.65) + r * w * cos(b),
            y + h * t + 0.012 * sin(b * 3),
            z + dz * (0.7 + t * 0.65) + r * w * sin(b),
            c,
          );
        }
        if (k !== base) join(k - n, k, n);
      }
      for (let j = 2; j < n; j++) tri(base + 5 * n, base + 5 * n + j, base + 5 * n + j - 1);
    }
  }

  // The arches have a fringe of small dripstones and a garden on
  // their upper rim. Keep the centre of each opening clear.
  function fringe(x, z, h, r, thick, depth) {
    for (let i = 0; i < 21; i++) {
      const t = ((i + 0.5) * PI) / 21;
      const u = x - r * cos(t),
        b = (h + 0.31) * sin(t) - 0.31;
      const s = range(0.06, 0.12);
      const n = 6,
        k = count();
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n;
        v(u + cos(a) * s, b + 0.14, z + depth * 0.43 + s * sin(a), 0x815354);
      }
      const tip = v(u + 0.06 * cos(t), b - s * range(1.3, 3.6), z + depth * 0.43, 0x8eeedd);
      for (let j = 0; j < n; j++) tri(k + j, k + ((j + 1) % n), tip);
    }
    const top = h + thick;
    for (let j = -4; j < 5; j++) {
      const t = j * 0.191,
        w = z + depth * 0.4,
        u = x + t * r;
      const y = top - 0.18 - t * t * (h + 0.4) * 0.42;
      bead(u, y, w, 0.28, 0.164, 0.18, pick([reef, shale, iron]), 7);
      if (j % 3) kelp(u, y + 0.064, w, 0.65, j === 2);
      else cups(u, y + 0.03, w, 0.69);
    }
  }
  fringe(8.61, 1.41, 1.68, 1.68, 0.79, 0.58);
  fringe(3.17, 15.42, 1.17, 1.26, 0.67, 0.5);
  for (const { x, z } of gates) {
    fringe(x, z - 1.104, 1.38, 0.765, 0.665, 0.535);
    for (const s of [-1, 1]) {
      kelp(x + 1.169 * s, 0.1, z + 0.31, 0.68);
      cups(x + 1.01 * s, 0.016, z + 0.65, 0.51);
    }
  }

  for (const [x, y, z, s] of [
    [1.08, 1.38, 2.19, 1.17],
    [1.22, 0.54, 3.32, 0.86],
    [0.97, 0.47, 5.06, 0.93],
    [0.74, 0.35, 7.41, 1.22],
    [1.15, 0.19, 9.69, 0.8],
    [1.09, 0.99, 10.8, 0.76],
    [6.37, 1.01, 3.31, 1.27],
    [7.46, 0.22, 4.01, 0.86],
    [10.19, 0.112, 4.04, 1.1],
    [11.09, 1.39, 1.46, 0.86],
    [15.42, 0.93, 3.64, 1.34],
    [15.84, 0.55, 5.13, 1.05],
    [16.17, 0.48, 7.83, 1.29],
    [16.27, 0.28, 11.43, 1.29],
    [14.86, 0.33, 12.48, 0.96],
    [6.5, 0.38, 8.61, 0.9],
    [7.67, 1.01, 8.12, 0.94],
    [10.89, 0.94, 8.28, 0.97],
    [11.97, 0.96, 9.57, 0.92],
    [11.58, 0.64, 10.11, 0.64],
    [4.88, 0.03, 13.13, 0.84],
    [6.42, 0.16, 13.26, 0.86],
    [7.86, 1.08, 15.31, 1.25],
    [14.29, 0.31, 14.86, 1.02],
    [11.86, 0.14, 16.52, 0.68],
    [13.33, 0.18, 16.43, 0.97],
    [1.66, 0.94, 15.3, 1.28],
    [4.91, 0.55, 15.84, 1.19],
    [5.93, 0.29, 17.26, 1.11],
  ]) {
    kelp(x, y, z, s);
    if (random() < 0.47) cups(x + 0.145 * s, y - 0.025, z + 0.036, s * 0.67);
  }

  // The isolated corner of the outside rock (314) sits at elevation zero,
  // separated from the exit by solid ridge. Leave a small bare skerry.
  bead(15, -0.159, 17, 0.516, 0.159, 0.47, shale, 10);

  // Bring the tidal edge up in broken scales of rock. Follow individual
  // exposed banks, skipping the lip of a jump and both kinds of doorway.
  const portal = (x, z, r) => map.warps.some((w) => hypot(x - w.x, z - w.z) < r);
  const shingle = [0x7e4b55, 0x824954, 0xac6150, 0xd68a52, 0xe49064, 0xa85e4c];
  for (const [x, z, dx, dz] of banks) {
    if (portal(x, z, 0.91) || jump(x - dx * 0.5, z - dz * 0.5)) continue;
    const size = range(0.61, 1);
    for (let i = 0; i < 6; i++) {
      const a = jitter(0.51),
        d = jitter(0.096);
      const u = x + dz * a + dx * d,
        w = z + dx * a + dz * d;
      if (portal(u, w, 1)) continue;
      const r = min(range(0.078, 0.31) * size, 0.294 - max(0, -d));
      const y = -0.094 + r * 0.14;
      bead(u, y, w, r * (1 - 0.38 * abs(dx)), r * 0.72 + 0.098, r * (1 - 0.4 * abs(dz)), pick(rock));
      if (i % 2) {
        const b = range(0.14, 0.283),
          p = u - b * dx,
          q = w - b * dz;
        if (edge(p, q) > 0.06) bead(p, -0.024, q, r * 0.65, r * 0.36 + 0.023, r * 0.44, pick(shingle));
      }
    }
    if (random() < 0.33) {
      const a = jitter(0.32),
        u = x + dz * a,
        w = z + dx * a;
      if (random() < 0.74) kelp(u, -0.08, w, 0.47 * size, random() < 0.33);
      else cups(u, -0.06, w, 0.52 * size);
    }
  }

  // Worn, asymmetric limestone flakes, almost flush in the sandy floor.
  // Vary the density in groups and leave the swept middle of each track open.
  function flake(x, y, z, r, c) {
    const n = 6,
      a = jitter(0.8),
      ratio = range(0.4, 0.81),
      k = count();
    for (let j = 0; j < n; j++) {
      const b = (j * tau) / n,
        u = cos(b) * r * range(0.8, 1.18),
        w = sin(b) * r * ratio;
      v(x + u * cos(a) - w * sin(a), y - 0.003, z + u * sin(a) + w * cos(a), c, 0.77 - 0.23 * sin(b));
    }
    const p = v(x - 0.07 * r, y + 0.009 + 0.041 * r, z - 0.096 * r, c, 1.19);
    for (let j = 0; j < n; j++) tri(p - n + j, p, p - n + ((j + 1) % n));
  }
  const sandStone = [0xdd8852, 0xf6ae65, 0xe59959, 0xffd180, 0xe5945b];
  for (const [x, z] of tiles) {
    for (let j = 0; j < 9; j++) {
      const a = x + jitter(0.5),
        b = z + jitter(0.5);
      const d = edge(a, b),
        busy = wear(a, b) > 0.87 || d < 0.32;
      if (d < 0.07 || (!busy && random() < 0.61)) continue;
      const n = busy ? 5 : 3;
      for (let i = 0; i < n; i++) {
        const u = a + jitter(0.21),
          w = b + jitter(0.17);
        if (edge(u, w) < 0.094 || portal(u, w, 0.71) || !walk(round(u), round(w))) continue;
        const r = (0.023 + 0.135 * random() ** 3) * (busy ? 1 : 0.6);
        const c = pick(d < 0.34 ? shingle : sandStone);
        if (d < 0.27 && r > 0.117) bead(u, -0.018, w, r, r * 0.48, r * 0.66, c);
        else flake(u, height(u, w) + 0.007, w, r, c);
      }
    }
  }

  // Exposed shell fossils. Raised ribs radiate from a logarithmic coil
  // and broken sutures taper into the ground at the outer edge.
  function fossil(x, z, r, phase) {
    const y = height(x, z) + 0.016;
    function shell(t) {
      const a = phase - t * 12.2,
        b = r * exp(2.41 * (t - 1));
      return [x + b * cos(a), z + b * 0.82 * sin(a), a, b];
    }
    for (const side of [0, 1])
      stroke(54, (t) => {
        const [u, w, , b] = shell(t);
        return [
          u,
          y + side * 0.009,
          w,
          max(0.004, b * (side ? 0.12 : 0.225)) * (1 - 0.85 * smooth(t, 0.92, 1)),
          side ? mix(0xd98656, cream, t) : 0x984d46,
        ];
      });
    for (let i = 0; i < 15; i++) {
      const [u, w, a, b] = shell(0.47 + i * 0.035);
      stroke(4, (t) => {
        const h = a - 0.49 * t,
          d = b * (0.13 + 0.49 * t);
        return [u - d * cos(h), y + 0.01, w - 0.8 * d * sin(h), 0.016 * sin(t * PI), 0xffd382];
      });
    }
  }
  for (const [x, z, r, a] of [
    [5.43, 6.52, 0.4, 2.9],
    [2.34, 9.57, 0.36, 2.4],
    [11.96, 5.29, 0.31, 3.87],
    [12.64, 14.76, 0.36, 0.27],
  ])
    fossil(x, z, r, a);

  // Salt weathering on the exposed top facets. Interpolate directly in
  // the crown triangles so the low flecks stay in contact even on a tilt.
  for (const { k, n, far, c } of crowns) {
    const start = floor(n * random());
    for (let j = 0; j < 9; j++) {
      const angle = (start + floor(j / 3)) % n;
      const a = 3 * (k - n + angle),
        b = 3 * (k - n + ((angle + 1) % n));
      const t = range(0.44, 1.24),
        u = random();
      const at = (q) => lerp(pos[k * 3 + q], lerp(pos[a + q], pos[b + q], u), t);
      const x = at(0),
        y = at(1),
        z = at(2);
      const shade = mix(c, j % 3 ? 0xdab084 : plum, 0.45);
      const r = range(0.036, 0.149);
      flake(x, y + 0.011, z, r, tint(shade, 0.78 - far * 0.62));
    }
  }

  // Gorgonians fan towards the water on the shadowed side of the rock.
  // Fork the branches in a tilted plane, with small ivory feeding tips.
  function fan(x, y, z, s, turn) {
    const dx = cos(turn),
      dz = sin(turn);
    function fork(a, h, b, heading, len, r, level) {
      const u = a + cos(heading) * len,
        v1 = h + sin(heading) * len,
        w = b + jitter(len * 0.32);
      const c = mix(0xb52441, 0xff663f, 1 - level / 4);
      const k = count();
      for (const [p, q, t, l] of [
        [a, h, b, r],
        [u, v1, w, r * 0.72],
      ]) {
        for (let j = 0; j < 5; j++) {
          const f = (tau * j) / 5;
          const R = p + sin(heading) * l * cos(f),
            S = t + l * sin(f);
          v(x + R * dx - S * dz, y + q - l * cos(heading) * cos(f), z + R * dz + S * dx, c);
        }
      }
      join(k, k + 5, 5);
      if (level) {
        for (const side of [-1, 1]) {
          const d = heading * 0.78 + (0.22 * PI) / 2 + side * range(0.31, 0.66);
          fork(u, v1, w, d, len * range(0.67, 0.92), r * 0.76, level - 1);
        }
      } else bead(x + u * dx - w * dz, y + v1, z + u * dz + w * dx, 0.029, 0.034, 0.029, 0xffcb6a);
    }
    fork(0, 0, 0, PI / 2, 0.298 * s, 0.072 * s, 4);
    for (const d of [-1, 1]) fork(0, 0, 0, PI / 2 + d * 0.94, 0.305 * s, 0.059 * s, 3);
  }
  for (const [x, y, z, s, turn] of [
    [-0.93, 0.62, 5.94, 1.21, 0.59],
    [-0.79, 0.92, 10.21, 1.12, 0.93],
    [0.17, -0.19, 12.87, 1.03, 0.52],
    [1.14, 0.39, 3.7, 0.84, 0.45],
    [11.08, 0.72, 2.68, 0.82, 0.64],
    [16.15, 0.46, 7.38, 0.87, -0.78],
    [15.88, 0.71, 13.14, 1.22, -0.81],
    [6.91, 1, 15.45, 1.06, -0.7],
    [1.47, 0.91, 14.65, 0.91, 0.53],
    [13.9, 0.45, 16, 0.66, -0.77],
    [6.69, 0.16, 8.08, 0.72, 0.54],
  ]) {
    bead(x, y - 0.081, z, 0.31, 0.22, 0.31, reef);
    fan(x, y, z, s, turn);
  }

  // Small five-rayed stars among the tide wrack, well off the main track.
  for (const [x, z, r] of [
    [2.17, 2.67, 0.186],
    [3.06, 3.24, 0.119],
    [5.05, 8.86, 0.165],
    [4.58, 11.96, 0.19],
    [5.05, 11.89, 0.111],
    [13.16, 7.69, 0.208],
    [15.17, 10.55, 0.164],
    [11.74, 15.1, 0.178],
    [9.33, 5.91, 0.197],
  ]) {
    const a = range(0, tau),
      y = height(x, z) + 0.013;
    const k = count();
    for (let i = 0; i < 10; i++) {
      const b = a + (i * PI) / 5,
        l = r * (i % 2 ? 0.35 : 1);
      v(x + cos(b) * l, y, z + sin(b) * l, i % 2 ? 0xad3541 : 0xfc6640);
    }
    const top = v(x, y + 0.045, z, 0xffae40);
    for (let i = 0; i < 10; i++) tri(k + i, top, k + ((i + 1) % 10));
  }
  for (let j = 0; j < 590; j++) {
    const x = range(-1, 18),
      z = range(0.4, 17.9),
      d = edge(x, z);
    if (d > -0.14 || d < -1.56 || portal(x, z, 1.36)) continue;
    const c = pick([0x35b9c3, 0x5edacf, spray]),
      r = range(0.017, 0.071);
    flake(x, tide(x, z) + 0.014, z, r, c);
  }

  // Light returned by the crystals tints their sockets and the lip of
  // each tunnel. Keep the glow close to the mineral and above water.
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i],
      y = pos[i + 1],
      z = pos[i + 2];
    if (y < -0.085) continue;
    for (const [u, h, w, r, light] of gleams) {
      if (abs(x - u) > r || abs(z - w) > r) continue;
      const d = (sq(x - u) + sq(y - h) + sq(z - w)) / sq(r);
      if (d >= 1) continue;
      const c = paint(light),
        k = 0.32 * sq(1 - d);
      col[i] += k * c.r;
      col[i + 1] += k * c.g;
      col[i + 2] += k * c.b;
    }
  }
  finish();
}
