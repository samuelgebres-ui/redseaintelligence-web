#!/usr/bin/env python3
"""
Deterministic Builder: Red Sea Intelligence Full-Spectrum Weapons, Artillery, SAM, UAV & Missile Range Database
(data/v1/geo/missile-systems.json).
Covers every weapon echelon from 4 km tactical mortars & 15 km artillery/FPVs up to 18,000 km ICBMs,
with deep open-source coverage of the Red Sea 7 (ERI, SDN, EGY, DJI, SOM, YEM, SAU) and Eritrean Region 11
(ETH, SSD, KEN, UGA) plus Afro-Eurasia & Europe.
Every range is labeled with Berkeley-Protocol provenance: OFFICIAL | MANUFACTURER | ESTIMATED.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "data/v1/geo/missile-systems.json"

# (id, name, origin_iso, origin_name, weapon_group, category, range_km, range_basis, launch_mode, status, operators, source)
# weapon_group: "ballistic" | "cruise_ascm" | "uav_loitering" | "artillery_mlrs" | "air_defense" | "maritime_usv"
SYSTEMS = [
    # =========================================================================
    # RED SEA THEATER 7 — ERITREA (EDF)
    # =========================================================================
    ("eri-m46-130", "M-46 130mm Field Gun", "ERI", "Eritrea (EDF)", "artillery_mlrs", "Towed Artillery", 27.5, "OFFICIAL", "Land", "In Service", ["Eritrea", "Ethiopia", "Sudan", "Egypt", "Yemen"], "IISS Military Balance"),
    ("eri-2s1-gvozdika", "2S1 Gvozdika 122mm SPG", "ERI", "Eritrea (EDF)", "artillery_mlrs", "Self-Propelled Artillery", 15.2, "OFFICIAL", "Land", "In Service", ["Eritrea", "Ethiopia", "Sudan", "Yemen"], "IISS Military Balance"),
    ("eri-bm21-grad", "BM-21 Grad 122mm MLRS", "ERI", "Eritrea (EDF)", "artillery_mlrs", "MLRS Rocket", 20.4, "OFFICIAL", "Land", "In Service", ["Eritrea", "Ethiopia", "Sudan", "Yemen", "Somalia", "South Sudan"], "IISS Military Balance"),
    ("eri-bm27-uragan", "BM-27 Uragan 220mm MLRS", "ERI", "Eritrea (EDF)", "artillery_mlrs", "Heavy MLRS", 35, "OFFICIAL", "Land", "In Service", ["Eritrea", "Russia", "Ukraine"], "IISS Military Balance"),
    ("eri-p15-termit", "P-15 Termit (SS-N-2 Styx)", "ERI", "Eritrea (EDF Navy)", "cruise_ascm", "Coastal / Naval ASCM", 80, "OFFICIAL", "Sea / Land", "In Service", ["Eritrea", "Egypt", "Yemen"], "IISS / Jane's"),
    ("eri-s75-dvina", "S-75 Dvina (SA-2) SAM", "ERI", "Eritrea (EDF Air Defense)", "air_defense", "Medium-Range SAM", 45, "OFFICIAL", "Land", "In Service", ["Eritrea", "Ethiopia", "Egypt", "Sudan"], "IISS Military Balance"),
    ("eri-2k12-kub", "2K12 Kub (SA-6) SAM", "ERI", "Eritrea (EDF Air Defense)", "air_defense", "Tactical SAM", 24, "OFFICIAL", "Land", "In Service", ["Eritrea", "Egypt", "Ethiopia"], "IISS Military Balance"),
    ("eri-igla-manpads", "9K38 Igla (SA-18) MANPADS", "ERI", "Eritrea (EDF)", "air_defense", "SHORAD / MANPADS", 5.2, "OFFICIAL", "Land", "In Service", ["Eritrea", "Ethiopia", "Sudan", "Egypt"], "IISS Military Balance"),

    # =========================================================================
    # RED SEA THEATER 7 — YEMEN (ANSAR ALLAH / PLC / STC / NATIONAL RESISTANCE)
    # =========================================================================
    ("yem-palestine-2", "Palestine-2", "YEM", "Yemen (Ansar Allah)", "ballistic", "MRBM / HGV Claimed", 2150, "ESTIMATED", "Land", "In Service", ["Ansar Allah"], "IISS / CSIS Missile Threat"),
    ("yem-toufan", "Toufan (Ghadr Derivative)", "YEM", "Yemen (Ansar Allah)", "ballistic", "MRBM", 1950, "ESTIMATED", "Land", "In Service", ["Ansar Allah"], "CSIS / UN Panel of Experts"),
    ("yem-quds-4", "Quds-4", "YEM", "Yemen (Ansar Allah)", "cruise_ascm", "LACM (Cruise)", 2000, "ESTIMATED", "Land", "In Service", ["Ansar Allah"], "UN Panel / IISS"),
    ("yem-burkan-3", "Burkan-3 / Zulfiqar", "YEM", "Yemen (Ansar Allah)", "ballistic", "MRBM", 1200, "ESTIMATED", "Land", "In Service", ["Ansar Allah"], "CSIS Missile Threat"),
    ("yem-tankil", "Tankil", "YEM", "Yemen (Ansar Allah)", "ballistic", "ASBM (Anti-Ship)", 500, "ESTIMATED", "Land", "In Service", ["Ansar Allah"], "DIA / UN Panel"),
    ("yem-asef", "Asef (Fateh-313 ASBM)", "YEM", "Yemen (Ansar Allah)", "ballistic", "ASBM (Anti-Ship)", 450, "ESTIMATED", "Land", "In Service", ["Ansar Allah"], "DIA / UKMTO"),
    ("yem-al-mandab-2", "Al-Mandab-2 / Sayyad ASCM", "YEM", "Yemen (Ansar Allah)", "cruise_ascm", "Coastal Anti-Ship Cruise", 300, "ESTIMATED", "Land", "In Service", ["Ansar Allah"], "DIA / UKMTO / UN Panel"),
    ("yem-c802-noor", "Al-Mandab-1 / C-802 (Noor)", "YEM", "Yemen (Ansar Allah)", "cruise_ascm", "Coastal Anti-Ship Cruise", 120, "ESTIMATED", "Land", "In Service", ["Ansar Allah", "Iran"], "DIA / CSIS"),
    ("yem-badr-1", "Badr-1 / Badr-P Guided Rocket", "YEM", "Yemen (Ansar Allah)", "artillery_mlrs", "Guided Artillery Rocket", 160, "ESTIMATED", "Land", "In Service", ["Ansar Allah"], "UN Panel of Experts"),
    ("yem-samad-3", "Samad-3", "YEM", "Yemen (Ansar Allah)", "uav_loitering", "OWA-UAV", 1500, "ESTIMATED", "Land", "In Service", ["Ansar Allah"], "UN Panel of Experts"),
    ("yem-qasef-2k", "Qasef-2K Loitering Munition", "YEM", "Yemen (Ansar Allah)", "uav_loitering", "Tactical OWA-UAV", 150, "ESTIMATED", "Land", "In Service", ["Ansar Allah"], "UN Panel of Experts"),
    ("yem-barq-2", "Barq-2 / Saqr SAM", "YEM", "Yemen (Ansar Allah)", "air_defense", "Medium SAM", 70, "ESTIMATED", "Land", "In Service", ["Ansar Allah"], "DIA / IISS"),
    ("yem-toofan-usv", "Toofan-1 / W Blowfish USV", "YEM", "Yemen (Ansar Allah)", "maritime_usv", "Explosive Drone Boat (USV)", 120, "ESTIMATED", "Sea", "In Service", ["Ansar Allah"], "UKMTO / CENTCOM"),

    # =========================================================================
    # RED SEA THEATER 7 — SUDAN (SAF & RSF)
    # =========================================================================
    ("sdn-ws2-mlrs", "WS-1 / WS-2 302mm MLRS", "SDN", "Sudan (SAF)", "artillery_mlrs", "Heavy Guided MLRS", 180, "MANUFACTURER", "Land", "In Service", ["Sudan (SAF)", "China"], "SIPRI / IISS"),
    ("sdn-taka-mlrs", "Taka / BM-21 122mm MLRS", "SDN", "Sudan (SAF / RSF)", "artillery_mlrs", "MLRS Rocket", 40, "OFFICIAL", "Land", "In Service", ["Sudan (SAF)", "RSF"], "IISS / Sudan War Monitor"),
    ("sdn-type59-130", "Type 59-1 130mm Field Gun", "SDN", "Sudan (SAF / RSF)", "artillery_mlrs", "Towed Artillery", 27.5, "OFFICIAL", "Land", "In Service", ["Sudan (SAF)", "RSF"], "IISS Military Balance"),
    ("sdn-mohajer-6", "Mohajer-6 UCAV (Sudan Theater)", "SDN", "Sudan (SAF)", "uav_loitering", "Tactical UCAV", 200, "ESTIMATED", "Air", "In Service", ["Sudan (SAF)", "Iran", "Ethiopia"], "Reuters / IISS"),
    ("sdn-ababil-3", "Ababil-3 / Zajil Tactical UAV", "SDN", "Sudan (SAF)", "uav_loitering", "Tactical ISR/Strike UAV", 120, "ESTIMATED", "Air", "In Service", ["Sudan (SAF)", "Iran"], "IISS / OSINT"),
    ("sdn-ch95-rsf", "Sunflower / Commercial-Mod OWA-UAV", "SDN", "Sudan (RSF)", "uav_loitering", "Long-Range Strike Drone", 300, "ESTIMATED", "Land", "In Service", ["RSF"], "Sudan War Monitor / UN Panel"),
    ("sdn-fk2000", "FK-2000 / Pantsir-S1 SHORAD", "SDN", "Sudan (RSF / Regional)", "air_defense", "Mobile SHORAD", 25, "MANUFACTURER", "Land", "In Service", ["RSF (documented)", "UAE", "Ethiopia"], "CASIC / OSINT"),
    ("sdn-fb10a", "FB-10A / FN-6 SHORAD", "SDN", "Sudan (SAF / RSF)", "air_defense", "Short-Range SAM", 10, "MANUFACTURER", "Land", "In Service", ["Sudan (SAF)", "RSF"], "SIPRI / IISS"),

    # =========================================================================
    # RED SEA THEATER 7 — EGYPT, SAUDI ARABIA, DJIBOUTI, SOMALIA
    # =========================================================================
    ("egy-scalp", "SCALP-EG", "EGY", "Egypt (EAF)", "cruise_ascm", "ALCM (Cruise)", 560, "MANUFACTURER", "Air", "In Service", ["Egypt", "France"], "MBDA / IISS"),
    ("egy-project-t", "Project-T (Scud-B Mod)", "EGY", "Egypt (EAF)", "ballistic", "SRBM", 450, "ESTIMATED", "Land", "In Service", ["Egypt"], "CSIS Missile Threat"),
    ("egy-s300vm", "S-300VM (Antey-2500) SAM", "EGY", "Egypt (Air Defense)", "air_defense", "Long-Range SAM / ABM", 250, "OFFICIAL", "Land", "In Service", ["Egypt", "Russia"], "IISS Military Balance"),
    ("egy-iris-t-slm", "IRIS-T SLM Air Defense", "EGY", "Egypt (Air Defense)", "air_defense", "Medium-Range SAM", 40, "MANUFACTURER", "Land", "In Service", ["Egypt", "Ukraine", "Germany"], "Diehl Defence"),
    ("egy-buk-m2e", "Buk-M2E SAM", "EGY", "Egypt (Air Defense)", "air_defense", "Medium-Range SAM", 45, "OFFICIAL", "Land", "In Service", ["Egypt", "Russia", "Syria"], "IISS Military Balance"),
    ("egy-exocet", "Exocet MM40 Block 3", "EGY", "Egypt (Navy)", "cruise_ascm", "ASCM (Anti-Ship)", 200, "MANUFACTURER", "Sea / Land", "In Service", ["Egypt", "France", "Morocco", "UAE", "Qatar"], "MBDA"),
    ("egy-k9a1", "K9A1 EGY 155mm SPG", "EGY", "Egypt (Army)", "artillery_mlrs", "Self-Propelled Artillery", 54, "MANUFACTURER", "Land", "In Service", ["Egypt", "Poland", "Turkey"], "Hanwha Aerospace"),
    ("egy-sakr-45", "Sakr-45 122mm MLRS", "EGY", "Egypt (Army)", "artillery_mlrs", "MLRS Rocket", 45, "OFFICIAL", "Land", "In Service", ["Egypt"], "IISS Military Balance"),
    ("sau-df3a", "DF-3A (CSS-2)", "SAU", "Saudi Arabia (RSSMF)", "ballistic", "MRBM", 2800, "ESTIMATED", "Land", "In Service", ["Saudi Arabia"], "CSIS / IISS"),
    ("sau-df21", "DF-21 (CSS-5)", "SAU", "Saudi Arabia (RSSMF)", "ballistic", "MRBM", 1750, "ESTIMATED", "Land", "In Service", ["Saudi Arabia"], "IISS Military Balance"),
    ("sau-storm-shadow", "Storm Shadow", "SAU", "Saudi Arabia (RSAF)", "cruise_ascm", "ALCM (Cruise)", 560, "MANUFACTURER", "Air", "In Service", ["Saudi Arabia", "UK", "France", "Italy", "Egypt", "Ukraine"], "MBDA"),
    ("sau-thaad", "THAAD Missile Defense", "SAU", "Saudi Arabia (RSADF)", "air_defense", "Upper-Tier ABM", 200, "OFFICIAL", "Land", "In Service", ["Saudi Arabia", "UAE", "United States"], "Lockheed Martin / MDA"),
    ("sau-patriot-pac3", "Patriot PAC-3 MSE", "SAU", "Saudi Arabia (RSADF)", "air_defense", "Long-Range SAM / ABM", 120, "ESTIMATED", "Land", "In Service", ["Saudi Arabia", "UAE", "Qatar", "Kuwait", "Poland", "Romania", "Ukraine"], "CSIS / Lockheed Martin"),
    ("sau-astros-2", "ASTROS II MLRS (SS-80)", "SAU", "Saudi Arabia (RSLF)", "artillery_mlrs", "Heavy MLRS", 90, "MANUFACTURER", "Land", "In Service", ["Saudi Arabia", "Qatar", "Bahrain"], "Avibras / IISS"),
    ("sau-caesar-155", "CAESAR 155mm SPG", "SAU", "Saudi Arabia (SANG)", "artillery_mlrs", "Self-Propelled Artillery", 42, "MANUFACTURER", "Land", "In Service", ["Saudi Arabia", "France", "Ukraine", "Morocco"], "KNDS / Nexter"),
    ("sau-harpoon-b2", "RGM-84 Harpoon Block II", "SAU", "Saudi Arabia (RSNF)", "cruise_ascm", "Naval Anti-Ship Cruise", 124, "OFFICIAL", "Sea / Air", "In Service", ["Saudi Arabia", "Egypt", "UAE", "Bahrain", "Turkey"], "Boeing / US Navy"),
    ("dji-mq9-reaper", "MQ-9 Reaper (Chabelley ISR/Strike)", "DJI", "Djibouti (US AFRICOM)", "uav_loitering", "MALE UCAV Combat Radius", 1850, "OFFICIAL", "Air", "In Service", ["United States", "France", "Italy", "Spain", "India"], "USAF / General Atomics"),
    ("dji-sm6-naval", "RIM-174 SM-6 (Red Sea Naval AAW)", "DJI", "Red Sea Coalition (USN / ASPIDES)", "air_defense", "Naval Long-Range SAM", 240, "ESTIMATED", "Sea", "In Service", ["United States"], "US Navy / CSIS"),
    ("som-d30-122", "D-30 122mm Howitzer", "SOM", "Somalia (SNA / AUSSOM — ISO: SOM)", "artillery_mlrs", "Towed Artillery", 15.4, "OFFICIAL", "Land", "In Service", ["Somalia", "Ethiopia", "Kenya", "Uganda", "Sudan"], "IISS Military Balance"),
    ("som-120mm-mortar", "120mm Heavy Mortar", "SOM", "Somalia (SNA / Regional — ISO: SOM)", "artillery_mlrs", "Heavy Mortar", 7.2, "OFFICIAL", "Land", "In Service", ["Somalia", "Ethiopia", "Sudan", "Yemen"], "IISS Military Balance"),
    ("som-82mm-mortar", "82mm Tactical Mortar", "SOM", "Somalia / Horn Theaters", "artillery_mlrs", "Tactical Mortar", 4.0, "OFFICIAL", "Land", "In Service", ["Multiple State & Non-State Forces"], "IISS"),

    # =========================================================================
    # ERITREAN REGION 11 — ETHIOPIA, SOUTH SUDAN, KENYA, UGANDA
    # =========================================================================
    ("eth-ar2-phl03", "AR2 / PHL-03 300mm MLRS", "ETH", "Ethiopia (ENDF)", "artillery_mlrs", "Heavy MLRS", 130, "MANUFACTURER", "Land", "In Service", ["Ethiopia", "China", "Morocco"], "NORINCO / SIPRI"),
    ("eth-a200-mlrs", "A-200 / WS-1 Guided MLRS", "ETH", "Ethiopia (ENDF)", "artillery_mlrs", "Long-Range Guided MLRS", 200, "MANUFACTURER", "Land", "In Service", ["Ethiopia", "China"], "SIPRI / IISS"),
    ("eth-sh15-155", "SH-15 / PLZ-45 155mm SPG", "ETH", "Ethiopia (ENDF)", "artillery_mlrs", "Self-Propelled Artillery", 53, "MANUFACTURER", "Land", "In Service", ["Ethiopia", "Pakistan", "Saudi Arabia", "Kuwait"], "NORINCO / SIPRI"),
    ("eth-tmid-0014", "TMID-0014 One-Way Attack Drone", "ETH", "Ethiopia (ENDF / Frontlines.et)", "uav_loitering", "OWA-UAV", 180, "ESTIMATED", "Land", "In Service", ["Ethiopia"], "Frontlines.et / OSINT"),
    ("eth-pantsir-s1", "Pantsir-S1 (SA-22) SHORAD", "ETH", "Ethiopia (ENDF Air Defense)", "air_defense", "Mobile SHORAD", 20, "OFFICIAL", "Land", "In Service", ["Ethiopia", "Russia", "UAE", "Algeria", "Iraq", "Serbia"], "IISS Military Balance"),
    ("eth-s125-neva", "S-125 Neva/Pechora (SA-3)", "ETH", "Ethiopia (ENDF Air Defense)", "air_defense", "Short/Medium SAM", 25, "OFFICIAL", "Land", "In Service", ["Ethiopia", "Egypt", "Uganda", "Tanzania", "Algeria"], "IISS Military Balance"),
    ("ken-nora-b52", "Nora B-52 155mm SPG", "KEN", "Kenya (KDF)", "artillery_mlrs", "Self-Propelled Artillery", 41, "MANUFACTURER", "Land", "In Service", ["Kenya", "Serbia", "Azerbaijan", "Bangladesh"], "Yugoimport / SIPRI"),
    ("uga-atmos-2000", "ATMOS 2000 155mm SPG", "UGA", "Uganda (UPDF)", "artillery_mlrs", "Self-Propelled Artillery", 41, "MANUFACTURER", "Land", "In Service", ["Uganda", "Rwanda", "Azerbaijan", "Romania"], "Elbit Systems / SIPRI"),
    ("uga-su30-radius", "Su-30MK2 Combat Radius", "UGA", "Uganda (UPDF Air Force)", "uav_loitering", "Fighter Combat Radius", 1500, "OFFICIAL", "Air", "In Service", ["Uganda", "Algeria", "India", "Russia", "China"], "IISS Military Balance"),
    ("ssd-bm21", "BM-21 / Type 63 107mm Rocket", "SSD", "South Sudan (SSPDF / SPLM-IO)", "artillery_mlrs", "Light Tactical Rocket", 8.5, "OFFICIAL", "Land", "In Service", ["South Sudan", "Sudan", "Somalia", "Yemen"], "IISS Military Balance"),

    # =========================================================================
    # IRAN, UAE, ISRAEL, TURKEY (EXTENDED MENA)
    # =========================================================================
    ("irn-khorramshahr-4", "Khorramshahr-4 (Kheibar)", "IRN", "Iran", "ballistic", "MRBM", 2000, "OFFICIAL", "Land", "In Service", ["Iran"], "CSIS Missile Threat / IISS"),
    ("irn-sejjil", "Sejjil-2", "IRN", "Iran", "ballistic", "MRBM", 2000, "OFFICIAL", "Land", "In Service", ["Iran"], "CSIS Missile Threat"),
    ("irn-emad", "Emad / Shahab-3", "IRN", "Iran", "ballistic", "MRBM", 1700, "OFFICIAL", "Land", "In Service", ["Iran"], "CSIS Missile Threat"),
    ("irn-paveh", "Paveh (351)", "IRN", "Iran", "cruise_ascm", "LACM (Cruise)", 1650, "OFFICIAL", "Land", "In Service", ["Iran"], "IISS / DIA"),
    ("irn-fattah-1", "Fattah-1", "IRN", "Iran", "ballistic", "MRBM (MaRV)", 1400, "OFFICIAL", "Land", "In Service", ["Iran"], "IISS"),
    ("irn-zolfaghar", "Zolfaghar", "IRN", "Iran", "ballistic", "SRBM", 700, "OFFICIAL", "Land", "In Service", ["Iran"], "CSIS Missile Threat"),
    ("irn-fateh-110", "Fateh-110", "IRN", "Iran", "ballistic", "SRBM", 300, "OFFICIAL", "Land", "In Service", ["Iran", "Syria"], "CSIS Missile Threat"),
    ("irn-shahed-136", "Shahed-136 / Geran-2", "IRN", "Iran", "uav_loitering", "OWA-UAV", 2000, "ESTIMATED", "Land", "In Service", ["Iran", "Russia", "Ansar Allah"], "DIA / RUSI"),
    ("irn-khalij-fars", "Khalij Fars", "IRN", "Iran", "ballistic", "ASBM (Anti-Ship)", 300, "OFFICIAL", "Land", "In Service", ["Iran"], "CSIS Missile Threat"),
    ("irn-bavar-373", "Bavar-373 SAM", "IRN", "Iran", "air_defense", "Long-Range SAM", 200, "OFFICIAL", "Land", "In Service", ["Iran"], "IISS"),
    ("are-black-shaheen", "Black Shaheen", "ARE", "UAE", "cruise_ascm", "ALCM (Cruise)", 290, "MANUFACTURER", "Air", "In Service", ["UAE"], "MBDA / SIPRI"),
    ("are-chunmoo", "K239 Chunmoo MLRS", "ARE", "UAE / Poland / Saudi Arabia", "artillery_mlrs", "Guided MLRS / Tactical Ballistic", 290, "MANUFACTURER", "Land", "In Service", ["UAE", "Saudi Arabia", "Poland"], "Hanwha Aerospace"),
    ("isr-jericho-3", "Jericho III", "ISR", "Israel", "ballistic", "ICBM", 6500, "ESTIMATED", "Land", "In Service", ["Israel"], "CSIS Missile Threat"),
    ("isr-jericho-2", "Jericho II", "ISR", "Israel", "ballistic", "MRBM", 1500, "ESTIMATED", "Land", "In Service", ["Israel"], "CSIS Missile Threat"),
    ("isr-popeye-turbo", "Popeye Turbo SLCM", "ISR", "Israel", "cruise_ascm", "SLCM (Submarine)", 1500, "ESTIMATED", "Sea / Sub", "In Service", ["Israel"], "FAS / CSIS"),
    ("isr-lora", "LORA", "ISR", "Israel", "ballistic", "SRBM", 430, "MANUFACTURER", "Land / Sea", "In Service", ["Israel", "Azerbaijan"], "IAI"),
    ("isr-rampage", "Rampage", "ISR", "Israel", "ballistic", "Air-to-Surface", 250, "MANUFACTURER", "Air", "In Service", ["Israel"], "IAI / Elbit"),
    ("isr-davids-sling", "David's Sling SAM", "ISR", "Israel", "air_defense", "Long-Range SAM / ABM", 250, "ESTIMATED", "Land", "In Service", ["Israel"], "Rafael / CSIS"),
    ("isr-iron-dome", "Iron Dome (Tamir)", "ISR", "Israel", "air_defense", "C-RAM / Short-Range SAM", 70, "MANUFACTURER", "Land / Sea", "In Service", ["Israel"], "Rafael"),
    ("isr-hero-120", "Hero-120 Loitering Munition", "ISR", "Israel", "uav_loitering", "Tactical Loitering Munition", 60, "MANUFACTURER", "Land / Sea", "In Service", ["Israel", "United States"], "UVision"),
    ("tur-tayfun", "Tayfun", "TUR", "Turkey", "ballistic", "SRBM", 560, "OFFICIAL", "Land", "In Service", ["Turkey"], "Roketsan / Turkish MoD"),
    ("tur-bora", "Bora (Khan)", "TUR", "Turkey", "ballistic", "SRBM", 280, "MANUFACTURER", "Land", "In Service", ["Turkey"], "Roketsan"),
    ("tur-som-j", "SOM-B2 / SOM-J", "TUR", "Turkey", "cruise_ascm", "ALCM (Cruise)", 275, "MANUFACTURER", "Air", "In Service", ["Turkey", "Azerbaijan"], "Roketsan / TÜBİTAK"),
    ("tur-atmaca", "Atmaca", "TUR", "Turkey", "cruise_ascm", "ASCM (Anti-Ship)", 250, "MANUFACTURER", "Sea / Land", "In Service", ["Turkey"], "Roketsan"),
    ("tur-trg300", "TRG-300 Kaplan Guided Rocket", "TUR", "Turkey", "artillery_mlrs", "Guided MLRS", 120, "MANUFACTURER", "Land", "In Service", ["Turkey", "Azerbaijan", "Bangladesh"], "Roketsan"),
    ("tur-akinci", "Bayraktar Akıncı (Combat Radius)", "TUR", "Turkey", "uav_loitering", "HALE/MALE UCAV", 1500, "MANUFACTURER", "Air", "In Service", ["Turkey", "Ethiopia", "Saudi Arabia", "Pakistan", "Azerbaijan", "Libya"], "Baykar"),
    ("tur-tb2", "Bayraktar TB2 (LOS Radius)", "TUR", "Turkey", "uav_loitering", "Tactical UCAV", 300, "MANUFACTURER", "Air", "In Service", ["Turkey", "Ukraine", "Ethiopia", "Djibouti", "Somalia", "Morocco", "Poland", "Romania"], "Baykar"),
    ("tur-siper", "SİPER Block 1 Air Defense", "TUR", "Turkey", "air_defense", "Long-Range SAM", 100, "OFFICIAL", "Land", "In Service", ["Turkey"], "Aselsan / Roketsan"),

    # =========================================================================
    # RUSSIA & UKRAINE (BLACK SEA & EUROPE THEATER)
    # =========================================================================
    ("rus-sarmat", "RS-28 Sarmat", "RUS", "Russia", "ballistic", "ICBM", 18000, "OFFICIAL", "Land", "In Service", ["Russia"], "Russian MoD / CSIS"),
    ("rus-yars", "RS-24 Yars", "RUS", "Russia", "ballistic", "ICBM", 11000, "ESTIMATED", "Land", "In Service", ["Russia"], "CSIS Missile Threat"),
    ("rus-oreshnik", "Oreshnik (RS-26 Derivative)", "RUS", "Russia", "ballistic", "IRBM", 5500, "ESTIMATED", "Land", "In Service", ["Russia"], "IISS / Pentagon Briefings"),
    ("rus-kh101", "Kh-101", "RUS", "Russia", "cruise_ascm", "ALCM (Cruise)", 4500, "ESTIMATED", "Air", "In Service", ["Russia"], "CSIS / RUSI"),
    ("rus-kalibr", "3M-14 Kalibr", "RUS", "Russia", "cruise_ascm", "LACM / SLCM", 2500, "OFFICIAL", "Sea / Sub", "In Service", ["Russia"], "CSIS Missile Threat"),
    ("rus-kinzhal", "Kh-47M2 Kinzhal", "RUS", "Russia", "ballistic", "ALBM (Air-Launched)", 2000, "OFFICIAL", "Air", "In Service", ["Russia"], "CSIS / IISS"),
    ("rus-zircon", "3M22 Zircon", "RUS", "Russia", "cruise_ascm", "Hypersonic ASCM", 1000, "OFFICIAL", "Sea / Sub", "In Service", ["Russia"], "IISS"),
    ("rus-oniks", "P-800 Oniks (Bastion)", "RUS", "Russia", "cruise_ascm", "ASCM / LACM", 600, "OFFICIAL", "Land / Sea", "In Service", ["Russia", "Syria"], "CSIS"),
    ("rus-iskander-m", "9M723 Iskander-M", "RUS", "Russia", "ballistic", "SRBM", 500, "OFFICIAL", "Land", "In Service", ["Russia", "Belarus", "Armenia", "Algeria"], "CSIS Missile Threat"),
    ("rus-s400", "S-400 Triumf (40N6 SAM)", "RUS", "Russia", "air_defense", "Long-Range SAM", 400, "OFFICIAL", "Land", "In Service", ["Russia", "Belarus", "Turkey", "India", "China"], "Almaz-Antey / IISS"),
    ("rus-tornado-s", "9K515 Tornado-S 300mm MLRS", "RUS", "Russia", "artillery_mlrs", "Guided Heavy MLRS", 120, "OFFICIAL", "Land", "In Service", ["Russia"], "IISS / RUSI"),
    ("rus-lancet-3", "ZALA Lancet-3 Loitering Munition", "RUS", "Russia", "uav_loitering", "Tactical Loitering Munition", 70, "ESTIMATED", "Land", "In Service", ["Russia"], "RUSI / OSINT"),
    ("rus-kornet-em", "9M133M Kornet-EM ATGM", "RUS", "Russia", "artillery_mlrs", "Long-Range ATGM", 10, "OFFICIAL", "Land", "In Service", ["Russia", "Syria", "Iraq", "Algeria", "Eritrea"], "KBP / IISS"),
    ("ukr-long-neptune", "R-360 Long Neptune", "UKR", "Ukraine", "cruise_ascm", "LACM / ASCM", 1000, "OFFICIAL", "Land", "In Service", ["Ukraine"], "Ukrainian MoD"),
    ("ukr-liutyi", "AN-196 Liutyi", "UKR", "Ukraine", "uav_loitering", "OWA-UAV", 1000, "ESTIMATED", "Land", "In Service", ["Ukraine"], "Ukrainian OSINT / RUSI"),
    ("ukr-peklo", "Peklo / Palianytsia", "UKR", "Ukraine", "cruise_ascm", "Turbojet Drone-Missile", 700, "OFFICIAL", "Land", "In Service", ["Ukraine"], "Ukrainian MoD"),
    ("ukr-hrim-2", "Hrim-2 (Sapsan)", "UKR", "Ukraine", "ballistic", "SRBM", 500, "ESTIMATED", "Land", "Development", ["Ukraine"], "CSIS / Ukrainian MoD"),
    ("ukr-neptune", "R-360 Neptune (Anti-Ship)", "UKR", "Ukraine", "cruise_ascm", "ASCM", 300, "OFFICIAL", "Land", "In Service", ["Ukraine"], "Luch Design Bureau"),
    ("ukr-magura-v5", "Magura V5 Maritime USV", "UKR", "Ukraine", "maritime_usv", "Naval Strike Drone Boat", 800, "OFFICIAL", "Sea", "In Service", ["Ukraine"], "HUR / Ukrainian Navy"),
    ("ukr-fpv-tactical", "Tactical FPV Strike Drone", "UKR", "Ukraine / Global Frontlines", "uav_loitering", "Short-Range FPV Drone", 15, "ESTIMATED", "Land", "In Service", ["Ukraine", "Russia", "Multiple Theaters"], "RUSI / OSINT"),

    # =========================================================================
    # USA / NATO / EUROPE
    # =========================================================================
    ("usa-minuteman-3", "LGM-30G Minuteman III", "USA", "United States", "ballistic", "ICBM", 13000, "OFFICIAL", "Land", "In Service", ["United States"], "U.S. Air Force"),
    ("usa-trident-d5", "UGM-133 Trident II D5", "USA", "United States / UK", "ballistic", "SLBM", 12000, "ESTIMATED", "Sea / Sub", "In Service", ["United States", "United Kingdom"], "CSIS / FAS"),
    ("usa-dark-eagle", "Dark Eagle (LRHW)", "USA", "United States", "ballistic", "Hypersonic IRBM", 2775, "OFFICIAL", "Land", "In Service", ["United States"], "U.S. Army"),
    ("usa-tomahawk", "BGM-109 Tomahawk Block V", "USA", "United States", "cruise_ascm", "LACM / SLCM", 1600, "OFFICIAL", "Sea / Sub / Land", "In Service", ["United States", "UK"], "U.S. Navy / Raytheon"),
    ("usa-jassm-er", "AGM-158B JASSM-ER", "USA", "United States / NATO", "cruise_ascm", "ALCM (Cruise)", 925, "OFFICIAL", "Air", "In Service", ["United States", "Poland", "Finland"], "Lockheed Martin"),
    ("usa-prsm", "PrSM Increment 1", "USA", "United States", "ballistic", "SRBM", 500, "OFFICIAL", "Land", "In Service", ["United States"], "U.S. Army"),
    ("usa-atacms", "MGM-140 ATACMS (M57)", "USA", "United States / Allies", "ballistic", "SRBM", 300, "OFFICIAL", "Land", "In Service", ["United States", "Ukraine", "Poland", "Romania", "Turkey", "UAE", "Bahrain"], "Lockheed Martin"),
    ("usa-himars-gmlrs", "M142 HIMARS (GMLRS)", "USA", "United States / NATO", "artillery_mlrs", "Precision Guided MLRS", 84, "OFFICIAL", "Land", "In Service", ["United States", "Ukraine", "Poland", "Romania", "Jordan", "UAE", "Estonia", "Latvia", "Lithuania"], "Lockheed Martin"),
    ("usa-switchblade-600", "Switchblade 600 Loitering Munition", "USA", "United States / Allies", "uav_loitering", "Anti-Armor Loitering Munition", 40, "MANUFACTURER", "Land", "In Service", ["United States", "Ukraine", "Lithuania"], "AeroVironment"),
    ("usa-javelin", "FGM-148 Javelin ATGM", "USA", "United States / NATO", "artillery_mlrs", "Top-Attack ATGM", 4.7, "OFFICIAL", "Land", "In Service", ["United States", "Ukraine", "Poland", "Jordan", "UAE", "Qatar", "Estonia", "Lithuania"], "Lockheed Martin / Raytheon"),
    ("fra-m51", "M51.3 SLBM", "FRA", "France", "ballistic", "SLBM", 10000, "ESTIMATED", "Sea / Sub", "In Service", ["France"], "French MoD / FAS"),
    ("fra-mdcn", "MdCN (Naval Cruise Missile)", "FRA", "France", "cruise_ascm", "SLCM (Cruise)", 1000, "OFFICIAL", "Sea / Sub", "In Service", ["France"], "MBDA / Marine Nationale"),
    ("eur-taurus", "TAURUS KEPD 350", "ESP", "Germany / Spain", "cruise_ascm", "ALCM (Cruise)", 500, "MANUFACTURER", "Air", "In Service", ["Germany", "Spain"], "TAURUS Systems"),
    ("eur-nsm", "Naval Strike Missile (NSM)", "POL", "NATO / Norway / Poland", "cruise_ascm", "ASCM / LACM", 250, "MANUFACTURER", "Land / Sea", "In Service", ["Poland", "Romania", "Spain", "United States", "Norway"], "Kongsberg"),
    ("eur-aster-30", "SAMP/T Aster 30 (ASPIDES SAM)", "ITA", "France / Italy", "air_defense", "Long-Range SAM", 120, "MANUFACTURER", "Land / Sea", "In Service", ["France", "Italy", "Ukraine"], "Eurosam / MBDA"),
    ("eur-pzh2000", "PzH 2000 / Krab 155mm SPG", "POL", "NATO / Europe", "artillery_mlrs", "Self-Propelled Artillery", 40, "MANUFACTURER", "Land", "In Service", ["Poland", "Italy", "Croatia", "Hungary", "Lithuania", "Ukraine"], "KNDS / HSW"),

    # =========================================================================
    # INDIA, PAKISTAN, CHINA & DPRK
    # =========================================================================
    ("ind-agni-5", "Agni-V", "IND", "India", "ballistic", "ICBM", 5500, "OFFICIAL", "Land", "In Service", ["India"], "DRDO / CSIS"),
    ("ind-agni-4", "Agni-IV", "IND", "India", "ballistic", "IRBM", 4000, "OFFICIAL", "Land", "In Service", ["India"], "DRDO"),
    ("ind-nirbhay", "Nirbhay", "IND", "India", "cruise_ascm", "LACM (Cruise)", 1000, "OFFICIAL", "Land", "In Service", ["India"], "DRDO"),
    ("ind-brahmos-er", "BrahMos-ER", "IND", "India", "cruise_ascm", "Supersonic Cruise", 800, "OFFICIAL", "Land / Sea / Air", "In Service", ["India"], "BrahMos Aerospace"),
    ("ind-pinaka-er", "Pinaka-ER Guided MLRS", "IND", "India", "artillery_mlrs", "Guided MLRS", 75, "OFFICIAL", "Land", "In Service", ["India", "Armenia"], "DRDO"),
    ("pak-shaheen-3", "Shaheen-III", "PAK", "Pakistan", "ballistic", "MRBM", 2750, "OFFICIAL", "Land", "In Service", ["Pakistan"], "ISPR / CSIS"),
    ("pak-ababeel", "Ababeel (MIRV)", "PAK", "Pakistan", "ballistic", "MRBM", 2200, "OFFICIAL", "Land", "Development", ["Pakistan"], "ISPR / CSIS"),
    ("pak-babur-3", "Babur-3", "PAK", "Pakistan", "cruise_ascm", "SLCM (Submarine)", 450, "OFFICIAL", "Sea / Sub", "In Service", ["Pakistan"], "ISPR"),
    ("pak-fatah-2", "Fatah-II Guided Rocket", "PAK", "Pakistan", "artillery_mlrs", "Guided Heavy MLRS", 400, "OFFICIAL", "Land", "In Service", ["Pakistan"], "ISPR"),
    ("chn-df41", "DF-41 (CSS-20)", "CHN", "China", "ballistic", "ICBM", 12000, "ESTIMATED", "Land", "In Service", ["China"], "CSIS / DoD CMPR"),
    ("chn-df26", "DF-26 (Guam Express)", "CHN", "China", "ballistic", "IRBM / ASBM", 4000, "ESTIMATED", "Land", "In Service", ["China"], "DoD CMPR / CSIS"),
    ("chn-df17", "DF-17 (HGV)", "CHN", "China", "ballistic", "MRBM (Hypersonic)", 2500, "ESTIMATED", "Land", "In Service", ["China"], "DoD CMPR"),
    ("chn-df21d", "DF-21D", "CHN", "China", "ballistic", "ASBM (Anti-Ship)", 1500, "ESTIMATED", "Land", "In Service", ["China"], "DoD CMPR / CSIS"),
    ("chn-cj10", "CJ-10 / DF-10", "CHN", "China", "cruise_ascm", "LACM (Cruise)", 1500, "ESTIMATED", "Land / Air", "In Service", ["China"], "CSIS"),
    ("chn-wing-loong-2", "Wing Loong II (Combat Radius)", "CHN", "China / Horn Operators", "uav_loitering", "MALE UCAV", 1500, "MANUFACTURER", "Air", "In Service", ["China", "Ethiopia", "Egypt", "UAE", "Saudi Arabia", "Pakistan", "Nigeria"], "AVIC / SIPRI"),
    ("chn-hq9b", "HQ-9B Air Defense", "CHN", "China / Export", "air_defense", "Long-Range SAM", 250, "ESTIMATED", "Land / Sea", "In Service", ["China", "Pakistan", "Morocco", "Turkmenistan", "Uzbekistan"], "IISS / CSIS"),
    ("prk-hwasong-18", "Hwasong-18", "PRK", "North Korea", "ballistic", "ICBM", 15000, "ESTIMATED", "Land", "In Service", ["North Korea"], "CSIS Missile Threat"),
    ("prk-hwasong-12", "Hwasong-12", "PRK", "North Korea", "ballistic", "IRBM", 4500, "ESTIMATED", "Land", "In Service", ["North Korea"], "CSIS Missile Threat"),
]


def range_class(km):
    if km < 50:
        return "Tactical (<50 km)"
    if km < 300:
        return "Operational (50–300 km)"
    if km < 1000:
        return "Short-Range Strategic (300–1,000 km)"
    if km < 3000:
        return "Medium-Range (1,000–3,000 km)"
    if km < 5500:
        return "Intermediate-Range (3,000–5,500 km)"
    return "Intercontinental (>5,500 km)"


def main():
    items = []
    groups = {}
    for row in SYSTEMS:
        sid, name, iso, oname, wgrp, cat, km, basis, mode, st, ops, src = row
        groups[wgrp] = groups.get(wgrp, 0) + 1
        items.append({
            "id": sid,
            "name": name,
            "origin_iso": iso,
            "origin_name": oname,
            "weapon_group": wgrp,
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
        "schema_version": "1.1.0",
        "title": "Red Sea Intelligence — Full-Spectrum Weapons, Artillery, SAM, UAV & Missile Range Database",
        "as_of_utc": "2027-01-01T00:00:00Z",
        "system_count": len(items),
        "weapon_groups": groups,
        "systems": items,
    }
    OUT.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(items)} full-spectrum weapon systems -> {OUT}")
    print("Groups:", groups)


if __name__ == "__main__":
    main()
