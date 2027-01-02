// Route 126 • the white caldera
export const name = "Route 126";
export const actors = {
  1: 2,
  2: 3, // Barry and Dean
  3: 7,
  4: 1, // Nikki and Brenda
  // 5 is the Green Shard, owned by the live item layer.
  6: 1,
  7: 3, // Sienna and Pablo
  8: 7,
  9: 2, // Isobel and Leonardo
};

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = { kind: "cliff" };

export default function route126(brush) {
  const { T, root, map, random } = brush;
  const { width, height, tile, solid } = map;
  const { sin, cos, PI, abs, min, max, hypot, round, floor, sqrt } = Math;
  const { smoothstep: smooth, lerp, clamp } = T.MathUtils;
  const tau = PI * 2;
  const range = (a, b) => lerp(a, b, random());
  const vary = (d) => range(-d, d);
  const pick = (a) => a[floor(random() * a.length)];
  const pigments = new Map();
  function rgb(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) => rgb(a).clone().lerp(rgb(b), t);
  const chalk = 0xffefcc,
    milk = 0xdcfffa,
    froth = 0x94f6ec;

  // Own the outdoor floor all the way to the horizon. The compiler's
  // meadow would otherwise grow through the tidal pools and the beach.
  if (brush.terrain) brush.terrain = () => {};

  // Share vertices within each five-tile field culling cell. Keep the sea
  // and its markings in material 0 for Field.metal's local surfHeight.
  const cells = new Map();
  let cell;
  function at(x, z) {
    const key = floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5);
    if (!cells.has(key)) cells.set(key, { p: [], c: [], index: [] });
    cell = cells.get(key);
  }
  const next = () => cell.p.length / 3;
  function vertex(x, y, z, c, value = 1) {
    const col = rgb(c);
    cell.c.push(col.r * value, col.g * value, col.b * value);
    return cell.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => cell.index.push(a, b, c);
  const quad = (a, b, c, d) => cell.index.push(a, b, c, a, c, d);
  function belt(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function lid(a, center, n) {
    for (let i = 0; i < n; i++) tri(a + i, center, a + ((i + 1) % n));
  }

  // BPEE surface behaviours 12 (Dive), 15 (Surf), 17 (beach).
  // Clear collision bits also occur on isolated, inaccessible cliff tops
  // and in the white rock face. They aren't passages across the crater.
  const SEA = 0,
    DIVE = 1,
    BEACH = 2,
    REEF = 3,
    WALL = 4;
  const zone = new Uint8Array(width * height);
  const inside = (x, z) => x >= 0 && x < width && z >= 0 && z < height;
  const type = (x, z) => (inside(x, z) ? zone[z * width + x] : SEA);
  const heads = [];
  let mouth;
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = tile(x, z);
      const coral = t === 0x150 || t === 0x151 || t === 0x158 || t === 0x159;
      const dry = t === 0x71 || t === 0xbe || t === 0x2a4 || t === 0x2a5;
      const deep = t === 0x14e || t === 0x14f || t === 0x201 || t === 0x216;
      zone[x + z * width] = coral
        ? REEF
        : solid(x, z) || dry
          ? WALL
          : t === 0x19e
            ? BEACH
            : deep
              ? DIVE
              : SEA;
      if (t === 0x150) heads.push([x + 0.5, z + 0.5]);
      if (t === 0x26e) mouth = [x, z];
    }

  // Distance to the opposite footprint, signed positive on the inside.
  // A narrow reconstruction kernel rounds the shoulders while retaining
  // the one-tile gaps between the outlying reefs.
  function field(test, radius) {
    const w = width + 2,
      h = height + 2,
      f = new Float32Array(w * h);
    for (let z = -1; z <= height; z++)
      for (let x = -1; x <= width; x++) {
        const same = test(type(x, z));
        let d = radius * radius;
        for (let dz = -radius; dz <= radius; dz++) {
          const v = max(0, abs(dz) - 0.5) ** 2;
          if (v >= d) continue;
          for (let dx = -radius; dx <= radius; dx++) {
            const q = v + max(0, abs(dx) - 0.5) ** 2;
            if (q < d && test(type(x + dx, z + dz)) !== same) d = q;
          }
        }
        f[(z + 1) * w + x + 1] = (same ? 1 : -1) * sqrt(d);
      }
    function sample(x, z) {
      x = clamp(x + 1, 0, w - 1);
      z = clamp(z + 1, 0, h - 1);
      const i = min(w - 2, floor(x)),
        j = min(h - 2, floor(z)),
        k = j * w + i;
      return lerp(lerp(f[k], f[k + 1], x - i), lerp(f[k + w], f[k + w + 1], x - i), z - j);
    }
    return (x, z) => {
      const d = sample(x, z);
      if (abs(d) > 1.25) return d;
      const s = sample(x + 0.62, z) + sample(x - 0.62, z) + sample(x, z - 0.62) + sample(x, z + 0.62);
      return lerp(d, clamp(0.25 * s, d - 0.19, d + 0.19), 0.68 * (1 - smooth(abs(d), 0.12, 1.25)));
    };
  }
  const trench = field((t) => t === DIVE, 5);
  const coast = field((t) => t >= BEACH, 5);
  const cliff = field((t) => t === WALL, 7);
  const sand = field((t) => t === BEACH, 2);

  // Protect the north side of every island from foreground occlusion.
  // At the outdoor pitch the eye rises just over a tile per tile south.
  const clearance = new Float32Array(width * height);
  for (let x = 0; x < width; x++)
    for (let z = 0; z < height; z++) {
      let d = 10;
      for (let k = 0; k < 10; k++) {
        if (type(x, z - k) < REEF) {
          d = k;
          break;
        }
      }
      clearance[x + z * width] = d;
    }
  function ceiling(x, z) {
    const j = clamp(round(z), 0, height - 1);
    let d = 10;
    for (let i = floor(x); i <= floor(x) + 1; i++) {
      const v = clearance[clamp(i, 0, width - 1) + j * width] + z - j;
      d = min(d, v + max(0, abs(i - x) - 0.48) * 3);
    }
    return max(0.25, 0.19 + 0.88 * d);
  }
  const wash = (x, z) =>
    0.48 * cos(0.67 * x - 0.42 * z + sin(0.7 * z)) +
    0.33 * sin(0.31 * x + 0.61 * z + 0.93 * cos(0.74 * x)) +
    0.19 * cos(1.03 * x + 1.26 * z);
  const chop = (x, z) =>
    0.5 * sin(3.17 * z + 0.94 * x + sin(1.55 * x - 0.41 * z)) +
    0.32 * cos(6.13 * z - 1.46 * x + 0.7 * cos(x + z)) +
    0.18 * sin(9.62 * z + 3.78 * x);
  const tooth = (x, z) => 0.52 * sin(4 * x - 3 * z) + 0.28 * cos(7 * z + 8 * x) + 0.2 * cos(14 * x - 11 * z);
  const bed = (x, z) => trench(x, z) + 0.071 * chop(x, z) + 0.044 * tooth(x, z);
  const edge = (x, z) => cliff(x, z) + 0.062 * tooth(x, z) + 0.064 * wash(x, z);

  // Ease into the deeper water of Route 127. Account for the silhouettes
  // just across the seam and use the same swell at the open crossing.
  function channel(z) {
    const u = -0.5;
    const wave =
      0.46 * sin(u * 1.63 + z * 3.72 + 0.7 * sin(3 * u - z)) +
      0.31 * cos(z * 6.5 - u * 0.92) +
      0.23 * sin(u * 5.5 + z * 10.7);
    const drift =
      0.53 * cos(u * 0.48 + z * 0.26 + sin(z * 0.71)) +
      0.47 * sin(z * 0.87 - u * 0.61 + 0.68 * sin(u * 0.97 + z));
    const d = min(
      4,
      abs(z - 31) - 0.5,
      hypot(1.5, max(0, abs(z - 35.5) - 1)),
      hypot(0.5, max(0, abs(z - 51.5) - 1)),
      hypot(1.5, max(0, abs(z - 55.5) - 1)),
      max(0, abs(z - 58.5) - 2),
      hypot(2.5, max(0, abs(z - 62.5) - 3)),
      hypot(2.5, z - 70),
      max(0, abs(z - 77) - 1.6),
    );
    const light = sin(u * 0.67 + z * 0.31 + 1.9 * sin(z * 0.37 - u * 0.24) + 0.51 * wave);
    const c = mix(0x26c6c1, 0x1269b6, smooth(d + 0.29 * drift + 0.15 * wave, 0, 3.72));
    c.lerp(rgb(0x1fa6dc), 0.28 + 0.25 * light);
    c.lerp(rgb(0x54ecd3), 0.68 * (1 - smooth(d + 0.11 * wave - 0.094 * drift, 0.08, 1.54)));
    return c.multiplyScalar(
      0.965 + 0.163 * wave + 0.06 * drift + 0.034 * sin(u * 11 - z * 13) * cos(z * 4.3 + u * 5),
    );
  }

  // A very shallow relief on an opaque field material. Refract the ledge
  // colours into the surface and draw the sun paths across them afterwards.
  function sea(x, z) {
    const b = wash(x, z),
      a = chop(x, z),
      grain = tooth(x, z);
    const d = coast(x, z) + 0.076 * a + 0.12 * b;
    const g = bed(x, z);
    const light = sin(1.42 * x + 0.57 * z + 1.76 * b + 0.44 * a);
    const cloud = sin(0.48 * x + 0.21 * z + 1.2 * b);
    const c = mix(0x1062b8, 0x13b5dc, 0.49 + 0.28 * b + 0.21 * cloud);
    c.lerp(rgb(0x2ddacc), 0.94 * (1 - smooth(-d + 0.5 * b + 0.34 * a, 0.3, 3.9)));
    c.lerp(rgb(0x68f2d7), 0.88 * (1 - smooth(-d, 0.26, 1.31)));
    c.lerp(rgb(0x166f85), 0.93 * smooth(d, -0.64, 0.12));
    if (x < 17 && z < 5) c.lerp(rgb(0x98f4ce), 1 - smooth(-sand(x, z), 0, 1.25));
    if (g > -1.6) {
      const shaft = 0.5 + 0.5 * sin(2.54 * x + 1.44 * z + 0.67 * light + 0.34 * grain + 0.73 * a);
      const floorTint = mix(0x0f225b, 0x174591, 0.48 + 0.31 * b + 0.14 * light);
      floorTint.lerp(rgb(0x152054), 0.84 * smooth(g, 1, 3.9));
      floorTint.lerp(rgb(0x268fc9), (0.12 + 0.07 * cloud) * shaft ** 3);
      floorTint.lerp(rgb(0x166eaf), 0.13 + 0.11 * sin(0.87 * x + 0.74 * z + 1.8 * b + a));
      const shelf = mix(0x1191bb, 0x175fab, smooth(g + 0.22 * b, -0.61, 0.14));
      shelf.lerp(floorTint, smooth(g + 0.096 * a, 0.01, 0.63));
      c.lerp(shelf, smooth(g, -1.47, -0.12));
    }
    const cave = mouth ? hypot((x - mouth[0]) * 0.85, z - mouth[1]) : Infinity;
    if (cave < 1.76) c.lerp(rgb(0x133575), 1 - smooth(cave, 0.65, 1.72));
    c.multiplyScalar(0.97 + 0.135 * a + 0.08 * grain + 0.095 * b + 0.034 * light);
    if (x > width - 4 && z > 31 && z < height)
      c.lerp(channel(z), smooth(x, width - 4, width - 0.5) * smooth(z, 31, 33));
    if (z < 1.4 && x > 20 && g < -0.8) c.lerp(rgb(0x1dbbc9), 0.45 * (1 - smooth(z, -0.5, 1.4)));
    if (x > 36 && x < 49 && z > 38 && z < 51) {
      const basin = crater(x, z) + 0.044 * grain;
      c.lerp(mix(0x1488c1, 0x52e4c5, smooth(basin, 0.29, 0.8)), 1 - smooth(basin, 0.84, 1.2));
    }
    return c;
  }
  function tide(x, z) {
    return 0.009 + 0.008 * chop(x, z) + 0.002 * wash(x, z) - 0.042 * smooth(bed(x, z), -0.14, 0.45);
  }
  const crater = (x, z) => hypot((x - 42.55) / 4.35, (z - 44.8) / 4.84);
  // The outer sea drops below the two adjacent packs. Keep identical
  // samples on each shared border, even where the apron gets coarser.
  for (let Z = -50; Z < height + 15; Z += 5)
    for (let X = -30; X < width + 30; X += 5) {
      const nx = X < 0 || X >= width ? 5 : 20;
      const nz = Z < 0 || Z >= height ? 5 : 20;
      if (nx === 5 || nz === 5) at(floor(X / 15) * 15 + 7, floor(Z / 15) * 15 + 7);
      else at(X + 2, Z + 2);
      const grid = new Int32Array((nx + 1) * (nz + 1));
      for (let j = 0; j <= nz; j++)
        for (let i = 0; i <= nx; i++) {
          const free = i > 0 && i < nx && j > 0 && j < nz;
          const x = X - 0.5 + (5 * (i + (free ? vary(0.19) : 0))) / nx;
          const z = Z - 0.5 + (5 * (j + (free ? vary(0.19) : 0))) / nz;
          if (cliff(x, z) > 0.74 && crater(x, z) > 1.3) continue;
          const drop = smooth(max(-0.5 - z, x - width + 0.5), 0, 0.52);
          const y = tide(x, z) - drop * 0.105;
          const k = j * (nx + 1) + i;
          grid[k] = vertex(x, y, z, sea(x, z)) + 1;
          if (!i || !j) continue;
          const a = grid[k - nx - 2] - 1,
            b = grid[k - 1] - 1,
            c = grid[k] - 1,
            d = grid[k - nx - 1] - 1;
          if (min(a, b, d) < 0) continue;
          if ((i + j) % 2) quad(a, b, c, d);
          else quad(b, c, d, a);
        }
    }

  // Quadratic splines through the tile-edge midpoints. At diagonal
  // contacts turn into the same island, keeping both channels separate.
  function contours(test, draw) {
    const edges = new Map(),
      stride = width + 1;
    function side(x, z, dx, dz) {
      const k = x + z * stride;
      if (!edges.has(k)) edges.set(k, []);
      edges.get(k).push([dx, dz]);
    }
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        if (!test(type(x, z))) continue;
        if (!test(type(x, z - 1))) side(x, z, 1, 0);
        if (!test(type(x + 1, z))) side(x + 1, z, 0, 1);
        if (!test(type(x, z + 1))) side(x + 1, z + 1, -1, 0);
        if (!test(type(x - 1, z))) side(x, z + 1, 0, -1);
      }
    while (edges.size) {
      const start = edges.keys().next().value,
        path = [];
      let p = start,
        dx = 0,
        dz = 0;
      do {
        path.push([(p % stride) - 0.5, floor(p / stride) - 0.5]);
        const steps = edges.get(p),
          turn = steps.findIndex(([u, v]) => u === -dz && v === dx);
        const step = steps.splice(max(0, turn), 1)[0];
        dx = step[0];
        dz = step[1];
        if (!steps.length) edges.delete(p);
        p += dx + stride * dz;
      } while (p !== start);
      const loop = [],
        n = path.length;
      for (let i = 0; i < n; i++) {
        const [a, b] = path[(i + n - 1) % n],
          [u, v] = path[i],
          [c, d] = path[(i + 1) % n];
        for (let k = 0; k < 5; k++) {
          const t = k / 5,
            l = 0.5 * (1 - t) ** 2,
            r = 0.5 * t * t;
          const x = u + (a - u) * l + (c - u) * r,
            z = v + (b - v) * l + (d - v) * r;
          const tx = lerp(u - a, c - u, t),
            tz = lerp(v - b, d - v, t),
            len = hypot(tx, tz);
          loop.push([x, z, tz / len, -tx / len]);
        }
      }
      draw(loop);
    }
  }

  // Project thin brush marks onto the moving skin. The bow can be either
  // side of the stroke, so little backwash curls can run against the swell.
  function stroke(x, z, u, v, r, bow, c, h = 0.028, n = 5) {
    const len = hypot(u, v),
      dx = -v / len,
      dz = u / len;
    let prev;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        k = sin(t * PI),
        w = r * k * (1.38 - 0.76 * t);
      const a = x + t * u + k * dx * bow,
        b = z + t * v + k * dz * bow;
      const y = tide(a, b) + h + 0.004 * k;
      const j = vertex(a - w * dx, y, b - w * dz, c, 0.82 + 0.18 * k);
      if (i && i < n) vertex(a + w * dx, y, b + w * dz, c);
      if (i === 1) tri(prev, j + 1, j);
      else if (i === n) tri(prev, prev + 1, j);
      else if (i) quad(prev, prev + 1, j + 1, j);
      prev = j;
    }
  }
  function dab(x, y, z, w, d, angle, c) {
    const u = cos(angle),
      v = sin(angle);
    const k = vertex(x - w * u, y, z - w * v, c, 0.85);
    vertex(x - d * v, y, z + d * u, c);
    vertex(x + w * u, y, z + w * v, c, 0.92);
    vertex(x + d * v, y, z - d * u, c, 1.08);
    quad(k, k + 1, k + 2, k + 3);
  }

  // Alternating cool faces and light-catching lips just under the
  // surface. The dark floor always starts inside the last Surf-only tile.
  contours(
    (t) => t === DIVE,
    (loop) => {
      const row = ([x, z, nx, nz]) => {
        const curl = chop(x, z),
          b = wash(x, z);
        const fold = 0.03 + 0.079 * curl + 0.037 * tooth(x, z);
        const sun = 0.49 - 0.35 * nx - 0.14 * nz;
        const rim = mix(0x129ac8, 0x6af1df, 0.27 + 0.27 * b + 0.35 * sun);
        const foot = mix(0x113975, 0x1567ac, sun);
        const a = next();
        for (const [offset, h, c] of [
          [0.31 + 0.09 * b, 0.014, sea(x + nx * 0.34, z + nz * 0.34)],
          [0.15 + 0.07 * b, 0.023, 0x199bcc],
          [0.055, 0.025, rim],
          [-0.026, 0.023, 0x1668ae],
          [-0.16 - 0.04 * curl, 0.022, foot],
          [-0.34 - 0.088 * b, 0.014, sea(x - nx * 0.37, z - nz * 0.37)],
        ]) {
          const u = x + nx * (offset + fold),
            v = z + nz * (offset + fold);
          vertex(u, tide(u, v) + h, v, c, 0.9 + 0.12 * curl + 0.11 * b + 0.08 * sun);
        }
        return a;
      };
      for (let i = 0; i < loop.length; i += 15) {
        at(loop[i][0], loop[i][1]);
        let a = row(loop[i]);
        for (let j = i + 1; j <= min(i + 15, loop.length); j++) {
          const b = row(loop[j % loop.length]);
          for (let k = 0; k < 5; k++) quad(a + k, a + k + 1, b + k + 1, b + k);
          a = b;
        }
      }
      for (let i = 0; i < loop.length; i += 2 + floor(random() * 7)) {
        const [x, z, u, v] = loop[i];
        at(x, z);
        const l = range(0.19, 0.58);
        stroke(
          x + 0.12 * u + v * l * 0.4,
          z + 0.12 * v - u * l * 0.4,
          -v * l,
          u * l,
          range(0.013, 0.038),
          vary(0.066),
          pick([0x46dcec, 0x7cecea, 0x3abfd8]),
          0.04,
        );
        if (random() < 0.38) {
          const a = x - u * 0.39,
            b = z - v * 0.39;
          stroke(a, b, -v * l * 0.73, u * l * 0.73, 0.029, 0.034, 0x1e5e9c, 0.021);
        }
      }
    },
  );

  // Scatter crossing sun paths in schools, with broad areas of quiet
  // glass between them. A split crest has a blue lee side and silver trim.
  for (let i = 0; i < 1850; i++) {
    const x = range(-10, width + 3),
      z = range(-2, height + 8);
    const depth = bed(x, z);
    if (coast(x, z) > -0.25 || abs(depth) < 0.29) continue;
    at(x, z);
    const length = range(0.29, 1.17),
      heading = 0.09 + 0.16 * wash(x, z);
    const c = sea(x, z),
      light = mix(c, 0x8ceefa, depth > 0 ? 0.085 : 0.25);
    const spark = i % 7 === 0;
    stroke(x, z, length, length * heading, 0.055, 0.078, mix(c, 0x153b92, 0.32), 0.017);
    stroke(
      x + 0.024,
      z - 0.039,
      length * 0.91,
      length * heading,
      range(0.019, 0.05),
      0.079,
      spark ? froth : light,
      0.031,
    );
    if (i % 3 === 0) {
      stroke(x + length * 0.56, z + 0.14, length * 0.63, 0.014, 0.024, 0.032, light, 0.023);
      stroke(x - 0.21, z + 0.079, 0.27, 0.048, 0.016, 0.033, light, 0.03);
    }
    if (spark) {
      const a = x + length * 0.38,
        b = z + heading * 0.38 + 0.028;
      dab(a, tide(a, b) + 0.045, b, 0.135, 0.024, 0.07, milk);
      dab(a, tide(a, b) + 0.048, b, 0.018, 0.083, 0.07, milk);
      dab(a + 0.27, tide(a + 0.27, b - 0.17) + 0.03, b - 0.17, 0.052, 0.029, 0, froth);
    }
  }
  for (let i = 0; i < 370; i++) {
    const x = range(-3, 79),
      z = range(0, 81);
    if (coast(x, z) > -0.58 || abs(bed(x, z)) < 0.56) continue;
    at(x, z);
    const c = mix(sea(x, z), 0x70f9ea, bed(x, z) > 0 ? 0.046 : 0.17);
    for (let j = 0; j < 6; j++) {
      const a = x + vary(0.87),
        b = z + vary(0.59),
        u = range(0.32, 0.82);
      stroke(a, b, u, 0.21, 0.022, 0.09, c, 0.018);
      stroke(a + u, b + 0.21, 0.26, -0.23, 0.014, -0.068, c, 0.018);
    }
  }

  // Clinging foam breaks around the leeward side of each rock. Keep
  // whitecaps out of the large open sections of the blue trench.
  contours(
    (t) => t >= BEACH,
    (loop) => {
      for (let i = 0; i < loop.length;) {
        const [x, z] = loop[i],
          count = min(loop.length - i, 4 + floor(11 * random()));
        at(x, z);
        let last;
        for (let j = 0; j <= count; j++) {
          const [u, v, nx, nz] = loop[(i + j) % loop.length];
          const a = chop(u, v),
            t = sin((PI * j) / count);
          const c = mix(0x3ccdcc, milk, 0.48 + 0.29 * t + 0.2 * a);
          const d = 0.105 + 0.079 * a + 0.047 * wash(u, v);
          const w = 0.009 + t * (0.081 + 0.05 * a + 0.037 * nx);
          const k = next();
          for (const [r, h, col] of [
            [d - w, 0.023, 0x39c5c4],
            [d, 0.042, c],
            [d + w, 0.034, froth],
          ]) {
            const s = u + r * nx,
              q = v + r * nz;
            vertex(s, tide(s, q) + h, q, col);
          }
          if (j) {
            quad(last, k, k + 1, last + 1);
            quad(last + 1, k + 1, k + 2, last + 2);
          }
          last = k;
          if (j % 3 === 1 && random() < 0.76) {
            const m = range(0.23, 0.41),
              s = u + nx * m,
              q = v + nz * m;
            dab(s, tide(s, q) + 0.03, q, range(0.038, 0.1), range(0.019, 0.05), 0, froth);
            if (random() < 0.47) stroke(s, q, -nz * 0.29, nx * 0.29, 0.021, -0.047, 0x76ecdb, 0.027);
          }
        }
        i += count + floor(3 * random());
      }
    },
  );

  // The crescent beach on the far side of the shard reef is just five
  // exposed sand tiles. Follow its returns into the water on three sides.
  function beachHeight(x, z) {
    return 0.047 * smooth(sand(x, z) + 0.057 * chop(x, z), -0.19, 0.2) + 0.003 * tooth(x, z);
  }
  at(13, 1);
  for (let j = 0; j <= 40; j++)
    for (let i = 0; i <= 40; i++) {
      const x = 10.95 + i / 8,
        z = -0.5 + j / 8;
      const d = sand(x, z) + 0.057 * chop(x, z);
      const c = mix(0x8ce8cb, 0xffcd80, smooth(d, -0.28, 0.05));
      c.lerp(rgb(0xffedaf), smooth(d, -0.02, 0.31));
      const k = vertex(x, d < -0.24 ? -0.06 : beachHeight(x, z), z, c, 0.97 + 0.09 * tooth(x, z));
      if (i && j) quad(k - 42, k - 1, k, k - 41);
    }
  for (let i = 0; i < 220; i++) {
    const x = range(12.45, 14.6),
      z = range(-0.43, 2.5);
    if (sand(x, z) < 0.045 || hypot(x - 14, z - 1) < 0.32) continue;
    dab(
      x,
      beachHeight(x, z) + 0.01,
      z,
      range(0.013, 0.061),
      range(0.013, 0.036),
      vary(1),
      pick([0xc28a5e, 0xfff1b8, 0xeaae67]),
    );
  }

  // The pale terraces close around a little glimpse of the inner lake.
  // Wind flutes run across the water-cut benches at a different frequency
  // from the high ash bands. Leave saddles for the great natural bridges.
  const caldera = (x, z) => x > 25 && x < 60 && z > 33 && z < 61;
  const rib = (x, z) =>
    0.48 * sin(2.58 * x + 0.58 * z + wash(x, z)) + 0.32 * cos(3.49 * z + x) + 0.2 * cos(6.77 * x - 1.54 * z);
  function relief(x, z) {
    const d = edge(x, z);
    // At re-entrant corners keep a full board-width slot through the foam.
    const u = round(x),
      v = round(z);
    if (d < -0.1 || (type(u, v) < REEF && max(abs(x - u), abs(z - v)) < 0.34)) return -0.18;
    const b = wash(x, z),
      a = rib(x, z),
      c = tooth(x, z);
    const foot = 0.27 + 0.05 * c + 0.14 * a;
    const shelf = d + 0.22 * b + 0.12 * a;
    let h = -0.14 + 0.39 * smooth(d, -0.1, 0.17) + foot * smooth(d, 0.01, 0.37);
    h += 0.36 * smooth(shelf, 0.21, 0.63) + 0.18 * smooth(shelf, 0.75, 0.98);
    if (caldera(x, z)) {
      const r = crater(x, z) + 0.04 * a + 0.074 * b;
      const saddle = 1 - smooth(hypot((x - 44.6) * 0.56, z - 58.16), 1, 3);
      const wall = 1.26 + 0.38 * b + 0.29 * a + 0.15 * c;
      h += wall * smooth(shelf, 0.7, 1.21);
      h += (0.93 + 0.33 * b + 0.32 * a) * smooth(shelf, 1.69, 2.11);
      h += smooth(shelf, 2.17, 3.62) * (0.89 + 0.45 * sin(x + z * 0.2) + 0.24 * a);
      h += smooth(shelf, 3.71, 5.5) * (0.92 + 0.73 * b + 0.52 * a);
      h *= 1 - 0.84 * saddle;
      h = lerp(-0.17, h, smooth(r, 0.74, 1.38));
    } else {
      h += smooth(shelf, 0.93, 1.36) * (0.53 + 0.29 * a + 0.27 * b);
      h += smooth(shelf, 1.39, 2.75) * (0.93 + 0.62 * b + 0.24 * c);
    }
    return min(h, ceiling(x, z));
  }
  const highland = (x, z) =>
    caldera(x, z) ||
    (x > 14 && x < 32 && z > 19 && z < 28) ||
    (x > 52 && x < 62 && z > 22 && z < 28) ||
    (x < 14 && z > 37 && z < 58) ||
    (z > 67 && x > 14 && x < 72);
  function stone(x, z, h) {
    const a = rib(x, z),
      b = wash(x, z),
      m = tooth(x, z);
    const white = highland(x, z);
    const light = 0.43 + 0.21 * b + 0.23 * a + 0.12 * m;
    const wet = mix(0x164863, 0x4f928b, light);
    const low = white ? mix(0x74859b, 0xc1b7a2, light) : mix(0x404d70, 0x847975, light);
    const upper = white ? mix(0xc9c7bb, 0xfff0c9, light) : mix(0x886e69, 0xd29f75, light);
    const y = h + 0.13 * a + 0.13 * b;
    const c = wet.lerp(low, smooth(y, 0.04, 0.43)).lerp(upper, smooth(y, 0.25, 1.09));
    const layer = sin(7.3 * y + 0.39 * x - 0.54 * z) + 0.27 * m;
    c.multiplyScalar(1 + 0.09 * layer + 0.045 * m - 0.16 * smooth(layer, 0.69, 1));
    const moss =
      smooth(b + 0.3 * a + 0.29 * m + 0.24 * cos(2 * x + z), 0.12, 0.54) *
      smooth(edge(x, z), 0.41, 1.11) *
      smooth(h, 0.42, 1);
    return c.lerp(mix(0x237063, 0xafcb49, 0.47 + 0.34 * b + 0.17 * m), moss);
  }
  // Indexed, irregular triangulation. Omit patches that are completely
  // submerged instead of layering another full terrain under the ocean.
  for (let Z = 0; Z < height; Z += 5)
    for (let X = 0; X < width; X += 5) {
      at(X + 2, Z + 2);
      const n = 20,
        stride = n + 1,
        grid = new Int32Array(stride * stride);
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          const free = i > 0 && i < n && j > 0 && j < n;
          const x = X - 0.5 + (i + (free ? vary(0.19) : 0)) / 4;
          const z = Z - 0.5 + (j + (free ? vary(0.19) : 0)) / 4;
          const k = j * stride + i;
          if (cliff(x, z) < -0.66) continue;
          const y = relief(x, z);
          grid[k] = vertex(x, y, z, stone(x, z, y)) + 1;
          if (!i || !j) continue;
          const a = grid[k - stride - 1] - 1,
            b = grid[k - 1] - 1,
            c = grid[k] - 1,
            d = grid[k - stride] - 1;
          if (min(a, b, d) < 0) continue;
          if (abs(cell.p[3 * a + 1] - y) < abs(cell.p[3 * b + 1] - cell.p[3 * d + 1])) quad(a, b, c, d);
          else quad(b, c, d, a);
        }
    }

  // Rounded, sheared strata. Individual bedding planes recede at their
  // joints, then flare back out to a thin sunlit cap. Coordinates in each
  // row are relative height, radius and albedo.
  function stack(x, y, z, w, h, d, turn, rows, n = 9, lean = 0) {
    const cs = cos(turn),
      sn = sin(turn),
      phase = random() * tau;
    const ring = [];
    for (let j = 0; j < n; j++) {
      const a = ((j + vary(0.14)) * tau) / n;
      const r = 1 + 0.095 * sin(a * 3 + phase) + vary(0.065);
      ring.push([cos(a) * r, sin(a) * r, vary(0.056), range(0.82, 1.07)]);
    }
    let prev;
    for (const [f, r, c] of rows) {
      const k = next();
      for (const [u, v, step, tint] of ring) {
        const scale = r * (1 + 0.045 * sin(5 * f + u * 4 + v * 2 + phase));
        const dx = w * (scale * u + f * lean),
          dz = d * scale * v;
        const px = x + dx * cs - dz * sn,
          pz = z + dx * sn + dz * cs;
        const py = y + h * (f + step * r);
        vertex(px, py, pz, c, tint);
      }
      if (prev !== undefined) belt(prev, k, n);
      prev = k;
    }
    const [f, , c] = rows.at(-1);
    lid(prev, vertex(x + w * f * lean * cs, y + h * (f + 0.025), z + w * f * lean * sn, c, 1.09), n);
  }
  function pebble(x, y, z, s, c, d = s * 0.78, h = s * 0.64) {
    stack(
      x,
      y,
      z,
      s,
      h,
      d,
      vary(PI),
      [
        [-0.32, 0.79, mix(c, 0x14385a, 0.64)],
        [0.31, 1, mix(c, 0x384c69, 0.37)],
        [0.93, 0.61, c],
      ],
      6,
      vary(0.24),
    );
  }
  const limestone = [0xf7e7c2, 0xd7cdc0, 0xffedcc, 0xe6d6b7];
  const basalt = [0xb18b74, 0x817579, 0x667082, 0xb79479];
  function spire(x, y, z, w, h, d, turn, white = true, moss = false) {
    const crown = pick(white ? limestone : basalt);
    const middle = mix(crown, 0x49557c, 0.44);
    const foot = mix(middle, 0x18415c, 0.69);
    const rim = moss ? 0x5a9845 : crown;
    const seam = mix(middle, 0x2c4168, 0.68);
    stack(
      x,
      y,
      z,
      w,
      h,
      d,
      turn,
      [
        [-0.1, 0.92, foot],
        [0.12, 1, middle],
        [0.29, 0.82, foot],
        [0.34, 0.8, seam],
        [0.39, 1, middle],
        [0.61, 0.89, crown],
        [0.67, 0.84, middle],
        [0.69, 0.77, seam],
        [0.72, 0.85, middle],
        [0.86, 0.84, crown],
        [0.95, 0.74, rim],
        [1, 0.48, moss ? 0xa6c948 : mix(crown, chalk, 0.34)],
      ],
      10,
      vary(0.19),
    );
  }

  // Low outcrops leave ample room between the pairs of patrolling trainers.
  // The reef at the east boundary is split across the two route packs.
  const reefs = [];
  for (const [x, z] of heads) {
    at(x, z);
    const w = x > width - 1 ? 0.44 : 0.92;
    const u = min(width - 0.96, x),
      v = z + vary(0.07);
    const h = range(0.46, 0.94);
    reefs.push([u, h - 0.083, v, w]);
    stack(
      u,
      -0.074,
      v,
      w,
      h,
      0.93,
      vary(0.22),
      [
        [0, 1.12, 0x185374],
        [0.27, 1, 0x326479],
        [0.57, 0.89, 0x545f7c],
        [0.64, 0.77, 0x38465e],
        [0.73, 0.83, 0x897b78],
        [1, 0.49, pick(basalt)],
      ],
      9,
      vary(0.09),
    );
    for (let j = 0; j < 6; j++) {
      const a = ((j + random()) * tau) / 6,
        sx = u + cos(a) * w * 0.8,
        sz = v + 0.73 * sin(a);
      const s = range(0.19, 0.35);
      pebble(sx, 0.015, sz, s, pick(basalt), s * 0.91, s * range(0.66, 1.53));
    }
    if (w > 0.5 && random() < 0.43) {
      const s = range(0.19, 0.35);
      pebble(x + vary(0.22), h - 0.12, z + vary(0.19), s, 0xd4aa84, s * 0.76, s * 0.51);
    }
  }

  for (let x = 0; x < width; x++)
    if (tile(x, 0) === 0x158) {
      at(x, 0);
      stack(
        x + 0.5,
        -0.064,
        -0.14,
        0.94,
        0.58,
        0.62,
        0,
        [
          [0, 1, 0x164765],
          [0.37, 1, 0x3b6372],
          [0.81, 0.78, 0x746d72],
          [1, 0.51, 0xc49c79],
        ],
        10,
      );
    }

  // Crags along the waterline. A few leave the warm underlayer exposed.
  // Keep the rock toes over solid terrain, including the narrows in the west.
  contours(
    (t) => t === WALL,
    (loop) => {
      for (let i = 0; i < loop.length; i += 3 + floor(random() * 5)) {
        const [x, z, u, v] = loop[i],
          white = highland(x, z);
        const s = range(0.21, 0.59),
          a = x - u * s * 0.71,
          b = z - v * s * 0.71;
        if (cliff(a, b) < 0.09 || a < 0 || a > 79 || b < 0 || b > 79) continue;
        at(a, b);
        const h = min(ceiling(a, b) * 0.75, range(0.67, 1.71) * s + 0.18);
        const yaw = Math.atan2(u, -v);
        const top = pick(white ? limestone : basalt);
        stack(
          a,
          -0.082,
          b,
          s * 0.9,
          h,
          s * 0.66,
          yaw,
          [
            [-0.13, 1, 0x163c67],
            [0.29, 1, 0x36657a],
            [0.49, 0.79, 0x4a6276],
            [0.55, 0.91, mix(top, 0x3d5266, 0.62)],
            [0.86, 0.87, top],
            [1, 0.59, top],
          ],
          7,
          vary(0.18),
        );
        if (random() < 0.72) pebble(x + v * 0.29, 0.012, z - u * 0.29, s * 0.39, 0x7f9293);
      }
    },
  );

  // Tapered stems for coral, palms and the ropes of leaves hanging from
  // the arches. Choose a cross section perpendicular to the actual stem.
  function stem(x, y, z, a, b, c, r, s, base, tip, n = 5) {
    const dir = new T.Vector3(a - x, b - y, c - z).normalize();
    const u = new T.Vector3(0, 0, 1);
    if (abs(dir.z) > 0.89) u.set(1, 0, 0);
    u.cross(dir).normalize();
    const v = new T.Vector3().crossVectors(u, dir);
    const start = next();
    for (const [px, py, pz, w, tint] of [
      [x, y, z, r, base],
      [a, b, c, s, tip],
    ]) {
      for (let i = 0; i < n; i++) {
        const t = (i * tau) / n,
          dx = cos(t) * w,
          dz = sin(t) * w;
        vertex(px + u.x * dx + v.x * dz, py + u.y * dx + v.y * dz, pz + u.z * dx + v.z * dz, tint);
      }
    }
    belt(start, start + n, n);
    lid(start + n, vertex(a, b, c, tip), n);
  }

  // Folded, curved blades. Two ranks of pointed leaves surround a short
  // inflorescence, with a few of the sheltered plants in full bloom.
  function blade(x, y, z, yaw, len, w, lift, arch, base, tip) {
    const u = cos(yaw),
      v = sin(yaw),
      k = next();
    vertex(x, y, z, base);
    for (const t of [0.37, 0.72]) {
      const r = sin(t * PI),
        c = mix(base, tip, t);
      const a = x + u * len * t,
        b = z + v * len * t,
        h = y + lift * t + arch * r;
      vertex(a - v * w * r, h, b + u * w * r, c, 0.81);
      vertex(a, h + w * 0.37, b, c, 1.1);
      vertex(a + v * w * r, h, b - u * w * r, c);
    }
    vertex(x + u * len, y + lift, z + v * len, tip);
    tri(k, k + 1, k + 2);
    tri(k, k + 2, k + 3);
    quad(k + 1, k + 4, k + 5, k + 2);
    quad(k + 2, k + 5, k + 6, k + 3);
    tri(k + 4, k + 7, k + 5);
    tri(k + 5, k + 7, k + 6);
  }
  function bloom(x, y, z, s, col) {
    const center = vertex(x, y + s * 0.29, z, 0xffae26);
    for (let j = 0; j < 5; j++) {
      const t = (j * tau) / 5 + 0.38,
        u = s * cos(t),
        v = s * sin(t);
      const k = vertex(x + 0.63 * u - 0.45 * v, y + 0.26 * s, z + 0.63 * v + 0.45 * u, col);
      vertex(x + u, y + 0.42 * s, z + v, col, 1.16);
      vertex(x + 0.63 * u + 0.45 * v, y + 0.28 * s, z + 0.63 * v - 0.45 * u, col);
      quad(center, k, k + 1, k + 2);
    }
    pebble(x, y + 0.32 * s, z, 0.29 * s, 0xffd742);
  }
  function tuft(x, y, z, s, flower) {
    const tint = pick([0x8dcc38, 0xb9de4a, 0x56bc65, 0x92db66]);
    for (let j = 0; j < 8; j++) {
      const f = j / 8;
      blade(
        x,
        y,
        z,
        j * 2.41 + vary(0.24),
        s * (1 - 0.56 * f),
        s * 0.21,
        s * (0.04 + f * 0.96),
        s * 0.31,
        0x125347,
        tint,
      );
    }
    if (flower) {
      for (let j = 0; j < 3; j++) {
        const dx = s * cos(j * 2.1) * 0.25,
          dz = s * sin(j * 2.1) * 0.25;
        bloom(x + dx, y + s * (0.79 + j * 0.13), z + dz, s * 0.33, flower);
      }
    }
  }
  function vine(x, y, z, l) {
    let a = x,
      b = y,
      c = z;
    for (let j = 1; j <= 7; j++) {
      const f = j / 7,
        px = x + 0.09 * sin(5 * f),
        py = y - l * f,
        pz = z + 0.095 * sin(f * PI);
      stem(a, b, c, px, py, pz, 0.024 - f * 0.012, 0.022 - f * 0.012, 0x346548, 0x648834, 3);
      blade(
        px,
        py,
        pz,
        j % 2 ? 0.31 : 2.58,
        0.28 - 0.14 * f,
        0.095 - 0.04 * f,
        -0.21,
        0.056,
        0x21634e,
        pick([0x91bf3c, 0x67aa40, 0xacd94d]),
      );
      a = px;
      b = py;
      c = pz;
    }
  }

  // Each frond is a continuous spine with paired, separated leaflets.
  function palm(x, y, z, h, lean) {
    const crownX = x + lean,
      crownY = y + h;
    let px = x,
      py = y;
    for (let j = 1; j <= 9; j++) {
      const t = j / 9,
        ax = x + lean * t * (1.48 - 0.48 * t),
        ay = y + h * t;
      stem(px, py, z, ax, ay, z, h * (0.077 - 0.032 * t), h * (0.061 - 0.03 * t), 0x754234, 0xd19556, 7);
      px = ax;
      py = ay;
    }
    for (let j = 0; j < 10; j++) {
      const yaw = j * 2.4 + vary(0.14),
        u = cos(yaw),
        v = sin(yaw);
      const l = h * range(0.58, 0.81) * (1 - 0.024 * j),
        turn = vary(0.19);
      const tint = pick([0x71b831, 0xb8d849, 0x85c64d, 0x42a959]);
      const pt = (t, w, fall) => {
        const a = l * t,
          b = w + turn * t * t;
        return [
          crownX + u * a - v * b,
          crownY + l * ((0.058 * j - 0.43) * t + 0.44 * sin(PI * t)) - fall,
          z + v * a + u * b,
        ];
      };
      const start = next();
      for (let m = 0; m <= 9; m++) {
        const f = m / 9;
        for (const side of [1, -1])
          vertex(...pt(f, side * l * (0.078 - 0.069 * f), 0.008), mix(0x207456, tint, f));
        if (m) quad(start + 2 * m - 2, start + 2 * m, start + 2 * m + 1, start + 2 * m - 1);
      }
      for (let m = 0; m < 8; m++) {
        const t = 0.06 + m * 0.101;
        for (const side of [-1, 1]) {
          const w = l * side * (0.16 * sin(t * PI) + 0.049);
          const c = mix(0x157450, tint, 0.26 + 0.81 * t);
          const p = vertex(...pt(t, 0, 0), c, 0.86);
          vertex(...pt(t + 0.095, 0, 0), c, 1.09);
          vertex(...pt(t + 0.16, w * 0.69, 0.046 * l), tint);
          vertex(...pt(t + 0.19, w, 0.094 * l), tint, 0.82);
          if (side > 0) quad(p, p + 3, p + 2, p + 1);
          else quad(p, p + 1, p + 2, p + 3);
        }
      }
    }
    for (let i = 0; i < 4; i++)
      pebble(
        px + h * 0.065 * cos(i * 1.6),
        py - h * 0.046,
        z + h * 0.065 * sin(i * 1.6),
        h * 0.063,
        i % 2 ? 0xeeac33 : 0x9a662a,
        h * 0.062,
        h * 0.1,
      );
  }

  // Wind-cut windows. Sweep a broken oval section around the opening,
  // with a blue-grey soffit, receding seams and an ivory brow. The lower
  // legs sink into solid coastal rock, never bridging a playable lane.
  function windowRock(x, z, y, r, h, w, angle, green, channel = false) {
    at(x, z);
    const cs = cos(angle),
      sn = sin(angle);
    const loc = (a, b, c) => [x + a * cs - c * sn, y + b, z + c * cs + a * sn];
    const ring = [
      [1, 0.03, 0xffebc5],
      [0.88, 0.63, 0xffe6bc],
      [0.61, 0.86, 0xe0cbb2],
      [0.51, 0.81, 0xb19889],
      [0.44, 0.96, 0xe9d6b5],
      [-0.19, 1, 0xf0dbb7],
      [-0.63, 0.86, 0xcdbba8],
      [-0.93, 0.54, 0x9e9c9b],
      [-1, 0.15, 0x65748b],
      [-0.97, -0.49, 0x48607b],
      [-0.66, -0.83, 0x738395],
      [0.2, -0.98, 0xb7ac9e],
      [0.76, -0.72, 0xe3d3b5],
    ];
    const axis = (t) => [
      cos(t) * r + 0.12 * sin(2 * t),
      h * sin(t) + w * 0.17 * sin(5 * t),
      w * (0.21 * sin(3 * t) + 0.13 * cos(6 * t)),
    ];
    const n = 32;
    for (let i = 0; i <= n; i++) {
      const t = (PI * i) / n,
        [u, v, d] = axis(t);
      const s = w * (1 + 0.11 * cos(9 * t) + 0.33 * cos(t) ** 4 + 0.053 * sin(17 * t));
      const k = next();
      for (const [rad, dz, c] of ring) {
        const offset = s * rad * (1 + vary(0.082));
        const a = u + offset * cos(t),
          b = v + offset * sin(t),
          f = d + s * (dz + vary(0.046));
        // A sea-green mineral seam follows the recessed bed across
        // the main span. Broader, warm limestone catches the light above.
        const pigment = channel
          ? mix(
              c,
              rad === 0.51 ? 0x387982 : rad === 0.44 ? 0x83c5b2 : rad < -0.6 ? 0x405579 : 0xffdeaa,
              0.48 + 0.31 * sin(3 * t) ** 2,
            )
          : c;
        vertex(...loc(a, b, f), pigment, 0.91 + 0.075 * cos(17 * t) + vary(0.06));
      }
      if (i) belt(k - ring.length, k, ring.length);
    }
    for (let side of [-1, 1]) {
      const [a, b, c] = loc(side * r, -0.12, 0.04);
      spire(a, b, c, w * 1.36, h * 0.69, w * 1.21, angle, true, green);
      const [dx, dy, dz] = loc(side * (r + w * 0.59), h * 0.49, 0.3 * w);
      pebble(dx, dy, dz, w * 0.73, 0xe9dac2, w * 0.82, w * 0.96);
    }
    if (!green) return;
    for (let j = 0; j < 14; j++) {
      const t = range(0.54, 2.6),
        [u, v, d] = axis(t);
      const [a, b, c] = loc(u + w * 0.73 * cos(t), v + w * 0.8 * sin(t), d + w * 0.16);
      pebble(a, b, c, w * range(0.34, 0.66), pick([0x568839, 0x9cb542, 0x75a336]), w * 0.58, w * 0.32);
      tuft(a, b + w * 0.12, c, w * range(0.29, 0.56), j % 5 ? null : 0xff7843);
    }
    for (const f of [0.23, 0.275, 0.34, 0.57, 0.628, 0.67, 0.72, 0.78]) {
      const [a, b, c] = axis(PI * f);
      vine(...loc(a, b + w * 0.24, c + w * 0.92), w * range(1, 2.25));
    }
  }

  // Broad shoulders framing the Sootopolis channel, then the eastern
  // pinnacles and the sheltering western cliffs.
  for (const [x, z, w, h, d] of [
    [39.2, 58.4, 1.8, 4.9, 1.57],
    [40.7, 59.3, 1.25, 3.26, 1.05],
    [37.4, 59.6, 1.1, 2.57, 0.76],
    [35.4, 58.55, 1.39, 3.34, 1.06],
    [49.42, 57.89, 1.19, 3.69, 1.03],
    [51.3, 57.13, 1.08, 4.8, 0.92],
    [52.7, 57.45, 0.94, 2.35, 0.83],
    [54.6, 54.8, 1.48, 4.77, 1.47],
    [56.21, 52.36, 1.25, 4.19, 1.37],
    [57.42, 47.57, 1.37, 4.68, 1.46],
    [58.83, 45.61, 0.71, 2.66, 1.03],
    [56.26, 42.66, 1.36, 2.95, 1.21],
    [30.65, 54.66, 1.3, 4.59, 1.36],
    [28.43, 52.28, 1.08, 3.59, 1.31],
    [27.45, 48.46, 1.41, 4.05, 1.56],
    [27, 45.1, 0.83, 2.97, 1.08],
    [31.66, 40.8, 1.22, 3.46, 1.43],
    [33.32, 39.5, 1.16, 3.31, 1.58],
    [22.1, 72.55, 1.07, 2.17, 1.08],
    [6.6, 55.34, 1.21, 3.22, 1.11],
    [25.1, 23.7, 1.23, 2.84, 1],
    [56.5, 24.45, 0.71, 1.56, 0.66],
    [11.55, 47.71, 1.08, 2.16, 1],
    [62.42, 49.6, 0.86, 1.55, 0.79],
    [55.36, 75.94, 0.86, 1.43, 0.82],
    [69.81, 70.06, 0.93, 1.72, 0.86],
  ]) {
    at(x, z);
    spire(x, -0.07, z, w, h, d, vary(0.42), true, true);
    tuft(x, h - 0.086, z, w * 0.56, 0xff8952);
    for (let j = 0; j < 4; j++) {
      const a = 0.18 + j * 0.93;
      const px = x + cos(a) * w * 0.89,
        pz = z + sin(a) * d * 0.89;
      if (cliff(px, pz) < 0.34) continue;
      const cap = min(h * range(0.39, 0.84), ceiling(px, pz) * 0.74);
      spire(
        px,
        -0.065,
        pz,
        min(w * 0.46, cliff(px, pz) + 0.04),
        cap,
        min(d * 0.45, cliff(px, pz) + 0.04),
        vary(0.44),
        true,
        j === 1,
      );
      if (j === 1) tuft(px, cap - 0.076, pz, w * 0.32, 0xffca38);
    }
  }
  windowRock(44.77, 58.75, 0.07, 2.55, 2.64, 0.71, -0.127, true, true);
  windowRock(55.05, 55.76, 0.73, 1.76, 2.84, 0.62, -0.9, true);
  windowRock(32.85, 56.61, 0.18, 1.91, 2.82, 0.73, 0.52, true);
  windowRock(20.16, 73.07, 0.14, 1.56, 2.32, 0.57, 0.024, true);
  windowRock(6.73, 55.56, 0.1, 1.77, 2.73, 0.59, 0.44, true);
  windowRock(25.84, 24.54, 0.14, 1.47, 2.29, 0.53, 0.22, true);
  windowRock(63.03, 49.56, 0.07, 0.9, 1.56, 0.39, -0.24, false);

  // Windward scrub, wind-combed palms and little pockets of flowering
  // ground cover. Reserve headroom above the swimmer on the far bank.
  for (const [x, z, h, lean] of [
    [5.3, 6.4, 2.13, -0.61],
    [16.6, 5.8, 2.07, -0.67],
    [17.79, 7.79, 1.91, -0.52],
    [8.6, 10.2, 2.33, 0.81],
    [9.8, 10.76, 1.57, 0.73],
    [72.1, 8.09, 2.65, -0.89],
    [74.5, 12.91, 2.86, -0.95],
    [75.85, 13.8, 1.95, 0.48],
    [78.05, 18.35, 2.52, 0.39],
    [2.5, 23.9, 2.07, 0.61],
    [3.6, 26.41, 2.26, -0.26],
    [6, 16.15, 1.51, -0.54],
    [20, 71.95, 1.95, -0.64],
    [23.41, 73.38, 1.56, 0.38],
    [5.13, 54.29, 2.21, -0.73],
    [8.19, 56.18, 1.55, 0.18],
    [44.23, 40, 2.22, -0.53],
    [36.3, 56.5, 2.43, -0.94],
    [37.51, 57.04, 1.82, 0.51],
    [47.73, 56.42, 2.17, 0.78],
    [51.93, 52.25, 2.46, 0.72],
    [32.39, 52.81, 2.61, -0.67],
    [30.2, 46.42, 2.24, -0.61],
    [56.39, 49.87, 2.08, 0.59],
  ]) {
    const b = relief(x, z);
    if (b < 0.3 || b + h > ceiling(x, z) - 0.23) continue;
    at(x, z);
    palm(x, b - 0.15, z, h, lean);
    for (let k = 0; k < 4; k++) {
      const u = x + vary(0.4),
        v = z + vary(0.26);
      tuft(u, relief(u, v) - 0.086, v, range(0.38, 0.68), k % 3 ? null : 0xff6146);
    }
  }

  const flowers = [0xff6352, 0xffba19, 0xfff5c4, 0xf04a61];
  for (let i = 0; i < 3850; i++) {
    const x = range(0.08, width - 0.83),
      z = range(0.08, height - 0.83);
    if (cliff(x, z) < 0.39 || (abs(x - 45) < 2 && z > 56 && z < 60)) continue;
    const h = relief(x, z),
      s = range(0.25, 0.66);
    if (h < 0.49 || h + s > ceiling(x, z) - 0.17 || wash(x, z) < -0.3) continue;
    at(x, z);
    const tint = pick([0x488447, 0x629344, 0x87af3c, 0x437d4d]);
    pebble(x, h - 0.1, z, s, tint, s * 0.74, s * 0.57);
    tuft(x, h + s * 0.42 - 0.092, z, s * 0.73, random() < 0.23 ? pick(flowers) : null);
    if (random() < 0.39) {
      const u = x + vary(s),
        v = z + vary(0.25);
      if (cliff(u, v) > 0.28) tuft(u, relief(u, v) - 0.1, v, s * 0.74);
    }
  }
  for (const [x, z] of [
    [15.23, 1.7],
    [15.54, 0.69],
    [15.18, 2.77],
    [8.2, 4.95],
    [9.52, 6.26],
    [11.45, 6.28],
    [13.79, 7.54],
    [74.35, 15.81],
  ]) {
    at(x, z);
    const h = relief(x, z);
    if (h > 0.14) tuft(x, h - 0.07, z, 0.43, 0xff7552);
  }

  // Staghorns on the exposed reef, with butter-yellow growing tips.
  // Warm silhouettes contrast against the drowned blue colonies below.
  function staghorn(x, y, z, s, angle, rose) {
    const u = cos(angle) * s,
      v = sin(angle) * s;
    const red = rose ? 0xff7059 : 0xfcb136,
      tip = rose ? 0xffc089 : 0xffeb89;
    function branch(a, b, c, d, r, w, ca, cb) {
      stem(x + u * a, y + b * s, z + v * a, x + u * c, y + d * s, z + v * c, s * r, s * w, ca, cb);
    }
    branch(0, -0.16, -0.06, 0.47, 0.16, 0.11, 0x963851, red);
    branch(-0.06, 0.44, 0.015, 0.91, 0.11, 0.064, red, tip);
    for (const side of [-1, 1]) {
      const end = side === 1 ? 0.36 : 0.24;
      branch(-0.035, end - 0.04, side * 0.36, end + 0.17, 0.094, 0.074, red, red);
      branch(side * 0.35, end + 0.14, side * 0.4, end + 0.53, 0.081, 0.053, red, tip);
      branch(side * 0.37, end + 0.24, side * 0.58, end + 0.32, 0.066, 0.052, red, red);
      branch(side * 0.58, end + 0.29, side * 0.62, end + 0.5, 0.056, 0.039, red, tip);
    }
  }
  function star(x, y, z, s) {
    const k = vertex(x, y + s * 0.28, z, 0xffcd4c);
    for (let j = 0; j < 10; j++) {
      const r = j % 2 ? s * 0.43 : s,
        a = (j * PI) / 5 + 0.2;
      vertex(x + cos(a) * r, y, z + sin(a) * r, j % 2 ? 0xe65233 : 0xff9341);
    }
    lid(k + 1, k, 10);
  }
  at(14, 1);
  star(13.19, 0.061, 0.62, 0.186);
  star(14.26, 0.058, 2.04, 0.123);
  for (const [x, y, z, w] of reefs) {
    if (w < 0.5) continue;
    at(x, z);
    const beacon =
      (mouth && x === mouth[0] + 1.5 && round(z + 1.5) === mouth[1]) || (x === 61.5 && abs(z - 55.5) < 0.1);
    if (beacon || random() < 0.35) {
      const size = beacon ? 0.61 : min(0.47, ceiling(x, z) - y - 0.15);
      if (size > 0.16) {
        staghorn(x - 0.14, y - 0.047, z, size, 0.19, beacon || random() < 0.66);
        staghorn(x + 0.16, y - 0.036, z + 0.105, 0.68 * size, -0.33, !beacon);
      }
    } else if (random() < 0.37) star(x + 0.17, y + 0.054, z + 0.09, 0.19);
    if (random() < 0.78 || beacon) tuft(x - 0.28, y - 0.114, z + 0.08, 0.276);
    // Limpets catch the rim light on the sunward, wet edge.
    for (let j = 0; j < 5; j++) {
      const a = range(0.36, 1.23);
      pebble(x + 0.83 * cos(a), y * 0.41, z + 0.78 * sin(a), range(0.052, 0.097), pick(limestone));
    }
  }

  // A second, submerged silhouette follows the trench. Paint the lit
  // shoulder and the blue cut face separately, breaking the long straight
  // runs into overlapping shelves. All of this lies in the Surf wake band.
  function plate(x, z, w, d, turn, face, rim, shadow, h) {
    const u = cos(turn),
      v = sin(turn),
      n = 9;
    const phase = random() * tau;
    const k = next();
    for (const [r, y] of [
      [1.35, h - 0.012],
      [1, h - 0.004],
      [0.69, h],
    ]) {
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n;
        const s = r * (1 + 0.21 * sin(3 * a + phase) + 0.105 * sin(5 * a + phase * 2));
        const px = x + s * (w * cos(a) * u - d * sin(a) * v),
          pz = z + s * (w * cos(a) * v + d * sin(a) * u);
        const sun = 0.54 + 0.45 * cos(a + turn);
        const ink =
          r > 1
            ? mix(sea(px, pz), shadow, 0.22)
            : r === 1
              ? mix(face, rim, sun)
              : mix(face, shadow, 0.39 * (1 - sun));
        vertex(px, tide(px, pz) + y, pz, ink, 0.93 + 0.069 * cos(a) + 0.057 * sin(a + phase));
      }
    }
    belt(k, k + n, n);
    belt(k + n, k + 2 * n, n);
    lid(k + 2 * n, vertex(x, tide(x, z) + h + 0.005, z, face, 1.09), n);
  }
  const closeToCave = (x, z) => mouth && hypot(x - mouth[0], z - mouth[1]) < 1.8;
  contours(
    (t) => t === DIVE,
    (loop) => {
      for (let j = 0; j < loop.length; j += 2 + floor(random() * 7)) {
        const [x, z, u, v] = loop[j];
        const a = range(0.035, 0.44);
        const px = x + a * u,
          pz = z + a * v;
        if (coast(px, pz) > -0.26 || closeToCave(px, pz)) continue;
        at(x, z);
        const yaw = Math.atan2(-u, v) + vary(0.34),
          s = range(0.21, 0.57);
        const c = mix(0x1178ac, 0x25c0c9, 0.51 + 0.34 * wash(x, z) + vary(0.13));
        plate(px, pz, s * 1.17, s * range(0.44, 0.8), yaw, c, mix(c, 0x55ecdf, 0.46), 0x145297, 0.032);
        if (random() < 0.58)
          plate(
            px - s * 0.34 * u,
            pz - s * 0.34 * v,
            s * 0.65,
            s * 0.33,
            yaw + 0.27,
            0x1689b3,
            0x32c5d2,
            0x154f96,
            0.046,
          );
        if (random() < 0.76) {
          const bx = x - u * 0.35,
            bz = z - v * 0.35;
          plate(bx, bz, s * 0.71, s * 0.48, yaw, 0x185191, 0x2285ad, 0x142d67, 0.031);
        }
      }
    },
  );

  // Drowned gardens. Distinct blue silhouettes, with ruffled plates of
  // rose and green coral and branches seen through a skylight in the chop.
  function fan(x, z, s, angle, col) {
    const u = cos(angle),
      v = sin(angle);
    function twig(a, b, c, d, w) {
      const dx = c - a,
        dz = d - b;
      stroke(
        x + s * (a * u - b * v),
        z + s * (a * v + b * u),
        s * (dx * u - dz * v),
        s * (dx * v + dz * u),
        s * w,
        s * 0.026,
        col,
        0.049,
        4,
      );
    }
    twig(0, 0.26, -0.06, -0.55, 0.058);
    for (const sign of [-1, 1]) {
      twig(0, 0.15, 0.32 * sign, -0.07, 0.056);
      twig(0.27 * sign, -0.03, 0.42 * sign, -0.54, 0.047);
      twig(0.32 * sign, -0.19, 0.59 * sign, -0.33, 0.038);
      twig(0.3 * sign, -0.15, 0.17 * sign, -0.42, 0.034);
      twig(-0.04, -0.29, 0.116 * sign, -0.65, 0.035);
    }
  }
  function garden(x, z, s) {
    at(x, z);
    const c = sea(x, z),
      shade = mix(c, 0x0d4d90, 0.49);
    const light = mix(c, 0x55efd2, 0.41);
    const pink = mix(c, 0xbe97b2, 0.58),
      lime = mix(c, 0x99e8a7, 0.52);
    const yaw = vary(0.72);
    plate(x, z, s, 0.61 * s, yaw, shade, c, shade, 0.017);
    for (let j = 0; j < 7; j++) {
      const r = range(0.127, 0.39) * s;
      const u = x + vary(0.7) * s,
        v = z + vary(0.48) * s;
      const tint = pick([pink, light, lime, light]);
      plate(u, v, r, r * 0.67, yaw + vary(0.38), mix(c, tint, 0.46), tint, shade, 0.027 + 0.003 * j);
    }
    const a = x + vary(0.23),
      b = z + vary(0.17);
    fan(a, b, s * 0.78, yaw, mix(c, 0xff9684, 0.52));
    for (let j = 0; j < 9; j++) {
      const u = x + vary(0.96) * s,
        v = z + vary(0.56) * s;
      dab(u, tide(u, v) + 0.041, v, 0.072, 0.045, vary(1), light);
    }
    stroke(x - s * 0.62, z, s * 0.85, 0.13, 0.021, 0.1, 0x6decf1, 0.063);
    stroke(x - 0.29, z + 0.13, s * 0.76, 0.07, 0.012, -0.083, 0x4acddd, 0.059);
  }
  for (const [x, z, s] of [
    [74.4, 42.2, 1.46],
    [76.5, 42.6, 0.74],
    [78.2, 47.3, 1.09],
    [71.6, 48.8, 0.94],
    [71.2, 57.5, 1.52],
    [69.72, 58.4, 0.78],
    [69.6, 62.55, 0.87],
    [60.32, 59.7, 1.05],
    [61.52, 52.8, 0.86],
    [48.8, 63.1, 0.68],
    [40.7, 63.44, 0.77],
    [32.5, 61.65, 0.91],
    [23.4, 51.2, 0.68],
    [12.55, 58.33, 1.34],
    [9.15, 62.6, 0.94],
    [7.77, 34.37, 0.64],
    [60.51, 8.45, 1.51],
    [59.06, 9.67, 0.8],
    [57.9, 3.04, 0.84],
    [42.88, 16.08, 1.03],
    [34.19, 23.29, 0.71],
    [44.19, 24.24, 0.8],
    [14.68, 18.36, 1.03],
    [9.17, 3.17, 0.42],
  ])
    garden(x, z, s);
  for (let i = 0; i < 185; i++) {
    const x = range(1, width - 1.4),
      z = range(0.84, height - 1);
    if (coast(x, z) > -0.83 || bed(x, z) > -1.28 || wash(x, z) < 0.04 || closeToCave(x, z)) continue;
    garden(x, z, range(0.48, 0.96));
  }

  function ringlet(x, z, s, h) {
    const n = 16,
      start = next();
    for (let j = 0; j < n; j++) {
      const t = (j * tau) / n,
        c = mix(0x309fcf, 0xbffff4, 0.54 + 0.43 * sin(2 * t + 0.45));
      for (const r of [0.74, 1]) {
        const u = x + cos(t) * s * r,
          v = z + sin(t) * s * r * 0.86;
        vertex(u, tide(u, v) + h, v, c);
      }
    }
    for (let j = 0; j < n; j++) {
      const a = start + j * 2,
        b = start + ((j + 1) % n) * 2;
      quad(a, b, b + 1, a + 1);
    }
  }

  // The surface has no warp and no readable signpost. The shell of the
  // cave is visible through metatiles 265/266 and 26d..26f, directly above
  // the underwater warp. Leave its south lip dark and open to Dive.
  if (mouth) {
    const [x, z] = mouth;
    at(x, z);
    const n = 32;
    const center = vertex(x, tide(x, z) + 0.049, z, 0x081944);
    let previous;
    for (const [rx, rz, d, h, c] of [
      [0.68, 0.54, 0.08, 0.053, 0x081843],
      [0.81, 0.66, 0.02, 0.056, 0x0e2d69],
      [0.95, 0.82, -0.03, 0.072, 0x22548e],
      [1.02, 0.85, -0.05, 0.078, 0x4da4c6],
      [1.15, 0.99, -0.11, 0.067, 0x2c86b0],
      [1.24, 1.08, -0.15, 0.072, 0x3cc3cf],
      [1.46, 1.24, -0.18, 0.047, 0x138caa],
    ]) {
      const k = next();
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          r = 1 + 0.051 * sin(5 * a) + 0.042 * cos(7 * a);
        const u = x + rx * r * cos(a),
          v = z + rz * r * sin(a) + d;
        const blue = mix(c, 0x112657, smooth(v - z, 0.13, 0.67));
        if (rx > 1.4) blue.lerp(sea(u, v), 0.83);
        vertex(u, tide(u, v) + h, v, blue, 1 + 0.1 * cos(a) + vary(0.08));
      }
      if (previous) belt(k, previous, n);
      else lid(k, center, n);
      previous = k;
    }
    for (const side of [-1, 1])
      for (let j = 0; j < 6; j++) {
        const a = j * 0.32,
          px = x + side * 1.11 * cos(a),
          pz = z - 0.94 * sin(a) - 0.12;
        plate(
          px,
          pz,
          range(0.13, 0.29),
          range(0.12, 0.18),
          side * (1.4 - a),
          0x249cb9,
          0x54ced2,
          0x195b95,
          0.076,
        );
      }
    for (let j = 0; j < 14; j++) {
      const s = random(),
        a = x - 0.06 + 0.32 * sin(8 * s) + vary(0.18),
        b = z + 0.4 - s * 1.78;
      ringlet(a, b, range(0.035, 0.108), 0.089);
    }
    stroke(x - 0.77, z + 0.06, 0.65, 0.077, 0.023, 0.031, 0x68d7eb, 0.098);
    stroke(x - 0.38, z - 0.59, 1.27, 0.045, 0.028, 0.086, 0x8ee9e8, 0.097);
    stroke(x + 0.21, z + 0.32, 0.6, -0.023, 0.013, -0.031, 0x37a2cc, 0.084);
  }

  // Small ascending bubbles, widely spaced over the dark dive water.
  for (let i = 0; i < 210; i++) {
    const x = range(0, width),
      z = range(0, height);
    if (bed(x, z) < 0.63) continue;
    at(x, z);
    for (let j = 0; j < 4; j++) {
      const a = x + vary(0.18),
        b = z - 0.13 * j + vary(0.06);
      ringlet(a, b, range(0.029, 0.067), 0.029);
    }
  }

  // A weathered ceramic cave mark let into the face of the coral head.
  // No post or event at sea level. The double gold notch points to Dive.
  if (mouth) {
    const x = mouth[0] + 1.49,
      z = mouth[1] - 0.81;
    const reef = reefs.find(([u, , v]) => abs(x - u) < 0.1 && abs(z - v - 0.7) < 0.15);
    if (reef) {
      at(x, z);
      // A pair of folded sea fans rise from the basalt behind the disk.
      // The outer branches split into unequal lobes with pale growing edges.
      function seaFan(side, size, lean) {
        const base = next(),
          steps = 24;
        const root = vertex(x + side * 0.24, reef[1] - 0.23, z - 0.65, 0x7f3540);
        for (const [r, col] of [
          [0.31, 0xc13745],
          [0.71, 0xf36448],
          [0.94, 0xff984f],
          [1, 0xffdf90],
        ]) {
          for (let i = 0; i <= steps; i++) {
            const t = side < 0 ? i / steps : 1 - i / steps,
              a = lean + 1.64 * (t - 0.5);
            const flute = sin((PI * (i % 4)) / 4);
            const reach = size * r * (0.85 + 0.16 * flute * r + 0.09 * sin(13 * t) - 0.18 * t * t);
            vertex(
              x + side * (0.24 + reach * sin(a)),
              reef[1] - 0.23 + reach * cos(a),
              z - 0.65 + reach * (0.29 + 0.12 * flute - 0.19 * t),
              col,
              0.66 + 0.42 * flute,
            );
          }
        }
        for (let i = 0; i < steps; i++) {
          tri(root, base + 1 + i, base + 2 + i);
          for (let j = 0; j < 3; j++) {
            const k = base + 1 + i + j * (steps + 1);
            quad(k, k + steps + 1, k + steps + 2, k + 1);
          }
        }
      }
      seaFan(-1, 1.18, 0.47);
      seaFan(1, 0.79, 0.76);
      const local = (u, v, d) => [x + u, reef[1] - 0.051 + 0.77 * v + 0.638 * d, z - 0.638 * v + 0.77 * d];
      const n = 24;
      let prev;
      for (const [r, d, c] of [
        [0.407, -0.23, 0x66504a],
        [0.443, -0.023, 0x927c63],
        [0.421, 0.034, 0xffdd94],
        [0.385, 0.051, 0xffefbf],
        [0.346, 0.052, 0xb6793e],
        [0.333, 0.043, 0x123a5a],
      ]) {
        const k = next();
        for (let i = 0; i < n; i++) {
          const a = (i * tau) / n;
          vertex(...local(r * cos(a), r * sin(a), d), c, 0.94 + 0.06 * sin(7 * a));
        }
        if (prev !== undefined) {
          for (let j = 0; j < n; j++) {
            const q = (j + 1) % n;
            quad(prev + j, prev + q, k + q, k + j);
          }
        }
        prev = k;
      }
      const hub = vertex(...local(0, 0, 0.044), 0x176787);
      for (let j = 0; j < n; j++) tri(hub, prev + j, prev + ((j + 1) % n));
      for (let j = 0; j < 12; j++) {
        const a = (j * PI) / 6;
        const [px, py, pz] = local(0.38 * cos(a), 0.38 * sin(a), 0.05);
        pebble(px, py, pz, 0.021, 0xa36038);
      }
      const inlay = (u, v, a, b, r, c) => stem(...local(u, v, 0.059), ...local(a, b, 0.059), r, r, c, c, 6);
      for (let i = 0; i < 10; i++) {
        const a = (i * PI) / 10,
          b = a + PI / 10;
        inlay(0.189 * cos(a), 0.024 + 0.196 * sin(a), 0.189 * cos(b), 0.024 + 0.196 * sin(b), 0.029, chalk);
      }
      for (const side of [-1, 1]) {
        inlay(side * 0.19, 0.04, side * 0.19, -0.04, 0.029, chalk);
        for (const y of [-0.056, -0.161]) inlay(side * 0.133, y + 0.046, 0, y - 0.033, 0.024, 0xffc541);
      }
    }
  }

  // A few long facets break the dark centre of the trench. Scattered
  // sunlight above the garden colours ties the two optical depths together.
  for (let i = 0; i < 640; i++) {
    const x = range(-4, width),
      z = range(0, height + 3);
    if (coast(x, z) > -0.55 || closeToCave(x, z)) continue;
    const deep = bed(x, z) > 0.12,
      c = sea(x, z);
    const azure = mix(c, 0x60e8ff, deep ? 0.19 : 0.32);
    const len = range(0.48, 1.62),
      roll = vary(0.094);
    at(x, z);
    stroke(x, z, len, 0.13 * len, 0.04, roll, azure, 0.053, 6);
    stroke(x - 0.13, z + 0.11, len * 0.54, 0.05, 0.019, roll * 0.58, azure, 0.048);
    const a = x + len * 0.61,
      b = z + roll + 0.082;
    if (i % 4 === 0) {
      stroke(a, b - 0.01, len * 0.34, 0.021, 0.023, 0.032, 0xabfaff, 0.066);
      dab(a - 0.31, tide(a - 0.31, b) + 0.066, b, 0.072, 0.028, 0.13, 0x92e7f6);
    }
  }

  // Pick up the wind streaks of the east channel before the crossing.
  for (let i = 0; i < 145; i++) {
    const x = range(73.5, 79.36),
      z = range(32, 76);
    if (coast(x, z) > -0.58 || bed(x, z) > -0.77) continue;
    at(x, z);
    const l = range(0.37, 1.32),
      v = -0.17 * l + vary(0.13);
    stroke(x - 0.52 * l, z, l, v, range(0.024, 0.083), vary(0.068), 0x359dcb, 0.038, 4);
    if (random() < 0.41) {
      stroke(x - 0.4 * l, z - 0.024, 0.73 * l, 0.83 * v, 0.026, -0.053, 0x90f8e9, 0.047);
      dab(x + 0.41 * l, tide(x + 0.41 * l, z) + 0.046, z + v, 0.11, 0.027, -0.18, 0xaffff2);
    }
  }

  // Little exposures in the ochre headlands. Stripes of scree alternate
  // with clumps of salt grass where a bench dips out of the wind.
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (type(x, z) !== WALL || highland(x, z)) continue;
      const u = x + vary(0.4),
        v = z + vary(0.39);
      if (cliff(u, v) < 0.42 || relief(u, v) < 0.36 || random() > 0.66) continue;
      at(u, v);
      const grassy = wash(u, v) + 0.17 * tooth(u, v) > 0.07;
      const r = range(0.19, 0.48);
      for (let j = -1; j <= 1; j++) {
        const a = u + j * r * 0.77,
          b = v + j * 0.082 + vary(0.1),
          h = relief(a, b);
        const s = j ? r * range(0.33, 0.67) : r;
        if (cliff(a, b) < s || h < 0.2 || h + s > ceiling(a, b)) continue;
        if (grassy) {
          pebble(a, h - 0.073, b, s, pick([0x55803c, 0x9ab64a, 0x689243]), s * 0.67, s * 0.39);
          for (let k = 0; k < 4; k++) {
            blade(
              a,
              h + s * 0.12,
              b,
              k * 1.92,
              s * 0.64,
              s * 0.146,
              s * range(0.48, 1.06),
              s * 0.24,
              0x226349,
              pick([0x91c842, 0xb9d354, 0x61b75b]),
            );
          }
          if (!j && random() < 0.23) bloom(a, h + s * 0.84, b, 0.106, pick(flowers));
        } else {
          const c = pick([0xc29771, 0xddac7b, 0xa97d6e, 0xb49278]);
          pebble(a, h - 0.06, b, s, c, s * 0.63, s * 0.48);
          for (let k = 0; k < 4; k++) {
            const px = a + vary(s),
              pz = b + vary(s),
              py = relief(px, pz);
            if (py > 0.1) dab(px, py + 0.019, pz, s * range(0.11, 0.28), s * 0.1, 0.19, 0xffd38d);
          }
        }
      }
    }
  // The far west is a closed coast. Break its long outer silhouette
  // with a few offshore stacks, leaving the inner channels entirely open.
  for (const [x, z, h, w] of [
    [-2.81, 8.3, 3.41, 1.46],
    [-1.61, 10.1, 1.56, 0.91],
    [-1.5, 20.74, 2.23, 0.92],
    [-2.3, 33.8, 2.24, 1.21],
    [-3.7, 35.2, 1.52, 0.94],
    [-4.3, 42.1, 2.76, 1.26],
    [-1.91, 48.6, 2.89, 1.01],
    [-2.7, 50.1, 1.62, 0.86],
    [-1.77, 63.3, 3.42, 1.32],
    [-1.79, 68.3, 1.71, 1.19],
    [-3.34, 70.4, 2.25, 0.88],
  ]) {
    at(x, z);
    spire(x, -0.082, z, w, h, w * 0.91, 0.45, z > 27, true);
    tuft(x, h - 0.09, z, w * 0.61, 0xff9356);
    for (let j = 0; j < 9; j++) {
      const a = j * 0.698,
        u = x + cos(a) * w,
        v = z + sin(a) * w * 0.9;
      pebble(u, 0.01, v, range(0.18, 0.38), pick(basalt));
      stroke(
        x + 1.25 * w * cos(a),
        z + 1.2 * w * sin(a),
        -0.48 * sin(a),
        0.48 * cos(a),
        0.056,
        -0.051,
        froth,
      );
    }
  }

  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.87,
    side: T.DoubleSide,
  });
  for (const { p, c, index } of cells.values()) {
    if (!index.length) continue;
    // The two clipped sheets can leave unused samples at their cut lines.
    // Pack only referenced vertices, in first-use order within each cell.
    const ids = new Uint32Array(p.length / 3);
    let count = 0;
    for (const i of index) if (!ids[i]) ids[i] = ++count;
    const pos = new Float32Array(count * 3),
      colors = new Float32Array(count * 3);
    for (let i = 0; i < ids.length; i++)
      if (ids[i]) {
        const k = (ids[i] - 1) * 3;
        for (let j = 0; j < 3; j++) {
          pos[k + j] = p[i * 3 + j];
          colors[k + j] = c[i * 3 + j];
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3));
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    g.setIndex(index.map((i) => ids[i] - 1));
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.name = "Route 126 · caldera and reef";
    root.add(mesh);
  }
}
