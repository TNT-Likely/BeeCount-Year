"""BeeCount Year: local-only CLI. Logs never contain ledger values or credentials."""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import getpass
import json
import os
from pathlib import Path
import tempfile
import sys

from cloud import Reader, Problem, from_cloud

HOME = Path.home() / "Library" / "Application Support" / "BeeCount" / "YearLocal"
SOURCE = Path(__file__).resolve().parent


def save_private(path, data):
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    if path.parent.is_symlink() or path.parent.resolve().is_relative_to(SOURCE):
        raise Problem("私人文件必须放在项目外的独立目录。")
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        try:
            os.fchmod(tmp.fileno(), 0o600)
            tmp.write(data)
            tmp.flush()
            os.fsync(tmp.fileno())
            os.replace(tmp.name, path)
        finally:
            Path(tmp.name).unlink(missing_ok=True)


def load_cloud(args):
    def read(file, prompt):
        return (Path(file).read_text() if file else getpass.getpass(prompt)).strip()

    endpoint = read(args.endpoint_file, "Cloud 地址（输入隐藏） ")
    token = read(args.token_file, "MCP 只读令牌（输入隐藏） ")
    name = read(args.ledger_file, "") if args.ledger_file else ""
    if not args.endpoint_file and not name:
        name = getpass.getpass("账本名称（留空使用首选账本） ").strip()
    client = Reader(endpoint, token)
    try:
        doc, _ = from_cloud(
            client, name, args.year, args.zone, datetime.now(timezone.utc)
        )
        return doc
    finally:
        client.close()


def main():
    os.umask(0o077)
    p = argparse.ArgumentParser(description="在本机生成 BeeCount 年报")
    p.add_argument("--year", type=int, default=2026)
    p.add_argument("--zone", default="Asia/Shanghai")
    p.add_argument("--locale", choices=("en", "zh-CN", "zh-TW"), default="en")
    p.add_argument("--endpoint-file", type=Path)
    p.add_argument("--token-file", type=Path)
    p.add_argument("--ledger-file", type=Path)
    opts = p.add_mutually_exclusive_group()
    opts.add_argument("--collect", action="store_true", help="只生成本机汇总")
    opts.add_argument(
        "--render", action="store_true", help="用上次本地汇总重新生成，不连接 Cloud"
    )
    args = p.parse_args()
    storage = HOME / f"story-{args.year}.json"
    if args.render:
        data = json.loads(storage.read_text())
    else:
        data = load_cloud(args)
        save_private(
            storage, json.dumps(data, ensure_ascii=False, allow_nan=False).encode()
        )
        print("汇总成功，分页、统计月份、有效日期与金额合计已交叉核对。")
        print(
            "上年同期",
            "可对比" if data["previous"] else "无完整口径",
            "·",
            "已折算" if not data["missing"] else "存在未折算项",
        )
    if not args.collect:
        from render import build

        data["locale"] = args.locale
        path = HOME / f"BeeCount-{args.year}.html"
        save_private(path, build(data).encode())
        print("已生成仅本机可读的离线年报", path.name)


if __name__ == "__main__":
    try:
        main()
    except Problem as err:
        print("未生成。", str(err), file=sys.stderr)
        raise SystemExit(1)
    except Exception as err:
        import traceback

        trace = traceback.extract_tb(err.__traceback__)
        locations = [
            f"{Path(t.filename).name}#{t.lineno}"
            for t in trace
            if Path(t.filename).parent == SOURCE
        ]
        print("未生成。", type(err).__name__, *locations, file=sys.stderr)
        raise SystemExit(1)
