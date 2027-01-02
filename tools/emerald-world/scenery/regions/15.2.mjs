import center from "./center.mjs";

export const name = "Sootopolis City Pokémon Center 1F";
export const indoor = true;
// Nurse, Gentleman, Woman 5 and the Double-Edge tutor (Woman 1).
// The cartridge supplies their positions, graphics, motion and dialogue.
export const actors = { 1: 4, 2: 8, 3: 7, 4: 4 };

export default function sootopolis({ T, root, map, random }) {
  const { PI, sin, cos, min, max, abs, hypot, exp, sqrt } = Math;
  const tau = 2 * PI,
    half = PI / 2,
    sides = [-1, 1];
  const pick = (a) => a[Math.floor(random() * a.length)];
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
  const ink = 0x17294b,
    deep = 0x143764,
    lapis = 0x174da0,
    blue = 0x197ad1;
  const sea = 0x118fa6,
    pool = 0x31cbd2,
    surf = 0x86efe2,
    foam = 0xe0fff2;
  const bronze = 0xaa5426,
    gold = 0xf3a333,
    gleam = 0xffda72,
    honey = 0xffbb50;
  const wine = 0x98253b,
    poppy = 0xe42f3d,
    coral = 0xff6044,
    blush = 0xff9785;
  const ash = 0x8c6c64,
    buff = 0xd6a774,
    sand = 0xf5d395,
    stone = 0xffe6b7;
  const shell = 0xfff3d8,
    milk = 0xfffdf0,
    pine = 0x185e54,
    green = 0x58a442;
  const sun = new T.Color(2.33, 1.8, 0.79),
    light = new T.Color(1.44, 2.1, 1.99);
  const mid = (map.width - 1) / 2,
    south = map.height - 1;
  const exit = map.warps.filter((w) => w.z === south);
  const door = (exit[0].x + exit[1].x) / 2;
  const nurse = map.events.find((e) => e.id === 1);
  const deskZ = nurse.z + 1;

  // Pull just the fitted equipment for LAYOUT_POKEMON_CENTER_1F from the
  // common centre. Its 2F landing is located by the cartridge warp.
  const kit = new T.Group();
  center(
    { T, root: kit, map, random },
    {
      view: "caldera",
      enamel: lapis,
      lining: pool,
      roof: poppy,
      sky: surf,
      hills: sea,
      bloom: 0xff5387,
    },
  );
  const material = kit.getObjectByName("Storage PC and intake console").material;
  for (const label of [
    "Upstairs • comb plate, steps and handrails",
    "Bookshelf • travel guides",
    "Wall atlas • route pins and leaflets",
    "Restoration bay • six ports",
    "Storage PC and intake console",
  ])
    root.add(kit.getObjectByName(label));
  for (const part of kit.children) part.geometry.dispose();

  // Bake each part of the cutaway as one indexed, opaque colour mesh.
  const xyz = [],
    norm = [],
    rgb = [],
    index = [];
  const frame = new T.Matrix4(),
    v = new T.Vector3(),
    n = new T.Vector3(),
    color = new T.Color();
  function at(x, y, z, draw, pitch = 0, yaw = 0, roll = 0) {
    const parent = frame.clone();
    frame.makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    frame.setPosition(x, y, z).premultiply(parent);
    draw();
    frame.copy(parent);
  }
  function point(x, y, z, nx, ny, nz, c, k = 1) {
    const i = xyz.length / 3;
    v.set(x, y, z).applyMatrix4(frame).toArray(xyz, xyz.length);
    n.set(nx, ny, nz).transformDirection(frame).toArray(norm, norm.length);
    k *= 0.88 + 0.12 * n.y + 0.04 * n.z;
    color.set(c);
    rgb.push(color.r * k, color.g * k, color.b * (0.12 + 0.88 * k));
    return i;
  }
  const quad = (a, b, c, d) => index.push(a, b, c, a, c, d);
  function finish(label) {
    const g = new T.BufferGeometry();
    for (const [key, data] of [
      ["position", xyz],
      ["normal", norm],
      ["color", rgb],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(data, 3));
    g.setIndex(index);
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    xyz.length = norm.length = rgb.length = index.length = 0;
  }
  function join(a, b, count) {
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      quad(a + i, a + j, b + j, b + i);
    }
  }

  // Turn a cross section about Y. Straight lengths between the quarter
  // circles give the counters, stone courses and fittings the same soft lip.
  // Rows give height, radius, pigment, normal elevation and local brightness.
  function turn(x, z, rows, steps = 16, dx = 0, dz = 0) {
    const flat = dx || dz,
      count = flat ? steps + 4 : steps;
    let prev;
    for (const [y, r, c, tilt = 0, value = 1] of rows) {
      const start = xyz.length / 3;
      if (!r) {
        point(x, y, z, 0, 1, 0, c, value);
        for (let i = 0; i < count; i++) index.push(start, prev + i, prev + ((i + 1) % count));
        return;
      }
      for (let i = 0; i < count; i++) {
        const q = Math.floor((i * 4) / count);
        const a = (tau * (flat ? i - q : i)) / steps,
          u = sin(a),
          w = cos(a);
        point(
          x + (q < 2 ? dx : -dx) + r * u,
          y,
          z + (q === 0 || q === 3 ? dz : -dz) + r * w,
          u * cos(tilt),
          sin(tilt),
          w * cos(tilt),
          c,
          value,
        );
      }
      if (prev !== undefined) join(prev, start, count);
      prev = start;
    }
  }
  function block(c, x, y, z, w, h, d, radius = 0.06) {
    const r = min(radius, w * 0.46, d * 0.46),
      b = min(0.042, h * 0.31, r * 0.65);
    const low = y - h / 2,
      top = low + h;
    turn(
      x,
      z,
      [
        [low, r - b, c, -0.91, 0.57],
        [low + b, r, c, 0, 0.8],
        [top - b, r, c],
        [top, r - b, c, half, 1.14],
        [top, 0, c, half, 1.01],
      ],
      r > 0.35 ? 20 : r > 0.11 ? 12 : 4,
      w / 2 - r,
      d / 2 - r,
    );
  }
  function round(c, x, y, z, r, h, steps = 16) {
    const b = min(h * 0.34, r * 0.19, 0.037),
      top = y + h / 2;
    turn(
      x,
      z,
      [
        [top - h, r, c, 0, 0.62],
        [top - b, r, c],
        [top, r - b, c, half, 1.12],
        [top, 0, c, half],
      ],
      steps,
    );
  }
  const dial = (c, x, y, z, r, d, steps) => at(x, y, z, () => round(c, 0, 0, 0, r, d, steps), half);
  const unit = new T.BoxGeometry();
  function bar(c, x, y, z, w, h, d) {
    const first = xyz.length / 3,
      { position: pos, normal } = unit.attributes;
    for (let i = 0; i < pos.count; i++)
      point(
        x + pos.getX(i) * w,
        y + pos.getY(i) * h,
        z + pos.getZ(i) * d,
        normal.getX(i),
        normal.getY(i),
        normal.getZ(i),
        c,
        0.93 + 0.21 * pos.getY(i),
      );
    for (const i of unit.index.array) index.push(first + i);
  }
  function stroke(c, x, y, z, u, h, w, d = 0.024) {
    at(x + u / 2, y + h / 2, z, () => bar(c, 0, 0, 0, hypot(u, h) + w * 0.54, w, d), 0, 0, Math.atan2(h, u));
  }
  const sphere = new T.SphereGeometry(1, 10, 6);
  function oval(c, x, y, z, w, h, d) {
    const start = xyz.length / 3,
      pos = sphere.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const a = pos.getX(i),
        b = pos.getY(i),
        t = pos.getZ(i);
      point(x + w * a, y + h * b, z + d * t, a / w, b / h, t / d, c, 0.91 + b * 0.26);
    }
    for (const i of sphere.index.array) index.push(start + i);
  }
  function pipe(c, pts, radius, divisions = 10) {
    const path = new T.CatmullRomCurve3(pts.map((a) => new T.Vector3(...a)));
    const g = new T.TubeGeometry(path, divisions, radius, 6);
    const start = xyz.length / 3,
      { position: pos, normal } = g.attributes;
    for (let i = 0; i < pos.count; i++)
      point(pos.getX(i), pos.getY(i), pos.getZ(i), normal.getX(i), normal.getY(i), normal.getZ(i), c);
    for (const i of g.index.array) index.push(start + i);
    g.dispose();
  }

  // Thin horizontal inlays. Angle zero faces south, increasing toward east.
  function band(c, x, y, z, inner, outer, a = 0, span = tau, steps = 48) {
    const hub = inner ? -1 : point(x, y, z, 0, 1, 0, c, 1.07);
    for (let i = 0; i <= steps; i++) {
      const t = a + (span * i) / steps,
        u = sin(t),
        w = cos(t);
      if (inner) point(x + inner * u, y, z + inner * w, 0, 1, 0, c, 0.83);
      const k = point(x + outer * u, y, z + outer * w, 0, 1, 0, c, 1.03);
      if (i && inner) quad(k - 3, k - 2, k, k - 1);
      else if (i) index.push(hub, k - 1, k);
    }
  }
  function lozenge(c, x, y, z, a, l, w) {
    const dx = l * sin(a),
      dz = l * cos(a),
      u = w * cos(a),
      v = -w * sin(a);
    const k = point(x - dx, y, z - dz, 0, 1, 0, c, 0.79);
    point(x - u, y, z - v, 0, 1, 0, c, 1.19);
    point(x + dx, y, z + dz, 0, 1, 0, c, 1.08);
    point(x + u, y, z + v, 0, 1, 0, c, 0.78);
    quad(k, k + 1, k + 2, k + 3);
  }

  function floor() {
    // The open space beyond the plinth is the field renderer's indoor matte.
    for (const [c, y, w, h, d, r] of [
      [ink, -0.608, 15.08, 0.54, 9.77, 1.16],
      [deep, -0.385, 15.29, 0.26, 9.91, 1.19],
      [gold, -0.275, 15.37, 0.067, 9.98, 1.21],
      [lapis, -0.192, 15.45, 0.13, 10.07, 1.22],
      [buff, -0.107, 15.48, 0.113, 10.08, 1.22],
      [stone, -0.06, 15.4, 0.078, 10.01, 1.2],
      [ash, -0.04, 14.19, 0.068, 9.17, 0.54],
    ])
      block(c, mid, y, 4, w, h, d, r);

    // Sun pours through the divisions of the clerestory onto irregular
    // fitted slabs. Compute contact shade from the ROM's actual blocked cells.
    const solids = [];
    for (let z = 1; z <= south; z++)
      for (let x = 0; x < map.width; x++) if (map.solid(x, z)) solids.push([x, z]);
    function sample(x, z, c, k) {
      let dist = min(x + 0.55, 13.55 - x, z - 1, south + 0.54 - z);
      for (const [a, b] of solids) {
        const dx = abs(x - a),
          dz = abs(z - b);
        if (dx < 2 && dz < 2) dist = min(dist, hypot(max(0, dx - 0.36), max(0, dz - 0.38)));
      }
      const ray = x + z * 0.58,
        glow = (s, w) => exp(-(((ray - s) / w) ** 2));
      const shafts =
        glow(4.32, 0.65) +
        0.76 * glow(5.55, 0.41) +
        glow(11.2, 0.73) +
        0.85 * glow(12.58, 0.43) +
        0.72 * glow(15.6, 0.87);
      const grain = 0.034 * sin(5.2 * x + 1.93 * z) + 0.029 * cos(9.45 * z - x) + 0.038 * random();
      const warm = 0.41 * shafts + 0.045 * cos(z * 1.69 - x * 0.63);
      const ao = 1 - 0.56 * exp(-max(dist, 0) * 3.82);
      return point(x, 0, z, 0, 1, 0, mix(c, 0xfff4ca, shafts * 0.53), k * ao * (0.78 + warm + grain));
    }

    // Clip one cell per stone against its neighbours. Shared, unbroken
    // boundaries at y=0, with a narrow rubbed highlight inside each joint.
    const seeds = [],
      joints = [];
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 10; i++)
        seeds.push([0.2 + 1.4 * i + (random() - 0.5) * 0.98, 1 + j + (random() - 0.5) * 0.75]);
    for (const [id, [x, z]] of seeds.entries()) {
      let rim = [
        [-0.5, 0.5],
        [-0.5, 8.5],
        [13.5, 8.5],
        [13.5, 0.5],
      ];
      for (const [a, b] of seeds) {
        const u = (a - x) * 0.57,
          v = b - z;
        if (!u && !v) continue;
        const side = ([h, k]) => (h - (a + x) / 2) * u + (k - (b + z) / 2) * v;
        const next = [];
        for (let i = 0; i < rim.length; i++) {
          const p = rim[i],
            q = rim[(i + 1) % rim.length],
            s = side(p),
            t = side(q);
          if (s <= 0) next.push(p);
          if (s > 0 !== t > 0)
            next.push([p[0] + ((q[0] - p[0]) * s) / (s - t), p[1] + ((q[1] - p[1]) * s) / (s - t)]);
        }
        rim = next;
      }
      // Neighbouring corners closer than a chip of stone would collapse
      // on the inner rings at the field packer's 1/768 tile precision.
      const corners = new Set();
      for (const p of rim) {
        const joint = joints.find(([a, b]) => hypot(a - p[0], b - p[1]) < 0.012);
        if (!joint) joints.push(p);
        corners.add(joint ?? p);
      }
      rim = [...corners];
      const c = pick([0xffdda0, 0xffdfab, 0xffe1b4, 0xffe9bd, 0xfcd9a4, 0xf6d7ab]);
      const edge = [];
      for (let i = 0; i < rim.length; i++) {
        const [a, b] = rim[i],
          [d, e] = rim[(i + 1) % rim.length];
        const count = Math.ceil(hypot(d - a, e - b) / 0.33);
        for (let j = 0; j < count; j++)
          edge.push([a - x + ((d - a) * j) / count, b - z + ((e - b) * j) / count]);
      }
      const center = sample(x, z, c, 1);
      let prev;
      for (const [r, k] of [
        [0.39, 1],
        [0.72, 1],
        [0.956, 1.05],
        [1, 0.58],
      ]) {
        const start = xyz.length / 3;
        for (const [u, v] of edge) sample(x + r * u, z + r * v, c, k);
        if (prev !== undefined) join(start, prev, edge.length);
        else
          for (let i = 0; i < edge.length; i++)
            index.push(center, start + i, start + ((i + 1) % edge.length));
        prev = start;
      }
      // Broken shell inclusions near the centre of a few of the larger
      // stones. Inherit the sampled daylight so none shine in the shade.
      if (
        id % 3 &&
        map.tile(Math.round(x), Math.round(z)) === 0x202 &&
        (abs(x - mid) > 3.4 || abs(z - 5.76) > 1.92)
      ) {
        const pigment = new T.Color().fromArray(rgb, center * 3);
        const a = id * 2.4;
        for (let j = 0; j < 3; j++) {
          const u = x + 0.147 * sin(a + j * 1.61),
            v = z + 0.091 * cos(a + j * 1.61);
          const len = 0.043 + 0.029 * sin(id * j + 0.47);
          const fleck = (t, side, k) =>
            point(u + t * len, 0.002, v + side * 0.019 + t * 0.017 * sin(a), 0, 1, 0, pigment, k);
          const b = fleck(-1, 0, 0.92);
          fleck(-0.17, 1, 0.62);
          fleck(1, 0.21, 0.84);
          fleck(0.25, -0.74, 1.35);
          quad(b, b + 1, b + 2, b + 3);
        }
      }
    }
    finish("Caldera limestone • fitted flagstones and clerestory light");
  }

  // A shell and enamel roundel across the original four by four ball motif.
  // The white crests of the waves spiral from deep water into the gold rim.
  function mosaic() {
    const x = mid,
      z = 5.76;
    band(bronze, x, 0.002, z, 0, 1.772, 0, tau, 80);
    band(gleam, x, 0.004, z, 1.676, 1.731, 0, tau, 80);
    band(deep, x, 0.004, z, 1.286, 1.676, 0, tau, 80);
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16;
      for (const [jewel, c] of [blue, surf, foam].entries()) {
        for (let j = 0; j <= 8; j++) {
          const t = j / 8,
            b = a + (t * tau) / 16,
            u = sin(b),
            v = cos(b);
          const r = 1.32 + 0.18 * (1 - t) ** 2;
          const ridge = (k) => r + 0.006 * k + [0, 0.128, 0.192, 0.226][k] * sin(PI * t);
          const p = ridge(jewel),
            q = ridge(jewel + 1);
          const k = point(x + p * u, 0.006, z + p * v, 0, 1, 0, c, 0.8);
          point(x + q * u, 0.006, z + q * v, 0, 1, 0, c, 1.17);
          if (j) quad(k - 2, k - 1, k + 1, k);
        }
      }
      const b = a + 0.087;
      lozenge(gleam, x + 1.561 * sin(b), 0.008, z + 1.561 * cos(b), b, 0.067, 0.048);
    }
    band(gleam, x, 0.005, z, 1.214, 1.312, 0, tau, 72);
    band(ink, x, 0.006, z, 0, 1.227, 0, tau, 72);
    for (let i = 0; i < 24; i++) {
      const a = (i * tau) / 24;
      const c = i < 6 || i >= 18 ? [shell, 0xffdfae] : [coral, 0xf34c3d];
      band(c[i % 2], x, 0.008, z, 0, 1.145, a, tau / 24, 4);
    }
    band(0xffae65, x, 0.01, z, 1.024, 1.066, PI + 0.22, 1.13, 16);
    band(milk, x, 0.01, z, 1.024, 1.066, 0.27, 0.96, 16);
    bar(ink, x, 0.01, z, 2.36, 0.004, 0.158);
    band(ink, x, 0.014, z, 0, 0.423);
    band(shell, x, 0.016, z, 0, 0.322);
    band(gold, x, 0.018, z, 0.207, 0.242);
    for (const s of sides) {
      for (let j = -3; j <= 3; j++) {
        const a = s * (half + j * 0.193),
          r = 2.124 + 0.157 * cos(j * 0.94);
        lozenge(gold, x + r * sin(a), 0.002, z + r * cos(a), a, r - 1.821, 0.134);
        lozenge(j % 2 ? sea : lapis, x + r * sin(a), 0.004, z + r * cos(a), a, (r - 1.821) * 0.8, 0.089);
      }
      for (let i = 0; i < 3; i++)
        band(i ? gold : sea, x + s * (2.941 + i * 0.21), 0.004, z, 0, 0.093 - i * 0.023, 0, tau, 12);
    }

    // Walkable seat graphics include the tutor's starting position.
    for (let b = 2; b <= south; b++)
      for (let a = 0; a < map.width; a++) {
        const tile = map.tile(a, b);
        if (tile !== 0x226 && tile !== 0x234) continue;
        const c = tile === 0x226 ? poppy : gold;
        block(bronze, a, -0.015, b, 0.855, 0.037, 0.795, 0.235);
        block(shell, a, -0.012, b, 0.791, 0.038, 0.728, 0.216);
        block(c, a, -0.009, b, 0.703, 0.04, 0.649, 0.183);
        for (const s of sides)
          for (const t of sides)
            band(tile === 0x226 ? wine : bronze, a + s * 0.16, 0.014, b + t * 0.137, 0, 0.034, 0, tau, 8);
        lozenge(gleam, a, 0.014, b, 0, 0.089, 0.074);
      }
    finish("Hall • wave mosaic and six inset seats");
  }

  function threshold() {
    block(wine, door, -0.022, south + 0.04, 2.07, 0.051, 0.998, 0.108);
    block(coral, door, -0.019, south + 0.04, 1.955, 0.054, 0.905, 0.095);
    block(poppy, door, -0.016, south + 0.04, 1.811, 0.055, 0.806, 0.086);
    for (const s of sides) {
      for (const u of [0.756, 0.83]) bar(gleam, door + s * u, 0.014, 8.04, 0.032, 0.004, 0.82);
      for (let i = -2; i <= 2; i++) lozenge(honey, door + s * 0.61, 0.014, 8.04 + i * 0.15, 0, 0.067, 0.048);
      for (let j = 0; j < 2; j++)
        at(
          door + s * 0.163,
          0.014,
          8.005 + j * 0.216,
          () => bar(j ? shell : gleam, 0, 0, 0, 0.422, 0.005, 0.104),
          0,
          s * 0.54,
        );
    }
    for (let j = 0; j < 3; j++) {
      const w = 2.26 + j * 0.248,
        z = 8.723 + j * 0.299,
        top = -0.029 - j * 0.159;
      block(buff, door, top - 0.273, z, w, 0.529, 0.52, 0.162);
      block(shell, door, top - 0.041, z, w + 0.066, 0.093, 0.54, 0.178);
      bar(gold, door, top + 0.006, z + 0.163, w - 0.271, 0.006, 0.052);
      bar(lapis, door, top - 0.102, z + 0.26, w - 0.259, 0.036, 0.026);
    }
    finish("South • paired city doors and worn marble steps");
  }

  // Hand-thrown ware. The wave is part of the pot's surface, with the
  // shoulder and throat picking up two narrow reflections of the windows.
  function amphora(x, y, z, size, handles = true) {
    const count = size > 0.75 ? 32 : 24;
    const rows = [
      [0, 0.215, ink, 0],
      [0.065, 0.235, lapis, 0.18],
      [0.094, 0.222, gleam, 0.24],
      [0.127, 0.206, gold, -0.76],
      [0.196, 0.294, deep, -0.79],
      [0.296, 0.364, lapis, -0.48],
      [0.345, 0.38, blue, -0.24],
      [0.368, 0.384, shell, -0.14],
      [0.397, 0.388, surf, -0.07],
      [0.469, 0.395, sea, 0, 0.041],
      [0.495, 0.394, milk, 0.05, 0.041],
      [0.531, 0.389, blue, 0.16, 0.041],
      [0.606, 0.373, lapis, 0.34],
      [0.632, 0.362, gleam, 0.44],
      [0.656, 0.347, milk, 0.59],
      [0.679, 0.327, lapis, 0.78],
      [0.707, 0.286, blue, 1.04, 0.014],
      [0.718, 0.266, foam, 1.04, 0.014],
      [0.747, 0.223, lapis, 1.04],
      [0.805, 0.191, deep, 0.24],
      [0.854, 0.201, pool, -0.21],
      [0.879, 0.248, gold, -0.71],
      [0.921, 0.259, gleam, 0.36],
      [0.949, 0.241, shell, 1.28],
      [0.94, 0.195, blue, 2.32],
      [0.843, 0.18, ink, PI],
    ];
    let prev;
    for (const [h, r, c, slope, wave = 0] of rows) {
      const start = xyz.length / 3;
      for (let i = 0; i < count; i++) {
        const a = (tau * i) / count,
          u = sin(a),
          v = cos(a);
        const waveY = wave * sin(6 * a + h * 10);
        const reflection =
          (0.66 * exp(-((u + 0.324) ** 2) * 132) + 0.37 * exp(-((u - 0.66) ** 2) * 138)) *
          max(v, 0) *
          max(0, sin(h * 5.37 - 1.91));
        point(
          x + r * size * u,
          y + (h + waveY) * size,
          z + r * size * v,
          u * cos(slope),
          sin(slope),
          v * cos(slope),
          mix(c, light, reflection),
          0.8 + 0.32 * h + u * 0.11,
        );
      }
      if (prev !== undefined) join(prev, start, count);
      prev = start;
    }
    band(ink, x, y + 0.847 * size, z, 0, 0.186 * size, 0, tau, count);
    if (handles)
      for (const s of sides) {
        const points = [
          [0.21, 0.853],
          [0.394, 0.924],
          [0.511, 0.816],
          [0.482, 0.697],
          [0.345, 0.622],
        ];
        pipe(
          lapis,
          points.map(([u, h]) => [x + u * size * s, y + h * size, z]),
          0.046 * size,
          9,
        );
        dial(gold, x + s * 0.394 * size, y + 0.924 * size, z + 0.027 * size, 0.057 * size, 0.052 * size, 8);
      }
  }

  // Curved, folded leaves, dark at the throat and translucent at the tips.
  function leaf(x, y, z, a, l, w, rise, arch, c) {
    const u = sin(a),
      v = cos(a);
    function vertex(t, side, lift, k) {
      const slope = (rise + 4 * arch * (1 - 2 * t)) / l;
      return point(
        x + l * t * u + v * w * side,
        y + rise * t + arch * 4 * t * (1 - t) + lift,
        z + l * t * v - u * w * side,
        -slope * u + 0.57 * v * side,
        1,
        -slope * v - 0.57 * u * side,
        c,
        k,
      );
    }
    const base = vertex(0, 0, 0, 0.36);
    let prev;
    for (const [t, f] of [
      [0.28, 0.76],
      [0.57, 1],
      [0.81, 0.63],
    ]) {
      const left = vertex(t, -f, 0, 0.47 + t * 0.71);
      vertex(t, 0, w * 0.48 * f, 0.85 + t * 0.78);
      vertex(t, f, 0, 0.71 + t * 0.57);
      if (prev === undefined) index.push(base, left, left + 1, base, left + 1, left + 2);
      else for (let i = 0; i < 2; i++) quad(prev + i, left + i, left + i + 1, prev + i + 1);
      prev = left;
    }
    const tip = vertex(1, 0, 0, 1.31);
    index.push(prev, tip, prev + 1, prev + 1, tip, prev + 2);
  }
  function bloom(x, y, z, r, c) {
    at(
      x,
      y,
      z,
      () => {
        for (let i = 0; i < 5; i++) {
          const a = (tau * i) / 5,
            u = sin(a),
            v = cos(a);
          const p = (l, w, h, k) =>
            point(
              r * (u * l + v * w),
              h * r,
              r * (v * l - u * w),
              0.48 * u + w * v,
              1,
              0.48 * v - w * u,
              c,
              k,
            );
          const b = p(0, 0, 0, 0.44);
          p(0.544, -0.38, 0.298, 0.89);
          p(0.918, -0.27, 0.427, 1.14);
          p(1.05, 0.098, 0.391, 1.31);
          p(0.677, 0.414, 0.274, 1.19);
          p(0.565, 0, 0.106, 1.04);
          for (let j = 0; j < 5; j++) index.push(b + 5, b + j, b + ((j + 1) % 5));
        }
        turn(
          0,
          0,
          [
            [0.043 * r, 0.251 * r, honey, 0.47],
            [0.322 * r, 0, gleam],
          ],
          7,
        );
      },
      0.49 + random() * 0.61,
      random() - 0.5,
      random() * tau,
    );
  }
  function spray(x, y, z, r, flowers = 4) {
    const phase = random() * tau;
    for (let j = 0; j < 16; j++) {
      const a = phase + j * 2.4,
        t = j / 16;
      leaf(
        x,
        y,
        z,
        a,
        r * (1.06 - 0.49 * t) * (0.89 + random() * 0.35),
        r * (0.141 + random() * 0.128),
        r * (t * 1.32 - 0.46),
        r * (0.42 + 0.189 * random()),
        pick(t < 0.35 ? [pine, 0x328650, green] : [0x97c831, 0x70b742, 0x47a452, 0xadd837]),
      );
    }
    for (let j = 0; j < flowers; j++) {
      const a = phase + j * 2.39,
        l = j ? (0.39 + 0.32 * random()) * r : 0;
      const h = y + (0.972 - (0.47 * l) / r) * r;
      const u = x + sin(a) * l,
        v = z + cos(a) * l;
      bloom(u, h, v, r * (j ? 0.298 : 0.383), pick([0xff4272, 0xf3296c, coral, blush, milk]));
    }
  }
  function lamp(x, y, z, r) {
    turn(
      x,
      z,
      [
        [y, r, bronze],
        [y + r * 0.32, r * 1.04, gold, 0.34],
        [y + r * 0.47, r * 0.74, deep, 0.34],
        [y + r * 0.63, r * 0.86, honey],
        [y + r * 1.26, r * 0.96, sun, 0.32],
        [y + r * 1.77, r * 0.57, milk, 0.81],
        [y + r * 1.84, r * 0.63, gold],
        [y + r * 2.04, r * 0.37, gleam, 0.88],
        [y + r * 2.2, 0, gold],
      ],
      10,
    );
  }

  function parapet(s) {
    const x = mid + s * 7.266;
    // The cutout lies wholly west of the escalator comb plate. Keep the
    // two walkable rows either side of it free, even at their outside ends.
    const runs =
      s < 0
        ? [
            [0.24, 5.31],
            [6.69, 8.39],
          ]
        : [[0.24, 8.39]];
    for (const [a, b] of runs) {
      const z = (a + b) / 2,
        d = b - a;
      block(buff, x, 0.111, z, 0.591, 0.34, d, 0.105);
      block(lapis, x, 0.273, z, 0.61, 0.125, d, 0.118);
      block(stone, x, 0.386, z, 0.625, 0.14, d, 0.141);
      block(gold, x - s * 0.199, 0.462, z, 0.046, 0.019, d - 0.21);
      for (let k = a + 0.21; k < b - 0.132; k += 1.435) {
        block(shell, x, 0.255, k, 0.692, 0.56, 0.297, 0.086);
        block(blue, x, 0.54, k, 0.71, 0.09, 0.331, 0.094);
      }
      for (let k = max(a + 0.368, 2.88); k < b - 0.14; k += 0.584)
        spray(x + 0.132 * s, 0.43, k, 0.347 + random() * 0.127, random() < 0.4 ? 0 : 3);
    }
    for (let i = 0; i < 3; i++) {
      const h = [2.47, 1.68, 0.96][i],
        z = 1.226 + i * 0.531;
      block(stone, x, h / 2, z, 0.606, h, 0.686, 0.13);
      block(gold, x, h - 0.074, z, 0.65, 0.079, 0.731, 0.142);
      block(lapis, x, h, z, 0.718, 0.114, 0.746, 0.155);
      spray(x, h + 0.036, z, 0.382, 3);
    }

    const u = mid + 4.025 * s;
    block(buff, u, 0.027, 8.732, 5.81, 0.18, 0.459, 0.162);
    block(lapis, u, 0.124, 8.732, 5.785, 0.084, 0.44, 0.17);
    block(shell, u, 0.192, 8.741, 5.822, 0.092, 0.474, 0.179);
    bar(gold, u, 0.242, 8.68, 5.57, 0.012, 0.043);
    for (const dist of [1.291, 4.12, 6.649]) {
      const a = mid + s * dist;
      block(stone, a, 0.127, 8.733, 0.446, 0.338, 0.503, 0.08);
      block(lapis, a, 0.295, 8.733, 0.468, 0.071, 0.524, 0.093);
      if (dist === 1.291) lamp(a, 0.33, 8.733, 0.177);
      else lozenge(gleam, a, 0.336, 8.733, 0, 0.184, 0.155);
    }
    // These two corners are the only blocked tiles on the entrance row.
    const pot = mid + s * 6.55;
    amphora(pot, 0, 8.028, 0.964);
    spray(pot, 0.891, 8.028, 0.435, 6);
    finish(s < 0 ? "West • oleander and urn" : "East • oleander and urn");
  }

  // Elliptical archivolts. Each section sweeps from the inside reveal
  // across the face and over the rounded crown to the back of the wall.
  function vault(x, y, rx, ry, rows, start = 0, span = PI, steps = 40) {
    let prev;
    for (const [r, z, c, slope, k = 1] of rows) {
      const base = xyz.length / 3;
      for (let j = 0; j <= steps; j++) {
        const a = start + (span * j) / steps,
          u = cos(a),
          v = sin(a);
        const h = sin(slope) / hypot(ry * u, rx * v);
        const i = point(x + u * (rx + r), y + v * (ry + r), z, ry * u * h, rx * v * h, cos(slope), c, k);
        if (j && prev !== undefined) quad(prev + j - 1, i - 1, i, prev + j);
      }
      prev = base;
    }
  }

  // Scallop capitals lean back into the tile bed. Each flute rolls
  // over a gilt edge and returns to the masonry behind the shell.
  function shellKey(x, y, size) {
    at(
      x,
      y,
      1.031,
      () => {
        const back = point(0, 0, -0.134, 0, 0, -1, bronze);
        let prev;
        for (const [r, depth, c, tilt] of [
          [0.06, 0, deep, -0.6],
          [0.29, 0.08, sea, -0.3],
          [0.72, 0.092, surf, 0.07],
          [0.89, 0.067, milk, 0.3],
          [0.91, 0.066, bronze, 0.31],
          [0.97, 0.073, gleam, 0.12],
          [1, 0.049, gold, 1],
          [1, -0.167, bronze, half],
        ]) {
          const start = xyz.length / 3;
          for (let j = 0; j <= 28; j++) {
            const a = (j / 14 - 1) * 1.13,
              u = sin(a),
              v = cos(a);
            const rib = sin((PI * (j % 4)) / 4);
            const l = size * r * (0.94 + 0.06 * rib - 0.22 * u * u);
            const side = -0.58 * cos((PI * j) / 4) * cos(tilt);
            const k = point(
              1.15 * l * u,
              l * v,
              size * (depth + 0.091 * r * rib),
              u * sin(tilt) + v * side,
              v * sin(tilt) - u * side,
              cos(tilt),
              c,
              0.54 + 0.53 * rib + 0.11 * v,
            );
            if (j && prev !== undefined) quad(prev + j - 1, prev + j, k, k - 1);
          }
          if (prev !== undefined) index.push(back, prev, start, back, start + 28, prev + 28);
          prev = start;
        }
        for (let j = 0; j < 28; j++) index.push(back, prev + j, prev + j + 1);
        dial(bronze, 0, 0, -0.046, size * 0.233, 0.22, 16);
        dial(gleam, 0, 0, 0.061, size * 0.195, 0.061, 16);
        oval(foam, 0, 0, 0.093, size * 0.152, size * 0.152, 0.08);
        oval(light, -0.045, 0.036, 0.155, 0.032, 0.024, 0.022);
      },
      -0.26,
    );
  }

  function arch(x, rx, ry, main = false) {
    const y = 2.11,
      w = main ? 0.459 : 0.352;
    block(stone, x, 1.025, 0.011, 2 * (rx + w), 2.19, 1.182, 0.163);
    // Luminous glass in the opening. Blue falls away to warm sea mist.
    const aquamarine = new T.Color(0.092, 1.22, 1.88);
    const horizon = new T.Color(1.68, 2.26, 1.71);
    for (let i = 0; i <= 40; i++) {
      const a = (i * PI) / 40,
        u = cos(a) * (rx + 0.045),
        v = sin(a) * (ry + 0.035);
      const base = point(x + u, 1.19, 0.613, 0, 0, 1, 0x5adbdc);
      point(x + u, y + v, 0.613, 0, 0, 1, mix(horizon, aquamarine, sin(a)), 1.17);
      if (i) quad(base - 2, base - 1, base + 1, base);
    }
    vault(x, y, rx, ry, [
      [-0.029, 0.47, deep, -half],
      [-0.029, 0.777, blue, -1.43],
      [0.012, 0.827, surf, -0.42],
      [0.055, 0.839, lapis, 0],
      [0.085, 0.856, gleam, 0.37],
      [0.114, 0.857, bronze, 0],
      [0.124, 0.874, ash, 0],
      [w, 0.874, buff, 0.11],
      [w + 0.022, 0.818, shell, 1.26],
      [w + 0.046, 0.788, lapis, half],
      [w + 0.049, 0.631, blue, half],
      [w + 0.026, 0.555, sea, half],
      [w + 0.026, -0.388, lapis, half],
      [w, -0.483, deep, 2.14],
      [0, -0.484, deep, PI],
      [-0.03, -0.42, ink, -half],
      [-0.029, 0.47, ink, -half],
    ]);
    // Convex blue pantiles follow the curve of each vault. Carry the
    // changing tangent into the normals, including the turned-down ends.
    const stones = main ? 19 : 13;
    for (let i = 0; i < stones; i++) {
      const key = i === (stones - 1) / 2;
      const tint = key ? gold : pick([sand, stone, shell]);
      const r = key ? w + 0.074 : w - 0.014;
      vault(
        x,
        y,
        rx,
        ry,
        [
          [0.124, 0.868, ash, -half],
          [0.142, 0.957, tint, -0.43],
          [r - 0.033, 0.959, tint, 0.11, 1.15],
          [r, 0.922, key ? gleam : shell, 1.14],
          [r, 0.856, buff, half],
        ],
        ((i + 0.033) * PI) / stones,
        (0.934 * PI) / stones,
        4,
      );
      const glaze = [0x2361ae, 0x2167b8, 0x2068ba, 0x195cae][i % 4];
      let row;
      for (const [z, h, c, nz] of [
        [-0.483, -0.026, deep, -0.94],
        [-0.421, 0.008, lapis, -0.22],
        [0.493, 0.014, glaze, 0],
        [0.556, 0.024, blue, 0.13],
        [0.624, 0.002, lapis, 0.61],
        [0.701, -0.033, deep, 0.87],
      ]) {
        const start = xyz.length / 3;
        for (let j = 0; j <= 5; j++) {
          const a = ((i + j / 5) * PI) / stones,
            u = cos(a),
            v = sin(a);
          const rib = sin((PI * j) / 5),
            slope = 0.427 * cos((PI * j) / 5);
          const dr = w + 0.018 + h + rib * 0.076;
          const k = point(
            x + u * (rx + dr),
            y + v * (ry + dr),
            z,
            u + v * slope,
            v - u * slope,
            nz,
            c,
            (0.64 + 0.51 * rib) * (0.83 + 0.37 * v + 0.41 * exp(-((u + 0.43) ** 2) * 47) * rib),
          );
          if (j && row !== undefined) quad(row + j - 1, row + j, k, k - 1);
        }
        row = start;
      }
    }
    shellKey(x, y + ry + w - (main ? 0.115 : 0.048), main ? 0.747 : 0.538);
    if (main) {
      // The fanlight's spokes echo the sun on the floor. A turquoise
      // band of glass separates the medical display from the exterior.
      for (let i = 1; i < 12; i++) {
        const a = (PI * i) / 12;
        stroke(i % 2 ? shell : gleam, x, y, 0.687, rx * cos(a), ry * sin(a), 0.056, 0.083);
      }
      for (let r of [0.53, 0.81])
        vault(x, y, rx * r, ry * r, [
          [-0.027, 0.727, shell, 0],
          [0.027, 0.727, gleam, 0],
        ]);
      bar(deep, x, 1.541, 0.708, rx * 2, 1.112, 0.163);
      bar(surf, x, 2.09, 0.736, rx * 2, 0.073, 0.19);
    }
  }

  function vista() {
    // A miniature of the caldera seen over the bookcase. Sea, far rim,
    // white stepped dwellings and round blue roofs on separate depth planes.
    dial(sun, 0.991, 3.013, 0.661, 0.304, 0.059, 28);
    for (const [x, y, w] of [
      [0.669, 2.806, 0.44],
      [2.274, 3.166, 0.383],
      [2.547, 2.896, 0.466],
    ]) {
      oval(milk, x, y, 0.702, w, 0.061, 0.025);
      oval(milk, x - 0.086, y + 0.046, 0.701, w * 0.45, 0.089, 0.026);
    }
    for (let i = 0; i < 19; i++) {
      const x = 0.012 + 0.166 * i,
        h = 0.54 + 0.198 * cos(i * 0.73) + 0.247 * random();
      oval(i % 3 ? 0x53b6c8 : 0x6bb5c1, x, 1.897, 0.716, 0.244, h, 0.033);
    }
    for (const [x, h, w, dome] of [
      [2.721, 0.731, 0.421, true],
      [2.353, 0.551, 0.325, false],
      [0.249, 0.602, 0.362, true],
      [0.594, 0.418, 0.322, false],
      [1.94, 0.324, 0.45, true],
      [0.996, 0.246, 0.382, true],
    ]) {
      const y = 1.89 + h;
      bar(shell, x, y - h / 2, 0.804, w, h, 0.105);
      if (dome) oval(blue, x, y, 0.81, w * 0.48, w * 0.45, 0.086);
      bar(stone, x, y, 0.891, w * 1.09, 0.047, 0.063);
      for (const s of sides) bar(sea, x + 0.218 * w * s, y - 0.133, 0.863, 0.063, 0.122, 0.024);
    }
    bar(pool, 1.5, 1.624, 0.918, 3.393, 0.691, 0.069);
    for (let i = 0; i < 24; i++) {
      const x = 0.079 + 2.821 * random();
      bar(i % 3 ? foam : sea, x, 1.5 + 0.426 * random(), 0.961, 0.056 + 0.25 * random(), 0.021, 0.013);
    }
    for (const s of sides) {
      const x = 1.5 + s * 0.627;
      bar(shell, x, 2.362, 0.978, 0.061, 2.267, 0.087);
      bar(gold, x, 2.391, 1.025, 0.025, 2.15, 0.018);
    }
    // Return the stone sill to the planter. The narrow bay at (1,1)
    // beside the two interactive bookcase tiles is also solid.
    block(buff, 1.151, 0.626, 0.942, 0.621, 1.261, 0.714, 0.089);
    block(lapis, 1.151, 0.155, 0.988, 0.643, 0.133, 0.749, 0.103);
    block(stone, 2.162, 1.356, 1.116, 2.674, 0.114, 0.69, 0.117);
    block(lapis, 2.162, 1.308, 1.169, 2.657, 0.061, 0.618, 0.089);
    amphora(1.18, 1.413, 1.168, 0.478, false);
  }

  function masonry() {
    arch(1.5, 1.682, 1.517);
    arch(mid, 2.609, 2.102, true);
    arch(11.5, 1.682, 1.517);
    vista();
    // Glazed clock above the two map interactions, pin on the eastern sea.
    dial(deep, 11.57, 3.28, 0.789, 0.418, 0.213, 32);
    dial(gold, 11.57, 3.28, 0.902, 0.378, 0.066, 32);
    dial(shell, 11.57, 3.28, 0.95, 0.322, 0.045, 32);
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12;
      dial(lapis, 11.57 + 0.268 * cos(a), 3.28 + 0.268 * sin(a), 0.977, j % 3 ? 0.014 : 0.027, 0.016, 8);
    }
    stroke(ink, 11.57, 3.28, 0.99, 0.108, 0.18, 0.035);
    stroke(ink, 11.57, 3.28, 0.99, -0.149, 0.054, 0.041);
    dial(poppy, 11.57, 3.28, 1.02, 0.046, 0.036);
    dial(shell, 12.186, 1.91, 1.156, 0.116, 0.056);
    oval(poppy, 12.186, 1.91, 1.203, 0.079, 0.079, 0.05);

    for (const x of [-0.496, 3.5, 9.5, 13.496]) {
      const outer = x < 0 || x > 13;
      block(stone, x, 1.205, 0.246, 0.673, 2.46, 1.601, 0.201);
      for (const [y, h, w, c] of [
        [0.257, 0.533, 0.659, sand],
        [0.58, 0.124, 0.704, lapis],
        [1.304, 1.379, 0.546, shell],
        [1.96, 0.089, 0.605, gold],
        [2.078, 0.165, 0.684, lapis],
        [2.214, 0.146, 0.722, shell],
        [2.302, 0.062, 0.741, gleam],
      ])
        block(c, x, y, 0.865, w, h, 0.573, 0.159);
      for (const s of [-1, 0, 1]) bar(buff, x + s * 0.133, 1.327, 1.149, 0.047, 1.19, 0.024);
      if (outer) {
        amphora(x, 2.331, 0.677, 0.91);
        spray(x, 3.161, 0.677, 0.596, 6);
      } else lamp(x, 2.333, 0.87, 0.309);
      for (let j = 0; j < (outer ? 3 : 2); j++) {
        const u = x + (x < mid ? 1 : -1) * (0.18 + 0.29 * j);
        spray(u, 2.358 + j * 0.52, 0.195, 0.46 - j * 0.053, 3);
      }
    }
    finish("Arcade • caldera view, tide clock and fanlight");
  }

  function pulse() {
    // Pitch the enamel toward the indoor camera. A bright ECG is visible
    // above the live nurse and the six sockets even on the final approach.
    at(
      6.63,
      2.892,
      1.133,
      () => {
        for (const [c, z, w, h, d] of [
          [wine, 0, 4.978, 1.068, 0.324],
          [coral, 0.136, 4.929, 0.959, 0.14],
          [gleam, 0.203, 4.759, 0.818, 0.095],
          [ink, 0.245, 4.65, 0.738, 0.091],
          [0x116078, 0.286, 4.512, 0.65, 0.056],
        ])
          at(0, 0, z, () => block(c, 0, 0, 0, w, d, h, 0.335), half);
        for (const s of sides) {
          const line = [
            [0.69, 0],
            [1.07, 0],
            [1.18, 0.118],
            [1.31, -0.193],
            [1.445, 0.235],
            [1.553, -0.126],
            [1.686, 0.05],
            [1.78, 0],
            [2.085, 0],
          ];
          for (let j = 1; j < line.length; j++) {
            const [x, y] = line[j - 1],
              [u, v] = line[j];
            stroke(light, s * x, y, 0.337, s * (u - x), v - y, 0.057, 0.03);
          }
          dial(sun, 2.079 * s, 0, 0.363, 0.073, 0.042);
        }
        at(
          0,
          0.102,
          0.294,
          () => {
            round(wine, 0, 0, 0, 1.002, 0.345, 52);
            round(gold, 0, 0.174, 0, 0.935, 0.134, 52);
            round(shell, 0, 0.229, 0, 0.858, 0.107, 52);
            round(ink, 0, 0.296, 0, 0.765, 0.096, 52);
            for (const s of sides) {
              let last;
              for (const [r, h, tilt, c] of [
                [0.139, 0.46, 0.02, s > 0 ? shell : coral],
                [0.493, 0.433, 0.203, s > 0 ? milk : poppy],
                [0.681, 0.393, 0.51, s > 0 ? shell : poppy],
                [0.702, 0.341, 0.98, s > 0 ? buff : wine],
              ]) {
                for (let i = 0; i <= 28; i++) {
                  const a = (i / 28 - 0.5) * PI,
                    u = sin(a),
                    v = cos(a) * s;
                  const k = point(r * u, h, r * v, u * sin(tilt), cos(tilt), v * sin(tilt), c);
                  if (last !== undefined && i) {
                    if (s > 0) quad(k - 30, k - 1, k, k - 29);
                    else quad(k - 30, k - 29, k, k - 1);
                  }
                }
                last = r;
              }
            }
            bar(ink, 0, 0.449, 0, 1.398, 0.061, 0.127);
            round(ink, 0, 0.483, 0, 0.278, 0.117, 32);
            round(milk, 0, 0.564, 0, 0.188, 0.091, 28);
            band(gleam, 0, 0.613, 0, 0.106, 0.138, 0, tau, 24);
            oval(milk, -0.353, 0.433, -0.407, 0.111, 0.018, 0.051);
          },
          half,
        );
      },
      -0.405,
    );
    finish("Infirmary • vitreous crest and pulse");
  }

  function reception() {
    const x = nurse.x;
    for (const s of sides) {
      const a = mid + 2.5 * s;
      block(wine, a, 0.42, 1.908, 0.883, 0.86, 2.513, 0.216);
      block(poppy, a, 0.625, 1.94, 0.927, 0.48, 2.398, 0.22);
      block(gold, a, 0.848, 2.134, 0.961, 0.114, 1.942, 0.214);
      block(shell, a, 0.91, 2.114, 0.964, 0.122, 1.977, 0.216);
      amphora(a, 0.972, 1.709, 0.616, false);
      spray(a, 1.526, 1.709, 0.329, 3);
    }
    // A continuous rolled marble lip around a red lacquer skirt. Keep its
    // centre low for the interaction from (7,4) across metatile 0x205.
    turn(
      mid,
      deskZ,
      [
        [0, 0.23, deep, 0, 0.51],
        [0.112, 0.23, ink, 0, 0.88],
        [0.161, 0.307, bronze, -0.7],
        [0.21, 0.32, gleam, 0.18],
        [0.245, 0.296, wine, 0],
        [0.576, 0.32, poppy, 0],
        [0.634, 0.347, coral, 0.11],
        [0.684, 0.355, wine, 0.36],
        [0.714, 0.379, bronze, -0.27],
        [0.751, 0.42, gold, -0.42],
        [0.798, 0.434, gleam, 0],
        [0.814, 0.419, buff, 0.23],
        [0.839, 0.46, stone, -0.86],
        [0.904, 0.46, shell, 0.14],
        [0.963, 0.416, milk, 1.19],
        [0.971, 0.388, shell, half],
        [0.971, 0, stone, half],
      ],
      24,
      2.54,
      0.036,
    );
    for (const s of sides) {
      const a = mid + 2.47 * s;
      // Ruby locator lamps reflected in the polished counter.
      turn(
        a,
        deskZ,
        [
          [0.972, 0.351, wine],
          [1.03, 0.335, bronze],
          [1.078, 0.302, gleam, 0.88],
          [1.105, 0.214, deep, 0.73],
          [1.171, 0.216, lapis],
          [1.22, 0.297, stone, -0.62],
          [1.306, 0.317, milk, 0.1],
          [1.321, 0.322, ink],
          [1.395, 0.321, ink],
          [1.406, 0.31, wine],
          [1.51, 0.28, poppy, 0.43],
          [1.59, 0.201, coral, 0.81],
          [1.637, 0.082, coral, 1.34],
          [1.644, 0, blush],
        ],
        24,
      );
      dial(ink, a, 1.355, deskZ + 0.303, 0.119, 0.072);
      dial(shell, a, 1.355, deskZ + 0.347, 0.072, 0.034);
      oval(milk, a - 0.112, 1.593, deskZ + 0.117, 0.058, 0.028, 0.053);
      for (let j = 0; j < 3; j++) {
        const u = mid + s * (0.438 + j * 0.838);
        at(
          u,
          0.44,
          deskZ + 0.364,
          () => {
            block(wine, 0, 0, 0, 0.776, 0.039, 0.324, 0.156);
            block(coral, 0, 0.016, 0, 0.688, 0.032, 0.238, 0.112);
            lozenge(gleam, 0, 0.035, 0, half, 0.226, 0.081);
          },
          half,
        );
      }
    }
    block(lapis, x, 0.991, deskZ, 1.004, 0.042, 0.692, 0.148);
    block(surf, x, 1.011, deskZ, 0.918, 0.031, 0.614, 0.128);
    block(milk, x, 1.029, deskZ, 0.842, 0.027, 0.533, 0.113);
    bar(poppy, x, 1.047, deskZ, 0.32, 0.013, 0.107);
    bar(poppy, x, 1.049, deskZ, 0.108, 0.013, 0.32);
    // Brass bell, intake clipboard and a little rack of tonic vials.
    round(wine, 6.151, 1.006, 3.041, 0.181, 0.067);
    oval(gold, 6.151, 1.068, 3.041, 0.151, 0.146, 0.151);
    round(ink, 6.151, 1.227, 3.041, 0.059, 0.058, 10);
    at(
      5.232,
      0.974,
      3.018,
      () => {
        block(bronze, 0, 0.033, 0, 0.497, 0.058, 0.62);
        bar(shell, 0, 0.066, 0, 0.435, 0.018, 0.565);
        bar(gold, 0, 0.086, -0.271, 0.214, 0.046, 0.084);
        for (let j = 0; j < 5; j++) {
          bar(j ? sea : coral, -0.144, 0.081, -0.15 + j * 0.078, 0.045, 0.012, 0.043);
          bar(ash, 0.054, 0.081, -0.15 + j * 0.078, 0.219, 0.012, 0.016);
        }
        bar(lapis, 0.339, 0.029, 0, 0.056, 0.056, 0.482);
        bar(gleam, 0.339, 0.029, 0.127, 0.061, 0.061, 0.035);
      },
      0,
      -0.24,
    );
    block(blue, 8.057, 1.02, 2.933, 0.713, 0.102, 0.319, 0.096);
    for (let i = 0; i < 3; i++) {
      const u = 7.846 + 0.208 * i;
      round([pool, blush, honey][i], u, 1.148, 2.941, 0.082, 0.19, 10);
      round(shell, u, 1.265, 2.941, 0.071, 0.063, 10);
      round([lapis, poppy, bronze][i], u, 1.299, 2.941, 0.063, 0.027, 10);
    }
    finish("Intake • marble, lacquer, tonic bottles and bell");
  }

  // The four blocked cells at (11..12,6..7) hold a low reading table.
  // Keep the tea service on its far half and below a passing actor's face.
  function readingTable() {
    const x = 11.5,
      z = 6.5;
    for (const s of sides)
      for (const t of sides) {
        const u = x + 0.642 * s,
          v = z + 0.611 * t;
        turn(
          u,
          v,
          [
            [0, 0.126, ink],
            [0.109, 0.117, gold],
            [0.226, 0.086, lapis],
            [0.443, 0.143, blue, 0.23],
            [0.483, 0.174, gleam, 0.68],
            [0.577, 0.15, bronze],
          ],
          10,
        );
      }
    block(bronze, x, 0.534, z, 1.649, 0.188, 1.653, 0.413);
    block(gold, x, 0.624, z, 1.782, 0.102, 1.759, 0.431);
    block(stone, x, 0.685, z, 1.852, 0.112, 1.82, 0.459);
    block(lapis, x, 0.737, z, 1.745, 0.058, 1.708, 0.41);
    block(surf, x, 0.761, z, 1.613, 0.036, 1.57, 0.361);
    for (const t of sides)
      for (let i = -3; i <= 3; i++) lozenge(shell, x + t * 0.835, 0.771, z + i * 0.151, 0, 0.062, 0.033);

    // Flared handled jug with two matching porcelain cups and saucers.
    amphora(11.913, 0.781, 6.169, 0.626);
    for (let j = 0; j < 2; j++) {
      const u = 10.986 + j * 0.425,
        v = 6.127 - j * 0.11;
      round(shell, u, 0.801, v, 0.19, 0.042, 18);
      band(lapis, u, 0.824, v, 0.148, 0.168, 0, tau, 18);
      turn(
        u,
        v,
        [
          [0.823, 0.073, lapis],
          [0.931, 0.116, blue],
          [0.988, 0.121, shell],
          [1.014, 0.124, gold, 0.42],
          [1.021, 0.102, milk, 1.55],
          [0.992, 0.098, bronze, PI],
          [0.992, 0, bronze],
        ],
        16,
      );
      pipe(
        shell,
        [
          [u + 0.104, 0.98, v],
          [u + 0.181, 0.986, v],
          [u + 0.172, 0.897, v],
          [u + 0.084, 0.883, v],
        ],
        0.022,
        6,
      );
    }

    at(
      11.384,
      0.787,
      6.809,
      () => {
        block(wine, 0, 0.022, 0, 1.031, 0.054, 0.697);
        for (const s of sides)
          for (let i = 0; i < 3; i++) {
            const u = s * (0.082 + i * 0.154);
            at(
              u,
              [0.095, 0.112, 0.081][i],
              0,
              () => {
                bar(stone, 0, 0, 0, 0.164, 0.065, 0.626);
                bar(milk, 0, 0.038, 0, 0.164, 0.016, 0.634);
                for (let j = 0; j < 7; j++) {
                  const chart = j < 4 && s > 0;
                  bar(
                    chart ? pool : ash,
                    0,
                    0.05,
                    -0.23 + j * 0.077,
                    i === 1 ? 0.154 : 0.112,
                    0.006,
                    chart ? 0.073 : 0.017,
                  );
                }
                if (s === 1 && i === 1) {
                  band(lapis, 0, 0.058, -0.111, 0.059, 0.091, 0, tau, 14);
                  band(coral, 0, 0.059, -0.111, 0, 0.043, 0, tau, 12);
                }
              },
              0,
              0,
              s * [0.34, -0.123, -0.251][i],
            );
          }
        bar(coral, 0, 0.101, 0.231, 0.033, 0.014, 0.389);
        bar(bronze, 0.661, 0.021, 0, 0.044, 0.044, 0.505);
        bar(gleam, 0.661, 0.021, -0.178, 0.048, 0.048, 0.047);
      },
      0,
      -0.16,
    );
    finish("Reading table • island journal and cobalt tea service");
  }

  floor();
  mosaic();
  threshold();
  for (const s of sides) parapet(s);
  masonry();
  pulse();
  reception();
  readingTable();
  unit.dispose();
  sphere.dispose();
}
