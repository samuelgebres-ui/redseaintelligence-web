"""Offline tests with no external dependencies or network access."""
from datetime import datetime, timedelta, timezone
from hashlib import sha256
from pathlib import Path
from unittest.mock import patch
import gzip
import hmac
import io
import json
import os
import sqlite3
import sys
import unittest

BASE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BASE / "pipeline"))
import common
import poll
import prepare
import sync
import triage
import watchdog

NOW = datetime(2026, 12, 13, 6, 0, tzinfo=timezone.utc)
STAMP = common.stamp(NOW)
BLUEPRINT = BASE.parent / ".rsi-build" / "blueprint"
FEED = b"""<rss><channel><item><title>Red Sea review</title>
<link>https://news.example.org/article</link><pubDate>Sun, 13 Dec 2026 05:00:00 GMT</pubDate>
<description>Public source</description></item></channel></rss>"""
ENV = {"GITHUB_REF": "refs/heads/staging", "GITHUB_REPOSITORY": "example/staging",
       "RSI_STAGING_REPOSITORY": "example/staging", "RSI_STAGING_ACCOUNT_ID": "0" * 32,
       "GITHUB_EVENT_NAME": "workflow_dispatch", "RSI_STAGING_FREE_TIER_CONFIRMED": "true",
       "RSI_STAGING_EDGE_ORIGIN": "https://rsi-edge-api.fixture.workers.dev",
       "RSI_STAGING_INGEST_SECRET": "t" * 32, "RSI_STAGING_API_TOKEN": "token"}


class Memory:
    def __init__(self):
        self.store = {}
        self.db = sqlite3.connect(":memory:")
        self.db.row_factory = sqlite3.Row

    def get(self, key, optional=False):
        if key not in self.store and optional:
            return {}
        return json.loads(self.store[key])

    def put(self, key, value, mime="application/json"):
        self.store[key] = value

    def query(self, sql, *args):
        return [dict(row) for row in self.db.execute(sql, args)]


def sample(i):
    return {"signal_id": f"{i:032x}", "source_id": "RSS-001",
            "published_utc": STAMP, "simhash_64": f"{i:016x}",
            "triage_status": "quarantined", "origin_group": "one",
            "source_type": "independent_wire"}


