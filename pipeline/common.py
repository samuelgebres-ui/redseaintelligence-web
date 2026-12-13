"""Network and policy boundaries shared by the four staging jobs."""
from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import unquote
from urllib.request import build_opener, HTTPRedirectHandler, Request
import html
import json
import os
import re
import unicodedata

BUCKET = "rsi-staging-private"
ALLOWLIST = "46c28b886fd5ed3719730a9fcb244e908115accfa5070c37610ceddf7df7c021"
UTC = timezone.utc


def require(ok, message):
    if not ok:
        raise ValueError(message)


def compact(value):
    return json.dumps(value, separators=(",", ":"), ensure_ascii=False, allow_nan=False).encode()


def stamp(dt):
    return dt.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


def parse_utc(value):
    dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    require(dt.tzinfo, "Missing timezone")
    return dt.astimezone(UTC)


def config(name, pattern=r"\S+"):
    value = os.environ.get("RSI_STAGING_" + name, "")
    require(re.fullmatch(pattern, value), "Missing or invalid staging setting " + name)
    return value


def check_execution(job):
    require(os.getenv("GITHUB_REF") == "refs/heads/staging" and
            os.getenv("GITHUB_REPOSITORY") == config("REPOSITORY", r"[\w.-]+/[\w.-]+"),
            "Wrong repository or branch")
    require(os.getenv("GITHUB_EVENT_NAME") in ("schedule", "workflow_dispatch"),
            "Unsupported workflow event")
    if os.getenv("GITHUB_EVENT_NAME") == "schedule":
        config("SCHEDULES", "enabled")
    config("FREE_TIER_CONFIRMED", "true")
    if job in ("poll", "sync"):
        config("POLLING_APPROVED", "true")
    if job == "sync":
        config("BULK_RIGHTS_APPROVED", "true")


raw = Path(__file__).with_name("allowlist.json").read_bytes()
require(sha256(raw).hexdigest() == ALLOWLIST, "Track 5 allowlist changed")
FEEDS = json.loads(raw)["feeds"]
RULES = {}
for prefix, length, digest in json.loads(raw)["rules"]:
    RULES.setdefault(prefix, []).append((length, digest))
PREFIXES = re.compile("(?=(?:" + "|".join(RULES) + "))")


def blocked(value):
    value = unquote(html.unescape(value))
    value = re.sub(r"\\(?:u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2}))",
                   lambda m: chr(int(m[1] or m[2], 16)), value)
    norm = re.sub("[^a-z0-9]", "", unicodedata.normalize("NFKD", value).casefold())
    for match in PREFIXES.finditer(norm):
        pos = match.start()
        for n, digest in RULES[norm[pos:pos + 3]]:
            if sha256(norm[pos:pos + n].encode()).hexdigest() == digest:
                return True
    return False


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def request(url, *, method="GET", body=None, headers=None, timeout=12):
    require(url.startswith("https://"), "HTTPS required")
    req = Request(url, data=body, method=method,
                  headers={"User-Agent": "RedSeaIntelligence/1.3.1", **(headers or {})})
    return build_opener(NoRedirect()).open(req, timeout=timeout)


def read_limited(response, limit):
    data = response.read(limit + 1)
    require(len(data) <= limit, "Response exceeds size cap")
    return data


class Staging:
    """Use the REST API only against the dedicated private bucket and named staging DB."""

    def __init__(self, job):
        check_execution(job)
        account = config("ACCOUNT_ID", r"[a-f0-9]{32}")
        self.base = f"https://api.cloudflare.com/client/v4/accounts/{account}"
        self.headers = {"Authorization": "Bearer " + config("API_TOKEN")}
        self.bucket = "/r2/buckets/" + BUCKET
        managed = self.api(self.bucket + "/domains/managed")
        custom = self.api(self.bucket + "/domains/custom")
        require(managed["enabled"] is False and custom["domains"] == [],
                "Private staging bucket has public access")
        self.job = job
        if job in ("triage", "watchdog"):
            db = config("D1_ID", r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")
            self.d1 = "/d1/database/" + db
            require(self.api(self.d1)["name"] == "rsi-staging-db", "Wrong D1 target")

    def api(self, path, *, method="GET", body=None, mime="application/json"):
        with request(self.base + path, method=method, body=body,
                     headers={**self.headers, "Content-Type": mime}, timeout=30) as resp:
            envelope = json.loads(read_limited(resp, 2_000_000))
        require(envelope["success"] is True, "Cloudflare operation failed")
        return envelope["result"]

    def object_path(self, key):
        require(re.fullmatch(r"[A-Za-z0-9_./-]+", key) and ".." not in key, "Invalid key")
        return self.bucket + "/objects/" + key

    def get(self, key, *, optional=False):
        try:
            with request(self.base + self.object_path(key), headers=self.headers, timeout=30) as resp:
                return json.loads(read_limited(resp, 32_000_000))
        except HTTPError as exc:
            if optional and exc.code == 404:
                return {}
            raise

    def put(self, key, data, mime="application/json"):
        prefix = {"poll": "poll/", "sync": "catalog/"}.get(self.job)
        require(prefix and key.startswith(prefix), "Job cannot write that key")
        require(len(data) <= 32_000_000, "Private object too large")
        self.api(self.object_path(key), method="PUT", body=data, mime=mime)

    def query(self, sql, *params):
        require(self.job == "triage" or (self.job == "watchdog" and sql.startswith("SELECT")),
                "Job cannot modify D1")
        results = self.api(self.d1 + "/query", method="POST",
                           body=compact({"sql": sql, "params": list(params)}))
        require(len(results) == 1 and results[0]["success"] is True, "D1 query failed")
        return results[0]["results"]
