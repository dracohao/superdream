import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  OctahedronGeometry,
  PlaneGeometry,
} from "three";
import { sculpt } from "../../brush/brush.mjs";

const ink = 0x304356,
  slate = 0x527181,
  brass = 0xdba66a,
  pearl = 0xffebbd;

function runs(length, classify, draw) {
  for (let i = 0; i < length;) {
    const start = i,
      kind = classify(i++);
    if (!kind) continue;
    while (i < length && classify(i) === kind) i++;
    draw(kind, (start + i - 1) / 2, i - start);
  }
}

// A single leaded fan across each recess. The dark backing shows through the joints.
function fan(scene, x, z, span, tall) {
  const radius = span * 0.45,
    rise = tall ? 1.85 : 1.28;
  const panes = [0x50748e, 0x629fae, 0x8fd1c5, 0xffdda0, 0xb4e6d4, 0x6aa2b2, 0x455f80];
  const rim = (angle) => [radius * Math.sin(angle), rise * Math.cos(angle)];
  panes.forEach((tint, i) => {
    const a = Math.PI * (i / panes.length - 0.5);
    const [lx, ly] = rim(a + 0.015),
      [rx, ry] = rim(a + Math.PI / panes.length - 0.015);
    // A shallow fold gives the two facets different catches of light.
    const pane = new BufferGeometry();
    const [mx, my] = rim(a + Math.PI / (2 * panes.length));
    const vertices = [
      [0, 0, 0],
      [lx, ly, 0],
      [rx, ry, 0],
      [mx * 0.67, my * 0.67, 0.13],
    ];
    pane.setAttribute("position", new Float32BufferAttribute(vertices.flat(), 3));
    pane.setIndex([0, 2, 3, 2, 1, 3, 1, 0, 3]);
    sculpt(scene, pane.toNonIndexed(), tint, x, 0.47, z);
  });
}

