// Oceanic Museum • upper gallery. The cartridge owns the two populations,
// including the three arrivals on the same stair tile.
export const name = "Oceanic Museum 2F";
export const indoor = true;
export const actors = { 1: 8, 2: 2, 3: 3, 4: 3, 5: 2, 6: 4, 7: 3 };

const { sin, cos, PI, abs, min, max, exp, hypot } = Math;
const tau = 2 * PI,
  both = [-1, 1];
const ink = 0x17203d,
  navy = 0x163655,
  petrol = 0x125360,
  tide = 0x18858b,
  pool = 0x38baba,
  ice = 0x8de9df,
  foam = 0xe1fff2,
  blue = 0x2788b8;
const bark = 0x522c34,
  teak = 0x98432b,
  oak = 0xc66a38,
  honey = 0xf89b48,
  bronze = 0xad5930,
  brass = 0xee9d32,
  gold = 0xffcb58,
  gleam = 0xffeeac,
  cream = 0xffdaa0,
  china = 0xfff6da,
  ruby = 0xb12e39,
  coral = 0xff5741;
const smooth = (a, b, v) => {
  const t = max(0, min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export default function gallery({ T, root, map, random }) {
  const { width, height } = map;
  const center = (width - 1) / 2,
    edge = height - 0.5;
  const [stair] = map.warps;
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
  const tint = (c, f) => new T.Color(c).multiplyScalar(f);
  const surface = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
  const frame = new T.Matrix4(),
    p = new T.Vector3(),
    n = new T.Vector3();
  const rgb = new T.Color(),
    highlight = new T.Color(gleam);
  let pos = [],
    normals = [],
    colors = [],
    index = [];

  // Bake in small sections so the field compiler can cull either wing.
  function finish(label, floor = false) {
    const g = new T.BufferGeometry();
    for (const [k, a] of Object.entries({ position: pos, normal: normals, color: colors }))
      g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
    g.setIndex(index);
    const mesh = new T.Mesh(g, surface);
    mesh.name = label;
    if (floor) mesh.userData.fieldMaterial = 6;
    mesh.receiveShadow = true;
    mesh.castShadow = !floor;
    root.add(mesh);
    pos = [];
    normals = [];
    colors = [];
    index = [];
  }
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, scale = 1) {
    const old = frame.clone();
    frame.multiply(
      new T.Matrix4()
        .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
        .scale(p.setScalar(scale))
        .setPosition(x, y, z),
    );
    draw();
    frame.copy(old);
  }
  const flat = (x, y, z, draw) => at(x, y, z, draw, 0, -PI / 2);
  function point(c, x, y, z, nx, ny, nz, l = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    rgb.set(c);
    // Rolled metal catches a narrow skylight and a second, warm floor bounce.
    if (c === brass || c === gold || c === bronze) {
      const h = 0.46 * n.x + 0.72 * n.y + 0.52 * n.z;
      rgb.multiplyScalar(0.78 + 0.32 * n.y + 0.23 * n.z).lerp(highlight, 0.69 * exp(-52 * (h - 0.92) ** 2));
    }
    l *= 0.93 + 0.07 * n.y + 0.04 * n.z;
    colors.push(l * rgb.r, (0.97 * l + 0.03) * rgb.g, (0.86 * l + 0.14) * rgb.b);
    normals.push(n.x, n.y, n.z);
    return pos.push(p.x, p.y, p.z) / 3 - 1;
  }
  const count = () => pos.length / 3;
  const quad = (a, b, c, d) => index.push(a, b, c, a, c, d);
  function join(a, size) {
    for (let j = 0; j < size; j++) {
      const b = a + j,
        k = a + ((j + 1) % size);
      quad(b, k, k + size, b + size);
    }
  }
  function cap(a, size, top) {
    for (let j = 1; j < size - 1; j++) index.push(a, a + j + (top ? 0 : 1), a + j + (top ? 1 : 0));
  }

  // Rounded profiles for the timber mouldings, enamel and polished glass.
  function slab(c, x, y, z, w, h, d, radius = 0.035) {
    const r = min(w * 0.45, d * 0.45, radius),
      bevel = min(h * 0.36, r * 0.51, 0.046);
    const steps = r > 0.13 ? 5 : r > 0.048 ? 3 : 2,
      size = 4 * steps;
    for (let i = 0; i < 4; i++) {
      const a = count(),
        end = i === 0 || i === 3,
        s = i < 2 ? -1 : 1;
      for (let k = 0; k < 4; k++)
        for (let j = 0; j < steps; j++) {
          const t = ((k + j / (steps - 1)) * PI) / 2,
            u = sin(t),
            v = cos(t);
          const R = end ? r - bevel : r;
          point(
            c,
            x + (k < 2 ? 1 : -1) * (w / 2 - r) + R * u,
            y + s * (h / 2 - (end ? 0 : bevel)),
            z + (k === 0 || k === 3 ? 1 : -1) * (d / 2 - r) + R * v,
            end ? 0 : u,
            end ? s : 0,
            end ? 0 : v,
            [0.66, 0.73, 1, 1.04][i],
          );
        }
      if (i) join(a - size, size);
      if (end) cap(a, size, i === 3);
    }
  }
  const panel = (c, x, y, z, w, h, d, r) => at(x, y, z, () => slab(c, 0, 0, 0, w, d, h, r), 0, PI / 2);

  // Turning profiles run from keel to crown as [height, radius, colour, light].
  function turn(x, y, z, rings, size = 16) {
    for (const [i, [h, r, c, lum = 1]] of rings.entries()) {
      const a = rings[max(i - 1, 0)],
        b = rings[min(i + 1, rings.length - 1)];
      const first = count();
      for (let k = 0; k < size; k++) {
        const u = sin((k * tau) / size),
          v = cos((k * tau) / size);
        point(c, x + r * u, y + h, z + r * v, u * (b[0] - a[0]), a[1] - b[1], v * (b[0] - a[0]), lum);
      }
      if (i) join(first - size, size);
    }
    for (const s of both) {
      const [h, r, c, lum = 1] = s > 0 ? rings.at(-1) : rings[0],
        a = count();
      for (let k = 0; k < size; k++)
        point(c, x + r * sin((tau * k) / size), y + h, z + r * cos((tau * k) / size), 0, s, 0, lum);
      cap(a, size, s > 0);
    }
  }
  const drum = (c, x, y, z, r, h, k = 12) =>
    turn(
      x,
      y,
      z,
      [
        [-h / 2, r, c, 0.78],
        [h / 2, r, c],
      ],
      k,
    );
  const disc = (c, x, y, z, r, d, k = 16) => at(x, y, z, () => drum(c, 0, 0, 0, r, d, k), 0, PI / 2);
  function oval(c, x, y, z, rx, ry = rx, rz = rx, size = 10) {
    const rows = max(4, Math.ceil(size / 2)),
      bottom = point(c, x, y - ry, z, 0, -1, 0, 0.65);
    for (let j = 1; j < rows; j++) {
      const t = PI * (j / rows - 0.5),
        a = count();
      for (let i = 0; i < size; i++) {
        const u = sin((tau * i) / size) * cos(t),
          v = cos((tau * i) / size) * cos(t);
        point(c, x + u * rx, y + sin(t) * ry, z + v * rz, u / rx, sin(t) / ry, v / rz, 0.94 + 0.21 * sin(t));
      }
      if (j > 1) join(a - size, size);
    }
    const top = point(c, x, y + ry, z, 0, 1, 0, 1.12);
    for (let i = 0; i < size; i++) {
      const j = (i + 1) % size;
      index.push(bottom, bottom + 1 + j, bottom + 1 + i, top, top - size + i, top - size + j);
    }
  }
  function rod(c, a, b, r, k = 7) {
    const x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2];
    const d = hypot(x, y, z);
    at(
      a[0] + x / 2,
      a[1] + y / 2,
      a[2] + z / 2,
      () => {
        drum(c, 0, 0, 0, r, d, k);
      },
      Math.atan2(x, z),
      Math.atan2(hypot(x, z), y),
    );
  }
  function pipe(c, r, points, k = 7) {
    for (let i = 1; i < points.length; i++) rod(c, points[i - 1], points[i], r, k);
  }

  // Fine marquetry and enamel in the local XY plane.
  function enamel(c, z, pts) {
    const a = count();
    for (const [x, y] of pts) point(c, x, y, z, 0, 0, 1);
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(
      pts.map(([x, y]) => new T.Vector2(x, y)),
      [],
    ))
      index.push(a + i, a + j, a + k);
  }
  function ring(c, x, y, z, r, w, size = 32, start = 0, end = tau) {
    for (let i = 0; i <= size; i++) {
      const t = start + ((end - start) * i) / size,
        a = count();
      for (const R of [r - w / 2, r + w / 2]) point(c, x + R * cos(t), y + R * sin(t), z, 0, 0, 1);
      if (i) quad(a - 2, a - 1, a + 1, a);
    }
  }
  function ray(c, x, y, z, t, inner, outer, w) {
    enamel(
      c,
      z,
      [
        [-w / 2, inner],
        [-w / 2, outer],
        [w / 2, outer],
        [w / 2, inner],
      ].map(([u, v]) => [x + u * cos(t) + v * sin(t), y + v * cos(t) - u * sin(t)]),
    );
  }
  function star(x, y, z, r, a, b) {
    for (let i = 0; i < 8; i++) {
      const t = (i * PI) / 4,
        len = r * (i % 2 ? 0.64 : 1);
      const tip = [x + len * sin(t), y + len * cos(t)];
      for (const s of both)
        enamel(s < 0 ? a : b, z, [
          [x, y],
          tip,
          [x + r * 0.23 * sin(t + (s * PI) / 8), y + r * 0.23 * cos(t + (s * PI) / 8)],
        ]);
    }
  }

  // The only floor opening is north of the arrival tile. Keep the carpet
  // continuous under the actors, including the whole one-tile aisle at z=5.
  const obstacles = [];
  for (let z = 1; z < height; z++)
    for (let x = 0; x < width; x++) if (map.solid(x, z)) obstacles.push([x, z]);
  function carpet(x, z) {
    let d = min(x + 0.5, width - 0.5 - x, edge - z, z - 0.44);
    for (const [u, v] of obstacles) d = min(d, hypot(max(0, abs(x - u) - 0.39), max(0, abs(z - v) - 0.39)));
    // Tall panes cast slanted pools of warm light with cooler crossbars.
    const u = x + 0.56 * (z - 1) + 0.057 * sin(2.2 * z + x) + 0.022 * cos(8 * x - z);
    let sun = 0;
    for (const bay of [0.62, 2.23, 3.84, 8.42, 12.43, 15.5, 18.5, 21.5]) {
      const a = abs(u - bay);
      sun += (1 - smooth(0.52, 0.86, a)) * (0.31 + 0.69 * smooth(0.01, 0.21, a));
    }
    const caustic = sin(8 * x - 3 * z + sin(5 * z)) * sin(7 * z + 1.8 * x);
    const weave = (cos(2 * tau * (x + z)) + cos(2 * tau * (x - z))) * 0.023;
    const value = 0.86 + 0.11 * random() + weave + 0.057 * sin(1.3 * x + z) + 0.061 * caustic;
    const tint = mix(0x166174, 0x4bb9a4, smooth(1, 4.9, z) * 0.6 + 0.23);
    tint.lerp(
      new T.Color(0xffedac),
      0.34 * sun * (1 - smooth(3.2, 8.9, z)) * (0.84 + 0.13 * cos(2.6 * z) + 0.12 * caustic),
    );
    return tint.multiplyScalar(value).lerp(new T.Color(0x102940), 0.69 * exp(-4.7 * d));
  }
  const seam = [];
  for (let section = 0; section < width; section += 5) {
    const cols = 40,
      rows = 8 * (height - 1);
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const x = section - 0.5 + i / 8,
          z = 0.5 + j / 8;
        const c = !i && section ? seam[j] : carpet(x, z);
        if (i === cols) seam[j] = c;
        const v = point(c, x, 0, z, 0, 1, 0);
        if (i && j) quad(v - cols - 2, v - 1, v, v - cols - 1);
      }
    finish("Sunwashed sea wool", true);
  }
  flat(8.36, 0.003, 5.78, () => {
    const flax = 0xedd28a,
      kelp = 0x166174;
    ring(kelp, 0, 0, 0, 1.31, 0.29, 72);
    for (const r of [1.19, 1.42]) ring(flax, 0, 0, 0.002, r, 0.022, 72);
    for (let i = 0; i < 48; i++)
      ray(
        i % 6 ? 0x7dbbb0 : flax,
        0,
        0,
        0.002,
        (i * tau) / 48,
        1.24,
        i % 3 ? 1.31 : 1.37,
        i % 6 ? 0.022 : 0.047,
      );
    ring(kelp, 0, 0, 0.002, 0.73, 0.046, 48);
    ring(flax, 0, 0, 0.003, 0.79, 0.018, 48);
    star(0, 0, 0.005, 1.16, kelp, flax);
    enamel(0xf37951, 0.007, [
      [0, 1.16],
      [-0.065, 0.6],
      [0.065, 0.6],
    ]);
    ring(0xffdda0, 0, 0, 0.009, 0.16, 0.063, 24);
    for (let i = 0; i < 8; i++) {
      const t = ((i + 0.5) * PI) / 4;
      ring(flax, 0.92 * sin(t), 0.92 * cos(t), 0.003, 0.048, 0.025, 10);
    }
  });
  finish("Compass rose", true);

  // Cutaway shaped like a varnished hull, with a flush brass stringer.
  for (const [y, h, extra, c] of [
    [-0.68, 0.18, 0.06, ink],
    [-0.53, 0.18, 0.24, navy],
    [-0.428, 0.05, 0.32, brass],
    [-0.287, 0.24, 0.34, teak],
    [-0.135, 0.08, 0.42, honey],
    [-0.065, 0.1, 0.3, bark],
  ])
    slab(c, center, y, edge / 2 + 0.25, width + extra, h, edge - 0.5 + extra, 0.24);
  for (const side of both) {
    const x = center + (side * width) / 2;
    slab(oak, x + side * 0.131, 0.014, 4.46, 0.249, 0.14, 8.34, 0.085);
    slab(brass, x + side * 0.045, 0.089, 4.48, 0.043, 0.027, 8.05);
    for (const [dx, c] of [
      [0.13, cream],
      [0.195, tide],
    ])
      slab(c, x - dx * side, 0.004, 4.55, 0.026, 0.007, 7.62);
    for (let i = 0; i < 8; i++) drum(gold, x + side * 0.138, 0.089, 0.95 + i, 0.034, 0.032, 8);
  }
  slab(oak, center, 0.007, edge + 0.069, width + 0.32, 0.128, 0.23, 0.077);
  slab(gold, center, 0.077, edge + 0.028, width + 0.1, 0.023, 0.037);
  for (const [dz, c] of [
    [0.115, cream],
    [0.184, tide],
  ])
    slab(c, center, 0.004, edge - dz, width - 0.26, 0.007, 0.027);
  for (let i = 0; i < width; i++) {
    disc(bronze, i, -0.277, edge + 0.168, 0.078, 0.023, 10);
    disc(gold, i, -0.277, edge + 0.193, 0.044, 0.029, 8);
  }
  finish("Teak and copper cutaway");

  // Port windows. The distant shore and the sailing boats are shallow
  // reliefs behind the muntins, visible even at the cutaway camera pitch.
  function windowBay(x, w, low, sail) {
    at(x, 0, 0.62, () => {
      const top = 2.51,
        r = w * 0.5,
        horizon = low + (top - low) * 0.48;
      for (const [offset, c, z] of [
        [0.115, bark, 0],
        [0.079, brass, 0.019],
        [0.038, petrol, 0.037],
      ]) {
        const arc = Array.from({ length: 21 }, (_, i) => [
          (r + offset) * cos((i * PI) / 20),
          top + (0.59 + offset) * sin((i * PI) / 20),
        ]);
        enamel(c, z, [[-r - offset, low - offset], [r + offset, low - offset], ...arc]);
      }
      for (let i = 0; i <= 20; i++) {
        const t = (i * PI) / 20,
          u = r * cos(t),
          v = top + 0.59 * sin(t);
        const a = point(tint(0xfff4b9, 1.7), u, horizon, 0.05, 0, 0, 1);
        point(tint(0x8aebff, 1.36), u, v, 0.05, 0, 0, 1);
        if (i) quad(a - 2, a - 1, a + 1, a);
      }
      for (const [h, c] of [
        [low, 0x60d6da],
        [horizon, 0x50adc7],
      ]) {
        const a = point(c, -r, h, 0.05, 0, 0, 1);
        point(c, r, h, 0.05, 0, 0, 1);
        if (h === horizon) quad(a - 2, a - 1, a + 1, a);
      }
      const hills = Array.from({ length: 15 }, (_, i) => {
        const u = r * (1 - i / 7);
        return [u, horizon + 0.023 + 0.143 * cos(3.5 * (x + u)) ** 4 + 0.063 * random()];
      });
      enamel(0x7dc7be, 0.056, [[-r, horizon], [r, horizon], ...hills]);
      for (let j = 0; j < 11; j++) {
        const u = (random() - 0.5) * w * 0.69,
          v = low + random() * (horizon - low);
        ray(j % 3 ? 0xa0fbeb : foam, u, v, 0.062, PI / 2, -0.066, random() * r * 0.29, 0.018);
      }
      if (sail)
        at(-0.19 * w, horizon - 0.16, 0.072, () => {
          enamel(0x447092, 0, [
            [-0.17, 0],
            [0.16, 0],
            [0.1, -0.061],
            [-0.12, -0.061],
          ]);
          enamel(china, 0, [
            [0.026, 0.025],
            [0.16, 0.041],
            [0.022, 0.34],
          ]);
          enamel(foam, 0, [
            [-0.15, 0.047],
            [-0.007, 0.022],
            [-0.013, 0.29],
          ]);
          enamel(coral, 0, [
            [0.022, 0.28],
            [0.022, 0.35],
            [0.114, 0.31],
          ]);
        });
      // Slanting glints, recessed sash and arched fanlight.
      for (const s of both) {
        const u = s * w * 0.26;
        enamel(tint(0xd4fcff, 1.28), 0.082, [
          [u - 0.19, low + 0.065],
          [u - 0.09, low + 0.065],
          [u + 0.19, top - 0.064],
          [u + 0.15, top - 0.064],
        ]);
        slab(cream, s * (r + 0.045), (top + low) / 2, 0.119, 0.098, top - low + 0.1, 0.139);
        rod(gleam, [0, top, 0.122], [s * r * 0.76, top + 0.381, 0.122], 0.021);
      }
      slab(cream, 0, top, 0.139, w + 0.19, 0.076, 0.12);
      slab(gleam, 0, (top + low) / 2, 0.13, 0.043, top - low, 0.082);
      slab(oak, 0, low - 0.04, 0.16, w + 0.24, 0.142, 0.35, 0.056);
      slab(cream, 0, low + 0.02, 0.16, w + 0.26, 0.063, 0.38, 0.054);
    });
  }
  function pier(x) {
    slab(teak, x, 1.65, 0.79, 0.26, 3.33, 0.48, 0.087);
    slab(oak, x, 1.74, 1.014, 0.18, 2.74, 0.093);
    for (const s of both) slab(honey, x + s * 0.06, 1.79, 1.062, 0.024, 2.1, 0.029);
    for (const [y, c, w, h] of [
      [0.18, navy, 0.41, 0.41],
      [0.427, brass, 0.39, 0.083],
      [0.55, petrol, 0.32, 0.14],
      [2.97, brass, 0.33, 0.088],
      [3.13, bark, 0.412, 0.213],
      [3.31, gold, 0.46, 0.091],
    ])
      slab(c, x, y, 0.82, w, h, 0.28 + w, 0.079);
  }
  function wall(l, r, west) {
    const x = (l + r) / 2,
      w = r - l;
    slab(cream, x, 1.618, 0.289, w, 3.31, 0.61, 0.061);
    slab(petrol, x, 0.493, 0.746, w, 1.045, 0.47, 0.05);
    for (let dx = l + 0.18; dx < r; dx += 0.367) slab(tide, dx, 0.59, 0.997, 0.295, 0.696, 0.067, 0.029);
    for (const [y, c, h, d] of [
      [0.088, bark, 0.204, 0.761],
      [0.216, bronze, 0.093, 0.673],
      [1, oak, 0.113, 0.64],
      [1.096, gold, 0.061, 0.716],
      [3.223, teak, 0.137, 0.67],
      [3.315, brass, 0.044, 0.76],
      [3.414, petrol, 0.16, 0.846],
      [3.524, teak, 0.094, 0.93],
    ])
      slab(c, x, y, 0.552, w + 0.047, h, d, 0.042);
    // Visible cut through the cornice. Pin the gold stringing into the
    // centre of each scarf joint with a dark blue enamel lozenge.
    slab(bark, x, 3.571, 0.552, w - 0.064, 0.027, 0.699, 0.117);
    for (const s of both) slab(gold, x, 3.579, 0.552 + 0.36 * s, w - 0.088, 0.034, 0.024, 0.01);
    const bays = west ? [-0.44, 1.41, 3.03, 5.09] : [6.91, 9.97, 11.17, 14, 17, 19.43];
    for (let j = 1; j < bays.length; j++) {
      const a = bays[j - 1],
        b = bays[j],
        u = (a + b) * 0.5;
      slab(teak, u, 3.581, 0.552, b - a - 0.056, 0.031, 0.606, 0.101);
      for (const s of both) slab(oak, u, 3.596, 0.552 + 0.201 * s, b - a - 0.25, 0.016, 0.028);
      flat(u, 3.599, 0.552, () => {
        enamel(gold, 0, [
          [-0.351, 0],
          [0, 0.131],
          [0.351, 0],
          [0, -0.131],
        ]);
        enamel(petrol, 0.004, [
          [-0.279, 0],
          [0, 0.101],
          [0.279, 0],
          [0, -0.101],
        ]);
        star(0, 0, 0.008, 0.079, gleam, gold);
      });
    }
    if (west) {
      for (const u of [0.6, 2.22, 3.84]) windowBay(u, 1.31, 1.27, u !== 2.22);
      for (const u of [-0.34, 4.78]) pier(u);
    } else {
      for (const u of [8.43, 12.42, 15.5, 18.32]) windowBay(u, 1.68, 2.037, false);
      for (const u of [7.24, 10, 11.17, 14, 17, 19.41]) pier(u);
    }
    finish(west ? "West arcade · Slateport harbour" : "East arcade · high lights");
  }
  wall(-0.56, stair.x - 0.81, true);
  wall(stair.x + 0.81, width - 0.438, false);

  function lamp(x, y, z) {
    disc(bronze, x, y, z, 0.147, 0.072);
    turn(
      x,
      y,
      z + 0.143,
      [
        [-0.268, 0.047, bronze],
        [-0.177, 0.13, brass],
        [-0.134, 0.126, gold],
        [-0.112, 0.098, gleam],
        [0.068, 0.119, tint(0xffed9a, 1.94)],
        [0.138, 0.094, china],
        [0.145, 0.164, brass],
        [0.182, 0.137, gold],
        [0.24, 0.052, bronze],
      ],
      10,
    );
    for (const s of both)
      rod(bronze, [x + s * 0.077, y - 0.144, z + 0.228], [x + s * 0.087, y + 0.142, z + 0.231], 0.014);
    oval(gold, x, y + 0.253, z + 0.143, 0.049);
  }
  for (const u of [-0.34, 4.78, 7.24, 11.17, 14, 17, 19.41]) lamp(u, 2.13, 1.089);
  finish("Port lanterns");

  at(stair.x, 0, stair.z, () => {
    // Darken each tread as the stairs drop away. The top nosing is entirely
    // beyond the warp. The camera can see the flight through the open head.
    slab(ink, 0, 0.271, -1.952, 2.02, 2.376, 0.14);
    for (let i = 0; i < 8; i++) {
      const y = -0.062 - 0.076 * i,
        z = -0.59 - i * 0.172,
        f = 1 - 0.125 * i;
      slab(tint(oak, f), 0, y - 0.065, z, 1.7, 0.13, 0.181, 0.01);
      slab(tint(ruby, f), 0, y - 0.025, z, 1.045, 0.072, 0.177, 0.009);
      slab(tint(gold, f), 0, y + 0.012, z + 0.057, 1.46, 0.017, 0.023, 0.006);
    }
    for (const s of both) {
      slab(navy, s * 0.95, 0.371, -0.833, 0.32, 2.306, 2.39, 0.078);
      slab(navy, s * 0.95, 2.392, -0.279, 0.32, 1.886, 1.281, 0.062);
      slab(teak, s * 0.874, 1.681, 0.235, 0.279, 3.36, 0.217, 0.063);
      slab(brass, s * 0.747, 1.836, 0.271, 0.057, 2.207, 0.13);
      for (let k = 0; k < 4; k++) {
        const x = s * (0.7 - 0.024 * k),
          z = -0.48 - k * 0.415,
          y = 0.605 - 0.198 * k;
        rod(bronze, [x, y - 0.678, z], [x, y, z], 0.039);
        oval(gold, x, y, z, k ? 0.05 : 0.094);
      }
      rod(brass, [s * 0.7, 0.605, -0.48], [s * 0.628, 0.011, -1.725], 0.043);
      turn(s * 0.77, 0, 0.198, [
        [0, 0.216, ink],
        [0.18, 0.207, petrol],
        [0.27, 0.17, brass],
        [0.312, 0.143, gold],
        [0.382, 0.136, teak],
        [0.708, 0.133, oak],
        [0.764, 0.153, brass],
        [0.813, 0.124, gold],
      ]);
      oval(gold, s * 0.77, 0.874, 0.198, 0.093);
    }
    panel(teak, 0, 3.092, -0.421, 1.892, 0.952, 1.139, 0.119);
    panel(petrol, 0, 3.114, -0.016, 2.044, 0.876, 0.379, 0.158);
    slab(gold, 0, 3.588, -0.409, 2.093, 0.076, 1.356, 0.087);
    slab(petrol, 0, 3.633, -0.408, 1.986, 0.077, 1.259, 0.116);
    flat(0, 3.678, -0.491, () => {
      ring(brass, 0, 0, 0, 0.441, 0.047);
      star(0, 0, 0.004, 0.397, gleam, brass);
      for (const s of both)
        for (let k = 0; k < 3; k++)
          ray(gold, s * 0.516, 0.134 * (k - 1), 0, (s * PI) / 2, 0, k === 1 ? 0.357 : 0.23, 0.044);
    });
    at(
      0,
      3.202,
      0.321,
      () => {
        panel(gold, 0, 0, -0.114, 1.642, 0.826, 0.138, 0.243);
        panel(navy, 0, 0, -0.061, 1.527, 0.726, 0.104, 0.207);
        enamel(gold, 0, [
          [-0.44, 0.207],
          [-0.343, 0.207],
          [-0.343, -0.018],
          [-0.196, -0.018],
          [-0.39, -0.211],
          [-0.588, -0.018],
          [-0.44, -0.018],
        ]);
        enamel(china, 0, [
          [-0.11, 0.107],
          [0.025, 0.201],
          [0.094, 0.201],
          [0.094, -0.124],
          [0.18, -0.124],
          [0.18, -0.195],
          [-0.079, -0.195],
          [-0.079, -0.124],
          [0.01, -0.124],
          [0.01, 0.092],
          [-0.073, 0.04],
        ]);
        enamel(china, 0, [
          [0.263, -0.195],
          [0.263, 0.2],
          [0.549, 0.2],
          [0.549, 0.118],
          [0.351, 0.118],
          [0.351, 0.036],
          [0.505, 0.036],
          [0.505, -0.042],
          [0.351, -0.042],
          [0.351, -0.195],
        ]);
      },
      0,
      -0.33,
    );
    slab(ruby, 0, 0.005, 0.05, 1.064, 0.01, 1.087, 0.089);
    for (const s of both) slab(gold, s * 0.423, 0.013, 0.05, 0.028, 0.007, 1.064);
    slab(gleam, 0, 0.012, 0.517, 0.882, 0.005, 0.021);
  });
  finish("Descent to 1F");

  // Individual folded blades curve out from shaded rosettes. Brass tubs
  // sit within the wall and the divider, never in the viewing aisles.
  function garden(x, y, z, w, d, h) {
    slab(navy, x, y + 0.126, z, w, 0.252, d, 0.13);
    slab(brass, x, y + 0.251, z, w + 0.024, 0.077, d + 0.021, 0.102);
    slab(bark, x, y + 0.289, z, w - 0.067, 0.036, d - 0.054, 0.065);
    const plants = Math.ceil(w * d * 8);
    for (let j = 0; j < plants; j++) {
      const cx = x + w * 0.79 * ((j + 0.5) / plants - 0.5),
        cz = z + d * 0.34 * (random() - 0.5);
      oval(0x246948, cx, y + 0.322, cz, 0.177, 0.086, 0.146, 8);
      for (let i = 0; i < 9; i++) {
        const t = i * 2.4 + random(),
          reach = (0.11 + 0.19 * random()) * min(1, d * 1.88);
        const ht = h * (0.38 + 0.73 * random()),
          span = 0.043 + 0.063 * random();
        const color = [0x197665, 0x44983d, 0x76bc42, 0x2e9e69][i % 4];
        for (let k = 0; k <= 4; k++) {
          const u = k / 4,
            r = u ** 1.48 * reach;
          for (const s of [-1, 0, 1]) {
            const a = s * span * (0.05 + sin(PI * u * 0.94));
            const v = point(
              mix(color, 0xd7eb68, u ** 3 * 0.65),
              cx + r * sin(t) + a * cos(t),
              y + 0.261 + ht * (1.59 * u - 0.78 * u ** 3) + (s ? 0 : 0.026),
              cz + r * cos(t) - a * sin(t),
              s * 0.5 * cos(t) - sin(t) * (1 - u),
              0.41 + u,
              -s * 0.5 * sin(t) - cos(t) * (1 - u),
              0.33 + 0.76 * u,
            );
            if (k && s > -1) quad(v - 4, v - 1, v, v - 3);
          }
        }
      }
      if (j % 2 === 0) {
        const cy = y + 0.29 + 0.59 * h;
        rod(0x609a42, [cx, y + 0.33, cz], [cx, cy, cz], 0.013, 5);
        for (let i = 0; i < 5; i++)
          oval(
            coral,
            cx + 0.061 * sin((tau * i) / 5),
            cy,
            cz + 0.061 * cos((tau * i) / 5),
            0.053,
            0.067,
            0.049,
            6,
          );
        oval(gold, cx, cy + 0.045, cz, 0.046, 0.04, 0.046, 6);
      }
    }
  }
  for (const x of [0.613, 3.88]) {
    for (const s of both) {
      const u = x + s * 0.411;
      rod(bronze, [u, 0.068, 1.01], [u, 0.39, 1.342], 0.052);
      slab(teak, u, 0.259, 1.029, 0.152, 0.43, 0.128);
    }
    garden(x, 0.387, 1.179, 1.424, 0.423, x < 1 ? 0.866 : 0.71);
  }
  // A mahogany helm at the end of the spine, visible from both galleries.
  slab(navy, 10, 0.192, 2.211, 0.943, 0.402, 2.469, 0.21);
  slab(brass, 10, 0.419, 2.211, 0.927, 0.076, 2.472, 0.21);
  slab(oak, 10, 0.686, 2.179, 0.806, 0.516, 2.423, 0.218);
  slab(honey, 10, 0.932, 2.176, 0.89, 0.092, 2.448, 0.228);
  garden(10, 0.977, 1.866, 0.726, 1.197, 0.812);
  turn(
    10,
    0.957,
    2.94,
    [
      [0, 0.421, brass],
      [0.088, 0.43, gold],
      [0.147, 0.349, navy],
      [0.314, 0.296, petrol],
      [1.031, 0.296, tide],
      [1.094, 0.36, brass],
      [1.148, 0.367, gold],
      [1.224, 0.33, teak],
      [1.288, 0.344, honey],
    ],
    20,
  );
  flat(10, 2.25, 2.94, () => {
    disc(navy, 0, 0, 0, 0.277, 0.021, 24);
    ring(gold, 0, 0, 0.014, 0.242, 0.027, 24);
    star(0, 0, 0.016, 0.198, gleam, coral);
  });
  at(
    10,
    1.671,
    3.21,
    () => {
      disc(bark, 0, 0, 0, 0.42, 0.114, 32);
      disc(brass, 0, 0, 0.069, 0.381, 0.071, 32);
      disc(navy, 0, 0, 0.112, 0.318, 0.037, 32);
      for (let i = 0; i < 8; i++)
        at(
          0,
          0,
          0,
          () => {
            turn(
              0,
              0,
              0.139,
              [
                [0.086, 0.031, brass],
                [0.15, 0.02, gleam],
                [0.318, 0.027, gold],
                [0.38, 0.035, bronze],
                [0.444, 0.024, teak],
                [0.514, 0.047, oak],
                [0.55, 0.029, brass],
              ],
              8,
            );
            disc(gleam, 0, 0.36, 0.162, 0.028, 0.022, 8);
          },
          0,
          0,
          (tau * (i + 0.5)) / 8,
        );
      disc(gold, 0, 0, 0.169, 0.135, 0.071);
      disc(ink, 0, 0, 0.21, 0.096, 0.028);
      star(0, 0, 0.228, 0.082, gleam, gold);
    },
    0,
    -0.25,
    0,
    0.916,
  );
  finish("The ship’s wheel and tropical planters");

  // Edge-lit glass. The packed field has no alpha channel for transparency,
  // so the reflected sash and doubled green edge are part of the geometry.
  function vitrine(w, d, h) {
    const r = d * 0.185;
    for (const [c, y, t, cut] of [
      [bark, 0.086, 0.172, 0.11],
      [oak, 0.192, 0.085, 0.014],
      [brass, 0.252, 0.053, 0],
      [navy, 0.326, 0.098, 0.056],
      [blue, 0.45, 0.16, 0.103],
      [tide, 0.604, 0.151, 0.096],
      [ice, 0.696, 0.036, 0.092],
      [brass, 0.753, 0.084, 0.02],
      [foam, 0.826, 0.072, 0],
      [pool, 0.903, 0.088, 0.025],
      [ice, 0.979, 0.056, 0.067],
    ])
      slab(c, 0, h * y, 0, w - cut, h * t, d - cut, r);
    // Dark mirror under each hull, rising through turquoise into a
    // white-green bevel. Leave the mounts in contact with the top sheet.
    const rows = d > 1 ? 16 : 12,
      cols = d > 1 ? 32 : 16;
    const rx = w / 2 - 0.096,
      rz = d / 2 - 0.096,
      radius = r * 0.87;
    for (let j = 0; j <= rows; j++) {
      const z = rz * ((2 * j) / rows - 1),
        dz = max(0, abs(z) - rz + radius);
      const reach = rx - radius + Math.sqrt(max(0, radius ** 2 - dz ** 2));
      for (let i = 0; i <= cols; i++) {
        const x = reach * ((2 * i) / cols - 1);
        // Curved bands of refracted light converge at the glass bevel.
        const wave = sin(9 * z + 2 * x + 1.6 * sin(4 * x - z));
        const swell = cos(8 * x - 5 * z + 1.4 * cos(7 * z + x));
        const glint = max(0, wave + 0.52 * swell - 0.55) ** 2;
        const halo = 1 - exp(-9 * (z / rz) ** 2 - 1.41 * (x / rx) ** 4);
        const c = mix(0x092555, 0x139daf, 0.85 * halo + 0.08 * swell + 0.07);
        const rim = min(reach - abs(x), rz - abs(z));
        c.lerp(new T.Color(0x95f6ec), 0.62 * exp(-rim * 9) + 0.035 + glint * 0.36);
        const bevel = rim < 0.005;
        const v = point(
          c,
          x,
          h + (bevel ? 0.001 : 0.022),
          z,
          bevel && j && j < rows ? x * 0.36 : 0,
          1,
          bevel ? z * 0.59 : 0,
        );
        if (i && j) quad(v - cols - 2, v - 1, v, v - cols - 1);
      }
    }
    for (const s of both) {
      for (const side of both) {
        const x = s * (w / 2 - r * 0.72),
          z = side * (d / 2 - r * 0.72);
        turn(
          x,
          0,
          z,
          [
            [0.23 * h, 0.061, bronze],
            [0.32 * h, 0.072, gold],
            [0.38 * h, 0.051, brass],
            [0.67 * h, 0.051, brass],
            [0.746 * h, 0.067, gold],
            [0.79 * h, 0.066, bronze],
          ],
          8,
        );
        drum(brass, x, h + 0.018, z, 0.047, 0.024, 8);
      }
      for (let i = 0; i < 2; i++) {
        const u = s * (w * 0.319 + 0.082 * i);
        const z = d / 2 - 0.043,
          v = 0.321 * h,
          t = 0.237 * h,
          a = i ? 0.025 : 0.055;
        enamel(i ? ice : foam, z, [
          [u, v],
          [u + a, v],
          [u + t + a, v + t],
          [u + t, v + t],
        ]);
      }
    }
    const top = h + 0.026;
    flat(0, top, 0, () => {
      for (let j = 0; j < 20 * d; j++) {
        const x = (random() - 0.5) * (w - 0.69),
          y = (random() - 0.5) * (d - 0.33);
        const a = 0.031 + random() ** 2 * 0.218;
        enamel(j % 4 ? 0x58cbd2 : 0xb6eeea, 0, [
          [x - a, y],
          [x + a * 0.47, y + 0.017],
          [x + a, y + 0.007],
          [x + 0.02, y - 0.022],
        ]);
      }
      for (const s of both) {
        const x = s * w * (d > 1 ? 0.368 : 0.309);
        const lean = d * 0.124;
        for (const [offset, width, c] of [
          [0, 0.041, ice],
          [0.076, 0.016, foam],
        ]) {
          const a = x - lean + offset,
            b = x + lean + offset;
          enamel(c, 0.002, [
            [a - width, -d * 0.31],
            [a + width, -d * 0.31],
            [b + width * 0.32, d * 0.27],
            [b - width * 0.32, d * 0.27],
          ]);
        }
      }
    });
  }

  // Sloping brass catalogue cards use the wave crest of the museum and
  // punched tally marks to distinguish paired exhibits.
  function plaque(x, y, z, w, marks = 1, pitch = -0.65) {
    at(
      x,
      y,
      z,
      () => {
        panel(bronze, 0, 0, 0, w, 0.222, 0.068, 0.045);
        panel(gleam, 0, 0, 0.036, w - 0.036, 0.188, 0.024, 0.047);
        const a = w * 0.5;
        for (const s of both) disc(brass, s * (a - 0.064), 0, 0.053, 0.017, 0.011, 6);
        for (let i = 0; i < marks; i++)
          ray(navy, -0.11 + 0.042 * (i - (marks - 1) / 2), 0, 0.052, 0, -0.047, 0.046, 0.023);
        for (const h of [-0.029, 0.029])
          for (let i = 0; i < 12; i++) {
            const u = i / 12,
              L = a - 0.117;
            const q = (t, v) => [L * t, h + 0.017 * sin(3 * PI * t) + v];
            const b = u + 1 / 12;
            enamel(petrol, 0.052, [q(u, 0), q(b, 0), q(b, 0.021), q(u, 0.021)]);
          }
      },
      0,
      pitch,
    );
  }
  function porthole(x, y, z, r) {
    disc(brass, x, y, z, r, 0.034, 12);
    disc(navy, x, y, z + 0.019, 0.79 * r, 0.018, 12);
    disc(blue, x, y, z + 0.03, 0.615 * r, 0.008, 12);
    oval(foam, x - 0.19 * r, y + 0.23 * r, z + 0.037, 0.31 * r, 0.147 * r, 0.008, 6);
  }

  // The larger west plinth carries two distinct models, with a clear
  // separation at x=3.5 where the inspection script changes.
  at(3.5, 0, 3.5, () => {
    vitrine(3.869, 1.846, 0.591);
    plaque(-0.733, 0.566, 0.874, 0.862, 1);
    plaque(0.963, 0.566, 0.874, 0.72, 2);
    for (const x of [-1.014, -0.385, 0.983]) {
      drum(bronze, x, 0.699, 0, 0.131, 0.163);
      drum(gold, x, 0.772, 0, 0.163, 0.041);
    }
    // Tapered pressure hull with a plated dorsal tower and four dive planes.
    at(
      -0.671,
      1.013,
      0,
      () => {
        at(
          0,
          0,
          0,
          () =>
            turn(
              0,
              0,
              0,
              [
                [-0.946, 0.052, navy],
                [-0.854, 0.094, teak],
                [-0.773, 0.102, brass],
                [-0.493, 0.234, brass],
                [-0.391, 0.277, gold],
                [-0.37, 0.293, bronze],
                [-0.354, 0.302, gleam],
                [-0.316, 0.306, brass],
                [-0.307, 0.295, teak],
                [-0.286, 0.3, brass],
                [0.086, 0.333, gold],
                [0.29, 0.322, brass],
                [0.345, 0.306, bronze],
                [0.352, 0.318, navy],
                [0.392, 0.308, petrol],
                [0.404, 0.304, gold],
                [0.415, 0.294, gleam],
                [0.437, 0.278, brass],
                [0.464, 0.274, gleam],
                [0.48, 0.271, navy],
                [0.536, 0.241, petrol],
                [0.625, 0.172, blue],
                [0.674, 0.066, ice],
                [0.681, 0.026, foam],
              ],
              20,
            ),
          0,
          0,
          -PI / 2,
        );
        for (let i = 0; i < 4; i++)
          at(
            -0.998,
            0,
            0,
            () => {
              oval(gold, 0, 0.084, 0, 0.025, 0.089, 0.046, 8);
              slab(petrol, 0.221, 0.164, 0, 0.214, 0.205, 0.056, 0.021);
              slab(coral, 0.221, 0.264, 0, 0.213, 0.047, 0.059, 0.021);
            },
            0,
            (i * PI) / 2,
          );
        rod(ink, [-1.062, 0, 0], [-0.91, 0, 0], 0.04);
        for (const s of both) {
          oval(brass, 0.182, -0.091, s * 0.332, 0.172, 0.04, 0.204);
          oval(petrol, 0.198, -0.089, s * 0.472, 0.137, 0.04, 0.077);
          at(
            0,
            0,
            0,
            () => {
              for (const i of [-1, 0, 1]) porthole(s * i * 0.202, 0.042, 0.321 + 0.007 * i, 0.078);
            },
            s < 0 ? PI : 0,
          );
        }
        // Hooded induction vents inset along the slope behind the tower.
        for (const [x, y] of [
          [-0.588, 0.197],
          [-0.513, 0.226],
          [-0.438, 0.256],
        ])
          at(
            x,
            y,
            0,
            () => {
              slab(bronze, 0, -0.006, 0, 0.055, 0.048, 0.18, 0.018);
              slab(ink, 0, 0.018, 0, 0.029, 0.012, 0.136, 0.009);
            },
            0,
            0,
            0.39,
          );
        slab(ink, -0.083, 0.291, 0, 0.477, 0.091, 0.253, 0.107);
        slab(brass, -0.09, 0.378, 0, 0.387, 0.194, 0.24, 0.094);
        slab(petrol, -0.09, 0.447, 0, 0.39, 0.073, 0.247, 0.084);
        slab(gold, -0.09, 0.497, 0, 0.421, 0.047, 0.261, 0.092);
        pipe(brass, 0.039, [
          [-0.027, 0.494, 0],
          [-0.027, 0.646, 0],
          [0.013, 0.686, 0],
          [0.105, 0.686, 0],
        ]);
        rod(navy, [0.09, 0.686, 0], [0.134, 0.686, 0], 0.052);
        rod(bronze, [-0.191, 0.49, 0], [-0.191, 0.619, 0], 0.024);
        oval(coral, -0.191, 0.626, 0, 0.046);
      },
      0.21,
    );

    // Survey bathysphere with twin skids, manipulator, lamps and dome.
    at(
      0.998,
      1.083,
      0,
      () => {
        oval(brass, 0, 0, 0, 0.374, 0.346, 0.339, 16);
        disc(ink, 0, 0.01, 0.186, 0.314, 0.109, 20);
        disc(gold, 0, 0.01, 0.251, 0.291, 0.076, 20);
        // Recess the blue lens inside a gasket and six brass dogs.
        ring(petrol, 0, 0.01, 0.292, 0.25, 0.029, 28);
        for (let j = 0; j < 6; j++) {
          const t = (j * tau) / 6;
          disc(gleam, 0.273 * cos(t), 0.01 + 0.273 * sin(t), 0.297, 0.017, 0.025, 6);
        }
        oval(0x105589, 0, 0.016, 0.263, 0.248, 0.232, 0.182, 18);
        oval(0x85eafa, -0.081, 0.148, 0.393, 0.113, 0.041, 0.021);
        oval(foam, 0.079, 0.156, 0.389, 0.038, 0.026, 0.014);
        for (const s of both) {
          rod(petrol, [s * 0.207, -0.319, -0.21], [s * 0.207, -0.319, 0.27], 0.045);
          rod(brass, [s * 0.207, -0.32, 0.02], [s * 0.207, -0.186, 0.02], 0.033);
          disc(navy, s * 0.223, 0.262, 0.146, 0.085, 0.103, 10);
          disc(gleam, s * 0.223, 0.262, 0.205, 0.065, 0.023, 10);
          pipe(bronze, 0.029, [
            [s * 0.3, -0.069, 0.063],
            [s * 0.46, -0.128, 0.142],
            [s * 0.411, -0.173, 0.349],
          ]);
          oval(gold, s * 0.46, -0.128, 0.142, 0.054);
          for (const u of both)
            rod(ink, [s * 0.411, -0.173, 0.34], [s * 0.417 + u * 0.044, -0.152, 0.423], 0.017);
        }
        drum(petrol, 0, 0.321, 0, 0.141, 0.056);
        drum(gold, 0, 0.366, 0, 0.116, 0.048);
        oval(coral, 0, 0.403, 0, 0.062);
      },
      -0.306,
      -0.29,
    );
  });
  finish("Submarine Explorer 1 and submersible pod");

  function liner(anne) {
    // Transom, rounded bilge and flared bow. The weather deck follows
    // the sheer of the hull, lifting the bowsprit above the foredeck.
    const size = 36;
    function section(t, w, d, x, y) {
      const u = sin(t);
      return [
        x + w * (u < 0 ? u * (1.24 - 0.24 * u ** 2) : u),
        y + 0.114 * smooth(0.52, 1, u) + 0.036 * smooth(0.75, 1, -u),
        d * cos(t) * (1 - 0.23 * u - 0.5 * smooth(0.45, 1, u)),
      ];
    }
    const hull = anne ? navy : china;
    const levels = [
      [0, 1.201, 0.238, -0.13, bronze],
      [0.045, 1.298, 0.285, -0.098, coral],
      [0.145, 1.436, 0.361, -0.046, ruby],
      [0.157, 1.449, 0.367, -0.038, ink],
      [0.205, 1.489, 0.383, -0.019, petrol],
      [0.22, 1.497, 0.391, -0.017, hull],
      [0.377, 1.554, 0.409, 0.011, hull],
      [0.391, 1.56, 0.417, 0.014, brass],
      [0.419, 1.582, 0.419, 0.019, gold],
      [0.434, 1.583, 0.408, 0.019, cream],
      [0.444, 1.547, 0.365, 0.018, honey],
    ];
    for (const [i, [y, w, d, x, c]] of levels.entries()) {
      const a = count();
      for (let k = 0; k < size; k++) {
        const t = (tau * k) / size,
          [u, v, z] = section(t, w, d, x, y);
        const left = section(t - 0.03, w, d, x, y),
          right = section(t + 0.03, w, d, x, y);
        const up = i === levels.length - 1;
        point(
          c,
          u,
          v,
          z,
          up ? 0 : left[2] - right[2],
          up ? 1 : i < 5 ? -0.041 : 0.004,
          up ? 0 : right[0] - left[0],
          i < 3 ? 0.71 : 1,
        );
      }
      if (i) join(a - size, size);
    }
    // Stitch port to starboard at each station. A fan from the stern
    // would cut across the raised, tapered tip of the bow.
    for (const s of both) {
      const [y, w, d, x, c] = s > 0 ? levels.at(-1) : levels[0];
      const a = count();
      for (let k = 0; k < size; k++) point(c, ...section((tau * k) / size, w, d, x, y), 0, s, 0);
      const side = (k) => a + ((size + s * k) % size);
      for (let k = -size / 4; k < size / 4; k++) {
        const l = side(k),
          r = side(size / 2 - k);
        const u = side(k + 1),
          v = side(size / 2 - k - 1);
        if (u !== v) index.push(l, u, v);
        if (l !== r) index.push(l, v, r);
      }
    }
    for (const s of both) {
      const x = s * 0.604;
      drum(bronze, x, -0.051, 0, 0.068, 0.172, 8);
      drum(brass, x, -0.098, 0, 0.152, 0.055);
    }
    // Promenade, bridge and sun-deck with a projecting eyebrow.
    slab(china, -0.098, 0.537, 0, 2.073, 0.209, 0.626, 0.123);
    slab(petrol, -0.096, 0.589, 0, 2.09, 0.088, 0.637, 0.102);
    slab(cream, -0.101, 0.669, 0, 2.24, 0.068, 0.726, 0.164);
    slab(china, -0.011, 0.757, 0, 1.521, 0.136, 0.514, 0.105);
    slab(blue, 0.563, 0.829, 0, 0.513, 0.137, 0.549, 0.106);
    slab(china, 0.526, 0.908, 0, 0.682, 0.057, 0.606, 0.099);
    for (let i = 0; i < 3; i++) slab(cream, 0.393 + i * 0.143, 0.824, 0, 0.029, 0.132, 0.557, 0.012);

    for (const side of both) {
      // Carry the rail round each tapered end with short stanchions.
      for (const [l, r] of [
        [-1.57, -0.81],
        [0.69, 1.57],
      ]) {
        const line = [];
        for (let j = 0; j <= 4; j++) {
          const [x, y, z] = section(l + ((r - l) * j) / 4, 1.527, 0.383, 0.016, 0.436);
          line.push([x, y + 0.107, z * side]);
          rod(cream, [x, y, z * side], line[j], 0.012, 5);
        }
        pipe(china, 0.016, line, 5);
      }
      for (const x of [-0.884, 0.105]) {
        oval(anne ? honey : coral, x, 0.721, side * 0.343, 0.208, 0.067, 0.078, 8);
        oval(cream, x, 0.762, side * 0.343, 0.168, 0.039, 0.066, 8);
        for (const u of both) {
          const a = x + u * 0.087,
            z = side * 0.343;
          // Flat leather straps follow the canvas over the gunwales.
          for (let j = 0; j <= 6; j++) {
            const t = (PI * j) / 6,
              k = count();
            for (const b of both)
              point(teak, a + b * 0.012, 0.728 + 0.072 * sin(t), z + 0.061 * cos(t), 0, sin(t), cos(t));
            if (j) quad(k - 2, k - 1, k + 1, k);
          }
        }
      }
    }
    for (let i = -7; i <= 7; i++) {
      const t = i * 0.131,
        [x, y, z] = section(t, 1.54, 0.407, 0.011, 0.308);
      disc(anne ? gleam : navy, x, y, z + 0.003, 0.037, 0.023, 8);
      if (abs(i) <= 5) drum(china, i * 0.17 - 0.093, 0.587, 0.316, 0.022, 0.108, 6);
    }
    if (!anne) {
      ring(ruby, -0.492, 0.6, 0.351, 0.083, 0.037, 16);
      ring(ruby, 0.324, 0.6, 0.351, 0.083, 0.037, 16);
    }
    // Distinct funnel silhouettes for the older twin-stack Anne and the
    // swept single funnel and blue sunshade of the Tidal.
    for (const x of anne ? [-0.574, -0.087] : [-0.33])
      at(
        x,
        0.812,
        0,
        () => {
          const r = anne ? 0.147 : 0.193;
          turn(
            0,
            0,
            0,
            [
              [-0.029, r, ink],
              [0.037, r, bronze],
              [0.061, r, brass],
              [0.225, r, anne ? honey : coral],
              [0.255, r, anne ? gold : coral],
              [0.267, r, ink],
              [0.309, r, navy],
              [0.322, r * 1.062, petrol],
              [0.341, r * 1.05, navy],
              [0.347, r * 0.94, anne ? gold : cream],
              [0.347, r * 0.793, bronze],
              [0.329, r * 0.77, teak],
              [0.246, r * 0.723, ink, 0.25],
            ],
            16,
          );
        },
        0,
        0,
        anne ? 0.113 : 0.224,
      );
    // Skylights and ventilators face upwards, where the two decks read
    // most clearly from the field camera.
    slab(brass, 0.534, 0.953, 0, 0.414, 0.044, 0.288, 0.049);
    for (const s of both) {
      slab(petrol, 0.534 + s * 0.097, 0.978, 0, 0.161, 0.03, 0.226, 0.036);
      slab(ice, 0.534 + s * 0.097, 0.995, -0.071, 0.136, 0.008, 0.039, 0.011);
    }
    if (!anne) {
      slab(blue, -0.979, 0.791, 0, 0.447, 0.056, 0.424, 0.082);
      for (const s of both) {
        rod(brass, [-0.932, 0.677, s * 0.139], [-0.932, 0.779, s * 0.139], 0.026);
        drum(gold, 0.075, 0.879, s * 0.127, 0.063, 0.122);
        drum(petrol, 0.075, 0.94, s * 0.127, 0.04, 0.012, 8);
      }
      flat(-0.98, 0.824, 0, () => {
        ring(china, 0, 0, 0, 0.13, 0.036, 20);
        star(0, 0, 0.003, 0.088, gleam, gold);
      });
    }
    for (const s of both) {
      const x = s * 1.106,
        y = s > 0 ? 1.324 : 1.202;
      rod(brass, [x, 0.456, 0], [x, y, 0], 0.022);
      rod(cream, [x, 0.989, -0.159], [x, 0.989, 0.159], 0.018);
      oval(gold, x, y, 0, 0.04);
      enamel(s > 0 ? coral : blue, 0.007, [
        [x, y - 0.03],
        [x - 0.277, y - 0.103],
        [x, y - 0.183],
      ]);
      if (!anne) {
        const end = [s * 1.478, 0.601, 0];
        rod(gleam, [x, y - 0.077, 0], end, 0.009, 5);
        rod(gleam, [x, y - 0.077, 0], [x * 0.683, 0.775, 0], 0.009, 5);
      }
    }
  }
  at(3.5, 0, 6.5, () => {
    vitrine(3.869, 1.846, 0.568);
    at(0, 0.721, -0.028, () => liner(false), -0.177);
    plaque(0, 0.549, 0.862, 1.035, 3);
  });
  finish("S.S. Tidal · promenade and signal masts");
  // Stern is directly behind this case at (13,6). Lower the mounts as
  // well as the model so his head and torso remain above the funnels.
  at(13.5, 0, 7, () => {
    vitrine(1.91, 0.896, 0.422);
    at(0, 0.517, -0.042, () => liner(true), 0.086, 0, 0, 0.512);
    plaque(0, 0.409, 0.383, 0.68, 4);
  });
  finish("S.S. Anne · twin funnels");

  // The ROM's 25b/25c pairs are unattended computer stations. Angle the
  // instruments up towards the reader without intruding on either aisle.
  function terminal(x, section) {
    at(x, 0, 4, () => {
      slab(bark, 0, 0.073, 0, 1.769, 0.161, 0.744, 0.132);
      slab(brass, 0, 0.163, 0, 1.808, 0.061, 0.787, 0.12);
      slab(petrol, 0, 0.418, 0, 1.747, 0.494, 0.744, 0.121);
      for (const s of both) {
        panel(tide, s * 0.382, 0.419, 0.369, 0.716, 0.323, 0.028, 0.061);
        slab(brass, s * 0.17, 0.482, 0.411, 0.136, 0.036, 0.064);
        slab(oak, s * 0.81, 0.41, 0.328, 0.077, 0.496, 0.086);
      }
      slab(teak, 0, 0.711, 0, 1.886, 0.138, 0.885, 0.149);
      slab(honey, 0, 0.793, 0, 1.868, 0.049, 0.863, 0.138);
      slab(0x824032, 0, 0.823, 0, 1.724, 0.023, 0.742, 0.116);
      at(
        -0.271,
        0.832,
        -0.134,
        () => {
          slab(navy, 0, 0.065, 0, 0.591, 0.142, 0.354, 0.077);
          at(
            0,
            0.37,
            0,
            () => {
              panel(0x8e9da3, 0, 0, -0.107, 0.651, 0.432, 0.331, 0.105);
              panel(china, 0, 0, 0.05, 0.796, 0.591, 0.216, 0.108);
              panel(navy, -0.02, 0.028, 0.162, 0.674, 0.42, 0.052, 0.092);
              panel(0x116679, -0.02, 0.028, 0.188, 0.588, 0.32, 0.013, 0.076);
              // Sonar sweep and a coloured depth section.
              if (section) {
                for (let j = 0; j < 12; j++) {
                  const h = 0.086 + 0.14 * cos(j * 0.381) ** 4;
                  ray(mix(pool, gleam, h * 3), -0.266 + j * 0.044, 0, 0.199, 0, -0.092, h - 0.092, 0.034);
                }
              } else {
                for (const r of [0.061, 0.122]) ring(ice, -0.046, 0.027, 0.199, r, 0.009, 24);
                ray(gleam, -0.046, 0.027, 0.202, 1.034, 0, 0.126, 0.015);
                for (const u of [-0.239, 0.174]) ray(pool, u, 0.023, 0.201, PI / 2, -0.027, 0.027, 0.021);
                disc(coral, -0.109, 0.041, 0.205, 0.018, 0.009, 6);
              }
              for (let j = 0; j < 3; j++)
                disc([coral, gold, tide][j], 0.116 + 0.061 * j, -0.226, 0.166, 0.019, 0.022, 8);
              for (let j = -2; j <= 2; j++)
                slab(0x60778a, j * 0.072, 0.219, -0.156, 0.032, 0.01, 0.154, 0.007);
            },
            0,
            -0.353,
          );
        },
        section ? 0.059 : -0.074,
      );
      slab(cream, -0.278, 0.879, 0.246, 0.787, 0.078, 0.242, 0.046);
      flat(-0.278, 0.924, 0.252, () => {
        for (let j = 0; j < 3; j++)
          for (let k = -5; k <= 5; k++)
            ray(k === 5 && !j ? coral : navy, k * 0.063, 0.06 * (j - 1), 0, PI / 2, -0.026, 0.026, 0.041);
      });
      at(
        0.501,
        0.851,
        0.044,
        () => {
          slab(navy, 0, 0.004, 0, 0.466, 0.049, 0.526, 0.032);
          slab(china, 0, 0.033, 0, 0.441, 0.022, 0.492, 0.019);
          flat(0, 0.047, 0, () => {
            for (let i = 0; i < 5; i++)
              ray(0x739da7, -0.168, 0.071 - 0.053 * i, 0, PI / 2, 0, i === 4 ? 0.147 : 0.254, 0.013);
            ray(ruby, -0.168, 0.14, 0, PI / 2, 0, 0.186, 0.031);
          });
          slab(brass, 0, 0.052, -0.215, 0.236, 0.036, 0.058);
          rod(coral, [0.101, 0.07, 0.204], [0.186, 0.07, -0.162], 0.019);
        },
        -0.132,
      );
    });
    finish(section ? "Bathymetry terminal" : "Sonar terminal");
  }
  terminal(12.5, false);
  terminal(15.5, true);

  function sample(z, id, deep) {
    at(18, 0, z, () => {
      const low = deep ? 0x28439c : 0x117b8e,
        high = deep ? 0x39bded : 0x48e4cc;
      turn(
        0,
        0,
        0,
        [
          [0, 0.384, ink],
          [0.061, 0.448, teak],
          [0.131, 0.445, oak],
          [0.153, 0.421, brass],
          [0.197, 0.416, gold],
          [0.248, 0.357, navy],
          [0.388, 0.315, petrol],
          [0.426, 0.36, brass],
          [0.491, 0.353, gold],
          [0.502, 0.31, ice],
          [0.527, 0.294, low],
          [0.648, 0.295, low],
          [0.988, 0.294, high],
          [1.105, 0.294, ice],
          [1.123, 0.304, foam],
          [1.152, 0.3, blue],
          [1.228, 0.297, pool],
          [1.244, 0.349, brass],
          [1.303, 0.356, gold],
          [1.336, 0.304, bronze],
          [1.356, 0.238, navy],
          [1.378, 0.205, ice],
          [1.384, 0.155, high],
        ],
        24,
      );
      for (const s of both) {
        rod(brass, [s * 0.321, 0.433, 0], [s * 0.321, 1.262, 0], 0.026);
        rod(foam, [s * 0.193, 0.593, 0.229], [s * 0.193, 1.156, 0.229], s > 0 ? 0.012 : 0.021, 5);
      }
      for (let i = 0; i < 8; i++) {
        const t = i * 1.9,
          x = 0.113 * sin(t);
        const r = 0.018 + 0.017 * random();
        oval(ice, x, 0.573 + i * 0.074, Math.sqrt(0.295 ** 2 - x * x), r, r, r * 0.51, 7);
      }
      flat(0, 1.39, 0, () => {
        ring(foam, -0.028, 0, 0, 0.121, 0.016, 16, 0.44, 2.712);
        ring(gold, 0, 0, 0, 0.228, 0.019, 24);
      });
      plaque(0, 0.328, 0.367, 0.554, id, -0.294);
    });
    finish("Water quality sample " + id);
  }
  sample(4, 1, false);
  sample(7, 2, true);

  function wallCase(x, title, id, exhibit) {
    at(x, 0, 1, () => {
      for (const [y, h, w, d, c] of [
        [0.073, 0.165, 1.813, 0.681, bark],
        [0.18, 0.073, 1.81, 0.704, brass],
        [0.391, 0.362, 1.748, 0.656, petrol],
        [0.604, 0.078, 1.796, 0.718, oak],
        [0.677, 0.082, 1.851, 0.769, gold],
        [0.733, 0.06, 1.817, 0.74, ice],
      ])
        slab(c, 0, y, 0.036, w, h, d, 0.102);
      for (const u of both) {
        panel(tide, u * 0.638, 0.396, 0.363, 0.301, 0.25, 0.034, 0.042);
        disc(gold, u * 0.638, 0.396, 0.385, 0.047, 0.019, 8);
      }
      plaque(0, 0.559, 0.39, 0.743, id, -0.49);
      at(
        0,
        1.316,
        0.085,
        () => {
          panel(bronze, 0, 0, -0.086, 1.816, 1.241, 0.126, 0.119);
          panel(gold, 0, 0, -0.02, 1.762, 1.202, 0.068, 0.094);
          panel(navy, 0, 0, 0.016, 1.669, 1.11, 0.057, 0.076);
          exhibit();
        },
        0,
        -0.442,
      );
    });
    finish(title);
  }
  wallCase(8.5, "Hoenn relief map", 1, () => {
    panel(blue, 0, 0, 0.044, 1.564, 1.021, 0.03, 0.084);
    const coast = [
      [-0.7, 0.233],
      [-0.538, 0.194],
      [-0.499, 0.316],
      [-0.372, 0.376],
      [-0.218, 0.309],
      [-0.129, 0.339],
      [-0.041, 0.427],
      [0.201, 0.361],
      [0.264, 0.416],
      [0.35, 0.27],
      [0.248, 0.135],
      [0.093, 0.051],
      [0.021, -0.066],
      [-0.213, -0.097],
      [-0.25, -0.26],
      [-0.368, -0.284],
      [-0.47, -0.201],
      [-0.532, -0.325],
      [-0.648, -0.266],
      [-0.732, -0.11],
      [-0.649, -0.014],
    ];
    for (const [s, c, z] of [
      [1.072, ice, 0.063],
      [1.015, cream, 0.068],
      [0.961, 0x96cb58, 0.074],
    ])
      enamel(
        c,
        z,
        coast.map(([u, v]) => [(u + 0.21) * s - 0.21, v * s]),
      );
    for (const [x, y, r] of [
      [-0.464, -0.406, 0.071],
      [0.157, -0.172, 0.097],
      [0.496, 0.154, 0.117],
      [0.384, -0.072, 0.078],
      [0.596, -0.302, 0.051],
      [0.118, -0.389, 0.051],
      [0.69, -0.114, 0.05],
    ]) {
      oval(gleam, x, y, 0.076, r, 0.79 * r, 0.03, 9);
      oval(0x80bd51, x, y, 0.103, 0.72 * r, 0.54 * r, 0.026, 8);
    }
    for (const [x, y, h] of [
      [-0.481, 0.151, 0.107],
      [-0.313, 0.222, 0.191],
      [-0.175, 0.218, 0.087],
      [0.043, 0.257, 0.129],
      [0.136, 0.191, 0.081],
      [-0.576, -0.036, 0.066],
    ]) {
      at(
        x,
        y,
        0.078,
        () => {
          turn(
            0,
            0,
            0,
            [
              [0, h * 0.784, 0x247345],
              [h * 0.44, h * 0.62, 0x5c9e41],
              [h * 0.887, h * 0.296, 0xbc8357],
              [h, h * 0.204, h > 0.18 ? coral : cream],
            ],
            8,
          );
        },
        0,
        PI / 2,
      );
    }
    const route = [
      [-0.384, -0.197],
      [-0.387, -0.125],
      [-0.624, -0.125],
      [-0.624, 0.056],
      [-0.228, 0.056],
      [-0.186, -0.024],
      [-0.04, -0.024],
      [-0.04, 0.249],
      [0.231, 0.249],
    ];
    pipe(
      gold,
      0.016,
      route.map(([u, v]) => [u, v, 0.093]),
      5,
    );
    for (const [u, v] of route) panel(0xf26541, u, v, 0.118, 0.062, 0.062, 0.046, 0.016);
    star(0.576, 0.338, 0.084, 0.11, foam, gold);
  });

  wallCase(12.5, "Hydrostatic pressure · rubber ball", 2, () => {
    // The piston and ball are posed partway through compression.
    panel(tide, -0.261, 0, 0.05, 0.771, 0.924, 0.027, 0.081);
    for (const s of both) {
      panel(brass, -0.26, s * 0.392, 0.112, 0.72, 0.111, 0.147, 0.048);
      rod(ice, [-0.261 + s * 0.277, -0.346, 0.111], [-0.261 + s * 0.277, 0.346, 0.111], 0.033);
      rod(foam, [-0.261 + s * 0.232, -0.341, 0.169], [-0.261 + s * 0.232, 0.341, 0.169], 0.012);
    }
    drum(bronze, -0.26, 0.211, 0.137, 0.076, 0.348);
    slab(brass, -0.26, 0.088, 0.168, 0.513, 0.077, 0.256, 0.078);
    oval(coral, -0.26, -0.142, 0.177, 0.211, 0.19, 0.171, 16);
    oval(0xffb97a, -0.317, -0.064, 0.33, 0.076, 0.032, 0.012, 8);
    pipe(brass, 0.044, [
      [-0.26, 0.396, 0.122],
      [0.167, 0.396, 0.122],
      [0.386, 0.303, 0.122],
      [0.386, -0.326, 0.122],
    ]);
    disc(bronze, 0.386, 0.134, 0.157, 0.274, 0.116, 20);
    disc(gold, 0.386, 0.134, 0.219, 0.249, 0.046, 20);
    disc(china, 0.386, 0.134, 0.249, 0.211, 0.036, 20);
    for (let i = -5; i <= 5; i++)
      ray(i > 2 ? coral : navy, 0.386, 0.134, 0.274, i * 0.411, 0.146, 0.192, 0.019);
    ray(ruby, 0.386, 0.134, 0.28, 0.801, -0.064, 0.169, 0.023);
    disc(navy, 0.386, 0.134, 0.292, 0.038, 0.027, 10);
    ring(coral, 0.386, -0.27, 0.184, 0.14, 0.046, 16);
    for (let i = 0; i < 3; i++) ray(coral, 0.386, -0.27, 0.188, (i * tau) / 3, 0, 0.134, 0.032);
    disc(gold, 0.386, -0.27, 0.188, 0.048, 0.036, 8);
  });

  // Layer a cross-section of reef under the two current paths. On the
  // surface the arrows travel with the wind. The deep return hugs the bed.
  function currents(deep) {
    for (let j = 0; j <= 8; j++) {
      const c = mix(deep ? 0x142854 : 0x18629a, deep ? 0x188db1 : 0x4adccf, (j / 8) ** 2);
      const a = point(c, -0.753, -0.466 + 0.1 * j, 0.052, 0, 0, 1);
      point(c, 0.753, -0.466 + 0.1 * j, 0.052, 0, 0, 1);
      if (j) quad(a - 2, a - 1, a + 1, a);
    }
    for (let j = 0; j < 2; j++) {
      const y = 0.303 + j * 0.019;
      for (let i = 0; i <= 32; i++) {
        const x = -0.751 + (i * 1.502) / 32,
          z = 0.061 + j * 0.004;
        const a = point(j ? foam : ice, x, y + 0.027 * sin(i * 0.79), z, 0, 0, 1);
        point(j ? foam : ice, x, 0.479, z, 0, 0, 1);
        if (i) quad(a - 2, a, a + 1, a - 1);
      }
    }
    for (let i = 0; i < 9; i++) {
      const x = -0.648 + 0.159 * i;
      oval(i % 2 ? 0x126274 : 0x1f8291, x, -0.422, 0.069, 0.127, 0.065 + random() * 0.087, 0.073, 8);
    }
    for (const side of both) {
      const x = side * 0.592;
      for (let i = -1; i <= 1; i++)
        pipe(
          side > 0 ? coral : 0x88d548,
          0.018,
          [
            [x, -0.384, 0.161],
            [x + i * 0.089, -0.246, 0.151],
            [x + i * 0.104, -0.155 + 0.047 * cos(i * 4), 0.163],
          ],
          5,
        );
    }
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.26,
        y = (deep ? 0.094 : -0.132) + 0.048 * cos(i * 3);
      const c = i === 1 ? gold : 0xff8254;
      oval(c, x, y, 0.111, 0.094, 0.051, 0.039, 8);
      enamel(c, 0.119, [
        [x - 0.049, y],
        [x - 0.133, y + 0.051],
        [x - 0.133, y - 0.051],
      ]);
      disc(navy, x + 0.05, y + 0.01, 0.144, 0.013, 0.009, 6);
    }
    for (let i = 0; i < 11; i++)
      ring(ice, 0.43 + 0.17 * sin(i * 3.9), -0.24 + 0.049 * i, 0.171, 0.012 + random() * 0.014, 0.009, 8);
    const v = deep ? -1 : 1;
    for (let i = 0; i < 2; i++) {
      const y = v * (deep ? 0.172 : 0.126) + (i - 0.5) * 0.102;
      const path = Array.from({ length: 13 }, (_, k) => [
        v * (-0.537 + k * 0.078),
        y + v * 0.051 * sin((PI * k) / 12),
        0.186,
      ]);
      pipe(i ? gleam : foam, 0.017, path, 5);
      enamel(i ? gleam : foam, 0.19, [
        [v * 0.371, y + 0.066],
        [v * 0.534, y - 0.026],
        [v * 0.387, y - 0.045],
      ]);
    }
    for (const u of [-0.63, -0.547])
      ray(ice, u, 0.017, 0.192, 0.364, -0.141, 0.266, u < -0.6 ? 0.032 : 0.016);
  }
  wallCase(15.5, "Deep seawater · return current", 1, () => currents(true));
  wallCase(18.5, "Surface seawater · wind and waves", 2, () => currents(false));
}
