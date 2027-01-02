#!/usr/bin/env python3
"""Build compact global search index for Red Sea Intelligence.

Generates both:
  - snapshots/search-index.json
  - public/snapshots/search-index.json

Schema:
  {
    "as_of": "<UTC ISO-8601>",
    "count": <int>,
    "items": [
      {
        "t": "<title>",
        "c": "Country"|"Actor"|"Maritime"|"Weapon"|"Report"|"Event"|"Page"|"Corridor",
        "iso": "<ISO3 optional>",
        "k": "<keywords/aliases/subregions optional>",
        "s": "<short 1-line summary>",
        "u": "<relative url without leading slash>"
      }
    ]
  }
"""

from __future__ import annotations

import datetime
import html
import json
import pathlib
import re
import sys
import urllib.parse
from collections import Counter, defaultdict

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
PUBLIC_DIR = ROOT / "public"
OUT_SNAPSHOTS = ROOT / "snapshots" / "search-index.json"
OUT_PUBLIC = PUBLIC_DIR / "snapshots" / "search-index.json"

VALID_CATEGORIES = {
    "Country",
    "Actor",
    "Maritime",
    "Weapon",
    "Report",
    "Event",
    "Page",
    "Corridor",
}

# Priority ordering for Afro-Eurasian countries (Red Sea / Horn / Gulf / Levant / 45 Macro first)
PRIORITY_ISOS = [
    "ERI", "ETH", "SDN", "DJI", "SOM", "YEM", "EGY", "SAU", "SSD", "KEN", "UGA",
    "IRN", "ISR", "PSE", "LBN", "SYR", "IRQ", "JOR", "ARE", "OMN", "QAT", "KWT", "BHR",
    "TUR", "LBY", "TCD", "CAF", "COD", "RWA", "BDI", "TZA", "NGA", "MLI", "NER", "BFA",
    "DZA", "MAR", "TUN", "PAK", "AFG", "IND", "CHN", "RUS", "UKR", "GRC",
]
PRIORITY_ISO_RANK = {iso: i for i, iso in enumerate(PRIORITY_ISOS)}

# Explicit rich sub-region / zoba / city / alias enrichments for flagship focus states
COUNTRY_EXTRA_KEYWORDS: dict[str, list[str]] = {
    "ERI": [
        "Maekel", "Semenawi Keyih Bahri", "Debubawi Keyih Bahri",
        "Northern Red Sea", "Southern Red Sea", "Anseba", "Debub", "Gash-Barka",
        "Asmara", "Massawa", "Assab", "Aseb", "Keren", "Mendefera", "Barentu",
        "Teseney", "Nakfa", "Dahlak", "EDF", "PFDJ", "Horn of Africa", "Red Sea",
        "Eritrean", "zoba", "zobas",
    ],
    "ETH": [
        "Tigray", "Amhara", "Oromia", "Afar", "Somali", "Addis Ababa", "Dire Dawa",
        "Benishangul-Gumuz", "Gambela", "Sidama", "Harari", "Gondar", "Mekelle",
        "Bahir Dar", "Semera", "ENDF", "Fano", "TDF", "OLA", "Horn of Africa",
    ],
    "SDN": [
        "Darfur", "North Darfur", "South Darfur", "West Darfur", "Central Darfur",
        "East Darfur", "Khartoum", "Omdurman", "Bahri", "Gedaref", "Gedarif",
        "Red Sea", "Port Sudan", "Kordofan", "North Kordofan", "South Kordofan",
        "West Kordofan", "Kassala", "Gezira", "Aj Jazirah", "Sennar", "Blue Nile",
        "White Nile", "El Fasher", "Nyala", "SAF", "RSF",
    ],
    "YEM": [
        "Sanaa", "Sana'a", "Aden", "Hodeidah", "Al Hudaydah", "Taiz", "Ta'iz",
        "Marib", "Ma'rib", "Hadramawt", "Socotra", "Sadah", "Sa'dah", "Mokha",
        "Mukalla", "Bab al-Mandab", "Bab el-Mandab", "Ansar Allah", "Houthis",
        "Houthi", "STC", "PLC", "Red Sea", "Gulf of Aden",
    ],
    "SOM": [
        "Mogadishu", "Banadir", "Berbera", "Kismayo", "Bosaso", "Baidoa", "Garowe",
        "Hargeisa", "Jubaland", "Puntland", "Somaliland", "Gedo", "Lower Shabelle",
        "Middle Shabelle", "Hiraan", "SNA", "Al-Shabaab", "AUSSOM", "Horn of Africa",
    ],
    "DJI": [
        "Djibouti City", "Doraleh", "Tadjourah", "Obock", "Ali Sabieh", "Ambouli",
        "Bab al-Mandab", "Red Sea", "Horn of Africa", "FAD",
    ],
    "EGY": [
        "Cairo", "Alexandria", "Suez", "Port Said", "Sinai", "Red Sea", "Suez Canal",
        "SUMED", "Ain Sokhna", "Aswan", "EAF", "Nile",
    ],
    "SAU": [
        "Riyadh", "Jeddah", "Yanbu", "Jizan", "Jazan", "Dammam", "NEOM", "Mecca",
        "Medina", "Red Sea", "Persian Gulf", "Aramco", "Mawani",
    ],
    "IRN": [
        "Tehran", "Bandar Abbas", "Chabahar", "Kharg Island", "Isfahan", "Shiraz",
        "Tabriz", "Mashhad", "Qom", "Bushehr", "Hormuz", "Strait of Hormuz",
        "Persian Gulf", "IRGC", "Artesh", "Shahed", "Shahab", "Fattah",
    ],
    "ISR": [
        "Jerusalem", "Tel Aviv", "Haifa", "Eilat", "Ashdod", "Galilee", "Negev",
        "IDF", "Levant", "Red Sea",
    ],
    "PSE": [
        "Gaza", "West Bank", "Ramallah", "East Jerusalem", "Hebron", "Nablus",
        "Khan Younis", "Rafah", "Levant",
    ],
    "LBN": [
        "Beirut", "Tripoli", "Sidon", "Tyre", "Bekaa", "Litani", "Mount Lebanon",
        "Hezbollah", "Levant",
    ],
    "SYR": [
        "Damascus", "Aleppo", "Latakia", "Tartus", "Homs", "Deir ez-Zor", "Raqqa",
        "Hasakah", "Idlib", "SDF", "Levant",
    ],
    "IRQ": [
        "Baghdad", "Basra", "Mosul", "Erbil", "Kirkuk", "Najaf", "Karbala",
        "Al-Faw", "Kurdistan", "Persian Gulf", "Levant",
    ],
    "SSD": ["Juba", "Malakal", "Bentiu", "Bor", "Wau", "Upper Nile", "Unity", "Jonglei", "SSPDF", "SPLM-IO"],
    "KEN": ["Nairobi", "Mombasa", "Lamu", "Kisumu", "Turkana", "Mandera", "KDF", "LAPSSET"],
    "UGA": ["Kampala", "Entebbe", "Gulu", "Karamoja", "UPDF"],
    "ARE": ["Abu Dhabi", "Dubai", "Fujairah", "Jebel Ali", "Sharjah", "Al Dhafra", "DP World", "Persian Gulf"],
    "OMN": ["Muscat", "Salalah", "Duqm", "Sohar", "Musandam", "Strait of Hormuz"],
    "TUR": ["Ankara", "Istanbul", "Izmir", "Bosphorus", "Dardanelles", "Mersin", "Bayraktar"],
    "RUS": ["Moscow", "St Petersburg", "Novorossiysk", "Kalibr", "S-400", "Iskander", "Black Sea"],
    "CHN": ["Beijing", "Shanghai", "Shenzhen", "PLA", "BRI", "Belt and Road"],
    "IND": ["New Delhi", "Mumbai", "Nhava Sheva", "Mundra", "Chennai", "Indian Ocean"],
}

