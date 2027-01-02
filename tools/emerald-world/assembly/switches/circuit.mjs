// pair describes adjacent cells in the static reading. on/off are the
// two script states of the first cell. Green starts closed, red open.
const channels = [
  { bank: "green", pair: [552, 553], canopy: [544, 545], on: 552, off: 568 },
  { bank: "red", pair: [570, 571], canopy: [562, 563], on: 554, off: 570 },
  { bank: "green", pair: [584, 592], terminal: 576, on: 584, off: 538 },
  { bank: "red", pair: [538, 593], terminal: 579, on: 585, off: 538 },
];
const postCodes = [536, 579, 582, 583, 590];
const deck = [514, 515, 516, 521, 522, 523, 524, 566, 567, 591];

export function circuit({ width, height, cells, actors, exits }) {
  if (width !== 10 || height !== 21 || cells.length !== width * height)
    throw Error("Unsupported Circuit.sample dimensions");
  const blocked = new Set([...actors, ...exits].map(({ x, z }) => x + width * z));
  function matches(x, z, codes, collision = 0, layer = 0, elevation = 0) {
    if (x < 0 || x >= width || z < 0 || z >= height) return false;
    const c = cells[x + width * z];
    return (
      c.behavior === 0 &&
      c.layer === layer &&
      c.elevation === elevation &&
      c.collision === collision &&
      codes.some((code) => c.key === "MauvilleGym/" + code)
    );
  }
  const post = (x, z) => matches(x, z, postCodes, 1, 1) || matches(x, z, [576], 1);
  const switches = [],
    spans = [],
    supports = [];
  for (let i = 0; i < cells.length; i++) {
    const x = i % width,
      z = Math.floor(i / width);
    if (blocked.has(i)) continue;
    if (post(x, z)) supports.push({ x, z });
    if (
      matches(x, z, [517], 0, 1, 3) &&
      (matches(x - 1, z, deck) ||
        matches(x + 1, z, deck) ||
        matches(x, z - 1, deck) ||
        matches(x, z + 1, deck))
    )
      switches.push({ x, y: 0.038, z, raised: 517, pressed: 518 });

    for (const { bank, pair, canopy, terminal, on, off } of channels) {
      const dx = canopy ? 1 : 0,
        dz = 1 - dx;
      const collision = Number(bank === "green"),
        layer = collision * dx;
      if (
        !matches(x, z, [pair[0]], collision, layer) ||
        !matches(x + dx, z + dz, [pair[1]], collision, layer) ||
        blocked.has(i + dx + width * dz)
      )
        continue;
      const a = { x: x - dx, z: z - dz },
        b = { x: x + 2 * dx, z: z + 2 * dz };
      if (
        !post(a.x, a.z) ||
        !post(b.x, b.z) ||
        blocked.has(a.x + width * a.z) ||
        blocked.has(b.x + width * b.z)
      )
        continue;
      if (
        canopy
          ? !canopy.every((code, j) => matches(x + j, z - 1, [code]))
          : !matches(a.x, a.z, [terminal], 1, 1 - collision)
      )
        continue;
      spans.push({ bank, a, b, dx, dz, x, z, on, off });
    }
  }

  // Native order determines button pose keys and per-beam animation seeds.
  switches.sort((a, b) => b.z - a.z || a.x - b.x);
  switches.forEach((s, i) => {
    s.id = "Switch" + (i + 1);
  });
  spans.sort((u, v) => (u.bank === "red") - (v.bank === "red") || v.z - u.z || u.x - v.x);
  const posts = new Map();
  function register({ x, z }) {
    const id = `Post-${x}-${z}`;
    if (!posts.has(id)) posts.set(id, { id, x, y: 0.81, z });
    return id;
  }
  const beams = spans.map(({ bank, a, b, dx, dz, x, z, on, off }) => {
    const socket = (p, inset) => ({
      post: register(p),
      x: p.x + inset * dx,
      y: 0.81,
      z: p.z + inset * dz,
    });
    return {
      id: `${bank}-${dx ? "H" : "V"}-${a.x}-${a.z}`,
      bank,
      from: socket(a, 0.411),
      to: socket(b, -0.411),
      x,
      z,
      on,
      off,
      cells: [
        { x, z },
        { x: x + dx, z: z + dz },
      ],
    };
  });
  supports.forEach(register);
  return { switches, posts: [...posts.values()], beams };
}
