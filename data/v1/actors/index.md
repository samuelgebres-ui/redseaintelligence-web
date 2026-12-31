# Red Sea Intelligence — Actor Dossier JSON/Markdown Bridge Index

- **Bridge Version:** `1.4-step2` (aligned to `actor-profile.schema.json` v1.3)
- **Data Cutoff:** `2026-12-31T00:00:00Z`
- **Sources of Truth:** `docs/RSI_TIER1_TIER2_ARMED_ACTOR_DOSSIER_SPECS.md` + `docs/RSI_WAVE6_ADJACENT_BELT_ACTOR_DOSSIER_SPECS.md`
- **Total Drawer/SSR Records:** `68` (`27` Tier 1 + `21` Tier 2 additions + `16` Wave 6 Adjacent Belt + `1` `JOR` Tier 3 cross-check + `3` Tier 3 maritime pointers)
- **Compliance:** One-Somalia (`ISO: SOM` only) enforced · `JOR`/`ISR` excluded from Tier 1 & Tier 2 · Zero ACLED redistribution · Zero firewall hits

## Part I — Tier 1: Red Sea Theater (`red_sea_theater_7`)

| Actor ID | Slug / SSR Route | R2 Static JSON | ISO | Type | Corridors | Archive A / B | Unverified Flags | SHA-256 (12) |
| :--- | :--- | :--- | :---: | :--- | :--- | :---: | :---: | :--- |
| `RSI-ACT-EGY-001` | [`eaf`](/actors/eaf/) | `v1/actors/eaf.json` | `EGY` | `state_military` | `RSI-COR-MAR-SUEZ`, `RSI-COR-ECON-SUMED`, `RSI-COR-ECON-SUBSEA`, `RSI-COR-MIL-PZU-KRT` | 3 / 2 | 3 | `dca3832f2fa3` |
| `RSI-ACT-SDN-001` | [`saf`](/actors/saf/) | `v1/actors/saf.json` | `SDN` | `state_military` | `RSI-COR-MIL-PZU-KRT`, `RSI-COR-MIL-NILE-BLUE`, `RSI-COR-ECON-SSD-PIPE`, `RSI-COR-MAR-SUEZ`, `RSI-COR-ECON-SUBSEA` | 6 / 4 | 3 | `5c56f5a2f9dd` |
| `RSI-ACT-SDN-002` | [`rsf`](/actors/rsf/) | `v1/actors/rsf.json` | `SDN` | `rebel_insurgent` | `RSI-COR-MIL-CHAD-DARFUR`, `RSI-COR-ECON-TRANSSAHARA`, `RSI-COR-MIL-NILE-BLUE`, `RSI-COR-ECON-SSD-PIPE` | 6 / 4 | 3 | `f31b74f9f486` |
| `RSI-ACT-SDN-003` | [`darfur-joint-force`](/actors/darfur-joint-force/) | `v1/actors/darfur-joint-force.json` | `SDN` | `political_militia` | `RSI-COR-MIL-CHAD-DARFUR`, `RSI-COR-SOC-UNHCR` | 3 / 3 | 2 | `8546db20e820` |
| `RSI-ACT-SDN-004` | [`splm-n-al-hilu`](/actors/splm-n-al-hilu/) | `v1/actors/splm-n-al-hilu.json` | `SDN` | `rebel_insurgent` | `RSI-COR-MIL-NILE-BLUE`, `RSI-COR-ECON-SSD-PIPE` | 1 / 3 | 3 | `65c8c560fb1a` |
| `RSI-ACT-SDN-005` | [`sdn-shield`](/actors/sdn-shield/) | `v1/actors/sdn-shield.json` | `SDN` | `political_militia` | `RSI-COR-MIL-NILE-BLUE`, `RSI-COR-MIL-PZU-KRT` | 2 / 3 | 2 | `f24bc446f949` |
| `RSI-ACT-ERI-001` | [`edf`](/actors/edf/) | `v1/actors/edf.json` | `ERI` | `state_military` | `RSI-COR-MIL-BADME`, `RSI-COR-MIL-ASSAB-BURE`, `RSI-COR-MAR-SUEZ` | 2 / 3 | 3 | `6c76d2e6ab02` |
| `RSI-ACT-DJI-001` | [`fad-djibouti`](/actors/fad-djibouti/) | `v1/actors/fad-djibouti.json` | `DJI` | `state_military` | `RSI-COR-MAR-SUEZ`, `RSI-COR-ECON-DJI`, `RSI-COR-ECON-SUBSEA` | 2 / 2 | 2 | `4ca6309b7aad` |
| `RSI-ACT-DJI-002` | [`djibouti-foreign-bases`](/actors/djibouti-foreign-bases/) | `v1/actors/djibouti-foreign-bases.json` | `DJI` | `external_coalition` | `RSI-COR-MAR-SUEZ`, `RSI-COR-ECON-DJI`, `RSI-COR-ECON-SUBSEA` | 3 / 2 | 2 | `1a9c19e3469a` |
| `RSI-ACT-SOM-001` | [`sna`](/actors/sna/) | `v1/actors/sna.json` | `SOM` | `state_military` | `RSI-COR-MIL-OGADEN`, `RSI-COR-MAR-SUEZ`, `RSI-COR-ECON-SUBSEA` | 7 / 4 | 2 | `0331b2ffbf98` |
| `RSI-ACT-SOM-002` | [`al-shabaab`](/actors/al-shabaab/) | `v1/actors/al-shabaab.json` | `SOM` | `rebel_insurgent` | `RSI-COR-MIL-OGADEN`, `RSI-COR-ECON-LAPSSET` | 5 / 3 | 2 | `9bb2b964c7e9` |
| `RSI-ACT-SOM-003` | [`isis-somalia`](/actors/isis-somalia/) | `v1/actors/isis-somalia.json` | `SOM` | `rebel_insurgent` | `RSI-COR-MAR-SUEZ` | 4 / 3 | 3 | `0d2f575a2ab3` |
| `RSI-ACT-SOM-004` | [`somaliland-forces`](/actors/somaliland-forces/) | `v1/actors/somaliland-forces.json` | `SOM` | `regional_state_force` | `RSI-COR-ECON-BERBERA`, `RSI-COR-MAR-SUEZ`, `RSI-COR-ECON-SUBSEA` | 1 / 3 | 3 | `e47dc4aa3a4c` |
| `RSI-ACT-SOM-005` | [`puntland-forces`](/actors/puntland-forces/) | `v1/actors/puntland-forces.json` | `SOM` | `regional_state_force` | `RSI-COR-MAR-SUEZ`, `RSI-COR-ECON-SUBSEA` | 4 / 3 | 3 | `502e2388ff54` |
| `RSI-ACT-SOM-006` | [`jubaland-forces`](/actors/jubaland-forces/) | `v1/actors/jubaland-forces.json` | `SOM` | `regional_state_force` | `RSI-COR-MIL-OGADEN`, `RSI-COR-ECON-LAPSSET` | 4 / 3 | 2 | `c0c3601e45d0` |
| `RSI-ACT-SOM-007` | [`southwest-state-forces`](/actors/southwest-state-forces/) | `v1/actors/southwest-state-forces.json` | `SOM` | `regional_state_force` | `RSI-COR-MIL-OGADEN` | 5 / 3 | 2 | `8f4b638af80f` |
| `RSI-ACT-SOM-008` | [`gedo-forces`](/actors/gedo-forces/) | `v1/actors/gedo-forces.json` | `SOM` | `political_militia` | `RSI-COR-MIL-OGADEN`, `RSI-COR-ECON-LAPSSET` | 2 / 3 | 2 | `98685063a10a` |
| `RSI-ACT-SOM-009` | [`aussom`](/actors/aussom/) | `v1/actors/aussom.json` | `SOM` | `external_coalition` | `RSI-COR-MIL-OGADEN`, `RSI-COR-ECON-LAPSSET` | 7 / 5 | 2 | `69cbfb6af71e` |
| `RSI-ACT-SOM-010` | [`som-regional-darawish-supplementary`](/actors/som-regional-darawish-supplementary/) | `v1/actors/som-regional-darawish-supplementary.json` | `SOM` | `regional_state_force` | `RSI-COR-ECON-BERBERA`, `RSI-COR-MIL-OGADEN` | 1 / 3 | 2 | `766830195895` |
| `RSI-ACT-YEM-001` | [`ansar-allah-houthis`](/actors/ansar-allah-houthis/) | `v1/actors/ansar-allah-houthis.json` | `YEM` | `rebel_insurgent` | `RSI-COR-MIL-TIHAMA`, `RSI-COR-MAR-SUEZ`, `RSI-COR-ECON-SUBSEA` | 6 / 3 | 2 | `88fb57d88364` |
| `RSI-ACT-YEM-002` | [`yemen-plc-army`](/actors/yemen-plc-army/) | `v1/actors/yemen-plc-army.json` | `YEM` | `state_military` | `RSI-COR-MIL-TIHAMA`, `RSI-COR-MAR-SUEZ`, `RSI-COR-ECON-SUBSEA` | 4 / 3 | 2 | `531fcc5dd1ad` |
| `RSI-ACT-YEM-003` | [`stc-yemen`](/actors/stc-yemen/) | `v1/actors/stc-yemen.json` | `YEM` | `political_militia` | `RSI-COR-MAR-SUEZ` | 4 / 2 | 2 | `a5a1c33f7d9b` |
| `RSI-ACT-YEM-004` | [`giants-brigades`](/actors/giants-brigades/) | `v1/actors/giants-brigades.json` | `YEM` | `political_militia` | `RSI-COR-MIL-TIHAMA`, `RSI-COR-MAR-SUEZ` | 1 / 2 | 3 | `0702776e6e99` |
| `RSI-ACT-YEM-005` | [`national-shield-forces`](/actors/national-shield-forces/) | `v1/actors/national-shield-forces.json` | `YEM` | `regional_state_force` | `RSI-COR-MIL-TIHAMA`, `RSI-COR-MAR-SUEZ` | 2 / 2 | 2 | `f61a1e59d0ee` |
| `RSI-ACT-YEM-006` | [`national-resistance-yemen`](/actors/national-resistance-yemen/) | `v1/actors/national-resistance-yemen.json` | `YEM` | `political_militia` | `RSI-COR-MIL-TIHAMA`, `RSI-COR-MAR-SUEZ` | 5 / 3 | 3 | `67aa428fbb70` |
| `RSI-ACT-YEM-007` | [`aqap-isis-yemen`](/actors/aqap-isis-yemen/) | `v1/actors/aqap-isis-yemen.json` | `YEM` | `rebel_insurgent` | `RSI-COR-MAR-SUEZ` | 2 / 2 | 2 | `dbf7d0533c77` |
| `RSI-ACT-SAU-001` | [`saudi-armed-forces`](/actors/saudi-armed-forces/) | `v1/actors/saudi-armed-forces.json` | `SAU` | `state_military` | `RSI-COR-ECON-EASTWEST`, `RSI-COR-MAR-SUEZ`, `RSI-COR-MIL-TIHAMA`, `RSI-COR-ECON-SUBSEA` | 4 / 2 | 2 | `56d3e0c4bea7` |

