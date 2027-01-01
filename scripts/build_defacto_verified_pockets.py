#!/usr/bin/env python3
"""
Deterministic Builder: Verified / Groundline Baseline De Facto Operational Pockets
(data/v1/geo/defacto-verified-pockets.geojson).

Derives 100% real sub-national polygons from:
  - ../Red Sea Intelligence Website/data/v1/geo/eth-woredas-admin3.geojson
  - ../Red Sea Intelligence Website/data/v1/geo/admin1-substate-horn.geojson

ZERO synthetic shapes (no circles, rectangles, or bounding boxes).
STRICT SOVEREIGNTY INVARIANT: 0 non-EDF pockets inside Eritrea (ISO: ERI).
All Somalia regions strictly use ISO: SOM.
ARDUF strictly inside ETH.
Output constrained to < 2.0 MB with 3-decimal rounded coordinates.
"""
import json
import math
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
PREFETCH_ROOT = ROOT.parent / "Red Sea Intelligence Website"
ADMIN1_PATH = PREFETCH_ROOT / "data/v1/geo/admin1-substate-horn.geojson"
ETH_WOREDAS_PATH = PREFETCH_ROOT / "data/v1/geo/eth-woredas-admin3.geojson"
OUT = ROOT / "data/v1/geo/defacto-verified-pockets.geojson"

AS_OF = "2027-01-01T00:00:00Z"
ALLOWED_STATUSES = {"verified_multi_source", "frontlines_groundline_baseline"}


def round_coords(coords, ndigits=3):
    if not coords:
        return coords
    if isinstance(coords[0], (int, float)):
        return [round(coords[0], ndigits), round(coords[1], ndigits)]
    return [round_coords(c, ndigits) for c in coords]


def simplify_ring(ring, min_step=0.01):
    """Lightweight vertex decimation preserving real irregular sub-national boundaries."""
    if len(ring) <= 8:
        return ring
    out = [ring[0]]
    lx, ly = ring[0][0], ring[0][1]
    for pt in ring[1:-1]:
        if abs(pt[0] - lx) >= min_step or abs(pt[1] - ly) >= min_step:
            out.append(pt)
            lx, ly = pt[0], pt[1]
    out.append(ring[-1])
    if len(out) < 4:
        return ring
    return out


def clean_geometry(geom, ndigits=3, min_step=0.01):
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


def merge_geoms_to_multipolygon(geoms, ndigits=3, min_step=0.012):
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
    actor_code,
    actor_label,
    theater,
    region_name,
    color,
    corroboration_status,
    source,
    summary,
    geometry,
    sub_units_count=1,
):
    assert country_iso != "ERI", "SOVEREIGNTY VIOLATION: Non-EDF pocket attempted inside Eritrea (ERI)!"
    assert corroboration_status in ALLOWED_STATUSES, f"Invalid status: {corroboration_status}"
    area = round(approx_area_km2(geometry), 1)
    return {
        "type": "Feature",
        "properties": {
            "pocket_id": pocket_id,
            "name": name,
            "country_iso": country_iso,
            "actor_code": actor_code,
            "actor_label": actor_label,
            "theater": theater,
            "region_name": region_name,
            "color": color,
            "corroboration_status": corroboration_status,
            "source": source,
            "as_of_utc": AS_OF,
            "counts_in_totals": True,
            "layer_tier": "defacto_verified",
            "plotted_on_primary_map": True,
            "sub_units_count": sub_units_count,
            "area_km2": area,
            "summary": summary,
        },
        "geometry": geometry,
    }


