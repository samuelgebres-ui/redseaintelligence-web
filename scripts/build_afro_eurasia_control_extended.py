#!/usr/bin/env python3
"""
Deterministic Sprint 3 Builder: Extended Afro-Eurasia Sub-National & Macro Control Polygons.
Derives 100% real irregular geometries from data/v1/geo/admin1-substate-horn.geojson and
data/prefetch/geo/ne_50m_admin_{0,1}_*.geojson (ZERO synthetic circles/rectangles).
Covers: CAR (FACA/FPRC/PRNC/CPC/Misiria/African Parks), DRC (FARDC/M23-AFC/ADF-CODECO),
Sahel/West Africa/Maghreb (AES/JNIM/ISGS/CSP-FLA/ISWAP/GNU/LNA), Levant (Suwayda Druze/SDF/KRG KDP-PUK),
and South/Central/Southeast Asia macro reach (PAK, AFG, IND, BGD, NPL, MMR, CHN, UZB, TJK, KGZ, GHA, CIV).
"""
import json
import math
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
PREFETCH_ROOT = ROOT.parent / "Red Sea Intelligence Website"
ADMIN1 = PREFETCH_ROOT / "data/v1/geo/admin1-substate-horn.geojson"
NE_ADM1 = PREFETCH_ROOT / "data/prefetch/geo/ne_50m_admin_1_states_provinces.geojson"
NE_ADM0 = PREFETCH_ROOT / "data/prefetch/geo/ne_50m_admin_0_countries.geojson"
OUT = ROOT / "data/v1/geo/extended-control-afro-eurasia.geojson"

AS_OF = "2027-01-01T00:00:00Z"


def round_coords(coords, ndigits=3):
    if not coords:
        return coords
    if isinstance(coords[0], (int, float)):
        return [round(coords[0], ndigits), round(coords[1], ndigits)]
    return [round_coords(c, ndigits) for c in coords]


def approx_area_km2(geom):
    """Fast spherical-approximation polygon area in km^2."""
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


