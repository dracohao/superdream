import { cottage, colors } from "./8.2.mjs";

export const indoor = true;
export const name = "Fallarbor Town · Professor Cozmo’s House";
// ProfCozmo (flag-controlled scientist) and CozmosWife. Both walk on the rug.
export const actors = { 1: 8, 2: 4 };

const { PI, sin, cos, max, min, abs, sqrt, hypot, exp } = Math;
const tau = 2 * PI,
  half = PI / 2,
  sides = [-1, 1];
const {
  ink,
  plum,
  walnut,
  cherry,
  oak,
  honey,
  wheat,
  cream,
  white,
  brass,
  gold,
  wine,
  coral,
  fir,
  jade,
  mint,
  grass,
} = colors;
const midnight = 0x1e3051,
  blue = 0x28577b,
  lagoon = 0x13838b,
  patina = 0x36b4a3;
const ice = 0xc9ffed,
  aqua = 0x70f1dd,
  apricot = 0xff9455,
  ruby = 0xc93839;
const copper = 0xb85629,
  bronze = 0x8b4627,
  lemon = 0xffdf76,
  violet = 0x755d99;

export default function observatory(brush) {
  const { root, random, T } = brush;
  // LAYOUT_HOUSE1, including the window at 207, both 208/209 south arrows,
  // and the two passable 2e2 seats east of the four blocked table squares.
  const {
    at,
    top,
    finish,
    shade,
    wood,
    panel,
    surface,
    turn,
    disk,
    orb,
    curve,
    paint,
    rect,
    circle,
    stroke,
    tint,
    pick,
    daylight,
    spray,
    bloom,
    plant,
    table,
  } = cottage(brush, {
    trim: 0x287675,
    fire: 6.69,
    wall: 0xffdea6,
    stove: 0x2d9086,
    pine: [0xe39c57, 0xe8a257, 0xf5b264, 0xf1ad5d, 0xeaa762],
  });
  root.getObjectByName("Both Petalburg return tiles").name = "South threshold · Fallarbor";
  const windowSeat = root.getObjectByName("Open view of the garden · window chest");
  windowSeat.removeFromParent();
  windowSeat.geometry.dispose();

  const mix = (a, b, f) => new T.Color(a).lerp(new T.Color(b), f);
  const arc = (x, y, w, h, a = 0, b = tau, n = 32) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = a + ((b - a) * i) / n;
      return [x + w * cos(t), y + h * sin(t)];
    });
  function flare(x, y, z, r, c, rays = 4) {
    const points = [];
    for (let i = 0; i < 2 * rays; i++) {
      const a = (PI * i) / rays,
        l = i % 2 ? 0.31 : 1;
      points.push([x + r * l * sin(a), y + r * l * cos(a)]);
    }
    paint(c, points, z);
  }
  // Solid members with a single bend-free axis. Draw the ferrules in the
  // same frame as the shaft so even the splayed feet have square shoulders.
  function shaft(from, to, draw) {
    const [x, y, z] = from,
      dx = to[0] - x,
      dy = to[1] - y,
      dz = to[2] - z;
    const length = hypot(dx, dy, dz);
    at(x, y, z, () => draw(length), Math.atan2(dx, dz), Math.acos(dy / length));
  }
  function rod(c, r, a, b, sides = 7) {
    shaft(a, b, (l) => disk(c, 0, l / 2, 0, r, l, sides));
  }
  function hoop(c, r, width, a = 0, b = tau, steps = 32) {
    curve(
      c,
      width,
      arc(0, 0, r, r, a, b, steps).map(([x, y]) => [x, y, 0]),
      steps,
    );
  }

  // The fanlight looks out over ash drifting off the mountain. Layers of
  // hills only fill the straight part of the opening, below the arch.
  function sky() {
    const cx = 4.68,
      sill = 0.53,
      spring = 1.808,
      radius = 1.025;
    at(cx, spring, 0.358, () => {
      const bottom = sill - spring;
      const skyColor = (y) =>
        y > 0 ? mix(0xffb679, 0x4274b5, y / radius) : mix(0xffba75, 0xfff4b3, min(1, -y * 2.8));
      surface(
        40,
        12,
        (u, v) => {
          const a = PI * (1 - u),
            y = bottom + v * (radius * sin(a) - bottom);
          return [radius * cos(a), y, 0, skyColor(y), 1.57];
        },
        [0, 0, 1],
      );
      const glow = tint(0xfff7bf, 1.95);
      circle(glow, 0.43, 0.219, 0.018, 0.211);
      for (const [x, y, w] of [
        [-0.59, 0.173, 0.63],
        [0.63, 0.087, 0.708],
        [0.22, 0.418, 0.23],
      ]) {
        const c = tint(0xffe7ac, 1.35);
        orb(c, x, y, 0.047, w * 0.5, 0.034, 0.012);
        orb(c, x - 0.12 * w, y + 0.019, 0.048, 0.182 * w, 0.074, 0.016);
      }
      for (let i = 0; i < 27; i++) {
        const x = random() * 1.88 - 0.94,
          y = 0.21 + 0.74 * random();
        if (hypot(x, y) < 0.95 && hypot(x - 0.43, y - 0.22) > 0.234)
          flare(x, y, 0.027, 0.013 + 0.024 * random(), glow);
      }
      paint(
        [white, lemon, apricot],
        [
          [0.04, 0.64],
          [0.562, 0.803],
          [0.065, 0.612],
        ],
        0.045,
      );
      flare(0.061, 0.628, 0.05, 0.077, glow);
      // Chimney's clipped summit and the two ridges across the valley.
      paint(
        0xb47786,
        [
          [-1.03, -0.91],
          [-1.03, -0.301],
          [-0.628, -0.153],
          [-0.392, 0.102],
          [-0.155, 0.095],
          [0.116, -0.14],
          [0.821, -0.402],
          [0.821, -0.91],
        ],
        0.068,
      );
      paint(
        0xffac75,
        [
          [-0.416, 0.065],
          [-0.392, 0.102],
          [-0.155, 0.095],
          [0.116, -0.14],
          [0.52, -0.264],
          [-0.09, -0.145],
          [-0.236, 0.007],
          [-0.239, -0.094],
        ],
        0.076,
      );
      for (let j = 0; j < 3; j++)
        surface(32, 1, (u, v) => {
          const h = -0.269 - 0.244 * j + 0.119 * cos(6 * u + j * 2.15) + 0.051 * sin(13 * u + j * 3);
          return [
            (u - 0.5) * 2.058,
            bottom + v * (h - bottom),
            0.092 + 0.027 * j,
            [0x896792, 0x347e8b, 0x319573][j],
            0.7 + 0.68 * v,
          ];
        });
      for (let j = 0; j < 16; j++)
        orb(
          pick([jade, grass, 0x92c942]),
          (j - 7.5) * 0.122,
          -0.971 + 0.073 * sin(j),
          0.184,
          0.11,
          0.153 + 0.124 * random(),
          0.021,
        );
      for (const [r, w, z, c] of [
        [1.111, 0.108, 0.031, walnut],
        [1.128, 0.071, 0.096, oak],
        [1.054, 0.046, 0.146, lemon],
        [0.995, 0.031, 0.108, bronze],
        [0.828, 0.017, 0.12, wheat],
      ]) {
        at(0, 0, z, () => hoop(c, r, w, 0, PI));
        for (const s of sides) wood(c, r * s, bottom * 0.5, z, 2 * w, -bottom + 0.022, 2 * w);
      }
      for (let i = 1; i < 8; i++) {
        const a = (i * PI) / 8,
          x = cos(a),
          y = sin(a);
        rod(honey, 0.017, [0.83 * x, 0.83 * y, 0.121], [x, y, 0.121]);
        orb(i % 2 ? gold : jade, 1.119 * x, 1.119 * y, 0.167, 0.04);
      }
      for (const s of sides) {
        const x = s * 1.104;
        wood(brass, x, 0.019, 0.12, 0.239, 0.075, 0.167);
        wood(wheat, x, 0.077, 0.12, 0.262, 0.041, 0.18);
        wood(cherry, x, bottom + 0.119, 0.112, 0.252, 0.235, 0.178);
        wood(honey, x, bottom + 0.24, 0.117, 0.237, 0.059, 0.17);
      }
      // A pair of sparse leading bars keeps the telescope legible.
      for (const s of sides) {
        wood(cream, 0.642 * s, -0.378, 0.205, 0.043, 1.8, 0.053);
        rod(brass, 0.029, [0.642 * s, 0.522, 0.12], [0.642 * s, 0.522, 0.216]);
      }
      wood(honey, 0, -0.345, 0.209, 1.986, 0.044, 0.061);
    });
  }

  // A small ribbed copper bonnet crowns the window. Its silhouette echoes
  // the oxidised dome on the east side of the Fallarbor exterior.
  function bonnet() {
    at(4.68, 3.303, 0.25, () => {
      const shape = [
        [0, 1.42, 0.475],
        [0.09, 1.44, 0.482],
        [0.16, 1.331, 0.44],
        [0.28, 1.156, 0.392],
        [0.436, 0.882, 0.331],
        [0.542, 0.61, 0.273],
        [0.616, 0.264, 0.15],
        [0.677, 0.128, 0.084],
      ];
      const point = (a, j) => {
        const [y, w, d] = shape[j];
        return [sin(a) * w, y, d * cos(a)];
      };
      surface(
        48,
        7,
        (u, v, i, j) => {
          const c = [fir, lagoon, jade, 0x15827b, 0x22998b, patina, mint, fir][j];
          return [...point(u * tau, j), c, 1 - 0.205 * cos(12 * tau * u)];
        },
        null,
        true,
      );
      for (let i = 0; i < 12; i++) {
        const a = (tau * i) / 12;
        curve(
          i % 3 ? 0x28615a : brass,
          0.02,
          shape.map((_, j) => point(a, j)),
          10,
        );
      }
      wood(walnut, 0, 0.027, 0, 2.941, 0.101, 0.929, 0.34);
      wood(honey, 0, 0.086, 0, 2.936, 0.042, 0.943, 0.355);
      turn(0, 0.646, 0, [
        [0, 0.149],
        [0.062, 0.137, brass],
        [0.102, 0.053, gold],
        [0.173, 0.047, bronze],
      ]);
      orb(gold, 0, 0.805, 0, 0.096);
      at(
        0,
        0.04,
        0.488,
        () => {
          circle(bronze, 0, 0, 0, 0.19);
          circle(midnight, 0, 0, 0.014, 0.158);
          flare(0, 0, 0.024, 0.147, lemon, 8);
        },
        0,
        -0.4,
      );
    });
  }

  function telescope() {
    // Low instrument platform on the solid run x=4,5, between the folios
    // and the hearth. Clear the full width of z=2 for the return walk.
    const x = 4.713;
    wood(walnut, x, 0.235, 0.878, 2.358, 0.46, 0.983, 0.085);
    wood(cherry, x, 0.093, 0.92, 2.411, 0.134, 1.023, 0.075);
    for (const s of sides) {
      panel(jade, x + 0.563 * s, 0.28, 1.373, 1.061, 0.239, 0.066, 0.046);
      panel(fir, x + 0.563 * s, 0.28, 1.402, 0.872, 0.162, 0.031);
      panel(brass, x + 0.563 * s, 0.28, 1.427, 0.286, 0.087, 0.027);
      rect(cream, x + 0.563 * s, 0.291, 1.444, 0.188, 0.039);
    }
    wood(copper, x, 0.452, 0.911, 2.422, 0.124, 1.076, 0.099);
    wood(wheat, x, 0.514, 0.911, 2.421, 0.05, 1.073, 0.083);
    wood(midnight, x, 0.543, 1.002, 2.169, 0.025, 0.755, 0.118);
    // A brass compass rose let into the blue lacquer. The long east and
    // west points reach out past the tripod shoes.
    top(x, 0.559, 1.002, () => {
      for (const [w, h, c] of [
        [1.034, 0.323, gold],
        [0.952, 0.29, lagoon],
      ]) {
        surface(
          48,
          1,
          (u, v) => {
            const a = tau * u,
              r = 1 - (c === gold ? 0.051 : 0.026) * v;
            return [w * r * cos(a), h * r * sin(a), 0, c, 0.91 + 0.18 * cos(2 * a)];
          },
          [0, 0, 1],
        );
      }
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4,
          length = i % 2 ? 0.52 : 0.896;
        const point = (r, t) => [r * cos(a) - t * sin(a), 0.3 * (r * sin(a) + t * cos(a))];
        for (const side of sides)
          paint(side < 0 ? [bronze, honey, apricot] : [gold, cream, wheat], [
            [0, 0],
            point(0.21, side * 0.08),
            point(length, 0),
          ]);
      }
      circle(copper, 0, 0, 0.003, 0.094);
      circle(lemon, 0, 0, 0.006, 0.063);
    });

    at(x, 0.557, 0.962, () => {
      const legs = [
        [-0.561, 0, 0.327],
        [0.529, 0, 0.344],
        [0.017, 0, -0.323],
      ];
      for (const [u, y, z] of legs) {
        disk(bronze, u, 0.034, z, 0.093, 0.067, 10);
        shaft([u, y + 0.04, z], [u * 0.156, 0.963, z * 0.156], (length) => {
          turn(
            0,
            0,
            0,
            [
              [0, 0.043],
              [0.108, 0.046, gold],
              [0.152, 0.056, bronze],
              [0.59 * length, 0.061, cherry],
              [0.62 * length, 0.074, gold],
              [0.693 * length, 0.074, bronze],
              [0.715 * length, 0.073, lemon],
              [length - 0.089, 0.071, oak],
              [length, 0.088, bronze],
            ],
            9,
          );
        });
        rod(brass, 0.017, [0, 0.401, 0], [u * 0.671, 0.395, z * 0.671]);
      }
      turn(
        0,
        0.321,
        0,
        [
          [0, 0.048],
          [0.085, 0.074, gold],
          [0.143, 0.043, copper],
          [0.56, 0.036, brass],
          [0.591, 0.169, bronze],
          [0.652, 0.2, gold],
          [0.698, 0.17, fir],
          [0.751, 0.157, brass],
          [0.941, 0.102, copper],
        ],
        16,
      );
      for (const s of sides) {
        rod(ink, 0.074, [-0.022, 1.211, 0], [0, 1.211, 0.304 * s]);
        panel(brass, 0, 1.121, s * 0.24, 0.221, 0.363, 0.089, 0.084);
      }

      // Point west, like the rooftop refractor. The objective, draw tube
      // and rear eyecup are coaxial. A smaller finder rides on two shoes.
      at(
        0,
        1.218,
        0,
        () => {
          turn(
            0,
            0,
            0,
            [
              [-1.214, 0.104],
              [-1.169, 0.115, ink],
              [-1.102, 0.083, midnight],
              [-1.078, 0.091, gold],
              [-0.977, 0.071, bronze],
              [-0.947, 0.111, brass],
              [-0.916, 0.116, lemon],
              [-0.767, 0.115, copper],
              [-0.743, 0.137, bronze],
              [-0.688, 0.148, gold],
              [-0.661, 0.148, lemon],
              [-0.62, 0.17, ink],
              [-0.176, 0.187, lagoon],
              [-0.143, 0.203, brass],
              [-0.109, 0.206, lemon],
              [0.098, 0.212, midnight],
              [0.145, 0.212, brass],
              [0.174, 0.209, lemon],
              [0.653, 0.222, lagoon],
              [0.694, 0.233, bronze],
              [0.749, 0.243, gold],
              [0.777, 0.247, lemon],
              [0.82, 0.263, copper],
              [0.87, 0.256, bronze],
              [0.91, 0.266, copper],
              [0.942, 0.289, apricot],
              [0.98, 0.294, gold],
              [1.163, 0.302, midnight],
              [1.187, 0.321, brass],
              [1.236, 0.321, lemon],
              [1.249, 0.295, gold],
              [1.253, 0.281, ink],
            ],
            24,
          );
          for (const y of [-0.538, -0.484, 0.523, 0.591, 1.037])
            disk(gold, 0, y, 0, y > 1 ? 0.303 : y < 0 ? 0.178 : 0.224, 0.017, 24);
          for (const y of [-0.469, 0.116]) rod(brass, 0.033, [0.134, y, 0], [0.329, y, 0]);
          turn(
            0.329,
            0,
            0,
            [
              [-0.694, 0.052],
              [-0.601, 0.052, ink],
              [-0.568, 0.074, lemon],
              [0.233, 0.081, midnight],
              [0.296, 0.092, gold],
              [0.32, 0.08, ice],
            ],
            12,
          );
          // Wrap a gilt four-pointed star around each tapered enamel
          // section. The bezel sinks into the barrel at its outer edge.
          for (const [start, end, r0, r1, mid] of [
            [-0.62, -0.176, 0.17, 0.187, -0.333],
            [0.174, 0.653, 0.209, 0.222, 0.345],
          ]) {
            const radius = (y) => r0 + ((r1 - r0) * (y - start)) / (end - start);
            const seat = radius(mid) + 0.014;
            orb(ice, seat * sin(0.49), mid, seat * cos(0.49), 0.021);
            surface(24, 5, (u, v, i, j) => {
              const t = tau * u,
                l = [0.115, 0.26, 0.65, 0.81, 0.94, 1][j];
              const reach = l * (0.52 + 0.48 * cos(2 * t) ** 6);
              const a = 0.49 + 0.66 * reach * sin(t),
                y = mid + 0.131 * reach * cos(t);
              const r = radius(y) + [0.017, 0.016, 0.011, 0.01, 0.006, -0.006][j];
              return [
                r * sin(a),
                y,
                r * cos(a),
                [ice, aqua, blue, lemon, gold, bronze][j],
                1 + 0.21 * sin(t),
              ];
            });
          }
          // A convex, blue-coated lens with a reflection along its lower rim.
          top(0, 1.257, 0, () => {
            surface(
              32,
              6,
              (u, v) => {
                const a = tau * u,
                  r = 0.014 + 0.231 * v;
                return [
                  r * sin(a),
                  r * cos(a),
                  0.061 * (1 - v * v),
                  mix(0x223a88, 0x2ed6df, 0.5 + 0.5 * cos(a) * v),
                  1.24 + 0.42 * v,
                ];
              },
              null,
            );
            circle(blue, 0, 0, 0.062, 0.017);
            circle(tint(ice, 1.85), 0.025, 0.057, 0.065, 0.058);
            circle(white, 0.094, 0.099, 0.052, 0.025);
            stroke(aqua, 0.035, 0.019, arc(0, 0, 0.203, 0.203, 3.62, 5.94, 16));
          });
        },
        0.249,
        0,
        0.883,
      );
      at(
        0,
        1.21,
        0.285,
        () => {
          turn(
            0,
            0,
            0,
            [
              [0, 0.144],
              [0.061, 0.14, bronze],
              [0.089, 0.118, brass],
              [0.103, 0.082, lemon],
            ],
            16,
          );
          disk(jade, 0, 0.114, 0, 0.047, 0.025);
        },
        0,
        half,
      );
      rod(ink, 0.027, [0.213, 1.036, 0.079], [0.548, 0.792, 0.241]);
      orb(cherry, 0.559, 0.772, 0.245, 0.079, 0.078, 0.085);
    });
    finish("Copper observatory · westward refractor and finder");
  }

  // Wool pile over 235..247. Carry the window light and soft shadows under
  // the table through the weave. The planet's far ring passes behind the
  // sphere, and the near half crosses the coloured bands.
  function rug() {
    const w = 3.346,
      d = 1.846,
      corner = 0.359;
    const yarn = (c, x, z) =>
      tint(c, daylight(x, z) * (0.979 + 0.036 * sin(x * 39 + z) + 0.022 * cos(z * 32 - 2 * x)));
    surface(
      68,
      40,
      (u, v) => {
        const z = (1 - 2 * v) * d,
          dz = max(0, abs(z) - d + corner);
        const x = (2 * u - 1) * (w - corner + sqrt(max(0, corner ** 2 - dz ** 2)));
        const rim = hypot(max(0, abs(x) - w + corner), dz);
        const pool = 0.6 * exp(-((x - 1.37) ** 2) * 0.32 - z * z * 0.52) + 0.071 * cos(3 * x + 3 * z);
        const c = mix(0x234369, 0x278b99, pool + 0.24);
        return [
          x + 4,
          0.009 - 0.005 * (rim / corner) ** 6,
          z + 4.5,
          yarn(mix(c, midnight, (0.71 * rim) / corner), x + 4, z + 4.5),
        ];
      },
      [0, 1, 0],
    );
    // One continuous bias binding with true round corners. Each interval
    // has a curved section followed by a run along a straight side.
    for (const [inset, width, c] of [
      [0, 0.037, midnight],
      [0.04, 0.042, honey],
      [0.092, 0.119, 0x298c8e],
      [0.215, 0.024, cream],
      [0.269, 0.016, mint],
    ]) {
      surface(
        128,
        1,
        (u, v, i) => {
          const q = Math.floor(i / 32) % 4,
            step = i % 32,
            t = max(0, step - 8) / 24;
          const a = half * (q + min(1, step / 8)),
            r = corner - inset - width * v;
          const x = 4 + (q < 2 ? 1 : -1) * (w - corner) * (q % 2 ? 1 - 2 * t : 1) + r * sin(a);
          const z = 4.5 + (q === 0 || q === 3 ? 1 : -1) * (d - corner) * (q % 2 ? 1 : 1 - 2 * t) + r * cos(a);
          return [x, 0.012, z, yarn(c, x, z)];
        },
        [0, 1, 0],
      );
    }
    for (const s of sides) {
      for (let i = -14; i <= 14; i++) {
        const z = i * 0.099;
        surface(2, 1, (u, v) => [
          4 + s * (w - 0.011) + (0.058 + 0.013 * sin(7 * i)) * (u * 2 - 1) + 0.061 * s,
          0.006 - (s > 0 ? u : 1 - u) * 0.004,
          4.5 + z + 0.025 * (1 - 2 * v) + 0.016 * sin(i) * u,
          i % 3 ? cream : apricot,
        ]);
      }
      top(4, 0.015, 4.5, () => {
        for (let j = -11; j <= 11; j++) {
          const x = j * 0.263,
            y = (d - 0.153) * s;
          paint(j % 2 ? wheat : mint, [
            [x - 0.086, y],
            [x, y + 0.046],
            [x + 0.086, y],
            [x, y - 0.046],
          ]);
        }
        for (let j = -5; j <= 5; j++) {
          const x = (w - 0.153) * s,
            y = j * 0.258;
          paint(j % 2 ? wheat : mint, [
            [x - 0.047, y],
            [x, y + 0.08],
            [x + 0.047, y],
            [x, y - 0.08],
          ]);
        }
        for (const t of sides) flare(3.074 * s, 1.571 * t, 0, 0.105, lemon);
      });
    }

    top(5.321, 0.012, 4.5, () => {
      for (const [r, c, thickness] of [
        [1.24, 0x569998, 0.022],
        [1.178, 0x5aafb0, 0.012],
      ]) {
        circle(c, 0, 0, 0.001, r, r - thickness, 72);
      }
      for (let i = 0; i < 24; i++) {
        const a = (tau * i) / 24;
        at(
          1.206 * cos(a),
          1.206 * sin(a),
          0.004,
          () => {
            if (i % 6) rect(mint, 0, 0, 0, i % 3 ? 0.062 : 0.117, 0.021);
            else flare(0, 0, 0, 0.13, wheat);
          },
          0,
          0,
          a,
        );
      }
      at(
        0,
        0,
        0.004,
        () => {
          function rings(start, z) {
            for (const [w, h, l, c] of [
              [0.956, 0.324, 0.076, gold],
              [0.899, 0.293, 0.032, cream],
              [1.052, 0.363, 0.023, wheat],
            ]) {
              surface(
                36,
                1,
                (u, v) => {
                  const a = start + PI * u,
                    k = l * (0.5 - v);
                  return [(w + k) * cos(a), (h + k) * sin(a), z, c];
                },
                [0, 0, 1],
              );
            }
          }
          rings(0, 0.001);
          circle(0xab5241, 0, 0, 0.003, 0.674, 0, 56);
          const hues = [
            ruby,
            0xe56139,
            apricot,
            0xec7040,
            0xffb04b,
            wheat,
            apricot,
            0xff9c58,
            0xf87543,
            0xffbd63,
            lemon,
            cream,
            wheat,
          ];
          surface(
            18,
            12,
            (u, v, i, j) => {
              // Stop a little short of the poles so the narrowest stitches
              // retain their winding after the field pack rounds to 1/768.
              const a = (v - 0.5) * 2.94,
                t = u * 2 - 1;
              return [
                0.65 * cos(a) * t,
                0.65 * sin(a),
                0.005,
                hues[j],
                0.72 + 0.32 * v + 0.176 * u - 0.143 * t * t,
              ];
            },
            [0, 0, 1],
          );
          stroke(cream, 0.007, 0.027, arc(0, 0, 0.601, 0.601, 0.458, 1.418, 12));
          rings(PI, 0.01);
        },
        0,
        0,
        0.394,
      );
      for (const [x, y, r] of [
        [-1.394, 0.78, 0.15],
        [1.388, 0.766, 0.142],
        [1.673, 0.077, 0.079],
        [-1.066, -0.892, 0.103],
        [1.426, -0.611, 0.139],
        [1.158, -1.063, 0.068],
        [-0.744, 0.539, 0.057],
        [0.772, -0.511, 0.063],
        [-0.401, -0.888, 0.052],
      ]) {
        flare(x, y, 0.006, r, r > 0.1 ? lemon : ice);
      }
      circle(mint, -1.472, -0.238, 0.005, 0.091);
      circle(0x669fb2, 1.464, -1.124, 0.005, 0.127);
      circle(cream, 1.506, -1.083, 0.009, 0.051);
    });
    for (const s of sides)
      top(
        2.228,
        0.012,
        4.5 - 1.202 * s,
        () => {
          const knots = [
            [-0.715, -0.143],
            [-0.459, 0.113],
            [-0.02, -0.035],
            [0.31, 0.118],
            [0.733, -0.124],
            [1.213, 0.052],
          ];
          stroke(0x5b968f, 0, 0.019, knots);
          knots.forEach(([x, y], i) => flare(x, y, 0.003, i % 2 ? 0.053 : 0.094, i % 2 ? mint : wheat));
        },
        s < 0 ? PI : 0,
      );
    finish("Handwoven rug · ringed planet, hour marks and stars");
  }

  function constellation(points, z, r, c, thread) {
    stroke(thread, z, r * 0.44, points);
    points.forEach(([x, y], i) => {
      if (i % 3 === 1) flare(x, y, z + 0.003, r * 1.89, c);
      else circle(c, x, y, z + 0.003, r * (i % 2 ? 0.71 : 1), 0, 8);
    });
  }

  // Both arms on the little orrery share the same turned spindle.
  // Keep the higher details over the south half of the table so the
  // player can be seen crossing the single-file lane immediately north.
  function orrery() {
    turn(
      0,
      0,
      0,
      [
        [0, 0.285],
        [0.045, 0.294, walnut],
        [0.068, 0.292, brass],
        [0.086, 0.264, lemon],
        [0.118, 0.224, cherry],
        [0.123, 0.19, fir],
        [0.149, 0.184, gold],
        [0.152, 0.141, midnight],
        [0.174, 0.099, copper],
        [0.233, 0.053, brass],
        [0.268, 0.064, lemon],
        [0.288, 0.033, bronze],
        [0.537, 0.03, gold],
      ],
      20,
    );
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6;
      disk(cream, 0.164 * cos(a), 0.151, 0.164 * sin(a), 0.013, 0.009, 6);
    }
    at(0, 0.501, 0, () => {
      orb(tint(0xffbd35, 1.27), 0, 0, 0, 0.147, 0.146, 0.146, 14);
      orb(white, 0.044, 0.088, 0.104, 0.04);
      at(
        0,
        0,
        0,
        () => {
          hoop(brass, 0.329, 0.015);
          rod(copper, 0.012, [-0.329, 0, 0], [0.329, 0, 0]);
          orb(lagoon, -0.329, 0, 0, 0.082);
          orb(mint, -0.337, 0.037, 0.028, 0.052, 0.039, 0.054);
          orb(ruby, 0.329, 0, 0, 0.053);
          orb(white, -0.233, -0.055, 0.013, 0.028);
        },
        0.27,
        -1.019,
        0.33,
      );
      at(
        0,
        0,
        0,
        () => {
          hoop(lemon, 0.253, 0.013);
          orb(0x587fd9, 0, 0.253, 0, 0.056);
          orb(apricot, 0, -0.253, 0, 0.049);
        },
        -0.624,
        -0.42,
        -0.283,
      );
      at(
        0,
        0,
        0,
        () => {
          hoop(bronze, 0.386, 0.022);
          for (const s of sides) orb(gold, 0, s * 0.386, 0, 0.048);
        },
        0.369,
        0.183,
        -0.56,
      );
    });
  }
  function atlas() {
    // Stitched covers, layered paper blocks and curved page surfaces.
    // The ink follows the same rise away from the binding as the paper.
    for (const s of sides) {
      at(0.273 * s, 0.027, 0, () => wood(wine, 0, 0, 0, 0.554, 0.042, 0.748, 0.028), 0, 0, 0.043 * s);
      wood(wheat, 0.272 * s, 0.061, 0, 0.517, 0.062, 0.703, 0.024);
      const page = (u) => 0.151 - 0.057 * max(0, 1 - 6 * u) ** 2 - 0.033 * max(0, 6 * u - 5) ** 2;
      surface(12, 3, (u, v) => {
        const t = s === 1 ? u : 1 - u;
        return [
          s * (0.012 + 0.521 * t),
          page(t),
          (0.5 - v) * 0.704,
          white,
          0.675 + 0.325 * sin(PI * t) ** 0.55,
        ];
      });
      surface(12, 1, (u, v) => {
        const t = s === 1 ? u : 1 - u;
        return [s * (0.012 + 0.521 * t), 0.059 + v * (page(t) - 0.059), 0.352, cream, 0.68 + 0.32 * v];
      });
      wood(wheat, 0.529 * s, 0.088, 0, 0.016, 0.056, 0.707, 0.007);
      for (let j = 0; j < 3; j++)
        surface(8, 1, (u, v) => {
          const t = 0.164 + (s === 1 ? u : 1 - u) * (j === 2 ? 0.427 : 0.632);
          return [
            s * (0.012 + 0.521 * t),
            page(t) + 0.005,
            0.159 + j * 0.051 - 0.016 * v,
            j ? 0xaa795e : copper,
          ];
        });
    }
    top(-0.27, 0.155, -0.079, () => {
      circle(blue, 0, 0, 0, 0.194, 0, 22);
      circle(wheat, 0, 0, 0.003, 0.172, 0.163);
      constellation(
        [
          [-0.117, 0.038],
          [-0.041, 0.072],
          [0.022, -0.039],
          [0.131, -0.026],
        ],
        0.006,
        0.018,
        cream,
        ice,
      );
    });
    top(
      0.275,
      0.155,
      -0.094,
      () => {
        circle(0xe98855, 0, 0, 0, 0.112);
        stroke(copper, 0.003, 0.016, arc(0, 0, 0.182, 0.066, 0, tau, 18));
        flare(0.136, 0.137, 0, 0.038, blue);
        flare(-0.161, -0.108, 0, 0.029, blue);
      },
      -0.37,
    );
    wood(ruby, 0.016, 0.106, 0.235, 0.028, 0.012, 0.42, 0.006);
    wood(brass, 0, 0.058, 0, 0.034, 0.098, 0.726, 0.014);
  }
  function study() {
    const [x, y, z] = table(2.5, 4.5, false);
    at(x, y, z, () => {
      at(-0.207, 0, 0.364, orrery);
      at(0.009, 0.002, -0.407, atlas, -0.119);
      // A dark field pencil with a brass clip and a cut cedar point.
      shaft([0.539, 0.03, 0.677], [0.476, 0.03, 0.083], (l) => {
        turn(
          0,
          0,
          0,
          [
            [0, 0.026],
            [0.046, 0.026, ruby],
            [0.094, 0.028, gold],
            [l - 0.087, 0.021, fir],
            [l - 0.021, 0.009, wheat],
            [l, 0.004, ink],
          ],
          7,
        );
      });
      // One cup of tea and the small saucer beneath it.
      at(0.266, 0, 0.289, () => {
        turn(
          0,
          0,
          0,
          [
            [0, 0.125],
            [0.025, 0.147, lagoon],
            [0.041, 0.154, cream],
            [0.036, 0.097, white],
            [0.056, 0.064, midnight],
            [0.159, 0.105, jade],
            [0.183, 0.106, lemon],
            [0.19, 0.094, cream],
            [0.17, 0.087, wheat],
          ],
          14,
        );
        disk(0x67302d, 0, 0.172, 0, 0.087, 0.008);
        orb(honey, 0.016, 0.178, 0.049, 0.033, 0.008, 0.011);
        curve(
          jade,
          0.016,
          [
            [0, 0.153, 0.081],
            [0.011, 0.144, 0.157],
            [0.01, 0.093, 0.146],
            [0, 0.087, 0.064],
          ],
          7,
        );
      });
    });
    finish("Cozmo’s working table · open atlas, orrery and tea");
  }

  function label(x, y, z, w) {
    rect(bronze, x, y, z, w + 0.058, 0.111, 0.023);
    rect(wheat, x, y, z + 0.004, w, 0.068, 0.009);
    for (const s of sides) circle(copper, x + s * (w * 0.5 - 0.016), y, z + 0.008, 0.008, 0, 6);
  }
  // Keep the quest meteorite under script control. The cabinet displays
  // clusters of ordinary minerals from the mountains instead.
  function crystals(x, y, z, c, light) {
    at(x, y, z, () => {
      turn(
        0,
        0,
        0,
        [
          [0, 0.199],
          [0.035, 0.214, walnut],
          [0.055, 0.209, gold],
          [0.072, 0.164, ink],
        ],
        10,
      );
      for (const [u, d, h, a] of [
        [-0.082, -0.023, 0.221, 0.46],
        [0.01, -0.064, 0.319, -0.146],
        [0.078, 0.051, 0.196, -0.482],
        [-0.068, 0.073, 0.122, 0.22],
      ]) {
        at(
          u,
          0.064,
          d,
          () => {
            turn(
              0,
              0,
              0,
              [
                [0, 0.064],
                [h * 0.7, 0.069, c],
                [h, 0.009, light],
              ],
              5,
            );
            paint(
              ice,
              [
                [-0.009, h * 0.34],
                [0.013, h * 0.65],
                [0.012, h * 0.781],
              ],
              0.069,
            );
          },
          0,
          0,
          a,
        );
      }
    });
  }
  function library() {
    const bindings = [wine, coral, lagoon, midnight, jade, brass, violet];
    function books(x, y, count) {
      for (let i = 0; i < count; i++) {
        const h = 0.274 + random() * 0.133,
          w = 0.096 + random() * 0.056;
        const c = bindings[(i + count) % bindings.length];
        const front = 0.359 + random() * 0.049;
        panel(c, x + w / 2, y + h / 2, front - 0.137, w, h, 0.284, 0.018);
        rect(i % 3 ? gold : cream, x + w / 2, y + h * 0.8, front + 0.008, w - 0.012, 0.024);
        rect(wheat, x + w / 2, y + 0.048, front + 0.008, w - 0.019, 0.012);
        if (i % 3) flare(x + w / 2, y + h * 0.494, front + 0.011, 0.035, cream);
        else rect(wheat, x + w / 2, y + h * 0.492, front + 0.011, 0.046, 0.107, 0.011);
        x += w + 0.008;
      }
    }
    at(0.49, 0, 0.89, () => {
      wood(walnut, 0, 1.162, -0.327, 1.842, 2.146, 0.29);
      panel(plum, 0, 1.427, -0.148, 1.777, 1.593, 0.075);
      wood(cherry, 0, 0.326, 0.014, 1.793, 0.527, 0.772);
      for (const s of sides) {
        const x = s * 0.856;
        wood(cherry, x, 1.119, 0.012, 0.116, 2.19, 0.868);
        panel(oak, x, 1.159, 0.451, 0.105, 1.938, 0.058);
        wood(brass, x, 0.127, 0.409, 0.141, 0.134, 0.136);
        wood(honey, x, 2.12, 0.424, 0.163, 0.101, 0.156);
        panel(oak, 0.406 * s, 0.359, 0.421, 0.751, 0.36, 0.122, 0.056);
        panel(cherry, 0.406 * s, 0.362, 0.48, 0.641, 0.261, 0.053, 0.056);
        label(0.407 * s, 0.404, 0.509, 0.23);
        orb(gold, 0.418 * s, 0.298, 0.526, 0.046);
      }
      wood(walnut, 0, 0.084, 0.01, 1.914, 0.162, 0.963, 0.057);
      wood(oak, 0, 0.144, 0.017, 1.887, 0.064, 0.934);
      for (const y of [0.609, 1.121, 1.633]) {
        wood(oak, 0, y, 0.106, 1.684, 0.082, 0.724);
        wood(wheat, 0, y + 0.032, 0.465, 1.634, 0.027, 0.041);
      }
      books(-0.749, 0.65, 6);
      crystals(0.471, 0.652, 0.172, lagoon, aqua);
      books(0.031, 1.162, 5);
      crystals(-0.443, 1.162, 0.163, violet, 0xf3b8ff);
      books(-0.743, 1.674, 7);
      at(
        0.49,
        1.674,
        0.205,
        () => {
          wood(blue, 0, 0.064, 0, 0.444, 0.128, 0.372, 0.034);
          wood(honey, 0, 0.135, 0, 0.459, 0.033, 0.383);
          label(0, 0.069, 0.189, 0.124);
          wood(jade, 0, 0.212, 0, 0.441, 0.118, 0.372, 0.034);
          wood(wheat, 0, 0.282, 0, 0.45, 0.037, 0.383);
          label(0, 0.222, 0.189, 0.116);
        },
        -0.128,
      );
      wood(cherry, 0, 2.217, 0, 1.936, 0.171, 0.976, 0.063);
      wood(honey, 0, 2.298, 0.007, 1.994, 0.072, 0.992, 0.06);
      panel(bronze, 0, 2.216, 0.491, 0.795, 0.143, 0.032);
      for (const s of sides) {
        rect(gold, 0.213 * s, 2.218, 0.512, 0.256, 0.021);
        circle(wheat, 0.341 * s, 2.218, 0.514, 0.023);
      }
      flare(0, 2.218, 0.52, 0.078, lemon, 6);
      // A bundle of rolled observation sheets in a lacquered case.
      at(0.39, 2.333, 0.065, () => {
        turn(
          0,
          0,
          0,
          [
            [0, 0.156],
            [0.057, 0.188, brass],
            [0.25, 0.174, lagoon],
            [0.297, 0.201, brass],
            [0.31, 0.168, gold],
            [0.285, 0.14, ink],
          ],
          14,
        );
        for (const [x, z, h, r] of [
          [-0.07, 0.031, 0.531, 0.33],
          [0.064, -0.065, 0.633, -0.147],
          [0.073, 0.071, 0.427, -0.371],
        ])
          at(
            x,
            0.128,
            z,
            () => {
              turn(
                0,
                0,
                0,
                [
                  [0, 0.046],
                  [h - 0.061, 0.066, cream],
                  [h, 0.069, wheat],
                ],
                10,
              );
              disk(walnut, 0, h + 0.001, 0, 0.042, 0.008, 10);
              disk(cream, 0, h + 0.007, 0, 0.024, 0.009, 10);
            },
            0.23,
            0,
            r,
          );
      });
      plant(-0.379, 2.331, 0.019, 0x368985);
      const vine = [
        [-0.367, 2.766, 0.112],
        [-0.637, 2.591, 0.415],
        [-0.72, 2.426, 0.562],
        [-0.791, 2.182, 0.583],
        [-0.697, 1.991, 0.553],
        [-0.765, 1.805, 0.53],
      ];
      curve(jade, 0.016, vine);
      for (let j = 1; j < vine.length; j++) {
        const [x, y, z] = vine[j];
        for (const s of sides)
          at(
            x + 0.064 * s,
            y - 0.018,
            z,
            () => {
              orb((s + j) % 2 ? 0x7dc641 : 0x36964e, 0, 0, 0, 0.07, 0.121, 0.044, 7);
            },
            0,
            -0.29,
            s * 0.681,
          );
      }
    });
    finish("Minerals and field guides · specimen cabinet");
  }

  function chart() {
    // A blue paper planisphere and a series of sightings on a red arc.
    at(
      2.472,
      2.087,
      0.613,
      () => {
        panel(walnut, 0, 0, -0.037, 1.812, 1.584, 0.098, 0.049);
        rect(wheat, 0, 0, 0.019, 1.722, 1.53, 0.043);
        rect(midnight, 0, 0, 0.022, 1.649, 1.441, 0.028);
        for (const s of sides) {
          rod(cherry, 0.057, [-0.883, 0.779 * s, 0.036], [0.883, 0.779 * s, 0.036], 10);
          for (const t of sides) orb(gold, 0.876 * t, 0.779 * s, 0.034, 0.071, 0.074, 0.073);
        }
        at(-0.112, 0.012, 0.024, () => {
          circle(blue, 0, 0, 0, 0.592, 0, 52);
          for (const [r, c] of [
            [0.632, wheat],
            [0.54, mint],
            [0.368, 0x77afbf],
            [0.192, 0x77afbf],
          ])
            circle(c, 0, 0, 0.003, r, r - 0.012, 48);
          for (let j = 0; j < 36; j++) {
            const a = (tau * j) / 36;
            at(
              0.581 * cos(a),
              0.581 * sin(a),
              0.006,
              () => {
                rect(j % 3 ? mint : cream, 0, 0, 0, j % 3 ? 0.044 : 0.078, j % 3 ? 0.01 : 0.019);
              },
              0,
              0,
              a,
            );
          }
          const stars = [
            [-0.404, 0.124],
            [-0.31, 0.295],
            [-0.16, 0.214],
            [-0.101, 0.059],
            [0.086, 0.028],
            [0.213, -0.134],
            [0.362, -0.091],
            [0.391, -0.247],
            [0.198, -0.297],
            [0.213, -0.134],
          ];
          constellation(stars, 0.009, 0.026, lemon, cream);
          constellation(
            [
              [-0.343, -0.158],
              [-0.179, -0.208],
              [-0.127, -0.376],
              [0.003, -0.299],
            ],
            0.009,
            0.014,
            ice,
            mint,
          );
          for (let i = 0; i < 36; i++) {
            const a = tau * random(),
              r = 0.51 * sqrt(random());
            circle(white, r * cos(a), r * sin(a), 0.008, 0.006 + 0.008 * random(), 0, 6);
          }
          stroke(coral, 0.015, 0.023, arc(0.218, -0.476, 0.764, 0.828, 1.21, 2.813, 26));
          for (let i = 0; i < 5; i++) {
            const a = 1.41 + i * 0.298;
            circle(apricot, 0.218 + 0.764 * cos(a), -0.476 + 0.828 * sin(a), 0.019, 0.032);
          }
          flare(0.347, 0.329, 0.023, 0.084, white);
        });
        for (let j = 0; j < 4; j++) {
          const y = 0.503 - 0.322 * j;
          circle([apricot, lemon, aqua, coral][j], 0.658, y, 0.03, 0.057);
          circle(midnight, 0.631 + j * 0.021, y + 0.021, 0.033, 0.041);
          for (let i = 0; i < 2; i++) rect(mint, 0.658, y - 0.103 - i * 0.044, 0.03, 0.16 - i * 0.064, 0.012);
        }
      },
      0,
      -0.221,
    );
  }

  function lamp() {
    turn(
      0,
      0,
      0,
      [
        [0, 0.156],
        [0.044, 0.164, fir],
        [0.067, 0.147, brass],
        [0.104, 0.111, copper],
        [0.147, 0.082, gold],
        [0.179, 0.122, bronze],
        [0.204, 0.149, lemon],
        [0.249, 0.136, cream],
        [0.354, 0.101, tint(0xffe791, 1.65)],
        [0.431, 0.092, tint(0xff9f3c, 1.43)],
        [0.462, 0.131, brass],
        [0.499, 0.126, fir],
        [0.567, 0.041, jade],
        [0.599, 0.037, gold],
      ],
      12,
    );
    for (const s of sides)
      curve(
        ink,
        0.014,
        [
          [s * 0.096, 0.159, 0],
          [s * 0.165, 0.276, 0],
          [s * 0.157, 0.394, 0],
          [s * 0.102, 0.481, 0],
        ],
        6,
      );
    at(0, 0.584, 0, () => hoop(bronze, 0.084, 0.013, 0, PI, 10));
  }

  function archive() {
    chart();
    at(2.476, 0, 0.912, () => {
      wood(walnut, 0, 0.563, 0, 1.862, 1.069, 0.854);
      wood(cherry, 0, 0.093, 0.019, 1.961, 0.174, 0.942);
      for (const s of sides) {
        wood(oak, s * 0.872, 0.611, 0.39, 0.136, 0.913, 0.135);
        for (const y of [0.183, 0.989]) wood(gold, s * 0.872, y, 0.408, 0.153, 0.065, 0.122);
      }
      for (let j = 0; j < 4; j++) {
        const y = 0.279 + j * 0.211;
        const c = j % 2 ? honey : 0xd48040;
        panel(c, 0, y, 0.422, 1.537, 0.186, 0.103, 0.044);
        label(0, y, 0.476, 0.241);
        for (const s of sides) {
          rect(cherry, 0.513 * s, y, 0.478, 0.283, 0.082, 0.041);
          curve(
            gold,
            0.019,
            [
              [0.513 * s - 0.091, y + 0.019, 0.479],
              [0.513 * s - 0.077, y - 0.032, 0.533],
              [0.513 * s + 0.077, y - 0.032, 0.533],
              [0.513 * s + 0.091, y + 0.019, 0.479],
            ],
            6,
          );
        }
      }
      wood(oak, 0, 1.089, 0, 1.974, 0.138, 1.009, 0.075);
      wood(wheat, 0, 1.162, 0, 1.983, 0.04, 1.017, 0.073);
      at(-0.674, 1.181, 0.172, lamp);
      // Lacquer tray with brass dividers and a half-round plotting rule.
      at(
        0.054,
        1.181,
        0.166,
        () => {
          wood(jade, 0, 0.014, 0, 0.886, 0.034, 0.61, 0.044);
          top(
            0.045,
            0.039,
            0.057,
            () => {
              rect(cream, 0, 0, 0, 0.697, 0.438, 0.025);
              for (let j = 0; j < 4; j++) rect(honey, 0.134, 0.116 - j * 0.052, 0.004, 0.283, 0.011);
              stroke(copper, 0.005, 0.018, arc(-0.211, -0.023, 0.109, 0.109, 0, tau, 18));
              stroke(brass, 0.01, 0.045, arc(0.149, -0.119, 0.146, 0.146, 0, PI, 16));
              rect(brass, 0.149, -0.119, 0.01, 0.351, 0.043);
            },
            0.086,
          );
          for (const s of sides)
            rod(brass, 0.021, [-0.139, 0.075, -0.206], [-0.167 + 0.114 * s, 0.064, 0.174]);
          disk(bronze, -0.139, 0.083, -0.206, 0.052, 0.024);
        },
        -0.072,
      );
      for (const s of sides)
        shaft([0.622 + s * 0.092, 1.267, -0.166], [0.649 + s * 0.092, 1.267, 0.479], (l) => {
          disk(s > 0 ? cream : wheat, 0, l * 0.5, 0, 0.079, l, 10);
          disk(ruby, 0, 0.246, 0, 0.082, 0.056, 10);
          disk(bronze, 0, l + 0.003, 0, 0.056, 0.009, 10);
          disk(cream, 0, l + 0.008, 0, 0.034, 0.011, 10);
        });
    });
    finish("Survey drawers · tracking chart, lamp and dividers");
  }

  function mantel() {
    at(6.69, 1.69, 0.847, () => {
      // Enamel clock. Stand the curved case just back from the mantel lip
      // and cant the dial toward the observer on the floor below.
      for (const s of sides) {
        orb(bronze, s * 0.298, 0.065, 0.02, 0.067, 0.081, 0.094);
        panel(cherry, 0.309 * s, 0.247, 0, 0.115, 0.359, 0.245);
        panel(honey, 0.308 * s, 0.253, 0.124, 0.049, 0.234, 0.021);
      }
      panel(walnut, 0, 0.295, -0.094, 0.764, 0.437, 0.242, 0.092);
      wood(oak, 0, 0.114, 0, 0.876, 0.103, 0.36, 0.058);
      wood(gold, 0, 0.173, 0, 0.711, 0.051, 0.299);
      at(
        0,
        0.643,
        -0.051,
        () => {
          at(
            0,
            0,
            -0.113,
            () => {
              turn(
                0,
                0,
                0,
                [
                  [0, 0.416],
                  [0.205, 0.463, cherry],
                  [0.228, 0.461, bronze],
                  [0.256, 0.438, honey],
                  [0.279, 0.396, gold],
                  [0.29, 0.37, fir],
                ],
                32,
              );
            },
            0,
            half,
          );
          circle(midnight, 0, 0, 0.181, 0.342, 0, 32);
          circle(lemon, 0, 0, 0.185, 0.335, 0.32, 32);
          for (let j = 0; j < 12; j++) {
            const a = (PI * j) / 6;
            at(
              0.279 * sin(a),
              0.279 * cos(a),
              0.187,
              () => {
                if (j % 3) rect(cream, 0, 0, 0, 0.026, 0.051);
                else flare(0, 0, 0, 0.06, lemon);
              },
              0,
              0,
              -a,
            );
          }
          circle(lemon, -0.084, 0.074, 0.192, 0.099);
          circle(midnight, -0.041, 0.094, 0.195, 0.088);
          flare(0.119, 0.11, 0.195, 0.036, ice);
          flare(0.033, 0.157, 0.195, 0.026, white);
          stroke(white, 0.199, 0.023, [
            [0.162, 0.176],
            [0, 0],
            [-0.16, -0.059],
          ]);
          circle(gold, 0, 0, 0.206, 0.039);
        },
        0,
        -0.316,
      );
      // Little library volumes and a crock of bright flowers.
      for (let i = 0; i < 3; i++)
        at(
          -0.559,
          0.041 + 0.076 * i,
          0.117,
          () => {
            wood([fir, ruby, lagoon][i], 0, 0, 0, 0.354, 0.082, 0.421, 0.02);
            rect(cream, 0, 0, 0.212, 0.309, 0.042);
          },
          0.14 * i - 0.107,
        );
      turn(
        0.567,
        0,
        0.116,
        [
          [0, 0.087],
          [0.048, 0.126, lagoon],
          [0.189, 0.097, patina],
          [0.218, 0.054, gold],
          [0.25, 0.063, ice],
        ],
        10,
      );
      for (const s of [-1, 0, 1]) {
        const x = 0.573 + s * 0.115,
          y = s === 0 ? 0.546 : 0.395;
        rod(jade, 0.011, [0.569, 0.218, 0.117], [x, y, 0.164]);
        bloom(x, y, 0.164, 0.085, s === 0 ? wheat : coral);
      }
    });
    finish("Moon dial on the hearth");
  }

  function planets() {
    // The two floor cells behind the paired plants are isolated but
    // nonsolid. Suspend the model from the beam, leaving the floor bare.
    at(8.48, 3.204, 0.939, () => {
      rod(walnut, 0.053, [0, -0.126, -0.607], [0, -0.126, 0.077]);
      rod(oak, 0.035, [0, -0.437, -0.53], [0, -0.114, -0.077]);
      disk(gold, 0, -0.184, 0, 0.099, 0.059);
      rod(brass, 0.019, [0, -0.201, 0], [0, -0.504, 0]);
      curve(
        brass,
        0.023,
        [
          [-0.846, -0.585, 0],
          [0, -0.397, 0],
          [0.827, -0.614, 0],
        ],
        16,
      );
      orb(lemon, 0, -0.407, 0, 0.062);
      function pendant(x, from, y, draw) {
        rod(honey, 0.009, [x, from, 0], [x, y, 0], 6);
        orb(cream, x, from, 0, 0.038);
        at(x, y, 0, draw);
      }
      for (const s of sides)
        pendant(s * 0.813, -0.593, s < 0 ? -1.163 : -0.967, () => {
          at(
            0,
            0,
            0,
            () => {
              flare(0, 0, 0, 0.164, brass, 5);
              flare(0, 0, 0.008, 0.121, lemon, 5);
            },
            0,
            -0.506,
            0.25 * s,
          );
        });
      pendant(-0.39, -0.457, -0.922, () => {
        orb(0x3180bc, 0, 0, 0, 0.21, 0.208, 0.21, 14);
        at(
          0,
          0,
          0,
          () => {
            for (const [y, r] of [
              [0.063, 0.205],
              [-0.02, 0.214],
              [-0.072, 0.201],
            ])
              disk(y < 0 ? patina : ice, 0, y, 0, r, y > 0 ? 0.019 : 0.043, 16);
          },
          0,
          0.136,
          -0.42,
        );
        orb(ice, -0.036, 0.117, 0.136, 0.052, 0.029, 0.051);
      });
      pendant(0.326, -0.436, -1.397, () => {
        at(
          0,
          0,
          0,
          () => {
            orb(apricot, 0, 0, 0, 0.247, 0.239, 0.247, 16);
            at(
              0,
              0,
              0,
              () =>
                turn(
                  0,
                  0,
                  0,
                  [
                    [-0.09, 0.235],
                    [-0.045, 0.246, coral],
                    [0.014, 0.253, wheat],
                    [0.03, 0.249, honey],
                    [0.077, 0.242, lemon],
                  ],
                  20,
                ),
              0,
              half,
            );
            rod(bronze, 0.012, [-0.41, 0, 0], [0.41, 0, 0]);
            hoop(lemon, 0.413, 0.028);
            hoop(copper, 0.364, 0.017);
          },
          0,
          -1.931,
          0.348,
        );
      });
      pendant(0.569, -0.509, -0.782, () => orb(coral, 0, 0, 0, 0.079));
      pendant(-0.134, -0.404, -1.615, () => orb(gold, 0, 0, 0, 0.087));
    });
    finish("Balance mobile · stars and painted planets");
  }

  function orchard() {
    for (const [x, h, c] of [
      [7.998, 1.061, lagoon],
      [9.015, 0.863, coral],
    ])
      at(x, 0, 2, () => {
        turn(
          0,
          0,
          0,
          [
            [0, 0.251],
            [0.044, 0.302, bronze],
            [0.073, 0.297, brass],
            [0.093, 0.209, c],
            [0.324, 0.312, c],
            [0.362, 0.313, wheat],
            [0.39, 0.344, c],
            [0.469, 0.344, c],
            [0.486, 0.297, lemon],
            [0.439, 0.269, walnut],
          ],
          16,
        );
        spray(0, 0.439, 0, 0.746, 13);
        curve(
          walnut,
          0.061,
          [
            [0, 0.433, 0],
            [0.046, 0.591, 0.03],
            [-0.053, h - 0.081, 0],
            [0, h + 0.108, 0],
          ],
          7,
        );
        for (const s of sides) rod(oak, 0.036, [0, 0.558, 0], [0.183 * s, h, -0.061]);
        orb(0x217453, 0, h, 0, 0.335, 0.309, 0.314, 10);
        spray(0, h + 0.278, 0, 0.397, 9);
        for (let i = 0; i < 31; i++) {
          const t = i / 31,
            a = 2.398 * i + x,
            r = 0.209 * sqrt(1 - t);
          const stem = mix(0x166548, 0x99c845, t);
          at(
            r * sin(a),
            h - 0.054 + 0.391 * t,
            r * cos(a),
            () => {
              // Broad curled leaves, with a raised vein and paler growing tip.
              const reach = 0.258 - 0.079 * t;
              surface(4, 5, (u, v) => {
                const w = (0.008 + 0.125 * sin(PI * v) ** 0.78) * (1 - 2 * u);
                const y = (-0.16 + 0.254 * t) * v + 0.149 * sin(PI * v) - 0.435 * abs(w);
                return [w, y, reach * v, stem, (0.76 + 0.16 * v + 0.48 * t) * (u === 0.5 ? 1.32 : 0.89)];
              });
            },
            a,
          );
          if (i % 7 === 1) {
            const x = 0.363 * sin(a),
              z = 0.359 * cos(a);
            rod(jade, 0.015, [x * 0.61, h + 0.131 * t, z * 0.61], [x, h + 0.23 * t, z]);
            orb(i % 2 ? gold : coral, x, h + 0.23 * t, z, 0.081);
            orb(cream, x + 0.022, h + 0.23 * t + 0.046, z + 0.053, 0.021);
          }
        }
        for (const s of sides) bloom(s * 0.211, h + 0.153 + s * 0.083, 0.314, 0.088, white);
      });
    // A low potted rosette on 22a keeps the north approach visible.
    at(9, 0, 8, () => {
      turn(
        0,
        0,
        0,
        [
          [0, 0.23],
          [0.053, 0.277, bronze],
          [0.097, 0.213, fir],
          [0.26, 0.304, patina],
          [0.301, 0.321, wheat],
          [0.345, 0.346, lagoon],
          [0.387, 0.341, jade],
          [0.398, 0.266, brass],
          [0.351, 0.231, plum],
        ],
        14,
      );
      spray(0, 0.362, 0, 0.917, 21);
      for (let j = 0; j < 6; j++) {
        const a = 2.4 * j,
          x = 0.23 * cos(a),
          z = 0.221 * sin(a),
          y = 0.582 + 0.108 * sin(4 * j);
        rod(jade, 0.016, [0, 0.391, 0], [x, y, z]);
        bloom(x, y, z, 0.103, j % 2 ? apricot : 0xff5650);
      }
    });
    finish("Citrus and fire blossoms");
  }

  function herbBoxes() {
    // Window boxes outside the side rails. Keep the single-tile bypass
    // west of the table, the east walk and the south threshold clear.
    for (const s of sides)
      at(4.5 + 5.485 * s, 0, s < 0 ? 4.47 : 5.425, () => {
        wood(walnut, 0, 0.134, 0, 0.443, 0.377, 1.856, 0.095);
        wood(oak, 0, 0.335, 0, 0.481, 0.112, 1.957, 0.073);
        wood(honey, 0, 0.392, 0, 0.495, 0.053, 1.962, 0.061);
        wood(plum, 0, 0.416, 0, 0.388, 0.033, 1.843, 0.064);
        for (const sign of sides) wood(bronze, 0.051 * sign, 0.189, 0.597 * sign, 0.454, 0.439, 0.085, 0.03);
        for (let i = -3; i <= 3; i++) {
          const z = 0.251 * i;
          spray(0, 0.426, z, 0.575 + 0.115 * random(), 9);
          if (i % 2) {
            const x = 0.047 * cos(4 * i),
              y = 0.703 + random() * 0.12;
            rod(fir, 0.012, [0, 0.445, z], [x, y, z]);
            bloom(x, y, z, 0.115, i === s ? cream : coral);
          }
        }
      });
    finish("Cutaway · herb boxes");
  }

  function doorstep() {
    const { map } = brush;
    const gate = (map.warps[0].x + map.warps[1].x) / 2,
      edge = map.height - 0.5;
    // The cut ends of the door jambs frame the two arrow tiles. Keep
    // the whole opening flush with the boards right up to the warp.
    for (const s of sides)
      at(gate + 1.132 * s, 0, edge + 0.114, () => {
        wood(walnut, 0, 0.101, 0, 0.27, 0.384, 0.268, 0.06);
        wood(brass, 0, 0.221, 0, 0.279, 0.053, 0.279);
        wood(jade, 0, 0.323, 0, 0.241, 0.153, 0.248);
        wood(honey, 0, 0.416, 0, 0.292, 0.075, 0.29);
        disk(bronze, 0, 0.466, 0, 0.11, 0.044);
        top(0, 0.493, 0, () => flare(0, 0, 0, 0.096, lemon));
      });
    wood(bronze, gate, -0.022, edge + 0.178, 2, 0.046, 0.125);
    wood(gold, gate, 0.004, edge + 0.186, 1.911, 0.018, 0.049);
    for (const s of sides) {
      disk(lemon, gate + s * 0.86, 0.018, edge + 0.185, 0.047, 0.016, 8);
      top(gate + s * 0.86, 0.028, edge + 0.185, () => rect(bronze, 0, 0, 0, 0.054, 0.014), 0.72 * s);
    }
    finish("Brass sill · twin star finials");
  }

  rug();
  study();
  library();
  archive();
  sky();
  bonnet();
  telescope();
  mantel();
  planets();
  orchard();
  herbBoxes();
  doorstep();
  shade();

  // Warm bounce from the lamp onto the papers and from the sunrise onto
  // the instrument. Only the shaded vertex colours ship to the field.
  for (const { geometry } of root.children) {
    const { position, color } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i);
      if (z > 2 || x > 6.1) continue;
      const lamp = exp(-5 * ((x - 1.802) ** 2 + (y - 1.481) ** 2 + (z - 1.084) ** 2));
      const dawn = exp(-1.54 * ((x - 5.11) ** 2 + (y - 2.03) ** 2 + (z - 0.376) ** 2));
      const light = 0.49 * lamp + 0.24 * dawn;
      color.setXYZ(i, color.getX(i) + light, color.getY(i) + 0.51 * light, color.getZ(i) + 0.164 * light);
    }
  }
}
