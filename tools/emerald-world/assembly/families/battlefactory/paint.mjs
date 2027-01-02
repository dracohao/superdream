import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  Float32BufferAttribute,
  CylinderGeometry,
  PlaneGeometry,
  RingGeometry,
} from "three";
import { sculpt } from "../../brush/brush.mjs";

const ink = 0x233848,
  steel = 0x527281,
  edge = 0x8fafb7,
  enamel = 0xe9e4c9;
const amber = 0xe6a452,
  mint = 0x77c6b6,
  deck = 0xa7bdbb;

// Fired enamel thins at the rolled edge. Keep the broad face flat-lit,
// with exposed primer at the front corners and a cooler rear lip.
function lid(w, d, h, face, rim) {
  const g = new BufferGeometry(),
    points = [],
    normals = [],
    colors = [],
    indices = [];
  // Only the leading corners roll around. The back butts against the hinge.
  const q = Math.SQRT1_2;
  const outline = [
    [0, 1],
    [q, q],
    [1, 0],
    [q, -q],
    [-q, -q],
    [-1, 0],
    [-q, q],
    [0, 1],
  ];
  const n = outline.length;
  for (const top of [false, true]) {
    const inset = top ? 0.04 : 0,
      r = 0.13 - inset;
    for (const [i, [u, v]] of outline.entries()) {
      const side = i < n / 2 ? 1 : -1,
        rear = v < 0;
      const x = rear ? side * (w / 2 - inset) : side * (w / 2 - 0.13) + r * u;
      const z = rear ? inset - d / 2 : d / 2 - 0.13 + r * v;
      points.push(x, top ? h : 0, z);
      normals.push(top ? 0 : 0.8 * u, top ? 1 : 0.6, top ? 0 : 0.8 * v);
      const tint = new Color(top ? face : v === q ? 0xb98051 : rim);
      colors.push(...tint.multiplyScalar(rear ? 0.78 : 1).toArray());
      const j = (i + 1) % n;
      if (!top) indices.push(i, j, i + n, i + n, j, j + n);
      else if (i > 0 && i < n - 1) indices.push(n, i + n, j + n);
    }
  }
  g.setIndex(indices);
  for (const [name, values] of [
    ["position", points],
    ["normal", normals],
    ["color", colors],
  ])
    g.setAttribute(name, new Float32BufferAttribute(values, 3));
  return g;
}

