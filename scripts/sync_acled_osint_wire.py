#!/usr/bin/env python3
"""
Berkeley-Protocol ACLED-Adapted OSINT Wire Sync (scripts/sync_acled_osint_wire.py).

Polls open RSS/Atom feeds from:
  1. Core Horn of Africa & Red Sea feeds (Ethiopia, Sudan, Somalia, Yemen, BBC)
  2. Expanded 21-country Middle East, Gulf, Levant, Caucasus, South Asia & Sudan
     tracker registry (data/v1/sources/middle-east-sudan-trackers.json)

Enforces:
  - Berkeley Protocol evidentiary separation (Grade A/B control_map_eligible vs
    Grade C/D claims_only / propaganda_watch; counts_in_totals=False until corroborated)
  - Automatic maritime chokepoint tagging across 21 Afro-Eurasian chokepoints
  - Firewall screening via qa_firewall_audit.matches() on every ingested item
  - Concurrent bounded polling (<=15s typical, well within 2m CI budget)
  - Clean cache preservation on offline/timeout

Usage:
  python3 scripts/sync_acled_osint_wire.py                 # live poll & update
  python3 scripts/sync_acled_osint_wire.py --validate-only # registry integrity check
"""
import argparse
import datetime
import json
import os
import pathlib
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor, as_completed

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from qa_firewall_audit import matches as fw_matches  # noqa: E402

DIR_PATH = ROOT / "data/v1/sources/acled-adapted-directory.json"
TRACKERS_PATH = ROOT / "data/v1/sources/middle-east-sudan-trackers.json"
OUT_PATH = ROOT / "data/v1/live/acled-osint-wire.json"
HEALTH_PATH = ROOT / "data/v1/live/me-sudan-tracker-health.json"

UA = "RedSeaIntelligence-OSINT/2.1 (+https://redseaintelligence.org)"

CORE_FEEDS = [
    ("eth-addis-standard", ["ETH"], "Addis Standard", 3, "B", False, "https://addisstandard.com/feed/"),
    ("sdn-dabanga", ["SDN"], "Radio Dabanga", 3, "B", False, "https://www.dabangasudan.org/en/feed"),
    ("sdn-tribune", ["SDN"], "Sudan Tribune", 3, "B", False, "https://sudantribune.com/feed/"),
    ("som-hiiraan", ["SOM"], "Hiiraan Online", 3, "B", False, "https://www.hiiraan.com/rss/news.xml"),
    ("som-garowe", ["SOM"], "Garowe Online", 3, "B", False, "https://www.garoweonline.com/en/rss"),
    ("yem-almasdar", ["YEM"], "Al-Masdar Online", 3, "B", False, "https://al-masdaronline.net/rss"),
    ("intl-bbc-africa", ["REG"], "BBC Africa", 5, "B", False, "https://feeds.bbci.co.uk/news/world/africa/rss.xml"),
    ("intl-bbc-mideast", ["REG"], "BBC Middle East", 5, "B", False, "https://feeds.bbci.co.uk/news/world/middle_east/rss.xml"),
]

DEFAULT_CHOKEPOINTS = [
    "Bab al-Mandab", "Hodeidah", "Mocha", "Aden", "Port Sudan",
    "Massawa", "Assab", "Djibouti", "Doraleh", "Berbera", "Bosaso",
    "Suez", "Jeddah", "Yanbu", "Hormuz", "Gulf of Oman",
    "Bosporus", "Kerch Strait", "Odesa", "Gibraltar", "Malacca",
]

TARGET_21 = [
    "IRN", "ISR", "PSE", "LBN", "SYR", "IRQ", "JOR",
    "SAU", "ARE", "QAT", "KWT", "BHR", "OMN", "YEM",
    "TUR", "AZE", "ARM", "PAK", "AFG", "IND", "SDN",
]


def load_chokepoints():
    try:
        doc = json.loads(DIR_PATH.read_text(encoding="utf-8"))
        cps = doc.get("methodology", {}).get("maritime_chokepoint_filters")
        if isinstance(cps, list) and cps:
            return cps
    except Exception:
        pass
    return DEFAULT_CHOKEPOINTS


