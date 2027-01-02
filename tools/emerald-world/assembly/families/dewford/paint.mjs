import { BoxGeometry, BufferGeometry, Color, DodecahedronGeometry, Float32BufferAttribute } from "three";
import { sculpt } from "../../brush/brush.mjs";

import { islandCoast } from "./islandCoast.mjs";

const tide = (x, z) => 0.5 + 0.28 * Math.sin(0.76 * x + 0.31 * z) + 0.22 * Math.cos(0.43 * x - 1.37 * z);
const directions = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

function surface(c) {
  const [bank, code] = c.key.split("/");
  const n = Number(code);
  if (bank === "Dewford") {
    if (n >= 857 && n <= 887) return "hull";
    if ((n >= 835 && n <= 854) || [552, 553, 560, 561].includes(n)) return "pier";
    if (n === 569 || n === 570 || n === 579) return "sand";
    if (n >= 808 && n <= 832) return "stone";
  } else if (bank === "General") {
    if (
      (n >= 336 && n <= 349) ||
      (n >= 373 && n <= 374) ||
      (n >= 381 && n <= 382) ||
      (n >= 468 && n <= 486 && c.collision)
    )
      return "reef";
    if (n === 1 || n === 2 || (n >= 464 && n <= 481)) return "turf";
    if (n === 175 || n === 207) return "pier";
  } else throw Error("Unexpected Dewford bank " + bank);
  if (c.behavior === 21 || c.behavior === 12) return "sea";
  if (c.behavior === 33 || !c.collision || c.behavior === 105) return "sand";
  return "stone";
}

const palette = {
  sea: [0x1973a2, 0x68e6d1],
  reef: [0x327d87, 0x56bba7],
  sand: [0xffe1a0, 0xca9971],
  stone: [0x877369, 0xb39a79],
  pier: [0x995c42, 0xbf8351],
  hull: [0x274357, 0x476976],
  turf: [0x77b675, 0xb5d878],
};

// Sample at shared corners, keeping the two sides of the tide line distinct.
function ground(scene, width, height, at) {
  const batches = new Map();
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const kind = at(x, z).kind;
      const material = kind === "sea" ? 0 : 1;
      if (!batches.has(material)) batches.set(material, { p: [], rgb: [], indices: [], corners: new Map() });
      const { p, rgb, indices, corners } = batches.get(material);
      function corner(i, j) {
        const key = kind + (j * (width + 1) + i);
        if (corners.has(key)) return corners.get(key);
        const index = p.length / 3;
        corners.set(key, index);
        p.push(i - 0.5, 0, j - 0.5);
        const light = tide(i, j);
        let mix = 0.12 + 0.6 * light;
        if (kind === "sea" || kind === "sand") {
          const sea = kind === "sea";
          let distance = 4;
          for (let v = j - 4; v < j + 4; v++)
            for (let u = i - 4; u < i + 4; u++) {
              const other = at(u, v);
              if (other && (other.kind === "sea") !== sea)
                distance = Math.min(distance, Math.hypot(u - i + 0.5, v - j + 0.5));
            }
          mix = sea
            ? 0.11 * light + 0.85 * (1 - distance / 4) ** 2
            : 0.13 * light + 0.7 * Math.max(0, 1 - distance / 2);
        }
        const [a, b] = palette[kind];
        const color = new Color(a).lerp(new Color(b), mix);
        rgb.push(...color.toArray());
        return index;
      }
      const a = corner(x, z),
        b = corner(x + 1, z),
        c = corner(x, z + 1),
        d = corner(x + 1, z + 1);
      indices.push(a, c, b, b, c, d);
    }
  for (const [material, { p, rgb, indices }] of batches) {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(p, 3));
    g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
    g.setIndex(indices);
    sculpt(scene, g, 0xffffff, 0, 0, 0, material);
  }
}

// Local indexed faces, with separate normals across broken edges.
function faces(scene, name) {
  const p = [],
    rgb = [],
    indices = [];
  function polygon(points, colors) {
    const start = p.length / 3;
    for (let i = 0; i < points.length; i++) {
      p.push(...points[i]);
      rgb.push(...new Color(colors[i]).toArray());
      if (i >= 2) indices.push(start, start + i - 1, start + i);
    }
  }
  function finish() {
    if (!indices.length) return;
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(p, 3));
    g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
    g.setIndex(indices);
    sculpt(scene, g, 0xffffff, 0, 0, 0).name = name;
  }
  return { polygon, finish };
}

