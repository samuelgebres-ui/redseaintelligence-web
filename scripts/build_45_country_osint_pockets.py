#!/usr/bin/env python3
"""
Deterministic Builder: Berkeley-Protocol-Compliant 45-Country Attributed OSINT Operational Pockets
(data/v1/geo/osint-pockets-45.geojson).

Covers ALL 44 non-Eritrea states in the 45-country macro arc with 240+ real sub-national
Admin-1, Admin-2, and Admin-3 polygons derived exclusively from:
  - ../Red Sea Intelligence Website/data/v1/geo/admin1-substate-horn.geojson (42 non-ERI states)
  - scripts/geo/admin1-substate-horn.west.geojson (BEN, TGO — Natural Earth 1:10m Admin-1)
  - ../Red Sea Intelligence Website/data/v1/geo/eth-woredas-admin3.geojson (ETH Admin-3 woredas)
  - ../Red Sea Intelligence Website/data/v1/geo/priority-subunits.geojson (Admin-2 flashpoint zones)

ZERO synthetic circles, rectangles, or bounding boxes.
STRICT SOVEREIGNTY INVARIANT: 0 non-EDF pockets inside Eritrea (ISO: ERI).
STRICT ONE-SOMALIA INVARIANT: All Somalia pockets strictly carry country_iso == "SOM".
STRICT BERKELEY PROTOCOL: Every feature carries corroboration_status="single_source_unverified",
counts_in_totals=False, badge="Attributed OSINT — Treat With Caution", and high-contrast
amber/orange/crimson styling distinct from baseline fills.
Output constrained to < 2.2 MB with 3-decimal coordinates.
"""
import json
import math
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
PREFETCH_ROOT = ROOT.parent / "Red Sea Intelligence Website"
ADMIN1_PATH = PREFETCH_ROOT / "data/v1/geo/admin1-substate-horn.geojson"
ADMIN1_WEST_PATH = ROOT / "scripts/geo/admin1-substate-horn.west.geojson"
ETH_WOREDAS_PATH = PREFETCH_ROOT / "data/v1/geo/eth-woredas-admin3.geojson"
PRIORITY_SUBUNITS_PATH = PREFETCH_ROOT / "data/v1/geo/priority-subunits.geojson"
OUT = ROOT / "data/v1/geo/osint-pockets-45.geojson"

AS_OF = "2027-01-01T00:00:00Z"
BADGE = "Attributed OSINT — Treat With Caution"
MAX_BYTES = int(2.2 * 1024 * 1024)

# High-contrast OSINT amber / orange / crimson palette distinct from baseline fills
COL_AMBER = "#F59E0B"       # Border friction / territorial claim / proxy influence
COL_GOLD = "#D97706"        # Autonomous / irregular security / ethnic-militia claim
COL_ORANGE = "#F97316"      # Insurgent transit / cross-border spillover / militia claim
COL_BLAZE = "#EA580C"       # Active militant claim / proxy rocket-UAV corridor
COL_SIGNAL_RED = "#EF4444"  # Active kinetic frontline / unverified offensive claim
COL_CRIMSON = "#DC2626"     # Entrenched insurgent / rival armed faction claim
COL_ROSE = "#E11D48"        # Maritime / chokepoint / airspace / UAV flashpoint claim

ALLOWED_OSINT_COLORS = {
    COL_AMBER,
    COL_GOLD,
    COL_ORANGE,
    COL_BLAZE,
    COL_SIGNAL_RED,
    COL_CRIMSON,
    COL_ROSE,
}


def slugify(text):
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s or "zone"


def round_coords(coords, ndigits=3):
    if not coords:
        return coords
    if isinstance(coords[0], (int, float)):
        return [round(coords[0], ndigits), round(coords[1], ndigits)]
    return [round_coords(c, ndigits) for c in coords]


def simplify_ring(ring, min_step=0.014):
    """Vertex decimation + duplicate removal preserving real sub-national boundaries."""
    if len(ring) <= 6:
        if len(ring) >= 3 and ring[0] != ring[-1]:
            return ring + [ring[0]]
        return ring
    out = [ring[0]]
    lx, ly = ring[0][0], ring[0][1]
    for pt in ring[1:-1]:
        if abs(pt[0] - lx) >= min_step or abs(pt[1] - ly) >= min_step:
            if pt != out[-1]:
                out.append(pt)
                lx, ly = pt[0], pt[1]
    if ring[-1] != out[-1]:
        out.append(ring[-1])
    if out[0] != out[-1]:
        out.append(out[0])
    if len(out) < 4:
        # Preserve original rounded ring with closure
        dedup = []
        for pt in ring:
            if not dedup or dedup[-1] != pt:
                dedup.append(pt)
        if dedup and dedup[0] != dedup[-1]:
            dedup.append(dedup[0])
        return dedup if len(dedup) >= 4 else ring
    return out


def clean_geometry(geom, ndigits=3, min_step=0.014):
    gtype = geom["type"]
    if gtype == "Polygon":
        rings = [simplify_ring(round_coords(r, ndigits), min_step) for r in geom["coordinates"]]
        return {"type": "Polygon", "coordinates": rings}
    if gtype == "MultiPolygon":
        polys = [
            [simplify_ring(round_coords(r, ndigits), min_step) for r in poly]
            for poly in geom["coordinates"]
        ]
        return {"type": "MultiPolygon", "coordinates": polys}
    raise ValueError(f"Unsupported geometry type: {gtype}")


def approx_area_km2(geom):
    def ring_area(ring):
        if len(ring) < 3:
            return 0.0
        avg_lat = sum(pt[1] for pt in ring) / len(ring)
        cos_lat = math.cos(math.radians(avg_lat))
        area = 0.0
        for i in range(len(ring) - 1):
            x1, y1 = ring[i][0] * 111.32 * cos_lat, ring[i][1] * 110.574
            x2, y2 = ring[i + 1][0] * 111.32 * cos_lat, ring[i + 1][1] * 110.574
            area += x1 * y2 - x2 * y1
        return abs(area) * 0.5

    t = geom.get("type")
    if t == "Polygon":
        c = geom["coordinates"]
        return max(0.0, ring_area(c[0]) - sum(ring_area(h) for h in c[1:]))
    if t == "MultiPolygon":
        return sum(max(0.0, ring_area(p[0]) - sum(ring_area(h) for h in p[1:])) for p in geom["coordinates"] if p)
    return 0.0


def merge_geoms_to_multipolygon(geoms, ndigits=3, min_step=0.016):
    polys = []
    for g in geoms:
        cg = clean_geometry(g, ndigits=ndigits, min_step=min_step)
        if cg["type"] == "Polygon":
            polys.append(cg["coordinates"])
        elif cg["type"] == "MultiPolygon":
            polys.extend(cg["coordinates"])
    if len(polys) == 1:
        return {"type": "Polygon", "coordinates": polys[0]}
    return {"type": "MultiPolygon", "coordinates": polys}


def make_feature(
    *,
    pocket_id,
    name,
    country_iso,
    faction,
    faction_code,
    theater,
    color,
    source_attribution,
    summary,
    geometry,
    geometry_source,
    sub_units_count=1,
):
    assert country_iso != "ERI", "SOVEREIGNTY VIOLATION: Non-EDF pocket attempted inside Eritrea (ERI)!"
    assert color in ALLOWED_OSINT_COLORS, f"Color {color} is not in high-contrast OSINT amber/orange/crimson palette!"
    area = round(approx_area_km2(geometry), 1)
    return {
        "type": "Feature",
        "properties": {
            "pocket_id": pocket_id,
            "name": name,
            "country_iso": country_iso,
            "faction": faction,
            "actor_label": faction,
            "faction_code": faction_code,
            "theater": theater,
            "color": color,
            "corroboration_status": "single_source_unverified",
            "counts_in_totals": False,
            "badge": BADGE,
            "display_badge": BADGE,
            "treat_with_caution": True,
            "layer_tier": "unverified_osint",
            "plotted_on_primary_map": False,
            "source": source_attribution,
            "source_attribution": source_attribution,
            "geometry_source": geometry_source,
            "sub_units_count": sub_units_count,
            "area_km2": area,
            "as_of_utc": AS_OF,
            "summary": summary,
        },
        "geometry": geometry,
    }


# ==============================================================================
# 1. ETHIOPIA (ETH): 20 Real Admin-3 Woreda Operational Pockets (strictly in ETH)
# Tuple: (pocket_id, name, [(adm1, {adm2,...}), ...], faction, fcode, color, source, summary)
# ==============================================================================
ETH_WOREDA_POCKETS = [
    (
        "eth-fano-gojjam",
        "Amhara — Gojjam Operational Pocket (East/West/North Gojjam & Awi)",
        [("Amhara", {"East Gojam", "West Gojam", "North Gojam", "Awi"})],
        "AFNM / Fano",
        "ETH-AFNM-FANO",
        COL_CRIMSON,
        "Attributed OSINT (ACLED / Regional Open-Source Reporting)",
        "Attributed OSINT rural and highway operational claims of AFNM / Fano units across Gojjam and Awi zones.",
    ),
    (
        "eth-fano-gondar",
        "Amhara — Gondar Operational Pocket (Central/North/South/West Gondar)",
        [("Amhara", {"Central Gondar", "North Gondar", "South Gondar", "West Gondar"})],
        "AFNM / Fano",
        "ETH-AFNM-FANO",
        COL_CRIMSON,
        "Attributed OSINT (ACLED / Regional Open-Source Reporting)",
        "Attributed OSINT operational presence claims of AFNM / Fano formations across Gondar highland and borderland woredas.",
    ),
    (
        "eth-fano-wollo",
        "Amhara — Wollo & Wag Hamra Pocket (North/South Wollo & Wag Hamra)",
        [("Amhara", {"North Wello", "South Wello", "Wag Hamra"})],
        "AFNM / Fano",
        "ETH-AFNM-FANO",
        COL_CRIMSON,
        "Attributed OSINT (ACLED / Regional Open-Source Reporting)",
        "Attributed OSINT operational claims of AFNM / Fano elements along eastern Amhara highland corridors.",
    ),
    (
        "eth-fano-shewa",
        "Amhara — North Shewa & Kemise Contested Corridor",
        [("Amhara", {"North Shewa (AM)", "Oromo Nationality Administration"})],
        "AFNM / Fano",
        "ETH-AFNM-FANO",
        COL_SIGNAL_RED,
        "Attributed OSINT (ACLED / Regional Open-Source Reporting)",
        "Attributed OSINT operational claims of AFNM / Fano units and highway friction in North Shewa (Amhara) north of the capital corridor.",
    ),
    (
        "eth-tdf-central-east",
        "Tigray — Central, Eastern & Mekelle Zone",
        [("Tigray", {"Central", "Eastern", "Mekelle"})],
        "TDF / TPLF",
        "ETH-TDF-TPLF",
        COL_GOLD,
        "Attributed OSINT (Regional Open-Source Reporting)",
        "Attributed OSINT territorial administration and security presence claims of TDF / TPLF structures across Central and Eastern Tigray.",
    ),
    (
        "eth-tdf-northwest",
        "Tigray — North Western Zone (Shire–Sheraro Belt)",
        [("Tigray", {"North Western"})],
        "TDF / TPLF",
        "ETH-TDF-TPLF",
        COL_GOLD,
        "Attributed OSINT (Regional Open-Source Reporting)",
        "Attributed OSINT operational zone of TDF / TPLF units across North Western Tigray along the Shire–Sheraro belt.",
    ),
    (
        "eth-tdf-south",
        "Tigray — Southern & South Eastern Zone",
        [("Tigray", {"Southern", "South Eastern"})],
        "TDF / TPLF",
        "ETH-TDF-TPLF",
        COL_GOLD,
        "Attributed OSINT (Regional Open-Source Reporting)",
        "Attributed OSINT operational presence and boundary-friction claims in Southern and South Eastern Tigray.",
    ),
    (
        "eth-ola-wellega",
        "Oromia — West Oromia / Wellega Pocket",
        [("Oromia", {"West Wellega", "Kelem Wellega", "East Wellega", "Horo Gudru Wellega"})],
        "OLA (Oromo Liberation Army)",
        "ETH-OLA",
        COL_BLAZE,
        "Attributed OSINT (ACLED / Regional Open-Source Reporting)",
        "Attributed OSINT insurgent operational claims of OLA across the four Wellega zones of western Oromia.",
    ),
    (
        "eth-ola-shewa",
        "Oromia — West & North Shewa Contested Pocket",
        [("Oromia", {"West Shewa", "North Shewa (OR)", "South West Shewa"})],
        "OLA (Oromo Liberation Army)",
        "ETH-OLA",
        COL_BLAZE,
        "Attributed OSINT (ACLED / Regional Open-Source Reporting)",
        "Attributed OSINT rural operational claims of OLA in West, North, and South West Shewa zones.",
    ),
    (
        "eth-ola-guji-borena",
        "Oromia — South Oromia (Guji & Borena Pocket)",
        [("Oromia", {"Guji", "West Guji", "Borena", "East Borena"})],
        "OLA (Oromo Liberation Army)",
        "ETH-OLA",
        COL_BLAZE,
        "Attributed OSINT (ACLED / Regional Open-Source Reporting)",
        "Attributed OSINT southern command claims of OLA across Guji, West Guji, and Borena pastoral corridors.",
    ),
    (
        "eth-ola-hararge-bale",
        "Oromia — East Hararge, West Hararge & East Bale Rural Claims",
        [("Oromia", {"East Hararge", "West Hararge", "East Bale"})],
        "OLA / Eastern Oromia Claims",
        "ETH-OLA-EAST",
        COL_ORANGE,
        "Attributed OSINT (ACLED / Horn Open-Source Monitoring)",
        "Unverified attributed OSINT field reports of sporadic OLA mobile cells and rural road interdiction in eastern Oromia.",
    ),
    (
        "eth-ola-ilubabor-bedele",
        "Oromia — Ilu Aba Bora & Buno Bedele Western Spillover Claims",
        [("Oromia", {"Ilu Aba Bora", "Buno Bedele"})],
        "OLA / Western Spillover Claims",
        "ETH-OLA-WEST",
        COL_ORANGE,
        "Attributed OSINT (ACLED / Regional Open-Source Reporting)",
        "Attributed OSINT reports of intermittent insurgent transit and rural spillover south of the Wellega corridor.",
    ),
    (
        "eth-sidama-zone",
        "Sidama — Regional Security Monitoring Zone",
        [("Sidama", {"Central", "Eastern", "Hawassa town Admin", "Northern", "Southern"})],
        "Sidama Regional Security Zone",
        "ETH-SIDAMA",
        COL_AMBER,
        "Attributed OSINT (Sub-National Security Monitoring)",
        "Attributed OSINT sub-national regional security monitoring footprint across Sidama regional state zones.",
    ),
    (
        "eth-hadiya-zone",
        "Central Ethiopia — Hadiya Zone",
        [("Central Ethiopia", {"Hadiya"})],
        "Hadiya Civic-Security Zone",
        "ETH-HADIYA",
        COL_AMBER,
        "Attributed OSINT (Sub-National Security Monitoring)",
        "Attributed OSINT sub-national operational and civic-security monitoring pocket covering Hadiya Zone.",
    ),
    (
        "eth-bplm-assosa",
        "Benishangul-Gumuz — Assosa & Mao-Komo Pocket",
        [("Benishangul-Gumuz", {"Assosa", "Mao-komo Special"})],
        "Benishangul / BPLM",
        "ETH-BPLM",
        COL_ORANGE,
        "Attributed OSINT (ACLED / Borderland Open-Source Reporting)",
        "Attributed OSINT borderland claims associated with BPLM / Benishangul armed factions along the Blue Nile–Sudan frontier.",
    ),
    (
        "eth-gumuz-metekel",
        "Benishangul-Gumuz — Metekel & Kamashi Pocket",
        [("Benishangul-Gumuz", {"Metekel", "Kamashi"})],
        "Gumuz Armed Factions",
        "ETH-GUMUZ",
        COL_ORANGE,
        "Attributed OSINT (ACLED / Borderland Open-Source Reporting)",
        "Attributed OSINT rural pockets of Gumuz armed groups in Metekel and Kamashi near the GERD corridor.",
    ),
    (
        "eth-onlf-somali-borderlands",
        "Somali Region — Ogaden / Eastern Borderlands (Jarar, Korahe, Doolo, Nogob)",
        [("Somali", {"Jarar", "Korahe", "Doolo", "Nogob"})],
        "ONLF / Borderland Presence",
        "ETH-ONLF",
        COL_AMBER,
        "Attributed OSINT (Horn Borderland Open-Source Monitoring)",
        "Attributed OSINT political-security borderland footprint in eastern Somali Region adjacent to central Somalia.",
    ),
    (
        "eth-afar-siti-friction",
        "Afar–Somali Frontier — Siti & Gabi (Zone 3) Highway Friction Belt",
        [("Somali", {"Siti"}), ("Afar", {"Gabi /Zone 3"})],
        "Afar–Issa Border Friction Claims",
        "ETH-AFAR-SITI",
        COL_SIGNAL_RED,
        "Attributed OSINT (ACLED / Djibouti Corridor OSINT)",
        "Attributed OSINT communal-militia friction claims along the Addis–Djibouti railway and highway corridor in Siti and Zone 3.",
    ),
    (
        "eth-arduf-afar-borderlands",
        "Afar — Northern Borderlands (Kilbati / Zone 2 & Fanti / Zone 4)",
        [("Afar", {"Kilbati /Zone 2", "Fanti /Zone 4"})],
        "ARDUF / Afar Borderlands",
        "ETH-ARDUF",
        COL_GOLD,
        "Attributed OSINT (Horn Borderland Open-Source Monitoring)",
        "Attributed OSINT operational borderland monitoring zone for ARDUF / Afar frontier militias in northern Afar (strictly inside ETH).",
    ),
    (
        "eth-gambela-borderland",
        "Gambela — Agnewak, Nuwer & Itang Cross-Border Militia Claims",
        [("Gambela", {"Agnewak", "Nuwer", "Itang Special"})],
        "Gambela Cross-Border Militias",
        "ETH-GAMBELA",
        COL_ORANGE,
        "Attributed OSINT (ACLED / South Sudan Frontier OSINT)",
        "Attributed OSINT communal-armed group and cross-border Murle/Nuer raid claims along the Gambela–South Sudan frontier.",
    ),
]


