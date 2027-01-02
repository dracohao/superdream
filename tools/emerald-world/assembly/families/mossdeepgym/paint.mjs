import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  PlaneGeometry,
  RingGeometry,
} from "three";
import { sculpt } from "../../brush/brush.mjs";

const enamel = [0xe7c648, 0x609bee, 0x65cd99, 0xda79c9, 0xe96351];
const ink = 0x252641,
  bronze = 0xbb8057,
  gilt = 0xffda92;
const gym = (n) => "MossdeepGym/" + n;

function surface(c, reserved) {
  const { key, behavior, layer, collision, elevation } = c;
  if (
    (key === "Building/6" || key === "Building/7") &&
    behavior === 101 &&
    !layer &&
    !collision &&
    elevation === 3
  )
    return "sill";
  if (key === gym(520) && collision && !reserved) return "void";
  if (!key.startsWith("MossdeepGym/")) throw Error("Unexpected workshop bank " + key);
  if (collision && !reserved) {
    if (layer && [524, 532, 536, 539, 544, 547].some((n) => key === gym(n))) return "post";
    if (layer && [537, 538, 552, 553].some((n) => key === gym(n))) return "crown";
    return "wall";
  }
  if (
    !collision &&
    layer === 1 &&
    [0, 3].includes(elevation) &&
    behavior === 14 &&
    [528, 529, 530, 531].some((n) => key === gym(n))
  )
    return "landing";
  if (!collision && layer === 1 && elevation === 3 && !behavior) {
    const t = Number(key.split("/")[1]);
    if (t >= 592 && t <= 628) {
      if ((t & 7) < 4) return "track";
      if ((t & 7) === 4 || t === 605 || t === 621) return "switch";
    }
  }
  return "deck";
}

