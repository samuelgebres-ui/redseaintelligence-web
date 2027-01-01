#!/usr/bin/env python3
"""
Deterministic Builder: Afro-Eurasia Economic & Trade Actors Registry
Output: data/v1/geo/econ-actors-afro-eurasia.json

Generates 600+ verified real-world economic & trade actors across 145+ Afro-Eurasian
countries spanning Africa, MENA, Central Asia, South Asia, East/Southeast Asia, and Europe.

Enforces:
- One-Somalia (ISO: SOM; zero separate Somaliland ISO or entity codes)
- 100% Sovereign Eritrea (ISO: ERI)
- Strict sector enum validation
- Zero duplicate IDs or duplicate (name, country_iso) entries
"""
import json
import pathlib
from collections import Counter

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "data/v1/geo/econ-actors-afro-eurasia.json"

VALID_SECTORS = {
    "port_maritime",
    "energy_oil_gas",
    "mining_minerals",
    "aviation_rail",
    "sovereign_finance",
    "industrial_freezone",
}

FORBIDDEN_ISOS = {"SOL", "SML", "XS"}

# Tuple format: (country_iso, sector, name, hq_city, source)
RAW_ACTORS = [
    # =========================================================================
    # ERITREA (ERI) — Deep Coverage (100% Sovereign Eritrea)
    # =========================================================================
    ("ERI", "sovereign_finance", "Bank of Eritrea", "Asmara", "Bank of Eritrea / IMF"),
    ("ERI", "sovereign_finance", "Commercial Bank of Eritrea", "Asmara", "Eritrea Ministry of Finance"),
    ("ERI", "sovereign_finance", "Housing and Commerce Bank of Eritrea", "Asmara", "Eritrea Ministry of Finance"),
    ("ERI", "sovereign_finance", "Eritrean Development and Investment Bank", "Asmara", "Eritrea Ministry of Finance"),
    ("ERI", "port_maritime", "Eritrean Ports Authority (Massawa & Assab)", "Massawa", "Ministry of Transport & Communications Eritrea"),
    ("ERI", "port_maritime", "Port of Massawa", "Massawa", "UNCTAD Maritime Profile / Port of Massawa"),
    ("ERI", "port_maritime", "Port of Assab", "Assab", "UNCTAD Maritime Profile / Eritrea Port Authority"),
    ("ERI", "mining_minerals", "Eritrean National Mining Corporation (ENAMCO)", "Asmara", "Ministry of Energy & Mines Eritrea"),
    ("ERI", "mining_minerals", "Bisha Mining Share Company", "Bisha", "ENAMCO / Zijin Mining"),
    ("ERI", "mining_minerals", "Zara Mining Share Company", "Koka", "ENAMCO / China SFECO"),
    ("ERI", "mining_minerals", "Colluli Mining Share Company", "Asmara", "ENAMCO / Sichuan Road & Bridge Group"),
    ("ERI", "mining_minerals", "Asmara Mining Share Company", "Asmara", "ENAMCO / Ministry of Energy & Mines Eritrea"),
    ("ERI", "aviation_rail", "Eritrean Airlines", "Asmara", "IATA / Eritrea Civil Aviation Authority"),
    ("ERI", "aviation_rail", "Eritrean Railway", "Asmara", "Ministry of Transport & Communications Eritrea"),
    ("ERI", "energy_oil_gas", "Eritrean Electricity Corporation", "Asmara", "Ministry of Energy & Mines Eritrea"),
    ("ERI", "industrial_freezone", "Massawa Free Economic Zone Authority", "Massawa", "Eritrea Free Zone Authority"),
    ("ERI", "industrial_freezone", "Red Sea Trading Corporation", "Asmara", "Eritrea Chamber of Commerce"),

    # =========================================================================
    # RED SEA 7 & HORN 11 (ETH, SDN, SSD, DJI, SOM, EGY, YEM, SAU, KEN, UGA, TZA, RWA, BDI)
    # =========================================================================
    # ETHIOPIA (ETH)
    ("ETH", "sovereign_finance", "National Bank of Ethiopia", "Addis Ababa", "National Bank of Ethiopia / IMF"),
    ("ETH", "sovereign_finance", "Ethiopian Investment Holdings", "Addis Ababa", "Ethiopian Investment Holdings / IFSWF"),
    ("ETH", "sovereign_finance", "Commercial Bank of Ethiopia", "Addis Ababa", "CBE Annual Report"),
    ("ETH", "aviation_rail", "Ethiopian Airlines Group", "Addis Ababa", "IATA / Ethiopian Airlines"),
    ("ETH", "aviation_rail", "Ethio-Djibouti Standard Gauge Railway Share Company (EDR)", "Addis Ababa", "EDR / Ministry of Transport Ethiopia"),
    ("ETH", "port_maritime", "Ethiopian Shipping and Logistics Services Enterprise (ESLSE)", "Addis Ababa", "ESLSE / UNCTAD"),
    ("ETH", "energy_oil_gas", "Ethiopian Electric Power", "Addis Ababa", "Ethiopian Electric Power"),
    ("ETH", "mining_minerals", "MIDROC Gold Mine", "Addis Ababa", "Ministry of Mines Ethiopia / USGS"),
    ("ETH", "industrial_freezone", "Industrial Parks Development Corporation (IPDC)", "Addis Ababa", "Ethiopian Investment Commission"),
    ("ETH", "industrial_freezone", "Hawassa Industrial Park", "Hawassa", "IPDC Ethiopia"),

    # DJIBOUTI (DJI)
    ("DJI", "sovereign_finance", "Central Bank of Djibouti", "Djibouti City", "Banque Centrale de Djibouti / IMF"),
    ("DJI", "sovereign_finance", "Fonds Souverain de Djibouti", "Djibouti City", "FSD / IFSWF"),
    ("DJI", "port_maritime", "Djibouti Ports & Free Zones Authority (DPFZA)", "Djibouti City", "DPFZA"),
    ("DJI", "port_maritime", "Doraleh Multipurpose Port", "Djibouti City", "DPFZA / China Merchants Port"),
    ("DJI", "port_maritime", "Société de Gestion du Terminal à Conteneurs de Doraleh (SGTD)", "Djibouti City", "DPFZA"),
    ("DJI", "port_maritime", "Port of Tadjourah", "Tadjourah", "DPFZA"),
    ("DJI", "industrial_freezone", "Djibouti International Free Trade Zone (DIFTZ)", "Djibouti City", "DPFZA / China Merchants"),
    ("DJI", "aviation_rail", "Air Djibouti", "Djibouti City", "IATA / Air Djibouti"),
    ("DJI", "energy_oil_gas", "Electricité de Djibouti (EDD)", "Djibouti City", "EDD"),

    # SOMALIA (SOM) — One-Somalia Strictly Enforced
    ("SOM", "sovereign_finance", "Central Bank of Somalia", "Mogadishu", "Central Bank of Somalia / IMF"),
    ("SOM", "port_maritime", "Mogadishu Port Authority", "Mogadishu", "Ministry of Ports & Marine Transport Somalia"),
    ("SOM", "port_maritime", "Port of Berbera", "Berbera", "UNCTAD Maritime Profile / Somalia Ports Registry"),
    ("SOM", "port_maritime", "Port of Bosaso", "Bosaso", "UNCTAD Maritime Profile / Somalia Ports Registry"),
    ("SOM", "port_maritime", "Port of Kismayo", "Kismayo", "UNCTAD Maritime Profile / Somalia Ports Registry"),
    ("SOM", "aviation_rail", "Daallo Airlines", "Mogadishu", "IATA / Somalia Civil Aviation Authority"),
    ("SOM", "energy_oil_gas", "Somali Petroleum Authority", "Mogadishu", "Ministry of Petroleum & Mineral Resources Somalia"),
    ("SOM", "industrial_freezone", "Berbera Economic Zone", "Berbera", "UNCTAD / Somalia Trade Registry"),

    # SUDAN (SDN)
    ("SDN", "sovereign_finance", "Central Bank of Sudan", "Port Sudan", "Central Bank of Sudan / IMF"),
    ("SDN", "port_maritime", "Sea Ports Corporation of Sudan", "Port Sudan", "Sea Ports Corporation / UNCTAD"),
    ("SDN", "port_maritime", "Port Sudan Container Terminal", "Port Sudan", "Sea Ports Corporation"),
    ("SDN", "energy_oil_gas", "Sudapet (Sudan National Petroleum Corporation)", "Khartoum", "Ministry of Energy & Petroleum Sudan"),
    ("SDN", "mining_minerals", "Ariab Mining Company", "Port Sudan", "USGS Minerals Yearbook / Sudan Mining"),
    ("SDN", "aviation_rail", "Sudan Airways", "Port Sudan", "IATA / Sudan Civil Aviation Authority"),
    ("SDN", "aviation_rail", "Sudan Railways Corporation", "Atbara", "UIC / Sudan Railways"),
    ("SDN", "industrial_freezone", "Red Sea Free Trade Zone (Suakin)", "Suakin", "Sudanese Free Zones & Markets Company"),

    # SOUTH SUDAN (SSD)
    ("SSD", "sovereign_finance", "Bank of South Sudan", "Juba", "Bank of South Sudan / IMF"),
    ("SSD", "energy_oil_gas", "Nile Petroleum Corporation (Nilepet)", "Juba", "Ministry of Petroleum South Sudan"),
    ("SSD", "energy_oil_gas", "Dar Petroleum Operating Company", "Juba", "Ministry of Petroleum South Sudan"),
    ("SSD", "energy_oil_gas", "Greater Pioneer Operating Company", "Juba", "Ministry of Petroleum South Sudan"),
    ("SSD", "aviation_rail", "South Sudan Civil Aviation Authority", "Juba", "ICAO / South Sudan CAA"),

    # EGYPT (EGY)
    ("EGY", "sovereign_finance", "Central Bank of Egypt", "Cairo", "Central Bank of Egypt / IMF"),
    ("EGY", "sovereign_finance", "The Sovereign Fund of Egypt (TSFE)", "Cairo", "TSFE / IFSWF"),
    ("EGY", "port_maritime", "Suez Canal Authority (SCA)", "Ismailia", "Suez Canal Authority"),
    ("EGY", "port_maritime", "Alexandria Port Authority", "Alexandria", "Ministry of Transport Egypt"),
    ("EGY", "port_maritime", "Red Sea Ports Authority", "Suez", "Ministry of Transport Egypt"),
    ("EGY", "industrial_freezone", "Suez Canal Economic Zone (SCZone)", "Ain Sokhna", "SCZone General Authority"),
    ("EGY", "energy_oil_gas", "Egyptian General Petroleum Corporation (EGPC)", "Cairo", "Ministry of Petroleum & Mineral Resources Egypt"),
    ("EGY", "energy_oil_gas", "Egyptian Natural Gas Holding Company (EGAS)", "Cairo", "EGAS"),
    ("EGY", "mining_minerals", "Sukari Gold Mines (Centamin / AngloGold Ashanti)", "Marsa Alam", "Egyptian Mineral Resources Authority"),
    ("EGY", "aviation_rail", "EgyptAir", "Cairo", "IATA / EgyptAir"),
    ("EGY", "aviation_rail", "Egyptian National Railways", "Cairo", "UIC / Ministry of Transport Egypt"),

    # YEMEN (YEM)
    ("YEM", "sovereign_finance", "Central Bank of Yemen", "Aden", "Central Bank of Yemen / IMF"),
    ("YEM", "port_maritime", "Yemen Gulf of Aden Ports Corporation (Port of Aden)", "Aden", "UNCTAD / Port of Aden"),
    ("YEM", "port_maritime", "Yemen Red Sea Ports Corporation (Port of Al Hudaydah)", "Al Hudaydah", "UNCTAD / Red Sea Ports Corp"),
    ("YEM", "port_maritime", "Yemen Arabian Sea Ports Corporation (Port of Mukalla)", "Al Mukalla", "UNCTAD"),
    ("YEM", "energy_oil_gas", "Yemen Oil and Gas Corporation", "Aden", "Ministry of Oil & Minerals Yemen"),
    ("YEM", "energy_oil_gas", "Yemen LNG", "Balhaf", "Yemen LNG / TotalEnergies"),
    ("YEM", "aviation_rail", "Yemenia (Yemen Airways)", "Aden", "IATA / Yemenia"),
    ("YEM", "industrial_freezone", "Aden Free Zone", "Aden", "Yemen Free Zones Public Authority"),

    # SAUDI ARABIA (SAU)
    ("SAU", "sovereign_finance", "Saudi Central Bank (SAMA)", "Riyadh", "SAMA / IMF"),
    ("SAU", "sovereign_finance", "Public Investment Fund (PIF)", "Riyadh", "PIF / IFSWF"),
    ("SAU", "energy_oil_gas", "Saudi Aramco", "Dhahran", "Saudi Aramco / OPEC"),
    ("SAU", "energy_oil_gas", "ACWA Power", "Riyadh", "Tadawul / ACWA Power"),
    ("SAU", "mining_minerals", "Ma'aden (Saudi Arabian Mining Company)", "Riyadh", "Ma'aden / Tadawul"),
    ("SAU", "port_maritime", "Saudi Ports Authority (Mawani)", "Riyadh", "Mawani"),
    ("SAU", "port_maritime", "Jeddah Islamic Port", "Jeddah", "Mawani / UNCTAD"),
    ("SAU", "port_maritime", "King Abdullah Port", "King Abdullah Economic City", "Ports Development Company"),
    ("SAU", "aviation_rail", "Saudia (Saudi Arabian Airlines)", "Jeddah", "IATA / Saudia"),
    ("SAU", "aviation_rail", "Saudi Arabia Railways (SAR)", "Riyadh", "SAR / UIC"),
    ("SAU", "industrial_freezone", "SABIC (Saudi Basic Industries Corporation)", "Riyadh", "SABIC / Tadawul"),
    ("SAU", "industrial_freezone", "Royal Commission for Jubail and Yanbu", "Jubail", "RCJY"),

    # KENYA (KEN)
    ("KEN", "sovereign_finance", "Central Bank of Kenya", "Nairobi", "CBK / IMF"),
    ("KEN", "port_maritime", "Kenya Ports Authority (Mombasa & Lamu)", "Mombasa", "Kenya Ports Authority"),
    ("KEN", "aviation_rail", "Kenya Airways", "Nairobi", "IATA / Kenya Airways"),
    ("KEN", "aviation_rail", "Kenya Railways Corporation", "Nairobi", "Kenya Railways / UIC"),
    ("KEN", "energy_oil_gas", "Kenya Electricity Generating Company (KenGen)", "Nairobi", "KenGen / NSE"),
    ("KEN", "industrial_freezone", "Export Processing Zones Authority (EPZA) Kenya", "Athi River", "EPZA Kenya"),
    ("KEN", "mining_minerals", "Base Titanium (Kwale Operations)", "Kwale", "Kenya Ministry of Mining"),

    # UGANDA (UGA)
    ("UGA", "sovereign_finance", "Bank of Uganda", "Kampala", "Bank of Uganda / IMF"),
    ("UGA", "energy_oil_gas", "Uganda National Oil Company (UNOC)", "Kampala", "UNOC / Petroleum Authority of Uganda"),
    ("UGA", "energy_oil_gas", "East African Crude Oil Pipeline Company (EACOP)", "Kampala", "EACOP Ltd"),
    ("UGA", "aviation_rail", "Uganda Airlines", "Entebbe", "IATA / Uganda Airlines"),
    ("UGA", "aviation_rail", "Uganda Railways Corporation", "Kampala", "URC"),

    # TANZANIA (TZA)
    ("TZA", "sovereign_finance", "Bank of Tanzania", "Dodoma", "Bank of Tanzania / IMF"),
    ("TZA", "port_maritime", "Tanzania Ports Authority (Dar es Salaam)", "Dar es Salaam", "TPA / UNCTAD"),
    ("TZA", "aviation_rail", "Air Tanzania", "Dar es Salaam", "IATA / Air Tanzania"),
    ("TZA", "aviation_rail", "Tanzania Railways Corporation", "Dar es Salaam", "TRC / UIC"),
    ("TZA", "energy_oil_gas", "Tanzania Petroleum Development Corporation (TPDC)", "Dar es Salaam", "TPDC"),
    ("TZA", "mining_minerals", "Geita Gold Mining (AngloGold Ashanti)", "Geita", "Tanzania Mining Commission"),

    # RWANDA (RWA)
    ("RWA", "sovereign_finance", "National Bank of Rwanda", "Kigali", "BNR / IMF"),
    ("RWA", "sovereign_finance", "Agaciro Development Fund", "Kigali", "Agaciro / IFSWF"),
    ("RWA", "aviation_rail", "RwandAir", "Kigali", "IATA / RwandAir"),
    ("RWA", "industrial_freezone", "Kigali Special Economic Zone", "Kigali", "Rwanda Development Board"),
    ("RWA", "mining_minerals", "Rwanda Mines, Petroleum and Gas Board", "Kigali", "RMB"),

    # BURUNDI (BDI)
    ("BDI", "sovereign_finance", "Bank of the Republic of Burundi", "Bujumbura", "BRB / IMF"),
    ("BDI", "port_maritime", "Global Port Services Burundi (Port of Bujumbura)", "Bujumbura", "Burundi Maritime Authority"),
    ("BDI", "mining_minerals", "Office Burundais des Mines et Carrières (OBM)", "Bujumbura", "USGS / Burundi Ministry of Energy & Mines"),

    # =========================================================================
    # NORTH AFRICA (LBY, TUN, DZA, MAR, MRT)
    # =========================================================================
    ("LBY", "sovereign_finance", "Central Bank of Libya", "Tripoli", "CBL / IMF"),
    ("LBY", "sovereign_finance", "Libyan Investment Authority", "Tripoli", "LIA / IFSWF"),
    ("LBY", "energy_oil_gas", "National Oil Corporation (NOC) Libya", "Tripoli", "NOC Libya / OPEC"),
    ("LBY", "port_maritime", "Misrata Free Zone & Port", "Misrata", "Misrata Free Zone Authority"),
    ("LBY", "aviation_rail", "Libyan Airlines", "Tripoli", "IATA / Libyan Airlines"),

    ("TUN", "sovereign_finance", "Central Bank of Tunisia", "Tunis", "BCT / IMF"),
    ("TUN", "port_maritime", "Office de la Marine Marchande et des Ports (OMMP)", "La Goulette", "OMMP Tunisia"),
    ("TUN", "energy_oil_gas", "Entreprise Tunisienne d'Activités Pétrolières (ETAP)", "Tunis", "ETAP"),
    ("TUN", "mining_minerals", "Compagnie des Phosphates de Gafsa (CPG)", "Gafsa", "USGS / CPG"),
    ("TUN", "aviation_rail", "Tunisair", "Tunis", "IATA / Tunisair"),
    ("TUN", "industrial_freezone", "Bizerte Economic Activities Park", "Bizerte", "Tunisia Foreign Investment Promotion Agency"),

    ("DZA", "sovereign_finance", "Bank of Algeria", "Algiers", "Bank of Algeria / IMF"),
    ("DZA", "energy_oil_gas", "Sonatrach", "Algiers", "Sonatrach / OPEC"),
    ("DZA", "energy_oil_gas", "Sonelgaz", "Algiers", "Sonelgaz"),
    ("DZA", "port_maritime", "Entreprise Portuaire d'Alger (EPAL)", "Algiers", "Ministry of Transport Algeria"),
    ("DZA", "aviation_rail", "Air Algérie", "Algiers", "IATA / Air Algérie"),
    ("DZA", "aviation_rail", "Société Nationale des Transports Ferroviaires (SNTF)", "Algiers", "UIC / SNTF"),
    ("DZA", "mining_minerals", "Sonarem (Manadjim El Djazaïr)", "Algiers", "Algeria Ministry of Energy & Mines"),

    ("MAR", "sovereign_finance", "Bank Al-Maghrib", "Rabat", "Bank Al-Maghrib / IMF"),
    ("MAR", "sovereign_finance", "Mohammed VI Investment Fund", "Rabat", "Ministry of Economy & Finance Morocco"),
    ("MAR", "port_maritime", "Tanger Med Port Authority (TMPA)", "Tangier", "Tanger Med / UNCTAD"),
    ("MAR", "mining_minerals", "OCP Group", "Casablanca", "OCP Group / USGS"),
    ("MAR", "aviation_rail", "Royal Air Maroc", "Casablanca", "IATA / Royal Air Maroc"),
    ("MAR", "aviation_rail", "Office National des Chemins de Fer (ONCF)", "Rabat", "ONCF / UIC"),
    ("MAR", "energy_oil_gas", "Moroccan Agency for Sustainable Energy (MASEN)", "Rabat", "MASEN"),
    ("MAR", "industrial_freezone", "Tanger Med Zones", "Tangier", "Tanger Med Group"),

    ("MRT", "sovereign_finance", "Central Bank of Mauritania", "Nouakchott", "BCM / IMF"),
    ("MRT", "mining_minerals", "Société Nationale Industrielle et Minière (SNIM)", "Nouadhibou", "SNIM / EITI"),
    ("MRT", "port_maritime", "Autonomous Port of Nouakchott (Port de l'Amitié)", "Nouakchott", "UNCTAD / PANPA"),
    ("MRT", "industrial_freezone", "Nouadhibou Free Zone Authority", "Nouadhibou", "AN-ZF Nouadhibou"),
    ("MRT", "energy_oil_gas", "Société Mauritanienne des Hydrocarbures (SMH)", "Nouakchott", "SMH / EITI"),

    # =========================================================================
    # WEST AFRICA (NGA, GHA, CIV, SEN, MLI, BFA, NER, GIN, SLE, LBR, TGO, BEN, GMB, GNB, CPV)
    # =========================================================================
    ("NGA", "sovereign_finance", "Central Bank of Nigeria", "Abuja", "CBN / IMF"),
    ("NGA", "sovereign_finance", "Nigeria Sovereign Investment Authority (NSIA)", "Abuja", "NSIA / IFSWF"),
    ("NGA", "energy_oil_gas", "Nigerian National Petroleum Company Limited (NNPC)", "Abuja", "NNPC / OPEC"),
    ("NGA", "energy_oil_gas", "Nigeria LNG Limited (NLNG)", "Port Harcourt", "NLNG"),
    ("NGA", "industrial_freezone", "Dangote Petroleum Refinery & Lekki Free Zone", "Lagos", "Dangote Group / NEPZA"),
    ("NGA", "port_maritime", "Nigerian Ports Authority (Apapa & Lekki)", "Lagos", "NPA / UNCTAD"),
    ("NGA", "aviation_rail", "Nigerian Railway Corporation", "Lagos", "NRC / UIC"),
    ("NGA", "aviation_rail", "Air Peace", "Lagos", "IATA / Air Peace"),

    ("GHA", "sovereign_finance", "Bank of Ghana", "Accra", "Bank of Ghana / IMF"),
    ("GHA", "sovereign_finance", "Ghana Petroleum Funds (GIPF / GHF)", "Accra", "Ministry of Finance Ghana"),
    ("GHA", "port_maritime", "Ghana Ports and Harbours Authority (Tema & Takoradi)", "Tema", "GPHA / UNCTAD"),
    ("GHA", "energy_oil_gas", "Ghana National Petroleum Corporation (GNPC)", "Tema", "GNPC / EITI"),
    ("GHA", "mining_minerals", "AngloGold Ashanti Obuasi Mine", "Obuasi", "Ghana Chamber of Mines"),
    ("GHA", "industrial_freezone", "Ghana Free Zones Authority", "Accra", "GFZA"),

    ("CIV", "sovereign_finance", "Central Bank of West African States (BCEAO — Côte d'Ivoire)", "Abidjan", "BCEAO / IMF"),
    ("CIV", "port_maritime", "Port Autonome d'Abidjan", "Abidjan", "PAA / UNCTAD"),
    ("CIV", "port_maritime", "Port Autonome de San-Pédro", "San-Pédro", "PASP"),
    ("CIV", "energy_oil_gas", "Petroci Holding", "Abidjan", "Petroci / EITI"),
    ("CIV", "aviation_rail", "Air Côte d'Ivoire", "Abidjan", "IATA / Air Côte d'Ivoire"),
    ("CIV", "mining_minerals", "SODEMI (Société pour le Développement Minier)", "Abidjan", "Ministry of Mines Côte d'Ivoire"),

    ("SEN", "sovereign_finance", "Central Bank of West African States (BCEAO HQ)", "Dakar", "BCEAO / IMF"),
    ("SEN", "sovereign_finance", "FONSIS (Fonds Souverain d'Investissements Stratégiques)", "Dakar", "FONSIS / IFSWF"),
    ("SEN", "port_maritime", "Port Autonome de Dakar", "Dakar", "PAD / UNCTAD"),
    ("SEN", "energy_oil_gas", "Petrosen (Société des Pétroles du Sénégal)", "Dakar", "Petrosen / EITI"),
    ("SEN", "aviation_rail", "Air Sénégal", "Dakar", "IATA / Air Sénégal"),
    ("SEN", "industrial_freezone", "Diamniadio Integrated Special Economic Zone", "Diamniadio", "APIX Senegal"),

    ("MLI", "sovereign_finance", "BCEAO National Directorate of Mali", "Bamako", "BCEAO / IMF"),
    ("MLI", "mining_minerals", "Société des Mines de Loulo (Barrick / State of Mali)", "Kayes", "EITI Mali / USGS"),
    ("MLI", "energy_oil_gas", "Énergie du Mali (EDM-SA)", "Bamako", "World Bank / EDM"),

    ("BFA", "sovereign_finance", "BCEAO National Directorate of Burkina Faso", "Ouagadougou", "BCEAO / IMF"),
    ("BFA", "mining_minerals", "Essakane Gold Mine (IAMGOLD / State of Burkina Faso)", "Dori", "EITI Burkina Faso / USGS"),
    ("BFA", "aviation_rail", "Sitarail (Abidjan-Ouagadougou Railway)", "Ouagadougou", "UIC / Sitarail"),

    ("NER", "sovereign_finance", "BCEAO National Directorate of Niger", "Niamey", "BCEAO / IMF"),
    ("NER", "mining_minerals", "SOMAÏR (Société des Mines de l'Aïr)", "Arlit", "USGS / EITI Niger"),
    ("NER", "energy_oil_gas", "Société Nigérienne de Pétrole (SONIDEP)", "Niamey", "Ministry of Petroleum Niger"),

    ("GIN", "sovereign_finance", "Central Bank of the Republic of Guinea", "Conakry", "BCRG / IMF"),
    ("GIN", "mining_minerals", "Compagnie des Bauxites de Guinée (CBG)", "Kamsar", "CBG / EITI Guinea"),
    ("GIN", "mining_minerals", "Winning Consortium Simandou (WCS)", "Conakry", "Ministry of Mines Guinea"),
    ("GIN", "port_maritime", "Port Autonome de Conakry", "Conakry", "PAC / UNCTAD"),

    ("SLE", "sovereign_finance", "Bank of Sierra Leone", "Freetown", "BSL / IMF"),
    ("SLE", "port_maritime", "Sierra Leone Ports Authority (Queen Elizabeth II Quay)", "Freetown", "SLPA / UNCTAD"),
    ("SLE", "mining_minerals", "Sierra Rutile Limited", "Freetown", "EITI Sierra Leone / USGS"),

    ("LBR", "sovereign_finance", "Central Bank of Liberia", "Monrovia", "CBL / IMF"),
    ("LBR", "port_maritime", "National Port Authority of Liberia (Freeport of Monrovia)", "Monrovia", "NPA Liberia / UNCTAD"),
    ("LBR", "port_maritime", "Liberian International Ship & Corporate Registry (LISCR)", "Monrovia", "IMO / UNCTAD"),
    ("LBR", "mining_minerals", "ArcelorMittal Liberia", "Yekepa", "EITI Liberia"),

    ("TGO", "sovereign_finance", "Ecobank Transnational Incorporated", "Lomé", "Ecobank / BRVM"),
    ("TGO", "port_maritime", "Port Autonome de Lomé", "Lomé", "PAL / UNCTAD"),
    ("TGO", "industrial_freezone", "Plateforme Industrielle d'Adétikopé (PIA)", "Lomé", "ARISE IIP / Togo"),
    ("TGO", "aviation_rail", "ASKY Airlines", "Lomé", "IATA / ASKY"),

    ("BEN", "sovereign_finance", "BCEAO National Directorate of Benin", "Cotonou", "BCEAO / IMF"),
    ("BEN", "port_maritime", "Port Autonome de Cotonou", "Cotonou", "PAC Benin / UNCTAD"),
    ("BEN", "industrial_freezone", "Glo-Djigbé Industrial Zone (GDIZ)", "Cotonou", "GDIZ / Republic of Benin"),

    ("GMB", "sovereign_finance", "Central Bank of The Gambia", "Banjul", "CBG / IMF"),
    ("GMB", "port_maritime", "Gambia Ports Authority", "Banjul", "GPA / UNCTAD"),

    ("GNB", "sovereign_finance", "BCEAO National Directorate of Guinea-Bissau", "Bissau", "BCEAO / IMF"),
    ("GNB", "port_maritime", "Administração dos Portos da Guiné-Bissau (APGB)", "Bissau", "UNCTAD"),

    ("CPV", "sovereign_finance", "Bank of Cabo Verde", "Praia", "BCV / IMF"),
    ("CPV", "port_maritime", "ENAPOR (Empresa Nacional de Administração dos Portos)", "Mindelo", "ENAPOR / UNCTAD"),
    ("CPV", "aviation_rail", "TACV Cabo Verde Airlines", "Praia", "IATA / Cabo Verde Airlines"),

    # =========================================================================
    # CENTRAL AFRICA (COD, COG, CMR, GAB, GNQ, TCD, CAF, AGO, STP)
    # =========================================================================
    ("COD", "sovereign_finance", "Central Bank of the Congo", "Kinshasa", "BCC / IMF"),
    ("COD", "mining_minerals", "Gécamines (Générale des Carrières et des Mines)", "Lubumbashi", "Gécamines / EITI DRC"),
    ("COD", "mining_minerals", "Kamoa-Kakula Copper Complex (Ivanhoe / Zijin)", "Kolwezi", "USGS / EITI DRC"),
    ("COD", "mining_minerals", "Tenke Fungurume Mining (CMOC)", "Fungurume", "EITI DRC / USGS"),
    ("COD", "port_maritime", "SCTP (Port of Matadi)", "Matadi", "UNCTAD / SCTP"),
    ("COD", "energy_oil_gas", "Société Nationale d'Électricité (SNEL)", "Kinshasa", "SNEL"),

    ("COG", "sovereign_finance", "BEAC National Directorate of Republic of the Congo", "Brazzaville", "BEAC / IMF"),
    ("COG", "port_maritime", "Port Autonome de Pointe-Noire", "Pointe-Noire", "PAPN / UNCTAD"),
    ("COG", "energy_oil_gas", "Société Nationale des Pétroles du Congo (SNPC)", "Brazzaville", "SNPC / OPEC"),

    ("CMR", "sovereign_finance", "Bank of Central African States (BEAC HQ)", "Yaoundé", "BEAC / IMF"),
    ("CMR", "port_maritime", "Port Autonome de Douala", "Douala", "PAD / UNCTAD"),
    ("CMR", "port_maritime", "Port Autonome de Kribi", "Kribi", "PAK / UNCTAD"),
    ("CMR", "energy_oil_gas", "Société Nationale des Hydrocarbures (SNH) Cameroon", "Yaoundé", "SNH / EITI"),
    ("CMR", "aviation_rail", "Camrail", "Douala", "UIC / Camrail"),

    ("GAB", "sovereign_finance", "Fonds Gabonais d'Investissements Stratégiques (FGIS)", "Libreville", "FGIS / IFSWF"),
    ("GAB", "port_maritime", "Office des Ports et Rades du Gabon (OPRAG — Owendo)", "Libreville", "OPRAG / UNCTAD"),
    ("GAB", "mining_minerals", "COMILOG (Compagnie Minière de l'Ogooué)", "Moanda", "Eramet / USGS"),
    ("GAB", "energy_oil_gas", "Gabon Oil Company (GOC)", "Libreville", "GOC / OPEC"),
    ("GAB", "industrial_freezone", "Gabon Special Economic Zone (Nkok)", "Nkok", "GSEZ / Republic of Gabon"),

    ("GNQ", "sovereign_finance", "BEAC National Directorate of Equatorial Guinea", "Malabo", "BEAC / IMF"),
    ("GNQ", "energy_oil_gas", "GEPetrol", "Malabo", "GEPetrol / OPEC"),
    ("GNQ", "energy_oil_gas", "Sonagas", "Malabo", "Sonagas / GECF"),
    ("GNQ", "port_maritime", "Port of Malabo & Port of Bata", "Malabo", "Administración de Puertos de Guinea Ecuatorial"),

    ("TCD", "sovereign_finance", "BEAC National Directorate of Chad", "N'Djamena", "BEAC / IMF"),
    ("TCD", "energy_oil_gas", "Société des Hydrocarbures du Tchad (SHT)", "N'Djamena", "SHT / EITI Chad"),
    ("TCD", "energy_oil_gas", "Chad-Cameroon Oil Pipeline (TOTCO / COTCO)", "N'Djamena", "World Bank / EITI"),

    ("CAF", "sovereign_finance", "BEAC National Directorate of Central African Republic", "Bangui", "BEAC / IMF"),
    ("CAF", "energy_oil_gas", "Enerca (Énergie Centrafricaine)", "Bangui", "World Bank / CAR"),

    ("AGO", "sovereign_finance", "National Bank of Angola", "Luanda", "BNA / IMF"),
    ("AGO", "sovereign_finance", "Fundo Soberano de Angola (FSDEA)", "Luanda", "FSDEA / IFSWF"),
    ("AGO", "energy_oil_gas", "Sonangol", "Luanda", "Sonangol / EITI"),
    ("AGO", "mining_minerals", "Endiama (Empresa Nacional de Diamantes de Angola)", "Luanda", "Endiama / USGS"),
    ("AGO", "port_maritime", "Porto de Luanda", "Luanda", "EPPL / UNCTAD"),
    ("AGO", "port_maritime", "Porto do Lobito (Lobito Atlantic Railway Corridor)", "Lobito", "Porto do Lobito / LAR"),
    ("AGO", "aviation_rail", "TAAG Angola Airlines", "Luanda", "IATA / TAAG"),

    ("STP", "sovereign_finance", "Central Bank of São Tomé and Príncipe", "São Tomé", "BCSTP / IMF"),
    ("STP", "port_maritime", "ENAPORT (Empresa Nacional de Administração dos Portos)", "São Tomé", "UNCTAD"),

    # =========================================================================
    # SOUTHERN AFRICA & INDIAN OCEAN (ZAF, NAM, BWA, ZWE, ZMB, MWI, MOZ, LSO, SWZ, MDG, MUS, SYC, COM)
    # =========================================================================
    ("ZAF", "sovereign_finance", "South African Reserve Bank (SARB)", "Pretoria", "SARB / IMF"),
    ("ZAF", "sovereign_finance", "Public Investment Corporation (PIC)", "Pretoria", "PIC South Africa"),
    ("ZAF", "port_maritime", "Transnet National Ports Authority (Durban, Cape Town, Richards Bay)", "Johannesburg", "Transnet / UNCTAD"),
    ("ZAF", "energy_oil_gas", "Eskom Holdings", "Johannesburg", "Eskom"),
    ("ZAF", "energy_oil_gas", "Sasol Limited", "Johannesburg", "JSE / Sasol"),
    ("ZAF", "mining_minerals", "Anglo American Platinum (Amplats)", "Johannesburg", "JSE / USGS"),
    ("ZAF", "mining_minerals", "Sibanye-Stillwater", "Johannesburg", "JSE / NYSE"),
    ("ZAF", "aviation_rail", "South African Airways", "Johannesburg", "IATA / SAA"),
    ("ZAF", "industrial_freezone", "Coega Special Economic Zone", "Gqeberha", "Coega Development Corporation"),

    ("NAM", "sovereign_finance", "Bank of Namibia", "Windhoek", "Bank of Namibia / IMF"),
    ("NAM", "port_maritime", "Namibian Ports Authority (Namport — Walvis Bay)", "Walvis Bay", "Namport / UNCTAD"),
    ("NAM", "mining_minerals", "Namdeb Diamond Corporation", "Windhoek", "Namdeb / De Beers"),
    ("NAM", "energy_oil_gas", "National Petroleum Corporation of Namibia (NAMCOR)", "Windhoek", "NAMCOR"),

    ("BWA", "sovereign_finance", "Bank of Botswana", "Gaborone", "Bank of Botswana / IMF"),
    ("BWA", "sovereign_finance", "Pula Fund", "Gaborone", "Bank of Botswana / IFSWF"),
    ("BWA", "mining_minerals", "Debswana Diamond Company", "Gaborone", "Debswana / USGS"),
    ("BWA", "aviation_rail", "Air Botswana", "Gaborone", "IATA / Air Botswana"),

    ("ZWE", "sovereign_finance", "Reserve Bank of Zimbabwe", "Harare", "RBZ / IMF"),
    ("ZWE", "sovereign_finance", "Mutapa Investment Fund", "Harare", "Ministry of Finance Zimbabwe"),
    ("ZWE", "mining_minerals", "Zimplats (Zimbabwe Platinum Mines)", "Harare", "ASX / USGS"),
    ("ZWE", "aviation_rail", "National Railways of Zimbabwe", "Bulawayo", "NRZ / UIC"),

    ("ZMB", "sovereign_finance", "Bank of Zambia", "Lusaka", "Bank of Zambia / IMF"),
    ("ZMB", "mining_minerals", "ZCCM Investments Holdings", "Lusaka", "ZCCM-IH / LuSE"),
    ("ZMB", "mining_minerals", "Kansanshi Mining (First Quantum Minerals)", "Solwezi", "EITI Zambia / USGS"),
    ("ZMB", "aviation_rail", "TAZARA (Tanzania-Zambia Railway Authority)", "Kapiri Mposhi", "TAZARA"),

    ("MWI", "sovereign_finance", "Reserve Bank of Malawi", "Lilongwe", "RBM / IMF"),
    ("MWI", "aviation_rail", "Central East African Railways (CEAR)", "Limbe", "CEAR / Nacala Corridor"),
    ("MWI", "energy_oil_gas", "Electricity Supply Corporation of Malawi (ESCOM)", "Blantyre", "ESCOM Malawi"),

    ("MOZ", "sovereign_finance", "Bank of Mozambique", "Maputo", "Banco de Moçambique / IMF"),
    ("MOZ", "port_maritime", "Portos e Caminhos de Ferro de Moçambique (CFM — Maputo, Beira, Nacala)", "Maputo", "CFM / UNCTAD"),
    ("MOZ", "energy_oil_gas", "Empresa Nacional de Hidrocarbonetos (ENH)", "Maputo", "ENH / EITI"),
    ("MOZ", "industrial_freezone", "Mozal Aluminium Smelter (Beluluane Industrial Park)", "Maputo", "South32 / Mozal"),

    ("LSO", "sovereign_finance", "Central Bank of Lesotho", "Maseru", "CBL / IMF"),
    ("LSO", "mining_minerals", "Letšeng Diamonds", "Maseru", "Gem Diamonds / USGS"),

    ("SWZ", "sovereign_finance", "Central Bank of Eswatini", "Mbabane", "CBE / IMF"),
    ("SWZ", "aviation_rail", "Eswatini Railways", "Mbabane", "Eswatini Railways / UIC"),

    ("MDG", "sovereign_finance", "Central Bank of Madagascar", "Antananarivo", "BFM / IMF"),
    ("MDG", "port_maritime", "Société du Port à Gestion Autonome de Toamasina (SPAT)", "Toamasina", "SPAT / UNCTAD"),
    ("MDG", "mining_minerals", "Ambatovy Joint Venture (Nickel & Cobalt)", "Toamasina", "EITI Madagascar / USGS"),
    ("MDG", "aviation_rail", "Madagascar Airlines", "Antananarivo", "IATA / Madagascar Airlines"),

    ("MUS", "sovereign_finance", "Bank of Mauritius", "Port Louis", "BOM / IMF"),
    ("MUS", "port_maritime", "Mauritius Ports Authority (Port Louis)", "Port Louis", "MPA / UNCTAD"),
    ("MUS", "aviation_rail", "Air Mauritius", "Port Louis", "IATA / Air Mauritius"),
    ("MUS", "industrial_freezone", "Economic Development Board Mauritius (Freeport)", "Ebene", "EDB Mauritius"),

    ("SYC", "sovereign_finance", "Central Bank of Seychelles", "Victoria", "CBS / IMF"),
    ("SYC", "port_maritime", "Seychelles Ports Authority (Port Victoria)", "Victoria", "SPA / UNCTAD"),
    ("SYC", "aviation_rail", "Air Seychelles", "Victoria", "IATA / Air Seychelles"),

    ("COM", "sovereign_finance", "Central Bank of the Comoros", "Moroni", "BCC / IMF"),
    ("COM", "port_maritime", "Société Comorienne des Ports (Moroni & Mutsamudu)", "Moroni", "UNCTAD"),

    # =========================================================================
    # ARABIA / GULF & LEVANT / MENA (ARE, QAT, KWT, OMN, BHR, IRQ, IRN, SYR, LBN, JOR, ISR, PSE, TUR, CYP)
    # =========================================================================
    # UAE (ARE)
    ("ARE", "sovereign_finance", "Central Bank of the United Arab Emirates", "Abu Dhabi", "CBUAE / IMF"),
    ("ARE", "sovereign_finance", "Abu Dhabi Investment Authority (ADIA)", "Abu Dhabi", "ADIA / IFSWF"),
    ("ARE", "sovereign_finance", "Mubadala Investment Company", "Abu Dhabi", "Mubadala / IFSWF"),
    ("ARE", "sovereign_finance", "ADQ (Abu Dhabi Developmental Holding Company)", "Abu Dhabi", "ADQ / IFSWF"),
    ("ARE", "sovereign_finance", "Investment Corporation of Dubai (ICD)", "Dubai", "ICD / IFSWF"),
    ("ARE", "port_maritime", "DP World", "Dubai", "DP World / UNCTAD"),
    ("ARE", "port_maritime", "AD Ports Group (Khalifa Port)", "Abu Dhabi", "AD Ports Group / ADX"),
    ("ARE", "energy_oil_gas", "Abu Dhabi National Oil Company (ADNOC)", "Abu Dhabi", "ADNOC / OPEC"),
    ("ARE", "energy_oil_gas", "Masdar (Abu Dhabi Future Energy Company)", "Abu Dhabi", "Masdar"),
    ("ARE", "aviation_rail", "Emirates Airline", "Dubai", "IATA / Emirates Group"),
    ("ARE", "aviation_rail", "Etihad Airways", "Abu Dhabi", "IATA / Etihad"),
    ("ARE", "aviation_rail", "Etihad Rail", "Abu Dhabi", "Etihad Rail / UIC"),
    ("ARE", "industrial_freezone", "Jebel Ali Free Zone (JAFZA)", "Dubai", "DP World / JAFZA"),
    ("ARE", "industrial_freezone", "KEZAD Group (Khalifa Economic Zones Abu Dhabi)", "Abu Dhabi", "AD Ports Group"),

    # QATAR (QAT)
    ("QAT", "sovereign_finance", "Qatar Central Bank", "Doha", "QCB / IMF"),
    ("QAT", "sovereign_finance", "Qatar Investment Authority (QIA)", "Doha", "QIA / IFSWF"),
    ("QAT", "energy_oil_gas", "QatarEnergy", "Doha", "QatarEnergy / GECF"),
    ("QAT", "port_maritime", "Mwani Qatar (Hamad Port)", "Doha", "Mwani Qatar / UNCTAD"),
    ("QAT", "aviation_rail", "Qatar Airways", "Doha", "IATA / Qatar Airways"),
    ("QAT", "industrial_freezone", "Qatar Free Zones Authority", "Doha", "QFZ"),

    # KUWAIT (KWT)
    ("KWT", "sovereign_finance", "Central Bank of Kuwait", "Kuwait City", "CBK / IMF"),
    ("KWT", "sovereign_finance", "Kuwait Investment Authority (KIA)", "Kuwait City", "KIA / IFSWF"),
    ("KWT", "energy_oil_gas", "Kuwait Petroleum Corporation (KPC)", "Kuwait City", "KPC / OPEC"),
    ("KWT", "port_maritime", "Kuwait Ports Authority (Shuwaikh & Shuaiba)", "Kuwait City", "KPA / UNCTAD"),
    ("KWT", "aviation_rail", "Kuwait Airways", "Kuwait City", "IATA / Kuwait Airways"),

    # OMAN (OMN)
    ("OMN", "sovereign_finance", "Central Bank of Oman", "Muscat", "CBO / IMF"),
    ("OMN", "sovereign_finance", "Oman Investment Authority (OIA)", "Muscat", "OIA / IFSWF"),
    ("OMN", "port_maritime", "Asyad Group (Port of Sohar & Port of Duqm)", "Muscat", "Asyad Group"),
    ("OMN", "port_maritime", "Port of Salalah", "Salalah", "Port of Salalah / APM Terminals"),
    ("OMN", "energy_oil_gas", "OQ (Oman Oil & Gas Group)", "Muscat", "OQ / OIA"),
    ("OMN", "energy_oil_gas", "Petroleum Development Oman (PDO)", "Muscat", "PDO"),
    ("OMN", "industrial_freezone", "Special Economic Zone at Duqm (SEZAD)", "Duqm", "OPAZ Oman"),
    ("OMN", "aviation_rail", "Oman Air", "Muscat", "IATA / Oman Air"),

    # BAHRAIN (BHR)
    ("BHR", "sovereign_finance", "Central Bank of Bahrain", "Manama", "CBB / IMF"),
    ("BHR", "sovereign_finance", "Mumtalakat Holding Company", "Manama", "Mumtalakat / IFSWF"),
    ("BHR", "energy_oil_gas", "Bapco Energies", "Manama", "Bapco Energies"),
    ("BHR", "industrial_freezone", "Aluminium Bahrain (Alba)", "Askar", "Alba / Bahrain Bourse"),
    ("BHR", "port_maritime", "Khalifa Bin Salman Port (APM Terminals Bahrain)", "Hidd", "Ministry of Transportation Bahrain"),
    ("BHR", "aviation_rail", "Gulf Air", "Muharraq", "IATA / Gulf Air"),

    # IRAQ (IRQ)
    ("IRQ", "sovereign_finance", "Central Bank of Iraq", "Baghdad", "CBI / IMF"),
    ("IRQ", "energy_oil_gas", "State Organization for Marketing of Oil (SOMO)", "Baghdad", "Ministry of Oil Iraq / OPEC"),
    ("IRQ", "energy_oil_gas", "Basra Oil Company", "Basra", "Ministry of Oil Iraq"),
    ("IRQ", "port_maritime", "General Company for Ports of Iraq (Umm Qasr & Al-Faw)", "Basra", "GCPI / UNCTAD"),
    ("IRQ", "aviation_rail", "Iraqi Airways", "Baghdad", "IATA / Iraqi Airways"),

    # IRAN (IRN)
    ("IRN", "sovereign_finance", "Central Bank of the Islamic Republic of Iran", "Tehran", "CBI / IMF"),
    ("IRN", "sovereign_finance", "National Development Fund of Iran (NDFI)", "Tehran", "NDFI / IFSWF"),
    ("IRN", "energy_oil_gas", "National Iranian Oil Company (NIOC)", "Tehran", "NIOC / OPEC"),
    ("IRN", "energy_oil_gas", "National Iranian Gas Company (NIGC)", "Tehran", "NIGC / GECF"),
    ("IRN", "port_maritime", "Ports and Maritime Organization of Iran (Bandar Abbas & Chabahar)", "Tehran", "PMO Iran / UNCTAD"),
    ("IRN", "mining_minerals", "IMIDRO (Iranian Mines & Mining Industries Development)", "Tehran", "USGS / IMIDRO"),
    ("IRN", "aviation_rail", "Islamic Republic of Iran Railways (RAI)", "Tehran", "UIC / RAI"),
    ("IRN", "industrial_freezone", "Chabahar Free Trade-Industrial Zone", "Chabahar", "Chabahar FTZ"),

    # SYRIA (SYR)
    ("SYR", "sovereign_finance", "Central Bank of Syria", "Damascus", "CBS / IMF"),
    ("SYR", "port_maritime", "General Company of Latakia Port", "Latakia", "UNCTAD Maritime Profile"),
    ("SYR", "port_maritime", "Tartus Port General Company", "Tartus", "UNCTAD Maritime Profile"),
    ("SYR", "energy_oil_gas", "Syrian Petroleum Company", "Damascus", "Ministry of Petroleum Syria"),

    # LEBANON (LBN)
    ("LBN", "sovereign_finance", "Banque du Liban", "Beirut", "BDL / IMF"),
    ("LBN", "port_maritime", "Port of Beirut", "Beirut", "UNCTAD / Port of Beirut"),
    ("LBN", "port_maritime", "Port of Tripoli Lebanon", "Tripoli", "Port of Tripoli / UNCTAD"),
    ("LBN", "aviation_rail", "Middle East Airlines (MEA)", "Beirut", "IATA / MEA"),

    # JORDAN (JOR)
    ("JOR", "sovereign_finance", "Central Bank of Jordan", "Amman", "CBJ / IMF"),
    ("JOR", "port_maritime", "Aqaba Container Terminal & Aqaba Development Corporation", "Aqaba", "ASEZA / UNCTAD"),
    ("JOR", "industrial_freezone", "Aqaba Special Economic Zone Authority (ASEZA)", "Aqaba", "ASEZA"),
    ("JOR", "mining_minerals", "Arab Potash Company", "Amman", "ASE / USGS"),
    ("JOR", "mining_minerals", "Jordan Phosphate Mines Company", "Amman", "ASE / USGS"),
    ("JOR", "aviation_rail", "Royal Jordanian Airlines", "Amman", "IATA / Royal Jordanian"),

    # ISRAEL (ISR)
    ("ISR", "sovereign_finance", "Bank of Israel", "Jerusalem", "Bank of Israel / IMF"),
    ("ISR", "port_maritime", "Port of Haifa", "Haifa", "Israel Ports Company / UNCTAD"),
    ("ISR", "port_maritime", "Port of Ashdod", "Ashdod", "Israel Ports Company / UNCTAD"),
    ("ISR", "port_maritime", "Port of Eilat", "Eilat", "Israel Ports Company"),
    ("ISR", "port_maritime", "ZIM Integrated Shipping Services", "Haifa", "NYSE / ZIM"),
    ("ISR", "mining_minerals", "ICL Group (Dead Sea Works)", "Tel Aviv", "NYSE / TASE"),
    ("ISR", "aviation_rail", "El Al Israel Airlines", "Tel Aviv", "IATA / El Al"),

    # PALESTINE (PSE)
    ("PSE", "sovereign_finance", "Palestine Monetary Authority (PMA)", "Ramallah", "PMA / IMF"),
    ("PSE", "sovereign_finance", "Palestine Investment Fund (PIF)", "Ramallah", "PIF / IFSWF"),
    ("PSE", "industrial_freezone", "Palestinian Industrial Estates and Free Zones Authority (PIEFZA)", "Ramallah", "PIEFZA"),

    # TURKEY (TUR)
    ("TUR", "sovereign_finance", "Central Bank of the Republic of Türkiye (CBRT)", "Ankara", "CBRT / IMF"),
    ("TUR", "sovereign_finance", "Türkiye Wealth Fund (TVF)", "Istanbul", "TVF / IFSWF"),
    ("TUR", "aviation_rail", "Turkish Airlines", "Istanbul", "IATA / Turkish Airlines"),
    ("TUR", "aviation_rail", "Turkish State Railways (TCDD)", "Ankara", "TCDD / UIC"),
    ("TUR", "energy_oil_gas", "BOTAŞ (Petroleum Pipeline Corporation)", "Ankara", "BOTAŞ"),
    ("TUR", "energy_oil_gas", "Turkish Petroleum Corporation (TPAO)", "Ankara", "TPAO"),
    ("TUR", "port_maritime", "Mersin International Port (MIP)", "Mersin", "MIP / UNCTAD"),
    ("TUR", "port_maritime", "Yilport Holding", "Istanbul", "Yilport / UNCTAD"),
    ("TUR", "mining_minerals", "Eti Maden (Boron & Industrial Minerals)", "Ankara", "Eti Maden / USGS"),

    # CYPRUS (CYP)
    ("CYP", "sovereign_finance", "Central Bank of Cyprus", "Nicosia", "CBC / ECB"),
    ("CYP", "port_maritime", "Cyprus Ports Authority (Port of Limassol)", "Limassol", "CPA / UNCTAD"),
    ("CYP", "energy_oil_gas", "Cyprus Hydrocarbons Company (CHC)", "Nicosia", "Ministry of Energy Cyprus"),

    # =========================================================================
    # CAUCASUS & CENTRAL ASIA (AZE, ARM, GEO, KAZ, UZB, TKM, TJK, KGZ)
    # =========================================================================
    ("AZE", "sovereign_finance", "Central Bank of Azerbaijan", "Baku", "CBAR / IMF"),
    ("AZE", "sovereign_finance", "State Oil Fund of Azerbaijan (SOFAZ)", "Baku", "SOFAZ / IFSWF"),
    ("AZE", "energy_oil_gas", "SOCAR (State Oil Company of Azerbaijan)", "Baku", "SOCAR"),
    ("AZE", "port_maritime", "Port of Baku (Alat)", "Baku", "Port of Baku / UNCTAD"),
    ("AZE", "industrial_freezone", "Alat Free Economic Zone (AFEZ)", "Baku", "AFEZ Authority"),
    ("AZE", "aviation_rail", "Azerbaijan Railways (ADY)", "Baku", "ADY / UIC"),
    ("AZE", "aviation_rail", "Azerbaijan Airlines (AZAL)", "Baku", "IATA / AZAL"),

    ("ARM", "sovereign_finance", "Central Bank of Armenia", "Yerevan", "CBA / IMF"),
    ("ARM", "mining_minerals", "Zangezur Copper Molybdenum Combine (ZCMC)", "Kajaran", "EITI Armenia / USGS"),
    ("ARM", "aviation_rail", "South Caucasus Railway", "Yerevan", "UIC / SCR"),
    ("ARM", "energy_oil_gas", "Armenian Nuclear Power Plant (Metsamor)", "Metsamor", "IAEA / Armenia"),

    ("GEO", "sovereign_finance", "National Bank of Georgia", "Tbilisi", "NBG / IMF"),
    ("GEO", "port_maritime", "Poti Sea Port (APM Terminals)", "Poti", "UNCTAD / APM Terminals"),
    ("GEO", "port_maritime", "Batumi Sea Port", "Batumi", "Batumi Sea Port"),
    ("GEO", "aviation_rail", "Georgian Railway", "Tbilisi", "Georgian Railway / UIC"),
    ("GEO", "industrial_freezone", "Poti Free Industrial Zone", "Poti", "Poti FIZ"),

    ("KAZ", "sovereign_finance", "National Bank of Kazakhstan", "Astana", "NBK / IMF"),
    ("KAZ", "sovereign_finance", "Samruk-Kazyna Sovereign Wealth Fund", "Astana", "Samruk-Kazyna / IFSWF"),
    ("KAZ", "sovereign_finance", "National Fund of the Republic of Kazakhstan", "Astana", "NBK / IFSWF"),
    ("KAZ", "energy_oil_gas", "KazMunayGas (KMG)", "Astana", "KazMunayGas / OPEC+"),
    ("KAZ", "mining_minerals", "Kazatomprom", "Astana", "Kazatomprom / LSE"),
    ("KAZ", "mining_minerals", "Kazakhmys Corporation", "Karaganda", "USGS / EITI Kazakhstan"),
    ("KAZ", "mining_minerals", "Kazzinc", "Ust-Kamenogorsk", "Glencore / USGS"),
    ("KAZ", "port_maritime", "Aktau International Sea Commercial Port", "Aktau", "Port of Aktau / Middle Corridor"),
    ("KAZ", "port_maritime", "Kuryk Port", "Kuryk", "Kuryk Port / TITR"),
    ("KAZ", "aviation_rail", "Kazakhstan Temir Zholy (KTZ)", "Astana", "KTZ / UIC"),
    ("KAZ", "aviation_rail", "Air Astana", "Almaty", "IATA / Air Astana"),
    ("KAZ", "industrial_freezone", "Khorgos Eastern Gate Special Economic Zone", "Khorgos", "KTZ / SEZ Khorgos"),

    ("UZB", "sovereign_finance", "Central Bank of Uzbekistan", "Tashkent", "CBU / IMF"),
    ("UZB", "sovereign_finance", "Fund for Reconstruction and Development of Uzbekistan (UFRD)", "Tashkent", "UFRD / IFSWF"),
    ("UZB", "mining_minerals", "Navoi Mining and Metallurgical Company (NMMC)", "Navoi", "NMMC / USGS"),
    ("UZB", "mining_minerals", "Almalyk Mining and Metallurgical Complex (AMMC)", "Almalyk", "AMMC / USGS"),
    ("UZB", "energy_oil_gas", "Uzbekneftegaz", "Tashkent", "Uzbekneftegaz"),
    ("UZB", "aviation_rail", "Uzbekistan Airways", "Tashkent", "IATA / Uzbekistan Airways"),
    ("UZB", "aviation_rail", "Uzbekistan Railways (O'zbekiston Temir Yo'llari)", "Tashkent", "UIC / UTY"),
    ("UZB", "industrial_freezone", "Navoi Free Economic Zone", "Navoi", "Uzbekistan Ministry of Investments"),

    ("TKM", "sovereign_finance", "Central Bank of Turkmenistan", "Ashgabat", "CBT / IMF"),
    ("TKM", "energy_oil_gas", "Turkmengaz", "Ashgabat", "Turkmengaz / BP Statistical Review"),
    ("TKM", "energy_oil_gas", "Turkmennebit", "Balkanabat", "Turkmennebit"),
    ("TKM", "port_maritime", "Turkmenbashi International Seaport", "Turkmenbashi", "UNCTAD / Port of Turkmenbashi"),
    ("TKM", "aviation_rail", "Turkmenistan Airlines", "Ashgabat", "IATA / Turkmenistan Airlines"),
    ("TKM", "aviation_rail", "Turkmendemiryollary (Turkmen Railways)", "Ashgabat", "UIC / OSJD"),

    ("TJK", "sovereign_finance", "National Bank of Tajikistan", "Dushanbe", "NBT / IMF"),
    ("TJK", "mining_minerals", "TALCO (Tajik Aluminium Company)", "Tursunzoda", "TALCO / USGS"),
    ("TJK", "energy_oil_gas", "Barki Tojik (Rogun & Nurek Hydropower)", "Dushanbe", "World Bank / Barki Tojik"),
    ("TJK", "aviation_rail", "Somon Air", "Dushanbe", "IATA / Somon Air"),
    ("TJK", "aviation_rail", "Tajik Railways (Rohi Ohani Tojikiston)", "Dushanbe", "OSJD / UIC"),

    ("KGZ", "sovereign_finance", "National Bank of the Kyrgyz Republic", "Bishkek", "NBKR / IMF"),
    ("KGZ", "mining_minerals", "Kumtor Gold Company", "Bishkek", "Kyrgyzaltyn / USGS"),
    ("KGZ", "mining_minerals", "Kyrgyzaltyn", "Bishkek", "EITI Kyrgyz Republic"),
    ("KGZ", "aviation_rail", "Kyrgyz Temir Jolu (Kyrgyz Railways)", "Bishkek", "OSJD / UIC"),
    ("KGZ", "industrial_freezone", "Bishkek Free Economic Zone", "Bishkek", "FEZ Bishkek"),

    # =========================================================================
    # SOUTH ASIA (IND, PAK, BGD, LKA, NPL, BTN, MDV, AFG)
    # =========================================================================
    # INDIA (IND)
    ("IND", "sovereign_finance", "Reserve Bank of India (RBI)", "Mumbai", "RBI / IMF"),
    ("IND", "sovereign_finance", "National Investment and Infrastructure Fund (NIIF)", "Mumbai", "NIIF / IFSWF"),
    ("IND", "port_maritime", "Adani Ports and Special Economic Zone (Mundra)", "Ahmedabad", "APSEZ / NSE India"),
    ("IND", "port_maritime", "Jawaharlal Nehru Port Authority (JNPA)", "Navi Mumbai", "Ministry of Ports India"),
    ("IND", "port_maritime", "Chennai Port Authority", "Chennai", "Ministry of Ports India"),
    ("IND", "energy_oil_gas", "Oil and Natural Gas Corporation (ONGC)", "New Delhi", "ONGC / NSE India"),
    ("IND", "energy_oil_gas", "Indian Oil Corporation (IOCL)", "New Delhi", "IOCL / NSE India"),
    ("IND", "energy_oil_gas", "Reliance Industries (Jamnagar Refining)", "Mumbai", "Reliance / NSE India"),
    ("IND", "energy_oil_gas", "NTPC Limited", "New Delhi", "NTPC / NSE India"),
    ("IND", "mining_minerals", "Coal India Limited", "Kolkata", "Coal India / USGS"),
    ("IND", "mining_minerals", "NMDC Limited", "Hyderabad", "NMDC / Ministry of Steel India"),
    ("IND", "aviation_rail", "Indian Railways", "New Delhi", "Ministry of Railways India / UIC"),
    ("IND", "aviation_rail", "Air India", "Gurugram", "IATA / Tata Group"),
    ("IND", "aviation_rail", "IndiGo (InterGlobe Aviation)", "Gurugram", "IATA / NSE India"),
    ("IND", "industrial_freezone", "GIFT City (Gujarat International Finance Tec-City)", "Gandhinagar", "IFSCA India"),

    # PAKISTAN (PAK)
    ("PAK", "sovereign_finance", "State Bank of Pakistan", "Karachi", "SBP / IMF"),
    ("PAK", "port_maritime", "Karachi Port Trust", "Karachi", "KPT / UNCTAD"),
    ("PAK", "port_maritime", "Port Qasim Authority", "Karachi", "PQA / UNCTAD"),
    ("PAK", "port_maritime", "Gwadar Port Authority", "Gwadar", "GPA / CPEC"),
    ("PAK", "energy_oil_gas", "Oil and Gas Development Company Limited (OGDCL)", "Islamabad", "OGDCL / PSX"),
    ("PAK", "energy_oil_gas", "Pakistan State Oil (PSO)", "Karachi", "PSO / PSX"),
    ("PAK", "mining_minerals", "Reko Diq Mining Company (Barrick / Balochistan)", "Quetta", "Barrick Gold / Pakistan Ministry of Energy"),
    ("PAK", "aviation_rail", "Pakistan International Airlines (PIA)", "Karachi", "IATA / PIA"),
    ("PAK", "aviation_rail", "Pakistan Railways", "Lahore", "Pakistan Railways / UIC"),
    ("PAK", "industrial_freezone", "Gwadar Free Zone", "Gwadar", "COPHC / CPEC"),

    # BANGLADESH (BGD)
    ("BGD", "sovereign_finance", "Bangladesh Bank", "Dhaka", "Bangladesh Bank / IMF"),
    ("BGD", "port_maritime", "Chittagong Port Authority", "Chattogram", "CPA / UNCTAD"),
    ("BGD", "port_maritime", "Mongla Port Authority", "Mongla", "MPA / UNCTAD"),
    ("BGD", "energy_oil_gas", "Petrobangla", "Dhaka", "Petrobangla"),
    ("BGD", "aviation_rail", "Biman Bangladesh Airlines", "Dhaka", "IATA / Biman"),
    ("BGD", "industrial_freezone", "Bangladesh Export Processing Zones Authority (BEPZA)", "Dhaka", "BEPZA"),

    # SRI LANKA (LKA)
    ("LKA", "sovereign_finance", "Central Bank of Sri Lanka", "Colombo", "CBSL / IMF"),
    ("LKA", "port_maritime", "Sri Lanka Ports Authority (Port of Colombo)", "Colombo", "SLPA / UNCTAD"),
    ("LKA", "port_maritime", "Hambantota International Port Group", "Hambantota", "HIPG / China Merchants"),
    ("LKA", "aviation_rail", "SriLankan Airlines", "Colombo", "IATA / SriLankan"),
    ("LKA", "industrial_freezone", "Port City Colombo Special Economic Zone", "Colombo", "Colombo Port City Economic Commission"),

    # NEPAL (NPL)
    ("NPL", "sovereign_finance", "Nepal Rastra Bank", "Kathmandu", "NRB / IMF"),
    ("NPL", "energy_oil_gas", "Nepal Electricity Authority", "Kathmandu", "NEA"),
    ("NPL", "aviation_rail", "Nepal Airlines Corporation", "Kathmandu", "IATA / Nepal Airlines"),

    # BHUTAN (BTN)
    ("BTN", "sovereign_finance", "Royal Monetary Authority of Bhutan", "Thimphu", "RMA / IMF"),
    ("BTN", "sovereign_finance", "Druk Holding and Investments (DHI)", "Thimphu", "DHI Bhutan"),
    ("BTN", "energy_oil_gas", "Druk Green Power Corporation", "Thimphu", "DGPC / DHI"),
    ("BTN", "aviation_rail", "Drukair (Royal Bhutan Airlines)", "Paro", "IATA / Drukair"),

    # MALDIVES (MDV)
    ("MDV", "sovereign_finance", "Maldives Monetary Authority", "Malé", "MMA / IMF"),
    ("MDV", "port_maritime", "Maldives Ports Limited", "Malé", "MPL / UNCTAD"),
    ("MDV", "aviation_rail", "Maldivian (Island Aviation Services)", "Malé", "IATA / Maldivian"),

    # AFGHANISTAN (AFG)
    ("AFG", "sovereign_finance", "Da Afghanistan Bank", "Kabul", "DAB / World Bank"),
    ("AFG", "aviation_rail", "Ariana Afghan Airlines", "Kabul", "IATA / Ariana"),
    ("AFG", "aviation_rail", "Afghanistan Railway Authority (Hairatan & Khaf-Herat)", "Kabul", "OSJD / UIC"),
    ("AFG", "mining_minerals", "Mes Aynak Copper Consortium (MCC-JCL)", "Logar", "USGS / Afghanistan Mining"),

    # =========================================================================
    # EAST & SOUTHEAST ASIA (CHN, JPN, KOR, PRK, TWN, MNG, MMR, THA, LAO, KHM, VNM, MYS, SGP, IDN, PHL, BRN, TLS)
    # =========================================================================
    # CHINA (CHN)
    ("CHN", "sovereign_finance", "People's Bank of China (PBOC)", "Beijing", "PBOC / IMF"),
    ("CHN", "sovereign_finance", "China Investment Corporation (CIC)", "Beijing", "CIC / IFSWF"),
    ("CHN", "sovereign_finance", "China Development Bank", "Beijing", "CDB"),
    ("CHN", "sovereign_finance", "Export-Import Bank of China (China Exim Bank)", "Beijing", "China Exim Bank"),
    ("CHN", "sovereign_finance", "Silk Road Fund", "Beijing", "Silk Road Fund"),
    ("CHN", "port_maritime", "COSCO Shipping Corporation", "Shanghai", "COSCO / UNCTAD"),
    ("CHN", "port_maritime", "Shanghai International Port Group (SIPG)", "Shanghai", "SIPG / SSE"),
    ("CHN", "port_maritime", "Ningbo Zhoushan Port Group", "Ningbo", "UNCTAD / SSE"),
    ("CHN", "port_maritime", "China Merchants Port Holdings", "Shenzhen", "HKEX / CMPort"),
    ("CHN", "energy_oil_gas", "China National Petroleum Corporation (CNPC / PetroChina)", "Beijing", "CNPC / Fortune Global 500"),
    ("CHN", "energy_oil_gas", "Sinopec (China Petroleum & Chemical Corporation)", "Beijing", "Sinopec / HKEX"),
    ("CHN", "energy_oil_gas", "CNOOC (China National Offshore Oil Corporation)", "Beijing", "CNOOC / HKEX"),
    ("CHN", "energy_oil_gas", "State Grid Corporation of China", "Beijing", "State Grid / Fortune Global 500"),
    ("CHN", "mining_minerals", "Zijin Mining Group", "Shanghang", "Zijin / HKEX"),
    ("CHN", "mining_minerals", "China Minmetals Corporation", "Beijing", "China Minmetals / USGS"),
    ("CHN", "mining_minerals", "China Rare Earth Group", "Ganzhou", "SASAC / USGS"),
    ("CHN", "aviation_rail", "China State Railway Group (CR)", "Beijing", "China Railway / UIC"),
    ("CHN", "aviation_rail", "Air China", "Beijing", "IATA / HKEX"),
    ("CHN", "industrial_freezone", "China (Shanghai) Pilot Free Trade Zone", "Shanghai", "MOFCOM China"),
    ("CHN", "industrial_freezone", "Hainan Free Trade Port", "Haikou", "Hainan FTP Administration"),

    # MONGOLIA (MNG)
    ("MNG", "sovereign_finance", "Bank of Mongolia", "Ulaanbaatar", "Bank of Mongolia / IMF"),
    ("MNG", "sovereign_finance", "Future Heritage Fund of Mongolia", "Ulaanbaatar", "Ministry of Finance Mongolia / IFSWF"),
    ("MNG", "mining_minerals", "Oyu Tolgoi LLC (Rio Tinto / Erdenes Oyu Tolgoi)", "Ulaanbaatar", "Rio Tinto / EITI Mongolia"),
    ("MNG", "mining_minerals", "Erdenet Mining Corporation", "Erdenet", "Erdenet / USGS"),
    ("MNG", "mining_minerals", "Erdenes Tavan Tolgoi", "Ulaanbaatar", "EITI Mongolia"),
    ("MNG", "aviation_rail", "Ulaanbaatar Railway (UBTZ)", "Ulaanbaatar", "OSJD / UBTZ"),
    ("MNG", "aviation_rail", "MIAT Mongolian Airlines", "Ulaanbaatar", "IATA / MIAT"),
    ("MNG", "industrial_freezone", "Zamyn-Uud Free Economic Zone", "Zamyn-Uud", "Mongolia Free Zone Administration"),

    # JAPAN (JPN)
    ("JPN", "sovereign_finance", "Bank of Japan (BOJ)", "Tokyo", "BOJ / IMF"),
    ("JPN", "sovereign_finance", "Government Pension Investment Fund (GPIF)", "Tokyo", "GPIF Japan"),
    ("JPN", "sovereign_finance", "Japan Bank for International Cooperation (JBIC)", "Tokyo", "JBIC"),
    ("JPN", "port_maritime", "Nippon Yusen Kaisha (NYK Line)", "Tokyo", "NYK / TSE"),
    ("JPN", "port_maritime", "Mitsui O.S.K. Lines (MOL)", "Tokyo", "MOL / TSE"),
    ("JPN", "port_maritime", "Port of Tokyo", "Tokyo", "Tokyo Metropolitan Government / UNCTAD"),
    ("JPN", "energy_oil_gas", "INPEX Corporation", "Tokyo", "INPEX / TSE"),
    ("JPN", "energy_oil_gas", "JERA Co., Inc.", "Tokyo", "JERA"),
    ("JPN", "aviation_rail", "East Japan Railway Company (JR East)", "Tokyo", "JR East / TSE"),
    ("JPN", "aviation_rail", "All Nippon Airways (ANA)", "Tokyo", "IATA / ANA"),

    # SOUTH KOREA (KOR)
    ("KOR", "sovereign_finance", "Bank of Korea (BOK)", "Seoul", "BOK / IMF"),
    ("KOR", "sovereign_finance", "Korea Investment Corporation (KIC)", "Seoul", "KIC / IFSWF"),
    ("KOR", "port_maritime", "Busan Port Authority", "Busan", "BPA / UNCTAD"),
    ("KOR", "port_maritime", "HMM (Hyundai Merchant Marine)", "Seoul", "HMM / KRX"),
    ("KOR", "energy_oil_gas", "Korea Gas Corporation (KOGAS)", "Daegu", "KOGAS / KRX"),
    ("KOR", "energy_oil_gas", "Korea Electric Power Corporation (KEPCO)", "Naju", "KEPCO / NYSE"),
    ("KOR", "aviation_rail", "Korean Air", "Seoul", "IATA / KRX"),
    ("KOR", "aviation_rail", "Korea Railroad Corporation (KORAIL)", "Daejeon", "KORAIL / UIC"),
    ("KOR", "industrial_freezone", "Incheon Free Economic Zone (IFEZ)", "Incheon", "IFEZ Authority"),

    # TAIWAN (TWN)
    ("TWN", "sovereign_finance", "Central Bank of the Republic of China (Taiwan)", "Taipei", "CBC Taiwan"),
    ("TWN", "port_maritime", "Evergreen Marine Corporation", "Taoyuan", "Evergreen / TWSE"),
    ("TWN", "port_maritime", "Taiwan International Ports Corporation (Kaohsiung)", "Kaohsiung", "TIPC / UNCTAD"),
    ("TWN", "industrial_freezone", "Hsinchu Science Park (TSMC Hub)", "Hsinchu", "NSTC Taiwan"),
    ("TWN", "aviation_rail", "EVA Air", "Taoyuan", "IATA / TWSE"),

    # NORTH KOREA (PRK)
    ("PRK", "sovereign_finance", "Central Bank of the Democratic People's Republic of Korea", "Pyongyang", "UN / BIS Reference"),
    ("PRK", "port_maritime", "Nampo Port", "Nampo", "UNCTAD Maritime Profile"),
    ("PRK", "industrial_freezone", "Rason Special Economic Zone", "Rason", "UNCTAD / Korea Trade Reference"),

    # MYANMAR (MMR)
    ("MMR", "sovereign_finance", "Central Bank of Myanmar", "Naypyidaw", "CBM / IMF"),
    ("MMR", "port_maritime", "Myanma Port Authority (Yangon & Thilawa)", "Yangon", "MPA / UNCTAD"),
    ("MMR", "industrial_freezone", "Thilawa Special Economic Zone", "Yangon", "MJTD / Thilawa SEZ"),
    ("MMR", "industrial_freezone", "Kyaukphyu Special Economic Zone", "Kyaukphyu", "Kyaukphyu SEZ Management Committee"),
    ("MMR", "energy_oil_gas", "Myanma Oil and Gas Enterprise (MOGE)", "Naypyidaw", "EITI Myanmar"),
    ("MMR", "aviation_rail", "Myanma Railways", "Naypyidaw", "UIC / Myanma Railways"),
    ("MMR", "aviation_rail", "Myanmar National Airlines", "Yangon", "IATA / MNA"),

    # THAILAND (THA)
    ("THA", "sovereign_finance", "Bank of Thailand", "Bangkok", "BOT / IMF"),
    ("THA", "port_maritime", "Port Authority of Thailand (Laem Chabang & Bangkok)", "Bangkok", "PAT / UNCTAD"),
    ("THA", "energy_oil_gas", "PTT Public Company Limited", "Bangkok", "PTT / SET"),
    ("THA", "energy_oil_gas", "PTTEP (PTT Exploration and Production)", "Bangkok", "PTTEP / SET"),
    ("THA", "industrial_freezone", "Eastern Economic Corridor (EEC) Office", "Bangkok", "EEC Thailand"),
    ("THA", "aviation_rail", "Thai Airways International", "Bangkok", "IATA / SET"),
    ("THA", "aviation_rail", "State Railway of Thailand", "Bangkok", "SRT / UIC"),

    # LAOS (LAO)
    ("LAO", "sovereign_finance", "Bank of the Lao P.D.R.", "Vientiane", "BOL / IMF"),
    ("LAO", "aviation_rail", "Laos-China Railway Company (LCRC)", "Vientiane", "LCRC / Ministry of Public Works Laos"),
    ("LAO", "energy_oil_gas", "Électricité du Laos (EDL)", "Vientiane", "EDL"),
    ("LAO", "mining_minerals", "Phu Bia Mining (PanAust)", "Vientiane", "USGS / Laos Ministry of Energy & Mines"),
    ("LAO", "industrial_freezone", "Savan-Seno Special Economic Zone", "Savannakhet", "SEZO Laos"),
    ("LAO", "aviation_rail", "Lao Airlines", "Vientiane", "IATA / Lao Airlines"),

    # CAMBODIA (KHM)
    ("KHM", "sovereign_finance", "National Bank of Cambodia", "Phnom Penh", "NBC / IMF"),
    ("KHM", "port_maritime", "Sihanoukville Autonomous Port (PAS)", "Sihanoukville", "PAS / CSX"),
    ("KHM", "port_maritime", "Phnom Penh Autonomous Port (PPAP)", "Phnom Penh", "PPAP / CSX"),
    ("KHM", "industrial_freezone", "Sihanoukville Special Economic Zone (SSEZ)", "Sihanoukville", "CDC Cambodia"),
    ("KHM", "industrial_freezone", "Phnom Penh Special Economic Zone (Royal Group PPSEZ)", "Phnom Penh", "CSX / PPSEZ"),
    ("KHM", "aviation_rail", "Royal Railway Cambodia", "Phnom Penh", "Royal Group / Cambodia MPWT"),

    # VIETNAM (VNM)
    ("VNM", "sovereign_finance", "State Bank of Vietnam", "Hanoi", "SBV / IMF"),
    ("VNM", "sovereign_finance", "State Capital Investment Corporation (SCIC)", "Hanoi", "SCIC / IFSWF"),
    ("VNM", "port_maritime", "Saigon Newport Corporation (Cat Lai & Cai Mep)", "Ho Chi Minh City", "SNP / UNCTAD"),
    ("VNM", "port_maritime", "Port of Hai Phong", "Hai Phong", "UNCTAD / VIMC"),
    ("VNM", "energy_oil_gas", "Petrovietnam (Vietnam Oil and Gas Group)", "Hanoi", "Petrovietnam"),
    ("VNM", "mining_minerals", "Vinacomin (Vietnam National Coal and Mineral Industries)", "Hanoi", "Vinacomin / USGS"),
    ("VNM", "aviation_rail", "Vietnam Airlines", "Hanoi", "IATA / HOSE"),
    ("VNM", "aviation_rail", "Vietnam Railways", "Hanoi", "VNR / UIC"),

    # MALAYSIA (MYS)
    ("MYS", "sovereign_finance", "Bank Negara Malaysia", "Kuala Lumpur", "BNM / IMF"),
    ("MYS", "sovereign_finance", "Khazanah Nasional Berhad", "Kuala Lumpur", "Khazanah / IFSWF"),
    ("MYS", "energy_oil_gas", "PETRONAS (Petroliam Nasional Berhad)", "Kuala Lumpur", "PETRONAS"),
    ("MYS", "port_maritime", "Port Klang Authority (Westports & Northport)", "Port Klang", "PKA / UNCTAD"),
    ("MYS", "port_maritime", "Port of Tanjung Pelepas (PTP)", "Johor Bahru", "PTP / MMC Group"),
    ("MYS", "aviation_rail", "Malaysia Airlines", "Kuala Lumpur", "IATA / MAG"),
    ("MYS", "industrial_freezone", "Iskandar Regional Development Authority", "Johor Bahru", "IRDA Malaysia"),

    # SINGAPORE (SGP)
    ("SGP", "sovereign_finance", "Monetary Authority of Singapore (MAS)", "Singapore", "MAS / IMF"),
    ("SGP", "sovereign_finance", "GIC Private Limited", "Singapore", "GIC / IFSWF"),
    ("SGP", "sovereign_finance", "Temasek Holdings", "Singapore", "Temasek / IFSWF"),
    ("SGP", "port_maritime", "PSA International (Port of Singapore)", "Singapore", "PSA / UNCTAD"),
    ("SGP", "port_maritime", "Maritime and Port Authority of Singapore (MPA)", "Singapore", "MPA Singapore"),
    ("SGP", "aviation_rail", "Singapore Airlines", "Singapore", "IATA / SGX"),
    ("SGP", "industrial_freezone", "JTC Corporation (Jurong Island)", "Singapore", "JTC Singapore"),

    # INDONESIA (IDN)
    ("IDN", "sovereign_finance", "Bank Indonesia", "Jakarta", "Bank Indonesia / IMF"),
    ("IDN", "sovereign_finance", "Indonesia Investment Authority (INA)", "Jakarta", "INA / IFSWF"),
    ("IDN", "energy_oil_gas", "Pertamina", "Jakarta", "Pertamina"),
    ("IDN", "port_maritime", "Pelindo (PT Pelabuhan Indonesia — Tanjung Priok)", "Jakarta", "Pelindo / UNCTAD"),
    ("IDN", "mining_minerals", "MIND ID (Mining Industry Indonesia)", "Jakarta", "MIND ID / BUMN"),
    ("IDN", "mining_minerals", "PT Freeport Indonesia (Grasberg)", "Jakarta", "Freeport / MIND ID"),
    ("IDN", "industrial_freezone", "Indonesia Morowali Industrial Park (IMIP)", "Morowali", "IMIP / Ministry of Industry Indonesia"),
    ("IDN", "aviation_rail", "Garuda Indonesia", "Tangerang", "IATA / IDX"),

    # PHILIPPINES (PHL)
    ("PHL", "sovereign_finance", "Bangko Sentral ng Pilipinas (BSP)", "Manila", "BSP / IMF"),
    ("PHL", "sovereign_finance", "Maharlika Investment Corporation", "Manila", "Department of Finance Philippines"),
    ("PHL", "port_maritime", "International Container Terminal Services, Inc. (ICTSI)", "Manila", "ICTSI / PSE"),
    ("PHL", "port_maritime", "Philippine Ports Authority", "Manila", "PPA / UNCTAD"),
    ("PHL", "industrial_freezone", "Philippine Economic Zone Authority (PEZA)", "Pasay", "PEZA"),
    ("PHL", "aviation_rail", "Philippine Airlines", "Pasay", "IATA / PAL"),

    # BRUNEI (BRN)
    ("BRN", "sovereign_finance", "Brunei Darussalam Central Bank (BDCB)", "Bandar Seri Begawan", "BDCB / IMF"),
    ("BRN", "sovereign_finance", "Brunei Investment Agency (BIA)", "Bandar Seri Begawan", "BIA / IFSWF"),
    ("BRN", "energy_oil_gas", "Brunei Shell Petroleum", "Seria", "BSP / Brunei Ministry of Energy"),
    ("BRN", "port_maritime", "Muara Port Company", "Muara", "MPC / UNCTAD"),

    # TIMOR-LESTE (TLS)
    ("TLS", "sovereign_finance", "Central Bank of Timor-Leste", "Dili", "BCTL / IMF"),
    ("TLS", "sovereign_finance", "Petroleum Fund of Timor-Leste", "Dili", "BCTL / IFSWF"),
    ("TLS", "energy_oil_gas", "Timor Gap E.P.", "Dili", "Timor Gap / EITI"),
    ("TLS", "port_maritime", "Tibar Bay Port (Bolloré / AGL Timor-Leste)", "Tibar", "APORTIL / UNCTAD"),

    # =========================================================================
    # EUROPE (44 Sovereign States)
    # =========================================================================
    # RUSSIA (RUS)
    ("RUS", "sovereign_finance", "Central Bank of the Russian Federation", "Moscow", "CBR / IMF"),
    ("RUS", "sovereign_finance", "Russian Direct Investment Fund (RDIF)", "Moscow", "RDIF"),
    ("RUS", "energy_oil_gas", "Gazprom", "Saint Petersburg", "Gazprom / MOEX"),
    ("RUS", "energy_oil_gas", "Rosneft", "Moscow", "Rosneft / MOEX"),
    ("RUS", "energy_oil_gas", "Novatek (Yamal LNG)", "Tarko-Sale", "Novatek / MOEX"),
    ("RUS", "energy_oil_gas", "Rosatom State Atomic Energy Corporation", "Moscow", "Rosatom / IAEA"),
    ("RUS", "mining_minerals", "Nornickel (MMC Norilsk Nickel)", "Moscow", "Nornickel / USGS"),
    ("RUS", "mining_minerals", "ALROSA", "Mirny", "ALROSA / USGS"),
    ("RUS", "mining_minerals", "Rusal", "Moscow", "Rusal / HKEX"),
    ("RUS", "port_maritime", "Novorossiysk Commercial Sea Port (NCSP)", "Novorossiysk", "NCSP / UNCTAD"),
    ("RUS", "port_maritime", "Port of Vladivostok (FESCO)", "Vladivostok", "FESCO / UNCTAD"),
    ("RUS", "aviation_rail", "Russian Railways (RZD)", "Moscow", "RZD / UIC"),
    ("RUS", "aviation_rail", "Aeroflot", "Moscow", "IATA / MOEX"),

    # UKRAINE (UKR)
    ("UKR", "sovereign_finance", "National Bank of Ukraine", "Kyiv", "NBU / IMF"),
    ("UKR", "port_maritime", "Ukrainian Sea Ports Authority (Odesa, Chornomorsk, Pivdennyi)", "Odesa", "USPA / UNCTAD"),
    ("UKR", "energy_oil_gas", "Naftogaz of Ukraine", "Kyiv", "Naftogaz"),
    ("UKR", "energy_oil_gas", "Energoatom", "Kyiv", "Energoatom / IAEA"),
    ("UKR", "mining_minerals", "Metinvest Group", "Kyiv", "Metinvest / USGS"),
    ("UKR", "aviation_rail", "Ukrainian Railways (Ukrzaliznytsia)", "Kyiv", "UZ / UIC"),

    # BELARUS (BLR)
    ("BLR", "sovereign_finance", "National Bank of the Republic of Belarus", "Minsk", "NBRB / IMF"),
    ("BLR", "mining_minerals", "Belaruskali", "Salihorsk", "USGS Minerals Yearbook"),
    ("BLR", "aviation_rail", "Belarusian Railway (BCh)", "Minsk", "BCh / OSJD"),
    ("BLR", "industrial_freezone", "Great Stone Industrial Park", "Minsk", "China-Belarus Industrial Park"),

    # POLAND (POL)
    ("POL", "sovereign_finance", "National Bank of Poland (NBP)", "Warsaw", "NBP / IMF"),
    ("POL", "port_maritime", "Port of Gdańsk Authority", "Gdańsk", "Port of Gdańsk / UNCTAD"),
    ("POL", "energy_oil_gas", "ORLEN S.A.", "Płock", "ORLEN / WSE"),
    ("POL", "mining_minerals", "KGHM Polska Miedź", "Lubin", "KGHM / WSE / USGS"),
    ("POL", "aviation_rail", "PKP (Polish State Railways)", "Warsaw", "PKP / UIC"),
    ("POL", "aviation_rail", "LOT Polish Airlines", "Warsaw", "IATA / LOT"),

    # GERMANY (DEU)
    ("DEU", "sovereign_finance", "Deutsche Bundesbank", "Frankfurt", "Bundesbank / ECB"),
    ("DEU", "sovereign_finance", "KfW Development Bank", "Frankfurt", "KfW"),
    ("DEU", "port_maritime", "Port of Hamburg (HHLA)", "Hamburg", "HHLA / UNCTAD"),
    ("DEU", "port_maritime", "Hapag-Lloyd", "Hamburg", "Hapag-Lloyd / XETRA"),
    ("DEU", "aviation_rail", "Deutsche Bahn (DB)", "Berlin", "DB / UIC"),
    ("DEU", "aviation_rail", "Lufthansa Group", "Cologne", "IATA / XETRA"),
    ("DEU", "energy_oil_gas", "RWE AG", "Essen", "RWE / DAX"),
    ("DEU", "industrial_freezone", "BASF Ludwigshafen Verbund", "Ludwigshafen", "BASF / DAX"),

    # FRANCE (FRA)
    ("FRA", "sovereign_finance", "Banque de France", "Paris", "Banque de France / ECB"),
    ("FRA", "sovereign_finance", "Caisse des Dépôts et Consignations (CDC)", "Paris", "CDC / IFSWF"),
    ("FRA", "port_maritime", "CMA CGM Group", "Marseille", "CMA CGM / UNCTAD"),
    ("FRA", "port_maritime", "HAROPA Port (Le Havre, Rouen, Paris)", "Le Havre", "HAROPA / UNCTAD"),
    ("FRA", "energy_oil_gas", "TotalEnergies", "Courbevoie", "TotalEnergies / Euronext"),
    ("FRA", "energy_oil_gas", "Électricité de France (EDF)", "Paris", "EDF"),
    ("FRA", "mining_minerals", "Eramet", "Paris", "Eramet / Euronext"),
    ("FRA", "aviation_rail", "SNCF (Société Nationale des Chemins de Fer Français)", "Saint-Denis", "SNCF / UIC"),
    ("FRA", "aviation_rail", "Air France-KLM", "Tremblay-en-France", "IATA / Euronext"),

    # UNITED KINGDOM (GBR)
    ("GBR", "sovereign_finance", "Bank of England", "London", "Bank of England / IMF"),
    ("GBR", "sovereign_finance", "British International Investment (BII)", "London", "BII"),
    ("GBR", "energy_oil_gas", "Shell plc", "London", "Shell / LSE"),
    ("GBR", "energy_oil_gas", "BP plc", "London", "BP / LSE"),
    ("GBR", "mining_minerals", "Rio Tinto Group", "London", "Rio Tinto / LSE"),
    ("GBR", "mining_minerals", "Anglo American plc", "London", "Anglo American / LSE"),
    ("GBR", "port_maritime", "Port of Felixstowe", "Felixstowe", "Hutchison Ports / UNCTAD"),
    ("GBR", "port_maritime", "DP World London Gateway", "Stanford-le-Hope", "DP World"),
    ("GBR", "aviation_rail", "British Airways (IAG)", "London", "IATA / LSE"),
    ("GBR", "aviation_rail", "Network Rail", "London", "Network Rail / UIC"),

    # IRELAND (IRL)
    ("IRL", "sovereign_finance", "Central Bank of Ireland", "Dublin", "Central Bank of Ireland / ECB"),
    ("IRL", "sovereign_finance", "Ireland Strategic Investment Fund (ISIF)", "Dublin", "ISIF / IFSWF"),
    ("IRL", "port_maritime", "Dublin Port Company", "Dublin", "Dublin Port / UNCTAD"),
    ("IRL", "aviation_rail", "Ryanair Holdings", "Swords", "IATA / Euronext Dublin"),
    ("IRL", "industrial_freezone", "Shannon Free Zone", "Shannon", "Shannon Commercial Properties"),

    # SPAIN (ESP)
    ("ESP", "sovereign_finance", "Banco de España", "Madrid", "Banco de España / ECB"),
    ("ESP", "port_maritime", "Port of Algeciras Bay Authority", "Algeciras", "APBA / UNCTAD"),
    ("ESP", "port_maritime", "Port of Valencia (Valenciaport)", "Valencia", "APV / UNCTAD"),
    ("ESP", "energy_oil_gas", "Iberdrola", "Bilbao", "Iberdrola / BME"),
    ("ESP", "energy_oil_gas", "Repsol", "Madrid", "Repsol / BME"),
    ("ESP", "aviation_rail", "Renfe Operadora", "Madrid", "Renfe / UIC"),

    # PORTUGAL (PRT)
    ("PRT", "sovereign_finance", "Banco de Portugal", "Lisbon", "Banco de Portugal / ECB"),
    ("PRT", "port_maritime", "Port of Sines (APS)", "Sines", "APS / UNCTAD"),
    ("PRT", "energy_oil_gas", "Galp Energia", "Lisbon", "Galp / Euronext Lisbon"),
    ("PRT", "aviation_rail", "TAP Air Portugal", "Lisbon", "IATA / TAP"),

    # ITALY (ITA)
    ("ITA", "sovereign_finance", "Banca d'Italia", "Rome", "Banca d'Italia / ECB"),
    ("ITA", "sovereign_finance", "Cassa Depositi e Prestiti (CDP)", "Rome", "CDP / IFSWF"),
    ("ITA", "energy_oil_gas", "Eni S.p.A.", "Rome", "Eni / Borsa Italiana"),
    ("ITA", "energy_oil_gas", "Enel S.p.A.", "Rome", "Enel / Borsa Italiana"),
    ("ITA", "port_maritime", "Port of Trieste (Autorità di Sistema Portuale)", "Trieste", "Port of Trieste / UNCTAD"),
    ("ITA", "port_maritime", "Ports of Genoa (Western Ligurian Sea Port Authority)", "Genoa", "Ports of Genoa / UNCTAD"),
    ("ITA", "aviation_rail", "Ferrovie dello Stato Italiane (FS)", "Rome", "FS / UIC"),

    # SWITZERLAND (CHE)
    ("CHE", "sovereign_finance", "Swiss National Bank (SNB)", "Zurich", "SNB / IMF"),
    ("CHE", "port_maritime", "Mediterranean Shipping Company (MSC)", "Geneva", "MSC / UNCTAD"),
    ("CHE", "mining_minerals", "Glencore plc", "Baar", "Glencore / LSE"),
    ("CHE", "energy_oil_gas", "Vitol Group", "Geneva", "Vitol"),
    ("CHE", "aviation_rail", "Swiss Federal Railways (SBB CFF FFS)", "Bern", "SBB / UIC"),

    # AUSTRIA (AUT)
    ("AUT", "sovereign_finance", "Oesterreichische Nationalbank (OeNB)", "Vienna", "OeNB / ECB"),
    ("AUT", "energy_oil_gas", "OMV AG", "Vienna", "OMV / Vienna Stock Exchange"),
    ("AUT", "aviation_rail", "ÖBB (Austrian Federal Railways)", "Vienna", "ÖBB / UIC"),

    # NETHERLANDS (NLD)
    ("NLD", "sovereign_finance", "De Nederlandsche Bank (DNB)", "Amsterdam", "DNB / ECB"),
    ("NLD", "port_maritime", "Port of Rotterdam Authority", "Rotterdam", "Port of Rotterdam / UNCTAD"),
    ("NLD", "port_maritime", "APM Terminals", "The Hague", "Maersk / APM Terminals"),
    ("NLD", "aviation_rail", "KLM Royal Dutch Airlines", "Amstelveen", "IATA / Air France-KLM"),
    ("NLD", "aviation_rail", "Nederlandse Spoorwegen (NS)", "Utrecht", "NS / UIC"),
    ("NLD", "industrial_freezone", "ASML Holding (Brainport Eindhoven)", "Veldhoven", "ASML / Euronext"),

    # BELGIUM (BEL)
    ("BEL", "sovereign_finance", "National Bank of Belgium", "Brussels", "NBB / ECB"),
    ("BEL", "port_maritime", "Port of Antwerp-Bruges", "Antwerp", "Port of Antwerp-Bruges / UNCTAD"),
    ("BEL", "mining_minerals", "Umicore", "Brussels", "Umicore / Euronext Brussels"),
    ("BEL", "aviation_rail", "SNCB / NMBS (National Railway Company of Belgium)", "Brussels", "SNCB / UIC"),

    # LUXEMBOURG (LUX)
    ("LUX", "sovereign_finance", "Banque centrale du Luxembourg", "Luxembourg City", "BCL / ECB"),
    ("LUX", "sovereign_finance", "European Investment Bank (EIB)", "Luxembourg City", "EIB"),
    ("LUX", "mining_minerals", "ArcelorMittal", "Luxembourg City", "ArcelorMittal / Euronext"),
    ("LUX", "aviation_rail", "Cargolux Airlines International", "Sandweiler", "IATA / Cargolux"),

    # DENMARK (DNK)
    ("DNK", "sovereign_finance", "Danmarks Nationalbank", "Copenhagen", "Danmarks Nationalbank / IMF"),
    ("DNK", "port_maritime", "A.P. Moller - Maersk", "Copenhagen", "Maersk / Nasdaq Copenhagen"),
    ("DNK", "energy_oil_gas", "Ørsted A/S", "Fredericia", "Ørsted / Nasdaq Copenhagen"),
    ("DNK", "aviation_rail", "DSB (Danish State Railways)", "Taastrup", "DSB / UIC"),

    # NORWAY (NOR)
    ("NOR", "sovereign_finance", "Norges Bank", "Oslo", "Norges Bank / IMF"),
    ("NOR", "sovereign_finance", "Norges Bank Investment Management (GPFG)", "Oslo", "NBIM / IFSWF"),
    ("NOR", "energy_oil_gas", "Equinor ASA", "Stavanger", "Equinor / Oslo Børs"),
    ("NOR", "mining_minerals", "Norsk Hydro ASA", "Oslo", "Norsk Hydro / Oslo Børs"),
    ("NOR", "port_maritime", "Port of Narvik", "Narvik", "Narvik Havn / UNCTAD"),

    # SWEDEN (SWE)
    ("SWE", "sovereign_finance", "Sveriges Riksbank", "Stockholm", "Riksbank / IMF"),
    ("SWE", "mining_minerals", "LKAB (Luossavaara-Kiirunavaara AB)", "Luleå", "LKAB / USGS"),
    ("SWE", "mining_minerals", "Boliden AB", "Stockholm", "Boliden / Nasdaq Stockholm"),
    ("SWE", "port_maritime", "Port of Gothenburg", "Gothenburg", "Port of Gothenburg / UNCTAD"),
    ("SWE", "energy_oil_gas", "Vattenfall AB", "Solna", "Vattenfall"),
    ("SWE", "aviation_rail", "SAS (Scandinavian Airlines)", "Solna", "IATA / SAS"),

    # FINLAND (FIN)
    ("FIN", "sovereign_finance", "Bank of Finland", "Helsinki", "Bank of Finland / ECB"),
    ("FIN", "energy_oil_gas", "Fortum Corporation", "Espoo", "Fortum / Nasdaq Helsinki"),
    ("FIN", "port_maritime", "Port of Helsinki", "Helsinki", "Port of Helsinki / UNCTAD"),
    ("FIN", "aviation_rail", "Finnair", "Vantaa", "IATA / Nasdaq Helsinki"),

    # ICELAND (ISL)
    ("ISL", "sovereign_finance", "Central Bank of Iceland", "Reykjavik", "CBI / IMF"),
    ("ISL", "energy_oil_gas", "Landsvirkjun (National Power Company of Iceland)", "Reykjavik", "Landsvirkjun"),
    ("ISL", "aviation_rail", "Icelandair", "Reykjavik", "IATA / Nasdaq Iceland"),
    ("ISL", "port_maritime", "Faxaflóahafnir (Associated Icelandic Ports)", "Reykjavik", "UNCTAD"),

    # ESTONIA (EST)
    ("EST", "sovereign_finance", "Eesti Pank (Bank of Estonia)", "Tallinn", "Eesti Pank / ECB"),
    ("EST", "port_maritime", "Port of Tallinn (Tallinna Sadam)", "Tallinn", "Tallinna Sadam / Nasdaq Baltic"),
    ("EST", "energy_oil_gas", "Eesti Energia", "Tallinn", "Eesti Energia"),

    # LATVIA (LVA)
    ("LVA", "sovereign_finance", "Latvijas Banka (Bank of Latvia)", "Riga", "Latvijas Banka / ECB"),
    ("LVA", "port_maritime", "Freeport of Riga Authority", "Riga", "Freeport of Riga / UNCTAD"),
    ("LVA", "aviation_rail", "airBaltic", "Riga", "IATA / airBaltic"),
    ("LVA", "aviation_rail", "RB Rail AS (Rail Baltica)", "Riga", "Rail Baltica / EU TEN-T"),

    # LITHUANIA (LTU)
    ("LTU", "sovereign_finance", "Bank of Lithuania", "Vilnius", "Bank of Lithuania / ECB"),
    ("LTU", "port_maritime", "Klaipėda State Seaport Authority", "Klaipėda", "Port of Klaipėda / UNCTAD"),
    ("LTU", "energy_oil_gas", "KN Energies (Klaipėda LNG Terminal)", "Klaipėda", "KN Energies / Nasdaq Baltic"),
    ("LTU", "aviation_rail", "LTG (Lithuanian Railways)", "Vilnius", "LTG / UIC"),

    # CZECHIA (CZE)
    ("CZE", "sovereign_finance", "Czech National Bank (CNB)", "Prague", "CNB / IMF"),
    ("CZE", "energy_oil_gas", "ČEZ Group", "Prague", "ČEZ / Prague Stock Exchange"),
    ("CZE", "aviation_rail", "České dráhy (Czech Railways)", "Prague", "ČD / UIC"),

    # SLOVAKIA (SVK)
    ("SVK", "sovereign_finance", "National Bank of Slovakia", "Bratislava", "NBS / ECB"),
    ("SVK", "energy_oil_gas", "Slovnaft", "Bratislava", "MOL Group / Slovnaft"),
    ("SVK", "aviation_rail", "Železnice Slovenskej republiky (ŽSR)", "Bratislava", "ŽSR / UIC"),

    # HUNGARY (HUN)
    ("HUN", "sovereign_finance", "Magyar Nemzeti Bank (Central Bank of Hungary)", "Budapest", "MNB / IMF"),
    ("HUN", "energy_oil_gas", "MOL Group", "Budapest", "MOL / Budapest Stock Exchange"),
    ("HUN", "aviation_rail", "Wizz Air", "Budapest", "IATA / LSE"),
    ("HUN", "aviation_rail", "MÁV (Hungarian State Railways)", "Budapest", "MÁV / UIC"),

    # ROMANIA (ROU)
    ("ROU", "sovereign_finance", "National Bank of Romania", "Bucharest", "BNR / IMF"),
    ("ROU", "port_maritime", "Port of Constanța", "Constanța", "CN APM Constanța / UNCTAD"),
    ("ROU", "energy_oil_gas", "OMV Petrom", "Bucharest", "OMV Petrom / BVB"),
    ("ROU", "energy_oil_gas", "Romgaz", "Mediaș", "Romgaz / BVB"),

    # BULGARIA (BGR)
    ("BGR", "sovereign_finance", "Bulgarian National Bank", "Sofia", "BNB / IMF"),
    ("BGR", "port_maritime", "Port of Varna", "Varna", "Port of Varna / UNCTAD"),
    ("BGR", "energy_oil_gas", "Bulgarian Energy Holding (BEH)", "Sofia", "BEH"),

    # GREECE (GRC)
    ("GRC", "sovereign_finance", "Bank of Greece", "Athens", "Bank of Greece / ECB"),
    ("GRC", "port_maritime", "Piraeus Port Authority (COSCO)", "Piraeus", "PPA / ATHEX"),
    ("GRC", "port_maritime", "Thessaloniki Port Authority", "Thessaloniki", "ThPA / ATHEX"),
    ("GRC", "energy_oil_gas", "HELLENiQ ENERGY", "Athens", "ATHEX / HELLENiQ"),
    ("GRC", "aviation_rail", "Aegean Airlines", "Athens", "IATA / ATHEX"),

    # CROATIA (HRV)
    ("HRV", "sovereign_finance", "Croatian National Bank", "Zagreb", "HNB / ECB"),
    ("HRV", "port_maritime", "Port of Rijeka Authority", "Rijeka", "Port of Rijeka / UNCTAD"),
    ("HRV", "energy_oil_gas", "INA (Industrija Nafte)", "Zagreb", "INA / ZSE"),
    ("HRV", "energy_oil_gas", "LNG Croatia (Krk Floating Terminal)", "Omišalj", "LNG Croatia"),

    # SLOVENIA (SVN)
    ("SVN", "sovereign_finance", "Bank of Slovenia", "Ljubljana", "Banka Slovenije / ECB"),
    ("SVN", "port_maritime", "Luka Koper (Port of Koper)", "Koper", "Luka Koper / LJSE"),
    ("SVN", "aviation_rail", "Slovenske železnice", "Ljubljana", "SŽ / UIC"),

    # BOSNIA AND HERZEGOVINA (BIH)
    ("BIH", "sovereign_finance", "Central Bank of Bosnia and Herzegovina", "Sarajevo", "CBBH / IMF"),
    ("BIH", "energy_oil_gas", "Elektroprivreda Bosne i Hercegovine", "Sarajevo", "EPBiH"),

    # SERBIA (SRB)
    ("SRB", "sovereign_finance", "National Bank of Serbia", "Belgrade", "NBS / IMF"),
    ("SRB", "energy_oil_gas", "NIS (Naftna Industrija Srbije)", "Novi Sad", "NIS / BELEX"),
    ("SRB", "mining_minerals", "Serbia Zijin Copper (Bor)", "Bor", "Zijin / USGS"),
    ("SRB", "aviation_rail", "Air Serbia", "Belgrade", "IATA / Air Serbia"),

    # MONTENEGRO (MNE)
    ("MNE", "sovereign_finance", "Central Bank of Montenegro", "Podgorica", "CBCG / IMF"),
    ("MNE", "port_maritime", "Port of Bar (Luka Bar)", "Bar", "Luka Bar / UNCTAD"),

    # NORTH MACEDONIA (MKD)
    ("MKD", "sovereign_finance", "National Bank of the Republic of North Macedonia", "Skopje", "NBRNM / IMF"),
    ("MKD", "industrial_freezone", "Directorate for Technological Industrial Development Zones (TIDZ)", "Skopje", "TIDZ North Macedonia"),

    # ALBANIA (ALB)
    ("ALB", "sovereign_finance", "Bank of Albania", "Tirana", "Bank of Albania / IMF"),
    ("ALB", "port_maritime", "Durrës Port Authority", "Durrës", "DPA / UNCTAD"),
    ("ALB", "energy_oil_gas", "Albpetrol", "Patos", "EITI Albania"),

    # KOSOVO (KOS)
    ("KOS", "sovereign_finance", "Central Bank of the Republic of Kosovo", "Pristina", "CBK / IMF"),
    ("KOS", "mining_minerals", "Trepça Mines", "Mitrovica", "USGS Minerals Yearbook"),

    # MOLDOVA (MDA)
    ("MDA", "sovereign_finance", "National Bank of Moldova", "Chișinău", "NBM / IMF"),
    ("MDA", "port_maritime", "Giurgiulești International Free Port", "Giurgiulești", "Danube Logistics / EBRD"),
    ("MDA", "aviation_rail", "Calea Ferată din Moldova (CFM)", "Chișinău", "CFM / UIC"),

    # MALTA (MLT)
    ("MLT", "sovereign_finance", "Central Bank of Malta", "Valletta", "CBM / ECB"),
    ("MLT", "port_maritime", "Malta Freeport Terminals", "Birżebbuġa", "Malta Freeport / UNCTAD"),
    ("MLT", "aviation_rail", "KM Malta Airlines", "Luqa", "IATA / KM Malta"),

    # EUROPEAN MICROSTATES (AND, MCO, SMR, LIE, VAT)
    ("AND", "sovereign_finance", "Andorran Financial Authority (AFA)", "Andorra la Vella", "AFA / IMF"),
    ("MCO", "port_maritime", "Société d'Exploitation des Ports de Monaco (Port Hercule)", "Monaco", "SEPM Monaco"),
    ("SMR", "sovereign_finance", "Central Bank of the Republic of San Marino", "San Marino", "BCSM / IMF"),
    ("LIE", "sovereign_finance", "Liechtensteinische Landesbank (LLB)", "Vaduz", "LLB / SIX"),
    ("VAT", "sovereign_finance", "Institute for the Works of Religion (IOR)", "Vatican City", "IOR Annual Report"),

    # =========================================================================
    # ADDITIONAL HIGH-IMPACT VERIFIED AFRO-EURASIAN ECONOMIC & TRADE ACTORS
    # (Deepening Multi-Sector Coverage across Africa, MENA, Asia, and Europe)
    # =========================================================================
    # Pan-African & Regional Financial/Trade Anchors
    ("EGY", "sovereign_finance", "African Export-Import Bank (Afreximbank)", "Cairo", "Afreximbank"),
    ("CIV", "sovereign_finance", "African Development Bank Group (AfDB)", "Abidjan", "AfDB"),
    ("KEN", "sovereign_finance", "Trade and Development Bank (TDB)", "Nairobi", "TDB Group"),
    ("SAU", "sovereign_finance", "Islamic Development Bank (IsDB)", "Jeddah", "IsDB"),
    ("CHN", "sovereign_finance", "Asian Infrastructure Investment Bank (AIIB)", "Beijing", "AIIB"),
    ("CHN", "sovereign_finance", "New Development Bank (NDB)", "Shanghai", "NDB"),
    ("PHL", "sovereign_finance", "Asian Development Bank (ADB)", "Manila", "ADB"),
    ("GBR", "sovereign_finance", "European Bank for Reconstruction and Development (EBRD)", "London", "EBRD"),
    ("DEU", "sovereign_finance", "European Central Bank (ECB)", "Frankfurt", "ECB"),
    ("CHE", "sovereign_finance", "Bank for International Settlements (BIS)", "Basel", "BIS"),
    ("KAZ", "sovereign_finance", "Eurasian Development Bank (EDB)", "Almaty", "EDB"),
    ("BHR", "sovereign_finance", "Arab Banking Corporation (Bank ABC)", "Manama", "Bank ABC / Bahrain Bourse"),
    ("KWT", "sovereign_finance", "Arab Fund for Economic and Social Development", "Kuwait City", "AFESD"),
    ("ARE", "sovereign_finance", "Arab Monetary Fund", "Abu Dhabi", "AMF"),

    # Additional Red Sea, Horn, & African Strategic Actors
    ("ETH", "mining_minerals", "Ethiopian Mineral Development Share Company", "Addis Ababa", "Ministry of Mines Ethiopia"),
    ("ETH", "energy_oil_gas", "Ethiopian Petroleum Supply Enterprise", "Addis Ababa", "EPSE Ethiopia"),
    ("KEN", "energy_oil_gas", "Kenya Pipeline Company (KPC)", "Nairobi", "KPC"),
    ("KEN", "energy_oil_gas", "Geothermal Development Company (GDC)", "Nakuru", "GDC Kenya"),
    ("TZA", "mining_minerals", "STAMICO (State Mining Corporation Tanzania)", "Dodoma", "STAMICO"),
    ("TZA", "industrial_freezone", "Export Processing Zones Authority (EPZA) Tanzania", "Dar es Salaam", "EPZA Tanzania"),
    ("UGA", "mining_minerals", "Kilembe Mines Limited", "Kasese", "Uganda Ministry of Energy & Mineral Development"),
    ("UGA", "industrial_freezone", "Uganda Free Zones Authority", "Kampala", "UFZA"),
    ("SDN", "mining_minerals", "Sudanese Mineral Resources Company (SMRC)", "Port Sudan", "SMRC"),
    ("EGY", "port_maritime", "Damietta Port Authority", "Damietta", "Ministry of Transport Egypt"),
    ("EGY", "port_maritime", "Port Said Port Authority", "Port Said", "SCZone / UNCTAD"),
    ("EGY", "industrial_freezone", "General Authority for Investment and Free Zones (GAFI)", "Cairo", "GAFI Egypt"),
    ("MAR", "port_maritime", "Port of Casablanca (Marsa Maroc)", "Casablanca", "Marsa Maroc / Casablanca Stock Exchange"),
    ("MAR", "energy_oil_gas", "ONHYM (National Office of Hydrocarbons and Mines)", "Rabat", "ONHYM"),
    ("DZA", "port_maritime", "Port of Oran (EPO)", "Oran", "Ministry of Transport Algeria"),
    ("DZA", "port_maritime", "Port of Béjaïa (EPB)", "Béjaïa", "EPB / UNCTAD"),
    ("LBY", "port_maritime", "Port of Benghazi", "Benghazi", "Libyan Ports Company"),
    ("TUN", "industrial_freezone", "Zarzis Economic Activities Park", "Zarzis", "PAEZ Tunisia"),
    ("NGA", "mining_minerals", "Solid Minerals Development Fund (SMDF)", "Abuja", "Ministry of Solid Minerals Nigeria"),
    ("NGA", "industrial_freezone", "Nigeria Export Processing Zones Authority (NEPZA)", "Abuja", "NEPZA"),
    ("GHA", "mining_minerals", "Ghana Integrated Aluminium Development Corporation (GIADEC)", "Accra", "GIADEC"),
    ("GHA", "energy_oil_gas", "Volta River Authority (VRA)", "Accra", "VRA Ghana"),
    ("CIV", "energy_oil_gas", "Compagnie Ivoirienne d'Électricité (CIE)", "Abidjan", "CIE / BRVM"),
    ("SEN", "mining_minerals", "Industries Chimiques du Sénégal (ICS)", "Dakar", "ICS / USGS"),
    ("GIN", "mining_minerals", "Société Minière de Boké (SMB)", "Boké", "SMB-Winning / EITI Guinea"),
    ("AGO", "industrial_freezone", "Luanda-Bengo Special Economic Zone (ZEE)", "Luanda", "ZEE Angola"),
    ("ZAF", "mining_minerals", "Exxaro Resources", "Centurion", "Exxaro / JSE"),
    ("ZAF", "mining_minerals", "Harmony Gold Mining Company", "Randfontein", "Harmony Gold / JSE"),
    ("ZAF", "mining_minerals", "Kumba Iron Ore", "Centurion", "Kumba / JSE"),
    ("ZAF", "port_maritime", "Richards Bay Coal Terminal (RBCT)", "Richards Bay", "RBCT"),
    ("ZAF", "industrial_freezone", "Dube TradePort Special Economic Zone", "Durban", "Dube TradePort"),
    ("NAM", "mining_minerals", "Rössing Uranium Mine", "Swakopmund", "CNNC / USGS"),
    ("NAM", "mining_minerals", "Husab Uranium Mine (Swakop Uranium)", "Swakopmund", "CGN / USGS"),
    ("MOZ", "mining_minerals", "Kenmare Resources (Moma Titanium Minerals)", "Nampula", "Kenmare / LSE"),
    ("ZMB", "mining_minerals", "Mopani Copper Mines", "Kitwe", "ZCCM-IH / IRH"),
    ("COD", "mining_minerals", "Kibali Gold Mine (Barrick / AngloGold Ashanti)", "Doko", "EITI DRC / USGS"),
    ("COD", "mining_minerals", "Mutanda Mining (Glencore)", "Kolwezi", "Glencore / EITI DRC"),
    ("BWA", "mining_minerals", "Lucara Diamond (Karowe Mine)", "Letlhakane", "Lucara / TSX"),

    # Additional Gulf / MENA Strategic Actors
    ("SAU", "port_maritime", "King Abdulaziz Port Dammam", "Dammam", "Mawani / UNCTAD"),
    ("SAU", "port_maritime", "Bahri (National Shipping Company of Saudi Arabia)", "Riyadh", "Bahri / Tadawul"),
    ("SAU", "industrial_freezone", "NEOM Oxagon Port & Industrial City", "Tabuk", "NEOM / PIF"),
    ("SAU", "aviation_rail", "Riyadh Air", "Riyadh", "PIF / IATA"),
    ("ARE", "industrial_freezone", "Dubai Multi Commodities Centre (DMCC)", "Dubai", "DMCC"),
    ("ARE", "industrial_freezone", "Emirates Global Aluminium (EGA)", "Dubai", "EGA / Mubadala / ICD"),
    ("ARE", "port_maritime", "Port of Fujairah", "Fujairah", "Port of Fujairah / UNCTAD"),
    ("QAT", "industrial_freezone", "Industries Qatar (QAPCO / QAFCO / Qatar Steel)", "Doha", "Qatar Stock Exchange"),
    ("OMN", "port_maritime", "SOHAR Port and Freezone", "Sohar", "SOHAR / Port of Rotterdam"),
    ("KWT", "industrial_freezone", "EQUATE Petrochemical Company", "Kuwait City", "EQUATE"),
    ("IRQ", "energy_oil_gas", "North Oil Company (Kirkuk)", "Kirkuk", "Ministry of Oil Iraq"),
    ("IRN", "port_maritime", "Islamic Republic of Iran Shipping Lines (IRISL)", "Tehran", "UNCTAD Maritime Profile"),
    ("TUR", "port_maritime", "Port of Ambarlı (Istanbul)", "Istanbul", "UNCTAD / TÜRKLİM"),
    ("TUR", "industrial_freezone", "Mersin Free Zone (MESBAŞ)", "Mersin", "Ministry of Trade Türkiye"),
    ("TUR", "energy_oil_gas", "Tüpraş (Turkish Petroleum Refineries)", "Kocaeli", "Tüpraş / Borsa Istanbul"),

    # Additional Central Asia & South Asia Strategic Actors
    ("KAZ", "energy_oil_gas", "Tengizchevroil (TCO)", "Atyrau", "Chevron / KMG / EITI"),
    ("KAZ", "energy_oil_gas", "Karachaganak Petroleum Operating (KPO)", "Aksai", "Eni / Shell / KMG"),
    ("KAZ", "energy_oil_gas", "North Caspian Operating Company (Kashagan)", "Atyrau", "NCOC / KMG"),
    ("KAZ", "mining_minerals", "Eurasian Resources Group (ERG Kazakhstan)", "Astana", "ERG / USGS"),
    ("UZB", "industrial_freezone", "Angren Free Economic Zone", "Angren", "Uzbekistan Ministry of Investments"),
    ("UZB", "energy_oil_gas", "Uztransgaz", "Tashkent", "Uztransgaz"),
    ("PAK", "industrial_freezone", "Rashakai Special Economic Zone", "Nowshera", "CPEC / KP-EZDMC"),
    ("PAK", "energy_oil_gas", "Sui Northern Gas Pipelines Limited (SNGPL)", "Lahore", "SNGPL / PSX"),
    ("IND", "port_maritime", "Deendayal Port Authority (Kandla)", "Gandhidham", "Ministry of Ports India"),
    ("IND", "port_maritime", "Syama Prasad Mookerjee Port (Kolkata)", "Kolkata", "Ministry of Ports India"),
    ("IND", "port_maritime", "Shipping Corporation of India (SCI)", "Mumbai", "SCI / NSE India"),
    ("IND", "mining_minerals", "Hindalco Industries", "Mumbai", "Aditya Birla / NSE India"),
    ("IND", "mining_minerals", "Vedanta Limited", "Mumbai", "Vedanta / NSE India"),
    ("IND", "energy_oil_gas", "GAIL (India) Limited", "New Delhi", "GAIL / NSE India"),
    ("IND", "industrial_freezone", "SEEPZ Special Economic Zone", "Mumbai", "Ministry of Commerce India"),
    ("BGD", "port_maritime", "Payra Port Authority", "Patuakhali", "Ministry of Shipping Bangladesh"),
    ("BGD", "energy_oil_gas", "Bangladesh Power Development Board (BPDB)", "Dhaka", "BPDB"),

    # Additional East & Southeast Asia Strategic Actors
    ("CHN", "port_maritime", "Qingdao Port International", "Qingdao", "HKEX / UNCTAD"),
    ("CHN", "port_maritime", "Guangzhou Port Group", "Guangzhou", "SSE / UNCTAD"),
    ("CHN", "port_maritime", "Tianjin Port Group", "Tianjin", "UNCTAD / SSE"),
    ("CHN", "port_maritime", "Shenzhen Port (Yantian International Container Terminals)", "Shenzhen", "Hutchison Ports / UNCTAD"),
    ("CHN", "mining_minerals", "China Baowu Steel Group", "Shanghai", "SASAC / World Steel"),
    ("CHN", "mining_minerals", "Chalco (Aluminum Corporation of China)", "Beijing", "Chalco / HKEX"),
    ("CHN", "mining_minerals", "CMOC Group", "Luoyang", "CMOC / HKEX"),
    ("CHN", "mining_minerals", "Ganfeng Lithium Group", "Xinyu", "Ganfeng / HKEX"),
    ("CHN", "energy_oil_gas", "China National Nuclear Corporation (CNNC)", "Beijing", "CNNC / IAEA"),
    ("CHN", "aviation_rail", "China Southern Airlines", "Guangzhou", "IATA / HKEX"),
    ("CHN", "aviation_rail", "China Eastern Airlines", "Shanghai", "IATA / HKEX"),
    ("CHN", "industrial_freezone", "Shenzhen Qianhai Cooperation Zone", "Shenzhen", "Qianhai Authority"),
    ("JPN", "port_maritime", "Kawasaki Kisen Kaisha (K Line)", "Tokyo", "K Line / TSE"),
    ("JPN", "port_maritime", "Port of Yokohama", "Yokohama", "City of Yokohama / UNCTAD"),
    ("JPN", "mining_minerals", "Nippon Steel Corporation", "Tokyo", "Nippon Steel / TSE"),
    ("JPN", "aviation_rail", "Japan Airlines (JAL)", "Tokyo", "IATA / TSE"),
    ("JPN", "aviation_rail", "Central Japan Railway Company (JR Central)", "Nagoya", "JR Central / TSE"),
    ("KOR", "mining_minerals", "POSCO Holdings", "Pohang", "POSCO / KRX"),
    ("KOR", "port_maritime", "Incheon Port Authority", "Incheon", "IPA / UNCTAD"),
    ("KOR", "energy_oil_gas", "SK Innovation", "Seoul", "SK / KRX"),
    ("TWN", "port_maritime", "Yang Ming Marine Transport Corporation", "Keelung", "Yang Ming / TWSE"),
    ("TWN", "port_maritime", "Wan Hai Lines", "Taipei", "Wan Hai / TWSE"),
    ("SGP", "port_maritime", "Ocean Network Express (ONE)", "Singapore", "ONE / UNCTAD"),
    ("SGP", "energy_oil_gas", "Keppel Ltd.", "Singapore", "Keppel / SGX"),
    ("SGP", "port_maritime", "Pacific International Lines (PIL)", "Singapore", "PIL"),
    ("MYS", "mining_minerals", "Press Metal Aluminium Holdings", "Shah Alam", "Bursa Malaysia"),
    ("MYS", "industrial_freezone", "Penang Free Industrial Zone (Bayan Lepas)", "Penang", "InvestPenang"),
    ("IDN", "mining_minerals", "PT Aneka Tambang (Antam)", "Jakarta", "Antam / IDX"),
    ("IDN", "mining_minerals", "PT Vale Indonesia", "Jakarta", "Vale / IDX"),
    ("IDN", "energy_oil_gas", "PLN (Perusahaan Listrik Negara)", "Jakarta", "PLN Indonesia"),
    ("IDN", "industrial_freezone", "Batam Free Trade Zone (BP Batam)", "Batam", "BP Batam"),
    ("VNM", "industrial_freezone", "VSIP (Vietnam-Singapore Industrial Park)", "Binh Duong", "Sembcorp / Becamex"),
    ("VNM", "energy_oil_gas", "Vietnam Electricity (EVN)", "Hanoi", "EVN"),
    ("THA", "port_maritime", "Laem Chabang Port", "Chonburi", "PAT / UNCTAD"),
    ("PHL", "industrial_freezone", "Subic Bay Freeport Zone (SBMA)", "Olongapo", "SBMA Philippines"),
    ("PHL", "mining_minerals", "Nickel Asia Corporation", "Taguig", "PSE / USGS"),
    ("MNG", "mining_minerals", "Mongolian Mining Corporation (Ukhaa Khudag)", "Ulaanbaatar", "HKEX / EITI Mongolia"),

    # Additional Europe Strategic Actors
    ("GBR", "port_maritime", "Associated British Ports (Immingham & Southampton)", "London", "ABP / UNCTAD"),
    ("GBR", "mining_minerals", "Antofagasta plc", "London", "LSE / Antofagasta"),
    ("DEU", "port_maritime", "Bremenports (Bremerhaven)", "Bremerhaven", "Bremenports / UNCTAD"),
    ("DEU", "energy_oil_gas", "E.ON SE", "Essen", "E.ON / DAX"),
    ("DEU", "energy_oil_gas", "Uniper SE", "Düsseldorf", "Uniper"),
    ("FRA", "port_maritime", "Port of Marseille Fos", "Marseille", "GPMM / UNCTAD"),
    ("FRA", "energy_oil_gas", "Engie S.A.", "Courbevoie", "Engie / Euronext"),
    ("FRA", "energy_oil_gas", "Orano (Nuclear Fuel Cycle)", "Châtillon", "Orano / IAEA"),
    ("ITA", "port_maritime", "Port of Gioia Tauro", "Gioia Tauro", "UNCTAD Maritime Profile"),
    ("ITA", "energy_oil_gas", "Snam S.p.A.", "San Donato Milanese", "Snam / Borsa Italiana"),
    ("ESP", "port_maritime", "Port of Barcelona", "Barcelona", "Port de Barcelona / UNCTAD"),
    ("ESP", "energy_oil_gas", "Enagás", "Madrid", "Enagás / BME"),
    ("NLD", "port_maritime", "Port of Amsterdam", "Amsterdam", "Port of Amsterdam / UNCTAD"),
    ("NLD", "energy_oil_gas", "Gasunie", "Groningen", "Gasunie"),
    ("CHE", "energy_oil_gas", "Trafigura Group", "Geneva", "Trafigura"),
    ("CHE", "energy_oil_gas", "Mercuria Energy Group", "Geneva", "Mercuria"),
    ("NOR", "port_maritime", "Wallenius Wilhelmsen", "Lysaker", "Oslo Børs"),
    ("NOR", "energy_oil_gas", "Statkraft AS", "Oslo", "Statkraft"),
    ("DNK", "port_maritime", "DFDS A/S", "Copenhagen", "Nasdaq Copenhagen"),
    ("POL", "port_maritime", "Port of Gdynia Authority", "Gdynia", "Port of Gdynia / UNCTAD"),
    ("POL", "energy_oil_gas", "GAZ-SYSTEM (Świnoujście LNG)", "Warsaw", "GAZ-SYSTEM"),
    ("GRC", "port_maritime", "Angelicoussis Shipping Group", "Athens", "UNCTAD / Lloyd's List"),
    ("GRC", "port_maritime", "Star Bulk Carriers", "Marousi", "NASDAQ / Star Bulk"),
    ("RUS", "energy_oil_gas", "Lukoil", "Moscow", "Lukoil / MOEX"),
    ("RUS", "energy_oil_gas", "Transneft", "Moscow", "Transneft"),
    ("RUS", "port_maritime", "Sovcomflot", "Saint Petersburg", "Sovcomflot / MOEX"),
    ("RUS", "port_maritime", "Port of Ust-Luga", "Ust-Luga", "UNCTAD Maritime Profile"),
    ("RUS", "mining_minerals", "Polyus PJSC", "Moscow", "Polyus / USGS"),
    ("UKR", "mining_minerals", "Ferrexpo plc", "Horishni Plavni", "Ferrexpo / LSE"),
]