# Explicit alias mapping from actors-45-expanded slug/id -> canonical deep dossier slug
ACTOR45_TO_DOSSIER_SLUG: dict[str, str] = {
    "eaf-egypt": "eaf",
    "saf-sudan": "saf",
    "rsf-sudan": "rsf",
    "edf-eritrea": "edf",
    "fad-djibouti": "fad-djibouti",
    "sna-somalia": "sna",
    "al-shabaab": "al-shabaab",
    "aussom-somalia": "aussom",
    "ansar-allah-houthi": "ansar-allah-houthis",
    "stc-yemen": "stc-yemen",
    "rsaf-saudi": "saudi-armed-forces",
    "endf-ethiopia": "endf",
    "fano-afnm": "afnm",
    "ola-oromia": "ola",
    "south-sudan-peoples-defence-forces": "sspdf",
    "updf-uganda": "updf",
    "kdf-kenya": "kdf",
    "ant-chad": "ant-chad",
    "central-african-armed-forces-faca": "faca-car",
    "rdf-rwanda": "rdf-rwanda",
    "national-defence-force-burundi": "fdnb-burundi",
    "fardc-drc": "fardc",
    "m23-afc": "m23-afc-frn",
    "tpdf-tanzania": "tpdf-tanzania",
    "eunavfor-aspides": "eunavfor-aspides",
    "us-centcom-navcent-fifth-fleet": "centcom-us5thfleet",
    "cmf-ctf153": "cmf-bahrain",
    "yemen-national-armed-forces-plc": "yemen-plc-army",
    "iswap-lake-chad": "boko-haram-iswap",
}

# Clean title overrides for key dossiers so acronyms/aliases rank cleanly without double parens
DOSSIER_TITLE_OVERRIDES: dict[str, str] = {
    "ola": "Oromo Liberation Army (OLA / WBO)",
    "ansar-allah-houthis": "Ansar Allah (Houthi Movement)",
    "al-shabaab": "Harakat al-Shabaab al-Mujahideen (Al-Shabaab)",
    "afnm": "Amhara Fano National Movement (AFNM / Fano)",
    "splm-n-al-hilu": "Sudan People's Liberation Movement–North (SPLM-N)",
}

# Primary status.json port_id -> matching feature name in afro-eurasia-ports-airports.geojson
STATUS_PORT_MATCH: dict[str, str] = {
    "PORT-JED": "Jeddah Islamic Port",
    "PORT-PZU": "Port Sudan",
    "PORT-MSW": "Port of Massawa",
    "PORT-ASA": "Port of Assab",
    "PORT-JIB": "Port of Djibouti / Doraleh",
    "PORT-ADE": "Port of Aden",
    "PORT-BBO": "Port of Berbera",
    "PORT-MGQ": "Port of Mogadishu",
}

# Clean display title overrides for flagship ports/chokepoints (front-loads primary search terms)
PORT_TITLE_OVERRIDES: dict[str, str] = {
    "Port of Massawa": "Massawa Port (Port of Massawa)",
    "Port of Assab": "Assab Port (Port of Assab)",
    "Port of Djibouti / Doraleh": "Djibouti / Doraleh Port",
    "Port of Aden": "Aden Port (Port of Aden)",
    "Port of Berbera": "Berbera Port (Port of Berbera)",
    "Port of Mogadishu": "Mogadishu Port (Port of Mogadishu)",
    "Port of Al-Hudaydah": "Al-Hudaydah / Hodeidah Port",
    "Jazan Port": "Jazan / Jizan Port",
}

CHOKEPOINT_TITLE_OVERRIDES: dict[str, str] = {
    "Bab el-Mandab Strait": "Bab al-Mandab Strait (Bab el-Mandab)",
}

PORT_EXTRA_ALIASES: dict[str, str] = {
    "Port of Massawa": "Massawa Mitsiwa ERI Eritrea PORT-MSW Red Sea deepwater",
    "Port of Assab": "Assab Aseb ERI Eritrea PORT-ASA Red Sea Bab al-Mandab deepwater",
    "Port Sudan": "Port Sudan PZU PORT-PZU SDN Sudan Red Sea aid terminal",
    "Port of Djibouti / Doraleh": "Djibouti Doraleh JIB PORT-JIB DJI Bab al-Mandab container",
    "Jeddah Islamic Port": "Jeddah JED PORT-JED SAU Saudi Arabia Red Sea",
    "Port of Aden": "Aden ADE PORT-ADE YEM Yemen Gulf of Aden",
    "Port of Berbera": "Berbera BBO PORT-BBO SOM Somalia Gulf of Aden DP World",
    "Port of Mogadishu": "Mogadishu MGQ PORT-MGQ SOM Somalia Indian Ocean",
    "Port of Al-Hudaydah": "Hodeidah Hudaydah Al Hodeidah YEM Yemen Red Sea",
    "Jazan Port": "Jizan Jazan SAU Saudi Arabia Red Sea",
    "Bandar Abbas (Shahid Rajaee Port)": "Bandar Abbas Shahid Rajaee Hormuz IRN Iran Persian Gulf",
    "Chabahar Port (Shahid Beheshti)": "Chabahar IRN Iran Gulf of Oman",
    "Port of Jebel Ali (Dubai)": "Jebel Ali Dubai ARE UAE Persian Gulf DP World",
    "Port of Fujairah": "Fujairah ARE UAE Gulf of Oman bunkering",
    "Yanbu Commercial & Crude Port": "Yanbu SAU Saudi Arabia Red Sea Petroline",
    "Ain Sokhna Port": "Sokhna Ain Sokhna EGY Egypt Suez Red Sea",
    "Port Said / East Port Said (SCCT)": "Port Said Suez Canal EGY Egypt Mediterranean",
    "Port of Aqaba": "Aqaba JOR Jordan Red Sea Gulf of Aqaba",
    "Port of Eilat": "Eilat ISR Israel Red Sea Gulf of Aqaba",
    "Port of Haifa": "Haifa ISR Israel Mediterranean",
    "Port of Salalah": "Salalah OMN Oman Arabian Sea",
    "Port of Mombasa": "Mombasa KEN Kenya Indian Ocean",
    "Suakin Port": "Suakin Sawakin SDN Sudan Red Sea",
    "Port of Mukalla": "Mukalla Hadramawt YEM Yemen Gulf of Aden",
    "Port of Bosaso": "Bosaso Puntland SOM Somalia Gulf of Aden",
    "Port of Kismayo": "Kismayo Jubaland SOM Somalia",
}

