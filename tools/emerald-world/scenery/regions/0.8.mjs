// Ever Grande • the two gardens of Victory Road
import { noise } from "../natureKit.mjs";
export const name = "Ever Grande City";
export const actors = {};

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = {
  kind: "cliff",
  // The sea boils at the foot of the fall, whose own sheet dives in there.
  froth: (x, z) => {
    const side = Math.min(1, Math.max(0, Math.min(x - 13.6, 27.4 - x))),
      far = Math.min(1, Math.max(0, (71.3 - z) / 2.6));
    return z > 66 ? side * far * far * (3 - 2 * far) : 0;
  },
  keep: (x, z) => x > 14.2 && x < 26.8 && z > 66 && z < 69.4,
};

export default function everGrande(
  { T, root, map, random, tree, path, house, serviceIcon, sign, flower },
  lay,
) {
  const { width, height, tile, solid } = map;
  const { abs, sin, cos, floor, round, min, max, sqrt, hypot, PI } = Math;
  const { smoothstep: smooth, clamp, lerp } = T.MathUtils;
  const tau = 2 * PI,
    sides = [-1, 1];
  const range = (a, b) => lerp(a, b, random());
  const jitter = (a) => range(-a, a);
  const pick = (list) => list[floor(random() * list.length)];
  const cream = 0xffefc7,
    ivory = 0xfff6db,
    straw = 0xffd881,
    gold = 0xf3a637;
  const brass = 0xb66129,
    cedar = 0x853e34,
    clay = 0xe85828,
    coral = 0xff8540;
  const night = 0x18253e,
    ink = 0x163d50,
    peacock = 0x136172,
    jade = 0x14937d;
  const pine = 0x115443,
    fern = 0x398544,
    leaf = 0x74bc41,
    lime = 0xcfe862;
  const ice = 0xe6fffc,
    spray = 0x8bf5f3;
  const paints = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!paints.has(c)) paints.set(c, new T.Color(c));
    return paints.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), t);

  // Group by the compiler's five-tile culling cells. Only the paving uses
  // the foot contact pass. The sea needs material 0 for the live Surf wake.
  const patches = new Map();
  let part;
  function at(x, z, ground = false) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), +ground].join();
    if (!patches.has(key)) patches.set(key, { p: [], c: [], i: [], ground });
    part = patches.get(key);
  }
  const next = () => part.p.length / 3;
  function v(x, y, z, c, gain = 1) {
    const { r, g, b } = paint(c);
    part.c.push(r * gain, g * gain, b * gain);
    return part.p.push(x, y, z) / 3 - 1;
  }
  function tri(a, b, c) {
    part.i.push(a, b, c);
  }
  function quad(a, b, c, d) {
    part.i.push(a, b, c, a, c, d);
  }
  function band(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function lid(start, n, center) {
    for (let i = 0; i < n; i++) tri(center, start + ((i + 1) % n), start + i);
  }

  // Cross sections run from the shaded foot to the catchlight on the rim.
  function lathe(x, y, z, rx, rz, rings, n = 12, spin = 0) {
    let last;
    for (const [h, radius, c, gain] of rings) {
      const k = next();
      for (let i = 0; i < n; i++) {
        const a = spin + (tau * i) / n;
        v(x + rx * radius * cos(a), y + h, z + rz * radius * sin(a), c, gain);
      }
      if (last !== undefined) band(last, k, n);
      last = k;
    }
    const [h, , c, gain] = rings.at(-1);
    lid(last, n, v(x, y + h, z, c, gain));
  }
  function block(x, y, z, w, h, d, c, bevel = 0.04, turn = 0) {
    const a = w * 0.5,
      b = d * 0.5,
      f = min(bevel, h * 0.33, a * 0.48, b * 0.48);
    const u = cos(turn),
      t = sin(turn);
    let last;
    for (const [inset, dy, tone] of [
      [0, 0, 0.58],
      [0, h - f, 0.95],
      [f, h, 1.08],
    ]) {
      const k = next(),
        p = a - inset,
        q = b - inset;
      for (const [i, j] of [
        [p, -q + f],
        [p, q - f],
        [p - f, q],
        [-p + f, q],
        [-p, q - f],
        [-p, -q + f],
        [-p + f, -q],
        [p - f, -q],
      ])
        v(x + i * u - j * t, y + dy, z + j * u + i * t, c, tone);
      if (last !== undefined) band(last, k, 8);
      last = k;
    }
    lid(last, 8, v(x, y + h, z, c, 1.06));
  }
  function rod(a, b, r, c, end = r, n = 6) {
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const u = new T.Vector3(0, 0, 1);
    if (abs(axis.z) > 0.94) u.set(1, 0, 0);
    u.cross(axis).normalize();
    const w = u.clone().cross(axis);
    const k = next();
    for (const [p, radius, light] of [
      [a, r, 0.75],
      [b, end, 1.1],
    ])
      for (let i = 0; i < n; i++) {
        const angle = (i * tau) / n,
          f = radius * cos(angle),
          g = radius * sin(angle);
        v(p[0] + u.x * f + w.x * g, p[1] + u.y * f + w.y * g, p[2] + u.z * f + w.z * g, c, light);
      }
    band(k, k + n, n);
    lid(k + n, n, v(...b, c));
  }

  function plantStream(x, y, z) {
    let seed = round(x * 17389 + y * 9109 + z * 45161);
    return () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  }

  // A bowed, asymmetric blade with a rolled edge. The lower leaves turn
  // down over the edge of a spray while new growth reaches above it.
  function sprig(x, y, z, a, r, h, c, width = 0.22) {
    const dx = r * cos(a),
      dz = r * sin(a),
      bend = 0.12 * sin(3 * a + 7 * z);
    const point = (t, w, lift, gain) => {
      w += bend * t * t;
      return v(x + t * dx - w * dz, y + t * h + r * lift, z + t * dz + w * dx, c, gain);
    };
    const root = v(x, y, z, pine, 0.69),
      l = point(0.32, width, 0.087, 0.69);
    const tip = point(1, 0, 0, 1.28),
      m = point(0.67, width * 0.72, 0.15, 1.12);
    const n = point(0.49, -width, 0.079, 0.79);
    tri(root, l, n);
    tri(l, m, n);
    tri(m, tip, n);
  }
  const rose = [0xd73761, 0xf56879, 0xff977e, 0xffc8ae];
  const apricot = [0xf16a41, 0xff9959, 0xffc853, 0xffe1aa];
  const sky = [0x5276de, 0x5f98ff, 0x9ddcff, 0xffeeb1];
  function bloom(x, y, z, r, hue, a, tilt) {
    r *= 0.78;
    const rand = plantStream(x, y, z),
      lip = mix(hue, ivory, 0.37);
    const heart = mix(hue, 0xb32b45, 0.33);
    const scale = 1 / sqrt(1 + tilt * tilt);
    const point = (u, w, h, c, gain) =>
      v(x + r * u, y + r * (h - w * tilt) * scale, z + r * (w + h * tilt) * scale, c, gain);
    const eye = point(0, 0, 0.22, 0xffce4c, 1.4);
    for (let i = 0; i < 5; i++) {
      const angle = a + (i * tau) / 5,
        dx = cos(angle),
        dz = sin(angle);
      const length = 0.88 + 0.17 * rand(),
        cup = 0.19 + 0.29 * rand();
      const petal = (u, w, h, c, gain = 1) =>
        point(u * length * dx - w * dz, u * length * dz + w * dx, h, c, gain);
      // The outer lobes curl back from the fold on either side of the lip.
      const base = petal(0.21, 0, 0.065, heart, 0.84);
      const l = petal(0.47, 0.31, cup * 0.53, heart),
        m = petal(0.78, 0.397, cup, lip);
      const n = petal(0.98, 0.24, cup * 0.95, lip, 1.08),
        notch = petal(0.965, 0, cup * 0.84, mix(hue, lip, 0.63));
      const p = petal(1, -0.19, cup * 0.91, lip),
        q = petal(0.81, -0.37, cup * 0.86, lip);
      const edge = petal(0.46, -0.31, cup * 0.41, heart, 0.89);
      quad(base, l, m, n);
      tri(base, n, notch);
      tri(base, notch, p);
      quad(base, p, q, edge);
      const other = eye + 1 + ((i + 1) % 5) * 8;
      tri(eye, other, base);
      tri(base, other, l);
    }
  }
  function cushion(x, y, z, r, h, c, n = 8) {
    const angle = random() * tau,
      rand = plantStream(x, y, z);
    const shade = mix(pine, c, 0.24),
      newLeaf = mix(c, 0xbad74c, 0.42);
    let last;
    for (const [s, t, color] of [
      [0.58, 0, pine],
      [0.73, 0.39, shade],
      [0.51, 0.74, c],
    ]) {
      const k = next();
      for (let i = 0; i < n; i++) {
        const a = angle + (i * tau) / n,
          d = s * r * range(0.84, 1.09);
        v(x + d * cos(a), y + (t + jitter(0.077)) * h, z + d * sin(a) * 0.89, color, range(0.7, 1.2) * 0.75);
      }
      if (last !== undefined) band(last, k, n);
      last = k;
    }
    lid(last, n, v(x, y + h * 0.9, z, c));
    // Stagger the tiers so the tips of one overlap the shaded forks below.
    const fans = round((r + h) * (r > 0.41 ? 18 : 14) + rand() * 3);
    for (let i = 0; i < fans; i++) {
      const t = (i + 0.5) / fans,
        a = angle + i * 2.4 + 0.33 * rand();
      const d = r * (0.67 - 0.52 * t * t),
        lift = h * (0.28 + 0.59 * t + 0.09 * rand());
      const tone = mix(shade, newLeaf, 0.08 + 0.52 * t + 0.37 * rand());
      const blades = 2 + floor(rand() * 2) + (sin(a) > 0.28 ? 1 : 0);
      for (let j = 0; j < blades; j++) {
        const u = j - (blades - 1) * 0.5,
          span = r * (0.32 + 0.23 * rand());
        sprig(
          x + d * cos(a),
          y + lift,
          z + d * sin(a) * 0.89,
          a + u * 0.79 + 0.23 * rand(),
          span,
          span * (t - 0.74 + 0.61 * rand() - 0.19 * abs(u)),
          tone,
          0.23 + 0.09 * rand(),
        );
      }
    }
  }
  function azalea(x, y, z, r, h, palette, count) {
    at(x, z);
    cushion(x, y, z, r, h, pick([fern, 0x24964d, 0x58a537]));
    const spin = random() * tau,
      hue = pick(palette),
      rand = plantStream(x, y, z);
    const gravity = 0.15 + 0.38 * rand();
    for (let i = 0; i < count + 4; i++) {
      const a = spin + i * 2.4,
        t = sqrt((i + 0.5) / (count + 4)),
        d = r * t;
      const px = x + d * cos(a),
        pz = z + d * sin(a) * 0.87;
      const py = y + h * (1 - 0.51 * t * t);
      const span = range(0.33, 0.64) * r,
        rise = r * range(0.19, 0.47),
        green = pick([lime, leaf, fern]);
      sprig(px, py - 0.05, pz, a + 0.63, span * 0.84, rise * 0.84, mix(fern, green, 0.56));
      if (i >= count) continue;
      const size = min(0.158, r * range(0.29, 0.47)),
        color = i % 3 ? hue : pick(palette);
      // Low banks are the flower beds. Keep the stone shelves mostly green.
      if (y > 1.1 && ((r < 0.46 && sin(x * 0.85 + z * 0.31) < 0.35) || i >= 3)) continue;
      const reach = 0.045 + r * (0.07 + 0.24 * rand()),
        lean = r * (0.06 + 0.16 * rand());
      const tip = [px + lean * cos(a), py + reach, pz + lean * sin(a)];
      tri(v(px - 0.008, py - 0.075, pz, pine), v(px + 0.008, py - 0.075, pz, pine), v(...tip, fern));
      bloom(...tip, size * (0.74 + 0.33 * rand()), color, a, 0.44 + gravity * sin(a) + 0.21 * rand());
    }
  }
  function stalk([x, y, z], [u, h, w], r, s) {
    quad(v(x - r, y, z, pine), v(x + r, y, z, pine), v(u + s, h, w, fern), v(u - s, h, w, fern));
  }
  function vine(x, y, z, length) {
    const n = Math.ceil(length / 0.115),
      rand = plantStream(x, y, z);
    const phase = tau * rand(),
      sway = 0.09 + 0.15 * rand();
    const stem = (t) => [
      x + sway * t * cos(phase) + 0.071 * sin(6 * t + phase),
      y - length * t,
      z + 0.073 * sin(3 * t) + 0.03 * sin(9 * t + phase),
    ];
    let t = 0;
    for (let i = 0; i < n; i++) {
      const start = stem(t),
        nextT = i === n - 1 ? 1 : (i + 0.71 + 0.58 * rand()) / n;
      stalk(stem(nextT), start, 0.007 - 0.004 * t, 0.009 - 0.005 * t);
      const green = pick([fern, leaf, lime]),
        side = i % 2 ? 1 : -1;
      const r = (0.104 + 0.065 * rand()) * (1 - t * 0.62),
        drop = 0.96 + 1.03 * rand();
      const c = mix(0x277347, green, 0.31 + 0.45 * rand());
      const [u, h, w] = start;
      const blade = (s, b, f, g) => v(u + side * r * (s + b), h + r * (b - s * drop), w + r * f, c, g);
      const base = blade(0, 0, 0, 0.49),
        mid = blade(0.43, 0, 0.69, 1.52);
      const rim = [
        [0.09, 0.22, 0.16],
        [0.4, 0.32, 0.22],
        [0.61, 0.2, 0.28],
        [0.99, 0, 0.28],
        [0.55, -0.22, 0.24],
        [0.36, -0.31, 0.21],
        [0.06, -0.19, 0.14],
      ].map(([s, b, f]) => blade(s, b, f, 0.72 + s * 0.47));
      const edge = [base, ...(side > 0 ? rim.reverse() : rim), base];
      for (let j = 0; j < 8; j++) tri(mid, edge[j], edge[j + 1]);
      t = nextT;
    }
  }

  // The sea, landing pool and all twelve columns of Waterfall share one
  // surface. Waterfall.h folds the whole region between the flat rows 59
  // and 68, including the stone wings. Keep local relief inside Surf's
  // displacement band, and sample the sill finely enough to bend with it.
  const ocean = (x, z) => {
    if (x >= width || z >= height) return true;
    const t = tile(x, z);
    return !solid(x, z) && (t === 0xc1 || (t >= 0xb3 && t <= 0xbc) || (t >= 0x170 && t <= 0x19a));
  };
  const chute = (x, z) =>
    smooth(z, 58.45, 60.4) * (1 - smooth(z, 67, 68.7)) * (1 - smooth(abs(x - 20.5), 5.75, 6.2));
  const flute = (x, z) => {
    const a = x + 0.113 * sin(1.7 * x + 0.64 * z) + 0.055 * cos(2.5 * x - z);
    return 0.48 * sin(5.1 * a) + 0.32 * cos(11 * a - 0.42 * z) + 0.2 * sin(18 * a + 1.7 * z);
  };
  const swell = (x, z) =>
    0.46 * sin(3.6 * z + 0.79 * x + 1.5 * cos(x + z)) +
    0.34 * sin(7.2 * z - 2 * x + 0.89 * sin(z + 3 * x)) +
    0.2 * cos(10.5 * z + 3 * x);
  function level(x, z) {
    return smooth(x, -0.5, 0.11) * (0.022 + 0.011 * swell(x, z) + chute(x, z) * (0.02 + 0.031 * flute(x, z)));
  }

  // Soft shoals follow the collision, including the two little offshore
  // islets. The western edge coincides with the last zero-height Route 128
  // sample. Leave the neighbour's entire playable channel to its own mesh.
  const coast = new Float32Array(width * height);
  for (let z = 52; z < height; z++)
    for (let x = 0; x < width; x++) {
      const sea = ocean(x, z);
      let d = 25;
      for (let j = z - 4; j <= min(height - 1, z + 4); j++)
        for (let i = max(0, x - 4); i <= min(width - 1, x + 4); i++)
          if (ocean(i, j) !== sea) d = min(d, (x - i) ** 2 + (z - j) ** 2);
      coast[z * width + x] = (sea ? 1 : -1) * (sqrt(d) - 0.5);
    }
  function depth(x, z) {
    const u = clamp(x, 0, width - 1),
      w = clamp(z, 0, height - 1);
    const a = min(width - 2, floor(u)),
      b = min(height - 2, floor(w));
    const i = b * width + a;
    return (
      lerp(lerp(coast[i], coast[i + 1], u - a), lerp(coast[i + width], coast[i + width + 1], u - a), w - b) +
      max(0, x - width + 1, z - height + 1)
    );
  }
  // The fall is one sheet of falling threads, glassy where it bends over the
  // sill and white where it breaks. Its edges dive under the sea and the pool.
  function sea() {
    const X0 = 14.3,
      X1 = 26.7,
      Z0 = 58.1,
      Z1 = 69.3,
      nx = 104,
      nz = 60;
    const sea = paint(0x1b86cf),
      glass = paint(0x2a9fd6),
      run = paint(0x57c3ea),
      white = paint(0xf2fdff);
    for (let b = 55; b < 70; b += 5)
      for (let a = 10; a < 30; a += 5) {
        at(a, b);
        const rows = new Map();
        function point(i, j) {
          const key = j * 999 + i;
          if (rows.has(key)) return rows.get(key);
          const x = lerp(X0, X1, i / nx),
            z = lerp(Z0, Z1, j / nz),
            drop = clamp((z - 59.6) / 7.6, 0, 1);
          const bend = x + 0.16 * noise(x * 0.9, z * 0.45, 3);
          const thread =
            noise(bend * 2.1, z * 0.3, 11) +
            0.7 * noise(bend * 5.3, z * 0.42, 12) +
            0.45 * noise(bend * 12, z * 0.6, 13);
          const toe = z - 68.25 - 0.45 * noise(x * 1.1, 4.2, 14) - 0.2 * noise(x * 3.7, 1.3, 15);
          const top = 59.0 + 0.34 * noise(x * 0.8, 7, 16) + 0.2 * noise(x * 2.7, 3, 19) - z;
          const edge = max(smooth(toe, 0, 0.7), smooth(top, -0.3, 0.5));
          const boil = smooth(toe, -1.5, -0.35) * (0.72 + 0.5 * noise(x * 3.1, z * 3.1, 17));
          const c = glass
            .clone()
            .lerp(run, smooth(z, 59.2, 61.8) * (0.55 + 0.45 * thread))
            .lerp(
              white,
              clamp(
                smooth(thread, 0.38 - 0.5 * drop, 1.05 - 0.35 * drop) * smooth(z, 59.5, 61) * 0.9 + boil,
                0,
                1,
              ),
            );
          c.lerp(
            sea,
            0.85 * smooth(toe, -0.5, 0.35) * (1 - 0.7 * clamp(noise(x * 4.3, z * 4.3, 20) * 1.6, 0, 1)),
          );
          // Gather the vertical threads into unequal tongues. The clear
          // channels narrow over the lip and fan out into the plunge pool.
          const u = (x - 20.5) * (1.045 - 0.093 * drop) + 0.144 * sin(0.74 * z + x);
          const channel = cos(2.68 * u + 0.83 * sin(1.37 * u) + 0.48 * sin(0.84 * z + u)) + 0.86 * thread;
          const fold = smooth(channel, -0.86, 1.18);
          const crest = 1 - smooth(abs(top + 0.81 + 0.19 * channel), 0.02, 0.54);
          const tail = 1 - smooth(abs(toe + 0.54 + 0.34 * channel), 0.06, 0.65);
          const veil = smooth(z, 58.82, 60.2) * (1 - smooth(toe, -1.87, -0.41));
          c.lerp(paint(0x065696), 0.59 * veil * (1 - fold))
            .lerp(paint(0x25d9cf), 0.43 * (1 - drop) * fold)
            .lerp(white, 0.76 * max(crest * (0.26 + 0.74 * fold), tail * (0.8 + 0.2 * thread)));
          const y =
            max(0.045, 0.05 + 0.05 * thread * smooth(z, 59.4, 61)) +
            (0.07 * boil + 0.042 * tail + 0.038 * fold * veil + 0.036 * crest) * (1 - edge) -
            0.17 * edge;
          rows.set(key, v(x, y, z, c));
          return rows.get(key);
        }
        for (let j = 0; j < nz; j++)
          for (let i = 0; i < nx; i++) {
            const x = lerp(X0, X1, (i + 0.5) / nx),
              z = lerp(Z0, Z1, (j + 0.5) / nz);
            if (x < a - 0.5 || x >= a + 4.5 || z < b - 0.5 || z >= b + 4.5) continue;
            quad(point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j));
          }
      }
  }
  sea();

  // Salmon limestone with cool, wet feet and narrow strata under the turf.
  // Use a single irregular outline for all the ledges of an outcrop. The
  // horizontal breaks stay continuous even as an upper slab leans out.
  // One dipping bed of sandstone crosses the ridge. Keep the large,
  // gently folded faces quiet. A soft contact tone sits under the lip.
  const dry = [0x635365, 0x936c6a, 0xbd8e76, 0xdca97f, 0xedd099];
  const damp = [0x264b5b, 0x4a687a, 0x748785, 0xa89984, 0xdeb387];
  function ledge(x, y, z, rx, rz, h, lean, tilt, phase, grass, palette, outline, large) {
    const [base, shade, body, edge, top] = palette;
    const n = outline.length;
    const thick = min(1.55, h);
    const shoulder = h - 0.34 * thick;
    const pitch = 0.26 * sin(x * 0.86 + z * 0.4) + 0.11 * cos(x - z);
    const breakAt = h * clamp(0.34 + pitch, 0.19, 0.57);
    const cleft = smooth(h, 0.6, 1.74) * (0.5 + 0.5 * sin(phase * 2.83));
    const shadeLine = mix(shade, body, 0.61 - 0.26 * cleft);
    // Larger outcrops taper into one another. The foot and the narrow
    // shadow at the bedding plane are part of the same continuous skin.
    const layers = [
      [0, 1.075, base],
      [0.81 * breakAt, 1.021, shade],
      [breakAt, 0.972, shadeLine],
      [breakAt + 0.05 * thick, 0.942 - 0.05 * cleft, shadeLine],
      [breakAt + 0.096 * thick, 0.951 + 0.031 * cleft, body],
      [shoulder, 0.923, edge],
      [h - 0.174 * thick, 0.857, edge],
      [h - 0.081 * thick, 0.734, top],
      [h - 0.024 * thick, 0.491, top],
      [h, 0.211, top],
    ];
    let last;
    for (const [height, r, tone] of layers) {
      const k = next(),
        a = height / h;
      for (const [u, w, s, light] of outline) {
        const angle = Math.atan2(w, u);
        const fold = sin(2 * angle + phase);
        const lip = clamp(0.65 + 0.32 * fold + 0.24 * sin(3 * angle - phase), 0, 1);
        const width = r + 0.068 * (1 - a) * fold + 0.043 * cos(3 * angle - phase + 0.7 * a);
        const drift = large ? lean * (height - h) : lean * a;
        const dx = x + rx * u * width + drift;
        const dz = z + rz * w * width + (large ? -0.045 * (height - h) : tilt * a);
        const dy = y + height + a * width * (thick * s + (large ? tilt * u + 0.092 * w : 0.086 * u * thick));
        const cover = grass ? smooth((height - h) / thick + 0.106 * lip, -0.185, 0.046) : 0;
        const moss = mix(0x357150, 0x91b852, 0.19 + 0.54 * cover + 0.18 * fold);
        const c = mix(tone, moss, cover);
        v(dx, dy, dz, c, light * (0.97 + 0.046 * w + 0.042 * fold));
      }
      if (last !== undefined) band(last, k, n);
      last = k;
    }
    lid(last, n, v(x + (large ? 0 : lean), y + h, z + (large ? 0 : tilt), grass ? 0x91b951 : top));
  }
  function crag(x, y, z, rx, rz, h, palette, grass, n = 8) {
    const angle = random() * tau,
      dx = jitter(0.13),
      dz = jitter(0.075);
    const points = [];
    for (let j = 0; j < n; j++) {
      const a = angle + ((j + jitter(0.22)) * tau) / n,
        r = range(0.89, 1.08);
      points.push([r * cos(a), r * sin(a), jitter(0.074), range(0.91, 1.035)]);
    }
    if (z >= 52 || h < 0.82) {
      // Low rounded shingle on the shore needs no strata at this scale.
      const [base, shade, body, edge, top] = palette;
      let last;
      for (const [s, r, c] of [
        [0, 1, base],
        [0.42, 1.02, shade],
        [0.75, 0.88, body],
        [0.91, 0.75, grass ? 0x477d4a : edge],
        [0.988, 0.49, grass ? 0x8eb95a : top],
      ]) {
        const k = next();
        for (const [u, b, t, f] of points)
          v(x + rx * (u * r + dx * s), y + (s + t * r) * h, z + rz * (b * r + dz * s), c, f);
        if (last !== undefined) band(last, k, n);
        last = k;
      }
      lid(last, n, v(x + rx * dx, y + h, z + rz * dz, grass ? 0x96bb59 : top));
    } else {
      ledge(x, y, z, rx, rz, h, rx * dx, rz * dz, angle, grass, palette, points, false);
    }
    return y + h;
  }

  // Erode the continuous highland from the cartridge outline. Distinguish
  // both one-row ledges, cave thresholds, and the sea stacks below the fall.
  const rock = (x, z) => {
    if (x < 0 || x >= width || z < 0 || z >= height || !solid(x, z)) return false;
    const t = tile(x, z);
    return ((t >= 0x68 && t <= 0xa9) || t === 0xbe || t === 0xbf || (t >= 0x17a && t <= 0x184)) && z <= 71;
  };
  const field = new Float32Array(width * height);
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const occupied = rock(x, z);
      let best = 36;
      for (let j = max(z - 5, 0); j <= min(height - 1, z + 5); j++)
        for (let i = max(x - 5, 0); i <= min(width - 1, x + 5); i++)
          if (rock(i, j) !== occupied) best = min(best, (x - i) ** 2 + (z - j) ** 2);
      field[x + z * width] = (occupied ? 1 : -1) * (sqrt(best) - 0.5);
    }
  function mass(x, z) {
    const u = clamp(x, 0, width - 1),
      w = clamp(z, 0, height - 1);
    const a = min(width - 2, floor(u)),
      b = min(height - 2, floor(w)),
      k = b * width + a;
    return lerp(
      lerp(field[k], field[k + 1], u - a),
      lerp(field[k + width], field[k + width + 1], u - a),
      w - b,
    );
  }
  // The back of the raised pool already rises nearly one tile per tile.
  // Crop the stone lip here so it never sits between camera and trainer.
  function shelf(x, z) {
    return (
      smooth(x, 11.6, 12.65) * (1 - smooth(x, 28.8, 30)) * smooth(z, 51.2, 52.4) * (1 - smooth(z, 55.4, 58.5))
    );
  }
  // Keep the perimeter exact. The shared brush reads its relief and
  // colours to position the woods beyond the map.
  function divide(x, z) {
    return smooth(x, 3, 9) * smooth(-x, -36, -30) * smooth(z, 12, 21) * (1 - smooth(z, 44, 49));
  }
  function mountain(x, z, heightOnly = false) {
    const inland = divide(x, z),
      depth = mass(x, z);
    const s = 0.15 * sin(2.4 * x + sin(z * 2)) + 0.1 * cos(2.5 * z - 1.8 * x) + 0.05 * cos(x * 5.1 + z * 7);
    const d =
      depth +
      lerp(
        s,
        0.083 * sin(1.68 * x + 0.67 * z) + 0.06 * cos(1.91 * z - 0.8 * x),
        inland * smooth(depth, 0.32, 1.2),
      );
    const seaWall = smooth(z, 54, 61) * (1 - smooth(z, 64, 71));
    const ridge = 0.52 * sin(0.87 * x + 0.36 * z) + 0.26 * cos(1.12 * z - 0.34 * x) + 0.22 * cos(x * 2.2 - z);
    let steep =
      (1.7 + seaWall * 0.69 + 0.44 * ridge) * smooth(d, -0.06, 1.27) +
      (1.9 + 0.73 * ridge) * smooth(d, 1.33, 2.2) +
      (1.53 + 0.77 * ridge) * smooth(d, 2.44, 3.9);
    // Round the interior divide without moving the toe of the cliff. The
    // saddle between the two portals stays low enough to see the upper walk.
    const roll = 0.38 * sin(0.86 * x + 0.45 * z) + 0.24 * cos(0.97 * z - 0.31 * x);
    const shoulder = smooth(depth, 0.32, 1.4) * inland;
    const spine = 1.54 * smooth(d, -0.06, 1.3) + (1.84 + roll) * smooth(d, 1.02, 3.62);
    // Recess the backing behind the overlapping ledges. Keep the low
    // central saddle, rather than cutting a slot behind the arch.
    const recess =
      smooth(z, 37, 40.5) *
      (1 - smooth(z, 41, 42.2)) *
      (1 - smooth(abs(x - 18), 4.5, 6.6)) *
      smooth(abs(x - 18), 1.1, 2.8);
    steep = lerp(steep, spine - 0.96 * recess, shoulder);
    // The south walls and isolated grass shelves must be low enough to
    // see the turns immediately behind them from the southeast.
    const bank = (a, b, c, e) =>
      smooth(x, a - 0.55, a) * smooth(-x, -b - 0.55, -b) * smooth(z, c - 0.35, c) * smooth(-z, -e - 0.35, -e);
    steep *=
      1 -
      0.83 *
        max(
          bank(16, 24, 50.7, 51.4),
          bank(17, 23, 53.7, 54.42),
          bank(21, 30, 25.6, 26.5),
          bank(13, 31, 30, 33 + 0.95 * shoulder),
          bank(6, 20, 21, 23),
        );
    const door = min(hypot(x - 18, z - 27), hypot(x - 18, z - 41));
    steep *= smooth(door, 0.63, 1.72);
    const h = -0.12 + 0.41 * smooth(d, -0.22, 0.36) + steep * (1 - shelf(x, z));
    if (heightOnly) return h;
    const seam = 0.5 + 0.5 * cos(h * 10 + ridge * 2.3 + x * 0.72);
    const cap = smooth(ridge + 0.22 * seam, -0.03, 0.49) * smooth(d, 0.63, 1.94);
    const wet = smooth(z, 55, 60) * (1 - smooth(h, 0.4, 2.54));
    const c = mix(0x846065, 0xe5a676, 0.31 + 0.27 * ridge + 0.25 * seam)
      .lerp(paint(0x477083), wet)
      .lerp(mix(0x246444, 0x92bf41, 0.5 + 0.5 * ridge), cap);
    // Broad warm beds, with moss gathering on the rounded shoulders.
    if (inland) {
      const fold = 0.5 + 0.5 * sin(h * 4.4 + 0.78 * x + roll * 2.4);
      const sun = smooth(h, 0.53, 4.12);
      const stone = mix(0x835962, 0xeaaf7c, 0.12 + 0.46 * sun + 0.23 * fold + 0.12 * roll);
      const moss = smooth(roll + 0.14 * fold, -0.19, 0.46) * smooth(d, 1.43, 3.48);
      c.lerp(stone.lerp(mix(0x386b4e, 0x94b74b, 0.25 + 0.56 * sun), moss), inland);
    }
    return [h, c];
  }
  function cliffs() {
    for (let z = -5; z < 75; z += 5)
      for (let x = 0; x < width; x += 5) {
        at(x, z);
        // Adjacent patches sample the same displaced outline.
        const n = 15,
          indices = new Map();
        function vertex(i, j) {
          const k = i + (n + 1) * j;
          if (!indices.has(k)) {
            const a = x - 0.5 + i / 3,
              b = z - 0.5 + j / 3;
            const u = a + 0.072 * cos(a * 16 + b * 27),
              w = b + 0.064 * sin(b * 13 - a * 26);
            const [h, c] = mountain(u, w);
            const index = v(u, h, w, c);
            indices.set(k, index);
            // Sample through cell boundaries so neighbouring patches share
            // the same light across the continuous slope.
            if (divide(u, w) > 0) {
              const r = 0.36;
              const dx = mountain(u - r, w, true) - mountain(u + r, w, true);
              const dz = mountain(u, w - r, true) - mountain(u, w + r, true);
              part.slopes ??= [];
              part.slopes.push([index, dx, 2 * r, dz, divide(u, w)]);
            }
          }
          return indices.get(k);
        }
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            if (mass(x - 0.5 + (i + 0.5) / 3, z - 0.5 + (j + 0.5) / 3) < -0.51) continue;
            quad(vertex(i, j), vertex(i, j + 1), vertex(i + 1, j + 1), vertex(i + 1, j));
          }
      }
    // Interlock exposed columns in front of the continuous mass. Each
    // column stands on the blocked side of the actual tile edge.
    for (let z = 0; z < 72; z++)
      for (let x = 0; x < width; x++) {
        if (!rock(x, z)) continue;
        const face = !rock(x, z + 1),
          rear = !rock(x, z - 1);
        const west = !rock(x - 1, z),
          east = !rock(x + 1, z);
        if (!(face || rear || west || east)) continue;
        if (abs(x - 18) <= 1 && (abs(z - 27) <= 1 || abs(z - 41) <= 1)) continue;
        const step =
          (z === 51 && x >= 16 && x <= 24) ||
          (z === 54 && x >= 17 && x <= 23) ||
          (z === 26 && x >= 21 && x <= 29);
        const bay = z >= 55 && z <= 67 && abs(x - 20.5) < 9;
        const wet = z >= 56 && (bay || z >= 68 || x < 5 || x > 36);
        const high = face && !rear && !step;
        const low = shelf(x, z);
        const h = lerp(
          step ? range(0.38, 0.47) : rear ? range(0.35, 0.58) : high ? range(1.36, 2.32) : range(0.93, 1.67),
          0.344,
          low,
        );
        const a = x + jitter(0.065),
          b = z + jitter(0.058);
        const rx = east || west ? 0.55 : range(0.64, 0.89);
        const rz = face || rear ? 0.55 : range(0.67, 0.91);
        const green = !wet || random() < 0.57;
        at(x, z);
        const y = crag(a, -0.08, b, rx, rz, h + 0.08, wet ? damp : dry, green);
        if (green && random() < 0.46 && !step && !rear && low < 0.1)
          azalea(a, y - 0.06, b, range(0.24, 0.39), range(0.19, 0.39), z > 54 ? apricot : rose, 4);
        if (face && green && h > 1 && random() < 0.66) vine(a - 0.16, y, b + 0.46, h * 0.57);
        if (high || bay) {
          const u = a + (west ? -0.35 : east ? 0.35 : jitter(0.39));
          const w = b + (face ? 0.32 : jitter(0.32));
          crag(
            u,
            -0.05,
            w,
            range(0.22, 0.4),
            range(0.21, 0.33),
            h * range(0.24, 0.59),
            wet ? damp : dry,
            false,
            6,
          );
        }
      }
  }
  cliffs();

  // Buttresses draw the eye from the surf back to the lip. Let the live
  // grade carry each column up with the water, even on the outermost lanes.
  for (const side of sides) {
    for (let i = 0; i < 9; i++) {
      const x = 20.5 + side * (6.83 + 0.45 * sin(0.81 * i) + 0.26 * random());
      const z = 59.35 + i * 0.92,
        h = 1.72 + 0.69 * cos(0.87 * i + side) + 0.37 * random();
      at(x, z);
      crag(x, -0.06, z, min(0.82, abs(x - 20.5) - 6.08), 0.81, h, damp, true);
      azalea(x, h - 0.12, z, 0.43, 0.32, i % 3 ? apricot : rose, 5);
      if (i % 2) vine(x - 0.14, h - 0.12, z + 0.57, 1.06);
    }
  }

  for (let z = 65; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = tile(x, z);
      if (t !== 0x150 && t !== 0x175 && t !== 0x172) continue;
      const island = t === 0x172,
        dark = t === 0x150;
      const a = x + (island ? 1 : 0.5),
        b = z + (island ? 1 : 0.5);
      const r = island ? 1.53 : 0.97;
      at(a, b);
      lay.stack({
        x: a,
        z: b,
        h: island ? 1.7 : dark ? 0.8 : 1.2,
        r: island ? 1.35 : 0.9,
        warm: dark ? 0.12 : 0.4,
        cap: island ? 1 : random() < 0.4 ? 0.9 : 0,
      });
      if (island)
        for (let j = 0; j < 3; j++)
          lay.rock({
            x: a + 1.15 * cos(j * 2.1 + 0.4),
            z: b + 1.1 * sin(j * 2.1 + 0.4),
            h: range(0.6, 1),
            r: range(0.4, 0.6),
            warm: 0.4,
            cap: j ? 0 : 0.9,
          });
    }

  // Elliptical arch stones in vertical section, also used for the fanlights
  // and the gilt rings of the League seal.
  function arch(x, y, z, rx, ry, inner, d, c, from = 0, to = PI, n = 16) {
    const edge = min(0.039, d * 0.25);
    for (let i = 0; i <= n; i++) {
      const t = lerp(from, to, i / n),
        a = rx * cos(t),
        b = ry * sin(t);
      const k = next();
      for (const [r, offset, f] of [
        [inner, 0, 0.76],
        [inner, -d, 0.47],
        [1, -d, 0.64],
        [1, -edge, 0.94],
        [0.985, 0, 1.18],
      ])
        v(x + r * a, y + r * b, z + offset, c, f);
      if (i) band(k - 5, k, 5);
      if (i === 0 || i === n)
        for (let j = 1; j < 4; j++) {
          if (i) tri(k, k + j + 1, k + j);
          else tri(k, k + j, k + j + 1);
        }
    }
  }
  function disc(x, y, z, rx, ry, c, angle = PI, n = 18) {
    const p = v(x, y, z, c, 1.08);
    for (let j = 0; j <= n; j++) {
      const t = (j * angle) / n;
      const k = v(x + rx * cos(t), y + ry * sin(t), z, c, 0.8 + 0.2 * sin(t));
      if (j) tri(p, k - 1, k);
    }
  }
  function seal(x, y, z, r) {
    disc(x, y, z, r, r, night, tau, 32);
    arch(x, y, z + 0.032, r, r, 0.89, 0.052, straw, 0, tau, 32);
    disc(x, y, z + 0.036, 0.81 * r, 0.81 * r, ivory, tau, 28);
    // A faceted compass star in the original gilt frame.
    const peak = v(x, y, z + 0.082, peacock, 1.3);
    for (let j = 0; j <= 8; j++) {
      const t = (j * PI) / 4,
        d = r * (j % 2 ? 0.29 : 0.74);
      const k = v(x + d * cos(t), y + d * sin(t), z + 0.04, ink);
      if (j) tri(peak, k - 1, k);
    }
  }
  function lantern(x, y, z, s) {
    lathe(
      x,
      y,
      z,
      s,
      s,
      [
        [0, 0.14, ink],
        [0.07, 0.2, brass],
        [0.12, 0.144, gold],
        [0.16, 0.126, coral],
        [0.36, 0.151, 0xffefa4, 1.38],
        [0.47, 0.174, 0xfff7b2, 1.54],
        [0.5, 0.22, ink],
        [0.58, 0.172, peacock],
        [0.65, 0.067, ink],
        [0.69, 0.053, gold],
      ],
      8,
      PI / 8,
    );
    for (const d of sides)
      rod(
        [x + d * 0.093 * s, y + 0.12 * s, z + 0.09 * s],
        [x + d * 0.12 * s, y + 0.51 * s, z + 0.116 * s],
        0.015 * s,
        brass,
      );
  }
  function cave(z, summit) {
    at(18, z);
    // The steps have their own variation, independent of the garden.
    let seed = z;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const plum = 0x513747,
      bronze = 0x85432b,
      verdigris = 0x338e80;
    // The dressed blocks catch one soft rim. Warm reflection falls off
    // with distance from the pair of lanterns, leaving the tunnel cool.
    function ashlar(point, color, depth, bevel, n = 6) {
      const edge = [];
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          const u = i / n,
            t = j / n,
            a = min(i, n - i),
            b = min(j, n - j);
          const rim = !a || !b;
          const cut = !a && !b ? 0.081 : 0;
          const p = point(u + cut * (1 - 2 * u), t + cut * (1 - 2 * t), rim ? -bevel : 0);
          const glow = max(0, 1 - hypot(abs(p[0] - 18) - 0.95, p[1] - 1.13, p[2] - z - 0.77) / 0.86);
          const c = mix(color, 0xffb259, 0.5 * glow);
          const k = v(...p, c, (0.78 + 0.2 * t) * (rim ? 0.68 : 1 + 0.28 * glow));
          if (i && j) quad(k - n - 2, k - n - 1, k, k - 1);
          if (rim) edge[!j ? i : i === n ? n + j : j === n ? 3 * n - i : 4 * n - j] = k;
        }
      let last = edge;
      for (const [d, tone] of [
        [-bevel * 1.9, 0.91],
        [-depth, 0.48],
      ]) {
        const row = edge.map((k) => v(part.p[3 * k], part.p[3 * k + 1], part.p[3 * k + 2] + d, color, tone));
        for (let i = 0; i < row.length; i++) {
          const j = (i + 1) % row.length;
          quad(last[i], row[i], row[j], last[j]);
        }
        last = row;
      }
    }

    // The nosing is polished across the walking line, rough along the walls.
    function tread(x, front, back, y, w, c) {
      const n = 18,
        k = next(),
        phase = rand() * tau;
      for (const [j, h, f] of [
        [0, -0.115, 0.32],
        [0, -0.017, 0.64],
        [0.09, 0, 1.2],
        [0.24, 0, 1],
        [0.71, 0, 0.96],
        [1.08, 0, 0.71],
      ]) {
        for (let i = 0; i <= n; i++) {
          const u = i / n,
            wear = sin(u * PI);
          const edge = 0.006 * cos(13 * u + phase) + 0.006 * rand();
          const dx = x + w * (2 * u - 1) - 18;
          const rise = summit ? 0 : smooth(abs(dx), 0.36, 0.68) * (0.278 + 0.105 * smooth(front, 0.45, 1));
          const tone = 0.57 + 0.46 * wear + 0.13 * rand();
          const light = smooth(front, -0.25, 0.45) * smooth(abs(dx), 0.17, 0.66);
          const stone = mix(c, 0xff9839, 0.49 * light);
          const l = v(
            x + w * (2 * u - 1),
            y + (h < -0.1 ? h - rise : h) - 0.009 * wear + 0.006 * rand() + rise,
            z + lerp(front, back, j) + edge,
            stone,
            tone * f,
          );
          if (i && l > k + n) quad(l - n - 2, l - n - 1, l, l - 1);
        }
      }
    }

    // Rising treads clear the mountain mesh. Narrow the cut and turn it
    // east behind the first landing so the far wall catches cool skylight.
    const tunnel = [
      // front, tread, half span, centre, stone
      [0.45, 0.088, 0.79, 0, 0xb27657],
      [0.21, 0.134, 0.73, 0, 0x85504a],
      [-0.01, 0.195, 0.64, 0, 0x573846],
      [-0.2, 0.26, 0.55, 0.008, 0x31263d],
      [-0.36, 0.33, 0.47, 0.028, 0x211d36],
      [-0.5, 0.41, 0.39, 0.06, 0x20233b],
      [-0.62, 0.49, 0.32, 0.104, 0x26334f],
      [-0.73, 0.57, 0.25, 0.16, 0x364863],
      [-0.83, 0.65, 0.19, 0.23, 0x3a6471],
    ];
    block(18, 0.12, z - 1, 1.75, 1.84, 0.16, 0x182239);
    for (let i = 0; i < tunnel.length; i++) {
      const [front, y, r, x, c] = tunnel[i],
        back = tunnel[i + 1]?.[0] ?? -0.96;
      const depth = front - back;
      tread(18 + x, front, back, y, r + 0.04, c);
      for (const d of sides) {
        const wall = i < 2 ? mix(plum, 0xff963c, 0.35 - i * 0.19) : mix(c, 0x332d4b, 0.32);
        const p = 18 + x + d * r;
        let last;
        for (const [h, w, gain] of [
          [-0.22, -0.12, 0.36],
          [0.02, -0.084, 0.61],
          [0.084, -0.057, 2.1],
          [0.12, 0.012, 0.62],
          [0.39, -0.027, 1],
          [0.43, 0.008, 0.53],
          [0.8, -0.05, 0.8],
          [1.42, -0.18, 0.54],
        ]) {
          const k = next();
          for (const [u, t, f] of [
            [0.38, 0.05, 0.49],
            [0.056, 0.05, 0.84],
            [0, -0.18, 1],
            [0.018, -1.16, 0.48],
            [0.4, -1.16, 0.37],
          ])
            v(
              p + d * (w + u + 0.059 * rand()),
              y + h + 0.034 * rand(),
              z + front + depth * t,
              wall,
              gain * f,
            );
          if (last !== undefined) d > 0 ? band(last, k, 5) : band(k, last, 5);
          last = k;
        }
      }
    }

    function sconce(x) {
      const b = z + 0.77;
      arch(x, 1.397, z + 0.584, 0.105, 0.119, 0.74, 0.155, peacock, 0, tau, 16);
      rod([x, 1.49, z + 0.538], [x, 1.49, b], 0.026, bronze, 0.022);
      rod([x, 1.435, b], [x, 1.509, b], 0.022, brass, 0.029);
      for (const d of sides) {
        disc(x + d * 0.094, 1.397, z + 0.589, 0.018, 0.018, gold, tau, 8);
        rod([x + d * 0.094, 1.397, z + 0.59], [x, 1.49, b], 0.009, verdigris, 0.013);
      }
      const start = next();
      block(x, 0.53, z + 0.473, 0.214, 0.55, 0.093, ink, 0.029);
      for (const h of [0.593, 1.014]) {
        block(x, h, z + 0.51, 0.243, 0.053, 0.045, verdigris, 0.012);
        for (const d of sides) disc(x + d * 0.083, h + 0.027, z + 0.536, 0.014, 0.014, gold, tau, 8);
      }
      rod([x, 0.55, z + 0.49], [x, 0.72, b], 0.036, bronze, 0.025);
      rod([x, 0.692, z + 0.47], [x, 0.692, b], 0.043, peacock);
      lathe(
        x,
        0.65,
        b,
        1,
        1,
        [
          [0, 0.037, bronze],
          [0.041, 0.084, ink],
          [0.064, 0.136, verdigris],
          [0.086, 0.138, bronze],
          [0.099, 0.13, gold],
          [0.123, 0.096, brass],
          [0.173, 0.106, 0xff9935],
          [0.31, 0.125, 0xffec89, 2.1],
          [0.409, 0.132, 0xfff8bb, 1.55],
          [0.435, 0.146, brass],
          [0.449, 0.169, ink],
          [0.467, 0.176, verdigris],
          [0.489, 0.142, peacock],
          [0.554, 0.061, ink],
          [0.569, 0.053, verdigris],
          [0.58, 0.043, bronze],
          [0.605, 0.032, gold],
          [0.637, 0.005, brass],
        ],
        12,
      );
      for (let j = 0; j < 6; j++) {
        const a = (tau * j) / 6;
        const pin = (r, h) => [x + r * cos(a), 0.65 + h, b + r * sin(a)];
        rod(pin(0.104, 0.11), pin(0.14, 0.439), 0.012, bronze, 0.009);
        rod(pin(0.169, 0.47), pin(0.047, 0.564), 0.009, 0x52ab8c, 0.004);
      }
      // Raise the bracket above the flared plinth.
      for (let k = start; k < next(); k++) part.p[3 * k + 1] += summit ? 0.253 : 0.206;
    }

    for (const d of sides) {
      const x = 18 + d;
      crag(x + d * 0.36, -0.05, z - 0.16, 0.65, 0.61, 1.73, dry, true);
      crag(x + d * 0.33, 1.28, z - 0.49, 0.84, 0.68, 1.13, dry, true);
      crag(x + d * 0.08, 2.11, z - 0.81, 1.17, 0.97, 0.99, dry, true);
      azalea(x + d * 0.14, 3, z - 0.63, 0.57, 0.42, summit ? apricot : rose, 8);
      at(x, z);
      vine(x + d * 0.32, 2.31, z + 0.11, 0.7);
      crag(x + d * 0.24, -0.07, z + 0.34, 0.31, 0.24, 0.43, dry, false, 6);
      block(x + d * 0.053, 0, z + 0.12, 0.51, 1.18, 0.54, plum);
      for (const [y, h, w, b, c] of [
        [0.005, 0.31, 0.655, 0.65, 0x926052],
        [0.31, 0.113, 0.617, 0.604, 0xe39b62],
        [0.427, 0.276, 0.52, 0.486, 0xbf7952],
        [0.71, 0.371, 0.503, 0.483, 0xe19c61],
        [1.086, 0.118, 0.58, 0.535, 0xffc387],
      ]) {
        ashlar(
          (u, t, f) => [x + d * 0.074 + (u - 0.5) * w, y + t * h, z + b + f],
          c,
          0.54,
          min(0.033, h * 0.18),
        );
      }
      if (!summit) {
        // Splayed retaining cheeks follow the steep banks either side of the path.
        for (const [y, h, w, b, c] of [
          [0.025, 0.32, 0.84, 1.37, 0x90584b],
          [0.34, 0.19, 0.76, 1.31, 0xc58154],
          [0.53, 0.125, 0.71, 1.24, 0xf0ac6e],
          [0.65, 0.18, 0.56, 0.999, 0xb86f4d],
        ]) {
          ashlar(
            (u, t, f) => [x + d * 0.003 + (u - 0.5) * w, y + h * t, z + b - 0.11 * t + f],
            c,
            0.85,
            0.027,
          );
        }
        for (let i = 0; i < 3; i++) {
          const b = z + 0.187 + 0.217 * i;
          block(x - d * 0.395, 0.06, b, 0.278, 0.318 + 0.021 * i, 0.223, 0x996045, 0.037, d * 0.051);
        }
      }
      sconce(x - d * 0.052);
    }

    arch(18, 1.16, z + 0.315, 1.16, 1.16, 0.714, 0.55, plum, 0, PI, 36);
    arch(18, 1.16, z + 0.295, 1.28, 1.28, 0.91, 0.32, 0x633847, 0.04, PI - 0.04, 42);
    for (let j = 0; j < 16; j++) {
      const a = (PI * j) / 16,
        r = 1.31 + 0.018 * sin(8 * j);
      arch(
        18,
        1.16,
        z + 0.409 + 0.019 * cos(5 * j),
        r,
        r,
        0.906,
        0.34,
        mix(0x935044, 0xd98755, 0.5 + 0.38 * cos(j * 4)),
        a + 0.006,
        a + PI / 16 - 0.006,
        4,
      );
    }
    for (let j = 0; j < 11; j++) {
      const middle = j === 5,
        a = (j * PI) / 11;
      const r = middle ? 1.39 : 1.26 + jitter(0.012);
      const face = 0.493 + jitter(0.016),
        c = middle ? 0xf7ce8e : mix(0xcc916a, 0xe6b67f, random());
      const inner = middle ? 0.789 : 0.83;
      ashlar(
        (u, t, f) => {
          const angle = a + 0.003 + (PI / 11 - 0.006) * (1 - u);
          const radius = lerp(inner, r, t);
          const relief = middle ? 0.104 : 0.012 + 0.015 * t;
          return [18 + radius * cos(angle), 1.16 + radius * sin(angle), z + face + relief + f];
        },
        c,
        0.55,
        0.025,
        8,
      );
    }
    crag(18, 2.1, z - 0.74, 1.3, 0.93, 1.23, dry, true);
    azalea(18, 3.24, z - 0.48, 0.57, 0.39, summit ? rose : apricot, 7);
    at(18, z);
    arch(18, 2.246, z + 0.657, 0.265, 0.265, 0.79, 0.183, ink, 0, tau, 32);
    seal(18, 2.246, z + 0.665, 0.228);

    at(18, z, true);
    block(18, -0.08, z + 0.702, 1.54, 0.109, 0.56, plum);
    for (let i = 0; i < 3; i++) {
      const w = 0.82 + 0.035 * i,
        seam = i === 1 ? -0.23 : 0.24 - 0.09 * i;
      for (const [l, r] of [
        [-w, seam],
        [seam, w],
      ]) {
        tread(
          18 + (l + r) / 2,
          0.635 + 0.184 * i,
          0.45 + 0.184 * i,
          0.087 - 0.017 * i,
          (r - l) * 0.5 - 0.004,
          mix(0xb57d5b, 0xf4c687, 0.38 * i + 0.18 * rand()),
        );
      }
    }
  }
  cave(41, false);
  cave(27, true);

  // Lower garden. The two short stair cuts share the same two columns.
  // Narrow, alternating nosings suggest risers without moving the foot plane.
  function stair(x, z, w, d, count) {
    at(x, z, true);
    block(x, -0.03, z, w, 0.048, d, 0x885d4a);
    for (let i = 0; i < count; i++) {
      const b = z - d / 2 + ((i + 0.5) * d) / count;
      block(x, 0.015, b, w - 0.055, 0.055 - i * 0.003, d / count - 0.011, i % 2 ? 0xe5b783 : 0xf3cf99, 0.02);
      block(x, 0.044 - i * 0.003, b + (d / count) * 0.33, w - 0.118, 0.031, 0.042, cream, 0.011);
    }
  }
  path(
    [
      [19.5, 55.54],
      [19.5, 51],
      [19.14, 49.1],
      [18, 46.5],
      [18, 41],
    ],
    0.93,
  );
  path(
    [
      [18.05, 49],
      [19.71, 48.98],
    ],
    1.45,
  );
  path(
    [
      [19.6, 52.44],
      [23.76, 52.54],
      [25.56, 51.32],
      [27, 49.72],
      [27, 48],
    ],
    0.809,
  );
  path(
    [
      [18, 27],
      [18.14, 28.54],
      [20.48, 29.42],
    ],
    0.73,
  );
  for (const z of [51, 54]) stair(19.5, z, 1.96, 1.02, 4);
  stair(26, 26, 2.98, 0.98, 4);
  for (let i = 0; i < 345; i++) {
    const z = range(42.45, 55.48);
    const x = 18 + 1.5 * smooth(z, 46, 51) + jitter(z > 47.7 && z < 50.4 ? 1.44 : 0.84);
    if (abs(z - 51) < 0.61 || abs(z - 54) < 0.61 || solid(round(x), round(z))) continue;
    at(x, z, true);
    const r = range(0.023, 0.11);
    lathe(
      x,
      0.007,
      z,
      r,
      r * 0.69,
      [
        [0, 1, 0xb17547],
        [0.014, 0.81, pick([0xeab076, 0xf7cf88, 0xffe3a8])],
      ],
      5,
      random() * tau,
    );
  }
  house(27, 48, "center");
  // Both north-facing interactions read the same enamel plaque. Keep its
  // icon up on the fascia, clear of the door and window boxes.
  at(28.5, 48);
  block(28.52, 1.81, 48.614, 1.39, 0.413, 0.096, ink);
  block(28.52, 1.85, 48.674, 1.315, 0.339, 0.051, ivory);
  serviceIcon(28.52, 2.017, 48.705, 0.166, true);
  for (const { x, z } of map.signs)
    if (z !== 48) {
      sign(x, z);
      at(x, z);
      block(x, 0.014, z, 0.39, 0.131, 0.272, 0x886251);
      block(x, 0.142, z, 0.251, 0.055, 0.22, straw);
    }
  for (const [x, z, s] of [
    [11.2, 5.2, 0.64],
    [10.31, 6.25, 0.64],
    [11.28, 7.53, 0.45],
    [25.45, 5.66, 0.62],
    [26.28, 6.56, 0.49],
    [32.55, 10.41, 0.83],
    [33.6, 11.53, 0.59],
    [9.34, 2.22, 1.3],
    [28.57, 2.93, 1.36],
    [12.09, 39.14, 1.31],
    [24.88, 39.61, 1.27],
    [7.51, 22.46, 1.16],
    [4.06, 15.41, 1.54],
    [34.51, 22.76, 1.52],
    [35.71, 30.19, 1.65],
    [9.13, 46.35, 1.22],
    [32.46, 45.71, 1.45],
    [9.3, 54.36, 1.56],
    [34.3, 55.83, 1.42],
  ])
    tree(x, z, s);

  // Paving follows the dogleg between the two ceremonial gates. Stagger
  // the warm stone courses and chip the corners along the garden edge.
  const route = [
    [20.46, 29.4],
    [25.03, 29.4],
    [26, 28.42],
    [26, 17.85],
    [24.82, 16.64],
    [19.04, 16.64],
    [18, 15.6],
    [18, 5.27],
  ];
  path(route, 1.36);
  path(
    [
      [16.55, 6.45],
      [19.45, 6.45],
    ],
    0.84,
  );
  function distance(x, z) {
    let result = Infinity;
    for (let i = 1; i < route.length; i++) {
      const [a, b] = route[i - 1],
        dx = route[i][0] - a,
        dz = route[i][1] - b;
      const t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1);
      result = min(result, hypot(x - a - dx * t, z - b - dz * t));
    }
    return result;
  }
  for (let j = 0; j < 69; j++) {
    const z = 5.83 + j * 0.366;
    for (let x = 16.27 + 0.33 * (j % 2); x < 28;) {
      const w = range(0.49, 0.87),
        a = x + w * 0.5;
      x += w;
      const d = distance(a, z);
      if (d > 1.29 + jitter(0.065) || abs(z - 26) < 0.67 || solid(round(a), round(z))) continue;
      at(a, z, true);
      const pigment =
        d > 1.03
          ? pick([0xfbd695, 0xffe3a8, 0xf8c575])
          : pick([0xe8aa60, 0xedb36c, 0xfac880, 0xe7a663, 0xf6bf72]);
      block(a, 0.002, z, w - range(0.013, 0.031), range(0.022, 0.036), 0.351, pigment, 0.014, jitter(0.026));
    }
  }
  function inlay(x, z, r) {
    at(x, z, true);
    lathe(
      x,
      0.036,
      z,
      r,
      r,
      [
        [0, 1, brass],
        [0.012, 0.97, straw],
        [0.014, 0.92, ink],
        [0.016, 0.85, jade],
        [0.019, 0.59, peacock],
        [0.021, 0.54, straw],
        [0.024, 0.49, ink],
      ],
      48,
    );
    const k = v(x, 0.068, z, ivory);
    for (let j = 0; j < 32; j++) {
      const a = (j * PI) / 16,
        d = j % 2 ? 0.31 : j % 4 ? 0.5 : 0.78;
      v(x + r * d * cos(a), 0.067, z + r * d * sin(a), j % 2 ? coral : straw, 1.13);
      tri(k, k + 1 + ((j + 1) % 32), k + 1 + j);
    }
    lathe(
      x,
      0.066,
      z,
      r,
      r,
      [
        [0, 0.218, brass],
        [0.004, 0.19, straw],
        [0.007, 0.124, cream],
      ],
      20,
    );
    for (let j = 0; j < 16; j++) {
      const a = ((j + 0.5) * PI) / 8;
      block(x + 0.77 * r * cos(a), 0.056, z + 0.77 * r * sin(a), 0.049, 0.012, 0.117, cream, 0.005, a + 0.42);
    }
  }
  inlay(18, 12.83, 1.36);
  inlay(26, 20.76, 1.07);
  inlay(18, 7.68, 1.04);

  // The walled garden is accessible on BOTH sides of the low coping.
  const limestone = 0xe9bc88;
  function wall(ax, az, bx, bz) {
    const count = hypot(bx - ax, bz - az);
    const angle = Math.atan2(bz - az, bx - ax);
    for (let j = 0; j < count; j++) {
      const a = ax + ((bx - ax) * (j + 0.5)) / count,
        b = az + ((bz - az) * (j + 0.5)) / count;
      at(a, b);
      block(a, -0.05, b, 1.005, 0.26, 0.55, 0x756464, 0.036, angle);
      block(a, 0.186, b, 0.994, 0.265, 0.469, j % 2 ? 0xd6a279 : 0xe0b984, 0.042, angle);
      block(a, 0.429, b, 0.999, 0.059, 0.527, cream, 0.017, angle);
      block(a, 0.478, b, 0.987, 0.137, 0.58, 0x477766, 0.036, angle);
      if (!(j % 3)) {
        const x = a + 0.48 * cos(angle),
          z = b + 0.48 * sin(angle);
        block(x, 0.113, z, 0.225, 0.412, 0.554, limestone, 0.022, angle);
        block(x, 0.524, z, 0.267, 0.15, 0.63, 0x659377, 0.039, angle);
      }
      if (random() < 0.62) azalea(a, 0.571, b, 0.286, 0.185, random() < 0.71 ? rose : apricot, 4);
    }
  }
  for (const [x, z, u, w] of [
    [12, 3, 12, 14],
    [12, 14, 15, 14],
    [14, 14, 14, 20],
    [14, 20, 22, 20],
    [22, 20, 22, 26],
    [24, 3, 24, 14],
    [21, 14, 30, 14],
    [30, 14, 30, 32],
    [21, 32, 30, 32],
  ])
    wall(x, z, u, w);
  function topiary(x, z) {
    at(x, z);
    lathe(
      x,
      0,
      z,
      0.43,
      0.43,
      [
        [0, 1, 0x674641],
        [0.11, 0.9, brass],
        [0.19, 0.84, 0xb07b51],
      ],
      8,
    );
    cushion(x, 0.114, z, 0.476, 0.713, fern, 10);
    cushion(x + 0.012, 0.49, z, 0.342, 0.427, leaf, 8);
    for (let j = 0; j < 19; j++) {
      const a = j * 2.4,
        y = range(0.33, 0.8),
        d = 0.394 - 0.29 * (y - 0.41);
      sprig(x + d * cos(a), y, z + d * sin(a), a + 0.61, 0.132, 0.142, pick([leaf, lime, fern]));
    }
  }

  // Two colours of azalea run through each bank. Keep the walkable beds
  // down at boot height. Taller shrubs and garlands grow on the masonry.
  for (let z = 5; z <= 70; z++)
    for (let x = 4; x < 36; x++) {
      const id = tile(x, z);
      if (id === 0x23b || id === 0x23f || (id === 0x220 && solid(x, z))) topiary(x, z);
      if (id < 0x288 || id > 0x2a7) continue;
      const amber = id < 0x290 || (id >= 0x298 && id < 0x2a0);
      const color = amber ? (sin(x * 0.66 + z * 0.85) > 0.26 ? apricot : rose) : sky;
      const a = x + jitter(0.215),
        b = z + jitter(0.18);
      const r = range(0.324, 0.457);
      azalea(a, 0.01, b, r, range(0.15, 0.237), color, 5);
      const u = x + (x > a ? 0.28 : -0.29),
        w = z + (z > b ? 0.29 : -0.31);
      for (let i = 0; i < 3; i++) flower(u + jitter(0.137), w + jitter(0.154), pick(i ? color : apricot));
    }

  function column(x, z, h, r) {
    const top = h - 0.31;
    lathe(
      x,
      0,
      z,
      r,
      r,
      [
        [-0.03, 1.48, ink],
        [0.13, 1.48, peacock],
        [0.19, 1.32, straw],
        [0.29, 1.19, brass],
        [0.345, 1.07, cream],
        [top, 0.872, ivory],
        [top + 0.028, 1.046, gold],
        [h - 0.18, 1.28, peacock],
        [h - 0.09, 1.43, jade],
        [h, 1.45, straw],
      ],
      12,
    );
    for (let j = 0; j < 10; j++) {
      const a = (j * tau) / 10,
        u = r * cos(a),
        b = r * sin(a);
      rod(
        [x + 1.018 * u, 0.36, z + 1.018 * b],
        [x + 0.848 * u, top, z + 0.848 * b],
        0.107 * r,
        0xffe7af,
        0.085 * r,
        5,
      );
    }
  }
  function tiledRoof(x, y, z, w, d, h) {
    block(x, y, z, w, 0.091, d, ink);
    block(x, y + 0.083, z, w - 0.042, 0.078, d - 0.044, straw);
    // Glazed hip roof. Each course curls down at its lower edge, with
    // the valleys between pans running continuously up to the ridge.
    for (let face = 0; face < 4; face++) {
      const long = face % 2 === 0,
        side = face < 2 ? 1 : -1;
      const pans = max(4, round((long ? w : d) * 2.85));
      for (let j = 0; j < 6; j++) {
        let prev;
        for (const [offset, rise, gain] of [
          [0, 0, 0.56],
          [0, 0.055, 1.08],
          [1, 0, 0.85],
        ]) {
          const t = (j + offset) / 6,
            row = next();
          for (let i = 0; i <= 2 * pans; i++) {
            const u = i / pans - 1,
              flute = i % 2;
            const a = w * 0.5 * (1 - 0.69 * t),
              b = d * 0.5 * (1 - 0.71 * t);
            const c = mix(0xa93629, coral, 0.44 + 0.31 * flute + 0.13 * cos(2.53 * i + j));
            const ridge = t === 0 && !rise ? -0.033 : 0.033 * flute;
            v(
              x + a * (long ? u : side),
              y + 0.151 + h * t + rise + ridge,
              z + b * (long ? side : u),
              c,
              gain,
            );
            if (i && prev !== undefined) {
              const k = row + i,
                p = prev + i;
              if (side > 0 === long) quad(p - 1, p, k, k - 1);
              else quad(p - 1, k - 1, k, p);
            }
          }
          prev = row;
        }
      }
    }
    for (const s of sides)
      for (const t of sides) {
        const a = [x + s * w * 0.5, y + 0.18, z + t * d * 0.5];
        const b = [x + s * w * 0.155, y + h + 0.168, z + t * d * 0.145];
        rod(a, b, 0.064, gold, 0.043);
      }
    block(x, y + h + 0.135, z, w * 0.4, 0.092, d * 0.39, cedar);
    block(x, y + h + 0.211, z, w * 0.39, 0.063, d * 0.36, gold);
    if (w < 3) {
      block(x, y + h + 0.265, z, w * 0.346, 0.052, d * 0.315, peacock);
      block(x, y + h + 0.306, z, w * 0.289, 0.045, d * 0.27, jade);
    }
  }
  // Paired roofed pylons instead of a solid span across the camera ray.
  // The gilded wing and brass sun in the road complete the arch in plan.
  function gate(x, z, span) {
    for (const side of sides) {
      const a = x + span * side;
      at(a, z);
      block(a, -0.03, z, 0.91, 0.24, 2.81, ink);
      block(a, 0.201, z, 0.8, 0.113, 2.706, limestone);
      block(a, 0.303, z, 0.6, 0.53, 2.524, peacock);
      // Set the tall pier at the forward end of its three-tile plinth.
      // A low bed at the back leaves the north crossing fully visible.
      const front = z + 0.79;
      column(a, front, 1.647, 0.292);
      block(a, 1.624, front, 0.839, 0.127, 0.738, cedar);
      block(a, 0.753, z - 0.41, 0.696, 0.114, 1.78, cream);
      block(a, 1.742, front, 0.956, 0.142, 1.094, peacock);
      for (let j = -2; j <= 2; j++) block(a, 1.785, front + j * 0.213, 1.05, 0.1, 0.112, gold);
      tiledRoof(a, 1.878, front, 1.189, 1.53, 0.42);
      lantern(a, 2.52, front, 0.598);
      seal(a, 1.27, front + 0.326, 0.253);
      for (let j = 0; j < 4; j++)
        azalea(a, 0.797, z - 1.04 + 0.398 * j, 0.34, 0.211, j % 2 ? rose : apricot, 5);
      at(a, z);
      vine(a - 0.22 * side, 1.71, front + 0.36, 0.56);
      for (let i = 0; i < 3; i++) {
        const y = 1.86 + i * 0.095,
          u = a - side * 0.49;
        const k = v(u, y, z + 0.942, brass);
        v(u, y + 0.189, z + 0.942, straw);
        v(u - side * (0.3 + i * 0.091), y + 0.244, z + 1.19, gold);
        v(u - side * 0.24, y + 0.081, z + 0.976, coral);
        if (side < 0) quad(k, k + 3, k + 2, k + 1);
        else quad(k, k + 1, k + 2, k + 3);
      }
    }
  }
  gate(26, 22, 2);
  gate(18, 14, 3);

  // The League. Honey-coloured towers, bays of blue glass and a ribbed
  // half dome that catches the low sun above the recessed double doors.
  function windowBay(x, y, z, w, h) {
    const r = w * 0.5,
      spring = y + h - r;
    block(x, y, z - 0.09, w, h - r + 0.02, 0.18, ink);
    block(x, y + 0.071, z, w - 0.13, h - r - 0.04, 0.059, 0x3095a6);
    block(x, y + 0.119, z + 0.042, w - 0.17, 0.4 * (h - r), 0.039, 0x93e3d8);
    disc(x, spring, z + 0.021, r, r, peacock);
    arch(x, spring, z + 0.094, r + 0.059, r + 0.059, 0.775, 0.16, cream, 0, PI, 12);
    for (const d of sides) block(x + d * (r - 0.025), y, z + 0.038, 0.093, h - r, 0.122, cream);
    for (let j = 1; j <= 3; j++) {
      const a = (j * PI) / 4;
      rod(
        [x, spring, z + 0.071],
        [x + r * 0.85 * cos(a), spring + r * 0.85 * sin(a), z + 0.071],
        0.021,
        straw,
      );
    }
    block(x, y, z + 0.074, 0.041, spring - y, 0.04, cream);
    block(x, spring - 0.043, z + 0.046, w, 0.083, 0.112, straw);
    block(x, y - 0.097, z + 0.044, w + 0.21, 0.125, 0.251, ivory);
  }
  function pennant(x, y, z, s) {
    rod([x - 0.42, y, z], [x + 0.42, y, z], 0.034, gold);
    const rows = 10;
    for (let j = 0; j <= rows; j++) {
      const t = j / rows,
        k = next();
      for (const u of [-1, -0.86, 0, 0.86, 1]) {
        const dx = 0.312 * u + s * 0.13 * t * t;
        const f = sin(9 * t + u * 2.4 + s);
        const b = z + 0.093 * t * f + 0.13 * t;
        const dy = -1.69 * t - 0.33 * (1 - abs(u)) * t ** 4;
        v(x + dx, y + dy, b, abs(u) === 1 || j === rows ? gold : j < 2 ? jade : peacock, 1 + 0.25 * f);
      }
      if (j) for (let i = 0; i < 4; i++) quad(k - 5 + i, k + i, k + i + 1, k - 4 + i);
    }
    seal(x, y - 0.624, z + 0.135, 0.208);
  }
  function rotunda() {
    const cx = 18,
      cz = 4.84;
    const contour = [
      [2.66, 2.25, 1.14, ink],
      [2.734, 2.365, 1.24, brass],
      [2.805, 2.38, 1.26, straw],
      [2.94, 2.344, 1.24, cream],
      [3.163, 2.344, 1.24, 0xe7bd78],
      [3.255, 2.455, 1.319, ivory],
      [3.342, 2.469, 1.336, gold],
      [3.423, 2.427, 1.328, cedar],
      [3.467, 2.296, 1.249, clay],
      [3.67, 2.12, 1.166, coral],
      [3.95, 1.67, 0.93, clay],
      [4.19, 1.081, 0.635, coral],
      [4.3, 0.47, 0.27, straw],
    ];
    const steps = 36;
    let last;
    for (const [y, rx, rz, c] of contour) {
      const k = next();
      for (let i = 0; i <= steps; i++) {
        const a = (i * PI) / steps;
        v(cx + rx * cos(a), y, cz + rz * sin(a), c, 1 + 0.083 * cos(a * 18));
        if (i && last !== undefined) quad(last + i - 1, k + i - 1, k + i, last + i);
      }
      last = k;
    }
    for (let i = 0; i <= 12; i++) {
      const a = (PI * i) / 12;
      let prev;
      for (const [h, rx, rz] of contour.slice(8)) {
        const p = [cx + rx * cos(a), h + 0.017, cz + rz * sin(a)];
        if (prev) rod(prev, p, 0.039, straw);
        prev = p;
      }
      rod(
        [cx + 2.34 * cos(a), 2.874, cz + 1.26 * sin(a)],
        [cx + 2.34 * cos(a), 3.217, cz + 1.26 * sin(a)],
        0.05,
        ivory,
      );
    }
    for (const side of sides) {
      column(cx + side * 1.463, 5.584, 2.695, 0.257);
      for (let j = 0; j < 3; j++) {
        const dx = 0.443 + j * 0.02,
          reach = 1.11 + j * 0.26;
        const y = 2.85 + j * 0.177;
        const k = v(cx + side * dx, y, 6.198, brass);
        v(cx + side * reach, y + 0.117, 6.066, coral);
        v(cx + side * (reach + 0.25), y + 0.326, 5.991, straw, 1.33);
        v(cx + side * dx, y + 0.164, 6.215, straw);
        if (side > 0) quad(k, k + 1, k + 2, k + 3);
        else quad(k, k + 3, k + 2, k + 1);
      }
    }
    seal(cx, 3.166, 6.231, 0.598);
  }
  function league() {
    at(18, 4);
    block(18, -0.09, 2.26, 10.93, 4.68, 5.22, 0xde8140, 0.33);
    block(18, 0.023, 2.377, 10.87, 0.482, 5.365, cedar);
    block(18, 0.463, 2.408, 10.93, 0.18, 5.35, limestone);
    block(18, 2.434, 2.288, 10.974, 0.31, 5.546, cream);
    block(18, 2.698, 2.294, 10.962, 0.124, 5.594, gold);
    block(18, 4.449, 2.172, 11.09, 0.185, 5.758, cream);
    tiledRoof(18, 4.576, 2.105, 10.98, 5.91, 1.04);
    // Polygonal crown above the drum, visible at the garden turn.
    const crown = [
      [0, 1, cedar],
      [0.192, 1, straw],
      [0.306, 0.93, ink],
      [0.66, 0.92, peacock],
      [0.777, 0.95, straw],
      [0.9, 0.99, gold],
      [1.33, 0.84, jade],
      [1.723, 0.56, peacock],
      [1.89, 0.23, straw],
      [1.99, 0.106, gold],
    ];
    lathe(18, 5.4, 2.255, 2.09, 1.88, crown, 24);
    // Follow the convex drum instead of spanning its buried chord.
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      let last;
      for (const [dy, r] of crown.slice(5)) {
        const point = [18 + 2.09 * r * cos(a), 5.4 + dy, 2.255 + 1.88 * r * sin(a)];
        if (last) rod(last, point, 0.052, straw, 0.043);
        last = point;
      }
    }
    lathe(
      18,
      7.29,
      2.255,
      1,
      1,
      [
        [0, 0.226, brass],
        [0.16, 0.175, gold],
        [0.21, 0.214, straw],
        [0.35, 0.121, gold],
        [0.873, 0.02, straw],
      ],
      10,
    );
    for (let i = -2; i <= 2; i++) windowBay(18 + i * 1.23, 3.061, 4.93, 0.94, 1.24);
    for (const side of sides) {
      const x = 18 + 4.15 * side;
      at(x, 4);
      block(x, -0.03, 2.883, 2.61, 4.78, 4.812, 0xe87935, 0.28);
      for (const d of sides) {
        const u = x + side * d * 1.091;
        block(u, 0.13, 5.233, 0.384, 4.648, 0.298, cream, 0.075);
        block(u, 0.35, 5.384, 0.163, 4.354, 0.074, straw);
        block(u, 0.011, 5.301, 0.464, 0.442, 0.389, brass);
      }
      for (const [y, h, c] of [
        [0, 0.31, cedar],
        [0.264, 0.15, limestone],
        [2.424, 0.18, brass],
        [2.562, 0.21, cream],
        [4.49, 0.189, straw],
        [4.651, 0.22, ivory],
      ])
        block(x, y, 3.061, 2.626, h, 4.71, c, 0.061);
      windowBay(x, 0.649, 5.348, 1.395, 1.622);
      windowBay(x, 3.001, 5.34, 1.289, 1.316);
      block(x, 0.368, 5.425, 1.776, 0.306, 0.384, peacock);
      for (let j = -2; j <= 2; j++) azalea(x + 0.315 * j, 0.6, 5.5, 0.26, 0.186, rose, 4);
      at(x, 4);
      tiledRoof(x, 4.855, 3.193, 2.842, 4.659, 1.084);
      lathe(
        x,
        6.195,
        3.984,
        0.34,
        0.34,
        [
          [0, 1, ink],
          [0.103, 0.97, peacock],
          [0.152, 0.79, straw],
        ],
        8,
      );
      lantern(x, 6.34, 3.984, 1.184);
      const u = 18 + side * 2.584;
      column(u, 5.125, 2.669, 0.218);
      pennant(u, 3.609, 5.477, side);
      lantern(18 + side * 1.883, 0.541, 5.193, 1.22);
      block(18 + side * 1.883, 0, 5.151, 0.541, 0.566, 0.5, peacock);
    }
    at(18, 5);
    block(18, 0, 4.908, 3.304, 2.65, 0.282, cedar);
    block(18, 0.014, 5.024, 2.341, 1.746, 0.179, ink);
    disc(18, 1.57, 5.122, 1.18, 1.04, peacock);
    arch(18, 1.57, 5.214, 1.21, 1.06, 0.865, 0.137, straw);
    for (let j = 1; j <= 9; j++) {
      const a = (j * PI) / 10;
      rod([18, 1.57, 5.158], [18 + 1.078 * cos(a), 1.57 + 0.947 * sin(a), 5.158], 0.026, gold);
    }
    for (const s of sides) {
      const u = 18 + 0.46 * s;
      block(u, 0.05, 5.159, 0.889, 1.637, 0.121, peacock);
      block(u, 0.318, 5.224, 0.644, 1.214, 0.063, 0x57c4b5);
      block(u, 0.83, 5.269, 0.542, 0.631, 0.056, 0xffdf82);
      block(u, 0.089, 5.269, 0.556, 0.202, 0.053, ink);
      block(18 + s * 0.096, 0.678, 5.311, 0.064, 0.49, 0.116, gold);
      block(18 + s * 0.995, 0, 5.146, 0.179, 1.72, 0.178, cream);
    }
    block(18, 1.628, 5.207, 2.14, 0.13, 0.237, straw);
    rotunda();
    stair(18, 5.846, 2.38, 0.846, 4);
  }
  league();

  // Split limestone. Each spur has a long face along the bedding and a
  // shorter return across it. Keep the cuts independent of garden planting.
  function shoulderRock(x, z, rx, rz, top, lean, tilt, phase, green) {
    at(x, z);
    const edge = [];
    for (let i = 0; i < 28; i++) {
      const a = (tau * i) / 28;
      const r = 1 + 0.086 * sin(3 * a + phase) + 0.045 * cos(5 * a - phase);
      edge.push([r * cos(a), r * sin(a), 0.061 * sin(2 * a + phase), 0.98 + 0.037 * cos(3 * a + phase)]);
    }
    ledge(x, top - 2.85, z, rx, rz, 2.85, lean, tilt, phase, green, dry, edge, true);
  }

  // A high, split western crown and a long descending eastern spur.
  // Leave a notch directly above the keystone.
  for (const profile of [
    [14.34, 36.95, 1.87, 1.67, 5.72, -0.21, -0.23, 0.5, true],
    [15.86, 37.55, 1.21, 1.53, 4.99, 0.14, -0.27, 2, false],
    [13.43, 38.74, 1.51, 1.29, 4.31, -0.18, 0.19, 4, true],
    [15.03, 39.34, 1.46, 1.27, 3.81, 0.25, -0.25, 1, true],
    [13.84, 41.04, 1.54, 1.21, 3.26, -0.16, 0.16, 3, false],
    [15.36, 41.18, 1.04, 1.13, 2.6, 0.15, -0.18, 4, true],
    [16.08, 40.15, 0.89, 0.97, 3.22, 0.06, -0.22, 5, true],
    [17.42, 37.36, 1.73, 1.19, 4.02, -0.15, -0.26, 3, true],
    [20.41, 37.86, 1.32, 1.48, 4.13, -0.19, 0.23, 4, false],
    [22.08, 38.39, 2.02, 1.51, 4.66, 0.19, 0.15, 2, true],
    [23.74, 39.22, 1.37, 1.21, 4.06, 0.19, -0.25, 5, false],
    [20.68, 39.58, 1.51, 1.48, 3.54, -0.16, 0.16, 1, true],
    [22.51, 40.45, 1.69, 1.28, 3.61, 0.16, -0.25, 3, true],
    [21.18, 41.25, 1.35, 1.1, 2.77, -0.19, 0.16, 4, false],
    [15.24, 24.73, 1.62, 1.31, 4.16, -0.13, -0.23, 5, true],
    [16.48, 25.94, 0.98, 0.87, 3.47, 0.16, -0.22, 1, false],
    [19.38, 24.85, 0.88, 0.99, 3.67, 0.15, 0.15, 3, true],
  ])
    shoulderRock(...profile);

  // One drift of open flowers, repeated in smaller arcs on the clipped
  // hedges. Explicit offsets keep the shared planting sequence untouched.
  function drift(x, y, z, s, palette) {
    for (const [i, [u, w]] of [
      [0, 0],
      [-0.24, 0.08],
      [0.22, -0.09],
      [0.36, 0.09],
      [-0.46, -0.04],
    ].entries()) {
      const a = x + s * u,
        b = z + s * w,
        h = y + s * (0.18 - 0.24 * abs(u));
      for (let j = 0; j < 4; j++)
        sprig(a, h - 0.16 * s, b, i + j * 1.57, 0.22 * s, s * (j % 2 ? 0.23 : 0.14), j % 2 ? leaf : fern);
      bloom(a, h, b, s * (i ? 0.132 : 0.16), palette[(i + 1) % 4], i, 0.45);
    }
  }
  for (const [x, y, z, s, palette] of [
    [14.12, 5.68, 37.23, 0.72, rose],
    [14.55, 5.66, 37.08, 0.47, apricot],
    [21.62, 4.64, 38.76, 0.81, apricot],
    [15.53, 4.03, 24.95, 0.66, rose],
  ]) {
    at(x, z);
    drift(x, y, z, s, palette);
  }

  // Twin laurel branches grow out of the lower sun towards the doors.
  // Keep their tips inside the staggered flags and clear of both discs.
  for (const side of sides) {
    const stem = (t) => 18 + side * (0.59 + 0.21 * sin(t * 0.78));
    for (let j = 0; j < 5; j++) {
      const x = stem(j),
        z = 11.5 - j * 0.58;
      at(x, z, true);
      if (j < 4) {
        const k = v(x - 0.031, 0.043, z, brass);
        v(x + 0.031, 0.043, z, gold);
        v(stem(j + 1) + 0.031, 0.043, z - 0.58, straw);
        v(stem(j + 1) - 0.031, 0.043, z - 0.58, brass);
        quad(k, k + 1, k + 2, k + 3);
      }
      for (const d of sides) {
        const dx = side * d * 0.29,
          dz = -0.45;
        const k = v(x, 0.045, z, ink);
        v(x + dx * 0.19, 0.048, z + dz * 0.71, peacock);
        v(x + dx, 0.047, z + dz, j === 4 ? straw : jade);
        v(x + dx * 0.84, 0.048, z + dz * 0.36, ink);
        v(x + dx * 0.51, 0.055, z + dz * 0.5, d > 0 ? gold : cream);
        if (dx > 0) lid(k, 4, k + 4);
        else for (let i = 0; i < 4; i++) tri(k + 4, k + i, k + ((i + 1) % 4));
      }
    }
    for (let j = 0; j < 5; j++) {
      const x = 18 + side * (j % 2 ? 4 : 3),
        z = 10 - j;
      at(x, z);
      drift(x + 0.04, 0.81, z + 0.08, 0.65, j % 2 ? apricot : rose);
    }
  }

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, i, ground, slopes } of patches.values()) {
    if (!i.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    if (slopes) {
      const normal = g.attributes.normal,
        slope = new T.Vector3(),
        n = new T.Vector3();
      for (const [index, x, y, z, t] of slopes) {
        n.fromBufferAttribute(normal, index)
          .lerp(slope.set(x, y, z).normalize(), t)
          .normalize();
        normal.setXYZ(index, n.x, n.y, n.z);
      }
    }
    const mesh = new T.Mesh(g, material);
    if (ground) mesh.userData.fieldMaterial = 1;
    root.add(mesh);
  }
}