# (actor_code, actor_label, color, corroboration_status, source)
def classify_admin1(iso, name):
    # --- CENTRAL AFRICAN REPUBLIC (CAR) ---
    if iso == "CAF":
        if name == "Vakaga Prefecture":
            return ("CAF-PRNC-MISIRIA", "PRNC / Misiria (RSF-Aligned Frontier)", "#EA580C", "attributed_osint", "ACLED / UN MINUSCA / OSINT")
        if name == "Haute-Kotto Prefecture":
            return ("CAF-FPRC-CPC", "FPRC / CPC Contested Zone", "#DC2626", "attributed_osint", "ACLED / UN MINUSCA")
        if name == "Bamingui-Bangoran Prefecture":
            return ("CAF-PARKS", "Conservation / Park Rangers Zone (African Parks / WCS)", "#16A34A", "verified_multi_source", "African Parks / WCS / UN MINUSCA")
        if name in ("Haut-Mbomou Prefecture", "Mbomou Prefecture", "Basse-Kotto Prefecture"):
            return ("CAF-CPC", "CPC / Azande Periphery Contested", "#F97316", "attributed_osint", "ACLED / UN MINUSCA")
        return ("FACA", "FACA / Africa Corps Garrison Belt", "#2563EB", "verified_multi_source", "UN MINUSCA / ACLED")

    # --- DR CONGO (DRC) ---
    if iso == "COD":
        if name in ("North Kivu", "South Kivu"):
            return ("M23-AFC", "M23 / AFC & Contested Kivus", "#DC2626", "verified_multi_source", "UN MONUSCO / ACLED")
        if name == "Orientale":
            return ("COD-ADF-CODECO", "ADF / CODECO / Ituri Contested", "#EA580C", "verified_multi_source", "UN MONUSCO / ACLED")
        return ("FARDC", "FARDC (DR Congo)", "#1D4ED8", "verified_multi_source", "UN MONUSCO")

    # --- SYRIA ---
    if iso == "SYR":
        if name == "As-Suwayda":
            return ("SYR-DRUZE", "Suwayda Druze-Held Autonomy", "#0D9488", "verified_multi_source", "OSINT / Regional Wire")
        if name in ("Al-Hasakah", "Al-Raqqah", "Deir ez-Zor"):
            return ("SDF", "SDF / DAANES Northeast Syria", "#EAB308", "verified_multi_source", "UN OCHA / Wire Services")
        return ("SYR-TRANS", "Syrian Transitional Government", "#15803D", "verified_multi_source", "UN OCHA / Wire Services")

    # --- IRAQ ---
    if iso == "IRQ":
        if name in ("Erbil", "Duhok"):
            return ("KRG-KDP", "Kurdistan Region (KDP Zone)", "#CA8A04", "verified_multi_source", "KRG / Federal Iraq")
        if name == "Sulaymaniyah":
            return ("KRG-PUK", "Kurdistan Region (PUK Zone)", "#16A34A", "verified_multi_source", "KRG / Federal Iraq")
        return ("ISF-PMF", "Federal Iraq (ISF / PMF)", "#334155", "verified_multi_source", "Federal Iraq")

    # --- LIBYA ---
    if iso == "LBY":
        gnu_west = {"Tripoli", "Misrata", "Zawiya", "Jafara", "Murqub", "Nuqat al Khams", "Ghadames", "Mizdah"}
        if name in gnu_west:
            return ("GNU", "Libya GNU (Tripoli Administration)", "#2563EB", "verified_multi_source", "UNSMIL / ACLED")
        return ("LNA", "Libya LNA (Eastern Command)", "#B91C1C", "verified_multi_source", "UNSMIL / ACLED")

    # --- MALI ---
    if iso == "MLI":
        if name in ("Kidal", "Tombouctou"):
            return ("MLI-AZAWAD-JNIM", "CSP-FLA (Azawad) / JNIM Contested", "#D97706", "attributed_osint", "ACLED / Sahel OSINT")
        if name in ("Gao", "Mopti"):
            return ("MLI-JNIM-ISGS", "AES / JNIM-ISGS Contested", "#DC2626", "verified_multi_source", "ACLED / UN")
        return ("AES-FAMA", "AES Joint Force (FAMa)", "#1E40AF", "verified_multi_source", "AES / ACLED")

    # --- BURKINA FASO ---
    if iso == "BFA":
        contested = {
            "Soum", "Oudalan", "Séno", "Yagha", "Komondjari", "Gnagna", "Tapoa",
            "Loroum", "Yatenga", "Bam", "Sanmatenga", "Namentenga", "Gourma", "Kompienga"
        }
        if name in contested:
            return ("BFA-JNIM-ISGS", "JNIM / ISGS Contested Sahel", "#DC2626", "verified_multi_source", "ACLED / UN OCHA")
        return ("AES-FABF", "AES Joint Force (FABF)", "#1E40AF", "verified_multi_source", "AES / ACLED")

    # --- NIGER ---
    if iso == "NER":
        if name in ("Tillabéri", "Diffa"):
            return ("NER-ISGS-BH", "ISGS / Boko Haram Contested", "#DC2626", "verified_multi_source", "ACLED / UN OCHA")
        return ("AES-FAN", "AES Joint Force (FAN)", "#1E40AF", "verified_multi_source", "AES / ACLED")

    # --- NIGERIA ---
    if iso == "NGA":
        if name in ("Borno State", "Yobe State", "Adamawa State"):
            return ("NGA-ISWAP-BH", "ISWAP / Boko Haram Contested (NE)", "#DC2626", "verified_multi_source", "ACLED / MNJTF")
        if name in ("Zamfara State", "Katsina State", "Sokoto State", "Kebbi State", "Kaduna State", "Niger State"):
            return ("NGA-NW-CONTESTED", "NAF / NW Armed Groups Contested", "#EA580C", "attributed_osint", "ACLED")
        return ("NAF", "Federal Nigeria (NAF)", "#15803D", "verified_multi_source", "Federal Nigeria")

    # --- LEBANON ---
    if iso == "LBN":
        if name in ("South", "Nabatieh", "Beqaa"):
            return ("LBN-SOUTH-CONTESTED", "LAF / UNIFIL / Contested South-Beqaa", "#EA580C", "verified_multi_source", "UNIFIL / Wire Services")
        return ("LAF", "Lebanese Armed Forces (LAF)", "#2563EB", "verified_multi_source", "UNIFIL")

    # --- PALESTINE ---
    if iso == "PSE":
        if name == "Gaza":
            return ("PSE-GAZA", "Gaza Strip (Active Conflict / OCHA Monitored)", "#B91C1C", "verified_multi_source", "UN OCHA")
        return ("PSE-WB", "West Bank (PA / Contested Areas)", "#D97706", "verified_multi_source", "UN OCHA")

    # --- PAKISTAN ---
    if iso == "PAK":
        if name in ("Khyber Pakhtunkhwa", "Federally Administered Tribal Areas"):
            return ("PAK-TTP-FRONTIER", "Pakistan Frontier (TTP Contested)", "#EA580C", "verified_multi_source", "ACLED / Regional Wire")
        if name == "Balochistan":
            return ("PAK-BLA-FRONTIER", "Balochistan (BLA / Frontier Contested)", "#D97706", "attributed_osint", "ACLED / Regional Wire")
        return ("PAK-AF", "Pakistan Armed Forces", "#166534", "verified_multi_source", "Federal Pakistan")

    # --- AFGHANISTAN ---
    if iso == "AFG":
        if name in ("Badakhshan", "Baghlan", "Parwan", "Kunar", "Nangarhar"):
            return ("AFG-CONTESTED", "IEA / NRF-ISKP Contested Pockets", "#EA580C", "attributed_osint", "ACLED / UNAMA")
        return ("IEA", "Islamic Emirate of Afghanistan (IEA)", "#475569", "verified_multi_source", "UNAMA / ACLED")

    return None