CHOKEPOINT_META: dict[str, tuple[str, str]] = {
    "Bab el-Mandab Strait": ("YEM", "Bab al-Mandab Bab el-Mandab Red Sea Yemen Djibouti Eritrea chokepoint strait"),
    "Suez Canal (Port Said – Suez)": ("EGY", "Suez Suez Canal Port Said Port Tawfik PORT-SUEZ SCA Egypt EGY Red Sea chokepoint"),
    "Strait of Hormuz": ("IRN", "Hormuz Strait of Hormuz Iran Oman UAE Persian Gulf chokepoint strait"),
    "Kerch Strait & Black Sea Grain Corridor": ("UKR", "Kerch Black Sea Grain Crimea Ukraine Russia chokepoint"),
    "Turkish Straits (Bosphorus & Dardanelles)": ("TUR", "Bosphorus Dardanelles Istanbul Turkey Black Sea chokepoint"),
    "Strait of Malacca": ("SGP", "Malacca Singapore Malaysia Indonesia Indian Ocean chokepoint"),
    "Strait of Gibraltar": ("MAR", "Gibraltar Morocco Spain Mediterranean Atlantic chokepoint"),
    "Strait of Sicily": ("ITA", "Sicily Tunisia Italy Mediterranean chokepoint"),
    "Danish Straits & Baltic Approaches": ("DNK", "Danish Straits Baltic Denmark Kattegat chokepoint"),
    "Gulf of Aden / Berbera–Bosaso Approach": ("SOM", "Gulf of Aden Berbera Bosaso Yemen Somalia chokepoint"),
    "Port Sudan Maritime Approach": ("SDN", "Port Sudan Red Sea Sudan maritime chokepoint approach"),
    "Persian Gulf / Kharg Island Terminal": ("IRN", "Kharg Island Persian Gulf Iran oil terminal chokepoint"),
    "Mozambique Channel": ("MOZ", "Mozambique Channel Madagascar Indian Ocean chokepoint"),
    "Cape of Good Hope (Diversion Bypass)": ("ZAF", "Cape of Good Hope South Africa Red Sea diversion bypass"),
}


def load_json(path: pathlib.Path):
    return json.loads(path.read_text(encoding="utf-8"))


def clean_text(s: str | None) -> str:
    if not s:
        return ""
    s = html.unescape(str(s))
    s = re.sub(r"`+", "", s)
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def trunc(s: str, limit: int = 128) -> str:
    s = clean_text(s)
    if len(s) <= limit:
        return s
    cut = s[: limit - 1].rsplit(" ", 1)[0].rstrip(" ,;:-·")
    return (cut or s[: limit - 1]) + "…"


def norm_key(s: str | None) -> str:
    return re.sub(r"[^a-z0-9]+", "", (s or "").lower())


def base_norm_key(s: str | None) -> str:
    stripped = re.sub(r"\([^)]*\)", "", s or "")
    return re.sub(r"[^a-z0-9]+", "", stripped.lower())


def format_actor_title(name: str, acr: str = "") -> str:
    name = clean_text(name)
    acr = clean_text(acr)
    if not acr or len(acr) > 14:
        return name
    if acr.lower() in name.lower():
        return name
    # Avoid ugly double parentheses like "Foo (Bar) (BAZ)"
    if name.endswith(")"):
        return name
    return f"{name} ({acr})"


def dedup_tokens(tokens: list[str], max_chars: int = 240) -> str:
    seen: set[str] = set()
    out: list[str] = []
    cur = 0
    for raw in tokens:
        t = clean_text(raw)
        if not t:
            continue
        lk = t.lower()
        if lk in seen:
            continue
        seen.add(lk)
        add_len = len(t) + (1 if out else 0)
        if cur + add_len > max_chars:
            continue
        out.append(t)
        cur += add_len
    return " ".join(out)


def make_item(
    title: str,
    category: str,
    url: str,
    summary: str = "",
    iso: str = "",
    keywords: str = "",
) -> dict[str, str]:
    assert category in VALID_CATEGORIES, f"Invalid category: {category}"
    t = clean_text(title)
    u = url.lstrip("/")
    item: dict[str, str] = {"t": t, "c": category}
    iso_clean = clean_text(iso).upper()
    if iso_clean and len(iso_clean) == 3 and iso_clean.isalpha():
        item["iso"] = iso_clean
    k = clean_text(keywords)
    if k:
        item["k"] = k
    s = trunc(summary, 130)
    if s:
        item["s"] = s
    item["u"] = u
    return item


def humanize_code(val: str | None) -> str:
    if not val:
        return ""
    s = re.sub(r"[_-]+", " ", str(val)).strip()
    s = re.sub(r"\b(un|ngo|oil|gas|sam|uav|sgr|mod|plc|lng)\b", lambda m: m.group(0).upper(), s, flags=re.I)
    return s[:1].upper() + s[1:] if s else ""


def build_core_pages() -> list[dict[str, str]]:
    pages = [
        (
            "Home — Red Sea Intelligence",
            "index.html",
            "home overview briefing red sea horn of africa afro-eurasia geospatial intelligence",
            "Open-source maritime, conflict, and geopolitical intelligence platform covering the Red Sea, Horn of Africa, and Afro-Eurasia.",
        ),
        (
            "Live 3D Map (Command Deck)",
            "map/",
            "map globe 3d command deck theaters corridors layers military economic political sociological 148 countries 45 macro",
            "Interactive 3D globe and tactical map across military, economic, political, and sociological dimensions.",
        ),
        (
            "RSI Command Assistant",
            "map/?ask=1",
            "assistant ai ask query command briefing search intelligence chat",
            "Interactive RSI Command Assistant embedded in the Live 3D Map workspace.",
        ),
        (
            "Maritime Monitor",
            "maritime/",
            "maritime ports chokepoints vessels shipping suez bab al-mandab hormuz massawa assab port sudan djibouti jeddah aden berbera",
            "Live chokepoint risk monitor and 208+ littoral port tracker across the Red Sea, Gulf, and Afro-Eurasia.",
        ),
        (
            "Actor Directory",
            "actors/",
            "actors militaries armed groups dossiers constellation edf endf tdf fano saf rsf houthis irgc idf hezbollah sdf",
            "Directory of 64 deep armed-actor dossiers, 3D Actor Constellation, and 1,496 Afro-Eurasian institutions.",
        ),
        (
            "Event Ledger",
            "events/",
            "events verified ledger berkeley protocol strikes incidents telemetry corroboration",
            "Berkeley Protocol verified event ledger separating corroborated facts from uncorroborated single-source claims.",
        ),
        (
            "Districts & Regions",
            "districts/",
            "districts regions woredas admin1 admin2 admin3 zobas subnational ethiopia sudan somalia yemen eritrea",
            "Subnational administrative index covering Horn of Africa and Red Sea regions, states, governorates, and districts.",
        ),
        (
            "Corridor Directory",
            "districts/corridors/",
            "corridors transit supply trade logistics rail roads pipelines airlift",
            "Regional transport, logistics, and strategic corridor profiles across the Red Sea and Horn of Africa.",
        ),
        (
            "Forensic Exhibits",
            "exhibits/",
            "exhibits forensic satellite imagery sentinel-2 suez verification debunks osint",
            "Satellite imagery comparisons and geospatial verification exhibits supporting published briefings.",
        ),
        (
            "Reports & Monographs",
            "reports/",
            "reports monographs working papers wp-2026-01 wp-2026-02 wp-2026-03 wp-2026-04 wp-2026-05 pdf analysis",
            "Flagship Red Sea Intelligence working papers, PDF monographs, and thematic risk baselines.",
        ),
        (
            "Publications Index",
            "publications/",
            "publications index country dossiers monographs charter briefs archive",
            "Complete catalog of RSI country baselines, flagship working papers, and institutional publications.",
        ),
        (
            "Regional Reference Shelf",
            "reports/references/",
            "references shelf history archives treaties primary sources djibouti eritrea",
            "Archival primary texts, historical chronologies, and source documents behind regional baselines.",
        ),
        (
            "Founding Charter & Editorial Policy",
            "charter/",
            "charter governance editorial policy neutrality one-somalia sovereignty principles",
            "Founding charter, editorial governance standards, sovereignty conventions, and non-partisan verification rules.",
        ),
        (
            "Methodology & Corrections Log",
            "methodology/",
            "methodology berkeley protocol codebook corrections api snapshots sources verification",
            "Open-source verification codebook, REST snapshot schema, source registry, and public corrections log.",
        ),
        (
            "Press & Fact Sheet",
            "press/",
            "press media kit fact sheet pdf citations harborink @redseaintel",
            "Media fact sheet, HarborInk design standards, press citations, and downloadable briefings.",
        ),
        (
            "Verify Workbench",
            "verify/",
            "verify workbench osint media geolocation corroboration claim checker tool",
            "Interactive verification workbench for checking claims, coordinates, timestamps, and media provenance.",
        ),
    ]
    return [make_item(t, "Page", u, s, keywords=k) for (t, u, k, s) in pages]


