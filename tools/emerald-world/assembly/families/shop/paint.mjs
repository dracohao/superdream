import { BoxGeometry, Color, Float32BufferAttribute, PlaneGeometry } from "three";
import { flooring, joinery, sprig } from "./joinery.mjs";
import { sculpt } from "../../brush/brush.mjs";

const pine = 0x306563,
  deep = 0x204448,
  honey = 0xd89b58,
  oak = 0x965939;
const linen = 0xffe8b5,
  clay = 0xb95139,
  brass = 0xf2bf62,
  glass = 0x87bfb6;
const walnut = 0x633a32,
  maple = 0xffcc80,
  jade = 0x40877b;
const goods = [0xd19073, 0xaabb86, 0xe4b575, 0x79b4a6, 0xf0d5a0, 0x879ab4];
const birch = 0xe9b779,
  cedar = 0xb17a53;
// Leaf, sea glass and slate blue enamel in the three town shops.
const finishes = { 12.4: 0x638873, 13.8: 0x548884, 14.5: 0x547a89 };

function fixture(c, north, south, roof) {
  if (!c.collision) return;
  if (c.key === "Building/4") return "terminal";
  if (!c.key.startsWith("Shop/")) throw Error("Unexpected fixture " + c.key);
  const n = Number(c.key.slice(5));
  if (roof) {
    if ([715, 716, 704].includes(n)) return "garden";
    if ([705, 706].includes(n)) return "seat";
    if ([590, 591, 565, 598, 599, 573, 606, 581].includes(n)) return "hut";
    if ([752, 753, 760, 761].includes(n)) return "skylight";
    if ([748, 749, 750].includes(n)) return "facade";
    if ([740, 741, 742].includes(n)) return "flashing";
    if ([550, 551, 558, 559, 566, 567, 574, 575, 582, 583, 595, 611, 623, 631, 634, 641].includes(n))
      return "rail";
  }
  if (c.behavior === 229 && (c.layer === 1 || n === 539)) {
    if ([539, 552, 553, 647].includes(n)) return "stock";
    if ([555, 556, 563, 564, 571, 572, 682, 683, 690, 691, 786, 788].includes(n)) return "island";
  }
  if (c.behavior === 128 || [578, 684, 685, 688, 689, 721, 734].includes(n)) return "desk";
  if ([609, 610, 612, 628, 629].includes(n)) return "pot";
  if (n === 800) return "terminal";
  if (n === 637 && south?.key === "Shop/645" && south.behavior === 105) return "lift";
  if (n === 777 && south?.behavior === 96) return south.key === "Shop/593" ? "down" : "up";
  if ([644, 646, 772, 773, 775, 779, 780, 783].includes(n)) return "jamb";
  if ([547, 548, 639].includes(n) && south?.behavior === 229) return "stock";
  if (
    [
      528, 530, 531, 533, 536, 541, 546, 554, 557, 580, 605, 636, 637, 638, 648, 651, 653, 656, 659, 661, 668,
      669, 736, 737, 738, 739, 743, 744, 745, 746, 747, 751, 763, 767, 770, 771, 776, 777, 778, 781, 782, 784,
      785,
    ].includes(n)
  )
    return north?.key === "Shop/784" || n === 784 ? "window" : "wall";
  throw Error("Unexpected Shop fixture " + c.key);
}

// Grow a common frontage first, then extend it back-to-front across matching rows.
function rectangles(grid, width, visit) {
  for (let i = 0; i < grid.length; i++) {
    const kind = grid[i];
    if (!kind) continue;
    const x = i % width,
      z = Math.floor(i / width);
    let w = 1,
      d = 1;
    while (x + w < width && grid[i + w] === kind) w++;
    rows: while (i + d * width < grid.length) {
      for (let j = 0; j < w; j++) if (grid[i + d * width + j] !== kind) break rows;
      d++;
    }
    for (let j = 0; j < d; j++) grid.fill(null, i + j * width, i + j * width + w);
    visit(kind, x + (w - 1) / 2, z + (d - 1) / 2, w, d);
  }
}

