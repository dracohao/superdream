"""Validate an app tag and package a fresh unsigned iPhone Release build."""
import argparse
import hashlib
import json
import plistlib
import re
import subprocess
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "ios/Console"))
from build import APP_VERSION, OFFICIAL_ID
from check_source import REJECT, validate

# Release archives must contain the same upstream sources as the build.
DEPENDENCIES = {
    ".local/core.tgz": "91d6fbd32abcbdf030d58d3f562de25ebbc9d56040d513ff8e5c19bee9dacf14",
    ".local/draco/draco-1.5.9.tgz": "5b84e0e212ccc7b03ace681760a65a66fe2481a5f54df65154cfc8f0cbb87148",
}


def check_tag(tag):
    expected = f"app-v{APP_VERSION}"
    if not re.fullmatch(r"(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*)){2}", APP_VERSION):
        raise ValueError("Expected a three-part APP_VERSION")
    if not re.fullmatch(re.escape(expected) + r"(?:-beta\.[1-9][0-9]*)?", tag):
        raise ValueError(f"Expected {expected} or {expected}-beta.N")


def check_info(info):
    expected = {
        "CFBundleIdentifier": OFFICIAL_ID,
        "CFBundleShortVersionString": APP_VERSION,
        "CFBundleExecutable": "superdream",
        "CFBundleSupportedPlatforms": ["iPhoneOS"],
        "DTPlatformName": "iphoneos",
        "MinimumOSVersion": "18.0",
    }
    for key, value in expected.items():
        if info.get(key) != value:
            raise ValueError(f"{key}: expected {value}, got {info.get(key)}")


def write_resource(archive, name, data):
    # ZipFile.writestr defaults to owner-only access for generated files.
    entry = ZipInfo(name)
    entry.external_attr = 0o100644 << 16
    archive.writestr(entry, data, compress_type=ZIP_DEFLATED)


def package(app, tag, out):
    validate(ROOT)
    subprocess.run(["git", "diff", "--exit-code", "HEAD", "--stat"], cwd=ROOT, check=True)
    for path, digest in DEPENDENCIES.items():
        if hashlib.sha256((ROOT / path).read_bytes()).hexdigest() != digest:
            raise ValueError(f"Unexpected dependency archive: {path}")
    info = plistlib.loads((app / "Info.plist").read_bytes())
    check_info(info)
    binary = app / info["CFBundleExecutable"]
    subprocess.run(["xcrun", "lipo", "-verify_arch", "arm64", binary], check=True)
    if subprocess.run(["codesign", "-d", binary], capture_output=True).returncode == 0:
        raise ValueError("Expected an unsigned executable")
    info["ConsoleUpdateChannel"] = "ipa"
    name = "superdream-" + tag.removeprefix("app-v")
    out.mkdir(parents=True, exist_ok=False)
    ipa = out / (name + ".ipa")
    source = out / (name + "-source.zip")
    commit = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    files = json.loads((ROOT / "FILE_LICENSES.json").read_bytes())["files"]
    with ZipFile(source, "x", ZIP_DEFLATED) as archive:
        for path in [*files, "FILE_LICENSES.json", *DEPENDENCIES]:
            archive.write(ROOT / path, path)
    prefix = "Payload/superdream.app/"
    with ZipFile(ipa, "x", ZIP_DEFLATED) as archive:
        for path in sorted(app.rglob("*")):
            rel = path.relative_to(app).as_posix()
            if path.is_symlink() or REJECT.search(rel) or path.name == "_CodeSignature":
                raise ValueError(f"Unexpected app content: {rel}")
            if path.is_file() and rel != "Info.plist":
                archive.write(path, prefix + rel)
        write_resource(archive, prefix + "Info.plist", plistlib.dumps(info, fmt=plistlib.FMT_BINARY))
        for path in files:
            if path.startswith(("notices/", "LICENSES/")) or Path(path).name in {
                "LICENSE", "LICENSING.md", "DEPENDENCY_NOTICES.md", "DEPENDENCY_REBUILD.md",
                "THIRD_PARTY_NOTICES.md", "TRADEMARKS.md",
            }:
                archive.write(ROOT / path, prefix + "Licenses/" + path)
        write_resource(archive, prefix + "Licenses/Source.txt",
                         f"Source and relink instructions for {commit}:\n"
                         f"https://github.com/achimala/superdream/releases/download/{tag}/{source.name}\n")
    with ZipFile(ipa) as archive:
        mode = archive.getinfo(prefix + binary.name).external_attr >> 16
        if archive.testzip() or not (mode & 0o111):
            raise ValueError("Corrupt IPA or missing executable permission")
    sums = "".join(f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.name}\n" for p in (ipa, source))
    (out / "SHA256SUMS").write_text(sums)
    (out / "notes.md").write_text(notes(tag, info["MinimumOSVersion"], ipa.name, source.name, commit))


def notes(tag, minimum, ipa, source, commit):
    return (
        f"<!-- min-ios={minimum} -->\n"
        f"superdream {tag[5:]} for iPhone requires iOS {minimum} or later.\n\n"
        f"Download {ipa} and follow the illustrated guide at https://superdream.app/install. "
        "Keep the app installed and reuse your Apple Account and bundle identifier when updating.\n\n"
        f"{source} contains the matching source, licenses and rebuild instructions "
        f"(DEPENDENCY_REBUILD.md) for commit {commit}.\n"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--tag", default=f"app-v{APP_VERSION}")
    parser.add_argument("--app", type=Path)
    parser.add_argument("--out", type=Path, default=ROOT / ".local/release")
    args = parser.parse_args()
    check_tag(args.tag)
    if args.app:
        package(args.app, args.tag, args.out)
    else:
        print(args.tag)
