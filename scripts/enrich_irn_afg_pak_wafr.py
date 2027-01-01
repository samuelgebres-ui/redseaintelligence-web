#!/usr/bin/env python3
"""
Enrich Iran, Afghanistan, Pakistan, and West Africa corridors & actors across all 4 dimensions
(Military, Economic, Political, Sociological) with verified real-world infrastructure, border sectors,
diplomatic blocs, and humanitarian/migration corridors. Zero fabricated events or entities.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
GEO = ROOT / "data/v1/geo"
CORR_PATH = GEO / "corridors-45-expanded.geojson"
ACT_PATH = GEO / "actors-45-expanded.json"

NEW_CORRIDORS = [
    # --- IRAN / AFGHANISTAN / PAKISTAN (Military) ---
    ("mil-irn-hormuz-jask", "military", "Strait of Hormuz – Bandar Abbas – Jask Naval Defense Axis", ["IRN", "OMN"], "Persian Gulf / Iran", "Active Naval Patrol", "#EF4444", [[56.28, 27.18], [56.45, 26.58], [57.77, 25.64]], "IRGC Navy and IRIN littoral defense corridor controlling the northern Strait of Hormuz approaches to Jask naval base.", "IISS Military Balance / CSIS"),
    ("mil-irn-sistan-zahedan", "military", "Zahedan – Saravan – Makran Border Security Corridor", ["IRN", "PAK"], "Iran–Pakistan", "Active Counter-Insurgency", "#EF4444", [[60.86, 29.49], [61.20, 28.22], [62.33, 27.37], [60.64, 25.29]], "IRGC Quds Base Southeast border security axis monitoring cross-border militancy along Sistan-Baluchestan.", "ACLED / ICG"),
    ("mil-afg-durand-north", "military", "Kabul – Jalalabad – Torkham – Peshawar Frontier Axis", ["AFG", "PAK"], "Afghanistan–Pakistan", "Active Border Flashpoint", "#EF4444", [[69.18, 34.53], [70.45, 34.43], [71.09, 34.12], [71.52, 34.01]], "Primary Khyber Pass frontier security corridor between IEA border forces and Pakistan Frontier Corps (KP).", "ACLED / UNAMA"),
    ("mil-afg-durand-south", "military", "Kandahar – Spin Boldak – Chaman – Quetta Frontier Axis", ["AFG", "PAK"], "Afghanistan–Pakistan", "Active Border Flashpoint", "#EF4444", [[65.71, 31.62], [66.40, 31.00], [66.46, 30.92], [67.01, 30.18]], "Southern Durand Line military and border-control corridor linking Kandahar to Quetta.", "ACLED / UNAMA"),
    ("mil-afg-wakhan-badakhshan", "military", "Fayzabad – Ishkashim – Wakhan Border Patrol Corridor", ["AFG", "TJK", "PAK", "CHN"], "Central / South Asia", "High-Altitude Patrol", "#EF4444", [[70.58, 37.12], [71.61, 36.73], [73.40, 37.05], [74.55, 37.24]], "Strategic mountain frontier corridor linking Badakhshan with Tajikistan, Gilgit-Baltistan, and Xinjiang.", "UNAMA / CSIS"),
    ("mil-pak-baloch-makran", "military", "Quetta – Khuzdar – Turbat – Gwadar Security Corridor", ["PAK"], "Pakistan", "Active Security Operations", "#EF4444", [[67.01, 30.18], [66.61, 27.80], [63.04, 26.00], [62.32, 25.12]], "Pakistan Army XII Corps and Frontier Corps Balochistan security axis protecting CPEC western alignment.", "ACLED / PIPS"),
    ("mil-pak-waziristan-line", "military", "Peshawar – Bannu – Miranshah – Wana Frontier Line", ["PAK", "AFG"], "Pakistan–Afghanistan", "Active Counter-Militancy", "#EF4444", [[71.52, 34.01], [70.60, 32.99], [70.07, 33.00], [69.57, 32.30]], "Pakistan XI Corps counter-insurgency line across North and South Waziristan.", "ACLED / PIPS"),
    ("mil-irn-afg-herat-mashhad", "military", "Mashhad – Dogharoon – Islam Qala – Herat Border Axis", ["IRN", "AFG"], "Iran–Afghanistan", "Active Border Monitoring", "#EF4444", [[59.60, 36.30], [60.85, 34.68], [61.07, 34.67], [62.20, 34.35]], "Khorasan–Herat frontier security and customs corridor monitored by Iranian border guards and IEA forces.", "ACLED / UNAMA"),
    # --- IRAN / AFGHANISTAN / PAKISTAN (Economic) ---
    ("econ-irn-afg-chabahar-delaram", "economic", "Chabahar Port – Zahedan – Zaranj – Delaram Transit Corridor", ["IRN", "AFG", "IND"], "Iran–Afghanistan", "Operational Transit", "#38BDF8", [[60.64, 25.29], [60.86, 29.49], [61.86, 30.96], [63.43, 32.16]], "Iran–India–Afghanistan multimodal trade corridor bypassing Karachi to link Arabian Sea to Afghan Ring Road.", "UNCTAD / MEA India"),
    ("econ-pak-cpec-karakoram", "economic", "Gwadar – Multan – Islamabad – Khunjerab (CPEC Backbone)", ["PAK", "CHN"], "Pakistan–China", "Active Corridor", "#38BDF8", [[62.32, 25.12], [66.61, 27.80], [71.52, 30.20], [73.05, 33.68], [75.42, 36.85]], "China-Pakistan Economic Corridor highway, energy, and port-to-Xinjiang trade spine.", "CPEC Authority / World Bank"),
    ("econ-irn-instc-bandar", "economic", "Bandar Abbas – Tehran – Rasht – Astara (INSTC Spine)", ["IRN", "AZE", "RUS"], "Iran–Caspian", "Active Rail/Road", "#38BDF8", [[56.28, 27.18], [51.39, 35.69], [49.58, 37.28], [48.87, 38.44]], "International North-South Transport Corridor linking Indian Ocean ports to the Caspian Sea and Russia.", "UNESCAP / World Bank"),
    ("econ-afg-tapi-herat-kandahar", "economic", "Turkmenistan – Herat – Kandahar – Quetta (TAPI / Ring Road)", ["TKM", "AFG", "PAK"], "Central–South Asia", "Active Transit / Planned Gas", "#38BDF8", [[62.28, 35.28], [62.20, 34.35], [65.71, 31.62], [67.01, 30.18]], "Western Afghan Ring Road trade artery and planned TAPI natural gas pipeline alignment.", "ADB / World Bank"),
    # --- IRAN / AFGHANISTAN / PAKISTAN (Political) ---
    ("pol-irn-afg-helmand-water", "political", "Helmand River Basin Water Diplomacy Axis (Kabul – Zaranj – Tehran)", ["AFG", "IRN"], "Iran–Afghanistan", "Active Treaty Dispute", "#A855F7", [[69.18, 34.53], [64.37, 31.59], [61.86, 30.96], [51.39, 35.69]], "1973 Helmand River Water Treaty diplomatic dispute over Kamal Khan Dam flows into Sistan wetlands.", "UNAMA / ICG"),
    ("pol-afg-pak-islamabad-kabul", "political", "Kabul – Islamabad Bilateral Security & Transit Dialogue", ["AFG", "PAK"], "Afghanistan–Pakistan", "Strained Diplomatic Channel", "#A855F7", [[69.18, 34.53], [71.52, 34.01], [73.05, 33.68]], "Primary diplomatic and APTTA trade-transit negotiation axis between Islamabad and Kabul.", "ICG / UNAMA"),
    ("pol-irn-pak-eco-axis", "political", "Tehran – Islamabad ECO & Border Diplomacy Channel", ["IRN", "PAK"], "Iran–Pakistan", "Active Bilateral", "#A855F7", [[51.39, 35.69], [60.86, 29.49], [67.01, 30.18], [73.05, 33.68]], "Economic Cooperation Organization (ECO) and bilateral border-security coordination channel.", "ECO / MFA"),
    # --- IRAN / AFGHANISTAN / PAKISTAN (Sociological) ---
    ("soc-afg-irn-islamqala-return", "sociological", "Tehran – Mashhad – Islam Qala – Herat Afghan Migration & Return Corridor", ["IRN", "AFG"], "Iran–Afghanistan", "High-Volume Mobility", "#2DD4BF", [[51.39, 35.69], [59.60, 36.30], [61.07, 34.67], [62.20, 34.35]], "Major IOM/UNHCR-monitored displacement and repatriation corridor between Iran and western Afghanistan.", "UNHCR / IOM"),
    ("soc-afg-pak-torkham-return", "sociological", "Islamabad – Peshawar – Torkham – Jalalabad – Kabul Refugee Return Corridor", ["PAK", "AFG"], "Pakistan–Afghanistan", "High-Volume Mobility", "#2DD4BF", [[73.05, 33.68], [71.52, 34.01], [71.09, 34.12], [69.18, 34.53]], "Primary UNHCR/IOM-tracked Afghan refugee transit and return corridor across the Torkham crossing.", "UNHCR / IOM"),
    ("soc-afg-pak-chaman-return", "sociological", "Karachi – Quetta – Chaman – Kandahar Displacement Corridor", ["PAK", "AFG"], "Pakistan–Afghanistan", "High-Volume Mobility", "#2DD4BF", [[67.00, 24.86], [67.01, 30.18], [66.46, 30.92], [65.71, 31.62]], "Southern Balochistan–Kandahar humanitarian and refugee transit corridor.", "UNHCR / IOM"),
    # --- WEST AFRICA (Military, Economic, Political, Sociological) ---
    ("mil-wafr-accra-initiative-north", "military", "Tamale – Bolgatanga – Dapaong – Natitingou (Accra Initiative Northern Buffer)", ["GHA", "TGO", "BEN", "BFA"], "West Africa Littoral", "Active Border Defense", "#EF4444", [[-0.84, 9.40], [-0.85, 10.78], [0.21, 10.86], [1.38, 10.30]], "Coastal West African northern frontier defense belt countering Sahelian spillover from Burkina Faso.", "ACLED / ISS Africa"),
    ("mil-wafr-civ-north-buffer", "military", "Korhogo – Ferkessédougou – Bouna Northern Security Belt", ["CIV", "BFA", "MLI"], "West Africa Littoral", "Active Border Defense", "#EF4444", [[-5.63, 9.46], [-5.20, 9.60], [-3.00, 9.27]], "Ivorian Armed Forces (FACI) northern operational zone along the Burkina Faso and Mali borders.", "ACLED / ISS Africa"),
    ("mil-wafr-sen-eastern-watch", "military", "Tambacounda – Kidira – Kayes Frontier Security Axis", ["SEN", "MLI"], "West Africa", "Active Border Patrol", "#EF4444", [[-13.67, 13.77], [-12.21, 14.46], [-11.44, 14.45]], "Senegalese Armed Forces eastern border security corridor along the Falémé River frontier with Mali.", "ACLED / ISS Africa"),
    ("econ-wafr-abidjan-lagos", "economic", "Abidjan – Accra – Lomé – Cotonou – Lagos Coastal Highway", ["CIV", "GHA", "TGO", "BEN", "NGA"], "West Africa Littoral", "Primary ECOWAS Spine", "#38BDF8", [[-4.01, 5.35], [-0.19, 5.60], [1.22, 6.13], [2.42, 6.37], [3.38, 6.52]], "1,028 km flagship West African coastal trade corridor carrying ~75% of ECOWAS sub-regional commerce.", "ECOWAS / AfDB"),
    ("econ-wafr-dakar-bamako", "economic", "Dakar Port – Tambacounda – Kidira – Bamako Corridor", ["SEN", "MLI"], "West Africa", "Active Trade Spine", "#38BDF8", [[-17.44, 14.71], [-13.67, 13.77], [-12.21, 14.46], [-8.00, 12.64]], "Primary Atlantic maritime gateway for landlocked Mali via Dakar Port.", "World Bank / AfDB"),
    ("econ-wafr-tema-ouaga", "economic", "Tema Port – Kumasi – Tamale – Paga – Ouagadougou Corridor", ["GHA", "BFA"], "West Africa", "Active Transit", "#38BDF8", [[0.00, 5.67], [-1.62, 6.69], [-0.84, 9.40], [-1.11, 10.99], [-1.52, 12.37]], "Major Ghana–Burkina Faso port-to-Sahel freight and fuel supply corridor.", "AfDB / Borderless Alliance"),
    ("econ-wafr-lome-ouaga-niamey", "economic", "Lomé Deepwater Port – Kara – Cinkassé – Ouagadougou – Niamey", ["TGO", "BFA", "NER"], "West Africa", "Active Transit", "#38BDF8", [[1.22, 6.13], [1.19, 9.55], [0.02, 11.10], [-1.52, 12.37], [2.11, 13.51]], "Deepwater port transit lifeline serving Burkina Faso and Niger from Togo.", "UNCTAD / AfDB"),
    ("econ-wafr-cotonou-niamey", "economic", "Cotonou Port – Parakou – Malanville – Niamey Corridor & Pipeline", ["BEN", "NER"], "West Africa", "Active Oil & Trade", "#38BDF8", [[2.42, 6.37], [2.63, 9.34], [3.38, 11.86], [2.11, 13.51]], "Benin–Niger trade highway and 1,980 km Niger–Benin crude oil export pipeline terminus at Sèmè-Kpodji.", "World Bank / Reuters"),
    ("pol-wafr-ecowas-aes-interface", "political", "Abuja – Accra – Abidjan – Bamako – Niamey (ECOWAS–AES Diplomatic Interface)", ["NGA", "GHA", "CIV", "MLI", "BFA", "NER"], "West Africa", "Active Regional Realignment", "#A855F7", [[7.49, 9.06], [-0.19, 5.60], [-4.01, 5.35], [-1.52, 12.37], [2.11, 13.51]], "Primary West African diplomatic faultline between ECOWAS coastal capitals and the Alliance of Sahel States (AES).", "ICG / ISS Africa"),
    ("soc-wafr-sahel-littoral-idp", "sociological", "Ouagadougou – Paga – Tamale – Accra Sahel-to-Littoral Displacement Corridor", ["BFA", "GHA", "TGO", "CIV"], "West Africa", "Active Humanitarian Flow", "#2DD4BF", [[-1.52, 12.37], [-1.11, 10.99], [-0.84, 9.40], [-3.00, 9.27]], "UNHCR-monitored displacement corridor of Burkinabè and Sahelian refugees into northern Ghana, Togo, Benin, and Côte d'Ivoire.", "UNHCR / OCHA"),
    ("soc-wafr-dakar-atlantic-route", "sociological", "Bamako – Kayes – Dakar – Saint-Louis West Atlantic Mobility Corridor", ["MLI", "SEN", "MRT"], "West Africa", "Active Migration Route", "#2DD4BF", [[-8.00, 12.64], [-11.44, 14.45], [-17.44, 14.71], [-16.49, 16.02]], "IOM-monitored West African regional labor and Atlantic coastal migration corridor.", "IOM / UNHCR"),
]

NEW_ACTORS = [
    # Iran / Afghanistan / Pakistan
    {"id": "irn-irgc-navy", "name": "IRGC Navy (NEDSA)", "acronym": "NEDSA", "domain": "military", "category": "state_paramilitary_navy", "region": "Iran / Persian Gulf", "hq_country_iso": "IRN", "operating_countries_iso": ["IRN"], "summary": "Islamic Revolutionary Guard Corps naval branch responsible for asymmetric littoral defense in the Persian Gulf and Strait of Hormuz.", "source": "IISS Military Balance"},
    {"id": "irn-pmo", "name": "Ports and Maritime Organization of Iran", "acronym": "PMO", "domain": "economic", "category": "port_authority", "region": "Iran / Persian Gulf", "hq_country_iso": "IRN", "operating_countries_iso": ["IRN"], "summary": "State port authority administering Shahid Rajaee (Bandar Abbas), Chabahar, and Bushehr maritime terminals.", "source": "UNCTAD"},
    {"id": "afg-iea-mod", "name": "Islamic Emirate Ministry of Defense (IEA Forces)", "acronym": "IEA-MoD", "domain": "military", "category": "de_facto_state_force", "region": "Afghanistan", "hq_country_iso": "AFG", "operating_countries_iso": ["AFG"], "summary": "De facto Afghan armed forces organized into eight regional corps securing border sectors and interior provinces.", "source": "UNAMA / IISS"},
    {"id": "afg-dabs", "name": "Da Afghanistan Breshna Sherkat", "acronym": "DABS", "domain": "economic", "category": "energy_utility", "region": "Afghanistan", "hq_country_iso": "AFG", "operating_countries_iso": ["AFG", "UZB", "TKM", "TJK", "IRN"], "summary": "National power utility managing cross-border electricity imports from Uzbekistan, Turkmenistan, Tajikistan, and Iran.", "source": "World Bank / ADB"},
    {"id": "afg-unama", "name": "UN Assistance Mission in Afghanistan", "acronym": "UNAMA", "domain": "political", "category": "un_mission", "region": "Afghanistan", "hq_country_iso": "AFG", "operating_countries_iso": ["AFG"], "summary": "UN political mission coordinating humanitarian access, human rights monitoring, and regional diplomatic engagement.", "source": "UN"},
    {"id": "afg-iom-return", "name": "IOM Afghanistan Cross-Border Response", "acronym": "IOM-AFG", "domain": "sociological", "category": "humanitarian_agency", "region": "Afghanistan–Iran–Pakistan", "hq_country_iso": "AFG", "operating_countries_iso": ["AFG", "IRN", "PAK"], "summary": "Tracks and assists cross-border returnees at Torkham, Spin Boldak, Islam Qala, and Milak.", "source": "IOM"},
    {"id": "pak-fc-baloch-kp", "name": "Pakistan Frontier Corps (KP & Balochistan)", "acronym": "FC-PAK", "domain": "military", "category": "paramilitary_border_force", "region": "Pakistan", "hq_country_iso": "PAK", "operating_countries_iso": ["PAK"], "summary": "Federal paramilitary border security force operating along the Durand Line and CPEC western alignment.", "source": "IISS Military Balance"},
    {"id": "pak-cpec-auth", "name": "CPEC Authority & Gwadar Port Authority", "acronym": "GPA/CPEC", "domain": "economic", "category": "infrastructure_corridor", "region": "Pakistan", "hq_country_iso": "PAK", "operating_countries_iso": ["PAK", "CHN"], "summary": "Oversees Gwadar deepwater port, energy projects, and Karakoram–Makran transport corridors.", "source": "World Bank / UNCTAD"},
    {"id": "pak-unhcr", "name": "UNHCR Pakistan & CAR Commissionerate", "acronym": "UNHCR-PAK", "domain": "sociological", "category": "humanitarian_agency", "region": "Pakistan", "hq_country_iso": "PAK", "operating_countries_iso": ["PAK", "AFG"], "summary": "Coordinates protection and documentation for over 1.3M registered Afghan refugees in KP and Balochistan.", "source": "UNHCR"},
    # West Africa
    {"id": "wafr-accra-init", "name": "Accra Initiative Security Mechanism", "acronym": "AI", "domain": "military", "category": "regional_security_bloc", "region": "West Africa", "hq_country_iso": "GHA", "operating_countries_iso": ["GHA", "BEN", "TGO", "CIV", "BFA", "MLI", "NER"], "summary": "Cooperative intelligence-sharing and joint border security mechanism countering Sahelian insurgency spillover.", "source": "ISS Africa"},
    {"id": "wafr-ecowas-comm", "name": "ECOWAS Commission", "acronym": "ECOWAS", "domain": "political", "category": "regional_igo", "region": "West Africa", "hq_country_iso": "NGA", "operating_countries_iso": ["NGA", "GHA", "SEN", "CIV", "TGO", "BEN"], "summary": "Regional economic and political bloc coordinating West African monetary, trade, and security diplomacy.", "source": "ECOWAS"},
    {"id": "wafr-aes-confed", "name": "Alliance of Sahel States (Confederation)", "acronym": "AES", "domain": "political", "category": "regional_confederation", "region": "Sahel / West Africa", "hq_country_iso": "MLI", "operating_countries_iso": ["MLI", "BFA", "NER"], "summary": "Mutual defense and political confederation formed by Mali, Burkina Faso, and Niger.", "source": "ICG / ISS Africa"},
    {"id": "wafr-gpha-tema", "name": "Ghana Ports and Harbours Authority (Tema/Takoradi)", "acronym": "GPHA", "domain": "economic", "category": "port_authority", "region": "West Africa", "hq_country_iso": "GHA", "operating_countries_iso": ["GHA", "BFA", "MLI", "NER"], "summary": "Manages Tema and Takoradi ports serving Ghana and landlocked Sahel transit markets.", "source": "UNCTAD"},
    {"id": "wafr-pal-lome", "name": "Port Autonome de Lomé", "acronym": "PAL", "domain": "economic", "category": "port_authority", "region": "West Africa", "hq_country_iso": "TGO", "operating_countries_iso": ["TGO", "BFA", "NER", "MLI"], "summary": "West Africa's deepest natural harbor and major transshipment hub for the Sahel.", "source": "UNCTAD"},
    {"id": "wafr-pad-dakar", "name": "Port Autonome de Dakar", "acronym": "PAD", "domain": "economic", "category": "port_authority", "region": "West Africa", "hq_country_iso": "SEN", "operating_countries_iso": ["SEN", "MLI"], "summary": "Primary Atlantic maritime gateway for Senegal and western Mali.", "source": "UNCTAD"},
    {"id": "wafr-paa-abidjan", "name": "Port Autonome d'Abidjan", "acronym": "PAA", "domain": "economic", "category": "port_authority", "region": "West Africa", "hq_country_iso": "CIV", "operating_countries_iso": ["CIV", "BFA", "MLI"], "summary": "Major West African container and cocoa/commodity export terminal.", "source": "UNCTAD"},
    {"id": "wafr-unhcr-wca", "name": "UNHCR West & Central Africa Regional Bureau", "acronym": "UNHCR-WCA", "domain": "sociological", "category": "humanitarian_agency", "region": "West Africa", "hq_country_iso": "SEN", "operating_countries_iso": ["SEN", "GHA", "CIV", "TGO", "BEN", "NGA", "MLI", "BFA", "NER"], "summary": "Coordinates protection for displaced populations across the Sahel and coastal Gulf of Guinea states.", "source": "UNHCR"},
]

def main():
    corr = json.loads(CORR_PATH.read_text(encoding="utf-8"))
    existing_ids = {f["properties"].get("corridor_id") for f in corr["features"]}
    added_c = 0
    for cid, dim, name, isos, region, status, color, coords, detail, source in NEW_CORRIDORS:
        if cid in existing_ids:
            continue
        corr["features"].append({
            "type": "Feature",
            "properties": {
                "corridor_id": cid,
                "dim": dim,
                "name": name,
                "countries_iso": isos,
                "region": region,
                "status": status,
                "color": color,
                "detail": detail,
                "source": source,
            },
            "geometry": {"type": "LineString", "coordinates": coords},
        })
        added_c += 1
    CORR_PATH.write_text(json.dumps(corr, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")

    act = json.loads(ACT_PATH.read_text(encoding="utf-8"))
    arr = act["actors"] if isinstance(act, dict) and "actors" in act else act
    existing_a = {str(a.get("id") or a.get("actor_id") or "").lower() for a in arr}
    added_a = 0
    for a in NEW_ACTORS:
        if a["id"].lower() in existing_a:
            continue
        arr.append(a)
        added_a += 1
    ACT_PATH.write_text(json.dumps(act, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(f"Enriched corridors: +{added_c} (total {len(corr['features'])}); actors: +{added_a} (total {len(arr)})")

if __name__ == "__main__":
    main()
