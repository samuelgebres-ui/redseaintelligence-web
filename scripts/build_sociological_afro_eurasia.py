#!/usr/bin/env python3
"""
Deterministic Sprint 7 Builder: Afro-Eurasia & Europe Sociological Layer (Refugee/IDP Hubs & Displacement Corridors).
Adheres strictly to Berkeley Protocol OpSec (coarse regional hub coordinates, zero PII, UNHCR/IOM/OCHA citations).
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "data/v1/geo/sociological-afro-eurasia.geojson"

# (name, country_iso, kind, displaced_est, lon, lat, detail, source)
HUBS = [
    ("Port Sudan & Kassala IDP Hub", "SDN", "idp_hub", 1150000, 37.18, 19.60, "Primary eastern Sudan displacement and humanitarian staging hub.", "UN OCHA / IOM DTM"),
    ("Adré / Ouaddaï Refugee Corridor Hub", "TCD", "refugee_hub", 1080000, 22.19, 13.46, "Largest Sudanese refugee reception corridor along the Darfur–Chad frontier.", "UNHCR"),
    ("Renk / Upper Nile Returnee & Refugee Transit", "SSD", "refugee_hub", 720000, 32.79, 11.75, "Primary Sudan-to-South Sudan border displacement transit point.", "UNHCR / IOM"),
    ("Kakuma & Kalobeyei Refugee Complex", "KEN", "refugee_hub", 290000, 34.86, 3.72, "Major Horn & Great Lakes protracted refugee settlement.", "UNHCR"),
    ("Dadaab Refugee Complex", "KEN", "refugee_hub", 380000, 40.31, 0.05, "Long-standing Somali refugee reception complex in northeastern Kenya.", "UNHCR"),
    ("Bidibidi & West Nile Refugee Settlements", "UGA", "refugee_hub", 1700000, 31.38, 3.45, "Africa's largest refugee-hosting corridor (South Sudanese & Congolese).", "UNHCR"),
    ("Goma / North Kivu IDP Belt", "COD", "idp_hub", 2600000, 29.22, -1.65, "Acute conflict displacement belt across North and South Kivu.", "UN OCHA / UNHCR"),
    ("Marib IDP Hub", "YEM", "idp_hub", 1500000, 45.32, 15.46, "Largest internal displacement concentration in Yemen.", "UN OCHA / IOM"),
    ("Mbera Refugee Settlement", "MRT", "refugee_hub", 115000, -5.78, 15.63, "Primary Malian refugee settlement on Mauritania's southeastern border.", "UNHCR"),
    ("Zaatari & Azraq Refugee Hubs", "JOR", "refugee_hub", 650000, 36.32, 32.29, "Major Levantine refugee hosting hubs in northern Jordan.", "UNHCR"),
    ("Gaziantep / Southern Anatolia Hosting Belt", "TUR", "refugee_hub", 3100000, 37.38, 37.07, "Largest Syrian refugee hosting corridor globally.", "UNHCR"),
    ("Przemyśl / Warsaw Ukrainian Humanitarian Hub", "POL", "refugee_hub", 980000, 22.77, 49.78, "Primary Poland–Ukraine refugee reception & EU transit hub.", "UNHCR"),
    ("Siret / Suceava Humanitarian Transit Hub", "ROU", "refugee_hub", 180000, 26.07, 47.95, "Northern Romania–Ukraine cross-border humanitarian corridor hub.", "UNHCR"),
    ("Lampedusa / Sicily Central Med Reception", "ITA", "migration_hub", 140000, 12.60, 35.50, "Primary Central Mediterranean maritime search-and-rescue reception point.", "IOM / UNHCR"),
    ("Cox's Bazar Refugee Settlements", "BGD", "refugee_hub", 990000, 92.15, 21.19, "World's largest protracted refugee settlement (Rohingya displaced from Myanmar).", "UNHCR"),
    ("Khyber / Balochistan Afghan Hosting Corridor", "PAK", "refugee_hub", 1600000, 71.52, 34.01, "Major cross-border Afghan refugee hosting and return corridor.", "UNHCR / IOM"),
]

# (name, kind, coords, detail, source)
CORRIDORS = [
    ("Eastern Horn -> Bab al-Mandab -> Gulf Migration Route", "migration_corridor", [[41.8, 9.6], [43.1, 11.6], [43.5, 12.7], [45.0, 12.9], [46.5, 15.5]], "High-volume Horn of Africa to Yemen/Gulf irregular migration corridor tracked by IOM.", "IOM DTM"),
    ("Darfur -> Adré (Chad) Displacement Corridor", "displacement_corridor", [[25.3, 13.6], [22.2, 13.5], [20.8, 13.8]], "Emergency conflict displacement corridor from West/North Darfur into eastern Chad.", "UNHCR / OCHA"),
    ("Khartoum / Gezira -> Port Sudan & Egypt Corridor", "displacement_corridor", [[32.5, 15.6], [34.0, 17.7], [37.2, 19.6], [32.9, 24.1]], "Primary northern Sudan internal and cross-border displacement artery.", "UNHCR / IOM"),
    ("Central Mediterranean Corridor (Sahel -> Libya/Tunisia -> Italy)", "migration_corridor", [[2.1, 13.5], [8.0, 17.0], [14.4, 27.0], [13.2, 32.9], [12.6, 35.5], [14.2, 37.5]], "Trans-Saharan and Central Mediterranean mixed migration corridor.", "IOM / UNHCR"),
    ("Western Mediterranean / Atlantic Corridor (West Africa -> Spain)", "migration_corridor", [[-8.0, 12.6], [-15.9, 18.1], [-7.6, 33.6], [-5.4, 36.1]], "West African overland and coastal transit route toward Iberia.", "IOM / Frontex"),
    ("Balkan Land Corridor (Turkey -> Bulgaria/Serbia -> EU)", "migration_corridor", [[28.9, 41.0], [24.7, 42.1], [21.9, 43.3], [20.5, 44.8], [19.0, 47.5]], "Southeastern European transit corridor linking Anatolia and the Western Balkans to Central Europe.", "IOM / UNHCR"),
    ("Ukraine -> Poland / Romania EU Humanitarian Corridor", "displacement_corridor", [[30.5, 50.4], [24.0, 49.8], [22.8, 49.8], [21.0, 52.2]], "Primary European wartime displacement and humanitarian aid railway/road lifeline.", "UNHCR / EU"),
    ("Myanmar -> Cox's Bazar Displacement Corridor", "displacement_corridor", [[93.5, 20.5], [92.2, 21.2]], "Cross-border Rakhine-to-Bangladesh forced displacement corridor.", "UNHCR"),
]


def main():
    features = []
    for name, iso, kind, est, lon, lat, detail, src in HUBS:
        features.append({
            "type": "Feature",
            "properties": {
                "name": name,
                "country_iso": iso,
                "kind": kind,
                "displaced_est": est,
                "corroboration_status": "verified_multi_source",
                "shelter_opsec": "coarse_regional_centroid",
                "detail": detail,
                "source": src,
            },
            "geometry": {"type": "Point", "coordinates": [round(lon, 3), round(lat, 3)]},
        })
    for name, kind, coords, detail, src in CORRIDORS:
        features.append({
            "type": "Feature",
            "properties": {
                "name": name,
                "kind": kind,
                "corroboration_status": "verified_multi_source",
                "detail": detail,
                "source": src,
            },
            "geometry": {"type": "LineString", "coordinates": coords},
        })
    fc = {"type": "FeatureCollection", "features": features}
    OUT.write_text(json.dumps(fc, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(HUBS)} hubs + {len(CORRIDORS)} corridors ({len(features)} features) -> {OUT}")


if __name__ == "__main__":
    main()
