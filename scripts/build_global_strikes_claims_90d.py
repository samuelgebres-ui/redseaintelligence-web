#!/usr/bin/env python3
"""
Build normalized multi-theater strike ledger (`data/v1/live/global-strikes-90d.json`)
and quarantined single-source claims & propaganda watch ledger (`data/v1/live/global-claims-90d.json`)
from ALL real strike & event records already on disk.

Inputs checked (whichever exist):
  - data/v1/frontlines-et/strikes.json
  - data/v1/frontlines-et/events.json
  - data/v1/frontlines-et/unverified-reports.json
  - data/v1/live/live-signals.geojson
  - data/v1/live/rapid-wire.json
  - data/v1/geo/osint-leads.geojson

Anchor date: 2027-01-01 (records dated > 2027-01-01 are excluded).
Time buckets relative to anchor date:
  - 24h : delta_days <= 1  (2026-12-31 .. 2027-01-01)
  - 7d  : delta_days <= 7  (2026-12-25 .. 2027-01-01)
  - 30d : delta_days <= 30 (2026-12-02 .. 2027-01-01)
  - 90d : delta_days <= 90 (2026-10-03 .. 2027-01-01)
  - all : all valid dates <= 2027-01-01
"""
from __future__ import annotations

import datetime as dt
import hashlib
import json
import re
from collections import Counter
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
ANCHOR_DATE = dt.date(2027, 1, 1)
AS_OF_UTC = "2027-01-01T11:16:18Z"

OUT_STRIKES = ROOT / "data/v1/live/global-strikes-90d.json"
OUT_CLAIMS = ROOT / "data/v1/live/global-claims-90d.json"

INPUT_PATHS = {
    "frontlines_strikes": ROOT / "data/v1/frontlines-et/strikes.json",
    "frontlines_events": ROOT / "data/v1/frontlines-et/events.json",
    "frontlines_unverified": ROOT / "data/v1/frontlines-et/unverified-reports.json",
    "live_signals": ROOT / "data/v1/live/live-signals.geojson",
    "rapid_wire": ROOT / "data/v1/live/rapid-wire.json",
    "osint_leads": ROOT / "data/v1/geo/osint-leads.geojson",
}

ETH_REGION_MAP = {
    "ET01": "Tigray, Ethiopia",
    "ET02": "Afar, Ethiopia",
    "ET03": "Amhara, Ethiopia",
    "ET04": "Oromia, Ethiopia",
    "ET05": "Somali Region, Ethiopia",
    "ET06": "Benishangul-Gumuz, Ethiopia",
    "ET07": "SNNPR, Ethiopia",
    "ET08": "Gambela, Ethiopia",
    "ET12": "Gambela, Ethiopia",
    "ET13": "Harari, Ethiopia",
    "ET14": "Addis Ababa, Ethiopia",
    "ET15": "Dire Dawa, Ethiopia",
    "ET16": "Sidama, Ethiopia",
}

