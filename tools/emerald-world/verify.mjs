// Check a complete export on a renderer host without the source cartridge.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { staticMaps } from "./assembly/compose/compose.mjs";
import { checkScene } from "./validate.mjs";

function verify(root) {
  if (!root) throw Error("Usage: node verify.mjs WORLD_DIRECTORY");
  checkScene(join(root, "scene"));
  const scene = JSON.parse(readFileSync(join(root, "scene.json")));
  const leaves = scene.chunks.find((c) => c.material === 2)?.tex;
  if (!leaves || scene.textures !== 11) throw Error("Expected ten town textures including the branch atlas");
  if (statSync(join(root, "sun.bin")).size !== 1949824) throw Error("Incomplete lighting volume");
  const alternates = JSON.parse(readFileSync(new URL("./scenery/alternate-layouts.json", import.meta.url)));
  const regions = [...staticMaps, "254.0"];
  for (const id of Object.keys(alternates)) {
    const [group, n] = id.split(".");
    regions.push(group + "." + (Number(n) + 256));
  }
  const materials = new Set();
  for (const id of regions) {
    const stem = join(root, "regions", id);
    const meta = JSON.parse(readFileSync(stem + ".json"));
    const [group, n] = id.split(".").map(Number);
    if (meta.id !== group + 256 * n) throw Error("Wrong region ID for " + id);
    checkScene(stem, leaves);
    for (const c of meta.chunks) materials.add(c.material);
  }
  const props = readdirSync(join(root, "props"), { withFileTypes: true }).filter((p) => p.isDirectory());
  if (props.length !== 68) throw Error("Expected 68 prop directories");
  for (const prop of props) checkScene(join(root, "props", prop.name, "scene"));
  console.log(
    JSON.stringify({
      townChunks: scene.chunks.length,
      textures: scene.textures - 1,
      regions: regions.length,
      props: props.length,
      regionMaterials: [...materials].sort((a, b) => a - b),
    }),
  );
}
try {
  verify(process.argv[2]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
