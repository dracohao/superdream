import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

export function checkScene(stem, leaves = 0) {
  const header = JSON.parse(readFileSync(stem + ".json"));
  const bytes = readFileSync(stem + ".bin");
  if (header.bytes !== bytes.length || !header.chunks?.length) throw Error("Incomplete scene: " + stem);
  const textures = header.textures ?? 1;
  for (let id = 1; id < textures; id++) {
    const file = join(dirname(stem), "t" + id + ".png");
    if (readFileSync(file).subarray(0, 8).toString("hex") !== "89504e470d0a1a0a")
      throw Error("Invalid PNG: " + file);
  }
  for (const { vertex, start, count, tex, material, stride = start - vertex, poses = 1 } of header.chunks) {
    const n = stride / 20;
    if (
      ![vertex, start, count, tex, material, n, poses].every(Number.isSafeInteger) ||
      vertex < 0 ||
      vertex % 4 ||
      start % 4 ||
      poses < 1 ||
      vertex + stride * poses > start ||
      n < 3 ||
      count <= 0 ||
      count % 3 ||
      start + count * 4 > bytes.length ||
      tex < 0 ||
      (header.textures === undefined ? tex !== 0 && !(material === 2 && tex === leaves) : tex >= textures) ||
      material < 0
    )
      throw Error("Invalid chunk: " + stem);
    for (let i = 0; i < count; i++)
      if (bytes.readUInt32LE(start + i * 4) >= n) throw Error("Bad vertex index: " + stem);
  }
}

// A pack sheet has already passed through the exporter's vertical UV flip.
// Resolve both slot numbers by material instead of assuming a texture order.
export function packedSheets(folder) {
  const { chunks, textures } = JSON.parse(readFileSync(join(folder, "scene.json")));
  return [3, 4, 5].map((material) => {
    const slots = new Set(chunks.filter((c) => c.material === material && c.actor === 0).map((c) => c.tex));
    const [id] = slots;
    if (
      slots.size !== 1 ||
      !Number.isSafeInteger(textures) ||
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      id >= textures
    )
      throw Error("Expected one town sheet for material " + material + " in " + folder);
    return join(folder, "t" + id + ".png");
  });
}