export function paint({ cells, width, height, actors, exits, border }, scene) {
  if (!border.every((c) => c.key === "Building/1") || !cells.every((c) => c.key.startsWith("BattleFactory/")))
    throw Error("Expected Building/BattleFactory interior");
  scene.userData.indoor = true;
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => x + "," + z));
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? cells[z * width + x] : undefined);
  const code = (c) => (c ? Number(c.key.split("/")[1]) : -1);
  const plain = (c, elevation) => c && !c.collision && !c.layer && !c.behavior && c.elevation === elevation;
  const solid = (x, z) => at(x, z)?.collision === 1 && !reserved.has(x + "," + z);

  function plate(x, z, w, d, color, y = 0) {
    return sculpt(
      scene,
      new PlaneGeometry(w, d, Math.ceil(w / 4), Math.ceil(d / 4)).rotateX(-Math.PI / 2),
      color,
      x,
      y,
      z,
      1,
    );
  }
  function box(x, z, base, w, d, h, color) {
    return sculpt(
      scene,
      new BoxGeometry(w, h, d, Math.ceil(w / 4), 1, Math.ceil(d / 4)),
      color,
      x,
      base + h / 2,
      z,
    );
  }
  function ring(x, z, radius, thickness, color, y, start = 0, arc = 2 * Math.PI) {
    const segments = Math.max(16, Math.ceil(arc * (radius > 1 ? 11 : 6)));
    sculpt(
      scene,
      new RingGeometry(radius - thickness, radius, segments, 1, start, arc).rotateX(-Math.PI / 2),
      color,
      x,
      y,
      z,
      1,
    );
  }

  // Bent retaining straps. Extend the tangents into straight feet.
  function bracket(x, y, z, side, radius, color, material, end = 1) {
    const g = new RingGeometry(radius * 0.62, radius, 5, 1, 0, Math.PI / 2);
    const p = g.attributes.position;
    for (const i of [0, 6]) {
      p.setY(i, -radius * 0.75);
      p.setX(i + 5, -radius * 0.75);
    }
    g.rotateX(-Math.PI / 2);
    sculpt(scene, g, color, x, y, z, material).scale.set(side, 1, -end);
  }

  // Opposing halves of the court advance by eight codes per row.
  // The left shoulder reuses two upper strips from the opposite half.
  const panel = (c) => plain(c, 0) && code(c) >= 624 && code(c) <= 812;
  if (
    cells.every(panel) &&
    cells.every(
      (c, i) =>
        i < width ||
        code(c) === code(cells[i - width]) + 8 ||
        (code(cells[i - width]) <= 639 && code(c) >= 736 && code(c) <= 740),
    )
  ) {
    const x = (width - 1) / 2,
      z = (height - 1) / 2,
      r = Math.min(width, height) * 0.36;
    plate(x, z, width, height, ink);
    plate(x, z, width - 1.8, height - 0.9, steel, 0.005);
    plate(x, z, width - 2, height - 1.1, 0x416272, 0.01);
    plate(x, z, width - 2, 0.06, edge, 0.015);
    ring(x, z, r, 0.09, edge, 0.02);
    ring(x, z, 0.94, 0.12, enamel, 0.02);
    ring(x, z, 0.63, 0.04, mint, 0.02);
    for (const s of [-1, 1]) {
      const accent = s < 0 ? mint : amber;
      for (const side of [-1, 1]) {
        const cx = x + side * (width / 2 - 1.67),
          cz = z + s * (height / 2 - 1.22);
        bracket(cx, 0.015, cz, side, 0.67, steel, 1, s);
        bracket(cx, 0.019, cz, side, 0.47, accent, 1, s);
      }
      ring(x, z, r - 0.18, 0.16, accent, 0.02, (-s * Math.PI) / 2 - 0.69, 1.38);
      plate(x, z + s * (r - 1.1), 2.5, 0.09, accent, 0.02);
      for (const side of [-1, 1])
        plate(x + side * (width / 2 - 0.94), z + (s * r) / 2, 0.08, r - 0.25, accent, 0.02);
    }
    return;
  }

  // A matched pair of rails continues south into a distinct return cap.
  const channels = new Set();
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const level = at(x, z).elevation;
      function pair(row, left) {
        return [0, 1].every((i) => {
          const c = at(x + i, row);
          return plain(c, level) && code(c) === left + i && !reserved.has([x + i, row].join(","));
        });
      }
      if (!pair(z, 534) || pair(z - 1, 534)) continue;
      let end = z + 1;
      while (pair(end, 534)) end++;
      if (!pair(end, 550)) continue;
      const length = end - z + 1,
        mid = (end + z) / 2;
      for (let row = z; row <= end; row++) for (const col of [x, x + 1]) channels.add(row * width + col);
      box(x + 0.5, mid, -0.16, 2, length, 0.04, ink).name = "belt bed";
      for (const side of [-1, 1]) {
        box(x + 0.5 + side * 0.89, mid, -0.12, 0.22, length, 0.12, steel);
        plate(x + 0.5 + side * 0.84, mid, 0.045, length - 0.15, enamel, 0.006);
        box(x + 0.5, mid + side * (length / 2 - 0.09), -0.12, 1.56, 0.18, 0.12, edge);
      }
      const step = (length - 0.36) / (length * 3);
      for (let i = 0; i < length * 3; i++) {
        const row = z - 0.32 + step * (i + 0.5);
        // Rolled leading edge, burnished by the return rollers.
        const tread = new PlaneGeometry(1.49, step - 0.03, 1, 3).rotateX(-Math.PI / 2);
        const p = tread.attributes.position;
        for (const i of [0, 1]) {
          p.setY(i, -0.075);
          p.setZ(i + 2, p.getZ(i) + 0.025);
          p.setZ(i + 4, p.getZ(i + 6));
          p.setY(i + 6, -0.075);
        }
        tread.computeVertexNormals();
        const tones = [ink, 0x7793a0, 0x405665, ink];
        tread.setAttribute(
          "color",
          new Float32BufferAttribute(
            tones.flatMap((c) => {
              const rgb = new Color(c).toArray();
              return [...rgb, ...rgb];
            }),
            3,
          ),
        );
        sculpt(scene, tread, 0xffffff, x + 0.5, -0.045, row);
        if (i % 6 === 1)
          for (const s of [-1, 1])
            plate(x + 0.5 + s * 0.16, row, 0.36, 0.064, amber, -0.038).rotation.y = s * 0.38;
      }
    }

  // In the open bays the machinery is beneath the walking surface.
  // Trace the clear span between successive uprights with a flush inspection plate.
  const upright = (x, z) => solid(x, z) && code(at(x, z)) === 538;
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!upright(x, z) || !plain(at(x + 1, z), 0) || plain(at(x + 1, z - 1), 0)) continue;
      let right = x + 1;
      while (plain(at(right, z), 0)) right++;
      if (!upright(right, z) || right - x < 4) continue;
      let end = z;
      while (upright(x, end) && upright(right, end)) {
        const span = cells.slice(end * width + x + 1, end * width + right);
        if (!span.every((c, i) => plain(c, 0) && !reserved.has([x + i + 1, end].join(",")))) break;
        end++;
      }
      if (end - z < 2) continue;
      const cx = (x + right) / 2,
        cz = (z + end - 1) / 2;
      plate(cx, cz, right - x - 1, end - z, steel, 0.005);
      plate(cx, cz, right - x - 1.3, end - z - 0.25, ink, 0.01);
      ring(cx, cz, 0.84, 0.13, edge, 0.015);
      ring(cx, cz, 0.55, 0.05, mint, 0.015);
      for (const s of [-1, 1]) plate(cx + s * 1.06, cz, 0.07, end - z - 0.65, amber, 0.015);
    }

  const covered = new Set(channels);
  function role(x, z) {
    const c = at(x, z);
    if (!c || covered.has(z * width + x)) return null;
    if (!solid(x, z) || c.elevation !== 0) return "floor";
    if (c.layer === 1 && c.behavior === 128) return "counter";
    if (c.behavior === 131) return "terminal";
    if (c.layer === 1) return "cabinet";
    return code(c) === 538 ? "spine" : "wall";
  }

  // Keep counters below the attendants' faces. Wall panels share a sill and
  // crown, with a recessed inspection wheel on exposed wide spans.
  function fixture(x, mid, w, depth, kind) {
    const wall = kind === "wall" || kind === "spine";
    const h = wall ? (kind === "spine" ? 1.78 : 1.52) : kind === "terminal" ? 1.12 : 0.64;
    const z = mid + (depth - 1) / 2 - 0.2;
    box(x, mid - 0.1, 0, w, depth - 0.2, h, ink);
    box(x, mid - 0.09, 0.11, w - 0.05, depth - 0.18, h - 0.22, wall ? steel : edge);
    const front = mid + depth / 2 - 0.2;
    if (wall) box(x, mid - 0.1, h, w, depth - 0.2, 0.075, edge);
    sculpt(
      scene,
      lid(
        w - (wall ? 0.15 : 0),
        depth - (wall ? 0.42 : 0.2),
        wall ? 0.029 : 0.075,
        wall ? 0x426876 : enamel,
        wall ? ink : 0x93866c,
      ),
      0xffffff,
      x,
      h + (wall ? 0.075 : 0),
      mid - 0.1,
    );
    if (wall) {
      if (depth > 1)
        for (const side of [-1, 1]) {
          bracket(x + side * (w / 2 - 0.32), h + 0.11, front - 0.39, side, w === 1 ? 0.16 : 0.21, edge, 0);
          // Half-barrel seated on the crown, with its leaf folded over the lid.
          const pin = x + side * (w / 2 - 0.32),
            seam = mid - depth / 2 + 0.105;
          const barrel = new CylinderGeometry(0.035, 0.035, 0.34, 4, 1, false, 0, Math.PI);
          sculpt(scene, barrel.rotateZ(Math.PI / 2).scale(1, 1, 2), 0xb98e5f, pin, h + 0.075, seam);
          sculpt(
            scene,
            new PlaneGeometry(0.18, 0.18).rotateX(-Math.PI / 2),
            0x9f7956,
            pin,
            h + 0.11,
            seam + 0.09,
          );
        }
      box(x, z + 0.525, h - 0.24, w - 0.22, 0.03, 0.065, 0x87b3aa);
      if (w >= 2) {
        // Tapered cast bezel and recessed gasket around the axle.
        for (const [outer, inner, offset, color] of [
          [0.48, 0.45, 0.54, ink],
          [0.42, 0.36, 0.58, 0xb9cdc4],
          [0.31, 0.28, 0.62, 0x355463],
          [0.14, 0.105, 0.66, amber],
        ]) {
          const segments = inner < 0.2 ? 8 : 12;
          sculpt(
            scene,
            new CylinderGeometry(inner, outer, 0.05, segments, 1, true).rotateX(Math.PI / 2),
            color,
            x,
            0.68,
            z + offset,
          );
          sculpt(scene, new CircleGeometry(inner, segments), color, x, 0.68, z + offset + 0.025);
        }
      }
    } else if (kind === "counter") {
      box(x, z + 0.525, 0.32, w - 0.15, 0.025, 0.09, steel);
      plate(x, mid - 0.1, w - 0.2, 0.24, steel, h + 0.08);
      plate(x, mid - 0.1, 0.42, 0.15, 0x87b3aa, h + 0.086);
    } else {
      box(x, z + 0.53, h - 0.32, w - 0.2, 0.03, 0.17, ink);
      sculpt(
        scene,
        new CylinderGeometry(0.04, 0.04, 0.32, 6).rotateZ(Math.PI / 2),
        0xc59760,
        x,
        h - 0.24,
        z + 0.55,
      );
    }
  }

  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width;) {
      const kind = role(x, z);
      if (!kind) {
        x++;
        continue;
      }
      let end = x + 1;
      while (end < width && role(end, z) === kind) end++;
      let bottom = z + 1;
      rows: while (bottom < height) {
        for (let col = x; col < end; col++) if (role(col, bottom) !== kind) break rows;
        bottom++;
      }
      for (let row = z; row < bottom; row++)
        for (let col = x; col < end; col++) covered.add(row * width + col);
      const cx = (x + end - 1) / 2,
        cz = (z + bottom - 1) / 2;
      plate(cx, cz, end - x, bottom - z, deck);
      if (kind !== "floor") fixture(cx, cz, end - x, bottom - z, kind);
      x = end;
    }
    for (let x = 0; x < width; x++) {
      const c = at(x, z);
      if (c.behavior === 105 && !c.collision && solid(x - 1, z) && solid(x + 1, z)) {
        plate(x, z, 1, 1, ink, 0.005);
        for (const s of [-1, 1]) plate(x + s * 0.43, z, 0.07, 0.95, amber, 0.01);
      }
      if (c.behavior === 101 && at(x + 1, z)?.behavior === 101) plate(x + 0.5, z, 1.88, 0.17, amber, 0.005);
    }
  }
}
