import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  PlaneGeometry,
  RingGeometry,
} from "three";
import { sculpt } from "../../brush/brush.mjs";

const ink = 0x393451,
  brass = 0xe9aa51,
  cream = 0xffe3a6,
  berry = 0xb33959;
const tent = (n) => "BattleTent/" + n;

export function paint({ width, height, cells, border, actors, exits }, scene) {
  scene.userData.indoor = true;
  const lawn = border.some((c) => c.key === "General/35");
  const teal = lawn ? 0x286b68 : 0x326481;
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? cells[z * width + x] : undefined);
  const solid = (x, z) => at(x, z)?.collision === 1 && !reserved.has(z * width + x);
  const is = (c, ...codes) => codes.some((n) => c?.key === tent(n));
  const box = (x, y, z, w, h, d, color) =>
    sculpt(scene, new BoxGeometry(w, h, d, Math.ceil(w / 3)), color, x, y, z);
  function cloth(x, z, w, d, color, y = 0) {
    const plane = new PlaneGeometry(w, d, Math.ceil(w / 2), Math.ceil(d / 2));
    return sculpt(scene, plane.rotateX(-Math.PI / 2), color, x, y, z, 1);
  }
  function runs(z, accepts, draw) {
    for (let x = 0; x < width;) {
      const start = x;
      while (x < width && accepts(at(x, z), x)) x++;
      if (x > start) draw((start + x - 1) / 2, x - start);
      else x++;
    }
  }

  // A shallow cut along the crown leaves a pair of polished arrises.
  function batten(x, y, z, w, h, d, yaw = 0) {
    const g = new BoxGeometry(w, h, d, Math.ceil(w / 3), 1, 6);
    const p = g.attributes.position,
      colors = [];
    for (let i = 0; i < p.count; i++) {
      const step = Math.round((6 * Math.abs(p.getZ(i))) / d);
      const top = p.getY(i) > 0;
      if (top && step === 0) p.setY(i, h * 0.25);
      if (top && step === 3) p.setY(i, h * 0.19);
      const tone = !top ? 0x883f32 : [0xad643c, 0xd28647, 0xe5a554, 0xc67538][step];
      colors.push(...new Color(tone).toArray());
    }
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    sculpt(scene, g, 0xffffff, x, y, z).rotation.y = yaw;
  }

  // Roll the edges in towards the seam without widening the seat or worktop.
  function pad(x, y, z, w, h, d, color) {
    const g = new BoxGeometry(w, h, d, 1, 3, 1);
    const p = g.attributes.position,
      colors = [];
    for (let i = 0; i < p.count; i++) {
      const level = Math.round(3 * (p.getY(i) / h + 0.5));
      const tuck = level === 3 ? 0.065 : level === 0 ? 0.025 : 0;
      p.setX(i, p.getX(i) * (1 - (2 * tuck) / w));
      p.setZ(i, p.getZ(i) * (1 - (2 * tuck) / d));
      const tone = [0.53, 0.74, 1.14, 1][level];
      colors.push(tone, tone, tone);
    }
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    sculpt(scene, g, color, x, y, z);
  }

  function mast(x, z, h) {
    // Turn the socket, ferrule and finial together, omitting buried end caps.
    const turn = (low, high, bottom, top, color) =>
      sculpt(
        scene,
        new CylinderGeometry(top, bottom, high - low, 10, 1, true),
        color,
        x,
        (low + high) / 2,
        z,
      );
    turn(0, 0.14, 0.39, 0.35, ink);
    turn(0.14, 0.19, 0.35, 0.29, 0x76504a);
    turn(0.19, 0.34, 0.29, 0.19, teal);
    turn(0.34, 0.41, 0.19, 0.17, brass);
    turn(0.41, 0.43, 0.17, 0.095, 0x713835);
    // The wider shoulder on the full-height poles bears against the rail.
    const shoulder = h > 2 ? 0.15 : 0.112;
    turn(0.43, h - 0.21, 0.095, 0.067, 0x974d39);
    turn(h - 0.21, h - 0.16, 0.067, shoulder, brass);
    turn(h - 0.16, h - 0.12, shoulder, 0.112, 0x995333);
    turn(h - 0.12, h - 0.06, 0.112, 0.112, 0xbf743d);
    turn(h - 0.06, h, 0.112, 0.145, brass);
    turn(h, h + 0.16, 0.145, 0, cream);
  }

  function curtain(x, z, w) {
    const bays = Math.max(1, Math.round(w / 3)),
      steps = bays * 20;
    const span = w / bays;
    // Gather the canopy at its ties. Cut the binding on the very same
    // curve as the red cloth so it stays seated even in the deeper folds.
    function drop(color, rows) {
      const g = new PlaneGeometry(w, 1, steps, rows.length - 1);
      const p = g.attributes.position,
        colors = [];
      for (let i = 0; i < p.count; i++) {
        const u = (p.getX(i) + w / 2) / span;
        const [y, sag, depth, amplitude, dye] = rows[Math.floor(i / (steps + 1))];
        const bow = Math.sin(Math.PI * u) ** 2;
        const fold = Math.cos(8 * Math.PI * u + 0.55 * sag * Math.sin(2 * Math.PI * u));
        p.setXYZ(i, p.getX(i), y - sag * bow, depth + amplitude * fold);
        const tone = dye * (0.88 + 0.12 * fold);
        colors.push(tone, tone, tone);
      }
      g.setAttribute("color", new Float32BufferAttribute(colors, 3));
      g.computeVertexNormals();
      sculpt(scene, g, color, x, 0, z);
    }
    drop(teal, [
      [2.41, 0, 0, 0.035, 0.62],
      [1.33, 0.24, -0.018, 0.068, 1],
      [0, 0, 0, 0.09, 0.78],
    ]);
    drop(berry, [
      [2.41, 0, 0.14, 0.035, 0.64],
      [2.21, 0.21, 0.16, 0.064, 1],
      [2, 0.38, 0.13, 0.062, 0.92],
    ]);
    drop(cream, [
      [2, 0.38, 0.13, 0.062, 0.92],
      [1.89, 0.38, 0.13, 0.062, 0.84],
    ]);
    batten(x, 2.44, z + 0.08, w, 0.085, 0.35);

    // Tension each pair from the lip of the rail to a pinned central fold.
    for (let i = 0; i < bays; i++) {
      const center = x + (i + 0.5) * span - w / 2;
      const reach = span / 2 - 0.06;
      for (const side of [-1, 1]) {
        const cord = new CylinderGeometry(0.022, 0.022, Math.hypot(reach, 0.53), 5, 1, true);
        sculpt(scene, cord, brass, center + (side * reach) / 2, 2.145, z + 0.232).rotation.z =
          -side * Math.atan2(reach, 0.53);
      }
      const pin = new CylinderGeometry(0.055, 0.096, 0.105, 8).rotateX(Math.PI / 2);
      sculpt(scene, pin, brass, center, 1.88, z + 0.225);
    }
  }

  const middle = (width - 1) / 2;
  const passage = cells.some((c) => is(c, 570, 571));
  cloth(middle, (height - 1) / 2, width, height, lawn ? 0x91b775 : passage ? 0xc58a66 : 0xe0ba89);

  for (let z = 0; z < height; z++) {
    // A passable backdrop must sit behind the field, even behind actor templates.
    runs(
      z,
      (c, x) => {
        const lower = at(x, z + 1);
        if (!lower || c.layer || c.behavior || lower.layer || lower.behavior) return false;
        if (
          is(c, 517, 581, 582, 583) &&
          is(lower, 525, 589, 590, 591) &&
          !c.collision &&
          !lower.collision &&
          z === 0
        )
          return true;
        return (
          solid(x, z) &&
          solid(x, z + 1) &&
          ((is(c, 517) && c.elevation === 3 && is(lower, 525)) ||
            (is(c, 514, 515, 518, 519, 610, 612) && is(lower, 522, 523, 526, 527, 618, 620)))
        );
      },
      (x, w) => {
        const back = !at(Math.round(x), z).collision;
        const line = z + (back ? -1.32 : 0.58);
        curtain(x, line, w);
        const inset = w / 2 - 0.42;
        mast(x - inset, line + 0.39, 2.62);
        if (w > 1) mast(x + inset, line + 0.39, 2.62);
      },
    );

    // Reception wings stop at the attendant's aisle.
    runs(
      z,
      (c, x) => {
        const rail = at(x, z - 1);
        return (
          solid(x, z) &&
          solid(x, z - 1) &&
          c.layer === 1 &&
          c.elevation === 0 &&
          !c.behavior &&
          is(c, 640, 641, 642, 643, 644, 645, 646, 647) &&
          is(rail, 632, 633, 634, 635, 636, 637, 638, 639) &&
          !rail.layer
        );
      },
      (x, w) => {
        box(x, 0.38, z - 0.45, w - 0.08, 0.76, 1.66, teal);
        box(x, 0.17, z + 0.39, w - 0.12, 0.09, 0.05, ink);
        box(x, 0.67, z + 0.39, w - 0.12, 0.06, 0.05, brass);
        box(x, 0.83, z - 0.45, w, 0.14, 1.8, 0x984939);
        // The writing surface sits within the worn wood lip.
        box(x, 0.908, z - 0.45, w - 0.07, 0.016, 1.73, brass);
        box(x, 0.919, z - 0.45, w - 0.18, 0.012, 1.62, 0xa55738);
        pad(x, 0.931, z - 0.45, w - 0.25, 0.028, 1.55, cream);
        for (const side of [-1, 1]) {
          const edge = x + side * (w / 2 - 0.25);
          box(edge, 0.42, z + 0.39, 0.13, 0.44, 0.065, berry);
          cloth(edge, z + 1.85, 0.065, 2.7, berry, 0.009);
        }
      },
    );

    // Low upholstered returns behind reception and around the indoor court.
    runs(
      z,
      (c, x) =>
        solid(x, z) && is(c, 616, 617, 622, 623) && solid(x, z - 1) && is(at(x, z - 1), 608, 609, 614, 615),
      (x, w) => {
        box(x, 0.26, z - 0.43, w - 0.08, 0.52, 1.7, ink);
        pad(x, 0.58, z - 0.43, w - 0.04, 0.12, 1.76, berry);
        pad(x, 0.77, z - 1.14, w - 0.08, 0.34, 0.27, teal);
      },
    );
    runs(
      z,
      (c, x) => solid(x, z) && is(c, 656, 657, 660),
      (x, w) => {
        if (w < 2) return;
        box(x, 0.15, z, w, 0.3, 0.54, ink);
        batten(x, 0.35, z, w, 0.1, 0.6);
      },
    );
    runs(
      z,
      (c) => !c.collision && c.behavior === 101 && is(c, 540, 541, 549, 558, 559, 778, 779, 780),
      (x, w) => {
        cloth(x, z, w, 0.94, berry, 0.016);
        for (const dz of [-0.35, 0.35]) cloth(x, z + dz, w, 0.045, cream, 0.023);
      },
    );

    for (let x = 0; x < width; x++) {
      const c = at(x, z);
      if (solid(x, z) && is(c, 658, 659) && !(solid(x, z - 1) && is(at(x, z - 1), 658, 659))) {
        let length = 1;
        while (solid(x, z + length) && is(at(x, z + length), 658, 659)) length++;
        const mid = z + (length - 1) / 2;
        box(x, 0.15, mid, 0.54, 0.3, length, ink);
        batten(x, 0.35, mid, length, 0.1, 0.6, Math.PI / 2);
      }
      if (
        solid(x, z) &&
        is(c, 546, 551, 552, 560, 661, 624, 631) &&
        [at(x - 1, z), at(x + 1, z), at(x, z + 1)].some((n) => n?.collision === 0)
      )
        mast(x, z, is(c, 624, 631, 546, 551) ? 1.65 : 0.84);
      if (solid(x, z) && is(c, 542) && c.behavior === 131 && c.layer === 1) {
        box(x, 0.46, z, 0.76, 0.92, 0.64, ink);
        box(x, 1, z, 0.84, 0.67, 0.55, cream);
        box(x, 1, z + 0.29, 0.67, 0.48, 0.04, teal);
        box(x, 0.56, z + 0.33, 0.37, 0.045, 0.04, brass);
      }
      if (is(c, 619) && c.behavior === 105 && is(at(x, z - 1), 611) && solid(x, z - 1)) {
        // Seat the lintel on the two rails behind the opening.
        box(x, 2.265, z - 0.87, 1.05, 0.23, 0.32, berry);
        batten(x, 2.4, z - 0.765, 1.14, 0.06, 0.51);
      }
      if (
        lawn &&
        c.behavior === 22 &&
        c.layer === 1 &&
        (c.key === "General/200" || c.key === "General/202")
      ) {
        const side = c.key === "General/200" ? 0 : 2;
        let length = 1;
        while (at(x, z + length)?.key === "General/" + (208 + side)) length++;
        if (at(x, z + length)?.key === "General/" + (216 + side)) {
          cloth(x, z + length / 2, 0.94, length + 1, 0x508676, 0.006);
          cloth(x, z + length / 2, 0.12, length + 0.7, 0x99c7a1, 0.012);
        }
      }
      if (lawn && c.key === "General/13" && c.behavior === 2) {
        for (const side of [-1, 1])
          cloth(x + side * 0.14, z + side * 0.08, 0.09, 0.27, 0x65985f, 0.006).rotation.y = side * 0.52;
      }
    }
  }

  // Fold the selvage back in a mitre at the ends of each woven border.
  function edging(x, z, w, d, color, y) {
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const cx = x + sx * (w / 2 - 0.22),
          cz = z + sz * (d / 2 - 0.22);
        cloth(cx, cz, 0.54, 0.06, color, y).rotation.y = (sx * sz * Math.PI) / 4;
        cloth(cx + sx * 0.085, cz + sz * 0.085, 0.115, 0.115, color, y).rotation.y = Math.PI / 4;
      }
  }

  if (passage) {
    cloth(middle, (height - 1) / 2, 2.6, height, teal, 0.005);
    edging(middle, (height - 1) / 2, 2.3, height - 2, 0x82acac, 0.012);
    for (const side of [-1, 1]) cloth(middle + side * 1.19, (height - 1) / 2, 0.08, height, brass, 0.01);
  }

  // Infer the woven court from contiguous horizontal bands of the same bank.
  const base = lawn ? 688 : 736;
  const weave = new Set();
  for (let row = 0; row < 5; row++) for (let col = 0; col < 6; col++) weave.add(tent(base + 8 * row + col));
  const band = (c) => c && !c.collision && !c.layer && !c.behavior && !c.elevation && weave.has(c.key);
  for (let z = 0; z < height; z++)
    runs(z, band, (x, w) => {
      if (w < 3 || band(at(Math.floor(x), z - 1))) return;
      let d = 1;
      while (Array.from({ length: w }, (_, i) => at(x - (w - 1) / 2 + i, z + d)).every(band)) d++;
      if (d < 3) return;
      const center = z + (d - 1) / 2;
      cloth(x, center, w, d, ink, 0.006);
      cloth(x, center, w - 0.18, d - 0.18, cream, 0.012);
      cloth(x, center, w - 0.32, d - 0.32, lawn ? teal : berry, 0.018);
      edging(x, center, w - 0.32, d - 0.32, lawn ? 0x73aba0 : 0xe18870, 0.024);
      cloth(x, center, w - 0.32, 0.06, cream, 0.024);
      for (const radius of [0.48, 1.12])
        sculpt(
          scene,
          new RingGeometry(radius - 0.07, radius, 40).rotateX(-Math.PI / 2),
          cream,
          x,
          0.03,
          center,
          1,
        );
    });
}
