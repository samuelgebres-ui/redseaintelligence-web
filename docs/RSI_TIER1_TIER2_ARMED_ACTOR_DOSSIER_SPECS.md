# Red Sea Intelligence (`redseaintelligence.org`)
# Tier 1 + Tier 2 Armed Actor & Force Dossier Specifications (with JOR Cross-Check Entry)

**Document ID:** `RSI-SPEC-ACTORS-T1T2-2026-12`  
**Specification Version:** `1.4-draft` (aligned with `actor-profile.schema.json` v1.3 & `0003_v13_actors_corridors.sql`)  
**Data Verification Cutoff:** `2026-12-31T00:00:00Z`  
**Publisher:** Red Sea Intelligence (`https://redseaintelligence.org`) — Independent, Non-Partisan, 100% Lawful OSINT  
**Evidentiary Standard:** UN OHCHR / UC Berkeley *Berkeley Protocol on Digital Open Source Investigations* (2020)

---

## 0. Governance, Evidentiary & Compliance Mandate

### 0.1 Hard Institutional, Legal & Operational Firewalls
1. **Zero Institutional / Personal Firewall Leaks:** This specification is structurally divorced from all external policy institutes, sister organizations, excluded benchmark war maps, personal genealogy records, and private social-media archives. Every text span is audited against both `scripts/qa_firewall_audit.py` (14 locked signatures) and `v1.3.2-staging/workers/firewall.mjs` (19 extended launch-day signatures) with a mandatory **zero-hit threshold**.
2. **Zero ACLED Redistribution:** This specification contains **zero** ACLED event counts, fatality counts, actor-event extracts, derived ACLED spreadsheets, ACLED-sourced strength figures, or redistributed ACLED codebook tables. Actor classification uses Red Sea Intelligence's native `actor_type` ontology (`state_military`, `regional_state_force`, `rebel_insurgent`, `political_militia`, `communal_militia`, `external_coalition`) defined in `0003_v13_actors_corridors.sql`.
3. **Strict Separation of Claims vs. Verified Facts:**
   - **Verified Facts** are restricted to constitutional/statutory command structures, dated official decrees, UN Security Council resolutions, official government or multilateral advisories, and multi-source independently corroborated open-source observations.
   - **Attributed Claims (Uncorroborated / Contested)** record *what an actor, ministry, or single outlet stated* without elevating the underlying battlefield, casualty, control, or external-patron assertion to ground truth.
   - **`UNVERIFIED / NEEDS PRIMARY SOURCE`** is applied explicitly to all opaque active force headcounts, unverified mobilization estimates, unconfirmed weapons transfers or foreign-patron linkages denied by the named state, uncorroborated operational control claims, disputed merger hierarchies, and unverified revenue estimates.
4. **One-Somalia Cartographic & Sovereign Coding Rule (`ISO: SOM` ONLY):** Every federal, regional, de facto, insurgent, and multinational stabilization entity operating in Somalia is indexed strictly under sovereign code `SOM`. Sub-national authorities (Somaliland, Puntland, Jubaland, Southwest State, North Eastern State / formerly SSC-Khaatumo, Galmudug, Hirshabelle, Gedo local authorities) appear exclusively inside `Administration Note` and never as sovereign state codes or separate national boundaries.
5. **Primary-Band Disjoint Geographic Scope & Canonical Exclusion Rule:**
   - **Tier 1 — Red Sea Theater (`red_sea_theater_7`):** `EGY`, `SDN`, `ERI`, `DJI`, `SOM` (`ISO: SOM` only), `YEM`, `SAU`.
   - **Tier 2 Additions — Eritrean Region / Horn & Upper Nile Complex (`eritrean_region_11`):** `ETH`, `SSD`, `UGA`, `KEN` (combined with the 7 Tier 1 states via deduplicated rollup views to form the 11-state region).
   - **Separate Cross-Check Entry (`JOR` — Tier 3 `extended_corridor`):** Jordan is **strictly excluded** from `red_sea_theater_7` and `eritrean_region_11` despite its ~26 km Gulf of Aqaba coastline. It is included in Part III exclusively as an architectural cross-check entry for northern Red Sea / Gulf of Aqaba transmission vectors.
6. **Sanctions & Reporting-Area Honesty:** Publicly marking an entity as sanctioned in RSI feeds requires an exact reviewed identifier match (`imo_exact`, `icao24_exact`, `registration_exact`, or exact named UN/OFAC/EU list entry with dated snapshot). Historical reporting regions indicate where public reporting references an actor; they **never** establish present territorial control.
7. **Corridor Reference Integrity:** Corridor IDs (`RSI-COR-*`) are restricted strictly to the 25 canonical IDs in `data/v1.3/geo/corridors-all-25.geojson`; local tactical axes or maritime nodes outside the 25 canonical IDs are listed by geographic name without inventing synthetic IDs.

---

## 0.2 Master Roster Summary

| Scope Band | Sovereign ISO-3 | Master v1.3 Profiles | Supplementary / Cross-Check Entries | Total Specs |
| :--- | :--- | :---: | :---: | :---: |
| **Tier 1 (`red_sea_theater_7`)** | `EGY`, `SDN`, `ERI`, `DJI`, `SOM`, `YEM`, `SAU` | 24 | 3 supplementary (`SDN`, `SOM`, `YEM`) + 3 Tier-3 maritime pointers | **27 full + 3 pointers** |
| **Tier 2 Additions (`eritrean_region_11`)** | `ETH`, `SSD`, `UGA`, `KEN` | 21 | — *(GPDM noted inside `ETH` EPFAS/BPLM gaps)* | **21 full** |
| **Cross-Check Entry (Tier 3 `extended_corridor`)** | `JOR` *(Excluded from Tier 1 & Tier 2)* | 0 | 1 cross-check (`jaf-jordan`) | **1 full** |
| **Total Covered** | **12 Sovereign ISO-3 States (11 Tier 1+2 + JOR)** | **45** | **4 full + 3 maritime pointers** | **49 full specs** |

---

# PART I — TIER 1: RED SEA THEATER (`red_sea_theater_7`)

> **Included Sovereign ISO-3 States (7):** `EGY`, `SDN`, `ERI`, `DJI`, `SOM` *(ISO: SOM only)*, `YEM`, `SAU`.  
> **Canonical Exclusions:** `JOR` and `ISR` are strictly excluded from Tier 1 and routed to Tier 3 (`extended_corridor`).

---

## 1. Egypt (`EGY`)