def build_countries() -> tuple[list[dict[str, str]], dict[str, str]]:
    caps = load_json(DATA_DIR / "v1" / "geo" / "afro-eurasia-capitals.geojson")["features"]
    ht_features = load_json(DATA_DIR / "v1" / "geo" / "human-terrain.geojson")["features"]
    ht_by_iso = {f["properties"]["country_iso"]: f["properties"] for f in ht_features}

    regimes = load_json(DATA_DIR / "v1" / "geo" / "country-regimes.json")["countries"]

    admin1_horn: dict[str, list[str]] = defaultdict(list)
    for f in load_json(DATA_DIR / "v1" / "geo" / "admin1-substate-horn.geojson")["features"]:
        p = f["properties"]
        iso = (p.get("country_iso") or "").upper()
        name = clean_text(p.get("name") or p.get("admin1"))
        if iso and name and name.lower() != "contested":
            if name not in admin1_horn[iso]:
                admin1_horn[iso].append(name)

    admin1_ae: dict[str, list[str]] = defaultdict(list)
    for f in load_json(DATA_DIR / "v1" / "geo" / "admin1-afro-eurasia.geojson")["features"]:
        p = f["properties"]
        iso = (p.get("country_iso") or "").upper()
        name = clean_text(p.get("name"))
        if iso and name and name not in admin1_ae[iso]:
            admin1_ae[iso].append(name)

    dossier_dir = PUBLIC_DIR / "publications" / "country-dossiers"
    dossier_isos = {p.stem.upper() for p in dossier_dir.glob("*.html")}

    iso_to_name: dict[str, str] = {}
    records: list[tuple[int, str, dict[str, str]]] = []

    for f in caps:
        p = f["properties"]
        iso = (p.get("country_iso") or "").upper()
        name = clean_text(p.get("name"))
        if not iso or not name:
            continue
        iso_to_name[iso] = name
        capital = clean_text(p.get("capital_name"))
        continent = clean_text(p.get("continent"))
        reg = regimes.get(iso, {})
        has_dossier = iso in dossier_isos

        url = (
            f"publications/country-dossiers/{iso}.html"
            if has_dossier
            else f"map/?r=macro39&iso={iso}"
        )

        kw_parts: list[str] = [iso, capital, continent]
        if iso in COUNTRY_EXTRA_KEYWORDS:
            kw_parts.extend(COUNTRY_EXTRA_KEYWORDS[iso])
        subregions = admin1_horn.get(iso) or admin1_ae.get(iso) or []
        sub_cap = 14 if (iso in ht_by_iso or iso in PRIORITY_ISO_RANK) else 6
        kw_parts.extend(subregions[:sub_cap])
        if reg.get("ruling_party"):
            kw_parts.append(reg["ruling_party"])
        if reg.get("alliances"):
            kw_parts.extend(reg["alliances"][:4])
        if has_dossier:
            kw_parts.append("country dossier baseline")

        s_parts: list[str] = []
        if has_dossier:
            s_parts.append("Country dossier & baseline")
        elif iso in ht_by_iso:
            s_parts.append("Macro-45 country profile")
        else:
            s_parts.append(f"{continent} country profile" if continent else "Country profile")
        if capital:
            s_parts.append(f"Capital: {capital}")
        if iso == "ERI":
            s_parts.append("6 zobas (Maekel, Anseba, Debub, Gash-Barka, SKB, DKB)")
        elif reg.get("pop_m"):
            s_parts.append(f"Pop. ~{reg['pop_m']}M")
        elif subregions:
            s_parts.append(f"{len(subregions)} subregions")

        max_k = 280 if iso in COUNTRY_EXTRA_KEYWORDS else (180 if iso in ht_by_iso else 120)
        item = make_item(
            title=name,
            category="Country",
            url=url,
            summary=" · ".join(s_parts),
            iso=iso,
            keywords=dedup_tokens(kw_parts, max_chars=max_k),
        )
        rank = PRIORITY_ISO_RANK.get(iso, 1000)
        records.append((rank, name.lower(), item))

    records.sort(key=lambda r: (r[0], r[1]))
    return [r[2] for r in records], iso_to_name


