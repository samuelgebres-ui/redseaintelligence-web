"""Read catalog metadata into private indexes. No matches or public derivatives."""
from datetime import timedelta
from hashlib import sha256
import json
import re

from common import FEEDS, blocked, compact, parse_utc, read_limited, request, require, stamp

BULK = "https://data.opensanctions.org/datasets/latest/sanctions/entities.ftm.json"
INDEX = "catalog/sanctions.json"


def sentinel(now):
    # Bounded catalog page for the registry's regional AOI. Never follow provider links.
    params = {"collections": ["sentinel-2-l2a"], "bbox": [30, -5, 55, 32], "limit": 100,
              "datetime": stamp(now - timedelta(hours=6)) + "/" + stamp(now)}
    with request(FEEDS["TEL-002"]["url"], method="POST", body=compact(params),
                 headers={"Content-Type": "application/json"}, timeout=30) as response:
        page = json.loads(read_limited(response, 12_000_000))
    require(page["type"] == "FeatureCollection", "Invalid catalog")
    rows = []
    for feature in page["features"]:
        meta = feature["properties"]
        require(feature["collection"] == "sentinel-2-l2a", "Unexpected catalog collection")
        require(not blocked(feature["id"]), "Blocked catalog entry")
        rows.append({"id": feature["id"], "datetime": stamp(parse_utc(meta["datetime"])),
                     "cloud_cover": meta.get("eo:cloud_cover")})
    return {"as_of": stamp(now), "query": params, "items": rows,
            "truncated": any(link.get("rel") == "next" for link in page.get("links", []))}


def identifiers(stream):
    """Stream the bulk file without retaining names, locations or personal records."""
    result, hashfile, count = {}, sha256(), 0
    while True:
        line = stream.readline(4_000_001)
        if not line:
            break
        count += len(line)
        require(count <= 1_000_000_000 and len(line) <= 4_000_000, "Bulk size cap reached")
        hashfile.update(line)
        entry = json.loads(line)
        if entry.get("schema") not in ("Vessel", "Airplane"):
            continue
        props = entry["properties"]
        # An aircraft type designator is not an ICAO24 address.
        exact = {}
        for field, pattern in (("imoNumber", r"[0-9]{7}"), ("registrationNumber", r"[A-Z0-9-]{3,20}")):
            values = sorted({value for value in props.get(field, []) if re.fullmatch(pattern, value)})
            if values:
                exact[field] = values
        if exact and not blocked(entry["id"] + compact(exact).decode()):
            result[entry["id"]] = exact
    require(bool(result), "Empty sanctions index withheld")
    return result, hashfile.hexdigest()


def changes(old, new):
    return {"added": sorted(new.keys() - old.keys()), "removed": sorted(old.keys() - new.keys()),
            "changed": sorted(k for k in old.keys() & new.keys() if old[k] != new[k])}


def sync(cloud, now):
    cloud.put("catalog/sentinel-2.json", compact(sentinel(now)))
    old = cloud.get(INDEX, optional=True)
    if old.get("as_of", "")[:10] == stamp(now)[:10]:
        return
    with request(BULK, timeout=90) as response:
        rows, digest = identifiers(response)
    require(not old or len(rows) >= len(old["entries"]) * 0.8, "Review abrupt index shrinkage")
    snapshot = {"as_of": stamp(now), "source_id": "TEL-009", "source": BULK,
                "sha256": digest, "entries": rows, "delta": changes(old.get("entries", {}), rows),
                "reviewed": False, "public_display": 0}
    cloud.put(INDEX, compact(snapshot))
    print(f"Private identifier catalog contains {len(rows)} entries")
