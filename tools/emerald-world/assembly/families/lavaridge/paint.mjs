import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial } from "three";

// Separate field shading for the ground from the cut faces and mineral deposits.
function surface(scene, name, field = 0) {
  const positions = [],
    colors = [];
  const geometry = new BufferGeometry();
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true }));
  mesh.name = name;
  mesh.userData.fieldMaterial = field;
  return {
    face(tint, a, b, c, d) {
      const color = new Color(tint);
      for (const p of d ? [a, b, c, a, c, d] : [a, b, c]) {
        positions.push(...p);
        colors.push(color.r, color.g, color.b);
      }
    },
    finish() {
      if (!positions.length) return;
      geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
      geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
      geometry.computeVertexNormals();
      scene.add(mesh);
    },
  };
}

const noise = (x, z) => {
  const v = Math.sin(73.15 * x + 93.71 * z) * 1971.4;
  return v - Math.floor(v);
};
const lava = (c) => (c?.key.startsWith("Lavaridge/") ? Number(c.key.slice(10)) : -1);
const bath = (c) =>
  [666, 667, 675, 682, 684, 699, 700, 797].includes(lava(c)) && (c.behavior === 40 || lava(c) === 797);
const caveFloor = (c) => c.behavior === 8 && [776, 784, 785, 786, 787, 930, 931, 932].includes(lava(c));

function ground(c, cave) {
  const k = lava(c);
  if (bath(c)) return 0x82c8bc;
  if (k >= 664 && k <= 700) return 0xd4b494;
  if (k === 701) return 0xbf5039;
  if (caveFloor(c)) return k >= 930 ? 0x926a60 : 0xad8170;
  if (k === 606 || k === 598) return 0x392d39;
  if (k === 687 || k === 686) return 0xd2a37f;
  if (k >= 0) return cave ? 0x996b60 : 0xc49379;
  if (c.key === "General/13" || c.key === "General/37") return 0x719757;
  if (c.key === "General/198") return 0x80705e;
  return c.key.startsWith("General/") && Number(c.key.slice(8)) >= 275 && Number(c.key.slice(8)) <= 298
    ? 0xe0be89
    : 0xaabb78;
}

// Runs stop at corners, changes of relief and protected cells.
function runs(length, sample, emit) {
  for (let start = 0; start < length;) {
    const key = sample(start);
    let end = start + 1;
    while (end < length && end - start < 5 && sample(end) === key) end++;
    if (key != null) emit(start - 0.5, end - 0.5, key);
    start = end;
  }
}

// A broken scoria seam along the lip. The inside edge recedes irregularly,
// while the outer edge matches the vertical strata exactly.
function ledge(face, point, length, top, seed, hot) {
  let t = 0,
    depth = 0.12;
  while (t < length) {
    const r = noise(seed, t);
    let next = t + 0.43 + r * 1.1;
    if (next > length - 0.2) next = length;
    const inner = 0.09 + 0.22 * noise(t, seed);
    const a = point(t, top, 0),
      b = point(next, top, 0);
    const c = point(next, top, inner),
      d = point(t, top, depth);
    const peak = point(t + (next - t) * 0.57, top + 0.045 + 0.08 * r, 0.065);
    face(hot ? 0xa65441 : 0x996857, a, b, peak);
    face(0x664752, b, c, peak);
    face(hot ? 0x593d48 : 0x805859, c, d, peak);
    face(r > 0.72 ? 0xc98c65 : 0x805459, d, a, peak);
    t = next;
    depth = inner;
  }
}

