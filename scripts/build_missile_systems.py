#!/usr/bin/env python3
"""
Deterministic Builder: Red Sea Intelligence World Missile & Long-Range UAV Range Database
(data/v1/geo/missile-systems.json).
Every range is labeled with Berkeley-Protocol provenance: OFFICIAL | MANUFACTURER | ESTIMATED.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "data/v1/geo/missile-systems.json"

# (id, name, origin_iso, origin_name, category, range_km, range_basis, launch_mode, status, operators, source)
SYSTEMS = [
    # --- YEMEN / ANSAR ALLAH (RED SEA THEATER) ---
    ("yem-palestine-2", "Palestine-2", "YEM", "Yemen (Ansar Allah)", "MRBM / HGV Claimed", 2150, "ESTIMATED", "Land", "In Service", ["Ansar Allah"], "IISS / CSIS Missile Threat"),
    ("yem-toufan", "Toufan (Ghadr Derivative)", "YEM", "Yemen (Ansar Allah)", "MRBM", 1950, "ESTIMATED", "Land", "In Service", ["Ansar Allah"], "CSIS / UN Panel of Experts"),
    ("yem-quds-4", "Quds-4", "YEM", "Yemen (Ansar Allah)", "LACM (Cruise)", 2000, "ESTIMATED", "Land", "In Service", ["Ansar Allah"], "UN Panel / IISS"),
    ("yem-burkan-3", "Burkan-3 / Zulfiqar", "YEM", "Yemen (Ansar Allah)", "MRBM", 1200, "ESTIMATED", "Land", "In Service", ["Ansar Allah"], "CSIS Missile Threat"),
    ("yem-asef", "Asef (Fateh-313 ASBM)", "YEM", "Yemen (Ansar Allah)", "ASBM (Anti-Ship)", 450, "ESTIMATED", "Land", "In Service", ["Ansar Allah"], "DIA / UKMTO"),
    ("yem-tankil", "Tankil", "YEM", "Yemen (Ansar Allah)", "ASBM (Anti-Ship)", 500, "ESTIMATED", "Land", "In Service", ["Ansar Allah"], "DIA / UN Panel"),
    ("yem-samad-3", "Samad-3", "YEM", "Yemen (Ansar Allah)", "OWA-UAV", 1500, "ESTIMATED", "Land", "In Service", ["Ansar Allah"], "UN Panel of Experts"),

    # --- IRAN ---
    ("irn-khorramshahr-4", "Khorramshahr-4 (Kheibar)", "IRN", "Iran", "MRBM", 2000, "OFFICIAL", "Land", "In Service", ["Iran"], "CSIS Missile Threat / IISS"),
    ("irn-sejjil", "Sejjil-2", "IRN", "Iran", "MRBM", 2000, "OFFICIAL", "Land", "In Service", ["Iran"], "CSIS Missile Threat"),
    ("irn-emad", "Emad / Shahab-3", "IRN", "Iran", "MRBM", 1700, "OFFICIAL", "Land", "In Service", ["Iran"], "CSIS Missile Threat"),
    ("irn-paveh", "Paveh (351)", "IRN", "Iran", "LACM (Cruise)", 1650, "OFFICIAL", "Land", "In Service", ["Iran"], "IISS / DIA"),
    ("irn-fattah-1", "Fattah-1", "IRN", "Iran", "MRBM (MaRV)", 1400, "OFFICIAL", "Land", "In Service", ["Iran"], "IISS"),
    ("irn-zolfaghar", "Zolfaghar", "IRN", "Iran", "SRBM", 700, "OFFICIAL", "Land", "In Service", ["Iran"], "CSIS Missile Threat"),
    ("irn-fateh-110", "Fateh-110", "IRN", "Iran", "SRBM", 300, "OFFICIAL", "Land", "In Service", ["Iran", "Syria"], "CSIS Missile Threat"),
    ("irn-shahed-136", "Shahed-136 / Geran-2", "IRN", "Iran", "OWA-UAV", 2000, "ESTIMATED", "Land", "In Service", ["Iran", "Russia", "Ansar Allah"], "DIA / RUSI"),
    ("irn-khalij-fars", "Khalij Fars", "IRN", "Iran", "ASBM (Anti-Ship)", 300, "OFFICIAL", "Land", "In Service", ["Iran"], "CSIS Missile Threat"),

    # --- SAUDI ARABIA, UAE, EGYPT ---
    ("sau-df3a", "DF-3A (CSS-2)", "SAU", "Saudi Arabia", "MRBM", 2800, "ESTIMATED", "Land", "In Service", ["Saudi Arabia"], "CSIS / IISS"),
    ("sau-df21", "DF-21 (CSS-5)", "SAU", "Saudi Arabia", "MRBM", 1750, "ESTIMATED", "Land", "In Service", ["Saudi Arabia"], "IISS Military Balance"),
    ("sau-storm-shadow", "Storm Shadow", "SAU", "Saudi Arabia", "ALCM (Cruise)", 560, "MANUFACTURER", "Air", "In Service", ["Saudi Arabia", "UK", "France", "Italy", "Egypt", "Ukraine"], "MBDA"),
    ("are-black-shaheen", "Black Shaheen", "ARE", "UAE", "ALCM (Cruise)", 290, "MANUFACTURER", "Air", "In Service", ["UAE"], "MBDA / SIPRI"),
    ("egy-scalp", "SCALP-EG", "EGY", "Egypt", "ALCM (Cruise)", 560, "MANUFACTURER", "Air", "In Service", ["Egypt", "France"], "MBDA / IISS"),
    ("egy-project-t", "Project-T (Scud-B Mod)", "EGY", "Egypt", "SRBM", 450, "ESTIMATED", "Land", "In Service", ["Egypt"], "CSIS Missile Threat"),
    ("egy-exocet", "Exocet MM40 Block 3", "EGY", "Egypt", "ASCM (Anti-Ship)", 200, "MANUFACTURER", "Sea / Land", "In Service", ["Egypt", "France", "Morocco", "UAE", "Qatar"], "MBDA"),

    # --- ISRAEL ---
    ("isr-jericho-3", "Jericho III", "ISR", "Israel", "ICBM", 6500, "ESTIMATED", "Land", "In Service", ["Israel"], "CSIS Missile Threat"),
    ("isr-jericho-2", "Jericho II", "ISR", "Israel", "MRBM", 1500, "ESTIMATED", "Land", "In Service", ["Israel"], "CSIS Missile Threat"),
    ("isr-popeye-turbo", "Popeye Turbo SLCM", "ISR", "Israel", "SLCM (Submarine)", 1500, "ESTIMATED", "Sea / Sub", "In Service", ["Israel"], "FAS / CSIS"),
    ("isr-lora", "LORA", "ISR", "Israel", "SRBM", 430, "MANUFACTURER", "Land / Sea", "In Service", ["Israel", "Azerbaijan"], "IAI"),
    ("isr-rampage", "Rampage", "ISR", "Israel", "Air-to-Surface", 250, "MANUFACTURER", "Air", "In Service", ["Israel"], "IAI / Elbit"),

    # --- TURKEY ---
    ("tur-tayfun", "Tayfun", "TUR", "Turkey", "SRBM", 560, "OFFICIAL", "Land", "In Service", ["Turkey"], "Roketsan / Turkish MoD"),
    ("tur-bora", "Bora (Khan)", "TUR", "Turkey", "SRBM", 280, "MANUFACTURER", "Land", "In Service", ["Turkey"], "Roketsan"),
    ("tur-som-j", "SOM-B2 / SOM-J", "TUR", "Turkey", "ALCM (Cruise)", 275, "MANUFACTURER", "Air", "In Service", ["Turkey", "Azerbaijan"], "Roketsan / TÜBİTAK"),
    ("tur-atmaca", "Atmaca", "TUR", "Turkey", "ASCM (Anti-Ship)", 250, "MANUFACTURER", "Sea / Land", "In Service", ["Turkey"], "Roketsan"),
    ("tur-akinci", "Bayraktar Akıncı (Combat Radius)", "TUR", "Turkey", "UCAV Envelope", 1500, "MANUFACTURER", "Air", "In Service", ["Turkey", "Ethiopia", "Saudi Arabia", "Pakistan", "Azerbaijan", "Libya"], "Baykar"),
    ("tur-tb2", "Bayraktar TB2 (LOS Radius)", "TUR", "Turkey", "UCAV Envelope", 300, "MANUFACTURER", "Air", "In Service", ["Turkey", "Ukraine", "Ethiopia", "Djibouti", "Morocco", "Poland", "Romania"], "Baykar"),

    # --- HORN OF AFRICA / REGIONAL STANDOFF ---
    ("chn-wing-loong-2", "Wing Loong II (Combat Radius)", "CHN", "China / Horn Operators", "UCAV Envelope", 1500, "MANUFACTURER", "Air", "In Service", ["China", "Ethiopia", "Egypt", "UAE", "Saudi Arabia", "Pakistan", "Nigeria"], "AVIC / SIPRI"),
    ("chn-phl03", "AR2 / PHL-03 300mm MLRS", "CHN", "China / Horn Operators", "Long-Range MLRS", 130, "MANUFACTURER", "Land", "In Service", ["China", "Ethiopia", "Morocco"], "NORINCO / SIPRI"),
    ("irn-mohajer-6", "Mohajer-6 (Combat Radius)", "IRN", "Iran / Horn Operators", "UCAV Envelope", 200, "ESTIMATED", "Air", "In Service", ["Iran", "Ethiopia", "Sudan", "Russia"], "IISS / OSINT"),

    # --- RUSSIA ---
    ("rus-sarmat", "RS-28 Sarmat", "RUS", "Russia", "ICBM", 18000, "OFFICIAL", "Land", "In Service", ["Russia"], "Russian MoD / CSIS"),
    ("rus-yars", "RS-24 Yars", "RUS", "Russia", "ICBM", 11000, "ESTIMATED", "Land", "In Service", ["Russia"], "CSIS Missile Threat"),
    ("rus-oreshnik", "Oreshnik (RS-26 Derivative)", "RUS", "Russia", "IRBM", 5500, "ESTIMATED", "Land", "In Service", ["Russia"], "IISS / Pentagon Briefings"),
    ("rus-kh101", "Kh-101", "RUS", "Russia", "ALCM (Cruise)", 4500, "ESTIMATED", "Air", "In Service", ["Russia"], "CSIS / RUSI"),
    ("rus-kalibr", "3M-14 Kalibr", "RUS", "Russia", "LACM / SLCM", 2500, "OFFICIAL", "Sea / Sub", "In Service", ["Russia"], "CSIS Missile Threat"),
    ("rus-kinzhal", "Kh-47M2 Kinzhal", "RUS", "Russia", "ALBM (Air-Launched)", 2000, "OFFICIAL", "Air", "In Service", ["Russia"], "CSIS / IISS"),
    ("rus-zircon", "3M22 Zircon", "RUS", "Russia", "Hypersonic ASCM", 1000, "OFFICIAL", "Sea / Sub", "In Service", ["Russia"], "IISS"),
    ("rus-oniks", "P-800 Oniks (Bastion)", "RUS", "Russia", "ASCM / LACM", 600, "OFFICIAL", "Land / Sea", "In Service", ["Russia", "Syria"], "CSIS"),
    ("rus-iskander-m", "9M723 Iskander-M", "RUS", "Russia", "SRBM", 500, "OFFICIAL", "Land", "In Service", ["Russia", "Belarus", "Armenia", "Algeria"], "CSIS Missile Threat"),
    ("rus-s400", "S-400 Triumf (40N6 SAM)", "RUS", "Russia", "SAM Envelope", 400, "OFFICIAL", "Land", "In Service", ["Russia", "Belarus", "Turkey", "India", "China"], "Almaz-Antey / IISS"),

    # --- UKRAINE ---
    ("ukr-long-neptune", "R-360 Long Neptune", "UKR", "Ukraine", "LACM / ASCM", 1000, "OFFICIAL", "Land", "In Service", ["Ukraine"], "Ukrainian MoD"),
    ("ukr-liutyi", "AN-196 Liutyi", "UKR", "Ukraine", "OWA-UAV", 1000, "ESTIMATED", "Land", "In Service", ["Ukraine"], "Ukrainian OSINT / RUSI"),
    ("ukr-peklo", "Peklo / Palianytsia", "UKR", "Ukraine", "Turbojet Drone-Missile", 700, "OFFICIAL", "Land", "In Service", ["Ukraine"], "Ukrainian MoD"),
    ("ukr-hrim-2", "Hrim-2 (Sapsan)", "UKR", "Ukraine", "SRBM", 500, "ESTIMATED", "Land", "Development", ["Ukraine"], "CSIS / Ukrainian MoD"),
    ("ukr-neptune", "R-360 Neptune (Anti-Ship)", "UKR", "Ukraine", "ASCM", 300, "OFFICIAL", "Land", "In Service", ["Ukraine"], "Luch Design Bureau"),

    # --- UNITED STATES / NATO / EUROPE ---
    ("usa-minuteman-3", "LGM-30G Minuteman III", "USA", "United States", "ICBM", 13000, "OFFICIAL", "Land", "In Service", ["United States"], "U.S. Air Force"),
    ("usa-trident-d5", "UGM-133 Trident II D5", "USA", "United States / UK", "SLBM", 12000, "ESTIMATED", "Sea / Sub", "In Service", ["United States", "United Kingdom"], "CSIS / FAS"),
    ("usa-dark-eagle", "Dark Eagle (LRHW)", "USA", "United States", "Hypersonic IRBM", 2775, "OFFICIAL", "Land", "In Service", ["United States"], "U.S. Army"),
    ("usa-tomahawk", "BGM-109 Tomahawk Block V", "USA", "United States", "LACM / SLCM", 1600, "OFFICIAL", "Sea / Sub / Land", "In Service", ["United States", "UK"], "U.S. Navy / Raytheon"),
    ("usa-jassm-er", "AGM-158B JASSM-ER", "USA", "United States / NATO", "ALCM (Cruise)", 925, "OFFICIAL", "Air", "In Service", ["United States", "Poland", "Finland"], "Lockheed Martin"),
    ("usa-prsm", "PrSM Increment 1", "USA", "United States", "SRBM", 500, "OFFICIAL", "Land", "In Service", ["United States"], "U.S. Army"),
    ("usa-atacms", "MGM-140 ATACMS (M57)", "USA", "United States / Allies", "SRBM", 300, "OFFICIAL", "Land", "In Service", ["United States", "Ukraine", "Poland", "Romania", "Turkey", "UAE", "Bahrain"], "Lockheed Martin"),
    ("fra-m51", "M51.3 SLBM", "FRA", "France", "SLBM", 10000, "ESTIMATED", "Sea / Sub", "In Service", ["France"], "French MoD / FAS"),
    ("fra-mdcn", "MdCN (Naval Cruise Missile)", "FRA", "France", "SLCM (Cruise)", 1000, "OFFICIAL", "Sea / Sub", "In Service", ["France"], "MBDA / Marine Nationale"),
    ("eur-taurus", "TAURUS KEPD 350", "ESP", "Germany / Spain", "ALCM (Cruise)", 500, "MANUFACTURER", "Air", "In Service", ["Germany", "Spain"], "TAURUS Systems"),
    ("eur-nsm", "Naval Strike Missile (NSM)", "POL", "NATO / Norway / Poland", "ASCM / LACM", 250, "MANUFACTURER", "Land / Sea", "In Service", ["Poland", "Romania", "Spain", "United States", "Norway"], "Kongsberg"),
    ("eur-aster-30", "SAMP/T Aster 30 (ASPIDES SAM)", "ITA", "France / Italy", "SAM Envelope", 120, "MANUFACTURER", "Land / Sea", "In Service", ["France", "Italy", "Ukraine"], "Eurosam / MBDA"),

    # --- INDIA & PAKISTAN ---
    ("ind-agni-5", "Agni-V", "IND", "India", "ICBM", 5500, "OFFICIAL", "Land", "In Service", ["India"], "DRDO / CSIS"),
    ("ind-agni-4", "Agni-IV", "IND", "India", "IRBM", 4000, "OFFICIAL", "Land", "In Service", ["India"], "DRDO"),
    ("ind-nirbhay", "Nirbhay", "IND", "India", "LACM (Cruise)", 1000, "OFFICIAL", "Land", "In Service", ["India"], "DRDO"),
    ("ind-brahmos-er", "BrahMos-ER", "IND", "India", "Supersonic Cruise", 800, "OFFICIAL", "Land / Sea / Air", "In Service", ["India"], "BrahMos Aerospace"),
    ("pak-shaheen-3", "Shaheen-III", "PAK", "Pakistan", "MRBM", 2750, "OFFICIAL", "Land", "In Service", ["Pakistan"], "ISPR / CSIS"),
    ("pak-ababeel", "Ababeel (MIRV)", "PAK", "Pakistan", "MRBM", 2200, "OFFICIAL", "Land", "Development", ["Pakistan"], "ISPR / CSIS"),
    ("pak-babur-3", "Babur-3", "PAK", "Pakistan", "SLCM (Submarine)", 450, "OFFICIAL", "Sea / Sub", "In Service", ["Pakistan"], "ISPR"),

    # --- CHINA & GLOBAL BENCHMARKS ---
    ("chn-df41", "DF-41 (CSS-20)", "CHN", "China", "ICBM", 12000, "ESTIMATED", "Land", "In Service", ["China"], "CSIS / DoD CMPR"),
    ("chn-df26", "DF-26 (Guam Express)", "CHN", "China", "IRBM / ASBM", 4000, "ESTIMATED", "Land", "In Service", ["China"], "DoD CMPR / CSIS"),
    ("chn-df17", "DF-17 (HGV)", "CHN", "China", "MRBM (Hypersonic)", 2500, "ESTIMATED", "Land", "In Service", ["China"], "DoD CMPR"),
    ("chn-df21d", "DF-21D", "CHN", "China", "ASBM (Anti-Ship)", 1500, "ESTIMATED", "Land", "In Service", ["China"], "DoD CMPR / CSIS"),
    ("chn-cj10", "CJ-10 / DF-10", "CHN", "China", "LACM (Cruise)", 1500, "ESTIMATED", "Land / Air", "In Service", ["China"], "CSIS"),
    ("prk-hwasong-18", "Hwasong-18", "PRK", "North Korea", "ICBM", 15000, "ESTIMATED", "Land", "In Service", ["North Korea"], "CSIS Missile Threat"),
    ("prk-hwasong-12", "Hwasong-12", "PRK", "North Korea", "IRBM", 4500, "ESTIMATED", "Land", "In Service", ["North Korea"], "CSIS Missile Threat"),
]


def range_class(km):
    if km < 1000:
        return "Short Range (<1,000 km)"
    if km < 3000:
        return "Medium Range (1,000–3,000 km)"
    if km < 5500:
        return "Intermediate Range (3,000–5,500 km)"
    return "Intercontinental (>5,500 km)"


def main():
    items = []
    for row in SYSTEMS:
        sid, name, iso, oname, cat, km, basis, mode, st, ops, src = row
        items.append({
            "id": sid,
            "name": name,
            "origin_iso": iso,
            "origin_name": oname,
            "category": cat,
            "range_km": km,
            "range_class": range_class(km),
            "range_basis": basis,
            "launch_mode": mode,
            "status": st,
            "operators": ops,
            "source": src,
        })
    payload = {
        "schema_version": "1.0.0",
        "title": "Red Sea Intelligence — World Missile & Long-Range UAV Range Database",
        "as_of_utc": "2027-01-01T00:00:00Z",
        "system_count": len(items),
        "systems": items,
    }
    OUT.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(items)} missile & UAV systems -> {OUT}")


if __name__ == "__main__":
    main()
