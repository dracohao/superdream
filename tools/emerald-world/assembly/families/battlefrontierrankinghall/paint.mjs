import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Shape,
  ShapeGeometry,
  TorusGeometry,
  Vector2,
} from "three";
import { sculpt } from "../../brush/brush.mjs";

const ink = 0x233744,
  jade = 0x397170,
  brass = 0xd99a48,
  gold = 0xffda85;
const hall = "BattleFrontierRankingHall/";
const wall = new Map([
  [546, 530],
  [547, 531],
  [548, 532],
  [549, 533],
  [550, 534],
  [551, 535],
  [568, 552],
  [600, 552],
  [601, 552],
]);

export function paint(reading, scene) {
  const { width, height, cells, actors, exits } = reading;
  scene.name = "Battle Frontier Ranking Hall";
  scene.userData.indoor = true;
  const reserved = new Set([...actors, ...exits].map((p) => p.z * width + p.x));
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? cells[z * width + x] : undefined);
  const code = (cell) => (cell?.key.startsWith(hall) ? Number(cell.key.slice(hall.length)) : null);
  const solid = (x, z, n) => {
    const c = at(x, z);
    return code(c) === n && c.collision === 1 && c.elevation === 0 && !reserved.has(z * width + x);
  };
  const floor = (c) => c?.collision === 0 && c.elevation === 3;
  const box = (x, y, z, w, h, d, color) =>
    sculpt(scene, new BoxGeometry(w, h, d, Math.ceil(w / 3)), color, x, y, z);
  const turn = (x, y, z, top, bottom, h, color) =>
    sculpt(scene, new CylinderGeometry(top, bottom, h, 12), color, x, y, z);

  // Clipped corners carry the same joinery from the case feet to the desks.
  function slab(x, y, z, w, h, d, cut, color) {
    const a = w / 2,
      b = d / 2;
    const outline = new Shape(
      [
        [-a + cut, -b],
        [a - cut, -b],
        [a, -b + cut],
        [a, b - cut],
        [a - cut, b],
        [-a + cut, b],
        [-a, b - cut],
        [-a, -b + cut],
      ].map(([u, v]) => new Vector2(u, v)),
    );
    const g = h
      ? new ExtrudeGeometry(outline, { depth: h, bevelEnabled: false })
      : new ShapeGeometry(outline);
    return sculpt(scene, g.translate(0, 0, -h / 2).rotateX(-Math.PI / 2), color, x, y, z);
  }

  // Sweep the brow back from the prizes, returning to full depth at the piers.
  function cornice(x, z, w, y, h, lip, color) {
    const a = w / 2;
    const path = new Shape();
    path.moveTo(-a, 0.31);
    path.lineTo(-a, -0.34 - lip);
    path.quadraticCurveTo(-a + 0.23, 0.08 - lip, -a + 0.68, 0.08 - lip);
    path.lineTo(a - 0.68, 0.08 - lip);
    path.quadraticCurveTo(a - 0.23, 0.08 - lip, a, -0.34 - lip);
    path.lineTo(a, 0.31);
    const g = new ExtrudeGeometry(path, { depth: h, curveSegments: 3, bevelEnabled: false });
    sculpt(scene, g.rotateX(-Math.PI / 2), color, x, y, z);
  }

  function showcase(x, z, w, variant) {
    box(x, 1.22, z - 1.37, w, 2.44, 2.26, ink).name = "case";
    box(x, 1.31, z - 0.21, w - 0.14, 1.8, 0.08, 0x99502e);
    box(x, 1.34, z - 0.15, w - 0.36, 1.53, 0.06, 0xb96038);
    cornice(x, z, w, 2.1, 0.18, 0, jade);
    cornice(x, z, w, 2.28, 0.06, 0.05, brass);
    cornice(x, z, w, 2.34, 0.13, 0.015, jade);
    slab(x, 2.444, z - 1.35, w - 0.24, 0, 1.91, 0.32, brass);
    slab(x, 2.448, z - 1.35, w - 0.34, 0, 1.81, 0.29, jade);
    box(x, 0.24, z + 0.08, w, 0.48, 0.64, ink);
    box(x, 0.49, z + 0.1, w, 0.08, 0.74, brass);
    const count = variant ? 1 : Math.max(1, Math.floor(w / 1.4));
    for (let i = 0; i < count; i++) {
      const cx = x + ((i - (count - 1) / 2) * w) / count;
      const hero = i === (count - 1) / 2;
      const metal = hero ? gold : i < count / 2 ? 0xd1e5df : 0xe49b65;
      const y = hero ? 1.26 : 1.1;
      sculpt(scene, new CircleGeometry(0.66, 16), 0x833e32, cx, 1.36, z - 0.116);
      slab(cx, 0.62, z + 0.16, 0.69, 0.18, 0.52, 0.08, jade);
      slab(cx, 0.71, z + 0.16, 0.72, 0.04, 0.55, 0.09, ink);
      box(cx, 0.62, z + 0.43, 0.38, 0.09, 0.025, gold);
      turn(cx, 0.78, z + 0.17, 0.1, 0.24, 0.1, metal);
      const stem = new CylinderGeometry(0.08, 0.055, y - 0.83, 8, 1, true);
      sculpt(scene, stem, metal, cx, (0.83 + y) / 2, z + 0.17);
      if (variant) {
        const medal = turn(cx, y + 0.22, z + 0.17, 0.39, 0.39, 0.12, variant === 600 ? gold : 0xd1e5df);
        medal.rotation.x = Math.PI / 2;
        turn(cx, y + 0.22, z + 0.235, 0.315, 0.315, 0.025, ink).rotation.x = Math.PI / 2;
        box(cx, y + 0.22, z + 0.26, 0.34, 0.34, 0.05, jade).rotation.z = Math.PI / 4;
      } else {
        // A rolled rim and a shadowed interior, visible from above.
        const profile = [
          [0.08, 0],
          [0.25, 0.12],
          [0.33, 0.43],
          [0.36, 0.45],
          [0.36, 0.49],
          [0.3, 0.49],
          [0.24, 0.22],
          [0, 0.14],
        ];
        const bowl = new LatheGeometry(
          profile.map(([r, h]) => new Vector2(r, h)),
          12,
        );
        const tint = [];
        for (let j = 0; j < bowl.attributes.position.count; j++) {
          const shade = j % profile.length >= 6 ? 0.34 : 1;
          tint.push(shade, shade, shade);
        }
        bowl.setAttribute("color", new Float32BufferAttribute(tint, 3));
        // Keep the rear edge clear of the lining and the front inside the shelf.
        sculpt(scene, bowl.scale(1, 1, 0.72), metal, cx, y, z + 0.17);
        for (const side of [-1, 1])
          sculpt(scene, new TorusGeometry(0.14, 0.036, 4, 9), metal, cx + side * 0.31, y + 0.29, z + 0.17);
      }
    }
  }

  function feature(x, z) {
    const n = code(at(x, z));
    if (
      !wall.has(n) ||
      !solid(x, z, n) ||
      !solid(x, z - 1, n - 8) ||
      !solid(x, z - 2, wall.get(n)) ||
      !floor(at(x, z + 1))
    )
      return null;
    return n === 568 || n >= 600 ? "display" : "pier";
  }

  // Merge like surfaces along the gallery, including the shaded floor
  // beneath each fixture. Building void is left outside the cutaway.
  function finish(c) {
    if (c.key === "Building/1") return null;
    if (c.key === "Building/6" || c.key === "Building/7") return 0xb95e42;
    const n = code(c);
    if (n === null) throw Error("Unexpected ranking hall bank " + c.key);
    if (!floor(c)) return ink;
    if (n >= 603 || n === 571 || n === 579 || (n >= 555 && n <= 567)) return 0x78aaa0;
    if (n >= 577 || n === 519) return 0xe5c58d;
    return 0xe4ddc3;
  }

  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width;) {
      const color = finish(at(x, z));
      let end = x + 1;
      while (end < width && finish(at(end, z)) === color) end++;
      if (color !== null) box((x + end - 1) / 2, -0.1, z, end - x, 0.2, 1, color);
      x = end;
    }
    for (let x = 0; x < width; x++) {
      const kind = feature(x, z);
      if (kind) {
        let end = x + 1;
        while (feature(end, z) === kind) end++;
        const w = end - x,
          mid = (x + end - 1) / 2;
        if (kind === "display") {
          const emblem = code(at(Math.floor(mid), z));
          showcase(mid, z, w, emblem === 568 ? null : emblem);
        } else {
          box(mid, 1.26, z - 1, w, 2.52, 3, jade);
          slab(mid, 2.524, z - 1, w - 0.16, 0, 2.8, 0.16, 0x285457);
          box(mid, 0.22, z + 0.49, w, 0.44, 0.06, ink);
          box(mid, 2.28, z + 0.49, w, 0.08, 0.06, brass);
          box(mid, 1.31, z + 0.51, 0.26, 0.26, 0.04, gold).rotation.z = Math.PI / 4;
        }
        x = end - 1;
        continue;
      }

      // The northern artwork is on walkable cells. Keep the entire
      // sloping reading surface on the blocked footprint.
      const paired = (dx, n) =>
        solid(x + dx, z, n) &&
        floor(at(x + dx, z - 1)) &&
        code(at(x + dx, z - 1)) === n - 8 &&
        floor(at(x + dx, z + 1));
      const wide = paired(0, 596) && paired(-1, 595) && paired(1, 597);
      if (!wide && !paired(0, 527)) continue;
      const span = wide ? 2.78 : 0.85;
      slab(x, 0.09, z, span, 0.18, 0.79, 0.12, ink).name = "lectern";
      slab(x, 0.2, z, span - 0.12, 0.04, 0.64, 0.1, brass);
      box(x, 0.43, z, span - 0.22, 0.42, 0.5, jade);
      slab(x, 0.66, z, span, 0.12, 0.76, 0.09, brass).rotation.x = 0.32;
      slab(x, 0.735, z + 0.02, span - 0.1, 0, 0.64, 0.06, ink).rotation.x = 0.32;
      for (const side of [-1, 1])
        box(x, 0.744 - side * 0.025, z + 0.03 + side * 0.08, span * 0.54, 0.02, 0.046, gold).rotation.x =
          0.32;
    }
  }
}
