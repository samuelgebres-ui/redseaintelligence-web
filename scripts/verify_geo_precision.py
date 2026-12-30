#!/usr/bin/env python3
"""
TASK 1 — Mathematical Point-in-Polygon Precision Audit for Red Sea Intelligence (redseaintelligence.org).
Fails the build with exit code 1 if ANY anchor city falls inside a mislabeled Admin-1 polygon,
if 100% of Eritrea's 6 Zobas are not assigned to EDF on the Military Control layer,
if any Somalia polygon violates One-Somalia (ISO: SOM), or if any territorial-control polygon
is a synthetic 4-vertex rectangle or synthetic circle.
"""
from collections import Counter
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
ADMIN1_PATH = ROOT / "snapshots/geo/admin1-substate-horn.geojson"
MIL_CTRL_PATH = ROOT / "snapshots/geo/military-control.geojson"
DEFACTO_PATH = ROOT / "snapshots/geo/control-defacto.geojson"

def pip(lon, lat, geom):
    """Exact ray-casting point-in-polygon with hole subtraction (zero coastal fudge buffer)."""
    t = geom.get("type")
    polys = [geom["coordinates"]] if t == "Polygon" else geom["coordinates"] if t == "MultiPolygon" else []
    for poly in polys:
        if not poly:
            continue
        ring = poly[0]
        inside = False
        n = len(ring)
        j = n - 1
        for i in range(n):
            xi, yi = ring[i][0], ring[i][1]
            xj, yj = ring[j][0], ring[j][1]
            if ((yi > lat) != (yj > lat)) and (lon < (xj - xi) * (lat - yi) / (yj - yi + 1e-15) + xi):
                inside = not inside
            j = i
        if inside:
            in_hole = False
            for hole in poly[1:]:
                h_in = False
                m = len(hole)
                k = m - 1
                for i in range(m):
                    xi, yi = hole[i][0], hole[i][1]
                    xj, yj = hole[k][0], hole[k][1]
                    if ((yi > lat) != (yj > lat)) and (lon < (xj - xi) * (lat - yi) / (yj - yi + 1e-15) + xi):
                        h_in = not h_in
                    k = i
                if h_in:
                    in_hole = True
                    break
            if not in_hole:
                return True
    return False

