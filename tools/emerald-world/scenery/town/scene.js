// Static town geometry shared by the native scene packer and light baker.
import * as T from "three";
import { village } from "./littleroot.js";
import { hill } from "./valley.js";
export { T };

export function build(data) {
  let seed = 12345;
  const batches = new Map(),
    dummy = new T.Object3D();
  const ball = new T.IcosahedronGeometry(1, 1),
    log = new T.CylinderGeometry(0.86, 1, 1, 9);
  function rand() {
    return (seed = (seed * 16807) % 2147483647) / 2147483647;
  }
  const pick = (a) => a[Math.floor(rand() * a.length)];
  function part(geo, c, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, anchor = [0, 0, 0]) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz, "YXZ");
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    if (!batches.has(geo)) batches.set(geo, []);
    batches.get(geo).push([dummy.matrix.clone(), new T.Color(c), anchor]);
  }

  const terrain = new T.Group();
  const scenery = () => new T.MeshLambertMaterial();
  const map = village(data, { part, ball, log, rand, pick, terrain, scenery });
  const floor = new T.Mesh(new T.PlaneGeometry(52, 60, 260, 300), new T.MeshLambertMaterial({ map }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(10, 0, 5);
  const p = floor.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, hill(10 + p.getX(i), 5 - p.getY(i)));
  floor.geometry.computeVertexNormals();
  terrain.add(floor);

  for (let [geo, arr] of batches) {
    const geom = geo.clone();
    geom.setAttribute(
      "anchor",
      new T.InstancedBufferAttribute(new Float32Array(arr.flatMap((entry) => entry[2])), 3),
    );
    const mesh = new T.InstancedMesh(geom, scenery(), arr.length);
    arr.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    mesh.castShadow = mesh.receiveShadow = true;
    terrain.add(mesh);
  }
  return terrain;
}