class PipelineTests(unittest.TestCase):
    def test_allowlist(self):
        self.assertEqual(len(common.FEEDS), 49)
        self.assertEqual(len(poll.SOURCES), 47)
        self.assertEqual(sum(s.startswith("RSS-") for s in poll.SOURCES), 42)
        self.assertTrue(all(k.startswith(("RSS-", "TEL-")) for k in common.FEEDS))
        self.assertFalse(common.blocked("Public Red Sea Intelligence reports"))

    @unittest.skipUnless(BLUEPRINT.is_dir(), "Full local blueprint not present")
    def test_pinned_inputs(self):
        self.assertEqual(prepare.extract(BLUEPRINT), common.raw)

    @patch.dict(os.environ, ENV, clear=True)
    def test_guards(self):
        common.check_execution("watchdog")
        with self.assertRaises(ValueError):
            common.check_execution("poll")
        with patch.dict(os.environ, GITHUB_EVENT_NAME="schedule"):
            with self.assertRaises(ValueError):
                common.check_execution("watchdog")
        with patch.dict(os.environ, GITHUB_REF="refs/heads/main"):
            with self.assertRaises(ValueError):
                common.check_execution("watchdog")
        with patch.dict(os.environ, RSI_STAGING_EDGE_ORIGIN="https://example.org"):
            with self.assertRaises(ValueError):
                poll.poll(Memory(), NOW)
        with patch.object(common.Staging, "api", side_effect=[{"enabled": True}, {"domains": []}]):
            with self.assertRaises(ValueError):
                common.Staging("watchdog")
        with patch.dict(os.environ, RSI_STAGING_D1_ID="00000000-0000-0000-0000-000000000000"):
            with patch.object(common.Staging, "api", side_effect=[{"enabled": False}, {"domains": []},
                                                                {"name": "another-db"}]):
                with self.assertRaises(ValueError):
                    common.Staging("triage")

    def test_adapters(self):
        row = list(poll.feed_items(FEED))[0]
        item = poll.signal("RSS-001", row, NOW)
        self.assertEqual(item["published_utc"], "2026-12-13T05:00:00Z")
        self.assertEqual(len(item["simhash_64"]), 16)
        self.assertIsNone(poll.signal("RSS-001", (row[0], "https://x.com/other", *row[2:]), NOW))
        self.assertIsNone(poll.signal("RSS-001", row, NOW + timedelta(days=15)))
        atom = b'<feed xmlns="urn:a"><entry><title>A</title><link href="https://example.org/"/><published>2026-12-13T05:00:00Z</published></entry></feed>'
        self.assertEqual(next(poll.feed_items(atom))[1], "https://example.org/")
        with self.assertRaises(ValueError):
            list(poll.feed_items(b"<!DOCTYPE rss><rss/>"))
        notice = b'<li><time datetime="2026-12-13T05:00:00Z"></time><a href="/id">Red Sea notice</a></li>'
        self.assertEqual(next(poll.parse("TEL-005", "https://example.org/", notice))[3][0][1],
                         "https://example.org/id")
        gdelt = common.compact({"articles": [{"title": "Red Sea", "url": "https://example.org/",
                                              "seendate": "20261213T050000Z"}]})
        self.assertEqual(next(poll.parse("TEL-012", "", gdelt))[3][0][2], "2026-12-13T05:00:00Z")

    def test_breaker(self):
        state = {}
        poll.checkpoint(state, 429, NOW, 15)
        self.assertEqual(state["next_at"], "2026-12-13T07:00:00Z")
        poll.checkpoint(state, 304, NOW, 15)
        self.assertEqual(state["failures"], 0)

    @patch.dict(os.environ, ENV, clear=True)
    def test_poll_and_preservation(self):
        memory, calls = Memory(), []

        def stub(url, **kw):
            if url.endswith("/api/v1/health"):
                return io.BytesIO(common.compact({"environment": "staging", "worker": "rsi-edge-api",
                                                  "version": "1.3.1"}))
            if url.endswith("/internal/ingest/lane-a"):
                self.assertEqual(kw["method"], "POST")
                headers = kw["headers"]
                msg = (headers["X-RSI-Timestamp"] + "." + headers["X-RSI-Nonce"] + ".").encode() + kw["body"]
                self.assertEqual(hmac.new(b"t" * 32, msg, sha256).hexdigest(), headers["X-RSI-Signature"])
                items = json.loads(kw["body"])["signals"]
                self.assertEqual(len(items), 1)
                warc = memory.store[items[0]["archived_url"].split("/", 3)[3]]
                self.assertIn(FEED, gzip.decompress(warc))
                calls.append(items)
                reply = io.BytesIO(b'{"accepted":1}')
                reply.status = 202
                return reply
            obj = io.BytesIO(FEED)
            obj.headers = {"ETag": "one"}
            return obj

        with patch.object(poll, "request", side_effect=stub), patch.object(poll, "SOURCES", {
            k: common.FEEDS[k] for k in ("RSS-001", "RSS-002")
        }):
            poll.poll(memory, NOW)
            poll.poll(memory, NOW + timedelta(hours=2))
        self.assertEqual(len(calls), 1)

    def test_sanctions_privacy(self):
        rows = [{"id": "test", "schema": "Vessel", "properties": {"imoNumber": ["1234567"],
                                                                 "name": ["do not store"]}},
                {"id": "other", "schema": "Person", "properties": {}},
                {"id": "test2", "schema": "Airplane", "properties": {"icaoCode": ["A320"]}}]
        data, digest = sync.identifiers(io.BytesIO(b"\n".join(map(common.compact, rows))))
        self.assertEqual(data, {"test": {"imoNumber": ["1234567"]}})
        self.assertEqual(len(digest), 64)
        self.assertEqual(sync.changes({"old": {}}, data)["removed"], ["old"])
        with self.assertRaises(ValueError):
            sync.identifiers(io.BytesIO(b""))

    @patch.dict(os.environ, ENV, clear=True)
    def test_daily_cap(self):
        m = Memory()
        m.put("poll/usage.json", common.compact({"date": STAMP[:10], "count": poll.MAX_DAILY}))
        health = {"environment": "staging", "worker": "rsi-edge-api", "version": "1.3.1"}
        with patch.object(poll, "request", return_value=io.BytesIO(common.compact(health))) as http:
            poll.poll(m, NOW)
        self.assertEqual(http.call_count, 1)
        self.assertEqual(list(m.store), ["poll/usage.json"])

    def test_catalog_sync(self):
        m = Memory()
        page = {"type": "FeatureCollection", "features": [{"id": "demo", "collection": "sentinel-2-l2a",
                "properties": {"datetime": STAMP}}], "links": [{"rel": "next"}]}
        bulk = {"id": "example", "schema": "Airplane", "properties": {"registrationNumber": ["ABC"]}}
        data = [io.BytesIO(common.compact(obj)) for obj in (page, bulk, page)]
        with patch.object(sync, "request", side_effect=data) as http:
            sync.sync(m, NOW)
            sync.sync(m, NOW + timedelta(hours=6))
        self.assertEqual(http.call_count, 3)
        self.assertEqual(m.get(sync.INDEX)["public_display"], 0)
        self.assertTrue(m.get("catalog/sentinel-2.json")["truncated"])

    def test_spatial_and_time_constraints(self):
        x, y = sample(1), sample(2)
        self.assertEqual(len(triage.clusters([x, y], NOW)), 1)
        y["published_utc"] = common.stamp(NOW - timedelta(days=2))
        self.assertFalse(triage.clusters([x, y], NOW))
        x.update(detected_lat=10, detected_lon=20)
        y.update(published_utc=STAMP, detected_lat=20, detected_lon=20)
        self.assertFalse(triage.clusters([x, y], NOW))
        y.update(detected_lat=10, triage_status="clustered")
        self.assertFalse(triage.clusters([x, y], NOW))

    @unittest.skipUnless(BLUEPRINT.is_dir(), "Full local blueprint not present")
    def test_locked_schema_candidates(self):
        m = Memory()
        for path in sorted((BLUEPRINT / "db").glob("*.sql")):
            m.db.executescript(path.read_text())
        source = next(s for s in json.loads((BLUEPRINT / "config/source-registry-v1.3.json").read_text())["sources"]
                      if s["source_id"] == "RSS-001")
        cols = [r[1] for r in m.db.execute("PRAGMA table_info(sources_registry)") if r[1] in source]
        m.query("INSERT INTO sources_registry(" + ",".join(cols) + ") VALUES(" + ",".join("?" for _ in cols) + ")",
                *[source[k] for k in cols])
        group = [sample(1), sample(2)]
        for r in group:
            m.query("""INSERT INTO lane_a_signals(signal_id,source_id,source_type,publisher,origin_group,
                reporting_mode,published_utc,ingested_utc,paraphrased_summary,content_sha256,
                outbound_url,simhash_64,expires_utc) VALUES (?,?,?,'fixture','one','original_reporting',
                ?,?,'test',?,'https://example.org/',?,?)""", r["signal_id"], r["source_id"], r["source_type"],
                    STAMP, STAMP, "a" * 64, r["simhash_64"], common.stamp(NOW + timedelta(days=1)))
        triage.store(m, group, NOW)
        triage.store(m, group, NOW)
        self.assertEqual(m.query("SELECT COUNT(*) AS n FROM candidate_clusters"), [{"n": 1}])
        row = m.query("SELECT * FROM candidate_clusters")[0]
        self.assertEqual(row["distinct_origin_groups"], 1)
        self.assertEqual(row["review_state"], "pending_desk")
        self.assertEqual(row["telemetry_screen"], "not_run")
        self.assertEqual(m.query("SELECT COUNT(*) AS n FROM events"), [{"n": 0}])

    def test_watchdog(self):
        m = Memory()
        m.db.executescript("""CREATE TABLE worker_heartbeats(worker_name,last_run_utc,last_slot,status);
            CREATE TABLE ledger_seals(seal_id,sealed_utc,covered_table,first_row_id,last_row_id,
              root_sha256,prev_root_sha256,anchor_ref);""")
        m.query("INSERT INTO worker_heartbeats VALUES ('rsi-cron-dispatcher',?,?,'ok')", STAMP, STAMP)
        with self.assertRaises(ValueError):
            watchdog.watchdog(m, NOW)
        key = "ledger/2026-12-13.json"
        m.query("INSERT INTO ledger_seals VALUES (1,?,'events',1,1,?,NULL,?)", STAMP, "a" * 64,
                "r2://" + common.BUCKET + "/" + key)
        m.put(key, common.compact(m.query("SELECT * FROM ledger_seals")[0]))
        watchdog.watchdog(m, NOW)
        with self.assertRaises(ValueError):
            watchdog.watchdog(m, NOW + timedelta(minutes=11))
        m.query("UPDATE ledger_seals SET root_sha256=?", "b" * 64)
        with self.assertRaises(ValueError):
            watchdog.watchdog(m, NOW)


if __name__ == "__main__":
    unittest.main(verbosity=2, buffer=True)