ISO_TO_THEATER = {
    "YEM": "YEM",
    "SDN": "SDN",
    "ETH": "ETH",
    "SOM": "SOM",
    "ERI": "ERI_HORN", "DJI": "ERI_HORN", "KEN": "ERI_HORN", "SSD": "ERI_HORN", "UGA": "ERI_HORN",
    "RWA": "ERI_HORN", "BDI": "ERI_HORN", "COD": "ERI_HORN", "TZA": "ERI_HORN",
    "MLI": "SAHEL_WAFRICA", "BFA": "SAHEL_WAFRICA", "NER": "SAHEL_WAFRICA", "NGA": "SAHEL_WAFRICA",
    "TCD": "SAHEL_WAFRICA", "CMR": "SAHEL_WAFRICA", "BEN": "SAHEL_WAFRICA", "CAF": "SAHEL_WAFRICA",
    "SEN": "SAHEL_WAFRICA", "GHA": "SAHEL_WAFRICA", "CIV": "SAHEL_WAFRICA", "MRT": "SAHEL_WAFRICA",
    "LBY": "MAGHREB_LBY", "EGY": "MAGHREB_LBY", "TUN": "MAGHREB_LBY", "DZA": "MAGHREB_LBY", "MAR": "MAGHREB_LBY",
    "ISR": "LEVANT_GULF", "PSE": "LEVANT_GULF", "LBN": "LEVANT_GULF", "SYR": "LEVANT_GULF",
    "IRQ": "LEVANT_GULF", "IRN": "LEVANT_GULF", "JOR": "LEVANT_GULF", "SAU": "LEVANT_GULF",
    "ARE": "LEVANT_GULF", "QAT": "LEVANT_GULF", "BHR": "LEVANT_GULF", "KWT": "LEVANT_GULF", "OMN": "LEVANT_GULF",
    "UKR": "BLACKSEA_EUR", "RUS": "BLACKSEA_EUR", "TUR": "BLACKSEA_EUR", "GEO": "BLACKSEA_EUR",
    "ARM": "BLACKSEA_EUR", "AZE": "BLACKSEA_EUR", "BLR": "BLACKSEA_EUR", "MDA": "BLACKSEA_EUR", "ROU": "BLACKSEA_EUR",
    "AFG": "ASIA_MACRO", "PAK": "ASIA_MACRO", "IND": "ASIA_MACRO", "MMR": "ASIA_MACRO",
    "CHN": "ASIA_MACRO", "TWN": "ASIA_MACRO", "PHL": "ASIA_MACRO", "KOR": "ASIA_MACRO", "PRK": "ASIA_MACRO",
}

TEXT_COUNTRY_HINTS = [
    (re.compile(r"\b(yemen|hodeidah|sanaa|aden|marib|bab al-mandab|houthi|ansar allah)\b", re.I), ("YEM", "Yemen")),
    (re.compile(r"\b(sudan|khartoum|darfur|kordofan|port sudan|el fasher|gallabat|saf|rsf)\b", re.I), ("SDN", "Sudan")),
    (re.compile(r"\b(ethiopia|tigray|amhara|oromia|fano|endf|tdf|ola|metema|metemma|gendawuha|kokit|shire|badme)\b", re.I), ("ETH", "Ethiopia")),
    (re.compile(r"\b(somalia|mogadishu|puntland|somaliland|berbera|bosaso|shabaab|baidoa)\b", re.I), ("SOM", "Somalia")),
    (re.compile(r"\b(eritrea|asmara|assab|massawa)\b", re.I), ("ERI", "Eritrea")),
    (re.compile(r"\b(djibouti|doraleh)\b", re.I), ("DJI", "Djibouti")),
    (re.compile(r"\b(south sudan|juba)\b", re.I), ("SSD", "South Sudan")),
    (re.compile(r"\b(saudi|riyadh|jeddah)\b", re.I), ("SAU", "Saudi Arabia")),
    (re.compile(r"\b(iran|tehran|hormuz|irgc)\b", re.I), ("IRN", "Iran")),
    (re.compile(r"\b(israel|gaza|west bank|tel aviv|idf)\b", re.I), ("ISR", "Israel / Levant")),
    (re.compile(r"\b(lebanon|beirut|hezbollah)\b", re.I), ("LBN", "Lebanon")),
    (re.compile(r"\b(syria|damascus|aleppo|idlib)\b", re.I), ("SYR", "Syria")),
    (re.compile(r"\b(iraq|baghdad|erbil)\b", re.I), ("IRQ", "Iraq")),
    (re.compile(r"\b(ukraine|kyiv|odesa|crimea|black sea|russia)\b", re.I), ("UKR", "Ukraine / Black Sea")),
    (re.compile(r"\b(afghanistan|kabul|taliban)\b", re.I), ("AFG", "Afghanistan")),
    (re.compile(r"\b(pakistan|balochistan|karachi|islamabad)\b", re.I), ("PAK", "Pakistan")),
    (re.compile(r"\b(myanmar|burma|rakhine|sagaing)\b", re.I), ("MMR", "Myanmar")),
    (re.compile(r"\b(mali|burkina|niger|sahel|nigeria|borno)\b", re.I), ("MLI", "Sahel / West Africa")),
    (re.compile(r"\b(libya|tripoli|benghazi|sinai|suez|egypt)\b", re.I), ("LBY", "Libya / Maghreb")),
]

