"""Check the shared outdoor plant layer before composing a local content pack."""

import argparse
import json
from pathlib import Path
import re
import struct
import subprocess
import tempfile


def unpacked(file):
    raw = file.read_bytes()
    size = struct.unpack_from("<Q", raw)[0]
    head = json.loads(raw[8 : 8 + size])
    with tempfile.TemporaryDirectory() as tmp:
        source, output = Path(tmp) / "in", Path(tmp) / "out"
        source.write_bytes(raw[8 + size :])
        subprocess.run(
            ["compression_tool", "-decode", "-a", "lzfse", "-i", source, "-o", output],
            check=True,
            capture_output=True,
        )
        body = output.read_bytes()
    if head["bytes"] != len(body):
        raise ValueError(f"Unexpected decompressed size for {file.name}")
    # Packet table lengths count records, not bytes. Match Grove.swift.
    previous = 0
    for key, (start, count) in sorted(head["table"].items(), key=lambda t: t[1][0]):
        unit = {"tv": 48, "lv": 16, "ti": 2, "li": 2, "tu": 24, "pu": 2, "fi": 1, "la": 2}[key[:2]]
        if start < previous or start % 4 or count < 0 or start + unit * count > len(body):
            raise ValueError(f"{file.name} has invalid range for {key}")
        previous = start + unit * count
    return head, body


def coverage(regions, folder):
    """Grounded outdoor trees must be present once, at the authored positions."""
    names = set(json.loads((folder / "maps.json").read_bytes()))
    if not {"town", "0.10", "0.16"} <= names:
        raise ValueError("Missing foundational plant fields")
    if {p.stem for p in folder.glob("*.bin")} != names | {"plants"}:
        raise ValueError("Missing or unlisted plant field")
    for path in regions.glob("*.json"):
        scene = json.loads(path.read_bytes())
        if scene["indoor"]:
            continue
        roots = [(q["x"], q["z"]) for q in scene["chunks"] if q["material"] == 5 and q["top"] > 0]
        if path.stem not in names:
            if roots:
                raise ValueError(f"Missing vegetation for {path.stem}")
            continue
        with (folder / (path.stem + ".bin")).open("rb") as stream:
            size = int.from_bytes(stream.read(8), "little")
            if not 0 < size <= 1048576:
                raise ValueError(f"Invalid vegetation header for {path.stem}")
            field = json.loads(stream.read(size))
            placements = field["place"]
        # Valid indices can silently refer to a different mesh after scenery edits.
        roles = [item["material"] for item in scene["chunks"]]
        ground, gone = field["ground"], field["gone"]
        if ground != [i for i, m in enumerate(roles) if m == 1]:
            raise ValueError(f"Stale ground references for {path.stem}")
        hidden = set(gone)
        if (
            len(hidden) != len(gone)
            or not {i for i, m in enumerate(roles) if m in (2, 5)} <= hidden
            or not hidden <= {i for i, m in enumerate(roles) if m in (2, 5, 6)}
        ):
            raise ValueError(f"Stale vegetation references for {path.stem}")
        if len(placements) != len(roots) or any(
            not (abs(x - p[2]) < 0.001 and abs(z - p[4]) < 0.001) for (x, z), p in zip(roots, placements)
        ):
            raise ValueError(f"Changed tree placement for {path.stem}")


def check(root, regions=None):
    folder = root / "grove"
    names = json.loads((folder / "maps.json").read_text())
    if (
        not names
        or len(names) != len(set(names))
        or not all(re.fullmatch(r"town|\d+\.\d+", n) for n in names)
    ):
        raise ValueError("Invalid grove map list")
    plants, body = unpacked(folder / "plants.bin")
    for key, (start, count) in plants["table"].items():
        if key.startswith(("ti", "li")):
            mesh = "tv0" if key.startswith("ti") else "lv" + key[2:-1]
            if max(struct.unpack_from(f"<{count}H", body, start)) >= plants["table"][mesh][1]:
                raise ValueError(f"{key} indexes outside {mesh}")
    for name in names:
        m, _ = unpacked(folder / (name + ".bin"))
        table = m["table"]
        area = m["w"] * m["h"]
        if not (
            area > 0
            and table["land"][1] == area * 2
            and table["push"][1] == len(m["place"]) * 28
            and all(table[f"field{i}"][1] == area * 4 for i in range(3))
        ):
            raise ValueError(f"Invalid ground dimensions for {name}")
        for kind, _, _, first, count, _, _ in m["cells"]:
            if (
                f"tv{kind}" not in plants["table"]
                or first < 0
                or count <= 0
                or first + count > table["tufts"][1]
            ):
                raise ValueError(f"Invalid grass cell for {name}")
        for kind, palette, _, _, _, size, _ in m["place"]:
            if not (0 <= kind < len(plants["kinds"]) and 0 <= palette < 5 and size > 0):
                raise ValueError(f"Invalid plant instance for {name}")
    source = regions if regions is not None else root / "regions"
    if source.is_dir():
        coverage(source, folder)
    elif regions is not None:
        raise ValueError("Missing region directory")
    return len(names)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path, help="Pack root containing grove/")
    parser.add_argument("--regions", type=Path)
    args = parser.parse_args()
    print(f"Checked vegetation for {check(args.root, args.regions)} maps")
