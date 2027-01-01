# De Facto Operational Borders Accuracy Audit — As of January 1, 2027

- **Audit Date (UTC):** `2027-01-01T00:00:00Z` (Friday, January 1, 2027)
- **Builder Script:** `scripts/build_defacto_verified_pockets.py`
- **Output Artifact:** `data/v1/geo/defacto-verified-pockets.geojson`
- **Output Size:** `663.7 KB` (`0.648 MB`, well under the `2.8 MB` ceiling; 3-decimal coordinate precision)
- **Total Features:** `120` verified / groundline-baseline operational pockets across `19` countries and `14` theaters
- **Dissolved Sub-National Units:** `1,176` real administrative units (`580` Admin-3 woredas + `540` Admin-2 districts/localities/counties + `56` Admin-1 provinces/states)
- **Synthetic Geometries:** `0` (100% derived from real OCHA COD-AB and Natural Earth sub-national polygons via exact pure-Python topological half-edge dissolve with `0` fallbacks and `0` invalid rings)

---

## 1. Strict Integrity & Sovereignty Invariants

| Invariant | Target | Verified Result |
| :--- | :--- | :--- |
| Non-EDF pockets inside Eritrea (`ISO: ERI`) | `0` | **`0`** (100% sovereign EDF territory preserved) |
| Unified Somalia ISO code (`SOM`) | All Somalia features = `SOM` | **`13/13`** pockets (`73` Admin-2 districts) strictly `ISO: SOM` |
| ARDUF operational scope | Strictly inside `ETH` | **`1/1`** pocket (`16` northern Afar Admin-3 woredas) strictly `ISO: ETH` |
| Admin-2 overlap check (`SDN`, `SSD`, `SOM`, `YEM`) | `0` overlapping districts | **`0`** overlaps across `540` assigned Admin-2 subunits |
| Topological dissolve fidelity | `0` fallbacks, `< 2%` area drift | **`0`** fallbacks; `5` interior enclave holes preserved cleanly |
| GeoJSON payload size | `< 2.8 MB` (3-decimal rounding) | **`0.648 MB`** (`663.7 KB`) |
| QA Firewall Audit (`scripts/qa_firewall_audit.py`) | `0` hits | **`0` hits** |

---

## 2. Resolution & Pocket Matrix by Theater and Admin Level

| Theater | Countries (ISO) | Admin Level | Pockets | Unique Actors | Subunits Dissolved | Source Geometry Dataset |
| :--- | :--- | :--- | ---: | ---: | ---: | :--- |
| **Ethiopia** | `ETH` | **Admin-3 (Woredas)** | 16 | 9 | 580 / 1,148 | `eth-woredas-admin3.geojson` (OCHA COD-AB) |
| **Sudan** | `SDN` | **Admin-2 (Localities)** | 15 | 5 | 113 / 188 | `priority-subunits.geojson` (OCHA COD-AB) |
| **South Sudan** | `SSD` | **Admin-2 (Counties)** | 4 | 2 | 19 / 78 | `priority-subunits.geojson` (OCHA COD-AB) |
| **Horn of Africa (Somalia)** | `SOM` | **Admin-2 (Districts)** | 13 | 9 | 73 / 91 | `priority-subunits.geojson` (OCHA COD-AB) |
| **Red Sea / Arabia (Yemen)** | `YEM` | **Admin-2 (Districts)** | 16 | 6 | 335 / 335 | `priority-subunits.geojson` (OCHA COD-AB) |
| **Central Africa** | `CAF` | **Admin-1 (Prefectures)** | 5 | 4 | 5 | `admin1-substate-horn.geojson` |
| **Great Lakes** | `COD` | **Admin-1 (Provinces)** | 3 | 2 | 3 | `admin1-substate-horn.geojson` |
| **Lake Chad** | `TCD`, `NER`, `NGA` | **Admin-1 (States/Regions)** | 5 | 2 | 5 | `admin1-substate-horn.geojson` |
| **Sahel** | `TCD`, `MLI`, `BFA`, `NER` | **Admin-1 (Regions/Provinces)** | 14 | 7 | 14 | `admin1-substate-horn.geojson` |
| **West Africa** | `NGA` | **Admin-1 (States)** | 3 | 2 | 3 | `admin1-substate-horn.geojson` |
| **Maghreb** | `LBY` | **Admin-1 (Districts)** | 6 | 4 | 6 | `admin1-substate-horn.geojson` |
| **Levant** | `SYR`, `LBN`, `PSE` | **Admin-1 (Governorates)** | 9 | 7 | 9 | `admin1-substate-horn.geojson` |
| **Mesopotamia** | `IRQ` | **Admin-1 (Governorates)** | 3 | 2 | 3 | `admin1-substate-horn.geojson` |
| **South-Central Asia** | `AFG`, `PAK` | **Admin-1 (Provinces)** | 8 | 5 | 8 | `admin1-substate-horn.geojson` |
| **TOTAL** | **19 Countries** | **Admin-3: 16 · Admin-2: 48 · Admin-1: 56** | **120** | **66** | **1,176** | **100% Real Sub-National Polygons** |

