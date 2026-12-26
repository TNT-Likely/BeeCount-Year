"""Read only the selected ledger through the user's BeeCount MCP endpoint."""

from __future__ import annotations

import http.client
from ipaddress import ip_address, ip_network
import json
import ssl
import time
from decimal import Decimal
from urllib.parse import urlsplit

from zoneinfo import ZoneInfo

from report import Problem, bounds, rollup


ALLOWED_TOOLS = frozenset(
    {
        "list_ledgers",
        "list_categories",
        "list_transactions",
        "get_analytics_summary",
    }
)


def unwrap(reply):
    if not isinstance(reply, dict):
        raise Problem("Cloud 返回格式异常。")
    if "error" in reply or reply.get("result", {}).get("isError"):
        # Never echo a remote message. It can include ledger fields.
        if "CURSOR_INVALIDATED" in json.dumps(reply):
            raise Problem("查询期间账本有更新，请重新生成。")
        raise Problem("Cloud 拒绝了读取请求，请检查令牌的读取权限和版本。")
    body = reply["result"]
    if "structuredContent" in body and body["structuredContent"] is not None:
        value = body["structuredContent"]
        return (
            value["result"]
            if isinstance(value, dict) and set(value) == {"result"}
            else value
        )
    blocks = body.get("content", [])
    parts = [
        json.loads(piece["text"], parse_float=Decimal)
        for piece in blocks
        if piece.get("type") == "text"
    ]
    return parts[0] if len(parts) == 1 else parts


