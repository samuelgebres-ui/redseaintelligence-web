# Red Sea Intelligence (`redseaintelligence.org`)
# Wave 6 — Adjacent Conflict & Logistics Belt Armed Actor & Force Dossier Specifications (`adjacent_conflict_belt`)

**Document ID:** `RSI-SPEC-ACTORS-W6-2026-12`  
**Specification Version:** `1.4-step2` (aligned with `actor-profile.schema.json` v1.3 & `0003_v13_actors_corridors.sql`)  
**Data Verification Cutoff:** `2026-12-31T00:00:00Z`  
**Publisher:** Red Sea Intelligence (`https://redseaintelligence.org`) — Independent, Non-Partisan, 100% Lawful OSINT  
**Evidentiary Standard:** UN OHCHR / UC Berkeley *Berkeley Protocol on Digital Open Source Investigations* (2020)

---

## 0. Scope, Governance & Compliance Mandate

- **Geographic Band (`adjacent_conflict_belt`):** Covers **16 canonical armed actors** across **6 sovereign states** (`TCD`, `CAF`, `RWA`, `BDI`, `COD`, `TZA`) directly linked to the Red Sea & 11-state Eritrean Region via Sudan–Chad–Libya arms/displacement corridors, Great Lakes expeditionary deployments, and eastern/southern Indian Ocean maritime-energy flanks.
- **Zero Tier 1 / Tier 2 Contamination:** All 16 Wave 6 actors are strictly tagged `geo_tier: adjacent_conflict_belt` and never counted in `red_sea_theater_7` or `eritrean_region_11` rollups.
- **Zero Firewall Leaks & Zero ACLED Redistribution:** Audited against `scripts/qa_firewall_audit.py` (14 locked signatures) and `v1.3.2-staging/workers/firewall.mjs` (19 extended signatures) with a mandatory zero-hit threshold. Zero ACLED event counts, fatality counts, actor-event extracts, or citations appear anywhere in this specification.
- **Strict Separation of Claims vs. Verified Facts:** All unverified active headcounts, uncorroborated foreign-backing claims denied by named states, and unverified casualty totals are explicitly tagged **`UNVERIFIED / NEEDS PRIMARY SOURCE`**.
- **Corridor Reference Integrity:** All `RSI-COR-*` references map strictly to the 25 canonical IDs in `data/v1.3/geo/corridors-all-25.geojson` (remediating legacy v1.3 stale IDs `RSI-COR-MIL-CAR-SUDAN` and `RSI-COR-ECON-CENTRAL-TZA`).

---

## 13. Chad (`TCD`)

