import { appendFileSync, writeFileSync } from "node:fs";
import { withTown } from "./compile.mjs";

export async function bake(options) {
  await withTown(options, async (p, data) => {
    const out = options.triangles;
    writeFileSync(out, "");
    await p.exposeFunction("chunk", (b) => appendFileSync(out, Buffer.from(b, "base64")));

    await p.evaluate(async (data) => {
      const { build, T } = await import("/scene.js");
      const terrain = build(data);
      async function save(array) {
        const bytes = new Uint8Array(array.buffer);
        for (let n = 0; n < bytes.length; n += 49152)
          await window.chunk(btoa(String.fromCharCode(...bytes.subarray(n, n + 49152))));
      }
      const pt = new T.Vector3(),
        matrix = new T.Matrix4();
      for (let mesh of terrain.children) {
        // The alpha-cut leaves have live shadows. Sample only a fraction
        // of each curved shoot for the broader indirect-light bake.
        if (!mesh.isMesh || !mesh.castShadow) continue;
        const g = mesh.geometry,
          p = g.attributes.position,
          out = [];
        for (let i = 0; i < (mesh.count ?? 1); i++) {
          if (mesh.isInstancedMesh) mesh.getMatrixAt(i, matrix);
          for (let j = 0; j < (g.index?.count ?? p.count); j++) {
            if (mesh.name === "Branchlets" && Math.floor(j / 3) % 9 !== 0) continue;
            const k = g.index ? g.index.getX(j) : j;
            pt.fromBufferAttribute(p, k).applyMatrix4(matrix);
            out.push(pt.x, pt.y, pt.z);
          }
        }
        await save(new Float32Array(out));
      }
    }, data);
  });
}
