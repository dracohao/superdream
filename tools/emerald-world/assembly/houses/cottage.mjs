import * as T from "three";

// Field units, already scaled for regionBrush. Entrance is signed east
// from the centre of the facade. Place the returned root at the warp.
export function cottage(seed, width, depth, entrance) {
  if (!Number.isSafeInteger(seed) || ![width, depth, entrance].every(Number.isFinite))
    throw new TypeError("Expected an integer seed and finite field dimensions");
  if (width < 3 || width > 10 || depth < 2 || depth > 7 || Math.abs(entrance) > width / 2 - 0.95)
    throw new RangeError("Footprint outside cottage range or insufficient jamb clearance");

  let state = seed >>> 0;
  function pick(values) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return values[Math.floor((state / 2 ** 32) * values.length)];
  }

  const root = new T.Group();
  const centre = -entrance,
    half = width / 2,
    back = -depth;
  const bark = 0x583942,
    oak = 0x995638,
    honey = 0xd88b50,
    cream = 0xffdfa1;
  const cool = entrance < 0;
  const tiles = cool ? [0x397887, 0x438e98, 0x478997, 0x518f98] : [0xb94639, 0xd35940, 0xcf513b, 0xe16947];
  const paints = new Map();
  function add(parent, name, g, color, x, y, z) {
    if (!paints.has(color)) paints.set(color, new T.MeshBasicMaterial({ color }));
    const mesh = new T.Mesh(g, paints.get(color));
    mesh.name = name;
    mesh.position.set(x, y, z);
    // The town compiler reserves 1 for fading crowns. All joinery belongs to one house.
    const anchor = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < anchor.length; i += 3) anchor.set([centre, 0, 2], i);
    g.setAttribute("anchor", new T.BufferAttribute(anchor, 3));
    parent.add(mesh);
    return mesh;
  }
  function box(parent, name, c, x, y, z, w, h, d) {
    return add(parent, name, new T.BoxGeometry(w, h, d), c, x, y, z);
  }
  function carving(parent, name, c, x, y, z, path, thickness, bevel = 0.012) {
    const g = new T.ExtrudeGeometry(path, {
      depth: thickness,
      bevelEnabled: bevel > 0,
      bevelSegments: 1,
      bevelSize: bevel,
      bevelThickness: bevel,
      curveSegments: 6,
    });
    return add(parent, name, g, c, x, y, z);
  }

  box(root, "plinth", 0x92675a, centre, 0.1, back / 2, width + 0.06, 0.2, depth + 0.06);
  box(root, "lime", cream, centre, 1.12, back / 2, width, 1.88, depth);
  // The two treads retain the brush's .76 / .80 / .67 scaling.
  for (const [name, y, z, w, d] of [
    ["step", 0.032, 0.603, 1.94, 0.593],
    ["threshold", 0.104, 0.317, 1.638, 0.494],
  ]) {
    const top = (y + 0.053) * 0.8,
      low = Math.max(0, (y - 0.053) * 0.8);
    box(root, name, 0xe1b887, 0, (top + low) / 2, z * 0.67, w * 0.76, top - low, d * 0.67);
  }
  function arch(r) {
    const s = new T.Shape();
    s.moveTo(-r, 0.12);
    s.lineTo(-r, 1.26);
    s.absarc(0, 1.26, r, Math.PI, 0, true);
    s.lineTo(r, 0.12);
    s.closePath();
    return s;
  }
  carving(root, "casing", bark, 0, 0, 0.016, arch(0.61), 0.116);
  carving(root, "door", 0x226963, 0, 0, 0.135, arch(0.465), 0.024);
  const fan = new T.Shape();
  fan.absarc(0, 0, 0.39, 0, Math.PI, false);
  fan.closePath();
  carving(root, "fanlight", 0xffbe60, 0, 1.26, 0.16, fan, 0.018, 0);
  for (const angle of [-0.8, 0, 0.8])
    box(
      root,
      "ray",
      oak,
      -0.19 * Math.sin(angle),
      1.26 + 0.19 * Math.cos(angle),
      0.19,
      0.032,
      0.38,
      0.03,
    ).rotation.z = angle;
  box(root, "rail", honey, 0, 1.26, 0.19, 0.93, 0.058, 0.048);
  add(root, "latch", new T.SphereGeometry(0.056, 8, 6), 0xffbd4a, 0.32, 0.75, 0.2);

  function windowBay(parent, x, shutter) {
    box(parent, "reveal", bark, x, 1.13, 0.036, 0.83, 0.96, 0.094);
    box(parent, "glass", 0x387281, x, 1.13, 0.087, 0.69, 0.81, 0.025);
    box(parent, "skylight", 0x80c5c3, x, 1.33, 0.102, 0.68, 0.38, 0.012);
    for (const side of [-1, 1]) box(parent, "jamb", oak, x + side * 0.38, 1.13, 0.105, 0.085, 0.92, 0.12);
    box(parent, "mullion", cream, x, 1.13, 0.12, 0.046, 0.84, 0.04);
    box(parent, "crossbar", cream, x, 1.13, 0.125, 0.69, 0.05, 0.048);
    box(parent, "sill", honey, x, 0.67, 0.112, 0.98, 0.095, 0.235);
    if (shutter) {
      box(parent, "shutter", 0x316460, x + 0.56, 1.13, 0.06, 0.23, 0.84, 0.09);
      for (let i = -2; i <= 2; i++)
        box(parent, "louvre", 0x52877a, x + 0.56, 1.13 + i * 0.143, 0.117, 0.2, 0.082, 0.04).rotation.x =
          -0.32;
    }
  }

  // A curved knee under each tie beam, mirrored in the profile so
  // region.bake never needs to reverse triangle winding.
  const shutterSide = pick([-1, 1]);
  for (const side of [-1, 1]) {
    const end = centre + side * half;
    for (const z of [0, back]) {
      box(root, "post", oak, end, 1.09, z, 0.155, 1.92, 0.155);
      const knee = new T.Shape();
      knee.moveTo(0, 0);
      knee.lineTo(-side * 0.52, 0);
      knee.quadraticCurveTo(-side * 0.13, -0.09, 0, -0.48);
      knee.closePath();
      carving(root, "knee", honey, end, 1.98, z - 0.069, knee, 0.138);
    }
    box(root, "beam", bark, centre, 2, side > 0 ? 0 : back, width + 0.32, 0.16, 0.19);
    const span = Math.abs(end) - 0.75;
    const count = Math.floor(span / 1.25);
    for (let i = 0; i < count; i++) windowBay(root, side * (0.7 + (span * (i + 0.5)) / count), false);

    const wall = new T.Group();
    wall.name = side > 0 ? "east" : "west";
    wall.rotation.y = (side * Math.PI) / 2;
    wall.position.set(end, 0, back / 2);
    root.add(wall);
    const bays = Math.floor(depth / 1.6);
    for (let i = 0; i < bays; i++) windowBay(wall, depth * ((i + 0.5) / bays - 0.5), side === shutterSide);
    box(wall, "tie", oak, 0, 1.96, 0.02, depth + 0.15, 0.13, 0.17);
  }

  const run = depth / 2 + 0.26,
    rise = Math.min(1.62, run * 0.72);
  const ridge = 2.06 + rise,
    slope = Math.atan2(rise, run);
  const gable = new T.Shape();
  gable.moveTo(-depth / 2, -0.04);
  gable.lineTo(-depth / 2, (0.26 * rise) / run);
  gable.lineTo(0, rise);
  gable.lineTo(depth / 2, (0.26 * rise) / run);
  gable.lineTo(depth / 2, -0.04);
  gable.closePath();
  carving(root, "gable", cream, centre - half, 2.06, back / 2, gable, width, 0).rotation.y = Math.PI / 2;

  // Work in slope space. Each course laps over the next one's thin
  // uphill edge. Half tiles terminate alternating rows at the bargeboards.
  const length = Math.hypot(run, rise),
    rows = Math.ceil(length / 0.37);
  const pitch = length / rows,
    span = width + 0.52,
    columns = Math.ceil(span / 0.48);
  for (const side of [-1, 1]) {
    const roof = new T.Group();
    roof.name = side === 1 ? "south" : "north";
    roof.position.set(centre, ridge, back / 2);
    roof.rotation.order = "YXZ";
    roof.rotation.set(slope, side === 1 ? 0 : Math.PI, 0);
    root.add(roof);
    box(roof, "deck", bark, 0, -0.063, length / 2, span, 0.13, length);
    box(roof, "fascia", oak, 0, -0.03, length, span + 0.02, 0.17, 0.055);
    for (let row = 0; row < rows; row++) {
      const shift = (row % 2) / 2;
      for (let j = 0; j < columns + shift; j++) {
        const a = Math.max(0, j - shift),
          b = Math.min(columns, j + 1 - shift);
        const w = ((b - a) * span) / columns - 0.009;
        const tile = new T.BoxGeometry(w, 1, pitch + 0.075, 2, 1, 1);
        const p = tile.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const lip = p.getZ(i) > 0,
            middle = p.getX(i) === 0;
          const y = (p.getY(i) > 0 ? 0.043 : 0) + (lip ? 0.05 : 0);
          p.setY(i, y + (middle ? 0.012 : 0));
          if (lip && middle) p.setZ(i, p.getZ(i) + 0.028);
        }
        tile.computeVertexNormals();
        add(roof, "shingle", tile, pick(tiles), (((a + b) / columns - 1) * span) / 2, 0, (row + 0.5) * pitch);
      }
    }
  }
  add(
    root,
    "ridge",
    new T.CylinderGeometry(0.134, 0.134, span + 0.09, 10),
    cool ? 0x286073 : 0x98363a,
    centre,
    ridge + 0.035,
    back / 2,
  ).rotation.z = Math.PI / 2;
  return root;
}