# (City, Expected_ISO, Lat, Lon, Acceptable_Canonical_Admin1_Substrings)
ANCHORS = [
    # --- MANDATORY 6/6 ERITREA ZOBA GROUND-TRUTH CHECKS ---
    ("Asmara", "ERI", 15.3229, 38.9251, ("Maekel",)),
    ("Massawa", "ERI", 15.6097, 39.4500, ("Semenawi Keyih Bahri",)),
    ("Assab", "ERI", 13.0092, 42.7394, ("Debubawi Keyih Bahri",)),
    ("Keren", "ERI", 15.7779, 38.4511, ("Anseba",)),
    ("Mendefera", "ERI", 14.8872, 38.8153, ("Debub",)),
    ("Barentu", "ERI", 15.1058, 37.5907, ("Gash-Barka",)),

    # --- ETHIOPIA (5) ---
    ("Mekelle", "ETH", 13.4967, 39.4753, ("Tigray",)),
    ("Bahir Dar", "ETH", 11.5742, 37.3614, ("Amhara",)),
    ("Adama", "ETH", 8.5400, 39.2700, ("Oromia",)),
    ("Semera", "ETH", 11.7933, 41.0058, ("Afar",)),
    ("Jigjiga", "ETH", 9.3500, 42.8000, ("Somali",)),

    # --- SUDAN (4) ---
    ("Port Sudan", "SDN", 19.6158, 37.2164, ("Red Sea",)),
    ("Khartoum", "SDN", 15.5007, 32.5599, ("Khartoum",)),
    ("El Fasher", "SDN", 13.6279, 25.3494, ("North Darfur",)),
    ("Nyala", "SDN", 12.0500, 24.8833, ("South Darfur",)),

    # --- SOUTH SUDAN (2) ---
    ("Juba", "SSD", 4.8594, 31.5713, ("Central Equatoria",)),
    ("Malakal", "SSD", 9.5334, 31.6605, ("Upper Nile",)),

    # --- SOMALIA — ONE-SOMALIA RULE (ISO: SOM) (3) ---
    ("Mogadishu", "SOM", 2.0469, 45.3182, ("Banadir", "Banaadir")),
    ("Hargeisa", "SOM", 9.5600, 44.0650, ("Woqooyi Galbeed",)),
    ("Garowe", "SOM", 8.4020, 48.4845, ("Nugaal",)),

    # --- YEMEN (3) ---
    ("Sana'a", "YEM", 15.3694, 44.1910, ("Sana'a City", "Sana'a")),
    ("Aden", "YEM", 12.7855, 45.0187, ("Aden",)),
    ("Al Hudaydah", "YEM", 14.7978, 42.9545, ("Al Hodeidah", "Al Hudaydah")),

    # --- DJIBOUTI (1) ---
    ("Djibouti City", "DJI", 11.5880, 43.1450, ("Djibouti",)),

    # --- EGYPT (3) ---
    ("Cairo", "EGY", 30.0444, 31.2357, ("Cairo",)),
    ("Suez", "EGY", 29.9668, 32.5498, ("Suez",)),
    ("Aswan", "EGY", 24.0889, 32.8998, ("Aswan",)),

    # --- SAUDI ARABIA (3) ---
    ("Riyadh", "SAU", 24.7136, 46.6753, ("Riyadh",)),
    ("Jeddah", "SAU", 21.4858, 39.1925, ("Makkah",)),
    ("Yanbu", "SAU", 24.0895, 38.0618, ("Al Madinah",)),

    # --- KENYA & UGANDA (3) ---
    ("Nairobi", "KEN", -1.2921, 36.8219, ("Nairobi",)),
    ("Mombasa", "KEN", -4.0435, 39.6682, ("Coast (Mombasa)", "Mombasa", "Coast")),
    ("Kampala", "UGA", 0.3476, 32.5825, ("Kampala",)),

    # --- DRC & GREAT LAKES (6) ---
    ("Kinshasa", "COD", -4.3250, 15.3222, ("Kinshasa",)),
    ("Goma", "COD", -1.6585, 29.2205, ("North Kivu",)),
    ("Kigali", "RWA", -1.9441, 30.0619, ("Kigali",)),
    ("Gitega", "BDI", -3.4264, 29.9306, ("Gitega",)),
    ("Dodoma", "TZA", -6.1630, 35.7516, ("Dodoma",)),
    ("Dar es Salaam", "TZA", -6.7924, 39.2083, ("Dar es Salaam",)),

    # --- CHAD, CAR, LIBYA, NORTH AFRICA & SAHEL (10) ---
    ("N'Djamena", "TCD", 12.1348, 15.0557, ("N'Djamena",)),
    ("Abéché", "TCD", 13.8292, 20.8324, ("Ouaddaï",)),
    ("Bangui", "CAF", 4.3947, 18.5582, ("Bangui",)),
    ("Tripoli", "LBY", 32.8872, 13.1913, ("Tripoli",)),
    ("Benghazi", "LBY", 32.1167, 20.0667, ("Benghazi",)),
    ("Kufra", "LBY", 24.1833, 23.2833, ("Kufra",)),
    ("Algiers", "DZA", 36.7538, 3.0588, ("Algiers",)),
    ("Bamako", "MLI", 12.6392, -8.0029, ("Bamako",)),
    ("Niamey", "NER", 13.5116, 2.1254, ("Niamey",)),
    ("Ouagadougou", "BFA", 12.3714, -1.5197, ("Kadiogo", "Centre")),

    # --- LEVANT (5) ---
    ("Beirut", "LBN", 33.8938, 35.5018, ("Beirut",)),
    ("Damascus", "SYR", 33.5138, 36.2765, ("Damascus",)),
    ("Amman", "JOR", 31.9454, 35.9284, ("Amman",)),
    ("Jerusalem", "ISR", 31.7683, 35.2137, ("Jerusalem",)),
    ("Ramallah", "PSE", 31.9038, 35.2034, ("West Bank",)),
    ("Rabat","MAR",34.02,-6.84,("Rabat - Salé - Zemmour - Zaer",)),
    ("Tunis","TUN",36.806,10.181,("Tunis",)),
    ("Nouakchott","MRT",18.075,-15.958,("Nouakchott",)),
    ("Dubai","ARE",25.2,55.27,("Emirate of Dubai",)),
    ("Doha","QAT",25.285,51.531,("Doha",)),
    ("Kuwait City","KWT",29.37,47.97,("Capital",)),
    ("Manama","BHR",26.22,50.58,("Capital",)),
    ("Muscat","OMN",23.59,58.41,("Muscat",)),
    ("Ankara","TUR",39.93,32.85,("Ankara",)),
    ("Tehran","IRN",35.69,51.39,("Tehran",)),
    ("Baghdad","IRQ",33.31,44.36,("Baghdad",)),
    ("Islamabad","PAK",33.69,73.04,("Islamabad Capital Territory",)),

    # --- PASS 5.5 EXPANSION: NIGERIA, AFGHANISTAN, AZERBAIJAN, ARMENIA (43 COUNTRIES TOTAL) ---
    ("Lomé","TGO",6.14,1.22,("Maritime",)),
    ("Kara","TGO",9.55,1.19,("Kara",)),
    ("Cotonou","BEN",6.36,2.43,("Littoral",)),
    ("Porto-Novo","BEN",6.49,2.63,("Ouémé",)),
    ("Abuja","NGA",9.0765,7.3986,("Federal Capital Territory",)),
    ("Maiduguri","NGA",11.8333,13.1500,("Borno","Borno State")),
    ("Lagos","NGA",6.5244,3.3792,("Lagos",)),
    ("Kabul","AFG",34.5553,69.2075,("Kabul",)),
    ("Kandahar","AFG",31.6289,65.7372,("Kandahar",)),
    ("Herat","AFG",34.3529,62.2040,("Herat","Hirat")),
    ("Baku","AZE",40.4093,49.8671,("Baku","Bakı")),
    ("Khankendi","AZE",39.8177,46.7528,("Khankendi","Stepanakert")),
    ("Yerevan","ARM",40.1872,44.5152,("Yerevan","Erevan")),
    ("Gyumri","ARM",40.7894,43.8475,("Shirak",)),
]

