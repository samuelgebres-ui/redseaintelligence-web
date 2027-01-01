#!/usr/bin/env python3
"""
Build normalized geolocated kinetic events GeoJSON (`data/v1/live/kinetic-events-90d.geojson`)
from ALL geolocated dated kinetic events already on disk across:
  - data/v1/frontlines-et/strikes.json
  - data/v1/frontlines-et/events.json
  - data/v1/frontlines-et/unverified-reports.json
  - data/v1/live/live-signals.geojson
  - data/v1/geo/osint-leads.geojson
  - ../Red Sea Intelligence Website/data/v1/events/ucdp-43-events.geojson (if present)

Enforces strict Berkeley Protocol separation:
  - Grade A / B -> verified (`counts_in_totals: true`)
  - Grade C / D -> unverified / single-source OSINT (`counts_in_totals: false`)

Prioritizes ALL dated kinetic events in the last 90 days up to `2027-01-01` plus
representative verified baseline events (`bucket: "all"`) across the 45-country macro,
while keeping output lean (< 2.5 MB).
"""
from __future__ import annotations

import datetime as dt
import hashlib
import json
import re
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
ANCHOR_DATE = dt.date(2027, 1, 1)
AS_OF_UTC = "2027-01-01T11:20:11Z"
MAX_BYTES = 2_500_000

OUT_PATH = ROOT / "data/v1/live/kinetic-events-90d.geojson"

INPUT_PATHS = {
    "frontlines_strikes": ROOT / "data/v1/frontlines-et/strikes.json",
    "frontlines_events": ROOT / "data/v1/frontlines-et/events.json",
    "frontlines_unverified": ROOT / "data/v1/frontlines-et/unverified-reports.json",
    "frontlines_sources": ROOT / "data/v1/frontlines-et/sources.json",
    "live_signals": ROOT / "data/v1/live/live-signals.geojson",
    "osint_leads": ROOT / "data/v1/geo/osint-leads.geojson",
    "ucdp_43": ROOT.parent / "Red Sea Intelligence Website/data/v1/events/ucdp-43-events.geojson",
}

VALID_EVENT_TYPES = {
    "airstrike_uav",
    "ground_clash",
    "artillery_missile",
    "maritime_kinetic",
    "territorial_shift",
}
VALID_GRADES = {"A", "B", "C", "D"}
VALID_BUCKETS = {"24h", "7d", "30d", "90d", "all"}

FRONTLINES_KINETIC_TYPES = {
    "drone_strike",
    "airstrike",
    "shelling",
    "battle",
    "attack_on_civilians",
    "control_change",
}

ETH_REGION_MAP = {
    "ET01": "Tigray",
    "ET02": "Afar",
    "ET03": "Amhara",
    "ET04": "Oromia",
    "ET05": "Somali Region",
    "ET06": "Benishangul-Gumuz",
    "ET07": "SNNPR",
    "ET08": "Gambela",
    "ET12": "Gambela",
    "ET13": "Harari",
    "ET14": "Addis Ababa",
    "ET15": "Dire Dawa",
    "ET16": "Sidama",
}

TEXT_COUNTRY_HINTS = [
    (re.compile(r"\b(yemen|hodeidah|hudaydah|sanaa|aden|marib|bab al-mandab|houthi|ansar allah)\b", re.I), "YEM"),
    (re.compile(r"\b(sudan|khartoum|darfur|kordofan|port sudan|el fasher|gallabat|kassala|showak|wad zayed|saf|rsf)\b", re.I), "SDN"),
    (re.compile(r"\b(ethiopia|tigray|amhara|oromia|fano|endf|tdf|afnm|ola|metema|metemma|gendawuha|kokit|shire|badme|adigrat|humera|ibnat|wollega)\b", re.I), "ETH"),
    (re.compile(r"\b(somalia|mogadishu|puntland|somaliland|berbera|bosaso|shabaab|baidoa)\b", re.I), "SOM"),
    (re.compile(r"\b(eritrea|asmara|assab|massawa)\b", re.I), "ERI"),
    (re.compile(r"\b(djibouti|doraleh)\b", re.I), "DJI"),
    (re.compile(r"\b(south sudan|juba)\b", re.I), "SSD"),
    (re.compile(r"\b(saudi|riyadh|jeddah|jizan)\b", re.I), "SAU"),
    (re.compile(r"\b(iran|tehran|hormuz|irgc)\b", re.I), "IRN"),
    (re.compile(r"\b(israel|gaza|west bank|tel aviv|idf)\b", re.I), "ISR"),
    (re.compile(r"\b(lebanon|beirut|hezbollah)\b", re.I), "LBN"),
    (re.compile(r"\b(syria|damascus|aleppo|idlib)\b", re.I), "SYR"),
    (re.compile(r"\b(iraq|baghdad|erbil)\b", re.I), "IRQ"),
]

