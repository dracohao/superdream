import { BoxGeometry, DodecahedronGeometry, PlaneGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

const cube = new BoxGeometry();
const sheet = new PlaneGeometry().rotateX(-Math.PI / 2);
const stone = new DodecahedronGeometry(1);
const sea = { ocean: 0x429dc2, trench: 0x366ca2, shelf: 0x58b6c1, shoal: 0x83d4c6 };
const land = {
  lawn: 0x96c972,
  hill: 0xadd479,
  path: 0xe4c995,
  sand: 0xf1d79c,
  cliff: 0xc39b72,
  reef: 0x719696,
  grove: 0x659b64,
  deck: 0x965f42,
  foundation: 0xd6c7a6,
};
const houses = new Map([
  ["General/65", 0xd8684d],
  ["General/97", 0x539ab9],
  ["General/461", 0x678ab2],
  ["Mossdeep/673", 0x408c95],
  ["Mossdeep/749", 0x627e9e],
]);
const steps = new Set(["General/175", "General/207"]);
const edge = new Set([
  "General/104",
  "General/106",
  "General/112",
  "General/114",
  "General/120",
  "General/122",
  "General/128",
  "General/130",
  "General/136",
  "General/138",
  "General/144",
  "General/146",
]);
const noise = (x, z) => {
  const t = Math.sin(x * 13.43 + z * 73.71) * 4711;
  return t - Math.floor(t);
};

function ground(c) {
  const [bank, code] = c.key.split("/");
  const n = Number(code);
  const general = bank === "General";
  if ((!general && bank !== "Mossdeep") || general !== n < 512 || n !== (c.word & 1023))
    throw Error("Unsupported Mossdeep key " + c.key);
  if (c.behavior === 0x17) return "shoal";
  if (c.behavior === 0x12) return "trench";
  if (c.behavior === 0x15) {
    if (c.collision) return "reef";
    return general ? "ocean" : "shelf";
  }
  if (c.behavior === 0x21 || steps.has(c.key)) return "sand";
  if (general) {
    if (n === 246 && c.elevation === 4 && !c.collision && !c.layer) return "deck";
    if (edge.has(c.key) && c.collision && c.layer === 1) return "cliff";
    if (n === 404 || n === 238) return "reef";
    if ((n >= 8 && n <= 33) || n === 416 || n === 424) return "cliff";
    if (n >= 280 && n <= 298) return "path";
    if (n >= 336 && n <= 388) return "reef";
    if ((n >= 40 && n <= 99) || (n >= 426 && n <= 461)) return "foundation";
    if ((n >= 107 && n <= 191) || c.behavior === 12) return "cliff";
  } else {
    if ([765, 851].includes(n)) return "reef";
    if ([711, 719, 727, 814, 822].includes(n)) return "foundation";
    if ((n >= 794 && n <= 805) || n === 853 || n === 854) return "grove";
    if ((n >= 676 && n <= 698) || (n >= 824 && n <= 850)) return "reef";
    if (n >= 881 && n <= 910) return "ocean";
    if ((n >= 656 && n <= 675) || (n >= 730 && n <= 751) || n >= 856) return "foundation";
  }
  return c.elevation >= 7 ? "hill" : "lawn";
}

export function paint(r, scene) {
  const { width: w, height: h } = r;
  scene.userData.indoor = false;
  const doors = (scene.userData.buildings = []);
  const clear = new Set([...r.actors, ...r.exits].map((p) => p.x + w * p.z));
  const cells = r.cells.map(ground),
    border = r.border.map(ground);
  const at = (x, z) =>
    x < 0 || x >= w || z < 0 || z >= h ? border[(x & 1) + 2 * (z & 1)] : cells[x + z * w];
  const wet = (x, z) => Object.hasOwn(sea, at(x, z));
  const box = (x, y, z, dx, dy, dz, tint) => sculpt(scene, cube, tint, x, y, z).scale.set(dx, dy, dz);
  const patch = (x, y, z, dx, dz, tint) => {
    const mesh = sculpt(scene, sheet, tint, x, y, z, 1);
    mesh.scale.set(dx, 1, dz);
    return mesh;
  };
  const lump = (x, y, z, dx, dy, dz, tint) => {
    const mesh = sculpt(scene, stone, tint, x, y, z);
    mesh.scale.set(dx, dy, dz);
    mesh.rotation.y = noise(x, z) * 3;
  };

  // Only the exposed, continuous upper lip gets wooden planking.
  const exposed = cells.map(
    (kind, i) => kind === "deck" && !clear.has(i) && wet(i % w, Math.floor(i / w) - 1),
  );
  for (let i = 0; i < cells.length; i++) {
    const paired = (i % w > 0 && exposed[i - 1]) || (i % w < w - 1 && exposed[i + 1]);
    if (cells[i] === "deck" && !(exposed[i] && paired)) cells[i] = "lawn";
  }

  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w;) {
      const i = x + w * z,
        kind = cells[i],
        c = r.cells[i];
      const water = wet(x, z);
      const raised = c.collision && !clear.has(i) && (kind === "cliff" || kind === "reef");
      let n = 1;
      while (
        n < 10 &&
        x + n < w &&
        cells[i + n] === kind &&
        (kind !== "cliff" || edge.has(c.key) === edge.has(r.cells[i + n].key)) &&
        r.cells[i + n].collision === c.collision &&
        !clear.has(i + n) &&
        !clear.has(i)
      )
        n++;
      const mid = x + (n - 1) / 2;
      if (water) patch(mid, -0.035, z, n, 1, sea[kind]);
      else sculpt(scene, cube, land[kind], mid, -0.03, z, 1).scale.set(n, 0.06, 1);

      if (kind === "deck") {
        box(mid, 0.008, z, n, 0.054, 1, 0x925c40);
        for (let j = 0; j < 3 * n; j++)
          box(
            x - 0.5 + (j + 0.5) / 3,
            0.043,
            z,
            0.31,
            0.02,
            0.97,
            noise(x + j, z) < 0.4 ? 0xe4b577 : 0xdca66a,
          );
        box(mid, 0.063, z - 0.46, n, 0.07, 0.08, 0xffdfa1);
      } else if (raised && kind === "cliff") {
        // A low sediment band and a projecting turf cap on the inhabited terraces.
        const green = edge.has(c.key);
        box(mid, 0.15, z, n, 0.31, 0.98, 0xad7958);
        box(mid, 0.21, z, n, 0.052, 1, 0xd59c70);
        box(mid, 0.35, z, n, 0.1, 1, green ? 0x8bb963 : 0xe3b784);
      } else if (raised) {
        for (let a = 0; a < n;) {
          const t = noise(x + a, z);
          const span = Math.min(n - a, 1 + Math.floor(3 * t));
          const center = x + a + (span - 1) / 2;
          lump(center, 0.04, z, span * 0.53, 0.38 + t * 0.42, 0.54, 0x617e86);
          lump(center, 0.29 + t * 0.28, z - 0.05, span * 0.43, 0.19, 0.44, 0x9bb4ae);
          a += span;
        }
      } else if (water && n >= 3 && noise(mid, z) < 0.32) {
        // Broken crescents under the surf contact plane, with quiet stretches between.
        const length = 0.8 + noise(z, mid) * (n - 1.2);
        const tint = kind === "trench" ? 0x508bb6 : 0x9edfd9;
        for (let j = -1; j <= 1; j++) {
          const line = patch(
            mid + (j * length) / 3,
            -0.019,
            z + j * j * 0.085,
            length / 3 + 0.01,
            j ? 0.035 : 0.065,
            tint,
          );
          line.rotation.y = -j * Math.atan(0.255 / length);
        }
        patch(mid + 0.28, -0.018, z + 0.23, length * 0.24, 0.039, tint);
      }
      x += n;
    }
  }

  for (let i = 0; i < cells.length; i++) {
    const x = i % w,
      z = Math.floor(i / w),
      c = r.cells[i];
    if (wet(x, z)) {
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const next = at(x + dx, z + dz);
        if (!Object.hasOwn(sea, next) || (next === "shoal" && cells[i] !== "shoal"))
          patch(x + dx * 0.445, -0.01, z + dz * 0.445, dx ? 0.11 : 1, dz ? 0.11 : 1, 0xc2eee1);
      }
    }
    if (clear.has(i)) continue;
    if (
      steps.has(c.key) &&
      !c.collision &&
      ((x + 1 < w && steps.has(r.cells[i + 1].key)) || (x > 0 && steps.has(r.cells[i - 1].key)))
    ) {
      for (let j = 0; j < 4; j++) box(x, 0.035 - j * 0.009, z - 0.375 + j / 4, 1, 0.019, 0.22, 0xf6deaf);
    }
    if (
      cells[i] === "grove" &&
      c.collision &&
      at(x + 1, z) === "grove" &&
      r.cells[i + 1].collision &&
      [802, 804].includes(c.word & 1023) &&
      !clear.has(i + 1) &&
      x + 1 < w
    ) {
      const tall = 1.1 + noise(x, z) * 0.42;
      box(x + 0.5, 0.41, z, 0.33, 0.82, 0.35, 0x926748);
      lump(x + 0.5, tall, z, 1, 0.74, 0.82, 0x338466);
      lump(x + 0.36, tall + 0.42, z, 0.76, 0.59, 0.65, 0x71b961);
    }
  }

  // Extend each facade only along its continuous door row. Keep the recess open.
  for (const { x, z } of r.exits) {
    const i = x + z * w,
      c = r.cells[i],
      roof = houses.get(c.key);
    if (!roof || c.behavior !== 0x69 || !c.layer || at(x, z - 1) !== "foundation") continue;
    const wing = (side) => {
      let count = 0;
      for (
        let a = x + side;
        a >= 0 && a < w && at(a, z) === "foundation" && r.cells[a + w * z].collision && !clear.has(a + w * z);
        a += side
      )
        count++;
      return count;
    };
    const left = wing(-1),
      right = wing(1);
    if (!left || !right) continue;
    const mid = x + (right - left) / 2,
      span = left + right + 1;
    if (
      [...clear].some(
        (j) =>
          j !== i &&
          Math.abs((j % w) - mid) < span / 2 &&
          Math.floor(j / w) >= z - 2 &&
          Math.floor(j / w) <= z,
      )
    )
      continue;
    doors.push([x, z]);
    box(mid, 0.92, z - 1.5, span, 1.84, 2, 0xffe8b9);
    for (const side of [-1, 1]) {
      const width = side < 0 ? left : right;
      const center = x + (side * (width + 1)) / 2;
      box(center, 0.92, z, width, 1.84, 1, 0xffe8b9);
      box(center, 0.19, z, width, 0.38, 1.02, 0xb79075);
      box(center, 1.1, z + 0.51, width * 0.7, 0.64, 0.04, 0x41728a);
      box(center, 1.21, z + 0.54, width * 0.7, 0.08, 0.03, 0x9fdfdf);
    }
    box(x, 0.83, z - 0.48, 1, 1.66, 0.04, 0x364855);
    box(mid, 1.91, z - 1, span, 0.16, 3, 0xfff1cd);
    box(mid, 2.19, z - 1, span, 0.42, 3, roof);
    box(mid, 2.54, z - 1, span - 0.45, 0.3, 2.3, roof);
  }
}
