/**
 * Hoenn joinery for region.mjs. No map dispatch, scene setup or random stream.
 * Each call attaches a named, indexed, opaque vertex-colour mesh to brush.root
 * and returns it for further placement. floor and room return groups. Distances
 * are tiles, +Y is up, the customer faces the object's +Z front. All pieces
 * except room accept (x, z, {y = 0, yaw = 0, scale = 1, ...}). Yaw is
 * in radians. The map-aligned room takes one options object.
 * The pivot is at the foot, centered in plan, except where noted below.
 *
 * In a region spec, import interiorKit from "../interiorKit.mjs"
 * and export const indoor = true. Example inside the default brush function
 * on a 12 × 9 layout:
 *
 *   const k = interiorKit(brush, { enamel: 0x217c85, cloth: 0xeb5943 });
 *   k.room({ north: 1, bays: 4, windows: [0, 3], lamps: [1, 3], exit: 5.5 });
 *   k.crest(5.5, .5);
 *   k.counter(5.5, 3, { width: 5 });
 *   k.treatment(4.5, 2);
 *   k.booth(1, 5, { yaw: Math.PI / 2 });
 *   k.desk(10, 5, { yaw: -Math.PI / 4 });
 *   k.linkBooth(10, 2);
 *   k.plant(0, 7, { citrus: true });
 *   k.plant(11, 7);
 *   k.medallion(5.5, 5.6);
 *   k.cushion(8, 6, { inset: true });
 *
 * For an irregular footprint, assemble just the parts you want:
 *
 *   const k = interiorKit(brush);
 *   k.floor(2.5, 3, { width: 6, depth: 5 });
 *   k.wall(1, .5, { width: 3 });
 *   k.window(1, .5, { orchard: true });
 *   k.arch(4, .5);
 *   k.ceiling(2.5, .5, { width: 6, bays: 2 });
 *   k.lamp(2.5, .5, { mount: "wall" });
 *   k.steps(2.5, 5.5, { down: true, count: 3 });
 *
 * Both examples use integer tile centres and half-integer tile edges. Supply
 * footprints from the actual layout. Only floor shading samples map.solid.
 * Keep actors, approach lanes and warps clear. The desk and treatment unit
 * span two solid tiles, the Link booth one, the banquette one per seat.
 * A loose cushion needs a solid tile. Use inset on walkable seat graphics.
 * The caller owns actors, collisions and interaction state.
 *
 * Palette keys are enamel, lining, cloth, bloom, plaster, tile and roof
 * (sRGB hex). For blue shops, for example, change roof and cloth together.
 * room({left, north, width, depth, bays, windows, lamps, orchard, garden,
 *       exit, exitWidth}) starts at (0, 1) and extends to the map edges by
 * default. exit is the X centre of the southern warp(s). garden defaults on.
 * For independent floor sections pass whole width and depth, optional
 * light (window X offsets from the floor centre) and base:false to omit
 * the plinth. Wall fixtures use the plaster face as their Z origin.
 *
 * desk(x, z, {terminal:true}) and window(x, z, {orchard:true}) select variants
 * via the third argument. booth takes seats and color, counter
 * takes width, color and service:false for a bare worktop. plant takes pot
 * and citrus. A lamp stands on its base unless mount is "wall". Steps take
 * count, width, rise, run, down and rails. Each call builds static geometry.
 */
import * as T from "three";

const { PI, abs, sin, cos, hypot, min, max, exp } = Math;
const half = PI / 2,
  tau = PI * 2,
  sides = [-1, 1];
const ink = 0x222b43,
  plum = 0x542c38,
  chestnut = 0x88432c,
  cedar = 0xb76535;
const maple = 0xe89a4e,
  gold = 0xffba43,
  glint = 0xffe596,
  ivory = 0xfff7d9;
const auburn = 0x982940,
  poppy = 0xec3a32,
  shell = 0xff8754,
  steel = 0x7b99ac;
const deep = 0x153c4c,
  lagoon = 0x246879,
  foam = 0x86fce1,
  ice = 0xcdfff9;
const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
const sq = (x) => x * x;