# Ethiopia real Admin-3 woreda operational pockets grouped by (ADM1_NAME, ADM2_NAME)
# Tuple: (pocket_id, name, adm1, adm2_set, actor_code, actor_label, color, status, source, summary)
ETH_WOREDA_POCKETS = [
    (
        "eth-fano-gojjam",
        "Amhara — Gojjam Operational Pocket (East/West/North Gojjam & Awi)",
        "Amhara",
        {"East Gojam", "West Gojam", "North Gojam", "Awi"},
        "ETH-AFNM-FANO",
        "AFNM / Fano",
        "#DC2626",
        "frontlines_groundline_baseline",
        "Frontlines.et / Multi-Source Groundline Baseline",
        "Irregular rural and highway operational pockets of AFNM / Fano units across Gojjam and Awi zones.",
    ),
    (
        "eth-fano-gondar",
        "Amhara — Gondar Operational Pocket (Central/North/South/West Gondar)",
        "Amhara",
        {"Central Gondar", "North Gondar", "South Gondar", "West Gondar"},
        "ETH-AFNM-FANO",
        "AFNM / Fano",
        "#DC2626",
        "frontlines_groundline_baseline",
        "Frontlines.et / Multi-Source Groundline Baseline",
        "Operational presence of AFNM / Fano formations across Gondar highland and western borderland woredas.",
    ),
    (
        "eth-fano-wollo",
        "Amhara — Wollo & Wag Hamra Pocket (North/South Wollo & Wag Hamra)",
        "Amhara",
        {"North Wello", "South Wello", "Wag Hamra"},
        "ETH-AFNM-FANO",
        "AFNM / Fano",
        "#DC2626",
        "frontlines_groundline_baseline",
        "Frontlines.et / Multi-Source Groundline Baseline",
        "Operational pockets of AFNM / Fano elements along eastern Amhara highland corridors.",
    ),
    (
        "eth-fano-north-shewa",
        "Amhara — North Shewa Operational Pocket",
        "Amhara",
        {"North Shewa (AM)"},
        "ETH-AFNM-FANO",
        "AFNM / Fano",
        "#DC2626",
        "frontlines_groundline_baseline",
        "Frontlines.et / Multi-Source Groundline Baseline",
        "Operational pockets of AFNM / Fano units in North Shewa (Amhara) north of the capital corridor.",
    ),
    (
        "eth-tdf-central-east",
        "Tigray — Central, Eastern & Mekelle Zone",
        "Tigray",
        {"Central", "Eastern", "Mekelle"},
        "ETH-TDF-TPLF",
        "TDF / TPLF",
        "#F59E0B",
        "frontlines_groundline_baseline",
        "Frontlines.et / Multi-Source Groundline Baseline",
        "Territorial administration and security control of TDF / TPLF structures across Central and Eastern Tigray.",
    ),
    (
        "eth-tdf-northwest",
        "Tigray — North Western Zone (Shire–Sheraro Belt)",
        "Tigray",
        {"North Western"},
        "ETH-TDF-TPLF",
        "TDF / TPLF",
        "#F59E0B",
        "frontlines_groundline_baseline",
        "Frontlines.et / Multi-Source Groundline Baseline",
        "Operational zone of TDF / TPLF formations across North Western Tigray.",
    ),
    (
        "eth-tdf-south",
        "Tigray — Southern & South Eastern Zone",
        "Tigray",
        {"Southern", "South Eastern"},
        "ETH-TDF-TPLF",
        "TDF / TPLF",
        "#F59E0B",
        "frontlines_groundline_baseline",
        "Frontlines.et / Multi-Source Groundline Baseline",
        "Operational presence of TDF / TPLF forces across Southern and South Eastern Tigray.",
    ),
    (
        "eth-ola-wellega",
        "Oromia — West Oromia / Wellega Pocket",
        "Oromia",
        {"West Wellega", "Kelem Wellega", "East Wellega", "Horo Gudru Wellega"},
        "ETH-OLA",
        "OLA",
        "#EA580C",
        "frontlines_groundline_baseline",
        "Frontlines.et / ACLED Multi-Source Baseline",
        "Insurgent operational pockets of OLA across the four Wellega zones of western Oromia.",
    ),
    (
        "eth-ola-west-shewa",
        "Oromia — West & North Shewa Contested Pocket",
        "Oromia",
        {"West Shewa", "North Shewa (OR)", "South West Shewa"},
        "ETH-OLA",
        "OLA",
        "#EA580C",
        "frontlines_groundline_baseline",
        "Frontlines.et / ACLED Multi-Source Baseline",
        "Rural operational pockets of OLA in West, North, and South West Shewa zones.",
    ),
    (
        "eth-ola-guji-borena",
        "Oromia — South Oromia (Guji & Borena Pocket)",
        "Oromia",
        {"Guji", "West Guji", "Borena"},
        "ETH-OLA",
        "OLA",
        "#EA580C",
        "frontlines_groundline_baseline",
        "Frontlines.et / ACLED Multi-Source Baseline",
        "Southern command operational pockets of OLA across Guji, West Guji, and Borena pastoral corridors.",
    ),
    (
        "eth-sidama-regional-force",
        "Sidama — Regional Security Zone",
        "Sidama",
        {"Central", "Eastern", "Hawassa town Admin", "Northern", "Southern"},
        "ETH-SIDAMA",
        "Sidama Regional Force",
        "#0D9488",
        "verified_multi_source",
        "Multi-Source Regional Security Baseline",
        "Sub-national regional security and administrative footprint of Sidama Regional Force.",
    ),
    (
        "eth-hadiya-zone",
        "Central Ethiopia — Hadiya Zone",
        "Central Ethiopia",
        {"Hadiya"},
        "ETH-HADIYA",
        "Hadiya Zone",
        "#0284C7",
        "verified_multi_source",
        "Multi-Source Regional Security Baseline",
        "Sub-national operational and civic-security zone covering Hadiya Zone in Central Ethiopia.",
    ),
    (
        "eth-bplm-assosa",
        "Benishangul-Gumuz — Assosa & Mao-Komo Pocket",
        "Benishangul-Gumuz",
        {"Assosa", "Mao-komo Special"},
        "ETH-BPLM",
        "Benishangul / BPLM",
        "#9333EA",
        "verified_multi_source",
        "ACLED / Multi-Source Borderland Baseline",
        "Borderland operational pockets associated with Benishangul / BPLM armed factions along the Blue Nile frontier.",
    ),
    (
        "eth-gumuz-metekel",
        "Benishangul-Gumuz — Metekel & Kamashi Pocket",
        "Benishangul-Gumuz",
        {"Metekel", "Kamashi"},
        "ETH-GUMUZ",
        "Gumuz",
        "#7C3AED",
        "verified_multi_source",
        "ACLED / Multi-Source Borderland Baseline",
        "Rural operational pockets of Gumuz armed factions in Metekel and Kamashi near the GERD corridor.",
    ),
    (
        "eth-onlf-somali-borderlands",
        "Somali Region — Ogaden / Eastern Borderlands (Jarar, Korahe, Doolo, Nogob)",
        "Somali",
        {"Jarar", "Korahe", "Doolo", "Nogob"},
        "ETH-ONLF",
        "ONLF",
        "#059669",
        "verified_multi_source",
        "Multi-Source Horn Borderland Baseline",
        "Political-security borderland footprint in eastern Somali Region adjacent to central Somalia.",
    ),
    (
        "eth-arduf-afar-borderlands",
        "Afar — Northern Borderlands (Kilbati / Zone 2 & Fanti / Zone 4)",
        "Afar",
        {"Kilbati /Zone 2", "Fanti /Zone 4"},
        "ETH-ARDUF",
        "ARDUF",
        "#CA8A04",
        "verified_multi_source",
        "Multi-Source Horn Borderland Baseline",
        "Borderland operational zone for ARDUF / Afar frontier militias in northern Afar (strictly inside ETH).",
    ),
]