### 1.1 `RSI-ACT-EGY-001` — Egyptian Armed Forces (`EAF`)
- **Canonical Name & Acronym:** Egyptian Armed Forces (`EAF`); primary service branches: Egyptian Army, Egyptian Navy (`EN`), Egyptian Air Force (`EAF` / Air Force), Egyptian Air Defense Forces (`EADF`), plus Border Guard Forces.
- **Category:** `state_military` (Sovereign ISO-3: `EGY`; Band: `red_sea_theater_7`).
- **Command & Control / Theater:**
  - *Verified Facts:* Constitutional Supreme Commander is President Abdel Fattah el-Sisi. Minister of Defense and Military Production is Gen. Abdel Mageed Saqr; Chief of Staff of the Armed Forces is Lt. Gen. Ahmed Khalifa (confirmed via official Egyptian Ministry of Defense / state media and 2026 bilateral defense meetings, including Cairo consultations with Somalia's army chief). Institutional command separates the Presidency, Supreme Council of the Armed Forces (SCAF), Ministry of Defense, and General Staff. Primary Red Sea maritime theater is assigned to the Egyptian Navy Southern Fleet, anchored at Berenice Military Base and Safaga Naval Base; land/border theaters include Suez Canal security zones, Sinai, and the Southern Military Zone bordering Sudan.
  - *External Deployments & Alignments (Claim vs. Fact):* Verified Facts: Egypt and Somalia upgraded bilateral defense ties in 2024–2026, and Egypt formally pledged troop contributions to the African Union Support and Stabilization Mission in Somalia (`AUSSOM`). Attributed Claims / Unverified: Specific regional press reports citing ~1,100 Egyptian troops, armored personnel carriers, and helicopters deployed bilaterally to sites north of Mogadishu (Ceelcade/Cisiley) remain **UNVERIFIED / NEEDS PRIMARY SOURCE** (requires official Egyptian MoD deployment manifest or independent satellite/imagery confirmation).
- **Documented Capabilities:**
  - *Verified Facts:* Multi-domain conventional armed forces operating modern naval surface combatants and amphibious vessels (including Mistral-class LHDs, FREMM/MEKO A-200 frigates, Gowind corvettes, and Type 209 submarines distributed across Northern and Southern Fleets), multi-role combat aviation (Rafale, F-16, MiG-29M), layered integrated air defense, and mechanized land divisions. Operates major dual-use Red Sea naval/air infrastructure at Berenice Military Base (commissioned 2020) and Safaga.
  - *Force Strength & Readiness:* Exact current active-duty headcount, Southern Fleet hull allocation at any given date, and reserve mobilization readiness are **UNVERIFIED / NEEDS PRIMARY SOURCE** (Egypt does not publish audited unit-by-unit active ORBAT rosters).
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MAR-SUEZ` (Suez Canal – Red Sea – Bab el-Mandeb Maritime Trade Trunk), `RSI-COR-ECON-SUMED` (Egypt SUMED Crude Oil Pipeline: Ain Sokhna – Sidi Kerir), `RSI-COR-ECON-SUBSEA` (Red Sea & Bab el-Mandeb Subsea Fiber-Optic Funnel — Suez/Zafarana terrestrial cable crossings), `RSI-COR-MIL-PZU-KRT` (Sudan northern border interface).
  - *Key Chokepoints & Nodes:* Suez Canal (Port Said to Port Tewfik/Suez), Gulf of Suez, Strait of Tiran (northern Red Sea egress), Sokhna Port, Safaga, Berenice Military Base, Egypt–Sudan border crossings (Arqin / Qustul).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for constitutional leadership, Southern Fleet basing at Berenice/Safaga, and Egypt–Somalia defense agreement; `single_source_unverified` for specific bilateral troop totals in Somalia and operational border postures along Sudan.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Current exact Southern Fleet order of battle and active warship patrol cadence in the Red Sea; (2) exact scale, basing coordinates, and legal mandate separation between bilateral Egyptian deployments in Somalia vs. UNSC-authorized AUSSOM contingent status; (3) audited active personnel headcount.
  - *Sanctions & Legal:* No exact entity-level UNSC/OFAC/EU sanctions designation applied to EAF in this edition; no inference of clearance beyond reviewed exact identifiers.

---

## 2. Sudan (`SDN`)

### 2.1 `RSI-ACT-SDN-001` — Sudanese Armed Forces (`SAF`)
- **Canonical Name & Acronym:** Sudanese Armed Forces (`SAF`); branches: Land Forces, Sudanese Air Force, Sudanese Navy (Port Sudan / Flamingo Bay), Military Intelligence, and SAF-coordinated Popular Resistance / auxiliary formations (tracked distinctly from regular units).
- **Category:** `state_military` (Sovereign ISO-3: `SDN`; Band: `red_sea_theater_7`).
- **Command & Control / Theater:**
  - *Verified Facts:* Commander-in-Chief is Gen. Abdel Fattah al-Burhan, who concurrently serves as Chairman of the Transitional Sovereignty Council (institutional note: separate the political Sovereignty Council office from the SAF General Command). Since the outbreak of full-scale war in April 2023, Port Sudan (Red Sea State) has functioned as the de facto administrative seat and primary logistics hub for SAF-aligned authorities. Active reporting regions span Red Sea State, River Nile State, Northern State, Kassala, Gedaref, Sennar, Blue Nile (Ed Damazin / Roseires environs), Khartoum/Omdurman, Gezira, and contested Kordofan frontlines.
  - *Alignments (Claim vs. Fact):* Verified Facts: SAF operates in tactical coordination with the Darfur Joint Force (`RSI-ACT-SDN-003`), Sudan Shield Forces (`sdn-shield`), and the Malik Agar faction of SPLM-N (`RSI-ACT-SDN-004`). Attributed Claims / Unverified: Bilateral external military assistance, drone procurement, and airlift flows attributed by press or belligerent statements to third-party states (e.g., Egypt, Iran, Turkey, or Russia) require independent serial-number, satellite, or official confirmation and are marked **UNVERIFIED / NEEDS PRIMARY SOURCE** unless independently corroborated per event.
- **Documented Capabilities:**
  - *Verified Facts:* Regular infantry and mechanized formations, artillery, fixed-wing combat and transport aviation (operating from Wadi Seidna, Port Sudan, and northern/eastern airfields), armed UAVs documented in open-source conflict reporting, and limited coastal naval patrol assets based at Port Sudan.
  - *Force Strength & Operational Inventory:* Pre-war personnel figures are obsolete due to wartime attrition, defections, and mobilization of Popular Resistance volunteers; current active combat strength, serviceable aircraft numbers, and exact ammunition stocks are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-PZU-KRT` (Port Sudan – Atbara – Shendi – Khartoum Lifeline), `RSI-COR-MIL-NILE-BLUE` (Khartoum – Gezira – Sennar – Blue Nile – Roseires Corridor), `RSI-COR-ECON-SSD-PIPE` (South Sudan – Port Sudan Crude Oil Export Pipelines), `RSI-COR-MAR-SUEZ` (Red Sea maritime access), `RSI-COR-ECON-SUBSEA` (Port Sudan subsea cable landings).
  - *Key Chokepoints & Nodes:* Port Sudan (commercial/naval port & Bashayer Oil Terminal), Suakin, Atbara rail/road junction, Wadi Seidna airbase, Roseires Dam (Blue Nile hydroelectric/water node — reported at severe risk from nearby fighting and drone activity in late 2026), Kassala–Eritrea border corridor.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for SAF command under Gen. al-Burhan, Port Sudan de facto hub status, and SAF–RSF multi-front war; `authenticated_claim_uncorroborated` for belligerent territorial capture claims and reciprocal casualty boasts (`military_losses_note: unverified_excluded`).
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active troop strength and command integration of Popular Resistance and Islamist-linked brigades (e.g., Al-Baraa bin Malik Brigade) within formal SAF hierarchy; (2) exact operational serviceability of Sudanese Air Force airframes and UAV supply provenance; (3) real-time frontline control lines in Kordofan and Blue Nile (reporting areas do not establish present control).
  - *Sanctions & Legal:* Subject to UNSC Resolution 1591 Darfur arms embargo monitoring (UN Panel of Experts); exact-identifier snapshot (`list_snapshot_utc: 2026-12-31T00:00:00Z`) returned `no_verified_match` for SAF as an institutional entity on UNSC Consolidated and U.S. OFAC SDN lists (bilateral E.O. 14098 designations target specific commanders and affiliated defense-industry companies such as Defense Industries System).

### 2.2 `RSI-ACT-SDN-002` — Rapid Support Forces (`RSF`)
- **Canonical Name & Acronym:** Rapid Support Forces (`RSF`).
- **Category:** `rebel_insurgent` *(RSI native classification reflecting armed belligerency against the internationally recognized state military since April 2023; note statutory origin under Sudan's 2017 RSF Act as a state paramilitary force prior to September 2023 dissolution decree by SAF leadership)* (Sovereign ISO-3: `SDN`; Band: `red_sea_theater_7`).
- **Command & Control / Theater:**
  - *Verified Facts:* Commanded by Lt. Gen. Mohamed Hamdan Dagalo ("Hemedti") with Deputy Commander Abdel Rahim Hamdan Dagalo (named directly in UN Panel of Experts and UN Fact-Finding Mission reporting). Following an 18-month siege, RSF captured El Fasher (North Darfur capital) on October 26, 2025, as documented by UN reporting and multiple independent wires. Historical reporting regions span all five Darfur states, West and South Kordofan, and late-2026 contested areas in Blue Nile State. Note: Political offices in parallel RSF-linked governance structures carry dates distinct from the military chain of command.
  - *Alignments & External Backing (Claim vs. Fact):* Verified Facts: UN Panel of Experts assisting the Sudan Sanctions Committee (UNSCR 1591) has scrutinized external logistical and arms supply lines across western border corridors; independent reporting documents tactical alignment or parallel operations with SPLM-N (Al-Hilu) in select southeastern/Kordofan areas. Attributed Claims / Contested: Khartoum allegations and press/NGO reports accusing the UAE of weapons transfers, regional airlifts, or recruiting foreign mercenaries (e.g., Colombian fighters) via camps near Ethiopia or Chad/Libya are officially denied by the UAE; absent event-specific primary serial/imagery/UN Panel corroboration, specific transfers and mercenary counts remain **ATTRIBUTED CLAIMS / UNVERIFIED — NEEDS PRIMARY SOURCE**.
- **Documented Capabilities:**
  - *Verified Facts:* Highly mobile motorized raiding formations (armed technical pickups, MRAPs, light armor), heavy machine guns, mortars, artillery, MANPADS/air-defense systems, and long-range/tactical strike UAVs documented in open-source reporting (including attacks on urban/infrastructure targets). Demonstrated sustained siege warfare capability (El Fasher, 2024–2025).
  - *Force Strength & Financing:* Open-source estimates of fighter numbers (including tribal auxiliaries) vary widely and cannot be independently audited; current strength and gold-trade revenue totals are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-CHAD-DARFUR` (Southern Libya → Chad → Darfur Resupply Belt), `RSI-COR-ECON-TRANSSAHARA` (Trans-Saharan gold/trade/smuggling corridors), `RSI-COR-MIL-NILE-BLUE` (Blue Nile – Roseires corridor), `RSI-COR-ECON-SSD-PIPE` (crosses contested Kordofan/White Nile zones).
  - *Key Chokepoints & Nodes:* Nyala airfield, El Fasher, Al-Nahud / West Kordofan highway junctions, Chad–Darfur border crossings (Adré / Tine), Libya–Sudan desert tri-border (Kufra/Uweinat approaches), Kurmuk / Geissan / Blue Nile–Ethiopia border approaches.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for RSF leadership, October 26, 2025 capture of El Fasher, and UN Fact-Finding Mission / UN Panel of Experts findings documenting ethnically targeted atrocities bearing "hallmarks of genocide" in El Fasher; `contested_or_disproven` / `authenticated_claim_uncorroborated` for contested external state sponsorship details and belligerent battlefield tallies.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Active combatant strength separating core RSF units from tribal militias and reported foreign contractors; (2) exact operational command cohesion between RSF and SPLM-N (Al-Hilu) in Blue Nile/Kordofan; (3) confirmed provenance of long-range strike UAVs and air-defense systems.
  - *Sanctions & Legal:* Senior RSF commanders (including Abdel Rahim Hamdan Dagalo and Mohamed Hamdan Dagalo) and affiliated commercial entities have been subjected to targeted bilateral sanctions (U.S. OFAC / EU / UK) and UNSCR 1591 scrutiny; UN Fact-Finding Mission and ICC Darfur jurisdiction proceedings remain active. Exact list-entry IDs must be verified against live dated OFAC/UN/EU snapshots prior to public entity badge display.

### 2.3 `RSI-ACT-SDN-003` — Darfur Joint Force of Armed Struggle Movements (`DJF` / Joint Force)
- **Canonical Name & Acronym:** Darfur Joint Force of Armed Struggle Movements (`DJF`; commonly referred to as the Joint Force).
- **Category:** `political_militia` (Sovereign ISO-3: `SDN`; Band: `red_sea_theater_7`).
- **Command & Control / Theater:**
  - *Verified Facts:* Coalition of Juba Peace Agreement (2020) signatory Darfur armed movements—principally the Sudan Liberation Movement–Minni Minnawi (`SLM-MM`) led by Darfur Governor Minni Arko Minnawi and the Justice and Equality Movement (`JEM`) led by Finance Minister Jibril Ibrahim, alongside smaller signatory factions—which ended neutrality in late 2023/2024 to fight alongside SAF against RSF. Reporting areas include North Darfur (western borderlands and El Fasher theater prior to and following its Oct 2025 fall) and Kordofan frontlines.
  - *Editorial Rule:* Record which specific constituent movement (`SLM-MM`, `JEM`, etc.) issued any statement; never sum constituent movement estimates on top of umbrella totals.
- **Documented Capabilities:**
  - *Verified Facts:* Desert-mobile light infantry, armed technical vehicles, anti-armor weapons, and local-terrain reconnaissance capabilities across Darfur and Kordofan.
  - *Force Strength:* Total active strength across constituent movements is **UNVERIFIED / NEEDS PRIMARY SOURCE** (post-El Fasher attrition and reconstitution figures are unverified).
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-CHAD-DARFUR`, `RSI-COR-SOC-UNHCR` (Darfur–Chad displacement routes).
  - *Key Chokepoints & Nodes:* North Darfur–Chad border crossings (Tine corridor), El Fasher approaches, North/West Kordofan desert highways.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for coalition principals (`SLM-MM`, `JEM`) and operational alignment with SAF; `single_source_unverified` for specific clash claims and constituent brigade locations.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified post-Oct 2025 force strength and cohesion across signatory factions; (2) exact operational subordination vs. autonomy relative to SAF field commands; (3) independent verification of claimed counter-attacks in West Kordofan and North Darfur.

### 2.4 `RSI-ACT-SDN-004` — Sudan People's Liberation Movement–North (`SPLM-N` — Al-Hilu & Agar Factions)
- **Canonical Name & Acronym:** Sudan People's Liberation Movement–North (`SPLM-N`), encompassing two **strictly distinct** factions: `SPLM-N (Al-Hilu)` (armed wing: `SPLA-N`) and `SPLM-N (Agar)` (Juba Peace Agreement signatory faction; tracked separately in constellation v3 as `sdn-splm-agar`).
- **Category:** `rebel_insurgent` *(for SPLM-N Al-Hilu; note SPLM-N Agar operates as a SAF-aligned political/paramilitary faction inside the Port Sudan administration)* (Sovereign ISO-3: `SDN`; Band: `red_sea_theater_7`).
- **Command & Control / Theater:**
  - *Verified Facts:* Split in 2017 into rival factions that **must never be merged analytically**:
    1. **SPLM-N (Al-Hilu):** Led by Chairman Abdelaziz al-Hilu; exercises long-standing de facto administrative and military control over parts of the Nuba Mountains (Kauda, South Kordofan) and parts of Blue Nile State.
    2. **SPLM-N (Agar):** Led by Malik Agar, who serves as Deputy Chairman of the SAF-led Transitional Sovereignty Council in Port Sudan.
  - *Alignments (Claim vs. Fact):* Verified Facts: Malik Agar's faction is formally aligned with the Port Sudan government/SAF. Attributed Claims / Developing Alignment: Late-2025/2026 reporting indicates localized tactical coordination or parallel operations between SPLM-N (Al-Hilu) and RSF in parts of South Kordofan and Blue Nile, alongside internal/humanitarian friction around Kauda; exact terms of any operational command pact between Al-Hilu and RSF remain **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Documented Capabilities:**
  - *Verified Facts:* Established mountain/rural guerrilla and positional infantry formations (`SPLA-N`), mortars, light artillery, captured armored vehicles, and hardened territorial defense networks in the Nuba Mountains.
  - *Force Strength:* Faction strength figures cannot be combined and remain **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-NILE-BLUE`, `RSI-COR-ECON-SSD-PIPE` (proximity to South Sudan border transit routes).
  - *Key Chokepoints & Nodes:* Kauda (South Kordofan), Heiban, Dilling–Kadugli road corridor, southern Blue Nile borderlands (Kurmuk / Yabus approaches bordering Ethiopia and South Sudan).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for 2017 split, Abdelaziz al-Hilu and Malik Agar leadership, and Nuba Mountains stronghold; `single_source_unverified` for exact scope of Al-Hilu–RSF operational coordination in Blue Nile.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Independent corroboration of command-and-control links between SPLM-N (Al-Hilu) and RSF; (2) separate verified combatant counts for Al-Hilu vs. Agar wings; (3) humanitarian access status across Kauda/South Kordofan.

### 2.5 `[SUPPLEMENTARY / NO v1.3 MASTER ID]` — Sudan Shield Forces (`SSF`; Constellation ID: `sdn-shield`)
- **Canonical Name & Acronym:** Sudan Shield Forces (`SSF` / *Quwat Dera al-Sudan*).
- **Category:** `political_militia` (Sovereign ISO-3: `SDN`; Band: `red_sea_theater_7`).
- **Command & Control / Theater:**
  - *Verified Facts:* Eastern/central Sudan armed formation founded and led by Abu Aqla Keikel (former RSF commander in Gezira who defected to SAF in October 2024). Operates alongside SAF on central and eastern fronts (Butana plains, Gezira, Sennar, and Blue Nile peripheries).
  - *Claim vs. Fact:* Statements issued by SSF regarding independent territorial seizures or SAF integration status represent actor claims unless corroborated by SAF directives and independent field reporting.
- **Documented Capabilities:**
  - *Verified Facts:* Mobile light-infantry and technical-mounted militia units operating in rural/agricultural plains.
  - *Force Strength & Heavy Equipment:* Active headcount and heavy weaponry inventory are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-NILE-BLUE`, `RSI-COR-MIL-PZU-KRT` (eastern flank approaches).
  - *Key Chokepoints & Nodes:* Butana plain, Wad Madani / Gezira road networks, Gedaref–Sennar agricultural belt.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for existence, leadership by Abu Aqla Keikel, October 2024 realignment to SAF, and Gezira/Butana theater activity; `single_source_unverified` for current unit size and formal legal subordination to SAF.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified fighter strength; (2) formal status of accountability/sanctions screening following documented abuses during 2023–2024 Gezira fighting; (3) formal assignment of a canonical `RSI-ACT-SDN-005` ID if promoted to master v1.4 register.

---

## 3. Eritrea (`ERI`)

### 3.1 `RSI-ACT-ERI-001` — Eritrean Defense Forces (`EDF`)
- **Canonical Name & Acronym:** Eritrean Defense Forces (`EDF`); service components: Eritrean Ground Forces, Eritrean Air Force, Eritrean Navy.
- **Category:** `state_military` (Sovereign ISO-3: `ERI`; Band: `red_sea_theater_7`).
- **Command & Control / Theater:**
  - *Verified Facts:* Supreme Commander-in-Chief is President Isaias Afwerki. Chief of General Staff of the EDF is Gen. Filipos Woldeyohannes (appointed March 2014; designated under U.S. Global Magnitsky sanctions on August 23, 2021, per U.S. Department of State / Treasury primary records). Historical former Defense Minister Sebhat Ephrem transitioned out of the Defense portfolio in 2013; note that Eritrea has operated without a publicly announced active Minister of Defense replacement since that period — do **not** conflate the Presidency, General Staff, Ministry of Defense administrative office, and National Service administration. Primary theater covers Eritrea's sovereign borders (southern frontier with Ethiopia, western frontier with Sudan, southeastern frontier with Djibouti), the Red Sea littoral (Massawa, Assab), and the Dahlak Archipelago.
  - *Alignments & Frontier Posture (Claim vs. Fact):* Verified Facts: Relations between Asmara and Addis Ababa deteriorated sharply post-2023 following Ethiopia's maritime-access rhetoric and the 2025–2026 northern Ethiopia crisis. Attributed Claims / Contested: Ethiopian federal allegations and think-tank/press reports attributing EDF cross-border coordination with TDF/TPLF or specific late-2026 deployments at Badme and along the Bure–Assab highway are officially denied or unconfirmed by Asmara; absent independently dated high-resolution satellite imagery + multi-source ground confirmation per site, specific tactical movements and alignments remain **ATTRIBUTED CLAIMS / UNVERIFIED — NEEDS PRIMARY SOURCE**.
- **Documented Capabilities:**
  - *Verified Facts:* Infantry-heavy, conscription-sustained conventional land force structured around operational zones/corps and mechanized/artillery divisions; operates Soviet/Russian-origin armor and artillery (T-55/T-62, towed/self-propelled artillery, BM-21 multiple rocket launchers), legacy fixed-wing combat/training aircraft (MiG-29/Su-27 airframes — current serviceability opaque), and small coastal patrol/fast-attack naval craft at Massawa and Assab.
  - *Force Strength:* **UNVERIFIED / NEEDS PRIMARY SOURCE.** Eritrea publishes zero official defense budgets, personnel figures, or unit ORBATs. Crucially, National Service enrollment (which includes civil/construction cadres) is **not** a measure of active combat strength and must never be cited as verified active military headcount.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-BADME` (Mereb / Badme – Zalambessa – Irob Border Axis), `RSI-COR-MIL-ASSAB-BURE` (Bure – Assab Highway & Danakil Desert Corridor), `RSI-COR-MAR-SUEZ` (Red Sea Maritime Trunk — ~1,150 km coastline including Dahlak Archipelago and northern Bab el-Mandeb approaches).
  - *Key Chokepoints & Nodes:* Port of Massawa, Port of Assab & Assab Airfield, Dahlak Archipelago, Mereb–Badme–Zalambessa frontier, Bure border crossing, Teseney (Sudan border), Ras Doumeira (Djibouti border).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for supreme command (Isaias Afwerki), Chief of General Staff (Gen. Filipos Woldeyohannes), and August 2021 U.S. Global Magnitsky sanctions designation of Gen. Filipos Woldeyohannes; `single_source_unverified` / `contested_or_disproven` for unconfirmed 2026 cross-border troop deployments and active air/naval readiness.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Official or independently verifiable active combat force strength and mobilization scale; (2) current airworthiness/serviceability of Eritrean Air Force aircraft and Eritrean Navy patrol vessels; (3) independent satellite/multi-source verification of 2026 fortification or troop deployments along the Badme and Bure–Assab axes; (4) verified current status of foreign defense partnerships (e.g., Russia/China naval port calls vs. permanent basing — no verified permanent foreign military base is established on Eritrean territory as of Dec 2026).
  - *Sanctions & Legal:* Gen. Filipos Woldeyohannes is listed under U.S. Global Magnitsky sanctions (Aug 23, 2021) and the EDF as an entity was designated by U.S. OFAC (Nov 12, 2021, E.O. 14046); exact active SDN entry verification requires a dated `list_snapshot_utc` pull from OFAC/EU registries.

---

## 4. Djibouti (`DJI`)

### 4.1 `RSI-ACT-DJI-001` — Djiboutian Armed Forces (`FAD`)
- **Canonical Name & Acronym:** Djiboutian Armed Forces (`FAD` / *Forces Armées Djiboutiennes*); distinct institutional components: Djiboutian National Army, Djiboutian Air Force, Djiboutian Navy, and Republican Guard — **strictly differentiated** from the Djiboutian Coast Guard (*Garde-Côtes Djiboutienne*, civilian/ministry maritime agency) and National Gendarmerie, as well as visiting foreign contingents.
- **Category:** `state_military` (Sovereign ISO-3: `DJI`; Band: `red_sea_theater_7`).
- **Command & Control / Theater:**
  - *Verified Facts:* Constitutional Commander-in-Chief is President Ismail Omar Guelleh; Chief of General Staff of the FAD is Lt. Gen. Zakaria Cheikh Ibrahim (verified via Janes, U.S. AFRICOM, and official Djiboutian/multinational exercise reporting through 2025–2026). FAD manages sovereign territorial defense, border security (Eritrea/Ethiopia/Somalia frontiers), interoperability exercises with hosted foreign forces (including upgraded Maryama Regional Peacekeeping Centre near Wea), and Djibouti's national contingent contributing to `AUSSOM` in Somalia (historically Sector 4 / Hiiraan).
  - *Deduplication Rule:* Do not double-count Djibouti's national AUSSOM contingent under both `FAD` and `AUSSOM` (`RSI-ACT-SOM-009`).
- **Documented Capabilities:**
  - *Verified Facts:* Light mechanized and motorized infantry, armored reconnaissance vehicles, coastal patrol vessels (Navy and separate Coast Guard), light utility/transport aviation, and peacekeeping training infrastructure. Routinely conducts bilateral and multinational tactical exercises with U.S., French, Chinese, and partner forces.
  - *Force Strength:* Exact current active-duty personnel headcount across Army, Navy, Air Force, Republican Guard, and Gendarmerie is **UNVERIFIED / NEEDS PRIMARY SOURCE** (open-source estimates vary and no official 2026 audited Djiboutian defense white paper is publicly accessible).
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MAR-SUEZ` (Bab el-Mandeb western shore), `RSI-COR-ECON-DJI` (Addis Ababa – Djibouti Railway & Highway Corridor), `RSI-COR-ECON-SUBSEA` (major Red Sea–Indian Ocean subsea fiber-optic cable landing hub).
  - *Key Chokepoints & Nodes:* Bab el-Mandeb Strait (Ras Siyyan / Seven Brothers islands), Port of Djibouti & Doraleh Container/Multipurpose Terminal, Ambouli International Airport, Galafi and Dewele border crossings (Ethiopia), Loyada crossing (Somalia), Ras Doumeira (Eritrea border).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for command under President Guelleh and Lt. Gen. Zakaria Cheikh Ibrahim, Maryama training center upgrades, and multinational host-nation exercises; `single_source_unverified` for exact active headcount and current AUSSOM Sector 4 troop rotation totals.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Official 2026 FAD personnel strength by branch; (2) exact current deployed strength of the Djiboutian contingent in AUSSOM following UNSCR 2847 (Dec 2026); (3) exact operational demarcation between Djiboutian Navy and Djiboutian Coast Guard hulls.

### 4.2 `RSI-ACT-DJI-002` — Djibouti Foreign Military Base Cluster (Non-Unified Multi-National Basing Presences)
- **Canonical Name & Acronym:** Djibouti Foreign Military Base Cluster — **explicitly non-unified index grouping** separately commanded sovereign installations: U.S. (`Camp Lemonnier` / `CJTF-HOA` & `Chabelley Airfield`), China (`PLA Support Base in Djibouti`), France (`FFDj` / `Base Aérienne 188`), Japan (`JSDF` Base at Ambouli), and Italy (`BMIS` — *Base Militare Italiana di Supporto*, Loyada).
- **Category:** `external_coalition` *(analytical index container only — host-nation basing agreements do NOT create a unified command, alliance, or shared rules of engagement)* (Sovereign ISO-3: `DJI`; Band: `red_sea_theater_7`).
- **Command & Control / Theater:**
  - *Verified Facts:* Each installation reports strictly to its own national chain of command under separate bilateral Status of Forces / basing agreements with the Republic of Djibouti:
    - **United States:** Camp Lemonnier (U.S. Navy installation hosting Combined Joint Task Force – Horn of Africa / `CJTF-HOA`, under `USAFRICOM`) and Chabelley Airfield (RPA/UAV & aviation operations).
    - **People's Republic of China:** PLA Support Base in Djibouti (adjacent to Doraleh Multipurpose Port; China's first overseas military base, operational since 2017; subject to CSIS satellite-imagery documented infrastructure/pier/ISR upgrades).
    - **France:** *Forces Françaises stationnées à Djibouti* (`FFDj`), including Base Aérienne 188, operating under the bilateral France–Djibouti defense cooperation treaty.
    - **Japan:** Japan Self-Defense Forces (`JSDF`) Djibouti Facility adjacent to Ambouli Airport (anti-piracy maritime patrol and NEO support).
    - **Italy:** *Base Militare Italiana di Supporto* (`BMIS`, Loyada — supporting EUNAVFOR and bilateral Horn training missions).
  - *Strict Separation Rule:* Never attribute actions, airstrikes, or ISR missions of one resident nation to another or to the host government of Djibouti without direct primary confirmation.
- **Documented Capabilities:**
  - *Verified Facts:* Fixed-wing tactical/airlift/ISR aviation aprons (Ambouli/BA 188, Chabelley), deep-water naval berth capable of accommodating large PLAN amphibious/support vessels at the PLA Support Base pier, rapid-reaction / maritime patrol aircraft (U.S., French, Japanese), and regional logistics/medical hubs.
  - *Personnel Headcounts & Sensitive Capabilities:* Exact real-time rotating personnel headcounts across all five bases and classified ISR/electronic-warfare capabilities (including specific operational functions of reported 2026 PLA ISR/comms upgrades) are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MAR-SUEZ` (Bab el-Mandeb chokepoint), `RSI-COR-ECON-DJI`, `RSI-COR-ECON-SUBSEA`.
  - *Key Chokepoints & Nodes:* Bab el-Mandeb Strait, Port of Doraleh, Ambouli Airfield complex, Chabelley Airfield, Gulf of Tadjoura.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for existence, national chains of command, and physical basing locations of all five foreign installations; `technical_telemetry` (CSIS commercial imagery) for structural upgrades at the PLA base, while operational intent remains analytical assessment rather than confirmed fact.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Current exact deployed personnel numbers per country as of Dec 2026; (2) treaty lease terms/restrictions on kinetic launch authorities from Djiboutian soil for Red Sea/Yemen contingencies; (3) status of unverified reports regarding prospective additional foreign basing requests.

---

## 5. Somalia (`SOM` — STRICT ONE-SOMALIA RULE: `ISO: SOM` ONLY)

> **Mandatory RSI Cartographic & Coding Covenant:** All Somali federal, regional, de facto, insurgent, and AU stabilization actors below are indexed strictly under sovereign code **`SOM`**. Regional administrations appear solely in `Administration Note`.

### 5.1 `RSI-ACT-SOM-001` — Somali National Army (`SNA`)
- **Canonical Name & Acronym:** Somali National Army (`SNA`); specialized/partner-trained components include the U.S.-trained `Danab` Brigade, Turkish-trained `Gorgor` infantry units, and Eritrean-trained troops (training provenance does **not** establish external operational command). Community-mobilized `Ma'awisley` (*Macawisley*) clan militias are tracked as distinct auxiliary actors rather than regular SNA brigades.
- **Category:** `state_military` (Sovereign ISO-3: `SOM`; Band: `red_sea_theater_7`; `Administration Note`: Federal Government of Somalia, Mogadishu).
- **Command & Control / Theater:**
  - *Verified Facts:* Constitutional Commander-in-Chief is President Hassan Sheikh Mohamud. Minister of Defence is **Saadaq Omar Mohamed Hassan ("Saadaq Joon")**, appointed in late November 2026 replacing Ahmed Moallim Fiqi; Chief of Defence Forces / SNA Commander is **Brig. Gen. Ibrahim Mohamed Mohamud**, who assumed command in early 2026 succeeding Maj. Gen. Odowaa Yusuf Raage. Operational reporting areas center on Banadir (Mogadishu), Lower and Middle Shabelle, Hiiraan, Galgaduud, and federal deployments in Bay (including contested Baidoa security zones).
  - *Federal–State Friction:* Verified 2025–2026 constitutional and electoral disputes severely strained command coordination between the FGS/SNA and Federal Member State forces in Puntland, Jubaland, and Southwest State.
- **Documented Capabilities:**
  - *Verified Facts:* Light infantry brigades, partner-trained quick-reaction/commando battalions (`Danab`, `Gorgor`), armored personnel carriers/MRAPs, technicals, mortars, and growing reliance on partner-provided ISR and close air support (U.S. AFRICOM, Turkey, AUSSOM aviation) during counter-Al-Shabaab campaigns.
  - *Force Strength:* Official biometric payroll vs. deployable combat-effective headcount is disputed and opaque; exact current active strength is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-OGADEN` (Juba – Shabelle – Ogaden axis), `RSI-COR-MAR-SUEZ` (Gulf of Aden / Indian Ocean littoral approaches), `RSI-COR-ECON-SUBSEA` (Mogadishu cable landing).
  - *Key Chokepoints & Nodes:* Port of Mogadishu, Aden Adde International Airport, Baledogle (`Bali Doogle`) Airfield, Mogadishu–Afgooye–Baidoa supply highway (including Buurhakaba corridor), Shabelle river crossings.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for late-2026 defense leadership changes (Saadaq Joon, Brig. Gen. Ibrahim Mohamed Mohamud), SNA–Danab–Gorgor structures, and ongoing AUSSOM security handover pressures; `authenticated_claim_uncorroborated` for FGS battlefield casualty and clearance claims.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Audited deployable combat strength of SNA vs. nominal payroll; (2) exact operational readiness to absorb 21 AUSSOM forward operating bases slated for handover by Dec 31, 2027 under UNSCR 2847; (3) exact command-and-control status of federal units deployed in Bay/Baidoa and Gedo.

### 5.2 `RSI-ACT-SOM-002` — Harakat al-Shabaab al-Mujahideen (`Al-Shabaab` / `HSM` / `AS`)
- **Canonical Name & Acronym:** Harakat al-Shabaab al-Mujahideen (`Al-Shabaab`, `HSM`, `AS`).
- **Category:** `rebel_insurgent` (Sovereign ISO-3: `SOM`; Band: `red_sea_theater_7`; `Administration Note`: Al-Qaeda-affiliated insurgent organization exercising de facto shadow administration in parts of rural southern and central Somalia under `ISO: SOM`).
- **Command & Control / Theater:**
  - *Verified Facts:* Affiliated with Al-Qaeda since 2012; Emir is Ahmed Diriye (Abu Ubaidah — long-standing confirmed leader, though periodic health/succession rumors circulate without independent confirmation). Maintains structured internal organs including military wing (*Jabha*), intelligence/internal security apparatus (*Amniyat*), shadow judicial courts, and taxation bureau (*Zakawaat*). Primary historical reporting regions span Middle and Lower Juba (including Jilib), Lower and Middle Shabelle, Bay, Bakool, Hiiraan, Galgaduud, and cross-border raiding zones into northeastern/coastal Kenya (Lamu/Boni Forest, Mandera, Garissa, Wajir).
  - *Attribution Rule:* Resolve attack responsibility claims strictly to the originating official Al-Shabaab media statement; count derivative outlet reprints only once.
- **Documented Capabilities:**
  - *Verified Facts:* Resilient rural guerrilla and mobile infantry formations capable of coordinated multi-vehicle complex assaults on FOBs, widespread VBIED/PBIED/IED fabrication and emplacement, mortar/rocket fire, intelligence penetration (*Amniyat*), and shadow taxation across commercial transport and urban business networks.
  - *Force Strength & Revenue:* Active combatant totals and annual shadow-taxation revenue figures cited by analysts vary widely and lack audited primary ledgers; both are marked **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-OGADEN`, `RSI-COR-ECON-LAPSSET` (Kenya–Somalia border/Lamu vulnerability).
  - *Key Chokepoints & Nodes:* Jilib (Middle Juba), Lower/Middle Shabelle rural approaches to Mogadishu, Mogadishu–Baidoa highway, Boni Forest / Kenya–Somalia border corridor.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for organizational structure (*Jabha*, *Amniyat*, shadow governance), Al-Qaeda affiliation, and sustained 2025–2026 insurgency exploiting FGS–FMS divisions; `single_source_unverified` for specific senior commander succession claims and revenue figures.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active fighter count; (2) independently verified annual taxation/extortion revenue; (3) alleged tactical or weapons-trafficking links between Al-Shabaab and Yemen's Ansar Allah (reported by U.S./UN intelligence assessments as a concern; concrete weapons-transfer volumes require primary UN Panel of Experts physical interdiction proof).
  - *Sanctions & Legal:* Designated terrorist organization under UNSC Resolution 1844 (Somalia sanctions regime), U.S. FTO/SDGT, EU, and UK lists (exact list snapshot verification required for automated entity badges).

### 5.3 `RSI-ACT-SOM-003` — Islamic State in Somalia (`ISIS-Somalia` / `Abnaa ul-Calipha` / `ISS`)
- **Canonical Name & Acronym:** Islamic State in Somalia (`ISIS-Somalia`, `ISS`, `ISSOM`; locally known as *Abnaa ul-Calipha*).
- **Category:** `rebel_insurgent` (Sovereign ISO-3: `SOM`; Band: `red_sea_theater_7`; `Administration Note`: Bari Region / Cal Miskaad mountain redoubts in Puntland, strictly indexed under `ISO: SOM`).
- **Command & Control / Theater:**
  - *Verified Facts:* Founded in 2015 by former Al-Shabaab figure Abdulqadir Mumin. Operates primarily in the rugged Cal Miskaad / Golis Mountains of Bari Region (northeastern Somalia / Puntland) and has been documented by UN and U.S. Treasury reporting as tied to ISIS's regional financial hub (*Al-Karrar* office). Targeted intensively during 2025–2026 by Puntland security forces and U.S. AFRICOM airstrikes.
  - *Claim vs. Fact:* Regional affiliation and financial-network reporting alone cannot establish exact global ISIS command hierarchy (claims that Abdulqadir Mumin assumed overall global ISIS leadership remain **UNVERIFIED / NEEDS PRIMARY SOURCE**).
- **Documented Capabilities:**
  - *Verified Facts:* Small mountain guerrilla cells, IEDs, small arms, extortion networks targeting Bosaso commercial actors, and recruitment/integration of foreign fighters from East Africa and the Middle East documented in Puntland operations and UN reporting.
  - *Force Strength:* Exact remaining fighter count following 2025–2026 Puntland counter-offensives and AFRICOM airstrikes is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MAR-SUEZ` (Gulf of Aden maritime smuggling approaches between southern Yemen and Bari coast).
  - *Key Chokepoints & Nodes:* Cal Miskaad / Golis Mountains, Port of Bosaso (extortion/maritime transit proximity), Bari littoral skiff-landing coves.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for Bari Region theater, Puntland/AFRICOM counter-ISIS operations in 2025–2026, and U.S./UN designations; `single_source_unverified` for exact surviving combatant headcount and claimed global ISIS leadership role of Abdulqadir Mumin.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified remaining manpower and foreign-fighter composition post-2025–2026 operations; (2) exact territorial extent remaining under ISIS-Somalia control in Cal Miskaad; (3) confirmed maritime smuggling routes across the Gulf of Aden.
  - *Sanctions & Legal:* Designated under U.S. SDGT/FTO and UNSC ISIL (Da'esh) & Al-Qaida sanctions frameworks (verify exact dated list snapshot).

### 5.4 `RSI-ACT-SOM-004` — Somaliland Regional Security Forces (`ISO: SOM`)
- **Canonical Name & Acronym:** Somaliland Regional Security Forces (comprising Somaliland National Army / regional ground forces, Somaliland Police, and Somaliland Coast Guard).
- **Category:** `regional_state_force` (Sovereign ISO-3: `SOM`; Band: `red_sea_theater_7`; `Administration Note`: De facto Hargeisa regional administration in northwest Somalia — indexed strictly under `ISO: SOM` per One-Somalia Rule; public offices in Hargeisa do not alter international sovereign borders or resolve territorial boundary disputes).
- **Command & Control / Theater:**
  - *Verified Facts:* Reports to the Hargeisa regional executive (President Abdirahman Mohamed Abdullahi "Irro", elected November 2024 and inaugurated December 2024). Historical reporting areas cover Woqooyi Galbeed (Hargeisa), Sahil (Berbera), Togdheer (Burao), Awdal/Selel (Borama/Zeila), and western approaches to Sool and Sanaag following the 2023 loss of Las Anod to local SSC-Khaatumo (now North Eastern State) forces.
  - *Disputed Diplomatic & Territorial Alignments (Claim vs. Fact):* Any bilateral memorandums or diplomatic outreach between Hargeisa and external states (e.g., Ethiopia's January 2024 MoU, UAE Berbera port/airfield links, or reported late-2026 diplomatic contacts) do **not** alter `ISO: SOM` coding; unconfirmed defense-pact terms remain **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Documented Capabilities:**
  - *Verified Facts:* Light motorized infantry, legacy Soviet-era armor/artillery (depleted in 2023 Las Anod fighting), regional police, and small coastal patrol boats operated by the Somaliland Coast Guard out of Berbera.
  - *Force Strength:* Post-2023 reconstitution headcount and current heavy-weapons serviceability are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-ECON-BERBERA` (Port of Berbera – Hargeisa – Tog Wajaale – Ethiopia Trade Corridor), `RSI-COR-MAR-SUEZ` (Gulf of Aden southern littoral), `RSI-COR-ECON-SUBSEA` (Berbera subsea cable landing).
  - *Key Chokepoints & Nodes:* Port of Berbera & Berbera Airport, Hargeisa, Tog Wajaale (Ethiopia border crossing), Zeila / Lowyacado (Djibouti border), western Sool / Sanaag contact lines.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for Hargeisa regional command structure, Berbera corridor infrastructure, and 2023 Las Anod territorial loss; `single_source_unverified` for 2026 troop strength and unconfirmed external security agreements.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified current personnel strength and armor reconstitution post-2023; (2) exact operational disposition along Sool/Sanaag and Awdal internal friction zones; (3) primary text/legal status of any external maritime or base-access agreements at Berbera.

### 5.5 `RSI-ACT-SOM-005` — Puntland Security Forces (`PMPF`, `PSF` & `Puntland Dervish`; `ISO: SOM`)
- **Canonical Name & Acronym:** Puntland Security Forces — **strictly distinguishing three separate security bodies** under `ISO: SOM`: Puntland Dervish Forces (regional regular army), Puntland Maritime Police Force (`PMPF`), and Puntland Security Force (`PSF`, counterterrorism unit).
- **Category:** `regional_state_force` (Sovereign ISO-3: `SOM`; Band: `red_sea_theater_7`; `Administration Note`: Puntland State of Somalia — Federal Member State operating with heightened political autonomy from Mogadishu amid 2024–2026 constitutional disputes; strictly indexed under `ISO: SOM`).
- **Command & Control / Theater:**
  - *Verified Facts:* Reports to Puntland State President Said Abdullahi Deni (Garowe), though `PSF` has historically exhibited distinct leadership dynamics requiring unit-level attribution. Reporting areas cover Bari (Bosaso, Cal Miskaad Mountains), Nugaal (Garowe), and northern Mudug (North Galkayo). Conducted sustained 2025–2026 counter-ISIS military operations in the Cal Miskaad Mountains with U.S. AFRICOM air support.
  - *External Support (Claim vs. Fact):* Verified Facts: `PMPF` has long-standing documented UAE backing/training, and `PSF` has long-standing U.S. counterterrorism partnership ties. Exact current funding levels and foreign advisor headcounts are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Documented Capabilities:**
  - *Verified Facts:* Mountain counter-insurgency infantry (`Dervish`/`PMPF`/`PSF`), light armored vehicles/technicals, coastal patrol craft (`PMPF` based near Bosaso), and tactical coordination with U.S. AFRICOM ISR/airstrikes.
  - *Force Strength:* Combined and per-unit active headcounts across Dervish, PMPF, and PSF are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MAR-SUEZ` (Gulf of Aden / Cape Guardafui maritime approach), `RSI-COR-ECON-SUBSEA` (Bosaso subsea cable landing).
  - *Key Chokepoints & Nodes:* Port and Airport of Bosaso, Cal Miskaad Mountains, Garowe–Bosaso highway, North Galkayo (Mudug border with Galmudug), Cape Guardafui / Socotra Gap maritime corridor.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for Puntland's three-unit institutional distinction, Said Abdullahi Deni leadership, FGS constitutional rift, and 2025–2026 Cal Miskaad counter-ISIS campaign; `authenticated_claim_uncorroborated` for exact square-kilometer clearance boasts and enemy casualty tallies (`military_losses_note: unverified_excluded`).
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Audited personnel counts per sub-force (`Dervish`, `PMPF`, `PSF`); (2) independent verification of claimed territorial clearance percentages in Cal Miskaad; (3) exact command relationship between Garowe and `PSF` command.

### 5.6 `RSI-ACT-SOM-006` — Jubaland Security & Darwish Forces (`JSF` / `Jubaland Darwish`; `ISO: SOM`)
- **Canonical Name & Acronym:** Jubaland Security & Darwish Forces (`JSF`, Jubaland Darwish, Jubaland Intelligence and Security Agency / `JISA`).
- **Category:** `regional_state_force` (Sovereign ISO-3: `SOM`; Band: `red_sea_theater_7`; `Administration Note`: Jubaland State of Somalia — indexed strictly under `ISO: SOM`).
- **Command & Control / Theater:**
  - *Verified Facts:* Reports to Jubaland State President Ahmed Mohamed Islam ("Ahmed Madobe") in Kismayo. Acute 2024–2026 political and military confrontation with the Federal Government of Somalia over regional elections and federal authority resulted in direct armed standoffs (e.g., Ras Kamboni / Lower Juba and Gedo friction) while maintaining counter-Al-Shabaab coordination with `AUSSOM` Sector 2 (`KDF`). Reporting areas cover Lower Juba (Kismayo, Dhobley, Afmadow, Ras Kamboni) and contested nodes in Gedo.
  - *Attribution Rule:* Separate statements by Kismayo's regional executive from local Gedo district commanders or clan authorities.
- **Documented Capabilities:**
  - *Verified Facts:* Light motorized infantry, armed technical pickups, regional intelligence (`JISA`), and coastal/port perimeter security around Kismayo.
  - *Force Strength:* Current active personnel strength is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-OGADEN`, `RSI-COR-ECON-LAPSSET` (Kenya–Lower Juba border interface).
  - *Key Chokepoints & Nodes:* Port and Airport of Kismayo, Dhobley–Liboi border crossing (Kenya), Ras Kamboni, Lower Juba – Gedo road approaches.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for Ahmed Madobe leadership, Kismayo base, FGS–Jubaland crisis, and KDF Sector 2 coordination; `single_source_unverified` for specific unit headcounts and localized Gedo territorial control shifts.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active Darwish/JISA strength; (2) independent verification of extent of Jubaland operational control inside Gedo districts (e.g., Beled Xaawo) vs. federal/clan units; (3) exact external security-support arrangements.

### 5.7 `RSI-ACT-SOM-007` — Southwest State Security & Darawish Forces (`SWS Darawish`; `ISO: SOM`)
- **Canonical Name & Acronym:** Southwest State Security & Darawish Forces (`SWS Darawish` / Southwest State Police).
- **Category:** `regional_state_force` (Sovereign ISO-3: `SOM`; Band: `red_sea_theater_7`; `Administration Note`: Southwest State of Somalia — strictly indexed under `ISO: SOM`; preserve competing regional executive claims until any transfer of office is independently documented).
- **Command & Control / Theater:**
  - *Verified Facts:* Regional paramilitary and policing formations operating across Bay (Baidoa), Bakool (Hudur), and coastal Lower Shabelle (Barawe). Throughout 2026, Baidoa experienced acute political-security volatility and localized armed clashes involving regional Darawish factions, local militias, and federal deployments amid disputes over regional presidency and FGS authority (involving contested status of Southwest leader Abdiaziz Hassan Mohamed "Laftagareen").
  - *Claim vs. Fact:* Competing claims of full control over Baidoa neighborhoods, airport perimeters, and regional presidential legitimacy are **CONTESTED / REQUIRES INDEPENDENT CORROBORATION**; reporting does not establish unified command across split Darawish units.
- **Documented Capabilities:**
  - *Verified Facts:* Light infantry, technical-mounted Darawish units, and urban checkpoint/policing forces dependent on external airlift or defended supply convoys due to Al-Shabaab encirclement of major Bay/Bakool roads.
  - *Force Strength:* Total active manpower and factional split ratios in 2026 are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-OGADEN` (Bay–Bakool–Ethiopia border supply approaches).
  - *Key Chokepoints & Nodes:* Baidoa & Baidoa Airport, Mogadishu–Buurhakaba–Baidoa highway, Hudur (Bakool), Barawe (coastal Lower Shabelle).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for existence of SWS Darawish and 2026 Baidoa political/security crisis; `contested_or_disproven` / `single_source_unverified` for exact factional breakdown of Darawish loyalists vs. federal-aligned elements and exact Baidoa urban control lines.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Independent verification of recognized vs. de facto executive command in Baidoa as of Dec 31, 2026; (2) unit strength and desertion/realignment counts; (3) exact operational impact of FGS–Ethiopia AUSSOM Sector 3 diplomatic friction on Baidoa Airport security.

### 5.8 `RSI-ACT-SOM-008` — Gedo Region Contested Security Forces (`Gedo Forces`; `ISO: SOM`)
- **Canonical Name & Acronym:** Gedo Region Contested Security Forces (`Gedo Forces` — **geographic index container** covering distinct federal-aligned garrisons, Jubaland-aligned security detachments, and local Marehan/clan armed units).
- **Category:** `political_militia` (Sovereign ISO-3: `SOM`; Band: `red_sea_theater_7`; `Administration Note`: Gedo Region, southern Somalia — geographic label only; identify local, federal, and Jubaland state affiliations separately under `ISO: SOM`).
- **Command & Control / Theater:**
  - *Verified Facts:* Gedo is a strategically sensitive tri-border region (bordering Ethiopia and Kenya) with no unified single security chain of command; local garrisons and district administrations have repeatedly shifted between Federal Government of Somalia patronage, Jubaland State authority, and autonomous clan leadership. Reporting areas span Beled Xaawo, Doolow, Luuq, Garbaharey, and El Wak.
- **Documented Capabilities:**
  - *Verified Facts:* Light infantry garrisons, armed technicals, small arms, and border checkpoint control.
  - *Force Strength:* Aggregate and faction-by-faction headcounts are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-OGADEN`, `RSI-COR-ECON-LAPSSET` (Kenya–Mandera–Beled Xaawo border corridor).
  - *Key Chokepoints & Nodes:* Beled Xaawo–Mandera crossing (Kenya), Doolow border bridge (Ethiopia), Luuq Juba River crossing, Garbaharey, El Wak.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for fragmented federal-vs.-Jubaland-vs.-clan security dynamics in Gedo; `single_source_unverified` for specific town-level garrison allegiance changes in late 2026.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) District-by-district verified affiliation of armed garrisons as of Dec 31, 2026; (2) verified troop strength; (3) cross-border Ethiopian/Kenyan liaison arrangements in Doolow and Mandera.