def build_maritime(iso_to_name: dict[str, str]) -> list[dict[str, str]]:
    items: list[dict[str, str]] = []

    status_data = load_json(PUBLIC_DIR / "snapshots" / "maritime" / "status.json")
    status_by_id = {p["port_id"]: p for p in status_data.get("ports", [])}
    status_by_geo_name = {
        geo_name: status_by_id[pid]
        for pid, geo_name in STATUS_PORT_MATCH.items()
        if pid in status_by_id
    }
    suez_status = status_by_id.get("PORT-SUEZ", {})

    # 1. All 14 Strategic Chokepoints
    cp_features = load_json(DATA_DIR / "v1" / "geo" / "maritime-chokepoints.geojson")["features"]
    for f in cp_features:
        p = f["properties"]
        raw_name = clean_text(p.get("name"))
        display_name = CHOKEPOINT_TITLE_OVERRIDES.get(raw_name, raw_name)
        iso, extra_k = CHOKEPOINT_META.get(raw_name, ("", "chokepoint strait maritime"))
        risk = clean_text(p.get("risk"))
        oil = clean_text(p.get("oil_lng_share"))
        note = clean_text(p.get("transit_note"))
        threats = clean_text(p.get("threats"))

        s_parts = [f"Strategic chokepoint ({risk} risk)" if risk else "Strategic maritime chokepoint"]
        if raw_name.startswith("Suez") and suez_status.get("status"):
            s_parts[0] = f"Strategic chokepoint ({suez_status['status']})"
        if oil:
            s_parts.append(oil)
        elif note:
            s_parts.append(note)

        kw_parts = [extra_k, risk, "chokepoint maritime"]
        if iso and iso in iso_to_name:
            kw_parts.append(iso_to_name[iso])
        if threats:
            kw_parts.append(threats[:60])

        items.append(
            make_item(
                title=display_name,
                category="Maritime",
                url="maritime/",
                summary=" · ".join(s_parts),
                iso=iso,
                keywords=dedup_tokens(kw_parts, max_chars=200),
            )
        )

    # 2. All Marine Ports (224) and Major Airports (185) from afro-eurasia-ports-airports.geojson
    pa_features = load_json(DATA_DIR / "v1" / "geo" / "afro-eurasia-ports-airports.geojson")["features"]
    monitored_ports: list[dict[str, str]] = []
    other_ports: list[tuple[int, str, dict[str, str]]] = []
    airports: list[tuple[int, str, dict[str, str]]] = []

    seen_names: set[str] = set()
    for f in pa_features:
        p = f["properties"]
        raw_name = clean_text(p.get("name"))
        if not raw_name:
            continue
        nk = norm_key(raw_name)
        if nk in seen_names:
            continue
        seen_names.add(nk)

        display_name = PORT_TITLE_OVERRIDES.get(raw_name, raw_name)
        iso = (p.get("country_iso") or "").upper()
        country = iso_to_name.get(iso, "")
        kind = p.get("kind") or ""
        spec = clean_text(p.get("spec"))
        detail = clean_text(p.get("detail"))
        extra_alias = PORT_EXTRA_ALIASES.get(raw_name, "")

        if kind in ("deepwater_port", "shallow_port"):
            st = status_by_geo_name.get(raw_name)
            kind_lbl = "Deepwater port" if kind == "deepwater_port" else "Regional port"
            s_parts = []
            if st:
                s_parts.append(f"Monitored Red Sea port ({st.get('status', 'Active')})")
                if detail:
                    s_parts.append(detail)
                elif st.get("operator"):
                    s_parts.append(st["operator"])
            else:
                s_parts.append(f"{kind_lbl} ({country})" if country else kind_lbl)
                if spec:
                    s_parts.append(spec)
                if detail:
                    s_parts.append(detail)

            kw_parts = [iso, country, kind_lbl, "port maritime", extra_alias]
            if st and st.get("operator"):
                kw_parts.append(st["operator"])

            rec = make_item(
                title=display_name,
                category="Maritime",
                url="maritime/",
                summary=" · ".join(s_parts),
                iso=iso,
                keywords=dedup_tokens(kw_parts, max_chars=150),
            )
            if st:
                monitored_ports.append(rec)
            else:
                rank = PRIORITY_ISO_RANK.get(iso, 1000)
                other_ports.append((rank, display_name.lower(), rec))
        elif kind == "major_airport":
            s_parts = [f"Major airport ({country})" if country else "Major airport"]
            if spec:
                s_parts.append(spec)
            if detail:
                s_parts.append(detail)
            kw_parts = [iso, country, "airport aviation airlift", extra_alias]
            rec = make_item(
                title=display_name,
                category="Maritime",
                url="map/?dim=economic",
                summary=" · ".join(s_parts),
                iso=iso,
                keywords=dedup_tokens(kw_parts, max_chars=110),
            )
            rank = PRIORITY_ISO_RANK.get(iso, 1000)
            airports.append((rank, display_name.lower(), rec))

    monitored_order = [
        "Massawa Port (Port of Massawa)",
        "Assab Port (Port of Assab)",
        "Port Sudan",
        "Djibouti / Doraleh Port",
        "Jeddah Islamic Port",
        "Aden Port (Port of Aden)",
        "Berbera Port (Port of Berbera)",
        "Mogadishu Port (Port of Mogadishu)",
    ]
    monitored_ports.sort(key=lambda x: monitored_order.index(x["t"]) if x["t"] in monitored_order else 99)
    other_ports.sort(key=lambda r: (r[0], r[1]))
    airports.sort(key=lambda r: (r[0], r[1]))

    items.extend(monitored_ports)
    items.extend(r[2] for r in other_ports)
    items.extend(r[2] for r in airports)
    return items