// Follow the existing deck runs, returning the gunwale around the ends.
// Leave the recessed boarding gap clear all the way down to the ground.
function deck(scene, x, z, n, front, back, same, at) {
  const { polygon, finish } = faces(scene, "hull");
  const l = x - 0.5,
    r = l + n,
    a = z - 0.5,
    b = z + 0.5;
  const dark = 0x203b50,
    blue = 0x3d7379,
    rim = 0xffcf80,
    wood = 0xb26942;
  const inset = 0.38;
  const outline = [
    [l + (back ? inset : 0), a],
    [l, z],
    [l + (front ? inset : 0), b],
    [r - (front ? inset : 0), b],
    [r, z],
    [r - (back ? inset : 0), a],
  ];
  const inner = outline.map(([u, v]) => [
    u + (u < l + n / 2 ? 0.14 : -0.14),
    0.347,
    v + (v === a && back ? 0.1 : v === b && front ? -0.1 : 0),
  ]);
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    if ((i === 2 && !front) || (i === 5 && !back)) continue;
    const [u, v] = outline[i],
      [s, t] = outline[j];
    const p = [u, 0.31, v],
      q = [s, 0.31, t];
    polygon([[u, 0, v], [s, 0, t], q, p], [dark, dark, blue, blue]);
    polygon([p, q, inner[j], inner[i]], [wood, wood, rim, rim]);
  }
  const [p, q, s, t, u, v] = inner;
  const teak = 0xd88d51,
    honey = 0xeeb771;
  polygon([p, q, u, v], [honey, honey, teak, teak]);
  polygon([q, s, t, u], [honey, 0xe3a05d, 0xc07849, teak]);
  if (!back) {
    for (let i = x; i < x + n; i++) {
      if (same(at(i, z - 1))) continue;
      const u = i - 0.5,
        v = i + 0.5;
      polygon(
        [
          [v, 0, a],
          [u, 0, a],
          [u, 0.347, a],
          [v, 0.347, a],
        ],
        [dark, dark, blue, blue],
      );
    }
  }
  finish();
}

