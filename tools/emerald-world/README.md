# Emerald world exporter

Use this directory to build scenery or port the renderer. It writes raw mesh data, JSON draw lists, PNG textures and optional lighting. The app also needs actors, animations, other scenes and a pack manifest. Keep your installed pack intact.

## Start here without a cartridge

Use Node.js 22.12+ and npm. Run these commands from the repository root, then stay in the tool directory.

```sh
cd tools/emerald-world
npm ci --ignore-scripts
npm test
node build.mjs --sample --out .local/sample
node build.mjs --list > .local/maps.json
```

Open [the renderer guide](FORMAT.md) and use the sample as a first loader test. Expect two draws, a 208-byte mesh and one PNG. Tests import the generators, check packed bytes and exercise failure paths. No Blender, browser or cartridge is involved.

## Build from a local cartridge

Supply your own 16 MiB English Emerald BPEE cartridge dump (SHA-1 `f3ae088181bf583e55daf962a92bb46f4f1d07b7`). The tools read the cartridge locally. Use a fresh output directory for each build. Keep outputs under `.local/` and outside source control.

| Goal | Additional tools |
| --- | --- |
| Build a shared map such as 26.28 | Python 3.9+. On macOS install Xcode command line tools for the Swift check. |
| Build Littleroot, individual authored maps or props | Blender 5.2 and Playwright Chromium unless reusing inputs below |
| Bake lighting or run the full build | All of the above and clang++ with C++17 |

```sh
export ROM="/absolute/path/to/your/emerald.gba"
node build.mjs --rom "$ROM" --map 26.28 --out .local/arena
npx playwright install chromium --only-shell
node build.mjs --rom "$ROM" --map 0.12 --out .local/lavaridge
node build.mjs --rom "$ROM" --all --out .local/world
node verify.mjs .local/world
```

The full build takes several minutes and writes several GiB. It generates the cottage and tree models in scratch storage, builds Littleroot and its lighting, then compiles 509 static maps plus ten alternate layouts, the cable-car scene and 68 prop meshes. Eight other maps use [runtime terrain](../../ios/Packages/Emerald/LiveTerrain.swift). The tool checks map identities and links against the cartridge. On macOS it compiles the app's [Region decoder](../../ios/Packages/Emerald/Sources/Region.swift) and checks every static region's materials and triangle indices. Other hosts use the portable geometry checks. The complete pipeline has been exercised on macOS.

## Work on one map

1. Look up its group.number in `node build.mjs --list`. The value is the generator path relative to this directory or `runtime`. The 212 individual scripts in [scenery/regions](scenery/regions) take precedence over [shared painters](assembly/families). A shared painter can affect multiple maps.
2. Edit the generator. Leave event positions, warps and collision to the cartridge. Use repeated `--map` flags for adjacent maps. First-visit layouts are included automatically. For example, `--map 0.45` also emits `0.301`.
3. Use `--town` for Littleroot (0.9), `--light` to rebuild town lighting, or `--props` for movable objects and the lift. Use `--help` for the complete CLI. Run `npm test` and rebuild affected scenes after edits.

### Reuse existing inputs

- `--scene /path/to/scene.json` lets an authored map reuse an existing town's branch texture index. Without it the tool generates a matching town. Keep the original town textures with any region exported this way.
- `--models /path/to/models` uses existing `house.glb` and `bloom.glb`. To generate reusable models, copy the three Python files in [models](models) into a fresh local directory and run Blender in background mode with `--factory-startup --python-exit-code 1 --python` on each of `house.py` and `bloom.py` there. They write editable scenes and GLBs beside those scripts.
- For a nonstandard installation set `BLENDER` or `CHROMIUM_PATH` to an executable path. Blender defaults to the standard application on macOS and `blender` on PATH elsewhere.
- The default [procedural sheets](scenery/town/sheets.js) fill the original UV regions. For original pack colors, use `--pack-art` with an extracted local base. It copies only the three town paint sheets identified by materials 3, 4 and 5, preserving the encoded PNGs. Alternatively, `--art DIR` accepts your own unflipped `tiles.png`, `joinery.png` and `flora.png`.

```sh
python3 ../../ios/Tools/prism_pack.py extract "$PACK" .local/base
node build.mjs --rom "$ROM" --town --pack-art .local/base --out .local/painted
node build.mjs --rom "$ROM" --map 0.45 --scene .local/base/scene.json --out .local/route
```

See [pack tools](../../ios/Tools/PACKS.md) for dependencies and archive details. The town export contains terrain only. Do not replace a complete pack's scene.json or scene.bin with this output. The source uses original alternatives for several decorative motifs and field objects. It does not reproduce personal overlays or guarantee byte-identical release graphics.

## Optional vegetation pass

On macOS the [foliage baker](foliage/build.py) adds grass cells, tree placements, wind and shading data. Supply an unpacked base for the plant library and the original fields for Littleroot, Route 101 and Oldale. These four inputs stay local. The baker samples the selected meshes and the local cartridge. It creates a separate directory and checks the ground and tree references. It does not update the installed game.

Use Python with NumPy and SciPy, Swift and macOS compression_tool. After the full build and base extraction above, run

```sh
python3 -B foliage/test_fields.py
python3 -B foliage/build.py --pack .local/base --rom "$ROM" --regions .local/world/regions --out .local/planted/grove
python3 -B foliage/groveCheck.py .local/planted --regions .local/world/regions
```

Omit `--regions` to rebuild against the base pack's own region meshes. The baker reindexes the copied Oldale and Route 101 headers when mesh order changes. It preserves their painted payloads and rejects changed tree positions. If you move those trees, supply matching fields in the source base.

## Source and distribution

These Emerald-specific generators are covered by the project's [PolyForm Noncommercial terms](../../ios/Packages/Emerald/LICENSE). See [licensing](../../LICENSING.md) for artwork and third-party material. Keep ROMs, local art, generated map data and personal files out of commits. For personal character models use the [separate GLB importer](../../ios/Tools/EMERALD-MODELS.md).