MACRO_COUNTRIES = {
    "BGD": ("BGD-AF", "Bangladesh Armed Forces", "#0F766E"),
    "NPL": ("NPL-AF", "Nepali Army", "#0369A1"),
    "MMR": ("MMR-CONTESTED", "Myanmar (Tatmadaw / Brotherhood-PDF-EAO Contested)", "#DC2626"),
    "GHA": ("GAF", "Ghana Armed Forces", "#15803D"),
    "CIV": ("FACI", "Côte d'Ivoire (FACI)", "#0284C7"),
    "TGO": ("FAT", "Togo (FAT — Northern Savanes Sahel Frontier)", "#0D9488"),
    "BEN": ("FAB", "Benin (FAB — Northern Alibori Sahel Frontier)", "#0284C7"),
    "UZB": ("UZB-AF", "Uzbekistan Armed Forces", "#1D4ED8"),
    "TJK": ("TJK-AF", "Tajikistan Armed Forces", "#4F46E5"),
    "KGZ": ("KGZ-AF", "Kyrgyzstan Armed Forces", "#2563EB"),
    "TKM": ("TKM-AF", "Turkmenistan Armed Forces (Neutral)", "#0F766E"),
    "UKR": ("UKR-AFU-FRONT", "Ukraine (AFU Sovereign / Active Eastern-Southern Front)", "#2563EB"),
    "BLR": ("BLR-AF", "Belarus Armed Forces (Union State / CSTO)", "#991B1B"),
    "POL": ("NATO-POL", "Poland (NATO Eastern Flank)", "#1D4ED8"),
    "ROU": ("NATO-ROU", "Romania (NATO Black Sea Flank)", "#1D4ED8"),
    "BGR": ("NATO-BGR", "Bulgaria (NATO Black Sea Flank)", "#1D4ED8"),
    "MKD": ("NATO-MKD", "North Macedonia (NATO Balkans)", "#1D4ED8"),
    "MNE": ("NATO-MNE", "Montenegro (NATO Adriatic)", "#1D4ED8"),
    "SRB": ("SRB-AF", "Serbia (SAF — Neutral)", "#475569"),
    "BIH": ("BIH-AF", "Bosnia and Herzegovina (OSBiH / EUFOR)", "#0369A1"),
    "HRV": ("NATO-HRV", "Croatia (NATO / EU)", "#1D4ED8"),
    "HUN": ("NATO-HUN", "Hungary (NATO / EU)", "#1D4ED8"),
    "SVK": ("NATO-SVK", "Slovakia (NATO / EU)", "#1D4ED8"),
    "ITA": ("NATO-ITA", "Italy (NATO / EU / ASPIDES)", "#1D4ED8"),
    "ESP": ("NATO-ESP", "Spain (NATO / EU)", "#1D4ED8"),
    "PRT": ("NATO-PRT", "Portugal (NATO / EU)", "#1D4ED8"),
    "FRA": ("NATO-FRA", "France (NATO / EU / ASPIDES)", "#1D4ED8"),
    "LTU": ("NATO-LTU", "Lithuania (NATO Baltic Flank)", "#1D4ED8"),
    "EST": ("NATO-EST", "Estonia (NATO Baltic Flank)", "#1D4ED8"),
    "LVA": ("NATO-LVA", "Latvia (NATO Baltic Flank)", "#1D4ED8"),
}


