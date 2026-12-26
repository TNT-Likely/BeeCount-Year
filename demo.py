"""Build the public site exclusively from a deterministic fictional ledger."""

from datetime import datetime, timedelta, timezone
from pathlib import Path

from render import build
from report import rollup


def sample_rows():
    # No random seeds, network clients, file inputs or wall-clock dependencies.
    labels = ["Food", "Home", "Food", "Transit", "Leisure", "Food", "Health", "Travel"]
    start = datetime(2025, 1, 1, tzinfo=timezone.utc)
    for i in range(730):
        date = start + timedelta(days=i)
        if date.day == 1:
            yield dict(
                tx_type="income", amount=4200 + (i // 365) * 300, happened_at=date
            )
        if i % 6 in (0, 2) and not 421 < i < 472:
            continue
        for j in range(2 + i % 5):
            yield dict(
                tx_type="expense",
                amount=(450 + (i * 17 + j * 419) % 3600) / 100,
                happened_at=date + timedelta(hours=(i * 5 + j * 8) % 15),
                category_name=labels[(i * 13 + j**2) % len(labels)],
            )


def sample():
    story, _ = rollup(
        sample_rows(),
        {"month_start_day": 1, "currency": "USD"},
        {},
        2026,
        "Asia/Shanghai",
        datetime(2027, 1, 1, tzinfo=timezone.utc),
        "demo",
    )
    return story


if __name__ == "__main__":
    page = Path(__file__).parent / "site" / "index.html"
    page.parent.mkdir(exist_ok=True)
    page.write_text(build(sample()), encoding="utf-8")
