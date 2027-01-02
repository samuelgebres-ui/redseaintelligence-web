#!/usr/bin/env python3
"""
Recurring data check & idempotent sync guard for the 21-country Middle East, Gulf,
Levant, Caucasus, South Asia & Sudan geo theater expansion.

Runs automatically in GitHub Actions (both live-telemetry-20m.yml and
daily-intel-and-watchdog.yml):
  1. Re-runs scripts/expand_middle_east_theater.py idempotently so none of the
     expanded actors, corridors, ORBAT bases, or ports/airports are ever dropped
     by upstream rebuilds.
  2. Validates JSON/GeoJSON schemas, coordinate bounds, zero duplicates,
     cross-file referential integrity, minimum verified floors, and 21/21 ISO
     country coverage.
  3. Writes a machine-readable live heartbeat to data/v1/geo/me-theater-health.json
     so the website and watchdog have a verified UTC timestamp for the theater.
"""
from collections import Counter
from datetime import datetime, timezone
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
GEO = ROOT / "data/v1/geo"

ACTORS_PATH = GEO / "actors-45-expanded.json"
CORRIDORS_PATH = GEO / "corridors-45-expanded.geojson"
BASES_PATH = GEO / "orbat-bases.geojson"
PORTS_PATH = GEO / "afro-eurasia-ports-airports.geojson"
HEALTH_PATH = GEO / "me-theater-health.json"

ME_ISOS = {
    "IRN", "ISR", "PSE", "LBN", "SYR", "IRQ", "JOR", "SAU", "ARE", "QAT",
    "KWT", "BHR", "OMN", "YEM", "TUR", "AZE", "ARM", "PAK", "AFG", "IND", "SDN",
}

MIN_FLOORS = {
    "actors": 428,
    "corridors": 541,
    "orbat_bases": 205,
    "ports_airports": 409,
}


