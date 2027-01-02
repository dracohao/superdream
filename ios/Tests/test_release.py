"""Release metadata must work with the app's actual GitHub update parser."""
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
import release_ipa as release


class Release(unittest.TestCase):
    def test_tag(self):
        tag = "app-v" + release.APP_VERSION
        release.check_tag(tag)
        release.check_tag(tag + "-beta.2")
        for bad in ["graphics-2", "app-v999.999.999", tag + "-beta.0", tag + "+1", tag + "/other"]:
            with self.subTest(tag=bad), self.assertRaises(ValueError):
                release.check_tag(bad)

    def test_identity(self):
        info = dict(CFBundleIdentifier="ai.dreamslate.superdream",
                    CFBundleShortVersionString=release.APP_VERSION,
                    CFBundleExecutable="superdream", CFBundleSupportedPlatforms=["iPhoneOS"],
                    DTPlatformName="iphoneos", MinimumOSVersion="18.0")
        release.check_info(info)
        for key in info:
            with self.subTest(key=key), self.assertRaises(ValueError):
                release.check_info({**info, key: "unexpected"})

    def test_update(self):
        with tempfile.TemporaryDirectory() as tmp:
            probe = Path(tmp) / "probe"
            subprocess.run(["swiftc", ROOT / "ios/Console/AppUpdates.swift",
                            ROOT / "ios/Tests/ReleaseProbe.swift", "-o", probe], check=True)
            subprocess.run([probe, release.APP_VERSION, release.notes("app-v" + release.APP_VERSION,
                            "18.0", "test.ipa", "test-source.zip", "abc")], check=True)
