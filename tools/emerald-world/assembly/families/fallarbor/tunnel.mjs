import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
import { sculpt } from "../../brush/brush.mjs";

const { sin, cos, min, max, abs, floor, exp, PI } = Math;
const tau = PI * 2;
const clamp = (t) => min(1, max(0, t));
const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const mix = (a, b, t) => a + (b - a) * t;
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const scale = (a, k) => a.map((v) => v * k);
const ink = [37, 31, 41],
  iron = [48, 57, 70],
  oak = [126, 84, 57],
  brass = [179, 135, 81];
const bone = [181, 148, 111];

// Follow only connected silt. Several non-solid strips behind the banks
// have no entrance, and the backing tile of the north door is hollow too.
export function tunnel(scene, { width, height, cells, index, exits, actors }) {
  const mouth = exits.find((e) => cells[index(e.x, e.z)].behavior === 96);
  const south = exits.filter((e) => e.z === height - 1);
  const start = mouth.z,
    end = height - 1;
  const events = [...actors, ...exits];
  const rows = Array.from({ length: height }, () => new Set());
  const queue = [[mouth.x, start]];
  for (const [x, z] of queue) {
    if (z < start || index(x, z) < 0 || cells[index(x, z)].collision || rows[z].has(x)) continue;
    rows[z].add(x);
    queue.push([x - 1, z], [x + 1, z], [x, z - 1], [x, z + 1]);
  }
  const sides = [-1, 1];
  const limits = rows.map((row) => [min(...row), max(...row)]);
  function margin(s, z) {
    const limit = (i) => s * limits[min(end, max(start, i))][s > 0 ? 1 : 0];
    // Ease across the stair steps without cutting into the walkable rows.
    const i = floor(z),
      t = z - i;
    let d = mix(limit(i), limit(i + 1), smooth(t));
    for (let j = -2; j <= 3; j++) d = max(d, limit(i + j) - 1.32 * smooth((abs(t - j) - 0.38) / 1.85));
    // Leave both interaction tiles clear, even on the inside of bends.
    for (const e of events) {
      d = max(d, e.x * s - 3 * max(0, abs(z - e.z - 0.5) - 0.94));
    }
    return d + 0.69 + 0.055 * sin(z * 1.2 + s) + 0.29 * smooth(start + 1 - z);
  }
  function edge(s, z) {
    return (
      s *
      (margin(s, z) * 0.4 +
        0.24 * (margin(s, z - 0.3) + margin(s, z + 0.3)) +
        0.06 * (margin(s, z - 0.6) + margin(s, z + 0.6)))
    );
  }

  // Separate solid casters from the ground and objects shaded at contact.
  const batches = [0, 1].map(() => ({ xyz: [], rgb: [], idx: [] }));
  let batch = batches[0],
    seed = 871;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lamps = [];
  function lit([x, y, z], color) {
    let k = 0;
    for (const [a, b, c] of lamps) {
      const r = (x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2;
      k += 0.47 * exp(-r * 0.92) + 0.41 * exp(-r * 0.22);
    }
    return color.map((v, i) => v * ([0.78, 0.76, 0.82][i] + [0.39, 0.31, 0.19][i] * k) + [5, 3, 1][i] * k);
  }
  function point(p, c, k = 1) {
    batch.rgb.push(...lit(p, c).map((v) => ((v * k) / 244) ** 2));
    return batch.xyz.push(...p) / 3 - 1;
  }
  function join(a, b, flip = false, closed = false) {
    if (!a) return;
    if (flip) [a, b] = [b, a];
    for (let i = 0; i < a.length - (closed ? 0 : 1); i++) {
      const j = (i + 1) % a.length;
      batch.idx.push(a[i], b[i], b[j], a[i], b[j], a[j]);
    }
  }

  // Transport the cross section along the grain and around the ammonite.
  function sweep(path, radii, color, n = 7, flat = 1, reference) {
    let prev, axis;
    for (let i = 0; i < path.length; i++) {
      const p = path[i],
        t = new Vector3(...path[min(i + 1, path.length - 1)])
          .sub(new Vector3(...path[max(0, i - 1)]))
          .normalize();
      axis ??= new Vector3(...(reference ?? (abs(t.z) < 0.9 ? [0, 0, 1] : [1, 0, 0])));
      const u = new Vector3().crossVectors(axis, t).normalize();
      axis.crossVectors(t, u).normalize();
      const ring = [];
      for (let j = 0; j < n; j++) {
        const a = (tau * (j + 0.5)) / n,
          r = radii[i];
        const q = new Vector3(...p).addScaledVector(u, r * cos(a)).addScaledVector(axis, r * flat * sin(a));
        ring.push(
          point(q.toArray(), typeof color === "function" ? color(i, j) : color, 0.89 + 0.11 * sin(a)),
        );
      }
      join(prev, ring, true, true);
      if (!prev || i === path.length - 1)
        for (let j = 2; j < n; j++) {
          if (!prev) batch.idx.push(ring[0], ring[j], ring[j - 1]);
          else batch.idx.push(ring[0], ring[j - 1], ring[j]);
        }
      prev = ring;
    }
  }
  const rod = (a, b, r, c, n = 7) => sweep([a, b], [r, r], c, n);
  function timber(a, b, r) {
    const tones = [0.82, 1, 0.97, 0.94, 1.05, 1, 0.91, 0.8];
    sweep(
      [a, blend(a, b, 0.05), blend(a, b, 0.74), blend(a, b, 0.96), b],
      [0.9 * r, r, r * 0.95, r, 0.89 * r],
      (i, j) => scale(oak, tones[j] * [0.74, 0.94, 1, 1.12, 0.87][i]),
      8,
    );
  }

  const supports = [];
  function support(s, z, light, portal = false) {
    const x = portal ? mouth.x + s * 0.99 : edge(s, z) - s * 0.075;
    const h = portal ? 2.02 : 1.46 + 0.09 * sin(z);
    const lamp = [x - s * (portal ? 0.21 : 0.24), h - 0.58, z + 0.23];
    if (light) lamps.push(lamp);
    supports.push({ x, z, s, h, light, lamp, portal });
  }
  for (const s of sides) support(s, start - 0.74, s === 1, true);
  for (const [offset, s] of [
    [4, -1],
    [11, -1],
    [15, 1],
    [19, -1],
  ]) {
    const z = start + offset;
    support(s, z, true);
    support(s, z + 1.48, false);
  }
  for (const s of sides) support(s, end - 0.1, s === 1);

  const shelfZ = start + 10.55;
  const workLight = [edge(1, shelfZ) + 0.47, 0.55, shelfZ];
  lamps.push(workLight);

  // One compacted face, a worn shoulder and the dark earth behind it.
  // Keep the east slope below the field sun (1 vertical to 1.62 across).
  const beds = [
    [0, -0.06, [92, 66, 56]],
    [0.14, 0.19, [116, 83, 67]],
    [0.46, 0.42, [137, 102, 79]],
    [1.28, 0.71, [145, 112, 88]],
    [1.59, 0.76, [135, 103, 83]],
    [1.96, 0.79, [102, 78, 68]],
    [2.54, 1.04, [105, 81, 72]],
    [3.33, 1.37, [87, 68, 63]],
    [4.6, 1.81, [63, 50, 51]],
    [6, 2.23, [46, 38, 44]],
    [8, 2.8, ink],
    [12, 3, ink],
  ];
  function bed(s, z, i) {
    const [d, h] = beds[i],
      t = smooth(d / 4.6);
    const x = mix(edge(s, z), (width - 1) * 0.5 + s * 1.7, t);
    const shoulder = 0.21 * sin(0.74 * z + s) + 0.13 * cos(0.47 * z - d);
    const rise = 0.09 * sin(0.85 * z + s + d * 0.7) + 0.06 * cos(0.46 * z - s);
    const ledge = smooth(d / 1.3) * (1 - smooth((d - 1.3) / 1.7));
    const lift = s < 0 ? 0.38 * ledge * (0.65 + 0.7 * cos(z * 1.1 - d)) : -0.13 * min(d * 2, 1);
    return [x + s * (d + shoulder * min(d, 1)), (s < 0 ? 1.53 : 1) * (h + rise * min(d, 1)) + lift, z];
  }
  function bank(s) {
    let prev;
    for (let k = 0; k <= (end - start + 13) * 4; k++) {
      const z = start - 3 + k / 4;
      const row = beds.map(([d, h, c], i) => {
        const fade = max(smooth((z - end - 0.6) / 6), smooth((start - z - 0.7) / 3));
        const hollow = smooth((d - 0.24) / 1.5) * (0.5 + 0.5 * cos(z * 1.04 + s + d * 0.62));
        return point(bed(s, z, i), blend(c, ink, fade), 1 - 0.25 * hollow + 0.055 * sin(z * 1.48 - d));
      });
      join(prev, row, s < 0);
      prev = row;
    }
  }
  sides.forEach(bank);

  // Continue the section across the heading behind the door.
  let previous;
  for (let j = -48; j <= 48; j++) {
    const x = mouth.x + j * 0.25;
    const row = [...beds, [20, 4, ink], [29, 4, ink], [39, 4, ink]].map(([d, h, c]) => {
      const w = sin(x * 0.84) + 0.4 * cos(x * 1.5);
      const y = h * 2.42 + min(1, h) * (0.26 * w + 0.13 * sin(x + d));
      const z = start - 1.08 - 0.56 * d + 0.15 * w;
      const recess = (1 - smooth((abs(x - mouth.x) - 0.53) / 0.4)) * (1 - smooth((y - 1.36) / 0.46));
      return point([x, y, z], blend(scale(c, 0.9 + 0.09 * w), [19, 20, 39], recess));
    });
    join(previous, row);
    previous = row;
  }
  // Beyond the double sill the silt continues into the dark.
  previous = null;
  for (const z of [end + 2, end + 6, end + 11, end + 15]) {
    const row = [-1, 3, 7, 11, 15].map((x) => point([x, -0.1, z], ink));
    join(previous, row);
    previous = row;
  }

  batch = batches[1];
  function sand(x, z) {
    const dist = min(x - edge(-1, z), edge(1, z) - x);
    const wear = smooth((dist + 0.08) / 0.72);
    const f = 0.99 + 0.024 * sin(2 * x + z * 1.4) + 0.016 * cos(4 * z - 3 * x);
    const fade = max(smooth((start + 0.71 - z) / 1.62), smooth((z - end) / 3.8));
    let contact = 1;
    for (const p of supports) {
      if (abs(p.z - z) < 1.5) contact *= 1 - 0.57 * exp(-5 * ((x - p.x) ** 2 + (z - p.z) ** 2));
    }
    return scale(blend(blend([113, 82, 64], [202, 161, 116], wear), ink, fade), f * contact);
  }
  previous = null;
  for (let j = -5; j <= (end - start + 5) * 4; j++) {
    const z = start + j / 4,
      row = [];
    for (let i = 0; i <= 20; i++) {
      const x = mix(edge(-1, z) - 0.36, edge(1, z) + 0.36, i / 20);
      row.push(point([x, 0, z], sand(x, z), 0.99 + 0.02 * rand()));
    }
    join(previous, row);
    previous = row;
  }
  function stone(x, y, z, r, h, c, depth = 0.77, n = 7) {
    const a = rand() * tau;
    const angles = Array.from({ length: n }, (_, j) => a + (tau * (j + 0.3 * rand())) / n);
    let prev;
    for (const [k, v, b] of [
      [1, 0, 0.63],
      [0.81, 0.7, 0.95],
      [0.51, 1, 1.15],
    ]) {
      const ring = angles.map((t) => {
        const u = k * r * (0.86 + 0.25 * rand());
        return point([x + u * cos(t) + v * r * 0.13, y + h * v, z + u * sin(t) * depth], c, b);
      });
      join(prev, ring, false, true);
      prev = ring;
    }
    for (let j = 2; j < n; j++) batch.idx.push(prev[0], prev[j], prev[j - 1]);
  }
  batch = batches[0];

  function lantern([x, y, z]) {
    const arc = [];
    for (let j = 0; j <= 10; j++)
      arc.push([x + 0.097 * cos((j * PI) / 10), y + 0.235 + 0.12 * sin((j * PI) / 10), z]);
    sweep(
      arc,
      arc.map(() => 0.014),
      brass,
      5,
    );
    const lathe = (profile, c) =>
      sweep(
        profile.map(([v]) => [x, y + v, z]),
        profile.map((a) => a[1]),
        c,
        10,
      );
    lathe(
      [
        [-0.23, 0.11],
        [-0.2, 0.176],
        [-0.15, 0.168],
        [-0.13, 0.12],
      ],
      iron,
    );
    lathe(
      [
        [-0.145, 0.109],
        [-0.07, 0.138],
        [0.087, 0.132],
        [0.15, 0.102],
      ],
      [218, 178, 106],
    );
    lathe(
      [
        [0.123, 0.164],
        [0.15, 0.184],
        [0.216, 0.086],
        [0.248, 0.071],
      ],
      iron,
    );
    for (const v of [-0.164, 0.125])
      lathe(
        [
          [v, 0.176],
          [v + 0.018, 0.176],
        ],
        brass,
      );
    for (const s of sides) {
      sweep(
        [
          [-0.16, 0.11],
          [-0.05, 0.15],
          [0.14, 0.12],
        ].map(([a, b]) => [x + s * b, y + a, z + 0.065]),
        [0.017, 0.014, 0.017],
        iron,
        5,
      );
    }
    const cage = [-0.145, 0, 0.14].map((a) => [x, y + a, z + 0.15 - 1.4 * a * a]);
    sweep(cage, [0.009, 0.011, 0.009], iron, 5);
  }

  for (const { x, z, s, h, light, lamp, portal } of supports) {
    // Give the sunward shoring the floor's contact shading so the cross
    // beams don't project a moving bar across the player.
    batch = batches[s > 0 && !portal ? 1 : 0];
    timber([x + s * 0.06, 0.01, z], [x, h, z], 0.165);
    if (!portal) {
      timber([x, 1, z], [x + s * 0.75, h - 0.06, z], 0.108);
      timber([x - s * 0.24, h, z], [x + s * 1.1, h + 0.055, z], 0.146);
      if (light) {
        const next = supports.find((p) => p.z === z + 1.48);
        if (next)
          for (const v of [0.28, 0.64, 1.03, h - 0.12]) {
            timber([x + s * 0.16, v, z - 0.1], [next.x + s * 0.16, v + 0.042, next.z + 0.13], 0.144);
          }
      }
    }
    for (const v of [0.16, h - 0.23]) {
      const a = x + s * 0.06 * (1 - v / h);
      rod([a, v - 0.054, z], [a, v + 0.055, z], 0.178, iron, 8);
      rod([a, v, z + 0.15], [a, v, z + 0.185], 0.034, brass, 6);
    }
    if (light) {
      rod([x, h - 0.16, z], [lamp[0], h - 0.16, lamp[2]], 0.031, iron);
      rod([lamp[0], h - 0.16, lamp[2]], [lamp[0], h - 0.26, lamp[2]], 0.02, iron);
      lantern(lamp);
    }
  }
  batch = batches[1];
  const [lx, ly, lz] = workLight;
  stone(lx, ly - 0.54, lz, 0.31, 0.32, [125, 91, 69]);
  lantern(workLight);
  batch = batches[0];
  const X = mouth.x,
    Z = start - 0.74;
  timber([X - 1.22, 2.03, Z], [X + 1.22, 2.03, Z], 0.205);
  for (const s of sides) timber([X + s * 0.9, 1.24, Z], [X + s * 0.39, 1.89, Z], 0.116);
  for (const [x, z, w, dir] of [
    [X, start, 0.68, -1],
    [south.reduce((v, e) => v + e.x, 0) / south.length, end, 1.12, 1],
  ]) {
    for (const s of sides) {
      const a = x + s * (w - 0.02);
      sweep(
        [-0.44, 0.7, 1.6].map((d) => [a, 0.014, z + d * dir]),
        [0.072, 0.07, 0.06],
        (i) => [oak, [83, 47, 42], ink][i],
        7,
      );
    }
    for (let i = 0; i < 9; i++) {
      const v = z + dir * (i * 0.227 - 0.34),
        c = blend(scale(oak, 0.85 + 0.23 * rand()), ink, smooth(i / 8));
      sweep(
        [
          [x - w + rand() * 0.08, 0.008, v],
          [x + w - rand() * 0.08, 0.008, v],
        ],
        [0.118, 0.118],
        c,
        8,
        0.33,
        [0, 1, 0],
      );
    }
  }

  // Follow the actual cut between the toe and shoulder. Sink the outer
  // chamber back under the loam instead of mounting it on a raised rim.
  function exposure(s, z, r, fan = false) {
    const at = (a, b, depth) => {
      const row = z - b * r * (fan ? 1 : 1.32);
      // Use the same diagonal as join so a shallow rim cannot flicker
      // through a curved section between sampled rows.
      const lo = floor(row * 4) / 4,
        t = (row - lo) * 4,
        u = 0.51 + s * a * r;
      const v = s < 0 ? 1 - t : t;
      const near = s < 0 ? lo + 0.25 : lo,
        far = s < 0 ? lo : lo + 0.25;
      const origin = bed(s, near, 2);
      const p = blend(origin, bed(s, far, 3), min(u, v));
      const corner = u > v ? bed(s, near, 3) : bed(s, far, 2);
      for (let i = 0; i < 3; i++) p[i] += abs(u - v) * (corner[i] - origin[i]);
      p[1] += depth * r;
      return p;
    };
    if (fan) {
      // A single valve with a buried hinge and a scalloped outer edge.
      let prev;
      for (const t of [0.06, 0.32, 0.68, 0.93, 1]) {
        const arc = [];
        for (let i = -9; i <= 9; i++) {
          const a = i * 0.112,
            rib = i % 2 === 0 ? 1 : 0;
          const length = t * (1.29 - 0.17 * a * a + 0.042 * rib);
          const relief = (0.14 + 0.04 * rib) * sin(t * PI) - 0.065 - 0.22 * a * a * a * a;
          arc.push(point(at(length * sin(a), length * cos(a) - 0.62, relief), bone, 0.94 + 0.06 * rib));
        }
        join(prev, arc, true);
        prev = arc;
      }
      return;
    }
    const line = [],
      radii = [];
    for (let i = 0; i <= 92; i++) {
      const a = i * 0.153,
        d = 0.074 * exp(0.18 * a);
      line.push(at(d * cos(a), d * sin(a), -0.012 - 0.35 * smooth((i - 79) / 13)));
      radii.push(r * d * (0.37 + 0.021 * cos(i * 1.5)));
    }
    sweep(line, radii, bone, 8, 0.53, [0, 1, 0]);
  }
  exposure(1, start + 10.9, 0.46);
  exposure(-1, end - 6.7, 0.39, true);

  // A battered pail of sorted chips and a mattock resting blade down.
  function tools(s, z) {
    batch = batches[s > 0 ? 1 : 0];
    const x = edge(s, z) - s * (s < 0 ? 0.14 : 0.19);
    const p = (a, y, d) => [x + s * a, y, z + d];
    const bucket = [
      [-0.02, 0.15],
      [0.31, 0.204],
      [0.35, 0.218],
      [0.37, 0.194],
      [0.27, 0.176],
    ];
    sweep(
      bucket.map(([y]) => p(0, y, 0)),
      bucket.map((a) => a[1]),
      (i, j) => (i === 2 ? brass : i > 2 ? ink : scale([59, 117, 122], 0.8 + 0.28 * sin(j))),
      12,
    );
    const arch = Array.from({ length: 12 }, (_, i) =>
      p(0.205 * cos((i * PI) / 11), 0.32 + 0.228 * sin((i * PI) / 11), 0),
    );
    sweep(
      arch,
      arch.map(() => 0.012),
      iron,
      5,
    );
    for (let i = 0; i < 9; i++)
      stone(
        x + rand() * 0.19 - 0.1,
        0.28,
        z + rand() * 0.17 - 0.08,
        0.085,
        0.064 + rand() * 0.05,
        i % 3 ? bone : [144, 86, 58],
      );
    const a = p(-0.045, 0.15, 0.51),
      b = p(0.125, 1.18, 0.3);
    if (s < 0) {
      rod(a, b, 0.042, [207, 132, 63]);
      sweep([p(-0.065, 0.014, 0.56), a, p(0.002, 0.32, 0.47)], [0.054, 0.155, 0.14], [88, 115, 138], 9, 0.28);
      for (const d of sides) rod(b, p(0.28 + d * 0.115, 1.34, 0.27), 0.024, iron);
      rod(p(0.14, 1.34, 0.27), p(0.42, 1.34, 0.27), 0.044, oak);
      return;
    }
    rod(a, b, 0.047, [207, 132, 63], 9);
    rod(blend(a, b, 0.75), b, 0.056, [93, 55, 43]);
    sweep(
      [p(-0.32, 0.01, 0.57), p(-0.2, 0.126, 0.55), a, p(0.12, 0.136, 0.49), p(0.29, 0.045, 0.45)],
      [0.009, 0.052, 0.084, 0.06, 0.015],
      [106, 129, 145],
      7,
    );
    rod(blend(a, b, 0.02), blend(a, b, 0.13), 0.068, iron);
  }
  tools(1, start + 3.75);
  tools(-1, start + 13.01);
  tools(1, end - 2.12);
  for (const [material, { xyz, rgb, idx }] of batches.entries()) {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(xyz, 3));
    g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
    g.setIndex(idx);
    sculpt(scene, g, 0xffffff, 0, 0, 0, material);
  }
}
