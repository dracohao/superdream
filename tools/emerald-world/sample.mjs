// A two-draw renderer fixture made with the same writer as the family maps.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import * as THREE from "three";
import { archive } from "./world/livekit/native.mjs";
import { png } from "./scenery/natureKit.mjs";
import { checkScene } from "./validate.mjs";

export function sample(out) {
  const writer = archive(1);
  writer.use(THREE);
  const ground = writer.batch(2, 2);
  const moss = new THREE.Color(0.25, 1, 0.0625);
  for (const [x, z] of [
    [1, 1],
    [1, 3],
    [3, 3],
    [3, 1],
  ])
    ground.point(x, 0, z, moss);
  ground.indices.push(0, 1, 2, 0, 2, 3);
  const leaf = writer.batch(2, 2, 2, 1);
  for (const [u, v] of [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ])
    leaf.point(1.5 + u, v, 2, new THREE.Color(1, 1, 1), v, 0, 0, 1, u, v);
  leaf.indices.push(0, 1, 2, 0, 2, 3);
  const { chunks, data } = writer.finish(new THREE.Group(), { raise() {}, height: () => 0 });
  const image = png(64, 64, (x, y) => {
    const t = y / 63,
      width = 24 * Math.sin(Math.PI * t);
    return [t, 0.65, 0.09, Math.abs(x - 31.5) < width ? 1 : 0];
  });
  mkdirSync(dirname(out), { recursive: true });
  mkdirSync(out);
  writeFileSync(join(out, "t1.png"), image);
  writeFileSync(join(out, "scene.bin"), data);
  writeFileSync(
    join(out, "scene.json"),
    JSON.stringify({ bytes: data.length, textures: 2, chunks }, null, 2),
  );
  checkScene(join(out, "scene"));
}