# ==============================================================================
# 2. PRIORITY ADMIN-2 FLASHPOINT POCKETS (from priority-subunits.geojson)
# Fine-grained Admin-2 claims across DJI, EGY, SAU, SDN, SOM, SSD, YEM
# Tuple: (pocket_id, name, iso, [(parent, {sub_name,...}), ...], faction, fcode, theater, color, source, summary)
# ==============================================================================
PRIORITY_ADMIN2_POCKETS = [
    # --- SUDAN (SDN) Active Frontlines & Flashpoints (6 Admin-2 pockets) ---
    (
        "sdn-adm2-khartoum-tricity",
        "Khartoum — Tri-City Contested Urban Frontline (Khartoum, Bahri, Jebel Awlia)",
        "SDN",
        [("Khartoum", {"Bahri", "Khartoum", "Jebel Awlia", "Sharg An Neel"})],
        "RSF / SAF Contested Urban Frontline",
        "SDN-KRT-CONTESTED",
        "Sudan",
        COL_SIGNAL_RED,
        "Attributed OSINT (ACLED / Conflict Observatory / Sudan War Monitor)",
        "Unverified attributed OSINT field claims of shifting RSF and SAF urban block control across Khartoum, Bahri, and Jebel Awlia.",
    ),
    (
        "sdn-adm2-jazirah-frontline",
        "Aj Jazirah — Wad Madani & Central Corridor Frontline",
        "SDN",
        [("Aj Jazirah", {"Medani Al Kubra", "Al Hasahisa", "Al Kamlin", "Sharg Al Jazirah"})],
        "RSF / SAF Contested Agricultural Belt",
        "SDN-JAZ-CONTESTED",
        "Sudan",
        COL_SIGNAL_RED,
        "Attributed OSINT (ACLED / Sudan Open-Source Reporting)",
        "Attributed OSINT claims of mobile RSF raiding columns and contested SAF counter-offensive pockets across Aj Jazirah.",
    ),
    (
        "sdn-adm2-north-kordofan",
        "North Kordofan — Bara–El Obeid Highway Friction Belt",
        "SDN",
        [("North Kordofan", {"Bara", "Gharb Bara", "Um Rawaba", "Ar Rahad"})],
        "RSF Mobile Frontline Claims",
        "SDN-NK-RSF",
        "Sudan",
        COL_BLAZE,
        "Attributed OSINT (ACLED / Regional OSINT)",
        "Attributed OSINT claims of RSF highway interdiction and encirclement pressure around El Obeid and Um Rawaba.",
    ),
    (
        "sdn-adm2-sennar-dinder",
        "Sennar — Sinja & Dinder Contested Frontier",
        "SDN",
        [("Sennar", {"Sinja", "Ad Dinder", "Sennar"})],
        "RSF / SAF Contested Southern Corridor",
        "SDN-SEN-CONTESTED",
        "Sudan",
        COL_ORANGE,
        "Attributed OSINT (ACLED / Sudan Open-Source Reporting)",
        "Attributed OSINT claims of fluctuating frontline control and cross-river raids along the Blue Nile in Sennar State.",
    ),
    (
        "sdn-adm2-white-nile",
        "White Nile — Al Gitaina & Ad Diwaim Riverine Friction Zone",
        "SDN",
        [("White Nile", {"Al Gitaina", "Ad Diwaim", "Um Rimta"})],
        "RSF Riverine Incursion Claims",
        "SDN-WN-RSF",
        "Sudan",
        COL_ORANGE,
        "Attributed OSINT (ACLED / Sudan Open-Source Reporting)",
        "Attributed OSINT reports of intermittent RSF pressure along the northern White Nile corridor toward Kosti.",
    ),
    (
        "sdn-adm2-redsea-uav",
        "Red Sea — Port Sudan & Sawakin Littoral UAV Alert Zone",
        "SDN",
        [("Red Sea", {"Port Sudan", "Sawakin", "Tawkar"})],
        "Long-Range UAV / Air-Defense Alert",
        "SDN-RS-UAV",
        "Sudan",
        COL_ROSE,
        "Attributed OSINT (Maritime & Aviation OSINT Monitoring)",
        "Attributed OSINT reports of long-range one-way attack UAV probes and air-defense alerts around Port Sudan and Sawakin.",
    ),

    # --- SOUTH SUDAN (SSD) Borderland & Insurgent Claims (3 Admin-2 pockets) ---
    (
        "ssd-adm2-central-equatoria-nas",
        "Central Equatoria — Yei, Morobo & Kajo-keji NAS Claims",
        "SSD",
        [("Central Equatoria", {"Yei", "Morobo", "Kajo-keji", "Lainya"})],
        "NAS (National Salvation Front) Claims",
        "SSD-NAS",
        "South Sudan",
        COL_BLAZE,
        "Attributed OSINT (UNMISS / ACLED)",
        "Attributed OSINT reports of NAS rural ambushes and borderland pockets along the Uganda–DRC frontier in Central Equatoria.",
    ),
    (
        "ssd-adm2-eastern-equatoria",
        "Eastern Equatoria — Kapoeta & Magwi Borderland Friction",
        "SSD",
        [("Eastern Equatoria", {"Kapoeta East", "Kapoeta South", "Magwi"})],
        "Pastoral & Cross-Border Militia Claims",
        "SSD-EEQ-FRICTION",
        "South Sudan",
        COL_AMBER,
        "Attributed OSINT (UNMISS / Regional OSINT)",
        "Attributed OSINT claims of Toposa pastoralist clashes and cross-border friction near the Ilemi Triangle and northern Uganda.",
    ),
    (
        "ssd-adm2-warrap-communal",
        "Warrap — Twic & Tonj Communal Militia Belt",
        "SSD",
        [("Warrap", {"Twic", "Tonj North", "Tonj East", "Tonj South"})],
        "Communal Armed Militia Claims",
        "SSD-WARRAP-MILITIA",
        "South Sudan",
        COL_GOLD,
        "Attributed OSINT (UNMISS / ACLED)",
        "Attributed OSINT reports of recurring sub-national youth militia clashes across Twic and Greater Tonj near Abyei.",
    ),

    # --- SOMALIA (SOM — STRICTLY ISO: SOM) Expanded Admin-2 Flashpoints (3 pockets) ---
    (
        "som-adm2-mudug-coastal",
        "Mudug — Hobyo & Xarardheere Coastal Militant & Piracy Claim Zone",
        "SOM",
        [("Mudug", {"Hobyo", "Xarardheere", "Gaalkacyo"})],
        "Al-Shabaab / Maritime Piracy Cells",
        "SOM-MUDUG-COAST",
        "Horn of Africa",
        COL_ROSE,
        "Attributed OSINT (UKMTO / ACLED / UN Panel)",
        "Attributed OSINT claims of coastal militant remnants and maritime hijack staging sites along southern Mudug (ISO: SOM).",
    ),
    (
        "som-adm2-sool-buffer",
        "Sool — Las Anod & Taleex Contested Frontline Buffer",
        "SOM",
        [("Sool", {"Laas Caanood", "Taleex", "Xudun"})],
        "SSC-Khatumo / Contested Northern Frontline",
        "SOM-SOOL-CONTESTED",
        "Horn of Africa",
        COL_ORANGE,
        "Attributed OSINT (Horn Open-Source Monitoring)",
        "Attributed OSINT claims of standoff positions and intermittent militia skirmishes across Sool (ISO: SOM).",
    ),
    (
        "som-adm2-sanaag-littoral",
        "Sanaag — Ceerigaabo & Laasqoray Littoral Contested Zone",
        "SOM",
        [("Sanaag", {"Ceerigaabo", "Laasqoray"})],
        "Contested Clan-Militia & Maritime Watch",
        "SOM-SANAAG-WATCH",
        "Horn of Africa",
        COL_AMBER,
        "Attributed OSINT (Horn Open-Source Monitoring)",
        "Attributed OSINT reports of contested local militia checkpoints and Gulf of Aden dhow-smuggling lanes in Sanaag (ISO: SOM).",
    ),

    # --- DJIBOUTI (DJI) Bab el-Mandab & Interior Friction Claims (3 Admin-2 pockets) ---
    (
        "dji-adm2-obock-mandab",
        "Obock — Bab el-Mandab Northern Maritime & Border Watch Zone",
        "DJI",
        [("Obock", {"Obock", "Alaili Dada"})],
        "Bab el-Mandab Maritime Flashpoint / FRUD Claims",
        "DJI-OBOCK-MANDAB",
        "Horn of Africa",
        COL_ROSE,
        "Attributed OSINT (UKMTO / Red Sea Maritime OSINT)",
        "Attributed OSINT monitoring zone covering Bab el-Mandab coastal airspace spillover and sporadic northern FRUD-Armé claims.",
    ),
    (
        "dji-adm2-tadjourah-mabla",
        "Tadjourah — Mabla Highlands & Northern Interior Friction",
        "DJI",
        [("Tadjourah", {"Dorra", "Randa", "Adailou"})],
        "FRUD-Armé Highland Claims",
        "DJI-FRUD-MABLA",
        "Horn of Africa",
        COL_AMBER,
        "Attributed OSINT (Regional Horn OSINT)",
        "Unverified attributed OSINT field reports of low-level FRUD-Armé dissident activity in the Mabla and northern Tadjourah uplands.",
    ),
    (
        "dji-adm2-dikhil-alisabieh",
        "Dikhil & Ali Sabieh — Galafi–Ethiopia Rail & Borderland Corridor",
        "DJI",
        [("Dikhill", {"As Eyla", "Yoboki"}), ("Ali Sabieh", {"Ali Sabieh", "Ali Addeh"})],
        "Cross-Border Smuggling & Afar-Issa Spillover Watch",
        "DJI-GALAFI-WATCH",
        "Horn of Africa",
        COL_GOLD,
        "Attributed OSINT (Horn Logistics & Border OSINT)",
        "Attributed OSINT border-security monitoring along the Galafi and Ali Sabieh trade corridors adjacent to Ethiopia's Siti/Afar friction belt.",
    ),

    # --- YEMEN (YEM) Active Frontline & Chokepoint Admin-2 Pockets (3 pockets) ---
    (
        "yem-adm2-marib-frontline",
        "Ma'rib — Sirwah, Harib & Southern Energy Frontline",
        "YEM",
        [("Ma'rib", {"Sirwah", "Al Jubah", "Harib", "Rahabah", "Al Abdiyah"})],
        "Ansar Allah / PLC Contested Frontline",
        "YEM-MARIB-FRONT",
        "Red Sea / Arabia",
        COL_SIGNAL_RED,
        "Attributed OSINT (ACLED / Yemen Frontline OSINT)",
        "Attributed OSINT claims of trench skirmishes, artillery duels, and UAV strikes along the western and southern Ma'rib energy perimeter.",
    ),
    (
        "yem-adm2-taiz-mandab",
        "Ta'iz — Mocha, Dhubab & Bab el-Mandab Frontline",
        "YEM",
        [("Ta'iz", {"Al Makha", "Dhubab", "Mawza'", "Maqbanah", "Al Wazi'yah"})],
        "National Resistance / Chokepoint Flashpoint",
        "YEM-TAIZ-MANDAB",
        "Red Sea / Arabia",
        COL_ROSE,
        "Attributed OSINT (UKMTO / ACLED / Yemen OSINT)",
        "Attributed OSINT claims of littoral drone/USV alerts and frontline exchanges overlooking the Bab el-Mandab strait.",
    ),
    (
        "yem-adm2-maharah-smuggling",
        "Al Maharah — Al Ghaydhah & Hawf Cross-Border Smuggling Corridor",
        "YEM",
        [("Al Maharah", {"Al Ghaydhah", "Hawf", "Shahin", "Qishn"})],
        "Maritime & Overland Arms-Transit Claims",
        "YEM-MAHARAH-TRANSIT",
        "Red Sea / Arabia",
        COL_AMBER,
        "Attributed OSINT (UN Panel / Arabian Sea OSINT)",
        "Attributed OSINT reports alleging dhow-to-overland smuggling lanes linking Arabian Sea landings across Al Maharah.",
    ),

    # --- SAUDI ARABIA (SAU) Border Air-Defense & Maritime Alert Zones (5 Admin-2 pockets) ---
    (
        "sau-adm2-jazan-frontier",
        "Jazan — Southern Frontier Air-Defense & Border Friction Belt",
        "SAU",
        [("Jazan", {"Al Harth", "Al Aridah", "At Tuwal", "Samtah", "Ad Dair", "Fayfa", "Farasan"})],
        "Cross-Border UAV / Artillery Alert Belt",
        "SAU-JAZAN-ALERT",
        "Red Sea / Arabia",
        COL_BLAZE,
        "Attributed OSINT (ACLED / Arabian Peninsula Air-Defense OSINT)",
        "Attributed OSINT reports of southern-border smuggling clashes, cross-border fire incidents, and Farasan Red Sea maritime alerts.",
    ),
    (
        "sau-adm2-najran-frontier",
        "Najran — Cross-Border Rocket & Air-Defense Engagement Belt",
        "SAU",
        [("Najran", {"Najran", "Badr Al Janub", "Khubash", "Sharurah"})],
        "Southern Frontier Airspace & Border Friction",
        "SAU-NAJRAN-ALERT",
        "Red Sea / Arabia",
        COL_ORANGE,
        "Attributed OSINT (ACLED / Regional OSINT)",
        "Attributed OSINT monitoring of cross-border security incidents and air-defense alerts along the Najran–Sa'dah highland frontier.",
    ),
    (
        "sau-adm2-aseer-highlands",
        "Aseer — Abha & Khamis Mushayt Air-Defense Corridor",
        "SAU",
        [("Aseer", {"Abha", "Khamis Mushayt", "Zahran Al Janub", "Sarat Abidah"})],
        "Airspace / Long-Range UAV Threat Corridor",
        "SAU-ASEER-AIR",
        "Red Sea / Arabia",
        COL_AMBER,
        "Attributed OSINT (Regional Aviation & Defense OSINT)",
        "Attributed OSINT tracking of historic and episodic southern highland UAV/missile transit corridors near Abha and Khamis Mushayt.",
    ),
    (
        "sau-adm2-eastern-gulf-energy",
        "Eastern Region — Abqaiq, Ras Tanura & Jubail Energy Airspace Alert",
        "SAU",
        [("Eastern Region", {"Buqayq", "Ras Tannurah", "Dammam", "Al Jubayl", "Al Qatif"})],
        "Persian Gulf Energy Infrastructure Alert Zone",
        "SAU-GULF-ENERGY",
        "Persian Gulf",
        COL_ROSE,
        "Attributed OSINT (Gulf Maritime & Energy Security OSINT)",
        "Attributed OSINT threat-monitoring perimeter covering Persian Gulf oil export terminals and critical energy airspace corridors.",
    ),
    (
        "sau-adm2-tabuk-northern",
        "Tabuk & Northern Borders — Red Sea / Aqaba & Iraq-Border Airspace Corridor",
        "SAU",
        [("Tabuk", {"Haqil", "Duba", "Al Bad"}), ("Northern Borders", {"Arar", "Turayf"})],
        "Long-Range Ballistic / UAV Transit Corridor",
        "SAU-NORTH-TRANSIT",
        "Red Sea / Arabia",
        COL_AMBER,
        "Attributed OSINT (Regional Airspace & NOTAM OSINT)",
        "Attributed OSINT tracking of Red Sea–Aqaba and Iraq-border long-range missile/UAV overflight and intercept corridors.",
    ),

    # --- EGYPT (EGY) Sinai, Suez & Frontier Flashpoint Zones (4 Admin-2 pockets + 1 Admin-1 Suez) ---
    (
        "egy-adm2-north-sinai",
        "North Sinai — Rafah, Sheikh Zuweid & Arish Security Buffer",
        "EGY",
        [("North Sinia", {"Rafah", "Sheikh Zuweid", "First Arish", "Second Arish", "Third Arish", "Fourth Arish", "Bir Al Abd"})],
        "Sinai Counter-Insurgency & Gaza-Border Buffer",
        "EGY-NSINAI-SEC",
        "North Africa",
        COL_SIGNAL_RED,
        "Attributed OSINT (ACLED / Sinai Open-Source Reporting)",
        "Attributed OSINT claims of Philadelphi Corridor border tension, residual Wilayat Sinai cells, and air-defense alerts in North Sinai.",
    ),
    (
        "egy-adm2-south-sinai-redsea",
        "South Sinai — Taba, Nuweiba & Sharm Airspace / UAV Debris Zone",
        "EGY",
        [("South Sinia", {"Taba", "Nuweibaa", "Dahab", "First Sharm El Sheikh", "Second Sharm El Sheikh"})],
        "Red Sea–Aqaba UAV Intercept & Debris Zone",
        "EGY-SSINAI-AIR",
        "North Africa",
        COL_ROSE,
        "Attributed OSINT (Red Sea Aviation & Maritime OSINT)",
        "Attributed OSINT reports of long-range Red Sea UAV intercepts and falling debris alerts along the Gulf of Aqaba littoral.",
    ),
    (
        "egy-adm2-matrouh-libya",
        "Matrouh — Salloum & Siwa Western Desert Border Belt",
        "EGY",
        [("Matrouh", {"El Salloum", "Sidi Barrani", "Siwa"})],
        "Libya-Border Smuggling & Armed-Transit Watch",
        "EGY-MATROUH-BORDER",
        "North Africa",
        COL_AMBER,
        "Attributed OSINT (North Africa Border OSINT)",
        "Attributed OSINT monitoring of cross-border desert smuggling convoys and eastern Libya security spillovers along the Salloum–Siwa frontier.",
    ),
    (
        "egy-adm2-aswan-shalateen",
        "Aswan & Southern Red Sea — Abu Simbel & Shalateen Sudan-Border Zone",
        "EGY",
        [("Aswan", {"Abu Simbel"}), ("Red Sea", {"Shalateen", "Marsa Alam"})],
        "Sudan-Frontier Smuggling & Maritime Watch",
        "EGY-SOUTH-BORDER",
        "North Africa",
        COL_GOLD,
        "Attributed OSINT (Nile–Red Sea Border OSINT)",
        "Attributed OSINT reports of illicit gold/arms transit routes and cross-border spillover monitoring along Egypt's southern frontier.",
    ),
]