def validate_registries():
    """Validate acled-adapted-directory.json and middle-east-sudan-trackers.json integrity."""
    directory = json.loads(DIR_PATH.read_text(encoding="utf-8"))
    trackers = json.loads(TRACKERS_PATH.read_text(encoding="utf-8"))

    dir_ids = {}
    for th_key, th_val in directory.get("theaters", {}).items():
        for src in th_val.get("sources", []):
            sid = src["id"]
            if sid in dir_ids:
                raise ValueError(f"Duplicate source_id in directory: {sid}")
            dir_ids[sid] = (th_key, src)

    if len(dir_ids) < 200:
        raise ValueError(f"Expected >=200 sources in expanded directory, found {len(dir_ids)}")

    countries = trackers.get("countries", {})
    missing = [iso for iso in TARGET_21 if iso not in countries]
    if missing:
        raise ValueError(f"Missing target countries in trackers registry: {missing}")

    total_mappings = 0
    rss_count = 0
    for iso, cdata in countries.items():
        entries = cdata.get("trackers", [])
        if not entries:
            raise ValueError(f"Country {iso} has no trackers")
        for t in entries:
            total_mappings += 1
            sid = t["source_id"]
            if sid not in dir_ids:
                raise ValueError(f"{iso}: source_id '{sid}' missing from acled-adapted-directory.json")
            grade = t["verification_grade"]
            expected_eligible = grade in ("A", "B")
            if bool(t["control_map_eligible"]) != expected_eligible:
                raise ValueError(f"{iso}/{sid}: control_map_eligible mismatch for Grade {grade}")
            if bool(t["claims_only"]) == expected_eligible:
                raise ValueError(f"{iso}/{sid}: claims_only mismatch for Grade {grade}")
            if t.get("feed_endpoint"):
                rss_count += 1

    print(
        f"Registry OK | directory={len(dir_ids)} sources ({len(directory['theaters'])} theaters) | "
        f"trackers={len(countries)} countries, {total_mappings} mappings, {rss_count} RSS/API endpoints"
    )


def build_feed_list():
    """Merge CORE_FEEDS with all RSS/Atom feeds from middle-east-sudan-trackers.json."""
    by_url = {}

    def register(fid, isos, name, tier, grade, prop_watch, url):
        if not url or not url.startswith(("http://", "https://")):
            return
        if url in by_url:
            existing = by_url[url]
            for iso in isos:
                if iso not in existing["country_isos"]:
                    existing["country_isos"].append(iso)
            return
        by_url[url] = {
            "source_id": fid,
            "country_isos": list(isos),
            "name": name,
            "tier": tier,
            "grade": grade,
            "propaganda_watch": bool(prop_watch),
            "url": url,
        }

    for fid, isos, name, tier, grade, prop_watch, url in CORE_FEEDS:
        register(fid, isos, name, tier, grade, prop_watch, url)

    if TRACKERS_PATH.is_file():
        doc = json.loads(TRACKERS_PATH.read_text(encoding="utf-8"))
        for iso, cdata in doc.get("countries", {}).items():
            for t in cdata.get("trackers", []):
                ep = t.get("feed_endpoint")
                if ep and t.get("feed_type") in ("rss", "atom"):
                    register(
                        t["source_id"],
                        [iso],
                        t["name"],
                        int(t.get("tier", 3)),
                        str(t.get("verification_grade", "B")),
                        bool(t.get("propaganda_watch", False)),
                        ep,
                    )

    return list(by_url.values())


def tag_chokepoints(text, chokepoints):
    return [cp for cp in chokepoints if re.search(re.escape(cp), text, re.I)]


