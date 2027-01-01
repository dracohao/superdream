"""Recheck downloaded files independently of Xcode, using Python 3."""
import hashlib
import json
import plistlib
import struct
import sys
import zipfile
from pathlib import Path

def require(condition, message):
    if not condition:
        raise ValueError(message)

def check_binary(data):
    magic, cpu, _, kind, count, size = struct.unpack_from("<6I", data)
    require((magic, cpu, kind) == (0xfeedfacf, 0x100000c, 2), "Expected thin arm64 Mach-O executable")
    offset = 32
    platform = None
    for _ in range(count):
        cmd, length = struct.unpack_from("<II", data, offset)
        require(8 <= length <= len(data) - offset, "Malformed load command")
        require(cmd != 0x1d, "Embedded code signature")
        if cmd == 0x32:
            platform = struct.unpack_from("<II", data, offset + 8)
        if cmd in (0xc, 0x80000018, 0x8000001f, 0x80000023):
            start = offset + struct.unpack_from("<I", data, offset + 8)[0]
            lib = data[start:offset+length].split(b"\0")[0]
            require(lib.startswith((b"/System/Library/", b"/usr/lib/")), repr(lib))
        offset += length
    require(offset == 32 + size and platform == (2, 18 << 16), f"Unexpected platform/minOS {platform}")
    for marker in (b"Emerald", b"ModelImport"):
        require(marker in data, repr(marker))

def verify(folder, commit, run, variant):
    metadata = json.loads((folder / "build-info.json").read_text())
    sums = {}
    for line in (folder / "SHA256SUMS.txt").read_text().splitlines():
        digest, filename = line.split()
        require(filename not in sums, "Duplicate checksum")
        sums[filename] = digest
    expected = {"Superdream-iPhone-unsigned.ipa": [1], "Superdream-iPad-unsigned.ipa": [1, 2]}
    if variant != "both":
        del expected["Superdream-iPhone-unsigned.ipa" if variant == "universal" else "Superdream-iPad-unsigned.ipa"]
    require(set(metadata) == set(sums) == set(expected) == {p.name for p in folder.glob("*.ipa")}, "Artifact set")
    prefix = "Payload/superdream.app/"
    for filename, family in expected.items():
        item = metadata[filename]
        ipa = folder / filename
        digest = hashlib.sha256(ipa.read_bytes()).hexdigest()
        require(item["commit"] == commit and item["run"] == run, "Wrong run or commit")
        require(item["bytes"] == ipa.stat().st_size and digest == sums[filename] == item["sha256"], "Size or SHA-256")
        with zipfile.ZipFile(ipa) as z:
            require(z.testzip() is None and len(z.namelist()) == len(set(z.namelist())), "ZIP integrity")
            for entry in z.infolist():
                n = entry.filename
                require(n == "Payload/" or n.startswith(prefix), n)
                require(".." not in n.split("/") and "\\" not in n and (entry.external_attr >> 28) != 10, n)
                require("_CodeSignature" not in n and not n.lower().endswith((".mobileprovision",".p12",".pem",".cer",".key",".gba",".gb",".gbc",".rom",".glb",".dreampack",".prismpack")), n)
            p = plistlib.loads(z.read(prefix + "Info.plist"))
            require(p["UIDeviceFamily"] == item["UIDeviceFamily"] == family, "Device family")
            require(p["CFBundleSupportedPlatforms"] == ["iPhoneOS"] and p["MinimumOSVersion"] == "18.0", "SDK")
            require(p["CFBundleIdentifier"] == "ai.dreamslate.superdream" and p["CFBundleExecutable"] == "superdream", "Identity")
            require(z.read(prefix + "default.metallib").startswith(b"MTLB"), "Metal")
            require(z.getinfo(prefix + "Assets.car").file_size > 0, "Assets")
            require(z.getinfo(prefix + "superdream").external_attr >> 16 & 0o111, "Executable mode")
            check_binary(z.read(prefix + "superdream"))
            print(filename, digest, len(z.namelist()), "entries", family, "OK")

if __name__ == "__main__":
    verify(Path(sys.argv[1]), *sys.argv[2:])