def build_actors(iso_to_name: dict[str, str]) -> list[dict[str, str]]:
    actor_html_slugs = {p.parent.name for p in (PUBLIC_DIR / "actors").glob("*/index.html")}
    idx_actors = load_json(DATA_DIR / "v1" / "actors" / "index.json")["actors"]
    a45_raw = load_json(DATA_DIR / "v1" / "geo" / "actors-45-expanded.json")["actors"]
    soc_raw = load_json(DATA_DIR / "v1" / "geo" / "soc-actors-afro-eurasia.json")["actors"]
    econ_raw = load_json(DATA_DIR / "v1" / "geo" / "econ-actors-afro-eurasia.json")["actors"]

    a45_by_key: dict[str, dict] = {}
    for a in a45_raw:
        k = a.get("slug") or a.get("id") or ""
        if k:
            a45_by_key[k] = a

    merged_a45_keys: set[str] = set()
    dossier_to_a45: dict[str, dict] = {}
    for a45_key, d_slug in ACTOR45_TO_DOSSIER_SLUG.items():
        if a45_key in a45_by_key:
            dossier_to_a45[d_slug] = a45_by_key[a45_key]
            merged_a45_keys.add(a45_key)

    seen_exact: set[str] = set()
    seen_base_iso: set[tuple[str, str]] = set()

    def mark_seen(name: str, iso: str):
        nk = norm_key(name)
        if nk:
            seen_exact.add(nk)
        bk = base_norm_key(name)
        if bk:
            seen_base_iso.add((bk, iso))

    def is_seen(name: str, iso: str) -> bool:
        nk = norm_key(name)
        if nk in seen_exact:
            return True
        bk = base_norm_key(name)
        if bk and (bk, iso) in seen_base_iso:
            return True
        return False

    tier_dossiers: list[dict[str, str]] = []
    tier_idx_nodossier: list[dict[str, str]] = []

    # Tier 1: All 64 Deep Actor Dossiers + 4 remaining index.json actors
    for a in idx_actors:
        slug = a["slug"]
        has_html = slug in actor_html_slugs
        name = clean_text(a["canonical_name"])
        acronyms = [clean_text(x) for x in (a.get("acronyms") or []) if clean_text(x)]
        iso = (a.get("primary_country_iso") or "").upper()
        country = iso_to_name.get(iso, "")
        atype = humanize_code(a.get("actor_type"))
        admin_note = clean_text(a.get("administration_note"))

        extra = dossier_to_a45.get(slug, {})
        summary = clean_text(extra.get("summary"))
        if not summary:
            summary_parts = [p for p in [atype, admin_note or country] if p]
            if acronyms:
                summary_parts.append(f"({', '.join(acronyms[:3])})")
            summary = " · ".join(summary_parts) + " · Verified RSI actor dossier."

        primary_acr = acronyms[0] if acronyms else ""
        title = DOSSIER_TITLE_OVERRIDES.get(slug) or format_actor_title(name, primary_acr)

        kw_parts: list[str] = []
        kw_parts.extend(acronyms)
        if extra.get("acronym"):
            kw_parts.append(extra["acronym"])
        if slug in ("afnm", "fano-militias"):
            kw_parts.extend(["Fano", "Amhara Fano", "AFNM"])
        elif slug == "ansar-allah-houthis":
            kw_parts.extend(["Houthis", "Houthi", "Ansar Allah", "Yemen"])
        elif slug == "edf":
            kw_parts.extend(["EDF", "Eritrea", "Eritrean Defense Forces", "Eritrean Defence Forces", "Asmara"])
        elif slug == "ola":
            kw_parts.extend(["OLA", "WBO", "Oromo Liberation Army", "Oromia"])
        kw_parts.extend([iso, country, atype, admin_note, slug.replace("-", " ")])

        url = f"actors/{slug}/index.html" if has_html else "actors/#afro-eurasia-directory"
        item = make_item(
            title=title,
            category="Actor",
            url=url,
            summary=summary,
            iso=iso,
            keywords=dedup_tokens(kw_parts, max_chars=180),
        )

        mark_seen(name, iso)
        mark_seen(title, iso)
        if extra.get("name"):
            mark_seen(extra["name"], (extra.get("hq_country_iso") or iso).upper())

        if has_html:
            tier_dossiers.append(item)
        else:
            tier_idx_nodossier.append(item)

    flagship_slug_order = [
        "edf", "endf", "tdf", "afnm", "fano-militias", "ola", "saf", "rsf",
        "splm-io", "splm-n-al-hilu", "ansar-allah-houthis", "al-shabaab",
        "sna", "eaf", "saudi-armed-forces", "fad-djibouti", "sspdf", "kdf", "updf",
    ]
    slug_by_url = {f"actors/{s}/index.html": i for i, s in enumerate(flagship_slug_order)}
    tier_dossiers.sort(key=lambda x: (slug_by_url.get(x["u"], 500), x["t"].lower()))

    # Tier 2: Remaining actors-45-expanded, ordered military -> political -> sociological -> economic
    dim_rank = {"military": 0, "political": 1, "sociological": 2, "economic": 3}
    tier_45: list[tuple[int, int, str, dict[str, str]]] = []
    for a in a45_raw:
        key = a.get("slug") or a.get("id") or ""
        if key in merged_a45_keys:
            continue
        name = clean_text(a.get("name"))
        if not name:
            continue
        iso = (a.get("hq_country_iso") or a.get("country_iso") or "").upper()
        if is_seen(name, iso):
            continue
        mark_seen(name, iso)

        acr = clean_text(a.get("acronym"))
        country = iso_to_name.get(iso, "")
        dim = (a.get("domain") or a.get("dim") or "economic").lower()
        cat = humanize_code(a.get("category") or a.get("sub_type"))
        region = clean_text(a.get("region"))
        summary = clean_text(a.get("summary")) or f"{cat} · {country or region}"
        title = format_actor_title(name, acr)

        kw_parts = [acr, iso, country, dim, cat, region]
        low = name.lower()
        if "irgc" in low or "revolutionary guard" in low:
            kw_parts.extend(["IRGC", "Iran", "Pasdaran"])
        if "israel defense forces" in low or "idf" in low:
            kw_parts.extend(["IDF", "Israel"])
        if "hezbollah" in low:
            kw_parts.extend(["Hezbollah", "Hizballah"])
        if "syrian democratic forces" in low:
            kw_parts.extend(["SDF", "Syria"])

        item = make_item(
            title=title,
            category="Actor",
            url="actors/#afro-eurasia-directory",
            summary=summary,
            iso=iso,
            keywords=dedup_tokens(kw_parts, max_chars=140),
        )
        high_profile = 0 if any(x in (low + " " + acr.lower()) for x in ("irgc", "idf", "hezbollah", "sdf", "hamas", "pkk", "rsadf", "wagner", "africa corps")) else 1
        tier_45.append((dim_rank.get(dim, 4), high_profile, name.lower(), item))

    tier_45.sort(key=lambda r: (r[0], r[1], r[2]))

    # Tier 3: Sociological & Humanitarian actors (deduplicated against Tiers 1 & 2)
    tier_soc: list[dict[str, str]] = []
    for a in soc_raw:
        name = clean_text(a.get("name"))
        if not name:
            continue
        iso = (a.get("hq_country_iso") or a.get("country_iso") or "").upper()
        if is_seen(name, iso):
            continue
        mark_seen(name, iso)

        acr = clean_text(a.get("acronym"))
        country = iso_to_name.get(iso, "")
        cat = humanize_code(a.get("category"))
        region = clean_text(a.get("region"))
        summary = clean_text(a.get("mandate") or a.get("summary")) or f"{cat} · {region or country}"
        title = format_actor_title(name, acr)

        kw_parts = [acr, iso, country, "sociological humanitarian", cat, region]
        tier_soc.append(
            make_item(
                title=title,
                category="Actor",
                url="actors/#afro-eurasia-directory",
                summary=summary,
                iso=iso,
                keywords=dedup_tokens(kw_parts, max_chars=110),
            )
        )

    # Tier 4: Economic & Trade Actors across 148 countries (deduplicated against Tiers 1–3)
    tier_econ: list[tuple[int, str, dict[str, str]]] = []
    for a in econ_raw:
        name = clean_text(a.get("name"))
        if not name:
            continue
        iso = (a.get("country_iso") or "").upper()
        if is_seen(name, iso):
            continue
        mark_seen(name, iso)

        country = iso_to_name.get(iso, "")
        sector = humanize_code(a.get("sector"))
        hq_city = clean_text(a.get("hq_city"))

        loc = ", ".join(x for x in [hq_city, country] if x and x.lower() != (country.lower() if x == hq_city else ""))
        if not loc:
            loc = country or hq_city
        summary = f"{sector} · {loc}" if loc else sector

        kw_parts = [iso, country, hq_city, sector]
        rec = make_item(
            title=name,
            category="Actor",
            url="actors/#afro-eurasia-directory",
            summary=summary,
            iso=iso,
            keywords=dedup_tokens(kw_parts, max_chars=75),
        )
        tier_econ.append((PRIORITY_ISO_RANK.get(iso, 1000), name.lower(), rec))

    tier_econ.sort(key=lambda r: (r[0], r[1]))

    return (
        tier_dossiers
        + tier_idx_nodossier
        + [r[3] for r in tier_45]
        + tier_soc
        + [r[2] for r in tier_econ]
    )


