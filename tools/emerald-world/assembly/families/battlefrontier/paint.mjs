import {
  BoxGeometry,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  CylinderGeometry,
  PlaneGeometry,
  RingGeometry,
} from "three";
import { sculpt } from "../../brush/brush.mjs";

const ink = 0x21394e,
  blue = 0x356380,
  steel = 0x8eb3be,
  pearl = 0xe4f1ea;
const mint = 0x85ffdf,
  amber = 0xffbf64,
  rubber = 0x375365;
const bank = "BattleFrontier/";
const rails = new Set([528, 530, 532, 536, 537, 544, 545, 669, 902, 1010, 1016, 1020]);
const sills = new Set([550, 551, 563, 564, 596, 598]);
const gates = new Set([526, 597, 685, 686]);
const runner = new Set([928, 929, 930, 936, 937, 938, 944, 945, 946]);

export function paint({ width, height, cells, border, actors, exits }, scene) {
  scene.userData.indoor = true;
  const hall = border.some((c) => c.key === "General/35");
  const reserved = new Set([...actors, ...exits].map((p) => p.x + "," + p.z));
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? cells[z * width + x] : undefined);
  const code = (c) => (c?.key.startsWith(bank) ? Number(c.key.slice(bank.length)) : null);
  const box = (color, x, y, z, w, h, d) =>
    sculpt(scene, new BoxGeometry(w, h, d, Math.ceil(w / 3), 1, Math.ceil(d / 3)), color, x, y, z);
  const plane = (color, x, y, z, w, d) =>
    sculpt(
      scene,
      new PlaneGeometry(w, d, Math.ceil(w / 2), Math.ceil(d / 2)).rotateX(-Math.PI / 2),
      color,
      x,
      y,
      z,
      1,
    );
  const disc = (color, x, y, z, r, h) => sculpt(scene, new CylinderGeometry(r, r, h, 12), color, x, y, z);

  // Bake the falloff into the ordinary opaque vertex colours.
  function shade(mesh, sample) {
    const p = mesh.geometry.attributes.position,
      rgb = [];
    for (let i = 0; i < p.count; i++) {
      const k = sample(p.getX(i), p.getY(i), p.getZ(i));
      rgb.push(k, k, k);
    }
    mesh.geometry.setAttribute("color", new Float32BufferAttribute(rgb, 3));
    mesh.material.vertexColors = true;
  }

  // A continuous folded moulding. Each course specifies height, throw and finish.
  function profile(x, z, w, courses) {
    // Keep long runs in the same local batches as the underlying wall.
    const sections = Math.ceil(w / 3);
    const points = [],
      colors = [],
      indices = [];
    for (const [y, depth, finish] of courses) {
      const i = points.length / 3;
      const c = new Color(finish);
      for (let j = 0; j <= sections; j++) {
        if (i && j) {
          const b = i + j,
            a = b - sections - 1;
          indices.push(a - 1, a, b - 1, b - 1, a, b);
        }
        points.push(w * (j / sections - 0.5), y, depth);
        colors.push(c.r, c.g, c.b);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    sculpt(scene, geometry, 0xffffff, x, 0, z);
  }

  // Two layers of cut veneer, with the peaks mirrored
  // across the central fitting. Keep the picture within the dado and cornice.
  function marquetry(x, z, w) {
    const span = w - 0.42;
    const reverse = x > (width - 1) / 2;
    profile(x, z, span + 0.08, [
      [0.47, 0.471, 0x653535],
      [0.53, 0.476, 0xf3bd72],
      [1.25, 0.476, 0xf3bd72],
      [1.29, 0.471, 0x603233],
    ]);
    profile(x, z, span, [
      [0.55, 0.478, 0xffd492],
      [1.22, 0.478, 0xbd6146],
    ]);
    for (const [depth, tint, ridge] of [
      [0.481, 0x935142, [0.67, 0.84, 0.72, 1.08, 0.77, 0.89, 0.66]],
      [0.484, 0x354852, [0.81, 0.68, 0.76, 0.62, 0.71, 0.65, 0.83]],
    ]) {
      const points = [],
        indices = [];
      if (reverse) ridge.reverse();
      ridge.forEach((top, i) => {
        const u = span * (i / (ridge.length - 1) - 0.5);
        points.push(u, 0.55, 0, u, top, 0);
        const j = i * 2;
        if (i) indices.push(j - 2, j, j - 1, j - 1, j, j + 1);
      });
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(points, 3));
      g.setIndex(indices);
      sculpt(scene, g, tint, x, 0, z + depth);
    }
  }

  // Walk both axes. A gap, event or elevation change ends a fixture.
  function runs(vertical, classify, draw) {
    const span = vertical ? height : width;
    for (let row = 0; row < (vertical ? width : height); row++) {
      const cell = (i) => (vertical ? at(row, i) : at(i, row));
      const kind = (i) => (vertical ? classify(cell(i), row, i) : classify(cell(i), i, row));
      for (let i = 0, end; i < span; i = end) {
        const k = kind(i);
        end = i + 1;
        while (end < span && cell(end).elevation === cell(i).elevation && kind(end) === k) end++;
        const mid = (i + end - 1) / 2;
        if (k != null) draw(k, vertical ? row : mid, vertical ? mid : row, end - i);
      }
    }
  }

  function floor(c) {
    const n = code(c);
    if (c.collision) return n === 996 ? 0xba9b78 : ink;
    if (c.key === "General/94") return 0xbac9bc;
    if (hall && runner.has(n)) return 0x366f81;
    if (n === 553) return rubber;
    if (n >= 592 && n <= 611 && n % 8 < 4) return 0x629ca7;
    if ([576, 577, 578, 579, 580, 581, 584, 585, 586, 587, 561, 569].includes(n)) return blue;
    if (n === 969 && !c.layer) return 0xd9cdae;
    if (n >= 968) return c.layer ? 0xc6b398 : 0xe0d6ba;
    if (n >= 604 && n <= 614) return 0xa6bfcd;
    return hall ? 0xd4dfce : 0xc9dfe1;
  }
  const fixtures = cells.map((c, i) => fixture(c, i % width, Math.floor(i / width)));
  const part = (x, z) => at(x, z) && fixtures[z * width + x];
  runs(false, floor, (color, x, z, length) => {
    const ground = plane(color, x, 0, z, length, 1);
    shade(ground, (dx, _, dz) => {
      const u = x + dx,
        v = z + dz;
      const rim = (2 * u + 1) / width - 1;
      let k = 1 - 0.2 * rim ** 2;
      if (color === 0xc9dfe1) k *= 0.94 + 0.06 * Math.sin((Math.PI * (v + 0.5)) / height);
      for (let a = Math.ceil(u - 1); a <= u + 1; a++) {
        const kind = part(a, Math.floor(v));
        if (!kind) continue;
        const depth = ["bench", "table", "rail", "divider", "jamb"].includes(kind) ? 0.13 : 0.31;
        k = Math.min(k, 1 - depth * Math.min(1, 2 * (1 - Math.abs(u - a))));
      }
      return k;
    });
  });

  function fixture(c, x, z) {
    if (!c.collision || reserved.has(x + "," + z) || c.key === "Building/1") return;
    const n = code(c);
    if (gates.has(n) || c.behavior === 105) return;
    if (rails.has(n) && c.layer === 1) return [528, 902].includes(n) ? "divider" : "rail";
    if (
      sills.has(n) &&
      [-1, 1].some((dx) => {
        const gate = at(x + dx, z);
        // Walkable door thresholds can sit at player elevation beside zero-height trim.
        return gates.has(code(gate)) && (gate.elevation === c.elevation || gate.behavior === 96);
      })
    )
      return "jamb";
    if (
      n === 825 &&
      [817, 810].every((key, i) => {
        const above = at(x, z - 1 - i);
        return code(above) === key && above.collision && above.elevation === c.elevation;
      })
    )
      return "lift";
    if (hall && c.layer && n >= 856 && n <= 883) return "bench";
    if (n === 996) return "table";
    if (c.behavior === 128) return "counter";
    if (c.key === "Building/2" || c.key === "Building/4") return "panel";
    if (n >= 955 && n <= 983) return "cabin";
    return at(x, z + 1)?.collision ? "back" : "wall";
  }

  function barrier(x, z, length, vertical) {
    const reach = length - 0.34;
    const sections = Math.ceil(reach / 2.6);
    for (let i = 0; i <= sections; i++) {
      const offset = reach * (i / sections - 0.5);
      const a = vertical ? x : x + offset,
        b = vertical ? z + offset : z;
      shade(sculpt(scene, new CylinderGeometry(0.092, 0.15, 0.09, 10), steel, a, 0.045, b), (_, y) =>
        y > 0 ? 0.84 : 0.18,
      );
      disc(steel, a, 0.355, b, 0.064, 0.56);
      disc(amber, a, 0.61, b, 0.084, 0.07);
      disc(pearl, a, 0.68, b, 0.091, 0.08);
    }
    for (const [y, r, color] of [
      [0.32, 0.029, steel],
      [0.56, 0.064, 0x547f93],
    ]) {
      const rod = new CylinderGeometry(r, r, reach, 10, sections);
      if (vertical) rod.rotateX(Math.PI / 2);
      else rod.rotateZ(Math.PI / 2);
      sculpt(scene, rod, color, x, y, z).name = "queue";
    }
  }
  runs(
    true,
    (_, x, z) => (part(x, z) === "divider" ? "divider" : null),
    (_, x, z, length) => barrier(x, z, length, true),
  );
  runs(
    false,
    (_, x, z) => part(x, z),
    (kind, x, z, w) => {
      if (kind === "divider") return;
      if (kind === "rail") return barrier(x, z, w, false);
      if (kind === "table") {
        sculpt(scene, new CylinderGeometry(0.12, 0.22, 0.56, 8), 0x66393a, x, 0.28, z);
        shade(disc(0xb77950, x, 0.59, z, 0.44, 0.1), (_, y) => (y > 0 ? 1 : 0.36));
        sculpt(scene, new RingGeometry(0.34, 0.375, 12).rotateX(-Math.PI / 2), 0xffcd84, x, 0.644, z);
        return;
      }
      if (kind === "bench" || kind === "counter") {
        const h = kind === "bench" ? 0.38 : 0.8;
        box(ink, x, h / 2, z, w - 0.16, h, 0.64);
        shade(box(kind === "bench" ? 0xc46b46 : steel, x, h, z, w - 0.06, 0.14, 0.78), (_, y, d) =>
          y < 0 ? 0.38 : d > 0 ? 1 : 0.7,
        );
        profile(x, z, w - 0.18, [
          [h + 0.015, 0.392, 0x713b39],
          [h + 0.072, 0.392, 0xffba73],
          [h + 0.072, 0.336, 0xe29553],
        ]);
        box(amber, x, h - 0.12, z + 0.33, w - 0.23, 0.035, 0.04);
        return;
      }
      if (kind === "jamb") {
        const side = gates.has(code(at(x - 1, z))) ? -1 : 1;
        const a = x + side * 0.29;
        box(ink, a, 0.89, z, 0.4, 1.78, 0.78);
        shade(
          box(steel, a, 0.93, z + 0.33, 0.32, 1.52, 0.2),
          (u, y) => (y < 0 ? 0.36 : 1) * (u * side > 0 ? 1 : 0.6),
        );
        profile(a, z, 0.38, [
          [1.56, 0.431, blue],
          [1.62, 0.462, amber],
          [1.68, 0.462, 0xbf7341],
          [1.78, 0.39, pearl],
        ]);
        box(mint, a + side * 0.09, 1.08, z + 0.44, 0.055, 0.94, 0.04).name = "jamb";
        box(amber, a, 0.18, z + 0.39, 0.36, 0.09, 0.12);
        return;
      }
      const cabin = kind === "cabin";
      box(ink, x, 0.85, z, w, 1.7, 0.86);
      shade(box(cabin ? 0xbd7045 : blue, x, 0.91, z + 0.42, w - 0.04, 1.41, 0.1), (_, y) =>
        y < 0 ? 0.38 : 1,
      );
      shade(box(cabin ? 0xda9b59 : steel, x, 1.71, z, w, 0.11, 0.96), (_, y, d) =>
        y < 0 ? 0.38 : d < 0 ? 0.64 : 1,
      );
      if (cabin && at(Math.round(x), z + 1)?.collision) return;
      if (kind === "back") return;
      if (kind === "lift") {
        for (const sign of [-1, 1]) {
          const leaf = x + sign * w * 0.24;
          shade(
            box(steel, leaf, 0.8, z + 0.475, w * 0.46, 1.52, 0.035),
            (u, y) => (u * sign < 0 ? 1 : 0.64) * (y < 0 ? 0.52 : 1),
          );
          profile(leaf, z, w * 0.42, [
            [0.12, 0.494, ink],
            [0.16, 0.498, steel],
            [0.24, 0.498, blue],
            [0.27, 0.494, pearl],
          ]);
          for (const dir of [-1, 1])
            sculpt(
              scene,
              new PlaneGeometry(0.58, 0.052),
              amber,
              x + sign * 0.26,
              0.91 + dir * 0.23,
              z + 0.496,
            ).rotation.z = -sign * dir * 0.78;

          box(mint, x + sign * (w / 2 - 0.055), 0.94, z + 0.48, 0.06, 1.21, 0.03);
        }
        box(ink, x, 1.8, z + 0.31, 0.8, 0.23, 0.32);
        box(mint, x, 1.81, z + 0.48, 0.22, 0.105, 0.03).name = "lift";
      } else if (kind === "panel") {
        box(ink, x, 1, z + 0.475, 0.76, 0.87, 0.035);
        profile(x, z, 0.61, [
          [0.67, 0.494, 0x397071],
          [1.28, 0.494, ink],
        ]);
        sculpt(scene, new RingGeometry(0.15, 0.19, 12), amber, x, 1, z + 0.496);
        sculpt(scene, new PlaneGeometry(0.037, 0.15), pearl, x + 0.035, 1.04, z + 0.498).rotation.z = -0.72;
        box(amber, x, 1.35, z + 0.495, 0.62, 0.06, 0.01);
      } else {
        if (cabin && w >= 3) marquetry(x, z, w);
        profile(x, z, w - 0.12, [
          [1.32, 0.471, ink],
          [1.36, 0.491, cabin ? amber : mint],
          [1.41, 0.491, cabin ? 0xffdfa0 : steel],
          [1.5, 0.471, cabin ? 0x653535 : ink],
        ]);
        if (!cabin && w >= 3) {
          // Swept brass returns at the ends of the long steel bays.
          for (const side of [-1, 1]) {
            const end = x + side * (w / 2 - 0.62);
            for (const [offset, tint, length] of [
              [0, steel, 1],
              [0.19, amber, 0.67],
            ])
              sculpt(
                scene,
                new PlaneGeometry(length, 0.074),
                tint,
                end - side * offset,
                0.91 + offset / 3,
                z + 0.475,
              ).rotation.z = side * 0.68;
          }
        }
        if (!cabin && w >= 2)
          profile(x, z, w - 0.14, [
            [0.28, 0.471, ink],
            [0.38, 0.486, 0x426481],
            [0.46, 0.486, blue],
            [0.5, 0.471, steel],
          ]);
      }
    },
  );

  // Recessed lane with paired edge inlays and diagonal grip strips.
  for (const vertical of [false, true]) {
    runs(
      vertical,
      (c) => (code(c) === 553 && !c.collision && !c.layer ? "lane" : null),
      (_, x, z, length) => {
        if (length < 2) return;
        for (const side of [-1, 1])
          plane(
            mint,
            x + (vertical ? side * 0.4 : 0),
            0.006,
            z + (vertical ? 0 : side * 0.4),
            vertical ? 0.036 : length - 0.2,
            vertical ? length - 0.2 : 0.036,
          );
        const count = Math.floor(length * 2.5);
        for (let i = 0; i < count; i++) {
          const offset = length * ((i + 0.5) / count - 0.5);
          const strip = plane(
            0x60808e,
            x + (vertical ? 0 : offset),
            0.009,
            z + (vertical ? offset : 0),
            0.6,
            0.085,
          );
          strip.rotation.y = (vertical ? 0 : Math.PI / 2) + 0.24;
          strip.name = "tread";
        }
      },
    );
  }

  runs(
    false,
    (c) => (!c.collision && [96, 101].includes(c.behavior) ? c.behavior : null),
    (behavior, x, z, w) => {
      plane(ink, x, 0.012, z, w - 0.1, 0.52);
      for (const sign of [-1, 1])
        plane(behavior === 96 ? mint : amber, x + sign * 0.14, 0.018, z, 0.34, 0.08).rotation.y =
          sign * (behavior === 96 ? -0.54 : 0.54);
    },
  );
  runs(
    true,
    (c) => (hall && !c.collision && [936, 938].includes(code(c)) ? code(c) : null),
    (n, x, z, d) => plane(amber, x + (n === 936 ? -0.39 : 0.39), 0.006, z, 0.06, d),
  );
  runs(
    false,
    (c) => (!c.collision && [600, 601, 602, 603].includes(code(c)) ? "court" : null),
    (_, x, z, w) => {
      if (w !== 4) return;
      sculpt(scene, new RingGeometry(1.16, 1.23, 40).rotateX(-Math.PI / 2), pearl, x, 0.007, z, 1);
      // Short opposing arcs and mitred corners on the existing court border.
      for (const side of [-1, 1]) {
        const arc = new RingGeometry(1.31, 1.38, 10, 1, (side * Math.PI) / 2 - 0.68, 1.36);
        sculpt(scene, arc.rotateX(-Math.PI / 2), amber, x, 0.007, z, 1);
        for (const end of [-1, 1]) {
          const a = x + side * 2.34,
            b = z + end * 1.84;
          plane(steel, a - side * 0.5, 0.007, b, 0.8, 0.06);
          plane(steel, a, 0.007, b - end * 0.5, 0.06, 0.8);
          plane(amber, a, 0.007, b, 0.17, 0.17).rotation.y = Math.PI / 4;
        }
      }
    },
  );
}
