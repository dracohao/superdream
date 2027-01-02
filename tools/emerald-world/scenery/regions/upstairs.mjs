// LAYOUT_POKEMON_CENTER_2F. Keep the actors (including the flag-dependent
// visitor), elevations, gate scripts and transitions entirely cartridge driven.
export default function upstairs({ T, map, random, root }, town) {
  const { PI, sin, cos, max, min, hypot, exp, abs } = Math;
  const tau = 2 * PI,
    half = PI / 2;
  const pick = (items) => items[Math.floor(random() * items.length)];
  const { enamel, lining, bloom, roof, style } = town;
  const orchard = style === "orchard",
    pond = style === "pond";
  const ink = 0x202a43,
    deep = 0x124455,
    teal = 0x158f90,
    mint = 0x72e8ca;
  const aqua = 0xb2fff4,
    blue = 0x3892c0,
    steel = 0x7992a5,
    silver = 0xbdccd2;
  const wine = 0x902944,
    red = 0xe83131,
    coral = 0xff693f,
    gold = 0xffb735;
  const dark = 0x5e303b,
    wood = 0x9c4c2b,
    amber = 0xd77b34,
    honey = 0xffcc68;
  const butter = 0xffe6a4,
    milk = 0xfff5d5,
    white = 0xfffdef;
  const mid = (map.width - 1) / 2,
    last = map.height - 1;
  const stair = map.warps.find((w) => map.tile(w.x, w.z) === 0x2a1);
  const doors = map.warps.filter((w) => map.tile(w.x, w.z) === 0x264);

  // One indexed mesh per assembly. Transform normals before tinting the
  // undersides so the same enamel rolls from warm light into cool shade.
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 });
  const positions = [],
    normals = [],
    colors = [],
    indices = [];
  const p = new T.Vector3(),
    normal = new T.Vector3(),
    tint = new T.Color();
  const origin = new T.Vector3(),
    rotation = new T.Quaternion();
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0) {
    const q = rotation.clone(),
      o = origin.clone();
    origin.add(p.set(x, y, z).applyQuaternion(q));
    rotation.multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, "YXZ")));
    draw();
    rotation.copy(q);
    origin.copy(o);
  }
  function vertex(x, y, z, nx, ny, nz, color, light = 1) {
    p.set(x, y, z).applyQuaternion(rotation).add(origin);
    normal.set(nx, ny, nz).normalize().applyQuaternion(rotation);
    const index = positions.length / 3;
    positions.push(p.x, p.y, p.z);
    normals.push(normal.x, normal.y, normal.z);
    const k = light * (0.86 + 0.14 * normal.y + 0.08 * normal.z);
    tint.set(color);
    colors.push(tint.r * k, tint.g * k, tint.b * (0.82 * k + 0.18));
    return index;
  }
  function finish(name) {
    const g = new T.BufferGeometry();
    for (const [attr, data] of [
      ["position", positions],
      ["normal", normals],
      ["color", colors],
    ])
      g.setAttribute(attr, new T.Float32BufferAttribute(data, 3));
    g.setIndex(indices);
    const mesh = new T.Mesh(g, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    positions.length = normals.length = colors.length = indices.length = 0;
  }
  function quad(a, b, c, d) {
    indices.push(a, b, c, a, c, d);
  }
  function join(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      quad(a[i], a[j], b[j], b[i]);
    }
  }
  function cap(row, center, top) {
    for (let i = 0; i < row.length; i++) {
      const a = row[i],
        b = row[(i + 1) % row.length];
      if (top) indices.push(center, a, b);
      else indices.push(center, b, a);
    }
  }
  // Rounded plan with a rolled rim. Short decorative strips use the
  // simpler rail below, reserving curved silhouettes for the larger parts.
  function slab(c, x, y, z, w, h, d, radius = 0.09, bevel = 0.03) {
    const r = min(w * 0.47, d * 0.47, radius),
      b = min(bevel, h * 0.45, r * 0.85);
    const count = r < 0.07 ? 1 : r < 0.15 ? 2 : r < 0.5 ? 3 : 5;
    const rings = [[], [], [], []];
    for (let i = 0; i < 4; i++) {
      const u = x + (i < 2 ? 1 : -1) * (w * 0.5 - r);
      const v = z + (i === 0 || i === 3 ? 1 : -1) * (d * 0.5 - r);
      for (let j = 0; j <= count; j++) {
        const a = half * (i + j / count),
          s = sin(a),
          t = cos(a);
        const X = u + r * s,
          Z = v + r * t;
        rings[0].push(vertex(X - b * s, y - h / 2, Z - b * t, 0, -1, 0, c, 0.59));
        rings[1].push(vertex(X, y - h / 2 + b, Z, s, 0, t, c, 0.74));
        rings[2].push(vertex(X, y + h / 2 - b, Z, s, 0, t, c, 1.05));
        rings[3].push(vertex(X - b * s, y + h / 2, Z - b * t, 0, 1, 0, c, 1.12));
      }
    }
    for (let i = 0; i < 3; i++) join(rings[i], rings[i + 1]);
    cap(rings[0], vertex(x, y - h / 2, z, 0, -1, 0, c, 0.59), false);
    cap(rings[3], vertex(x, y + h / 2, z, 0, 1, 0, c), true);
  }
  const cube = new T.BoxGeometry();
  function rail(c, x, y, z, w, h, d) {
    const { position: v, normal: n } = cube.attributes,
      first = positions.length / 3;
    for (let i = 0; i < v.count; i++)
      vertex(
        x + v.getX(i) * w,
        y + v.getY(i) * h,
        z + v.getZ(i) * d,
        n.getX(i),
        n.getY(i),
        n.getZ(i),
        c,
        0.94 + 0.18 * v.getY(i),
      );
    for (const i of cube.index.array) indices.push(first + i);
  }
  const face = (c, x, y, z, w, h, d, r) => at(x, y, z, () => slab(c, 0, 0, 0, w, d, h, r), 0, half);
  function stroke(c, x, y, z, dx, dy, w, d = 0.025) {
    at(
      x + dx / 2,
      y + dy / 2,
      z,
      () => rail(c, 0, 0, 0, hypot(dx, dy) + 0.28 * w, w, d),
      0,
      0,
      Math.atan2(dy, dx),
    );
  }
  function drum(c, x, y, z, r, h, foot = r, count = 12) {
    const base = [],
      top = [],
      rim = [],
      lower = [];
    for (let i = 0; i < count; i++) {
      const s = sin((i * tau) / count),
        t = cos((i * tau) / count);
      const a = [x + foot * s, y - h / 2, z + foot * t];
      const b = [x + r * s, y + h / 2, z + r * t];
      lower.push(vertex(...a, s, (foot - r) / h, t, c, 0.69));
      rim.push(vertex(...b, s, (foot - r) / h, t, c, 1.09));
      base.push(vertex(...a, 0, -1, 0, c, 0.63));
      top.push(vertex(...b, 0, 1, 0, c, 1.08));
    }
    join(lower, rim);
    cap(base, vertex(x, y - h / 2, z, 0, -1, 0, c), false);
    cap(top, vertex(x, y + h / 2, z, 0, 1, 0, c), true);
  }
  const dial = (c, x, y, z, r, d, count = 16) => at(x, y, z, () => drum(c, 0, 0, 0, r, d, r, count), 0, half);
  function oval(c, x, y, z, w, h, d, count = 8) {
    let prev;
    const rows = Math.ceil(count * 0.5);
    for (let j = 1; j < rows; j++) {
      const a = PI * (j / rows - 0.5),
        v = sin(a),
        row = [];
      for (let i = 0; i < count; i++) {
        const s = cos(a) * sin((i * tau) / count),
          t = cos(a) * cos((i * tau) / count);
        row.push(vertex(x + w * s, y + h * v, z + d * t, s / w, v / h, t / d, c, 0.94 + 0.27 * v));
      }
      if (prev) join(prev, row);
      else cap(row, vertex(x, y - h, z, 0, -1, 0, c, 0.61), false);
      prev = row;
    }
    cap(prev, vertex(x, y + h, z, 0, 1, 0, c, 1.21), true);
  }
  // Inlay and painted details. Each ring is a single strip with no
  // internal sidewalls. Angles start at the south edge of the floor.
  function arc(c, x, y, z, inner, outer, start = 0, span = tau, count = 32) {
    const center = inner ? -1 : vertex(x, y, z, 0, 1, 0, c, 0.91);
    let prev;
    for (let i = 0; i <= count; i++) {
      const a = start + (span * i) / count,
        u = sin(a),
        v = cos(a);
      const j = vertex(x + u * outer, y, z + v * outer, 0, 1, 0, c, 1.08);
      if (inner) vertex(x + u * inner, y, z + v * inner, 0, 1, 0, c, 0.87);
      if (i && inner) quad(prev + 1, prev, j, j + 1);
      else if (i) indices.push(center, prev, j);
      prev = j;
    }
  }
  function ball(x, y, z, r, shell = red, edge = ink) {
    arc(edge, x, y, z, 0, r);
    for (let i = 0; i < 6; i++) arc(shell, x, y + 0.004, z, r * 0.17, r * 0.89, (i * tau) / 6, 0.78, 12);
  }

  // A west-facing well is cut through both the veneer and the supporting
  // deck. This leaves room below zero for the real descent to 1F.
  const lip = stair.x - 0.48,
    north = stair.z - 0.5,
    south = stair.z + 0.5;
  function deck() {
    for (const [y, h, c, margin] of [
      [-0.94, 0.24, ink, 0.36],
      [-0.69, 0.3, dark, 0.46],
      [-0.526, 0.055, gold, 0.5],
      [-0.37, 0.27, wood, 0.47],
      [-0.18, 0.13, roof, 0.52],
      [-0.072, 0.1, honey, 0.4],
    ]) {
      const l = -0.5 - margin,
        r = map.width - 0.5 + margin;
      const f = -0.35 - margin,
        b = last + 0.5 + margin;
      slab(c, mid, y, (north + f) / 2, r - l, h, north - f, 0.38);
      slab(c, mid, y, (b + south) / 2, r - l, h, b - south, 0.38);
      rail(c, (r + lip) / 2, y, stair.z, r - lip, h, 1);
    }
    finish("Lacquer cutaway and stair well");
  }
  function floor() {
    const shade = [];
    for (let z = 1; z <= last; z++)
      for (let x = 0; x < map.width; x++) if (map.solid(x, z)) shade.push([x, z]);
    function light(x, z) {
      let dist = min(x + 0.56, map.width - 0.44 - x, z - 1.18, last + 0.56 - z);
      for (const [u, v] of shade)
        dist = min(dist, hypot(max(0, abs(x - u) - 0.32), max(0, abs(z - v) - 0.29)));
      const ray = x + 0.62 * z;
      const shaft = (a, k) => exp(-k * (ray - a) ** 2);
      return (
        0.865 -
        0.67 * exp(-2.95 * max(0, dist)) +
        0.31 * shaft(6, 0.86) +
        0.18 * shaft(8.12, 3.4) +
        0.32 * shaft(14.17, 0.74) +
        0.057 * sin(x * 1.24 + z * 0.83)
      );
    }
    // Stagger joints across the room. The rim and joint shading meet at
    // y=0 so sub-tile motion and actors' feet don't climb the pattern.
    const strips = orchard ? 18 : pond ? 12 : 9;
    for (let j = 0; j < strips; j++) {
      const top = 0.5 + (9 * j) / strips,
        bottom = 0.5 + (9 * (j + 1)) / strips;
      const cuts = [top, bottom, ...[north, south].filter((z) => z > top && z < bottom)].sort(
        (a, b) => a - b,
      );
      for (let row = 1; row < cuts.length; row++) {
        const lo = cuts[row - 1],
          hi = cuts[row],
          depth = hi - lo;
        for (let l = lo >= north && hi <= south ? lip : -0.5; l < map.width - 0.5;) {
          let r = l + (orchard ? 1.88 : 2.63) + 1.8 * random();
          if (r > map.width - 1.12) r = map.width - 0.5;
          const c = pick(town.floor);
          const n = Math.ceil((r - l) * 3.67),
            m = Math.ceil(depth * 3.67);
          for (let v = 0; v <= m + 2; v++)
            for (let u = 0; u <= n + 2; u++) {
              const x = u === 0 ? l : u === n + 2 ? r : l + 0.016 + ((r - l - 0.032) * (u - 1)) / n;
              const z = v === 0 ? lo : v === m + 2 ? hi : lo + 0.016 + ((depth - 0.032) * (v - 1)) / m;
              const edge =
                u === 0 || u === n + 2 || (v === 0 && lo === top) || (v === m + 2 && hi === bottom);
              const grain = 0.043 * sin(17 * z + sin(2 * x)) + random() * 0.044;
              const a = vertex(x, 0, z, 0, 1, 0, c, light(x, z) * (edge ? 0.68 : 0.975 + grain));
              if (u && v) quad(a - n - 4, a - 1, a, a - n - 3);
            }
          l = r;
        }
      }
    }
    finish("Sunlit floor • " + style);
  }

  function borderInlay() {
    // A ribbon of contrasting veneer follows the walking boundary, with
    // a break at the landing. Leaf, wave or stepped stone corner motifs.
    for (const s of [-1, 1]) {
      const x = mid + s * 6.708;
      for (const [start, end] of s < 0
        ? [
            [3.5, 5.32],
            [6.68, 8.25],
          ]
        : [[1.5, 8.25]]) {
        rail(enamel, x, 0.001, (start + end) / 2, 0.127, 0.003, end - start);
        rail(amber, x - s * 0.132, 0.001, (start + end) / 2, 0.031, 0.003, end - start);
      }
      for (const [u, r, w, c] of [
        [0, 0.91, 0.127, enamel],
        [-0.132, 0.778, 0.031, amber],
      ]) {
        arc(c, mid + s * 5.798, 0.003, 8.25, r - w / 2, r + w / 2, s < 0 ? -half : 0, half, 22);
        rail(c, mid + s * 2.899, 0.001, 9.16 + u, 5.798, 0.003, w);
      }
      at(
        mid + s * 5.69,
        0.004,
        8.11,
        () => {
          for (let i = -1; i <= 1; i++) {
            at(
              0,
              0,
              0,
              () => {
                if (pond) {
                  arc(teal, 0, 0.001, 0.257, 0, 0.134, 0, tau, 18);
                  arc(0x95c9a1, 0, 0.004, 0.257, 0, 0.094, 0, tau, 16);
                } else if (orchard) oval(i ? 0x94ab43 : amber, 0, 0, 0.29, 0.082, 0.003, 0.21);
                else at(0, 0, 0.29, () => rail(i ? amber : enamel, 0, 0, 0, 0.153, 0.003, 0.153), PI / 4);
              },
              i * (pond ? 1.32 : 0.77),
            );
          }
        },
        (s * PI) / 4,
      );
    }
  }
  function unionSeal(x, z) {
    const rim = orchard ? 0xbd7530 : pond ? 0x369b9d : 0xa9683b;
    arc(rim, x, 0.003, z, 0.799, 1.003, 0, tau, 60);
    arc(butter, x, 0.005, z, 0.853, 0.948, 0, tau, 60);
    arc(enamel, x, 0.003, z, 0.599, 0.713, 0, tau, 48);
    arc(honey, x, 0.006, z, 0.628, 0.675, 0, tau, 48);
    ball(x, 0.004, z, 0.535, roof, rim);
    for (let i = 0; i < 10; i++)
      at(
        x,
        0,
        z,
        () => {
          arc(rim, 0, 0.007, 0.913, 0, 0.182, 0, tau, 16);
          arc(milk, 0, 0.01, 0.913, 0, 0.147, 0, tau, 16);
          arc(i % 2 ? enamel : amber, 0, 0.013, 0.913, 0, 0.103, 0, tau, 12);
          if (orchard) {
            for (const s of [-1, 1])
              at(
                s * 0.104,
                0.004,
                1.229,
                () => oval(s > 0 ? 0x92b93f : 0x66964a, 0, 0, 0, 0.066, 0.003, 0.163),
                s * 0.65,
              );
          } else if (pond) {
            arc(teal, 0, 0.004, 0.994, 0.252, 0.309, -1.2, 2.4, 12);
            arc(0x7fbfb3, 0, 0.004, 0.994, 0.351, 0.386, -0.75, 1.5, 8);
          } else {
            at(0, 0.004, 1.291, () => rail(rim, 0, 0, 0, 0.15, 0.004, 0.15), PI / 4);
            for (const s of [-1, 1]) rail(amber, s * 0.179, 0.004, 1.22, 0.045, 0.004, 0.12);
          }
        },
        (tau * i) / 10,
      );
  }
  function cableSeal(x, z) {
    // Two handhelds, connected end to end as on the four carpet tiles.
    const c = pond ? teal : wood;
    arc(c, x, 0.003, z - 0.217, 0.179, 0.255, -half, half, 12);
    arc(c, x, 0.003, z + 0.217, 0.179, 0.255, half, half, 12);
    for (const s of [-1, 1]) {
      rail(c, x + s * 0.217, 0.003, z + 0.264 * s, 0.147, 0.005, 0.126);
      rail(honey, x + s * 0.217, 0.007, z + 0.233 * s, 0.105, 0.004, 0.034);
      at(x + 0.217 * s, 0, z + 0.61 * s, () => {
        for (const [i, col] of [c, butter, enamel].entries())
          slab(col, 0, -0.006 + i * 0.004, 0, 1.109 - i * 0.12, 0.019, 0.695 - i * 0.105, 0.245 - i * 0.04);
        rail(honey, 0, 0.014, 0, 0.384, 0.004, 0.307);
        rail(lining, 0, 0.017, 0, 0.296, 0.004, 0.232);
        for (const [w, d] of [
          [0.142, 0.047],
          [0.047, 0.142],
        ])
          rail(milk, -0.312, 0.014, 0, w, 0.004, d);
        for (const a of [-1, 1]) arc(milk, 0.311 + 0.046 * a, 0.014, -0.051 * a, 0, 0.043, 0, tau, 8);
      });
    }
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        arc(
          i === 1 ? enamel : amber,
          x + s * 0.481,
          0.004,
          z,
          0.446 + i * 0.162,
          0.493 + 0.162 * i,
          s * half - 0.511,
          1.022,
          9,
        );
      }
  }
  function seat(x, z, color) {
    // All five stools are passable. Sink the padded seat into the sill,
    // keeping the turned back support entirely beyond the player's feet.
    slab(dark, x, -0.039, z, 0.848, 0.097, 0.802, 0.233);
    slab(honey, x, -0.019, z, 0.794, 0.063, 0.747, 0.212);
    slab(color, x, -0.006, z, 0.751, 0.052, 0.704, 0.196);
    for (const s of [-1, 1]) {
      for (const t of [-1, 1])
        arc(color === gold ? amber : wine, x + s * 0.149, 0.023, z + t * 0.14, 0, 0.033, 0, tau, 8);
      drum(wood, x + s * 0.245, 0.16, z + 0.432, 0.041, 0.33);
    }
    face(dark, x, 0.337, z + 0.455, 0.801, 0.293, 0.155, 0.133);
    face(color, x, 0.353, z + 0.412, 0.741, 0.271, 0.143, 0.121);
    slab(honey, x, 0.485, z + 0.428, 0.611, 0.034, 0.128, 0.054);
  }
  function decorateFloor() {
    borderInlay();
    for (let z = 0; z < map.height; z++)
      for (let x = 0; x < map.width; x++) {
        const tile = map.tile(x, z);
        if (tile === 0x2ca) unionSeal(x + 1, z + 0.5);
        if (tile === 0x2c8) cableSeal(x + 0.75, z + 0.5);
        if (tile === 0x234 || tile === 0x226) seat(x, z, tile === 0x234 ? gold : coral);
      }
    finish("Union and link inlays • inset stools");
  }

  // Sweep each handrail in the plane of travel. The sloped sides follow
  // the same spine, with a separate return at the open end of the stair.
  function banister(z) {
    const profile = [
      [-2.09, -0.28],
      [-1.96, -0.249],
      [-1.81, -0.166],
      [-0.849, 0.497],
      [-0.731, 0.564],
      [-0.619, 0.586],
      [-0.532, 0.555],
      [-0.464, 0.471],
      [-0.432, 0.354],
      [-0.425, 0.145],
    ];
    for (const side of [-1, 1]) {
      for (const [c, offset, drop] of [
        [deep, 0.079, 0.02],
        [mint, 0.085, 0.137],
        [enamel, 0.092, 0.243],
      ]) {
        for (let i = 0; i < profile.length; i++) {
          const [x, y] = profile[i],
            v = z + side * offset;
          const bottom = x < -0.48 ? -0.99 : -0.068;
          const j = vertex(x, bottom, v, 0, 0, side, c, 0.36);
          vertex(x, max(bottom + 0.02, y - drop), v, 0, 0, side, c, 1.11);
          if (i && side === 1) quad(j - 2, j, j + 1, j - 1);
          if (i && side === -1) quad(j - 2, j - 1, j + 1, j);
        }
      }
    }
    for (const [c, r, drop] of [
      [gold, 0.086, 0.076],
      [red, 0.1, 0],
    ]) {
      let prev;
      for (let i = 0; i < profile.length; i++) {
        const [x, y] = profile[i],
          [a, b] = profile[max(0, i - 1)];
        const [u, v] = profile[min(i + 1, profile.length - 1)];
        const angle = Math.atan2(v - b, u - a),
          row = [];
        for (let j = 0; j < 10; j++) {
          const t = (tau * j) / 10,
            nx = -sin(angle) * sin(t),
            ny = cos(angle) * sin(t);
          row.push(
            vertex(x + nx * r, y + ny * r - drop, z + r * cos(t), nx, ny, cos(t), c, 0.95 + ny * 0.24),
          );
        }
        if (prev) join(row, prev);
        prev = row;
      }
    }
    oval(red, -0.425, 0.124, z, 0.101, 0.105, 0.1);
  }
  function stairway() {
    at(stair.x, 0, stair.z, () => {
      rail(ink, -1.335, -1.01, 0, 1.76, 0.17, 1.11);
      rail(deep, -2.115, -0.55, 0, 0.199, 0.92, 1.14);
      for (let i = 0; i < 13; i++) {
        const x = 0.375 - 0.19 * i,
          y = 0.011 - max(0, i - 4) * 0.109;
        rail(ink, x, y - 0.078, 0, 0.19, 0.14, 0.933);
        for (const j of [-1, 0, 1])
          rail(
            i > 10 ? 0x354159 : i > 7 ? 0x506679 : j === -1 ? steel : 0x687d94,
            x + j * 0.053,
            y - 0.008,
            0,
            0.037,
            0.015,
            0.91,
          );
        rail(i === 4 ? gold : i > 8 ? steel : silver, x + 0.084, y - 0.008, 0, 0.024, 0.022, 0.915);
      }
      for (const s of [-1, 1]) {
        banister(s * 0.456);
        // Both north/south approaches reach (1,6), so the edging over the
        // landing is flush and the raised return stops short of the aisle.
        slab(deep, 0.012, -0.009, s * 0.471, 0.924, 0.054, 0.121, 0.054);
        rail(mint, 0.013, 0.021, s * 0.471, 0.744, 0.007, 0.061);
        for (const x of [-0.182, 0.122])
          at(x, 0.019, 0.139 * s, () => rail(honey, 0, 0, 0, 0.076, 0.006, 0.336), s * 0.611);
      }
      // The destination plate sits on the far newel, clear of (0,5).
      slab(enamel, -1.962, 0.102, -0.698, 0.254, 1.292, 0.192);
      at(
        -1.964,
        0.752,
        -0.546,
        () => {
          face(dark, 0, 0, 0, 1.05, 0.682, 0.177, 0.172);
          face(gold, 0, 0, 0.072, 0.984, 0.614, 0.086, 0.149);
          face(deep, 0, 0, 0.12, 0.912, 0.55, 0.071, 0.122);
          for (const [x, y, dx, dy] of [
            [-0.224, -0.146, 0, 0.302],
            [-0.31, 0.077, 0.085, 0.079],
            [-0.328, -0.15, 0.209, 0],
            [0.035, -0.16, 0, 0.319],
            [0.038, 0.159, 0.261, 0],
            [0.038, 0, 0.194, 0],
          ])
            stroke(milk, x, y, 0.16, dx, dy, 0.058);
        },
        0.19,
        -0.56,
      );
    });
    finish("Down to 1F • ribbed escalator and bent rails");
  }

  function gateway(x, z) {
    // The blue lift doors sit on solid warp tiles. A low sill through
    // each hinged section at z=3 keeps scripted crossings legible.
    at(x, 0, z, () => {
      face(dark, 0, 1.01, 0.143, 1.505, 2.17, 0.246, 0.232);
      face(honey, 0, 1.045, 0.247, 1.363, 2.109, 0.131, 0.208);
      face(ink, 0, 1, 0.316, 1.224, 2.025, 0.092, 0.176);
      for (const s of [-1, 1]) {
        face(blue, s * 0.273, 0.936, 0.368, 0.518, 1.756, 0.08, 0.086);
        face(0x79d6df, s * 0.277, 1.204, 0.405, 0.405, 1.088, 0.04, 0.078);
        for (const k of [0, 0.18])
          stroke(aqua, s * 0.275 - 0.143, 1.134 + k, 0.431, 0.282, 0.208, k ? 0.03 : 0.077, 0.012);
        rail(deep, s * 0.271, 0.294, 0.412, 0.5, 0.285, 0.035);
        rail(white, s * 0.117, 0.563, 0.426, 0.046, 0.224, 0.033);
        slab(enamel, s * 0.657, 0.369, 0.313, 0.183, 0.781, 0.25, 0.063);
        rail(mint, s * 0.657, 0.412, 0.441, 0.068, 0.484, 0.022);
      }
      face(teal, 0, 1.893, 0.395, 0.674, 0.108, 0.076, 0.047);
      face(aqua, 0, 1.899, 0.438, 0.535, 0.058, 0.021, 0.025);
      slab(steel, 0, 0.015, 0.431, 1.089, 0.056, 0.272, 0.077);
      slab(deep, 0, -0.021, 2, 1.068, 0.055, 0.621, 0.088);
      slab(silver, 0, -0.013, 2, 0.979, 0.049, 0.489, 0.101);
      rail(dark, 0, 0.016, 2, 0.962, 0.009, 0.098);
      ball(0, 0.023, 2, 0.158);
      for (const s of [-1, 1]) {
        rail(milk, 0, 0.013, 2 + s * 0.192, 0.862, 0.005, 0.04);
        slab(enamel, s * 0.467, 0.217, 2, 0.111, 0.427, 0.377, 0.051);
        slab(gold, s * 0.467, 0.444, 2, 0.131, 0.077, 0.391, 0.061);
        rail(coral, s * 0.467, 0.485, 2, 0.066, 0.014, 0.162);
      }
    });
    finish("Blue doors • " + x);
  }
  function counter(from, to, z) {
    const x = (from + to) / 2,
      w = to - from + 0.977;
    for (const [c, y, width, h, depth, r] of [
      [ink, 0.088, w - 0.13, 0.176, 0.688, 0.141],
      [wood, 0.199, w - 0.076, 0.193, 0.734, 0.154],
      [enamel, 0.401, w - 0.054, 0.36, 0.752, 0.157],
      [dark, 0.614, w, 0.137, 0.834, 0.178],
      [gold, 0.673, w + 0.008, 0.051, 0.846, 0.184],
      [roof, 0.744, w, 0.108, 0.867, 0.193],
      [butter, 0.826, w + 0.015, 0.094, 0.891, 0.202],
      [milk, 0.876, w - 0.099, 0.032, 0.779, 0.157],
    ])
      slab(c, x, y, z, width, h, depth, r);
    for (const h of [0.234, 0.542]) rail(lining, x, h, z + 0.379, w - 0.385, 0.034, 0.014);
    for (let k = from; k <= to; k++) {
      if (k === 3 || k === 8 || k === 12) continue;
      for (const side of [-1, 1]) {
        rail(honey, k + side * 0.257, 0.39, z + 0.382, 0.178, 0.049, 0.023);
        rail(honey, k + side * 0.212, 0.413, z - 0.381, 0.069, 0.257, 0.017);
      }
      at(k, 0.392, z + 0.389, () => rail(lining, 0, 0, 0, 0.156, 0.156, 0.025), 0, 0, PI / 4);
    }
    for (const door of doors) {
      if (door.x !== from - 1 && door.x !== to + 1) continue;
      const u = door.x + (door.x < from ? 0.609 : -0.609);
      slab(deep, u, 0.894, z, 0.141, 0.049, 0.433, 0.063);
      for (const t of [-1, 0, 1]) rail(t ? mint : honey, u, 0.92, z + t * 0.095, 0.071, 0.01, 0.036);
    }
  }
  function service(x, z, id) {
    // Leave a clear view of the attendant through the middle of the mat.
    slab(wood, x, 0.897, z, 0.723, 0.016, 0.473, 0.125);
    slab(enamel, x, 0.907, z, 0.674, 0.013, 0.412, 0.111);
    at(x, 0.915, z, () => {
      if (id === 2) {
        arc(butter, 0, 0.003, 0.098, 0, 0.042, 0, tau, 10);
        for (let i = 1; i <= 2; i++)
          arc(butter, 0, 0.003, 0.098, 0.097 * i, 0.097 * i + 0.049, PI - 1.11, 2.22, 12);
      } else if (id === 1) {
        for (let i = 0; i < 8; i++) {
          const a = (tau * i) / 8;
          arc(butter, 0.136 * sin(a), 0.003, 0.136 * cos(a), 0, 0.03, 0, tau, 7);
        }
        arc(butter, 0, 0.003, 0, 0.04, 0.076, 0, tau, 10);
      } else {
        rail(butter, 0, 0.002, 0, 0.336, 0.005, 0.045);
        for (const s of [-1, 1]) {
          rail(butter, s * 0.164, 0.002, 0, 0.071, 0.005, 0.172);
          for (const t of [-1, 1]) rail(butter, s * 0.223, 0.002, 0.05 * t, 0.069, 0.005, 0.033);
        }
      }
    });
    const u = x + (id === 2 ? -0.55 : 0.524);
    drum(dark, u, 0.925, z + 0.123, 0.115, 0.061);
    oval(gold, u, 0.968, z + 0.123, 0.105, 0.082, 0.105, 10);
    drum(milk, u, 1.059, z + 0.123, 0.031, 0.038);
  }
  function computer(x, z) {
    // Wireless Club PC, including the keyboard lip on tile 004.
    slab(dark, x, 0.377, z, 0.886, 0.757, 0.932, 0.154);
    slab(silver, x, 0.513, z, 0.823, 0.631, 0.979, 0.147);
    for (let i = 0; i < 4; i++) rail(ink, x, 0.337 + i * 0.063, z + 0.492, 0.433, 0.029, 0.014);
    at(
      x,
      0.846,
      z + 0.281,
      () => {
        slab(ink, 0, 0, 0, 0.793, 0.106, 0.413, 0.073);
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 7; j++)
            rail(
              i === 2 && j === 6 ? coral : milk,
              (j - 3) * 0.095,
              0.053,
              (i - 1) * 0.102,
              0.081,
              0.039,
              0.082,
            );
      },
      0,
      0.213,
    );
    at(
      x,
      1.283,
      z - 0.052,
      () => {
        face(teal, 0, 0, -0.109, 0.843, 0.735, 0.579, 0.164);
        face(milk, 0, 0, 0.123, 0.913, 0.773, 0.344, 0.137);
        face(steel, 0, 0.036, 0.289, 0.789, 0.558, 0.107, 0.11);
        face(ink, 0, 0.036, 0.347, 0.706, 0.491, 0.056, 0.091);
        face(0x176e6e, 0, 0.036, 0.379, 0.617, 0.411, 0.036, 0.076);
        for (let i = 0; i < 2; i++)
          rail(aqua, 0.101, 0.09 - 0.086 * i, 0.405, 0.238 - i * 0.065, 0.031, 0.018);
        at(-0.153, 0.043, 0.408, () => ball(0, 0, 0, 0.107, mint, deep), 0, half);
        rail(deep, -0.082, -0.295, 0.304, 0.464, 0.041, 0.022);
        dial(red, 0.277, -0.294, 0.31, 0.048, 0.026, 8);
      },
      0,
      -0.386,
    );
    for (let j = 0; j < 2; j++) {
      const u = x + 0.259 - 0.111 * j;
      drum(ink, u, 1.729, z - 0.254, 0.018, 0.389 + j * 0.26, 0.029, 7);
      oval(j ? gold : mint, u, 1.924 + j * 0.13, z - 0.254, 0.044, 0.051, 0.044);
    }
  }
  function display(x, z) {
    // Physical two-line status panels, one on each of the occupied tiles
    // projecting into the lobby. No displays or actors baked onto the aisles.
    slab(ink, x, 0.099, z, 0.764, 0.199, 0.726, 0.216);
    slab(steel, x, 0.216, z, 0.708, 0.117, 0.674, 0.179);
    slab(enamel, x, 0.537, z - 0.051, 0.571, 0.624, 0.464, 0.145);
    rail(lining, x, 0.463, z + 0.187, 0.268, 0.256, 0.02);
    slab(dark, x, 0.809, z - 0.017, 0.823, 0.147, 0.606, 0.189);
    at(
      x,
      1.053,
      z + 0.041,
      () => {
        face(milk, 0, 0, 0, 0.964, 0.783, 0.351, 0.166);
        face(gold, 0, 0.024, 0.17, 0.885, 0.629, 0.077, 0.117);
        face(ink, 0, 0.024, 0.208, 0.828, 0.581, 0.073, 0.1);
        for (let row = 0; row < 3; row++) {
          const y = 0.024 + 0.158 * (1 - row);
          dial(row === 0 ? coral : gold, -0.289, y, 0.251, 0.049, 0.017, 8);
          for (let j = 0; j < 5; j++) {
            const col = j < 4 - ((x + row * 2) % 3) ? [mint, honey, coral][row] : 0x415475;
            rail(col, -0.156 + j * 0.09, y, 0.25, 0.064, 0.083, 0.021);
          }
          rail(milk, 0.307, y, 0.25, 0.066, 0.067, 0.021);
        }
        rail(teal, 0, -0.333, 0.175, 0.388, 0.03, 0.022);
      },
      0,
      -0.595,
    );
  }
  function parcel(x, z, w, c, ribbon, angle) {
    at(
      x,
      0.892,
      z,
      () => {
        slab(c, 0, w * 0.317, 0, w, w * 0.63, w, 0.044);
        slab(c, 0, w * 0.715, 0, w * 1.052, w * 0.237, w * 1.052, 0.042);
        rail(ribbon, 0, 0.426 * w, 0, 0.172 * w, 0.858 * w, 1.073 * w);
        rail(ribbon, 0, 0.425 * w, 0, w * 1.073, 0.851 * w, w * 0.172);
        for (const s of [-1, 1]) {
          at(
            s * w * 0.173,
            w * 0.976,
            0,
            () => {
              arc(ribbon, 0, 0.006, 0, w * 0.089, w * 0.164, 0, tau, 12);
            },
            0,
            1.186,
            s * 0.488,
          );
        }
        oval(ribbon, 0, 0.91 * w, 0, w * 0.119, w * 0.107, w * 0.114);
      },
      angle,
    );
  }
  function stationery(x, z, angle) {
    at(
      x,
      0.897,
      z,
      () => {
        rail(enamel, 0, 0.026, 0, 0.49, 0.049, 0.443);
        rail(butter, 0, 0.059, 0, 0.457, 0.026, 0.412);
        rail(milk, 0, 0.076, 0, 0.437, 0.013, 0.393);
        rail(roof, 0, 0.086, -0.116, 0.374, 0.01, 0.068);
        for (let i = 0; i < 3; i++) rail(steel, -0.044, 0.085, -0.015 + i * 0.064, 0.244, 0.009, 0.021);
        at(
          0.15,
          0.108,
          0.071,
          () => {
            rail(ink, 0, 0, 0, 0.039, 0.042, 0.377);
            rail(gold, 0, 0, -0.104, 0.046, 0.047, 0.06);
          },
          -0.479,
        );
      },
      angle,
    );
  }
  function deskDetails(z) {
    parcel(0.019, z, 0.394, enamel, honey, -0.196);
    parcel(0.493, z + 0.057, 0.279, coral, milk, 0.157);
    stationery(3.96, z, -0.17);
    stationery(7.086, z - 0.018, 0.207);
    // A small sample of the town's craft beside the last service bell.
    const x = 11.442;
    drum(dark, x, 0.933, z, 0.314, 0.08, 0.254, 16);
    drum(honey, x, 0.982, z, 0.314, 0.044, 0.316, 16);
    if (orchard) {
      drum(teal, x, 1.052, z, 0.33, 0.101, 0.231, 16);
      for (let i = 0; i < 6; i++) {
        const a = i * 2.399,
          u = x + 0.148 * sin(a),
          v = z + 0.148 * cos(a);
        oval(i % 2 ? red : 0xff832e, u, 1.122 + 0.021 * i, v, 0.114, 0.121, 0.108);
        blade(0x72b13d, u, 1.225 + 0.021 * i, v, a, 0.138, 0.059, 0.025, 0.038);
      }
    } else if (pond) {
      drum(teal, x, 1.016, z, 0.284, 0.035);
      for (let j = 0; j < 7; j++) blade(0x73ad3f, x, 1.04, z, (j * tau) / 7, 0.287, 0.133, 0.011, 0.066);
      flower(x, 1.119, z, 0.243);
    } else crystal(x, 1.008, z, 0.379, 0.292);
    finish("Gift counter and guest registers");
  }
  function desks() {
    for (const { x, z } of doors) gateway(x, z);
    const z = doors[0].z + 2;
    let start;
    for (let x = 0; x <= map.width; x++) {
      if (x < map.width && map.solid(x, z) && map.tile(x, z) !== 0x25d) start ??= x;
      else if (start !== undefined) {
        counter(start, x - 1, z);
        start = undefined;
      }
    }
    for (const event of map.events) if (event.gfx === 85) service(event.x, event.z + 1, event.id);
    finish("Club counters • attendants' mats and bells");
    deskDetails(z);
    for (let x = 0; x < map.width; x++) {
      if (map.tile(x, z - 1) === 0x2a6) computer(x, z);
      if (map.tile(x, z + 1) === 0x2e3 || map.tile(x, z + 1) === 0x2e2) display(x, z + 1);
    }
    finish("Wireless PC and club displays");
  }

  // Fold each blade over a lighter spine. The tip droops independently
  // of the lift at the stem. Small blossoms use the same curved surface.
  function blade(c, x, y, z, angle, len, width, lift, curl) {
    const u = sin(angle),
      v = cos(angle);
    function sample(t, side) {
      const w = side * width * sin(PI * t);
      const h = t * lift + sin(PI * t) * (curl - abs(w) * 0.43);
      const slope = (lift + PI * cos(PI * t) * curl) / len;
      return vertex(
        x + u * len * t + v * w,
        y + h,
        z + v * len * t - u * w,
        v * side * 0.52 - u * slope,
        1,
        -u * side * 0.52 - v * slope,
        c,
        (0.5 + 0.74 * t + 0.16 * sin(t * PI)) * (side === 0 ? 1.18 : side < 0 ? 0.78 : 0.93),
      );
    }
    const base = sample(0, 0),
      tip = sample(1, 0);
    const a = sample(0.36, -1),
      b = sample(0.36, 0),
      d = sample(0.36, 1);
    const e = sample(0.72, -1),
      f = sample(0.72, 0),
      g = sample(0.72, 1);
    indices.push(base, a, b, base, b, d, e, tip, f, f, tip, g);
    quad(a, e, f, b);
    quad(b, f, g, d);
  }
  function flower(x, y, z, r, c = bloom) {
    const n = pond ? 8 : 6;
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n;
      blade(c, x, y, z, a, r, r * 0.389, r * (pond ? 0.41 + 0.27 * (j % 2) : 0.09), r * 0.39);
    }
    oval(gold, x, y + r * 0.29, z, r * 0.37, r * 0.36, r * 0.37, 6);
  }
  function spray(x, y, z, r, h, count) {
    const a = random() * tau;
    for (let j = 0; j < count; j++) {
      const t = j / count,
        length = r * (1.08 - t * 0.55) * (0.83 + 0.24 * random());
      const c = pick(t < 0.4 ? [0x197459, 0x368c46, 0x399c4d] : [0x77bf36, 0xafd538, 0x57ae39]);
      blade(
        c,
        x,
        y,
        z,
        a + j * 2.4,
        length,
        r * (0.21 + 0.114 * random()),
        h * (t * 1.11 - 0.21),
        h * (0.443 - 0.16 * t),
      );
    }
  }
  function crystal(x, y, z, r, h) {
    for (let j = -1; j <= 1; j++)
      at(
        x + j * r * 0.223,
        y,
        z + 0.037 * j,
        () => {
          const height = j ? 0.55 * h : h;
          const w = r * (j ? 0.214 : 0.263);
          drum(j ? blue : enamel, 0, height / 2, 0, w, height, w * 0.77, 5);
          drum(j ? lining : aqua, 0, height + 0.071, 0, 0.007, 0.142, w, 5);
        },
        0.3,
        0,
        -j * 0.44,
      );
  }
  function palm(x, z) {
    drum(dark, x, 0.059, z, 0.314, 0.118, 0.272);
    drum(amber, x, 0.146, z, 0.297, 0.096);
    drum(milk, x, 0.359, z, 0.389, 0.394, 0.271, 16);
    drum(enamel, x, 0.469, z, 0.404, 0.126, 0.375, 16);
    drum(honey, x, 0.547, z, 0.418, 0.079, 0.398, 16);
    drum(dark, x, 0.581, z, 0.354, 0.032);
    const h = 0.34 + random() * 0.184;
    drum(wood, x, 0.585 + h / 2, z, 0.093, h, 0.137);
    spray(x, 0.633, z, 0.341, 0.244, 9);
    spray(x, 0.592 + h, z, 0.563, 0.706, 19);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.31 + x;
      flower(x + 0.254 * sin(a), h + 0.963 + 0.107 * i, z + 0.254 * cos(a), 0.127, i ? bloom : milk);
    }
  }
  function lamp(x, y, z, r) {
    drum(dark, x, y + r * 0.291, z, r, r * 0.582, r * 1.16);
    oval(butter, x, y + r, z, r, r, r, 10);
    drum(gold, x, y + 1.694 * r, z, 0.477 * r, 0.297 * r, 0.881 * r);
    oval(milk, x, y + r, z + 0.88 * r, r * 0.41, r * 0.36, r * 0.117);
  }
  function greenery(x, y, z, i) {
    if (orchard) {
      spray(x, y, z, 0.539, 0.472, 14);
      for (const s of [-1, 1]) {
        const v = z + 0.207 * s;
        if (i % 2) oval(s > 0 ? red : coral, x, y + 0.246, v, 0.104, 0.119, 0.104);
        else flower(x, y + 0.312, v, 0.154);
      }
    } else if (pond) {
      for (let j = 0; j < 3; j++) {
        const v = z + (j - 1) * 0.176,
          u = x + (j - 1) * 0.116;
        arc(j % 2 ? 0x349556 : 0x7eba42, u, y + 0.018 * j, v, 0, 0.184, j, tau - 0.34, 13);
      }
      flower(x, y + 0.047, z, 0.239);
      for (let j = 0; j < 3; j++)
        blade(0x659f39, x, y, z - 0.126, j * 2, 0.208, 0.041, 0.381 + j * 0.078, 0.082);
    } else {
      spray(x, y, z, 0.379, 0.321, 11);
      if (i % 2 === 0) crystal(x, y, z, 0.341, 0.408);
      else flower(x, y + 0.301, z, 0.211);
    }
  }
  function balconies() {
    for (const s of [-1, 1]) {
      const x = mid + 7.295 * s;
      for (const [from, to] of s < 0
        ? [
            [1, north],
            [south, 9.44],
          ]
        : [[1, 9.44]]) {
        const z = (from + to) / 2,
          len = to - from;
        slab(wood, x, 0.119, z, 0.603, 0.396, len, 0.129);
        slab(butter, x, 0.299, z, 0.681, 0.138, len, 0.149);
        slab(roof, x, 0.414, z, 0.714, 0.126, len, 0.158);
        slab(pond ? teal : dark, x, 0.469, z, 0.518, 0.047, len - 0.11, 0.16);
        for (const t of [-1, 1]) rail(honey, x + t * 0.302, 0.473, z, 0.053, 0.027, len - 0.25);
        for (let v = from + 0.165, i = 0; v < to; v += 0.684, i++) {
          if (i % 4) greenery(x, 0.497, v, i);
          else {
            slab(enamel, x, 0.331, v, 0.758, 0.523, 0.293, 0.086);
            slab(gold, x, 0.603, v, 0.772, 0.059, 0.325, 0.096);
            lamp(x, 0.626, v, 0.139);
          }
        }
      }
      // Tiered walls fall away to keep the east corridor open at x=13.
      for (let i = 0; i < 3; i++) {
        const h = [2.849, 1.917, 1.145][i],
          z = 1.247 + i * 0.563;
        slab(enamel, x, h / 2, z, 0.631, h, 0.617, 0.148);
        slab(honey, x, h, z, 0.691, 0.083, 0.668, 0.164);
        slab(roof, x, h + 0.094, z, 0.737, 0.143, 0.696, 0.177);
        greenery(x, h + 0.164, z, i);
      }
      finish(s < 0 ? "West balcony" : "East balcony");
    }
    slab(wood, mid, 0.017, 9.692, 14.94, 0.223, 0.429, 0.186);
    slab(gold, mid, 0.139, 9.692, 14.889, 0.064, 0.451, 0.194);
    slab(roof, mid, 0.208, 9.692, 14.814, 0.099, 0.46, 0.197);
    rail(honey, mid, 0.259, 9.698, 14.481, 0.019, 0.046);
    for (const x of [-0.512, 1.89, 4.094, 6.497, 8.537, 10.508, 13.495]) {
      slab(dark, x, 0.141, 9.698, 0.349, 0.376, 0.502, 0.108);
      slab(honey, x, 0.331, 9.698, 0.381, 0.078, 0.532, 0.112);
      lamp(x, 0.368, 9.698, 0.128);
    }
    for (let x = 0; x < map.width; x++) {
      if (map.tile(x, last) === 0x266) palm(x, last);
      else if (map.solid(x, last)) {
        drum(enamel, x, 0.21, last, 0.441, 0.418, 0.307);
        drum(honey, x, 0.437, last, 0.451, 0.077, 0.438);
        drum(pond ? teal : dark, x, 0.476, last, 0.389, 0.036);
        greenery(x, 0.503, last, 1);
      }
    }
    finish("Lobby palms and brass footlights");
  }

  function pier(x, z) {
    const width = orchard ? 0.663 : pond ? 0.707 : 0.752;
    slab(wood, x, 1.142, z, width, 2.302, 0.658, 0.158);
    slab(butter, x, 1.207, z, width - 0.089, 1.932, 0.701, 0.162);
    face(enamel, x, 1.241, z + 0.331, width - 0.281, 1.804, 0.109, 0.155);
    face(lining, x, 1.475, z + 0.387, 0.126, 1.022, 0.061, 0.061);
    for (const y of [0.206, 0.766, 2.175]) {
      slab(dark, x, y, z, width + 0.087, 0.136, 0.781, 0.173);
      slab(gold, x, y + 0.052, z, width + 0.098, 0.048, 0.796, 0.179);
    }
    slab(roof, x, 2.314, z, width + 0.182, 0.183, 0.859, 0.219);
    slab(butter, x, 2.415, z, width + 0.105, 0.062, 0.79, 0.162);
    if (orchard) {
      spray(x, 2.454, z, 0.593, 0.429, 16);
      flower(x - 0.187, 2.682, z + 0.163, 0.184);
      flower(x + 0.166, 2.801, z - 0.066, 0.154);
    } else if (pond) {
      drum(enamel, x, 2.484, z, 0.351, 0.104, 0.244);
      for (let j = 0; j < 8; j++) blade(0x74ae46, x, 2.538, z, (j * PI) / 4, 0.524, 0.211, 0.005, 0.131);
      flower(x, 2.618, z, 0.404);
    } else {
      drum(enamel, x, 2.484, z, 0.343, 0.089, 0.38, 8);
      crystal(x, 2.514, z, 0.438, 0.469);
    }
  }
  function shell() {
    slab(wood, mid, 1.081, 0.549, 15.069, 2.258, 1.097, 0.444);
    slab(0xffbd69, mid, 1.366, 0.77, 14.867, 1.635, 0.785, 0.34);
    for (const [y, c, h] of [
      [0.178, dark, 0.246],
      [0.669, amber, 0.193],
      [0.814, milk, 0.084],
      [1.988, wood, 0.178],
    ])
      rail(c, mid, y, 1.18, 14.46, h, 0.137);
    for (const x of [-0.364, 3, 6.86, 8, 12, 13.398]) {
      slab(wood, x, 1.036, 1.204, 0.216, 2.177, 0.245, 0.082);
      rail(honey, x, 1.406, 1.334, 0.071, 1.069, 0.03);
    }
    for (let x = 0; x < map.width; x++) {
      const id = map.tile(x, 2);
      if (id === 0x2a6 || id === 0x24f) pier(x, 2);
    }
    finish("Club pilasters • " + style);
  }

  // A shallow relief above the doors, tilted towards the field camera.
  // All layers from the distant peaks to the sill have physical separation.
  function ridge(c, z, points, base = 0.02) {
    for (let i = 0; i < points.length; i++) {
      const [x, y] = points[i];
      const j = vertex(x, base, z, 0, 0, 1, c, 0.64);
      vertex(x, y, z, 0, 0, 1, c, 1.18);
      if (i) quad(j - 2, j, j + 1, j - 1);
    }
  }
  function gallery() {
    at(
      0,
      2.067,
      0.962,
      () => {
        face(dark, mid, 0.931, -0.347, 15.245, 2.309, 0.672, 0.411);
        face(roof, mid, 0.922, -0.028, 15.087, 2.185, 0.236, 0.327);
        face(honey, mid, 0.927, 0.062, 14.836, 2.008, 0.144, 0.248);
        const sky = town.sky;
        for (const x of [-0.714, 13.714]) {
          vertex(x, 0.017, 0.146, 0, 0, 1, sky[0]);
          vertex(x, 0.966, 0.146, 0, 0, 1, sky[1]);
          vertex(x, 1.836, 0.146, 0, 0, 1, sky[2]);
        }
        const base = positions.length / 3 - 6;
        quad(base, base + 3, base + 4, base + 1);
        quad(base + 1, base + 4, base + 5, base + 2);
        const sun = town.sun;
        dial(0xffed9b, sun, 1.344, 0.16, 0.396, 0.018, 32);
        dial(0xffffcc, sun, 1.344, 0.179, 0.316, 0.024, 32);
        for (const [x, y, w] of town.clouds) {
          oval(butter, x, y, 0.216, w, 0.078, 0.038, 10);
          oval(milk, x + w * 0.19, y + 0.064, 0.22, w * 0.555, 0.118, 0.063);
          oval(white, x - w * 0.214, y + 0.089, 0.225, w * 0.318, 0.148, 0.058);
        }
        town.landscape({ at, ridge, oval, rail, stroke, arc, dial, random });
        for (const [c, y, d, h, w] of [
          [dark, 0.014, 0.982, 0.193, 14.979],
          [gold, 0.091, 1.006, 0.064, 14.907],
          [wood, 1.866, 0.52, 0.138, 14.966],
          [butter, 1.975, 0.576, 0.118, 15.16],
          [roof, 2.097, 0.726, 0.164, 15.33],
        ])
          slab(c, mid, y, 0.19, w, h, d, 0.307);
        for (const x of [-0.727, 13.727]) {
          slab(wood, x, 0.975, 0.278, 0.199, 1.923, 0.492, 0.09);
          rail(honey, x, 0.955, 0.528, 0.07, 1.74, 0.026);
        }
        town.trim({ at, arc, dial, face, rail, stroke, oval, spray, flower, blade, random });
        // Enamel crest with an inset catchlight and a town-specific surround.
        at(mid, 1.831, 0.581, () => {
          for (const s of [-1, 1])
            for (let i = 0; i < 3; i++) {
              const width = 1.41 - 0.292 * i;
              face(
                i === 1 ? gold : milk,
                s * (0.173 + width / 2),
                0.144 - i * 0.151,
                0,
                width,
                0.124,
                0.151,
                0.058,
              );
            }
          dial(dark, 0, 0, 0, 0.626, 0.293, 36);
          dial(gold, 0, 0, 0.141, 0.587, 0.139, 36);
          dial(enamel, 0, 0, 0.209, 0.529, 0.106, 36);
          at(
            0,
            0,
            0.266,
            () => {
              ball(0, 0, 0, 0.439);
              arc(0xffab65, 0, 0.008, 0, 0.314, 0.361, PI + 0.148, 0.912, 11);
            },
            0,
            half,
          );
          dial(honey, 0, 0, 0.301, 0.096, 0.047);
          oval(white, 0, 0, 0.322, 0.077, 0.077, 0.044);
        });
      },
      0,
      -0.494,
    );
    finish("Upper gallery • " + style);
  }

  deck();
  floor();
  decorateFloor();
  stairway();
  balconies();
  shell();
  desks();
  gallery();
}