// Dark plates leave an uneven ribbon of oxidised red visible between them.
// Each spans part of a connected run, with a warmer bevel on the south edge.
function crust(face, left, right, z) {
  let a = left;
  while (a < right) {
    const r = noise(a, z);
    let b = a + 1.1 + r;
    if (b > right - 0.65) b = right;
    const mid = (a + b) / 2;
    const ring = [
      [a + 0.08, -0.18],
      [a + 0.21, 0.23],
      [mid, 0.31 + 0.12 * r],
      [b - 0.12, 0.22],
      [b - 0.06, -0.19],
      [mid + 0.04, -0.41],
      [a + 0.23, -0.33],
    ];
    const peak = [mid, 0.055 + 0.05 * r, z - 0.04];
    const points = ring.map(([x, d]) => [x, 0.005, z + d]);
    points.forEach((p, i) =>
      face(i === 2 ? 0x984635 : i < 3 ? 0x67404a : 0x493441, p, points[(i + 1) % points.length], peak),
    );
    a = b;
  }
}

// Short, tapered curls rising from the mineral rim, with a reflection below.
function steam(face, x, z, scale) {
  const p = (u, v) => [x + u * scale, 0.012 + v * scale, z];
  let last;
  for (let i = 0; i <= 9; i++) {
    const t = i / 9,
      u = 0.075 * Math.sin(t * 7) - 0.11 * t;
    const w = 0.008 + 0.036 * Math.sin(t * Math.PI);
    const pair = [p(u - w, t), p(u + w, t)];
    if (last) face(i < 4 ? 0xb3ded2 : 0xe9eee0, ...last, pair[1], pair[0]);
    last = pair;
  }
  face(0xd4ead9, [x - 0.26, 0.01, z + 0.09], [x + 0.21, 0.01, z + 0.12], [x + 0.12, 0.01, z + 0.065]);
}

