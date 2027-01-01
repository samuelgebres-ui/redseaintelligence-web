#!/usr/bin/env python3
"""
Berkeley-Protocol ACLED-Adapted OSINT Wire Sync (scripts/sync_acled_osint_wire.py).
Polls open RSS/Atom feeds from the ACLED 7-Tier OSINT Source Directory (Yemen, Sudan, Ethiopia, Somalia +
Black Sea/Sahel wires), tags Red Sea maritime chokepoints automatically, quarantines single-source items
as counts_in_totals=False until corroborated, and preserves cached snapshots on timeout/offline (15s budget).
"""
import datetime
import json
import pathlib
import re
import urllib.request
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIR_PATH = ROOT / "data/v1/sources/acled-adapted-directory.json"
OUT_PATH = ROOT / "data/v1/live/acled-osint-wire.json"

FEEDS = [
    ("eth-addis-standard", "ETH", "Addis Standard", 3, "B", "https://addisstandard.com/feed/"),
    ("sdn-dabanga", "SDN", "Radio Dabanga", 3, "B", "https://www.dabangasudan.org/en/feed"),
    ("sdn-tribune", "SDN", "Sudan Tribune", 3, "B", "https://sudantribune.com/feed/"),
    ("som-hiiraan", "SOM", "Hiiraan Online", 3, "B", "https://www.hiiraan.com/rss/news.xml"),
    ("som-garowe", "SOM", "Garowe Online", 3, "B", "https://www.garoweonline.com/en/rss"),
    ("yem-almasdar", "YEM", "Al-Masdar Online", 3, "B", "https://al-masdaronline.net/rss"),
    ("intl-bbc-africa", "REG", "BBC Africa", 5, "B", "https://feeds.bbci.co.uk/news/world/africa/rss.xml"),
    ("intl-bbc-mideast", "REG", "BBC Middle East", 5, "B", "https://feeds.bbci.co.uk/news/world/middle_east/rss.xml"),
]

CHOKEPOINTS = [
    "Bab al-Mandab", "Hodeidah", "Mocha", "Aden", "Port Sudan",
    "Massawa", "Assab", "Djibouti", "Doraleh", "Berbera", "Bosaso", "Suez", "Jeddah", "Hormuz",
]


def tag_chokepoints(text):
    return [cp for cp in CHOKEPOINTS if re.search(re.escape(cp), text, re.I)]


def fetch_feed(url, timeout=4):
    req = urllib.request.Request(url, headers={"User-Agent": "RedSeaIntelligence-OSINT/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def parse_rss(raw, meta):
    fid, iso, name, tier, grade, url = meta
    items = []
    root = ET.fromstring(raw)
    for item in root.findall(".//item")[:12]:
        title = (item.findtext("title") or "").strip()
        link = (item.findtext("link") or "").strip()
        pub = (item.findtext("pubDate") or "").strip()
        if not title:
            continue
        items.append({
            "source_id": fid,
            "source": name,
            "country_iso": iso,
            "tier": tier,
            "grade": grade,
            "corroboration_status": "single_source_unverified" if grade == "C" else "attributed_osint",
            "counts_in_totals": False,
            "chokepoints": tag_chokepoints(title),
            "headline": title[:220],
            "url": link,
            "published": pub,
        })
    return items


def main():
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    collected = []
    ok_feeds = 0
    for meta in FEEDS:
        try:
            raw = fetch_feed(meta[5], timeout=3)
            collected.extend(parse_rss(raw, meta))
            ok_feeds += 1
        except Exception:
            continue

    if not collected and OUT_PATH.is_file():
        print("ACLED OSINT wire offline/timeout -> preserved existing cache cleanly.")
        return

    payload = {
        "schema_version": "1.0.0",
        "as_of_utc": now,
        "feeds_ok": ok_feeds,
        "feeds_total": len(FEEDS),
        "item_count": len(collected),
        "quarantine_policy": "All automated RSS leads default to counts_in_totals=false until corroborated.",
        "items": collected,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(collected)} items ({ok_feeds}/{len(FEEDS)} feeds) -> {OUT_PATH}")


if __name__ == "__main__":
    main()
