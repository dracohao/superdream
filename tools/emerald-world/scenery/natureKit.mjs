// Shared geometry, noise and pack writing for outdoor scenes.
//
// A nature mesh is drawn by natureSurface() in ios/Rendering/Meadow/NatureSurface.metal.
// The chunk's material number selects the surface, in any arena or route:
//   41 sky dome    42 distant land    43 shore (sand and all of the sea)
//   44 rock        45 leaves          46 small solid props
// See the notes beside each builder for what the uv, wind and tree bytes mean.
import fs from "node:fs";
import zlib from "node:zlib";

export const SKY = 41,
  LAND = 42,
  SHORE = 43,
  ROCK = 44,
  LEAF = 45,
  PROP = 46;
export const { PI, sin, cos, min, max, abs, exp, hypot, floor, round, sqrt, atan2, pow } = Math;
export const tau = 2 * PI;
export const lerp = (a, b, k) => a + (b - a) * k;
export const sat = (k) => min(1, max(0, k));
export const smooth = (a, b, x) => {
  const k = sat((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const bell = (x) => exp(-x * x);
export const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));

export function dice(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rand = (a = 0, b = 1) => a + (b - a) * next();
  rand.pick = (list) => list[floor(next() * list.length)];
  return rand;
}

// ---- noise ---------------------------------------------------------------
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
};
const wrapTo = (v, n) => (n ? ((v % n) + n) % n : v);
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const slopes = [
  [1, 1, 0],
  [-1, 1, 0],
  [1, -1, 0],
  [-1, -1, 0],
  [1, 0, 1],
  [-1, 0, 1],
  [1, 0, -1],
  [-1, 0, -1],
  [0, 1, 1],
  [0, -1, 1],
  [0, 1, -1],
  [0, -1, -1],
];
// Gradient noise, roughly -1...1. `period` makes x and y tile.
export function noise(x, y, z = 0, period = 0) {
  const X = floor(x),
    Y = floor(y),
    Z = floor(z);
  const u = x - X,
    v = y - Y,
    w = z - Z;
  const a = fade(u),
    b = fade(v),
    c = fade(w);
  const g = (i, j, k) => {
    const s = slopes[hash(wrapTo(X + i, period), wrapTo(Y + j, period), Z + k) % 12];
    return s[0] * (u - i) + s[1] * (v - j) + s[2] * (w - k);
  };
  return lerp(
    lerp(lerp(g(0, 0, 0), g(1, 0, 0), a), lerp(g(0, 1, 0), g(1, 1, 0), a), b),
    lerp(lerp(g(0, 0, 1), g(1, 0, 1), a), lerp(g(0, 1, 1), g(1, 1, 1), a), b),
    c,
  );
}
export function fbm(x, y, z = 0, octaves = 4, period = 0) {
  let sum = 0,
    gain = 0.5,
    k = 1;
  for (let i = 0; i < octaves; i++) {
    sum += gain * noise(x * k, y * k, z * k + 7.3 * i, period * k);
    gain *= 0.5;
    k *= 2;
  }
  return sum;
}
export function ridged(x, y, z = 0, octaves = 4) {
  let sum = 0,
    gain = 0.5,
    k = 1,
    carry = 1;
  for (let i = 0; i < octaves; i++) {
    const r = 1 - abs(noise(x * k, y * k, z * k + 3.1 * i)) * 1.7;
    sum += gain * r * r * carry;
    carry = sat(r * 1.5);
    gain *= 0.5;
    k *= 2.03;
  }
  return sum;
}
// Distances to the nearest two feature points on a tiling grid.
export function cells(x, y, period) {
  const X = floor(x),
    Y = floor(y);
  let a = 9,
    b = 9;
  for (let j = -1; j < 2; j++)
    for (let i = -1; i < 2; i++) {
      const h = hash(wrapTo(X + i, period), wrapTo(Y + j, period), 11);
      const d = hypot(X + i + (h & 1023) / 1023 - x, Y + j + ((h >>> 10) & 1023) / 1023 - y);
      if (d < a) ((b = a), (a = d));
      else if (d < b) b = d;
    }
  return [a, b];
}

// ---- colour --------------------------------------------------------------
const linear = (v) => (v <= 0.04045 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4));
const srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * pow(v, 1 / 2.4) - 0.055);
export const ink = (hex) => [
  linear((hex >> 16) / 255),
  linear(((hex >> 8) & 255) / 255),
  linear((hex & 255) / 255),
];
export const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const tint = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export function ramp(stops, k) {
  for (let i = 1; i < stops.length; i++)
    if (k <= stops[i][0] || i === stops.length - 1)
      return mix(stops[i - 1][1], stops[i][1], sat((k - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])));
}

// ---- vectors -------------------------------------------------------------
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit = (a) => {
  const l = hypot(...a);
  return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0];
};