### `RSI-ACT-EGY-001` · Egyptian Armed Forces (`eaf`)
- **SSR / R2 Bridge:** `/actors/eaf/` ↔ `v1/actors/eaf.json` · **ISO:** `EGY` · **Band:** `red_sea_theater_7` · **Category:** `state_military`
- **Administration Note:** Arab Republic of Egypt (Cairo)
- **Verified Fact Lead:** Verified Facts: Constitutional Supreme Commander is President Abdel Fattah el-Sisi. Minister of Defense and Military Production is Gen. Abdel Mageed Saqr; Chief of Staff of the Armed Forces is Lt. Gen. Ahmed Khalifa (confirmed via official Egyptian Ministry of Defense / state media and 2026 bilateral defense meetings, including Cairo consultations with Somalia's army chief). Institutional command separates the Presidency, Supreme Council of the Armed Forces (SCAF), Ministry of Defense, and General Staff. Primary Red Sea maritime theater is assigned to the Egyptian Navy Southern Fleet, anchored at Berenice Military Base and Safaga Naval Base; land/border theaters include Suez Canal security zones, Sinai, and the Southern Military Zone bordering Sudan.
- **Attributed Claim / Contested Boundary:** External Deployments & Alignments (Claim vs. Fact): Verified Facts: Egypt and Somalia upgraded bilateral defense ties in 2024–2026, and Egypt formally pledged troop contributions to the African Union Support and Stabilization Mission in Somalia (AUSSOM). Attributed Claims / Unverified: Specific regional press reports citing ~1,100 Egyptian troops, armored personnel carriers, and helicopters deployed bilaterally to sites north of Mogadishu (Ceelcade/Cisiley) remain UNVERIFIED / NEEDS PRIMARY SOURCE (requires official Egyptian MoD deployment manifest or independent satellite/imagery confirmation).
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SDN-001` · Sudanese Armed Forces (`saf`)
- **SSR / R2 Bridge:** `/actors/saf/` ↔ `v1/actors/saf.json` · **ISO:** `SDN` · **Band:** `red_sea_theater_7` · **Category:** `state_military`
- **Administration Note:** Sovereign Transitional Council (Port Sudan)
- **Verified Fact Lead:** Verified Facts: Commander-in-Chief is Gen. Abdel Fattah al-Burhan, who concurrently serves as Chairman of the Transitional Sovereignty Council (institutional note: separate the political Sovereignty Council office from the SAF General Command). Since the outbreak of full-scale war in April 2023, Port Sudan (Red Sea State) has functioned as the de facto administrative seat and primary logistics hub for SAF-aligned authorities. Active reporting regions span Red Sea State, River Nile State, Northern State, Kassala, Gedaref, Sennar, Blue Nile (Ed Damazin / Roseires environs), Khartoum/Omdurman, Gezira, and contested Kordofan frontlines.
- **Attributed Claim / Contested Boundary:** Alignments (Claim vs. Fact): Verified Facts: SAF operates in tactical coordination with the Darfur Joint Force (RSI-ACT-SDN-003), Sudan Shield Forces (sdn-shield), and the Malik Agar faction of SPLM-N (RSI-ACT-SDN-004). Attributed Claims / Unverified: Bilateral external military assistance, drone procurement, and airlift flows attributed by press or belligerent statements to third-party states (e.g., Egypt, Iran, Turkey, or Russia) require independent serial-number, satellite, or official confirmation and are marked UNVERIFIED / NEEDS PRIMARY SOURCE unless independently corroborated per event.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SDN-002` · Rapid Support Forces (`rsf`)
- **SSR / R2 Bridge:** `/actors/rsf/` ↔ `v1/actors/rsf.json` · **ISO:** `SDN` · **Band:** `red_sea_theater_7` · **Category:** `rebel_insurgent`
- **Administration Note:** RSF-led parallel political/military authorities in Darfur & parts of Kordofan/Blue Nile
- **Verified Fact Lead:** Verified Facts: Commanded by Lt. Gen. Mohamed Hamdan Dagalo ("Hemedti") with Deputy Commander Abdel Rahim Hamdan Dagalo (named directly in UN Panel of Experts and UN Fact-Finding Mission reporting). Following an 18-month siege, RSF captured El Fasher (North Darfur capital) on October 26, 2025, as documented by UN reporting and multiple independent wires. Historical reporting regions span all five Darfur states, West and South Kordofan, and late-2026 contested areas in Blue Nile State. Note: Political offices in parallel RSF-linked governance structures carry dates distinct from the military chain of command.
- **Attributed Claim / Contested Boundary:** Alignments & External Backing (Claim vs. Fact): Verified Facts: UN Panel of Experts assisting the Sudan Sanctions Committee (UNSCR 1591) has scrutinized external logistical and arms supply lines across western border corridors; independent reporting documents tactical alignment or parallel operations with SPLM-N (Al-Hilu) in select southeastern/Kordofan areas. Attributed Claims / Contested: Khartoum allegations and press/NGO reports accusing the UAE of weapons transfers, regional airlifts, or recruiting foreign mercenaries (e.g., Colombian fighters) via camps near Ethiopia or Chad/Libya are officially denied by the UAE; absent event-specific primary serial/imagery/UN Panel corroboration, specific transfers and mercenary counts remain ATTRIBUTED CLAIMS / UNVERIFIED — NEEDS PRIMARY SOURCE.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SDN-003` · Darfur Joint Force of Armed Struggle Movements (`darfur-joint-force`)
- **SSR / R2 Bridge:** `/actors/darfur-joint-force/` ↔ `v1/actors/darfur-joint-force.json` · **ISO:** `SDN` · **Band:** `red_sea_theater_7` · **Category:** `political_militia`
- **Administration Note:** Juba Peace Agreement signatory movements aligned with SAF
- **Verified Fact Lead:** Verified Facts: Coalition of Juba Peace Agreement (2020) signatory Darfur armed movements—principally the Sudan Liberation Movement–Minni Minnawi (SLM-MM) led by Darfur Governor Minni Arko Minnawi and the Justice and Equality Movement (JEM) led by Finance Minister Jibril Ibrahim, alongside smaller signatory factions—which ended neutrality in late 2023/2024 to fight alongside SAF against RSF. Reporting areas include North Darfur (western borderlands and El Fasher theater prior to and following its Oct 2025 fall) and Kordofan frontlines.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for specific clash claims and constituent brigade locations.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SDN-004` · Sudan People's Liberation Movement–North (Al-Hilu & Agar Factions) (`splm-n-al-hilu`)
- **SSR / R2 Bridge:** `/actors/splm-n-al-hilu/` ↔ `v1/actors/splm-n-al-hilu.json` · **ISO:** `SDN` · **Band:** `red_sea_theater_7` · **Category:** `rebel_insurgent`
- **Administration Note:** Al-Hilu controls Nuba Mountains/Kauda (South Kordofan); Malik Agar faction aligned with Port Sudan Sovereign Council
- **Verified Fact Lead:** Verified Facts: Split in 2017 into rival factions that must never be merged analytically:
- **Attributed Claim / Contested Boundary:** Alignments (Claim vs. Fact): Verified Facts: Malik Agar's faction is formally aligned with the Port Sudan government/SAF. Attributed Claims / Developing Alignment: Late-2025/2026 reporting indicates localized tactical coordination or parallel operations between SPLM-N (Al-Hilu) and RSF in parts of South Kordofan and Blue Nile, alongside internal/humanitarian friction around Kauda; exact terms of any operational command pact between Al-Hilu and RSF remain UNVERIFIED / NEEDS PRIMARY SOURCE.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SDN-005` · Sudan Shield Forces (`sdn-shield`)
- **SSR / R2 Bridge:** `/actors/sdn-shield/` ↔ `v1/actors/sdn-shield.json` · **ISO:** `SDN` · **Band:** `red_sea_theater_7` · **Category:** `political_militia`
- **Administration Note:** Aligned with SAF / Transitional Sovereignty Council (Port Sudan)
- **Verified Fact Lead:** Verified Facts: Eastern/central Sudan armed formation founded and led by Abu Aqla Keikel (former RSF commander in Gezira who defected to SAF in October 2024). Operates alongside SAF on central and eastern fronts (Butana plains, Gezira, Sennar, and Blue Nile peripheries).
- **Attributed Claim / Contested Boundary:** Claim vs. Fact: Statements issued by SSF regarding independent territorial seizures or SAF integration status represent actor claims unless corroborated by SAF directives and independent field reporting.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-ERI-001` · Eritrean Defense Forces (`edf`)
- **SSR / R2 Bridge:** `/actors/edf/` ↔ `v1/actors/edf.json` · **ISO:** `ERI` · **Band:** `red_sea_theater_7` · **Category:** `state_military`
- **Administration Note:** State of Eritrea (Asmara)
- **Verified Fact Lead:** Verified Facts: Supreme Commander-in-Chief is President Isaias Afwerki. Chief of General Staff of the EDF is Gen. Filipos Woldeyohannes (appointed March 2014; designated under U.S. Global Magnitsky sanctions on August 23, 2021, per U.S. Department of State / Treasury primary records). Historical former Defense Minister Sebhat Ephrem transitioned out of the Defense portfolio in 2013; note that Eritrea has operated without a publicly announced active Minister of Defense replacement since that period — do not conflate the Presidency, General Staff, Ministry of Defense administrative office, and National Service administration. Primary theater covers Eritrea's sovereign borders (southern frontier with Ethiopia, western frontier with Sudan, southeastern frontier with Djibouti), the Red Sea littoral (Massawa, Assab), and the Dahlak Archipelago.
- **Attributed Claim / Contested Boundary:** Alignments & Frontier Posture (Claim vs. Fact): Verified Facts: Relations between Asmara and Addis Ababa deteriorated sharply post-2023 following Ethiopia's maritime-access rhetoric and the 2025–2026 northern Ethiopia crisis. Attributed Claims / Contested: Ethiopian federal allegations and think-tank/press reports attributing EDF cross-border coordination with TDF/TPLF or specific late-2026 deployments at Badme and along the Bure–Assab highway are officially denied or unconfirmed by Asmara; absent independently dated high-resolution satellite imagery + multi-source ground confirmation per site, specific tactical movements and alignments remain ATTRIBUTED CLAIMS / UNVERIFIED — NEEDS PRIMARY SOURCE.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-DJI-001` · Djiboutian Armed Forces (`fad-djibouti`)
- **SSR / R2 Bridge:** `/actors/fad-djibouti/` ↔ `v1/actors/fad-djibouti.json` · **ISO:** `DJI` · **Band:** `red_sea_theater_7` · **Category:** `state_military`
- **Administration Note:** Republic of Djibouti (Djibouti City)
- **Verified Fact Lead:** Verified Facts: Constitutional Commander-in-Chief is President Ismail Omar Guelleh; Chief of General Staff of the FAD is Lt. Gen. Zakaria Cheikh Ibrahim (verified via Janes, U.S. AFRICOM, and official Djiboutian/multinational exercise reporting through 2025–2026). FAD manages sovereign territorial defense, border security (Eritrea/Ethiopia/Somalia frontiers), interoperability exercises with hosted foreign forces (including upgraded Maryama Regional Peacekeeping Centre near Wea), and Djibouti's national contingent contributing to AUSSOM in Somalia (historically Sector 4 / Hiiraan).
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for exact active headcount and current AUSSOM Sector 4 troop rotation totals.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-DJI-002` · Djibouti Foreign Military Base Cluster (US / China / France / Japan / Italy) (`djibouti-foreign-bases`)
- **SSR / R2 Bridge:** `/actors/djibouti-foreign-bases/` ↔ `v1/actors/djibouti-foreign-bases.json` · **ISO:** `DJI` · **Band:** `red_sea_theater_7` · **Category:** `external_coalition`
- **Administration Note:** Sovereign host-nation leased installations in Djibouti
- **Verified Fact Lead:** Verified Facts: Each installation reports strictly to its own national chain of command under separate bilateral Status of Forces / basing agreements with the Republic of Djibouti:
- **Attributed Claim / Contested Boundary:** No uncorroborated belligerent claims recorded separately in this edition; verify all operational assertions against >=2 independent origins.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SOM-001` · Somali National Army (`sna`)
- **SSR / R2 Bridge:** `/actors/sna/` ↔ `v1/actors/sna.json` · **ISO:** `SOM` · **Band:** `red_sea_theater_7` · **Category:** `state_military`
- **Administration Note:** Federal Government of Somalia, Mogadishu
- **Verified Fact Lead:** Verified Facts: Constitutional Commander-in-Chief is President Hassan Sheikh Mohamud. Minister of Defence is Saadaq Omar Mohamed Hassan ("Saadaq Joon"), appointed in late November 2026 replacing Ahmed Moallim Fiqi; Chief of Defence Forces / SNA Commander is Brig. Gen. Ibrahim Mohamed Mohamud, who assumed command in early 2026 succeeding Maj. Gen. Odowaa Yusuf Raage. Operational reporting areas center on Banadir (Mogadishu), Lower and Middle Shabelle, Hiiraan, Galgaduud, and federal deployments in Bay (including contested Baidoa security zones).
- **Attributed Claim / Contested Boundary:** Force Strength: Official biometric payroll vs. deployable combat-effective headcount is disputed and opaque; exact current active strength is UNVERIFIED / NEEDS PRIMARY SOURCE.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SOM-002` · Harakat al-Shabaab al-Mujahideen (Al-Shabaab) (`al-shabaab`)
- **SSR / R2 Bridge:** `/actors/al-shabaab/` ↔ `v1/actors/al-shabaab.json` · **ISO:** `SOM` · **Band:** `red_sea_theater_7` · **Category:** `rebel_insurgent`
- **Administration Note:** Al-Qaeda-affiliated insurgent organization exercising de facto shadow administration in parts of rural southern and central Somalia under ISO: SOM
- **Verified Fact Lead:** Verified Facts: Affiliated with Al-Qaeda since 2012; Emir is Ahmed Diriye (Abu Ubaidah — long-standing confirmed leader, though periodic health/succession rumors circulate without independent confirmation). Maintains structured internal organs including military wing (Jabha), intelligence/internal security apparatus (Amniyat), shadow judicial courts, and taxation bureau (Zakawaat). Primary historical reporting regions span Middle and Lower Juba (including Jilib), Lower and Middle Shabelle, Bay, Bakool, Hiiraan, Galgaduud, and cross-border raiding zones into northeastern/coastal Kenya (Lamu/Boni Forest, Mandera, Garissa, Wajir).
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for specific senior commander succession claims and revenue figures.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SOM-003` · Islamic State in Somalia (ISIS-Somalia / Abnaa ul-Calipha) (`isis-somalia`)
- **SSR / R2 Bridge:** `/actors/isis-somalia/` ↔ `v1/actors/isis-somalia.json` · **ISO:** `SOM` · **Band:** `red_sea_theater_7` · **Category:** `rebel_insurgent`
- **Administration Note:** Bari Region / Cal Miskaad mountain redoubts in Puntland, strictly indexed under ISO: SOM
- **Verified Fact Lead:** Verified Facts: Founded in 2015 by former Al-Shabaab figure Abdulqadir Mumin. Operates primarily in the rugged Cal Miskaad / Golis Mountains of Bari Region (northeastern Somalia / Puntland) and has been documented by UN and U.S. Treasury reporting as tied to ISIS's regional financial hub (Al-Karrar office). Targeted intensively during 2025–2026 by Puntland security forces and U.S. AFRICOM airstrikes.
- **Attributed Claim / Contested Boundary:** Claim vs. Fact: Regional affiliation and financial-network reporting alone cannot establish exact global ISIS command hierarchy (claims that Abdulqadir Mumin assumed overall global ISIS leadership remain UNVERIFIED / NEEDS PRIMARY SOURCE).
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SOM-004` · Somaliland Regional Security Forces (`somaliland-forces`)
- **SSR / R2 Bridge:** `/actors/somaliland-forces/` ↔ `v1/actors/somaliland-forces.json` · **ISO:** `SOM` · **Band:** `red_sea_theater_7` · **Category:** `regional_state_force`
- **Administration Note:** De facto Hargeisa regional administration in northwest Somalia — indexed strictly under ISO: SOM per One-Somalia Rule; public offices in Hargeisa do not alter international sovereign borders or resolve territorial boundary disputes
- **Verified Fact Lead:** Verified Facts: Reports to the Hargeisa regional executive (President Abdirahman Mohamed Abdullahi "Irro", elected November 2024 and inaugurated December 2024). Historical reporting areas cover Woqooyi Galbeed (Hargeisa), Sahil (Berbera), Togdheer (Burao), Awdal/Selel (Borama/Zeila), and western approaches to Sool and Sanaag following the 2023 loss of Las Anod to local SSC-Khaatumo (now North Eastern State) forces.
- **Attributed Claim / Contested Boundary:** Disputed Diplomatic & Territorial Alignments (Claim vs. Fact): Any bilateral memorandums or diplomatic outreach between Hargeisa and external states (e.g., Ethiopia's January 2024 MoU, UAE Berbera port/airfield links, or reported late-2026 diplomatic contacts) do not alter ISO: SOM coding; unconfirmed defense-pact terms remain UNVERIFIED / NEEDS PRIMARY SOURCE.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SOM-005` · Puntland Security Forces (PMPF, PSF & Dervish) (`puntland-forces`)
- **SSR / R2 Bridge:** `/actors/puntland-forces/` ↔ `v1/actors/puntland-forces.json` · **ISO:** `SOM` · **Band:** `red_sea_theater_7` · **Category:** `regional_state_force`
- **Administration Note:** Puntland State of Somalia — Federal Member State operating with heightened political autonomy from Mogadishu amid 2024–2026 constitutional disputes; strictly indexed under ISO: SOM
- **Verified Fact Lead:** Verified Facts: Reports to Puntland State President Said Abdullahi Deni (Garowe), though PSF has historically exhibited distinct leadership dynamics requiring unit-level attribution. Reporting areas cover Bari (Bosaso, Cal Miskaad Mountains), Nugaal (Garowe), and northern Mudug (North Galkayo). Conducted sustained 2025–2026 counter-ISIS military operations in the Cal Miskaad Mountains with U.S. AFRICOM air support.
- **Attributed Claim / Contested Boundary:** External Support (Claim vs. Fact): Verified Facts: PMPF has long-standing documented UAE backing/training, and PSF has long-standing U.S. counterterrorism partnership ties. Exact current funding levels and foreign advisor headcounts are UNVERIFIED / NEEDS PRIMARY SOURCE.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SOM-006` · Jubaland Security & Darwish Forces (`jubaland-forces`)
- **SSR / R2 Bridge:** `/actors/jubaland-forces/` ↔ `v1/actors/jubaland-forces.json` · **ISO:** `SOM` · **Band:** `red_sea_theater_7` · **Category:** `regional_state_force`
- **Administration Note:** Jubaland State of Somalia — indexed strictly under ISO: SOM
- **Verified Fact Lead:** Verified Facts: Reports to Jubaland State President Ahmed Mohamed Islam ("Ahmed Madobe") in Kismayo. Acute 2024–2026 political and military confrontation with the Federal Government of Somalia over regional elections and federal authority resulted in direct armed standoffs (e.g., Ras Kamboni / Lower Juba and Gedo friction) while maintaining counter-Al-Shabaab coordination with AUSSOM Sector 2 (KDF). Reporting areas cover Lower Juba (Kismayo, Dhobley, Afmadow, Ras Kamboni) and contested nodes in Gedo.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for specific unit headcounts and localized Gedo territorial control shifts.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SOM-007` · Southwest State Security & Darawish Forces (`southwest-state-forces`)
- **SSR / R2 Bridge:** `/actors/southwest-state-forces/` ↔ `v1/actors/southwest-state-forces.json` · **ISO:** `SOM` · **Band:** `red_sea_theater_7` · **Category:** `regional_state_force`
- **Administration Note:** Southwest State of Somalia — strictly indexed under ISO: SOM; preserve competing regional executive claims until any transfer of office is independently documented
- **Verified Fact Lead:** Verified Facts: Regional paramilitary and policing formations operating across Bay (Baidoa), Bakool (Hudur), and coastal Lower Shabelle (Barawe). Throughout 2026, Baidoa experienced acute political-security volatility and localized armed clashes involving regional Darawish factions, local militias, and federal deployments amid disputes over regional presidency and FGS authority (involving contested status of Southwest leader Abdiaziz Hassan Mohamed "Laftagareen").
- **Attributed Claim / Contested Boundary:** Claim vs. Fact: Competing claims of full control over Baidoa neighborhoods, airport perimeters, and regional presidential legitimacy are CONTESTED / REQUIRES INDEPENDENT CORROBORATION; reporting does not establish unified command across split Darawish units.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SOM-008` · Gedo Region Contested Security Forces (Federal-vs-Jubaland & Local Clan Units) (`gedo-forces`)
- **SSR / R2 Bridge:** `/actors/gedo-forces/` ↔ `v1/actors/gedo-forces.json` · **ISO:** `SOM` · **Band:** `red_sea_theater_7` · **Category:** `political_militia`
- **Administration Note:** Gedo Region, southern Somalia — geographic label only; identify local, federal, and Jubaland state affiliations separately under ISO: SOM
- **Verified Fact Lead:** Verified Facts: Gedo is a strategically sensitive tri-border region (bordering Ethiopia and Kenya) with no unified single security chain of command; local garrisons and district administrations have repeatedly shifted between Federal Government of Somalia patronage, Jubaland State authority, and autonomous clan leadership. Reporting areas span Beled Xaawo, Doolow, Luuq, Garbaharey, and El Wak.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for specific town-level garrison allegiance changes in late 2026.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SOM-009` · African Union Support and Stabilization Mission in Somalia (`aussom`)
- **SSR / R2 Bridge:** `/actors/aussom/` ↔ `v1/actors/aussom.json` · **ISO:** `SOM` · **Band:** `red_sea_theater_7` · **Category:** `external_coalition`
- **Administration Note:** UNSC-authorized African Union peace-support mission operating in Somalia under ISO: SOM
- **Verified Fact Lead:** Verified Facts: Authorized initially by UNSC Resolution 2767 (2024) (effective Jan 1, 2025), renewed by UNSC Resolution 2809 (Dec 23, 2025) through Dec 31, 2026, and renewed unanimously on December 23, 2026 by UNSC Resolution 2847 (2026) (10310th meeting) through December 31, 2027. Supported logistically by the United Nations Support Office in Somalia (UNSOS). Multinational Force Headquarters is located in Mogadishu (Halane complex), commanding sector contingents contributed by Troop-Contributing Countries: Uganda in Sector 1 (Banadir/Lower Shabelle), Kenya in Sector 2 (Lower Juba/Kismayo — Brig. Joel Maiyo), Ethiopia in Sector 3 (Bay/Bakool/Baidoa — Brig. Gen. Hashim Mohammed Chikula, succeeding Brig. Gen. Teklu Hurisa Janka), Djibouti in Sector 4 (Hiiraan), with Egypt pledged as a new TCC. Following Dec 6, 2026 clashes in Baidoa, AUSSOM Sector 3 issued a Dec 10 letter (AUSSOM ENDF/0328/26) lifting temporary Baidoa Airport flight restrictions effective Dec 11; on December 12, 2026, Somalia's Ministry of Foreign Affairs officially denied local-media rumors claiming Brig. Gen. Chikula had been declared persona non grata with a 48-hour expulsion order.
- **Attributed Claim / Contested Boundary:** Claim vs. Fact & Deduplication Notes: Never count an AUSSOM contingent and its parent national army (UPDF, KDF, ENDF, FAD, EAF) as two separate deployments. Dec 12 local-media reports alleging a 48-hour expulsion ultimatum against Sector 3 Commander Brig. Gen. Chikula are tracked strictly as attributed claims contradicted by Somalia MoFA's official Dec 12 denial. Note late-2026 acute funding shortfalls (repeatedly flagged in UNSCR 2847) and diplomatic friction affecting Ugandan phased drawdown plans.
- **Strength & Gaps Status:** Authorized statutory ceiling up to 11,826 uniformed personnel (UNSC Resolution 2847, Dec 23, 2026); actual boots-on-ground deployed headcount by TCC is UNVERIFIED / NEEDS PRIMARY SOURCE (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SOM-010` · North Eastern State (formerly SSC-Khaatumo), Galmudug & Hirshabelle Regional Darawish Forces (`som-regional-darawish-supplementary`)
- **SSR / R2 Bridge:** `/actors/som-regional-darawish-supplementary/` ↔ `v1/actors/som-regional-darawish-supplementary.json` · **ISO:** `SOM` · **Band:** `red_sea_theater_7` · **Category:** `regional_state_force`
- **Administration Note:** Separate Federal Member State administrations tracked distinctly under ISO: SOM
- **Verified Fact Lead:** Verified Facts: Each force reports to its respective regional state executive under ISO: SOM: North Eastern State (Sool, Sanaag, and Cayn — Las Anod, contested along contact lines with Somaliland regional forces); Galmudug (Galgaduud and southern Mudug — active against Al-Shabaab alongside SNA); Hirshabelle (Hiiraan and Middle Shabelle — Shabelle valley counter-Al-Shabaab front alongside SNA and Ma'awisley).
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for exact manpower, heavy-weapon inventories, and active frontlines.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-YEM-001` · Ansar Allah (Houthi Movement) (`ansar-allah-houthis`)
- **SSR / R2 Bridge:** `/actors/ansar-allah-houthis/` ↔ `v1/actors/ansar-allah-houthis.json` · **ISO:** `YEM` · **Band:** `red_sea_theater_7` · **Category:** `rebel_insurgent`
- **Administration Note:** De facto authority centered in Sana'a and northern/western Yemen
- **Verified Fact Lead:** Verified Facts: Supreme Leader is Abdul-Malik al-Houthi; public military spokesperson is Brig. Gen. Yahya Saree (note: military communiqués prove what Ansar Allah claimed, never that a claimed ship hit, sinking, or casualty occurred). De facto governance operates via the Supreme Political Council (SPC) in Sana'a. Following a major multi-axis offensive launched in early September 2026, independent wires and UN reporting confirmed Houthi forces pushed rapidly down Yemen's southwestern coast, capturing Mokha on September 10, 2026, tightening the siege of Taiz, and expanding coastal pressure toward Dhubab and the Bab el-Mandeb approaches, alongside missile/UAV strikes targeting Aden and Saudi infrastructure.
- **Attributed Claim / Contested Boundary:** External Backing (Claim vs. Fact): Verified Facts: Multiple UN Panel of Experts on Yemen reports and physical maritime weapons interdictions by U.S./allied navies document Iranian-origin missile, UAV, and component transfers to Ansar Allah. Attributed Claims / Contested: Iran officially denies violating UN arms embargoes or exercising direct operational command over Houthi strike decisions; real-time command autonomy vs. Iranian advisory control on specific 2026 strikes remains ATTRIBUTED CLAIM / ANALYTICAL ASSESSMENT unless directly documented per incident.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-YEM-002` · Yemen Presidential Leadership Council — Yemeni National Army (`yemen-plc-army`)
- **SSR / R2 Bridge:** `/actors/yemen-plc-army/` ↔ `v1/actors/yemen-plc-army.json` · **ISO:** `YEM` · **Band:** `red_sea_theater_7` · **Category:** `state_military`
- **Administration Note:** Internationally Recognized Government of the Republic of Yemen, interim capital Aden / operational hubs in Marib and Hadhramaut
- **Verified Fact Lead:** Verified Facts: Executive head is PLC Chairman Rashad al-Alimi. Minister of Defense is Taher al-Aqili (succeeded Lt. Gen. Mohsen al-Daeri, who was relieved and referred to retirement by Chairman al-Alimi in January 2026); Chief of General Staff and Commander of Joint Operations is Lt. Gen. Sagheer bin Aziz (in office since Feb 2020). Following the January 2026 collapse and dissolution of the Southern Transitional Council (STC), PLC-aligned authorities reasserted state control over Aden, Hadhramaut, and Al-Mahrah alongside Saudi-backed National Shield Forces (RSI-ACT-YEM-005) and aligned Giants Brigades (RSI-ACT-YEM-004), while defending Marib, Taiz City, and Al-Jawf fronts against late-2026 Houthi escalations.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: authenticated_claim_uncorroborated for specific battlefield advance claims in Al-Jawf (Operation Dawn of Yemen) and enemy casualty figures.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-YEM-003` · Southern Transitional Council Forces — Dissolved / Legacy & Residual Elements (`stc-yemen`)
- **SSR / R2 Bridge:** `/actors/stc-yemen/` ↔ `v1/actors/stc-yemen.json` · **ISO:** `YEM` · **Band:** `red_sea_theater_7` · **Category:** `political_militia`
- **Administration Note:** Formerly de facto southern separatist authority in Aden/Lahj/Abyan/Socotra; formally announced dissolution on January 9, 2026
- **Verified Fact Lead:** Verified Facts: Following a December 2025 STC offensive into Hadhramaut and a rapid Saudi-backed PLC / National Shield Forces counteroffensive, the STC lost control of Hadhramaut, Al-Mahrah, and Aden and formally announced its dissolution on January 9, 2026. Former STC President and PLC member Aidarous al-Zubaidi was stripped of his government posts, faced high-treason accusations by PLC authorities, and fled into exile in the UAE (subsequently issuing remote video statements later in 2026 calling for political mobilization). Following PLC consolidation in Aden and southern governorates in early 2026, former STC-affiliated Security Belt Forces (Aden, Lahj, Abyan, Al-Dhale) were structurally reorganized and rebranded into the National Security Forces under PLC and Ministry of Interior authority (per Sana'a Center for Strategic Studies — The Yemen Review and official Aden reporting), though localized integration friction persisted in sectors of Abyan and Al-Dhale.
- **Attributed Claim / Contested Boundary:** Claim vs. Fact (CRITICAL 2026 CORRECTION vs. Legacy v1.3 Register): Legacy v1.3 records showing active STC territorial control of Aden, Lahj, Abyan, and Socotra are SUPERSEDED / OBSOLETE. Competing claims of residual clandestine loyalist mobilization in Abyan, Al-Dhale, Lahj, or Socotra are tracked strictly as attributed claims without independent multi-source corroboration (see unit-level disposition and Socotra garrison gaps below).
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-YEM-004` · Southern Giants Brigades (Al-Amaliqa) (`giants-brigades`)
- **SSR / R2 Bridge:** `/actors/giants-brigades/` ↔ `v1/actors/giants-brigades.json` · **ISO:** `YEM` · **Band:** `red_sea_theater_7` · **Category:** `political_militia`
- **Administration Note:** PLC-aligned Salafi-rooted southern combat brigades
- **Verified Fact Lead:** Verified Facts: Commanded by PLC member Abd al-Rahman al-Muharrami ("Abu Zara'a"). Unlike the dissolved STC, the Giants Brigades navigated the January 2026 southern transition by aligning with the central PLC command framework, deploying alongside the National Shield Forces to secure Aden and hold southern/southwestern frontline positions against Houthi advances around Lahj, Abyan/Shabwa approaches, and Bab el-Mandeb approaches.
- **Attributed Claim / Contested Boundary:** Claim vs. Fact: Exact balance of operational autonomy vs. direct PLC Ministry of Defense command over individual Giants brigades remains UNVERIFIED / NEEDS PRIMARY SOURCE.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-YEM-005` · National Shield Forces (Homeland Shield / Dera al-Watan) (`national-shield-forces`)
- **SSR / R2 Bridge:** `/actors/national-shield-forces/` ↔ `v1/actors/national-shield-forces.json` · **ISO:** `YEM` · **Band:** `red_sea_theater_7` · **Category:** `regional_state_force`
- **Administration Note:** Presidential reserve force established by PLC Chairman Rashad al-Alimi in January 2023 with direct Saudi backing
- **Verified Fact Lead:** Verified Facts: Established by presidential decree (Jan 2023) reporting directly to PLC Chairman Rashad al-Alimi; operational commander is Brig. Gen. Bashir al-Subaihi. Backed, equipped, and financed by Saudi Arabia. Spearheaded the January 2026 PLC counteroffensive that reclaimed Hadhramaut, Al-Mahrah, Abyan, and security checkpoints across Aden following the STC's collapse.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for exact troop headcount.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-YEM-006` · Yemeni National Resistance Forces (Guardians of the Republic — Tariq Saleh) (`national-resistance-yemen`)
- **SSR / R2 Bridge:** `/actors/national-resistance-yemen/` ↔ `v1/actors/national-resistance-yemen.json` · **ISO:** `YEM` · **Band:** `red_sea_theater_7` · **Category:** `political_militia`
- **Administration Note:** Force led by PLC member Brig. Gen. Tariq Mohammed Abdullah Saleh; displaced from Mokha during the September 2026 Houthi west-coast offensive
- **Verified Fact Lead:** Verified Facts: Commanded by PLC Vice-Chair Brig. Gen. Tariq Mohammed Abdullah Saleh (nephew of former President Ali Abdullah Saleh), with Political Bureau arm. Historically centered on Mokha and Yemen's southern Tihama coast (Joint Forces on the West Coast). Bore the brunt of the Aug–Sep 2026 Houthi west-coast offensive, withdrawing from Mokha on September 10, 2026 and losing surrounding Al-Barh/Dhubab/Khokha positions; surviving remnants retreated toward eastern/southern Yemen with Dec 10, 2026 reporting (The New Arab, Sana'a Center) documenting severe fragmentation from its prior 24-brigade structure and prospective Saudi-supervised restructuring alongside PLC coordination.
- **Attributed Claim / Contested Boundary:** Claim vs. Fact: Exact terms of prospective integration into formal PLC Ministry of Defense structures and specific casualty/defection figures from the Mokha fighting remain ATTRIBUTED CLAIMS / UNVERIFIED — NEEDS PRIMARY SOURCE (military_losses_note: unverified_excluded).
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-YEM-007` · Al-Qaeda in the Arabian Peninsula (`AQAP`) & Islamic State–Yemen Province (`aqap-isis-yemen`)
- **SSR / R2 Bridge:** `/actors/aqap-isis-yemen/` ↔ `v1/actors/aqap-isis-yemen.json` · **ISO:** `YEM` · **Band:** `red_sea_theater_7` · **Category:** `rebel_insurgent`
- **Administration Note:** Non-state jihadist networks — never conflate with Ansar Allah or southern PLC/NSF formations
- **Verified Fact Lead:** Verified Facts: AQAP (led by Saad bin Atef al-Awlaki since March 2024 following the death of Khalid Batarfi) operates primarily in remote rural pockets of Abyan, Shabwah, and interior Hadhramaut/Marib, exploiting security transitions and conducting IED/ambush attacks against southern security forces. ISIS-Yemen is a significantly degraded rival jihadist faction with minimal confirmed territorial footprint.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for exact 2026 operational tempo following the Jan 2026 STC-to-PLC/NSF southern handover.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SAU-001` · Saudi Arabian Armed Forces (MOD & National Guard) (`saudi-armed-forces`)
- **SSR / R2 Bridge:** `/actors/saudi-armed-forces/` ↔ `v1/actors/saudi-armed-forces.json` · **ISO:** `SAU` · **Band:** `red_sea_theater_7` · **Category:** `state_military`
- **Administration Note:** Kingdom of Saudi Arabia (Riyadh)
- **Verified Fact Lead:** Verified Facts: Supreme Commander is King Salman bin Abdulaziz Al Saud; Crown Prince & Prime Minister Mohammed bin Salman guides national defense transformation; Minister of Defense is Prince Khalid bin Salman Al Saud; Chief of the General Staff is Gen. Fayyad Al-Ruwaili, who was also appointed by royal decree as Commander of the Joint Forces managing southern-border and Yemen coalition operations (verified via official Saudi Press Agency / Asharq Al-Awsat reporting). Red Sea naval operations fall under the RSNF Western Fleet headquartered at King Faisal Naval Base in Jeddah; southern land/air defense fronts cover Jizan, Najran, and Asir bordering Yemen, alongside nationwide integrated air/missile defense protecting Riyadh, Yanbu, Jeddah, and energy infrastructure. Conducted coalition air support during the January 2026 southern Yemen PLC stabilization and retaliatory strikes during the late-2026 Houthi escalation.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: authenticated_claim_uncorroborated for specific 2026 interception percentages and damage claims on Saudi energy sites absent independent satellite/telemetry confirmation.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

## Part II — Tier 2 Additions: Eritrean Region (`eritrean_region_11`)

| Actor ID | Slug / SSR Route | R2 Static JSON | ISO | Type | Corridors | Archive A / B | Unverified Flags | SHA-256 (12) |
| :--- | :--- | :--- | :---: | :--- | :--- | :---: | :---: | :--- |
| `RSI-ACT-ETH-001` | [`endf`](/actors/endf/) | `v1/actors/endf.json` | `ETH` | `state_military` | `RSI-COR-MIL-A2`, `RSI-COR-MIL-BADME`, `RSI-COR-MIL-ASSAB-BURE`, `RSI-COR-MIL-AMHARA-HIGHLANDS`, `RSI-COR-MIL-OROMIA`, `RSI-COR-MIL-OGADEN`, `RSI-COR-ECON-DJI`, `RSI-COR-ECON-BERBERA`, `RSI-COR-ECON-LAPSSET` | 7 / 4 | 4 | `690109db44d2` |
| `RSI-ACT-ETH-002` | [`tdf`](/actors/tdf/) | `v1/actors/tdf.json` | `ETH` | `rebel_insurgent` | `RSI-COR-MIL-A2`, `RSI-COR-MIL-BADME` | 8 / 3 | 3 | `b94b1d9d06ee` |
| `RSI-ACT-ETH-003` | [`tplf`](/actors/tplf/) | `v1/actors/tplf.json` | `ETH` | `political_militia` | `RSI-COR-MIL-A2`, `RSI-COR-MIL-BADME` | 8 / 3 | 2 | `6637835e8305` |
| `RSI-ACT-ETH-004` | [`tpf`](/actors/tpf/) | `v1/actors/tpf.json` | `ETH` | `political_militia` | `RSI-COR-MIL-A2`, `RSI-COR-MIL-BADME` | 3 / 3 | 3 | `cfa6a539c2ef` |
| `RSI-ACT-ETH-005` | [`simret-party`](/actors/simret-party/) | `v1/actors/simret-party.json` | `ETH` | `political_militia` | `RSI-COR-MIL-A2` | 3 / 3 | 2 | `80a474667687` |
| `RSI-ACT-ETH-006` | [`afnm`](/actors/afnm/) | `v1/actors/afnm.json` | `ETH` | `rebel_insurgent` | `RSI-COR-MIL-AMHARA-HIGHLANDS`, `RSI-COR-MIL-A2` | 6 / 4 | 2 | `ee75623aab8c` |
| `RSI-ACT-ETH-007` | [`fano-militias`](/actors/fano-militias/) | `v1/actors/fano-militias.json` | `ETH` | `communal_militia` | `RSI-COR-MIL-AMHARA-HIGHLANDS` | 5 / 4 | 2 | `578093eba7af` |
| `RSI-ACT-ETH-008` | [`amhara-regional-forces`](/actors/amhara-regional-forces/) | `v1/actors/amhara-regional-forces.json` | `ETH` | `regional_state_force` | `RSI-COR-MIL-AMHARA-HIGHLANDS`, `RSI-COR-MIL-A2` | 4 / 3 | 2 | `17a1a631a110` |
| `RSI-ACT-ETH-009` | [`anurf-arduf`](/actors/anurf-arduf/) | `v1/actors/anurf-arduf.json` | `ETH` | `rebel_insurgent` | `RSI-COR-MIL-ASSAB-BURE`, `RSI-COR-ECON-DJI` | 3 / 3 | 3 | `aa4a38777b68` |
| `RSI-ACT-ETH-010` | [`afar-regional-forces`](/actors/afar-regional-forces/) | `v1/actors/afar-regional-forces.json` | `ETH` | `regional_state_force` | `RSI-COR-ECON-DJI`, `RSI-COR-MIL-ASSAB-BURE`, `RSI-COR-MIL-A2` | 3 / 3 | 2 | `4015f22d2cad` |
| `RSI-ACT-ETH-011` | [`ola`](/actors/ola/) | `v1/actors/ola.json` | `ETH` | `rebel_insurgent` | `RSI-COR-MIL-OROMIA`, `RSI-COR-ECON-LAPSSET` | 5 / 3 | 2 | `c29b2e032dea` |
| `RSI-ACT-ETH-012` | [`oromia-regional-forces`](/actors/oromia-regional-forces/) | `v1/actors/oromia-regional-forces.json` | `ETH` | `regional_state_force` | `RSI-COR-MIL-OROMIA`, `RSI-COR-ECON-LAPSSET`, `RSI-COR-ECON-DJI` | 1 / 3 | 2 | `cb22ea19e37f` |
| `RSI-ACT-ETH-013` | [`somali-regional-forces`](/actors/somali-regional-forces/) | `v1/actors/somali-regional-forces.json` | `ETH` | `regional_state_force` | `RSI-COR-MIL-OGADEN`, `RSI-COR-ECON-BERBERA`, `RSI-COR-ECON-LAPSSET` | 1 / 3 | 2 | `d7c0cebba03f` |
| `RSI-ACT-ETH-014` | [`onlf`](/actors/onlf/) | `v1/actors/onlf.json` | `ETH` | `rebel_insurgent` | `RSI-COR-MIL-OGADEN` | 2 / 3 | 2 | `a68bee052611` |
| `RSI-ACT-ETH-015` | [`bplm`](/actors/bplm/) | `v1/actors/bplm.json` | `ETH` | `rebel_insurgent` | `RSI-COR-MIL-NILE-BLUE` | 2 / 3 | 2 | `f2f0c9112ea6` |
| `RSI-ACT-ETH-016` | [`epfas`](/actors/epfas/) | `v1/actors/epfas.json` | `ETH` | `rebel_insurgent` | `RSI-COR-MIL-A2`, `RSI-COR-MIL-BADME`, `RSI-COR-MIL-AMHARA-HIGHLANDS`, `RSI-COR-MIL-OROMIA`, `RSI-COR-MIL-OGADEN`, `RSI-COR-MIL-NILE-BLUE` | 6 / 3 | 2 | `93815e3240ca` |
| `RSI-ACT-SSD-001` | [`sspdf`](/actors/sspdf/) | `v1/actors/sspdf.json` | `SSD` | `state_military` | `RSI-COR-ECON-SSD-PIPE`, `RSI-COR-ECON-DJI`, `RSI-COR-ECON-LAPSSET`, `RSI-COR-ECON-NORTHERN`, `RSI-COR-MIL-NILE-BLUE`, `RSI-COR-MIL-GREAT-LAKES` | 5 / 3 | 2 | `0aaa8b868ae6` |
| `RSI-ACT-SSD-002` | [`splm-io`](/actors/splm-io/) | `v1/actors/splm-io.json` | `SSD` | `rebel_insurgent` | `RSI-COR-ECON-SSD-PIPE`, `RSI-COR-SOC-UNHCR` | 3 / 3 | 2 | `30453a5b877a` |
| `RSI-ACT-SSD-003` | [`white-army`](/actors/white-army/) | `v1/actors/white-army.json` | `SSD` | `communal_militia` | `RSI-COR-ECON-SSD-PIPE`, `RSI-COR-SOC-UNHCR` | 3 / 3 | 2 | `edd8159505a0` |
| `RSI-ACT-UGA-001` | [`updf`](/actors/updf/) | `v1/actors/updf.json` | `UGA` | `state_military` | `RSI-COR-ECON-NORTHERN`, `RSI-COR-MIL-GREAT-LAKES` | 4 / 3 | 3 | `b79eaf414adf` |
| `RSI-ACT-KEN-001` | [`kdf`](/actors/kdf/) | `v1/actors/kdf.json` | `KEN` | `state_military` | `RSI-COR-ECON-LAPSSET`, `RSI-COR-ECON-NORTHERN`, `RSI-COR-MIL-OGADEN`, `RSI-COR-ECON-SUBSEA` | 3 / 3 | 2 | `bc102e612821` |

### `RSI-ACT-ETH-001` · Ethiopian National Defense Force (`endf`)
- **SSR / R2 Bridge:** `/actors/endf/` ↔ `v1/actors/endf.json` · **ISO:** `ETH` · **Band:** `eritrean_region_11` · **Category:** `state_military`
- **Administration Note:** Federal Democratic Republic of Ethiopia
- **Verified Fact Lead:** Verified Facts: Constitutional Commander-in-Chief is Prime Minister Abiy Ahmed; civilian Minister of Defense is Aisha Mohammed (re-appointed May 2024); Chief of the General Staff is Field Marshal Birhanu Jula (in office since November 2020). Institutional rule: separate the civilian executive/Prosperity Party, General Staff, and regional state security auxiliaries. Active multi-front reporting theaters in 2025–2026 span Tigray (renewed major fighting following collapse of the 2022 Pretoria Agreement framework), Amhara (ongoing counterinsurgency against Fano/AFNM since mid-2023), Oromia (counterinsurgency against OLA), Afar, Benishangul-Gumuz, and Ethiopian contingent contributions to AUSSOM Sector 3 in Somalia (never double-count ENDF AUSSOM units under both ENDF and AUSSOM).
- **Attributed Claim / Contested Boundary:** External Support & Alignments (Claim vs. Fact): Verified Facts: ENDF operates in coordination with pro-federal Tigray Peace Forces (RSI-ACT-ETH-004) and regional state police/militia bodies. Attributed Claims / Unverified: Open-source ADS-B cargo-flight analyses and press allegations attributing specific 2025–2026 UCAV deliveries or airlift pipelines to the UAE, Turkey, Iran, or China are officially unconfirmed in detail by Addis Ababa; specific weapon-transfer quantities and ongoing foreign logistics contracts remain ATTRIBUTED CLAIMS / UNVERIFIED — NEEDS PRIMARY SOURCE unless corroborated by physical imagery or official export records.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`4` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-ETH-002` · Tigray Defense Forces (`tdf`)
- **SSR / R2 Bridge:** `/actors/tdf/` ↔ `v1/actors/tdf.json` · **ISO:** `ETH` · **Band:** `eritrean_region_11` · **Category:** `rebel_insurgent`
- **Administration Note:** Armed wing aligned with the TPLF Debretsion-led faction; separate military operational command from political party offices
- **Verified Fact Lead:** Verified Facts: Regional military force formed during the 2020–2022 Tigray War; partially demobilized following the November 2022 Pretoria Agreement before re-mobilizing amid the breakdown of Pretoria implementation and renewed large-scale fighting in northern Ethiopia in late 2026 (including offensives across parts of Tigray, Afar, and Amhara borders). Founding military pillar of the September 2026 anti-government umbrella coalition (EPFAS / Coalition for Survival). Historical reporting areas include Eastern Tigray (Irob, Zalambessa, Adigrat), Central Tigray, North Western Tigray, and Southern Tigray.
- **Attributed Claim / Contested Boundary:** External Backing / Alignment (Claim vs. Fact): Attributed Claims / Contested: Ethiopian federal government accusations and analytical assessments alleging tactical border-zone alignment or coordination between TDF/TPLF and Eritrea (EDF) near Badme/northern borderlands are officially unconfirmed or denied by Asmara; absent independently corroborated primary proof, cross-border operational coordination remains ATTRIBUTED CLAIM / UNVERIFIED — NEEDS PRIMARY SOURCE.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-ETH-003` · Tigray People's Liberation Front (`tplf`)
- **SSR / R2 Bridge:** `/actors/tplf/` ↔ `v1/actors/tplf.json` · **ISO:** `ETH` · **Band:** `eritrean_region_11` · **Category:** `political_militia`
- **Administration Note:** Hardline/Debretsion-aligned TPLF faction contesting federal authority in Tigray
- **Verified Fact Lead:** Verified Facts: Historic dominant political organization in Tigray led by Chairman Debretsion Gebremichael (following the 2024–2025 internal party rift with former Interim Regional Administration President Getachew Reda, who subsequently formed Simret). Reasserted hardline control in Tigray during 2025–2026 amid breakdown of the Pretoria Agreement and renewed armed confrontation with Addis Ababa. Maintains party executive committee, mobilization committees, and regional media infrastructure (Tigrai TV).
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: contested_or_disproven / single_source_unverified for competing claims of legitimate regional presidency.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-ETH-004` · Tigray Peace Forces (`tpf`)
- **SSR / R2 Bridge:** `/actors/tpf/` ↔ `v1/actors/tpf.json` · **ISO:** `ETH` · **Band:** `eritrean_region_11` · **Category:** `political_militia`
- **Administration Note:** Pro-federal / anti-TPLF Tigrayan armed faction formed in 2025 from splintered/dissident Tigrayan fighters cooperating with ENDF
- **Verified Fact Lead:** Verified Facts: Splinter Tigrayan armed faction emerging in 2025 in opposition to the Debretsion-led TPLF faction and cooperating with federal authorities/ENDF in northern Ethiopia (documented in Africa Center for Strategic Studies, HRW, and regional press reporting). Reporting areas include Southern Tigray, Afar–Tigray borderlands, and North Western Tigray (Badme approaches).
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for exact troop numbers, formal caretaker decrees, and independent operational capacity without ENDF support.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-ETH-005` · Tigray Democratic Solidarity (Simret) (`simret-party`)
- **SSR / R2 Bridge:** `/actors/simret-party/` ↔ `v1/actors/simret-party.json` · **ISO:** `ETH` · **Band:** `eritrean_region_11` · **Category:** `political_militia`
- **Administration Note:** Tigrayan opposition political party aligned against Debretsion's TPLF
- **Verified Fact Lead:** Verified Facts: Political party led by Getachew Reda (former TPLF spokesperson and former Tigray Interim Regional Administration President), formed following the 2024–2025 TPLF internal split. Reporting areas span Tigray Region and Addis Ababa. Distinguish party council offices from any federal or caretaker municipal appointments held individually by party members.
- **Attributed Claim / Contested Boundary:** No uncorroborated belligerent claims recorded separately in this edition; verify all operational assertions against >=2 independent origins.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-ETH-006` · Amhara Fano National Movement (`afnm`)
- **SSR / R2 Bridge:** `/actors/afnm/` ↔ `v1/actors/afnm.json` · **ISO:** `ETH` · **Band:** `eritrean_region_11` · **Category:** `rebel_insurgent`
- **Administration Note:** Umbrella political-military insurgent structure emerging across Amhara Fano commands in 2026
- **Verified Fact Lead:** Verified Facts: Prominent Amhara insurgent movement consolidating regional Fano commands (Gojjam, Gondar, Wollo, Shewa) that have waged an intense insurgency against the ENDF since mid-2023. Senior leader Zemene Kassie has served as a prominent public figure and spoke in September 2026 announcing the multi-group anti-government coalition (EPFAS / Coalition for Survival). Historical reporting areas cover West/East Gojjam, Gondar zones, North/South Wollo, and North Shewa.
- **Attributed Claim / Contested Boundary:** Force Strength & Drone Claims: Active combatant strength across merged commands is UNVERIFIED / NEEDS PRIMARY SOURCE. Late-2026 AFNM claims of a drone strike destroying an Ethiopian Air Force Su-27 at Bahir Dar Air Base remain ATTRIBUTED CLAIM / UNVERIFIED — NEEDS PRIMARY SOURCE (requires independent satellite imagery or multi-source technical confirmation).
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-ETH-007` · Decentralized Amhara Fano Militias (`fano-militias`)
- **SSR / R2 Bridge:** `/actors/fano-militias/` ↔ `v1/actors/fano-militias.json` · **ISO:** `ETH` · **Band:** `eritrean_region_11` · **Category:** `communal_militia`
- **Verified Fact Lead:** Verified Facts: Localized volunteer, youth, and ex-regional-security militia groups across Amhara woredas (Gojjam, Gondar, Wollo, North Shewa). Editorial rule: local groups can share the "Fano" label without reporting to a permanent central hierarchy; never attribute autonomous woreda-level actions to AFNM central command without direct attribution.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for specific woreda-level command rosters and clash casualty reports.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-ETH-008` · Amhara Regional Security & Militia Forces (`amhara-regional-forces`)
- **SSR / R2 Bridge:** `/actors/amhara-regional-forces/` ↔ `v1/actors/amhara-regional-forces.json` · **ISO:** `ETH` · **Band:** `eritrean_region_11` · **Category:** `regional_state_force`
- **Administration Note:** Amhara Regional State executive, Prosperity Party–Amhara branch; reconstituted following April 2023 federal dissolution/integration of Regional Special Forces
- **Verified Fact Lead:** Verified Facts: Reports to the Amhara Regional State government in Bahir Dar and operates alongside ENDF garrisons in major urban centers (Bahir Dar, Gondar City, Dessie, Debre Berhan). Distinguish regular regional police, regional executive officials, and local anti-insurgent militia auxiliaries.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for active manpower and rural operational reach outside garrison towns.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-ETH-009` · Afar National Unity Revolutionary Front (ARDUF / Ugugumo) (`anurf-arduf`)
- **SSR / R2 Bridge:** `/actors/anurf-arduf/` ↔ `v1/actors/anurf-arduf.json` · **ISO:** `ETH` · **Band:** `eritrean_region_11` · **Category:** `rebel_insurgent`
- **Verified Fact Lead:** Verified Facts: Historic Afar ethno-nationalist insurgent/opposition movement operating in arid northeastern Afar borderlands (Kilbati Rasu / Zone 2, Abala–Erebti–Dallol areas). Documented by Africa Center for Strategic Studies and regional wires as a signatory/participant in the September 2026 multi-regional opposition coalition (EPFAS / Coalition for Survival).
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for active combat strength, exact operational activity level, and relationship with external regional states.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-ETH-010` · Afar Regional State Security Forces (Federal-Aligned) (`afar-regional-forces`)
- **SSR / R2 Bridge:** `/actors/afar-regional-forces/` ↔ `v1/actors/afar-regional-forces.json` · **ISO:** `ETH` · **Band:** `eritrean_region_11` · **Category:** `regional_state_force`
- **Administration Note:** Afar Regional State government, Semera — Prosperity Party–Afar branch
- **Verified Fact Lead:** Verified Facts: Reports to the Afar Regional State executive in Semera (check effective dates of federal reassignments post-2023 Special Forces restructuring before grouping all police/paramilitary elements under one office). Reporting regions cover Semera, Mille, the Galafi/Djibouti transport corridor, the Afar–Tigray borderlands, and contested kebeles along the Afar–Somali regional boundary (where renewed clashes and displacement occurred in late 2026).
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for active manpower and specific unit dispositions along the Tigray and Eritrea frontiers.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-ETH-011` · Oromo Liberation Army (WBO) (`ola`)
- **SSR / R2 Bridge:** `/actors/ola/` ↔ `v1/actors/ola.json` · **ISO:** `ETH` · **Band:** `eritrean_region_11` · **Category:** `rebel_insurgent`
- **Verified Fact Lead:** Verified Facts: Armed insurgent movement that split from the political Oromo Liberation Front (OLF) in 2018; led by Commander-in-Chief Kumsa Diriba ("Jaal Marroo") with decentralized zonal commands across Western, Central, and Southern Oromia (West/East Wollega, North/West/East Shewa, Arsi, West Arsi, Guji, West Guji). Note that a splinter faction signed a December 2024 peace/integration deal with the Oromia regional government — distinguish negotiating splinter delegates from central/zonal OLA commands. Verified by CFR, Africa Center, and regional wires as continuing insurgent operations in 2025–2026 and joining the September 2026 multi-group opposition coalition (EPFAS).
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: authenticated_claim_uncorroborated for OLA battlefield control claims and government attribution of all rural violence in Oromia to OLF-Shane without independent investigation.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-ETH-012` · Oromia Regional Security & Anti-Riot Forces (`oromia-regional-forces`)
- **SSR / R2 Bridge:** `/actors/oromia-regional-forces/` ↔ `v1/actors/oromia-regional-forces.json` · **ISO:** `ETH` · **Band:** `eritrean_region_11` · **Category:** `regional_state_force`
- **Administration Note:** Oromia Regional State government — Prosperity Party–Oromia branch
- **Verified Fact Lead:** Verified Facts: Reports to the Oromia Regional State executive; operates across Oromia urban centers and rural highways (Adama, Nekemte, Shashamane, Arsi, Guji, North Shewa, and the Moyale borderlands). Involved in internal counterinsurgency alongside ENDF and periodic inter-regional borderland security friction (including late-2026 clashes along the Oromia–Somali border around Moyale). Attribute zonal, community, and regional statements separately.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for active manpower and unit-level deployment rosters.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-ETH-013` · Somali Regional State Security Forces (Liyu Police / Regional Police) (`somali-regional-forces`)
- **SSR / R2 Bridge:** `/actors/somali-regional-forces/` ↔ `v1/actors/somali-regional-forces.json` · **ISO:** `ETH` · **Band:** `eritrean_region_11` · **Category:** `regional_state_force`
- **Administration Note:** Somali Regional State of the Federal Democratic Republic of Ethiopia, capital Jijiga — strictly indexed under ETH, NEVER conflated with SOM, regardless of shared Somali language
- **Verified Fact Lead:** Verified Facts: Reports to the Somali Regional State executive in Jijiga (Prosperity Party–Somali Region branch), subject to 2023 federal Special Forces restructuring directives. Operates across Ethiopia's Somali Region (Jijiga, Gode, Dollo, Tog Wajaale approaches, Afar–Somali contested border kebeles, Moyale borderlands, and Ethiopia–Somalia border counter-Al-Shabaab defense).
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for current armed headcount and exact degree of integration into federal police/ENDF.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-ETH-014` · Ogaden National Liberation Front (`onlf`)
- **SSR / R2 Bridge:** `/actors/onlf/` ↔ `v1/actors/onlf.json` · **ISO:** `ETH` · **Band:** `eritrean_region_11` · **Category:** `rebel_insurgent`
- **Verified Fact Lead:** Verified Facts: Historic Somali-Ethiopian self-determination movement that signed the October 2018 Asmara Peace Agreement with Addis Ababa to transition to peaceful political participation. Open-source reporting (Africa Center / Reuters syndication, Sep–Nov 2026) documented an ONLF faction joining the September 2026 multi-group opposition coalition (EPFAS / Coalition for Survival). Internal leadership/factional splits between the legal political wing and coalition signatories require strict per-statement verification.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified / contested_or_disproven for any active armed capability or unified ONLF party endorsement of armed struggle.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-ETH-015` · Benishangul People's Liberation Movement (`bplm`)
- **SSR / R2 Bridge:** `/actors/bplm/` ↔ `v1/actors/bplm.json` · **ISO:** `ETH` · **Band:** `eritrean_region_11` · **Category:** `rebel_insurgent`
- **Verified Fact Lead:** Verified Facts: Localized ethno-nationalist insurgent movement operating in Ethiopia's western Benishangul-Gumuz Region (Assosa, Kamashi, Metekel zones bordering Sudan's Blue Nile State). Documented by Africa Center for Strategic Studies (Nov 2026) and wire reporting as one of the seven signatories to the September 2026 anti-government alliance (EPFAS). Resolve spelling variants and faction signatures against original correspondence dates.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for named operational commanders, active fighter strength, and alleged cross-border interactions with Sudanese belligerents (SAF/RSF/SPLM-N) near Kurmuk.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-ETH-016` · Ethiopian Peoples' Forces Alliance for Survival (`epfas`)
- **SSR / R2 Bridge:** `/actors/epfas/` ↔ `v1/actors/epfas.json` · **ISO:** `ETH` · **Band:** `eritrean_region_11` · **Category:** `rebel_insurgent`
- **Verified Fact Lead:** Verified Facts: Anti-federal coalition announced on September 20, 2026 (statement read publicly by Amhara Fano leader Zemene Kassie), bringing together seven named opposition/armed organizations: TPLF/TDF, AFNM (Fano), OLA, ONLF, ARDUF/ANURF, BPLM, and GPDM (Gumuz People's Democratic Movement).
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: authenticated_claim_uncorroborated for claims of unified military operations.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SSD-001` · South Sudan People's Defence Forces (`sspdf`)
- **SSR / R2 Bridge:** `/actors/sspdf/` ↔ `v1/actors/sspdf.json` · **ISO:** `SSD` · **Band:** `eritrean_region_11` · **Category:** `state_military`
- **Administration Note:** Government of South Sudan (Juba)
- **Verified Fact Lead:** Verified Facts: Constitutional Commander-in-Chief is President Salva Kiir Mayardit. High-level CDF appointments experienced documented presidential rotations across 2024–2026: President Kiir removed Gen. Santino Deng Wol in December 2024 and appointed Gen. Dr. Paul Nang Majok as CDF, then issued a subsequent presidential decree on May 6, 2026 (formal Bilpham HQ handover on May 7, 2026) relieving Gen. Dr. Paul Nang Majok (reassigned to Undersecretary for Veterans' Affairs) and reappointing Gen. Santino Deng Wol as SSPDF CDF (corroborated across Eye Radio, SZN, and Sudans Post; leadership status remains disputed pending primary official South Sudan Gazette / UNMISS text confirmation). Operational theater covers Central Equatoria (Juba), Upper Nile (Malakal, Nasir — where the SSPDF garrison was overrun in March 2025 with >250 personnel killed), Jonglei (Bor, contested 2026 operations across Akobo/Nyirol/Uror/Ayod), Unity State oilfields, and Western Equatoria.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for official Gazette decree text / UNMISS primary confirmation and exact combat losses.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SSD-002` · Sudan People's Liberation Movement/Army–In Opposition (`splm-io`)
- **SSR / R2 Bridge:** `/actors/splm-io/` ↔ `v1/actors/splm-io.json` · **ISO:** `SSD` · **Band:** `eritrean_region_11` · **Category:** `rebel_insurgent`
- **Administration Note:** Opposition movement; leader Riek Machar stripped of FVP authority and on trial in Juba (Dec 2026)
- **Verified Fact Lead:** Verified Facts: Long-standing leader Dr. Riek Machar (former First Vice President under R-ARCSS) was placed under house arrest in Juba in March 2025 following the Nasir garrison attack and stood trial throughout 2026 in a Juba special court facing charges of treason, murder, conspiracy, and crimes against humanity. Public military spokesperson is Col. Lam Paul Gabriel. Reporting areas span Jonglei State (Akobo, Yuai, Pajut, Uror, Nyirol, Ayod, Lankien), Upper Nile (Nasir environs), and Unity State.
- **Attributed Claim / Contested Boundary:** Claim vs. Fact (CRITICAL SEPARATION): The Juba government accuses SPLA-IO leadership of directing the March 2025 Nasir assault jointly with the White Army. During late-2026 court testimony, Riek Machar denied commanding or sponsoring the White Army, describing it as a decentralized community defense force. RSI records both the prosecution indictment and Machar's sworn denial as attributed official/legal positions without adjudicating criminal liability.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-SSD-003` · Nuer White Army & Communal Defense Militias (`white-army`)
- **SSR / R2 Bridge:** `/actors/white-army/` ↔ `v1/actors/white-army.json` · **ISO:** `SSD` · **Band:** `eritrean_region_11` · **Category:** `communal_militia`
- **Administration Note:** Decentralized Lou/Jikany Nuer armed youth formations
- **Verified Fact Lead:** Verified Facts: Decentralized, periodically mobilized Lou and Jikany Nuer armed youth formations organized around local community defense, cattle protection, and spiritual/local convenors across Upper Nile (Nasir, Ulang, Longechuk) and northern/central Jonglei (Akobo, Uror, Nyirol). Confirmed participant in the March 2025 overrun of the Nasir SSPDF garrison and 2026 Jonglei mobilizations/clashes.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: contested_or_disproven regarding political command attribution (subject of ongoing Juba special court proceedings).
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-UGA-001` · Uganda Peoples' Defence Forces (`updf`)
- **SSR / R2 Bridge:** `/actors/updf/` ↔ `v1/actors/updf.json` · **ISO:** `UGA` · **Band:** `eritrean_region_11` · **Category:** `state_military`
- **Administration Note:** Republic of Uganda (Kampala)
- **Verified Fact Lead:** Verified Facts: Constitutional Commander-in-Chief is President Yoweri Kaguta Museveni; Chief of Defence Forces (CDF) is Gen. Muhoozi Kainerugaba (verified via official updf.go.ug and regional reporting through 2026). Active operational theaters include:
- **Attributed Claim / Contested Boundary:** Claim vs. Fact: Statements regarding Gen. Muhoozi Kainerugaba's prospective military retirement/political transition or specific bilateral UPDF deployments in South Sudan require primary official presidential/UPDF gazette confirmation before recording as completed changes (UNVERIFIED / NEEDS PRIMARY SOURCE until formally gazetted).
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-KEN-001` · Kenya Defence Forces (`kdf`)
- **SSR / R2 Bridge:** `/actors/kdf/` ↔ `v1/actors/kdf.json` · **ISO:** `KEN` · **Band:** `eritrean_region_11` · **Category:** `state_military`
- **Administration Note:** Republic of Kenya (Nairobi)
- **Verified Fact Lead:** Verified Facts: Constitutional Commander-in-Chief is President William Ruto; Chief of the Defence Forces (CDF) is Gen. Charles Kahariri (former Kenya Navy commander; verified via mod.go.ke and regional media through 2025–2026). Operational theaters include:
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for exact deployed troop numbers in Somalia and post-2026 drawdown timetable.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

## Part III — Wave 6: Adjacent Conflict & Logistics Belt (`adjacent_conflict_belt`)

| Actor ID | Slug / SSR Route | R2 Static JSON | ISO | Type | Corridors | Archive A / B | Unverified Flags | SHA-256 (12) |
| :--- | :--- | :--- | :---: | :--- | :--- | :---: | :---: | :--- |
| `RSI-ACT-TCD-001` | [`ant-chad`](/actors/ant-chad/) | `v1/actors/ant-chad.json` | `TCD` | `state_military` | `RSI-COR-MIL-CHAD-DARFUR`, `RSI-COR-ECON-TRANSSAHARA`, `RSI-COR-SOC-UNHCR` | 3 / 1 | 3 | `cddd9c5fac93` |
| `RSI-ACT-TCD-002` | [`fact-chad`](/actors/fact-chad/) | `v1/actors/fact-chad.json` | `TCD` | `rebel_insurgent` | `RSI-COR-MIL-CHAD-DARFUR`, `RSI-COR-ECON-TRANSSAHARA` | 2 / 1 | 3 | `0a29de3cced3` |
| `RSI-ACT-TCD-003` | [`boko-haram-iswap`](/actors/boko-haram-iswap/) | `v1/actors/boko-haram-iswap.json` | `TCD` | `rebel_insurgent` | `RSI-COR-ECON-TRANSSAHARA` | 2 / 1 | 2 | `d30a429d14a8` |
| `RSI-ACT-CAF-001` | [`faca-car`](/actors/faca-car/) | `v1/actors/faca-car.json` | `CAF` | `state_military` | `RSI-COR-MIL-GREAT-LAKES`, `RSI-COR-SOC-UNHCR` | 2 / 1 | 2 | `bfb26b8175a4` |
| `RSI-ACT-CAF-002` | [`cpc-car`](/actors/cpc-car/) | `v1/actors/cpc-car.json` | `CAF` | `rebel_insurgent` | `RSI-COR-MIL-GREAT-LAKES`, `RSI-COR-SOC-UNHCR` | 2 / 1 | 2 | `7c17c5bf57aa` |
| `RSI-ACT-CAF-003` | [`africa-corps-car`](/actors/africa-corps-car/) | `v1/actors/africa-corps-car.json` | `CAF` | `external_coalition` | `RSI-COR-MIL-GREAT-LAKES` | 2 / 1 | 3 | `8f5e0a703a28` |
| `RSI-ACT-RWA-001` | [`rdf-rwanda`](/actors/rdf-rwanda/) | `v1/actors/rdf-rwanda.json` | `RWA` | `state_military` | `RSI-COR-MIL-GREAT-LAKES`, `RSI-COR-ECON-NORTHERN` | 6 / 3 | 2 | `5be059692441` |
| `RSI-ACT-BDI-001` | [`fdnb-burundi`](/actors/fdnb-burundi/) | `v1/actors/fdnb-burundi.json` | `BDI` | `state_military` | `RSI-COR-MIL-GREAT-LAKES`, `RSI-COR-ECON-NORTHERN` | 4 / 1 | 3 | `9fec6c5fe3ae` |
| `RSI-ACT-BDI-002` | [`red-tabara`](/actors/red-tabara/) | `v1/actors/red-tabara.json` | `BDI` | `rebel_insurgent` | `RSI-COR-MIL-GREAT-LAKES` | 3 / 1 | 3 | `c8d59f4287d3` |
| `RSI-ACT-COD-001` | [`fardc`](/actors/fardc/) | `v1/actors/fardc.json` | `COD` | `state_military` | `RSI-COR-MIL-GREAT-LAKES`, `RSI-COR-ECON-NORTHERN` | 5 / 4 | 2 | `3e96634b86b2` |
| `RSI-ACT-COD-002` | [`m23-afc-frn`](/actors/m23-afc-frn/) | `v1/actors/m23-afc-frn.json` | `COD` | `rebel_insurgent` | `RSI-COR-MIL-GREAT-LAKES`, `RSI-COR-ECON-NORTHERN` | 3 / 4 | 2 | `d9030a0cbb0c` |
| `RSI-ACT-COD-003` | [`wazalendo`](/actors/wazalendo/) | `v1/actors/wazalendo.json` | `COD` | `political_militia` | `RSI-COR-MIL-GREAT-LAKES` | 2 / 4 | 2 | `6519144963ba` |
| `RSI-ACT-COD-004` | [`fdlr`](/actors/fdlr/) | `v1/actors/fdlr.json` | `COD` | `rebel_insurgent` | `RSI-COR-MIL-GREAT-LAKES` | 2 / 3 | 2 | `95732197d0b4` |
| `RSI-ACT-COD-005` | [`adf`](/actors/adf/) | `v1/actors/adf.json` | `COD` | `rebel_insurgent` | `RSI-COR-MIL-GREAT-LAKES`, `RSI-COR-ECON-NORTHERN` | 2 / 3 | 2 | `ce983c5a6910` |
| `RSI-ACT-COD-006` | [`codeco`](/actors/codeco/) | `v1/actors/codeco.json` | `COD` | `communal_militia` | `RSI-COR-MIL-GREAT-LAKES` | 2 / 3 | 2 | `a2deabab91b4` |
| `RSI-ACT-TZA-001` | [`tpdf-tanzania`](/actors/tpdf-tanzania/) | `v1/actors/tpdf-tanzania.json` | `TZA` | `state_military` | `RSI-COR-ECON-NORTHERN`, `RSI-COR-SOC-GEOEPR` | 3 / 2 | 3 | `fa5278b9ca50` |

### `RSI-ACT-TCD-001` · Chadian National Army (Armée Nationale Tchadienne) (`ant-chad`)
- **SSR / R2 Bridge:** `/actors/ant-chad/` ↔ `v1/actors/ant-chad.json` · **ISO:** `TCD` · **Band:** `adjacent_conflict_belt` · **Category:** `state_military`
- **Administration Note:** Republic of Chad, N'Djamena
- **Verified Fact Lead:** Verified Facts: Constitutional Commander-in-Chief is President Mahamat Idriss Déby Itno (consolidated executive authority following 2024 election and 2025 constitutional amendments). Primary operational theaters include: (1) the eastern borderlands adjoining Darfur, Sudan (Wadi Fira, Ennedi Est, Ouaddaï — Abéché, Amdjarass, Tiné/Adré) managing severe Sudan civil-war spillover and refugee inflows; (2) the Lake Chad Basin (Lac Province) countering Boko Haram (JAS) and ISWAP — where a major December 2026 Boko Haram ambush near the Niger border left 56 Chadian soldiers killed and 145 wounded, prompting President Déby to visit the wounded in N'Djamena and pledge retaliatory air-and-ground operations; and (3) northern Tibesti frontier security.
- **Attributed Claim / Contested Boundary:** External Alignments & Sudan Border Allegations (Claim vs. Fact): Verified Facts: Chad hosts major humanitarian and logistical hubs in eastern border zones (including Amdjarass). Attributed Claims / Contested: Sudanese government accusations and analytical reporting alleging covert third-party weapons transshipments through Amdjarass or eastern Chad to Sudan's RSF are officially denied by N'Djamena and remain ATTRIBUTED CLAIMS / UNVERIFIED — NEEDS PRIMARY SOURCE absent independently verified physical chain-of-custody proof per shipment.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-TCD-002` · Front for Change and Concord in Chad (FACT) & Northern Rebel Factions (`fact-chad`)
- **SSR / R2 Bridge:** `/actors/fact-chad/` ↔ `v1/actors/fact-chad.json` · **ISO:** `TCD` · **Band:** `adjacent_conflict_belt` · **Category:** `rebel_insurgent`
- **Administration Note:** Non-state Chadian armed opposition operating primarily from southern Libya / northern Chad borderlands
- **Verified Fact Lead:** Verified Facts: Founded in 2016 and led by Mahamat Mahdi Ali; conducted the April 2021 northern offensive during which former President Idriss Déby was killed. Maintains rear bases and logistics ties across southern Libya (Fezzan / Sebha / Jufra approaches) and the Tibesti Mountains / gold-mining borderlands straddling Chad, Libya, and Sudan.
- **Attributed Claim / Contested Boundary:** External Backing & Mercenary Activity (Claim vs. Fact): Attributed Claims / Contested: Open-source reporting links northern Chadian rebel factions to artisanal gold-mining taxation in Tibesti and episodic mercenary/security contracting in southern Libya; exact current operational alliances with eastern Libyan forces (LNA) or Sudanese belligerents remain UNVERIFIED / NEEDS PRIMARY SOURCE.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-TCD-003` · Lake Chad Insurgents (ISWAP & Boko Haram / JAS) (`boko-haram-iswap`)
- **SSR / R2 Bridge:** `/actors/boko-haram-iswap/` ↔ `v1/actors/boko-haram-iswap.json` · **ISO:** `TCD` · **Band:** `adjacent_conflict_belt` · **Category:** `rebel_insurgent`
- **Administration Note:** Two rival jihadist factions operating across the Lake Chad Basin — never merge ISWAP and JAS operational attribution
- **Verified Fact Lead:** Verified Facts: Both factions operate across the marshy islands and shoreline of Lake Chad spanning Chad (Lac Province), northeastern Nigeria (Borno), Niger (Diffa), and northern Cameroon. Despite fierce inter-factional clashes between ISWAP and JAS, both intensified asymmetric attacks against military outposts and civilians across 2025–2026, culminating in the December 2026 Boko Haram ambush in Chad's Lac Province killing 56 Chadian soldiers and wounding 145.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for exact senior commander identities and fighter counts.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-CAF-001` · Central African Armed Forces (FACA) (`faca-car`)
- **SSR / R2 Bridge:** `/actors/faca-car/` ↔ `v1/actors/faca-car.json` · **ISO:** `CAF` · **Band:** `adjacent_conflict_belt` · **Category:** `state_military`
- **Administration Note:** Central African Republic, Bangui
- **Verified Fact Lead:** Verified Facts: Constitutional Commander-in-Chief is President Faustin-Archange Touadéra (consolidated power through the late-2025/early-2026 presidential, legislative, and local elections following the 2023 constitutional referendum). FACA operates alongside UN peacekeepers (MINUSCA, mandate renewed Nov 2026), Russian security personnel (Africa Corps / residual Wagner, RSI-ACT-CAF-003), and bilateral Rwandan (RDF, RSI-ACT-RWA-001) forces to secure Bangui, the vital western supply highway to Cameroon, and provincial towns amid eastern border spillover from Sudan's war.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for independent FACA operational readiness outside partner-supported zones.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-CAF-002` · Coalition of Patriots for Change (CPC / CPC-F & 3R) (`cpc-car`)
- **SSR / R2 Bridge:** `/actors/cpc-car/` ↔ `v1/actors/cpc-car.json` · **ISO:** `CAF` · **Band:** `adjacent_conflict_belt` · **Category:** `rebel_insurgent`
- **Administration Note:** Fragmented anti-government rebel umbrella; partial 2025–2026 disarmament/demobilization of 3R and UPC elements under APPR-RCA/MINUSCA
- **Verified Fact Lead:** Verified Facts: Formed in December 2020 around exiled former President François Bozizé uniting ex-Séléka and anti-Balaka factions. By 2025–2026, coalition cohesion fractured significantly: UN and Geneva Academy (War Watch) reporting confirms partial re-engagement with the 2019 Political Agreement (APPR-RCA) and MINUSCA-supported disarmament/demobilization waves involving 3R and UPC combatants, reducing large-scale conventional warfare while localized insurgency, road banditry, and borderland clashes persist in northwestern (Ouham-Pendé) and northeastern/eastern (Vakaga, Haute-Kotto) prefectures bordering Chad and Sudan.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for exact surviving rebel numbers and alleged cross-border links with Sudan's RSF in Vakaga.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-CAF-003` · Russian Africa Corps & Residual Wagner Group in CAR (`africa-corps-car`)
- **SSR / R2 Bridge:** `/actors/africa-corps-car/` ↔ `v1/actors/africa-corps-car.json` · **ISO:** `CAF` · **Band:** `adjacent_conflict_belt` · **Category:** `external_coalition`
- **Administration Note:** Dual/transitioning Russian state-MOD and legacy private-military security footprint operating in CAR under bilateral arrangements with Bangui
- **Verified Fact Lead:** Verified Facts: Throughout 2025–2026, Moscow pushed aggressively to absorb and replace legacy Wagner Group security/resource networks in CAR with the Russian Ministry of Defense's state-run Africa Corps. Unlike Sahel states where rapid replacement occurred, CAR proved the primary holdout: President Touadéra resisted total Wagner displacement over operational trust and Moscow's demands for direct cash payments rather than resource concessions (gold/diamond/timber). By late 2026, reporting (AP, international security centers) documented a makeshift hybrid division of labor: residual Wagner-linked networks retained select local security/economic contracts (including mining security), while a formal Russian MOD Africa Corps contingent established a visible footprint in Bangui.
- **Attributed Claim / Contested Boundary:** Claim vs. Fact: Exact internal command split between Russian MOD Africa Corps officers and residual Wagner leadership (attributed in press reports to Pavel Prigozhin-linked structures) and exact troop figures (~500 cited in secondary press) are UNVERIFIED / NEEDS PRIMARY SOURCE.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-RWA-001` · Rwanda Defence Force (`rdf-rwanda`)
- **SSR / R2 Bridge:** `/actors/rdf-rwanda/` ↔ `v1/actors/rdf-rwanda.json` · **ISO:** `RWA` · **Band:** `adjacent_conflict_belt` · **Category:** `state_military`
- **Administration Note:** Republic of Rwanda, Kigali
- **Verified Fact Lead:** Verified Facts: Constitutional Commander-in-Chief is President Paul Kagame. RDF maintains three primary strategic security footprints: (1) sovereign national defense and DRC border posture (Gisenyi/Goma and Cyangugu/Bukavu frontiers); (2) bilateral counterinsurgency deployment in Cabo Delgado, Mozambique (securing Palma / Afungi LNG corridor against ISIS-Mozambique, extended into 2026 per US AFRICOM ADF / ISS Africa); and (3) bilateral security deployment in the Central African Republic supporting Bangui (FACA).
- **Attributed Claim / Contested Boundary:** Eastern DRC Involvement (Claim vs. Fact — CRITICAL SEPARATION): Verified Facts: Multiple UN Group of Experts on the DRC reports, Western governments, and Kinshasa have documented extensive RDF troop deployments, artillery/air-defense support, and UAV/electronic-warfare backing for M23/AFC in North and South Kivu (including the Jan–Feb 2025 capture of Goma and Bukavu). Official Counter-Claim: Kigali officially denies direct military integration with M23, framing Rwanda's posture as defensive border security measures against the FDLR (RSI-ACT-COD-004). RSI separates UN Group of Experts findings from Kigali's official denials and never invents unverified troop headcounts inside DRC.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-BDI-001` · Burundi National Defence Force (FDNB) (`fdnb-burundi`)
- **SSR / R2 Bridge:** `/actors/fdnb-burundi/` ↔ `v1/actors/fdnb-burundi.json` · **ISO:** `BDI` · **Band:** `adjacent_conflict_belt` · **Category:** `state_military`
- **Administration Note:** Republic of Burundi, Gitega / Bujumbura
- **Verified Fact Lead:** Verified Facts: Constitutional Commander-in-Chief is President Évariste Ndayishimiye. Under a bilateral defense agreement with Kinshasa (distinct from earlier EACRF mandates), FDNB deployed regular troops into South Kivu, DRC (Uvira, Ruzizi Plain, Hauts Plateaux) to support FARDC against the M23/AFC advance and counter Burundian rebel group RED-Tabara (RSI-ACT-BDI-002). Maintains national border defense along the Rusizi River and Lake Tanganyika frontier adjoining Rwanda and eastern DRC.
- **Attributed Claim / Contested Boundary:** Casualty Claims (Claim vs. Fact): Late-2026 local/diaspora media reports claiming >200 Burundian soldiers killed in South Kivu over Sep–Dec 2026 are ATTRIBUTED CLAIMS / UNVERIFIED — NEEDS PRIMARY SOURCE (military_losses_note: unverified_excluded; Gitega does not publish audited wartime casualty ledgers).
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-BDI-002` · RED-Tabara (Resistance for a Rule of Law in Burundi) (`red-tabara`)
- **SSR / R2 Bridge:** `/actors/red-tabara/` ↔ `v1/actors/red-tabara.json` · **ISO:** `BDI` · **Band:** `adjacent_conflict_belt` · **Category:** `rebel_insurgent`
- **Administration Note:** Burundian armed opposition movement operating primarily from rear bases in South Kivu, DRC
- **Verified Fact Lead:** Verified Facts: Burundian armed opposition group formed following Burundi's 2015 political crisis (historically associated with political founder Alexis Sinduhije and ex-2015 mutinous officers). Operates primarily from the Hauts Plateaux of South Kivu, DRC (Uvira, Fizi, Sange/Makobola areas), conducting cross-border raids into western Burundi (Bubanza, Cibitoke, Bujumbura Rural). A 2026 UN Group of Experts report documented RED-Tabara redeployments toward Burundi's border, reviving cross-border escalation concerns.
- **Attributed Claim / Contested Boundary:** External Backing (Claim vs. Fact): Attributed Claims / Contested: Gitega and UN experts have scrutinized alleged Rwandan facilitation or deconfliction with RED-Tabara and M23 in South Kivu; Kigali officially denies supporting RED-Tabara. Specific external material-support claims remain CONTESTED / UNVERIFIED — NEEDS PRIMARY SOURCE unless corroborated by primary physical interdictions.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-COD-001` · Armed Forces of the Democratic Republic of the Congo (FARDC) (`fardc`)
- **SSR / R2 Bridge:** `/actors/fardc/` ↔ `v1/actors/fardc.json` · **ISO:** `COD` · **Band:** `adjacent_conflict_belt` · **Category:** `state_military`
- **Administration Note:** Democratic Republic of the Congo, Kinshasa
- **Verified Fact Lead:** Verified Facts: Constitutional Commander-in-Chief is President Félix Tshisekedi. Following the January–February 2025 loss of Goma (North Kivu) and Bukavu (South Kivu) to M23/AFC, FARDC operates across contested eastern fronts in North Kivu (Lubero, Beni, Walikale), South Kivu (Uvira/RN5, Fizi, Minembwe approaches), and Ituri Province. Coordinates operationally with: (1) UPDF (RSI-ACT-UGA-001) under Operation Shujaa against ADF in North Kivu/Ituri; (2) FDNB (RSI-ACT-BDI-001) in South Kivu; and (3) Wazalendo (RSI-ACT-COD-003) pro-government militias.
- **Attributed Claim / Contested Boundary:** Coalition & Proxy Allegations (Claim vs. Fact): Verified Facts: FARDC operates alongside Wazalendo and FDNB and employs combat aircraft/armed UAVs (e.g., CH-4 / Sukhoi assets documented in eastern DRC). Contested Claims: UN Group of Experts reports and Kigali allege localized battlefield collaboration between certain FARDC commanders and FDLR (RSI-ACT-COD-004), which Kinshasa officially prohibits and denies as state policy; specific unit-level collusion requires per-incident primary documentation.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-COD-002` · M23 / Alliance Fleuve Congo (AFC) / Front for the Reformation of the Nation (FRN) (`m23-afc-frn`)
- **SSR / R2 Bridge:** `/actors/m23-afc-frn/` ↔ `v1/actors/m23-afc-frn.json` · **ISO:** `COD` · **Band:** `adjacent_conflict_belt` · **Category:** `rebel_insurgent`
- **Administration Note:** Politico-military insurgent coalition exercising de facto parallel administration over Goma, Bukavu, and broad swaths of North and South Kivu since Jan–Feb 2025
- **Verified Fact Lead:** Verified Facts: M23 forms the core military arm of the broader politico-military platform launched initially as AFC (headed by Corneille Nangaa) and evolving in late 2026 into broader national-opposition structures including FRN (Front pour la Refondation de la Nation; late-2026 reporting links former DRC President Joseph Kabila and spokesperson Lawrence Kanyuka to FRN parallel decrees in Goma — exact internal authority boundaries between M23 military commanders, AFC, and FRN political organs require ongoing primary verification). Captured Goma (Jan 2025) and Bukavu (Feb 2025) and expanded through 2025–2026 into South Kivu (Ruzizi Plain, Uvira/Minembwe/Fizi approaches) and western Lake Edward.
- **Attributed Claim / Contested Boundary:** External Backing (Claim vs. Fact): Verified Facts (UN Group of Experts / Western govts): Extensive RDF troop, artillery, air-defense, and drone support documented in UN reporting. Official Denial: Both M23/AFC and Kigali formally deny direct RDF command integration.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-COD-003` · Wazalendo ('Patriots' Pro-Government Militia Coalition) (`wazalendo`)
- **SSR / R2 Bridge:** `/actors/wazalendo/` ↔ `v1/actors/wazalendo.json` · **ISO:** `COD` · **Band:** `adjacent_conflict_belt` · **Category:** `political_militia`
- **Administration Note:** Non-unified pro-Kinshasa local militia coalition — attribute every clash or statement to the specific constituent faction rather than treating Wazalendo as a monolithic army
- **Verified Fact Lead:** Verified Facts: Decentralized network of Congolese self-defense and ethnic/local militias mobilized to resist M23/AFC across North Kivu (Masisi, Walikale, Lubero, Rutshuru fringes) and South Kivu (Kabare, Walungu, Uvira, Kalehe — including late-2026 counter-clashes in Nindja/Bunyakiri areas). While loosely aligned with Kinshasa's anti-M23 effort, constituent factions frequently act autonomously and occasionally clash with one another or commit abuses against civilians.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for specific town recapture claims and exact FARDC arms-distribution channels.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-COD-004` · Democratic Forces for the Liberation of Rwanda (FDLR) (`fdlr`)
- **SSR / R2 Bridge:** `/actors/fdlr/` ↔ `v1/actors/fdlr.json` · **ISO:** `COD` · **Band:** `adjacent_conflict_belt` · **Category:** `rebel_insurgent`
- **Administration Note:** UN-sanctioned Rwandan Hutu armed group operating in eastern DRC — core security grievance cited by Kigali
- **Verified Fact Lead:** Verified Facts: Rwandan Hutu-dominated insurgent group operating in North Kivu (Rutshuru — Virunga forest sectors, Bwisha/Bwito, eastern Masisi) with historical roots among perpetrators of the 1994 genocide against the Tutsi in Rwanda. Continues localized clashes with M23/AFC/FRN forces in Rutshuru and Masisi.
- **Attributed Claim / Contested Boundary:** Claim vs. Fact: Kigali cites FDLR presence and alleged FARDC–FDLR battlefield collusion as the primary justification for Rwanda's border security posture; Kinshasa officially prohibits collaboration with FDLR while UN Group of Experts reports have documented localized tactical overlap with some pro-government units. RSI records both UN findings and official state denials distinctly.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-COD-005` · Allied Democratic Forces (ADF / ISIS-Central Africa Province) (`adf`)
- **SSR / R2 Bridge:** `/actors/adf/` ↔ `v1/actors/adf.json` · **ISO:** `COD` · **Band:** `adjacent_conflict_belt` · **Category:** `rebel_insurgent`
- **Administration Note:** UN/U.S.-sanctioned ISIS-affiliated Islamist insurgent group operating in northeastern DRC — distinct from the Kivu M23 conflict
- **Verified Fact Lead:** Verified Facts: Led by Emir Musa Baluku (UN and U.S. sanctioned). Operates across forested zones of northern North Kivu (Beni, Lubero fringes) and southern Ituri Province (Irumu, Mambasa), targeted continuously by the joint UPDF–FARDC Operation Shujaa offensive. Human Rights Watch (Dec 2, 2026) documented a late-2026 wave of ADF civilian killings in northeastern DRC that also disrupted local health/Ebola response operations.
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for exact remaining fighter numbers and external ISIS financial transfers.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-COD-006` · CODECO (Cooperative for the Development of the Congo) (`codeco`)
- **SSR / R2 Bridge:** `/actors/codeco/` ↔ `v1/actors/codeco.json` · **ISO:** `COD` · **Band:** `adjacent_conflict_belt` · **Category:** `communal_militia`
- **Administration Note:** Fragmented communal/ethnic militia network in Ituri Province — separate from M23 and ADF; attribute incidents to specific factions whenever known
- **Verified Fact Lead:** Verified Facts: Loosely aligned Lendu-community armed factions operating across Ituri Province (principally Djugu, Mahagi, and Irumu territories near Lake Albert and artisanal gold-mining zones). Engaged in protracted communal violence against Hema communities, rival Zaire self-defense militias, and FARDC/MONUSCO patrols, with deadly civilian massacres continuing in Djugu through late 2026 (documented by UN/AFP/wire reporting).
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for active manpower and internal faction ceasefire compliance.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-TZA-001` · Tanzania People's Defence Force (TPDF) (`tpdf-tanzania`)
- **SSR / R2 Bridge:** `/actors/tpdf-tanzania/` ↔ `v1/actors/tpdf-tanzania.json` · **ISO:** `TZA` · **Band:** `adjacent_conflict_belt` · **Category:** `state_military`
- **Administration Note:** United Republic of Tanzania, Dodoma / Dar es Salaam
- **Verified Fact Lead:** Verified Facts: Constitutional Commander-in-Chief is President Samia Suluhu Hassan; Chief of Defence Forces (CDF) is Gen. Jacob John Mkunda (appointed June 2022; verified via regional/defense reporting through 2025–2026). Key external/border security postures:
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for exact late-2026 troop totals in Mozambique and exact post-2025 SAMIDRC exit/residual status.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`3` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

## Part IV — Separate Cross-Check Entry (`JOR` — Tier 3 `extended_corridor`)

| Actor ID | Slug / SSR Route | R2 Static JSON | ISO | Type | Corridors | Archive A / B | Unverified Flags | SHA-256 (12) |
| :--- | :--- | :--- | :---: | :--- | :--- | :---: | :---: | :--- |
| `RSI-ACT-JOR-001` | [`jaf-jordan`](/actors/jaf-jordan/) | `v1/actors/jaf-jordan.json` | `JOR` | `state_military` | `RSI-COR-MAR-SUEZ`, `RSI-COR-ECON-SUBSEA` | 2 / 1 | 2 | `38688fc5226b` |

### `RSI-ACT-JOR-001` · Jordanian Armed Forces — Arab Army (`jaf-jordan`)
- **SSR / R2 Bridge:** `/actors/jaf-jordan/` ↔ `v1/actors/jaf-jordan.json` · **ISO:** `JOR` · **Band:** `extended_corridor` · **Category:** `state_military`
- **Administration Note:** Hashemite Kingdom of Jordan (Amman; Royal Jordanian Navy HQ at Aqaba)
- **Verified Fact Lead:** Verified Facts: Constitutional Supreme Commander is King Abdullah II bin Al-Hussein. Chairman of the Joint Chiefs of Staff is Major General Majdi Al-Harasais (also spelled Al-Harasis), appointed by Royal Decree of King Abdullah II effective September 2, 2026, succeeding retired Lieutenant General Yousef Huneiti (who served from July 2019 until September 2026; verified via Royal Hashemite Court kingabdullah.jo primary announcement and wire reporting). Naval operations are conducted by the Royal Jordanian Navy based at Aqaba, safeguarding Jordan's ~26 km Gulf of Aqaba coastline and Port of Aqaba approaches while participating in multinational maritime frameworks including the Combined Maritime Forces (CMF). Integrated air-defense units and the RJAF defend sovereign Jordanian airspace across the Levant–Gulf of Aqaba air corridor against unauthorized UAV and missile transits (including spillovers from regional escalations affecting Red Sea/Levant airspace in 2024–2026).
- **Attributed Claim / Contested Boundary:** Evidentiary Claim Boundary: single_source_unverified for specific 2026 air-defense interception tallies and exact Gulf of Aqaba maritime-security rules of engagement during Red Sea escalations.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable) (`2` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

## Part V — Tier 1 Maritime Operational Pointers (Indexed in Tier 3 `extended_corridor`)

| Actor ID | Slug / SSR Route | R2 Static JSON | ISO | Type | Corridors | Archive A / B | Unverified Flags | SHA-256 (12) |
| :--- | :--- | :--- | :---: | :--- | :--- | :---: | :---: | :--- |
| `RSI-ACT-GRC-001` | [`eunavfor-aspides`](/actors/eunavfor-aspides/) | `v1/actors/eunavfor-aspides.json` | `GRC` | `external_coalition` | `RSI-COR-MAR-SUEZ`, `RSI-COR-ECON-SUBSEA` | 3 / 2 | 1 | `4618d8034ce9` |
| `RSI-ACT-BHR-001` | [`cmf-bahrain`](/actors/cmf-bahrain/) | `v1/actors/cmf-bahrain.json` | `BHR` | `external_coalition` | `RSI-COR-MAR-SUEZ`, `RSI-COR-ECON-SUBSEA` | 4 / 2 | 1 | `9d1f4df7debd` |
| `RSI-ACT-USA-001` | [`centcom-us5thfleet`](/actors/centcom-us5thfleet/) | `v1/actors/centcom-us5thfleet.json` | `USA` | `external_coalition` | `RSI-COR-MAR-SUEZ`, `RSI-COR-ECON-SUBSEA` | 6 / 2 | 1 | `355037cb3f13` |

### `RSI-ACT-GRC-001` · EUNAVFOR Operation ASPIDES (`eunavfor-aspides`)
- **SSR / R2 Bridge:** `/actors/eunavfor-aspides/` ↔ `v1/actors/eunavfor-aspides.json` · **ISO:** `GRC` · **Band:** `extended_corridor` · **Category:** `external_coalition`
- **Administration Note:** EU Common Security and Defence Policy (CSDP) defensive naval mission; OHQ in Larissa, Greece; AOO in Red Sea, Bab el-Mandeb, Gulf of Aden & Arabian Sea
- **Verified Fact Lead:** Defensive EU naval operation launched Feb 2024 and extended through Feb 2027 (EEAS official). Provides close escort and defensive air/missile interception for commercial shipping across Red Sea, Bab el-Mandeb, and Gulf of Aden.
- **Attributed Claim / Contested Boundary:** No uncorroborated operational claims elevated to verified fact; daily warship disposition and strike damage claims require independent confirmation.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (live hull & rotational personnel count opaque: Exact real-time number of hull escorts deployed on station on any given day (operational security / national rotations).) (`1` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-BHR-001` · Combined Maritime Forces (CTF 150, 151, 152, 153 & 154) (`cmf-bahrain`)
- **SSR / R2 Bridge:** `/actors/cmf-bahrain/` ↔ `v1/actors/cmf-bahrain.json` · **ISO:** `BHR` · **Band:** `extended_corridor` · **Category:** `external_coalition`
- **Administration Note:** 47-nation voluntary maritime security coalition co-located with US 5th Fleet/NAVCENT
- **Verified Fact Lead:** Multinational naval partnership co-located with U.S. 5th Fleet in Bahrain. CTF 153 (est. Apr 2022) covers Red Sea, Bab el-Mandeb, and Gulf of Aden maritime security; CTF 151 covers counter-piracy in Gulf of Aden / Somali Basin.
- **Attributed Claim / Contested Boundary:** No uncorroborated operational claims elevated to verified fact; daily warship disposition and strike damage claims require independent confirmation.
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (live hull & rotational personnel count opaque: Exact current member-nation count (sources diverge between 34 and 47 nations depending on recent accessions — NEEDS DIRECT combinedmaritimeforces.com SNAPSHOT) and live ship count.) (`1` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)

### `RSI-ACT-USA-001` · U.S. Central Command & U.S. 5th Fleet (NAVCENT) (`centcom-us5thfleet`)
- **SSR / R2 Bridge:** `/actors/centcom-us5thfleet/` ↔ `v1/actors/centcom-us5thfleet.json` · **ISO:** `USA` · **Band:** `extended_corridor` · **Category:** `external_coalition`
- **Administration Note:** U.S. combatant command overseeing Red Sea, Arabian Sea, Gulf of Aden & Persian Gulf (NSA Bahrain HQ heavily damaged in 2026 Iranian strikes)
- **Verified Fact Lead:** U.S. combatant command & naval component (headquartered in Bahrain) leading regional maritime defense, Freedom of Navigation, and Operation Prosperity Guardian coordination across Bab el-Mandeb, Red Sea, and Gulf of Aden.
- **Attributed Claim / Contested Boundary:** Exact real-time carrier/destroyer disposition in the Red Sea and independent verification of claimed 2026 strike damage to NSA Bahrain facilities (UNVERIFIED / NEEDS PRIMARY SOURCE).
- **Strength & Gaps Status:** UNVERIFIED / NEEDS PRIMARY SOURCE (live hull & rotational personnel count opaque: Exact real-time carrier/destroyer disposition in the Red Sea and independent verification of claimed 2026 strike damage to NSA Bahrain facilities (UNVERIFIED / NEEDS PRIMARY SOURCE).) (`1` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)
