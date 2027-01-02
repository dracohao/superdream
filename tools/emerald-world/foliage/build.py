"""Generate the shared outdoor vegetation directory from the base pack and a local cartridge."""

from pathlib import Path
import argparse
import json
import hashlib
import re
import struct
import subprocess
import sys
import tempfile

import numpy as np
from borders import finish, ORIGINAL, read_packet
from fields import chunk_roles, run

HERE = Path(__file__).resolve().parent
CHECK = HERE / "groveCheck.py"


def origins(rom):
    """Accumulate offsets in the same frame for both sides of a crossing."""

    def word(at, kind="<I"):
        return struct.unpack_from(kind, rom, at & 0x1FFFFFF)[0]

    def header(g, n):
        return word(word(0x486578 + 4 * g) + 4 * n)

    def size(key):
        layout = word(header(*key))
        return word(layout), word(layout + 4)

    at = {(0, 9): (0, 0)}
    pending = list(at)
    while pending:
        current = pending.pop()
        links = word(header(*current) + 12)
        if not links:
            continue
        x, z = at[current]
        w, h = size(current)
        for i in range(word(links)):
            rec = word(links + 4) + 12 * i
            direction = word(rec)
            offset = word(rec + 4, "<i")
            other = struct.unpack_from("BB", rom, (rec + 8) & 0x1FFFFFF)
            if other in at or not 1 <= direction <= 4:
                continue
            ow, oh = size(other)
            at[other] = [
                (x + offset, z + h),
                (x + offset, z - oh),
                (x - ow, z + offset),
                (x + w, z + offset),
            ][direction - 1]
            pending.append(other)
    return {f"{g}.{n}": point for (g, n), point in at.items()}


def eligible(key, scene):
    return (
        key not in ORIGINAL
        and not scene["indoor"]
        and "Underwater" not in scene["name"]
        and key != "254.0"
        and any(c["material"] in (1, 5) for c in scene["chunks"])
    )


def bake(pack, cartridge, work, files, existing):
    rom = cartridge.read_bytes()
    if hashlib.sha1(rom).hexdigest() != "f3ae088181bf583e55daf962a92bb46f4f1d07b7":
        raise ValueError("Unexpected cartridge revision")
    land = origins(rom)
    plants, _ = read_packet(pack / "grove/plants.bin")
    clusters = [np.array(kind["clusters"]) for kind in plants["kinds"]]
    if len(clusters) != 7 or any(len(c) > 7 for c in clusters):
        raise ValueError("Expected seven compatible plant meshes")
    raw = work / "raw"
    raw.mkdir()
    subprocess.run(
        [
            "swiftc",
            "-O",
            "-module-cache-path",
            work / "cache",
            HERE / "Bake.swift",
            "-o",
            work / "bake",
        ],
        check=True,
    )
    for file in files:
        k = file.stem
        trees, grass = run(k, pack, work, clusters, land, rom)
        if not trees and grass < 12:
            continue
        subprocess.run([work / "bake", k, work, raw], check=True)
        meta, _ = read_packet(raw / (k + ".bin"))
        if len(meta["place"]) != trees:
            raise ValueError("Missing plant instances on " + k)
    finish(pack, raw, work / "grove", existing)


def refresh(regions, grove, key):
    """Update only a freshly copied field header, preserving the painted payload."""
    stem = regions / key
    scene = json.loads(stem.with_name(key + ".json").read_bytes())
    path = grove / (key + ".bin")
    if path.is_symlink():
        raise ValueError(f"{key}: use a writable staging copy")
    packet = path.read_bytes()
    length = struct.unpack_from("<Q", packet)[0]
    if not 0 < length <= min(1048576, len(packet) - 9):
        raise ValueError(f"{key}: invalid header")
    data = json.loads(packet[8 : 8 + length])
    roots = [
        (q["x"], q["z"]) for q in scene["chunks"] if q["material"] == 5 and q["top"] > 0
    ]
    if (
        data["leafy"]
        or data.get("stones")
        or len(roots) != len(data["place"])
        or any(
            abs(x - tree[2]) >= 0.001 or abs(z - tree[4]) >= 0.001
            for (x, z), tree in zip(roots, data["place"])
        )
    ):
        raise ValueError(f"{key}: rebuild vegetation for the changed landscape")
    mesh = np.memmap(stem.with_name(key + ".bin"), np.uint8, "r")
    if mesh.size != scene["bytes"]:
        raise ValueError(f"{key}: compiled geometry size mismatch")
    ground, gone = chunk_roles(scene, mesh)
    if ground == data["ground"] and gone == data["gone"]:
        return None
    data.update(ground=ground, gone=gone)
    header = json.dumps(data, separators=(",", ":"), allow_nan=False).encode()
    path.write_bytes(struct.pack("<Q", len(header)) + header + packet[8 + length :])


