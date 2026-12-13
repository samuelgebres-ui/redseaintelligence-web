"""Track 5 intake. No browser sessions, social adapters or publication path."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from email.utils import parsedate_to_datetime
from hashlib import sha256
from html.parser import HTMLParser
from urllib.error import HTTPError
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree
import base64
import gzip
import hmac
import html
import json
import re
import secrets
import shutil
import subprocess
import time
import uuid

from common import (BUCKET, FEEDS, UTC, blocked, compact, config, parse_utc,
                    read_limited, request, require, stamp)

STATE = "poll/checkpoint.json"
MAX_EVIDENCE_BYTES = 2_000_000_000
MAX_BATCH = 10
MAX_DAILY = 60  # Keep 14 days plus one boundary day within the dispatcher's 1,000-row snapshot.
# Scope is the 42 original wires, four advisory sources and GDELT.
SOURCES = {k: v for k, v in FEEDS.items() if k not in ("TEL-002", "TEL-009")}
REGION = re.compile(
    r"\b(?:red sea|horn of africa|gulf of aden|bab.el.mand[ea]b|suez|"
    r"sudan\w*|ethiop\w*|somali\w*|yemen\w*|eritre\w*|djibouti\w*|"
    r"egypt\w*|kenya\w*|uganda\w*|saudi\w*|houthi\w*)\b"
    r"|البحر الأحمر|السودان|الصومال|اليمن|إثيوبيا|إريتريا|جيبوتي|السعودية|مصر|كينيا|أوغندا", re.I)
ADVISORY = re.compile(r"warning|advisory|incident|notice|bulletin|navarea|update|\.pdf", re.I)


def simhash(text):
    hashes = [int.from_bytes(sha256(word.encode()).digest()[:8], "big")
              for word in re.findall(r"\w+", text.casefold())]
    bits = sum(1 << bit for bit in range(64)
               if sum((h >> bit) & 1 for h in hashes) * 2 > len(hashes))
    return f"{bits:016x}"


def date(value):
    try:
        return parse_utc(value)
    except ValueError:
        dt = parsedate_to_datetime(value)
        require(dt and dt.tzinfo, "Ambiguous publication time")
        return dt.astimezone(UTC)


def feed_items(data):
    # UTF-8 only, no DTD, entities or externally supplied XML encodings.
    text = data.decode("utf-8-sig")
    require(not re.search(r"<!DOCTYPE|<!ENTITY|\x00", text, re.I), "Unsupported XML")
    root = ElementTree.fromstring(text)
    require(root.tag.split("}")[-1].lower() in ("rss", "feed", "rdf"), "Invalid feed")
    for row in root.iter():
        if row.tag.split("}")[-1] not in ("item", "entry"):
            continue
        fields = {}
        for child in row:
            key = child.tag.split("}")[-1].lower()
            if key == "link" and child.get("rel", "alternate") != "alternate":
                continue
            fields[key] = (child.get("href") or "".join(child.itertext())).strip()
        published = next((fields[k] for k in ("published", "pubdate", "date", "updated")
                          if fields.get(k)), "")
        yield (fields.get("title", ""), fields.get("link", ""), published,
               fields.get("summary", fields.get("description", "")))


class Notices(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.href = self.when = ""
        self.parts = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "time" and attrs.get("datetime"):
            self.when = attrs["datetime"]
        if tag == "a":
            self.href, self.parts = attrs.get("href", ""), []

    def handle_data(self, data):
        if self.href:
            self.parts.append(data)

    def handle_endtag(self, tag):
        if tag == "a" and self.href:
            title = " ".join(" ".join(self.parts).split())
            if ADVISORY.search(title + " " + self.href):
                self.links.append((title, self.href, self.when, ""))
            self.href = self.when = ""
        elif tag in ("article", "li", "tr"):
            self.when = ""


def pdf_notice(raw, title, url, published):
    require(raw.startswith(b"%PDF-"), "Invalid PDF")
    # Parse one page only without runner credentials in the child environment.
    binary = shutil.which("pdftotext")
    require(binary, "PDF text extractor unavailable")
    first = subprocess.run([binary, "-f", "1", "-l", "1", "-", "-"],
                           input=raw, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                           timeout=6, env={}, check=True).stdout.decode("utf-8", "replace")
    require(not blocked(first), "Blocked advisory")
    if not published:
        when = re.search(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?Z", first)
        published = when.group() if when else ""
    return title or first.strip().split("\n")[0], url, published, first


def parse(sid, url, data):
    if sid.startswith("RSS-"):
        yield url, data, "application/xml", list(feed_items(data))
    elif sid == "TEL-012":
        items = []
        for item in json.loads(data)["articles"]:
            dt = datetime.strptime(item["seendate"], "%Y%m%dT%H%M%SZ").replace(tzinfo=UTC)
            # This time belongs to the GDELT index item, not the underlying event.
            items.append((item["title"], item["url"], stamp(dt), ""))
        yield url, data, "application/json", items
    elif data.startswith(b"%PDF-"):
        yield url, data, "application/pdf", [pdf_notice(data, "", url, "")]
    else:
        page = Notices()
        page.feed(data.decode("utf-8", "replace"))
        rows, pdfs = [], []
        for title, target, when, summary in page.links:
            link = urljoin(url, target)
            if not link.isascii() or urlsplit(link).netloc != urlsplit(url).netloc:
                continue
            if (urlsplit(link).scheme != "https" or blocked(link)
                    or re.search(r"[\x00-\x20\\]", link)):
                continue
            if urlsplit(link).path.lower().endswith(".pdf"):
                pdfs.append((title, link, when))
            else:
                rows.append((title, link, when, summary))
        yield url, data, "text/html", rows
        for title, link, when in pdfs[:2]:
            with request(link) as resp:
                raw = read_limited(resp, 4_000_000)
            yield link, raw, "application/pdf", [pdf_notice(raw, title, link, when)]


def signal(sid, row, now):
    title, outbound, published, summary = row
    title = " ".join(html.unescape(re.sub("<[^>]+>", " ", title)).split())
    url = urlsplit(outbound)
    if (not title or url.scheme not in ("https", "http") or not url.hostname or
            url.username or url.password or re.search(r"[\x00-\x20\\]", outbound) or
            len(outbound) > 2048 or blocked(title + " " + outbound + " " + summary)):
        return
    if any(url.hostname == domain or url.hostname.endswith("." + domain)
           for domain in ("x.com", "twitter.com", "t.me", "telegram.me", "tiktok.com")):
        return
    if not REGION.search(title + " " + summary):
        return
    try:
        dt = date(published)
    except (TypeError, ValueError, OverflowError):
        return
    if not now - timedelta(days=14) <= dt <= now:
        return
    languages = SOURCES[sid]["languages"]
    language = languages[0] if len(languages) == 1 and len(languages[0]) == 2 else "und"
    return {"source_id": sid, "published_utc": stamp(dt), "original_language": language,
            "raw_title": title[:250], "outbound_url": outbound, "simhash_64": simhash(title),
            "paraphrased_summary": "Unverified source item awaiting independent desk review.",
            "content_sha256": sha256(compact([title, summary])).hexdigest()}


def warc(url, data, mime, now):
    digest = base64.b32encode(sha256(data).digest()).decode().rstrip("=")
    fields = ["WARC/1.1", "WARC-Type: resource", f"WARC-Target-URI: {url}",
              f"WARC-Date: {stamp(now)}", f"WARC-Record-ID: <urn:uuid:{uuid.uuid4()}>",
              f"WARC-Block-Digest: sha256:{digest}", "RSI-Collector-ID: RSI-COL-GHA",
              "RSI-Tool-Version: 1.3.1", f"Content-Type: {mime}", f"Content-Length: {len(data)}"]
    return gzip.compress(("\r\n".join(fields) + "\r\n\r\n").encode() + data + b"\r\n\r\n")


def fetch(args):
    sid, cursor = args
    url = SOURCES[sid]["url"]
    headers = {name: cursor[name] for name in ("If-None-Match", "If-Modified-Since") if name in cursor}
    try:
        with request(url, headers=headers) as response:
            data = read_limited(response, 4_000_000)
            hints = {key: response.headers[field] for key, field in
                     (("If-None-Match", "ETag"), ("If-Modified-Since", "Last-Modified"))
                     if response.headers.get(field)}
        if not data.startswith(b"%PDF-") and blocked(data.decode("utf-8", "ignore")):
            raise ValueError("Blocked item")
        return sid, 200, hints, list(parse(sid, url, data))
    except HTTPError as exc:
        return sid, exc.code, cursor, []
    except Exception:
        # Do not echo third-party content, secrets or malformed payloads to Actions logs.
        return sid, 0, cursor, []


def checkpoint(cursor, code, now, interval):
    fails = 0 if code in (200, 304) else min(cursor.get("failures", 0) + 1, 8)
    wait = max(interval, 60 if code == 429 else 0, 15 * (2 ** (fails - 1)) if fails else 0)
    cursor.update(failures=fails, next_at=stamp(now + timedelta(minutes=wait)), status=code)


def sign(body, secret):
    timestamp, nonce = str(int(time.time())), secrets.token_hex(16)
    signed = f"{timestamp}.{nonce}.".encode() + body
    return {"Content-Type": "application/json", "X-RSI-Timestamp": timestamp,
            "X-RSI-Nonce": nonce,
            "X-RSI-Signature": hmac.new(secret.encode(), signed, sha256).hexdigest()}


def poll(cloud, now):
    origin = config("EDGE_ORIGIN", r"https://rsi-edge-api\.[a-z0-9-]+\.workers\.dev")
    key = config("INGEST_SECRET", r"\S{32,}")
    with request(origin + "/api/v1/health") as resp:
        health = json.loads(read_limited(resp, 4096))
    require(health["environment"] == "staging" and health["worker"] == "rsi-edge-api"
            and health["version"] == "1.3.1", "Wrong ingest endpoint")
    state = cloud.get(STATE, optional=True)
    # Reserve quota before storing any evidence or sending a batch. A failed run
    # conservatively consumes its allowance even when delivery is uncertain.
    usage = cloud.get("poll/usage.json", optional=True)
    if usage.get("date") != stamp(now)[:10]:
        usage.update(date=stamp(now)[:10], count=0)
    capacity = min(MAX_BATCH, MAX_DAILY - usage["count"])
    if capacity <= 0:
        print("::warning::Staging quarantine intake budget reached for today")
        return
    cursors = state.setdefault("cursors", {})
    cutoff = stamp(now - timedelta(days=14))
    seen = {k: t for k, t in state.get("seen", {}).items() if t >= cutoff}
    due = [(sid, cursors.setdefault(sid, {})) for sid in SOURCES
           if cursors.get(sid, {}).get("next_at", "") <= stamp(now)]
    pending, failed = {}, []
    with ThreadPoolExecutor(max_workers=6) as pool:
        for sid, status, hints, captures in pool.map(fetch, due):
            cursor = cursors[sid]
            checkpoint(cursor, status, now, SOURCES[sid]["interval"])
            if status not in (200, 304):
                failed.append(sid)
                continue
            for url, data, mime, rows in captures:
                for row in rows[:100]:
                    item = signal(sid, row, now)
                    if item and item["content_sha256"] not in seen:
                        pending.setdefault(item["content_sha256"], (item, url, data, mime))
            if status == 200:
                for hint in ("If-None-Match", "If-Modified-Since"):
                    cursor.pop(hint, None)
                cursor.update(hints)
    batch, copies = [], {}
    for item, url, data, mime in sorted(pending.values(), key=lambda row: row[0]["published_utc"], reverse=True):
        if len(batch) >= capacity:
            # Force a fresh fetch on the next allowed interval to recover deferred items.
            c = cursors[item["source_id"]]
            c.pop("If-None-Match", None)
            c.pop("If-Modified-Since", None)
            continue
        name = "poll/evidence/" + item["source_id"] + "/" + now.strftime("%Y%m%dT%H%M%SZ-") + sha256(data).hexdigest() + ".warc.gz"
        if name not in copies:
            copies[name] = warc(url, data, mime, now)
        item["archived_url"] = f"r2://{BUCKET}/" + name
        batch.append(item)
    if batch:
        body = compact({"signals": batch})
        require(len(body) <= 65536, "Batch is too large")
        usage["bytes"] = usage.get("bytes", 0) + sum(map(len, copies.values()))
        require(usage["bytes"] <= MAX_EVIDENCE_BYTES, "Private archive budget exhausted")
        usage["count"] += len(batch)
        cloud.put("poll/usage.json", compact(usage))
        for name, payload in copies.items():
            cloud.put(name, payload, "application/gzip")
        with request(origin + "/internal/ingest/lane-a", method="POST",
                     body=body, headers=sign(body, key)) as resp:
            receipt = json.loads(read_limited(resp, 4096))
            require(resp.status == 202 and 0 <= receipt["accepted"] <= len(batch), "No ingest receipt")
        seen.update({item["content_sha256"]: stamp(now) for item in batch})
        print(f"Submitted {len(batch)} records to quarantine, accepted {receipt['accepted']}")
    state["seen"] = seen
    cloud.put(STATE, compact(state))
    print(f"Checked {len(due)} sources, {len(failed)} failed or deferred by upstream")
    if failed:
        print("::warning::Review source IDs " + ", ".join(failed))
    require(not due or len(failed) < len(due), "All due sources unavailable")