# Admin-1 sub-national pockets derived from admin1-substate-horn.geojson
# Key: (country_iso, admin1_name) -> (actor_code, actor_label, theater, color, status, source, summary)
ADMIN1_POCKETS = {
    # --- SUDAN (SDN) ---
    ("SDN", "West Darfur"): ("SDN-RSF", "RSF", "Sudan", "#B91C1C", "verified_multi_source", "ACLED / Conflict Observatory Multi-Source Baseline", "RSF operational control across West Darfur and the El Geneina–Chad frontier."),
    ("SDN", "South Darfur"): ("SDN-RSF", "RSF", "Sudan", "#B91C1C", "verified_multi_source", "ACLED / Conflict Observatory Multi-Source Baseline", "RSF operational hub centered on Nyala and South Darfur logistics corridors."),
    ("SDN", "East Darfur"): ("SDN-RSF", "RSF", "Sudan", "#B91C1C", "verified_multi_source", "ACLED / Conflict Observatory Multi-Source Baseline", "RSF rear logistics and recruitment pocket across East Darfur (El Daein)."),
    ("SDN", "West Kordofan"): ("SDN-RSF", "RSF", "Sudan", "#B91C1C", "verified_multi_source", "ACLED / Conflict Observatory Multi-Source Baseline", "RSF operational pocket across West Kordofan oilfield and highway corridors."),
    ("SDN", "South Kordofan"): ("SDN-SPLMN-HILU", "SPLM-N al-Hilu", "Sudan", "#16A34A", "verified_multi_source", "ACLED / Multi-Source Baseline", "SPLM-N al-Hilu territorial stronghold across the Nuba Mountains and Kauda corridor."),
    ("SDN", "Blue Nile"): ("SDN-SPLMN-HILU", "SPLM-N al-Hilu", "Sudan", "#16A34A", "verified_multi_source", "ACLED / Multi-Source Baseline", "SPLM-N al-Hilu southern Blue Nile borderland pockets adjacent to Ethiopia and South Sudan."),
    ("SDN", "Central Darfur"): ("SDN-SLAAW", "SPLM-N al-Nur / SLA-AW", "Sudan", "#0D9488", "verified_multi_source", "UN Panel / Multi-Source Baseline", "SLA-AW (Abdul Wahid al-Nur) highland sanctuary centered on the Jebel Marra massif."),
    ("SDN", "North Darfur"): ("SDN-DJF", "Darfur Joint Force", "Sudan", "#2563EB", "verified_multi_source", "ACLED / Darfur Multi-Source Baseline", "Darfur Joint Force defensive and contested operational pockets around El Fasher and North Darfur."),

    # --- SOUTH SUDAN (SSD) ---
    ("SSD", "Unity"): ("SSD-SPLM-IO", "SPLM-IO", "South Sudan", "#EA580C", "verified_multi_source", "UNMISS / ACLED Multi-Source Baseline", "SPLM-IO operational pockets across Unity State oilfield borderlands."),
    ("SSD", "Upper Nile"): ("SSD-SPLM-IO", "SPLM-IO", "South Sudan", "#EA580C", "verified_multi_source", "UNMISS / ACLED Multi-Source Baseline", "SPLM-IO and allied contested operational zones along the Sobat–White Nile corridor."),
    ("SSD", "Jonglei"): ("SSD-WHITE-ARMY", "Nuer White Army", "South Sudan", "#D97706", "verified_multi_source", "UNMISS / ACLED Multi-Source Baseline", "Nuer White Army communal-militia operational belt across northern and central Jonglei."),

    # --- SOMALIA (SOM — STRICTLY ISO: SOM) ---
    ("SOM", "Awdal"): ("SOM-SL", "Somaliland", "Horn of Africa", "#0284C7", "frontlines_groundline_baseline", "Multi-Source Horn Groundline Baseline", "Somaliland de facto administrative and security jurisdiction in Awdal (ISO: SOM)."),
    ("SOM", "Woqooyi Galbeed"): ("SOM-SL", "Somaliland", "Horn of Africa", "#0284C7", "frontlines_groundline_baseline", "Multi-Source Horn Groundline Baseline", "Somaliland de facto core administrative zone centered on Hargeisa and Berbera (ISO: SOM)."),
    ("SOM", "Togdheer"): ("SOM-SL", "Somaliland", "Horn of Africa", "#0284C7", "frontlines_groundline_baseline", "Multi-Source Horn Groundline Baseline", "Somaliland de facto administrative and defense corridor centered on Burao (ISO: SOM)."),
    ("SOM", "Sool"): ("SOM-SSC", "SSC-Khatumo", "Horn of Africa", "#0D9488", "frontlines_groundline_baseline", "Multi-Source Horn Groundline Baseline", "SSC-Khatumo de facto administrative and security control centered on Las Anod (ISO: SOM)."),
    ("SOM", "Sanaag"): ("SOM-SSC", "SSC-Khatumo", "Horn of Africa", "#0D9488", "frontlines_groundline_baseline", "Multi-Source Horn Groundline Baseline", "SSC-Khatumo and contested eastern Sanaag highland corridor (ISO: SOM)."),
    ("SOM", "Nugaal"): ("SOM-PL", "Puntland", "Horn of Africa", "#2563EB", "frontlines_groundline_baseline", "Multi-Source Horn Groundline Baseline", "Puntland Federal Member State core administrative zone centered on Garowe (ISO: SOM)."),
    ("SOM", "Bari"): ("SOM-ISS", "ISIS-Somalia (Bari)", "Horn of Africa", "#7F1D1D", "verified_multi_source", "UN Monitoring Team / ACLED Baseline", "ISIS-Somalia mountain sanctuary in the Cal Miskaad / Golis range of Bari (ISO: SOM)."),
    ("SOM", "Mudug"): ("SOM-GM", "Galmudug", "Horn of Africa", "#CA8A04", "frontlines_groundline_baseline", "Multi-Source Horn Groundline Baseline", "Galmudug Federal Member State administrative and security belt in Mudug (ISO: SOM)."),
    ("SOM", "Hiraan"): ("SOM-HS", "Hirshabelle", "Horn of Africa", "#0891B2", "frontlines_groundline_baseline", "Multi-Source Horn Groundline Baseline", "Hirshabelle state and allied Macawiisley defense corridor across Hiraan (ISO: SOM)."),
    ("SOM", "Middle Shabelle"): ("SOM-HS", "Hirshabelle", "Horn of Africa", "#0891B2", "frontlines_groundline_baseline", "Multi-Source Horn Groundline Baseline", "Hirshabelle state administrative corridor centered on Jowhar (ISO: SOM)."),
    ("SOM", "Bay"): ("SOM-SW", "Southwest", "Horn of Africa", "#7C3AED", "frontlines_groundline_baseline", "Multi-Source Horn Groundline Baseline", "Southwest State core administrative hub centered on Baidoa (ISO: SOM)."),
    ("SOM", "Lower Shabelle"): ("SOM-SW", "Southwest", "Horn of Africa", "#7C3AED", "frontlines_groundline_baseline", "Multi-Source Horn Groundline Baseline", "Southwest State riverine corridor with contested rural pockets (ISO: SOM)."),
    ("SOM", "Lower Juba"): ("SOM-JL", "Jubaland", "Horn of Africa", "#16A34A", "frontlines_groundline_baseline", "Multi-Source Horn Groundline Baseline", "Jubaland Federal Member State coastal and Kismayo security zone (ISO: SOM)."),
    ("SOM", "Gedo"): ("SOM-JL", "Jubaland", "Horn of Africa", "#16A34A", "frontlines_groundline_baseline", "Multi-Source Horn Groundline Baseline", "Jubaland borderland security corridor across Gedo adjacent to Ethiopia and Kenya (ISO: SOM)."),
    ("SOM", "Middle Juba"): ("SOM-AS", "Al-Shabaab", "Horn of Africa", "#991B1B", "verified_multi_source", "UN Panel / ACLED Multi-Source Baseline", "Al-Shabaab core administrative and operational stronghold across Middle Juba (ISO: SOM)."),
    ("SOM", "Galgaduud"): ("SOM-AS", "Al-Shabaab", "Horn of Africa", "#991B1B", "verified_multi_source", "UN Panel / ACLED Multi-Source Baseline", "Al-Shabaab central Somalia pockets centered on El Bur and Galhareeri (ISO: SOM)."),
    ("SOM", "Bakool"): ("SOM-AS", "Al-Shabaab", "Horn of Africa", "#991B1B", "verified_multi_source", "UN Panel / ACLED Multi-Source Baseline", "Al-Shabaab contested rural insurgency pockets across Bakool (ISO: SOM)."),

    # --- YEMEN (YEM) ---
    ("YEM", "Sa'dah"): ("YEM-HOUTHI", "Ansar Allah", "Red Sea / Arabia", "#DC2626", "frontlines_groundline_baseline", "UN Panel / ACLED Multi-Source Baseline", "Ansar Allah northern highland heartland and missile-logistics base."),
    ("YEM", "Sana'a"): ("YEM-HOUTHI", "Ansar Allah", "Red Sea / Arabia", "#DC2626", "frontlines_groundline_baseline", "UN Panel / ACLED Multi-Source Baseline", "Ansar Allah highland military perimeter surrounding the capital basin."),
    ("YEM", "Sana'a City"): ("YEM-HOUTHI", "Ansar Allah", "Red Sea / Arabia", "#DC2626", "frontlines_groundline_baseline", "UN Panel / ACLED Multi-Source Baseline", "Ansar Allah de facto administrative capital."),
    ("YEM", "Al Hodeidah"): ("YEM-HOUTHI", "Ansar Allah", "Red Sea / Arabia", "#DC2626", "frontlines_groundline_baseline", "UN Panel / ACLED Multi-Source Baseline", "Ansar Allah Red Sea littoral launch and maritime-strike corridor."),
    ("YEM", "Hajjah"): ("YEM-HOUTHI", "Ansar Allah", "Red Sea / Arabia", "#DC2626", "frontlines_groundline_baseline", "UN Panel / ACLED Multi-Source Baseline", "Ansar Allah northwestern Red Sea borderland operational zone."),
    ("YEM", "Amran"): ("YEM-HOUTHI", "Ansar Allah", "Red Sea / Arabia", "#DC2626", "frontlines_groundline_baseline", "UN Panel / ACLED Multi-Source Baseline", "Ansar Allah highland recruitment and interior corridor."),
    ("YEM", "Dhamar"): ("YEM-HOUTHI", "Ansar Allah", "Red Sea / Arabia", "#DC2626", "frontlines_groundline_baseline", "UN Panel / ACLED Multi-Source Baseline", "Ansar Allah central highland stronghold."),
    ("YEM", "Ibb"): ("YEM-HOUTHI", "Ansar Allah", "Red Sea / Arabia", "#DC2626", "frontlines_groundline_baseline", "UN Panel / ACLED Multi-Source Baseline", "Ansar Allah southern highland control zone."),
    ("YEM", "Al Bayda"): ("YEM-HOUTHI", "Ansar Allah", "Red Sea / Arabia", "#DC2626", "frontlines_groundline_baseline", "UN Panel / ACLED Multi-Source Baseline", "Ansar Allah central frontline plateau bordering southern governorates."),
    ("YEM", "Al Jawf"): ("YEM-HOUTHI", "Ansar Allah", "Red Sea / Arabia", "#DC2626", "frontlines_groundline_baseline", "UN Panel / ACLED Multi-Source Baseline", "Ansar Allah northeastern desert frontline bordering Ma'rib."),
    ("YEM", "Al Mahwit"): ("YEM-HOUTHI", "Ansar Allah", "Red Sea / Arabia", "#DC2626", "frontlines_groundline_baseline", "UN Panel / ACLED Multi-Source Baseline", "Ansar Allah western escarpment highland control zone."),
    ("YEM", "Raymah"): ("YEM-HOUTHI", "Ansar Allah", "Red Sea / Arabia", "#DC2626", "frontlines_groundline_baseline", "UN Panel / ACLED Multi-Source Baseline", "Ansar Allah southwestern escarpment control zone."),
    ("YEM", "Ma'rib"): ("YEM-PLC", "PLC", "Red Sea / Arabia", "#16A34A", "frontlines_groundline_baseline", "UN Panel / ACLED Multi-Source Baseline", "PLC (Presidential Leadership Council) northeastern energy and military stronghold."),
    ("YEM", "Hadramawt"): ("YEM-PLC", "PLC", "Red Sea / Arabia", "#16A34A", "frontlines_groundline_baseline", "UN Panel / ACLED Multi-Source Baseline", "PLC / First Military Region eastern interior and coastal administration."),
    ("YEM", "Al Maharah"): ("YEM-PLC", "PLC", "Red Sea / Arabia", "#16A34A", "frontlines_groundline_baseline", "UN Panel / ACLED Multi-Source Baseline", "PLC eastern borderland administration adjacent to Oman."),
    ("YEM", "Aden"): ("YEM-STC", "STC", "Red Sea / Arabia", "#0284C7", "frontlines_groundline_baseline", "ACLED / Multi-Source Baseline", "STC (Southern Transitional Council) security and administrative hub on the Gulf of Aden."),
    ("YEM", "Lahj"): ("YEM-STC", "STC", "Red Sea / Arabia", "#0284C7", "frontlines_groundline_baseline", "ACLED / Multi-Source Baseline", "STC northern Aden buffer and Bab el-Mandab inland approach."),
    ("YEM", "Ad Dali'"): ("YEM-STC", "STC", "Red Sea / Arabia", "#0284C7", "frontlines_groundline_baseline", "ACLED / Multi-Source Baseline", "STC highland frontline facing Ansar Allah."),
    ("YEM", "Shabwah"): ("YEM-STC", "STC", "Red Sea / Arabia", "#0284C7", "frontlines_groundline_baseline", "ACLED / Multi-Source Baseline", "STC-aligned Giants Brigades and Shabwah Defense Forces energy corridor."),
    ("YEM", "Socotra"): ("YEM-STC", "STC", "Red Sea / Arabia", "#0284C7", "frontlines_groundline_baseline", "Multi-Source Regional Baseline", "STC de facto administrative control over the Socotra Archipelago."),
    ("YEM", "Ta'iz"): ("YEM-NAT-RES", "National Resistance", "Red Sea / Arabia", "#D97706", "frontlines_groundline_baseline", "ACLED / Multi-Source Baseline", "National Resistance (Joint West Coast Forces) Mocha–Bab el-Mandab littoral and Ta'iz front."),
    ("YEM", "Abyan"): ("YEM-AQAP", "AQAP", "Red Sea / Arabia", "#7F1D1D", "verified_multi_source", "ACLED / UN Counter-Terrorism Baseline", "AQAP mountain insurgency pockets in eastern Abyan contested by STC forces."),

    # --- CENTRAL AFRICAN REPUBLIC (CAF) ---
    ("CAF", "Vakaga Prefecture"): ("CAF-PRNC-MISIRIA", "PRNC / Misiria (RSF-Aligned)", "Central Africa", "#EA580C", "verified_multi_source", "UN MINUSCA / ACLED Baseline", "PRNC / Misiria cross-border armed pocket linking Vakaga to Darfur."),
    ("CAF", "Haute-Kotto Prefecture"): ("CAF-FPRC-CPC", "FPRC / CPC", "Central Africa", "#DC2626", "verified_multi_source", "UN MINUSCA / ACLED Baseline", "FPRC / CPC contested artisanal-mining and bush corridors."),
    ("CAF", "Haut-Mbomou Prefecture"): ("CAF-CPC", "CPC / Azande Periphery", "Central Africa", "#F97316", "verified_multi_source", "UN MINUSCA / ACLED Baseline", "CPC and local self-defense contested borderlands near South Sudan and DRC."),
    ("CAF", "Mbomou Prefecture"): ("CAF-CPC", "CPC", "Central Africa", "#F97316", "verified_multi_source", "UN MINUSCA / ACLED Baseline", "CPC rural insurgent pockets in southeastern CAR."),
    ("CAF", "Basse-Kotto Prefecture"): ("CAF-CPC", "CPC", "Central Africa", "#F97316", "verified_multi_source", "UN MINUSCA / ACLED Baseline", "CPC contested riverine corridors along the Ubangi frontier."),

    # --- CHAD (TCD) ---
    ("TCD", "Lac"): ("TCD-ISWAP", "ISWAP / Boko Haram", "Lake Chad", "#991B1B", "verified_multi_source", "ACLED / MNJTF Multi-Source Baseline", "ISWAP / Boko Haram island pockets in the Lake Chad basin."),
    ("TCD", "Tibesti"): ("TCD-FACT-NORTH", "FACT / Northern Borderland Militias", "Sahel", "#D97706", "verified_multi_source", "ACLED / Multi-Source Baseline", "Northern desert insurgency and artisanal-gold borderland corridor in Tibesti."),

    # --- DR CONGO (COD) ---
    ("COD", "North Kivu"): ("COD-M23-AFC", "M23 / AFC", "Great Lakes", "#DC2626", "verified_multi_source", "UN MONUSCO / ACLED Baseline", "M23 / Alliance Fleuve Congo operational control and frontline pockets across North Kivu."),
    ("COD", "South Kivu"): ("COD-M23-AFC", "M23 / AFC", "Great Lakes", "#DC2626", "verified_multi_source", "UN MONUSCO / ACLED Baseline", "M23 / AFC and allied Twirwaneho operational pockets in South Kivu."),
    ("COD", "Orientale"): ("COD-ADF-CODECO", "ADF / CODECO", "Great Lakes", "#EA580C", "verified_multi_source", "UN MONUSCO / ACLED Baseline", "ADF and CODECO insurgent operational pockets across Ituri and eastern Orientale."),

    # --- SAHEL & WEST AFRICA (MLI, BFA, NER, NGA) ---
    ("MLI", "Kidal"): ("MLI-AZAWAD-JNIM", "CSP-FLA (Azawad) / JNIM", "Sahel", "#D97706", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline", "CSP-FLA (Azawad) and JNIM contested desert pockets outside FAMa garrisons."),
    ("MLI", "Tombouctou"): ("MLI-AZAWAD-JNIM", "CSP-FLA (Azawad) / JNIM", "Sahel", "#D97706", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline", "JNIM and Azawad faction contested rural pockets across Tombouctou."),
    ("MLI", "Gao"): ("MLI-JNIM-ISGS", "JNIM / ISGS", "Sahel", "#DC2626", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline", "ISGS and JNIM tri-border operational pockets across Gao and Menaka approaches."),
    ("MLI", "Mopti"): ("MLI-JNIM-ISGS", "JNIM (Katiba Macina)", "Sahel", "#DC2626", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline", "JNIM Katiba Macina rural insurgency pockets across central Mali."),
    ("BFA", "Soum"): ("BFA-JNIM-ISGS", "JNIM / ISGS", "Sahel", "#DC2626", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline", "JNIM rural encirclement pocket in Soum Province."),
    ("BFA", "Oudalan"): ("BFA-JNIM-ISGS", "ISGS (Islamic State Sahel)", "Sahel", "#B91C1C", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline", "ISGS tri-border operational pocket in northern Oudalan."),
    ("BFA", "Séno"): ("BFA-JNIM-ISGS", "JNIM / ISGS", "Sahel", "#DC2626", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline", "JNIM / ISGS contested corridor around Dori."),
    ("BFA", "Yagha"): ("BFA-JNIM-ISGS", "ISGS / JNIM", "Sahel", "#B91C1C", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline", "ISGS / JNIM borderland operational pocket adjacent to Niger."),
    ("BFA", "Gnagna"): ("BFA-JNIM-ISGS", "JNIM", "Sahel", "#DC2626", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline", "JNIM eastern Burkina Faso operational pocket."),
    ("BFA", "Gourma"): ("BFA-JNIM-ISGS", "JNIM", "Sahel", "#DC2626", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline", "JNIM contested highway and rural pockets in Gourma."),
    ("BFA", "Tapoa"): ("BFA-JNIM-ISGS", "JNIM", "Sahel", "#DC2626", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline", "JNIM W-Park borderland sanctuary in Tapoa."),
    ("BFA", "Kompienga"): ("BFA-JNIM-ISGS", "JNIM", "Sahel", "#DC2626", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline", "JNIM southern corridor bordering Togo and Benin."),
    ("NER", "Tillabéri"): ("NER-ISGS", "ISGS (Islamic State Sahel)", "Sahel", "#B91C1C", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline", "ISGS tri-border operational pockets in western Tillabéri."),
    ("NER", "Diffa"): ("NER-ISWAP", "ISWAP / Boko Haram", "Lake Chad", "#991B1B", "verified_multi_source", "ACLED / MNJTF Multi-Source Baseline", "ISWAP Lake Chad basin cross-border pockets in Diffa."),
    ("NGA", "Borno State"): ("NGA-ISWAP", "ISWAP / Boko Haram", "Lake Chad", "#991B1B", "verified_multi_source", "ACLED / MNJTF Multi-Source Baseline", "ISWAP and JAS (Boko Haram) Lake Chad and Sambisa pockets in Borno."),
    ("NGA", "Yobe State"): ("NGA-ISWAP", "ISWAP", "Lake Chad", "#991B1B", "verified_multi_source", "ACLED / MNJTF Multi-Source Baseline", "ISWAP desert transit and ambush pockets in northern Yobe."),
    ("NGA", "Adamawa State"): ("NGA-ISWAP", "ISWAP / Boko Haram", "Lake Chad", "#991B1B", "verified_multi_source", "ACLED / MNJTF Multi-Source Baseline", "ISWAP Mandara-fringe spillover pockets in northern Adamawa."),
    ("NGA", "Zamfara State"): ("NGA-NW-ARMED", "NW Armed Groups", "West Africa", "#EA580C", "verified_multi_source", "ACLED / Multi-Source Baseline", "Northwestern armed group forest sanctuaries across Zamfara."),
    ("NGA", "Katsina State"): ("NGA-NW-ARMED", "NW Armed Groups", "West Africa", "#EA580C", "verified_multi_source", "ACLED / Multi-Source Baseline", "Northwestern armed group rural pockets in southern Katsina."),
    ("NGA", "Sokoto State"): ("NGA-NW-ARMED", "NW Armed Groups / Lakurawa", "West Africa", "#EA580C", "verified_multi_source", "ACLED / Multi-Source Baseline", "Cross-border Sahel-linked armed pockets in eastern and northern Sokoto."),

    # --- LIBYA (LBY) ---
    ("LBY", "Tripoli"): ("LBY-GNU", "GNU-Aligned Coalitions", "Maghreb", "#2563EB", "frontlines_groundline_baseline", "UNSMIL / ACLED Multi-Source Baseline", "GNU-aligned western armed coalition territorial zone."),
    ("LBY", "Misrata"): ("LBY-GNU", "GNU-Aligned Coalitions", "Maghreb", "#2563EB", "frontlines_groundline_baseline", "UNSMIL / ACLED Multi-Source Baseline", "Misrata brigade coalition maritime and security hub."),
    ("LBY", "Benghazi"): ("LBY-LNA", "LNA (Eastern Command)", "Maghreb", "#B91C1C", "frontlines_groundline_baseline", "UNSMIL / ACLED Multi-Source Baseline", "LNA Eastern Command core headquarters and Cyrenaica belt."),
    ("LBY", "Sirte"): ("LBY-LNA", "LNA (Eastern Command)", "Maghreb", "#B91C1C", "frontlines_groundline_baseline", "UNSMIL / ACLED Multi-Source Baseline", "LNA central ceasefire line and Oil Crescent western hinge."),
    ("LBY", "Sabha"): ("LBY-LNA", "LNA (Southern Command)", "Maghreb", "#B91C1C", "frontlines_groundline_baseline", "UNSMIL / ACLED Multi-Source Baseline", "LNA Fezzan southern desert command and Sahel transit hub."),
    ("LBY", "Kufra"): ("LBY-LNA", "LNA / Subul al-Salam", "Maghreb", "#B91C1C", "frontlines_groundline_baseline", "UNSMIL / ACLED Multi-Source Baseline", "LNA southeastern desert logistics node bordering Sudan and Chad."),

    # --- LEVANT & MESOPOTAMIA (SYR, IRQ, LBN, PSE) ---
    ("SYR", "As-Suwayda"): ("SYR-DRUZE", "Suwayda Druze Autonomy", "Levant", "#0D9488", "frontlines_groundline_baseline", "Multi-Source Levant Groundline Baseline", "Local Druze self-defense and autonomous civic-security pocket in As-Suwayda."),
    ("SYR", "Al-Hasakah"): ("SYR-SDF", "SDF / DAANES", "Levant", "#EAB308", "frontlines_groundline_baseline", "UN OCHA / Multi-Source Baseline", "SDF northeastern Syria core administrative and security zone."),
    ("SYR", "Al-Raqqah"): ("SYR-SDF", "SDF / DAANES", "Levant", "#EAB308", "frontlines_groundline_baseline", "UN OCHA / Multi-Source Baseline", "SDF Euphrates basin operational zone."),
    ("SYR", "Deir ez-Zor"): ("SYR-SDF", "SDF / Contested Euphrates", "Levant", "#EAB308", "frontlines_groundline_baseline", "UN OCHA / Multi-Source Baseline", "SDF eastern Euphrates pockets and tribal-contested corridors."),
    ("IRQ", "Erbil"): ("IRQ-KRG-KDP", "KRG (KDP Zone)", "Mesopotamia", "#CA8A04", "frontlines_groundline_baseline", "Multi-Source Regional Baseline", "Kurdistan Regional Government KDP / Peshmerga administrative zone."),
    ("IRQ", "Duhok"): ("IRQ-KRG-KDP", "KRG (KDP Zone)", "Mesopotamia", "#CA8A04", "frontlines_groundline_baseline", "Multi-Source Regional Baseline", "KRG KDP borderland zone with northern mountain counter-insurgency friction."),
    ("IRQ", "Sulaymaniyah"): ("IRQ-KRG-PUK", "KRG (PUK Zone)", "Mesopotamia", "#16A34A", "frontlines_groundline_baseline", "Multi-Source Regional Baseline", "KRG PUK administrative and security zone in eastern Iraqi Kurdistan."),
    ("LBN", "South"): ("LBN-SOUTH", "Hezbollah / Contested South", "Levant", "#EA580C", "verified_multi_source", "UNIFIL / Multi-Source Baseline", "Contested southern Lebanon Blue Line security zone."),
    ("LBN", "Nabatieh"): ("LBN-SOUTH", "Hezbollah / Contested South", "Levant", "#EA580C", "verified_multi_source", "UNIFIL / Multi-Source Baseline", "Contested Nabatieh–Litani operational corridor."),
    ("LBN", "Beqaa"): ("LBN-BEQAA", "Hezbollah / Contested Beqaa", "Levant", "#EA580C", "verified_multi_source", "Multi-Source Levant Baseline", "Beqaa Valley logistics and Syrian-border contested zone."),
    ("PSE", "Gaza"): ("PSE-GAZA", "Gaza Strip (Active Conflict)", "Levant", "#991B1B", "verified_multi_source", "UN OCHA / Multi-Source Baseline", "Active conflict and humanitarian monitoring zone in Gaza Strip."),
    ("PSE", "West Bank"): ("PSE-WB", "West Bank (Contested Pockets)", "Levant", "#D97706", "verified_multi_source", "UN OCHA / Multi-Source Baseline", "Contested urban and Area A/B/C operational pockets across the West Bank."),

    # --- SOUTH-CENTRAL ASIA (AFG, PAK) ---
    ("AFG", "Baghlan"): ("AFG-NRF", "NRF / Anti-IEA Pockets", "South-Central Asia", "#2563EB", "verified_multi_source", "ACLED / UNAMA Multi-Source Baseline", "NRF / AFF guerrilla pockets in Andarab and Baghlan highlands."),
    ("AFG", "Parwan"): ("AFG-NRF", "NRF / Anti-IEA Pockets", "South-Central Asia", "#2563EB", "verified_multi_source", "ACLED / UNAMA Multi-Source Baseline", "Anti-IEA resistance activity along the Salang–Panjshir approach."),
    ("AFG", "Badakhshan"): ("AFG-NRF", "NRF / Contested Frontier", "South-Central Asia", "#2563EB", "verified_multi_source", "ACLED / UNAMA Multi-Source Baseline", "Northeastern mountain pockets bordering Tajikistan."),
    ("AFG", "Kunar"): ("AFG-ISKP", "ISKP (Contested Pocket)", "South-Central Asia", "#7F1D1D", "verified_multi_source", "ACLED / UNAMA Multi-Source Baseline", "ISKP eastern mountain cells along the Durand Line."),
    ("AFG", "Nangarhar"): ("AFG-ISKP", "ISKP (Contested Pocket)", "South-Central Asia", "#7F1D1D", "verified_multi_source", "ACLED / UNAMA Multi-Source Baseline", "ISKP clandestine cells in eastern Nangarhar."),
    ("PAK", "Khyber Pakhtunkhwa"): ("PAK-TTP", "TTP (Tehrik-i-Taliban Pakistan)", "South-Central Asia", "#EA580C", "verified_multi_source", "ACLED / Multi-Source Baseline", "TTP insurgent operational pockets across southern and frontier KP."),
    ("PAK", "Federally Administered Tribal Areas"): ("PAK-TTP", "TTP (Tehrik-i-Taliban Pakistan)", "South-Central Asia", "#EA580C", "verified_multi_source", "ACLED / Multi-Source Baseline", "TTP Waziristan–Bajaur frontier insurgent belt."),
    ("PAK", "Balochistan"): ("PAK-BLA", "BLA / Baloch Insurgent Pockets", "South-Central Asia", "#D97706", "verified_multi_source", "ACLED / Multi-Source Baseline", "BLA / BLF rural highway and resource-corridor insurgent pockets."),
}


def main():
    features = []
    per_country = {}
    per_actor = {}

    # 1. Ethiopia real Admin-3 woredas grouped into operational pockets
    eth_woredas = json.loads(ETH_WOREDAS_PATH.read_text(encoding="utf-8"))
    by_zone = {}
    for f in eth_woredas.get("features", []):
        p = f.get("properties", {})
        key = (p.get("ADM1_NAME", ""), p.get("ADM2_NAME", ""))
        by_zone.setdefault(key, []).append(f["geometry"])

    for pid, name, adm1, adm2_set, acode, alabel, color, status, src, summary in ETH_WOREDA_POCKETS:
        geoms = []
        for a2 in sorted(adm2_set):
            geoms.extend(by_zone.get((adm1, a2), []))
        assert geoms, f"No woreda geometries found for {pid} ({adm1} / {adm2_set})"
        merged = merge_geoms_to_multipolygon(geoms, ndigits=3, min_step=0.012)
        feat = make_feature(
            pocket_id=pid,
            name=name,
            country_iso="ETH",
            actor_code=acode,
            actor_label=alabel,
            theater="Ethiopia",
            region_name=adm1,
            color=color,
            corroboration_status=status,
            source=src,
            summary=summary,
            geometry=merged,
            sub_units_count=len(geoms),
        )
        features.append(feat)
        per_country["ETH"] = per_country.get("ETH", 0) + 1
        per_actor[f"ETH:{alabel}"] = per_actor.get(f"ETH:{alabel}", 0) + 1

    # 2. Real Admin-1 sub-national pockets across the 45-country macro
    adm1_data = json.loads(ADMIN1_PATH.read_text(encoding="utf-8"))
    matched_keys = set()
    for f in adm1_data.get("features", []):
        p = f.get("properties", {})
        iso = p.get("country_iso", "")
        if iso == "ERI":
            continue  # Strictly preserve 100% sovereign EDF control in Eritrea
        aname = p.get("name", "")
        key = (iso, aname)
        if key not in ADMIN1_POCKETS or key in matched_keys:
            continue
        matched_keys.add(key)
        acode, alabel, theater, color, status, src, summary = ADMIN1_POCKETS[key]
        geom = clean_geometry(f["geometry"], ndigits=3, min_step=0.01)
        slug = aname.lower().replace(" ", "-").replace("'", "").replace("'", "")
        pid = f"{iso.lower()}-{acode.lower()}-{slug}"
        feat = make_feature(
            pocket_id=pid,
            name=f"{aname} — {alabel}",
            country_iso=iso,
            actor_code=acode,
            actor_label=alabel,
            theater=theater,
            region_name=aname,
            color=color,
            corroboration_status=status,
            source=src,
            summary=summary,
            geometry=geom,
            sub_units_count=1,
        )
        features.append(feat)
        per_country[iso] = per_country.get(iso, 0) + 1
        per_actor[f"{iso}:{alabel}"] = per_actor.get(f"{iso}:{alabel}", 0) + 1

    missing = set(ADMIN1_POCKETS.keys()) - matched_keys
    assert not missing, f"Unmatched Admin-1 pocket keys: {missing}"

    # Strict invariants
    assert all(f["properties"]["country_iso"] != "ERI" for f in features), "ERI pocket leaked!"
    assert all(f["properties"]["corroboration_status"] in ALLOWED_STATUSES for f in features)
    assert all(f["properties"]["as_of_utc"] == AS_OF for f in features)
    required_props = (
        "actor_code",
        "actor_label",
        "country_iso",
        "name",
        "color",
        "corroboration_status",
        "source",
        "as_of_utc",
    )
    for f in features:
        for k in required_props:
            assert f["properties"].get(k), f"Missing {k} on {f['properties'].get('pocket_id')}"
        assert f["geometry"]["type"] in {"Polygon", "MultiPolygon"}

    fc = {
        "type": "FeatureCollection",
        "metadata": {
            "layer": "defacto_verified_pockets",
            "description": "Verified multi-source and Groundline/Frontlines.et baseline de facto operational pockets derived exclusively from real sub-national polygons.",
            "eri_non_edf_pockets": 0,
            "somalia_iso_invariant": "SOM",
            "synthetic_shapes": 0,
            "as_of_utc": AS_OF,
            "feature_count": len(features),
            "country_count": len(per_country),
        },
        "features": features,
    }
    OUT.write_text(json.dumps(fc, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
    size_bytes = OUT.stat().st_size
    size_kb = size_bytes / 1024.0
    size_mb = size_bytes / (1024.0 * 1024.0)
    assert size_bytes < 2 * 1024 * 1024, f"Output exceeds 2.0 MB limit: {size_mb:.2f} MB"

    print(f"Wrote {len(features)} verified/baseline pockets across {len(per_country)} countries ({size_kb:.1f} KB / {size_mb:.3f} MB) -> {OUT}")
    print("Per-country counts:", dict(sorted(per_country.items())))
    print("Per-actor counts:", dict(sorted(per_actor.items())))


if __name__ == "__main__":
    main()