### Summary by Administrative Precision Tier
- **Admin-3 (Woreda-level, dissolved by zone):** `16` pockets (`580` woredas) — `ETH`
- **Admin-2 (District/Locality/County-level, dissolved by frontline):** `48` pockets (`540` subunits) — `SDN` (15), `SSD` (4), `SOM` (13), `YEM` (16)
- **Admin-1 (Province/State-level irregular polygons):** `56` pockets (`56` Admin-1 units) — `CAF` (5), `TCD` (2), `COD` (3), `MLI` (4), `BFA` (8), `NER` (2), `NGA` (6), `LBY` (6), `SYR` (4), `IRQ` (3), `LBN` (3), `PSE` (2), `AFG` (5), `PAK` (3)

---

## 3. Theater-by-Theater Border Audit (`2027-01-01`)

### 3.1 Sudan (`SDN`) — Upgraded from Admin-1 to Admin-2 (`188` Localities)
- **Precision Upgrade:** Replaced 8 coarse Admin-1 state slabs with **15 Admin-2 dissolved frontline pockets** spanning **113 localities** across **5 actors** (`920,357.3 km²`). The remaining **75 localities** (Red Sea, River Nile, Northern, Kassala, Gedaref, White Nile, northern Blue Nile around Ed Damazine, consolidated SAF Omdurman/Karrari, Al Manaqil, northern Sennar, eastern South Kordofan, and UNISFA Abyei) remain clean sovereign SAF / international base territory.
- **Actor Breakdown:**
  - **`RSF` (7 pockets, 71 localities):** West Darfur (all 8), South Darfur lowlands (20, excluding `Sharg Aj Jabal`), East Darfur (all 9), Central Darfur lowlands (6: `Zalingi`, `Azum`, `Wadi Salih`, `Mukjar`, `Bendasi`, `Um Dukhun` — excluding Jebel Marra), North Darfur encirclement belt (10: `Kutum`, `Kebkabiya`, `Melit`, `Al Koma`, `Um Kadadah`, `At Tawisha`, `Al Lait`, `Kelemando`, `As Serief`, `Saraf Omra`), West Kordofan (13, excluding UNISFA `Abyei`), and western/northern North Kordofan (5: `Bara`, `Gharb Bara`, `Soudari`, `Gebrat Al Sheikh`, `Um Dam Haj Ahmed`).
  - **`Darfur Joint Force` (1 pocket, 6 localities):** `Al Fasher`, `Dar As Salam`, `Al Malha`, `Um Baru`, `Kernoi`, and `At Tina` along the El Fasher bastion and northern Chad supply corridor.
  - **`SPLM-N al-Nur / SLA-AW` (1 pocket, 5 localities, `10,283.2 km²`):** Isolated accurately to the Jebel Marra massif — `Shamal Jabal Marrah` (Rokero), `Wasat Jabal Marrah` (Golo), `Gharb Jabal Marrah` (Nertiti), South Darfur `Sharg Aj Jabal` (East Jebel Marra), and North Darfur `Tawila` highland refuge.
  - **`SPLM-N al-Hilu` (2 pockets, 12 localities):** Nuba Mountains core in South Kordofan (9 localities: `Heiban` [Kauda], `Um Durein`, `Al Buram`, `Delami`, `Talawdi`, `Al Leri`, `Kadugli`, `Dilling`, `Habila - SK`) plus southern Blue Nile borderland pocket (`Al Kurmuk`, `Baw`, `Geisan` — excluding SAF Ed Damazine/Ar Rusayris).
  - **`SAF Contested Frontline` (4 pockets, 19 localities):** Khartoum tri-city contested zone (`Khartoum`, `Bahri`, `Sharg An Neel`, `Jebel Awlia`, `Um Bada`), Aj Jazirah contested belt (`Medani Al Kubra`, `Al Hasahisa`, `Al Kamlin`, `Sharg Al Jazirah`, `Janub Al Jazirah`, `Um Algura`), Sennar contested corridor (`Sinja`, `As Suki`, `Ad Dinder`, `Abu Hujar`, `Ad Dali`), and North Kordofan El Obeid hinge (`Sheikan`, `Ar Rahad`, `Um Rawaba`).
