"""Read-only freshness and daily anchor checks. Missing evidence is a failure."""
import re
from common import BUCKET, parse_utc, require, stamp


def watchdog(cloud, now):
    runs = cloud.query("SELECT last_run_utc,last_slot,status FROM worker_heartbeats "
                       "WHERE worker_name='rsi-cron-dispatcher'")
    require(len(runs) == 1 and runs[0]["status"] == "ok", "Heartbeat missing or degraded")
    for field in ("last_run_utc", "last_slot"):
        age = (now - parse_utc(runs[0][field])).total_seconds()
        require(0 <= age <= 600, "Dispatcher stale or clock mismatch")
    rows = cloud.query("SELECT sealed_utc,covered_table,first_row_id,last_row_id,root_sha256,prev_root_sha256,anchor_ref "
                       "FROM ledger_seals WHERE covered_table='events' ORDER BY seal_id DESC LIMIT 2")
    require(rows, "Daily seal has no evidence")
    row = rows[0]
    key = "ledger/" + stamp(now)[:10] + ".json"
    require(row["anchor_ref"] == f"r2://{BUCKET}/" + key and
            parse_utc(row["sealed_utc"]).date() == now.date() and parse_utc(row["sealed_utc"]) <= now,
            "Latest seal is not today's staging anchor")
    require(re.fullmatch("[0-9a-f]{64}", row["root_sha256"]) and
            row["prev_root_sha256"] == (rows[1]["root_sha256"] if len(rows) > 1 else None),
            "Broken ledger seal chain")
    anchor = cloud.get(key)
    require(all(anchor[k] == row[k] for k in ("sealed_utc", "covered_table", "first_row_id", "last_row_id",
                                  "root_sha256", "prev_root_sha256")),
            "Private anchor and D1 differ")
    print("Staging heartbeat and daily anchor agree")
