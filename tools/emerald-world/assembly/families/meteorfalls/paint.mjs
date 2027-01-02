import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial } from "three";

const tide = -0.075;
const wave = (x, z) => Math.sin(x * 1.73 + z * 5.19) * Math.cos(z * 2.1 - x * 0.81);

// Indexed ribbons. The first edge runs from left to right as seen from the south.
function surface(scene, name, material = 0) {
  const points = [],
    colors = [],
    indices = [];
  function strip(a, b, c, d, near, far = near) {
    const i = points.length / 3;
    points.push(...a, ...b, ...c, ...d);
    colors.push(...near.toArray(), ...near.toArray(), ...far.toArray(), ...far.toArray());
    indices.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
  }
  function flat(l, r, n, s, y, color, end = color) {
    strip([l, y, n], [r, y, n], [l, y, s], [r, y, s], color, end);
  }
  function finish() {
    if (!indices.length) return;
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(points, 3));
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mesh = new Mesh(g, new MeshBasicMaterial({ vertexColors: true }));
    mesh.name = name;
    mesh.userData.fieldMaterial = material;
    scene.add(mesh);
  }
  return { strip, flat, finish };
}

function classify(c) {
  const [bank, number] = c.key.split("/");
  const k = Number(number);
  if (bank === "General") {
    if (c.elevation === 1 && !c.collision) {
      if (c.behavior === 19) return "fall";
      if (c.behavior === 21) return "pool";
    }
    if (c.collision && k >= 336 && k <= 364) return "reef";
  } else if (bank === "MeteorFalls") {
    if (k === 640 || k === 641) return "pool";
    if (c.behavior === 22) return "lip";
    if (c.behavior === 59) return "drop";
    if (c.behavior === 97) return "ladder";
    if (k === 514) return "steps";
    if (k === 553) return "scree";
    if (k >= 608 && k <= 618 && !c.collision) return "deck";
    if (c.collision) return c.layer ? "rib" : "shelf";
    return "floor";
  }
  throw Error("Unhandled Meteor Falls cell " + c.key);
}

