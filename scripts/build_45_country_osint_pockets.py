#!/usr/bin/env python3
"""
Deterministic Builder: Berkeley-Protocol-Compliant 45-Country Attributed OSINT Operational Pockets
(data/v1/geo/osint-pockets-45.geojson).

Derives 100% real sub-national polygons from:
  - ../Red Sea Intelligence Website/data/v1/geo/admin1-substate-horn.geojson
  - ../Red Sea Intelligence Website/data/v1/geo/eth-woredas-admin3.geojson
ZERO synthetic circles, rectangles, or bounding boxes.
STRICT SOVEREIGNTY INVARIANT: 0 non-EDF pockets inside Eritrea (ISO: ERI).
"""
import json
import math
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
PREFETCH_ROOT = ROOT.parent / "Red Sea Intelligence Website"
ADMIN1_PATH = PREFETCH_ROOT / "data/v1/geo/admin1-substate-horn.geojson"
ETH_WOREDAS_PATH = PREFETCH_ROOT / "data/v1/geo/eth-woredas-admin3.geojson"
OUT = ROOT / "data/v1/geo/osint-pockets-45.geojson"

AS_OF = "2027-01-01T00:00:00Z"
BADGE = "Attributed OSINT — Treat With Caution"


def round_coords(coords, ndigits=3):
    if not coords:
        return coords
    if isinstance(coords[0], (int, float)):
        return [round(coords[0], ndigits), round(coords[1], ndigits)]
    return [round_coords(c, ndigits) for c in coords]


def simplify_ring(ring, min_step=0.008):
    """Lightweight vertex decimation preserving real sub-national shape while keeping payload crisp."""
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


def clean_geometry(geom, ndigits=3, min_step=0.008):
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


def merge_geoms_to_multipolygon(geoms, ndigits=3, min_step=0.01):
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
    sub_units_count=1,
):
    assert country_iso != "ERI", "SOVEREIGNTY VIOLATION: Non-EDF pocket attempted inside Eritrea (ERI)!"
    area = round(approx_area_km2(geometry), 1)
    return {
        "type": "Feature",
        "properties": {
            "pocket_id": pocket_id,
            "name": name,
            "country_iso": country_iso,
            "faction": faction,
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
            "source_attribution": source_attribution,
            "sub_units_count": sub_units_count,
            "area_km2": area,
            "as_of_utc": AS_OF,
            "summary": summary,
        },
        "geometry": geometry,
    }


