import { BoxGeometry, CylinderGeometry, LatheGeometry, PlaneGeometry, Vector2 } from "three";
import { sculpt } from "../../brush/brush.mjs";
import { floor, joinery, mix } from "./joinery.mjs";

const pine = 0x365458,
  sage = 0x739a8c,
  oak = 0xb77952,
  ivory = 0xffebc4;
const honey = 0xe5af75,
  clay = 0xbc6751;
const center = (n) => "PokemonCenter/" + n;
const keys = (...codes) => new Set(codes.map(center));
const desks = keys(517, 545, 600, 601, 725, 726, 727, 736);
const equipment = keys(554, 555, 592, 593, 603, 591, 678, 730, 731, 738, 739);
const panes = keys(
  520,
  521,
  523,
  524,
  525,
  526,
  527,
  575,
  586,
  587,
  604,
  617,
  618,
  688,
  689,
  690,
  691,
  692,
  693,
);
const mats = keys(
  560,
  561,
  562,
  563,
  568,
  569,
  570,
  571,
  577,
  578,
  579,
  630,
  631,
  635,
  636,
  638,
  639,
  646,
  647,
  654,
  655,
  712,
  713,
  714,
  715,
  716,
  720,
  721,
  722,
  723,
  724,
);
const corners = keys(552, 567, 530);
const catalog = keys(533, 534, 625, 626);

