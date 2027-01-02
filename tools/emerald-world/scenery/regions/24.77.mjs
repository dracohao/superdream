// Sky Pillar Entrance is the tidal cave between Route 131 and Sky Pillar Outside.
// Both doors go SOUTH. The cracked floors and the Wallace scene are on other maps.
export const name = "Sky Pillar Entrance";
export const indoor = true;
export const actors = {};

export default function entrance({ T, root, map, random }) {
  const { abs, min, max, hypot, sin, cos, round, floor, ceil, exp, PI } = Math;
  const tau = 2 * PI;
  const range = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const clamp = (x) => min(1, max(0, x));
  const smooth = T.MathUtils.smoothstep;
  const bell = (x) => exp(-x * x);
  const colors = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), clamp(t));
  const tint = (a, t) => paint(a).clone().multiplyScalar(t);
  const ink = 0x202043,
    slate = 0x403e69,
    basalt = 0x626080,
    jade = 0x167575;
  const night = 0x173457,
    seaGlass = 0x65d9bd,
    copper = 0xa35332;
  const gold = 0xffb449,
    glint = 0xffe898,
    foam = 0xaffff2;
  const tide = -0.86;

  // Indexed rings are wound east to south. Share the normals of the rolled
  // edges, but keep the cut faces of the relief and its gold fillets sharp.
  const pos = [],
    rgb = [],
    indices = [];
  function v(x, y, z, color, light = 1) {
    const c = paint(color);
    rgb.push(c.r * light, c.g * light, c.b * light);
    return pos.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => indices.push(a, b, c);
  const quad = (a, b, c, d) => indices.push(a, b, d, b, c, d);
  function band(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      quad(a[i], b[i], b[j], a[j]);
    }
  }
  function cap(r, center) {
    for (let i = 0; i < r.length; i++) tri(r[i], center, r[(i + 1) % r.length]);
  }
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.87 });
  function finish(label, kind = 0) {
    // Compute the normal field before splitting at the compiler's 5-tile
    // boundaries. In particular there should be no seam in the sea.
    const source = new T.BufferGeometry();
    source.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    source.setIndex(indices);
    source.computeVertexNormals();
    const normal = source.attributes.normal.array;
    const bins = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const a = 3 * indices[i],
        b = 3 * indices[i + 1],
        c = 3 * indices[i + 2];
      const cell = (k) => max(-1, min(3, floor((pos[a + k] + pos[b + k] + pos[c + k] + 1.5) / 15)));
      const key = cell(0) + ":" + cell(2);
      if (!bins.has(key)) bins.set(key, { p: [], n: [], c: [], ix: [], ids: new Map() });
      const dst = bins.get(key);
      for (let j = i; j < i + 3; j++) {
        const id = indices[j];
        if (!dst.ids.has(id)) {
          dst.ids.set(id, dst.p.length / 3);
          for (let k = 3 * id; k < 3 * id + 3; k++) {
            dst.p.push(pos[k]);
            dst.n.push(normal[k]);
            dst.c.push(rgb[k]);
          }
        }
        dst.ix.push(dst.ids.get(id));
      }
    }
    for (const { p, n, c, ix } of bins.values()) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      g.setIndex(ix);
      const mesh = new T.Mesh(g, material);
      mesh.name = label;
      mesh.userData.fieldMaterial = kind;
      mesh.castShadow = kind !== 6;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
    pos.length = rgb.length = indices.length = 0;
  }

  const open = (x, z) => x >= 0 && z >= 0 && x < map.width && z < map.height && !map.solid(x, z);
  const apron = [],
    stairs = [],
    shore = [];
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (!open(x, z)) continue;
      apron.push([x, z]);
      if (map.tile(x, z) === 0x204) stairs.push({ x, z });
      for (const [dx, dz] of [
        [0, 1],
        [-1, 0],
        [0, -1],
        [1, 0],
      ])
        if (!open(x + dx, z + dz)) shore.push([x + dx * 0.5, z + dz * 0.5, dx, dz]);
    }
  const special = [...stairs, ...map.warps];
  function distance(x, z, inside) {
    let d = 2.5;
    for (let j = round(z) - 3; j <= round(z) + 3; j++)
      for (let i = round(x) - 3; i <= round(x) + 3; i++) {
        if (open(i, j) !== inside) continue;
        d = min(d, hypot(max(0, abs(i - x) - 0.5), max(0, abs(j - z) - 0.5)));
      }
    return d;
  }
  // The worn strip rounds the elbow of the causeway in one continuous arc.
  function wear(x, z) {
    const u = x - 8,
      w = z - 5.36;
    const d = w > 0 ? x - 6 : u < 0 ? 2 - hypot(u, w) : z - 3.36;
    return abs(d + 0.09 * sin(3 * x + 1.56 * z) + 0.052 * cos(7 * z - 1.7 * x));
  }
  function stoneColor(x, z) {
    const edge = distance(x, z, false);
    const wash = sin(2.46 * x + z) * cos(3.3 * z - 0.9 * x) + 0.37 * sin(11 * x - 7 * z);
    const track = wear(x, z) + wash * 0.12;
    const ray = sin(3.8 * z + 1.41 * x + 0.64 * sin(5 * x - z));
    const c = mix(0x9d8877, 0xe9b97e, 1 - smooth(track, 0.24, 1.58));
    c.lerp(paint(0x5a8466), smooth(track, 0.75, 1.95) * (0.7 + 0.29 * wash));
    c.lerp(paint(0x364762), 0.66 * (1 - smooth(edge + 0.04 * wash, 0.01, 0.43)));
    return c.multiplyScalar((0.81 + 0.18 * smooth(edge, 0, 0.65)) * (0.98 + 0.08 * wash + 0.15 * ray));
  }
  const drift = (x, z) => [x + 0.026 * cos(5 * z + 3 * x), z + 0.024 * sin(4 * x - 6 * z)];
  const grid = new Map(),
    sub = 6;
  function ground(i, j) {
    const id = i + j * 256;
    if (!grid.has(id)) {
      const [x, z] = drift(i / sub - 0.5, j / sub - 0.5);
      grid.set(id, v(x, -0.014 + range(-0.005, 0.005), z, stoneColor(x, z), range(0.91, 1.1)));
    }
    return grid.get(id);
  }
  for (const [x, z] of apron) {
    for (let i = x * sub; i < (x + 1) * sub; i++)
      for (let j = z * sub; j < (z + 1) * sub; j++)
        quad(ground(i, j), ground(i, j + 1), ground(i + 1, j + 1), ground(i + 1, j));
  }

  // Split the paving along the bisectors of scattered stones. The bevels
  // erode into fine ochre aggregate instead of following the ROM grid.
  const seeds = [];
  for (let i = 0; i < 920; i++) {
    const [a, b] = pick(apron);
    const x = a + range(-0.5, 0.5),
      z = b + range(-0.5, 0.5);
    if (seeds.every(([u, w]) => hypot(u - x, (w - z) * 1.3) > 0.34)) seeds.push([x, z]);
  }
  for (const [x, z] of seeds) {
    const d = distance(x, z, false);
    if (d < 0.14 || special.some((p) => hypot(p.x - x, p.z - z) < 0.81)) continue;
    if (random() < 0.07 + 0.35 * smooth(wear(x, z), 0.6, 1.65)) continue;
    let poly = [
      [-0.5, -0.4],
      [0.5, -0.4],
      [0.5, 0.4],
      [-0.5, 0.4],
    ];
    for (const [a, b] of seeds) {
      const dx = a - x,
        dz = (b - z) * 1.52;
      const limit = (dx * dx + (b - z) * dz) * 0.5;
      if (!limit || limit > 0.68) continue;
      const clipped = [];
      for (let i = 0; i < poly.length; i++) {
        const [u, w] = poly[i],
          [s, t] = poly[(i + 1) % poly.length];
        const h = u * dx + w * dz - limit,
          k = s * dx + t * dz - limit;
        if (h <= 0) clipped.push([u, w]);
        if (h * k < 0) clipped.push([u + ((s - u) * h) / (h - k), w + ((t - w) * h) / (h - k)]);
      }
      poly = clipped;
    }
    const c = stoneColor(x, z).multiplyScalar(range(0.88, 1.22));
    const scale = range(0.79, 0.978),
      y = range(-0.003, 0.005);
    const corners = poly.map(([u, w]) => {
      const s = min(scale, (d - 0.035) / hypot(u, w));
      return [u * s, w * s, range(0.9, 1.11)];
    });
    // Coalesce slivers before packing the bevel at 768 steps per tile.
    const ring = corners.filter(([u, w], i) => {
      const [a, b] = corners[(i + 1) % corners.length];
      return hypot(u - a, w - b) > 0.007;
    });
    if (ring.length < 3) continue;
    const foot = ring.map(([u, w]) => v(x + u, -0.022, z + w, c, 0.54));
    const top = ring.map(([u, w, l]) => v(x + u * 0.89, y, z + w * 0.89, c, l));
    band(foot, top);
    cap(top, v(x, y + 0.003, z, c, 1.05));
  }
  finish("Sun-worn limestone", 6);

  // A cutting tool for the stair treads and the broken lip of the sea wall.
  function slab(x, y, z, rx, rz, depth, angle, base, top) {
    const outline = [
      [-0.78, -1],
      [0.82, -1],
      [1, -0.64],
      [1, 0.71],
      [0.73, 1],
      [-0.8, 1],
      [-1, 0.63],
      [-1, -0.72],
    ];
    const cs = cos(angle),
      sn = sin(angle);
    const ring = (s, h, c) =>
      outline.map(([u, w]) =>
        v(
          x + s * (cs * u * rx - sn * w * rz),
          y + h,
          z + s * (sn * u * rx + cs * w * rz),
          c,
          range(0.9, 1.06),
        ),
      );
    const rim = ring(1, -min(depth * 0.52, 0.058), mix(base, top, 0.46));
    const face = ring(0.89, 0, top);
    band(ring(0.95, -depth, base), rim);
    band(rim, face);
    cap(face, v(x, y + 0.004, z, top));
  }

  // Sea wall faces are extruded from exposed sides only, including the
  // narrow rock spur at (9,6). The dark undercut meets an aqua tide line.
  for (const [x, z, dx, dz] of shore) {
    let prev;
    for (let i = 0; i <= sub; i++) {
      const t = 0.5 - i / sub;
      const [u, w] = drift(x + dz * t, z - dx * t);
      const f = 0.04 * sin(u * 9 + w * 5),
        taper = min(1, i, sub - i);
      const strip = [
        [-1.22, 0.15, 0x164158],
        [-0.8, 0.095 + f, 0x257477],
        [-0.61, -0.03 + f, ink],
        [-0.24, 0.035 + f, 0x555371],
        [-0.1, 0.068 + f, 0x728084],
        [-0.007, 0, stoneColor(u, w)],
      ].map(([y, r, c]) => v(u + dx * r * taper, y, w + dz * r * taper, c));
      if (prev) for (let j = 1; j < strip.length; j++) quad(prev[j - 1], prev[j], strip[j], strip[j - 1]);
      prev = strip;
    }
    if (special.some((p) => abs(p.x - x) < 0.6 && abs(p.z - z) < 0.65)) continue;
    const length = range(0.28, 0.49);
    if (random() < 0.84)
      slab(
        x,
        0.078 + random() * 0.095,
        z,
        dz ? length : 0.13,
        dz ? 0.13 : length,
        0.29,
        range(-0.11, 0.11),
        slate,
        pick([0x829683, 0x92947a, 0x53857c, 0xb1ab87]),
      );
  }

  // Use the same sun and eight wind points in the paving, the sanctuary
  // and the cut brass around the lanterns. Local +h faces out of the dial.
  function frame(x, y, z, s = 1, tilt = 0, depth = 1) {
    const sn = sin(tilt),
      cs = cos(tilt);
    return (u, h, w, c, l) =>
      v(x + u * s, y + (h * depth * cs - w * sn) * s, z + (w * cs + h * depth * sn) * s, c, l);
  }
  function turn(at, n, profile, angle = 0) {
    let prev;
    for (const [r, h, c] of profile) {
      if (!r) {
        cap(prev, at(0, h, 0, c));
        break;
      }
      const ring = Array.from({ length: n }, (_, i) => {
        const a = angle + (tau * i) / n;
        return at(r * cos(a), h, r * sin(a), c, 0.95 + 0.05 * cos(3 * a));
      });
      if (prev) band(prev, ring);
      prev = ring;
    }
  }
  // A folded, lozenge-shaped ray. The seam catches the sun on one facet.
  function ray(at, a, r1, r2, w, h, rise, c, d) {
    const u = cos(a),
      t = sin(a),
      mid = r1 + (r2 - r1) * 0.36;
    const p = (r, b, y, k) => at(r * u - b * t, y, r * t + b * u, k);
    const outline = [p(r1, 0, h, d), p(mid, -w, h, c), p(r2, 0, h, c), p(mid, w, h, d)];
    cap(outline, p(mid, 0, h + rise, glint));
  }
  function compass(at, wall) {
    turn(at, 48, [
      [1.03, -0.36, ink],
      [1.055, -0.16, slate],
      [1, 0.04, jade],
      [0.95, 0.068, seaGlass],
      [0.91, 0.07, night],
      [0.87, 0.09, gold],
      [0.845, 0.11, glint],
      [0.815, 0.068, copper],
      [0.71, 0.066, night],
      [0.68, 0.087, gold],
      [0.65, 0.09, 0x143b56],
      [0.3, 0.087, jade],
      [0, 0.086, night],
    ]);
    for (let i = 0; i < 32; i++) {
      const a = (tau * i) / 32;
      if (i % 4 === 0) {
        ray(at, a, 0.09, i % 8 === 0 ? 0.904 : 0.661, 0.102, 0.114, 0.086, gold, copper);
        if (wall) ray(at, a, 0.927, 1.19, 0.078, 0.079, 0.106, glint, copper);
      } else if (i % 2 === 0) {
        ray(at, a, 0.31, 0.52, 0.047, 0.105, 0.047, seaGlass, jade);
      }
      ray(at, a, 0.714, 0.808, 0.026, 0.094, 0.028, gold, 0xde8034);
    }
    turn(at, 16, [
      [0.305, 0.115, night],
      [0.282, 0.191, copper],
      [0.264, 0.227, glint],
      [0.225, 0.227, gold],
      [0.196, 0.213, ink],
      [0.171, 0.271, 0x20b49f],
      [0.09, 0.308, foam],
      [0, 0.344, seaGlass],
    ]);
  }
  compass(frame(6.28, 0.012, 8.87, 1.04, 0, 0.045), false);
  const crest = frame(10.14, 1.76, 0.91, 1.34, 1.21);
  compass(crest, true);
  // Fluted basalt backing. Each rib ends in a gilded point above the dial.
  for (let i = -4; i <= 4; i++) {
    const a = -PI / 2 + i * 0.258,
      u = cos(a),
      w = sin(a),
      length = 1.96 - 0.164 * abs(i);
    const point = (r, t, h, c) => crest(r * u - t * w, h, r * w + t * u, c);
    const plan = [
      [0.84, -0.115],
      [length - 0.21, -0.143],
      [length, 0],
      [length - 0.21, 0.143],
      [0.84, 0.115],
    ];
    const back = plan.map(([r, t]) => point(r, t, -0.68, ink));
    const bevel = plan.map(([r, t]) => point(r, t, -0.248, night));
    const front = plan.map(([r, t]) => point(r, t * 0.78, -0.19, i % 2 ? 0x357c79 : 0x386679));
    band(back, bevel);
    band(bevel, front);
    cap(front, point(length - 0.22, 0, -0.148, jade));
    ray(crest, a, length - 0.453, length - 0.025, 0.049, -0.141, 0.036, gold, copper);
  }
  // A pair of long, feathered bronze scrolls running out along the rock.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const at = (u, h, w, c) => crest(s * (0.75 + u), h, w + 0.12 + 0.23 * i, c);
      const L = 1.54 - 0.21 * i,
        b = -0.88 + 0.17 * i;
      const ring = [
        [0, 0.1],
        [0.16, -0.22],
        [0.66, -0.29],
        [L, b],
        [L - 0.22, b + 0.34],
        [0.7, -0.004],
        [0.31, 0.18],
      ];
      if (s < 0) ring.reverse();
      const foot = ring.map(([u, w]) => at(u, -0.33, w, night));
      const edge = ring.map(([u, w], j) => at(u, 0.012, w, j % 3 === 0 ? gold : jade));
      band(foot, edge);
      cap(edge, at(0.69, 0.154, -0.138, seaGlass));
    }
    const scroll = (u, h, w, c) => crest(s * 1.51 + u, h, w + 0.443, c);
    turn(scroll, 18, [
      [0.292, -0.39, ink],
      [0.285, 0.028, jade],
      [0.243, 0.12, gold],
      [0.188, 0.15, copper],
      [0.156, 0.15, night],
      [0.118, 0.19, seaGlass],
      [0, 0.245, 0x13a99a],
    ]);
  }

  for (const { x, z } of stairs) {
    for (let i = -2; i <= 2; i++) {
      const shade = i % 2 ? 0xc3ad83 : 0xe1c18a;
      slab(x, 0.016 - i * 0.008, z + i * 0.204, 0.507, 0.106, 0.086, 0, slate, shade);
    }
    for (const s of [-1, 1]) {
      slab(x + s * 0.523, 0.082, z, 0.08, 0.55, 0.24, 0, night, jade);
      for (const w of [-0.37, 0.37]) slab(x + s * 0.523, 0.105, z + w, 0.083, 0.063, 0.043, 0, copper, glint);
    }
  }

  function lamp(x, y, z, s) {
    const at = frame(x, y, z, s);
    turn(
      at,
      8,
      [
        [0.324, -0.64, night],
        [0.332, 0.077, slate],
        [0.3, 0.148, 0x749087],
        [0.227, 0.18, jade],
        [0.215, 0.296, night],
        [0.255, 0.335, copper],
        [0.246, 0.387, gold],
        [0.152, 0.42, glint],
        [0.136, 0.57, tint(0xffb336, 1.9)],
        [0.117, 0.66, tint(glint, 2.3)],
        [0.209, 0.69, copper],
        [0.231, 0.73, gold],
        [0.17, 0.764, jade],
        [0.07, 0.86, night],
        [0.053, 0.938, gold],
        [0, 1.012, glint],
      ],
      PI / 8,
    );
    for (let i = 0; i < 4; i++) {
      const a = (tau * (i + 0.5)) / 4;
      const p = (u, h, w, c) => at(u + 0.143 * cos(a), h, w + 0.143 * sin(a), c);
      turn(p, 4, [
        [0.024, 0.381, copper],
        [0.019, 0.69, gold],
      ]);
    }
  }
  // Leave the crown of the sea gate on the far side of the descending
  // steps. From the south the inside of the arch is visible below the key.
  function gate(x, z, inlay) {
    const stone = [0x31647b, 0x3a7779, 0x476e81, 0x507d88, 0x33908a];
    for (const s of [-1, 1]) {
      slab(x + s * 0.833, 0.12, z, 0.28, 0.33, 1.39, 0, night, basalt);
      slab(x + s * 0.838, 0.186, z, 0.305, 0.345, 0.174, 0, copper, gold);
    }
    for (let i = 0; i < 11; i++) {
      // Salt has stripped the outer glaze from the windward shoulders.
      const wear = 0.5 + 0.5 * sin(i * 4.3 + x);
      const r = i === 5 ? 1.154 : 1.077 - 0.092 * wear;
      const lo = (PI * (i + 0.012)) / 11,
        hi = (PI * (i + 0.988)) / 11;
      const at = (a, r, w, c) => v(x + r * cos(a), 0.152 + r * sin(a), z + w, c);
      const edge = (radius, w, c) => [at(lo, radius, w, c), at(hi, radius, w, c)];
      const c = stone[i % 5],
        top = mix(c, seaGlass, 0.67 - 0.41 * wear);
      // The crown is seen from above. Cut a channel into the stone
      // behind the raised bronze rib and roll the lip towards the sea.
      const key = i === 5;
      const profile = [
        edge(0.6, -0.274, night),
        edge(r - 0.078, -0.27, slate),
        edge(r - 0.012, -0.213, top),
        edge(r, -0.161, key ? gold : c),
        edge(r - 0.037, -0.128, night),
        edge(r - 0.025, -0.096, jade),
        edge(r + 0.018, -0.071, key ? glint : top),
        edge(r + 0.014, -0.03, key ? inlay : jade),
        edge(r - 0.014, 0.017, key ? inlay : c),
        edge(r - 0.007, 0.132, key ? inlay : top),
        edge(r, 0.17, top),
        edge(r - 0.071, 0.25, i === 5 ? gold : c),
        edge(0.732, 0.25, c),
        edge(0.68, 0.267, gold),
        edge(0.633, 0.267, glint),
        edge(0.58, 0.221, copper),
        edge(0.58, -0.191, ink),
      ];
      for (let j = 0; j < profile.length; j++) {
        const [a, b] = profile[j],
          [u, w] = profile[(j + 1) % profile.length];
        quad(a, b, w, u);
      }
      for (const k of [0, 1]) {
        const side = profile.map((row) => row[k]);
        cap(k ? side : side.reverse(), at(k ? hi : lo, 0.819, 0, night));
      }
    }
    const keystone = frame(x, 0.994, z + 0.273, 0.289, PI / 2);
    turn(keystone, 4, [
      [1, -0.23, copper],
      [1, 0.04, glint],
      [0.76, 0.16, gold],
      [0.64, 0.19, night],
      [0.57, 0.22, jade],
      [0, 0.48, seaGlass],
    ]);
  }
  for (const { x, z, to } of map.warps) {
    // Only the last landing is playable. Beyond it the stair disappears
    // into the cliff. Keep the jambs low on the camera side of the player.
    for (let i = 0; i < 7; i++) {
      const y = i ? -0.135 * i : 0.01;
      slab(
        x,
        y,
        z + 0.303 + i * 0.307,
        0.554,
        0.17,
        0.26,
        0,
        ink,
        mix(0xf4c778, 0x28637a, smooth(i, 0, 3)).lerp(paint(night), smooth(i, 3, 6)),
      );
    }
    for (const s of [-1, 1]) {
      slab(x + s * 0.837, 0.125, z + 1.21, 0.299, 0.82, 1.28, 0, slate, 0x4b827b);
      slab(x + s * 0.64, 0.168, z + 1.14, 0.078, 0.78, 0.188, 0, night, jade);
      lamp(x + s * 0.888, 0.13, z + 0.899, 0.83);
    }
    const at = frame(x, 0.017, z);
    const color = to === "24.78" ? jade : night;
    for (const s of [-1, 1]) {
      const edge = (u, w, y, c) => at(s * u, y, w, c);
      const chevron = [
        edge(0, -0.118, 0, color),
        edge(0.38, -0.302, 0, color),
        edge(0.314, 0.043, 0, color),
        edge(0, 0.331, 0, color),
      ];
      quad(...(s > 0 ? chevron.reverse() : chevron));
      const stripe = [
        edge(0, 0.227, 0.007, gold),
        edge(0.263, 0.001, 0.007, glint),
        edge(0.29, -0.154, 0.007, glint),
        edge(0, 0.052, 0.007, gold),
      ];
      quad(...(s > 0 ? stripe : stripe.reverse()));
    }
    gate(x, z + 2.363, color);
  }
  // Keep the cutaway below the sight line from the lowest part of a rider
  // to the indoor camera, especially on the south bank of the upper path.
  function headroom(x, z) {
    let h = 7;
    for (let j = round(z) - 6; j <= round(z); j++)
      for (let i = round(x) - 2; i <= round(x) + 2; i++) {
        if (!open(i, j)) continue;
        const side = max(0, abs(x - i) - 0.38);
        h = min(h, 0.09 + max(0, z - j - 0.24) * 1.02 + side * 2.38 + max(0, j - z - 0.1) * 4);
      }
    return h;
  }
  const ledges = [],
    shoals = [];
  function bluff(x, z, rx, rz, h, lean = 0, green = true) {
    const n = 8 + floor(random() * 3),
      seed = random() * tau;
    const outline = Array.from({ length: n }, (_, i) => {
      const a = seed + (tau * (i + range(-0.17, 0.17))) / n,
        r = range(0.87, 1.13);
      const u = cos(a) * r,
        w = sin(a) * r;
      return { u, w, f: range(0.73, 1.19), s: range(-0.065, 0.065) + u * 0.026 + w * 0.035 };
    });
    const rock = pick([0x535484, 0x474a73, 0x50547b, 0x455870, 0x4b5979]);
    const crown = green ? pick([0x569241, 0x73a645, 0x528b52, 0x80a649]) : 0x677b93;
    const base = tide - 0.57,
      height = h - base,
      bevel = min(0.24, height * 0.15);
    const side = mix(rock, 0x3d8787, 0.42);
    let prev;
    function layer(y, r, c, fracture = 0) {
      const row = outline.map(({ u, w, f, s }, i) => {
        const offset = fracture * cos(seed + 4 * i);
        const a = x + u * (r + offset) * rx,
          b = z + w * (r + offset) * rz + lean * clamp((y - base) / height);
        const top = min(headroom(a, b) * (0.92 + 0.067 * cos(seed)), h + s * min(3, height));
        const py = base + (top - base) * clamp((y - base) / height + fracture * s * 4);
        // Broken bands of reflected sea colour follow the low facets.
        const wash = bell((py - tide - 0.55) / 0.7) * (0.21 + 0.14 * sin(a * 2.7 + b + py * 4));
        return v(a, py, b, mix(c, 0x35c6c1, wash), f * (1 + 0.1 * u + offset));
      });
      if (prev) band(prev, row);
      prev = row;
    }
    layer(base, 1.14, night);
    layer(tide + 0.047, 1.04, 0x207887);
    layer(tide + 0.16, 0.98, 0x254361);
    if (height > 1.51) {
      const seam = max(tide + 0.33, base + height * range(0.43, 0.6));
      layer(seam - 0.099, 0.91, rock, 0.089);
      layer(seam, 0.94, mix(rock, 0x8e8594, 0.52), 0.089);
      layer(seam + 0.081, 0.88, mix(ink, rock, 0.4), 0.089);
      if (height > 3.4) {
        layer(seam + 0.51, 0.857, rock, -0.091);
        layer(h - 0.57, 0.929, mix(rock, basalt, 0.41), -0.054);
      }
    }
    layer(h - 1.65 * bevel, 0.9, rock);
    layer(h - bevel, 0.97, green ? 0x2d6458 : side);
    layer(h - 0.18 * bevel, 0.88, green ? 0x50805a : 0x627288);
    layer(h, 0.695, crown, 0.047);
    const y = min(h + 0.031, headroom(x, z + lean) * (0.92 + 0.067 * cos(seed)));
    cap(prev, v(x, y, z + lean, crown, 1.19));
    if (green) ledges.push({ x, z: z + lean, y, rx, rz });
    shoals.push([x, z, rx, rz]);
  }

  // The rear wall pitches away from the disc. Broken stacks at the sides
  // frame windows of open water instead of enclosing the walk in a trench.
  for (let i = 0; i < 15; i++) {
    const x = i * 1.92 - 3.3;
    bluff(x, -3.35 + range(-0.59, 0.39), range(1.8, 2.34), range(1.52, 2.15), range(3.2, 6.8), -0.98, false);
  }
  for (const [x, z, rx, rz, h, lean, green] of [
    [10.1, -0.48, 3.15, 1.86, 3.98, -1.69, false],
    [8.3, 0.25, 1.08, 1.03, 3.59, -1.45],
    [11.96, 0.28, 1.04, 1.06, 3.8, -1.47],
    [10.14, 0.85, 1.51, 0.63, 0.55, -0.27],
    [8.51, 0.86, 1, 0.54, 0.86, -0.24],
    [11.84, 0.86, 1, 0.59, 0.72, -0.31],
    [7.61, 0.13, 0.88, 1.17, 2.23, -0.7],
    [12.72, 0.14, 0.86, 1.2, 2.36, -0.9],
    [5.98, -0.92, 1.47, 1.25, 2.6, -0.55],
    [14.19, -0.78, 1.62, 1.22, 3.01, -0.54],
    [4.71, 0.04, 1.13, 1.53, 3.69, -0.37],
    [3.74, 2, 0.74, 1.36, 2.04, -0.32],
    [4.04, 3.05, 0.55, 0.49, 0.64],
    [15.86, 0.26, 1.29, 1.55, 4.01, -0.42],
    [15.8, 2, 1.06, 1.63, 1.95, -0.42],
    [16.09, 3.24, 0.83, 0.96, 1.17],
    [16.4, 4.45, 0.94, 0.94, 0.52],
    [3.03, 4.7, 0.64, 1.14, 1.49],
    [2.87, 6.03, 1.28, 0.68, 0.97],
    [3.99, 6.52, 0.75, 0.67, 0.42],
    [4, 7.56, 0.72, 1, 0.82],
    [3.33, 10.66, 1.08, 0.83, 0.53],
    [3.86, 11.26, 0.89, 0.76, 0.72],
    [3.83, 12.15, 0.76, 0.64, 0.47],
    [8.92, 11.29, 1.25, 0.82, 0.73],
    [9.6, 10.56, 1.1, 1.07, 1.16],
    [9.43, 8.16, 0.99, 0.86, 1.06],
    [8.36, 6.91, 0.78, 0.64, 0.25],
    [10.48, 6.37, 0.98, 1.21, 0.77],
    [11.76, 5.42, 1.14, 0.84, 0.54],
    [12.28, 6.13, 1.04, 0.94, 1.24],
    [15.96, 5.95, 1.29, 1.27, 0.94],
    [16.81, 7.22, 1.42, 0.96, 1.63],
    [4.23, 17.52, 1.12, 0.69, 0.52],
    [3.17, 16.5, 1.43, 1.31, 1.41],
    [7.91, 17.37, 1.28, 1.36, 0.65],
    [8.75, 16.52, 0.91, 1.23, 1.29],
    [4.64, 18.43, 0.68, 0.765, 1.07],
    [7.23, 18.26, 0.69, 0.91, 1.26],
    [12.95, 6.56, 0.61, 0.75, 1.1],
    [15.09, 6.69, 0.66, 0.84, 1.14],
    [2.03, 1.43, 1.72, 2.36, 4.74],
    [1.03, 3.24, 1.14, 1.46, 2.97],
    [0.67, 7.1, 1.67, 1.83, 2.78],
    [0.54, 10.69, 1.29, 1.52, 1.91],
    [1.75, 11.81, 0.91, 1.56, 1.47],
    [0.32, 14.06, 1.59, 2.02, 3.6],
    [1.41, 16, 1.06, 1.54, 1.83],
    [2.11, 18.82, 1.92, 1.74, 2.01],
    [18.71, 2.68, 2.05, 2.77, 3.37],
    [18.59, 6.64, 1.52, 1.84, 2.08],
    [14.5, 10.37, 1.84, 1.46, 2.22],
    [13.23, 9.79, 0.97, 1.14, 1.35],
    [12.44, 11.33, 1.26, 1.63, 1.95],
    [12.97, 15.72, 1.73, 1.95, 1.18],
    [10.93, 17.91, 1.26, 1.63, 2.6],
    [8.89, 19.2, 1.67, 1.73, 1.79],
  ])
    bluff(x, z, rx, rz, h, lean, green);
  for (const x of [-1.91, 20.39])
    for (let i = 0; i < 9; i++)
      bluff(x + range(-0.64, 0.95), i * 2.64, range(1.6, 2.3), range(1.9, 2.5), range(2.4, 5), 0, false);

  // Talus, lichen cushions and exposed stacks have a common angular grain.
  function rock(x, y, z, rx, h, rz, base, top, n = 6) {
    const a = random() * tau,
      low = [],
      mid = [],
      high = [];
    for (let i = 0; i < n; i++) {
      const t = a + (tau * (i + range(-0.13, 0.13))) / n;
      const u = rx * cos(t),
        w = rz * sin(t),
        f = range(0.76, 1.16);
      low.push(v(x + u * 0.97, y - 0.33 * h, z + w * 0.97, base, 0.68));
      mid.push(v(x + u * f, y + h * range(0.24, 0.5), z + w * f, base, f));
      high.push(v(x + u * f * 0.69, y + h * range(0.77, 0.98), z + w * f * 0.69, top, f));
    }
    band(low, mid);
    band(mid, high);
    cap(high, v(x, y + h, z, top, 1.13));
  }
  for (let i = 0; i < 215; i++) {
    const [x, z, rx, rz] = pick(shoals);
    const a = random() * tau,
      u = x + rx * cos(a),
      w = z + rz * sin(a);
    const s = range(0.13, 0.53);
    if (distance(u, w, true) < s * 0.92 || w < 0 || u < 0 || u > 18) continue;
    rock(
      u,
      tide - 0.134,
      w,
      s,
      range(0.35, 1.67) * s + 0.15,
      s * 0.79,
      pick([ink, night, 0x354672]),
      pick([0x397878, 0x49668a, 0x588a75]),
    );
  }
  // Shallows. The cool contact band follows both the actual cliff edges
  // and the eroded stacks, opening out into indigo in the deeper channels.
  function waterShade(x, z) {
    let d = distance(x, z, true);
    for (const [u, w, rx, rz] of shoals) {
      if (abs(x - u) > rx + 2.6 || abs(z - w) > rz + 2.6) continue;
      d = min(d, (hypot((x - u) / rx, (z - w) / rz) - 0.93) * min(rx, rz));
    }
    const ripple = cos(x * 2.9 + z * 9 + 1.6 * sin(x * 1.75)) + sin(3 * x - z * 6);
    d += 0.072 * ripple;
    const c = mix(0x1ecac2, 0x126ab2, smooth(d, 0.1, 1.38));
    c.lerp(paint(0x152558), smooth(d, 1.28, 2.48));
    c.lerp(paint(0x123755), 0.74 * (1 - smooth(d, -0.21, 0.2)));
    const ray = sin(x * 1.5 + z * 2.78 + 0.33 * ripple);
    return c.multiplyScalar(0.9 + 0.14 * ripple + 0.25 * ray);
  }
  const X = [-19, -8, -4],
    Z = [-22, -8, -4];
  for (let i = 0; i <= 65; i++) X.push(-2 + i * 0.36);
  for (let i = 0; i <= 88; i++) Z.push(-2 + i * 0.27);
  X.push(25, 29, 37);
  Z.push(25, 31);
  let last;
  for (const z of Z) {
    const row = X.map((x) => {
      const u = x + range(-0.11, 0.11),
        w = z + range(-0.076, 0.076);
      return v(u, tide + range(-0.009, 0.008), w, waterShade(u, w));
    });
    if (last) for (let j = 1; j < X.length; j++) quad(last[j - 1], row[j - 1], row[j], last[j]);
    last = row;
  }

  // Broken tapered ribbons for backwash, highlights and the rings below
  // each spill. The two banks of a stroke have different reflected light.
  function breaker(x, z, rx, rz, a, sweep, width, c, y = tide + 0.026) {
    let prev;
    const n = max(4, ceil(abs(sweep) * max(rx, rz) * 6));
    const seed = random() * tau;
    for (let i = 0; i <= n; i++) {
      const f = i / n,
        t = a + sweep * f;
      const w = width * (0.08 + 0.92 * sin(PI * f)) * (0.93 + 0.19 * cos(3 * t + seed));
      const u = x + rx * cos(t),
        b = z + rz * sin(t) + 0.022 * sin(f * 10 + seed);
      const inner = v(u - w * cos(t), y, b - w * sin(t), c, 0.69);
      const outer = v(u + w * cos(t), y + 0.008, b + w * sin(t), c, 1.13);
      if (prev) quad(prev[0], inner, outer, prev[1]);
      prev = [inner, outer];
    }
  }
  for (const [x, z, rx, rz] of shoals) {
    if (x < -0.5 || x > 18 || z < -0.5 || z > 19) continue;
    for (let i = 0; i < 4; i++) {
      const s = 1.025 + random() * 0.27;
      breaker(
        x,
        z,
        rx * s,
        rz * s,
        (i * PI) / 2 + random(),
        range(0.49, 1.49),
        range(0.018, 0.052),
        i % 2 ? foam : 0x48e2df,
      );
    }
  }
  for (const [x, z, dx, dz] of shore) {
    for (let i = 0; i < 2; i++) {
      const r = range(0.18, 0.39),
        a = Math.atan2(dz, dx);
      const u = x + dx * (r - 0.61),
        w = z + dz * (r - 0.61);
      breaker(
        u,
        w,
        0.63,
        0.63,
        a - range(0.19, 0.83),
        range(0.37, 1.37),
        range(0.017, 0.04),
        i === 0 ? foam : 0x6bf4df,
        tide + 0.038,
      );
    }
  }
  for (let i = 0; i < 750; i++) {
    const x = range(-2, 21),
      z = range(-1, 21);
    if (open(round(x), round(z))) continue;
    const rx = range(0.087, 0.43),
      rz = range(0.013, 0.041),
      y = tide + 0.016;
    const c = pick([0x44aaa9, 0x7dfbef, 0x2db4cf, 0x46d9d4, foam]);
    quad(
      v(x - rx, y, z, c, 0.64),
      v(x, y, z + rz, c),
      v(x + rx, y, z - 0.041, c, 0.69),
      v(x + 0.018, y, z - rz, c, 1.09),
    );
  }

  // Convex lip, accelerating ribbons, then a wide fan of white water.
  // The local forward direction is turned away from the axis of the walk.
  function cascade(x, y, z, angle, width, reach) {
    const cs = cos(angle),
      sn = sin(angle);
    const place = (u, w) => [x + u * cs + w * sn, z + w * cs - u * sn];
    const [cx, cz] = place(0, reach);
    // Pool held in a shallow cleft at the lip.
    const [px, pz] = place(0, -width * 0.303);
    rock(px, y - 0.185, pz, width * 0.584, 0.177, width * 0.544, night, 0x31c4cc, 10);
    for (let i = 0; i < 11; i++) {
      const a = range(1.08, tau - 1.08);
      const [u, w] = place(width * 0.73 * sin(a), width * 0.6 * cos(a));
      const r = range(0.16, 0.34);
      rock(u, y - 0.192, w, r, r + range(0.05, 0.31), r * 0.86, slate, pick([0x5a8564, 0x437b69, 0x73a159]));
    }
    function stream(u, f, offset, c, l) {
      const forward = reach * (1.48 * f - 0.48 * f * f) + 0.014 * cos(u * 41 + f) + offset;
      const spread = 1 - 0.24 * sin(PI * f) + 0.092 * f;
      const [dx, dz] = place(u * spread + 0.023 * sin(7 * f), forward);
      return v(dx, y - (y - tide - 0.053) * f * f * f + offset * (1 - f), dz, c, l);
    }
    let last;
    for (let j = 0; j <= 12; j++) {
      const f = j / 11.85,
        row = [];
      const c = mix(0x169ab9, 0x95fff0, 0.07 + 0.62 * bell((f - 0.2) * 5) + 0.91 * smooth(f, 0.68, 1));
      for (let i = 0; i <= 14; i++)
        row.push(stream(width * (i / 14 - 0.5), f, 0, c, 0.98 + 0.23 * cos(i * 3.23 + f * 4)));
      if (last) for (let i = 1; i < row.length; i++) quad(last[i - 1], row[i - 1], row[i], last[i]);
      last = row;
    }
    for (let i = 0; i < 14; i++) {
      const begin = range(0.017, 0.73),
        end = min(0.986, begin + range(0.16, 0.57)),
        r = range(0.008, 0.033);
      let prev;
      for (let j = 0; j <= 6; j++) {
        const f = begin + ((end - begin) * j) / 6,
          s = max(0.002, r * sin((j * PI) / 6)),
          u = width * ((i + 0.5) / 14 - 0.5);
        const a = stream(u - s, f, 0.019, foam, 0.89),
          b = stream(u + s, f, 0.019, foam, 1.37);
        if (prev) quad(prev[0], a, b, prev[1]);
        prev = [a, b];
      }
    }
    for (let i = 0; i < 9; i++) {
      const r = width * range(0.5, 0.97);
      breaker(cx, cz, r, 0.65 * r, i * 2, range(0.84, 2.16), range(0.037, 0.065), foam, tide + 0.05);
    }
    for (let i = 0; i < 27; i++) {
      const a = range(0, tau),
        d = random() ** 0.72,
        r = range(0.062, 0.22) * (1 - 0.44 * d);
      const [u, w] = place(cos(a) * d * width * 0.68, reach + sin(a) * d * 0.34);
      rock(u, tide - 0.026, w, r, r * 1.56, 0.89 * r, 0x56e2da, tint(foam, 1.42), 5);
      if (i % 2 === 0) {
        const [dx, dz] = place(cos(a) * d * width * 0.69, reach + sin(a) * 0.42);
        const size = range(0.021, 0.049);
        const drop = frame(dx, tide + range(0.16, 0.48), dz, size);
        turn(drop, 4, [
          [0.53, -0.8, seaGlass],
          [1, 0, foam],
          [0, 1.64, foam],
        ]);
      }
    }
  }
  cascade(6.07, 2.78, -0.57, 0.016, 1.06, 1.57);
  cascade(14.16, 3.2, -0.53, -0.092, 1.15, 1.56);
  cascade(1.71, 3.03, 7.59, 0.89, 1.09, 1.14);
  cascade(1.17, 3.82, 13.89, 1.42, 1.18, 1.59);
  cascade(11.65, 2.15, 12.07, -0.63, 1.05, 1.11);

  // Remains of the outer colonnade. A high-water stain, flutes, and a
  // course of glazed tiles survive on the stumps as well as the tall shafts.
  function pillar(x, z, h, r, broken) {
    const at = frame(x, 0, z, r, 0, 1 / r);
    const n = 12;
    turn(at, n, [
      [1.36, -1.31, night],
      [1.34, -0.66, 0x207477],
      [1.06, -0.53, night],
      [1.055, -0.26, basalt],
      [0.89, -0.17, 0x508e86],
      [0.805, h - 0.29, slate],
    ]);
    const flutes = [];
    for (let i = 0; i < 24; i++) {
      const a = (i * tau) / 24,
        r = i % 2 ? 0.815 : 0.936;
      const y = broken ? h - 0.06 + 0.26 * cos(a) + range(-0.09, 0.09) : h - 0.24;
      flutes.push([r * cos(a), r * sin(a), y]);
    }
    const cut = flutes.map(([u, w, y], i) => at(u, y, w, i % 2 ? jade : 0x8a9a89));
    band(
      flutes.map(([u, w], i) => at(u * 1.12, -0.24, w * 1.12, i % 2 ? night : 0x3f6371)),
      cut,
    );
    if (broken) {
      cap(cut, at(0, h - 0.063, 0, 0x607c64));
      ledges.push({ x, z, y: h, rx: r, rz: r });
    } else {
      turn(at, n, [
        [0.88, h - 0.38, night],
        [1.07, h - 0.31, gold],
        [0.975, h - 0.26, copper],
        [1.03, h - 0.052, jade],
        [1.164, h - 0.018, glint],
        [1.27, h + 0.054, night],
        [1.32, h + 0.11, jade],
        [1.21, h + 0.18, 0x80c5a3],
        [0.89, h + 0.18, night],
        [0.765, h + 0.226, gold],
        [0, h + 0.236, jade],
      ]);
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) * tau) / n;
        const p = (u, y, d, c) => at(d * cos(a) - u * sin(a), y, d * sin(a) + u * cos(a), c);
        const rim = [
          p(0.17, h - 0.156, 0.99, gold),
          p(0, h - 0.26, 0.99, copper),
          p(-0.17, h - 0.156, 0.99, gold),
          p(0, h - 0.052, 0.99, glint),
        ];
        cap(rim.reverse(), p(0, h - 0.156, 1.088, glint));
      }
      lamp(x, h + 0.23, z, 0.93);
    }
    breaker(x, z, r * 1.48, r * 1.48, 0.23, 4.69, 0.043, foam, tide + 0.061);
  }
  pillar(3.32, 13.24, 1.66, 0.49, false);
  pillar(8.86, 13.52, 0.86, 0.542, true);
  pillar(10.22, 14.54, 1.91, 0.565, false);
  pillar(3.28, 9.04, 0.32, 0.36, true);
  pillar(11.46, 7.92, 1.29, 0.47, true);
  pillar(1.23, 5.14, 2.37, 0.59, false);
  pillar(17.04, 4.97, 2.45, 0.52, false);
  pillar(17.97, 9.29, 0.83, 0.66, true);
  pillar(9.91, 20.03, 1.15, 0.79, true);
  for (const { x, z } of stairs)
    for (const s of [-1, 1]) {
      const u = x + s * 0.926;
      const at = frame(u, 0, z, 0.79);
      turn(at, 8, [
        [0.44, -1.4, night],
        [0.43, -0.18, jade],
        [0.385, -0.083, night],
        [0.41, 0.01, basalt],
        [0.37, 0.081, 0x81a78b],
        [0.31, 0.127, night],
        [0.28, 0.304, jade],
        [0.356, 0.34, gold],
        [0.346, 0.404, copper],
        [0.25, 0.445, night],
        [0.22, 0.514, 0x2a9d8f],
        [0.116, 0.677, seaGlass],
        [0, 0.761, glint],
      ]);
    }
  finish("Sanctuary of the winds");

  // Root the cliff gardens on the final chipped and sloping surfaces,
  // including the snapped columns. Keep the silhouettes off the stairs.
  const down = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0));
  function surface(x, z) {
    down.ray.origin.set(x, 8, z);
    return down.intersectObjects(root.children, false)[0]?.point.y ?? tide;
  }
  const fern = [0x417a23, 0x66b943, 0x97ce41, 0xc5dd4f, 0x49a449];
  const mint = [0x269464, 0x68cd7a, 0x34b38b, 0x91d66a];
  const azalea = [0xff6035, 0xff9260, 0xffb929, 0xffdb59, 0xfff2bb];
  function flower(x, y, z, r, c) {
    const at = frame(x, y, z, r, range(0.21, 0.91));
    const mid = at(0, 0, 0, 0xc44a21);
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5 + 0.37;
      const leaf = (b, t, h, k) => at(t * cos(a + b), h, t * sin(a + b), k);
      quad(
        mid,
        leaf(0.54, 0.73, 0.12, c),
        leaf(0, 1, 0.41, mix(c, 0xfff9b4, 0.29)),
        leaf(-0.54, 0.73, 0.12, c),
      );
    }
    turn(at, 5, [
      [0.32, 0, 0xf78318],
      [0, 0.53, glint],
    ]);
  }
  function fan(x, y, z, s, palette, flowers = false) {
    // Even the most horizontal blades must clear a foot on the rim tile.
    const dx = abs(x - round(x)),
      dz = abs(z - round(z));
    if (open(round(x), round(z))) s = min(s, max(0.05, (max(dx, dz) - 0.31) * 0.81));
    const count = range(6, 10),
      base = random() * tau;
    const origin = v(x, y - 0.058, z, 0x184748);
    for (let i = 0; i < count; i++) {
      const a = base + i * 2.4,
        sn = sin(a),
        cs = cos(a);
      const len = s * range(0.53, 1.12),
        reach = len * (0.97 - (0.5 * i) / count);
      const high = len * (0.42 + (0.62 * i) / count),
        width = len * range(0.105, 0.259);
      const c = pick(palette);
      const p = (t, u, h, color, light) =>
        v(
          x + reach * t * cs - u * width * sn,
          y + h * high,
          z + reach * t * sn + u * width * cs,
          color,
          light,
        );
      const blade = p(0.42, 0, 0.79, c),
        a1 = p(0.54, 1, 0.57, c, 0.65),
        a2 = p(0.54, -1, 0.52, c, 0.81);
      const end = p(1, 0.19, 0.42 + (0.51 * i) / count, mix(c, glint, 0.27));
      tri(origin, a1, blade);
      tri(origin, blade, a2);
      tri(blade, a1, end);
      tri(blade, end, a2);
      if (flowers && i % 4 === 0) {
        const x1 = x + reach * 0.43 * cs,
          z1 = z + reach * 0.43 * sn,
          y1 = y + high * 0.83;
        tri(origin, p(0.11, 0.41, 0.37, 0x6aa642), v(x1, y1, z1, 0x52944b));
        flower(x1, y1, z1, len * range(0.17, 0.26), pick(azalea));
      }
    }
  }

  // Ivy descends in alternating pairs, the new shoots picking up light
  // reflected from the sea, older leaves going blue under the overhang.
  function vine(x, y, z, length, r) {
    const phase = random() * tau,
      n = ceil(length / (r * 1.49));
    let prev;
    for (let j = 0; j <= n; j++) {
      const f = j / n,
        u = x + 0.09 * sin(phase + f * 6.4),
        h = y - length * f;
      const w = z + 0.19 * sin(min(1, f * 3) * 1.57) + 0.038 * sin(j * 0.76);
      const a = v(u - 0.016, h, w, 0x1b6654),
        b = v(u + 0.016, h, w, 0x7a994e);
      if (prev) quad(prev[0], a, b, prev[1]);
      prev = [a, b];
      const s = j % 2 ? 1 : -1,
        size = r * range(0.92, 1.64) * (1 - 0.53 * f);
      const c = pick(f < 0.48 ? fern : mint);
      const leaves = [
        v(u, h, w, 0x1a5f4e),
        v(u + s * 0.11 * size, h - size * 0.87, w + 0.035, c, 0.69),
        v(u + s * size * 1.23, h - 1.65 * size, w + 0.084, c),
        v(u + s * size, h - 0.23 * size, w + 0.041, c, 0.89),
      ];
      cap(s === 1 ? leaves.reverse() : leaves, v(u + s * size * 0.58, h - size * 0.75, w + 0.098, c, 1.14));
    }
  }

  for (const { x, y, z, rx, rz } of ledges) {
    const d = min(rx, rz);
    const count = ceil(3.85 * d) + 1;
    for (let j = 0; j < count; j++) {
      const a = range(0, tau),
        t = range(0.17, 0.81);
      const u = x + rx * cos(a) * t,
        w = z + rz * sin(a) * t;
      const s = min(0.66, d * 0.69, distance(u, w, true) * 0.92) * range(0.63, 1.19);
      if (s < 0.106 || (w < 1.18 && abs(u - 10.14) < 2.57 && y < 3.4)) continue;
      const h = surface(u, w);
      if (
        h < y - 0.6 ||
        h > y + 0.16 ||
        h + s > headroom(u, w) + 0.45 ||
        map.warps.some((p) => abs(u - p.x) < 1.22 && abs(w - p.z - 0.9) < 0.39)
      )
        continue;
      if (random() < 0.69) rock(u, h - 0.16 * s, w, s * 0.69, s * 0.42, s * 0.57, 0x1f6344, pick(fern));
      fan(u, h, w, s, random() < 0.69 ? fern : mint, random() < 0.33);
    }
    if (d < 0.61 || y < 0.65 || (z < 0 && abs(x - 10) < 2.88)) continue;
    for (let j = 0; j < 3; j++) {
      const u = x + range(-0.57, 0.57) * rx,
        w = z + rz * (0.81 + 0.08 * random());
      const h = surface(u, w);
      if (h < 0.48 || h > y + 0.15 || distance(u, w, true) < 0.24) continue;
      vine(u, h, w, min(h + 0.18, range(0.37, 1.88)), range(0.067, 0.134));
    }
  }

  // A seam of short herbs around the masonry. The wider bunches grow
  // on the seaward side, leaving the full width of the tread at each neck.
  for (const [x, z, dx, dz] of shore) {
    if (special.some((p) => hypot(x - p.x, z - p.z) < 0.88)) continue;
    for (let i = 0; i < 4; i++) {
      const t = range(-0.5, 0.5),
        off = range(-0.045, 0.091);
      const u = x + dz * t + dx * off,
        w = z - dx * t + dz * off;
      const h = surface(u, w);
      if (h < -0.1 || h > 0.25) continue;
      const size = range(0.104, 0.231);
      fan(u, h, w, size, random() < 0.8 ? fern : mint, random() < 0.32);
    }
  }
  // Small drift lines of rounded shingle where the paving is missing.
  for (let i = 0; i < 243; i++) {
    const [a, b] = pick(apron);
    const x = a + range(-0.46, 0.46),
      z = b + range(-0.46, 0.46);
    if (
      special.some((p) => hypot(x - p.x, z - p.z) < 0.71) ||
      hypot(x - 6.28, z - 8.87) < 1.18 ||
      wear(x, z) < random() * 0.93
    )
      continue;
    const edge = distance(x, z, false);
    for (let j = 0; j < 4; j++) {
      const u = x + range(-0.133, 0.133),
        w = z + range(-0.099, 0.099);
      if (!open(round(u), round(w))) continue;
      const r = range(0.02, 0.083),
        h = range(0.008, 0.019);
      const c =
        edge < 0.31 ? pick([0x92ae51, 0x779765, 0x9f936f]) : pick([0xffd990, 0xc39064, 0xeaaa63, 0xf6d393]);
      const n = 5,
        ring = [];
      for (let k = 0; k < n; k++) {
        const a = (k * tau) / n;
        ring.push(v(u + r * cos(a), 0.001, w + r * 0.64 * sin(a), c, 0.7));
      }
      cap(ring, v(u, h, w, c, 1.08));
    }
  }
  // Deep ribs of rock in the cleft above the sanctuary. Keep the far
  // silhouette steep and fractured when the taller phone framing reveals it.
  for (let i = 0; i < 34; i++) {
    const x = range(-2, 20),
      z = range(-5.5, -2.37);
    const r = range(0.36, 1.13),
      h = range(2.41, 5.68);
    rock(
      x,
      1.04,
      z,
      r,
      h,
      r * 0.74,
      mix(0x29345e, 0x476094, clamp((-z - 2.4) * 0.29)),
      mix(pick([0x445883, 0x536489, 0x536685]), 0x83adc3, clamp((-z - 2) * 0.23)),
      7,
    );
  }
  for (const [x, z] of [
    [4.8, -0.37],
    [7.67, -0.65],
    [12.61, -0.77],
    [15.8, -0.44],
    [3.83, 1.71],
    [15.86, 1.51],
    [1.76, 1.63],
    [0.36, 6.73],
    [18.5, 2.57],
    [1.02, 11.87],
  ]) {
    for (let i = 0; i < 6; i++) {
      const u = x + range(-0.42, 0.42),
        w = z + range(-0.42, 0.31);
      const y = surface(u, w),
        r = range(0.106, 0.26);
      if (y < 1.21 || y > 4.93) continue;
      rock(u, y - 0.073, w, r * 1.56, r * 0.97, r, 0x184d49, pick([0x508035, 0x508a4a, 0x77a538]));
      fan(u, y + 0.03, w, range(0.25, 0.54), mint, i % 3 === 1);
      if (i % 2 === 0) vine(u, y, w + 0.19, range(0.65, 1.54), range(0.067, 0.133));
    }
  }
  finish("Hanging gardens");
}
