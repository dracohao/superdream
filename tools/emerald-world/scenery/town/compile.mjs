// Three's canvas painters and glTF loader run in a local Chromium page.
// Serve only the build inputs. The ROM itself stays in the Node process.
import { join } from "node:path";
import { chromium } from "playwright";
import { readCartridge } from "../region.mjs";

const inputs = new Set([
  "models/house.glb",
  "models/bloom.glb",
  "art/tiles.png",
  "art/joinery.png",
  "art/flora.png",
  "node_modules/three/build/three.module.js",
  "node_modules/three/build/three.core.js",
  "node_modules/three/examples/jsm/loaders/GLTFLoader.js",
  "node_modules/three/examples/jsm/utils/BufferGeometryUtils.js",
  "node_modules/three/examples/jsm/utils/SkeletonUtils.js",
]);

async function route(request, options) {
  const name = new URL(request.request().url()).pathname.slice(1);
  if (!name)
    return request.fulfill({
      contentType: "text/html",
      body: '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>',
    });
  if (/^(scene|cottage|littleroot|valley|sheets)\.js$/.test(name))
    return request.fulfill({ path: join(import.meta.dirname, name) });
  if (inputs.has(name)) {
    const [folder, file] = name.split("/");
    const path =
      folder === "models"
        ? join(options.models, file)
        : folder === "art"
          ? join(options.art, file)
          : join(import.meta.dirname, "../..", name);
    return request.fulfill({ path });
  }
  return request.abort();
}

export async function withTown(options, compile) {
  const { width: w, height: h, tile, warps } = readCartridge(options.rom).inspect("0.9");
  const cells = Array.from({ length: w * h }, (_, i) => tile(i % w, Math.floor(i / w)));
  const doors = warps.map(({ x, z }) => [x, z]);
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu"] : [],
  });
  try {
    const page = await browser.newPage();
    page.on("console", (m) => console.log(m.text().slice(0, 180)));
    page.on("pageerror", console.error);
    await page.route("**/*", (request) => route(request, options));
    await page.addInitScript((custom) => {
      window.customSheets = custom;
    }, Boolean(options.art));
    await page.goto("http://local.invalid/");
    return await compile(page, { w, h, cells, doors });
  } finally {
    await browser.close();
  }
}
