import "./latest.test.mjs";
import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";

const origin = "https://superdream-site.anshu-7ae.workers.dev";
const media = {
  "forest.jpg":
    "35d1b03985195c5d3f8f444eac1bb5799b3d34d6deca89f46db9098525cf7c38",
  "overworld.mp4":
    "0ccda9f6ac9f01d87121446452a87a687eb82e26a6d86b4e1bd0a0c621e19603",
  "icon.png":
    "7df8604dccb869451a711f9f6204cc92e0181bb51b7175db5ed6e845853cb74d",
};

async function download(name) {
  const response = await fetch(origin + "/" + name, {
    signal: AbortSignal.timeout(90000),
  });
  if (!response.ok) throw new Error(name + " HTTP " + response.status);
  return Buffer.from(await response.arrayBuffer());
}

// Verify the entire media set before replacing a working build.
const files = new Map();
for (const [name, digest] of Object.entries(media)) {
  const data = process.env.MEDIA_DIR
    ? await readFile(process.env.MEDIA_DIR + "/" + name)
    : await download(name);
  if (createHash("sha256").update(data).digest("hex") !== digest)
    throw new Error("Unexpected contents for " + name);
  files.set(name, data);
}

await rm("dist", { recursive: true, force: true });
await mkdir("dist");
for (const [name, data] of files) await writeFile("dist/" + name, data);
for (const name of [
  "index.html",
  "install.js",
  "latest.mjs",
  "install.html",
  "install.css",
  "github.png",
  "windows.png",
  "drivers.png",
  "sideload.png",
  "library.jpg",

  "style.css",
  "sky.js",
  "device.js",
  "controls.js",
])
  await copyFile("public/" + name, "dist/" + name);
for (const name of ["three.core.min.js", "three.module.min.js"])
  await copyFile("node_modules/three/build/" + name, "dist/" + name);
await copyFile("node_modules/three/LICENSE", "dist/three-LICENSE.txt");