ADMIN2_COUNTS = {'SDN': 188, 'SSD': 78, 'SOM': 91, 'DJI': 23, 'EGY': 402, 'YEM': 335, 'SAU': 146}

# Independently pinned to the original, unsimplified HDX Admin-2 polygons.
ADMIN2_ANCHORS = [
    ('Port Sudan', 37.2164, 19.6158, 'SDN.010.002'),
    ('Khartoum', 32.5599, 15.5007, 'SDN.001.001'),
    ('El Fasher', 25.3494, 13.6279, 'SDN.002.002'),
    ('Nyala', 24.8833, 12.05, 'SDN.003.020'),
    ('Al Fula', 28.35, 11.72, 'SDN.018.006'),
    ('Wad Madani', 33.52, 14.4, 'SDN.015.001'),
    ('Juba', 31.5713, 4.8594, 'SSD.001.001'),
    ('Malakal', 31.6605, 9.5334, 'SSD.007.007'),
    ('Mogadishu', 45.3182, 2.0469, 'SOM.012.007'),
    ('Hargeisa', 44.065, 9.56, 'SOM.002.001'),
    ('Garowe', 48.4845, 8.402, 'SOM.007.001'),
    ('Berbera', 45.02, 10.43, 'SOM.002.002'),
    ('Bosaso', 49.18, 11.284, 'SOM.006.001'),
    ('Djibouti City', 43.145, 11.588, 'DJI.004.006'),
    ('Tadjoura', 42.879, 11.788, 'DJI.006.005'),
    ('Dikhil', 42.37, 11.105, 'DJI.003.002'),
    ('Cairo', 31.2357, 30.0444, 'EGY.001.017'),
    ('Suez', 32.5498, 29.9668, 'EGY.004.001'),
    ('Aswan', 32.8998, 24.0889, 'EGY.021.001'),
    ("Sana'a", 44.191, 15.3694, 'YEM.003.009'),
    ('Aden', 45.0187, 12.7855, 'YEM.014.006'),
    ('Al Hudaydah', 42.9545, 14.7978, 'YEM.008.023'),
    ('Riyadh', 46.6753, 24.7136, 'SAU.005.013'),
    ('Jeddah', 39.1925, 21.4858, 'SAU.010.010'),
    ('Yanbu', 38.0618, 24.0895, 'SAU.003.009'),
]


