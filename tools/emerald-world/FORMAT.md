# Reading a scenery mesh

Start with `node build.mjs --sample --out .local/sample`. Load `scene.json`, `scene.bin` and `t1.png`. The fixture uses the [shared map writer](world/livekit/native.mjs) and a [small procedural texture](sample.mjs). It is a renderer test without game metadata.

| Draw | Material | Texture | Vertex byte offset | Index byte offset | Index count |
| --- | ---: | ---: | ---: | ---: | ---: |
| Horizontal green quad | 0 | 0 | 0 | 80 | 6 |
| Upright leaf with alpha | 2 | 1 | 104 | 184 | 6 |

Each quad has four vertices and local indices `0,1,2,0,2,3`. With the chunk translation applied, the ground spans X and Z from 1 to 3. The leaf at Z=2 rises one tile from the center. The sample omits the renderer's final vertical bias. A camera on the positive Z side looking down toward the center sees both faces.

## Buffer contract

All fields are little-endian. A JSON chunk's `vertex` and `start` are byte offsets into the same binary. Bind the vertex stream at `vertex` with a **20-byte** step. Bind unsigned 32-bit indices at `start` and draw `count` indices with base vertex zero. In Vulkan, if binding the whole index buffer at zero, use `firstIndex = start / 4` instead. Avoid applying either offset twice. Chunks can share vertex data. Town `stride` is bytes **per pose**, not per vertex.

| Bytes | Storage | Decoding |
| --- | --- | --- |
| 0–5 | 3 signed 16-bit | Local XYZ divided by 768, Y up |
| 6–9 | 2 signed 16-bit | UV divided by 1024 |
| 10–12 | 3 unsigned bytes | Subtract 128 per component and normalize for lighting |
| 13 | unsigned byte | Wind or blade channel, material dependent |
| 14–16 | 3 unsigned bytes | Linear RGB is `(byte / 160)²` per channel |
| 17 | unsigned byte | Tree flag or material-specific value |
| 18–19 | unsigned 16-bit | Raised ground height in 1/768 units for blades |

Read the bytes as integers before applying the conversions. Consult [Mesh.h](../../ios/Rendering/MetalCore/Mesh.h) for placement, interpolation and skinning. Static regions use the chunk scale, yaw, X/Z translation and optional height. The renderer also applies the neighboring map offset. See [Renderer.swift](../../ios/Packages/Emerald/Sources/Renderer.swift) for draw state.

## Texture and material selection

`tex` indexes a texture table. It is independent of the shader binding number. A town's `textures` includes reserved slot 0. Positive slots refer to numbered PNGs. Region files in `regions/G.N.json` and `regions/G.N.bin` share the town table. Material 2 can use the town's branch atlas. Do not look for a t0.png. The [town exporter](scenery/export.mjs) handles the source texture's flipY during encoding.

| Town material | Input |
| --- | --- |
| 0 | Vertex color |
| 1 | Painted ground and signs |
| 2 | Cutout branch sheets |
| 3, 4, 5 | Tiles, joinery and flora sheets respectively |
| 6, 7 | Grass blades and gravel |

These are shader choices, not a set of generic PBR maps. In the [field fragment shader](../../ios/Packages/Emerald/Sources/Field.metal) the paint, light bake, shadow depth, 3D probes and village textures use bindings 0 through 4 respectively. Some passes override them, including the sea texture for regional materials 41–49. Match the draw flags and specialization constants when porting a pass. See [Meadow](../../ios/Rendering/Meadow) for shared shading and [the native checker](assembly/compose/Decode.swift) for accepted region materials.

The [light baker](scenery/town/sunlight.cpp) writes a 384 × 384 RGBA8 ground map followed by a 100 × 100 × 34 RGBA8 probe volume in X-fastest, then Z, then Y order. The total is 1,949,824 bytes. Shadow depth is rendered separately at runtime.
