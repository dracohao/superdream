// Route 133 • broken reefs in the ochre shallows
export const name = "Route 133";
// Franklin, Linda and Debra swim. Beck, Warren, Mollie and Conor stand on
// the shoals. The three item balls stay live objects.
export const actors = { 1: 3, 2: 7, 3: 7, 6: 8, 7: 2, 8: 4, 9: 8 };

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = {
  kind: "beach",
  firm: () => () => true,
  sand: (map) => map.solid,
  bank: () => () => false,
  // Broken fronts step south between the two sandstone shelves.
  // Paint the existing sea mesh, with the convex lip downstream.
  froth(x, z) {
    const lip = (across, along, span) => {
      const t = across / span;
      return Math.max(0, 1 - t * t) * Math.max(0, 1 - 4 * Math.abs(along + 0.34 * t * t));
    };
    return Math.max(
      lip(z - 17.3, 52.52 - x, 1.08),
      lip(x - 33.48, z - 8.39, 0.94),
      0.72 * lip(x - 32.22, z - 9.2, 0.66),
      lip(x - 30.41, z - 10.17, 0.82),
    );
  },
};

export default function route133(brush, lay) {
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
  // The nearest six columns of Routes 134 and 132, so shelves, reefs and
  // the dive basin run on through both seams.
  const west = [
    "....##",
    ".##.##",
    "#####.",
    "#..##.",
    ...Array(22).fill("......"),
    "...sss",
    "..ssss",
    ".sssss",
    ".sssss",
    ".sssss",
    "..ssss",
    ".sssss",
    ".sssss",
    ".ssss.",
    "......",
    "#...##",
    "#.####",
    "####..",
    "##....",
  ];
  const east = [
    "..##..",
    "####..",
    "##..##",
    "....#.",
    "....##",
    "......",
    "......",
    "......",
    "......",
    ".....#",
    ".....#",
    ".....s",
    "....ss",
    "....s#",
    "....#.",
    "....##",
    ".....s",
    "......",
    "......",
    "......",
    "......",
    "......",
    "####..",
    "######",
    "DDDD##",
    "DDDDDD",
    "DDDDDD",
    "DDDDDD",
    "DDDDD#",
    "DDDDD#",
    "DDDD##",
    "DD####",
    "####..",
    "##....",
    "......",
    "......",
    "##....",
    "##..##",
    "..####",
    "..##..",
  ];
  // Route 132 has the same width. Route 131 is where the wave phases start.
  const home = width + 80 + 20;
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
      if (solid(x, z)) {
        land[k] = [0x150, 0x151, 0x158, 0x159].includes(t) ? SKERRY : t === 0x194 ? KNOB : MESA;
        if (t === 0x150) skerries.push([x + 0.5, z + 0.5]);
        if (t === 0x194) knobs.push([x, z]);
      } else {
        land[k] = t === 0x124 ? SAND : map.water(x, z) ? SEA : SHOAL;
        deep[k] = t === 0x14f;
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
  const lattice = Float32Array.from({ length: 4096 }, random);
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
        sum += mottle(u * 2.5, v * 2.5) + 0.5 * mottle(u * 1.1 + 9, v * 1.1);
        n++;
      }
    }
    return n ? (sum / n - 0.75) * 4.2 : 0;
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
    pitch = 0.8;
  const crowd = (x, z, r) => {
    const i = floor(x / pitch),
      j = floor(z / pitch);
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
  // The arrowhead that ends a line: one foam crescent pointing downstream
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
        lead = -0.62 * size * abs(s) ** 1.35 + tilt * side;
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
    if (!open(x, z) || current(x, z)[2] < 0.5 || crowd(x, z, 0.64)) continue;
    const path = trace(x, z, range(1, 2.6), range(1.4, 3.4), 0.5);
    if (path.length < 8) continue;
    for (const [u, v] of path) {
      const k = floor(u / pitch) + 1000 * floor(v / pitch);
      if (!lined.has(k)) lined.set(k, []);
      lined.get(k).push([u, v]);
    }
    const bold = random() < 0.24;
    ribbon(
      path,
      bold ? range(0.026, 0.036) : range(0.012, 0.02),
      bold ? 0xbff6f2 : pick([0x86e4ec, 0x63d2e8, 0x4cc3e6]),
      0.018,
    );
    // Space the arrows so that two or three always read on screen lanes.
    const [u, v] = path.at(-1);
    if (arrows.every(([p, q]) => hypot(p - u, (q - v) * 1.2) > 2.2) && crest(u, v, range(0.72, 0.94)))
      arrows.push([u, v]);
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

  // ---- The tilted reefs ----
  // Old sandstone beds dip gently north and break off in steep, fluted
  // scarps to the south, where the stream has undercut them.
  // Keep every crown under the sight line of whoever stands behind it.
  // The camera looks down at 0.76 rad, so rock may climb 0.95 per tile.
  function crown(x, z) {
    let h = 9;
    for (const u of [-0.46, 0, 0.46]) {
      const X = round(x + u);
      if (X < 0 || X >= width) continue;
      for (let Z = min(height - 1, round(z)); Z >= 0 && z - Z < 9; Z--)
        if (zone(X, Z) < KNOB) {
          h = min(h, 0.36 + 0.93 * max(0, z - Z));
          break;
        }
    }
    return h;
  }
  const isRock = (x, z) => zone(clamp(x, 0, width - 1), z) === MESA;
  // Islands, each found by flood fill across its solid cells.
  const mark = new Int16Array(width * height).fill(-1),
    masses = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (zone(x, z) !== MESA || mark[x + z * width] >= 0) continue;
      const list = [[x, z]],
        id = masses.length;
      mark[x + z * width] = id;
      for (let q = 0; q < list.length; q++)
        for (let v = -1; v <= 1; v++)
          for (let u = -1; u <= 1; u++) {
            const a = list[q][0] + u,
              b = list[q][1] + v;
            if ((u && v) || !inside(a, b) || zone(a, b) !== MESA || mark[a + b * width] >= 0) continue;
            mark[a + b * width] = id;
            list.push([a, b]);
          }
      masses.push(list);
    }

  const chalk = 0xf8d3a2,
    ochre = 0xd68c56,
    umber = 0x8a4b3f,
    tideline = 0x2d5b63;
  const turfA = 0x5f9340,
    turfB = 0xa3bd48;
  const strata = (y) => 0.5 + 0.31 * sin(y * 9.1 + 0.7) + 0.19 * sin(y * 21.7 + 2);
  function stoneHue(y, x, z) {
    const wave = 0.06 * sin(x * 1.9 + z * 1.4) + 0.035 * sin(x * 5 + z * 4);
    const h = y + wave;
    return mix(tideline, umber, smooth(h, 0.02, 0.3))
      .lerp(color(ochre), smooth(h, 0.2, 0.62))
      .lerp(color(chalk), 0.78 * smooth(strata(h), 0.42, 0.78) * smooth(h, 0.3, 0.8))
      .lerp(color(0xa85f50), 0.62 * (1 - smooth(strata(h), 0.13, 0.36)) * smooth(h, 0.3, 0.7));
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
    const deep = list.length > 14;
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
    const tone = 0.93 + 0.13 * (sin(id * 7.3) * 0.5 + 0.5),
      phase = id * 1.93;
    // Exact distance to the nearest place outside this rock.
    const mine = (x, z) => isRock(x, z) && mark[clamp(x, 0, width - 1) + z * width] === id;
    function depth(x, z) {
      const X = round(x),
        Z = round(z);
      if (!mine(X, Z)) return -0.3;
      let d = 7;
      for (let j = -6; j <= 6; j++)
        for (let i = -6; i <= 6; i++) {
          if (mine(X + i, Z + j)) continue;
          // Southern faces stand nearly sheer, so their ledges crowd together.
          const dx = max(0, abs(x - X - i) - 0.5),
            dz = max(0, abs(z - Z - j) - 0.5);
          d = min(d, hypot(dx * 1.25, dz * (j > 0 ? 1.9 : 1)));
        }
      return d;
    }
    const steps = deep
      ? [
          [0.07, 0.44],
          [0.42, 0.92],
          [0.88, 1.42],
          [1.42, 1.86],
          [2.05, 2.24],
        ]
      : [
          [0.07, 0.42],
          [0.37, 0.86],
          [0.68, 1.27],
        ];
    const r = 0.2,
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
        const n =
          0.15 * sin(1.7 * x + 0.9 * z + phase) +
          0.12 * sin(2.9 * z - 1.6 * x + phase * 2) +
          0.06 * sin(5.3 * x + 4.1 * z);
        base[i + j * nx] = d + n * smooth(d, 0.2, 1.2) * 0.8;
        sight[i + j * nx] = crown(x, z);
      }
    // Weather the tile corners off before slicing the ledges.
    for (let pass = 0; pass < 4; pass++) {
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
          smooth(turf(x, z) + 0.09 * sin(7 * x + 5 * z) - 0.03 * tier, 0.5, 0.74) * smooth(f, -0.12, 0.17);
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
    const n = max(12, round(length / 0.105)),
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
      rowsUp = 9,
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
          smooth(turf(x, z) + 0.24 * rib - 0.03 * tier, 0.62, 0.88) *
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
  // The brown rocks are beehives of the same stone. Hard beds stand out as
  // spiral ledges, and one flank has always slumped into a lower step.
  function stack(x, z, H, size, k, n = 36) {
    const phase = k * 2.31,
      start = next(),
      lean = 0.12 * sin(phase * 1.7) * size,
      rowsUp = 20,
      turfed = sin(k * 3.7) > 0.1;
    const pinch = 0.5 + 0.5 * sin(k * 5.3),
      kind = [0, 1, 2, 0, 2, 1, 2][k % 7];
    for (let j = 0; j <= rowsUp; j++) {
      const t = j / rowsUp;
      // Cones, capped tables with a worn waist, and blunt shoulders.
      const body = [
        1 - 0.12 * smooth(t, 0, 0.1) - 0.6 * (t * 0.72 + 0.28 * t * t) - 0.27 * smooth(t, 0.86, 1),
        0.99 -
          0.4 * smooth(t, 0.04, 0.56) +
          0.17 * smooth(t, 0.6, 0.74) -
          0.12 * smooth(t, 0.8, 0.92) -
          0.44 * smooth(t, 0.93, 1),
        1 -
          0.1 * smooth(t, 0, 0.12) -
          0.2 * smooth(t, 0.3, 0.42) -
          0.2 * smooth(t, 0.6, 0.7) -
          0.32 * smooth(t, 0.88, 1),
      ][kind];
      for (let i = 0; i < n; i++) {
        const b = (tau * i) / n + 0.35 * t,
          u = cos(b),
          v = sin(b);
        const rib = abs(sin(b * 4.5 + phase + 0.5 * sin(2 * b) + 0.4 * t));
        const turn = t * 3.6 + 0.13 * sin(b + phase) + ((0.22 * b) / tau) * (i < n / 2 ? 1 : -1);
        const shelf = 0.075 * (smooth(turn % 1, 0.0, 0.16) - smooth(turn % 1, 0.16, 1));
        const slump = 0.17 * pinch * bell((t - 0.36) / 0.2) * max(0, cos(b - phase * 1.3));
        const square = 1 + 0.12 * (1 - t) * (1 - abs(cos(2 * b)));
        const y = -0.1 + (H + 0.1) * t + 0.06 * sin(b + phase) * t;
        const R =
          size *
          1.0 *
          (body + shelf * sin(PI * min(1, t * 1.1)) + slump) *
          square *
          (0.93 + 0.09 * rib * (1 - t)) *
          (1 + 0.06 * sin(3 * b + phase));
        const top = turfed ? smooth(t + 0.06 * rib, 0.84, 0.95) : 0;
        const c = stoneHue(y * 1.05, x, z)
          .lerp(color(chalk), 0.55 * smooth(t, 0.72, 1))
          .lerp(mix(turfA, turfB, 0.5 + 0.5 * sin(3 * b + phase)), top);
        point(
          x + R * u + lean * t * t,
          y,
          z + R * v * 0.98,
          c,
          (0.72 + 0.32 * max(top, smooth(rib, 0.03, 0.5))) *
            (0.8 + 0.2 * smooth(t, 0, 0.2)) *
            (0.93 + 1.1 * shelf),
        );
      }
      if (j) band(start + (j - 1) * n, start + j * n, n);
    }
    cap(start + rowsUp * n, n, point(x + lean, H + (kind ? 0.02 : 0.04), z, turfed ? turfB : chalk));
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

  const slate = [0x5d7180, 0x6f7b86, 0x85898a, 0x566a72, 0x7d8a86];
  const warm = [0xc08a63, 0xd39a68, 0xb37a62, 0xc9a27c];
  const spots = map.events.map((e) => [e.x, e.z]);
  const vacant = (x, z, r = 0.65) => spots.every(([u, v]) => hypot(x - u, z - v) > r);

  // Talus along the foot of every scarp, kept inside the solid cells.
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (zone(x, z) !== MESA) continue;
      for (const [u, v] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (!inside(x + u, z + v) || solid(x + u, z + v)) continue;
        for (let i = 0; i < 2; i++) {
          if (random() < 0.34) continue;
          const d = range(0.3, 0.45),
            k = (i - 0.5) * 0.51 + jitter(0.13),
            w = range(0.1, 0.26);
          stone(
            x + u * d + v * k,
            -0.05,
            z + v * d - u * k,
            w,
            range(0.14, v < 0 ? 0.3 : 0.46),
            w * 0.96,
            range(0, tau),
            pick(random() < 0.75 ? warm : slate),
            random() < 0.16,
            7,
          );
        }
      }
    }
  stacks.forEach(([x, z, h, size], k) => {
    stack(x, z, h || range(1.18, 1.62), size, k + 1);
    for (let j = 0; j < 4; j++) {
      const a = range(0, tau),
        r = size * range(0.86, 0.98),
        w = range(0.1, 0.24);
      stone(
        x + r * cos(a),
        -0.05,
        z + r * sin(a),
        w,
        range(0.16, 0.36),
        w * 0.9,
        a,
        pick(warm),
        random() < 0.2,
        7,
      );
    }
  });

  // ---- Basalt skerries ----
  // Blue-grey blocks jammed on a wave-cut foot, split along one dipping
  // joint, with salt on the crowns and coral on the sheltered side.
  function block(x, z, rx, rz, h, a, tint, lean) {
    const n = 7 + floor(random() * 3),
      phase = range(0, tau),
      foot = mix(tint, 0x113c4c, 0.72),
      lit = mix(tint, 0xf4f1dd, 0.5);
    const seam = range(0.42, 0.6),
      first = next();
    const prof = [
      [-0.1, 0.94, foot],
      [0.12, 1.02, foot],
      [seam - 0.05, 0.95, tint],
      [seam, 0.87, mix(tint, 0x2b3f4c, 0.5)],
      [seam + 0.05, 0.92, tint],
      [0.86, 0.8, mix(tint, lit, 0.35)],
      [0.96, 0.7, lit],
      [1, 0.55, lit],
    ];
    const shape = Array.from({ length: n }, (_, i) => [(tau * (i + jitter(0.2))) / n, range(0.88, 1.1)]);
    for (const [t, r, c] of prof)
      for (const [b, s] of shape) {
        const u = rx * r * s * cos(b),
          v = rz * r * s * sin(b),
          dip = t > 0.05 ? 0.13 * cos(b - phase) * h : 0;
        point(
          x + u * cos(a) - v * sin(a) + lean * t,
          h * t + dip,
          z + u * sin(a) + v * cos(a),
          c,
          0.9 + 0.16 * cos(3 * b + phase),
        );
      }
    for (let j = 1; j < prof.length; j++) band(first + (j - 1) * n, first + j * n, n);
    cap(first + (prof.length - 1) * n, n, point(x + lean, h * 1.03, z, lit, 1.05));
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
  function skerry(x, z, k) {
    // The dark foot below the tide line belongs to a rock in the water.
    const ashore = lay.out(x, z) < 0.6,
      a = range(0, tau),
      q = next(),
      n = 20;
    if (!ashore)
      for (const [r, y, c] of [
        [1.04, -0.06, 0x155a72],
        [0.96, 0.02, 0x22707c],
        [0.82, 0.1, 0x55807f],
      ])
        for (let j = 0; j < n; j++) {
          const t = (tau * j) / n,
            R = r * (1 + 0.055 * sin(t * 5 + a) + 0.04 * cos(8 * t + a));
          point(x + R * cos(t), y + 0.025 * sin(3 * t + a), z + R * sin(t), c, 0.86 + 0.14 * cos(t * 2));
        }
    if (!ashore) {
      band(q, q + n, n);
      band(q + n, q + 2 * n, n);
      cap(q + 2 * n, n, point(x, 0.13, z, 0x7d8f88));
    }
    const main = range(0.62, 1.06),
      side = k % 2 ? 1 : -1,
      tint = pick(slate),
      joint = jitter(0.35);
    block(x - 0.2 * side, z - 0.12, range(0.54, 0.64), range(0.5, 0.6), main, joint, tint, -0.08 * side);
    block(
      x + 0.5 * side,
      z + 0.2,
      range(0.32, 0.4),
      range(0.36, 0.44),
      main * range(0.55, 0.8),
      joint,
      mix(tint, pick(slate), 0.6),
      -0.06 * side,
    );
    block(
      x - 0.3 * side,
      z + 0.56,
      range(0.26, 0.34),
      range(0.22, 0.3),
      main * range(0.35, 0.55),
      joint,
      pick(slate),
      0,
    );
    if (random() < 0.5)
      block(
        x + 0.3 * side,
        z - 0.52,
        range(0.24, 0.32),
        range(0.22, 0.3),
        main * range(0.5, 0.7),
        joint,
        tint,
        0,
      );
    for (let j = 0; j < 4; j++) {
      const t = a + j * 1.6,
        w = range(0.09, 0.19);
      stone(
        x + 0.86 * cos(t),
        -0.02,
        z + 0.86 * sin(t),
        w,
        w * range(0.8, 1.4),
        w * 0.9,
        t,
        pick(slate),
        random() < 0.25,
        7,
      );
    }
    if (random() < 0.34) coral(x + 0.62 * side, 0.1, z + 0.66, range(0.3, 0.5));
    if (random() < 0.3) {
      oats(x - 0.2 * side, main * 0.98, z - 0.12, 0.26);
      oats(x - 0.05 * side, main * 0.96, z, 0.2);
    }
  }
  skerries.forEach(([x, z], k) => skerry(x, z, k));
  // Single erratics stranded on the southern shoal.
  for (const [x, z] of knobs) {
    const a = range(0, tau);
    block(x - 0.05, z - 0.02, 0.36, 0.33, range(0.46, 0.6), a, pick(slate), 0.04);
    stone(x + 0.27, -0.03, z + 0.23, 0.14, 0.2, 0.13, a, pick(slate), true, 7);
    stone(x - 0.31, -0.03, z + 0.22, 0.1, 0.13, 0.1, a, pick(warm), false, 7);
  }

  // ---- Beyond the reef line ----
  // The chain fades north in taller stumps. One broken span still stands.
  for (let i = 0; i < 30; i++) {
    const x = -1 + i * 2.8 + jitter(1),
      z = -2.4 - 1.8 * ((i * 7) % 5) - range(0, 1.4),
      s = range(1, 1.9);
    if (x > width - 1) break;
    stack(x, z, s * range(1.4, 2.2), s, i + 50, 24);
  }
  for (let i = 0; i < 17; i++) {
    const x = 2 + i * 4.7 + jitter(1.4);
    if (x < width - 2)
      stack(x, height + 1.6 + 2.1 * (i % 3) + range(0, 0.8), range(0.8, 1.3), range(0.8, 1.1), i + 90, 24);
  }
  function span(a, b, rise, girth) {
    const n = 46,
      m = 22,
      first = next();
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        s = t * PI,
        x = lerp(a[0], b[0], (1 - cos(s)) / 2) + 0.12 * sin(7 * t),
        z = lerp(a[1], b[1], t);
      const y = -0.15 + rise * sin(s) ** 0.62 * (1 + 0.1 * sin(2.2 * s));
      const thick =
        girth * (1.62 - 0.98 * sin(s) ** 0.7 + 0.16 * bell((t - 0.3) / 0.06) + 0.2 * bell((t - 0.77) / 0.07));
      for (let j = 0; j < m; j++) {
        const c = (tau * j) / m,
          u = cos(c),
          v = sin(c),
          rib = 0.9 + 0.14 * abs(sin(c * 3.5 + 4 * t));
        const nx = -cos(s) * 0.85,
          ny = 0.12 + sin(s) * 0.9;
        let Y = y + ny * u * thick * rib;
        // Hard and soft beds run level right through the span.
        const bed = strata(Y * 1.15 + 0.08 * sin(x)),
          r = thick * rib * (0.86 + 0.26 * bed);
        Y = y + ny * u * r;
        point(
          x + nx * u * r,
          Y,
          z + v * r * 0.95,
          stoneHue(max(0, Y), x, z),
          (0.7 + 0.3 * bed) * (0.84 + 0.26 * max(0, ny * u)),
        );
      }
      if (i)
        for (let j = 0; j < m; j++) {
          const k = (j + 1) % m,
            p = first + (i - 1) * m,
            q = first + i * m;
          quad(p + j, p + k, q + k, q + j);
        }
    }
  }
  span([28.4, -1.7], [33.4, -2.1], 2.9, 0.72);
  span([69.6, -1.9], [73.6, -1.6], 2.3, 0.6);
  for (const [x, z, s, h] of [
    [27.7, -1.4, 1.15, 1.5],
    [34.1, -2.2, 1.2, 1.9],
    [69, -2, 1, 1.3],
    [74.2, -1.5, 0.95, 1.6],
  ])
    stack(x, z, h, s, round(x));

  // ---- What grows on the ledges ----
  for (let z = 0; z < height; z += 0.33)
    for (let x = -0.4; x < width; x += 0.33) {
      const X = x + jitter(0.15),
        Z = z + jitter(0.15),
        y = groundAt(X, Z);
      if (y < 0.3) continue;
      const g = turf(X, Z) + 0.02 * sin(7 * X),
        free = min(1, crown(X, Z) - y + 0.25);
      if (g > 0.55 && random() < 0.62) oats(X, y - 0.01, Z, range(0.09, 0.2));
      else if (g <= 0.55 && random() < 0.13)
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
      if (free > 0.4 && random() < (g > 0.55 ? 0.12 : 0.022))
        rosette(
          X,
          y - 0.02,
          Z,
          range(0.17, 0.36),
          random() < 0.5,
          pick([0xff5843, 0xffb13d, 0xfff0cc, 0xff6b8c]),
        );
    }
  for (const [x, z, s, lean] of [
    [6.3, 12.9, 0.8, -0.4],
    [14.6, 10.1, 0.6, 0.35],
    [18.6, 10.1, 0.56, -0.3],
    [23.9, 8.1, 0.56, 0.4],
    [31.6, 14.4, 0.8, -0.35],
    [34.4, 14.2, 0.72, 0.4],
    [41.3, 14.2, 0.66, -0.45],
    [44.6, 15, 0.56, 0.35],
    [36.2, 27, 0.56, -0.35],
    [46.6, 24.1, 0.66, 0.4],
    [51.4, 24.1, 0.66, -0.4],
  ]) {
    const y = groundAt(x, z);
    if (y > 0.3) palm(x, y - 0.06, z, s, lean);
  }

  // Sea purslane spills over the sandstone lips. Each strand starts
  // inside its own terrace and turns out over the step below.
  function cascade(x, z, size, lean, petal) {
    const y = groundAt(x, z);
    if (y < 0.8) return;
    const trail = (t) => [
      x + size * (lean * t + 0.055 * sin(7 * t)),
      y + size * (0.17 * sin(4 * t) - 0.68 * t * t) - 0.06,
      z + size * (0.48 * sin(1.64 * t) + 0.14 * t),
    ];
    for (let i = 0; i < 8; i++) {
      const t = i / 8,
        base = trail(t),
        [u, h, v] = base;
      stem(base, trail(t + 0.125), 0.024 * size, 0.018 * size, 0x285944, 0x679337, 5);
      for (const side of [-1, 1]) {
        const r = size * (0.36 - 0.18 * t) * (0.9 + 0.17 * cos(i * 4 + side)),
          a = side * (1.05 + 0.47 * sin(i * 2 + side));
        const blade = (f, w, lift, c) =>
          point(
            u + r * (f * sin(a) + w * cos(a)),
            h + r * (lift - f * t),
            v + r * (f * cos(a) - w * sin(a)),
            c,
          );
        const q = blade(0, 0, 0, 0x19534a);
        blade(0.52, -0.36, 0.17, 0x48ab64);
        blade(1, 0, 0.14, t < 0.4 ? 0xd6db58 : 0x8ec541);
        blade(0.52, 0.36, 0.14, 0x96c945);
        blade(0.54, 0, 0.38, 0xd5e763);
        cap(q, 4, q + 4);
      }
    }
    // Outward facing cups, with a gold throat and a curled rim.
    for (const t of [0.24, 0.66, 0.96]) {
      const [u, h, v] = trail(t),
        r = size * (t === 0.66 ? 0.155 : 0.11);
      const q = point(u, h, v, 0x983149);
      for (let j = 0; j < 15; j++) {
        const a = (tau * j) / 15 + t,
          f = j % 3 ? 1 : 0.48;
        point(
          u + r * f * cos(a),
          h + r * (0.5 + 0.78 * f * sin(a)),
          v + r * (0.8 - 0.58 * f * sin(a)),
          j % 3 ? petal : 0xe54431,
        );
      }
      const center = point(u, h + r * 0.56, v + r * 0.92, 0xffdf55);
      cap(q + 1, 15, center);
      for (let j = 0; j < 15; j++) tri(q, q + 1 + j, q + 1 + ((j + 1) % 15));
    }
  }
  cascade(32.87, 13.66, 1.04, -0.26, 0xff6849);
  cascade(33.12, 13.65, 0.76, 0.31, 0xffad53);
  cascade(10.92, 11.08, 0.88, 0.27, 0xff8a59);
  cascade(49.04, 23.67, 1.02, -0.18, 0xffb442);

  // ---- On the sand and in the shallows ----
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = zone(x, z);
      if (t === SAND) {
        for (let j = 0; j < 14; j++) {
          const u = x + jitter(0.49),
            v = z + jitter(0.49),
            w = range(0.012, 0.05);
          if (dry(u, v) > 0.1 && cliffs(u, v) > 0.05)
            fleck(u, 0.056, v, w, 0.63 * w, random() * PI, pick([0xd69968, 0xffdda0, 0xe8b174, 0xfff0cc]));
        }
        if (random() < 0.4 && vacant(x, z))
          shell(x + jitter(0.36), 0.06, z + jitter(0.36), range(0.07, 0.14), random() * tau, random() < 0.4);
        const u = x + jitter(0.4),
          v = z + jitter(0.4);
        if (random() < 0.3 && vacant(u, v) && cliffs(u, v) < 0.6) oats(u, 0.03, v, range(0.09, 0.19));
      } else if (t === SHOAL) {
        if (random() < 0.14 && vacant(x, z))
          shell(
            x + jitter(0.35),
            0.036,
            z + jitter(0.35),
            range(0.06, 0.13),
            random() * tau,
            random() < 0.55,
          );
        if (random() < 0.2) {
          // Anemones and short weed.
          const u = x + jitter(0.42),
            v = z + jitter(0.42),
            c = pick([0xff7a9a, 0xffa64d, 0xc77be0, 0x59c27a, 0x59c27a]);
          if (vacant(u, v) && bank(u, v) > 0.2)
            for (let j = 0; j < 9; j++) {
              const a = j * 2.4,
                r = range(0.03, 0.07);
              stem(
                [u, 0.0, v],
                [u + r * cos(a), range(0.05, 0.095), v + r * sin(a)],
                0.013,
                0.01,
                mix(c, 0x2a6b72, 0.5),
                c,
                4,
              );
            }
        }
        if (random() < 0.16) {
          const u = x + jitter(0.4),
            v = z + jitter(0.4),
            w = range(0.05, 0.11);
          if (vacant(u, v))
            for (let j = 0; j < 3; j++)
              stone(
                u + jitter(0.14),
                0.0,
                v + jitter(0.1),
                w * range(0.4, 1),
                w * 0.6,
                w * 0.7,
                range(0, tau),
                pick(random() < 0.7 ? warm : slate),
                false,
                7,
              );
        }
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
      mesh.name = kind ? "Route 133 • ochre shallows" : "Route 133 • reefs and streams";
      mesh.userData.fieldMaterial = kind;
      mesh.castShadow = !kind;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  });
}