// ---- meshes --------------------------------------------------------------
// One draw. Vertices are { p, n, c, uv, wind, tree } in local scene units.
export class Batch {
  constructor(material, tex = 0) {
    Object.assign(this, { material, tex, points: [], indices: [] });
  }
  get count() {
    return this.points.length;
  }
  point(p, n, c, uv = [0, 0], wind = 0, tree = 255) {
    return this.points.push({ p, n, c, uv, wind, tree }) - 1;
  }
  tri(a, b, c) {
    this.indices.push(a, b, c);
  }
  // rows[i][j] are vertex arguments. Outward normals are derived from the
  // surface unless `keep` is set, with v running to the left of u.
  sheet(rows, { closed = false, flip = false, keep = false } = {}) {
    const m = rows.length,
      n = rows[0].length,
      base = this.count,
      f = flip ? -1 : 1;
    const at = (i, j) => rows[closed ? (i + m) % m : min(m - 1, max(0, i))][min(n - 1, max(0, j))].p;
    for (let i = 0; i < m; i++)
      for (let j = 0; j < n; j++) {
        const v = rows[i][j];
        const nn =
          keep && v.n
            ? v.n
            : unit(cross(sub(at(i, j + 1), at(i, j - 1)), sub(at(i + 1, j), at(i - 1, j)))).map((q) => q * f);
        const c = typeof v.c === "function" ? v.c(nn) : v.c;
        this.point(v.p, nn, c, v.uv, v.wind, v.tree);
      }
    for (let i = 0; i < (closed ? m : m - 1); i++)
      for (let j = 0; j < n - 1; j++) {
        const a = base + i * n + j,
          b = base + ((i + 1) % m) * n + j;
        if (flip) this.indices.push(a, b, a + 1, b, b + 1, a + 1);
        else this.indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    return base;
  }
}

// ---- output --------------------------------------------------------------
const table = seq(256, (n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const crc = (data) => {
  let c = 0xffffffff;
  for (const b of data) c = table[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
// The app samples RGB as sRGB and alpha untouched. Pass linear 0...1 floats,
// so data channels come back out of the sampler unchanged.
export function png(width, height, texel) {
  const row = width * 4,
    pixels = Buffer.alloc(height * row);
  for (let y = 0, o = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = texel(x, y);
      pixels[o++] = round(255 * srgb(sat(r)));
      pixels[o++] = round(255 * srgb(sat(g)));
      pixels[o++] = round(255 * srgb(sat(b)));
      pixels[o++] = round(255 * sat(a));
    }
  }
  // Pick each row's PNG filter by its smallest residue. Halves these tiles.
  const raw = Buffer.alloc(height * (row + 1)),
    trial = Buffer.alloc(row);
  for (let y = 0; y < height; y++) {
    let best = Infinity;
    for (let kind = 0; kind < 5; kind++) {
      let sum = 0;
      for (let i = 0, at = y * row; i < row; i++, at++) {
        const a = i > 3 ? pixels[at - 4] : 0,
          b = y ? pixels[at - row] : 0,
          c = i > 3 && y ? pixels[at - row - 4] : 0;
        const pa = abs(b - c),
          pb = abs(a - c),
          pc = abs(a + b - 2 * c);
        trial[i] = pixels[at] - [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][kind];
        sum += min(trial[i], 256 - trial[i]);
      }
      if (sum >= best) continue;
      best = sum;
      raw[y * (row + 1)] = kind;
      trial.copy(raw, y * (row + 1) + 1);
    }
  }
  const part = (kind, data) => {
    const head = Buffer.alloc(8),
      tail = Buffer.alloc(4);
    head.writeUInt32BE(data.length);
    head.write(kind, 4);
    tail.writeUInt32BE(crc(Buffer.concat([head.subarray(4), data])));
    return Buffer.concat([head, data, tail]);
  };
  const size = Buffer.alloc(13);
  size.writeUInt32BE(width);
  size.writeUInt32BE(height, 4);
  size.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    part("IHDR", size),
    part("IDAT", zlib.deflateSync(raw, { level: 9 })),
    part("IEND", Buffer.alloc(0)),
  ]);
}

// Drops triangles no camera on the set could see, by drawing the mesh from
// each eye toward -z in two wide halves. Only for baked scenery that never
// moves or casts a shadow. A ring of neighbours is kept against gaps.
export function trimUnseen(mesh, eyes, size = 640) {
  const { points, indices } = mesh,
    count = indices.length / 3,
    seen = new Uint8Array(count);
  const depth = new Float32Array(size * size),
    owner = new Int32Array(size * size),
    flat = new Float32Array(points.length * 3);
  for (const eye of eyes)
    for (const yaw of [-0.7, 0.7]) {
      const c = cos(yaw),
        s = sin(yaw);
      points.forEach(({ p }, i) => {
        const x = p[0] - eye[0],
          y = p[1] - eye[1],
          z = eye[2] - p[2],
          w = z * c + x * s;
        flat[3 * i] = (0.5 + (0.5 * (x * c - z * s)) / w) * size;
        flat[3 * i + 1] = (0.5 - (0.5 * y) / w) * size;
        flat[3 * i + 2] = w;
      });
      depth.fill(0);
      owner.fill(-1);
      for (let t = 0; t < count; t++) {
        const [a, b, d] = [3 * indices[3 * t], 3 * indices[3 * t + 1], 3 * indices[3 * t + 2]];
        if (flat[a + 2] < 0.2 || flat[b + 2] < 0.2 || flat[d + 2] < 0.2) continue;
        const [ax, ay, bx, by, dx, dy] = [flat[a], flat[a + 1], flat[b], flat[b + 1], flat[d], flat[d + 1]];
        const area = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
        if (!area) continue;
        const x0 = max(0, floor(min(ax, bx, dx))),
          x1 = min(size - 1, floor(max(ax, bx, dx)) + 1);
        const y0 = max(0, floor(min(ay, by, dy))),
          y1 = min(size - 1, floor(max(ay, by, dy)) + 1);
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const v = ((x - ax) * (dy - ay) - (y - ay) * (dx - ax)) / area,
              w = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / area;
            if (v < -0.01 || w < -0.01 || v + w > 1.01) continue;
            const near = (1 - v - w) / flat[a + 2] + v / flat[b + 2] + w / flat[d + 2],
              o = y * size + x;
            if (near > depth[o]) ((depth[o] = near), (owner[o] = t));
          }
      }
      for (const t of owner) if (t >= 0) seen[t] = 1;
    }
  const used = new Uint8Array(points.length),
    keep = [];
  for (let t = 0; t < count; t++) if (seen[t]) for (let k = 0; k < 3; k++) used[indices[3 * t + k]] = 1;
  for (let t = 0; t < count; t++) {
    const tri = [indices[3 * t], indices[3 * t + 1], indices[3 * t + 2]];
    if (seen[t] || tri.every((i) => used[i])) keep.push(...tri);
  }
  const place = new Map(),
    kept = [];
  mesh.indices = keep.map((i) => {
    if (!place.has(i)) place.set(i, kept.push(points[i]) - 1);
    return place.get(i);
  });
  mesh.points = kept;
}

// Write scene.bin, scene.json and t1.png ... in the TownAssets format.
export function writePack(out, batches, textures, origin = [10, 0, 15]) {
  const chunks = [],
    parts = [];
  let bytes = 0;
  const byte = (v) => min(255, max(0, round(v)));
  for (const { material, tex, points, indices } of batches) {
    if (!points.length || indices.length % 3 || tex > textures.length) throw Error("Bad batch " + material);
    const data = Buffer.alloc(points.length * 20),
      index = Uint32Array.from(indices);
    const lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    points.forEach(({ p, n, c, uv, wind, tree }, i) => {
      const o = 20 * i;
      for (let k = 0; k < 3; k++) {
        const v = p[k] + origin[k];
        const q = round(v * 768);
        if (!(abs(q) < 32768) || !(c[k] >= 0) || !Number.isFinite(n[k]))
          throw Error(`Vertex out of range in material ${material}: ${p} ${n} ${c}`);
        data.writeInt16LE(q, o + 2 * k);
        data[o + 10 + k] = byte(128 + 127 * n[k]);
        data[o + 14 + k] = byte(160 * sqrt(c[k]));
        lo[k] = min(lo[k], v);
        hi[k] = max(hi[k], v);
      }
      for (let k = 0; k < 2; k++)
        data.writeInt16LE(max(-32767, min(32767, round(uv[k] * 1024))), o + 6 + 2 * k);
      data[o + 13] = byte(wind);
      data[o + 17] = byte(tree);
    });
    for (const k of index) if (k >= points.length) throw Error("Bad index in material " + material);
    chunks.push({
      vertex: bytes,
      start: bytes + data.length,
      count: index.length,
      stride: data.length,
      material,
      actor: 0,
      poses: 1,
      tex,
      left: lo[0],
      right: hi[0],
      near: lo[2],
      far: hi[2],
      top: hi[1],
    });
    parts.push(data, Buffer.from(index.buffer));
    bytes += data.length + index.byteLength;
    console.log("  material", material, points.length, "vertices", index.length / 3, "triangles");
  }
  fs.mkdirSync(out, { recursive: true });
  if (!fs.lstatSync(out).isDirectory()) throw Error("Local directory required: " + out);
  const { O_CREAT, O_TRUNC, O_WRONLY, O_NOFOLLOW } = fs.constants;
  const flag = O_CREAT | O_TRUNC | O_WRONLY | O_NOFOLLOW;
  fs.writeFileSync(out + "/scene.bin", Buffer.concat(parts), { flag });
  fs.writeFileSync(out + "/scene.json", JSON.stringify({ chunks, textures: textures.length + 1, bytes }), {
    flag,
  });
  textures.forEach((data, i) => fs.writeFileSync(`${out}/t${i + 1}.png`, data, { flag }));
  console.log(out, bytes, "bytes,", textures.length, "textures");
}