MARITIME_RX = re.compile(
    r"\b(maritime attack|naval attack|ship attack|vessel attack|tanker|merchant ship|cargo ship|"
    r"bulk carrier|usv|unmanned surface|anti-ship|asbm|red sea shipping|bab al-mandab|gulf of aden|"
    r"strait of hormuz|piracy|hijack(?:ed|ing)?\s+(?:ship|vessel|tanker))\b",
    re.I,
)
AIR_UAV_RX = re.compile(
    r"\b(drone|uav|ucav|airstrike|airstrikes|air strike|air-strike|jet strike|jet strikes|"
    r"fighter jet|aircraft strike|air raid|aerial bombardment|loitering munition|strikes?\s+continue|saf strikes)\b",
    re.I,
)
ARTILLERY_MISSILE_RX = re.compile(
    r"\b(artillery|arillery|shelling|shelled|mortar|mortars|rocket|rockets|missile|missiles|"
    r"ballistic|cruise missile|barrage|barrages|howitzer|bm-21|grad|heavy weapons? fire)\b",
    re.I,
)
TERRITORIAL_RX = re.compile(
    r"\b(captures?|captured|recaptures?|recaptured|seizes?|seized|takes?\s+control|control\s+of|"
    r"falls?\s+to|liberates?|liberated|advances?\s+into|retreats?\s+from|withdraws?\s+from|"
    r"pushes?\s+out|ousts?|ousted|overruns?|overrun|territorial)\b",
    re.I,
)
GROUND_CLASH_RX = re.compile(
    r"\b(clash|clashes|clashed|battle|battles|fighting|fought|ambush|ambushed|attack|attacks|attacked|"
    r"assault|offensive|engagement|skirmish|raid|firefight|combat|gunbattle|gunfight|killed|casualties|"
    r"massacre|shooting|execution|strike|strikes|bombing|explosion|ied|landmine)\b",
    re.I,
)

OSINT_EVENT_FOLDERS = {
    "EVENTS SINCE THE ALLIANCE",
    "EVENTS UP TO THE ALLIANCE",
    "EVENTS UPTO MARCH",
    "GEOLOCATION",
}

ACTOR_TOKENS = [
    ("ENDF", re.compile(r"\bENDF\b", re.I)),
    ("Fano", re.compile(r"\bFano\b", re.I)),
    ("AFNM", re.compile(r"\bAFNM(?:-[A-Z+]+)?\b", re.I)),
    ("TDF", re.compile(r"\b(TDF|TPLF-TDF)\b", re.I)),
    ("TPF", re.compile(r"\bTPF\b", re.I)),
    ("OLA", re.compile(r"\b(OLA|OLF-OLA)\b", re.I)),
    ("SAF", re.compile(r"\bSAF\b", re.I)),
    ("RSF", re.compile(r"\bRSF\b", re.I)),
    ("Al-Shabaab", re.compile(r"\b(al-?shabaab|shabaab)\b", re.I)),
    ("Houthis", re.compile(r"\b(houthi|ansar\s*allah)\b", re.I)),
]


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


def assign_bucket(d: dt.date) -> str:
    delta = (ANCHOR_DATE - d).days
    if delta <= 1:
        return "24h"
    if delta <= 7:
        return "7d"
    if delta <= 30:
        return "30d"
    if delta <= 90:
        return "90d"
    return "all"


def valid_coords(lon: Any, lat: Any) -> tuple[float, float] | None:
    try:
        x = float(lon)
        y = float(lat)
    except (TypeError, ValueError):
        return None
    if not (-180.0 <= x <= 180.0 and -90.0 <= y <= 90.0):
        return None
    if x == 0.0 and y == 0.0:
        return None
    return (round(x, 5), round(y, 5))


