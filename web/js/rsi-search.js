/* RSI Potent Global Search UI & Instant Multi-Token Ranking Engine
 * Seamlessly upgrades #rsi-search-dialog across all 182 pages (including /map/).
 * Harbor Ink Light & Dark modes · iOS / TikTok WebView keyboard-safe · Zero external deps.
 */
(() => {
  'use strict';
  if (window.__rsiSearchInit) return;
  window.__rsiSearchInit = true;

  const doc = document.documentElement;
  const pathname = location.pathname || '/';
  const isMapPage =
    pathname === '/map' ||
    pathname.startsWith('/map/') ||
    pathname === '/embed' ||
    pathname.startsWith('/embed/') ||
    Boolean(document.body?.classList.contains('deck')) ||
    Boolean(document.body?.classList.contains('embed'));

  // Capture ?ask=... early before Command Deck save() can touch URL params
  const initialAskParam = (() => {
    try {
      const q = new URLSearchParams(location.search).get('ask');
      return q ? q.trim().slice(0, 600) : '';
    } catch {
      return '';
    }
  })();

  const CATEGORIES = ['All', 'Countries', 'Actors', 'Maritime', 'Reports', 'Weapons', 'Pages'];

  const TRENDING_CHIPS = [
    'Eritrea',
    'Sudan',
    'Iran',
    'Strait of Hormuz',
    'Bab al-Mandab',
    'Assab',
    'RSF',
    'Fano',
    'Suez Canal',
  ];

  const CORE_ISOS = new Set([
    'ERI', 'ETH', 'SDN', 'YEM', 'SOM', 'DJI', 'EGY', 'SAU', 'SSD', 'KEN', 'UGA',
    'IRN', 'ISR', 'PSE', 'ARE', 'OMN', 'QAT', 'BHR', 'KWT', 'IRQ', 'SYR', 'LBN', 'JOR',
  ]);

  const STOP_WORDS = new Set([
    'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'why', 'what', 'how', 'who', 'whom', 'when', 'where', 'which',
    'do', 'does', 'did', 'can', 'could', 'would', 'should', 'will',
    'in', 'on', 'at', 'to', 'for', 'of', 'with', 'from', 'by', 'about',
    'as', 'into', 'over', 'between', 'against', 'and', 'or', 'but', 'if',
    'this', 'that', 'these', 'those', 'there', 'their', 'its', 'has', 'have', 'had',
  ]);

  const QUESTION_LEAD_RE = /^(why|what|how|who|when|where|which|explain|compare|summarize|analyze|assess|describe|is|are|was|were|did|does|do|can|could|will|should)\b/i;

  // Abbreviation, spelling & regional alias dictionary
  const ALIAS_MAP = {
    eri: ['eritrea'],
    eritrea: ['eri'],
    eriteria: ['eritrea'],
    ertrea: ['eritrea'],
    eth: ['ethiopia'],
    ethiopia: ['eth'],
    sdn: ['sudan'],
    sudan: ['sdn'],
    yem: ['yemen'],
    yemen: ['yem'],
    som: ['somalia'],
    somalia: ['som'],
    dji: ['djibouti'],
    djibouti: ['dji'],
    egy: ['egypt'],
    egypt: ['egy'],
    sau: ['saudi arabia'],
    ksa: ['saudi arabia'],
    saudi: ['saudi arabia'],
    irn: ['iran'],
    iran: ['irn'],
    isr: ['israel'],
    israel: ['isr'],
    gaza: ['gaza strip', 'palestine'],
    palestine: ['gaza', 'pse'],
    pse: ['gaza', 'palestine'],
    uae: ['united arab emirates'],
    are: ['united arab emirates'],
    assab: ['port of assab', 'aseb'],
    aseb: ['port of assab', 'assab'],
    massawa: ['port of massawa', 'mitswa'],
    mitswa: ['port of massawa', 'massawa'],
    masawa: ['port of massawa', 'massawa'],
    edf: ['eritrean defense forces'],
    endf: ['ethiopian national defense force'],
    rsf: ['rapid support forces'],
    saf: ['sudanese armed forces'],
    fano: ['amhara fano militias', 'fano militias'],
    tdf: ['tigray defense forces'],
    tplf: ['tigray peoples liberation front'],
    tigray: ['tigray defense forces', 'tigray peoples liberation front'],
    houthi: ['ansar allah', 'houthis'],
    houthis: ['ansar allah', 'houthi'],
    huthi: ['ansar allah', 'houthi'],
    ansar: ['ansar allah', 'houthi'],
    'ansar allah': ['houthi', 'houthis'],
    hormuz: ['strait of hormuz'],
    hurmuz: ['strait of hormuz'],
    mandab: ['bab al mandab', 'bab el mandab'],
    mandeb: ['bab al mandab', 'bab el mandab'],
    'bab el mandeb': ['bab al mandab', 'bab el mandab'],
    'bab al mandab': ['bab el mandeb', 'bab el mandab'],
    'bab el mandab': ['bab al mandab', 'bab el mandeb'],
    suez: ['suez canal'],
    hodeidah: ['port of hodeidah', 'hudaydah'],
    hudaydah: ['port of hodeidah', 'hodeidah'],
    shabaab: ['al shabaab'],
    shabab: ['al shabaab'],
    ola: ['oromo liberation army'],
    stc: ['southern transitional council'],
    centcom: ['us centcom', '5th fleet'],
    aspides: ['eunavfor aspides'],
    uav: ['drone', 'loitering'],
    drone: ['uav', 'loitering'],
    asbm: ['anti ship ballistic'],
    ascm: ['anti ship cruise'],
  };

  // Rich built-in fallback index (100% real verified RSI routes; merges seamlessly with /snapshots/search-index.json)
  const FALLBACK_ITEMS = [
    // --- Countries ---
    { title: 'Eritrea', category: 'Countries', kind: 'Country Dossier', iso: 'ERI', url: '/publications/country-dossiers/ERI.html', boost: 15,
      keywords: 'eri eritrea asmara massawa assab aseb zoba red sea littoral edf pfdj country baseline dossier',
      summary: 'Country baseline dossier: Asmara, Massawa & Assab ports, EDF force posture, and Red Sea littoral baselines.' },
    { title: 'Ethiopia', category: 'Countries', kind: 'Country Dossier', iso: 'ETH', url: '/publications/country-dossiers/ETH.html', boost: 15,
      keywords: 'eth ethiopia addis ababa tigray amhara oromia afar endf fano tdf tplf ola red sea access corridor',
      summary: 'Country baseline dossier: Federal force posture, Tigray/Amhara/Oromia dynamics, and maritime access corridors.' },
    { title: 'Sudan', category: 'Countries', kind: 'Country Dossier', iso: 'SDN', url: '/publications/country-dossiers/SDN.html', boost: 15,
      keywords: 'sdn sudan khartoum port sudan darfur kordofan rsf saf war humanitarian red sea coast',
      summary: 'Country baseline dossier: SAF–RSF conflict theaters, Port Sudan hub, Darfur frontlines, and supply routes.' },
    { title: 'Yemen', category: 'Countries', kind: 'Country Dossier', iso: 'YEM', url: '/publications/country-dossiers/YEM.html', boost: 15,
      keywords: 'yem yemen sanaa aden hodeidah hudaydah houthi ansar allah stc plc bab al mandab marib',
      summary: 'Country baseline dossier: Ansar Allah (Houthi) littoral posture, Aden/Hodeidah ports, and maritime strike corridors.' },
    { title: 'Somalia', category: 'Countries', kind: 'Country Dossier', iso: 'SOM', url: '/publications/country-dossiers/SOM.html', boost: 14,
      keywords: 'som somalia mogadishu berbera bosaso kismayo puntland somaliland al shabaab sna aussom',
      summary: 'Country baseline dossier: Federal governance, One-Somalia maritime framework, Al-Shabaab theaters, and littoral ports.' },
    { title: 'Djibouti', category: 'Countries', kind: 'Country Dossier', iso: 'DJI', url: '/publications/country-dossiers/DJI.html', boost: 14,
      keywords: 'dji djibouti doraleh chabelley camp lemonnier foreign bases bab al mandab ethiopia railway',
      summary: 'Country baseline dossier: Bab al-Mandab strategic anchorage, Doraleh container gateway, and foreign military bases.' },
    { title: 'Egypt', category: 'Countries', kind: 'Country Dossier', iso: 'EGY', url: '/publications/country-dossiers/EGY.html', boost: 14,
      keywords: 'egy egypt cairo suez canal port said sinai rafah eaf red sea northern terminus',
      summary: 'Country baseline dossier: Suez Canal Authority transit baselines, Sinai/Red Sea posture, and EAF readiness.' },
    { title: 'Saudi Arabia', category: 'Countries', kind: 'Country Dossier', iso: 'SAU', url: '/publications/country-dossiers/SAU.html', boost: 14,
      keywords: 'sau ksa saudi arabia riyadh jeddah yanbu jizan neom red sea gulf air defense',
      summary: 'Country baseline dossier: Jeddah & Yanbu Red Sea terminals, oil/pipeline corridors, and air-defense coverage.' },
    { title: 'South Sudan', category: 'Countries', kind: 'Country Dossier', iso: 'SSD', url: '/publications/country-dossiers/SSD.html', boost: 11,
      keywords: 'ssd south sudan juba oil pipeline port sudan sspdf splm io white army',
      summary: 'Country baseline dossier: Nile basin export pipeline links to Port Sudan and internal security actors.' },
    { title: 'Kenya', category: 'Countries', kind: 'Country Dossier', iso: 'KEN', url: '/publications/country-dossiers/KEN.html', boost: 11,
      keywords: 'ken kenya nairobi mombasa lamu lapsset kdf east africa corridor',
      summary: 'Country baseline dossier: Mombasa/Lamu Indian Ocean gateways, KDF deployments, and Horn trade corridors.' },
    { title: 'Uganda', category: 'Countries', kind: 'Country Dossier', iso: 'UGA', url: '/publications/country-dossiers/UGA.html', boost: 10,
      keywords: 'uga uganda kampala updf great lakes east africa regional deployments',
      summary: 'Country baseline dossier: UPDF regional operations, Great Lakes logistics, and Nile riparian dynamics.' },
    { title: 'Iran', category: 'Countries', kind: 'Theater Focus', iso: 'IRN', url: '/map/?dim=military&at=53.69,32.43,5.0,0', boost: 14,
      keywords: 'irn iran tehran irgc bandar abbas kharg island strait of hormuz persian gulf ballistic missiles drones',
      summary: 'Command Deck theater focus: Persian Gulf, Strait of Hormuz, IRGC missile/UAV architecture, and regional proxies.' },
    { title: 'Israel', category: 'Countries', kind: 'Theater Focus', iso: 'ISR', url: '/map/?dim=military&at=34.85,31.42,7.0,0', boost: 14,
      keywords: 'isr israel tel aviv jerusalem eilat gaza levant idf red sea long range strikes air defense',
      summary: 'Command Deck theater focus: Levant front, Port of Eilat disruption, long-range strike corridors, and air defense.' },
    { title: 'Gaza Strip & Levant Theater', category: 'Countries', kind: 'Theater Focus', iso: 'PSE', url: '/map/?dim=military&at=34.45,31.42,8.2,0', boost: 12,
      keywords: 'gaza palestine pse rafah levant israel conflict humanitarian maritime spillover',
      summary: 'Command Deck theater focus: Gaza–Levant escalation linkages to Red Sea maritime interdiction and regional strikes.' },
    { title: 'United Arab Emirates', category: 'Countries', kind: 'Theater Focus', iso: 'ARE', url: '/map/?dim=economic&at=54.37,24.45,6.4,0', boost: 11,
      keywords: 'are uae emirates abu dhabi dubai jebel ali fujairah dp world port networks airlift logistics',
      summary: 'Command Deck theater focus: Fujairah bypass terminal, littoral port investments, and regional airlift hubs.' },

    // --- Maritime (Chokepoints & Ports) ---
    { title: 'Bab al-Mandab Strait', category: 'Maritime', kind: 'Chokepoint', iso: 'YEM', url: '/map/?dim=economic&at=43.33,12.58,7.6,0', boost: 15,
      keywords: 'bab al mandab bab el mandeb bab el mandab mandeb mandab mayyun perim strait red sea chokepoint critical ukmto marad',
      summary: 'CRITICAL chokepoint: Southern Red Sea gateway between Yemen, Djibouti & Eritrea; live UKMTO/MARAD & transit tracking.' },
    { title: 'Strait of Hormuz', category: 'Maritime', kind: 'Chokepoint', iso: 'IRN', url: '/map/?dim=economic&at=56.27,26.57,7.2,0', boost: 15,
      keywords: 'strait of hormuz hormuz hurmuz persian gulf iran oman bandar abbas oil tanker lng chokepoint elevated',
      summary: 'ELEVATED chokepoint: Persian Gulf energy artery linking Kharg Island, Bandar Abbas, and Arabian Sea lanes.' },
    { title: 'Suez Canal (Port Said – Suez)', category: 'Maritime', kind: 'Chokepoint', iso: 'EGY', url: '/map/?dim=economic&at=32.55,29.97,7.6,0', boost: 15,
      keywords: 'suez suez canal port said egypt sca container diversion cape of good hope tonnage chokepoint',
      summary: 'Chokepoint Watch: ~47.6 daily transits (-36% vs 2023 baseline); ULCV container diversions via Cape of Good Hope.' },
    { title: 'Port of Assab', category: 'Maritime', kind: 'Littoral Port', iso: 'ERI', url: '/map/?dim=economic&at=42.74,13.01,9.0,0', boost: 14,
      keywords: 'assab aseb eritrea port red sea southern littoral bab al mandab ethiopia access elevated caution',
      summary: 'Eritrea southern Red Sea port (Elevated Caution): Strategic proximity to Bab al-Mandab and Afar littoral corridor.' },
    { title: 'Port of Massawa', category: 'Maritime', kind: 'Littoral Port', iso: 'ERI', url: '/map/?dim=economic&at=39.45,15.61,9.0,0', boost: 14,
      keywords: 'massawa mitswa eritrea port red sea dahlak archipelago asmara corridor littoral',
      summary: 'Eritrea primary Red Sea commercial port & naval anchorage facing the Dahlak Archipelago.' },
    { title: 'Port Sudan', category: 'Maritime', kind: 'Littoral Port', iso: 'SDN', url: '/map/?dim=economic&at=37.22,19.62,8.8,0', boost: 13,
      keywords: 'port sudan pzu sudan red sea port disrupted high risk saf administrative capital maritime',
      summary: 'Sudan Red Sea gateway (Disrupted / High Risk): Wartime administrative hub and lifeline for oil & aid logistics.' },
    { title: 'Port of Djibouti / Doraleh', category: 'Maritime', kind: 'Littoral Port', iso: 'DJI', url: '/map/?dim=economic&at=43.15,11.60,9.0,0', boost: 12,
      keywords: 'djibouti doraleh port container ethiopia transit corridor red sea gateway',
      summary: 'Primary container transshipment & Ethiopian hinterland gateway at the entrance to Bab al-Mandab.' },
    { title: 'Jeddah Islamic Port', category: 'Maritime', kind: 'Littoral Port', iso: 'SAU', url: '/map/?dim=economic&at=39.15,21.47,8.8,0', boost: 11,
      keywords: 'jeddah saudi arabia red sea port mawani rsgt container hub',
      summary: 'Primary northern Red Sea container & Ro-Ro transshipment gateway on the Saudi littoral.' },
    { title: 'Port of Hodeidah', category: 'Maritime', kind: 'Littoral Port', iso: 'YEM', url: '/map/?dim=economic&at=42.95,14.80,8.8,0', boost: 12,
      keywords: 'hodeidah hudaydah al hudaydah yemen red sea port dark ships ais spoofing houthi',
      summary: 'Yemen Red Sea littoral port monitored for dark-ship AIS activity, fuel imports, and coastal launch sites.' },
    { title: 'Port of Aden', category: 'Maritime', kind: 'Littoral Port', iso: 'YEM', url: '/map/?dim=economic&at=45.02,12.79,8.8,0', boost: 11,
      keywords: 'aden yemen gulf of aden port elevated caution maritime advisory',
      summary: 'Gulf of Aden strategic port (Elevated Caution) on the eastern approach to Bab al-Mandab.' },
    { title: 'Port of Berbera', category: 'Maritime', kind: 'Littoral Port', iso: 'SOM', url: '/map/?dim=economic&at=45.01,10.44,8.8,0', boost: 11,
      keywords: 'berbera somalia somaliland gulf of aden port corridor dp world',
      summary: 'Gulf of Aden deepwater port corridor linked to Ethiopian trade and Red Sea maritime access debates.' },
    { title: 'Port of Mogadishu', category: 'Maritime', kind: 'Littoral Port', iso: 'SOM', url: '/map/?dim=economic&at=45.34,2.03,8.8,0', boost: 10,
      keywords: 'mogadishu somalia indian ocean port elevated caution',
      summary: 'Federal Republic of Somalia primary Indian Ocean maritime gateway.' },
    { title: 'Cape of Good Hope Diversion Bypass', category: 'Maritime', kind: 'Chokepoint', iso: 'ZAF', url: '/maritime/#mirror', boost: 10,
      keywords: 'cape of good hope diversion rerouting suez bypass container tonnage portwatch mirror',
      summary: 'PortWatch Diversion Mirror comparing Suez Canal throughput against Cape of Good Hope rerouted tonnage.' },
    { title: 'Turkish Straits (Bosphorus & Dardanelles)', category: 'Maritime', kind: 'Chokepoint', iso: 'TUR', url: '/map/?dim=economic&at=29.07,41.12,7.2,0', boost: 9,
      keywords: 'turkish straits bosphorus dardanelles istanbul black sea grain energy chokepoint',
      summary: 'ELEVATED chokepoint linking Black Sea grain/energy exports to the Eastern Mediterranean and Suez.' },
    { title: 'Maritime Monitor', category: 'Maritime', kind: 'Dashboard', iso: '', url: '/maritime/', boost: 12,
      keywords: 'maritime monitor 14 chokepoints 208 ports diversion mirror cables ukmo marad shipping advisories',
      summary: 'Live tracking across 14 global chokepoints, 208 monitored ports, subsea cables, and maritime advisories.' },

    // --- Actors ---
    { title: 'Eritrean Defense Forces (EDF)', category: 'Actors', kind: 'State Military', iso: 'ERI', url: '/actors/edf/', boost: 14,
      keywords: 'edf eritrean defense forces eritrea eri military army asmara red sea littoral',
      summary: 'National armed forces of the State of Eritrea; coastal defense, mechanized corps, and border posture.' },
    { title: 'Rapid Support Forces (RSF)', category: 'Actors', kind: 'Paramilitary', iso: 'SDN', url: '/actors/rsf/', boost: 14,
      keywords: 'rsf rapid support forces sudan sdn darfur khartoum paramilitary hemedti',
      summary: 'Sudanese paramilitary force contesting Khartoum, Darfur, and Kordofan against the Sudanese Armed Forces.' },
    { title: 'Sudanese Armed Forces (SAF)', category: 'Actors', kind: 'State Military', iso: 'SDN', url: '/actors/saf/', boost: 13,
      keywords: 'saf sudanese armed forces sudan sdn port sudan khartoum army burhan',
      summary: 'State armed forces of Sudan operating from Port Sudan and central Nile River strongholds.' },
    { title: 'Decentralized Amhara Fano Militias (Fano)', category: 'Actors', kind: 'Non-State Actor', iso: 'ETH', url: '/actors/fano-militias/', boost: 14,
      keywords: 'fano amhara militias ethiopia eth insurgency regional armed group gondar gojjam wollo',
      summary: 'Decentralized armed insurgency across Ethiopia’s Amhara region contesting ENDF control.' },
    { title: 'Tigray Defense Forces (TDF)', category: 'Actors', kind: 'Regional Force', iso: 'ETH', url: '/actors/tdf/', boost: 13,
      keywords: 'tdf tigray defense forces tigray ethiopia eth mekelle tplf northern front',
      summary: 'Armed force in Tigray, northern Ethiopia, positioned along the Eritrean and Amhara borderlands.' },
    { title: 'Tigray People\'s Liberation Front (TPLF)', category: 'Actors', kind: 'Political / Armed', iso: 'ETH', url: '/actors/tplf/', boost: 11,
      keywords: 'tplf tigray peoples liberation front mekelle ethiopia eth',
      summary: 'Political-military organization headquartered in Mekelle, Tigray region of Ethiopia.' },
    { title: 'Ethiopian National Defense Force (ENDF)', category: 'Actors', kind: 'State Military', iso: 'ETH', url: '/actors/endf/', boost: 13,
      keywords: 'endf ethiopian national defense force ethiopia eth addis ababa army air force',
      summary: 'Federal armed forces of Ethiopia active across Amhara, Oromia, and Horn border deployments.' },
    { title: 'Oromo Liberation Army (OLA)', category: 'Actors', kind: 'Non-State Actor', iso: 'ETH', url: '/actors/ola/', boost: 11,
      keywords: 'ola oromo liberation army oromia ethiopia eth armed group',
      summary: 'Insurgent armed movement operating across western and southern Oromia in Ethiopia.' },
    { title: 'Ansar Allah (Houthi Movement)', category: 'Actors', kind: 'Non-State Actor', iso: 'YEM', url: '/actors/ansar-allah-houthis/', boost: 14,
      keywords: 'ansar allah houthi houthis huthi yemen yem sanaa hodeidah red sea maritime missiles drones asbm',
      summary: 'Yemeni politico-military movement controlling Sanaa & Hodeidah; conducts anti-ship ballistic/UAV strikes in the Red Sea.' },
    { title: 'Al-Shabaab', category: 'Actors', kind: 'Insurgent Group', iso: 'SOM', url: '/actors/al-shabaab/', boost: 13,
      keywords: 'al shabaab shabaab shabab somalia som mogadishu insurgent militant',
      summary: 'Jihadist insurgent organization active across south-central Somalia and borderlands.' },
    { title: 'Somali National Army (SNA)', category: 'Actors', kind: 'State Military', iso: 'SOM', url: '/actors/sna/', boost: 11,
      keywords: 'sna somali national army somalia som mogadishu federal military',
      summary: 'Federal military of Somalia conducting counter-insurgency operations with AUSSOM and partners.' },
    { title: 'Southern Transitional Council (STC)', category: 'Actors', kind: 'Regional Force', iso: 'YEM', url: '/actors/stc-yemen/', boost: 11,
      keywords: 'stc southern transitional council yemen yem aden socotra southern forces',
      summary: 'Southern Yemeni political-military faction aligned around Aden, Gulf of Aden coast, and Socotra.' },
    { title: 'Egyptian Armed Forces (EAF)', category: 'Actors', kind: 'State Military', iso: 'EGY', url: '/actors/eaf/', boost: 11,
      keywords: 'eaf egyptian armed forces egypt egy cairo suez navy air force',
      summary: 'Armed forces of Egypt securing the Suez Canal, Sinai peninsula, and northern Red Sea fleet.' },
    { title: 'Saudi Armed Forces', category: 'Actors', kind: 'State Military', iso: 'SAU', url: '/actors/saudi-armed-forces/', boost: 11,
      keywords: 'saudi armed forces sau ksa riyadh air defense royal navy red sea',
      summary: 'Armed forces of the Kingdom of Saudi Arabia defending Red Sea & Gulf energy infrastructure.' },
    { title: 'U.S. CENTCOM & 5th Fleet', category: 'Actors', kind: 'Coalition Force', iso: 'USA', url: '/actors/centcom-us5thfleet/', boost: 12,
      keywords: 'centcom us 5th fleet fifth fleet usa bahrain prosperity guardian red sea naval escort',
      summary: 'U.S. Central Command and Naval Forces Central Command operating out of Bahrain across the Red Sea & Gulf.' },
    { title: 'EUNAVFOR ASPIDES', category: 'Actors', kind: 'Coalition Force', iso: 'EUR', url: '/actors/eunavfor-aspides/', boost: 11,
      keywords: 'eunavfor aspides eu european union naval force red sea gulf of aden escort',
      summary: 'European Union defensive maritime security mission protecting merchant shipping through Bab al-Mandab.' },
    { title: 'Combined Maritime Forces (CMF Bahrain)', category: 'Actors', kind: 'Coalition Force', iso: 'BHR', url: '/actors/cmf-bahrain/', boost: 10,
      keywords: 'cmf combined maritime forces bahrain ctf 153 red sea coalition',
      summary: 'Multinational naval partnership headquartered in Bahrain overseeing Red Sea & Gulf task forces.' },
    { title: 'Djibouti Foreign Military Bases', category: 'Actors', kind: 'Strategic Hub', iso: 'DJI', url: '/actors/djibouti-foreign-bases/', boost: 11,
      keywords: 'djibouti foreign bases camp lemonnier pla support base france japan italy bab al mandab',
      summary: 'Cluster of U.S., Chinese, French, Japanese, and Italian military installations guarding Bab al-Mandab.' },
    { title: 'Darfur Joint Force', category: 'Actors', kind: 'Armed Coalition', iso: 'SDN', url: '/actors/darfur-joint-force/', boost: 10,
      keywords: 'darfur joint force sudan sdn el fasher al fashir armed movements',
      summary: 'Coalition of Darfur armed movements aligned against RSF advances around El Fasher.' },
    { title: 'Actor Directory', category: 'Actors', kind: 'Directory', iso: '', url: '/actors/', boost: 11,
      keywords: 'actor directory 1447 entities state militaries militias factions constellation',
      summary: 'Browse 1,447+ tracked state militaries, non-state forces, coalitions, and maritime operators.' },

    // --- Reports & Exhibits ---
    { title: 'Red Sea Chokepoint & Littoral Port Vulnerability Baseline (2024–2026)', category: 'Reports', kind: 'Flagship Report', iso: '', url: '/reports/red-sea-chokepoint-maritime-risk-baseline-2026/', boost: 14,
      keywords: 'wp-2026-01 report flagship maritime risk chokepoint bab al mandab suez port vulnerability baseline',
      summary: 'RSI-WP-2026-01: Empirical baseline of Red Sea transit diversions, insurance shocks, and littoral port stress.' },
    { title: 'Military Airlift & Cross-Border Logistics Telemetry', category: 'Reports', kind: 'Flagship Report', iso: '', url: '/reports/horn-of-africa-red-sea-military-airlift-telemetry/', boost: 13,
      keywords: 'wp-2026-02 monograph report airlift telemetry ads-b cargo flights horn of africa sudan sahel logistics',
      summary: 'RSI-WP-2026-02: ADS-B tracking of military airlift bridges across the Red Sea, Horn of Africa, and Sahel.' },
    { title: 'Subsea Fiber-Optic Chokepoints, Energy Pipelines & Littoral Resilience', category: 'Reports', kind: 'Flagship Report', iso: '', url: '/reports/subsea-cables-energy-terminals-critical-infrastructure-red-sea/', boost: 13,
      keywords: 'wp-2026-03 monograph report subsea cables fiber optic pipelines energy terminals bab al mandab suez',
      summary: 'RSI-WP-2026-03: Vulnerability mapping of Europe–Asia subsea cables and Red Sea energy terminals.' },
    { title: 'Information Operations, GNSS Spoofing & Synthetic Media Verification', category: 'Reports', kind: 'Flagship Report', iso: '', url: '/reports/information-operations-synthetic-media-red-sea-theater/', boost: 13,
      keywords: 'wp-2026-04 monograph report information operations gnss spoofing gps jamming synthetic media verification',
      summary: 'RSI-WP-2026-04: Forensic analysis of GNSS/AIS spoofing, maritime disinformation, and Berkeley Protocol debunking.' },
    { title: 'Suez Forensic Verification Exhibit', category: 'Reports', kind: 'Forensic Exhibit', iso: 'EGY', url: '/exhibits/suez/', boost: 11,
      keywords: 'suez exhibit forensic satellite imagery verification debunking canal',
      summary: 'Annotated satellite & telemetry verification exhibit covering Suez Canal traffic and incident claims.' },
    { title: 'Reports & Dossiers', category: 'Reports', kind: 'Index', iso: '', url: '/reports/', boost: 11,
      keywords: 'reports dossiers monographs wp-2026-01 wp-2026-02 wp-2026-03 wp-2026-04 pdf research',
      summary: 'Full catalog of Red Sea Intelligence flagship reports, working papers, and downloadable PDFs.' },
    { title: 'Publications Index', category: 'Reports', kind: 'Index', iso: '', url: '/publications/', boost: 10,
      keywords: 'publications index country dossiers monographs references archives',
      summary: 'Unified index of all 11 country baseline dossiers, monographs, and reference chronologies.' },

    // --- Weapons & Range Systems ---
    { title: 'Palestine-2 Ballistic Missile (2,150 km)', category: 'Weapons', kind: 'Ballistic Missile', iso: 'YEM', url: '/map/?dim=military&at=44.21,15.37,5.2,0', boost: 12,
      keywords: 'palestine 2 ballistic missile 2150 km yemen houthi ansar allah range simulator weapon',
      summary: 'Long-range ballistic missile (~2,150 km reach from Sanaa); interactive geodesic range available on Command Deck.' },
    { title: 'Toufan / Ghadr-Derivative MRBM (1,950 km)', category: 'Weapons', kind: 'Ballistic Missile', iso: 'YEM', url: '/map/?dim=military&at=44.21,15.37,5.2,0', boost: 11,
      keywords: 'toufan ghadr ballistic missile mrbm 1950 km yemen iran range weapon',
      summary: 'Medium-range ballistic missile (~1,950 km); regional reach across Red Sea, Levant, and Gulf theaters.' },
    { title: 'Quds-4 Land-Attack Cruise Missile (2,000 km)', category: 'Weapons', kind: 'Cruise Missile', iso: 'YEM', url: '/map/?dim=military&at=44.21,15.37,5.4,0', boost: 11,
      keywords: 'quds 4 cruise missile 2000 km yemen houthi iran weapon range',
      summary: 'Long-range land-attack cruise missile (~2,000 km) tracked in Red Sea & Levant strike corridors.' },
    { title: 'Asef Anti-Ship Ballistic Missile (450 km)', category: 'Weapons', kind: 'ASBM', iso: 'YEM', url: '/map/?dim=military&at=43.33,12.58,6.8,0', boost: 12,
      keywords: 'asef fateh 313 asbm anti ship ballistic missile 450 km bab al mandab red sea weapon',
      summary: 'Fateh-313 derived anti-ship ballistic missile (~450 km) threatening Bab al-Mandab and southern Red Sea lanes.' },
    { title: 'Al-Mandab-2 / Sayyad ASCM (300 km)', category: 'Weapons', kind: 'Cruise Missile', iso: 'YEM', url: '/map/?dim=military&at=43.33,12.58,7.0,0', boost: 11,
      keywords: 'al mandab 2 sayyad ascm anti ship cruise missile 300 km red sea hodeidah weapon',
      summary: 'Coastal anti-ship cruise missile (~300 km) covering the Bab al-Mandab Strait and Gulf of Aden approaches.' },
    { title: 'Burkan-3 / Zulfiqar Ballistic Missile (1,200 km)', category: 'Weapons', kind: 'Ballistic Missile', iso: 'YEM', url: '/map/?dim=military&at=44.21,15.37,5.6,0', boost: 10,
      keywords: 'burkan 3 zulfiqar ballistic missile 1200 km yemen weapon range',
      summary: 'Extended-range ballistic missile (~1,200 km) tracked in Red Sea and Arabian Peninsula engagements.' },
    { title: 'P-15 Termit (SS-N-2 Styx) Coastal ASCM (80 km)', category: 'Weapons', kind: 'Coastal ASCM', iso: 'ERI', url: '/map/?dim=military&at=41.0,14.5,6.8,0', boost: 10,
      keywords: 'p-15 termit styx coastal anti ship missile 80 km eritrea edf massawa assab weapon',
      summary: 'Coastal anti-ship missile system (~80 km) associated with Red Sea littoral defense batteries.' },
    { title: 'Shahed-136 / Wa\'id One-Way Attack UAV', category: 'Weapons', kind: 'Loitering UAV', iso: 'IRN', url: '/map/?dim=military&at=51.39,28.5,5.0,0', boost: 12,
      keywords: 'shahed 136 waid drone uav loitering munition iran yemen red sea hormuz weapon',
      summary: 'Long-range delta-wing one-way attack UAV (~2,000 km class) deployed across Gulf, Levant, and Red Sea theaters.' },

    // --- Core Pages ---
    { title: 'Command Deck — Live 3D OSINT Globe', category: 'Pages', kind: 'Workspace', iso: '', url: '/map/', boost: 13,
      keywords: 'command deck interactive map 3d globe theaters corridors layers flights ships military economic political sociological',
      summary: 'Interactive 3D OSINT Command Deck covering 45+ countries, live AIS/ADS-B feeds, corridors, and range simulator.' },
    { title: 'Event Ledger', category: 'Pages', kind: 'Database', iso: '', url: '/events/', boost: 11,
      keywords: 'event ledger verified events berkeley protocol incident log timeline corroboration',
      summary: 'Structured log of corroborated military, maritime, and political incidents under Berkeley Protocol standards.' },
    { title: 'Districts & Subnational Regions', category: 'Pages', kind: 'Database', iso: '', url: '/districts/', boost: 10,
      keywords: 'districts regions woredas admin-3 admin-2 admin-1 subnational ethiopia sudan somalia yemen',
      summary: 'Subnational control and corridor tracking across Horn of Africa districts and woredas.' },
    { title: 'Forensic Exhibits', category: 'Pages', kind: 'Archive', iso: '', url: '/exhibits/', boost: 10,
      keywords: 'forensic exhibits satellite imagery verification visual evidence debunks',
      summary: 'Curated visual forensics and open-source verification exhibits.' },
    { title: 'Verification Workbench', category: 'Pages', kind: 'Tool', iso: '', url: '/verify/', boost: 10,
      keywords: 'verify verification workbench berkeley protocol claim check forensic osint tool',
      summary: 'Interactive evidence verification workflow applying Berkeley Protocol corroboration criteria.' },
    { title: 'Founding Charter', category: 'Pages', kind: 'Governance', iso: '', url: '/charter/', boost: 11,
      keywords: 'founding charter governance editorial policy mandate independence one-somalia neutrality',
      summary: 'Institutional founding charter, editorial independence standards, and territorial naming conventions.' },
    { title: 'Methodology & Corrections Log', category: 'Pages', kind: 'Governance', iso: '', url: '/methodology/', boost: 11,
      keywords: 'methodology corrections log berkeley protocol codebook source registry corroboration',
      summary: 'Open-source intelligence verification methodology, confidence tiers, source registry, and corrections log.' },
    { title: 'Press & Media Kit', category: 'Pages', kind: 'Media', iso: '', url: '/press/', boost: 10,
      keywords: 'press media kit fact sheet pdf embed citations contact redseaintel',
      summary: 'Institutional fact sheet, print briefs, citation templates, and media embed guidance.' },
  ];

  // --- Normalization & Fuzzy Helpers ---
  function norm(str) {
    return String(str || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/['’`]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function normalizeUrl(u, item) {
    let url = String(u || '').trim();
    if (!url && item && Number.isFinite(Number(item.lon)) && Number.isFinite(Number(item.lat))) {
      url = `/map/?dim=economic&at=${Number(item.lon).toFixed(3)},${Number(item.lat).toFixed(3)},7.5,0`;
    }
    if (!url) return '';
    if (/^https?:\/\//i.test(url)) return url;
    if (!url.startsWith('/')) url = '/' + url;
    if (url === '/index.html') url = '/';
    else if (url.endsWith('/index.html')) url = url.slice(0, -'index.html'.length);
    return url;
  }

  function inferCategory(rawCat, url) {
    const c = norm(rawCat);
    const u = String(url || '').toLowerCase();
    if (/^(countr|dossier|nation|state|theater)/.test(c) || u.includes('/country-dossiers/')) return 'Countries';
    if (/^(weapon|missile|uav|drone|ordnance|arms|sam|artillery|system|munition)/.test(c)) return 'Weapons';
    if (/^(maritime|port|chokepoint|strait|canal|shipping|cable|vessel|corridor)/.test(c) || u.startsWith('/maritime')) return 'Maritime';
    if (/^(actor|faction|militia|military|entity|org|group|force|coalition)/.test(c) || u.startsWith('/actors/')) return 'Actors';
    if (/^(report|monograph|paper|brief|publication|exhibit|event|analysis|study)/.test(c) ||
        u.startsWith('/reports/') || u.startsWith('/publications/monographs/') || u.startsWith('/exhibits/') || u.startsWith('/events/')) {
      return 'Reports';
    }
    if (u.startsWith('/publications/') && !u.includes('/country-dossiers/')) return 'Reports';
    return 'Pages';
  }

  function inferKind(cat, raw, url, summary) {
    const explicit = raw.kind || raw.subtype || raw.badge;
    if (explicit && String(explicit).trim()) {
      const s = String(explicit).trim();
      return s.charAt(0).toUpperCase() + s.slice(1);
    }
    const rawC = norm(raw.c || raw.category || raw.type || '');
    const u = String(url || '').toLowerCase();
    const sum = String(summary || '');
    if (rawC === 'corridor') return 'Corridor';
    if (rawC === 'event' || u.startsWith('/events/')) return 'Verified Event';
    if (cat === 'Countries') {
      return u.includes('/country-dossiers/') ? 'Country Dossier' : 'Country Profile';
    }
    if (cat === 'Maritime') {
      if (/strategic chokepoint/i.test(sum)) return 'Chokepoint';
      if (/monitored red sea port/i.test(sum)) return 'Littoral Port';
      if (/major airport/i.test(sum)) return 'Airport';
      if (/port/i.test(sum)) return 'Port';
      return 'Maritime';
    }
    if (cat === 'Actors') {
      return (u.startsWith('/actors/') && !u.includes('#')) ? 'Actor Dossier' : 'Actor';
    }
    if (cat === 'Reports') {
      if (u.startsWith('/exhibits/')) return 'Forensic Exhibit';
      if (u.includes('/monographs/') || /working paper/i.test(sum)) return 'Monograph';
      return 'Report';
    }
    if (cat === 'Weapons') return 'Weapon System';
    return 'Page';
  }

  function extractIsos(raw) {
    const list = Array.isArray(raw) ? raw : String(raw || '').split(/[\s,;/|]+/);
    const out = [];
    for (const tok of list) {
      const clean = tok.trim().toUpperCase();
      if (/^[A-Z]{2,3}$/.test(clean) && !out.includes(clean)) out.push(clean);
    }
    return out;
  }

  function prepareItem(raw) {
    const title = String(raw.title || raw.name || raw.label || raw.t || raw.id || '').trim();
    const url = normalizeUrl(raw.url || raw.href || raw.path || raw.u, raw);
    if (!title || !url) return null;

    const rawCat = raw.category || raw.type || raw.c || raw.kind || raw.section || raw.group || '';
    const category = inferCategory(rawCat, url);
    const summary = String(raw.summary || raw.subtitle || raw.description || raw.desc || raw.snippet || raw.note || raw.s || '').trim();
    const kind = inferKind(category, raw, url, summary);
    const isoList = extractIsos(raw.iso || raw.iso3 || raw.country_iso || raw.isos || raw.code);
    const iso = isoList[0] || '';
    const kwRaw = Array.isArray(raw.keywords)
      ? raw.keywords.join(' ')
      : [raw.keywords, raw.aliases, raw.tags, raw.aka, raw.k, raw.country, raw.region, raw.id].flat().filter(Boolean).join(' ');

    const titleNorm = norm(title);
    const titleWords = titleNorm ? titleNorm.split(' ') : [];
    const isoNormList = isoList.map((x) => x.toLowerCase());
    const catNorm = norm(category + ' ' + kind);
    const kwNorm = norm(kwRaw);
    const sumNorm = norm(summary);
    const haystack = [titleNorm, isoNormList.join(' '), catNorm, kwNorm, sumNorm].filter(Boolean).join(' ');
    const wordPool = Array.from(new Set(
      [...titleWords, ...isoNormList, ...(kwNorm ? kwNorm.split(' ').slice(0, 24) : [])].filter((w) => w.length >= 3)
    ));

    // Institutional priority boost (Primary Country Dossiers, Flagship Reports, Chokepoints, Core Actors & Entities)
    let boost = Number(raw.boost ?? raw.priority ?? raw.weight ?? 0);
    if (!Number.isFinite(boost)) boost = 0;
    if (boost === 0) {
      const uLower = url.toLowerCase();
      if (category === 'Countries') {
        boost = uLower.includes('/country-dossiers/') ? 15 : (CORE_ISOS.has(iso) ? 13 : 8);
      } else if (category === 'Maritime') {
        if (kind === 'Chokepoint') boost = 15;
        else if (kind === 'Littoral Port') boost = 13;
        else if (kind === 'Corridor') boost = CORE_ISOS.has(iso) ? 7 : 5;
        else boost = CORE_ISOS.has(iso) ? 8 : 5;
      } else if (category === 'Reports') {
        if (uLower.startsWith('/reports/') && uLower !== '/reports/' && !uLower.includes('/references')) boost = 14;
        else if (uLower.includes('/monographs/') || uLower.startsWith('/exhibits/')) boost = 12;
        else if (uLower.startsWith('/events/')) boost = 8;
        else boost = 10;
      } else if (category === 'Actors') {
        const hasDossier = uLower.startsWith('/actors/') && uLower !== '/actors/' && !uLower.includes('#');
        boost = hasDossier ? (CORE_ISOS.has(iso) ? 13 : 10) : (CORE_ISOS.has(iso) ? 6 : 4);
      } else if (category === 'Weapons') {
        boost = CORE_ISOS.has(iso) ? 9 : 6;
      } else {
        boost = 9;
      }
    }
    boost = Math.max(0, Math.min(18, boost));

    return {
      title,
      url,
      category,
      kind,
      iso,
      isoList,
      summary,
      titleNorm,
      titleWords,
      isoNormList,
      catNorm,
      kwNorm,
      sumNorm,
      haystack,
      wordPool,
      boost,
      dedupeKey: `${url.toLowerCase()}|${category}|${titleNorm}`,
    };
  }

  // Fast bounded Damerau-Levenshtein distance (returns maxDist + 1 early on mismatch)
  function editDist(a, b, maxDist) {
    const la = a.length;
    const lb = b.length;
    if (Math.abs(la - lb) > maxDist) return maxDist + 1;
    if (a === b) return 0;
    const prev = new Array(lb + 1);
    const curr = new Array(lb + 1);
    for (let j = 0; j <= lb; j++) prev[j] = j;
    for (let i = 1; i <= la; i++) {
      curr[0] = i;
      let rowMin = curr[0];
      const ca = a.charCodeAt(i - 1);
      for (let j = 1; j <= lb; j++) {
        const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
        let v = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
        if (i > 1 && j > 1 && ca === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) {
          v = Math.min(v, prev[j - 2] + 1);
        }
        curr[j] = v;
        if (v < rowMin) rowMin = v;
      }
      if (rowMin > maxDist) return maxDist + 1;
      for (let j = 0; j <= lb; j++) prev[j] = curr[j];
    }
    return prev[lb];
  }

  function hasBoundedTerm(haystack, term, exactWord) {
    const padded = ' ' + haystack + ' ';
    if (exactWord) return padded.includes(' ' + term + ' ');
    // Tokens <= 4 chars require word-start match to prevent false mid-word collisions (e.g. T-iran-a, So-mali-a, d-isr-upted, v-eri-fied)
    return term.length <= 4 ? padded.includes(' ' + term) : haystack.includes(term);
  }

  function tokenMatchesText(tok, item, allowFuzzy) {
    if (hasBoundedTerm(item.haystack, tok, tok.length <= 2)) return 1;
    const alts = ALIAS_MAP[tok];
    if (alts) {
      for (let i = 0; i < alts.length; i++) {
        const alt = alts[i];
        if (hasBoundedTerm(item.haystack, alt, alt.length <= 3)) return 0.9;
      }
    }
    if (allowFuzzy && tok.length >= 4) {
      const maxD = tok.length >= 7 ? 2 : 1;
      for (let i = 0; i < item.wordPool.length; i++) {
        const w = item.wordPool[i];
        if (Math.abs(w.length - tok.length) <= maxD && editDist(tok, w, maxD) <= maxD) {
          return 0.78;
        }
      }
    }
    return 0;
  }

  function isQuestionLike(rawQuery, qNorm, tokens) {
    if (!qNorm) return false;
    if (rawQuery.includes('?')) return true;
    if (tokens.length >= 3 && QUESTION_LEAD_RE.test(qNorm)) return true;
    if (tokens.length >= 5) return true;
    return false;
  }

  function scoreItem(item, qNorm, tokens, contentTokens, phraseAliases, allowFuzzy) {
    if (!qNorm) return item.boost;

    let base = 0;

    // Tier 1: Exact title match (100)
    if (item.titleNorm === qNorm) {
      base = 100;
    }
    // Tier 2: Exact ISO match (95)
    else if (qNorm.length >= 2 && qNorm.length <= 3 && item.isoNormList.includes(qNorm)) {
      base = 95;
    }
    // Tier 3: Title startsWith (85)
    else if (item.titleNorm.startsWith(qNorm)) {
      base = 85;
    }
    // Tier 4: Word-boundary title match (70..78) & exact/prefix phrase-alias title match
    else if ((' ' + item.titleNorm + ' ').includes(' ' + qNorm + ' ')) {
      base = 78;
    } else if ((' ' + item.titleNorm).includes(' ' + qNorm)) {
      base = 74;
    } else if (tokens.length > 0 && tokens.every((t) => item.titleWords.some((w) => w.startsWith(t)))) {
      base = 72;
    } else if (phraseAliases.length > 0 && phraseAliases.some((a) => item.titleNorm === a)) {
      base = 92;
    } else if (phraseAliases.length > 0 && phraseAliases.some((a) => item.titleNorm.startsWith(a) || (' ' + item.titleNorm + ' ').includes(' ' + a + ' '))) {
      base = 74;
    }

    // Tier 5: All-tokens match across title + ISO + category + keywords + summary (50..64)
    if (base === 0 && tokens.length > 0) {
      let allHit = true;
      let titleHits = 0;
      let isoHits = 0;
      let exactWeight = 0;
      for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i];
        const m = tokenMatchesText(t, item, allowFuzzy);
        if (!m) {
          allHit = false;
          break;
        }
        exactWeight += m;
        if (hasBoundedTerm(item.titleNorm, t, false)) titleHits++;
        if (item.isoNormList.includes(t)) isoHits++;
      }
      if (allHit) {
        base = 50 + Math.round((exactWeight / tokens.length) * 6) + Math.min(8, titleHits * 4 + isoHits * 4);
      }
    }

    // Tier 6: Fuzzy substring / alias / typo / multi-word content match (30..44)
    if (base === 0) {
      if (hasBoundedTerm(item.titleNorm, qNorm, false)) {
        base = 44;
      } else if (hasBoundedTerm(item.haystack, qNorm, false)) {
        base = 38;
      } else if (phraseAliases.length > 0 && phraseAliases.some((a) => hasBoundedTerm(item.haystack, a, a.length <= 3))) {
        base = 36;
      } else if (contentTokens.length > 0) {
        let matched = 0;
        let titleBonus = 0;
        for (let i = 0; i < contentTokens.length; i++) {
          const ct = contentTokens[i];
          const m = tokenMatchesText(ct, item, allowFuzzy);
          if (m > 0) {
            matched += m;
            if (item.titleNorm === ct) titleBonus += 8;
            else if (hasBoundedTerm(item.titleNorm, ct, false) || item.isoNormList.includes(ct)) titleBonus += 4;
          }
        }
        if (matched > 0) {
          const ratio = matched / contentTokens.length;
          if (contentTokens.length === 1 || ratio >= 0.45 || titleBonus >= 4) {
            base = 30 + Math.round(ratio * 10) + Math.min(8, titleBonus);
          }
        }
      }
    }

    if (base === 0) return 0;

    // Apply boost cleanly so Country Dossiers, Flagship Reports, Chokepoints & Core Actors rise cleanly
    let priority = item.boost;
    if (base === 95 && item.category === 'Countries') priority += 7;
    if (base >= 70 && item.titleWords.includes(qNorm)) priority += 4;
    if (base >= 70 && item.titleWords.length <= 4) priority += 3;
    if (item.titleNorm === qNorm && item.category === 'Countries') priority += 4;
    return base + priority;
  }

  // --- Index Store ---
  let items = FALLBACK_ITEMS.map(prepareItem).filter(Boolean);
  let indexLoaded = false;
  let indexLoading = null;
  let remoteCount = 0;

  function adoptLiveIndex(rawRows) {
    const seen = new Map();
    const out = [];
    // When full live search-index.json is available (>=50 records), use it authoritatively without creating duplicate fallback cards
    const useAuthoritative = rawRows.length >= 50;
    const sourceList = useAuthoritative ? rawRows : [...rawRows, ...FALLBACK_ITEMS];

    for (let i = 0; i < sourceList.length; i++) {
      const raw = sourceList[i];
      const prepared = raw && raw.dedupeKey ? raw : prepareItem(raw);
      if (!prepared) continue;
      if (seen.has(prepared.dedupeKey)) continue;
      seen.set(prepared.dedupeKey, prepared);
      out.push(prepared);
    }

    // Ensure Gaza Strip & key thematic hubs remain discoverable even if only corridors exist
    if (useAuthoritative) {
      const hasGazaCountry = out.some((x) => x.category === 'Countries' && (x.titleNorm.includes('gaza') || x.titleNorm.includes('palestine') || x.iso === 'PSE'));
      if (!hasGazaCountry) {
        const gazaFb = FALLBACK_ITEMS.find((x) => x.iso === 'PSE');
        if (gazaFb) {
          const p = prepareItem(gazaFb);
          if (p) out.push(p);
        }
      }
    }

    items = out;
  }

  async function ensureIndex() {
    if (indexLoaded) return items;
    if (indexLoading) return indexLoading;
    indexLoading = (async () => {
      try {
        const res = await fetch('/snapshots/search-index.json', { credentials: 'omit' });
        if (res.ok) {
          const data = await res.json();
          const rows = Array.isArray(data)
            ? data
            : (data.items || data.entries || data.records || data.results || data.data || []);
          if (Array.isArray(rows) && rows.length > 0) {
            remoteCount = rows.length;
            adoptLiveIndex(rows);
            indexLoaded = true;
          }
        }
      } catch {}
      indexLoading = null;
      return items;
    })();
    return indexLoading;
  }

  function rankQuery(rawQuery) {
    const qNorm = norm(rawQuery);
    const tokens = qNorm ? qNorm.split(' ').filter(Boolean) : [];
    const contentTokens = tokens.filter((t) => !STOP_WORDS.has(t) && t.length >= 2);
    const effectiveContent = contentTokens.length ? contentTokens : tokens;
    const phraseAliases = [];
    if (qNorm && ALIAS_MAP[qNorm]) phraseAliases.push(...ALIAS_MAP[qNorm]);
    if (tokens.length === 1 && ALIAS_MAP[tokens[0]]) {
      for (const a of ALIAS_MAP[tokens[0]]) {
        if (!phraseAliases.includes(a)) phraseAliases.push(a);
      }
    }

    const runPass = (allowFuzzy) => {
      const counts = { All: 0, Countries: 0, Actors: 0, Maritime: 0, Reports: 0, Weapons: 0, Pages: 0 };
      const scored = [];
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const s = scoreItem(it, qNorm, tokens, effectiveContent, phraseAliases, allowFuzzy);
        if (s > 0) {
          scored.push({ item: it, score: s });
          counts.All++;
          if (counts[it.category] != null) counts[it.category]++;
        }
      }
      return { counts, scored };
    };

    // Pass 1: ultra-fast exact/prefix/alias pass (~1-2ms across 2,460 records)
    let pass = runPass(false);
    // Pass 2: bounded Damerau-Levenshtein typo tolerance only when fast pass has no strong match
    const topFast = pass.scored.reduce((m, x) => (x.score > m ? x.score : m), 0);
    if (qNorm && (pass.scored.length === 0 || (pass.scored.length < 4 && topFast < 70)) && effectiveContent.some((t) => t.length >= 4)) {
      pass = runPass(true);
    }

    pass.scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.item.boost !== a.item.boost) return b.item.boost - a.item.boost;
      return a.item.title.localeCompare(b.item.title);
    });

    return {
      qNorm,
      tokens,
      contentTokens: effectiveContent,
      isQuestion: isQuestionLike(rawQuery, qNorm, tokens),
      counts: pass.counts,
      scored: pass.scored,
    };
  }

  // --- Safe <mark> Highlighting ---
  function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function appendHighlighted(parent, text, rawTokens) {
    const str = String(text || '');
    if (!str) return;
    const terms = Array.from(new Set(
      (rawTokens || []).map((t) => String(t || '').trim()).filter((t) => t.length >= 2 && (rawTokens.length === 1 || !['al', 'el', 'of', 'in', 'to'].includes(t.toLowerCase())))
    )).sort((a, b) => b.length - a.length).slice(0, 8);

    if (!terms.length) {
      parent.textContent = str;
      return;
    }
    const re = new RegExp('(' + terms.map(escapeRegex).join('|') + ')', 'gi');
    const parts = str.split(re);
    const lowerSet = new Set(terms.map((t) => t.toLowerCase()));
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (!part) continue;
      if (lowerSet.has(part.toLowerCase())) {
        const mark = document.createElement('mark');
        mark.className = 'rsi-s-mark';
        mark.textContent = part;
        parent.appendChild(mark);
      } else {
        parent.appendChild(document.createTextNode(part));
      }
    }
  }

  // --- RSI Command Assistant Launch (On-Map Live Drawer OR /map/?ask=...) ---
  function launchCommandAssistant(queryText) {
    const q = String(queryText || '').trim();
    if (!q) return;

    const canRunInline =
      isMapPage &&
      window.Terminal &&
      typeof window.Terminal.panel === 'function' &&
      window.Terminal.panels &&
      typeof window.Terminal.panels['RSI Command Assistant'] === 'function';

    if (!canRunInline) {
      closeSearch(false);
      location.href = '/map/?ask=' + encodeURIComponent(q);
      return;
    }

    closeSearch(false);
    try { window.RSIMobileMap?.closeSheet?.(false); } catch {}
    try { window.Terminal.panel('RSI Command Assistant', true); } catch {}

    // Fill #ask and trigger Ask AI · Free cleanly
    let tries = 0;
    const fillAndRun = () => {
      tries++;
      const askInput = document.querySelector('#drawer #ask, #ask');
      const aiBtn = document.querySelector('#drawer #freeAI, #freeAI');
      if (askInput) {
        askInput.value = q;
        askInput.dispatchEvent(new Event('input', { bubbles: true }));
        try { askInput.focus({ preventScroll: true }); } catch {}
        if (aiBtn && !aiBtn.disabled) {
          aiBtn.click();
        }
        return;
      }
      if (tries < 15) setTimeout(fillAndRun, 60);
    };
    setTimeout(fillAndRun, 40);
  }

  // Auto-handle /map/?ask=<encoded-query> arrivals
  if (isMapPage && initialAskParam) {
    let attempts = 0;
    const bootAsk = () => {
      attempts++;
      const ready =
        window.Terminal &&
        typeof window.Terminal.panel === 'function' &&
        window.Terminal.panels &&
        typeof window.Terminal.panels['RSI Command Assistant'] === 'function';
      if (ready) {
        launchCommandAssistant(initialAskParam);
        return;
      }
      if (attempts < 70) setTimeout(bootAsk, 120);
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => setTimeout(bootAsk, 180), { once: true });
    } else {
      setTimeout(bootAsk, 180);
    }
  }

  // --- Seamless On-Map Fly Navigation for /map/?... Results ---
  function tryHandleMapLink(url, event) {
    if (!isMapPage || !window.RSI_DECK_HOOK) return false;
    try {
      const target = new URL(url, location.origin);
      if (target.origin !== location.origin) return false;
      if (!(target.pathname === '/map' || target.pathname === '/map/')) return false;
      const at = target.searchParams.get('at');
      const dim = target.searchParams.get('dim');
      if (!at) return false;
      const parts = at.split(',').map(Number);
      if (parts.length < 3 || !parts.slice(0, 3).every(Number.isFinite)) return false;

      if (event) event.preventDefault();
      closeSearch(false);
      try { window.Terminal?.show?.(0); } catch {}
      if (dim && typeof window.RSI_DECK_HOOK.setDim === 'function') {
        try { window.RSI_DECK_HOOK.setDim(dim); } catch {}
      }
      if (typeof window.RSI_DECK_HOOK.flyTo === 'function') {
        window.RSI_DECK_HOOK.flyTo(parts[0], parts[1], parts[2], Number.isFinite(parts[3]) ? parts[3] : 0);
      }
      try { window.RSI_DECK_HOOK.render?.(); } catch {}
      return true;
    } catch {
      return false;
    }
  }

  // --- Inject Institutional Harbor Ink Search CSS (Light + Dark + Mobile/WebView Bulletproof) ---
  function injectStyles() {
    if (document.getElementById('rsi-search-css')) return;
    const style = document.createElement('style');
    style.id = 'rsi-search-css';
    style.textContent = `
html.rsi-search-open,body.rsi-search-open{overflow:hidden!important;overscroll-behavior:none}

#rsi-search-dialog.rsi-search-upgraded{
  padding:0;
  border:1px solid var(--rule);
  border-top:3px solid var(--ox);
  border-radius:12px;
  background:var(--s);
  color:var(--ink);
  width:min(640px,calc(100vw - 28px));
  max-width:calc(100vw - 20px);
  max-height:min(78dvh,680px);
  margin:7vh auto auto;
  overflow:hidden;
  box-shadow:0 24px 64px rgba(11,15,20,.28),0 4px 16px rgba(11,15,20,.1);
}
[data-theme="dark"] #rsi-search-dialog.rsi-search-upgraded{
  box-shadow:0 28px 72px rgba(0,0,0,.68),0 4px 18px rgba(0,0,0,.45);
}
#rsi-search-dialog.rsi-search-upgraded[open]{
  display:flex;
  flex-direction:column;
  animation:rsiSearchPop 150ms cubic-bezier(.22,1,.36,1);
}
#rsi-search-dialog.rsi-search-upgraded::backdrop{
  background:rgba(11,15,20,.56);
  backdrop-filter:blur(4px);
  -webkit-backdrop-filter:blur(4px);
}
[data-theme="dark"] #rsi-search-dialog.rsi-search-upgraded::backdrop{
  background:rgba(4,7,11,.76);
}

/* Header & Search Input */
#rsi-search-dialog.rsi-search-upgraded .rsi-s-head{
  flex:none;
  display:flex;
  align-items:center;
  gap:8px;
  margin:0;
  padding:12px 14px 10px;
  background:var(--leaf);
  border-bottom:1px solid var(--rule);
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-inputwrap{
  flex:1;
  min-width:0;
  display:flex;
  align-items:center;
  gap:8px;
  min-height:44px;
  padding:0 8px 0 12px;
  background:var(--s);
  border:1.5px solid var(--rule);
  border-radius:8px;
  transition:border-color 140ms ease,box-shadow 140ms ease;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-inputwrap:focus-within{
  border-color:var(--ox);
  box-shadow:0 0 0 3px rgba(174,57,41,.14);
}
[data-theme="dark"] #rsi-search-dialog.rsi-search-upgraded .rsi-s-inputwrap:focus-within{
  box-shadow:0 0 0 3px rgba(243,143,119,.2);
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-icon{
  flex:none;
  display:inline-flex;
  color:var(--mute);
}
#rsi-search-dialog.rsi-search-upgraded input[type="search"]#rsi-search-input{
  flex:1;
  min-width:0;
  width:100%;
  min-height:42px;
  padding:6px 2px;
  margin:0;
  border:0;
  border-radius:0;
  background:transparent;
  color:var(--ink);
  font:500 16px/1.3 var(--fu)!important;
  outline:none;
  -webkit-appearance:none;
  appearance:none;
}
#rsi-search-dialog.rsi-search-upgraded input[type="search"]#rsi-search-input::-webkit-search-cancel-button{
  -webkit-appearance:none;
  appearance:none;
}
#rsi-search-dialog.rsi-search-upgraded input[type="search"]#rsi-search-input::placeholder{
  color:var(--mute);
  opacity:.85;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-clear{
  flex:none;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  min-width:34px;
  min-height:34px;
  width:34px;
  height:34px;
  padding:0;
  border:0;
  border-radius:6px;
  background:transparent;
  color:var(--mute);
  font:600 16px/1 var(--fu);
  -webkit-tap-highlight-color:transparent;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-clear:hover,
#rsi-search-dialog.rsi-search-upgraded .rsi-s-clear:active{
  background:var(--u);
  color:var(--ink);
}
#rsi-search-dialog.rsi-search-upgraded button#rsi-search-close{
  flex:none;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  min-width:44px;
  min-height:44px;
  width:44px;
  height:44px;
  padding:0;
  border:1px solid var(--rule);
  border-radius:8px;
  background:var(--s);
  color:var(--ink);
  font:400 22px/1 var(--fu);
  -webkit-tap-highlight-color:transparent;
  transition:border-color 140ms ease,background-color 140ms ease,color 140ms ease;
}
#rsi-search-dialog.rsi-search-upgraded button#rsi-search-close:hover,
#rsi-search-dialog.rsi-search-upgraded button#rsi-search-close:active{
  border-color:var(--ox);
  background:var(--u);
  color:var(--ox);
}

/* Category Filter Pills */
#rsi-search-dialog.rsi-search-upgraded .rsi-s-cats{
  flex:none;
  display:flex;
  align-items:center;
  gap:6px;
  padding:8px 14px;
  background:var(--leaf);
  border-bottom:1px solid var(--rule);
  overflow-x:auto;
  scrollbar-width:none;
  -webkit-overflow-scrolling:touch;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-cats::-webkit-scrollbar{display:none}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-cat{
  flex:none;
  display:inline-flex;
  align-items:center;
  gap:5px;
  min-height:34px;
  min-width:auto;
  padding:0 11px;
  border:1px solid var(--rule);
  border-radius:999px;
  background:var(--s);
  color:var(--mute);
  font:600 12px/1 var(--fu);
  white-space:nowrap;
  -webkit-tap-highlight-color:transparent;
  transition:border-color 130ms ease,background-color 130ms ease,color 130ms ease;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-cat:hover{
  border-color:var(--ox);
  color:var(--ink);
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-cat[aria-pressed="true"]{
  border-color:var(--ox);
  background:var(--ox);
  color:#FFFFFF;
}
[data-theme="dark"] #rsi-search-dialog.rsi-search-upgraded .rsi-s-cat[aria-pressed="true"]{
  color:#0B0F14;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-cat.is-zero{
  opacity:.52;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-cnt{
  font:600 10.5px/1 var(--fm);
  padding:2px 5px;
  border-radius:999px;
  background:var(--u);
  color:var(--mute);
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-cat[aria-pressed="true"] .rsi-s-cnt{
  background:rgba(255,255,255,.22);
  color:inherit;
}
[data-theme="dark"] #rsi-search-dialog.rsi-search-upgraded .rsi-s-cat[aria-pressed="true"] .rsi-s-cnt{
  background:rgba(11,15,20,.22);
}

/* Scrollable Results Area */
#rsi-search-dialog.rsi-search-upgraded #rsi-search-results{
  flex:1 1 auto;
  min-height:0;
  max-height:none;
  display:flex;
  flex-direction:column;
  gap:6px;
  padding:10px 14px 12px;
  overflow-y:auto;
  overscroll-behavior:contain;
  -webkit-overflow-scrolling:touch;
  background:var(--s);
}

/* Trending Quick-Search Chips */
#rsi-search-dialog.rsi-search-upgraded .rsi-s-trending{
  padding:2px 0 8px;
  border-bottom:1px solid var(--rule);
  margin-bottom:4px;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-sec-label{
  font:600 10.5px/1.2 var(--fm);
  letter-spacing:.09em;
  text-transform:uppercase;
  color:var(--mute);
  margin:2px 0 8px;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-chips{
  display:flex;
  flex-wrap:wrap;
  gap:6px;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-chip{
  display:inline-flex;
  align-items:center;
  min-height:36px;
  min-width:auto;
  padding:0 11px;
  border:1px solid var(--rule);
  border-radius:999px;
  background:var(--leaf);
  color:var(--ink);
  font:500 12.5px/1 var(--fu);
  white-space:nowrap;
  -webkit-tap-highlight-color:transparent;
  transition:border-color 130ms ease,background-color 130ms ease,color 130ms ease;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-chip:hover,
#rsi-search-dialog.rsi-search-upgraded .rsi-s-chip:active{
  border-color:var(--ox);
  background:var(--u);
  color:var(--ox);
}

/* Result Cards (>= 48px tap height) */
#rsi-search-dialog.rsi-search-upgraded .rsi-s-group{
  font:600 10.5px/1.2 var(--fm);
  letter-spacing:.09em;
  text-transform:uppercase;
  color:var(--ox);
  margin:6px 0 2px;
}
#rsi-search-dialog.rsi-search-upgraded #rsi-search-results a.rsi-s-item{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  min-height:54px;
  padding:10px 12px;
  border:1px solid var(--rule);
  border-radius:8px;
  background:var(--leaf);
  color:var(--ink);
  text-decoration:none;
  -webkit-tap-highlight-color:transparent;
  transition:border-color 120ms ease,background-color 120ms ease,transform 100ms ease;
}
#rsi-search-dialog.rsi-search-upgraded #rsi-search-results a.rsi-s-item:hover,
#rsi-search-dialog.rsi-search-upgraded #rsi-search-results a.rsi-s-item.is-active{
  border-color:var(--ox);
  background:var(--u);
  text-decoration:none;
}
#rsi-search-dialog.rsi-search-upgraded #rsi-search-results a.rsi-s-item.is-active{
  box-shadow:inset 3px 0 0 var(--ox);
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-main{
  flex:1;
  min-width:0;
  display:flex;
  flex-direction:column;
  gap:3px;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-meta{
  display:flex;
  align-items:center;
  flex-wrap:wrap;
  gap:5px;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-badge{
  display:inline-flex;
  align-items:center;
  padding:2px 6px;
  border-radius:4px;
  font:600 10px/1.1 var(--fm);
  letter-spacing:.05em;
  text-transform:uppercase;
  border:1px solid var(--rule);
  background:var(--s);
  color:var(--mute);
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-badge.cat-countries{
  border-color:rgba(174,57,41,.35);
  background:rgba(174,57,41,.1);
  color:var(--ox);
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-badge.cat-maritime{
  border-color:rgba(7,91,131,.35);
  background:rgba(7,91,131,.1);
  color:var(--b,#075B83);
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-badge.cat-actors{
  border-color:rgba(140,50,66,.35);
  background:rgba(140,50,66,.1);
  color:var(--status-contested,var(--ox));
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-badge.cat-reports{
  border-color:rgba(15,103,95,.35);
  background:rgba(15,103,95,.1);
  color:var(--teal,#0F675F);
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-badge.cat-weapons{
  border-color:rgba(121,69,0,.35);
  background:rgba(121,69,0,.1);
  color:var(--a,#794500);
}
[data-theme="dark"] #rsi-search-dialog.rsi-search-upgraded .rsi-s-badge.cat-countries{background:rgba(243,143,119,.14);border-color:rgba(243,143,119,.35)}
[data-theme="dark"] #rsi-search-dialog.rsi-search-upgraded .rsi-s-badge.cat-maritime{background:rgba(56,189,248,.14);border-color:rgba(56,189,248,.35)}
[data-theme="dark"] #rsi-search-dialog.rsi-search-upgraded .rsi-s-badge.cat-actors{background:rgba(243,166,170,.14);border-color:rgba(243,166,170,.35)}
[data-theme="dark"] #rsi-search-dialog.rsi-search-upgraded .rsi-s-badge.cat-reports{background:rgba(45,212,191,.14);border-color:rgba(45,212,191,.35)}
[data-theme="dark"] #rsi-search-dialog.rsi-search-upgraded .rsi-s-badge.cat-weapons{background:rgba(245,158,11,.15);border-color:rgba(245,158,11,.35)}

#rsi-search-dialog.rsi-search-upgraded .rsi-s-iso{
  display:inline-flex;
  align-items:center;
  padding:2px 5px;
  border-radius:4px;
  border:1px solid var(--rule);
  background:var(--s);
  color:var(--ink);
  font:700 10px/1.1 var(--fm);
  letter-spacing:.06em;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-kind{
  font:500 10.5px/1.1 var(--fm);
  color:var(--mute);
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-title{
  font:600 14.5px/1.28 var(--fu);
  color:var(--ink);
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-sum{
  margin:0;
  font:400 12.5px/1.35 var(--fu);
  color:var(--mute);
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-arrow{
  flex:none;
  font:600 15px/1 var(--fm);
  color:var(--mute);
  transition:transform 120ms ease,color 120ms ease;
}
#rsi-search-dialog.rsi-search-upgraded #rsi-search-results a.rsi-s-item:hover .rsi-s-arrow,
#rsi-search-dialog.rsi-search-upgraded #rsi-search-results a.rsi-s-item.is-active .rsi-s-arrow{
  color:var(--ox);
  transform:translateX(2px);
}
#rsi-search-dialog.rsi-search-upgraded mark.rsi-s-mark{
  background:rgba(174,57,41,.17);
  color:inherit;
  border-radius:3px;
  padding:0 2px;
  font-weight:700;
}
[data-theme="dark"] #rsi-search-dialog.rsi-search-upgraded mark.rsi-s-mark{
  background:rgba(243,143,119,.26);
  color:#FFF;
}

/* Prominent Ask RSI Command Assistant CTA */
#rsi-search-dialog.rsi-search-upgraded button.rsi-s-ask{
  width:100%;
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  min-height:52px;
  padding:10px 14px;
  text-align:left;
  border:1.5px solid var(--ox);
  border-radius:9px;
  background:rgba(174,57,41,.09);
  color:var(--ink);
  cursor:pointer;
  -webkit-tap-highlight-color:transparent;
  transition:background-color 130ms ease,border-color 130ms ease,box-shadow 130ms ease;
}
[data-theme="dark"] #rsi-search-dialog.rsi-search-upgraded button.rsi-s-ask{
  background:rgba(243,143,119,.13);
}
#rsi-search-dialog.rsi-search-upgraded button.rsi-s-ask:hover,
#rsi-search-dialog.rsi-search-upgraded button.rsi-s-ask.is-active{
  background:var(--ox);
  color:#FFFFFF;
  box-shadow:0 4px 14px rgba(174,57,41,.28);
}
[data-theme="dark"] #rsi-search-dialog.rsi-search-upgraded button.rsi-s-ask:hover,
[data-theme="dark"] #rsi-search-dialog.rsi-search-upgraded button.rsi-s-ask.is-active{
  color:#0B0F14;
}
#rsi-search-dialog.rsi-search-upgraded button.rsi-s-ask.is-hero{
  background:var(--ox);
  color:#FFFFFF;
  box-shadow:0 4px 14px rgba(174,57,41,.26);
}
[data-theme="dark"] #rsi-search-dialog.rsi-search-upgraded button.rsi-s-ask.is-hero{
  color:#0B0F14;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-ask-body{
  flex:1;
  min-width:0;
  display:flex;
  flex-direction:column;
  gap:2px;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-ask-title{
  font:700 13.5px/1.28 var(--fu);
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-ask-sub{
  font:500 11px/1.25 var(--fm);
  opacity:.82;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-ask-bar{
  flex:none;
  padding:8px 14px 10px;
  border-top:1px solid var(--rule);
  background:var(--leaf);
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-empty{
  padding:14px 8px 6px;
  text-align:center;
  color:var(--mute);
  font:500 13.5px/1.45 var(--fu);
}

/* Desktop Footer Hint */
#rsi-search-dialog.rsi-search-upgraded .rsi-s-foot{
  flex:none;
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:8px;
  padding:7px 14px;
  border-top:1px solid var(--rule);
  background:var(--leaf);
  color:var(--mute);
  font:500 11px/1.2 var(--fm);
}
#rsi-search-dialog.rsi-search-upgraded .rsi-s-foot kbd{
  padding:1px 4px;
  border:1px solid var(--rule);
  border-radius:3px;
  background:var(--s);
  color:var(--ink);
  font:600 10px/1 var(--fm);
}

/* Mobile iOS / TikTok WebView Keyboard-Safe Top-Anchored Modal */
@media (max-width:860px){
  #rsi-search-dialog.rsi-search-upgraded{
    position:fixed;
    top:calc(12px + env(safe-area-inset-top,0px));
    left:10px;
    right:10px;
    bottom:auto;
    margin:0 auto;
    width:calc(100vw - 20px);
    max-width:calc(100vw - 20px);
    max-height:var(--rsi-search-maxh,76dvh);
    border-radius:12px;
  }
  #rsi-search-dialog.rsi-search-upgraded .rsi-s-head{
    padding:10px 10px 8px;
  }
  #rsi-search-dialog.rsi-search-upgraded .rsi-s-cats{
    padding:7px 10px;
  }
  #rsi-search-dialog.rsi-search-upgraded #rsi-search-results{
    padding:8px 10px 10px;
  }
  #rsi-search-dialog.rsi-search-upgraded .rsi-s-ask-bar{
    padding:7px 10px 9px;
  }
  #rsi-search-dialog.rsi-search-upgraded .rsi-s-foot{
    display:none;
  }
}

@keyframes rsiSearchPop{
  from{opacity:.72;transform:translateY(-8px) scale(.985)}
  to{opacity:1;transform:translateY(0) scale(1)}
}
@media (prefers-reduced-motion:reduce){
  #rsi-search-dialog.rsi-search-upgraded[open]{animation:none!important}
}
@media print{
  #rsi-search-dialog.rsi-search-upgraded{display:none!important}
}
`.trim();
    (document.head || document.documentElement).appendChild(style);
  }

  // --- Dialog DOM Upgrade & State ---
  let dlg = null;
  let inputEl = null;
  let clearBtn = null;
  let closeBtn = null;
  let catsEl = null;
  let resultsEl = null;
  let askBarEl = null;
  let footCountEl = null;
  let lastTrigger = null;

  let activeCat = 'All';
  let activeIndex = -1;
  let selectableNodes = [];

  function syncDialogViewport() {
    if (!dlg) return;
    const vv = window.visualViewport;
    const vh = vv ? vv.height : window.innerHeight;
    if (vh && vh > 120) {
      const cap = Math.min(Math.round(vh * 0.76), Math.round(vh - 24));
      dlg.style.setProperty('--rsi-search-maxh', `${Math.max(220, cap)}px`);
    }
  }

  function ensureDialog() {
    if (dlg && document.body.contains(dlg)) return dlg;

    dlg = document.getElementById('rsi-search-dialog');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'rsi-search-dialog';
      dlg.setAttribute('aria-label', 'Global search');
      dlg.innerHTML =
        '<div class="rsi-s-head">' +
          '<input type="search" id="rsi-search-input" placeholder="Search countries, ports, actors, weapons, reports..." aria-label="Search query">' +
          '<button type="button" id="rsi-search-close" aria-label="Close search">×</button>' +
        '</div>' +
        '<div id="rsi-search-results"></div>';
      document.body.appendChild(dlg);
    }

    if (dlg.dataset.rsiSearchUpgraded === '1') {
      inputEl = document.getElementById('rsi-search-input');
      resultsEl = document.getElementById('rsi-search-results');
      return dlg;
    }

    dlg.dataset.rsiSearchUpgraded = '1';
    dlg.classList.add('rsi-search-upgraded');
    dlg.setAttribute('aria-label', 'Global intelligence search');

    // Clone #rsi-search-input & #rsi-search-close to strip legacy rsi-shell.js listeners cleanly
    const oldInput = dlg.querySelector('#rsi-search-input');
    const oldClose = dlg.querySelector('#rsi-search-close');
    const head = dlg.querySelector('.rsi-s-head') || document.createElement('div');
    head.className = 'rsi-s-head';

    inputEl = oldInput ? oldInput.cloneNode(true) : document.createElement('input');
    inputEl.id = 'rsi-search-input';
    inputEl.type = 'search';
    inputEl.autocomplete = 'off';
    inputEl.setAttribute('autocorrect', 'off');
    inputEl.setAttribute('autocapitalize', 'off');
    inputEl.spellcheck = false;
    inputEl.setAttribute('enterkeyhint', 'search');
    inputEl.setAttribute('role', 'combobox');
    inputEl.setAttribute('aria-autocomplete', 'list');
    inputEl.setAttribute('aria-expanded', 'true');
    inputEl.setAttribute('aria-controls', 'rsi-search-results');
    inputEl.placeholder = 'Search countries, ports, actors, weapons, reports...';

    clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'rsi-s-clear';
    clearBtn.setAttribute('aria-label', 'Clear search');
    clearBtn.textContent = '×';
    clearBtn.hidden = true;

    const wrap = document.createElement('div');
    wrap.className = 'rsi-s-inputwrap';
    wrap.innerHTML =
      '<span class="rsi-s-icon" aria-hidden="true">' +
        '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>' +
        '</svg>' +
      '</span>';
    wrap.appendChild(inputEl);
    wrap.appendChild(clearBtn);

    closeBtn = oldClose ? oldClose.cloneNode(true) : document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.id = 'rsi-search-close';
    closeBtn.setAttribute('aria-label', 'Close search');
    closeBtn.textContent = '×';

    head.replaceChildren(wrap, closeBtn);

    // Category filter pills strip
    catsEl = document.createElement('div');
    catsEl.className = 'rsi-s-cats';
    catsEl.setAttribute('role', 'group');
    catsEl.setAttribute('aria-label', 'Filter by category');
    for (const cat of CATEGORIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rsi-s-cat';
      btn.dataset.cat = cat;
      btn.setAttribute('aria-pressed', String(cat === activeCat));
      const lbl = document.createElement('span');
      lbl.textContent = cat;
      const cnt = document.createElement('span');
      cnt.className = 'rsi-s-cnt';
      cnt.textContent = '0';
      btn.append(lbl, cnt);
      catsEl.appendChild(btn);
    }

    resultsEl = dlg.querySelector('#rsi-search-results') || document.createElement('div');
    resultsEl.id = 'rsi-search-results';
    resultsEl.setAttribute('role', 'listbox');
    resultsEl.setAttribute('aria-label', 'Search results');

    // Sticky bottom Assistant CTA bar (visible right above mobile keyboard)
    askBarEl = document.createElement('div');
    askBarEl.className = 'rsi-s-ask-bar';
    askBarEl.hidden = true;

    // Desktop keyboard footer
    const foot = document.createElement('div');
    foot.className = 'rsi-s-foot';
    foot.innerHTML =
      '<span><kbd>↑</kbd><kbd>↓</kbd> Navigate · <kbd>↵</kbd> Open · <kbd>Esc</kbd> Close</span>' +
      '<span class="rsi-s-idxcount"></span>';
    footCountEl = foot.querySelector('.rsi-s-idxcount');

    dlg.replaceChildren(head, catsEl, resultsEl, askBarEl, foot);

    // Bind interactive events
    inputEl.addEventListener('input', () => {
      clearBtn.hidden = !inputEl.value;
      render();
    });

    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        if (!selectableNodes.length) return;
        e.preventDefault();
        setActiveIndex((activeIndex + 1) % selectableNodes.length);
      } else if (e.key === 'ArrowUp') {
        if (!selectableNodes.length) return;
        e.preventDefault();
        setActiveIndex((activeIndex - 1 + selectableNodes.length) % selectableNodes.length);
      } else if (e.key === 'Enter') {
        if (!selectableNodes.length) return;
        e.preventDefault();
        const target = selectableNodes[activeIndex >= 0 ? activeIndex : 0];
        if (target) target.click();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeSearch(true);
      }
    });

    clearBtn.addEventListener('click', () => {
      inputEl.value = '';
      clearBtn.hidden = true;
      activeCat = 'All';
      syncCategoryButtons();
      render();
      try { inputEl.focus({ preventScroll: true }); } catch {}
    });

    closeBtn.addEventListener('click', () => closeSearch(true));

    catsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.rsi-s-cat');
      if (!btn) return;
      activeCat = btn.dataset.cat || 'All';
      syncCategoryButtons();
      render();
    });

    // Backdrop tap to close
    dlg.addEventListener('click', (e) => {
      if (e.target !== dlg) return;
      const r = dlg.getBoundingClientRect();
      const outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      if (outside || e.target === dlg) {
        closeSearch(true);
      }
    });

    dlg.addEventListener('cancel', (e) => {
      e.preventDefault();
      closeSearch(true);
    });

    dlg.addEventListener('close', () => {
      doc.classList.remove('rsi-search-open');
      document.body?.classList.remove('rsi-search-open');
    });

    return dlg;
  }

  function syncCategoryButtons(counts) {
    if (!catsEl) return;
    for (const btn of catsEl.querySelectorAll('.rsi-s-cat')) {
      const cat = btn.dataset.cat;
      btn.setAttribute('aria-pressed', String(cat === activeCat));
      if (counts && counts[cat] != null) {
        const cntEl = btn.querySelector('.rsi-s-cnt');
        if (cntEl) cntEl.textContent = String(counts[cat]);
        btn.classList.toggle('is-zero', counts[cat] === 0 && cat !== 'All');
      }
    }
  }

  function setActiveIndex(idx) {
    for (let i = 0; i < selectableNodes.length; i++) {
      const el = selectableNodes[i];
      const on = i === idx;
      el.classList.toggle('is-active', on);
      el.setAttribute('aria-selected', String(on));
      if (on) {
        if (!el.id) el.id = `rsi-s-opt-${i}`;
        inputEl?.setAttribute('aria-activedescendant', el.id);
        try { el.scrollIntoView({ block: 'nearest' }); } catch {}
      }
    }
    activeIndex = idx;
    if (idx < 0) inputEl?.removeAttribute('aria-activedescendant');
  }

  function buildAssistantButton(rawQuery, isHero) {
    const clean = rawQuery.trim();
    const displayQ = clean.length > 68 ? clean.slice(0, 67) + '…' : clean;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rsi-s-ask' + (isHero ? ' is-hero' : '');
    btn.setAttribute('role', 'option');

    const body = document.createElement('div');
    body.className = 'rsi-s-ask-body';

    const title = document.createElement('span');
    title.className = 'rsi-s-ask-title';
    title.textContent = `✦ Ask RSI Command Assistant about "${displayQ}"`;

    const sub = document.createElement('span');
    sub.className = 'rsi-s-ask-sub';
    sub.textContent = isMapPage
      ? 'Open live AI & Berkeley Protocol ledger briefing in Command Assistant'
      : 'Launch live AI & public evidence briefing on Command Deck (/map/)';

    body.append(title, sub);

    const arrow = document.createElement('span');
    arrow.className = 'rsi-s-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '→';
    if (isHero) arrow.style.color = 'currentColor';

    btn.append(body, arrow);
    btn.addEventListener('click', () => launchCommandAssistant(clean));
    return btn;
  }

  function buildResultCard(it, highlightTokens) {
    const a = document.createElement('a');
    a.className = 'rsi-s-item';
    a.href = it.url;
    a.setAttribute('role', 'option');

    const main = document.createElement('div');
    main.className = 'rsi-s-main';

    const meta = document.createElement('div');
    meta.className = 'rsi-s-meta';

    const badge = document.createElement('span');
    badge.className = `rsi-s-badge cat-${it.category.toLowerCase()}`;
    badge.textContent = it.category;
    meta.appendChild(badge);

    if (it.iso) {
      const isoTag = document.createElement('span');
      isoTag.className = 'rsi-s-iso';
      isoTag.textContent = it.iso;
      meta.appendChild(isoTag);
    }

    if (it.kind && norm(it.kind) !== norm(it.category)) {
      const kindEl = document.createElement('span');
      kindEl.className = 'rsi-s-kind';
      kindEl.textContent = it.kind;
      meta.appendChild(kindEl);
    }

    const titleEl = document.createElement('div');
    titleEl.className = 'rsi-s-title';
    appendHighlighted(titleEl, it.title, highlightTokens);

    main.append(meta, titleEl);

    if (it.summary) {
      const sumEl = document.createElement('p');
      sumEl.className = 'rsi-s-sum';
      appendHighlighted(sumEl, it.summary, highlightTokens);
      main.appendChild(sumEl);
    }

    const arrow = document.createElement('span');
    arrow.className = 'rsi-s-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '→';

    a.append(main, arrow);

    a.addEventListener('click', (e) => {
      if (tryHandleMapLink(it.url, e)) return;
      closeSearch(false);
    });

    return a;
  }

  function render() {
    if (!resultsEl || !inputEl) return;
    const rawQuery = inputEl.value || '';
    const trimmed = rawQuery.trim();
    const ranked = rankQuery(rawQuery);
    syncCategoryButtons(ranked.counts);

    if (footCountEl) {
      const totalShown = activeCat === 'All' ? ranked.counts.All : (ranked.counts[activeCat] || 0);
      footCountEl.textContent = trimmed
        ? `${totalShown} match${totalShown === 1 ? '' : 'es'} · ${items.length} indexed`
        : `${items.length} records indexed${remoteCount ? ' · live index' : ''}`;
    }

    resultsEl.replaceChildren();
    askBarEl.replaceChildren();
    askBarEl.hidden = true;
    selectableNodes = [];
    activeIndex = -1;

    const filtered = activeCat === 'All'
      ? ranked.scored
      : ranked.scored.filter((x) => x.item.category === activeCat);

    // Empty query state: Trending Quick-Search Chips + Curated Highlights
    if (!trimmed) {
      const trendBox = document.createElement('div');
      trendBox.className = 'rsi-s-trending';
      const lbl = document.createElement('div');
      lbl.className = 'rsi-s-sec-label';
      lbl.textContent = 'Trending Intelligence Queries';
      const chipsWrap = document.createElement('div');
      chipsWrap.className = 'rsi-s-chips';
      for (const term of TRENDING_CHIPS) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'rsi-s-chip';
        chip.textContent = term;
        chip.addEventListener('click', () => {
          inputEl.value = term;
          clearBtn.hidden = false;
          activeCat = 'All';
          render();
          try { inputEl.focus({ preventScroll: true }); } catch {}
        });
        chipsWrap.appendChild(chip);
      }
      trendBox.append(lbl, chipsWrap);
      resultsEl.appendChild(trendBox);

      if (activeCat === 'All') {
        const groups = [
          { label: 'Core Country Dossiers & Theaters', filter: (x) => x.item.category === 'Countries', max: 5 },
          { label: 'Strategic Maritime Chokepoints & Ports', filter: (x) => x.item.category === 'Maritime', max: 5 },
          { label: 'Key Actors & Flagship Reports', filter: (x) => x.item.category === 'Actors' || x.item.category === 'Reports', max: 6 },
        ];
        for (const g of groups) {
          const rows = filtered.filter(g.filter).slice(0, g.max);
          if (!rows.length) continue;
          const h = document.createElement('div');
          h.className = 'rsi-s-group';
          h.textContent = g.label;
          resultsEl.appendChild(h);
          for (const r of rows) {
            const card = buildResultCard(r.item, []);
            resultsEl.appendChild(card);
            selectableNodes.push(card);
          }
        }
      } else {
        const rows = filtered.slice(0, 24);
        for (const r of rows) {
          const card = buildResultCard(r.item, []);
          resultsEl.appendChild(card);
          selectableNodes.push(card);
        }
      }

      if (selectableNodes.length) setActiveIndex(0);
      return;
    }

    // Active query state
    const topScore = filtered.length ? filtered[0].score : 0;
    const promoteAssistant = ranked.isQuestion || filtered.length === 0 || topScore < 55;
    const highlightTerms = ranked.contentTokens.length ? ranked.contentTokens : ranked.tokens;

    if (promoteAssistant) {
      const heroAsk = buildAssistantButton(trimmed, true);
      resultsEl.appendChild(heroAsk);
      selectableNodes.push(heroAsk);
    }

    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'rsi-s-empty';
      empty.textContent =
        activeCat !== 'All' && ranked.counts.All > 0
          ? `No matches in ${activeCat} (${ranked.counts.All} in other categories — switch to All above).`
          : 'No direct index entries matched. Use RSI Command Assistant above for live AI & evidence briefing.';
      resultsEl.appendChild(empty);
    } else {
      const cap = filtered.slice(0, 32);
      for (const r of cap) {
        const card = buildResultCard(r.item, highlightTerms);
        resultsEl.appendChild(card);
        selectableNodes.push(card);
      }
    }

    // Pin Assistant CTA in sticky footer when not already promoted as top hero card
    if (!promoteAssistant) {
      const footerAsk = buildAssistantButton(trimmed, false);
      askBarEl.appendChild(footerAsk);
      askBarEl.hidden = false;
      selectableNodes.push(footerAsk);
    }

    resultsEl.scrollTop = 0;
    if (selectableNodes.length) setActiveIndex(0);
  }

  async function openSearch(triggerEl, presetQuery) {
    injectStyles();
    const d = ensureDialog();
    lastTrigger = triggerEl || document.activeElement || null;

    // Close mobile nav drawer if open
    try {
      const navDrawer = document.getElementById('rsi-drawer');
      if (navDrawer?.classList.contains('open')) {
        window.rsiShell?.closeDrawer?.(false);
      }
    } catch {}

    if (typeof presetQuery === 'string') {
      inputEl.value = presetQuery;
      clearBtn.hidden = !presetQuery;
    }

    syncDialogViewport();
    doc.classList.add('rsi-search-open');
    document.body?.classList.add('rsi-search-open');

    if (!d.open) {
      try {
        d.showModal();
      } catch {
        d.setAttribute('open', '');
      }
    }

    render();

    // Focus input cleanly (requestAnimationFrame avoids iOS layout jump)
    requestAnimationFrame(() => {
      syncDialogViewport();
      try { inputEl.focus({ preventScroll: true }); } catch { try { inputEl.focus(); } catch {} }
    });

    // Fetch live /snapshots/search-index.json in background & re-render seamlessly
    const beforeLen = items.length;
    await ensureIndex();
    if (items.length !== beforeLen && d.open) {
      render();
    }
  }

  function closeSearch(restoreFocus) {
    if (dlg && dlg.open) {
      try { dlg.close(); } catch { dlg.removeAttribute('open'); }
    }
    doc.classList.remove('rsi-search-open');
    document.body?.classList.remove('rsi-search-open');
    if (restoreFocus && lastTrigger && typeof lastTrigger.focus === 'function') {
      try { lastTrigger.focus({ preventScroll: true }); } catch {}
    }
  }

  // --- Capture-Phase Global Interceptors (Cleanly supersede rsi-shell.js without editing it!) ---
  window.addEventListener('click', (e) => {
    const btn = e.target && e.target.closest ? e.target.closest('#rsi-search-btn') : null;
    if (!btn) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    e.stopPropagation();
    openSearch(btn);
  }, true);

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      e.stopImmediatePropagation();
      e.stopPropagation();
      if (dlg && dlg.open) closeSearch(true);
      else openSearch(document.getElementById('rsi-search-btn'));
    }
  }, true);

  window.visualViewport?.addEventListener('resize', () => {
    if (dlg && dlg.open) syncDialogViewport();
  }, { passive: true });

  window.addEventListener('resize', () => {
    if (dlg && dlg.open) syncDialogViewport();
  }, { passive: true });

  // Upgrade existing dialog proactively once DOM is ready & idle-prefetch search index
  function boot() {
    injectStyles();
    if (document.getElementById('rsi-search-dialog')) {
      ensureDialog();
    }
    const prefetch = () => { ensureIndex(); };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(prefetch, { timeout: 2500 });
    } else {
      setTimeout(prefetch, 1200);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }

  // Public API for QA, deep links & companion modules
  window.RSISearch = {
    version: '2.0',
    open: (preset) => openSearch(null, preset),
    close: () => closeSearch(false),
    rank: (q) => rankQuery(q),
    askAssistant: (q) => launchCommandAssistant(q),
    ensureIndex,
    getItems: () => items.slice(),
  };
})();