### 5.9 `RSI-ACT-SOM-009` — African Union Support and Stabilization Mission in Somalia (`AUSSOM`)
- **Canonical Name & Acronym:** African Union Support and Stabilization Mission in Somalia (`AUSSOM`; succeeded `ATMIS` on January 1, 2025).
- **Category:** `external_coalition` (Sovereign ISO-3: `SOM`; Band: `red_sea_theater_7`; `Administration Note`: UNSC-authorized African Union peace-support mission operating in Somalia under `ISO: SOM`).
- **Command & Control / Theater:**
  - *Verified Facts:* Authorized initially by **UNSC Resolution 2767 (2024)** (effective Jan 1, 2025), renewed by **UNSC Resolution 2809 (Dec 23, 2025)** through Dec 31, 2026, and renewed unanimously on **December 23, 2026** by **UNSC Resolution 2847 (2026)** (10310th meeting) through **December 31, 2027**. Supported logistically by the United Nations Support Office in Somalia (`UNSOS`). Multinational Force Headquarters is located in Mogadishu (Halane complex), commanding sector contingents contributed by Troop-Contributing Countries: Uganda in Sector 1 (Banadir/Lower Shabelle), Kenya in Sector 2 (Lower Juba/Kismayo — Brig. Joel Maiyo), Ethiopia in Sector 3 (Bay/Bakool/Baidoa — **Brig. Gen. Hashim Mohammed Chikula**, succeeding Brig. Gen. Teklu Hurisa Janka), Djibouti in Sector 4 (Hiiraan), with Egypt pledged as a new TCC. Following Dec 6, 2026 clashes in Baidoa, AUSSOM Sector 3 issued a Dec 10 letter (`AUSSOM ENDF/0328/26`) lifting temporary Baidoa Airport flight restrictions effective Dec 11; on **December 12, 2026**, Somalia's Ministry of Foreign Affairs officially **denied** local-media rumors claiming Brig. Gen. Chikula had been declared *persona non grata* with a 48-hour expulsion order.
  - *Claim vs. Fact & Deduplication Notes:* Never count an AUSSOM contingent and its parent national army (`UPDF`, `KDF`, `ENDF`, `FAD`, `EAF`) as two separate deployments. Dec 12 local-media reports alleging a 48-hour expulsion ultimatum against Sector 3 Commander Brig. Gen. Chikula are tracked strictly as attributed claims contradicted by Somalia MoFA's official Dec 12 denial. Note late-2026 acute funding shortfalls (repeatedly flagged in UNSCR 2847) and diplomatic friction affecting Ugandan phased drawdown plans.