export function paint(reading, scene) {
  scene.userData.indoor = true;
  const { width, height, cells, border, actors, exits } = reading;
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  const kinds = cells.map((c, i) => surface(c, reserved.has(i)));
  const at = (x, z) => {
    if (x >= 0 && x < width && z >= 0 && z < height) return kinds[z * width + x];
    return border[(z & 1) * 2 + (x & 1)].key === gym(520) ? "void" : "outside";
  };
  const box = (x, y, z, w, h, d, color) =>
    sculpt(scene, new BoxGeometry(w, h, d, Math.ceil(w / 4), 1, Math.ceil(d / 4)), color, x, y, z);
  const disk = (x, y, z, r, inner, color, sides = 24) =>
    sculpt(scene, new RingGeometry(inner, r, sides).rotateX(-Math.PI / 2), color, x, y, z);

  // A single deep indigo field below the cut edges of the suspended decks.
  const well = new PlaneGeometry(
    width + 12,
    height + 12,
    Math.ceil(width / 3),
    Math.ceil(height / 3),
  ).rotateX(-Math.PI / 2);
  const tones = [];
  const points = well.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const u = points.getX(i) / width,
      v = points.getZ(i) / height;
    const glow = Math.exp(-7 * (u * u + v * v));
    tones.push(...new Color(0x13152c).lerp(new Color(0x423763), glow).toArray());
  }
  well.setAttribute("color", new Float32BufferAttribute(tones, 3));
  sculpt(scene, well, 0xffffff, (width - 1) / 2, -1.1, (height - 1) / 2, 1);

  function crystal(x, z, h, r) {
    const cut = (bottom, top, y, size, tint) => {
      const facets = new CylinderGeometry(top, bottom, size, 6, 1, false, Math.PI / 6).toNonIndexed();
      facets.computeVertexNormals();
      sculpt(scene, facets, tint, x, y + size / 2, z);
    };
    cut(r, r * 0.84, 0.27, 0.09, gilt);
    cut(r * 0.78, r * 0.72, 0.36, h * 0.62, 0x8276cc);
    cut(r * 0.72, r * 0.12, 0.36 + h * 0.62, h * 0.38, 0x9ee4eb);
  }

  // Wall runs share a milled cap. Only the exposed face gets a light slit.
  function run(x, z, length, kind) {
    const mid = x + (length - 1) / 2;
    box(mid, -0.435, z, length, 0.71, 1, 0x403d69);
    box(mid, -0.055, z, length, 0.05, 1, bronze);
    const tint =
      { sill: 0x956186, landing: ink, switch: 0x574869, track: ink, deck: 0xc9c3dd }[kind] ?? 0x555180;
    box(mid, -0.015, z, length, 0.03, 1, tint);
    if (kind === "wall" || kind === "crown") {
      const h = kind === "crown" ? 0.28 : 0.64;
      box(mid, h / 2, z, length, h, 0.94, 0x514773);
      box(mid, h, z, length, 0.08, 0.97, 0x998dc9);
      box(mid, h + 0.055, z, length - 0.09, 0.04, 0.78, 0x786eaa);
      if (kind === "crown") {
        crystal(mid, z, 0.94, 0.31);
        if (length >= 2) for (const side of [-1, 1]) crystal(mid + side * 0.56, z, 0.52, 0.22);
      }
    } else if (kind === "sill") {
      for (const end of [-1, 1]) box(mid + end * (length / 2 - 0.1), 0.006, z, 0.046, 0.012, 1, gilt);
    }
  }

  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width;) {
      const kind = at(x, z);
      let end = x + 1;
      while (
        end < width &&
        at(end, z) === kind &&
        cells[z * width + end].elevation === cells[z * width + x].elevation
      )
        end++;
      if (kind !== "void") run(x, z, end - x, kind);
      x = end;
    }
  }

  for (let i = 0; i < cells.length; i++) {
    const x = i % width,
      z = Math.floor(i / width),
      kind = kinds[i];
    if (kind === "void") continue;
    const t = Number(cells[i].key.split("/")[1]);
    const color = enamel[Math.floor((t - 592) / 8)];
    if (kind === "post") {
      box(x, 0.14, z, 0.77, 0.28, 0.77, ink);
      crystal(x, z, 0.66, 0.36);
    } else if (kind === "wall" && ["deck", "landing", "track", "switch"].includes(at(x, z + 1))) {
      box(x, 0.43, z + 0.472, 1, 0.052, 0.012, 0xb0e1ec);
    } else if (kind === "landing") {
      disk(x, 0.004, z, 0.492, 0.465, 0x98dce8).name = "landing";
    } else if (kind === "switch") {
      disk(x, 0.004, z, 0.477, 0.421, color, 8).name = "switch";
    } else if (kind === "track" && (t & 7) === 1) {
      // Qualify all four seats before cutting the directional inlays.
      // OrbitGym supplies the raised arrows, live bearings and sliding pieces.
      const seats = [
        [0, 0, 1],
        [1, 0, 2],
        [1, 1, 3],
        [0, 1, 0],
      ];
      if (
        seats.every(
          ([dx, dz, part]) =>
            at(x + dx, z + dz) === "track" && cells[i + dx + dz * width].key === gym(t - 1 + part),
        )
      ) {
        for (const [dx, dz, part] of seats) {
          const strip = box(x + dx, 0.002, z + dz, 0.86, 0.004, 0.056, color);
          strip.rotation.y = (-part * Math.PI) / 2;
          strip.translateZ(0.47);
          strip.name = "transfer";
          // Carry the glaze down exposed sides, clear of the moving surface.
          const nx = Math.round(Math.sin(strip.rotation.y));
          const nz = Math.round(Math.cos(strip.rotation.y));
          if (at(x + dx + nx, z + dz + nz) === "void") {
            const lip = box(x + dx, -0.14, z + dz, 0.86, 0.12, 0.024, color);
            lip.rotation.y = strip.rotation.y;
            lip.translateZ(0.505);
          }
        }
      }
    }
  }
}
