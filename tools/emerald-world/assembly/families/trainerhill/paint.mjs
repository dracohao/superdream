import {
  BoxGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  PlaneGeometry,
  RingGeometry,
} from "three";
import { sculpt } from "../../brush/brush.mjs";

const ink = 0x243548,
  steel = 0x486779,
  ivory = 0xffefd0;
const brass = 0xf2b659,
  enamel = 0x237e83,
  mint = 0x8ee3cd,
  red = 0xcd5842;
const levels = new Map([
  [524, 1],
  [518, 2],
  [526, 3],
  [519, 4],
]);
const stairs = new Map([
  [537, 529],
  [542, 534],
  [835, 827],
  [898, 890],
]);

// The course binding and clock case share one lacquer, from jade to plum.
const bindings = [enamel, 0x396997, 0x99603c, 0x804863];

function tint(geometry, shade) {
  const p = geometry.attributes.position,
    colors = [];
  for (let i = 0; i < p.count; i++) colors.push(...shade(p.getX(i), p.getY(i), p.getZ(i)).toArray());
  return geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
}

// Merge equal spans vertically too, so a blank course is one continuous mat.
function rectangles(rows, draw) {
  let active = new Map();
  for (const [z, row] of rows.entries()) {
    const next = new Map();
    for (let x = 0; x < row.length;) {
      const kind = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === kind) end++;
      const key = [x, end, kind].join("/");
      next.set(key, active.get(key) ?? { x, z, w: end - x, kind });
      x = end;
    }
    for (const [key, r] of active) {
      if (!next.has(key)) {
        const d = z - r.z;
        draw(r.kind, r.x + (r.w - 1) / 2, r.z + (d - 1) / 2, r.w, d);
      }
    }
    active = next;
  }
}