### 13.1 `RSI-ACT-TCD-001` — Chadian National Army (`ANT` / *Armée Nationale Tchadienne*)
- **Canonical Name & Acronym:** Chadian National Army (*Armée Nationale Tchadienne* / `ANT`; includes Ground Forces, Chadian Air Force, National Gendarmerie, and Directorate General of Security Services for State Institutions / `DGSSIE`).
- **Category:** `state_military` (Sovereign ISO-3: `TCD`; Band: `adjacent_conflict_belt`; `Administration Note`: Republic of Chad, N'Djamena).
- **Command & Control / Theater:**
  - *Verified Facts:* Constitutional Commander-in-Chief is President Mahamat Idriss Déby Itno (consolidated executive authority following 2024 election and 2025 constitutional amendments). Primary operational theaters include: (1) the eastern borderlands adjoining Darfur, Sudan (Wadi Fira, Ennedi Est, Ouaddaï — Abéché, Amdjarass, Tiné/Adré) managing severe Sudan civil-war spillover and refugee inflows; (2) the Lake Chad Basin (`Lac` Province) countering Boko Haram (`JAS`) and `ISWAP` — where a major December 2026 Boko Haram ambush near the Niger border left **56 Chadian soldiers killed and 145 wounded**, prompting President Déby to visit the wounded in N'Djamena and pledge retaliatory air-and-ground operations; and (3) northern Tibesti frontier security.
  - *External Alignments & Sudan Border Allegations (Claim vs. Fact):* Verified Facts: Chad hosts major humanitarian and logistical hubs in eastern border zones (including Amdjarass). Attributed Claims / Contested: Sudanese government accusations and analytical reporting alleging covert third-party weapons transshipments through Amdjarass or eastern Chad to Sudan's `RSF` are officially denied by N'Djamena and remain **ATTRIBUTED CLAIMS / UNVERIFIED — NEEDS PRIMARY SOURCE** absent independently verified physical chain-of-custody proof per shipment.
- **Documented Capabilities:**
  - *Verified Facts:* Desert-mobile mechanized and motorized infantry (wheeled armored cars, technicals, legacy T-55/BMP-1 armor), artillery, combat/ground-attack aviation (Su-25, Mi-24/Mi-17 helicopters), and regional counterterrorism/desert warfare experience.
  - *Force Strength:* Exact current active personnel headcount across ANT and `DGSSIE` is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-CHAD-DARFUR` (Southern Libya → Chad [Amdjarass / Abéché] → Darfur Resupply Belt), `RSI-COR-ECON-TRANSSAHARA` (Trans-Saharan & Sahelian trade/smuggling corridors), `RSI-COR-SOC-UNHCR` (Darfur–Eastern Chad displacement routes).
  - *Key Chokepoints & Nodes:* Amdjarass Airfield, Abéché, Adré and Tiné border crossings (Sudan), Lac Province islands/Niger frontier, Tibesti northern approaches.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for President Mahamat Idriss Déby supreme command, eastern Sudan spillover pressures, and December 2026 Lake Chad ambush casualties (56 killed, 145 wounded); `contested_or_disproven` / `authenticated_claim_uncorroborated` for contested third-party arms transit allegations through Amdjarass.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Audited active-duty headcount and `DGSSIE` vs. regular ANT force ratio; (2) exact operational status of Chad's Multinational Joint Task Force (`MNJTF`) participation amid late-2026 regional friction; (3) independent verification of cross-border drone strikes reported near Tiné in 2026.

### 13.2 `RSI-ACT-TCD-002` — Front for Change and Concord in Chad (`FACT`) & Northern Rebel Factions
- **Canonical Name & Acronym:** Front for Change and Concord in Chad (*Front pour l'Alternance et la Concorde au Tchad* / `FACT`) & affiliated northern Chadian rebel factions.
- **Category:** `rebel_insurgent` (Sovereign ISO-3: `TCD`; Band: `adjacent_conflict_belt`; `Administration Note`: Non-state Chadian armed opposition operating primarily from southern Libya / northern Chad borderlands).
- **Command & Control / Theater:**
  - *Verified Facts:* Founded in 2016 and led by Mahamat Mahdi Ali; conducted the April 2021 northern offensive during which former President Idriss Déby was killed. Maintains rear bases and logistics ties across southern Libya (Fezzan / Sebha / Jufra approaches) and the Tibesti Mountains / gold-mining borderlands straddling Chad, Libya, and Sudan.
  - *External Backing & Mercenary Activity (Claim vs. Fact):* Attributed Claims / Contested: Open-source reporting links northern Chadian rebel factions to artisanal gold-mining taxation in Tibesti and episodic mercenary/security contracting in southern Libya; exact current operational alliances with eastern Libyan forces (`LNA`) or Sudanese belligerents remain **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Documented Capabilities:**
  - *Verified Facts:* Long-range desert-mobile motorized columns (armed pickup technicals, heavy machine guns, anti-aircraft guns, light artillery/rockets) capable of rapid cross-border raids across Saharan terrain.
  - *Force Strength:* Current active combatant numbers following post-2021 attrition, detentions, and splintering are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-CHAD-DARFUR`, `RSI-COR-ECON-TRANSSAHARA`.
  - *Key Chokepoints & Nodes:* Tibesti Mountains, Kouri Bougoudi goldfields, Fezzan / southern Libya desert tracks, Chad–Libya–Sudan tri-border desert approaches.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for Mahamat Mahdi Ali leadership, 2021 offensive history, and ongoing Saharan borderland insecurity (Africa Center Dec 2026); `single_source_unverified` for current combat readiness and exact fighter totals.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active combatant headcount and vehicle fleet as of Dec 31, 2026; (2) exact operational cohesion between `FACT` and rival northern Chadian factions (`CCMSR`, `UFR` remnants); (3) verified financial revenue from Tibesti gold mining.

### 13.3 `RSI-ACT-TCD-003` — Lake Chad Insurgents (`ISWAP` & `Boko Haram` / `JAS`)
- **Canonical Name & Acronym:** Lake Chad Insurgents — strictly indexing two **mutually hostile** Salafi-jihadist organizations active in Chad's Lac Province: **Islamic State West Africa Province (`ISWAP`)** and **Jama'atu Ahlis Sunna Lidda'awati wal-Jihad (`Boko Haram` / `JAS`, including the Bakura faction)**.
- **Category:** `rebel_insurgent` (Sovereign ISO-3: `TCD`; Band: `adjacent_conflict_belt`; `Administration Note`: Two rival jihadist factions operating across the Lake Chad Basin — never merge `ISWAP` and `JAS` operational attribution).
- **Command & Control / Theater:**
  - *Verified Facts:* Both factions operate across the marshy islands and shoreline of Lake Chad spanning Chad (`Lac` Province), northeastern Nigeria (Borno), Niger (Diffa), and northern Cameroon. Despite fierce inter-factional clashes between `ISWAP` and `JAS`, both intensified asymmetric attacks against military outposts and civilians across 2025–2026, culminating in the December 2026 Boko Haram ambush in Chad's Lac Province killing 56 Chadian soldiers and wounding 145.
  - *Attribution Rule:* Resolve attack claims strictly to `ISWAP` (*Amaq* / *Al-Naba*) vs. `JAS` (`Boko Haram`) independently; do not conflate the two commands.
- **Documented Capabilities:**
  - *Verified Facts:* Amphibious/skiff-mobile guerrilla raids across Lake Chad islands, complex base overruns, IEDs/VBIEDs, mortars, captured armored vehicles/technicals, and documented tactical commercial-drone usage in the Lake Chad theater.
  - *Force Strength:* Combined and per-faction active fighter counts across `ISWAP` and `JAS` are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-ECON-TRANSSAHARA` (western Sahelian trade/smuggling interface — no direct Red Sea maritime linkage).
  - *Key Chokepoints & Nodes:* Lake Chad islands (`Lac` Province, Chad), Chad–Niger–Nigeria tri-border littoral, Bol and Baga Sola approaches.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for `ISWAP`/`JAS` operational split, sustained civilian/military targeting (US AFRICOM ADF Magazine, Al Jazeera, international wires), and December 2026 Lac Province ambush; `single_source_unverified` for exact senior commander identities and fighter counts.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active manpower split between `ISWAP` and `JAS` inside Chadian territory; (2) confirmed status of `JAS` Bakura faction leadership; (3) exact weapon-smuggling provenance across Niger/Libya routes.
  - *Sanctions & Legal:* Both `Boko Haram` (`JAS`) and `ISWAP` are designated under UNSC ISIL (Da'esh) & Al-Qaida sanctions and U.S./EU FTO lists.

---

## 14. Central African Republic (`CAF`)

### 14.1 `RSI-ACT-CAF-001` — Central African Armed Forces (`FACA`)
- **Canonical Name & Acronym:** Central African Armed Forces (*Forces Armées Centrafricaines* / `FACA`).
- **Category:** `state_military` (Sovereign ISO-3: `CAF`; Band: `adjacent_conflict_belt`; `Administration Note`: Central African Republic, Bangui).
- **Command & Control / Theater:**
  - *Verified Facts:* Constitutional Commander-in-Chief is President Faustin-Archange Touadéra (consolidated power through the late-2025/early-2026 presidential, legislative, and local elections following the 2023 constitutional referendum). `FACA` operates alongside UN peacekeepers (`MINUSCA`, mandate renewed Nov 2026), Russian security personnel (`Africa Corps` / residual `Wagner`, `RSI-ACT-CAF-003`), and bilateral Rwandan (`RDF`, `RSI-ACT-RWA-001`) forces to secure Bangui, the vital western supply highway to Cameroon, and provincial towns amid eastern border spillover from Sudan's war.
- **Documented Capabilities:**
  - *Verified Facts:* Light infantry battalions, armored patrol vehicles/technicals, and small-arms/mortar units heavily reliant on external force multipliers (Russian and Rwandan contingents) for offensive maneuver, air mobility, and rural garrison sustainment.
  - *Force Strength:* Audited combat-effective active strength (distinct from nominal payroll and newly trained recruits) is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-GREAT-LAKES` (Great Lakes & CAR–Sudan Cross-Border Military Belt), `RSI-COR-SOC-UNHCR` (Sudan–CAR Vakaga/Birao refugee corridor).
  - *Key Chokepoints & Nodes:* Bangui, Bangui–Garoua-Boulaï western highway (Cameroon commercial lifeline), Birao / Am Dafok (Sudan Darfur border), Bambari, Ndassima mining zone approaches.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for President Touadéra supreme command, 2025–2026 electoral consolidation, `MINUSCA` presence, and co-deployment with Russian/Rwandan forces (UN, CFR, AP, War Watch); `single_source_unverified` for independent `FACA` operational readiness outside partner-supported zones.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Audited active `FACA` troop strength and retention rates; (2) exact operational command-and-control boundaries between `FACA` officers, Russian Africa Corps/Wagner personnel, and bilateral `RDF` units.

### 14.2 `RSI-ACT-CAF-002` — Coalition of Patriots for Change (`CPC` / `CPC-F` & `3R`)
- **Canonical Name & Acronym:** Coalition of Patriots for Change (*Coalition des Patriotes pour le Changement* / `CPC`; includes splinter `CPC-Fondamentale` [`CPC-F`] and historic constituent movements such as *Retour, Réclamation et Réhabilitation* [`3R`] and *Unité pour la Paix en Centrafrique* [`UPC`]).
- **Category:** `rebel_insurgent` (Sovereign ISO-3: `CAF`; Band: `adjacent_conflict_belt`; `Administration Note`: Fragmented anti-government rebel umbrella; partial 2025–2026 disarmament/demobilization of `3R` and `UPC` elements under APPR-RCA/MINUSCA).
- **Command & Control / Theater:**
  - *Verified Facts:* Formed in December 2020 around exiled former President François Bozizé uniting ex-Séléka and anti-Balaka factions. By 2025–2026, coalition cohesion fractured significantly: UN and Geneva Academy (`War Watch`) reporting confirms partial re-engagement with the 2019 Political Agreement (`APPR-RCA`) and `MINUSCA`-supported disarmament/demobilization waves involving `3R` and `UPC` combatants, reducing large-scale conventional warfare while localized insurgency, road banditry, and borderland clashes persist in northwestern (Ouham-Pendé) and northeastern/eastern (Vakaga, Haute-Kotto) prefectures bordering Chad and Sudan.
  - *Attribution Rule:* Never attribute autonomous attacks by splinter `3R`, `UPC`, or ex-Séléka cells to unified `CPC` central command without direct attribution.
- **Documented Capabilities:**
  - *Verified Facts:* Decentralized rural guerrilla units, small arms, light mortars, motorcycles/pickups, and artisanal mining/road-taxation financing in remote prefectures.
  - *Force Strength:* Remaining active armed combatant count following 2025–2026 DDR/demobilization waves is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-GREAT-LAKES` (CAR–Sudan–Chad borderland belt), `RSI-COR-SOC-UNHCR`.
  - *Key Chokepoints & Nodes:* Ouham-Pendé (northwest CAR–Chad–Cameroon borderlands), Vakaga / Birao and Haute-Kotto (northeast/east CAR bordering Sudan).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for `CPC` fragmentation and 2025–2026 `MINUSCA`-backed partial `3R`/`UPC` disarmament (UN, Security Council Report, War Watch); `single_source_unverified` for exact surviving rebel numbers and alleged cross-border links with Sudan's `RSF` in Vakaga.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified remaining armed headcount by constituent faction post-DDR; (2) independent corroboration of any cross-border arms or fighter flows between eastern CAR rebels and Darfur belligerents.

### 14.3 `RSI-ACT-CAF-003` — Russian Africa Corps & Residual Wagner Group in CAR (`Africa Corps` / `Wagner`)
- **Canonical Name & Acronym:** Russian Africa Corps & Residual Wagner Group in CAR (`Africa Corps` — Russian Ministry of Defense; residual `Wagner Group` networks).
- **Category:** `external_coalition` (Sovereign ISO-3: `CAF`; Band: `adjacent_conflict_belt`; `Administration Note`: Dual/transitioning Russian state-MOD and legacy private-military security footprint operating in CAR under bilateral arrangements with Bangui).
- **Command & Control / Theater:**
  - *Verified Facts:* Throughout 2025–2026, Moscow pushed aggressively to absorb and replace legacy **Wagner Group** security/resource networks in CAR with the Russian Ministry of Defense's state-run **Africa Corps**. Unlike Sahel states where rapid replacement occurred, CAR proved the primary holdout: President Touadéra resisted total Wagner displacement over operational trust and Moscow's demands for direct cash payments rather than resource concessions (gold/diamond/timber). By late 2026, reporting (AP, international security centers) documented a makeshift hybrid division of labor: residual Wagner-linked networks retained select local security/economic contracts (including mining security), while a formal Russian MOD `Africa Corps` contingent established a visible footprint in Bangui.
  - *Claim vs. Fact:* Exact internal command split between Russian MOD Africa Corps officers and residual Wagner leadership (attributed in press reports to Pavel Prigozhin-linked structures) and exact troop figures (~500 cited in secondary press) are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Documented Capabilities:**
  - *Verified Facts:* Presidential close protection, counterinsurgency mentoring and combat support for `FACA`, armored patrol vehicles, rotary/fixed-wing airlift logistics, and perimeter security for industrial gold/mineral extraction sites (notably Ndassima gold mine).
  - *Personnel Headcount & Revenue:* Total active Russian personnel split between `Africa Corps` and residual `Wagner` and exact annual gold-extraction revenue are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-GREAT-LAKES` (CAR–Sudan–Great Lakes logistics belt).
  - *Key Chokepoints & Nodes:* Bangui (Presidential security & Camp de Roux / M'Poko Airport), Ndassima Gold Mine, Bambari, eastern CAR border approaches to Darfur.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for Moscow's 2025–2026 Africa Corps transition push, Bangui's payment/concession resistance, and hybrid Africa Corps/Wagner coexistence (AP, CFR, ADF); `single_source_unverified` for exact headcounts and operational command boundaries.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified separate personnel counts for MOD `Africa Corps` vs. residual `Wagner` in CAR as of Dec 31, 2026; (2) primary verification of any direct logistical transfers from CAR bases into Sudan; (3) exact active U.S./EU/UK sanctions list-entry snapshots for Wagner-affiliated CAR mining fronts.

---

## 15. Rwanda (`RWA`)

### 15.1 `RSI-ACT-RWA-001` — Rwanda Defence Force (`RDF`)
- **Canonical Name & Acronym:** Rwanda Defence Force (`RDF`; branches: Rwanda Land Force, Rwanda Air Force, Reserve Force, and Special Operations Force).
- **Category:** `state_military` (Sovereign ISO-3: `RWA`; Band: `adjacent_conflict_belt`; `Administration Note`: Republic of Rwanda, Kigali).
- **Command & Control / Theater:**
  - *Verified Facts:* Constitutional Commander-in-Chief is President Paul Kagame. `RDF` maintains three primary strategic security footprints: (1) sovereign national defense and DRC border posture (Gisenyi/Goma and Cyangugu/Bukavu frontiers); (2) bilateral counterinsurgency deployment in **Cabo Delgado, Mozambique** (securing Palma / Afungi LNG corridor against ISIS-Mozambique, extended into 2026 per US AFRICOM ADF / ISS Africa); and (3) bilateral security deployment in the **Central African Republic** supporting Bangui (`FACA`).
  - *Eastern DRC Involvement (Claim vs. Fact — CRITICAL SEPARATION):* **Verified Facts:** Multiple UN Group of Experts on the DRC reports, Western governments, and Kinshasa have documented extensive `RDF` troop deployments, artillery/air-defense support, and UAV/electronic-warfare backing for `M23`/`AFC` in North and South Kivu (including the Jan–Feb 2025 capture of Goma and Bukavu). **Official Counter-Claim:** Kigali officially denies direct military integration with `M23`, framing Rwanda's posture as defensive border security measures against the `FDLR` (`RSI-ACT-COD-004`). RSI separates UN Group of Experts findings from Kigali's official denials and never invents unverified troop headcounts inside DRC.
- **Documented Capabilities:**
  - *Verified Facts:* Highly disciplined, expeditionary light/mechanized infantry and special-operations force, armored personnel carriers/wheeled fire-support vehicles, modern artillery/MLRS, tactical air-defense systems, attack/utility helicopters, and documented tactical ISR/strike UAV capabilities. Proven long-range expeditionary sustainment in Mozambique and CAR.
  - *Force Strength & Deployed Totals:* Exact active national force strength and exact current deployed troop counts in DRC, Mozambique (Cabo Delgado), and CAR are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-GREAT-LAKES` (Rwanda – Eastern DRC – Burundi – Uganda – CAR military belt), `RSI-COR-ECON-NORTHERN` (Northern Corridor: Mombasa – Nairobi – Kampala – Kigali trade artery).
  - *Key Chokepoints & Nodes:* Kigali, Gisenyi–Goma and Rusizi/Cyangugu–Bukavu border crossings (DRC), Gatuna/Katuna crossing (Uganda), Palma/Afungi LNG corridor (Mozambique — bilateral deployment).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for President Kagame supreme command, bilateral deployments in Mozambique and CAR, and UN Group of Experts documentation of eastern DRC military operations; `contested_or_disproven` regarding Kigali's official denial of `M23` command integration.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Audited active `RDF` headcount; (2) verified current deployed strength in eastern DRC, Cabo Delgado, and CAR as of Dec 31, 2026; (3) status of Luanda/Doha/Washington diplomatic disengagement benchmarks.

---

## 16. Burundi (`BDI`)

### 16.1 `RSI-ACT-BDI-001` — Burundi National Defence Force (`FDNB`)
- **Canonical Name & Acronym:** Burundi National Defence Force (*Force de Défense Nationale du Burundi* / `FDNB`).
- **Category:** `state_military` (Sovereign ISO-3: `BDI`; Band: `adjacent_conflict_belt`; `Administration Note`: Republic of Burundi, Gitega / Bujumbura).
- **Command & Control / Theater:**
  - *Verified Facts:* Constitutional Commander-in-Chief is President Évariste Ndayishimiye. Under a bilateral defense agreement with Kinshasa (distinct from earlier EACRF mandates), `FDNB` deployed regular troops into **South Kivu, DRC** (Uvira, Ruzizi Plain, Hauts Plateaux) to support `FARDC` against the `M23`/`AFC` advance and counter Burundian rebel group `RED-Tabara` (`RSI-ACT-BDI-002`). Maintains national border defense along the Rusizi River and Lake Tanganyika frontier adjoining Rwanda and eastern DRC.
  - *Casualty Claims (Claim vs. Fact):* Late-2026 local/diaspora media reports claiming `>200` Burundian soldiers killed in South Kivu over Sep–Dec 2026 are **ATTRIBUTED CLAIMS / UNVERIFIED — NEEDS PRIMARY SOURCE** (`military_losses_note: unverified_excluded`; Gitega does not publish audited wartime casualty ledgers).
- **Documented Capabilities:**
  - *Verified Facts:* Light infantry brigades, armored patrol vehicles, mortars/light artillery, and substantial regional peacekeeping/expeditionary experience (former AMISOM/ATMIS contributor in Somalia and current South Kivu bilateral deployment).
  - *Force Strength:* Exact current active personnel headcount and exact deployed troop total in South Kivu are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-GREAT-LAKES`, `RSI-COR-ECON-NORTHERN` (Bujumbura – Kigali/Kampala – Mombasa trade interface).
  - *Key Chokepoints & Nodes:* Bujumbura, Gatumba–Kavimvira border crossing (Uvira / DRC), Ruzizi Plain (South Kivu), Lake Tanganyika maritime transport corridor, Burundi–Rwanda closed/tense northern frontier.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for President Ndayishimiye supreme command and `FDNB` bilateral deployment in South Kivu alongside `FARDC` (Africa Center, Critical Threats, UN); `single_source_unverified` for exact late-2026 combat casualties and battalion rotation totals.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active troop strength deployed in South Kivu as of Dec 31, 2026; (2) independently verified casualty counts; (3) exact operational impact of `M23`/`AFC` expansion toward Uvira on `FDNB` supply lines.

### 16.2 `RSI-ACT-BDI-002` — RED-Tabara (*Resistance for a Rule of Law in Burundi*)
- **Canonical Name & Acronym:** RED-Tabara (*Résistance pour un État de Droit au Burundi* / `RED-Tabara`).
- **Category:** `rebel_insurgent` (Sovereign ISO-3: `BDI`; Band: `adjacent_conflict_belt`; `Administration Note`: Burundian armed opposition movement operating primarily from rear bases in South Kivu, DRC).
- **Command & Control / Theater:**
  - *Verified Facts:* Burundian armed opposition group formed following Burundi's 2015 political crisis (historically associated with political founder Alexis Sinduhije and ex-2015 mutinous officers). Operates primarily from the Hauts Plateaux of South Kivu, DRC (Uvira, Fizi, Sange/Makobola areas), conducting cross-border raids into western Burundi (Bubanza, Cibitoke, Bujumbura Rural). A 2026 UN Group of Experts report documented `RED-Tabara` redeployments toward Burundi's border, reviving cross-border escalation concerns.
  - *External Backing (Claim vs. Fact):* Attributed Claims / Contested: Gitega and UN experts have scrutinized alleged Rwandan facilitation or deconfliction with `RED-Tabara` and `M23` in South Kivu; Kigali officially denies supporting `RED-Tabara`. Specific external material-support claims remain **CONTESTED / UNVERIFIED — NEEDS PRIMARY SOURCE** unless corroborated by primary physical interdictions.
- **Documented Capabilities:**
  - *Verified Facts:* Small, mobile highland guerrilla infantry units using assault rifles, RPGs, light mortars, and cross-border hit-and-run raid tactics.
  - *Force Strength:* Current active combatant count is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-GREAT-LAKES`.
  - *Key Chokepoints & Nodes:* South Kivu Hauts Plateaux (Uvira–Fizi–Sange), Rusizi River crossing points into Cibitoke and Bubanza provinces (Burundi).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for existence, South Kivu basing, cross-border raid history, and 2026 UN Group of Experts redeployment warning; `contested_or_disproven` / `single_source_unverified` for external state sponsorship and fighter numbers.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active fighter strength; (2) exact operational relationship with `M23`/`AFC` and local South Kivu militias (`Twirwaneho` vs. `Wazalendo`).

---

## 17. Democratic Republic of the Congo (`COD`)

### 17.1 `RSI-ACT-COD-001` — Armed Forces of the Democratic Republic of the Congo (`FARDC`)
- **Canonical Name & Acronym:** Armed Forces of the Democratic Republic of the Congo (*Forces Armées de la République Démocratique du Congo* / `FARDC`).
- **Category:** `state_military` (Sovereign ISO-3: `COD`; Band: `adjacent_conflict_belt`; `Administration Note`: Democratic Republic of the Congo, Kinshasa).
- **Command & Control / Theater:**
  - *Verified Facts:* Constitutional Commander-in-Chief is President Félix Tshisekedi. Following the January–February 2025 loss of **Goma** (North Kivu) and **Bukavu** (South Kivu) to `M23`/`AFC`, `FARDC` operates across contested eastern fronts in North Kivu (Lubero, Beni, Walikale), South Kivu (Uvira/RN5, Fizi, Minembwe approaches), and Ituri Province. Coordinates operationally with: (1) `UPDF` (`RSI-ACT-UGA-001`) under *Operation Shujaa* against `ADF` in North Kivu/Ituri; (2) `FDNB` (`RSI-ACT-BDI-001`) in South Kivu; and (3) `Wazalendo` (`RSI-ACT-COD-003`) pro-government militias.
  - *Coalition & Proxy Allegations (Claim vs. Fact):* Verified Facts: `FARDC` operates alongside `Wazalendo` and `FDNB` and employs combat aircraft/armed UAVs (e.g., CH-4 / Sukhoi assets documented in eastern DRC). Contested Claims: UN Group of Experts reports and Kigali allege localized battlefield collaboration between certain `FARDC` commanders and `FDLR` (`RSI-ACT-COD-004`), which Kinshasa officially prohibits and denies as state policy; specific unit-level collusion requires per-incident primary documentation.
- **Documented Capabilities:**
  - *Verified Facts:* Large infantry-heavy national army (suffered severe command cohesion, logistics, and attrition challenges in 2025 Kivu defeats), armored vehicles, artillery/MLRS, ground-attack aircraft (Su-25), transport/attack helicopters, and armed UCAVs (CH-4) operating from rear airfields (Kisangani, Kavumu prior to fall, Kindu).
  - *Force Strength:* Audited combat-effective manpower vs. nominal payroll (historically distorted by ghost soldiers and wartime losses) is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-GREAT-LAKES`, `RSI-COR-ECON-NORTHERN` (Eastern DRC – Uganda – Kenya Northern Corridor trade links).
  - *Key Chokepoints & Nodes:* Kisangani (rear air/logistics hub), Beni & Lubero (North Kivu), Uvira / RN5 highway (South Kivu), Bunia (Ituri), Kasindi border crossing (Uganda).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for President Tshisekedi supreme command, Jan–Feb 2025 loss of Goma and Bukavu, active *Operation Shujaa* with `UPDF`, and reliance on `Wazalendo`/`FDNB` (UN, ISS Africa, Africa Center, Critical Threats); `single_source_unverified` for exact post-2025 combat-effective strength and status of remaining foreign private military contractors or SADC (`SAMIDRC`) transition units.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Audited active combat strength in North Kivu, South Kivu, and Ituri; (2) exact serviceable fleet counts of `FARDC` Su-25s and armed UCAVs; (3) exact operational status of `SAMIDRC` drawdown/residual posture as of Dec 31, 2026.

### 17.2 `RSI-ACT-COD-002` — M23 / Alliance Fleuve Congo (`AFC`) / Front for the Reformation of the Nation (`FRN`)
- **Canonical Name & Acronym:** March 23 Movement (`M23`) / *Alliance Fleuve Congo* (`AFC`) / *Front pour la Refondation de la Nation* (`FRN`).
- **Category:** `rebel_insurgent` (Sovereign ISO-3: `COD`; Band: `adjacent_conflict_belt`; `Administration Note`: Politico-military insurgent coalition exercising de facto parallel administration over Goma, Bukavu, and broad swaths of North and South Kivu since Jan–Feb 2025).
- **Command & Control / Theater:**
  - *Verified Facts:* `M23` forms the core military arm of the broader politico-military platform launched initially as `AFC` (headed by Corneille Nangaa) and evolving in late 2026 into broader national-opposition structures including `FRN` (*Front pour la Refondation de la Nation*; late-2026 reporting links former DRC President Joseph Kabila and spokesperson Lawrence Kanyuka to `FRN` parallel decrees in Goma — exact internal authority boundaries between `M23` military commanders, `AFC`, and `FRN` political organs require ongoing primary verification). Captured **Goma** (Jan 2025) and **Bukavu** (Feb 2025) and expanded through 2025–2026 into South Kivu (Ruzizi Plain, Uvira/Minembwe/Fizi approaches) and western Lake Edward.
  - *External Backing (Claim vs. Fact):* Verified Facts (UN Group of Experts / Western govts): Extensive `RDF` troop, artillery, air-defense, and drone support documented in UN reporting. Official Denial: Both `M23`/`AFC` and Kigali formally deny direct `RDF` command integration.
- **Documented Capabilities:**
  - *Verified Facts:* Highly organized conventional-style light/mechanized insurgent brigades, heavy mortars, 122mm artillery/rockets, anti-tank guided missiles, MANPADS/mobile air defense, tactical ISR/strike drones, and parallel urban governance/taxation administration in Goma and Bukavu.
  - *Force Strength:* Exact active combatant count (separating Congolese `M23` cadres from attributed external support) is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-GREAT-LAKES`, `RSI-COR-ECON-NORTHERN` (North Kivu–Uganda/Rwanda mineral and trade junctions).
  - *Key Chokepoints & Nodes:* Goma & Goma Airport, Bukavu, Bunagana border crossing (Uganda), Rubaya coltan mining hub (Masisi), RN2 and RN5 trunk highways, Ruzizi Plain / Uvira approaches.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for Jan–Feb 2025 capture of Goma and Bukavu, `AFC`→`FRN` late-2026 political evolution, and sustained 2026 South Kivu drone/ground clashes (UN, Security Council Report, ISS Africa, Critical Threats); `contested_or_disproven` / `single_source_unverified` for specific troop numbers and aircraft shootdown claims lacking independent wreckage geolocation.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active combatant strength; (2) primary verification of formal command integration between `M23` military leadership, Corneille Nangaa (`AFC`), and Joseph Kabila (`FRN`); (3) exact mineral-revenue flows through Rubaya and Goma.
  - *Sanctions & Legal:* `M23` and senior `M23`/`AFC` leaders (including Corneille Nangaa and military commanders) are designated under UNSC DRC sanctions (Resolution 1533 committee) and U.S./EU sanctions lists (verify exact dated list snapshot).

### 17.3 `RSI-ACT-COD-003` — Wazalendo (*"Patriots"* Pro-Government Militia Coalition)
- **Canonical Name & Acronym:** Wazalendo (*"Patriots"* — **umbrella label for decentralized pro-government local armed militias** mobilized across North and South Kivu alongside `FARDC`, encompassing `APCLS`, `NDC-R`, various `Mai-Mai` factions, and `Nyatura` subgroups).
- **Category:** `political_militia` (Sovereign ISO-3: `COD`; Band: `adjacent_conflict_belt`; `Administration Note`: Non-unified pro-Kinshasa local militia coalition — attribute every clash or statement to the specific constituent faction rather than treating `Wazalendo` as a monolithic army).
- **Command & Control / Theater:**
  - *Verified Facts:* Decentralized network of Congolese self-defense and ethnic/local militias mobilized to resist `M23`/`AFC` across North Kivu (Masisi, Walikale, Lubero, Rutshuru fringes) and South Kivu (Kabare, Walungu, Uvira, Kalehe — including late-2026 counter-clashes in Nindja/Bunyakiri areas). While loosely aligned with Kinshasa's anti-M23 effort, constituent factions frequently act autonomously and occasionally clash with one another or commit abuses against civilians.
- **Documented Capabilities:**
  - *Verified Facts:* Local-terrain guerrilla infantry armed with small arms, RPGs, light mortars, and improvised weapons; effective at rural harassment and holding highland/forest pockets, but lacking unified heavy combined-arms capability.
  - *Force Strength:* Aggregate headcount across dozens of autonomous constituent militias is **UNVERIFIED / NEEDS PRIMARY SOURCE** (never sum overlapping faction estimates).
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-GREAT-LAKES`.
  - *Key Chokepoints & Nodes:* Masisi, Walikale, Lubero, Kabare/Nindja, Walungu, Uvira rural hills.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for decentralized pro-government mobilization alongside `FARDC` in North and South Kivu (Africa Center, Critical Threats, UN); `single_source_unverified` for specific town recapture claims and exact `FARDC` arms-distribution channels.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active manpower across constituent factions; (2) exact legal/command relationship to `FARDC`'s Reserve Force (*Réserve Armée de la Défense*); (3) independent verification of claimed Nov 2026 territorial retakes in South Kivu.

### 17.4 `RSI-ACT-COD-004` — Democratic Forces for the Liberation of Rwanda (`FDLR`)
- **Canonical Name & Acronym:** Democratic Forces for the Liberation of Rwanda (*Forces Démocratiques de Libération du Rwanda* / `FDLR`; armed wing: *Forces Combattantes Abacunguzi* / `FOCA`).
- **Category:** `rebel_insurgent` (Sovereign ISO-3: `COD`; Band: `adjacent_conflict_belt`; `Administration Note`: UN-sanctioned Rwandan Hutu armed group operating in eastern DRC — core security grievance cited by Kigali).
- **Command & Control / Theater:**
  - *Verified Facts:* Rwandan Hutu-dominated insurgent group operating in North Kivu (Rutshuru — Virunga forest sectors, Bwisha/Bwito, eastern Masisi) with historical roots among perpetrators of the 1994 genocide against the Tutsi in Rwanda. Continues localized clashes with `M23`/`AFC`/`FRN` forces in Rutshuru and Masisi.
  - *Claim vs. Fact:* Kigali cites `FDLR` presence and alleged `FARDC`–`FDLR` battlefield collusion as the primary justification for Rwanda's border security posture; Kinshasa officially prohibits collaboration with `FDLR` while UN Group of Experts reports have documented localized tactical overlap with some pro-government units. RSI records both UN findings and official state denials distinctly.
- **Documented Capabilities:**
  - *Verified Facts:* Forest-adapted light guerrilla infantry armed with assault rifles, machine guns, RPGs, and mortars; sustained via charcoal trade, artisanal mining levies, and rural taxation inside Virunga/Rutshuru pockets.
  - *Force Strength:* Current active combatant headcount is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-GREAT-LAKES`.
  - *Key Chokepoints & Nodes:* Virunga National Park forests, Rutshuru (Bwisha/Bwito), eastern Masisi, DRC–Rwanda border belt.
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for `FDLR` presence in North Kivu, UNSC sanctions designation, and central role in the DRC–Rwanda diplomatic impasse (UN, Africa Center, Critical Threats); `single_source_unverified` for exact remaining fighter strength and senior commander succession.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active combatant count as of Dec 31, 2026; (2) independent verification of neutralization benchmarks under Luanda/regional peace tracks.
  - *Sanctions & Legal:* Designated under UNSC DRC sanctions (Resolution 1533 committee) and U.S./EU sanctions lists.

### 17.5 `RSI-ACT-COD-005` — Allied Democratic Forces (`ADF` / `ISCAP`)
- **Canonical Name & Acronym:** Allied Democratic Forces (`ADF`; operates as Islamic State Central Africa Province / `ISCAP` — locally known as *Madina at Tauheed Wau Mujahedeen* / `MTM`).
- **Category:** `rebel_insurgent` (Sovereign ISO-3: `COD`; Band: `adjacent_conflict_belt`; `Administration Note`: UN/U.S.-sanctioned ISIS-affiliated Islamist insurgent group operating in northeastern DRC — distinct from the Kivu `M23` conflict).
- **Command & Control / Theater:**
  - *Verified Facts:* Led by Emir **Musa Baluku** (UN and U.S. sanctioned). Operates across forested zones of northern North Kivu (Beni, Lubero fringes) and southern Ituri Province (Irumu, Mambasa), targeted continuously by the joint `UPDF`–`FARDC` *Operation Shujaa* offensive. Human Rights Watch (Dec 2, 2026) documented a late-2026 wave of `ADF` civilian killings in northeastern DRC that also disrupted local health/Ebola response operations.
- **Documented Capabilities:**
  - *Verified Facts:* Dispersed forest guerrilla cells conducting mass-casualty raids on villages and health facilities, IED fabrication (including cross-border plots historically targeting Uganda), small arms, and regional recruitment across East/Central Africa.
  - *Force Strength:* Active combatant count following sustained *Operation Shujaa* pressure and splintering is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-GREAT-LAKES`, `RSI-COR-ECON-NORTHERN` (Beni–Kasindi–Uganda trade road vulnerability).
  - *Key Chokepoints & Nodes:* Beni territory, Mambasa & Irumu (Ituri), RN4 highway (Beni–Komanda–Bunia), Kasindi–Mpondwe border crossing (DRC–Uganda).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for Musa Baluku leadership, ISIS affiliation (`ISCAP`), active *Operation Shujaa* counter-campaigns, and late-2026 civilian massacres (HRW Dec 2, 2026; UN; UPDF official); `single_source_unverified` for exact remaining fighter numbers and external ISIS financial transfers.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active combatant headcount across Beni, Lubero, and Ituri; (2) exact operational impact of *Operation Shujaa* attrition on `ADF` command cells; (3) confirmed cross-border financial links to `ISIS-Somalia` (*Al-Karrar* network).
  - *Sanctions & Legal:* Designated under UNSC DRC sanctions (Resolution 1533), U.S. FTO/SDGT, and EU sanctions lists.

### 17.6 `RSI-ACT-COD-006` — CODECO (*Cooperative for the Development of the Congo*)
- **Canonical Name & Acronym:** Cooperative for the Development of the Congo (*Coopérative pour le Développement du Congo* / `CODECO` — decentralized umbrella of Lendu-rooted armed factions including `URDPC`, *Bon Temple de Dieu*, `ALC`, and splinter groups).
- **Category:** `communal_militia` (Sovereign ISO-3: `COD`; Band: `adjacent_conflict_belt`; `Administration Note`: Fragmented communal/ethnic militia network in Ituri Province — separate from `M23` and `ADF`; attribute incidents to specific factions whenever known).
- **Command & Control / Theater:**
  - *Verified Facts:* Loosely aligned Lendu-community armed factions operating across Ituri Province (principally Djugu, Mahagi, and Irumu territories near Lake Albert and artisanal gold-mining zones). Engaged in protracted communal violence against Hema communities, rival `Zaire` self-defense militias, and `FARDC`/`MONUSCO` patrols, with deadly civilian massacres continuing in Djugu through late 2026 (documented by UN/AFP/wire reporting).
- **Documented Capabilities:**
  - *Verified Facts:* Decentralized infantry militia bands armed with assault rifles, machetes/bladed weapons, light mortars, and artisanal gold-mine taxation financing.
  - *Force Strength:* Aggregate combatant count across fragmented `CODECO` wings is **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-MIL-GREAT-LAKES`.
  - *Key Chokepoints & Nodes:* Djugu, Mahagi, Bunia approaches, Lake Albert western littoral and artisanal gold-mining belt (Ituri–Uganda border).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for fragmented faction structure and persistent 2026 Djugu civilian attacks (UN, AFP, Anadolu); `single_source_unverified` for active manpower and internal faction ceasefire compliance.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Verified active combatant count per `CODECO` wing (`URDPC`, `ALC`, etc.); (2) exact control over artisanal gold sites and illicit cross-border trade across Lake Albert.

---

## 18. Tanzania (`TZA`)

### 18.1 `RSI-ACT-TZA-001` — Tanzania People's Defence Force (`TPDF`)
- **Canonical Name & Acronym:** Tanzania People's Defence Force (`TPDF` / *Jeshi la Ulinzi la Wananchi wa Tanzania* — `JWTZ`; branches: Land Forces Command, Air Force Command, Naval Command, and National Service / `JKT`).
- **Category:** `state_military` (Sovereign ISO-3: `TZA`; Band: `adjacent_conflict_belt`; `Administration Note`: United Republic of Tanzania, Dodoma / Dar es Salaam).
- **Command & Control / Theater:**
  - *Verified Facts:* Constitutional Commander-in-Chief is President Samia Suluhu Hassan; Chief of Defence Forces (`CDF`) is **Gen. Jacob John Mkunda** (appointed June 2022; verified via regional/defense reporting through 2025–2026). Key external/border security postures:
    1. **Northern Mozambique / Rovuma River Frontier (Cabo Delgado):** Following the drawdown of SADC's `SAMIM` mission, Tanzania maintained targeted bilateral border-stabilization deployments (including forces stationed in Nangade District, Cabo Delgado, alongside Rovuma frontier defense in Mtwara/Lindi) to prevent cross-border spillover and youth recruitment by ISIS-Mozambique (`ASWJ` / `ISM`) (verified via US AFRICOM ADF Magazine and Zitamar).
    2. **Eastern DRC (`SAMIDRC`):** Deployed TPDF troops and heavy equipment starting December 2023 under the multilateral SADC Mission in the DRC (`SAMIDRC`) alongside South Africa and Malawi. *(Exact late-2026 `SAMIDRC` withdrawal/residual troop status in eastern DRC requires primary SADC/TPDF confirmation: **UNVERIFIED / NEEDS PRIMARY SOURCE**.)*
    3. **Maritime / Indian Ocean:** Tanzania Naval Command secures Dar es Salaam, Tanga, Mtwara, and Zanzibar maritime approaches adjoining the southwestern Indian Ocean / East African trade corridor.
- **Documented Capabilities:**
  - *Verified Facts:* Professional conventional combined-arms force operating Chinese/Soviet-origin armor and artillery (Type 59G/T-55 tanks, Type 63A amphibious vehicles, BM-21/A100 MLRS, towed artillery), air force transport/fighter/helicopter elements, coastal naval patrol vessels, and proven multinational peacekeeping/stabilization logistics (`MONUSCO` FIB legacy, `SAMIM`, `SAMIDRC`).
  - *Force Strength & Deployed Totals:* Exact current active national headcount and exact deployed troop counts in Nangade (Mozambique) and any residual `SAMIDRC` contingent are **UNVERIFIED / NEEDS PRIMARY SOURCE**.
- **Key Corridors / Chokepoints:**
  - *Canonical RSI Corridors:* `RSI-COR-ECON-NORTHERN` (East African Great Lakes trade interface linking into Uganda/Rwanda/Burundi/DRC), `RSI-COR-SOC-GEOEPR` (regional baseline). *(Dar es Salaam–Central Corridor and Mtwara–Rovuma frontier tracked as plain geographic nodes.)*
  - *Key Chokepoints & Nodes:* Rovuma River frontier (Mtwara / Lindi LNG corridor adjoining Cabo Delgado, Mozambique), Nangade District (Mozambique bilateral buffer), Port of Dar es Salaam (Central Corridor maritime gateway to Rwanda/Burundi/DRC), Port of Tanga (EACOP pipeline terminus), Lake Tanganyika (Kigoma).
- **Verification Status & Gaps:**
  - *Evidentiary Status:* `verified_multi_source` for President Samia Suluhu Hassan and CDF Gen. Jacob John Mkunda, Rovuma/Nangade bilateral border posture against ISIS-Mozambique, and `SAMIDRC` deployment history (US AFRICOM ADF, Zitamar, The Chanzo); `single_source_unverified` for exact late-2026 troop totals in Mozambique and exact post-2025 `SAMIDRC` exit/residual status.
  - *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* (1) Audited active `TPDF` personnel strength across Land, Air, and Naval commands; (2) exact verified current headcount in Nangade/Cabo Delgado as of Dec 31, 2026; (3) primary official SADC/Tanzania confirmation of final `SAMIDRC` drawdown completion status.