def stable_id(prefix: str, *parts: Any) -> str:
    raw = "|".join(str(p or "") for p in parts)
    return f"{prefix}-{hashlib.sha1(raw.encode('utf-8')).hexdigest()[:10]}"


def load_json(path: Path) -> Any:
    if not path.is_file():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def eth_region(code: str | None) -> str:
    if not code:
        return "Ethiopia"
    return ETH_REGION_MAP.get(str(code)[:4].upper(), "Ethiopia")


def resolve_fl_source_url(rec: dict[str, Any], sources_index: dict[str, Any]) -> str:
    links = rec.get("source_links") or []
    for link in links:
        s = str(link or "").strip()
        if s and not s.endswith("/data/sources.json"):
            return s
    for sid in rec.get("source_ids") or []:
        entry = sources_index.get(str(sid))
        if isinstance(entry, dict) and entry.get("url"):
            return str(entry["url"]).strip()
    return str(rec.get("source_url") or "https://frontlines.et/data/events.json").strip()


def infer_weapons_from_text(text: str, event_type: str) -> list[str]:
    t = (text or "").lower()
    w: list[str] = []
    if re.search(r"\b(drone|uav|ucav|loitering)\b", t):
        w.append("uav")
    if re.search(r"\b(airstrike|air strike|jet|fighter|aircraft|aerial)\b", t):
        w.append("aircraft")
    if re.search(r"\b(missile|ballistic|cruise|asbm|rocket|bm-21|grad)\b", t):
        w.append("missile")
    if re.search(r"\b(artillery|arillery|shelling|mortar|howitzer|barrage)\b", t):
        w.append("artillery")
    if re.search(r"\b(usv|naval|anti-ship|torpedo|sea mine)\b", t):
        w.append("naval")
    if not w:
        if event_type == "airstrike_uav":
            w = ["air_uav"]
        elif event_type == "artillery_missile":
            w = ["artillery_missile"]
        elif event_type == "maritime_kinetic":
            w = ["maritime"]
    return sorted(set(w))


def extract_actors_from_text(text: str) -> list[str]:
    found: list[str] = []
    for label, rx in ACTOR_TOKENS:
        if rx.search(text or ""):
            found.append(label)
    return found


def infer_country_from_text(text: str, default_iso: str = "ETH") -> str:
    for rx, iso in TEXT_COUNTRY_HINTS:
        if rx.search(text or ""):
            return iso
    return default_iso


def normalize_berkeley(grade_raw: Any, counts_raw: Any, corrob_raw: Any) -> tuple[str, bool, str]:
    g = str(grade_raw or "C").strip().upper()
    if g not in VALID_GRADES:
        g = "C"
    # Strict Berkeley Protocol separation: Grade C/D NEVER count in totals
    if g in ("C", "D"):
        counts = False
        corrob = str(corrob_raw or "single_source_unverified").strip()
        if corrob in ("verified_multi_source", "verified_single_source"):
            corrob = "single_source_unverified"
    else:
        counts = bool(counts_raw) if counts_raw is not None else True
        if not counts:
            g = "C"
            corrob = "single_source_unverified"
        else:
            corrob = str(corrob_raw or ("verified_multi_source" if g == "A" else "verified_single_source")).strip()
    return g, counts, corrob


def make_feature(
    *,
    fid: str,
    date_obj: dt.date,
    lon: float,
    lat: float,
    country_iso: str,
    event_type: str,
    grade: str,
    counts_in_totals: bool,
    corroboration_status: str,
    headline: str,
    actors: list[str],
    weapons: list[str],
    fatalities_min: int | None,
    source: str,
    source_url: str,
) -> dict[str, Any]:
    g, counts, corrob = normalize_berkeley(grade, counts_in_totals, corroboration_status)
    clean_headline = re.sub(r"\s+", " ", (headline or "").strip())[:220]
    fat: int | None = None
    if fatalities_min is not None:
        try:
            fat_i = int(fatalities_min)
            if fat_i >= 0:
                fat = fat_i
        except (TypeError, ValueError):
            fat = None
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [lon, lat]},
        "properties": {
            "id": fid,
            "date": date_obj.isoformat(),
            "country_iso": country_iso.upper(),
            "event_type": event_type,
            "grade": g,
            "counts_in_totals": counts,
            "corroboration_status": corrob,
            "headline": clean_headline,
            "actors": [str(a).strip() for a in actors if str(a).strip()][:6],
            "weapons": [str(w).strip() for w in weapons if str(w).strip()][:5],
            "fatalities_min": fat,
            "source": str(source or "").strip(),
            "source_url": str(source_url or "").strip(),
            "bucket": assign_bucket(date_obj),
        },
    }


