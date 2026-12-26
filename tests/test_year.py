from datetime import datetime, timezone
import hashlib
import base64
import json
import re
import unittest
from zoneinfo import ZoneInfo

from cloud import Reader, Problem, unwrap
from render import build
from report import rollup, bounds


def entry(when="2026-01-02T06:00:00Z", amount="10.14", kind="expense", **extras):
    return dict(happened_at=when, tx_type=kind, amount=amount, **extras)


def compile_rows(rows, year=2026, start=1, cats=None, currency="CNY", now=None):
    return rollup(
        rows,
        {"month_start_day": start, "currency": currency},
        cats or {},
        year,
        "Asia/Shanghai",
        now or datetime(year + 1, 2, 1, tzinfo=timezone.utc),
        "test",
    )[0]


class ReportTest(unittest.TestCase):
    def test_local_date_and_shifted_month(self):
        doc = compile_rows(
            [
                entry("2026-01-09T16:00:00Z"),
                entry("2026-02-09T15:59:59Z"),
                entry("2026-02-09T16:00:00Z"),
                entry("2027-01-09T15:59:59Z"),
                entry("2027-01-09T16:00:00Z"),
            ],
            start=10,
        )
        self.assertEqual(
            (doc["entries"], doc["monthlyDays"][:2], doc["monthlyDays"][-1]),
            (4, [2, 1], 1),
        )
        self.assertEqual(doc["days"][0], 1)
        self.assertEqual(doc["days"][-1], 1)

    def test_leap_day(self):
        doc = compile_rows([entry("2024-02-29T05:00:00Z")], year=2024)
        self.assertEqual(len(doc["days"]), 366)
        self.assertEqual(doc["days"][59], 1)
        zone = ZoneInfo("Asia/Shanghai")
        self.assertEqual(
            bounds(2024, 1, zone, datetime(2024, 2, 29, 16, tzinfo=zone))[1],
            datetime(2023, 2, 28, 16, tzinfo=zone),
        )

    def test_same_period_only(self):
        d = compile_rows(
            [
                entry(),
                entry("2025-01-05T02:00:00Z"),
                entry("2025-09-01T00:00:00Z"),
                entry("2026-02-02T12:00:00Z"),
            ],
            now=datetime(2026, 2, 2, 11, tzinfo=timezone.utc),
        )
        self.assertEqual(
            (d["entries"], d["monthCount"], d["previous"]), (1, 2, ["0", "1014"])
        )

    def test_missing_and_foreign_amounts(self):
        mixed = [entry(currency_code="USD"), entry()]
        d = compile_rows(mixed)
        self.assertIsNone(d["totals"])
        self.assertIsNone(d["months"])
        self.assertEqual(d["categories"], [])
        mixed[0]["native_amount"] = "70.37"
        self.assertEqual(compile_rows(mixed)["totals"], ["0", "8051"])
        self.assertEqual(
            compile_rows([entry(amount="5")], currency="JPY")["totals"][1], "5"
        )
        self.assertEqual(
            compile_rows([entry(amount="1.046")], currency="KWD")["totals"][1], "1046"
        )

    def test_no_phantom_categories(self):
        d = compile_rows(
            [
                entry(category_id="child"),
                entry(category_name="餐饮"),
                entry(kind="income"),
                entry(kind="transfer"),
                entry(exclude_from_stats=True),
            ],
            cats={"child": "餐饮"},
        )
        self.assertEqual(d["entries"], 3)
        self.assertEqual(d["totals"], ["1014", "2028"])
        self.assertEqual(
            d["categories"], [{"name": "餐饮", "minor": "2028", "count": 2}]
        )
        self.assertIsNone(d["previous"])
        self.assertRaises(Problem, compile_rows, [entry(kind="transfer")])

    def test_large_and_decimal(self):
        d = compile_rows(
            (entry(amount="0.18", category_name=str(i % 8)) for i in range(15001))
        )
        self.assertEqual(d["entries"], 15001)
        self.assertEqual(sum(int(t["minor"]) for t in d["categories"]), 15001 * 18)
        self.assertEqual(len(d["categories"]), 5)

    def test_no_private_payload_outside_aggregate(self):
        doc = compile_rows(
            [
                entry(
                    note="SECRET_NOTE",
                    account_name="SECRET_ACCT",
                    sync_id="SECRET_ID",
                    category_name="</script><img>",
                )
            ]
        )
        html = build(doc)
        data = json.loads(base64.b64decode(re.search('id="story">([^<]+)', html)[1]))
        self.assertEqual(doc, data)
        self.assertNotIn("SECRET_", json.dumps(data))
        self.assertNotIn("</script><img>", html)
        self.assertIn("connect-src 'none'", html)
        js = html.split("<script>")[1].split("</script>")[0]
        self.assertIn(
            base64.b64encode(hashlib.sha256(js.encode()).digest()).decode(), html
        )
        self.assertIsNone(
            re.search(
                r"\b(fetch|WebSocket|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|bcmcp_)\b",
                js,
            )
        )


class ServiceTest(unittest.TestCase):
    def test_allowlist(self):
        c = Reader("https://cloud.example.org", "bcmcp_fixture")
        self.assertEqual(c.path, "/api/v1/mcp")
        self.assertRaises(Problem, c.rpc, "tools/call", {"name": "not_read"})
        self.assertRaises(Problem, Reader, "http://cloud.example.org", "bcmcp_fixture")
        self.assertRaises(
            Problem, Reader, "https://user@cloud.example.org", "bcmcp_fixture"
        )
        self.assertRaises(
            Problem, Reader, "https://cloud.example.org?token=x", "bcmcp_fixture"
        )

    def test_read_pages(self):
        def get(pages):
            r = Reader("https://example.org", "bcmcp_fixture")
            r.schemas = {"list_transactions": {"cursor", "include_excluded"}}
            r.call = lambda *a, **kw: pages.pop(0)
            dt = datetime(2026, 1, 1, tzinfo=timezone.utc)
            return list(r.transactions("l", dt, dt))

        part = dict(total=2, revision=1, items=[dict(sync_id="a")], next_cursor="x")
        end = dict(total=2, revision=1, items=[dict(sync_id="b")])
        self.assertEqual(len(get([part, end])), 2)
        self.assertRaises(Problem, get, [part, {**end, "revision": 2}])
        self.assertRaises(Problem, get, [part, part])
        self.assertRaises(Problem, get, [end])

    def test_protocol(self):
        expected = [{"id": "a"}]
        self.assertEqual(
            unwrap({"result": {"structuredContent": {"result": expected}}}), expected
        )
        self.assertEqual(
            unwrap({"result": {"content": [{"type": "text", "text": '{"id":"a"}'}]}}),
            expected[0],
        )
        with self.assertRaisesRegex(Problem, "更新"):
            unwrap({"error": {"message": "CURSOR_INVALIDATED"}})
