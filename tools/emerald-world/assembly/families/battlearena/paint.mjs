import { BoxGeometry, PlaneGeometry, RingGeometry, Float32BufferAttribute } from "three";
import { sculpt } from "../../brush/brush.mjs";

const cedar = 0x804432,
  ink = 0x482e2b,
  cane = 0xe1ae65,
  red = 0xb34530;
const between = (n, a, b) => n >= a && n <= b;

function runner(n) {
  return between(n, 642, 644) || between(n, 650, 652) || between(n, 668, 670) || between(n, 660, 662);
}

function surface(n) {
  if (n === 1) return 0x322528; // empty space between passage arms
  if (between(n, 552, 591)) return 0xdba768;
  if (runner(n)) return 0xb75739;
  if (n === 535 || n === 637 || between(n, 629, 631)) return 0xaf754e;
  if (n === 513 || n === 622 || n === 623) return 0xd19a60;
  return 0xc48853;
}

export function paint({ width, height, cells, border, actors, exits }, scene) {
  scene.userData.indoor = true;
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  const grid = cells.map((cell, i) => {
    const n = Number(cell.key.split("/")[1]);
    if (cell.key !== (n < 512 ? "Building/" : "BattleArena/") + n)
      throw Error("Unexpected arena bank " + cell.key);
    return {
      n,
      level: cell.elevation,
      open: !cell.collision,
      solid: cell.collision !== 0 && !reserved.has(i),
    };
  });
  if (border.some((c) => !c.key.startsWith("Building/"))) throw Error("Unexpected arena border");
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? grid[z * width + x] : undefined);
  function box(x, y, z, w, h, d, color) {
    return sculpt(scene, new BoxGeometry(w, h, d), color, x, y, z);
  }
  // Ease the upper arris without widening the rail or raising the seat.
  function eased(x, y, z, w, h, d, color) {
    const g = new BoxGeometry(w, h, d, 1, 2, 1);
    const p = g.attributes.position,
      cut = 0.03;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > 0) {
        p.setX(i, p.getX(i) * (1 - (2 * cut) / w));
        p.setZ(i, p.getZ(i) * (1 - (2 * cut) / d));
      } else if (p.getY(i) === 0) p.setY(i, h / 2 - cut);
    }
    g.computeVertexNormals();
    sculpt(scene, g, color, x, y, z);
  }
  function face(x, y, z, w, h, color) {
    return sculpt(scene, new PlaneGeometry(w, h), color, x, y, z);
  }
  function strip(x, z, w, d, color, y = 0.009, material = 0) {
    return sculpt(scene, new PlaneGeometry(w, d).rotateX(-Math.PI / 2), color, x, y, z, material);
  }

  // Coalesce matching spans. Floor shading varies continuously across run ends.
  function runs(classify, draw) {
    for (let z = 0; z < height; z++) {
      for (let x = 0; x < width;) {
        const start = x,
          kind = classify(at(x, z), x, z);
        do {
          x++;
        } while (x < width && classify(at(x, z), x, z) === kind);
        if (kind) draw(kind, (start + x - 1) / 2, z, x - start, start);
      }
    }
  }
  runs(
    (c) => surface(c.n),
    (color, x, z, w) => {
      const g = new PlaneGeometry(w, 1, w).rotateX(-Math.PI / 2);
      const p = g.attributes.position,
        rgb = [];
      for (let i = 0; i < p.count; i++) {
        const u = x + p.getX(i),
          v = z + p.getZ(i);
        const light = 0.94 + 0.055 * Math.sin(u * 0.67 + v) + 0.034 * Math.cos(v * 2.3 - u);
        rgb.push(light, light, light);
      }
      g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
      sculpt(scene, g, color, x, 0, z, 1);
    },
  );

  // Long floorboards, with staggered end joints. Stop at the runner,
  // tatami and the void between the two arms of the passage.
  runs(
    (c) => c.open && !runner(c.n) && !between(c.n, 552, 591) && c.n !== 1 && c.n !== 535,
    (_, x, z, w, start) => {
      for (const offset of [-0.25, 0.25]) {
        strip(x, z + offset - 0.238, w, 0.024, 0x995e40, 0.003, 1);
        const phase = (z * 2 + (offset > 0 ? 1 : 0)) * 2.3;
        for (let u = phase % 4.2; u < start + w - 0.55; u += 4.2)
          if (u > start - 0.45) strip(u, z + offset + 0.006, 0.024, 0.464, 0xa36944, 0.003, 1);
      }
    },
  );

  // A rebated nosing along the passage sill, returned into the jambs.
  runs(
    (c) => c.open && c.n === 535,
    (_, x, z, w) => {
      strip(x, z + 0.39, w, 0.17, cedar);
      strip(x, z + 0.34, w, 0.038, cane, 0.013);
      for (const side of [-1, 1]) strip(x + side * (w / 2 - 0.065), z - 0.095, 0.13, 0.8, cedar);
    },
  );

  // The split entrance runner continues in two sections across the lobby.
  runs(
    (c) => c.open && runner(c.n),
    (_, x, z, w, start) => {
      if (w < 2) return;
      const hem = (end) => (runner(at(start, z + end)?.n) ? 0 : 0.11);
      const center = z + (hem(-1) - hem(1)) / 2,
        length = 1 - hem(-1) - hem(1);
      for (const side of [-1, 1]) {
        if (hem(side)) {
          strip(x, z + side * 0.445, w, 0.11, ink);
          strip(x, z + side * 0.416, w - 0.16, 0.04, cane, 0.013);
        }
        strip(x + side * (w / 2 - 0.15), center, 0.11, length, cane);
        strip(x + side * (w / 2 - 0.26), center, 0.04, length, ink);
      }
    },
  );

  // Only a complete open panel gets the chalk oval. All markings stay underfoot.
  const panel = (c) => c?.open && between(c.n, 552, 591);
  runs(
    (c) => panel(c) && c.level + 1,
    (level, x, z, w, start) => {
      if (w < 3 || panel(at(start, z - 1))) return;
      let d = 0;
      while (panel(at(start, z + d))) {
        for (let i = start; i < start + w; i++) {
          const c = at(i, z + d);
          if (!panel(c) || c.level + 1 !== level) return;
        }
        d++;
      }
      if (d < 3) return;
      const mid = z + (d - 1) / 2;
      // Rush panels meet under narrow cloth seams. A folded dark binding
      // protects the outer ends, with a straw welt just inside the fold.
      for (let i = 1; i < w / 2; i++) strip(start - 0.5 + 2 * i, mid, 0.046, d - 0.32, 0xb7824a, 0.005);
      strip(x, mid, w - 0.32, 0.036, 0xb7824a, 0.006);
      for (const side of [-1, 1]) {
        strip(x, mid + side * (d / 2 - 0.08), w, 0.16, ink);
        strip(x + side * (w / 2 - 0.08), mid, 0.16, d - 0.32, ink);
        strip(x, mid + side * (d / 2 - 0.12), w - 0.24, 0.032, cane, 0.014);
        strip(x + side * (w / 2 - 0.12), mid, 0.032, d - 0.272, cane, 0.014);
      }
      for (const [inner, outer, color] of [
        [0.93, 1, red],
        [0.88, 0.915, 0xffe2a1],
      ]) {
        const ring = new RingGeometry(inner, outer, 48).rotateX(-Math.PI / 2);
        sculpt(scene, ring.scale(w * 0.45, 1, d * 0.44), color, x, 0.012, mid);
      }
      for (const side of [-1, 1]) strip(x + side * w * 0.13, mid, 0.09, d * 0.26, 0xffebbd);
    },
  );

  // Project the eave back only across solid, continuous courses. Passage
  // walls change elevation at the sill, unlike the main hall.
  function depth(c, x, z) {
    if (!c.solid || !(between(c.n, 608, 615) || c.n === 635 || c.n === 596 || c.n === 539 || c.n === 540))
      return 0;
    let d = 1;
    while (true) {
      const up = at(x, z - d);
      if (!up?.solid || !(between(up.n, 592, 607) || [531, 532, 619, 627].includes(up.n))) break;
      d++;
    }
    return d >= 3 ? d : 0;
  }
  runs(depth, (d, x, z, w, start) => {
    const center = z - (d - 1) / 2;
    box(x, 0.68, center - 0.1, w, 1.36, d - 0.2, 0xc88453);
    box(x, 0.14, z + 0.37, w, 0.28, 0.16, ink);
    box(x, 1.12, z + 0.355, w, 0.16, 0.19, cedar);
    for (let i = start; i < start + w; i++) {
      const n = at(i, z).n;
      if ([609, 613, 614, 635, 596].includes(n)) {
        box(i, 0.78, z + 0.33, 0.32, 1.56, 0.3, cedar);
        // Through tenon and the two shoulders of the post shoe.
        face(i, 1.12, z + 0.485, 0.16, 0.096, ink);
        face(i, 1.12, z + 0.49, 0.115, 0.065, 0xbd7140);
        face(i, 0.15, z + 0.485, 0.32, 0.24, ink);
        for (const y of [0.32, 1.26]) box(i, y, z + 0.34, 0.39, 0.105, 0.32, cane);
      } else if (n === 539 && i + 1 < start + w && at(i + 1, z).n === 540) {
        box(i + 0.5, 0.7, z + 0.42, 1.58, 0.76, 0.1, ink);
        box(i + 0.5, 0.72, z + 0.48, 1.38, 0.54, 0.025, 0xffda8b);
      }
    }
    // Sloping overlapping courses with exposed, gold-tipped rafter tails.
    const count = Math.ceil(w / 0.72);
    for (let i = 0; i < count; i++) {
      const u = start - 0.5 + ((i + 0.5) * w) / count;
      box(u, 1.41, z + 0.18, 0.17, 0.17, 0.6, ink);
      face(u, 1.41, z + 0.484, 0.13, 0.13, cane);
    }
    for (let j = 0; j < d * 2; j++) {
      // Recessed laps age darker than the exposed lower lips.
      const course = new BoxGeometry(w, 0.14, 0.58);
      const p = course.attributes.position,
        rgb = [];
      for (let k = 0; k < p.count; k++) {
        const tint = p.getY(k) < 0 ? 0.5 : p.getZ(k) < 0 ? 0.56 : 1.16;
        rgb.push(tint, tint, tint);
      }
      course.setAttribute("color", new Float32BufferAttribute(rgb, 3));
      const roof = sculpt(
        scene,
        course,
        [0x903f30, 0x9e4934, 0xa65037][j % 3],
        x,
        1.58 + 0.135 * j,
        z + 0.2 - 0.5 * j,
      );
      roof.rotation.x = 0.22;
      // Offset the board ends across laps, following the actual pitch.
      for (let u = 1.6 + (j % 3) * 1.48; u < w - 0.6; u += 4.5) {
        const joint = strip(start - 0.5 + u, roof.position.z, 0.028, 0.5, 0x6f332b, roof.position.y);
        joint.rotation.x = roof.rotation.x;
        joint.translateY(0.074);
        joint.translateZ(0.034);
      }
    }
  });

  runs(
    (c) => {
      if (!c.solid || c.n === 1) return;
      if (
        c.level === 4 &&
        (c.n === 513 || c.n === 520 || between(c.n, 533, 534) || between(c.n, 543, 550) || c.n === 640)
      )
        return "bench";
      if (c.n === 4 || between(c.n, 657, 659) || between(c.n, 665, 667)) return "desk";
      if (c.level === 0 && (c.n < 552 || c.n >= 640)) return "rail";
    },
    (kind, x, z, w) => {
      if (kind === "rail") {
        box(x, 0.18, z, w, 0.36, 0.82, cedar);
        eased(x, 0.39, z, w, 0.07, 0.89, cane);
      } else if (kind === "desk") {
        box(x, 0.35, z, w - 0.1, 0.7, 0.83, cedar);
        eased(x, 0.73, z, w, 0.11, 0.96, ink);
        strip(x, z, w - 0.14, 0.82, cedar, 0.79);
        for (const side of [-1, 1]) strip(x + side * (w / 2 - 0.145), z, 0.052, 0.82, cane, 0.795);
        box(x, 0.58, z + 0.42, w - 0.17, 0.055, 0.025, cane);
      } else {
        box(x, 0.2, z, w, 0.4, 0.98, ink);
        eased(x, 0.435, z, w - 0.04, 0.1, 0.91, cane);
        for (const side of [-1, 1]) box(x, 0.49, z + side * 0.38, w, 0.03, 0.09, red);
        // Wrap the ends of each continuous seat. Keep the woven chevron
        // inside its piping, leaving the foot of the binding clear.
        for (const side of [-1, 1]) strip(x + side * (w / 2 - 0.1), z, 0.14, 0.67, cedar, 0.492);
        const pairs = Math.ceil(w * 2);
        for (let j = 0; j < pairs; j++) {
          const u = x - w / 2 + 0.17 + ((j + 0.5) * (w - 0.34)) / pairs;
          for (const side of [-1, 1])
            strip(u, z + side * 0.16, 0.052, 0.34, 0xc89050, 0.49).rotation.y = side * 0.4;
        }
      }
    },
  );
}