# ==============================================================================
# 3. MERGED MULTI-DISTRICT ADMIN-1 POCKETS (for countries with tiny districts: UGA, AZE)
# Tuple: (pocket_id, name, iso, {admin1_name,...}, faction, fcode, theater, color, source, summary)
# ==============================================================================
MERGED_ADMIN1_POCKETS = [
    # --- UGANDA (UGA) 4 real multi-district pockets ---
    (
        "uga-rwenzori-adf",
        "Western Uganda — Rwenzori & Albertine Frontier (Kasese, Bundibugyo, Ntoroko)",
        "UGA",
        {"Kasese", "Bundibugyo", "Ntoroko"},
        "ADF Cross-Border Incursion Claims",
        "UGA-ADF-RWENZORI",
        "East Africa",
        COL_CRIMSON,
        "Attributed OSINT (ACLED / Great Lakes OSINT)",
        "Attributed OSINT reports of Allied Democratic Forces (ADF) cross-border raids and IED cells spilling across the Semliki–Rwenzori frontier.",
    ),
    (
        "uga-karamoja-belt",
        "Northeastern Uganda — Karamoja Armed Pastoralist Belt (Kaabong, Kotido, Moroto, Napak, Amudat)",
        "UGA",
        {"Kaabong", "Kotido", "Moroto", "Napak", "Amudat"},
        "Karamoja Armed Raiders / Disarmament Friction",
        "UGA-KARAMOJA",
        "East Africa",
        COL_ORANGE,
        "Attributed OSINT (ACLED / Regional OSINT)",
        "Attributed OSINT claims of cross-border Turkana–Karamojong cattle-raiding clashes and UPDF counter-raiding operations.",
    ),
    (
        "uga-west-nile-frontier",
        "Northwestern Uganda — West Nile Borderland (Yumbe, Koboko, Moyo, Adjumani, Arua)",
        "UGA",
        {"Yumbe", "Koboko", "Moyo", "Adjumani", "Arua"},
        "South Sudan–DRC Border Spillover Watch",
        "UGA-WESTNILE",
        "East Africa",
        COL_AMBER,
        "Attributed OSINT (UNHCR / Great Lakes Border OSINT)",
        "Attributed OSINT monitoring of cross-border armed-group movement and tri-border smuggling along the South Sudan and Ituri frontiers.",
    ),
    (
        "uga-kigezi-drc-watch",
        "Southwestern Uganda — Kigezi Borderland (Kisoro, Kanungu, Rukungiri)",
        "UGA",
        {"Kisoro", "Kanungu", "Rukungiri"},
        "M23 / Eastern DRC Spillover Watch",
        "UGA-KIGEZI-WATCH",
        "East Africa",
        COL_GOLD,
        "Attributed OSINT (Great Lakes Open-Source Monitoring)",
        "Attributed OSINT reports of cross-border shelling alerts and displacement corridors adjacent to North Kivu M23 frontlines.",
    ),

    # --- AZERBAIJAN (AZE) 4 real multi-raion border pockets ---
    (
        "aze-kalbajar-highlands",
        "Western Azerbaijan — Kalbajar, Dashkasan & Gadabay Highland Frontier",
        "AZE",
        {"Kalbajar", "Dashkasan", "Gadabay"},
        "Highland Border Skirmish & Fortification Claims",
        "AZE-WEST-BORDER",
        "Caucasus",
        COL_BLAZE,
        "Attributed OSINT (ACLED / Caucasus Open-Source Monitoring)",
        "Attributed OSINT reports of intermittent high-altitude ceasefire violations and trench-line friction along the western highland border.",
    ),
    (
        "aze-zangilan-aras-corridor",
        "Southwestern Azerbaijan — Zangilan, Qubadli & Jabrayil Aras Corridor",
        "AZE",
        {"Zangilan", "Qubadli", "Jabrayil"},
        "Aras / Zangezur Corridor Border Flashpoint",
        "AZE-ARAS-CORRIDOR",
        "Caucasus",
        COL_SIGNAL_RED,
        "Attributed OSINT (Caucasus & Iran-Border OSINT)",
        "Attributed OSINT monitoring of strategic transit-corridor fortifications and tri-border drone/artillery posture along the Aras River.",
    ),
    (
        "aze-nakhchivan-frontier",
        "Nakhchivan Exclave — Sadarak, Sharur, Nakhchivan & Ordubad Frontier",
        "AZE",
        {"Sadarak", "Sharur", "Nakhchivan", "Ordubad"},
        "Exclave Border Skirmish & Airspace Alert",
        "AZE-NAKHCHIVAN",
        "Caucasus",
        COL_ORANGE,
        "Attributed OSINT (ACLED / Regional OSINT)",
        "Attributed OSINT reports of sporadic exclave perimeter exchanges and Turkish–Azerbaijani joint posture along the Aras tri-border.",
    ),
    (
        "aze-qazax-tovuz-north",
        "Northwestern Azerbaijan — Qazax, Tovuz & Agstafa Enclave Sector",
        "AZE",
        {"Qazax", "Tovuz", "Agstafa"},
        "Northern Enclave & Energy-Corridor Friction",
        "AZE-QAZAX-TOVUZ",
        "Caucasus",
        COL_AMBER,
        "Attributed OSINT (Caucasus Open-Source Monitoring)",
        "Attributed OSINT tracking of border-delimitation friction points and security patrols overlooking the Southern Gas Corridor.",
    ),
]


