// Sky Pillar • the wind dial
export const name = "Sky Pillar Top";
export const indoor = true; // self-contained deck and sky, no meadow underneath
export const actors = { 1: 0, 2: 0 }; // live sleeping and challenge poses, no town doubles

export default function summit({ T, root, map, random }) {
  const { width, height, firstVisit, tile, solid } = map;
  const { sin, cos, PI, floor, round, abs, min, max, hypot, exp } = Math;
  const { lerp, smoothstep } = T.MathUtils;
  const tau = 2 * PI,
    sides = [-1, 1];
  const vary = (a) => (2 * random() - 1) * a;
  const pick = (list) => list[floor(random() * list.length)];
  const clamp = (t) => max(0, min(1, t));
  const [door] = map.warps;
  const sleep = map.events.find((e) => e.id === 1);
  const watch = map.events.find((e) => e.id === 2);
  const cx = sleep.x,
    cz = (sleep.z + watch.z) / 2;
  const ink = 0x14223c,
    lapis = 0x233668,
    dusk = 0x414774,
    violet = 0x73678a;
  const deep = 0x113e51,
    teal = 0x166267,
    jade = 0x218678,
    sea = 0x45af94;
  const foam = 0x92dec1,
    ice = 0xc4f4d8,
    ivory = 0xffedb6,
    honey = 0xffcd63;
  const gold = 0xe69c38,
    brass = 0xac632c,
    copper = 0x763f39,
    wine = 0x792743;
  const red = 0xd43443,
    coral = 0xff6942,
    sand = 0xcba572,
    clay = 0x996750;
  const fir = 0x155550,
    leaf = 0x579440,
    lime = 0xb9d855;
  const colors = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, f) => paint(a).clone().lerp(paint(b), clamp(f));
  const tint = (c, k) => paint(c).clone().multiplyScalar(k);

  // Share vertices along each moulding. Keep broad sky pieces together so
  // their bounds still include the visible bank below the field culling plane.
  const batches = new Map();
  let mesh;
  function at(x, z, ground = false) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), ground].join();
    if (!batches.has(key)) batches.set(key, { ground, pos: [], rgb: [], ix: [] });
    mesh = batches.get(key);
  }
  function vertex(x, y, z, c, l = 1) {
    const p = paint(c);
    mesh.rgb.push(p.r * l, p.g * l, p.b * l);
    return mesh.pos.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => mesh.ix.push(a, b, c);
  const quad = (a, b, c, d) => mesh.ix.push(a, b, c, a, c, d);
  function stitch(a, b, loop = true) {
    for (let i = 0; i < a.length - (loop ? 0 : 1); i++) {
      const j = (i + 1) % a.length;
      quad(a[i], b[i], b[j], a[j]);
    }
  }
  function cap(ring) {
    for (let i = 2; i < ring.length; i++) tri(ring[0], ring[i], ring[i - 1]);
  }
  const circle = (n, f) => Array.from({ length: n }, (_, i) => f((i * tau) / n, i));
  // Counterclockwise in plan (east to south). A broad bevel at the rim
  // picks up the warm field key, the undersides carry the blue bounce.
  function turn(x, z, profile, n = 8, angle = PI / 8) {
    let last;
    for (const [y, r, c] of profile) {
      const row = circle(n, (a) => vertex(x + r * cos(a + angle), y, z + r * sin(a + angle), c));
      if (last) stitch(last, row);
      last = row;
    }
    cap(last);
  }
  function plinth(x, z, w, d, cut, profile) {
    let last;
    const u = w / 2,
      v = d / 2,
      b = min(cut, u * 0.85, v * 0.85);
    const outline = [
      [-u + b, -v],
      [u - b, -v],
      [u, -v + b],
      [u, v - b],
      [u - b, v],
      [-u + b, v],
      [-u, v - b],
      [-u, -v + b],
    ];
    for (const [y, inset, c] of profile) {
      const row = outline.map(([dx, dz]) => vertex(x + dx * (1 - inset / u), y, z + dz * (1 - inset / v), c));
      if (last) stitch(last, row);
      last = row;
    }
    cap(last);
  }
  // Crystal cut in the X/Y plane, with a raised central ridge.
  function jewel(x, y, z, w, h, d, a, b, c) {
    const rim = [
      [0, h],
      [w, 0],
      [0, -h],
      [-w, 0],
    ].map(([u, v]) => vertex(x + u, y + v, z, b));
    const top = vertex(x, y + h * 0.16, z + d, a),
      back = vertex(x, y, z - d, c);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      tri(top, rim[j], rim[i]);
      tri(back, rim[i], rim[j]);
    }
  }

  // The 0x2c1 rows represent open sky beyond the inaccessible north rim.
  // The two decks are separated by a solid gallery except at its stair and door.
  const rimZ = door.z + 4;
  const north = watch.z - 3;
  const moving = (x, z) => tile(x, z) === 0x236 || tile(x, z) === 0x237;
  const stone = (x, z) => x >= 0 && x < width && z >= north && z < rimZ && !moving(x, z);
  const stair = Array.from({ length: width }, (_, x) => x).find((x) => tile(x, door.z) === 0x29d);
  const sx = stair + 0.5;
  const shadows = [];
  for (let z = north; z < rimZ; z++)
    for (let x = 0; x < width; x++) {
      if (solid(x, z) && (z < door.z - 1 || z > door.z)) shadows.push([x, z]);
    }
  function light(x, z) {
    let d2 = 1.5;
    for (const [u, v] of shadows) {
      if (abs(u - x) > 1.55 || abs(v - z) > 1.4) continue;
      d2 = min(d2, (x - u + 0.12) ** 2 + 0.95 * (z - v + 0.05) ** 2);
    }
    const wall = abs(z - door.z + 0.5) - 1;
    const shade = abs(x - sx) > 1 ? exp(-max(0, wall) * 2.9) : 0;
    return (
      (0.97 - 0.58 * exp(-d2 * 2.65) - 0.24 * shade) *
      (1 + 0.065 * sin(2 * x + z) * cos(4 * z - x) + 0.07 * cos(z * 1.3 - x * 0.65))
    );
  }

  // Clip convex paving pieces to half-planes. On the return climb even a
  // sliver of inlay must end at the edge of an IceGym cell.
  function clip(poly, dx, dz, k) {
    const out = [];
    let p = poly.at(-1);
    if (!p) return out;
    let a = dx * p[0] + dz * p[1] - k;
    for (const q of poly) {
      const b = dx * q[0] + dz * q[1] - k;
      if (a < 0 !== b < 0) {
        const t = a / (a - b);
        out.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t)]);
      }
      if (b < 0) out.push(q);
      p = q;
      a = b;
    }
    return out;
  }
  function face(poly, y, c, lit) {
    if (poly.length < 3) return;
    // The pack rounds coordinates to 1/768 tile. Clipping near a corner
    // can leave a triangle narrower than that, so test after rounding.
    const row = poly.map(([x, z]) => [round(x * 768), round(z * 768)]);
    const ids = [];
    const point = (j) =>
      (ids[j] ??= vertex(row[j][0] / 768, y, row[j][1] / 768, c, lit ? light(...poly[j]) : 1));
    const [x, z] = row[0];
    for (let i = 2; i < row.length; i++) {
      const [u, v] = row[i - 1],
        [p, q] = row[i];
      const area = (u - x) * (q - z) - (v - z) * (p - x);
      if (area > 0) tri(point(0), point(i), point(i - 1));
      if (area < 0) tri(point(0), point(i - 1), point(i));
    }
  }
  function inlay(poly, y, c, lit = true) {
    let lo = width,
      hi = -1,
      near = height,
      far = -1;
    for (const [x, z] of poly) {
      lo = min(lo, round(x + 0.00001));
      hi = max(hi, round(x - 0.00001));
      near = min(near, round(z + 0.00001));
      far = max(far, round(z - 0.00001));
    }
    let trim = false;
    for (let z = near; z <= far; z++) for (let x = lo; x <= hi; x++) if (!stone(x, z)) trim = true;
    if (!trim) return face(poly, y, c, lit);
    for (let z = near; z <= far; z++)
      for (let x = lo; x <= hi; x++)
        if (stone(x, z)) {
          const slice = clip(clip(poly, -1, 0, 0.5 - x), 1, 0, x + 0.5);
          face(clip(clip(slice, 0, -1, 0.5 - z), 0, 1, z + 0.5), y, c, lit);
        }
  }
  const rect = (x, z, w, d) => [
    [x - w / 2, z - d / 2],
    [x + w / 2, z - d / 2],
    [x + w / 2, z + d / 2],
    [x - w / 2, z + d / 2],
  ];
  function dial(x, z, r, a) {
    return [x + r * sin(a), z - r * cos(a)];
  }
  function ring(x, z, inner, outer, h, c, n = 64, a = 0, b = tau) {
    for (let j = 0; j < n; j++) {
      const l = lerp(a, b, j / n),
        r = lerp(a, b, (j + 1) / n);
      const polygon = [dial(x, z, outer, l), dial(x, z, outer, r), dial(x, z, inner, r)];
      if (inner) polygon.push(dial(x, z, inner, l));
      inlay(polygon, h, typeof c === "function" ? c(j) : c);
    }
  }
  function spear(x, z, a, r0, r1, r2, w, h, c, lit = true) {
    const u = sin(a),
      v = -cos(a);
    inlay(
      [
        [x + r0 * u, z + r0 * v],
        [x + r1 * u - w * v, z + r1 * v + w * u],
        [x + r2 * u, z + r2 * v],
        [x + r1 * u + w * v, z + r1 * v - w * u],
      ],
      h,
      c,
      lit,
    );
  }

  // Cool the stone around damaged cells. The masonry runs continuously
  // underneath both types, including mortar and bevels, exactly at zero.
  function weathering(x, z) {
    let wash = 0;
    for (let u = floor(x); u <= x + 1; u++)
      for (let v = floor(z); v <= z + 1; v++) {
        if (u < 0 || u >= width || v < north || v >= rimZ) continue;
        const id = tile(u, v);
        const amount = id === 0x237 ? 0.84 : id === 0x236 ? 0.46 : 0;
        wash += amount * (1 - abs(u - x)) * (1 - abs(v - z));
      }
    return wash;
  }
  // Wind-polished limestone. Cut neighbouring pieces from a common set of
  // staggered sites so the worn rims agree even across a five-tile batch.
  const sites = [];
  for (let j = 0; j < 16; j++)
    for (let x = -0.5 + random() * 1.25; x < width + 0.3; x += 1.06 + random() * 0.96)
      sites.push([x, 2.85 + j * 0.946 + vary(0.29)]);
  for (const [x, z] of sites) {
    let slab = rect((width - 1) / 2, (north + rimZ - 1) / 2, width, rimZ - north);
    for (const [u, v] of sites) {
      const dx = u - x,
        dz = (v - z) * 1.76;
      if ((!dx && !dz) || abs(dx) > 3.7 || abs(dz) > 4.8) continue;
      slab = clip(slab, dx, dz, (dx * (u + x) + dz * (v + z)) * 0.5);
    }
    if (slab.length < 3) continue;
    at(x, z, true);
    const spot = exp(-((x - cx) ** 2) * 0.048) * (0.5 + 0.5 * cos(0.86 * x + 0.34 * z));
    const limestone = tint(
      mix(
        firstVisit ? 0xbca99a : 0x9b9295,
        0xf8d591,
        0.18 + 0.3 * spot + 0.22 * sin(x * 0.97 - z * 0.63) + random() * 0.24,
      ),
      0.9 + vary(0.08),
    );
    const center = slab.reduce(([a, b], [u, v]) => [a + u / slab.length, b + v / slab.length], [0, 0]);
    const c = mix(limestone, 0x49466a, weathering(...center));
    const pinch = (f) => slab.map(([u, v]) => [lerp(u, center[0], f), lerp(v, center[1], f)]);
    const lip = pinch(0.023),
      facelet = pinch(0.078 + random() * 0.035);
    for (let j = 0; j < slab.length; j++) {
      const k = (j + 1) % slab.length;
      const shade = lip[k][1] > lip[j][1] ? 1.19 : 0.79;
      face([slab[j], slab[k], lip[k], lip[j]], 0, 0x766573, true);
      face([lip[j], lip[k], facelet[k], facelet[j]], 0, tint(c, shade), true);
      face([center, facelet[j], facelet[k]], 0, tint(c, 1 + vary(0.026)), true);
    }
    for (let j = 0; j < 5; j++) {
      const u = x + vary(0.48),
        v = z + vary(0.29),
        r = 0.022 + random() ** 2 * 0.12;
      if (hypot(u - cx, v - cz) < 3.45) continue;
      inlay(
        [
          [u - r, v],
          [u + 0.25 * r, v - 0.32 * r],
          [u + r, v],
          [u - 0.2 * r, v + 0.26 * r],
        ],
        0.003,
        tint(c, random() < 0.6 ? 0.72 : 1.25),
      );
    }
  }

  // An eight-point wind rose around the two live encounter positions. The
  // jade band carries pairs of gilded traces and round lacquer seals. Let
  // the field actor cast onto the enamel just as it does on the bare stone.
  at(cx, cz, true);
  function band(i, o, y, c) {
    ring(cx, cz, i, o, y, c, 96);
  }
  const goldEdge = (j) => mix(gold, ivory, 0.48 + 0.37 * cos((tau * j) / 96 + 0.55));
  band(0, 3.36, 0.004, ink);
  band(3.24, 3.32, 0.007, goldEdge);
  band(2.83, 3.2, 0.007, (j) => [lapis, dusk, dusk, lapis][j % 4]);
  band(2.77, 2.84, 0.009, honey);
  band(2.05, 2.73, 0.007, (j) => mix(teal, sea, 0.33 + 0.2 * sin((tau * j) / 16)));
  band(1.94, 2, 0.007, goldEdge);
  band(1.53, 1.91, 0.007, lapis);
  band(1.44, 1.52, 0.007, goldEdge);
  band(0, 1.4, 0.007, (j) => mix(0x73c5b2, 0xb5ecd2, 0.36 + 0.23 * cos((j * PI) / 6)));
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32;
    const long = i % 4 === 0,
      mid = i % 2 === 0;
    spear(cx, cz, a, 2.87, 3.04, 3.19, mid ? 0.14 : 0.076, 0.011, mid ? gold : foam);
    spear(cx, cz, a, 1.59, 1.71, 1.865, 0.095, 0.011, mid ? foam : sea);
    if (!mid) continue;
    const r = long ? 4.05 : 3.64;
    spear(cx, cz, a, 3.2, 3.38, r, long ? 0.23 : 0.157, 0.01, deep);
    spear(cx, cz, a, 3.27, 3.38, r - 0.084, long ? 0.15 : 0.081, 0.013, honey);
    spear(cx, cz, a, 0.15, 0.84, 1.38, long ? 0.212 : 0.093, 0.01, long ? ice : sea);
    if (!long) continue;
    const [x, z] = dial(cx, cz, 2.39, a);
    for (const offset of [-0.097, 0.097])
      ring(cx, cz, 2.35 + offset, 2.43 + offset, 0.011, honey, 12, a + 0.157, a + PI / 4 - 0.157);
    ring(x, z, 0, 0.425, 0.012, ink, 24);
    ring(x, z, 0.28, 0.388, 0.015, goldEdge, 24);
    ring(x, z, 0, 0.26, 0.015, i % 8 ? teal : wine, 24);
    spear(x, z, a, -0.22, 0, 0.22, 0.145, 0.018, i % 8 ? foam : coral);
    spear(x, z, a, -0.105, 0, 0.105, 0.073, 0.021, ivory);
    const [u, v] = dial(cx, cz, 2.39, a + PI / 8);
    spear(u, v, a + PI / 8, -0.28, 0, 0.28, 0.195, 0.014, ink);
    spear(u, v, a + PI / 8, -0.216, 0, 0.216, 0.143, 0.017, honey);
  }
  ring(cx, cz, 0, 0.61, 0.012, teal, 40);
  ring(cx, cz, 0.44, 0.56, 0.015, ivory, 40);
  for (let i = 0; i < 4; i++) {
    spear(cx, cz, (i * PI) / 2, 0, 0.24, 1.24, 0.171, 0.018, deep);
    spear(cx, cz, (i * PI) / 2, 0.06, 0.245, 1.02, 0.108, 0.021, honey);
  }
  ring(cx, cz, 0, 0.18, 0.024, ivory, 16);

  // A procession of inlaid lozenges turns from the 5F threshold to the
  // double stair. Its darker stone nosings give depth without lifting feet.
  function mark(x, z, a, r) {
    spear(x, z, a, -r, 0, r, r * 0.59, 0.008, teal);
    spear(x, z, a, -r * 0.75, 0, r * 0.75, r * 0.38, 0.012, honey);
    spear(x, z, a, -r * 0.42, 0, r * 0.42, r * 0.2, 0.016, brass);
  }
  at(sx, door.z, true);
  const entryZ = door.z + 1;
  for (const z of [entryZ - 0.31, entryZ + 0.31]) {
    inlay(rect((door.x + sx) / 2, z, door.x - sx + 0.11, 0.064), 0.006, brass);
    inlay(rect((door.x + sx) / 2, z, door.x - sx + 0.11, 0.029), 0.009, honey);
  }
  for (let i = 0; i <= 6; i++)
    mark(lerp(sx, door.x, i / 6), entryZ, PI / 2, i === 0 || i === 6 ? 0.345 : 0.22);
  for (let i = 0; i < 8; i++) {
    const z = entryZ - 0.625 - i * 0.25;
    inlay(rect(sx, z, 2, 0.25), 0.005, ink);
    inlay(rect(sx, z - 0.022, 2, 0.195), 0.008, mix(0x746477, 0xd6b584, i * 0.085));
    inlay(rect(sx, z + 0.058, 2, 0.037), 0.011, ivory);
    for (const s of sides) inlay(rect(sx + s * 0.827, z - 0.018, 0.073, 0.201), 0.014, gold);
  }
  inlay(rect(sx, door.z - 2, 2, 0.119), 0.006, teal);
  inlay(rect(sx, door.z - 2, 2, 0.044), 0.009, honey);
  for (const [x, z, a] of [
    [sx, 11.52, 0],
    [12.18, 11.13, 1.14],
    [12.98, 11, 1.56],
    [13.78, 10.91, 0.71],
  ])
    mark(x, z, a, 0.25);
  at(door.x, door.z, true);
  inlay(rect(door.x, door.z, 1, 1), 0.005, ink);
  for (let i = 0; i < 4; i++) {
    const z = door.z + 0.394 - i * 0.2;
    inlay(rect(door.x, z, 1, 0.138), 0.008, mix(0xc29059, lapis, i / 3));
    inlay(rect(door.x, z + 0.048, 1, 0.033), 0.011, mix(honey, deep, i / 3));
  }

  // Curved section through a cast bronze arch. Profile points run
  // from the outer back edge across the face to the inner back edge.
  function arch(x, y, z, profile, start, end, count) {
    let prev;
    for (let i = 0; i <= count; i++) {
      const a = lerp(start, end, i / count);
      const row = profile.map(([r, d, c]) => vertex(x + r * sin(a), y + r * cos(a), z + d, c));
      if (prev) stitch(row, prev);
      prev = row;
    }
  }
  // A folded ribbon of repousse work. Each station gives the crest
  // and the lower edge of the scroll in the plane of the facade.
  function vane(x, y, z, s, scale, stations, tones) {
    let prev;
    for (const [u, v, h] of stations) {
      const row = tones.map(([t, d, c]) =>
        vertex(x + s * u * scale, y + (v + h * t) * scale, z + d * scale, c),
      );
      if (prev) {
        if (s > 0) stitch(prev, row);
        else stitch(row, prev);
      }
      prev = row;
    }
  }
  const wing = [
    [0, -0.03, 0.17],
    [0.36, 0.02, 0.28],
    [0.65, 0.14, 0.25],
    [0.9, 0.33, 0.18],
    [1.12, 0.64, 0.024],
  ];
  const enamel = [
    [0, -0.07, ink],
    [0, 0.065, deep],
    [0.24, 0.12, jade],
    [0.67, 0.13, sea],
    [0.72, 0.134, brass],
    [1, 0.1, honey],
    [1, -0.065, gold],
  ];
  const gilding = [
    [0, -0.07, copper],
    [0, 0.062, brass],
    [0.32, 0.096, gold],
    [0.79, 0.091, honey],
    [1, 0.063, ivory],
    [1, -0.062, gold],
  ];

  function lantern(x, y, z, k) {
    const rows = [
      [0, 0.29, ink],
      [0.11, 0.29, copper],
      [0.16, 0.33, gold],
      [0.22, 0.29, honey],
      [0.26, 0.18, brass],
      [0.34, 0.22, coral],
      [0.57, 0.24, tint(0xffac2a, 1.85)],
      [0.64, 0.22, tint(ivory, 1.95)],
      [0.65, 0.3, brass],
      [0.7, 0.34, gold],
      [0.75, 0.31, teal],
      [0.89, 0.127, jade],
      [0.91, 0.12, honey],
      [1.09, 0.018, gold],
    ];
    turn(
      x,
      z,
      rows.map(([a, r, c]) => [y + a * k, r * k, c]),
      8,
    );
    for (let j = 0; j < 4; j++) {
      const a = PI / 4 + (j * PI) / 2;
      turn(
        x + 0.21 * cos(a) * k,
        z + 0.21 * sin(a) * k,
        [
          [y + 0.26 * k, 0.026 * k, copper],
          [y + 0.66 * k, 0.024 * k, brass],
        ],
        4,
      );
    }
  }

  // Two long walls of the gallery. The back lip is deliberately low
  // behind the player on the upper terrace; the recess faces south.
  const wallZ = door.z - 0.5;
  function gallery(l, r) {
    for (let u = l; u <= r; u += 2) {
      const w = min(2, r + 1 - u),
        x = u + (w - 1) / 2;
      at(x, wallZ);
      plinth(x, wallZ, w, 1.94, 0.155, [
        [-0.05, 0.014, ink],
        [0.095, 0.012, deep],
        [0.16, 0.049, teal],
        [0.19, 0.096, dusk],
        [0.56, 0.11, lapis],
        [0.62, 0.053, jade],
        [0.69, 0.027, sea],
        [0.75, 0.078, foam],
      ]);
      plinth(x, wallZ, w - 0.027, 1.977, 0.14, [
        [0.73, 0.06, brass],
        [0.782, 0, gold],
        [0.814, 0.017, honey],
        [0.838, 0.04, teal],
        [0.9, 0.075, sea],
        [0.935, 0.122, 0x79b698],
      ]);
      // A recessed lapis frieze, set into the top under the gold ridge.
      plinth(x, wallZ, w - 0.32, 1.17, 0.134, [
        [0.931, 0, deep],
        [0.949, 0.029, teal],
        [0.96, 0.076, lapis],
      ]);
      at(x, wallZ, true);
      for (const s of sides) {
        spear(
          x,
          wallZ,
          (s * PI) / 2,
          0.037,
          0.32,
          w * 0.5 - 0.083,
          w > 0.9 ? 0.175 : 0.083,
          0.967,
          jade,
          false,
        );
      }
      spear(x, wallZ, 0, -0.507, 0, 0.507, 0.27, 0.969, gold, false);
      spear(x, wallZ, 0, -0.376, 0, 0.376, 0.18, 0.972, deep, false);
      spear(x, wallZ, 0, -0.226, 0, 0.226, 0.092, 0.975, foam, false);
      at(x, wallZ);
      for (const s of sides) {
        jewel(x + s * w * 0.264, 0.387, wallZ + 0.866, 0.162, 0.174, 0.065, honey, gold, copper);
        jewel(x + s * w * 0.264, 0.388, wallZ + 0.901, 0.085, 0.106, 0.05, foam, teal, ink);
      }
    }
  }
  gallery(0, stair - 2);
  gallery(stair + 3, door.x - 2);
  gallery(door.x + 2, width - 1);
  for (const side of sides) {
    const x = sx + side * 1.5;
    at(x, wallZ);
    plinth(x, wallZ, 0.98, 1.985, 0.096, [
      [-0.04, 0, ink],
      [0.18, 0.02, dusk],
      [0.6, 0.07, teal],
      [0.68, 0.036, sea],
      [0.77, 0.031, foam],
    ]);
    for (const s of sides) {
      const u = x + s * 0.314;
      plinth(u, wallZ, 0.252, 1.94, 0.054, [
        [0.71, 0, brass],
        [0.809, 0, gold],
        [0.866, 0.044, honey],
      ]);
    }
    for (const s of sides) {
      const v = wallZ + s * 0.724;
      turn(x, v, [
        [0.7, 0.258, deep],
        [0.87, 0.275, jade],
        [0.95, 0.232, teal],
        [0.97, 0.21, honey],
      ]);
      if (s === 1) lantern(x, 0.954, v, 0.66);
      else jewel(x, 1.108, v, 0.18, 0.243, 0.153, foam, gold, teal);
    }
  }

  // Recess the doorway into the solid lintel tile. The approach cell
  // receives only the threshold and has no geometry overhead.
  {
    const x = door.x,
      z = door.z - 1.048;
    at(x, z);
    plinth(x, z + 0.04, 2.92, 0.872, 0.17, [
      [-0.04, 0, ink],
      [1.19, 0, teal],
      [1.294, 0.086, jade],
    ]);
    plinth(x, z + 0.424, 1.49, 0.133, 0.047, [
      [-0.025, 0, ink],
      [1.02, 0, 0x0c1228],
    ]);
    // Shadow inside the vault
    const center = vertex(x, 1.02, z + 0.491, 0x0c1228);
    let prev;
    for (let j = 0; j <= 24; j++) {
      const a = (j / 24 - 0.5) * PI;
      const p = vertex(x + 0.755 * sin(a), 1.02 + 0.755 * cos(a), z + 0.491, 0x100e21);
      if (j) tri(center, p, prev);
      prev = p;
    }
    arch(
      x,
      1.02,
      z + 0.42,
      [
        [0.95, -0.21, deep],
        [0.95, 0.011, sea],
        [0.88, 0.054, foam],
        [0.825, 0.06, teal],
        [0.742, 0.065, lapis],
        [0.695, 0.084, gold],
        [0.635, 0.084, honey],
        [0.605, 0.052, copper],
        [0.605, -0.14, ink],
      ],
      -PI / 2,
      PI / 2,
      28,
    );
    for (const s of sides) {
      const u = x + s * 0.993;
      plinth(u, wallZ, 0.98, 1.946, 0.11, [
        [-0.04, 0, ink],
        [0.12, 0.027, dusk],
        [0.224, 0.11, deep],
        [0.45, 0.108, teal],
        [0.52, 0.061, sea],
        [0.58, 0.092, gold],
      ]);
      turn(u, z + 0.37, [
        [0.48, 0.38, deep],
        [0.68, 0.38, sea],
        [0.72, 0.33, brass],
        [0.8, 0.31, gold],
        [1.28, 0.299, teal],
        [1.42, 0.36, jade],
        [1.48, 0.397, foam],
        [1.58, 0.394, gold],
        [1.65, 0.31, brass],
        [1.73, 0.27, deep],
      ]);
      lantern(u, 0.568, door.z + 0.15, 1.02);
      vane(
        x,
        1.527,
        z + 0.28,
        s,
        1.18,
        [
          [0, 0.18, 0.222],
          [0.38, 0.093, 0.242],
          [0.77, 0.016, 0.207],
          [1.075, 0.088, 0.141],
          [1.24, 0.307, 0.043],
        ],
        enamel,
      );
      vane(
        x,
        1.63,
        z + 0.32,
        s,
        1.09,
        [
          [0, 0.3, 0.215],
          [0.39, 0.167, 0.197],
          [0.84, 0.105, 0.151],
          [1.09, 0.126, 0.134],
          [1.32, 0.273, 0.014],
        ],
        gilding,
      );
    }
    jewel(x, 1.931, z + 0.429, 0.313, 0.434, 0.074, ivory, gold, copper);
    jewel(x, 1.928, z + 0.483, 0.175, 0.305, 0.059, foam, sea, deep);
  }

  // High wind pulls the split silk ends away from their fixed rings.
  function pennant(x, y, z, s, k) {
    const rows = [
      [-0.5, wine],
      [-0.409, honey],
      [-0.342, red],
      [0.11, coral],
      [0.37, red],
      [0.47, gold],
      [0.5, wine],
    ];
    let prev;
    for (let j = 0; j <= 21; j++) {
      const t = j / 21,
        wave = sin(t * 9 + s * 0.64);
      const row = rows.map(([v, c]) => {
        const f = t - max(0, t - 0.76) * (0.9 - abs(v) * 1.8);
        const u = x + s * k * (0.043 + 2.72 * f);
        return vertex(
          u,
          y + k * (0.14 * wave - 0.42 * t + 0.46 * v + 0.23 * t * t * sin(6 * t)),
          z + k * (t * (-0.296 + 0.206 * cos(8 * t)) - 0.204 * v * wave),
          c,
          0.92 + 0.17 * wave,
        );
      });
      if (prev) {
        if (s > 0) stitch(prev, row, false);
        else stitch(row, prev, false);
      }
      prev = row;
    }
  }
  function needle(x, z, y, k, festoon) {
    const rings = [
      [0, 0.504, ink],
      [0.14, 0.507, teal],
      [0.26, 0.482, sea],
      [0.29, 0.45, deep],
      [0.61, 0.423, jade],
      [0.68, 0.476, brass],
      [0.756, 0.473, honey],
      [0.861, 0.382, teal],
      [1.046, 0.365, deep],
      [2.331, 0.298, jade],
      [2.45, 0.354, foam],
      [2.46, 0.371, copper],
      [2.53, 0.38, gold],
      [2.61, 0.352, honey],
      [2.77, 0.281, lapis],
      [2.82, 0.367, teal],
      [2.965, 0.469, jade],
      [3.033, 0.48, foam],
      [3.076, 0.422, brass],
      [3.13, 0.423, honey],
      [3.19, 0.318, sea],
      [3.35, 0.187, teal],
      [3.46, 0.116, brass],
      [3.53, 0.173, honey],
      [4.095, 0.025, gold],
    ];
    turn(
      x,
      z,
      rings.map(([a, r, c]) => [y + a * k, r * k, c]),
    );
    jewel(x, y + k * 1.723, z + 0.316 * k, 0.202 * k, 0.738 * k, 0.072 * k, gold, brass, copper);
    jewel(x, y + k * 1.74, z + 0.374 * k, 0.128 * k, 0.584 * k, 0.079 * k, ice, sea, teal);
    for (const side of sides) {
      vane(x, y + k * 2.788, z - 0.334 * k, side, k * 0.566, wing, gilding);
      if (festoon) vane(x, y + 0.251 * k, z - 0.48, side, k * 1.455, wing, enamel);
    }
    if (festoon) pennant(x, y + 2.648 * k, z - 0.324, Math.sign(x - cx), k);
  }
  const gateZ = north - 0.272;
  at(cx, gateZ);
  for (let x = cx - 3; x <= cx + 3; x++) {
    if (!solid(x, north)) continue;
    plinth(x, gateZ + 0.242, 0.997, 0.836, 0.12, [
      [-0.12, 0.013, lapis],
      [0.224, 0.023, deep],
      [0.342, 0.056, jade],
      [0.41, 0.021, sea],
      [0.45, 0.018, honey],
      [0.51, 0.066, teal],
    ]);
  }

  // A low palmette carved across the three central coping stones.
  // Leave the joints exposed. The return at each edge dives into the cap.
  const sill = gateZ + 0.242;
  turn(
    cx,
    sill,
    [
      [0.487, 0.324, deep],
      [0.553, 0.282, brass],
      [0.59, 0.244, honey],
      [0.601, 0.203, deep],
      [0.678, 0.167, sea],
      [0.706, 0.083, ice],
    ],
    10,
  );
  for (const s of sides) {
    for (const [offset, width, depth, bend] of [
      [0, 0.082, 0.03, -0.21],
      [0.163, 0.065, 0.005, -0.115],
      [-0.172, 0.069, -0.012, -0.196],
    ]) {
      let prev;
      for (const [u, f] of [
        [0.58, 0.03],
        [0.69, 0.73],
        [0.89, 1],
        [1.063, 0.88],
        [1.108, 0.62],
        [1.154, 0.72],
        [1.306, 0.438],
        [1.405, 0.03],
      ]) {
        const z = sill + offset + 0.109 * sin((u - 0.535) * 3.4) + bend * (u - 0.535) ** 2;
        const wear = smoothstep(u, 0.62, 1.39);
        const row = [
          [-1, 0.492, deep],
          [-0.69, 0.546, jade],
          [-0.2, 0.584, mix(sea, ivory, wear)],
          [0.08, 0.604, offset === 0 ? honey : foam],
          [0.74, 0.539, teal],
          [1, 0.489, deep],
        ].map(([t, h, c]) =>
          vertex(cx + s * u, lerp(0.49, h + depth * f, min(1, f * 3)), z + width * t * f, c),
        );
        if (prev) {
          if (s > 0) stitch(row, prev, false);
          else stitch(prev, row, false);
        }
        prev = row;
      }
    }
    jewel(cx + 0.381 * s, 0.546, sill, 0.073, 0.097, 0.166, honey, gold, brass);
  }

  // The rising arc is open to the cloud sea. Two separated hoops and
  // their gold sockets read in silhouette even when the lens crops the top.
  const rise = 0.375;
  arch(
    cx,
    rise,
    gateZ,
    [
      [2.243, -0.16, deep],
      [2.243, 0.092, jade],
      [2.18, 0.141, foam],
      [2.138, 0.163, brass],
      [2.088, 0.174, honey],
      [2.052, 0.143, deep],
      [1.864, 0.143, teal],
      [1.829, 0.177, gold],
      [1.777, 0.183, honey],
      [1.747, 0.131, gold],
      [1.747, -0.159, copper],
    ],
    -1.64,
    1.64,
    64,
  );
  arch(
    cx,
    rise,
    gateZ,
    [
      [1.56, -0.058, copper],
      [1.56, 0.052, gold],
      [1.513, 0.074, ivory],
      [1.474, 0.032, gold],
      [1.474, -0.058, brass],
    ],
    -1.61,
    1.61,
    48,
  );
  for (let j = -14; j <= 14; j++) {
    const a = (j * PI) / 28;
    jewel(
      cx + 1.96 * sin(a),
      rise + 1.96 * cos(a),
      gateZ + 0.155,
      0.081,
      0.095,
      0.049,
      ivory,
      j % 2 ? sea : gold,
      brass,
    );
    if (j % 2 === 0) {
      const length = (j % 4 === 0 ? 0.51 : 0.259) + 0.59 * cos(a) ** 6;
      const point = (r, d, u, c) =>
        vertex(cx + r * sin(a) + u * cos(a), rise + r * cos(a) - u * sin(a), gateZ + d, c);
      const base = point(2.194, 0, 0, copper);
      const left = point(2.22, 0, -0.138, brass),
        right = point(2.22, 0, 0.138, gold);
      const end = point(2.24 + length, -0.048, 0, ivory),
        ridge = point(2.31, 0.155, 0, honey);
      const hip = point(2.24 + length * 0.46, 0.124, 0, ivory);
      const west = point(2.24 + length * 0.35, 0, -0.096, brass);
      const east = point(2.24 + length * 0.35, 0, 0.096, gold);
      quad(left, ridge, hip, west);
      quad(ridge, right, east, hip);
      tri(west, hip, end);
      tri(hip, east, end);
      tri(base, ridge, left);
      tri(right, ridge, base);
    }
  }
  for (const s of sides) {
    const x = cx + 3 * s;
    needle(x, gateZ, -0.033, 1, true);
    for (const [d, h, k] of [
      [1.57, 0.301, 0.93],
      [1.726, 0.208, 1.168],
      [1.914, 0.111, 1.441],
    ])
      vane(cx + s * d, h, gateZ + 0.214, s, k, wing, enamel);
    const u = cx + 7 * s;
    at(u, gateZ);
    needle(u, gateZ, -0.046, 0.93, false);
    pennant(u, 2.38, gateZ - 0.323, s, 0.77);
  }
  at(cx, gateZ);
  // Suspended compass and split tails of the plumb line
  turn(
    cx,
    gateZ,
    [
      [1.303, 0.038, gold],
      [1.982, 0.038, honey],
    ],
    6,
  );
  jewel(cx, 1.317, gateZ, 0.331, 0.629, 0.159, ivory, gold, brass);
  jewel(cx, 1.337, gateZ + 0.136, 0.224, 0.451, 0.12, ice, sea, teal);
  jewel(cx, 0.678, gateZ, 0.092, 0.152, 0.075, ivory, coral, brass);
  for (const s of sides) {
    for (let i = 0; i < 2; i++) {
      const x = cx + s * (0.685 + 0.36 * i),
        y = rise + (i ? 0.97 : 1.33);
      turn(
        x,
        gateZ,
        [
          [y - 0.37, 0.022, brass],
          [y + 0.069, 0.022, honey],
        ],
        5,
      );
      jewel(x, y - 0.417, gateZ, 0.067, 0.164, 0.051, ivory, gold, brass);
    }
  }

  // Split basalt blocks and drifted grit. Station offsets tilt the strata,
  // but the foot of each obstacle stays inside its collision square.
  function rock(x, y, z, r, h, c, moss, n = 7) {
    const angle = random() * tau;
    const points = circle(n, (a) => {
      const b = a + angle,
        f = 0.864 + random() * 0.136;
      return [cos(b) * r * f, sin(b) * r * f, 0.82 + random() * 0.2];
    });
    const slope = vary(0.16);
    let last;
    for (const [t, w, col] of [
      [-0.041, 0.96, ink],
      [0.34, 1, c],
      [0.79, 0.806, mix(c, sand, 0.128)],
      [1, 0.535, moss || mix(c, 0xfdd39c, 0.304)],
    ]) {
      const row = points.map(([u, v, l]) =>
        vertex(x + u * w + t * r * slope, y + h * t * l, z + v * w, col, 1 + vary(0.076)),
      );
      // Expose an undulating seam in the larger broken faces. Interpolate
      // along existing edges to retain the exact foot and crown.
      if (t === 0.79 && r > 0.35 && sin(angle * 4) > 0.32) {
        let prior = last;
        for (const [step, tone] of [
          [-0.21, c],
          [0, mix(sand, foam, 0.46)],
          [0.13, c],
        ]) {
          const seam = last.map((a, i) => {
            const phase = angle + (i * tau) / n;
            const vein = 0.5 + 0.5 * sin(phase * 2 + angle);
            const f = 0.49 + step * (0.3 + 0.7 * vein) + 0.251 * sin(phase + angle);
            const coord = (k) => lerp(mesh.pos[a * 3 + k], mesh.pos[row[i] * 3 + k], f);
            return vertex(coord(0), coord(1), coord(2), mix(c, tone, vein), 0.86 + 0.19 * cos(phase));
          });
          stitch(prior, seam);
          prior = seam;
        }
        last = prior;
      }
      if (last) stitch(last, row);
      last = row;
    }
    cap(last);
  }
  function alpine(x, y, z, k, flowers) {
    // Folded leaf blades, pale on the ridge and twisted by a common wind.
    const spin = random() * tau;
    for (let i = 0; i < 8; i++) {
      const a = spin + i * 2.4,
        w = k * (0.035 + 0.039 * random()),
        h = k * (0.146 + 0.282 * random());
      const u = sin(a),
        v = cos(a),
        r = k * (0.129 + 0.132 * random()),
        blade = pick([lime, leaf, 0x78b947, 0xe0d14e]);
      const l = vertex(x - 0.32 * w * v, y, z + 0.32 * w * u, fir);
      const b = vertex(x + 0.32 * w * v, y, z - 0.32 * w * u, teal);
      const p = vertex(x + r * 0.49 * u - w * v, y + h * 0.6, z + r * 0.49 * v + w * u, leaf);
      const q = vertex(x + r * 0.49 * u + w * v, y + h * 0.6, z + r * 0.49 * v - w * u, leaf);
      const m = vertex(x + r * 0.5 * u, y + h * 0.77, z + r * 0.5 * v, blade);
      const tip = vertex(x + r * u + 0.097 * k, y + h, z + r * v, blade);
      quad(l, p, m, b);
      tri(b, m, q);
      tri(p, tip, m);
      tri(m, tip, q);
    }
    if (!flowers) return;
    const hue = pick([ivory, coral, 0xff7e43]);
    for (let j = 0; j < 3; j++) {
      const u = x + k * (j - 1) * 0.106,
        v = z + k * vary(0.112),
        h = y + k * (0.234 + random() * 0.173);
      const a = vertex(x, y, z, fir),
        b = vertex(u - 0.017 * k, h, v, leaf),
        d = vertex(u + 0.017 * k, h, v, lime);
      tri(a, b, d);
      const core = vertex(u, h + 0.018 * k, v, honey);
      for (let i = 0; i < 5; i++) {
        const t = (i * tau) / 5,
          r = k * (0.059 + random() * 0.024);
        const petal = (dt, l) =>
          vertex(u + r * l * cos(t + dt), h + 0.052 * k * l, v + r * l * sin(t + dt), hue);
        const w = petal(0, 1);
        quad(core, petal(0.64, 0.665), w, petal(-0.64, 0.665));
      }
    }
  }
  for (let z = north; z < rimZ; z++)
    for (let x = 0; x < width; x++) {
      if (!solid(x, z)) continue;
      const id = tile(x, z);
      if (![0x207, 0x20f, 0x217, 0x21f, 0x2ad].includes(id)) continue;
      const dx = abs(x - cx);
      if (z === north && (dx <= 3 || dx === 7)) continue;
      at(x, z);
      const worn = id === 0x21f || id === 0x217;
      const c = pick(worn ? [dusk, violet, 0x58546d] : [0x4a5969, 0x526a72, 0x45596b, 0x59617b]);
      const h = (worn ? 0.238 : 0.38) + random() * 0.27;
      const garden = random() < 0.7;
      const s = random() < 0.5 ? -1 : 1;
      if (z === 10 && dx === 1) {
        // Low beacons on either side of the one-tile throat, below the cry.
        turn(x, z, [
          [-0.03, 0.475, ink],
          [0.106, 0.47, teal],
          [0.147, 0.437, sea],
          [0.179, 0.354, deep],
          [0.209, 0.327, gold],
        ]);
        lantern(x, 0.2, z, 0.677);
      } else if (!worn && ((z === 4 && dx === 4) || (z === 12 && dx === 6) || id === 0x207)) {
        const k = id === 0x207 ? 0.315 : 0.51;
        plinth(x, z, 0.885, 0.852, 0.169, [
          [-0.044, 0, ink],
          [0.15, 0.041, teal],
          [0.248, 0.018, sea],
          [0.283, 0.052, honey],
          [0.34, 0.082, deep],
        ]);
        turn(x, z, [
          [0.316, 0.33, deep],
          [0.316 + k * 0.7, 0.299, teal],
          [0.316 + k, 0.327, sea],
          [0.39 + k, 0.358, gold],
          [0.41 + k, 0.304, sand],
        ]);
        alpine(x, 0.399 + k, z, 0.91, true);
      } else {
        rock(x - s * 0.067, 0, z - 0.067, 0.416, h, c, garden ? pick([0x79994d, 0x5a824e, 0x85a146]) : null);
        rock(x + s * 0.288, 0, z + 0.143, 0.196, h * 0.628, mix(c, sand, 0.16), null, 6);
        if (garden) alpine(x + s * 0.16, 0.075, z + 0.254, 0.705, random() > 0.45);
      }
      for (let j = 0; j < 5; j++) {
        const u = vary(0.379),
          v = 0.293 + vary(0.096);
        rock(
          x + u,
          0.003,
          z + v,
          0.043 + random() * 0.055,
          0.032 + random() * 0.105,
          pick([c, clay, sand]),
          null,
          4,
        );
      }
    }

  // The outside drops several storeys into the cloud bank. An inset course
  // of bronze guttering, paired corbels and trailing herbs break the parapet.
  function parapet(x, z, w) {
    plinth(x, z, w, 0.83, 0.109, [
      [-0.19, 0.002, ink],
      [0.083, 0.016, teal],
      [0.194, 0.089, jade],
      [0.236, 0.042, brass],
      [0.304, 0.039, honey],
      [0.327, 0.028, sea],
      [0.383, 0.059, foam],
    ]);
  }
  for (let x = 0; x < width; x++) {
    at(x, rimZ);
    if (solid(x, rimZ) && tile(x, rimZ) === 0x25b) {
      parapet(x, rimZ - 0.064, 1);
      if (x % 3 === 2) {
        turn(x, rimZ, [
          [0.312, 0.343, deep],
          [0.486, 0.294, jade],
          [0.533, 0.31, honey],
          [0.617, 0.267, teal],
          [0.786, 0.037, sea],
        ]);
        alpine(x + 0.27, 0.16, rimZ + 0.332, 0.89, true);
      } else if (random() < 0.616) alpine(x, 0.048, rimZ - 0.283, 0.97, false);
    }
    plinth(x, 10.25, 1, 15.5, 0.069, [
      [-9, 0.022, lapis],
      [-2.71, 0.035, deep],
      [-1.148, 0.046, jade],
      [-1.083, 0, teal],
      [-0.585, 0.058, deep],
      [-0.38, 0.041, brass],
      [-0.313, 0.007, gold],
      [-0.224, 0.002, teal],
      [-0.032, 0.011, sea],
    ]);
    plinth(x, rimZ + 0.026, 1, 0.65, 0.054, [
      [-8, 0, lapis],
      [-0.36, 0.083, jade],
      [-0.28, 0.025, teal],
      [-0.146, 0, gold],
      [-0.048, 0, teal],
      [0.031, 0.037, deep],
    ]);
    if (x % 3 === 2) {
      turn(x, rimZ + 0.272, [
        [-8, 0.456, lapis],
        [-1.97, 0.443, teal],
        [-1.656, 0.58, sea],
        [-1.595, 0.613, brass],
        [-1.478, 0.618, gold],
        [-0.675, 0.397, teal],
        [-0.422, 0.482, jade],
        [-0.32, 0.528, honey],
        [-0.21, 0.519, teal],
        [0.032, 0.414, sea],
      ]);
      jewel(x, -0.906, rimZ + 0.681, 0.179, 0.343, 0.079, ivory, gold, copper);
    }
  }

  // Sky bowl. Rise towards the horizon so even the tallest phone lens
  // meets sky inside the far clip. Gradients are painted into the mesh.
  at(13, 6, true);
  let prev;
  for (const [z, y, c] of [
    [-30, 1, 0x425cc6],
    [-17, -3.8, 0x4c7add],
    [-9, -6.2, 0x449be5],
    [-7, -6.47, 0x56b9ed],
    [-5, -6.73, 0x72d9f3],
    [-3, -7, 0x4cc8ed],
    [4, -7, 0x77dfec],
    [10, -7, 0x69c6e8],
    [18, -7, 0x549ce5],
    [26, -5, 0x84d7f1],
    [35, 0, 0xb3e8f1],
  ]) {
    const row = [];
    for (let x = -23; x <= 49; x += x >= 5 && x < 21 ? 1 : 4) {
      const sun = exp(-((x - cx) ** 2 + (z + 5) ** 2) * 0.052);
      const dawn = mix(c, 0xffba86, 0.87 * sun);
      row.push(vertex(x, y, z, mix(dawn, 0xfff8ca, sun ** 3), 1 + 0.34 * sun));
    }
    if (prev) stitch(prev, row, false);
    prev = row;
  }
  function puff(x, y, z, w, h, d, level) {
    // A billow can crest above the deck only outside its perimeter.
    if (
      x + 1.25 * w > -0.5 &&
      x - 1.25 * w < width - 0.5 &&
      z + 1.25 * d > north - 0.5 &&
      z - 1.25 * d < rimZ + 0.5
    )
      y = min(y, -h - 0.24);
    const n = level ? 12 : 9;
    let prev;
    const edge = level ? 0x99c4ef : 0x7695df;
    const towardSun = exp(-((x - cx) ** 2 + (z + 3) ** 2) * 0.013);
    const crown = mix(level ? 0xfff4dd : 0xd7ecff, 0xffdcac, towardSun);
    const tip = vertex(x + 0.15 * w, y + h, z - 0.106 * d, crown);
    const drift = vary(0.11);
    for (const t of [-0.59, -0.16, 0.26, 0.62, 0.863]) {
      const scale = Math.sqrt(1 - t * t);
      const row = circle(n, (a) => {
        const u = cos(a),
          v = sin(a),
          f = scale * (1 + drift * sin(3 * a) * 0.6);
        const l = smoothstep(
          t + lerp(0.27, 0.58 * Math.sign(cx - x), towardSun) * u - 0.158 * v,
          -0.18,
          0.94,
        );
        const c = mix(edge, crown, l);
        return vertex(
          x + w * (u * f + 0.15 * t),
          y + t * h,
          z + d * (v * f - 0.106 * t),
          c,
          0.955 + 0.08 * u,
        );
      });
      if (prev) stitch(prev, row);
      prev = row;
    }
    for (let i = 0; i < n; i++) tri(prev[i], tip, prev[(i + 1) % n]);
  }
  function cumulus(x, y, z, k, near) {
    const n = near ? 9 : 6;
    puff(x, y - 0.24 * k, z, k * 2.24, k * 0.57, k * 1.1, near);
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n,
        r = (0.433 + random() * 0.596) * k;
      puff(
        x + 1.53 * k * cos(a),
        y + r * 0.13,
        z + k * 0.712 * sin(a),
        r * 1.32,
        r * (0.52 + random() * 0.46),
        r * 0.814,
        near,
      );
    }
    puff(x + 0.15 * k, y + k * 0.29, z, 1.37 * k, k * 1.066, k * 0.954, near);
  }
  for (const [x, z, y, k] of [
    [-4, -10, -3, 3.3],
    [6, -14, -3.6, 3],
    [16, -18, -3, 3.4],
    [25, -12, -3.38, 3.6],
    [32, -6, -3.32, 3.92],
    [3, -5, -3, 2.39],
    [20, -8, -3.62, 1.58],
    [-5, 8, -3.24, 2.83],
    [32, 10, -3.14, 3.22],
    [11, 24, -2.22, 2.98],
    [26, 25, -2.91, 3.4],
  ])
    cumulus(x, y, z, k, false);
  for (const [x, z, y, k] of [
    [-0.33, -1, -1.18, 1.96],
    [5, 1.024, -1.05, 1.68],
    [9.24, -2.4, -1.17, 1.37],
    [18.14, -2.68, -1.27, 1.53],
    [24, -0.38, -0.89, 1.993],
    [29, 4, -1.8, 2.36],
    [-2.83, 10, -1.9, 2.24],
    [29, 16, -1.96, 2.363],
    [1.15, 20.438, -1.977, 2.15],
    [8, 20.48, -1.46, 1.459],
    [17, 21.1, -1.934, 1.97],
    [25, 21.3, -1.77, 2.03],
  ])
    cumulus(x, y, z, k, true);

  // Silhouettes of lower, cloud-wrapped turrets seen between the banks.
  for (const [x, z, y, k] of [
    [4.35, -5, -2.54, 1.12],
    [22.6, -4, -3.29, 1.38],
    [-1.35, 4, -2, 0.87],
    [28, 7, -2.92, 1.27],
    [2.1, 19.75, -3.21, 1],
    [23, 19.85, -3.621, 0.99],
  ]) {
    at(x, z);
    turn(x, z, [
      [-7.31, 0.81 * k, 0x9dd6f2],
      [y - 0.731, 0.752 * k, 0x6678b1],
      [y - 0.262, 1.04 * k, 0x6593bb],
      [y - 0.211, 1.01 * k, 0xdee4cf],
      [y - 0.081, 0.963 * k, 0x5d8faa],
      [y, 0.866 * k, 0x9bd9cc],
    ]);
    needle(x, z, y, k, false);
  }
  // Narrow strokes of high cirrus around a clear patch behind the dial.
  at(13, 2, true);
  for (let j = 0; j < 47; j++) {
    const x = 13 + vary(17),
      z = -10 + vary(9),
      y = -1.67 + vary(1.328);
    const w = 1.1 + random() * 3.08,
      d = 0.032 + random() * 0.089;
    let last;
    for (let i = 0; i <= 8; i++) {
      const t = i * 0.25 - 1,
        v = z + 0.31 * t + 0.172 * t * t;
      const row = sides.map((s) =>
        vertex(x + w * t, y + 0.12 * t, v + s * d * (1.065 - t * t), s > 0 ? 0x9ee5f6 : 0xfff9de),
      );
      if (last) quad(last[0], last[1], row[1], row[0]);
      last = row;
    }
  }

  const material = new T.MeshStandardMaterial({ vertexColors: true });
  for (const { pos, rgb, ix, ground } of batches.values()) {
    if (!ix.length) continue;
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    const part = new T.Mesh(geo, material);
    part.name = ground ? "Sky Pillar · stone, inlay and sky" : "Sky Pillar · wind shrine";
    part.userData.fieldMaterial = ground ? 1 : 0;
    part.castShadow = !ground;
    part.receiveShadow = true;
    root.add(part);
  }
}
