// Seafloor Cavern, Room 9 • the tide dial
export const name = "Seafloor Cavern";
export const indoor = true;

// The two Kyogre events share (17,38). Keep their live graphics 197/205,
// never substitute a person. Archie and Maxie also share a starting tile.
// Event 6 is the removable Earthquake TM, handled by the prop compiler.
export const actors = { 1: 0, 2: 2, 3: 8, 4: 3, 5: 7, 7: 0 };

export default function seafloor({ T, root, map, random }) {
  const { sin, cos, PI, min, max, abs, floor, round, exp, hypot, sqrt } = Math;
  const { smoothstep: smooth, lerp } = T.MathUtils;
  const { width, height, tile, solid } = map;
  const tau = 2 * PI,
    sides = [-1, 1];
  const range = (a, b) => lerp(a, b, random());
  const jitter = (a) => range(-a, a);
  const pick = (a) => a[floor(a.length * random())];
  const sat = (t) => min(1, max(0, t));
  const sq = (t) => t * t;
  const bell = (t) => exp(-t * t);
  const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const colors = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), sat(t));
  const tint = (a, f) => paint(a).clone().multiplyScalar(f);
  const ink = 0x151428,
    basalt = 0x302943,
    ash = 0x615069,
    berry = 0x693145;
  const jade = 0x235065,
    enamel = 0x189998,
    mist = 0x83e4cb,
    pearl = 0xfff4c8;
  const bronze = 0x96503a,
    gold = 0xe69b42,
    honey = 0xffd77a;
  const fire = new T.Color(2.42, 0.207, 0.016),
    amber = new T.Color(2.48, 0.94, 0.15);
  const ice = new T.Color(0.41, 1.76, 2.16),
    white = new T.Color(1.86, 2.18, 1.98);

  // Clockwise rings in map space. Compute shared normals before
  // splitting by the field renderer's five-tile visibility cells.
  const xyz = [],
    rgb = [],
    indices = [];
  function pt(x, y, z, c, k = 1) {
    const p = paint(c);
    rgb.push(p.r * k, p.g * k, p.b * k);
    return xyz.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => indices.push(a, b, c);
  function quad(a, b, c, d) {
    indices.push(a, b, d, b, c, d);
  }
  function join(a, b, closed = true) {
    const n = a.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n;
      quad(a[i], b[i], b[j], a[j]);
    }
  }
  function lid(ring, center) {
    ring.forEach((p, i) => tri(p, center, ring[(i + 1) % ring.length]));
  }
  function finish() {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const normals = geo.attributes.normal.array;
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i] * 3,
        b = indices[i + 1] * 3,
        c = indices[i + 2] * 3;
      const x = max(-1, min(6, floor((xyz[a] + xyz[b] + xyz[c] + 1.5) / 15)));
      const z = max(-1, min(9, floor((xyz[a + 2] + xyz[b + 2] + xyz[c + 2] + 1.5) / 15)));
      const kind = i < floorEnd ? 6 : 0;
      const id = (z * 64 + x) * 8 + kind;
      if (!groups.has(id)) groups.set(id, { kind, seen: new Map(), p: [], n: [], c: [], ix: [] });
      const g = groups.get(id);
      for (const j of [a, b, c]) {
        if (!g.seen.has(j)) {
          g.seen.set(j, g.p.length / 3);
          g.p.push(xyz[j], xyz[j + 1], xyz[j + 2]);
          g.c.push(rgb[j], rgb[j + 1], rgb[j + 2]);
          g.n.push(normals[j], normals[j + 1], normals[j + 2]);
        }
        g.ix.push(g.seen.get(j));
      }
    }
    const material = new T.MeshLambertMaterial({ vertexColors: true });
    for (const { p, n, c, ix, kind } of groups.values()) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      g.setIndex(ix);
      const mesh = new T.Mesh(g, material);
      mesh.name = kind === 6 ? "Olivine sand" : "Tide chamber";
      mesh.receiveShadow = true;
      mesh.castShadow = kind === 0;
      mesh.userData.fieldMaterial = kind;
      root.add(mesh);
    }
  }

  // The lower terrace reuses 211 for walkable sediment and solid shelves.
  // The closed edge of the lagoon still has ocean behavior.
  const wet = (x, z) => {
    const t = tile(x, z);
    return t === 0x14e || t === 0x14f || t === 0x170 || (t >= 0x281 && t <= 0x292);
  };
  const open = (x, z) => x >= 0 && z >= 0 && x < width && z < height && (!solid(x, z) || wet(x, z));
  const dry = (x, z) => open(x, z) && !wet(x, z);
  const [exit] = map.warps;
  const steps = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (tile(x, z) === 0x204) steps.push(z);
    }

  // Distance to a union of unit squares. Use the outside as a natural
  // bed for the columns, and the inside for contact shade and shallows.
  function distance(x, z, test) {
    let d = 6.25;
    const a = round(x),
      b = round(z);
    for (let j = b - 3; j <= b + 3; j++)
      for (let i = a - 3; i <= a + 3; i++) {
        const dd = sq(max(0, abs(x - i) - 0.5)) + sq(max(0, abs(z - j) - 0.5));
        if (dd < d && test(i, j)) d = dd;
      }
    return sqrt(d);
  }
  const wall = (x, z) => !open(x, z);
  const bank = (x, z) => !wet(x, z);

  // The camera looks north. Leave the near lip of every turn cut down
  // even where the path is just one tile wide. No runtime wall cutout.
  function clearance(x, z) {
    let h = 4.9;
    const a = round(x),
      b = round(z);
    for (let j = b - 5; j <= b; j++)
      for (let i = a - 2; i <= a + 2; i++) {
        if (!open(i, j)) continue;
        const side = max(0, abs(x - i) - 0.39);
        h = min(h, 0.12 + max(0, z - j - 0.22) * 0.88 + max(0, j - z - 0.05) * 4.1 + side * 1.88);
      }
    return h;
  }

  // Shafts from narrow rents in the roof. Project a broken fan through
  // world space, so its bands meet on sand, tilted rock and flooded floor.
  const shafts = [
    [5, 3.82, 1.08, 2.6],
    [14.08, 5.04, 0.74, 1.57],
    [11.46, 9.4, 0.72, 1.7],
    [12.73, 14.58, 0.71, 2],
    [11.44, 19.23, 0.9, 2.28],
    [12.77, 23.35, 0.62, 1.85],
    [11.3, 27.16, 1.13, 2.5],
    [6.56, 31.17, 0.78, 2.2],
    [5.3, 37.5, 1.16, 3.1],
    [10.24, 41.73, 0.83, 1.84],
    [17, 38, 1.35, 4.8],
    [20.28, 37.3, 0.69, 3.4],
    [14.45, 38.84, 0.57, 2.12],
    [17.1, 42.32, 1.17, 2.15],
    [22.53, 42, 0.54, 1.19],
  ];
  function beam(x, y, z) {
    let glow = 0;
    for (const [cx, cz, w, l] of shafts) {
      const u = (x - cx + 0.51 * (z - cz) - 0.65 * y) / w,
        v = (z - cz + 0.23 * y) / l;
      if (abs(u) > 2.5 || abs(v) > 2.6) continue;
      glow +=
        bell(v) *
        (0.24 * bell(u) +
          0.83 * bell((u + 0.14) * 3.68) +
          0.46 * bell((u - 0.56) * 6) +
          0.33 * bell((u + 0.91) * 8));
    }
    return glow;
  }
  const track = [
    [2, 2],
    [5, 2.92],
    [5, 4],
    [8, 3.6],
    [11.83, 4.29],
    [14, 5],
    [12, 5.28],
    [12, 12],
    [12.4, 14.5],
    [11.93, 19.15],
    [12, 26.49],
    [10, 27.43],
    [8, 28.58],
    [7, 30.66],
    [5.44, 32.57],
    [5, 35.55],
    [5.33, 38.92],
    [6.54, 40.26],
    [9.5, 41.5],
    [13.12, 41.56],
    [15, 42.65],
    [17, 42.28],
    [20.2, 42.7],
    [23, 41.8],
  ];
  function wear(x, z) {
    let d = 4;
    for (let i = 1; i < track.length; i++) {
      const [a, b] = track[i - 1],
        u = track[i][0] - a,
        v = track[i][1] - b;
      const t = sat(((x - a) * u + (z - b) * v) / (u * u + v * v));
      d = min(d, sq(x - a - t * u) + sq(z - b - t * v));
    }
    return sqrt(d);
  }
  function sand(x, z) {
    const broad = 0.55 * sin(x * 2.06 + z * 1.13) + 0.45 * cos(z * 2.93 - x * 1.27);
    const ripple = sin(z * 8.43 + x * 3.3 + 1.7 * broad) + 0.48 * cos(17 * x - z * 13);
    const lane = 1 - smooth(wear(x, z) + 0.14 * broad + 0.083 * ripple, 0.32, 1.37);
    const s = beam(x, 0, z);
    const rim = distance(x, z, wall);
    const old = smooth(z, 14, 32);
    const c = mix(
      mix(0x633446, 0xa75d49, 0.54 + 0.33 * broad),
      mix(0xd47b4b, 0xffc380, 0.26 + 0.32 * old + 0.16 * broad),
      lane * 0.84 + 0.04 * ripple,
    );
    c.lerp(paint(0x4c3a51), 0.46 * old * (1 - lane));
    c.multiplyScalar(0.84 + 0.08 * broad + 0.064 * ripple + jitter(0.05));
    c.r += 0.72 * s;
    c.g += 0.58 * s;
    c.b += 0.253 * s;
    const glow = bell((rim - 0.257) * 2.2);
    c.r += 0.13 * glow;
    c.g += 0.038 * glow;
    c.lerp(paint(0x381f36), 0.86 * (1 - smooth(rim + 0.035 * ripple, 0, 0.62)));
    if (z > 38 && x > 11) c.lerp(paint(0x347b81), 0.75 * (1 - smooth(distance(x, z, wet), 0, 0.63)));
    return c;
  }

  // Tapered brush strokes. A horizontal inlay is wound from its outside
  // edge inward. A positive angle runs east to south.
  function stroke(line, r, c, y, fade = 0) {
    let prev;
    for (let i = 0; i < line.length; i++) {
      const [x, z] = line[i],
        a = line[max(0, i - 1)],
        b = line[min(line.length - 1, i + 1)];
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        t = i / (line.length - 1);
      const k = (r * lerp(1, 0.08 + 0.92 * sin(PI * t), fade)) / hypot(dx, dz);
      const pair = sides.map((s) => pt(x + s * dz * k, y, z - s * dx * k, c));
      if (prev) quad(prev[0], pair[0], pair[1], prev[1]);
      prev = pair;
    }
  }
  function arc(x, z, rx, rz, from, to, r, c, y, fade = 0, n = 32) {
    stroke(
      seq(n + 1, (i) => {
        const a = lerp(from, to, i / n);
        return [x + rx * cos(a), z + rz * sin(a)];
      }),
      r,
      c,
      y,
      fade,
    );
  }
  function chip(x, y, z, w, d, q, c, n = 6) {
    const ring = seq(n, (i) => {
      const a = (tau * i) / n,
        u = w * cos(a) * range(0.74, 1.14),
        v = d * sin(a) * range(0.76, 1.08);
      return pt(x + u * cos(q) - v * sin(q), y, z + u * sin(q) + v * cos(q), c, range(0.8, 1.13));
    });
    lid(ring, pt(x, y + 0.004, z, c, 1.17));
  }
  // Keep the ground continuous right up to the lip. Bend the exposed
  // corners, sharing the same control points with the vertical wet rim.
  const cuts = 7,
    knots = new Map();
  function knot(i, j) {
    const key = i + 512 * j;
    if (!knots.has(key)) {
      let x = i / cuts - 0.5,
        z = j / cuts - 0.5;
      const bend = (a, b) => {
        const u = a / cuts,
          v = b / cuts;
        const nw = +wet(u - 1, v - 1),
          ne = +wet(u, v - 1),
          sw = +wet(u - 1, v),
          se = +wet(u, v);
        const k = (nw + ne + sw + se) % 2;
        return [k * (ne + se - nw - sw), k * (sw + se - nw - ne)];
      };
      if (z > 31 && x > 10) {
        const a = round(i / cuts) * cuts,
          b = round(j / cuts) * cuts;
        const [u, v] = bend(a, b);
        const t = 0.13 * bell((i - a) * 0.57) * bell((j - b) * 0.57);
        x += u * t;
        z += v * t;
      }
      const u = x + 0.027 * sin(x * 5 + z * 4.26) + jitter(0.018);
      const v = z + 0.028 * cos(z * 6 - x * 3.4) + jitter(0.018);
      knots.set(key, { x: u, z: v });
    }
    return knots.get(key);
  }
  const edges = [];
  function surface(water) {
    function vertex(i, j) {
      const k = knot(i, j);
      if (water) return (k.sea ??= pt(k.x, tide(k.x, k.z), k.z, waterColor(k.x, k.z)));
      return (k.land ??= pt(k.x, -0.014, k.z, sand(k.x, k.z)));
    }
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        if (!open(x, z) || water !== wet(x, z)) continue;
        for (let i = x * cuts; i < (x + 1) * cuts; i++)
          for (let j = z * cuts; j < (z + 1) * cuts; j++) {
            const a = vertex(i, j),
              b = vertex(i, j + 1),
              c = vertex(i + 1, j + 1),
              d = vertex(i + 1, j);
            if (random() < 0.5) quad(a, b, c, d);
            else quad(b, c, d, a);
          }
        for (const [u, v] of [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ]) {
          if (wall(x + u, z + v)) edges.push({ x: x + u * 0.5, z: z + v * 0.5, u, v, water });
          if (!water || !dry(x + u, z + v)) continue;
          let last;
          for (let i = 0; i <= cuts; i++) {
            const k = knot(
              (x + 0.5 + u * 0.5) * cuts - (i - cuts * 0.5) * v,
              (z + 0.5 + v * 0.5) * cuts + (i - cuts * 0.5) * u,
            );
            const row = [
              pt(k.x, -0.18, k.z, 0x1b3752),
              pt(k.x, -0.052, k.z, 0x267582),
              pt(k.x, -0.014, k.z, 0xcb9961),
            ];
            if (last) join(last, row, false);
            last = row;
          }
        }
      }
  }
  surface(false);
  // Clumps of broken shell and scales of mica in the travel direction.
  for (let i = 0; i < 790; i++) {
    const x = range(2, 24),
      z = range(2, 44);
    if (!dry(round(x), round(z))) continue;
    const q = range(-0.8, 0.8),
      d = wear(x, z);
    for (let j = 0; j < 7; j++) {
      const a = x + jitter(0.42),
        b = z + jitter(0.32);
      if (!dry(round(a), round(b)) || distance(a, b, wall) < 0.13) continue;
      const r = range(0.025, 0.15) * (d < 0.6 ? 0.62 : 1);
      chip(
        a,
        -0.011,
        b,
        r,
        r * range(0.32, 0.66),
        q + jitter(0.27),
        pick(d < 0.8 ? [0xc47b53, 0xefa76b, 0xffce85, 0xe39863] : [0x85454b, 0x733746, 0xbf775b, 0xdf9762]),
      );
    }
  }
  const floorEnd = indices.length;

  // The blue eye deepens towards the northern spring (14e/f). A wash
  // of light crosses the water where the surface rings catch the sun.
  const tide = (x, z) => -0.092 + 0.004 * sin(4 * x + 13 * z) + 0.003 * cos(z * 16 - x * 3);
  function waterColor(x, z) {
    const dx = x - 17,
      dz = z - 38;
    const d = hypot(dx, dz * 1.08),
      bankD = distance(x, z, bank);
    const wave = sin(8 * z + sin(x * 2.3 + z)) * 0.72 + 0.28 * sin(17 * z + 3 * x);
    const lens = beam(x, 0, z);
    const s = sin(2.8 * x - 1.3 * z) + 0.72 * cos(2.7 * z + x * 2) + wave * 0.21;
    const c = mix(0x101343, 0x115692, 0.41 + 0.19 * s + 0.24 * smooth(z, 34, 37));
    c.lerp(paint(0x07acc4), 0.68 * bell((d - 2.28 + 0.067 * s) * 1.34));
    c.lerp(paint(0x15dbc8), 0.79 * bell((bankD - 0.51 + 0.06 * wave) * 1.36));
    c.lerp(paint(0x153559), 0.8 * bell(bankD * 4));
    const ray = (0.74 + 0.16 * wave + 0.071 * s) * lens;
    // Broken nets of light on the shelf, dark blue in the deep channel.
    const u = sin(x * 6.7 + z * 2.5 + s),
      v = cos(x * 2.9 - z * 8 - 0.7 * wave);
    const net = bell((u + v + 0.33 * cos(6.8 * z + 4 * x)) * 5);
    const glints = net * bell((bankD - 0.72) * 1.37);
    c.g += 0.17 * glints;
    c.b += 0.14 * glints;
    c.r += 0.049 * glints;
    const spill = min(hypot(x - 13.78, z - 34.5), hypot(x - 21.31, z - 34.5));
    // Broad, broken refractions where each fall rolls over the shelf.
    // Let the deep centre stay quiet inside the inlaid ring.
    const curl = spill + 0.11 * sin(4 * x + z) + 0.056 * s;
    const focus = bell((curl - 1.26) * 5) + 0.55 * bell((curl - 1.73) * 6);
    c.lerp(paint(mist), 0.35 * focus * (0.55 + 0.45 * cos(3 * x - 2 * z)));
    c.lerp(paint(ice), 0.61 * bell(spill * 1.59));
    c.g += 0.58 * ray;
    c.b += 0.86 * ray;
    c.r += 0.255 * ray;
    c.lerp(paint(0x102554), 0.72 * bell(d * 0.82));
    c.multiplyScalar(0.91 + 0.105 * wave + 0.048 * sin(3 * x - 19 * z));
    return c;
  }
  surface(true);
  // The submerged tide dial. These arcs belong to the basin and remain
  // when the script recalls its occupant. No geometry above water here.
  const blueInk = 0x114778,
    seaGold = 0x7adbbc,
    blueIce = 0x46edee;
  for (const [r, w, c, y] of [
    [2.23, 0.206, blueInk, -0.081],
    [2.42, 0.022, seaGold, -0.078],
    [2.05, 0.026, blueIce, -0.078],
    [1.88, 0.012, 0x29b6c6, -0.078],
  ]) {
    arc(17, 38, r, r, 0, tau, w, c, y, 0, 100);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24,
      major = i % 3 === 0;
    const polar = (r, t) => [17 + r * cos(t), 38 + r * sin(t)];
    if (major) {
      stroke(
        [
          polar(2.23, a - 0.091),
          polar(2.55, a),
          polar(2.23, a + 0.091),
          polar(1.92, a),
          polar(2.23, a - 0.091),
        ],
        0.028,
        seaGold,
        -0.073,
      );
      chip(17 + 2.23 * cos(a), -0.07, 38 + 2.23 * sin(a), 0.136, 0.073, a, ice, 4);
    } else {
      stroke([polar(2.33, a - 0.059), polar(2.13, a), polar(2.33, a + 0.059)], 0.026, 0x31b8ce, -0.074);
    }
  }
  // Elliptical wakes, refracted highlights and broken foam.
  function ripple(x, z, r, k, c) {
    const a = range(0, tau),
      span = range(0.51, 1.98);
    arc(x, z, r, r * k, a, a + span, range(0.012, 0.027), c, -0.061, 1, 14);
  }
  for (let i = 0; i < 20; i++) ripple(17, 38, range(0.81, 2.94), 0.87, pick([0x1c81ad, 0x4ae5da, 0x45acdf]));
  for (let i = 0; i < 330; i++) {
    const x = range(12, 22.5),
      z = range(32.5, 41.5);
    const d = distance(x, z, bank);
    if (d < 0.16) continue;
    const r = min(d * 0.68, range(0.042, 0.36));
    const lit = random() < 0.24 && (beam(x, 0, z) > 0.46 || d < 1);
    const c = lit ? ice : pick([0x26b4ca, 0x278db4, 0x50ddde, 0x19659d]);
    chip(x, -0.053 + jitter(0.003), z, r, range(0.009, 0.034), jitter(0.22), c, 5);
    if (lit && random() < 0.42) chip(x, -0.043, z, 0.018, r * 0.46, 0, white, 4);
  }

  const tablets = [
    [4.87, 1.135, 1.86, -0.093, 1.31],
    [15.67, 3.24, 1.53, -0.38, 1.04],
    [9.14, 9.22, 1.73, 0.61, 1.03],
    [14.77, 13.37, 1.7, -0.71, 1.31],
    [9.09, 18.93, 1.86, 0.49, 1.16],
    [14.34, 23.56, 1.91, -0.56, 1],
    [8.94, 25.09, 2.17, 0.17, 1.38],
    [6.14, 29.15, 1.47, 0.3, 0.96],
    [3.019, 34.29, 2.2, 0.48, 1.23],
    [8.17, 37.27, 1.72, -0.4, 1.02],
  ];
  function tabletGap(x, z, r) {
    let d = 1;
    for (const [u, v, , q, s] of tablets) {
      const front = (x - u) * sin(q) + (z - v) * cos(q);
      if (front < -r - 0.15) continue;
      const side = (x - u) * cos(q) - (z - v) * sin(q);
      const l = hypot(max(0, abs(side) - 0.33 * s), max(0, abs(front - 0.21) - 0.14));
      d = min(d, smooth(l - r, -0.08, 0.28));
    }
    return d;
  }
  // Leave hollows in the slope for the carvings and stonework.
  function socket(x, z) {
    const pier = min(hypot(x - 14, z - 41), hypot(x - 20, z - 41));
    const scroll = min(hypot(x - 10.62, z - 38.52), hypot(x - 23.5, z - 38.52), hypot(x - 23.5, z - 39.38));
    const spring = min(hypot(x - 13.68, z - 34.29), hypot(x - 21.42, z - 34.29));
    const hall = hypot(x - 17.5, (z - 32.32) * 1.38);
    const stair = abs(x - 12) < 1.68 && steps.some((s) => abs(z - s) < 0.54);
    return min(
      smooth(pier, 0.39, 0.91),
      smooth(scroll, 0.92, 1.54),
      smooth(spring, 0.48, 1.11),
      smooth(hall, 1.44, 2.4),
      smooth(hypot(x - exit.x, z - exit.z - 0.98), 0.79, 1.57),
      stair ? 0.08 : 1,
    );
  }
  // Partial ribs of hot rock are visible between landings. Intersect the
  // zero contour of a folded field with each sloping basalt triangle.
  const faults = [
    [4.7, 0.5, 4.4],
    [10.1, 6.8, 3.2],
    [16.4, 9.5, 2.4],
    [8.5, 12.2, 3.8],
    [15.3, 16.6, 3.7],
    [8.9, 19.7, 2.82],
    [16.3, 23.1, 3.13],
    [8.1, 25.5, 2.49],
    [17, 29.4, 4.92],
    [3.1, 30.3, 3.12],
    [9.5, 35.6, 3.91],
    [1.88, 38.7, 3.65],
    [24.8, 34.5, 3.6],
    [24.5, 40.7, 2.75],
    [9, 44.95, 3.63],
    [20.68, 46, 3.94],
  ];
  function heat(x, z) {
    let k = 0;
    for (const [a, b, r] of faults) k = max(k, 1 - (sq(x - a) + sq(z - b)) / sq(r));
    return k;
  }
  function stoneLight(c, x, y, z, dist) {
    const glow = heat(x, z) * bell((dist - 0.96) / 1.55);
    const bounce =
      smooth(z, 30, 35) * (1 - smooth(z, 42.24, 45)) * smooth(x, 8, 13) * bell((y - 0.23) * 0.85);
    const light = beam(x, y, z);
    const p = paint(c).clone();
    p.r += glow * (0.095 + 0.181 * bell(y)) + 0.09 * light;
    p.g += glow * 0.022 + 0.19 * bounce + 0.127 * light;
    p.b += 0.214 * bounce + 0.14 * light;
    return p;
  }
  const extend = (u, size) => u + 3.45 * (sq(max(0, u - size - 0.41)) - sq(max(0, -u - 0.41)));
  function crag(x, z) {
    const d = distance(x, z, open);
    const swell =
      0.72 * sin(1.73 * x + 0.71 * z) + 0.52 * cos(1.37 * z - 0.92 * x) + 0.38 * sin(4 * x + 3 * z);
    const rise = smooth(d, 0.01, 0.86);
    const gap = smooth(d, 1.36, 2.5);
    let h = min(clearance(x, z), 0.62 + 1.4 * d + 0.51 * swell + jitter(0.31));
    // Sink the ceiling into shadow instead of exposing a flat outside.
    h = lerp(h, 1.23 + 0.43 * sin(0.83 * x + z * 0.57) + 0.19 * cos(1.58 * z - 0.94 * x), gap * 0.91);
    const outside = smooth(max(-x, x - width, -z, z - height), 0.24, 1.75);
    const y =
      lerp(-0.235, h, rise * socket(x, z) * tabletGap(x, z, 0)) * (1 - 0.82 * outside) +
      smooth(-z, 0, 1.7) * (10.6 + 1.07 * swell);
    const field =
      sin(1.08 * z + 0.4 * x + 0.85 * sin(1.18 * x - 0.67 * z)) +
      0.47 * cos(2.05 * x + z * 0.56) +
      0.24 * sin(4.2 * x + 4 * z) +
      jitter(0.17);
    const f = Math.sign(field) * max(0.071, abs(field));
    const k = heat(x, z) * smooth(d, 0.22, 0.76) * (1 - outside) * (1 - smooth(-z, 0.32, 1.18));
    const c = stoneLight(mix(ink, ash, 0.34 + 0.13 * swell + jitter(0.14)), x, y, z, d);
    c.multiplyScalar((0.29 + 0.39 * rise) * (1 - gap * 0.61));
    c.lerp(paint(0x24203a), gap * 0.75);
    c.multiplyScalar(1 - outside * 0.86);
    c.r += 0.49 * k * bell(2.9 * f);
    c.g += 0.039 * k * bell(3.4 * f);
    // Extend the last rings into shadow beyond the playable area for
    // the portrait camera. No vertical edge to silhouette against black.
    x = extend(x, width);
    z = extend(z, height);
    return { x, y, z, f, k, i: pt(x, y, z, c) };
  }
  function seam(a, b, c) {
    tri(a.i, b.i, c.i);
    if (max(a.k, b.k, c.k) < 0.05) return;
    const hits = [];
    for (const [p, q] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      if (p.f > 0 === q.f > 0) continue;
      const t = p.f / (p.f - q.f);
      const k = lerp(p.k, q.k, t);
      const w = min(0.82 * min(t, 1 - t), 0.026 + (0.174 * k) / max(0.45, abs(p.f - q.f)));
      hits.push(
        [-1, -0.37, 0, 0.37, 1].map((v, i) => {
          const u = t + v * w,
            h = lerp(p.y, q.y, u);
          const hue = i === 2 ? amber : abs(v) < 1 ? fire : 0x8f182e;
          return pt(lerp(p.x, q.x, u), h + 0.019, lerp(p.z, q.z, u), mix(berry, hue, k), 0.46 + 0.62 * k);
        }),
      );
    }
    if (hits.length) join(hits[0].reverse(), hits[1], false);
  }
  let prev;
  const res = 3;
  for (let j = -res * 2; j <= (height + 2) * res; j++) {
    const row = seq((width + 4) * res + 1, (i) => crag(i / res - 2 + jitter(0.085), j / res + jitter(0.085)));
    if (prev)
      for (let i = 1; i < row.length; i++) {
        const a = prev[i - 1],
          b = row[i - 1],
          c = row[i],
          d = prev[i];
        // Leave a sealed undercut around the rim but no buried lake bed.
        if (
          a.y < -0.2 &&
          b.y < -0.2 &&
          c.y < -0.2 &&
          d.y < -0.2 &&
          distance(c.x - 0.17, c.z - 0.17, wall) > 0.42
        )
          continue;
        seam(a, b, d);
        seam(b, c, d);
      }
    prev = row;
  }

  // Broken prisms, with an uneven fracture plane shared by all the top
  // facets. Split the side normals at long vertical cooling joints.
  function column(x, z, y, h, r, d, q, base, crown, n = 6, cut = true, fin = 0) {
    const tilt = jitter(0.24),
      sx = jitter(0.12) * r,
      sz = jitter(0.12) * d;
    const profile = seq(n, (i) => {
      const a = q + (tau * (i + jitter(0.115))) / n;
      const k = range(0.89, 1.1);
      return {
        u: r * k * cos(a),
        v: d * k * sin(a),
        s: min(h * 0.18, r * 0.43) * (tilt * cos(a) * 2 + jitter(0.24)),
      };
    });
    // The split fins behind the dial open out above the carved surround.
    // Their feet remain in the original sockets.
    const bevel = min(h * 0.22, r * 0.28);
    const flare = fin * 0.43;
    function vertex(i, t, scale, dy, c, light = 1) {
      const { u, v, s } = profile[i % n];
      const lift = fin ? t * t * (abs(fin) * (0.93 + ((0.56 * u) / r) * Math.sign(fin))) : 0;
      return pt(
        x + u * scale + sx * t + flare * t * t,
        y + h * t + dy + s * t + lift,
        z + v * scale + sz * t,
        c,
        light,
      );
    }
    const foot = tint(base, 0.41);
    if (cut) {
      const shoulder = range(0.33, 0.69);
      const shelf = h > 1.28 && cos(x * 2.18 + z * 2.83) > 0.11;
      for (let i = 0; i < n; i++) {
        const k = range(0.68, 1.18);
        const side = (t, s, b, c, f) => [i, i + 1].map((j) => vertex(j, t, s, b, c, f * k));
        const lower = side(0, 1.09, 0, foot, 1);
        const mid = side(shoulder, 1, 0, base, 0.91);
        const rim = side(1, 0.93, -bevel, base, 1.12);
        if (shelf) {
          const split = side(shoulder - 0.054, 0.978, 0, base, 0.57);
          const streak = side(shoulder - 0.032, 1.002, 0, crown, 1.35);
          join(lower, split, false);
          join(split, streak, false);
          join(streak, mid, false);
        } else join(lower, mid, false);
        if (fin) {
          const shine = 0.48 + 0.38 * cos((i * tau) / n + fin);
          const lip = side(0.81, 0.96, 0, mix(jade, enamel, shine), 0.89);
          const groove = side(0.836, 0.89, 0, ink, 0.64);
          const vein = side(0.853, 0.925, 0, mix(enamel, mist, shine), 1.11);
          join(mid, lip, false);
          join(lip, groove, false);
          join(groove, vein, false);
          join(vein, rim, false);
        } else join(mid, rim, false);
      }
    } else {
      const lower = seq(n, (i) => vertex(i, 0, 1.08, 0, foot));
      if (r < 0.16) {
        const rim = seq(n, (i) => vertex(i, 1, 0.73, 0, crown, range(0.84, 1.18)));
        join(lower, rim);
        lid(rim, pt(x + sx, y + h + 0.14 * bevel, z + sz, crown, 1.09));
        return;
      }
      join(
        lower,
        seq(n, (i) => vertex(i, 1, 0.93, -bevel, base)),
      );
    }
    const edge = seq(n, (i) => vertex(i, 1, 0.93, -bevel, mix(base, crown, 0.24)));
    const top = seq(n, (i) => vertex(i, 1, 0.73, 0, crown, range(0.84, 1.18)));
    join(edge, top);
    lid(top, pt(x + sx + flare, y + h + 0.93 * abs(fin) + 0.043 * bevel, z + sz, crown, 1.09));
  }
  function outcrop(x, z, r, d, heightScale, large) {
    const dist = distance(x, z, open);
    if (dist < 0.07 || socket(x, z) < 0.46) return;
    const k = min(1, (dist + 0.115) / (max(r, d) * 1.18));
    const cap = clearance(x, z) - 0.37 * max(r, d) * k;
    const h = min(cap, heightScale * socket(x, z));
    if (h < 0.085) return;
    const relief = min(h, 0.135) + max(0, h - 0.135) * tabletGap(x, z, max(r, d) * k);
    const hot = heat(x, z);
    const base = stoneLight(mix(0x211e33, 0x472139, hot), x, h * 0.38, z, dist);
    const crown = stoneLight(
      mix(pick([0x443657, 0x483e59, 0x4f4157, 0x393958]), 0xa8493b, hot * 0.66),
      x,
      h,
      z,
      dist,
    );
    column(x, z, -0.27, relief + 0.27, r * k, d * k, range(0, tau), base, crown, pick([5, 6, 6, 7]), large);
  }
  // Folds of columnar basalt. Leave breaks for the red fault lines to
  // surface and the four chiseled passes to show through.
  for (const { x, z, u, v, water } of edges) {
    if (socket(x, z) < 0.26 || (abs(x - exit.x) < 1.17 && abs(z - exit.z) < 0.76)) continue;
    const q = sin(x * 1.13 + z * 0.8) + 0.62 * cos(2.13 * z - 0.53 * x);
    const mass = water ? 1.29 : 1;
    if (q > -0.87 || random() < 0.28) {
      const reach = range(0.55, 0.86);
      const h = range(1.36, 2.42) + q * 0.37;
      outcrop(
        x + u * reach + jitter(0.14),
        z + v * reach + jitter(0.14),
        range(0.51, 0.83),
        range(0.56, 0.81),
        h * mass,
        true,
      );
      if (q > 0.35)
        outcrop(x + u * 1.32 + 0.32 * v, z + v * 1.32 - 0.32 * u, 0.64, 0.69, (h + 0.87) * mass, true);
    }
    for (let i = 0; i < 3; i++) {
      const offset = jitter(0.51),
        r = range(0.17, 0.48);
      outcrop(
        x + u * r - v * offset,
        z + v * r + u * offset,
        r,
        r * range(0.7, 1.14),
        r * range(0.7, 3.3) * mass,
        false,
      );
    }
    for (let i = 0; i < 4; i++) {
      const offset = jitter(0.49),
        r = range(0.046, 0.137),
        a = range(0.019, 0.106);
      const X = x - u * a - v * offset,
        Z = z - v * a + u * offset;
      if (!open(round(X), round(Z))) continue;
      const top = water ? 0x36bdaf : pick([ash, bronze, 0x894c4a, 0xc67551]);
      column(
        X,
        Z,
        water ? -0.17 : -0.052,
        r * range(0.63, 1.35) + 0.04,
        r,
        r * 0.74,
        range(0, tau),
        water ? jade : basalt,
        top,
        5,
        false,
      );
    }
  }

  // Lathe the turned stone and its thin collar of hammered gold together.
  // A tilted axis makes the relief legible from the elevated field camera.
  function turned(x, y, z, rows, n = 16, lean = 0, yaw = 0) {
    const cs = cos(lean),
      sn = sin(lean);
    let last;
    for (const [h, r, c] of rows) {
      if (!r) {
        lid(last, pt(x, y + cs * h, z + sn * h, c));
        break;
      }
      const ring = seq(n, (i) => {
        const t = (tau * i) / n + yaw;
        return pt(
          x + r * cos(t),
          y + cs * h - sn * r * sin(t),
          z + sn * h + cs * r * sin(t),
          c,
          0.92 + 0.095 * sin(3 * t + 1.8) + 0.06 * cos(t * 7),
        );
      });
      if (last) join(last, ring);
      last = ring;
    }
  }
  function orb(x, y, z, r, c, light) {
    turned(
      x,
      y,
      z,
      [
        [-0.94 * r, 0.35 * r, tint(c, 0.53)],
        [-0.49 * r, 0.86 * r, c],
        [0, r, c],
        [0.55 * r, 0.83 * r, mix(c, light, 0.54)],
        [0.9 * r, 0.42 * r, light],
        [r, 0, light],
      ],
      10,
    );
  }
  function pearlStand(x, z, s) {
    const rows = [
      [-0.24, 0.51, ink],
      [0.03, 0.57, basalt],
      [0.11, 0.54, jade],
      [0.14, 0.46, bronze],
      [0.18, 0.47, honey],
      [0.22, 0.35, bronze],
      [0.43, 0.29, 0x244257],
      [0.46, 0.36, enamel],
      [0.52, 0.43, gold],
      [0.56, 0.43, honey],
      [0.61, 0.36, ink],
      [0.61, 0.31, 0x34e3dc],
      [0.62, 0, ice],
    ];
    turned(
      x,
      0,
      z,
      rows.map(([h, r, c]) => [h * s, r * s, c]),
      10,
      0,
      PI / 10,
    );
    orb(x, 0.72 * s, z, 0.195 * s, 0x33ccc9, white);
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5 + 0.21;
      const dx = cos(a) * s,
        dz = sin(a) * s;
      const body = seq(6, (j) =>
        pt(
          x + dx * 0.316 + cos((j * tau) / 6) * 0.098 * s,
          0.56 * s,
          z + dz * 0.316 + sin((j * tau) / 6) * 0.098 * s,
          j % 2 ? bronze : gold,
        ),
      );
      lid(body, pt(x + dx * 0.25, 0.86 * s, z + dz * 0.25, honey));
    }
  }

  // A pair of wave crests curl back around each pearl. Loft the carved
  // ridges in cross section, including the dark cut below the gilt line.
  const carving = [
    [-1, -0.164, ink],
    [-1, -0.04, basalt],
    [-0.87, 0.041, jade],
    [-0.74, 0.062, gold],
    [-0.59, 0.058, honey],
    [-0.47, 0.016, ink],
    [0.16, 0.043, 0x368a89],
    [0.37, 0.067, mist],
    [0.51, 0.044, 0x296d76],
    [0.81, 0.018, jade],
    [1, -0.07, basalt],
    [1, -0.164, ink],
  ];
  function wave(x, y, z, scale, side, points, lean) {
    let last;
    const ca = cos(lean),
      sa = sin(lean);
    for (let i = 0; i < points.length; i++) {
      const [u, v, r] = points[i],
        p = points[max(0, i - 1)],
        q = points[min(points.length - 1, i + 1)];
      const a = q[0] - p[0],
        b = q[1] - p[1],
        k = r / hypot(a, b);
      const row = carving.map(([w, h, c]) => {
        const dx = (u + w * b * k) * side,
          d = v - w * a * k,
          depth = h * min(1, r * 8);
        return pt(x + scale * dx, y + scale * (d * sa + depth * ca), z + scale * (depth * sa - d * ca), c);
      });
      if (side > 0) row.reverse();
      if (last) join(last, row);
      last = row;
    }
  }
  function scroll(x, z, side, s) {
    const y = 1.61 * s,
      lean = 1.11;
    const rows = [
      [-0.32, 0.92, ink],
      [0.08, 1.04, jade],
      [0.19, 0.95, basalt],
      [0.26, 0.93, bronze],
      [0.33, 0.96, gold],
      [0.39, 0.88, bronze],
      [0.49, 0.78, ink],
      [0.76, 0.66, jade],
      [0.84, 0.72, enamel],
      [0.89, 0.71, ink],
      [1.12, 0.62, basalt],
      [1.19, 0, jade],
    ];
    turned(
      x,
      0,
      z - 0.19,
      rows.map(([h, r, c]) => [s * h, s * r, c]),
      9,
    );
    turned(
      x,
      y,
      z,
      [
        [-0.6 * s, 0.81 * s, basalt],
        [-0.14 * s, 0.87 * s, jade],
        [-0.06 * s, 0.68 * s, ink],
        [0.03 * s, 0.56 * s, 0x19465a],
        [0.04 * s, 0, 0x22cacc],
      ],
      18,
      lean,
    );
    const curl = [
      [-0.72, -1.37, 0.21],
      [-0.41, -1.24, 0.31],
      [0.04, -1.04, 0.34],
      [0.44, -0.77, 0.34],
    ];
    for (let i = 0; i <= 38; i++) {
      const t = i / 38,
        a = -0.64 + t * 6.61,
        r = 0.917 - 0.55 * t;
      curl.push([cos(a) * r, sin(a) * r, lerp(0.299, 0.052, t)]);
    }
    wave(x, y, z + 0.13 * s, s, side, curl, lean);
    orb(x, y + 0.044 * s, z + 0.236 * s, 0.261 * s, 0x13c5db, white);
    for (let i = 0; i < 7; i++) {
      const a = 0.32 + i * 0.397;
      orb(
        x + side * 0.69 * s * cos(a),
        y + 0.62 * s * sin(a) + 0.048 * s,
        z - 0.31 * s * sin(a) + 0.217 * s,
        s * (i === 3 ? 0.081 : 0.048),
        gold,
        pearl,
      );
    }
  }
  scroll(10.62, 38.52, -1, 0.955);
  scroll(23.5, 38.52, 1, 0.955);

  // A coronet above the northern spring. Offset spokes protect a polished
  // dark recess around the central stone. The twin spills frame the dial.
  const sx = 17.5,
    sy = 1.52,
    sz = 31.64,
    lean = 1.04;
  turned(
    sx,
    sy,
    sz,
    [
      [-0.74, 1.58, ink],
      [-0.38, 1.69, basalt],
      [-0.22, 1.66, jade],
      [-0.15, 1.53, bronze],
      [-0.095, 1.48, honey],
      [-0.06, 1.41, bronze],
      [0.02, 1.36, ink],
      [0.07, 1.15, jade],
      [0.1, 1.09, mist],
      [0.13, 1.03, jade],
      [0.12, 0.79, 0x0b2135],
      [0.17, 0.73, bronze],
      [0.24, 0.66, honey],
      [0.25, 0.59, bronze],
      [0.18, 0.51, ink],
      [0.19, 0, enamel],
    ],
    40,
    lean,
  );
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24;
    const notch = (r, t, d, c) =>
      pt(
        sx + r * cos(t),
        sy + d * cos(lean) - r * sin(t) * sin(lean),
        sz + d * sin(lean) + r * sin(t) * cos(lean),
        c,
      );
    const ring = [
      notch(1.28, a - 0.061, 0.061, gold),
      notch(1.55, a, 0.08, bronze),
      notch(1.28, a + 0.061, 0.061, gold),
      notch(i % 3 === 0 ? 0.81 : 1.11, a, 0.157, enamel),
    ];
    lid(ring, notch(1.27, a, 0.166, i % 3 === 0 ? ice : honey));
    if (i % 3 === 0)
      orb(sx + 0.91 * cos(a), sy - 0.78 * sin(a) + 0.074, sz + 0.46 * sin(a) + 0.178, 0.087, mist, white);
  }
  orb(sx, sy + 0.15, sz + 0.38, 0.414, 0x09a2bd, white);

  function cascade(x, z, h, s) {
    turned(
      x,
      h - 0.48,
      z - 0.23,
      [
        [-h, 0.46, ink],
        [0.18, 0.45, jade],
        [0.28, 0.58, bronze],
        [0.35, 0.58, honey],
        [0.4, 0.52, bronze],
        [0.49, 0.49, 0x1d6766],
        [0.5, 0, ice],
      ],
      10,
    );
    const profiles = [
      [0, 0.36, 0.01],
      [0.044, 0.32, 0.16],
      [0.17, 0.268, 0.28],
      [0.45, 0.231, 0.39],
      [0.73, 0.218, 0.45],
      [0.95, 0.285, 0.55],
      [1, 0.36, 0.61],
    ];
    let old;
    for (const [t, w, d] of profiles) {
      const row = seq(15, (i) => {
        const u = i / 7 - 1;
        const streak = 0.61 + 0.29 * cos(4 * i + t) + 0.13 * cos(1.2 * i + t);
        const hue = mix(0x0a6698, 0x5ef2ed, streak);
        hue.lerp(paint(ice), 0.52 * bell((u + 0.38 * s + 0.12 * sin(t * 4)) * 4));
        return pt(
          x + u * w + t * t * 0.14 * s,
          h - t * (h + 0.086),
          z + d - 0.13 * u * u + 0.019 * sin(i * 1.7 + t),
          mix(hue, ice, 1 - smooth(min(t, 1 - t), 0, 0.24)),
        );
      });
      if (old) join(row, old, false);
      old = row;
    }
    const a = x + 0.14 * s,
      b = z + 0.54;
    for (let j = 0; j < 36; j++) {
      const u = jitter(0.37),
        v = jitter(0.127),
        r = range(0.028, 0.118);
      orb(a + u, -0.093 + r * 0.35 + random() ** 4 * 0.28, b + v, r, 0x69d7d9, white);
    }
    for (let j = 0; j < 8; j++) ripple(a, b, range(0.54, 1.19), 0.57, ice);
  }
  cascade(13.68, 33.98, 1.83, 1);
  cascade(21.42, 33.98, 2.28, -1);

  // Paved fans in the sand. Raised lips are kept off the actor strip
  // at z=42, with the approach from (8,41)/(9,42) completely open.
  function medallion(x, z, r) {
    turned(
      x,
      0,
      z,
      [
        [-0.04, r, ink],
        [-0.009, r, bronze],
        [-0.004, 0.92 * r, honey],
        [0, 0.85 * r, 0x623436],
        [0.004, 0.75 * r, jade],
        [0.005, 0, 0x223448],
      ],
      32,
    );
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      const at = (d, q) => [x + r * d * cos(q), z + r * d * sin(q)];
      stroke(
        [at(0.38, a - 0.23), at(0.664, a), at(0.38, a + 0.23)],
        0.029 * r,
        i % 2 ? enamel : honey,
        0.009,
      );
    }
    chip(x, 0.008, z, 0.286 * r, 0.286 * r, PI * 0.25, 0x46bfb7, 8);
    chip(x, 0.016, z, 0.134 * r, 0.19 * r, 0, honey, 4);
  }
  medallion(17, 42.32, 0.78);
  for (const s of sides) {
    const line = seq(23, (i) => {
      const t = i / 22;
      return [17 + s * (0.46 + 2.54 * t), 42.06 - 0.73 * t * t + 0.224 * sin(PI * t)];
    });
    stroke(line, 0.181, 0x5e3136, -0.008);
    stroke(line, 0.14, bronze, -0.005);
    stroke(line, 0.097, jade, -0.001);
    stroke(line, 0.037, honey, 0.004);
    for (let j = 0; j < 4; j++) {
      const x = 17 + s * (1 + j * 0.48),
        z = 42.15 - 0.052 * j * j;
      chip(x, 0.008, z, 0.115, 0.155, -j * 0.14 * s, honey, 4);
      chip(x, 0.014, z, 0.068, 0.101, -j * 0.14 * s, enamel, 4);
    }
    pearlStand(17 + 3 * s, 41, 0.98);
  }

  // Split and chamfer the treads. The apparent descent is the dark
  // riser under each pale nose. All four flights meet the actor plane.
  function tread(x, z, w, d, y, rim, c, high) {
    const points = [
      [-0.87, -1],
      [0.79, -1],
      [1, -0.53],
      [0.96, 0.61],
      [0.85, 1],
      [-0.88, 1],
      [-1, 0.52],
      [-0.99, -0.6],
    ];
    const row = (a, b, h, color) =>
      points.map(([u, v]) => pt(x + w * u * a, h, z + d * v * b, color, 0.96 + 0.11 * v + jitter(0.037)));
    const foot = row(1, 1, y - 0.064, ink),
      lip = row(1, 0.96, y - 0.018, rim);
    const top = row(0.954, 0.73, y, c);
    join(foot, lip);
    join(lip, top);
    lid(top, pt(x, y + 0.004, z, high));
  }
  for (const [i, z] of steps.entries()) {
    const stone = i < 2 ? 0x8a5860 : 0x536174;
    for (let j = -2; j <= 2; j++) {
      const h = 0.016 - 0.004 * j;
      tread(12 + jitter(0.025), z + j * 0.232, range(0.555, 0.626), 0.125, h, bronze, stone, 0xbb8d72);
      stroke(
        [
          [11.56, z + j * 0.232 + 0.068],
          [12.44, z + j * 0.232 + 0.068],
        ],
        0.011,
        honey,
        h + 0.011,
      );
    }
    for (const s of sides) {
      for (let j = 0; j < 4; j++) {
        chip(12 + s * 0.452, 0.041, z - 0.34 + 0.23 * j, 0.044, 0.054, 0, j <= i ? ice : gold, 4);
      }
      const x = 12 + s * 0.867;
      column(x, z, -0.21, 0.42, 0.42, 0.378, PI / 6, ink, stone, 6);
      pearlStand(x, z + 0.013, 0.635);
      for (let a = 0; a < 2; a++) {
        const u = x + s * (0.49 + a * 0.28);
        column(u, z, -0.22, 0.5 + 0.17 * a, 0.327, 0.384, PI / 6, basalt, ash);
      }
    }
  }

  // A dark stairwell in the south wall. The return tile is the pale
  // crescent immediately above the lip, with no lintel over its centre.
  {
    const { x, z } = exit;
    for (let i = 0; i < 8; i++) {
      const dark = smooth(i, 0, 6);
      tread(
        x,
        z + 0.084 + i * 0.176,
        0.657,
        0.109,
        0.011 - i * 0.018,
        bronze,
        mix(0xbb8578, ink, dark),
        mix(0xde9c66, ink, dark),
      );
    }
    arc(x, z, 0.714, 0.47, PI, 2 * PI, 0.104, basalt, -0.009);
    arc(x, z, 0.714, 0.47, PI, 2 * PI, 0.045, honey, 0.004);
    for (const s of sides) {
      const u = x + s * 0.911;
      column(u, z + 0.92, -0.24, 0.61, 0.455, 0.59, 0.16, basalt, bronze, 7);
      pearlStand(u, z + 0.845, 0.783);
      for (let i = 0; i < 3; i++) {
        column(u + s * (0.28 + 0.31 * i), z + 1.09, -0.28, 0.65 + 0.13 * i, 0.27, 0.358, 0.44, berry, ash);
      }
      stroke(
        [
          [x + s * 0.32, z - 0.184],
          [x, z + 0.017],
        ],
        0.042,
        pearl,
        0.026,
      );
    }
    for (let j = 0; j < 5; j++) {
      const a = -PI * 0.5 + (j - 2) * 0.51;
      chip(x + 0.713 * cos(a), 0.012, z + 0.47 * sin(a), 0.083, 0.121, a + PI * 0.5, j === 2 ? ice : gold, 4);
    }
  }

  // Three smaller pieces of the same paving surface along the old
  // processional way. Broken inlay leads west at the last landing.
  function shard(x, z, q, r) {
    const ring = seq(7, (i) => {
      const a = q + (i * tau) / 7,
        k = r * range(0.85, 1.13);
      return [k * cos(a), k * sin(a) * 0.79];
    });
    const row = (s, y, c) => ring.map(([a, b]) => pt(x + a * s, y, z + b * s, c, range(0.88, 1.15)));
    const edge = row(1, -0.012, 0x6d4042),
      top = row(0.92, 0.003, 0xa56956);
    join(edge, top);
    lid(top, pt(x, 0.007, z, 0xc98a65));
  }
  for (const [x, z, q] of [
    [10.7, 4.07, 0.17],
    [11.72, 27.19, 2.53],
    [5.18, 37.91, 1.18],
  ]) {
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8,
        r = range(0.712, 0.8);
      shard(x + r * cos(a), z + r * sin(a), a, range(0.228, 0.342));
    }
    medallion(x, z, 0.556);
    for (let j = 0; j < 3; j++) {
      const d = 1.36 + 0.28 * j;
      chip(x + cos(q) * d, 0.009, z + sin(q) * d, 0.143 - 0.024 * j, 0.081, q, honey, 4);
    }
  }

  // Upright stones carry the same spiral into the dry part of the cave.
  // Their chipped shoulders and sunk bases follow the slope of the wall.
  function stela(x, z, h, q, s) {
    const cs = cos(q),
      sn = sin(q);
    const local = (u, v, d, c) => pt(x + u * cs + d * sn, v, z + d * cs - u * sn, c);
    const rim = [
      [-0.45, -0.16],
      [0.45, -0.16],
      [0.434, h * 0.79],
      [0.24, h * 0.953],
      [-0.031, h],
      [-0.34, h * 0.912],
      [-0.486, h * 0.72],
    ];
    const face = (k, d, c) => rim.map(([u, v]) => local(u * s * k, v * k, d * s, c));
    const back = face(1, -0.304, ink),
      outer = face(1, 0.133, basalt),
      front = face(0.891, 0.204, jade);
    join(outer, back);
    join(front, outer);
    const center = local(0, h * 0.47, 0.204 * s, 0x19324d);
    front.forEach((a, i) => tri(a, front[(i + 1) % front.length], center));
    // Channels are flanked by a shadow lip, with bronze surviving
    // mainly in the sheltered centre of the groove.
    function groove(line, thick) {
      let old;
      for (let i = 0; i < line.length; i++) {
        const [u, v] = line[i],
          a = line[max(0, i - 1)],
          b = line[min(line.length - 1, i + 1)];
        const dx = b[0] - a[0],
          dy = b[1] - a[1],
          w = thick / hypot(dx, dy);
        const row = [
          [-1, 0.208, ink],
          [-0.58, 0.221, bronze],
          [0.23, 0.224, honey],
          [1, 0.21, ink],
        ].map(([r, d, c]) => local((u + r * dy * w) * s, h * 0.591 + (v - r * dx * w) * s, s * d, c));
        if (old) join(row, old, false);
        old = row;
      }
    }
    const curl = seq(22, (i) => {
      const a = i * 0.31 + 0.29,
        r = 0.068 + 0.01 * i;
      return [r * cos(a), r * sin(a)];
    });
    groove(curl, 0.047);
    for (const t of [-1, 1]) {
      groove(
        [
          [t * 0.316, 0.15],
          [t * 0.195, 0.366],
          [0, 0.48],
        ],
        0.036,
      );
      groove(
        [
          [t * 0.332, -0.255],
          [t * 0.244, -0.381],
          [0, -0.49],
        ],
        0.043,
      );
    }
    orb(x + sn * 0.25 * s, h * 0.59, z + cs * 0.25 * s, 0.067 * s, mist, ice);
    column(x, z, -0.24, 0.41, s * 0.536, s * 0.38, 0.05, ink, jade, 7);
  }
  for (const tablet of tablets) stela(...tablet);
  // The tablet remains embedded in the basalt at high water.
  for (const side of sides) {
    const fins = side < 0 ? [0.83, 1.08, 0.41, 0] : [0.58, 0.31, 0.68, 0];
    for (let i = 0; i < fins.length; i++) {
      column(
        17.5 + side * (1.664 + 0.37 * i),
        31.88 + i * 0.316,
        -0.24,
        2.76 - 0.61 * i,
        0.387,
        0.412,
        PI / 6,
        basalt,
        mix(jade, 0x69baba, i === 1 ? 0.61 : 0.24),
        6,
        true,
        side * fins[i],
      );
    }
  }
  column(17.5, 31.86, -0.25, 1.2, 1.36, 0.63, 0.097, jade, enamel, 8);
  for (const side of sides) {
    for (let i = 0; i < 3; i++) {
      const x = 17.5 + side * (0.246 + 0.44 * i);
      const h = 0.42 + 0.22 * i;
      turned(
        x,
        0,
        32.293,
        [
          [-0.19, 0.26, ink],
          [0.015, 0.239, 0x247983],
          [0.09, 0.226, enamel],
          [0.124, 0.21, gold],
          [h, 0.198, jade],
          [h + 0.08, 0.12, mist],
          [h + 0.11, 0, ice],
        ],
        7,
      );
    }
  }

  // Blue calcite grows in the spray; the dry beds have sulphur yellow
  // and red glass instead. The fracture tips share one plane per face.
  function crystal(x, y, z, r, h, dx, dz, c, t) {
    const q = range(0, tau),
      start = seq(5, (i) => {
        const a = q + (i * tau) / 5;
        return [cos(a) * r, sin(a) * r, range(0.68, 0.86)];
      });
    const tip = [x + dx * 1.31, y + h, z + dz * 1.31];
    for (let i = 0; i < 5; i++) {
      const a = start[i],
        b = start[(i + 1) % 5],
        k = range(0.54, 1.19);
      const foot = ([u, v]) => pt(x + u, y, z + v, c, 0.28 * k);
      const cap = ([u, v, w]) => pt(x + dx + u * 0.79, y + h * w, z + dz + v * 0.79, t, k);
      const p = cap(a),
        s = cap(b);
      quad(foot(a), p, s, foot(b));
      tri(p, pt(...tip, white, 0.5 + 0.39 * k), s);
    }
  }
  function bed(x, z, s, warm) {
    const c = warm ? 0xc4361c : 0x085487,
      top = warm ? amber : ice;
    column(x, z, -0.157, 0.296 * s, 0.331 * s, 0.251 * s, 0.31, basalt, warm ? bronze : enamel, 7, false);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        r = 0.193 * sqrt(i / 6);
      const u = s * cos(a) * r,
        v = s * sin(a) * r,
        h = s * (1.21 - r * 2.79) * range(0.68, 1.23);
      crystal(x + u, -0.066, z + v, 0.137 * s, h, u * 0.91, v * 0.72, c, top);
    }
  }
  const gardens = [
    [2.97, 1.29, 0.82, 1],
    [6.62, 1.27, 0.88, 1],
    [8.12, 4.6, 0.62, 0],
    [13.1, 3.27, 0.76, 0],
    [15.79, 5.31, 0.94, 0],
    [10.91, 7.38, 0.63, 1],
    [14.73, 8.26, 1.08, 1],
    [9.93, 12.88, 0.88, 1],
    [13.48, 11.31, 0.62, 0],
    [10.07, 16.4, 0.57, 1],
    [13.83, 17.28, 0.64, 1],
    [9.26, 20.25, 0.91, 0],
    [14.14, 22.26, 0.72, 1],
    [10.21, 24.16, 1.04, 1],
    [7.75, 26.32, 0.71, 0],
    [14.66, 25.26, 0.93, 0],
    [17.71, 27.05, 0.8, 1],
    [4.19, 30.86, 1.13, 1],
    [7.86, 33.39, 1.19, 0],
    [3.31, 36.97, 0.84, 0],
    [7.22, 35.72, 0.63, 1],
    [10.01, 39.23, 1.06, 1],
    [2.28, 39.67, 0.83, 1],
    [23.76, 41.19, 0.9, 0],
    [15.21, 33.21, 0.81, 0],
    [19.72, 32.28, 0.91, 0],
    [12.21, 35.13, 1.05, 0],
    [22.74, 36.58, 0.77, 0],
    [12.47, 39.04, 0.53, 0],
    [21.68, 40.19, 0.54, 0],
  ];
  for (const [x, z, s, c] of gardens) bed(x, z, s, c);

  // Tidal gardens. Fold each glossy ribbon round a lit midrib. Outer
  // leaves bend back on themselves, exposing the blue-green undersides.
  function anemone(x, y, z, s, cold) {
    const tip = cold ? pick([0x7bf3bd, 0x84e8c2, 0xf3ed89]) : pick([0xff9f34, 0xffbb68, 0xed5962]);
    for (let i = 0; i < 10; i++) {
      const q = i * 2.4 + sin(x + z),
        u = cos(q),
        v = sin(q);
      const r = (s * range(0.21, 0.43) * (i + 1)) / 10,
        h = s * range(0.37, 0.84) * (1 - i * 0.037);
      const w = s * range(0.043, 0.097);
      const c = cold ? pick([0x127c7c, 0x128974, 0x399c7c]) : pick([0xd23736, 0xbf4b32, 0xef6953]);
      let prev;
      for (const t of [0, 0.43, 0.8, 1]) {
        const d = r * (0.1 + 0.9 * t * t),
          width = w * (0.11 + sin(PI * t));
        const a = x + u * d,
          b = z + v * d;
        const light = mix(t < 0.43 ? ink : c, tip, t ** 3);
        const row = [-1, 0, 1].map((j) =>
          pt(
            a + v * j * width,
            y + h * t * (1 - (0.58 * r * t * t) / s) - abs(j) * width * 0.47,
            b - u * j * width,
            light,
            j === 0 ? 1.21 : 0.78,
          ),
        );
        if (prev) join(prev, row, false);
        prev = row;
      }
    }
  }
  for (const { x, z, u, v, water } of edges) {
    if (socket(x, z) < 0.6 || random() > (water ? 0.74 : 0.29)) continue;
    const damp = water || heat(x, z) < 0.25;
    for (let i = 0; i < 3; i++) {
      const t = jitter(0.49),
        X = x + 0.051 * u + v * t,
        Z = z + 0.051 * v - u * t;
      const s = range(0.33, 0.71);
      anemone(X, water ? -0.116 : -0.057, Z, s, damp);
    }
  }

  // Little scallops of white water break over the submerged reef.
  // Preserve the open central sightline.
  for (const [x, z, r] of [
    [12.41, 39.19, 0.45],
    [13.92, 40.02, 0.35],
    [15.04, 41.14, 0.32],
    [15.55, 41.23, 0.18],
    [18.89, 41.24, 0.23],
    [19.34, 41.08, 0.35],
    [20.74, 40.22, 0.27],
    [22.13, 40.03, 0.39],
  ]) {
    for (let i = 0; i < 6; i++) {
      const u = x + r * jitter(0.76),
        v = z + r * jitter(0.54),
        w = r * range(0.23, 0.54);
      column(u, v, -0.193, 0.119 + w * 0.54, w, w * 0.65, jitter(0.3), jade, 0x4bb5ae, 6, false);
    }
    arc(x, z, r * 1.22, r * 0.87, PI * 0.94, 2 * PI, 0.024, mist, -0.058, 1, 16);
  }
  for (let j = 0; j < 3; j++) {
    const line = seq(42, (i) => {
      const x = 14.61 + i * 0.116;
      return [x, 41.31 - j * 0.132 + 0.062 * sin(x * 5 + j) + 0.033 * sin(14 * x + 2 * j)];
    });
    stroke(line, 0.028 - j * 0.006, j === 0 ? 0x81ecce : 0x52c5c3, -0.057, 1);
  }

  // The field pass is opaque. Pick out the shafts in the air with
  // suspended droplets of spray and embers above the open vents.
  function mote(x, y, z, r, c, k) {
    const a = pt(x - r, y, z, c),
      b = pt(x, y + r * 1.4, z - r * 0.65, c, k),
      d = pt(x + r, y, z, c, k),
      e = pt(x, y - r * 1.4, z + r * 0.65, c);
    quad(a, e, d, b);
  }
  for (const [cx, cz, w, l] of shafts) {
    for (let i = 0; i < 56; i++) {
      const y = range(0.39, 3.7),
        z = cz - 0.23 * y + jitter(l * 0.91);
      const x = cx + 0.65 * y - 0.51 * (z - cz) + w * (pick([-0.92, -0.14, 0.56]) + jitter(0.16));
      if (distance(x, z, open) < 0.09 || beam(x, y, z) < 0.19) continue;
      const r = range(0.011, 0.034);
      mote(x, y, z, r, cz < 30 ? amber : ice, 1.15);
      if (i % 4 === 0) mote(x + 0.084, y + 0.16, z - 0.032, r * 0.6, pearl, 1.36);
    }
  }
  for (const [cx, cz, r] of faults) {
    for (let i = 0; i < 25; i++) {
      const x = cx + jitter(0.75 * r),
        z = cz + jitter(0.66 * r);
      if (distance(x, z, open) < 0.19) continue;
      mote(x, range(1.22, 3.95), z, range(0.013, 0.036), i % 3 ? fire : amber, 1.44);
    }
  }

  // Fans of red branch coral on the two shelves that remain submerged.
  // Stout bases fork into little yellow growing tips in the shallows.
  function coral(x, z, r, twist) {
    const u = cos(twist),
      v = sin(twist);
    function fork(a, b, d, h, w, depth) {
      const length = hypot(d, h);
      const ring = (s, t, c) =>
        seq(5, (i) => {
          const angle = (i * tau) / 5,
            f = cos(angle) * w * s,
            g = sin(angle) * w * s;
          const k = a + t * d + (f * h) / length;
          return pt(
            x + r * (k * u + g * v),
            -0.147 + r * (b + t * h - (f * d) / length),
            z + r * (k * v - g * u),
            c,
          );
        });
      const mid = depth === 2 ? 0xf95932 : 0xff8250;
      const base = ring(1, 0, depth === 2 ? berry : 0xed5138);
      const end = ring(0.62, 1, depth ? mid : honey);
      join(end, base);
      if (!depth) {
        const tip = pt(x + r * (a + d) * u, -0.147 + r * (b + h + 0.04), z + r * (a + d) * v, pearl);
        end.forEach((idx, i) => tri(idx, end[(i + 1) % 5], tip));
        return;
      }
      for (const s of sides)
        fork(a + d, b + h, 0.63 * d + s * range(0.12, 0.17), h * range(0.56, 0.84), w * 0.66, depth - 1);
    }
    for (let i = -1; i <= 1; i++) fork(0, 0, i * 0.293, i === 0 ? 0.52 : 0.35, 0.071, 2);
  }
  for (const [x, z, s, q] of [
    [13.2, 39.17, 0.79, 0.22],
    [12.6, 39.31, 0.46, -0.15],
    [21.28, 40, 0.82, 0.18],
    [21.94, 40.14, 0.55, -0.31],
  ])
    coral(x, z, s, q);

  // Damp cushions of moss in the gaps between stones, with seeds of
  // warm light on their outer rims. Keep the centre of each flight bare.
  for (const { x, z, u, v, water } of edges) {
    if (socket(x, z) < 0.49 || heat(x, z) > 0.63 || random() > 0.39) continue;
    for (let i = 0; i < 6; i++) {
      const offset = jitter(0.53),
        r = range(0.082, 0.204),
        a = range(0.012, 0.119);
      const X = x + a * u - offset * v,
        Z = z + a * v + offset * u;
      const c = water ? 0x24aaa0 : pick([0x51854c, 0x618e4b, 0x318174]);
      const h = (water ? -0.102 : -0.023) + r * range(0.45, 1.11);
      turned(
        X,
        h,
        Z,
        [
          [-0.24, r * 0.83, ink],
          [0, r, 0x154752],
          [0.45 * r, 0.84 * r, c],
          [0.69 * r, 0, water ? mist : 0xb8c962],
        ],
        6,
      );
      if (i % 2 === 0) mote(X - u * r, h + r * 0.51, Z - v * r, 0.031, amber, 1.2);
    }
  }

  // The portrait view looks far past the warp. The cave continues up
  // behind that lip, and falls away in broken shelves on the camera side.
  function flutes(x, z, q, n, h, r) {
    for (let i = 0; i < n; i++) {
      const u = (i - 0.5 * n) * r * 0.92,
        v = jitter(r * 0.48),
        w = range(0.62, 1.04) * r;
      const a = x + u * cos(q) - v * sin(q),
        b = z + u * sin(q) + v * cos(q);
      const warm = heat(a, b);
      const base = mix(0x19172c, 0x69223b, warm * 0.69);
      const crown = mix(0x39304c, 0xc34d39, warm * 0.76);
      const top = min(clearance(a, b), h * (0.51 + 0.46 * bell(u / (n * r * 0.34))) * range(0.72, 1.24));
      column(a, b, -0.18, top + 0.18, w, w * 0.86, range(0, tau), base, crown, 6);
    }
  }
  flutes(4.1, -0.32, -0.19, 13, 4.8, 0.89);
  flutes(13.27, -0.16, 0.21, 10, 4.46, 1.05);
  flutes(4.36, 7.65, 0.36, 10, 2.63, 0.737);
  flutes(-0.93, 36.2, 1.12, 13, 3.46, 1.28);
  flutes(26.55, 38.4, 1.91, 12, 3.26, 0.93);
  flutes(9.02, 46, 0.21, 11, 2.54, 0.85);
  flutes(16.47, 47.34, -0.28, 11, 2.69, 0.84);
  flutes(23.38, 46.77, 0.39, 9, 2.53, 0.82);
  flutes(20.68, 48.9, 0.16, 7, 2.57, 1.05);
  flutes(14.16, 49.22, -0.33, 6, 2.49, 1.24);
  flutes(2.3, 9.48, -0.32, 7, 2.86, 1);
  finish();
}