def main():
    features = []
    counts = {}

    # 1. Extended sub-national conflict theaters from admin1-substate-horn.geojson
    adm1 = json.loads(ADMIN1.read_text(encoding="utf-8"))
    for f in adm1.get("features", []):
        p = f.get("properties", {})
        iso = p.get("country_iso", "")
        name = p.get("name", "")
        res = classify_admin1(iso, name)
        if not res:
            continue
        code, label, color, corrob, src = res
        geom = {"type": f["geometry"]["type"], "coordinates": round_coords(f["geometry"]["coordinates"], 3)}
        area = round(approx_area_km2(geom), 1)
        features.append({
            "type": "Feature",
            "properties": {
                "name": name,
                "country_iso": iso,
                "actor_code": code,
                "actor_label": label,
                "color": color,
                "corroboration_status": corrob,
                "area_km2": area,
                "as_of_utc": AS_OF,
                "source": src,
            },
            "geometry": geom,
        })
        counts[iso] = counts.get(iso, 0) + 1

    # 2. India (36), China (31), and Russia (85) sub-national provinces from Natural Earth 50m Admin-1
    ne1 = json.loads(NE_ADM1.read_text(encoding="utf-8"))
    for f in ne1.get("features", []):
        p = f.get("properties", {})
        iso = p.get("adm0_a3") or p.get("iso_a3") or ""
        if iso not in ("IND", "CHN", "RUS"):
            continue
        name = p.get("name", "Unknown")
        if iso == "IND":
            code, label, color = ("IND-AF", "Republic of India (Macro Context)", "#F97316")
        elif iso == "CHN":
            code, label, color = ("CHN-PLA", "People's Republic of China (Macro Context)", "#991B1B")
        else:
            code, label, color = ("RUS-AF", "Russian Federation (RuAF)", "#B91C1C")
        geom = {"type": f["geometry"]["type"], "coordinates": round_coords(f["geometry"]["coordinates"], 3)}
        area = round(approx_area_km2(geom), 1)
        features.append({
            "type": "Feature",
            "properties": {
                "name": name,
                "country_iso": iso,
                "actor_code": code,
                "actor_label": label,
                "color": color,
                "corroboration_status": "verified_multi_source",
                "area_km2": area,
                "as_of_utc": AS_OF,
                "source": "Natural Earth 50m Admin-1",
            },
            "geometry": geom,
        })
        counts[iso] = counts.get(iso, 0) + 1

    # 3. Additional Afro-Eurasia Macro countries from Natural Earth 50m Admin-0
    ne0 = json.loads(NE_ADM0.read_text(encoding="utf-8"))
    for f in ne0.get("features", []):
        p = f.get("properties", {})
        iso = p.get("ADM0_A3") or p.get("ISO_A3") or p.get("SOV_A3") or ""
        if iso not in MACRO_COUNTRIES:
            continue
        code, label, color = MACRO_COUNTRIES[iso]
        geom = {"type": f["geometry"]["type"], "coordinates": round_coords(f["geometry"]["coordinates"], 3)}
        area = round(approx_area_km2(geom), 1)
        features.append({
            "type": "Feature",
            "properties": {
                "name": p.get("ADMIN", iso),
                "country_iso": iso,
                "actor_code": code,
                "actor_label": label,
                "color": color,
                "corroboration_status": "attributed_osint" if iso == "MMR" else "verified_multi_source",
                "area_km2": area,
                "as_of_utc": AS_OF,
                "source": "Natural Earth 50m Admin-0 / ACLED",
            },
            "geometry": geom,
        })
        counts[iso] = counts.get(iso, 0) + 1

    fc = {"type": "FeatureCollection", "features": features}
    OUT.write_text(json.dumps(fc, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
    size_kb = OUT.stat().st_size / 1024.0
    print(f"Wrote {len(features)} polygons across {len(counts)} countries ({size_kb:.1f} KB) -> {OUT}")
    print("Per-country counts:", dict(sorted(counts.items())))


if __name__ == "__main__":
    main()
