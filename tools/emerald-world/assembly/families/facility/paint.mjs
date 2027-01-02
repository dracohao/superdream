import { mill, paving, escarpment } from "./joinery.mjs";
import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
} from "three";

const ink = 0x344351,
  steel = 0x54747b,
  zinc = 0x96b1ad,
  enamel = 0xede1bf;
const amber = 0xdf9956,
  glass = 0x94d5cd,
  teal = 0x367979;
const oak = 0xd6965e,
  walnut = 0x774e42;
const cube = new BoxGeometry(),
  plane = new PlaneGeometry().rotateX(-Math.PI / 2);
const drum = new CylinderGeometry(0.5, 0.5, 1, 12);

const face = new PlaneGeometry(),
  disc = new CircleGeometry(0.5, 12).rotateX(-Math.PI / 2);
const casing = new CylinderGeometry(0.5, 0.5, 1, 8, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);

// Diffuse skylight on plaster, with cool bounce above the dado and
// a shallow band of shade under the overhanging timber.
function wash(stops) {
  const g = new PlaneGeometry(1, 1, 1, stops.length - 1);
  const tint = [];
  for (const [level, t] of stops)
    for (let i = 0; i < 2; i++) {
      g.attributes.position.setY(tint.length / 3, level - 0.5);
      tint.push(t, t * 0.93 + 0.07, t * 0.78 + 0.22);
    }
  g.setAttribute("color", new Float32BufferAttribute(tint, 3));
  return g;
}
const plasterFace = wash([
  [1, 0.52],
  [0.82, 0.94],
  [0.53, 1],
  [0.16, 0.78],
  [0, 0.53],
]);
function coping(z, d) {
  // Sample at tile boundaries so returns agree with longer runs.
  const stops = Array.from({ length: d + 1 }, (_, i) => [
    1 - i / d,
    0.91 + 0.085 * Math.sin((z - d / 2 + i) * 1.3),
  ]);
  return wash(stops).rotateX(-Math.PI / 2);
}

const hull = new CylinderGeometry(0.5, 0.34, 1, 8, 1, true);
const modelDeck = new CircleGeometry(0.5, 8).rotateX(-Math.PI / 2);

