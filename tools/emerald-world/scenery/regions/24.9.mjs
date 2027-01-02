// Granite Cave • the two geodes
export const name = "Granite Cave B2F";
export const indoor = true;
// Keep these ROM events visible to the artist drawing the broken stone beds.
// PropCatalog still draws and removes each live rock using its zero alias.
export const smashBeds = true;
// Repel and Rare Candy are live props. The seven Rock Smash templates aren't people.
export const actors = { 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };

export default function granite({ T, root, map, random }) {
  const { sin, cos, PI, floor, round, min, max, abs, exp, hypot } = Math;
  const { width, height, solid, tile } = map;
  const tau = PI * 2,
    smooth = T.MathUtils.smoothstep;
  const between = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const turn = () => tau * random();

  // Indexed patches stay together when the compiler bins meshes for frustum culling.
  const patches = new Map(),
    colors = new Map();
  let pos, rgb, ix;
  function patch(x, z, kind = 0) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), kind].join();
    if (!patches.has(key)) patches.set(key, { pos: [], rgb: [], ix: [], kind });
    const batch = patches.get(key);
    pos = batch.pos;
    rgb = batch.rgb;
    ix = batch.ix;
  }
  function color(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), t);
  function pt(x, y, z, c, light = 1) {
    const p = color(c);
    rgb.push(p.r * light, p.g * light, p.b * light);
    return pos.push(x, y, z) / 3 - 1;
  }
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      ix.push(a + i, b + i, b + j, a + i, b + j, a + j);
    }
  }
  function cap(a, b, n) {
    for (let i = 0; i < n; i++) ix.push(a + i, b, a + ((i + 1) % n));
  }

  // Separate free-standing obstacles from the rim, including the L-shaped
  // one-way ledge west of the upper shelf. Some 209s are *walkable*.
  const loose = new Set([0x202, 0x203, 0x21f, 0x227, 0x250, 0x262, 0x23a, 0x242, 0x252]);
  const wall = (x, z) =>
    x < 0 || x >= width || z < 0 || z >= height || (solid(x, z) && !loose.has(tile(x, z)));
  const open = (x, z) => !wall(round(x), round(z));
  // Measure to the nearest edge of the opposite tile type. Also use the
  // north edge to lower foreground rocks where a route doubles back.
  function clearance(x, z, inside) {
    let d2 = 4;
    for (let v = round(z) - 2; v <= round(z) + 2; v++) {
      for (let u = round(x) - 2; u <= round(x) + 2; u++) {
        if (wall(u, v) !== inside) {
          const a = max(0, abs(u - x) - 0.5),
            b = max(0, abs(v - z) - 0.5);
          d2 = min(d2, a * a + b * b);
        }
      }
    }
    return Math.sqrt(d2);
  }
  function ceiling(x, z) {
    let h = 3.7;
    for (let v = floor(z); v >= z - 3; v--) {
      for (let u = round(x) - 1; u <= round(x) + 1; u++) {
        if (abs(x - u) < 0.73 && !wall(u, v))
          h = min(h, 0.17 + 1.1 * max(0, z - v - 0.39) + max(0, abs(x - u) - 0.45));
      }
    }
    return h;
  }

  // Rust-coloured dust along the route between the two eastern ladders.
  // The three upper galleries are separate from the lower route.
  const tracks = [];
  function trail(r, points) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        dx = points[i][0] - x,
        dz = points[i][1] - z;
      tracks.push({ x, z, r, dx, dz, k: 1 / (dx * dx + dz * dz) });
    }
  }
  trail(0.93, [
    [28, 21],
    [27.1, 19.3],
    [27, 17.5],
    [23, 17.69],
    [16, 18.24],
    [12.9, 18.71],
    [8.88, 19.2],
    [7.21, 20.91],
    [4, 20.38],
    [4, 17.33],
    [5.95, 15.79],
    [9.3, 14.21],
    [13, 14.86],
    [18.78, 14.35],
    [21.5, 13.28],
    [26, 13.26],
    [29, 13],
  ]);
  trail(0.57, [
    [15, 14.6],
    [15, 12],
  ]);
  trail(0.69, [
    [7.9, 15],
    [8.7, 12.84],
    [11, 12.1],
  ]);
  trail(0.67, [
    [8, 5],
    [5.4, 4.82],
    [3, 3.6],
  ]);
  trail(0.79, [
    [12, 3],
    [15.93, 2.5],
    [20.4, 3.6],
    [22.88, 5],
  ]);
  trail(0.66, [
    [29, 2],
    [29.47, 4.54],
    [29, 5.82],
  ]);
  function wear(x, z) {
    let d = 3;
    for (const line of tracks) {
      const u = x - line.x,
        v = z - line.z;
      const t = max(0, min(1, (u * line.dx + v * line.dz) * line.k));
      d = min(d, ((u - t * line.dx) ** 2 + (v - t * line.dz) ** 2) / line.r ** 2);
    }
    return 1 - smooth(d, 0.07, 1.98);
  }
  const jade = [0x183760, 0x128f9c, 0x41fbd0, 0xe1fff1];
  const lilac = [0x3b2966, 0x705edd, 0xe290ff, 0xffedf9];
  const honey = [0x792b46, 0xe66a31, 0xffc342, 0xfff8bf];
  const ice = [0x17386a, 0x257cdd, 0x6deaff, 0xecffff];
  // Mineral seams pick out corners, away from the two item balls.
  const seams = [
    [-0.04, 3.27, 1.26, jade],
    [3.87, -0.03, 1.17, ice],
    [8.56, 2.03, 0.56, lilac],
    [13.43, -0.06, 1.38, honey],
    [19.6, -0.18, 1.78, jade],
    [26.07, 4.2, 1.22, ice],
    [30.22, -0.08, 1.45, lilac],
    [31.02, 5.36, 0.94, jade],
    [6.21, 7.2, 0.52, jade],
    [4.02, 12.71, 1.54, honey],
    [8.65, 10.83, 1.4, ice],
    [11.74, 10.15, 0.93, jade],
    [18.67, 10.14, 1.3, jade],
    [23.43, 10.96, 1.31, lilac],
    [27.52, 10.92, 1.58, jade],
    [1.02, 17.31, 1.3, jade],
    [7.08, 18.33, 0.53, ice],
    [13.05, 16.1, 0.49, honey],
    [19.37, 16.15, 0.48, lilac],
    [24.89, 15.13, 0.5, jade],
    [29.19, 17.89, 1.37, ice],
    [29.34, 21.91, 1.18, honey],
    [15.12, 21.8, 0.83, jade],
    [9, 23.32, 0.68, honey],
  ];
  const lamps = [...map.warps.map(({ x, z }) => [x + 0.35, z - 0.19, 1.34, honey]), ...seams];
  function sandstone(x, z) {
    const inRock = !open(x, z);
    const d = clearance(x, z, inRock);
    if (inRock) return mix(0x442537, 0x141327, smooth(d, 0, 1.27));
    const vein = sin(1.6 * x + z * 0.8) + 0.46 * cos(3 * z - x * 2) + 0.22 * sin(z * 6 + x * 3);
    const fleck = cos(7 * x - 3 * z + vein) * sin(z * 7.3 + vein);
    const w = wear(x + 0.13 * fleck, z + 0.18 * vein);
    const low = z > 16 && tile(round(x), round(z)) === 0x201;
    const c = mix(low ? 0x976056 : 0xb87456, low ? 0xe49960 : 0xf1ac70, 0.13 + 0.69 * w + 0.073 * vein);
    // Carry a narrower ribbon of pale grit through the bends.
    c.lerp(color(0xffce8a), 0.34 * w * w * (0.85 + 0.15 * vein));
    c.lerp(color(0x553545), 1 - smooth(d + 0.083 * fleck, -0.18, 1.16));
    c.multiplyScalar(between(0.89, 1.1) + 0.049 * vein + 0.085 * fleck);
    for (const [u, v, r, scheme] of lamps) {
      const rr = ((u - x) ** 2 + (v - z) ** 2) / (r * r);
      if (rr < 3)
        c.add(
          color(scheme[2])
            .clone()
            .multiplyScalar(0.48 * exp(-2.25 * rr)),
        );
    }
    return c;
  }
  // Share jittered positions and pigments across patch boundaries.
  const samples = new Map(),
    density = 4;
  for (let z = -1; z < height; z += 5)
    for (let x = -1; x < width; x += 5) {
      patch(x + 2, z + 2, 1);
      const cols = density * min(5, width - x),
        rows = density * min(5, height - z);
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++) {
          const key = (z * density + j) * 512 + x * density + i;
          let p = samples.get(key);
          if (!p) {
            const u = x + i / density + between(-0.061, 0.061),
              v = z + j / density + between(-0.061, 0.061);
            p = [u, 0, v, sandstone(u, v)];
            if (i === cols || j === rows) samples.set(key, p);
          }
          const b = pt(...p),
            a = b - cols - 1;
          if (i && j) ix.push(a - 1, b - 1, a, a, b - 1, b);
        }
    }

  // Split granite. A continuous fracture runs partway around the tilted
  // face. The bevels share normals but the break catches a narrow light.
  const shale = [0x784753, 0x935648, 0x83404a, 0x865856, 0x694658];
  const crown = [0xbd7355, 0xd68e63, 0xb36c5e, 0xd18260, 0xac6558];
  const facets = [];
  function slab(x, y, z, w, h, d, base, top, q = 0, bank = false) {
    const rim = bank === "rim";
    const n = rim ? 9 : h < 0.25 ? 6 : 8,
      a = cos(q),
      b = sin(q),
      phase = turn();
    const sx = between(-0.12, 0.12),
      sz = between(-0.09, 0.09);
    const tilt = between(-0.16, 0.16),
      split = between(0.35, 0.62);
    if (bank) h = min(h, ceiling(x, z));
    const layers =
      rim && h > 0.58
        ? [
            [1, -0.17, base, 0.29],
            [0.97, 0.24, base, 0.81],
            [0.83, split, base, 0.49],
            [0.91, split + 0.054, base, 1.18],
            [0.89, 0.77, base, 1.08],
            [0.81, 0.92, top, 0.91],
            [0.68, 0.97, top, 1.03],
          ]
        : h < 0.25
          ? [
              [1, -0.16, base, 0.46],
              [0.81, 0.71, base, 1.05],
              [0.59, 0.91, top, 0.94],
            ]
          : [
              [0.96, -0.18, base, 0.47],
              [1, 0.36, base, 0.78],
              [0.81, 0.77, base, 1.12],
              [0.55, 0.94, top, 1],
            ];
    const slices = [];
    for (let i = 0; i < n; i++) {
      const theta = (tau * i) / n + phase + between(-0.12, 0.12);
      const r = between(0.91, 1.1) + 0.079 * cos(theta * 3 - phase);
      const u = cos(theta) * r,
        v = sin(theta) * r;
      const dx = w * u * a - d * v * b,
        dz = w * u * b + d * v * a;
      let reach = 1;
      if (bank && (open(x + dx, z + dz) || open(x + 0.76 * dx, z + 0.76 * dz))) {
        // Clip the whole rib to the bank before lofting the stone. This
        // preserves the shape of the strata around tight convex turns.
        if (open(x + 0.76 * dx, z + 0.76 * dz)) reach = 0.76;
        while (reach > 0.16 && open(x + reach * dx, z + reach * dz)) reach -= 0.05;
      }
      const limit = bank ? min(1, ceiling(x + 0.73 * reach * dx, z + 0.73 * reach * dz) / h) : 1;
      slices.push([
        u * reach,
        v * reach,
        tilt * u + v * 0.084 + between(-0.07, 0.07),
        between(0.64, 1.17),
        limit,
      ]);
    }
    function sample(u, v, t, c, k) {
      const dx = w * (u + sx * t),
        dz = d * (v + sz * t);
      return pt(x + dx * a - dz * b, y + h * t, z + dz * a + dx * b, c, k);
    }
    let last;
    for (const [r, t, c, k] of layers) {
      const row = pos.length / 3;
      for (const [u, v, dy, l, limit] of slices) {
        const quartz = bank && t === split + 0.054 && l > 0.98;
        sample(u * r, v * r, (t + dy * r * (t + 0.3)) * limit, quartz ? top : c, k * l);
      }
      if (last !== undefined) join(last, row, n);
      last = row;
    }
    const peak = sample(0, 0, 1, top, 1.08);
    cap(last, peak, n);
    if (bank && h > 0.41) facets.push({ pos, last, peak, n, rim });
  }

  // In the deep seams, silhouette a gallery of darker, higher teeth. Two
  // large cavities in the inaccessible rock are reserved for the geodes.
  const bowls = [
    [14.8, 7.71, 2.77, 1.77, jade],
    [21.61, 22.53, 2.5, 1.86, honey],
  ];
  for (let z = -2.8; z < height + 2; z += 1.17) {
    for (let x = -2.8; x < width + 2; x += between(1.04, 1.89)) {
      const u = x + between(-0.4, 0.4),
        v = z + between(-0.41, 0.41);
      if (
        open(u, v) ||
        clearance(u, v, true) < 1.06 ||
        bowls.some(([cx, cz, w, d]) => hypot((u - cx) / w, (v - cz) / d) < 1.18)
      )
        continue;
      patch(u, v);
      const far = smooth(max(-u, -v, u - width + 1, v - height + 1), -0.8, 2.2);
      const h = between(0.71, 2.2) * (1 - 0.68 * far);
      slab(
        u,
        0,
        v,
        between(1, 1.62),
        min(ceiling(u, v), h),
        between(0.75, 1.32),
        0x33233d,
        mix(pick([0x64405a, 0x804756, 0x594562]), 0x211b36, far),
        turn(),
        "back",
      );
    }
  }

  // Walk each contiguous exposure as one run, with broad interlocking
  // buttresses, low benches, and a finer fan of talus at their feet.
  const faces = [];
  for (const [a, b] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ]) {
    const lip = (x, z) => !wall(x, z) && wall(x + a, z + b);
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        if (!lip(x, z) || lip(x - b, z + a)) continue;
        let len = 1;
        while (lip(x + b * len, z - a * len)) len++;
        const along = (t, r) => [x + b * (t - 0.5) + a * r, z - a * (t - 0.5) + b * r];
        const q = Math.atan2(-a, b);
        for (let k = 0; k < len;) {
          const step = min(len - k, between(0.61, 1.73)),
            w = step * 0.65 + 0.19;
          const [u, v] = along(k + 0.5 * step, between(1.03, 1.21));
          const scale = b === 1 ? 0.51 : a ? 0.94 : 1.37;
          const h = scale * (1.17 + 0.22 * cos(u * 1.19 + v * 0.7) + between(-0.29, 0.33));
          const base = pick(shale),
            top = pick(crown);
          patch(u, v);
          slab(u, 0, v, w, h, between(0.62, 0.84), base, top, q + between(-0.11, 0.11), "rim");
          if (step > 0.8 || random() < 0.44) {
            const [p, r] = along(k + step * 0.19, between(0.72, 0.91));
            slab(p, 0, r, 0.59 * w, h * between(0.29, 0.79), 0.435, pick(shale), pick(crown), q, "rim");
          }
          k += step;
        }
        for (let t = 0.13; t < len; t += between(0.23, 0.54)) {
          const [u, v] = along(t, between(0.51, 0.65));
          const r = 0.063 + 0.255 * random() ** 2;
          patch(u, v);
          slab(
            u,
            -0.01,
            v,
            min(0.284, r * 1.33),
            r * between(0.54, 1.27),
            min(0.229, r),
            pick(shale),
            pick(crown),
            q,
          );
          if (random() < 0.19 && !solid(round(u - 0.46 * a), round(v - 0.46 * b))) faces.push([u, v, a, b]);
        }
      }
  }

  // Waterworn flakes, mica in the dust, and the diagonal scuff of the
  // lower, darker floor. A shallow pitched face leaves a hairline shadow.
  function chip(x, z, w, d, h, c, q) {
    const a = cos(q),
      b = sin(q),
      n = 5,
      r = turn(),
      k = pos.length / 3;
    for (let i = 0; i < n; i++) {
      const u = w * cos(r + (i * tau) / n) * between(0.77, 1.25),
        v = d * sin(r + (i * tau) / n);
      pt(x + a * u - b * v, 0.003, z + b * u + a * v, c, between(0.39, 0.74));
    }
    cap(k, pt(x + 0.21 * w * a, h, z + 0.21 * w * b, c, 1.27), n);
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (solid(x, z)) continue;
      patch(x, z);
      const low = tile(x, z) === 0x201;
      for (let j = 0; j < 5; j++) {
        const u = x + random() - 0.5,
          v = z + random() - 0.5;
        const side = clearance(u, v, false);
        const angle = between(-0.93, -0.27),
          s = random();
        const size = (0.057 + 0.128 * s * s) * (1 - 0.56 * wear(u, v));
        if (side < 0.47 || random() < 0.31) {
          for (let k = 0; k < 3; k++) {
            const r = size / (1 + 0.72 * k);
            chip(
              u + between(-0.21, 0.21),
              v + between(-0.13, 0.13),
              r,
              r * between(0.32, 0.78),
              0.008 + 0.12 * r,
              side < 0.3
                ? pick([0x73414a, 0xba7454, 0x985151])
                : pick([0xd68e5e, 0xfebc75, 0xffd18e, 0x995657]),
              angle,
            );
          }
        } else if (low || random() < 0.47) {
          chip(u, v, size * 1.4, 0.024, 0.009, low ? 0x8e5050 : 0xeead71, angle);
          chip(u + 0.036, v + 0.045, size, 0.016, 0.007, 0xfbc181, angle);
        }
      }
    }

  // Each prism is split at its six arrises so that the planes light
  // independently. A slant through the interior reflects the coloured foot
  // into the pale tip. Only the largest points catch a star of white light.
  function glint(x, y, z, r) {
    const k = pt(x, y, z, 0xffffff, 2.5);
    for (let i = 0; i < 8; i++) {
      const q = 0.12 - (i * PI) / 4,
        l = i % 2 ? 0.16 : i % 4 ? 1.27 : 0.83;
      pt(x + r * l * cos(q), y + 0.67 * r * l * sin(q), z - 0.74 * r * l * sin(q), 0xfffadb, 2.35);
    }
    cap(k + 1, k, 8);
  }
  function prism(x, y, z, h, r, dx, dz, scheme, shine = false) {
    const [foot, stem, gem, tip] = scheme,
      n = 6,
      phase = turn();
    const along = (i, t, w, c, k) => {
      const a = phase + (i * tau) / n;
      return pt(x + t * dx + w * r * cos(a), y + t * h, z + t * dz + w * r * sin(a), c, k);
    };
    const ridge = (i) => 0.74 + 0.066 * sin(phase + (i * tau) / n);
    for (let i = 0; i < n; i++) {
      const j = i + 1,
        k = pos.length / 3,
        glow = [1.26, 0.59, 1.04, 0.79, 0.51, 1.11][i];
      // A buried colour break shows through the tallest points.
      const zoned = shine && h > 1.5;
      for (const v of [i, j]) {
        along(v, 0, 0.74, foot, 0.73);
        if (zoned) {
          const t = 0.48 + 0.09 * cos(phase + (v * tau) / 3);
          along(v, 0.26, 0.97, stem, glow * 0.76);
          along(v, t, 1, gem, glow);
          along(v, t + 0.025, 1, tip, glow * 1.24);
          along(v, t + 0.058, 1, stem, glow * 0.87);
        } else {
          along(v, 0.34 + 0.14 * cos(phase + (v * tau) / n), 1, i % 2 ? stem : gem, glow * 0.87);
        }
        along(v, ridge(v), 0.94, gem, glow * 1.43);
      }
      const rows = zoned ? 6 : 3;
      for (let a = k; a < k + rows - 1; a++) {
        const b = a + rows;
        ix.push(a, a + 1, b + 1, a, b + 1, b);
      }
      const a = along(i, ridge(i), 0.94, i % 3 ? gem : tip, glow * 1.62);
      along(i, 1, 0, tip, 2.17);
      along(j, ridge(j), 0.94, tip, glow * 1.29);
      ix.push(a, a + 1, a + 2);
    }
    if (shine)
      glint(x + 0.96 * dx + 0.023, y + h * 0.97 + 0.025, z + 0.96 * dz + 0.048, min(0.14, 0.113 * h));
  }
  function spray(x, y, z, size, scheme) {
    patch(x, z);
    const s = size,
      lean = between(-0.21, 0.21);
    const base = y > 0.2 ? 0 : y - 0.21 * s;
    slab(
      x,
      base,
      z,
      0.46 * s,
      y - base + 0.22 * s,
      0.346 * s,
      mix(0x633853, scheme[0], 0.45),
      scheme[1],
      -0.27,
    );
    prism(x, y + 0.09 * s, z, s, s * 0.169, lean * s, -0.04 * s, scheme, true);
    for (const side of [-1, 1]) {
      const l = between(0.45, 0.82);
      prism(
        x + 0.16 * side * s,
        y + 0.06 * s,
        z + 0.033 * s,
        l * s,
        0.141 * s,
        0.31 * side * s,
        0.04 * s,
        scheme,
      );
    }
    for (let i = 0; i < 5; i++) {
      const q = i * 0.71,
        w = s * between(0.22, 0.38);
      prism(
        x + w * cos(q),
        y + 0.075 * s,
        z + w * sin(q) * 0.67,
        s * between(0.22, 0.44),
        s * 0.073,
        s * 0.179 * cos(q),
        0.16 * s * sin(q),
        scheme,
      );
    }
  }

  // Eroded cavities north of the Everstone shelf and below the long traverse.
  // Concentric agate seams descend into the dark, with fans of druzy crystals
  // growing inwards from the exposed layer. Lower the near lip to see inside.
  for (const [cx, cz, w, d, scheme] of bowls) {
    patch(cx, cz);
    const [dark, mid, bright, pale] = scheme,
      phase = turn(),
      n = 56;
    const folding = (q) => sin(3 * q + phase) + 0.48 * cos(7 * q - phase);
    const point = (q, r, h) => {
      const wave = sin(q * 5 + phase) + 0.45 * cos(q * 11) + 0.31 * cos(23 * q - phase);
      const fold = folding(q);
      const l = r * (1 + 0.062 * wave + 0.045 * max(0, 0.81 - r) * fold);
      return [cx + w * l * cos(q), h * (1 + 0.074 * wave - 0.27 * sin(q)), cz + d * l * sin(q)];
    };
    const rind = scheme === jade ? 0x394d82 : 0x923352;
    const milk = scheme === jade ? 0x93e9cd : 0xffd590;
    const courses = [
      [1.12, 0.03, 0x352137],
      [1.01, 0.89, 0x754751],
      [0.96, 1.16, 0xc47861],
      [0.875, 1.23, 0xe49973],
      [0.838, 1.19, 0xffcb86],
      [0.81, 1.15, dark],
      [0.786, 1.14, rind],
      [0.76, 1.13, milk],
      [0.746, 1.12, mid],
      [0.726, 1.08, dark],
      [0.69, 1.02, mid],
      [0.667, 0.98, pale],
      [0.655, 0.95, rind],
      [0.63, 0.81, dark],
      [0.608, 0.73, bright],
      [0.56, 0.53, mid],
      [0.535, 0.24, dark],
      [0.43, 0.09, rind],
      [0.26, 0.043, dark],
    ];
    let last;
    for (const [r, y, c] of courses) {
      const row = pos.length / 3;
      for (let i = 0; i < n; i++) {
        const q = (i * tau) / n;
        const fold = folding(q);
        const dip = r >= 0.81 ? 0 : 0.072 * fold * sin((PI * y) / 1.25);
        pt(...point(q, r, y + dip), c, 0.85 + 0.27 * cos(5 * q + phase) + 0.14 * fold);
      }
      if (last !== undefined) join(last, row, n);
      last = row;
    }
    cap(last, pt(cx, 0.04, cz, 0x171730), n);
    for (let j = 0; j < 28; j++) {
      const q = (tau * j) / 28;
      const [x, y, z] = point(q, 0.98, 0.48);
      slab(x, 0, z, between(0.34, 0.63), y * between(2.1, 3.17), 0.38, 0x57324b, pick(crown), q + PI / 2);
      // Leave long exposures of the cut face between inclined crystal fans.
      const angle = q + 0.065 * sin(j * 2.4 + phase);
      const fan = 0.5 + 0.5 * cos(5 * angle + phase);
      const [a, b, c] = point(angle, 0.63, 0.58);
      const s = between(0.32, 0.81) * (0.43 + 1.16 * fan);
      const lean = angle + 0.38 * sin(3 * angle);
      prism(a, b, c, s, s * 0.19, -s * 0.56 * cos(lean), -s * 0.48 * sin(lean), scheme);
    }
    spray(cx - 0.47, 0.03, cz - 0.24, 1.96, scheme);
    spray(cx + 0.85, 0.05, cz + 0.09, 1.27, scheme === jade ? ice : honey);
  }
  for (const [x, z, s, scheme] of seams) {
    // The seat is buried in the shoulder, so short points spill down its face.
    const h = min(1.24, ceiling(x, z) * 0.82, s * 0.74 + 0.32);
    spray(x, h, z, s, scheme);
  }

  // Turned timber and brass. The section plane follows the shaft, so the
  // short rungs, lashings, pins and the inclined stiles all meet squarely.
  function rod(start, end, profile, n = 8) {
    const origin = new T.Vector3(...start),
      axis = new T.Vector3(...end).sub(origin);
    const ref = abs(axis.z) > 0.95 * axis.length() ? new T.Vector3(0, 1, 0) : new T.Vector3(0, 0, 1);
    const side = ref.cross(axis).normalize();
    const across = side.clone().cross(axis).normalize();
    const foot = pt(...start, profile[0][2], 0.71);
    let last;
    for (const [t, r, c] of profile) {
      const k = pos.length / 3;
      for (let i = 0; i < n; i++) {
        const q = (tau * i) / n;
        const p = origin
          .clone()
          .addScaledVector(axis, t)
          .addScaledVector(side, r * cos(q))
          .addScaledVector(across, r * sin(q));
        pt(p.x, p.y, p.z, c, 0.94 + 0.13 * cos(q * 3));
      }
      if (last === undefined) {
        for (let i = 0; i < n; i++) ix.push(foot, k + i, k + ((i + 1) % n));
      } else join(last, k, n);
      last = k;
    }
    cap(last, pt(...end, profile.at(-1)[2], 1.2), n);
  }
  const bronze = 0x854031,
    gold = 0xffbc4f,
    wood = 0xaa5026,
    flax = 0xffdb84,
    pine = 0x18505b;
  for (const { x, z } of map.warps) {
    patch(x, z);
    // All five ladders ascend. The near half of each tile is a flush landing.
    slab(x, 0, z, 0.53, 0.024, 0.46, 0x814638, 0x4e2e37);
    slab(x, 0.017, z - 0.03, 0.41, 0.016, 0.34, 0x3d2837, 0x241a2b);
    const back = (y) => z - 0.328 - 0.011 * y;
    for (const s of [-1, 1]) {
      const u = x + s * 0.322;
      slab(u, 0, z - 0.19, 0.174, 0.12, 0.171, 0x82423b, 0xd28a50);
      rod(
        [u, 0.037, back(0.037)],
        [u, 1.211, back(1.211)],
        [
          [0, 0.075, bronze],
          [0.09, 0.08, pine],
          [0.107, 0.081, gold],
          [0.124, 0.057, wood],
          [0.79, 0.058, 0xeb9136],
          [0.815, 0.071, bronze],
          [0.833, 0.076, flax],
          [0.85, 0.076, gold],
          [0.873, 0.066, pine],
          [0.947, 0.071, pine],
          [0.958, 0.082, gold],
          [0.983, 0.077, gold],
          [1, 0.045, flax],
        ],
      );
    }
    for (let i = 0; i < 5; i++) {
      const y = 0.162 + i * 0.194,
        v = back(y) + 0.046;
      rod(
        [x - 0.377, y, v],
        [x + 0.377, y, v],
        [
          [0, 0.043, bronze],
          [0.124, 0.047, bronze],
          [0.16, 0.046, gold],
          [0.22, 0.047, flax],
          [0.8, 0.047, flax],
          [0.84, 0.046, gold],
          [0.877, 0.044, bronze],
          [1, 0.044, bronze],
        ],
      );
      for (const s of [-1, 1])
        rod(
          [x + s * 0.322, y, v + 0.016],
          [x + s * 0.322, y, v + 0.066],
          [
            [0, 0.029, pine],
            [1, 0.021, gold],
          ],
          6,
        );
    }
    // A miner's lamp hangs on the right post, beside the rungs.
    const u = x + 0.44,
      v = z - 0.314;
    rod(
      [x + 0.33, 1.106, v],
      [u, 1.106, v],
      [
        [0, 0.027, bronze],
        [1, 0.029, gold],
      ],
    );
    rod(
      [u, 0.624, v],
      [u, 1.141, v],
      [
        [0, 0.055, bronze],
        [0.067, 0.107, pine],
        [0.128, 0.117, gold],
        [0.175, 0.109, 0xff7d19],
        [0.38, 0.091, 0xfffa91],
        [0.574, 0.084, 0xffd43e],
        [0.59, 0.135, bronze],
        [0.641, 0.134, gold],
        [0.664, 0.141, pine],
        [0.791, 0.056, 0x368888],
        [0.819, 0.043, gold],
        [0.853, 0.034, bronze],
        [1, 0.024, gold],
      ],
    );
    for (const s of [-1, 1])
      rod(
        [u + s * 0.085, 0.692, v + 0.067],
        [u + s * 0.067, 0.948, v + 0.06],
        [
          [0, 0.012, bronze],
          [1, 0.012, bronze],
        ],
        5,
      );
  }

  // The two stair cuts in the scarp. Slightly rolled nosings with a dark
  // recess below, kept shallow so the player's soles meet both landings.
  function steps(x, z) {
    patch(x, z);
    for (let j = 0; j < 5; j++) {
      const k = pos.length / 3;
      for (let i = -4; i <= 4; i++) {
        const a = x + i * 0.133,
          b = z - 0.51 + j * 0.2 + between(-0.012, 0.012);
        const h = 0.041 + (4 - j) * 0.008 + between(-0.005, 0.005);
        const tint = between(0.78, 1.05);
        for (const [v, y, c] of [
          [0, 0, 0x663642],
          [0.061, h, 0xb26c47],
          [0.15, h, 0xf9bd74],
          [0.174, h - 0.006, 0xffd891],
          [0.194, 0.018, 0x97483b],
          [0.208, 0, 0x5b2c38],
        ])
          pt(a, y, b + v, c, tint);
        if (i > -4)
          for (let l = k + 6 * (i + 4); l < k + 6 * (i + 4) + 5; l++)
            ix.push(l - 6, l - 5, l, l - 5, l + 1, l);
      }
    }
    for (const side of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const v = z + j * 0.345 - 0.35;
        slab(x + side * 0.609, 0, v, 0.148, 0.33 - 0.061 * j, 0.28, 0x89464b, 0xfab377);
      }
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const id = tile(x, z);
      if (id === 0x204) steps(x, z);
      if (id === 0x202 || id === 0x203 || id === 0x21f) {
        patch(x, z);
        const tall = id === 0x21f;
        if (tall) slab(x, 0, z + 0.13, 0.45, 1.22, 0.672, 0x643b49, 0xd38c64, 0.17);
        slab(x - 0.084, 0, z + (tall ? 0.96 : 0.066), 0.455, tall ? 0.78 : 0.56, 0.457, 0x86484a, 0xcc7951);
        slab(x + 0.213, 0, z + (tall ? 0.63 : -0.137), 0.284, 0.408, 0.32, 0x643d43, 0xd58a61);
        slab(x + 0.265, 0, z + (tall ? 1.23 : 0.27), 0.197, 0.242, 0.193, 0x985054, 0xf19d5d);
      }
    }

  // The 23a / 242 / 252 corner has a gentle approach from the ladder at
  // (12,3), with one continuous exposed face to the west and south.
  patch(10, 4);
  let previous;
  function ledge(x, z, q) {
    const row = pos.length / 3,
      h = between(0.335, 0.44),
      wobble = between(-0.034, 0.034);
    const a = -cos(q),
      b = sin(q);
    const courses = [
      [0.45, -0.02, 0x512c3a],
      [0.35, 0.44, 0x9d5241],
      [0.281, 0.75, 0x69343c],
      [0.339, 0.83, 0xc9784c],
      [0.312, 1, 0xffca75],
      [0.165, 0.98, 0xe29052],
      [-0.11, 0.69, 0xc6734e],
      [-0.44, -0.03, 0x8e5249],
    ];
    for (const [r, t, c] of courses)
      pt(x + (r + wobble) * a, h * t, z + (r + wobble) * b, c, between(0.83, 1.1));
    if (previous !== undefined)
      for (let i = 0; i < courses.length - 1; i++) {
        const u = previous + i,
          v = row + i;
        ix.push(u, v, v + 1, u, v + 1, u + 1);
      }
    previous = row;
    if (random() < 0.58) {
      const s = between(0.081, 0.162);
      slab(x + a * 0.369, 0, z + b * 0.369, s, s * 1.34, s, 0x7b3e41, 0xea945d);
    }
  }
  for (let i = 0; i <= 15; i++) ledge(10, 2.4 + 0.14 * i, 0);
  for (let i = 1; i <= 7; i++) {
    const q = (i * PI) / 14;
    ledge(10.5 - 0.5 * cos(q), 4.5 + 0.5 * sin(q), q);
  }
  for (let i = 1; i <= 8; i++) ledge(10.5 + i * 0.14, 5, PI / 2);

  // Both background events are Everstones hidden in pale quartz, not signs.
  for (const { x, z } of map.signs) {
    patch(x, z);
    slab(x, 0, z, 0.498, 0.314, 0.444, 0x665167, 0xbca5a5);
    slab(x - 0.048, 0.097, z - 0.021, 0.389, 0.55, 0.338, 0x978297, 0xffedc2, 0.38);
    slab(x + 0.258, 0, z + 0.174, 0.238, 0.296, 0.212, 0x8b6f82, 0xf0d8bc);
    slab(x - 0.304, 0, z + 0.247, 0.141, 0.171, 0.137, 0x927691, 0xf3d8a9);
    prism(x - 0.214, 0.154, z + 0.163, 0.26, 0.09, -0.063, 0.056, [0x634e89, 0x9e86b8, 0xfdd6bd, 0xfff5d1]);
  }

  // Rock Smash (gfx 86) is temporary. Give the seven sites a broken,
  // ochre-stained bed with a split rim and walkable centre. No baked actor
  // or intact boulder remains in the way when its flag changes.
  for (const { x, z, gfx } of map.events) {
    if (gfx !== 86) continue;
    patch(x, z);
    slab(x, 0, z, 0.465, 0.028, 0.428, 0x733f3e, 0x482436);
    const q = between(0.48, 1.02);
    const cuts = [0, 1.57, 3.14, 4.71, tau].map((t) => q + t + 0.18 * sin(t + q));
    for (let i = 0; i < 4; i++) {
      const h = between(0.068, 0.104),
        k = pos.length / 3;
      const end = cuts[i + 1] - 0.077,
        start = cuts[i] + 0.083;
      for (const a of [start, between(start + 0.39, end - 0.39), end]) {
        const p = (t, r, y, c) => pt(x + r * cos(t), y, z + 0.92 * r * sin(t), c);
        const rib = between(0.84, 1.06);
        p(a, 0.041, 0.054, 0xfaa54d);
        p(a + 0.171, 0.216, 0.061, 0xd37943);
        p(a, 0.324, h * rib, 0xffbb62);
        p(a, 0.42 * rib, 0.78 * h, 0xb85536);
        p(a, 0.482 * rib, 0.003, 0x783a3b);
      }
      for (let m = k; m < k + 10; m += 5)
        for (let n = m; n < m + 4; n++) ix.push(n, n + 5, n + 1, n + 1, n + 5, n + 6);
      for (const j of [k, k + 10]) {
        const foot = pt(pos[j * 3 + 6], 0.004, pos[j * 3 + 8], 0x502939);
        for (let n = j; n < j + 4; n++) {
          if (j === k) ix.push(n, n + 1, foot);
          else ix.push(n, foot, n + 1);
        }
      }
      const a = between(start, end);
      slab(x + 0.43 * cos(a), 0, z + 0.426 * sin(a), 0.096, 0.078, 0.076, 0x863d34, 0xfaae65);
    }
  }

  // Moist pockets between the scree and the wall. Tiny folded shoots
  // and sulphur-yellow caps share the same moss cushion.
  function shoots(x, y, z, size) {
    const phase = turn();
    for (let j = 0; j < 9; j++) {
      const q = phase + j * 2.4,
        t = j / 9,
        a = cos(q),
        b = sin(q);
      const l = size * between(0.73, 1.12);
      const r = l * (1 - 0.68 * t),
        h = l * (0.16 + 0.85 * t),
        w = l * between(0.12, 0.225);
      const leaf = (f, u, v, c) =>
        pt(x + a * r * f + b * w * u, y + h * f + v * l, z + b * r * f - a * w * u, c);
      const k = leaf(0, 0, 0, 0x174443);
      const c = pick([0x359659, 0x83ac45, 0x28a483]);
      leaf(0.37, -1, 0.17, c);
      leaf(0.46, 0, 0.24, 0xc6dd66);
      leaf(0.37, 1, 0.17, c);
      leaf(0.78, -0.63, 0.14, c);
      leaf(0.78, 0.63, 0.14, c);
      leaf(1, 0, 0, 0xe1e883);
      ix.push(
        k,
        k + 1,
        k + 2,
        k,
        k + 2,
        k + 3,
        k + 1,
        k + 4,
        k + 2,
        k + 2,
        k + 5,
        k + 3,
        k + 2,
        k + 4,
        k + 6,
        k + 2,
        k + 6,
        k + 5,
      );
    }
  }
  function mushroom(x, y, z, r) {
    const n = 7,
      phase = turn();
    let last;
    for (const [s, h, c] of [
      [0.23, 0, 0x905356],
      [0.21, 1.24, 0xffd482],
      [0.96, 1.46, 0xffed9d],
      [1, 1.61, 0xffbc43],
      [0.69, 2.12, 0xff7027],
    ]) {
      const row = pos.length / 3;
      for (let i = 0; i < n; i++) {
        const q = (tau * i) / n;
        pt(
          x + r * (s * cos(q) + 0.21 * h),
          y + r * (h + 0.127 * s * cos(2 * q + phase)),
          z + r * s * sin(q),
          c,
        );
      }
      if (last !== undefined) join(last, row, n);
      last = row;
    }
    cap(last, pt(x + r * 0.53, y + r * 2.25, z, 0xffb328), n);
  }
  for (const [x, z, a, b] of faces) {
    const u = x - a * 0.106,
      v = z - b * 0.106;
    if (
      !open(u, v) ||
      map.events.some((e) => hypot(e.x - u, e.z - v) < 0.79) ||
      map.warps.some((e) => hypot(e.x - u, e.z - v) < 0.91)
    )
      continue;
    patch(u, v);
    const r = between(0.162, 0.276),
      q = Math.atan2(a, -b);
    slab(u, 0, v, r * 1.32, r * 0.57, r * 0.62, 0x22554a, 0x7ca548, q);
    shoots(u, r * 0.26, v, r * 1.09);
    if (random() < 0.43) {
      for (const s of [-1, 0, 1]) {
        mushroom(
          u - 0.069 * a + 0.127 * b * s,
          0.016,
          v - 0.069 * b - 0.127 * a * s,
          r * (s === 0 ? 0.395 : 0.28),
        );
      }
    } else {
      const tucked =
        open(u + 0.254 * b, v - 0.254 * a) && clearance(u + 0.254 * b, v - 0.254 * a, false) > 0.108;
      const spread = tucked ? 0.107 : 0.254;
      shoots(u + spread * b, 0.016, v - spread * a, r * 0.73);
    }
  }

  // Short mica seams follow the actual tilt of the crown. Keep each
  // shard inside a single facet, thinning it to nothing at either end.
  for (const { pos: p, last, peak, n, rim } of facets) {
    if (random() < 0.34) continue;
    const vertex = (i) => new T.Vector3().fromArray(p, 3 * i);
    const top = vertex(peak);
    const start = floor(random() * n),
      hue = rim ? 0xffd89e : 0xab8eaa;
    patch(top.x, top.z);
    for (let i = start; i < start + 3; i++) {
      const a = vertex(last + (i % n)).sub(top),
        b = vertex(last + ((i + 1) % n)).sub(top);
      if (a.lengthSq() < 0.073 || b.lengthSq() < 0.073) continue;
      const mark = (u, v, h, c) => {
        const point = top.clone().addScaledVector(a, u).addScaledVector(b, v);
        return pt(point.x, point.y + h, point.z, c);
      };
      const t = between(0.43, 0.84);
      const k = mark(0.054, t - 0.048, 0.006, hue);
      mark(0.31 * t, 0.52 * t, 0.008, rim ? 0xa25542 : 0x65415a);
      mark(0.55 * t, 0.43 * t, 0.029, hue);
      mark(t - 0.092, 0.042, 0.007, rim ? 0xcc7656 : 0x634665);
      mark(0.44 * t, 0.64 * t, 0.01, hue);
      ix.push(k, k + 2, k + 1, k + 2, k + 3, k + 1, k, k + 4, k + 2, k + 4, k + 3, k + 2);
    }
  }

  // Carry the hue of each crystal onto the neighbouring granite. Work in
  // linear colour, preserving the brighter facets and their white highlights.
  function reflection(x, y, z, c, i) {
    for (const [u, v, r, scheme] of lamps) {
      const d = (x - u) ** 2 + (z - v) ** 2 + (y - 0.82) ** 2;
      if (d > r * r * 1.36) continue;
      const tint = color(scheme[2]),
        s = 0.27 * exp((-3 * d) / (r * r));
      c[i] += s * tint.r;
      c[i + 1] += s * tint.g;
      c[i + 2] += s * tint.b;
    }
  }

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { pos, rgb, ix, kind } of patches.values()) {
    if (!ix.length) continue;
    if (!kind) for (let i = 0; i < pos.length; i += 3) reflection(pos[i], pos[i + 1], pos[i + 2], rgb, i);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.userData.fieldMaterial = kind;
    mesh.name = kind ? "Granite dust" : "Granite Cave";
    mesh.castShadow = !kind;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
