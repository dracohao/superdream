// Route 134 • black reefs over the Sealed Chamber
export const name = "Route 134";
// Two swimmers keep to the deep water. Everyone else stands on the slab
// flats and the sand bar. Both item balls stay live objects.
export const actors = { 1: 3, 2: 7, 3: 2, 4: 8, 5: 3, 6: 4, 7: 2, 8: 1, 9: 3 };

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = {
  kind: "beach",
  firm: () => () => true,
  sand: (map) => map.solid,
  bank: () => () => false,
  // The race folds north around the basalt stair above the dive pool.
  // Paint the existing sea mesh, with the convex lip downstream.
  froth(x, z) {
    const lip = (across, along, span) => {
      const t = across / span;
      return Math.max(0, 1 - t * t) * Math.max(0, 1 - 4 * Math.abs(along + 0.34 * t * t));
    };
    return Math.max(
      lip(z - 20.46, 55.25 - x, 0.98),
      lip(x - 37.4, 21.85 - z, 0.78),
      lip(x - 35.5, 20.9 - z, 0.94),
      0.74 * lip(x - 33.54, 19.87 - z, 0.88),
    );
  },
};

export default function route134(brush) {
  const { T, root, map, random } = brush;
  const { width, height, tile, solid } = map;
  const { PI, sin, cos, abs, min, max, floor, round, hypot, sqrt, exp, atan2 } = Math;
  const { smoothstep: smooth, lerp, clamp } = T.MathUtils;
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
      .lerp(color(b), clamp(t, 0, 1));
  const milk = 0xe6fff8,
    fizz = 0x9af0ea,
    mint = 0x53d9d8;

  // The route supplies its whole floor. No meadow grows through the sea.
  if (brush.terrain) brush.terrain = () => {};

  // Two welded surfaces: scenery, and ground that takes the foot shadows.
  // Normals are shared over the full map, then the triangles are dealt
  // into the field's five-tile culling cells.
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
    const q = point(x - u * w, y, z - v * w, c, 0.86);
    point(x - v * d - 0.22 * u * w, y, z + u * d - 0.22 * v * w, c);
    point(x + u * w, y, z + v * w, c, 0.92);
    point(x + v * d + 0.15 * u * w, y, z - u * d + 0.15 * v * w, c, 1.09);
    tri(q, q + 1, q + 2);
    tri(q, q + 2, q + 3);
  }
  function drop(x, y, z, r, c) {
    const k = point(x + r * 0.59, y - r, z, c, 0.74);
    point(x + r, y, z, c);
    point(x - r * 1.46, y + r, z, c, 1.25);
    point(x, y, z + r * 0.83, c);
    tri(k, k + 1, k + 2);
    tri(k, k + 3, k + 1);
    tri(k + 1, k + 3, k + 2);
    tri(k + 2, k + 3, k);
  }

  // ---- What the cartridge says about every cell ----
  const SEA = 0,
    SHOAL = 1,
    SAND = 2,
    KNOB = 3,
    SKERRY = 4,
    STACK = 5,
    MESA = 6;
  // The nearest six columns of Slateport and Route 133, so shelves and
  // reefs run on through both seams.
  const west = Array.from({ length: height }, (_, z) => (z > 39 ? ".....#" : "......"));
  const east = [
    "....##",
    "##..##",
    "####..",
    "..##..",
    "......",
    "......",
    "......",
    "......",
    "....ss",
    "....##",
    "...s##",
    "...###",
    "..s###",
    "..s###",
    "..s###",
    "..ssss",
    "....ss",
    ...Array(9).fill("......"),
    ...Array(7).fill("s....."),
    "......",
    "......",
    "......",
    "##....",
    "##....",
    "..####",
    "..####",
  ];
  // Route 131 is where the wave phases start, two maps further east.
  const home = width + 80 + 80 + 20;
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const land = new Uint8Array(width * height),
    deep = new Uint8Array(width * height);
  const flow = new Float32Array(width * height * 2);
  const skerries = [],
    stacks = [],
    knobs = [];
  // Metatile behaviours 0x50...0x53. Everything else that surfs lies still.
  const headings = [
    [1, 0],
    [-1, 0],
    [0, -1],
    [0, 1],
  ];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = tile(x, z),
        k = x + z * width;
      // Crowns of the larger reefs are unreachable but not marked solid.
      if (solid(x, z) || [0x71, 0xbe].includes(t)) {
        land[k] = [0x150, 0x151, 0x158, 0x159].includes(t) ? SKERRY : t === 0x194 ? KNOB : MESA;
        if (t === 0x150) skerries.push([x + 0.5, z + 0.5]);
        if (t === 0x194) knobs.push([x, z]);
      } else {
        land[k] = t === 0x124 ? SAND : map.water(x, z) ? SEA : SHOAL;
        deep[k] = t === 0x147 || t === 0x156;
        const push = headings[map.behavior(x, z) - 0x50];
        if (push) flow.set(push, 2 * k);
      }
    }
  // Free-standing brown rocks are two tiles square, some of them three
  // deep on the southern shoal.
  const stone4 = (x, z) =>
    solid(x, z) &&
    [
      [0x175, 0x176, 0x17d, 0x17e],
      [0x15e, 0x15f, 0x16e, 0x16f],
      [0x15e, 0x15f, 0x166, 0x167],
      [0x166, 0x167, 0x16e, 0x16f],
    ].some((q) =>
      q.every(
        (t, i) => x + (i & 1) < width && z + (i >> 1) < height && tile(x + (i & 1), z + (i >> 1)) === t,
      ),
    );
  const alone = (x, z, w, d) => {
    for (let j = z - 1; j <= z + d; j++)
      for (let i = x - 1; i <= x + w; i++) {
        const out = (i < x || i >= x + w) !== (j < z || j >= z + d);
        if (
          out &&
          inside(i, j) &&
          land[i + j * width] === MESA &&
          !(tile(i, j) >= 0x175 && tile(i, j) <= 0x17e && tile(i, j) !== 0x17b)
        )
          return false;
      }
    return true;
  };
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (land[x + z * width] !== MESA || !stone4(x, z)) continue;
      const d = stone4(x, z + 1) ? 3 : 2;
      if (!alone(x, z, 2, d)) continue;
      for (let j = z; j < z + d; j++) for (const i of [x, x + 1]) land[i + j * width] = STACK;
      if (d === 3) stacks.push([x + 0.5, z + 1.55, 1.56, 1], [x + 0.42, z + 0.42, 0.8, 0.8]);
      else stacks.push([x + 0.5, z + 0.5, 0, 1]);
    }
  const zone = (x, z) => {
    if (z < 0 || z >= height) return SEA;
    if (x >= 0 && x < width) return land[x + z * width];
    const s = x < 0 ? west[z][clamp(6 + x, 0, 5)] : east[z][clamp(x - width, 0, 5)];
    return s === "#" ? SKERRY : s === "s" ? SHOAL : SEA;
  };
  const isDeep = (x, z) =>
    z >= 0 &&
    z < height &&
    (x < width ? x >= 0 && deep[x + z * width] : east[z][clamp(x - width, 0, 5)] === "D");
  const near8 = (x, z, want) =>
    [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, -1],
      [1, -1],
      [-1, 1],
    ].some(([u, v]) => zone(x + u, z + v) === want);

  // Signed distance to a set of tiles, negative inside, on a half-tile
  // lattice. Interpolation keeps every colour continuous.
  const pad = 6,
    res = 2,
    stride = (width + pad * 2) * res + 1,
    rows = (height + pad * 2) * res + 1;
  function distanceField(test) {
    const near = spread(test),
      far = spread((x, z) => !test(x, z));
    const d = near.map((v, k) => (v > 0 ? v : -far[k]));
    return (x, z) => {
      const X = clamp((x + pad) * res, 0, stride - 1.001),
        Z = clamp((z + pad) * res, 0, rows - 1.001),
        i = floor(X),
        j = floor(Z);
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
    const d = new Float32Array(stride * rows).fill(6.5);
    for (let z = -pad; z < height + pad; z++)
      for (let x = -pad; x < width + pad; x++) {
        if (!test(x, z)) continue;
        for (let j = max(0, (z - 6 + pad) * res); j <= min(rows - 1, (z + 6 + pad) * res); j++)
          for (let i = max(0, (x - 6 + pad) * res); i <= min(stride - 1, (x + 6 + pad) * res); i++) {
            const a = max(0, abs(i / res - pad - x) - 0.5),
              b = max(0, abs(j / res - pad - z) - 0.5);
            d[i + j * stride] = min(d[i + j * stride], hypot(a, b));
          }
      }
    return d;
  }
  const rocky = distanceField((x, z) => zone(x, z) >= SKERRY);
  const cliffs = distanceField((x, z) => zone(x, z) === MESA);
  const basin = distanceField(isDeep);
  const flats = distanceField((x, z) => {
    const t = zone(x, z);
    return (
      t === SHOAL ||
      t === SAND ||
      t === KNOB ||
      ((t === MESA || (t === STACK && z > 20)) && (near8(x, z, SHOAL) || near8(x, z, SAND)))
    );
  });
  const strands = distanceField((x, z) => zone(x, z) === SAND || (zone(x, z) === MESA && near8(x, z, SAND)));
  const soften = (f, r) => (x, z) =>
    0.4 * f(x, z) + 0.15 * (f(x + r, z) + f(x - r, z) + f(x, z + r) + f(x, z - r));
  const scallop = (x, z) =>
    0.075 * sin(2.3 * x + 1.1 * sin(1.7 * z)) + 0.06 * cos(2.9 * z - 0.8 * x) + 0.03 * sin(6.1 * x + 4.7 * z);
  const flatSoft = soften(flats, 0.4),
    sandSoft = soften(strands, 0.4),
    cliffSoft = soften(cliffs, 0.3);
  // Both are positive on the bar and negative out in the water.
  const bank = (x, z) => 0.12 - flatSoft(x, z) + scallop(x, z);
  const dry = (x, z) => 0.1 - sandSoft(x, z) + scallop(x + 3, z);
  // The waterline of every rock. Two-tile rocks are round, not square.
  const rounds = [
    ...skerries.map(([x, z]) => [x, z, 1.03]),
    ...stacks.map(([x, z, , s]) => [x, z, 1.02 * s]),
    ...knobs.map(([x, z]) => [x, z, 0.42]),
  ];
  const rim = (x, z) => {
    let d = cliffSoft(x, z) + 0.03;
    for (const [u, v, r] of rounds) if (abs(u - x) < 7 && abs(v - z) < 7) d = min(d, hypot(x - u, z - v) - r);
    return d;
  };

  // Wave phases continue from Route 131, so the colours meet at the seam.
  const wind = (x, z) => {
    x -= home;
    return (
      0.51 * sin(3.8 * z + 1.2 * x + 1.6 * sin(0.9 * x - 0.7 * z)) +
      0.31 * sin(7.4 * z - 1.62 * x + 0.7 * cos(2.75 * x + z)) +
      0.18 * cos(11.2 * z + 3.1 * x + 1.4 * cos(x + z))
    );
  };
  const drift = (x, z) => {
    x -= home;
    return (
      0.6 * sin(0.48 * x - z * 0.83 + 1.27 * cos(0.72 * x + 0.35 * z)) +
      0.4 * cos(1.36 * x + 1.58 * z + 1.7 * cos(0.77 * z - x))
    );
  };
  const surface = (x, z) => 0.009 + 0.012 * wind(x, z);

  // ---- The streams ----
  // Blend the tile headings into one field, then turn it aside at each
  // rock and bar so that every line below parts around the reefs.
  const stream = new Float32Array(width * height * 2);
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      let a = 0,
        b = 0,
        sum = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const u = clamp(x + i, 0, width - 1),
            v = clamp(z + j, 0, height - 1),
            t = zone(u, v);
          if (t !== SEA) continue;
          const w = i || j ? (i && j ? 0.05 : 0.13) : 1;
          a += w * flow[2 * (u + v * width)];
          b += w * flow[2 * (u + v * width) + 1];
          sum += w;
        }
      if (sum) stream.set([a / sum, b / sum], 2 * (x + z * width));
    }
  function current(x, z) {
    const u = clamp(x, 0, width - 1.001),
      v = clamp(z, 0, height - 1.001),
      i = floor(u),
      j = floor(v),
      k = 2 * (i + j * width),
      s = u - i,
      t = v - j;
    const at = (o) =>
      lerp(
        lerp(stream[k + o], stream[k + 2 + o], s),
        lerp(stream[k + 2 * width + o], stream[k + 2 * width + 2 + o], s),
        t,
      );
    let a = at(0),
      b = at(1);
    if ((a || b) && rocky(x, z) < 1.2) {
      const r = rim(x, z);
      if (r < 0.9) {
        const e = 0.08,
          gx = rim(x + e, z) - rim(x - e, z),
          gz = rim(x, z + e) - rim(x, z - e),
          g = hypot(gx, gz) || 1;
        const into = -(a * gx + b * gz) / g;
        if (into > 0) {
          const q = (into * smooth(-r, -0.9, -0.15)) / g;
          a += gx * q;
          b += gz * q;
        }
      }
    }
    return [a, b, hypot(a, b)];
  }
  // Route 133 draws its own speckles first from its map seed. Drawing the
  // same ones here carries every streak of the current across the seam.
  let speck = 30907 + 48 * 961;
  const lattice = Float32Array.from(
    { length: 4096 },
    () => (speck = (speck * 16807) % 2147483647) / 2147483647,
  );
  function mottle(x, z) {
    const i = floor(x),
      j = floor(z),
      s = x - i,
      t = z - j;
    const at = (u, v) => lattice[(u & 63) + 64 * (v & 63)];
    const a = s * s * (3 - 2 * s),
      b = t * t * (3 - 2 * t);
    return lerp(lerp(at(i, j), at(i + 1, j), a), lerp(at(i, j + 1), at(i + 1, j + 1), a), b);
  }
  // Smear a speckle field along the stream. Light and shadow draw out in
  // the direction of travel and vanish in the still water.
  function lanes(x, z) {
    let sum = 0,
      n = 0;
    for (const side of [-1, 1]) {
      let u = x,
        v = z;
      for (let i = 0; i < 8; i++) {
        const [a, b, speed] = current(u, v);
        if (speed < 0.12) break;
        u += (side * 0.27 * a) / speed;
        v += (side * 0.27 * b) / speed;
        sum += mottle((u - width) * 2.5, v * 2.5) + 0.5 * mottle((u - width) * 1.1 + 9, v * 1.1);
        n++;
      }
    }
    return n ? (sum / n - 0.75) * 4.2 : 0;
  }

  // Rocks and quays in the town's last four columns.
  const wharf = {
    5: "..##",
    6: "####",
    7: "##..",
    13: "##..",
    14: "##..",
    15: "####",
    16: "####",
    17: "#...",
    18: "#...",
    23: "#...",
    24: "#...",
    25: "#...",
    26: "#...",
    27: "#...",
    28: "#...",
    29: "#...",
    30: "#...",
    33: "###.",
    34: "###.",
    37: "###.",
    38: "###.",
    39: "###.",
  };
  function harbour(x, z) {
    const u = x + 40,
      w = 0.46 * sin(2.7 * z + u + sin(3 * u)) + 0.31 * cos(6.7 * z - 1.45 * u) + 0.23 * sin(11 * z + 3 * u);
    let shore = 3.5;
    for (let j = max(0, floor(z) - 3); j <= min(39, z + 4); j++)
      [...(wharf[j] ?? "")].forEach((t, i) => {
        if (t === "#") shore = min(shore, hypot(max(0, abs(x + 4 - i) - 0.5), max(0, abs(z - j) - 0.5)));
      });
    const c = mix(0x2479b9, 0x18b9bd, 0.31 + 0.25 * sin(u * 0.75 + z * 0.39) + 0.19 * w)
      .lerp(color(0x42d4c1), 1 - smooth(shore + w * 0.26, 0, 2.46))
      .lerp(color(0xb2f2d7), 0.83 * (1 - smooth(shore, 0, 0.68)));
    c.multiplyScalar(0.989 + 0.151 * w + 0.036 * sin(17 * z + 5 * u));
    // The town draws its sea with the ground shader, which lights warmer.
    return c.setRGB(1.6 * c.r + 0.012, 1.17 * c.g, 1.04 * c.b);
  }
  // Trace one level of a field and hand out evenly spaced knots with
  // outward normals. The foam and the wet edge follow the same line.
  function contour(field, box, draw, step = 0.2, pace = 0.17) {
    const [x0, z0, x1, z1] = box,
      nx = round((x1 - x0) / step),
      nz = round((z1 - z0) / step);
    const grid = new Float32Array((nx + 1) * (nz + 1));
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) grid[i + j * (nx + 1)] = field(x0 + i * step, z0 + j * step) || 1e-6;
    const links = new Map(),
      id = (i, j, side) => 2 * (i + j * (nx + 1)) + side;
    const place = (k) => {
      const side = k % 2,
        q = (k - side) / 2,
        i = q % (nx + 1),
        j = floor(q / (nx + 1));
      const a = grid[q],
        b = grid[side ? q + nx + 1 : q + 1],
        t = a / (a - b);
      return [x0 + step * (i + (side ? 0 : t)), z0 + step * (j + (side ? t : 0))];
    };
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const q = i + j * (nx + 1),
          v = [grid[q], grid[q + 1], grid[q + nx + 2], grid[q + nx + 1]];
        const e = [id(i, j, 0), id(i + 1, j, 1), id(i, j + 1, 0), id(i, j, 1)],
          cut = [];
        for (let s = 0; s < 4; s++) if (v[s] > 0 !== v[(s + 1) % 4] > 0) cut.push([e[s], v[s] > 0]);
        for (let s = 0; s < cut.length; s += 2)
          links.set(...(cut[s][1] ? [cut[s][0], cut[s + 1][0]] : [cut[s + 1][0], cut[s][0]]));
      }
    const heads = new Set(links.keys());
    for (const n of links.values()) heads.delete(n);
    while (links.size) {
      // Lines that leave through the box start at their open end.
      let first = links.keys().next().value;
      for (const h of heads) {
        heads.delete(h);
        if (links.has(h)) {
          first = h;
          break;
        }
      }
      const raw = [];
      let k = first;
      while (links.has(k)) {
        raw.push(place(k));
        const n = links.get(k);
        links.delete(k);
        k = n;
      }
      raw.push(place(k));
      if (raw.length < 6) continue;
      const loop = [];
      let need = 0;
      for (let i = 1; i < raw.length; i++) {
        const [a, b] = raw[i - 1],
          [c, d] = raw[i],
          len = hypot(c - a, d - b);
        while (need < len) {
          loop.push([lerp(a, c, need / len), lerp(b, d, need / len)]);
          need += pace;
        }
        need -= len;
      }
      if (k === first) loop.push(loop[0]);
      const closed = k === first,
        m = closed ? loop.length - 1 : loop.length;
      for (let pass = 0; pass < 4; pass++) {
        const old = loop.map((p) => [...p]);
        for (let i = closed ? 0 : 1; i < (closed ? m : m - 1); i++)
          for (const a of [0, 1])
            loop[i][a] = 0.5 * old[i][a] + 0.25 * (old[(i + 1) % m][a] + old[(i + m - 1) % m][a]);
        if (closed) loop[m] = loop[0];
      }
      const knots = loop.map(([x, z]) => {
        const e = 0.15,
          gx = field(x + e, z) - field(x - e, z),
          gz = field(x, z + e) - field(x, z - e),
          g = hypot(gx, gz) || 1;
        return { x, z, nx: -gx / g, nz: -gz / g };
      });
      for (let i = 1; i < knots.length; i++) draw(knots[i - 1], knots[i], i);
    }
  }
  // Extrude a cross-section, written from the shore out, along one step.
  function strip(a, b, profile) {
    if (min(a.x, b.x) < -0.48 || max(a.x, b.x) > width - 0.52) return;
    const up = (b.z - a.z) * a.nx - (b.x - a.x) * a.nz > 0,
      k = next();
    for (const p of up ? [a, b] : [b, a])
      for (const [off, y, tint, light] of profile(p))
        point(p.x + off * p.nx, y, p.z + off * p.nz, tint, light);
    const n = (next() - k) / 2;
    for (let j = k; j < k + n - 1; j++) quad(j, j + n, j + n + 1, j + 1);
  }

  // ---- One clean set of lines for each current ----
  const open = (x, z) =>
    x > -0.42 && z > -0.45 && x < width - 0.62 && z < height - 0.6 && rim(x, z) > 0.32 && bank(x, z) < -0.3;
  const lined = new Map(),
    arrows = [],
    grain2 = 1.1;
  const crowd = (x, z, r) => {
    const i = floor(x / grain2),
      j = floor(z / grain2);
    for (let v = j - 1; v <= j + 1; v++)
      for (let u = i - 1; u <= i + 1; u++)
        for (const p of lined.get(u + 1000 * v) ?? []) if (hypot(p[0] - x, p[1] - z) < r) return true;
    return false;
  };
  function trace(x, z, ahead, behind, room = 0) {
    const go = (len, side) => {
      const path = [];
      let u = x,
        v = z;
      for (let s = 0; s < len; s += 0.15) {
        const [a, b, speed] = current(u, v);
        if (speed < 0.35) break;
        u += (side * 0.15 * a) / speed;
        v += (side * 0.15 * b) / speed;
        if (!open(u, v) || (room && crowd(u, v, room))) break;
        path.push([u, v]);
      }
      return path;
    };
    return [...go(behind, -1).reverse(), [x, z], ...go(ahead, 1)];
  }
  // A low filament with a blue lee: hair-fine upstream, fuller where it
  // runs out, and close to the colour of the water it rides on.
  function ribbon(path, w, tint, y, lee = true) {
    const n = path.length - 1;
    if (n < 3) return;
    const k = next(),
      m = lee ? 4 : 3;
    path.forEach(([x, z], i) => {
      const [u, v] = path[max(0, i - 1)],
        [s, t] = path[min(n, i + 1)],
        len = hypot(s - u, t - v) || 1;
      const px = -(t - v) / len,
        pz = (s - u) / len,
        q = i / n;
      const body =
          w *
          (0.06 + sin(PI * min(1, q * 0.62 + 0.02)) ** 1.3 * sqrt(max(0, 1 - max(0, (q - 0.8) / 0.2) ** 2))),
        h = surface(x, z) + y;
      const c = mix(0x2fb3dc, tint, smooth(q, 0, 0.7));
      point(x - px * body, h, z - pz * body, c, 0.94);
      point(x, h + 0.25 * w, z, c, 1.04);
      point(x + px * body, h, z + pz * body, c, 0.92);
      if (lee) point(x + px * (body * 2.4 + 0.012), h - 0.006, z + pz * (body * 2.4 + 0.012), 0x0f62bd);
      if (i) for (let j = k + i * m - m; j < k + i * m - 1; j++) quad(j, j + 1, j + m + 1, j + m);
    });
  }
  // One foam crescent bowed downstream
  // with tails swept back, over a soft blue hollow.
  function crest(x, z, size) {
    const [a, b, speed] = current(x, z);
    if (speed < 0.6) return false;
    const u = a / speed,
      v = b / speed;
    for (const s of [-1, 0, 1])
      if (!open(x - v * s * 0.5 * size + u * 0.2, z + u * s * 0.5 * size + v * 0.2)) return false;
    const k = next(),
      n = 14,
      tilt = jitter(0.07),
      wob = range(0, tau);
    for (let i = 0; i <= n; i++) {
      const s = (2 * i) / n - 1,
        side = 0.46 * size * s,
        lead = -0.5 * size * abs(s) ** 1.8 + tilt * side;
      const c = (1 - abs(s) ** 2.4) * (0.86 + 0.14 * sin(8 * s + wob)),
        w = size * (0.012 + 0.105 * c);
      const foam = mix(fizz, 0xffffff, smooth(c, 0.2, 0.8));
      for (const [d, h, tint] of [
        [-2.2, 0.018, 0x1a80d2],
        [-1, 0.022, 0x5cd0ea],
        [-0.5, 0.034, foam],
        [0.35, 0.036, foam],
        [0.6, 0.024, 0x3cb9e2],
        [1.7, 0.017, 0x0f60c0],
      ]) {
        const f = lead + d * w;
        point(x + u * f - v * side, surface(x, z) + h + 0.012 * c, z + v * f + u * side, tint);
      }
      if (i) for (let j = k + (i - 1) * 6; j < k + i * 6 - 1; j++) quad(j, j + 6, j + 7, j + 1);
    }
    return true;
  }
  const seeds = [];
  for (let z = -0.3; z < height - 0.5; z += 0.5)
    for (let x = -0.3; x < width - 0.5; x += 0.5) seeds.push([x + jitter(0.22), z + jitter(0.22), random()]);
  seeds.sort((a, b) => a[2] - b[2]);
  for (const [x, z, t] of seeds) {
    if (!open(x, z) || current(x, z)[2] < 0.5 || crowd(x, z, 1.05)) continue;
    const path = trace(x, z, range(1, 2.4), range(1.2, 4.4), 0.42);
    if (path.length < 8) continue;
    for (const [u, v] of path) {
      const k = floor(u / grain2) + 1000 * floor(v / grain2);
      if (!lined.has(k)) lined.set(k, []);
      lined.get(k).push([u, v]);
    }
    const bold = random() < 0.26;
    ribbon(
      path,
      bold ? range(0.026, 0.036) : range(0.012, 0.02),
      bold ? 0xbff6f2 : pick([0x86e4ec, 0x63d2e8, 0x4cc3e6]),
      0.018,
    );
  }
  // Crescents ride in the open lanes between the lines, never on the end
  // of one, and are spaced so that a few always read on screen.
  for (const [x, z] of seeds)
    if (
      open(x, z) &&
      !crowd(x, z, 0.2) &&
      arrows.every(([p, q]) => hypot(p - x, (q - z) * 1.2) > 2.5) &&
      crest(x, z, range(0.5, 0.7))
    ) {
      arrows.push([x, z]);
      // Bubbles drag out behind.
      const [a, b, speed] = current(x, z),
        u = a / speed,
        v = b / speed;
      for (let i = 0; i < 7; i++) {
        const d = range(0.3, 1.1),
          s = jitter(0.24),
          px = x - u * d - v * s,
          pz = z - v * d + u * s;
        if (open(px, pz))
          fleck(
            px,
            surface(px, pz) + 0.024,
            pz,
            range(0.025, 0.07),
            range(0.01, 0.018),
            atan2(v, u),
            pick([milk, fizz]),
          );
      }
    }
  // Two white tails trail downstream of each rock in the race.
  for (const [x, z, r] of rounds) {
    let a = 0,
      b = 0;
    for (let i = 0; i < 8; i++) {
      const c = current(x + (r + 0.9) * cos((i * PI) / 4), z + (r + 0.9) * sin((i * PI) / 4));
      a += c[0] / 8;
      b += c[1] / 8;
    }
    const speed = hypot(a, b);
    if (speed < 0.3 || r < 0.5) continue;
    a /= speed;
    b /= speed;
    for (const side of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const s = side * r * (1.1 + 0.14 * j),
          f = r * (0.42 + 0.45 * j),
          px = x + a * f - b * s,
          pz = z + b * f + a * s;
        if (open(px, pz))
          ribbon(trace(px, pz, 2.6 - 0.5 * j, 0).reverse(), 0.075 - 0.018 * j, j ? fizz : milk, 0.03, false);
      }
  }

  function squiggle(x, z, a, len, bow, w, tint, y) {
    const u = cos(a),
      v = sin(a),
      n = 3 + floor(len * 5),
      k = next();
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        s = len * (t - 0.5),
        h = sin(PI * t),
        d = bow * h + 0.014 * sin(t * 8),
        g = w * (0.08 + h);
      const X = x + u * s - v * d,
        Z = z + v * s + u * d;
      point(X, y, Z, tint, 0.86 + 0.14 * h);
      point(X - v * g, y, Z + u * g, tint, 0.92 + 0.2 * h);
      if (i) quad(k + 2 * i - 2, k + 2 * i - 1, k + 2 * i + 1, k + 2 * i);
    }
  }

  // ---- Basalt ----
  // One cooling sheet split into columns. Every rock, plinth, slab and
  // drowned step on the route is cut from the same irregular lattice, so
  // the joints run on from the reefs into the tide flats and out to sea.
  const pitch = 0.4,
    rowStep = 0.355;
  const noise = (i, j, k) => {
    const s = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
    return s - floor(s);
  };
  const seed = (i, j) => [
    (i + (j & 1) / 2) * pitch + (noise(i, j, 1) - 0.5) * 0.19,
    j * rowStep + (noise(i, j, 2) - 0.5) * 0.17,
  ];
  // A column's cross-section: a square trimmed by each neighbour's bisector.
  function facet(i, j, gap) {
    const [x, z] = seed(i, j);
    let poly = [
      [x - 0.5, z - 0.5],
      [x + 0.5, z - 0.5],
      [x + 0.5, z + 0.5],
      [x - 0.5, z + 0.5],
    ];
    for (let b = -2; b <= 2; b++)
      for (let a = -2; a <= 2; a++) {
        if (!a && !b) continue;
        const [u, v] = seed(i + a, j + b),
          dx = u - x,
          dz = v - z,
          l = hypot(dx, dz),
          d = l / 2 - gap;
        const cut = [],
          side = (p) => ((p[0] - x) * dx + (p[1] - z) * dz) / l - d;
        poly.forEach((p, k) => {
          const q = poly[(k + 1) % poly.length],
            s = side(p),
            t = side(q);
          if (s <= 0) cut.push(p);
          if (s < 0 !== t < 0) cut.push([lerp(p[0], q[0], s / (s - t)), lerp(p[1], q[1], s / (s - t))]);
        });
        poly = cut;
      }
    // Fold slivers into their neighbours.
    return poly.filter((p, k) => {
      const q = poly[(k + 1) % poly.length];
      return hypot(p[0] - q[0], p[1] - q[1]) > 0.045;
    });
  }
  const cells = [];
  for (let j = floor(-14 / rowStep); j < (height + 9) / rowStep; j++)
    for (let i = -3; i < (width + 1) / pitch; i++) {
      const [x, z] = seed(i, j);
      if (x > -0.9 && x < width - 0.1) cells.push({ i, j, x, z, h: -9, lx: 0, lz: 0 });
    }
  const index = new Map(cells.map((c) => [c.i + 4096 * c.j, c]));
  const around = (c) => {
    const o = c.j & 1 ? 0 : -1;
    return [
      [-1, 0],
      [1, 0],
      [o, -1],
      [o + 1, -1],
      [o, 1],
      [o + 1, 1],
    ].map(([a, b]) => index.get(c.i + a + 4096 * (c.j + b)));
  };

  // The camera looks down at 0.76 rad, so a rock may climb 0.95 per tile
  // behind whoever stands to the north of it.
  function crown(x, z) {
    let h = 9;
    for (const u of [-0.55, 0, 0.55]) {
      const X = round(x + u);
      if (X < 0 || X >= width) continue;
      for (let Z = min(height - 1, floor(z + 0.5)); Z >= 0 && z - Z < 9; Z--)
        if (zone(X, Z) < KNOB) {
          h = min(h, 0.3 + 0.93 * max(0, z - Z));
          break;
        }
    }
    return h;
  }
  // Four beds of stone. Red caps for the brown rocks, blue for the grey.
  const RUST = { foot: 0x2c2a3c, low: 0x5d3a3f, mid: 0x8d5748, high: 0xb67a5b, top: 0xd9a37c, rim: 0xf6d2a4 };
  const PLUM = { foot: 0x272b40, low: 0x4b3b4d, mid: 0x745260, high: 0x9a6e69, top: 0xc79a88, rim: 0xefcbb0 };
  const SLATE = {
    foot: 0x16303f,
    low: 0x2f4558,
    mid: 0x4d6478,
    high: 0x72899a,
    top: 0x9bafb7,
    rim: 0xd8e3dc,
  };
  const STEEL = {
    foot: 0x1a3040,
    low: 0x35434f,
    mid: 0x5a6670,
    high: 0x808b8c,
    top: 0xacb4aa,
    rim: 0xe9e8d2,
  };
  const pools = [],
    gardens = [];
  const raise = (c, h, skin, cx, cz, flare = 0) => {
    if (h <= c.h) return;
    const d = hypot(c.x - cx, c.z - cz);
    c.h = h;
    c.skin = skin;
    c.lx = flare * (c.x - cx);
    c.lz = flare * (c.z - cz) * 0.8;
    c.d = d;
  };
  const near = (x, z, r) =>
    cells.filter((c) => abs(c.x - x) < r && abs(c.z - z) < r && hypot(c.x - x, c.z - z) < r);

  // Grey skerries come in four casts: an open fan, a broken stair, a
  // tide pool held in a ring of stubs, and a leaning sheaf.
  skerries.forEach(([x, z], k) => {
    const cast = [0, 2, 1, 3, 2, 0, 1][(k * 3 + floor(z / 7)) % 7],
      a = noise(k, 3, 5) * tau,
      tall = 0.78 + 0.5 * noise(k, 1, 9);
    const skin = noise(k, 8, 1) < 0.62 ? SLATE : STEEL;
    if (cast === 2) pools.push({ x: x - 0.02, z: z + 0.04, r: 0.47, y: 0.27 + 0.12 * noise(k, 4, 4), k });
    for (const c of near(x, z, 0.93)) {
      const u = (c.x - x) * cos(a) + (c.z - z) * sin(a),
        d = hypot(c.x - x, c.z - z),
        n = noise(c.i, c.j, 7);
      const h =
        cast === 0
          ? tall * 1.18 * (1.02 - 0.72 * d ** 1.5) + 0.2 * n
          : cast === 1
            ? tall * (0.62 + 0.62 * u) - 0.12 * d + 0.13 * n
            : cast === 2
              ? d < 0.44
                ? -0.05
                : d < 0.72
                  ? pools.at(-1).y + 0.09 + 0.2 * n + 0.16 * u
                  : 0.1 + 0.18 * n
              : tall * (0.95 - 0.65 * d - 0.3 * abs(u)) + 0.22 * n;
      raise(
        c,
        min(crown(c.x, c.z), max(0.07 + 0.12 * n, h)),
        skin,
        x,
        z,
        cast === 0 ? 0.2 : cast === 3 ? 0.1 : 0.03,
      );
      if (cast === 3) {
        c.lx += 0.12 * cos(a) * c.h;
        c.lz += 0.07 * sin(a) * c.h;
      }
    }
  });
  // Brown stacks: steep bundles that peel open at the head.
  stacks.forEach(([x, z, H, size], k) => {
    const tall = (H || 1.42 + 0.5 * noise(k, 2, 6)) * size,
      a = noise(k, 5, 2) * tau,
      skin = noise(k, 7, 7) < 0.68 ? RUST : PLUM;
    for (const c of near(x, z, 0.97 * size)) {
      const d = hypot(c.x - x - 0.12 * cos(a), c.z - z - 0.12 * sin(a)) / size,
        n = noise(c.i, c.j, 7);
      const h = tall * (1.06 - 0.5 * d - 0.42 * d * d) + 0.24 * (n - 0.4);
      raise(c, min(crown(c.x, c.z), max(0.1 + 0.2 * n, h)), skin, x, z, 0.1 + 0.1 * noise(k, 9, 9));
    }
  });
  // The long reefs keep organ-pipe cliffs to the south and step down to
  // the water on the other sides. Broken stubs crowd the foot.
  const mark = new Int16Array(width * height).fill(-1),
    masses = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (land[x + z * width] !== MESA || mark[x + z * width] >= 0) continue;
      const list = [[x, z]],
        id = masses.length;
      mark[x + z * width] = id;
      for (let q = 0; q < list.length; q++)
        for (let v = -1; v <= 1; v++)
          for (let u = -1; u <= 1; u++) {
            const a = list[q][0] + u,
              b = list[q][1] + v;
            if (!inside(a, b) || land[a + b * width] !== MESA || mark[a + b * width] >= 0) continue;
            mark[a + b * width] = id;
            list.push([a, b]);
          }
      masses.push(list);
    }
  const edgeOf = (x, z) => -cliffSoft(x, z);
  masses.forEach((list, id) => {
    const mx = list.reduce((s, p) => s + p[0], 0) / list.length,
      mz = list.reduce((s, p) => s + p[1], 0) / list.length;
    const wide = max(...list.map((p) => p[0])) - min(...list.map((p) => p[0])) + 1;
    const skin = id % 3 === 1 ? PLUM : RUST,
      peak = wide < 4 ? 2.35 : 1.75;
    for (const c of cells) {
      const X = round(c.x),
        Z = round(c.z);
      if (!inside(X, Z) || mark[X + Z * width] !== id) continue;
      const d = edgeOf(c.x, c.z),
        n = noise(c.i, c.j, 7),
        slow = 0.5 + 0.5 * sin(1.35 * c.x + 0.8 * c.z + id * 2) * cos(0.9 * c.x - 0.7 * c.z);
      if (d < -0.03) continue;
      const south = clearSouth(c.x, c.z);
      let h = peak * (0.3 + 0.62 * smooth(d, 0.05, 1.15) + 0.24 * slow);
      if (south < 1.25) h = max(h, peak * (0.72 + 0.2 * slow));
      // Terraces, each worn a little ragged.
      h = 0.44 * round(h / 0.44 + 0.5 * (n - 0.5)) + 0.17 * (noise(c.i, c.j, 8) - 0.5);
      if ((d < 0.2 && noise(c.i, c.j, 9) < 0.6) || (d < 0.42 && noise(c.i, c.j, 9) < 0.27))
        h = 0.13 + 0.42 * noise(c.i, c.j, 3);
      raise(c, min(crown(c.x, c.z) + 0.04 * n, max(0.1, h)), skin, mx, mz, wide < 4 ? 0.055 : 0);
    }
  });
  function clearSouth(x, z) {
    for (let k = 0; k < 4; k += 0.25)
      if (zone(clamp(round(x), 0, width - 1), round(z + k)) !== MESA) return k;
    return 4;
  }
  // Stubs awash around every foot, inside the foam line.
  for (const c of cells) {
    if (c.h > -1 || c.z < -0.5 || c.z > height - 0.5) continue;
    const X = round(c.x),
      Z = round(c.z);
    if (inside(X, Z) && zone(X, Z) >= SKERRY && rim(c.x, c.z) < -0.06)
      raise(
        c,
        min(crown(c.x, c.z), 0.03 + 0.14 * noise(c.i, c.j, 4)),
        zone(X, Z) === SKERRY ? SLATE : RUST,
        c.x,
        c.z,
      );
  }

  // ---- Beyond the reef line ----
  // Sea arches and fluted towers stand off both open horizons.
  const towers = [];
  for (let k = 0; k < 26; k++) {
    const x = 1.4 + k * 3.02 + 1.3 * (noise(k, 1, 1) - 0.5),
      z = k & 1 ? -3.6 - 2.4 * noise(k, 2, 1) : -7 - 3.4 * noise(k, 2, 1);
    towers.push([
      x,
      z,
      1.05 + 0.75 * noise(k, 3, 1),
      1.9 + 2.2 * noise(k, 4, 1),
      noise(k, 5, 1) < 0.6 ? RUST : SLATE,
    ]);
  }
  for (let k = 0; k < 19; k++)
    towers.push([
      2 + k * 4.1 + noise(k, 1, 2),
      height + 1.7 + 3.2 * noise(k, 2, 2),
      0.9 + 0.5 * noise(k, 3, 2),
      0.8 + 0.9 * noise(k, 4, 2),
      noise(k, 5, 2) < 0.5 ? RUST : SLATE,
    ]);
  const arches = [
    [13.2, -3.3, 3.1, 3.5, RUST],
    [37.4, -3.5, 3.4, 3.9, PLUM],
    [61.6, -3.4, 2.9, 3.3, RUST],
  ];
  const spared = (x, z) => arches.every(([u, v, w]) => abs(x - u) > w + 1.6 || abs(z - v) > 2.4);
  for (const [x, z, r, h, skin] of towers) {
    if (x < r || x > width - 1 - r || !spared(x, z)) continue;
    for (const c of near(x, z, r)) {
      const d = hypot(c.x - x, c.z - z) / r,
        n = noise(c.i, c.j, 7);
      raise(
        c,
        max(0.2, h * (1.03 - 0.45 * d - 0.4 * d ** 4) + 0.5 * (n - 0.5) * (1.2 - d)),
        skin,
        x,
        z,
        0.05,
      );
    }
  }
  for (const [x, z, w, h, skin] of arches)
    for (const c of cells) {
      const u = (c.x - x) / w,
        v = (c.z - z + 0.35 * sin(2 * u)) / (1 + 0.55 * u * u),
        n = noise(c.i, c.j, 7);
      if (abs(u) > 1.12 || abs(v) > 0.82 + 0.18 * n) continue;
      const inner = abs(u) < 0.6 ? h * 0.63 * sqrt(max(0, 1 - (u / 0.6) ** 2)) + 0.16 * n : -9;
      raise(c, h * (1.06 - 0.5 * abs(u) ** 2.6 - 0.22 * v * v) - 0.5 * max(0, -u) + 0.28 * n, skin, x, z);
      if (inner > 0.3) c.y0 = inner;
    }

  // Cut one column. Broad flat faces meet at a narrow worn arris; shallow
  // cross-joints ring the shaft, and the cap is dished or domed.
  function column(c) {
    const { i, j, x, z, h, skin, lx, lz } = c,
      poly = facet(i, j, 0.013),
      m = poly.length;
    if (m < 3) return;
    const ring = [];
    for (let k = 0; k < m; k++) {
      const p = poly[k],
        q = poly[(k + 1) % m];
      for (const t of [0.13, 0.87]) ring.push([lerp(p[0], q[0], t) - x, lerp(p[1], q[1], t) - z]);
    }
    const n = 2 * m,
      beside = around(c),
      low = min(...beside.map((b) => (b ? (b.y0 ? -0.2 : b.h) : -0.2))),
      high = max(...beside.map((b) => b?.h ?? -0.2));
    const y0 = c.y0 ?? max(-0.2, min(low, h) - 0.16),
      tone = 0.9 + 0.2 * noise(i, j, 11),
      hue = noise(i, j, 12);
    const wet = z > -1 && z < height ? 1 : 0.8;
    // Nothing may overhang the lane beside a rock, whatever its lean.
    const X = round(x),
      Z = round(z),
      home = inside(X, Z) && zone(X, Z) >= KNOB,
      lip = 0.09;
    const free = (u, v) => inside(u, v) && zone(u, v) < KNOB;
    const hold = (u, v) => {
      if (!home) return [u, v];
      if (free(X - 1, Z)) u = max(u, X - 0.5 - lip);
      if (free(X + 1, Z)) u = min(u, X + 0.5 + lip);
      if (free(X, Z - 1)) v = max(v, Z - 0.5 - lip);
      if (free(X, Z + 1)) v = min(v, Z + 0.5 + lip);
      const a = u > X + 0.5 ? 1 : u < X - 0.5 ? -1 : 0,
        b = v > Z + 0.5 ? 1 : v < Z - 0.5 ? -1 : 0;
      if (a && b && free(X + a, Z + b)) {
        if (abs(u - X) < abs(v - Z)) u = X + a * 0.5;
        else v = Z + b * 0.5;
      }
      return [u, v];
    };
    const put = (y, r, tint, k) => {
      const s = max(0, y),
        q = next();
      ring.forEach(([a, b], e) => {
        const [u, v] = hold(x + a * r + lx * s, z + b * r + lz * s);
        point(u, y, v, tint, k * (e % 4 < 2 ? 1.03 : 0.97));
      });
      return q;
    };
    const stone = (y) => {
      const g = y + 0.09 * sin(1.7 * x + 1.1 * z);
      return mix(skin.foot, skin.low, smooth(g, 0.02, 0.2 * wet + 0.06))
        .lerp(color(skin.mid), smooth(g, 0.12, 0.5))
        .lerp(color(skin.high), smooth(g / max(0.8, h), 0.42, 1.05))
        .lerp(color(0x2f5a4c), 0.5 * bell((g - 0.13) / 0.09));
    };
    const shade = (y) => tone * (0.6 + 0.4 * smooth((y - min(low, h)) / 0.75, 0, 1));
    let last = put(y0, 1, stone(y0), shade(y0) * 0.8);
    const up = (y, r, tint, k) => {
      const q = put(y, r, tint, k);
      band(last, q, n);
      last = q;
    };
    const step = 0.36 + 0.2 * noise(i, j, 13);
    for (
      let y = y0 + step * (0.4 + noise(i, j, 14));
      y < h - 0.16;
      y += step * (0.75 + 0.6 * noise(i, floor(y * 9), 15))
    ) {
      up(y - 0.022, 1, stone(y), shade(y) * 1.05);
      up(y, 0.955, stone(y), shade(y) * 0.66);
      up(y + 0.02, 1, mix(stone(y), skin.rim, 0.13), shade(y) * 1.08);
    }
    // Neighbours that stand above a cap keep the light off it.
    const lid = tone * (1 - 0.36 * smooth(high - h, 0.1, 0.9)),
      damp = h < 0.24;
    let top = mix(skin.top, skin.high, 0.55 * hue);
    if (damp) top = mix(top, 0x3c6b66, 0.62);
    else if (hue > 0.86) top = mix(top, 0xe8b04a, 0.5);
    else if (hue < 0.17) top = mix(top, 0xf7efd8, 0.6);
    c.top = h;
    up(h - 0.045, 1, mix(stone(h), skin.rim, 0.2), shade(h) * 1.06);
    up(h - 0.01, 0.955, mix(top, skin.rim, damp ? 0.3 : 0.72), lid * 1.06);
    up(h, 0.8, top, lid);
    const dish = (noise(i, j, 16) - 0.55) * 0.05;
    const [u, v] = hold(x + lx * max(0, h), z + lz * max(0, h));
    c.u = u;
    c.v = v;
    cap(last, n, point(u, h + dish, v, top, lid * (dish < 0 ? 0.9 : 1.05)));
  }
  const pavers = [];
  for (const c of cells) if (c.h > -1) column(c);
  // ---- Basalt slab flats ----
  // Worn flush by the tide: polished caps underfoot, sand in the joints,
  // and here and there a missing column that holds a finger-deep pool.
  use(1);
  for (const c of cells) {
    if (c.h > -1 || c.x > width - 0.8 || c.z < -0.3 || c.z > height - 0.7) continue;
    const b = bank(c.x, c.z),
      s = dry(c.x, c.z),
      r = rim(c.x, c.z);
    if (b < 0.12 || r < 0.03) continue;
    const n = noise(c.i, c.j, 31),
      way = paved(c.x, c.z);
    if (way < 0.42 + 0.3 * n) continue;
    const poly = facet(c.i, c.j, 0.02),
      m = poly.length;
    if (m < 3) continue;
    const sunk = noise(c.i, c.j, 32) < 0.12 && s < -0.2 && b > 0.3;
    const y = sunk ? 0.03 : 0.036 + 0.016 * noise(c.i, c.j, 33);
    const tide = smooth(b, 0.1, 0.8),
      bright = 0.9 + 0.2 * noise(c.i, c.j, 34),
      hue = noise(c.i, c.j, 35);
    const slab = mix(0x4f9fa2, hue < 0.5 ? 0x7d9aa3 : 0x8c9c98, tide).lerp(
      color(hue > 0.8 ? 0xb7b48e : 0x5f8791),
      0.36,
    );
    if (s > -0.25) slab.lerp(color(0xc7ab82), 0.5 * smooth(s, -0.25, 0.2));
    if (r < 0.6) slab.multiplyScalar(0.74 + 0.26 * smooth(r, 0, 0.55));
    const layer = (k, h, tint, l) => {
      const q = next();
      for (const [x, z] of poly) point(c.x + (x - c.x) * k, h, c.z + (z - c.z) * k, tint, l * bright);
      return q;
    };
    const foot = layer(1.03, 0.012, mix(slab, 0x1c4f5c, 0.55), 0.8),
      arris = layer(0.95, y, mix(slab, 0xe9f3dc, 0.42), 1),
      inner = layer(0.76, y + 0.004, slab, 1);
    band(foot, arris, m);
    band(arris, inner, m);
    if (sunk) {
      const edge = layer(0.64, y + 0.004, 0x2b6f7d, 0.85),
        eye = layer(0.55, y + 0.003, 0x25b7b8, 1);
      band(inner, edge, m);
      band(edge, eye, m);
      cap(eye, m, point(c.x, y + 0.003, c.z, 0x7df0d8));
      pavers.push([c.x, y, c.z, true]);
    } else {
      cap(inner, m, point(c.x, y + 0.006, c.z, slab, 1.05 * bright));
      pavers.push([c.x, y, c.z, false]);
    }
  }
  function paved(x, z) {
    const e = x - width;
    const w =
      0.56 +
      0.36 * sin(0.62 * x + 0.5 * sin(0.9 * z)) * cos(0.74 * z - 0.3 * x) +
      0.16 * sin(1.9 * x - 1.3 * z);
    return (
      (w + 0.24 * (1 - smooth(rim(x, z), 0.2, 1.5)) - 1.6 * smooth(dry(x, z), -0.16, 0.2)) *
      (1 - smooth(e, -4.6, -1.9))
    );
  }
  use(0);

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

  function coral(x, y, z, s) {
    const c = pick([0xff6a3c, 0xf4566a, 0xffa03a]),
      a = jitter(0.7);
    const p = (u, v) => [x + u * s * cos(a), y + v * s, z + u * s * sin(a) + jitter(0.03)];
    const base = p(0, 0.22);
    stem([x, y - 0.08, z], base, s * 0.17, s * 0.12, 0x883344, c);
    for (const side of [-1, 0, 1]) {
      const u = side * range(0.31, 0.49),
        h = range(0.29, 0.47) - abs(u) * 0.26,
        fork = p(u, h),
        knee = p(u * 1.23, h + 0.22);
      stem(base, fork, 0.1 * s, 0.07 * s, c, c, 5);
      stem(fork, knee, 0.085 * s, 0.065 * s, c, c, 5);
      for (const i of [-1, 1])
        stem(knee, p(u * 1.24 + i * 0.135, h + range(0.31, 0.55)), 0.062 * s, 0.045 * s, c, 0xffc58c, 5);
    }
  }

  // ---- Tide pools ----
  // Clear green water caught behind the stubs, with a little of everything.
  function anemone(x, y, z, r, c) {
    stem(
      [x, y - 0.04, z],
      [x, y + r * 0.55, z],
      r * 0.42,
      r * 0.36,
      mix(c, 0x57304f, 0.6),
      mix(c, 0x57304f, 0.3),
      7,
    );
    for (let j = 0; j < 13; j++) {
      const a = j * 2.4,
        k = sqrt((j + 0.6) / 13),
        u = cos(a) * k,
        v = sin(a) * k;
      const p = [x + u * r * 0.34, y + r * 0.5, z + v * r * 0.34],
        q = [x + u * r * 0.98, y + r * (1.15 - 0.5 * k * k), z + v * r * 0.98];
      stem(p, q, r * 0.1, r * 0.075, c, mix(c, 0xfff0d0, 0.6), 4);
    }
  }
  function urchin(x, y, z, r) {
    for (let j = 0; j < 18; j++) {
      const a = j * 2.4,
        h = 1 - j / 19,
        k = sqrt(1 - h * h);
      const q = point(x - r * 0.16 * sin(a), y, z + r * 0.16 * cos(a), 0x3a2752);
      point(x + r * 0.16 * sin(a), y, z - r * 0.16 * cos(a), 0x3a2752);
      point(x + r * k * cos(a), y + r * h, z + r * k * sin(a), 0x8f63b8);
      tri(q, q + 1, q + 2);
    }
  }
  // Folded lips of a fluted clam in the basalt bowls. The two valves
  // meet below the pool and turn inward around a narrow indigo mantle.
  function clam(x, y, z, r, angle, lip) {
    const u = cos(angle),
      v = sin(angle);
    for (const side of [-1, 1]) {
      const start = next();
      for (let i = 0; i <= 32; i++) {
        const a = PI * (i / 32 - 0.5),
          f = sin(a),
          w = cos(a),
          fold = cos(8 * a + 0.6);
        const R = w * (0.61 + 0.11 * fold);
        const rib = (length, width, h, tint, gain = 1) => {
          const l = length * f,
            d = side * width + 0.06 * sin(5 * f);
          point(x + r * (l * u - d * v), y + r * h, z + r * (l * v + d * u), tint, gain);
        };
        const crest = 0.21 + w * (0.43 + 0.09 * fold) + 0.065 * f;
        rib(0.63, 0.08 * w, -0.26, 0x81455d);
        rib(0.93, 0.85 * R, 0.035 + 0.12 * w, 0xf09a75, 0.84 + 0.24 * fold);
        rib(1, R, crest - 0.11, 0xffdeb0, 0.95 + 0.21 * fold);
        rib(0.96, 0.82 * R, crest, 0xfffbe2, 1.2);
        rib(0.9, 0.64 * R, crest - 0.015, lip, 1.25);
        rib(0.84, 0.45 * R, crest - 0.105, 0x465acc);
        rib(0.78, 0, 0.04 + 0.17 * w, 0x1a2151);
        if (i)
          for (let j = start + 7 * (i - 1); j < start + 7 * i - 1; j++) {
            if (side < 0) quad(j, j + 1, j + 8, j + 7);
            else quad(j, j + 7, j + 8, j + 1);
          }
      }
    }
  }
  pools.forEach(({ x, z, r, y, k }) => {
    if (abs(x - 45.5) < 0.1 && abs(z - 23.5) < 0.1) clam(x, y, z, 0.34, -0.39, 0x29d6da);
    if (abs(x - 48.5) < 0.1 && abs(z - 26.5) < 0.1) clam(x, y, z, 0.28, 0.48, 0xcc78ef);
    if (abs(x - 35.5) < 0.1 && abs(z - 9.5) < 0.1) clam(x, y, z, 0.32, 0.24, 0x4caaff);
    const rings = [
        [1.16, -0.03, 0x0f4a5c],
        [1, 0.0, 0x1c8f98],
        [0.86, 0.004, 0x35cdbf],
        [0.5, 0.004, 0x6bead0],
      ],
      n = 18;
    let last;
    for (const [s, h, c] of rings) {
      const q = next();
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          R = r * s * (1 + 0.06 * sin(3 * a + k));
        point(x + R * cos(a), y + h, z + R * sin(a), c, 0.94 + 0.08 * sin(2 * a + k));
      }
      if (last !== undefined) band(last, q, n);
      last = q;
    }
    cap(last, n, point(x - 0.05, y + 0.004, z, 0x98f7dc));
    for (let i = 0; i < 3; i++)
      squiggle(
        x + jitter(0.2),
        z + jitter(0.18),
        jitter(0.8),
        range(0.12, 0.26),
        jitter(0.05),
        0.012,
        0xd6fff0,
        y + 0.012,
      );
    const turn = noise(k, 6, 6) * tau,
      at = (a, d) => [x + r * d * cos(turn + a), y + 0.005, z + r * d * sin(turn + a)];
    if (k % 2) anemone(...at(0, 0.62), 0.11, pick([0xff6f91, 0xffa04a, 0xb98cf0]));
    else urchin(...at(0, 0.6), 0.12);
    if (k % 3 !== 1) shell(...at(2.3, 0.58), range(0.08, 0.12), turn, true);
    coral(...at(4.2, 0.7), range(0.2, 0.28));
  });

  // ---- What holds on above the tide ----
  const spots = map.events.map((e) => [e.x, e.z]);
  const vacant = (x, z, r = 0.65) => spots.every(([u, v]) => hypot(x - u, z - v) > r);
  for (const c of cells) {
    if (c.h < 0.3 || c.y0) continue;
    const n = noise(c.i, c.j, 41),
      s = max(0, c.h),
      x = c.u,
      z = c.v;
    const higher = max(...around(c).map((b) => b?.h ?? 0)),
      sheltered = higher - c.h;
    const far = c.z < -1 || c.z > height;
    // Green gathers on the crowns of the brown reefs in broad cushions.
    const lush =
      (c.skin === RUST || c.skin === PLUM ? 0.62 : 0.24) +
      0.32 * sin(0.9 * c.x + 1.3 * c.z) * cos(1.1 * c.x - 0.6 * c.z);
    if (c.h > 0.6 && sheltered < 0.35 && n < lush * (far ? 0.5 : 0.62)) {
      moss(x, c.h, z, range(0.17, 0.25));
      if (n < lush * 0.34) oats(x, c.h + 0.03, z, range(0.16, 0.3));
      if (n < lush * 0.12)
        rosette(
          x,
          c.h + 0.02,
          z,
          range(0.2, 0.34),
          random() < 0.62,
          pick([0xff5f45, 0xffb545, 0xfff2d0, 0xff7ba0]),
        );
    } else if (!far && c.h < 0.75 && sheltered > 0.3 && n > 0.86) {
      // Limpets and weed in the lee of taller columns.
      for (let j = 0; j < 3; j++) limpet(x + jitter(0.09), c.h, z + jitter(0.09), range(0.025, 0.045));
    }
  }
  function moss(x, y, z, r) {
    const n = 9,
      a = range(0, tau),
      c = mix(0x5f8f3c, 0xa9bd49, random()),
      q = next();
    for (const [s, h, k] of [
      [1, -0.02, 0.62],
      [0.86, 0.05, 0.9],
      [0.5, 0.085, 1.08],
    ])
      for (let i = 0; i < n; i++) {
        const t = (tau * i) / n,
          R = r * s * (0.86 + 0.17 * sin(3 * t + a) + 0.09 * sin(5 * t - a));
        point(x + R * cos(t), y + (h * r) / 0.2, z + R * sin(t), c, k);
      }
    band(q, q + n, n);
    band(q + n, q + 2 * n, n);
    cap(q + 2 * n, n, point(x, y + (0.095 * r) / 0.2, z, c, 1.16));
  }
  function limpet(x, y, z, r) {
    const q = next(),
      a = random() * tau;
    for (let i = 0; i < 7; i++)
      point(
        x + r * cos(a + (tau * i) / 7),
        y - 0.002,
        z + r * sin(a + (tau * i) / 7),
        i % 2 ? 0xb8977b : 0xe9d7b4,
      );
    cap(q, 7, point(x, y + r * 0.8, z, 0xfff3d8));
  }
  // Corals sit in the wash on the sheltered foot of the grey skerries.
  skerries.forEach(([x, z], k) => {
    if (noise(k, 3, 8) > 0.42) return;
    const side = k & 1 ? 1 : -1;
    coral(x + 0.74 * side, 0.03, z + 0.62, range(0.3, 0.44));
  });

  // ---- Underfoot ----
  for (const [x, y, z, pool] of pavers) {
    const n = random();
    if (!vacant(x, z, 0.6)) continue;
    if (pool && n < 0.45) shell(x, y, z, range(0.05, 0.08), random() * tau, true);
    else if (n < 0.028) shell(x, y + 0.006, z, range(0.07, 0.12), random() * tau, random() < 0.4);
    else if (n < 0.06)
      for (let j = 0; j < 4; j++) limpet(x + jitter(0.12), y + 0.004, z + jitter(0.12), range(0.016, 0.03));
    else if (n < 0.095) {
      const a = range(0, tau),
        c = pick([0x3f9a5c, 0x6fb24a, 0x2c8467]);
      for (let j = 0; j < 4; j++) {
        const t = a + j * 0.5,
          l = range(0.09, 0.19);
        const q = point(x - 0.018 * sin(t), y + 0.008, z + 0.018 * cos(t), c, 0.8);
        point(x + l * 0.6 * cos(t) - 0.03 * sin(t), y + 0.016, z + l * 0.6 * sin(t) + 0.03 * cos(t), c);
        point(x + l * cos(t + 0.3), y + 0.01, z + l * sin(t + 0.3), c, 1.2);
        point(x + l * 0.6 * cos(t) + 0.03 * sin(t), y + 0.016, z + l * 0.6 * sin(t) - 0.03 * cos(t), c, 0.95);
        quad(q, q + 1, q + 2, q + 3);
      }
    }
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = zone(x, z);
      if (t === SAND) {
        for (let j = 0; j < 16; j++) {
          const u = x + jitter(0.49),
            v = z + jitter(0.49),
            w = range(0.012, 0.045);
          if (dry(u, v) > 0.1)
            fleck(
              u,
              0.056,
              v,
              w,
              0.63 * w,
              random() * PI,
              pick([0xc98f62, 0xffe2a8, 0x6b7a80, 0xfff0cc, 0x55646c]),
            );
        }
        if (random() < 0.5) {
          const u = x + jitter(0.4),
            v = z + (random() < 0.5 ? -0.3 : 0.32);
          if (vacant(u, v, 0.5)) shell(u, 0.06, v, range(0.07, 0.13), random() * tau, random() < 0.45);
        }
      } else if (t === SHOAL && random() < 0.2) {
        const u = x + jitter(0.36),
          v = z + jitter(0.36);
        if (vacant(u, v) && bank(u, v) > 0.2 && rim(u, v) > 0.2)
          shell(u, 0.045, v, range(0.06, 0.11), random() * tau, random() < 0.6);
      }
    }

  // Deal the shared surfaces into culling cells, keeping their normals.
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: T.DoubleSide });
  sheets.forEach(({ p, c, i }, kind) => {
    const all = new T.BufferGeometry();
    all.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    all.setIndex(i);
    all.computeVertexNormals();
    const normals = all.attributes.normal.array,
      crates = new Map();
    for (let k = 0; k < i.length; k += 3) {
      const mx = (p[3 * i[k]] + p[3 * i[k + 1]] + p[3 * i[k + 2]]) / 3,
        mz = (p[3 * i[k] + 2] + p[3 * i[k + 1] + 2] + p[3 * i[k + 2] + 2]) / 3;
      const far = mx < -1 || mx > width || mz < -9 || mz > height,
        s = far ? 15 : 5;
      const id = [far, floor((mx + 0.5) / s), floor((mz + 0.5) / s)].join();
      if (!crates.has(id)) crates.set(id, { p: [], n: [], c: [], i: [], seen: new Map() });
      const g = crates.get(id);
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
    for (const { p: P, n: N, c: C, i: I } of crates.values()) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(C, 3));
      g.setIndex(I);
      const mesh = new T.Mesh(g, material);
      mesh.name = kind ? "Route 134 • slab flats" : "Route 134 • black reefs and streams";
      mesh.userData.fieldMaterial = kind;
      mesh.castShadow = !kind;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  });
}
