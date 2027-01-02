"""Offline seam and coverage regression tests with no game inputs."""

import json
import struct
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace

import numpy as np

from borders import ORIGINAL, join
from build import missing_fields, refresh
from fields import raster

from groveCheck import coverage


def field(value):
    # A 4 by 4 tile map with two tiles of overdraw on every side.
    return SimpleNamespace(
        head={"w": 64, "h": 64},
        start=np.array([-2.5, -2.5]),
        layers=[np.full((64, 64, 4), value, dtype=np.uint8) for _ in range(3)],
    )


class FieldTests(unittest.TestCase):
    def test_edges(self):
        for axis in [0, 1]:
            for direction in [-1, 1]:
                offset = np.zeros(2, dtype=int)
                offset[axis] = direction * 4
                a, b = field(48), field(200)
                join(a, b, offset, [4, 4], [4, 4], axis, False)
                first, second = (a, b) if direction == 1 else (b, a)
                for i in range(3):
                    outside = first.layers[i].swapaxes(1 - axis, 0)
                    inside = second.layers[i].swapaxes(1 - axis, 0)
                    np.testing.assert_array_equal(outside[47:49, 16:48], inside[15:17, 16:48])
                self.assertEqual(a.layers[0][32, 32, 0], 48)

    def test_hand_painted_neighbor_is_immutable(self):
        a, b = field(0), field(200)
        join(a, b, np.array([4, 0]), [4, 4], [4, 4], 0, True)
        self.assertTrue(all((t == 200).all() for t in b.layers))
        self.assertTrue((a.layers[0][16:48, 47] == 200).all())

    def test_top_surface_and_degenerate_face(self):
        triangles = np.array([[[0, y, 0], [1, y, 0], [0, y, 1]] for y in [2, 1]], dtype=float)
        t = np.concatenate((triangles, np.zeros((1, 3, 3))))
        result = raster(t, 0, 0, 8, 8, -9)
        self.assertEqual(result[0, 0], 2)
        self.assertEqual(result[-1, -1], -9)

    def test_lost_tree_and_missing_map(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            regions = root / "regions"
            regions.mkdir()
            names = ["town", "0.10", "0.16", "0.4"]
            (root / "maps.json").write_text(json.dumps(names))
            for key in [*names, "plants"]:
                (root / (key + ".bin")).touch()
            scene = dict(
                indoor=False,
                chunks=[dict(material=5, x=2, z=3, top=1), dict(material=5, top=0)],
            )
            (regions / "0.4.json").write_text(json.dumps(scene))

            def plant(x):
                head = json.dumps(
                    {"ground": [], "gone": [0, 1], "place": [[1, 0, x, 0, 3, 1, 0]]}
                ).encode()
                (root / "0.4.bin").write_bytes(len(head).to_bytes(8, "little") + head)

            plant(2)
            coverage(regions, root)
            plant(1)
            with self.assertRaisesRegex(ValueError, "placement"):
                coverage(regions, root)
            (root / "0.4.bin").unlink()
            (root / "maps.json").write_text(json.dumps(names[:-1]))
            with self.assertRaisesRegex(ValueError, "Missing vegetation"):
                coverage(regions, root)


class MissingFieldTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.pack = Path(temp.name)
        self.grove = self.pack / "grove"
        self.grove.mkdir()
        (self.pack / "regions").mkdir()
        self.names = ORIGINAL | {"0.4"}
        (self.grove / "maps.json").write_text(json.dumps(sorted(self.names)))
        for name in self.names | {"plants"}:
            (self.grove / (name + ".bin")).touch()

    def scene(self, key, top, indoor=False):
        path = self.pack / "regions" / (key + ".json")
        scene = {
            "name": "Forest",
            "indoor": indoor,
            "bytes": 1,
            "chunks": [{"material": 1}, {"material": 5, "top": top}],
        }
        path.write_text(json.dumps(scene))
        path.with_suffix(".bin").write_bytes(b"x")
        return path

    def test_only_requested_missing_outdoor_roots(self):
        self.scene("0.4", 4)
        self.scene("0.5", 0)
        self.scene("0.6", 3, indoor=True)
        new = self.scene("0.7", 1)
        self.scene("0.8", 2)
        self.assertEqual(
            missing_fields(self.pack, ["0.4", "0.5", "0.6", "0.7", "0.7"]),
            (self.names, [new]),
        )
        self.assertEqual(missing_fields(self.pack, ["0.4"]), (self.names, []))

    def test_reject_unlisted_or_missing_packet(self):
        orphan = self.grove / "0.5.bin"
        orphan.touch()
        with self.assertRaisesRegex(ValueError, "inventory"):
            missing_fields(self.pack, ["0.5"])
        orphan.unlink()
        (self.grove / "0.4.bin").unlink()
        with self.assertRaisesRegex(ValueError, "inventory"):
            missing_fields(self.pack, ["0.4"])

    def test_reject_invalid_request_and_truncated_mesh(self):
        with self.assertRaisesRegex(ValueError, "region ID"):
            missing_fields(self.pack, ["../0.5"])
        self.scene("0.5", 3).with_suffix(".bin").write_bytes(b"")
        with self.assertRaisesRegex(ValueError, "geometry size"):
            missing_fields(self.pack, ["0.5"])


class ReindexPaintedField(unittest.TestCase):
    def test_reindex_preserves_art_and_rejects_moved_roots(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            grove = root / "grove"
            grove.mkdir()
            tree = {"material": 5, "x": 2, "z": 3, "top": 1}
            scene = {"bytes": 4, "chunks": [tree, {"material": 1}]}
            header = {"leafy": [], "ground": [0], "gone": [1], "place": [[0, 0, 2, 0, 3]]}
            raw = json.dumps(header).encode()
            field = grove / "0.10.bin"
            payload = bytes(range(256))
            field.write_bytes(struct.pack("<Q", len(raw)) + raw + payload)
            (root / "0.10.bin").write_bytes(b"mesh")
            manifest = root / "0.10.json"
            manifest.write_text(json.dumps(scene))
            refresh(root, grove, "0.10")
            result = field.read_bytes()
            end = 8 + struct.unpack_from("<Q", result)[0]
            self.assertEqual(json.loads(result[8:end]), dict(header, ground=[1], gone=[0]))
            self.assertEqual(result[end:], payload)
            tree["z"] += 1
            manifest.write_text(json.dumps(scene))
            with self.assertRaisesRegex(ValueError, "changed landscape"):
                refresh(root, grove, "0.10")
            self.assertEqual(field.read_bytes(), result)


if __name__ == "__main__":
    unittest.main()