export function paint({ width, height, cells, actors, exits }, scene) {
  scene.userData.indoor = true;
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  const at = (x, z) => (x >= 0 && x < width ? cells[z * width + x] : undefined);
  const hill = (x, z, id) => at(x, z)?.key === "TrainerHill/" + id;
  const blocked = (x, z) => Boolean(at(x, z)?.collision && !reserved.has(z * width + x));
  function box(x, y, z, w, h, d, color) {
    return sculpt(scene, new BoxGeometry(w, h, d, Math.ceil(w / 4), 1, Math.ceil(d / 4)), color, x, y, z);
  }
  function plate(x, z, w, d, color, y = 0, material = 1) {
    const plane = new PlaneGeometry(w, d, Math.ceil(w / 4), Math.ceil(d / 4));
    return sculpt(scene, plane.rotateX(-Math.PI / 2), color, x, y, z, material);
  }

  // Close the solid with a sloped lip and a polished edge. The long spans
  // keep their original subdivisions for the field renderer.
  function casework(x, z, w, d, h, body, cap, trim) {
    const base = new BoxGeometry(w, h, d, Math.ceil(w / 4), 1, Math.ceil(d / 4));
    sculpt(
      scene,
      tint(base, (_, y) => new Color(body).multiplyScalar(y > 0 ? 1.24 : 0.46)),
      0xffffff,
      x,
      h / 2,
      z,
    );
    const lid = new BoxGeometry(w, 0.05, d, Math.ceil(w / 4), 1, Math.ceil(d / 4));
    const p = lid.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * (1 - 0.09 / w), 0.025, p.getZ(i) * (1 - 0.09 / d));
    }
    lid.computeVertexNormals();
    sculpt(
      scene,
      tint(lid, (_, y, v) =>
        y < 0 ? new Color(trim) : new Color(cap).multiplyScalar(0.94 + (0.46 * v) / d),
      ),
      0xffffff,
      x,
      h + 0.025,
      z,
    );
    sculpt(scene, new PlaneGeometry(w, 0.065, Math.ceil(w / 4)), trim, x, h - 0.105, z + d / 2 + 0.004);
  }

  function entrance(x, z, id) {
    // Recess the whole flight one cell behind the warp, including the nosings.
    const lift = id === 899;
    const down = id === 537 || id === 898;
    box(x, 0.62, z - 0.43, 0.99, 1.25, 0.13, ink);
    if (lift) {
      for (const s of [-1, 1])
        sculpt(
          scene,
          tint(new BoxGeometry(0.39, 1.08, 0.1), (u, v) => new Color(steel).multiplyScalar(1 + v + u * s)),
          0xffffff,
          x + s * 0.205,
          0.55,
          z - 0.32,
        );
      box(x, 1.16, z - 0.31, 0.38, 0.065, 0.09, mint);
    } else {
      for (let i = 0; i < 5; i++) {
        const h = 0.09 + (down ? 4 - i : i) * 0.14;
        const front = z + 0.39 - 0.16 * i;
        box(x, h / 2, front, 0.86, h, 0.16, steel);
        // The descending lip is seen almost edge on from the landing.
        if (down) box(x, h, front + 0.036, 0.86, 0.03, 0.08, brass);
        else plate(x, front + 0.05, 0.86, 0.048, mint, h + 0.004, 0);
      }
    }
    for (const s of [-1, 1]) box(x + s * 0.46, 0.57, z, 0.075, 1.14, 0.95, ivory);
  }

  let binding = enamel;
  function clock(x, z, level) {
    binding = bindings[level - 1];
    box(x, 0.82, z, 2.85, 1.64, 0.93, binding);
    // Stepped brass wings follow the shoulders of the bezel.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const span = 0.82 - i * 0.15;
        sculpt(
          scene,
          new PlaneGeometry(span, 0.065),
          i ? brass : ivory,
          x + side * (0.49 + span / 2),
          1.19 - i * 0.135,
          z + 0.47,
        );
      }
    }
    box(x, 1.62, z, 2.9, 0.1, 0.98, brass);
    // Continue the count across the crown for the steep overhead view.
    plate(x, z, 2.74, 0.8, ink, 1.674, 0);
    for (let i = 1; i <= 4; i++)
      plate(x + (i - 2.5) * 0.4, z, 0.21, 0.21, i <= level ? ivory : steel, 1.679, 0).rotation.y =
        Math.PI / 4;
    // Tilt the face toward the overhead camera. Pips identify the course
    // without baking a time or depending on a font.
    const tilt = -0.52;
    const face = sculpt(
      scene,
      new CylinderGeometry(0.51, 0.56, 0.12, 32, 1, true).rotateX(Math.PI / 2),
      brass,
      x,
      1.17,
      z + 0.74,
    );
    face.name = "Course clock";
    face.rotation.x = tilt;
    sculpt(face, new RingGeometry(0.455, 0.51, 32), brass, 0, 0, 0.06);
    sculpt(face, new CircleGeometry(0.455, 32), ivory, 0, 0, 0.06);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      sculpt(
        face,
        new PlaneGeometry(0.03, i % 3 ? 0.047 : 0.1),
        ink,
        -0.39 * Math.sin(a),
        0.39 * Math.cos(a),
        0.065,
      ).rotation.z = a;
    }
    sculpt(face, new CircleGeometry(0.062, 10), brass, 0, 0, 0.12);
    sculpt(face, new BoxGeometry(0.045, 0.33, 0.03), ink, 0, 0.15, 0.075);
    sculpt(face, new BoxGeometry(0.28, 0.055, 0.03), red, 0.12, 0, 0.105);
    for (let i = 1; i <= 4; i++)
      box(x + (i - 2.5) * 0.3, 0.32, z + 0.48, 0.21, 0.12, 0.06, i <= level ? mint : steel);
  }

  const kinds = Array.from({ length: height }, (_, z) =>
    Array.from({ length: width }, (_, x) => {
      const c = at(x, z);
      if (c.key === "Building/4") return blocked(x, z) ? "desk" : "hall";
      if (c.key === "Building/6" || c.key === "Building/7") return "exit";
      if (!c.key.startsWith("TrainerHill/")) throw Error("Unexpected bank " + c.key);
      const id = Number(c.key.slice(12));
      if (
        stairs.has(id) &&
        c.behavior === 96 &&
        c.elevation === 3 &&
        hill(x, z - 1, stairs.get(id)) &&
        blocked(x, z - 1)
      ) {
        entrance(x, z - 1, id);
        return "exit";
      }
      if (blocked(x, z)) {
        if (id === 520 || id === 896) return "void";
        if (id >= 531 && id <= 533) return "plinth";
        if (id === 527 || id === 812) return "console";
        if (id === 965 || id === 966) return "rail";
        if (id === 875 || id === 927) return "gallery";
        if (id >= 855) return "terrace";
        if ((id >= 800 && id <= 815) || (id >= 826 && id <= 836) || (id >= 513 && id <= 538)) return "wall";
        return "desk";
      }
      if (id >= 855) return id === 958 ? "runner" : "summit";
      if (id >= 768) return id === 823 || id === 822 ? "runner" : "hall";
      if (id === 561 || id === 568 || id === 569 || id === 570) return "selvage";
      return "mat";
    }),
  );

  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const c = at(x, z);
      if (!c.key.startsWith("TrainerHill/")) continue;
      const level = levels.get(Number(c.key.slice(12)));
      if (
        hill(x, z, 899) &&
        c.behavior === 105 &&
        hill(x, z - 1, 891) &&
        blocked(x, z - 1) &&
        reserved.has(z * width + x)
      ) {
        entrance(x, z - 1, 899);
        kinds[z - 1][x] = "backing";
        kinds[z][x] = "exit";
      }
      if (
        level &&
        hill(x - 1, z, 523) &&
        hill(x + 1, z, 525) &&
        [-1, 0, 1].every(
          (dx) =>
            blocked(x + dx, z) &&
            !at(x + dx, z).elevation &&
            blocked(x + dx, z + 1) &&
            hill(x + dx, z + 1, 532 + dx),
        )
      ) {
        clock(x, z, level);
        kinds[z].fill("backing", x - 1, x + 2);
      }
      if (kinds[z][x] === "exit" && z && c.behavior === 96) kinds[z - 1][x] = "backing";
      if (kinds[z][x] !== "mat" || reserved.has(z * width + x) || c.elevation !== 3) continue;
      // Forced walk and slide use east, west, north, south in each quartet.
      if (c.behavior >= 0x40 && c.behavior <= 0x47) {
        const angle = [0, Math.PI, Math.PI / 2, -Math.PI / 2][c.behavior % 4];
        const panel = plate(x, z, 0.93, 0.88, enamel, 0.012);
        panel.name = "Direction panel";
        panel.rotation.y = angle;
        for (const sign of [-1, 1])
          sculpt(panel, new BoxGeometry(0.42, 0.024, 0.095), ivory, 0, 0.017, sign * 0.15).rotation.y =
            sign * 0.8;
      }
    }

  const surfaces = {
    void: 0x182332,
    backing: ink,
    mat: 0xc0d9ce,
    hall: 0xf2d7ac,
    selvage: new Color(binding).lerp(new Color(0xc0d9ce), 0.42),
    gallery: 0x39566c,
    summit: 0xffe2a1,
    runner: red,
    exit: brass,
  };
  rectangles([...kinds, []], (kind, x, z, w, d) => {
    if (kind in surfaces) {
      // Keep the wash continuous across the joins of adjacent floor pieces.
      const floor = plate(x, z, w, d, surfaces[kind]);
      if (["mat", "hall", "summit", "gallery"].includes(kind)) {
        tint(floor.geometry, (u, _, v) => {
          const across = (x + u + 0.5) / width,
            along = (z + v + 0.5) / height;
          const wear = Math.sin(Math.PI * across) * Math.sin(Math.PI * along);
          return new Color(0.74 + 0.39 * wear, 0.79 + 0.28 * wear, 0.87 + 0.12 * wear);
        });
        floor.material.vertexColors = true;
      }
      if (kind === "selvage" && Math.max(w, d) >= 2)
        plate(x, z, w > d ? w : 0.07, w > d ? 0.07 : d, ivory, 0.008);
      if (kind === "mat" && w >= 5 && d >= 5) {
        // A broken chapter ring echoes the dial, leaving the center clear.
        for (let i = 0; i < 4; i++) {
          const radius = Math.min(w, d) * 0.16;
          const arc = new RingGeometry(
            radius - 0.08,
            radius,
            9,
            1,
            (i * Math.PI) / 2 + 0.08,
            Math.PI / 2 - 0.16,
          );
          sculpt(scene, arc.rotateX(-Math.PI / 2), ivory, x, 0.006, z, 1);
        }
        for (const side of [-1, 1]) {
          const lane = x + side * (w / 2 - 0.7);
          plate(lane, z, 0.08, d - 1.8, ivory, 0.008);
          for (const end of [-1, 1]) {
            const edge = z + end * (d / 2 - 0.9);
            plate(lane - side * 0.18, edge + end * 0.18, 0.51, 0.08, ivory, 0.007).rotation.y =
              (side * end * Math.PI) / 4;
            plate(lane - side * 0.88, edge + end * 0.36, 1.04, 0.08, ivory, 0.008);
            plate(lane - side * 0.5, edge - end * 0.14, 0.28, 0.28, binding, 0.008).rotation.y = Math.PI / 4;
          }
        }
      }
      if (kind === "runner" && Math.max(w, d) >= 3) {
        for (const s of [-1, 1])
          plate(
            x + (w < d ? s * 0.38 : 0),
            z + (w >= d ? s * 0.38 : 0),
            w < d ? 0.045 : w,
            w < d ? d : 0.045,
            brass,
            0.008,
          );
        for (const end of [-1, 1]) {
          const u = x + (w > d ? end * (w / 2 - 0.32) : 0);
          const v = z + (w < d ? end * (d / 2 - 0.32) : 0);
          plate(u, v, 0.26, 0.26, brass, 0.008).rotation.y = Math.PI / 4;
          plate(u, v, 0.13, 0.13, red, 0.012).rotation.y = Math.PI / 4;
        }
      }
      return;
    }
    const terrace = kind === "terrace",
      wall = kind === "wall";
    const h = { wall: 1.26, terrace: 0.24, rail: 0.54, plinth: 0.13 }[kind] ?? 0.72;
    casework(
      x,
      z,
      w,
      d,
      h,
      wall ? steel : ink,
      terrace ? steel : wall ? 0xe6b174 : kind === "plinth" ? binding : enamel,
      terrace ? mint : brass,
    );
    if (terrace && w === width && d >= 2) {
      // A shallow sunrise chased into the wide parapet coping.
      const edge = z + d / 2 - 0.18;
      const arch = new RingGeometry(0.64, 0.7, 16, 1, 0, Math.PI);
      sculpt(scene, arch.rotateX(-Math.PI / 2), brass, x, h + 0.055, edge);
      for (let i = -4; i <= 4; i++) {
        const a = (i * Math.PI) / 10;
        plate(
          x + Math.sin(a) * 1.03,
          edge - Math.cos(a) * 1.03,
          0.065,
          i % 2 ? 0.32 : 0.5,
          brass,
          h + 0.055,
          0,
        ).rotation.y = -a;
      }
    }
    if (w >= 3 || d >= 3) {
      const long = w >= d;
      const span = Math.max(w, d) - 0.36;
      const inset = Math.min(w, d) / 2 - 0.14;
      for (const side of [-1, 1])
        plate(
          x + (long ? 0 : side * inset),
          z + (long ? side * inset : 0),
          long ? span : 0.038,
          long ? 0.038 : span,
          wall ? 0x996139 : brass,
          h + 0.054,
          0,
        );
    }
    if (kind === "console") {
      box(x, h + 0.22, z, 0.76, 0.4, 0.52, ink);
      box(x, h + 0.26, z + 0.27, 0.54, 0.18, 0.04, mint);
    }
  });
}
