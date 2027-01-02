// Pack authored meshes, texture atlases for the native renderer.
import fs from "node:fs";
import { withTown } from "./town/compile.mjs";

export async function exportTown(options) {
  const dest = options.out + "/";
  await withTown(options, async (p, data) => {
    fs.mkdirSync(dest, { recursive: true });
    await p.route("**/compile/*", (r) => {
      const name = r.request().url().split("/").pop();
      if (!/^(scene\.bin|t\d+\.png)$/.test(name)) throw Error(name);
      fs.appendFileSync(dest + name + ".partial", r.request().postDataBuffer());
      return r.fulfill({ body: "ok" });
    });
    const result = await p.evaluate(async (data) => {
      const { build, T } = await import("/scene.js");
      const terrain = build(data);
      const textures = [null],
        chunks = [];
      let offset = 0;
      async function send(name, arr) {
        const data = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
        for (let n = 0; n < data.length; n += 4194304) {
          const res = await fetch("/compile/" + name, {
            method: "POST",
            body: data.subarray(n, n + 4194304),
          });
          if (!res.ok) throw Error("transfer failed");
        }
      }
      async function texture(map) {
        if (!map) return 0;
        if (textures.includes(map)) return textures.indexOf(map);
        const id = textures.push(map) - 1,
          c = document.createElement("canvas"),
          im = map.image;
        c.width = im.width;
        c.height = im.height;
        const ctx = c.getContext("2d");
        if (map.flipY) {
          ctx.scale(1, -1);
          ctx.translate(0, -c.height);
        }
        ctx.drawImage(im, 0, 0);
        const png = await new Promise((resolve) => c.toBlob(resolve));
        await send("t" + id + ".png", new Uint8Array(await png.arrayBuffer()));
        return id;
      }
      // Packed, little endian 20 byte vertices: xyz, uv, normal, wind, color, tree.
      const pt = new T.Vector3(),
        normal = new T.Vector3(),
        c = new T.Color(),
        matrix = new T.Matrix4(),
        nx = new T.Matrix3();
      function pack(m, g, trans, instance = 0) {
        const a = g.attributes,
          n = a.position.count;
        const buf = new ArrayBuffer(n * 20),
          b = new Uint8ClampedArray(buf),
          s = new Int16Array(buf);
        nx.getNormalMatrix(trans);
        for (let i = 0; i < n; i++) {
          if (m.isSkinnedMesh) m.getVertexPosition(i, pt);
          else pt.fromBufferAttribute(a.position, i);
          pt.applyMatrix4(trans);
          normal.fromBufferAttribute(a.normal, i).applyMatrix3(nx).normalize();
          if (m.isInstancedMesh) m.getColorAt(instance, c);
          else if (a.color) c.fromBufferAttribute(a.color, i);
          else c.copy(m.material.color);
          const k = i * 10,
            j = i * 20;
          s[k] = Math.round(pt.x * 768);
          s[k + 1] = Math.round(pt.y * 768);
          s[k + 2] = Math.round(pt.z * 768);
          s[k + 3] = Math.round((a.uv?.getX(i) || 0) * 1024);
          s[k + 4] = Math.round((a.uv?.getY(i) || 0) * 1024);
          b[j + 10] = 128 + normal.x * 127;
          b[j + 11] = 128 + normal.y * 127;
          b[j + 12] = 128 + normal.z * 127;
          b[j + 13] = (a.bladeHeight?.getX(i) || 0) * 255;
          b[j + 14] = Math.sqrt(c.r) * 160;
          b[j + 15] = Math.sqrt(c.g) * 160;
          b[j + 16] = Math.sqrt(c.b) * 160;
          b[j + 17] = a.anchor?.getZ(m.isInstancedMesh ? instance : i) === 1 ? 1 : 0;
        }
        return new Uint32Array(buf);
      }
      async function emit(vertices, index, material, tex, actor = 0, poses = 1) {
        const count = vertices.length / 5 / poses;
        const buckets = new Map();
        const pos = new Int16Array(vertices.buffer, vertices.byteOffset);
        for (let i = 0; i < index.length; i += 3) {
          const j = index[i] * 10,
            x = pos[j] / 768,
            z = pos[j + 2] / 768;
          if (!actor && (x < -10 || x > 30 || z < -17 || z > 29)) continue;
          const key = actor ? 0 : Math.floor(x / 5) + 64 * Math.floor(z / 5);
          if (!buckets.has(key)) buckets.set(key, []);
          buckets.get(key).push(index[i], index[i + 1], index[i + 2]);
        }
        const remap = new Int32Array(count).fill(-1);
        const order = [],
          indices = [];
        for (const ids of buckets.values()) {
          const start = indices.length;
          let left = 100,
            right = -100,
            near = 100,
            far = -100,
            top = 0;
          for (const i of ids) {
            if (remap[i] < 0) {
              remap[i] = order.length;
              order.push(i);
            }
            indices.push(remap[i]);
            const x = pos[i * 10] / 768,
              z = pos[i * 10 + 2] / 768;
            left = Math.min(x, left);
            right = Math.max(x, right);
            near = Math.min(z, near);
            far = Math.max(z, far);
            top = Math.max(top, pos[i * 10 + 1] / 768);
          }
          chunks.push({
            material,
            tex,
            actor,
            poses,
            start: start * 4,
            count: indices.length - start,
            left,
            right,
            near,
            far,
            top,
          });
        }
        const v = new Uint32Array(order.length * 5 * poses);
        let dst = 0;
        for (let t = 0; t < poses; t++)
          for (const i of order) {
            let src = (i + t * count) * 5;
            for (let u = 0; u < 5; u++) v[dst++] = vertices[src++];
          }
        for (const chunk of chunks.slice(-buckets.size || chunks.length)) {
          chunk.vertex = offset;
          chunk.stride = order.length * 20;
          chunk.start += offset + v.byteLength;
        }
        if (v.length) {
          await send("scene.bin", v);
          await send("scene.bin", new Uint32Array(indices));
          offset += v.byteLength + indices.length * 4;
        }
      }
      terrain.updateMatrixWorld(true);
      for (const m of terrain.children) {
        if (!m.isMesh || m.material.isShaderMaterial) continue;
        const map = m.material.map;
        const kind =
          m.name === "Branchlets"
            ? 2
            : map?.name === "tiles"
              ? 3
              : map?.name === "joinery"
                ? 4
                : map?.name === "flora"
                  ? 5
                  : map
                    ? 1
                    : m.geometry.attributes.bladeHeight
                      ? 6
                      : m.material.customProgramCacheKey() === "gravel"
                        ? 7
                        : 0;
        let g = m.geometry;
        if (m.isInstancedMesh && g.attributes.position.count === 240) {
          const proxy = new T.IcosahedronGeometry(1, 0);
          proxy.setAttribute("anchor", g.attributes.anchor);
          g = proxy;
        }
        const size = g.attributes.position.count,
          times = m.count ?? 1,
          ix = g.index?.array ?? Uint32Array.from({ length: size }, (_, i) => i);
        const verts = new Uint32Array(times * size * 5),
          indices = new Uint32Array(times * ix.length);
        for (let j = 0; j < times; j++) {
          if (m.isInstancedMesh) m.getMatrixAt(j, matrix);
          else matrix.copy(m.matrixWorld);
          verts.set(pack(m, g, matrix, j), j * size * 5);
          for (let u = 0; u < ix.length; u++) indices[j * ix.length + u] = j * size + ix[u];
        }
        await emit(verts, indices, kind, await texture(map));
      }
      console.log("Terrain MB", offset / 1e6);
      return { chunks, textures: textures.length, bytes: offset };
    }, data);
    for (const name of fs.readdirSync(dest))
      if (/^(scene\.bin|t\d+\.png)\.partial$/.test(name))
        fs.renameSync(dest + name, dest + name.slice(0, -8));
    if (fs.statSync(dest + "scene.bin").size !== result.bytes) throw Error("size mismatch");
    fs.writeFileSync(dest + "scene.json", JSON.stringify(result));
    console.log(result.chunks.length, "chunks", result.textures - 1, "PNG textures");
  });
}