export function interiorKit(
  { root, map = {} },
  {
    enamel = 0x158384,
    lining = 0x74d5bd,
    cloth = 0xe75238,
    bloom = 0xff6d43,
    plaster = 0xffe9ba,
    tile = 0xffe2ae,
    roof = 0xc54136,
  } = {},
) {
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.73 });
  const box = new T.BoxGeometry();
  const v = new T.Vector3(),
    tint = new T.Color();
  let positions, colors, normals, indices;

  // Local arrays are copied into a single mesh per furnishing or architectural
  // section. The archive groups by the transformed bounding-box centre.
  function place(parent, object, name, x, z, { y = 0, yaw = 0, scale = 1 }) {
    if (![x, y, z, yaw, scale].every(Number.isFinite) || scale <= 0)
      throw RangeError("Expected finite tile coordinates, radians and a positive scale");
    object.name = name;
    object.position.set(x, y, z);
    object.rotation.y = yaw;
    object.scale.setScalar(scale);
    parent.add(object);
    return object;
  }
  function piece(name, x, z, options, draw, parent = root) {
    positions = [];
    colors = [];
    normals = [];
    indices = [];
    draw();
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    // Freeform surfaces share smooth normals. Preserve the explicit tangents
    // along turned lips, trim and the horizontal edges of curved tabletops.
    g.computeVertexNormals();
    const a = g.attributes.normal;
    for (let j = 0; j < normals.length; j += 3) {
      if (normals[j] || normals[j + 1] || normals[j + 2])
        a.setXYZ(j / 3, normals[j], normals[j + 1], normals[j + 2]);
      const k = 0.906 + 0.094 * a.getY(j / 3) + 0.032 * a.getZ(j / 3);
      colors[j] *= k;
      colors[j + 1] *= k;
      colors[j + 2] *= 0.25 + 0.75 * k;
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    positions = colors = normals = indices = null;
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return place(parent, mesh, name, x, z, options);
  }
  function point(x, y, z, c, light = 1, nx = 0, ny = 0, nz = 0) {
    const i = positions.length / 3;
    positions.push(x, y, z);
    v.set(nx, ny, nz).normalize();
    normals.push(v.x, v.y, v.z);
    tint.set(c).multiplyScalar(light);
    colors.push(tint.r, tint.g, tint.b);
    return i;
  }
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  function pose(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, scale = 1) {
    const first = positions.length;
    draw();
    const q = new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    for (let i = first; i < positions.length; i += 3) {
      v.fromArray(positions, i).multiplyScalar(scale).applyQuaternion(q);
      positions[i] = v.x + x;
      positions[i + 1] = v.y + y;
      positions[i + 2] = v.z + z;
      v.fromArray(normals, i).applyQuaternion(q).toArray(normals, i);
    }
  }
  function sheet(cols, rows, sample) {
    let last;
    for (let j = 0; j <= rows; j++) {
      const row = [];
      for (let i = 0; i <= cols; i++) {
        row.push(point(...sample(i / cols, j / rows, i, j)));
        if (i && j) quad(last[i - 1], last[i], row[i], row[i - 1]);
      }
      last = row;
    }
  }
  function seam(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      quad(a[i], a[j], b[j], b[i]);
    }
  }
  function fan(ring, center, top) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        b = ring[(i + 1) % ring.length];
      if (top) indices.push(center, a, b);
      else indices.push(center, b, a);
    }
  }
  function bar(c, x, y, z, w, h, d) {
    const base = positions.length / 3,
      { position: p, normal: n } = box.attributes;
    for (let i = 0; i < p.count; i++) {
      point(
        x + w * p.getX(i),
        y + h * p.getY(i),
        z + d * p.getZ(i),
        c,
        0.93 + 0.14 * p.getY(i),
        n.getX(i),
        n.getY(i),
        n.getZ(i),
      );
    }
    for (const i of box.index.array) indices.push(base + i);
  }
  // Each moulding has an undercut, a shaded heel and a light-catching rim.
  function slab(c, x, y, z, w, h, d, radius = 0.065, bevel = 0.028) {
    const r = min(radius, 0.47 * w, 0.47 * d),
      b = min(bevel, h * 0.42, r * 0.73);
    const count = r > 0.26 ? 5 : r > 0.08 ? 3 : 2;
    function edge(height, inset, ny, k) {
      const row = [];
      for (let j = 0; j < 4; j++) {
        const dx = (j < 2 ? 1 : -1) * (w / 2 - r);
        const dz = (j === 0 || j === 3 ? 1 : -1) * (d / 2 - r);
        for (let i = 0; i <= count; i++) {
          const a = half * (j + i / count),
            u = sin(a),
            t = cos(a);
          row.push(
            point(
              x + dx + (r - inset) * u,
              y + height,
              z + dz + (r - inset) * t,
              c,
              k,
              ny ? 0 : u,
              ny,
              ny ? 0 : t,
            ),
          );
        }
      }
      return row;
    }
    const foot = edge(-h / 2, b, -1, 0.62),
      base = edge(-h / 2 + b, 0, 0, 0.78);
    const lip = edge(h / 2 - b, 0, 0, 1.04),
      top = edge(h / 2, b, 1, 1.11);
    seam(foot, base);
    seam(base, lip);
    seam(lip, top);
    fan(foot, point(x, y - h / 2, z, c, 0.62, 0, -1, 0), false);
    fan(top, point(x, y + h / 2, z, c, 1, 0, 1, 0), true);
  }
  const panel = (c, x, y, z, w, h, d, r) => pose(x, y, z, () => slab(c, 0, 0, 0, w, d, h, r), 0, half);
  // Profiles are [height, radius, light, optional glaze] from the foot up.
  function turn(c, x, y, z, profile, n = 16) {
    let last;
    for (const [i, [h, r, k = 1, dye = c]] of profile.entries()) {
      const [a, b] = profile[max(i - 1, 0)],
        [u, t] = profile[min(i + 1, profile.length - 1)];
      const row = [],
        cap = [];
      for (let j = 0; j < n; j++) {
        const dx = sin((j * tau) / n),
          dz = cos((j * tau) / n);
        row.push(point(x + dx * r, y + h, z + dz * r, dye, k, dx * (u - a), b - t, dz * (u - a)));
        if (!i || i === profile.length - 1)
          cap.push(point(x + dx * r, y + h, z + dz * r, dye, k, 0, i ? 1 : -1, 0));
      }
      if (last) seam(last, row);
      if (cap.length) fan(cap, point(x, y + h, z, dye, k, 0, i ? 1 : -1, 0), !!i);
      last = row;
    }
  }
  const drum = (c, x, y, z, r, h, n) =>
    turn(
      c,
      x,
      y,
      z,
      [
        [-h / 2, r, 0.76],
        [h / 2, r, 1.09],
      ],
      n,
    );
  const dial = (c, x, y, z, r, d, n) => pose(x, y, z, () => drum(c, 0, 0, 0, r, d, n), 0, half);
  function oval(c, x, y, z, w, h, d, n = 10) {
    let last;
    const rows = Math.ceil(n / 2);
    for (let j = 1; j < rows; j++) {
      const a = (j * PI) / rows - half,
        dy = sin(a),
        row = [];
      for (let i = 0; i < n; i++) {
        const u = sin((i * tau) / n) * cos(a),
          t = cos((i * tau) / n) * cos(a);
        row.push(point(x + w * u, y + h * dy, z + d * t, c, 0.94 + 0.28 * dy, u / w, dy / h, t / d));
      }
      if (last) seam(last, row);
      else fan(row, point(x, y - h, z, c, 0.62, 0, -1, 0), false);
      last = row;
    }
    fan(last, point(x, y + h, z, c, 1.16, 0, 1, 0), true);
  }
  function pipe(c, r, path, steps = 10, slices = 7) {
    const curve = new T.CatmullRomCurve3(path.map((a) => new T.Vector3(...a)));
    const tube = new T.TubeGeometry(curve, steps, r, slices);
    const first = positions.length / 3,
      { position: p, normal: n } = tube.attributes;
    for (let i = 0; i < p.count; i++)
      point(p.getX(i), p.getY(i), p.getZ(i), c, 0.93 + 0.13 * n.getY(i), n.getX(i), n.getY(i), n.getZ(i));
    for (const i of tube.index.array) indices.push(first + i);
    tube.dispose();
  }
  // An extruded elliptical arch, including the reveal on the inside.
  function bow(c, x, y, z, w, h, band, depth, start = 0, span = PI) {
    const b = min(0.018, band * 0.3, depth * 0.36);
    const rows = [
      [0, -depth, 0.66],
      [0, -b, 0.91],
      [b, 0, 1.19],
      [band - b, 0, 1],
      [band, -b, 0.8],
      [band, -depth, 0.56],
      [0, -depth, 0.66],
    ];
    sheet(max(4, Math.ceil(span * 10)), rows.length - 1, (u, v, i, j) => {
      const [inset, dz, k] = rows[j],
        a = start + u * span;
      return [x + cos(a) * (w - inset), y + sin(a) * (h - inset), z + dz, c, k];
    });
  }
  // Small graphic details are solid inlays with independent normals.
  function line(c, x, y, z, u, t, width, depth = 0.026) {
    pose(
      x + u * 0.5,
      y + t * 0.5,
      z,
      () => bar(c, 0, 0, 0, hypot(u, t) + width * 0.32, width, depth),
      0,
      0,
      Math.atan2(t, u),
    );
  }
  function lozenge(c, x, y, z, w, h) {
    const a = point(x, y + h, z, c, 1.26, 0, 0, 1),
      b = point(x - w, y, z, c, 0.86, 0, 0, 1);
    const d = point(x, y - h, z, c, 0.63, 0, 0, 1),
      e = point(x + w, y, z, c, 1.08, 0, 0, 1);
    quad(a, b, d, e);
  }
  function badge(x, y, z, s) {
    pose(
      x,
      y,
      z,
      () => {
        dial(plum, 0, 0, 0, 1, 0.18, 36);
        dial(gold, 0, 0, 0.093, 0.937, 0.11, 36);
        dial(ink, 0, 0, 0.157, 0.829, 0.096, 36);
        for (const side of sides) {
          const center = point(0, side * 0.068, 0.214, side > 0 ? poppy : ivory, 1, 0, 0, 1);
          const row = [];
          for (let i = 0; i <= 20; i++) {
            const a = (PI * i) / 20;
            row.push(
              point(
                0.747 * cos(a),
                side * (0.068 + 0.673 * sin(a)),
                0.214,
                side > 0 ? poppy : ivory,
                0.84 + 0.24 * sin(a),
                0,
                0,
                1,
              ),
            );
            if (i) indices.push(center, row[side > 0 ? i - 1 : i], row[side > 0 ? i : i - 1]);
          }
        }
        bow(shell, 0, 0.068, 0.226, 0.617, 0.562, 0.065, 0.026, 0.56, 1.74);
        dial(ink, 0, 0, 0.237, 0.316, 0.094, 24);
        dial(ivory, 0, 0, 0.301, 0.207, 0.088, 24);
        lozenge(0xffffff, -0.058, 0.053, 0.36, 0.054, 0.067);
      },
      0,
      0,
      0,
      s,
    );
  }

  // A tile's clipped corners leave a square of contrasting slip at the
  // intersection of four joints. Roll-off and reflected light are sampled in
  // room coordinates, so a shaft of sun continues across the grout lines.
  function floor(x, z, o = {}) {
    const { width = map.width, depth = map.height, light = [], base = true } = o;
    if (![width, depth].every((n) => Number.isInteger(n) && n > 0))
      throw RangeError("Expected whole tile counts for width and depth");
    if (base && max(width, depth) > 76) throw RangeError("Use separate floor sections for wide plinths");
    const group = place(root, new T.Group(), "Glazed floor", x, z, o);
    const W = width / 2,
      D = depth / 2;
    if (base)
      piece(
        "Cutaway • lacquer, brass and end grain",
        0,
        0,
        {},
        () => {
          for (const [c, y, h, extra, r] of [
            [ink, -0.649, 0.266, 0.57, 0.28],
            [plum, -0.464, 0.184, 0.76, 0.32],
            [cedar, -0.332, 0.135, 0.8, 0.34],
            [gold, -0.257, 0.055, 0.825, 0.34],
            [chestnut, -0.186, 0.099, 0.8, 0.33],
            [enamel, -0.114, 0.069, 0.75, 0.32],
            [maple, -0.065, 0.059, 0.665, 0.29],
            [plum, -0.043, 0.041, 0.115, 0.085],
          ])
            slab(c, 0, y, 0, width + extra, h, depth + extra, r, 0.021);
        },
        group,
      );
    const yaw = o.yaw ?? 0,
      scale = o.scale ?? 1;
    function value(u, t) {
      let d = min(W - abs(u), D - abs(t));
      if (map.solid) {
        const a = x + scale * (u * cos(yaw) + t * sin(yaw)),
          b = z + scale * (t * cos(yaw) - u * sin(yaw));
        for (let i = Math.round(a) - 1; i <= Math.round(a) + 1; i++)
          for (let j = Math.round(b) - 1; j <= Math.round(b) + 1; j++)
            if (i >= 0 && j >= 0 && i < map.width && j < map.height && map.solid(i, j))
              d = min(d, hypot(max(0, abs(a - i) - 0.34), max(0, abs(b - j) - 0.34)));
      }
      let k = 0.9 - 0.54 * exp(-3.85 * max(0, d)) + 0.038 * cos(1.53 * u - 0.91 * t);
      for (const dx of light) {
        const ray = u - dx + (t + D) * 0.53;
        k += (0.34 * exp(-3 * sq(ray + 0.51)) + 0.26 * exp(-5 * sq(ray - 0.59))) * exp(-0.12 * (t + D));
      }
      return k;
    }
    const corners = [
      [0.417, 0.5],
      [0.5, 0.417],
      [0.5, -0.417],
      [0.417, -0.5],
      [-0.417, -0.5],
      [-0.5, -0.417],
      [-0.5, 0.417],
      [-0.417, 0.5],
    ];
    function biscuit(i, j) {
      const u = i - W + 0.5,
        t = j - D + 0.5;
      const wash = sin(5.28 * i + 12.7 * j) * cos(i * 2.58 - 3.9 * j);
      const c = mix(tile, (i + j) % 2 ? ivory : 0xe0b577, 0.18 + 0.09 * wash);
      let prev;
      for (const [radius, y, k] of [
        [1, -0.015, 0.57],
        [0.961, -0.002, 1.07],
        [0.78, 0, 1],
        [0.44, 0, 0.99],
      ]) {
        const ring = corners.map(([a, b]) => {
          const px = u + a * radius,
            pz = t + b * radius;
          const shine = 0.096 * exp(-sq((a + 0.54 * b + 0.28) * 6));
          return point(px, y, pz, c, value(px, pz) * (k + shine + 0.052 * wash), 0, 1, 0);
        });
        if (prev) seam(prev, ring);
        prev = ring;
      }
      fan(prev, point(u, 0, t, c, value(u, t), 0, 1, 0), true);
      if (i && j)
        pose(
          u - 0.5,
          -0.012,
          t - 0.5,
          () => {
            lozenge((i + j) % 2 ? enamel : cedar, 0, 0, 0, 0.08, 0.08);
            lozenge((i + j) % 2 ? lining : glint, 0, 0, 0.003, 0.047, 0.047);
          },
          0,
          -half,
        );
    }
    for (let j = 0; j < depth; j += 5)
      for (let i = 0; i < width; i += 5) {
        const w = min(width - i, 5),
          d = min(depth - j, 5);
        piece(
          "Ceramic • cut corners and slip",
          0,
          0,
          {},
          () => {
            bar(0xad7651, i - W + w / 2, -0.036, j - D + d / 2, w, 0.04, d);
            for (let a = i; a < i + w; a++) for (let b = j; b < j + d; b++) biscuit(a, b);
          },
          group,
        );
      }
    return group;
  }

  // A compass rose of book-matched ceramic shards. Each coloured leaf has a
  // folded centre and a fork at the root. Clearance above the tile is < .02.
  function medallion(x, z, o = {}) {
    return piece("Compass • sea glass, pearl and gilt", x, z, o, () => {
      pose(
        0,
        0.003,
        0,
        () => {
          const ring = (c, r, w, h) => bow(c, 0, 0, h, r, r, w, 0.004, 0, tau);
          dial(chestnut, 0, 0, -0.01, 1.47, 0.02, 80);
          ring(gold, 1.438, 0.067, 0.003);
          ring(enamel, 1.37, 0.221, 0.003);
          ring(glint, 1.148, 0.044, 0.003);
          dial(ivory, 0, 0, 0.002, 1.101, 0.004, 72);
          for (let i = 0; i < 32; i++)
            pose(
              0,
              0,
              0,
              () => {
                lozenge(i % 4 ? lining : glint, 0, 1.255, 0.006, i % 4 ? 0.042 : 0.11, i % 4 ? 0.061 : 0.092);
                if (i % 4) return;
                const len = i % 8 ? 0.805 : 1.055;
                const c = i % 8 ? maple : enamel;
                const a = point(0, 0.368, 0.007, c, 0.77),
                  b = point(0.222, 0.472, 0.007, c, 0.71);
                const d = point(0, len, 0.007, c, 1.15),
                  e = point(-0.222, 0.472, 0.007, c, 1.08);
                const m = point(0, 0.554, 0.009, c, 1.36);
                indices.push(a, b, m, b, d, m, d, e, m, e, a, m);
                lozenge(i % 8 ? ivory : lining, 0, 0.55, 0.011, 0.055, 0.164);
              },
              0,
              0,
              (i * tau) / 32,
            );
          // Flush enamel centre. Keep every layer separated by at least one
          // position unit (1/768 tile) after the field archive quantises it.
          dial(ink, 0, 0, 0.003, 0.358, 0.009, 40);
          for (const s of sides) {
            const c = s > 0 ? poppy : ivory;
            const center = point(0, s * 0.028, 0.009, c);
            let prev;
            for (let j = 0; j <= 20; j++) {
              const a = (j * PI) / 20;
              const p = point(0.308 * cos(a), s * (0.028 + 0.28 * sin(a)), 0.009, c, 0.82 + 0.27 * sin(a));
              if (j) indices.push(center, s > 0 ? prev : p, s > 0 ? p : prev);
              prev = p;
            }
          }
          dial(ink, 0, 0, 0.008, 0.141, 0.007, 24);
          dial(ivory, 0, 0, 0.011, 0.091, 0.006, 20);
        },
        0,
        -half,
      );
    });
  }

  // Wall, window and ceiling share a datum: z is the finished plaster face,
  // y is the floor. Align one wall per bay, then run the cornice across them.
  function wall(x, z, o = {}) {
    const { width: w = 3 } = o;
    if (!(w >= 0.64 && w <= 76)) throw RangeError("Wall width must be .64 to 76 tiles");
    return piece("Limewash • cedar frame and raised panels", x, z, o, () => {
      bar(plum, 0, 1.62, -0.145, w, 3.24, 0.251);
      sheet(Math.ceil(w * 5), 12, (u, t) => {
        const dx = (u - 0.5) * w,
          h = 0.74 + 2.53 * t;
        const mottle = 0.052 * sin(17 * dx + 5 * h) * cos(8 * h - 6 * dx) + 0.041 * sin(dx * 4 - h * 2);
        const shade = 0.98 - 0.28 * exp(-w * min(u, 1 - u) * 4) - 0.24 * exp(-min(t, 1 - t) * 14);
        return [dx, h, 0, plaster, shade + mottle];
      });
      bar(chestnut, 0, 0.417, 0.009, w, 0.84, 0.058);
      const n = max(1, Math.round(w / 0.55)),
        pitch = (w - 0.18) / n;
      for (let i = 0; i < n; i++) {
        const u = pitch * (i + 0.5 - n / 2);
        panel(i % 2 ? cedar : 0xc97240, u, 0.432, 0.046, pitch - 0.018, 0.627, 0.045, 0.032);
        panel(chestnut, u, 0.44, 0.069, pitch - 0.096, 0.517, 0.032);
        panel(cedar, u, 0.432, 0.083, pitch - 0.137, 0.468, 0.044);
        for (const s of sides) bar(maple, u + s * (pitch / 2 - 0.048), 0.43, 0.072, 0.013, 0.466, 0.014);
      }
      for (const [c, y, h, d] of [
        [plum, 0.062, 0.136, 0.282],
        [maple, 0.142, 0.049, 0.294],
        [chestnut, 0.772, 0.13, 0.261],
        [maple, 0.855, 0.062, 0.336],
        [glint, 0.89, 0.029, 0.272],
      ])
        bar(c, 0, y, 0.011, w, h, d);
      for (const s of sides) {
        const u = s * (w / 2 - 0.072);
        bar(chestnut, u, 1.65, 0.047, 0.144, 3.3, 0.218);
        bar(cedar, u, 1.636, 0.147, 0.131, 3.136, 0.044);
        bar(maple, u - s * 0.046, 1.72, 0.17, 0.019, 2.91, 0.014);
        for (let j = 0; j < 3; j++) {
          const h = 1.099 + 0.662 * j;
          sheet(1, 8, (a, t) => [
            u + 0.022 * sin(t * 7 + j) + a * 0.011,
            h + t * 0.49,
            0.172,
            chestnut,
            0.89 + t * 0.24,
          ]);
        }
        for (const h of [0.215, 0.811, 2.903]) dial(gold, u, h, 0.184, 0.027, 0.031, 8);
      }
    });
  }

  function ceiling(x, z, o = {}) {
    const { width: w = 3, bays = 1 } = o;
    if (!Number.isInteger(bays) || bays < 1 || !(w / bays >= 0.64 && w <= 76))
      throw RangeError("Allow .64 tiles per ceiling bay and up to 76 tiles per section");
    return piece("Cut ceiling • exposed rafter tails and copper ridge", x, z, o, () => {
      for (const [c, y, h, d] of [
        [plum, 3.057, 0.189, 0.354],
        [cedar, 3.176, 0.151, 0.52],
        [maple, 3.264, 0.052, 0.591],
        [deep, 3.331, 0.096, 0.659],
        [enamel, 3.411, 0.119, 0.738],
        [gold, 3.474, 0.033, 0.774],
        [roof, 3.541, 0.122, 0.839],
      ])
        slab(c, 0, y, -0.061, w + 0.216, h, d, 0.07);
      const n = Math.ceil(w / 0.31);
      for (let j = 0; j < n; j++) {
        const u = ((j + 0.5 - n / 2) * w) / n;
        slab(j % 3 ? roof : mix(roof, maple, 0.14), u, 3.606, -0.066, w / n - 0.013, 0.079, 0.748, 0.056);
        bar(chestnut, u, 3.132, 0.211, 0.116, 0.162, 0.083);
      }
      for (let j = 0; j <= bays; j++) {
        const u = w * (j / bays - 0.5);
        slab(chestnut, u, 3.25, 0.115, 0.281, 0.267, 0.907, 0.087);
        slab(cedar, u, 3.397, 0.128, 0.294, 0.107, 0.936, 0.079);
        panel(maple, u, 3.257, 0.575, 0.231, 0.21, 0.052, 0.046);
        dial(plum, u, 3.257, 0.611, 0.055, 0.023, 10);
        dial(gold, u, 3.257, 0.629, 0.034, 0.025, 10);
        for (const s of sides)
          if (j + s >= 0 && j + s <= bays) {
            const span = min(0.614, (w / bays) * 0.35);
            bow(cedar, u + s * span, 2.557, 0.211, span, 0.557, 0.107, 0.128, s > 0 ? half : 0, half);
            bow(maple, u + s * span, 2.557, 0.229, span - 0.036, 0.521, 0.031, 0.053, s > 0 ? half : 0, half);
          }
      }
    });
  }

  // The panorama and reflections are opaque. Clip both streaks against the
  // elliptical fanlight so they cannot leak across the casing at grazing angles.
  function window(x, z, o = {}) {
    const { width = 2.14, orchard = false } = o;
    if (!(width >= 1 && width <= 6)) throw RangeError("Window width must be 1 to 6 tiles");
    return piece(orchard ? "Orchard • morning glass" : "Harbour • evening glass", x, z, o, () => {
      const r = width / 2,
        sill = 1.038,
        spring = 2.176,
        rise = 0.659;
      const crown = (u) => spring + rise * Math.sqrt(max(0, 1 - sq(u / r)));
      sheet(40, 8, (u, t) => {
        const a = r * (2 * u - 1),
          y = sill + (crown(a) - sill) * t;
        const c = mix(orchard ? 0xfff2b5 : 0xffdb98, orchard ? 0x50bcde : 0x4398cd, (y - sill) / 1.81);
        return [a, y, 0.054, c, 1.11];
      });
      oval(0xffffcb, r * 0.534, 2.242, 0.064, 0.182, 0.182, 0.009, 24);
      for (const [a, h, b] of [
        [-0.54, 2.221, 0.204],
        [-0.76, 2.126, 0.124],
        [0.33, 2.063, 0.164],
      ]) {
        oval(ivory, a * r, h, 0.078, b, 0.043, 0.009);
        oval(ivory, a * r + 0.041, h + 0.032, 0.079, b * 0.47, 0.066, 0.011);
      }
      for (let j = 0; j < 3; j++) {
        sheet(36, 1, (u, t) => {
          const hill =
            1.879 -
            0.124 * j +
            0.134 * sin((3.21 + j * 0.76) * PI * u + j * 1.88) +
            0.07 * cos(13 * u + 1.9 * j);
          const c = (orchard ? [0x529d99, 0x419454, 0x9ec845] : [0x458ca9, 0x267888, 0x45bec2])[j];
          return [r * (2 * u - 1), sill + (hill - sill) * t, 0.088 + j * 0.014, c, 0.64 + t * 0.55];
        });
      }
      if (orchard) {
        for (let i = 0; i < 6; i++) {
          const u = r * (i - 2.5) * 0.323,
            h = 1.397 + 0.113 * cos(3.8 * i);
          bar(chestnut, u, 1.202, 0.126, 0.062, 0.339, 0.013);
          oval(i % 2 ? 0x408142 : 0x799e22, u, h, 0.136, 0.154, 0.206, 0.016);
          for (let j = 0; j < 3; j++)
            oval(
              j ? bloom : gold,
              u + 0.077 * (j - 1),
              h + 0.079 * sin(j * 4 + i),
              0.155,
              0.033,
              0.037,
              0.012,
              8,
            );
        }
      } else {
        sheet(12, 2, (u, t) => [(2 * u - 1) * r, sill + 0.484 * t, 0.129, mix(lagoon, 0x72edda, t), 1]);
        for (let i = 0; i < 16; i++)
          bar(
            i % 3 ? ice : glint,
            r * 0.79 * sin(i * 2.24),
            1.086 + 0.026 * i,
            0.144,
            0.063 + 0.093 * sq(sin(i)),
            0.017,
            0.009,
          );
        const a = -0.377 * r;
        sheet(1, 1, (u, t) => [a + (u - 0.5) * (0.339 + 0.121 * t), 1.366 + 0.083 * t, 0.159, plum, 1]);
        bar(cedar, a, 1.646, 0.16, 0.024, 0.536, 0.018);
        for (const s of sides)
          sheet(1, 1, (u, t) => [
            a + s * (0.117 - 0.092 * t) + (u - 0.5) * (0.196 - 0.187 * t),
            1.471 + t * (s > 0 ? 0.347 : 0.442),
            0.172,
            s > 0 ? ivory : shell,
            0.85 + 0.35 * t,
          ]);
      }
      for (const [offset, w, c] of [
        [-0.871, 0.071, ice],
        [-0.756, 0.024, ivory],
        [0.198, 0.129, ice],
        [0.406, 0.038, ice],
      ]) {
        // Scan in X to trim the sloping lower/upper bounds of the reflection.
        const l = r * offset,
          right = min(r, l + w + 0.414);
        sheet(20, 1, (t, v) => {
          const dx = l + (right - l) * t;
          const a = min(crown(dx) - 0.015, max(sill, sill + (dx - l - w) * 4.11));
          const b = min(crown(dx), sill + 0.022 + (dx - l) * 4.11);
          return [dx, a + (b - a) * v, 0.19, mix(0x5eced8, c, 0.22 + 0.76 * t), 0.91 + 0.16 * v];
        });
      }
      // Cope the trim into a continuous arch. Three muntins radiate out
      // from a bronze shell at the meeting rail.
      for (const [c, extra, w, dz] of [
        [plum, 0.16, 0.196, 0.185],
        [cedar, 0.126, 0.136, 0.211],
        [maple, 0.074, 0.067, 0.235],
        [glint, 0.015, 0.037, 0.243],
      ]) {
        bow(c, 0, spring, dz, r + extra, rise + extra, w, 0.125);
        for (const s of sides)
          bar(c, s * (r + extra - w * 0.5), (spring + sill) / 2, dz - 0.063, w, spring - sill, 0.126);
      }
      for (const s of sides) {
        bar(ivory, s * r * 0.301, (spring + sill) / 2, 0.221, 0.057, spring - sill, 0.066);
        line(maple, 0, spring, 0.214, s * r * 0.723, 0.445, 0.05, 0.041);
        slab(chestnut, s * r * 0.737, 0.97, 0.12, 0.133, 0.278, 0.293);
        slab(gold, s * r * 0.737, 0.889, 0.121, 0.161, 0.057, 0.266);
      }
      bar(maple, 0, spring + rise * 0.5, 0.22, 0.051, rise, 0.051);
      bar(ivory, 0, spring, 0.234, width + 0.034, 0.069, 0.066);
      dial(chestnut, 0, spring, 0.268, 0.132, 0.043);
      dial(gold, 0, spring, 0.301, 0.094, 0.053);
      slab(cedar, 0, sill - 0.04, 0.144, width + 0.51, 0.132, 0.474, 0.065);
      slab(maple, 0, sill + 0.028, 0.142, width + 0.567, 0.061, 0.505, 0.073);
      slab(glint, 0, sill + 0.052, 0.159, width + 0.421, 0.027, 0.382);
    });
  }

  // Clear centre is width - .52, spring line 1.93. There is no door plane.
  function arch(x, z, o = {}) {
    const { width = 2.64 } = o,
      r = width / 2,
      y = 1.93;
    if (!(width >= 1 && width <= 12)) throw RangeError("Arch width must be 1 to 12 tiles");
    return piece("Open arch • fan keystone and fluted jambs", x, z, o, () => {
      for (const s of sides) {
        const u = s * (r - 0.13);
        slab(chestnut, u, 0.989, 0, 0.26, 1.978, 0.345, 0.069);
        for (const [c, h, w, d] of [
          [plum, 0.085, 0.397, 0.176],
          [maple, 0.212, 0.366, 0.092],
          [cedar, 0.318, 0.303, 0.123],
          [gold, 1.741, 0.326, 0.086],
          [enamel, 1.84, 0.384, 0.127],
          [maple, 1.927, 0.371, 0.067],
        ])
          slab(c, u, h, 0, w, d, w + 0.087, 0.046);
        for (const t of [-1, 0, 1]) bar(t ? maple : gold, u + 0.074 * t, 1.044, 0.17, 0.033, 1.312, 0.053);
      }
      bow(chestnut, 0, y, 0.171, r, 1.081, 0.26, 0.342);
      bow(cedar, 0, y, 0.202, r - 0.025, 1.056, 0.211, 0.054);
      bow(gold, 0, y, 0.237, r - 0.068, 1.013, 0.047, 0.062);
      bow(enamel, 0, y, 0.242, r - 0.123, 0.958, 0.086, 0.054);
      for (let j = 1; j <= 11; j++) {
        const a = (j * PI) / 12;
        dial(
          j % 3 ? glint : gold,
          (r - 0.16) * cos(a),
          y + 0.924 * sin(a),
          0.252,
          j % 3 ? 0.026 : 0.049,
          0.044,
          10,
        );
      }
      panel(chestnut, 0, y + 0.95, 0.212, 0.36, 0.367, 0.132, 0.126);
      panel(enamel, 0, y + 0.95, 0.286, 0.291, 0.294, 0.078, 0.097);
      lozenge(gold, 0, y + 0.95, 0.33, 0.109, 0.123);
      lozenge(ice, 0, y + 0.95, 0.336, 0.047, 0.064);
    });
  }

  // A separate wall-mounted sign. The gull wings are swept as paired ribbons
  // of gilt and pearl, with the backs set into a scalloped lacquer canopy.
  function crest(x, z, o = {}) {
    return piece("Restoration crest • pearl wings and sunrise fan", x, z, o, () => {
      panel(plum, 0, 2.39, 0.223, 4.604, 1.057, 0.29, 0.377);
      panel(roof, 0, 2.432, 0.381, 4.472, 1.027, 0.183, 0.348);
      panel(auburn, 0, 2.426, 0.465, 4.221, 0.826, 0.13, 0.31);
      panel(deep, 0, 2.451, 0.516, 4.049, 0.686, 0.119, 0.31);
      for (const [c, y, w, d, h] of [
        [plum, 2.956, 4.596, 0.539, 0.146],
        [gold, 3.039, 4.727, 0.583, 0.066],
        [roof, 3.133, 4.798, 0.628, 0.145],
      ]) {
        slab(c, 0, y, 0.293, w, h, d, 0.288);
      }
      for (let i = -9; i <= 9; i++) {
        const u = 0.228 * i;
        slab(i % 2 ? roof : mix(roof, maple, 0.165), u, 3.225, 0.334, 0.218, 0.074, 0.503, 0.081);
      }
      for (const s of sides) {
        const u = s * 2.161;
        turn(maple, u, 1.929, 0.461, [
          [0, 0.061, 0.63],
          [0.106, 0.141, 0.83],
          [0.199, 0.088, 1.11],
          [0.72, 0.077, 0.97],
          [0.811, 0.147, 1.01],
          [0.964, 0.111, 0.68],
        ]);
        drum(gold, u, 2.059, 0.461, 0.149, 0.073);
        oval(gold, u, 1.912, 0.461, 0.069, 0.111, 0.069);
        for (let j = 0; j < 3; j++) {
          for (const [c, dz, span] of [
            [gold, 0.594, 0.149],
            [ivory, 0.615, 0.093],
          ])
            sheet(14, 2, (t, v) => {
              const f = s > 0 ? t : 1 - t;
              const dx = 0.521 + (1.273 - 0.209 * j) * f;
              const h = 2.482 - 0.143 * j + 0.181 * f + 0.061 * sin(f * PI * 1.76);
              return [
                s * dx,
                h + (v - 0.5) * span * (1.037 - 0.963 * f ** 3),
                dz + 0.043 * sin(f * PI) + 0.011 * sin(v * PI),
                c,
                0.71 + 0.313 * v + 0.154 * f,
              ];
            });
        }
        lozenge(lining, s * 1.713, 2.361, 0.617, 0.071, 0.092);
        lozenge(ice, s * 1.713, 2.361, 0.624, 0.028, 0.053);
      }
      dial(auburn, 0, 2.635, 0.594, 0.592, 0.282, 48);
      pose(
        0,
        2.635,
        0.835,
        () => {
          dial(plum, 0, 0, -0.136, 0.818, 0.224, 52);
          dial(ivory, 0, 0, -0.047, 0.778, 0.168, 52);
          for (let j = 0; j < 24; j++) {
            const a = (j * tau) / 24;
            dial(j % 3 ? maple : roof, 0.717 * sin(a), 0.717 * cos(a), 0.047, 0.026, 0.026, 8);
          }
          badge(0, 0, 0.084, 0.678);
        },
        0,
        -0.195,
      );
    });
  }

  // Lamellae curl over the shoulder and twist toward the tips. The ridged
  // underside is darker, with its own winding for south-facing leaves.
  function leaf(x, y, z, a, length, lift, width, arch, c) {
    pose(
      x,
      y,
      z,
      () => {
        for (const s of sides)
          sheet(4, 6, (u, t, i) => {
            const side = s * (2 * u - 1),
              w = width * (0.084 + 0.916 * sin(PI * t) ** 0.82);
            const dx = side * w,
              twist = sin(2 * a + 3 * t) * 0.52;
            const h = lift * t + arch * 4 * t * (1 - t) + dx * twist + w * 0.248 * (1 - abs(side));
            const light = (0.47 + 0.73 * t + (i === 2 ? 0.38 : 0) - 0.13 * side) * (s > 0 ? 1 : 0.61);
            return [dx + 0.066 * length * sin(PI * t), h + s * 0.003, -length * t, c, light];
          });
      },
      a,
    );
  }
  function blossom(x, y, z, r, c) {
    pose(
      x,
      y,
      z,
      () => {
        for (let j = 0; j < 5; j++)
          pose(
            0,
            0,
            0,
            () => {
              oval(c, 0, 0.013, -0.505, 0.327, 0.217, 0.491, 8);
            },
            (j * tau) / 5,
            0.24,
          );
        oval(gold, 0, 0.197, 0, 0.323, 0.244, 0.323, 8);
        oval(glint, -0.05, 0.389, 0, 0.154, 0.093, 0.152, 8);
      },
      x,
      0.73,
      0,
      r,
    );
  }
  function fern(x, y, z, r) {
    pose(
      x,
      y,
      z,
      () => {
        for (let i = 0; i < 16; i++) {
          const t = i / 15;
          leaf(
            0,
            0,
            0,
            i * 2.396,
            0.565 - 0.347 * t + 0.095 * sin(i * 7),
            0.817 * t - 0.103,
            0.088 + 0.039 * sin(i * 4) ** 2,
            0.214 + 0.111 * cos(i * 0.52),
            [0x3d963e, 0x89bb39, 0x257855, 0x74ae2b][i % 4],
          );
        }
        for (let i = 0; i < 4; i++) {
          const a = i * 2.39,
            u = 0.308 * sin(a),
            t = 0.308 * cos(a),
            h = 0.456 + 0.164 * sin(a * 2);
          pipe(
            0x458042,
            0.019,
            [
              [0, 0, 0],
              [u * 0.33, h * 0.66, t * 0.36],
              [u, h, t],
            ],
            5,
            5,
          );
          blossom(u, h, t, 0.138, i === 1 ? glint : bloom);
        }
      },
      0,
      0,
      0,
      r,
    );
  }
  // Shorter and denser than the floor plants. The rosettes share the
  // rail's root line but hang over its outside edge in uneven clusters.
  function garland(x, y, z, a, seed) {
    pose(
      x,
      y,
      z,
      () => {
        for (let j = 0; j < 9; j++) {
          const phase = seed * 3.61 + j * 2.399;
          leaf(
            0,
            0,
            0,
            phase,
            0.208 + 0.109 * sq(cos(phase)),
            0.08 + 0.16 * sin(j * 1.683 + seed),
            0.064,
            0.075 + 0.049 * cos(phase),
            [0x28794c, 0x4f9a31, 0x8ec630][j % 3],
          );
        }
        for (let i = 0; i < 2; i++) {
          const dx = 0.09 * cos(i * PI + seed),
            dz = 0.121 * sin(seed + i * PI),
            h = 0.223 + 0.042 * i;
          pipe(
            0x498237,
            0.011,
            [
              [0, 0, 0],
              [dx * 0.4, h * 0.56, dz * 0.4],
              [dx, h, dz],
            ],
            4,
            5,
          );
          blossom(dx, h, dz, i ? 0.078 : 0.094, i ? ivory : bloom);
        }
      },
      a,
    );
  }
  function planter(c) {
    turn(
      c,
      0,
      0,
      0,
      [
        [0, 0.194, 0.69],
        [0.053, 0.228, 0.76],
        [0.116, 0.226, 0.84],
        [0.173, 0.274, 0.96],
        [0.306, 0.327, 1.06],
        [0.442, 0.316, 1],
        [0.483, 0.289, 0.74],
        [0.53, 0.295, 0.8],
      ],
      24,
    );
    drum(chestnut, 0, 0.047, 0, 0.226, 0.071);
    drum(gold, 0, 0.131, 0, 0.253, 0.039, 24);
    drum(cedar, 0, 0.52, 0, 0.345, 0.096, 24);
    drum(maple, 0, 0.558, 0, 0.351, 0.059, 24);
    drum(plum, 0, 0.59, 0, 0.296, 0.024, 24);
    for (let j = 0; j < 14; j++)
      pose(
        0,
        0,
        0,
        () => {
          lozenge(j % 2 ? lining : glint, 0, 0.333, 0.332, 0.049, 0.077);
        },
        (j * tau) / 14,
      );
  }
  function plant(x, z, o = {}) {
    return piece(
      o.citrus ? "Kumquat • espalier and celadon" : "Ginger lilies • folded foliage",
      x,
      z,
      o,
      () => {
        planter(o.pot ?? enamel);
        if (!o.citrus) return fern(0, 0.57, 0, 0.87);
        pipe(chestnut, 0.056, [
          [0, 0.551, 0],
          [-0.053, 0.853, 0.022],
          [0.074, 1.136, 0],
          [0.011, 1.52, -0.057],
        ]);
        for (let j = 0; j < 6; j++) {
          const a = 2.39 * j + 0.32,
            d = j === 5 ? 0.082 : 0.226;
          const u = d * sin(a),
            t = d * cos(a),
            h = 1.036 + 0.113 * j;
          pipe(
            cedar,
            0.029,
            [
              [0, h - 0.289, 0],
              [u * 0.74, h - 0.128, t * 0.62],
              [u, h, t],
            ],
            5,
          );
          for (let i = 0; i < 7; i++)
            leaf(
              u,
              h,
              t,
              a + 2.39 * i,
              0.26 + 0.058 * sin(i),
              0.069 + 0.167 * cos(i * 3),
              0.085,
              0.105,
              [0x2b7644, 0x5b9b29, 0x84bc39][(j + i) % 3],
            );
          for (let i = 0; i < 2; i++) {
            const dx = u + 0.109 * sin(a + i),
              dz = t + 0.115 * cos(a + i),
              y = h - 0.076 + i * 0.099;
            oval(i ? gold : 0xff7222, dx, y, dz, 0.087, 0.103, 0.094);
            oval(glint, dx - 0.035, y + 0.043, dz + 0.073, 0.023, 0.021, 0.02, 8);
          }
        }
        for (let i = 0; i < 9; i++) leaf(0, 0.58, 0, i * 2.4, 0.266, 0.053, 0.063, 0.067, 0x72a332);
      },
    );
  }

  // The wall mount is anchored at the plaster datum. The standard lamp is
  // footed so it can also stand on a reception desk at scale .4.
  function lantern() {
    turn(
      glint,
      0,
      0,
      0,
      [
        [-0.248, 0.075, 0.74, gold],
        [-0.203, 0.137, 0.86],
        [-0.107, 0.211, 1.12],
        [0.082, 0.228, 1.62, ivory],
        [0.154, 0.195, 1.17],
        [0.199, 0.13, 0.92],
      ],
      20,
    );
    drum(chestnut, 0, -0.221, 0, 0.136, 0.065);
    drum(gold, 0, -0.174, 0, 0.171, 0.038);
    for (let i = 0; i < 5; i++)
      pose(
        0,
        0,
        0,
        () => {
          pipe(
            cedar,
            0.012,
            [
              [0, -0.205, 0.117],
              [0, -0.104, 0.211],
              [0, 0.018, 0.234],
              [0, 0.154, 0.202],
            ],
            6,
            5,
          );
        },
        (i * tau) / 5,
      );
    drum(plum, 0, 0.102, 0, 0.284, 0.056, 24);
    drum(gold, 0, 0.129, 0, 0.299, 0.033, 24);
    turn(
      enamel,
      0,
      0,
      0,
      [
        [0.143, 0.292, 0.71],
        [0.194, 0.259, 0.96],
        [0.219, 0.204, 1.19],
        [0.302, 0.142, 0.95],
        [0.329, 0.081, 1.1],
      ],
      24,
    );
    drum(maple, 0, 0.33, 0, 0.094, 0.049);
    oval(gold, 0, 0.391, 0, 0.067, 0.071, 0.067);
  }
  function lamp(x, z, o = {}) {
    return piece("Lantern • opal bell and spun shade", x, z, o, () => {
      if (o.mount === "wall") {
        panel(chestnut, 0, 2.148, 0.151, 0.238, 0.437, 0.193);
        panel(gold, 0, 2.148, 0.256, 0.144, 0.301, 0.046);
        pipe(plum, 0.041, [
          [0, 2.136, 0.208],
          [0, 2.416, 0.291],
          [0, 2.491, 0.523],
          [0, 2.361, 0.623],
        ]);
        pose(0, 1.929, 0.623, lantern);
      } else {
        turn(chestnut, 0, 0, 0, [
          [0, 0.252, 0.52],
          [0.083, 0.252, 0.84],
          [0.131, 0.163, 1],
          [0.212, 0.109, 1.2],
          [0.304, 0.072, 1],
          [1.018, 0.056, 0.91],
          [1.131, 0.119, 1.12],
        ]);
        for (const h of [0.118, 0.285, 0.952, 1.086]) drum(gold, 0, h, 0, h < 0.2 ? 0.221 : 0.096, 0.051);
        pose(0, 1.349, 0, lantern);
      }
    });
  }

  // Origin is the near edge of the landing. The flight runs in +Z.
  // down=true starts just below the landing for an exterior threshold.
  function steps(x, z, o = {}) {
    const { count = 5, width = 1.76, run = 0.294, rise = 0.146, down = false, rails = !down } = o;
    if (
      !Number.isInteger(count) ||
      count < 1 ||
      ![width, run, rise].every(Number.isFinite) ||
      width < 0.5 ||
      run < 0.084 ||
      rise < 0.027
    )
      throw RangeError("Invalid stair dimensions");
    return piece("Stair • bullnose treads and bent brass rails", x, z, o, () => {
      const level = (i) => (down ? -i * rise - 0.014 : (i + 1) * rise);
      const bottom = down ? -count * rise - 0.172 : 0;
      for (let i = 0; i < count; i++) {
        const h = level(i),
          t = run * (i + 0.5),
          w = width + (down ? 0.119 * i : 0),
          b = min(0.076, rise * 0.52);
        slab(chestnut, 0, (bottom + h - b) / 2, t, w - 0.084, h - bottom - b, run - 0.008, 0.055);
        slab(i % 2 ? maple : 0xf4b867, 0, h - b / 2, t, w, b, run + 0.009, 0.059);
        for (const s of sides)
          bar(s === 1 ? glint : cedar, 0, h + 0.004, t + s * run * 0.269, w - 0.162, 0.009, 0.024);
        if (rails)
          for (const s of sides) {
            const u = s * (width / 2 - 0.116);
            drum(chestnut, u, h + 0.227, t, 0.039, 0.464, 10);
            drum(gold, u, h + 0.061, t, 0.07, 0.106, 12);
            if (!i || i === count - 1) oval(gold, u, h + 0.495, t, 0.09, 0.113, 0.09);
          }
      }
      if (rails && count > 1)
        for (const s of sides) {
          const u = s * (width / 2 - 0.116),
            f = run / 2,
            e = run * count - f;
          for (const [h, c, r] of [
            [0.471, cedar, 0.066],
            [0.519, gold, 0.036],
            [0.236, enamel, 0.029],
          ])
            pipe(
              c,
              r,
              [
                [u, level(0) + h, f],
                [u, (level(0) + level(count - 1)) / 2 + h, (e + f) / 2],
                [u, level(count - 1) + h, e],
              ],
              count * 2,
              9,
            );
        }
    });
  }

  // A superellipse rounds the corners without making a round seat. The welt
  // sits at the widest latitude. Radial tension folds converge on the button.
  function pad(w, d, h, c, trim) {
    const shape = (t) => Math.sign(t) * abs(t) ** 0.46;
    const n = 48;
    let prev;
    for (const [r, v, k, dye = c] of [
      [0.74, 0.018, 0.57],
      [0.921, 0.09, 0.73],
      [0.983, 0.264, 0.86],
      [1, 0.447, 0.77],
      [1.016, 0.478, 0.92, trim],
      [1.016, 0.56, 1.15, trim],
      [1, 0.604, 0.92],
      [0.965, 0.786, 1.02],
      [0.844, 0.89, 1.08],
      [0.691, 0.964, 1.05],
      [0.386, 0.986, 1],
      [0.189, 0.813, 0.79],
    ]) {
      const row = [];
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          t = shape(cos(a)),
          u = shape(sin(a));
        const fold = exp(-sq((r - 0.354) / 0.356)) * sq(cos(a * 4 + 0.42));
        row.push(point(r * w * u * 0.5, h * (v - 0.078 * fold), r * d * t * 0.5, dye, k - 0.136 * fold));
      }
      if (prev) seam(prev, row);
      else fan(row, point(0, 0, 0, c, 0.61, 0, -1, 0), false);
      prev = row;
    }
    fan(prev, point(0, 0.726 * h, 0, c, 0.57, 0, 1, 0), true);
    oval(trim, 0, 0.828 * h, 0, 0.079 * w, 0.09 * h, 0.079 * d, 12);
    for (const s of sides)
      for (let i = -3; i <= 3; i++)
        bar(trim, i * w * 0.087, h * 0.943, s * 0.374 * d, 0.041 * w, 0.023 * h, 0.013 * d);
  }
  // inset uses a flat quilt, not a scaled chair. Its top is below .015.
  function cushion(x, z, o = {}) {
    const { inset = false, color = cloth } = o;
    return piece(inset ? "Inlaid seat • stitched quilt" : "Cushion • piped linen", x, z, o, () => {
      if (inset) {
        slab(plum, 0, -0.017, 0, 0.843, 0.04, 0.802, 0.216);
        slab(glint, 0, -0.012, 0, 0.799, 0.036, 0.762, 0.213);
        slab(color, 0, -0.008, 0, 0.734, 0.034, 0.701, 0.189);
        pose(
          0,
          0.013,
          0,
          () => {
            for (const s of sides) {
              for (const t of sides) lozenge(glint, 0.19 * s, 0.166 * t, 0, 0.036, 0.036);
              for (let j = -2; j <= 2; j++) lozenge(ivory, 0.072 * j, s * 0.285, 0, 0.023, 0.008);
            }
            lozenge(auburn, 0, 0, 0, 0.098, 0.098);
            lozenge(glint, 0, 0, 0.002, 0.049, 0.049);
          },
          0,
          -half,
        );
      } else pad(0.823, 0.793, 0.243, color, glint);
    });
  }
  function foot(x, z, h) {
    turn(
      chestnut,
      x,
      0,
      z,
      [
        [0, 0.049, 0.72],
        [0.052, 0.071, 0.98],
        [0.112, 0.054, 1.11],
        [h * 0.65, 0.062, 0.96],
        [h * 0.84, 0.094, 0.87],
        [h, 0.087, 0.66],
      ],
      10,
    );
    drum(maple, x, 0.068, z, 0.072, 0.039, 10);
  }
  function booth(x, z, o = {}) {
    const { seats = 2, color = cloth } = o;
    if (!Number.isInteger(seats) || seats < 1 || seats > 8) throw RangeError("Expected 1 to 8 seats");
    const w = seats - 0.037,
      pitch = (w - 0.289) / seats;
    return piece("Banquette • scalloped frame and channel tufting", x, z, o, () => {
      for (const s of sides) {
        for (const t of sides) foot(s * (w / 2 - 0.151), t * 0.291, 0.228);
        const dx = s * (w / 2 - 0.083);
        slab(chestnut, dx, 0.51, 0.018, 0.148, 0.475, 0.804);
        slab(cedar, dx, 0.686, 0.039, 0.162, 0.145, 0.848);
        slab(color, dx, 0.739, 0.041, 0.164, 0.122, 0.806, 0.073);
        panel(maple, dx, 0.546, 0.415, 0.111, 0.221, 0.038, 0.043);
        dial(gold, dx, 0.583, 0.443, 0.037, 0.027, 10);
        pipe(cedar, 0.061, [
          [dx, 0.695, 0.309],
          [dx, 0.812, -0.087],
          [dx, 1.116, -0.27],
          [dx, 1.224, -0.316],
        ]);
        oval(gold, dx, 1.223, -0.316, 0.079, 0.097, 0.079);
      }
      slab(chestnut, 0, 0.243, 0, w - 0.068, 0.184, 0.806, 0.142);
      slab(cedar, 0, 0.341, 0.018, w, 0.128, 0.906, 0.152);
      slab(maple, 0, 0.403, 0.026, w - 0.03, 0.041, 0.897, 0.146);
      for (let i = 0; i < seats; i++) {
        const u = (i + 0.5 - seats / 2) * pitch;
        panel(plum, u, 0.259, 0.413, pitch - 0.064, 0.087, 0.024, 0.043);
        lozenge(gold, u, 0.259, 0.429, 0.053, 0.031);
        pose(u, 0.398, 0.104, () => pad(pitch - 0.032, 0.709, 0.179, color, glint));
        pose(
          u,
          0.826,
          -0.312,
          () => {
            panel(chestnut, 0, 0, 0, pitch + 0.022, 0.894, 0.162, 0.119);
            panel(cedar, 0, 0.112, 0.041, pitch, 0.818, 0.121, 0.211);
            panel(auburn, 0, 0.031, 0.109, pitch - 0.048, 0.715, 0.11, 0.131);
            sheet(30, 16, (u, t) => {
              const v = (u - 0.5) * 2,
                height = 0.725 - 0.132 * sq(v);
              const channel = abs(sin(3 * PI * u)) ** 0.65;
              const fullness = (1 - sq(v)) ** 0.31 * sin(t * PI) ** 0.34;
              const tuft = exp(-sq((t - 0.586) * 9)) * abs(sin(3 * PI * u)) ** 6;
              return [
                v * (pitch - 0.074) * 0.5,
                -0.308 + t * height,
                0.15 + fullness * (0.082 + 0.048 * channel - 0.051 * tuft),
                color,
                0.67 + 0.38 * fullness + 0.12 * channel - 0.18 * tuft,
              ];
            });
            for (let j = -1; j <= 1; j++)
              dial(
                glint,
                (j * (pitch - 0.074)) / 3,
                0.117 - 0.035 * abs(j),
                0.235 - 0.012 * abs(j),
                0.025,
                0.044,
                10,
              );
            pipe(
              maple,
              0.035,
              [
                [-pitch / 2, 0.36, 0.061],
                [-pitch * 0.33, 0.466, 0.076],
                [0, 0.513, 0.082],
                [pitch * 0.33, 0.466, 0.076],
                [pitch / 2, 0.36, 0.061],
              ],
              14,
            );
          },
          0,
          -0.153,
        );
      }
      if (seats > 1)
        pose(
          -w / 2 + 0.418,
          0.782,
          0.085,
          () => {
            pad(0.465, 0.451, 0.161, enamel, lining);
          },
          0.266,
          1.127,
          -0.189,
        );
    });
  }

  // A curled field notebook. Both page blocks dip into the binding, with
  // the ink following the page curve instead of floating over the gutter.
  function notebook() {
    slab(enamel, 0, 0.019, 0, 0.688, 0.038, 0.504, 0.033);
    const surface = (u) => 0.064 + 0.029 * sin(PI * abs(u)) - 0.017 * exp(-10 * abs(u));
    for (const s of sides) {
      bar(0xf2d198, s * 0.164, 0.044, 0, 0.308, 0.034, 0.476);
      sheet(10, 2, (u, t) => {
        const v = s * (0.012 + 0.978 * (s > 0 ? u : 1 - u));
        return [v * 0.321, surface(v), 0.229 - 0.458 * t, ivory, 0.87 + 0.23 * abs(v)];
      });
      for (let j = 0; j < 5; j++)
        sheet(5, 1, (u, t) => {
          const v = s * 0.492 + (u - 0.5) * (j === 4 ? 0.356 : 0.63);
          return [v * 0.321, surface(v) + 0.004, 0.139 - j * 0.061 - 0.014 * t, j === 4 ? cloth : steel, 1];
        });
    }
    bar(cloth, 0.019, 0.052, 0.241, 0.031, 0.011, 0.118);
  }
  function pencilCup() {
    drum(enamel, 0, 0.121, 0, 0.106, 0.239);
    drum(glint, 0, 0.216, 0, 0.114, 0.038);
    drum(deep, 0, 0.241, 0, 0.081, 0.019);
    for (let i = 0; i < 4; i++)
      pose(
        0.042 * sin(i * 4),
        0.214,
        0.046 * cos(i * 4),
        () => {
          const h = 0.173 + 0.067 * sin(i * 3.94);
          drum([poppy, gold, lining, maple][i], 0, h / 2, 0, 0.019, h, 7);
          turn(
            glint,
            0,
            h,
            0,
            [
              [0, 0.019],
              [0.037, 0.009],
              [0.054, 0.004, 0.7, ink],
            ],
            7,
          );
        },
        0,
        0.216 * cos(i * 4),
        -0.316 * sin(i * 4),
      );
  }
  function terminal() {
    slab(deep, 0, 0.059, 0, 0.593, 0.118, 0.331, 0.086);
    panel(steel, 0, 0.391, -0.015, 0.861, 0.645, 0.391, 0.117);
    panel(ivory, 0, 0.403, 0.085, 0.882, 0.637, 0.312, 0.129);
    panel(deep, 0, 0.434, 0.221, 0.751, 0.497, 0.127, 0.081);
    panel(0x165875, 0, 0.437, 0.285, 0.662, 0.418, 0.053, 0.071);
    for (let i = 0; i < 4; i++)
      panel(i === 0 ? foam : lining, 0.127, 0.547 - 0.067 * i, 0.316, 0.185 - 0.024 * (i % 3), 0.029, 0.018);
    pose(-0.143, 0.448, 0.311, () => badge(0, 0, 0, 0.131));
    line(0xa5eee2, 0.196, 0.423, 0.329, 0.069, 0.154, 0.018, 0.012);
    for (let i = 0; i < 3; i++) dial(i ? steel : poppy, 0.183 + i * 0.06, 0.135, 0.244, 0.018, 0.023, 8);
    for (let i = 0; i < 7; i++) bar(deep, (i - 3) * 0.07, 0.724, -0.053, 0.029, 0.012, 0.116);
    pose(
      0,
      0.043,
      0.405,
      () => {
        slab(steel, 0, 0, 0, 0.774, 0.054, 0.278, 0.039);
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < 9; i++)
            bar(
              j === 2 && i === 8 ? poppy : ivory,
              (i - 4) * 0.077,
              0.037,
              (j - 1) * 0.075,
              0.061,
              0.027,
              0.054,
            );
      },
      0,
      0.12,
    );
  }
  function desk(x, z, o = {}) {
    return piece(
      o.terminal ? "Link desk • CRT and keycaps" : "Field desk • logbook and stationery",
      x,
      z,
      o,
      () => {
        for (const s of sides) for (const t of sides) foot(s * 0.803, t * 0.32, 0.723);
        bar(chestnut, 0, 0.212, -0.327, 1.615, 0.104, 0.081);
        for (const s of sides) bar(cedar, 0.799 * s, 0.324, 0, 0.088, 0.076, 0.648);
        slab(chestnut, -0.558, 0.47, 0, 0.639, 0.524, 0.729, 0.089);
        for (const h of [0.347, 0.579]) {
          panel(cedar, -0.558, h, 0.365, 0.571, 0.21, 0.069);
          panel(maple, -0.558, h, 0.397, 0.493, 0.136, 0.031);
          for (const t of sides) dial(chestnut, -0.558 + t * 0.092, h, 0.429, 0.034, 0.027, 10);
          pipe(
            gold,
            0.018,
            [
              [-0.65, h, 0.438],
              [-0.65, h - 0.035, 0.471],
              [-0.472, h - 0.035, 0.471],
              [-0.466, h, 0.438],
            ],
            7,
          );
        }
        panel(cedar, 0.282, 0.666, 0.286, 0.978, 0.157, 0.134);
        slab(chestnut, 0, 0.75, 0, 1.869, 0.114, 0.899, 0.126);
        slab(maple, 0, 0.826, 0, 1.959, 0.094, 0.968, 0.137);
        slab(glint, 0, 0.872, 0, 1.821, 0.019, 0.853, 0.097);
        slab(o.terminal ? enamel : 0x853735, 0.139, 0.888, 0.031, 1.263, 0.021, 0.743, 0.091);
        if (o.terminal) pose(0.185, 0.898, -0.137, terminal, 0, 0, 0, 0.99);
        else {
          pose(0.113, 0.903, 0.063, notebook, -0.158);
          pose(
            0.552,
            0.908,
            0.046,
            () => {
              bar(gold, 0, 0, 0, 0.039, 0.041, 0.402);
              bar(poppy, 0, 0, 0.185, 0.044, 0.042, 0.066);
            },
            0.125,
          );
        }
        pose(-0.687, 0.878, -0.206, pencilCup);
        for (let j = 0; j < 3; j++)
          pose(
            -0.67,
            0.924 + j * 0.074,
            0.181,
            () => {
              slab([enamel, cloth, lagoon][j], 0, 0, 0, 0.381, 0.073, 0.251, 0.02);
              bar(ivory, 0.014, 0, 0.007, 0.351, 0.037, 0.246);
              bar(glint, -0.128, 0.037, 0, 0.033, 0.008, 0.233);
            },
            0.078 - 0.083 * j,
          );
      },
    );
  }

  // Single-tile Link Club booth. The recessed console, handset and return
  // cord sit inside the swivel guards. The display is decorative, not live.
  function linkBooth(x, z, o = {}) {
    return piece("Link Club • handset, twin ports and radio canopy", x, z, o, () => {
      slab(ink, 0, 0.072, 0, 0.864, 0.144, 0.799, 0.149);
      slab(maple, 0, 0.157, 0, 0.908, 0.069, 0.856, 0.144);
      slab(enamel, 0, 0.528, -0.013, 0.869, 0.738, 0.797, 0.121);
      panel(deep, 0, 0.536, 0.381, 0.634, 0.532, 0.059, 0.112);
      for (const s of sides) {
        const u = s * 0.14;
        dial(steel, u, 0.602, 0.414, 0.109, 0.048, 14);
        dial(ink, u, 0.602, 0.442, 0.078, 0.037, 16);
        for (const t of sides) dial(gold, u + t * 0.031, 0.602, 0.464, 0.017, 0.02, 8);
        panel(s < 0 ? foam : gold, u, 0.424, 0.422, 0.131, 0.047, 0.033, 0.023);
      }
      slab(steel, 0, 0.906, 0.028, 0.943, 0.111, 0.886, 0.131);
      slab(ivory, 0, 0.978, 0.028, 0.974, 0.083, 0.897, 0.123);
      panel(lagoon, 0, 1.485, -0.269, 0.884, 1.251, 0.341, 0.157);
      panel(deep, 0.064, 1.558, -0.084, 0.709, 0.652, 0.143, 0.092);
      for (const s of sides) {
        const u = s * 0.414;
        slab(ivory, u, 1.513, -0.149, 0.131, 1.145, 0.546, 0.063);
        slab(lining, u, 1.738, 0.089, 0.107, 0.627, 0.127, 0.049);
        pipe(enamel, 0.056, [
          [u, 1.792, 0.094],
          [u, 1.358, 0.134],
          [u, 1.16, 0.263],
          [u, 1.013, 0.386],
        ]);
      }
      pose(
        0.074,
        1.57,
        -0.029,
        () => {
          panel(steel, 0, 0, 0, 0.544, 0.453, 0.158, 0.082);
          panel(ink, 0, 0, 0.088, 0.486, 0.397, 0.073, 0.063);
          panel(0x175475, 0, 0, 0.13, 0.441, 0.328, 0.041, 0.056);
          for (let j = -1; j <= 1; j++) dial(ice, j * 0.039, 0, 0.155, 0.011, 0.016, 8);
          for (const s of sides) {
            const u = s * 0.132;
            dial(foam, u, 0, 0.165, 0.063, 0.017, 16);
            dial(lagoon, u, 0, 0.181, 0.043, 0.022, 14);
            for (let i = 0; i < 3; i++)
              bar(
                i === 2 ? gold : lining,
                u + (i - 1) * 0.039,
                0.103,
                0.166,
                0.024,
                0.023 + 0.009 * i,
                0.016,
              );
          }
        },
        0,
        -0.18,
      );
      // Over-ear receiver set into two hooks. Wind the lead around a bent
      // spine rather than using a stack of disconnected rings.
      for (const t of sides) {
        const h = 1.51 + t * 0.211;
        slab(steel, -0.273, h, 0.057, 0.159, 0.081, 0.316);
        oval(poppy, -0.264, h, 0.217, 0.084, 0.104, 0.092, 14);
        dial(auburn, -0.264, h, 0.282, 0.067, 0.042, 14);
        dial(shell, -0.264, h, 0.309, 0.039, 0.036, 12);
      }
      pipe(
        poppy,
        0.047,
        [
          [-0.264, 1.311, 0.229],
          [-0.298, 1.384, 0.304],
          [-0.296, 1.638, 0.288],
          [-0.264, 1.701, 0.229],
        ],
        16,
        10,
      );
      pipe(
        ink,
        0.007,
        Array.from({ length: 57 }, (_, i) => {
          const t = i / 56;
          const theta = Math.atan2(-PI * (0.128 * cos(t * PI) + 0.031 * sin(t * PI)), 0.203);
          const r = 0.017 * cos(t * tau * 6);
          return [
            -0.277 + 0.203 * t - r * sin(theta),
            1.211 - 0.128 * sin(t * PI) + 0.031 * cos(t * PI) + r * cos(theta),
            0.219 + 0.054 * t + 0.017 * sin(t * tau * 6),
          ];
        }),
        72,
        6,
      );
      drum(steel, -0.073, 1.099, 0.274, 0.038, 0.164, 10);
      pose(
        0.131,
        1.051,
        0.257,
        () => {
          slab(deep, 0, 0.013, 0, 0.339, 0.063, 0.263, 0.052);
          for (let i = 0; i < 3; i++)
            for (let j = 0; j < 3; j++)
              bar(
                i === 2 && j === 2 ? gold : ivory,
                (i - 1) * 0.092,
                0.056,
                (j - 1) * 0.068,
                0.074,
                0.029,
                0.047,
              );
        },
        0,
        0.19,
      );
      slab(ink, 0, 1.983, -0.076, 0.981, 0.161, 0.794, 0.197);
      slab(gold, 0, 2.063, -0.073, 0.996, 0.062, 0.827, 0.191);
      slab(enamel, 0, 2.167, -0.074, 0.981, 0.177, 0.811, 0.199);
      slab(deep, 0, 2.259, -0.091, 0.715, 0.029, 0.451, 0.119);
      for (let j = -3; j <= 3; j++)
        slab(lining, 0.081 * j, 2.279, -0.091, 0.047, 0.034, 0.331 - 0.011 * j * j, 0.022);
      panel(deep, 0, 2.143, 0.294, 0.543, 0.434, 0.114, 0.161);
      for (let i = 0; i < 2; i++)
        bow(
          i ? lining : ice,
          0,
          2.054,
          0.373,
          0.139 + 0.073 * i,
          0.139 + 0.073 * i,
          0.041,
          0.043,
          0.696,
          1.749,
        );
      dial(gold, 0, 2.099, 0.379, 0.042, 0.047, 12);
    });
  }

  // Sweep the whole section, including the bevels and the rounded ends.
  // Triangulate across the bow at each station. A centre fan would cut
  // across the concave back on long counters.
  function counter(x, z, o = {}) {
    const { width: w = 4, color = roof, service = true } = o;
    if (!(w >= 1.5 && w <= 20)) throw RangeError("Counter width must be 1.5 to 20 tiles");
    const bend = (u) => 0.117 - 0.234 * sq((2 * u) / w),
      slope = (u) => (-1.872 * u) / sq(w);
    return piece("Reception • bowed enamel and brass pinstripes", x, z, o, () => {
      function moulding(c, y, h, d, inset) {
        const b = min(0.022, h * 0.36),
          end = w / 2 - inset - d / 2;
        const path = [];
        for (let i = -7; i <= 0; i++) path.push([-end, (i * half) / 7]);
        const n = Math.ceil((2 * end) / 0.121);
        for (let j = 1; j < n; j++) path.push([end * ((2 * j) / n - 1), 0]);
        for (let i = 0; i <= 7; i++) path.push([end, (i * half) / 7]);
        function row(dy, r, k, ny) {
          const ring = [];
          for (const s of [1, -1])
            for (let i = 0; i < path.length; i++) {
              if (s < 0 && (!i || i === path.length - 1)) continue;
              const [dx, a] = path[s > 0 ? i : path.length - 1 - i];
              const u = dx + r * sin(a),
                t = s * cos(a);
              ring.push(
                point(u, y + dy, bend(u) + r * t, c, k, ny ? 0 : sin(a) - slope(u) * t, ny, ny ? 0 : t),
              );
            }
          return ring;
        }
        const foot = row(0, d / 2 - b, 0.58, -1),
          base = row(b, d / 2, 0.73, 0);
        const lip = row(h - b, d / 2, 1.06, 0),
          top = row(h, d / 2 - b, 1.1, 1);
        seam(foot, base);
        seam(base, lip);
        seam(lip, top);
        for (const ring of [foot, top]) {
          const at = (i) => ring[(ring.length + i) % ring.length];
          for (let i = 0; i < path.length - 1; i++) {
            if (i > 0)
              indices.push(...(ring === top ? [at(i), at(i + 1), at(-i)] : [at(i), at(-i), at(i + 1)]));
            if (i < path.length - 2)
              indices.push(
                ...(ring === top ? [at(i + 1), at(-i - 1), at(-i)] : [at(i + 1), at(-i), at(-i - 1)]),
              );
          }
        }
      }
      for (const section of [
        [ink, 0.004, 0.142, 0.521, 0.122],
        [gold, 0.143, 0.069, 0.561, 0.093],
        [color, 0.203, 0.498, 0.581, 0.076],
        [auburn, 0.689, 0.099, 0.596, 0.059],
        [maple, 0.773, 0.063, 0.648, 0.042],
        [ivory, 0.821, 0.126, 0.732, 0],
        [glint, 0.941, 0.027, 0.656, 0.052],
      ])
        moulding(...section);
      for (const s of sides)
        sheet(Math.ceil(w * 6), 1, (t, v) => {
          const u = (w - 0.805) * (t - 0.5);
          return [u, 0.971, bend(u) + s * 0.25 - v * 0.018, cedar, 0.78 + 0.32 * v];
        });
      const n = Math.max(1, Math.floor(w - 0.4));
      for (let j = 0; j < n; j++) {
        const dx = (w - 0.678) * ((j + 0.5) / n - 0.5);
        pose(
          dx,
          0.442,
          bend(dx) + 0.294,
          () => {
            const a = min(0.734, (w - 0.696) / n - 0.068);
            panel(auburn, 0, 0, 0, a, 0.309, 0.061, 0.132);
            panel(color, 0, 0.007, 0.031, a - 0.093, 0.214, 0.037, 0.099);
            for (const s of sides) {
              panel(glint, s * 0.126, 0.014, 0.061, 0.136, 0.032, 0.019, 0.014);
              lozenge(gold, s * 0.219, 0.014, 0.074, 0.026, 0.029);
            }
            lozenge(ivory, 0, 0.014, 0.063, 0.06, 0.078);
          },
          -Math.atan(slope(dx)),
        );
      }
      if (!service) return;
      slab(enamel, 0, 0.98, 0.111, 0.815, 0.023, 0.457, 0.087);
      slab(lining, 0, 0.994, 0.111, 0.748, 0.024, 0.397, 0.077);
      pose(0, 1.012, 0.113, () => badge(0, 0, 0, 0.176), 0, -half, 0, 0.83);
      for (const s of sides) {
        const u = s * (w / 2 - 0.34);
        if (w >= 2.5)
          pose(u, 0.968, bend(u), () => {
            drum(auburn, 0, 0.04, 0, 0.226, 0.079);
            drum(gold, 0, 0.091, 0, 0.207, 0.036);
            drum(deep, 0, 0.139, 0, 0.172, 0.092);
            pose(0, 0.326, 0, lantern, 0, 0, 0, 0.739);
          });
      }
      if (w >= 3.3) {
        pose(-0.801, 0.97, bend(-0.801), notebook, -0.096, 0, 0, 0.932);
        const u = 0.746,
          t = bend(u);
        drum(auburn, u, 0.999, t, 0.175, 0.061);
        drum(ink, u, 1.041, t, 0.15, 0.038);
        oval(gold, u, 1.064, t, 0.139, 0.117, 0.139, 16);
        drum(chestnut, u, 1.197, t, 0.029, 0.063);
        drum(maple, u, 1.237, t, 0.049, 0.031);
      }
    });
  }

  // A freestanding restoration unit on two tiles. Tall enough to read over
  // a desk, with six empty cradles rather than a claim about party state.
  function treatment(x, z, o = {}) {
    return piece("Treatment • pulse trace and six induction wells", x, z, o, () => {
      slab(ink, 0, 0.076, 0, 1.687, 0.152, 0.792, 0.186);
      slab(steel, 0, 0.144, 0, 1.737, 0.087, 0.842, 0.195);
      slab(lagoon, 0, 0.621, -0.016, 1.779, 0.941, 0.833, 0.177);
      panel(deep, 0, 0.622, 0.369, 1.543, 0.767, 0.112, 0.157);
      for (const s of sides) {
        const dx = s * 0.371;
        panel(enamel, dx, 0.607, 0.431, 0.676, 0.635, 0.061, 0.098);
        for (let i = 0; i < 4; i++) panel(deep, dx, 0.392 + 0.066 * i, 0.466, 0.432, 0.038, 0.02, 0.016);
        panel(steel, dx, 0.796, 0.467, 0.396, 0.081, 0.043, 0.036);
        for (let j = 0; j < 3; j++)
          dial(j === 1 ? gold : foam, dx + 0.096 * (j - 1), 0.797, 0.498, 0.031, 0.025, 10);
        pipe(
          auburn,
          0.044,
          [
            [s * 0.79, 0.375, 0.133],
            [s * 0.902, 0.587, 0.13],
            [s * 0.923, 0.976, -0.192],
            [s * 0.788, 1.391, -0.301],
          ],
          13,
        );
        slab(ivory, s * 0.849, 1.528, -0.273, 0.186, 1.024, 0.354, 0.088);
        for (let i = 0; i < 3; i++)
          panel(gold, s * 0.848, 1.503 + 0.124 * i, -0.091, 0.106, 0.074, 0.034, 0.03);
        dial(steel, s * 0.844, 1.923, -0.059, 0.092, 0.08);
        dial(ice, s * 0.844, 1.923, -0.006, 0.051, 0.049);
      }
      slab(steel, 0, 1.078, 0, 1.929, 0.164, 0.94, 0.163);
      slab(ivory, 0, 1.18, 0.018, 1.957, 0.127, 0.953, 0.148);
      slab(ink, 0, 1.253, 0.075, 1.528, 0.063, 0.778, 0.161);
      for (let i = -1; i <= 1; i++)
        for (const s of sides) {
          const u = 0.464 * i,
            t = 0.078 + s * 0.181;
          turn(
            enamel,
            u,
            1.276,
            t,
            [
              [0, 0.172, 0.59],
              [0.033, 0.173, 0.97],
              [0.048, 0.162, 1.22, foam],
              [0.054, 0.127, 1.22, ice],
              [0.033, 0.111, 1, lagoon],
              [0.016, 0.092, 0.61, deep],
            ],
            24,
          );
          drum(0x38bbcb, u, 1.297, t, 0.065, 0.012);
          oval(ice, u, 1.304, t, 0.037, 0.013, 0.036);
        }
      pose(
        0,
        1.905,
        -0.297,
        () => {
          panel(steel, 0, 0, 0, 1.729, 0.866, 0.28, 0.162);
          panel(ivory, 0, 0, 0.067, 1.776, 0.814, 0.237, 0.168);
          panel(auburn, 0, 0, 0.182, 1.604, 0.644, 0.087, 0.138);
          panel(ink, 0, 0, 0.217, 1.462, 0.536, 0.092, 0.092);
          panel(0x185360, 0, 0, 0.259, 1.362, 0.445, 0.038, 0.078);
          for (let j = -2; j <= 2; j++) bar(0x217270, 0, j * 0.064, 0.279, 1.259, 0.011, 0.006);
          const wave = [
            [-0.596, 0],
            [-0.401, 0],
            [-0.354, 0.062],
            [-0.273, -0.089],
            [-0.199, 0.17],
            [-0.089, -0.159],
            [0.003, 0.07],
            [0.071, 0],
            [0.193, 0],
            [0.266, 0.079],
            [0.364, -0.068],
            [0.413, 0],
            [0.578, 0],
          ];
          for (let i = 1; i < wave.length; i++) {
            const [x, y] = wave[i - 1],
              [u, t] = wave[i];
            line(foam, x, y, 0.296, u - x, t - y, 0.032, 0.018);
          }
          dial(gold, 0.58, 0, 0.301, 0.039, 0.029, 10);
          for (const s of sides) {
            panel(poppy, s * 0.522, 0.362, 0.209, 0.363, 0.062, 0.068, 0.023);
            panel(0xffaf54, s * 0.522, 0.378, 0.249, 0.274, 0.024, 0.027, 0.011);
          }
          badge(0, 0.392, 0.234, 0.175);
        },
        0,
        -0.192,
      );
    });
  }

  // Curve the tall returns down to a low rail within the first two tiles.
  // Keep the complete rail outside the walkable rectangle.
  function returnWall(x, z, depth, side, garden) {
    return piece("Cutaway • curved return and brass footlights", x, z, {}, () => {
      const u = 0.172 * side,
        run = min(depth, 2.35);
      const height = (t) => 0.338 + 2.928 * sq(1 - t) * (1 + 0.41 * t);
      for (const s of sides)
        sheet(24, 3, (t, v) => {
          const q = s < 0 ? t : 1 - t;
          return [u + s * 0.092, v * height(q), run * q, plaster, 0.59 + 0.39 * v];
        });
      sheet(2, 24, (t, v) => [u + 0.209 * (t - 0.5), height(1 - v), run * (1 - v), cedar, 1]);
      const path = Array.from({ length: 9 }, (_, i) => [u, height(i / 8), (run * i) / 8]);
      pipe(chestnut, 0.128, path, 28, 10);
      pipe(
        maple,
        0.049,
        path.map(([x, y, z]) => [x - side * 0.08, y + 0.086, z]),
        28,
        8,
      );
      for (const [c, h, w, b] of [
        [chestnut, 0.103, 0.288, 0.236],
        [enamel, 0.238, 0.269, 0.113],
        [gold, 0.289, 0.274, 0.047],
        [cedar, 0.349, 0.311, 0.086],
      ])
        slab(c, u, h, depth / 2, w, b, depth + 0.235, 0.065);
      const n = max(1, Math.round(depth / 2.5));
      for (let i = 0; i <= n; i++) {
        const t = (depth * i) / n;
        slab(chestnut, u, 0.238, t, 0.334, 0.514, 0.316, 0.06);
        slab(maple, u, 0.518, t, 0.35, 0.073, 0.329, 0.062);
        if (i > 0) {
          drum(deep, u, 0.576, t, 0.134, 0.064);
          oval(glint, u, 0.611, t, 0.115, 0.093, 0.115);
        }
        if (garden && i > 0) {
          const l = max(t - depth / n + 0.394, run - 0.163),
            r = t - 0.376;
          if (l >= r) continue;
          slab(enamel, u, 0.398, (l + r) / 2, 0.31, 0.16, r - l + 0.34, 0.076);
          slab(maple, u, 0.481, (l + r) / 2, 0.319, 0.044, r - l + 0.401, 0.068);
          slab(plum, u, 0.501, (l + r) / 2, 0.263, 0.041, r - l + 0.327, 0.074);
          const sprays = Math.ceil((r - l) / 0.41);
          for (let j = 0; j <= sprays; j++)
            garland(u, 0.515, l + (j * (r - l)) / sprays, side * half, t + j * 3.89);
        }
      }
      if (garden) {
        for (let j = 0; j < 4; j++) {
          const dx = u - j * 0.291 * side;
          garland(dx, 3.637, -0.037, side, j + side);
        }
        const tail = (t) => [u + side * (0.062 + 0.13 * sin(t * 2.74)), 3.639 - 0.778 * t, 0.039 + 0.311 * t];
        pipe(0x377837, 0.019, [tail(0), tail(0.25), tail(0.5), tail(0.75), tail(1)]);
        for (let j = 0; j < 10; j++)
          leaf(
            ...tail(j / 10),
            -half * side + (j % 2 ? 0.84 : -0.43),
            0.18,
            -0.097 - 0.014 * j,
            0.084,
            0.063,
            j % 2 ? 0x6eb637 : 0x308151,
          );
      }
    });
  }
  function sill(x, z, w) {
    return piece("Cutaway • front sill and corner pins", x, z, {}, () => {
      for (const [c, h, d, b] of [
        [chestnut, 0.024, 0.306, 0.158],
        [maple, 0.106, 0.329, 0.053],
        [enamel, 0.174, 0.311, 0.111],
        [gold, 0.231, 0.304, 0.031],
        [cedar, 0.272, 0.312, 0.081],
      ])
        slab(c, 0, h, 0.159, w, b, d, 0.064);
      for (const s of sides) {
        const u = s * (w / 2 - 0.172);
        slab(chestnut, u, 0.193, 0.158, 0.289, 0.396, 0.353, 0.072);
        slab(maple, u, 0.394, 0.158, 0.313, 0.074, 0.369, 0.066);
        drum(deep, u, 0.461, 0.16, 0.132, 0.063);
        oval(glint, u, 0.506, 0.16, 0.107, 0.084, 0.107);
      }
      const n = Math.floor(w / 1.02);
      for (let i = 1; i < n; i++)
        pose(w * (i / n - 0.5), 0.316, 0.159, () => lozenge(glint, 0, 0, 0, 0.077, 0.072), 0, -half);
    });
  }
  // Place at the last walkable tile centre. Steps start half a tile further
  // south. The chevron points toward the warp and stays flush with the floor.
  function threshold(x, z, o = {}) {
    const { width: w = 1.92 } = o;
    if (!(w >= 0.85 && w <= 76)) throw RangeError("Allow .85 to 76 tiles for the exit runner");
    return piece("Exit • woven runner and bound tassels", x, z, o, () => {
      slab(auburn, 0, -0.014, 0, w, 0.034, 0.978, 0.077);
      slab(cloth, 0, -0.009, 0, w - 0.094, 0.031, 0.914, 0.062);
      for (const s of sides) {
        for (const t of [0.079, 0.148]) bar(glint, s * (w / 2 - t), 0.009, 0, 0.023, 0.006, 0.862);
        pose(0, 0.012, 0, () => line(ivory, 0, -0.167, 0, 0.243 * s, 0.161, 0.073, 0.005), 0, -half);
        for (let i = 0; i < 19; i++)
          bar(i % 3 ? gold : cloth, ((i - 9) * (w - 0.133)) / 19, 0.001, 0.484 * s, 0.036, 0.009, 0.063);
      }
    });
  }

  // left and north are the first FLOOR tile centres. Windows are zero-based
  // bay numbers. Lamps are on bay boundaries (0 through bays). Omit exit
  // for an upper storey. The returned group uses map coordinates throughout.
  function room({
    left = 0,
    north = 1,
    width = map.width - left,
    depth = map.height - north,
    bays = max(1, Math.round(width / 3)),
    windows = [],
    lamps = [],
    orchard = false,
    garden = true,
    exit,
    exitWidth = 1.92,
  } = {}) {
    if (!Number.isInteger(bays) || bays < 1 || width / bays < 1.7 || depth < 1)
      throw RangeError("Allow at least 1.7 tiles per wall bay and one row of floor");
    if (
      windows.some((i) => !Number.isInteger(i) || i < 0 || i >= bays) ||
      lamps.some((i) => !Number.isInteger(i) || i < 0 || i > bays)
    )
      throw RangeError("Place windows inside bays and lamps on bay boundaries");
    if (exit !== undefined && (!Number.isFinite(exit) || !(exitWidth >= 0.85 && exitWidth <= 76)))
      throw RangeError("Expected a finite exit position and a runner at least .85 tiles wide");
    const group = new T.Group();
    group.name = "Hoenn • cutaway";
    const cx = left + (width - 1) / 2,
      back = north - 0.5,
      pitch = width / bays;
    const bay = (i) => left - 0.5 + (i + 0.5) * pitch;
    group.add(floor(cx, back + depth / 2, { width, depth, light: windows.map((i) => bay(i) - cx) }));
    for (let i = 0; i < bays; i++) {
      group.add(wall(bay(i), back, { width: pitch }));
      if (windows.includes(i)) group.add(window(bay(i), back, { width: min(2.52, pitch - 0.691), orchard }));
    }
    for (const i of lamps) group.add(lamp(bay(i - 0.5), back, { mount: "wall" }));
    group.add(ceiling(cx, back, { width, bays }));
    for (const s of sides) group.add(returnWall(cx + (s * width) / 2, back, depth, s, garden));
    if (exit !== undefined) {
      group.add(threshold(exit, north + depth - 1, { width: exitWidth }));
      group.add(steps(exit, back + depth, { down: true, count: 3, width: exitWidth + 0.237, rise: 0.097 }));
      for (const s of sides) {
        const edge = exit + s * (exitWidth / 2 + 0.185),
          end = cx + (s * width) / 2;
        if ((end - edge) * s > 0.681) group.add(sill((edge + end) / 2, back + depth, abs(edge - end)));
      }
    }
    root.add(group);
    return group;
  }

  return {
    room,
    floor,
    medallion,
    wall,
    window,
    arch,
    crest,
    ceiling,
    steps,
    threshold,
    lamp,
    plant,
    cushion,
    booth,
    linkBooth,
    desk,
    counter,
    treatment,
  };
}

export default interiorKit;
