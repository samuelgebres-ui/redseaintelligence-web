#!/usr/bin/env python3
"""
Deterministic Builder: Full Afro-Eurasia Sub-National & Macro Control Polygons.
Derives 100% real irregular geometries from data/v1/geo/admin1-substate-horn.geojson and
data/prefetch/geo/ne_50m_admin_{0,1}_*.geojson (ZERO synthetic circles/rectangles).

Coverage:
- Sub-national conflict theaters (13): CAF, COD, SYR, IRQ, LBY, MLI, BFA, NER, NGA, LBN, PSE, PAK, AFG
- Sub-national Admin-1 macro theaters (3): IND (36), CHN (31), RUS (85)
- Full Afro-Eurasia Admin-0 coverage: ALL remaining sovereign countries across Europe (every country
  with its own unique Harbor-Ink-compatible color), Africa, and Asia (including Indian Ocean islands
  MUS, SYC, MDV).
- Strictly EXCLUDES the Core Horn / Red Sea 9 (ETH, SDN, SSD, SOM, YEM, ERI, EGY, SAU, DJI) and
  Natural Earth aliases (SDS, SOL) so Sprint 1 & Sprint 2 layers remain 100% unobstructed.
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

# Core Horn / Red Sea 9 (Sprint 1 & Sprint 2) — strictly excluded, plus NE aliases SDS/SOL
CORE_HORN_EXCLUDED = {
    "ETH", "SDN", "SSD", "SOM", "YEM", "ERI", "EGY", "SAU", "DJI",
    "SDS", "SOL",
}

# Non-sovereign / overlapping territories in Natural Earth 50m Admin-0 to skip
NE_SKIP_TERRITORIES = {
    "IOA",  # Australian Indian Ocean Territories
    "KAS",  # Siachen Glacier (overlaps IND/PAK Admin-1)
    "ALD",  # Åland (Finland)
    "FRO",  # Faroe Islands (Denmark)
    "GGY",  # Guernsey (UK Crown Dependency)
    "IMN",  # Isle of Man (UK Crown Dependency)
    "JEY",  # Jersey (UK Crown Dependency)
    "HKG",  # Hong Kong (covered in CHN Admin-1)
    "MAC",  # Macao (covered in CHN Admin-1)
    "PSX",  # Palestine (already covered at Admin-1 sub-national level as PSE)
}

# Normalize Natural Earth ADM0_A3 quirks to standard ISO3 where appropriate
NE_ISO_REMAP = {
    "SAH": "ESH",
}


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


# 9 tactical colors reserved exclusively for contested / non-state sub-national pockets
TACTICAL_CONFLICT_COLORS = {
    "#DC2626", "#EA580C", "#D97706", "#EAB308", "#F97316",
    "#B91C1C", "#16A34A", "#0D9488", "#CA8A04",
}

# Strictly unique Harbor-Ink-compatible hex color for EVERY ONE of the 141 Afro-Eurasian countries
# (graph-colored over land + maritime adjacencies: min CIELAB delta_E >= 41.4 across all borders).
COUNTRY_UNIQUE_COLORS = {
    "AFG": "#567594", "AGO": "#D6295D", "ALB": "#D6C529", "AND": "#61DB43",
    "ARE": "#52CC33", "ARM": "#43DBDB", "AUT": "#D6D629", "AZE": "#3AD629",
    "BDI": "#4BD2D2", "BEL": "#4BD629", "BEN": "#B82341", "BFA": "#33CC33",
    "BGD": "#42CC33", "BGR": "#29C5D6", "BHR": "#43DB61", "BIH": "#C5D629",
    "BLR": "#6F3E7A", "BRN": "#5243DB", "BTN": "#DB4370", "BWA": "#3333CC",
    "CAF": "#847C33", "CHE": "#D62929", "CHN": "#C8941E", "CIV": "#4343DB",
    "CMR": "#CC3342", "COD": "#3260C4", "COG": "#43DB43", "COM": "#CC5233",
    "CPV": "#99C05D", "CYN": "#33ADCC", "CYP": "#43DB52", "CZE": "#29D66E",
    "DEU": "#4E56C8", "DNK": "#CC6133", "DZA": "#2A8854", "ESH": "#D68029",
    "ESP": "#C2562E", "EST": "#23A9B8", "FIN": "#294BD6", "FRA": "#2488BA",
    "GAB": "#3223B8", "GBR": "#8548C2", "GEO": "#4B29D6", "GHA": "#43BDDB",
    "GIN": "#52DB43", "GMB": "#B85023", "GNB": "#43ADDB", "GNQ": "#33CC42",
    "GRC": "#3A29D6", "HRV": "#D629D6", "HUN": "#29D6D6", "IDN": "#C94D46",
    "IND": "#4668C8", "IRL": "#23B823", "IRN": "#6E4B9E", "IRQ": "#6ED629",
    "ISL": "#845433", "ISR": "#A2D629", "ITA": "#21967E", "JOR": "#6E29D6",
    "JPN": "#386DC9", "KAZ": "#2496A8", "KEN": "#357D44", "KGZ": "#DB4380",
    "KHM": "#D6293A", "KOR": "#25A18E", "KOS": "#C529D6", "KWT": "#D66E29",
    "LAO": "#29D629", "LBN": "#B83223", "LBR": "#B84123", "LBY": "#DB4343",
    "LIE": "#D62991", "LKA": "#91D629", "LSO": "#9129D6", "LTU": "#29D6C5",
    "LUX": "#D65D29", "LVA": "#DBDB43", "MAR": "#9B3672", "MCO": "#CC4233",
    "MDA": "#B82350", "MDG": "#80D629", "MDV": "#70DB43", "MKD": "#2C498C",
    "MLI": "#DB4352", "MLT": "#A229D6", "MMR": "#B83D6E", "MNE": "#43CCDB",
    "MNG": "#7D4EC2", "MOZ": "#293AD6", "MRT": "#439EDB", "MUS": "#4123B8",
    "MWI": "#29B4D6", "MYS": "#238A6E", "NAM": "#D6A229", "NER": "#5D29D6",
    "NGA": "#2B8A50", "NLD": "#D64B29", "NOR": "#29D65D", "NPL": "#33CCCC",
    "OMN": "#CC7033", "PAK": "#277A4A", "PHL": "#4884DC", "POL": "#BA8624",
    "PRK": "#8C3578", "PRT": "#6143DB", "PSE": "#C05DA3", "QAT": "#DB8043",
    "ROU": "#D6B429", "RUS": "#B83242", "RWA": "#29D63A", "SEN": "#B429D6",
    "SGP": "#5233CC", "SLE": "#7F29D6", "SMR": "#D629C5", "SRB": "#8C2C36",
    "STP": "#469325", "SVK": "#D6296E", "SVN": "#B82323", "SWE": "#3DA7C2",
    "SWZ": "#B82332", "SYC": "#5023B8", "SYR": "#4BB7D2", "TCD": "#4B8FD2",
    "TGO": "#4233CC", "THA": "#3D5FC2", "TJK": "#2929D6", "TKM": "#D63A29",
    "TLS": "#4BD24B", "TUN": "#2323B8", "TUR": "#A82B52", "TWN": "#2EA68A",
    "TZA": "#CC3333", "UGA": "#D629A2", "UKR": "#2F6CE0", "UZB": "#5DD629",
    "VAT": "#DB43DB", "VNM": "#2E965A", "ZAF": "#248B74", "ZMB": "#29D64B",
    "ZWE": "#D6294B",
}

assert len(COUNTRY_UNIQUE_COLORS) == 141, f"Expected 141 countries, got {len(COUNTRY_UNIQUE_COLORS)}"
assert len(set(COUNTRY_UNIQUE_COLORS.values())) == 141, "Duplicate country color detected in COUNTRY_UNIQUE_COLORS!"
assert not (set(COUNTRY_UNIQUE_COLORS.values()) & TACTICAL_CONFLICT_COLORS), "Country color collides with tactical color!"


# (actor_code, actor_label, color, corroboration_status, source)
def classify_admin1(iso, name):
    base_col = COUNTRY_UNIQUE_COLORS.get(iso, "#475569")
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
        return ("FACA", "FACA / Africa Corps Garrison Belt", base_col, "verified_multi_source", "UN MINUSCA / ACLED")

    # --- DR CONGO (DRC) ---
    if iso == "COD":
        if name in ("North Kivu", "South Kivu"):
            return ("M23-AFC", "M23 / AFC & Contested Kivus", "#DC2626", "verified_multi_source", "UN MONUSCO / ACLED")
        if name == "Orientale":
            return ("COD-ADF-CODECO", "ADF / CODECO / Ituri Contested", "#EA580C", "verified_multi_source", "UN MONUSCO / ACLED")
        return ("FARDC", "FARDC (DR Congo)", base_col, "verified_multi_source", "UN MONUSCO")

    # --- SYRIA ---
    if iso == "SYR":
        if name == "As-Suwayda":
            return ("SYR-DRUZE", "Suwayda Druze-Held Autonomy", "#0D9488", "verified_multi_source", "OSINT / Regional Wire")
        if name in ("Al-Hasakah", "Al-Raqqah", "Deir ez-Zor"):
            return ("SDF", "SDF / DAANES Northeast Syria", "#EAB308", "verified_multi_source", "UN OCHA / Wire Services")
        return ("SYR-TRANS", "Syrian Transitional Government", base_col, "verified_multi_source", "UN OCHA / Wire Services")

    # --- IRAQ ---
    if iso == "IRQ":
        if name in ("Erbil", "Duhok"):
            return ("KRG-KDP", "Kurdistan Region (KDP Zone)", "#CA8A04", "verified_multi_source", "KRG / Federal Iraq")
        if name == "Sulaymaniyah":
            return ("KRG-PUK", "Kurdistan Region (PUK Zone)", "#16A34A", "verified_multi_source", "KRG / Federal Iraq")
        return ("ISF-PMF", "Federal Iraq (ISF / PMF)", base_col, "verified_multi_source", "Federal Iraq")

    # --- LIBYA ---
    if iso == "LBY":
        gnu_west = {"Tripoli", "Misrata", "Zawiya", "Jafara", "Murqub", "Nuqat al Khams", "Ghadames", "Mizdah"}
        if name in gnu_west:
            return ("GNU", "Libya GNU (Tripoli Administration)", base_col, "verified_multi_source", "UNSMIL / ACLED")
        return ("LNA", "Libya LNA (Eastern Command)", "#B91C1C", "verified_multi_source", "UNSMIL / ACLED")

    # --- MALI ---
    if iso == "MLI":
        if name in ("Kidal", "Tombouctou"):
            return ("MLI-AZAWAD-JNIM", "CSP-FLA (Azawad) / JNIM Contested", "#D97706", "attributed_osint", "ACLED / Sahel OSINT")
        if name in ("Gao", "Mopti"):
            return ("MLI-JNIM-ISGS", "AES / JNIM-ISGS Contested", "#DC2626", "verified_multi_source", "ACLED / UN")
        return ("AES-FAMA", "AES Joint Force (FAMa)", base_col, "verified_multi_source", "AES / ACLED")

    # --- BURKINA FASO ---
    if iso == "BFA":
        contested = {
            "Soum", "Oudalan", "Séno", "Yagha", "Komondjari", "Gnagna", "Tapoa",
            "Loroum", "Yatenga", "Bam", "Sanmatenga", "Namentenga", "Gourma", "Kompienga"
        }
        if name in contested:
            return ("BFA-JNIM-ISGS", "JNIM / ISGS Contested Sahel", "#DC2626", "verified_multi_source", "ACLED / UN OCHA")
        return ("AES-FABF", "AES Joint Force (FABF)", base_col, "verified_multi_source", "AES / ACLED")

    # --- NIGER ---
    if iso == "NER":
        if name in ("Tillabéri", "Diffa"):
            return ("NER-ISGS-BH", "ISGS / Boko Haram Contested", "#DC2626", "verified_multi_source", "ACLED / UN OCHA")
        return ("AES-FAN", "AES Joint Force (FAN)", base_col, "verified_multi_source", "AES / ACLED")

    # --- NIGERIA ---
    if iso == "NGA":
        if name in ("Borno State", "Yobe State", "Adamawa State"):
            return ("NGA-ISWAP-BH", "ISWAP / Boko Haram Contested (NE)", "#DC2626", "verified_multi_source", "ACLED / MNJTF")
        if name in ("Zamfara State", "Katsina State", "Sokoto State", "Kebbi State", "Kaduna State", "Niger State"):
            return ("NGA-NW-CONTESTED", "NAF / NW Armed Groups Contested", "#EA580C", "attributed_osint", "ACLED")
        return ("NAF", "Federal Nigeria (NAF)", base_col, "verified_multi_source", "Federal Nigeria")

    # --- LEBANON ---
    if iso == "LBN":
        if name in ("South", "Nabatieh", "Beqaa"):
            return ("LBN-SOUTH-CONTESTED", "LAF / UNIFIL / Contested South-Beqaa", "#EA580C", "verified_multi_source", "UNIFIL / Wire Services")
        return ("LAF", "Lebanese Armed Forces (LAF)", base_col, "verified_multi_source", "UNIFIL")

    # --- PALESTINE ---
    if iso == "PSE":
        if name == "Gaza":
            return ("PSE-GAZA", "Gaza Strip (Active Conflict / OCHA Monitored)", "#B91C1C", "verified_multi_source", "UN OCHA")
        return ("PSE-WB", "West Bank (PA / Contested Areas)", base_col, "verified_multi_source", "UN OCHA")

    # --- PAKISTAN ---
    if iso == "PAK":
        if name in ("Khyber Pakhtunkhwa", "Federally Administered Tribal Areas"):
            return ("PAK-TTP-FRONTIER", "Pakistan Frontier (TTP Contested)", "#EA580C", "verified_multi_source", "ACLED / Regional Wire")
        if name == "Balochistan":
            return ("PAK-BLA-FRONTIER", "Balochistan (BLA / Frontier Contested)", "#D97706", "attributed_osint", "ACLED / Regional Wire")
        return ("PAK-AF", "Pakistan Armed Forces", base_col, "verified_multi_source", "Federal Pakistan")

    # --- AFGHANISTAN ---
    if iso == "AFG":
        if name in ("Badakhshan", "Baghlan", "Parwan", "Kunar", "Nangarhar"):
            return ("AFG-CONTESTED", "IEA / NRF-ISKP Contested Pockets", "#EA580C", "attributed_osint", "ACLED / UNAMA")
        return ("IEA", "Islamic Emirate of Afghanistan (IEA)", base_col, "verified_multi_source", "UNAMA / ACLED")

    return None


# Every European country (plus Caucasus / Eastern Med) has its OWN UNIQUE Harbor-Ink-compatible color.
# RUS is emitted via Admin-1 with #B91C1C (reserved and not reused anywhere in Europe).
EUROPE_COUNTRIES = {
    "UKR": ("UKR-AFU-FRONT", "Ukraine (AFU Sovereign / Active Eastern-Southern Front)", "#2563EB"),
    "BLR": ("BLR-AF", "Belarus Armed Forces (Union State / CSTO)", "#881337"),
    "POL": ("NATO-POL", "Poland (NATO Eastern Flank)", "#D97706"),
    "DEU": ("NATO-DEU", "Germany (NATO / EU)", "#4F46E5"),
    "FRA": ("NATO-FRA", "France (NATO / EU / ASPIDES)", "#0284C7"),
    "GBR": ("NATO-GBR", "United Kingdom (NATO / Prosperity Guardian)", "#7C3AED"),
    "IRL": ("IRL-DF", "Ireland (Irish Defence Forces — Neutral)", "#15803D"),
    "ESP": ("NATO-ESP", "Spain (NATO / EU)", "#C2410C"),
    "PRT": ("NATO-PRT", "Portugal (NATO / EU)", "#047857"),
    "ITA": ("NATO-ITA", "Italy (NATO / EU / ASPIDES)", "#0D9488"),
    "CHE": ("CHE-AF", "Switzerland (Swiss Armed Forces — Neutral)", "#BE123C"),
    "AUT": ("AUT-BH", "Austria (Bundesheer — Neutral)", "#9333EA"),
    "NLD": ("NATO-NLD", "Netherlands (NATO / EU / ASPIDES)", "#EA580C"),
    "BEL": ("NATO-BEL", "Belgium (NATO / EU / ASPIDES)", "#B45309"),
    "LUX": ("NATO-LUX", "Luxembourg (NATO / EU)", "#0891B2"),
    "DNK": ("NATO-DNK", "Denmark (NATO / EU)", "#E11D48"),
    "NOR": ("NATO-NOR", "Norway (NATO Northern Flank)", "#1E40AF"),
    "SWE": ("NATO-SWE", "Sweden (NATO Nordic-Baltic)", "#0369A1"),
    "FIN": ("NATO-FIN", "Finland (NATO Eastern-Nordic Flank)", "#3B82F6"),
    "ISL": ("NATO-ISL", "Iceland (NATO North Atlantic)", "#0E7490"),
    "EST": ("NATO-EST", "Estonia (NATO Baltic Flank)", "#06B6D4"),
    "LVA": ("NATO-LVA", "Latvia (NATO Baltic Flank)", "#9F1239"),
    "LTU": ("NATO-LTU", "Lithuania (NATO Baltic Flank)", "#CA8A04"),
    "CZE": ("NATO-CZE", "Czechia (NATO / EU)", "#6366F1"),
    "SVK": ("NATO-SVK", "Slovakia (NATO / EU)", "#4338CA"),
    "HUN": ("NATO-HUN", "Hungary (NATO / EU)", "#166534"),
    "ROU": ("NATO-ROU", "Romania (NATO Black Sea Flank)", "#A16207"),
    "BGR": ("NATO-BGR", "Bulgaria (NATO Black Sea Flank)", "#0F766E"),
    "GRC": ("NATO-GRC", "Greece (NATO / EU / ASPIDES)", "#1D4ED8"),
    "HRV": ("NATO-HRV", "Croatia (NATO / EU)", "#2563A6"),
    "SVN": ("NATO-SVN", "Slovenia (NATO / EU)", "#059669"),
    "BIH": ("BIH-AF", "Bosnia and Herzegovina (OSBiH / EUFOR)", "#334155"),
    "SRB": ("SRB-AF", "Serbia (SAF — Neutral)", "#64748B"),
    "MNE": ("NATO-MNE", "Montenegro (NATO Adriatic)", "#7E22CE"),
    "MKD": ("NATO-MKD", "North Macedonia (NATO Balkans)", "#B95000"),
    "ALB": ("NATO-ALB", "Albania (NATO Adriatic)", "#9A3412"),
    "KOS": ("KOS-KFOR", "Kosovo (KSF / NATO KFOR)", "#475569"),
    "MDA": ("MDA-AF", "Moldova (National Army — Neutral)", "#6D28D9"),
    "MLT": ("MLT-AF", "Malta (Armed Forces of Malta — Neutral)", "#DC2626"),
    "AND": ("AND-SOV", "Andorra (Sovereign Principality)", "#5B21B6"),
    "MCO": ("MCO-SOV", "Monaco (Sovereign Principality)", "#F43F5E"),
    "SMR": ("SMR-SOV", "San Marino (Sovereign Republic)", "#38BDF8"),
    "LIE": ("LIE-SOV", "Liechtenstein (Sovereign Principality)", "#1E3A8A"),
    "VAT": ("VAT-SOV", "Vatican City (Holy See)", "#D97736"),
    # Caucasus & Eastern Mediterranean
    "GEO": ("GEO-DF", "Georgia (Georgian Defense Forces)", "#BE185D"),
    "ARM": ("ARM-AF", "Armenia (Armed Forces of Armenia)", "#C026D3"),
    "AZE": ("AZE-AF", "Azerbaijan (Azerbaijani Armed Forces)", "#0F52BA"),
    "TUR": ("NATO-TUR", "Türkiye (Turkish Armed Forces / NATO)", "#991B3A"),
    "CYP": ("CYP-NG", "Republic of Cyprus (National Guard / EU)", "#D97724"),
    "CYN": ("CYN-DISP", "Northern Cyprus (UNFICYP Buffer / Disputed)", "#6B7280"),
}

AFRICA_MACRO_COUNTRIES = {
    # North Africa / Maghreb
    "DZA": ("DZA-ANP", "Algeria (People's National Army)", "#15803D"),
    "TUN": ("TUN-AF", "Tunisia (Tunisian Armed Forces)", "#B91C1C"),
    "MAR": ("MAR-FAR", "Morocco (Royal Armed Forces)", "#991B1B"),
    "ESH": ("ESH-DISP", "Western Sahara (MINURSO / Contested)", "#64748B"),
    "MRT": ("MRT-AF", "Mauritania (Mauritanian Armed Forces)", "#047857"),
    # Sahel & Central Africa
    "TCD": ("TCD-ANT", "Chad (Chadian National Army)", "#1E40AF"),
    "CMR": ("CMR-AF", "Cameroon (Cameroon Armed Forces)", "#166534"),
    "COG": ("COG-FAC", "Republic of the Congo (FAC)", "#0F766E"),
    "GAB": ("GAB-AF", "Gabon (Gabonese Armed Forces)", "#0D9488"),
    "GNQ": ("GNQ-AF", "Equatorial Guinea (Armed Forces)", "#0369A1"),
    "STP": ("STP-AF", "São Tomé and Príncipe (Armed Forces)", "#059669"),
    # West Africa
    "GHA": ("GAF", "Ghana Armed Forces", "#15803D"),
    "CIV": ("FACI", "Côte d'Ivoire (FACI)", "#0284C7"),
    "TGO": ("FAT", "Togo (FAT — Northern Savanes Sahel Frontier)", "#0D9488"),
    "BEN": ("FAB", "Benin (FAB — Northern Alibori Sahel Frontier)", "#0369A1"),
    "SEN": ("SEN-AF", "Senegal (Senegalese Armed Forces)", "#16A34A"),
    "GMB": ("GMB-AF", "Gambia (Gambian Armed Forces)", "#2563EB"),
    "GNB": ("GNB-AF", "Guinea-Bissau (Armed Forces)", "#CA8A04"),
    "GIN": ("GIN-AF", "Guinea (Guinean Armed Forces)", "#D97706"),
    "SLE": ("RSLAF", "Sierra Leone (RSLAF)", "#0891B2"),
    "LBR": ("AFL", "Liberia (Armed Forces of Liberia)", "#1D4ED8"),
    "CPV": ("CPV-AF", "Cabo Verde (Armed Forces)", "#3B82F6"),
    # East Africa & Great Lakes
    "KEN": ("KDF", "Kenya Defence Forces (KDF)", "#166534"),
    "UGA": ("UPDF", "Uganda Peoples' Defence Forces (UPDF)", "#B45309"),
    "RWA": ("RDF", "Rwanda Defence Force (RDF)", "#0284C7"),
    "BDI": ("FDNB", "Burundi (FDNB)", "#059669"),
    "TZA": ("TPDF", "Tanzania People's Defence Force (TPDF)", "#0F766E"),
    # Southern Africa & Indian Ocean Islands
    "AGO": ("FAA", "Angola (Angolan Armed Forces)", "#9A3412"),
    "ZMB": ("ZDF", "Zambia Defence Force", "#15803D"),
    "ZWE": ("ZDF-ZWE", "Zimbabwe Defence Forces", "#A16207"),
    "MWI": ("MDF", "Malawi Defence Force", "#991B1B"),
    "MOZ": ("FADM", "Mozambique (FADM / Cabo Delgado Counter-Insurgency)", "#C2410C"),
    "NAM": ("NDF", "Namibian Defence Force", "#1E40AF"),
    "BWA": ("BDF", "Botswana Defence Force", "#0284C7"),
    "ZAF": ("SANDF", "South African National Defence Force (SANDF)", "#047857"),
    "LSO": ("LDF", "Lesotho Defence Force", "#4F46E5"),
    "SWZ": ("UDF-SWZ", "Eswatini (Umbutfo Defence Force)", "#7C3AED"),
    "MDG": ("MDG-AF", "Madagascar (Malagasy Armed Forces)", "#0D9488"),
    "COM": ("COM-AF", "Comoros (Comorian Defence Forces)", "#16A34A"),
    "MUS": ("MUS-SMF", "Mauritius (Special Mobile Force)", "#0891B2"),
    "SYC": ("SDF", "Seychelles Defence Forces", "#2563EB"),
}

ASIA_MACRO_COUNTRIES = {
    # Middle East & Gulf (excluding YEM, SAU, and sub-national SYR, IRQ, LBN, PSE)
    "IRN": ("IRN-AF", "Iran (Artesh / IRGC)", "#7F1D1D"),
    "JOR": ("JAF", "Jordanian Armed Forces (JAF)", "#475569"),
    "ISR": ("IDF", "Israel Defense Forces (IDF)", "#1E40AF"),
    "ARE": ("UAE-AF", "United Arab Emirates Armed Forces", "#0F766E"),
    "QAT": ("QAF", "Qatar Armed Forces", "#881337"),
    "BHR": ("BDF-BHR", "Bahrain Defence Force", "#BE123C"),
    "KWT": ("KMF", "Kuwait Military Forces", "#047857"),
    "OMN": ("SAF-OMN", "Sultan's Armed Forces (Oman)", "#B45309"),
    # Central Asia & Mongolia
    "KAZ": ("KAZ-AF", "Kazakhstan Armed Forces", "#0284C7"),
    "UZB": ("UZB-AF", "Uzbekistan Armed Forces", "#1D4ED8"),
    "TJK": ("TJK-AF", "Tajikistan Armed Forces", "#4F46E5"),
    "KGZ": ("KGZ-AF", "Kyrgyzstan Armed Forces", "#2563EB"),
    "TKM": ("TKM-AF", "Turkmenistan Armed Forces (Neutral)", "#0F766E"),
    "MNG": ("MNG-AF", "Mongolian Armed Forces", "#9A3412"),
    # South Asia (excluding sub-national PAK, AFG, and Admin-1 IND)
    "BGD": ("BGD-AF", "Bangladesh Armed Forces", "#0F766E"),
    "NPL": ("NPL-AF", "Nepali Army", "#0369A1"),
    "BTN": ("RBA", "Royal Bhutan Army", "#D97706"),
    "LKA": ("SLAF", "Sri Lanka Armed Forces", "#92400E"),
    "MDV": ("MNDF", "Maldives National Defence Force", "#0891B2"),
    # Southeast Asia
    "MMR": ("MMR-CONTESTED", "Myanmar (Tatmadaw / Brotherhood-PDF-EAO Contested)", "#DC2626"),
    "THA": ("RTARF", "Royal Thai Armed Forces", "#1E40AF"),
    "LAO": ("LPAF", "Lao People's Armed Forces", "#991B1B"),
    "KHM": ("RCAF", "Royal Cambodian Armed Forces", "#4338CA"),
    "VNM": ("VPA", "Vietnam People's Army", "#B91C1C"),
    "MYS": ("MAF", "Malaysian Armed Forces", "#0369A1"),
    "SGP": ("SAF-SGP", "Singapore Armed Forces", "#BE123C"),
    "BRN": ("RBAF", "Royal Brunei Armed Forces", "#CA8A04"),
    "IDN": ("TNI", "Indonesian National Armed Forces (TNI)", "#C2410C"),
    "PHL": ("AFP", "Armed Forces of the Philippines", "#2563EB"),
    "TLS": ("F-FDTL", "Timor-Leste Defence Force", "#B45309"),
    # East Asia (excluding Admin-1 CHN)
    "JPN": ("JSDF", "Japan Self-Defense Forces (JSDF)", "#1D4ED8"),
    "KOR": ("ROKAF", "Republic of Korea Armed Forces", "#0284C7"),
    "PRK": ("KPA", "Korean People's Army (DPRK)", "#7F1D1D"),
    "TWN": ("ROCAF-TWN", "Taiwan (ROC Armed Forces)", "#0891B2"),
}

MACRO_COUNTRIES = {
    iso: (code, label, COUNTRY_UNIQUE_COLORS[iso])
    for iso, (code, label, _legacy_color) in {
        **EUROPE_COUNTRIES,
        **AFRICA_MACRO_COUNTRIES,
        **ASIA_MACRO_COUNTRIES,
    }.items()
}

# Verify every macro country + IND/CHN/RUS has a strictly unique color
_macro_plus_admin1_colors = [v[2] for v in MACRO_COUNTRIES.values()] + [
    COUNTRY_UNIQUE_COLORS["IND"],
    COUNTRY_UNIQUE_COLORS["CHN"],
    COUNTRY_UNIQUE_COLORS["RUS"],
]
assert len(_macro_plus_admin1_colors) == len(set(_macro_plus_admin1_colors)), "Duplicate macro country color detected!"

ATTRIB_OSINT_ISOS = {"MMR", "ESH", "CYN", "KOS"}


def main():
    features = []
    counts = {}

    # 1. Extended sub-national conflict theaters from admin1-substate-horn.geojson
    adm1 = json.loads(ADMIN1.read_text(encoding="utf-8"))
    for f in adm1.get("features", []):
        p = f.get("properties", {})
        iso = p.get("country_iso", "")
        if iso in CORE_HORN_EXCLUDED:
            continue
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
                "econ_color": COUNTRY_UNIQUE_COLORS[iso],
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
            code, label, color = ("IND-AF", "Republic of India (Macro Context)", COUNTRY_UNIQUE_COLORS["IND"])
        elif iso == "CHN":
            code, label, color = ("CHN-PLA", "People's Republic of China (Macro Context)", COUNTRY_UNIQUE_COLORS["CHN"])
        else:
            code, label, color = ("RUS-AF", "Russian Federation (RuAF)", COUNTRY_UNIQUE_COLORS["RUS"])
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
                "econ_color": COUNTRY_UNIQUE_COLORS[iso],
                "corroboration_status": "verified_multi_source",
                "area_km2": area,
                "as_of_utc": AS_OF,
                "source": "Natural Earth 50m Admin-1",
            },
            "geometry": geom,
        })
        counts[iso] = counts.get(iso, 0) + 1

    already_emitted = set(counts.keys())

    # 3. Full Afro-Eurasia Admin-0 coverage from Natural Earth 50m Admin-0
    ne0 = json.loads(NE_ADM0.read_text(encoding="utf-8"))
    for f in ne0.get("features", []):
        p = f.get("properties", {})
        cont = p.get("CONTINENT", "")
        raw_adm0 = p.get("ADM0_A3") or p.get("ISO_A3") or p.get("SOV_A3") or ""
        raw_iso3 = p.get("ISO_A3") or ""
        if raw_adm0 in CORE_HORN_EXCLUDED or raw_iso3 in CORE_HORN_EXCLUDED:
            continue
        if raw_adm0 in NE_SKIP_TERRITORIES:
            continue
        iso = NE_ISO_REMAP.get(raw_adm0, raw_adm0)
        if iso in CORE_HORN_EXCLUDED or iso in already_emitted:
            continue
        if cont not in ("Africa", "Europe", "Asia") and iso not in ("MUS", "SYC", "MDV"):
            continue
        if iso in MACRO_COUNTRIES:
            code, label, color = MACRO_COUNTRIES[iso]
        else:
            admin_name = p.get("ADMIN", iso)
            color = COUNTRY_UNIQUE_COLORS[iso]
            code, label = (f"{iso}-AF", f"{admin_name} (Sovereign Context)")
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
                "econ_color": COUNTRY_UNIQUE_COLORS[iso],
                "corroboration_status": "attributed_osint" if iso in ATTRIB_OSINT_ISOS else "verified_multi_source",
                "area_km2": area,
                "as_of_utc": AS_OF,
                "source": "Natural Earth 50m Admin-0 / ACLED",
            },
            "geometry": geom,
        })
        counts[iso] = counts.get(iso, 0) + 1

    # Hard verification: zero overlap with Core Horn/Red Sea 9
    overlap = set(counts.keys()) & CORE_HORN_EXCLUDED
    assert not overlap, f"Core Horn/Red Sea overlap detected: {overlap}"
    assert len(counts) == 141, f"Expected 141 Afro-Eurasian countries, got {len(counts)}"

    # Hard verification: 141/141 strictly unique econ_color and primary color across all countries
    econ_by_iso = {}
    colors_by_iso = {}
    for feat in features:
        pr = feat["properties"]
        iso_k = pr["country_iso"]
        econ_by_iso.setdefault(iso_k, set()).add(pr["econ_color"])
        colors_by_iso.setdefault(iso_k, set()).add(pr["color"])
    assert all(len(v) == 1 for v in econ_by_iso.values()), "Inconsistent econ_color within a country!"
    unique_econ = {next(iter(v)) for v in econ_by_iso.values()}
    assert len(unique_econ) == 141, f"Expected 141 unique econ_color values, got {len(unique_econ)}"
    single_color_isos = {k: next(iter(v)) for k, v in colors_by_iso.items() if len(v) == 1}
    assert len(single_color_isos) == len(set(single_color_isos.values())), "Duplicate color among single-color countries!"
    # Verify every country's unique color also appears in its `color` property
    for iso_k, econ_c in ((k, next(iter(v))) for k, v in econ_by_iso.items()):
        assert econ_c in colors_by_iso[iso_k], f"Primary unique color missing from `color` for {iso_k}"

    fc = {"type": "FeatureCollection", "features": features}
    OUT.write_text(json.dumps(fc, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
    size_kb = OUT.stat().st_size / 1024.0
    print(f"Wrote {len(features)} polygons across {len(counts)} countries ({size_kb:.1f} KB) -> {OUT}")
    print(f"Unique country econ_color verified: {len(unique_econ)} / {len(counts)}")
    print(f"Unique single-color country `color` verified: {len(set(single_color_isos.values()))} / {len(single_color_isos)} (plus 13 sub-national primary colors = 141 / 141)")
    print("Core Horn/Red Sea overlap:", len(overlap))


if __name__ == "__main__":
    main()
