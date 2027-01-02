import { fallbackRoles } from "../outfits/roles.mjs";
import { regionObjects } from "../boulders/objects.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Color, Group, Matrix3, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from "three";
import { archive } from "../../world/livekit/native.mjs";

const integer = (n, lo, hi) => Number.isInteger(n) && lo <= n && n <= hi;

function native(key) {
  if (typeof key !== "string" || !/^\d+\.\d+$/.test(key)) throw Error("Invalid map key");
  const [g, m] = key.split(".").map(Number);
  if (key !== g + "." + m || g > 255 || m > 511) throw Error("Invalid map key");
  return g + 256 * m;
}

// Renderer uses HumanCatalog's live outfit first. These are the existing
// regional town-model aliases for events without a resolved outfit. Values
// name models in scene.json (and the two rescue actors), never event IDs.
const rigs = {
  6: 1,
  8: 1,
  10: 1,
  12: 1,
  14: 1,
  32: 1,
  47: 1,
  53: 1,
  131: 1,
  17: 2,
  19: 2,
  23: 2,
  25: 2,
  33: 2,
  39: 2,
  44: 2,
  49: 2,
  50: 2,
  51: 2,
  55: 2,
  65: 2,
  95: 2,
  96: 2,
  110: 2,
  119: 2,
  121: 2,
  124: 2,
  126: 2,
  127: 2,
  195: 2,
  219: 2,
  223: 2,
  5: 3,
  7: 3,
  9: 3,
  11: 3,
  13: 3,
  15: 3,
  31: 3,
  35: 3,
  36: 3,
  37: 3,
  38: 3,
  42: 3,
  54: 3,
  56: 3,
  100: 3,
  117: 3,
  132: 3,
  135: 3,
  189: 3,
  213: 3,
  16: 4,
  18: 4,
  20: 4,
  22: 4,
  24: 4,
  26: 4,
  30: 4,
  34: 4,
  40: 4,
  45: 4,
  52: 4,
  58: 4,
  84: 4,
  85: 4,
  123: 4,
  125: 4,
  128: 4,
  130: 4,
  139: 4,
  215: 4,
  43: 7,
  57: 7,
  68: 7,
  105: 7,
  118: 7,
  120: 7,
  122: 7,
  21: 8,
  27: 8,
  29: 8,
  46: 8,
  48: 8,
  64: 8,
  66: 8,
  67: 8,
  83: 8,
  116: 8,
  129: 8,
  133: 8,
  134: 8,
  196: 8,
  218: 8,
  97: 400,
  98: 288,
};

// Zero suppresses a town fallback while retaining the event and its graphic.
// These graphics have dedicated HumanCatalog packs in the cast roster.
const liveOutfits = new Set([
  41,
  141,
  197,
  198,
  204,
  205,
  206,
  207,
  211,
  212,
  214,
  221,
  222,
  99,
  190,
  234, // Supplemental live wardrobe (artist, contest judge, expedition leader).
]);

// HumanCatalog resolves these roles, field creatures and collectible
// miniatures through the mounted generation. They keep live actor poses.
const fieldModels = new Set([
  28, 115, 227, 142, 143, 154, 155, 156, 162, 163, 200, 201, 202, 203, 208, 209, 210, 220, 225, 226, 228, 229,
  232, 237, 238,
]);

// Match the native pose handlers. Adding these objects to propIDs would
// remove their live poses before rendering. A graphic can be reused outside
// the scene that draws it (for example, the statues outside OrbitGym).
function hasLiveActor(style, map, id) {
  switch (style) {
    case 87:
      return true; // PropCatalog handles boulders by pose.
    case 199:
      return map === 0x1a00 || map === 0x6118 || map === 0x6218; // Field fossils
    case 233:
      return map === 0x3a1a; // Moving puzzle piece
    case 88:
      return map === 0x0b00 || (map % 256 === 0 && map >= 0x1300 && map <= 0x1800); // Ferry.serves
    case 114:
      return (map === 19 || map === 0x113) && id === 2; // CableRide.station and platform
    case 224:
      return map === 14 || map === 0x091d; // OrbitGym or the sliding puzzle statues
    default:
      return liveOutfits.has(style) || fieldModels.has(style);
  }
}

// The live event marks the first water tile next to the pier. Store only
// which side is open sea. A ship can subsequently move or leave entirely.
function berth(reading, x, z) {
  const water = (cell) => cell?.key === "General/368" || cell?.key === "General/369";
  if (!reading || !integer(x, 0, reading.width - 1) || !integer(z, 1, reading.height - 2)) return 0;
  const { width, cells } = reading,
    i = x + z * width;
  if (!water(cells[i]) || !cells[i + width] || !cells[i - width]) return 0;
  return Number(water(cells[i + width])) - Number(water(cells[i - width]));
}

