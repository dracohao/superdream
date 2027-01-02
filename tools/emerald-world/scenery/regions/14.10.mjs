// Mossdeep • observation gallery and flight dynamics
export const indoor = true;
export const name = "Mossdeep Space Center 2F";
// The field owns these poses, graphics and hide flags, including the three
// guards around the stairs and the two-on-two encounter in the southwest.
export const actors = {
  1: 3,
  2: 8,
  3: 8, // Rich Boy, Gentleman, Scientist
  4: 8, // Steven
  5: 2,
  6: 2,
  7: 2, // Grunts 6, 5 and 7
  8: 2,
  9: 8, // Tabitha, Maxie
};

const { PI, sin, cos, exp, abs, min, max, hypot, floor, sqrt } = Math;
const tau = PI * 2,
  half = PI / 2,
  sides = [-1, 1];
const ink = 0x11223c,
  navy = 0x203959,
  steel = 0x486888,
  slate = 0x7797ab;
const white = 0xfff9dd,
  pearl = 0xe4f2ed,
  silver = 0xa9c6ce,
  frost = 0xc8fff6;
const spruce = 0x164052,
  deep = 0x125d74,
  ocean = 0x138998,
  sea = 0x32c5bc;
const blue = 0x1465ae,
  sky = 0x37bcff,
  mint = 0x83ffce,
  cobalt = 0x243e83;
const rust = 0x933f30,
  copper = 0xc56730,
  amber = 0xf59d38,
  gold = 0xffcb5a;
const wine = 0x812341,
  red = 0xd83738,
  coral = 0xff6944,
  butter = 0xffe797;

