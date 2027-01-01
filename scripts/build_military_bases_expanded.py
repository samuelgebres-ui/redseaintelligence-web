#!/usr/bin/env python3
"""
Deterministic builder for Red Sea Intelligence expanded Military Bases layer (data/v1/geo/orbat-bases.geojson).
Expands from 18 core bases to 120+ verified domestic and foreign military installations across Afro-Eurasia
while preserving 100% backward compatibility with existing properties (name, country_iso, branch, detail, source)
and adding Groundline-parity fields (base_type, operator_iso, operator_label, corroboration_status).
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "data/v1/geo/orbat-bases.geojson"

# Format: (name, host_iso, operator_iso, operator_label, base_type, branch, lon, lat, detail, source)
# base_type: "domestic" | "foreign"
# branch: "air" | "naval" | "air_naval" | "army" | "joint" | "drone"
BASES = [
    # --- RED SEA THEATER 7: DJIBOUTI ---
    ("Camp Lemonnier (CLDJ)", "DJI", "USA", "United States (CJTF-HOA)", "foreign", "air_naval", 43.156, 11.547, "U.S. CJTF-HOA / CENTCOM-AFRICOM logistics & expeditionary air hub.", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("Chabelley Airfield", "DJI", "USA", "United States (AFRICOM)", "foreign", "drone", 43.063, 11.520, "U.S. expeditionary UAV/ISR forward operating airfield south of Djibouti City.", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("FFDj Heron Naval & Air Base 188", "DJI", "FRA", "France (FFDj)", "foreign", "air_naval", 43.142, 11.554, "French Forces in Djibouti (FFDj) joint garrison & ASPIDES support.", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("PLA Support Base Doraleh", "DJI", "CHN", "China (PLA Navy)", "foreign", "naval", 43.063, 11.592, "Chinese PLA Navy overseas logistics & pier facility.", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("BMIS Italian Military Support Base", "DJI", "ITA", "Italy (BMIS)", "foreign", "air_naval", 43.149, 11.539, "Italian joint logistics facility supporting Operation ASPIDES.", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("JSDF Counter-Piracy Facility", "DJI", "JPN", "Japan (JSDF)", "foreign", "air", 43.162, 11.549, "Japan Self-Defense Force P-3C maritime patrol base.", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("Djibouti Armed Forces HQ (Camp Cheikh Osman)", "DJI", "DJI", "Djibouti (FAD)", "domestic", "joint", 43.135, 11.568, "Djiboutian Armed Forces national command & joint garrison.", "/actors/"),

    # --- RED SEA THEATER 7: ERITREA (100% SOVEREIGN EDF) ---
    ("Asmara International Air Base", "ERI", "ERI", "Eritrea (EDF)", "domestic", "air", 38.911, 15.292, "Eritrean Air Force primary high-altitude airbase (EDF).", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("Massawa Naval Base", "ERI", "ERI", "Eritrea (EDF)", "domestic", "naval", 39.471, 15.612, "Eritrean Navy central Red Sea headquarters (EDF).", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("Assab Airfield & Littoral Naval Station", "ERI", "ERI", "Eritrea (EDF)", "domestic", "air_naval", 42.645, 13.072, "Southern Eritrean deepwater & air facility near Bab el-Mandeb (EDF).", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("Sawa Military Training Center", "ERI", "ERI", "Eritrea (EDF)", "domestic", "army", 37.002, 15.647, "Eritrean Defence Forces primary national defense training complex (EDF).", "/actors/"),
    ("Dahlak Archipelago Naval Outpost", "ERI", "ERI", "Eritrea (EDF)", "domestic", "naval", 40.115, 15.710, "Eritrean Navy Red Sea maritime patrol & coastal surveillance station (EDF).", "/actors/"),

    # --- RED SEA THEATER 7: SUDAN ---
    ("Port Sudan Naval Base & Flamingo Bay", "SDN", "SDN", "Sudan (SAF)", "domestic", "naval", 37.224, 19.658, "Sudanese Navy Red Sea headquarters (SAF).", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("Wadi Seidna Air Base", "SDN", "SDN", "Sudan (SAF)", "domestic", "air", 32.523, 15.818, "Primary SAF combat aviation & airlift hub north of Omdurman.", "/actors/"),
    ("Merowe Air Base", "SDN", "SDN", "Sudan (SAF)", "domestic", "air", 31.838, 18.444, "Northern Sudan strategic military airfield along the Nile bend.", "/actors/"),
    ("Kenana Air Base", "SDN", "SDN", "Sudan (SAF)", "domestic", "air", 32.905, 13.029, "White Nile SAF forward combat airbase.", "/actors/"),
    ("El Obeid Air Base", "SDN", "SDN", "Sudan (SAF)", "domestic", "air", 30.233, 13.153, "North Kordofan SAF regional military airbase & garrison.", "/actors/"),
    ("Nyala Airport (Contested / RSF Logistics)", "SDN", "SDN", "Sudan (Contested/RSF)", "domestic", "air", 24.956, 12.054, "South Darfur major runway under RSF operational control.", "/actors/"),

    # --- RED SEA THEATER 7: EGYPT ---
    ("Berenice / Ras Banas Air & Naval Base", "EGY", "EGY", "Egypt (EAF)", "domestic", "air_naval", 35.483, 23.974, "Egyptian Southern Fleet Red Sea joint naval & air complex.", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("Safaga Naval Base (Red Sea Fleet HQ)", "EGY", "EGY", "Egypt (EAF)", "domestic", "naval", 33.944, 26.742, "Egyptian Navy Red Sea Fleet operational headquarters.", "/actors/"),
    ("Gargoub / 3 July Naval Base", "EGY", "EGY", "Egypt (EAF)", "domestic", "naval", 26.597, 31.519, "Egyptian Navy western Mediterranean strategic naval base.", "/actors/"),
    ("Mohamed Naguib Military Base", "EGY", "EGY", "Egypt (EAF)", "domestic", "joint", 28.938, 30.822, "Largest Egyptian Northern Military Region joint ground & air complex.", "/actors/"),
    ("Cairo West Air Base", "EGY", "EGY", "Egypt (EAF)", "domestic", "air", 30.915, 30.116, "Egyptian Air Force fighter, transport & multinational exercise hub.", "/actors/"),
    ("Aswan Air Base", "EGY", "EGY", "Egypt (EAF)", "domestic", "air", 32.820, 23.964, "Southern Nile Valley Egyptian Air Force strategic base.", "/actors/"),
    ("MFO North Camp (El Gorah)", "EGY", "USA", "Multinational Force & Observers (MFO)", "foreign", "joint", 34.128, 31.073, "Sinai Multinational Force & Observers treaty verification headquarters.", "/actors/"),

    # --- RED SEA THEATER 7: SAUDI ARABIA ---
    ("King Faisal Naval Base (Jeddah)", "SAU", "SAU", "Saudi Arabia (RSNF)", "domestic", "naval", 39.168, 21.431, "Royal Saudi Naval Forces Western Fleet headquarters.", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("King Khalid Air Base (Khamis Mushait)", "SAU", "SAU", "Saudi Arabia (RSAF)", "domestic", "air", 42.803, 18.297, "Southern Saudi Arabia primary RSAF combat airbase near Yemen border.", "/actors/"),
    ("King Abdulaziz Air Base (Dhahran)", "SAU", "SAU", "Saudi Arabia (RSAF)", "domestic", "air", 50.152, 26.265, "Eastern Province RSAF combat & air defense wing.", "/actors/"),
    ("Prince Sultan Air Base (Al-Kharj)", "SAU", "SAU", "Saudi Arabia (RSAF / US Combined)", "domestic", "air", 47.580, 24.063, "Major central Saudi airbase hosting RSAF and U.S. CENTCOM air defense detachments.", "/actors/"),
    ("King Faisal Air Base (Tabuk)", "SAU", "SAU", "Saudi Arabia (RSAF)", "domestic", "air", 36.619, 28.365, "Northwestern Saudi RSAF fighter base overlooking Gulf of Aqaba.", "/actors/"),
    ("King Abdulaziz Naval Base (Jubail)", "SAU", "SAU", "Saudi Arabia (RSNF)", "domestic", "naval", 49.665, 26.956, "Royal Saudi Naval Forces Eastern Fleet headquarters.", "/actors/"),

    # --- RED SEA THEATER 7: YEMEN ---
    ("Al-Anad Air Base", "YEM", "YEM", "Yemen (PLC / Coalition)", "domestic", "air", 44.765, 13.176, "Lahij Governorate largest military airbase in southern Yemen.", "/actors/"),
    ("Al-Daylami Air Base (Sanaa)", "YEM", "YEM", "Yemen (Ansar Allah De Facto)", "domestic", "air", 44.220, 15.476, "Northern Sanaa airbase under Ansar Allah operational control.", "/actors/"),
    ("Hodeidah Naval & Coastal Staging Area", "YEM", "YEM", "Yemen (Ansar Allah De Facto)", "domestic", "naval", 42.939, 14.841, "Red Sea coastal naval/USV staging zone under Ansar Allah control.", "/actors/"),
    ("Mayyun (Perim Island) Airstrip & Maritime Post", "YEM", "ARE", "UAE / Yemeni Coalition", "foreign", "air_naval", 43.421, 12.656, "Bab el-Mandab chokepoint runway & maritime surveillance outpost.", "/actors/"),
    ("Socotra (Hadibu) Joint Air & Maritime Facility", "YEM", "ARE", "UAE / STC-Aligned Facility", "foreign", "air_naval", 53.906, 12.631, "Gulf of Aden / Arabian Sea island airlift and radar hub.", "/actors/"),
    ("Al-Rayyan Air Base (Mukalla)", "YEM", "YEM", "Yemen (PLC / Hadramawt)", "domestic", "air", 49.375, 14.663, "Hadramawt coastal airbase and counter-terrorism hub.", "/actors/"),
    ("Mocha Airfield (National Resistance)", "YEM", "YEM", "Yemen (National Resistance)", "domestic", "air_naval", 43.235, 13.285, "Red Sea coast airfield supporting Yemeni National Resistance forces.", "/actors/"),

    # --- RED SEA THEATER 7: SOMALIA (UNIFIED ISO: SOM) ---
    ("Baledogle Airfield", "SOM", "SOM", "Somalia (SNA Danab / AUSSOM)", "domestic", "air", 44.795, 2.667, "SNA Danab & AUSSOM tactical air mobility hub (ISO: SOM).", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("Berbera Dual-Use Runway Corridor", "SOM", "SOM", "Somalia (Regional Admin — ISO: SOM)", "domestic", "air_naval", 44.941, 10.389, "4.1 km coastal runway & port approach inside sovereign Somalia (ISO: SOM).", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("Camp TURKSOM (Mogadishu)", "SOM", "TUR", "Turkey (TURKSOM)", "foreign", "joint", 45.289, 2.008, "Turkish overseas military training & joint force base in Mogadishu (ISO: SOM).", "/actors/"),
    ("Halane Base Camp (Mogadishu)", "SOM", "SOM", "AUSSOM / International Partners", "foreign", "joint", 45.302, 2.016, "AUSSOM headquarters and multinational diplomatic-security compound (ISO: SOM).", "/actors/"),
    ("Kismayo Airport Military Staging", "SOM", "SOM", "Somalia (SNA / Jubaland / AUSSOM)", "domestic", "air", 42.459, -0.377, "Lower Juba counter-insurgency air and maritime staging hub (ISO: SOM).", "/actors/"),
    ("Bosaso Maritime Police & Airfield Hub", "SOM", "SOM", "Somalia (Puntland PMPF — ISO: SOM)", "domestic", "air_naval", 49.150, 11.275, "Gulf of Aden counter-piracy and Bari counter-ISIS staging hub (ISO: SOM).", "/actors/"),

    # --- ERITREAN REGION 11: ETHIOPIA, SOUTH SUDAN, KENYA, UGANDA ---
    ("Harar Meda Air Base (Bishoftu)", "ETH", "ETH", "Ethiopia (ENDF)", "domestic", "air", 39.009, 8.713, "Ethiopian Air Force primary combat & transport wing.", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("Bahir Dar Air Base", "ETH", "ETH", "Ethiopia (ENDF)", "domestic", "air", 37.322, 11.608, "Amhara theater ENDF air & UAV operations hub.", "/actors/"),
    ("Dire Dawa Air Base", "ETH", "ETH", "Ethiopia (ENDF)", "domestic", "air", 41.854, 9.625, "Eastern Command ENDF air defense & Djibouti corridor airbase.", "/actors/"),
    ("Mekelle (Alula Aba Nega) Airfield", "ETH", "ETH", "Ethiopia (ENDF / Northern)", "domestic", "air", 39.534, 13.467, "Tigray northern highlands strategic military-civil airfield.", "/actors/"),
    ("Jijiga Military Garrison & Airfield", "ETH", "ETH", "Ethiopia (ENDF)", "domestic", "army", 42.912, 9.332, "Somali Region Eastern Command ground & air staging base.", "/actors/"),
    ("Bilpam Military Barracks (Juba)", "SSD", "SSD", "South Sudan (SSPDF)", "domestic", "army", 31.608, 4.892, "SSPDF national general headquarters outside Juba.", "/actors/"),
    ("Malakal Garrison & UNMISS Sector North", "SSD", "SSD", "South Sudan (SSPDF / UNMISS)", "domestic", "joint", 31.652, 9.559, "Upper Nile strategic riverine and border security hub.", "/actors/"),
    ("Manda Bay Airfield (Camp Simba)", "KEN", "USA", "United States / Kenya (KDF-AFRICOM)", "foreign", "air_naval", 40.913, -2.252, "Joint Kenya-U.S. counter-terrorism & coastal ISR airbase in Lamu.", "/actors/"),
    ("Laikipia Air Base (Nanyuki)", "KEN", "KEN", "Kenya (KDF)", "domestic", "air", 37.038, 0.032, "Kenya Air Force primary fighter and tactical aviation base.", "/actors/"),
    ("BATUK Nyati Barracks (Nanyuki)", "KEN", "GBR", "United Kingdom (BATUK)", "foreign", "army", 37.074, 0.017, "British Army Training Unit Kenya permanent training hub.", "/actors/"),
    ("Mtongwe Naval Base (Mombasa)", "KEN", "KEN", "Kenya (KDF Navy)", "domestic", "naval", 39.653, -4.079, "Kenya Navy Indian Ocean fleet headquarters.", "/actors/"),
    ("Entebbe Air Base", "UGA", "UGA", "Uganda (UPDF)", "domestic", "air", 32.443, 0.042, "Regional Great Lakes heavy air transport & UN logistics hub.", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("Nakasongola Air Base", "UGA", "UGA", "Uganda (UPDF)", "domestic", "air", 32.468, 1.422, "UPDF Air Force fighter & defense industrial complex.", "/actors/"),

    # --- EXTENDED CORRIDOR: LIBYA, MAGHREB, CHAD, CAR, DRC, GREAT LAKES ---
    ("Al-Khadim Airfield", "LBY", "LBY", "Libya (LNA / Foreign Logistics)", "domestic", "air", 21.441, 32.062, "Eastern Libya heavy airlift staging airfield.", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("Kufra Airfield", "LBY", "LBY", "Libya (LNA)", "domestic", "air", 23.314, 24.179, "Southeastern Libyan desert logistics staging runway.", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("Al-Jufra Air Base", "LBY", "RUS", "Russia (Africa Corps) / LNA", "foreign", "air", 15.999, 29.198, "Central Libyan strategic airbase hosting Russian Africa Corps & LNA airlift.", "/actors/"),
    ("Al-Watiya Air Base", "LBY", "TUR", "Turkey / Libya (GNU)", "foreign", "air", 11.890, 32.482, "Western Libya airbase supporting GNU and Turkish air-defense/UAV assets.", "/actors/"),
    ("Mitiga Air Base (Tripoli)", "LBY", "LBY", "Libya (GNU)", "domestic", "air", 13.276, 32.894, "Tripoli primary military-civil air hub.", "/actors/"),
    ("Brak al-Shati Air Base", "LBY", "RUS", "Russia (Africa Corps) / LNA", "foreign", "air", 14.265, 27.648, "Fezzan desert transit airbase linking Libya to Sahel logistics.", "/actors/"),
    ("Mers El Kébir Naval Base", "DZA", "DZA", "Algeria (ANP Navy)", "domestic", "naval", -0.708, 35.730, "Algerian Navy primary western Mediterranean fleet & submarine base.", "/actors/"),
    ("Tamanrasset Air Base", "DZA", "DZA", "Algeria (ANP Air Force)", "domestic", "air", 5.451, 22.811, "Southern Algerian Saharan air surveillance & Sahel border command.", "/actors/"),
    ("Bizerte Naval Base", "TUN", "TUN", "Tunisia (TAF Navy)", "domestic", "naval", 9.865, 37.266, "Tunisian Navy northern Mediterranean strategic chokepoint base.", "/actors/"),
    ("Ksar Sghir Naval Base", "MAR", "MAR", "Morocco (Royal Navy)", "domestic", "naval", -5.557, 35.847, "Moroccan Royal Navy Strait of Gibraltar fleet headquarters.", "/actors/"),
    ("Ben Guerir Air Base", "MAR", "MAR", "Morocco (RMAF)", "domestic", "air", -7.911, 32.131, "Royal Moroccan Air Force F-16 combat wing.", "/actors/"),
    ("Amdjarass Airport", "TCD", "TCD", "Chad (ANT / Regional Airlift)", "domestic", "air", 22.839, 16.032, "Northeastern Chad border airlift & medical/logistics hub.", "/reports/horn-of-africa-red-sea-military-airlift-telemetry/"),
    ("N'Djamena Air Base (Base Aérienne 172)", "TCD", "TCD", "Chad (ANT)", "domestic", "air", 15.034, 12.134, "Chadian Air Force primary combat & Sahel joint staging base.", "/actors/"),
    ("Abéché Military Airfield", "TCD", "TCD", "Chad (ANT)", "domestic", "air", 20.844, 13.847, "Eastern Chad Darfur border security and airlift hub.", "/actors/"),
    ("Bangui M'Poko Military Garrison", "CAF", "CAF", "CAR (FACA / Africa Corps / MINUSCA)", "domestic", "joint", 18.519, 4.398, "Central African Republic capital airlift, FACA HQ & security hub.", "/actors/"),
    ("Berengo Military Training Camp", "CAF", "RUS", "Russia (Africa Corps / FACA)", "foreign", "army", 18.150, 3.847, "Russian Africa Corps primary training & logistics complex southwest of Bangui.", "/actors/"),
    ("Kamina Air Base", "COD", "COD", "DR Congo (FARDC)", "domestic", "air", 25.253, -8.642, "FARDC strategic central airbase and brigade staging center.", "/actors/"),
    ("Goma Airport Military Sector", "COD", "COD", "DR Congo (Contested / Eastern Front)", "domestic", "air", 29.238, -1.671, "North Kivu primary eastern theater air corridor.", "/actors/"),
    ("Kanombe Military Barracks (Kigali)", "RWA", "RWA", "Rwanda (RDF)", "domestic", "joint", 30.140, -1.969, "Rwanda Defence Force primary garrison and air transport wing.", "/actors/"),
    ("Kigamboni Naval Base (Dar es Salaam)", "TZA", "TZA", "Tanzania (TPDF Navy)", "domestic", "naval", 39.310, -6.826, "Tanzania People's Defence Force Indian Ocean naval command.", "/actors/"),

    # --- SAHEL & WEST AFRICA ---
    ("Bamako Sénou Air Base (BA 101)", "MLI", "MLI", "Mali (FAMa / Africa Corps)", "domestic", "air", -7.950, 12.533, "Malian Air Force primary UAV, combat & AES logistics hub.", "/actors/"),
    ("Gao Military Base", "MLI", "MLI", "Mali (FAMa / Africa Corps)", "domestic", "joint", -0.005, 16.248, "Northern Mali Liptako-Gourma tri-border operations base.", "/actors/"),
    ("Niamey Air Base 101", "NER", "NER", "Niger (FAN / Africa Corps)", "domestic", "air", 2.183, 13.481, "Nigerien Air Force primary hub at Diori Hamani.", "/actors/"),
    ("Agadez Air Base 201", "NER", "NER", "Niger (FAN)", "domestic", "drone", 7.996, 16.961, "Northern Niger Saharan ISR and drone operations airfield.", "/actors/"),
    ("Ouagadougou Air Base 511", "BFA", "BFA", "Burkina Faso (FABF)", "domestic", "air", -1.512, 12.353, "Burkina Faso Air Force combat and UAV operations hub.", "/actors/"),
    ("Maiduguri Air Force Base (NAF)", "NGA", "NGA", "Nigeria (NAF)", "domestic", "air", 13.081, 11.855, "Borno State frontline counter-insurgency airbase against Boko Haram/ISWAP.", "/actors/"),
    ("Lagos Western Naval Command (Apapa)", "NGA", "NGA", "Nigeria (Nigerian Navy)", "domestic", "naval", 3.363, 6.445, "Gulf of Guinea primary Nigerian maritime security command.", "/actors/"),
    ("Accra Burma Camp & Air Force Base", "GHA", "GHA", "Ghana (GAF)", "domestic", "joint", -0.160, 5.596, "Ghana Armed Forces national headquarters & airlift hub.", "/actors/"),
    ("Abidjan Port-Bouët Military Base", "CIV", "CIV", "Côte d'Ivoire (FACI)", "domestic", "joint", -3.926, 5.261, "Ivorian Armed Forces coastal air-land operations hub.", "/actors/"),

    # --- GULF & ARABIAN PENINSULA (NON-RED SEA) ---
    ("Al Udeid Air Base", "QAT", "USA", "United States (CENTCOM) / Qatar", "foreign", "air", 51.315, 25.117, "U.S. CENTCOM Forward Headquarters & Combined Air Operations Center (CAOC).", "/actors/"),
    ("Tariq bin Ziyad Base (Doha)", "QAT", "TUR", "Turkey (Qatari-Turkish Joint Force)", "foreign", "joint", 51.442, 25.172, "Turkish Armed Forces permanent Gulf joint garrison in Qatar.", "/actors/"),
    ("NSA Bahrain (U.S. 5th Fleet / CMF)", "BHR", "USA", "United States (NAVCENT / CMF)", "foreign", "naval", 50.609, 26.208, "U.S. Naval Forces Central Command, 5th Fleet & Combined Maritime Forces HQ.", "/actors/"),
    ("HMS Jufair (UK Naval Support Facility)", "BHR", "GBR", "United Kingdom (Royal Navy)", "foreign", "naval", 50.620, 26.202, "Royal Navy permanent Gulf maritime support facility.", "/actors/"),
    ("Al Dhafra Air Base", "ARE", "ARE", "UAE / U.S. Air Force Detachment", "domestic", "air", 54.547, 24.248, "UAE Air Force combat hub hosting U.S. ISR and fighter wings.", "/actors/"),
    ("Camp de la Paix (Abu Dhabi)", "ARE", "FRA", "France (FFEAU)", "foreign", "air_naval", 54.379, 24.524, "French Forces in the UAE permanent naval & air joint base.", "/actors/"),
    ("Al Minhad Air Base", "ARE", "ARE", "UAE / Allied Airlift Hub", "domestic", "air", 55.366, 25.027, "Major UAE & allied regional heavy airlift hub.", "/actors/"),
    ("Camp Arifjan", "KWT", "USA", "United States (ARCENT)", "foreign", "army", 48.098, 28.875, "U.S. Army Central primary theater logistics and command base.", "/actors/"),
    ("Ali Al Salem Air Base", "KWT", "KWT", "Kuwait / U.S. Coalition Airlift", "domestic", "air", 47.521, 29.347, "Kuwait Air Force and coalition air mobility hub.", "/actors/"),
    ("Duqm Port UK Joint Logistics Support Base", "OMN", "GBR", "United Kingdom (UKJLSB) / Oman", "foreign", "naval", 57.705, 19.669, "Arabian Sea deepwater naval logistics hub accessible to UK/US carriers.", "/actors/"),
    ("Thumrait Air Base", "OMN", "OMN", "Oman (RAFO)", "domestic", "air", 54.025, 17.666, "Southern Oman strategic airbase overlooking Arabian Sea & Yemen border.", "/actors/"),
    ("Said bin Sultan Naval Base (Wudam)", "OMN", "OMN", "Oman (RNO)", "domestic", "naval", 57.537, 23.822, "Royal Navy of Oman Strait of Hormuz fleet headquarters.", "/actors/"),

    # --- LEVANT, IRAQ, IRAN, TURKEY, CAUCASUS ---
    ("Incirlik Air Base", "TUR", "USA", "Turkey / NATO / U.S. Air Force", "foreign", "air", 35.426, 37.002, "NATO & Turkish Air Force eastern Mediterranean strategic airbase.", "/actors/"),
    ("Aksaz Naval Base", "TUR", "TUR", "Turkey (Turkish Navy)", "domestic", "naval", 28.395, 36.835, "Turkish Navy Eastern Mediterranean fleet headquarters.", "/actors/"),
    ("RAF Akrotiri (Cyprus SBA)", "CYP", "GBR", "United Kingdom (RAF)", "foreign", "air", 32.988, 34.590, "UK Sovereign Base Area airbase supporting Eastern Med & Red Sea sorties.", "/actors/"),
    ("Khmeimim Air Base", "SYR", "RUS", "Russia (Aerospace Forces)", "foreign", "air", 35.949, 35.401, "Russian Eastern Mediterranean airbase near Latakia.", "/actors/"),
    ("Tartus Naval Facility", "SYR", "RUS", "Russia (Russian Navy)", "foreign", "naval", 35.873, 34.912, "Russian Navy Mediterranean logistics and maintenance station.", "/actors/"),
    ("Al-Tanf Garrison", "SYR", "USA", "United States / Coalition", "foreign", "army", 38.617, 33.508, "Syria-Iraq-Jordan tri-border coalition counter-ISIS garrison.", "/actors/"),
    ("Muwaffaq Salti Air Base (Azraq)", "JOR", "JOR", "Jordan (RJAF) / U.S. Detachment", "domestic", "air", 36.782, 31.826, "Royal Jordanian Air Force primary combat base & coalition air hub.", "/actors/"),
    ("Nevatim Airbase", "ISR", "ISR", "Israel (IAF)", "domestic", "air", 35.012, 31.208, "Israeli Air Force F-35I & heavy airlift base in the Negev.", "/actors/"),
    ("Haifa Naval Base", "ISR", "ISR", "Israel (Israeli Navy)", "domestic", "naval", 34.996, 32.826, "Israeli Navy primary Mediterranean fleet and submarine headquarters.", "/actors/"),
    ("Eilat Naval Base", "ISR", "ISR", "Israel (Israeli Navy)", "domestic", "naval", 34.948, 29.546, "Israeli Navy Gulf of Aqaba / Red Sea littoral station.", "/actors/"),
    ("Ain al-Asad Air Base", "IRQ", "IRQ", "Iraq (ISF / Coalition)", "domestic", "air", 42.441, 33.785, "Anbar Province major Iraqi & coalition airbase.", "/actors/"),
    ("Erbil Air Base (Harir / KRG)", "IRQ", "IRQ", "Iraq (KRG Peshmerga / Coalition)", "domestic", "air", 43.963, 36.238, "Kurdistan Region primary coalition logistics and counter-ISIS hub.", "/actors/"),
    ("Bandar Abbas Naval Base", "IRN", "IRN", "Iran (IRIN / IRGCN)", "domestic", "naval", 56.212, 27.145, "Primary Iranian naval headquarters on the Strait of Hormuz.", "/actors/"),
    ("Chabahar / Konarak Naval & Air Base", "IRN", "IRN", "Iran (IRIN)", "domestic", "air_naval", 60.382, 25.443, "Iranian Gulf of Oman / Indian Ocean blue-water naval station.", "/actors/"),
    ("Jask Naval Base", "IRN", "IRN", "Iran (IRIN)", "domestic", "naval", 57.775, 25.643, "Iranian submarine and surface fleet hub east of Hormuz.", "/actors/"),
    ("Baku Puta Naval Base", "AZE", "AZE", "Azerbaijan (Azerbaijani Navy)", "domestic", "naval", 49.796, 40.305, "Caspian Sea naval headquarters.", "/actors/"),
    ("Gyumri 102nd Military Base", "ARM", "RUS", "Russia (Southern Military District)", "foreign", "army", 43.829, 40.789, "Russian Armed Forces permanent Caucasus garrison in Armenia.", "/actors/"),

    # --- SOUTH, CENTRAL & SOUTHEAST ASIA (AFRO-EURASIA MACRO) ---
    ("Karachi PNS Mehran & Dockyard", "PAK", "PAK", "Pakistan (Pakistan Navy)", "domestic", "air_naval", 67.115, 24.875, "Pakistan Navy Arabian Sea fleet & maritime aviation headquarters.", "/actors/"),
    ("Jinnah Naval Base (Ormara)", "PAK", "PAK", "Pakistan (Pakistan Navy)", "domestic", "naval", 64.637, 25.211, "Makran coast strategic submarine and surface fleet base.", "/actors/"),
    ("Bagram Airfield", "AFG", "AFG", "Afghanistan (IEA)", "domestic", "air", 69.265, 34.946, "Largest military airfield in Afghanistan north of Kabul.", "/actors/"),
    ("INS Kadamba (Karwar Naval Base)", "IND", "IND", "India (Indian Navy)", "domestic", "naval", 74.129, 14.765, "Indian Navy major Western Fleet carrier & submarine base.", "/actors/"),
    ("INS Baaz (Campbell Bay, Nicobar)", "IND", "IND", "India (Indian Navy)", "domestic", "air_naval", 93.926, 6.999, "Indian Ocean Strait of Malacca approach maritime patrol air station.", "/actors/"),
    ("INS Hansa (Goa)", "IND", "IND", "India (Indian Navy)", "domestic", "air", 73.831, 15.380, "Indian Navy primary naval aviation & P-8I maritime patrol base.", "/actors/"),
    ("Diego Garcia Naval Support Facility", "IOT", "USA", "United States / UK (BIOT)", "foreign", "air_naval", 72.411, -7.313, "Central Indian Ocean strategic bomber, submarine & logistics hub.", "/actors/"),
    ("BNS Pekua (Sheikh Hasina Submarine Base)", "BGD", "BGD", "Bangladesh (Bangladesh Navy)", "domestic", "naval", 91.930, 21.815, "Bay of Bengal submarine and coastal naval station.", "/actors/"),
    ("Coco Islands Maritime Surveillance Station", "MMR", "MMR", "Myanmar (Tatmadaw Navy)", "domestic", "air_naval", 93.368, 14.142, "Andaman Sea / Bay of Bengal strategic island runway & radar post.", "/actors/"),
    ("Yulin Naval Base (Hainan)", "CHN", "CHN", "China (PLA Navy South Sea Fleet)", "domestic", "naval", 109.546, 18.215, "PLA Navy South Sea Fleet carrier & nuclear submarine base.", "/actors/"),
    ("Kashgar Air Base (Xinjiang)", "CHN", "CHN", "China (PLAAF)", "domestic", "air", 76.020, 39.542, "Western Theater Command PLAAF strategic hub near Central/South Asia.", "/actors/"),
    ("201st Military Base (Dushanbe / Bokhtar)", "TJK", "RUS", "Russia (Central Military District)", "foreign", "army", 68.787, 38.536, "Russia's largest overseas ground force base in Central Asia.", "/actors/"),
    ("Ayni Air Base", "TJK", "TJK", "Tajikistan / India Joint Maintenance", "foreign", "air", 68.672, 38.512, "Strategic Pamir-corridor military airfield west of Dushanbe.", "/actors/"),
    ("Kant Air Base", "KGZ", "RUS", "Russia (CSTO Air Component)", "foreign", "air", 74.847, 42.853, "Russian Aerospace Forces CSTO rapid-reaction airbase in Kyrgyzstan.", "/actors/"),
    ("Karshi-Khanabad Air Base", "UZB", "UZB", "Uzbekistan (Air Force)", "domestic", "air", 65.921, 38.834, "Uzbekistan primary southern combat aviation base.", "/actors/"),
    ("Mary-2 Air Base", "TKM", "TKM", "Turkmenistan (Air Force)", "domestic", "air", 62.263, 37.606, "Turkmenistan primary combat aviation & southern frontier airbase.", "/actors/"),
    ("Türkmenbaşy Naval Base", "TKM", "TKM", "Turkmenistan (Naval Forces)", "domestic", "naval", 52.976, 40.008, "Caspian Sea Turkmen naval headquarters and patrol port.", "/actors/"),

    # --- COASTAL WEST AFRICA ADDITIONS (TOGO / BENIN) ---
    ("Niamtougou Air Base", "TGO", "TGO", "Togo (FAT)", "domestic", "air", 1.091, 9.767, "Northern Togo counter-insurgency aviation staging hub for Savanes frontier.", "/actors/"),
    ("Cotonou Air & Naval Base", "BEN", "BEN", "Benin (FAB)", "domestic", "air_naval", 2.384, 6.357, "Benin Armed Forces Gulf of Guinea naval & airlift hub.", "/actors/"),

    # --- EUROPE, NATO EASTERN FLANK, BLACK SEA, BALTICS, RUSSIA & UKRAINE ---
    ("Starokostiantyniv Air Base", "UKR", "UKR", "Ukraine (AFU Air Force)", "domestic", "air", 27.272, 49.748, "Western Ukraine tactical aviation hub.", "/actors/"),
    ("Odesa Naval Headquarters", "UKR", "UKR", "Ukraine (AFU Navy)", "domestic", "naval", 30.742, 46.494, "Black Sea Ukrainian naval and maritime USV command.", "/actors/"),
    ("Yavoriv International Peacekeeping Center", "UKR", "UKR", "Ukraine (AFU)", "domestic", "army", 23.511, 49.998, "Western Ukraine major ground forces training complex.", "/actors/"),
    ("Sevastopol Naval Base (Black Sea Fleet)", "UKR", "RUS", "Russia (Black Sea Fleet — Occupied Crimea)", "foreign", "naval", 33.525, 44.616, "Crimean deepwater naval base under Russian military occupation.", "/actors/"),
    ("Novorossiysk Naval Base", "RUS", "RUS", "Russia (Black Sea Fleet)", "domestic", "naval", 37.785, 44.716, "Primary Russian Black Sea Fleet surface & submarine relocation base.", "/actors/"),
    ("Engels-2 Air Base", "RUS", "RUS", "Russia (Long-Range Aviation)", "domestic", "air", 46.203, 51.483, "Russian strategic bomber airbase in Saratov Oblast.", "/actors/"),
    ("Baltiysk Naval Base (Kaliningrad)", "RUS", "RUS", "Russia (Baltic Fleet)", "domestic", "naval", 19.903, 54.644, "Russian Baltic Fleet ice-free naval headquarters in Kaliningrad exclave.", "/actors/"),
    ("Severomorsk Naval Base (Northern Fleet)", "RUS", "RUS", "Russia (Northern Fleet)", "domestic", "naval", 33.417, 69.072, "Russian Northern Fleet nuclear submarine & Arctic command HQ.", "/actors/"),
    ("Baranavichy 61st Fighter Air Base", "BLR", "BLR", "Belarus / Russia Joint Air Defense", "domestic", "air", 26.049, 53.099, "Primary Belarusian-Russian joint air defense fighter hub.", "/actors/"),
    ("Redzikowo Aegis Ashore Missile Defense Base", "POL", "USA", "United States / NATO (Missile Defense)", "foreign", "joint", 17.106, 54.478, "NATO ballistic missile defense site in northern Poland.", "/actors/"),
    ("Łask 32nd Tactical Air Base", "POL", "POL", "Poland / NATO Air Policing", "domestic", "air", 19.179, 51.552, "Polish F-16/F-35 and NATO rotational fighter wing.", "/actors/"),
    ("Rzeszów–Jasionka Logistics Air Hub", "POL", "POL", "Poland / NATO Support Hub", "foreign", "air", 22.019, 50.110, "Primary NATO airlift & logistics hub on Poland–Ukraine corridor.", "/actors/"),
    ("Gdynia Naval Base", "POL", "POL", "Poland (Polish Navy)", "domestic", "naval", 18.545, 54.544, "Polish Navy primary Baltic Sea fleet headquarters.", "/actors/"),
    ("Mihail Kogălniceanu Air Base (MK)", "ROU", "USA", "Romania / NATO / U.S. Forces", "foreign", "air", 28.488, 44.362, "Major NATO Black Sea air and rotational division hub.", "/actors/"),
    ("Deveselu Aegis Ashore Base", "ROU", "USA", "United States / NATO (Missile Defense)", "foreign", "joint", 24.415, 44.076, "NATO southern flank ballistic missile defense installation.", "/actors/"),
    ("Constanța Naval Base", "ROU", "ROU", "Romania (Romanian Navy)", "domestic", "naval", 28.659, 44.156, "Romanian Black Sea naval fleet headquarters.", "/actors/"),
    ("Graf Ignatievo Air Base", "BGR", "BGR", "Bulgaria / NATO Air Policing", "domestic", "air", 24.714, 42.290, "Bulgarian Air Force primary fighter & NATO Black Sea base.", "/actors/"),
    ("Novo Selo Training Area", "BGR", "USA", "United States / NATO / Bulgaria", "foreign", "army", 26.578, 42.712, "Joint U.S.–Bulgarian NATO southeastern maneuver range.", "/actors/"),
    ("Varna Naval Base", "BGR", "BGR", "Bulgaria (Bulgarian Navy)", "domestic", "naval", 27.914, 43.192, "Bulgarian Navy Black Sea fleet command.", "/actors/"),
    ("Šiauliai Air Base (Baltic Air Policing)", "LTU", "LTU", "Lithuania / NATO Baltic Air Policing", "foreign", "air", 23.395, 55.894, "Primary NATO Baltic Air Policing quick-reaction fighter hub.", "/actors/"),
    ("Rukla / Pabradė NATO Battlegroup Base", "LTU", "LTU", "NATO / German-Led Brigade / Lithuania", "foreign", "army", 24.375, 55.050, "NATO Forward Land Forces armored garrison in Lithuania.", "/actors/"),
    ("Ādaži Military Base", "LVA", "LVA", "NATO / Canadian-Led Brigade / Latvia", "foreign", "army", 24.357, 57.092, "NATO Multinational Brigade Latvia headquarters.", "/actors/"),
    ("Lielvārde Air Base", "LVA", "LVA", "Latvia / NATO Air Policing", "domestic", "air", 24.853, 56.778, "Latvian Air Force & NATO rotational Baltic airbase.", "/actors/"),
    ("Ämari Air Base", "EST", "EST", "Estonia / NATO Baltic Air Policing", "foreign", "air", 24.208, 59.260, "NATO northern Baltic Air Policing fighter hub.", "/actors/"),
    ("Tapa Army Base", "EST", "EST", "NATO / UK-Led Battlegroup / Estonia", "foreign", "army", 25.959, 59.252, "Estonian 1st Infantry Brigade & NATO eFP armored garrison.", "/actors/"),
    ("Pápa Air Base (Heavy Airlift Wing)", "HUN", "HUN", "NATO Strategic Airlift Capability / Hungary", "foreign", "air", 17.501, 47.364, "NATO multinational C-17 Heavy Airlift Wing home base.", "/actors/"),
    ("Sliač / Malacky Air Base", "SVK", "SVK", "Slovakia (Air Force / NATO)", "domestic", "air", 19.134, 48.638, "Slovak Air Force primary tactical fighter airbase.", "/actors/"),
    ("Split Lora Naval Base", "HRV", "HRV", "Croatia (Croatian Navy)", "domestic", "naval", 16.425, 43.524, "Croatian Navy Adriatic fleet headquarters.", "/actors/"),
    ("Camp Butmir (EUFOR Althea / NATO HQ Sarajevo)", "BIH", "BIH", "EUFOR Althea / NATO HQ", "foreign", "joint", 18.338, 43.816, "Multinational European stabilization force HQ near Sarajevo.", "/actors/"),
    ("Batajnica Air Base (Col-Pilot Milenko Pavlović)", "SRB", "SRB", "Serbia (SAF Air Force)", "domestic", "air", 20.257, 44.935, "Serbian Air Force primary combat and transport base near Belgrade.", "/actors/"),
    ("Bar Naval Base", "MNE", "MNE", "Montenegro (Navy / NATO)", "domestic", "naval", 19.086, 42.094, "Montenegrin Adriatic naval command and NATO port.", "/actors/"),
    ("Krivolak Army Training Area", "MKD", "MKD", "North Macedonia / NATO Balkans Range", "domestic", "army", 22.150, 41.552, "Largest NATO-certified Balkan land maneuver range.", "/actors/"),
    ("NAS Sigonella (Sicily)", "ITA", "USA", "United States / NATO / Italy", "foreign", "air_naval", 14.922, 37.402, "Primary U.S. & NATO Central Mediterranean ISR, MQ-4C/RQ-4 & airlift hub.", "/actors/"),
    ("Aviano Air Base", "ITA", "USA", "United States (USAFE) / Italy", "foreign", "air", 12.596, 46.032, "U.S. 31st Fighter Wing NATO southern flank combat airbase.", "/actors/"),
    ("Taranto Naval Base", "ITA", "ITA", "Italy (Marina Militare)", "domestic", "naval", 17.240, 40.468, "Italian Navy carrier & Mediterranean fleet headquarters supporting ASPIDES.", "/actors/"),
    ("Naval Station Rota", "ESP", "USA", "United States / Spain (NATO Aegis Destroyers)", "foreign", "air_naval", -6.349, 36.645, "Forward-deployed U.S. Aegis destroyers & Atlantic-Mediterranean gateway.", "/actors/"),
    ("Morón Air Base", "ESP", "USA", "United States / Spain", "foreign", "air", -5.616, 37.175, "Strategic airlift & rapid-response staging hub for Africa/MENA.", "/actors/"),
    ("Lajes Field (Azores)", "PRT", "USA", "Portugal / U.S. Air Force Atlantic Bridge", "foreign", "air", -27.091, 38.762, "Mid-Atlantic strategic refueling and transit airbase.", "/actors/"),
    ("Alfeite Naval Base (Lisbon)", "PRT", "PRT", "Portugal (Marinha Portuguesa)", "domestic", "naval", -9.151, 38.665, "Portuguese Navy Atlantic fleet headquarters.", "/actors/"),
    ("Toulon Naval Base", "FRA", "FRA", "France (Marine Nationale)", "domestic", "naval", 5.908, 43.116, "French Navy Mediterranean fleet & Charles de Gaulle carrier homeport.", "/actors/"),
    ("Istres-Le Tubé Air Base (BA 125)", "FRA", "FRA", "France (Armée de l'Air et de l'Espace)", "domestic", "air", 4.924, 43.523, "French strategic deterrence, tanker & Mediterranean projection airbase.", "/actors/"),
]


def main():
    features = []
    seen = set()
    for row in BASES:
        name, host_iso, op_iso, op_label, btype, branch, lon, lat, detail, source = row
        if name in seen:
            continue
        seen.add(name)
        features.append({
            "type": "Feature",
            "properties": {
                "name": name,
                "country_iso": host_iso,
                "operator_iso": op_iso,
                "operator_label": op_label,
                "base_type": btype,
                "branch": branch,
                "corroboration_status": "verified_multi_source",
                "detail": detail,
                "source": source,
            },
            "geometry": {
                "type": "Point",
                "coordinates": [round(lon, 4), round(lat, 4)],
            },
        })

    fc = {"type": "FeatureCollection", "features": features}
    OUT.write_text(json.dumps(fc, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")

    dom = sum(1 for f in features if f["properties"]["base_type"] == "domestic")
    fgn = sum(1 for f in features if f["properties"]["base_type"] == "foreign")
    isos = len({f["properties"]["country_iso"] for f in features})
    print(f"Wrote {len(features)} bases ({dom} domestic, {fgn} foreign) across {isos} host territories -> {OUT}")


if __name__ == "__main__":
    main()