STRIKE_TEXT_RX = re.compile(
    r"\b(strike|strikes|airstrike|airstrikes|air strike|drone|uav|ucav|shelling|artillery|arillery|"
    r"missile|missiles|bombing|bombardment|mortar|rocket|rockets|barrage|barrages|"
    r"naval attack|ship attack|vessel attack|maritime attack|usv)\b",
    re.I,
)

STRIKE_EVENT_TYPES = {"drone_strike", "airstrike", "shelling", "artillery", "missile_strike", "maritime_strike"}


def parse_date(raw: Any) -> dt.date | None:
    if not raw:
        return None
    s = str(raw).strip()
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})", s)
    if not m:
        return None
    try:
        return dt.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    except ValueError:
        return None


def bucket_flags(d: dt.date) -> dict[str, bool]:
    delta = (ANCHOR_DATE - d).days
    return {
        "24h": 0 <= delta <= 1,
        "7d": 0 <= delta <= 7,
        "30d": 0 <= delta <= 30,
        "90d": 0 <= delta <= 90,
        "all": delta >= 0,
    }


def compute_bucket_counts(records: list[dict[str, Any]]) -> dict[str, int]:
    counts = {"24h": 0, "7d": 0, "30d": 0, "90d": 0, "all": 0}
    for r in records:
        d = parse_date(r.get("date"))
        if d is None or d > ANCHOR_DATE:
            continue
        flags = bucket_flags(d)
        for k, ok in flags.items():
            if ok:
                counts[k] += 1
    return counts


def infer_country(text: str, default_iso: str = "REG", default_region: str = "Multi-Theater") -> tuple[str, str]:
    for rx, (iso, reg) in TEXT_COUNTRY_HINTS:
        if rx.search(text or ""):
            return iso, reg
    return default_iso, default_region


def infer_strike_type_and_weapons(text: str, raw_type: str = "") -> tuple[str, list[str]]:
    t = f"{raw_type} {text}".lower()
    weapons: list[str] = []
    if re.search(r"\b(drone|uav|ucav|loitering)\b", t):
        weapons.append("drone")
    if re.search(r"\b(missile|ballistic|cruise|asbm|rocket|bm-21|bm )\b", t):
        weapons.append("missile")
    if re.search(r"\b(airstrike|air strike|jet|fighter|aircraft|bombardment)\b", t):
        weapons.append("aircraft")
    if re.search(r"\b(artillery|arillery|shelling|mortar|howitzer|barrage)\b", t):
        weapons.append("artillery")
    if re.search(r"\b(naval|maritime|ship|vessel|usv|sea)\b", t):
        weapons.append("maritime")

    if raw_type in ("drone_strike", "airstrike", "shelling", "missile_strike", "maritime_strike"):
        stype = raw_type
    elif raw_type == "air_drone_strike":
        stype = "drone_strike" if "drone" in weapons else "airstrike"
    elif raw_type == "artillery_missile":
        stype = "missile_strike" if "missile" in weapons else "shelling"
    elif "maritime" in weapons:
        stype = "maritime_strike"
    elif "drone" in weapons:
        stype = "drone_strike"
    elif "missile" in weapons:
        stype = "missile_strike"
    elif "airstrike" in t or "aircraft" in weapons:
        stype = "airstrike"
    elif "artillery" in weapons:
        stype = "shelling"
    else:
        stype = raw_type or "strike"

    if not weapons:
        weapons = [stype.replace("_strike", "")]
    return stype, sorted(set(weapons))