def fetch_feed(url, timeout=5):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, */*"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read(512 * 1024)


def _strip_ns(tag):
    return tag.split("}", 1)[-1] if "}" in tag else tag


def parse_feed(raw, meta, chokepoints, max_items=6):
    items = []
    root = ET.fromstring(raw)

    # Support both RSS 2.0 (<item>) and Atom (<entry>)
    nodes = []
    for elem in root.iter():
        local = _strip_ns(elem.tag)
        if local in ("item", "entry"):
            nodes.append((local, elem))
            if len(nodes) >= max_items:
                break

    grade = meta["grade"]
    control_eligible = grade in ("A", "B")

    for kind, node in nodes:
        title = ""
        link = ""
        pub = ""
        for child in node:
            cname = _strip_ns(child.tag)
            if cname == "title" and not title:
                title = (child.text or "").strip()
            elif cname == "link" and not link:
                link = (child.attrib.get("href") or child.text or "").strip()
            elif cname in ("pubDate", "published", "updated", "date") and not pub:
                pub = (child.text or "").strip()

        title = re.sub(r"<[^>]+>", " ", title)
        title = re.sub(r"\s+", " ", title).strip()
        if not title:
            continue

        # Screen every scraped item against QA firewall before admission
        if fw_matches(title) or (link and fw_matches(link)):
            continue

        items.append({
            "source_id": meta["source_id"],
            "source": meta["name"],
            "country_iso": meta["country_isos"][0],
            "country_isos": meta["country_isos"],
            "tier": meta["tier"],
            "grade": grade,
            "control_map_eligible": control_eligible,
            "claims_only": not control_eligible,
            "propaganda_watch": meta["propaganda_watch"],
            "corroboration_status": "single_source_unverified" if not control_eligible else "attributed_osint",
            "counts_in_totals": False,
            "chokepoints": tag_chokepoints(title, chokepoints),
            "headline": title[:220],
            "url": link,
            "published": pub,
        })
    return items


def poll_one(meta, chokepoints):
    try:
        raw = fetch_feed(meta["url"], timeout=5)
        parsed = parse_feed(raw, meta, chokepoints)
        return (meta, True, parsed, "")
    except Exception as exc:
        return (meta, False, [], type(exc).__name__)


def main():
    parser = argparse.ArgumentParser(description="ACLED-adapted & 21-country ME/Sudan OSINT wire sync")
    parser.add_argument("--validate-only", action="store_true", help="Validate source registries and exit")
    args = parser.parse_args()

    validate_registries()
    if args.validate_only:
        return

    if os.getenv("RSI_OFFLINE"):
        print("RSI_OFFLINE set -> preserved existing OSINT wire cache cleanly.")
        return

    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    chokepoints = load_chokepoints()
    feeds = build_feed_list()

    collected = []
    ok_feeds = 0
    per_country = {
        iso: {"feeds_total": 0, "feeds_ok": 0, "items": 0, "control_map_eligible_items": 0, "claims_only_items": 0}
        for iso in TARGET_21
    }

    for meta in feeds:
        for iso in meta["country_isos"]:
            if iso in per_country:
                per_country[iso]["feeds_total"] += 1

    with ThreadPoolExecutor(max_workers=12) as pool:
        futures = [pool.submit(poll_one, meta, chokepoints) for meta in feeds]
        for fut in as_completed(futures):
            meta, ok, items, _err = fut.result()
            if ok:
                ok_feeds += 1
                collected.extend(items)
                for iso in meta["country_isos"]:
                    if iso in per_country:
                        per_country[iso]["feeds_ok"] += 1
                        per_country[iso]["items"] += len(items)
                        for it in items:
                            if it["control_map_eligible"]:
                                per_country[iso]["control_map_eligible_items"] += 1
                            else:
                                per_country[iso]["claims_only_items"] += 1

    if not collected and OUT_PATH.is_file():
        print("ACLED OSINT wire offline/timeout -> preserved existing cache cleanly.")
        return

    eligible_count = sum(1 for it in collected if it["control_map_eligible"])
    claims_count = len(collected) - eligible_count
    country_counts = {}
    for it in collected:
        for iso in it["country_isos"]:
            country_counts[iso] = country_counts.get(iso, 0) + 1

    payload = {
        "schema_version": "2.0.0",
        "generated_at": now,
        "as_of_utc": now,
        "mode": "live" if collected else "baseline",
        "feeds_ok": ok_feeds,
        "feeds_total": len(feeds),
        "item_count": len(collected),
        "control_map_eligible_items": eligible_count,
        "claims_only_items": claims_count,
        "countries_covered": TARGET_21,
        "country_counts": dict(sorted(country_counts.items())),
        "quarantine_policy": "All automated RSS/Atom leads default to counts_in_totals=false until corroborated; Grade C/D combatant & state wires remain claims_only=true.",
        "items": collected,
    }

    health_payload = {
        "schema_version": "1.0.0",
        "generated_at": now,
        "as_of_utc": now,
        "mode": "live" if collected else "baseline",
        "total_countries": len(TARGET_21),
        "feeds_ok": ok_feeds,
        "feeds_total": len(feeds),
        "item_count": len(collected),
        "control_map_eligible_items": eligible_count,
        "claims_only_items": claims_count,
        "per_country": per_country,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    HEALTH_PATH.write_text(json.dumps(health_payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(collected)} items ({ok_feeds}/{len(feeds)} feeds) -> {OUT_PATH} & {HEALTH_PATH}")


if __name__ == "__main__":
    main()