def map_frontlines_type(raw_type: str, kind: str = "") -> str | None:
    t = (raw_type or "").lower()
    k = (kind or "").lower()
    if t in ("drone_strike", "airstrike"):
        return "airstrike_uav"
    if t == "shelling":
        return "artillery_missile"
    if t == "control_change" or k == "capture":
        return "territorial_shift"
    if t in ("battle", "attack_on_civilians"):
        return "ground_clash"
    if k == "strike":
        return "airstrike_uav"
    return None


def classify_osint_text(text: str) -> str | None:
    if MARITIME_RX.search(text):
        return "maritime_kinetic"
    has_air = bool(AIR_UAV_RX.search(text))
    has_art = bool(ARTILLERY_MISSILE_RX.search(text))
    if has_art and not has_air:
        return "artillery_missile"
    if has_air:
        return "airstrike_uav"
    if TERRITORIAL_RX.search(text):
        return "territorial_shift"
    if GROUND_CLASH_RX.search(text):
        return "ground_clash"
    return None


def parse_ucdp_actors(dyad: str) -> list[str]:
    if not dyad:
        return []
    parts = [p.strip() for p in re.split(r"\s+-\s+", dyad) if p.strip()]
    return parts[:4]


def main() -> None:
    inputs_used: list[str] = []
    sources_index = load_json(INPUT_PATHS["frontlines_sources"]) or {}

    recent_features: list[dict[str, Any]] = []
    baseline_fl_candidates: list[dict[str, Any]] = []
    baseline_ucdp_by_iso: dict[str, list[dict[str, Any]]] = defaultdict(list)

    seen_fl_ids: set[int] = set()

    # 1. Frontlines.et strikes.json
    fl_strikes = load_json(INPUT_PATHS["frontlines_strikes"])
    if isinstance(fl_strikes, list):
        inputs_used.append("data/v1/frontlines-et/strikes.json")
        for r in fl_strikes:
            d = parse_date(r.get("date"))
            if d is None or d > ANCHOR_DATE:
                continue
            coords = valid_coords(r.get("lon"), r.get("lat"))
            if coords is None:
                continue
            ev_type = map_frontlines_type(str(r.get("type") or ""))
            if ev_type is None:
                continue
            rid = r.get("id")
            if isinstance(rid, int):
                seen_fl_ids.add(rid)
            actors = [str(a) for a in (r.get("actors") or []) if a]
            weapons = [str(w) for w in (r.get("weapons") or []) if w]
            if not weapons:
                weapons = infer_weapons_from_text(str(r.get("type") or ""), ev_type)
            reg = eth_region(r.get("woreda"))
            actor_s = f" ({', '.join(actors)})" if actors else ""
            headline = f"{str(r.get('type') or ev_type).replace('_', ' ').title()}{actor_s} in {reg}, Ethiopia"
            feat = make_feature(
                fid=f"FL-STRIKE-{rid}" if rid is not None else stable_id("FL-STRIKE", d, coords, ev_type),
                date_obj=d,
                lon=coords[0],
                lat=coords[1],
                country_iso="ETH",
                event_type=ev_type,
                grade=r.get("grade"),
                counts_in_totals=r.get("counts_in_totals"),
                corroboration_status=r.get("corroboration_status"),
                headline=headline,
                actors=actors,
                weapons=weapons,
                fatalities_min=r.get("fatalities_min"),
                source=r.get("source") or "Frontlines.et",
                source_url=resolve_fl_source_url(r, sources_index),
            )
            # Keep ALL geolocated strikes (both 90d and older verified baseline)
            if feat["properties"]["bucket"] != "all":
                recent_features.append(feat)
            elif feat["properties"]["counts_in_totals"]:
                baseline_fl_candidates.append(feat)

    # 2. Frontlines.et events.json
    fl_events = load_json(INPUT_PATHS["frontlines_events"])
    if isinstance(fl_events, list):
        inputs_used.append("data/v1/frontlines-et/events.json")
        for r in fl_events:
            rid = r.get("id")
            if isinstance(rid, int) and rid in seen_fl_ids:
                continue
            d = parse_date(r.get("date"))
            if d is None or d > ANCHOR_DATE:
                continue
            raw_type = str(r.get("type") or "")
            if raw_type not in FRONTLINES_KINETIC_TYPES:
                continue
            coords = valid_coords(r.get("lon"), r.get("lat"))
            if coords is None:
                continue
            ev_type = map_frontlines_type(raw_type)
            if ev_type is None:
                continue
            if isinstance(rid, int):
                seen_fl_ids.add(rid)
            actors = [str(a) for a in (r.get("actors") or []) if a]
            weapons = [str(w) for w in (r.get("weapons") or []) if w]
            reg = eth_region(r.get("woreda"))
            actor_s = f" ({', '.join(actors)})" if actors else ""
            headline = f"{raw_type.replace('_', ' ').title()}{actor_s} in {reg}, Ethiopia"
            feat = make_feature(
                fid=f"FL-EVT-{rid}" if rid is not None else stable_id("FL-EVT", d, coords, raw_type),
                date_obj=d,
                lon=coords[0],
                lat=coords[1],
                country_iso="ETH",
                event_type=ev_type,
                grade=r.get("grade"),
                counts_in_totals=r.get("counts_in_totals"),
                corroboration_status=r.get("corroboration_status"),
                headline=headline,
                actors=actors,
                weapons=weapons,
                fatalities_min=r.get("fatalities_min"),
                source=r.get("source") or "Frontlines.et",
                source_url=resolve_fl_source_url(r, sources_index),
            )
            if feat["properties"]["bucket"] != "all":
                recent_features.append(feat)
            elif feat["properties"]["counts_in_totals"]:
                baseline_fl_candidates.append(feat)

    # 3. Frontlines.et unverified-reports.json
    fl_unv = load_json(INPUT_PATHS["frontlines_unverified"])
    if isinstance(fl_unv, list):
        inputs_used.append("data/v1/frontlines-et/unverified-reports.json")
        for r in fl_unv:
            eid = r.get("event_id")
            if isinstance(eid, int) and eid in seen_fl_ids:
                continue
            d = parse_date(r.get("date"))
            if d is None or d > ANCHOR_DATE:
                continue
            coords = valid_coords(r.get("lon"), r.get("lat"))
            if coords is None:
                continue
            raw_type = str(r.get("type") or "")
            kind = str(r.get("kind") or "")
            ev_type = map_frontlines_type(raw_type, kind)
            if ev_type is None:
                continue
            if isinstance(eid, int):
                seen_fl_ids.add(eid)
            reg = eth_region(r.get("region"))
            headline = f"Unverified {raw_type.replace('_', ' ')} report in {reg}, Ethiopia"
            src_url = (r.get("source_links") or [None])[0] or r.get("source_url") or "https://frontlines.et/data/unverified-reports.json"
            feat = make_feature(
                fid=f"FL-UNV-{r.get('id')}" if r.get("id") is not None else stable_id("FL-UNV", d, coords, raw_type),
                date_obj=d,
                lon=coords[0],
                lat=coords[1],
                country_iso="ETH",
                event_type=ev_type,
                grade="C",
                counts_in_totals=False,
                corroboration_status="single_source_unverified",
                headline=headline,
                actors=[],
                weapons=infer_weapons_from_text(raw_type, ev_type),
                fatalities_min=None,
                source="Frontlines.et (Unverified Queue)",
                source_url=str(src_url),
            )
            if feat["properties"]["bucket"] != "all":
                recent_features.append(feat)

    # 4. Live signals (GDELT 2.0 kinetic events only; exclude FIRMS thermal, USGS quakes, diplomatic alerts)
    ls_doc = load_json(INPUT_PATHS["live_signals"])
    if isinstance(ls_doc, dict) and isinstance(ls_doc.get("features"), list):
        inputs_used.append("data/v1/live/live-signals.geojson")
        for f in ls_doc["features"]:
            p = f.get("properties") or {}
            if p.get("signal_kind") != "gdelt_event":
                continue
            kt = str(p.get("kinetic_type") or p.get("category") or "")
            if kt == "diplomatic_alert":
                continue
            d = parse_date(p.get("date") or p.get("observed"))
            if d is None or d > ANCHOR_DATE:
                continue
            raw_coords = (f.get("geometry") or {}).get("coordinates") or [None, None]
            coords = valid_coords(raw_coords[0], raw_coords[1]) if len(raw_coords) >= 2 else None
            if coords is None:
                continue
            headline = str(p.get("headline") or p.get("name") or kt).strip()
            loc = str(p.get("location_name") or "").strip()
            full_text = f"{headline} {loc} {p.get('source_url') or ''}"
            if kt == "air_drone_strike":
                ev_type = "airstrike_uav"
            elif kt == "artillery_missile":
                ev_type = "artillery_missile"
            elif kt == "territorial_change":
                ev_type = "territorial_shift"
            elif MARITIME_RX.search(full_text):
                ev_type = "maritime_kinetic"
            elif kt in ("armed_clash", "unspecified_violence"):
                ev_type = "ground_clash"
            else:
                continue
            iso = str(p.get("country_iso") or "REG").upper()
            actors = [str(a) for a in (p.get("actor_tags") or []) if a]
            rec_id = str(p.get("record_id") or stable_id("GDELT", d, coords, headline))
            display_hl = f"{headline} — {loc}" if loc and loc.lower() not in headline.lower() else headline
            feat = make_feature(
                fid=rec_id,
                date_obj=d,
                lon=coords[0],
                lat=coords[1],
                country_iso=iso,
                event_type=ev_type,
                grade="C",
                counts_in_totals=False,
                corroboration_status="single_source_unverified",
                headline=display_hl,
                actors=actors,
                weapons=infer_weapons_from_text(full_text, ev_type),
                fatalities_min=None,
                source=str(p.get("source") or "GDELT 2.0"),
                source_url=str(p.get("source_url") or ""),
            )
            recent_features.append(feat)

    # 5. OSINT leads (data/v1/geo/osint-leads.geojson)
    ol_doc = load_json(INPUT_PATHS["osint_leads"])
    if isinstance(ol_doc, dict) and isinstance(ol_doc.get("features"), list):
        inputs_used.append("data/v1/geo/osint-leads.geojson")
        source_map_url = str(ol_doc.get("source_map") or "")
        for idx, f in enumerate(ol_doc["features"]):
            p = f.get("properties") or {}
            folder = str(p.get("folder") or "").strip().upper()
            if folder not in OSINT_EVENT_FOLDERS:
                continue
            d = parse_date(p.get("as_of_utc"))
            if d is None or d > ANCHOR_DATE:
                continue
            raw_coords = (f.get("geometry") or {}).get("coordinates") or [None, None]
            coords = valid_coords(raw_coords[0], raw_coords[1]) if len(raw_coords) >= 2 else None
            if coords is None:
                continue
            name = str(p.get("name") or "").strip()
            desc = str(p.get("description") or "").strip()
            text = f"{name} {desc}".strip()
            ev_type = classify_osint_text(text)
            if ev_type is None:
                continue
            iso = str(p.get("country_iso") or "").upper()
            if not iso or iso == "ETH":
                iso = infer_country_from_text(text, default_iso=iso or "ETH")
            feat = make_feature(
                fid=stable_id("OSINT", idx, d, name),
                date_obj=d,
                lon=coords[0],
                lat=coords[1],
                country_iso=iso,
                event_type=ev_type,
                grade="C",
                counts_in_totals=False,
                corroboration_status="single_source_unverified",
                headline=name,
                actors=extract_actors_from_text(text),
                weapons=infer_weapons_from_text(text, ev_type),
                fatalities_min=None,
                source=str(p.get("source_credit") or "Attributed OSINT (@EthioMapping)"),
                source_url=source_map_url,
            )
            # Include all 90d OSINT kinetic leads (unverified); skip older >90d unverified OSINT to keep baseline verified
            if feat["properties"]["bucket"] != "all":
                recent_features.append(feat)

    # 6. UCDP GED 43-country backbone (if present)
    ucdp_doc = load_json(INPUT_PATHS["ucdp_43"])
    if isinstance(ucdp_doc, dict) and isinstance(ucdp_doc.get("features"), list):
        inputs_used.append("../Red Sea Intelligence Website/data/v1/events/ucdp-43-events.geojson")
        for f in ucdp_doc["features"]:
            p = f.get("properties") or {}
            d = parse_date(p.get("d"))
            if d is None or d > ANCHOR_DATE:
                continue
            raw_coords = (f.get("geometry") or {}).get("coordinates") or [None, None]
            coords = valid_coords(raw_coords[0], raw_coords[1]) if len(raw_coords) >= 2 else None
            if coords is None:
                continue
            iso = str(p.get("iso") or "").upper()
            if not iso:
                continue
            uid = str(p.get("id") or stable_id("UCDP", d, coords, iso))
            dyad = str(p.get("dy") or "Armed conflict event").strip()
            adm1 = str(p.get("a") or "").strip()
            adm2 = str(p.get("s") or "").strip()
            loc_parts = [x for x in (adm2, adm1) if x]
            loc_str = f" — {', '.join(loc_parts)}" if loc_parts else ""
            headline = f"{dyad}{loc_str}"
            is_candidate = int(p.get("c") or 0) == 1
            grade = "B" if is_candidate else "A"
            corrob = "verified_single_source" if is_candidate else "verified_multi_source"
            src_label = "UCDP GED Candidate" if is_candidate else "UCDP GED"
            fat_raw = p.get("l") if p.get("l") is not None else p.get("b")
            # Cross-border air/missile dyad check (Israel-Iran / Israel-Yemen) vs ground clash
            ev_type = "ground_clash"
            dy_low = dyad.lower()
            if ("government of israel" in dy_low and ("government of iran" in dy_low or "government of yemen" in dy_low)):
                ev_type = "airstrike_uav"
            feat = make_feature(
                fid=f"UCDP-{uid}",
                date_obj=d,
                lon=coords[0],
                lat=coords[1],
                country_iso=iso,
                event_type=ev_type,
                grade=grade,
                counts_in_totals=True,
                corroboration_status=corrob,
                headline=headline,
                actors=parse_ucdp_actors(dyad),
                weapons=["air_uav"] if ev_type == "airstrike_uav" else [],
                fatalities_min=fat_raw,
                source=src_label,
                source_url=f"https://ucdp.uu.se/country/{iso}",
            )
            if feat["properties"]["bucket"] != "all":
                recent_features.append(feat)
            else:
                baseline_ucdp_by_iso[iso].append(feat)

    # Select representative verified baseline (`bucket == "all"`) across the 45-country macro:
    # - Keep ALL older verified Frontlines strikes & territorial shifts, plus up to 120 most recent verified battles
    fl_special = [
        f for f in baseline_fl_candidates
        if f["properties"]["event_type"] in ("airstrike_uav", "artillery_missile", "territorial_shift")
    ]
    fl_battles = [
        f for f in baseline_fl_candidates
        if f["properties"]["event_type"] == "ground_clash"
    ]
    fl_battles.sort(
        key=lambda f: (f["properties"]["date"], f["properties"]["fatalities_min"] or 0, f["properties"]["id"]),
        reverse=True,
    )
    selected_baseline: list[dict[str, Any]] = fl_special + fl_battles[:120]

    # - For UCDP 43-country macro: take up to 35 representative verified events per country
    #   (25 most recent + up to 10 highest-fatality remaining) so all 43 countries are well represented.
    for iso, feats in sorted(baseline_ucdp_by_iso.items()):
        by_recent = sorted(
            feats,
            key=lambda f: (f["properties"]["date"], f["properties"]["fatalities_min"] or 0, f["properties"]["id"]),
            reverse=True,
        )
        chosen = by_recent[:25]
        chosen_ids = {f["properties"]["id"] for f in chosen}
        rem = [f for f in feats if f["properties"]["id"] not in chosen_ids]
        rem.sort(
            key=lambda f: (f["properties"]["fatalities_min"] or 0, f["properties"]["date"], f["properties"]["id"]),
            reverse=True,
        )
        chosen.extend(rem[:10])
        selected_baseline.extend(chosen)

    # Deduplicate by id just in case
    all_features_map: dict[str, dict[str, Any]] = {}
    for f in recent_features + selected_baseline:
        all_features_map[f["properties"]["id"]] = f

    features = list(all_features_map.values())
    features.sort(key=lambda f: (f["properties"]["date"], f["properties"]["id"]), reverse=True)

    # Strict QA & Berkeley Protocol assertions
    for f in features:
        p = f["properties"]
        assert p["event_type"] in VALID_EVENT_TYPES, f"Invalid event_type: {p['event_type']}"
        assert p["grade"] in VALID_GRADES, f"Invalid grade: {p['grade']}"
        assert p["bucket"] in VALID_BUCKETS, f"Invalid bucket: {p['bucket']}"
        assert p["date"] <= ANCHOR_DATE.isoformat(), f"Date past anchor: {p['date']}"
        if p["grade"] in ("C", "D"):
            assert p["counts_in_totals"] is False, f"Berkeley violation on {p['id']}"
        else:
            assert p["counts_in_totals"] is True, f"Verified flag mismatch on {p['id']}"
        coords = f["geometry"]["coordinates"]
        assert len(coords) == 2 and -180 <= coords[0] <= 180 and -90 <= coords[1] <= 90

    by_event_type = dict(sorted(Counter(f["properties"]["event_type"] for f in features).items()))
    by_bucket_excl = {k: sum(1 for f in features if f["properties"]["bucket"] == k) for k in ("24h", "7d", "30d", "90d", "all")}
    by_bucket_cum = {
        "24h": by_bucket_excl["24h"],
        "7d": by_bucket_excl["24h"] + by_bucket_excl["7d"],
        "30d": by_bucket_excl["24h"] + by_bucket_excl["7d"] + by_bucket_excl["30d"],
        "90d": by_bucket_excl["24h"] + by_bucket_excl["7d"] + by_bucket_excl["30d"] + by_bucket_excl["90d"],
        "all": len(features),
    }
    verified_count = sum(1 for f in features if f["properties"]["counts_in_totals"])
    unverified_count = len(features) - verified_count
    by_grade = dict(sorted(Counter(f["properties"]["grade"] for f in features).items()))
    countries_covered = sorted({f["properties"]["country_iso"] for f in features})

    payload = {
        "type": "FeatureCollection",
        "schema_version": "1.0.0",
        "as_of_utc": AS_OF_UTC,
        "anchor_date": ANCHOR_DATE.isoformat(),
        "berkeley_protocol": {
            "verified_grades": ["A", "B"],
            "unverified_grades": ["C", "D"],
            "unverified_counts_in_totals": False,
        },
        "inputs": inputs_used,
        "counts": {
            "total": len(features),
            "verified": verified_count,
            "unverified": unverified_count,
            "by_grade": by_grade,
            "by_event_type": by_event_type,
            "by_bucket_exclusive": by_bucket_excl,
            "by_bucket_cumulative": by_bucket_cum,
            "countries_count": len(countries_covered),
        },
        "features": features,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    raw_bytes = (json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")
    assert len(raw_bytes) < MAX_BYTES, f"Output too large: {len(raw_bytes):,} bytes >= {MAX_BYTES:,}"
    OUT_PATH.write_bytes(raw_bytes)

    print(f"Wrote {len(features)} features -> {OUT_PATH} ({len(raw_bytes):,} bytes, {len(raw_bytes)/1_048_576:.2f} MB)")
    print(f"  Verified (A/B, counts_in_totals=true):  {verified_count}")
    print(f"  Unverified (C/D, counts_in_totals=false): {unverified_count}")
    print(f"  By grade: {by_grade}")
    print(f"  By event_type: {by_event_type}")
    print(f"  By bucket (exclusive):  {by_bucket_excl}")
    print(f"  By bucket (cumulative): {by_bucket_cum}")
    print(f"  Countries covered ({len(countries_covered)}): {', '.join(countries_covered)}")


if __name__ == "__main__":
    main()
