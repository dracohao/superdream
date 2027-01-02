// Compile authored maps and independent field props from explicit inputs.
import fs from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
const definitions = fileURLToPath(new URL("./regions/", import.meta.url));
export function authored(key) {
  return /^\d+\.\d+$/.test(key) && fs.existsSync(definitions + key + ".mjs");
}

// Pack compilation calls the same exporter as the original app. A caller
// supplies only the cartridge, source models and the pack's texture table.
// No saved region buffers or legacy installation are inputs.
export async function compileAuthored(keys, inputs) {
  if (!keys.length || !keys.every(authored) || !inputs.rom || !inputs.out || !inputs.scene || !inputs.models)
    throw Error("Expected authored maps, ROM, output, scene and scenery model directory");
  return run(keys, inputs);
}

// Shared by the offline town and region compilers. Reading a map does not
// load models or create an output directory.
export function readCartridge(path) {
  if (fs.statSync(path).size !== 16777216) throw Error("Expected a 16 MiB US Emerald ROM (BPEE).");
  const rom = fs.readFileSync(path);
  if (createHash("sha1").update(rom).digest("hex") !== "f3ae088181bf583e55daf962a92bb46f4f1d07b7")
    throw Error("Unsupported cartridge revision");
  const read = (p) => rom.readUInt32LE(p);
  const ptr = (p) => read(p) - 0x08000000;
  const at = (p) => rom.readInt16LE(p);
  // Map scripts, event tables and links are shared. Only the active terrain changes.
  const variants = new Map(
    Object.entries(JSON.parse(fs.readFileSync(new URL("./alternate-layouts.json", import.meta.url)))),
  );
  function inspect(key, firstVisit = false) {
    const [group, number] = key.split(".").map(Number);
    if (group < 0 || group > 33 || number < 0 || number > 255) throw Error(key);
    const header = ptr(ptr(0x486578 + 4 * group) + 4 * number),
      lay = firstVisit ? ptr(0x481dd4 + 4 * (variants.get(key) - 1)) : ptr(header),
      data = ptr(lay + 12),
      e = ptr(header + 4),
      edges = ptr(header + 12);
    const width = read(lay),
      height = read(lay + 4);
    if (!width || !height || (width + 15) * (height + 14) > 10240) throw Error(key);
    const cell = (x, z) =>
      x < 0 || z < 0 || x >= width || z >= height ? 0xfff : at(data + 2 * (x + z * width));
    const list = (p, n, stride, parse) => Array.from({ length: n }, (_, i) => parse(p + i * stride));
    const coords = (p) => ({ x: at(p), z: at(p + 2) });
    const traits = [16, 20].map((offset) => ptr(ptr(lay + offset) + 16));
    // Use the cartridge's tileset, not a palette heuristic. In particular
    // a tidal edge can have both surfable and solid reef metatiles.
    const behavior = (x, z) => {
      const tile = cell(x, z) & 1023;
      return rom[traits[tile >> 9] + 2 * (tile & 511)];
    };
    function water(x, z) {
      const b = behavior(x, z);
      return (b >= 0x10 && b <= 0x15) || (b >= 0x50 && b <= 0x53) || [0x19, 0x22, 0x2a].includes(b);
    }
    return {
      key,
      group,
      number,
      width,
      height,
      firstVisit,
      dimensions: inspect,
      layout: lay + 0x8000000,
      tile: (x, z) => cell(x, z) & 1023,
      solid: (x, z) => !!(cell(x, z) & 0xc00),
      water,
      behavior,
      warps: list(ptr(e + 8), rom[e + 1], 8, (p) => ({
        ...coords(p),
        to: rom[p + 7] + "." + rom[p + 6],
      })),
      events: list(ptr(e + 4), rom[e], 24, (p) => ({
        ...coords(p + 4),
        id: rom[p],
        gfx: rom[p + 1],
      })),
      signs: list(ptr(e + 16), rom[e + 3], 12, coords),
      connections:
        edges < 0
          ? []
          : list(ptr(edges + 4), read(edges), 12, (p) => ({
              direction: read(p),
              offset: rom.readInt32LE(p + 4),
              to: rom[p + 8] + "." + rom[p + 9],
            })),
    };
  }
  return { inspect, variants };
}