def eth_region_from_code(code: str | None) -> str:
    if not code:
        return "Ethiopia"
    prefix = str(code)[:4].upper()
    return ETH_REGION_MAP.get(prefix, "Ethiopia")


def stable_id(prefix: str, *parts: Any) -> str:
    raw = "|".join(str(p or "") for p in parts)
    return f"{prefix}-{hashlib.sha1(raw.encode('utf-8')).hexdigest()[:12]}"


def load_json(path: Path) -> Any:
    if not path.is_file():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def main() -> None:
    strikes: list[dict[str, Any]] = []
    claims: list[dict[str, Any]] = []

    seen_frontlines_strike_ids: set[int] = set()
    seen_frontlines_claim_event_ids: set[int] = set()
    seen_gdelt_urls: set[str] = set()
    seen_gdelt_titles: set[tuple[str, str]] = set()
    inputs_used: list[str] = []

    # 1. data/v1/frontlines-et/strikes.json
    fl_strikes = load_json(INPUT_PATHS["frontlines_strikes"])
    if isinstance(fl_strikes, list):
        inputs_used.append("data/v1/frontlines-et/strikes.json")
        for r in fl_strikes:
            d = parse_date(r.get("date"))
            if d is None or d > ANCHOR_DATE:
                continue
            fid = r.get("id")
            if isinstance(fid, int):
                seen_frontlines_strike_ids.add(fid)
            grade = str(r.get("grade") or "C").upper()
            if grade not in ("A", "B", "C"):
                grade = "C"
            counts_in_totals = bool(r.get("counts_in_totals", grade in ("A", "B")))
            region = eth_region_from_code(r.get("woreda"))
            actors = [str(a) for a in (r.get("actors") or []) if a]
            weapons = [str(w) for w in (r.get("weapons") or []) if w]
            stype = str(r.get("type") or "strike")
            if not weapons:
                _, weapons = infer_strike_type_and_weapons(stype, stype)
            raw_places = r.get("places") or []
            places = [
                str(p.get("name") or p.get("place") or "").strip() if isinstance(p, dict) else str(p).strip()
                for p in raw_places
            ]
            places = [p for p in places if p]
            place_str = f" near {', '.join(places)}" if places else ""
            actor_str = f" involving {', '.join(actors)}" if actors else ""
            summary = f"{stype.replace('_', ' ').title()}{actor_str}{place_str} ({region})."
            rec = {
                "id": f"FL-STRIKE-{fid}" if fid is not None else stable_id("FL-STRIKE", d, stype, region),
                "date": d.isoformat(),
                "country_iso": "ETH",
                "theater": "ETH",
                "region": region,
                "type": stype,
                "weapons": weapons,
                "actors": actors,
                "grade": grade,
                "counts_in_totals": counts_in_totals,
                "fatalities_min": r.get("fatalities_min"),
                "summary": summary,
                "source": r.get("source") or "Frontlines.et",
                "source_url": (r.get("source_links") or [None])[0] or r.get("source_url") or "https://frontlines.et/data/events.json",
                "lat": r.get("lat"),
                "lon": r.get("lon"),
            }
            strikes.append(rec)

    # 2. data/v1/frontlines-et/unverified-reports.json
    fl_unv = load_json(INPUT_PATHS["frontlines_unverified"])
    if isinstance(fl_unv, list):
        inputs_used.append("data/v1/frontlines-et/unverified-reports.json")
        for r in fl_unv:
            d = parse_date(r.get("date"))
            if d is None or d > ANCHOR_DATE:
                continue
            eid = r.get("event_id")
            if isinstance(eid, int):
                seen_frontlines_claim_event_ids.add(eid)
            region = eth_region_from_code(r.get("region"))
            rtype = str(r.get("type") or r.get("kind") or "unverified_report")
            src_url = (r.get("source_links") or [None])[0] or r.get("source_url") or "https://frontlines.et/data/unverified-reports.json"
            summary = f"Unverified {rtype.replace('_', ' ')} report in {region} (single-source attributed OSINT)."
            claims.append({
                "id": f"FL-UNV-{r.get('id')}" if r.get("id") is not None else stable_id("FL-UNV", d, rtype, region),
                "date": d.isoformat(),
                "country_iso": "ETH",
                "theater": "ETH",
                "region": region,
                "type": rtype,
                "grade": "C",
                "counts_in_totals": False,
                "claim_only": True,
                "propaganda_watch": True,
                "corroboration_status": r.get("corroboration_status") or "single_source_unverified",
                "summary": summary,
                "source": r.get("source") or "Frontlines.et (Unverified Queue)",
                "source_url": src_url,
                "lat": r.get("lat"),
                "lon": r.get("lon"),
            })
            # Also capture strike-kind unverified reports in strikes ledger as Grade C if not already in strikes.json
            if (r.get("kind") == "strike" or rtype in STRIKE_EVENT_TYPES) and (eid not in seen_frontlines_strike_ids):
                stype, weapons = infer_strike_type_and_weapons(rtype, rtype)
                strikes.append({
                    "id": f"FL-UNV-STRIKE-{r.get('id')}",
                    "date": d.isoformat(),
                    "country_iso": "ETH",
                    "theater": "ETH",
                    "region": region,
                    "type": stype,
                    "weapons": weapons,
                    "actors": [],
                    "grade": "C",
                    "counts_in_totals": False,
                    "fatalities_min": None,
                    "summary": summary,
                    "source": "Frontlines.et (Unverified Queue)",
                    "source_url": src_url,
                    "lat": r.get("lat"),
                    "lon": r.get("lon"),
                })

    # 3. data/v1/frontlines-et/events.json
    fl_events = load_json(INPUT_PATHS["frontlines_events"])
    if isinstance(fl_events, list):
        inputs_used.append("data/v1/frontlines-et/events.json")
        for r in fl_events:
            d = parse_date(r.get("date"))
            if d is None or d > ANCHOR_DATE:
                continue
            eid = r.get("id")
            etype = str(r.get("type") or "event")
            grade = str(r.get("grade") or "C").upper()
            counts_in_totals = bool(r.get("counts_in_totals", grade in ("A", "B")))
            region = eth_region_from_code(r.get("woreda"))
            actors = [str(a) for a in (r.get("actors") or []) if a]
            src_url = (r.get("source_links") or [None])[0] or r.get("source_url") or "https://frontlines.et/data/events.json"

            # Any strike event not already in strikes.json
            if etype in STRIKE_EVENT_TYPES and eid not in seen_frontlines_strike_ids:
                if isinstance(eid, int):
                    seen_frontlines_strike_ids.add(eid)
                weapons = [str(w) for w in (r.get("weapons") or []) if w]
                if not weapons:
                    _, weapons = infer_strike_type_and_weapons(etype, etype)
                strikes.append({
                    "id": f"FL-EVT-STRIKE-{eid}",
                    "date": d.isoformat(),
                    "country_iso": "ETH",
                    "theater": "ETH",
                    "region": region,
                    "type": etype,
                    "weapons": weapons,
                    "actors": actors,
                    "grade": grade if grade in ("A", "B", "C") else "C",
                    "counts_in_totals": counts_in_totals,
                    "fatalities_min": r.get("fatalities_min"),
                    "summary": f"{etype.replace('_', ' ').title()} ({region}).",
                    "source": r.get("source") or "Frontlines.et",
                    "source_url": src_url,
                    "lat": r.get("lat"),
                    "lon": r.get("lon"),
                })

            # Quarantined Grade C / single-source / state-media statements & unverified events -> claims ledger
            if (not counts_in_totals or grade == "C") and eid not in seen_frontlines_claim_event_ids:
                if isinstance(eid, int):
                    seen_frontlines_claim_event_ids.add(eid)
                src_types = [str(x) for x in (r.get("source_type") or []) if x]
                actor_str = f" ({', '.join(actors)})" if actors else ""
                st_str = f" [{', '.join(src_types)}]" if src_types else ""
                claims.append({
                    "id": f"FL-CLAIM-{eid}",
                    "date": d.isoformat(),
                    "country_iso": "ETH",
                    "theater": "ETH",
                    "region": region,
                    "type": etype,
                    "grade": "C",
                    "counts_in_totals": False,
                    "claim_only": True,
                    "propaganda_watch": True,
                    "corroboration_status": r.get("corroboration_status") or "single_source_unverified",
                    "summary": f"Quarantined {etype.replace('_', ' ')}{actor_str}{st_str} in {region}.",
                    "source": r.get("source") or "Frontlines.et",
                    "source_url": src_url,
                    "lat": r.get("lat"),
                    "lon": r.get("lon"),
                })

    # 4. data/v1/live/live-signals.geojson
    ls_doc = load_json(INPUT_PATHS["live_signals"])
    if isinstance(ls_doc, dict) and isinstance(ls_doc.get("features"), list):
        inputs_used.append("data/v1/live/live-signals.geojson")
        for feat in ls_doc["features"]:
            p = feat.get("properties") or {}
            if p.get("signal_kind") != "gdelt_event":
                continue
            d = parse_date(p.get("date") or p.get("observed"))
            if d is None or d > ANCHOR_DATE:
                continue
            iso = str(p.get("country_iso") or "REG").upper()
            theater = ISO_TO_THEATER.get(iso, "REG")
            cat = str(p.get("category") or p.get("kinetic_type") or "signal")
            headline = str(p.get("headline") or p.get("name") or cat)
            loc = str(p.get("location_name") or iso)
            url = str(p.get("source_url") or "")
            if url:
                seen_gdelt_urls.add(url)
            seen_gdelt_titles.add((d.isoformat(), headline))
            coords = (feat.get("geometry") or {}).get("coordinates") or [None, None]
            lon, lat = (coords[0], coords[1]) if len(coords) >= 2 else (None, None)
            actors = [str(a) for a in (p.get("actor_tags") or []) if a]
            rec_id = str(p.get("record_id") or stable_id("GDELT", d, iso, headline))

            # Every GDELT event is automated single-source telemetry -> quarantined claim
            claims.append({
                "id": f"CLAIM-{rec_id}",
                "date": d.isoformat(),
                "country_iso": iso,
                "theater": theater,
                "region": loc,
                "type": cat,
                "grade": "C",
                "counts_in_totals": False,
                "claim_only": True,
                "propaganda_watch": True,
                "corroboration_status": "single_source_unverified",
                "summary": f"{headline} — {loc}.",
                "source": p.get("source") or "GDELT 2.0",
                "source_url": url,
                "lat": lat,
                "lon": lon,
            })

            # Strike-specific GDELT categories -> multi-theater strikes ledger (Grade C, counts_in_totals=False)
            if cat in ("air_drone_strike", "artillery_missile"):
                stype, weapons = infer_strike_type_and_weapons(f"{headline} {loc}", cat)
                strikes.append({
                    "id": f"STRIKE-{rec_id}",
                    "date": d.isoformat(),
                    "country_iso": iso,
                    "theater": theater,
                    "region": loc,
                    "type": stype,
                    "weapons": weapons,
                    "actors": actors,
                    "grade": "C",
                    "counts_in_totals": False,
                    "fatalities_min": None,
                    "summary": f"{headline} near {loc}. Automated single-source GDELT lead.",
                    "source": p.get("source") or "GDELT 2.0",
                    "source_url": url,
                    "lat": lat,
                    "lon": lon,
                })

    # 5. data/v1/live/rapid-wire.json
    rw_doc = load_json(INPUT_PATHS["rapid_wire"])
    if isinstance(rw_doc, dict) and isinstance(rw_doc.get("items"), list):
        inputs_used.append("data/v1/live/rapid-wire.json")
        for r in rw_doc["items"]:
            d = parse_date(r.get("published"))
            if d is None or d > ANCHOR_DATE:
                continue
            title = str(r.get("title") or "").strip()
            url = str(r.get("url") or "").strip()
            src = str(r.get("source") or "Rapid Wire").strip()
            if src == "GDELT 2.0" and ((url and url in seen_gdelt_urls) or (d.isoformat(), title) in seen_gdelt_titles):
                continue
            iso = str(r.get("country_iso") or "").upper()
            if not iso:
                iso, region = infer_country(f"{title} {src}")
            else:
                _, region = infer_country(f"{title} {src}", default_iso=iso, default_region=iso)
            theater = ISO_TO_THEATER.get(iso, "REG")
            rec_id = str(r.get("record_id") or stable_id("WIRE", d, src, title))

            claims.append({
                "id": f"CLAIM-{rec_id}",
                "date": d.isoformat(),
                "country_iso": iso,
                "theater": theater,
                "region": region,
                "type": str(r.get("dim") or "wire_dispatch"),
                "grade": "C",
                "counts_in_totals": False,
                "claim_only": True,
                "propaganda_watch": True,
                "corroboration_status": str(r.get("status") or "single_source_unverified"),
                "summary": f"{title} ({src}).",
                "source": src,
                "source_url": url,
                "lat": None,
                "lon": None,
            })

            if STRIKE_TEXT_RX.search(title):
                stype, weapons = infer_strike_type_and_weapons(title)
                strikes.append({
                    "id": f"STRIKE-{rec_id}",
                    "date": d.isoformat(),
                    "country_iso": iso,
                    "theater": theater,
                    "region": region,
                    "type": stype,
                    "weapons": weapons,
                    "actors": [],
                    "grade": "C",
                    "counts_in_totals": False,
                    "fatalities_min": None,
                    "summary": f"{title} ({src}). Single-source rapid-wire lead.",
                    "source": src,
                    "source_url": url,
                    "lat": None,
                    "lon": None,
                })

    # 6. data/v1/geo/osint-leads.geojson
    ol_doc = load_json(INPUT_PATHS["osint_leads"])
    if isinstance(ol_doc, dict) and isinstance(ol_doc.get("features"), list):
        inputs_used.append("data/v1/geo/osint-leads.geojson")
        source_map_url = str(ol_doc.get("source_map") or "")
        for idx, feat in enumerate(ol_doc["features"]):
            p = feat.get("properties") or {}
            name = str(p.get("name") or "").strip()
            desc = str(p.get("description") or "").strip()
            folder = str(p.get("folder") or "")
            # Only ingest dated event placemarks (skip static garrison/control labels)
            is_event_folder = any(k in folder.upper() for k in ("EVENTS", "FANO ACTIVITIES", "GEOLOCATION"))
            if not is_event_folder and not STRIKE_TEXT_RX.search(name):
                continue
            d = parse_date(p.get("as_of_utc"))
            if d is None or d > ANCHOR_DATE:
                continue
            text = f"{name} {desc}".strip()
            iso, region = infer_country(text, default_iso="ETH", default_region="Ethiopia / Sudan Border")
            theater = ISO_TO_THEATER.get(iso, "ETH")
            coords = (feat.get("geometry") or {}).get("coordinates") or [None, None]
            lon, lat = (coords[0], coords[1]) if len(coords) >= 2 else (None, None)
            src = str(p.get("source_credit") or "Attributed OSINT (@EthioMapping)")

            claims.append({
                "id": stable_id("OSINT-CLAIM", idx, d, name),
                "date": d.isoformat(),
                "country_iso": iso,
                "theater": theater,
                "region": region,
                "type": "attributed_osint_lead",
                "grade": "C",
                "counts_in_totals": False,
                "claim_only": True,
                "propaganda_watch": True,
                "corroboration_status": "single_source_unverified",
                "summary": name[:280],
                "source": src,
                "source_url": source_map_url,
                "lat": lat,
                "lon": lon,
            })

            if STRIKE_TEXT_RX.search(text):
                stype, weapons = infer_strike_type_and_weapons(text)
                actors = []
                for act in ("SAF", "RSF", "ENDF", "TDF", "Fano", "AFNM", "OLA"):
                    if re.search(rf"\b{act}\b", text, re.I):
                        actors.append(act)
                strikes.append({
                    "id": stable_id("OSINT-STRIKE", idx, d, name),
                    "date": d.isoformat(),
                    "country_iso": iso,
                    "theater": theater,
                    "region": region,
                    "type": stype,
                    "weapons": weapons,
                    "actors": actors,
                    "grade": "C",
                    "counts_in_totals": False,
                    "fatalities_min": None,
                    "summary": name[:280],
                    "source": src,
                    "source_url": source_map_url,
                    "lat": lat,
                    "lon": lon,
                })

    # Sort newest-first, deterministic tie-breaker by id
    strikes.sort(key=lambda x: (x["date"], x["id"]), reverse=True)
    claims.sort(key=lambda x: (x["date"], x["id"]), reverse=True)

    strike_buckets = compute_bucket_counts(strikes)
    claim_buckets = compute_bucket_counts(claims)

    strikes_payload = {
        "schema_version": "1.0.0",
        "title": "Red Sea Intelligence — Global Multi-Theater Strikes Ledger (Up to 2027-01-01)",
        "as_of_utc": AS_OF_UTC,
        "anchor_date": ANCHOR_DATE.isoformat(),
        "inputs": inputs_used,
        "buckets": strike_buckets,
        "grade_counts": dict(sorted(Counter(s["grade"] for s in strikes).items())),
        "verified_in_totals": sum(1 for s in strikes if s["counts_in_totals"]),
        "theater_counts": dict(sorted(Counter(s["theater"] for s in strikes).items())),
        "type_counts": dict(sorted(Counter(s["type"] for s in strikes).items())),
        "strikes": strikes,
    }

    claims_payload = {
        "schema_version": "1.0.0",
        "title": "Red Sea Intelligence — Global Quarantined Claims & Propaganda Watch (Up to 2027-01-01)",
        "as_of_utc": AS_OF_UTC,
        "anchor_date": ANCHOR_DATE.isoformat(),
        "quarantine_policy": "All records in this ledger are strictly quarantined (counts_in_totals: false, claim_only: true) and never alter territorial control polygons or verified casualty totals.",
        "inputs": inputs_used,
        "buckets": claim_buckets,
        "theater_counts": dict(sorted(Counter(c["theater"] for c in claims).items())),
        "source_counts": dict(sorted(Counter(c["source"] for c in claims).items())),
        "items": claims,
    }

    OUT_STRIKES.parent.mkdir(parents=True, exist_ok=True)
    OUT_STRIKES.write_text(json.dumps(strikes_payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    OUT_CLAIMS.write_text(json.dumps(claims_payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"Wrote {len(strikes)} strikes -> {OUT_STRIKES}")
    print(f"  Strike buckets: {strike_buckets}")
    print(f"  Strike theaters: {strikes_payload['theater_counts']}")
    print(f"Wrote {len(claims)} claims -> {OUT_CLAIMS}")
    print(f"  Claim buckets: {claim_buckets}")
    print(f"  Claim theaters: {claims_payload['theater_counts']}")


if __name__ == "__main__":
    main()
