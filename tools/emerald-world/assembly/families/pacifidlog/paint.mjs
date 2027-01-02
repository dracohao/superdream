import { pacifidlogIndoor } from "../../ambience/lighting.mjs";
import { BoxGeometry, CylinderGeometry, DodecahedronGeometry, PlaneGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

// Local coordinates along the flow, then across it. Positive rotations face north.
const flows = ["east", "west", "north", "south"];
const angles = [0, Math.PI, Math.PI / 2, -Math.PI / 2];
const stone = [0x948978, 0xa09682, 0x8f877a, 0xaaa08a];
const cedar = [0xd79a59, 0xc68249, 0xe4ad67, 0xd0904c];
const salt = (x, z) => ((Math.imul(x + 13, 73856093) ^ Math.imul(z + 7, 19349663)) >>> 7) % 97;

export function paint({ cells, border, width, height, actors, exits }, scene) {
  const tower = border.some((t) => t.key === "Pacifidlog/513");
  const cavern = border.some((t) => t.key === "Pacifidlog/638");
  scene.userData.indoor = pacifidlogIndoor({ border });
  const reserved = new Set([...actors, ...exits].map((p) => p.z * width + p.x));
  const index = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? z * width + x : -1);
  const cell = (x, z) => cells[index(x, z)];
  const box = (x, z, y, w, d, h, color) => sculpt(scene, new BoxGeometry(w, h, d), color, x, y, z);
  const flat = (x, z, y, w, d, color, angle = 0) => {
    const mesh = sculpt(scene, new PlaneGeometry(w, d).rotateX(-Math.PI / 2), color, x, y, z, 1);
    mesh.rotation.y = angle;
    return mesh;
  };

  function surface(t, i) {
    const { key, behavior: b, collision, elevation: e } = t;
    const local = key.startsWith("Pacifidlog/");
    if (!local && !key.startsWith("General/")) throw Error("Unexpected bank " + key);
    const n = Number(key.split("/")[1]);
    if (local && (n === 577 || n === 567)) return "void";
    if (local && n === 705) return "sky";
    if (reserved.has(i) && collision) return "threshold";
    if (collision) {
      if (local && [519, 527, 535, 543].includes(n)) return "rubble";
      if (tower || cavern || (local && n >= 672 && n <= 692)) return "wall";
      if (local || n < 100) return "timber";
      return n >= 336 ? "reef" : "bluff";
    }
    if (local) {
      if (b >= 0x50 && b <= 0x53 && (e === 1 || e === 3)) return flows[b - 0x50];
      if (n === 566 && b === 0xd2 && (e === 0 || e === 3)) return "fragile";
      if (e === 3 && b === 10) return "deck";
      if (e === 3 && b >= 0x74 && b <= 0x77) return b < 0x76 ? "vertical" : "horizontal";
      if (n === 580 || n === 588) return "stairs";
      if (n === 565 || n === 702) return "shade";
      if (n === 564 || n === 701 || n === 612 || n === 669 || n === 670) return "floor";
    }
    if (b === 0x11 || b === 0x12) return "deep";
    if (b === 0x15) return "sea";
    if (b === 0x17 || b === 0x21) return "sand";
    return cavern ? "shale" : "threshold";
  }

  const kinds = cells.map(surface);
  const at = (x, z) => kinds[index(x, z)];
  const colors = {
    void: 0x25243a,
    sky: 0x98cdd7,
    threshold: 0xbcaa89,
    floor: 0x635c58,
    fragile: 0xba9c81,
    shade: 0x766d64,
    stairs: 0x433e43,
    rubble: 0x968673,
    wall: 0x4c4952,
    bluff: 0x6e6558,
    reef: 0x246576,
    shale: 0x827884,
    sea: 0x248fa6,
    deep: 0x225b86,
    sand: 0xe7ce93,
    timber: 0x815035,
    deck: 0x764528,
    horizontal: 0x217f97,
    vertical: 0x217f97,
  };

  // Stop at height changes and openings. Short spans also keep batches local.
  function span(x, z, kind, vertical, limit) {
    const start = index(x, z);
    let n = 1;
    while (n < limit && !reserved.has(start)) {
      const i = index(x + (vertical ? 0 : n), z + (vertical ? n : 0));
      if (kinds[i] !== kind || reserved.has(i) || cells[i].elevation !== cells[start].elevation) break;
      n++;
    }
    return n;
  }

  function channel(x, z, length, dir, seed) {
    const a = angles[dir],
      dx = Math.cos(a),
      dz = -Math.sin(a);
    flat(x, z, -0.014, length, 1, cavern ? 0x286879 : 0x18768c, a);
    // Tapered wakes point downstream, including on one-cell turns.
    const offset = ((seed % 7) - 3) * 0.061;
    for (let u = -0.5 * length + 0.52; u < length * 0.5; u += 1.8 + (seed % 5) * 0.12) {
      const tip = Math.min(u + 0.21, length * 0.5 - 0.07);
      for (const side of [-1, 1]) {
        const v = offset + side * 0.088;
        flat(
          x + dx * (tip - 0.14) - dz * v,
          z + dz * (tip - 0.14) + dx * v,
          -0.003,
          0.34,
          0.048,
          0xa8eee2,
          a + side * 0.56,
        );
      }
      const tail = Math.min(0.87, tip + length / 2 - 0.36);
      flat(
        x + dx * (tip - 0.33 - tail / 2) - dz * offset,
        z + dz * (tip - 0.33 - tail / 2) + dx * offset,
        -0.006,
        tail,
        0.032,
        0x64c9ca,
        a,
      );
    }
  }

  function boards(x, z, n, vertical, bridge, seed) {
    const beam = (u, v, y, w, d, h, color) =>
      vertical ? box(x + v, z + u, y, d, w, h, color) : box(x + u, z + v, y, w, d, h, color);
    const breadth = bridge ? 0.81 : 1;
    for (const side of [-1, 1]) beam(0, side * (breadth / 2 - 0.09), -0.079, n, 0.15, 0.15, 0x70432e);
    const count = bridge ? n * 3 : 3;
    for (let j = 0; j < count; j++) {
      const p = (j + 0.5) / count - 0.5;
      const tone = cedar[(seed + j + Math.floor(j / 3)) % 4];
      if (bridge) beam(p * n, 0, -0.021, 0.312, breadth, 0.065, tone);
      else beam(0, p, -0.021, n - 0.016, 0.32, 0.065, tone);
    }
    if (bridge)
      for (const end of [-1, 1])
        for (const side of [-1, 1])
          beam(end * (n / 2 - 0.15), side * 0.31, 0.022, 0.059, 0.19, 0.026, 0xffda97);
  }

  // A door flanked by solid timber and facing a landing identifies a raft house.
  scene.userData.buildings = [];
  for (const { x, z } of exits) {
    const key = cell(x, z)?.key;
    if (key !== "Pacifidlog/538" && key !== "General/97") continue;
    if (
      at(x, z + 1) !== "deck" ||
      ![-1, 0, 1].every((dx) => at(x + dx, z - 1) === "timber" && (!dx || at(x + dx, z) === "timber"))
    )
      continue;
    scene.userData.buildings.push([x, z]);
  }

  const done = new Set();
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const i = index(x, z);
      if (done.has(i)) continue;
      const kind = kinds[i],
        dir = flows.indexOf(kind),
        seed = salt(x, z);
      const vertical = dir >= 2 || kind === "vertical";
      const n = span(x, z, kind, vertical, kind === "deck" ? 3 : 6);
      const cx = x + (vertical ? 0 : (n - 1) / 2),
        cz = z + (vertical ? (n - 1) / 2 : 0);
      for (let j = 0; j < n; j++) done.add(i + j * (vertical ? width : 1));
      if (dir >= 0) {
        channel(cx, cz, n, dir, seed);
        continue;
      }
      const bridge = kind === "vertical" || kind === "horizontal";
      const water = bridge || kind === "sea" || kind === "deep";
      flat(cx, cz, -0.014, vertical ? 1 : n, vertical ? n : 1, colors[kind]);
      if (reserved.has(i) && water && !bridge) continue;
      if (bridge || kind === "deck") {
        boards(cx, cz, n, vertical, bridge, seed);
      } else if (water && n >= 2 && seed % 3 === 0) {
        flat(cx, z + 0.17, -0.005, 0.36 + seed / 180, 0.034, 0x72cbd1);
        flat(cx + 0.34, z + 0.07, -0.005, 0.21, 0.026, 0x92dad6);
      } else if (kind === "wall" || kind === "bluff" || kind === "timber") {
        if (
          kind === "timber" &&
          scene.userData.buildings.some(
            ([door, row]) => (z === row || z === row - 1) && x >= door - 1 && x + n <= door + 2,
          )
        )
          continue;
        const h = kind === "wall" ? (at(x, z + 1) === "wall" ? 0.89 : 0.59) : 0.43;
        box(cx, z, h / 2 - 0.025, n, 1, h, colors[kind]);
        const blocks = Math.ceil(n / 2);
        for (let j = 0; j < blocks; j++)
          box(
            x - 0.5 + ((j + 0.5) * n) / blocks,
            z,
            h,
            n / blocks - 0.026,
            0.974,
            0.12,
            kind === "timber" ? 0xb57242 : stone[(seed + j) % 4],
          );
      } else if (kind === "reef" || kind === "rubble") {
        // Let adjacent reef cells share an outcrop. Loose tower debris stays local.
        for (let j = 0; j < n;) {
          const s = salt(x + j, z);
          const size = kind === "reef" && j + 1 < n && s % 3 ? 2 : 1;
          const rock = sculpt(
            scene,
            new DodecahedronGeometry(0.52),
            stone[s % 4],
            x + j + (size - 1) / 2,
            0.074,
            z,
          );
          rock.geometry.rotateY(s);
          rock.scale.set(0.96 * size, 0.48 + s / 210, 0.94);
          j += size;
        }
      } else if (kind === "floor") {
        const slabs = Math.ceil(n / 2);
        for (let j = 0; j < slabs; j++)
          flat(x - 0.5 + ((j + 0.5) * n) / slabs, z, 0, n / slabs - 0.018, 0.981, stone[(seed + j) % 4]);
      } else if (kind === "stairs") {
        for (let j = 0; j < 4; j++) flat(cx, z - 0.34 + j * 0.227, 0.002, 0.83, 0.18, stone[j]);
      } else if (kind === "fragile") {
        for (let j = 0; j < n; j++) {
          const s = salt(x + j, z),
            a = ((s % 6) * Math.PI) / 3;
          const hub = x + j + ((s % 5) - 2) * 0.048;
          for (const turn of [0, 2.45, 4.13]) {
            const b = a + turn,
              len = turn === 0 ? 0.37 : 0.24;
            flat(
              hub + (Math.cos(b) * len) / 2,
              z - (Math.sin(b) * len) / 2,
              -0.006 + turn * 0.001,
              len,
              0.044,
              0x533f39,
              b,
            );
          }
        }
      }
    }

  for (const [x, z] of scene.userData.buildings) {
    const key = cell(x, z).key;
    const clinic = key === "General/97";
    box(x, z - 1, 0.76, 3, 1, 1.58, 0x945735);
    for (const side of [-1, 1]) {
      box(x + side, z, 0.76, 0.99, 0.98, 1.58, 0xe6b675);
      box(x + side, z + 0.493, 1, 0.55, 0.03, 0.49, 0x384956);
      box(x + side, z + 0.514, 1, 0.053, 0.024, 0.5, 0xffdf98);
    }
    box(x, z - 0.51, 0.74, 0.98, 0.02, 1.49, 0x493538);
    box(x, z - 0.5, 1.6, 3.32, 2.3, 0.17, 0x643e30);
    const roof = sculpt(
      scene,
      new CylinderGeometry(0.42, 1, 0.94, 4),
      clinic ? 0xc44b40 : 0x42827c,
      x,
      2.13,
      z - 0.5,
    );
    roof.geometry.rotateY(Math.PI / 4);
    roof.scale.set(2.39, 1, 1.68);
    box(x, z - 0.5, 2.62, 1.49, 1.04, 0.1, clinic ? 0xffddae : 0x76b29a);
  }
}