export function paint({ width, height, cells, actors, exits, border }, scene) {
  scene.userData.indoor = true;
  const occupied = new Set([...actors, ...exits].map(({ x, z }) => x + "," + z));
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? cells[z * width + x] : null);
  const solid = (x, z) => at(x, z)?.collision === 1 && !occupied.has(x + "," + z);
  const box = (x, y, z, w, h, d, color) =>
    sculpt(scene, new BoxGeometry(w, h, d, Math.ceil(w / 3), 1, Math.ceil(d / 3)), color, x, y, z);
  const inset = (x, z, w, d, color, y = 0.009) =>
    sculpt(
      scene,
      new PlaneGeometry(w, d, Math.ceil(w / 3), Math.ceil(d / 3)).rotateX(-Math.PI / 2),
      color,
      x,
      y,
      z,
      1,
    );
  const { surface, form, cap } = joinery(scene);
  const flat = (x, y, z, w, d, r, color, field = 0) =>
    form(x, y, z, w, d, r, [[0, 0, color, Math.PI / 2]], field);

  const pot = (x, z) => {
    const profile = [
      [0.2, 0],
      [0.25, 0.05],
      [0.3, 0.34],
      [0.29, 0.42],
      [0.24, 0.43],
      [0.23, 0.36],
    ];
    sculpt(
      scene,
      new LatheGeometry(
        profile.map((p) => new Vector2(...p)),
        14,
      ),
      0xd4916a,
      x,
      0,
      z,
    );
    sculpt(scene, new CylinderGeometry(0.245, 0.24, 0.02, 12), pine, x, 0.38, z);
    leaves(x, 0.41, z, 1);
  };
  function leaves(x, y, z, scale) {
    // Fold each blade along a raised rib, with older leaves arching out.
    for (let i = 0; i < 8; i++) {
      const reach = i < 5 ? 0.42 : 0.22,
        h = i < 5 ? 0.41 : 0.76;
      const edge = i < 5 ? 0x548568 : 0x91aa68;
      const blade = surface(
        [
          0,
          0,
          0,
          -0.14,
          h * 0.72,
          reach * 0.58,
          0,
          h * 0.86,
          reach * 0.48,
          0.14,
          h * 0.72,
          reach * 0.58,
          0,
          h,
          reach,
          0,
          h * 0.61,
          reach * 0.7,
        ],
        [0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3, 0, 5, 1, 0, 3, 5, 1, 5, 4, 5, 3, 4],
        [pine, edge, 0xacbf79, edge, 0x87b071, 0x397858],
        x,
        y,
        z,
      );
      blade.rotation.y = i * 2.4 + z;
      blade.scale.setScalar(scale);
    }
  }
  const lamp = (x, z) => {
    const turn = (profile, tint) =>
      sculpt(
        scene,
        new LatheGeometry(
          profile.map((p) => new Vector2(...p)),
          14,
        ),
        tint,
        x,
        0.832,
        z,
      );
    turn(
      [
        [0.12, 0],
        [0.115, 0.025],
        [0.034, 0.07],
        [0.024, 0.4],
      ],
      pine,
    );
    turn(
      [
        [0.165, 0.34],
        [0.12, 0.47],
        [0.105, 0.49],
        [0.055, 0.5],
        [0, 0.5],
      ],
      0xe68a58,
    ).name = "amber";
    turn(
      [
        [0.17, 0.296],
        [0.17, 0.328],
        [0.165, 0.34],
      ],
      ivory,
    );
  };

  // An open register at the main desk. The raised folds keep the
  // paper legible without marks or lettering at play scale.
  function register(x, z) {
    cap(x, 0.858, z, 0.7, 0.05, 0.51, 0x773f34, clay, 0.018, 0.045);
    for (const side of [-1, 1]) {
      const page = surface(
        [0, 0, 0.21, 0.16, 0.04, 0.21, 0.31, 0.022, 0.21, 0, 0, -0.21, 0.16, 0.04, -0.21, 0.31, 0.022, -0.21],
        [0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4],
        [0xd3b68d, ivory, 0xf4dcae, 0xd3b68d, ivory, ivory],
        x,
        0.887,
        z,
      );
      page.scale.x = side;
    }
    inset(x + 0.08, z + 0.13, 0.032, 0.29, clay, 0.915);
  }

  // A five-leaf fabric insert, scaled to the uninterrupted field of the rug.
  function sprig(x, z, size, color) {
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.68,
        l = (1.15 - Math.abs(i) * 0.15) * size;
      const u = Math.sin(a) * l,
        v = -Math.cos(a) * l;
      surface(
        [
          u * 0.1,
          0,
          v * 0.1,
          u * 0.55 + v * 0.17,
          0,
          v * 0.55 - u * 0.17,
          u,
          0,
          v,
          u * 0.55 - v * 0.17,
          0,
          v * 0.55 + u * 0.17,
          u * 0.5,
          0,
          v * 0.5,
        ],
        [0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0],
        [color, color, mix(color, ivory, 0.3), color, color],
        x,
        0.024,
        z,
        1,
      );
    }
  }

  const cx = (width - 1) / 2,
    cz = (height - 1) / 2;
  if (border.every((c) => c.key === center(513))) box(cx, -0.14, cz, width, 0.25, height, pine);
  floor(surface, width, height, solid);
  inset(cx, height - 0.56, width, 0.12, oak, 0.012);
  for (const side of [-1, 1]) inset(cx + side * (width / 2 - 0.05), cz, 0.1, height, oak);

  function role(x, z) {
    const c = at(x, z);
    if (!c) return;
    const { key, layer, behavior, elevation } = c;
    // The same corner also serves as the plain concourse in larger rooms.
    const corner =
      key === center(576) && at(x + 1, z)?.key === center(577) && at(x, z - 1)?.key === center(568);
    if (!c.collision && elevation === 3 && !behavior && (mats.has(key) || corner))
      return layer ? "runner" : "inlay";
    if (!solid(x, z)) return;
    if (elevation === 0) {
      if (panes.has(key) && at(x, z + 1)) return "glass";
      if (key === center(605)) return "desk";
      if (desks.has(key) && layer === 1 && (behavior === 128 || behavior === 0)) return "desk";
      if (key === "Building/4" && behavior === 131 && !layer) return "terminal";
      if (catalog.has(key) && layer && (behavior === 133 || behavior === 226)) return "shelf";
      if (equipment.has(key)) return "unit";
      if (key === center(614) && at(x, z - 1)?.key === center(606)) return "seat";
      if (key === center(573) || key === center(574)) return "planter";
      if (key === center(581) || key === center(582)) return "seat";
    }
    if (corners.has(key)) return "pot";
    if (key === center(648) || key === center(672)) return "cheek";
    if (key.startsWith("PokemonCenter/")) return "base";
  }

  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width;) {
      const kind = role(x, z);
      let end = x + 1;
      while (end < width && role(end, z) === kind && at(end, z).elevation === at(x, z).elevation) end++;
      const w = end - x,
        mid = x + (w - 1) / 2;
      if (kind === "glass") {
        // Continuous landscape across the fanlight. Let the sill and
        // door jambs interrupt it only at the actual rear passages.
        box(mid, 1.3, z - 0.16, w, 2.6, 0.28, pine);
        const bays = Math.ceil(w / 3.8);
        for (let j = 0; j < 3; j++) {
          const p = [],
            f = [],
            c = [];
          for (let m = 0; m <= w * 3; m++) {
            const u = m / 3 - w / 2,
              phase = u + mid;
            const h =
              j === 0
                ? 2.54
                : 2.04 -
                  0.32 * j +
                  0.17 * Math.sin(phase * 1.14 + j * 2.3) +
                  0.055 * Math.cos(phase * 2.5 + j);
            p.push(u, 0.65, 0, u, h, 0);
            c.push([0xfff3c7, 0x759d91, 0x456f70][j], [0xb9dede, 0xb5cba5, 0x8eb494][j]);
            const b = m * 2;
            if (m) f.push(b - 2, b, b + 1, b - 2, b + 1, b - 1);
          }
          surface(p, f, c, mid, 0, z + j * 0.016);
        }
        for (let i = 0; i <= bays; i++)
          box(x - 0.44 + (i * (w - 0.12)) / bays, 1.61, z + 0.05, 0.1, 1.86, 0.15, 0x68877c);
        cap(mid, 2.58, z, w, 0.18, 0.63, oak, honey, 0.045, 0.095);
        const doors = exits.filter((e) => e.z === z + 1 && e.x >= x && e.x < end).sort((a, b) => a.x - b.x);
        let start = x;
        const sill = (stop) => {
          if (stop > start) cap((start + stop - 1) / 2, 0.74, z, stop - start, 0.16, 0.86, oak, honey);
        };
        for (const door of doors) {
          sill(door.x);
          start = door.x + 1;
          surface(
            [-0.53, 0, 0, 0.53, 0, 0, 0.53, 2.04, 0, -0.53, 2.04, 0],
            [0, 1, 2, 0, 2, 3],
            [0x94735c, 0x94735c, pine, pine],
            door.x,
            0,
            z + 0.19,
          );
          box(door.x, 0.06, z + 0.35, 1, 0.12, 0.29, oak);
          for (const side of [-1, 1]) box(door.x + side * 0.54, 1, z + 0.33, 0.1, 2, 0.33, oak);
          cap(door.x, 2.04, z + 0.28, 1.24, 0.13, 0.43, oak, honey);
        }
        sill(end);
      } else if (kind === "desk") {
        // The writing surface bridges the staff gates. Keep the full
        // interaction run open, with a blotter centred on each attendant.
        cap(mid, 0.34, z, w - 0.05, 0.68, 0.8, pine, sage, 0.04, 0.2);
        form(mid, 0, z, w - 0.04, 0.83, 0.2, [
          [0.17, 0.02, 0x905c46, -0.32],
          [0.24, 0, honey, 0.08],
          [0.62, 0, oak, 0],
          [0.68, 0.04, oak, Math.PI / 2],
        ]);
        cap(mid, 0.75, z, w - 0.012, 0.16, 0.96, oak, ivory, 0.045, 0.22);
        for (let i = x; i < end; i++) {
          if (at(i, z).behavior !== 128 || at(i, z - 1)?.collision) continue;
          const staff = actors.some((a) => a.x === i && a.z === z - 1);
          const station = [center(517), center(725)].includes(at(i, z).key);
          if (staff || station) {
            flat(i, 0.835, z + 0.045, 0.86, 0.59, 0.11, pine);
            flat(i, 0.84, z + 0.045, 0.81, 0.54, 0.09, station ? 0x598880 : 0x849d87);
          }
          if (station || (i === x && at(i, z).key === center(726)))
            lamp(i + (station ? 0.66 : 0.25), z - 0.22);
          if (station && i > x && x <= cx && end > cx) register(i - 0.94, z + 0.03);
        }
      } else if (kind === "unit") {
        if (role(x, z - 1) !== "unit") {
          let depth = 1;
          while (role(x, z + depth) === "unit" && w === 1) depth++;
          const v = z + (depth - 1) / 2;
          cap(mid, 0.45, v, w - 0.12, 0.9, depth - 0.09, pine, sage, 0.05, 0.24);
          cap(mid, 0.91, v, w - 0.065, 0.14, depth - 0.045, sage, 0xb9ceba, 0.04, 0.25);
          flat(mid, 0.986, v, w - 0.29, depth - 0.31, 0.18, pine);
          if (depth > 1) {
            // Planting in the spine leaves a low, clear return tray at the tip.
            leaves(mid, 0.988, z + 0.35, 0.91);
            leaves(mid, 0.988, z + 1.04, 0.78);
            flat(mid, 0.991, z + depth - 1, 0.62, 0.68, 0.14, 0x86aca1);
          } else {
            form(mid, 0.986, v, w - 0.36, 0.62, 0.16, [
              [0, 0, 0x55807b, 0],
              [0.06, 0.042, 0x79a59b, 0.89],
              [0.085, 0.14, 0xa2c3b3, Math.PI / 2],
            ]);
          }
          box(mid, 0.6, v + depth / 2 - 0.04, w - 0.38, 0.13, 0.04, pine);
          box(mid, 0.54, v + depth / 2 - 0.02, w - 0.44, 0.04, 0.046, honey);
        }
      } else if (kind === "terminal" || kind === "shelf") {
        cap(mid, 0.62, z, w - 0.07, 1.24, 0.79, pine, sage);
        if (kind === "terminal") {
          cap(mid, 1.14, z - 0.045, 0.94, 0.72, 0.73, 0xd3b591, ivory, 0.09, 0.21);
          cap(mid, 1.14, z + 0.324, 0.78, 0.52, 0.135, 0x374e54, pine, 0.04, 0.11);
          flat(mid, 1.14, z + 0.399, 0.61, 0.36, 0.065, 0x86c4b7).rotation.x = Math.PI / 2;
          cap(mid, 0.825, z + 0.32, 0.75, 0.07, 0.32, oak, ivory);
          flat(mid, 0.865, z + 0.38, 0.51, 0.1, 0.04, pine);
        } else {
          const cloth = [0xad7058, 0xe6c697, 0x769385, 0x7d9990, 0xc38863];
          for (let j = 0; j < 8; j++) {
            const h = 0.38 + ((j * 7) % 4) * 0.06;
            box(
              mid + ((j - 3.5) * (w - 0.4)) / 8,
              0.63 + h / 2,
              z + 0.404,
              (w - 0.45) / 8,
              h,
              0.09,
              cloth[j % 5],
            );
          }
          cap(mid, 0.59, z + 0.36, w - 0.15, 0.08, 0.24, oak, honey);
          cap(mid, 1.27, z, w - 0.025, 0.13, 0.94, oak, honey);
        }
      } else if (kind === "seat") {
        cap(mid, 0.2, z, w - 0.23, 0.37, 0.69, 0x6a5047, oak);
        cap(mid, 0.34, z, w - 0.045, 0.12, 0.86, oak, honey);
        form(mid, 0.35, z - 0.31, w - 0.05, 0.27, 0.13, [
          [0, 0.02, pine, 0],
          [0.26, 0, 0x527972, 0],
          [0.61, 0, 0x7da698, 0.1],
          [0.69, 0.036, 0x95b4a4, 0.82],
          [0.72, 0.11, 0xabc2aa, Math.PI / 2],
        ]).rotation.x = -0.08;
        form(mid, 0.4, z + 0.095, w - 0.14, 0.71, 0.18, [
          [0, 0.065, pine, -0.48],
          [0.09, 0, 0x61918b, 0.12],
          [0.17, 0.036, 0x84aba0, 0.86],
          [0.197, 0.145, 0x98b6a4, Math.PI / 2],
        ]);
        for (const side of [-1, 1])
          cap(mid + side * (w / 2 - 0.095), 0.54, z + 0.03, 0.13, 0.36, 0.76, oak, honey, 0.042, 0.065);
      } else if (kind === "planter" || kind === "pot") {
        for (let i = x; i < end; i++) pot(i, z);
      } else if (kind === "cheek") {
        box(mid, 0.08, z, w, 0.16, 0.87, pine);
      } else if (kind === "base") {
        box(mid, 0.34, z, w, 0.68, 0.9, pine);
        cap(mid, 0.69, z, w, 0.12, 0.98, oak, 0xd5a575);
        if (w >= 3 && role(x, z - 1) === "glass") box(mid, 0.84, z - 0.38, w - 0.08, 0.27, 0.18, 0xbe9468);
      } else if (kind === "runner" || kind === "inlay") {
        if (role(x, z - 1) !== kind) {
          let depth = 1;
          while (role(x, z + depth) === kind) depth++;
          const v = z + (depth - 1) / 2,
            warm = kind === "runner";
          const cloth = warm ? 0xb8725e : 0x568681;
          flat(mid, 0.01, v, w - 0.06, depth - 0.06, 0.22, mix(cloth, pine, 0.32), 1);
          flat(mid, 0.014, v, w - 0.16, depth - 0.16, 0.18, mix(cloth, ivory, 0.46), 1);
          flat(mid, 0.018, v, w - 0.21, depth - 0.21, 0.15, cloth, 1);
          const size = Math.min(w, depth) * 0.31;
          sprig(mid, v + size * 0.55, size, mix(cloth, ivory, 0.32));
        }
      }
      x = end;
    }
  }

  for (const { x, z } of exits) {
    const c = at(x, z);
    if (!c) continue;
    // Keep the warp tread flush. The stepped profile belongs on its blocked cheek.
    const up = c.key === center(649) && c.behavior === 106;
    const down = c.key === center(673) && c.behavior === 107;
    if (
      (up || down) &&
      c.elevation === 4 &&
      !c.collision &&
      solid(x - 1, z) &&
      at(x - 1, z).key === center(up ? 648 : 672) &&
      at(x, z - 1)?.key === center(up ? 641 : 665) &&
      at(x, z + 1)?.key === center(up ? 657 : 681)
    ) {
      for (let i = 0; i < 5; i++) {
        const u = x + (i - 2) * 0.19;
        inset(u, z, 0.16, 0.92, pine, 0.018);
        const h = 0.12 + (up ? 4 - i : i) * 0.135;
        box(u - 1, 0.16 + h / 2, z, 0.19, h, 0.76, ivory).name = "tread";
        cap(u - 1, 0.18 + h, z, 0.19, 0.052, 0.79, oak, honey, 0.017, 0.03);
      }
    } else {
      const next = exits.some((e) => e.z === z && e.x === x + 1);
      const prev = exits.some((e) => e.z === z && e.x === x - 1);
      inset(x, z, 1, 0.9, clay, 0.018);
      inset(x + (Number(next) - Number(prev)) * 0.04, z, 0.84 + 0.08 * (next + prev), 0.047, ivory, 0.024);
    }
  }
}