def norm_name(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", (s or "").lower())


def require(cond: bool, msg: str) -> None:
    if not cond:
        raise ValueError(msg)


def main() -> None:
    check_only = "--check-only" in sys.argv

    # 1. Self-heal / ensure idempotent expansion unless --check-only
    repaired = {}
    if not check_only:
        sys.path.insert(0, str(ROOT / "scripts"))
        import expand_middle_east_theater as exp

        a_b, a_a, a_add = exp.expand_actors()
        c_b, c_a, c_add = exp.expand_corridors()
        b_b, b_a, b_add = exp.expand_bases()
        p_b, p_a, p_add = exp.expand_ports_airports()
        repaired = {
            "actors_restored": a_add,
            "corridors_restored": c_add,
            "bases_restored": b_add,
            "ports_airports_restored": p_add,
        }

    # 2. Load & validate all 4 geo datasets
    adoc = json.loads(ACTORS_PATH.read_text(encoding="utf-8"))
    cdoc = json.loads(CORRIDORS_PATH.read_text(encoding="utf-8"))
    bdoc = json.loads(BASES_PATH.read_text(encoding="utf-8"))
    pdoc = json.loads(PORTS_PATH.read_text(encoding="utf-8"))

    actors = adoc["actors"]
    corridors = cdoc["features"]
    bases = bdoc["features"]
    ports = pdoc["features"]

    require(len(actors) >= MIN_FLOORS["actors"], f"actors below floor: {len(actors)} < {MIN_FLOORS['actors']}")
    require(len(corridors) >= MIN_FLOORS["corridors"], f"corridors below floor: {len(corridors)} < {MIN_FLOORS['corridors']}")
    require(len(bases) >= MIN_FLOORS["orbat_bases"], f"orbat-bases below floor: {len(bases)} < {MIN_FLOORS['orbat_bases']}")
    require(len(ports) >= MIN_FLOORS["ports_airports"], f"ports-airports below floor: {len(ports)} < {MIN_FLOORS['ports_airports']}")

    # Top-level counts / metadata parity
    require(adoc.get("counts", {}).get("total_actors") == len(actors), "actors counts.total_actors mismatch")
    require(cdoc.get("metadata", {}).get("total_corridors") == len(corridors), "corridors metadata.total_corridors mismatch")

    # ME additions uniqueness & referential integrity
    corridor_ids = {f["properties"].get("corridor_id") for f in corridors}
    me_actors = [a for a in actors if str(a.get("actor_id", "")).startswith("ACT-ME-")]
    require(len({a["actor_id"] for a in me_actors}) == len(me_actors), "duplicate ACT-ME actor_id")
    require(len({a["slug"] for a in me_actors}) == len(me_actors), "duplicate ACT-ME slug")
    for a in me_actors:
        for cid in a.get("corridor_ids", []):
            require(cid in corridor_ids, f"dangling corridor_id {cid} referenced by {a['actor_id']}")

    me_corridors = [f for f in corridors if str(f["properties"].get("corridor_id", "")).startswith("COR-ME-")]
    require(len({f["properties"]["corridor_id"] for f in me_corridors}) == len(me_corridors), "duplicate COR-ME corridor_id")
    for f in corridors:
        geom = f["geometry"]
        if geom["type"] == "LineString":
            require(len(geom["coordinates"]) >= 2, f"invalid LineString in {f['properties'].get('corridor_id')}")
            for lon, lat in geom["coordinates"]:
                require(-180.0 <= lon <= 180.0 and -90.0 <= lat <= 90.0, f"out-of-range corridor coord {lon},{lat}")

    for label, feats in (("orbat-bases", bases), ("ports-airports", ports)):
        seen_names = set()
        for f in feats:
            require(f["geometry"]["type"] == "Point", f"{label}: non-Point geometry")
            lon, lat = f["geometry"]["coordinates"]
            require(-180.0 <= lon <= 180.0 and -90.0 <= lat <= 90.0, f"{label}: bad coord {lon},{lat}")
            nn = norm_name(f["properties"].get("name", ""))
            require(nn, f"{label}: empty name")
            seen_names.add(nn)

    # 21-country theater coverage check
    country_counts = {iso: {"actors": 0, "corridors": 0, "bases": 0, "ports_airports": 0} for iso in sorted(ME_ISOS)}
    for a in actors:
        isos = set(a.get("operating_countries_iso") or [])
        if a.get("hq_country_iso"):
            isos.add(a["hq_country_iso"])
        for iso in isos & ME_ISOS:
            country_counts[iso]["actors"] += 1
    for f in corridors:
        for iso in set(f["properties"].get("countries_iso") or []) & ME_ISOS:
            country_counts[iso]["corridors"] += 1
    for f in bases:
        iso = f["properties"].get("country_iso")
        if iso in ME_ISOS:
            country_counts[iso]["bases"] += 1
    for f in ports:
        iso = f["properties"].get("country_iso")
        if iso in ME_ISOS:
            country_counts[iso]["ports_airports"] += 1

    missing_countries = [
        iso for iso, c in country_counts.items()
        if c["actors"] == 0 or c["corridors"] == 0
    ]
    require(not missing_countries, f"ME theater countries missing coverage: {missing_countries}")

    # 3. Write live heartbeat manifest
    now_utc = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    health = {
        "generated_at": now_utc,
        "status": "ok",
        "theater": "middle_east_gulf_levant_caucasus_south_asia_sudan_21",
        "countries_covered": len(ME_ISOS),
        "totals": {
            "actors": len(actors),
            "corridors": len(corridors),
            "orbat_bases": len(bases),
            "ports_airports": len(ports),
        },
        "me_theater_counts": {
            "actors_touching_me": sum(1 for a in actors if (a.get("hq_country_iso") in ME_ISOS or any(c in ME_ISOS for c in (a.get("operating_countries_iso") or [])))),
            "corridors_touching_me": sum(1 for f in corridors if any(c in ME_ISOS for c in (f["properties"].get("countries_iso") or []))),
            "bases_in_me": sum(1 for f in bases if f["properties"].get("country_iso") in ME_ISOS),
            "ports_airports_in_me": sum(1 for f in ports if f["properties"].get("country_iso") in ME_ISOS),
            "me_expansion_actors": len(me_actors),
            "me_expansion_corridors": len(me_corridors),
        },
        "actors_by_domain": dict(sorted(Counter(a.get("domain", "unknown") for a in actors).items())),
        "corridors_by_dim": dict(sorted(Counter(f["properties"].get("dim", "unknown") for f in corridors).items())),
        "repaired": repaired,
        "country_matrix": country_counts,
    }
    if not check_only:
        HEALTH_PATH.write_text(json.dumps(health, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")

    print(
        f"ME Theater Geo Check OK ({now_utc}) | "
        f"actors={len(actors)} corridors={len(corridors)} bases={len(bases)} ports_airports={len(ports)} | "
        f"21/21 countries verified"
    )


if __name__ == "__main__":
    main()
