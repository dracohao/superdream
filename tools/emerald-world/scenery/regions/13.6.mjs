import center from "./center.mjs";

export const name = "Lilycove City Pokémon Center 1F";
export const indoor = true;
// Nurse, Boy 1, Maniac, Lilycove Lady and her conditional contest partner.
// The last two use VAR_0 and VAR_1. These are only the town rig fallbacks.
export const actors = { 1: 4, 2: 3, 3: 2, 4: 7, 5: 1 };

export default function lilycove(brush) {
  const { T, root, map, random } = brush;
  const { PI, cos, sin, hypot, min, max, abs, exp } = Math;
  const tau = 2 * PI,
    half = PI / 2,
    sides = [-1, 1];
  const ink = 0x20233c,
    night = 0x102f52,
    cobalt = 0x155097,
    blue = 0x167dc4;
  const sea = 0x158ca1,
    teal = 0x146074,
    pool = 0x53d5ce,
    ice = 0xabfff1;
  const walnut = 0x6d3330,
    bronze = 0xa45527,
    brass = 0xef9e33,
    gold = 0xffcf62;
  const butter = 0xffe397,
    cream = 0xffefbf,
    pearl = 0xfffae6;
  const plum = 0x72203c,
    wine = 0xa61f39,
    ruby = 0xda303c,
    coral = 0xff6444;
  const light = new T.Color(1.91, 1.53, 0.81),
    foam = new T.Color(1.14, 1.6, 1.55);
  const mix = (a, b, f) => new T.Color(a).lerp(new T.Color(b), f);
  const cx = (map.width - 1) / 2;

  // LAYOUT_POKEMON_CENTER_1F has the standard U-shaped desk, restoration
  // machine, PCs, reading table, bookshelf, atlas, stair and double threshold.
  // Replace whole decorative pieces so the service footprints stay identical.
  center(brush, {
    view: "Lilycove",
    enamel: 0x165a91,
    lining: pool,
    bloom: 0xff7980,
    roof: 0xc82b40,
    sky: 0x71ccee,
    hills: 0x348c80,
  });
  const material = root.getObjectByName("Window • Lilycove").material;
  for (const name of [
    "Window • Lilycove",
    "Pulse display • illuminated crest",
    "Marquetry • sun seal and quilted seats",
  ]) {
    const old = root.getObjectByName(name);
    old.removeFromParent();
    old.geometry.dispose();
  }

  // Build the reliefs facing +Z. Rotate the same profiles onto the floor
  // and the counter. The packer consumes linear pigment and indexed normals.
  const xyz = [],
    rgb = [],
    indices = [];
  const matrix = new T.Matrix4(),
    p = new T.Vector3(),
    tint = new T.Color();
  function at(x, y, z, draw, pitch = 0, yaw = 0, roll = 0, scale = 1) {
    const saved = matrix.clone();
    matrix.makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    if (scale !== 1) matrix.scale(p.setScalar(scale));
    matrix.setPosition(x, y, z).premultiply(saved);
    draw();
    matrix.copy(saved);
  }
  function point(x, y, z, c, value = 1) {
    const i = xyz.length / 3;
    p.set(x, y, z).applyMatrix4(matrix).toArray(xyz, xyz.length);
    tint.set(c).multiplyScalar(value).toArray(rgb, rgb.length);
    return i;
  }
  function join(a, b, loop = true) {
    const count = max(a.length, b.length);
    for (let i = 0; i < (loop ? count : count - 1); i++) {
      const j = (i + 1) % count;
      if (a.length > 1) indices.push(a[i], a[j], b[j] ?? b[0]);
      if (b.length > 1) indices.push(a[i] ?? a[0], b[j], b[i]);
    }
  }
  function finish(name) {
    const g = new T.BufferGeometry();
    for (const [key, array] of [
      ["position", xyz],
      ["color", rgb],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(array, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const m = new T.Mesh(g, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    xyz.length = rgb.length = indices.length = 0;
  }

  // Narrow, paired reflections rotate around the lathed brass profiles.
  function polish(a) {
    return 0.79 + 0.21 * sin(a) + 0.78 * cos(a + 0.69) ** 16 + 0.32 * sin(a + 0.98) ** 28;
  }
  function lathe(x, y, z, profile, count = 16, metal = false, aspect = 1) {
    let last;
    for (const [r, depth, c, k = 1] of profile) {
      const ring = [];
      if (!r) ring.push(point(x, y, z + depth, c, k));
      else
        for (let i = 0; i < count; i++) {
          const a = (i * tau) / count;
          ring.push(
            point(
              x + r * cos(a),
              y + aspect * r * sin(a),
              z + depth,
              c,
              k * (metal ? polish(a) : 0.91 + 0.13 * sin(a)),
            ),
          );
        }
      if (last) join(last, ring);
      last = ring;
    }
  }
  function bead(x, y, z, w, h, d, c, count = 10) {
    lathe(
      x,
      y,
      z,
      [
        [0, -d, c, 0.5],
        [0.85 * w, -0.52 * d, c, 0.69],
        [w, 0, c, 0.84],
        [0.77 * w, 0.66 * d, c, 1.04],
        [0, d, c, 1.3],
      ],
      count,
      false,
      h / w,
    );
  }
  function corners(w, h, r, steps, sample) {
    const row = [];
    for (let i = 0; i < 4; i++) {
      const u = (i === 0 || i === 3 ? 1 : -1) * (w / 2 - r);
      const v = (i < 2 ? 1 : -1) * (h / 2 - r);
      for (let j = 0; j <= steps; j++) {
        const a = half * (i + j / steps);
        row.push(sample(u + r * cos(a), v + r * sin(a), a));
      }
    }
    return row;
  }
  // Rounded casings. Each profile runs from the shadow line through the
  // rolled edge and into the inset, with a separate plane for the face.
  function panel(x, y, z, w, h, r, depth, c, bottom = c) {
    const steps = r > 0.24 ? 5 : r > 0.1 ? 3 : 2;
    const lip = min(r * 0.58, depth * 0.37);
    function ring(t, dz, k) {
      return corners(w - 2 * t, h - 2 * t, r - t, steps, (u, v) =>
        point(x + u, y + v, z + dz, mix(bottom, c, 0.5 + v / h), k * (1 + (0.14 * v) / h)),
      );
    }
    const base = ring(lip, -depth, 0.48),
      edge = ring(0, lip - depth, 0.78);
    const rim = ring(0, -lip, 0.99),
      front = ring(lip, 0, 1.12);
    join([point(x, y, z - depth, bottom, 0.54)], base);
    join(base, edge);
    join(edge, rim);
    join(rim, front);
    join(ring(lip, 0, 1), [point(x, y, z, mix(bottom, c, 0.5))]);
  }

  // Bisect the tangents at a corner. Compensate for the angle so even
  // the abrupt peaks on the pulse trace keep an even stroke width.
  function stroke(path, z, width, c, edge = c) {
    const a = [],
      b = [];
    for (let i = 0; i < path.length; i++) {
      const [x, y, k = 1] = path[i];
      const [x0, y0] = path[max(0, i - 1)],
        [x1, y1] = path[min(path.length - 1, i + 1)];
      const prev = i ? Math.atan2(y - y0, x - x0) : Math.atan2(y1 - y, x1 - x);
      const next = i + 1 < path.length ? Math.atan2(y1 - y, x1 - x) : prev;
      const amount = (width * k * 0.5) / max(0.21, 1 + cos(next - prev));
      const u = -(sin(prev) + sin(next)) * amount,
        v = (cos(prev) + cos(next)) * amount;
      a.push(point(x - u, y - v, z, edge));
      b.push(point(x + u, y + v, z, c));
    }
    join(a, b, false);
  }
  function glint(x, y, z, r, c = light) {
    const loop = [];
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8,
        t = r * (i % 2 ? 0.26 : 1);
      loop.push(point(x + 0.78 * t * cos(a), y + t * sin(a), z, c));
    }
    join(loop, [point(x, y, z + 0.008, c)]);
  }

  function harbor() {
    // Shallow, layered view over the harbor. Offset the hull, the two sails
    // and the wake in depth so the view changes slightly along the bookcase.
    at(
      1.516,
      2.124,
      0.867,
      () => {
        panel(0, 0, -0.044, 3.76, 1.986, 0.244, 0.18, night);
        panel(0, 0, 0, 3.603, 1.885, 0.213, 0.065, 0x439ee9, 0xfff6b7);
        const sun = new T.Color(2.2, 1.72, 0.77);
        lathe(
          -1.093,
          0.388,
          0.014,
          [
            [0.247, 0, 0xffdc7b],
            [0.208, 0.004, sun],
            [0, 0.008, light],
          ],
          28,
        );
        for (const [x, y, w] of [
          [-1.44, 0.294, 0.364],
          [-0.317, 0.634, 0.475],
          [1.057, 0.357, 0.528],
        ]) {
          for (const [dx, dy, r] of [
            [0, 0, 1],
            [-0.25, 0.063, 0.424],
            [0.224, 0.045, 0.31],
          ])
            bead(x + dx * w, y + dy, 0.044, w * r, w * (0.092 + 0.087 * (1 - r)), 0.017, pearl);
        }
        function headland(x, width, heights, z, c) {
          const a = [],
            b = [];
          for (let i = 0; i < heights.length; i++) {
            const u = x + (width * i) / (heights.length - 1);
            a.push(point(u, -0.168, z, night));
            b.push(point(u, heights[i], z, c, 0.9 + 0.25 * sin(i * 2)));
          }
          join(a, b, false);
        }
        headland(-1.74, 1.332, [0.281, 0.306, 0.255, 0.13, 0.142, 0.112, 0.034, -0.031], 0.072, 0x69afaf);
        headland(
          0.43,
          1.31,
          [-0.03, 0.069, 0.106, 0.194, 0.136, 0.283, 0.313, 0.385, 0.382],
          0.073,
          0x40879a,
        );
        headland(1.117, 0.619, [-0.044, 0.094, 0.112, 0.18, 0.187, 0.26, 0.283], 0.081, 0x79b843);
        panel(0, -0.427, 0.092, 3.455, 0.813, 0.083, 0.011, pool, 0x146399);
        for (let i = 0; i < 35; i++) {
          const x = random() * 3.05 - 1.53,
            y = -0.05 - random() * 0.502;
          const r = 0.047 + 0.117 * random();
          stroke(
            [
              [x - r, y, 0.18],
              [x, y + 0.008],
              [x + r, y, 0.19],
            ],
            0.106,
            0.016 + random() * 0.023,
            abs(x + 1.05) < 0.254 ? light : i % 3 ? ice : 0x2089ae,
          );
        }
        for (const [x, y, w] of [
          [0.431, 0.424, 0.132],
          [0.197, 0.55, 0.092],
          [-0.288, 0.339, 0.079],
        ])
          stroke(
            [
              [x - w, y + 0.041, 0.19],
              [x - 0.046, y + 0.047],
              [x, y],
              [x + 0.044, y + 0.047],
              [x + w, y + 0.053, 0.16],
            ],
            0.108,
            0.026,
            teal,
          );

        // The main bows out from the mast, catching light above the jib.
        const sail = [],
          luff = [];
        for (let i = 0; i <= 8; i++) {
          const t = i / 8,
            y = -0.119 + t * 0.635,
            u = -0.086 - t * 0.019;
          sail.push(
            point(u + 0.455 * (1 - t) + 0.061 * sin(PI * t) + 0.011, y, 0.146 + 0.036 * sin(PI * t), cream),
          );
          luff.push(point(u, y, 0.121, pearl, 1.38));
        }
        join(sail, luff, false);
        stroke(
          [
            [-0.097, -0.245],
            [-0.097, 0.532],
          ],
          0.162,
          0.031,
          bronze,
        );
        stroke(
          [
            [-0.116, 0.483],
            [-0.358, 0.52, 0.052],
          ],
          0.173,
          0.112,
          ruby,
        );
        join(
          [point(-0.411, -0.127, 0.133, coral), point(-0.14, -0.099, 0.144, ruby)],
          [point(-0.141, 0.356, 0.147, gold)],
          false,
        );
        stroke(
          [
            [-0.458, -0.171, 0.46],
            [-0.308, -0.239],
            [0.264, -0.237],
            [0.476, -0.184, 0.223],
          ],
          0.173,
          0.117,
          ruby,
          night,
        );
        stroke(
          [
            [-0.563, -0.294, 0.08],
            [0.047, -0.286],
            [0.495, -0.314, 0.19],
          ],
          0.184,
          0.049,
          foam,
        );

        // Blue double rebates with brass hinges and ivory glazing beads.
        for (const [x, s] of [
          [-1.738, 1],
          [-0.655, 1],
          [0.655, -1],
          [1.738, -1],
        ]) {
          const w = abs(x) > 1 ? 0.136 : 0.094;
          panel(x, 0, 0.208, w + 0.052, 1.86, 0.036, 0.146, night);
          panel(x, 0, 0.242, w, 1.842, 0.037, 0.053, blue, cobalt);
          panel(x + s * w * 0.305, 0, 0.251, 0.024, 1.776, 0.009, 0.016, ice);
          for (const y of [-0.393, 0.418]) {
            panel(x, y, 0.272, w + 0.019, 0.128, 0.028, 0.048, butter, bronze);
            bead(x, y, 0.273, 0.031, 0.031, 0.025, gold, 6);
          }
        }
        for (const [y, h] of [
          [0.873, 0.147],
          [-0.823, 0.178],
          [0.689, 0.051],
        ]) {
          panel(0, y, 0.235, 3.625, h, h * 0.38, 0.141, blue, night);
          panel(0, y + 0.17 * h, 0.249, 3.553, 0.021, 0.009, 0.019, y > 0.8 ? gold : foam);
        }
      },
      -0.119,
    );
    // The sill carries the existing globe and guides, leaving the palm open.
    at(
      2.418,
      1.418,
      1.143,
      () => {
        panel(0, 0, -0.021, 2.191, 0.599, 0.078, 0.115, cobalt, night);
        panel(0, 0, 0, 2.18, 0.584, 0.081, 0.038, gold, brass);
        panel(0, 0, 0.009, 2.087, 0.497, 0.062, 0.021, cream);
      },
      -half,
    );
    finish("Harbor casements and regatta");

    // Keep both readable atlas tiles exposed. The eastern end of the land
    // route meets the sea here, just before the offshore pin.
    for (const y of [0.894, 2.944]) {
      panel(11.698, y, 1.008, 2.849, 0.151, 0.072, 0.172, blue, night);
      panel(11.698, y + 0.011, 1.023, 2.738, 0.032, 0.015, 0.035, gold, bronze);
    }
    for (const x of [10.274, 13.103]) {
      panel(x, 1.917, 0.988, 0.105, 2.033, 0.048, 0.132, cobalt, night);
      for (const y of [0.919, 2.891]) bead(x, y, 1.014, 0.093, 0.093, 0.063, brass);
    }
    lathe(
      12.188,
      1.911,
      1.116,
      [
        [0.148, -0.028, walnut],
        [0.137, 0.015, gold],
        [0.109, 0.041, cream],
        [0.091, 0.048, wine],
      ],
      20,
      true,
    );
    bead(12.188, 1.911, 1.162, 0.097, 0.097, 0.073, ruby);
    glint(12.224, 1.947, 1.228, 0.037);
    finish("Lilycove atlas and brass location pin");
  }

  // Each fluted valve grows out of a common hinge. The ribs are deepest
  // in the throat and the rim follows the scallops, including the cut edge.
  function shell(x, y, z, size, pitch) {
    at(
      x,
      y,
      z,
      () => {
        let last;
        const ribs = 9,
          count = ribs * 6;
        for (const [t, dz, c, value] of [
          [0.058, -0.008, bronze, 0.68],
          [0.34, 0.016, light, 0.97],
          [0.62, 0.032, 0xffcd73, 1.41],
          [0.883, 0.097, 0xff985b, 1.26],
          [0.942, 0.131, cream, 1.34],
          [0.963, 0.128, bronze, 0.9],
          [0.987, 0.137, gold, 1.29],
          [1, 0.106, brass, 0.86],
          [1, 0.023, walnut, 0.75],
        ]) {
          const edge = [];
          for (let j = 0; j <= count; j++) {
            const u = (j * 2) / count - 1,
              a = u * 1.228;
            const rib = sin((j * PI) / 6) ** 2;
            const r = t * (1.034 - 0.292 * u * u + 0.078 * rib);
            edge.push(
              point(
                -0.878 * r * sin(a),
                r * cos(a),
                dz + 0.155 * t * u * u + (0.038 + 0.062 * sin(PI * t)) * rib,
                c,
                value * (0.68 + 0.53 * rib),
              ),
            );
          }
          if (last) join(last, edge, false);
          last = edge;
        }
        // A spun collar, with a pearl seated inside the aperture.
        lathe(
          0,
          0.206,
          0.133,
          [
            [0.303, -0.106, bronze],
            [0.31, -0.018, brass],
            [0.292, 0.043, butter],
            [0.267, 0.067, gold],
            [0.239, 0.029, bronze],
            [0.195, 0.01, walnut],
          ],
          22,
          true,
          0.86,
        );
        bead(0, 0.228, 0.222, 0.232, 0.228, 0.201, light, 16);
        bead(0.062, 0.314, 0.393, 0.077, 0.054, 0.023, foam);
        for (const s of sides) {
          bead(0.247 * s, 0.081, 0.156, 0.11, 0.093, 0.089, brass);
          bead(0.319 * s, 0.147, 0.149, 0.071, 0.064, 0.068, butter);
        }
      },
      pitch,
      0,
      0,
      size,
    );
  }

  function crest() {
    // A watch-glass over the enamel badge. Give the two colours a shared
    // convex face, but split vertices at the navy equator for a sharp edge.
    lathe(
      0,
      0,
      0,
      [
        [0, -0.306, ink],
        [0.927, -0.269, plum],
        [1.052, -0.199, wine],
        [1.082, -0.074, ruby],
        [1.069, 0.032, coral],
        [1.027, 0.071, wine],
        [0.982, 0.086, ink],
      ],
      56,
    );
    lathe(
      0,
      0,
      0,
      [
        [1.012, 0.061, bronze],
        [0.981, 0.121, butter],
        [0.941, 0.142, gold],
        [0.892, 0.135, brass],
        [0.875, 0.123, bronze],
        [0.858, 0.16, butter],
        [0.835, 0.149, brass],
      ],
      64,
      true,
    );
    lathe(
      0,
      0,
      0,
      [
        [0.846, 0.138, night],
        [0.821, 0.173, ink],
        [0, 0.19, ink],
      ],
      48,
    );
    for (let j = 0; j < 12; j++) {
      const a = ((j + 0.5) * tau) / 12;
      bead(0.933 * cos(a), 0.933 * sin(a), 0.142, 0.033, 0.033, 0.024, butter, 6);
    }
    for (const s of sides) {
      let last;
      for (const [r, depth, upper, lower] of [
        [0.763, 0.174, wine, 0x94b9c8],
        [0.737, 0.215, ruby, 0xdee7d7],
        [0.672, 0.257, coral, cream],
        [0.54, 0.305, 0xff3630, pearl],
        [0.282, 0.347, ruby, pearl],
      ]) {
        const strip = [],
          a0 = Math.asin(0.06 / r);
        for (let i = 0; i <= 24; i++) {
          const a = (s === 1 ? 0 : PI) + a0 + ((PI - 2 * a0) * i) / 24;
          strip.push(
            point(r * cos(a), r * sin(a), depth, s === 1 ? upper : lower, 0.94 + 0.21 * cos(a - 0.644)),
          );
        }
        if (last) join(last, strip, false);
        last = strip;
      }
      at(
        0,
        0,
        0,
        () => {
          const a = [],
            b = [];
          for (const [u, z] of [
            [0.24, 0.353],
            [0.527, 0.315],
            [0.667, 0.267],
            [0.764, 0.189],
          ]) {
            a.push(point(u, -0.067, z, ink));
            b.push(point(u, 0.067, z, night));
          }
          join(a, b, false);
        },
        0,
        0,
        s === 1 ? 0 : PI,
      );
    }
    lathe(
      0,
      0,
      0.329,
      [
        [0.337, -0.02, ink],
        [0.341, 0.045, ink],
        [0.303, 0.086, night],
        [0.251, 0.087, ink],
        [0.222, 0.104, gold],
        [0.213, 0.137, cream],
        [0.167, 0.169, pearl],
        [0, 0.184, foam],
      ],
      36,
    );
    stroke(
      [
        [0.119, 0.589, 0.21],
        [0.227, 0.557],
        [0.337, 0.492, 0.51],
        [0.388, 0.448, 0.12],
      ],
      0.307,
      0.069,
      0xffd3aa,
      0xff9c6c,
    );
    glint(0.471, 0.393, 0.313, 0.091);
    glint(-0.727, -0.597, 0.174, 0.076);
  }

  // Glazed wave finials stand on the shared cornice. Roll a tapering
  // section into a volute, with a warm foot and a translucent green lip.
  function breaker(s) {
    let last;
    for (let j = 0; j <= 32; j++) {
      const t = j / 32,
        a = -0.5 * PI + t * 2.61 * PI;
      const r = 0.54 * (1 - t) + 0.065;
      const x = r * cos(a) - 0.887 * (1 - t) ** 6;
      const y = 0.59 + r * sin(a);
      const w = (0.173 - 0.129 * t) * min(1, 0.25 + 9 * t);
      const row = [];
      for (const [k, depth, c] of [
        [-1, -0.12, night],
        [-1, 0.13, cobalt],
        [-0.61, 0.223, pool],
        [0.24, 0.25, blue],
        [0.69, 0.212, ice],
        [0.94, 0.16, pearl],
        [1, 0.155, brass],
        [1, -0.12, bronze],
      ]) {
        row.push(
          point(
            s * (x + k * w * cos(a)),
            y + k * w * sin(a),
            depth * (1 - 0.54 * t),
            c,
            0.87 + 0.22 * sin(a) + 0.17 * t,
          ),
        );
      }
      if (s < 0) row.reverse();
      if (last) join(last, row);
      else join([point(s * x, y, 0, night)], row);
      last = row;
    }
    // The pearl encloses the narrow end of the scroll.
    bead(0, 0.59, 0.113, 0.137, 0.137, 0.128, light, 12);
  }

  function canopy() {
    panel(cx, 2.358, 0.983, 6.064, 1.911, 0.414, 0.339, wine, plum);
    panel(cx, 2.441, 1.033, 5.968, 1.641, 0.379, 0.158, ruby, coral);
    panel(cx, 2.605, 1.116, 5.36, 1.047, 0.423, 0.144, brass, bronze);
    panel(cx, 2.605, 1.164, 5.231, 0.925, 0.387, 0.106, night, teal);
    // The heartbeat passes behind the crest and resolves in a pearl at
    // either end. The nurse remains visible beneath it on the open tile.
    for (const s of sides) {
      const x = cx + 2.565 * s;
      const pulse = [
        [0.715, 0],
        [1.126, 0],
        [1.21, 0.11],
        [1.323, -0.182],
        [1.487, 0.305],
        [1.609, -0.154],
        [1.693, 0.071],
        [1.789, 0],
        [2.066, 0],
      ];
      const path = pulse.map(([u, v]) => [cx + s * u, 2.606 + s * v]);
      stroke(path, 1.173, 0.092, sea);
      stroke(path, 1.181, 0.062, foam);
      bead(cx + s * 2.066, 2.606, 1.183, 0.071, 0.071, 0.043, light);
      at(
        x,
        0,
        0.964,
        () => {
          lathe(
            0,
            0,
            0,
            [
              [0.336, 0.024, ink],
              [0.351, 0.201, blue],
              [0.33, 0.254, butter],
              [0.315, 0.315, bronze],
              [0.283, 0.374, cream],
              [0.246, 1.166, 0xffb451],
              [0.253, 2.224, cream],
              [0.308, 2.311, bronze],
              [0.321, 2.36, butter],
              [0.316, 2.433, brass],
              [0.291, 2.488, night],
              [0.196, 2.716, blue],
            ],
            18,
          );
        },
        -half,
      );
      panel(x, 1.742, 1.262, 0.22, 1.181, 0.099, 0.133, brass, bronze);
      panel(x, 1.755, 1.286, 0.133, 1.049, 0.064, 0.056, blue, night);
      panel(x, 2.528, 1.389, 0.562, 0.478, 0.208, 0.376, gold, night);
    }
    // A rolled red cornice with gold piping around the blue enamel.
    at(
      cx,
      3.25,
      0.456,
      () => {
        panel(0, 0, 0.036, 6.144, 1.225, 0.526, 0.211, night, plum);
        panel(0, 0, 0.123, 6.291, 1.314, 0.532, 0.142, brass, cream);
        panel(0, 0, 0.307, 6.37, 1.373, 0.561, 0.23, coral, ruby);
        panel(0, 0, 0.419, 6.207, 1.283, 0.521, 0.17, ruby, wine);
        panel(0, 0, 0.447, 5.95, 1.038, 0.458, 0.081, butter, brass);
        panel(0, 0, 0.474, 5.843, 0.941, 0.414, 0.053, cobalt, night);
        for (const s of sides) {
          for (const [i, c] of [blue, pool, cream].entries()) {
            const wave = [];
            for (let j = 0; j <= 24; j++) {
              const t = j / 24;
              wave.push([
                s * (0.298 + t * (2.338 - 0.112 * i)),
                -0.21 + 0.142 * i + 0.109 * sin(2.46 * PI * t - 0.31 * i),
                0.07 + sin(t * PI),
              ]);
            }
            stroke(wave, 0.485, 0.135 - 0.036 * i, c);
          }
          glint(s * 2.62, 0.033, 0.488, 0.136);
          glint(s * 2.378, 0.207, 0.488, 0.052);
        }
      },
      -half,
    );
    for (const s of sides) {
      const x = cx + 3.915 * s;
      at(
        x,
        3.55,
        0.204,
        () => {
          lathe(
            0,
            0,
            0,
            [
              [0.473, 0, walnut],
              [0.496, 0.067, bronze],
              [0.471, 0.105, butter],
              [0.412, 0.125, brass],
              [0.382, 0.116, teal],
              [0, 0.137, night],
            ],
            20,
            true,
            0.64,
          );
        },
        -half,
      );
      at(x, 3.585, 0.319, () => breaker(s), -0.61);
    }
    for (const s of sides) shell(cx + 2.565 * s, 2.405, 1.551, 1.034, -0.39);
    at(cx, 3.225, 1.503, crest, -0.562);
    finish("Pearl sconces and brass clinic crest");
  }

  function reception() {
    // Spun brass bezels around the two beacons. Leave the working surface
    // between them, especially the exchange tray at x=7, unobstructed.
    for (const s of sides) {
      at(
        cx + 2.5 * s,
        0.986,
        3,
        () => {
          lathe(
            0,
            0,
            0,
            [
              [0.397, 0, walnut],
              [0.387, 0.017, bronze],
              [0.374, 0.036, butter],
              [0.352, 0.043, brass],
              [0.343, 0.071, bronze],
              [0.327, 0.094, gold],
              [0.299, 0.102, butter],
              [0.265, 0.091, bronze],
            ],
            32,
            true,
          );
        },
        -half,
      );
    }
    // The four small drawer pulls follow the fascia of the shared counter.
    for (let j = 0; j < 4; j++) {
      const x = 4.55 + 1.297 * j;
      lathe(
        x,
        0.475,
        3.457,
        [
          [0.279, -0.018, plum],
          [0.27, 0.021, bronze],
          [0.243, 0.047, gold],
          [0.211, 0.051, butter],
          [0.184, 0.043, brass],
          [0, 0.062, gold],
        ],
        18,
        true,
        0.303,
      );
    }
    finish("Brass beacon collars and drawer pulls");
  }

  // Flush cloisonné in the four-by-four aisle motif. A split veneer on
  // each compass point catches the light like two facets of mother-of-pearl.
  function compass() {
    const rings = [
      [1.746, 0, walnut],
      [1.717, 0, bronze],
      [1.689, 0, gold],
      [1.642, 0, brass],
      [1.621, 0, cream],
      [1.603, 0, night],
      [1.56, 0, cobalt],
      [1.438, 0, teal],
      [1.421, 0, night],
      [1.402, 0, butter],
      [1.368, 0, brass],
      [1.349, 0, bronze],
      [1.321, 0, walnut],
      [0, 0, walnut],
    ];
    lathe(0, 0, 0, rings, 96);
    for (let i = 0; i < 32; i++) {
      const a = (i * tau) / 32;
      at(
        0,
        0,
        0.003,
        () => {
          if (i % 4) {
            const w = i % 2 ? 0.012 : 0.024;
            stroke(
              [
                [1.46, 0],
                [1.56, 0],
              ],
              0,
              w,
              i % 2 ? pool : butter,
            );
          } else {
            const p = point(1.374, 0, 0, brass),
              q = point(i % 8 ? 1.658 : 1.731, 0, 0, pearl);
            const top = point(1.502, 0.104, 0, cream),
              base = point(1.502, -0.104, 0, bronze);
            indices.push(p, q, top, p, base, q);
          }
        },
        0,
        0,
        a,
      );
    }
    // Two crescents with a real gap for the dark equator.
    for (const s of sides) {
      let last;
      for (const [r, c, k] of [
        [1.286, s > 0 ? wine : 0xe29458, 0.97],
        [1.249, s > 0 ? coral : cream, 1.07],
        [1.183, s > 0 ? 0xff8d51 : butter, 1],
        [1.156, s > 0 ? 0xe7422e : pearl, 0.91],
        [0.361, s > 0 ? 0xff7036 : cream, 1.02],
      ]) {
        const row = [],
          start = Math.asin(0.077 / r);
        for (let i = 0; i <= 40; i++) {
          const a = (s > 0 ? 0 : PI) + start + ((PI - start * 2) * i) / 40;
          row.push(
            point(r * cos(a), r * sin(a), 0.003, c, k * (0.96 + 0.117 * cos(a - 0.5) + 0.012 * cos(a * 24))),
          );
        }
        if (last) join(last, row, false);
        last = row;
      }
    }
    lathe(
      0,
      0,
      0.006,
      [
        [0.458, 0, walnut],
        [0.413, 0, walnut],
        [0.387, 0, butter],
        [0.334, 0, brass],
        [0.297, 0, bronze],
        [0.27, 0, cream],
        [0, 0, pearl],
      ],
      40,
    );

    // Tapered breakers curl back into the ring. Sample the crest, trough
    // and tip together so the foamy edge follows the blue glass perfectly.
    for (const s of sides) {
      const controls = [
        [1.832, 0.616, 0.028],
        [1.905, 0.176, 0.48],
        [2.112, -0.218, 0.916],
        [2.483, -0.351, 0.956],
        [2.796, -0.201, 0.61],
        [2.976, -0.04, 0.031],
      ];
      const curve = new T.CatmullRomCurve3(controls.map(([x, y, w]) => new T.Vector3(s * x, y, w)));
      const path = curve.getPoints(28).map((v) => v.toArray());
      stroke(path, 0, 0.512, bronze, brass);
      stroke(path, 0.003, 0.421, s === 1 ? pool : cobalt, s === 1 ? cobalt : pool);
      stroke(
        path.map(([x, y, w]) => [x, y - 0.093 * w, w]),
        0.006,
        0.045,
        pool,
      );
      const foamTip = [];
      for (let i = 0; i <= 31; i++) {
        const t = i / 31,
          a = -1.83 + 6.28 * t,
          r = 0.447 - 0.382 * t;
        const width = (0.994 - 0.917 * t) * (0.039 + 0.961 * T.MathUtils.smoothstep(t, 0, 0.19));
        foamTip.push([s * (2.39 + r * cos(a)), 0.111 + r * sin(a), width]);
      }
      stroke(foamTip, 0.009, 0.294, s > 0 ? sea : cobalt, s > 0 ? cobalt : sea);
      stroke(foamTip, 0.012, 0.135, s > 0 ? ice : pool, s > 0 ? pool : ice);
      for (const [u, v, r] of [
        [2.84, 0.423, 0.071],
        [3.043, 0.514, 0.036],
        [2.68, 0.621, 0.048],
        [2.284, -0.677, 0.062],
        [2.09, -0.832, 0.037],
      ]) {
        lathe(
          s * u,
          v,
          0.003,
          [
            [r, 0, bronze],
            [r * 0.63, 0, butter],
            [0, 0, cream],
          ],
          10,
        );
      }
      for (const dy of [-1, 1]) {
        const line = [];
        for (let i = 0; i <= 16; i++) {
          const t = i / 16,
            a = 0.207 + t * 0.716;
          line.push([s * 1.86 * cos(a), dy * 1.86 * sin(a), 0.081 + sin(t * PI)]);
        }
        stroke(line, 0, 0.061, brass, bronze);
      }
    }
  }

  // All six seats are traversable. The Boy, Maniac and Lady start on three
  // of them. The fourth occupant depends on the contest flag.
  function cushion(x, z, red) {
    at(
      x,
      0,
      z,
      () => {
        let last;
        for (const [w, h, c, k] of [
          [0.881, 0.002, walnut, 0.65],
          [0.828, 0.004, bronze, 0.93],
          [0.802, 0.006, gold, 1.02],
          [0.766, 0.007, cream, 1.15],
          [0.726, 0.009, red ? wine : brass, 0.91],
          [0.664, 0.013, red ? coral : gold, 1.03],
          [0.514, 0.014, red ? 0xff7759 : 0xffda43, 0.97],
        ]) {
          const row = corners(w, 0.951 * w, 0.301 * w, 4, (u, v, a) =>
            point(u, v, h, c, k * (0.94 + 0.225 * cos(a - 0.65))),
          );
          if (last) join(last, row);
          last = row;
        }
        join(last, [point(0, 0, 0.011, red ? ruby : 0xf99b30)]);
        for (const s of sides)
          for (const t of sides)
            lathe(
              s * 0.147,
              t * 0.133,
              0.016,
              [
                [0.046, 0, red ? wine : bronze],
                [0.021, 0, red ? ruby : brass],
                [0, 0, butter],
              ],
              8,
            );
      },
      -half,
    );
  }

  function lobby() {
    at(cx, 0.003, 5.777, compass, -half);
    for (let z = 0; z < map.height; z++)
      for (let x = 0; x < map.width; x++) {
        const tile = map.tile(x, z);
        if (tile === 0x226 || tile === 0x234) cushion(x, z, tile === 0x226);
      }
    finish("Tide compass, wave marquetry and piped cushions");

    const south = map.height - 1;
    for (const warp of map.warps)
      if (warp.z === south) {
        const s = Math.sign(warp.x - cx);
        shell(cx + s * 1.307, 0.447, south + 0.874, 0.554, -0.897);
      }
    finish("Shell lights at the two door leaves");
  }

  // Bake coloured contact shade at the foot of the table, the desk, the
  // stair comb and both planter rails. Keep the board-to-board grain.
  function bounce() {
    const floor = root.getObjectByName("Maple floor • window light and contact shadows");
    const { position, color } = floor.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        z = position.getZ(i);
      const edge = max(0, min(x + 0.52, map.width - 0.48 - x, map.height - 0.42 - z));
      const rail = exp(-1.81 * edge);
      const desk = hypot(max(0, abs(x - cx) - 2.655), max(0, z - 3.29));
      const table = hypot(max(0, abs(x - 11.51) - 0.735), max(0, abs(z - 6.5) - 0.717));
      const stair = hypot(max(0, x - 1.194), max(0, abs(z - 6) - 0.436));
      const shade = 0.37 * exp(-2.79 * min(desk, table, stair)) + 0.285 * rail;
      const u = x + 0.55 * (z - 1);
      const shaft =
        exp(-0.23 * (z - 1)) *
        T.MathUtils.smoothstep(u, -0.36, 0.09) *
        (1 - T.MathUtils.smoothstep(u, 3.077, 3.49)) *
        (0.63 + 0.36 * cos(5.5 * (u - 1.47)));
      const k = 1 - shade + 0.27 * shaft;
      color.setXYZ(
        i,
        color.getX(i) * k,
        color.getY(i) * (0.939 * k + 0.066 * shaft),
        color.getZ(i) * (0.63 + 0.52 * k + 0.34 * shaft + 0.14 * rail),
      );
    }

    // Carry the pearl light down the jambs and across the workstation.
    // Small additive highlights keep the warm bounce visible on navy parts.
    for (const m of root.children) {
      if (!m.isMesh || m.material !== material || m.geometry === floor.geometry) continue;
      const { position: pos, color: rgb, normal: n } = m.geometry.attributes;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          y = pos.getY(i),
          z = pos.getZ(i);
        if (y <= 0.05 || z > 3.6 || rgb.getX(i) > 1.8) continue;
        const u = 2.565 - abs(x - cx),
          v = 2.678 - y,
          w = 1.664 - z;
        const d = u * u + v * v + w * w;
        if (d > 4.84 || d < 0.084) continue;
        const cosTheta = (u * Math.sign(x - cx) * n.getX(i) + v * n.getY(i) + w * n.getZ(i)) / Math.sqrt(d);
        const k = (0.19 + 0.81 * max(0, cosTheta)) * exp(-1.14 * d);
        rgb.setXYZ(i, rgb.getX(i) + 0.443 * k, rgb.getY(i) + 0.171 * k, rgb.getZ(i) + 0.034 * k);
      }
    }
  }

  harbor();
  canopy();
  reception();
  lobby();
  bounce();
}