export function paint({ width, height, cells, border, actors, exits }, scene) {
  const materials = new Map();
  function part(name, shape, color, x, y, z, w, h, d) {
    if (!materials.has(color)) materials.set(color, new MeshBasicMaterial({ color }));
    const m = new Mesh(shape, materials.get(color));
    m.name = name;
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    scene.add(m);
    return m;
  }
  const piece = mill(part);
  const box = (name, color, x, base, z, w, h, d) => part(name, cube, color, x, base + h / 2, z, w, h, d);
  const plate = (name, color, x, y, z, w, h) => part(name, face, color, x, y, z, w, h, 1);
  const inlay = (name, color, x, y, z, w, d) => part(name, plane, color, x, y, z, w, 1, d);
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? cells[z * width + x] : null);
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => x + ":" + z));
  const codes = cells.map((c) => (c.key.startsWith("Facility/") ? Number(c.key.slice(9)) : -1));
  const f = (x, z) => (at(x, z) ? codes[z * width + x] : -1);
  const yard = border.some((c) => c.key === "General/161");
  const coast = border.some((c) => c.key === "General/368");
  const indoor = !(yard || coast);
  scene.userData.indoor = indoor;
  const lab = codes.includes(875) || codes.includes(939);
  const harbor = cells.some((c) => c.key === "General/369") && codes.includes(846);
  const lift = codes.includes(758) && codes.includes(761);
  const stone = codes.includes(742);
  const office = codes.includes(768) && codes.includes(526);
  const timber = harbor || coast || office || (codes.includes(584) && !codes.includes(735));
  const deck = yard
    ? 0x8aa778
    : stone
      ? 0xb6a69c
      : lab
        ? 0xbad4cf
        : timber
          ? coast
            ? 0xb58e71
            : 0xd29b69
          : lift
            ? 0x99abb2
            : codes.includes(896)
              ? 0xc2caca
              : 0x94aba9;
  const water = new Set([0x428999, 0x327688, 0x396881]);

  function surface(c, k) {
    if (k === 513) return 0x1a2737;
    if (k === -1) {
      if ([16, 17, 21, 23].includes(c.behavior))
        return c.behavior === 23 ? 0x428999 : c.elevation === 1 ? 0x327688 : 0x396881;
      if (c.behavior === 12) return 0x676577;
      if (yard) return c.behavior === 2 ? 0x618958 : c.key === "General/1" ? deck : 0xa7b380;
    }
    if ((k >= 833 && k <= 835) || k === 820) return 0x396881;
    if (c.behavior === 101) return 0xb96344;
    if (c.behavior === 96 || c.behavior === 100) return ink;
    if (k === 1010 && stone) return 0x453e50;
    if (timber) return deck;
    if (c.elevation === 4) return zinc;
    if ([515, 516, 523, 553, 753, 870, 897].includes(k)) return lab ? 0x91b4b4 : 0x839fa1;

    if (k === 976 || k === 974 || k === 975 || k === 980) return 0x87a2a5;
    return deck;
  }

  // Merge equal strips into rectangles, stopping at native batch scale.
  function patches(values, draw) {
    for (let i = 0; i < values.length; ++i) {
      const value = values[i];
      if (!value) continue;
      const x = i % width,
        z = Math.floor(i / width);
      let w = 1,
        d = 1;
      while (w < 5 && x + w < width && values[i + w] === value) ++w;
      rows: while (d < 5 && z + d < height) {
        for (let j = 0; j < w; ++j) if (values[i + d * width + j] !== value) break rows;
        ++d;
      }
      for (let j = 0; j < d; ++j) values.fill(null, i + j * width, i + j * width + w);
      draw(value, x + (w - 1) / 2, z + (d - 1) / 2, w, d);
    }
  }
  function fixture(c, i) {
    const x = i % width,
      z = Math.floor(i / width),
      k = codes[i];
    if (!c.collision || reserved.has(x + ":" + z) || k === 513) return null;
    if (k === -1) {
      if ([16, 17, 21, 23].includes(c.behavior)) return null;
      return yard && c.key === "General/1" ? "bank" : "rock";
    }
    if (k === 820 || (k >= 833 && k <= 835)) return null;
    if (stone && [746, 747, 783, 791].includes(k)) return "wall";
    if (harbor && k === 853 && f(x - 1, z) === 859) return "ticket";
    if (harbor && [616, 854, 855].includes(k)) return "pier";
    if (k === 968) return "bollard";
    if (k === 889 || k === 888 || k === 890 || k === 739) return "retaining";
    if (k === 517) return "control";
    if ([610, 613, 614, 616, 618, 663, 678, 676, 653].includes(k)) return "rail";
    if (k === 750 || k === 806 || k === 804 || k === 805) return "marker";
    if ((k >= 776 && k <= 778) || (k >= 784 && k <= 786) || (k >= 792 && k <= 794)) return "drive";
    if (
      (k >= 838 && k <= 839) ||
      (k >= 853 && k <= 855) ||
      k === 883 ||
      k === 884 ||
      k === 617 ||
      k === 608 ||
      k === 980 ||
      k === 982
    )
      return "rail";
    if (harbor && k === 545 && f(x, z - 1) === 951 && f(x, z - 2) === 950 && c.layer === 1) return "port";
    if (k === 768 && f(x, z - 1) === 760 && c.layer === 1) return "window";
    if (
      (k >= 536 && k <= 540) ||
      (k >= 544 && k <= 548) ||
      (k >= 691 && k <= 693) ||
      (k >= 699 && k <= 701) ||
      (k >= 707 && k <= 709) ||
      (k >= 715 && k <= 717) ||
      (k >= 904 && k <= 923) ||
      [740, 748, 751, 759, 760, 761, 861, 969, 970, 971].includes(k)
    )
      return "wall";
    if ([521, 522, 528, 529, 823, 827, 829, 831].includes(k)) return "partition";
    if (c.behavior === 230 || [874, 875, 876, 939, 940, 960, 961, 962].includes(k)) return "bench";
    if ((k >= 984 && k <= 991) || k === 736) return "cargo";
    if (k === 552 || k === 553 || k === 554 || k === 673 || k === 818) return "bank";
    return "unit";
  }
  const solids = cells.map(fixture);
  // Keep the rear course continuous. A return below it needs no second lip.
  const railEnds = new Set();
  const backing = solids.map((kind, i) => kind === "wall" && solids[i + width] === "wall");

  const glazing = solids.indexOf("window");
  const floor = paving(
    width,
    height,
    solids,
    timber,
    water,
    glazing < 0 ? null : { x: glazing % width, z: Math.floor(glazing / width) },
  );
  const covered = new Set(["rock", "wall", "partition", "window", "bank", "retaining"]);
  const underlay = 0x565660;
  patches(
    cells.map((c, i) => (covered.has(solids[i]) ? underlay : surface(c, codes[i]))),
    (color, x, z, w, d) => {
      const shape =
        color === underlay || color === 0x1a2737 || color === 0x676577 ? plane : floor(color, x, z, w, d);
      part("ground", shape, color, x, 0, z, w, 1, d).userData.fieldMaterial = 1;
      if (z + d / 2 === height - 0.5 && indoor && color !== 0x1a2737) {
        box(
          "foundation",
          timber ? walnut : ink,
          x,
          -0.24,
          height - 0.58,
          w,
          0.24,
          0.1,
        ).userData.fieldMaterial = 1;
        box("edge", timber ? oak : steel, x, -0.07, height - 0.53, w, 0.07, 0.03).userData.fieldMaterial = 1;
      }
    },
  );

  const rock = solids.includes("rock") && escarpment(width, solids);

  // Paired power terminals share a single pedestal and recessed display.
  for (let i = 0; i < cells.length; ++i) {
    const x = i % width,
      z = Math.floor(i / width),
      k = codes[i];
    const c = cells[i],
      east = at(x + 1, z);
    if (
      solids[i] === "bench" &&
      solids[i + 1] === "bench" &&
      [875, 939, 872].includes(k) &&
      f(x + 1, z) === k + 1 &&
      c.layer === 1 &&
      east.layer === 1 &&
      c.elevation === east.elevation &&
      c.behavior === east.behavior
    ) {
      const mid = x + 0.5;
      box("terminal", ink, mid, 0, z, 1.76, 0.63, 0.78);
      box("worktop", enamel, mid, 0.63, z, 1.94, 0.09, 0.92);
      box("scope", steel, mid, 0.72, z - 0.21, 1.32, 0.52, 0.22);
      box("display", glass, mid, 0.8, z - 0.09, 1.14, 0.35, 0.04);
      box("trace", teal, mid - 0.14, 0.91, z - 0.06, 0.72, 0.04, 0.025);
      box("keys", zinc, mid - 0.13, 0.72, z + 0.2, 0.93, 0.04, 0.25);
      box("switch", amber, mid + 0.58, 0.72, z + 0.2, 0.14, 0.06, 0.14);
      solids[i] = solids[i + 1] = null;
    }
    // Lintel sits on the solid backing row. Never bridge across the warp.
    if (k === 716 || k === 700 || k === 915 || k === 918) {
      const back = k === 918 ? 907 : k - 8;
      if (
        c.behavior !== 96 ||
        c.collision ||
        c.layer !== 0 ||
        f(x, z - 1) !== back ||
        f(x - 1, z) !== k - 1 ||
        f(x + 1, z) !== k + 1 ||
        ![-1, 1].every((a) => solids[i + a] === "wall") ||
        solids[i - width] !== "wall"
      )
        continue;
      // A deep, dark stairwell between the two returns. The treads
      // themselves are flush so the character can stand on the threshold.
      const casing = stone ? 0x805a50 : timber ? walnut : ink;
      for (const a of [-1, 1]) {
        piece("jamb", casing, x + 0.63 * a, 0, z + 0.33, 0.24, 1.52, 0.33, 0.055);
        piece("guide", stone ? 0xd3a670 : glass, x + 0.63 * a, 0.21, z + 0.474, 0.066, 1.1, 0.05);
        piece("spring", amber, x + 0.64 * a, 1.31, z + 0.33, 0.27, 0.105, 0.34);
      }
      piece("lintel", casing, x, 1.38, z - 0.77, 1.58, 0.23, 0.53);
      piece("signal", amber, x, 1.579, z - 0.7, 0.51, 0.044, 0.28);
      plate("well", 0x243140, x, 0.69, z - 0.503, 1, 1.38);
      for (let j = 0; j < 4; j++) {
        const step = k === 700 ? 3 - j : j;
        inlay(
          "stair",
          [0x52616a, 0x687778, 0x8b9286, 0xb6ae92][step],
          x,
          0.009,
          z - 0.36 + 0.24 * j,
          0.94,
          0.217,
        );
      }
    }
    if (stone && k === 1010 && !c.collision) {
      inlay("broken rim", 0x887477, x, 0.006, z, 0.99, 0.94);
      inlay("shaft", 0x383544, x, 0.011, z + 0.05, 0.86, 0.83);
    }
    if (c.behavior === 101 && !c.collision) {
      for (const dir of [-1, 1])
        inlay("threshold", 0xe3ae73, x, 0.009, z + dir * 0.38, 1, 0.054).userData.fieldMaterial = 1;
    }
    if (c.key === "General/175" && at(x + 1, z)?.key === "General/207" && !c.collision) {
      for (let j = 0; j < 4; j++) {
        inlay("riser", timber ? walnut : steel, x + 0.5, 0.006, z - 0.375 + j * 0.25, 1.94, 0.235);
        inlay("tread", timber ? 0xc7966f : zinc, x + 0.5, 0.01, z - 0.35 + j * 0.25, 1.86, 0.16);
      }
    }
    if (
      k === 758 &&
      !c.collision &&
      c.elevation === 3 &&
      f(x, z - 1) === 761 &&
      f(x - 1, z) === 777 &&
      f(x + 1, z) === 778 &&
      !reserved.has(x + ":" + z) &&
      solids[i - 1] === "drive" &&
      solids[i + 1] === "drive"
    ) {
      for (const sign of [-1, 1]) {
        box("indicator", ink, x + sign * 0.71, 0.87, z + 0.27, 0.28, 0.4, 0.21);
        box("lamp", sign < 0 ? amber : glass, x + sign * 0.71, 1.04, z + 0.39, 0.18, 0.15, 0.04);
        box("guide", zinc, x + sign * 0.41, 0, z, 0.045, 0.012, 0.94);
      }
    }
    if (k === 735 && c.behavior === 103 && !c.collision) {
      part("pad", drum, ink, x, 0.008, z, 0.96, 0.016, 0.96);
      part("collar", drum, enamel, x, 0.018, z, 0.79, 0.004, 0.79);
      part("ring", drum, glass, x, 0.024, z, 0.69, 0.008, 0.69);
      part("hub", drum, teal, x, 0.033, z, 0.52, 0.008, 0.52);
    }
  }

  // The drawing boards carry a lines plan, a sliding straightedge and its track.
  function drawing(x, z) {
    inlay("mat", teal, x, 0.734, z, 1.72, 1.58);
    plate("drawer", 0x314e5c, x, 0.35, z + 0.974, 1.57, 0.32);
    plate("pull", 0xd49b50, x, 0.41, z + 0.978, 0.51, 0.06);
    inlay("paper", 0xf6e2bb, x, 0.738, z, 1.51, 1.26);
    for (const [rise, color, w, d] of [
      [0, steel, 1.22, 0.43],
      [0.004, enamel, 1.09, 0.32],
    ])
      part("waterline", disc, color, x, 0.742 + rise, z - 0.16, w, 1, d);
    inlay("keel", steel, x, 0.75, z - 0.16, 1.31, 0.035);
    inlay("track", ink, x - 0.81, 0.74, z, 0.065, 1.49);
    inlay("rule", 0xd58b42, x - 0.08, 0.743, z + 0.32, 1.54, 0.09);
    inlay("slide", ink, x - 0.81, 0.748, z + 0.32, 0.13, 0.29);
  }

  function pump(a, z, d) {
    inlay("pump bed", ink, a, 0.844, z, 1.78, d - 0.22);
    part("receiver", drum, teal, a - 0.32, 0.97, z - 0.06, 0.66, 0.26, 0.66);
    part("collar", drum, zinc, a - 0.32, 1.12, z - 0.06, 0.53, 0.05, 0.53);
    part("plug", disc, ink, a - 0.32, 1.15, z - 0.06, 0.24, 1, 0.24);
    box("manifold", amber, a + 0.15, 0.855, z, 0.5, 0.085, 0.14);
    box("valve block", steel, a + 0.5, 0.84, z, 0.33, 0.21, 0.54);
    part("valve", disc, 0xc65e42, a + 0.5, 1.055, z, 0.24, 1, 0.24);
  }

  // Machine details stay on their own grouped lids, even where a housing
  // and its bearing are packed into separate rectangles.
  function fittings(k, x, z, w, d) {
    if (k === 526 && w === 2 && d === 2) {
      piece("stand", walnut, x, 0.84, z, 1.78, 0.092, 0.92, 0.19);
      piece("felt", teal, x, 0.932, z, 1.67, 0.034, 0.81, 0.18);
      part("hull", hull, 0xb3543c, x, 1.073, z, 1.51, 0.214, 0.61);
      part("deck", modelDeck, enamel, x, 1.18, z, 1.51, 1, 0.61);
      piece("wheelhouse", enamel, x + 0.1, 1.18, z, 0.74, 0.19, 0.36);
      piece("bridge", steel, x + 0.1, 1.31, z, 0.75, 0.09, 0.37);
      piece("roof", enamel, x + 0.1, 1.4, z, 0.82, 0.05, 0.42);
      part("funnel", drum, 0xbd6144, x - 0.12, 1.55, z, 0.16, 0.2, 0.16);
      part("rim", drum, ink, x - 0.12, 1.65, z, 0.17, 0.06, 0.17);
    } else if (k === 595 || k === 648) {
      for (let j = 0; j + 1 < w; ++j) {
        const a = x - w / 2 + 1 + j;
        if (f(a - 0.5, z - (d - 1) / 2) !== k) continue;
        pump(a, z, d);
      }
    } else if ((k === 555 || k === 892 || k === 579) && d >= 2) {
      const length = d - 0.42;
      inlay("cradle", ink, x, 0.844, z, w - 0.31, d - 0.22);
      part("armature cover", casing, 0x559599, x, 0.84, z, w * 0.77, 0.7, length);
      for (const side of [-1, 1])
        part("hoop", casing, enamel, x, 0.84, z + side * length * 0.32, w * 0.79, 0.74, 0.105);
      box("inspection cover", steel, x, 1.15, z, 0.58, 0.08, length * 0.46);
      box("catch", amber, x, 1.23, z, 0.34, 0.035, 0.14);
    } else if (k === 597 || k === 560 || k === 562 || k === 696) {
      inlay("fascia", ink, x, 0.844, z, w - 0.27, 0.68);
      for (const side of [-1, 1]) {
        const a = x + side * 0.29;
        part("dial", disc, enamel, a, 0.849, z, 0.46, 1, 0.46);
        inlay("needle", ink, a + 0.035 * side, 0.854, z - 0.064, 0.045, 0.24).rotation.y = -side * 0.5;
      }
      inlay("isolator", 0xc65e42, x - w / 2 + 0.29, 0.85, z, 0.14, 0.36);
    } else if (k === 584 || k === 585) {
      const a = x - w / 2 + (w >= 4 && k === 585 ? 3 : 1);
      inlay("blotter", teal, a, 0.844, z, 1.28, 0.74);
      inlay("folio", 0xf6e2bb, a - 0.1, 0.849, z, 0.79, 0.57).rotation.y = 0.09;
      inlay("spine", 0xa45534, a - 0.4, 0.854, z - 0.027, 0.07, 0.56).rotation.y = 0.09;
    } else if (k === 977) {
      inlay("inspection hatch", ink, x, 0.844, z, 2.62, 0.74);
      inlay("tread", steel, x, 0.849, z, 2.46, 0.57);
      for (const side of [-1, 1]) {
        box("hinge", zinc, x + side * 0.81, 0.84, z - 0.27, 0.35, 0.065, 0.12);
        inlay("edge", amber, x + side * 1.13, 0.854, z, 0.09, 0.55);
      }
    }
  }

  function memorial(x, z, w, d) {
    // A common stone footing with individual, round-shouldered tablets.
    piece("plinth", 0x867888, x, 0, z, w - 0.08, 0.145, d - 0.08, 0.15);
    piece("step", 0xb3a3a0, x, 0.145, z, w - 0.15, 0.088, d - 0.15, 0.12);
    for (let j = 0; j < w; j++) {
      const a = x + j - (w - 1) / 2,
        b = z - (d - 1) * 0.34;
      const breadth = 0.71;
      // Turn the rolled edge toward the aisle to form an arched face.
      piece("marker", 0xb1a6a8, a, 0.61, b - 0.188, breadth, 0.376, 0.83, 0.245, 0.05).rotation.x =
        Math.PI / 2;
      piece("tablet", 0x9c9099, a, 0.623, b + 0.185, 0.44, 0.022, 0.54, 0.15).rotation.x = Math.PI / 2;
      plate("bronze", 0xc4a680, a, 0.71, b + 0.211, 0.17, 0.038);
      if (d > 1) piece("ledger", 0xad9fa4, a, 0.233, z + 0.36, breadth, 0.055, d - 0.98, 0.14);
    }
  }

  function wall(kind, x, z, w, d) {
    const front = z + d / 2,
      h = kind === "partition" ? 0.94 : 1.42;
    const frame = stone ? 0x675564 : timber ? walnut : ink;
    const plaster = stone ? 0xb79e95 : timber ? 0xe4c696 : 0xacbfb5;
    box(kind, frame, x, 0, z - 0.055, w, h, d - 0.13);
    part("plaster", plasterFace, plaster, x, 0.23 + (h - 0.34) / 2, front - 0.11, w, h - 0.34, 1);
    box("skirt", stone ? 0x826878 : teal, x, 0.045, front - 0.089, w, 0.32, 0.11);
    box("rail", timber || stone ? oak : zinc, x, 0.36, front - 0.078, w, 0.065, 0.115);
    box("cap", frame, x, h - 0.12, z, w, 0.156, d - 0.012);
    part("crown", coping(z, d), frame, x, h + 0.04, z, w, 1, d);
    const start = (front - 0.5) * width + x - (w - 1) / 2;
    for (let i = 0; i < w;) {
      if (backing[start + i]) {
        i++;
        continue;
      }
      let end = i + 1;
      while (end < w && !backing[start + end]) end++;
      box(
        "lip",
        stone ? 0xa77c60 : timber ? oak : steel,
        x + (i + end - w) / 2,
        h - 0.065,
        front - 0.064,
        end - i,
        0.116,
        0.123,
      );
      i = end;
    }
    if (kind === "window") {
      piece("recess", walnut, x, 0.42, front - 0.075, w - 0.13, 0.84, 0.124);
      plate("pane", 0x78babc, x, 0.7, front - 0.001, w - 0.26, 0.37);
      plate("horizon", 0xc8e0ca, x, 1.03, front - 0.001, w - 0.26, 0.29);
      for (const sign of [-1, 1])
        box("mullion", enamel, x + (sign * w) / 6, 0.505, front - 0.009, 0.056, 0.68, 0.018);
      piece("sill", oak, x, 0.38, front - 0.084, w - 0.08, 0.12, 0.168);
    }
  }

  function railing(x, z, w, d) {
    const a = w >= d ? w : 0.15,
      b = w >= d ? 0.15 : d;
    const length = Math.max(a, b),
      spans = Math.ceil(length / 2.6);
    const horizontal = w >= d;
    const joint = (sign) =>
      horizontal ? "x" + (x + (sign * w) / 2) + "," + z : "z" + x + "," + (z + (sign * d) / 2);
    for (let i = 0; i <= spans; i++) {
      const t = i / spans - 0.5;
      if (i === 0 && railEnds.has(joint(-1))) continue;
      const u = x + t * Math.max(0, a - 0.19),
        v = z + t * Math.max(0, b - 0.19);
      part("post", drum, steel, u, 0.31, v, 0.15, 0.62, 0.15);
      part("foot", drum, ink, u, 0.055, v, 0.19, 0.11, 0.19);
    }
    railEnds.add(joint(1));
    box("stay", steel, x, 0.24, z, a, 0.052, b);
    piece("rail", timber ? oak : enamel, x, 0.56, z, a, 0.115, b, 0.052);
  }

  patches(solids, (kind, x, z, w, d) => {
    const front = z + d / 2;
    const k = f(x - (w - 1) / 2, z - (d - 1) / 2);
    if (kind === "rock") {
      part("rock", rock(x - (w - 1) / 2, z - (d - 1) / 2, w, d), 0x8e8183, 0, 0, 0, 1, 1, 1);
      return;
    }
    if (kind === "bank") {
      box("coaming", ink, x, 0, z, w, 0.17, d);
      box("deck", coast ? 0x957761 : steel, x, 0.17, z, w, 0.07, d);
    } else if (kind === "bollard") {
      piece("base", steel, x, 0, z, 0.78, 0.155, 0.68, 0.18);
      part("bollard", drum, ink, x, 0.403, z, 0.44, 0.5, 0.44);
      part("head", drum, steel, x, 0.67, z, 0.61, 0.13, 0.61);
    } else if (kind === "marker") {
      memorial(x, z, w, d);
    } else if (kind === "drive") {
      piece(kind, steel, x, 0, z, w - 0.08, 0.77, d - 0.12);
      piece("housing", ink, x, 0.77, z, w - 0.16, 0.1, d - 0.18);
      const size = Math.min(w, d) * 0.72;
      part("sheave", drum, zinc, x, 0.96, z, size, 0.18, size);
      part("bearing", drum, amber, x, 1.1, z, size * 0.36, 0.12, size * 0.36);
      box("guard", amber, x, 0.52, front - 0.04, w - 0.15, 0.09, 0.06);
    } else if (kind === "rail" || kind === "pier") {
      if (kind === "pier") {
        box("kerb", steel, x, 0, z - 0.28, w, 0.147, 0.36);
        box("fender", walnut, x, 0.125, z - 0.28, w, 0.079, 0.36);
      }
      railing(x, z, w, d);
    } else if (kind === "ticket" || kind === "control") {
      piece(kind, teal, x, 0, z, 0.84, 0.76, 0.69, 0.13);
      piece("counter", oak, x, 0.76, z, 0.98, 0.104, 0.83);
      piece("reader", ink, x, 0.864, z - 0.1, 0.63, 0.24, 0.43);
      piece("hood", teal, x, 1.088, z - 0.1, 0.66, 0.085, 0.47);
      piece("slot", zinc, x, 0.944, z + 0.102, 0.48, 0.09, 0.06);
      if (kind === "ticket") {
        inlay("ticket", enamel, x, 0.991, z + 0.215, 0.32, 0.2);
        inlay("stub", 0xc26946, x + 0.08, 0.996, z + 0.215, 0.036, 0.2);
      } else part("button", drum, amber, x, 1.198, z - 0.1, 0.21, 0.065, 0.21);
    } else if (kind === "retaining" || k === 845 || k === 846) {
      box("quay", steel, x, 0, z, w, 0.55, d - 0.03);
      box("coping", timber ? oak : zinc, x, 0.55, z, w, 0.095, d - 0.03);
      box("rub rail", timber ? walnut : ink, x, 0.24, front - 0.06, w, 0.12, 0.08);
    } else if (kind === "port") {
      wall(kind, x, z, w, d);
      for (const [name, color, size, offset] of [
        ["flange", ink, 0.88, 0.068],
        ["rim", amber, 0.75, 0.047],
        ["port", glass, 0.61, 0.023],
      ]) {
        const diameter = Math.min(w - 0.08, size);
        part(name, drum, color, x, 0.84, front - offset, diameter, 0.04, diameter).rotation.x = Math.PI / 2;
      }
    } else if (kind === "wall" || kind === "window" || kind === "partition") {
      wall(kind, x, z, w, d);
    } else {
      const cargo = kind === "cargo",
        bench = kind === "bench";
      const h = cargo ? 0.88 : bench ? 0.64 : 0.75;
      const desk = bench || [584, 585, 526, 948].includes(k);
      const lid = cargo ? 0xc08d60 : desk ? oak : stone ? 0x938aa1 : zinc;
      piece("foot", desk ? walnut : ink, x, 0, z, w - 0.21, 0.16, d - 0.2);
      piece(kind, cargo ? 0x996447 : desk ? teal : steel, x, 0.115, z, w - 0.12, h - 0.115, d - 0.12, 0.135);
      piece("lid", lid, x, h, z, w - 0.06, 0.09, d - 0.06, 0.14);
      if (bench && k === 524 && w === 2 && d === 2) drawing(x, z);
      if (kind === "unit" && indoor && (w >= 2 || harbor)) fittings(k, x, z, w, d);
      if (cargo) {
        for (const s of [-1, 1]) box("strap", walnut, x + s * w * 0.29, h + 0.09, z, 0.07, 0.02, d - 0.08);
      } else if (!bench && desk) {
        piece("drawer", 0x548882, x, 0.24, front - 0.062, w - 0.31, 0.366, 0.064);
        piece("pull", amber, x, 0.47, front - 0.038, 0.29, 0.056, 0.068);
      } else if (!bench && w > 1) {
        piece("grille", ink, x, 0.28, front - 0.063, Math.min(w - 0.42, 1.55), 0.24, 0.06);
        plate("baffle", steel, x, 0.414, front - 0.03, Math.min(w - 0.5, 1.46), 0.07);
      }
    }
  });
}
