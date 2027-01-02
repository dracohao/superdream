import { BoxGeometry, BufferGeometry, Float32BufferAttribute, IcosahedronGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

const between = (n, a, b) => n >= a && n <= b;
const noise = (x, z) => {
  const v = Math.sin(x * 73.23 + z * 17.17) * 43758.54;
  return v - Math.floor(v);
};

// Keep the bank in the classification even where two surfaces share a tint.
function surface(c) {
  const [bank, suffix] = c.key.split("/");
  const n = Number(suffix);
  if (bank === "General") {
    if (c.behavior === 19 && [179, 185, 187, 188].includes(n)) return "torrent";
    if (c.behavior === 21 && !c.collision) return "pool";
    if (between(n, 336, 410)) return "reef";
    if ([175, 207].includes(n)) return "step";
    if (between(n, 72, 99)) return c.collision ? "center" : "lawn";
    if (n === 167) return "mouth";
    if (n === 3) return "sign";
    if (n === 22 || n === 198) return "hedge";
    if (between(n, 104, 191)) return c.collision ? "crag" : "lawn";
    if ([1, 2, 14].includes(n)) return "lawn";
  }
  if (bank === "EverGrande") {
    if (between(n, 648, 679)) return n <= 655 ? "garden" : "lawn";
    if ([636, 637].includes(n) && c.behavior === 7) return "meadow";
    if (between(n, 584, 607)) return "bridge";
    if (between(n, 572, 574) || [613, 615, 621, 623, 624, 625, 626].includes(n)) return "stone";
    if (between(n, 562, 567) || [570, 611, 627].includes(n)) return "wall";
    if (between(n, 512, 561) || between(n, 568, 569) || between(n, 576, 579))
      return c.collision ? "hall" : "stone";
    if (between(n, 571, 631)) return c.collision ? "hedge" : "lawn";
  }
  throw Error("Unsupported EverGrande surface " + c.key);
}

const ground = {
  lawn: 0x90bd68,
  garden: 0x74ae64,
  meadow: 0x9dc966,
  hedge: 0x538758,
  crag: 0x857765,
  wall: 0x867f75,
  stone: 0xe5cc9d,
  step: 0x9c8875,
  bridge: 0x998e7b,
  hall: 0xbab29f,
  center: 0xcdba9d,
  mouth: 0x453b40,
  sign: 0x86b85e,
  pool: 0x338eab,
  reef: 0x367f94,
  torrent: 0x379db6,
};

export function paint(reading, scene) {
  const { width, height, cells, actors, exits, border } = reading;
  scene.userData.indoor = false;
  const doors = (scene.userData.buildings = []);
  const kinds = cells.map(surface);
  const outside = border.map(surface);
  const index = (x, z) => z * width + x;
  const inside = (x, z) => between(x, 0, width - 1) && between(z, 0, height - 1);
  const at = (x, z) => (inside(x, z) ? cells[index(x, z)] : undefined);
  const kind = (x, z) => (inside(x, z) ? kinds[index(x, z)] : outside[(z & 1) * 2 + (x & 1)]);
  const clear = new Set([...actors, ...exits].map(({ x, z }) => index(x, z)));
  const free = (x, z) => inside(x, z) && !clear.has(index(x, z));
  const box = (color, x, y, z, w, h, d, field = 0) =>
    sculpt(scene, new BoxGeometry(w, h, d), color, x, y, z, field);
  function pebble(color, x, y, z, w, h, d) {
    const m = sculpt(scene, new IcosahedronGeometry(1), color, x, y, z);
    m.scale.set(w, h, d);
    m.rotation.y = noise(x, z) * 3;
  }

  // A rounded shoulder above a darker, undercut band. Use a common outline
  // for all courses so the seams turn with the ends of each outcrop.
  function ledge(x, z, w, d, h, cap, face) {
    const a = w / 2,
      b = d / 2,
      r = Math.min(a, b) * 0.43;
    const outline = [
      [-a + r, -b],
      [-a, -b + r],
      [-a, b - r],
      [-a + r, b],
      [a - r, b],
      [a, b - r],
      [a, -b + r],
      [a - r, -b],
    ];
    const ring = (s, y) => outline.map(([u, v]) => [u * s, h * y, v * s]);
    let lower = ring(0.92, 0);
    for (const [s, y, tint] of [
      [1, 0.56, face],
      [0.96, 0.64, 0x77655b],
      [1, 0.83, face],
      [0.88, 1, cap],
    ]) {
      const upper = ring(s, y),
        vertices = [];
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8;
        vertices.push(...lower[i], ...lower[j], ...upper[i], ...upper[i], ...lower[j], ...upper[j]);
        if (y === 1) vertices.push(0, h, 0, ...upper[i], ...upper[j]);
      }
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(vertices, 3));
      sculpt(scene, g, tint, x, 0, z);
      lower = upper;
    }
  }

  // Follow an uninterrupted channel all the way to its tailwater. Low
  // relief keeps the live surf pose visible throughout the climb.
  function cascade(x, z, w) {
    const row = (j, key) => {
      for (let i = x; i < x + w; i++) {
        const c = at(i, j);
        if (
          !free(i, j) ||
          c.key !== key ||
          c.collision ||
          c.elevation !== 1 ||
          c.behavior !== (key === "General/185" ? 19 : 21) ||
          c.layer !== (key === "General/185" ? 0 : 1)
        )
          return false;
      }
      return true;
    };
    for (let i = x; i < x + w; i++) {
      const lip = at(i, z);
      if (
        !free(i, z) ||
        lip.layer !== 1 ||
        lip.collision ||
        lip.elevation !== 1 ||
        lip.behavior !== 19 ||
        kind(i, z - 1) !== "pool"
      )
        return;
    }
    let end = z + 1;
    while (row(end, "General/185")) end++;
    if (end < z + 3 || !row(end, "General/193")) return;
    const count = w * 3;
    for (let i = 0; i < count; i++) {
      const t = noise(x + i, z),
        u = x - 0.42 + (i * (w - 0.16)) / count;
      const points = [];
      const profile = [
        [-0.42, 0],
        [0.08, 0.095],
        [0.7, 0.067],
        [end - z - 0.75, 0.022],
        [end - z, 0.009],
      ];
      for (let j = 1; j < profile.length; j++) {
        const pair = ([v, h]) => {
          const drift = Math.sin(v * 1.6 + i * 0.55) * 0.045;
          return [
            [u + drift, h, v],
            [u + drift + 0.31, h + 0.013 * t, v],
          ];
        };
        const [a, b] = pair(profile[j - 1]),
          [c, d] = pair(profile[j]);
        points.push(...a, ...c, ...b, ...b, ...c, ...d);
      }
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(points, 3));
      sculpt(scene, g, t > 0.8 ? 0xb4efea : t > 0.35 ? 0x68d1db : 0x4bbccc, 0, 0, z).name = "Spillway";
      pebble(0xe2fff2, u + 0.16, 0.048, end - 0.18 + t * 0.33, 0.24, 0.06 + t * 0.07, 0.18 + t * 0.22);
      if (t > 0.47) pebble(0xd2faf0, u + 0.16, 0.099, z + 0.12, 0.21, 0.045, 0.17);
    }
  }

  function facade(x, z, league) {
    const half = league ? 5 : 1;
    const left = x - half,
      right = x + (league ? half : 2);
    const depth = league ? 5 : 2;
    for (let i = left; i <= right; i++) {
      for (let j = z - depth; j <= z; j++) {
        if (i === x && j === z) continue;
        if (!free(i, j) || !at(i, j).collision || kind(i, j) !== (league ? "hall" : "center")) return;
      }
    }
    doors.push([x, z]);
    const mid = (left + right) / 2,
      w = right - left + 1,
      back = z - (depth + 1) / 2;
    const roof = league ? 0x486f72 : 0xc95341;
    box(0xede0be, mid, 1, back, w, 2, depth);
    box(roof, mid, 2.13, back, w, 0.32, depth);
    box(league ? 0x70968a : 0xec7952, mid, 2.43, back, w - 0.54, 0.3, depth - 0.55);
    box(0x393445, x, 0.83, z - 0.51, 1, 1.66, 0.04);
    for (const side of [-1, 1]) {
      const span = side < 0 ? x - left : right - x;
      const cx = x + (side * (span + 1)) / 2;
      box(0xd7c8aa, cx, 0.95, z, span, 1.9, 1);
      box(roof, cx, 2, z, span, 0.25, 1);
      box(0x517984, cx, 1.12, z + 0.41, span - 0.3, 0.64, 0.2);
      for (let i = 1; i <= span; i += 2) {
        const px = x + side * i;
        box(0xf6e7c7, px, 1, z + 0.36, 0.38, 2, 0.28);
        box(0xe7b463, px, 1.83, z + 0.35, 0.5, 0.18, 0.32);
      }
    }
    if (league) {
      box(0x314d5c, x, 2.72, back, 4.8, 0.38, 2.8);
      box(0xeab866, x, 2.96, back, 4.5, 0.12, 2.45);
      box(0xffdf87, x, 2.64, back + 1.45, 0.62, 0.62, 0.12).rotation.z = Math.PI / 4;
    }
  }

  for (const { x, z } of exits) {
    const c = at(x, z);
    if (c?.behavior === 105 && c.layer === 1 && !actors.some((a) => a.x === x && a.z === z))
      facade(x, z, c.key === "EverGrande/541");
    if (c?.key === "General/167" && at(x, z - 1)?.key === "General/159" && free(x, z - 1)) {
      box(0x302e39, x, 0.58, z - 0.53, 1, 1.16, 0.06);
      ledge(x, z - 1, 1, 1, 1.45, 0x9ba36a, 0xa18b73);
    }
  }

  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width;) {
      const k = kind(x, z);
      let stop = x + 1;
      while (stop < width && kind(stop, z) === k && stop - x < 12) stop++;
      box(ground[k], (x + stop - 1) / 2, -0.04, z, stop - x, 0.08, 1, 1);
      x = stop;
    }
  }

  const used = new Set();
  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width; x++) {
      if (!free(x, z) || used.has(index(x, z))) continue;
      const k = kind(x, z),
        c = at(x, z),
        t = noise(x, z);
      if (c.key === "General/187") {
        let end = x + 1;
        while (at(end, z)?.key === "General/179") end++;
        if (end > x + 1 && at(end, z)?.key === "General/188") cascade(x, z, end - x + 1);
      }
      // Merge adjacent cells before cutting stones, so joints can stagger
      // across tile boundaries. Never span a reserved square.
      if (["crag", "wall", "hedge", "reef", "bridge", "stone", "step"].includes(k)) {
        if (c.key === "General/159") continue;
        const matches = (i, j) =>
          free(i, j) &&
          !used.has(index(i, j)) &&
          kind(i, j) === k &&
          at(i, j).key !== "General/159" &&
          at(i, j).collision === c.collision &&
          at(i, j).elevation === c.elevation;
        let w = 1,
          d = 1;
        const limit = k === "crag" ? 2 + Math.floor(t * 4) : 8;
        while (w < limit && matches(x + w, z)) w++;
        if (["crag", "reef", "bridge"].includes(k)) {
          rows: while (d < 3) {
            for (let i = x; i < x + w; i++) if (!matches(i, z + d)) break rows;
            d++;
          }
        }
        for (let j = z; j < z + d; j++) for (let i = x; i < x + w; i++) used.add(index(i, j));
        const cx = x + (w - 1) / 2,
          cz = z + (d - 1) / 2;
        if (k === "crag" || k === "reef") {
          const sea = k === "reef";
          const h = sea ? 0.27 + 0.38 * t : 0.75 + 0.72 * t + 0.36 * Math.sin(cx * 0.37 + cz * 0.49);
          ledge(cx, cz, w, d, h, sea ? 0xb0a696 : t > 0.48 ? 0x92975f : 0xc1aa83, sea ? 0x737883 : 0xa58369);
          if (!sea && t > 0.72) pebble(0x667f4e, cx - 0.15, h, cz, 0.42, 0.23, 0.32);
        } else if (k === "wall") {
          box(0xa39788, cx, 0.23, z, w, 0.46, 0.8);
          box(0xe3d6b8, cx, 0.5, z, w, 0.12, 0.92);
          for (const i of w === 1 ? [x] : [x, x + w - 1]) ledge(i, z, 0.7, 0.94, 0.77, 0xf4dfb1, 0xbba88b);
        } else if (k === "hedge") {
          for (let i = x; i < x + w; i++) {
            const v = noise(i, z);
            pebble(0x38785a, i, 0.38, z, 0.59, 0.54 + v * 0.3, 0.49);
            pebble(0x70a557, i - 0.08, 0.77 + v * 0.23, z, 0.41, 0.38, 0.41);
          }
        } else if (k === "bridge" || k === "step") {
          const courses = d * (k === "step" ? 4 : 2);
          for (let i = 0; i < courses; i++) {
            const rise = 0.018 + 0.045 * Math.sin((Math.PI * (i + 0.5)) / courses);
            box(
              i % 2 ? 0xe8dabb : 0xd8c7a8,
              cx,
              rise / 2,
              z - 0.5 + ((i + 0.5) * d) / courses,
              w - 0.04,
              rise,
              d / courses - 0.025,
            ).name = "Crossing";
          }
          if (c.collision) ledge(cx, cz, w * 0.8, d, 0.55, 0xefd8ac, 0xad9279);
        } else {
          const pieces = Math.ceil(w / (1.3 + t));
          for (let i = 0; i < pieces; i++)
            box(
              noise(i + x, z) > 0.5 ? 0xf1dcae : 0xefd7a5,
              x - 0.5 + ((i + 0.5) * w) / pieces,
              0.006,
              z,
              w / pieces - 0.035,
              0.012,
              0.956,
            );
        }
      } else if (k === "garden" || k === "meadow") {
        const dense = k === "garden" && kind(x + 1, z) === k && c.elevation >= 5;
        if (t < (dense ? 0.28 : 0.82)) continue;
        const px = x + 0.48 * (t - 0.5),
          pz = z + 0.48 * (noise(z, x) - 0.5);
        const flower = Math.sin(x * 0.69 + z * 0.44) > 0 ? 0xffbc93 : 0xffebbd;
        for (let i = -1; i <= 1; i++) {
          const h = 0.075 + 0.085 * noise(px + i, pz);
          pebble(0x498551, px + i * 0.12, h * 0.45, pz, 0.12, h, 0.09);
          if (dense) pebble(flower, px + i * 0.13, h + 0.045, pz + i * 0.066, 0.086, 0.065, 0.085);
        }
      } else if (k === "pool" && t > 0.82 && kind(x + 1, z) === k) {
        pebble(0x78cbce, x, 0.003, z, 0.38, 0.008, 0.046);
      } else if (k === "sign") {
        box(0x79583e, x, 0.29, z, 0.13, 0.58, 0.14);
        box(0xd4a363, x, 0.61, z, 0.72, 0.39, 0.13);
        box(0xffe6af, x, 0.62, z + 0.07, 0.55, 0.21, 0.025);
      }
    }
  }
}
