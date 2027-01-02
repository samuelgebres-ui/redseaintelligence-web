'use strict';
(() => {
  const root = document.body.dataset.root || '../';
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const isDark = () => document.documentElement.dataset.theme === 'dark';
  const palette = () => isDark()
    ? {
        bg: '#0B0F14', surf: '#121821', subtle: '#182230', rule: '#233041',
        ink: '#F1F5F9', mute: '#94A3B8', accent: '#F38F77',
        defense: '#2DD4BF', port_lease: '#F59E0B', trade: '#38BDF8', dispute: '#EF4444',
        t1: '#F38F77', t2: '#2DD4BF', t3: '#38BDF8', macro: '#94A3B8', ext: '#F59E0B',
        discFill: 'rgba(18, 24, 33, 0.72)', discEdge: 'rgba(56, 189, 248, 0.28)',
        tick: 'rgba(148, 163, 184, 0.25)',
        t1Arc: 'rgba(243, 143, 119, 0.72)', t2Arc: 'rgba(45, 212, 191, 0.62)', t3Arc: 'rgba(56, 189, 248, 0.48)',
        pillBg: 'rgba(11, 15, 20, 0.90)',
      }
    : {
        bg: '#FBF9F6', surf: '#FFFFFF', subtle: '#F2EDE6', rule: '#CFC7BD',
        ink: '#302C2A', mute: '#5D5651', accent: '#AE3929',
        defense: '#0F675F', port_lease: '#794500', trade: '#075B83', dispute: '#8C3242',
        t1: '#AE3929', t2: '#0F675F', t3: '#075B83', macro: '#5D5651', ext: '#794500',
        discFill: 'rgba(242, 237, 230, 0.80)', discEdge: 'rgba(121, 69, 0, 0.25)',
        tick: 'rgba(93, 86, 81, 0.25)',
        t1Arc: 'rgba(174, 57, 41, 0.72)', t2Arc: 'rgba(15, 103, 95, 0.62)', t3Arc: 'rgba(7, 91, 131, 0.48)',
        pillBg: 'rgba(255, 255, 255, 0.94)',
      };

  const KIND_META = {
    defense: { label: 'Defense & Basing', short: 'Defense' },
    port_lease: { label: 'Port Leases', short: 'Port Lease' },
    trade: { label: 'Trade & Water', short: 'Trade / Energy' },
    dispute: { label: 'Disputes', short: 'Dispute' },
  };

  const TIER_META = {
    1: { label: 'T1 · Red Sea 7',        short: 'T1', key: 'red_sea_7' },
    2: { label: 'T2 · Eritrean 11',      short: 'T2', key: 'eritrean_11' },
    3: { label: 'T3 · Nile Valley',      short: 'T3', key: 'nile_valley' },
    4: { label: 'T4 · Arabia',           short: 'T4', key: 'arabia' },
    5: { label: 'T5 · N. Africa/Sahara', short: 'T5', key: 'north_africa_sahara' },
    6: { label: 'T6 · Levant/E.Med',     short: 'T6', key: 'levant_emed' },
    7: { label: 'T7 · 45-Macro',         short: 'T7', key: 'macro_arc' },
  };

  const THEATER_FILTERS = [
    { id: 'all',                 label: 'All 45 Macro',                    tier: 0 },
    { id: 'red_sea_7',           label: 'Red Sea Theater 7',               tier: 1 },
    { id: 'eritrean_11',         label: 'Eritrean Region 11',              tier: 2 },
    { id: 'nile_valley',         label: 'Nile River Valley Corridor',      tier: 3 },
    { id: 'arabia',              label: 'Greater Arabian Peninsula',       tier: 4 },
    { id: 'north_africa_sahara', label: 'North Africa & Saharan Corridor', tier: 5 },
    { id: 'levant_emed',         label: 'Levant & Eastern Mediterranean',  tier: 6 },
    { id: 'macro_arc',           label: '45-Country Macro Arc',            tier: 7 },
  ];

  // Full 45-Country Macro Registry ordered by strategic theater priority (7+4+4+5+13+7+5 = 45)
  const MACRO_45_NODES = [
    // Tier 1 — Red Sea Theater 7 (Highest Priority)
    { id: 'EGY', name: 'Egypt',               tier: 1, region: 'Red Sea Theater 7', ports: ['Port Said / Suez Canal', 'Ain Sokhna', 'Safaga', 'Alexandria'] },
    { id: 'SDN', name: 'Sudan',               tier: 1, region: 'Red Sea Theater 7', ports: ['Port Sudan', 'Suakin', 'Bashayer Marine'] },
    { id: 'ERI', name: 'Eritrea',             tier: 1, region: 'Red Sea Theater 7', ports: ['Port of Massawa (PORT-MSW)', 'Port of Assab (PORT-ASA)'], administration_note: 'Full sovereign Eritrean maritime administration over Massawa and Assab (Eritrean Ports Corporation).' },
    { id: 'DJI', name: 'Djibouti',            tier: 1, region: 'Red Sea Theater 7', ports: ['Port of Djibouti / Doraleh', 'Tadjourah', 'Goubet'] },
    { id: 'SOM', name: 'Somalia (ISO: SOM)',  tier: 1, region: 'Red Sea Theater 7', ports: ['Port of Berbera', 'Port of Mogadishu', 'Port of Bosaso', 'Port of Kismayo'], administration_note: 'Unified sovereign borders (ISO: SOM) encompassing Berbera, Bosaso, Mogadishu, and Kismayo.' },
    { id: 'YEM', name: 'Yemen',               tier: 1, region: 'Red Sea Theater 7', ports: ['Port of Aden', 'Al-Hudaydah', 'Mokha', 'Salif'] },
    { id: 'SAU', name: 'Saudi Arabia',        tier: 1, region: 'Red Sea Theater 7', ports: ['Jeddah Islamic Port', 'Yanbu', 'King Abdullah Port', 'Jazan'] },
    // Tier 2 — Eritrean Region 11 (Horn of Africa Core +4)
    { id: 'ETH', name: 'Ethiopia',            tier: 2, region: 'Eritrean Region 11', ports: ['Modjo Dry Port (Addis–Djibouti SGR)'] },
    { id: 'SSD', name: 'South Sudan',         tier: 2, region: 'Eritrean Region 11', ports: ['Juba River Port (Bashayer Export Pipeline)'] },
    { id: 'UGA', name: 'Uganda',              tier: 2, region: 'Eritrean Region 11', ports: ['Port Bell (Northern Corridor / EACOP)'] },
    { id: 'KEN', name: 'Kenya',               tier: 2, region: 'Eritrean Region 11', ports: ['Port of Mombasa', 'Lamu Port (LAPSSET)'] },
    // Tier 3 — Nile River Valley Corridor (+4)
    { id: 'COD', name: 'DR Congo',            tier: 3, region: 'Nile River Valley Corridor', ports: ['Port of Matadi', 'Banana Deep-Sea Port', 'Kalemie'] },
    { id: 'RWA', name: 'Rwanda',              tier: 3, region: 'Nile River Valley Corridor', ports: ['Kigali Dry Port (Northern & Central Corridors)'] },
    { id: 'BDI', name: 'Burundi',             tier: 3, region: 'Nile River Valley Corridor', ports: ['Port of Bujumbura (Lake Tanganyika)'] },
    { id: 'TZA', name: 'Tanzania',            tier: 3, region: 'Nile River Valley Corridor', ports: ['Port of Dar es Salaam', 'Port of Tanga', 'Port of Mtwara'] },
    // Tier 4 — Greater Arabian Peninsula (5)
    { id: 'ARE', name: 'UAE',                 tier: 4, region: 'Greater Arabian Peninsula', ports: ['Jebel Ali', 'Khalifa Port', 'Port of Fujairah (ADCOP)'] },
    { id: 'OMN', name: 'Oman',                tier: 4, region: 'Greater Arabian Peninsula', ports: ['Port of Duqm', 'Port of Salalah', 'Port of Sohar'] },
    { id: 'QAT', name: 'Qatar',               tier: 4, region: 'Greater Arabian Peninsula', ports: ['Hamad Port', 'Ras Laffan LNG Port'] },
    { id: 'BHR', name: 'Bahrain',             tier: 4, region: 'Greater Arabian Peninsula', ports: ['Khalifa Bin Salman Port', 'Mina Salman'] },
    { id: 'KWT', name: 'Kuwait',              tier: 4, region: 'Greater Arabian Peninsula', ports: ['Shuwaikh', 'Shuaiba', 'Mubarak Al-Kabeer', 'Mina Al Ahmadi'] },
    // Tier 5 — North Africa & Saharan Corridor (13)
    { id: 'LBY', name: 'Libya',               tier: 5, region: 'North Africa & Saharan Corridor', ports: ['Port of Misrata', 'Port of Tripoli', 'Benghazi', 'Tobruk'] },
    { id: 'DZA', name: 'Algeria',             tier: 5, region: 'North Africa & Saharan Corridor', ports: ['Port of Algiers', 'Skikda LNG', 'Oran', 'Arzew'] },
    { id: 'TUN', name: 'Tunisia',             tier: 5, region: 'North Africa & Saharan Corridor', ports: ['Port of Radès', 'Port of Bizerte'] },
    { id: 'MAR', name: 'Morocco',             tier: 5, region: 'North Africa & Saharan Corridor', ports: ['Tangier Med Port', 'Casablanca', 'Dakhla Atlantic'] },
    { id: 'MRT', name: 'Mauritania',          tier: 5, region: 'North Africa & Saharan Corridor', ports: ['Port of Nouakchott', 'Port of Nouadhibou'] },
    { id: 'TCD', name: 'Chad',                tier: 5, region: 'North Africa & Saharan Corridor', ports: ["N'Djamena Logistics Hub (Douala/Kribi Transit)"] },
    { id: 'CAF', name: 'Central African Rep.',tier: 5, region: 'North Africa & Saharan Corridor', ports: ['Bangui River Port (Douala Transit)'] },
    { id: 'MLI', name: 'Mali',                tier: 5, region: 'North Africa & Saharan Corridor', ports: ['Bamako (Lomé / Dakar / Abidjan Transit)'] },
    { id: 'NER', name: 'Niger',               tier: 5, region: 'North Africa & Saharan Corridor', ports: ['Niamey (Cotonou / Lomé / Sèmè Pipeline)'] },
    { id: 'BFA', name: 'Burkina Faso',        tier: 5, region: 'North Africa & Saharan Corridor', ports: ['Ouagadougou (Lomé / Tema Transit)'] },
    { id: 'NGA', name: 'Nigeria',             tier: 5, region: 'North Africa & Saharan Corridor', ports: ['Lekki Deep Sea Port', 'Apapa (Lagos)', 'Onne'] },
    { id: 'TGO', name: 'Togo',                tier: 5, region: 'North Africa & Saharan Corridor', ports: ['Port of Lomé'] },
    { id: 'BEN', name: 'Benin',               tier: 5, region: 'North Africa & Saharan Corridor', ports: ['Port of Cotonou', 'Sèmè-Kpodji Terminal'] },
    // Tier 6 — Levant & Eastern Mediterranean (7)
    { id: 'LBN', name: 'Lebanon',             tier: 6, region: 'Levant & Eastern Mediterranean', ports: ['Port of Beirut', 'Port of Tripoli'] },
    { id: 'SYR', name: 'Syria',               tier: 6, region: 'Levant & Eastern Mediterranean', ports: ['Port of Tartus', 'Port of Latakia'] },
    { id: 'JOR', name: 'Jordan',              tier: 6, region: 'Levant & Eastern Mediterranean', ports: ['Port of Aqaba'] },
    { id: 'ISR', name: 'Israel',              tier: 6, region: 'Levant & Eastern Mediterranean', ports: ['Port of Haifa', 'Port of Ashdod', 'Port of Eilat'] },
    { id: 'PSE', name: 'Palestine',           tier: 6, region: 'Levant & Eastern Mediterranean', ports: ['Gaza Maritime Zone (Ashdod/Rafah Transit)'] },
    { id: 'TUR', name: 'Turkey',              tier: 6, region: 'Levant & Eastern Mediterranean', ports: ['Port of Mersin', 'Ceyhan Marine Terminal', 'Ambarlı (Istanbul)'] },
    { id: 'IRQ', name: 'Iraq',                tier: 6, region: 'Levant & Eastern Mediterranean', ports: ['Al-Faw Grand Port', 'Umm Qasr', 'Basra Oil Terminal'] },
    // Tier 7 — 45-Country Macro Arc (5)
    { id: 'IRN', name: 'Iran',                tier: 7, region: '45-Country Macro Arc', ports: ['Bandar Abbas', 'Chabahar (Shahid Beheshti)', 'Kharg Island'] },
    { id: 'PAK', name: 'Pakistan',            tier: 7, region: '45-Country Macro Arc', ports: ['Port of Gwadar', 'Port of Karachi', 'Port Qasim'] },
    { id: 'AFG', name: 'Afghanistan',         tier: 7, region: '45-Country Macro Arc', ports: ['Hairatan / Torkham (Karachi & Chabahar Transit)'] },
    { id: 'AZE', name: 'Azerbaijan',          tier: 7, region: '45-Country Macro Arc', ports: ['Port of Baku (Alat)', 'BTC Pipeline'] },
    { id: 'ARM', name: 'Armenia',             tier: 7, region: '45-Country Macro Arc', ports: ['Meghri–Agarak Corridor (Gulf–Black Sea Transit)'] },
  ];

  const EXTERNAL_PARTNERS = [
    { id: 'USA', name: 'USA',               tier: 8, region: 'Global External Power', external: true },
    { id: 'CHN', name: 'China',             tier: 8, region: 'Global External Power', external: true },
    { id: 'EU',  name: 'EU / FR / IT / GR', tier: 8, region: 'Global External Power', external: true },
    { id: 'RUS', name: 'Russia',            tier: 8, region: 'Global External Power', external: true },
    { id: 'IND', name: 'India',             tier: 8, region: 'Global External Power', external: true },
    { id: 'GBR', name: 'UK',                tier: 8, region: 'Global External Power', external: true },
  ];

  const STATE_TIER = Object.fromEntries(MACRO_45_NODES.map(n => [n.id, n.tier]));
  const THEATER_SETS = {
    red_sea_7: new Set(['EGY', 'SDN', 'ERI', 'DJI', 'SOM', 'YEM', 'SAU']),
    eritrean_11: new Set(['EGY', 'SDN', 'ERI', 'DJI', 'SOM', 'YEM', 'SAU', 'ETH', 'SSD', 'UGA', 'KEN']),
    nile_core: new Set(['COD', 'RWA', 'BDI', 'TZA']),
    nile_basin: new Set(['EGY', 'SDN', 'ERI', 'ETH', 'SSD', 'UGA', 'KEN', 'COD', 'RWA', 'BDI', 'TZA']),
    arabia_core: new Set(['ARE', 'OMN', 'QAT', 'BHR', 'KWT']),
    arabia_pen: new Set(['SAU', 'YEM', 'ARE', 'OMN', 'QAT', 'BHR', 'KWT']),
    north_africa_sahara: new Set(['LBY', 'DZA', 'TUN', 'MAR', 'MRT', 'TCD', 'CAF', 'MLI', 'NER', 'BFA', 'NGA', 'TGO', 'BEN']),
    levant_emed: new Set(['LBN', 'SYR', 'JOR', 'ISR', 'PSE', 'TUR', 'IRQ']),
    macro_arc: new Set(['IRN', 'PAK', 'AFG', 'AZE', 'ARM']),
  };

  // Supplemental verified/OSINT bilateral linkages ensuring full 45/45 Macro coverage (T-01..T-28 preserved intact from JSON)
  const SUPPLEMENTAL_RELATIONS = [
    // Tier 1 — Red Sea Theater 7 enrichment
    {
      id: 'T-29', from: 'ERI', to: 'SAU', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'Eritrean Ports Corp · Red Sea Council', date: '2018–Present',
      title: 'Massawa–Jeddah Maritime & Red Sea Council Framework',
      detail: 'Sovereign Eritrean administration of Massawa & Assab paired with Riyadh-chartered Red Sea & Gulf of Aden littoral coordination.',
      claim_text: 'Littoral maritime security coordination and commercial Red Sea shipping ties between Asmara and Riyadh.',
      verified_facts: 'Eritrea maintains full sovereign control of Massawa (PORT-MSW) and Assab (PORT-ASA); Red Sea Council charter signed in Riyadh Jan 2020.',
      source: 'https://www.un.org/'
    },
    {
      id: 'T-30', from: 'ERI', to: 'SDN', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'Eritrean Ports Corp · Sea Ports Corp Sudan', date: '2023–2026',
      title: 'Massawa–Teseney–Kassala–Port Sudan Corridor',
      detail: 'Sovereign Eritrean overland border and maritime logistics link supporting eastern Sudan trade and diplomatic coordination.',
      claim_text: 'Active Red Sea littoral border corridor linking Massawa and Asmara with Kassala and Port Sudan.',
      verified_facts: 'Sustained high-level Asmara–Port Sudan consultations and eastern Sudan border transit documented across 2024–2026.',
      source: 'https://redseaintelligence.org/reports/'
    },
    {
      id: 'T-31', from: 'SDN', to: 'SAU', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'Sea Ports Corp Sudan · Mawani', date: '2018–2026',
      title: 'Port Sudan–Jeddah Maritime Lifeline & Suakin Ferry Link',
      detail: 'Primary Red Sea bulk grain, livestock, passenger ferry, and humanitarian relief corridor between Port Sudan/Suakin and Jeddah.',
      claim_text: 'Essential Red Sea maritime supply bridge for Sudan alongside Saudi-hosted Jeddah ceasefire mediation.',
      verified_facts: 'Continuous Port Sudan–Jeddah commercial vessel traffic verified via IMF PortWatch and UN maritime logistics bulletins.',
      source: 'https://portwatch.imf.org/'
    },
    {
      id: 'T-32', from: 'SDN', to: 'EGY', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'Egypt–Sudan Joint Technical Nile Commission', date: '2020–2026',
      title: 'Wadi Halfa–Aswan Corridor & Nile-Red Sea Alignment',
      detail: 'Cross-border Arqeen/Qustul freight corridor, electrical grid interconnection, and coordinated downstream Nile diplomatic posture.',
      claim_text: 'Bilateral rail, road, power-grid, and Nile water-security alignment between Cairo and Port Sudan.',
      verified_facts: 'Operational Egypt–Sudan 220 kV grid link and sustained Arqeen/Qustul overland trade documented by bilateral ministries.',
      source: 'https://www.worldbank.org/'
    },
    {
      id: 'T-33', from: 'YEM', to: 'SAU', kind: 'defense', weight: 4, dual_use: true,
      status: 'verified_multi_source', operator: 'RSNF · Coalition Maritime Forces · UNVIM', date: '2015–2026',
      title: 'Southern Red Sea Maritime Interdiction & UNVIM Clearance',
      detail: 'Maritime inspection regime (UNVIM Djibouti) for Red Sea ports alongside Saudi naval deterrence and Aden economic support.',
      claim_text: 'Maritime embargo enforcement and commercial food/fuel clearance framework covering Yemeni Red Sea ports.',
      verified_facts: 'UNVIM Djibouti vessel inspection statistics and Saudi fiscal support for Aden PLC institutions confirmed by UN reports.',
      source: 'https://www.vimye.org/'
    },
    // Tier 2 — Eritrean Region 11 (Horn of Africa Core)
    {
      id: 'T-34', from: 'KEN', to: 'UGA', kind: 'trade', weight: 5, dual_use: false,
      status: 'verified_multi_source', operator: 'NCTTCA · Kenya Ports Authority · URC', date: '1985–Present',
      title: 'Northern Corridor (Mombasa–Malaba–Kampala) Transit Treaty',
      detail: 'Multilateral transit treaty linking Port of Mombasa and SGR/meter-gauge rail to landlocked Uganda, carrying >80% of Ugandan maritime freight.',
      claim_text: 'Backbone Indian Ocean trade lifeline for Uganda and Great Lakes hinterland states.',
      verified_facts: 'Mombasa transit throughput for Uganda exceeds 8M tonnes annually per NCTTCA and KPA statistics.',
      source: 'https://ttcanc.org/'
    },
    {
      id: 'T-35', from: 'KEN', to: 'SSD', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'LAPSSET Corridor Development Authority · KPA', date: '2012–Present',
      title: 'LAPSSET (Lamu–Isiolo–Juba) & Mombasa–Juba Corridor',
      detail: 'Deep-water Lamu Port berths and Mombasa–Eldoret–Nadapal highway offering landlocked South Sudan an Indian Ocean commercial outlet.',
      claim_text: 'Strategic Red Sea / Port Sudan diversification corridor for South Sudanese imports and planned crude export.',
      verified_facts: 'First three deep-water berths at Lamu Port operational since 2021; Mombasa–Juba road freight active per KPA.',
      source: 'https://portwatch.imf.org/'
    },
    {
      id: 'T-36', from: 'KEN', to: 'ETH', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'LCDA · KETRACO · Ethiopian Electric Power', date: '2012–Present',
      title: 'Lamu–Moyale–Hawassa Corridor & 500 kV Power Treaty',
      detail: 'Moyale One-Stop Border Post, paved LAPSSET highway spur to Lamu Port, and operational Ethiopia–Kenya HVDC electricity export agreement.',
      claim_text: 'Southern Indian Ocean port diversification and clean-energy interconnect between Addis Ababa and Nairobi.',
      verified_facts: 'Moyale OSBP operational and 1,045 km 500 kV HVDC power interconnector commercialized in 2022–2024.',
      source: 'https://www.worldbank.org/'
    },
    {
      id: 'T-37', from: 'UGA', to: 'TZA', kind: 'trade', weight: 5, dual_use: false,
      status: 'verified_multi_source', operator: 'EACOP Ltd (TotalEnergies · UNOC · TPDC · CNOOC)', date: '2021–Present',
      title: 'East African Crude Oil Pipeline (EACOP) & Tanga Terminal',
      detail: '1,443 km heated crude export pipeline treaty linking Uganda Lake Albert fields to Chongoleani marine terminal at Port of Tanga.',
      claim_text: 'Bilateral intergovernmental host-government treaty establishing an Indian Ocean crude export corridor.',
      verified_facts: 'Intergovernmental Agreement ratified by Uganda and Tanzania; pipe-laying and Tanga marine terminal works active.',
      source: 'https://www.eia.gov/'
    },
    {
      id: 'T-38', from: 'UGA', to: 'SOM', kind: 'defense', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'UPDF · AUSSOM · SNA', date: '2007–2026',
      title: 'UPDF AUSSOM Stabilization & Banadir Port Security',
      detail: 'Long-standing Ugandan troop-contributing mission inside unified Somalia (ISO: SOM) securing Mogadishu port and Banadir supply lines.',
      claim_text: 'African Union-mandated counter-insurgency and critical maritime infrastructure protection force.',
      verified_facts: 'UPDF Sector 1 contingent continuously deployed in Mogadishu/Lower Shabelle under AUSSOM mandate (UNSC).',
      source: 'https://www.un.org/'
    },
    // Tier 3 — Nile River Valley Corridor
    {
      id: 'T-39', from: 'TZA', to: 'ARE', kind: 'port_lease', weight: 5, dual_use: false,
      status: 'verified_multi_source', operator: 'DP World Dar es Salaam · TPA', date: '2023–2053',
      title: 'Port of Dar es Salaam Container Concession (DP World)',
      detail: '30-year intergovernmental and terminal operating concession for Berths 4–7 at Dar es Salaam serving Tanzania, DRC, Burundi, Rwanda, and Uganda.',
      claim_text: 'Flagship East African gateway modernization cutting vessel turnaround times along the Central Corridor.',
      verified_facts: 'Signed Oct 2023 by Tanzania Ports Authority and DP World; terminal operations handed over in 2024.',
      source: 'https://portwatch.imf.org/'
    },
    {
      id: 'T-40', from: 'TZA', to: 'BDI', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'CCTTFA · TRC · Port of Bujumbura', date: '2018–Present',
      title: 'Central Corridor (Dar es Salaam–Kigoma–Bujumbura) SGR Link',
      detail: 'Central Corridor transit treaty and Uvinza–Musongati–Gitega SGR project linking Lake Tanganyika and Burundi to Dar es Salaam.',
      claim_text: 'Primary maritime trade artery carrying over 80% of Burundi seaborne imports and mineral exports.',
      verified_facts: 'CCTTFA multilateral transit pact active; Tanzanian SGR phases operational to Dodoma/Makutupora with Burundi spur contracted.',
      source: 'https://centralcorridor-ttfa.org/'
    },
    {
      id: 'T-41', from: 'TZA', to: 'COD', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'CCTTFA · TPA · SNCC', date: '2018–Present',
      title: 'Dar es Salaam–Kalemie–Katanga Central Mineral Corridor',
      detail: 'Indian Ocean transit corridor for eastern and southern DR Congo copper, cobalt, and containerized cargo via Kigoma–Kalemie and Kasumbalesa.',
      claim_text: 'Strategic Great Lakes–Indian Ocean mineral export and humanitarian logistics axis.',
      verified_facts: 'DR Congo is a full CCTTFA member state and top transit user of Port of Dar es Salaam per TPA filings.',
      source: 'https://centralcorridor-ttfa.org/'
    },
    {
      id: 'T-42', from: 'RWA', to: 'TZA', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'CCTTFA · TPA · EAC Customs Union', date: '2018–Present',
      title: 'Isaka–Kigali SGR & Central Corridor Customs Framework',
      detail: 'Bilateral rail-road transit framework linking Kigali dry port via Rusumo border post to Dar es Salaam maritime terminals.',
      claim_text: 'High-volume Central Corridor customs and rail integration for landlocked Rwanda.',
      verified_facts: 'Rusumo One-Stop Border Post and EAC Single Customs Territory clearance operational at Dar es Salaam.',
      source: 'https://centralcorridor-ttfa.org/'
    },
    {
      id: 'T-43', from: 'RWA', to: 'KEN', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'NCTTCA · KPA · Rwanda Revenue Authority', date: '2007–Present',
      title: 'Mombasa–Kigali Northern Corridor Single Customs Treaty',
      detail: 'Regional Electronic Cargo Tracking System (RECTS) and Single Customs Territory enabling Rwandan cargo clearance directly at Mombasa.',
      claim_text: 'Joint Northern Corridor customs harmonization reducing transit time from Mombasa to Kigali.',
      verified_facts: 'RECTS digital cargo seals and Kigali–Mombasa customs bond reciprocity verified by NCTTCA.',
      source: 'https://ttcanc.org/'
    },
    {
      id: 'T-44', from: 'COD', to: 'ARE', kind: 'port_lease', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'DP World Banana · ONATRA', date: '2021–2051',
      title: 'Banana Deep-Sea Port Concession (DP World)',
      detail: '30-year greenfield Atlantic container terminal concession at Banana (Kongo Central) giving DR Congo deep-draft ocean vessel capacity.',
      claim_text: 'First deep-water Atlantic container port in DR Congo complementing river-constrained Port of Matadi.',
      verified_facts: 'Amended 30-year concession signed Dec 2021 between DRC government and DP World; Phase 1 quay construction underway.',
      source: 'https://www.worldbank.org/'
    },
    {
      id: 'T-45', from: 'COD', to: 'RWA', kind: 'dispute', weight: 5, dual_use: false,
      status: 'verified_multi_source', operator: 'Luanda Process · UN Group of Experts', date: '2022–2026',
      title: 'Eastern DRC Security & Great Lakes Border Transit Dispute',
      detail: 'Severe security confrontation and Goma/Bukavu cross-border trade disruption tied to North and South Kivu hostilities.',
      claim_text: 'Contested Great Lakes border sovereignty, mineral supply-chain provenance, and cross-border military support.',
      verified_facts: 'UN Group of Experts reports and Luanda mediation communiqués document ongoing Kivu hostilities and transit closures.',
      source: 'https://www.un.org/'
    },
    {
      id: 'T-46', from: 'BDI', to: 'COD', kind: 'defense', weight: 3, dual_use: false,
      status: 'verified_multi_source', operator: 'FDNB · FARDC', date: '2023–2026',
      title: 'Burundi–DRC Security Pact & Lake Tanganyika Corridor',
      detail: 'Bilateral military cooperation and South Kivu / Rusizi border stabilization protecting Bujumbura–Uvira lake and highway transit.',
      claim_text: 'Joint security framework safeguarding Lake Tanganyika maritime ferry and Rusizi plain logistics.',
      verified_facts: 'Bilateral DRC–Burundi defense agreement signed Aug 2023 with active FDNB deployments in South Kivu.',
      source: 'https://www.un.org/'
    },
    // Tier 4 — Greater Arabian Peninsula
    {
      id: 'T-47', from: 'ARE', to: 'OMN', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'Hafeet Rail (Etihad Rail · Oman Rail · Mubadala)', date: '2022–Present',
      title: 'Hafeet Rail (Sohar–Abu Dhabi) & Fujairah ADCOP Bypass',
      detail: '238 km cross-border freight rail linking Port of Sohar outside Hormuz to UAE Khalifa Port, Jebel Ali, and Fujairah oil export network.',
      claim_text: 'Strategic Strait of Hormuz bypass integrating Gulf container terminals with Oman Arabian Sea ports.',
      verified_facts: 'Hafeet Rail joint venture and $1.5B project financing closed in 2024; Fujairah ADCOP pipeline operational at 1.5M bbl/d.',
      source: 'https://www.eia.gov/'
    },
    {
      id: 'T-48', from: 'OMN', to: 'IND', kind: 'defense', weight: 4, dual_use: true,
      status: 'verified_multi_source', operator: 'Indian Navy · Royal Navy of Oman · SEZAD', date: '2018–Present',
      title: 'Port of Duqm Indian Naval Logistics & Maritime Pact',
      detail: 'Bilateral agreement granting Indian Navy dry-dock, berthing, and resupply access at Duqm overseeing Arabian Sea and Gulf of Aden lanes.',
      claim_text: 'Forward Indian Ocean logistics anchor supporting anti-piracy and Red Sea maritime escort deployments.',
      verified_facts: '2018 India–Oman MoU renewed and operational with regular Indian naval destroyer visits to Duqm.',
      source: 'https://portwatch.imf.org/'
    },
    {
      id: 'T-49', from: 'QAT', to: 'USA', kind: 'defense', weight: 5, dual_use: true,
      status: 'verified_multi_source', operator: 'U.S. CENTCOM / AFCENT · Qatari Emiri Forces', date: '2024–2034',
      title: 'Al Udeid Base 10-Year Extension & Gulf Maritime Coord.',
      detail: 'Renewed 10-year U.S. basing agreement at Al Udeid supporting CENTCOM air/maritime coordination alongside Hamad & Ras Laffan port security.',
      claim_text: 'Primary CENTCOM forward air and maritime operations command hub across Gulf and Red Sea theaters.',
      verified_facts: '10-year Al Udeid extension confirmed by U.S. and Qatari officials in Jan 2024; Hamad Port operational.',
      source: 'https://www.centcom.mil/'
    },
    {
      id: 'T-50', from: 'QAT', to: 'EU', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'QatarEnergy · TotalEnergies · Eni · Shell', date: '2023–2050',
      title: 'Ras Laffan–Europe Long-Term LNG Maritime Supply Contracts',
      detail: '27-year LNG export agreements from Ras Laffan Port to France, Italy, and Netherlands exposed to Suez vs. Cape tanker diversions.',
      claim_text: 'Anchor Gulf–Europe maritime energy supply chain sensitive to Bab el-Mandeb transit risk.',
      verified_facts: '27-year SPAs signed in 2023; Qatari LNG carriers rerouted via Cape of Good Hope during 2024–2026 Red Sea crisis.',
      source: 'https://www.eia.gov/'
    },
    {
      id: 'T-51', from: 'BHR', to: 'USA', kind: 'defense', weight: 5, dual_use: true,
      status: 'verified_multi_source', operator: 'U.S. 5th Fleet (NAVCENT) · CMF / CTF 153', date: '1995–Present',
      title: 'NSA Bahrain (U.S. 5th Fleet & CMF) Naval HQ Agreement',
      detail: 'Permanent host-nation naval base agreement at Mina Salman anchoring Combined Task Force 153 (Red Sea maritime security) and Gulf patrols.',
      claim_text: 'Multinational naval command center overseeing 46-nation Combined Maritime Forces across Red Sea, Aden, and Hormuz.',
      verified_facts: 'U.S. NAVCENT, 5th Fleet, and CMF CTF 153 continuously headquartered at NSA Bahrain.',
      source: 'https://combinedmaritimeforces.com/'
    },
    {
      id: 'T-52', from: 'BHR', to: 'GBR', kind: 'defense', weight: 4, dual_use: true,
      status: 'verified_multi_source', operator: 'Royal Navy UKNSF (HMS Juffair)', date: '2018–Present',
      title: 'HMS Juffair (UKNSF) Permanent Gulf Naval Facility',
      detail: 'Permanent Royal Navy support base at Mina Salman sustaining UK destroyers and minehunters operating in the Gulf and southern Red Sea.',
      claim_text: 'Permanent East-of-Suez UK naval logistics base complementing Duqm dry-dock access.',
      verified_facts: 'HMS Juffair inaugurated April 2018 and continuously active supporting Operation Prosperity Guardian and Gulf patrols.',
      source: 'https://www.ukmto.org/'
    },
    {
      id: 'T-53', from: 'KWT', to: 'CHN', kind: 'port_lease', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'CCCC · Kuwait Ports Authority', date: '2023–Present',
      title: 'Mubarak Al-Kabeer Port Development & BRI Maritime MoU',
      detail: 'Bilateral engineering and operating framework for Bubiyan Island deep-water container port complementing Shuwaikh and Mina Al Ahmadi.',
      claim_text: 'Northern Persian Gulf transshipment hub linking Kuwait Vision 2035 with Belt and Road maritime trade.',
      verified_facts: 'Kuwait–China intergovernmental MoU signed Sept 2023 with CCCC engineering contracts advanced in 2024–2025.',
      source: 'https://portwatch.imf.org/'
    },
    {
      id: 'T-54', from: 'KWT', to: 'USA', kind: 'defense', weight: 4, dual_use: true,
      status: 'verified_multi_source', operator: 'U.S. ARCENT · Kuwait Armed Forces · Shuaiba Port', date: '1991–Present',
      title: 'Kuwait–U.S. Defense Cooperation & Sealift Logistics Pact',
      detail: 'Long-standing bilateral defense pact underpinning Camp Arifjan, Ali Al Salem, and Shuaiba/Shuwaikh military sealift throughput.',
      claim_text: 'Core Gulf theater logistics and strategic prepositioning gateway supporting regional contingencies.',
      verified_facts: 'Renewed bilateral Defense Cooperation Agreement and continuous U.S. sealift utilization of Shuaiba Port confirmed.',
      source: 'https://www.centcom.mil/'
    },
    // Tier 5 — North Africa & Saharan Corridor
    {
      id: 'T-55', from: 'MAR', to: 'EU', kind: 'trade', weight: 5, dual_use: false,
      status: 'verified_multi_source', operator: 'TMSA · APM Terminals · Eurogate', date: '2007–Present',
      title: 'Tangier Med–Algeciras Strait of Gibraltar Transshipment Hub',
      detail: 'Africa’s largest container port (>10M TEU capacity) absorbing Cape-diverted Asia–Europe mainline ships and Mediterranean feeder traffic.',
      claim_text: 'Premier Atlantic–Mediterranean maritime chokepoint hub bridging West Africa and European supply chains.',
      verified_facts: 'Tangier Med surpassed 10.2M TEU annual throughput in 2024–2025 per TMSA and UNCTAD Port Performance Index.',
      source: 'https://portwatch.imf.org/'
    },
    {
      id: 'T-56', from: 'MAR', to: 'MLI', kind: 'trade', weight: 3, dual_use: false,
      status: 'attributed_osint', operator: 'Morocco MFA · AES Sahel Delegations', date: '2023–2026',
      title: 'Morocco Atlantic Sahel Access Initiative (Dakhla–Sahel)',
      detail: 'Diplomatic and road-port initiative offering landlocked Mali, Burkina Faso, Niger, and Chad Atlantic maritime access via Morocco.',
      claim_text: 'Proposed Saharan road-to-port corridor anchoring Sahel trade at the planned Dakhla Atlantic deep-water port.',
      verified_facts: 'Marrakech ministerial declarations signed Dec 2023 with Mali, Niger, Burkina Faso, and Chad; Dakhla Atlantic port under construction.',
      source: 'https://unctad.org/'
    },
    {
      id: 'T-57', from: 'DZA', to: 'EU', kind: 'trade', weight: 5, dual_use: false,
      status: 'verified_multi_source', operator: 'Sonatrach · Eni · Naturgy', date: '1983–Present',
      title: 'TransMed & Medgaz Subsea Gas Pipelines & Skikda LNG',
      detail: 'Mediterranean subsea gas pipelines and Skikda/Arzew LNG terminals supplying southern Europe independent of Red Sea chokepoints.',
      claim_text: 'Critical North Africa–Europe pipeline and maritime LNG corridor offsetting Russian and Red Sea supply disruptions.',
      verified_facts: 'Operational TransMed (to Italy) and Medgaz (to Spain) pipelines plus Skikda/Arzew LNG exports confirmed by EIA/Eurostat.',
      source: 'https://www.eia.gov/'
    },
    {
      id: 'T-58', from: 'TUN', to: 'EU', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'OMMP Tunisia · STEG · Eni', date: '1983–Present',
      title: 'TransMed Transit Corridor & Port of Radès–Marseille Link',
      detail: 'Strait of Sicily natural-gas transit treaty carrying Algerian gas across Tunisia to Italy, alongside Radès/Bizerte Ro-Ro shipping links.',
      claim_text: 'Central Mediterranean energy-transit and short-sea Ro-Ro manufacturing corridor linking Tunisia to Italy and France.',
      verified_facts: 'Tunisia–Eni TransMed transit agreement active through 2029; Port of Radès handles >75% of Tunisian container trade.',
      source: 'https://portwatch.imf.org/'
    },
    {
      id: 'T-59', from: 'LBY', to: 'TUR', kind: 'defense', weight: 5, dual_use: true,
      status: 'verified_multi_source', operator: 'TSK · Libyan GNU · Misrata / Al-Khums', date: '2019–Present',
      title: 'Turkey–Libya Maritime Boundary & Security MoUs',
      detail: '2019 Eastern Mediterranean EEZ delimitation and security/basing agreements supporting Turkish naval logistics in western Libya.',
      claim_text: 'Bilateral maritime jurisdiction and defense framework across central Mediterranean approaches (contested by Egypt and Greece).',
      verified_facts: 'UN-registered 2019 MoUs and Turkish parliamentary mission extensions through 2026 confirmed in official gazettes.',
      source: 'https://www.un.org/'
    },
    {
      id: 'T-60', from: 'LBY', to: 'RUS', kind: 'defense', weight: 4, dual_use: true,
      status: 'attributed_osint', operator: 'LNA · Russian Africa Corps (Attributed)', date: '2023–2026',
      title: 'Eastern Libya (Tobruk) Sealift & Saharan Airbridge',
      detail: 'Russian naval landing-ship cargo deliveries through Tobruk and airbase staging at Al-Khadim/Al-Jufra feeding Sahel logistics.',
      claim_text: 'Mediterranean-to-Sahel maritime sealift and airbridge compensating for post-2024 Tartus basing constraints.',
      verified_facts: 'Multiple OSINT satellite and AIS observations document Russian naval cargo transits into Tobruk port in 2024–2025.',
      source: 'https://redseaintelligence.org/methodology/'
    },
    {
      id: 'T-61', from: 'MRT', to: 'EU', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'PANPA · BP–Kosmos GTA FLNG · EU', date: '2021–Present',
      title: 'Nouakchott / Nouadhibou Atlantic Port, Fisheries & GTA LNG',
      detail: 'EU–Mauritania fisheries partnership, Nouakchott container terminal concession (Arise), and offshore Greater Tortue Ahmeyim FLNG exports.',
      claim_text: 'West African Atlantic maritime gateway anchoring European LNG diversification and Sahel iron-ore exports.',
      verified_facts: 'EU–Mauritania SFPA (2021–2026) and first offshore GTA FLNG gas production verified in 2025.',
      source: 'https://portwatch.imf.org/'
    },
    {
      id: 'T-62', from: 'NGA', to: 'CHN', kind: 'port_lease', weight: 5, dual_use: false,
      status: 'verified_multi_source', operator: 'CHEC · Tolaram · CMA Terminals · NPA', date: '2023–2068',
      title: 'Lekki Deep Sea Port (Lagos) 45-Year Concession',
      detail: 'West Africa’s deepest container port (16.5 m draft) built by China Harbour Engineering and operated by CMA Terminals under a 45-year BOOT lease.',
      claim_text: 'Gulf of Guinea deep-water transshipment hub relieving Apapa congestion and serving Trans-Saharan hinterlands.',
      verified_facts: 'Commercial operations launched Jan 2023 with regular 14,000+ TEU mainline vessel calls logged in IMF PortWatch.',
      source: 'https://portwatch.imf.org/'
    },
    {
      id: 'T-63', from: 'TGO', to: 'BFA', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'Port Autonome de Lomé · LCT (TIL/CMG)', date: '2014–Present',
      title: 'Port of Lomé–Ouagadougou Sahel Atlantic Transit Corridor',
      detail: 'Deep-water Port of Lomé transshipment complex (MSC/TIL & China Merchants) serving as the main maritime lifeline for Burkina Faso, Niger, and Mali.',
      claim_text: 'Uninterrupted Gulf of Guinea coastal gateway sustaining landlocked AES Sahel economies.',
      verified_facts: 'Port of Lomé leads West Africa in container transshipment (>1.9M TEU/yr) and Sahel corridor tonnage per UNCTAD.',
      source: 'https://portwatch.imf.org/'
    },
    {
      id: 'T-64', from: 'BEN', to: 'NER', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'WAPCO (CNPC) · Port of Cotonou', date: '2023–2026',
      title: 'Niger–Benin Crude Pipeline (Sèmè-Kpodji) & Cotonou Transit',
      detail: '1,950 km crude export pipeline from Agadem (Niger) to Benin’s offshore Sèmè-Kpodji marine terminal alongside Cotonou port transit.',
      claim_text: 'Landmark Sahel-to-Atlantic oil export corridor repeatedly strained by 2023–2025 bilateral border closures.',
      verified_facts: 'First crude tanker loaded at Sèmè-Kpodji in May 2024 under WAPCO/CNPC despite periodic land-border customs disputes.',
      source: 'https://www.eia.gov/'
    },
    {
      id: 'T-65', from: 'MLI', to: 'RUS', kind: 'defense', weight: 4, dual_use: false,
      status: 'attributed_osint', operator: 'FAMa · Russian Africa Corps (Attributed)', date: '2021–2026',
      title: 'Bamako–AES Defense Cooperation & Saharan Supply Links',
      detail: 'Bilateral military, aviation, and mining security partnership linking landlocked Mali via North African airbridges and Conakry/Lomé ports.',
      claim_text: 'Defense and logistics alignment reshaping Sahel security architecture after French/MINUSMA withdrawals.',
      verified_facts: 'Official Bamako–Moscow military-technical agreements and Il-76/port logistics transfers documented by UN/OSINT.',
      source: 'https://www.un.org/'
    },
    {
      id: 'T-66', from: 'BFA', to: 'NER', kind: 'defense', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'Alliance of Sahel States (AES: MLI · BFA · NER)', date: '2023–Present',
      title: 'Alliance of Sahel States (AES) Mutual Defense & Transit Pact',
      detail: 'Liptako-Gourma mutual defense charter and confederation coordinating joint border security and Atlantic port-access diplomacy.',
      claim_text: 'Confederal security and customs bloc uniting Burkina Faso, Niger, and Mali outside ECOWAS.',
      verified_facts: 'Liptako-Gourma Charter signed Sept 2023; Niamey Confederation Treaty signed July 2024 and ECOWAS exit effective Jan 2025.',
      source: 'https://www.un.org/'
    },
    {
      id: 'T-67', from: 'TCD', to: 'ARE', kind: 'trade', weight: 4, dual_use: true,
      status: 'attributed_osint', operator: 'Chad–UAE Bilateral Agreements · Amdjarass', date: '2023–2026',
      title: 'N’Djamena–Amdjarass Bilateral Finance & Eastern Corridor Ties',
      detail: 'Emirati sovereign lending, defense cooperation agreements, and eastern Chad logistics activity near the Darfur frontier.',
      claim_text: 'Bilateral fiscal and logistics partnership contested in UNSC debates over cross-border Sudan war flows.',
      verified_facts: 'Signed 2023 Chad–UAE defense and $1.5B loan agreements confirmed; Amdjarass flight surges documented by UN PoE/OSINT.',
      source: 'https://www.un.org/'
    },
    {
      id: 'T-68', from: 'CAF', to: 'RUS', kind: 'defense', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'FACA · Russian Africa Corps · Douala Corridor', date: '2018–2026',
      title: 'Bangui Security Agreement & Douala/Saharan Logistics Links',
      detail: 'Bilateral defense and resource-security framework supporting landlocked CAR along the Bangui–Douala Atlantic lifeline and northern air corridors.',
      claim_text: 'Long-term security advisory and gold/timber logistics presence linking Central Africa to Saharan networks.',
      verified_facts: '2018 Russia–CAR military cooperation accord and ongoing Bangui deployments confirmed by UN MINUSCA reports.',
      source: 'https://www.un.org/'
    },
    // Tier 6 — Levant & Eastern Mediterranean
    {
      id: 'T-69', from: 'TUR', to: 'IRQ', kind: 'trade', weight: 5, dual_use: false,
      status: 'verified_multi_source', operator: 'GCPI Iraq · TCDD · Qatar · UAE Quadripartite MoU', date: '2024–Present',
      title: 'Iraq Development Road (Al-Faw–Mersin/Ceyhan Corridor)',
      detail: '1,200 km rail-highway corridor MoU signed April 2024 connecting Iraq’s Al-Faw Grand Port to Turkey’s Mediterranean gateways as a Red Sea bypass.',
      claim_text: 'Quadripartite Persian Gulf–to–Eastern Mediterranean overland freight corridor competing with Suez and IMEC.',
      verified_facts: 'Signed in Baghdad April 2024 by Iraq, Turkey, Qatar, and UAE; Al-Faw Phase 1 five berths completed.',
      source: 'https://portwatch.imf.org/'
    },
    {
      id: 'T-70', from: 'IRQ', to: 'ARE', kind: 'port_lease', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'AD Ports Group · GCPI Iraq', date: '2023–Present',
      title: 'Al-Faw Grand Port & Umm Qasr Terminal Joint Venture',
      detail: 'AD Ports joint venture modernizing Umm Qasr multipurpose terminals and supporting Iraq’s flagship Al-Faw Grand Port expansion.',
      claim_text: 'Gulf port-operator capital anchoring Iraq’s northern Persian Gulf container and ro-ro throughput.',
      verified_facts: 'AD Ports–GCPI Umm Qasr joint venture and Al-Faw commercial development MoUs confirmed in AD Ports disclosures.',
      source: 'https://portwatch.imf.org/'
    },
    {
      id: 'T-71', from: 'ISR', to: 'IND', kind: 'port_lease', weight: 5, dual_use: false,
      status: 'verified_multi_source', operator: 'Adani Ports · Gadot Group · Haifa Port Co.', date: '2023–2054',
      title: 'Port of Haifa Privatization Concession (Adani–Gadot)',
      detail: '$1.18B privatization concession through 2054 positioning Haifa as the Eastern Mediterranean anchor of the proposed IMEC corridor.',
      claim_text: 'Strategic India–Israel maritime gateway alongside Ashdod and Red Sea-disrupted Port of Eilat.',
      verified_facts: 'Adani–Gadot consortium completed Haifa Port acquisition in Jan 2023; Port of Eilat traffic fell sharply during Red Sea crisis.',
      source: 'https://portwatch.imf.org/'
    },
    {
      id: 'T-72', from: 'LBN', to: 'EU', kind: 'port_lease', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'CMA CGM · Port of Beirut Authority', date: '2022–2032',
      title: 'Port of Beirut Container Terminal Concession (CMA CGM)',
      detail: '10-year management, rehabilitation, and digitization concession restoring Lebanon’s main Levant container gateway alongside Port of Tripoli.',
      claim_text: 'European carrier investment modernizing Beirut container cranes and customs throughput post-2020 blast.',
      verified_facts: '10-year Beirut Container Terminal contract took effect March 2022 under CMA CGM management.',
      source: 'https://portwatch.imf.org/'
    },
    {
      id: 'T-73', from: 'SYR', to: 'RUS', kind: 'port_lease', weight: 4, dual_use: true,
      status: 'verified_multi_source', operator: 'Tartus Port · Russian Navy (Post-2024 Review)', date: '2017–2026',
      title: 'Port of Tartus Naval Logistics & Latakia Access Status',
      detail: '49-year Tartus naval facility lease and commercial port management placed under renegotiation and partial drawdown after Syria’s Dec 2024 transition.',
      claim_text: 'Contested Eastern Mediterranean Russian naval logistics foothold undergoing transitional renegotiation with Damascus.',
      verified_facts: '2017 49-year Tartus lease ratified; Syrian transitional authorities cancelled STG commercial port contract in Jan 2025 while naval talks continue.',
      source: 'https://www.un.org/'
    },
    {
      id: 'T-74', from: 'PSE', to: 'EGY', kind: 'dispute', weight: 5, dual_use: false,
      status: 'verified_multi_source', operator: 'UN OCHA · Rafah / Kerem Shalom / Ashdod Corridor', date: '2007–2026',
      title: 'Gaza Maritime Blockade & Rafah / Philadelphi Transit Dispute',
      detail: 'Restricted Palestinian Mediterranean maritime access, Gaza port closure, and contested Egypt–Gaza Rafah/Philadelphi humanitarian customs corridor.',
      claim_text: 'Acute Levant maritime and overland access dispute shaping Eastern Mediterranean aid and Suez regional risk.',
      verified_facts: 'UN OCHA and Egypt–Israel diplomatic statements document persistent Gaza maritime restrictions and Rafah corridor disputes.',
      source: 'https://www.unocha.org/'
    },
    {
      id: 'T-75', from: 'JOR', to: 'IRQ', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'Jordanian–Iraqi Energy & Transport Ministries', date: '2019–Present',
      title: 'Basra–Aqaba Crude Export & Red Sea Trade Corridor',
      detail: 'Bilateral energy and customs corridor linking southern Iraqi crude and overland cargo to Jordan’s Gulf of Aqaba Red Sea outlet.',
      claim_text: 'Hormuz diversification corridor supplying Jordan refineries and establishing a Red Sea outlet for Iraqi exports.',
      verified_facts: 'Trucked Kirkuk/Baiji crude deliveries and Karameh–Turaibil customs zone active; Basra–Haditha–Aqaba pipeline under design.',
      source: 'https://www.eia.gov/'
    },
    // Tier 7 — 45-Country Macro Arc
    {
      id: 'T-76', from: 'IRN', to: 'IND', kind: 'port_lease', weight: 5, dual_use: false,
      status: 'verified_multi_source', operator: 'India Ports Global Ltd (IPGL) · PMO Iran', date: '2024–2034',
      title: 'Chabahar Port (Shahid Beheshti) 10-Year Operating Contract',
      detail: '10-year terminal operating contract signed May 2024 giving India direct Gulf of Oman maritime access to Afghanistan and INSTC outside Hormuz.',
      claim_text: 'Strategic Indian Ocean gateway bypassing Pakistan to link India with Afghanistan, Central Asia, and Caspian trade.',
      verified_facts: '10-year IPGL–PMO contract signed May 13, 2024 with $370M port equipment and credit commitment.',
      source: 'https://portwatch.imf.org/'
    },
    {
      id: 'T-77', from: 'PAK', to: 'CHN', kind: 'port_lease', weight: 5, dual_use: true,
      status: 'verified_multi_source', operator: 'China Overseas Port Holding Co. (COPHC) · GPA', date: '2013–2053',
      title: 'Port of Gwadar 40-Year Lease & CPEC Maritime Corridor',
      detail: '40-year Arabian Sea deep-water port concession anchoring China–Pakistan Economic Corridor near the Strait of Hormuz approaches.',
      claim_text: 'Flagship BRI overland-to-Arabian-Sea gateway paired with Karachi and Port Qasim maritime terminals.',
      verified_facts: '40-year COPHC concession operational since 2013; Gwadar New International Airport inaugurated in 2024–2025.',
      source: 'https://portwatch.imf.org/'
    },
    {
      id: 'T-78', from: 'AFG', to: 'PAK', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'APTTA · Karachi / Port Qasim · Torkham / Chaman', date: '2010–2026',
      title: 'APTTA Transit Corridor (Karachi/Gwadar–Torkham–Kabul)',
      detail: 'Afghanistan–Pakistan Transit Trade Agreement linking landlocked Afghanistan to Karachi and Port Qasim amid recurring 2024–2026 border disputes.',
      claim_text: 'Primary historical sea-access corridor for Afghanistan now partially diversifying toward Iran’s Chabahar Port.',
      verified_facts: 'APTTA framework active since 2010 with periodic Torkham/Chaman closures and customs bond disputes in 2024–2026.',
      source: 'https://www.worldbank.org/'
    },
    {
      id: 'T-79', from: 'AZE', to: 'TUR', kind: 'trade', weight: 5, dual_use: false,
      status: 'verified_multi_source', operator: 'BP · SOCAR · BOTAŞ · Port of Baku (Alat)', date: '2006–Present',
      title: 'Baku–Tbilisi–Ceyhan (BTC) & Middle Corridor (Baku–Kars)',
      detail: 'Caspian-to-Mediterranean crude/gas pipelines (BTC/TANAP) and Baku–Tbilisi–Kars rail trunk bypassing both Suez and Russian rail routes.',
      claim_text: 'Premier Trans-Caspian Eurasian energy and container bridge linking Port of Baku (Alat) to Ceyhan and Mersin.',
      verified_facts: 'BTC carries >600k bbl/d to Ceyhan Marine Terminal; upgraded BTK railway expanded capacity to 5M tonnes/yr in 2024.',
      source: 'https://www.eia.gov/'
    },
    {
      id: 'T-80', from: 'ARM', to: 'IRN', kind: 'trade', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'Armenia–Iran Customs · Meghri–Bandar Abbas Route', date: '2023–Present',
      title: 'Persian Gulf–Black Sea Corridor & Crossroads of Peace',
      detail: 'Overland highway, gas-for-electricity swap, and customs framework giving landlocked Armenia access to Bandar Abbas and Chabahar ports.',
      claim_text: 'North–South Caucasian transit artery connecting Iranian Gulf/Oman ports through Armenia to Georgian Black Sea ports.',
      verified_facts: 'Agarak–Kajaran North–South highway contracts and extended Armenia–Iran gas-for-power agreement active through 2030.',
      source: 'https://www.worldbank.org/'
    },
    {
      id: 'T-81', from: 'NGA', to: 'NER', kind: 'trade', weight: 3, dual_use: false,
      status: 'verified_multi_source', operator: 'NRC · Mota-Engil · Trans-Saharan Road Committee', date: '2021–Present',
      title: 'Lagos–Kano–Maradi Rail & Trans-Saharan Highway Spine',
      detail: 'Standard-gauge rail and Trans-Saharan Highway corridor linking Nigeria’s Atlantic ports (Apapa/Lekki) northward to Maradi and Algiers.',
      claim_text: 'North–South Atlantic-to-Sahara freight spine integrating Gulf of Guinea ports with Niger and Maghreb corridors.',
      verified_facts: '284 km Kano–Maradi standard-gauge rail construction active alongside Trans-Saharan Highway paved segments.',
      source: 'https://www.worldbank.org/'
    },
    {
      id: 'T-82', from: 'AZE', to: 'ARM', kind: 'dispute', weight: 4, dual_use: false,
      status: 'verified_multi_source', operator: 'South Caucasus Border & Connectivity Track', date: '2020–2026',
      title: 'South Caucasus Transit Corridor & Syunik Access Dispute',
      detail: 'Contested sovereign customs and rail/road connectivity negotiations linking mainland Azerbaijan, Nakhchivan, Armenia’s Syunik, and Turkey.',
      claim_text: 'Unresolved sovereign transit vs. extraterritorial corridor dispute pivotal to Caspian–Mediterranean rail integration.',
      verified_facts: 'Bilateral border delimitation commissions active in 2024–2026 without finalized rail transit reopening agreement.',
      source: 'https://www.un.org/'
    },
  ];

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  async function fetchFirst(urls) {
    for (const u of urls) {
      try {
        const r = await fetch(u, { credentials: 'omit' });
        if (r.ok) return await r.json();
      } catch {}
    }
    return null;
  }

  function injectStyles() {
    if (document.getElementById('rsi-chord-styles')) return;
    const st = document.createElement('style');
    st.id = 'rsi-chord-styles';
    st.textContent = `.m-card{background:var(--s);border:1px solid var(--rule);border-radius:8px;padding:16px 18px;margin:14px 0}.m-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}.m-head h3{margin:0;font:600 18px/1.25 var(--fd);color:var(--ink)}.m-seg{display:inline-flex;border:1px solid var(--rule);border-radius:6px;overflow:hidden;background:var(--u)}.m-seg button{border:0;background:0 0;color:var(--mute);font:600 12px/1 var(--fm);padding:8px 12px;cursor:pointer;min-height:36px}.m-seg button[aria-pressed="true"],.m-btn.primary{background:var(--teal);color:#fff;border-color:var(--teal)}[data-theme="dark"] :is(.m-seg button[aria-pressed="true"],.m-btn.primary,.chord-tp[aria-pressed="true"]){color:#0B0F14}.m-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:14px}.m-kpi{background:var(--u);border:1px solid var(--rule);border-radius:6px;padding:10px 12px;display:flex;flex-direction:column;gap:4px;min-width:0}.m-kpi .k-l{font:600 10.5px/1.2 var(--fm);text-transform:uppercase;letter-spacing:.05em;color:var(--mute)}.m-kpi .k-v{font:700 20px/1.15 var(--fm);font-variant-numeric:tabular-nums;color:var(--ink)}.m-kpi .k-s{font:500 11.5px/1.3 var(--fu);color:var(--mute)}.m-kpi .k-b{align-self:flex-start;font:700 10.5px/1 var(--fm);padding:3px 6px;border-radius:3px}.m-kpi .k-neg{background:rgba(174,57,41,.14);color:var(--ox)}.m-kpi .k-pos{background:rgba(15,103,95,.14);color:var(--teal)}.m-kpi .k-warn{background:rgba(121,69,0,.13);color:var(--a)}[data-theme="dark"] .m-kpi .k-warn{background:rgba(245,158,11,.16)}.m-mirror-grid{display:grid;grid-template-columns:1.5fr 1fr;gap:14px;align-items:stretch}.m-darkwatch{background:var(--u);border:1px solid var(--rule);border-left:3px solid var(--a);border-radius:6px;padding:12px 14px;display:flex;flex-direction:column;justify-content:space-between;gap:8px}.m-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.m-btn{background:var(--s);color:var(--ink);border:1px solid var(--rule);border-radius:5px;padding:7px 11px;font:600 12px/1.2 var(--fm);cursor:pointer;min-height:36px;display:inline-flex;align-items:center;gap:6px}.m-btn:hover,.m-btn[aria-pressed="true"]{border-color:var(--teal);color:var(--teal)}.chord-shell{background:var(--s);border:1px solid var(--rule);border-radius:10px;overflow:hidden;margin:14px 0}.chord-shell.expanded{position:fixed;inset:12px;z-index:120;margin:0;display:flex;flex-direction:column;box-shadow:0 24px 64px rgba(0,0,0,.55)}.chord-bar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:10px 14px;background:var(--u);border-bottom:1px solid var(--rule)}.chord-pills{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.chord-pill{border:1px solid var(--rule);background:var(--s);color:var(--ink);border-radius:99px;padding:5px 11px;font:600 11.5px/1.2 var(--fm);cursor:pointer;display:inline-flex;align-items:center;gap:6px;min-height:32px}.chord-pill i{width:8px;height:8px;border-radius:50%;background:var(--c);display:inline-block}.chord-pill[aria-pressed="true"]{border-color:var(--teal);background:rgba(45,212,191,.13);color:var(--ink)}.chord-tbar{display:flex;flex-wrap:wrap;gap:5px;align-items:center;width:100%;padding-top:8px;border-top:1px solid var(--rule)}.chord-tlbl{font:700 10px/1 var(--fm);text-transform:uppercase;letter-spacing:.08em;color:var(--mute);margin-right:2px}.chord-tp{border:1px solid var(--rule);background:var(--s);color:var(--mute);border-radius:99px;padding:4px 9px;font:600 11px/1.15 var(--fm);cursor:pointer;min-height:28px;white-space:nowrap}.chord-tp:hover{border-color:var(--teal);color:var(--ink)}.chord-tp[aria-pressed="true"]{background:var(--ox);border-color:var(--ox);color:#fff}.t-badge{display:inline-block;font:700 10px/1.15 var(--fm);padding:2px 6px;border-radius:3px;border:1px solid currentColor;white-space:nowrap}.t-1{color:var(--ox);background:rgba(174,57,41,.12)}.t-2{color:var(--teal);background:rgba(15,103,95,.12)}.t-3{color:var(--b);background:rgba(7,91,131,.12)}.t-4,.t-5,.t-6,.t-7{color:var(--mute);background:rgba(93,86,81,.1)}.chord-stage{display:grid;grid-template-columns:minmax(0,1fr) 340px;min-height:540px}.chord-shell.expanded .chord-stage{flex:1;min-height:0}.chord-canvas-wrap{position:relative;min-height:520px;background:var(--leaf);overflow:hidden}.chord-canvas-wrap canvas{display:block;width:100%;height:100%;cursor:grab;touch-action:none}.chord-canvas-wrap canvas:active{cursor:grabbing}.chord-hint{position:absolute;left:12px;bottom:10px;font:500 11px/1.3 var(--fm);color:var(--mute);background:var(--s);border:1px solid var(--rule);padding:4px 9px;border-radius:4px;pointer-events:none;opacity:.92}.chord-inspector{border-left:1px solid var(--rule);background:var(--s);padding:14px 16px;overflow-y:auto;max-height:600px;display:flex;flex-direction:column;gap:10px}.chord-shell.expanded .chord-inspector{max-height:none}.chord-inspector h4{margin:0;font:600 17px/1.25 var(--fd);color:var(--ink)}.chord-badge{display:inline-block;font:700 10px/1.2 var(--fm);text-transform:uppercase;letter-spacing:.06em;padding:3px 7px;border-radius:3px;border:1px solid currentColor}.chord-rel-item{width:100%;text-align:left;background:var(--u);border:1px solid var(--rule);border-radius:6px;padding:9px 10px;cursor:pointer;color:var(--ink);display:flex;flex-direction:column;gap:3px}.chord-rel-item:hover,.chord-rel-item.active{border-color:var(--teal)}.chord-matrix{padding:12px 14px;overflow-x:auto}.chord-matrix th{cursor:pointer;user-select:none;white-space:nowrap}.stamp.caution{color:var(--a);border-color:var(--a)}.stamp.risk{color:#AE3929;border-color:#AE3929}[data-theme="dark"] .stamp.risk{color:#EF4444;border-color:#EF4444}@media(max-width:960px){.m-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.m-mirror-grid,.chord-stage{grid-template-columns:1fr}.chord-canvas-wrap{min-height:400px}.chord-inspector{border-left:0;border-top:1px solid var(--rule);max-height:none}.chord-tbar{flex-wrap:nowrap;overflow-x:auto;padding-bottom:2px}}`;
    document.head.appendChild(st);
  }

  // ---------- 1. DIVERSION MIRROR + AIS DARK-SHIP WATCH + PNG CARD EXPORTER ----------
  function exportWeeklyCard(tonnage, width, height) {
    const cv = document.createElement('canvas');
    cv.width = width;
    cv.height = height;
    const ctx = cv.getContext('2d');
    const isTT = height > width;
    const suez = tonnage.suez || [];
    const cape = tonnage.cape_of_good_hope || [];
    const avg = (arr, k) => arr.reduce((a, r) => a + (Number(r[k]) || 0), 0) / Math.max(1, arr.length);
    const sShips = avg(suez, 'n_total'), cShips = avg(cape, 'n_total');
    const sBase = tonnage.baselines_2023?.suez?.ships_per_day || 74;
    const cBase = tonnage.baselines_2023?.cape_of_good_hope?.ships_per_day || 48;
    const sPct = Math.round(((sShips - sBase) / sBase) * 100);
    const cPct = Math.round(((cShips - cBase) / cBase) * 100);
    const sMt = avg(suez, 'capacity') / 1e6;
    const cMt = avg(cape, 'capacity') / 1e6;

    // Obsidian Dark press-card backdrop
    ctx.fillStyle = '#0B0F14';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#AE3929';
    ctx.fillRect(0, 0, width, 8);

    const pad = isTT ? 56 : 52;
    ctx.fillStyle = '#F38F77';
    ctx.font = `700 ${isTT ? 20 : 16}px "IBM Plex Mono", monospace`;
    ctx.fillText('RED SEA INTELLIGENCE · WEEKLY MARITIME BRIEFING', pad, pad + 26);

    ctx.fillStyle = '#F1F5F9';
    ctx.font = `700 ${isTT ? 44 : 36}px Lora, Georgia, serif`;
    ctx.fillText('Suez Canal vs. Cape of Good Hope', pad, pad + (isTT ? 86 : 74));

    ctx.fillStyle = '#94A3B8';
    ctx.font = `500 ${isTT ? 22 : 18}px "IBM Plex Sans", sans-serif`;
    ctx.fillText(`Latest complete UTC day: ${tonnage.latest_complete_utc} · 30-day rolling average vs. 2023 baseline`, pad, pad + (isTT ? 124 : 108));

    // KPI boxes
    const boxY = pad + (isTT ? 160 : 138);
    const boxH = isTT ? 210 : 155;
    const boxW = (width - pad * 2 - 24) / 2;
    const drawBox = (x, title, val, sub, badge, badgeCol) => {
      ctx.fillStyle = '#121821';
      ctx.strokeStyle = '#233041';
      ctx.lineWidth = 2;
      ctx.fillRect(x, boxY, boxW, boxH);
      ctx.strokeRect(x, boxY, boxW, boxH);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `700 ${isTT ? 18 : 15}px "IBM Plex Mono", monospace`;
      ctx.fillText(title, x + 22, boxY + 34);
      ctx.fillStyle = '#F1F5F9';
      ctx.font = `700 ${isTT ? 48 : 40}px "IBM Plex Mono", monospace`;
      ctx.fillText(val, x + 22, boxY + (isTT ? 98 : 84));
      ctx.fillStyle = '#94A3B8';
      ctx.font = `500 ${isTT ? 20 : 16}px "IBM Plex Sans", sans-serif`;
      ctx.fillText(sub, x + 22, boxY + (isTT ? 136 : 114));
      ctx.fillStyle = badgeCol;
      ctx.font = `700 ${isTT ? 20 : 16}px "IBM Plex Mono", monospace`;
      ctx.fillText(badge, x + 22, boxY + (isTT ? 178 : 140));
    };
    drawBox(pad, 'SUEZ CANAL (BASE ~74/D)', `${sShips.toFixed(1)} ships/d`, `${sMt.toFixed(2)}M MT/d · Mean ${Math.round((sMt * 1e6) / sShips / 1000)}k MT/hull`, `${sPct}% vs 2023 baseline`, '#F38F77');
    drawBox(pad + boxW + 24, 'CAPE OF GOOD HOPE MIRROR', `${cShips.toFixed(1)} ships/d`, `${cMt.toFixed(2)}M MT/d · Mean ${Math.round((cMt * 1e6) / cShips / 1000)}k MT/hull`, `+${cPct}% diversion surge`, '#2DD4BF');

    // Dual trend chart
    const chY = boxY + boxH + (isTT ? 54 : 34);
    const chH = isTT ? 420 : 200;
    const chW = width - pad * 2;
    ctx.fillStyle = '#121821';
    ctx.strokeStyle = '#233041';
    ctx.fillRect(pad, chY, chW, chH);
    ctx.strokeRect(pad, chY, chW, chH);
    const maxV = 90;
    const mapY = v => chY + chH - 26 - ((v / maxV) * (chH - 52));
    // 2023 Suez baseline dashed
    ctx.save();
    ctx.strokeStyle = '#94A3B8';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad + 16, mapY(sBase));
    ctx.lineTo(pad + chW - 16, mapY(sBase));
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 14px "IBM Plex Mono", monospace`;
    ctx.fillText('2023 Suez Baseline (74/d)', pad + 22, mapY(sBase) - 8);

    const drawSeries = (arr, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      arr.forEach((r, i) => {
        const x = pad + 18 + (i / Math.max(1, arr.length - 1)) * (chW - 36);
        const y = mapY(r.n_total);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
    };
    drawSeries(cape, '#2DD4BF');
    drawSeries(suez, '#F38F77');

    // AIS Dark-ship watch footer box
    const noteY = chY + chH + (isTT ? 44 : 22);
    ctx.fillStyle = '#F59E0B';
    ctx.font = `700 ${isTT ? 18 : 14}px "IBM Plex Mono", monospace`;
    ctx.fillText('AIS SIGNAL-LOSS WATCH: AL HUDAYDAH (YEM) & ASSAB FLANK (ERI) — CORROBORATION TRIGGER ONLY', pad, noteY + 18);

    // Footer lockup
    ctx.fillStyle = '#233041';
    ctx.fillRect(pad, height - 76, width - pad * 2, 1.5);
    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 ${isTT ? 18 : 14}px "IBM Plex Mono", monospace`;
    ctx.fillText('Source: IMF PortWatch · UKMTO · U.S. MARAD 2026-013 · Washington, D.C.', pad, height - 40);
    ctx.fillStyle = '#F1F5F9';
    ctx.textAlign = 'right';
    ctx.fillText('@redseaintel · redseaintelligence.org', width - pad, height - 40);

    const a = document.createElement('a');
    a.download = `rsi-maritime-card-${width}x${height}-${tonnage.latest_complete_utc}.png`;
    a.href = cv.toDataURL('image/png');
    a.click();
  }

  function renderDiversionMirror(host, tonnage) {
    if (!host || !tonnage) return;
    let unit = 'dual';
    const suez = tonnage.suez || [];
    const cape = tonnage.cape_of_good_hope || [];
    const avg = (arr, k) => arr.reduce((a, r) => a + (Number(r[k]) || 0), 0) / Math.max(1, arr.length);

    const sShips = avg(suez, 'n_total'), cShips = avg(cape, 'n_total');
    const sMt = avg(suez, 'capacity'), cMt = avg(cape, 'capacity');
    const sBase = tonnage.baselines_2023?.suez?.ships_per_day || 74;
    const cBase = tonnage.baselines_2023?.cape_of_good_hope?.ships_per_day || 48;
    const sPct = Math.round(((sShips - sBase) / sBase) * 100);
    const cPct = Math.round(((cShips - cBase) / cBase) * 100);
    const sMean = Math.round(sMt / Math.max(1, sShips) / 1000);
    const cMean = Math.round(cMt / Math.max(1, cShips) / 1000);
    const sContShare = Math.round((avg(suez, 'capacity_container') / Math.max(1, sMt)) * 100);
    const cContShare = Math.round((avg(cape, 'capacity_container') / Math.max(1, cMt)) * 100);

    const draw = () => {
      const w = 520, h = 152, pL = 36, pR = 12, pT = 16, pB = 22;
      const isMt = unit === 'tons';
      const maxY = isMt ? 8.0 : 90;
      const sx = (i, n) => pL + (i / Math.max(1, n - 1)) * (w - pL - pR);
      const sy = v => pT + (1 - v / maxY) * (h - pT - pB);
      const pts = arr => arr.map((r, i) => `${sx(i, arr.length).toFixed(1)},${sy(isMt ? r.capacity / 1e6 : r.n_total).toFixed(1)}`).join(' ');
      const baseVal = isMt ? (tonnage.baselines_2023?.suez?.capacity_mt_per_day || 5180000) / 1e6 : sBase;

      host.innerHTML = `
        <div class="m-card">
          <div class="m-head">
            <div>
              <span class="eyebrow">IMF PortWatch · Observed-Date Denominator Lock (${esc(tonnage.latest_complete_utc)} UTC)</span>
              <h3>Suez Canal vs. 2023 Baseline &amp; Cape of Good Hope Diversion Mirror</h3>
            </div>
            <div class="m-seg" role="group" aria-label="Telemetry unit">
              <button type="button" data-u="dual" aria-pressed="${unit === 'dual'}">Dual</button>
              <button type="button" data-u="ships" aria-pressed="${unit === 'ships'}">Ships</button>
              <button type="button" data-u="tons" aria-pressed="${unit === 'tons'}">Metric Tons</button>
            </div>
          </div>
          <div class="m-kpis">
            <div class="m-kpi">
              <span class="k-l">Suez Canal (Base ~74/d)</span>
              <span class="k-v">${unit === 'tons' ? `${(sMt / 1e6).toFixed(2)}M MT/d` : `${sShips.toFixed(1)} ships/d`}</span>
              <span class="k-s">${unit === 'ships' ? `Mean ${sMean}k MT/vessel` : `${(sMt / 1e6).toFixed(2)}M MT/d · Mean ${sMean}k MT/hull`}</span>
              <span class="k-b k-neg">${sPct}% vs 2023</span>
            </div>
            <div class="m-kpi">
              <span class="k-l">Cape of Good Hope</span>
              <span class="k-v">${unit === 'tons' ? `${(cMt / 1e6).toFixed(2)}M MT/d` : `${cShips.toFixed(1)} ships/d`}</span>
              <span class="k-s">${unit === 'ships' ? `Mean ${cMean}k MT/vessel` : `${(cMt / 1e6).toFixed(2)}M MT/d · Mean ${cMean}k MT/hull`}</span>
              <span class="k-b k-pos">+${cPct}% vs 2023</span>
            </div>
            <div class="m-kpi">
              <span class="k-l">Container Tonnage Share</span>
              <span class="k-v">${sContShare}% vs ${cContShare}%</span>
              <span class="k-s">Suez vs. Cape ULCV share</span>
              <span class="k-b k-warn">ULCVs Diverted</span>
            </div>
            <div class="m-kpi">
              <span class="k-l">Observed Cutoff</span>
              <span class="k-v">${esc(tonnage.latest_complete_utc)}</span>
              <span class="k-s">30-day complete UTC series</span>
              <span class="k-b k-pos">Verified Series</span>
            </div>
          </div>
          <div class="m-mirror-grid">
            <div>
              <svg class="plot" viewBox="0 0 ${w} ${h}" role="img" aria-label="Suez Canal versus Cape of Good Hope 30-day diversion mirror">
                <line x1="${pL}" y1="${sy(baseVal).toFixed(1)}" x2="${w - pR}" y2="${sy(baseVal).toFixed(1)}" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="5 4"/>
                <text x="${pL + 4}" y="${(sy(baseVal) - 4).toFixed(1)}" font-size="10" fill="currentColor" opacity=".7">2023 Suez Baseline (${isMt ? '5.18M MT/d' : '74 ships/d'})</text>
                <polyline fill="none" stroke="${isDark() ? '#2DD4BF' : '#0F675F'}" stroke-width="2.4" points="${pts(cape)}"/>
                <polyline fill="none" stroke="${isDark() ? '#F38F77' : '#AE3929'}" stroke-width="2.4" points="${pts(suez)}"/>
                <text x="${pL}" y="${h - 4}" font-size="10" fill="currentColor" opacity=".65">${esc(suez[0]?.date || '')}</text>
                <text x="${w - pR}" y="${h - 4}" text-anchor="end" font-size="10" fill="currentColor" opacity=".65">${esc(tonnage.latest_complete_utc)} UTC</text>
              </svg>
              <div class="m-actions">
                <button type="button" class="m-btn primary" id="rsi-exp-x">Export X Card (1200×675)</button>
                <button type="button" class="m-btn" id="rsi-exp-tt">Export TikTok Card (1080×1350)</button>
                <a class="m-btn" href="/map/?r=maritime_red_sea&amp;dim=economic">Open Live Map ↗</a>
              </div>
            </div>
            <div class="m-darkwatch">
              <div>
                <span class="eyebrow">AIS Dark-Ship Watch · Berkeley Protocol</span>
                <h4 style="margin:4px 0 6px;font:600 15px/1.25 var(--fd)">Al Hudaydah (YEM) &amp; Assab Flank (ERI)</h4>
                <p class="small" style="margin:0">Monitored offshore corridors exhibiting elevated AIS transponder deactivation and GNSS position anomalies (12,234 anomalous AIS reports logged in UKMTO 7-day bulletin).</p>
              </div>
              <p class="small" style="margin:0;padding-top:6px;border-top:1px solid var(--rule)"><strong>Corroboration Trigger Only:</strong> AIS signal loss is NOT standalone proof of illicit transfer or sanction evasion; optical SAR/Sentinel-2 verification required.</p>
            </div>
          </div>
        </div>
      `;
      host.querySelectorAll('[data-u]').forEach(b => {
        b.onclick = () => { unit = b.dataset.u; draw(); };
      });
      host.querySelector('#rsi-exp-x')?.addEventListener('click', () => exportWeeklyCard(tonnage, 1200, 675));
      host.querySelector('#rsi-exp-tt')?.addEventListener('click', () => exportWeeklyCard(tonnage, 1080, 1350));
    };
    draw();
    window.addEventListener('rsi:themechange', draw);
  }

  // ---------- 2. HYDRATE 9-PORT STATUS BADGES ----------
  function hydratePortBadges(statusData) {
    if (!statusData?.ports) return;
    const byName = new Map(statusData.ports.map(p => [p.name.toLowerCase(), p]));
    document.querySelectorAll('#ports tbody tr').forEach(tr => {
      const a = tr.querySelector('th a');
      const stamp = tr.querySelector('td:last-child .stamp');
      if (!a || !stamp) return;
      const txt = a.textContent.trim().toLowerCase();
      const match = byName.get(txt) || statusData.ports.find(p => p.name.toLowerCase().includes(txt) || txt.includes(p.name.toLowerCase().split(' ')[0]));
      if (match) {
        stamp.textContent = match.status;
        stamp.className = `stamp ${match.tone}`;
        stamp.title = `${match.operator} · ${match.administration_note}`;
      }
    });
  }

  // ---------- 3. 3D ELEVATED SPATIAL TELEMETRY WHEEL (45-COUNTRY CORRIDOR CHORD AMPHITHEATER) ----------
  function mount3DChordHUD(host, data) {
    if (!host) return;
    const raw = data || {};

    // Merge all fetched base nodes (preserving ports, administration_note, names) + full 45-Country Macro Registry + External Powers
    const nodeMap = new Map();
    const registerNode = (n, isExt = false) => {
      if (!n || !n.id) return;
      const existing = nodeMap.get(n.id) || {};
      const tier = STATE_TIER[n.id] || n.tier || (isExt ? 8 : 7);
      const tierMeta = TIER_META[tier];
      nodeMap.set(n.id, {
        ...existing,
        ...n,
        ports: (n.ports && n.ports.length) ? n.ports : (existing.ports || []),
        administration_note: n.administration_note || existing.administration_note || '',
        tier,
        tierLabel: tierMeta ? tierMeta.label : 'External Power',
        external: tier === 8 || Boolean(isExt && !STATE_TIER[n.id]),
        side: tier <= 7 ? 'left' : 'right',
        angle: 0,
      });
    };

    MACRO_45_NODES.forEach(n => registerNode(n, false));
    EXTERNAL_PARTNERS.forEach(n => registerNode(n, true));
    (raw.littoral_states || []).forEach(n => registerNode(n, false));
    (raw.external_powers || []).forEach(n => registerNode(n, !STATE_TIER[n.id]));

    // Merge all existing JSON relations 100% intact + supplemental 45-country linkages (deduplicated by ID)
    const seenIds = new Set();
    const rawRelations = [];
    for (const r of (raw.relations || [])) {
      if (!r || !r.id || seenIds.has(r.id)) continue;
      seenIds.add(r.id);
      rawRelations.push(r);
    }
    for (const r of SUPPLEMENTAL_RELATIONS) {
      if (!seenIds.has(r.id)) {
        seenIds.add(r.id);
        rawRelations.push(r);
      }
    }

    const computeTier = r => {
      const a = STATE_TIER[r.from] || 8;
      const b = STATE_TIER[r.to] || 8;
      return Math.min(7, Math.min(a, b));
    };

    const relations = rawRelations
      .filter(r => nodeMap.has(r.from) && nodeMap.has(r.to))
      .map(r => {
        const tier = computeTier(r);
        return { ...r, tier, tierLabel: TIER_META[tier].label };
      })
      .sort((a, b) => (a.tier - b.tier) || ((b.weight || 3) - (a.weight || 3)) || String(a.id).localeCompare(String(b.id), undefined, { numeric: true }));

    const matchesTheater = (r, t) => {
      if (!t || t === 'all') return true;
      if (t === 'red_sea_7') return THEATER_SETS.red_sea_7.has(r.from) || THEATER_SETS.red_sea_7.has(r.to);
      if (t === 'eritrean_11') return THEATER_SETS.eritrean_11.has(r.from) || THEATER_SETS.eritrean_11.has(r.to);
      if (t === 'nile_valley') return THEATER_SETS.nile_core.has(r.from) || THEATER_SETS.nile_core.has(r.to) || (THEATER_SETS.nile_basin.has(r.from) && THEATER_SETS.nile_basin.has(r.to));
      if (t === 'arabia') return THEATER_SETS.arabia_core.has(r.from) || THEATER_SETS.arabia_core.has(r.to) || (THEATER_SETS.arabia_pen.has(r.from) && THEATER_SETS.arabia_pen.has(r.to));
      if (t === 'north_africa_sahara') return THEATER_SETS.north_africa_sahara.has(r.from) || THEATER_SETS.north_africa_sahara.has(r.to);
      if (t === 'levant_emed') return THEATER_SETS.levant_emed.has(r.from) || THEATER_SETS.levant_emed.has(r.to);
      if (t === 'macro_arc') return THEATER_SETS.macro_arc.has(r.from) || THEATER_SETS.macro_arc.has(r.to);
      return true;
    };

    const S = {
      kind: 'all',
      theater: 'all',
      verifiedOnly: false,
      viewMode: '3d', // '3d' | 'table'
      expanded: false,
      hoverNode: null,
      hoverRel: null,
      selectedNode: null,
      selectedRel: relations[0] || null,
      yaw: 0.08,
      pitch: 0.82,    // sculpted tilted amphitheater angle
      zoom: 1.0,
      vy: 0,
      vp: 0,
      dragging: false,
      lastX: 0,
      lastY: 0,
      moved: false,
      sortCol: 'tier',
      sortAsc: true,
    };

    const theaterRels = () => relations.filter(r => matchesTheater(r, S.theater));
    const filteredRels = () => relations.filter(r =>
      matchesTheater(r, S.theater) &&
      (S.kind === 'all' || r.kind === S.kind) &&
      (!S.verifiedOnly || r.status === 'verified_multi_source')
    );

    // Order ring so Tier 1 (Red Sea 7) commands the prominent foreground center arc (+PI/2),
    // flanked by Tier 2 (Eritrean Region 11) & Tier 3 (Nile Valley) on front-left, Tier 4 (Arabia) on front-right.
    const RING_GROUP_ORDER = [1, 2, 3, 5, 8, 7, 6, 4];
    let activeNodeList = [];
    let tierArcBounds = {};

    function layoutActiveNodes() {
      const tRels = theaterRels();
      let ids;
      if (S.theater === 'all') {
        ids = new Set(nodeMap.keys());
      } else {
        ids = new Set();
        tRels.forEach(r => { ids.add(r.from); ids.add(r.to); });
      }
      const list = Array.from(ids).map(id => nodeMap.get(id)).filter(Boolean);
      const grpIdx = t => {
        const ix = RING_GROUP_ORDER.indexOf(t);
        return ix === -1 ? 9 : ix;
      };
      list.sort((a, b) => (grpIdx(a.tier) - grpIdx(b.tier)) || a.id.localeCompare(b.id));

      const slotWeight = n => {
        if (S.theater !== 'all') return n.tier === 1 ? 1.4 : (n.tier === 2 ? 1.25 : 1.0);
        if (n.tier === 1) return 2.4;
        if (n.tier === 2) return 1.85;
        if (n.tier === 3) return 1.4;
        return 1.0;
      };
      const weights = list.map(slotWeight);
      const totalW = weights.reduce((s, w) => s + w, 0) || 1;
      const t1SpanW = list.reduce((s, n, idx) => s + (n.tier === 1 ? weights[idx] : 0), 0);
      const startAngle = Math.PI * 0.5 - (t1SpanW / totalW) * Math.PI;

      let acc = 0;
      tierArcBounds = {};
      list.forEach((n, idx) => {
        const w = weights[idx];
        const a0 = startAngle + (acc / totalW) * Math.PI * 2;
        const aMid = startAngle + ((acc + w * 0.5) / totalW) * Math.PI * 2;
        const a1 = startAngle + ((acc + w) / totalW) * Math.PI * 2;
        n.angle = aMid;
        if (n.tier <= 3) {
          if (!tierArcBounds[n.tier]) tierArcBounds[n.tier] = { min: a0, max: a1 };
          else {
            tierArcBounds[n.tier].min = Math.min(tierArcBounds[n.tier].min, a0);
            tierArcBounds[n.tier].max = Math.max(tierArcBounds[n.tier].max, a1);
          }
        }
        acc += w;
      });
      activeNodeList = list;
    }

    layoutActiveNodes();

    host.innerHTML = `
      <div class="chord-shell" id="chord-shell">
        <div class="chord-bar">
          <div class="chord-pills" role="group" aria-label="Filter bilateral treaties by category">
            <button type="button" class="chord-pill" data-k="all" id="chord-all-k" aria-pressed="true">All (${relations.length})</button>
            <button type="button" class="chord-pill" data-k="defense" aria-pressed="false"><i style="--c:#2DD4BF"></i>Defense &amp; Basing</button>
            <button type="button" class="chord-pill" data-k="port_lease" aria-pressed="false"><i style="--c:#F59E0B"></i>Port Leases</button>
            <button type="button" class="chord-pill" data-k="trade" aria-pressed="false"><i style="--c:#38BDF8"></i>Trade &amp; Water</button>
            <button type="button" class="chord-pill" data-k="dispute" aria-pressed="false"><i style="--c:#EF4444"></i>Disputes</button>
          </div>
          <div class="chord-pills">
            <button type="button" class="m-btn" id="chord-ver" aria-pressed="false">Verified Only</button>
            <button type="button" class="m-btn" id="chord-mode" aria-pressed="false">Sortable Matrix Table</button>
            <button type="button" class="m-btn" id="chord-reset">Reset View</button>
            <button type="button" class="m-btn" id="chord-expand" aria-pressed="false" title="Expand Full-Width">⛶ Expand</button>
          </div>
          <div class="chord-tbar" role="group" aria-label="Filter by strategic theater priority">
            <span class="chord-tlbl">Theater Priority:</span>
            ${THEATER_FILTERS.map((tf, i) => `<button type="button" class="chord-tp" data-t="${esc(tf.id)}" aria-pressed="${i === 0 ? 'true' : 'false'}">${esc(tf.label)}</button>`).join('')}
          </div>
        </div>
        <div class="chord-stage" id="chord-stage">
          <div class="chord-canvas-wrap" id="chord-canvas-wrap">
            <canvas id="chord-canvas" aria-label="3D Elevated 45-Country Corridor Chord and Port-Lease Telemetry Wheel"></canvas>
            <div class="chord-hint">Drag to orbit/tilt · Scroll to zoom · Click any ribbon or state (45 Macro + 6 Global) to inspect</div>
          </div>
          <aside class="chord-inspector" id="chord-inspector" aria-live="polite"></aside>
        </div>
        <div class="chord-matrix" id="chord-matrix" hidden></div>
      </div>
    `;

    const shell = host.querySelector('#chord-shell');
    const stage = host.querySelector('#chord-stage');
    const wrap = host.querySelector('#chord-canvas-wrap');
    const canvas = host.querySelector('#chord-canvas');
    const inspector = host.querySelector('#chord-inspector');
    const matrixBox = host.querySelector('#chord-matrix');
    const allKBtn = host.querySelector('#chord-all-k');
    const ctx = canvas.getContext('2d');

    function syncFilterState() {
      layoutActiveNodes();
      const tRels = theaterRels();
      if (allKBtn) allKBtn.textContent = `All (${tRels.length})`;
      const rels = filteredRels();
      if (S.selectedNode && !activeNodeList.some(n => n.id === S.selectedNode.id)) {
        S.selectedNode = null;
      }
      if (S.selectedRel && !rels.some(r => r.id === S.selectedRel.id)) {
        S.selectedRel = rels[0] || null;
      } else if (!S.selectedNode && !S.selectedRel) {
        S.selectedRel = rels[0] || null;
      }
      renderInspector();
      if (S.viewMode === 'table') renderMatrixTable();
    }

    // 3D projection helpers
    let W = 760, H = 540, dpr = 1;
    let screenNodes = [];
    let screenRibbons = [];

    function resize() {
      const rect = wrap.getBoundingClientRect();
      W = Math.max(320, Math.round(rect.width || 760));
      H = Math.max(380, Math.round(rect.height || 540));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }

    function project(x, y, z) {
      const cy = Math.cos(S.yaw), sy = Math.sin(S.yaw);
      const x1 = x * cy - y * sy;
      const y1 = x * sy + y * cy;
      const cp = Math.cos(S.pitch), sp = Math.sin(S.pitch);
      const y2 = y1 * cp - z * sp;
      const z2 = y1 * sp + z * cp;
      const fov = 920;
      const scale = (fov / (fov - z2)) * S.zoom;
      return {
        x: W * 0.5 + x1 * scale,
        y: H * 0.54 + y2 * scale,
        z: z2,
        scale,
      };
    }

    const statusBadge = st => {
      if (st === 'verified_multi_source') return { full: 'Verified Multi-Source', short: 'Verified', cls: 'good' };
      if (st === 'attributed_osint') return { full: 'Attributed OSINT', short: 'OSINT', cls: 'caution' };
      return { full: 'Uncorroborated Claim', short: 'Claim', cls: 'caution' };
    };

    function renderInspector() {
      const pal = palette();
      const rels = filteredRels();
      if (S.selectedNode) {
        const n = S.selectedNode;
        const conn = rels.filter(r => r.from === n.id || r.to === n.id);
        inspector.innerHTML = `
          <div>
            <span class="eyebrow">${esc(n.region || (n.external ? 'Global External Power' : '45-Country Macro'))} · ${esc(n.id)}</span>
            <h4>${esc(n.name)}</h4>
            <div style="margin-top:6px"><span class="t-badge t-${Math.min(7, n.tier)}">${esc(n.tierLabel)}</span></div>
            ${n.ports?.length ? `<p class="small" style="margin:6px 0 0"><strong>Monitored Ports / Hubs:</strong> ${esc(n.ports.join(', '))}</p>` : ''}
            ${n.administration_note ? `<p class="small" style="margin:4px 0 0">${esc(n.administration_note)}</p>` : ''}
          </div>
          <div style="font:600 11px/1.3 var(--fm);color:var(--mute);text-transform:uppercase">Active Maritime &amp; Corridor Footprint (${conn.length})</div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${conn.map(r => {
              const other = nodeMap.get(r.from === n.id ? r.to : r.from);
              const col = pal[r.kind] || pal.trade;
              return `<button type="button" class="chord-rel-item" data-pick-rel="${esc(r.id)}">
                <span style="display:flex;justify-content:space-between;gap:6px;align-items:center">
                  <strong style="font:600 13px/1.25 var(--fu)">${esc(r.title)}</strong>
                  <span style="font:700 10px/1 var(--fm);color:${col}">${esc(KIND_META[r.kind]?.short || r.kind)}</span>
                </span>
                <span class="small" style="margin:0">${esc(other?.name || '')} · ${esc(r.tierLabel)} · ${esc(r.date)}</span>
              </button>`;
            }).join('') || '<p class="small">No active treaties under current filters.</p>'}
          </div>
        `;
        inspector.querySelectorAll('[data-pick-rel]').forEach(b => {
          b.onclick = () => {
            const found = relations.find(x => x.id === b.dataset.pickRel);
            if (found) { S.selectedNode = null; S.selectedRel = found; renderInspector(); }
          };
        });
        return;
      }

      const r = (S.selectedRel && rels.some(x => x.id === S.selectedRel.id)) ? S.selectedRel : rels[0];
      if (!r) {
        inspector.innerHTML = `<p class="small">No relations match the active category and theater priority filters.</p>`;
        return;
      }
      const nA = nodeMap.get(r.from), nB = nodeMap.get(r.to);
      const col = pal[r.kind] || pal.trade;
      const sb = statusBadge(r.status);
      inspector.innerHTML = `
        <div>
          <span class="eyebrow">${esc(r.id)} · ${esc(KIND_META[r.kind]?.label || r.kind)}</span>
          <h4>${esc(r.title)}</h4>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
            <span class="t-badge t-${r.tier}">${esc(r.tierLabel)}</span>
            <span class="chord-badge" style="color:${col}">${esc(KIND_META[r.kind]?.short || r.kind)}</span>
            <span class="chord-badge" style="color:${sb.cls === 'good' ? pal.defense : pal.port_lease}">${esc(sb.full)}</span>
            ${r.dual_use ? `<span class="chord-badge" style="color:${pal.accent}">Dual-Use Mil/Com</span>` : ''}
          </div>
        </div>
        <div style="background:var(--u);border:1px solid var(--rule);border-radius:6px;padding:10px 12px;font-size:12.5px">
          <div><strong>Signatories:</strong> <button type="button" class="m-btn" style="padding:2px 7px;min-height:24px;font-size:11px" data-jump-node="${esc(nA?.id)}">${esc(nA?.name)}</button> ↔ <button type="button" class="m-btn" style="padding:2px 7px;min-height:24px;font-size:11px" data-jump-node="${esc(nB?.id)}">${esc(nB?.name)}</button></div>
          <div style="margin-top:6px"><strong>Term / Effective:</strong> <span class="mono">${esc(r.date)}</span></div>
          <div style="margin-top:4px"><strong>Operator / Mechanism:</strong> ${esc(r.operator || 'Bilateral State Framework')}</div>
        </div>
        <div style="font-size:13px;line-height:1.45">
          <p style="margin:0 0 8px"><strong style="color:${pal.port_lease}">Stated / Claimed Scope:</strong> ${esc(r.claim_text || r.detail)}</p>
          <p style="margin:0 0 8px"><strong style="color:${pal.defense}">Verified Facts:</strong> ${esc(r.verified_facts || r.detail)}</p>
        </div>
        <div style="margin-top:auto;padding-top:8px;border-top:1px solid var(--rule);display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px">
          <a href="${esc(r.source)}" target="_blank" rel="noopener">Archived Primary Source ↗</a>
          <span class="mono" style="color:var(--mute)">Weight ${r.weight || 4}/5</span>
        </div>
      `;
      inspector.querySelectorAll('[data-jump-node]').forEach(b => {
        b.onclick = () => {
          S.selectedNode = nodeMap.get(b.dataset.jumpNode) || null;
          renderInspector();
        };
      });
    }

    function renderMatrixTable() {
      const dir = S.sortAsc ? 1 : -1;
      const rels = filteredRels().slice().sort((a, b) => {
        if (S.sortCol === 'tier') {
          const d = (a.tier - b.tier) * dir;
          if (d !== 0) return d;
          const dw = (b.weight || 3) - (a.weight || 3);
          return dw || String(a.id).localeCompare(String(b.id), undefined, { numeric: true });
        }
        if (S.sortCol === 'id') return String(a.id).localeCompare(String(b.id), undefined, { numeric: true }) * dir;
        if (S.sortCol === 'from' || S.sortCol === 'to') {
          const an = nodeMap.get(a[S.sortCol])?.name || a[S.sortCol] || '';
          const bn = nodeMap.get(b[S.sortCol])?.name || b[S.sortCol] || '';
          return an.localeCompare(bn) * dir;
        }
        return String(a[S.sortCol] || '').localeCompare(String(b[S.sortCol] || '')) * dir;
      });
      const sortArrow = col => S.sortCol === col ? (S.sortAsc ? ' ▲' : ' ▼') : '';
      matrixBox.innerHTML = `
        <div class="wrap" tabindex="0">
          <table aria-label="Sortable 45-country bilateral maritime treaties and port concessions matrix">
            <thead><tr>
              <th data-sc="tier">Priority${sortArrow('tier')}</th>
              <th data-sc="id">ID${sortArrow('id')}</th>
              <th data-sc="title">Treaty / Concession${sortArrow('title')}</th>
              <th data-sc="from">Littoral / Party A${sortArrow('from')}</th>
              <th data-sc="to">Partner / Party B${sortArrow('to')}</th>
              <th data-sc="kind">Category${sortArrow('kind')}</th>
              <th data-sc="operator">Operator${sortArrow('operator')}</th>
              <th data-sc="date">Term${sortArrow('date')}</th>
              <th data-sc="status">Verification${sortArrow('status')}</th>
            </tr></thead>
            <tbody>
              ${rels.map(r => {
                const sb = statusBadge(r.status);
                return `<tr>
                  <td><span class="t-badge t-${r.tier}">${esc(r.tierLabel)}</span></td>
                  <td class="mono">${esc(r.id)}</td>
                  <td><strong>${esc(r.title)}</strong>${r.dual_use ? ' <span class="stamp caution" style="font-size:9px;padding:1px 4px">Dual-Use</span>' : ''}</td>
                  <td>${esc(nodeMap.get(r.from)?.name || r.from)}</td>
                  <td>${esc(nodeMap.get(r.to)?.name || r.to)}</td>
                  <td>${esc(KIND_META[r.kind]?.short || r.kind)}</td>
                  <td>${esc(r.operator || '—')}</td>
                  <td class="mono">${esc(r.date)}</td>
                  <td><span class="stamp ${sb.cls}">${esc(sb.short)}</span></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
      matrixBox.querySelectorAll('th[data-sc]').forEach(th => {
        th.onclick = () => {
          const c = th.dataset.sc;
          if (S.sortCol === c) S.sortAsc = !S.sortAsc;
          else { S.sortCol = c; S.sortAsc = true; }
          renderMatrixTable();
        };
      });
    }

    // Main 3D animation loop
    let animT = 0;
    function drawFrame() {
      if (S.viewMode === '3d') {
        if (!S.dragging) {
          S.yaw += S.vy;
          S.pitch = Math.max(0.28, Math.min(1.32, S.pitch + S.vp));
          S.vy *= 0.92;
          S.vp *= 0.92;
          if (!REDUCED && !S.hoverNode && !S.hoverRel) {
            S.yaw += 0.00075;
          }
        }
        animT += REDUCED ? 0 : 0.008;
        paint3D();
      }
      requestAnimationFrame(drawFrame);
    }

    function paint3D() {
      const pal = palette();
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, W, H);

      const R = Math.min(W, H) * (W < 460 ? 0.28 : 0.37);
      const rels = filteredRels();
      const focusNodeId = S.hoverNode?.id || S.selectedNode?.id || null;
      const focusRelId = S.hoverRel?.id || (!focusNodeId && S.selectedRel?.id) || null;
      const dense = activeNodeList.length > 28;

      // 1. Sculpted 3D Orbital Amphitheater Disc (concentric rings + radial ticks)
      const drawRing3D = (rad, stroke, width, dash = [], fill = null) => {
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= 96; i++) {
          const a = (i / 96) * Math.PI * 2;
          const p = project(Math.cos(a) * rad, Math.sin(a) * rad, 0);
          if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = width;
          if (dash.length) ctx.setLineDash(dash);
          ctx.stroke();
        }
        ctx.restore();
      };

      drawRing3D(R * 1.08, pal.discEdge, 1.2, [], pal.discFill);
      drawRing3D(R, pal.rule, 1.4);
      drawRing3D(R * 0.66, pal.tick, 1, [3, 5]);
      drawRing3D(R * 0.34, pal.tick, 0.8, [2, 6]);

      // Prominent Primary-Arc Rim Glows for Tier 1 Red Sea 7, Tier 2 Eritrean 11 & Tier 3 Nile Valley
      const drawArcBand = (a0, a1, col, lw = 4.5) => {
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const a = a0 + (i / 40) * (a1 - a0);
          const p = project(Math.cos(a) * (R * 1.045), Math.sin(a) * (R * 1.045), 0);
          if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.stroke();
        ctx.restore();
      };
      if (tierArcBounds[1]) drawArcBand(tierArcBounds[1].min, tierArcBounds[1].max, pal.t1Arc, 5.2);
      if (tierArcBounds[2]) drawArcBand(tierArcBounds[2].min, tierArcBounds[2].max, pal.t2Arc, 4.2);
      if (tierArcBounds[3]) drawArcBand(tierArcBounds[3].min, tierArcBounds[3].max, pal.t3Arc, 3.2);

      // 72 precision compass ticks around the disc
      ctx.strokeStyle = pal.tick;
      ctx.lineWidth = 1;
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const p1 = project(Math.cos(a) * (R * 0.96), Math.sin(a) * (R * 0.96), 0);
        const p2 = project(Math.cos(a) * (R * (i % 6 === 0 ? 1.08 : 1.02)), Math.sin(a) * (R * (i % 6 === 0 ? 1.08 : 1.02)), 0);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      // 2. Elevated 3D Parabolic Ribbons (depth-sorted back-to-front; Tier 1 & 2 brighter & taller)
      screenRibbons = [];
      const ribbonItems = rels.map(r => {
        const a = nodeMap.get(r.from), b = nodeMap.get(r.to);
        const ax = Math.cos(a.angle) * R, ay = Math.sin(a.angle) * R;
        const bx = Math.cos(b.angle) * R, by = Math.sin(b.angle) * R;
        const dist = Math.hypot(bx - ax, by - ay);
        const tierBoost = r.tier === 1 ? 1.18 : (r.tier === 2 ? 1.08 : 0.92);
        const peakH = (44 + (r.weight || 3) * 16) * (0.65 + (dist / (2 * R)) * 0.55) * tierBoost;
        const pts = [];
        let zSum = 0;
        const segs = 24;
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          const pull = 1 - 0.16 * Math.sin(Math.PI * t);
          const x = (ax + (bx - ax) * t) * pull;
          const y = (ay + (by - ay) * t) * pull;
          const z = 4 * peakH * t * (1 - t);
          const p = project(x, y, z);
          pts.push(p);
          zSum += p.z;
        }
        return { r, pts, zAvg: zSum / pts.length };
      }).sort((u, v) => u.zAvg - v.zAvg);

      for (const item of ribbonItems) {
        const { r, pts } = item;
        const col = pal[r.kind] || pal.trade;
        const isHit = (focusNodeId && (r.from === focusNodeId || r.to === focusNodeId)) || (focusRelId && r.id === focusRelId);
        const dimAll = Boolean(focusNodeId || S.hoverRel);
        const baseAlpha = S.theater === 'all'
          ? (r.tier === 1 ? 0.78 : (r.tier === 2 ? 0.68 : (r.tier === 3 ? 0.54 : 0.34)))
          : 0.74;
        const alpha = dimAll ? (isHit ? 0.96 : 0.08) : (focusRelId === r.id ? 0.96 : baseAlpha);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = col;
        const baseW = (r.tier <= 2 ? 1.55 : 0.95) + (r.weight || 3) * (r.tier <= 2 ? 0.25 : 0.16);
        ctx.lineWidth = isHit ? 3.2 : baseW;
        if (r.kind === 'dispute' || r.status !== 'verified_multi_source') {
          ctx.setLineDash(r.kind === 'dispute' ? [7, 5] : [3, 4]);
        }
        ctx.beginPath();
        pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
        ctx.stroke();

        // Telemetry pulse riding along highlighted & Tier 1/2 active ribbons
        if (!REDUCED && (isHit || (alpha > 0.55 && (r.tier <= 2 || S.theater !== 'all')))) {
          const idx = Math.floor(((animT * (0.45 + (r.weight || 3) * 0.08) + (parseInt(r.id.slice(2), 10) || 1) * 0.17) % 1) * (pts.length - 1));
          const pt = pts[idx];
          if (pt) {
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, isHit ? 3.5 : 2.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
        screenRibbons.push(item);
      }

      // 3. Orbital Nodes (drawn back-to-front for accurate 3D occlusion)
      screenNodes = activeNodeList.map(n => {
        const x = Math.cos(n.angle) * R, y = Math.sin(n.angle) * R;
        const p = project(x, y, 2);
        const lp = project(Math.cos(n.angle) * (R * (n.tier <= 2 ? 1.16 : 1.13)), Math.sin(n.angle) * (R * (n.tier <= 2 ? 1.16 : 1.13)), 2);
        const deg = rels.filter(r => r.from === n.id || r.to === n.id).length;
        return { n, p, lp, deg };
      }).sort((a, b) => a.p.z - b.p.z);

      const nodeColor = n => {
        if (n.tier === 1) return pal.t1;
        if (n.tier === 2) return pal.t2;
        if (n.tier === 3) return pal.t3;
        if (n.external) return pal.ext;
        return pal.macro;
      };

      const nodeMeta = new Map();
      for (const item of screenNodes) {
        const { n, p, deg } = item;
        const isSel = S.selectedNode?.id === n.id || S.hoverNode?.id === n.id;
        const isConn = Boolean(focusNodeId && rels.some(r => (r.from === focusNodeId && r.to === n.id) || (r.to === focusNodeId && r.from === n.id)));
        const isRelEnd = Boolean(focusRelId && rels.some(r => r.id === focusRelId && (r.from === n.id || r.to === n.id)));
        const bright = !focusNodeId && !S.hoverRel ? true : (isSel || isConn || isRelEnd);
        nodeMeta.set(n.id, { isSel, isConn, isRelEnd, bright });

        const tierBase = n.tier === 1 ? 5.6 : (n.tier === 2 ? 4.9 : (n.tier === 3 ? 4.4 : 3.6));
        const rad = Math.max(3.4, (tierBase + Math.min(deg, 6) * 0.52) * p.scale);
        const fill = nodeColor(n);

        ctx.save();
        ctx.globalAlpha = bright ? 1 : 0.24;
        if (n.tier <= 2 && bright) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, rad + 3.2, 0, Math.PI * 2);
          ctx.strokeStyle = fill;
          ctx.globalAlpha = isSel ? 0.85 : 0.35;
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = fill;
        ctx.strokeStyle = isSel ? pal.ink : pal.bg;
        ctx.lineWidth = isSel ? 2.4 : 1.3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 4. Priority-Ordered Non-Colliding Labels (Focused → Tier 1 Red Sea 7 → Tier 2 Eritrean 11 → Tier 3 Nile → foreground z)
      const labelQueue = screenNodes.slice().sort((a, b) => {
        const ma = nodeMeta.get(a.n.id), mb = nodeMeta.get(b.n.id);
        const pa = (ma.isSel || ma.isRelEnd) ? 0 : (ma.isConn ? 1 : (a.n.tier + 1));
        const pb = (mb.isSel || mb.isRelEnd) ? 0 : (mb.isConn ? 1 : (b.n.tier + 1));
        return (pa - pb) || (b.p.z - a.p.z);
      });

      const placedBoxes = [];
      const overlaps = box => placedBoxes.some(b => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2));

      for (const item of labelQueue) {
        const { n, lp } = item;
        const { isSel, isConn, isRelEnd, bright } = nodeMeta.get(n.id);
        const cleanName = n.name.replace(' (ISO: SOM)', ' (SOM)');
        const label = (dense && n.tier > 2 && !isSel && !isRelEnd && !isConn) ? n.id : cleanName;
        const isPriority = n.tier <= 2;
        const fSize = isSel || isRelEnd ? 12 : (isPriority ? 11 : 9.8);

        ctx.save();
        ctx.font = `${isSel || isRelEnd || isPriority ? '700' : '600'} ${fSize}px "IBM Plex Mono", monospace`;
        const tw = ctx.measureText(label).width;
        const alignRight = lp.x < W * 0.5;
        const lx = Math.max(6, Math.min(W - tw - 6, alignRight ? lp.x - tw - 4 : lp.x + 4));
        const ly = Math.max(30, Math.min(H - 26, lp.y + 4));
        const box = { x1: lx - 3, y1: ly - fSize, x2: lx + tw + 3, y2: ly + 3 };

        if (isSel || isRelEnd || !overlaps(box)) {
          placedBoxes.push(box);
          ctx.globalAlpha = bright ? 1 : 0.35;
          ctx.fillStyle = pal.pillBg;
          ctx.fillRect(box.x1, box.y1, box.x2 - box.x1, box.y2 - box.y1);
          ctx.fillStyle = isSel || isRelEnd ? pal.ink : (isPriority && bright ? nodeColor(n) : (bright ? pal.ink : pal.mute));
          ctx.fillText(label, lx, ly);
        }
        ctx.restore();
      }

      // Dynamic Theater Priority Corner Legends
      const activeTf = THEATER_FILTERS.find(tf => tf.id === S.theater) || THEATER_FILTERS[0];
      const macroActive = activeNodeList.filter(n => !n.external).length;
      ctx.font = `700 ${W < 460 ? 9.5 : 10.5}px "IBM Plex Mono", monospace`;
      ctx.fillStyle = pal.t1;
      ctx.fillText(W < 460 ? `◂ ${activeTf.label.toUpperCase()}` : `◂ ${activeTf.label.toUpperCase()} · T1 RED SEA 7 / T2 ERITREAN 11`, 12, 22);
      ctx.fillStyle = pal.t2;
      ctx.textAlign = 'right';
      ctx.fillText(`${rels.length} LINKAGES · ${macroActive}/45 MACRO ▸`, W - 12, 22);
      ctx.textAlign = 'left';
      ctx.restore();
    }

    function ptrXY(e) {
      const rect = canvas.getBoundingClientRect();
      const sx = rect.width ? W / rect.width : 1;
      const sy = rect.height ? H / rect.height : 1;
      return {
        mx: (e.clientX - rect.left) * sx,
        my: (e.clientY - rect.top) * sy,
      };
    }

    function hitTest(mx, my) {
      for (let i = screenNodes.length - 1; i >= 0; i--) {
        const it = screenNodes[i];
        if (Math.hypot(mx - it.p.x, my - it.p.y) < 16) return { type: 'node', item: it.n };
      }
      let best = null, bestD = 10;
      for (const rb of screenRibbons) {
        for (let i = 0; i < rb.pts.length - 1; i++) {
          const a = rb.pts[i], b = rb.pts[i + 1];
          const dx = b.x - a.x, dy = b.y - a.y;
          const len2 = dx * dx + dy * dy || 1;
          const t = Math.max(0, Math.min(1, ((mx - a.x) * dx + (my - a.y) * dy) / len2));
          const d = Math.hypot(mx - (a.x + t * dx), my - (a.y + t * dy));
          if (d < bestD) { bestD = d; best = rb.r; }
        }
      }
      if (best) return { type: 'rel', item: best };
      return null;
    }

    // Pointer events (with mobile 1:1 scaling + pointercancel/lostpointercapture safety)
    const endDrag = () => { S.dragging = false; };
    canvas.addEventListener('pointerdown', e => {
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      S.dragging = true;
      S.moved = false;
      S.lastX = e.clientX;
      S.lastY = e.clientY;
    });
    canvas.addEventListener('pointermove', e => {
      const { mx, my } = ptrXY(e);
      if (S.dragging) {
        const dx = e.clientX - S.lastX, dy = e.clientY - S.lastY;
        if (Math.abs(dx) + Math.abs(dy) > 3) S.moved = true;
        S.yaw += dx * 0.008;
        S.pitch = Math.max(0.28, Math.min(1.32, S.pitch + dy * 0.007));
        S.vy = dx * 0.0025;
        S.vp = dy * 0.002;
        S.lastX = e.clientX;
        S.lastY = e.clientY;
        return;
      }
      const hit = hitTest(mx, my);
      S.hoverNode = hit?.type === 'node' ? hit.item : null;
      S.hoverRel = hit?.type === 'rel' ? hit.item : null;
      canvas.style.cursor = hit ? 'pointer' : 'grab';
    });
    canvas.addEventListener('pointerup', e => {
      S.dragging = false;
      if (!S.moved) {
        const { mx, my } = ptrXY(e);
        const hit = hitTest(mx, my);
        if (hit?.type === 'node') {
          S.selectedNode = S.selectedNode?.id === hit.item.id ? null : hit.item;
          if (S.selectedNode) S.selectedRel = null;
          renderInspector();
        } else if (hit?.type === 'rel') {
          S.selectedNode = null;
          S.selectedRel = hit.item;
          renderInspector();
        }
      }
    });
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('lostpointercapture', endDrag);
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      S.zoom = Math.max(0.72, Math.min(1.65, S.zoom - e.deltaY * 0.0008));
    }, { passive: false });

    // Toolbar controls — category, theater priority, verification, view mode, reset, expand
    host.querySelectorAll('[data-k]').forEach(btn => {
      btn.onclick = () => {
        S.kind = btn.dataset.k;
        host.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        syncFilterState();
      };
    });
    host.querySelectorAll('[data-t]').forEach(btn => {
      btn.onclick = () => {
        S.theater = btn.dataset.t;
        host.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        syncFilterState();
      };
    });
    const verBtn = host.querySelector('#chord-ver');
    verBtn.onclick = () => {
      S.verifiedOnly = !S.verifiedOnly;
      verBtn.setAttribute('aria-pressed', String(S.verifiedOnly));
      syncFilterState();
    };
    const modeBtn = host.querySelector('#chord-mode');
    modeBtn.onclick = () => {
      S.viewMode = S.viewMode === '3d' ? 'table' : '3d';
      modeBtn.setAttribute('aria-pressed', String(S.viewMode === 'table'));
      modeBtn.textContent = S.viewMode === 'table' ? '3D Chord HUD' : 'Sortable Matrix Table';
      stage.hidden = S.viewMode === 'table';
      matrixBox.hidden = S.viewMode === '3d';
      if (S.viewMode === 'table') renderMatrixTable();
      else resize();
    };
    host.querySelector('#chord-reset').onclick = () => {
      S.yaw = 0.08; S.pitch = 0.82; S.zoom = 1.0; S.vy = 0; S.vp = 0;
      S.selectedNode = null; S.selectedRel = filteredRels()[0] || null;
      renderInspector();
    };
    const expBtn = host.querySelector('#chord-expand');
    expBtn.onclick = () => {
      S.expanded = !S.expanded;
      shell.classList.toggle('expanded', S.expanded);
      expBtn.setAttribute('aria-pressed', String(S.expanded));
      expBtn.textContent = S.expanded ? '✕ Exit Full' : '⛶ Expand';
      setTimeout(resize, 40);
    };

    window.addEventListener('resize', resize);
    window.addEventListener('rsi:themechange', () => { renderInspector(); });
    resize();
    renderInspector();
    requestAnimationFrame(drawFrame);
  }

  // Boot
  injectStyles();
  Promise.all([
    fetchFirst([`${root}data/v1/maritime/portwatch-tonnage.json`, `${root}snapshots/maritime/portwatch-tonnage.json`]),
    fetchFirst([`${root}data/v1/maritime/status.json`, `${root}snapshots/maritime/status.json`]),
    fetchFirst([`${root}data/v1/geo/maritime-treaties-ports.json`, `${root}snapshots/geo/maritime-treaties-ports.json`]),
  ]).then(([tonnage, statusData, treaties]) => {
    renderDiversionMirror(document.getElementById('diversion-mirror-hud'), tonnage);
    hydratePortBadges(statusData);
    mount3DChordHUD(document.getElementById('corridor-chord-hud'), treaties);
  });
})();
