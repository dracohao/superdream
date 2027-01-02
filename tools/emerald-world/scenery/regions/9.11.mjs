import center from "./center.mjs";

export const name = "Slateport City Pokémon Center 1F";
export const indoor = true;
// The nurse, sailor and woman are live object events. These are the town
// fallbacks when the field renderer has no rig for the current graphics ID.
export const actors = { 1: 4, 2: 2, 3: 7 };

export default function slateport(brush) {
  const { T, root, random } = brush;
  const { PI, sin, cos, hypot } = Math,
    tau = 2 * PI;
  const navy = 0x153c60,
    enamel = 0x126992,
    turquoise = 0x12afb6,
    mint = 0x79e5d6;
  const oak = 0x96512e,
    brass = 0xf6ac43,
    gold = 0xffd66b,
    linen = 0xffe9b2;
  const white = 0xfffbe4,
    red = 0xe53835,
    coral = 0xff6942,
    wine = 0x91263b;
  const town = {
    view: "harbor",
    enamel,
    lining: mint,
    bloom: 0xff7d79,
    sky: 0x68d8f6,
    hills: 0x428da3,
    roof: 0xcd353d,
  };

  // LAYOUT_POKEMON_CENTER_1F supplies the walking plane, terminals, desk,
  // seating and both landings. Swap just the inland view above the guides.
  center(brush, town);
  root.getObjectByName("Window • " + town.view).removeFromParent();

  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74 });
  const positions = [],
    normals = [],
    colors = [],
    indices = [];
  const color = new T.Color();
  function point(c, x, y, z, nx = 0, ny = 0, nz = 1, light = 1) {
    const i = positions.length / 3,
      len = hypot(nx, ny, nz);
    positions.push(x, y, z);
    normals.push(nx / len, ny / len, nz / len);
    color.set(c);
    const k = light * (0.86 + (0.14 * ny) / len + (0.045 * nz) / len);
    colors.push(color.r * k, color.g * k, color.b * (0.15 + 0.85 * k));
    return i;
  }
  function quad(a, b, c, d) {
    indices.push(a, b, c, a, c, d);
  }
  function finish(label) {
    const g = new T.BufferGeometry();
    for (const [key, data] of Object.entries({ position: positions, normal: normals, color: colors }))
      g.setAttribute(key, new T.Float32BufferAttribute(data, 3));
    g.setIndex(indices);
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    positions.length = normals.length = colors.length = indices.length = 0;
  }
  // Keep the small turned pieces in the same spatial batch as their mounts.
  function add(c, x, y, z, g) {
    const { position: p, normal: n } = g.attributes,
      base = positions.length / 3;
    for (let i = 0; i < p.count; i++)
      point(c, x + p.getX(i), y + p.getY(i), z + p.getZ(i), n.getX(i), n.getY(i), n.getZ(i));
    for (const i of g.index.array) indices.push(base + i);
  }
  const ball = (c, x, y, z, r, h = r, d = r, segments = 8) =>
    add(c, x, y, z, new T.SphereGeometry(1, segments, 5).scale(r, h, d));
  const spindle = (c, x, y, z, r, h, bottom = r, segments = 12) =>
    add(c, x, y, z, new T.CylinderGeometry(r, bottom, h, segments));
  function line(c, radius, points, steps = points.length * 2) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    add(c, 0, 0, 0, new T.TubeGeometry(path, steps, radius, 5));
  }

  // A ship's window with a rolled brass lip. Rings run counterclockwise
  // around the glass. Inset the seascape between the lip and the backboard.
  function frame() {
    let last;
    for (const [inset, z, c, tilt] of [
      [0, 0.67, oak, 1],
      [0, 0.869, oak, 1],
      [0.036, 0.947, brass, 0.55],
      [0.077, 0.974, gold, 0],
      [0.098, 0.957, navy, 0],
      [0.182, 0.957, enamel, 0],
      [0.194, 0.982, gold, 0],
      [0.223, 0.968, brass, -0.54],
      [0.23, 0.75, oak, -1],
    ]) {
      const row = [];
      for (let i = 0; i < 4; i++) {
        const x = 1.52 + (i === 0 || i === 3 ? 1.45 : -1.45);
        const y = 2.04 + (i < 2 ? 0.594 : -0.594);
        for (let j = 0; j <= 6; j++) {
          const a = ((i + j / 6) * PI) / 2,
            u = cos(a),
            v = sin(a);
          // Broad reflected streaks turn across the rolled brass corners.
          const sheen =
            c === gold || c === brass ? 0.77 + 0.69 * Math.pow(Math.abs(0.81 * u - 0.586 * v), 6) : 1;
          row.push(
            point(
              c,
              x + (0.443 - inset) * u,
              y + (0.443 - inset) * v,
              z,
              u * tilt,
              v * tilt,
              1 - Math.abs(tilt),
              sheen,
            ),
          );
        }
      }
      if (last)
        for (let i = 0; i < row.length; i++) {
          const j = (i + 1) % row.length;
          quad(last[i], last[j], row[j], row[i]);
        }
      last = row;
    }
    for (const s of [-1, 1]) {
      for (let i = -2; i <= 2; i++)
        ball(linen, 1.52 + i * 0.699, 2.04 + s * 0.896, 0.96, 0.035, 0.035, 0.023);
      for (const y of [1.508, 2.04, 2.572]) ball(linen, 1.52 + s * 1.754, y, 0.96, 0.035, 0.035, 0.023);
    }
    // The sill supports the globe and stack of tide books on the shared case.
    add(oak, 2.418, 1.355, 1.134, new T.BoxGeometry(2.194, 0.11, 0.606));
    add(brass, 2.418, 1.392, 1.437, new T.BoxGeometry(2.181, 0.03, 0.022));
  }

  // Layers of cut relief. The sails bow out of the plane of the window.
  function harbor() {
    // Only the front of the beaten metal is visible through the glass.
    function relief(c, x, y, z, w, h, depth, count = 12) {
      const mid = point(c, x, y, z + depth, 0, 0, 1, 1.1);
      for (let i = 0; i < count; i++) {
        const a = (i * tau) / count,
          u = cos(a),
          v = sin(a);
        const edge = point(c, x + w * u, y + h * v, z, 0.3 * u, 0.45 * v, 1, 0.91 + 0.15 * v);
        indices.push(mid, edge, i + 1 === count ? mid + 1 : edge + 1);
      }
    }
    function band(z, low, high, bottom, top) {
      quad(
        point(bottom, -0.162, low, z),
        point(bottom, 3.202, low, z),
        point(top, 3.202, high, z),
        point(top, -0.162, high, z),
      );
    }
    function ridge(z, base, c, outline) {
      let last;
      for (const [x, y] of outline) {
        const a = point(c, x, base, z, 0, 0, 1, 0.73);
        point(c, x, y, z, 0, 0.15, 1, 1.21);
        if (last !== undefined) quad(last, a, a + 1, last + 1);
        last = a;
      }
    }
    band(0.757, 1.2, 1.994, turquoise, 0x2882b0);
    band(0.757, 1.994, 2.341, 0xffefa5, 0xadeade);
    band(0.757, 2.341, 2.877, 0xadeade, town.sky);
    relief(0xfff597, 0.712, 2.449, 0.781, 0.291, 0.291, 0.017, 24);
    for (const [x, y, w] of [
      [0.391, 2.345, 0.39],
      [1.142, 2.681, 0.389],
      [2.77, 2.53, 0.322],
    ]) {
      relief(white, x, y, 0.806, w, 0.047, 0.012);
      relief(white, x + w * 0.25, y + 0.04, 0.808, w * 0.46, 0.077, 0.012);
    }
    ridge(0.82, 1.995, town.hills, [
      [-0.16, 2.231],
      [0.36, 2.25],
      [0.76, 2.147],
      [0.96, 2.173],
      [1.32, 2.091],
      [1.62, 2.028],
      [2.19, 2.082],
      [2.56, 2.235],
      [2.97, 2.297],
      [3.2, 2.214],
    ]);
    for (const side of [-1, 1]) {
      const x = 1.52 + side * 1.665;
      for (let i = 0; i < 6; i++) {
        const h = 0.172 - i * 0.021;
        relief(
          i % 2 ? 0x74b547 : 0x297664,
          x - side * 0.152 * i,
          1.99,
          0.837,
          0.181,
          h + 0.068 * random(),
          0.012,
        );
      }
    }
    band(0.856, 1.213, 1.998, 0x39cdbf, 0x386e9e);
    // A broken reflection on the swells, broadening toward the viewer.
    // Thin the old stippling without changing the downstream random stream.
    for (let i = 0; i < 32; i++) {
      const x = 0.034 + random() * 2.947,
        y = 1.337 + random() * 0.636;
      const w = 0.041 + 0.135 * random();
      if (i % 3 === 0 && x > 1.14) relief(mint, x, y, 0.897, w, 0.012, 0.008, 6);
    }
    for (const [j, [level, swell, phase]] of [
      [1.919, 0.029, 0.8],
      [1.812, 0.043, 2.4],
      [1.673, 0.063, 4.1],
      [1.492, 0.087, 1.7],
    ].entries()) {
      const z = 0.862 + 0.008 * j;
      for (let i = 0; i <= 48; i++) {
        const x = -0.162 + (3.364 * i) / 48,
          a = x * (7.9 - j * 0.91) + phase;
        const y = level + swell * (sin(a) + 0.26 * sin(2 * a + 0.7));
        const offset = (x - 0.712 + 0.086 * cos(phase)) / (0.12 + 0.056 * j);
        const sun = Math.exp(-offset * offset);
        const crest = 0.5 + 0.5 * cos(a - 0.8);
        const tint = new T.Color(0x399eb1).lerp(new T.Color(mint), crest).lerp(new T.Color(linen), sun);
        const k = point(j < 2 ? enamel : 0x45efd1, x, Math.max(1.217, y - 0.34), z);
        point(
          new T.Color(j < 2 ? 0x2584ad : 0x16b5bd).lerp(new T.Color(gold), sun),
          x,
          y - 0.012 - 0.023 * sun,
          z,
          0,
          0.2,
          1,
        );
        point(tint, x, y, z + 0.006, 0, 0.48, 1, 0.79 + 0.32 * crest + 0.49 * sun);
        if (i) {
          quad(k - 3, k, k + 1, k - 2);
          quad(k - 2, k + 1, k + 2, k - 1);
        }
      }
    }
    for (const [x, y, w] of [
      [0.654, 1.953, 0.142],
      [0.759, 1.867, 0.184],
      [0.628, 1.763, 0.097],
      [0.819, 1.623, 0.137],
      [0.582, 1.488, 0.163],
    ])
      relief(linen, x, y, 0.905, w, 0.013, 0.006, 6);
    for (const [x, y, w] of [
      [1.025, 2.429, 0.122],
      [1.327, 2.526, 0.095],
      [2.807, 2.383, 0.091],
    ]) {
      const wing = (u, v) => point(navy, x + w * u, y + w * (v + 0.116 * u), 0.866);
      const chest = wing(0, -0.57),
        back = wing(0, -0.245);
      for (const s of [-1, 1]) {
        const tip = wing(s, -0.084),
          low = wing(s * 0.44, -0.188),
          high = wing(s * 0.44, 0.126);
        if (s > 0) indices.push(chest, low, back, back, low, high, low, tip, high);
        else indices.push(chest, back, low, back, high, low, low, high, tip);
      }
    }
    const mast = 1.984;
    line(
      oak,
      0.021,
      [
        [mast, 1.78, 0.881],
        [mast, 2.752, 0.881],
      ],
      1,
    );
    indices.push(
      point(red, mast, 2.76, 0.914),
      point(red, 1.697, 2.703, 0.923),
      point(coral, mast, 2.637, 0.914),
    );
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const cloth = s > 0 ? white : i === 1 || i === 4 ? red : coral;
        const seam = s > 0 ? 0x8bc9d4 : wine;
        const sail = (u, v) => {
          const w = (0.021 + v * (s > 0 ? 0.519 : 0.427)) * u;
          const c = new T.Color(cloth).lerp(new T.Color(seam), 0.56 * u * u + 0.21 * v);
          return point(
            c,
            mast + s * (0.026 + w),
            (s > 0 ? 2.692 : 2.535) * (1 - v) + 1.879 * v + 0.029 * u,
            0.911 + 0.051 * sin(PI * u) * v,
            -s * 0.34 * cos(PI * u),
            0.23,
            1,
            1.02 + 0.23 * sin(PI * u),
          );
        };
        for (let j = 0; j < 4; j++) {
          const a = sail(j / 4, i / 6),
            b = sail((j + 1) / 4, i / 6);
          const d = sail(j / 4, (i + 1) / 6),
            e = sail((j + 1) / 4, (i + 1) / 6);
          if (s > 0) quad(a, d, e, b);
          else quad(a, b, e, d);
        }
      }
    }
    // A warm bound edge and a curved seam across the bellying canvas.
    line(
      linen,
      0.012,
      [
        [2.031, 2.721, 0.912],
        [2.55, 1.908, 0.912],
      ],
      1,
    );
    line(
      0xffdb98,
      0.009,
      [
        [2.01, 2.15, 0.916],
        [2.194, 2.165, 0.95],
        [2.377, 2.18, 0.916],
      ],
      6,
    );
    const keel = [
      [1.427, 1.843],
      [1.546, 1.688],
      [1.859, 1.648],
      [2.319, 1.669],
      [2.474, 1.739],
      [2.592, 1.87],
    ];
    for (let i = 1; i < keel.length - 1; i++)
      indices.push(
        point(navy, ...keel[0], 0.931),
        point(enamel, ...keel[i], 0.931),
        point(navy, ...keel[i + 1], 0.931),
      );
    line(gold, 0.028, [
      [1.423, 1.84, 0.937],
      [1.95, 1.82, 0.937],
      [2.593, 1.867, 0.937],
    ]);
    for (let i = 0; i < 4; i++) ball(linen, 1.721 + 0.172 * i, 1.755, 0.941, 0.027);
    relief(mint, 1.919, 1.661, 0.946, 0.564, 0.027, 0.013);
    relief(white, 2.366, 1.683, 0.947, 0.202, 0.026, 0.016);
    frame();
    finish("Harbor light • brass window and racing sloop");
  }

  // International signal flags, read from the west garden across the crest.
  // Sew each colour into the curved surface, including Oscar's diagonal seam
  // and the open swallowtail on Alpha.
  const blue = 0x135cb0,
    yellow = 0xffcf2b;
  function cloth(letter, u, v) {
    const square = Math.abs(u - 0.5) < 0.25 && Math.abs(v - 0.5) < 0.25;
    switch (letter) {
      case "S":
        return square ? blue : white;
      case "L":
        return u < 0.5 === v < 0.5 ? yellow : 0x25233c;
      case "A":
        return u < 0.5 ? white : blue;
      case "T":
        return u < 1 / 3 ? red : u < 2 / 3 ? white : blue;
      case "E":
        return v < 0.5 ? blue : red;
      case "P":
        return square ? white : blue;
      case "O":
        return v < u ? red : yellow;
      case "R":
        return Math.min(Math.abs(u - 0.5), Math.abs(v - 0.5)) < 0.1 ? yellow : red;
    }
  }
  function flags(word, left, right) {
    const width = right - left;
    function cord(t) {
      return [left + t * width, 4.406 - 0.952 * t * (1 - t), 1.169 + 0.101 * sin(t * PI)];
    }
    for (const [x, y, z] of [cord(0), cord(1)]) {
      const h = x < 1 || x > 12 ? 3.526 : 3.77;
      line(brass, 0.046, [
        [x, h, z - 0.375],
        [x, y - 0.07, z - 0.375],
        [x, y, z],
      ]);
      spindle(navy, x, h + 0.044, z - 0.375, 0.088, 0.099, 0.118);
      ball(gold, x, y, z, 0.083);
    }
    line(
      linen,
      0.026,
      Array.from({ length: 13 }, (_, i) => cord(i / 12)),
    );
    for (let i = 0; i < word.length; i++) {
      const letter = word[i],
        phase = i * 2.41;
      const cuts =
        letter === "R"
          ? [0, 0.2, 0.4, 0.6, 0.8, 1]
          : letter === "T"
            ? [0, 1 / 6, 1 / 3, 0.5, 2 / 3, 5 / 6, 1]
            : [0, 0.25, 0.5, 0.75, 1];
      function stitch(c, u, v) {
        const notch = letter === "A" ? Math.max(0, 1 - Math.abs(2 * v - 1)) * 0.33 : 0;
        const t = (i + 0.5) / word.length + ((u * (1 - notch) - 0.5) * 0.627) / width;
        const [x, y, z] = cord(t);
        const fold = u * 5.1 + phase + v * 0.67;
        return point(
          c,
          x + 0.048 * v * sin(phase),
          y - v * (0.492 + 0.052 * sin(fold)),
          z + v * (0.132 + 0.072 * cos(fold)),
          v * 0.556 * sin(fold),
          0.267,
          1,
          0.96 + 0.188 * cos(fold) - 0.16 * v,
        );
      }
      for (let j = 1; j < cuts.length; j++)
        for (let k = 1; k < cuts.length; k++) {
          const u = cuts[j - 1],
            w = cuts[j],
            v = cuts[k - 1],
            h = cuts[k];
          if (letter === "O" && j === k) {
            indices.push(
              stitch(red, u, v),
              stitch(red, w, h),
              stitch(red, w, v),
              stitch(yellow, u, v),
              stitch(yellow, u, h),
              stitch(yellow, w, h),
            );
          } else {
            const c = cloth(letter, (u + w) / 2, (v + h) / 2);
            quad(stitch(c, u, v), stitch(c, u, h), stitch(c, w, h), stitch(c, w, v));
          }
        }
    }
    finish("Dressed halyard • " + word);
  }

  // Seat the light in the south half of the planted bowl so the roof
  // clears the player on (12,5) even from the steep portrait camera.
  function lighthouse(x, z) {
    let y = 0.942;
    function course(c, h, foot, rim, sides) {
      spindle(c, x, y + h / 2, z, rim, h, foot, sides);
      y += h;
    }
    course(navy, 0.147, 0.178, 0.133);
    ball(enamel, x, y + 0.046, z + 0.125, 0.032, 0.039, 0.017);
    course(white, 0.086, 0.144, 0.127);
    course(red, 0.086, 0.127, 0.11);
    course(white, 0.086, 0.11, 0.093);
    course(navy, 0.042, 0.097, 0.149);
    course(brass, 0.019, 0.15, 0.15);
    course(0xfff490, 0.166, 0.09, 0.081, 8);
    for (let i = 0; i < 4; i++) {
      const a = (PI * (i + 0.5)) / 2;
      spindle(navy, x + 0.087 * cos(a), y - 0.083, z + 0.087 * sin(a), 0.011, 0.166, 0.011, 5);
    }
    course(wine, 0.023, 0.116, 0.116);
    course(red, 0.077, 0.116, 0.025);
    ball(gold, x, y + 0.009, z, 0.028);
    finish("Reading table • model harbor light");
  }

  function chart() {
    // The shared route diagram stops inland. Carry the road from Mauville
    // to the south coast and pick out the port with a red, brass-rimmed pin.
    const x = 11.606,
      y = 1.572;
    line(
      white,
      0.023,
      [
        [x, y, 1.074],
        [x, 1.912, 1.074],
      ],
      1,
    );
    ball(brass, x, y, 1.083, 0.12, 0.12, 0.035, 14);
    ball(red, x, y, 1.121, 0.084, 0.084, 0.058, 12);
    ball(linen, x + 0.025, y + 0.034, 1.171, 0.021);
    finish("Atlas • Slateport City");
  }

  // Book-matched waves around the floor seal. Keep even the raised flecks
  // below the .012 sole offset and well clear of the direction chevrons.
  function inlay(side) {
    const floor = (u, v, c, k = 1) => point(c, 6.5 + side * u, 0.005, 5.72 + v, 0, 1, 0, k);
    function ribbon(path, palette) {
      // Each sample gives the nib centre and half width. Split the sweep
      // lengthwise so the cut pieces share edges down to the tapered ends.
      const curve = new T.CatmullRomCurve3(path.map((a) => new T.Vector3(...a)));
      const n = palette.length;
      for (let i = 0; i <= path.length * 4; i++) {
        const t = i / (path.length * 4);
        const { x, y, z: width } = curve.getPoint(t);
        const tangent = curve.getTangent(t);
        const r = width / hypot(tangent.x, tangent.y);
        for (let j = 0; j < n; j++) {
          const d = r * ((2 * j) / (n - 1) - 1) * side;
          const a = floor(x + d * tangent.y, y - d * tangent.x, palette[side > 0 ? j : n - 1 - j]);
          if (i && j) quad(a - n - 1, a - 1, a, a - n);
        }
      }
    }
    function glint(u, v, w, h, c) {
      const a = floor(u - w, v, c, 0.68),
        b = floor(u, v - side * h, c, 1.23);
      const d = floor(u + w, v, c),
        e = floor(u, v + side * h, c, 0.79);
      quad(a, e, d, b);
    }
    ribbon(
      [
        [1.088, 1.635, 0.008],
        [1.536, 1.499, 0.081],
        [2.013, 1.376, 0.158],
        [2.395, 1.186, 0.199],
        [2.585, 0.96, 0.155],
        [2.754, 0.859, 0.111],
        [2.954, 0.945, 0.074],
        [2.959, 1.107, 0.052],
        [2.811, 1.153, 0.026],
        [2.764, 1.054, 0.013],
        [2.838, 1.027, 0.007],
      ],
      [enamel, turquoise, mint, white],
    );
    ribbon(
      [
        [1.347, 1.826, 0.008],
        [1.907, 1.697, 0.048],
        [2.37, 1.549, 0.061],
        [2.711, 1.346, 0.039],
        [2.947, 1.321, 0.007],
      ],
      [0xcb793b, brass, linen],
    );
    glint(2.751, 0.484, 0.088, 0.153, turquoise);
    glint(2.983, 0.616, 0.056, 0.09, brass);
    glint(1.859, -1.34, 0.081, 0.14, brass);
    glint(1.369, -1.807, 0.063, 0.089, turquoise);
    // A split compass needle aligned to the blue lozenge on the seal.
    for (const s of [-1, 1]) {
      const c = s < 0 ? enamel : turquoise;
      const a = floor(1.273, -1.273, c, 0.69),
        b = floor(1.743, -1.743, c, 1.23);
      const d = floor(1.427 + s * 0.119, -1.427 + s * 0.119, c);
      if (side * s > 0) indices.push(a, d, b);
      else indices.push(a, b, d);
    }
  }

  function lifebuoy(x) {
    // Double lashing around each canvas band and a slack grab line.
    const y = 0.466,
      z = 8.813,
      angle = -1.284;
    function at(a, r, lift = 0) {
      const v = sin(a) * r;
      return [x + cos(a) * r, y + v * cos(angle) - lift * sin(angle), z + v * sin(angle) + lift * cos(angle)];
    }
    add(navy, ...at(0, 0, -0.124), new T.CylinderGeometry(0.374, 0.398, 0.097, 28).rotateX(PI / 2 + angle));
    for (let i = 0; i < 4; i++) {
      const a = ((i + 0.5) * PI) / 2;
      for (const [c, start, arc, n] of [
        [white, a - 0.284, 0.568, 4],
        [coral, a + 0.284, PI / 2 - 0.568, 7],
      ])
        add(c, x, y, z, new T.TorusGeometry(0.275, 0.094, 8, n, arc).rotateZ(start).rotateX(angle));
      const rope = [];
      for (let j = 0; j <= 6; j++) {
        const k = j / 6;
        rope.push(at(a + (k * PI) / 2, 0.351 + 0.078 * sin(PI * k)));
      }
      line(gold, 0.019, rope, 8);
      for (const s of [-1, 1]) {
        const loop = [];
        for (let j = 0; j <= 6; j++) {
          const b = (j * PI) / 6;
          loop.push(at(a + s * 0.061, 0.275 + 0.098 * cos(b), 0.1 * sin(b)));
        }
        line(brass, 0.012, loop, 6);
      }
    }
    finish("Entrance rail • life ring");
  }

  harbor();
  flags("SLATE", 0.188, 5.736);
  flags("PORT", 8.186, 12.812);
  chart();
  lighthouse(11.917, 6.276);
  for (const side of [-1, 1]) inlay(side);
  finish("Compass points and sea glass");
  for (const side of [-1, 1]) lifebuoy(6.5 + side * 2.61);
}