def build_weapons(iso_to_name: dict[str, str]) -> list[dict[str, str]]:
    data = load_json(DATA_DIR / "v1" / "geo" / "missile-systems.json")
    items: list[tuple[int, str, dict[str, str]]] = []
    for w in data.get("systems", []):
        name = clean_text(w.get("name"))
        if not name:
            continue
        iso = (w.get("origin_iso") or "").upper()
        origin = clean_text(w.get("origin_name")) or iso_to_name.get(iso, "")
        cat = clean_text(w.get("category"))
        group = humanize_code(w.get("weapon_group"))
        rng = w.get("range_km")
        launch = clean_text(w.get("launch_mode"))
        status = clean_text(w.get("status"))

        s_parts = [x for x in [cat or group, origin] if x]
        if rng is not None:
            s_parts.append(f"Range {rng:,} km" if isinstance(rng, int) else f"Range {rng} km")
        if launch:
            s_parts.append(f"{launch} launch")

        kw_parts = [iso, origin, cat, group, launch, status, "weapon missile"]
        low = name.lower()
        boost = 0 if any(x in low for x in ("shahed", "fattah", "shahab", "burkan", "kalibr", "s-400", "bayraktar", "patriot", "tomahawk", "iskander", "samad", "toufan", "qiam")) else 1
        rec = make_item(
            title=name,
            category="Weapon",
            url="map/?dim=military",
            summary=" · ".join(s_parts),
            iso=iso,
            keywords=dedup_tokens(kw_parts, max_chars=120),
        )
        items.append((boost, name.lower(), rec))

    items.sort(key=lambda r: (r[0], r[1]))
    return [r[2] for r in items]


def extract_html_meta(path: pathlib.Path) -> tuple[str, str]:
    txt = path.read_text(encoding="utf-8", errors="ignore")
    h1 = re.search(r"<h1[^>]*>(.*?)</h1>", txt, re.S | re.I)
    title_tag = re.search(r"<title>(.*?)</title>", txt, re.S | re.I)
    lead = re.search(r'<p[^>]*class=["\'][^"\']*lead[^"\']*["\'][^>]*>(.*?)</p>', txt, re.S | re.I)
    title = clean_text(h1.group(1) if h1 else (title_tag.group(1) if title_tag else path.stem))
    title = re.sub(r"\s*\|\s*Red Sea Intelligence\s*$", "", title)
    summary = clean_text(lead.group(1)) if lead else ""
    return title, summary


def build_reports_and_exhibits() -> list[dict[str, str]]:
    items: list[dict[str, str]] = []
    seen_urls: set[str] = set()

    def add(title: str, url: str, summary: str, keywords: str, iso: str = ""):
        if url in seen_urls:
            return
        seen_urls.add(url)
        items.append(make_item(title, "Report", url, summary, iso=iso, keywords=keywords))

    for p in sorted((PUBLIC_DIR / "reports").glob("*/index.html")):
        if p.parent.name == "references":
            continue
        rel = p.relative_to(PUBLIC_DIR).as_posix()
        title, lead = extract_html_meta(p)
        add(
            title=title,
            url=rel,
            summary=lead or "Red Sea Intelligence flagship working paper and baseline analysis.",
            keywords=f"report working paper monograph {p.parent.name.replace('-', ' ')}",
        )

    for p in sorted((PUBLIC_DIR / "publications" / "monographs").glob("*.html")):
        rel = p.relative_to(PUBLIC_DIR).as_posix()
        title, lead = extract_html_meta(p)
        code = p.stem
        add(
            title=f"{code}: {title}" if code.lower() not in title.lower() else title,
            url=rel,
            summary=lead or f"RSI published monograph {code}.",
            keywords=f"monograph working paper report {code}",
        )

    pdf_meta = {
        "RSI-Founding Charter & Editorial Policy.pdf": (
            "Founding Charter & Editorial Policy (PDF)",
            "charter pdf governance editorial policy one-somalia",
            "Downloadable Founding Charter and editorial governance policy of Red Sea Intelligence.",
        ),
        "RSI-Red Sea Chokepoint & Littoral Port Vulnerability Baseline.pdf": (
            "WP-2026-01: Red Sea Chokepoint & Littoral Port Vulnerability Baseline (PDF)",
            "wp-2026-01 pdf chokepoint maritime port vulnerability red sea bab al-mandab suez",
            "Flagship monograph analyzing Red Sea chokepoint risk, maritime advisories, and littoral port baselines.",
        ),
        "RSI-Horn of Africa & Red Sea Military Airlift Telemetry.pdf": (
            "WP-2026-02: Horn of Africa & Red Sea Military Airlift Telemetry (PDF)",
            "wp-2026-02 pdf airlift telemetry logistics horn of africa sudan uae libya chad",
            "Flagship monograph documenting cross-border military airlift corridors and ADS-B telemetry.",
        ),
        "RSI-Subsea Cables, Energy Terminals & Critical Maritime Infrastructure.pdf": (
            "WP-2026-03: Subsea Cables, Energy Terminals & Critical Maritime Infrastructure (PDF)",
            "wp-2026-03 pdf subsea cables fiber optic energy terminals pipelines red sea",
            "Flagship monograph on Red Sea subsea fiber-optic corridors, energy terminals, and repair timelines.",
        ),
        "RSI-Information Operations, GNSS Spoofing & Synthetic Media in the Red Sea Theater.pdf": (
            "WP-2026-04: Information Operations, GNSS Spoofing & Synthetic Media (PDF)",
            "wp-2026-04 pdf gnss spoofing jamming synthetic media disinformation verification",
            "Flagship monograph on GNSS interference, synthetic imagery verification, and OSINT debunking.",
        ),
        "RSI-Forced Displacement, Humanitarian Corridors & Conflict Spillover.pdf": (
            "WP-2026-05: Forced Displacement, Humanitarian Corridors & Conflict Spillover (PDF)",
            "wp-2026-05 pdf displacement refugees idp humanitarian corridors sudan horn of africa",
            "Flagship monograph examining forced displacement, aid access bottlenecks, and regional conflict spillover.",
        ),
    }
    for p in sorted((PUBLIC_DIR / "reports").glob("*.pdf")):
        encoded_name = urllib.parse.quote(p.name)
        rel = f"reports/{encoded_name}"
        t, k, s = pdf_meta.get(
            p.name,
            (p.stem, f"pdf report {p.stem}", "Red Sea Intelligence published PDF report."),
        )
        add(title=t, url=rel, summary=s, keywords=k)

    for p in sorted((PUBLIC_DIR / "exhibits").glob("*/index.html")):
        rel = p.relative_to(PUBLIC_DIR).as_posix()
        title, lead = extract_html_meta(p)
        add(
            title=f"Forensic Exhibit: {title}",
            url=rel,
            summary=lead or "Forensic satellite imagery exhibit.",
            keywords=f"exhibit forensic satellite sentinel-2 {p.parent.name} suez canal egypt",
            iso="EGY" if p.parent.name == "suez" else "",
        )

    ref06 = PUBLIC_DIR / "reports" / "references" / "ref-06.html"
    if ref06.exists():
        t, lead = extract_html_meta(ref06)
        add(
            title=f"Reference Chronology: {t}",
            url="reports/references/ref-06.html",
            summary=lead or "Historical chronology of Djibouti, Goba'ad, Rahaito, and Tadjurah.",
            keywords="reference history djibouti rahaito tadjurah red sea",
            iso="DJI",
        )

    press_docs = [
        ("press/fact-sheet-v1.3.html", "Red Sea Intelligence Fact Sheet (v1.3)", "press fact sheet media kit metrics overview", "Public platform fact sheet summarizing data architecture, theaters, and verification methodology."),
        ("press/fact-sheet-v1.3.pdf", "Red Sea Intelligence Fact Sheet v1.3 (PDF)", "press fact sheet pdf media kit download", "Printable PDF fact sheet for journalists, analysts, and institutional partners."),
        ("press/HarborInk-Desk-Reference.pdf", "HarborInk Desk Reference (PDF)", "harborink design system typography editorial reference pdf", "HarborInk visual identity and cartographic editorial desk reference."),
        ("press/RedSeaIntelligence-HarborInk-Standards.pdf", "HarborInk Editorial & Cartographic Standards (PDF)", "harborink standards press styleguide pdf", "Full HarborInk design, typography, and cartographic publishing standards."),
    ]
    for rel, t, k, s in press_docs:
        if (PUBLIC_DIR / rel).exists():
            add(title=t, url=rel, summary=s, keywords=k)

    return items