export async function compileObjects(inputs) {
  return run(["10.0"], inputs, true);
}

async function run(names, inputs, objects = false) {
  const { inspect, variants } = readCartridge(inputs.rom);
  const target = inputs.out + "/";
  const T = await import("three");
  const { regionBrush, loadBrushModels } = await import("./regionBrush.mjs");
  const scenery = await loadBrushModels(inputs.models);
  const { ledgeLand } = await import("./ledgeLand.mjs");
  const out = target + "regions/";
  const idFor = (key) => {
    const [g, n] = key.split(".").map(Number);
    return g + n * 256;
  };
  fs.mkdirSync(out, { recursive: true });
  const scene = JSON.parse(fs.readFileSync(inputs.scene));
  const leaves = scene.chunks.find((c) => c.material === 2)?.tex;
  if (
    !Number.isSafeInteger(leaves) ||
    leaves <= 0 ||
    !Number.isSafeInteger(scene.textures) ||
    leaves >= scene.textures
  )
    throw Error("Missing branch atlas in the selected town scene");
  // One interleaved vertex layout, shared with the town and battle packs.
  // Chunk-local positions fit even the largest maps at submillimetre precision.
  class Archive {
    chunks = [];
    data = [];
    bytes = 0;
    geometry({ points, indices, material = 0, tex = 0, base, lap }, x, z, instance = false) {
      const n = points.length / 12;
      const bytes = Buffer.alloc(n * 20),
        s = new Int16Array(bytes.buffer, bytes.byteOffset),
        u = new Uint8ClampedArray(bytes.buffer, bytes.byteOffset, bytes.length);
      let top = 0,
        radius = 0;
      for (let i = 0; i < n; i++) {
        const j = i * 12,
          k = i * 10,
          l = i * 20;
        const dx = points[j] - x,
          h = points[j + 1],
          dz = points[j + 2] - z;
        if (!(Math.max(Math.abs(dx), Math.abs(dz), Math.abs(h)) < 42.6))
          throw Error("Move large geometry into smaller pieces");
        radius = Math.max(radius, Math.abs(dx), Math.abs(dz));
        top = Math.max(top, h);
        s[k] = Math.round(dx * 768);
        s[k + 1] = Math.round(h * 768);
        s[k + 2] = Math.round(dz * 768);
        s[k + 3] = Math.round(points[j + 9] * 1024);
        s[k + 4] = Math.round(points[j + 10] * 1024);
        for (let a = 0; a < 3; a++) {
          u[l + 10 + a] = 128 + 127 * points[j + 3 + a];
          u[l + 14 + a] = Math.sqrt(Math.max(0, points[j + 6 + a])) * 160;
        }
        u[l + 13] = points[j + 11] * 255;
        u[l + 17] = lap ? 255 * lap[i] : instance ? 1 : 0;
        // The ground a blade stands on, where that is raised.
        if (base) bytes.writeUInt16LE(Math.round(768 * Math.max(0, base.get(i) ?? 0)), l + 18);
      }
      const index = Buffer.from(new Uint32Array(indices).buffer);
      if (!indices.length || indices.some((i) => i < 0 || i >= n) || indices.length % 3 !== 0)
        throw Error("Invalid triangles");
      const chunk = {
        start: this.bytes + bytes.length,
        count: indices.length,
        vertex: this.bytes,
        material,
        tex,
        x,
        z,
        top,
        radius: radius + 0.1,
        yaw: 0,
        scale: 1,
      };
      this.bytes += bytes.length + index.length;
      this.data.push(bytes, index);
      return chunk;
    }
  }
  class Batch {
    points = [];
    indices = [];
    constructor(material, tex) {
      this.material = material;
      this.tex = tex;
    }
    get count() {
      return this.points.length / 12;
    }
    point(x, y, z, c, w = 0, nx = 0, ny = 1, nz = 0, u = 0, v = 0) {
      this.points.push(x, y, z, nx, ny, nz, c.r, c.g, c.b, u, v, w);
    }
  }
  function build(map, props = []) {
    const archive = new Archive(),
      parts = new Map(),
      instances = new Map();
    const batch = (x, z, kind = 0, tex = 0) => {
      const cx = Math.floor((x + 0.5) / 5) * 5 + 2,
        cz = Math.floor((z + 0.5) / 5) * 5 + 2;
      const key = [cx, cz, kind, tex].join(",");
      if (!parts.has(key)) parts.set(key, { x: cx, z: cz, batch: new Batch(kind, tex) });
      return parts.get(key).batch;
    };
    const pt = new T.Vector3(),
      n = new T.Vector3(),
      c = new T.Color(),
      mat = new T.Matrix3();
    function bake(root, single) {
      root.updateMatrixWorld(true);
      root.traverseVisible((mesh) => {
        if (!mesh.isMesh) return;
        const g = mesh.geometry,
          a = g.attributes;
        if (!a.normal) g.computeVertexNormals();
        g.computeBoundingBox();
        const mid = g.boundingBox.getCenter(pt).applyMatrix4(mesh.matrixWorld);
        const b = single || batch(mid.x, mid.z, mesh.userData.fieldMaterial || 0);
        const base = b.count;
        mat.getNormalMatrix(mesh.matrixWorld);
        for (let j = 0; j < a.position.count; j++) {
          pt.fromBufferAttribute(a.position, j).applyMatrix4(mesh.matrixWorld);
          n.fromBufferAttribute(a.normal, j).applyMatrix3(mat).normalize();
          if (a.color) c.fromBufferAttribute(a.color, j);
          else c.copy(mesh.material.color);
          b.point(pt.x, pt.y, pt.z, c, 0, n.x, n.y, n.z);
        }
        for (let i = 0; i < (g.index?.count ?? a.position.count); i++)
          b.indices.push(base + (g.index ? g.index.getX(i) : i));
      });
    }
    function instance(key, factory, x, z, yaw, scale) {
      // Keep collectible tiles visible through foreground trees. A constant
      // cutback avoids revealing the object only after walking onto it.
      if (key === "tree")
        for (const p of props) {
          const distance = Math.max(
            Math.abs(p.x - x),
            p.gfx === 59 ? Math.abs(z - p.z - 1.1) * 0.54 : Math.abs(z - p.z - 1.45) * 0.71,
          );
          scale = Math.min(scale, 0.24 + 0.39 * T.MathUtils.smoothstep(distance, 1.45, 3.06));
        }
      if (!instances.has(key)) {
        const pieces = factory();
        instances.set(
          key,
          pieces.map((b) => archive.geometry(b, 0, 0, key === "tree")),
        );
      }
      for (const part of instances.get(key))
        archive.chunks.push({
          ...part,
          x,
          z,
          yaw,
          scale,
          radius: part.radius * scale * 1.414,
          top: part.top * scale,
        });
    }
    function finish(root, land, coast) {
      bake(root);
      if (coast) for (const { batch } of parts.values()) if (batch.material < 2) coast.trim(batch);
      if (land) {
        land.raise(
          [...parts.values()].map((p) => p.batch),
          batch,
        );
        for (const c of archive.chunks) {
          const y = land.height(c.x, c.z);
          if (y > 0.004) c.y = Math.round(y * 1000) / 1000;
        }
      }
      for (const { x, z, batch } of parts.values())
        if (batch.indices.length) archive.chunks.push(archive.geometry(batch, x, z));
      archive.chunks.sort((a, b) => a.tex - b.tex || a.vertex - b.vertex);
      return archive;
    }
    return { batch, instance, Batch, bake, finish, leaves };
  }

  // These meshes use the same positions, normals and palette as regional
  // scenery. Keep them separate so a save flag can remove the entire object.
  async function compileProps(builder, subset) {
    const { models, branches } = await import("./props.mjs");
    const dest = target + "props/";
    const write = (path, data) => {
      const temp = dest + path + "." + process.pid;
      fs.writeFileSync(temp, data);
      fs.renameSync(temp, dest + path);
    };
    let total = 0;
    for (const [name, root] of subset ?? models()) {
      const archive = new Archive(),
        batch = new builder.Batch(0, 0);
      builder.bake(root, batch);
      const { count, top, radius, start } = archive.geometry(batch, 0, 0);
      const chunk = {
        actor: 450,
        material: 0,
        tex: 0,
        vertex: 0,
        poses: 1,
        stride: start,
        start,
        count,
        top,
        left: -radius,
        right: radius,
        near: -radius,
        far: radius,
      };
      const meta = { bytes: archive.bytes, textures: 1, chunks: [chunk] };
      fs.mkdirSync(dest + name, { recursive: true });
      write(name + "/scene.bin", Buffer.concat(archive.data));
      write(name + "/scene.json", JSON.stringify(meta));
      total++;
    }
    if (!subset) write("branches.json", JSON.stringify(branches));
    console.log(total, "field props");
  }

  async function compileLift() {
    const { cabin, door, mountain } = await import("./skyway.mjs");
    const builder = build();
    await compileProps(builder, [
      ["gondola", cabin()],
      ["gondola-door", door()],
    ]);
    const archive = builder.finish(mountain());
    // Group 254 is deliberately outside the real map group range.
    exportPack(
      "254.0",
      {
        id: 254,
        name: "Mt. Chimney",
        indoor: false,
        width: 49,
        height: 40,
        links: [],
        actors: {},
        graphics: {},
        buildings: [],
        bytes: archive.bytes,
        chunks: archive.chunks,
      },
      archive,
    );
  }

  if (objects) {
    await compileLift();
    await compileProps(build());
    // The Dynamo key is authored alongside the gym's movable switches.
    await compileRegion("10.0", false);
    return;
  }
  for (const key of names) {
    await compileRegion(key, false);
    if (variants.has(key)) await compileRegion(key, true);
  }
  return { leaves };

  // The sea, lake or river of a map and any smaller water, taken as one.
  async function coasts(spec, map, builder) {
    if (!spec.shore) return;
    const { shoreline } = await import("./shoreline.mjs"),
      main = await shoreline(spec.shore, map, inspect, builder);
    if (!spec.pools) return main;
    const all = [main];
    for (const pool of spec.pools) all.push(await shoreline(pool, map, inspect, builder, true));
    return {
      ...main,
      draw: () => all.forEach((c) => c.draw()),
      trim: (batch) => all.forEach((c) => c.trim(batch)),
      ground: {
        afloat: (x, z) => all.some((c) => c.ground.afloat(x, z)) || undefined,
        wet: (x, z) => all.some((c) => c.ground.wet(x, z)),
        bank: (u, v) => Math.min(...all.map((c) => c.ground.bank(u, v))),
      },
    };
  }

  async function compileRegion(key, firstVisit) {
    const spec = await import(pathToFileURL(definitions + key + ".mjs"));
    const map = inspect(key, firstVisit),
      props = map.events.filter(
        (a) =>
          [59, 60, 82].includes(a.gfx) || (a.gfx === 86 && !(spec.smashBeds && spec.actors?.[a.id] === 0)),
      ),
      builder = build(map, props),
      indoor = !!spec.indoor;
    const propIDs = props.map((a) => a.id);
    const staticEvents = map.events.filter((a) => !propIDs.includes(a.id));
    const land = ledgeLand({ ...map, indoor }, key);
    const coast = await coasts(spec, map, builder);
    const brush = await regionBrush({ ...map, ...coast?.ground, events: staticEvents }, builder, scenery);
    await spec.default(brush, coast);
    coast?.draw();
    // Keep the artist's contacts and switch mesh in the same coordinate
    // system as the floor. The app drives them from live metatile changes.
    const circuit = key === "10.0" ? spec.anchors : undefined;
    if (circuit) {
      for (const beam of circuit.beams) {
        if (![beam.on, beam.off].includes(map.tile(beam.x, beam.z)))
          throw Error("Unexpected circuit cell " + beam.id);
      }
      const keys = circuit.switches.map((key) => {
        const model = brush.root.getObjectByName(key.id);
        if (!model || map.tile(key.x, key.z) !== key.raised)
          throw Error("Unexpected circuit switch " + key.id);
        model.removeFromParent();
        model.position.set(-key.x, 0, -key.z);
        return model;
      });
      if (objects) return compileProps(builder, [["dynamo-key", keys[0]]]);
    }
    // This early map authored a fixed harvest in a named mesh, independent
    // of its object events. Retire it when the live plots take its place.
    if (key === "0.18" && propIDs.length) brush.root.getObjectByName("Berry garden")?.removeFromParent();
    if (!indoor && !map.connections.some((c) => c.direction === 2)) {
      // Carry the tree line above edge gardens beyond the high camera's
      // view. Keep adjoining routes open.
      const orchard = props.find((p) => p.gfx === 60 && p.z < 5);
      if (orchard)
        for (let i = -6; i <= 6; i++)
          brush.tree(orchard.x + 2.4 * i, -3.28 + 0.31 * Math.cos(i * 8), 1.38 + 0.16 * Math.sin(i * 4.6));
    }
    if (!indoor) brush.terrain();
    const archive = builder.finish(brush.root, land, coast);
    const links = map.connections
      .filter((c) => c.direction <= 4)
      .map(({ direction: d, offset: o, to }) => {
        const adj = inspect(to);
        return {
          id: idFor(to),
          x: d < 3 ? o : d === 3 ? -adj.width : map.width,
          z: d > 2 ? o : d === 2 ? -adj.height : map.height,
        };
      });
    const actors = { ...spec.actors };
    for (const id of propIDs) delete actors[id];
    for (const a of staticEvents) {
      if (actors[a.id] !== undefined) continue;
      if (spec.liveActor?.(a)) continue;
      throw new Error("Unassigned actor " + key + "/" + a.id + " (graphic " + a.gfx + ")");
    }
    const packKey = firstVisit ? map.group + "." + (256 + map.number) : key;
    const info = {
      id: idFor(packKey),
      name: spec.name ?? key,
      indoor,
      width: map.width,
      height: map.height,
      links,
      actors,
      propIDs,
      berths: spec.berths,
      fieldModels: spec.fieldModels,
      circuit,
      graphics: Object.fromEntries(map.events.map(({ id, gfx }) => [id, gfx])),
      buildings: brush.buildings,
      relief: land?.relief(),
      at: coast?.at,
      bytes: archive.bytes,
      chunks: archive.chunks,
    };
    exportPack(packKey, info, archive);
  }
  function exportPack(key, info, archive) {
    if (info.bytes <= 0 || info.bytes > 134217728) throw Error("Pack size out of range " + key);
    for (const [ext, data] of [
      [".bin", Buffer.concat(archive.data)],
      [".json", JSON.stringify(info)],
    ]) {
      const dest = out + key + ext,
        tmp = dest + "." + process.pid;
      fs.writeFileSync(tmp, data);
      fs.renameSync(tmp, dest);
    }
    console.log(key, info.name, info.chunks.length, "draws", Math.round(info.bytes / 1024) + " KiB");
  }
}