- **Source Basis:** ACLED, Yale Conflict Observatory, UN Panel of Experts on Sudan, OCHA COD-AB Admin-2.

### 3.2 South Sudan (`SSD`) — Upgraded from Admin-1 to Admin-2 (`78` Counties)
- **Precision Upgrade:** Replaced 3 whole-state slabs with **4 Admin-2 dissolved county pockets** spanning **19 counties** across **2 actors** (`126,248.9 km²`), leaving 59 SSPDF/government-held counties as sovereign base.
- **Actor Breakdown:**
  - **`SPLM-IO` (3 pockets, 14 counties):** Unity southern/central counties (`Guit`, `Koch`, `Leer`, `Mayendit`, `Panyijiar` — excluding SSPDF-aligned Bentiu/Rubkona, Mayom, and Pariang oilfields); Upper Nile Sobat & eastern border (`Luakpiny/Nasir`, `Ulang`, `Maiwut`, `Longochuk` — excluding Renk/Melut oilfields); Western Equatoria operational counties (`Mundri East`, `Mundri West`, `Mvolo`, `Tambura`, `Nagero`).
  - **`Nuer White Army` (1 pocket, 5 counties):** Northern/central Jonglei Lou Nuer & Gawaar belt (`Akobo`, `Uror`, `Nyirol`, `Ayod`, `Fangak` — excluding Bor South, Twic East, and Greater Pibor).
- **Source Basis:** UNMISS, ACLED, OCHA COD-AB Admin-2.

### 3.3 Somalia (`ISO: SOM`) — Upgraded from Admin-1 to Admin-2 (`91` Districts)
- **Precision Upgrade:** Replaced 17 coarse Admin-1 region slabs with **13 Admin-2 dissolved district pockets** spanning **73 districts** across **9 actors** (`632,499.1 km²`), strictly under unified `ISO: SOM` (the remaining 18 Banadir districts constitute the Mogadishu FGS capital base).
- **Key Border Corrections:**
  - **`ISIS-Somalia` (`1` pocket, `1` district, `7,384.1 km²`):** Previously painted the entire Bari region; now accurately isolated to `Qandala` (Cal Miskaad / Golis range), returning `Bossaso`, `Qardho`, `Caluula`, `Iskushuban`, and `Bandarbeyla` to **Puntland**.
  - **`Somaliland` (2 pockets, 12 districts) vs `SSC-Khatumo` (1 pocket, 5 districts) vs `Puntland` (1 pocket, 11 districts):** Accurately splits Togdheer (`Buuhoodle` / Cayn -> SSC-Khatumo; `Burco`, `Owdweyne`, `Sheikh` -> Somaliland), Sool (`Caynabo` -> Somaliland; `Laas Caanood`, `Taleex`, `Xudun` -> SSC-Khatumo), Sanaag (`Ceel Afweyn` -> Somaliland; `Ceerigaabo` -> SSC-Khatumo; `Laasqoray` -> Puntland), and Mudug (`Galdogob`, `Jariiban` -> Puntland; `Gaalkacyo`, `Hobyo`, `Xarardheere` -> Galmudug).
  - **`Al-Shabaab` (4 pockets, 14 districts):** Middle Juba (`Bu'aale`, `Jilib`, `Saakow`) + Lower Juba rural (`Jamaame`); Lower Shabelle rural (`Kurtunwaarey`, `Qoryooley`, `Sablaale`); Bay & Bakool rural (`Diinsoor`, `Qansax Dheere`, `Rab Dhuure`, `Tayeeglow`, `Waajid`); Galgaduud rural (`Ceel Buur`, `Ceel Dheer`).
  - **Federal Member States:** `Galmudug` (6 districts), `Hirshabelle` (7 districts: Hiraan + Middle Shabelle), `Southwest` (8 garrisoned districts across Bay, Bakool, and coastal Lower Shabelle), `Jubaland` (9 districts: Kismaayo, Afmadow, Badhaadhe + all 6 Gedo districts).
