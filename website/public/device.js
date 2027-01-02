import * as T from "./three.module.min.js";
const host = document.querySelector("#stage");
const film = host.querySelector("video");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(24, 2, 0.1, 80);
const body = new T.Group();
scene.add(body);
scene.add(new T.HemisphereLight(0xfffaff, 0xab86ff, 1.68));
function light(x, y, z, color, power) {
  const l = new T.DirectionalLight(color, power);
  l.position.set(x, y, z);
  scene.add(l);
}
light(-4, 6, 4, 0xffedfa, 2.05);
light(3, 2, -3, 0x94faff, 3);
light(3, -3, 1, 0xff9edf, 0.7);
function mesh(geometry, material, x, y, z) {
  const m = new T.Mesh(
    geometry,
    material.isMaterial
      ? material
      : new T.MeshStandardMaterial({ color: material, roughness: 0.32 }),
  );
  m.position.set(x, y, z);
  body.add(m);
  return m;
}
function rect(w, h, r) {
  const s = new T.Shape(),
    a = w / 2,
    b = h / 2;
  s.moveTo(-a + r, -b);
  s.lineTo(a - r, -b);
  s.absarc(a - r, -b + r, r, -Math.PI / 2, 0);
  s.lineTo(a, b - r);
  s.absarc(a - r, b - r, r, 0, Math.PI / 2);
  s.lineTo(-a + r, b);
  s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI);
  s.lineTo(-a, -b + r);
  s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
function slab(s, x, y, z, d, b, color) {
  const g = new T.ExtrudeGeometry(s, {
    depth: d,
    bevelSegments: 6,
    bevelSize: b,
    bevelThickness: b,
    curveSegments: 16,
  });
  return mesh(g, color, x, y, z);
}
function pad(w, h, r, ...args) {
  return slab(rect(w, h, r), ...args);
}
function disk(r, ...args) {
  return slab(new T.Shape().absarc(0, 0, r, 0, Math.PI * 2), ...args);
}
// Landscape phone with a satin frame, glass front and a raised camera array.
const metal = new T.MeshStandardMaterial({
  color: 0xa5a0bc,
  metalness: 0.32,
  roughness: 0.24,
});
const edge = new T.MeshStandardMaterial({
  color: 0xe6e1f3,
  metalness: 0.3,
  roughness: 0.25,
});
const black = new T.MeshBasicMaterial({ color: 0x06050a });
pad(9.46, 4.49, 0.69, 0, 0, -0.17, 0.34, 0.07, metal);
pad(9.46, 4.49, 0.69, 0, 0, 0.174, 0.025, 0.045, edge);
pad(9.41, 4.44, 0.67, 0, 0, 0.209, 0.025, 0.038, black);
pad(9.39, 4.42, 0.66, 0, 0, -0.232, 0.025, 0.028, 0x686582);
for (const [x, y, w] of [
  [-1.46, 2.32, 1.09],
  [-1.39, -2.32, 0.58],
  [-2.15, -2.32, 0.58],
  [-3.04, -2.32, 0.36],
]) {
  pad(w, 0.057, 0.027, x, y, -0.085, 0.17, 0.024, metal);
}
pad(2.42, 2.46, 0.51, -3.24, -0.79, -0.362, 0.062, 0.066, 0x88859d);
for (const [x, y] of [
  [-3.76, -1.33],
  [-3.76, -0.24],
  [-2.72, -0.79],
]) {
  disk(0.49, x, y, -0.485, 0.056, 0.03, metal);
  disk(0.45, x, y, -0.51, 0.015, 0.014, black);
  disk(0.31, x, y, -0.532, 0.01, 0.009, 0x151525);
  disk(0.225, x, y, -0.549, 0.01, 0.006, 0x080711);
  disk(0.064, x + 0.063, y + 0.08, -0.558, 0.003, 0.003, 0x36345b);
}
disk(0.153, -2.67, 0.075, -0.448, 0.012, 0.008, 0xffe4c7);
disk(0.17, -2.67, -1.67, -0.448, 0.012, 0.008, 0x1b1a25);
const videoMap = film ? new T.VideoTexture(film) : null;
const poster = new T.TextureLoader().load(
  film ? film.poster : host.querySelector("img").src,
);
poster.colorSpace = T.SRGBColorSpace;
if (film) videoMap.colorSpace = T.SRGBColorSpace;
else {
  // The install page shows the upright library capture on a portrait phone.
  poster.center.set(0.5, 0.5);
  poster.rotation = Math.PI / 2;
}
// Both captures use the real iPhone viewport. Portrait frames are stored sideways.
const displayWidth = 9.15;
const glass = new T.ShapeGeometry(rect(displayWidth, 4.18, 0.56), 32);
const { uv, position } = glass.attributes;
for (let i = 0; i < uv.count; i++)
  uv.setXY(
    i,
    position.getX(i) / displayWidth + 0.5,
    position.getY(i) / 4.18 + 0.5,
  );
