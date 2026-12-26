"""Fail closed before publishing anything beyond the synthetic HTML and host files."""

import base64
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from demo import sample
from render import build
from bundle import outputs


def verify():
    site, dist = ROOT / "site", ROOT / "dist"
    story = sample()
    html = (site / "index.html").read_text(encoding="utf-8")
    raw = re.search('id="story">([^<]+)</script>', html)
    if not raw or json.loads(base64.b64decode(raw[1], validate=True)) != story:
        raise ValueError("Unexpected public data")
    if story["source"] != "demo" or html != build(story):
        raise ValueError("Public page must be the exact sample build")
    for directory, files in [
        (site, {"index.html"}),
        (dist, {*outputs(), "SHA256SUMS"}),
    ]:
        if directory.is_symlink() or set(directory.iterdir()) != {
            directory / n for n in files
        }:
            raise ValueError("Unexpected distribution contents")
        for path in directory.iterdir():
            if path.is_symlink() or not path.is_file():
                raise ValueError("Only regular files can be published")
            if re.search(
                rb"bcmcp_|/Users/|-----BEGIN .*PRIVATE KEY|workers\.dev",
                path.read_bytes(),
            ):
                raise ValueError("Unexpected private marker")
    for name, payload in outputs().items():
        if (dist / name).read_bytes() != payload:
            raise ValueError("Host files must be data-free builds")
    print("Public demo matched the synthetic fixture. Verified both host artifacts.")


if __name__ == "__main__":
    verify()