export function paint({ id, width, cells, border, actors, exits }, scene) {
  const enamel = finishes[id] ?? 0x548579;
  const roof = border.every((c) => c.key === "Shop/543") && cells.some((c) => c.key === "Shop/586");
  scene.userData.indoor = !roof;
  const open = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  const box = (color, x, y, z, w, h, d) => sculpt(scene, new BoxGeometry(w, h, d), color, x, y, z);
  // Inlaid faces and glazing share the opaque field material.
  function face(color, x, y, z, w, h, top = color) {
    const g = new PlaneGeometry(w, h);
    if (top !== color) {
      const a = new Color(top).toArray(),
        b = new Color(color).toArray();
      g.setAttribute("color", new Float32BufferAttribute([...a, ...a, ...b, ...b], 3));
      color = 0xffffff;
    }
    return sculpt(scene, g, color, x, y, z);
  }
  function inlay(color, x, y, z, w, d) {
    face(color, x, y, z, w, d).rotation.x = -Math.PI / 2;
  }

  const shapes = cells.map((c, i) => {
    if (open.has(i) || c.key === "Building/1") return;
    const kind = fixture(c, cells[i - width], cells[i + width], roof);
    if (kind) return kind + "/" + c.elevation;
  });
  const fixtures = [];
  rectangles(shapes, width, (key, x, z, w, d) => fixtures.push({ key, x, z, w, d }));
  const floorPanel = flooring(scene, fixtures);
  const { turned, board, tray } = joinery(scene);

  function crock(feet, color, x, y, z, r, h, neck) {
    feet.push([x, z, r, r]);
    const body = new Color(color);
    const course = (t, k, tint, tilt) => [h * t, 2 * r * k, 2 * r * k, r * k, tint, tilt];
    turned(
      x,
      y,
      z,
      [
        course(0, 0.78, body.clone().multiplyScalar(0.5), -0.35),
        course(0.24, 1, body, 0),
        course(0.6, 0.96, body, 0.28),
        course(0.77, neck, body.clone().lerp(new Color(linen), 0.22), 0.74),
        course(0.83, neck, cedar, 0),
        course(0.94, neck * 1.08, birch, 0.12),
        course(1, neck * 0.94, linen, 1),
      ],
      1,
    );
  }

  function parcel(feet, color, x, y, z, w, h, d) {
    feet.push([x, z, w / 2, d / 2]);
    const r = Math.min(0.05, w * 0.19, d * 0.21);
    turned(
      x,
      y,
      z,
      [
        [0, w * 0.91, d * 0.89, r, new Color(color).multiplyScalar(0.56)],
        [h * 0.32, w, d, r, color],
        [h * 0.89, w * 0.86, d * 0.58, r * 0.82, color, 0.58],
        [h, w * 0.83, d * 0.41, r * 0.64, new Color(color).lerp(new Color(linen), 0.45), 1],
      ],
      1,
    );
    if (w > 0.35) {
      const band = color === linen ? 0xc48860 : 0xf7dfae;
      face(band, x, y + h * 0.605, z + d * 0.395 + 0.004, 0.052, Math.hypot(h * 0.57, d * 0.21)).rotation.x =
        -Math.atan2(d * 0.21, h * 0.57);
      face(
        band,
        x,
        y + h * 0.945,
        z + d * 0.2475 + 0.004,
        0.052,
        Math.hypot(h * 0.11, d * 0.085),
      ).rotation.x = -Math.atan2(d * 0.085, h * 0.11);
      inlay(band, x, y + h + 0.004, z, 0.052, d * 0.41);
    }
  }

  const floor = cells.map((c) => {
    if (c.key === "Building/1" || c.key === "Shop/543") return;
    if (roof) return 0xb1a48a;
    if (c.behavior === 101) return clay;
    if (c.behavior === 96 || c.behavior === 105) return brass;
    if (["Shop/754", "Shop/755", "Shop/756", "Shop/757", "Shop/762", "Shop/764", "Shop/765"].includes(c.key))
      return 0xe3ba88;
    return 0xe7cfaa;
  });
  rectangles(floor, width, (color, x, z, w, d) => {
    const wood = !roof && color !== clay && color !== brass;
    const slab = box(wood ? 0x986848 : color, x, -0.065, z, w, wood ? 0.12 : 0.13, d);
    if (wood) floorPanel(color, x, z, w, d);
    slab.userData.fieldMaterial = 1;
    if (color === clay || color === brass) {
      for (const side of [-1, 1]) box(linen, x, 0.005, z + side * 0.34, w - 0.08, 0.01, 0.05);
    } else if (roof) {
      for (let j = 1; j < d * 2; j++) box(0x99866e, x, 0.003, z + (j - d) / 2, w, 0.006, 0.018);
    }
  });

  // Recessed brass guide strips along the aisle side of the floor edging.
  const edging = cells.map((c) => {
    if (c.collision || c.elevation !== 3) return;
    if (["Shop/520", "Shop/624", "Shop/756"].includes(c.key)) return "across";
    if (["Shop/518", "Shop/640", "Shop/762"].includes(c.key)) return "along";
  });
  rectangles(edging, width, (kind, x, z, w, d) => {
    if (kind === "across") inlay(0xcda579, x, 0.004, z - d / 2 + 0.16, w, 0.027);
    else inlay(0xcda579, x - w / 2 + 0.16, 0.004, z, 0.027, d);
  });

  for (const { key, x, z, w, d } of fixtures) {
    const [kind] = key.split("/");
    const front = z + d / 2,
      back = z - d / 2,
      left = x - w / 2;
    const seed = Math.floor(7 * x + 13 * z);
    const part = (color, y, h, inset = 0) => box(color, x, y, z, w - inset, h, d - inset);
    if (kind === "stock" || kind === "island") {
      const tall = kind === "stock",
        h = tall ? 1.72 : 0.88;
      board(0x644939, x, 0.085, z, w - 0.15, 0.17, d - 0.15);
      box(cedar, x, h / 2, z - 0.16, w - 0.22, h - 0.09, d - 0.52);
      for (const side of [-1, 1])
        board(cedar, x + side * (w / 2 - 0.095), h / 2, z, 0.12, h - 0.04, d - 0.12, 0.05);
      const pitch = (w - 0.32) / w;
      const rise = tall ? 0.71 : 0.34;
      for (let row = 0; row < 2; row++) {
        const y = 0.17 + row * rise,
          lip = front - 0.038 - row * 0.032;
        face(0x966248, x, y + rise / 2, front - 0.412, w - 0.27, rise, 0x624438);
        const feet = [];
        board(birch, x, y - 0.003, lip - 0.225, w - 0.13, 0.074, 0.45, 0.04, cedar);
        for (let j = 0; j < w; j++) {
          const a = left + 0.16 + (j + 0.5) * pitch,
            k = seed + row * 5 + j + 2 * d;
          const color = goods[(seed + 2 * row + d + Math.floor(j / 2)) % goods.length];
          const base = y + 0.04,
            b = lip - 0.175;
          if (k % 3 === 0) {
            crock(feet, color, a, base, b, 0.17, rise * 0.76, 0.55);
          } else if (k % 3 === 1) {
            for (const side of [-1, 1])
              parcel(
                feet,
                color,
                a + side * pitch * 0.205,
                base,
                b,
                pitch * 0.36,
                rise * (0.61 + side * 0.07),
                0.26,
              );
          } else {
            parcel(feet, linen, a, base, b, pitch * 0.72, rise * 0.53, 0.31);
          }
        }
        tray(x, y + 0.04, lip - 0.208, w - 0.29, 0.33, feet);
      }
      // Continue the rear wall over deeper stock runs so the two
      // cabinet fronts share one cornice depth.
      const depth = tall ? 1 : d;
      board(enamel, x, h, front - depth / 2, w - 0.028, 0.135, depth - 0.028, 0.12, pine).name = "shelf cap";
      if (tall) {
        if (d > 1) {
          box(cedar, x, 0.95, back + (d - 1) / 2, w, 1.9, d - 1 - 0.024);
          box(deep, x, 1.94, back + (d - 1) / 2, w, 0.094, d - 1);
          inlay(pine, x, 1.99, front - 1.13, w, 0.16);
        }
        board(birch, x, h - 0.094, front - 0.118, w - 0.08, 0.063, 0.18, 0.04);
      } else {
        // A single shallow tray with a rolled rim and a warm felt bed.
        board(birch, x, h + 0.096, z, w - 0.138, 0.089, d - 0.138, 0.138, cedar);
        const feet = [];
        const base = h + 0.148;
        for (let j = 0; j < d; j++) {
          const b = back + j + 0.5;
          if (j) board(honey, x, base + 0.015, b - 0.5, w - 0.24, 0.036, 0.048, 0.02);
          for (let i = 0; i < w; i++) {
            const a = left + 0.5 + i,
              k = seed + j * 2 + i + 2 * w;
            const color = goods[k % goods.length];
            if (k % 3 === 1) {
              parcel(feet, color, a, base, b - 0.16, 0.52, 0.26, 0.27);
              crock(feet, color, a + 0.08, base, b + 0.14, 0.145, 0.24, 0.61);
            } else if (k % 3 === 0) {
              parcel(feet, color, a - 0.13, base, b - 0.04, 0.36, 0.29, 0.46);
              parcel(feet, linen, a + 0.19, base, b + 0.036, 0.235, 0.22, 0.37);
            } else {
              crock(feet, color, a - 0.12, base, b + 0.056, 0.19, 0.25, 0.76);
              crock(feet, color, a + 0.19, base, b - 0.108, 0.14, 0.32, 0.49);
            }
          }
        }
        tray(x, base, z, w - 0.27, d - 0.27, feet);
      }
    } else if (kind === "desk") {
      board(pine, x, 0.34, z, w - 0.07, 0.68, d - 0.07, 0.09, deep);
      face(pine, x, 0.325, front - 0.032, w - 0.21, 0.39, jade);
      board(birch, x, 0.685, z, w - 0.015, 0.12, d - 0.015, 0.09, cedar);
      if (w >= 2 || d >= 3) {
        const a = w >= 2 ? left + 0.52 : x,
          b = w >= 2 ? z : back + 0.66;
        // Cast enamel till, recessed keyboard and raised customer display.
        board(deep, a, 0.79, b, 0.68, 0.09, 0.58, 0.075);
        board(enamel, a, 0.86, b, 0.64, 0.11, 0.54, 0.075, pine);
        board(deep, a, 0.93, b + 0.084, 0.5, 0.04, 0.25, 0.036);
        for (let i = -1; i <= 1; i++)
          for (const row of [-1, 1])
            inlay(i === 1 ? brass : linen, a + i * 0.146, 0.954, b + 0.084 + row * 0.048, 0.123, 0.078);
        board(deep, a, 1.024, b - 0.156, 0.56, 0.26, 0.157, 0.051);
        face(glass, a, 1.04, b - 0.074, 0.44, 0.133, 0xc1e7d6);
        inlay(birch, a, 1.157, b - 0.156, 0.32, 0.038);
        const mx = w >= 2 ? x + 0.34 : x,
          mz = d >= 2 ? z + 0.2 : z;
        board(enamel, mx, 0.757, mz, 0.66, 0.024, 0.535, 0.055, pine);
      }
    } else if (kind === "garden" || kind === "pot") {
      board(0xc87854, x, 0.21, z, w - 0.24, 0.42, d - 0.24, 0.15);
      board(birch, x, 0.41, z, w - 0.15, 0.09, d - 0.15, 0.16, cedar);
      board(oak, x, 0.46, z, w - 0.27, 0.035, d - 0.27, 0.125);
      for (let i = 0; i < w; i++)
        for (let j = 0; j < d; j++) sprig(scene, left + i + 0.5, 0.48, back + j + 0.5, seed + i + j);
    } else if (kind === "seat") {
      part(deep, 0.18, 0.36, 0.35);
      for (const b of [-0.19, 0, 0.19]) box(honey, x, 0.39, z + b, w - 0.1, 0.08, 0.16);
    } else if (["lift", "up", "down"].includes(kind)) {
      box(deep, x, 0.98, back + 0.24, w, 1.96, 0.48);
      for (const side of [-1, 1]) {
        if (kind === "lift") box(glass, x + side * 0.219, 0.78, front - 0.27, 0.42, 1.56, 0.47);
        else
          box(brass, x + side * 0.106, 1.42, back + 0.49, 0.32, 0.067, 0.08).rotation.z =
            side * (kind === "up" ? -0.65 : 0.65);
      }
      if (kind === "lift") box(brass, x, 1.78, back + 0.51, 0.34, 0.09, 0.05);
      else
        for (let i = 0; i < 4; i++) box(honey, x, 0.12 + i * 0.23, front - 0.09 - i * 0.1, 0.84, 0.09, 0.17);
    } else if (kind === "rail" || kind === "flashing") {
      const h = kind === "rail" ? 0.5 : 0.15;
      part(0x617f78, h / 2, h, 0.06);
      part(0x92a497, h, 0.07);
      for (let i = 0; i < w; i += 3) box(0xb37b50, left + i + 0.37, h + 0.039, z, 0.29, 0.012, 0.14);
    } else if (kind === "skylight") {
      part(deep, 0.095, 0.19);
      part(glass, 0.19, 0.045, 0.2);
      box(pine, x, 0.22, z, 0.055, 0.04, d);
      box(pine, x, 0.22, z, w, 0.04, 0.055);
    } else if (kind === "facade") {
      part(0x907663, 0.06, 0.12);
    } else {
      const trim = kind === "jamb" || kind === "terminal";
      if (kind === "hut") {
        for (let j = 0; j < w * 2; j++)
          box(j % 2 ? linen : clay, left + 0.25 + j * 0.5, 2.04, front - 0.25, 0.5, 0.1, 0.49);
      }
      const h = trim ? 1.55 : 1.94;
      box(trim ? pine : 0xe2a471, x, h / 2, z - 0.06, w, h, d - 0.12);
      const wall = kind === "wall" || kind === "window";
      if (kind === "terminal") board(pine, x, h, z, w, 0.1, d, 0.08, deep);
      else part(deep, h, wall ? 0.094 : 0.1);
      box(honey, x, h - 0.17, front - 0.09, w, 0.08, 0.06);
      if (kind === "terminal") {
        box(deep, x, 0.96, front - 0.095, w - 0.16, 0.84, 0.08);
        face(pine, x, 0.96, front - 0.052, w - 0.27, 0.68, glass);
        box(brass, x, 0.56, front - 0.058, w - 0.2, 0.055, 0.094);
      } else if (wall) {
        inlay(pine, x, h + 0.05, front - 0.13, w, 0.16);
        // Only glaze exposed runs. Backing walls behind the stock stay solid.
        const first = (front + 0.5) * width + left + 0.5;
        if (kind !== "window" && !cells.slice(first, first + w).some((c) => !c.collision)) continue;
        face(oak, x, 0.31, front - 0.117, w, 0.62, 0xb76b40);
        box(walnut, x, 0.61, front - 0.09, w, 0.075, 0.08);
        if (kind === "window" || w >= 3) {
          const span = Math.min(w - 0.38, 3.5);
          box(oak, x, 1.2, front - 0.09, span + 0.14, 1.015, 0.075);
          face(deep, x, 1.2, front - 0.049, span, 0.94);
          face(0xaad9be, x, 1.2, front - 0.046, span - 0.12, 0.83, 0x4698aa);
          for (const side of [-1, 1]) {
            const pane = face(0x88c4bb, x + (side * span) / 3, 1.14, front - 0.044, 0.043, 0.53);
            pane.rotation.z = -0.47;
          }
          for (const side of [-1, 1]) face(linen, x + (side * span) / 6, 1.2, front - 0.042, 0.052, 0.85);
          face(linen, x, 1.39, front - 0.039, span - 0.1, 0.048);
          box(maple, x, 0.71, front - 0.065, span + 0.23, 0.08, 0.13);
        }
      }
    }
  }
}