export function bindings(records, map, reading) {
  const actors = {},
    graphics = {},
    propIDs = [],
    berths = {};
  for (const { localID: id, graphics: style, graphicsVar, x, z } of records) {
    if (!integer(id, 1, 64) || Object.hasOwn(graphics, id)) throw Error("Invalid event " + id);
    if (!integer(style, 0, 255)) throw Error("Invalid graphics " + style);
    graphics[id] = style;
    // Only the explicit, matching variable binding from the cartridge reader
    // authorizes a dynamic outfit. Keep the template byte for the runtime.
    if (graphicsVar !== undefined) {
      if (style < 240 || graphicsVar !== 0x4010 + style - 240)
        throw Error("Invalid graphics variable for event " + id);
      actors[id] = 0;
    } else if ([59, 60, 82, 86].includes(style)) propIDs.push(id);
    // The original town archive has separate delivery trucks under actor
    // keys 5 and 6. The moving boxes inside are live props in their own right.
    else if (style === 94 && map === 0x0900 && (id === 5 || id === 6)) actors[id] = id;
    else if (style === 113 && map === 0x2819) propIDs.push(id);
    else if (Object.hasOwn(rigs, style)) actors[id] = rigs[style];
    else if (style === 140) {
      const sea = berth(reading, x, z);
      if (!sea) throw Error("Unsupported graphics 140 without a berth for event " + id);
      berths[id] = sea;
      actors[id] = 0;
    } else if (hasLiveActor(style, map, id)) actors[id] = 0;
    else throw Error("Unsupported graphics " + style + " for event " + id);
  }
  fallbackRoles(actors, records);
  return regionObjects(reading, {
    actors,
    graphics,
    propIDs,
    ...(Object.keys(berths).length ? { berths } : {}),
  });
}

function neighbors({ connections, width, height }, sizes) {
  const seen = new Set();
  return connections.map(({ target, offset, direction }) => {
    const id = native(target);
    if (id >= 65536 || seen.has(id) || seen.size >= 32 || !integer(offset, -65536, 65536))
      throw Error("Invalid connection " + target);
    seen.add(id);
    const next = sizes?.[target];
    switch (direction) {
      case "south":
        return { id, x: offset, z: height };
      case "east":
        return { id, x: width, z: offset };
      case "north":
        if (integer(next?.height, 1, 1024)) return { id, x: offset, z: -next.height };
        break;
      case "west":
        if (integer(next?.width, 1, 1024)) return { id, x: -next.width, z: offset };
        break;
      default:
        throw Error("Unsupported connection " + direction);
    }
    throw Error("Missing neighbor dimensions for " + target);
  });
}

export function sculpt(parent, geometry, color, x, y, z, fieldMaterial = 0) {
  const mesh = new Mesh(
    geometry,
    new MeshBasicMaterial({ color, vertexColors: !!geometry.attributes.color }),
  );
  mesh.position.set(x, y, z);
  mesh.userData.fieldMaterial = fieldMaterial;
  parent.add(mesh);
  return mesh;
}

export function tile(parent, x, z, color, y = 0) {
  return sculpt(parent, new PlaneGeometry().rotateX(-Math.PI / 2), color, x, y, z, 1);
}