- **Documented Capabilities:**
  - *Verified Facts:* Authorized statutory ceiling of **up to 11,826 uniformed personnel** (military and police) under UNSCR 2767 / 2809 / 2847 (2026). Mechanized infantry, armored patrol vehicles, route-clearance/counter-IED engineers, and limited tactical aviation/helicopters funded/sustained via UNSOS and bilateral TCC packages. Under UNSCR 2847 (Phase 2 Integrated Security Transition Plan starting Jan 1, 2027), AU and FGS are mandated to close or hand over **21 AUSSOM bases/positions** by December 31, 2027, with three binding reporting milestones: a detailed 21-base handover plan due **March 1, 2027**, a Somali long-term post-AUSSOM security plan (for envisaged 2029 exit) encouraged by **July 31, 2027**, and joint post-2027 transition arrangements requested by **August 31, 2027**.
  - *Actual Deployed Strength:* Actual boots-on-ground deployment by TCC against the 11,826 ceiling fluctuates amid phased drawdowns and funding gaps; exact current deployed headcount per TCC is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-OGADEN`, `RSI-COR-ECON-LAPSSET`.
  - *Key Chokepoints & Nodes:* Mogadishu Halane Base & Aden Adde Intl Airport, Kismayo Airport & Port (Sector 2), Baidoa Airport (Sector 3), Lower Shabelle / Barawe transition nodes, Main Supply Routes (MSRs) linking Mogadishu to Baidoa and Hiiraan.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` (primary official UNSC Resolutions 2767, 2809, 2847; AUSSOM/UPDF releases; Somalia MoFA Dec 12 denial) for mandate, 11,826 authorized ceiling, Dec 31, 2027 expiration, 21-base handover benchmark & Mar 1 / Jul 31 / Aug 31, 2027 milestones, and Sector 3 command/airport-resumption record; `single_source_unverified` for exact TCC-by-TCC boots-on-ground numbers and real-time status of Egyptian deployment integration.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Official AU/UNSOS verified deployed personnel table by TCC as of Dec 31, 2026; (2) primary official confirmation of bilateral vs. AUSSOM-hatted troop withdrawals by Uganda; (3) itemized list of the 21 bases scheduled for Phase 2 handover in 2027 (formally due March 1, 2027 under UNSCR 2847).

### 5.10 `[SUPPLEMENTARY / NO v1.3 MASTER ID]` — North Eastern State (formerly SSC-Khaatumo), Galmudug & Hirshabelle Regional Darawish Forces (`ISO: SOM`)
- **Canonical Name & Acronym:** Grouped supplementary `ISO: SOM` regional-force specification covering three distinct regional administrations: (a) **North Eastern State Security Forces** (formerly `SSC-Khaatumo`, capital Las Anod; recognized by FGS following constitutional transition); (b) **Galmudug Darawish Forces** (capital Dhusamareb; constellation ID `som-galmudug`); and (c) **Hirshabelle Darawish Forces** (capital Jowhar; constellation ID `som-hirshabelle`).
- **Category:** `regional_state_force` (Sovereign ISO-3: `SOM`; Band: `red_sea_theater_7`; `Administration Note`: Separate Federal Member State administrations tracked distinctly under `ISO: SOM`).
- **Command & Control / Theater:**
  - *Verified Facts:* Each force reports to its respective regional state executive under `ISO: SOM`: North Eastern State (Sool, Sanaag, and Cayn — Las Anod, contested along contact lines with Somaliland regional forces); Galmudug (Galgaduud and southern Mudug — active against Al-Shabaab alongside SNA); Hirshabelle (Hiiraan and Middle Shabelle — Shabelle valley counter-Al-Shabaab front alongside SNA and `Ma'awisley`).
- **Documented Capabilities:**
  - *Verified Facts:* Light motorized infantry, armed technicals, local checkpoint defense, and clan-mobilized auxiliary coordination.
  - *Force Strength:* Individual force headcounts across North Eastern State, Galmudug, and Hirshabelle are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-ECON-BERBERA` (eastern Sool/Las Anod road junction), `RSI-COR-MIL-OGADEN`.
  - *Key Chokepoints & Nodes:* Las Anod (Sool), Dhusamareb & Hobyo coast (Galmudug), Jowhar & Beledweyne Shabelle river crossings (Hirshabelle).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for existence of all three regional administrations (including EUAA 2026 reporting on SSC-Khaatumo / North Eastern State transition); `single_source_unverified` for exact manpower, heavy-weapon inventories, and active frontlines.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active personnel counts for each administration; (2) separate promotion into canonical `RSI-ACT-SOM-010/011/012` IDs if added to v1.4 master register.

---

## 6. Yemen (`YEM`)

### 6.1 `RSI-ACT-YEM-001` — Ansar Allah (`Houthi Movement` / `SPC`)
- **Canonical Name & Acronym:** Ansar Allah (commonly referred to as the Houthi Movement; political governing organ: Supreme Political Council — `SPC`).
- **Category:** `rebel_insurgent` (Sovereign ISO-3: `YEM`; Band: `red_sea_theater_7`; `Administration Note`: De facto authority centered in Sana'a and northern/western Yemen).
- **Command & Control / Theater:**
  - *Verified Facts:* Supreme Leader is Abdul-Malik al-Houthi; public military spokesperson is Brig. Gen. Yahya Saree (note: military communiqués prove *what Ansar Allah claimed*, never that a claimed ship hit, sinking, or casualty occurred). De facto governance operates via the Supreme Political Council (`SPC`) in Sana'a. Following a major multi-axis offensive launched in early September 2026, independent wires and UN reporting confirmed Houthi forces pushed rapidly down Yemen's southwestern coast, capturing **Mokha on September 10, 2026**, tightening the siege of Taiz, and expanding coastal pressure toward Dhubab and the Bab el-Mandeb approaches, alongside missile/UAV strikes targeting Aden and Saudi infrastructure.
  - *External Backing (Claim vs. Fact):* Verified Facts: Multiple UN Panel of Experts on Yemen reports and physical maritime weapons interdictions by U.S./allied navies document Iranian-origin missile, UAV, and component transfers to Ansar Allah. Attributed Claims / Contested: Iran officially denies violating UN arms embargoes or exercising direct operational command over Houthi strike decisions; real-time command autonomy vs. Iranian advisory control on specific 2026 strikes remains **ATTRIBUTED CLAIM / ANALYTICAL ASSESSMENT** unless directly documented per incident.
- **Documented Capabilities:**
  - *Verified Facts:* Large infantry and irregular/tribal combat apparatus integrated with legacy Yemeni Republican Guard technical cadres; documented arsenal of anti-ship ballistic missiles (`ASBMs`), anti-ship cruise missiles (`ASCMs`), land-attack ballistic and cruise missiles, one-way attack UAVs (e.g., *Samad* / *Wa'id* series), explosive uncrewed surface vessels (`USVs`), naval sea mines, coastal radar/AIS targeting networks, and tactical surface-to-air missiles. Demonstrated capability to strike commercial shipping in the Red Sea and Gulf of Aden, as well as cross-border targets in Saudi Arabia and Israel.
  - *Force Strength & Stockpiles:* Exact active combatant headcount and remaining missile/UAV/USV stockpile numbers are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-TIHAMA` (Yemen Tihama Coastal Plain: Al Hudaydah – Mokha – Dhubab – Bab el-Mandeb & Highland Fronts), `RSI-COR-MAR-SUEZ` (Bab el-Mandeb eastern shore), `RSI-COR-ECON-SUBSEA` (Red Sea subsea cable corridor off Al Hudaydah / Bab el-Mandeb).
  - *Key Chokepoints & Nodes:* Bab el-Mandeb Strait (eastern littoral), Ports of Al Hudaydah, Saleef, and Ras Isa, Mokha (captured Sep 10, 2026), Taiz siege perimeter, Sana'a, Saada highlands, Hanish/Kamaran island approaches (note: exact garrison status on outer Red Sea islands requires independent satellite confirmation — **UNVERIFIED / NEEDS PRIMARY SOURCE**).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for Abdul-Malik al-Houthi leadership, ASBM/ASCM/UAV/USV maritime denial capabilities (UKMTO/JMIC/UN Panel of Experts), and September 2026 western-coast offensive capturing Mokha; `authenticated_claim_uncorroborated` for Yahya Saree strike-damage claims lacking UKMTO/satellite corroboration.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active troop strength and post-2026 attrition; (2) remaining inventories of IRBMs/ASBMs/USVs following coalition airstrikes; (3) independent satellite/multi-source verification of exact frontline holdings around Dhubab, Perim/Mayyun Island, and the Hanish Islands as of Dec 31, 2026.
  - *Sanctions & Legal:* Subject to UNSC Resolution 2216 targeted arms embargo and asset-freeze listings (including Abdul-Malik al-Houthi and senior commanders) and bilateral U.S. terrorist designations (exact dated list snapshot required for public entity badges).

### 6.2 `RSI-ACT-YEM-002` — Yemen Presidential Leadership Council — Yemeni National Army (`PLC` / `IRG` / `YNA`)
- **Canonical Name & Acronym:** Yemen Presidential Leadership Council — Yemeni National Army (`PLC`, Internationally Recognized Government Forces / `IRG`, `YNA`).
- **Category:** `state_military` (Sovereign ISO-3: `YEM`; Band: `red_sea_theater_7`; `Administration Note`: Internationally Recognized Government of the Republic of Yemen, interim capital Aden / operational hubs in Marib and Hadhramaut).
- **Command & Control / Theater:**
  - *Verified Facts:* Executive head is PLC Chairman **Rashad al-Alimi**. Minister of Defense is **Taher al-Aqili** (succeeded Lt. Gen. Mohsen al-Daeri, who was relieved and referred to retirement by Chairman al-Alimi in January 2026); Chief of General Staff and Commander of Joint Operations is **Lt. Gen. Sagheer bin Aziz** (in office since Feb 2020). Following the January 2026 collapse and dissolution of the Southern Transitional Council (`STC`), PLC-aligned authorities reasserted state control over Aden, Hadhramaut, and Al-Mahrah alongside Saudi-backed National Shield Forces (`RSI-ACT-YEM-005`) and aligned Giants Brigades (`RSI-ACT-YEM-004`), while defending Marib, Taiz City, and Al-Jawf fronts against late-2026 Houthi escalations.
  - *Command Cohesion Caveat:* While formally unified under the PLC umbrella, individual military regions (e.g., 1st Military Region in Hadhramaut, 3rd in Marib, 4th in Aden/Taiz) and affiliated southern/west-coast formations retain distinct patronage networks.
- **Documented Capabilities:**
  - *Verified Facts:* Conventional and light infantry brigades, legacy armored vehicles and MRAPs, towed/rocket artillery, border security forces, and coalition air-support integration with Saudi forces.
  - *Force Strength:* Nominal payrolls historically include significant "ghost soldier" inflation; actual combat-effective manpower across military regions is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-TIHAMA` (southern/Taiz defensive flank), `RSI-COR-MAR-SUEZ` (Gulf of Aden maritime approaches), `RSI-COR-ECON-SUBSEA` (Aden and Al-Mukalla cable landings).
  - *Key Chokepoints & Nodes:* Port and International Airport of Aden, Marib energy/oil facilities (Safer), Al-Mukalla & Ash Shihr oil terminal (Hadhramaut), Taiz City approaches, Al-Wadiah border crossing (Saudi Arabia).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for PLC Chairman Rashad al-Alimi, Jan 2026 replacement of Defense Minister al-Daeri by Taher al-Aqili, Lt. Gen. Sagheer bin Aziz as Chief of Staff, and Jan 2026 reclamation of Aden/Hadhramaut/Al-Mahrah; `authenticated_claim_uncorroborated` for specific battlefield advance claims in Al-Jawf (*Operation Dawn of Yemen*) and enemy casualty figures.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Audited active combat strength excluding ghost payrolls; (2) exact command integration of former STC security units and remnants of the National Resistance Forces; (3) independent verification of late-2026 frontline lines in Al-Jawf and Taiz.

### 6.3 `RSI-ACT-YEM-003` — Southern Transitional Council Forces — Dissolved / Legacy & Residual Elements (`STC`)
- **Canonical Name & Acronym:** Southern Transitional Council Forces (`STC`; formerly encompassing the Security Belt Forces, Southern Resistance, and Shabwa/Hadhramaut Elite/Defense formations).
- **Category:** `political_militia` *(STATUS UPDATE — DISSOLVED / LEGACY ENTITY WITH UNVERIFIED RESIDUAL ELEMENTS as of Jan 2026)* (Sovereign ISO-3: `YEM`; Band: `red_sea_theater_7`; `Administration Note`: Formerly de facto southern separatist authority in Aden/Lahj/Abyan/Socotra; formally announced dissolution on January 9, 2026).
- **Command & Control / Theater:**
  - *Verified Facts:* Following a December 2025 STC offensive into Hadhramaut and a rapid Saudi-backed PLC / National Shield Forces counteroffensive, the STC lost control of Hadhramaut, Al-Mahrah, and Aden and **formally announced its dissolution on January 9, 2026**. Former STC President and PLC member **Aidarous al-Zubaidi** was stripped of his government posts, faced high-treason accusations by PLC authorities, and fled into exile in the UAE (subsequently issuing remote video statements later in 2026 calling for political mobilization). Following PLC consolidation in Aden and southern governorates in early 2026, former STC-affiliated **Security Belt Forces** (Aden, Lahj, Abyan, Al-Dhale) were structurally reorganized and rebranded into the **National Security Forces** under PLC and Ministry of Interior authority (per *Sana'a Center for Strategic Studies — The Yemen Review* and official Aden reporting), though localized integration friction persisted in sectors of Abyan and Al-Dhale.
  - *Claim vs. Fact (CRITICAL 2026 CORRECTION vs. Legacy v1.3 Register):* Legacy v1.3 records showing active STC territorial control of Aden, Lahj, Abyan, and Socotra are **SUPERSEDED / OBSOLETE**. Competing claims of residual clandestine loyalist mobilization in Abyan, Al-Dhale, Lahj, or Socotra are tracked strictly as attributed claims without independent multi-source corroboration (see unit-level disposition and Socotra garrison gaps below).
- **Documented Capabilities:**
  - *Verified Facts:* Historically operated UAE-equipped light infantry, MRAPs, urban counterterrorism units, and checkpoint networks across southern Yemen prior to January 2026 disintegration and subsequent Security Belt rebranding/integration into state-aligned National Security Forces.
  - *Current Residual Capabilities:* Any active operational capability remaining under exiled STC command as of Dec 31, 2026 is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MAR-SUEZ` (historical Aden/Socotra maritime proximity — no verified current STC control).
  - *Historical Nodes (Status Reassigned):* Aden, Al-Dhale, Zinjibar (Abyan), Socotra Archipelago *(current garrison affiliation on Socotra requires fresh primary confirmation: **UNVERIFIED / NEEDS PRIMARY SOURCE**)*.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for December 2025–January 2026 Hadhramaut/southern campaign, January 9, 2026 formal dissolution announcement, Aidarous al-Zubaidi's removal and exile, and early-2026 Security Belt restructuring/rebranding into PLC/MOI-aligned National Security Forces; `single_source_unverified` for claims of residual underground mobilization.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Unit-by-unit brigade disposition/re-subordination ledger for every former Security Belt brigade and Shabwa Defense unit; (2) verified current unit-level administrative and military garrison control on Socotra Archipelago; (3) whether any armed wing remains responsive to exiled Aidarous al-Zubaidi.

### 6.4 `RSI-ACT-YEM-004` — Southern Giants Brigades (`Al-Amaliqa` / `Giants Brigades`)
- **Canonical Name & Acronym:** Southern Giants Brigades (*Al-Amaliqa* / `Giants Brigades`).
- **Category:** `political_militia` (Sovereign ISO-3: `YEM`; Band: `red_sea_theater_7`; `Administration Note`: PLC-aligned Salafi-rooted southern combat brigades).
- **Command & Control / Theater:**
  - *Verified Facts:* Commanded by PLC member **Abd al-Rahman al-Muharrami ("Abu Zara'a")**. Unlike the dissolved STC, the Giants Brigades navigated the January 2026 southern transition by aligning with the central PLC command framework, deploying alongside the National Shield Forces to secure Aden and hold southern/southwestern frontline positions against Houthi advances around Lahj, Abyan/Shabwa approaches, and Bab el-Mandeb approaches.
  - *Claim vs. Fact:* Exact balance of operational autonomy vs. direct PLC Ministry of Defense command over individual Giants brigades remains **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Documented Capabilities:**
  - *Verified Facts:* Battle-tested mobile mechanized and light-infantry combat brigades equipped with MRAPs, armored vehicles, technicals, anti-tank guided missiles, mortars, and light artillery; historically regarded as among the highest-cohesion anti-Houthi ground formations in southern Yemen.
  - *Force Strength:* Exact active personnel count across brigades as of Dec 2026 is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-TIHAMA` (southern flank approaches toward Bab el-Mandeb / Lahj), `RSI-COR-MAR-SUEZ` (Aden maritime approaches).
  - *Key Chokepoints & Nodes:* Aden security perimeter, Lahj / Al-Anad approaches, Shabwa–Abyan–Al-Bayda highway axes.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for command under Abu Zara'a al-Muharrami, alignment with PLC post-Jan 2026 STC dissolution, and security role in Aden/southwestern fronts; `single_source_unverified` for exact brigade strength and late-2026 redeployment numbers.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified current brigade count and active manpower; (2) exact external funding/resupply architecture following UAE drawdown and Saudi consolidation in southern Yemen.

### 6.5 `RSI-ACT-YEM-005` — National Shield Forces (`NSF` / `Homeland Shield` / `Dera al-Watan`)
- **Canonical Name & Acronym:** National Shield Forces (`NSF`; also rendered Homeland Shield Forces / *Quwat Dera al-Watan*).
- **Category:** `regional_state_force` (Sovereign ISO-3: `YEM`; Band: `red_sea_theater_7`; `Administration Note`: Presidential reserve force established by PLC Chairman Rashad al-Alimi in January 2023 with direct Saudi backing).
- **Command & Control / Theater:**
  - *Verified Facts:* Established by presidential decree (Jan 2023) reporting directly to PLC Chairman Rashad al-Alimi; operational commander is Brig. Gen. Bashir al-Subaihi. Backed, equipped, and financed by Saudi Arabia. Spearheaded the January 2026 PLC counteroffensive that reclaimed Hadhramaut, Al-Mahrah, Abyan, and security checkpoints across Aden following the STC's collapse.
- **Documented Capabilities:**
  - *Verified Facts:* Multiple Saudi-equipped motorized reserve divisions/brigades operating MRAPs, armored utility vehicles, light artillery, mortars, and checkpoint/border-security infrastructure across eastern and southern Yemen.
  - *Force Strength:* Open-source estimates of total division/brigade manpower vary and lack an audited public MOD roster; exact active strength is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-TIHAMA` (southern approach defense), `RSI-COR-MAR-SUEZ` (Aden / Gulf of Aden littoral ports).
  - *Key Chokepoints & Nodes:* Hadhramaut (Wadi Hadhramaut & Al-Mukalla approaches), Al-Mahrah (Saudi/Oman border transit corridor), Abyan coastal highway, Lahj / Al-Anad / Aden strategic checkpoints.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for presidential-decree creation under Rashad al-Alimi, Saudi patronage, command by Brig. Gen. Bashir al-Subaihi, and leading role in the Jan 2026 Hadhramaut/Abyan/Aden consolidation; `single_source_unverified` for exact troop headcount.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Official verified active personnel headcount and brigade ORBAT; (2) exact operational integration between NSF and formal YNA Military Regions in Hadhramaut and Aden.