def build():
    actors = []
    seen_pairs = set()
    iso_counters = Counter()
    sector_counts = Counter()

    for country_iso, sector, name, hq_city, source in RAW_ACTORS:
        iso = country_iso.strip().upper()
        if iso in FORBIDDEN_ISOS:
            raise ValueError(f"Forbidden ISO code detected (One-Somalia policy): {iso} ({name})")
        if sector not in VALID_SECTORS:
            raise ValueError(f"Invalid sector '{sector}' for {name}")
        pair = (iso, name.strip().lower())
        if pair in seen_pairs:
            raise ValueError(f"Duplicate actor detected: {iso} / {name}")
        seen_pairs.add(pair)

        iso_counters[iso] += 1
        actor_id = f"ECON-{iso}-{iso_counters[iso]:03d}"
        sector_counts[sector] += 1

        actors.append({
            "id": actor_id,
            "name": name.strip(),
            "country_iso": iso,
            "sector": sector,
            "hq_city": hq_city.strip(),
            "source": source.strip(),
        })

    # Verify Eritrea and Somalia presence
    if iso_counters["ERI"] < 10:
        raise ValueError(f"Expected deep Eritrea coverage, got {iso_counters['ERI']}")
    if iso_counters["SOM"] < 5:
        raise ValueError(f"Expected One-Somalia coverage, got {iso_counters['SOM']}")

    countries_covered = len(iso_counters)
    if len(actors) < 550:
        raise ValueError(f"Expected 550+ actors, got {len(actors)}")
    if countries_covered < 140:
        raise ValueError(f"Expected 140+ countries, got {countries_covered}")

    payload = {
        "schema_version": "1.0.0",
        "title": "Red Sea Intelligence — Afro-Eurasia Economic & Trade Actors Registry",
        "as_of_utc": "2027-01-01T00:00:00Z",
        "one_somalia_enforced": True,
        "sovereign_eritrea_enforced": True,
        "counts": {
            "total_actors": len(actors),
            "countries_covered": countries_covered,
            "by_sector": dict(sorted(sector_counts.items())),
        },
        "actors": actors,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    size_bytes = OUT_PATH.stat().st_size
    print(f"Built {OUT_PATH}")
    print(f"Total actors: {len(actors)}")
    print(f"Countries covered: {countries_covered}")
    print(f"Sector breakdown: {dict(sorted(sector_counts.items()))}")
    print(f"Eritrea (ERI) actors: {iso_counters['ERI']}")
    print(f"Somalia (SOM) actors: {iso_counters['SOM']}")
    print(f"File size: {size_bytes:,} bytes ({size_bytes / 1024:.1f} KB)")


if __name__ == "__main__":
    build()
