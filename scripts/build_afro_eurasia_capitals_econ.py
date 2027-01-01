#!/usr/bin/env python3
"""
Deterministic Builder:
1. Full Afro-Eurasia Monochrome Economic Polygons (data/v1/geo/afro-eurasia-monochrome.geojson)
   - Built from Natural Earth 50m Admin-0 countries (3-decimal coordinates, < 2.5 MB).
   - Covers EVERY Afro-Eurasian country across Africa, Europe, and Asia (including EGY, SDN, SSD,
     ETH, ERI, DJI, SOM, YEM, SAU, MNG, KAZ, plus Indian Ocean sovereign states MUS, SYC, MDV).
   - Enforces One-Somalia by dissolving Natural Earth SOL into SOM into a single seamless Polygon
     with zero internal boundary line and no separate Somaliland sovereign polygon.
   - Uniform monochrome styling properties (color="#1E293B", border="#38BDF8") for Economic & Trade.
2. Full Afro-Eurasia National Capitals (data/v1/geo/afro-eurasia-capitals.geojson)
   - All 148 Afro-Eurasian national capitals across Africa (54), Asia (49), and Europe (45).
"""
import json
import math
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
NE_ADM0 = ROOT.parent / "Red Sea Intelligence Website/data/prefetch/geo/ne_50m_admin_0_countries.geojson"
OUT_MONO = ROOT / "data/v1/geo/afro-eurasia-monochrome.geojson"
OUT_CAPS = ROOT / "data/v1/geo/afro-eurasia-capitals.geojson"

MONO_COLOR = "#1E293B"
MONO_BORDER = "#38BDF8"

# Non-sovereign island dependencies outside Afro-Eurasian mainland / sovereign roster
NE_SKIP = {"IOA", "ALD", "FRO", "GGY", "IMN", "JEY"}

# Normalize Natural Earth ADM0_A3 codes to standard ISO3
NE_ISO_REMAP = {
    "SDS": "SSD",
    "SAH": "ESH",
    "PSX": "PSE",
}

NE_NAME_OVERRIDE = {
    "SSD": "South Sudan",
    "ESH": "Western Sahara",
    "PSE": "Palestine",
    "SOM": "Somalia",
    "SWZ": "Eswatini",
    "MKD": "North Macedonia",
    "CZE": "Czechia",
    "TUR": "Turkey",
    "CIV": "Côte d'Ivoire",
    "COD": "DR Congo",
    "COG": "Republic of the Congo",
    "CAF": "Central African Republic",
    "GNQ": "Equatorial Guinea",
    "STP": "São Tomé and Príncipe",
    "BIH": "Bosnia and Herzegovina",
    "VAT": "Vatican City",
}

INDIAN_OCEAN_CONT = {
    "MUS": "Africa",
    "SYC": "Africa",
    "MDV": "Asia",
}


def round_coords(coords, ndigits=3):
    if not coords:
        return coords
    if isinstance(coords[0], (int, float)):
        return [round(coords[0], ndigits), round(coords[1], ndigits)]
    return [round_coords(c, ndigits) for c in coords]


def ring_planar_area(ring):
    if len(ring) < 3:
        return 0.0
    area = 0.0
    for i in range(len(ring) - 1):
        area += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]
    return abs(area) * 0.5


def ring_area_km2(ring):
    if len(ring) < 3:
        return 0.0
    avg_lat = sum(pt[1] for pt in ring) / len(ring)
    cos_lat = math.cos(math.radians(avg_lat))
    return ring_planar_area(ring) * 111.32 * cos_lat * 110.574


def dissolve_adjacent_rings(ring_a, ring_b):
    """Dissolve two adjacent simple polygon exterior rings sharing a contiguous opposite-winding border."""
    def quant(pt):
        return (round(pt[0], 6), round(pt[1], 6))

    edges = {}
    for ring in (ring_a, ring_b):
        for i in range(len(ring) - 1):
            u = quant(ring[i])
            v = quant(ring[i + 1])
            if u == v:
                continue
            if (v, u) in edges:
                del edges[(v, u)]
            else:
                edges[(u, v)] = (ring[i], ring[i + 1])

    adj = {}
    for (u, v), (p_u, p_v) in edges.items():
        assert u not in adj, f"Branching vertex during One-Somalia dissolve at {u}"
        adj[u] = (v, p_u)

    start = next(iter(adj))
    merged = []
    cur = start
    while True:
        nxt, pt = adj[cur]
        merged.append(pt)
        cur = nxt
        if cur == start:
            break
    merged.append(merged[0])
    assert len(merged) == len(adj) + 1, "Dissolved One-Somalia ring did not consume all exterior edges"
    return merged