const screen = mesh(
  glass,
  new T.MeshBasicMaterial({ map: poster }),
  0,
  0,
  0.278,
);
pad(0.348, 1.28, 0.173, -4.267, 0, 0.283, 0.004, 0.002, black);
disk(0.083, -4.267, 0.45, 0.292, 0.002, 0.001, 0x111323);
disk(0.042, -4.267, 0.45, 0.297, 0.002, 0.001, 0x212039);
const homeBar = pad(
  1.93,
  0.045,
  0.022,
  0,
  -1.974,
  0.282,
  0.004,
  0.002,
  new T.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.84,
  }),
);

// Bound the full rotated phone in the perspective frustum, including side buttons.
body.rotation.order = "YXZ";
const bounds = new T.Box3().setFromObject(body);
const corners = Array.from(
  { length: 8 },
  (_, i) =>
    new T.Vector3(
      (i & 1 ? bounds.min : bounds.max).x,
      (i & 2 ? bounds.min : bounds.max).y,
      (i & 4 ? bounds.min : bounds.max).z,
    ),
);
const point = new T.Vector3();
function framePhone() {
  const halfHeight = Math.tan((camera.fov * Math.PI) / 360) * 0.965;
  let distance = film ? Math.max(12.8, 25.8 / camera.aspect) : 0;
  for (const corner of corners) {
    point.copy(corner).applyQuaternion(body.quaternion).add(body.position);
    distance = Math.max(
      distance,
      point.z +
        Math.max(Math.abs(point.x) / camera.aspect, Math.abs(point.y)) /
          halfHeight,
    );
  }
  camera.position.z = distance;
}
// Use the media clock for every pose, including after a seek or loop.
const enter = 14.833333333333336,
  leave = 23.6;
const ease = (x) => T.MathUtils.smootherstep(x, 0, 1);
const turn = (t, at) => ease((t - at + 0.68) / 1.36);
const pulse = (t, at, width) => Math.exp(-(((t - at) / width) ** 2));
let renderer;
try {
  renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
} catch {}
const mouse = new T.Vector2(),
  tilt = new T.Vector2();
addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") return;
  mouse.set(
    (e.clientX / innerWidth) * 2 - 1,
    (e.clientY / innerHeight) * 2 - 1,
  );
});
document.documentElement.addEventListener("pointerleave", () =>
  mouse.set(0, 0),
);
addEventListener("blur", () => mouse.set(0, 0));
if (renderer) {
  const canvas = renderer.domElement;
  host.append(canvas);
  canvas.setAttribute("aria-hidden", "true");
  new ResizeObserver(() => {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }).observe(host);
}
let last = -100;
function render(now) {
  requestAnimationFrame(render);
  if (now - last < 15) return;
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!film) {
    if (!renderer || !poster.image || host.getBoundingClientRect().bottom < 0)
      return;
    tilt.lerp(mouse, 1 - Math.exp(-dt * 4));
    const t = motion.matches ? 0 : now / 1000;
    body.rotation.z = -Math.PI / 2 - 0.08 + Math.sin(t) * 0.02;
    body.rotation.y = -0.28 + (motion.matches ? 0 : tilt.x * 0.12);
    body.rotation.x = 0.05 + (motion.matches ? 0 : tilt.y * 0.08);
    body.position.y = Math.sin(t * 1.4) * 0.08;
    homeBar.visible = false;
    framePhone();
    renderer.render(scene, camera);
    host.classList.add("ready");
    return;
  }
  const t = film.currentTime;
  const portrait = t >= enter && t < leave;
  if (!renderer) {
    const w = host.clientWidth,
      h = host.clientHeight;
    film.style.width =
      Math.min(portrait ? h : w, (portrait ? w : h) * 2.174) * 0.94 + "px";
    film.style.maxHeight = "none";
    film.style.transform = portrait ? "rotate(90deg)" : "none";
    return;
  }
  const phase = motion.matches
    ? Number(portrait)
    : turn(t, enter) - turn(t, leave);
  if (!film.paused) tilt.lerp(mouse, 1 - Math.exp(-dt * 4));
  const beat = pulse(t, enter, 0.44) - pulse(t, leave, 0.44);
  const cycle = (2 * Math.PI * t) / (film.duration || 19);
  const tap = [
    0.8333333333333357, 11.933333333333335, 16.51666666666667,
    20.683333333333337,
  ].reduce((sum, k) => sum + pulse(t, k, 0.24), 0);
  body.rotation.z = -Math.PI * 0.5 * phase;
  body.rotation.x = body.rotation.y = 0;
  body.position.y = 0;
  if (!motion.matches) {
    body.rotation.z += 0.034 * Math.cos(cycle * 2) + 0.013 * tilt.x;
    body.rotation.y =
      -0.19 * Math.cos(cycle * 2) + 0.48 * beat + 0.068 * tilt.x - 0.08 * tap;
    body.rotation.x =
      0.075 + 0.045 * Math.sin(cycle * 3) + 0.056 * tilt.y + 0.07 * tap;
    body.position.y = 0.052 * Math.sin(cycle * 2);
  }
  homeBar.material.opacity = 0.84 * (1 - phase);
  const map = film.readyState >= 2 ? videoMap : poster;
  if (screen.material.map !== map) {
    screen.material.map = map;
    screen.material.needsUpdate = true;
  }
  framePhone();
  renderer.render(scene, camera);
  if (!host.classList.contains("ready")) host.classList.add("ready");
}
requestAnimationFrame(render);