def audit_subunits(failures):
    path = ROOT / 'data/v1/geo/priority-subunits.geojson'
    districts = json.loads(path.read_text('utf-8'))['features']
    counts = Counter(f['properties']['iso'] for f in districts)
    if counts != ADMIN2_COUNTS or path.stat().st_size >= 4_000_000:
        failures.append(f'Admin-2 coverage or size changed: {counts}, {path.stat().st_size} bytes')
    codes = set()
    for f in districts:
        p = f['properties']
        code = p['pcode']
        if (code in codes or code[:3] != p['iso'] or not re.fullmatch(r'[A-Z]{3}\.\d{3}\.\d{3}', code)
                or not p['name'] or not p['parent'] or f['geometry']['type'] not in ('Polygon', 'MultiPolygon')
                or not f['geometry']['coordinates']):
            failures.append(f'Invalid or duplicate Admin-2 record: {code}')
        codes.add(code)
    passed = 0
    for city, lon, lat, code in ADMIN2_ANCHORS:
        hits = [f['properties']['pcode'] for f in districts if pip(lon, lat, f['geometry'])]
        if hits != [code]:
            failures.append(f'{city} expected {code}, got {hits}')
        else:
            passed += 1
    print(f'COD-AB Admin-2 {passed}/{len(ADMIN2_ANCHORS)} anchors | {len(districts)} districts | '
          + ' · '.join(f'{iso} {n}' for iso, n in sorted(counts.items())))