export function paint(reading, scene) {
  const { width, height, cells, border, exits, actors } = reading;
  scene.userData.indoor = true;
  // The gallery uses the primary bank's blank tile. Smaller halls use the
  // secondary bank's own blank. A mixed frame is invalid in either bank.
  const club = border?.[0]?.key === "CableClub/513";
  const blank = club ? "CableClub/513" : "Building/1";
  if (
    !Array.isArray(border) ||
    border.length !== 4 ||
    !Array.from(border).every((c) => c?.key === blank && c.word === (club ? 513 : 1))
  )
    throw Error("Unsupported CableClub border");
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  const codes = cells.map((c, i) => {
    const n = Number(c.key.split("/")[1]);
    const supported = club
      ? n >= 514 && n <= 715 && ![521, 537, 551, 553, 554, 559, 622, 630, 638, 709, 711].includes(n)
      : n >= 716 && n <= 767;
    if (c.key !== "CableClub/" + n || n !== (c.word & 1023) || !(n === 513 || supported))
      throw Error("Unsupported CableClub tile " + c.key);
    return reserved.has(i) ? null : n;
  });
  function at(x, z, collision, elevation, behavior, layer) {
    if (x < 0 || x >= width || z < 0 || z >= height) return null;
    const i = z * width + x,
      c = cells[i];
    return c.collision === collision &&
      c.elevation === elevation &&
      c.behavior === behavior &&
      c.layer === layer
      ? codes[i]
      : null;
  }
  const wall = (x, z, layer = 1) => at(x, z, 1, 0, 0, layer);
  const base = (x, z) => at(x, z, 1, 0, 32, 1);
  const floor = (x, z) => at(x, z, 0, 3, 32, 1);
  function box(x, z, w, d, y, h, color) {
    sculpt(scene, new BoxGeometry(w, h, d, Math.ceil(w / 2), 1, Math.ceil(d / 2)), color, x, y + h / 2, z);
  }

  const lights = [];
  for (let z = 0; z < height; z++) {
    // Match upper and lower courses before joining columns into bays.
    runs(
      width,
      (x) => {
        const n = wall(x, z, 0) ?? wall(x, z);
        // Both courses of a low bay and all three of a full-height bay must
        // be solid. The same +8 course spacing spans both wall layers.
        if (club && n !== null) {
          const course = (dz) => wall(x, z + dz, 0) ?? wall(x, z + dz);
          if (course(1) !== n + 8) return;
          if (n >= 656 && n <= 663) return n >= 660 && n <= 662 ? "alcove" : "lowPier";
          if (
            (n === 536 || (n >= 560 && n <= 567) || n === 591 || (n >= 616 && n <= 623)) &&
            course(2) === n + 16
          )
            return n === 536 || (n >= 619 && n <= 621) ? "gallery" : "pier";
          return;
        }
        if (
          n >= 716 &&
          n <= 723 &&
          wall(x, z, n < 720 ? 0 : 1) === n &&
          wall(x, z + 1) === n + 8 &&
          wall(x, z + 2, n === 719 ? 0 : 1) === n + 16
        )
          return n >= 720 ? "gallery" : "pier";
        const b = base(x, z);
        if ((b === 756 || b === 757) && base(x, z + 1) === b + 8 && floor(x, z + 2) === 766) return "alcove";
      },
      (kind, x, w) => {
        const pier = kind === "pier" || kind === "lowPier",
          tall = kind === "gallery";
        const h = tall ? 2.65 : 2.05,
          d = kind === "pier" || tall ? 3 : 2;
        const center = z + (d - 1) / 2,
          front = center + d / 2;
        const inset = pier ? 0 : 0.16;
        box(x, center - inset / 2, w, d - inset, 0, h, pier ? slate : ink);
        box(x, center, w, d, h, 0.07, brass);
        box(x, center, w, d, h + 0.07, 0.12, slate);
        if (!pier && w >= 2) {
          fan(scene, x, front - inset + 0.008, w, tall);
          box(x, front - 0.08, w, 0.16, 0.36, 0.1, brass);
          lights.push([x, front, 0x9cdbcf]);
        }
      },
    );

    runs(
      width,
      (x) => {
        const n = base(x, z);
        if (n >= 753 && n <= 755 && floor(x, z + 1) === n + 8) return "dais";
        if (club) {
          const block = wall(x, z, 0) ?? wall(x, z) ?? at(x, z, 1, 0, 128, 1);
          if (
            [
              532, 533, 584, 587, 592, 595, 600, 603, 640, 647, 648, 652, 653, 655, 672, 675, 680, 683, 688,
              691,
            ].includes(block) ||
            (block >= 696 && block <= 707) ||
            (block >= 712 && block <= 715)
          )
            return "step";
        }
        if ([744, 747, 752].includes(n) || [745, 746].includes(wall(x, z))) return "step";
        if (wall(x, z, 0) === 513 || [759, 767].includes(at(x, z, 1, 3, 32, 0))) return "threshold";
      },
      (kind, x, w) => {
        if (kind !== "dais") {
          const h = kind === "step" ? 0.34 : 0.14;
          box(x, z, w, 1, 0, h, ink);
          box(x, z, w, 0.94, h, 0.05, slate);
          return;
        }
        const oval = (y, h, scale, tint) => {
          sculpt(scene, new CylinderGeometry(1, 1, h, 32), tint, x, y + h / 2, z).scale.set(
            w * 0.49 * scale,
            1,
            0.49 * scale,
          );
        };
        oval(0, 0.19, 1, ink);
        oval(0.19, 0.04, 0.96, brass);
        oval(0.23, 0.07, 0.91, pearl);
        oval(0.3, 0.025, 0.8, 0x99d8cc);
        if (w >= 3) {
          sculpt(scene, new OctahedronGeometry(1), pearl, x, 0.77, z).scale.set(0.29, 0.445, 0.25);
          lights.push([x, z + 0.5, pearl]);
        }
      },
    );
  }

  for (let x = 0; x < width; x++) {
    runs(
      height,
      (z) => {
        if ([740, 748].includes(wall(x, z)) && [741, 749].includes(floor(x + 1, z))) return 1;
        if ([743, 751].includes(wall(x, z, 0)) && [742, 750].includes(floor(x - 1, z))) return -1;
      },
      (side, z, d) => {
        box(x, z, 1, d, 0, 0.72, slate);
        box(x, z, 1, d, 0.72, 0.09, ink);
        box(x + side * 0.36, z, 0.06, d, 0.81, 0.018, brass);
      },
    );
  }

  // Bake a soft falloff into the continuous terrazzo, keeping all walking heights flat.
  const ground = new PlaneGeometry(width, height, width * 2, height * 2).rotateX(-Math.PI / 2);
  ground.translate((width - 1) / 2, 0, (height - 1) / 2);
  const p = ground.attributes.position,
    colors = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    const edge = Math.min(x, width - 1 - x, height - 1 - z);
    const tint = new Color(0x526579).lerp(new Color(0x91a7ae), Math.min(1, Math.max(0, edge / 4)));
    for (const [cx, cz, hue] of lights) {
      const r = ((x - cx) / 1.9) ** 2 + ((z - cz) / 2.4) ** 2;
      tint.lerp(new Color(hue), 0.82 * Math.exp(-r));
    }
    colors.push(...tint.toArray());
  }
  ground.setAttribute("color", new Float32BufferAttribute(colors, 3));
  sculpt(scene, ground, 0xffffff, 0, 0, 0, 1);
}
