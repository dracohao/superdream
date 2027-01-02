import * as T from "/node_modules/three/build/three.module.js";
const { sin } = Math;
function noise(x, z) {
  const a = Math.floor(x),
    b = Math.floor(z);
  const h = (i, j) => {
    const v = sin(i * 121.18 + j * 32.319) * 41327;
    return v - Math.floor(v);
  };
  const t = x - a,
    s = z - b,
    u = t * t * (3 - 2 * t),
    v = s * s * (3 - 2 * s);
  return ((1 - u) * h(a, b) + u * h(a + 1, b)) * (1 - v) + ((1 - u) * h(a, b + 1) + u * h(a + 1, b + 1)) * v;
}
// The northern path and town share a tangent at z=0.
export function track(z) {
  return 10 + 0.55 * sin(z * 0.53) + 0.019 * Math.min(z, 0) ** 2;
}
export function hill(x, z) {
  if (z >= 0) return 0;
  const d = Math.abs(x - track(z)),
    m = T.MathUtils.smoothstep(-z, 0, 5);
  return (
    m *
    ((noise(x * 0.17, z * 0.18) * 0.8 + 0.65 * noise(x * 0.06, z * 0.073) + 0.55) *
      T.MathUtils.smoothstep(d, 1, 4) -
      z * 0.049)
  );
}
