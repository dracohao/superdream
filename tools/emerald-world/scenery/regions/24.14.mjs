// Fiery Path, underneath Mt. Chimney. Both openings face south.
export const name = "Fiery Path";
export const indoor = true;

// TM Toxic (1) and Fire Stone (8) are flag-controlled pickups. The six
// Strength events keep gfx 87 and their live poses, with no human fallback.
export const actors = { 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };

export default function fieryPath({ T, root, map, random }) {
  const { sin, cos, abs, min, max, hypot, floor, round, exp, PI } = Math;
  const { width, height, solid, tile, warps } = map;
  const tau = PI * 2,
    smooth = T.MathUtils.smoothstep;
  const range = (a, b) => a + random() * (b - a);
  const angle = () => tau * random();
  const pick = (a) => a[floor(a.length * random())];
  const sq = (x) => x * x;
  const clamp = (x) => min(1, max(x, 0));
  const pigments = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), clamp(t));
  const ink = 0x241c36,
    plum = 0x563044,
    brick = 0x984738,
    copper = 0xd8743c;
  const shell = 0xffcf83,
    slag = 0x351f31,
    mica = 0xf9ad62;

  // Build continuous surfaces first. Share normals on either side of the
  // compiler's culling boundaries, including the creases of a winding wall.
  const pos = [],
    rgb = [],
    ix = [];
  function pt(x, y, z, c, k = 1) {
    const p = color(c);
    rgb.push(p.r * k, p.g * k, p.b * k);
    return pos.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    ix.push(a, b, d, b, c, d);
  }
  function join(lo, hi, n) {
    for (let i = 0; i < n; ++i) {
      const j = (i + 1) % n;
      quad(lo + i, hi + i, hi + j, lo + j);
    }
  }
  function cap(lo, n, center) {
    for (let i = 0; i < n; ++i) ix.push(lo + i, center, lo + ((i + 1) % n));
  }

  // The two detached strips of 269 are mountain tops at elevation zero.
  // Keep their dark caps distinct from the elevation-three cave floor.
  const open = (x, z) => x >= 0 && z >= 0 && x < width && z < height && !solid(x, z) && tile(x, z) !== 0x269;
  const walk = (x, z) => open(round(x), round(z));
  const throat = (x, z) => warps.some((w) => abs(x - w.x) < 0.65 && z >= w.z + 0.48 && z <= w.z + 2.62);
  const inside = (x, z) => open(x, z) || throat(x, z);
  function edge(x, z) {
    let d = 1.6;
    const u = round(x),
      v = round(z);
    for (let j = v - 2; j <= v + 2; ++j)
      for (let i = u - 2; i <= u + 2; ++i) {
        if (!inside(i, j)) d = min(d, hypot(max(0, abs(x - i) - 0.5), max(0, abs(z - j) - 0.5)));
      }
    return d;
  }
  // Low cut on the camera side of EVERY passage, even within the two
  // narrow switchbacks. Climb to full height behind the traveller.
  function headroom(x, z) {
    let h = 4.2;
    const u = round(x),
      v = round(z);
    for (let j = v; j >= v - 3; --j)
      for (let i = u - 1; i <= u + 1; ++i) {
        if (!inside(i, j)) continue;
        const side = max(0, abs(x - i) - 0.33);
        h = min(h, 0.11 + 0.86 * max(0, z - j - 0.22) + 6.4 * max(0, j - z) + 2.25 * side);
      }
    return h;
  }
  const roads = [];
  function trail(r, points) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        dx = points[i][0] - x,
        dz = points[i][1] - z;
      roads.push([x, z, dx, dz, 1 / (dx * dx + dz * dz), r]);
    }
  }
  trail(0.82, [
    [26, 37],
    [26, 33.5],
    [25.76, 30],
    [26.2, 27],
    [25.46, 23.5],
    [24.12, 21.55],
    [21, 21.1],
    [19.32, 19.45],
    [18.8, 16],
    [19.25, 11.2],
    [18.87, 7.8],
    [19.41, 5.47],
    [21.53, 3.38],
    [24.71, 3],
    [26, 4],
    [26, 5.1],
  ]);
  trail(0.43, [
    [19, 15.24],
    [17.25, 15],
    [11.66, 15],
    [11, 14.5],
    [11, 11],
    [3, 11],
    [3, 21.7],
    [5.4, 22.37],
    [6.06, 23.74],
    [5, 26],
    [5, 27.84],
    [7, 29.63],
  ]);
  trail(0.41, [
    [3, 11],
    [3, 7],
    [6, 7],
    [6, 4.15],
    [8, 3],
    [9.4, 3.36],
  ]);
  trail(0.4, [
    [6, 7],
    [6, 11],
  ]);
  trail(0.91, [
    [7, 29],
    [6.68, 31.16],
    [7.2, 32.44],
    [8.82, 33.21],
  ]);
  function wear(x, z) {
    let d = 2;
    for (const [a, b, u, v, len, r] of roads) {
      const t = clamp(((x - a) * u + (z - b) * v) * len);
      d = min(d, hypot(x - a - t * u, z - b - t * v) - r);
    }
    return d + 0.09 * sin(4 * x + 2 * z) + 0.046 * sin(7.6 * z - 11 * x);
  }

  // Eroded pink tuff and pearl ash. Thin ripples sweep across a much
  // broader wash, with cool iron sand at the foot of the rock.
  function ash(x, z) {
    const d = edge(x, z),
      a = sin(1.84 * x + 0.86 * z) + 0.68 * cos(z * 3.5 - 1.11 * x);
    const grain = cos(x * 14 - z * 9) * sin(z * 17 + x * 5);
    const fold = sin(4.4 * z - 2.36 * x + 1.64 * a + 0.46 * grain);
    const trail = 1 - smooth(wear(x, z) + 0.13 * a + 0.06 * fold, -0.23, 0.28);
    const dry = clamp(0.34 + 0.47 * trail + 0.12 * a + 0.087 * fold + 0.036 * grain);
    const sand = mix(0xad5034, 0xffbd71, dry);
    const silt = mix(0x62334a, 0xb66556, 0.44 + 0.19 * a + 0.24 * fold);
    const c = mix(silt, sand, 0.13 + 0.78 * trail + 0.15 * fold);
    c.lerp(color(0x442438), 0.84 * (1 - smooth(d + 0.042 * fold, -0.08, 0.46)));
    c.multiplyScalar(0.94 + 0.067 * grain + 0.06 * fold + 0.065 * a);
    // Warm skylight from both mouths, split by teeth of the rock.
    for (const w of warps) {
      const v = w.z + 0.7 - z,
        u = x - w.x - 0.24 * v;
      const shaft =
        exp(-sq(v / 2.24)) *
        (0.75 * exp(-sq(u / 0.78)) + 0.43 * exp(-sq((u + 0.34) / 0.19)) + 0.32 * exp(-sq((u - 0.84) / 0.12)));
      c.r += shaft * 0.82;
      c.g += shaft * 0.75;
      c.b += shaft * 0.33;
    }
    return c;
  }

  // A shared, jittered triangulation. The centres stay at y=0 for boots,
  // bicycle tyres and the entire sweep of a pushed boulder.
  const samples = new Map(),
    density = 6;
  function ground(i, j) {
    const key = i + 512 * j;
    if (!samples.has(key)) {
      const x = (i + range(-0.235, 0.235)) / density,
        z = (j + range(-0.235, 0.235)) / density;
      samples.set(key, pt(x, 0, z, ash(x, z)));
    }
    return samples.get(key);
  }
  const shown = new Set();
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!open(x, z)) continue;
      for (let j = z * density - 4; j < z * density + 4; j++)
        for (let i = x * density - 4; i < x * density + 4; i++) {
          const k = i + 512 * j;
          if (shown.has(k)) continue;
          shown.add(k);
          const a = ground(i, j),
            b = ground(i, j + 1),
            c = ground(i + 1, j + 1),
            d = ground(i + 1, j);
          if (random() < 0.5) quad(a, b, c, d);
          else quad(b, c, d, a);
        }
    }

  // Lenticular flakes, partially exposed under worn ash. Change the rake
  // in little schools like fragments carried together by a single flow.
  function flake(x, y, z, w, d, q, c) {
    const base = pos.length / 3,
      turn = angle();
    for (let i = 0; i < 5; i++) {
      const a = turn + (tau * i) / 5,
        u = w * cos(a),
        v = d * sin(a);
      pt(x + u * cos(q) - v * sin(q), y, z + v * cos(q) + u * sin(q), c, 0.89 + 0.24 * cos(a));
    }
    cap(base, 5, pt(x, y + 0.003, z, c, 1.06));
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!open(x, z)) continue;
      const id = tile(x, z);
      for (let i = 0; i < (id === 0x310 ? 5 : 2); i++) {
        const u = x + range(-0.49, 0.49),
          v = z + range(-0.49, 0.49);
        const q = range(-0.66, 0.48) + 0.52 * sin(u + v);
        const r = range(0.036, 0.117) * (id === 0x311 ? 1.46 : 1);
        const base = ash(u, v);
        for (let j = 0; j < 3; j++) {
          const s = r * (1 - 0.31 * j);
          const c = mix(base, j === 1 ? shell : pick([ink, mica, shell, brick]), range(0.21, 0.6));
          flake(
            u + 0.14 * j * cos(q),
            0.003 + 0.002 * j,
            v + 0.14 * j * sin(q) + 0.06 * sin(3 * j),
            s,
            s * range(0.35, 0.74),
            q,
            c,
          );
        }
      }
    }
  const floorEnd = ix.length;

  // A lower, cooled bed between the cut edges of the tubes. The ground
  // disappears into shadow a few metres beyond the last exposed shelf.
  function distance(x, z) {
    let d = 6;
    for (let j = round(z) - 5; j <= round(z) + 5; j++)
      for (let i = round(x) - 5; i <= round(x) + 5; i++)
        if (inside(i, j)) d = min(d, hypot(max(0, abs(x - i) - 0.5), max(0, abs(z - j) - 0.5)));
    return d;
  }
  const bed = new Map();
  function bedPt(i, j) {
    const id = i + 512 * j;
    if (!bed.has(id)) {
      const x = i + range(-0.28, 0.28),
        z = j + range(-0.28, 0.28);
      const d = distance(x, z);
      const c = mix(0x522439, 0x161426, smooth(d, 0.48, 4.4));
      bed.set(id, pt(x, range(-0.67, -0.51), z, c, range(0.59, 1)));
    }
    return bed.get(id);
  }
  for (let j = -4; j < height + 3; j++)
    for (let i = -4; i < width + 3; i++) {
      if (distance(i + 0.5, j + 0.5) > 4.67) continue;
      quad(bedPt(i, j), bedPt(i, j + 1), bedPt(i + 1, j + 1), bedPt(i + 1, j));
    }

  // Each column grows from a fractured polygon. Keep a bevel on the
  // outside of the cap, with a narrower dark seam where a layer sheared.
  const basalt = [0x483249, 0x463040, 0x342a40, 0x573243, 0x513443];
  const rust = [0xa65144, 0xb8603b, 0x8f4b4d, 0xbb7052, 0x764453];
  function rock(x, y, z, w, h, d, q, side, top, prism = false, chill = 0) {
    const n = prism ? 6 : h > 0.36 ? 8 : h < 0.11 ? 5 : 6;
    const a = cos(q),
      b = sin(q),
      p = angle(),
      tilt = range(-0.16, 0.16);
    h = min(h, headroom(x, z) - y + 0.064);
    const split = range(0.33, 0.6),
      kick = range(-0.14, 0.14);
    const angles = [];
    for (let i = 0; i < n; ++i) {
      const t = (tau * i) / n + p + range(-0.095, 0.095);
      const r = prism ? range(0.964, 1.035) : range(0.85, 1.1);
      const u = r * cos(t),
        v = r * sin(t);
      angles.push([u, v, tilt * u + 0.07 * v + range(-0.043, 0.043), range(0.77, 1.13)]);
    }
    // Where the lava spilled down the vent cheeks, the chilled skin
    // hangs in scallops. Retain the same foot, cap and fracture anchors.
    const fold = chill > 0;
    const rind = fold && mix(side, 0x413452, chill);
    const glaze = fold && mix(top, 0xb27d79, chill);
    const layers = fold
      ? [
          prism ? [1, -0.09, side, 0.34] : [0.94, -0.21, side, 0.41],
          [0.97, 0.25, side, 0.74],
          [0.86, 0.39, ink, 0.67],
          [0.94, 0.43, rind, 0.93],
          [0.99, 0.48, glaze, 0.84],
          [0.93, 0.53, rind, 1.03],
          [0.84, 0.59, ink, 0.85],
          [0.95, 0.625, brick, 1.16],
          [0.99, 0.66, mix(brick, copper, chill), 0.98],
          [0.96, 0.71, rind, 1.22],
          [0.89, 0.86, rind, 0.93],
          [0.86, 0.94, glaze, 1.17],
          prism ? [0.72, 1, top, 0.86] : [0.56, 0.986, top, 1.02],
        ]
      : prism
        ? [
            [1, -0.09, side, 0.34],
            [0.97, split, side, 0.71],
            [0.89, split + 0.018, ink, 0.62],
            [0.974, split + 0.038, side, 1.22],
            [0.94, 0.91, side, 1.07],
            [0.87, 0.982, top, 1.25],
            [0.72, 1, top, 0.86],
          ]
        : h < 0.11
          ? [
              [1, -0.08, side, 0.61],
              [0.72, 0.75, top, 0.93],
            ]
          : h > 0.36
            ? [
                [0.94, -0.21, side, 0.41],
                [1, 0.23, side, 0.73],
                [0.92, 0.56, side, 1],
                [0.77, 0.83, top, 0.81],
                [0.56, 0.986, top, 1.02],
              ]
            : [
                [1, -0.22, side, 0.49],
                [0.83, 0.57, side, 1],
                [0.53, 0.91, top, 1.15],
              ];
    // Cut the footprint on the inside of a tight corner. Test each
    // radial slice so the long axis can continue along the other wall.
    const bank = h > 0.096;
    function setback(dx, dz) {
      if (!bank || !walk(x + dx, z + dz) || edge(x + dx, z + dz) < 0.115) return 1;
      let lo = 0.05,
        hi = 1;
      for (let i = 0; i < 7; i++) {
        const t = (lo + hi) * 0.5;
        if (edge(x + t * dx, z + t * dz) > 0.115) hi = t;
        else lo = t;
      }
      return lo;
    }
    let row;
    for (const [radius, t, c, k] of layers) {
      const start = pos.length / 3;
      const sag = fold ? smooth(t, 0.25, 0.48) * (1 - smooth(t, 0.66, 0.94)) : 0;
      for (const [u, v, dy, l] of angles) {
        const tongue = sag ? 0.5 + 0.5 * cos(3.7 * u + 2 * v + q + x) : 0;
        const r = radius - 0.12 * sag * (1 - tongue);
        const dx = (u * r + t * kick) * w,
          dz = v * r * d;
        const u0 = dx * a - dz * b,
          v0 = dx * b + dz * a;
        const f = setback(u0, v0),
          X = x + f * u0,
          Z = z + f * v0;
        // Compress the whole layer stack at a cutaway, keeping the
        // split and bevel distinct even at packed vertex precision.
        const rise = min(h, (headroom(X, Z) - y) * 0.91);
        const H = y + rise * (t + dy * radius * (t + 0.23) - 0.145 * sag * tongue);
        pt(X, H, Z, c, k * l * (1 - 0.36 * sag * (1 - tongue)));
      }
      if (row !== undefined) join(row, start, n);
      row = start;
    }
    const peak = pt(x, min(y + h, headroom(x, z)), z, top, 1.09);
    cap(row, n, peak);
    // Flaws in the exposed polygon. Trace a branching hairline in the
    // plane of the cap, stopping just before the bright outer bevel.
    if (w > 0.31 && d > 0.25 && cos(p * 3) > 0.37) {
      const face = floor((p * n) / tau);
      for (const turn of [0, floor(n * 0.5)]) {
        const a = 3 * (row + ((face + turn) % n)),
          b = 3 * (row + ((face + turn + 1) % n));
        const hot = sin(x * 27 - z * 33) > 0.66;
        const line = hot ? 0xff6514 : ink;
        const rim = hot ? shell : top;
        let prev;
        for (const [t, v, g] of [
          [0.077, 0.45, 0.079],
          [0.4, 0.49, 0.057],
          [0.54, 0.33, 0.029],
          [0.83, 0.61, 0.044],
          [1, 0.66, 0.016],
        ]) {
          const start = pos.length / 3;
          for (const f of [-1, 0, 1]) {
            const u = v + (f * g) / max(0.24, t);
            const along = (j) => pos[3 * peak + j] * (1 - t) + t * (pos[a + j] * (1 - u) + pos[b + j] * u);
            pt(along(0), along(1) + 0.005, along(2), f === 1 ? rim : line, f === 1 ? 1.53 : 0.96);
          }
          if (prev !== undefined) {
            quad(prev, start, start + 1, prev + 1);
            quad(prev + 1, start + 1, start + 2, prev + 2);
          }
          prev = start;
        }
      }
    }
  }

  // The last two isolated ledges in the cooled lava are rimmed in slag.
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (tile(x, z) !== 0x269) continue;
      rock(x, -0.68, z, 0.83, 0.68, 0.71, range(-0.32, 0.32), ink, 0x66384a);
    }

  // A stream of lava pours out of the far wall at the elbow. A smaller
  // furnace feeds the hollow beneath the high western chamber.
  const vents = [
    [24.22, 19.5, 1.16],
    [4.06, 6.5, 0.75],
  ];
  const nearVent = (x, z) =>
    vents.some(([u, v, s]) => abs(x - u) < 1.62 * s && z > v - 1.85 * s && z < v + 0.1);
  const gate = (x, z) => warps.some((w) => abs(x - w.x) < 1.15 && z > w.z + 0.19 && z < w.z + 3.06);

  // Walk the boundaries with the valley to the right. Rounding the corners
  // before sweeping the profile keeps the strata running around each bend.
  const edges = new Map();
  function start(x, z, dx, dz) {
    edges.set(x + 128 * z, [x, z, dx, dz]);
  }
  for (let z = 0; z < height + 2; z++)
    for (let x = 0; x < width; x++) {
      if (!inside(x, z)) continue;
      if (!inside(x, z - 1)) start(x - 0.5, z - 0.5, 1, 0);
      if (!inside(x + 1, z)) start(x + 0.5, z - 0.5, 0, 1);
      if (!inside(x, z + 1)) start(x + 0.5, z + 0.5, -1, 0);
      if (!inside(x - 1, z)) start(x - 0.5, z + 0.5, 0, -1);
    }
  // Breaches in the outer wall let the lava show through, while a sill
  // of black glass still traces the precise impassable edge.
  const breaches = [
    [27.5, 31.16, 2.85],
    [24.5, 27.48, 1.38],
    [27.5, 22.82, 1.22],
    [20.5, 11, 3.15],
    [17.5, 6.73, 1.54],
    [4.5, 17, 2.85],
    [10.5, 33.2, 1.6],
    [8.5, 23.5, 1.2],
    [4.5, 8.6, 1.15],
    [12.5, 12, 0.92],
  ];
  function breach(x, z) {
    let f = 0;
    for (const [u, v, r] of breaches) f = max(f, 1 - smooth(abs(x - u) * 1.34 + abs(z - v) / r, 0.32, 1.02));
    return f;
  }
  const banks = [];
  while (edges.size) {
    const curve = [];
    let e = edges.values().next().value;
    while (e) {
      const [x, z, u, v] = e;
      edges.delete(x + 128 * z);
      for (let i = 0; i < 5; i++) curve.push([x + (u * i) / 5, z + (v * i) / 5]);
      e = edges.get(x + u + 128 * (z + v));
    }
    const n = curve.length,
      at = (i) => curve[(i + n) % n];
    const ring = curve.map(([x, z], i) => {
      const [x0, z0] = at(i - 2),
        [x1, z1] = at(i + 2);
      const q = Math.atan2(z1 - z0, x1 - x0);
      const u = cos(q),
        v = sin(q);
      const ripple = 0.036 * sin(6 * x + 3 * z) + 0.021 * sin(14 * z - 6 * x);
      return [x * 0.62 + 0.19 * (x0 + x1) + v * ripple, z * 0.62 + 0.19 * (z0 + z1) - u * ripple, u, v];
    });
    banks.push(ring);
  }

  // Concave inner face of a lava tube: a dark undercut, rolls of baked
  // ochre and a broken cap tipping down into the neighbouring fissure.
  const profile = [
    [0.03, -0.72, ink, 0.64],
    [-0.022, 0.022, slag, 0.54],
    [-0.037, 0.097, brick, 0.83],
    [0.041, 0.153, plum, 0.72],
    [0.103, 0.23, ink, 0.69],
    [0.137, 0.47, plum, 0.8],
    [0.115, 0.56, brick, 0.98],
    [0.117, 0.579, copper, 0.96],
    [0.096, 0.61, plum, 0.69],
    [0.029, 0.74, brick, 0.98],
    [0.006, 0.85, brick, 0.91],
    [0.04, 0.932, copper, 0.9],
    [0.128, 0.985, copper, 1.17],
    [0.26, 1, brick, 0.88],
    [0.455, 0.921, plum, 0.87],
    [0.59, 0.63, ink, 0.73],
    [0.68, -0.72, ink, 0.52],
  ];
  for (const bank of banks) {
    let prev, first;
    for (const [x, z, u, v] of bank) {
      const s = x + 1.7 * z,
        vein = sin(2.6 * s + 0.64 * cos(3 * x)) + 0.56 * sin(5 * x - 4 * z);
      const heat = 0.77 + 0.14 * vein + 0.19 * sin(1.08 * x + z);
      const rise = 1.23 + 0.81 * u - 0.53 * v + 0.105 * vein + 0.19 * sin(1.74 * z - x * 0.7);
      let h = min(headroom(x, z), max(0.28, rise));
      h += (0.22 - h) * breach(x, z);
      if (nearVent(x, z)) h = 0.108;
      if (gate(x, z)) h = 0.23;
      const row = pos.length / 3;
      // Long inclined beds taper down toward the low cutaways.
      const slope = 0.082 * sin(1.36 * x + 0.94 * z + 0.65 * sin(x - z));
      for (const [r, t, c, k] of profile) {
        const offset = r * (1 + 0.15 * vein) + 0.027 * sin(6 * t + 3 * s) + 0.018 * vein;
        const X = x + v * offset,
          Z = z - u * offset;
        const wrinkle = 0.057 * vein * sin(PI * t) + 0.026 * sin(8 * t + 3.64 * x + 2 * z);
        const y = t < 0 ? t : h * (t + wrinkle + slope * sin(PI * t));
        const shade = k * heat * (0.94 + 0.09 * sin(15 * t + s * 6));
        pt(X, min(headroom(X, Z), y), Z, c, shade);
      }
      if (prev === undefined) first = row;
      else for (let i = 1; i < profile.length; i++) quad(prev + i - 1, row + i - 1, row + i, prev + i);
      prev = row;
    }
    for (let i = 1; i < profile.length; i++) quad(prev + i - 1, first + i - 1, first + i, prev + i);
  }

  // Break the lip in great inclined wedges and vertical stacks. The shade
  // beneath each joint deepens away from the hot inner lining.
  for (const bank of banks) {
    for (let i = 0; i < bank.length;) {
      const [x, z, u, v] = bank[i];
      const w = range(0.36, 0.84);
      i += round(w * range(5.4, 8.3));
      if (nearVent(x, z) || gate(x, z)) continue;
      const q = Math.atan2(v, u);
      const reach = 0.53 + 0.17 * sin(x * 3 + z);
      const X = x + v * reach,
        Z = z - u * reach;
      const peak = range(1.12, 2.29) + 0.82 * u - 0.68 * v;
      const h = min(headroom(X, Z), max(0.28, peak * (1 - 0.88 * breach(x, z))));
      const top = pick(rust);
      rock(X, -0.39, Z, w, h + 0.39, reach * 0.9, q, pick(basalt), top, random() < 0.47);
      if (random() < 0.47) {
        const size = range(0.24, 0.395);
        rock(
          x + v * 0.22,
          -0.095,
          z - u * 0.22,
          size,
          h * range(0.43, 0.81),
          0.225,
          q,
          pick([plum, brick, 0x79404b]),
          pick([0xcb7654, 0x8c5153, 0xaa6353]),
          true,
        );
      }
    }
    for (let i = 0; i < bank.length; i += 2 + floor(2 * random())) {
      const [x, z, u, v] = bank[i];
      if (gate(x, z)) continue;
      const q = Math.atan2(v, u);
      const s = range(0.078, 0.31),
        pad = range(0.005, 0.084);
      rock(x + v * pad, -0.047, z - u * pad, s, s * range(0.7, 1.7), s * 0.68, q, pick(basalt), pick(rust));
      for (let j = 0; j < 2; ++j) {
        const r = range(0.027, 0.084),
          dx = range(-0.34, 0.34),
          dz = range(0.073, 0.18);
        const X = x + u * dx - v * dz,
          Z = z + v * dx + u * dz;
        if (!walk(X, Z)) continue;
        rock(
          X,
          -0.013,
          Z,
          r,
          r * range(0.39, 0.79),
          r * 0.67,
          q + 0.6 * j,
          pick([plum, 0x624047, brick]),
          pick([0xd99069, 0xb77860, 0x90605b, 0xffbe72]),
        );
      }
    }
  }

  // Mantle and foot of the escarpment. Leave the ravines between them
  // low enough for the magma streams to snake around these islands.
  for (let z = -3; z < height + 3; z += 1.38) {
    for (let x = -3; x < width + 2; x += range(1.17, 1.96)) {
      const u = x + range(-0.42, 0.42),
        v = z + range(-0.36, 0.36);
      const d = distance(u, v);
      if (d < 1.32 || d > 5.45 || gate(u, v) || nearVent(u, v)) continue;
      const heat = smooth(d, 1, 4.73),
        h = range(0.42, 0.87) * (1 - 0.42 * heat);
      const w = min(d - 0.22, range(1.09, 1.64));
      const top = mix(pick([0x783948, 0x5e3c51, 0x462942]), 0x221a32, heat);
      rock(u, -0.64, v, w, h, w * range(0.72, 0.91), angle(), ink, top);
    }
  }

  // Organ-pipe basalt. Each fan rises in a different direction.
  for (const [x, z, q, s] of [
    [21.56, -0.26, 0.14, 0.97],
    [28.79, 1.79, 0.81, 0.75],
    [16.13, 10.21, 1.47, 1.13],
    [22.22, 17.82, -0.28, 0.96],
    [26.35, 17.98, -0.32, 1.18],
    [23.07, 31.45, 1.5, 1.04],
    [29.49, 27.17, 1.67, 0.69],
    [14.41, 13.17, 0.05, 0.87],
    [9.36, 9.06, 0.22, 0.75],
    [1.75, 14.84, 1.32, 0.76],
    [2.5, 5.5, 0.07, 0.8],
    [8.94, 0.29, 0.13, 0.94],
    [7.5, 19.08, 0.93, 0.73],
    [9.7, 26.73, 0.96, 1.34],
    [2.43, 31.67, 1.83, 1.21],
    [11.74, 31.6, 1.16, 0.72],
    [29.62, 34.74, 1.8, 0.87],
  ]) {
    for (let i = -3; i <= 3; i++) {
      const t = i * 0.5 * s,
        o = range(-0.27, 0.34),
        r = range(0.33, 0.5) * s;
      const u = x + t * cos(q) - o * sin(q),
        v = z + t * sin(q) + o * cos(q);
      if (distance(u, v) < r + 0.19) continue;
      const h = (range(2.97, 4.5) - abs(i + 0.45) * 0.59) * s;
      rock(u, -0.54, v, r, h, r * 0.94, q, pick(basalt), pick(rust), true);
    }
  }

  // Heat is part of the rock pigment, so the gold reflection survives
  // packing and also colours the unlit faces underneath the ledges.
  const light = [];
  function glow(x, y, z, r, red, green, blue) {
    light.push({ x, y, z, r, red, green, blue });
  }
  function ember(x, y, z, s) {
    const a = angle(),
      r = s * 0.48,
      u = r * cos(a),
      v = r * sin(a);
    const k = pt(x + u, y, z + v, 0xff791b, 1.76);
    pt(x - v, y, z + u, 0xffbd36, 2);
    pt(x - u, y, z - v, 0xff5a11, 1.77);
    pt(x + v, y, z - u, shell, 1.62);
    cap(k, 4, pt(x + v, y + s * 1.51, z, 0xffea85, 2.05));
    const b = pt(x, y - s, z, 0xf53108, 1.9);
    for (let i = 0; i < 4; i++) ix.push(k + i, k + ((i + 1) % 4), b);
  }

  // Ropy pahoehoe. A flowing incandescent vein under two broken skins
  // of cooling glass, with streaks of hotter material in the bends.
  function flow(points) {
    const spline = new T.CatmullRomCurve3(points.map(([x, z, r]) => new T.Vector3(x, r, z)));
    const count = Math.ceil(spline.getLength() * 4.25);
    const centre = spline.getSpacedPoints(count);
    const cross = [
      -1.16, -0.98, -0.86, -0.78, -0.63, -0.41, -0.29, 0, 0.21, 0.37, 0.64, 0.81, 0.94, 1.03, 1.24,
    ];
    let last;
    for (let i = 0; i <= count; i++) {
      const { x, y: radius, z } = centre[i],
        a = centre[max(0, i - 1)],
        b = centre[min(i + 1, count)];
      // Narrow at a hairpin before two sections can fold over each other.
      const curvature = abs((x - a.x) * (b.z - z) - (z - a.z) * (b.x - x));
      const w = min(radius, 0.0088 / max(curvature, 0.001));
      const q = Math.atan2(b.z - a.z, b.x - a.x),
        u = -sin(q),
        v = cos(q);
      const phase = sin(0.68 * i + z) + 0.38 * sin(i * 1.43);
      const row = pos.length / 3;
      const fade = smooth(min(i, count - i), 0, 3.4);
      if (i % 4 === 2) glow(x, 0.26, z, w + 1.45, 0.304 * fade, 0.032 * fade, 0.002);
      for (let j = 0; j < cross.length; j++) {
        const t = cross[j],
          bank = abs(t);
        const ripple =
          0.47 * sin(0.72 * i + 4 * t) + 0.3 * cos(0.29 * i - 8 * t) + 0.23 * sin(19 * t + 0.91 * i);
        const f = w * (t + 0.083 * phase + 0.086 * ripple);
        const X = x + u * f,
          Z = z + v * f;
        let y = 0.16 + 0.051 * ripple + 0.047 * cos(5 * t + i * 0.37);
        const heat = clamp(1.03 - bank * 1.11 + 0.43 * ripple);
        let c = mix(0xec2106, 0xff8012, heat);
        if (j === 4 || j === 6 || j === 9 || j === 11) c.lerp(color(0xffdd61), clamp(0.51 + 0.61 * phase));
        c.multiplyScalar(1.54 + 0.61 * heat);
        const skin = cos(i * 0.51 + 5 * t) + 0.43 * sin(0.74 * i - 2 * t) + 0.51 * cos(28 * t + i * 0.85);
        if (bank > 0.17 && skin > 0.95) {
          const f = smooth(skin, 0.95, 1.86);
          c.lerp(color(0x641426), f);
          y += 0.047 * f;
        }
        // Broad rafts of glass curl over the slower banks. The two
        // margins cool out of phase, leaving an unbroken hot channel.
        if (bank > 0.36) {
          const eddy = sin(0.31 * i + 3 * t + 1.6 * sin(0.14 * i)) + 0.34 * phase;
          const crust = smooth(bank + 0.11 * ripple + 0.21 * eddy, 0.51, 0.89);
          const ridge = smooth(bank, 0.36, 0.78) * (1 - smooth(bank, 0.81, 1.07));
          const glass = mix(slag, 0x785473, ridge * (0.61 + 0.28 * eddy));
          c.lerp(glass, crust);
          y += crust * (0.16 + 0.079 * phase + 0.065 * ripple + 0.16 * ridge);
        }
        if (bank > 1.12) y = -0.72;
        const d = min(fade, smooth(distance(X, Z), 0.18, 0.69));
        pt(X, -0.68 + d * (y + 0.68), Z, c, d);
      }
      if (i) for (let j = 1; j < cross.length; j++) quad(last + j - 1, last + j, row + j, row + j - 1);
      last = row;
      if (random() < 0.41) {
        const f = w * range(-0.89, 0.89),
          X = x + u * f,
          Z = z + v * f;
        const r = w * range(0.056, 0.34);
        if (distance(X, Z) > 0.45) rock(X, -0.29, Z, r * 1.62, 0.51 + r * 0.39, r, q, 0xad302a, 0x391f34);
      }
      if (random() < 0.23) ember(x + u * w * 0.4, range(0.32, 1.15), z + v * w * 0.4, range(0.015, 0.037));
    }
  }
  flow([
    [31.5, 37, 0.21],
    [29.51, 34.7, 0.64],
    [28.67, 32.9, 0.83],
    [28.63, 30.42, 0.91],
    [29.44, 28.61, 0.42],
    [29.46, 25.97, 0.68],
    [28.56, 23.47, 0.66],
    [29.54, 21.36, 0.84],
    [30.88, 18.43, 0.17],
  ]);
  flow([
    [18, 26.9, 0.42],
    [20.77, 25.59, 0.94],
    [22.78, 26.7, 0.49],
    [23.46, 28.4, 0.77],
    [22.97, 30, 0.47],
    [21.73, 32.53, 0.81],
    [22.84, 34.75, 0.73],
    [21.75, 38, 0.2],
  ]);
  flow([
    [26.2, 14.4, 0.16],
    [23.32, 15.95, 0.76],
    [22.13, 14.51, 0.54],
    [21.48, 11.84, 0.72],
    [21.76, 9.55, 0.85],
    [23.41, 8.19, 0.61],
    [25.87, 9.12, 0.83],
    [27.64, 10.81, 0.11],
  ]);
  flow([
    [13.82, 0.65, 0.16],
    [14.37, 3.59, 0.65],
    [16, 5.33, 0.53],
    [16.32, 7.55, 0.7],
    [15.44, 9.05, 0.38],
    [13.54, 9.8, 0.68],
    [11.89, 8.53, 0.11],
  ]);
  flow([
    [18.76, 22.88, 0.25],
    [16.46, 20.11, 0.82],
    [15.91, 17.51, 0.65],
    [13.75, 16.56, 0.57],
    [10.42, 18.18, 1.06],
    [9.72, 21.34, 0.44],
    [9.27, 23.54, 0.67],
    [11.68, 25.36, 0.36],
  ]);
  flow([
    [9.1, 12.55, 0.29],
    [6.88, 13.36, 0.76],
    [4.78, 14.86, 0.53],
    [4.63, 17.64, 0.8],
    [5.55, 19.01, 0.51],
    [8.26, 19.27, 0.18],
  ]);
  flow([
    [1.49, 35.7, 0.18],
    [1.48, 33, 0.65],
    [2.82, 30.18, 0.95],
    [2.44, 27.06, 0.53],
    [3.14, 25.42, 0.49],
    [1.17, 24.41, 0.21],
  ]);
  flow([
    [9.6, 29.49, 0.2],
    [11.49, 30.97, 0.54],
    [11.69, 33.18, 0.96],
    [12.05, 35.87, 0.71],
    [10.63, 37.59, 0.4],
    [7.54, 38.17, 0.19],
  ]);
  flow([
    [-1.86, 4.54, 0.11],
    [0.98, 6.95, 0.65],
    [1.65, 9.94, 0.61],
    [0.5, 11.93, 0.47],
    [-1.6, 15.37, 0.12],
  ]);
  flow([
    [1.58, 0.72, 0.21],
    [3.88, 2.02, 0.52],
    [4.28, 4.5, 0.7],
    [3.5, 5.33, 0.46],
  ]);
  flow([
    [21.35, -1.8, 0.24],
    [24.95, -0.51, 0.53],
    [27.43, -1.28, 0.36],
    [30.77, 0.41, 0.74],
    [29.54, 2.8, 0.93],
    [30.28, 5.75, 0.26],
  ]);

  // Cross-section through a hollow tube in the far bank. Overlapping
  // chilled lips project out over the stream, with the throat still red
  // inside. Long, differently coloured folds turn down over the sill.
  for (const [x, z, s] of vents) {
    const N = 32;
    const stone = [
      [0.15, 1.7, 0xb92d22, 0.9],
      [0.48, 1.59, 0x601632, 0.58],
      [0.77, 1.55, ink, 0.5],
      [0.8, 1.31, 0x572133, 0.77],
      [0.81, 1.14, 0xff5221, 1.54],
      [0.85, 1.07, brick, 1],
      [0.94, 1.02, plum, 0.81],
      [1, 0.86, 0xbd5042, 0.91],
      [1.04, 0.83, 0xfb8844, 1.23],
      [1.11, 0.83, brick, 1],
      [1.18, 0.91, plum, 0.78],
      [1.24, 1.07, ink, 0.61],
      [1.31, 0.99, 0x54314a, 0.93],
      [1.36, 0.92, 0x936075, 1.08],
      [1.4, 0.96, 0x644055, 1],
      [1.44, 1.1, ink, 0.87],
      [1.47, 1.14, 0x6a3745, 0.93],
      [1.51, 1.09, 0xe77a48, 1.15],
      [1.55, 1.08, 0xa65145, 1],
      [1.61, 1.22, plum, 1],
      [1.64, 1.54, plum, 0.83],
      [1.75, 2.24, ink, 0.8],
    ];
    let prev;
    const core = pt(x, 1.07 * s, z - 1.74 * s, copper);
    for (const [r, back, c, k] of stone) {
      const row = pos.length / 3;
      for (let i = 0; i <= N; ++i) {
        const a = (PI * i) / N,
          line = sin(5 * a + 0.5) + 0.57 * cos(11 * a);
        const b = r * (1 + 0.036 * line + 0.025 * cos(17 * a + 3 * r));
        const X = b * cos(a) + 0.126 * sin(a);
        const Y = 1.05 + b * (1.22 * sin(a) + 0.052 * line);
        const crest = smooth(r, 1.04, 1.35) * (1 - smooth(r, 1.55, 1.75));
        const drape = 0.5 + 0.5 * cos(6 * a + 2 * s + 1.4 * sin(3 * a));
        const D = back + 0.068 * line + 0.053 * cos(16 * a + 4 * b) - crest * (0.11 + 0.23 * drape);
        pt(x + X * s, Y * s, z - D * s, c, k * (0.86 + 0.15 * line + 0.19 * sin(a * 7)));
        if (i) {
          if (prev !== undefined) quad(prev + i - 1, row + i - 1, row + i, prev + i);
          else ix.push(core, row + i - 1, row + i);
        }
      }
      prev = row;
    }
    // Banks and spatter at the base.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const t = i * 0.21 + 0.845,
          high = 1.46 + 0.57 * sin(2 * i) + range(-0.15, 0.31);
        rock(
          x + side * s * t,
          -0.43,
          z - s * range(0.78, 1.34),
          0.38 * s,
          high * s + 0.43,
          0.58 * s,
          angle(),
          pick(basalt),
          pick(rust),
          i % 2 === 1,
          1 - smooth(t, 0.91, 1.64),
        );
      }
      for (let i = 0; i < 8; i++) {
        const r = s * range(0.13, 0.36);
        rock(
          x + side * s * range(0.64, 1.36),
          -0.13,
          z - range(0.19, 0.83) * s,
          r,
          0.15 + r * 1.8,
          r * 0.86,
          angle(),
          ink,
          brick,
        );
      }
    }
    const steps = [
      [1.68, 1.11, 0.74, 0.41],
      [1.36, 1.15, 0.72, 0.74],
      [1.09, 1.15, 0.75, 1.03],
      [0.94, 1.134, 0.715, 1.4],
      [0.822, 1.05, 0.64, 1.19],
      [0.733, 0.84, 0.59, 0.87],
      [0.66, 0.59, 0.57, 0.68],
      [0.62, 0.27, 0.58, 0.81],
      [0.575, 0.215, 0.77, 1.28],
      [0.49, 0.28, 0.91, 1.08],
      [0.39, 0.201, 0.94, 1],
      [0.22, 0.183, 0.99, 0.77],
      [0.136, 0.13, 1.09, 0.48],
      [0.116, -0.13, 1.14, 0.21],
    ];
    prev = undefined;
    for (const [d, y, w, gain] of steps) {
      const row = pos.length / 3;
      for (let i = 0; i <= N; i++) {
        const t = (2 * i) / N - 1;
        const stream = cos(t * 14 + 1.7 * y) + 0.72 * sin(29 * t - 2 * y) + 0.43 * cos(48 * t + y);
        const h = 1 - smooth(abs(t), 0.7, 1);
        const v = clamp((0.55 + 0.26 * stream) * gain) * h;
        const c = mix(0xb11c16, 0xff4712, clamp(2 * v)).lerp(color(0xffe34a), v * v);
        const f = t * w + 0.035 * sin(6 * t + 3 * y) + 0.08 * (y - 0.6);
        const depth = d + 0.041 * stream + 0.035 * cos(5 * y + t * 7);
        pt(x + f * s, (y + 0.026 * stream) * s, z - depth * s, c, 1.2 + v * 0.94);
        if (i && prev !== undefined) quad(prev + i - 1, row + i - 1, row + i, prev + i);
      }
      prev = row;
    }
    glow(x, 0.27 * s, z - 0.19 * s, 2.82 * s, 1.08, 0.164, 0.009);
    glow(x, 1.54 * s, z - 0.86 * s, 1.96 * s, 0.79, 0.088, 0.005);
    for (let j = 0; j < 34; j++) {
      const t = range(-1, 1);
      ember(
        x + t * s,
        range(0.31, 0.65) * s + random() ** 3 * s,
        z - range(0.03, 0.58) * s,
        s * range(0.01, 0.041),
      );
    }
  }

  // Mineral blooms. The long facets share a growth axis but have separate
  // normals. Pale caps and a thin internal reflection break up the body.
  const fire = [0x611138, 0xe81d37, 0xff7011, 0xffeb6b, 0xfffbd2];
  const gold = [0x813041, 0xfb6512, 0xffb50e, 0xfff586, 0xfffed3];
  const mint = [0x162655, 0x086384, 0x13d5bc, 0xa4ffdb, 0xe4fff7];
  const rose = [0x501351, 0xb31b65, 0xff4166, 0xffb782, 0xfff5da];
  function shard(x, y, z, r, h, dx, dz, palette) {
    const q = angle(),
      n = 5,
      top = range(0.63, 0.82);
    const [base, heart, body, tip, glint] = palette;
    function vertex(t, f, a, c, k) {
      const u = f * r * cos(a),
        v = f * r * sin(a);
      pt(x + t * dx + u, y + t * h - (dx * u + dz * v) / h, z + t * dz + v, c, k);
    }
    for (let j = 0; j < n; j++) {
      const a = q + (j * tau) / n,
        b = a + tau / n;
      const shine = range(0.7, 1.79),
        lit = cos(a + 0.5) > 0.72;
      const high = j % 3 === 0 || lit;
      const k = pos.length / 3;
      for (const [t, f, c, l] of [
        [0, 0.68, base, 0.71],
        [0.34, 1, heart, 0.83],
        [top, 0.96, high ? tip : body, shine],
      ]) {
        vertex(t, f, a, c, l);
        vertex(t, f, b, c, l * 0.76);
      }
      quad(k, k + 2, k + 3, k + 1);
      quad(k + 2, k + 4, k + 5, k + 3);
      vertex(top, 0.96, a, lit ? glint : body, shine);
      vertex(top, 0.96, b, tip, 1.24);
      vertex(1, 0, 0, glint, 1.85);
      ix.push(k + 6, k + 8, k + 7);
      if (lit && h > 0.36) {
        vertex(0.41, 1.012, a, body, 1.3);
        vertex(top, 0.984, a, glint, 1.84);
        vertex(top - 0.041, 0.94, a + 0.14, glint, 1.7);
        ix.push(k + 9, k + 10, k + 11);
      }
    }
  }
  function bloom(x, y, z, s, palette, q = 0) {
    const a = cos(q),
      b = sin(q);
    const large = s > 0.93;
    const n = large ? 9 : 6;
    rock(x, y - 0.18 * s, z, 0.43 * s, 0.32 * s, 0.265 * s, q, ink, palette[0]);
    for (let j = 0; j < n; j++) {
      const f = j === 0 ? 0 : (j % 2 ? -1 : 1) * (0.31 + 0.156 * floor(j / 2));
      const u = f * 0.3 * s,
        v = range(-0.07, 0.071) * s;
      const h = s * (j === 0 ? 1 : range(0.53, 1.17) * (1 - 0.74 * abs(f)));
      const dx = f * 0.485 * s,
        dz = range(-0.135, 0.081) * s;
      const r = s * (j === 0 ? 0.169 : range(0.061, 0.122));
      shard(x + a * u - b * v, y, z + b * u + a * v, r, h, dx * a - dz * b, dx * b + dz * a, palette);
    }
    const c = color(palette[2]);
    glow(x, y + 0.39 * s, z, 1.1 + 1.01 * s, 0.46 * s * c.r, 0.39 * s * c.g, 0.41 * s * c.b);
    for (let j = 0; j < (large ? 9 : 4); j++) {
      const u = s * range(-0.38, 0.38),
        v = s * range(0.04, 0.185),
        h = s * range(0.077, 0.23);
      shard(
        x + a * u - b * v,
        y + 0.03 * s,
        z + b * u + a * v,
        0.31 * h,
        h,
        h * range(-0.45, 0.45),
        h * 0.21,
        palette,
      );
    }
  }
  // Fire opal on the main route. The cooler seam leads up to Toxic,
  // while citrine builds into a crown above the Fire Stone chamber.
  for (const [x, y, z, s, p, q] of [
    [24.52, 0.02, 34.2, 0.87, fire, 1.57],
    [27.47, 0.13, 33.42, 0.63, gold, 1.57],
    [24.54, 0.12, 29.97, 0.78, gold, 1.54],
    [27.67, 0.23, 30.12, 0.97, rose, 1.6],
    [27.48, 0.09, 26.41, 0.78, fire, 1.44],
    [23.56, 0, 24.09, 0.59, rose, 1.64],
    [26.34, 0, 19.55, 0.76, gold],
    [22.4, 0.063, 19.56, 0.74, fire],
    [17.53, 0.03, 17.08, 1.12, rose, 1.58],
    [20.48, 0.08, 13.67, 0.87, fire, 1.66],
    [17.48, 0.12, 11.63, 0.62, gold, 1.62],
    [20.63, 0.24, 9.16, 0.96, gold, 1.6],
    [17.28, 0.27, 6.78, 1.17, mint, 1.53],
    [21.66, 0.16, 1.56, 0.91, fire],
    [24.62, 0.03, 1.57, 0.55, gold],
    [27.49, 0, 3.75, 0.47, fire, 1.6],
    [15.6, 0.03, 14.55, 0.59, fire],
    [13.97, 0.09, 14.54, 0.45, rose],
    [9.54, 0.03, 15.26, 0.66, mint, 1.56],
    [9.01, 0.065, 10.57, 0.74, mint],
    [6.46, 0.095, 9.15, 0.55, gold, 1.63],
    [5.54, 0.02, 5.45, 0.51, mint, 1.54],
    [7.44, 0.13, 1.49, 1.04, mint],
    [8.82, 0.05, 1.55, 0.6, mint],
    [10.54, 0.11, 3.54, 0.57, mint, 1.58],
    [2.49, 0.04, 10.18, 0.53, mint, 1.57],
    [2.51, 0.03, 15.21, 0.69, rose, 1.64],
    [3.64, 0.2, 17.79, 0.64, gold, 1.57],
    [2.29, 0.1, 20.51, 0.56, rose],
    [5.99, 0.15, 21.56, 0.58, fire],
    [7.61, 0.11, 23.5, 0.56, gold, 1.6],
    [4.5, 0.03, 26.09, 0.48, gold, 1.59],
    [7.66, 0.01, 27.54, 0.77, fire],
    [8.52, 0.02, 29.3, 0.77, fire, 1.51],
    [4.78, 0.13, 30.53, 0.92, gold],
    [4.08, 0.02, 31.51, 0.62, fire],
    [9.27, 0.02, 30.56, 0.67, gold],
    [10.61, 0.19, 33.16, 1.04, gold, 1.64],
    [3.52, 0.04, 33.41, 0.49, rose, 1.59],
    [8.04, 1.31, 26.97, 1.86, gold],
    [7.18, 1.45, 27.17, 1.08, fire],
    [23.46, 1.57, 32.56, 1.63, fire, 0.46],
    [29.17, 0.63, 26.16, 1.22, gold, 1.26],
    [14.97, 1.67, 13.85, 1.56, mint, 0.06],
    [8.62, 2.06, 1.18, 1.41, mint, 0.31],
  ])
    bloom(x, y, z, s, p, q);

  // Route 112 sun reaches just far enough down each sill for a pocket
  // of new growth. Folded leaves, lime-green tips and flecks of dust.
  function fern(x, y, z, s) {
    const phase = angle();
    for (let i = 0; i < 13; i++) {
      const q = phase + 2.4 * i,
        a = cos(q),
        b = sin(q);
      const len = range(0.31, 0.68) * s,
        lift = s * range(0.29, 0.73),
        w = s * range(0.053, 0.106);
      const k = pos.length / 3,
        tint = pick([0x478541, 0x6fa935, 0x219474]);
      const tip = pick([0xffd843, 0xc7eb51, 0xf7fa95]);
      for (let j = 0; j <= 4; j++) {
        const t = j / 4,
          r = len * t ** 1.46;
        const Y = y + lift * t * (1.98 - 1.28 * t);
        const W = w * (0.097 + sin(t * PI) ** 0.72);
        const c = t < 0.5 ? mix(0x154540, tint, t * 2) : mix(tint, tip, 2 * t - 1);
        for (const f of [-1, 0, 1]) {
          const bend = W * f + 0.06 * s * t * t;
          pt(
            x + a * r - b * bend,
            Y + W * (f === 0 ? 0.39 : 0),
            z + b * r + a * bend,
            c,
            f === 0 ? 1.3 : 0.77 + 0.19 * f,
          );
        }
        if (j)
          for (let l = 0; l < 2; l++) {
            const u = k + j * 3 + l;
            quad(u - 3, u - 2, u + 1, u);
          }
      }
    }
  }
  for (const { x, z } of warps) {
    const north = z < height / 2;
    glow(x, 0.27, z + 0.88, 2.05, 0.55, 0.54, 0.22);
    // Treads begin beyond the movement plane. One inlaid arrow points
    // south: these are south-arrow warps, even in the northern gallery.
    for (let j = 0; j < 7; j++) {
      const y = 0.012 - 0.043 * j,
        v = z + 0.34 + 0.308 * j;
      const w = 0.54 + j * 0.009;
      const c = mix(0xb0734c, 0xfff9ae, j / 4);
      const row = pos.length / 3;
      for (const [r, dy, lit] of [
        [-0.08, -0.06, 0.42],
        [0, -0.014, 0.69],
        [0.038, 0, 1.23],
        [0.246, 0, 1.08],
        [0.32, -0.012, 0.89],
        [0.34, -0.1, 0.46],
      ]) {
        for (const t of [-1, -0.74, -0.18, 0.52, 1]) {
          const f = 1 + 0.78 * smooth(j, 1, 5);
          pt(x + w * t, y + dy, v + r + 0.046 * cos(4 * t + j * 0.8), c, lit * f * (1 - 0.38 * abs(t)));
        }
      }
      for (let i = 1; i < 6; i++)
        for (let l = 1; l < 5; l++) {
          const k = row + 5 * i + l;
          quad(k - 6, k - 1, k, k - 5);
        }
    }
    for (const [h, w, d, c, k] of [
      [0.014, 0.397, 0.07, 0x763536, 0.68],
      [0.018, 0.345, 0.041, 0xffdd72, 1.62],
    ]) {
      for (const f of [-1, 1]) {
        const i = pt(x, h, z + 0.269 - d, c, k);
        pt(x, h, z + 0.269 + d, c, k);
        pt(x + f * w, h, z + 0.063 + d, c, k);
        pt(x + f * w, h, z + 0.063 - d, c, k);
        if (f > 0) quad(i, i + 1, i + 2, i + 3);
        else quad(i, i + 3, i + 2, i + 1);
      }
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const u = x + side * range(0.82, 1.13),
          v = z + 0.84 + 0.28 * j;
        const r = range(0.23, 0.37);
        rock(u, -0.34, v, r, 0.65 + 0.21 * j, r * 1.26, angle(), plum, pick(rust), j % 2 === 1);
      }
      const a = x + side * 0.744;
      fern(a, 0.193, z + 0.694, 0.57);
      fern(x + side * 0.84, 0.31, z + 1.24, 0.94);
      fern(x + side * 1.21, 0.21, z + 0.98, 0.77);
      bloom(x + side * 1.23, 0.12, z + 0.66, 0.37, north ? mint : gold, 0.12);
      for (let j = 0; j < 22; j++) {
        const u = x + side * range(0.39, 0.94),
          v = z + range(-0.29, 1.64);
        ember(u, range(0.14, 1.46), v, range(0.008, 0.019));
      }
    }
  }

  // Two tall outcrops standing in the stream have basalt roots all
  // the way down to the bed, well below the glowing surface.
  rock(23.46, -0.63, 32.56, 0.63, 2.38, 0.61, 0.46, ink, brick, true);
  rock(29.17, -0.6, 26.16, 0.62, 1.34, 0.53, 1.26, plum, brick, true);

  // The top skin of the path: scuffed pairs of grooves in the push
  // lanes, and fine crescents of ash stranded around flakes of clinker.
  // No footprints, shadows or meshes tied to an event's initial position.
  const surface = ix.length;
  function streak(x, z, q, len, r, c, bend) {
    const a = cos(q),
      b = sin(q),
      start = pos.length / 3;
    for (let i = 0; i <= 5; i++) {
      const t = i / 5,
        dx = (t - 0.5) * len;
      const w = 0.13 + sin(t * PI),
        wash = 0.92 + 0.08 * cos(t * 5);
      for (const f of [-1, 0, 1]) {
        const v = bend * t * (1 - t) + r * w * f;
        pt(
          x + a * dx - b * v,
          0.004 + 0.002 * (f === 0),
          z + b * dx + a * v,
          c,
          wash * (f === 1 ? 1.26 : 0.91),
        );
      }
      if (i)
        for (let j = 0; j < 2; j++) {
          const k = start + i * 3 + j;
          quad(k - 3, k - 2, k + 1, k);
        }
    }
  }
  for (const [x, z, q, length] of [
    [14.8, 15, 0, 3.7],
    [10.8, 15, 0, 1.38],
    [7.24, 11, 0.025, 2.84],
    [3, 12.81, 1.57, 2.21],
    [5.94, 23.39, 1.54, 1.23],
    [5, 24.53, 1.6, 1.21],
  ]) {
    for (const sign of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const t = (j - 1) * length * 0.31,
          v = sign * range(0.181, 0.244);
        const u = x + t * cos(q) - v * sin(q),
          w = z + t * sin(q) + v * cos(q);
        const c = ash(u, w).multiplyScalar(range(0.71, 0.89));
        streak(u, w, q, length * range(0.18, 0.31), range(0.012, 0.023), c, range(-0.041, 0.058));
      }
  }
  for (let i = 0; i < 1400; i++) {
    const x = range(1, 28),
      z = range(1.5, 36.4);
    if (!walk(x, z) || edge(x, z) < 0.18 || abs(wear(x, z)) > 0.55) continue;
    const q = 0.26 * sin(z * 1.4) - 0.38,
      s = range(0.078, 0.164);
    const c = ash(x, z);
    const shade = mix(c, plum, range(0.17, 0.42)),
      lit = mix(c, shell, range(0.16, 0.46));
    flake(x, 0.004, z, s, s * 0.56, q, shade);
    flake(x + 0.014, 0.008, z - 0.016, s * 0.93, s * 0.47, q, lit);
    flake(x + s, 0.005, z + 0.04, 0.042, 0.029, q, c);
    if (random() < 0.41)
      streak(x, z + s * 0.84, q, range(0.31, 0.83), range(0.009, 0.024), c, range(-0.44, -0.16));
  }

  // Bin small lights so a vertex sees just its own ravine and neighbours.
  const lamps = new Map();
  for (const l of light) {
    const { x, z, r } = l;
    for (let j = floor((z - r) / 3); j <= floor((z + r) / 3); j++)
      for (let i = floor((x - r) / 3); i <= floor((x + r) / 3); i++) {
        const k = i + 64 * j;
        if (!lamps.has(k)) lamps.set(k, []);
        lamps.get(k).push(l);
      }
  }
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i],
      y = pos[i + 1],
      z = pos[i + 2];
    const local = lamps.get(floor(x / 3) + 64 * floor(z / 3));
    if (!local) continue;
    for (const l of local) {
      const d2 = sq(l.x - x) + sq(l.z - z) + sq(l.y - y);
      if (d2 >= l.r * l.r) continue;
      const t = sq(1 - d2 / (l.r * l.r)) / (1 + 1.7 * d2);
      rgb[i] += t * l.red;
      rgb[i + 1] += t * l.green;
      rgb[i + 2] += t * l.blue;
    }
    for (let a = 0; a < 3; a++) rgb[i + a] = min(2.5, rgb[i + a]);
  }

  // The pack stores linear colour (including the hot highlights), with
  // one normal per vertex. Partition after smoothing, never across a seam.
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setIndex(ix);
  geometry.computeVertexNormals();
  const normals = geometry.attributes.normal.array;
  const chunks = new Map();
  for (let k = 0; k < ix.length; k += 3) {
    const a = 3 * ix[k],
      b = 3 * ix[k + 1],
      c = 3 * ix[k + 2];
    const x = floor((pos[a] + pos[b] + pos[c] + 1.5) / 15);
    const z = floor((pos[a + 2] + pos[b + 2] + pos[c + 2] + 1.5) / 15);
    const kind = k < floorEnd || k >= surface ? 6 : 0;
    const key = x + 64 * z + 4096 * kind;
    if (!chunks.has(key))
      chunks.set(key, { kind, points: [], colors: [], n: [], indices: [], ids: new Map() });
    const cell = chunks.get(key);
    for (const i of [a, b, c]) {
      if (!cell.ids.has(i)) {
        cell.ids.set(i, cell.points.length / 3);
        cell.points.push(pos[i], pos[i + 1], pos[i + 2]);
        cell.colors.push(rgb[i], rgb[i + 1], rgb[i + 2]);
        cell.n.push(normals[i], normals[i + 1], normals[i + 2]);
      }
      cell.indices.push(cell.ids.get(i));
    }
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { kind, points, colors, n, indices } of chunks.values()) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
    g.setIndex(indices);
    const mesh = new T.Mesh(g, material);
    mesh.name = kind === 6 ? "Fiery Path · pale ash" : "Fiery Path · lava tubes";
    mesh.userData.fieldMaterial = kind;
    mesh.castShadow = kind === 0;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
