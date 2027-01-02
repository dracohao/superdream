"""Join material samples across connected sections without moving the underlying meshes."""

import json
from pathlib import Path
import subprocess
import tempfile

import numpy as np

ORIGINAL = {"town", "0.10", "0.16"}


def read_packet(source):
    data = source.read_bytes()
    n = int.from_bytes(data[:8], "little")
    h = json.loads(data[8 : 8 + n])
    return h, data[8 + n :]


def codec(data, operation):
    with tempfile.TemporaryDirectory() as temp:
        source = Path(temp) / "in"
        target = Path(temp) / "out"
        source.write_bytes(data)
        subprocess.run(
            ["compression_tool", operation, "-a", "lzfse", "-i", source, "-o", target],
            capture_output=True,
            check=True,
        )
        return target.read_bytes()


class Packet:
    def __init__(self, path):
        self.head, data = read_packet(path)
        self.body = bytearray(codec(data, "-decode"))
        h = self.head
        if len(self.body) != h["bytes"] or h["bytes"] > 16 * 1024**2:
            raise ValueError(f"Bad packet size {path}")
        self.layers = [
            np.ndarray(
                (h["h"], h["w"], 4),
                dtype="u1",
                buffer=self.body,
                offset=h["table"][f"field{i}"][0],
            )
            for i in range(3)
        ]
        self.start = np.array([h["x0"], h["z0"]])

    def save(self, path):
        # On islands with only trees or only grass, the empty span must
        # still bind to a unique, aligned address inside the Metal buffer.
        for span in self.head["table"].values():
            if not span[1]:
                span[0] = len(self.body)
                self.body.extend(bytes(16))
        self.head["bytes"] = len(self.body)
        head = json.dumps(self.head, separators=(",", ":"), sort_keys=True, allow_nan=False).encode()
        path.write_bytes(len(head).to_bytes(8, "little") + head + codec(self.body, "-encode"))


def join(a, b, offset, size, other, axis, fixed):
    # Work in the local frame of a. At each boundary all textures sample
    # the same world-space points on both sides. Fade back over 1.5 tiles.
    edge = size[axis] - 0.5 if offset[axis] > 0 else -0.5
    cross = 1 - axis
    lo = max(0, offset[cross])
    hi = min(size[cross], offset[cross] + other[cross])
    if hi <= lo:
        return
    t = np.arange(lo * 8, hi * 8) / 8 - 0.5 + 1 / 16
    d = (np.arange(-12, 12) + 0.5) / 8
    uv = np.stack(np.meshgrid(t, d + edge), axis=-1)
    if axis == 0:
        uv = uv[..., ::-1]

    def indices(packet, coords):
        xy = np.floor((coords - packet.start) * 8).astype(int)
        x, y = xy[..., 0], xy[..., 1]
        valid = (x >= 0) & (x < packet.head["w"]) & (y >= 0) & (y < packet.head["h"])
        return y, x, valid

    ay, ax, va = indices(a, uv)
    by, bx, vb = indices(b, uv - offset)
    ok = va & vb
    if not np.any(ok):
        return
    w = np.clip(1 - abs(d) / 1.5, 0, 1)
    w[np.abs(d) < 0.14] = 1
    w = (w * w * (3 - 2 * w))[:, None, None]
    # The foundational three maps already have hand-painted fields.
    for i, (left, right) in enumerate(zip(a.layers, b.layers)):
        x = left[ay[ok], ax[ok]].astype(float)
        y = right[by[ok], bx[ok]].astype(float)
        mix = np.broadcast_to(w, (*ok.shape, 1))[ok]
        target = y if fixed else (x + y) * 0.5
        if not fixed and i == 0:
            # Each map has a skirt outside its borders. It may be unpainted.
            # Never turn a grass verge into a dirt strip because of this padding.
            target[:, 0] = np.maximum(x[:, 0], y[:, 0])
            target[:, 1] = np.maximum(x[:, 1], y[:, 1])
        if not fixed and i == 2:
            target = np.maximum(x, y)
        left[ay[ok], ax[ok]] = np.rint(x + mix * (target - x))
        if not fixed:
            right[by[ok], bx[ok]] = np.rint(y + mix * (target - y))


def finish(pack, source, destination, existing=ORIGINAL):
    destination.mkdir(parents=True, exist_ok=False)
    for key in existing | {"plants"}:
        name = key + ".bin"
        (destination / name).write_bytes((pack / "grove" / name).read_bytes())
    maps = {}
    for p in sorted(source.glob("*.bin")):
        h, _ = read_packet(p)
        if not h["place"] and not h["cells"]:
            continue
        if any(row[5] <= 0 for row in h["place"]):
            raise ValueError("Nonpositive tree height " + p.stem)
        maps[p.stem] = json.loads((pack / "regions" / (p.stem + ".json")).read_bytes())

    def size(k):
        if k == "town":
            return [20, 20]
        r = maps.get(k) or json.loads((pack / "regions" / (k + ".json")).read_bytes())
        return [r["width"], r["height"]]

    cache = {}

    def get(k):
        if k not in cache:
            folder = destination if k in existing else source
            cache[k] = Packet(folder / (k + ".bin"))
        return cache[k]

    for k, m in maps.items():
        a = get(k)
        # A forest road and its town must use the same painter. Bare sand,
        # ash and exposed rock retain their authored materials.
        a.head["soil"] = a.head["table"]["tufts"][1] >= 80 and k not in (
            "0.39",
            "0.7",
            "24.12",
        )
        for link in m.get("links", []):
            idx = link["id"]
            other = "town" if idx == 2304 else f"{idx & 255}.{idx >> 8}"
            fixed = other in existing
            if not fixed and (other not in maps or other <= k):
                continue
            offset = np.array([link["x"], link["z"]])
            axis = next(i for i in range(2) if offset[i] in (size(k)[i], -size(other)[i]))
            join(a, get(other), offset, size(k), size(other), axis, fixed)
        a.save(destination / (k + ".bin"))
        del cache[k]
    keys = sorted(set(maps) | existing)
    (destination / "maps.json").write_text(json.dumps(keys, separators=(",", ":")))
    print("Vegetation coverage:", len(keys))
