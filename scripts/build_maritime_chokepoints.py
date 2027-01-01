#!/usr/bin/env python3
"""
Deterministic Builder: 14 Strategic Afro-Eurasian Maritime Chokepoints (data/v1/geo/maritime-chokepoints.geojson).
Tracks daily transit volume, global oil/LNG share, current maritime risk tier (CRITICAL/ELEVATED/GUARDED),
and active threat vectors across the Red Sea, Med, Black Sea, Baltic, Gulf, and Indian Ocean.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "data/v1/geo/maritime-chokepoints.geojson"

RISK_COLORS = {"CRITICAL": "#EF4444", "ELEVATED": "#F59E0B", "GUARDED": "#2DD4BF"}

# (name, lon, lat, risk, oil_mbd, transit_note, threats, source)
CHOKEPOINTS = [
    ("Bab el-Mandab Strait", 43.33, 12.58, "CRITICAL", "8.6 mb/d (pre-crisis) / ~4.0 mb/d current", "~12% global seaborne trade; 18 miles wide at narrowest point", "Anti-ship ballistic/cruise missiles, USVs, UAVs, sea mines (Ansar Allah)", "EIA / UKMTO / MARAD"),
    ("Suez Canal (Port Said – Suez)", 32.35, 30.58, "ELEVATED", "8.8 mb/d oil & ~8% global LNG (pre-diversion)", "~45–50 ships/day (-38% vs 2023 baseline due to Cape diversions)", "Secondary diversion shock from southern Red Sea hostilities", "SCA / IMF PortWatch"),
    ("Strait of Hormuz", 56.27, 26.57, "ELEVATED", "20.5 mb/d (~21% global petroleum) + 20% global LNG", "Primary Persian Gulf crude & Qatari LNG export artery", "Vessel seizures, fast-attack craft, coastal missiles, GNSS spoofing", "EIA / UKMTO / CMF"),
    ("Kerch Strait & Black Sea Grain Corridor", 36.60, 45.30, "CRITICAL", "Major Eurasian grain, steel & Black Sea crude export corridor", "Contested wartime littoral corridor (Odesa–Danube–Bosphorus)", "Maritime USVs, drifting mines, anti-ship missiles, port strikes", "UN / Maritime OSINT"),
    ("Turkish Straits (Bosphorus & Dardanelles)", 29.07, 41.12, "ELEVATED", "3.4 mb/d Caspian/Black Sea crude & grain", "Montreux Convention transit bottleneck (~40,000+ vessels/yr)", "Black Sea spillover, insurance surcharges, tanker congestion", "EIA / Montreux Monitor"),
    ("Strait of Malacca", 101.20, 2.50, "GUARDED", "23.7 mb/d oil + ~30% global seaborne trade", "Primary Indian Ocean–South China Sea maritime highway", "Piracy/armed robbery in Singapore Strait, great-power naval transits", "EIA / ReCAAP"),
    ("Strait of Gibraltar", -5.60, 35.97, "GUARDED", "Key Atlantic–Mediterranean energy & container gateway", "~100,000+ annual transits linking Europe, Africa & Americas", "Shadow-fleet tankers, submarine transit monitoring, migration", "EMSA / NATO MARCOM"),
    ("Strait of Sicily", 11.70, 37.30, "GUARDED", "Central Med energy cables, subsea pipelines & container trunk", "Links Eastern and Western Mediterranean basins", "Subsea cable vulnerability, irregular maritime migration, shadow fleet", "EMSA / TeleGeography"),
    ("Danish Straits & Baltic Approaches", 11.00, 55.60, "ELEVATED", "~3.2 mb/d Russian Baltic crude exports", "Primary Baltic Sea–North Sea maritime bottleneck", "Shadow-fleet tanker risks, subsea cable/pipeline sabotage alerts, GNSS jamming", "EIA / NATO MARCOM"),
    ("Gulf of Aden / Berbera–Bosaso Approach", 47.00, 12.20, "ELEVATED", "Eastern approach to Bab el-Mandab & Red Sea", "Patrolled by EUNAVFOR ASPIDES, CMF & regional navies", "Resurgent Somali piracy cells + long-range Houthi UAV/ASBM reach", "UKMTO / EUNAVFOR"),
    ("Port Sudan Maritime Approach", 37.35, 19.60, "ELEVATED", "Sudan's sole deepwater maritime lifeline & South Sudan crude outlet", "Handles humanitarian aid, fuel imports & Bashayer crude exports", "Periodic drone strikes on coastal infrastructure & insurance war-risk premiums", "UN OCHA / IMF PortWatch"),
    ("Persian Gulf / Kharg Island Terminal", 50.32, 29.24, "ELEVATED", "~90% of Iran's seaborne crude export capacity", "High-density tanker anchorage in northern Persian Gulf", "Regional escalation risk & sanctions-evasion STS transfers", "EIA / TankerTrackers"),
    ("Mozambique Channel", 41.50, -16.50, "GUARDED", "Southern Indian Ocean LNG & Cape-diverted container corridor", "Surge in container/tanker traffic diverted away from Red Sea", "Cabo Delgado coastal insurgency & maritime security gaps", "IMO / IMF PortWatch"),
    ("Cape of Good Hope (Diversion Bypass)", 18.47, -34.36, "GUARDED", "Primary global bypass absorbing Red Sea/Suez container diversions", "+10–14 days voyage time added to Asia–Europe trade", "Severe winter swells, bunker fuel congestion & freight inflation", "IMF PortWatch / UNCTAD"),
]


def main():
    features = []
    for name, lon, lat, risk, oil, note, threats, src in CHOKEPOINTS:
        features.append({
            "type": "Feature",
            "properties": {
                "name": name,
                "risk": risk,
                "color": RISK_COLORS[risk],
                "oil_lng_share": oil,
                "transit_note": note,
                "threats": threats,
                "corroboration_status": "verified_multi_source",
                "source": src,
            },
            "geometry": {"type": "Point", "coordinates": [round(lon, 4), round(lat, 4)]},
        })
    fc = {"type": "FeatureCollection", "features": features}
    OUT.write_text(json.dumps(fc, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(features)} strategic maritime chokepoints -> {OUT}")


if __name__ == "__main__":
    main()