export function paint({ id, width, height, cells, actors, exits }, scene) {
  const volcanic = id === "26.66",
    island = volcanic || id === "26.58";
  if (island) scene.name = volcanic ? "Navel Rock Exterior" : "Birth Island Exterior";
  scene.userData.indoor = false;
  const field = cells.map((c) => ({ ...c, kind: surface(c) }));
  const at = (x, z) => (x >= 0 && z >= 0 && x < width && z < height ? field[z * width + x] : undefined);
  if (island) islandCoast(scene, at, volcanic);
  else ground(scene, width, height, at);

  // A berth includes the displaced bow and stern. Keep the rest of the
  // channel and every walkable landing flush, even without a boat template.
  for (const { x, z, graphics } of [...actors, ...exits]) {
    const radius = graphics === 88 ? 2 : 1;
    for (let j = z - radius; j <= z + radius; j++)
      for (let i = x - radius; i <= x + radius; i++) {
        const c = at(i, j);
        if (c) c.reserved = true;
      }
  }
  const blocked = (c) => c?.collision && !c.reserved && c.kind !== "sea" && c.kind !== "pier";
  function beam(name, x, y, z, w, h, d, color, yaw = 0) {
    const part = sculpt(scene, new BoxGeometry(w, h, d), color, x, y, z);
    part.name = name;
    part.rotation.y = yaw;
  }
  function rock(x, z, w, h, d, color, angle) {
    const part = sculpt(scene, new DodecahedronGeometry(1), color, x, 0, z);
    part.scale.set(w, h, d);
    part.rotation.y = angle;
    part.name = "shelf";
  }

  // Follow each exposed sand edge once, including north/south spits.
  // The narrow wash tapers into the sand before either end of a run.
  for (const [dx, dz] of directions) {
    const edge = (x, z) => {
      const s = at(x, z),
        w = at(x + dx, z + dz);
      return (
        s?.kind === "sand" &&
        s.behavior === 33 &&
        s.elevation === 3 &&
        !s.reserved &&
        !s.collision &&
        w?.kind === "sea" &&
        !w.reserved &&
        !w.collision
      );
    };
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        if (!edge(x, z) || edge(x + dz, z - dx)) continue;
        let n = 1;
        while (edge(x - n * dz, z + n * dx)) n++;
        const p = [],
          indices = [];
        for (let k = 0; k <= 3 * n; k++) {
          const t = k / (3 * n),
            u = t * (n - 0.16) - 0.42;
          const a = x - u * dz,
            b = z + u * dx,
            lip = 0.438 + 0.045 * Math.sin(4 * u + x + z);
          for (const r of [lip, lip - (0.012 + 0.09 * Math.sin(Math.PI * t) * tide(a, b))])
            p.push(a + dx * r, 0.006, b + dz * r);
          const i = k * 2;
          if (k) indices.push(i - 2, i - 1, i, i, i - 1, i + 1);
        }
        const g = new BufferGeometry();
        g.setAttribute("position", new Float32BufferAttribute(p, 3));
        g.setIndex(indices);
        sculpt(scene, g, 0xfff3cf, 0, 0, 0, 1).name = "wash";
      }
  }

  const logs = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const c = at(x, z),
        f = tide(x, z);
      if (island && c.kind !== "hull") continue;
      if (c.kind === "pier" && at(x - 1, z)?.kind !== "pier") {
        let n = 1;
        while (at(x + n, z)?.kind === "pier") n++;
        for (let j = 0; j < 4; j++)
          beam(
            "plank",
            x + (n - 1) / 2,
            0.005,
            z - 0.375 + j / 4,
            n - 0.03,
            0.01,
            0.222,
            new Color(0xc18759).lerp(new Color(0xf2c487), tide(x + j, z) * 0.74),
          );
      }
      if (!blocked(c) || c.used) continue;
      if (c.kind === "reef") {
        const group = [c, at(x + 1, z), at(x, z + 1), at(x + 1, z + 1)];
        const whole = group.every((v) => blocked(v) && !v.used && v.kind === "reef");
        const r = whole ? 1 : 0.5,
          a = x + r - 0.5,
          b = z + r - 0.5;
        if (whole) group.forEach((v) => (v.used = true));
        rock(a, b, 0.98 * r, (0.32 + 0.43 * f) * r, 0.89 * r, 0x467778, f * 4);
        rock(a - 0.27 * r, b + 0.17 * r, 0.59 * r, (0.44 + 0.51 * f) * r, 0.57 * r, 0x86ba99, f * 3);
        if (whole && f > 0.58) rock(a + 0.52, b - 0.26, 0.26, 0.56, 0.29, 0xe5b389, f);
      } else if (
        c.kind === "sand" &&
        c.key === "Dewford/570" &&
        f > 0.45 &&
        logs.every(([i, j]) => Math.hypot(x - i, z - j) > 4) &&
        directions.some(([i, j]) => at(x + i, z + j)?.behavior === 33)
      ) {
        logs.push([x, z]);
        const angle = 0.85 * (f - 0.5);
        beam("driftwood", x, 0.066, z, 0.78, 0.13, 0.135, 0xa97754, angle);
        beam("fork", x + 0.08, 0.08, z - 0.12, 0.36, 0.08, 0.076, 0xd3aa76, angle + 0.81);
      } else if (c.kind === "sand") {
        rock(x, z, 0.38, 0.14 + 0.19 * f, 0.33, 0xd2ae7a, 4 * f);
      } else if (c.kind === "stone" || c.kind === "hull") {
        const same = (v) => blocked(v) && v.kind === c.kind && v.elevation === c.elevation;
        let n = 1;
        while (same(at(x + n, z))) at(x + n++, z).used = true;
        if (island) {
          const back = !same(at(x, z - 1));
          deck(scene, x, z, n, !same(at(x, z + 1)), back, same, at);
          continue;
        }
        const hull = c.kind === "hull",
          a = x + (n - 1) / 2,
          h = hull ? 0.31 : 0.32 + 0.23 * f;
        beam("bank", a, h / 2, z, n, h, 1, hull ? 0x28485a : 0x957964);
        beam("cap", a, h, z, n - 0.035, 0.074, 0.96, hull ? 0xdda565 : 0xc2a67c);
      }
    }
}
