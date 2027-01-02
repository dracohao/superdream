// Family painter mesh writer. See Mesh.h for the shared vertex layout.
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
  point(x, y, z, color, wind = 0, nx = 0, ny = 1, nz = 0, u = 0, v = 0) {
    this.points.push(x, y, z, nx, ny, nz, color.r, color.g, color.b, u, v, wind);
  }
}

export function archive(leaves) {
  const groups = new Map(),
    models = new Map(),
    chunks = [],
    buffers = [];
  let bytes = 0,
    T;

  function batch(x, z, material = 0, tex = 0) {
    const mid = (a) => 5 * Math.floor((a + 0.5) / 5) + 2;
    const key = [mid(x), mid(z), material, tex].join();
    if (!groups.has(key))
      groups.set(key, {
        x: mid(x),
        z: mid(z),
        b: new Batch(material, tex),
      });
    return groups.get(key).b;
  }

  function bake(root, target) {
    const p = new T.Vector3(),
      n = new T.Vector3(),
      color = new T.Color();
    root.updateMatrixWorld(true);
    root.traverseVisible((mesh) => {
      if (!mesh.isMesh) return;
      const g = mesh.geometry,
        a = g.attributes;
      if (!a.normal) g.computeVertexNormals();
      g.computeBoundingBox();
      g.boundingBox.getCenter(p).applyMatrix4(mesh.matrixWorld);
      const b = target ?? batch(p.x, p.z, mesh.userData.fieldMaterial);
      const normals = new T.Matrix3().getNormalMatrix(mesh.matrixWorld),
        base = b.count;
      for (let i = 0; i < a.position.count; ++i) {
        p.fromBufferAttribute(a.position, i).applyMatrix4(mesh.matrixWorld);
        n.fromBufferAttribute(a.normal, i).applyNormalMatrix(normals);
        if (a.color) color.fromBufferAttribute(a.color, i);
        else color.copy(mesh.material.color);
        b.point(p.x, p.y, p.z, color, 0, n.x, n.y, n.z);
      }
      for (let i = 0; i < (g.index?.count ?? a.position.count); ++i)
        b.indices.push(base + (g.index ? g.index.getX(i) : i));
    });
  }

  function pack(b, x, z, tree = false) {
    const { points: p, indices, material, tex, count: n } = b;
    if (
      !Number.isInteger(n) ||
      n < 3 ||
      !p.every(Number.isFinite) ||
      !indices.length ||
      indices.length % 3 ||
      indices.some((i) => !Number.isInteger(i) || i < 0 || i >= n)
    )
      throw Error("Invalid brush geometry");
    if (![0, 1, 2, 5, 6].includes(material) || tex !== (material === 2 ? leaves : 0))
      throw Error("Unsupported material or texture");
    const size = 20 * n + 4 * indices.length;
    if (bytes + size > 128 * 1024 ** 2) throw Error("Region too large");
    const data = Buffer.alloc(size),
      u = new Uint8ClampedArray(data.buffer, data.byteOffset, size);
    let top = 0,
      radius = 0;
    for (let i = 0; i < n; ++i) {
      const j = 12 * i,
        k = 20 * i,
        dx = p[j] - x,
        dz = p[j + 2] - z;
      radius = Math.max(radius, Math.abs(dx), Math.abs(dz));
      top = Math.max(top, p[j + 1]);
      data.writeInt16LE(Math.round(dx * 768), k);
      data.writeInt16LE(Math.round(p[j + 1] * 768), k + 2);
      data.writeInt16LE(Math.round(dz * 768), k + 4);
      data.writeInt16LE(Math.round(p[j + 9] * 1024), k + 6);
      data.writeInt16LE(Math.round(p[j + 10] * 1024), k + 8);
      for (let a = 0; a < 3; ++a) {
        u[k + 10 + a] = 128 + 127 * p[j + 3 + a];
        u[k + 14 + a] = 160 * Math.sqrt(Math.max(0, p[j + 6 + a]));
      }
      u[k + 13] = p[j + 11] * 255;
      u[k + 17] = Number(tree);
      data.writeUInt16LE(Math.round(768 * Math.max(0, b.base?.get(i) ?? 0)), k + 18);
    }
    indices.forEach((index, i) => data.writeUInt32LE(index, 20 * n + 4 * i));
    const vertex = bytes;
    buffers.push(data);
    bytes += size;
    return {
      vertex,
      start: vertex + 20 * n,
      count: indices.length,
      material,
      tex,
      x,
      z,
      radius: radius + 0.1,
      top,
      yaw: 0,
      scale: 1,
    };
  }

  function instance(key, factory, x, z, yaw, scale) {
    if (!models.has(key))
      models.set(
        key,
        factory().map((b) => pack(b, 0, 0, key === "tree")),
      );
    for (const part of models.get(key)) {
      chunks.push({
        ...part,
        x,
        z,
        yaw,
        scale,
        top: part.top * scale,
        radius: part.radius * scale * Math.SQRT2,
      });
    }
  }

  function finish(root, land) {
    bake(root);
    land.raise(
      Array.from(groups.values(), (g) => g.b),
      batch,
    );
    for (const c of chunks) {
      const y = land.height(c.x, c.z);
      if (y > 0.004) c.y = Math.round(y * 1000) / 1000;
    }
    for (const { x, z, b } of groups.values()) if (b.indices.length) chunks.push(pack(b, x, z));
    chunks.sort((a, b) => a.tex - b.tex || a.vertex - b.vertex);
    return { chunks, data: Buffer.concat(buffers, bytes) };
  }

  return {
    leaves,
    batch,
    Batch,
    bake,
    instance,
    finish,
    use(three) {
      T = three;
    },
  };
}