### 6.6 `RSI-ACT-YEM-006` — Yemeni National Resistance Forces (`NRF` / `Guardians of the Republic`)
- **Canonical Name & Acronym:** Yemeni National Resistance Forces (`NRF`; core formation: Guardians of the Republic — *Hurras al-Jumhuriya*).
- **Category:** `political_militia` (Sovereign ISO-3: `YEM`; Band: `red_sea_theater_7`; `Administration Note`: Force led by PLC member Brig. Gen. Tariq Mohammed Abdullah Saleh; displaced from Mokha during the September 2026 Houthi west-coast offensive).
- **Command & Control / Theater:**
  - *Verified Facts:* Commanded by PLC Vice-Chair Brig. Gen. Tariq Mohammed Abdullah Saleh (nephew of former President Ali Abdullah Saleh), with Political Bureau arm. Historically centered on Mokha and Yemen's southern Tihama coast (Joint Forces on the West Coast). Bore the brunt of the Aug–Sep 2026 Houthi west-coast offensive, withdrawing from **Mokha on September 10, 2026** and losing surrounding Al-Barh/Dhubab/Khokha positions; surviving remnants retreated toward eastern/southern Yemen with Dec 10, 2026 reporting (*The New Arab*, *Sana'a Center*) documenting severe fragmentation from its prior 24-brigade structure and prospective Saudi-supervised restructuring alongside PLC coordination.
  - *Claim vs. Fact:* Exact terms of prospective integration into formal PLC Ministry of Defense structures and specific casualty/defection figures from the Mokha fighting remain **ATTRIBUTED CLAIMS / UNVERIFIED — NEEDS PRIMARY SOURCE** (`military_losses_note: unverified_excluded`).
- **Documented Capabilities:**
  - *Verified Facts:* Motorized infantry, MRAPs, light artillery, mortars, and historical maritime-interdiction / port security capabilities prior to the loss of Mokha port.
  - *Post-Sep 2026 Force Strength & Hardware:* Surviving combat-effective brigade count and heavy-equipment losses following the September 2026 Mokha withdrawal are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-TIHAMA` (Mokha – Al-Barh – Taiz west-coast corridor — contested/lost in part Sep 2026), `RSI-COR-MAR-SUEZ` (Bab el-Mandeb approaches).
  - *Key Chokepoints & Nodes:* Formerly Mokha Port and Al-Barh (lost Sep 2026); remaining defensive/regrouping nodes in southern/eastern Yemen (exact current base locations **UNVERIFIED / NEEDS PRIMARY SOURCE**).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for Tariq Saleh leadership, historical west-coast deployment, September 10, 2026 loss of Mokha, and subsequent retreat toward eastern/southern Yemen under emerging Saudi/PLC oversight; `single_source_unverified` for surviving personnel strength, casualties, exact post-Mokha camp coordinates, and final command-integration decrees.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified surviving brigade structure and manpower post-September 2026; (2) exact current basing locations and operational sectors; (3) primary official PLC/MOD decree finalizing command integration and supervision terms.

### 6.7 `[SUPPLEMENTARY / NO v1.3 MASTER ID]` — Al-Qaeda in the Arabian Peninsula (`AQAP`) & Islamic State–Yemen Province (`ISIS-Yemen`)
- **Canonical Name & Acronym:** Two strictly distinct Salafi-jihadist insurgent organizations tracked in RSI constellation v3 (`aqap-yem` and `isis-yem`): **Al-Qaeda in the Arabian Peninsula (`AQAP`)** and **Islamic State – Yemen Province (`ISIS-Yemen` / *Wilayat al-Yaman*)**.
- **Category:** `rebel_insurgent` (Sovereign ISO-3: `YEM`; Band: `red_sea_theater_7`; `Administration Note`: Non-state jihadist networks — never conflate with Ansar Allah or southern PLC/NSF formations).
- **Command & Control / Theater:**
  - *Verified Facts:* `AQAP` (led by Saad bin Atef al-Awlaki since March 2024 following the death of Khalid Batarfi) operates primarily in remote rural pockets of Abyan, Shabwah, and interior Hadhramaut/Marib, exploiting security transitions and conducting IED/ambush attacks against southern security forces. `ISIS-Yemen` is a significantly degraded rival jihadist faction with minimal confirmed territorial footprint.
- **Documented Capabilities:**
  - *Verified Facts:* Small-unit rural guerrilla ambushes, IEDs/VBIEDs, commercial off-the-shelf tactical drones (documented in past AQAP attacks in Abyan/Shabwah), and propaganda production (*Al-Malahem*).
  - *Force Strength:* Current active fighter numbers for both `AQAP` and `ISIS-Yemen` are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MAR-SUEZ` (indirect coastal proximity in Abyan/Shabwah — no confirmed maritime blockade capability).
  - *Key Chokepoints & Nodes:* Abyan mountainous districts (Mudiyah, Mahfad), Wadi Omaran, remote Shabwah and Hadhramaut desert tracks.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for existence, Saad bin Atef al-Awlaki succession as AQAP Emir (2024), and rural Abyan/Shabwah activity; `single_source_unverified` for exact 2026 operational tempo following the Jan 2026 STC-to-PLC/NSF southern handover.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active manpower for AQAP and residual ISIS-Yemen; (2) independent verification of claimed tactical deconfliction or weapons links between AQAP and Ansar Allah (reported in press/UN assessments — requires event-level primary corroboration); (3) formal assignment of `RSI-ACT-YEM-007/008` IDs if promoted to v1.4 master register.
  - *Sanctions & Legal:* Both AQAP and ISIS-Yemen are UNSC-listed Al-Qaida / ISIL terrorist entities and U.S./EU designated FTOs.

---

## 7. Saudi Arabia (`SAU`)

### 7.1 `RSI-ACT-SAU-001` — Saudi Arabian Armed Forces (`MOD` & `SANG`)
- **Canonical Name & Acronym:** Saudi Arabian Armed Forces — comprising the Ministry of Defense (`MOD`) branches (**Royal Saudi Land Forces [`RSLF`]**, **Royal Saudi Air Force [`RSAF`]**, **Royal Saudi Naval Forces [`RSNF`]**, **Royal Saudi Air Defense Forces [`RSADF`]**, **Royal Saudi Strategic Missile Force [`RSSMF`]**) plus the separate Ministry of the National Guard (**Saudi Arabian National Guard [`SANG`]**) and Ministry of Interior **Saudi Border Guard** (note: MOD, MNG, and MOI maintain distinct ministerial chains of command).
- **Category:** `state_military` (Sovereign ISO-3: `SAU`; Band: `red_sea_theater_7`).
- **Command & Control / Theater:**
  - *Verified Facts:* Supreme Commander is King Salman bin Abdulaziz Al Saud; Crown Prince & Prime Minister Mohammed bin Salman guides national defense transformation; Minister of Defense is **Prince Khalid bin Salman Al Saud**; Chief of the General Staff is **Gen. Fayyad Al-Ruwaili**, who was also appointed by royal decree as **Commander of the Joint Forces** managing southern-border and Yemen coalition operations (verified via official Saudi Press Agency / Asharq Al-Awsat reporting). Red Sea naval operations fall under the **RSNF Western Fleet** headquartered at King Faisal Naval Base in **Jeddah**; southern land/air defense fronts cover Jizan, Najran, and Asir bordering Yemen, alongside nationwide integrated air/missile defense protecting Riyadh, Yanbu, Jeddah, and energy infrastructure. Conducted coalition air support during the January 2026 southern Yemen PLC stabilization and retaliatory strikes during the late-2026 Houthi escalation.
- **Documented Capabilities:**
  - *Verified Facts:* High-end conventional combined-arms and integrated air/missile defense force: `RSAF` combat aviation (F-15SA/S/C, Eurofighter Typhoon, Tornado IDS, tanker/AEW&C fleets, armed UCAVs); `RSADF` multi-tier missile defense (THAAD, Patriot PAC-2/PAC-3, Hawk/medium-range systems); `RSNF` Western Fleet modern surface combatants (Al-Jubail Avante 2200 corvettes, Al-Riyadh La Fayette-class frigates, Al-Madinah frigates); `RSLF` and `SANG` heavy/light mechanized armor (M1A2S Abrams, Bradley IFVs, LAV fleets, CAESAR/M109 artillery).
  - *Force Strength & Readiness:* Exact current active personnel strength across MOD, SANG, and Border Guard and real-time interceptor missile stockpiles are **UNVERIFIED / NEEDS PRIMARY SOURCE** (Riyadh does not publish audited active force-strength tables or interceptor expenditure counts).
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-ECON-EASTWEST` (Saudi East–West Crude Oil Pipeline / Petroline: Abqaiq – Yanbu — critical bypass for Strait of Hormuz disruptions), `RSI-COR-MAR-SUEZ` (eastern Red Sea maritime trunk), `RSI-COR-MIL-TIHAMA` (Yemen border / coalition air-support interface), `RSI-COR-ECON-SUBSEA` (Jeddah / Yanbu / Duba subsea cable landings).
  - *Key Chokepoints & Nodes:* Jeddah Islamic Port & King Faisal Naval Base (Western Fleet HQ), Yanbu Industrial & Crude Export Terminal (Petroline terminus), King Abdullah Port, Jizan Port & Refinery, Khamis Mushait (King Khalid Air Base), Duba / Strait of Tiran northern Red Sea flank, Saudi–Yemen highland frontier (Jizan, Najran, Asir).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for supreme/ministerial/General Staff command (Prince Khalid bin Salman, Gen. Fayyad Al-Ruwaili), Western Fleet Jeddah basing, major defense platforms, and Yanbu Petroline strategic role; `authenticated_claim_uncorroborated` for specific 2026 interception percentages and damage claims on Saudi energy sites absent independent satellite/telemetry confirmation.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Official active manpower disaggregated across MOD branches, SANG, and Border Guard; (2) independent verification of specific unit deployments (e.g., named brigades/task forces along the southern border in late 2026); (3) verified damage assessments from late-2026 cross-border Houthi missile/UAV strikes.

---

### Tier 1 Maritime Theater Cross-Reference Pointers (Indexed in Tier 3 `extended_corridor` by Home ISO-3)

> Under RSI's Primary-Band Disjoint Storage Rule, multinational naval coalitions operating **directly inside Tier 1 Red Sea / Bab el-Mandeb waters** remain indexed in Tier 3 by command headquarters ISO-3 so sovereign country totals never double-count. They are summarized here strictly as Tier 1 maritime operational pointers:

| RSI Master ID | Canonical Name & Acronym | Home ISO / Band | Verified Mandate & Red Sea Role (as of Dec 2026) | Key Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`) |
| :--- | :--- | :---: | :--- | :--- |
| `RSI-ACT-GRC-001` | **EUNAVFOR Operation ASPIDES** (`ASPIDES`) | `GRC` *(Larissa OHQ)* / `extended_corridor` | Defensive EU naval operation launched Feb 2024 and extended through **Feb 2027** (EEAS official). Provides close escort and defensive air/missile interception for commercial shipping across Red Sea, Bab el-Mandeb, and Gulf of Aden. | Exact real-time number of hull escorts deployed on station on any given day (operational security / national rotations). |
| `RSI-ACT-BHR-001` | **Combined Maritime Forces — CTF 151 & CTF 153** (`CMF`) | `BHR` *(Manama HQ)* / `extended_corridor` | Multinational naval partnership co-located with U.S. 5th Fleet in Bahrain. **CTF 153** (est. Apr 2022) covers Red Sea, Bab el-Mandeb, and Gulf of Aden maritime security; **CTF 151** covers counter-piracy in Gulf of Aden / Somali Basin. | Exact current member-nation count (sources diverge between 34 and 47 nations depending on recent accessions — **NEEDS DIRECT `combinedmaritimeforces.com` SNAPSHOT**) and live ship count. |
| `RSI-ACT-USA-001` | **U.S. Central Command & U.S. 5th Fleet** (`CENTCOM` / `NAVCENT`) | `USA` / `extended_corridor` | U.S. combatant command & naval component (headquartered in Bahrain) leading regional maritime defense, Freedom of Navigation, and *Operation Prosperity Guardian* coordination across Bab el-Mandeb, Red Sea, and Gulf of Aden. | Exact real-time carrier/destroyer disposition in the Red Sea and independent verification of claimed 2026 strike damage to NSA Bahrain facilities (**UNVERIFIED / NEEDS PRIMARY SOURCE**). |

---

# PART II — TIER 2 ADDITIONS: ERITREAN REGION / HORN & UPPER NILE COMPLEX (`eritrean_region_11`)

> **Included Additional Sovereign ISO-3 States (4):** `ETH`, `SSD`, `UGA`, `KEN`.  
> **Aggregation Rule:** Combined with the 7 Tier 1 littoral states via deduplicated views (`v_events_region11`) to form the 11-state Eritrean Region without double-counting.

---

## 8. Ethiopia (`ETH`)

### 8.1 `RSI-ACT-ETH-001` — Ethiopian National Defense Force (`ENDF`)
- **Canonical Name & Acronym:** Ethiopian National Defense Force (`ENDF`); primary branches: Ethiopian Ground Forces (regional commands), Ethiopian Air Force (`ETAF`), Republican Guard, and developing/nascent Ethiopian Navy cadre (headquartered inland without sovereign coastline).
- **Category:** `state_military` (Sovereign ISO-3: `ETH`; Band: `eritrean_region_11`).
- **Command & Control / Theater:**
  - *Verified Facts:* Constitutional Commander-in-Chief is Prime Minister Abiy Ahmed; civilian Minister of Defense is **Aisha Mohammed** (re-appointed May 2024); Chief of the General Staff is **Field Marshal Birhanu Jula** (in office since November 2020). Institutional rule: separate the civilian executive/Prosperity Party, General Staff, and regional state security auxiliaries. Active multi-front reporting theaters in 2025–2026 span Tigray (renewed major fighting following collapse of the 2022 Pretoria Agreement framework), Amhara (ongoing counterinsurgency against Fano/AFNM since mid-2023), Oromia (counterinsurgency against OLA), Afar, Benishangul-Gumuz, and Ethiopian contingent contributions to `AUSSOM` Sector 3 in Somalia (never double-count ENDF AUSSOM units under both `ENDF` and `AUSSOM`).
  - *External Support & Alignments (Claim vs. Fact):* Verified Facts: ENDF operates in coordination with pro-federal Tigray Peace Forces (`RSI-ACT-ETH-004`) and regional state police/militia bodies. Attributed Claims / Unverified: Open-source ADS-B cargo-flight analyses and press allegations attributing specific 2025–2026 UCAV deliveries or airlift pipelines to the UAE, Turkey, Iran, or China are officially unconfirmed in detail by Addis Ababa; specific weapon-transfer quantities and ongoing foreign logistics contracts remain **ATTRIBUTED CLAIMS / UNVERIFIED — NEEDS PRIMARY SOURCE** unless corroborated by physical imagery or official export records.
- **Documented Capabilities:**
  - *Verified Facts:* Large combined-arms conventional land force (armored/mechanized brigades with T-72/T-55 MBTs, BMP-1 IFVs, MRAPs, 122mm/155mm towed/self-propelled artillery, BM-21/MLRS rockets), fixed-wing combat aviation (`ETAF` Su-27, Su-25/MiG-23 legacy fleets), documented armed UCAV ISR/strike capabilities (including Turkish Bayraktar TB2 and attributed Chinese/Iranian UCAV types documented in prior conflict imagery), and legacy/medium-range air defense (S-125, Pantsir-S1).
  - *Force Strength:* Wartime mobilization, attrition, and reserve integration make exact active-duty personnel totals opaque; current active headcount is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-A2` (A2 Highway: Addis Ababa – Dessie – Weldiya – Alamata – Mekelle & Tigray–Amhara–Afar Escarpments), `RSI-COR-MIL-BADME` (Mereb / Badme – Zalambessa – Irob Border Axis), `RSI-COR-MIL-ASSAB-BURE` (Bure – Assab Danakil Corridor), `RSI-COR-MIL-AMHARA-HIGHLANDS`, `RSI-COR-MIL-OROMIA`, `RSI-COR-MIL-OGADEN`, `RSI-COR-ECON-DJI` (Addis–Djibouti Railway/Highway), `RSI-COR-ECON-BERBERA`, `RSI-COR-ECON-LAPSSET`.
  - *Key Chokepoints & Nodes:* Bishoftu (Harar Meda Air Base), Addis Ababa Bole Intl, Bahir Dar Air Base, Mekelle Airport, Modjo Dry Port, Weldiya highway junction, Mille–Galafi (Djibouti trade lifeline), Moyale (Kenya border), Grand Ethiopian Renaissance Dam (`GERD`, Benishangul-Gumuz).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for leadership (PM Abiy Ahmed, Defense Minister Aisha Mohammed, Field Marshal Birhanu Jula), multi-front operations across Tigray/Amhara/Oromia, and core conventional/UCAV capabilities; `authenticated_claim_uncorroborated` for federal battlefield casualty/clearance statements and rival claims of airbase aircraft destruction (e.g., Nov 2026 Fano claim of a drone strike on a Su-27 at Bahir Dar lacks independent satellite confirmation — **UNVERIFIED / NEEDS PRIMARY SOURCE**).
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Audited active-duty strength and reserve mobilization scale; (2) exact serviceable fleet counts of Su-27 and UCAV airframes; (3) real-time control lines in Tigray, Amhara, and Oromia; (4) verified status of Ethiopian Navy personnel/training agreements without sovereign port access.

### 8.2 `RSI-ACT-ETH-002` — Tigray Defense Forces (`TDF`)
- **Canonical Name & Acronym:** Tigray Defense Forces (`TDF`).
- **Category:** `rebel_insurgent` (Sovereign ISO-3: `ETH`; Band: `eritrean_region_11`; `Administration Note`: Armed wing aligned with the TPLF Debretsion-led faction; separate military operational command from political party offices).
- **Command & Control / Theater:**
  - *Verified Facts:* Regional military force formed during the 2020–2022 Tigray War; partially demobilized following the November 2022 Pretoria Agreement before re-mobilizing amid the breakdown of Pretoria implementation and renewed large-scale fighting in northern Ethiopia in late 2026 (including offensives across parts of Tigray, Afar, and Amhara borders). Founding military pillar of the September 2026 anti-government umbrella coalition (`EPFAS` / Coalition for Survival). Historical reporting areas include Eastern Tigray (Irob, Zalambessa, Adigrat), Central Tigray, North Western Tigray, and Southern Tigray.
  - *External Backing / Alignment (Claim vs. Fact):* Attributed Claims / Contested: Ethiopian federal government accusations and analytical assessments alleging tactical border-zone alignment or coordination between TDF/TPLF and Eritrea (`EDF`) near Badme/northern borderlands are officially unconfirmed or denied by Asmara; absent independently corroborated primary proof, cross-border operational coordination remains **ATTRIBUTED CLAIM / UNVERIFIED — NEEDS PRIMARY SOURCE**.
- **Documented Capabilities:**
  - *Verified Facts:* Veteran highland light-infantry formations experienced in mountain maneuver, road-corridor interdiction, and positional defense, supplemented by captured/retained artillery, mortars, rocket launchers, technical vehicles, and anti-aircraft guns/MANPADS.
  - *Force Strength & Advanced Assets:* Exact 2026 re-mobilized fighter numbers, post-Pretoria heavy-armor retention, and reported 2026 tactical drone acquisition/employment are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-A2` (Tigray escarpment / Alamata–Mekelle axis), `RSI-COR-MIL-BADME` (Mereb – Badme – Zalambessa – Irob border axis).
  - *Key Chokepoints & Nodes:* Zalambessa, Irob / Alitena, Rama, Adigrat, Mekelle approaches, Shire / North Western Tigray road junctions, Alamata / Southern Tigray escarpment.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for existence, breakdown of Pretoria demobilization, renewed 2026 fighting with ENDF, and participation in the September 2026 multi-group opposition coalition; `authenticated_claim_uncorroborated` for belligerent territorial claims and casualty numbers.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active mobilized manpower as of Dec 31, 2026; (2) named operational corps commanders and command cohesion following 2024–2026 internal TPLF/Tigray political splits; (3) independent confirmation of claimed tactical UAV capabilities and any external resupply.

