"""Generate pending desk candidates only. Do all pair comparisons off D1."""
from collections import defaultdict, deque
from hashlib import sha256
from math import asin, cos, radians, sin, sqrt
import re

from common import compact, parse_utc, require, stamp


def nearby(a, b):
    if abs((a["_dt"] - b["_dt"]).total_seconds()) > 86400:
        return False
    ca, cb = (row.get("detected_country_iso") for row in (a, b))
    if ca and cb and ca != cb:
        return False
    points = [r.get(k) for r in (a, b) for k in ("detected_lat", "detected_lon")]
    if None in points:
        return True
    lat, lon, y, x = map(radians, points)
    h = sin((lat - y) / 2) ** 2 + cos(lat) * cos(y) * sin((lon - x) / 2) ** 2
    return 12742 * asin(sqrt(min(h, 1))) <= 25


def clusters(rows, now):
    bands = defaultdict(lambda: deque(maxlen=128))
    groups = []
    for row in sorted(rows, key=lambda r: r["published_utc"]):
        if row.get("triage_status") != "quarantined":
            continue
        require(re.fullmatch(r"[a-f0-9]{16}", row["simhash_64"]) and
                re.fullmatch(r"[a-f0-9]{32}", row["signal_id"]), "Bad Lane A identifier")
        row = dict(row, _dt=parse_utc(row["published_utc"]))
        if not 0 <= (now - row["_dt"]).total_seconds() < 14 * 86400:
            continue
        value = int(row["simhash_64"], 16)
        keys = [(n, (value >> (16 * n)) & 65535) for n in range(4)]
        candidates = sorted({i for key in keys for i in bands[key]}, reverse=True)
        for index in candidates:
            group = groups[index]
            if len(group) >= 10:
                continue
            # Shared-origin repetitions stay together, with one origin credit at most.
            if all(nearby(row, other) and
                   bin(value ^ int(other["simhash_64"], 16)).count("1") <= 6 for other in group):
                group.append(row)
                break
        else:
            index = len(groups)
            groups.append([row])
        for key in keys:
            bands[key].append(index)
    return [g for g in groups if len(g) >= 2]


def store(cloud, group, now):
    ids = sorted({row["signal_id"] for row in group})
    require(len(group) == len(ids), "Duplicate signal in snapshot")
    payload = compact({"signal_ids": ids}).decode()
    cid = sha256(payload.encode()).hexdigest()[:32]
    marks = ",".join("?" for _ in ids)
    # Recheck current rows and derive origin counts server-side to avoid stale snapshots.
    # No telemetry result is inferred from absent data, and no human review is overwritten.
    sql = f"""INSERT INTO candidate_clusters
      (cluster_id,created_utc,updated_utc,signal_count,distinct_source_types,
       distinct_origin_groups,telemetry_screen,candidate_json,review_state)
      SELECT ?,?,?,count(*),count(DISTINCT source_type),count(DISTINCT origin_group),
             'not_run',?,'pending_desk'
      FROM lane_a_signals WHERE signal_id IN ({marks})
        AND triage_status='quarantined' AND cluster_id IS NULL AND expires_utc>?
      HAVING count(*)={len(ids)}
      ON CONFLICT(cluster_id) DO NOTHING"""
    cloud.query(sql, cid, stamp(now), stamp(now), payload, *ids, stamp(now))
    # Idempotent second pass also repairs a transient interruption after the insert.
    cloud.query(f"""UPDATE lane_a_signals SET cluster_id=?,triage_status='clustered'
      WHERE signal_id IN ({marks}) AND cluster_id IS NULL AND triage_status='quarantined'
      AND EXISTS (SELECT 1 FROM candidate_clusters WHERE cluster_id=? AND candidate_json=?
        AND review_state='pending_desk' AND reviewer_independent_assessment_utc IS NULL)""",
                cid, *ids, cid, payload)


def triage(cloud, now):
    snap = cloud.get("lane-a/latest.json")
    age = (now - parse_utc(snap["as_of"])).total_seconds()
    require(0 <= age <= 5400, "Missing or stale private Lane A snapshot")
    groups = clusters(snap["signals"], now)
    # Bound writes on retries and during bursts. Never promote or set a verified count.
    for group in groups[:4]:
        store(cloud, group, now)
    print(f"Reviewed {len(snap['signals'])} private signal rows, found {len(groups)} candidate groups")