def build_events(iso_to_name: dict[str, str]) -> list[dict[str, str]]:
    items: list[dict[str, str]] = []

    for p in sorted((PUBLIC_DIR / "events").glob("*/index.html")):
        rel = p.relative_to(PUBLIC_DIR).as_posix()
        title, lead = extract_html_meta(p)
        rec_id = p.parent.name
        items.append(
            make_item(
                title=title,
                category="Event",
                url=rel,
                summary=lead or f"Verified event record {rec_id}.",
                iso="ETH" if "tigray" in title.lower() else "",
                keywords=f"event {rec_id} tigray ethiopia african union",
            )
        )

    ev_features = load_json(PUBLIC_DIR / "snapshots" / "events.geojson").get("features", [])
    for f in ev_features:
        p = f.get("properties", {})
        rec_id = clean_text(p.get("record_id"))
        iso = (p.get("country_iso") or "").upper()
        country = iso_to_name.get(iso, "")
        loc = clean_text(p.get("location_name"))
        admin1 = clean_text(p.get("admin1"))
        date = clean_text(p.get("event_date_utc"))
        summary = clean_text(p.get("summary"))
        cat = humanize_code(p.get("event_category"))

        title = trunc(summary, 90) if summary else f"{loc} ({date})"
        sub = f"{date} · {loc}" + (f", {country}" if country else "") + (f" · {cat}" if cat else "")
        kw_parts = [rec_id, iso, country, admin1, loc, cat, date, "event"]
        items.append(
            make_item(
                title=title,
                category="Event",
                url="events/",
                summary=sub,
                iso=iso,
                keywords=dedup_tokens(kw_parts, max_chars=140),
            )
        )

    return items


def build_corridors(iso_to_name: dict[str, str]) -> list[dict[str, str]]:
    items: list[dict[str, str]] = []
    seen: set[str] = set()

    arcs = load_json(PUBLIC_DIR / "snapshots" / "corridors" / "arcs.geojson").get("features", [])
    for f in arcs:
        p = f.get("properties", {})
        name = clean_text(p.get("name"))
        if not name or norm_key(name) in seen:
            continue
        seen.add(norm_key(name))
        mode = clean_text(p.get("mode"))
        detail = clean_text(p.get("detail"))
        items.append(
            make_item(
                title=name,
                category="Corridor",
                url="map/?dim=military",
                summary=detail or f"Documented {mode} transport corridor.",
                keywords=dedup_tokens([mode, "corridor airlift logistics telemetry"], max_chars=100),
            )
        )

    theater_rank = {
        "red_sea_7": 0,
        "horn_11": 1,
        "arabia": 2,
        "levant": 3,
        "nile_valley": 4,
        "north_africa_sahara": 5,
        "macro_45": 6,
        "afro_eurasia": 7,
    }
    c45 = load_json(DATA_DIR / "v1" / "geo" / "corridors-45-expanded.geojson").get("features", [])
    ranked: list[tuple[int, str, dict[str, str]]] = []
    for f in c45:
        p = f.get("properties", {})
        name = clean_text(p.get("name"))
        if not name or norm_key(name) in seen:
            continue
        seen.add(norm_key(name))

        dim = (p.get("dim") or p.get("dimension") or "economic").lower()
        if dim not in ("military", "economic", "political", "sociological"):
            dim = "economic"
        theater = p.get("theater") or ""
        region = clean_text(p.get("region"))
        sub_type = humanize_code(p.get("sub_type"))
        countries = [c.upper() for c in (p.get("countries_iso") or []) if isinstance(c, str) and len(c) == 3]
        primary_iso = countries[0] if countries else ""
        c_names = [iso_to_name.get(c, c) for c in countries[:4]]
        detail = clean_text(p.get("detail")) or f"{sub_type} corridor ({region})"
        nodes = [clean_text(n) for n in (p.get("key_nodes") or [])[:4]]

        kw_parts = countries[:4] + c_names[:3] + [dim, sub_type, region] + nodes[:3]
        rec = make_item(
            title=name,
            category="Corridor",
            url=f"map/?dim={dim}",
            summary=detail,
            iso=primary_iso,
            keywords=dedup_tokens(kw_parts, max_chars=110),
        )
        ranked.append((theater_rank.get(theater, 8), name.lower(), rec))

    ranked.sort(key=lambda r: (r[0], r[1]))
    # Keep top 220 strategic corridors (covers 100% of red_sea_7, horn_11, arabia, levant, nile_valley + top macro corridors)
    items.extend(r[2] for r in ranked[:220])
    return items


def validate_urls(items: list[dict[str, str]]) -> list[str]:
    broken: list[str] = []
    for item in items:
        u = item["u"]
        base = u.split("#", 1)[0].split("?", 1)[0]
        base_decoded = urllib.parse.unquote(base)
        if not base_decoded:
            target = PUBLIC_DIR / "index.html"
        elif base_decoded.endswith("/"):
            target = PUBLIC_DIR / base_decoded / "index.html"
        else:
            target = PUBLIC_DIR / base_decoded
        if not target.is_file():
            broken.append(f"{item['c']} | {item['t']} -> {u} (missing {target.relative_to(ROOT)})")
    return broken


def main() -> int:
    pages = build_core_pages()
    countries, iso_to_name = build_countries()
    maritime = build_maritime(iso_to_name)
    actors = build_actors(iso_to_name)
    weapons = build_weapons(iso_to_name)
    reports = build_reports_and_exhibits()
    events = build_events(iso_to_name)
    corridors = build_corridors(iso_to_name)

    items = (
        pages
        + countries
        + maritime
        + actors
        + weapons
        + reports
        + events
        + corridors
    )

    broken = validate_urls(items)
    if broken:
        print(f"ERROR: {len(broken)} broken URLs detected:", file=sys.stderr)
        for b in broken[:20]:
            print("  ", b, file=sys.stderr)
        return 1

    payload = {
        "as_of": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "count": len(items),
        "items": items,
    }

    encoded = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")

    OUT_SNAPSHOTS.parent.mkdir(parents=True, exist_ok=True)
    OUT_PUBLIC.parent.mkdir(parents=True, exist_ok=True)
    OUT_SNAPSHOTS.write_bytes(encoded)
    OUT_PUBLIC.write_bytes(encoded)

    counts = Counter(x["c"] for x in items)
    print(f"Built search-index.json: {len(items)} items, {len(encoded):,} bytes ({len(encoded)/1024:.1f} KB)")
    for cat in ["Page", "Country", "Actor", "Maritime", "Weapon", "Report", "Event", "Corridor"]:
        print(f"  {cat:10s}: {counts[cat]}")
    if len(encoded) > 650 * 1024:
        print(f"WARNING: size {len(encoded):,} exceeds 650 KB target!", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