def build_monochrome():
    ne0 = json.loads(NE_ADM0.read_text(encoding="utf-8"))
    by_adm0 = {}
    for f in ne0.get("features", []):
        p = f.get("properties", {})
        a3 = p.get("ADM0_A3") or p.get("ISO_A3") or ""
        by_adm0[a3] = f

    # Dissolve SOL (Somaliland) cleanly into SOM (Somalia) for strict One-Somalia geometry
    assert "SOM" in by_adm0 and "SOL" in by_adm0, "Missing SOM or SOL in Natural Earth Admin-0"
    som_ring = by_adm0["SOM"]["geometry"]["coordinates"][0]
    sol_ring = by_adm0["SOL"]["geometry"]["coordinates"][0]
    som_planar_before = ring_planar_area(som_ring) + ring_planar_area(sol_ring)
    unified_som_ring = dissolve_adjacent_rings(som_ring, sol_ring)
    som_planar_after = ring_planar_area(unified_som_ring)
    assert abs(som_planar_after - som_planar_before) < 1e-6, (
        f"One-Somalia planar area mismatch: before={som_planar_before:.6f}, after={som_planar_after:.6f}"
    )
    som_area_after = ring_area_km2(unified_som_ring)

    features = []
    seen_isos = set()
    for f in ne0.get("features", []):
        p = f.get("properties", {})
        raw_adm0 = p.get("ADM0_A3") or p.get("ISO_A3") or ""
        if raw_adm0 in NE_SKIP or raw_adm0 == "SOL":
            continue
        cont = p.get("CONTINENT", "")
        if cont not in ("Africa", "Europe", "Asia") and raw_adm0 not in INDIAN_OCEAN_CONT:
            continue

        iso = NE_ISO_REMAP.get(raw_adm0, raw_adm0)
        assert iso not in seen_isos, f"Duplicate country_iso in monochrome layer: {iso}"
        seen_isos.add(iso)

        if iso == "SOM":
            geom = {"type": "Polygon", "coordinates": [round_coords(unified_som_ring, 3)]}
        else:
            geom = {
                "type": f["geometry"]["type"],
                "coordinates": round_coords(f["geometry"]["coordinates"], 3),
            }

        name = NE_NAME_OVERRIDE.get(iso, p.get("ADMIN") or p.get("NAME") or iso)
        continent = INDIAN_OCEAN_CONT.get(iso, cont)

        features.append({
            "type": "Feature",
            "properties": {
                "name": name,
                "country_iso": iso,
                "color": MONO_COLOR,
                "border": MONO_BORDER,
                "continent": continent,
            },
            "geometry": geom,
        })

    # Hard verification checks
    assert "SOL" not in seen_isos, "Somaliland (SOL) must NOT appear as a separate polygon!"
    required = {"EGY", "SDN", "SSD", "ETH", "ERI", "DJI", "SOM", "YEM", "SAU", "MNG", "KAZ", "UZB", "TKM", "TJK", "KGZ"}
    missing_req = required - seen_isos
    assert not missing_req, f"Missing required countries in monochrome layer: {missing_req}"

    fc = {"type": "FeatureCollection", "features": features}
    OUT_MONO.write_text(json.dumps(fc, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
    size_mb = OUT_MONO.stat().st_size / (1024.0 * 1024.0)
    assert size_mb < 2.5, f"Monochrome GeoJSON exceeds 2.5 MB limit: {size_mb:.3f} MB"
    print(f"Wrote {len(features)} monochrome Afro-Eurasia polygons ({size_mb:.3f} MB) -> {OUT_MONO}")
    print(f"One-Somalia unified SOM polygon verified: {len(unified_som_ring)} vertices, {som_area_after:.0f} km^2 (0 SOL polygons)")
    return seen_isos


# (country_name, country_iso, capital_name, lon, lat, pop_tier, continent)
# pop_tier: "megacity" (>=5M) | "major" (1M-5M) | "regional" (250k-1M) | "small" (<250k)
CAPITALS = [
    # --- AFRICA (54 sovereign states) ---
    ("Eritrea", "ERI", "Asmara", 38.9250, 15.3229, "major", "Africa"),
    ("Ethiopia", "ETH", "Addis Ababa", 38.7578, 9.0300, "megacity", "Africa"),
    ("Sudan", "SDN", "Khartoum", 32.5599, 15.5007, "megacity", "Africa"),
    ("Egypt", "EGY", "Cairo", 31.2357, 30.0444, "megacity", "Africa"),
    ("Djibouti", "DJI", "Djibouti", 43.1456, 11.5886, "regional", "Africa"),
    ("Somalia", "SOM", "Mogadishu", 45.3182, 2.0469, "major", "Africa"),
    ("South Sudan", "SSD", "Juba", 31.5825, 4.8594, "regional", "Africa"),
    ("Kenya", "KEN", "Nairobi", 36.8219, -1.2921, "megacity", "Africa"),
    ("Uganda", "UGA", "Kampala", 32.5825, 0.3476, "major", "Africa"),
    ("DR Congo", "COD", "Kinshasa", 15.2663, -4.4419, "megacity", "Africa"),
    ("Republic of the Congo", "COG", "Brazzaville", 15.2429, -4.2634, "major", "Africa"),
    ("Rwanda", "RWA", "Kigali", 30.0619, -1.9441, "major", "Africa"),
    ("Burundi", "BDI", "Gitega", 29.9246, -3.4271, "small", "Africa"),
    ("Tanzania", "TZA", "Dodoma", 35.7516, -6.1630, "regional", "Africa"),
    ("Chad", "TCD", "N'Djamena", 15.0557, 12.1348, "major", "Africa"),
    ("Central African Republic", "CAF", "Bangui", 18.5582, 4.3947, "regional", "Africa"),
    ("Cameroon", "CMR", "Yaoundé", 11.5021, 3.8480, "major", "Africa"),
    ("Gabon", "GAB", "Libreville", 9.4673, 0.4162, "regional", "Africa"),
    ("Equatorial Guinea", "GNQ", "Malabo", 8.7832, 3.7504, "regional", "Africa"),
    ("São Tomé and Príncipe", "STP", "São Tomé", 6.7273, 0.3365, "small", "Africa"),
    ("Libya", "LBY", "Tripoli", 13.1913, 32.8872, "major", "Africa"),
    ("Algeria", "DZA", "Algiers", 3.0588, 36.7538, "major", "Africa"),
    ("Tunisia", "TUN", "Tunis", 10.1815, 36.8065, "major", "Africa"),
    ("Morocco", "MAR", "Rabat", -6.8498, 34.0209, "major", "Africa"),
    ("Mauritania", "MRT", "Nouakchott", -15.9582, 18.0735, "major", "Africa"),
    ("Mali", "MLI", "Bamako", -8.0029, 12.6392, "major", "Africa"),
    ("Niger", "NER", "Niamey", 2.1254, 13.5116, "major", "Africa"),
    ("Burkina Faso", "BFA", "Ouagadougou", -1.5197, 12.3714, "major", "Africa"),
    ("Nigeria", "NGA", "Abuja", 7.4951, 9.0579, "major", "Africa"),
    ("Ghana", "GHA", "Accra", -0.1870, 5.6037, "major", "Africa"),
    ("Côte d'Ivoire", "CIV", "Yamoussoukro", -5.2767, 6.8276, "regional", "Africa"),
    ("Togo", "TGO", "Lomé", 1.2255, 6.1375, "major", "Africa"),
    ("Benin", "BEN", "Porto-Novo", 2.6289, 6.4969, "regional", "Africa"),
    ("Senegal", "SEN", "Dakar", -17.4467, 14.7167, "major", "Africa"),
    ("Gambia", "GMB", "Banjul", -16.5790, 13.4549, "small", "Africa"),
    ("Guinea-Bissau", "GNB", "Bissau", -15.5984, 11.8636, "regional", "Africa"),
    ("Guinea", "GIN", "Conakry", -13.6785, 9.6412, "major", "Africa"),
    ("Sierra Leone", "SLE", "Freetown", -13.2317, 8.4657, "major", "Africa"),
    ("Liberia", "LBR", "Monrovia", -10.7969, 6.3005, "major", "Africa"),
    ("Cabo Verde", "CPV", "Praia", -23.5133, 14.9331, "small", "Africa"),
    ("Angola", "AGO", "Luanda", 13.2343, -8.8383, "megacity", "Africa"),
    ("Zambia", "ZMB", "Lusaka", 28.3228, -15.3875, "major", "Africa"),
    ("Zimbabwe", "ZWE", "Harare", 31.0530, -17.8252, "major", "Africa"),
    ("Malawi", "MWI", "Lilongwe", 33.7741, -13.9626, "major", "Africa"),
    ("Mozambique", "MOZ", "Maputo", 32.5732, -25.9692, "major", "Africa"),
    ("Namibia", "NAM", "Windhoek", 17.0836, -22.5609, "regional", "Africa"),
    ("Botswana", "BWA", "Gaborone", 25.9231, -24.6282, "regional", "Africa"),
    ("South Africa", "ZAF", "Pretoria", 28.2293, -25.7479, "major", "Africa"),
    ("Lesotho", "LSO", "Maseru", 27.4833, -29.3167, "regional", "Africa"),
    ("Eswatini", "SWZ", "Mbabane", 31.1367, -26.3054, "small", "Africa"),
    ("Madagascar", "MDG", "Antananarivo", 47.5079, -18.8792, "major", "Africa"),
    ("Comoros", "COM", "Moroni", 43.2551, -11.7022, "small", "Africa"),
    ("Mauritius", "MUS", "Port Louis", 57.5012, -20.1609, "small", "Africa"),
    ("Seychelles", "SYC", "Victoria", 55.4513, -4.6191, "small", "Africa"),

    # --- ASIA (49 sovereign states / entities) ---
    ("Yemen", "YEM", "Sana'a", 44.1910, 15.3694, "major", "Asia"),
    ("Saudi Arabia", "SAU", "Riyadh", 46.6753, 24.7136, "megacity", "Asia"),
    ("Syria", "SYR", "Damascus", 36.2765, 33.5138, "major", "Asia"),
    ("Iraq", "IRQ", "Baghdad", 44.3661, 33.3152, "megacity", "Asia"),
    ("Lebanon", "LBN", "Beirut", 35.5018, 33.8938, "major", "Asia"),
    ("Jordan", "JOR", "Amman", 35.9106, 31.9539, "major", "Asia"),
    ("Israel", "ISR", "Jerusalem", 35.2137, 31.7683, "major", "Asia"),
    ("Palestine", "PSE", "Ramallah", 35.2034, 31.9038, "small", "Asia"),
    ("United Arab Emirates", "ARE", "Abu Dhabi", 54.3773, 24.4539, "major", "Asia"),
    ("Qatar", "QAT", "Doha", 51.5310, 25.2854, "major", "Asia"),
    ("Bahrain", "BHR", "Manama", 50.5860, 26.2285, "regional", "Asia"),
    ("Kuwait", "KWT", "Kuwait City", 47.9774, 29.3759, "major", "Asia"),
    ("Oman", "OMN", "Muscat", 58.4059, 23.5880, "major", "Asia"),
    ("Iran", "IRN", "Tehran", 51.3890, 35.6892, "megacity", "Asia"),
    ("Turkey", "TUR", "Ankara", 32.8597, 39.9334, "megacity", "Asia"),
    ("Cyprus", "CYP", "Nicosia", 33.3823, 35.1856, "regional", "Asia"),
    ("Azerbaijan", "AZE", "Baku", 49.8671, 40.4093, "major", "Asia"),
    ("Armenia", "ARM", "Yerevan", 44.5152, 40.1872, "major", "Asia"),
    ("Georgia", "GEO", "Tbilisi", 44.8271, 41.7151, "major", "Asia"),
    ("Afghanistan", "AFG", "Kabul", 69.2075, 34.5553, "major", "Asia"),
    ("Pakistan", "PAK", "Islamabad", 73.0479, 33.6844, "major", "Asia"),
    ("India", "IND", "New Delhi", 77.2090, 28.6139, "megacity", "Asia"),
    ("Bangladesh", "BGD", "Dhaka", 90.4125, 23.8103, "megacity", "Asia"),
    ("Nepal", "NPL", "Kathmandu", 85.3240, 27.7172, "major", "Asia"),
    ("Bhutan", "BTN", "Thimphu", 89.6393, 27.4728, "small", "Asia"),
    ("Sri Lanka", "LKA", "Sri Jayawardenepura Kotte", 79.9182, 6.8941, "regional", "Asia"),
    ("Maldives", "MDV", "Malé", 73.5093, 4.1755, "small", "Asia"),
    ("Myanmar", "MMR", "Naypyidaw", 96.0785, 19.7633, "regional", "Asia"),
    ("Thailand", "THA", "Bangkok", 100.5018, 13.7563, "megacity", "Asia"),
    ("Laos", "LAO", "Vientiane", 102.6331, 17.9757, "regional", "Asia"),
    ("Cambodia", "KHM", "Phnom Penh", 104.9282, 11.5564, "major", "Asia"),
    ("Vietnam", "VNM", "Hanoi", 105.8342, 21.0278, "megacity", "Asia"),
    ("Malaysia", "MYS", "Kuala Lumpur", 101.6869, 3.1390, "megacity", "Asia"),
    ("Singapore", "SGP", "Singapore", 103.8198, 1.3521, "megacity", "Asia"),
    ("Brunei", "BRN", "Bandar Seri Begawan", 114.9401, 4.9031, "small", "Asia"),
    ("Indonesia", "IDN", "Jakarta", 106.8456, -6.2088, "megacity", "Asia"),
    ("Philippines", "PHL", "Manila", 120.9842, 14.5995, "megacity", "Asia"),
    ("Timor-Leste", "TLS", "Dili", 125.5603, -8.5569, "regional", "Asia"),
    ("China", "CHN", "Beijing", 116.4074, 39.9042, "megacity", "Asia"),
    ("Taiwan", "TWN", "Taipei", 121.5654, 25.0330, "major", "Asia"),
    ("Mongolia", "MNG", "Ulaanbaatar", 106.9057, 47.8864, "major", "Asia"),
    ("Japan", "JPN", "Tokyo", 139.6917, 35.6895, "megacity", "Asia"),
    ("South Korea", "KOR", "Seoul", 126.9780, 37.5665, "megacity", "Asia"),
    ("North Korea", "PRK", "Pyongyang", 125.7625, 39.0392, "major", "Asia"),
    ("Kazakhstan", "KAZ", "Astana", 71.4491, 51.1605, "major", "Asia"),
    ("Uzbekistan", "UZB", "Tashkent", 69.2401, 41.2995, "major", "Asia"),
    ("Turkmenistan", "TKM", "Ashgabat", 58.3261, 37.9601, "major", "Asia"),
    ("Tajikistan", "TJK", "Dushanbe", 68.7870, 38.5598, "major", "Asia"),
    ("Kyrgyzstan", "KGZ", "Bishkek", 74.5698, 42.8746, "major", "Asia"),

    # --- EUROPE (45 sovereign states / entities) ---
    ("Russia", "RUS", "Moscow", 37.6173, 55.7558, "megacity", "Europe"),
    ("Ukraine", "UKR", "Kyiv", 30.5234, 50.4501, "major", "Europe"),
    ("Belarus", "BLR", "Minsk", 27.5615, 53.9006, "major", "Europe"),
    ("Poland", "POL", "Warsaw", 21.0122, 52.2297, "major", "Europe"),
    ("Germany", "DEU", "Berlin", 13.4050, 52.5200, "major", "Europe"),
    ("France", "FRA", "Paris", 2.3522, 48.8566, "megacity", "Europe"),
    ("United Kingdom", "GBR", "London", -0.1276, 51.5072, "megacity", "Europe"),
    ("Ireland", "IRL", "Dublin", -6.2603, 53.3498, "major", "Europe"),
    ("Spain", "ESP", "Madrid", -3.7038, 40.4168, "megacity", "Europe"),
    ("Portugal", "PRT", "Lisbon", -9.1393, 38.7223, "major", "Europe"),
    ("Italy", "ITA", "Rome", 12.4964, 41.9028, "major", "Europe"),
    ("Switzerland", "CHE", "Bern", 7.4474, 46.9480, "small", "Europe"),
    ("Austria", "AUT", "Vienna", 16.3738, 48.2082, "major", "Europe"),
    ("Netherlands", "NLD", "Amsterdam", 4.9041, 52.3676, "major", "Europe"),
    ("Belgium", "BEL", "Brussels", 4.3517, 50.8503, "major", "Europe"),
    ("Luxembourg", "LUX", "Luxembourg", 6.1319, 49.6116, "small", "Europe"),
    ("Denmark", "DNK", "Copenhagen", 12.5683, 55.6761, "major", "Europe"),
    ("Norway", "NOR", "Oslo", 10.7522, 59.9139, "regional", "Europe"),
    ("Sweden", "SWE", "Stockholm", 18.0686, 59.3293, "major", "Europe"),
    ("Finland", "FIN", "Helsinki", 24.9384, 60.1699, "regional", "Europe"),
    ("Iceland", "ISL", "Reykjavík", -21.9426, 64.1466, "small", "Europe"),
    ("Estonia", "EST", "Tallinn", 24.7536, 59.4370, "regional", "Europe"),
    ("Latvia", "LVA", "Riga", 24.1052, 56.9496, "regional", "Europe"),
    ("Lithuania", "LTU", "Vilnius", 25.2797, 54.6872, "regional", "Europe"),
    ("Czechia", "CZE", "Prague", 14.4378, 50.0755, "major", "Europe"),
    ("Slovakia", "SVK", "Bratislava", 17.1077, 48.1486, "regional", "Europe"),
    ("Hungary", "HUN", "Budapest", 19.0402, 47.4979, "major", "Europe"),
    ("Romania", "ROU", "Bucharest", 26.1025, 44.4268, "major", "Europe"),
    ("Bulgaria", "BGR", "Sofia", 23.3219, 42.6977, "major", "Europe"),
    ("Greece", "GRC", "Athens", 23.7275, 37.9838, "major", "Europe"),
    ("Croatia", "HRV", "Zagreb", 15.9819, 45.8150, "regional", "Europe"),
    ("Slovenia", "SVN", "Ljubljana", 14.5058, 46.0569, "regional", "Europe"),
    ("Bosnia and Herzegovina", "BIH", "Sarajevo", 18.4131, 43.8563, "regional", "Europe"),
    ("Serbia", "SRB", "Belgrade", 20.4489, 44.7866, "major", "Europe"),
    ("Montenegro", "MNE", "Podgorica", 19.2594, 42.4304, "small", "Europe"),
    ("North Macedonia", "MKD", "Skopje", 21.4254, 41.9981, "regional", "Europe"),
    ("Albania", "ALB", "Tirana", 19.8187, 41.3275, "regional", "Europe"),
    ("Kosovo", "KOS", "Pristina", 21.1655, 42.6629, "small", "Europe"),
    ("Moldova", "MDA", "Chișinău", 28.8638, 47.0105, "regional", "Europe"),
    ("Malta", "MLT", "Valletta", 14.5146, 35.8989, "small", "Europe"),
    ("Andorra", "AND", "Andorra la Vella", 1.5218, 42.5063, "small", "Europe"),
    ("Monaco", "MCO", "Monaco", 7.4246, 43.7384, "small", "Europe"),
    ("San Marino", "SMR", "San Marino", 12.4578, 43.9424, "small", "Europe"),
    ("Liechtenstein", "LIE", "Vaduz", 9.5209, 47.1410, "small", "Europe"),
    ("Vatican City", "VAT", "Vatican City", 12.4534, 41.9029, "small", "Europe"),
]


def build_capitals(mono_isos):
    features = []
    seen_isos = set()
    tier_counts = {}
    for name, iso, cap, lon, lat, pop_tier, continent in CAPITALS:
        assert iso not in seen_isos, f"Duplicate capital ISO: {iso}"
        seen_isos.add(iso)
        tier_counts[pop_tier] = tier_counts.get(pop_tier, 0) + 1
        lon_r = round(lon, 4)
        lat_r = round(lat, 4)
        features.append({
            "type": "Feature",
            "properties": {
                "name": name,
                "country_iso": iso,
                "capital_name": cap,
                "lon": lon_r,
                "lat": lat_r,
                "pop_tier": pop_tier,
                "continent": continent,
            },
            "geometry": {"type": "Point", "coordinates": [lon_r, lat_r]},
        })

    assert len(features) == 148, f"Expected 148 capitals, got {len(features)}"
    missing_from_mono = seen_isos - mono_isos
    assert not missing_from_mono, f"Capitals missing monochrome polygon: {missing_from_mono}"

    fc = {"type": "FeatureCollection", "features": features}
    OUT_CAPS.write_text(json.dumps(fc, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
    size_kb = OUT_CAPS.stat().st_size / 1024.0
    print(f"Wrote {len(features)} Afro-Eurasia national capitals ({tier_counts}) ({size_kb:.1f} KB) -> {OUT_CAPS}")


def main():
    mono_isos = build_monochrome()
    build_capitals(mono_isos)


if __name__ == "__main__":
    main()
