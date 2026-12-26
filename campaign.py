"""Build the public CSV experience from fixed files and synthetic data."""

import base64
import csv
from datetime import timedelta
import hashlib
import io
import json
import re

from demo import sample, sample_rows
from render import ROOT, github_link, template

DIR = ROOT / "campaign"
PUBLIC_HOST = "year.beejz.com"


def b64(data):
    return base64.b64encode(data).decode("ascii")


def sample_csv():
    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(
        [
            "Type",
            "Category",
            "Subcategory",
            "Amount",
            "Currency",
            "Account",
            "From Account",
            "To Account",
            "Note",
            "Time",
            "Tags",
            "Attachments",
        ]
    )
    for r in sample_rows():
        when = r["happened_at"] + timedelta(hours=8)
        writer.writerow(
            [
                r["tx_type"].title(),
                r.get("category_name", ""),
                "",
                f"{r['amount']:.2f}",
                "USD",
                "",
                "",
                "",
                "",
                when.strftime("  %Y-%m-%d %H:%M:%S  "),
                "",
                "",
            ]
        )
    return out.getvalue().encode("utf-8-sig")


def build_campaign():
    mark = b64((DIR / "invite.png").read_bytes())
    extra = (
        (DIR / "public-player.js")
        .read_text()
        .replace("@QR@", mark)
        .replace("@HOST@", PUBLIC_HOST)
    )
    player = template(extra_script=extra, public_site="campaign")
    frame_hash = re.search("script-src 'sha256-([^']+)'", player)[1]
    story = sample()
    story["source"] = "sample"
    script = "\n".join((DIR / f).read_text() for f in ("csv.js", "site.js")).replace(
        "@CSV@", b64(sample_csv())
    )
    args = dict(
        HOST=PUBLIC_HOST,
        PLAYER=b64(player.encode()),
        SAMPLE=b64(json.dumps(story, ensure_ascii=False).encode()),
        SCRIPT=script,
        HOSTHASH=b64(hashlib.sha256(script.encode()).digest()),
        PLAYERHASH=frame_hash,
        GITHUB=github_link(),
        BRAND=b64((ROOT / "assets/logo.svg").read_bytes()),
        QR=mark,
        CSS=(DIR / "site.css").read_text(),
    )
    html = re.sub("@([A-Z]+)@", lambda m: args[m[1]], (DIR / "index.html").read_text())
    # Keep zone-level optimizers and analytics from modifying the public document.
    headers = """/*
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Content-Security-Policy: frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; connect-src 'none'
  Cache-Control: public, no-transform, no-cache
"""
    return {
        "index.html": html.encode(),
        "_headers": headers.encode(),
        "cover.jpg": (DIR / "cover.jpg").read_bytes(),
    }


if __name__ == "__main__":
    path = ROOT / "public-site"
    path.mkdir(exist_ok=True)
    for file, content in build_campaign().items():
        (path / file).write_bytes(content)
    print("Built the public CSV experience.")