class Reader:
    def __init__(self, endpoint, token):
        u = urlsplit(endpoint.strip())
        if (
            not u.hostname
            or u.username is not None
            or u.password is not None
            or u.query
            or u.fragment
            or u.scheme not in ("http", "https")
        ):
            raise Problem("请填写自己的 Cloud 地址，不要附带查询参数或登录信息。")
        if u.scheme == "http" and u.hostname not in ("127.0.0.1", "localhost", "::1"):
            try:
                ip = ip_address(u.hostname)
            except ValueError:
                raise Problem("域名需要 HTTPS 连接。") from None
            private_networks = (
                "10.0.0.0/8",
                "172.16.0.0/12",
                "192.168.0.0/16",
                "fc00::/7",
            )
            if not any(ip in ip_network(cidr) for cidr in private_networks):
                raise Problem("公网实例需要 HTTPS 连接。")
            print(
                "仅直连指定的内网地址。HTTP 没有 TLS，请仅在可信网络使用临时只读令牌。",
                flush=True,
            )
        if (
            not token.startswith("bcmcp_")
            or not token.isascii()
            or any(c.isspace() for c in token)
        ):
            raise Problem("需要 Cloud 的只读 MCP 个人访问令牌。")
        self.origin = u
        self.path = u.path.rstrip("/")
        if self.path.endswith("/api/v1"):
            self.path += "/mcp"
        elif not self.path.endswith("/mcp"):
            self.path += "/api/v1/mcp"
        self.headers = {
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
            "Authorization": "Bearer " + token,
            "User-Agent": "BeeCount-Year-Local/1.0",
        }
        self.index = 0
        self.conn = None
        self.schemas = {}

    def close(self):
        if self.conn:
            self.conn.close()
            self.conn = None

    def rpc(self, method, params, *, notify=False):
        if method not in (
            "initialize",
            "notifications/initialized",
            "tools/list",
            "tools/call",
        ):
            raise Problem("不支持的请求。")
        if method == "tools/call" and params.get("name") not in ALLOWED_TOOLS:
            raise Problem("只允许年报读取接口。")
        self.index += 1
        msg = {"jsonrpc": "2.0", "method": method, "params": params}
        if not notify:
            msg["id"] = self.index
        for attempt in range(3):
            try:
                if self.conn is None:
                    url = self.origin
                    cls = (
                        http.client.HTTPSConnection
                        if url.scheme == "https"
                        else http.client.HTTPConnection
                    )
                    self.conn = cls(url.hostname, url.port, timeout=18)
                self.conn.request(
                    "POST", self.path, json.dumps(msg).encode(), self.headers
                )
                res = self.conn.getresponse()
                code = res.status
                data = res.read(12_000_001)
                if len(data) > 12_000_000:
                    raise Problem("Cloud 单页响应过大，已停止。")
                if code in (429, 502, 503, 504) and attempt < 2:
                    self.close()
                    time.sleep(1 + attempt * 2)
                    continue
                if code not in (200, 202, 204):
                    raise Problem("Cloud 请求未成功，HTTP %d。未跟随重定向。" % code)
                if notify:
                    return None
                sid = res.getheader("Mcp-Session-Id")
                if sid:
                    self.headers["Mcp-Session-Id"] = sid
                reply = json.loads(data, parse_float=Decimal)
                if reply.get("id") != self.index:
                    raise Problem("Cloud 返回了不匹配的响应。")
                return reply
            except ssl.SSLError:
                raise Problem("无法验证 Cloud 的 TLS 证书。") from None
            except (OSError, http.client.HTTPException):
                self.close()
                if attempt == 2:
                    raise Problem("无法连接到你的 Cloud，未生成不完整年报。") from None
                time.sleep(0.7)
            except (ValueError, UnicodeError):
                raise Problem("Cloud 没有返回预期的 JSON，请核对 MCP 地址。") from None

    def initialize(self):
        hello = self.rpc(
            "initialize",
            {
                "protocolVersion": "2025-06-18",
                "capabilities": {},
                "clientInfo": {"name": "BeeCount-Year-Local", "version": "1.0"},
            },
        ).get("result", {})
        if "protocolVersion" not in hello:
            raise Problem("此实例无法建立 MCP 会话。")
        self.headers["MCP-Protocol-Version"] = hello["protocolVersion"]
        self.rpc("notifications/initialized", {}, notify=True)
        tools = self.rpc("tools/list", {}).get("result", {}).get("tools", [])
        self.schemas = {
            t["name"]: set(t["inputSchema"].get("properties", {}))
            for t in tools
            if t.get("name") in ALLOWED_TOOLS
        }
        if not {"list_ledgers", "list_transactions"} <= self.schemas.keys():
            raise Problem("当前实例没有开放查询账本和交易的只读接口。")

    def call(self, name, **values):
        if name not in ALLOWED_TOOLS or name not in self.schemas:
            raise Problem("当前版本不支持所需的只读接口。")
        if not values.keys() <= self.schemas[name]:
            raise Problem("Cloud 参数版本不匹配。")
        return unwrap(self.rpc("tools/call", {"name": name, "arguments": values}))

    def ledgers(self):
        result = self.call("list_ledgers")
        return result if isinstance(result, list) else [result]

    def categories(self, ledger_id):
        if "ledger_id" not in self.schemas.get("list_categories", set()):
            return {}
        items = self.call("list_categories", ledger_id=ledger_id)
        items = items if isinstance(items, list) else [items]
        cats = {item["id"]: item for item in items}
        return {
            k: (
                cats.get(v.get("parent_id"), {}).get("name")
                or v.get("parent_name")
                or v.get("name")
            )
            for k, v in cats.items()
        }

    def transactions(self, ledger_id, start, end, *, summary_only=False):
        schema = self.schemas["list_transactions"]
        args = dict(
            ledger_id=ledger_id,
            date_from=start.isoformat(),
            date_to=end.isoformat(),
            limit=1 if summary_only else 200,
        )
        if "include_excluded" in schema:
            args["include_excluded"] = False
        expected, revision, ids = None, None, set()
        while True:
            page = self.call("list_transactions", **args)
            if page.get("ledger_id", ledger_id) != ledger_id:
                raise Problem("响应账本与选择不符。")
            if expected is None:
                expected, revision = page["total"], page.get("revision")
                if not isinstance(expected, int) or expected < 0:
                    raise Problem("交易总数无效。")
            if page["total"] != expected or page.get("revision") != revision:
                raise Problem("分页间账本已变化，请重新生成。")
            if summary_only:
                yield {"count": expected, "revision": revision}
                return
            for item in page["items"]:
                key = item.get("sync_id")
                if (
                    not key
                    or key in ids
                    or item.get("ledger_id", ledger_id) != ledger_id
                ):
                    raise Problem("存在重复或不属于该账本的记录，已停止。")
                ids.add(key)
                if len(ids) > expected:
                    raise Problem("交易数超过预期。")
                yield item
            cursor = page.get("next_cursor")
            if not cursor:
                if page.get("has_more") or len(ids) != expected:
                    raise Problem("分页不完整，不能将部分数据当成整年。")
                self.revision = revision
                return
            if (
                not page["items"]
                or cursor == args.get("cursor")
                or "cursor" not in schema
            ):
                raise Problem("Cloud 游标没有前进。")
            args["cursor"] = cursor

    def choose(self, name=""):
        ledgers = self.ledgers()
        if not ledgers:
            raise Problem("当前令牌没有可见账本。")
        matches = [x for x in ledgers if x.get("name") == name] if name else ledgers[:1]
        if len(matches) != 1 or not matches[0].get("id"):
            raise Problem("没有找到名称唯一的指定账本。")
        if sum(l["id"] == matches[0]["id"] for l in ledgers) != 1:
            raise Problem("有多个账本的标识相同，需核实后再生成。")
        return matches[0], len(ledgers)


def from_cloud(reader, ledger_name, year, zone_name, now):
    reader.initialize()
    ledger, n = reader.choose(ledger_name)
    print(f"Cloud 连接成功，{n} 个可见账本，已选取一个。", flush=True)
    zone = ZoneInfo(zone_name)
    prev, _, start, cutoff, _ = bounds(
        year, int(ledger.get("month_start_day") or 1), zone, now
    )
    key = ledger["id"]
    check = next(reader.transactions(key, start, cutoff, summary_only=True))
    if not check["count"]:
        raise Problem("首选或指定账本在本年度没有记录。请指定其他账本。")
    categories = reader.categories(key)
    result, stats = rollup(
        reader.transactions(key, prev, cutoff),
        ledger,
        categories,
        year,
        zone_name,
        now,
        "cloud",
    )
    if check["revision"] is not None and reader.revision != check["revision"]:
        raise Problem("读取期间账本发生更改，请稍后再试。")
    if result["entries"] > check["count"]:
        raise Problem("服务端笔数与日期范围不一致。")
    return result, stats