// Split even a single continuous surface across livekit's five-tile batches.
// Keep normals smooth across cuts and reuse indexed vertices within each batch.
function emit(mesh, writer) {
  const g = mesh.geometry,
    m = mesh.material,
    field = mesh.userData.fieldMaterial ?? 0;
  if (
    !mesh.isMesh ||
    mesh.isSkinnedMesh ||
    mesh.isInstancedMesh ||
    mesh.isBatchedMesh ||
    mesh.morphTargetInfluences?.length ||
    ![0, 1, 5, 6].includes(field) ||
    !m?.color?.isColor ||
    m.transparent ||
    m.opacity !== 1 ||
    m.wireframe ||
    Object.values(m).some((v) => v?.isTexture) ||
    m.isShaderMaterial ||
    !m.visible
  )
    throw Error("Expected an opaque untextured static mesh");
  const { position: p, color } = g.attributes;
  const count = g.index?.count ?? p?.count;
  if (
    p?.itemSize !== 3 ||
    !count ||
    count % 3 ||
    g.drawRange.start !== 0 ||
    g.drawRange.count < count ||
    (color && (color.itemSize !== 3 || color.count !== p.count))
  )
    throw Error("Invalid triangle attributes");
  if (g.index) {
    for (let i = 0; i < count; i++)
      if (!integer(g.index.getX(i), 0, p.count - 1)) throw Error("Invalid triangle index");
  }
  if (!g.attributes.normal) g.computeVertexNormals();
  const normal = g.attributes.normal,
    world = mesh.matrixWorld,
    det = world.determinant();
  if (normal.count !== p.count || normal.itemSize !== 3 || !Number.isFinite(det) || !det)
    throw Error("Invalid normal or transform");
  const matrix = new Matrix3().getNormalMatrix(world);
  const point = new Vector3(),
    center = new Vector3(),
    n = new Vector3(),
    tint = new Color();
  const copies = new Map();
  const index = (i) => (g.index ? g.index.getX(i) : i);
  for (let i = 0; i < count; i += 3) {
    const face = [index(i), index(i + (det < 0 ? 2 : 1)), index(i + (det < 0 ? 1 : 2))];
    center.setScalar(0);
    for (const j of face) center.add(point.fromBufferAttribute(p, j));
    center.multiplyScalar(1 / 3).applyMatrix4(world);
    const batch = writer.batch(center.x, center.z, field);
    if (!copies.has(batch)) copies.set(batch, new Map());
    const ids = copies.get(batch);
    for (const j of face) {
      if (!ids.has(j)) {
        point.fromBufferAttribute(p, j).applyMatrix4(world);
        n.fromBufferAttribute(normal, j).applyNormalMatrix(matrix);
        if (!(n.lengthSq() > 0) || !(Math.max(Math.abs(point.x), Math.abs(point.z)) <= 65530))
          throw Error("Invalid vertex or normal");
        if (color) tint.fromBufferAttribute(color, j).multiply(m.color);
        else tint.copy(m.color);
        ids.set(j, batch.count);
        batch.point(point.x, point.y, point.z, tint, 0, n.x, n.y, n.z);
      }
      batch.indices.push(ids.get(j));
    }
  }
}

export function build(reading, paint, directory) {
  const { presentation, width, height } = reading;
  const base = native(reading.id),
    id = native(presentation);
  if (
    base >= 65536 ||
    (id !== base && id !== base + 65536) ||
    !integer(width, 1, 1024) ||
    !integer(height, 1, 1024) ||
    (width + 15) * (height + 14) > 10240 ||
    reading.cells.length !== width * height
  )
    throw Error("Invalid region identity or dimensions");
  const events = bindings(reading.actors, base, reading);
  // Older baked terrain may have these same aliases without detachable models.
  if (reading.actors.some((a) => [140, 199, 233].includes(a.graphics))) events.fieldModels = true;
  const scene = new Group();
  if (paint(reading, scene)?.then) throw Error("Expected synchronous paint");
  const { indoor, neighbors: sizes, buildings = [] } = scene.userData;
  const name = scene.name || presentation;
  if (
    typeof indoor !== "boolean" ||
    typeof name !== "string" ||
    Buffer.byteLength(name) > 256 ||
    !Array.isArray(buildings) ||
    buildings.length > 1024 ||
    buildings.some((p) => !Array.isArray(p) || p.length !== 2 || !p.every((v) => integer(v, -65536, 65536)))
  )
    throw Error("Invalid scene metadata");
  const links = neighbors(reading, sizes);
  const writer = archive(0);
  writer.use({ Vector3, Color, Matrix3 });
  scene.updateMatrixWorld(true);
  scene.traverseVisible((node) => {
    if (!node.isGroup) emit(node, writer);
  });
  // Vertices already include painter-authored heights. No automatic ledges.
  const { chunks, data } = writer.finish(new Group(), { raise() {} });
  if (!integer(chunks.length, 1, 8192)) throw Error("Invalid chunk count");
  for (const chunk of chunks) chunk.top = Math.ceil(chunk.top * 768) / 768;
  const header = JSON.stringify({
    id,
    name,
    indoor,
    width,
    height,
    links,
    buildings,
    ...events,
    circuit: scene.userData.circuit,
    bytes: data.length,
    chunks,
  });
  if (Buffer.byteLength(header) > 1 << 20) throw Error("Region metadata too large");
  mkdirSync(directory, { mode: 0o700 });
  const stem = join(directory, "regions", presentation);
  mkdirSync(join(directory, "regions"));
  writeFileSync(stem + ".bin", data, { flag: "wx" });
  writeFileSync(stem + ".json", header, { flag: "wx" });
}
