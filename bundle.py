"""Reproducible, data-free distribution. No network, tokens or user input."""

import argparse
import hashlib
from pathlib import Path
import zlib

from render import ROOT, template


def outputs():
    player = template().encode("utf-8")
    assert player.count(b"@DATA@") == 1 and b"@YEAR@" in player and b"@LABEL@" in player
    return {"player.html": player, "annual_story.py": (ROOT / "report.py").read_bytes()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=ROOT / "dist")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    checksums = []
    for file, data in outputs().items():
        (args.out / file).write_bytes(data)
        checksums.append(f"{hashlib.sha256(data).hexdigest()}  {file}\n")
        print(f"{file}: {len(data)} bytes, zlib {len(zlib.compress(data, 9))} bytes")
    (args.out / "SHA256SUMS").write_text("".join(checksums))


if __name__ == "__main__":
    main()
