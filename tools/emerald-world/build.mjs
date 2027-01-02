import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { assemble, staticMaps, plan } from "./assembly/compose/compose.mjs";
import { authored, compileObjects, readCartridge } from "./scenery/region.mjs";
import { checkScene, packedSheets } from "./validate.mjs";

const help = `Usage: node build.mjs --rom FILE --out NEW_DIR [--map G.N ... | --town | --all]
  --map G.N      Static map. Repeat for more. Includes alternate layouts.
  --town         Generate the terrain and ten PNGs for Littleroot (0.9).
  --props        Generate independent objects and the cable-car scene.
  --light        Bake town lighting (implies --town).
  --all          Town, lighting, props and every static region.
  --scene FILE   Reuse a town scene.json instead of generating the town.
  --models DIR   Use existing bloom.glb and house.glb instead of Blender.
  --art DIR      Use your own tiles.png, joinery.png and flora.png.
  --pack-art DIR Reuse the three painted sheets from an extracted base pack.
  --sample       Export a tiny renderer fixture. Only --out is required.
  --list         List map IDs and their generators as JSON. No ROM required.
Use a new directory under .local/. This creates raw scenery, not a playable pack.`;

const root = import.meta.dirname;
const flag = { type: "boolean" },
  string = { type: "string" };
function requireFile(path) {
  if (!lstatSync(path, { throwIfNoEntry: false })?.isFile()) throw Error("Missing input file: " + path);
}

function generateModels(dir) {
  mkdirSync(dir);
  for (const script of ["bloom.py", "glade.py", "house.py"])
    copyFileSync(join(root, "models", script), join(dir, script));
  const blender =
    process.env.BLENDER ||
    (process.platform === "darwin" ? "/Applications/Blender.app/Contents/MacOS/Blender" : "blender");
  for (const script of ["bloom.py", "house.py"]) {
    console.log("Building", script);
    execFileSync(
      blender,
      ["-b", "--factory-startup", "--python-exit-code", "1", "--python", join(dir, script)],
      { cwd: dir, stdio: "inherit" },
    );
  }
}

async function main() {
  const { values: o } = parseArgs({
    options: {
      rom: string,
      out: string,
      map: { ...string, multiple: true },
      models: string,
      scene: string,
      art: string,
      "pack-art": string,
      town: flag,
      props: flag,
      light: flag,
      all: flag,
      sample: flag,
      list: flag,
      help: { ...flag, short: "h" },
    },
  });
  if (o.help || process.argv.length === 2) return console.log(help);
  if (o.sample) {
    if (!o.out || Object.keys(o).length !== 2) throw Error("Use --sample --out NEW_DIR");
    const { sample } = await import("./sample.mjs");
    sample(resolve(o.out));
    return console.log("Wrote renderer fixture to", resolve(o.out));
  }
  if (o.list) {
    const catalog = JSON.parse(readFileSync(join(root, "catalog.json")));
    const families = plan(staticMaps.filter((id) => !authored(id)));
    const routes = Object.fromEntries(families.map((job) => [job.id, job.file.slice(root.length + 1)]));
    for (const id of staticMaps.filter(authored)) routes[id] = "scenery/regions/" + id + ".mjs";
    for (const id of catalog.live) routes[id] = "runtime";
    routes["0.9"] = "scenery/town/littleroot.js";
    return console.log(JSON.stringify(routes, null, 2));
  }
  if (o.all && o.map) throw Error("Choose --all or individual --map IDs.");
  if (!o.rom || !o.out || !(o.map || o.all || o.props || o.town || o.light)) throw Error(help);
  const ids = o.all ? staticMaps : (o.map ?? []);
  for (const id of ids)
    if (!staticMaps.includes(id))
      throw Error(id === "0.9" ? "Use --town for 0.9." : "Unknown or runtime map: " + id + ". See --list.");
  if (new Set(ids).size !== ids.length) throw Error("Duplicate map ID.");
  const props = o.all || o.props,
    light = o.all || o.light;
  const needsScene = props || ids.some(authored);
  if (o.scene && (light || o.town || o.art)) throw Error("Choose an existing --scene or a new town.");
  const town = light || o.town || (needsScene && !o.scene);
  if (o.art && o["pack-art"]) throw Error("Choose --art or --pack-art.");
  if ((o.art || o["pack-art"]) && !town) throw Error("Texture options require a town build.");
  const out = resolve(o.out);
  if (lstatSync(out, { throwIfNoEntry: false })) throw Error("Output already exists: " + out);
  const rom = resolve(o.rom);
  requireFile(rom);
  readCartridge(rom);
  if (o.art) for (const name of ["tiles.png", "joinery.png", "flora.png"]) requireFile(join(o.art, name));
  if (o.scene) requireFile(o.scene);
  const sheets = o["pack-art"] && packedSheets(o["pack-art"]);
  if (sheets) sheets.forEach(requireFile);
  mkdirSync(dirname(out), { recursive: true });
  const scratch = mkdtempSync(join(dirname(out), ".world-"));
  try {
    const stage = join(scratch, "result");
    mkdirSync(stage);
    const models = o.models ? resolve(o.models) : join(scratch, "models");
    if (town || needsScene) {
      if (!o.models) generateModels(models);
      for (const name of ["house.glb", "bloom.glb"]) requireFile(join(models, name));
    }
    const scene = o.scene ? resolve(o.scene) : join(stage, "scene.json");
    const config = { rom, models, scene, out: stage, art: o.art && resolve(o.art) };
    if (town) {
      console.log("Building Littleroot");
      const { exportTown } = await import("./scenery/export.mjs");
      await exportTown(config);
      if (sheets) {
        const targets = packedSheets(stage);
        sheets.forEach((file, i) => copyFileSync(file, targets[i]));
      }
      checkScene(join(stage, "scene"));
    }
    if (light) {
      const { bake } = await import("./scenery/town/bake.mjs");
      const triangles = join(scratch, "triangles.bin"),
        sun = join(scratch, "sun");
      await bake({ ...config, triangles });
      execFileSync("clang++", ["-std=c++17", "-O3", join(root, "scenery/town/sunlight.cpp"), "-o", sun]);
      const volume = join(stage, "sun.bin");
      execFileSync(sun, [triangles, volume], { stdio: "inherit" });
      if (statSync(volume).size !== 1949824) throw Error("Incomplete lighting bake");
    }
    if (ids.length) {
      console.log("Building", ids.length, "static maps");
      const tmp = join(scratch, "maps");
      await assemble({ rom, models, scene, map: ids, out: tmp });
      renameSync(join(tmp, "regions"), join(stage, "regions"));
    }
    if (props) {
      await compileObjects(config);
      for (const name of readdirSync(join(stage, "props"), { withFileTypes: true }))
        if (name.isDirectory()) checkScene(join(stage, "props", name.name, "scene"));
      checkScene(join(stage, "regions", "254.0"));
    }
    // Claim a fresh destination only after every compiler and validator succeeds.
    mkdirSync(out, { mode: 0o700 });
    for (const name of readdirSync(stage)) renameSync(join(stage, name), join(out, name));
    console.log("Wrote scenery to", out);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error.message);
  if (error.code === "ENOENT" && error.syscall?.startsWith("spawn"))
    console.error("Check PATH and the prerequisites in tools/emerald-world/README.md.");
  process.exitCode = 1;
});
