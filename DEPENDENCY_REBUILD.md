# Rebuild superdream and its emulator

The [setup guide](README.md) covers iPhone and simulator builds. Keep the
[dependency notices](DEPENDENCY_NOTICES.md) and the license texts in
`notices/` with this guide.

## Rebuild from a release attachment

Use the versioned `-source.zip` attachment for the IPA. Check its digest in
`SHA256SUMS`, unzip it and keep the hidden `.local` directory. It includes
both pinned source archives. Run `python3 -B tools/check_source.py`, then
follow the [offline extraction steps](ios/Console/DISTRIBUTION.md#prepare-the-core-and-generate-the-project-manually)
before running `./setup phone`. The Draco helper verifies the cached archive.
To change the audio library, follow **Modify and relink** below. The IPA
packager sets the update channel to `ipa` and adds notices to the bundle.

## Verify the emulator source

The build downloads the [mGBA 0.10.5 source archive](https://codeload.github.com/mgba-emu/mgba/tar.gz/refs/tags/0.10.5)
including inih and blip_buf. In a fresh checkout, run these commands on
your Mac to download, verify and extract the source without building.

```sh
sh ios/Tools/mgba.sh
echo '91d6fbd32abcbdf030d58d3f562de25ebbc9d56040d513ff8e5c19bee9dacf14  .local/core.tgz' | shasum -a 256 -c -
src=.local/mgba-0.10.5
cmp "$src/LICENSE" notices/mgba-MPL-2.0.txt
cmp "$src/src/third-party/inih/LICENSE.txt" notices/inih-BSD-3-Clause.txt
cmp "$src/src/third-party/blip_buf/license.txt" notices/blip_buf-LGPL-2.1.txt
```

Stop if a check fails. The helper reuses an existing source directory.
For an independent build use a new checkout.

## Modify and relink

Edit the extracted sources in `.local/mgba-0.10.5`. For example, the
audio resampler lives in `src/third-party/blip_buf/blip_buf.c`. Rebuild
the static library for the intended SDK, then build the app again in Xcode.

```sh
CMAKE_GENERATOR='Unix Makefiles' bash ios/Tools/core.sh iphoneos
./setup
open ios/superdream.xcodeproj
```

For a simulator use `iphonesimulator` and `./setup simulator`. The
core build script uses CMake to produce one arm64
`libmgba.a` per SDK with its generated headers and compiler definitions.
Keep those files together. The linker uses the library for the chosen SDK.
Use **Product → Clean Build Folder** before rebuilding. Inspect the link
map if you need to verify which objects were used. To install on a phone,
use your own signing team and bundle identifier.

Preserve the source version, changes, notices, build settings and instructions
with any modified version you distribute. See the [license guide](LICENSING.md)
and [build details](ios/Console/DISTRIBUTION.md).
