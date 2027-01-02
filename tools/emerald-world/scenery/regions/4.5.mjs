import center from "./center.mjs";

export const name = "Lavaridge Town Pokémon Center 1F";
export const indoor = true;
// Nurse, Youngster, Woman 3, Gentleman. The field supplies their poses and graphics.
export const actors = { 1: 4, 2: 3, 3: 7, 4: 8 };

const { PI, sin, cos, min, max, exp, abs, hypot } = Math;
const tau = 2 * PI,
  half = PI / 2,
  sides = [-1, 1];
const ink = 0x272a43,
  plum = 0x55263a,
  bark = 0x843835,
  cedar = 0xb95b32;
const maple = 0xe8964a,
  amber = 0xffc152,
  gold = 0xffdf81,
  rice = 0xfff1c8;
const wine = 0x932641,
  roof = 0xc9383e,
  coral = 0xff6041,
  blossom = 0xff7978;
const deep = 0x113e58,
  indigo = 0x254f83,
  jade = 0x107878,
  mint = 0x63d7bb;
const ice = 0xc1ffef,
  white = 0xfffbe1,
  moss = 0x558536,
  bamboo = 0xa9cf4e;

export default function lavaridge(brush) {
  const { T, root, map, random } = brush;
  const pick = (a) => a[Math.floor(random() * a.length)];
  const door = map.warps.find((w) => w.z === 1);

  // Same treatment bay, PC, atlas, escalator and lobby as the other centres.
  // Here 2b9 interrupts the north wall, between two solid changing-room bays.
  // Take out the whole bookcase bay, including the wall behind the shelves.
  // Give the common builder just the three usual landings so its stair
  // position is independent of the order of the two non-south warps.
  const main = { ...map, warps: map.warps.filter((w) => w !== door) };
  center(
    { ...brush, map: main },
    {
      view: "springs",
      enamel: jade,
      lining: mint,
      bloom: blossom,
      roof,
      sky: ice,
      hills: moss,
    },
  );
  const material = root.getObjectByName("Window • springs").material;
  for (const label of ["Window • springs", "Bookshelf • travel guides", "Cedar cornice • hanging gardens"]) {
    const part = root.getObjectByName(label);
    part.removeFromParent();
    part.geometry.dispose();
  }

  // The field packer groups by mesh centre. Keep the cutaway garden in its
  // own batches and retain hard edges on joinery, smooth normals on cloth.
  const position = [],
    normal = [],
    color = [],
    index = [];
  const tint = new T.Color(),
    shade = new T.Color(),
    target = new T.Color();
  const mix = (a, b, t) => shade.set(a).lerp(target.set(b), t);
  function point(x, y, z, dye, light = 1, nx = 0, ny = 0, nz = 0) {
    const i = position.length / 3;
    position.push(x, y, z);
    normal.push(nx, ny, nz);
    tint
      .set(dye)
      .multiplyScalar(light)
      .toArray(color, 3 * i);
    return i;
  }
  function quad(a, b, c, d) {
    index.push(a, b, c, a, c, d);
  }
  function finish(label) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    const n = g.attributes.normal;
    for (let j = 0; j < normal.length; j += 3) {
      const i = j / 3;
      if (normal[j] || normal[j + 1] || normal[j + 2]) n.setXYZ(i, normal[j], normal[j + 1], normal[j + 2]);
      const k = 0.86 + 0.14 * n.getY(i) + 0.045 * n.getZ(i);
      color[j] *= k;
      color[j + 1] *= k;
      color[j + 2] *= 0.15 + 0.85 * k;
    }
    g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    position.length = normal.length = color.length = index.length = 0;
  }
  // Traverse U then V. On a closed surface share the first column across the seam.
  function patch(cols, rows, sample, wrap = false) {
    const stride = wrap ? cols : cols + 1;
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i < stride; i++) {
        const a = point(...sample(i / cols, j / rows, i, j));
        const b = i === 0 ? a + cols - 1 : a - 1;
        if (j && (i || wrap)) quad(b - stride, a - stride, a, b);
      }
    }
  }
  function add(g, c, x, y, z, high = c) {
    const base = position.length / 3,
      { position: p, normal: n } = g.attributes;
    g.computeBoundingBox();
    const foot = g.boundingBox.min.y,
      range = g.boundingBox.max.y - foot || 1;
    const low = new T.Color(c),
      light = new T.Color(high);
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) - foot) / range;
      point(
        x + p.getX(i),
        y + p.getY(i),
        z + p.getZ(i),
        shade.lerpColors(low, light, t),
        0.74 + 0.32 * t,
        n.getX(i),
        n.getY(i),
        n.getZ(i),
      );
    }
    for (const i of g.index.array) index.push(base + i);
  }
  const box = new T.BoxGeometry();
  function bar(c, x, y, z, w, h, d, yaw = 0) {
    add(box.clone().scale(w, h, d).rotateY(yaw), c, x, y, z);
  }
  const sphere = new T.SphereGeometry(1, 8, 4);
  function bud(c, x, y, z, w, h, d, high = c, yaw = 0) {
    add(sphere.clone().scale(w, h, d).rotateY(yaw), c, x, y, z, high);
  }
  function drum(c, x, y, z, r, h, foot = r, high = c, count = 12) {
    add(new T.CylinderGeometry(r, foot, h, count), c, x, y, z, high);
  }
  function cord(c, r, knots, segments = knots.length * 2) {
    const path = new T.CatmullRomCurve3(knots.map((p) => new T.Vector3(...p)));
    add(new T.TubeGeometry(path, segments, r, 5), c, 0, 0, 0);
  }

  // Rounded corners, shallow bevel, dark heel and a separate top normal.
  function slab(c, x, y, z, w, h, d, radius = 0.08) {
    const r = min(radius, 0.48 * w, 0.48 * d),
      b = min(0.033, h * 0.38, r * 0.65);
    const count = r > 0.2 ? 5 : 3,
      size = count * 4;
    const first = position.length / 3;
    const profile = [
      [-h / 2, b, -1, 0.6],
      [-h / 2 + b, 0, 0, 0.76],
      [h / 2 - b, 0, 0, 1],
      [h / 2, b, 1, 1.1],
    ];
    patch(
      size,
      3,
      (u, v, i, j) => {
        const k = Math.floor(i / count),
          a = (k + (i % count) / (count - 1)) * half;
        const dx = (k < 2 ? 1 : -1) * (w / 2 - r),
          dz = (k === 0 || k === 3 ? 1 : -1) * (d / 2 - r);
        const [lift, inset, ny, light] = profile[j];
        return [
          x + dx + sin(a) * (r - inset),
          y + lift,
          z + dz + cos(a) * (r - inset),
          c,
          light,
          ny ? 0 : sin(a),
          ny,
          ny ? 0 : cos(a),
        ];
      },
      true,
    );
    const bottom = point(x, y - h / 2, z, c, 0.6, 0, -1, 0);
    const top = point(x, y + h / 2, z, c, 1.03, 0, 1, 0);
    for (let i = 0; i < size; i++) {
      const a = first + i,
        b = first + ((i + 1) % size);
      index.push(bottom, b, a, top, a + 3 * size, b + 3 * size);
    }
  }

  // Cupped leaves and camellias. Shade the folded throat beneath the petals.
  function spray(x, y, z, radius, flowers = 0) {
    const start = tau * random();
    for (let i = 0; i < 13; i++) {
      const a = start + 2.4 * i,
        dx = sin(a),
        dz = cos(a),
        t = i / 13;
      const len = radius * (1.01 - 0.57 * t) * (0.84 + 0.27 * random());
      const lift = radius * (1.29 * t - 0.34),
        width = radius * (0.135 + 0.103 * random());
      const c = pick(t < 0.5 ? [0x196153, 0x22754b, 0x439047] : [0x64aa38, 0x87c73b, bamboo]);
      patch(2, 3, (u, v) => {
        const w = width * (0.064 + sin(PI * v)),
          side = (1 - u * 2) * w;
        return [
          x + dx * v * len + dz * side,
          y + lift * v + 1.66 * radius * v * (1 - v) + (u === 0.5 ? w * 0.52 : 0),
          z + dz * v * len - dx * side,
          c,
          0.36 + v * 0.83 + (u === 0.5 ? 0.2 : 0),
        ];
      });
    }
    for (let i = 0; i < flowers; i++) {
      const a = start + i * 2.4,
        r = radius * (0.14 + 0.072 * random());
      const u = x + cos(a) * radius * 0.48,
        v = z + sin(a) * radius * 0.48;
      const h = y + radius * (0.58 + 0.13 * sin(i * 3.7));
      const c = i % 3 === 1 ? rice : blossom;
      for (let j = 0; j < 5; j++) {
        const b = a + (tau * j) / 5;
        patch(3, 2, (s, t) => {
          const l = r * (t * (0.91 + 0.32 * sin(s * PI)) + 0.06);
          const w = (0.5 - s) * r * (0.35 + sin(t * 2.34));
          return [
            u + sin(b) * l + cos(b) * w,
            h + t * t * r * 0.58 - cos(b) * l * 0.4,
            v + cos(b) * l - sin(b) * w,
            c,
            0.54 + t * 0.74,
          ];
        });
      }
      bud(amber, u, h + r * 0.35, v, r * 0.44, r * 0.4, r * 0.44, gold);
    }
  }

  // The east roof runs back into the standard pulse display. Clay tiles
  // turn up at the ends and overlap a deep red fascia with a gold reveal.
  function eaves(x, z, y, w, d) {
    slab(bark, x, y - 0.165, z, w - 0.19, 0.22, d - 0.19, 0.23);
    slab(rice, x, y - 0.055, z, w - 0.1, 0.117, d - 0.08, 0.22);
    slab(wine, x, y + 0.046, z, w, 0.153, d, 0.21);
    const count = Math.round(w / 0.331),
      pitch = (w - 0.12) / count;
    for (let i = 0; i < count; i++) {
      const u = x - w / 2 + 0.06 + (i + 0.5) * pitch;
      const lift = 0.091 * ((2 * (u - x)) / w) ** 6;
      bar(roof, u, y + 0.128 + lift * 0.5, z, pitch, 0.096 + lift, d - 0.084);
      // A swept clay lip over each round end. The oxblood glaze pools
      // in the valleys and thins to apricot across the raised shoulders.
      const warmth = 0.5 + 0.5 * cos(2.39 * i + x);
      patch(6, 6, (s, _, j, row) => {
        const crown = sin(PI * s),
          run = [0, 0.028, 0.072, 0.22, 0.53, 0.81, 1][row];
        const lip = [0.004, 0.039, 0.026, 0, 0, 0, 0][row];
        const glaze =
          row === 1
            ? 0xff9252
            : mix(0x89213b, 0xf34d32, (0.12 + 0.72 * crown + 0.16 * warmth) * (1 - 0.29 * run));
        return [
          u + (s - 0.5) * pitch,
          y + 0.18 + 0.097 * crown + lift + 0.148 * run * run - 0.013 * sin(PI * run) + lip,
          z + (0.494 - run) * d + 0.068 * crown * (1 - run) ** 4,
          glaze,
          0.77 + 0.25 * crown + 0.18 * run + (j === 2 ? 0.15 : 0),
        ];
      });
      add(
        new T.CylinderGeometry(0.121, 0.121, 0.093, 10).rotateX(half),
        wine,
        u,
        y + 0.15 + lift,
        z + 0.474 * d,
        roof,
      );
      bud(amber, u, y + 0.15 + lift, z + 0.507 * d + 0.028, 0.048, 0.048, 0.029, gold);
    }
  }
  function pillar(x, z, h) {
    slab(cedar, x, h / 2, z, 0.293, h, 0.381, 0.067);
    bar(maple, x, h / 2, z + 0.19, 0.143, h - 0.36, 0.027);
    for (const y of [0.186, h - 0.21]) {
      slab(plum, x, y, z, 0.389, 0.26, 0.457);
      slab(amber, x, y + 0.082, z, 0.407, 0.051, 0.469);
    }
  }
  function eastWall() {
    slab(cedar, 8.58, 1.55, 0.017, 10.84, 3.24, 1.131, 0.35);
    slab(0xffcb82, 8.53, 1.874, 0.425, 10.68, 2.64, 0.47, 0.127);
    for (const [y, c, h] of [
      [0.16, bark, 0.29],
      [0.716, maple, 0.167],
      [0.83, rice, 0.092],
      [3.02, bark, 0.22],
    ])
      bar(c, 8.474, y, 0.637, 10.381, h, 0.195);
    for (const x of [3.52, 9.48, 13.46]) pillar(x, 0.749, 3.22);
    eaves(11.847, 0.102, 3.24, 4.53, 1.426);
    slab(wine, 6.45, 3.16, -0.223, 6.06, 0.31, 0.774, 0.17);
    for (let i = 0; i < 6; i++)
      spray(13.694 - 0.428 * i, 3.555, 0.093 + 0.21 * sin(i), 0.548 - i * 0.029, i % 2 ? 2 : 3);
    // Mark the mountain spur west of the inland road on the pin map.
    cord(
      rice,
      0.019,
      [
        [11.606, 2.24, 1.095],
        [11.606, 2.354, 1.095],
        [11.32, 2.354, 1.095],
      ],
      4,
    );
    bud(amber, 11.32, 2.354, 1.107, 0.135, 0.135, 0.039, gold);
    bud(wine, 11.32, 2.354, 1.148, 0.092, 0.092, 0.072, coral);
    bud(white, 11.291, 2.396, 1.208, 0.026, 0.026, 0.013);
    finish("Lavaridge • clay eaves and Mt. Chimney pin");
  }

  // Three steam curls above a bowl. Trace the dye over the actual folds
  // of the indigo curtain, including the portion that rolls over the rail.
  function noren() {
    const left = -0.41,
      width = 1.383;
    function cloth(u, v, layer = 0) {
      const wave = sin(tau * (u * 2.5 + 0.056 * v));
      return [
        left + width * u + 0.017 * sin(PI * v),
        1.387 + 1.29 * v + 0.028 * wave * (1 - v),
        0.938 + (0.054 - 0.031 * v) * wave + 0.05 * sin(PI * v) + layer,
      ];
    }
    bar(plum, 0.316, 2.687, 0.814, 1.853, 0.085, 0.162);
    patch(40, 16, (u, v, i, j) => [
      ...cloth(u, v),
      j === 1 || j === 15 ? mint : indigo,
      0.81 + 0.29 * v + 0.17 * cos(5 * PI * u),
    ]);
    for (let i = 0; i < 5; i++) {
      const x = left + ((i + 0.5) * width) / 5;
      bar(jade, x, 2.696, 0.897, 0.153, 0.151, 0.125);
      bar(gold, x, 2.708, 0.969, 0.153, 0.022, 0.041);
    }
    patch(32, 2, (u, v) => {
      const a = (u - 0.5) * 4.17;
      return [
        ...cloth(0.5 + sin(a) * (0.366 - 0.058 * v), 0.376 - cos(a) * (0.174 - 0.071 * v), 0.014),
        rice,
      ];
    });
    for (let i = -1; i <= 1; i++)
      patch(2, 12, (u, v) => [
        ...cloth(
          0.5 + i * 0.155 + 0.037 * sin(v * tau - 1.16) + (u - 0.5) * (0.012 + 0.072 * sin(v * PI)),
          0.364 + v * (i ? 0.359 : 0.438),
          0.015,
        ),
        white,
      ]);
  }

  function lantern(x, y, z) {
    bar(bark, x, y + 0.573, z - 0.237, 0.15, 0.157, 0.667);
    drum(plum, x, y + 0.461, z, 0.045, 0.271);
    // Bellied paper shade stretched over hoops, brightest at the flame.
    patch(
      24,
      12,
      (u, v) => {
        const belly = sin(PI * v),
          fold = cos(8 * tau * u);
        const r = 0.138 + 0.108 * belly ** 0.63 - 0.012 * fold * belly;
        return [
          x + sin(tau * u) * r,
          y + (v - 0.5) * 0.729,
          z + cos(tau * u) * r,
          mix(0xde3922, 0xfff4a6, belly ** 1.65),
          1.18 - 0.16 * fold * belly,
        ];
      },
      true,
    );
    for (const s of sides) {
      drum(plum, x, y + s * 0.37, z, 0.159, 0.083);
      drum(deep, x, y + s * 0.413, z, s > 0 ? 0.093 : 0.169, 0.064, s > 0 ? 0.169 : 0.093, jade);
      drum(amber, x, y + s * 0.452, z, 0.088, 0.024, 0.088, gold);
      drum(amber, x, y + s * 0.331, z, 0.177, 0.03);
      for (const [t, r] of [
        [0.139, 0.251],
        [0.276, 0.208],
      ])
        drum(0xea5934, x, y + s * t, z, r, 0.018, r, coral, 24);
    }
    drum(gold, x, y - 0.442, z, 0.046, 0.142);
    drum(roof, x, y - 0.564, z, 0.047, 0.171, 0.089, coral);
  }

  function towels() {
    slab(bark, 0.236, 0.656, 0.795, 1.79, 1.32, 0.766, 0.113);
    for (const y of [0.121, 0.641, 1.18]) {
      slab(cedar, 0.236, y, 0.944, 1.821, 0.137, 0.94);
      bar(amber, 0.236, y + 0.024, 1.417, 1.694, 0.024, 0.017);
    }
    for (const x of [-0.563, 1.038]) bar(maple, x, 0.69, 1.28, 0.094, 1.02, 0.236);
    for (let i = 0; i < 4; i++) {
      const x = -0.298 + 0.354 * i;
      const dye = i % 2 ? ice : white;
      add(new T.CylinderGeometry(0.167, 0.167, 0.475, 14).rotateX(half), dye, x, 0.366, 1.162);
      cord(
        i % 2 ? mint : 0xf2b066,
        0.019,
        Array.from({ length: 18 }, (_, j) => {
          const a = j * 0.557,
            r = 0.022 + j * 0.007;
          return [x + sin(a) * r, 0.366 + cos(a) * r, 1.405];
        }),
        19,
      );
    }
    for (let i = 0; i < 3; i++) {
      const c = [blossom, mint, white][i],
        y = 0.781 + 0.124 * i;
      slab(c, -0.097, y, 1.172, 0.723 - i * 0.043, 0.143, 0.483, 0.113);
      for (const x of [-0.296, -0.222]) bar(i === 2 ? jade : rice, x, y, 1.414, 0.032, 0.127, 0.012);
    }
    for (let i = 0; i < 2; i++) {
      const x = 0.49 + i * 0.259;
      drum(i ? jade : wine, x, 0.845, 1.213, 0.119, 0.28, 0.107, i ? mint : coral);
      drum(rice, x, 0.865, 1.213, 0.123, 0.121);
      drum(maple, x, 1.03, 1.213, 0.072, 0.12);
    }
    drum(jade, -0.345, 1.363, 1.172, 0.214, 0.243, 0.134, mint);
    spray(-0.345, 1.48, 1.172, 0.31, 2);
  }

  // A stave bucket of mineral water, washcloth over the lip, and a wooden dipper.
  function bucket(x, z) {
    slab(plum, x, 0.15, z, 0.806, 0.32, 0.748);
    slab(maple, x, 0.353, z, 0.829, 0.127, 0.779);
    drum(cedar, x, 0.667, z, 0.381, 0.513, 0.305, amber, 16);
    drum(bark, x, 0.923, z, 0.343, 0.018, 0.343, bark, 16);
    drum(jade, x, 0.936, z, 0.319, 0.016, 0.319, mint, 16);
    for (const s of sides) {
      const r = 0.353 + s * 0.022;
      drum(plum, x, 0.67 + s * 0.157, z, r, 0.038, r, bark, 16);
    }
    patch(6, 6, (u, v, i, j) => {
      const [h, d] = [
        [0.961, 0.021],
        [1.006, 0.263],
        [1.005, 0.357],
        [0.952, 0.403],
        [0.822, 0.411],
        [0.736, 0.407],
        [0.635, 0.422],
      ][j];
      return [
        x + 0.093 - u * 0.337,
        h + 0.022 * cos(u * 3 * PI),
        z + d + 0.022 * v * sin(PI * 3 * u),
        j === 5 ? jade : white,
      ];
    });
    cord(
      maple,
      0.033,
      [
        [x - 0.216, 0.98, z - 0.092],
        [x + 0.232, 1.056, z - 0.052],
        [x + 0.447, 1.117, z + 0.051],
      ],
      5,
    );
    drum(maple, x - 0.166, 1.036, z - 0.082, 0.158, 0.159, 0.132, gold);
    drum(cedar, x - 0.166, 1.118, z - 0.082, 0.122, 0.016);
  }

  // Keep the central service pad, sightline and six healing sockets
  // clear. The tray fits between the pad and the eastern counter beacon.
  function treatment() {
    const x = 8.091,
      z = 3.032;
    slab(plum, x, 1.014, z, 0.882, 0.064, 0.653, 0.145);
    slab(amber, x, 1.051, z, 0.87, 0.036, 0.644, 0.134);
    slab(cedar, x, 1.068, z, 0.814, 0.029, 0.581, 0.125);
    slab(ice, x - 0.125, 1.122, z, 0.521, 0.089, 0.453, 0.101);
    slab(white, x - 0.131, 1.181, z, 0.519, 0.075, 0.438, 0.103);
    for (const dx of [-0.277, -0.234]) bar(mint, x + dx, 1.202, z, 0.021, 0.039, 0.423);
    // Warm basalt, rubbed edges and small streaks of reflected skylight.
    for (const [dx, y, w, yaw] of [
      [-0.114, 1.26, 0.206, -0.194],
      [-0.151, 1.354, 0.158, 0.345],
      [-0.095, 1.433, 0.11, -0.165],
    ]) {
      bud(ink, x + dx, y, z, w, 0.037 + 0.078 * w, w * 0.71, 0x617489, yaw);
      bud(0x97b3bc, x + dx + 0.22 * w, y + 0.035 + 0.077 * w, z - 0.105 * w, w * 0.23, 0.006, w * 0.081);
    }
    const u = x + 0.241;
    drum(jade, u, 1.192, z - 0.053, 0.105, 0.226, 0.118, mint);
    drum(rice, u, 1.194, z - 0.053, 0.117, 0.116);
    drum(jade, u, 1.333, z - 0.053, 0.059, 0.062, 0.106, mint);
    drum(amber, u, 1.398, z - 0.053, 0.069, 0.087, 0.057, gold);
    bud(roof, u, 1.202, z + 0.065, 0.044, 0.046, 0.012, coral);
    for (const s of sides) bud(moss, u + 0.048 * s, 1.105, z + 0.172, 0.088, 0.022, 0.039, bamboo, -0.72 * s);
    finish("Spa treatment • warm basalt on linen and herbal oil");
  }

  function entry() {
    const { x, z } = door;
    slab(cedar, 0.13, 1.431, 0.177, 2.301, 2.968, 1.106, 0.212);
    slab(0xffbd6b, 0.18, 1.677, 0.584, 2.151, 2.398, 0.459);
    slab(bark, x + 0.981, 1.296, 0.138, 0.652, 2.729, 0.944, 0.157);
    pillar(-0.565, 0.789, 3.06);
    for (const s of sides) {
      pillar(x + s * 0.813, 0.75, 2.848);
      lantern(x + s * 0.852, 2.018, 1.182);
    }
    eaves(0.116, 0.272, 2.978, 2.519, 1.319);
    eaves(3.072, 0.304, 2.807, 0.972, 1.15);
    for (let i = 0; i < 3; i++) spray(-0.66 + i * 0.339, 3.255, 0.314, 0.444 - i * 0.061, 2);
    noren();
    towels();
    bucket(3.084, 1.021);
    // The paired south doors carry the shared red mat. The opposite chevron
    // belongs to the single north warp. Both landings stay at sole height.
    slab(deep, x, -0.009, z + 0.426, 1.22, 0.025, 1.824, 0.167);
    slab(mint, x, -0.006, z + 0.426, 1.161, 0.027, 1.756, 0.129);
    slab(jade, x, -0.003, z + 0.426, 1.089, 0.026, 1.697, 0.113);
    for (const s of sides) {
      bar(gold, x + s * 0.465, 0.012, z + 0.396, 0.026, 0.004, 1.492);
      bar(white, x + s * 0.153, 0.014, z + 0.048, 0.409, 0.005, 0.089, -s * 0.59);
    }
    for (let i = -2; i <= 2; i++) {
      for (let j = 1; j <= 3; j++) {
        patch(10, 1, (u, v) => {
          const a = PI * u,
            r = 0.031 * j + 0.012 * v;
          return [x + i * 0.215 - cos(a) * r, 0.014, z + 1.094 - sin(a) * r, j === 3 ? gold : mint];
        });
      }
    }
    finish("Bath entrance • indigo noren, paper lights and fresh towels");
  }

  // The actual bathers and hot spring trigger are in 0.12, beyond town
  // warp 5. Continue the view through the opening as far as its rock garden.
  // Build the bank and the water from the same irregular shoreline.
  const poolX = 0.132,
    poolZ = -3.51,
    spoutX = 1.213,
    spoutZ = -4.84;
  function shore(a, r) {
    const l = r * (1 + 0.055 * sin(3 * a + 0.62) + 0.046 * cos(5 * a) - 0.029 * sin(7 * a));
    return [poolX + 3.668 * sin(a) * l, poolZ + 2.75 * cos(a) * l];
  }
  const level = -0.166;
  function basin() {
    const bed = [0x29243b, 0x633044, 0xb45f37, 0x502c3a, 0x414456];
    patch(
      80,
      4,
      (u, v, i, j) => {
        const [x, z] = shore(u * tau, [0.941, 1.044, 1.049, 1.062, 1][j]);
        return [x, [-0.879, -0.628, -0.558, -0.313, level][j], z, bed[j]];
      },
      true,
    );
    // Pale mineral shelf, then a deeper turquoise centre. Disturb the
    // colour field in two directions to break up the reflected highlights.
    const sea = new T.Color(0x05668d),
      blue = new T.Color(0x16c0cd),
      sky = new T.Color(0x97ffdf);
    patch(
      80,
      19,
      (u, v) => {
        const r = 1 - v * 0.984;
        const [x, z] = shore(u * tau, r);
        const light =
          0.48 + 0.22 * sin(4 * z + 1.72 * x) + 0.18 * cos(7.9 * z - x) + 0.08 * sin(16 * z + 4 * x);
        const edge = exp(-((r - 0.79) ** 2) * 46);
        const ripple = sin(18 * hypot(x - spoutX, z - spoutZ - 0.44) + 0.28 * x);
        shade.lerpColors(sea, blue, light).lerp(sky, 0.52 * edge + 0.05 * (1 - r));
        return [
          x,
          level + 0.009 * ripple + 0.008 * (light - 0.5),
          z,
          shade,
          (1.06 + 0.052 * ripple + 0.056 * cos(x * 18 + z * 12)) * (1 - 0.71 * r ** 10),
        ];
      },
      true,
    );
    const mid = point(poolX, level, poolZ, 0x14a2a5, 1, 0, 1, 0);
    for (let i = 0; i < 80; i++) index.push(mid, mid - 80 + i, mid - 80 + ((i + 1) % 80));
    for (let i = 0; i < 104; i++) {
      const [x, z] = shore(random() * tau, 0.87 * Math.sqrt(random()));
      const w = 0.073 + random() ** 2 * 0.387,
        d = 0.014 + random() * 0.019;
      patch(4, 1, (u, v) => [
        x + w * (u - 0.5),
        level + 0.022,
        z + 0.018 * sin(u * 5) - v * d * (0.26 + sin(u * PI)),
        i % 4 ? 0x69e8dd : ice,
      ]);
      if (i % 9 === 4) bud(blossom, x, level + 0.031, z, 0.074, 0.011, 0.041, 0xffb09b, i);
    }
    // A cedar landing behind the sill turns west. Its last two nosings
    // step down to the water, outside the playable map.
    slab(plum, 1.124, -0.455, -0.208, 4.242, 0.782, 1.439, 0.199);
    slab(cedar, 1.124, -0.109, -0.199, 4.213, 0.146, 1.403, 0.153);
    for (let j = 0; j < 4; j++) {
      const z = 0.345 - 0.31 * j;
      slab(j % 2 ? maple : 0xde8c44, 1.113, -0.039, z, 4.192, 0.079, 0.304, 0.044);
    }
    for (let j = 0; j < 4; j++) {
      const x = door.x - 0.088 * j,
        z = -0.854 - j * 0.273,
        y = -0.048 - 0.049 * max(0, j - 1);
      slab(bark, x, y - 0.148, z, 1.276, 0.3, 0.335);
      slab(j % 2 ? 0xde8a42 : maple, x, y, z, 1.342, 0.093, 0.264, 0.047);
      bar(gold, x, y + 0.048, z + 0.082, 1.222, 0.006, 0.021);
      for (const s of sides) drum(ink, x + s * 0.541, y + 0.047, z, 0.02, 0.011, 0.02, ink, 6);
    }
    finish("Mineral pool • cedar landing, celadon shallows and petals");
  }

  // Uneven planar shoulders and darker waterlines on the volcanic stone.
  function rock(x, z, rx, rz, h, foot = -0.356) {
    const a = tau * random(),
      lean = random() * 0.42 - 0.21,
      size = [];
    const c = pick([0x646074, 0x815d64, 0x595667, 0x957573, 0x695467]);
    const cap = pick([0xc69479, 0xb29691, 0xa9877b, 0x96858a]);
    for (let i = 0; i < 8; i++) size.push(0.84 + 0.25 * random());
    const start = position.length / 3;
    patch(
      8,
      3,
      (u, v, i, j) => {
        const t = u * tau + a,
          r = size[i] * [0.82, 1, 0.88, 0.561][j];
        const height = [0, 0.345, 0.791, 0.97][j] + 0.049 * sin(3 * t + v);
        return [
          x + rx * (r * sin(t) + v * lean),
          foot + h * height,
          z + rz * r * cos(t),
          mix(c, cap, v ** 3),
          [0.28, 0.59, 0.91, 1.09][j] * (0.92 + 0.13 * sin(t * 2)),
        ];
      },
      true,
    );
    const peak = point(x + lean * rx, foot + h, z, cap, 1.16, 0, 1, 0);
    for (let i = 0; i < 8; i++) index.push(peak, start + 24 + i, start + 24 + ((i + 1) % 8));
  }
  function canes(x, z, h) {
    for (let i = -1; i <= 1; i++) {
      const length = h * (1 - abs(i) * 0.218),
        lean = i * 0.116;
      const dx = x + 0.232 * i,
        dz = z - 0.123 * i * i;
      const count = Math.floor(length / 0.57);
      for (let j = 0; j < count; j++) {
        const y = ((j + 0.5) * length) / count;
        add(
          new T.CylinderGeometry(0.074, 0.089, length / count + 0.016, 7).rotateZ(-lean),
          0x477638,
          dx + y * lean,
          y,
          dz,
          bamboo,
        );
        const top = y + (0.5 * length) / count;
        drum(moss, dx + top * lean, top, dz, 0.102, 0.076, 0.096, 0xcbe660, 8);
      }
      spray(dx + length * lean, length, dz, 0.452 + 0.235 * random());
      spray(dx + length * 0.6 * lean, length * 0.6, dz + 0.057, 0.378);
    }
  }
  function garden() {
    // Vary the bank height to leave sightlines over the near stones.
    for (let i = 0; i < 27; i++) {
      const a = ((i + 0.076 * sin(7 * i)) * tau) / 27;
      const [x, z] = shore(a, 0.99);
      if (x > 0.76 && x < 2.625 && z > -1.774) continue;
      const h = 0.468 + 0.405 * random() + 0.47 * max(0, -cos(a));
      rock(x, z, 0.527 + 0.246 * random(), 0.411 + 0.201 * random(), h);
      if (i % 3) {
        const [u, v] = shore(a + 0.096, 0.857);
        rock(u, v, 0.23 + 0.154 * random(), 0.281, 0.359 + 0.186 * random());
      }
      if (i % 4 !== 3) {
        const [u, v] = shore(a + 0.048, 1.095);
        spray(u, h * 0.649 - 0.219, v, 0.378 + 0.397 * random(), i % 3 ? 0 : 3);
      }
    }
    for (const [x, z, w, d, h] of [
      [-1.66, -5.821, 0.931, 0.624, 1.31],
      [-0.634, -6.065, 0.787, 0.673, 1.812],
      [0.419, -6.025, 0.731, 0.676, 2.129],
      [1.374, -6.014, 0.813, 0.682, 1.93],
      [2.282, -5.501, 0.738, 0.67, 1.541],
      [0.192, -5.464, 0.711, 0.534, 1.196],
      [1.198, -5.512, 0.646, 0.491, 1.129],
      [2.948, -1.224, 0.565, 0.441, 0.931],
    ])
      rock(x, z, w, d, h);
    for (const [x, y, z, w] of [
      [-0.127, 1.108, -5.824, 0.605],
      [1.945, 0.877, -5.352, 0.557],
      [0.566, 0.465, -5.262, 0.428],
      [2.877, 0.274, -1.327, 0.51],
      [-0.702, 0.225, -0.872, 0.368],
    ])
      spray(x, y, z, w, 3);
    // Cling to the ledges instead of scattering vegetation in the pool.
    for (const [x, y, z, r] of [
      [-1.562, 0.889, -5.663, 0.682],
      [-0.82, 0.109, -5.341, 0.363],
      [-2.395, 0.159, -4.303, 0.312],
      [0.325, 1.726, -5.972, 0.392],
      [3.147, 0.334, -3.695, 0.549],
    ]) {
      if (y < 0.2) bud(0x4c4553, x, y - 0.285, z, 1.05 * r, 0.291, 0.878 * r, 0x9a8182);
      for (let j = 0; j < 5; j++) {
        const a = j * 2.4,
          d = r * (0.53 - 0.071 * j);
        bud(0x346042, x + r * 0.521 * sin(a), y, z + r * 0.459 * cos(a), d, 0.37 * d, d, 0x8fb946);
      }
      spray(x, y + 0.041, z, r * 0.713, 3);
    }
    canes(-2.781, -5.121, 2.891);
    canes(2.982, -4.937, 2.336);
    finish("Thermal garden • basalt terraces, bamboo and camellias");
  }

  function ripple(x, z, r, a, span, h, w) {
    patch(20, 1, (u, v) => {
      const b = a + span * (1 - u),
        radius = r + w * (0.13 + sin(PI * u)) * v + 0.012 * sin(6 * b);
      return [x + radius * sin(b), level + h, z + 0.842 * radius * cos(b), v ? ice : mint];
    });
  }
  function spring() {
    for (const [x, z, h] of [
      [-2.03, -3.193, 1.232],
      [-0.545, -3.992, 0.832],
      [2.42, -2.615, 1.151],
    ]) {
      steam(x, z, h, 0.32);
      steam(x - 0.225, z - 0.053, h * 0.747, 1.086);
    }
    // Open-ended split bamboo chute. Carry the stream over the cut lip
    // and accelerate the fall into a low crown of foam and broken ripples.
    const x = spoutX,
      z = spoutZ;
    patch(16, 2, (u, v) => {
      const a = (u - 0.5) * 3.72;
      return [
        x + sin(a) * 0.294,
        1.12 + 0.133 * v - 0.254 * cos(a),
        z - v * 1.131,
        mix(0xb87c29, 0xffdc76, abs(2 * u - 1)),
      ];
    });
    for (const t of [0.018, 0.878]) {
      patch(18, 1, (u, v) => {
        const a = (u - 0.5) * 3.72;
        return [
          x + sin(a) * (0.326 - 0.081 * v),
          1.12 + 0.116 * t - (0.291 - 0.069 * v) * cos(a),
          z - t,
          amber,
        ];
      });
    }
    bar(bark, x, 0.798, z - 0.193, 1.068, 0.152, 0.318);
    for (const s of sides) {
      const post = x + s * 0.397;
      drum(cedar, post, 0.423, z - 0.193, 0.094, 1.27, 0.117, maple);
      drum(bark, post, 1.041, z - 0.193, 0.109, 0.081, 0.112, amber);
      for (const y of [0.652, 0.708, 0.89]) drum(amber, post, y, z - 0.193, 0.123, 0.051);
      cord(
        moss,
        0.06,
        [
          [x + s * 0.292, 1.176, z],
          [x + s * 0.292, 1.276, z - 0.799],
          [x + s * 0.292, 1.307, z - 1.12],
        ],
        4,
      );
    }
    patch(10, 13, (u, v, i) => {
      const t = max(0, (v - 0.231) / 0.769),
        side = 0.5 - u,
        streak = cos(i * 2.69);
      return [
        x + side * (0.424 - 0.173 * sin(PI * t) + 0.149 * t ** 4),
        1.071 - v * 0.133 - 1.096 * t * t,
        z + min(0, v - 0.231) * 4 + t * 0.478 - 0.098 * side * side + 0.019 * streak,
        i === 3 || i === 8 ? ice : i % 3 ? 0x86fce5 : 0x42cccc,
        0.9 + 0.14 * streak,
      ];
    });
    const hit = z + 0.441;
    for (let i = 0; i < 15; i++) {
      const a = (tau * i) / 15,
        r = 0.049 + random() * 0.091;
      bud(0x4bcac5, x + 0.242 * sin(a), level + 0.04, hit + 0.176 * cos(a), r, r * 1.24, r, ice);
      if (i % 3 === 0)
        bud(
          ice,
          x + 0.324 * sin(a),
          level + 0.232 + 0.11 * random(),
          hit + 0.242 * cos(a),
          0.026,
          0.056,
          0.027,
        );
    }
    for (let j = 0; j < 4; j++) {
      const r = 0.336 + j * 0.188;
      ripple(x, hit, r, -1.331 + j * 0.187, 2.48, 0.033, 0.057);
      ripple(x, hit, r, 1.595 + j * 0.182, 1.99, 0.036, 0.04);
    }
    for (const [u, v] of [
      [-2.32, -3.054],
      [2.102, -2.654],
      [-0.31, -2.792],
    ]) {
      ripple(u, v, 0.229, -1.94, 4.01, 0.029, 0.031);
      ripple(u, v, 0.359, 0.861, 1.923, 0.027, 0.022);
      for (let i = 0; i < 4; i++) {
        const r = 0.029 + 0.047 * random();
        bud(mint, u + 0.181 * sin(i * 2.4), level + 0.013, v + 0.146 * cos(i * 2.4), r, r * 0.73, r, ice);
      }
    }
    finish("Bamboo spillway • steam, falling water and foam");
  }

  // Fine tapered plumes against the dark bank. Tilt them toward the camera
  // so they remain legible even though the field only packs opaque colour.
  function steam(x, z, h, phase) {
    patch(2, 14, (u, v) => {
      const w = h * (0.009 + 0.081 * sin(PI * v) ** 0.78);
      const bend = 0.12 * sin(v * tau + phase) + 0.17 * v * v;
      return [
        x + h * bend + w * (u - 0.5),
        level + 0.079 + h * v,
        z - 0.37 * h * v + w * 0.163 * sin(PI * u),
        u === 0.5 ? white : ice,
        0.62 + 0.65 * sin(PI * v),
      ];
    });
  }

  // Gilt wave crests on either side of the inlaid seal. Each is a tapered
  // veneer. The gold and jade follow the same spiral into the foam.
  function waves() {
    for (const s of sides) {
      const x = 6.5 + s * 2.441;
      for (const [radius, y, c] of [
        [0.52, 0.007, cedar],
        [0.479, 0.009, gold],
        [0.435, 0.011, deep],
      ]) {
        add(new T.CircleGeometry(radius, 36).rotateX(-half), c, x, y, 5.72);
      }
      for (const [width, y, c] of [
        [0.188, 0.013, jade],
        [0.124, 0.016, mint],
        [0.062, 0.019, rice],
      ]) {
        patch(42, 1, (t, v) => {
          const u = s > 0 ? t : 1 - t;
          const a = (1.037 - 1.96 * u) * PI,
            r = 0.058 + 0.341 * u - v * width * (0.055 + 0.94 * sin(PI * u));
          return [x + s * cos(a) * r, y, 5.72 + sin(a) * r, c, 0.84 + 0.28 * u, 0, 1, 0];
        });
      }
      for (let j = 0; j < 2; j++) {
        patch(14, 1, (u, v) => {
          const w = 0.227 - j * 0.065;
          return [
            x + (u - 0.5) * 2 * w,
            0.022,
            5.933 + 0.067 * j + s * 0.029 * sin(u * tau) - v * 0.032 * (0.22 + sin(PI * u)),
            j ? mint : gold,
          ];
        });
      }
      for (const [u, v, r] of [
        [0.238, -0.178, 0.061],
        [0.293, -0.057, 0.03],
        [0.181, -0.286, 0.03],
      ])
        add(new T.CircleGeometry(r, 10).rotateX(-half), rice, x + s * u, 0.021, 5.72 + v);
    }
    finish("Mineral water • gilt whirlpool marquetry");
  }

  eastWall();
  entry();
  treatment();
  basin();
  garden();
  spring();
  waves();
}
