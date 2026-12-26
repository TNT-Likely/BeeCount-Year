"""The Pages upload is an exact, closed set. Never upload the checkout."""

from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from campaign import build_campaign


def verify(folder):
    expected = build_campaign()
    if b"no-transform" not in expected["_headers"]:
        raise ValueError("Cloudflare must leave the static HTML intact")
    if folder.is_symlink() or {p.name for p in folder.iterdir()} != set(expected):
        raise ValueError("Unexpected files in the public site")
    for name, payload in expected.items():
        path = folder / name
        if path.is_symlink() or not path.is_file() or path.read_bytes() != payload:
            raise ValueError("Only exact campaign files may be deployed")
    print("Verified the public campaign against its synthetic sources.")


if __name__ == "__main__":
    verify(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "public-site")