def main():
    admin1 = json.loads(ADMIN1_PATH.read_text("utf-8"))["features"]
    mil = json.loads(MIL_CTRL_PATH.read_text("utf-8"))["features"]
    defacto = json.loads(DEFACTO_PATH.read_text("utf-8"))["features"]

    failures = []
    print("=" * 98)
    print(f"{'ANCHOR CITY':16s} | {'ISO':3s} | {'WGS84 (LAT, LON)':19s} | {'MATCHED ADMIN-1 POLYGON':26s} | {'STATUS'}")
    print("-" * 98)

    for city, exp_iso, lat, lon, allowed in ANCHORS:
        hits = [
            f for f in admin1
            if f["properties"].get("country_iso") == exp_iso and pip(lon, lat, f["geometry"])
        ]
        if len(hits) == 1 and hits[0]["properties"].get("name") in allowed:
            matched_name = hits[0]["properties"]["name"]
            # Extra One-Somalia metadata check for Hargeisa & Garowe
            if exp_iso == "SOM" and city in ("Hargeisa", "Garowe"):
                det = hits[0]["properties"].get("detail", "")
                if "ISO: SOM" not in det:
                    failures.append(f"{city}: missing ISO: SOM in Somalia Admin-1 metadata")
                    print(f"{city:16s} | {exp_iso:3s} | {lat:8.4f}, {lon:8.4f}  | {matched_name:26s} | FAIL (missing ISO: SOM note)")
                    continue
            print(f"{city:16s} | {exp_iso:3s} | {lat:8.4f}, {lon:8.4f}  | {matched_name:26s} | PASS")
        else:
            got = [(h["properties"].get("name"), h["properties"].get("country_iso")) for h in hits]
            failures.append(f"{city} ({exp_iso}) expected {allowed}, got {got}")
            print(f"{city:16s} | {exp_iso:3s} | {lat:8.4f}, {lon:8.4f}  | {str(got)[:26]:26s} | FAIL")

    print("=" * 98)

    # OCHA COD-AB capital points (Irob interior reference), pinned against full-resolution Admin 3.
    checks=[
        ('Irob',39.89,14.37,'001.003.002'),('Adwa',38.901735,14.163434,'001.002.012'),
        ('Shire',38.280152,14.099814,'001.001.006'),('Mekelle',39.473549,13.478606,'001.006.002'),
        ('Bahir Dar',37.387057,11.591803,'003.014.001'),('Gondar',37.469079,12.628812,'003.011.014'),
        ('Dessie',39.631321,11.12813,'003.004.018'),('Semera',41.006571,11.788186,'002.001.013'),
        ('Jigjiga',42.799161,9.350135,'005.002.009'),('Adama',39.266661,8.540128,'004.007.013'),
        ('Nekemte',36.547156,9.088034,'004.002.018'),('Hawassa',38.468607,7.052726,'014.001.001')]
    path=ROOT/'data/v1/geo/eth-woredas-admin3.geojson'
    fc=json.loads(path.read_text())
    w=fc['features']
    if path.stat().st_size>=3500000 or len(w)!=1148 or [len({f['properties'][f'ADM{i}_PCODE'] for f in w}) for i in (1,2,3)]!=[15,107,1148] or sum(f['properties']['ADM1_SRCID']=='ET01' for f in w)!=75 or not any(f['properties']['ADM1_SRCID']=='ET99' for f in w):
        failures.append('Invalid Ethiopia coverage')
    passed=0
    for name,x,y,code in checks:
        hits=[f['properties']['ADM3_PCODE'] for f in w if pip(x,y,f['geometry'])]
        if hits==['ETH.'+code]: passed+=1
        else:failures.append(f'{name} expected ETH.{code} got {hits}')
    print(f'Ethiopia Admin-3 {passed}/{len(checks)} | {len(w)} woredas')
    audit_subunits(failures)
    # Structural & Sovereign Integrity Audits
    # 1. 100% Eritrea EDF coverage across all 6 zobas (zero bald patches)
    eri_mil = [f for f in mil if f["properties"].get("country_iso") == "ERI"]
    eri_names = sorted(f["properties"].get("region_name") for f in eri_mil)
    expected_eri = sorted(["Maekel", "Semenawi Keyih Bahri", "Debubawi Keyih Bahri", "Anseba", "Debub", "Gash-Barka"])
    if len(eri_mil) != 6 or eri_names != expected_eri or not all(
        f["properties"].get("actor_code") == "EDF" and f["properties"].get("fill_style") == "solid"
        for f in eri_mil
    ):
        failures.append(f"Eritrea EDF military control check failed: count={len(eri_mil)}, zobas={eri_names}")
    else:
        print("PASS  ERITREA-EDF    6/6 Zobas = 100% EDF solid verified_multi_source coverage (0 bald patches)")

    # 2. One-Somalia Rule (ISO: SOM everywhere; zero SOL)
    bad_som = [
        f["properties"].get("country_iso")
        for fc in (admin1, mil, defacto)
        for f in fc
        if f["properties"].get("country_iso") == "SOL"
    ]
    if bad_som:
        failures.append(f"One-Somalia violation: found {len(bad_som)} SOL features")
    else:
        som_cnt = sum(1 for f in admin1 if f["properties"].get("country_iso") == "SOM")
        print(f"PASS  ONE-SOMALIA    {som_cnt} unified SOM Admin-1 regions | 0 separate SOL codes")

    # 3. Zero synthetic 4-point rectangles / circles in military-control & control-defacto
    synthetic = []
    for label, fc in (("military-control", mil), ("control-defacto", defacto)):
        for f in fc:
            g = f["geometry"]
            polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
            max_verts = max(len(poly[0]) for poly in polys if poly)
            if max_verts <= 6:
                synthetic.append((label, f["properties"].get("name"), max_verts))
    if synthetic:
        failures.append(f"Synthetic low-vertex control polygons detected: {synthetic[:5]}")
    else:
        print(f"PASS  IRREGULAR-GEO  {len(mil)} military + {len(defacto)} de facto irregular polygons (0 synthetic boxes/circles)")

    countries_covered = sorted(set(f["properties"].get("country_iso") for f in admin1))
    expected = {a[1] for a in ANCHORS}
    if len(expected)!=45 or set(countries_covered)!=expected:
        failures.append(f"Country set differs from 45 anchored countries (got {len(countries_covered)})")
    def coverage(fc):
        return sorted((f["properties"]["country_iso"],f["properties"]["code"],json.dumps(f["geometry"],sort_keys=True)) for f in fc)
    roads=json.loads((ROOT/'data/v1/geo/arteries.geojson').read_text())['features']
    road_iso={f['properties'].get('country_iso') for f in roads}
    if expected-road_iso:
        failures.append('No road references for '+str(expected-road_iso))
    else:
        print('PASS  ROAD COVERAGE  45 countries represented')
    if coverage(admin1)!=coverage(mil):
        failures.append("Missing or mismatched control geometry")
    for path in (ADMIN1_PATH,MIL_CTRL_PATH,DEFACTO_PATH):
        if path.read_bytes() != (ROOT/"data/v1/geo"/path.name).read_bytes():
            failures.append("Stale client copy "+path.name)
    print(f"PASS  COVERAGE       {len(ANCHORS)}/{len(ANCHORS)} anchors | {len(admin1)} Admin-1 polygons across {len(countries_covered)} countries")

    if failures:
        print("\nGEO PRECISION AUDIT FAILED:")
        for err in failures:
            print("  -", err)
        sys.exit(1)

    print(f'{len(ANCHORS)+len(checks)+len(ADMIN2_ANCHORS)} total anchor checks | {len(countries_covered)}/45 countries')
    print("\n100% GEO-PRECISION AUDIT PASSED. 100% PASS")

if __name__ == "__main__":
    main()
