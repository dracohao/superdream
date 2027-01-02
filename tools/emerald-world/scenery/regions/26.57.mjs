export const name = "Faraway Island Interior";
export const actors = { 1: 0 };

export default function glade(brush) {
  const { T, root, map, random, tree, flower } = brush;
  // Draw a continuous floor here. The shared brush still adds distant forest.
  brush.terrain = () => {};
  const { sin, cos, PI, floor, abs, round, min, max } = Math;
  const tau = PI * 2;
  const between = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const angle = () => random() * tau;
  const tile = (x, z) => map.tile(round(x), round(z));
  const tall = (t) => t === 0x15 || t === 0x208;
  const timber = (x, z) => map.solid(round(x), round(z));
  const wet = (x, z) => map.behavior(round(x), round(z)) === 22;
  const clamp = (n) => max(0, min(1, n));
  const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b);
  // Keep detail local to the compiler's five-tile culling cells. All the
  // pigments below are sRGB swatches, all shading is applied in linear space.
  const cells = new Map(),
    pigment = new Map();
  let pos, rgb, indices;
  function cell(x, z, material = 0) {
    const key = 1024 * material + floor((x + 0.5) / 5) + 32 * floor((z + 0.5) / 5);
    if (!cells.has(key)) cells.set(key, [[], [], [], material]);
    const patch = cells.get(key);
    pos = patch[0];
    rgb = patch[1];
    indices = patch[2];
  }
  function point(x, y, z, hex, l = 1) {
    if (!pigment.has(hex)) pigment.set(hex, new T.Color(hex));
    const c = pigment.get(hex);
    rgb.push(c.r * l, c.g * l, c.b * l);
    return pos.push(x, y, z) / 3 - 1;
  }
  function join(a, b, n) {
    for (let i = 0; i < n; ++i) {
      const j = (i + 1) % n;
      indices.push(a + i, b + i, b + j, a + i, b + j, a + j);
    }
  }
  function cap(a, n, center) {
    for (let i = 0; i < n; ++i) indices.push(a + i, center, a + ((i + 1) % n));
  }

  // Irregular sections of fieldstone, buried shingle and moss hummocks.
  // Rotate the long axis separately from the tilt of the crown.
  function stone(x, y, z, w, h, d, c, moss = c, turn = 0, n = 8) {
    const p = angle(),
      a = cos(turn),
      b = sin(turn),
      tilt = between(-0.2, 0.2);
    const start = pos.length / 3;
    const layers =
      h < 0.09
        ? [
            [1, 0, 0.64],
            [0.73, 0.83, 1],
          ]
        : [
            [0.89, -0.36, 0.42],
            [1, 0.27, 0.69],
            [0.86, 0.72, 0.84],
            [0.54, 0.94, 1],
          ];
    for (const [r, t, light] of layers) {
      const k = pos.length / 3;
      for (let i = 0; i < n; ++i) {
        const q = (tau * i) / n;
        const lobe = sin(3 * q + p) + 0.54 * sin(5 * q - p);
        const R = r * (1 + 0.094 * lobe);
        const u = w * (R * cos(q) + t * 0.09),
          v = d * R * sin(q);
        const lift = t + r * (0.051 * lobe + tilt * cos(q));
        const hue = t > 0.8 || (t > 0.6 && lobe > 0.24) ? moss : c;
        point(x + u * a - v * b, y + h * lift, z + v * a + u * b, hue, light + 0.08 * lobe);
      }
      if (k > start) join(k - n, k, n);
    }
    cap(pos.length / 3 - n, n, point(x, y + h, z, moss, 1.06));
  }

  // Swept stalks and roots. Parallel transport keeps the ribs continuous
  // where a root dives back into the bank.
  function branch(nodes, c, n = 6, bark = false) {
    let side = new T.Vector3(1, 0, 0);
    nodes.forEach(([x, y, z, r], i) => {
      const a = nodes[max(0, i - 1)],
        b = nodes[min(nodes.length - 1, i + 1)];
      const axis = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (abs(axis.dot(side)) > 0.98) side.set(0, 0, 1);
      const across = side.cross(axis).normalize();
      side = axis.clone().cross(across);
      const k = pos.length / 3;
      for (let j = 0; j < n; ++j) {
        const q = (tau * j) / n,
          u = r * cos(q),
          v = r * sin(q);
        point(
          x + side.x * u + across.x * v,
          y + side.y * u + across.y * v,
          z + side.z * u + across.z * v,
          bark ? [0x754033, 0x693734, 0x4d3032, 0x924832, 0xd28c51, 0x995536][j] : c,
          0.76 + 0.19 * cos(q * 3) + (0.15 * i) / (nodes.length - 1),
        );
      }
      if (i) join(k - n, k, n);
      if (i === nodes.length - 1) cap(k, n, point(x, y, z, c));
    });
  }

  // Cupped lance leaves with a bright folded midrib. A shorter five-vertex
  // version gives the encounter grass a dark foot and a wind-combed tip.
  function leaf(x, y, z, q, r, h, w, arch, c, tip) {
    const a = cos(q),
      b = sin(q);
    if (y > 0.19 && timber(x, z) && !timber(x + a * r, z + b * r)) {
      r *= 0.64;
      w *= 0.84;
    }
    const P = (t, u, v, color, l) =>
      point(x + a * t * r + b * w * u, y + t * h + v, z + b * t * r - a * w * u, color, l);
    const k = P(0, 0, 0, c, 0.38);
    P(0.39, -1, arch, c, 0.74);
    P(0.42, 0, arch + w * 0.44, c, 1.18);
    P(0.39, 1, arch, c, 0.9);
    P(0.76, -0.68, 0.72 * arch, c, 0.94);
    P(0.8, 0, 0.65 * arch + w * 0.23, tip, 0.95);
    P(0.76, 0.68, 0.72 * arch, c, 1.05);
    P(1, 0, 0, tip, 1.09);
    indices.push(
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
      k + 4,
      k + 5,
      k + 2,
      k + 5,
      k + 3,
      k + 3,
      k + 5,
      k + 6,
      k + 4,
      k + 7,
      k + 5,
      k + 5,
      k + 7,
      k + 6,
    );
  }
  function tuft(x, y, z, size, c, tips, count) {
    const p = angle();
    for (let i = 0; i < count; ++i) {
      const q = p + 2.4 * i,
        a = cos(q),
        b = sin(q);
      const h = size * between(0.63, 1.26),
        r = h * between(0.34, 0.85);
      let u = r * a + h * 0.19,
        v = r * b - 0.1 * h;
      if (size > 0.24 && !tall(tile(x + u, z + v))) {
        u *= 0.48;
        v *= 0.48;
      }
      const w = h * between(0.087, 0.17);
      const k = point(x - w * b, y, z + w * a, 0x185443, 0.72);
      point(x + w * b, y, z - w * a, 0x185443, 0.72);
      point(x + 0.32 * u - 0.72 * w * b, y + 0.68 * h, z + 0.32 * v + 0.72 * w * a, c, 0.9);
      point(x + 0.32 * u + 0.72 * w * b, y + 0.68 * h, z + 0.32 * v - 0.72 * w * a, c);
      point(x + u, y + h, z + v, tips, 1.07);
      indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3, k + 2, k + 4, k + 3);
    }
  }
  function rosette(x, y, z, s, c, tip, count = 9) {
    const p = angle();
    for (let i = 0; i < count; ++i) {
      const t = i / count,
        l = s * between(0.83, 1.12);
      leaf(
        x,
        y,
        z,
        p + i * 2.4,
        l * (1 - 0.64 * t),
        l * (0.13 + 0.89 * t),
        l * between(0.14, 0.25),
        l * (0.21 - 0.15 * t),
        c,
        tip,
      );
    }
  }

  // Chanterelles and tiers of bracket fungi. The cream gills turn out
  // under the orange rim and the bowl darkens towards its centre.
  function mushroom(x, y, z, r, c, shelf = false) {
    const p = angle(),
      n = 9,
      h = shelf ? 0.18 : 1.32;
    const rings = [
      [0.24, -0.28, 0x96714d],
      [0.19, h * 0.72, 0xffdda0],
      [0.53, h, 0xffd484],
      [1, h + 0.26, 0xffe395],
      [0.96, h + 0.42, c],
      [0.63, h + 0.53, c],
      [0.28, h + 0.48, c],
    ];
    for (let j = shelf ? 2 : 0; j < rings.length; ++j) {
      const [w, t, hue] = rings[j],
        k = pos.length / 3;
      for (let i = 0; i < n; ++i) {
        const a = (tau * i) / n,
          wave = sin(3 * a + p) + 0.7 * sin(2 * a - p);
        const R = r * w * (1 + 0.088 * wave);
        point(
          x + cos(a) * R + 0.13 * r * t,
          y + r * t + R * (0.14 * cos(a + p) + 0.083 * wave),
          z + sin(a) * R,
          hue,
          0.72 + 0.27 * w + 0.12 * wave,
        );
      }
      if (j > (shelf ? 2 : 0)) join(k - n, k, n);
    }
    cap(pos.length / 3 - n, n, point(x + 0.15 * r, y + r * (h + 0.32), z, 0xae4722));
  }
  function caps(x, y, z, s) {
    const c = pick([0xf17738, 0xf9b037, 0xe6522f]);
    mushroom(x, y, z, 0.174 * s, c);
    mushroom(x - 0.225 * s, y, z + 0.12 * s, 0.122 * s, c);
    mushroom(x + 0.21 * s, y, z + 0.173 * s, 0.087 * s, 0xffb436);
  }

  function fern(x, y, z, s) {
    const p = angle();
    for (let j = 0; j < 6; ++j) {
      const q = p + j * 2.4,
        a = cos(q),
        b = sin(q),
        r = s * between(0.74, 1);
      const spine = (t) => [
        x + a * r * t,
        y + r * (0.17 * t + 1.68 * t * (1 - t)),
        z + b * r * t,
        r * (0.017 - 0.01 * t),
      ];
      branch([0, 0.24, 0.5, 0.76, 1].map(spine), 0xa8c444, 4);
      for (let i = 1; i <= 6; ++i) {
        const t = i * 0.136,
          [u, v, w] = spine(t);
        const d = r * (0.23 - 0.1 * t + 0.06 * sin(5 * t));
        for (const side of [-1, 1]) {
          leaf(
            u,
            v - 0.012,
            w,
            q + side * (1.21 - 0.53 * t),
            d,
            d * (0.64 - 1.38 * t),
            0.246 * d,
            0.18 * d,
            j % 2 ? 0x529e52 : 0x80b634,
            0xd4e858,
          );
        }
      }
    }
  }

  // Fluted, broken snags and fallen nurse logs share their bark profile.
  // End grain is built into the cross section, following the split edge.
  function deadwood(x, z, r, length, q = null) {
    cell(x, z);
    const upright = q === null,
      a = cos(q),
      b = sin(q),
      p = angle(),
      n = 18;
    const at = (d, u, v) =>
      upright
        ? [x + u + 0.08 * d, d, z + v]
        : [x + a * d - b * u, r * 0.69 + v - 0.074 * d + 0.091 * sin(d * 2), z + b * d + a * u];
    const rings = [
      [upright ? 1.45 : 0.93, -0.07, 0x533334],
      [1.06, 0.17, 0x6f4438],
      [0.93, 0.56, 0x855138],
      [0.99, 0.94, 0x96593a],
      [0.92, 1, 0x653635],
      [0.81, 1, 0xf1b666],
      [0.68, 0.989, 0xe19a56],
      [0.61, 0.984, 0xab6037],
      [0.55, 0.98, 0xf4b86a],
      [0.36, 0.979, 0xd18a4e],
      [0.31, 0.977, 0xaa5736],
      [0.25, 0.976, 0xe7a45f],
    ];
    rings.forEach(([radius, t, c], j) => {
      const k = pos.length / 3;
      for (let i = 0; i < n; ++i) {
        const theta = (tau * i) / n,
          flute = sin(theta * 7 + p) + 0.34 * sin(theta * 4 - p);
        const w = r * radius * (1 + 0.094 * flute);
        const edge = 0.11 * sin(3 * theta + p) + (i === 1 || i === 11 ? 0.32 : 0);
        const d = t * length + r * edge * radius * min(1, t ** 6);
        const end = j >= 5,
          moss = !upright && sin(theta) > 0.49 && j < 4;
        const col = end && (i === 7 || (i === 14 && radius > 0.51)) ? 0x693e31 : moss ? 0x8cae40 : c;
        point(
          ...at(d, w * cos(theta), w * sin(theta)),
          col,
          end ? 1 : 0.83 + 0.35 * flute + 0.12 * sin(5 * theta + t * 2),
        );
      }
      if (j) join(k - n, k, n);
      else if (!upright) {
        const core = point(...at(-0.07 * length, 0, 0), 0xb37741);
        for (let i = 0; i < n; ++i) indices.push(k + i, k + ((i + 1) % n), core);
      }
    });
    cap(pos.length / 3 - n, n, point(...at(0.973 * length, -0.06 * r, 0), 0x9c5034));
    if (upright) {
      for (let j = 0; j < 6; ++j) {
        const t = p + j * 1.047,
          u = cos(t) * r,
          v = sin(t) * r;
        branch(
          [
            [x + 0.62 * u, 0.53 * length, z + 0.62 * v, 0.24 * r],
            [x + 1.16 * u, 0.4 * r, z + 1.16 * v, 0.32 * r],
            [x + 1.7 * u, 0.1 * r, z + 1.62 * v, 0.19 * r],
            [x + 2.13 * u, -0.052, z + 1.9 * v, 0.06 * r],
          ],
          0x734537,
          6,
          true,
        );
      }
    }
    for (let j = 0; j < 4; ++j) {
      const t = 0.42 + j * 0.117;
      const side = upright ? j * 0.4 + 0.52 : a > 0 ? 0.37 : PI - 0.37;
      const [u, v, w] = at(length * t, r * 0.95 * cos(side), r * 0.95 * sin(side));
      mushroom(u, v, w, r * (j === 1 ? 0.56 : 0.34), j % 2 ? 0xd95b2c : 0xe48b32, true);
    }
    for (let j = 0; j < 6; ++j) {
      const [u, v, w] = upright
        ? at(length * 0.83, -r * 0.76, (random() - 0.5) * r)
        : at(length * (0.15 + 0.122 * j), r * between(-0.4, 0.4), r * 0.86);
      stone(u, v, w, r * 0.4, r * 0.34, r * 0.36, 0x497543, 0x9cb541);
      if (j % 2) rosette(u, v + 0.21 * r, w, r * 0.67, 0x80aa29, 0xe0d94f, 6);
    }
  }

  // A narrow sandy passage between the buttresses, spreading to worn moss
  // just before the first three skirt tiles of the long grass.
  function sand(x, z) {
    const bend = 12.53 + 0.36 * sin(1.3 * (z - 19)) + 0.18 * sin(3 * z);
    const width = 1 + 0.43 * cos(2 * (z - 17.7)) + 0.09 * sin(6 * x + 4 * z);
    return (
      smooth(z + 0.26 * sin(2 * x), 16.35, 17.93) * (1 - smooth(abs(x - bend), width * 0.4, width + 0.31))
    );
  }
  function sun(x, z) {
    const gaps =
      0.31 * sin(x * 1.39 + z * 0.58 + sin(z * 2)) +
      0.26 * cos(z * 1.84 - x * 0.61) +
      0.1 * sin(x * 4.4 + z * 5) +
      0.08 * cos(z * 6.4 - x * 3);
    return clamp(0.52 + gaps + 0.34 * cos(0.77 * x + 0.49 * z - 1.7));
  }

  // Blend colour across tile seams without moving the boundaries used by
  // the encounter script. Shallow pools remain visible through the sedges.
  function tint(x, z) {
    const u = floor(x),
      v = floor(z);
    let shade = 0,
      grass = 0,
      pool = 0;
    for (let i = u; i <= u + 1; i++)
      for (let j = v; j <= v + 1; j++) {
        const w = (1 - abs(x - i)) * (1 - abs(z - j));
        if (timber(i, j)) shade += w;
        if (tall(tile(i, j))) grass += w;
        if (wet(i, j)) pool += w;
      }
    const light = sun(x, z);
    return new T.Color(0x517f4b)
      .lerp(new T.Color(0xb6cb60), light)
      .lerp(new T.Color(0x226849), grass)
      .lerp(new T.Color(0x55a69a), smooth(pool, 0.28, 0.78))
      .lerp(new T.Color(0xe7b570), sand(x, z))
      .lerp(new T.Color(0x113e40), smooth(shade, 0, 0.9) * (1 - sand(x, z)))
      .multiplyScalar((0.66 + 0.36 * light) * (0.93 + 0.07 * sin(x * 23 + z * 32)));
  }
  // Besides the trees, the old basalt lip and its tangled understory
  // follow the inward faces of the solid cells.
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      cell(x, z, 1);
      const woods = timber(x, z),
        n = woods ? 3 : 5;
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          const u = x + i / n - 0.5,
            v = z + j / n - 0.5,
            c = tint(u, v);
          const k = pos.push(u, -0.01, v) / 3 - 1;
          rgb.push(c.r, c.g, c.b);
          if (i && j) indices.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1);
        }
      cell(x, z);
      if (tile(x, z) === 0xe0 && x >= 9) continue;
      if (woods) {
        if (z >= 20 && z <= 22 && abs(x - 12.5) < 1) continue;
        const edge = !timber(x - 1, z) || !timber(x + 1, z) || !timber(x, z + 1) || !timber(x, z - 1);
        const u = x + between(-0.16, 0.16),
          v = z + between(-0.16, 0.16);
        const h = edge ? between(0.39, 0.94) : between(0.84, 1.57);
        stone(
          u,
          -0.12,
          v,
          between(0.57, 0.87),
          h,
          0.72,
          pick([0x526274, 0x586c73, 0x99785a]),
          pick([0x618445, 0x3e7750, 0x82923e]),
          angle(),
          10,
        );
        for (let i = 0; i < (edge ? 8 : 4); i++) {
          const q = angle(),
            r = between(0.32, 0.66);
          rosette(
            u + r * cos(q),
            h * (0.98 - r) - 0.12,
            v + r * sin(q),
            between(0.45, 0.86),
            pick([0x18634b, 0x2d8251, 0x559039]),
            pick([0x8bd453, 0x49b785, 0xc4dc55]),
          );
        }
        if (edge && random() < 0.25) fern(u, h - 0.16, v, 0.69);
        if ((z >= 18 && x >= 7 && x <= 20) || (z <= 5 && x >= 5 && x <= 22)) {
          // Moss cushions live on the upper ledges with the small epiphytes.
          for (let i = 0; i < 6; i++) {
            const q = angle(),
              r = between(0.12, 0.47),
              a = u + r * cos(q),
              b = v + r * sin(q);
            const y = h * (1 - r * 0.43) - 0.16;
            stone(a, y, b, 0.18, 0.108, 0.146, 0x40754a, 0x8cae44, q, 6);
            rosette(a, y + 0.03, b, between(0.22, 0.48), pick([0x428d46, 0x347d55, 0x769f28]), 0xcada54, 7);
          }
          if (random() < 0.37) fern(u, h - 0.165, v, between(0.56, 0.92));
        }
        continue;
      }
      if (wet(x, z)) {
        for (let i = 0; i < 5; i++) {
          const a = angle(),
            u = x + 0.42 * cos(a),
            v = z + 0.42 * sin(a);
          if (!wet(u + 0.4 * cos(a), v + 0.4 * sin(a))) rosette(u, 0, v, 0.3, 0x318963, 0x9cca57, 7);
        }
        continue;
      }
      const long = tall(tile(x, z));
      const count = long ? 17 : 39;
      for (let i = 0; i < count; i++) {
        const u = x + between(-0.49, 0.49),
          v = z + between(-0.49, 0.49);
        const light = sun(u, v),
          wind = sin(u * 2.06 + v * 1.75 + 0.52 * cos(v * 4)) * cos(v * 1.69 - u * 0.86);
        if (long) {
          const c = light > 0.71 ? 0x6bb33b : light < 0.32 ? 0x157956 : 0x399342;
          const tip = wind + 0.6 * light > 0.61 ? 0xd4e854 : light < 0.38 ? 0x66bc72 : 0x99da57;
          const h = between(0.31, 0.46) + wind * 0.071;
          tuft(u, -0.012, v, h, c, tip, 6);
          if (i % 6 === 0) rosette(u, 0, v, h * 0.85, c, tip, 6);
        } else if (random() > sand(u, v) + 0.04) {
          // Soft, wind-flattened turf on the walkable skirt.
          const h = between(0.08, 0.21),
            dx = h * (0.63 + 0.61 * wind),
            dz = h * (-0.44 + 0.31 * sin(3 * u + v));
          const c = light > 0.5 ? 0x80ac38 : 0x528447;
          for (let j = 0; j < 5; j++) {
            const a = u + between(-0.099, 0.099),
              b = v + between(-0.078, 0.078),
              w = between(0.019, 0.043);
            const k = point(a - w, -0.012, b, c, 0.69);
            point(a + w, -0.012, b + 0.012, c, 0.86);
            point(
              a + dx + between(-0.098, 0.098),
              h * between(0.54, 1),
              b + dz,
              light > 0.5 ? 0xc8d958 : 0x89b44c,
            );
            indices.push(k, k + 1, k + 2);
          }
        } else {
          const r = between(0.02, 0.083);
          stone(
            u,
            -0.004,
            v,
            r,
            0.013,
            r * 0.65,
            pick([0xc78d53, 0xffdc92, 0xdfa25a]),
            undefined,
            angle(),
            5,
          );
        }
      }
    }

  // Low outcrops mark the solid islands in the long grass.
  for (const [x, z] of [
    [14, 9],
    [18, 9],
    [9, 10],
    [13, 13],
  ]) {
    cell(x, z);
    const h = between(0.53, 0.74);
    stone(x - 0.09, 0, z, 0.47, h, 0.43, 0x717d8b, 0x92aa40, angle(), 11);
    for (let j = 0; j < 9; j++) {
      const a = angle(),
        r = between(0.14, 0.33),
        u = x - 0.09 + r * cos(a),
        v = z + r * sin(a);
      stone(u, h - 0.133, v, 0.12, 0.093, 0.086, 0x567751, 0x9eba36, a, 6);
      tuft(u, h - 0.068, v, 0.14, 0x779a30, 0xe4d64e, 5);
    }
    stone(x + 0.26, 0, z + 0.15, 0.25, 0.44, 0.29, 0x667177, 0x869838, angle());
    rosette(x - 0.23, h - 0.03, z - 0.09, 0.32, 0x488648, 0xc5d952, 7);
    for (let i = 0; i < 6; i++) {
      const q = angle(),
        r = between(0.05, 0.16);
      stone(x + 0.3 * cos(q), -0.01, z + 0.27 * sin(q), r, r * 0.44, r * 0.67, 0x778366, 0xa7ba65, q);
    }
  }

  // Coastal sandstone steps continue under the near canopy.
  for (let i = 0; i < 6; i++) {
    const z = 18.84 + i * 0.35,
      split = 12.5 + 0.42 * sin(i * 4);
    for (const [l, r] of [
      [11.48, split],
      [split, 13.52],
    ]) {
      cell(l, z);
      stone(
        (l + r) / 2,
        -0.032,
        z,
        (r - l) * 0.67,
        0.081,
        0.265,
        0xb27e51,
        pick([0xeab870, 0xe6ad65, 0xd99754]),
        0.035 * sin(i),
        12,
      );
    }
  }

  // Roots frame the path under a pair of decaying nurse trees.
  deadwood(15.46, 20.72, 0.56, 2.08);
  deadwood(10.15, 20.62, 0.44, 1.54);
  deadwood(8.29, 4.61, 0.38, 1.42);
  deadwood(16.74, 4.22, 0.54, 1.92);
  for (const [x, z, dir] of [
    [15.46, 20.72, -1],
    [10.15, 20.62, 1],
  ]) {
    cell(x, z);
    for (let i = 0; i < 4; i++) {
      const r = between(0.52, 1.26),
        d = dir * (0.29 + i * 0.22);
      branch(
        [
          [x, 1.31, z, 0.17],
          [x + d * 0.54, 1.02, z - r * 0.42, 0.24],
          [x + d, 0.69, z - r, 0.15],
          [x + d * 1.18, 0.22, z - r * 1.39, 0.12],
          [x + d * 1.33, -0.06, z - r * 1.8, 0.044],
        ],
        0x785337,
        6,
        true,
      );
    }
  }
  // The sand curls out of sight behind the low foliage below the steps.
  for (let i = 0; i < 48; i++) {
    const x = between(11.32, 13.66),
      z = between(21.57, 23.36);
    cell(x, z);
    rosette(x, 0, z, between(0.58, 1.19), 0x216449, 0x92bf49);
  }
  for (const [x, z, s] of [
    [11, 26.24, 1.16],
    [14.76, 26.32, 1.11],
    [16.6, 25.03, 1.08],
    [9.4, 25.12, 1.18],
    [13.2, 27.24, 1.26],
  ])
    tree(x, z, s);

  // Stagger the high crowns outside the chase. The trees by the southern
  // approach grow out to either side, leaving both warp tiles visible.
  for (const [x, z, s] of [
    [3.43, 7, 1.04],
    [6.35, 3, 1.68],
    [9.1, 3.23, 1.28],
    [11.8, 2.57, 1.99],
    [15, 3.35, 1.38],
    [18.6, 2.6, 1.98],
    [21.34, 5, 1.61],
    [22.77, 8.7, 1.05],
    [3.15, 10, 0.87],
    [3.62, 12.03, 0.78],
    [3.11, 15.63, 0.72],
    [6.67, 18.41, 0.67],
    [22.6, 12.85, 0.95],
    [21.9, 16.19, 0.83],
    [20.23, 18.38, 0.75],
    [9.23, 22.04, 0.86],
    [17.34, 22.16, 0.91],
    [12.78, 25.04, 0.83],
  ])
    tree(x, z, s);
  for (let z = 0.35; z < 27; z += 2.47)
    for (let x = 0.25; x < 29; x += 2.54) {
      const u = x + between(-0.58, 0.58),
        v = z + between(-0.48, 0.48);
      if ((u < 2.36 || u > 24 || v < 1.2 || (v > 24 && abs(u - 13) > 3)) && !wet(u, v))
        tree(u, v, v > 20 ? between(0.74, 1.06) : between(0.97, 1.46));
    }

  for (const [x, z, c] of [
    [10, 17.4, 0xffebbb],
    [15.87, 16.45, 0xff8c59],
    [16.93, 17.4, 0xffdf77],
    [7.55, 14.3, 0xffab57],
    [6.17, 9.7, 0xfff4cc],
    [9.65, 5.84, 0xffbd48],
    [15.82, 5.63, 0xfff3b6],
    [19.85, 6.6, 0xff7963],
    [19.36, 13.86, 0xfffaad],
  ]) {
    for (let i = 0; i < 22; i++) {
      const q = angle(),
        r = random() ** 0.7,
        u = x + r * cos(q),
        v = z + 0.61 * r * sin(q);
      if (!timber(u, v) && !tall(tile(u, v))) flower(u, v, c);
    }
  }
  for (const [x, z] of [
    [10.9, 18.39],
    [14.5, 18.45],
    [17.62, 16.44],
    [6.14, 12.96],
    [10.6, 4.64],
    [18.1, 4.62],
    [19.9, 14.2],
    [8.44, 15.27],
  ]) {
    cell(x, z);
    fern(x, 0, z, 0.58);
    caps(x + 0.32, 0, z + 0.26, 0.76);
  }

  const paint = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const [p, c, i, material] of cells.values()) {
    if (!i.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, paint);
    mesh.userData.fieldMaterial = material;
    root.add(mesh);
  }
}