### 8.3 `RSI-ACT-ETH-003` — Tigray People's Liberation Front (`TPLF`)
- **Canonical Name & Acronym:** Tigray People's Liberation Front (`TPLF`).
- **Category:** `political_militia` *(political-military party structure directing mobilization; strictly separated from TDF operational military command and from rival Tigrayan political/caretaker offices)* (Sovereign ISO-3: `ETH`; Band: `eritrean_region_11`; `Administration Note`: Hardline/Debretsion-aligned TPLF faction contesting federal authority in Tigray).
- **Command & Control / Theater:**
  - *Verified Facts:* Historic dominant political organization in Tigray led by Chairman Debretsion Gebremichael (following the 2024–2025 internal party rift with former Interim Regional Administration President Getachew Reda, who subsequently formed `Simret`). Reasserted hardline control in Tigray during 2025–2026 amid breakdown of the Pretoria Agreement and renewed armed confrontation with Addis Ababa. Maintains party executive committee, mobilization committees, and regional media infrastructure (*Tigrai TV*).
  - *Editorial Separation Rule:* Resolve every party endorsement or administrative proclamation against the exact issuing office and date; record rival federal/caretaker mandates separately.
- **Documented Capabilities:**
  - *Verified Facts:* Political-administrative mobilization network, woreda-level organizational cells, regional broadcast communications, and coalition diplomacy (co-architect of September 2026 anti-federal coalition). Does not field heavy weaponry independently of `TDF` (`RSI-ACT-ETH-002`).
  - *Active Membership & Financial Base:* Current audited party membership and diaspora fundraising figures are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-A2`, `RSI-COR-MIL-BADME`.
  - *Key Chokepoints & Nodes:* Tigray highland administrative centers (Mekelle, Adigrat, Axum, Shire — present administrative control contested/fluid).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for Debretsion Gebremichael leadership, split with Getachew Reda, and breakdown of Pretoria political track in 2025–2026; `contested_or_disproven` / `single_source_unverified` for competing claims of legitimate regional presidency.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified legal registration status with the National Election Board of Ethiopia (NEBE) as of Dec 2026; (2) exact civil-military authority boundaries between TPLF Executive Committee and TDF field commanders.

### 8.4 `RSI-ACT-ETH-004` — Tigray Peace Forces (`TPF`)
- **Canonical Name & Acronym:** Tigray Peace Forces (`TPF`).
- **Category:** `political_militia` (Sovereign ISO-3: `ETH`; Band: `eritrean_region_11`; `Administration Note`: Pro-federal / anti-TPLF Tigrayan armed faction formed in 2025 from splintered/dissident Tigrayan fighters cooperating with ENDF).
- **Command & Control / Theater:**
  - *Verified Facts:* Splinter Tigrayan armed faction emerging in 2025 in opposition to the Debretsion-led TPLF faction and cooperating with federal authorities/ENDF in northern Ethiopia (documented in Africa Center for Strategic Studies, HRW, and regional press reporting). Reporting areas include Southern Tigray, Afar–Tigray borderlands, and North Western Tigray (Badme approaches).
  - *Leadership & Caretaker Role Verification:* Regional media reports identify Brig. Gen. Gebre-Egziabher Beyene Hailu ("Wedi Antiru") as commander and associate TPF with an October 2026 federal caretaker structure in Tigray; exact statutory decree and formal command authority over federal caretaker security offices remain **NEEDS PRIMARY OFFICIAL DECREE CONFIRMATION / PARTIALLY UNVERIFIED**.
- **Documented Capabilities:**
  - *Verified Facts:* Light infantry and local-terrain reconnaissance units operating in coordination with ENDF formations.
  - *Force Strength & Heavy Equipment:* Active combatant count and independent weaponry inventory are **UNVERIFIED / NEEDS PRIMARY SOURCE** (prior TDF service does not establish transfer of formal brigade assets).
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-A2`, `RSI-COR-MIL-BADME`.
  - *Key Chokepoints & Nodes:* Southern Tigray (Alamata / Rayya corridor), Afar–Tigray borderlands, North Western Tigray border zones.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for emergence as an anti-TPLF Tigrayan armed faction aligned with federal efforts (Africa Center / HRW / regional wires); `single_source_unverified` for exact troop numbers, formal caretaker decrees, and independent operational capacity without ENDF support.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active headcount; (2) primary official publication of federal caretaker appointments and duration; (3) independent verification of command cohesion and territorial holdings.

### 8.5 `RSI-ACT-ETH-005` — Tigray Democratic Solidarity (`Simret`)
- **Canonical Name & Acronym:** Tigray Democratic Solidarity (`Simret`).
- **Category:** `political_militia` *(LEGACY v1.3 REGISTER CATEGORY — CRITICAL EDITORIAL FLAG: Primary open-source profile indicates a **non-combatant political party** founded by former Tigray Interim President Getachew Reda in 2025; retains v1.3 index slot strictly for political-alignment context and must NOT be coded as an armed combatant force absent verified armed-wing evidence)* (Sovereign ISO-3: `ETH`; Band: `eritrean_region_11`; `Administration Note`: Tigrayan opposition political party aligned against Debretsion's TPLF).
- **Command & Control / Theater:**
  - *Verified Facts:* Political party led by Getachew Reda (former TPLF spokesperson and former Tigray Interim Regional Administration President), formed following the 2024–2025 TPLF internal split. Reporting areas span Tigray Region and Addis Ababa. Distinguish party council offices from any federal or caretaker municipal appointments held individually by party members.
- **Documented Capabilities:**
  - *Verified Facts:* Political organizing, media engagement, and federal-level diplomatic participation. **No verified independent armed wing.**
  - *Membership Count:* Reported founding membership numbers (e.g., ~5,600 cited in secondary wikis) are **UNVERIFIED / NEEDS PRIMARY SOURCE** (requires official NEBE filing).
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-A2` (political/administrative context only — Mekelle–Addis Ababa corridor).
  - *Key Chokepoints & Nodes:* Mekelle, Addis Ababa (political offices only).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for existence as a political party led by Getachew Reda; **RECOMMENDED RECLASSIFICATION** out of armed-actor combatant counts unless independent evidence of an armed wing emerges.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Official NEBE registration and audited membership count; (2) primary official verification of any formal caretaker administration roles held in late 2026; (3) confirmation that no armed militia reports to Simret party organs.

### 8.6 `RSI-ACT-ETH-006` — Amhara Fano National Movement (`AFNM`)
- **Canonical Name & Acronym:** Amhara Fano National Movement (`AFNM`).
- **Category:** `rebel_insurgent` (Sovereign ISO-3: `ETH`; Band: `eritrean_region_11`; `Administration Note`: Umbrella political-military insurgent structure emerging across Amhara Fano commands in 2026).
- **Command & Control / Theater:**
  - *Verified Facts:* Prominent Amhara insurgent movement consolidating regional Fano commands (Gojjam, Gondar, Wollo, Shewa) that have waged an intense insurgency against the ENDF since mid-2023. Senior leader **Zemene Kassie** has served as a prominent public figure and spoke in September 2026 announcing the multi-group anti-government coalition (`EPFAS` / Coalition for Survival). Historical reporting areas cover West/East Gojjam, Gondar zones, North/South Wollo, and North Shewa.
  - *Merger Verification Caveat:* Verify each regional Fano signatory to merger charters separately; a public unity announcement does **not** guarantee unified operational command across all localized Fano cells (see `RSI-ACT-ETH-007`).
- **Documented Capabilities:**
  - *Verified Facts:* Light infantry guerrilla warfare, rural highway ambushes, urban raids, captured small arms, mortars, PKM/DShK heavy machine guns, RPGs, and former regional special-forces military leadership/tactics.
  - *Force Strength & Drone Claims:* Active combatant strength across merged commands is **UNVERIFIED / NEEDS PRIMARY SOURCE**. Late-2026 AFNM claims of a drone strike destroying an Ethiopian Air Force Su-27 at Bahir Dar Air Base remain **ATTRIBUTED CLAIM / UNVERIFIED — NEEDS PRIMARY SOURCE** (requires independent satellite imagery or multi-source technical confirmation).
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-AMHARA-HIGHLANDS` (Amhara Highland Insurgency Belt: Gojjam – Gondar – Wollo – North Shewa), `RSI-COR-MIL-A2` (Addis – Dessie – Weldiya highway flank).
  - *Key Chokepoints & Nodes:* Bahir Dar approaches, Gondar–Metema highway (Sudan border), Debre Markos / Gojjam trunk road, Dessie–Weldiya (A2 corridor), Debre Berhan / North Shewa approaches to Addis Ababa.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for AFNM existence, Zemene Kassie leadership visibility, ongoing insurgency against ENDF, and September 2026 coalition declaration; `authenticated_claim_uncorroborated` for specific strike claims (including Bahir Dar Air Base) and territorial control percentages.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified command-and-control compliance of all Gondar, Wollo, Gojjam, and Shewa commands under AFNM; (2) audited fighter headcount; (3) independent verification of claimed UAV strike capability and external supply lines.

### 8.7 `RSI-ACT-ETH-007` — Decentralized Amhara Fano Militias (`Fano`)
- **Canonical Name & Acronym:** Decentralized Amhara Fano Militias (`Fano` — non-centralized woreda/zonal community and volunteer insurgent cells operating outside or autonomously alongside `AFNM`).
- **Category:** `communal_militia` (Sovereign ISO-3: `ETH`; Band: `eritrean_region_11`).
- **Command & Control / Theater:**
  - *Verified Facts:* Localized volunteer, youth, and ex-regional-security militia groups across Amhara woredas (Gojjam, Gondar, Wollo, North Shewa). Editorial rule: local groups can share the "Fano" label without reporting to a permanent central hierarchy; never attribute autonomous woreda-level actions to `AFNM` central command without direct attribution.
- **Documented Capabilities:**
  - *Verified Facts:* Localized guerrilla ambushes, rural checkpoint control, small arms, and community-sustained logistics.
  - *Force Strength:* Aggregate headcount across decentralized cells is **UNVERIFIED / NEEDS PRIMARY SOURCE** (must never be summed with `AFNM` figures to avoid double-counting).
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-AMHARA-HIGHLANDS`.
  - *Key Chokepoints & Nodes:* Secondary rural road networks across North Wollo, North Shewa, East/West Gojjam, and Gondar zones.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for decentralized nature of grassroots Fano mobilization; `single_source_unverified` for specific woreda-level command rosters and clash casualty reports.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Exact proportion of local Fano units formally subordinated to `AFNM` vs. remaining autonomous; (2) verified combatant count.

### 8.8 `RSI-ACT-ETH-008` — Amhara Regional Security & Militia Forces (`ARF` / `Amhara Police`)
- **Canonical Name & Acronym:** Amhara Regional Security & Militia Forces (`ARF`, Amhara Regional Police, and pro-government local kebele/woreda militias).
- **Category:** `regional_state_force` (Sovereign ISO-3: `ETH`; Band: `eritrean_region_11`; `Administration Note`: Amhara Regional State executive, Prosperity Party–Amhara branch; reconstituted following April 2023 federal dissolution/integration of Regional Special Forces).
- **Command & Control / Theater:**
  - *Verified Facts:* Reports to the Amhara Regional State government in Bahir Dar and operates alongside ENDF garrisons in major urban centers (Bahir Dar, Gondar City, Dessie, Debre Berhan). Distinguish regular regional police, regional executive officials, and local anti-insurgent militia auxiliaries.
- **Documented Capabilities:**
  - *Verified Facts:* Urban policing, checkpoint security, light small-arms infantry militias, and local intelligence support to ENDF counterinsurgency operations.
  - *Force Strength:* Active loyal headcount (accounting for 2023–2026 defections and attrition) is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-AMHARA-HIGHLANDS`, `RSI-COR-MIL-A2`.
  - *Key Chokepoints & Nodes:* Bahir Dar, Gondar City, Dessie, Debre Berhan urban security perimeters.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for 2023 dissolution of Amhara Special Forces and reconstitution of regional police/militias; `single_source_unverified` for active manpower and rural operational reach outside garrison towns.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active personnel strength; (2) attrition/defection rates.

### 8.9 `RSI-ACT-ETH-009` — Afar National Unity Revolutionary Front / Afar Revolutionary Democratic Unity Front (`ANURF` / `ARDUF` / `Ugugumo`)
- **Canonical Name & Acronym:** Afar National Unity Revolutionary Front (`ANURF` / `ANRUF`) / Afar Revolutionary Democratic Unity Front (`ARDUF`; historically associated with `Ugugumo`). *(Editorial rule: preserve exact acronym, language, and signatory of each original declaration without merging distinct splinter factions.)*
- **Category:** `rebel_insurgent` (Sovereign ISO-3: `ETH`; Band: `eritrean_region_11`).
- **Command & Control / Theater:**
  - *Verified Facts:* Historic Afar ethno-nationalist insurgent/opposition movement operating in arid northeastern Afar borderlands (Kilbati Rasu / Zone 2, Abala–Erebti–Dallol areas). Documented by Africa Center for Strategic Studies and regional wires as a signatory/participant in the September 2026 multi-regional opposition coalition (`EPFAS` / Coalition for Survival).
  - *Leadership Verification:* Open-source reference compilations cite Ibrahim Osman Aliyu as chairman; exact factional unity between `ARDUF` and `ANURF` signatures in 2026 requires primary declaration verification (**NEEDS PRIMARY SOURCE VERIFICATION**).
- **Documented Capabilities:**
  - *Verified Facts:* Small desert-adapted light-infantry guerrilla units relying on arid-terrain mobility and small arms.
  - *Force Strength:* Active combatant headcount is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-ASSAB-BURE` (Danakil proximity), `RSI-COR-ECON-DJI` (broader Afar strategic corridor — no verified operational control over the Addis–Djibouti trunk).
  - *Key Chokepoints & Nodes:* Abala, Erebti, Dallol / Kilbati Rasu (Zone 2) Afar–Tigray escarpment approaches.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for historical existence and 2026 opposition coalition participation (Africa Center / regional wires); `single_source_unverified` for active combat strength, exact operational activity level, and relationship with external regional states.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active manpower and weaponry; (2) primary-text verification of `ANURF` vs. `ARDUF` organizational continuity; (3) confirmed battlefield engagements in 2026.

### 8.10 `RSI-ACT-ETH-010` — Afar Regional State Security Forces (`Afar Regional Police / Militia`)
- **Canonical Name & Acronym:** Afar Regional State Security Forces (Afar Regional Police and community/pastoralist defense militias).
- **Category:** `regional_state_force` (Sovereign ISO-3: `ETH`; Band: `eritrean_region_11`; `Administration Note`: Afar Regional State government, Semera — Prosperity Party–Afar branch).
- **Command & Control / Theater:**
  - *Verified Facts:* Reports to the Afar Regional State executive in Semera (check effective dates of federal reassignments post-2023 Special Forces restructuring before grouping all police/paramilitary elements under one office). Reporting regions cover Semera, Mille, the Galafi/Djibouti transport corridor, the Afar–Tigray borderlands, and contested kebeles along the Afar–Somali regional boundary (where renewed clashes and displacement occurred in late 2026).
- **Documented Capabilities:**
  - *Verified Facts:* Regional policing, highway escort/security along the Mille–Galafi corridor, and pastoralist light-arms self-defense units.
  - *Force Strength:* Current active personnel strength is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-ECON-DJI` (Addis Ababa – Awash – Mille – Galafi – Djibouti lifeline), `RSI-COR-MIL-ASSAB-BURE` (Afar–Eritrea border corridor), `RSI-COR-MIL-A2` (eastern escarpment interface).
  - *Key Chokepoints & Nodes:* Semera, Mille road junction, Galafi border crossing (Djibouti), Awash railway/road choke, contested Afar–Somali kebeles (Sitti/Zone 3 interface).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for Afar regional security structure and late-2026 Afar–Somali borderland clashes (Addis Standard); `single_source_unverified` for active manpower and specific unit dispositions along the Tigray and Eritrea frontiers.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active regional police and militia strength; (2) exact federal-vs.-regional command integration along the Djibouti highway and Eritrea frontier.

### 8.11 `RSI-ACT-ETH-011` — Oromo Liberation Army (`OLA` / `WBO`)
- **Canonical Name & Acronym:** Oromo Liberation Army (`OLA`; Oromo: *Waraana Bilisummaa Oromoo* / `WBO`; designated by the Ethiopian government as `OLF-Shane`, a state label distinct from the group's self-designation).
- **Category:** `rebel_insurgent` (Sovereign ISO-3: `ETH`; Band: `eritrean_region_11`).
- **Command & Control / Theater:**
  - *Verified Facts:* Armed insurgent movement that split from the political Oromo Liberation Front (`OLF`) in 2018; led by Commander-in-Chief Kumsa Diriba ("Jaal Marroo") with decentralized zonal commands across Western, Central, and Southern Oromia (West/East Wollega, North/West/East Shewa, Arsi, West Arsi, Guji, West Guji). Note that a splinter faction signed a December 2024 peace/integration deal with the Oromia regional government — distinguish negotiating splinter delegates from central/zonal `OLA` commands. Verified by CFR, Africa Center, and regional wires as continuing insurgent operations in 2025–2026 and joining the September 2026 multi-group opposition coalition (`EPFAS`).
- **Documented Capabilities:**
  - *Verified Facts:* Mobile rural guerrilla formations operating in forested/highland terrain, small arms, RPGs, light mortars, highway ambushes, and localized administrative disruption/extortion in rural woredas.
  - *Force Strength:* Open-source estimates of fighter totals vary wildly across decentralized zonal commands and are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-OROMIA` (Oromia Western & Southern Insurgency Corridors: Wollega – Shewa – Arsi – Guji), `RSI-COR-ECON-LAPSSET` (southern Oromia / Moyale–Kenya road approaches).
  - *Key Chokepoints & Nodes:* Nekemte–Assosa western highway (Wollega), North/West Shewa road approaches to Addis Ababa, Guji/Borana southern transit corridors toward Moyale.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for Kumsa Diriba leadership, 2018 OLF split, December 2024 splinter deal, ongoing insurgency in Oromia, and September 2026 opposition coalition participation; `authenticated_claim_uncorroborated` for OLA battlefield control claims and government attribution of all rural violence in Oromia to `OLF-Shane` without independent investigation.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active combatant count post-Dec 2024 splinter defections; (2) actual command control of central leadership over autonomous zonal cells; (3) independent verification of operational coordination with `AFNM` or `TDF` under `EPFAS`.

### 8.12 `RSI-ACT-ETH-012` — Oromia Regional Security & Anti-Riot Forces (`Oromia Police` / Reorganized `OSF`)
- **Canonical Name & Acronym:** Oromia Regional Security & Anti-Riot Forces (Oromia Regional Police, anti-riot units, and community defense militias following the 2023 federal restructuring of Regional Special Forces / `OSF`).
- **Category:** `regional_state_force` (Sovereign ISO-3: `ETH`; Band: `eritrean_region_11`; `Administration Note`: Oromia Regional State government — Prosperity Party–Oromia branch).
- **Command & Control / Theater:**
  - *Verified Facts:* Reports to the Oromia Regional State executive; operates across Oromia urban centers and rural highways (Adama, Nekemte, Shashamane, Arsi, Guji, North Shewa, and the Moyale borderlands). Involved in internal counterinsurgency alongside ENDF and periodic inter-regional borderland security friction (including late-2026 clashes along the Oromia–Somali border around Moyale). Attribute zonal, community, and regional statements separately.
- **Documented Capabilities:**
  - *Verified Facts:* Regional police, anti-riot paramilitary detachments, technical/patrol vehicles, and localized kebele militias.
  - *Force Strength:* Current post-restructuring active headcount is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-OROMIA`, `RSI-COR-ECON-LAPSSET` (Moyale border crossing), `RSI-COR-ECON-DJI` (Modjo–Adama–Awash rail/road trunk).
  - *Key Chokepoints & Nodes:* Adama, Modjo Dry Port, Nekemte, Moyale (Ethiopia–Kenya border), highways radiating from Addis Ababa.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for 2023 Special Forces restructuring, regional policing mandate, and Moyale border friction; `single_source_unverified` for active manpower and unit-level deployment rosters.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active personnel strength; (2) exact operational responsibility boundaries between Oromia Regional Police and ENDF in Wollega, Guji, and Moyale.

### 8.13 `RSI-ACT-ETH-013` — Somali Regional State Security Forces (`Liyu Police` / `SRS Regional Police`)
- **Canonical Name & Acronym:** Somali Regional State Security Forces (historically `Liyu Police` / restructured Somali Regional State Police & Regional Security Forces).
- **Category:** `regional_state_force` (Sovereign ISO-3: `ETH`; Band: `eritrean_region_11`; `Administration Note`: Somali Regional State of the Federal Democratic Republic of Ethiopia, capital Jijiga — **strictly indexed under `ETH`, NEVER conflated with `SOM`**, regardless of shared Somali language).
- **Command & Control / Theater:**
  - *Verified Facts:* Reports to the Somali Regional State executive in Jijiga (Prosperity Party–Somali Region branch), subject to 2023 federal Special Forces restructuring directives. Operates across Ethiopia's Somali Region (Jijiga, Gode, Dollo, Tog Wajaale approaches, Afar–Somali contested border kebeles, Moyale borderlands, and Ethiopia–Somalia border counter-Al-Shabaab defense).
- **Documented Capabilities:**
  - *Verified Facts:* Light motorized regional police/paramilitary units experienced in semi-arid counterinsurgency and border-patrol operations along the Somalia frontier.
  - *Force Strength:* Post-2023 restructuring active headcount is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-OGADEN`, `RSI-COR-ECON-BERBERA` (Tog Wajaale – Jijiga – Dire Dawa trade axis), `RSI-COR-ECON-LAPSSET` (Moyale border interface).
  - *Key Chokepoints & Nodes:* Jijiga, Tog Wajaale (Somalia/Berbera trade crossing), Ferfer / Dollo (Ethiopia–Somalia border), Afar–Somali border kebeles, Moyale.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for institutional status under Ethiopia (`ETH`), 2023 restructuring framework, and 2026 borderland clashes along the Afar–Somali and Oromia–Somali frontiers; `single_source_unverified` for current armed headcount and exact degree of integration into federal police/ENDF.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active personnel strength post-restructuring; (2) exact chain of command during inter-regional clashes in Sitti and Moyale.

### 8.14 `RSI-ACT-ETH-014` — Ogaden National Liberation Front (`ONLF` / `JWXO`)
- **Canonical Name & Acronym:** Ogaden National Liberation Front (`ONLF`; Somali: *Jabhadda Wadaniga Xoreynta Ogaadeeniya* / `JWXO`).
- **Category:** `rebel_insurgent` *(v1.3 register classification; CRITICAL NUANCE: signed a 2018 peace agreement and operated primarily as a legal political party in Ethiopia thereafter — separate the legal political bureau from older insurgency records and from any 2026 coalition signatory faction!)* (Sovereign ISO-3: `ETH`; Band: `eritrean_region_11`).
- **Command & Control / Theater:**
  - *Verified Facts:* Historic Somali-Ethiopian self-determination movement that signed the October 2018 Asmara Peace Agreement with Addis Ababa to transition to peaceful political participation. Open-source reporting (Africa Center / Reuters syndication, Sep–Nov 2026) documented an ONLF faction joining the September 2026 multi-group opposition coalition (`EPFAS` / Coalition for Survival). Internal leadership/factional splits between the legal political wing and coalition signatories require strict per-statement verification.
- **Documented Capabilities:**
  - *Verified Facts:* Political party organization and regional/diaspora advocacy networks.
  - *Residual Armed Capability:* Whether any ONLF faction currently fields active armed combatants inside Ethiopia's Somali Region as of Dec 31, 2026 is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-OGADEN` (historical/political theater reference only — zero verified ONLF territorial or corridor control).
  - *Key Chokepoints & Nodes:* Jijiga, Somali Region / Ogaden borderlands (political constituency context).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for 2018 peace deal and September 2026 citation among `EPFAS` signatories; `single_source_unverified` / `contested_or_disproven` for any active armed capability or unified ONLF party endorsement of armed struggle.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified internal party status (which named ONLF officers signed `EPFAS` vs. dissented); (2) any independently corroborated evidence of active armed fighters.

### 8.15 `RSI-ACT-ETH-015` — Benishangul People's Liberation Movement (`BPLM`)
- **Canonical Name & Acronym:** Benishangul People's Liberation Movement (`BPLM`). *(Note: tracked alongside the separate **Gumuz People's Democratic Movement [`GPDM`]** — constellation ID `eth-gumuz` — which is also cited among the seven members of the September 2026 opposition coalition; keep `BPLM` and `GPDM` strictly distinct.)*
- **Category:** `rebel_insurgent` (Sovereign ISO-3: `ETH`; Band: `eritrean_region_11`).
- **Command & Control / Theater:**
  - *Verified Facts:* Localized ethno-nationalist insurgent movement operating in Ethiopia's western Benishangul-Gumuz Region (Assosa, Kamashi, Metekel zones bordering Sudan's Blue Nile State). Documented by Africa Center for Strategic Studies (Nov 2026) and wire reporting as one of the seven signatories to the September 2026 anti-government alliance (`EPFAS`). Resolve spelling variants and faction signatures against original correspondence dates.
