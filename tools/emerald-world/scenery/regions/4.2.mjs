// Lavaridge • the spring house under the Gym
export const name = "Lavaridge Town Gym · B1F";
export const indoor = true;
// Jace, Keegan, Jeff (MAN_5) and Eli (HIKER). The cartridge owns the ambushes.
export const actors = { 1: 8, 2: 8, 3: 8, 4: 2 };

export default function springHouse({ T, root, map, random }) {
  const { sin, cos, PI, abs, hypot, floor, round, min, max, exp } = Math;
  const tau = PI * 2,
    sides = [-1, 1],
    { width, height, tile, solid } = map;
  const range = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const smooth = T.MathUtils.smoothstep;
  const ink = 0x241e36,
    plum = 0x48293c,
    bark = 0x723332,
    cedar = 0xad4e2d;
  const cider = 0xdf7c38,
    gold = 0xffb839,
    flax = 0xffdd88,
    cream = 0xfff3ca;
  const lacquer = 0xb72229,
    cinnabar = 0xfa4526,
    petrol = 0x103948,
    teal = 0x14676d;
  const jade = 0x24b6ae,
    mint = 0x82e9d7,
    foam = 0xe1fff0;
  const slate = [0x644758, 0x775258, 0x8d635e, 0x725360, 0x564257, 0x655266];
  const russet = [0xb16146, 0xca7953, 0xb86d51, 0x995348, 0xe49160];
  const palette = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), t);
  const tint = (c, t) => color(c).clone().multiplyScalar(t);
  const lit = tint(0xffb441, 2.17),
    pearl = tint(cream, 1.65);

  // Indexed sections share normals across the rolled edges. Finish in local
  // groups so the packer's five-tile chunks can cull the side gardens.
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  let positions = [],
    colors = [],
    indices = [];
  function pt(x, y, z, pigment, light = 1) {
    const c = color(pigment);
    colors.push(c.r * light, c.g * light, c.b * light);
    return positions.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    indices.push(a, b, c, a, c, d);
  }
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, center) {
    for (let i = 0; i < n; i++) indices.push(a + i, center, a + ((i + 1) % n));
  }
  function finish(label, ground = false) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    if (ground) mesh.userData.fieldMaterial = 6; // Field contact shadows and fine pigment
    root.add(mesh);
    positions = [];
    colors = [];
    indices = [];
  }

  // Horizontal sections, outside to inside. Open profiles can turn back
  // down to form the glazed throats of the springs.
  function lathe(x, y, z, profile, n = 12, closed = true, phase = 0) {
    let a;
    for (const [r, h, c] of profile) {
      const b = positions.length / 3;
      for (let i = 0; i < n; i++) {
        const t = (tau * i) / n + phase;
        pt(x + r * cos(t), y + h, z + r * sin(t), c);
      }
      if (a !== undefined) join(a, b, n);
      a = b;
    }
    const [, h, c] = profile.at(-1);
    if (closed) cap(a, n, pt(x, y + h, z, c));
  }
  function block(x, y, z, w, h, d, c, bevel = 0.035, corner = bevel) {
    const r = min(corner, w * 0.43, d * 0.43),
      b = min(bevel, w * 0.19, h * 0.39, d * 0.19);
    let a;
    for (const [dy, inset, gain] of [
      [0, 0, 0.53],
      [h - b, 0, 0.92],
      [h, b, 1.14],
    ]) {
      const u = w / 2 - inset,
        v = d / 2 - inset,
        s = max(0.001, r - inset * 0.56);
      const next = positions.length / 3;
      for (const [dx, dz] of [
        [u, v - s],
        [u - s, v],
        [s - u, v],
        [-u, v - s],
        [-u, s - v],
        [s - u, -v],
        [u - s, -v],
        [u, s - v],
      ])
        pt(x + dx, y + dy, z + dz, c, gain);
      if (a !== undefined) join(a, next, 8);
      a = next;
    }
    cap(a, 8, pt(x, y + h, z, c));
  }
  function stone(x, y, z, w, h, d, c, n = 8, wear = 0.12, wetSide = 0) {
    const phase = random() * tau,
      lean = range(-0.24, 0.24),
      pitch = range(-0.15, 0.15);
    const radii = list(n, () => range(1 - wear, 1 + wear));
    let a;
    const small = min(w, h, d) < 0.24;
    const rings = small
      ? [
          [0.86, 0, 0.42],
          [1, 0.54, 0.86],
          [0.64, 0.91, 1.18],
        ]
      : [
          [0.86, 0, 0.42],
          [1, 0.4, 0.78],
          [0.78, 0.82, 1.02],
          [0.48, 0.96, 1.22],
        ];
    for (const [r, top, k] of rings) {
      const start = positions.length / 3;
      for (let i = 0; i < n; i++) {
        const t = (tau * i) / n + phase,
          u = r * radii[i] * cos(t),
          v = r * radii[i] * sin(t);
        // A pale tide line tracks the wet face of the channel stones.
        const crust = wetSide * u * (0.49 + 0.29 * sin(z * 3 + x) + 0.17 * cos(z * 7));
        const pigment = crust > 0 ? mix(c, 0xffdfa7, crust * (top > 0.8 ? 0.72 : 0.39)) : c;
        pt(
          x + w * (u + top * lean * 0.41),
          y + h * (top + (lean * u + pitch * v) * top),
          z + d * v,
          pigment,
          k * (1 + 0.08 * sin(3 * t + top)),
        );
      }
      if (a !== undefined) join(a, start, n);
      a = start;
    }
    cap(a, n, pt(x + lean * w * 0.41, y + h, z, c, 1.15));
  }
  function bead(x, y, z, w, h, d, c, n = 6) {
    const bottom = pt(x, y - h, z, c, 0.55);
    for (let i = 0; i < n; i++) {
      const t = (tau * i) / n;
      pt(x + w * cos(t), y, z + d * sin(t), c);
    }
    const top = pt(x, y + h, z, c, 1.22);
    cap(bottom + 1, n, top);
    for (let i = 0; i < n; i++) indices.push(bottom, bottom + 1 + i, bottom + 1 + ((i + 1) % n));
  }
  // A curved brushstroke on the surface, or upright in a hanging panel.
  function stroke(n, sample, upright = false) {
    let previous,
      last = sample(0);
    for (let i = 0; i <= n; i++) {
      const next = sample(min(1, (i + 1) / n));
      const [x, y, z, r, c] = last;
      const dx = next[0] - (previous ?? last)[0];
      const dv = next[upright ? 1 : 2] - (previous ?? last)[upright ? 1 : 2];
      const k = max(0.0015, r) / hypot(dx, dv);
      for (const s of sides)
        pt(x - s * dv * k, y + (upright ? s * dx * k : 0), z + (upright ? 0 : s * dx * k), c);
      const a = positions.length / 3 - 2;
      if (i) {
        if (upright) quad(a - 2, a, a + 1, a - 1);
        else quad(a - 2, a - 1, a + 1, a);
      }
      previous = last;
      last = next;
    }
  }
  function ripple(x, y, z, r, phase, arc, w, c, squash = 1) {
    stroke(max(5, Math.ceil(arc * 5)), (t) => {
      const a = phase + t * arc;
      return [x + r * cos(a), y, z + r * sin(a) * squash, w * (0.09 + 0.91 * sin(PI * t)), c];
    });
  }

  const open = (x, z) => x >= 0 && z >= 0 && x < width && z < height && !solid(x, z);
  const jump = (x, z) => tile(x, z) === 0x225 || tile(x, z) === 0x226;
  // Nine records are plain landing squares. Only the five B1F spring
  // metatiles have mouths, including the four occupied by buried trainers.
  const vents = map.warps.filter(({ x, z }) => tile(x, z) >= 0x238 && tile(x, z) <= 0x23c);
  const edge = height - 0.5,
    east = width - 0.5;
  const distToVent = (x, z) => {
    let d = Infinity;
    for (const v of vents) d = min(d, (x - v.x) ** 2 + (z - v.z) ** 2);
    return Math.sqrt(d);
  };

  // Honey-coloured tuff. The shadow of the coping, mineral staining near
  // the springs and the warm/cool patches run across the stone joints.
  function pavement(x, z, c) {
    const u = round(x),
      v = round(z);
    let distance = min(x + 0.5, east - x, z - 1.5, edge - z);
    for (let j = v - 1; j <= v + 1; j++)
      for (let i = u - 1; i <= u + 1; i++) {
        if (!open(i, j)) distance = min(distance, hypot(max(0, abs(i - x) - 0.5), max(0, abs(j - z) - 0.5)));
      }
    const hot = exp(-max(0, distToVent(x, z) - 0.44) * 5);
    const wave = 0.48 + 0.23 * sin(x * 1.7 + z * 0.6) + 0.16 * cos(z * 3.3 - x) + 0.1 * sin(x * 6 + z * 5);
    const stain = mix(c, 0xffd893, 0.48 * wave);
    stain.lerp(color(0xc26a49), 0.43 * hot);
    stain.lerp(color(0x723e46), 0.67 * exp(-max(0, distance) * 4));
    return stain.multiplyScalar(0.94 + 0.12 * wave + 0.04 * sin(17 * x + 13 * z));
  }
  function flagstones() {
    const polygon = [
      [-0.5, 1.5],
      [east, 1.5],
      [east, edge],
      [-0.5, edge],
    ];
    // Triangulate the mortar at pack precision. Long thin diagonals between
    // holes can otherwise change winding when their ends are quantized.
    const lip = (v) => round(0.435 * v * 768) / 768;
    const holes = vents.map(({ x, z }) =>
      list(32, (i) => [x + lip(cos((i * tau) / 32)), z + lip(sin((i * tau) / 32))]),
    );
    const loop = (points) => points.map(([x, z]) => new T.Vector2(x, z));
    const mortar = T.ShapeUtils.triangulateShape(loop(polygon), holes.map(loop));
    for (const [x, z] of [polygon, ...holes].flat()) pt(x, -0.023, z, 0x935644);
    for (const [a, b, c] of mortar) indices.push(a, c, b);
    // Fit hand-dressed polygonal stones with a ring of smaller voussoirs
    // around each shaft. Clip bisectors before softening the corners.
    const sites = vents.map(({ x, z }) => [x, z]);
    for (const { x, z } of vents) {
      const phase = random() * tau;
      for (let i = 0; i < 8; i++) {
        const a = phase + (tau * i) / 8;
        sites.push([x + 0.936 * cos(a), z + 0.936 * sin(a)]);
      }
    }
    for (let j = 0; j < 26; j++)
      for (let i = 0; i < 16; i++) {
        const x = i * 1.1 - 0.22 + (j % 2) * 0.51 + range(-0.26, 0.26),
          z = 1.75 + j * 0.66 + range(-0.18, 0.18);
        if (distToVent(x, z) > 1.16) sites.push([x, z]);
      }
    for (const [x, z] of sites.slice(vents.length)) {
      let shape = polygon;
      for (const [u, v] of sites) {
        const dx = u - x,
          dz = v - z,
          k = dx * dx + dz * dz;
        if (k > 8 || !k || !shape.length) continue;
        const clipped = [];
        let a = shape.at(-1),
          f = (a[0] - x) * dx + (a[1] - z) * dz - k * 0.5;
        for (const b of shape) {
          const g = (b[0] - x) * dx + (b[1] - z) * dz - k * 0.5;
          if (f > 0 !== g > 0) {
            const t = f / (f - g);
            clipped.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
          }
          if (g <= 0) clipped.push(b);
          f = g;
          a = b;
        }
        shape = clipped;
      }
      shape = shape.filter(([u, v], i) => {
        const [a, b] = shape[(i + 1) % shape.length];
        return hypot(u - a, v - b) > 0.026;
      });
      if (shape.length < 3 || !shape.some(([u, v]) => open(round(u), round(v)))) continue;
      const X = shape.reduce((s, a) => s + a[0], 0) / shape.length;
      const Z = shape.reduce((s, a) => s + a[1], 0) / shape.length;
      const c = pick([0xe49860, 0xe9a366, 0xe7a56d, 0xda8d5f, 0xf1b874, 0xd88955]);
      const rim = [];
      for (let i = 0; i < shape.length; i++) {
        const [u, v] = shape[i];
        for (const s of sides) {
          const [a, b] = shape[(i + s + shape.length) % shape.length];
          const t = min(0.24, 0.054 / hypot(a - u, b - v));
          const px = u + t * (a - u) - X,
            pz = v + t * (b - v) - Z;
          rim.push([px, pz, pavement(X + px, Z + pz, c)]);
        }
      }
      const base = positions.length / 3,
        y = range(0.001, 0.006);
      for (const [size, h, k] of [
        [0.996, -0.024, 0.51],
        [0.976, -0.007, 0.88],
        [0.93, y, 1.06],
      ]) {
        for (const [u, v, t] of rim) pt(X + u * size, h, Z + v * size, t, k);
      }
      const n = rim.length;
      join(base, base + n, n);
      join(base + n, base + 2 * n, n);
      cap(base + 2 * n, n, pt(X, y + 0.001, Z, pavement(X, Z, c)));
    }
    for (let i = 0; i < 930; i++) {
      const x = range(-0.45, east - 0.05),
        z = range(1.5, edge);
      if (!open(round(x), round(z)) || distToVent(x, z) < 0.56) continue;
      const c = pavement(x, z, pick([0xffce87, 0xc87b56, 0xefaa60]));
      const r = range(0.015, 0.058);
      bead(x, 0.004, z, r, 0.007, r * 0.56, c, 5);
      if (i % 3 === 0) bead(x + 0.066, 0.004, z + 0.034, 0.021, 0.007, 0.014, c, 5);
    }
    finish("Worn tuff • spring court", true);
  }

  // The field pack is opaque. Use fine tapering curls and broken edges
  // for vapour, keeping the middle of each event clear at character height.
  function steam(x, y, z, h, lean = 0.14) {
    const phase = range(-0.8, 0.8);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      stroke(
        16,
        (t) => {
          const a = t * 6.8 + phase + s * 0.48;
          const f = i ? 0.74 : 1;
          return [
            x + h * (lean * t + 0.085 * sin(a) + s * 0.103),
            y + h * f * t,
            z - h * 0.13 * t,
            h * (0.003 + 0.043 * sin(PI * t) ** 1.4),
            mix(0x93cfc4, cream, 0.24 + 0.68 * sin(t * PI)),
          ];
        },
        true,
      );
    }
    bead(x + h * (lean + 0.05), y + h * 1.05, z - h * 0.15, 0.026 * h, 0.042 * h, 0.027 * h, foam);
  }

  function spring(x, z) {
    lathe(
      x,
      0,
      z,
      [
        [0.465, -0.09, ink],
        [0.484, -0.002, bark],
        [0.463, 0.026, cider],
        [0.443, 0.044, flax],
        [0.432, 0.048, lacquer],
        [0.379, 0.055, cinnabar],
        [0.365, 0.052, gold],
        [0.347, 0.035, cedar],
        [0.334, 0.006, plum],
        [0.306, -0.098, ink],
        [0.298, -0.125, petrol],
        [0.253, -0.119, teal],
        [0.221, -0.116, jade],
        [0.163, -0.112, 0x125264],
        [0.09, -0.117, petrol],
      ],
      32,
    );
    const phase = random() * tau;
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      if (i % 2) {
        const k = positions.length / 3;
        for (const [r, t] of [
          [0.43, -0.1],
          [0.373, 0],
          [0.43, 0.1],
        ])
          pt(x + r * cos(a + t), 0.058, z + r * sin(a + t), flax);
        indices.push(k, k + 1, k + 2);
      } else {
        const u = x + 0.413 * cos(a),
          v = z + 0.413 * sin(a);
        block(u, 0.033, v, i % 4 ? 0.072 : 0.134, 0.036, i % 4 ? 0.134 : 0.072, gold, 0.009);
        bead(u, 0.07, v, 0.023, 0.012, 0.023, bark);
      }
    }
    for (let i = 0; i < 3; i++) {
      ripple(
        x,
        -0.104 + i * 0.003,
        z,
        0.122 + 0.058 * i,
        phase + i * 2.31,
        2.86,
        0.017,
        i === 1 ? foam : mint,
      );
    }
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4 + phase,
        r = range(0.018, 0.041);
      bead(x + 0.205 * cos(a), range(-0.076, 0.046), z + 0.205 * sin(a), r, r * 1.22, r, i % 3 ? foam : mint);
    }
    steam(x, 0.013, z - 0.16, range(0.37, 0.49));
    finish("Glazed spring • " + x + ", " + z);
  }
  flagstones();
  for (const { x, z } of vents) spring(x, z);

  // Paint the depth bands, reflected light and caustic flecks into a
  // gently uneven water surface. Shoreward rows roll under the rocks.
  function water(x, y, z, w, d, light = 1) {
    const nx = max(4, Math.ceil(w * 5)),
      nz = max(4, Math.ceil(d * 6));
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const u = x + (i / nx - 0.5) * w,
          v = z + (j / nz - 0.5) * d;
        const rim = min(i / nx, 1 - i / nx, j / nz, 1 - j / nz);
        const pool = 0.5 + 0.19 * sin(u * 2 + v * 3) + 0.14 * cos(u * 5 - v * 7) + 0.09 * sin(3 * u + v * 11);
        const c = mix(teal, jade, pool).lerp(color(mint), 0.28 * pool + random() * 0.12);
        c.lerp(color(petrol), 0.82 * (1 - smooth(rim, 0, 0.22)));
        const k = pt(u, y + 0.014 * (pool - 0.5) + range(-0.004, 0.004), v, c, light);
        if (i && j) quad(k - nx - 2, k - 1, k, k - nx - 1);
      }
    for (let i = 0; i < w * d * 3; i++) {
      const u = x + range(-0.42, 0.42) * w,
        v = z + range(-0.42, 0.42) * d;
      const r = min(w * 0.1, range(0.055, 0.23));
      const c = pick([0x72cfbd, mint, foam, 0x4cd4c1]);
      stroke(5, (t) => [
        u + (t - 0.5) * r * 2,
        y + 0.014,
        v + 0.012 * sin(5 * t + i),
        0.002 + 0.013 * sin(t * PI),
        c,
      ]);
    }
  }
  function froth(x, y, z, r) {
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4,
        d = random() * 0.65 * r,
        s = range(0.06, 0.21) * r;
      bead(x + d * cos(a), y + random() * 0.18 * r, z + 0.72 * d * sin(a), s, s, s, pick([mint, foam, foam]));
    }
    ripple(x, y + 0.024, z, r * 0.8, 0.3, 2.7, 0.022, foam, 0.61);
    ripple(x, y + 0.022, z, r * 1.16, 1.17, 1.74, 0.013, mint, 0.6);
  }
  // A bent sheet with fine parallel streams and two curling edges.
  function fall(x, y, z, level, w, reach) {
    const n = max(8, round(w * 14));
    for (let i = 0; i <= n; i++) {
      const u = i / n - 0.5,
        c = i % 5 === 1 || !i || i === n ? foam : mix(jade, mint, random());
      for (let j = 0; j <= 6; j++) {
        const t = j / 6;
        const a = pt(
          x + w * u * (1 + 0.21 * t * t),
          y - (y - level + 0.015) * t * t,
          z + reach * t + 0.016 * sin(i + t),
          mix(c, foam, t ** 5),
        );
        if (i && j) quad(a - 8, a - 7, a, a - 1);
      }
    }
  }
  // These are south-only hops (MB_JUMP_SOUTH), even though solid() is
  // true. Keep the entire launch width low and carry the water south.
  function spillway(left, z, n) {
    const x = left + (n - 1) / 2;
    block(x, -0.045, z, n, 0.072, 1, petrol, 0.024);
    water(x, 0.041, z + 0.12, n, 0.69);
    block(x, -0.02, z - 0.29, n + 0.014, 0.155, 0.41, bark, 0.023);
    block(x, 0.095, z - 0.14, n, 0.054, 0.084, gold, 0.012);
    for (let j = 0; j < n; j++) {
      const u = left + j;
      block(u, 0.083, z - 0.306, 0.99, 0.084, 0.307, 0xb76d46, 0.031);
      fall(u, 0.143, z - 0.155, 0.03, 0.82, 0.26);
      froth(u + 0.11, 0.043, z + 0.112, 0.134);
      // Inlaid pairs of downstream chevrons, flush with the lip.
      for (const s of sides) {
        stroke(2, (t) => [u + s * t * 0.139, 0.176, z - 0.229 - t * 0.111, 0.046, bark]);
        stroke(2, (t) => [u + s * t * 0.139, 0.181, z - 0.229 - t * 0.111, 0.024, pearl]);
      }
      for (let k = 0; k < 3; k++) {
        stone(u + (k - 1) * 0.329, -0.06, z + 0.426, 0.196, range(0.122, 0.166), 0.073, pick(slate), 6);
      }
    }
    finish("South spillway • " + left + ", " + z);
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!jump(x, z)) continue;
      let n = 1;
      while (x + n < width && jump(x + n, z)) n++;
      spillway(x, z, n);
      x += n - 1;
    }

  // Fold each frond along its midrib, arch it over the wet rocks, then
  // pick up yellow light on the tips. Occasional banks of fire azalea.
  function bush(x, y, z, size, flowers = false) {
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4,
        u = cos(a),
        v = sin(a);
      const r = size * range(0.46, 1),
        h = size * range(0.53, 1.08) * (1.52 - r / size);
      const c = pick([0x369257, 0x66a637, 0x9bc341, 0x28795b, 0x7ab439]);
      const base = pt(x, y, z, 0x154a45);
      for (const t of [0.42, 0.76]) {
        const w = size * (t < 0.5 ? 0.155 : 0.113);
        for (const s of [-1, 0, 1]) {
          pt(
            x + u * r * t - v * w * s,
            y + h * (1.61 * t - 0.68 * t * t) + (s === 0 ? 0.064 : -0.04) * size,
            z + v * r * t + u * w * s,
            s === 0 ? mix(c, 0xe0eb56, 0.22) : c,
            0.55 + t * 0.61,
          );
        }
      }
      const tip = pt(x + u * r, y + h * 0.78, z + v * r, mix(c, 0xf2e24c, 0.43));
      for (let j = base + 1; j <= base + 2; j++) {
        indices.push(base, j + 1, j, j + 3, j + 4, tip);
        quad(j, j + 1, j + 4, j + 3);
      }
    }
    if (!flowers) return;
    for (let i = 0; i < (size < 0.36 ? 2 : 4); i++) {
      const u = x + 0.38 * size * cos(i * 2.4),
        v = z + 0.38 * size * sin(i * 2.4),
        h = y + range(0.61, 0.91) * size;
      const r = 0.116 * size;
      for (let j = 0; j < 5; j++) {
        const a = (tau * j) / 5;
        const p = pt(u, h, v, 0xffb248);
        const c = i % 2 ? 0xff5b35 : 0xf4363a;
        for (const t of [-0.66, 0, 0.66]) {
          const l = t === 0 ? 2.26 : 1.25;
          pt(
            u + r * l * cos(a + t),
            h + r * (t === 0 ? 0.96 : 0.39),
            v + r * l * sin(a + t),
            c,
            t === 0 ? 1.24 : 0.86,
          );
        }
        indices.push(p, p + 2, p + 1, p, p + 3, p + 2);
      }
      bead(u, h + 0.63 * r, v, r, r * 0.71, r, flax, 5);
    }
  }

  function crag(x, y, z, r, h, d, moss = true) {
    stone(x, y, z, r, h, d, pick(slate), 8, 0.135);
    if (!moss) return;
    for (let j = 0; j < 3; j++) {
      const a = j * 2.35,
        k = range(0.25, 0.53);
      stone(
        x + 0.39 * r * cos(a),
        y + 0.79 * h,
        z + 0.39 * d * sin(a),
        r * k,
        0.26 * h,
        d * k,
        pick([0x76963b, 0x4e8042, 0x87aa3a]),
        6,
        0.22,
      );
    }
  }
  // Stone garden lights with a four-sided firebox under a swept cap.
  function lantern(x, y, z, s) {
    const ring = (profile, n = 8) =>
      lathe(
        x,
        y,
        z,
        profile.map(([r, h, c]) => [r * s, h * s, c]),
        n,
        true,
        PI / n,
      );
    ring([
      [0.24, 0, ink],
      [0.251, 0.062, plum],
      [0.179, 0.121, 0x987567],
      [0.124, 0.14, 0x82585b],
      [0.09, 0.289, 0x87575a],
      [0.223, 0.322, 0x533646],
      [0.228, 0.379, 0xbf7960],
      [0.16, 0.4, gold],
    ]);
    block(x, y + s * 0.389, z, s * 0.277, s * 0.316, s * 0.277, lit, 0.013);
    for (const i of sides)
      for (const j of sides) {
        block(
          x + i * s * 0.143,
          y + s * 0.37,
          z + j * s * 0.143,
          0.041 * s,
          0.36 * s,
          0.041 * s,
          bark,
          0.007,
        );
      }
    ring(
      [
        [0.242, 0.68, cedar],
        [0.37, 0.721, ink],
        [0.365, 0.76, 0x684559],
        [0.263, 0.801, 0x9a7164],
        [0.119, 0.918, 0x9a7164],
        [0.082, 0.956, gold],
      ],
      4,
    );
    ring([
      [0.063, 0.949, bark],
      [0.088, 1, cider],
      [0.06, 1.06, gold],
      [0.014, 1.108, flax],
    ]);
    bead(x, y + s * 0.55, z + s * 0.14, 0.041 * s, 0.069 * s, 0.012, pearl);
  }

  // Spring water travels in the boulder-lined tops of the partitions.
  // End the parapets a half tile before each real crossing.
  const lights = [
    [4, 7.3],
    [4, 14.62],
    [7, 10],
    [9, 6.87],
    [9, 13.5],
    [9, 17.61],
    [13, 9.5],
    [13, 15.4],
  ];
  function washStand(x, z) {
    for (const s of [-1, 0, 1]) block(x, 0.565, z + s * 0.164, 0.844, 0.103, 0.151, cedar, 0.019);
    for (const s of sides) block(x + s * 0.341, 0.656, z, 0.046, 0.032, 0.49, gold, 0.009);
    // Bound cedar pail, brass hoops, blue waterline and a long-handled dipper.
    lathe(
      x - 0.059,
      0.662,
      z,
      [
        [0.151, 0, bark],
        [0.18, 0.052, cider],
        [0.191, 0.073, ink],
        [0.19, 0.096, bark],
        [0.196, 0.124, cider],
        [0.201, 0.143, gold],
        [0.204, 0.163, petrol],
        [0.215, 0.232, teal],
        [0.221, 0.249, gold],
        [0.22, 0.274, ink],
        [0.226, 0.319, flax],
        [0.183, 0.318, flax],
        [0.165, 0.22, cedar],
        [0.158, 0.206, teal],
        [0.098, 0.207, mint],
      ],
      12,
    );
    // Folded indigo cloth over the right slat, with a woven flax selvage.
    block(x + 0.232, 0.664, z - 0.089, 0.171, 0.042, 0.269, petrol, 0.011);
    block(x + 0.232, 0.701, z - 0.072, 0.166, 0.036, 0.226, teal, 0.011);
    for (const v of [-0.045, -0.009]) block(x + 0.232, 0.733, z + v, 0.148, 0.009, 0.013, flax, 0.002);
    block(x + 0.089, 0.981, z - 0.02, 0.543, 0.037, 0.043, flax, 0.012);
    lathe(
      x - 0.103,
      0.951,
      z - 0.02,
      [
        [0.077, 0, cedar],
        [0.086, 0.083, flax],
        [0.062, 0.079, cream],
        [0.051, 0.031, bark],
      ],
      8,
    );
    bush(x + 0.272, 0.516, z + 0.221, 0.228);
  }
  // Scalloped travertine steps grow out from one bank. Each successive
  // shelf is tucked into its lower neighbour, leaving the far side open.
  function terrace(x, z, side, size) {
    for (const [dx, dz, w, d, h] of [
      [0.065, 0, 0.286, 0.568, 0.085],
      [0.157, -0.058, 0.254, 0.387, 0.138],
      [0.224, -0.173, 0.175, 0.251, 0.192],
    ]) {
      let last;
      for (const [scale, rise, c] of [
        [0.86, -0.041, 0x916153],
        [1, h - 0.035, 0xd69763],
        [0.99, h, 0xffdc94],
        [0.897, h + 0.006, cream],
        [0.804, h - 0.014, 0x83dad0],
        [0.51, h - 0.016, 0x359692],
      ]) {
        const start = positions.length / 3;
        for (let i = 0; i < 18; i++) {
          const a = (tau * i) / 18;
          const r = scale * (1 + 0.114 * sin(4 * a + z) + 0.067 * cos(7 * a + x));
          pt(
            x + side * dx + w * r * cos(a),
            0.427 + rise,
            z + size * (dz + d * r * sin(a)),
            c,
            0.93 + 0.1 * sin(3 * a + z),
          );
        }
        if (last !== undefined) join(last, start, 18);
        last = start;
      }
      cap(last, 18, pt(x + side * dx, 0.427 + h - 0.016, z + size * dz, teal));
    }
  }
  function aqueduct(x, first, last) {
    const d = last - first + 1,
      z = (first + last) * 0.5;
    block(x, -0.18, z, 0.97, 0.491, d, plum, 0.057, 0.17);
    block(x, 0.12, z, 0.992, 0.115, d - 0.026, cedar, 0.022, 0.138);
    block(x, 0.235, z, 0.977, 0.031, d - 0.055, cider, 0.009, 0.137);
    block(x, 0.276, z, 0.94, 0.136, d - 0.064, petrol, 0.041, 0.11);
    water(x, 0.427, z, 0.69, d - 0.22);
    for (const s of sides) {
      let t = first - 0.48;
      while (t < last + 0.43) {
        const span = min(last + 0.5 - t, range(0.41, 0.82));
        // Leave the end stones unchanged where they lap over the crossings.
        const interior = t >= first && t + span <= last;
        stone(
          x + s * 0.354,
          0.259,
          t + span / 2,
          0.144,
          range(0.285, 0.397),
          span * 0.59,
          pick(russet),
          8,
          0.07,
          interior ? -s : 0,
        );
        t += span;
      }
    }
    for (const end of [first - 0.284, last + 0.248]) {
      crag(x, 0.212, end, 0.442, 0.495, 0.244);
      bush(x + 0.093, 0.605, end, 0.297);
    }
    for (let t = first + 1.1; t < last; t += range(2.4, 3.4)) {
      if (lights.some(([u, v]) => u === x && abs(t - v) < 1.08)) continue;
      if (random() < 0.51) {
        washStand(x, t);
      } else {
        crag(x, 0.401, t, 0.401, 0.289, 0.47);
        bush(x, 0.629, t, 0.43, true);
      }
    }
    for (let t = first + 0.7; t < last; t += range(1.3, 2.3)) {
      const s = pick(sides);
      bush(x + s * 0.298, 0.546, t, range(0.184, 0.26), random() < 0.3);
      ripple(x, 0.449, t - 0.17, 0.142, 0.17, 3.5, 0.012, mint, 0.72);
      if (random() < 0.36) steam(x, 0.441, t - 0.31, 0.51, -0.16);
    }
    for (const [u, v] of lights)
      if (u === x) {
        stone(x, 0.35, v, 0.39, 0.302, 0.403, plum);
        lantern(x, 0.626, v, 0.78);
        bush(x - 0.208, 0.546, v + 0.218, 0.212);
      }
    for (const [bank, v, s, size] of [
      [4, 10.58, 1, 1],
      [7, 14.39, -1, 0.69],
      [9, 8.48, -1, 0.81],
      [13, 11.46, 1, 1.14],
    ]) {
      if (x === bank) terrace(x, v, s, size);
    }
    finish("Mineral channel • " + x);
  }
  for (let x = 0; x < width; x++) {
    if (tile(x, 6) !== 0x231) continue;
    let last = 6;
    while (last + 1 < height && solid(x, last + 1)) last++;
    aqueduct(x, 6, last);
  }

  function bamboo(x, y, z, h, r, lean, leaves = true) {
    const n = max(2, round(h / 0.48));
    const k = positions.length;
    const stalk = [[r, 0, 0x335544]];
    for (let i = 1; i <= n; i++) {
      const t = (i * h) / n;
      stalk.push(
        [r, t - 0.071, 0x83a439],
        [r * 1.13, t - 0.045, 0xcad158],
        [r * 1.13, t - 0.025, 0x67842b],
        [r, t, 0x496527],
      );
    }
    stalk.push([r * 0.75, h, 0xf1d275], [r * 0.69, h - 0.082, 0x434327]);
    lathe(x, y, z, stalk, 8);
    for (let i = k; i < positions.length; i += 3) positions[i] += (lean * (positions[i + 1] - y)) / h;
    if (!leaves) return;
    for (let j = 0; j < 4; j++) {
      const t = ((n - 1) * (1 - j * 0.212)) / n,
        s = j % 2 ? -1 : 1;
      const u = x + lean * t,
        v = y + t * h;
      for (let i = 0; i < 6; i++) {
        const dx = range(0.17, 0.66) * s,
          dz = range(-0.21, 0.27),
          dy = range(-0.31, 0.34);
        const c = pick([0x65ab3b, 0x83bb42, 0xb5cb44, 0x428f46]);
        const a = pt(u, v, z, 0x1e654c);
        const k = 0.054 / hypot(dx, dz);
        pt(u + dx * 0.55 + dz * k, v + dy * 0.55 + 0.15, z + dz * 0.55 - dx * k, c);
        pt(u + dx * 0.55 - dz * k, v + dy * 0.55 + 0.083, z + dz * 0.55 + dx * k, c, 0.87);
        pt(u + dx, v + dy, z + dz, mix(c, 0xffe151, 0.32));
        quad(a, a + 2, a + 3, a + 1);
      }
    }
  }
  function spout(x, y, z, h, s) {
    // Split bamboo inlet bound to the riser. Tip the lathe into the
    // current so the poured sheet starts inside the dark socket.
    const top = y + h;
    bamboo(x, y, z, h + 0.33 * s, 0.14 * s, 0, false);
    for (const a of [-0.193, 0.162])
      lathe(
        x,
        top + a * s,
        z,
        [
          [0.148 * s, 0, bark],
          [0.158 * s, 0.035, gold],
          [0.155 * s, 0.055, cedar],
        ],
        10,
        false,
      );
    const start = positions.length;
    lathe(
      0,
      0,
      0,
      [
        [0.12, 0, 0x557434],
        [0.12, 0.25, 0x9da039],
        [0.132, 0.27, bark],
        [0.134, 0.32, gold],
        [0.117, 0.338, 0x716f24],
        [0.122, 0.508, 0xc3ad4e],
        [0.121, 0.526, flax],
        [0.093, 0.526, flax],
        [0.088, 0.42, ink],
      ],
      12,
    );
    for (let i = start; i < positions.length; i += 3) {
      const d = positions[i + 1],
        a = positions[i + 2];
      positions[i] = x + positions[i] * s;
      positions[i + 1] = top - (a + 0.142 * d) * s;
      positions[i + 2] = z + d * s;
    }
    fall(x, top - 0.11 * s, z + 0.5 * s, y, 0.14 * s, 0.267 * s);
    froth(x, y, z + 0.77 * s, 0.294 * s);
    for (let i = 0; i < 7; i++) {
      const a = random() * tau,
        r = range(0.012, 0.029);
      bead(
        x + 0.131 * cos(a),
        y + range(0.065, 0.194),
        z + 0.76 * s + 0.14 * sin(a),
        r,
        r * 1.42,
        r,
        foam,
        5,
      );
    }
  }
  function yuzu(x, y, z, r) {
    lathe(
      x,
      y,
      z,
      [
        [r * 0.83, -r * 0.33, cedar],
        [r, 0, cider],
        [r * 0.84, 0.644 * r, 0xffb615],
        [r * 0.46, 0.889 * r, 0xffdc36],
        [r * 0.15, 0.847 * r, cider],
      ],
      8,
    );
    bead(x + r * 0.38, y + 0.92 * r, z, r * 0.54, r * 0.17, r * 0.31, 0x749336);
    ripple(x, y + 0.016, z, r * 1.37, 0.29, 2.28, 0.009, foam, 0.86);
  }

  // The broad, double-depth bands of solid tiles contain the actual baths.
  // On the south band keep the near lip low from the far side of row 3.
  function basin(z, front) {
    const y = 0.135;
    block(8, -0.32, z, 17, 0.43, 2, plum, 0.036);
    water(8, y, z, 16.94, 1.976, 1.21);
    for (const s of sides) {
      let u = -0.493;
      while (u < east - 0.06) {
        const w = min(range(0.47, 1.12), east - u);
        stone(
          u + w / 2,
          0.01,
          z + s * 0.866,
          w * 0.603,
          s < 0 ? range(0.17, 0.276) : range(0.26, 0.372),
          range(0.119, 0.176),
          pick(s < 0 ? slate : russet),
          8,
          0.072,
        );
        u += w;
      }
    }
    finish(front ? "Citrus baths • south lip" : "Citrus baths • north arcade");
    const feeds = front ? [1.65, 5.74, 11.04, 15.05] : [0.65, 4.9, 11.13, 15.36];
    for (const x of feeds) {
      const v = z - (front ? 0.42 : 0.14);
      for (const s of sides) {
        crag(x + 0.33 * s, 0.045, v, 0.316, range(0.39, 0.586), 0.306);
        bush(x + 0.29 * s, 0.407, v + 0.05, 0.281, s < 0);
      }
      spout(x, y, v, front ? 0.536 : 0.72, 0.83);
      steam(x + 0.312, y, v + 0.51, range(0.57, 0.845));
      finish("Inlet • " + x + ", " + z);
    }
    for (const x of front ? [-0.16, 3.91, 7.25, 9.36, 12.94, 16.2] : [2.46, 6.74, 9.72, 13.6]) {
      crag(x, 0.063, z - 0.02, 0.453, 0.537, 0.49);
      if (front && (abs(x - 4) < 0.2 || abs(x - 13) < 0.2)) {
        lantern(x, 0.548, z + 0.11, 0.81);
      } else bush(x, 0.51, z, 0.49, true);
      crag(x + 0.35, 0.053, z + 0.162, 0.229, 0.242, 0.261, false);
      bush(x - 0.241, 0.285, z + 0.317, 0.288);
      finish("Garden island • " + x + ", " + z);
    }
    for (const x of [1.05, 3.09, 5.25, 6.65, 10.13, 12.31, 14.26]) {
      const v = z + range(0.24, 0.633);
      yuzu(x, y, v, 0.088);
      if (random() < 0.6) yuzu(x + 0.19, y, v - 0.07, 0.068);
      if (random() < 0.6) steam(x - 0.15, y, v, 0.57, 0.37);
    }
    finish("Floating yuzu • " + z);
  }
  basin(0.5, false);
  basin(4.5, true);
  for (const x of [4, 10]) {
    block(x, -0.17, 2, 0.935, 0.698, 1, plum, 0.064, 0.19);
    block(x, 0.274, 2, 0.971, 0.11, 0.953, cedar, 0.032, 0.196);
    crag(x, 0.414, 2, 0.48, 0.46, 0.482);
    lantern(x, 0.827, 2, 0.852);
    for (const s of sides) bush(x + 0.246 * s, 0.546, 2.184, 0.264, s > 0);
    finish("End of partition • " + x);
  }

  // The spring house at the head of the baths. The rolled indigo roof
  // turns up at the ends and each pan catches a separate line of light.
  function roof() {
    const count = 60,
      span = 18.36,
      pitch = span / count;
    const lift = (x) => 0.36 * (abs(x - 8) / (span * 0.5)) ** 7;
    for (let i = 0; i < count; i++) {
      const x = 8 - span * 0.5 + i * pitch;
      const c = pick([0x1e5563, 0x285561, 0x25626c, 0x1b485a]);
      for (let j = 0; j < 7; j++) {
        const t = j / 6,
          u = x + t * pitch;
        const k = 0.55 + 0.54 * sin(PI * t);
        for (const [y, z, p] of [
          [2.68, 0.57, ink],
          [2.77, 0.616, cider],
          [2.84, 0.61, c],
          [2.91, 0.513, c],
          [3.013, -0.16, c],
          [3.34, -0.95, c],
          [3.35, -1.16, petrol],
        ]) {
          const a = pt(u, y + lift(u) + (y >= 2.84 ? 0.074 * sin(PI * t) : 0), z, p, k);
          if (j && y !== 2.68) quad(a - 8, a - 1, a, a - 7);
        }
      }
      bead(x + 0.5 * pitch, 2.765 + lift(x), 0.625, 0.05, 0.038, 0.022, i % 3 ? cider : flax);
    }
    for (const s of sides) {
      const x = 8 + s * 9.12;
      block(x, 2.95, -0.29, 0.16, 0.34, 1.84, bark, 0.052);
      lathe(x, 3.231, -0.871, [
        [0.16, 0, cedar],
        [0.125, 0.08, gold],
        [0.086, 0.167, cider],
        [0.022, 0.32, flax],
      ]);
    }
    finish("Pottery eaves");
  }
  function paperLight(x, y, z) {
    block(x, y + 0.388, z, 0.045, 0.406, 0.045, bark, 0.008);
    lathe(
      x,
      y,
      z,
      [
        [0.121, -0.411, ink],
        [0.151, -0.373, gold],
        [0.151, -0.316, bark],
        [0.223, -0.263, lacquer],
        [0.285, -0.14, cinnabar],
        [0.3, 0, lit],
        [0.29, 0.129, lit],
        [0.25, 0.244, cinnabar],
        [0.163, 0.324, lacquer],
        [0.146, 0.356, ink],
        [0.139, 0.39, gold],
      ],
      16,
    );
    for (const h of [-0.228, -0.157, 0.157, 0.228]) {
      const r = abs(h) > 0.18 ? 0.266 : 0.294;
      lathe(
        x,
        y,
        z,
        [
          [r, h - 0.009, cedar],
          [r, h + 0.009, cedar],
        ],
        16,
        false,
      );
    }
    lathe(
      x,
      y - 0.411,
      z,
      [
        [0.065, -0.237, lacquer],
        [0.028, -0.093, cinnabar],
        [0.044, -0.076, gold],
        [0.033, 0, cider],
      ],
      8,
    );
    bead(x, y, z + 0.3, 0.062, 0.102, 0.018, pearl, 4);
  }
  function curtain(x, size, dye) {
    const w = size * 1.16,
      z = 0.271,
      y = 1.749;
    const flutter = (u, t) => 0.041 * sin(10 * u + 2 * t) + 0.027 * sin(23 * u + t);
    for (let j = -1; j <= 1; j++) {
      const X = x + j * w;
      const rows = [
        [0, plum],
        [0.082, dye],
        [0.113, gold],
        [0.136, dye],
        [0.34, dye],
        [0.63, mix(dye, 0xf25424, 0.36)],
        [0.887, dye],
        [0.903, flax],
        [0.927, dye],
        [1, plum],
      ];
      for (let i = 0; i <= 14; i++) {
        const u = i / 14 - 0.5;
        for (const [t, c] of rows) {
          const v = t * (1.69 - abs(j) * 0.165 + 0.108 * cos(PI * u * 2));
          const k = pt(
            X + 0.975 * w * u,
            2.583 - v,
            z + flutter(u, t) + t * 0.09,
            c,
            0.88 + 0.14 * sin(10 * u + 3 * t) + 0.061 * cos(28 * u),
          );
          if (t && i) quad(k - rows.length - 1, k - rows.length, k, k - 1);
        }
      }
      for (const s of sides) {
        block(X + s * 0.32 * w, 2.54, 0.242, 0.117, 0.132, 0.108, dye, 0.021);
        if (j === 0) continue;
        const u = X + s * 0.156 * w;
        bead(u, 1.77, z + 0.212, 0.106 * size, 0.152, 0.017, gold, 4);
      }
      if (j) bead(X, 1.77, z + 0.226, 0.12 * size, 0.244, 0.022, flax, 4);
    }
    // Three flowing vapour strokes over a gold bath bowl.
    for (const j of [-1, 0, 1]) {
      stroke(
        20,
        (t) => [
          x + size * (j * 0.216 + 0.047 * sin(t * 6.7)),
          y - 0.032 + t * (j ? 0.434 : 0.566),
          z + 0.212,
          size * (0.009 + 0.041 * sin(PI * t)),
          cream,
        ],
        true,
      );
    }
    for (const s of [0, 1])
      stroke(
        26,
        (t) => {
          const a = PI * (0.935 - 0.87 * t);
          return [
            x + size * (s ? 0.354 : 0.47) * cos(a),
            y - 0.067 - (s ? 0.097 : 0.211) * sin(a),
            z + 0.22,
            0.01 + 0.031 * sin(t * PI),
            s ? gold : cream,
          ];
        },
        true,
      );
  }
  function arcade() {
    block(8, -0.47, -0.542, 17.91, 3.23, 0.884, plum, 0.077);
    for (const x of [1.85, 8, 14.15]) {
      block(x, 0.26, -0.02, 5.99, 2.16, 0.25, cedar, 0.035);
      block(x, 0.594, 0.108, 5.81, 1.801, 0.056, 0xf8943d, 0.018);
      for (let u = -9; u <= 9; u++) {
        const X = x + u * 0.303;
        block(X, 0.586, 0.147, 0.056, 1.849, 0.079, bark, 0.013);
      }
      for (let i = 0; i < 5; i++) {
        block(x, 0.6 + 0.423 * i, 0.154, 5.85, 0.058, 0.076, cedar, 0.012);
      }
      for (const dy of [0.462, 2.426]) {
        block(x, dy, 0.097, 6.016, 0.16, 0.26, bark, 0.024);
        block(x, dy + 0.123, 0.227, 6.024, 0.024, 0.046, cider, 0.008);
      }
      curtain(x, x === 8 ? 1.05 : 0.838, x === 8 ? lacquer : 0x196068);
      for (const s of sides) paperLight(x + s * 2.311, 1.873, 0.405);
    }
    for (const x of [-0.82, 4.925, 11.075, 16.82]) {
      block(x, 0.044, 0.032, 0.362, 2.675, 0.482, bark, 0.063);
      block(x, 0.14, 0.263, 0.242, 2.413, 0.043, cedar, 0.015);
      block(x, 0.13, 0.045, 0.497, 0.54, 0.579, ink, 0.052);
      for (const h of [0.639, 2.17, 2.43]) {
        block(x, h, 0.048, 0.43, 0.076, 0.542, cider, 0.015);
        block(x, h + 0.046, 0.051, 0.445, 0.022, 0.559, gold, 0.007);
      }
      for (let i = 0; i < 3; i++)
        block(x, 2.281 + i * 0.123, 0.196, 0.52 + 0.21 * i, 0.139, 0.653, cedar, 0.02);
    }
    block(8, 2.578, 0.116, 18.115, 0.203, 0.791, bark, 0.046);
    block(8, 2.611, 0.499, 18.147, 0.045, 0.067, gold, 0.012);
    finish("Noren • three springs");
    roof();
  }
  arcade();

  // A mineral spring welling over a miniature basalt cone. The lip is
  // broken into facets, with three distinct spurs of the overflow.
  function caldera(x, y, z, s) {
    lathe(
      x,
      y,
      z,
      [
        [0.91 * s, 0, ink],
        [0.83 * s, 0.201 * s, 0x5e4450],
        [0.63 * s, 0.34 * s, 0x78545a],
        [0.536 * s, 0.61 * s, plum],
        [0.548 * s, 0.659 * s, cedar],
        [0.503 * s, 0.708 * s, gold],
        [0.467 * s, 0.688 * s, 0xff7131],
        [0.438 * s, 0.65 * s, mint],
        [0.311 * s, 0.663 * s, jade],
      ],
      16,
    );
    for (let j = 0; j < 12; j++) {
      const t = (j * tau) / 12;
      if (j === 3) continue;
      const r = s * range(0.66, 0.77);
      stone(
        x + cos(t) * r,
        y - 0.088,
        z + sin(t) * r,
        0.267 * s,
        range(0.31, 0.58) * s,
        0.239 * s,
        pick(slate),
        6,
      );
    }
    for (const sign of [-1, 0, 1]) {
      const u = x + sign * 0.29 * s;
      const d = (sign ? 0.37 : 0.46) * s;
      fall(u, y + 0.712 * s, z + d, y, 0.174 * s, sign ? 0.37 * s : 0.437 * s);
      froth(u, y, z + d + (sign ? 0.369 : 0.433) * s, 0.16 * s);
    }
    froth(x, y + 0.66 * s, z, 0.311 * s);
    steam(x - 0.063 * s, y + 0.677 * s, z, 0.684 * s, -0.24);
    steam(x + 0.153 * s, y + 0.667 * s, z + 0.024, 0.465 * s, 0.173);
  }
  caldera(8.3, 0.135, 4.318, 0.82);
  finish("The boiling spring");

  function limb(x, y, z, dx, dy, dz, r) {
    const u = new T.Vector3(dx, dy, dz).normalize();
    const v = new T.Vector3(-u.y, u.x, 0).normalize();
    const w = new T.Vector3().crossVectors(v, u);
    const base = positions.length / 3;
    for (const t of [0, 1])
      for (let j = 0; j < 7; j++) {
        const a = (tau * j) / 7,
          b = (t ? 0.58 : 1) * r;
        const p = v
          .clone()
          .multiplyScalar(b * cos(a))
          .addScaledVector(w, b * sin(a));
        pt(x + dx * t + p.x, y + dy * t + p.y, z + dz * t + p.z, t ? bark : plum);
      }
    join(base, base + 7, 7);
  }
  // Palmately lobed leaves, resting in little drifts below the maples.
  function leaf(x, y, z, a, r, c, rise) {
    const base = pt(x, y, z, c, 0.56);
    for (let i = -4; i <= 4; i++) {
      const d = a + i * 0.443,
        f = i % 2 ? 0.42 : 1 - 0.023 * i * i;
      pt(x + r * cos(d) * f, y + rise * f, z + r * sin(d) * f, c, 0.96 + 0.26 * f);
      if (i > -4) indices.push(base, base + i + 5, base + i + 4);
    }
  }
  // Dwarf maples grow out of the two rock gardens. Layered fans of
  // scarlet, vermilion and yellow catch the light along their upper edges.
  function maple(x, y, z, side) {
    limb(x, y, z, side * 0.23, 1.17, -0.1, 0.148);
    for (let j = 0; j < 7; j++) {
      const t = j * 2.39,
        k = j / 7,
        dx = cos(t) * (0.76 - k * 0.45),
        dz = sin(t) * (0.862 - k * 0.34);
      const u = x + side * 0.18,
        h = y + 0.658 + 0.38 * k,
        v = z - 0.05;
      limb(u, h, v, dx, 0.43 + k * 0.72, dz, 0.061);
      const top = h + 0.41 + k * 0.72;
      for (let i = 0; i < 3; i++) {
        const a = (i * tau) / 3 + t,
          X = u + dx + 0.278 * cos(a),
          Z = v + dz + 0.281 * sin(a);
        const Y = top + range(-0.085, 0.075);
        const c = mix(pick([0x981d2d, 0xc12026, 0xef3519]), 0xff9824, k * k * 0.7);
        stone(X, Y, Z, 0.516, 0.423, 0.476, c, 8, 0.263);
        for (let m = 0; m < 8; m++) {
          const phi = m * 2.4,
            d = range(0.29, 0.551);
          const l = Y + 0.46 - 0.81 * d * d;
          const col = mix(c, 0xffbd22, random() * 0.48);
          leaf(X + d * cos(phi), l, Z + d * sin(phi), phi, 0.207, col, 0.059);
          leaf(X + 0.53 * d * cos(phi), l + 0.071, Z + 0.53 * d * sin(phi), phi - 0.72, 0.178, col, 0.053);
        }
      }
    }
  }
  // The perimeter is a lowered overflow bath. Dress the outer rim with
  // broken basalt shelves, leaving the southern sightline open to Jace.
  function base() {
    block(8, -1.37, 9.74, 20.956, 0.498, 21.8, ink, 0.133, 0.94);
    block(8, -0.985, 9.74, 21.092, 0.214, 21.892, bark, 0.064, 1.045);
    block(8, -0.842, 9.74, 21.123, 0.063, 21.935, cider, 0.021, 1.018);
    block(8, -0.817, 9.74, 21.174, 0.579, 22, plum, 0.076, 1.006);
    // Keep this course below the deepest spring, including its ripples.
    block(8, -0.713, 9, 17, 0.538, 19, plum, 0.038, 0.154);
    block(8, -0.213, 9, 17.034, 0.057, 19.035, cider, 0.016, 0.095);
    for (const s of sides) {
      const x = 8 + 8.56 * s;
      block(x, -0.155, 10, 0.185, 0.231, 17.27, cedar, 0.031);
      block(x, 0.034, 10, 0.198, 0.048, 17.29, cider, 0.014);
      for (let z = 1.5; z < 18.5; z += 0.812) {
        stone(x, -0.064, z + 0.39, 0.103, range(0.189, 0.233), 0.45, pick(russet), 7, 0.074);
      }
    }
    block(8, -0.147, 18.586, 17.29, 0.216, 0.178, cedar, 0.018);
    block(8, 0.038, 18.585, 17.3, 0.042, 0.196, cider, 0.012);
    for (let j = 0; j < 21; j++) {
      stone(-0.17 + j * 0.816, -0.071, 18.585, 0.456, range(0.179, 0.228), 0.11, pick(russet), 7, 0.078);
    }
    finish("Basalt cutaway • cedar sill");
  }
  base();
  for (const s of sides) {
    const x = 8 + s * 9.44;
    water(x, -0.117, 9, 1.85, 19.227);
    finish("Outer spring • " + s);
    for (let z = -0.35; z < 18.28;) {
      const r = range(0.46, 0.89),
        X = x + s * range(0.613, 0.86);
      crag(X, -0.59, z, r * 0.838, range(0.98, 1.692), r, z < 9 || random() < 0.54);
      crag(X - 0.479 * s, -0.23, z + 0.251, 0.336, range(0.18, 0.59), r * 0.653, false);
      if (random() < 0.81) bush(X - 0.36 * s, 0.218, z + 0.11, r * 0.94, random() < 0.35);
      if (positions.length > 5200 || z + r * 1.41 >= 18.28) finish("Basalt bank • " + s);
      z += r * 1.41;
    }
    for (const z of s < 0 ? [1.2, 3.35, 9.75, 16.4] : [1.16, 6.87, 11.14, 17.8]) {
      for (let i = 0; i < 5; i++) {
        bamboo(
          x + s * range(0.31, 0.793),
          0.356,
          z + 0.286 * (i - 2),
          range(1.13, 2.59),
          range(0.065, 0.12),
          range(-0.31, 0.3),
        );
      }
      bush(x + 0.318 * s, 0.368, z, 0.587, true);
      finish("Bamboo • " + s + ", " + z);
    }
    for (const z of s < 0 ? [2, 8, 13.43, 17.77] : [3.35, 9.35, 15.36]) {
      crag(x, -0.242, z, 0.437, 0.625, 0.439);
      lantern(x, 0.342, z, 1.03);
      steam(x - 0.248 * s, -0.1, z + 0.413, 0.734);
      bush(x + 0.171 * s, 0.151, z - 0.177, 0.368);
      finish("Bank light • " + s + ", " + z);
    }
    for (const z of s < 0 ? [5.97, 14.77] : [4.15, 12.96]) {
      maple(x + 0.513 * s, 0.41, z, s);
      finish("Dwarf maple • " + s + ", " + z);
    }
    for (let i = 0; i < 15; i++) {
      const z = range(0.51, 18.14);
      const u = x - s * range(0.328, 0.592);
      if (i % 3) yuzu(u, -0.117, z, range(0.066, 0.099));
      else steam(u, -0.115, z, range(0.477, 0.942), s * 0.32);
    }
    finish("Bath mist • " + s);
  }

  water(8, -0.117, 19.596, 20.6, 1.97, 1.13);
  for (let x = -2.34; x < 18.57; x += range(0.68, 1.02)) {
    const r = range(0.52, 0.715);
    const h = range(0.6, 0.958);
    crag(x, -0.579, 20.288, r, h, range(0.41, 0.683), random() < 0.47);
    if (random() < 0.44) bush(x, h - 0.639, 20.224, 0.392, random() < 0.5);
  }
  for (const x of [-1.64, 1.91, 6.62, 11.69, 15.68, 17.97]) {
    crag(x, -0.22, 19.38, 0.559, 0.549, 0.501);
    crag(x + 0.49, -0.228, 19.19, 0.293, 0.409, 0.269, false);
    bush(x, 0.281, 19.395, 0.414, true);
    steam(x + 0.642, -0.117, 19.628, 0.724);
    for (let j = 0; j < 3; j++)
      yuzu(x + range(-1, -0.631), -0.117, 19.34 + range(-0.32, 0.43), range(0.065, 0.11));
  }
  for (const x of [-2.09, 18.016]) {
    crag(x, -0.446, 18.59, 0.698, 0.909, 0.822);
    lantern(x, 0.392, 18.658, 1.12);
    bush(x, 0.154, 18.144, 0.581);
  }
  finish("Overflow • southern rock garden");
  for (const [x, z] of [
    [0, 6.34],
    [0.24, 14.86],
    [16, 3.32],
    [15.87, 12.86],
  ]) {
    for (let i = 0; i < 25; i++) {
      const u = x + range(-1.25, 1.25),
        v = z + range(-1.76, 1.76);
      if (!open(round(u), round(v)) || distToVent(u, v) < 0.64 || u < -0.33 || u > east - 0.17) continue;
      const c = pick([0xc33326, 0xd75523, 0xf47e1c, 0xffaf33]);
      leaf(u, 0.009, v, random() * tau, range(0.067, 0.135), c, 0.007);
    }
  }
  finish("Windfall");
}
