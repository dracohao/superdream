import center from "./center.mjs";

export const name = "Fallarbor Town Pokémon Center 1F";
export const indoor = true;
// Nurse, girl by the journal, expert by the guides, Lanette at the PC.
// The cartridge hides Lanette after the introduction.
export const actors = { 1: 4, 2: 1, 3: 2, 4: 4 };

export default function fallarbor(brush) {
  const { T, root, map, random } = brush;
  const { PI, cos, sin, exp, abs, max, min } = Math,
    tau = 2 * PI;
  const wine = 0x83273d,
    plum = 0x472844,
    umber = 0x71363a,
    copper = 0xbc5733;
  const brass = 0xe99137,
    honey = 0xffc557,
    silk = 0xffe49c,
    pearl = 0xfffae1;
  const ember = 0xed4829,
    peach = 0xff8a49,
    ruby = 0xc9233c,
    coral = 0xff6952;
  const ink = 0x19344d,
    enamel = 0x166675,
    jade = 0x18a69d,
    mint = 0x76eed1;
  const ice = 0xcffff0,
    iris = 0x664383,
    lilac = 0xfab6cc;

  // Same LAYOUT_POKEMON_CENTER_1F as Oldale, including the two-tile
  // threshold, west escalator, open nurse bay and public storage terminal.
  center(brush, {
    view: "ash",
    enamel,
    lining: mint,
    bloom: 0xff9973,
    sky: peach,
    hills: iris,
    roof: 0xc93338,
  });
  const material = root.getObjectByName("Window • ash").material;
  const positions = [],
    colors = [],
    normals = [],
    indices = [];
  const frame = new T.Matrix4(),
    axes = new T.Matrix3();
  const v = new T.Vector3(),
    n = new T.Vector3();
  const tint = new T.Color(),
    high = new T.Color();
  function place(x, y, z, draw, pitch = 0, roll = 0, yaw = 0) {
    const parent = frame.clone();
    frame.makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    frame.setPosition(x, y, z).premultiply(parent);
    draw();
    frame.copy(parent);
  }
  function add(g, base, highlight) {
    const start = positions.length / 3;
    const { position, normal, color } = g.attributes;
    axes.getNormalMatrix(frame);
    if (highlight) {
      g.computeBoundingBox();
      high.set(highlight);
    }
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i);
      n.fromBufferAttribute(normal, i).applyMatrix3(axes).normalize();
      if (color) tint.fromBufferAttribute(color, i);
      else {
        tint.set(base);
        if (highlight) {
          const { min, max } = g.boundingBox;
          tint.lerp(high, (v.y - min.y) / (max.y - min.y));
        }
      }
      v.applyMatrix4(frame);
      positions.push(v.x, v.y, v.z);
      normals.push(n.x, n.y, n.z);
      const k = 0.91 + 0.09 * n.y + 0.05 * n.z;
      colors.push(tint.r * k, tint.g * k, tint.b * (0.15 + 0.85 * k));
    }
    if (g.index) for (const i of g.index.array) indices.push(start + i);
    else for (let i = 0; i < position.count; i++) indices.push(start + i);
  }
  function finish(label, replace) {
    if (replace) {
      const old = root.getObjectByName(replace);
      old.removeFromParent();
      old.geometry.dispose();
    }
    const g = new T.BufferGeometry();
    for (const [key, data] of Object.entries({ position: positions, normal: normals, color: colors })) {
      g.setAttribute(key, new T.Float32BufferAttribute(data, 3));
      data.length = 0;
    }
    g.setIndex(indices.splice(0));
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }

  // Indexed sections for the blown glass. Keep the seam welded so that
  // the curved highlights survive the field packer's normal quantisation.
  function surface(rows, cols, sample, closed = false) {
    const xyz = [],
      rgb = [],
      faces = [];
    let last;
    for (let j = 0; j < rows; j++) {
      // Each open cut comes to a single point at either end. Tiny strips
      // across a tip would collapse at the packer's 1/768 tile resolution.
      const tip = !closed && (j === 0 || j === rows - 1);
      const row = [];
      for (let i = 0; i < (tip ? 1 : cols); i++) {
        const [x, y, z, c, light = 1] = sample(j, i);
        row.push(xyz.length / 3);
        xyz.push(x, y, z);
        tint.set(c).multiplyScalar(light).toArray(rgb, rgb.length);
      }
      if (last)
        for (let i = closed ? 0 : 1; i < cols; i++) {
          const k = (i + cols - 1) % cols;
          if (last.length > 1) faces.push(last[k], last[i], row[i] ?? row[0]);
          if (!tip) faces.push(last[k] ?? last[0], row[i], row[k]);
        }
      last = row;
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(faces);
    g.computeVertexNormals();
    add(g);
  }
  function turned(profile, count = 16, flutes = 0) {
    surface(
      profile.length,
      count,
      (j, i) => {
        const [y, radius, c, gain = 1] = profile[j];
        const a = (tau * i) / count,
          rib = flutes ? cos(a * flutes) : 0;
        const r = radius * (1 + 0.046 * rib);
        return [r * sin(a), y, r * cos(a), c, gain * (1 + 0.18 * rib)];
      },
      true,
    );
  }
  const oval = (x, y, z, w, h, d, c, top, steps = 10) =>
    add(new T.SphereGeometry(1, steps, 6).scale(w, h, d).translate(x, y, z), c, top);
  function wire(points, r, c, top, steps = 12) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    add(new T.TubeGeometry(path, steps, r, 6), c, top);
  }
  function pane(points, z, c, top, steps = 8) {
    const s = new T.Shape();
    s.moveTo(...points[0]);
    for (const p of points.slice(1)) {
      if (p.length === 2) s.lineTo(...p);
      else if (p.length === 4) s.quadraticCurveTo(...p);
      else s.bezierCurveTo(...p);
    }
    add(new T.ShapeGeometry(s, steps).translate(0, 0, z), c, top);
  }
  function roundel(x, y, z, inner, outer, c, top, start = 0, span = tau, count = 48) {
    const g = inner
      ? new T.RingGeometry(inner, outer, count, 1, start, span)
      : new T.CircleGeometry(outer, count, start, span);
    add(g.translate(x, y, z), c, top);
  }
  function star(x, y, z, r, c) {
    const p = 0.23 * r;
    pane(
      [
        [x, y + r],
        [x + p, y + p],
        [x + 0.78 * r, y],
        [x + p, y - p],
        [x, y - r],
        [x - p, y - p],
        [x - 0.78 * r, y],
        [x - p, y + p],
      ],
      z,
      c,
      pearl,
    );
  }
  function panel(x, y, z, w, h, r, c, top) {
    const l = x - w / 2,
      a = y - h / 2,
      b = a + h,
      u = l + w;
    pane(
      [
        [l + r, a],
        [u - r, a],
        [u, a, u, a + r],
        [u, b - r],
        [u, b, u - r, b],
        [l + r, b],
        [l, b, l, b - r],
        [l, a + r],
        [l, a, l + r, a],
      ],
      z,
      c,
      top,
      r < 0.05 ? 2 : 5,
    );
  }

  // Running from root to tip, each strip crosses a copper bezel, the
  // coloured body, a streak of milk glass and the opposite gold lip.
  // Use the same cuts for raised crest feathers and nearly flush veneers.
  const lagoon = [ink, enamel, jade, ice, mint];
  const fire = [wine, ruby, ember, pearl, honey];
  const amethyst = [plum, iris, 0xc16197, pearl, lilac];
  function feather(side, points, width, z, relief, palette, sweep = 0) {
    const curve = new T.CubicBezierCurve(...points.map(([x, y]) => new T.Vector2(side * x, y)));
    const [dark, shade, body, glint, lip] = palette;
    const cut = [
      [-1, 0, umber],
      [-0.89, 0.26, honey],
      [-0.77, 0.22, dark],
      [-0.48, 0.61, shade],
      [0.12, 0.97, body],
      [0.34, 1, glint],
      [0.42, 0.97, lip],
      [0.77, 0.35, body],
      [0.86, 0.33, brass],
      [1, 0, silk],
    ];
    const sections = 16;
    surface(sections + 1, cut.length, (j, i) => {
      const t = j / sections,
        p = curve.getPoint(t),
        d = curve.getTangent(t);
      const [s, h, c] = cut[side > 0 ? i : cut.length - i - 1];
      const swell = sin(PI * t) ** 0.84 * (1.3 - 0.6 * t);
      const a = side * width * s * swell;
      return [
        p.x + a * d.y,
        p.y - a * d.x,
        z + relief * h * swell + sweep * t,
        j === sections ? honey : c,
        0.6 + 0.54 * t + 0.32 * sin(PI * t),
      ];
    });
  }

  function seal() {
    for (const s of [-1, 1]) {
      feather(
        s,
        [
          [1.43, 0.09],
          [1.88, 0.64],
          [1.97, 0.63],
          [2.23, 1.195],
        ],
        0.155,
        0.002,
        0.001,
        amethyst,
      );
      feather(
        s,
        [
          [1.415, -0.201],
          [1.731, -0.773],
          [2.367, -0.584],
          [2.678, -0.869],
        ],
        0.19,
        0.002,
        0.001,
        fire,
      );
      feather(
        s,
        [
          [1.422, 0],
          [1.834, 0.508],
          [2.56, 0.173],
          [2.947, 0.714],
        ],
        0.265,
        0.004,
        0.001,
        fire,
      );
      feather(
        s,
        [
          [1.427, 0.21],
          [2.021, -0.53],
          [2.657, 0.245],
          [2.991, -0.375],
        ],
        0.232,
        0.006,
        0.001,
        lagoon,
      );
      star(s * 2.448, 0.776, 0.006, 0.131, brass);
      star(s * 2.103, -0.942, 0.006, 0.094, copper);
      for (const a of [0.82, 1.08, 1.31]) {
        const x = s * 1.898 * cos(a);
        roundel(x, -1.9 * sin(a), 0.004, 0, 0.079 - 0.033 * a, copper, honey, 0, tau, 10);
      }
    }
    // Alternate cut stones and jade along the rim of the floor emblem.
    let radius = 1.801;
    for (const [r, c, top] of [
      [1.75, umber, copper],
      [1.684, brass, silk],
      [1.462, ink, enamel],
      [1.406, brass, honey],
      [1.342, silk, pearl],
      [1.252, umber, wine],
    ]) {
      roundel(0, 0, 0.01, r, radius, c, top, 0, tau, 80);
      radius = r;
    }
    for (let i = 0; i < 24; i++) {
      place(
        0,
        0,
        0,
        () => {
          if (i % 3 === 0) {
            pane(
              [
                [1.458, 0],
                [1.578, 0.168],
                [1.69, 0],
                [1.578, -0.168],
              ],
              0.012,
              brass,
              silk,
            );
            pane(
              [
                [1.51, 0],
                [1.578, 0.091],
                [1.638, 0],
                [1.578, -0.091],
              ],
              0.014,
              ruby,
              peach,
            );
          } else {
            roundel(0, 0, 0.012, 1.549, 1.604, jade, mint, -0.081, 0.162, 4);
          }
        },
        0,
        (i * tau) / 24,
      );
    }
    roundel(0, 0, 0.004, 0, 1.252, ruby, coral, 0, PI, 40);
    roundel(0, 0, 0.004, 0, 1.252, 0xffc687, pearl, PI, PI, 40);
    roundel(0, 0, 0.006, 1.111, 1.19, peach, silk, 1.684, 1.147, 20);
    roundel(0, 0, 0.006, 1.154, 1.197, copper, peach, 0.218, 0.743, 14);
    roundel(0, 0, 0.006, 1.118, 1.163, silk, pearl, PI + 0.303, 2.39, 32);
    panel(0, 0, 0.008, 2.524, 0.153, 0.026, umber, wine);
    roundel(0, 0, 0.01, 0.326, 0.464, umber, wine);
    roundel(0, 0, 0.01, 0.264, 0.326, brass, silk);
    roundel(0, 0, 0.01, 0, 0.264, silk, pearl);
    star(0, 0, 0.012, 0.212, copper);
  }
  function floor() {
    place(6.5, 0, 5.72, seal, -PI / 2);
    // These seat graphics are walkable. Both the girl and the expert
    // start on them, so keep the piping and embroidery at sole height.
    for (let z = 0; z < map.height; z++)
      for (let x = 0; x < map.width; x++) {
        const tile = map.tile(x, z);
        if (tile !== 0x226 && tile !== 0x234) continue;
        place(
          x,
          0,
          z,
          () => {
            const red = tile === 0x226;
            panel(0, 0, 0.002, 0.845, 0.803, 0.247, umber, brass);
            panel(0, 0, 0.004, 0.79, 0.751, 0.226, honey, pearl);
            panel(0, 0, 0.006, 0.718, 0.682, 0.198, red ? wine : ink, red ? coral : jade);
            star(0, 0, 0.009, 0.224, red ? honey : mint);
            for (const u of [-0.219, 0.219])
              for (const v of [-0.197, 0.197]) roundel(u, v, 0.009, 0, 0.031, silk, pearl, 0, tau, 8);
          },
          -PI / 2,
        );
      }
    finish("Ash glass • flame marquetry and stitched seats", "Marquetry • sun seal and quilted seats");
  }

  // Fluted amber bulbs held in fired clay and a separate scalloped
  // glass cup. The meridians pinch in again under the brass finial.
  function lantern() {
    turned(
      [
        [0, 0.29, plum],
        [0.046, 0.386, wine],
        [0.102, 0.398, copper],
        [0.125, 0.38, honey],
        [0.15, 0.308, brass],
        [0.19, 0.275, ink],
        [0.264, 0.344, jade],
        [0.314, 0.382, mint],
      ],
      20,
    );
    turned(
      [
        [0.261, 0.274, ruby],
        [0.341, 0.364, ember, 1.45],
        [0.49, 0.404, peach, 1.83],
        [0.66, 0.38, silk, 2.18],
        [0.773, 0.322, honey, 1.93],
        [0.859, 0.237, peach, 1.62],
        [0.941, 0.132, ember, 1.38],
        [0.991, 0.077, ruby],
      ],
      32,
      8,
    );
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * tau) / 8;
      const edge = (h, r) => [sin(a) * r, h, cos(a) * r];
      wire(
        [
          edge(0.309, 0.343),
          edge(0.49, 0.397),
          edge(0.66, 0.374),
          edge(0.774, 0.318),
          edge(0.86, 0.235),
          edge(0.948, 0.127),
        ],
        0.016,
        copper,
        honey,
        9,
      );
    }
    surface(
      5,
      40,
      (j, i) => {
        const a = (i * tau) / 40,
          scallop = (0.5 + 0.5 * cos(a * 8)) ** 1.4;
        const [r, y, c] = [
          [0.324, 0.204, ink],
          [0.409, 0.29, enamel],
          [0.425, 0.337 + 0.136 * scallop, jade],
          [0.436, 0.37 + 0.136 * scallop, silk],
          [0.372, 0.351 + 0.129 * scallop, brass],
        ][j];
        return [r * sin(a), y, r * cos(a), c, 0.76 + 0.55 * scallop];
      },
      true,
    );
    turned([
      [0.888, 0.168, wine],
      [0.914, 0.212, brass],
      [0.948, 0.213, honey],
      [0.964, 0.134, ink],
      [1.013, 0.112, enamel],
      [1.057, 0.068, jade],
      [1.082, 0.036, mint],
    ]);
    oval(0, 1.095, 0, 0.071, 0.09, 0.071, brass, pearl);
    oval(-0.081, 0.724, 0.368, 0.046, 0.049, 0.024, silk, pearl);
  }

  function crown() {
    for (const s of [-1, 1]) {
      place(6.5 + s * 2.296, 3.858, 0.518, lantern);
      // The badge is aligned to the nurse, half a tile east of the aisle.
      // Shape the fans individually to clear the pulse trace and both lamps.
      place(
        6.963,
        3.081,
        1.357,
        () => {
          const span = s < 0 ? 1.55 : 1.09;
          const fan = (points) => points.map(([x, y]) => [0.8 + span * x, y]);
          feather(
            s,
            fan([
              [0, 0.204],
              [0.216, 0.572],
              [0.388, 0.68],
              [0.498, 1.046],
            ]),
            0.148,
            0.052,
            0.11,
            lagoon,
            0.16,
          );
          feather(
            s,
            fan([
              [0, 0.096],
              [0.229, 0.544],
              [0.668, 0.386],
              [0.93, 0.799],
            ]),
            0.204,
            0.127,
            0.125,
            fire,
            0.18,
          );
          feather(
            s,
            fan([
              [0, -0.15],
              [0.274, 0.169],
              [0.647, 0.005],
              [1.076, 0.433],
            ]),
            0.182,
            0.202,
            0.13,
            lagoon,
            0.19,
          );
        },
        -0.302,
      );
    }
    finish("Fallarbor • fluted kiln lanterns and glass crest");
  }

  function threshold() {
    // Low ribbed shades over the two entrance bulbs. Keep the full width
    // of the south-facing warp pair open between the turned feet.
    for (const x of [5.217, 7.783]) {
      place(x, 0.352, 8.684, () => {
        turned(
          [
            [0, 0.181, ink],
            [0.043, 0.203, enamel],
            [0.065, 0.211, jade],
            [0.084, 0.212, honey],
            [0.102, 0.184, brass],
          ],
          16,
        );
        turned(
          [
            [0.079, 0.18, ruby],
            [0.133, 0.215, ember, 1.44],
            [0.225, 0.201, honey, 1.98],
            [0.279, 0.156, silk, 2.12],
            [0.315, 0.091, peach, 1.63],
            [0.327, 0.058, ember],
          ],
          24,
          6,
        );
        turned(
          [
            [0.284, 0.138, wine],
            [0.311, 0.148, honey],
            [0.337, 0.102, enamel],
            [0.364, 0.062, jade],
            [0.377, 0.03, mint],
          ],
          12,
        );
        oval(0, 0.388, 0, 0.046, 0.048, 0.046, brass, pearl, 8);
      });
    }
    finish("Exit • amber glass nightlights");
  }

  function window() {
    // A recessed landscape in coloured glass behind the travel guides.
    // Run one continuous brass bead around the soft corners of the rebate.
    const moulding = [
      [0.655, 0.314, umber],
      [0.869, 0.314, copper],
      [0.905, 0.28, honey],
      [0.933, 0.225, pearl],
      [0.954, 0.201, brass],
      [0.956, 0.157, ink],
      [0.985, 0.13, honey],
      [0.968, 0.109, copper],
      [0.731, 0.109, wine],
    ];
    surface(
      moulding.length,
      32,
      (j, i) => {
        const [z, r, c] = moulding[j];
        const corner = Math.floor(i / 8),
          a = ((corner + (i % 8) / 7) * PI) / 2;
        return [
          1.52 + (corner === 0 || corner === 3 ? 1.565 : -1.565) + r * cos(a),
          2.04 + (corner < 2 ? 0.724 : -0.724) + r * sin(a),
          z,
          c,
        ];
      },
      true,
    );
    panel(1.52, 2.04, 0.742, 3.475, 1.787, 0.21, 0xff993a, 0x906398);
    pane(
      [
        [-0.16, 1.35],
        [3.204, 1.35],
        [3.204, 2.33],
        [2.61, 2.241, 1.684, 2.794, -0.16, 2.657],
      ],
      0.749,
      honey,
      0xff8864,
    );
    const sun = 0.725;
    roundel(sun, 2.31, 0.758, 0.447, 0.467, honey, silk);
    roundel(sun, 2.31, 0.762, 0.357, 0.386, silk, pearl);
    roundel(sun, 2.31, 0.765, 0, 0.308, honey, new T.Color(pearl).multiplyScalar(1.8));
    for (const [x, y, w] of [
      [0.148, 2.426, 0.514],
      [1.27, 2.186, 0.366],
      [2.779, 2.613, 0.289],
    ]) {
      pane(
        [
          [x - w * 0.55, y],
          [x - w * 0.18, y + 0.107, x + w, y + 0.035],
          [x + w * 0.44, y - 0.055, x - w * 0.55, y],
        ],
        0.771,
        honey,
        pearl,
      );
    }
    pane(
      [
        [-0.16, 1.319],
        [3.197, 1.319],
        [3.197, 2.267],
        [2.881, 2.176],
        [2.691, 2.242],
        [1.702, 1.783],
        [0.805, 2.054],
        [0.354, 1.966],
        [-0.16, 2.19],
      ],
      0.78,
      0xbb504e,
      0xe48376,
    );

    // A ribbon of ash blows west across the sun. The bright lower edge
    // stays visible through the gaps between the overlapping curls.
    // The upper rebate hides the top of the sky from the field camera.
    // Roll the plume sideways just above the crater, into the sunset.
    pane(
      [
        [1.935, 2.375],
        [1.83, 2.532, 1.699, 2.357, 1.551, 2.491],
        [1.33, 2.425, 1.313, 2.627, 0.962, 2.572],
        [1.229, 2.745, 1.362, 2.584, 1.479, 2.682],
        [1.574, 2.778, 1.704, 2.731, 1.763, 2.66],
        [1.925, 2.706, 2.108, 2.574, 2.065, 2.371],
      ],
      0.791,
      0xd48389,
      0x604875,
    );
    pane(
      [
        [1.122, 2.586],
        [1.387, 2.622, 1.381, 2.443, 1.56, 2.51],
        [1.689, 2.387, 1.893, 2.561, 1.97, 2.394],
        [1.837, 2.481, 1.7, 2.338, 1.546, 2.465],
        [1.36, 2.406, 1.333, 2.568, 1.122, 2.586],
      ],
      0.807,
      0xffbd77,
      pearl,
    );
    pane(
      [
        [0.238, 1.511],
        [1.088, 1.916],
        [1.449, 2.013],
        [1.895, 2.426],
        [2.159, 2.407],
        [2.531, 2.034],
        [2.848, 1.901],
        [3.19, 1.779],
        [3.19, 1.41],
      ],
      0.843,
      0x374269,
      iris,
    );
    pane(
      [
        [0.238, 1.511],
        [1.088, 1.916],
        [1.449, 2.013],
        [1.895, 2.426],
        [2.075, 2.412],
        [1.893, 2.192],
        [1.935, 2.104],
        [1.489, 1.649],
        [1.598, 1.94],
      ],
      0.848,
      0x97476b,
      peach,
    );
    pane(
      [
        [1.231, 1.926],
        [1.449, 2.013],
        [1.895, 2.426],
        [2.159, 2.407],
        [2.222, 2.339],
        [1.902, 2.368],
        [1.511, 2.008],
      ],
      0.854,
      coral,
      silk,
    );
    pane(
      [
        [2.151, 2.371],
        [2.463, 2.017],
        [2.941, 1.772],
        [2.47, 1.9],
      ],
      0.856,
      iris,
      copper,
    );
    // Wind-scoured ribs split the lit slope and the violet lee.
    pane(
      [
        [1.972, 2.347],
        [1.641, 1.953],
        [1.733, 2.13],
        [1.417, 1.965],
        [1.718, 2.19],
      ],
      0.859,
      wine,
      silk,
    );
    pane(
      [
        [2.061, 2.328],
        [2.179, 2.164],
        [2.189, 2.221],
        [2.536, 1.93],
        [2.279, 2.068],
        [2.32, 1.954],
      ],
      0.862,
      0x36456b,
      lilac,
    );
    for (const [z, y, c, top] of [
      [0.868, 1.808, enamel, 0x55919a],
      [0.891, 1.666, ink, jade],
    ]) {
      const hill = [
        [-0.165, 1.276],
        [3.19, 1.276],
      ];
      for (let i = 10; i >= 0; i--) {
        const x = -0.165 + 0.3355 * i;
        const h = y + 0.149 * cos(i * 0.81 + 4 * y) + 0.095 * random();
        hill.push(i === 10 ? [x, h] : [x + 0.19, h + 0.153, x, h]);
      }
      pane(hill, z, c, top);
    }
    for (let i = 0; i < 16; i++) {
      const x = 0.036 + i * 0.198,
        y = 1.531 + 0.119 * sin(x * 4) + random() * 0.094;
      // Group the existing crowns into low banks. Ash catches on the
      // windward shoulder, leaving the undersides in green glass.
      const h = 0.146 + 0.111 * random(),
        w = 0.124 + 0.082 * sin(i * 1.94) ** 2;
      const rise = h * (0.72 + 0.23 * cos(i * 1.37));
      const crown = new T.SphereGeometry(1, 8, 6);
      const pos = crown.attributes.position,
        rgb = [];
      const leaf = new T.Color(i % 3 ? 0x5cb473 : 0xc6cb60);
      const ash = new T.Color(0xffdab6);
      for (let j = 0; j < pos.count; j++) {
        const up = pos.getY(j),
          wind = up - 0.32 * pos.getX(j);
        const dust = max(0, wind - 0.63 + 0.28 * cos(i * 1.23));
        tint
          .set(ink)
          .lerp(leaf, 0.45 + 0.42 * up)
          .lerp(ash, dust);
        rgb.push(tint.r, tint.g, tint.b);
      }
      crown.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
      add(crown.scale(w, rise, 0.065).translate(x, y, 0.902));
    }
    for (const [x, y, r] of [
      [0.273, 2.657, 0.073],
      [1.135, 2.401, 0.055],
      [1.529, 2.277, 0.069],
      [2.457, 2.513, 0.062],
      [2.837, 2.322, 0.097],
    ])
      star(x, y, 0.909, r, silk);
    // Side panes and solder lines. Keep the crater and the sun unobstructed.
    for (const s of [-1, 1]) {
      const x = 1.52 + 1.65 * s;
      wire(
        [
          [x, 1.844, 0.949],
          [x - s * 0.223, 2.034, 0.949],
          [x - s * 0.193, 2.517, 0.949],
          [x - s * 0.453, 2.857, 0.949],
        ],
        0.023,
        enamel,
        honey,
      );
      wire(
        [
          [x, 2.339, 0.956],
          [x - s * 0.124, 2.534, 0.956],
          [x - s * 0.453, 2.857, 0.956],
        ],
        0.021,
        brass,
        silk,
      );
      for (const y of [1.46, 2.627]) oval(x + s * 0.103, y, 0.975, 0.062, 0.088, 0.043, ink, mint);
    }
    add(new T.BoxGeometry(2.176, 0.083, 0.604).translate(2.423, 1.361, 1.142), copper, honey);
    wire(
      [
        [1.363, 1.381, 1.423],
        [2.43, 1.381, 1.423],
        [3.478, 1.381, 1.423],
      ],
      0.035,
      brass,
      silk,
      3,
    );
    finish("West window • ash drifting from Mt. Chimney", "Window • ash");
  }

  function atlas() {
    // Extend the north road to the foothills on the shared route relief.
    const x = 11.134,
      y = 2.453;
    wire(
      [
        [10.852, 2.251, 1.069],
        [10.865, y, 1.069],
        [x, y, 1.069],
        [11.587, y, 1.069],
        [11.606, 2.253, 1.069],
      ],
      0.022,
      silk,
      pearl,
    );
    roundel(x, y, 1.087, 0, 0.133, ink, enamel, 0, tau, 20);
    roundel(x, y, 1.095, 0, 0.108, honey, pearl, 0, tau, 20);
    oval(x, y, 1.124, 0.079, 0.078, 0.059, ruby, coral);
    oval(x - 0.026, y + 0.032, 1.175, 0.018, 0.015, 0.012, pearl);

    // A hanging mobile in the narrow bay above Lanette's terminal.
    // All three drops hang behind the keyboard and clear the display.
    place(9.981, 2.837, 0.974, () => {
      wire(
        [
          [0, 0.312, -0.206],
          [0, 0.19, 0],
          [0, 0, 0],
        ],
        0.023,
        brass,
        umber,
        6,
      );
      turned(
        [
          [-0.081, 0.296, copper],
          [-0.068, 0.306, silk],
          [-0.035, 0.268, enamel],
          [0.035, 0.161, jade],
          [0.07, 0.045, honey],
        ],
        12,
      );
      oval(0, 0.074, 0, 0.056, 0.068, 0.056, copper, silk);
      for (const s of [-1, 0, 1]) {
        const drop = s === 0 ? 0.593 : 0.36 + 0.072 * s;
        place(0.197 * s, -drop, s ? 0 : 0.078, () => {
          turned(
            [
              [-0.17, 0.016, s ? iris : wine],
              [-0.101, 0.084, s ? enamel : ember],
              [-0.046, 0.095, s ? jade : peach],
              [0.047, 0.062, s ? mint : silk],
              [0.121, 0.019, pearl],
              [0.146, 0.034, brass],
              [0.164, 0.016, honey],
            ],
            10,
          );
          oval(-0.033, 0.003, 0.068, 0.014, 0.041, 0.015, pearl);
          wire(
            [
              [0, 0.156, 0],
              [0, drop - 0.05, 0],
            ],
            0.01,
            honey,
            copper,
            2,
          );
        });
      }
    });
    finish("Fallarbor • atlas pin and blown glass mobile");
  }

  function readingRoom() {
    // A blue ash-glass flute with a flared bell and a row of dark bores,
    // resting across the guidebooks opposite the girl's seat at (10,6).
    place(
      11.146,
      1.017,
      6.089,
      () => {
        turned(
          [
            [-0.333, 0.012, ink],
            [-0.333, 0.042, mint],
            [-0.295, 0.044, enamel],
            [-0.277, 0.051, honey],
            [-0.253, 0.051, silk],
            [-0.248, 0.047, ink],
            [-0.232, 0.047, 0x2072bb],
            [0.151, 0.064, 0x37cdfb],
            [0.176, 0.07, enamel],
            [0.204, 0.077, brass],
            [0.22, 0.079, honey],
            [0.242, 0.072, enamel],
            [0.302, 0.105, 0x3fbde8],
            [0.323, 0.101, ice],
            [0.329, 0.077, mint],
            [0.317, 0.063, ink],
            [0.242, 0.026, plum],
          ],
          12,
        );
        for (let i = 0; i < 5; i++)
          oval(0, -0.171 + i * 0.067, 0.047 + i * 0.003, 0.019, 0.021, 0.007, ink, undefined, 6);
      },
      -PI / 2 + 0.041,
      -PI / 2,
      0.361,
    );
    finish("Reading room • blue flute");
  }

  // The field pack keeps linear RGB and normals. Bake the furnace colours
  // into the surfaces that receive light, including the joints between
  // boards. Leave the dark contact shading from the centre intact.
  function firelight() {
    const maple = root.getObjectByName("Maple floor • window light and contact shadows");
    const dusk = new T.Color(1.67, 0.54, 0.87);
    for (const mesh of root.children) {
      const { position, color, normal } = mesh.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          y = position.getY(i),
          z = position.getZ(i);
        const dx = abs(x - 6.5);
        tint.fromBufferAttribute(color, i);
        if (y < -0.87) {
          // A dusk surround picking up the warm reflections at the cutaway.
          tint.multiply(dusk);
        } else if (mesh === maple) {
          const edge = min(1, 0.25 * max(0, dx - 2.9) + 0.078 * (z - 5) ** 2);
          const bay = exp(-0.71 * (dx - 1.56) ** 2 - 1.83 * (z - 3.867) ** 2);
          const counter = exp(-2.91 * (z - 3.7) ** 2 - 0.01 * dx ** 4);
          const entrance = exp(-2.44 * (dx - 1.3) ** 2 - 1.277 * (z - 8.43) ** 2);
          const flare = exp(-0.93 * (x + 0.526 * z - 2.83) ** 2 - 0.174 * (z - 2.73) ** 2);
          const light = 0.28 * bay + 0.42 * counter + 0.55 * entrance + 0.39 * flare;
          tint.r *= 0.923 - 0.217 * edge + light;
          tint.g *= 0.724 - 0.324 * edge + light * 0.815;
          tint.b *= 0.64 + 0.056 * edge + light * 0.122;
        } else {
          // Four low counter lights, the hot glass above, and the low
          // lamps set into the rail. Use the same pools on adjoining parts.
          const lantern = exp(-1.56 * ((dx - 2.296) ** 2 + (z - 0.518) ** 2 + (y - 4.46) ** 2));
          const slot = exp(-5 * (z - 3.512) ** 2 - 7 * (y - 0.48) ** 2 - 0.015 * dx ** 4);
          const rail =
            exp(-2.8 * (z - 8.68) ** 2 - 2 * (y - 0.505) ** 2) *
            (exp(-3.3 * (dx - 1.283) ** 2) + exp(-3.3 * (dx - 6.621) ** 2));
          const bounce = (0.74 + 0.26 * normal.getY(i)) * (0.965 * lantern + 0.42 * slot + 0.63 * rail);
          const shade = 0.12 * max(0, 1 - y) + 0.063 * max(0, dx - 4);
          tint.r *= 1 - shade + bounce;
          tint.g *= 0.951 - shade + 0.61 * bounce;
          tint.b *= 0.96 - 0.38 * shade;
          tint.r += 0.159 * bounce;
          tint.g += 0.045 * bounce;
        }
        color.setXYZ(i, tint.r, tint.g, tint.b);
      }
    }
  }

  firelight();
  floor();
  crown();
  threshold();
  window();
  atlas();
  readingRoom();
}