export function paint(reading, scene) {
  scene.userData.indoor = true;
  const { width, height, cells, actors, exits } = reading;
  const ground = surface(scene, "Stone", 1),
    detail = surface(scene, "Seams");
  const water = surface(scene, "Pools"),
    falls = surface(scene, "Cascade");
  const bridge = surface(scene, "Crossing");
  const grid = cells.map((c) => ({ ...c, kind: classify(c) }));
  const at = (x, z) => (x >= 0 && x < width ? grid[z * width + x] : undefined);
  const openings = [...actors, ...exits];
  for (const { x, z } of openings) {
    const c = at(x, z);
    if (c) c.kind = c.kind === "ladder" ? "ladder" : "opening";
  }

  // Elevation 15 retains the traveller's layer. Only continue the channel
  // through paired spans with water entering and leaving the crossing.
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const c = at(x, z),
        next = at(x, z + 1);
      if (
        c.kind === "deck" &&
        next?.kind === "deck" &&
        c.elevation === 15 &&
        next.elevation === 15 &&
        at(x, z - 1)?.kind === "pool" &&
        at(x, z + 2)?.kind === "pool"
      )
        c.channel = next.channel = true;
      if (c.kind === "fall" && ![at(x, z - 1), next].some((n) => n?.kind === "fall")) c.kind = "pool";
    }

  function level(c) {
    switch (c?.kind) {
      case "pool":
      case "fall":
        return tide;
      case "reef":
        return 0.31;
      case "rib":
        return 0.86;
      case "shelf":
        return 0.52;
      case "drop":
        return 0.21;
      case "deck":
        return 0.045;
      default:
        return 0;
    }
  }

  // Follow the bedding across adjacent cuts. Keep the outer ring and the
  // high point of each grouped bench fixed, even on the narrow pool banks.
  const fold = (x, z) => Math.sin(0.83 * x + 0.52 * z) * Math.cos(0.31 * x - 0.78 * z);
  function crown(l, r, n, s, y, tint) {
    const drift = wave(l, n),
      peak = y + 0.14 + 0.08 * drift;
    const left = fold(l, n),
      right = fold(r, s);
    const z = n + 0.5;
    let exposed = false,
      damp = false,
      front = false;
    function edge(c) {
      if (!c || level(c) > 0.21) return;
      exposed = true;
      if (level(c) === tide) damp = true;
    }
    edge(at(l - 0.5, z));
    edge(at(r + 0.5, z));
    for (let x = l + 0.5; x < r; x++) {
      edge(at(x, z - 1));
      const below = at(x, z + 1);
      edge(below);
      if (below && level(below) < y) front = true;
    }
    const mineral =
      exposed &&
      drift >= (damp ? 0.35 : 0.64) &&
      drift >= Math.max(wave(l, n - 1), wave(l, n + 1)) &&
      !openings.some((e) => e.x > l - 1.5 && e.x < r + 1.5 && Math.abs(e.z - z) <= 1);
    const h = peak - (mineral ? 0.061 * drift : 0);
    const skew = r - l === 1 ? 0.105 : 0.19;
    const top = [
      [l + 0.22 + 0.11 * left, h, s - 0.26 + skew * left],
      [r - 0.22 + 0.09 * right, h, s - 0.26 - skew * right],
      [r - 0.19 - 0.06 * right, h, n + 0.15 - 0.09 * right],
      [l + 0.19 - 0.07 * left, h, n + 0.15 + 0.09 * left],
    ];
    const base = [
      [l, y, s],
      [r, y, s],
      [r, y, n],
      [l, y, n],
    ];
    const rim = tint.clone().lerp(new Color(0xf6ab65), front ? 0.68 : 0.24 + 0.18 * left);
    const bed = tint.clone().lerp(new Color(0x512e51), 0.55 - 0.27 * left);
    const clay = tint.clone().lerp(new Color(0xc46240), 0.45 + 0.32 * right);
    ground.strip(top[3], top[2], top[0], top[1], bed, clay);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      if (
        (i === 0 && front) ||
        (i === 1 && level(at(r + 0.5, z)) === tide) ||
        (i === 3 && level(at(l - 0.5, z)) === tide)
      ) {
        // A wedge of hard ochre pinches out along the softer plum shale.
        const cut = (k, t) => top[k].map((v, d) => v + (base[k][d] - v) * t);
        const a = cut(i, 0.45 + 0.32 * left),
          b = cut(j, 0.45 - 0.32 * right);
        ground.strip(top[i], top[j], a, b, rim, clay);
        ground.strip(a, b, base[i], base[j], bed, tint);
      } else {
        ground.strip(top[i], top[j], base[i], base[j], i === 3 ? rim : clay, i === 0 ? tint : bed);
      }
    }

    // Small intergrown lenses sit in the cap, with the coldest facets
    // concentrated along wet faults. Stay clear of the aperture shoulders.
    if (!mineral) return;
    const x = (l + r) / 2 + (r - l - 1) * 0.33 * left;
    const t = (x - l) / (r - l);
    const mid = ((1 - t) * (top[0][2] + top[3][2])) / 2 + (t * (top[1][2] + top[2][2])) / 2;
    const root = new Color(0x40305c),
      ice = new Color(damp ? 0xcafffa : 0xcbdafa);
    const blue = new Color(damp ? 0x54bfc3 : 0x7791c6);
    function lens(dx, dz, w, d) {
      const a = x + dx,
        b = mid + dz;
      const foot = [a - w, h - 0.009, b + d],
        tip = [a + w, h - 0.009, b - d];
      const crest = [a + w * 0.25, peak, b - d * 0.25];
      const west = [a - w * 0.36, h - 0.009, b - 0.074],
        east = [a + w * 0.36, h - 0.009, b + 0.074];
      ground.strip(tip, crest, west, foot, ice, blue);
      ground.strip(foot, crest, east, tip, blue, root);
    }
    lens(0, 0, Math.min(0.16 * (r - l), 0.31), 0.065 + 0.063 * right);
    lens(-0.094, -0.076, 0.082, 0.046);
    if (damp) lens(0.105, 0.065, 0.066, 0.029);
  }

  function cascade(l, r, z) {
    const head = at(l + 0.5, z - 1)?.kind !== "fall";
    const foot = at(l + 0.5, z + 1)?.kind !== "fall";
    const n = z - 0.5,
      s = z + 0.5;
    const y = head ? 0.22 : -0.012,
      end = foot ? tide + 0.009 : -0.012;
    const count = Math.ceil((r - l) * 3.7);
    for (let i = 0; i < count; i++) {
      const a = l + ((r - l) * i) / count,
        b = l + ((r - l) * (i + 1)) / count;
      const glint = wave(a, 1);
      const tint = new Color(0x53aec6).lerp(new Color(0xe2fff7), 0.42 + 0.4 * glint);
      falls.strip(
        [a, y, n],
        [b, y, n],
        [a, end, s],
        [b, end, s],
        head ? new Color(0xc8fff4) : tint,
        foot ? new Color(0xc7f4ed) : tint,
      );
      if (head) falls.strip([a, tide, n], [b, tide, n], [a, y, n], [b, y, n], tint);
      if (foot) falls.flat(a, b, s - 0.16 - 0.09 * glint, s, end + 0.018, new Color(0xecfffa));
    }
  }

  function crossing(l, r, z, channel) {
    const n = z - 0.5,
      s = z + 0.5;
    if (channel) water.flat(l, r, n, s, tide, new Color(0x233955));
    const edge = at(l + 0.5, z - 1)?.kind === "deck" ? s : n;
    const face = edge === s ? [l, r] : [r, l];
    const [a, b] = face;
    bridge.strip(
      [a, 0.045, edge],
      [b, 0.045, edge],
      [a, -0.027, edge],
      [b, -0.027, edge],
      new Color(0xb98f70),
      new Color(0x513947),
    );
    for (let x = l; x < r; x += 0.25)
      bridge.flat(
        x + 0.012,
        x + 0.238,
        n,
        s,
        0.052,
        new Color(0xd5ab77).multiplyScalar(0.89 + 0.1 * wave(x, 0)),
      );
    bridge.flat(l, r, edge - 0.037, edge + 0.037, 0.067, new Color(0xffd392));
  }

  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width;) {
      const c = at(x, z),
        { kind, elevation, channel } = c;
      let stop = x + 1;
      while (stop < width && stop - x < 5) {
        const other = at(stop, z);
        if (
          other.kind !== kind ||
          other.elevation !== elevation ||
          other.channel !== channel ||
          (kind === "fall" && [-1, 1].some((d) => at(x, z + d)?.kind !== at(stop, z + d)?.kind))
        )
          break;
        stop++;
      }
      const l = x - 0.5,
        r = stop - 0.5,
        n = z - 0.5,
        s = z + 0.5,
        y = level(c);
      const wet = kind === "pool" || kind === "fall";
      const rock = y > 0.1;
      const hue = wet
        ? 0x337898
        : rock
          ? 0x895e72
          : kind === "scree"
            ? 0xb57972
            : kind === "deck"
              ? 0x553b46
              : elevation >= 4
                ? 0xd49b80
                : 0xc18c7e;
      const tint = new Color(hue).multiplyScalar(0.95 + 0.09 * wave(l, z));
      if (rock && kind !== "drop") crown(l, r, n, s, y, tint);
      else (wet ? water : ground).flat(l, r, n, s, y, tint, tint.clone().multiplyScalar(wet ? 0.76 : 0.94));
      if (kind === "fall") cascade(l, r, z);
      if (kind === "deck") crossing(l, r, z, channel);
      if (kind === "ladder" || kind === "steps") {
        const ladder = kind === "ladder";
        detail.flat(l + 0.12, r - 0.12, n + 0.04, s - 0.04, 0.006, new Color(0x503748));
        for (let i = 0; i < 4; i++)
          detail.flat(
            l + 0.17,
            r - 0.17,
            n + 0.1 + i * 0.21,
            n + 0.19 + i * 0.21,
            0.013,
            new Color(ladder ? 0xffc77e : 0xdba995),
          );
      }
      if (kind === "lip" || kind === "drop")
        detail.flat(l, r, s - 0.09, s, y + 0.009, new Color(kind === "lip" ? 0xf0b998 : 0x653f55));

      for (let j = x; j < stop; j++) {
        const a = j - 0.5,
          b = j + 0.5;
        // Clockwise around the cap. Expose only the difference to the next bench.
        for (const [dx, dz, u, v, p, q] of [
          [0, 1, a, s, b, s],
          [1, 0, b, s, b, n],
          [0, -1, b, n, a, n],
          [-1, 0, a, n, a, s],
        ]) {
          const neighbor = at(j + dx, z + dz);
          const low = level(neighbor);
          if (!neighbor || low >= y || (channel && dz)) continue;
          if (rock && y - low > 0.45 && dz === 1) {
            // Sample both ends in world space so the cut meets across cells.
            const depth = y - low;
            const a = y - depth * (0.24 + 0.11 * fold(u, v)),
              b = y - depth * (0.24 + 0.11 * fold(p, q));
            const c = a - depth * (0.1 + 0.07 * fold(u + 2, v)),
              d = b - depth * (0.1 + 0.07 * fold(p + 2, q));
            detail.strip([u, y, v], [p, y, q], [u, a, v], [p, b, q], tint, new Color(0x9c4f49));
            detail.strip(
              [u, a, v],
              [p, b, q],
              [u, c, v],
              [p, d, q],
              new Color(0xf5ac68),
              new Color(0xbf694e),
            );
            detail.strip(
              [u, c, v],
              [p, d, q],
              [u, low, v],
              [p, low, q],
              new Color(0x573048),
              new Color(low === tide ? 0x345572 : 0x392742),
            );
            continue;
          }
          const seam = y - (y - low) * (0.18 + 0.06 * wave(j, z));
          detail.strip([u, y, v], [p, y, q], [u, seam, v], [p, seam, q], tint, new Color(0xb47b79));
          detail.strip(
            [u, seam, v],
            [p, seam, q],
            [u, low, v],
            [p, low, q],
            new Color(0x795167),
            new Color(low === tide ? 0x38556c : 0x493552),
          );
        }
        if (kind === "pool") {
          const shore = at(j, z - 1)?.kind !== "pool";
          const t = wave(j, z);
          if (shore || t > 0.48) {
            const depth = n + (shore ? 0.14 : 0.55) + 0.09 * t;
            water.flat(
              a + 0.09,
              b - 0.19 + 0.09 * t,
              depth,
              depth + 0.055,
              y + 0.008,
              new Color(shore ? 0x987788 : 0x78c8c6),
            );
            water.flat(a + 0.32, b - 0.08, depth + 0.1, depth + 0.128, y + 0.008, new Color(0x6bbabf));
          }
        }
      }
      x = stop;
    }
  }
  for (const part of [ground, detail, water, falls, bridge]) part.finish();
}
