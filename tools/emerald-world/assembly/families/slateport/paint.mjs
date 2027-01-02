import { BoxGeometry, CylinderGeometry, DodecahedronGeometry, PlaneGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

const sea = (c) => c?.behavior === 21 && !c.collision;
const sand = (c) => c?.behavior === 33 || c?.behavior === 23;
const pick = (x, z) => Math.abs(Math.sin(x * 71.3 + z * 19.7) * 937.1) % 1;
const stone = [0x84979a, 0x788d90, 0x94a29c];
const canvas = [0xd86444, 0x249992, 0xe39a37, 0x4089b2];
const cream = 0xffedbf,
  oak = 0x81553f,
  iron = 0x374e59;

// Only join equal, nonempty spans. The sentinel at the far edge closes the last run.
function runs(length, key, draw) {
  let start = 0,
    last;
  for (let i = 0; i <= length; i++) {
    const next = i < length ? key(i) : undefined;
    if (next === last) continue;
    if (last) draw(start, i - start, last);
    start = i;
    last = next;
  }
}

function surface(c) {
  if (sea(c)) return c.key === "General/368" ? 0x368fab : 0x5fbfb8;
  if (sand(c)) return c.behavior === 23 ? 0xbad8bc : 0xf0d499;
  if (c.key.startsWith("Slateport/")) {
    if (c.key === "Slateport/514") return 0xc89a68;
    if (c.code >= 736 && c.code <= 759) return 0xefcd92;
    if (c.code >= 849 && c.code <= 875) return 0x87bdb2;
    return 0xe2d4b4;
  }
  if (c.code >= 336 && c.code <= 404) return 0x579da5;
  return c.collision ? 0x76a272 : 0x9fc983;
}

export function paint(reading, scene) {
  const { width: w, height: h, border, actors, exits } = reading;
  const cells = reading.cells.map((c) => {
    const [bank, code] = c.key.split("/");
    if (bank !== "General" && bank !== "Slateport") throw Error("Unexpected bank " + bank);
    return { ...c, bank, code: Number(code) };
  });
  scene.userData.indoor = false;
  const at = (x, z) => (x >= 0 && x < w && z >= 0 && z < h ? cells[z * w + x] : undefined);
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => at(x, z)));
  const solid = (c) => c?.collision && !reserved.has(c);
  const box = (x, y, z, w, h, d, color) => sculpt(scene, new BoxGeometry(w, h, d), color, x, y, z);
  const drum = (x, y, z, r, h, color) => sculpt(scene, new CylinderGeometry(r, r, h, 10), color, x, y, z);

  // Keep the channel continuous through map edges. Only tint the shallows
  // where the adjacent bank actually changes, including the repeating border.
  for (let z = 0; z < h; z++) {
    runs(
      w,
      (x) => surface(at(x, z)),
      (x, n, color) => {
        const wet = sea(at(x, z));
        sculpt(
          scene,
          new PlaneGeometry(n, 1, Math.ceil(n / 4)).rotateX(-Math.PI / 2),
          color,
          x + (n - 1) / 2,
          wet ? -0.075 : 0,
          z,
          1,
        );
        if (color === 0xc89a68) {
          for (const dz of [-0.31, 0.04, 0.36]) box(x + (n - 1) / 2, 0.005, z + dz, n, 0.01, 0.022, 0x9e7555);
        }
      },
    );
    for (let x = 0; x < w; x++) {
      const c = at(x, z),
        t = pick(x, z);
      if (sea(c)) {
        for (const [dx, dz] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const b = at(x + dx, z + dz) ?? border[((z + dz) & 1) * 2 + ((x + dx) & 1)];
          if (sea(b) || b.collision) continue;
          box(x + dx * 0.43, -0.058, z + dz * 0.43, dx ? 0.11 : 0.98, 0.012, dz ? 0.11 : 0.98, 0x9addca);
        }
        if (t < 0.084) {
          box(x, -0.046, z, 0.25 + t * 4, 0.012, 0.038, 0x83d6d6);
          box(x + 0.16, -0.046, z + 0.09, 0.17, 0.012, 0.022, 0xb1e4d9);
        }
      }
      if (solid(c) && c.bank === "General") {
        const tree = c.code === 198 || c.code === 199;
        if (tree || (c.code >= 336 && c.code <= 404)) {
          const crown = sculpt(
            scene,
            new DodecahedronGeometry(0.54),
            tree ? (t < 0.5 ? 0x398465 : 0x477f55) : t < 0.6 ? 0x526d74 : 0x667e80,
            x,
            tree ? 0.72 : 0.04,
            z,
          );
          crown.scale.set(1, tree ? 1.65 + t * 0.5 : 0.55 + t * 0.7, 1);
          crown.rotation.y = t * 6;
        }
      }
      if (
        c.key === "Slateport/737" &&
        c.elevation === 3 &&
        at(x, z + 1)?.key === "Slateport/745" &&
        at(x, z + 2)?.key === "Slateport/753" &&
        at(x, z + 1).elevation === 4 &&
        at(x, z + 2).elevation === 4
      ) {
        // Flat woven beach mats, including the occupied ones.
        box(x, 0.009, z + 1, 0.82, 0.018, 2.48, t < 0.5 ? 0xe58c60 : 0x61b5ad);
        for (const end of [-1, 1]) box(x, 0.023, z + 1 + end, 0.82, 0.01, 0.09, cream);
      }
    }
  }

  // Low garden rails stop at breaks in the verge.
  for (const vertical of [false, true]) {
    for (let line = 0; line < (vertical ? w : h); line++) {
      const point = (i) => (vertical ? [line, i] : [i, line]);
      runs(
        vertical ? h : w,
        (i) => {
          const c = at(...point(i));
          return (
            solid(c) &&
            c.bank === "General" &&
            (vertical ? [320, 322].includes(c.code) : c.code === 329) &&
            c.key
          );
        },
        (start, n) => {
          const [x, z] = point(start + (n - 1) / 2);
          for (const y of [0.21, 0.5]) box(x, y, z, vertical ? 0.11 : n, 0.1, vertical ? n : 0.11, cream);
          const count = Math.ceil(n / 2.4);
          for (let i = 0; i <= count; i++) {
            const [px, pz] = point(start - 0.38 + (i * (n - 0.24)) / count);
            box(px, 0.31, pz, 0.18, 0.62, 0.18, 0x658b89);
            box(px, 0.65, pz, 0.22, 0.07, 0.22, cream);
          }
        },
      );
    }
  }

  // Recess the darker footing below the coping. Break masonry courses
  // independently of the tile pitch and keep hardware inside blocked spans.
  function quay(vertical, line, start, n, timber) {
    const p = (u) => (vertical ? [line, start + u] : [start + u, line]);
    const block = (u, y, len, height, depth, color) => {
      const [x, z] = p(u);
      box(x, y, z, vertical ? depth : len, height, vertical ? len : depth, color);
    };
    const mid = (n - 1) / 2;
    block(mid, 0.075, n, 0.32, 0.69, 0x506e73);
    const count = Math.ceil(n / 1.52);
    for (let i = 0; i < count; i++) {
      const u = ((i + 0.5) * n) / count - 0.5,
        t = pick(...p(u));
      block(u, 0.255, n / count - 0.018, 0.15, 0.77, stone[Math.floor(t * 3)]);
      block(u, 0.35, n / count - 0.012, 0.06, 0.81, t < 0.35 ? 0xb8b79f : 0xd0c9ae);
    }
    if (!timber || n < 3) return;
    const intervals = Math.ceil((n - 1) / 4);
    for (let i = 0; i <= intervals; i++) {
      const [x, z] = p((i * (n - 1)) / intervals);
      drum(x, 0.53, z, 0.145, 0.31, iron).name = "bollard";
      drum(x, 0.71, z, 0.21, 0.07, 0x52606a);
      for (const y of [0.46, 0.515]) drum(x, y, z, 0.17, 0.043, 0xd5a966);
    }
  }
  for (const vertical of [false, true]) {
    for (let line = 0; line < (vertical ? w : h); line++) {
      runs(
        vertical ? h : w,
        (i) => {
          const c = vertical ? at(line, i) : at(i, line);
          if (!solid(c) || c.bank !== "Slateport" || c.behavior !== 0) return;
          const codes = vertical ? [564, 572, 711, 719] : [581, 605, 697];
          if (codes.includes(c.code)) return c.key + "/" + c.elevation;
        },
        (start, n, key) => quay(vertical, line, start, n, !key.startsWith("Slateport/697/")),
      );
    }
  }

  // Paired bands describe the sailcloth, not a blocked footprint. Put
  // the uprights at the back stops only and keep the trading aisle open.
  for (let z = 0; z < h - 2; z++) {
    runs(
      w,
      (x) => {
        const a = at(x, z),
          b = at(x, z + 1);
        return (
          [a, b].every(
            (c) =>
              c.bank === "Slateport" &&
              c.layer === 0 &&
              !c.collision &&
              c.elevation === 3 &&
              c.behavior === 0 &&
              !reserved.has(c),
          ) &&
          [517, 519, 525, 526, 527, 549, 551].includes(a.code) &&
          [557, 559, 565, 567, 760, 761, 762].includes(b.code)
        );
      },
      (x, n) => {
        const left = at(x, z).code === 517 && at(x + n - 1, z).code === 551;
        const right = at(x, z).code === 549 && at(x + n - 1, z).code === 519;
        if (n < 3 || !(left || right)) return;
        const tint = canvas[Math.floor(pick(x, z) * 4)],
          mid = x + (n - 1) / 2;
        box(mid, 1.94, z + 1.44, n - 0.12, 0.105, 0.11, oak).name = "awning";
        for (const end of [x, x + n - 1]) {
          if (solid(at(end, z + 2))) {
            box(end, 0.98, z + 1.59, 0.11, 1.96, 0.11, oak);
            box(end, 1.9, z + 1.52, 0.12, 0.13, 0.27, oak);
          }
        }
        for (let u = x + 1; u < x + n - 1; u++) {
          if (!solid(at(u, z + 2))) continue;
          box(u, 0.29, z + 2, 0.88, 0.58, 0.69, oak);
          for (const y of [0.17, 0.41, 0.62]) box(u, y, z + 2, 0.92, 0.11, 0.73, 0xc48a51);
          for (const dx of [-0.26, 0, 0.26]) {
            const fruit = pick(u + dx, z);
            sculpt(
              scene,
              new DodecahedronGeometry(0.15),
              fruit < 0.5 ? 0xf6b436 : 0xb5c94c,
              u + dx,
              0.76,
              z + 1.9 + fruit * 0.22,
            );
          }
        }
        const panels = n * 2 + 1;
        for (let i = 0; i < panels; i++) {
          const u = x - 0.5 + ((i + 0.5) * n) / panels,
            color = i % 2 ? cream : tint;
          for (const side of [-1, 1]) {
            box(u, 2.2, z + 0.52 + side * 0.47, n / panels, 0.075, 1.04, color).rotation.x = side * 0.44;
          }
          box(u, 1.88, z + 1.45, n / panels - 0.008, 0.2, 0.063, color);
          const hem = drum(u, 1.78, z + 1.45, 0.13, 0.065, color);
          hem.rotation.x = Math.PI / 2;
          hem.scale.x = (n / panels - 0.008) / 0.26;
        }
      },
    );
  }

  // Join blocked wall courses. Leave the door cell itself and every
  // walkable overhang empty, even when a lintel repeats across the row.
  function wall(c) {
    if (!solid(c)) return;
    if (c.bank === "General") {
      if (c.code >= 48 && c.code <= 67) return 0x4686aa;
      if (c.code >= 80 && c.code <= 99) return 0xc85243;
    } else {
      if (c.code >= 856 && c.code <= 869) return 0x986148;
      if (c.code >= 881 && c.code <= 917) return 0x538e91;
      if (c.code >= 776 && c.code <= 812) return 0x43799b;
      if (c.code >= 661 && c.code <= 695) return 0x387a8d;
      if (c.code >= 712 && c.code <= 732) return 0xc9764e;
      if (c.code >= 576 && c.code <= 604 && ![579, 581, 589, 597].includes(c.code)) return 0x539797;
    }
  }
  for (let z = 0; z < h; z++) {
    runs(
      w,
      (x) => wall(at(x, z)),
      (x, n, tint) => {
        const mid = x + (n - 1) / 2,
          wreck = tint === 0x986148;
        const height = wreck ? 1.22 : 1.93;
        box(mid, height / 2, z, n, height, 1, wreck ? oak : 0xf2dbac);
        box(mid, height + 0.11, z, n, 0.22, 1, tint);
        box(mid, height - 0.04, z + 0.476, n, 0.09, 0.046, iron);
        runs(
          n,
          (i) => !wall(at(x + i, z + 1)),
          (first, len) => {
            const center = x + first + (len - 1) / 2;
            box(center, 0.15, z + 0.49, len, 0.3, 0.02, wreck ? iron : 0xa18a74);
            const bays = Math.ceil(len / 1.7);
            for (let i = 0; i < bays; i++) {
              const u = x + first - 0.5 + ((i + 0.5) * len) / bays;
              if (wreck) {
                drum(u, 0.76, z + 0.48, 0.24, 0.04, 0xc08a51).rotation.x = Math.PI / 2;
                drum(u, 0.76, z + 0.496, 0.175, 0.02, iron).rotation.x = Math.PI / 2;
              } else {
                box(u, 1.12, z + 0.49, 0.72, 0.81, 0.02, iron);
                for (const dx of [-0.16, 0.16]) box(u + dx, 1.14, z + 0.5, 0.27, 0.62, 0.012, 0x73b6bd);
                box(u, 0.72, z + 0.49, 0.81, 0.09, 0.045, tint);
              }
            }
          },
        );
      },
    );
  }
}
