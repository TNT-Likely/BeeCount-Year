"""Inline the renderer, trusted local assets and typed data into a private file."""

from __future__ import annotations

import base64
import hashlib
import json
from pathlib import Path
import re

from cloud import Problem

ROOT = Path(__file__).resolve().parent
PARTS = ("engine", "stage", "journey", "spaces", "room", "chapters", "app", "controls")


def build(story):
    def text(name):
        return (ROOT / "player" / name).read_text()

    def asset(name):
        return base64.b64encode((ROOT / "assets" / name).read_bytes()).decode()

    if story["schema"] != 1 or story["source"] not in {"cloud", "test"}:
        raise Problem("输入不是本版本的年报。")
    if sum(story["days"]) != story["entries"] or len(story["days"]) not in (365, 366):
        raise Problem("年度天数核对失败。")
    label = "本机年报" if story["source"] == "cloud" else "合成测试"
    year = int(story["year"])
    data = base64.b64encode(
        json.dumps(
            story, ensure_ascii=False, allow_nan=False, separators=(",", ":")
        ).encode()
    ).decode()
    code = "\n".join(text(f"{part}.js") for part in PARTS)
    digest = base64.b64encode(hashlib.sha256(code.encode()).digest()).decode()
    mapping = {
        "YEAR": str(year),
        "LABEL": label,
        "SCRIPT": code,
        "HASH": digest,
        "DATA": data,
        "BRAND": asset("logo.svg"),
        "MUSIC": asset("web.mp3"),
        "SKY": asset("clouds.webp"),
        "WORLD": asset("world.webp"),
        "STYLE": "\n".join(
            text(name) for name in ("launch.css", "journey.css", "local.css")
        ),
        "LOGO": re.sub(
            "<!--.*?-->", "", (ROOT / "assets/logo.svg").read_text(), flags=re.S
        ),
    }
    return re.sub("@([A-Z]+)@", lambda m: mapping[m[1]], text("web.html"))
