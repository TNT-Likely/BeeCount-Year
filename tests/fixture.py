"""Fictional report for visual tests. No connection to Cloud."""

from datetime import datetime, timedelta, timezone
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from report import rollup
from year import HOME, save_private
from render import build


def rows():
    labels = [
        "生活日用",
        "运动健康",
        "交通出行",
        "居家",
        "餐饮",
        "娱乐",
        "旅行",
        "未分类",
    ]
    for i in range(715):
        day = datetime(2025, 1, 1, 0, tzinfo=timezone.utc) + timedelta(days=i)
        if i % 6 in (0, 2) and not 421 < i < 472:
            continue
        for j in range(2 + i % 5):
            yield dict(
                tx_type="expense",
                amount="102.38" if i % 61 else "19989.95",
                happened_at=(day + timedelta(hours=(i * 5 + j * 8) % 15)).isoformat(),
                category_name=labels[(i * 13 + j**2) % len(labels)],
                note="RAW_SENTINEL",
            )
        if i % 14 == 1:
            yield dict(tx_type="income", amount="4928.60", happened_at=day.isoformat())


def payload():
    return rollup(
        rows(),
        {"month_start_day": 1, "currency": "CNY"},
        {},
        2026,
        "Asia/Shanghai",
        datetime(2026, 12, 26, tzinfo=timezone.utc),
        "test",
    )[0]


if __name__ == "__main__":
    save_private(HOME / "checks/fixture.html", build(payload()).encode())