- **Source Basis:** UN Monitoring Team / Panel of Experts on Somalia, ACLED, Horn Groundline Baseline, OCHA COD-AB Admin-2.

### 3.4 Yemen (`YEM`) — Upgraded from Admin-1 to Admin-2 (`335` Districts)
- **Precision Upgrade:** Replaced 22 whole-governorate slabs with **16 Admin-2 dissolved district pockets** accounting for all **335 / 335 districts** across **6 actors** (`454,054.7 km²`) with `0` overlap.
- **Key Border Corrections:**
  - **`National Resistance` (1 pocket, 6 districts, `5,200.7 km²`):** Previously painted all of Ta'iz; now precisely traces the Mocha–Bab el-Mandab–Southern Hodeidah littoral (`Al Makha`, `Dhubab`, `Mawza'`, `Al Wazi'yah`, `Al Khukhah`, `Hays`).
  - **`Giants Brigades` (2 pockets, 9 districts, `17,522.9 km²`):** Newly delineated at Admin-2 across western Shabwah & southern Ma'rib (`Bayhan`, `Osaylan`, `Ayn`, `Markhah Al Olya`, `Markhah As Sufla`, `Nisab`, `Harib`) and western Lahj (`Al Madaribah Wa Al Aarah`, `Tur Al Bahah`).
  - **`AQAP` (1 pocket, 5 districts, `5,393.2 km²`):** Previously painted all of Abyan including Zinjibar; now precisely isolated to eastern Abyan & interior Shabwah mountain wadis (`Al Mahfad`, `Mudiyah`, `Jayshan`, `As Sa'id`, `Hatib`).
  - **`Ansar Allah` (4 pockets, 215 districts):** Northern highlands (`Sa'dah`, `Amran`, `Al Jawf`, 29 `Hajjah` districts excluding `Midi`/`Hayran`), Capital & central highlands (`Sana'a City`, `Sana'a`, `Dhamar`, `Al Mahwit`, `Raymah`), Red Sea littoral (24 `Al Hodeidah` districts excluding `Al Khukhah`/`Hays`), and southern frontlines (`Ibb`, `Al Bayda`, 7 northern `Ta'iz` districts, 10 western/southern `Ma'rib` districts, and 3 northern `Ad Dali'` districts).
  - **`PLC` (4 pockets, 45 districts):** Ma'rib energy/military core (`Ma'rib`, `Ma'rib City`, `Raghwan`), interior Wadi Hadramawt (18 First Military Region districts) & all 9 `Al Maharah` districts, `Ta'iz` City & southern highland axis (12 districts + Lahj `Al Maqatirah`), and northern Hajjah coastal foothold (`Midi`, `Hayran`).
  - **`STC` (4 pockets, 55 districts):** Aden (8), central/eastern Lahj (12) & western Abyan (8); southern `Ad Dali'` front (6); Shabwah Defense Forces energy/coastal belt (9); coastal Hadramawt / Mukalla (10) & Socotra (2).
- **Source Basis:** UN Panel of Experts on Yemen, ACLED, OCHA COD-AB Admin-2.

