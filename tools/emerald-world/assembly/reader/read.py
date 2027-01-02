"""Read one static Emerald scene from a verified local cartridge."""

import argparse
import hashlib
import json
from pathlib import Path
import struct
import sys

TOOLS = Path(__file__).resolve().parents[2]
ALTERNATES = json.loads((TOOLS / "scenery/alternate-layouts.json").read_bytes())


def key(area):
    return f"{area & 255}.{area >> 8}"


def native(mid):
    group, number = map(int, mid.split("."))
    area = group + 256 * number
    if key(area) != mid or not 0 <= area < 2**31:
        raise ValueError(f"bad region key {mid}")
    return area


REVISION = "a9dec84dfe7f62ab2220bafaef7479da0929d066ece16a6885f6226db19085af"
DIRECTIONS = {1: "south", 2: "north", 3: "west", 4: "east", 5: "dive", 6: "emerge"}


class Cartridge:
    def __init__(self, rom):
        if len(rom) != 1 << 24 or hashlib.sha256(rom).hexdigest() != REVISION:
            raise ValueError("unsupported BPEE revision")
        self.rom = rom
        scope = json.loads((TOOLS / "catalog.json").read_bytes())
        self.maps = scope["maps"]
        self.pairs = scope["layoutSets"]

    def _read(self, address, fmt):
        fmt = "<" + fmt
        if not 0 <= address <= len(self.rom) - struct.calcsize(fmt):
            raise ValueError(f"read outside cartridge at {address:#x}")
        return struct.unpack_from(fmt, self.rom, address)

    def _ptr(self, address, optional=False):
        (value,) = self._read(address, "I")
        if optional and value == 0:
            return None
        offset = value - 0x08000000
        if not 0 <= offset < len(self.rom):
            raise ValueError(f"bad pointer at {address:#x}")
        return offset

    def _layout(self, number):
        if type(number) is not int or not 1 <= number <= len(self.pairs):
            raise ValueError("invalid layout number")
        return self._ptr(0x481DD4 + 4 * (number - 1))

    def read(self, mid, layout=None):
        # Reject aliases and out-of-group indices before indexing either table.
        if mid not in self.maps:
            raise ValueError(f"unknown map {mid}")
        group, number = map(int, mid.split("."))
        header = self._ptr(self._ptr(0x486578 + 4 * group) + 4 * number)
        (original,) = self._read(header + 18, "H")
        base = self._layout(original)
        if original != self.maps[mid][0] or self._ptr(header) != base:
            raise ValueError(f"{mid} layout mismatch")

        presentation = mid
        if layout is None:
            layout = original
        elif type(layout) is not int:
            raise ValueError("expected an integer layout")
        elif layout != original:
            # Only Region.c alternateRegion has a distinct scene on disk.
            if layout != ALTERNATES.get(mid):
                raise ValueError(f"unsupported layout {layout} for {mid}")
            base = self._layout(layout)
            presentation = key(native(mid) + 65536)

        width, height = self._read(base, "II")
        if not (1 <= width <= 1024 and 1 <= height <= 1024 and (width + 15) * (height + 14) <= 10240):
            raise ValueError("invalid map dimensions")
        banks = self.pairs[layout - 1]
        attributes = [self._ptr(self._ptr(base + k) + 16) for k in (16, 20)]

        def cells(pointer, count):
            result = []
            for word in self._read(self._ptr(pointer), f"{count}H"):
                code = word & 1023
                side, index = divmod(code, 512)
                (attr,) = self._read(attributes[side] + 2 * index, "H")
                result.append(
                    dict(
                        key=f"{banks[side]}/{code}",
                        word=word,
                        behavior=attr & 255,
                        layer=attr >> 12,
                        collision=(word >> 10) & 3,
                        elevation=word >> 12,
                    )
                )
            return result

        # Events and links always belong to the original header. Empty arrays
        # may have null pointers, even when other event kinds are present.
        def rows(pointer, count, stride):
            if count:
                start = self._ptr(pointer)
                for i in range(count):
                    yield start + i * stride

        events = self._ptr(header + 4)
        objects, warps = self._read(events, "BB")
        actors, exits, connections = [], [], []
        for row in rows(events + 4, objects, 24):
            local_id, graphics, x, z = self._read(row, "BBxxhh")
            actor = dict(localID=local_id, graphics=graphics, x=x, z=z)
            # The movement and trainer type belong to ObjectEventTemplate.
            # Keep the script, flags and original art out of the scene.
            movement, trainer = self._read(row + 9, "BxxH")
            if movement == 76:  # MOVEMENT_TYPE_INVISIBLE
                actor["invisible"] = True
            if trainer in (1, 2, 3):
                actor["trainer"] = True
                if 7 <= movement <= 10:
                    actor["fixedFacing"] = True
            # BPEE reserves the last sixteen template bytes for
            # VAR_OBJ_GFX_ID_0 through _F. Never freeze a save's current outfit.
            if graphics >= 240:
                actor["graphicsVar"] = 0x4010 + graphics - 240
            actors.append(actor)
        for row in rows(events + 8, warps, 8):
            x, z, m, g = self._read(row, "hhxxBB")
            exits.append(dict(x=x, z=z, target=f"{g}.{m}"))
        links = self._ptr(header + 12, optional=True)
        if links is not None:
            (count,) = self._read(links, "I")
            for row in rows(links + 4, count, 12):
                direction, offset, g, m = self._read(row, "IiBB")
                if direction not in DIRECTIONS:
                    raise ValueError(f"unknown connection direction {direction}")
                connections.append(
                    dict(direction=DIRECTIONS[direction], offset=offset, target=f"{g}.{m}")
                )

        return dict(
            id=mid,
            presentation=presentation,
            layout=layout,
            width=width,
            height=height,
            cells=cells(base + 12, width * height),
            border=cells(base + 8, 4),
            actors=actors,
            exits=exits,
            connections=connections,
        )


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--rom", type=Path, required=True)
    parser.add_argument("--map", required=True, metavar="GROUP.NUMBER")
    parser.add_argument("--layout", type=int)
    args = parser.parse_args()
    try:
        with args.rom.open("rb") as file:
            cartridge = Cartridge(file.read((1 << 24) + 1))
        reading = cartridge.read(args.map, args.layout)
    except (ValueError, OSError) as error:
        parser.error(str(error))
    print(json.dumps(reading, separators=(",", ":")))


if __name__ == "__main__":
    main()