# Ethiopia sub-national pockets derived from real Admin-3 woredas grouped by ADM1/ADM2 zones
# (pocket_id, name, adm1, adm2_set, faction, faction_code, color, source, summary)
ETH_WOREDA_POCKETS = [
    (
        "eth-fano-gojjam",
        "Amhara — Gojjam Operational Pocket (East/West/North Gojjam & Awi)",
        "Amhara",
        {"East Gojam", "West Gojam", "North Gojam", "Awi"},
        "AFNM / Fano",
        "ETH-AFNM-FANO",
        "#DC2626",
        "Attributed OSINT (ACLED / Regional Open-Source Reporting)",
        "Attributed OSINT rural and highway operational pockets of AFNM / Fano units across Gojjam and Awi zones.",
    ),
    (
        "eth-fano-gondar",
        "Amhara — Gondar Operational Pocket (Central/North/South/West Gondar)",
        "Amhara",
        {"Central Gondar", "North Gondar", "South Gondar", "West Gondar"},
        "AFNM / Fano",
        "ETH-AFNM-FANO",
        "#DC2626",
        "Attributed OSINT (ACLED / Regional Open-Source Reporting)",
        "Attributed OSINT operational presence of AFNM / Fano formations across Gondar highland and borderland woredas.",
    ),
    (
        "eth-fano-wollo",
        "Amhara — Wollo & Wag Hamra Pocket (North/South Wollo & Wag Hamra)",
        "Amhara",
        {"North Wello", "South Wello", "Wag Hamra"},
        "AFNM / Fano",
        "ETH-AFNM-FANO",
        "#DC2626",
        "Attributed OSINT (ACLED / Regional Open-Source Reporting)",
        "Attributed OSINT operational pockets of AFNM / Fano elements along eastern Amhara highland corridors.",
    ),
    (
        "eth-fano-shewa",
        "Amhara — North Shewa Operational Pocket",
        "Amhara",
        {"North Shewa (AM)"},
        "AFNM / Fano",
        "ETH-AFNM-FANO",
        "#DC2626",
        "Attributed OSINT (ACLED / Regional Open-Source Reporting)",
        "Attributed OSINT operational pockets of AFNM / Fano units in North Shewa (Amhara) north of the capital corridor.",
    ),
    (
        "eth-tdf-central-east",
        "Tigray — Central, Eastern & Mekelle Zone",
        "Tigray",
        {"Central", "Eastern", "Mekelle"},
        "TDF / TPLF",
        "ETH-TDF-TPLF",
        "#D97706",
        "Attributed OSINT (Regional Open-Source Reporting)",
        "Attributed OSINT territorial administration and security presence of TDF / TPLF structures across Central and Eastern Tigray.",
    ),
    (
        "eth-tdf-northwest",
        "Tigray — North Western Zone",
        "Tigray",
        {"North Western"},
        "TDF / TPLF",
        "ETH-TDF-TPLF",
        "#D97706",
        "Attributed OSINT (Regional Open-Source Reporting)",
        "Attributed OSINT operational zone of TDF / TPLF units across North Western Tigray (Shire–Sheraro belt).",
    ),
    (
        "eth-tdf-south",
        "Tigray — Southern & South Eastern Zone",
        "Tigray",
        {"Southern", "South Eastern"},
        "TDF / TPLF",
        "ETH-TDF-TPLF",
        "#D97706",
        "Attributed OSINT (Regional Open-Source Reporting)",
        "Attributed OSINT operational presence of TDF / TPLF forces in Southern and South Eastern Tigray.",
    ),
    (
        "eth-ola-wellega",
        "Oromia — West Oromia / Wellega Pocket",
        "Oromia",
        {"West Wellega", "Kelem Wellega", "East Wellega", "Horo Gudru Wellega"},
        "OLA (Oromo Liberation Army)",
        "ETH-OLA",
        "#EA580C",
        "Attributed OSINT (ACLED / Regional Open-Source Reporting)",
        "Attributed OSINT insurgent operational pockets of OLA across the four Wellega zones of western Oromia.",
    ),
    (
        "eth-ola-shewa",
        "Oromia — West & North Shewa Contested Pocket",
        "Oromia",
        {"West Shewa", "North Shewa (OR)", "South West Shewa"},
        "OLA (Oromo Liberation Army)",
        "ETH-OLA",
        "#EA580C",
        "Attributed OSINT (ACLED / Regional Open-Source Reporting)",
        "Attributed OSINT rural operational pockets of OLA in West, North, and South West Shewa zones.",
    ),
    (
        "eth-ola-guji-borena",
        "Oromia — South Oromia (Guji & Borena Pocket)",
        "Oromia",
        {"Guji", "West Guji", "Borena"},
        "OLA (Oromo Liberation Army)",
        "ETH-OLA",
        "#EA580C",
        "Attributed OSINT (ACLED / Regional Open-Source Reporting)",
        "Attributed OSINT southern command pockets of OLA across Guji, West Guji, and Borena pastoral corridors.",
    ),
    (
        "eth-sidama-zone",
        "Sidama — Regional Security Zone",
        "Sidama",
        {"Central", "Eastern", "Hawassa town Admin", "Northern", "Southern"},
        "Sidama Regional Zone",
        "ETH-SIDAMA",
        "#0D9488",
        "Attributed OSINT (Sub-National Administrative & Security Monitoring)",
        "Attributed OSINT sub-national regional security footprint across Sidama regional state zones.",
    ),
    (
        "eth-hadiya-zone",
        "Central Ethiopia — Hadiya Zone",
        "Central Ethiopia",
        {"Hadiya"},
        "Hadiya Zone",
        "ETH-HADIYA",
        "#0284C7",
        "Attributed OSINT (Sub-National Administrative & Security Monitoring)",
        "Attributed OSINT sub-national operational and civic-security monitoring pocket covering Hadiya Zone.",
    ),
    (
        "eth-bplm-assosa",
        "Benishangul-Gumuz — Assosa & Mao-Komo Pocket",
        "Benishangul-Gumuz",
        {"Assosa", "Mao-komo Special"},
        "Benishangul / BPLM",
        "ETH-BPLM",
        "#9333EA",
        "Attributed OSINT (ACLED / Borderland Open-Source Reporting)",
        "Attributed OSINT borderland pockets associated with BPLM / Benishangul armed factions along the Blue Nile–Sudan frontier.",
    ),
    (
        "eth-gumuz-metekel",
        "Benishangul-Gumuz — Metekel & Kamashi Pocket",
        "Benishangul-Gumuz",
        {"Metekel", "Kamashi"},
        "Gumuz Armed Factions",
        "ETH-GUMUZ",
        "#7C3AED",
        "Attributed OSINT (ACLED / Borderland Open-Source Reporting)",
        "Attributed OSINT rural pockets of Gumuz armed groups in Metekel and Kamashi near the GERD corridor.",
    ),
    (
        "eth-onlf-somali-borderlands",
        "Somali Region — Ogaden / Eastern Borderlands (Jarar, Korahe, Doolo, Nogob)",
        "Somali",
        {"Jarar", "Korahe", "Doolo", "Nogob"},
        "ONLF / Borderland Presence",
        "ETH-ONLF",
        "#059669",
        "Attributed OSINT (Horn Borderland Open-Source Monitoring)",
        "Attributed OSINT political-security borderland footprint in eastern Somali Region adjacent to central Somalia.",
    ),
    (
        "eth-arduf-afar-borderlands",
        "Afar — Northern Borderlands (Kilbati / Zone 2 & Fanti / Zone 4)",
        "Afar",
        {"Kilbati /Zone 2", "Fanti /Zone 4"},
        "ARDUF / Afar Borderlands",
        "ETH-ARDUF",
        "#CA8A04",
        "Attributed OSINT (Horn Borderland Open-Source Monitoring)",
        "Attributed OSINT operational borderland monitoring zone for ARDUF / Afar frontier militias in northern Afar (strictly inside ETH).",
    ),
]


