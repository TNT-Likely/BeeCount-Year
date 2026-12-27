"""Build the public experience from fixed files and synthetic data."""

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


def social_art():
    # Share the globe and particle renderer without starting a second player.
    engine = (ROOT / "player/engine.js").read_text()
    stage = (ROOT / "player/stage.js").read_text()
    engine = engine[: engine.index("function look()")]
    stage = stage[: stage.index("function tunnel()")]
    # The two small globes have different axial tilts and need separate UV maps.
    for original, small in [
        ("planet('sun',", "planet('sun' + ang,"),
        ("ang, 780)", "ang, 396)"),
        ("U / 152, 0.76", "U / 152, 0.60"),
    ]:
        if stage.count(original) != 1:
            raise ValueError(f"Unexpected ring renderer: {original}")
        stage = stage.replace(original, small)
    return "\n".join(
        [
            "function createOrbitArt() {",
            engine,
            stage,
            (DIR / "social-art.js").read_text(),
            "}",
        ]
    )


def build_campaign():
    codes = {
        lang: {
            fragment: b64(
                (DIR / "qr" / f"{lang}-{fragment.replace('=', '')}.png").read_bytes()
            )
            for fragment in ("play", "pair=0", "pair=1", "pair=2")
        }
        for lang in ("en", "zh-CN", "zh-TW")
    }
    play_codes = {lang: values["play"] for lang, values in codes.items()}
    profiles = (DIR / "personality.js").read_text()
    extra = "\n".join(
        [
            profiles,
            (DIR / "discoveries.js").read_text(),
            (DIR / "timeline.js").read_text(),
            f"const playCodes = {json.dumps(play_codes)};",
            (DIR / "public-player.js").read_text(),
            (DIR / "finale.js").read_text(),
            (DIR / "film.js").read_text(),
        ]
    ).replace("@HOST@", PUBLIC_HOST)
    player = template(
        extra_script=extra,
        extra_style=(DIR / "film.css").read_text(),
        public_site="campaign",
    )
    # Include the two large textures only once in the downloadable HTML.
    world = b64((ROOT / "assets/world.webp").read_bytes())
    sky = b64((ROOT / "assets/clouds.webp").read_bytes())
    player = player.replace(world, "@WORLD@").replace(sky, "@SKY@")
    frame_hash = re.search("script-src 'sha256-([^']+)'", player)[1]
    story = sample()
    story["source"] = "sample"
    script = "\n".join(
        [
            (DIR / "csv.js").read_text(),
            profiles,
            social_art(),
            (DIR / "postcard.js").read_text(),
            f"const inviteCodes = {json.dumps(codes)};",
            (DIR / "social.js").read_text().replace("@HOST@", PUBLIC_HOST),
            (DIR / "site.js").read_text().replace("@CSV@", b64(sample_csv())),
        ]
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
        SKY=sky,
        WORLD=world,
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
    print("Built the public campaign.")
