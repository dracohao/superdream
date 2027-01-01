"""Package only the enhanced, unsigned iOS device application."""
import hashlib
import json
import os
from pathlib import Path
import plistlib
import shutil
import subprocess as sp
import sys
import tempfile
from datetime import datetime, timezone

def run(*args):
    return sp.check_output(args, text=True).strip()

name = sys.argv[1]
family = {"iPhone": [1], "iPad": [1, 2]}[name]
settings, = [i["buildSettings"] for i in json.loads(Path("logs/settings.json").read_text())
             if i["target"] == "superdream"]
app = Path(settings["TARGET_BUILD_DIR"]) / settings["FULL_PRODUCT_NAME"]
assert app.name == "superdream.app" and settings["PLATFORM_NAME"] == "iphoneos"
print(app, settings["TARGETED_DEVICE_FAMILY"], flush=True)
run("python3", "-B", "ios/Console/build.py", "--product", app)
out = Path("dist")
ipa = out / f"Superdream-{name}-unsigned.ipa"
with tempfile.TemporaryDirectory() as tmp:
    payload = Path(tmp) / "Payload"
    shutil.copytree(app, payload / app.name)
    sp.run(["zip", "-qr", ipa.resolve(), "Payload"], cwd=tmp, check=True)
    shutil.rmtree(payload)
    sp.run(["unzip", "-q", ipa.resolve(), "-d", tmp], check=True)
    app = payload / app.name
    p = plistlib.loads((app / "Info.plist").read_bytes())
    exe = app / p["CFBundleExecutable"]
    assert p["CFBundleIdentifier"] == "ai.dreamslate.superdream"
    assert p["UIDeviceFamily"] == family and p["MinimumOSVersion"] == "18.0", p
    if name == "iPad":
        assert set(p["UISupportedInterfaceOrientations~ipad"]) == {
            "UIInterfaceOrientation" + direction
            for direction in ("Portrait", "PortraitUpsideDown", "LandscapeLeft", "LandscapeRight")}
    assert p["CFBundleSupportedPlatforms"] == ["iPhoneOS"]
    assert not (app / "_CodeSignature").exists() and not (app / "embedded.mobileprovision").exists()
    assert (app / "default.metallib").stat().st_size and (app / "Assets.car").stat().st_size
    assert run("lipo", "-archs", exe) == "arm64"
    platform = run("xcrun", "vtool", "-show-build", exe)
    print(platform)
    assert "platform IOS" in platform and "SIMULATOR" not in platform
    assert "LC_CODE_SIGNATURE" not in run("otool", "-l", exe)
    deps = run("otool", "-L", exe).splitlines()[1:]
    print(*deps, sep="\n")
    assert all(line.strip().startswith(("/System/Library/", "/usr/lib/")) for line in deps)
    raw = exe.read_bytes()
    assert b"Emerald" in raw and b"ModelImport" in raw
    info = {key: p.get(key) for key in ("CFBundleIdentifier", "CFBundleShortVersionString",
            "CFBundleVersion", "MinimumOSVersion", "UIDeviceFamily", "UISupportedInterfaceOrientations",
            "UISupportedInterfaceOrientations~ipad", "UIRequiresFullScreen", "ConsoleUpdateChannel")}
digest = hashlib.sha256(ipa.read_bytes()).hexdigest()
info.update(bytes=ipa.stat().st_size, sha256=digest, commit=os.environ["GITHUB_SHA"],
            run=os.environ["GITHUB_RUN_ID"], xcode=run("xcodebuild", "-version"),
            utc=datetime.now(timezone.utc).isoformat())
print(info)
manifest = out / "build-info.json"
data = json.loads(manifest.read_text()) if manifest.exists() else {}
data[ipa.name] = info
manifest.write_text(json.dumps(data, indent=2))
with (out / "SHA256SUMS.txt").open("a") as sums:
    print(digest, ipa.name, sep="  ", file=sums)