# Admin-1 sub-national OSINT pockets from admin1-substate-horn.geojson
# Key: (country_iso, admin1_name) -> (faction, faction_code, theater, color, source, summary)
ADMIN1_POCKETS = {
    # --- SUDAN (SDN) ---
    ("SDN", "West Darfur"): ("RSF (Rapid Support Forces)", "SDN-RSF", "Sudan", "#B91C1C", "Attributed OSINT (ACLED / Conflict Observatory)", "Attributed OSINT RSF operational control across West Darfur and the El Geneina–Chad frontier."),
    ("SDN", "South Darfur"): ("RSF (Rapid Support Forces)", "SDN-RSF", "Sudan", "#B91C1C", "Attributed OSINT (ACLED / Conflict Observatory)", "Attributed OSINT RSF operational hub centered on Nyala and South Darfur logistics lines."),
    ("SDN", "East Darfur"): ("RSF (Rapid Support Forces)", "SDN-RSF", "Sudan", "#B91C1C", "Attributed OSINT (ACLED / Conflict Observatory)", "Attributed OSINT RSF rear logistics and recruitment pocket across East Darfur (El Daein)."),
    ("SDN", "West Kordofan"): ("RSF (Rapid Support Forces)", "SDN-RSF", "Sudan", "#B91C1C", "Attributed OSINT (ACLED / Conflict Observatory)", "Attributed OSINT RSF operational pocket across West Kordofan oilfield and highway corridors."),
    ("SDN", "Central Darfur"): ("SPLM-N al-Nur / SLA-AW", "SDN-SLAAW", "Sudan", "#0D9488", "Attributed OSINT (UN Panel / Regional OSINT)", "Attributed OSINT SLA-AW (Abdul Wahid al-Nur) highland sanctuary centered on the Jebel Marra massif."),
    ("SDN", "North Darfur"): ("Darfur Joint Force", "SDN-DJF", "Sudan", "#2563EB", "Attributed OSINT (ACLED / Darfur OSINT)", "Attributed OSINT Darfur Joint Force defensive and contested operational pockets around El Fasher and North Darfur."),
    ("SDN", "South Kordofan"): ("SPLM-N al-Hilu", "SDN-SPLMN-HILU", "Sudan", "#16A34A", "Attributed OSINT (ACLED / Nuba OSINT)", "Attributed OSINT SPLM-N al-Hilu stronghold across the Nuba Mountains and Kauda corridor."),
    ("SDN", "Blue Nile"): ("SPLM-N al-Hilu", "SDN-SPLMN-HILU", "Sudan", "#16A34A", "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT SPLM-N al-Hilu southern Blue Nile borderland pockets adjacent to Ethiopia and South Sudan."),

    # --- SOUTH SUDAN (SSD) ---
    ("SSD", "Unity"): ("SPLM-IO", "SSD-SPLM-IO", "South Sudan", "#EA580C", "Attributed OSINT (UNMISS / ACLED)", "Attributed OSINT SPLM-IO operational pockets across Unity State oilfield borderlands."),
    ("SSD", "Upper Nile"): ("SPLM-IO", "SSD-SPLM-IO", "South Sudan", "#EA580C", "Attributed OSINT (UNMISS / ACLED)", "Attributed OSINT SPLM-IO and allied Nuer militia contested zones along the Sobat–White Nile corridor."),
    ("SSD", "Jonglei"): ("Nuer White Army", "SSD-WHITE-ARMY", "South Sudan", "#D97706", "Attributed OSINT (UNMISS / ACLED)", "Attributed OSINT Nuer White Army communal-militia operational belt across northern and central Jonglei."),

    # --- SOMALIA (SOM — STRICTLY ISO: SOM) ---
    ("SOM", "Middle Juba"): ("Al-Shabaab", "SOM-AS", "Horn of Africa", "#991B1B", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Al-Shabaab core administrative stronghold in Middle Juba (ISO: SOM)."),
    ("SOM", "Lower Juba"): ("Al-Shabaab", "SOM-AS", "Horn of Africa", "#991B1B", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Al-Shabaab rural operational pockets inland from Kismayo (ISO: SOM)."),
    ("SOM", "Lower Shabelle"): ("Al-Shabaab", "SOM-AS", "Horn of Africa", "#991B1B", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Al-Shabaab contested riverine pockets outside SNA/ATMIS garrisons (ISO: SOM)."),
    ("SOM", "Middle Shabelle"): ("Al-Shabaab", "SOM-AS", "Horn of Africa", "#991B1B", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Al-Shabaab rural transit and ambush pockets in Middle Shabelle (ISO: SOM)."),
    ("SOM", "Bay"): ("Al-Shabaab", "SOM-AS", "Horn of Africa", "#991B1B", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Al-Shabaab rural pockets surrounding Baidoa supply routes (ISO: SOM)."),
    ("SOM", "Bakool"): ("Al-Shabaab", "SOM-AS", "Horn of Africa", "#991B1B", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Al-Shabaab contested borderland pockets in Bakool (ISO: SOM)."),
    ("SOM", "Gedo"): ("Al-Shabaab", "SOM-AS", "Horn of Africa", "#991B1B", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Al-Shabaab rural operational pockets in southern Gedo (ISO: SOM)."),
    ("SOM", "Hiraan"): ("Al-Shabaab", "SOM-AS", "Horn of Africa", "#991B1B", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Al-Shabaab eastern Hiraan pockets contested by SNA and Macawiisley militias (ISO: SOM)."),
    ("SOM", "Galgaduud"): ("Al-Shabaab", "SOM-AS", "Horn of Africa", "#991B1B", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Al-Shabaab central Galmudug pockets around El Bur and Galhareeri (ISO: SOM)."),
    ("SOM", "Bari"): ("ISIS-Somalia (ISS)", "SOM-ISS", "Horn of Africa", "#7F1D1D", "Attributed OSINT (ACLED / UN Monitoring Team)", "Attributed OSINT ISIS-Somalia mountain sanctuary in the Cal Miskaad / Golis range of Bari (ISO: SOM)."),

    # --- YEMEN (YEM) ---
    ("YEM", "Sa'dah"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", "#DC2626", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah northern highland heartland and missile-logistics base."),
    ("YEM", "Sana'a"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", "#DC2626", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah highland military perimeter around the capital basin."),
    ("YEM", "Sana'a City"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", "#DC2626", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah de facto administrative capital."),
    ("YEM", "Al Hodeidah"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", "#DC2626", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah Red Sea littoral launch and maritime-strike corridor."),
    ("YEM", "Hajjah"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", "#DC2626", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah northwestern Red Sea borderland operational zone."),
    ("YEM", "Amran"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", "#DC2626", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah highland recruitment and interior corridor."),
    ("YEM", "Dhamar"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", "#DC2626", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah central highland stronghold."),
    ("YEM", "Ibb"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", "#DC2626", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah southern highland control zone."),
    ("YEM", "Al Bayda"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", "#DC2626", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah central frontline plateau bordering southern governorates."),
    ("YEM", "Al Jawf"): ("Ansar Allah (Houthis)", "YEM-HOUTHI", "Red Sea / Arabia", "#DC2626", "Attributed OSINT (ACLED / UN Panel)", "Attributed OSINT Ansar Allah northeastern desert frontline bordering Ma'rib."),
    ("YEM", "Aden"): ("STC (Southern Transitional Council)", "YEM-STC", "Red Sea / Arabia", "#0284C7", "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT STC security and administrative hub on the Gulf of Aden."),
    ("YEM", "Lahj"): ("STC (Southern Transitional Council)", "YEM-STC", "Red Sea / Arabia", "#0284C7", "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT STC northern Aden buffer and Bab el-Mandab approach."),
    ("YEM", "Ad Dali'"): ("STC (Southern Transitional Council)", "YEM-STC", "Red Sea / Arabia", "#0284C7", "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT STC highland frontline facing Ansar Allah."),
    ("YEM", "Shabwah"): ("STC (Southern Transitional Council)", "YEM-STC", "Red Sea / Arabia", "#0284C7", "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT STC-aligned Giants Brigades / Shabwah Defense Forces energy corridor."),
    ("YEM", "Socotra"): ("STC (Southern Transitional Council)", "YEM-STC", "Red Sea / Arabia", "#0284C7", "Attributed OSINT (Regional OSINT)", "Attributed OSINT STC administrative control over the Socotra Archipelago."),
    ("YEM", "Abyan"): ("AQAP (Contested Pocket)", "YEM-AQAP", "Red Sea / Arabia", "#7F1D1D", "Attributed OSINT (ACLED / CT OSINT)", "Attributed OSINT AQAP rural mountain pockets in eastern Abyan contested by STC forces."),
    ("YEM", "Hadramawt"): ("AQAP / Contested Interior", "YEM-AQAP", "Red Sea / Arabia", "#7F1D1D", "Attributed OSINT (ACLED / CT OSINT)", "Attributed OSINT AQAP sleeper and desert transit pockets in Wadi Hadramawt."),

    # --- CENTRAL AFRICAN REPUBLIC (CAF) ---
    ("CAF", "Vakaga Prefecture"): ("PRNC / Misiria (RSF-Aligned)", "CAF-PRNC-MISIRIA", "Central Africa", "#EA580C", "Attributed OSINT (ACLED / UN MINUSCA)", "Attributed OSINT PRNC / Misiria cross-border armed pocket linking Vakaga to Darfur."),
    ("CAF", "Haute-Kotto Prefecture"): ("FPRC / CPC", "CAF-FPRC-CPC", "Central Africa", "#DC2626", "Attributed OSINT (ACLED / UN MINUSCA)", "Attributed OSINT FPRC / CPC contested artisanal-mining and bush corridors."),
    ("CAF", "Haut-Mbomou Prefecture"): ("CPC / Azande Periphery", "CAF-CPC", "Central Africa", "#F97316", "Attributed OSINT (ACLED / UN MINUSCA)", "Attributed OSINT CPC and local self-defense contested borderlands near South Sudan and DRC."),
    ("CAF", "Mbomou Prefecture"): ("CPC (Coalition of Patriots for Change)", "CAF-CPC", "Central Africa", "#F97316", "Attributed OSINT (ACLED / UN MINUSCA)", "Attributed OSINT CPC rural insurgent pockets in southeastern CAR."),
    ("CAF", "Basse-Kotto Prefecture"): ("CPC (Coalition of Patriots for Change)", "CAF-CPC", "Central Africa", "#F97316", "Attributed OSINT (ACLED / UN MINUSCA)", "Attributed OSINT CPC contested riverine corridors along the Ubangi frontier."),

    # --- DR CONGO (COD) ---
    ("COD", "North Kivu"): ("M23 / AFC", "COD-M23-AFC", "Great Lakes", "#DC2626", "Attributed OSINT (UN MONUSCO / ACLED)", "Attributed OSINT M23 / Alliance Fleuve Congo operational advance and territorial pockets across North Kivu."),
    ("COD", "South Kivu"): ("M23 / AFC", "COD-M23-AFC", "Great Lakes", "#DC2626", "Attributed OSINT (UN MONUSCO / ACLED)", "Attributed OSINT M23 / AFC and allied Twirwaneho contested pockets in South Kivu."),
    ("COD", "Orientale"): ("ADF / CODECO", "COD-ADF-CODECO", "Great Lakes", "#EA580C", "Attributed OSINT (UN MONUSCO / ACLED)", "Attributed OSINT ADF and CODECO insurgent operational pockets across Ituri and eastern Orientale."),

    # --- SAHEL & WEST AFRICA (MLI, BFA, NER, NGA, TCD) ---
    ("MLI", "Kidal"): ("CSP-FLA (Azawad) / JNIM", "MLI-AZAWAD-JNIM", "Sahel", "#D97706", "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT CSP-FLA (Azawad) and JNIM contested desert pockets outside FAMa garrisons."),
    ("MLI", "Tombouctou"): ("CSP-FLA (Azawad) / JNIM", "MLI-AZAWAD-JNIM", "Sahel", "#D97706", "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT JNIM and Azawad faction contested rural pockets across Tombouctou."),
    ("MLI", "Gao"): ("JNIM / ISGS", "MLI-JNIM-ISGS", "Sahel", "#DC2626", "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT ISGS and JNIM tri-border operational pockets in Gao and Menaka approaches."),
    ("MLI", "Mopti"): ("JNIM (Katiba Macina)", "MLI-JNIM-ISGS", "Sahel", "#DC2626", "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT JNIM Katiba Macina rural insurgency pockets across central Mali."),
    ("BFA", "Soum"): ("JNIM / ISGS", "BFA-JNIM-ISGS", "Sahel", "#DC2626", "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT JNIM rural encirclement pocket in Soum Province."),
    ("BFA", "Oudalan"): ("ISGS (Islamic State Sahel)", "BFA-JNIM-ISGS", "Sahel", "#B91C1C", "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT ISGS tri-border operational pocket in northern Oudalan."),
    ("BFA", "Séno"): ("JNIM / ISGS", "BFA-JNIM-ISGS", "Sahel", "#DC2626", "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT JNIM / ISGS contested corridor around Dori."),
    ("BFA", "Yagha"): ("ISGS / JNIM", "BFA-JNIM-ISGS", "Sahel", "#B91C1C", "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT ISGS / JNIM borderland operational pocket adjacent to Niger."),
    ("BFA", "Gnagna"): ("JNIM", "BFA-JNIM-ISGS", "Sahel", "#DC2626", "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT JNIM eastern Burkina Faso operational pocket."),
    ("BFA", "Gourma"): ("JNIM", "BFA-JNIM-ISGS", "Sahel", "#DC2626", "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT JNIM contested highway and rural pockets in Gourma."),
    ("BFA", "Tapoa"): ("JNIM", "BFA-JNIM-ISGS", "Sahel", "#DC2626", "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT JNIM W-Park borderland sanctuary in Tapoa."),
    ("BFA", "Kompienga"): ("JNIM", "BFA-JNIM-ISGS", "Sahel", "#DC2626", "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT JNIM southern corridor bordering Togo and Benin."),
    ("NER", "Tillabéri"): ("ISGS (Islamic State Sahel)", "NER-ISGS", "Sahel", "#B91C1C", "Attributed OSINT (ACLED / Sahel OSINT)", "Attributed OSINT ISGS tri-border operational pockets in western Tillabéri."),
    ("NER", "Diffa"): ("ISWAP / Boko Haram", "NER-ISWAP", "Lake Chad", "#991B1B", "Attributed OSINT (ACLED / MNJTF)", "Attributed OSINT ISWAP Lake Chad basin cross-border pockets in Diffa."),
    ("NGA", "Borno State"): ("ISWAP / Boko Haram", "NGA-ISWAP", "Lake Chad", "#991B1B", "Attributed OSINT (ACLED / MNJTF)", "Attributed OSINT ISWAP and JAS (Boko Haram) Lake Chad and Sambisa pockets in Borno."),
    ("NGA", "Yobe State"): ("ISWAP", "NGA-ISWAP", "Lake Chad", "#991B1B", "Attributed OSINT (ACLED / MNJTF)", "Attributed OSINT ISWAP desert transit and ambush pockets in northern Yobe."),
    ("NGA", "Adamawa State"): ("ISWAP / Boko Haram", "NGA-ISWAP", "Lake Chad", "#991B1B", "Attributed OSINT (ACLED / MNJTF)", "Attributed OSINT ISWAP Mandara-fringe spillover pockets in northern Adamawa."),
    ("NGA", "Zamfara State"): ("NW Armed Groups", "NGA-NW-ARMED", "West Africa", "#EA580C", "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT northwestern armed group forest sanctuaries across Zamfara."),
    ("NGA", "Katsina State"): ("NW Armed Groups", "NGA-NW-ARMED", "West Africa", "#EA580C", "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT northwestern armed group rural pockets in southern Katsina."),
    ("NGA", "Sokoto State"): ("NW Armed Groups / Lakurawa", "NGA-NW-ARMED", "West Africa", "#EA580C", "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT cross-border Sahel-linked armed pockets in eastern and northern Sokoto."),
    ("TCD", "Lac"): ("ISWAP / Boko Haram", "TCD-ISWAP", "Lake Chad", "#991B1B", "Attributed OSINT (ACLED / MNJTF)", "Attributed OSINT ISWAP / Boko Haram island pockets in Lake Chad."),

    # --- LIBYA (LBY) ---
    ("LBY", "Tripoli"): ("GNU-Aligned Coalitions", "LBY-GNU", "Maghreb", "#2563EB", "Attributed OSINT (UNSMIL / ACLED)", "Attributed OSINT GNU-aligned western armed coalition territorial zone."),
    ("LBY", "Misrata"): ("GNU-Aligned Coalitions", "LBY-GNU", "Maghreb", "#2563EB", "Attributed OSINT (UNSMIL / ACLED)", "Attributed OSINT Misrata brigade coalition maritime and security hub."),
    ("LBY", "Benghazi"): ("LNA (Eastern Command)", "LBY-LNA", "Maghreb", "#B91C1C", "Attributed OSINT (UNSMIL / ACLED)", "Attributed OSINT LNA eastern command core headquarters and Cyrenaica belt."),
    ("LBY", "Sirte"): ("LNA (Eastern Command)", "LBY-LNA", "Maghreb", "#B91C1C", "Attributed OSINT (UNSMIL / ACLED)", "Attributed OSINT LNA central ceasefire line and Oil Crescent western hinge."),
    ("LBY", "Sabha"): ("LNA (Southern Command)", "LBY-LNA", "Maghreb", "#B91C1C", "Attributed OSINT (UNSMIL / ACLED)", "Attributed OSINT LNA Fezzan southern desert command and Sahel transit hub."),
    ("LBY", "Kufra"): ("LNA / Subul al-Salam", "LBY-LNA", "Maghreb", "#B91C1C", "Attributed OSINT (UNSMIL / ACLED)", "Attributed OSINT LNA southeastern desert logistics node bordering Sudan and Chad."),

    # --- LEVANT & MESOPOTAMIA (SYR, IRQ, LBN, PSE) ---
    ("SYR", "As-Suwayda"): ("Suwayda Druze Autonomy", "SYR-DRUZE", "Levant", "#0D9488", "Attributed OSINT (Regional Wire / OSINT)", "Attributed OSINT local Druze self-defense and autonomous civic-security pocket in As-Suwayda."),
    ("SYR", "Al-Hasakah"): ("SDF / DAANES", "SYR-SDF", "Levant", "#EAB308", "Attributed OSINT (UN OCHA / Regional OSINT)", "Attributed OSINT SDF northeastern Syria core administrative and security zone."),
    ("SYR", "Al-Raqqah"): ("SDF / DAANES", "SYR-SDF", "Levant", "#EAB308", "Attributed OSINT (UN OCHA / Regional OSINT)", "Attributed OSINT SDF Euphrates basin operational zone."),
    ("SYR", "Deir ez-Zor"): ("SDF / Contested Euphrates", "SYR-SDF", "Levant", "#EAB308", "Attributed OSINT (UN OCHA / Regional OSINT)", "Attributed OSINT SDF eastern Euphrates pockets and tribal-contested corridors."),
    ("IRQ", "Erbil"): ("KRG (KDP Zone)", "IRQ-KRG-KDP", "Mesopotamia", "#CA8A04", "Attributed OSINT (Regional Open-Source Monitoring)", "Attributed OSINT Kurdistan Regional Government KDP / Peshmerga administrative zone."),
    ("IRQ", "Duhok"): ("KRG (KDP Zone)", "IRQ-KRG-KDP", "Mesopotamia", "#CA8A04", "Attributed OSINT (Regional Open-Source Monitoring)", "Attributed OSINT KRG KDP borderland zone with northern mountain counter-insurgency friction."),
    ("IRQ", "Sulaymaniyah"): ("KRG (PUK Zone)", "IRQ-KRG-PUK", "Mesopotamia", "#16A34A", "Attributed OSINT (Regional Open-Source Monitoring)", "Attributed OSINT KRG PUK administrative and security zone in eastern Iraqi Kurdistan."),
    ("LBN", "South"): ("Hezbollah / Contested South", "LBN-SOUTH", "Levant", "#EA580C", "Attributed OSINT (UNIFIL / Regional OSINT)", "Attributed OSINT contested southern Lebanon Blue Line security zone."),
    ("LBN", "Nabatieh"): ("Hezbollah / Contested South", "LBN-SOUTH", "Levant", "#EA580C", "Attributed OSINT (UNIFIL / Regional OSINT)", "Attributed OSINT contested Nabatieh–Litani operational corridor."),
    ("LBN", "Beqaa"): ("Hezbollah / Contested Beqaa", "LBN-BEQAA", "Levant", "#EA580C", "Attributed OSINT (Regional OSINT)", "Attributed OSINT Beqaa Valley logistics and Syrian-border contested zone."),
    ("PSE", "Gaza"): ("Gaza Strip (Active Conflict)", "PSE-GAZA", "Levant", "#991B1B", "Attributed OSINT (UN OCHA / Regional OSINT)", "Attributed OSINT active conflict and humanitarian monitoring zone in Gaza Strip."),
    ("PSE", "West Bank"): ("West Bank (Contested Pockets)", "PSE-WB", "Levant", "#D97706", "Attributed OSINT (UN OCHA / Regional OSINT)", "Attributed OSINT contested urban and Area A/B/C operational pockets across the West Bank."),

    # --- SOUTH-CENTRAL ASIA (AFG, PAK) ---
    ("AFG", "Baghlan"): ("NRF / Anti-IEA Pockets", "AFG-NRF", "South-Central Asia", "#2563EB", "Attributed OSINT (ACLED / UNAMA)", "Attributed OSINT sporadic NRF / AFF guerrilla pockets in Andarab and Baghlan highlands."),
    ("AFG", "Parwan"): ("NRF / Anti-IEA Pockets", "AFG-NRF", "South-Central Asia", "#2563EB", "Attributed OSINT (ACLED / UNAMA)", "Attributed OSINT sporadic resistance activity along the Salang–Panjshir approach."),
    ("AFG", "Badakhshan"): ("NRF / Contested Frontier", "AFG-NRF", "South-Central Asia", "#2563EB", "Attributed OSINT (ACLED / UNAMA)", "Attributed OSINT northeastern mountain pockets bordering Tajikistan."),
    ("AFG", "Kunar"): ("ISKP (Contested Pocket)", "AFG-ISKP", "South-Central Asia", "#7F1D1D", "Attributed OSINT (ACLED / UNAMA)", "Attributed OSINT ISKP eastern mountain cells along the Durand Line."),
    ("AFG", "Nangarhar"): ("ISKP (Contested Pocket)", "AFG-ISKP", "South-Central Asia", "#7F1D1D", "Attributed OSINT (ACLED / UNAMA)", "Attributed OSINT ISKP clandestine cells in eastern Nangarhar."),
    ("PAK", "Khyber Pakhtunkhwa"): ("TTP (Tehrik-i-Taliban Pakistan)", "PAK-TTP", "South-Central Asia", "#EA580C", "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT TTP insurgent operational pockets across southern and frontier KP."),
    ("PAK", "Federally Administered Tribal Areas"): ("TTP (Tehrik-i-Taliban Pakistan)", "PAK-TTP", "South-Central Asia", "#EA580C", "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT TTP Waziristan–Bajaur frontier insurgent belt."),
    ("PAK", "Balochistan"): ("BLA / Baloch Insurgent Pockets", "PAK-BLA", "South-Central Asia", "#D97706", "Attributed OSINT (ACLED / Regional OSINT)", "Attributed OSINT BLA / BLF rural highway and resource-corridor insurgent pockets."),
}


def main():
    features = []
    per_country = {}
    per_faction = {}

    # 1. Ethiopia Admin-3 Woredas grouped into real operational pockets
    eth_woredas = json.loads(ETH_WOREDAS_PATH.read_text(encoding="utf-8"))
    by_zone = {}
    for f in eth_woredas.get("features", []):
        p = f.get("properties", {})
        key = (p.get("ADM1_NAME", ""), p.get("ADM2_NAME", ""))
        by_zone.setdefault(key, []).append(f["geometry"])

    for pid, name, adm1, adm2_set, faction, fcode, color, src, summary in ETH_WOREDA_POCKETS:
        geoms = []
        for a2 in sorted(adm2_set):
            geoms.extend(by_zone.get((adm1, a2), []))
        assert geoms, f"No woreda geometries found for {pid} ({adm1} / {adm2_set})"
        merged = merge_geoms_to_multipolygon(geoms, ndigits=3, min_step=0.012)
        feat = make_feature(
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
            sub_units_count=len(geoms),
        )
        features.append(feat)
        per_country["ETH"] = per_country.get("ETH", 0) + 1
        per_faction[f"ETH:{faction}"] = per_faction.get(f"ETH:{faction}", 0) + 1

    # 2. Admin-1 sub-national pockets across Sudan, South Sudan & 45-Country Macro Arc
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
        faction, fcode, theater, color, src, summary = ADMIN1_POCKETS[key]
        geom = clean_geometry(f["geometry"], ndigits=3, min_step=0.01)
        slug = aname.lower().replace(" ", "-").replace("'", "")
        pid = f"{iso.lower()}-{fcode.lower()}-{slug}"
        feat = make_feature(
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
            sub_units_count=1,
        )
        features.append(feat)
        per_country[iso] = per_country.get(iso, 0) + 1
        per_faction[f"{iso}:{faction}"] = per_faction.get(f"{iso}:{faction}", 0) + 1

    missing = set(ADMIN1_POCKETS.keys()) - matched_keys
    assert not missing, f"Unmatched Admin-1 pocket keys: {missing}"
    assert all(f["properties"]["country_iso"] != "ERI" for f in features), "ERI pocket leaked!"
    assert all(f["properties"]["corroboration_status"] == "single_source_unverified" for f in features)
    assert all(f["properties"]["counts_in_totals"] is False for f in features)
    assert all(f["properties"]["badge"] == BADGE for f in features)

    fc = {
        "type": "FeatureCollection",
        "metadata": {
            "protocol": "Berkeley Protocol OSINT Separation",
            "corroboration_status": "single_source_unverified",
            "counts_in_totals": False,
            "badge": BADGE,
            "eri_non_edf_pockets": 0,
            "as_of_utc": AS_OF,
        },
        "features": features,
    }
    OUT.write_text(json.dumps(fc, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
    size_kb = OUT.stat().st_size / 1024.0
    print(f"Wrote {len(features)} OSINT operational pockets across {len(per_country)} countries ({size_kb:.1f} KB) -> {OUT}")
    print("Per-country counts:", dict(sorted(per_country.items())))
    print("Per-country/faction counts:", dict(sorted(per_faction.items())))


if __name__ == "__main__":
    main()