def build(pack, cartridge, output, regions=None):
    if (
        output.exists()
        or output.is_symlink()
        or pack.resolve() in output.resolve().parents
        or (regions is not None and regions.resolve() in output.resolve().parents)
    ):
        raise ValueError("Choose a fresh output folder outside the input pack")
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        work = Path(tmp).resolve()
        if regions is not None:
            # A temporary view pairs the newly compiled mesh tree with the base library.
            view = work / "inputs"
            view.mkdir()
            (view / "regions").symlink_to(regions.resolve(strict=True), target_is_directory=True)
            (view / "grove").symlink_to((pack / "grove").resolve(strict=True), target_is_directory=True)
            pack = view
        files = (
            path
            for path in sorted((pack / "regions").glob("*.json"))
            if eligible(path.stem, json.loads(path.read_bytes()))
        )
        bake(pack, cartridge, work, files, ORIGINAL)
        if regions is not None:
            for key in sorted(ORIGINAL - {"town"}):
                refresh(pack / "regions", work / "grove", key)
        subprocess.run([sys.executable, "-B", CHECK, work, "--regions", pack / "regions"], check=True)
        if output.exists() or output.is_symlink():
            raise FileExistsError(output)
        (work / "grove").rename(output)


def missing_fields(pack, requested):
    grove = pack / "grove"
    index = grove / "maps.json"
    if pack.is_symlink() or grove.is_symlink() or index.is_symlink():
        raise ValueError("Use a writable staging copy")
    names = json.loads(index.read_bytes())
    if not isinstance(names, list) or not all(
        isinstance(k, str) and re.fullmatch(r"town|[0-9]+[.][0-9]+", k) for k in names
    ):
        raise ValueError("Invalid grove map list")
    existing = set(names)
    if (
        len(existing) != len(names)
        or not ORIGINAL <= existing
        or {p.stem for p in grove.glob("*.bin")} != existing | {"plants"}
    ):
        raise ValueError("Invalid staged grove inventory")
    files = []
    for key in sorted(set(requested) - existing):
        if not re.fullmatch(r"[0-9]+[.][0-9]+", key):
            raise ValueError(f"Invalid region ID: {key}")
        path = pack / "regions" / (key + ".json")
        scene = json.loads(path.read_bytes())
        if eligible(key, scene) and any(q["material"] == 5 and q["top"] > 0 for q in scene["chunks"]):
            if path.with_suffix(".bin").stat().st_size != scene["bytes"]:
                raise ValueError(f"{key}: compiled geometry size mismatch")
            files.append(path)
    return existing, files


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    for name in ["pack", "rom", "out"]:
        p.add_argument("--" + name, type=Path, required=True)
    p.add_argument("--regions", type=Path, help="Full replacement regions directory from --all")
    args = p.parse_args()
    if args.regions and not all(
        (args.regions / (mid + ".json")).is_file() for mid in ORIGINAL - {"town"}
    ):
        p.error("--regions requires the complete region set, including Oldale and Route 101")
    if not (args.pack / "regions").is_dir() or not (args.pack / "grove/plants.bin").is_file():
        p.error("Expected an unpacked base pack containing regions/ and grove/plants.bin")
    args.out.parent.mkdir(parents=True, exist_ok=True)
    build(args.pack, args.rom, args.out, args.regions)