export default function spaceCenter({ T, root, map, random }) {
  const stair = map.warps.find((w) => w.to === "14.9");
  const east = map.width - 0.5,
    south = map.height - 0.5;
  const pick = (palette) => palette[floor(random() * palette.length)];
  // Leave headroom for the domed indicator caps in the packer's sqrt encoding.
  const lamp = new T.Color(0.48, 1.67, 2.38),
    warm = new T.Color(2.1, 1.43, 0.52);
  const pigments = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) =>
    paint(a)
      .clone()
      .lerp(paint(b), max(0, min(1, t)));
  const tint = (c, k) => paint(c).clone().multiplyScalar(k);

  // Indexed surfaces, grouped by the same five-tile cells as the packer.
  // Local XY is the face of an instrument. Tilt the whole assembly to lay
  // its face on a console or on the deck, retaining its bevel normals.
  const sectors = new Map(),
    p = new T.Vector3(),
    n = new T.Vector3();
  let origin = new T.Vector3(),
    rotation = new T.Quaternion(),
    batch;
  function at(x, y, z, draw, pitch = 0, yaw = 0, roll = 0) {
    const o = origin,
      q = rotation;
    origin = new T.Vector3(x, y, z).applyQuaternion(q).add(o);
    rotation = q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, "YXZ")));
    draw();
    origin = o;
    rotation = q;
  }
  const flat = (x, y, z, draw, yaw = 0) => at(x, y, z, draw, -half, yaw);
  function begin(x, y, z) {
    p.set(x, y, z).applyQuaternion(rotation).add(origin);
    const key = floor((p.x + 0.5) / 5) + "," + floor((p.z + 0.5) / 5);
    if (!sectors.has(key)) sectors.set(key, { position: [], normal: [], color: [], index: [] });
    batch = sectors.get(key);
  }
  function point(c, x, y, z, nx = 0, ny = 0, nz = 1, gain = 1) {
    p.set(x, y, z).applyQuaternion(rotation).add(origin);
    n.set(nx, ny, nz).normalize().applyQuaternion(rotation);
    const col = paint(c);
    const gleam =
      c === copper || c === silver || c === gold
        ? 0.26 * max(0, 0.48 * n.x + 0.61 * n.y + 0.63 * n.z) ** 15
        : 0;
    batch.position.push(p.x, p.y, p.z);
    batch.normal.push(n.x, n.y, n.z);
    batch.color.push(col.r * gain + gleam, col.g * gain + gleam * 0.86, col.b * gain + gleam * 0.63);
    return batch.position.length / 3 - 1;
  }
  const quad = (a, b, c, d) => batch.index.push(a, b, c, a, c, d);
  function join(a, b, count) {
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      quad(a + i, b + i, b + j, a + j);
    }
  }

  // Profiled castings: rounded corners, separate flat caps, and a shoulder
  // that rolls from the vertical sides into the enamel highlight.
  function shell(c, x, y, z, w, h, d, r = 0.055, bevel = 0.024, steps = 2) {
    begin(x, y, z);
    r = min(r, w * 0.48, d * 0.48);
    const b = min(r * 0.88, h * 0.4, bevel),
      loop = [];
    for (let i = 0; i < 4; i++) {
      const a = i * half;
      const dx = (i === 0 || i === 3 ? 1 : -1) * (w / 2 - r);
      const dz = (i < 2 ? 1 : -1) * (d / 2 - r);
      for (let j = 0; j <= steps; j++) {
        const t = a + (half * j) / steps;
        loop.push([dx, dz, cos(t), sin(t)]);
      }
    }
    let prev;
    const m = loop.length;
    for (const [dy, rad, ny, k] of [
      [-h / 2, r - b, -1, 0.56],
      [-h / 2 + b, r, 0, 0.76],
      [h / 2 - b, r, 0, 0.97],
      [h / 2, r - b, 1, 1.03],
    ]) {
      const start = batch.position.length / 3;
      for (const [u, v, nx, nz] of loop)
        point(c, x + u + rad * nx, y + dy, z + v + rad * nz, nx * (1 - abs(ny)), ny, nz * (1 - abs(ny)), k);
      if (prev !== undefined) join(prev, start, m);
      if (ny)
        for (let i = 2; i < m; i++)
          batch.index.push(start, start + i - (ny < 0 ? 1 : 0), start + i - (ny > 0 ? 1 : 0));
      prev = start;
    }
  }
  // Surfaces of revolution. The last two entries in each row are the
  // radial and axial components of the normal at that circle.
  function turn(x, y, z, rows, count = 16, stretch = 1) {
    begin(x, y, z);
    let prev;
    for (const [dy, r, c, nr = 1, ny = 0] of rows) {
      const start = batch.position.length / 3;
      if (r === 0) point(c, x, y + dy, z, 0, ny, 0);
      else
        for (let i = 0; i < count; i++) {
          const a = (i * tau) / count;
          point(
            c,
            x + r * cos(a),
            y + dy,
            z + stretch * r * sin(a),
            nr * cos(a),
            ny,
            (nr * sin(a)) / stretch,
          );
        }
      if (prev !== undefined) {
        if (start - prev === 1 || r === 0) {
          for (let i = 0; i < count; i++) {
            const j = (i + 1) % count;
            if (r === 0) batch.index.push(prev + i, start, prev + j);
            else batch.index.push(prev, start + i, start + j);
          }
        } else join(prev, start, count);
      }
      prev = start;
    }
  }
  function orb(c, x, y, z, rx, ry = rx, rz = rx, segments = 10, rings = 6) {
    const rows = [];
    for (let i = 0; i <= rings; i++) {
      const a = (PI * i) / rings - half,
        s = sin(a);
      rows.push([
        ry * s,
        i === 0 || i === rings ? 0 : rx * cos(a),
        tint(c, 0.87 + 0.19 * s),
        cos(a),
        (s * rx) / ry,
      ]);
    }
    turn(x, y, z, rows, segments, rz / rx);
  }
  function rod(c, a, b, r, segments = 8) {
    const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = v.length(),
      q = rotation;
    at(...a, () => {
      rotation = q
        .clone()
        .multiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()));
      turn(
        0,
        0,
        0,
        [
          [0, r, c],
          [len, r, c],
        ],
        segments,
      );
    });
  }
  // Front-facing inlays and dial markings, including graded glass.
  function face(c, x, y, z, w, h, top = c, skew = 0) {
    begin(x, y, z);
    const i = point(c, x - w / 2 - skew / 2, y - h / 2, z);
    point(c, x + w / 2 - skew / 2, y - h / 2, z);
    point(top, x + w / 2 + skew / 2, y + h / 2, z);
    point(top, x - w / 2 + skew / 2, y + h / 2, z);
    quad(i, i + 1, i + 2, i + 3);
  }
  function line(c, x1, y1, x2, y2, z, width) {
    const dx = x2 - x1,
      dy = y2 - y1,
      d = (width * 0.5) / hypot(dx, dy);
    begin(x1, y1, z);
    const i = point(c, x1 + dy * d, y1 - dx * d, z);
    point(c, x2 + dy * d, y2 - dx * d, z);
    point(c, x2 - dy * d, y2 + dx * d, z);
    point(c, x1 - dy * d, y1 + dx * d, z);
    quad(i, i + 1, i + 2, i + 3);
  }
  function arc(c, x, y, z, r, width, from = 0, to = tau, count = 32, aspect = 1, edge = c) {
    begin(x, y, z);
    for (let i = 0; i <= count; i++) {
      const a = from + ((to - from) * i) / count,
        u = cos(a),
        v = sin(a) * aspect;
      const j = point(edge, x + r * u, y + r * v, z);
      point(c, x + (r - width) * u, y + (r - width) * v, z);
      if (i) quad(j - 2, j, j + 1, j - 1);
    }
  }
  function disc(c, x, y, z, r, edge = c, count = 16, aspect = 1) {
    begin(x, y, z);
    const center = point(c, x, y, z);
    for (let j = 0; j < count; j++) {
      const a = (tau * j) / count;
      point(edge, x + r * cos(a), y + r * aspect * sin(a), z);
      batch.index.push(center, center + 1 + j, center + 1 + ((j + 1) % count));
    }
  }
  function star(c, x, y, z, r) {
    begin(x, y, z);
    const m = point(c, x, y, z);
    for (let i = 0; i < 8; i++) {
      const a = (PI * i) / 4,
        size = i % 2 ? r * 0.29 : r;
      point(c, x + size * cos(a), y + size * 1.21 * sin(a), z);
      batch.index.push(m, m + 1 + i, m + 1 + ((i + 1) % 8));
    }
  }

  // Deck. The floor under the observation windows stops at the sill.
  // Behind the top stair the treads can actually descend into the plinth.
  const mid = (east - 0.5) / 2,
    span = south + 0.5;
  shell(ink, mid, -0.83, span / 2 - 0.5, map.width + 0.18, 0.32, span + 0.18, 0.39, 0.088, 5);
  shell(steel, mid, -0.65, span / 2 - 0.5, map.width + 0.22, 0.09, span + 0.22, 0.36, 0.028, 5);
  for (const [c, y, h, r, b, extra] of [
    [navy, -0.4, 0.47, 0.34, 0.065, 0.06],
    [copper, -0.225, 0.065, 0.31, 0.018, 0.085],
  ]) {
    shell(c, mid, y, span / 2 + 0.25, map.width + extra * 2, h, span - 1.5 + extra * 2, r, b, 5);
    for (const [a, d] of [
      [-0.5 - extra, stair.x - 0.672],
      [stair.x + 0.672, east + extra],
    ])
      shell(c, (a + d) / 2, y, 0.25, d - a, h, 1.5 + extra * 2, 0.16, b, 3);
  }
  // Low cut edge, including the foot of the encounter at (1,9).
  shell(silver, mid, -0.114, south - 0.04, map.width + 0.12, 0.248, 0.25, 0.115, 0.04, 4);
  shell(steel, mid, -0.067, south + 0.05, map.width - 0.05, 0.19, 0.104, 0.047, 0.022);
  for (const x of [-0.48, east - 0.02]) {
    shell(silver, x, -0.074, 4.52, 0.19, 0.18, 9.98, 0.09, 0.023, 3);
    shell(navy, x, -0.035, 4.52, 0.097, 0.13, 9.9, 0.04, 0.02);
  }
  for (const x of [0.15, 3.2, 7.5, 11.8, 14.85]) {
    shell(steel, x, -0.404, south + 0.06, 1.06, 0.375, 0.14, 0.06, 0.028);
    face(ink, x, -0.4, south + 0.134, 0.84, 0.145);
    for (const s of sides) disc(gold, x + s * 0.446, -0.4, south + 0.138, 0.037, copper, 8);
    for (let i = -2; i <= 2; i++) face(slate, x + i * 0.14, -0.4, south + 0.139, 0.054, 0.124, silver, 0.05);
  }

  // Find the actual pairs of console tiles. The chair graphics immediately
  // to their south and in front of the window are passable (0x361).
  const desks = [],
    chairs = [];
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const tile = map.tile(x, z);
      if (tile === 0x361) chairs.push({ x, z });
      if (tile === 0x36a || tile === 0x36b) desks.push({ x, z, laptop: tile === 0x36b });
    }
  const bell = (t) => exp(-t * t);
  const approach = (z) => 0.57 * T.MathUtils.smoothstep(3.5 - z, 0, 1.87);
  const curb = (x, z) => {
    const dx = x - 12 + approach(z),
      dz = z - 3.5;
    return (dx < 0 ? dz : dz < 0 ? dx : hypot(dx, dz)) - 1.57;
  };
  function enamel(x, z) {
    const north = z - 1.5;
    let shade = 0.99 - 0.24 * bell((z - 4) / 0.59) - 0.23 * bell(north / 0.53);
    shade -= 0.23 * bell(min(south - z, east - x, x + 0.5) / 0.31);
    if (z < 4.3) shade -= 0.21 * bell((x - 0.46) / 0.4);
    for (const d of desks) {
      const u = max(0, abs(x - d.x - 0.5) - 0.69);
      shade -= 0.47 * bell(u / 0.46) * bell((z - d.z) / 0.48);
    }
    for (const seat of chairs) shade -= 0.23 * bell((x - seat.x) / 0.375) * bell((z - seat.z) / 0.37);
    const d = abs(curb(x, z));
    const pool = bell((x - 6.8) / 5.4) * bell((z - 2.41) / 1.38);
    // The staggered sheen of the metal floor turns into reflected panes.
    const u = x + 0.78 * z,
      pane = 0.5 + 0.5 * cos(((u - 0.44) * tau) / 3);
    const patch = 0.054 * sin(3.2 * x + z) + 0.047 * sin(x - 2.1 * z) + 0.051 * (random() - 0.5);
    const c = mix(0x7191ac, 0xdde5dc, 0.46 + 0.16 * cos(z * 2.47) + patch);
    const glint = (0.036 + 0.21 * pool) * (0.5 + 0.5 * cos(u * tau)) ** 2;
    c.lerp(paint(0xffedbc), (0.3 + 0.52 * pane) * pool);
    shade += glint + 0.094 * pane - 0.085 * bell((z - 7.28) / 0.75);
    c.lerp(paint(0xbbe6e4), 0.41 * bell((x - 1.05) / 1.68) * bell((z - 8.3) / 1.7));
    c.lerp(paint(0x539bcf), 0.64 * bell(d / 0.54)).multiplyScalar(max(0.18, shade));
    c.g += 0.088 * bell((d - 0.32) / 0.14);
    c.b += 0.27 * bell((d - 0.32) / 0.18);
    return c;
  }
  function floorPatch(left, right, back, front) {
    const w = Math.ceil((right - left) * 6),
      h = Math.ceil((front - back) * 6);
    begin((left + right) / 2, 0, (back + front) / 2);
    for (let j = 0; j <= h; j++)
      for (let i = 0; i <= w; i++) {
        const x = left + ((right - left) * i) / w,
          z = back + ((front - back) * j) / h;
        const idx = point(enamel(x, z), x, 0, z, 0, 1, 0);
        if (i && j) quad(idx - w - 2, idx - 1, idx, idx - w - 1);
      }
  }
  const lip = stair.z - 0.23;
  for (const [a, b] of [
    [-0.5, 4.5],
    [4.5, 9.5],
    [9.5, east],
  ]) {
    floorPatch(a, b, 1.44, 4.5);
    floorPatch(a, b, 4.5, south);
  }
  floorPatch(-0.5, 2.5, -0.5, 1.44);
  floorPatch(11.5, stair.x - 0.66, -0.5, 1.44);
  floorPatch(stair.x - 0.66, stair.x + 0.66, lip, 1.44);
  floorPatch(stair.x + 0.66, east, -0.5, 1.44);

  // Twin flush light tracks with a swept elbow around the end of the
  // partition. Keep even the lenses within one centimetre of foot height.
  function railPath(length, offset) {
    if (length < 11.86) return [0.14 + length, 5.07 + offset];
    const d = length - 11.86,
      r = 1.57 + offset;
    if (d > half * 1.57) {
      const z = 3.5 - (d - half * 1.57);
      return [12 + r - approach(z), z];
    }
    return [12 + r * sin(d / 1.57), 3.5 + r * cos(d / 1.57)];
  }
  function strip(c, s0, s1, offset, w, y) {
    const [x, z] = railPath((s0 + s1) / 2, offset);
    begin(x, y, z);
    const count = s1 <= 11.86 ? 1 : Math.ceil((s1 - s0) * 7);
    for (let i = 0; i <= count; i++) {
      const s = s0 + ((s1 - s0) * i) / count;
      for (const side of sides) {
        const [u, v] = railPath(s, offset + (side * w) / 2);
        const j = point(c, u, y, v, 0, 1, 0);
        if (side === 1 && i) quad(j - 3, j - 2, j, j - 1);
      }
    }
  }
  for (const s of sides) {
    const o = s * 0.315;
    for (const [l, r] of [
      [0, 4.5],
      [4.5, 9.5],
      [9.5, 11.86],
      [11.86, 14.326],
      [14.326, 16.1],
    ]) {
      strip(steel, l, r, o, 0.115, 0.002);
      strip(blue, l, r, o, 0.07, 0.004);
      strip(silver, l, r, o + s * 0.103, 0.024, 0.002);
    }
    for (let i = 0; i < 20; i++) {
      const d = 0.082 + 0.8 * i;
      strip(cobalt, d, d + 0.59, o, 0.124, 0.0055);
      strip(sky, d + 0.033, d + 0.557, o, 0.093, 0.007);
      strip(lamp, d + 0.058, d + 0.532, o, 0.049, 0.009);
    }
  }
  flat(0, 0, 0, () => {
    for (const [x, z] of [
      [0.22, 5.07],
      [4.56, 5.07],
      [9.24, 5.07],
      [13.57 - approach(2.34), 2.34],
    ]) {
      for (const s of sides) disc(frost, x + s * 0.057, -z, 0.004, 0.033, frost, 8);
    }
    for (const s of sides) {
      for (const [x, z] of [
        [0.14, 5.07 + s * 0.315],
        [13 + s * 0.315, 1.726],
      ]) {
        disc(steel, x, -z, 0.005, 0.081, slate, 12);
        disc(lamp, x, -z, 0.009, 0.05, blue, 12);
      }
    }
    // A brass orbit in the open eastern aisle, inlaid like a mission patch.
    at(13.99, -7.57, 0, () => {
      disc(0x5a98a9, 0, 0, 0.002, 1.16, 0x39738b, 56);
      arc(pearl, 0, 0, 0.004, 1.1, 0.04, 0, tau, 56);
      arc(gold, 0, 0, 0.005, 1.006, 0.026, 0.08, 4.13, 40);
      arc(silver, 0, 0, 0.005, 1.006, 0.021, 4.25, 6.11, 20);
      for (let i = 0; i < 32; i++) {
        const a = (i * PI) / 16;
        line(
          pearl,
          0.875 * cos(a),
          0.875 * sin(a),
          0.95 * cos(a),
          0.95 * sin(a),
          0.004,
          i % 4 ? 0.014 : 0.032,
        );
      }
      disc(deep, 0, 0, 0.005, 0.54, ocean, 36);
      at(
        0,
        0,
        0.007,
        () => {
          arc(butter, 0, 0, 0, 0.81, 0.096, 0, tau, 44, 0.37);
          disc(ocean, 0, 0.11, 0.002, 0.456, deep, 32, 0.83);
          star(white, 0.58, 0.216, 0.005, 0.146);
        },
        0,
        0,
        0.55,
      );
      star(white, -0.16, 0.12, 0.012, 0.24);
      star(butter, 0.2, -0.44, 0.012, 0.081);
    });
    // Fine survey marks, kept tone-on-tone beneath the live encounter.
    // The arc runs outside the feet of Steven, Tabitha and Maxie.
    at(1, -8, 0, () => {
      arc(0x92b0b7, 0, 0, 0.002, 1.168, 0.037, -2.95, 3.05, 56);
      arc(0xe2dfba, 0, 0, 0.004, 1.217, 0.018, -2.9, 2.99, 56);
      for (let i = -9; i <= 9; i++) {
        const a = (i * PI) / 10;
        line(0x779ea9, 1.116 * cos(a), 1.116 * sin(a), 1.16 * cos(a), 1.16 * sin(a), 0.005, 0.025);
      }
      star(0xffebaf, -0.735, 0.667, 0.006, 0.092);
      star(0xffebaf, 0.471, -0.684, 0.006, 0.054);
    });
    for (const s of sides) {
      const x = s === 1 ? east - 0.27 : -0.22;
      line(slate, x, -5.72, x, -9.12, 0.002, 0.036);
      line(slate, x, -9.12, x - s * 0.21, -9.26, 0.002, 0.034);
    }
    line(slate, -0.01, -9.26, 15.01, -9.26, 0.002, 0.036);
    line(white, 0.05, -9.182, 14.95, -9.182, 0.002, 0.021);
    for (const x of [3.3, 6.3, 9.3, 12.3])
      for (let i = 0; i < 3; i++) face(slate, x + i * 0.09, -9.09, 0.004, 0.047, 0.086, silver, 0.045);
  });
  for (const { x, z } of chairs)
    flat(x, 0, z, () => {
      // Retracted seats: a shadow gap, brushed metal rim and stitched red pad.
      const stop = z === 3 ? 1.55 : 0.74;
      for (const s of sides) {
        face(slate, s * 0.109, (stop + 0.25) / 2, 0.003, 0.036, stop - 0.25, steel);
        face(pearl, s * 0.109, (stop + 0.25) / 2, 0.005, 0.015, stop - 0.25, silver);
      }
      face(steel, 0, stop - 0.077, 0.006, 0.321, 0.078, silver);
      face(gold, 0, stop - 0.077, 0.008, 0.167, 0.028);
      disc(steel, 0, 0, 0.006, 0.33, slate, 24);
      disc(ink, 0, 0, 0.008, 0.288, spruce, 24);
      disc(coral, 0, 0, 0.01, 0.247, wine, 24);
      disc(0xff8454, 0, 0.026, 0.012, 0.222, red, 24, 0.93);
      arc(butter, 0, 0.026, 0.014, 0.196, 0.012, 0.32, 2.37, 10, 0.93);
      arc(0xb0363a, 0, 0.009, 0.014, 0.182, 0.013, 3.85, 5.52, 10, 0.93);
      for (const s of sides) {
        disc(white, s * 0.31, 0, 0.009, 0.017, silver, 6);
        disc(wine, s * 0.067, 0.013, 0.014, 0.018, coral, 8);
      }
      face(steel, 0, -0.29, 0.01, 0.188, 0.06, silver);
    });

  // A forced-perspective seascape in the depth of the window. The launch
  // vehicle, umbilical tower and clouds sit on different depth planes.
  function launchView() {
    const left = 2.52,
      right = 11.48;
    for (const [y0, y1, c1, c2] of [
      [-0.57, 0.18, deep, sea],
      [0.18, 0.65, sea, frost],
      [0.65, 0.95, butter, 0xfff7d4],
      [0.95, 1.71, 0xfff7d4, 0x81eaff],
      [1.71, 3.97, 0x81eaff, 0x2380ca],
    ])
      face(tint(c1, 1.33), 7, (y0 + y1) / 2, -0.454, right - left, y1 - y0, tint(c2, 1.33));
    disc(warm, 9.57, 2.11, -0.43, 0.482, butter, 36, 1.12);
    disc(new T.Color(2.35, 2.1, 1.44), 9.57, 2.11, -0.422, 0.401, warm, 36, 1.12);
    for (const [x, y, s] of [
      [3.64, 1.72, 0.58],
      [5.16, 2.45, 0.3],
      [8.88, 1.75, 0.38],
      [10.88, 2.18, 0.39],
    ]) {
      disc(white, x, y, -0.38, s * 1.68, 0xc9fcff, 20, 0.144);
      for (let i = 0; i < 4; i++) {
        const r = s * (0.3 + random() * 0.43);
        orb(tint(white, 1.24), x + s * (i - 1.5) * 0.55, y + s * 0.103, -0.336, r, r * 0.62, 0.075, 10, 4);
      }
    }
    for (let i = 0; i < 28; i++) {
      const x = 3.1 + random() * 7.8;
      face(x > 9 && x < 10.28 ? warm : frost, x, random() * 0.575, -0.347, 0.086 + random() * 0.54, 0.018);
    }
    // Carry the sea around the foot of the rocket. The foreground water
    // becomes visible over the sill when looking down from the near seats.
    flat(7, -0.135, 0.149, () => {
      face(0x15679c, 0, 0, 0, 8.974, 1.21, 0x0fb0bc);
      for (let i = 0; i < 30; i++) {
        const u = 4.16 * sin(i * 41.43);
        face(i % 4 ? 0x6be3d9 : 0xb8faf1, u, 0.475 * cos(7.9 * i), 0.005, 0.29 + 0.208 * cos(i * 4), 0.022);
      }
    });
    for (const [x, y, r] of [
      [3.08, 0.81, 0.58],
      [3.97, 0.71, 0.56],
      [4.89, 0.72, 0.65],
      [8.45, 0.64, 0.57],
      [10.32, 0.69, 0.54],
      [10.99, 0.85, 0.53],
    ]) {
      orb(0x45af9d, x, y, -0.23, r, r * 0.56, 0.092, 12, 6);
      orb(0x87c960, x + 0.05, y + 0.074, -0.179, r * 0.84, r * 0.43, 0.083, 10, 4);
      orb(0x207a83, x - 0.028, 0.654, -0.124, r, 0.104, 0.08, 10, 4);
    }
    // A few wind-bent palm crowns and the tracking domes on the headland.
    for (const [x, y, s] of [
      [9.977, 0.824, 0.63],
      [10.298, 0.843, 1],
      [10.862, 1.014, 0.83],
      [3.447, 0.88, 0.76],
    ]) {
      const tx = x - 0.084 * s,
        ty = y + 0.46 * s;
      rod(deep, [x, y, -0.072], [tx, ty, -0.071], 0.027, 6);
      for (let j = -2; j <= 2; j++) {
        const dx = (j * 0.129 - 0.055) * s,
          dy = (0.183 - abs(j) * 0.049) * s;
        line(spruce, tx, ty, tx + dx * 0.57, ty + dy, -0.044, 0.069 * s);
        line(0x287662, tx + dx * 0.57, ty + dy, tx + dx, ty + dy * 0.36, -0.043, 0.046 * s);
      }
    }
    for (const [x, y, r] of [
      [4.079, 1.066, 0.219],
      [4.529, 0.998, 0.134],
    ]) {
      orb(pearl, x, y, -0.114, r, r, 0.11, 12, 6);
      face(deep, x, y - 0.066, 0.004, r * 2.21, 0.19, blue);
      face(white, x, y + 0.013, 0.01, r * 2.29, 0.068);
      line(steel, x + 0.036, y + 0.043, x + 0.105, y + r, 0.014, 0.031);
    }
    for (const [x, y] of [
      [4.55, 2.15],
      [4.87, 2.04],
      [9.99, 2.68],
    ]) {
      for (const s of sides) line(deep, x, y, x + s * 0.088, y + 0.066, -0.17, 0.022);
    }

    // Red lattice strongback, lightning rod and articulated service arms.
    const mast = 5.875;
    for (const s of sides) rod(red, [mast + s * 0.222, -0.4, 0.073], [mast + s * 0.222, 2.48, 0.073], 0.044);
    for (let i = 0; i < 6; i++) {
      const y = -0.25 + 0.447 * i;
      const side = i % 2 ? 1 : -1;
      rod(coral, [mast - side * 0.222, y, 0.08], [mast + side * 0.222, y + 0.447, 0.08], 0.031, 6);
      rod(wine, [mast - 0.222, y, 0.064], [mast + 0.222, y, 0.064], 0.027, 6);
    }
    for (const [y, len] of [
      [0.35, 1],
      [1.27, 0.942],
      [2.23, 0.91],
    ]) {
      shell(red, mast + 0.25, y, 0.112, len + 0.42, 0.105, 0.316, 0.042, 0.016, 1);
      shell(white, mast + 0.25, y + 0.082, 0.112, len + 0.45, 0.054, 0.345, 0.028, 0.015, 1);
      rod(coral, [mast + 0.198, y - 0.39, 0.164], [mast + 0.64, y, 0.164], 0.047, 6);
      for (let j = 0; j < 4; j++) face(amber, mast - 0.22 + 0.26 * j, y, 0.278, 0.117, 0.061);
    }
    rod(white, [mast, 2.32, 0.077], [mast, 2.94, 0.077], 0.024);
    orb(coral, mast, 2.94, 0.077, 0.05);
    // Three-stage white stack, ogive fairing and twin strap-on boosters.
    at(7.07, 0, 0.271, () => {
      turn(
        0,
        0,
        0,
        [
          [-0.29, 0.283, ink],
          [0.12, 0.311, navy],
          [0.16, 0.321, copper],
          [0.48, 0.321, amber],
          [0.53, 0.313, white],
          [1.24, 0.313, pearl],
          [1.28, 0.296, silver],
          [1.31, 0.291, white],
          [1.88, 0.291, pearl],
          [1.92, 0.309, silver],
          [2.03, 0.337, pearl],
          [2.4, 0.337, white],
          [2.52, 0.316, white, 1, 0.31],
          [2.67, 0.24, pearl, 1, 0.63],
          [2.82, 0.103, white, 1, 0.91],
          [2.884, 0, white, 0, 1],
        ],
        24,
      );
      for (const [y, r, h, c] of [
        [0.58, 0.315, 0.072, red],
        [1.27, 0.317, 0.14, cobalt],
        [1.82, 0.295, 0.049, amber],
        [2.04, 0.34, 0.073, coral],
      ]) {
        turn(
          0,
          y,
          0,
          [
            [0, r, c],
            [h, r, c],
          ],
          24,
        );
      }
      disc(blue, 0, 2.266, 0.341, 0.136, cobalt, 20);
      star(white, 0, 2.266, 0.347, 0.107);
      line(gold, -0.174, 2.152, 0.167, 2.375, 0.353, 0.031);
      for (const s of sides) {
        const x = s * 0.433;
        turn(
          x,
          0,
          0,
          [
            [-0.2, 0.136, steel],
            [0.162, 0.158, pearl],
            [1.06, 0.158, white],
            [1.102, 0.157, coral],
            [1.24, 0.133, coral, 1, 0.36],
            [1.37, 0.062, white, 1, 0.73],
            [1.43, 0, white, 0, 1],
          ],
          14,
        );
        turn(
          x,
          0.755,
          0,
          [
            [0, 0.163, cobalt],
            [0.106, 0.163, blue],
          ],
          14,
        );
        rod(silver, [x + s * 0.027, 0.172, 0.154], [x + s * 0.027, 1.046, 0.154], 0.016, 6);
        for (let j = 0; j < 4; j++)
          face(blue, s * (0.048 + j * 0.052), 1.577, 0.296 - j * 0.012, 0.033, 0.148);
      }
      for (let j = 0; j < 12; j++) {
        const x = (j - 5.5) * 0.24,
          r = 0.14 + random() * 0.23;
        orb(j % 3 ? white : frost, x, 0.165 + random() * 0.182, 0.316, r, r * 0.83, r * 0.66, 9, 5);
      }
    });
  }
  launchView();

  // Raked glass: leave the panes open behind the hairline reflections.
  // Even an oblique view sees the tower move against the horizon.
  shell(deep, 7, 0.28, 1.067, 9.16, 0.715, 0.74, 0.089, 0.038);
  shell(ink, 7, 0.487, 1.31, 9.16, 0.15, 0.31, 0.064);
  shell(silver, 7, 0.711, 1.195, 9.24, 0.168, 0.52, 0.068, 0.041);
  shell(gold, 7, 0.697, 1.444, 9.14, 0.065, 0.055, 0.023, 0.01, 1);
  shell(steel, 7, 3.992, -0.026, 9.25, 0.3, 1.156, 0.12, 0.068, 3);
  shell(pearl, 7, 4.119, 0.002, 9.36, 0.173, 1.17, 0.135, 0.052, 4);
  shell(amber, 7, 4.084, 0.545, 9.17, 0.081, 0.127, 0.046, 0.015);
  shell(navy, 7, 4.211, -0.055, 8.97, 0.036, 0.446, 0.135, 0.012, 3);
  // Tapered reveals close both sides of the view from the extreme east
  // and west tiles. Match the rake of the outer mullions.
  for (const s of sides) {
    const x = 7 + 4.47 * s;
    begin(x, 1.9, 0.14);
    const a = point(deep, x, -0.15, -0.46, -s, 0, 0);
    const b = point(blue, x, 3.94, -0.46, -s, 0, 0);
    const c = point(steel, x, 3.94, 0.438, -s, 0, 0);
    const d = point(navy, x, -0.15, 1.33, -s, 0, 0);
    if (s < 0) quad(a, b, c, d);
    else quad(d, c, b, a);
    for (const t of [0.12, 0.21])
      rod(t === 0.12 ? silver : ocean, [x, 0.29, 1.23 - t], [x, 3.897, 0.438 - t], 0.029, 6);
  }
  for (let j = 0; j < 9; j++) {
    const x = 3 + j;
    face(slate, x, 0.259, 1.441, 0.871, 0.237, navy);
    face(lamp, x, 0.377, 1.449, 0.612, 0.033);
    for (const s of sides) disc(amber, x + s * 0.365, 0.242, 1.449, 0.034, copper, 8);
    flat(x, 0.799, 1.249, () => {
      face(slate, 0, 0, 0, 0.846, 0.153, silver);
      face(deep, 0, 0, 0.003, 0.727, 0.059, steel);
      face(j % 3 === 1 ? warm : lamp, 0, 0, 0.005, 0.364, 0.033);
      for (const s of sides) disc(gold, s * 0.392, 0, 0.004, 0.026, copper, 8);
    });
    flat(x, 4.234, -0.049, () => {
      face(steel, 0, 0, 0, 0.78, 0.197, deep);
      for (let i = -2; i <= 2; i++) face(silver, 0.135 * i, 0, 0.003, 0.052, 0.158, slate, 0.076);
    });
  }
  const slope = Math.atan2(0.682, 3.1);
  at(
    7,
    0.76,
    1.128,
    () => {
      for (let i = 0; i <= 9; i++) {
        const x = i - 4.5;
        const strong = i % 3 === 0;
        shell(strong ? navy : deep, x, 1.59, 0, strong ? 0.154 : 0.052, 3.23, 0.117, 0.02, 0.012, 1);
        face(strong ? silver : frost, x + 0.012, 1.59, 0.065, strong ? 0.086 : 0.025, 3.16, pearl);
        if (strong)
          for (const y of [0.145, 3.028]) {
            shell(slate, x, y, 0.061, 0.227, 0.298, 0.118, 0.044, 0.025);
            disc(gold, x, y, 0.124, 0.053, copper, 10);
          }
        if (i === 9) continue;
        // Paired slashes of specular light avoid the nose and insignia.
        if (i !== 4) {
          const high = i % 3 === 0 || i === 5;
          const y = high ? 2.39 : 0.86;
          face(0x9be3ed, x + 0.466, y, 0.012, 0.065, 1.148, frost, 0.458);
          face(frost, x + 0.61, y + 0.123, 0.015, 0.022, 0.85, white, 0.343);
        }
      }
      for (const x of [-3, 0, 3]) {
        face(deep, x, 3.087, 0.092, 2.82, 0.117, navy);
        face(warm, x, 3.082, 0.1, 1.968, 0.057);
      }
    },
    -slope,
  );

  // The gallery ends at 374, short of the stair guards' path. The narrow
  // trench below the glazed guard is visible through the open upper rail.
  const end = 12.39,
    start = 0.28;
  const railMid = (start + end) * 0.5,
    railWidth = end - start;
  shell(spruce, railMid, 0.046, 4, railWidth, 0.142, 0.81, 0.123, 0.026, 3);
  shell(ink, railMid, 0.12, 4, railWidth - 0.083, 0.062, 0.69, 0.116, 0.019, 3);
  for (const s of sides) {
    shell(silver, railMid, 0.144, 4 + s * 0.31, railWidth - 0.047, 0.096, 0.085, 0.039, 0.02);
    rod(s === 1 ? copper : blue, [start, 0.183, 4 + s * 0.168], [end - 0.165, 0.183, 4 + s * 0.168], 0.056);
  }
  shell(deep, railMid, 0.725, 4.016, railWidth, 0.103, 0.193, 0.065, 0.027, 3);
  shell(pearl, railMid, 0.784, 4.016, railWidth + 0.026, 0.088, 0.178, 0.08, 0.025, 3);
  shell(gold, railMid, 0.74, 4.108, railWidth - 0.056, 0.039, 0.028, 0.013, 0.007, 1);
  for (let j = 0; j < 8; j++) {
    const x = 0.411 + 1.478 * j;
    at(
      x + 0.739,
      0.254,
      4.122,
      () => {
        face(ocean, 0, 0.166, 0, 1.4, 0.332, 0x80e2e4);
        face(lamp, 0, 0.021, 0.004, 1.39, 0.023);
        face(frost, -0.463, 0.166, 0.009, 0.086, 0.327, 0xa5f3eb, 0.246);
        face(frost, -0.34, 0.166, 0.009, 0.023, 0.327, pearl, 0.246);
        line(steel, -0.679, 0.039, -0.5, 0.31, 0.013, 0.047);
        line(steel, 0.679, 0.039, 0.5, 0.31, 0.013, 0.047);
      },
      -0.327,
    );
    flat(x + 0.739, 0.16, 3.886, () => {
      for (let i = -2; i <= 2; i++) face(slate, 0.237 * i, 0, 0, 0.033, 0.334, silver, 0.048);
    });
  }
  for (let i = 0; i <= 8; i++) {
    const x = 0.411 + 1.478 * i;
    shell(navy, x, 0.431, 4, 0.171, 0.659, 0.319, 0.068);
    shell(silver, x, 0.4, 4.129, 0.098, 0.555, 0.077, 0.032, 0.018);
    shell(steel, x, 0.241, 4, 0.264, 0.211, 0.61, 0.065);
    face(deep, x, 0.233, 4.308, 0.174, 0.094);
    face(lamp, x, 0.233, 4.313, 0.114, 0.035);
    if (i % 2 === 0) {
      shell(copper, x, 0.763, 4.012, 0.225, 0.145, 0.236, 0.056, 0.026);
      shell(gold, x, 0.822, 4.012, 0.169, 0.049, 0.207, 0.051, 0.018);
    }
  }

  // Illuminated down stair to 1F. The standing area starts before the
  // centre of 2CC. No arch or rail crosses the player's silhouette.
  at(stair.x, 0, stair.z, () => {
    shell(ink, 0, 0.902, -1.346, 2.994, 3.31, 0.32, 0.108, 0.06, 3);
    face(navy, 0, 1.329, -1.181, 2.59, 2.19, steel);
    shell(deep, 0, 2.577, -1.019, 3.031, 0.282, 0.854, 0.132, 0.058, 4);
    shell(silver, 0, 2.73, -1.034, 3.09, 0.132, 0.94, 0.157, 0.044, 4);
    shell(amber, 0, 2.6, -0.601, 2.847, 0.077, 0.042, 0.02, 0.014, 1);
    // Cant the wayfinding plate towards the high field camera.
    at(
      0,
      2.178,
      -0.423,
      () => {
        shell(steel, 0, 0, -0.116, 1.644, 0.669, 0.198, 0.091, 0.045, 3);
        shell(ink, 0, 0, -0.024, 1.548, 0.562, 0.086, 0.042, 0.02, 3);
        for (const x of [-0.508, 0.508])
          for (const y of [-0.033, 0.132])
            for (const s of sides) line(lamp, x + s * 0.144, y, x, y - 0.109, 0.023, 0.05);
        face(white, -0.148, 0, 0.023, 0.074, 0.344);
        line(white, -0.234, 0.103, -0.15, 0.151, 0.024, 0.068);
        face(white, -0.151, -0.166, 0.023, 0.216, 0.056);
        face(warm, 0.078, 0, 0.023, 0.067, 0.374);
        face(warm, 0.168, 0.155, 0.023, 0.226, 0.063);
        face(warm, 0.152, 0.016, 0.023, 0.164, 0.057);
      },
      -0.42,
    );
    for (let i = 0; i < 6; i++) {
      const z = -0.313 - i * 0.164,
        y = -0.107 - i * 0.069;
      shell(mix(slate, navy, i / 5), 0, y, z, 1.422, 0.13, 0.175, 0.026, 0.01, 1);
      flat(0, y + 0.069, z + 0.03, () => face(i === 0 ? gold : frost, 0, 0, 0, 1.295, 0.042));
    }
    flat(0, 0.005, -0.145, () => {
      face(steel, 0, 0, 0, 1.43, 0.162);
      for (let j = -5; j <= 5; j++) face(amber, j * 0.114, 0, 0.004, 0.067, 0.143, gold, -0.069);
    });
    for (const s of sides) {
      shell(navy, s * 1.114, 0.888, -0.562, 0.74, 2.021, 1.889, 0.155, 0.06, 4);
      shell(steel, s * 1.124, 1.128, -0.737, 0.703, 2.442, 1.446, 0.142, 0.046, 3);
      shell(pearl, s * 1.12, 2.36, -0.751, 0.77, 0.143, 1.36, 0.139, 0.032, 3);
      shell(deep, s * 1.113, 0.929, 0.209, 0.722, 1.918, 0.443, 0.121, 0.044, 3);
      face(ocean, s * 1.111, 0.87, 0.433, 0.412, 1.05, navy);
      face(lamp, s * 1.11, 1.043, 0.438, 0.081, 1.327);
      for (let j = 0; j < 3; j++) face(silver, s * 1.11, 0.246 + j * 0.111, 0.442, 0.394, 0.043);
      shell(silver, s * 1.113, 1.917, 0.186, 0.783, 0.182, 0.51, 0.144, 0.052);
      rod(steel, [s * 0.707, 0.017, 0.26], [s * 0.707, 0.807, 0.26], 0.063);
      rod(gold, [s * 0.707, 0.807, 0.26], [s * 0.707, 0.391, -1.246], 0.064);
      orb(warm, s * 0.707, 0.807, 0.26, 0.082);
      rod(silver, [s * 0.707, 0.07, 0.26], [s * 0.707, -0.487, -1.18], 0.071);
      for (const z of [-0.178, -0.638, -1.095]) {
        const t = (0.26 - z) / 1.506;
        rod(slate, [s * 0.707, -0.558 * t, z], [s * 0.707, 0.805 - 0.416 * t, z], 0.031);
      }
      flat(s * 1.113, 2.012, 0.186, () => {
        disc(deep, 0, 0, 0, 0.185, steel, 20);
        arc(gold, 0, 0, 0.004, 0.163, 0.024, 0, tau, 20);
        disc(lamp, 0, 0, 0.007, 0.103, sky, 14);
      });
    }
  });

  // A little tracking dish above the stair head. The reflector rolls over
  // a brass lip and back down its concave face to the centre of the bowl.
  at(stair.x + 0.838, 2.792, -0.057, () => {
    turn(
      0,
      0,
      0,
      [
        [0, 0.273, navy],
        [0.086, 0.261, deep],
        [0.113, 0.25, amber],
        [0.126, 0.14, copper, 0, 1],
        [0.236, 0.131, steel],
        [0.314, 0.079, silver],
      ],
      16,
    );
    orb(navy, 0, 0.311, 0, 0.128);
    at(
      0,
      0.328,
      0,
      () => {
        turn(
          0,
          0,
          0,
          [
            [0, 0.094, steel, 0.26, -1],
            [0.048, 0.231, deep, 0.43, -1],
            [0.129, 0.38, blue, 0.59, -1],
            [0.225, 0.516, sky, 0.87, -1],
            [0.261, 0.547, copper, 1, 0],
            [0.288, 0.539, gold, 0, 1],
            [0.286, 0.503, butter, 0, 1],
            [0.261, 0.479, white, -0.89, 1],
            [0.192, 0.368, pearl, -0.68, 1],
            [0.121, 0.228, silver, -0.44, 1],
            [0.096, 0.12, steel, -0.26, 1],
            [0.098, 0.083, copper, 0, 1],
            [0.106, 0, gold, 0, 1],
          ],
          22,
        );
        for (let i = 0; i < 3; i++) {
          const a = (tau * i) / 3;
          rod(steel, [0.453 * cos(a), 0.236, 0.453 * sin(a)], [0, 0.527, 0], 0.014, 6);
        }
        rod(copper, [0, 0.092, 0], [0, 0.589, 0], 0.024);
        orb(coral, 0, 0.556, 0, 0.081);
        orb(warm, 0, 0.617, 0, 0.043);
      },
      0.823,
      1.215,
    );
  });

  // Constellations are drawn as clusters and linked asterisms. The same
  // projected chart appears on the wall and on the navigator's table.
  function chart(x, y, z, r, detail) {
    disc(0x234b83, x, y, z, r, ink, 40);
    arc(gold, x, y, z + 0.003, r, 0.046 * r, 0, tau, 40);
    for (const s of [0.38, 0.71, 0.89]) arc(blue, x, y, z + 0.004, r * s, r * 0.014, 0, tau, 32);
    for (let i = 0; i < 24; i++) {
      const a = (tau * i) / 24;
      line(
        i % 3 ? silver : gold,
        x + 0.843 * r * cos(a),
        y + 0.843 * r * sin(a),
        x + 0.918 * r * cos(a),
        y + 0.918 * r * sin(a),
        z + 0.006,
        r * 0.017,
      );
    }
    for (let j = 0; j < detail; j++) {
      const a = random() * tau,
        l = r * 0.8 * sqrt(random());
      disc(
        j % 6 ? pearl : gold,
        x + l * cos(a),
        y + l * sin(a),
        z + 0.008,
        r * (0.006 + 0.011 * random()),
        frost,
        5,
      );
    }
    for (const track of [
      [
        [-0.68, 0.09],
        [-0.43, 0.26],
        [-0.23, 0.128],
        [-0.27, 0.51],
        [0.11, 0.62],
      ],
      [
        [-0.45, -0.397],
        [-0.13, -0.32],
        [0.084, -0.487],
        [0.35, -0.396],
        [0.61, -0.139],
      ],
      [
        [0.13, 0.123],
        [0.336, 0.37],
        [0.53, 0.196],
        [0.13, 0.123],
      ],
    ]) {
      for (let i = 0; i < track.length; i++) {
        const [u, v] = track[i];
        if (i)
          line(
            mint,
            x + track[i - 1][0] * r,
            y + track[i - 1][1] * r,
            x + u * r,
            y + v * r,
            z + 0.01,
            r * 0.017,
          );
        if (i === 0 && track.length === 4) continue;
        star(i % 2 ? lamp : warm, x + u * r, y + v * r, z + 0.012, (i === 2 ? 0.106 : 0.062) * r);
      }
    }
  }

  function gauge(x, y, z, r, angle) {
    disc(ink, x, y, z, r, navy, 20);
    arc(gold, x, y, z + 0.004, r, r * 0.092, 0, tau, 20);
    disc(white, x, y, z + 0.006, r * 0.789, silver, 18);
    for (let j = 0; j < 8; j++) {
      const a = -0.367 + (3.9 * j) / 7;
      line(
        j < 2 ? red : deep,
        x + 0.53 * r * cos(a),
        y + 0.53 * r * sin(a),
        x + 0.716 * r * cos(a),
        y + 0.716 * r * sin(a),
        z + 0.008,
        0.068 * r,
      );
    }
    line(red, x, y, x + r * 0.63 * cos(angle), y + r * 0.63 * sin(angle), z + 0.011, 0.094 * r);
    disc(ink, x, y, z + 0.014, 0.128 * r, ink, 8);
  }

  // A sloped chart hood over the two western receivers. Stagger the west
  // bulkhead down in height as it comes towards the observation gallery.
  shell(steel, -0.023, 1.814, 0.736, 0.988, 3.712, 2.456, 0.122, 0.056, 3);
  shell(pearl, -0.023, 3.726, 0.736, 1.058, 0.144, 2.527, 0.158, 0.045, 4);
  flat(-0.023, 3.804, 0.736, () => {
    face(slate, 0, 0, 0, 0.653, 2.12, steel);
    for (let i = -5; i <= 5; i++) face(ink, 0, i * 0.181, 0.004, 0.518, 0.095, deep);
    for (const s of sides) face(amber, s * 0.36, 0, 0.002, 0.034, 2.087, gold);
  });
  // Copper manifold under the western air intake and a recessed indicator.
  for (const s of sides) {
    rod(copper, [0.319 * s, 1.337, 1.977], [0.319 * s, 3.563, 1.977], 0.05);
    for (const y of [1.868, 2.926, 3.392])
      rod(gold, [0.319 * s, y, 1.977], [0.319 * s, y + 0.088, 1.977], 0.069);
  }
  shell(navy, 0, 2.788, 1.952, 0.49, 1.306, 0.194, 0.067, 0.053);
  for (let i = 0; i < 6; i++) face(i === 5 ? gold : lamp, 0, 2.401 + i * 0.159, 2.053, 0.268, 0.06);
  shell(silver, 0, 3.485, 1.973, 0.969, 0.163, 0.266, 0.092, 0.03);
  shell(navy, 0, 0.56, 3.093, 0.965, 1.173, 2.66, 0.186, 0.077, 4);
  shell(steel, 0, 1.125, 3.061, 0.946, 0.227, 2.613, 0.145, 0.058, 3);
  shell(silver, 0, 1.251, 3.076, 1.006, 0.126, 2.667, 0.162, 0.031, 4);
  for (const x of [-0.361, 0.347]) {
    rod(copper, [x, 1.32, 1.65], [x, 1.32, 3.77], 0.045);
    rod(copper, [x, 1.32, 1.72], [x, 3.587, 1.72], 0.045);
  }
  shell(navy, 1.479, 1.859, 0.702, 2.063, 3.81, 0.399, 0.124, 0.055, 3);
  shell(silver, 1.469, 3.79, 0.731, 2.116, 0.171, 0.526, 0.122, 0.049, 3);
  // Cant the reading light off the lip of the chart hood.
  for (const s of sides) rod(copper, [1.49 + s * 0.583, 3.79, 0.843], [1.49 + s * 0.583, 3.79, 1.031], 0.042);
  at(
    1.49,
    3.79,
    1.041,
    () => {
      shell(deep, 0, 0, 0, 1.36, 0.137, 0.135, 0.045, 0.022, 1);
      face(amber, 0, 0, 0.07, 1.189, 0.095, copper);
      face(warm, 0, -0.009, 0.075, 1.118, 0.061, white);
    },
    -0.31,
  );
  at(
    1.492,
    2.711,
    1.081,
    () => {
      shell(ink, 0, 0, 0, 1.916, 1.938, 0.205, 0.083, 0.053, 3);
      chart(0, 0, 0.107, 0.888, 69);
      // A pivoting brass alidade, with a sight at the end of the long arm.
      rod(copper, [0, 0, 0.098], [0, 0, 0.154], 0.064, 12);
      arc(copper, 0, 0, 0.127, 0.935, 0.044, 0, tau, 48, 1, gold);
      at(
        0,
        0,
        0.146,
        () => {
          line(amber, -0.42, 0, 0.71, 0, 0, 0.045);
          line(butter, -0.39, 0.014, 0.71, 0.014, 0.004, 0.011);
          disc(gold, -0.39, 0, 0.006, 0.076, copper, 12);
          arc(gold, 0.779, 0, 0.008, 0.086, 0.034, 0, tau, 14);
          disc(gold, 0, 0, 0.01, 0.081, copper, 16);
          disc(warm, 0, 0, 0.014, 0.042, gold, 10);
        },
        0,
        0,
        0.416,
      );
      for (const s of sides) for (const t of sides) disc(copper, s * 0.832, t * 0.84, 0.11, 0.044, gold, 8);
    },
    -0.176,
  );
  for (const x of [1, 2, 15]) {
    const gauges = x === 1;
    shell(navy, x, 0.064, 1, 0.964, 0.226, 0.855, 0.112, 0.046, 3);
    shell(x === 15 ? steel : pearl, x, 0.816, 0.945, 0.946, 1.463, 0.812, 0.134, 0.061, 3);
    shell(silver, x, 1.541, 0.956, 0.967, 0.167, 0.904, 0.154, 0.049, 3);
    shell(deep, x, 0.896, 1.31, 0.855, 1.204, 0.208, 0.083, 0.04);
    face(ink, x, 1.168, 1.417, 0.772, 0.51, navy);
    if (gauges) {
      for (const s of sides) gauge(x + 0.178 * s, 1.182, 1.427, 0.161, 1.56 + s * 0.77);
    } else {
      face(ocean, x, 1.178, 1.427, 0.681, 0.357, ink);
      for (let j = 0; j < 14; j++) {
        const h = 0.053 + random() * 0.258;
        face(j % 4 ? mint : warm, x + (j - 6.5) * 0.044, 1.019 + h / 2, 1.434, 0.021, h);
      }
    }
    for (let j = 0; j < 3; j++) face(slate, x, 0.454 + j * 0.064, 1.417, 0.614, 0.031, silver);
    for (let j = -2; j <= 2; j++) {
      const c = j === 1 ? red : j === 2 ? warm : lamp;
      disc(ink, x + j * 0.14, 0.766, 1.422, 0.065, ink, 10);
      orb(c, x + j * 0.14, 0.769, 1.431, 0.044, 0.044, 0.022, 8, 4);
    }
    if (x === 15) {
      shell(navy, x, 2.108, 0.78, 0.96, 1.495, 0.552, 0.102, 0.043, 3);
      shell(pearl, x, 2.86, 0.759, 1.021, 0.147, 0.648, 0.095, 0.051, 3);
      gauge(x, 2.328, 1.063, 0.369, 0.93);
      face(steel, x, 1.814, 1.059, 0.757, 0.218);
      for (let i = -2; i <= 2; i++) face(i % 2 ? amber : warm, x + 0.132 * i, 1.814, 1.065, 0.064, 0.12);
    }
  }

  // A short brass refractor on the pressure cabinet. The altitude axle
  // crosses the tube collar and both cheeks of the rotating fork.
  at(
    14.91,
    2.93,
    0.724,
    () => {
      turn(
        0,
        0,
        0,
        [
          [0, 0.281, navy],
          [0.054, 0.297, steel],
          [0.086, 0.268, gold, 0.4, 1],
          [0.104, 0.216, copper],
          [0.147, 0.201, deep],
          [0.166, 0, sea, 0, 1],
        ],
        16,
      );
      for (const s of sides) {
        shell(deep, s * 0.174, 0.293, 0, 0.078, 0.372, 0.159, 0.036, 0.019, 1);
        rod(gold, [s * 0.118, 0.452, 0], [s * 0.232, 0.452, 0], 0.072);
        orb(amber, s * 0.232, 0.452, 0, 0.034, 0.061, 0.061, 8, 4);
      }
      at(
        0,
        0.452,
        0,
        () => {
          turn(
            0,
            0,
            0,
            [
              [-0.549, 0, ink, 0, -1],
              [-0.549, 0.082, navy],
              [-0.474, 0.082, ink],
              [-0.466, 0.063, gold],
              [-0.332, 0.063, copper],
              [-0.312, 0.116, gold],
              [-0.266, 0.121, amber],
              [-0.254, 0.119, white],
              [-0.064, 0.13, pearl],
              [-0.052, 0.143, steel],
              [0.053, 0.143, navy],
              [0.072, 0.133, pearl],
              [0.317, 0.154, white],
              [0.332, 0.174, copper],
              [0.389, 0.18, gold],
              [0.401, 0.182, deep],
              [0.555, 0.195, navy],
              [0.57, 0.198, gold],
              [0.602, 0.186, butter, 0.6, 1],
              [0.602, 0.158, copper, 0, 1],
              [0.558, 0.153, ink, -1, 0],
              [0.556, 0.14, blue, 0, 1],
              [0.577, 0.081, sea, 0.22, 1],
              [0.585, 0, sky, 0, 1],
            ],
            16,
          );
          orb(frost, 0.049, 0.577, 0.047, 0.03, 0.009, 0.03, 8, 4);
        },
        1.04,
      );
    },
    0,
    0.697,
  );

  // Folded leaves with a contrasting midrib and a tapered, drooping tip.
  function garden(x, y, z, size) {
    turn(
      x,
      y,
      z,
      [
        [0, 0.28 * size, ink],
        [0.069 * size, 0.319 * size, copper],
        [0.29 * size, 0.376 * size, coral],
        [0.303 * size, 0.403 * size, amber],
        [0.384 * size, 0.402 * size, gold],
        [0.392 * size, 0.33 * size, rust, 0, 1],
        [0.358 * size, 0, ink, 0, 1],
      ],
      16,
    );
    at(x, y + 0.329 * size, z, () => {
      for (let i = 0; i < 19; i++) {
        const a = 2.39996 * i;
        const height = (0.41 + 0.33 * random() + i * 0.017) * size,
          spread = (0.538 - 0.019 * i) * size;
        const c = pick([0x3db266, 0x8ac939, 0x43bd79, 0xc2d94a, 0x2d9072]);
        begin(0, 0, 0);
        for (let j = 0; j <= 5; j++) {
          const t = j * 0.2,
            w = (0.008 + 0.13 * sin(PI * t) ** 0.78) * size;
          const d = spread * (0.156 + t),
            h = height * (1.756 * t - 1.047 * t * t);
          const slope = (height * (2.094 * t - 1.756)) / spread;
          const col = mix(0x114951, c, t ** 0.64);
          for (const s of [-1, 0, 1]) {
            const m = point(
              col,
              d * cos(a) - s * w * sin(a),
              h - w * 0.286 * abs(s),
              d * sin(a) + s * w * cos(a),
              slope * cos(a) - s * sin(a) * 0.31,
              1,
              slope * sin(a) + s * cos(a) * 0.31,
              s ? 0.89 : 1.27,
            );
            if (j && s !== -1) quad(m - 4, m - 3, m, m - 1);
          }
        }
      }
      for (let j = 0; j < 3; j++) {
        const a = 2.095 * j,
          h = size * (0.69 + 0.115 * j);
        const u = size * 0.204 * cos(a),
          v = size * 0.204 * sin(a);
        rod(sea, [0, 0, 0], [u, h, v], size * 0.018, 5);
        for (let i = 0; i < 5; i++)
          orb(
            j === 1 ? white : coral,
            u + 0.07 * size * cos((i * tau) / 5),
            h,
            v + 0.07 * size * sin((i * tau) / 5),
            size * 0.068,
            size * 0.044,
            size * 0.068,
            7,
            4,
          );
        orb(gold, u, h + 0.039 * size, v, 0.056 * size, 0.052 * size, 0.056 * size, 7, 4);
      }
    });
  }
  garden(0.036, 1.308, 2.405, 0.932);
  garden(0.009, 1.308, 3.918, 0.84);
  garden(stair.x - 0.978, 2.796, 0.015, 0.783);

  function laptop(channel) {
    shell(navy, 0, 0.021, 0, 0.746, 0.063, 0.513, 0.048, 0.016);
    shell(silver, 0, 0.059, 0, 0.732, 0.039, 0.499, 0.036, 0.013);
    rod(ink, [-0.34, 0.079, -0.183], [0.34, 0.079, -0.183], 0.036);
    flat(0, 0.081, 0, () => {
      face(steel, 0, 0.024, 0, 0.628, 0.234);
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 10; i++)
          face(i === 9 && j === 3 ? coral : pearl, (i - 4.5) * 0.061, 0.105 - 0.055 * j, 0.003, 0.049, 0.038);
      face(slate, 0, -0.166, 0, 0.201, 0.081);
      face(lamp, 0.273, -0.178, 0, 0.068, 0.021);
    });
    at(
      0,
      0.078,
      -0.174,
      () => {
        shell(steel, 0, 0.225, 0, 0.756, 0.465, 0.077, 0.03, 0.015);
        face(ink, 0, 0.238, 0.041, 0.693, 0.392, navy);
        face(deep, 0, 0.234, 0.046, 0.629, 0.306, cobalt);
        face(sky, 0, 0.405, 0.048, 0.629, 0.015, mint);
        if (channel === 2) {
          disc(blue, -0.091, 0.226, 0.05, 0.135, ocean, 20);
          arc(mint, -0.091, 0.226, 0.052, 0.101, 0.013, 0, tau, 18);
          star(warm, -0.036, 0.26, 0.054, 0.053);
          line(frost, -0.278, 0.183, 0.102, 0.275, 0.056, 0.012);
        } else {
          const f = (i) => 0.216 + 0.052 * sin(i * 0.64) + 0.048 * sin(i * 1.725 + channel);
          for (let i = 0; i < 12; i++) {
            const left = -0.291 + 0.034 * i;
            line(channel === 5 ? gold : mint, left, f(i), left + 0.034, f(i + 1), 0.053, 0.012);
          }
          line(sky, -0.289, 0.106, 0.142, 0.106, 0.054, 0.012);
        }
        for (let i = 0; i < 5; i++)
          face(i === 0 ? butter : sky, 0.229, 0.325 - i * 0.047, 0.052, 0.062 + random() * 0.07, 0.019);
        face(white, -0.226, 0.238, 0.057, 0.022, 0.302, sky, 0.113);
      },
      -0.36,
    );
  }

  // An inclined desktop globe on the one table without a computer (36a).
  function globe() {
    turn(0, 0, 0, [
      [0, 0.21, navy],
      [0.043, 0.217, copper],
      [0.067, 0.186, gold],
      [0.079, 0, amber, 0, 1],
    ]);
    rod(copper, [0, 0.036, 0], [0, 0.219, 0], 0.041);
    at(
      0,
      0.359,
      0,
      () => {
        rod(gold, [0, -0.317, 0], [0, 0.317, 0], 0.019);
        orb(0x178ab9, 0, 0, 0, 0.232, 0.232, 0.232, 18, 10);
        // Island relief follows the surface; brass meridian clears the poles.
        for (const [a, b, r] of [
          [-0.3, 0.87, 0.117],
          [-0.58, 0.52, 0.064],
          [0.27, 0.34, 0.083],
          [0.53, 0.285, 0.064],
          [0.338, 0.02, 0.063],
          [-0.319, -0.512, 0.097],
        ]) {
          at(0, 0, 0, () => orb(0x98d654, 0, 0, 0.219, r, r * 0.79, 0.024, 9, 5), -b, a);
        }
        for (let i = 0; i < 20; i++) {
          const on = (a) => [0.283 * cos(a), 0.283 * sin(a), 0];
          const a = half + (i * PI) / 20;
          rod(gold, on(a), on(a + PI / 20), 0.022, 6);
        }
        orb(warm, 0, 0.309, 0, 0.038);
      },
      0.23,
      -0.47,
      -0.39,
    );
  }

  function papers(variant) {
    flat(0, 0.006, 0, () => {
      face(slate, 0, 0, 0, 0.548, 0.52);
      face(white, 0, 0.027, 0.003, 0.52, 0.512);
      face(blue, -0.116, 0.207, 0.005, 0.202, 0.034);
      for (let i = 0; i < 5; i++)
        face(slate, -0.113, 0.121 - i * 0.046, 0.006, 0.209 - 0.023 * (i % 3), 0.012);
      for (let i = 0; i < 5; i++) {
        const h = 0.053 + random() * 0.19;
        face(i === variant ? coral : ocean, 0.04 + 0.04 * i, h / 2 - 0.117, 0.006, 0.028, h);
      }
      face(red, 0, 0.271, 0.008, 0.153, 0.056);
    });
    rod(amber, [-0.141, 0.035, 0.23], [0.256, 0.035, 0.147], 0.023, 6);
    rod(ink, [0.256, 0.035, 0.147], [0.298, 0.035, 0.137], 0.017, 6);
    orb(red, -0.141, 0.035, 0.23, 0.025, 0.023, 0.025, 7, 4);
  }

  function mug() {
    turn(
      0,
      0,
      0,
      [
        [0, 0.077, deep],
        [0.016, 0.096, ocean],
        [0.181, 0.103, sea],
        [0.189, 0.093, pearl, 0, 1],
        [0.176, 0.084, white, -1, 0],
        [0.153, 0.082, rust, 0, 1],
        [0.153, 0, 0x5c302d, 0, 1],
      ],
      14,
    );
    for (let i = 0; i < 7; i++) {
      const p = (a) => [0.086 + 0.077 * cos(a), 0.098 + 0.066 * sin(a), 0];
      rod(sea, p((i * PI) / 7 - half), p(((i + 1) * PI) / 7 - half), 0.019, 5);
    }
  }

  for (const { x, z, laptop: hasLaptop } of desks)
    at(x + 0.5, 0, z, () => {
      for (const s of sides) {
        shell(ink, s * 0.719, 0.055, 0, 0.361, 0.108, 0.757, 0.083, 0.026);
        shell(steel, s * 0.703, 0.334, 0, 0.276, 0.543, 0.623, 0.085, 0.035);
        shell(silver, s * 0.709, 0.365, 0.016, 0.212, 0.443, 0.65, 0.058, 0.021);
        face(deep, s * 0.709, 0.298, 0.345, 0.119, 0.204, steel);
        face(amber, s * 0.709, 0.364, 0.351, 0.091, 0.039);
      }
      shell(deep, 0, 0.437, -0.217, 1.563, 0.165, 0.175, 0.047);
      shell(navy, 0, 0.57, 0, 1.854, 0.153, 0.806, 0.118, 0.039, 3);
      shell(x === 8 ? ocean : copper, 0, 0.659, 0, 1.904, 0.107, 0.876, 0.128, 0.027, 3);
      shell(pearl, 0, 0.73, 0, 1.919, 0.109, 0.897, 0.124, 0.032, 4);
      face(ink, 0, 0.601, 0.407, 0.899, 0.057);
      for (let i = -1; i <= 1; i++) face(i ? sky : lamp, i * 0.262, 0.602, 0.413, 0.205, 0.019);
      at(0, 0.786, 0, () => {
        if (hasLaptop) {
          at(-0.421, 0, 0.062, () => laptop(x), 0, x === 11 ? 0.054 : -0.076);
          if (x === 5) {
            flat(0.427, 0.004, 0.06, () => {
              face(deep, 0, 0, 0, 0.735, 0.604, navy);
              gauge(-0.152, 0.062, 0.006, 0.15, 1.6);
              gauge(0.154, 0.062, 0.006, 0.13, 0.69);
              for (let i = -2; i <= 2; i++) disc(i < 0 ? red : mint, i * 0.12, -0.199, 0.006, 0.032, sea, 8);
            });
          } else {
            at(0.34, 0.001, 0.066, () => papers(x === 2 ? 1 : 4), 0, x === 2 ? -0.193 : 0.202);
            at(0.727, 0, -0.202, mug);
          }
        } else {
          at(-0.463, 0, 0.048, globe);
          flat(
            0.302,
            0.005,
            0.007,
            () => {
              face(navy, 0, 0, 0, 0.847, 0.702, deep);
              chart(-0.016, 0, 0.004, 0.331, 23);
            },
            -0.112,
          );
          for (const s of sides)
            rod(s > 0 ? gold : white, [0.812, 0.043, s * 0.255], [0.798, 0.045, s * 0.324], 0.042);
          rod(white, [0.81, 0.044, -0.264], [0.812, 0.044, 0.264], 0.053);
        }
      });
    });

  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.71 });
  for (const [key, { position, normal, color, index }] of sectors) {
    const g = new T.BufferGeometry();
    for (const [name, data] of Object.entries({ position, normal, color }))
      g.setAttribute(name, new T.Float32BufferAttribute(data, 3));
    g.setIndex(index);
    const mesh = new T.Mesh(g, material);
    mesh.name = "Flight dynamics • " + key;
    root.add(mesh);
  }
}