# ==============================================================================
# 4. ADMIN-1 SUB-NATIONAL OSINT POCKETS ACROSS ALL 44 NON-ERI COUNTRIES
# Key: (country_iso, admin1_name) -> (faction, faction_code, theater, color, source, summary)
# ==============================================================================
ADMIN1_POCKETS = {
    # --- SUDAN (SDN) ---
    ("SDN", "West Darfur"): ("RSF (Rapid Support Forces)", "SDN-RSF", "Sudan", COL_CRIMSON, "Attributed OSINT (ACLED / Conflict Observatory)", "Attributed OSINT RSF operational control claims across West Darfur and the El Geneina–Chad frontier."),
    ("SDN", "South Darfur"): ("RSF (Rapid Support Forces)", "SDN-RSF", "Sudan", COL_CRIMSON, "Attributed OSINT (ACLED / Conflict Observatory)", "Attributed OSINT RSF operational hub claims centered on Nyala and South Darfur logistics lines."),
    ("SDN", "East Darfur"): ("RSF (Rapid Support Forces)", "SDN-RSF", "Sudan", COL_CRIMSON, "Attributed OSINT (ACLED / Conflict Observatory)", "Attributed OSINT RSF rear logistics and recruitment claims across East Darfur (El Daein)."),
    ("SDN", "West Kordofan"): ("RSF (Rapid Support Forces)", "SDN-RSF", "Sudan", COL_CRIMSON, "Attributed OSINT (ACLED / Conflict Observatory)", "Attributed OSINT RSF operational claims across West Kordofan oilfield and highway corridors."),
    ("SDN", "Central Darfur"): ("SPLM-N al-Nur / SLA-AW", "SDN-SLAAW", "Sudan", COL_GOLD, "Attributed OSINT (UN Panel / Regional OSINT)", "Attributed OSINT SLA-AW (Abdul Wahid al-Nur) highland sanctuary claims centered on the Jebel Marra massif."),
    ("SDN", "North Darfur"): ("Darfur Joint Force / RSF Contested", "SDN-DJF", "Sudan", COL_SIGNAL_RED, "Attributed OSINT (ACLED / Darfur OSINT)", "Attributed OSINT Darfur Joint Force defensive and contested encirclement claims around El Fasher and North Darfur."),
    ("SDN", "South Kordofan"): ("SPLM-N al-Hilu", "SDN-SPLMN-HILU", "Sudan", COL_AMBER, "Attributed OSINT (ACLED / Nuba OSINT)", "Attributed OSINT SPLM-N al-Hilu stronghold claims across the Nuba Mountains and Kauda corridor."),
    ("SDN", "Blue Nile"): ("SPLM-N al-Hilu", "SDN-SPLMN-HILU", "Sudan", COL_AMBER, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT SPLM-N al-Hilu southern Blue Nile borderland claims adjacent to Ethiopia and South Sudan."),

    # --- SOUTH SUDAN (SSD) ---
    ("SSD", "Unity"): ("SPLM-IO", "SSD-SPLM-IO", "South Sudan", COL_BLAZE, "Attributed OSINT (UNMISS / ACLED)", "Attributed OSINT SPLM-IO operational pockets across Unity State oilfield borderlands."),
    ("SSD", "Upper Nile"): ("SPLM-IO / Contested Sobat", "SSD-SPLM-IO", "South Sudan", COL_BLAZE, "Attributed OSINT (UNMISS / ACLED)", "Attributed OSINT SPLM-IO and allied Nuer militia contested claims along the Sobat–White Nile corridor."),
    ("SSD", "Jonglei"): ("Nuer White Army", "SSD-WHITE-ARMY", "South Sudan", COL_GOLD, "Attributed OSINT (UNMISS / ACLED)", "Attributed OSINT Nuer White Army communal-militia operational belt across northern and central Jonglei."),

    # --- SOMALIA (SOM — STRICTLY ISO: SOM) ---
    ("SOM", "Middle Juba"): ("Al-Shabaab", "SOM-AS", "Horn of Africa", COL_CRIMSON, "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Al-Shabaab core administrative stronghold claims in Middle Juba (ISO: SOM)."),
    ("SOM", "Lower Juba"): ("Al-Shabaab", "SOM-AS", "Horn of Africa", COL_CRIMSON, "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Al-Shabaab rural operational pockets inland from Kismayo (ISO: SOM)."),
    ("SOM", "Lower Shabelle"): ("Al-Shabaab", "SOM-AS", "Horn of Africa", COL_CRIMSON, "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Al-Shabaab contested riverine pockets outside SNA/AUSSOM garrisons (ISO: SOM)."),
    ("SOM", "Middle Shabelle"): ("Al-Shabaab", "SOM-AS", "Horn of Africa", COL_CRIMSON, "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Al-Shabaab rural transit and ambush claims in Middle Shabelle (ISO: SOM)."),
    ("SOM", "Bay"): ("Al-Shabaab", "SOM-AS", "Horn of Africa", COL_CRIMSON, "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Al-Shabaab rural pockets surrounding Baidoa supply routes (ISO: SOM)."),
    ("SOM", "Bakool"): ("Al-Shabaab", "SOM-AS", "Horn of Africa", COL_CRIMSON, "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Al-Shabaab contested borderland pockets in Bakool (ISO: SOM)."),
    ("SOM", "Gedo"): ("Al-Shabaab", "SOM-AS", "Horn of Africa", COL_CRIMSON, "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Al-Shabaab rural operational pockets in southern Gedo (ISO: SOM)."),
    ("SOM", "Hiraan"): ("Al-Shabaab", "SOM-AS", "Horn of Africa", COL_CRIMSON, "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Al-Shabaab eastern Hiraan claims contested by SNA and Macawiisley militias (ISO: SOM)."),
    ("SOM", "Galgaduud"): ("Al-Shabaab", "SOM-AS", "Horn of Africa", COL_CRIMSON, "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Al-Shabaab central Galmudug pockets around El Bur and Galhareeri (ISO: SOM)."),
    ("SOM", "Bari"): ("ISIS-Somalia (ISS)", "SOM-ISS", "Horn of Africa", COL_ROSE, "Attributed OSINT (ACLED / UN Monitoring Team)", "Attributed OSINT ISIS-Somalia mountain sanctuary claims in the Cal Miskaad / Golis range of Bari (ISO: SOM)."),

    # --- KENYA (KEN) ---
    ("KEN", "North Eastern"): ("Al-Shabaab Cross-Border Cells", "KEN-AS-NE", "East Africa", COL_CRIMSON, "Attributed OSINT (ACLED / Horn CT OSINT)", "Attributed OSINT claims of Al-Shabaab cross-border IED ambushes and telecom-mast raids across Mandera, Wajir, and Garissa."),
    ("KEN", "Coast (Mombasa)"): ("Al-Shabaab Boni Forest / Littoral Watch", "KEN-AS-COAST", "East Africa", COL_BLAZE, "Attributed OSINT (ACLED / East Africa OSINT)", "Attributed OSINT claims of Jaysh Ayman / Al-Shabaab rural cells in the Boni Forest and Lamu littoral security corridor."),
    ("KEN", "Rift Valley"): ("North Rift Armed Banditry & Militias", "KEN-NORTHRIFT", "East Africa", COL_ORANGE, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT reports of heavily armed pastoralist militias and highway ambush zones in Turkana, Baringo, and Kerio Valley."),
    ("KEN", "Eastern"): ("Marsabit–Moyale Cross-Border Spillover", "KEN-EAST-BORDER", "East Africa", COL_AMBER, "Attributed OSINT (ACLED / Horn Border OSINT)", "Attributed OSINT reports of cross-border OLA spillover incidents and communal militia clashes along the Moyale–Marsabit frontier."),

    # --- DR CONGO (COD) ---
    ("COD", "North Kivu"): ("M23 / AFC", "COD-M23-AFC", "Great Lakes", COL_SIGNAL_RED, "Attributed OSINT (UN MONUSCO / ACLED)", "Attributed OSINT M23 / Alliance Fleuve Congo operational advance and territorial claims across North Kivu."),
    ("COD", "South Kivu"): ("M23 / AFC & Twirwaneho", "COD-M23-AFC", "Great Lakes", COL_SIGNAL_RED, "Attributed OSINT (UN MONUSCO / ACLED)", "Attributed OSINT M23 / AFC and allied Twirwaneho contested pockets in South Kivu."),
    ("COD", "Orientale"): ("ADF / CODECO", "COD-ADF-CODECO", "Great Lakes", COL_BLAZE, "Attributed OSINT (UN MONUSCO / ACLED)", "Attributed OSINT ADF and CODECO insurgent operational pockets across Ituri and eastern Orientale."),
    ("COD", "Maniema"): ("Wazalendo / Mai-Mai Irregular Militias", "COD-MANIEMA-MIL", "Great Lakes", COL_ORANGE, "Attributed OSINT (ACLED / Great Lakes OSINT)", "Attributed OSINT reports of irregular Mai-Mai and Wazalendo militia checkpoints and mining-corridor friction in Maniema."),
    ("COD", "Katanga"): ("Bakata Katanga / Mining Corridor Friction", "COD-KATANGA-FRIC", "Great Lakes", COL_AMBER, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT claims of sporadic separatist militia cells and artisanal-mining security friction in northern Katanga."),

    # --- RWANDA (RWA) ---
    ("RWA", "Western"): ("Kivu–Rubavu Border Artillery & FDLR/M23 Spillover", "RWA-WEST-BORDER", "Great Lakes", COL_BLAZE, "Attributed OSINT (ACLED / Great Lakes OSINT)", "Attributed OSINT reports of cross-border shelling alerts and heightened troop posture along the Rubavu–Rusizi DRC frontier."),
    ("RWA", "Northern"): ("Virunga–Musanze Tri-Border Security Watch", "RWA-NORTH-BORDER", "Great Lakes", COL_AMBER, "Attributed OSINT (Great Lakes Border OSINT)", "Attributed OSINT tracking of borderland security patrols and Virunga massif insurgent transit alerts."),

    # --- BURUNDI (BDI) ---
    ("BDI", "Cibitoke"): ("RED-Tabara Cross-Border Insurgent Claims", "BDI-REDTABARA", "Great Lakes", COL_BLAZE, "Attributed OSINT (ACLED / Great Lakes OSINT)", "Attributed OSINT claims of RED-Tabara cross-border raids from South Kivu into northwestern Cibitoke."),
    ("BDI", "Bubanza"): ("Kibira Forest Insurgent Transit Claims", "BDI-KIBIRA", "Great Lakes", COL_ORANGE, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT reports of insurgent transit corridors and counter-militancy sweeps along the Kibira forest belt."),
    ("BDI", "Bujumbura Rural"): ("Rusizi Perimeter & Insurgent Cell Claims", "BDI-BUJA-PERIM", "Great Lakes", COL_AMBER, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT reports of sporadic insurgent grenade/ambush claims along the Rusizi border approaches."),

    # --- TANZANIA (TZA) ---
    ("TZA", "Mtwara"): ("Ruvuma Cross-Border ISIS-Mozambique Spillover Watch", "TZA-MTWARA-ASWJ", "East Africa", COL_CRIMSON, "Attributed OSINT (ACLED / Southern-East Africa CT OSINT)", "Attributed OSINT reports of cross-border militant transit and counter-insurgency patrols along the Ruvuma River bordering Cabo Delgado."),
    ("TZA", "Kigoma"): ("Lake Tanganyika Cross-Border Smuggling & Militia Watch", "TZA-KIGOMA-WATCH", "East Africa", COL_AMBER, "Attributed OSINT (Great Lakes Maritime OSINT)", "Attributed OSINT monitoring of Lake Tanganyika illicit arms/mineral transit and eastern DRC/Burundi border spillover."),
    ("TZA", "Kagera"): ("Great Lakes Tri-Border Transit Security Zone", "TZA-KAGERA-WATCH", "East Africa", COL_GOLD, "Attributed OSINT (East Africa Border OSINT)", "Attributed OSINT tracking of cross-border security coordination and transit corridors bordering Rwanda, Burundi, and Uganda."),

    # --- CENTRAL AFRICAN REPUBLIC (CAF) ---
    ("CAF", "Vakaga Prefecture"): ("PRNC / Misiria (RSF-Aligned)", "CAF-PRNC-MISIRIA", "Central Africa", COL_BLAZE, "Attributed OSINT (ACLED / UN MINUSCA)", "Attributed OSINT PRNC / Misiria cross-border armed claims linking Vakaga to Darfur."),
    ("CAF", "Haute-Kotto Prefecture"): ("FPRC / CPC", "CAF-FPRC-CPC", "Central Africa", COL_CRIMSON, "Attributed OSINT (ACLED / UN MINUSCA)", "Attributed OSINT FPRC / CPC contested artisanal-mining and bush corridors."),
    ("CAF", "Haut-Mbomou Prefecture"): ("CPC / Azande Periphery", "CAF-CPC", "Central Africa", COL_ORANGE, "Attributed OSINT (ACLED / UN MINUSCA)", "Attributed OSINT CPC and local self-defense contested borderlands near South Sudan and DRC."),
    ("CAF", "Mbomou Prefecture"): ("CPC (Coalition of Patriots for Change)", "CAF-CPC", "Central Africa", COL_ORANGE, "Attributed OSINT (ACLED / UN MINUSCA)", "Attributed OSINT CPC rural insurgent claims in southeastern CAR."),
    ("CAF", "Basse-Kotto Prefecture"): ("CPC (Coalition of Patriots for Change)", "CAF-CPC", "Central Africa", COL_ORANGE, "Attributed OSINT (ACLED / UN MINUSCA)", "Attributed OSINT CPC contested riverine corridors along the Ubangi frontier."),
    ("CAF", "Ouham-Pendé"): ("3R / CPC Northwestern Pastoral Claims", "CAF-3R-CPC", "Central Africa", COL_BLAZE, "Attributed OSINT (ACLED / UN MINUSCA)", "Attributed OSINT reports of 3R (Return, Reclamation, Rehabilitation) and CPC insurgent checkpoints bordering Chad and Cameroon."),

    # --- YEMEN (YEM) ---
    ("YEM", "Sa'dah"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", COL_CRIMSON, "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah northern highland heartland and missile-logistics claims."),
    ("YEM", "Sana'a"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", COL_CRIMSON, "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah highland military perimeter claims around the capital basin."),
    ("YEM", "Sana'a City"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", COL_CRIMSON, "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah de facto administrative capital and air-defense strike target zone."),
    ("YEM", "Al Hodeidah"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", COL_ROSE, "Attributed OSINT (UKMTO / ACLED / UN Panel)", "Attributed OSINT Ansar Allah Red Sea littoral launch and anti-ship missile/USV flashpoint corridor."),
    ("YEM", "Hajjah"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", COL_CRIMSON, "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah northwestern Red Sea borderland operational claims."),
    ("YEM", "Amran"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", COL_CRIMSON, "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah highland recruitment and interior missile-transit corridor."),
    ("YEM", "Dhamar"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", COL_CRIMSON, "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah central highland stronghold claims."),
    ("YEM", "Ibb"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", COL_CRIMSON, "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah southern highland control claims."),
    ("YEM", "Al Bayda"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", COL_BLAZE, "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah central frontline plateau bordering southern governorates."),
    ("YEM", "Al Jawf"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", COL_BLAZE, "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah northeastern desert frontline bordering Ma'rib and Saudi Najran."),
    ("YEM", "Aden"): ("STC (Southern Transitional Council)", "YEM-STC", "Red Sea / Arabia", COL_GOLD, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT STC security and maritime administrative hub on the Gulf of Aden."),
    ("YEM", "Lahj"): ("STC (Southern Transitional Council)", "YEM-STC", "Red Sea / Arabia", COL_GOLD, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT STC northern Aden buffer and Bab el-Mandab approach."),
    ("YEM", "Ad Dali'"): ("STC (Southern Transitional Council)", "YEM-STC", "Red Sea / Arabia", COL_ORANGE, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT STC highland frontline facing Ansar Allah."),
    ("YEM", "Shabwah"): ("STC / Shabwah Defense Forces", "YEM-STC", "Red Sea / Arabia", COL_GOLD, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT STC-aligned Giants Brigades / Shabwah Defense Forces energy corridor."),
    ("YEM", "Socotra"): ("STC / Maritime Surveillance Hub", "YEM-STC", "Red Sea / Arabia", COL_AMBER, "Attributed OSINT (Regional Maritime OSINT)", "Attributed OSINT STC administrative control and Indian Ocean maritime radar claims on Socotra."),
    ("YEM", "Abyan"): ("AQAP (Contested Pocket)", "YEM-AQAP", "Red Sea / Arabia", COL_SIGNAL_RED, "Attributed OSINT (ACLED / CT OSINT)", "Attributed OSINT AQAP rural mountain pockets in eastern Abyan contested by STC forces."),
    ("YEM", "Hadramawt"): ("AQAP / Contested Interior", "YEM-AQAP", "Red Sea / Arabia", COL_ORANGE, "Attributed OSINT (ACLED / CT OSINT)", "Attributed OSINT AQAP sleeper and desert transit pockets in Wadi Hadramawt."),

    # --- OMAN (OMN) ---
    ("OMN", "Musandam"): ("Strait of Hormuz Chokepoint Flashpoint", "OMN-HORMUZ-WATCH", "Persian Gulf", COL_ROSE, "Attributed OSINT (UKMTO / Gulf Maritime OSINT)", "Attributed OSINT maritime chokepoint monitoring of AIS spoofing, shadow-fleet transits, and fast-boat hailing off Musandam."),
    ("OMN", "Dhofar"): ("Yemen-Border Counter-Smuggling & Maritime Zone", "OMN-DHOFAR-WATCH", "Red Sea / Arabia", COL_AMBER, "Attributed OSINT (Arabian Sea Security OSINT)", "Attributed OSINT monitoring of Al Maharah border interdiction and Arabian Sea drone-shipping risk corridors."),
    ("OMN", "Ash Sharqiyah"): ("Gulf of Oman Maritime UAV & Vessel Watch", "OMN-GULF-OMAN", "Persian Gulf", COL_ORANGE, "Attributed OSINT (UKMTO / Maritime OSINT)", "Attributed OSINT tracking of long-range maritime UAV alerts and commercial tanker diversion corridors off Sur and Ras al-Hadd."),

    # --- UNITED ARAB EMIRATES (ARE) ---
    ("ARE", "Emirate of Fujairah"): ("Gulf of Oman Anchorage & Hormuz Bypass Alert", "ARE-FUJAIRAH-MAR", "Persian Gulf", COL_ROSE, "Attributed OSINT (UKMTO / Gulf Maritime OSINT)", "Attributed OSINT maritime threat monitoring around the Fujairah bunkering anchorage and Habshan pipeline export terminus."),
    ("ARE", "Emirate of Abu Dhabi"): ("Al Dhafra Air-Defense & Western Gulf Alert Zone", "ARE-ABUDHABI-AIR", "Persian Gulf", COL_AMBER, "Attributed OSINT (Gulf Air-Defense OSINT)", "Attributed OSINT tracking of regional ballistic/UAV air-defense posture and western offshore energy-platform alerts."),
    ("ARE", "Emirate of Ras Al Khaimah"): ("Strait of Hormuz Southern Approach Watch", "ARE-RAK-HORMUZ", "Persian Gulf", COL_ORANGE, "Attributed OSINT (Gulf Maritime OSINT)", "Attributed OSINT coastal surveillance of Strait of Hormuz vessel-seizure risk zones and disputed island approaches."),

    # --- QATAR (QAT) ---
    ("QAT", "Al Rayyan"): ("Al Udeid Strategic Airspace & Missile-Alert Sector", "QAT-ALUDEID-AIR", "Persian Gulf", COL_AMBER, "Attributed OSINT (Gulf Aviation & Defense OSINT)", "Attributed OSINT monitoring of regional airspace posture, tanker/ISR surge patterns, and force-protection alerts."),
    ("QAT", "Al Khor"): ("Ras Laffan North Field LNG Offshore Security Zone", "QAT-RASLAFFAN-MAR", "Persian Gulf", COL_ROSE, "Attributed OSINT (Gulf Energy & Maritime OSINT)", "Attributed OSINT monitoring of maritime exclusion zones and GNSS interference alerts near the North Field LNG hub."),

    # --- BAHRAIN (BHR) ---
    ("BHR", "Capital"): ("Juffair Central Gulf Naval & Air-Defense Perimeter", "BHR-JUFFAIR-NAV", "Persian Gulf", COL_ROSE, "Attributed OSINT (Gulf Naval & Security OSINT)", "Attributed OSINT tracking of regional maritime-coalition naval posture and proxy rhetoric targeting Gulf naval facilities."),
    ("BHR", "Muharraq"): ("Northern Gulf Littoral & Airspace Alert Sector", "BHR-MUHARRAQ-AIR", "Persian Gulf", COL_AMBER, "Attributed OSINT (Gulf Maritime OSINT)", "Attributed OSINT monitoring of northern Gulf maritime patrol corridors and GNSS jamming reports."),

    # --- KUWAIT (KWT) ---
    ("KWT", "Al Jahra"): ("Iraq-Border & Khor Abdullah Friction Zone", "KWT-JAHRA-BORDER", "Persian Gulf", COL_ORANGE, "Attributed OSINT (Gulf–Iraq Border OSINT)", "Attributed OSINT monitoring of Khor Abdullah maritime-boundary tension and southern Iraq proxy-rocket transit alerts."),
    ("KWT", "Al Ahmadi"): ("Northern Gulf Oil Terminal & Offshore Maritime Watch", "KWT-AHMADI-MAR", "Persian Gulf", COL_ROSE, "Attributed OSINT (Gulf Energy Security OSINT)", "Attributed OSINT tracking of northern Gulf tanker security and Dorra/Arash offshore gas-field demarcation friction."),

    # --- JORDAN (JOR) ---
    ("JOR", "Mafraq"): ("Syria-Border Counter-Smuggling & Proxy-UAV Belt", "JOR-MAFRAQ-BORDER", "Levant", COL_BLAZE, "Attributed OSINT (ACLED / Levant Border OSINT)", "Attributed OSINT reports of armed cross-border narcotics/weapons smuggling clashes and Iraqi/Syrian militia UAV alerts."),
    ("JOR", "Irbid"): ("Yarmouk–Golan Tri-Border Airspace Friction Zone", "JOR-IRBID-AIR", "Levant", COL_ORANGE, "Attributed OSINT (Levant Airspace OSINT)", "Attributed OSINT reports of cross-border air-defense intercepts and spillover tension along the Yarmouk–Daraa frontier."),
    ("JOR", "Aqaba"): ("Gulf of Aqaba Red Sea Approach & UAV Intercept Corridor", "JOR-AQABA-MAR", "Red Sea / Arabia", COL_ROSE, "Attributed OSINT (Red Sea Maritime & Airspace OSINT)", "Attributed OSINT reports of Red Sea shipping disruption impacts and long-range UAV intercept alerts over the Gulf of Aqaba."),
    ("JOR", "Ma'an"): ("Southern Desert Iraq–Saudi Transit Monitoring Belt", "JOR-MAAN-TRANSIT", "Levant", COL_AMBER, "Attributed OSINT (Regional Border OSINT)", "Attributed OSINT tracking of eastern desert counter-smuggling patrols and long-range airspace transit corridors."),

    # --- ISRAEL (ISR) ---
    ("ISR", "Northern"): ("Galilee–Blue Line Rocket & ATGM Flashpoint", "ISR-NORTH-FRONT", "Levant", COL_SIGNAL_RED, "Attributed OSINT (ACLED / Levant OSINT)", "Attributed OSINT reports of cross-Blue Line rocket, ATGM, and UAV exchanges and northern air-defense engagements."),
    ("ISR", "Southern"): ("Gaza Envelope–Negev–Eilat Ballistic/UAV Engagement Zone", "ISR-SOUTH-FRONT", "Levant", COL_ROSE, "Attributed OSINT (ACLED / Red Sea Air-Defense OSINT)", "Attributed OSINT reports of southern frontline alerts and long-range Red Sea ballistic/UAV intercepts near Eilat."),
    ("ISR", "Jerusalem"): ("Contested Urban Security & Cross-Line Flashpoint", "ISR-JERUSALEM-SEC", "Levant", COL_AMBER, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT tracking of episodic urban security incidents and cross-line escalation alerts."),

    # --- PALESTINE (PSE) ---
    ("PSE", "Gaza"): ("Gaza Strip (Active Conflict)", "PSE-GAZA", "Levant", COL_CRIMSON, "Attributed OSINT (UN OCHA / Regional OSINT)", "Attributed OSINT active conflict and humanitarian monitoring zone in Gaza Strip."),
    ("PSE", "West Bank"): ("West Bank (Contested Pockets)", "PSE-WB", "Levant", COL_GOLD, "Attributed OSINT (UN OCHA / Regional OSINT)", "Attributed OSINT contested urban and Area A/B/C operational claims across the West Bank."),

    # --- LEBANON (LBN) ---
    ("LBN", "South"): ("Hezbollah / Contested Blue Line & Litani Zone", "LBN-SOUTH", "Levant", COL_SIGNAL_RED, "Attributed OSINT (UNIFIL / Regional OSINT)", "Attributed OSINT contested southern Lebanon Blue Line and Litani security zone."),
    ("LBN", "Nabatieh"): ("Hezbollah / Contested Southern Highland Corridor", "LBN-NABATIEH", "Levant", COL_BLAZE, "Attributed OSINT (UNIFIL / Regional OSINT)", "Attributed OSINT contested Nabatieh–Litani operational corridor."),
    ("LBN", "Beqaa"): ("Hezbollah / Contested Beqaa Logistics Corridor", "LBN-BEQAA", "Levant", COL_BLAZE, "Attributed OSINT (Regional OSINT)", "Attributed OSINT Beqaa Valley logistics and Syrian-border airstrike/smuggling contested zone."),
    ("LBN", "North"): ("Tripoli–Akkar Syrian-Border Friction & Smuggling Watch", "LBN-NORTH-BORDER", "Levant", COL_AMBER, "Attributed OSINT (ACLED / Levant OSINT)", "Attributed OSINT reports of cross-border smuggling clashes and local armed-group friction in Akkar and Tripoli."),

    # --- SYRIA (SYR) ---
    ("SYR", "As-Suwayda"): ("Suwayda Druze Local Autonomy & Border Friction", "SYR-DRUZE", "Levant", COL_GOLD, "Attributed OSINT (Regional Wire / OSINT)", "Attributed OSINT local Druze self-defense and autonomous civic-security pocket in As-Suwayda."),
    ("SYR", "Al-Hasakah"): ("SDF / DAANES & Cross-Border UAV Claims", "SYR-SDF", "Levant", COL_AMBER, "Attributed OSINT (UN OCHA / Regional OSINT)", "Attributed OSINT SDF northeastern Syria administrative zone with recurring cross-border UAV strike claims."),
    ("SYR", "Al-Raqqah"): ("SDF / Euphrates Frontline & ISIS Cell Claims", "SYR-SDF", "Levant", COL_AMBER, "Attributed OSINT (UN OCHA / Regional OSINT)", "Attributed OSINT SDF Euphrates basin operational zone and northern frontline friction claims."),
    ("SYR", "Deir ez-Zor"): ("SDF / Contested Euphrates & ISIS Badia Claims", "SYR-DEZ-CONTESTED", "Levant", COL_SIGNAL_RED, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT eastern Euphrates tribal/proxy skirmish claims and ISIS desert ambush corridors."),
    ("SYR", "Idlib"): ("Northwestern Insurgent / HTS Operational Zone", "SYR-IDLIB-HTS", "Levant", COL_ORANGE, "Attributed OSINT (ACLED / Levant OSINT)", "Attributed OSINT armed-faction frontlines, artillery exchanges, and drone-strike claims across Greater Idlib."),
    ("SYR", "Aleppo"): ("Northern Aleppo SNA / SDF Contested Frontlines", "SYR-ALEPPO-FRONT", "Levant", COL_BLAZE, "Attributed OSINT (ACLED / Levant OSINT)", "Attributed OSINT reports of contested SNA–SDF frontlines around Manbij, Al-Bab, and northern Aleppo countryside."),
    ("SYR", "Daraa"): ("Southern Insurgent Cells & Jordan-Border Friction", "SYR-DARAA-CELLS", "Levant", COL_ORANGE, "Attributed OSINT (ACLED / Southern Syria OSINT)", "Attributed OSINT claims of localized assassinations, insurgent cells, and cross-border smuggling clashes in Daraa."),
    ("SYR", "Homs"): ("Central Badia ISIS Sleeper & Palmyra Ambush Belt", "SYR-HOMS-BADIA", "Levant", COL_CRIMSON, "Attributed OSINT (ACLED / Levant OSINT)", "Attributed OSINT reports of ISIS desert sleeper ambushes along the Sukhna–Palmyra highway and eastern Homs Badia."),

    # --- IRAQ (IRQ) ---
    ("IRQ", "Erbil"): ("KRG (KDP Zone) & Proxy UAV-Rocket Alert", "IRQ-KRG-KDP", "Mesopotamia", COL_GOLD, "Attributed OSINT (Regional Open-Source Monitoring)", "Attributed OSINT Kurdistan Regional Government KDP zone with periodic proxy UAV/rocket strike alerts."),
    ("IRQ", "Duhok"): ("KRG (KDP) & Turkish–PKK Mountain Frontline", "IRQ-KRG-DUHOK", "Mesopotamia", COL_BLAZE, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT northern mountain counter-insurgency zone involving Turkish cross-border operations and PKK cells."),
    ("IRQ", "Sulaymaniyah"): ("KRG (PUK Zone) & Cross-Border Drone Friction", "IRQ-KRG-PUK", "Mesopotamia", COL_AMBER, "Attributed OSINT (Regional Open-Source Monitoring)", "Attributed OSINT KRG PUK administrative zone with sporadic cross-border drone-strike claims."),
    ("IRQ", "Nineveh"): ("Sinjar–Mosul PMF / PKK / ISIS Remnant Contested Belt", "IRQ-NINEVEH-CONT", "Mesopotamia", COL_ORANGE, "Attributed OSINT (ACLED / Iraq OSINT)", "Attributed OSINT reports of overlapping PMF, YBS/PKK, and ISIS rural remnant activity across Sinjar and western Nineveh."),
    ("IRQ", "Kirkuk"): ("Disputed Boundary — ISIS Rural & Militia Friction", "IRQ-KIRKUK-CONT", "Mesopotamia", COL_BLAZE, "Attributed OSINT (ACLED / Iraq OSINT)", "Attributed OSINT reports of ISIS rural cells in Wadi al-Shay and security-gap friction along the federal–KRG seam."),
    ("IRQ", "Al Anbar"): ("Western Desert & Al-Qaim Proxy Logistics Corridor", "IRQ-ANBAR-PROXY", "Mesopotamia", COL_CRIMSON, "Attributed OSINT (ACLED / Iraq OSINT)", "Attributed OSINT claims of cross-border proxy militia logistics near Al-Qaim and ISIS desert cells in western Anbar."),
    ("IRQ", "Diyala"): ("Hamrin Mountains ISIS Sleeper & Militia Transit Zone", "IRQ-DIYALA-HAMRIN", "Mesopotamia", COL_ORANGE, "Attributed OSINT (ACLED / Iraq OSINT)", "Attributed OSINT claims of ISIS mountain hideouts in the Hamrin range and competing armed-faction checkpoints."),

    # --- IRAN (IRN) ---
    ("IRN", "Sistan and Baluchestan"): ("Jaish al-Adl & Baloch Border Insurgent Claims", "IRN-BALUCH-INS", "Iran / Gulf", COL_CRIMSON, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT claims of Jaish al-Adl ambushes against border posts and cross-border strikes along the Pakistan frontier."),
    ("IRN", "Hormozgan"): ("Strait of Hormuz IRGC Naval Flashpoint & Maritime Zone", "IRN-HORMUZ-IRGC", "Persian Gulf", COL_ROSE, "Attributed OSINT (UKMTO / Gulf Maritime OSINT)", "Attributed OSINT maritime monitoring of Bandar Abbas / Qeshm fast-attack boat posture and Hormuz vessel-interdiction claims."),
    ("IRN", "Khuzestan"): ("Abadan–Shatt al-Arab Energy & Border Friction Zone", "IRN-KHUZESTAN-SEC", "Persian Gulf", COL_ORANGE, "Attributed OSINT (Regional Energy & Security OSINT)", "Attributed OSINT reports of episodic separatist sabotage claims and Shatt al-Arab maritime border friction."),
    ("IRN", "West Azerbaijan"): ("Northwestern Kurdish Frontier & PJAK Clashes", "IRN-WAZ-KURD", "Iran / Gulf", COL_BLAZE, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT claims of cross-border PJAK skirmishes and Iranian artillery/drone strikes into adjacent Iraqi highlands."),
    ("IRN", "Kurdistan"): ("Western Zagros Kurdish Opposition Friction Zone", "IRN-KURDISTAN-SEC", "Iran / Gulf", COL_AMBER, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT monitoring of borderland counter-smuggling clashes and security-force deployments along the Zagros frontier."),
    ("IRN", "Bushehr"): ("Central Gulf Coastal Missile & Air-Defense Alert Zone", "IRN-BUSHEHR-AIR", "Persian Gulf", COL_ROSE, "Attributed OSINT (Gulf Defense OSINT)", "Attributed OSINT tracking of Persian Gulf coastal air-defense drills and maritime missile-battery test notices."),

    # --- TURKEY (TUR) ---
    ("TUR", "Hakkari"): ("Zap–Qandil Border PKK Counter-Insurgency Belt", "TUR-HAKKARI-PKK", "Anatolia / Caucasus", COL_CRIMSON, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT claims of PKK mountain infiltration and cross-border Turkish Claw-Lock staging in Hakkari."),
    ("TUR", "Sirnak"): ("Cudi–Gabar & Northern Iraq Border Operations Zone", "TUR-SIRNAK-PKK", "Anatolia / Caucasus", COL_BLAZE, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT reports of counter-insurgency sweeps and border-crossing security alerts around Cudi and Habur."),
    ("TUR", "Mardin"): ("Nusaybin–Qamishli Syrian Border Cross-Line Friction", "TUR-MARDIN-BORDER", "Anatolia / Caucasus", COL_ORANGE, "Attributed OSINT (ACLED / Levant Border OSINT)", "Attributed OSINT reports of cross-border artillery/drone exchanges facing northeastern Syria's Qamishli corridor."),
    ("TUR", "Sanliurfa"): ("Northern Syria Buffer & Artillery Monitoring Belt", "TUR-URFA-BORDER", "Anatolia / Caucasus", COL_AMBER, "Attributed OSINT (ACLED / Levant Border OSINT)", "Attributed OSINT tracking of cross-border military logistics and intermittent borderland fire facing Tel Abyad and Kobani."),
    ("TUR", "Hatay"): ("Idlib–Afrin Border Logistics & East Med Airspace Watch", "TUR-HATAY-BORDER", "Anatolia / Caucasus", COL_GOLD, "Attributed OSINT (Levant Security OSINT)", "Attributed OSINT monitoring of cross-border logistics gates into northwestern Syria and Eastern Mediterranean airspace alerts."),
    ("TUR", "Van"): ("Iran-Border Counter-Smuggling & Highland Security Zone", "TUR-VAN-BORDER", "Anatolia / Caucasus", COL_AMBER, "Attributed OSINT (Regional Border OSINT)", "Attributed OSINT reports of border-wall patrols, counter-smuggling interdictions, and episodic highland security sweeps."),

    # --- ARMENIA (ARM) ---
    ("ARM", "Syunik"): ("Southern Zangezur Corridor Border Friction Claims", "ARM-SYUNIK-BORDER", "Caucasus", COL_SIGNAL_RED, "Attributed OSINT (ACLED / Caucasus OSINT)", "Attributed OSINT reports of borderland trench standoffs and intermittent gunfire claims along the Syunik–Zangezur frontier."),
    ("ARM", "Gegharkunik"): ("Lake Sevan Eastern Highland Ceasefire-Friction Zone", "ARM-GEGHARKUNIK", "Caucasus", COL_BLAZE, "Attributed OSINT (ACLED / Caucasus OSINT)", "Attributed OSINT reports of high-altitude border skirmish claims near Sotk and Verin Shorzha east of Lake Sevan."),
    ("ARM", "Tavush"): ("Northeastern Border Delimitation & Enclave Friction", "ARM-TAVUSH-BORDER", "Caucasus", COL_AMBER, "Attributed OSINT (Caucasus Open-Source Monitoring)", "Attributed OSINT tracking of border-delimitation flashpoints and highway security along the Tavush–Qazax frontier."),

    # --- EGYPT (EGY — Admin-1 Suez Canal complement to 4 Admin-2 pockets) ---
    ("EGY", "Suez"): ("Suez Canal Southern Chokepoint & Maritime Disruption Watch", "EGY-SUEZ-MAR", "North Africa", COL_ROSE, "Attributed OSINT (AIS / Red Sea Maritime OSINT)", "Attributed OSINT monitoring of Suez Canal transit diversions, maritime security alerts, and Red Sea chokepoint spillover."),

    # --- LIBYA (LBY) ---
    ("LBY", "Tripoli"): ("GNU-Aligned Armed Coalitions", "LBY-GNU", "North Africa", COL_GOLD, "Attributed OSINT (UNSMIL / ACLED)", "Attributed OSINT GNU-aligned western armed coalition territorial and militia-rivalry zone."),
    ("LBY", "Misrata"): ("GNU-Aligned Misrata Brigade Hub", "LBY-GNU", "North Africa", COL_GOLD, "Attributed OSINT (UNSMIL / ACLED)", "Attributed OSINT Misrata brigade coalition maritime and armored-reserve hub."),
    ("LBY", "Benghazi"): ("LNA (Eastern Command)", "LBY-LNA", "North Africa", COL_CRIMSON, "Attributed OSINT (UNSMIL / ACLED)", "Attributed OSINT LNA eastern command core headquarters and Cyrenaica belt."),
    ("LBY", "Sirte"): ("LNA Central Ceasefire Line & Oil Crescent", "LBY-LNA", "North Africa", COL_BLAZE, "Attributed OSINT (UNSMIL / ACLED)", "Attributed OSINT LNA central ceasefire line and Oil Crescent western hinge."),
    ("LBY", "Sabha"): ("LNA (Southern Command) / Fezzan", "LBY-LNA", "North Africa", COL_BLAZE, "Attributed OSINT (UNSMIL / ACLED)", "Attributed OSINT LNA Fezzan southern desert command and Sahel transit hub."),
    ("LBY", "Kufra"): ("LNA / Subul al-Salam Sudan-Border Hub", "LBY-LNA", "North Africa", COL_SIGNAL_RED, "Attributed OSINT (UNSMIL / ACLED)", "Attributed OSINT LNA southeastern desert logistics node bordering Sudan's Darfur theater and Chad."),
    ("LBY", "Murzuq"): ("Fezzan Tebu & Chadian Cross-Border Armed Claims", "LBY-MURZUQ-FEZZAN", "North Africa", COL_ORANGE, "Attributed OSINT (UN Panel / Sahel-Libya OSINT)", "Attributed OSINT claims of Tebu militias, Chadian rebel rear bases, and illicit gold-mining corridors in southern Murzuq."),
    ("LBY", "Zawiya"): ("Western Coast Militia Clashes & Smuggling Flashpoint", "LBY-ZAWIYA-COAST", "North Africa", COL_ROSE, "Attributed OSINT (ACLED / Mediterranean OSINT)", "Attributed OSINT reports of rival militia clashes, refinery security shutdowns, and maritime fuel-smuggling networks in Zawiya."),

    # --- TUNISIA (TUN) ---
    ("TUN", "Kasserine"): ("Mount Chaambi–Semmama Militant Remnant Claims", "TUN-CHAAMBI-CT", "North Africa", COL_BLAZE, "Attributed OSINT (ACLED / Maghreb CT OSINT)", "Attributed OSINT reports of counter-terrorism sweeps against residual Okba Ibn Nafaa / Jund al-Khilafah mountain cells."),
    ("TUN", "Medenine"): ("Ben Guerdane–Libya Border Counter-Smuggling Belt", "TUN-MEDENINE-BORD", "North Africa", COL_ORANGE, "Attributed OSINT (Maghreb Border OSINT)", "Attributed OSINT monitoring of Ras Jedir frontier closures, armed fuel-smuggling networks, and Libya-border security alerts."),
    ("TUN", "Tataouine"): ("Southern Desert Tri-Border Transit Watch", "TUN-TATAOUINE-DES", "North Africa", COL_AMBER, "Attributed OSINT (Maghreb Desert OSINT)", "Attributed OSINT tracking of southern desert buffer-zone patrols bordering Libya and Algeria."),

    # --- ALGERIA (DZA) ---
    ("DZA", "Tamanghasset"): ("Southern Sahel Border Militant & Smuggling Watch", "DZA-TAM-SAHEL", "North Africa", COL_ORANGE, "Attributed OSINT (ACLED / Sahel-Maghreb OSINT)", "Attributed OSINT monitoring of cross-border armed convoys, artisanal gold-mining friction, and Azawad/Mali border spillover."),
    ("DZA", "Illizi"): ("Libya-Border Energy Corridor & Desert Security Belt", "DZA-ILLIZI-ENERGY", "North Africa", COL_AMBER, "Attributed OSINT (Maghreb Energy & Border OSINT)", "Attributed OSINT tracking of heightened desert patrols protecting gas installations along the Fezzan–Libya frontier."),
    ("DZA", "Tindouf"): ("Western Sahara / Polisario Frontier Flashpoint", "DZA-TINDOUF-FRONT", "North Africa", COL_BLAZE, "Attributed OSINT (ACLED / Maghreb OSINT)", "Attributed OSINT reports of cross-border Polisario staging claims and drone-strike friction near the Tindouf frontier."),
    ("DZA", "Tébessa"): ("Chaambi–Tunisia Border Counter-Militancy Zone", "DZA-TEBESSA-CT", "North Africa", COL_GOLD, "Attributed OSINT (Maghreb Security OSINT)", "Attributed OSINT monitoring of joint Algerian–Tunisian mountain counter-militancy corridors along the Aurès–Chaambi seam."),

    # --- MOROCCO (MAR) ---
    ("MAR", "Oued Ed-Dahab"): ("Southern Buffer & Guerguerat Skirmish Claims", "MAR-SOUTH-BUFFER", "North Africa", COL_BLAZE, "Attributed OSINT (ACLED / MINURSO OSINT)", "Attributed OSINT reports of unverified Polisario indirect-fire claims and Mauritanian-border security alerts around Guerguerat."),
    ("MAR", "Laâyoune - Boujdour - Sakia El Hamra"): ("Berm Perimeter & Polisario Artillery Claims", "MAR-BERM-FRONT", "North Africa", COL_ORANGE, "Attributed OSINT (ACLED / MINURSO OSINT)", "Attributed OSINT claims of sporadic long-range shelling and UAV reconnaissance incidents along the eastern sand berm."),
    ("MAR", "Oriental"): ("Algerian Frontier & Rif Counter-Smuggling Watch", "MAR-ORIENTAL-BORD", "North Africa", COL_AMBER, "Attributed OSINT (Maghreb Border OSINT)", "Attributed OSINT monitoring of closed-border military fortifications and maritime/overland smuggling patrols in Oriental."),

    # --- MAURITANIA (MRT) ---
    ("MRT", "Hodh Ech Chargui"): ("Eastern Mali-Border JNIM Spillover & Wagadou Watch", "MRT-HODH-EST", "Sahel", COL_BLAZE, "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT reports of JNIM spillover threats, Malian/allied border-pursuit incidents, and Wagadou forest patrols."),
    ("MRT", "Tiris Zemmour"): ("Northern Berm & Zouérat Artisanal-Gold Friction", "MRT-TIRIS-NORTH", "Sahel", COL_ORANGE, "Attributed OSINT (ACLED / Maghreb-Sahel OSINT)", "Attributed OSINT claims of cross-border drone strikes on artisanal gold convoys along the northern frontier."),
    ("MRT", "Hodh El Gharbi"): ("Southern Mali-Border Containment Belt", "MRT-HODH-WEST", "Sahel", COL_AMBER, "Attributed OSINT (Sahel Border OSINT)", "Attributed OSINT monitoring of border-containment patrols adjacent to Mali's Kayes and Koulikoro insurgent corridors."),

    # --- MALI (MLI) ---
    ("MLI", "Kidal"): ("CSP-FLA (Azawad) / JNIM", "MLI-AZAWAD-JNIM", "Sahel", COL_GOLD, "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT CSP-FLA (Azawad) and JNIM contested desert pockets outside FAMa garrisons."),
    ("MLI", "Tombouctou"): ("CSP-FLA (Azawad) / JNIM", "MLI-AZAWAD-JNIM", "Sahel", COL_GOLD, "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT JNIM and Azawad faction contested rural pockets across Tombouctou."),
    ("MLI", "Gao"): ("JNIM / ISGS", "MLI-JNIM-ISGS", "Sahel", COL_CRIMSON, "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT ISGS and JNIM tri-border operational pockets in Gao and Menaka approaches."),
    ("MLI", "Mopti"): ("JNIM (Katiba Macina)", "MLI-JNIM-ISGS", "Sahel", COL_CRIMSON, "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT JNIM Katiba Macina rural insurgency pockets across central Mali."),
    ("MLI", "Ségou"): ("JNIM Central Riverine Expansion Claims", "MLI-JNIM-SEGOU", "Sahel", COL_BLAZE, "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT reports of JNIM rural taxation, highway IEDs, and riverine expansion into Ségou."),
    ("MLI", "Kayes"): ("JNIM Western Highway & Border Spillover Claims", "MLI-JNIM-KAYES", "Sahel", COL_ORANGE, "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT reports of JNIM cell expansion along western trade highways toward Senegal and Mauritania."),

    # --- BURKINA FASO (BFA) ---
    ("BFA", "Soum"): ("JNIM / ISGS", "BFA-JNIM-ISGS", "Sahel", COL_CRIMSON, "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT JNIM rural encirclement claims in Soum Province."),
    ("BFA", "Oudalan"): ("ISGS (Islamic State Sahel)", "BFA-ISGS", "Sahel", COL_SIGNAL_RED, "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT ISGS tri-border operational pocket in northern Oudalan."),
    ("BFA", "Séno"): ("JNIM / ISGS", "BFA-JNIM-ISGS", "Sahel", COL_CRIMSON, "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT JNIM / ISGS contested corridor around Dori."),
    ("BFA", "Yagha"): ("ISGS / JNIM", "BFA-ISGS", "Sahel", COL_SIGNAL_RED, "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT ISGS / JNIM borderland operational pocket adjacent to Niger."),
    ("BFA", "Gnagna"): ("JNIM", "BFA-JNIM", "Sahel", COL_CRIMSON, "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT JNIM eastern Burkina Faso operational pocket."),
    ("BFA", "Gourma"): ("JNIM", "BFA-JNIM", "Sahel", COL_CRIMSON, "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT JNIM contested highway and rural pockets in Gourma."),
    ("BFA", "Tapoa"): ("JNIM", "BFA-JNIM", "Sahel", COL_CRIMSON, "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT JNIM W-Park borderland sanctuary in Tapoa."),
    ("BFA", "Kompienga"): ("JNIM", "BFA-JNIM", "Sahel", COL_CRIMSON, "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT JNIM southern corridor bordering Togo and Benin."),
    ("BFA", "Yatenga"): ("JNIM Northern Highway Interdiction Claims", "BFA-JNIM-NORTH", "Sahel", COL_BLAZE, "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT claims of JNIM highway ambushes and rural blockade pressure around Ouahigouya."),
    ("BFA", "Komoé"): ("JNIM Southwestern Spillover Corridor", "BFA-JNIM-SW", "Sahel", COL_ORANGE, "Attributed OSINT (ACLED / West Africa OSINT)", "Attributed OSINT reports of JNIM mobile cells operating along the southwestern forest belt near Côte d'Ivoire."),

    # --- NIGER (NER) ---
    ("NER", "Tillabéri"): ("ISGS (Islamic State Sahel)", "NER-ISGS", "Sahel", COL_SIGNAL_RED, "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT ISGS tri-border operational pockets in western Tillabéri."),
    ("NER", "Diffa"): ("ISWAP / Boko Haram", "NER-ISWAP", "Lake Chad", COL_CRIMSON, "Attributed OSINT (ACLED / MNJTF)", "Attributed OSINT ISWAP Lake Chad basin cross-border pockets in Diffa."),
    ("NER", "Tahoua"): ("ISGS Eastern Spillover & Border Friction", "NER-ISGS-TAHOUA", "Sahel", COL_BLAZE, "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT claims of ISGS raids and cross-border banditry in northern and western Tahoua."),
    ("NER", "Agadez"): ("Northern Desert Gold-Mining & Rebel Transit Claims", "NER-AGADEZ-DES", "Sahel", COL_AMBER, "Attributed OSINT (ACLED / Sahara OSINT)", "Attributed OSINT reports of armed-faction activity, Djado gold-site clashes, and Libya/Algeria desert smuggling routes."),

    # --- NIGERIA (NGA) ---
    ("NGA", "Borno State"): ("ISWAP / Boko Haram", "NGA-ISWAP", "Lake Chad", COL_CRIMSON, "Attributed OSINT (ACLED / MNJTF)", "Attributed OSINT ISWAP and JAS (Boko Haram) Lake Chad and Sambisa pockets in Borno."),
    ("NGA", "Yobe State"): ("ISWAP", "NGA-ISWAP", "Lake Chad", COL_CRIMSON, "Attributed OSINT (ACLED / MNJTF)", "Attributed OSINT ISWAP desert transit and ambush pockets in northern Yobe."),
    ("NGA", "Adamawa State"): ("ISWAP / Boko Haram", "NGA-ISWAP", "Lake Chad", COL_CRIMSON, "Attributed OSINT (ACLED / MNJTF)", "Attributed OSINT ISWAP Mandara-fringe spillover pockets in northern Adamawa."),
    ("NGA", "Zamfara State"): ("NW Armed Groups", "NGA-NW-ARMED", "West Africa", COL_BLAZE, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT northwestern armed group forest sanctuaries across Zamfara."),
    ("NGA", "Katsina State"): ("NW Armed Groups", "NGA-NW-ARMED", "West Africa", COL_BLAZE, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT northwestern armed group rural pockets in southern Katsina."),
    ("NGA", "Sokoto State"): ("NW Armed Groups / Lakurawa", "NGA-NW-ARMED", "West Africa", COL_BLAZE, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT cross-border Sahel-linked Lakurawa and bandit pockets in eastern and northern Sokoto."),
    ("NGA", "Niger State"): ("Ansaru / Kainji Forest Armed Group Claims", "NGA-NIGER-ARMED", "West Africa", COL_ORANGE, "Attributed OSINT (ACLED / West Africa OSINT)", "Attributed OSINT reports of Ansaru-linked cells and armed bandit camps spanning Kainji Park and Shiroro."),
    ("NGA", "Kaduna State"): ("Birnin Gwari Armed Group Forest Corridor", "NGA-KADUNA-ARMED", "West Africa", COL_ORANGE, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT reports of armed bandit and insurgent transit corridors in Birnin Gwari and southern Kaduna."),
    ("NGA", "Benue State"): ("Middle Belt Communal Militia Flashpoint", "NGA-BENUE-MIL", "West Africa", COL_AMBER, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT claims of recurring armed pastoralist–farming militia clashes across the Benue river basin."),

    # --- CHAD (TCD) ---
    ("TCD", "Lac"): ("ISWAP / Boko Haram", "TCD-ISWAP", "Lake Chad", COL_CRIMSON, "Attributed OSINT (ACLED / MNJTF)", "Attributed OSINT ISWAP / Boko Haram island pockets in Lake Chad."),
    ("TCD", "Tibesti"): ("FACT / CCMSR Northern Desert Rebel Claims", "TCD-TIBESTI-REB", "Sahel", COL_BLAZE, "Attributed OSINT (ACLED / Sahara OSINT)", "Attributed OSINT reports of northern Chadian rebel cells and artisanal gold-mining clashes bordering Libya."),
    ("TCD", "Ouaddaï"): ("Adré–Darfur Cross-Border Logistics & Spillover", "TCD-OUADDAI-BORD", "Sahel", COL_SIGNAL_RED, "Attributed OSINT (UN Panel / ACLED)", "Attributed OSINT reports of Darfur cross-border arms/supply friction and borderland skirmishes near Adré."),
    ("TCD", "Wadi Fira"): ("Darfur Frontier Militia & Displacement Friction", "TCD-WADIFIRA-BORD", "Sahel", COL_ORANGE, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT monitoring of eastern border militia incursions and Sudan-conflict spillover in Wadi Fira."),
    ("TCD", "Sila"): ("Sudan–CAR Tri-Border Armed Group Transit Zone", "TCD-SILA-BORD", "Sahel", COL_AMBER, "Attributed OSINT (ACLED / Central Africa OSINT)", "Attributed OSINT tracking of cross-border armed pastoralist and rebel transit linking Sila, Darfur, and Vakaga."),

    # --- TOGO (TGO — from scripts/geo/admin1-substate-horn.west.geojson) ---
    ("TGO", "Savanes"): ("JNIM Northern Cross-Border Incursion & IED Claims", "TGO-SAVANES-JNIM", "West Africa", COL_SIGNAL_RED, "Attributed OSINT (ACLED / Coastal West Africa OSINT)", "Attributed OSINT claims of JNIM cross-border IED ambushes and raids spilling south from Burkina Faso's Kompienga–Koulpélogo belt."),
    ("TGO", "Kara"): ("Northern Interior Containment & Watch Zone", "TGO-KARA-WATCH", "West Africa", COL_AMBER, "Attributed OSINT (Coastal West Africa Security OSINT)", "Attributed OSINT monitoring of rear-echelon counter-infiltration patrols south of the Savanes security zone."),

    # --- BENIN (BEN — from scripts/geo/admin1-substate-horn.west.geojson) ---
    ("BEN", "Alibori"): ("JNIM W-National Park & Tri-Border Insurgent Claims", "BEN-ALIBORI-JNIM", "West Africa", COL_SIGNAL_RED, "Attributed OSINT (ACLED / Coastal West Africa OSINT)", "Attributed OSINT claims of JNIM ambushes and IED incidents across W-National Park bordering Niger and Burkina Faso."),
    ("BEN", "Atakora"): ("JNIM Pendjari Park & Northern Frontier Claims", "BEN-ATAKORA-JNIM", "West Africa", COL_CRIMSON, "Attributed OSINT (ACLED / Coastal West Africa OSINT)", "Attributed OSINT claims of JNIM insurgent sanctuaries and patrol ambushes inside the Pendjari Park corridor."),
    ("BEN", "Borgou"): ("Nigeria-Border Bandit & Militant Spillover Watch", "BEN-BORGOU-WATCH", "West Africa", COL_ORANGE, "Attributed OSINT (ACLED / West Africa Border OSINT)", "Attributed OSINT monitoring of cross-border armed-group movement along the Borgou–Kainji frontier with Nigeria."),

    # --- AFGHANISTAN (AFG) ---
    ("AFG", "Baghlan"): ("NRF / Anti-IEA Pockets", "AFG-NRF", "South-Central Asia", COL_GOLD, "Attributed OSINT (ACLED / UNAMA)", "Attributed OSINT sporadic NRF / AFF guerrilla claims in Andarab and Baghlan highlands."),
    ("AFG", "Parwan"): ("NRF / Anti-IEA Pockets (Parwan–Panjshir)", "AFG-NRF", "South-Central Asia", COL_GOLD, "Attributed OSINT (ACLED / UNAMA)", "Attributed OSINT sporadic resistance activity claims along the Salang–Panjshir approach."),
    ("AFG", "Badakhshan"): ("NRF / Contested Frontier & ISKP Transit", "AFG-NRF", "South-Central Asia", COL_ORANGE, "Attributed OSINT (ACLED / UNAMA)", "Attributed OSINT northeastern mountain pockets and border-security claims adjacent to Tajikistan."),
    ("AFG", "Kunar"): ("ISKP (Contested Pocket)", "AFG-ISKP", "South-Central Asia", COL_CRIMSON, "Attributed OSINT (ACLED / UNAMA)", "Attributed OSINT ISKP eastern mountain cells along the Durand Line."),
    ("AFG", "Nangarhar"): ("ISKP (Contested Pocket)", "AFG-ISKP", "South-Central Asia", COL_CRIMSON, "Attributed OSINT (ACLED / UNAMA)", "Attributed OSINT ISKP clandestine cells in eastern Nangarhar."),
    ("AFG", "Kunduz"): ("ISKP Northern Cell & Cross-Border Rocket Claims", "AFG-ISKP-NORTH", "South-Central Asia", COL_BLAZE, "Attributed OSINT (ACLED / Central Asia CT OSINT)", "Attributed OSINT claims of ISKP northern sleeper cells and episodic Amu Darya border security alerts."),
    ("AFG", "Kabul"): ("ISKP Clandestine Urban Attack Claims", "AFG-ISKP-KABUL", "South-Central Asia", COL_ROSE, "Attributed OSINT (ACLED / UNAMA)", "Attributed OSINT claims of sporadic ISKP urban IED/shooting attacks and AFF guerrilla strikes in Kabul."),
    ("AFG", "Herat"): ("Western Iran-Border Friction & ISKP Transit Claims", "AFG-HERAT-WEST", "South-Central Asia", COL_AMBER, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT reports of Iran-border water/customs skirmishes and sectarian attack claims in Herat."),

    # --- PAKISTAN (PAK) ---
    ("PAK", "Khyber Pakhtunkhwa"): ("TTP (Tehrik-i-Taliban Pakistan)", "PAK-TTP", "South-Central Asia", COL_BLAZE, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT TTP insurgent operational claims across southern and frontier Khyber Pakhtunkhwa."),
    ("PAK", "Federally Administered Tribal Areas"): ("TTP Waziristan–Bajaur Frontier Belt", "PAK-TTP", "South-Central Asia", COL_SIGNAL_RED, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT TTP Waziristan–Bajaur–Kurram frontier insurgent belt and cross-Durand artillery claims."),
    ("PAK", "Balochistan"): ("BLA / BLF Baloch Insurgent Pockets", "PAK-BLA", "South-Central Asia", COL_CRIMSON, "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT BLA / BLF rural highway, rail, and resource-corridor insurgent claims."),
    ("PAK", "Gilgit-Baltistan"): ("Northern High-Altitude Corridor & LoC Watch", "PAK-GB-WATCH", "South-Central Asia", COL_AMBER, "Attributed OSINT (South Asia Security OSINT)", "Attributed OSINT monitoring of high-altitude Line of Control security alerts and CPEC northern-corridor threats."),
    ("PAK", "Sindh"): ("Karachi–Interior Urban Militant & Separatist Claims", "PAK-SINDH-CELLS", "South-Central Asia", COL_ORANGE, "Attributed OSINT (ACLED / South Asia OSINT)", "Attributed OSINT reports of episodic BLA/SRA urban attacks and port-corridor security alerts in Sindh."),
}


def main():
    features = []
    per_country = {}
    per_faction = {}
    seen_ids = set()

    def add_feat(feat):
        pid = feat["properties"]["pocket_id"]
        assert pid not in seen_ids, f"Duplicate pocket_id: {pid}"
        seen_ids.add(pid)
        iso = feat["properties"]["country_iso"]
        fac = feat["properties"]["faction"]
        features.append(feat)
        per_country[iso] = per_country.get(iso, 0) + 1
        per_faction[f"{iso}:{fac}"] = per_faction.get(f"{iso}:{fac}", 0) + 1

    # 1. Ethiopia Admin-3 Woredas grouped into real operational pockets
    eth_woredas = json.loads(ETH_WOREDAS_PATH.read_text(encoding="utf-8"))
    by_zone = {}
    for f in eth_woredas.get("features", []):
        p = f.get("properties", {})
        key = (p.get("ADM1_NAME", "").strip(), p.get("ADM2_NAME", "").strip())
        by_zone.setdefault(key, []).append(f["geometry"])

    for pid, name, zone_specs, faction, fcode, color, src, summary in ETH_WOREDA_POCKETS:
        geoms = []
        for adm1, adm2_set in zone_specs:
            for a2 in sorted(adm2_set):
                matched = by_zone.get((adm1, a2), [])
                assert matched, f"No woredas found for {pid}: ({adm1!r}, {a2!r})"
                geoms.extend(matched)
        merged = merge_geoms_to_multipolygon(geoms, ndigits=3, min_step=0.022)
        add_feat(
            make_feature(
                pocket_id=pid,
                name=name,
                country_iso="ETH",
                faction=faction,
                faction_code=fcode,
                theater="Ethiopia",
                color=color,
                source_attribution=src,
                summary=summary,
                geometry=merged,
                geometry_source="eth_admin3_woredas",
                sub_units_count=len(geoms),
            )
        )

    # 2. Priority Admin-2 Subunits (DJI, EGY, SAU, SDN, SOM, SSD, YEM)
    ps_data = json.loads(PRIORITY_SUBUNITS_PATH.read_text(encoding="utf-8"))
    by_sub = {}
    for f in ps_data.get("features", []):
        p = f.get("properties", {})
        iso = (p.get("iso") or "").strip()
        if iso == "ERI":
            continue
        parent = (p.get("parent") or "").strip()
        sname = (p.get("name") or "").strip()
        by_sub.setdefault((iso, parent, sname), []).append(f["geometry"])

    for pid, name, iso, parent_specs, faction, fcode, theater, color, src, summary in PRIORITY_ADMIN2_POCKETS:
        geoms = []
        for parent, sub_set in parent_specs:
            for sname in sorted(sub_set):
                matched = by_sub.get((iso, parent, sname), [])
                assert matched, f"Unmatched priority Admin-2 subunit for {pid}: ({iso!r}, {parent!r}, {sname!r})"
                geoms.extend(matched)
        merged = merge_geoms_to_multipolygon(geoms, ndigits=3, min_step=0.018)
        add_feat(
            make_feature(
                pocket_id=pid,
                name=name,
                country_iso=iso,
                faction=faction,
                faction_code=fcode,
                theater=theater,
                color=color,
                source_attribution=src,
                summary=summary,
                geometry=merged,
                geometry_source="admin2_priority",
                sub_units_count=len(geoms),
            )
        )

    # 3. Load Admin-1 polygons from admin1-substate-horn.geojson + admin1-substate-horn.west.geojson
    adm1_index = {}
    for path in (ADMIN1_PATH, ADMIN1_WEST_PATH):
        data = json.loads(path.read_text(encoding="utf-8"))
        for f in data.get("features", []):
            p = f.get("properties", {})
            iso = (p.get("country_iso") or "").strip()
            if iso == "ERI":
                continue  # Strictly preserve 100% sovereign EDF control in Eritrea
            aname = (p.get("name") or "").strip()
            adm1_index.setdefault((iso, aname), []).append(f["geometry"])

    # 3a. Multi-district merged Admin-1 pockets (UGA, AZE)
    for pid, name, iso, aname_set, faction, fcode, theater, color, src, summary in MERGED_ADMIN1_POCKETS:
        geoms = []
        for aname in sorted(aname_set):
            matched = adm1_index.get((iso, aname), [])
            assert matched, f"Unmatched merged Admin-1 key for {pid}: ({iso!r}, {aname!r})"
            geoms.extend(matched)
        merged = merge_geoms_to_multipolygon(geoms, ndigits=3, min_step=0.014)
        add_feat(
            make_feature(
                pocket_id=pid,
                name=name,
                country_iso=iso,
                faction=faction,
                faction_code=fcode,
                theater=theater,
                color=color,
                source_attribution=src,
                summary=summary,
                geometry=merged,
                geometry_source="admin1",
                sub_units_count=len(geoms),
            )
        )

    # 3b. Single Admin-1 pockets across all remaining countries (merging split parts like AFG Parwan)
    for (iso, aname), (faction, fcode, theater, color, src, summary) in sorted(ADMIN1_POCKETS.items()):
        assert iso != "ERI", "SOVEREIGNTY VIOLATION: ERI in ADMIN1_POCKETS!"
        geoms = adm1_index.get((iso, aname), [])
        assert geoms, f"Unmatched Admin-1 pocket key: ({iso!r}, {aname!r})"
        if len(geoms) == 1:
            geom = clean_geometry(geoms[0], ndigits=3, min_step=0.016)
        else:
            geom = merge_geoms_to_multipolygon(geoms, ndigits=3, min_step=0.016)
        pid = f"{iso.lower()}-{slugify(fcode)}-{slugify(aname)}"
        add_feat(
            make_feature(
                pocket_id=pid,
                name=f"{aname} ({faction})",
                country_iso=iso,
                faction=faction,
                faction_code=fcode,
                theater=theater,
                color=color,
                source_attribution=src,
                summary=summary,
                geometry=geom,
                geometry_source="admin1",
                sub_units_count=len(geoms),
            )
        )

    # Strict QA & Berkeley Protocol assertions
    eri_count = sum(1 for f in features if f["properties"]["country_iso"] == "ERI")
    assert eri_count == 0, f"ERI pocket leaked: {eri_count}"
    assert len(per_country) == 44, f"Expected all 44 non-ERI macro countries, got {len(per_country)}"
    assert len(features) >= 220, f"Expected 220+ distinct pockets, got {len(features)}"
    assert all(f["properties"]["corroboration_status"] == "single_source_unverified" for f in features)
    assert all(f["properties"]["counts_in_totals"] is False for f in features)
    assert all(f["properties"]["badge"] == BADGE for f in features)
    assert all(f["properties"]["color"] in ALLOWED_OSINT_COLORS for f in features)
    assert all(f["geometry"]["type"] in {"Polygon", "MultiPolygon"} for f in features)

    fc = {
        "type": "FeatureCollection",
        "metadata": {
            "protocol": "Berkeley Protocol OSINT Separation",
            "corroboration_status": "single_source_unverified",
            "counts_in_totals": False,
            "badge": BADGE,
            "eri_non_edf_pockets": 0,
            "country_count": len(per_country),
            "feature_count": len(features),
            "as_of_utc": AS_OF,
        },
        "features": features,
    }
    OUT.write_text(json.dumps(fc, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
    size_bytes = OUT.stat().st_size
    size_mb = size_bytes / (1024.0 * 1024.0)
    assert size_bytes < MAX_BYTES, f"Output size {size_mb:.2f} MB exceeds 2.2 MB limit!"
    print(
        f"Wrote {len(features)} OSINT operational pockets across {len(per_country)}/44 non-ERI countries "
        f"(ERI={eri_count}, {size_bytes:,} bytes / {size_mb:.2f} MB) -> {OUT}"
    )
    print("Per-country counts:", dict(sorted(per_country.items())))


if __name__ == "__main__":
    main()
