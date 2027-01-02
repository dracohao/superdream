import center from "./center.mjs";

export const name = "Mauville City Pokémon Center 1F";
export const indoor = true;
// Nurse, Mauville Old Man (VAR_0), Woman 1, Woman 5 and Youngster.
// The field still resolves the old man's current graphic from the save.
export const actors = { 1: 4, 2: 8, 3: 4, 4: 7, 5: 3 };

export default function mauville(brush) {
  const { T, root } = brush;
  const enamel = 0x185a83,
    lining = 0x66e1db;
  const ink = 0x203554,
    copper = 0xb84a26,
    brass = 0xffaf35,
    sun = 0xffdc46;
  const ivory = 0xfff5cb,
    glass = 0x98fff1;
  const { PI, sin, cos } = Math;
  const half = PI / 2;

  // Same layout and working fixtures as Oldale, Petalburg and Rustboro.
  // In particular, the cushion under the old man is a walkable tile.
  center(brush, {
    view: "dynamo",
    enamel,
    lining,
    bloom: 0xffc12e,
    sky: 0x62c9ec,
    hills: 0x3c9295,
    roof: 0xd43e32,
  });

  // Each relief has its own local drawing plane. Keep the turned parts
  // indexed and bake the enamel gradients before the field packer runs.
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 });
  const positions = [],
    normals = [],
    colors = [],
    indices = [];
  function add(g, base, highlight = base) {
    const { position: p, normal: n } = g.attributes;
    const start = positions.length / 3;
    const lo = new T.Color(base),
      hi = new T.Color(highlight),
      c = new T.Color();
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i),
        ny = n.getY(i);
      positions.push(p.getX(i), y, p.getZ(i));
      normals.push(n.getX(i), ny, n.getZ(i));
      c.lerpColors(lo, hi, (y - min.y) / (max.y - min.y || 1));
      const k = 0.88 + 0.12 * ny + 0.06 * n.getZ(i);
      colors.push(c.r * k, c.g * k, c.b * (0.14 + 0.86 * k));
    }
    for (let i = 0; i < (g.index?.count ?? p.count); i++)
      indices.push(start + (g.index ? g.index.getX(i) : i));
  }
  function mount(label, x, y, z, pitch = 0, yaw = 0) {
    const g = new T.BufferGeometry();
    for (const [key, a] of Object.entries({ position: positions, normal: normals, color: colors }))
      g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
    g.setIndex(indices);
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.position.set(x, y, z);
    mesh.rotation.set(pitch, yaw, 0, "YXZ");
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    positions.length = normals.length = colors.length = indices.length = 0;
  }
  const shape = (points) => new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  function inlay(points, z, a, b) {
    add(new T.ShapeGeometry(shape(points)).translate(0, 0, z), a, b);
  }
  function lens(x, y, z, r, d, c, light) {
    add(new T.SphereGeometry(1, 12, 6).scale(r, r, d).translate(x, y, z), c, light);
  }

  // Windings sit on the two vent beds. A flared ceramic neck carries
  // each amber pilot light above the copper and its dark insulating rings.
  function coils() {
    for (const s of [-1, 1]) {
      const x = 6.5 + s * 2.296;
      function lathe(profile, a, b, polished = false) {
        const section = profile.map(([r, h]) => new T.Vector2(r, h));
        const segments = 16;
        const g = new T.LatheGeometry(section, segments).translate(x, 0, 0);
        const start = colors.length;
        add(g, a, b);
        if (!polished) return;
        // Carry the same narrow window reflection through each copper turn.
        for (let i = 0; i <= segments; i++) {
          const angle = (i * 2 * PI) / segments;
          const stripe = Math.pow(Math.max(0, cos(angle + 0.63)), 24);
          const bounce = Math.pow(Math.max(0, cos(angle - 1.08)), 8);
          for (let j = 0; j < profile.length; j++) {
            const k = start + 3 * (i * profile.length + j);
            colors[k] += 0.58 * stripe + 0.19 * bounce;
            colors[k + 1] += 0.48 * stripe + 0.11 * bounce;
            colors[k + 2] += 0.22 * stripe + 0.05 * bounce;
          }
        }
      }
      lathe(
        [
          [0.289, 0],
          [0.317, 0.065],
          [0.3, 0.113],
          [0.213, 0.148],
          [0.194, 0.431],
          [0.252, 0.455],
          [0.243, 0.497],
          [0.137, 0.527],
        ],
        ink,
        enamel,
      );
      lathe(
        [
          [0.319, 0.063],
          [0.319, 0.098],
          [0.293, 0.124],
          [0.215, 0.135],
        ],
        copper,
        brass,
        true,
      );
      for (let i = 0; i < 4; i++) {
        const y = 0.166 + 0.079 * i;
        lathe(
          [
            [0.193, y - 0.039],
            [0.24, y - 0.026],
            [0.261, y + 0.007],
            [0.23, y + 0.032],
            [0.193, y + 0.039],
          ],
          0x892f28,
          0xffbc54,
          true,
        );
      }
      // A flared celadon socket and a lantern with a warm glass core.
      lathe(
        [
          [0.243, 0.481],
          [0.27, 0.51],
          [0.263, 0.546],
          [0.158, 0.575],
          [0.146, 0.616],
          [0.233, 0.642],
          [0.226, 0.669],
          [0.177, 0.686],
        ],
        0x146e8d,
        glass,
      );
      lathe(
        [
          [0.177, 0.682],
          [0.194, 0.709],
          [0.185, 0.731],
          [0.148, 0.739],
        ],
        copper,
        brass,
        true,
      );
      lathe(
        [
          [0.145, 0.729],
          [0.161, 0.774],
          [0.155, 0.856],
          [0.118, 0.902],
          [0.07, 0.925],
        ],
        0xff852a,
        new T.Color(2.1, 1.83, 0.91),
      );
      for (let i = 0; i < 4; i++) {
        const a = (i + 0.5) * half;
        add(
          new T.CylinderGeometry(0.012, 0.016, 0.178, 6, 1, true).translate(
            x + 0.158 * sin(a),
            0.812,
            0.158 * cos(a),
          ),
          ink,
          enamel,
        );
      }
      lathe(
        [
          [0.129, 0.882],
          [0.182, 0.893],
          [0.181, 0.918],
          [0.137, 0.938],
        ],
        copper,
        brass,
        true,
      );
      add(
        new T.SphereGeometry(1, 16, 4, 0, 2 * PI, 0, half).scale(0.147, 0.071, 0.147).translate(x, 0.929, 0),
        ink,
        lining,
      );
      lens(x - 0.044, 0.839, 0.144, 0.029, 0.014, ivory, new T.Color(2, 2, 1.6));

      // The housings are centred on the room, the crest on the nurse.
      // Sweep the leads into the back of the disc from unequal distances.
      const cable = new T.CatmullRomCurve3(
        [
          [x, 0.21, 0],
          [x - s * 0.467, 0.104, 0],
          [6.85 + s * 1.189, 0.102, 0.065],
          [6.963 + s * 0.392, -0.116, 0.567],
        ].map((p) => new T.Vector3(...p)),
      );
      add(new T.TubeGeometry(cable, 16, 0.076, 8), ink, enamel);
      add(new T.TubeGeometry(cable, 16, 0.022, 6).translate(0, 0.063, 0.014), brass, ivory);
      // Crimped porcelain strain relief at the foot of each winding.
      for (const [offset, radius, width, a, b] of [
        [0.343, 0.137, 0.116, ink, enamel],
        [0.416, 0.123, 0.039, copper, brass],
        [0.49, 0.104, 0.116, 0x248894, glass],
        [0.56, 0.11, 0.037, copper, brass],
      ]) {
        add(
          new T.CylinderGeometry(radius, radius, width, 8).rotateZ(half).translate(x - s * offset, 0.107, 0),
          a,
          b,
        );
      }
    }
    mount("Dynamo • copper coils and porcelain insulators", 0, 3.79, 0.518);
  }

  // The two cast flashes tuck under the brass rim of the shared crest.
  // Tilt the whole mounting with the disc, leaving the pulse trace below.
  function crest() {
    const flash = [
      [0.753, 0.427],
      [1.56, 0.869],
      [1.423, 0.567],
      [2.201, 0.824],
      [1.079, 0.078],
      [1.219, 0.407],
      [0.753, 0.189],
    ];
    for (const s of [-1, 1]) {
      const outline = shape(flash.map(([x, y]) => [s * x, y]));
      function casting(z, depth, bevelSize, a, b) {
        const g = new T.ExtrudeGeometry(outline, {
          depth,
          bevelSize,
          bevelThickness: 0.015,
          bevelSegments: 1,
        });
        add(g.translate(0, 0, z), a, b);
      }
      casting(0.079, 0.042, 0.083, ink, enamel);
      casting(0.141, 0.024, 0.021, 0xff9323, sun);
      inlay(
        [
          [1.453, 0.771],
          [0.887, 0.47],
          [0.858, 0.388],
          [1.42, 0.711],
        ].map(([x, y]) => [s * x, y]),
        0.184,
        brass,
        ivory,
      );
    }
    mount("Dynamo • winged crest", 6.963, 3.081, 1.357, -0.302);
  }

  // Book-matched brass and blue veneers on the maple floor. In this
  // drawing plane +Y is north and +Z is the height above the boards.
  function seal() {
    for (const s of [-1, 1]) {
      const wing = (pts) => pts.map(([x, y]) => [s * x, y]);
      inlay(
        wing([
          [1.72, 0.497],
          [2.53, 0.561],
          [3.093, 0.273],
          [2.576, -0.45],
          [1.732, -0.459],
          [1.788, -0.154],
          [1.788, 0.154],
        ]),
        0.006,
        copper,
        brass,
      );
      inlay(
        wing([
          [1.777, 0.438],
          [2.51, 0.505],
          [3.015, 0.247],
          [2.548, -0.388],
          [1.803, -0.4],
          [1.849, -0.138],
          [1.849, 0.138],
        ]),
        0.008,
        ink,
        enamel,
      );
      inlay(
        wing([
          [1.88, 0.036],
          [2.49, 0.359],
          [2.395, 0.106],
          [3.182, 0.354],
          [2.142, -0.294],
          [2.25, -0.017],
          [1.88, -0.185],
        ]),
        0.011,
        brass,
        sun,
      );
      inlay(
        wing([
          [1.91, 0.018],
          [2.456, 0.309],
          [2.414, 0.219],
          [1.91, -0.032],
        ]),
        0.014,
        sun,
        ivory,
      );
      for (const t of [-1, 1]) {
        const angle = Math.atan2(t, s);
        add(new T.RingGeometry(1.81, 1.861, 16, 1, angle - 0.33, 0.66).translate(0, 0, 0.006), copper, brass);
      }
    }
    mount("Dynamo • lightning marquetry", 6.5, 0, 5.72, -half);
  }

  // A second plane of scenery between the shared hills and the orchard.
  // The transmission lines sag between crossarms and continue out of view.
  function powerLines() {
    function line(x, y, u, v, w, z, c) {
      const dx = u - x,
        dy = v - y,
        scale = w / (2 * Math.hypot(dx, dy));
      const a = -dy * scale,
        b = dx * scale;
      inlay(
        [
          [x + a, y + b],
          [x - a, y - b],
          [u - a, v - b],
          [u + a, v + b],
        ],
        z,
        c,
      );
    }
    const steel = 0x395677;
    const spans = [
      [-0.195, 2.331, 0],
      [0.312, 2.337, 0.74],
      [1.574, 2.35, 0.98],
      [3.24, 2.327, 0],
    ];
    for (const [x, y, scale] of spans) {
      if (!scale) continue;
      for (const s of [-1, 1]) {
        const dx = s * scale;
        line(x + 0.194 * dx, y - 0.94 * scale, x + 0.051 * dx, y, 0.041 * scale, 0.971, steel);
        line(x + 0.111 * dx, y - 0.411 * scale, x - 0.073 * dx, y - 0.121 * scale, 0.023, 0.974, steel);
        line(x + 0.183 * dx, y - 0.844 * scale, x - 0.111 * dx, y - 0.411 * scale, 0.026, 0.974, steel);
        line(x + 0.27 * dx, y - 0.199 * scale, x, y - 0.091 * scale, 0.023, 0.976, steel);
      }
    }
    for (const h of [0, -0.209]) {
      let prev;
      for (const [x, y, scale] of spans) {
        const v = y + h * (scale || 1),
          arm = 0.261 * scale,
          tip = v + 0.054 * scale;
        if (scale) {
          line(x - 0.32 * scale, v, x + 0.32 * scale, v, 0.048 * scale, 0.978, steel);
          for (const a of [x - arm, x + arm]) line(a, v, a, tip, 0.048, 0.981, ivory);
        }
        if (prev) {
          const [a, b] = prev,
            width = x - arm - a;
          const at = (t) => [a + t * width, b + t * (tip - b) - 0.294 * width * t * (1 - t)];
          for (let i = 0; i < 8; i++) line(...at(i / 8), ...at((i + 1) / 8), 0.018, 0.968, steel);
        }
        prev = [x + arm, tip];
      }
    }
    mount("West window • power lines over the orchard", 0, 0, 0);
  }

  function atlas() {
    // Mark the inland junction on the shared route relief.
    add(new T.CylinderGeometry(0.117, 0.126, 0.056, 20).rotateX(half).translate(0, 0, -0.036), brass, ivory);
    lens(0, 0, 0.037, 0.089, 0.079, 0xc12f32, 0xff6c35);
    lens(-0.026, 0.038, 0.103, 0.02, 0.014, ivory);
    mount("Wall atlas • Mauville", 11.606, 1.911, 1.131);
  }

  // A bicycle paperweight on the stack of guidebooks beside the journal.
  // The brass plinth and the wheels follow the yaw of the top book.
  function bicycle() {
    function tube(x, y, u, v, z, r, c) {
      add(
        new T.CylinderGeometry(r, r, Math.hypot(u - x, v - y), 6, 1, true)
          .rotateZ(Math.atan2(v - y, u - x) - half)
          .translate((x + u) / 2, (y + v) / 2, z),
        c,
      );
    }
    add(
      new T.CylinderGeometry(0.235, 0.245, 0.021, 16).scale(1, 1, 0.31).translate(0, 0.009, 0),
      copper,
      brass,
    );
    for (const x of [-0.141, 0.141]) {
      add(new T.TorusGeometry(0.098, 0.017, 6, 18).translate(x, 0.112, 0), ink, enamel);
      add(new T.TorusGeometry(0.08, 0.007, 4, 18).translate(x, 0.112, 0), brass, ivory);
      lens(x, 0.112, 0, 0.025, 0.031, brass, ivory);
      for (let i = 0; i < 3; i++) {
        const dx = 0.081 * cos((i * PI) / 3),
          dy = 0.081 * sin((i * PI) / 3);
        tube(x - dx, 0.112 - dy, x + dx, 0.112 + dy, 0, 0.005, brass);
      }
    }
    for (const [x, y, u, v] of [
      [-0.141, 0.112, -0.016, 0.096],
      [-0.141, 0.112, -0.067, 0.227],
      [-0.016, 0.096, -0.079, 0.263],
      [-0.067, 0.227, 0.089, 0.227],
      [-0.016, 0.096, 0.097, 0.212],
      [0.141, 0.112, 0.068, 0.298],
    ])
      tube(x, y, u, v, 0.019, 0.012, 0xff4127);
    lens(-0.017, 0.097, 0.036, 0.036, 0.018, brass, sun);
    add(new T.SphereGeometry(1, 8, 4).scale(0.06, 0.021, 0.03).translate(-0.083, 0.268, 0.016), ink, enamel);
    add(
      new T.CylinderGeometry(0.012, 0.012, 0.15, 8).rotateX(half).translate(0.068, 0.298, 0.016),
      ink,
      enamel,
    );
    lens(0.113, 0.246, 0.016, 0.025, 0.026, sun, ivory);
    mount("Reading table • bicycle paperweight", 11.136, 0.955, 6.087, -0.085, 0.123);
  }

  coils();
  crest();
  seal();
  powerLines();
  atlas();
  bicycle();
}
