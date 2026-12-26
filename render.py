"""Inline the renderer, trusted local assets and typed data into a private file."""

from __future__ import annotations

import base64
import hashlib
import json
from pathlib import Path
import re

from report import Problem

ROOT = Path(__file__).resolve().parent
PARTS = (
    "engine",
    "locale",
    "stage",
    "journey",
    "spaces",
    "room",
    "chapters",
    "app",
    "controls",
)


def build(story):
    if story["schema"] != 1 or story["source"] not in {"cloud", "test", "demo"}:
        raise Problem("输入不是本版本的年报。")
    if sum(story["days"]) != story["entries"] or len(story["days"]) not in (365, 366):
        raise Problem("年度天数核对失败。")
    label = {"demo": "Sample data", "cloud": "Local report", "test": "Test data"}[
        story["source"]
    ]
    year = int(story["year"])
    data = base64.b64encode(
        json.dumps(
            story, ensure_ascii=False, allow_nan=False, separators=(",", ":")
        ).encode()
    ).decode()
    return (
        template(public=story["source"] == "demo")
        .replace("@YEAR@", str(year))
        .replace("@LABEL@", label)
        .replace("@DATA@", data)
    )


def template(*, extra_script="", public=False):
    """Build only trusted resources. This function never opens a user data path."""

    def text(name):
        return (ROOT / "player" / name).read_text()

    def asset(name):
        return base64.b64encode((ROOT / "assets" / name).read_bytes()).decode()

    code = "\n".join(text(f"{part}.js") for part in PARTS)
    styles = ["launch.css", "journey.css", "local.css"]
    if public:
        code += "\n" + text("public.js")
        styles.append("public.css")
    if extra_script:
        code += "\n" + extra_script
    digest = base64.b64encode(hashlib.sha256(code.encode()).digest()).decode()
    mapping = {
        "YEAR": "@YEAR@",
        "LABEL": "@LABEL@",
        "SCRIPT": code,
        "HASH": digest,
        "DATA": "@DATA@",
        "BRAND": asset("logo.svg"),
        "MUSIC": asset("web.mp3"),
        "SKY": asset("clouds.webp"),
        "WORLD": asset("world.webp"),
        "STYLE": "\n".join(text(name) for name in styles),
        "LOGO": re.sub(
            "<!--.*?-->", "", (ROOT / "assets/logo.svg").read_text(), flags=re.S
        ),
    }
    return re.sub("@([A-Z]+)@", lambda m: mapping[m[1]], text("web.html"))
