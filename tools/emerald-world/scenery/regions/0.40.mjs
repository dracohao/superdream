// Route 125 • the fluted shoals outside Shoal Cave
export const name = "Route 125";
// Object 10 is the live item ball on the three-tooth sandbar.
export const actors = { 1: 3, 2: 2, 3: 7, 4: 1, 5: 3, 6: 1, 7: 1, 8: 8, 9: 2 };

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = {
  kind: "beach",
  firm: () => () => true,
  sand: (map) => map.solid,
  bank: () => () => false,
};

export default function route125(brush, lay) {
  const { T, root, map, random } = brush;
  const { width, height, tile, solid } = map;
  const { PI, sin, cos, abs, min, max, floor, round, hypot, sqrt, exp, atan2 } = Math;
  const { smoothstep: smooth, lerp } = T.MathUtils;
  const tau = 2 * PI;
  const range = (a, b) => a + (b - a) * random();
  const jitter = (r) => range(-r, r);
  const pick = (a) => a[floor(random() * a.length)];
  const bell = (d) => exp(-d * d);
  const pigments = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) =>
    color(a)
      .clone()
      .lerp(color(b), min(1, max(0, t)));

  // Ocean, wading flats and cliffs own the whole floor. The compiler's
  // meadow must not sprout through the shoals.
  if (brush.terrain) brush.terrain = () => {};
  const door = map.warps.find((w) => w.to === "24.46");

  // Two welded surfaces. Normals are shared over the full map, then the
  // triangles are dealt into the field's five-tile culling cells.
  const sheets = [0, 1].map(() => ({ p: [], c: [], i: [] }));
  let cell = sheets[0];
  const use = (kind) => {
    cell = sheets[kind];
  };
  const next = () => cell.p.length / 3;
  function point(x, y, z, c, k = 1) {
    const rgb = color(c);
    cell.c.push(k * rgb.r, k * rgb.g, k * rgb.b);
    return cell.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => cell.i.push(a, b, c);
  const quad = (a, b, c, d) => cell.i.push(a, b, c, a, c, d);
  function band(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, mid) {
    for (let i = 0; i < n; i++) tri(a + i, mid, a + ((i + 1) % n));
  }
  function fleck(x, y, z, w, d, angle, c) {
    const u = cos(angle),
      v = sin(angle);
    const q = point(x - u * w, y, z - v * w, c, 0.82);
    point(x - v * d - 0.22 * u * w, y, z + u * d - 0.22 * v * w, c);
    point(x + u * w, y, z + v * w, c, 0.89);
    point(x + v * d + 0.15 * u * w, y, z - u * d + 0.15 * v * w, c, 1.09);
    quad(q, q + 1, q + 2, q + 3);
  }

  // ---- What the cartridge says about every cell ----
  const SEA = 0,
    SHOAL = 1,
    SAND = 2,
    REEF = 3,
    CLIFF = 4;
  // 0x1ad..0x1bf ring the flats but are still surfed over. Only the 0x1ae
  // northern lip is ankle deep. 0x195..0x1a7 wrap the dry sandbars.
  const surf = new Set([0x170, 0x1a3, 0x1a4, 0x1ad, 0x1af, 0x1b5, 0x1b7, 0x1bd, 0x1be, 0x1bf, 0x221, 0x222]);
  const wade = new Set([0x19e, 0x19b, 0x19c, 0x1ae]);
  const skerry = new Set([0x150, 0x151, 0x158, 0x159, 0x168, 0x169, 0x162, 0x163, 0x16a, 0x16b]);
  const land = new Uint8Array(width * height),
    skerries = [];
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = tile(x, z);
      let type = CLIFF;
      if (skerry.has(t)) {
        type = REEF;
        if (t === 0x150 || t === 0x162 || t === 0x168) skerries.push([x + 0.5, z + 0.5]);
      } else if (surf.has(t) && !solid(x, z)) type = SEA;
      else if (wade.has(t) || t === 0xa7) type = SHOAL;
      else if (t === 0x124 || (t >= 0x185 && t <= 0x1a7 && !solid(x, z))) type = SAND;
      // Everything else is stone, including the open summit tiles that the
      // cartridge walls in on every side.
      land[x + z * width] = type;
    }
  // A 2x2 skerry can share its first tile with a shoal or a taller rock.
  // Pick up the ones whose north-west quarter was drawn over.
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++)
      if (land[x + z * width] === REEF && !skerries.some(([u, v]) => abs(u - x) < 1 && abs(v - z) < 1))
        skerries.push([x + (tile(x, z) & 1 ? -0.5 : 0.5), z + (tile(x, z) & 8 ? -0.5 : 0.5)]);
  const zone = (x, z) => (inside(x, z) ? land[x + z * width] : SEA);

  // Signed half-tile distance tables. Interpolation keeps every colour and
  // displacement continuous, including the margin beyond the map edge.
  const pad = 8,
    res = 2,
    stride = (width + pad * 2) * res + 1,
    rows = (height + pad * 2) * res + 1;
  function distanceField(test) {
    const near = spread(test),
      far = spread((t, x, z) => !test(t, x, z));
    const d = near.map((v, k) => (v > 0 ? v : -far[k]));
    return (x, z) => {
      const X = (x + pad) * res,
        Z = (z + pad) * res,
        i = floor(X),
        j = floor(Z);
      if (i < 0 || j < 0 || i >= stride - 1 || j >= rows - 1) return 6.5;
      const k = i + j * stride,
        u = X - i,
        v = Z - j;
      return min(
        6.5,
        (1 - v) * ((1 - u) * d[k] + u * d[k + 1]) + v * ((1 - u) * d[k + stride] + u * d[k + stride + 1]),
      );
    };
  }
  function spread(test) {
    const d = new Float32Array(stride * rows).fill(49);
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        if (!test(zone(x, z), x, z)) continue;
        for (let j = max(0, (z - 6 + pad) * res); j <= min(rows - 1, (z + 6 + pad) * res); j++)
          for (let i = max(0, (x - 6 + pad) * res); i <= min(stride - 1, (x + 6 + pad) * res); i++) {
            const u = i / res - pad - x,
              v = j / res - pad - z;
            const a = max(0, abs(u) - 0.5),
              b = max(0, abs(v) - 0.5);
            d[i + j * stride] = min(d[i + j * stride], hypot(a, b));
          }
      }
    return d;
  }
  const shore = distanceField((t) => t >= SHOAL);
  const flats = distanceField((t) => t === SHOAL || t === SAND);
  const rock = distanceField((t) => t >= REEF);
  const cliffs = distanceField((t) => t === CLIFF);
  // Skerries cast a round shade on the water, cliffs follow their tiles.
  function shade(x, z) {
    let d = cliffs(x, z);
    for (const [u, v] of skerries) d = min(d, hypot(x - u, z - v) - 1.02);
    return d;
  }
  // Carry the sand in under any stack that stands on a bar.
  const bar = distanceField(
    (t, x, z) =>
      t === SAND ||
      (t === CLIFF &&
        x > 2 &&
        [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [-1, -1],
          [1, -1],
          [-1, 1],
        ].some(([u, v]) => zone(x + u, z + v) === SAND)),
  );
  // Let the tide cut coves into the cartridge's square bars.
  const beach = (x, z) =>
    0.42 * bar(x, z) +
    0.145 * (bar(x + 0.42, z) + bar(x - 0.42, z) + bar(x, z + 0.42) + bar(x, z - 0.42)) +
    0.075 * sin(2.7 * x + 1.6 * z) +
    0.055 * sin(4.3 * z - 3.1 * x) +
    0.045;

  const swell = (x, z) =>
    0.46 * sin(2.64 * z + 0.98 * x + 1.3 * sin(0.71 * x - 0.25 * z)) +
    0.31 * cos(4.38 * z + 1.45 * x + sin(1.54 * x + z)) +
    0.21 * sin(8.22 * z - 1.7 * x);
  const tide = (x, z) => -0.014 + 0.009 * swell(x, z);
  // ---- Fluted limestone ----
  // Keep every crown under the sight line of whoever stands behind it.
  // The camera looks down at 0.76 rad, so rock may climb 0.95 per tile.
  function crown(x, z) {
    let h = 9;
    for (const u of [-0.46, 0, 0.46]) {
      const X = round(x + u);
      if (X < 0 || X >= width) continue;
      for (let Z = min(height - 1, round(z)); Z >= 0 && z - Z < 9; Z--)
        if (zone(X, Z) < REEF) {
          h = min(h, 0.36 + 0.93 * max(0, z - Z));
          break;
        }
    }
    return h;
  }
  const isRock = (x, z) => {
    if (x < 0) x = 0;
    if (z >= height) z = height - 1;
    if (z < 0) return abs(x - 28.7) < 7.6 + 0.62 * z && z > -7;
    return x < width && zone(x, z) === CLIFF;
  };
  // Islands, each found by flood fill across its solid cells.
  const mark = new Int16Array(width * height).fill(-1),
    masses = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (zone(x, z) !== CLIFF || mark[x + z * width] >= 0) continue;
      const list = [[x, z]],
        id = masses.length;
      mark[x + z * width] = id;
      for (let q = 0; q < list.length; q++)
        for (let v = -1; v <= 1; v++)
          for (let u = -1; u <= 1; u++) {
            const a = list[q][0] + u,
              b = list[q][1] + v;
            if ((u && v) || !inside(a, b) || zone(a, b) !== CLIFF || mark[a + b * width] >= 0) continue;
            mark[a + b * width] = id;
            list.push([a, b]);
          }
      masses.push(list);
    }

  // Three travertine steps west of the cave drain into the flats.
  const spring = [17.72, 16.7];
  const springFall = (x, z) => {
    const u = abs(x - spring[0] - 0.22 * (18.6 - z));
    return u < 2.1 && z > 13.4 ? 0.12 + 0.62 * max(0, 18.35 - z) + 3 * smooth(u, 1.35, 2.1) : 9;
  };
  const chalk = 0xf3d3a0,
    ochre = 0xd49a62,
    umber = 0x8c5b49,
    tideline = 0x2d5b63,
    cream = 0xffe6b8;
  const turfA = 0x5f9340,
    turfB = 0xa3bd48;
  const strata = (y) => 0.5 + 0.31 * sin(y * 9.1 + 0.7) + 0.19 * sin(y * 21.7 + 2);
  function stoneHue(y, x, z) {
    const wave = 0.06 * sin(x * 1.9 + z * 1.4) + 0.035 * sin(x * 5 + z * 4);
    const h = y + wave;
    return mix(tideline, umber, smooth(h, 0.02, 0.3))
      .lerp(color(ochre), smooth(h, 0.2, 0.62))
      .lerp(color(chalk), 0.78 * smooth(strata(h), 0.42, 0.78) * smooth(h, 0.3, 0.8))
      .lerp(color(0xa9705a), 0.62 * (1 - smooth(strata(h), 0.13, 0.36)) * smooth(h, 0.3, 0.7));
  }
  const turf = (x, z) =>
    0.5 +
    0.33 * sin(0.83 * x + 0.57 * z + 1.1) +
    0.25 * cos(1.31 * z - 0.62 * x) +
    0.12 * sin(3.1 * x + 2.6 * z);
  const crownTiers = [];
  // Where a cap sits in height. Used to plant anything on the terraces.
  function groundAt(x, z) {
    let y = -1;
    for (const { field, top } of crownTiers) if (field(x, z) > 0.1) y = max(y, top(x, z));
    return y;
  }
  function mass(list, id) {
    const big = list.length > 200,
      deep = list.length > 14;
    let x0 = 99,
      x1 = -99,
      z0 = 99,
      z1 = -99;
    for (const [x, z] of list) {
      x0 = min(x0, x);
      x1 = max(x1, x);
      z0 = min(z0, z);
      z1 = max(z1, z);
    }
    if (big) z0 = -7;
    if (x0 === 0) x0 = -1;
    if (z1 === height - 1) z1 = height;
    const tone = 0.93 + 0.13 * (sin(id * 7.3) * 0.5 + 0.5),
      phase = id * 1.93;
    // Exact distance to the nearest place outside this rock.
    const mine = (x, z) => isRock(x, z) && (z < 0 || x < 0 || z >= height || mark[x + z * width] === id);
    function depth(x, z) {
      const X = round(x),
        Z = round(z);
      if (!mine(X, Z)) return -0.3;
      let d = 7;
      for (let j = -6; j <= 6; j++)
        for (let i = -6; i <= 6; i++) {
          if (hypot(max(0, abs(i) - 1), max(0, abs(j) - 1)) >= d || mine(X + i, Z + j)) continue;
          d = min(d, hypot(max(0, abs(x - X - i) - 0.5), max(0, abs(z - Z - j) - 0.5)));
        }
      return d;
    }
    if (list.length === 4 && x1 - x0 === 1 && z1 - z0 === 1) return stack(x0 + 0.5, z0 + 0.5, id);
    const steps = big
      ? [
          [0.07, 0.64],
          [0.72, 1.36],
          [1.52, 2.08],
          [2.5, 2.86],
          [3.65, 3.58],
          [5, 4.2],
        ]
      : deep
        ? [
            [0.07, 0.46],
            [0.42, 0.98],
            [0.86, 1.52],
            [1.5, 2.02],
          ]
        : [
            [0.07, 0.42],
            [0.37, 0.86],
            [0.68, 1.27],
          ];
    const r = big ? 0.25 : 0.2,
      nx = round((x1 - x0 + 2) / r) + 1,
      nz = round((z1 - z0 + 2) / r) + 1;
    const ox = x0 - 1,
      oz = z0 - 1;
    const base = new Float32Array(nx * nz),
      sight = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const x = ox + i * r,
          z = oz + j * r;
        let d = depth(x, z);
        // Rear up a sheer brow around the cave mouth.
        if (big && d > 0.02)
          d += 2.9 * bell((x - door.x) / 1.7) * bell((z - 17.6) / 1.35) * smooth(d, 0, 0.22);
        const n =
          0.15 * sin(1.7 * x + 0.9 * z + phase) +
          0.12 * sin(2.9 * z - 1.6 * x + phase * 2) +
          0.06 * sin(5.3 * x + 4.1 * z);
        base[i + j * nx] = d + n * smooth(d, 0.2, 1.2) * (big ? 1.6 : 0.8);
        // Meet the lower ridges of Route 124 and Mossdeep at the seams.
        const seam = min(
          x0 < 0 ? 0.5 + 0.62 * max(0, x + 0.5) : 9,
          z1 === height ? 0.52 + 0.6 * max(0, height - 0.5 - z) : 9,
        );
        sight[i + j * nx] = min(crown(x, z), seam, big ? springFall(x, z) : 9);
      }
    // Weather the tile corners off before slicing the ledges.
    for (let pass = 0; pass < (big ? 3 : 4); pass++) {
      const old = base.slice();
      for (let j = 1; j < nz - 1; j++)
        for (let i = 1; i < nx - 1; i++) {
          const k = i + j * nx;
          if (old[k] > 0)
            base[k] = min(
              old[k] + 0.05,
              0.4 * old[k] + 0.15 * (old[k - 1] + old[k + 1] + old[k - nx] + old[k + nx]),
            );
        }
    }
    steps.forEach(([d0, y1], tier) => {
      const y0 = tier ? steps[tier - 1][1] - 0.13 : -0.13;
      const F = new Float32Array(nx * nz).fill(-1);
      let any = false;
      for (let j = 1; j < nz - 1; j++)
        for (let i = 1; i < nx - 1; i++) {
          const k = i + j * nx,
            x = ox + i * r,
            z = oz + j * r;
          let f = min(base[k] - d0, (sight[k] - y1) * 1.1);
          if (x < -0.75 || z > height - 0.25) f = -1;
          F[k] = f;
          if (f > 0.04) any = true;
        }
      if (!any) return;
      const field = (x, z) => {
        const X = (x - ox) / r,
          Z = (z - oz) / r,
          i = floor(X),
          j = floor(Z);
        if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return -1;
        const k = i + j * nx,
          u = X - i,
          v = Z - j;
        return (1 - v) * ((1 - u) * F[k] + u * F[k + 1]) + v * ((1 - u) * F[k + nx] + u * F[k + nx + 1]);
      };
      const top = (x, z) =>
        y1 +
        0.05 * sin(1.6 * x + 2.3 * z + phase) +
        0.034 * sin(3.9 * x - 2.7 * z) +
        0.1 * smooth(field(x, z), 0.1, 1.1);
      crownTiers.push({ field, top, id, y: y1, tier });
      function lawn(x, z, f) {
        const g =
          smooth(turf(x, z) + 0.09 * sin(7 * x + 5 * z) - 0.05 * tier + (big ? 0 : 0.13), 0.36, 0.62) *
          smooth(f, -0.12, 0.17);
        const bare = mix(ochre, chalk, 0.5 + 0.4 * sin(2.2 * x - 1.7 * z));
        return bare.lerp(
          mix(turfA, turfB, 0.5 + 0.42 * sin(2.7 * x + 1.9 * z) + 0.2 * sin(9 * z - 7 * x)),
          g,
        );
      }
      // Marching squares. Polygons make the ledge, their cut edges the wall.
      const verts = new Map(),
        links = new Map();
      function corner(i, j) {
        const k = "c" + (i + j * nx);
        if (!verts.has(k)) {
          const x = ox + i * r,
            z = oz + j * r;
          verts.set(k, [
            point(
              x,
              top(x, z) - 0.09 * (1 - smooth(F[i + j * nx], 0.05, 0.2)),
              z,
              lawn(x, z, F[i + j * nx]),
              tone,
            ),
            x,
            z,
          ]);
        }
        return k;
      }
      function cut(i, j, u, v) {
        const k = min(i, u) + min(j, v) * nx + (i === u ? "v" : "h");
        if (!verts.has(k)) {
          const a = F[i + j * nx],
            b = F[u + v * nx],
            t = a / (a - b);
          const x = ox + (i + (u - i) * t) * r,
            z = oz + (j + (v - j) * t) * r;
          verts.set(k, [point(x, top(x, z) - 0.1, z, lawn(x, z, 0.12), tone), x, z]);
        }
        return k;
      }
      for (let j = 0; j < nz - 1; j++)
        for (let i = 0; i < nx - 1; i++) {
          const c = [
              [i, j],
              [i + 1, j],
              [i + 1, j + 1],
              [i, j + 1],
            ],
            poly = [];
          for (let k = 0; k < 4; k++) {
            const [a, b] = c[k],
              [u, v] = c[(k + 1) % 4],
              s = F[a + b * nx] > 0,
              t = F[u + v * nx] > 0;
            if (s) poly.push([corner(a, b), 0]);
            if (s !== t) poly.push([cut(a, b, u, v), s ? 1 : 2]);
          }
          if (poly.length < 3) continue;
          for (let k = 0; k < poly.length; k++)
            if (poly[k][1] === 1 && poly[(k + 1) % poly.length][1] === 2)
              links.set(poly[k][0], poly[(k + 1) % poly.length][0]);
          for (let k = 1; k < poly.length - 1; k++)
            tri(verts.get(poly[0][0])[0], verts.get(poly[k + 1][0])[0], verts.get(poly[k][0])[0]);
        }
      while (links.size) {
        const first = links.keys().next().value;
        let k = first,
          line = [];
        while (links.has(k)) {
          const n = links.get(k);
          links.delete(k);
          line.push(verts.get(k).slice(1));
          k = n;
        }
        if (line.length > 6) wall(line, y0, y1, top, tier, tone, phase, lawn);
      }
    });
  }
  // One rock face. Rounded pilasters meet in sharp, shadowed grooves;
  // harder beds project across all of them at a constant level.
  function wall(line, y0, y1, top, tier, tone, phase, lawn) {
    let length = 0;
    for (let i = 0; i < line.length; i++) {
      const [a, b] = line[i],
        [c, d] = line[(i + 1) % line.length];
      length += hypot(c - a, d - b);
    }
    const n = max(12, round(length / 0.085)),
      pts = [];
    let i = 0,
      left = 0,
      total = 0;
    for (let k = 0; k < n; k++) {
      const goal = (length * k) / n;
      while (true) {
        const [a, b] = line[i % line.length],
          [c, d] = line[(i + 1) % line.length],
          l = hypot(c - a, d - b);
        if (total + l >= goal || i > line.length + 2) {
          const t = l ? (goal - total) / l : 0;
          pts.push([a + (c - a) * t, b + (d - b) * t]);
          break;
        }
        total += l;
        i++;
      }
    }
    for (let pass = 0; pass < 5; pass++) {
      const old = pts.map((p) => [...p]);
      for (let k = 0; k < n; k++)
        for (let a = 0; a < 2; a++)
          pts[k][a] = 0.5 * old[k][a] + 0.25 * (old[(k + 1) % n][a] + old[(k + n - 1) % n][a]);
    }
    const flutes = max(3, round(length / 0.43)),
      rowsUp = 11,
      h = y1 - y0;
    const start = next();
    for (let j = 0; j <= rowsUp + 1; j++) {
      const t = min(1, j / rowsUp);
      for (let k = 0; k < n; k++) {
        const [x, z] = pts[k],
          [a, b] = pts[(k + n - 1) % n],
          [c, d] = pts[(k + 1) % n];
        const l = hypot(c - a, d - b) || 1,
          ux = (d - b) / l,
          uz = (a - c) / l;
        const s = (k / n) * tau;
        const warp =
          1.6 * sin(3 * s + phase + tier) +
          1.1 * sin(7 * s + phase) +
          0.7 * sin(((length * 0.9 * s) / tau) * 2.1);
        const rib = abs(sin(flutes * s * 0.5 + warp + 0.12 * sin(5 * t)));
        const vary = 0.58 + 0.42 * sin(length * 0.13 * s + tier * 2) + 0.2 * sin(length * 0.41 * s);
        const y = y0 + (top(x, z) - y0) * (j > rowsUp ? 1 : t);
        const bed = strata(y + 0.06 * sin(x * 1.9 + z * 1.4));
        let o =
          0.13 * (1 - t) ** 1.6 * h +
          0.084 * (rib - 0.55) * vary * sin(PI * min(0.94, t * 0.8 + 0.17)) +
          0.052 * (bed - 0.5);
        o -= 0.02 + 0.075 * smooth(t, 0.8, 1);
        const green =
          smooth(turf(x, z) + 0.24 * rib - 0.05 * tier, 0.52, 0.78) *
          smooth(t + 0.15 * sin(11 * s * flutes * 0.12), 0.72, 0.93);
        const c1 = stoneHue(y, x, z);
        if (green > 0) c1.lerp(mix(turfA, turfB, rib), green);
        if (j > rowsUp) {
          o = -0.27;
          c1.copy(lawn(x, z, 0.17));
        }
        const shade =
          (1 - (0.21 + 0.2 * vary) * (1 - smooth(rib, 0.02, 0.44))) *
          1.04 *
          (tier ? 1 : 0.76 + 0.24 * smooth(y, 0.0, 0.24)) *
          (0.84 + 0.19 * t);
        point(
          x + ux * o,
          j > rowsUp ? top(x - ux * 0.27, z - uz * 0.27) + 0.012 : y,
          z + uz * o,
          c1,
          tone * shade,
        );
      }
      if (j) band(start + (j - 1) * n, start + j * n, n);
    }
  }
  // The two-by-two rocks are single sea stacks. Their beds twist slightly
  // and the undercut waist flares into a turf-topped head.
  function stack(x, z, id) {
    const phase = id * 2.31,
      n = 40,
      start = next(),
      H = 1.2 + 0.28 * (sin(id * 5.1) * 0.5 + 0.5);
    const lean = 0.13 * sin(phase * 1.7),
      prof = [];
    for (let j = 0; j <= 22; j++) {
      const t = j / 22;
      const r =
        0.99 -
        0.13 * smooth(t, 0, 0.09) -
        0.15 * smooth(t, 0.05, 0.3) +
        0.13 * bell((t - 0.45) / 0.11) -
        0.12 * smooth(t, 0.46, 0.63) +
        0.13 * bell((t - 0.76) / 0.12) -
        0.3 * smooth(t, 0.8, 0.95) -
        0.27 * smooth(t, 0.93, 1);
      prof.push([t, r]);
    }
    for (const [t, r] of prof)
      for (let j = 0; j < n; j++) {
        const b = (tau * j) / n + 0.3 * t,
          u = cos(b),
          v = sin(b);
        const rib = abs(sin(b * 4.5 + phase + 0.5 * sin(2 * b) + 0.4 * t));
        // Lower squareness fills the corners of all four blocked tiles.
        const square = 1 + 0.13 * (1 - t) * (1 - abs(cos(2 * b)));
        const y = -0.1 + (H + 0.1) * t + 0.07 * sin(b + phase) * t;
        const R =
          r *
          square *
          (0.92 + 0.1 * (t > 0.86 ? 0.6 : rib) * (0.4 + 0.6 * sin(PI * t))) *
          (1 + 0.07 * sin(3 * b + phase) + 0.045 * (strata(y) - 0.5));
        const top = smooth(t + 0.08 * rib, 0.86, 0.96);
        const c = stoneHue(y, x, z).lerp(
          mix(turfA, turfB, 0.5 + 0.5 * sin(3 * b + phase)),
          top * (sin(id * 3.7) > -0.55 ? 1 : 0.12),
        );
        point(
          x + R * u + lean * t * t,
          y,
          z + R * v * 0.98 + 0.05 * t,
          c,
          (0.74 + 0.31 * max(top, smooth(rib, 0.03, 0.5))) * (0.8 + 0.2 * smooth(t, 0, 0.2)),
        );
      }
    for (let j = 1; j < prof.length; j++) band(start + (j - 1) * n, start + j * n, n);
    cap(start + (prof.length - 1) * n, n, point(x + lean, H + 0.05, z + 0.05, turfB));
    crownTiers.push({
      id,
      tier: 0,
      y: H,
      stack: [x, z],
      field: (a, b) => 0.72 - hypot(a - x - lean, b - z - 0.05),
      top: () => H - 0.03,
      face: (x) => z + 0.9,
    });
  }
  masses.forEach(mass);

  // ---- Loose stone, shells and leaves ----
  function stone(x, y, z, w, h, d, a, c, moss = false, n = 8) {
    const phase = random() * tau,
      slant = jitter(0.18),
      u = cos(a),
      v = sin(a);
    const foot = mix(c, 0x183849, 0.65),
      lit = mix(c, 0xffdf9e, 0.34);
    const top = moss ? pick([0x91b840, 0x739e3e, 0x92ad41]) : lit;
    const rings =
      h > 0.48
        ? [
            [-0.19, 0.86, foot],
            [0.29, 1, foot],
            [0.49, 0.93, c],
            [0.54, 0.84, mix(c, 0x5a4750, 0.41)],
            [0.61, 0.91, c],
            [0.88, 0.74, lit],
            [1, 0.51, top],
          ]
        : [
            [-0.3, 0.82, foot],
            [0.38, 1, c],
            [0.82, 0.77, c],
            [1, 0.38, top],
          ];
    const profile = [];
    for (let i = 0; i < n; i++) {
      const t = (tau * (i + jitter(0.127))) / n,
        r = range(0.88, 1.09);
      profile.push([cos(t) * r, sin(t) * r, 0.081 * cos(t * 2 + phase) + slant * cos(t), range(0.81, 1.11)]);
    }
    let last;
    for (const [level, r, tint] of rings) {
      const base = next();
      for (const [dx, dz, tilt, k] of profile) {
        const X = w * (r * dx + level * 0.17),
          Z = d * r * dz;
        point(x + u * X - v * Z, y + h * (level + tilt * max(0, level)), z + v * X + u * Z, tint, k);
      }
      if (last !== undefined) band(last, base, n);
      last = base;
    }
    cap(last, n, point(x + 0.1 * w * u, y + h * 1.045, z + 0.1 * w * v, top));
  }
  const vec = (x, y, z) => new T.Vector3(x, y, z);
  function stem(p, q, r, s, c, tint = c, n = 6) {
    const start = vec(...p),
      axis = vec(...q)
        .sub(start)
        .normalize(),
      U = vec(0, 0, 1);
    if (abs(axis.z) > 0.9) U.set(0, 1, 0);
    U.cross(axis).normalize();
    const V = U.clone().cross(axis),
      base = next();
    for (const [pos, size, col] of [
      [p, r, c],
      [q, s, tint],
    ])
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          u = size * cos(a),
          v = size * sin(a);
        point(pos[0] + U.x * u + V.x * v, pos[1] + U.y * u + V.y * v, pos[2] + U.z * u + V.z * v, col);
      }
    band(base, base + n, n);
    cap(base + n, n, point(...q, tint));
  }
  function rosette(x, y, z, r, flower = false, petal = 0xff5843) {
    const c = random() < 0.46 ? 0xbacc42 : 0x78c043;
    for (let i = 0; i < 11; i++) {
      const a = 2.4 * i + jitter(0.27),
        u = cos(a),
        v = sin(a);
      const len = r * range(0.61, 1.05) * (1 - i * 0.045),
        h = r * (0.19 + i * 0.066) * range(0.74, 1.12),
        w = r * range(0.1, 0.22);
      const q = point(x, y, z, 0x124845);
      const X = x + u * len * 0.47,
        Y = y + h * 0.86 + 0.13 * r,
        Z = z + v * len * 0.47;
      point(X - v * w, Y - 0.09 * r, Z + u * w, 0x28834c);
      point(X, Y, Z, mix(0x499e43, c, i / 15));
      point(X + v * w, Y - 0.09 * r, Z - u * w, 0x4b953f);
      point(x + len * u, y + h, z + len * v, c);
      tri(q, q + 1, q + 2);
      tri(q, q + 2, q + 3);
      tri(q + 1, q + 4, q + 2);
      tri(q + 2, q + 4, q + 3);
    }
    if (!flower) return;
    for (let j = 0; j < 3; j++) {
      const a = j * 2.21,
        X = x + cos(a) * r * 0.37,
        Z = z + sin(a) * r * 0.37,
        Y = y + r * range(0.64, 0.98);
      stem([x, y, z], [X, Y, Z], 0.014, 0.009, 0x2f8248, 0x8fb943, 4);
      const k = point(X, Y, Z, 0xffb62a);
      for (let i = 0; i < 5; i++) {
        const t = (tau * i) / 5,
          u = cos(t) * r * 0.23,
          v = sin(t) * r * 0.23;
        const q = point(X + u * 0.56 - v * 0.45, Y + r * 0.08, Z + v * 0.56 + u * 0.45, petal, 0.85);
        point(X + u, Y + r * 0.15, Z + v, mix(petal, 0xffdc93, 0.28));
        point(X + u * 0.56 + v * 0.45, Y + r * 0.08, Z + v * 0.56 - u * 0.45, petal);
        quad(k, q, q + 1, q + 2);
      }
    }
  }
  function oats(x, y, z, r) {
    for (let j = 0; j < 8; j++) {
      const a = j * 2.4,
        u = cos(a),
        v = sin(a),
        h = r * range(0.48, 1.13),
        w = r * range(0.088, 0.21),
        t = h * 0.76;
      const q = point(x - w * v, y, z + w * u, 0x538644);
      point(x + w * v, y, z - w * u, 0x367346);
      point(x + t * u + 0.021, y + h, z + t * v, pick([0xdcdb51, 0xbfd84e, 0x8ac044]));
      tri(q, q + 1, q + 2);
    }
  }
  function palm(x, y, z, size, lean) {
    const trunk = (t) => [
      x + lean * (1.5 * t - 0.5 * t * t),
      y + size * (1.92 * t - 0.076),
      z + 0.16 * sin(PI * t),
    ];
    for (let i = 0; i < 11; i++) {
      const r = (i === 0 ? 0.19 : 0.118 - i * 0.0035) * size;
      stem(
        trunk(i / 11),
        trunk((i + 1) / 11),
        r,
        r * 0.79,
        i < 9 ? 0x845239 : 0x468146,
        i < 8 ? 0xd89a5d : 0x94b846,
        8,
      );
    }
    const [X, Y, Z] = trunk(1);
    for (let j = 0; j < 12; j++) {
      const a = j * 2.399 + jitter(0.24),
        u = cos(a),
        v = sin(a),
        l = size * range(1.16, 1.68) * (1 - 0.028 * j);
      const lift = (0.48 + 0.058 * j) * size,
        bend = range(0.54, 0.97) * size;
      const c = pick([0x207954, 0x379749, 0x348546, 0x59a237]),
        tip = pick([0x92c53d, 0xc9d445, 0x83c24c]);
      const frond = (t, w, k) =>
        point(
          X + u * l * t - v * w + t * t * 0.22 * lean,
          Y + lift * sin(2.12 * t) - bend * t * t - 0.54 * abs(w),
          Z + v * l * t + u * w,
          mix(c, tip, t),
          k,
        );
      for (let i = 0; i < 9; i++) {
        const s = i / 9,
          t = (i + 1) / 9,
          w = size * (0.023 + 0.218 * sin(PI * (s + 0.055))) * range(0.83, 1.15);
        const q = frond(s, 0, 1.18);
        frond(t, 0, 1.12);
        for (const side of [-1, 1]) {
          const k = side > 0 ? 0.95 : 0.72,
            e = frond(s + 0.11, w * side, k);
          frond(t + 0.087, w * side * 0.9, k * 1.15);
          if (side < 0) quad(q, q + 1, e + 1, e);
          else quad(q, e, e + 1, q + 1);
        }
      }
    }
    for (const [u, v] of [
      [0.08, 0.09],
      [-0.1, 0.12],
      [0.07, -0.1],
    ])
      stone(X + u, Y - 0.21, Z + v, 0.12, 0.19, 0.115, 0, 0xd28e32, false, 6);
    rosette(x, y, z, size * 0.53, true);
  }
  // Ribbed scallops for the cave step, starfish for the bars.
  function shell(
    x,
    y,
    z,
    r,
    a,
    star,
    tint = star ? pick([0xfe8244, 0xe95d36]) : pick([0xffefd2, 0xffb394, 0xffdcaa]),
  ) {
    const n = star ? 10 : 14,
      k = point(x, y + 0.009 + (star ? 0 : (0.03 * r) / 0.15), z, tint, 1.13);
    for (let j = 0; j <= n; j++) {
      const t = a + ((star ? tau : 2.6) * j) / n,
        l = r * (star && j % 2 ? 0.36 : 1);
      const q = point(
        x + l * cos(t),
        y + (star ? -0.01 : 0.004 + 0.013 * (j % 2)),
        z + l * sin(t),
        tint,
        j % 2 ? 0.73 : 1.1,
      );
      if (j) tri(k, q, q - 1);
    }
    if (star) fleck(x, y + 0.013, z, 0.024, 0.019, a, 0xffcf71);
  }
  const slate = [0x687780, 0x827876, 0x916e5b, 0x706969, 0x967865];
  const warm = [0xb28766, 0xc99567, 0xa67e68, 0xb59a78];

  // Talus along every waterline, kept inside the solid cells.
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (zone(x, z) !== CLIFF) continue;
      for (const [u, v] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (!inside(x + u, z + v) || solid(x + u, z + v)) continue;
        if (
          hypot(x + u - door.x, z + v - door.z) < 0.6 ||
          (v > 0 && map.signs.some((e) => e.x === x && e.z === z))
        )
          continue;
        const calm = (x > 15 && x < 20 && z > 16 && z < 20) || (abs(x - door.x) < 2 && z === door.z);
        for (let i = 0; i < 2; i++) {
          if (calm || random() < 0.27) continue;
          const d = range(0.33, 0.48),
            k = (i - 0.5) * 0.51 + jitter(0.13),
            w = range(0.11, 0.27);
          stone(
            x + u * d + v * k,
            -0.05,
            z + v * d - u * k,
            w,
            range(0.14, v < 0 ? 0.32 : 0.46),
            w * 0.96,
            range(0, tau),
            pick(random() < 0.6 ? warm : slate),
            random() < 0.2,
            7,
          );
        }
      }
    }
  for (const [x, z] of skerries) {
    lay.rock({ x, z, h: range(0.9, 1.5), r: range(0.62, 0.76), warm: 0.35, cap: random() < 0.4 ? 0.9 : 0 });
    lay.rock({ x: x + pick([-0.6, 0.6]), z: z + 0.45, h: range(0.4, 0.7), r: range(0.28, 0.4), warm: 0.35 });
  }

  // ---- Shoal Cave ----
  function portal() {
    const X = door.x,
      Z = door.z + 0.5;
    // The arch path rises up a jamb and over a slightly pointed crown.
    const path = [];
    for (let i = 0; i <= 64; i++) {
      const t = (i / 64) * 2 - 1,
        s = abs(t);
      if (s > 0.62) path.push([t < 0 ? -1 : 1, 0.96 * (1 - (s - 0.62) / 0.38), 0]);
      else {
        const b = ((1 - s / 0.62) * PI) / 2;
        path.push([cos(b) * (t < 0 ? -1 : 1), 0.96 + 0.72 * sin(b), b]);
      }
    }
    const rowsIn = [
      // reach out from the opening, depth from the front, lift
      [-0.0, -1.02, 0x15253e, 0.5],
      [-0.015, -0.74, 0x2a3b53, 0.7],
      [-0.03, -0.46, 0x6f5a5c, 0.8],
      [-0.01, -0.24, 0xb27d5b, 0.9],
      [0.04, -0.07, 0xb67953, 1],
      [0.12, 0.02, 0xffedc9, 1.07],
      [0.22, 0.0, 0xffd592, 1],
      [0.33, -0.08, 0xaf6851, 0.94],
      [0.45, -0.22, 0xb27b58, 0.88],
      [0.55, -0.46, 0x9d6c52, 0.8],
      [0.6, -0.95, 0x86594b, 0.72],
    ];
    const start = next(),
      n = path.length;
    for (const [o, dz, c, k] of rowsIn)
      for (let i = 0; i < n; i++) {
        const [px, py, b] = path[i],
          u = (i / (n - 1)) * 2 - 1;
        const rib = abs(sin(u * 17.5 + 0.35 * sin(5 * u))),
          side = px < 0 ? -1 : 1;
        const outX = b ? cos(b) * side : side,
          outY = b ? sin(b) : 0;
        const e = o + (o > 0.02 ? 0.09 * (rib - 0.4) * min(1, o * 6) : -0.02 * rib);
        const drape = o > 0.02 && o < 0.3 ? (0.065 + 0.13 * outY) * (rib - 0.35) : 0;
        const y = max(-0.08, py + outY * e * 1.12);
        const edge = mix(c, tideline, 0.55 * (1 - smooth(y, 0.0, 0.3)));
        point(
          X + px * 0.55 + outX * e,
          y,
          Z + dz + drape - (o > 0.2 ? 0.05 * smooth(y, 1.4, 2.2) : 0),
          edge,
          k * (0.63 + 0.45 * rib),
        );
      }
    for (let j = 1; j < rowsIn.length; j++)
      for (let i = 1; i < n; i++) {
        const q = start + j * n + i;
        quad(q - n - 1, q - n, q, q - 1);
      }
    // Night-blue throat, lit from inside by its ice.
    const k = next();
    for (let i = 0; i < n; i++)
      point(
        X + path[i][0] * 0.58,
        path[i][1] * 1.03 - 0.02,
        Z - 0.93,
        mix(0x163a5a, 0x0a1430, smooth(path[i][1], 0.1, 1.3)),
      );
    const mid = point(X, 0.06, Z - 0.95, 0x2f86a0, 1.1);
    for (let i = 1; i < n; i++) tri(k + i - 1, mid, k + i);
    // A worn stone sill bridges the cut in the shore under the arch.
    // Let the light warm gradually from the back wall to the wading flat.
    const sill = next();
    for (const [d, h, c] of [
      [-1.02, 0.082, 0x153455],
      [-0.69, 0.076, 0x315d74],
      [-0.41, 0.071, 0x638a94],
      [-0.14, 0.065, 0xc39d79],
      [-0.08, 0.061, cream],
      [-0.05, -0.04, umber],
    ]) {
      const q = next();
      for (let j = -4; j <= 4; j++) {
        const u = j / 4;
        point(
          X + 0.61 * u,
          h + 0.012 * u * u,
          Z + d - 0.08 * u * u + 0.018 * sin(j * 2.4),
          c,
          1 - 0.39 * u * u,
        );
        if (q > sill && j > -4) {
          const k = q + j + 4;
          quad(k - 10, k - 1, k, k - 9);
        }
      }
    }
    for (let i = 0; i < 7; i++) {
      const u = jitter(0.42),
        h = range(0.13, 0.36),
        w = range(0.024, 0.052),
        hang = i % 2;
      const y = hang ? 1.62 - 0.55 * u * u * 3 : 0;
      stem(
        [X + u, y, Z - 0.82 + jitter(0.05)],
        [X + u * 1.03, y + (hang ? -h : h), Z - 0.8],
        w,
        0.006,
        0x4bb7cf,
        0xd9ffff,
        5,
      );
    }
    // Icicles of flowstone along the lip stay well above head height.
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) * 0.112,
        y = 1.68 - 0.5 * u * u * 3,
        h = range(0.05, 0.13);
      stem([X + u, y + 0.03, Z - 0.09], [X + u, y - h, Z - 0.08], 0.034, 0.007, 0xf4d09c, 0xfff2cf, 6);
    }
    // Organ pipes grow from the shoal at both shoulders.
    for (const [dx, dz, h, r] of [
      [-0.98, -0.09, 1.62, 0.2],
      [-1.33, -0.02, 1.17, 0.21],
      [-1.66, -0.1, 1.46, 0.2],
      [-1.98, 0.0, 0.78, 0.2],
      [-2.3, -0.07, 0.52, 0.2],
      [0.98, -0.1, 1.71, 0.2],
      [1.32, -0.02, 1.28, 0.19],
    ]) {
      const base = next(),
        m = 14,
        prof = [
          [-0.06, 1.16],
          [0.1, 1.02],
          [0.35, 0.88],
          [0.62, 0.93],
          [0.84, 0.84],
          [0.95, 0.6],
          [1, 0.3],
        ];
      for (const [t, f] of prof)
        for (let j = 0; j < m; j++) {
          const b = (tau * j) / m,
            rib = abs(sin(b * 2.5 + dx)),
            y = h * t;
          point(
            X + dx + r * f * (0.86 + 0.17 * rib) * cos(b),
            y,
            Z - 0.13 + dz + r * f * (0.86 + 0.17 * rib) * sin(b),
            stoneHue(y + 0.1, X + dx, Z).lerp(color(cream), smooth(t, 0.72, 0.95) * 0.8),
            0.66 + 0.4 * rib,
          );
        }
      for (let j = 1; j < prof.length; j++) band(base + (j - 1) * m, base + j * m, m);
      cap(base + (prof.length - 1) * m, m, point(X + dx, h * 1.03, Z - 0.13 + dz, cream));
    }
    // Shoal shells wedged at the foot, clear of the wading line.
    for (const [dx, dz, r, a, c] of [
      [-1.05, 0.02, 0.13, 0.3, 0xffb394],
      [-1.28, 0.07, 0.1, 0.7, 0xffefd2],
      [1.02, 0.02, 0.14, 0.1, 0xffdcaa],
      [1.24, 0.05, 0.1, 0.5, 0xff9f86],
      [-0.83, 0.06, 0.08, 1, 0xfff3dc],
    ])
      shell(X + dx, 0.09, Z + dz, r, a, false, c);
    // Salt prisms grow from the two outer pipes. Keep the long faces
    // flat and split each tip into a milky facet and a clear blue facet.
    for (const side of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.49 + side * 0.16;
        const h = range(0.16, 0.29) + [0.08, 0.32, 0.46, 0.16, 0.06][side < 0 ? i : 4 - i];
        const r = i === 2 ? 0.113 : 0.079;
        const x = X + 0.97 * side,
          y = side < 0 ? 1.49 : 1.59,
          z = Z - 0.21;
        const base = next();
        for (const [t, w] of [
          [0, 0.71],
          [0.78, 1],
        ])
          for (let j = 0; j < 6; j++) {
            const b = (j * tau) / 6,
              u = r * w * cos(b);
            point(
              x + t * h * sin(a) + u * cos(a),
              y + t * h * cos(a) - u * sin(a),
              z + 0.13 * t + r * w * sin(b),
              t ? [0x51b5c8, 0xcaffff, 0x79dedf, 0x3789aa, 0xb2eded, 0x5ba3cd][j] : 0x256883,
            );
          }
        band(base, base + 6, 6);
        cap(base + 6, 6, point(x + h * sin(a), y + h * cos(a), z + 0.13, 0xf8ffff));
      }
  }
  portal();

  // ---- The hot spring ----
  // Rimstone dams overflow from bowl to bowl. The scalloped lips are thick
  // and pale; iron streaks follow the grooves down the outside.
  function basin(x, z, y, rx, rz, foot, phase) {
    const n = 44,
      start = next();
    const shape = (b) => 1 + 0.085 * sin(3 * b + phase) + 0.05 * sin(5 * b - phase * 2);
    const prof = [
      [1.13, -1, umber, 0.7],
      [1.12, -0.6, 0xc58a5b, 0.86],
      [1.08, -0.25, 0xe8b67c, 0.97],
      [1.075, -0.03, 0xffdda5, 1.04],
      [1.04, 0.045, 0xfff4d3, 1.12],
      [0.97, 0.04, 0xfff0c9, 1.08],
      [0.92, -0.012, 0xc9ecca, 1],
      [0.9, -0.03, 0x82e9d3, 1],
    ];
    for (const [r, h, c, k] of prof)
      for (let j = 0; j < n; j++) {
        const b = (tau * j) / n,
          rib = abs(sin(b * 9 + phase + 0.4 * sin(3 * b))),
          s = shape(b);
        const out = r > 1.05 ? 0.05 * (rib - 0.35) * (1 + 0.6 * (h < -0.3)) : 0;
        const Y = h < -0.02 && r > 1.05 ? y + h * (y - foot) : y + h;
        const iron = r > 1.05 ? smooth(sin(b * 4 + phase * 3), 0.45, 0.95) * 0.5 : 0;
        point(
          x + rx * s * (r + out) * cos(b),
          Y,
          z + rz * s * (r + out) * sin(b),
          mix(c, 0xc7683c, iron),
          k * (r > 1.05 ? 0.7 + 0.36 * rib : 1),
        );
      }
    for (let j = 1; j < prof.length; j++) band(start + (j - 1) * n, start + j * n, n);
    let last = start + (prof.length - 1) * n;
    for (const [r, c] of [
      [0.74, 0x3fd6ce],
      [0.48, 0x1fb4cb],
      [0.23, 0x168cb8],
    ]) {
      const q = next();
      for (let j = 0; j < n; j++) {
        const b = (tau * j) / n,
          s = shape(b) * (1 + 0.05 * sin(6 * b + phase) * (1 - r));
        point(x + rx * s * r * cos(b), y - 0.03, z + rz * s * r * sin(b), c, 1 + 0.07 * sin(4 * b + phase));
      }
      band(last, q, n);
      last = q;
    }
    cap(last, n, point(x, y - 0.03, z, 0x137eae));
    // Rising bubbles leave thin bright rings.
    for (let i = 0; i < 4; i++) {
      const a = range(0, tau),
        r = range(0.1, 0.62),
        u = x + rx * r * cos(a),
        v = z + rz * r * sin(a),
        w = range(0.03, 0.09);
      const q = next();
      for (let j = 0; j < 12; j++)
        for (const s of [1, 0.72])
          point(u + w * s * cos((j * tau) / 12), y - 0.022, v + w * s * sin((j * tau) / 12) * 0.9, 0xdcfff2);
      for (let j = 0; j < 12; j++) {
        const m = (j + 1) % 12;
        quad(q + 2 * j, q + 2 * j + 1, q + 2 * m + 1, q + 2 * m);
      }
    }
  }
  {
    // One smooth calcite sheet carries the bowls down to the water.
    const n = 26,
      m = 34,
      q = next();
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const x = 16.02 + (3.55 * i) / n + 0.16 * sin(j * 0.4),
          z = 14.15 + (4.42 * j) / m + 0.1 * sin(i * 0.7);
        const rib = abs(sin(5.1 * x + 0.8 * sin(2 * z))),
          t = max(0, 18.5 - z);
        const step = 0.5 + 0.5 * sin(t * 6.6 + 0.8 * sin(3 * x));
        const side = min(1, (x - 15.95) / 0.5, (19.75 - x) / 0.5);
        const y = -0.09 + (0.1 + 0.35 * t + 0.055 * step + 0.03 * rib) * smooth(side, 0, 0.8);
        point(
          x,
          y,
          z,
          mix(0xd99a62, 0xffe9bd, 0.25 + 0.6 * step * rib + 0.2 * sin(2 * x + z)).lerp(
            color(0x58b7ae),
            1 - smooth(y, -0.02, 0.14),
          ),
          0.8 + 0.24 * rib,
        );
        if (i && j) {
          const k = q + j * (n + 1) + i;
          quad(k - n - 2, k - 1, k, k - n - 1);
        }
      }
  }
  const pools = [
    [18.95, 14.7, 2.42, 0.74, 0.52, 1.1, 0.4],
    [18.05, 15.42, 1.72, 0.62, 0.44, 0.75, 1.9],
    [19.18, 15.72, 1.5, 0.5, 0.38, 0.55, 3.1],
    [17.5, 16.28, 1.15, 0.66, 0.46, 0.3, 2.6],
    [18.62, 16.5, 0.98, 0.56, 0.42, 0.2, 5],
    [17.85, 17.18, 0.68, 0.72, 0.42, -0.08, 0.9],
    [16.75, 17.2, 0.88, 0.44, 0.36, -0.08, 4.2],
    [18.78, 17.42, 0.6, 0.4, 0.34, -0.08, 2.2],
    [17.35, 18.0, 0.32, 0.56, 0.3, -0.08, 3.7],
  ];
  for (const p of pools) basin(...p);
  // Thin films spill from every lip into the bowl or shoal below.
  for (const [x, z, y, low, w] of [
    [18.52, 15.12, 2.42, 1.74, 0.15],
    [17.86, 15.86, 1.72, 1.17, 0.16],
    [19, 16.1, 1.5, 1, 0.11],
    [17.72, 16.74, 1.15, 0.7, 0.17],
    [18.7, 16.94, 0.98, 0.62, 0.12],
    [17.62, 17.62, 0.68, 0.34, 0.17],
    [16.86, 17.58, 0.88, 0.34, 0.12],
    [18.86, 17.8, 0.6, 0.08, 0.13],
    [17.4, 18.33, 0.32, 0.03, 0.19],
  ]) {
    const q = next();
    for (let j = 0; j <= 6; j++)
      for (let i = 0; i <= 6; i++) {
        const t = j / 6,
          u = i / 3 - 1;
        point(
          x + u * w * (1 + 0.24 * t),
          y + 0.022 - (y - low) * t * t - 0.015 * abs(u),
          z + 0.17 * sqrt(t) * (1 - 0.2 * u * u) + 0.03,
          mix(i % 2 ? 0xe9fff4 : 0x7be3da, 0xffffff, t * t * 0.55),
          i % 2 ? 1.05 : 0.94,
        );
        if (i && j) {
          const k = q + 7 * j + i;
          quad(k - 8, k - 1, k, k - 7);
        }
      }
    for (let i = 0; i < 5; i++)
      fleck(
        x + jitter(w * 1.3),
        low + 0.018,
        z + 0.24 + jitter(0.05),
        range(0.025, 0.07),
        range(0.012, 0.03),
        jitter(0.4),
        0xf4fffa,
      );
  }
  // Warm-water ferns and flowers crowd the spring's edge.
  for (const [x, z, r, c] of [
    [19.72, 14.9, 0.4, 0xff6b8c],
    [17.38, 15.2, 0.42, 0xffb13d],
    [16.72, 16.4, 0.36, 0xff6b8c],
    [19.55, 16.45, 0.34, 0xffb13d],
    [17.02, 15.86, 0.3, 0xff5843],
    [19.42, 17.25, 0.27, 0xff6b8c],
  ])
    rosette(x, max(0.04, groundAt(x, z) - 0.02), z, r, true, c);

  // Hollows with a named event are possible hideaways: a dark, framed
  // cleft in the south face of its own little island.
  function cleft(x, z) {
    let front = z + 0.5;
    const base = crownTiers.filter((t) => t.id === mark[x + z * width] && t.tier === 0)[0];
    for (let k = 0; k < 30 && base && base.field(x, front) < 0; k++) front -= 0.03;
    front += 0.21;
    const n = 32,
      q = next();
    const prof = [
      [1.78, -0.24, 0x9a6852, 0.8],
      [1.66, -0.02, 0xb97d58, 0.94],
      [1.42, 0.09, 0xd8a06c, 1],
      [1.16, 0.07, 0xe6b880, 1.04],
      [1.0, 0.0, 0x7d5348, 0.8],
      [0.95, -0.04, 0x3a3247, 0.9],
    ];
    for (const [r, dz, c, k] of prof)
      for (let j = 0; j <= n; j++) {
        const t = (PI * j) / n,
          rib = abs(sin(3.5 * t + x)),
          out = r > 1.1;
        const w = 1 + (out ? 0.11 * (rib - 0.5) + 0.05 * sin(5 * t + z) : 0),
          foot = (1 - sin(t)) ** 3;
        point(
          x + (0.33 * r * w + 0.06 * foot * (r - 1)) * cos(t),
          -0.04 + 0.6 * (1 + (r - 1) * 0.8) * w * sin(t) ** 0.7,
          front + dz + 0.05 * foot * (out ? 1 : 0),
          mix(c, tideline, 0.35 * (1 - smooth(sin(t), 0.0, 0.35))),
          k * (out ? 0.72 + 0.36 * rib : 1),
        );
      }
    for (let j = 1; j < prof.length; j++)
      for (let i = 1; i <= n; i++) {
        const k = q + j * (n + 1) + i;
        quad(k - n - 2, k - n - 1, k, k - 1);
      }
    const mid = point(x, 0.15, front - 0.045, 0x1c2138);
    for (let i = 1; i <= n; i++)
      tri(q + (prof.length - 1) * (n + 1) + i - 1, mid, q + (prof.length - 1) * (n + 1) + i);
    // A cushion of flowers on the brow and dry grass at the feet.
    rosette(x - 0.2, 0.86, front - 0.12, 0.2, true, 0xffb13d);
    rosette(x + 0.23, 0.8, front - 0.1, 0.15);
    for (const s of [-1, 1]) oats(x + s * 0.58, 0.03, front + 0.05, 0.15);
  }
  for (const { x, z } of map.signs) cleft(x, z);

  // ---- The terraces ----
  // Weather-bitten pinnacles stand exactly where the cartridge draws them.
  function hoodoo(x, z, size, k) {
    const y = groundAt(x, z);
    if (y < 0) return;
    const roomy = crown(x, z - 0.2) - y;
    const h = min(1.55 * size, max(0.3, roomy)),
      n = 20,
      base = next(),
      lean = 0.1 * sin(k * 2);
    const prof = [
      [-0.12, 1.12],
      [0.05, 0.93],
      [0.22, 0.69],
      [0.4, 0.72],
      [0.47, 0.54],
      [0.62, 0.56],
      [0.7, 0.42],
      [0.76, 0.58],
      [0.88, 0.55],
      [0.97, 0.34],
      [1, 0.14],
    ];
    for (const [t, r] of prof)
      for (let j = 0; j < n; j++) {
        const b = (tau * j) / n,
          rib = abs(sin(b * 3 + k + 0.3 * t)),
          R = 0.62 * size * r * (0.88 + 0.17 * rib) * (1 + 0.08 * cos(2 * b + k));
        const Y = y + h * t + 0.03 * sin(2 * b + k);
        const c = stoneHue(Y + 0.3, x + k, z).lerp(
          color(turfB),
          smooth(t, 0.86, 0.96) * smooth(sin(k * 3), -0.4, 0.4) * 0.9,
        );
        point(x + lean * t + R * cos(b), Y, z + R * sin(b), c, 0.63 + 0.42 * rib);
      }
    for (let j = 1; j < prof.length; j++) band(base + (j - 1) * n, base + j * n, n);
    cap(base + (prof.length - 1) * n, n, point(x + lean, y + h * 1.03, z, chalk));
    for (let j = 0; j < 4; j++) {
      const a = k + j * 1.7,
        r = 0.68 * size,
        X = x + r * cos(a),
        Z = z + r * sin(a),
        Y = groundAt(X, Z);
      if (Y > 0 && crown(X, Z) - Y > 0.25)
        stone(
          X,
          Y - 0.05,
          Z,
          range(0.13, 0.23) * size,
          range(0.12, 0.25),
          range(0.12, 0.2) * size,
          a,
          pick(warm),
          j === 1,
          7,
        );
    }
  }
  const teeth = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++)
      if (tile(x, z) === 0x93 && tile(x + 1, z) === 0x94) teeth.push([x + 0.5, z + 0.5]);
  teeth.forEach(([x, z], k) => hoodoo(x, z, range(0.92, 1.24), k + 1));
  for (const [x, z, s, lean] of [
    [23.2, 4.3, 1.05, -0.4],
    [24.9, 5.8, 1.2, 0.4],
    [30.4, 6.1, 1, -0.4],
    [35.7, 6.8, 0.95, 0.45],
    [20.9, 9.2, 1.15, -0.55],
    [27.6, 9.9, 1.25, 0.35],
    [31.2, 11.4, 1.05, 0.5],
    [25.9, 14.2, 1.15, -0.35],
    [32.6, 15.9, 0.95, 0.5],
    [20.1, 12.4, 0.95, -0.4],
    [26.6, 18.4, 0.95, 0.35],
    [33.6, 19.4, 0.9, 0.4],
    [24.6, 1.6, 1, -0.3],
    [30.2, 1.4, 1.1, 0.3],
    [58.1, 22.6, 0.95, -0.45],
    [59.7, 22.4, 0.85, 0.4],
    [1.1, 28.6, 0.9, 0.35],
    [7.2, 38.4, 0.85, -0.4],
    [10.9, 38.9, 0.75, 0.4],
  ]) {
    const y = groundAt(x, z);
    if (y < 0.4 || crown(x, z - 0.5) < y + 2.5 * s) continue;
    palm(x, y - 0.06, z, s, lean);
  }
  for (let z = -3; z < height; z += 0.31)
    for (let x = -0.4; x < width; x += 0.31) {
      const X = x + jitter(0.14),
        Z = z + jitter(0.14),
        y = groundAt(X, Z);
      if (y < 0.3 || (springFall(X, Z) < 9 && X > 16)) continue;
      const g = turf(X, Z) - 0.02 * y;
      const free = min(1, crown(X, Z) - y + 0.25);
      if (g > 0.42 && random() < 0.62) oats(X, y - 0.01, Z, range(0.09, 0.2));
      else if (g <= 0.42 && random() < 0.13)
        stone(
          X,
          y - 0.03,
          Z,
          range(0.04, 0.12),
          range(0.04, 0.11),
          range(0.04, 0.1),
          range(0, tau),
          pick(warm),
          false,
          6,
        );
      if (free > 0.4 && random() < (g > 0.42 ? 0.1 : 0.035))
        rosette(
          X,
          y - 0.02,
          Z,
          range(0.17, 0.37),
          random() < 0.5,
          pick([0xff5843, 0xffb13d, 0xfff0cc, 0xff6b8c]),
        );
    }

  // ---- On the bars and the flats ----
  const spots = map.events.map((e) => [e.x, e.z]);
  const vacant = (x, z, r = 0.62) => spots.every(([u, v]) => hypot(x - u, z - v) > r);
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (solid(x, z)) continue;
      if (zone(x, z) === SAND) {
        for (let j = 0; j < 17; j++) {
          const u = x + jitter(0.49),
            v = z + jitter(0.49),
            w = range(0.012, 0.06);
          if (beach(u, v) < -0.06 && cliffs(u, v) > 0.05)
            fleck(
              u,
              0.049,
              v,
              w,
              0.63 * w,
              random() * PI,
              pick([0xd69968, 0xffdda0, 0xffe4ad, 0xe8b174, 0xfff0cc]),
            );
        }
        if (random() < 0.3 && vacant(x, z))
          shell(x + jitter(0.36), 0.056, z + jitter(0.36), range(0.07, 0.15), random() * tau, random() < 0.4);
        if (random() < 0.3) {
          const u = x + jitter(0.4),
            v = z + jitter(0.4);
          if (vacant(u, v) && cliffs(u, v) < 0.6) oats(u, 0.03, v, range(0.09, 0.19));
        }
      } else if (zone(x, z) === SHOAL && !(x === door.x && z <= door.z + 1)) {
        if (random() < 0.17 && vacant(x, z))
          shell(
            x + jitter(0.35),
            0.052,
            z + jitter(0.35),
            range(0.06, 0.13),
            random() * tau,
            random() < 0.55,
          );
        if (random() < 0.22) {
          // Anemones and short weed root in the joints.
          const u = x + jitter(0.42),
            v = z + jitter(0.42),
            c = pick([0xff7a9a, 0xffa64d, 0xc77be0, 0x59c27a]);
          if (vacant(u, v))
            for (let j = 0; j < 9; j++) {
              const a = j * 2.4,
                r = range(0.03, 0.07);
              stem(
                [u, 0.0, v],
                [u + r * cos(a), range(0.04, 0.085), v + r * sin(a)],
                0.012,
                0.009,
                mix(c, 0x2a6b72, 0.5),
                c,
                4,
              );
            }
        }
        if (random() < 0.12) {
          const u = x + jitter(0.4),
            v = z + jitter(0.4),
            w = range(0.05, 0.11);
          if (vacant(u, v))
            stone(u, 0.0, v, w, w * 0.6, w * 0.8, range(0, tau), pick(slate), random() < 0.5, 7);
        }
      }
    }

  // Deal the shared surfaces into culling cells, keeping their normals.
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: T.DoubleSide });
  sheets.forEach(({ p, c, i }, kind) => {
    const whole = new T.BufferGeometry();
    whole.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    whole.setIndex(i);
    whole.computeVertexNormals();
    const normals = whole.attributes.normal.array,
      cells = new Map();
    for (let k = 0; k < i.length; k += 3) {
      const mx = (p[3 * i[k]] + p[3 * i[k + 1]] + p[3 * i[k + 2]]) / 3,
        mz = (p[3 * i[k] + 2] + p[3 * i[k + 1] + 2] + p[3 * i[k + 2] + 2]) / 3;
      const far = mx < -1 || mx > width || mz < -9 || mz > height,
        s = far ? 15 : 5;
      const id = [far, floor((mx + 0.5) / s), floor((mz + 0.5) / s)].join();
      if (!cells.has(id)) cells.set(id, { p: [], n: [], c: [], i: [], seen: new Map() });
      const g = cells.get(id);
      for (let j = 0; j < 3; j++) {
        const v = i[k + j];
        if (!g.seen.has(v)) {
          g.seen.set(v, g.p.length / 3);
          for (let a = 0; a < 3; a++) {
            g.p.push(p[3 * v + a]);
            g.n.push(normals[3 * v + a]);
            g.c.push(c[3 * v + a]);
          }
        }
        g.i.push(g.seen.get(v));
      }
    }
    for (const { p: P, n: N, c: C, i: I } of cells.values()) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(C, 3));
      g.setIndex(I);
      const mesh = new T.Mesh(g, material);
      mesh.name = kind ? "Route 125 • sandbars" : "Route 125 • fluted shoals";
      mesh.userData.fieldMaterial = kind;
      mesh.castShadow = !kind;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  });
}