### 3.5 Ethiopia (`ETH`) — Admin-3 Woredas Dissolved by Zone (`1,148` Woredas)
- **Precision Upgrade:** Upgraded all **16 operational zone pockets** (`580` Admin-3 woredas across **9 actors**, `546,161.2 km²`) from un-dissolved multi-woreda packs to **topologically dissolved seam-free outer boundaries** (preserving interior enclave holes such as ENDF-held Bahir Dar town Admin).
- **Actor Breakdown:** `AFNM / Fano` (4 pockets, 211 woredas), `TDF / TPLF` (3 pockets, 75 woredas), `OLA` (3 pockets, 161 woredas), `Sidama Regional Force` (1 pocket, 37 woredas), `Hadiya Zone` (1 pocket, 17 woredas), `Benishangul / BPLM` (1 pocket, 12 woredas), `Gumuz` (1 pocket, 14 woredas), `ONLF` (1 pocket, 37 woredas), `ARDUF` (1 pocket, 16 northern Afar woredas — strictly inside `ETH`).
- **Source Basis:** Frontlines.et, ACLED, Multi-Source Horn Groundline Baseline, OCHA COD-AB Admin-3.

### 3.6 Extended Conflict Theaters (`14` Countries) — Admin-1 Irregular Polygons Preserved
Preserved all **56 real irregular Admin-1 polygons** across the 14 extended Afro-Eurasian conflict theaters:
- **Central Africa (`CAF`, 5):** `PRNC / Misiria (RSF-Aligned)` (Vakaga), `FPRC / CPC` (Haute-Kotto), `CPC / Azande Periphery` (Haut-Mbomou), `CPC` (Mbomou, Basse-Kotto). Source: UN MINUSCA / ACLED.
- **Chad (`TCD`, 2):** `ISWAP / Boko Haram` (Lac), `FACT / Northern Borderland Militias` (Tibesti). Source: MNJTF / ACLED.
- **DR Congo (`COD`, 3):** `M23 / AFC` (North Kivu, South Kivu), `ADF / CODECO` (Orientale / Ituri). Source: UN MONUSCO / ACLED.
- **Sahel & West Africa (`MLI` 4, `BFA` 8, `NER` 2, `NGA` 6):** `CSP-FLA (Azawad) / JNIM` (Kidal, Tombouctou), `JNIM / ISGS` (Gao, Mopti, Soum, Oudalan, Séno, Yagha, Gnagna, Gourma, Tapoa, Kompienga, Tillabéri), `ISWAP / Boko Haram` (Diffa, Borno, Yobe, Adamawa), `NW Armed Groups / Lakurawa` (Zamfara, Katsina, Sokoto). Source: ACLED / MNJTF.
- **Libya (`LBY`, 6):** `GNU-Aligned Coalitions` (Tripoli, Misrata), `LNA` (Benghazi, Sirte, Sabha, Kufra). Source: UNSMIL / ACLED.
- **Levant & Mesopotamia (`SYR` 4, `IRQ` 3, `LBN` 3, `PSE` 2):** `Suwayda Druze Autonomy` (As-Suwayda), `SDF / DAANES` (Al-Hasakah, Al-Raqqah, Deir ez-Zor), `KRG (KDP/PUK)` (Erbil, Duhok, Sulaymaniyah), `Hezbollah / Contested South & Beqaa` (South, Nabatieh, Beqaa), `Gaza Strip` & `West Bank`. Source: UN OCHA / UNIFIL / Multi-Source Levant Baseline.
- **South-Central Asia (`AFG` 5, `PAK` 3):** `NRF / Anti-IEA` (Baghlan, Parwan, Badakhshan), `ISKP` (Kunar, Nangarhar), `TTP` (Khyber Pakhtunkhwa, FATA), `BLA` (Balochistan). Source: UNAMA / ACLED.

---

## 4. Verification Commands & Results

```bash
python3 scripts/build_defacto_verified_pockets.py
python3 scripts/qa_firewall_audit.py
```

- **Builder Output:** `120` verified/baseline pockets across `19` countries (`663.7 KB` / `0.648 MB`); `ERI non-EDF pockets: 0`; `admin3: 16`, `admin2: 48`, `admin1: 56`.
- **QA Firewall Audit:** `0 hits` across the entire repository tree.
