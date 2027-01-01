#!/bin/bash
set -euo pipefail
git rev-parse HEAD
uname -m
test "$(uname -m)" = arm64
sw_vers
df -h .
xcodebuild -version
xcodebuild -version | grep '^Xcode 27.2$'
for tool in python3 cmake xcodegen; do
  command -v "$tool" || brew install "$tool"
  "$tool" --version
done
xcrun --sdk iphoneos metal --version || xcodebuild -downloadComponent MetalToolchain
xcrun --sdk iphoneos metal --version
./setup phone
for lib in mgba dracodec; do
  f=".local/iphoneos/lib$lib.a"
  test -s "$f"
  xcrun lipo -verify_arch arm64 "$f"
  ls -lh "$f"
done
grep Emerald ios/Generated/Installed.swift
project=ios/superdream.xcodeproj
xcodebuild -project "$project" -list
args=(-project "$project" -scheme superdream -configuration Release -sdk iphoneos
  -destination generic/platform=iOS -derivedDataPath "$RUNNER_TEMP/DD"
  CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY=
  ARCHS=arm64 COMPILER_INDEX_STORE_ENABLE=NO)
compile() {
  local name="$1"
  shift
  if [[ $name == iPad ]]; then
    # Xcode requires all four iPad orientations for a windowable app.
    python3 - <<'PY'
import plistlib
from pathlib import Path
path = Path("ios/Generated/Display.plist")
info = plistlib.loads(path.read_bytes())
key = "UISupportedInterfaceOrientations"
info.setdefault(key + "~ipad", list(info[key]) + ["UIInterfaceOrientationPortraitUpsideDown"])
path.write_bytes(plistlib.dumps(info))
PY
  fi
  xcodebuild "${args[@]}" "$@" -showBuildSettings -json > logs/settings.json
  xcodebuild "${args[@]}" "$@" build
  python3 scripts/package_device.py "$name"
}
case "$VARIANT" in
  iphone) compile iPhone ;;
  universal) compile iPad TARGETED_DEVICE_FAMILY=1,2 ;;
  both) compile iPhone; compile iPad TARGETED_DEVICE_FAMILY=1,2 ;;
  *) exit 2 ;;
esac