- **Documented Capabilities:**
  - *Verified Facts:* Small-scale rural guerrilla and cross-border woodland insurgent tactics using small arms.
  - *Force Strength & Casualty Claims:* Active combatant strength is **UNVERIFIED / NEEDS PRIMARY SOURCE** *(all unverified legacy secondary fatality statistics from earlier drafts are strictly excluded)*.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-NILE-BLUE` (Ethiopia–Sudan Blue Nile border interface).
  - *Key Chokepoints & Nodes:* Assosa, Metekel, Kamashi, Kurmuk border crossing (Sudan–Ethiopia frontier), perimeter approaches toward the Grand Ethiopian Renaissance Dam (`GERD` — heavily garrisoned by ENDF; no verified BPLM capacity to seize GERD).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for existence in Benishangul-Gumuz and inclusion in the September 2026 `EPFAS` coalition roster; `single_source_unverified` for named operational commanders, active fighter strength, and alleged cross-border interactions with Sudanese belligerents (SAF/RSF/SPLM-N) near Kurmuk.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active leadership roster and manpower for both `BPLM` and `GPDM`; (2) independent corroboration of any cross-border arms or sanctuary links with Sudan's Blue Nile conflict.

### 8.16 `RSI-ACT-ETH-016` — Ethiopian Peoples' Forces Alliance for Survival (`EPFAS` / `Coalition for Survival`)
- **Canonical Name & Acronym:** Ethiopian Peoples' Forces Alliance for Survival (`EPFAS`; also reported in wire coverage as *Ethiopian Peoples' Forces Coalition for Survival* / *Alliance for Survival*).
- **Category:** `rebel_insurgent` *(political-military umbrella declaration — NOT a single unified army)* (Sovereign ISO-3: `ETH`; Band: `eritrean_region_11`).
- **Command & Control / Theater:**
  - *Verified Facts:* Anti-federal coalition announced on **September 20, 2026** (statement read publicly by Amhara Fano leader Zemene Kassie), bringing together seven named opposition/armed organizations: `TPLF`/`TDF`, `AFNM` (Fano), `OLA`, `ONLF`, `ARDUF`/`ANURF`, `BPLM`, and `GPDM` (Gumuz People's Democratic Movement).
  - *Strict Claim-vs.-Fact Rule:* Record each signatory separately. A political coalition declaration proves **shared rhetorical opposition**, **never** unified battlefield command, shared logistics, or resolution of deep historical and territorial rivalries (e.g., Amhara–Tigray disputes over Western/Southern Tigray or Amhara–Oromo friction).
- **Documented Capabilities:**
  - *Verified Facts:* Political-messaging coordination and parallel multi-regional pressure stretching ENDF deployments across simultaneous theaters.
  - *Joint Operational Command:* Existence of an integrated joint military staff, shared command-and-control communications, or pooled combat units is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* Spans the non-contiguous theaters of its constituent signatories (`RSI-COR-MIL-A2`, `RSI-COR-MIL-BADME`, `RSI-COR-MIL-AMHARA-HIGHLANDS`, `RSI-COR-MIL-OROMIA`, `RSI-COR-MIL-OGADEN`, `RSI-COR-MIL-NILE-BLUE`) — do **not** render as a contiguous controlled zone.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for the September 20, 2026 public announcement and named seven-group roster (Reuters, Africa Center, Addis Standard); `authenticated_claim_uncorroborated` for claims of unified military operations.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Independent corroboration of any joint battlefield operation executed under a unified EPFAS command; (2) internal endorsement verification within split organizations (`ONLF`, `OLA`, decentralized `Fano` cells).

---

## 9. South Sudan (`SSD`)

### 9.1 `RSI-ACT-SSD-001` — South Sudan People's Defence Forces (`SSPDF`)
- **Canonical Name & Acronym:** South Sudan People's Defence Forces (`SSPDF`; formerly Sudan People's Liberation Army / `SPLA`).
- **Category:** `state_military` (Sovereign ISO-3: `SSD`; Band: `eritrean_region_11`).
- **Command & Control / Theater:**
  - *Verified Facts:* Constitutional Commander-in-Chief is President Salva Kiir Mayardit. High-level CDF appointments experienced documented presidential rotations across 2024–2026: President Kiir removed **Gen. Santino Deng Wol** in **December 2024** and appointed **Gen. Dr. Paul Nang Majok** as CDF, then issued a subsequent presidential decree on **May 6, 2026** (formal Bilpham HQ handover on **May 7, 2026**) relieving Gen. Dr. Paul Nang Majok (reassigned to Undersecretary for Veterans' Affairs) and reappointing **Gen. Santino Deng Wol** as SSPDF CDF (corroborated across Eye Radio, SZN, and Sudans Post; leadership `status` remains `disputed` pending primary official South Sudan Gazette / UNMISS text confirmation). Operational theater covers Central Equatoria (Juba), Upper Nile (Malakal, Nasir — where the SSPDF garrison was overrun in March 2025 with >250 personnel killed), Jonglei (Bor, contested 2026 operations across Akobo/Nyirol/Uror/Ayod), Unity State oilfields, and Western Equatoria.
  - *Fragmentation Caveat:* Nominally unified national military under the 2018 Revitalized Peace Agreement (`R-ARCSS`), but structurally fragmented across patronage divisions, delayed unified-force graduation, and allied local militias.
- **Documented Capabilities:**
  - *Verified Facts:* Infantry divisions, legacy Soviet-origin armor/artillery (T-72/T-55, BTRs, towed artillery/BM-21 — serviceability heavily degraded), limited utility/attack helicopter assets (Mi-24/Mi-17 — exact operational airframe availability opaque), and periodic bilateral security/airlift coordination with Uganda (`UPDF`).
  - *Force Strength:* Nominal payroll figures are widely documented as heavily inflated by ghost soldiers and unintegrated militia rolls; actual deployable combat strength is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-ECON-SSD-PIPE` (South Sudan – Port Sudan Crude Oil Export Pipelines: Upper Nile & Unity oilfields to Sudan — vital state revenue artery repeatedly disrupted by Sudan's war and domestic clashes), `RSI-COR-ECON-DJI` / `RSI-COR-ECON-LAPSSET` / `RSI-COR-ECON-NORTHERN` (Juba – Nimule – Uganda/Kenya trade lifeline), `RSI-COR-MIL-NILE-BLUE` (Upper Nile – Sudan border), `RSI-COR-MIL-GREAT-LAKES`.
  - *Key Chokepoints & Nodes:* Juba International Airport, Nimule border crossing (Uganda — primary commercial import artery), Paloch / Upper Nile oilfields, Unity State oilfields, Malakal, Nasir (Sobat River / Ethiopia border), Bor.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for President Salva Kiir supreme command, alternating CDF chronology (Dec 2024 Paul Nang Majok appointment; May 6, 2026 decree reappointing Santino Deng Wol with May 7 Bilpham handover), March 2025 Nasir garrison loss, and 2026 Jonglei clashes (Radio Tamazuj, Eye Radio, SZN, Crisis Group); `single_source_unverified` for official Gazette decree text / UNMISS primary confirmation and exact combat losses.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Primary official South Sudan Gazette decree text / UNMISS confirmation of May 6, 2026 CDF reappointment and current division commanders as of Dec 31, 2026; (2) audited deployable combat manpower vs. nominal payroll; (3) exact current oil-pipeline throughput status (`DPOC` / `GNPOC` lines into Sudan); (4) verified scope and legal mandate of any bilateral Ugandan (`UPDF`) military support inside South Sudan in 2025–2026.
  - *Sanctions & Legal:* Subject to UNSC Resolution 2428 South Sudan arms embargo (renewed annually; monitor UN Panel of Experts reports for embargo violations) and targeted bilateral sanctions on specific individuals (verify exact dated list snapshot).

### 9.2 `RSI-ACT-SSD-002` — Sudan People's Liberation Movement/Army–In Opposition (`SPLM-IO` / `SPLA-IO`)
- **Canonical Name & Acronym:** Sudan People's Liberation Movement/Army–In Opposition (`SPLM-IO` political wing; `SPLA-IO` armed wing — separate political representatives from field commanders and limit spokesperson authority to stated scope).
- **Category:** `rebel_insurgent` *(following collapse of R-ARCSS transitional security implementation, house arrest of leader Riek Machar in March 2025, and renewed 2025–2026 armed hostilities with SSPDF)* (Sovereign ISO-3: `SSD`; Band: `eritrean_region_11`).
- **Command & Control / Theater:**
  - *Verified Facts:* Long-standing leader Dr. **Riek Machar** (former First Vice President under R-ARCSS) was placed under house arrest in Juba in March 2025 following the Nasir garrison attack and stood trial throughout 2026 in a Juba special court facing charges of treason, murder, conspiracy, and crimes against humanity. Public military spokesperson is Col. Lam Paul Gabriel. Reporting areas span Jonglei State (Akobo, Yuai, Pajut, Uror, Nyirol, Ayod, Lankien), Upper Nile (Nasir environs), and Unity State.
  - *Claim vs. Fact (CRITICAL SEPARATION):* The Juba government accuses SPLA-IO leadership of directing the March 2025 Nasir assault jointly with the White Army. During late-2026 court testimony, Riek Machar **denied** commanding or sponsoring the White Army, describing it as a decentralized community defense force. RSI records both the prosecution indictment and Machar's sworn denial as attributed official/legal positions without adjudicating criminal liability.
- **Documented Capabilities:**
  - *Verified Facts:* Light infantry and rural guerrilla formations armed with small arms, RPGs, mortars, and captured SSPDF light weaponry; reliant on seasonal dry-season mobility across Sudd wetlands and Jonglei savannah.
  - *Force Strength:* Active combatant numbers (fragmented across rival sub-factions and incomplete R-ARCSS cantonment sites) are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-ECON-SSD-PIPE` (proximity to Upper Nile / Unity oilfields), `RSI-COR-SOC-UNHCR` (South Sudan–Ethiopia Gambella displacement/border routes).
  - *Key Chokepoints & Nodes:* Akobo, Nasir / Sobat River corridor (Ethiopia Gambella border), Yuai, Lankien, Pajut (Jonglei).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for Riek Machar's March 2025 house arrest, 2026 special-court trial in Juba, and renewed 2025–2026 Jonglei fighting and mass displacement (UN/ICG/Radio Tamazuj/Eye Radio); `contested_or_disproven` / `single_source_unverified` for operational command linkages between detained Juba-based SPLM-IO politicians, field SPLA-IO commanders, and White Army units.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified operational chain of command inside SPLA-IO while Riek Machar remains on trial in Juba; (2) audited active fighter strength; (3) verification of status of previously splintered IO factions (e.g., Kitgwang / Simon Gatwech Dual factions).

### 9.3 `RSI-ACT-SSD-003` — Nuer White Army & Communal Defense Militias (`White Army`)
- **Canonical Name & Acronym:** Nuer White Army & Communal Defense Militias (`White Army` / *Dec in Bor* — **communal mobilization label, NOT a standing centralized military hierarchy**).
- **Category:** `communal_militia` (Sovereign ISO-3: `SSD`; Band: `eritrean_region_11`).
- **Command & Control / Theater:**
  - *Verified Facts:* Decentralized, periodically mobilized Lou and Jikany Nuer armed youth formations organized around local community defense, cattle protection, and spiritual/local convenors across Upper Nile (Nasir, Ulang, Longechuk) and northern/central Jonglei (Akobo, Uror, Nyirol). Confirmed participant in the March 2025 overrun of the Nasir SSPDF garrison and 2026 Jonglei mobilizations/clashes.
  - *Strict Attribution Rule:* Index locally named convenors and county-level mobilizations separately. A shared community label (`White Army`) never proves permanent centralized command by `SPLM-IO` or any single national politician.
- **Documented Capabilities:**
  - *Verified Facts:* Rapid mass mobilization of light-arms infantry youth capable of overwhelming isolated rural garrisons during dry-season surges; equipped primarily with assault rifles, light machine guns, RPGs, and captured garrison weapons.
  - *Force Strength:* Seasonal/crisis surge mobilization numbers fluctuate dramatically and are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-ECON-SSD-PIPE` (northern Upper Nile proximity), `RSI-COR-SOC-UNHCR` (Sobat–Gambella cross-border pastoral/displacement routes).
  - *Key Chokepoints & Nodes:* Nasir, Ulang, Sobat River crossings, Uror, Nyirol, Akobo.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for decentralized communal character, March 2025 Nasir garrison assault, and 2026 Jonglei fighting; `contested_or_disproven` regarding political command attribution (subject of ongoing Juba special court proceedings).
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified mobilization numbers during 2026 Jonglei clashes; (2) independent corroboration of arms-supply provenance for weapons captured or employed at Nasir and in Jonglei.

---

## 10. Uganda (`UGA`)

### 10.1 `RSI-ACT-UGA-001` — Uganda Peoples' Defence Forces (`UPDF`)
- **Canonical Name & Acronym:** Uganda Peoples' Defence Forces (`UPDF`); branches: Land Forces, Uganda Peoples' Defence Air Force (`UPDAF`), Special Forces Command (`SFC`), Reserve Force, and Marine Unit.
- **Category:** `state_military` (Sovereign ISO-3: `UGA`; Band: `eritrean_region_11`).
- **Command & Control / Theater:**
  - *Verified Facts:* Constitutional Commander-in-Chief is President Yoweri Kaguta Museveni; Chief of Defence Forces (`CDF`) is **Gen. Muhoozi Kainerugaba** (verified via official `updf.go.ug` and regional reporting through 2026). Active operational theaters include:
    1. **Somalia (`AUSSOM` Sector 1 — Banadir & Lower Shabelle):** Historic largest AU troop contributor since 2007; amid funding friction and UNSOS support cuts in late 2026, Kampala formally announced and initiated a phased drawdown/handover of Ugandan positions (including Barawe handover in late 2026) to the `SNA`. *(Deduplication rule: never double-count UPDF's AUSSOM contingent under both `UPDF` and `AUSSOM`.)*
    2. **Eastern DRC (*Operation Shujaa*):** Active joint UPDF–FARDC counterinsurgency campaign in North Kivu and Ituri targeting the ISIS-affiliated Allied Democratic Forces (`ADF`).
    3. **Domestic / Northern Border:** Karamoja pacification and northern frontier security adjoining South Sudan.
  - *Claim vs. Fact:* Statements regarding Gen. Muhoozi Kainerugaba's prospective military retirement/political transition or specific bilateral UPDF deployments in South Sudan require primary official presidential/UPDF gazette confirmation before recording as completed changes (**UNVERIFIED / NEEDS PRIMARY SOURCE** until formally gazetted).
- **Documented Capabilities:**
  - *Verified Facts:* Battle-tested regional expeditionary infantry and mechanized brigades (T-90S/T-72/T-55 armor, MRAPs, towed/rocket artillery), `UPDAF` fixed-wing and rotary-wing tactical aviation (Su-30MK2 fighters, Mi-24/Mi-17/Bell helicopters based at Entebbe), Special Forces Command (`SFC`), and proven sustained cross-border expeditionary logistics across Somalia and eastern DRC.
  - *Force Strength:* Exact current active-duty strength across Land Forces, Air Force, SFC, and deployed contingents in Somalia and DRC is **UNVERIFIED / NEEDS PRIMARY SOURCE** (Kampala does not release audited active deployment rosters).
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-ECON-NORTHERN` (Northern Corridor: Mombasa – Nairobi – Malaba/Busia – Kampala – Kigali / Juba / Eastern DRC), `RSI-COR-MIL-GREAT-LAKES` (Uganda – Eastern DRC – South Sudan military belt).
  - *Key Chokepoints & Nodes:* Entebbe Air Base (primary regional military airlift hub), Malaba & Busia border crossings (Kenya Northern Corridor), Nimule/Elegu crossing (South Sudan lifeline), Beni/Ituri border crossings (DRC Operation Shujaa logistics), Lake Albert / EACOP energy infrastructure.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for command under President Museveni and CDF Gen. Muhoozi Kainerugaba, active *Operation Shujaa* in eastern DRC, and late-2026 announcement/initiation of phased UPDF drawdown from Somalia (`updf.go.ug`, AUSSOM, regional wires); `single_source_unverified` for exact troop counts remaining in Somalia and exact scale of bilateral South Sudan security support.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Official exact timeline and headcount for Ugandan troop withdrawals from `AUSSOM` Sector 1 vs. bilateral Ugandan training/protection units in Somalia following UNSCR 2847 (Dec 23, 2026); (2) verified active troop count deployed inside eastern DRC under *Operation Shujaa*; (3) official confirmation of any active UPDF combat units deployed inside South Sudan in 2026.

---

## 11. Kenya (`KEN`)

### 11.1 `RSI-ACT-KEN-001` — Kenya Defence Forces (`KDF`)
- **Canonical Name & Acronym:** Kenya Defence Forces (`KDF`); three constitutional service branches: Kenya Army, Kenya Air Force (`KAF`), and Kenya Navy (`KN`).
- **Category:** `state_military` (Sovereign ISO-3: `KEN`; Band: `eritrean_region_11`).
- **Command & Control / Theater:**
  - *Verified Facts:* Constitutional Commander-in-Chief is President William Ruto; Chief of the Defence Forces (`CDF`) is **Gen. Charles Kahariri** (former Kenya Navy commander; verified via `mod.go.ke` and regional media through 2025–2026). Operational theaters include:
    1. **Somalia (`AUSSOM` Sector 2 — Lower Juba / Kismayo):** KDF contingent operating around Kismayo and southern Jubaland alongside Jubaland forces (`RSI-ACT-SOM-006`). *(Deduplication rule: never double-count KDF's AUSSOM contingent under both `KDF` and `AUSSOM`; a national offer of assistance requires separate evidence of mission deployment.)*
    2. **Domestic Counterinsurgency (*Operation Amani Boni*):** Multi-agency KDF-led operation securing the Boni Forest / Lamu County enclave and Kenya–Somalia border counties (Mandera, Wajir, Garissa, Lamu) against cross-border Al-Shabaab raids and IED emplacements.
    3. **Maritime / Coastal Defense:** Kenya Navy based at Mtongwe (Mombasa) and **Kenya Navy Base Manda Bay** (Lamu County), hosting joint multinational counterterrorism training with U.S. AFRICOM and UK partners.
- **Documented Capabilities:**
  - *Verified Facts:* Professional combined-arms military operating armored/mechanized infantry (Vickers Mk3/armored reconnaissance, APCs/MRAPs, counter-IED route-clearance units), `KAF` fixed-wing/rotary tactical aviation (F-5E/F, C-27J Spartan, MD 530F/Huey/Mi-17 helicopters), and `KN` offshore/coastal patrol vessels (e.g., *KNS Jasiri*, patrol craft).
  - *Force Strength:* Exact current active personnel headcount across Kenya Army, Air Force, Navy, and Sector 2 Somalia deployment is **UNVERIFIED / NEEDS PRIMARY SOURCE** (Kenya MoD does not publish exact deployed operational headcounts).
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-ECON-LAPSSET` (Lamu Port – Isiolo – Moyale – Ethiopia / South Sudan Corridor), `RSI-COR-ECON-NORTHERN` (Port of Mombasa – Nairobi – Kampala – Great Lakes / Juba Corridor), `RSI-COR-MIL-OGADEN` (Kenya–Somalia–Ethiopia tri-border security belt), `RSI-COR-ECON-SUBSEA` (Mombasa subsea fiber-optic cable landings connecting into the Red Sea trunk).
  - *Key Chokepoints & Nodes:* Port of Mombasa & Mtongwe Naval Base, Port of Lamu & Kenya Navy Base Manda Bay, Boni Forest enclave, Moyale border crossing (Ethiopia), Mandera–Beled Xaawo & Liboi–Dhobley crossings (Somalia), Nairobi JKIA / Laikipia & Moi Air Bases.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for command under President Ruto and CDF Gen. Charles Kahariri (`mod.go.ke`), active *Operation Amani Boni*, Manda Bay multinational hub, and `AUSSOM` Sector 2 (Kismayo) leadership; `single_source_unverified` for exact deployed troop numbers in Somalia and post-2026 drawdown timetable.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Official verified active troop count in `AUSSOM` Sector 2 following UNSCR 2847 (Dec 23, 2026) and KDF's public warnings over transition security gaps; (2) verified active total KDF force strength across all three branches; (3) exact operational impact of late-2026 Ethiopia Moyale border clashes and refugee inflows on KDF northern frontier deployments.

---

# PART III — SEPARATE CROSS-CHECK ENTRY: JORDAN (`JOR`)

> **ARCHITECTURAL GOVERNANCE NOTICE (CANONICAL EXCLUSION RULE):**  
> Under Red Sea Intelligence's locked Three-Tier Geographic Architecture (`MASTER_SPEC.md` §3.1, `RED_SEA_INTELLIGENCE_CORE_CHARTER.md` §3.1, `RSI-Public-Codebook-and-Verification-SOP-v1.2.md` §1), **Jordan (`JOR`) and Israel (`ISR`) are STRICTLY EXCLUDED from Tier 1 (`red_sea_theater_7`) and Tier 2 (`eritrean_region_11`)** despite bordering the Gulf of Aqaba at the northern extremity of the Red Sea. Both are indexed exclusively in **Tier 3 (`extended_corridor`)**.  
> This separate cross-check entry is provided strictly to verify northern Red Sea / Gulf of Aqaba maritime, port-bypass, and air-defense transmission vectors **without polluting Tier 1 or Tier 2 totals**.

---

## 12. Jordan (`JOR`) — Tier 3 (`extended_corridor`) Cross-Check Entry

### 12.1 `[CROSS-CHECK / TIER 3: extended_corridor; Constellation ID: jaf-jordan; NO TIER 1/2 MASTER ID]` — Jordanian Armed Forces — Arab Army (`JAF`)
- **Canonical Name & Acronym:** Jordanian Armed Forces — Arab Army (`JAF` / *Al-Quwwat al-Musallaha al-Urduniyya — Al-Jaysh al-Arabi*); branches: Royal Jordanian Land Forces (`RJLF`), Royal Jordanian Air Force (`RJAF`), **Royal Jordanian Naval Force / Navy (`RJN` — headquartered at Aqaba)**, and Integrated Air Defense Command.
- **Category:** `state_military` (Sovereign ISO-3: `JOR`; **Canonical Band: `extended_corridor` [Tier 3]** — **EXCLUDED from `red_sea_theater_7` and `eritrean_region_11`**).
- **Command & Control / Theater:**
  - *Verified Facts:* Constitutional Supreme Commander is King Abdullah II bin Al-Hussein. Chairman of the Joint Chiefs of Staff is **Major General Majdi Al-Harasais** (also spelled *Al-Harasis*), appointed by Royal Decree of King Abdullah II effective **September 2, 2026**, succeeding retired Lieutenant General Yousef Huneiti (who served from July 2019 until September 2026; verified via Royal Hashemite Court `kingabdullah.jo` primary announcement and wire reporting). Naval operations are conducted by the Royal Jordanian Navy based at **Aqaba**, safeguarding Jordan's ~26 km Gulf of Aqaba coastline and Port of Aqaba approaches while participating in multinational maritime frameworks including the Combined Maritime Forces (`CMF`). Integrated air-defense units and the `RJAF` defend sovereign Jordanian airspace across the Levant–Gulf of Aqaba air corridor against unauthorized UAV and missile transits (including spillovers from regional escalations affecting Red Sea/Levant airspace in 2024–2026).
  - *Cross-Check Transmission Vector Rule (per `wave8-peripheral-macro-rules.json`):* `JAF` events are logged into RSI's extended-corridor feed **ONLY** when meeting a Direct Transmission Vector affecting Tier 1 / Tier 2 (e.g., Gulf of Aqaba / Strait of Tiran shipping disruptions, Aqaba port/cable/energy bypass traffic linked to Suez–Red Sea crises, or Red Sea-originating long-range UAV/missile trajectories transiting Aqaba airspace).
- **Documented Capabilities:**
  - *Verified Facts:* High-readiness professional conventional armed forces with extensive U.S./NATO interoperability: `RJAF` combat aviation (upgraded F-16 fleets, transport/rotary aviation), integrated air-defense batteries (including modernized/Modified HAWK and short/medium-range counter-UAS air-defense assets inspected publicly by JAF leadership), `RJLF` armored/mechanized and special-operations formations, and `RJN` coastal patrol craft and naval special-forces/port-security detachments based at Aqaba.
  - *Force Strength & Classified Interception Totals:* Exact current active personnel strength, exact operational counts of upgraded air-defense interceptors, and detailed engagement telemetry for classified regional missile/drone intercepts are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors (Interface Only — Tier 3 Link):* `RSI-COR-MAR-SUEZ` (northern Gulf of Aqaba spur connecting via the Strait of Tiran into the northern Red Sea trunk), `RSI-COR-ECON-SUBSEA` (Aqaba subsea fiber-optic cable landing connecting into the Red Sea corridor).
  - *Key Chokepoints & Nodes:* Port of Aqaba (Jordan's sole maritime outlet, ~26 km shoreline), Gulf of Aqaba, Strait of Tiran (maritime egress into main Red Sea basin bordered by Egypt and Saudi Arabia), Aqaba–Saudi Arabia (Durra) and Aqaba–Egypt (Nuweiba ferry/cable) maritime/land links, King Hussein International Airport (Aqaba).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` (primary official `kingabdullah.jo`) for King Abdullah II supreme command, **September 2, 2026** appointment of **Maj. Gen. Majdi Al-Harasais** succeeding Lt. Gen. Yousef Huneiti, Aqaba naval headquarters, and CMF participation; `single_source_unverified` for specific 2026 air-defense interception tallies and exact Gulf of Aqaba maritime-security rules of engagement during Red Sea escalations.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Audited 2026 active manpower across `RJLF`, `RJAF`, and `RJN`; (2) exact operational inventory of newly modernized counter-UAS/air-defense systems deployed along the southern/Aqaba sector; (3) primary confirmation of any specific Aqaba-to-Red-Sea maritime convoy escorts or `CTF 153` rotational assignments in late 2026.
  - *Cross-Check Compliance Confirmation:* Confirmed **NOT counted** in `red_sea_theater_7` (7 states) or `eritrean_region_11` (11 states) event, actor, or casualty rollups.

---

# PART IV — COMPLIANCE, AUDIT & PRIORITY VERIFICATION GAPS SUMMARY

## 4.1 Critical Late-2026 Factual Corrections Applied vs. Legacy v1.3 Register
During live open-source verification (cutoff `2026-12-31`), the following material corrections were made over stale entries in the legacy `2026-12-12` v1.3 register:
1. **`YEM` — `RSI-ACT-YEM-003` (STC):** Updated from active Aden/Hadhramaut control to **Dissolved / Legacy Entity** following the December 2025–January 2026 southern campaign, Saudi-backed PLC/NSF counteroffensive, formal dissolution announcement on **January 9, 2026**, and Aidarous al-Zubaidi's removal and exile.
2. **`YEM` — `RSI-ACT-YEM-002` (PLC / YNA):** Updated Minister of Defense from retired Lt. Gen. Mohsen al-Daeri (relieved January 2026) to **Taher al-Aqili**, alongside Chief of General Staff **Lt. Gen. Sagheer bin Aziz**.
3. **`SOM` — `RSI-ACT-SOM-009` (AUSSOM):** Updated to incorporate **UNSC Resolution 2847 (adopted unanimously December 23, 2026)** extending AUSSOM through **December 31, 2027**, retaining the **11,826 uniformed personnel** statutory ceiling and mandating phased handover of **21 bases**.
4. **`SOM` — `RSI-ACT-SOM-001` (SNA) & Regional Supplement:** Verified **Brig. Gen. Ibrahim Mohamed Mohamud** (CDF, early 2026) and **Saadaq Omar Mohamed Hassan ("Saadaq Joon")** (Minister of Defence, late Nov 2026); added supplementary `ISO: SOM` coverage for **North Eastern State (formerly SSC-Khaatumo)**, **Galmudug**, and **Hirshabelle**.
5. **`SSD` — `RSI-ACT-SSD-001` (SSPDF):** Corrected single-incumbent listing to document alternating presidential decrees between **Gen. Santino Deng Wol** (reappointed CDF) and **Gen. Dr. Paul Nang Majok** (reassigned to Undersecretary for Veterans' Affairs), flagging final Gazette verification.
6. **`EGY`, `SAU`, `DJI`, `ETH`, `KEN`:** Added verified ministerial/General Staff principals omitted or left generic in v1.3 (EGY Defense Minister Gen. Abdel Mageed Saqr; SAU Chief of General Staff & Joint Forces Commander Gen. Fayyad Al-Ruwaili; DJI Chief of General Staff Lt. Gen. Zakaria Cheikh Ibrahim; ETH Defense Minister Aisha Mohammed; KEN CDF Gen. Charles Kahariri).
7. **`JOR` — `jaf-jordan` Cross-Check:** Verified **September 2, 2026** Royal Decree appointing **Maj. Gen. Majdi Al-Harasais** as Chairman of the Joint Chiefs of Staff, succeeding retired Lt. Gen. Yousef Huneiti.
8. **Corridor ID Normalization:** Replaced non-canonical corridor IDs found in legacy v1.3 actor records with strictly validated IDs from `data/v1.3/geo/corridors-all-25.geojson`, listing non-indexed local choke points by plain geographic name.

## 4.2 High-Priority Primary-Source Collection Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`)
1. **Active Force Strength Across All 12 States:** Aside from UNSCR 2847's statutory ceiling for `AUSSOM` (`11,826` authorized personnel), active-duty and insurgent headcounts across Tier 1, Tier 2, and JOR lack audited primary rosters and must remain marked `UNVERIFIED / NEEDS PRIMARY SOURCE` rather than republishing opaque secondary estimates.
2. **External Patronage & Weapons Transfers:** Alleged bilateral military/mercenary/UCAV pipelines (e.g., UAE links to RSF or ENDF; Eritrea–TDF border coordination; Iranian operational direction of specific Houthi strikes; Egyptian bilateral deployment counts in Somalia) require event-specific primary telemetry (UN Panel of Experts physical interdictions, dated high-resolution satellite imagery, serial-number forensics, or official state confirmation) before promotion past `authenticated_claim_uncorroborated`.
3. **Post-January 2026 Southern Yemen Realignment:** Exact subordination of former STC Security Belt units, Socotra garrison affiliation, and surviving National Resistance Forces (`NRF`) post-Mokha basing locations.
4. **Sanctions Exact-Identifier Snapshots:** Public sanctions flags on `EDF`, `RSF`, `SAF`-linked defense entities, `Al-Shabaab`, `ISIS-Somalia`, `Ansar Allah`, `AQAP`, and `SSPDF` individuals require fresh dated `list_snapshot_utc` pulls from UNSC, U.S. OFAC, and EU registries with exact identifier verification before rendering public badges.

## 4.3 Compliance Checklist Verification
- [x] **Zero Firewall Leaks:** Verified against `scripts/qa_firewall_audit.py` (14 locked signatures) and `v1.3.2-staging/workers/firewall.mjs` (19 extended signatures).
- [x] **Zero ACLED Redistribution:** Zero ACLED event counts, fatality counts, actor-event extracts, citations, or redistributed codebook entries.
- [x] **One-Somalia Rule (`ISO: SOM` ONLY):** 100% enforced across all 10 Somalia profiles/groupings.
- [x] **Canonical Exclusion Rule (`JOR`):** Separated cleanly into Part III (`extended_corridor`) and excluded from Tier 1 and Tier 2 rollups.
- [x] **Strict Claim vs. Verified Fact Separation:** Enforced in every actor profile alongside explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` tags.