export function paint(reading, scene) {
  const { width: w, height: h, cells, border, actors, exits } = reading;
  const floor = surface(scene, "Ground", 1),
    rock = surface(scene, "Basalt");
  const plates = surface(scene, "Crust");
  const pool = surface(scene, "Spring"),
    mouth = surface(scene, "Tunnel");
  const at = (x, z) => (x >= 0 && z >= 0 && x < w && z < h ? cells[z * w + x] : undefined);
  const cave = cells.some((c) => caveFloor(c) && !c.collision);
  scene.userData.indoor = cave;
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => z * w + x));
  const usable = (x, z) => at(x, z) && !reserved.has(z * w + x);
  const heights = cells.map((c, i) => {
    if (!c.collision || reserved.has(i)) return 0;
    const k = lava(c);
    if (k < 0) return c.key === "General/198" ? 0.32 : 0;
    if (bath(c) || k === 701) return 0;
    if (k >= 665 && k <= 693) return 0.22;
    if (
      c.elevation === 0 &&
      (c.behavior === 12 ||
        k === 635 ||
        k === 636 ||
        (k >= 774 && k <= 783) ||
        [803, 813, 817, 838, 839].includes(k))
    )
      return cave ? 0.94 : 0.74;
    return c.elevation >= 3 ? 0.18 : 0.39;
  });
  function level(x, z) {
    if (at(x, z)) return heights[z * w + x];
    // Continue the reader's border rock without painting across stream links.
    const c = border[(z & 1) * 2 + (x & 1)];
    return lava(c) === 625 && c.collision ? (cave ? 0.94 : 0.74) : 0;
  }

  for (let z = 0; z < h; z++) {
    const tint = (x) => {
      const y = level(x, z);
      return y > 0.5 ? (cave ? 0x624857 : 0x98695b) : y ? 0x99715f : ground(at(x, z), cave);
    };
    runs(
      w,
      (x) => [tint(x), level(x, z)].join("/"),
      (a, b) => {
        const y = level(a + 0.5, z);
        const color = new Color(tint(a + 0.5)).multiplyScalar(0.965 + 0.07 * noise(a, z));
        floor.face(color, [a, y, z + 0.5], [b, y, z + 0.5], [b, y, z - 0.5], [a, y, z - 0.5]);
      },
    );
  }

  for (const [dx, dz] of [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ]) {
    for (let row = 0; row < (dz ? h : w); row++) {
      const xy = (i) => (dz ? [i, row] : [row, i]);
      runs(
        dz ? w : h,
        (i) => {
          const [x, z] = xy(i);
          const hi = level(x, z),
            lo = level(x + dx, z + dz);
          if (hi <= lo) return null;
          const next = at(x + dx, z + dz);
          const hot = lava(next) === 701;
          const exposed = next && !lo && (hot || !next.collision) && usable(x + dx, z + dz);
          return [hi, lo, hot, !!exposed].join(",");
        },
        (a, b) => {
          const [x, z] = xy(dz - dx > 0 ? a + 0.5 : b - 0.5);
          const hi = level(x, z),
            lo = level(x + dx, z + dz);
          const point = (t, y, inset) => [
            x + dx * (0.5 - inset) + dz * (t - 0.5),
            y,
            z + dz * (0.5 - inset) - dx * (t - 0.5),
          ];
          const band = (bottom, top, color) =>
            rock.face(
              color,
              point(0, bottom, 0),
              point(b - a, bottom, 0),
              point(b - a, top, 0),
              point(0, top, 0),
            );
          const next = at(x + dx, z + dz),
            hot = lava(next) === 701;
          const cut = lo + (hi - lo) * (0.48 + 0.22 * noise(x, z));
          band(lo, cut, hot ? 0x913f36 : 0x543944);
          band(cut, hi, cave ? 0x805359 : 0xad7259);
          if (hi > 0.5 && next && !lo && (hot || !next.collision) && usable(x + dx, z + dz))
            ledge(rock.face, point, b - a, hi, x + z * 1.35, hot);
        },
      );
    }
  }

  for (let z = 0; z < h; z++) {
    const molten = (x) => {
      const c = at(x, z);
      return lava(c) === 701 && c.collision && c.layer === 0 && usable(x, z);
    };
    runs(
      w,
      (x) => (molten(x) && (molten(x - 1) || molten(x + 1)) ? 1 : null),
      (a, b) => crust(plates.face, a, b, z),
    );
    runs(
      w,
      (x) => (bath(at(x, z)) && usable(x, z) && !bath(at(x, z - 1)) && bath(at(x, z + 1)) ? 1 : null),
      (a, b) => {
        const left = a + 0.27,
          right = b - 0.25;
        pool.face(
          0xe3d6b8,
          [a, 0.014, z - 0.31],
          [b, 0.014, z - 0.31],
          [b, 0.014, z - 0.48],
          [a, 0.014, z - 0.48],
        );
        steam(pool.face, left, z - 0.13, 0.81);
        if (b - a >= 2) steam(pool.face, right, z + 0.12, 0.56);
      },
    );
  }

  for (const { x, z } of exits) {
    const door = at(x, z),
      lintel = at(x, z - 1);
    if (
      lava(door) !== 606 ||
      door.behavior !== 96 ||
      door.collision ||
      lava(lintel) !== 598 ||
      lintel.layer !== 1
    )
      continue;
    const sides = [-1, 1];
    if (!sides.every((s) => level(x + s, z) > 0.5 && [628, 635, 636].includes(lava(at(x + s, z))))) continue;
    // Keep the aperture a full tile wide. Both jambs sit on the flanking rock.
    for (const s of sides) {
      const y = level(x + s, z);
      const p = (u, v, d) => [x + s * u, y + v, z + d];
      const a = p(0.5, 0, 0.48),
        b = p(1.18, 0, 0.39),
        c = p(1.09, 0, -0.48),
        d = p(0.5, 0, -0.48);
      const cap = p(0.61, 0.37, -0.23);
      for (const [l, r, color] of [
        [a, b, 0xb77c5d],
        [b, c, 0x744c4e],
        [c, d, 0x805760],
        [d, a, 0x422f40],
      ])
        mouth.face(color, s > 0 ? l : r, s > 0 ? r : l, cap);
    }
    mouth.face(
      0x261f30,
      [x - 0.5, 0.006, z + 0.45],
      [x + 0.5, 0.006, z + 0.45],
      [x + 0.5, 0.006, z - 0.5],
      [x - 0.5, 0.006, z - 0.5],
    );
  }
  for (const layer of [floor, rock, plates, pool, mouth]) layer.finish();
}
