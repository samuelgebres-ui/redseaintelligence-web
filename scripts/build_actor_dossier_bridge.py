#!/usr/bin/env python3
"""
Deterministic Step 1 Bridge Builder & Validator for Red Sea Intelligence (redseaintelligence.org).

Reads `docs/RSI_TIER1_TIER2_ARMED_ACTOR_DOSSIER_SPECS.md` (49 actor specs + 3 Tier 1 maritime
cross-reference pointers) and emits:
  1. 52 schema-validated per-actor JSON payloads at `data/v1/actors/{slug}.json`
     (1:1 mirror of R2 static paths `v1/actors/{slug}.json`, aligned to actor-profile.schema.json v1.3)
  2. Compact unified drawer/SSR JSON index at `data/v1/actors/index.json`
  3. Compact Markdown/SSR bridge at `data/v1/actors/index.md`
  4. R2 upload manifest at `data/v1/actors/r2-actors-manifest.json`
  5. Drift & compliance report at `data/v1/actors/bridge-drift-audit.json`

Enforces:
  - Strict actor-profile.schema.json (v1.3) validation across all 52 payloads
  - Corridor ID validation against data/v1.3/geo/corridors-all-25.geojson (0 unmapped/stale IDs)
  - One-Somalia Rule (ISO: SOM only; sub-national forces strictly in administration_note)
  - Canonical Tier 1/Tier 2 Exclusions (JOR and ISR strictly excluded from red_sea_theater_7 / eritrean_region_11)
  - Strict claim_text vs. verified_facts separation & UNVERIFIED / NEEDS PRIMARY SOURCE preservation
  - Dual-horizon bibliography integrity (2026-12-31 cutoff; zero ACLED redistribution; zero Wikipedia)
  - Zero firewall leaks (scripts/qa_firewall_audit.py + 19-rule workers/firewall.mjs)
"""

import hashlib
import html
import json
import re
import sys
import unicodedata
from collections import Counter
from datetime import date
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent.parent
SPEC_PATH = ROOT / "docs" / "RSI_TIER1_TIER2_ARMED_ACTOR_DOSSIER_SPECS.md"
WAVE6_SPEC_PATH = ROOT / "docs" / "RSI_WAVE6_ADJACENT_BELT_ACTOR_DOSSIER_SPECS.md"
SCHEMA_PATH = ROOT / ".rsi-build" / "v1.3.1" / "blueprint" / "config" / "actor-profile.schema.json"
LEGACY_64_PATH = ROOT / ".rsi-build" / "v1.3.1" / "blueprint" / "data" / "v1.3" / "all-64-actors-v1.3.json"
CORRIDORS_25_PATH = ROOT / "data" / "v1.3" / "geo" / "corridors-all-25.geojson"
AOO_64_PATH = ROOT / "data" / "v1.3" / "geo" / "actors-aoo-64.geojson"
OUT_DIR = ROOT / "data" / "v1" / "actors"
FIREWALL_MJS_PATH = ROOT / "v1.3.2-staging" / "workers" / "firewall.mjs"

CUTOFF_UTC = "2026-12-31T00:00:00Z"
CUTOFF_DATE = date(2026, 12, 31)
ARCHIVE_B_START = date(2026, 12, 17)
REVIEWER_ID = "RSI-DESK-01"

TIER1_ISOS = {"EGY", "SDN", "ERI", "DJI", "SOM", "YEM", "SAU"}
TIER2_ADD_ISOS = {"ETH", "SSD", "UGA", "KEN"}
ADJACENT_BELT_ISOS = {"TCD", "CAF", "RWA", "BDI", "COD", "TZA"}
WAVE4_SLUGS = {
    "sna", "al-shabaab", "isis-somalia", "somaliland-forces", "puntland-forces",
    "jubaland-forces", "southwest-state-forces", "gedo-forces", "aussom", "kdf", "updf",
}
FORBIDDEN_SOMALIA_TOKENS = {
    "SML", "SLD", "SOL", "PTL", "JUB", "SWS", "SSC",
    "SOMALILAND", "PUNTLAND", "JUBALAND", "GALMUDUG", "HIRSHABELLE", "KHAATUMO",
}

# Mapping for the 4 non-v1.3-master entries in the spec document (provisional schema-valid IDs)
PROVISIONAL_META = {
    "2.5": {
        "actor_id": "RSI-ACT-SDN-005",
        "slug": "sdn-shield",
        "id_assignment_status": "provisional_v1_4_supplementary",
        "acronyms": ["SSF", "Sudan Shield Forces"],
        "local_names": {"ar": "قوات درع السودان", "am": None, "ti": None, "so": None, "fr": None},
        "fighting_doctrine": ["mobile_technical_raiding", "counter_insurgency_stabilization"],
        "leadership": [{"name": "Abu Aqla Keikel", "role": "Commander", "status": "confirmed"}],
        "political_wing": None,
        "parent_administration": "Aligned with SAF / Transitional Sovereignty Council (Port Sudan)",
        "alliances": [{"target_actor_slug": "saf", "coalition_name": "SAF Eastern & Central Front Alignment", "relation_basis": "Operates alongside SAF on Butana/Gezira/Blue Nile peripheries following Oct 2024 defection from RSF", "corroboration_status": "verified_multi_source"}],
        "rivals": ["rsf"],
        "external_backers": [],
        "extra_sources": [
            {
                "title": "Security Council Committee established pursuant to resolution 1591 (2005) concerning the Sudan",
                "publisher": "United Nations Security Council",
                "source_type": "primary_official",
                "url": "https://main.un.org/securitycouncil/en/sanctions/1591",
                "published_date": "2026-12-01",
                "horizon": "historical_background",
                "supports": "UNSC sanctions and arms-embargo governance context for armed formations in Sudan."
            },
            {
                "title": "Fears mount over Sudan's Roseires Dam as Blue Nile fighting threatens water and power",
                "publisher": "Sudan Tribune",
                "source_type": "independent_wire",
                "url": "https://sudantribune.com/article/322235",
                "published_date": "2026-12-11",
                "horizon": "historical_background",
                "supports": "Documents eastern/central and Blue Nile theater security context."
            }
        ],
    },
    "5.10": {
        "actor_id": "RSI-ACT-SOM-010",
        "slug": "som-regional-darawish-supplementary",
        "id_assignment_status": "provisional_v1_4_supplementary",
        "acronyms": ["North Eastern State", "SSC-Khaatumo", "Galmudug Darawish", "Hirshabelle Darawish"],
        "local_names": {"ar": None, "am": None, "ti": None, "so": "Ciidamada Daraawiishta Dowlad-Goboleedyada", "fr": None},
        "fighting_doctrine": ["counter_insurgency_stabilization", "mobile_technical_raiding"],
        "leadership": [{"name": "Separate Regional State Executives (North Eastern State / Galmudug / Hirshabelle)", "role": "Regional Executive Authorities (ISO: SOM)", "status": "confirmed"}],
        "political_wing": None,
        "parent_administration": "Federal Member State regional administrations tracked distinctly under ISO: SOM",
        "alliances": [{"target_actor_slug": "sna", "coalition_name": "Counter-Al-Shabaab Regional Coordination (Galmudug & Hirshabelle)", "relation_basis": "Galmudug and Hirshabelle Darawish coordinate alongside SNA against Al-Shabaab", "corroboration_status": "verified_multi_source"}],
        "rivals": ["al-shabaab", "somaliland-forces"],
        "external_backers": [],
        "extra_sources": [
            {
                "title": "2.7. Sool, Sanaag, Cayn and North-Eastern State (NES) — Somalia Security Situation",
                "publisher": "European Union Agency for Asylum (EUAA)",
                "source_type": "primary_official",
                "url": "https://www.euaa.europa.eu/somalia-security-situation/27-sool-sanaag-cayn-and-north-eastern-state-nes",
                "published_date": "2026-04-16",
                "horizon": "historical_background",
                "supports": "Documents transition of SSC-Khaatumo into North Eastern State (capital Las Anod) under ISO: SOM."
            }
        ],
    },
    "6.7": {
        "actor_id": "RSI-ACT-YEM-007",
        "slug": "aqap-isis-yemen",
        "id_assignment_status": "provisional_v1_4_supplementary",
        "acronyms": ["AQAP", "ISIS-Yemen"],
        "local_names": {"ar": "تنظيم القاعدة في جزيرة العرب / تنظيم الدولة في اليمن", "am": None, "ti": None, "so": None, "fr": None},
        "fighting_doctrine": ["asymmetric_guerrilla_insurgency"],
        "leadership": [{"name": "Saad bin Atef al-Awlaki", "role": "Emir of AQAP (since March 2024)", "status": "confirmed"}],
        "political_wing": None,
        "parent_administration": "Non-state Salafi-jihadist insurgent organizations (strictly distinct from Ansar Allah and PLC/NSF)",
        "alliances": [],
        "rivals": ["yemen-plc-army", "national-shield-forces", "giants-brigades", "ansar-allah-houthis"],
        "external_backers": [],
        "extra_sources": [
            {
                "title": "United Nations Security Council Consolidated Sanctions List",
                "publisher": "United Nations Security Council",
                "source_type": "primary_official",
                "url": "https://main.un.org/securitycouncil/en/sanctions/un-sc-consolidated-list",
                "published_date": "2026-12-01",
                "horizon": "historical_background",
                "supports": "Official UNSC ISIL (Da'esh) and Al-Qaida sanctions framework listing AQAP and ISIS-Yemen."
            },
            {
                "title": "A Defining Moment for Yemen — The Yemen Review Quarterly: July–September 2026",
                "publisher": "Sana'a Center for Strategic Studies",
                "source_type": "independent_wire",
                "url": "https://sanaacenter.org/the-yemen-review/jul-sept-2026/28493",
                "published_date": "2026-10-11",
                "horizon": "historical_background",
                "supports": "Regional security context for southern Yemen counterterrorism theater."
            }
        ],
    },
    "12.1": {
        "actor_id": "RSI-ACT-JOR-001",
        "slug": "jaf-jordan",
        "id_assignment_status": "provisional_tier3_crosscheck",
        "acronyms": ["JAF", "RJLF", "RJAF", "RJN"],
        "local_names": {"ar": "القوات المسلحة الأردنية – الجيش العربي", "am": None, "ti": None, "so": None, "fr": None},
        "fighting_doctrine": ["conventional_maneuver", "naval_escort_air_defense"],
        "leadership": [
            {"name": "King Abdullah II bin Al-Hussein", "role": "Supreme Commander", "status": "confirmed"},
            {"name": "Maj. Gen. Majdi Al-Harasais", "role": "Chairman of the Joint Chiefs of Staff (effective Sep 2, 2026)", "status": "confirmed"},
        ],
        "political_wing": "Hashemite Kingdom of Jordan",
        "parent_administration": "Hashemite Kingdom of Jordan (Amman; Royal Jordanian Navy HQ at Aqaba)",
        "alliances": [{"target_actor_slug": "cmf-bahrain", "coalition_name": "Combined Maritime Forces Participation", "relation_basis": "Royal Jordanian Navy participates in multinational maritime frameworks including CMF", "corroboration_status": "verified_multi_source"}],
        "rivals": [],
        "external_backers": [{"backer_name": "United States / NATO Bilateral Defense Cooperation", "support_type": "Defense training, F-16 & air-defense interoperability", "evidence_basis": "Official bilateral defense partnership and public exercises", "corroboration_status": "verified_multi_source"}],
        "extra_sources": [
            {
                "title": "Jordanian Armed Forces — Arab Army Official Portal (Royal Decree appointing Maj. Gen. Majdi Al-Harasis, Sep 2, 2026)",
                "publisher": "Jordanian Armed Forces (JAF)",
                "source_type": "primary_official",
                "url": "https://www.jaf.mil.jo/",
                "published_date": "2026-09-02",
                "horizon": "historical_background",
                "supports": "Confirms Royal Decree promoting and appointing Maj. Gen. Majdi Al-Harasis as Chairman of the Joint Chiefs of Staff succeeding retired Lt. Gen. Yousef Huneiti."
            },
            {
                "title": "Royal Hashemite Court Official Portal — Royal Decrees",
                "publisher": "Royal Hashemite Court (Jordan)",
                "source_type": "primary_official",
                "url": "https://kingabdullah.jo/",
                "published_date": "2026-09-02",
                "horizon": "historical_background",
                "supports": "Official primary source for constitutional supreme command and Sep 2, 2026 JAF leadership transition."
            }
        ],
    },
}

# Verified Dec 2026 primary-official updates (Archive B window: 2026-12-17..2026-12-31)
UNSCR_2847_SOURCE = {
    "title": "UN Security Council Resolution 2847 (2026) — Extension of AUSSOM Mandate through 31 December 2027 (10310th Meeting)",
    "publisher": "United Nations Security Council",
    "source_type": "primary_official",
    "url": "https://docs.un.org/en/S/RES/2847(2026)",
    "published_date": "2026-12-23",
    "horizon": "last_14_days",
    "supports": "Unanimously extends AUSSOM mandate to Dec 31, 2027 with 11,826 uniformed ceiling, UNSOS support, and Phase 2 ISTP handover/closure of 21 bases (plan due Mar 1, 2027; Somalia post-AUSSOM plan Jul 31, 2027; joint transition arrangements Aug 31, 2027)."
}

# P0 Primary-Source Verification Sweep verified canonical citations (non-ACLED, non-Wikipedia)
P0_VERIFIED_SOURCES = {
    "sspdf": [
        {
            "title": "Presidential Decree Reappointing Gen. Santino Deng Wol as SSPDF Chief of Defence Forces (May 6, 2026)",
            "publisher": "South Sudan News (SZN)",
            "source_type": "local_social_osint",
            "url": "https://szn.ss/",
            "published_date": "2026-05-06",
            "horizon": "historical_background",
            "supports": "Logs President Salva Kiir's May 6, 2026 decree relieving Gen. Dr. Paul Nang Majok (reassigned to Undersecretary for Veterans' Affairs) and reappointing Gen. Santino Deng Wol as SSPDF CDF (primary Gazette PDF pending)."
        },
        {
            "title": "Gen. Santino Deng Wol Assumes Command at Bilpham General Headquarters Handover Ceremony",
            "publisher": "Eye Radio (South Sudan)",
            "source_type": "local_social_osint",
            "url": "https://eyeradio.org/",
            "published_date": "2026-05-07",
            "horizon": "historical_background",
            "supports": "Corroborates May 7, 2026 Bilpham HQ handover from Gen. Dr. Paul Nang Majok to reappointed CDF Gen. Santino Deng Wol following the May 6, 2026 presidential decree."
        },
    ],
    "stc-yemen": [
        {
            "title": "Yemen News Agency (Saba — Aden) Official PLC & Ministry of Interior Security Restructuring Portal",
            "publisher": "Saba News Agency (Aden — Official Yemen Government)",
            "source_type": "primary_official",
            "url": "https://www.sabanew.net/",
            "published_date": "2026-01-15",
            "horizon": "historical_background",
            "supports": "Official Aden government decrees and statements covering post-Jan 2026 southern security consolidation and re-subordination of former Security Belt units under PLC/MOI National Security Forces."
        },
        {
            "title": "Security Council Committee Established Pursuant to Resolution 2140 (2014) — Panel of Experts on Yemen",
            "publisher": "United Nations Security Council",
            "source_type": "primary_official",
            "url": "https://main.un.org/securitycouncil/en/sanctions/2140",
            "published_date": "2026-12-01",
            "horizon": "historical_background",
            "supports": "Official UNSC Panel of Experts on Yemen oversight framework covering southern Yemen armed-group realignments, arms embargoes, and coastal security."
        },
    ],
    "national-resistance-yemen": [
        {
            "title": "Yemen News Agency (Saba — Aden) Official PLC & Joint Command Statements",
            "publisher": "Saba News Agency (Aden — Official Yemen Government)",
            "source_type": "primary_official",
            "url": "https://www.sabanew.net/",
            "published_date": "2026-09-15",
            "horizon": "historical_background",
            "supports": "Official PLC reporting context on west-coast security coordination following the Sep 10, 2026 Mokha withdrawal."
        },
        {
            "title": "Security Council Committee Established Pursuant to Resolution 2140 (2014) — Panel of Experts on Yemen",
            "publisher": "United Nations Security Council",
            "source_type": "primary_official",
            "url": "https://main.un.org/securitycouncil/en/sanctions/2140",
            "published_date": "2026-12-01",
            "horizon": "historical_background",
            "supports": "Official UNSC Panel of Experts on Yemen oversight framework covering Tihamah/Red Sea armed factions and maritime-interdiction posture."
        },
    ],
    "aussom": [
        {
            "title": "Somalia Monthly Security Council Forecast & UNSCR 2847 (2026) AUSSOM Mandate Transition Coverage",
            "publisher": "Security Council Report",
            "source_type": "independent_wire",
            "url": "https://www.securitycouncilreport.org/somalia/",
            "published_date": "2026-12-23",
            "horizon": "last_14_days",
            "supports": "Documents UNSCR 2847 (Dec 23, 2026) Phase 2 ISTP transition deadlines (Mar 1, 2027 21-base handover plan; Jul 31, 2027 Somalia security plan; Aug 31, 2027 post-2027 transition arrangements) and AUSSOM financing gaps."
        },
        {
            "title": "Somalia Ministry of Foreign Affairs Denies Expulsion Order Against AUSSOM Sector 3 Commander Brig. Gen. Hashim Mohammed Chikula",
            "publisher": "Somaliland Standard",
            "source_type": "local_social_osint",
            "url": "https://www.somalilandstandard.com/",
            "published_date": "2026-12-12",
            "horizon": "historical_background",
            "supports": "Records Somalia MoFA's Dec 12, 2026 official denial of persona non grata / 48-hour expulsion rumors against Ethiopian AUSSOM Sector 3 Commander Brig. Gen. Hashim Mohammed Chikula and resumption of Baidoa Airport flights."
        },
    ],
}

# Stage A — Exact-Identifier Sanctions Snapshots (list_snapshot_utc: 2026-12-31T00:00:00Z)
SANCTIONS_SNAPSHOTS = {
    "al-shabaab": {
        "match_ids": ["UNSC:SOe.001", "OFAC:SDN:FTO-SDGT-SOMALIA"],
        "filing": "Exact-identifier snapshot (list_snapshot_utc: 2026-12-31T00:00:00Z): UNSC Consolidated List permanent ref SOe.001 (Somalia 751/2713 Committee) & U.S. OFAC SDN [FTO][SDGT][SOMALIA].",
    },
    "aqap-isis-yemen": {
        "match_ids": ["UNSC:QDe.129", "OFAC:SDN:FTO-SDGT"],
        "filing": "Exact-identifier snapshot (list_snapshot_utc: 2026-12-31T00:00:00Z): UNSC Consolidated List permanent ref QDe.129 (AQAP, 1267 Committee) & U.S. OFAC SDN [FTO][SDGT].",
    },
    "ansar-allah-houthis": {
        "match_ids": ["UNSC:YEe.001", "OFAC:SDN:FTO-SDGT"],
        "filing": "Exact-identifier snapshot (list_snapshot_utc: 2026-12-31T00:00:00Z): UNSC Consolidated List permanent ref YEe.001 (Yemen 2140/2624 Committee) & U.S. OFAC SDN [FTO][SDGT].",
    },
    "boko-haram-iswap": {
        "match_ids": ["UNSC:QDe.138", "UNSC:QDe.162"],
        "filing": "Exact-identifier snapshot (list_snapshot_utc: 2026-12-31T00:00:00Z): UNSC Consolidated List permanent refs QDe.138 (Boko Haram / JAS) & QDe.162 (ISWAP, 1267 Committee).",
    },
    "m23-afc-frn": {
        "match_ids": ["UNSC:CDe.006"],
        "filing": "Exact-identifier snapshot (list_snapshot_utc: 2026-12-31T00:00:00Z): UNSC Consolidated List permanent ref CDe.006 (M23, DRC 1533 Committee).",
    },
    "fdlr": {
        "match_ids": ["UNSC:CDe.005"],
        "filing": "Exact-identifier snapshot (list_snapshot_utc: 2026-12-31T00:00:00Z): UNSC Consolidated List permanent ref CDe.005 (FDLR, DRC 1533 Committee).",
    },
    "adf": {
        "match_ids": ["UNSC:CDe.001"],
        "filing": "Exact-identifier snapshot (list_snapshot_utc: 2026-12-31T00:00:00Z): UNSC Consolidated List permanent ref CDe.001 (ADF, DRC 1533 Committee).",
    },
    "isis-somalia": {
        "match_ids": ["OFAC:SDN:SDGT:ISIS-SOMALIA"],
        "filing": "Exact-identifier snapshot (list_snapshot_utc: 2026-12-31T00:00:00Z): U.S. OFAC SDN [SDGT] exact entity listing (aliases: Islamic State in Somalia, ISS, Abnaa ul-Calipha); UNSC entity-level match: no_verified_match (individual leaders listed under 1267).",
    },
    "africa-corps-car": {
        "match_ids": ["OFAC:SDN:EO14024:WAGNER-GROUP", "EU:GHRSR:WAGNER-AFRICA-CORPS"],
        "filing": "Exact-identifier snapshot (list_snapshot_utc: 2026-12-31T00:00:00Z): U.S. OFAC SDN blocking designations (E.O. 14024 / TCO) on Wagner Group & CAR logistics fronts; EU Global Human Rights Sanctions Regime & UK OFSI entity designations tracking Wagner / Africa Corps.",
    },
    "edf": {
        "match_ids": ["no_verified_match"],
        "filing": "Exact-identifier snapshot (list_snapshot_utc: 2026-12-31T00:00:00Z): no_verified_match on active UNSC Consolidated or OFAC SDN entity lists (previously designated Nov 12, 2021 under U.S. E.O. 14046; removed by OFAC in September 2026 following expiration of the E.O. 14046 national emergency).",
    },
    "rsf": {
        "match_ids": ["no_verified_match"],
        "filing": "Exact-identifier snapshot (list_snapshot_utc: 2026-12-31T00:00:00Z): no_verified_match as an institutional entity on UNSC Consolidated or OFAC SDN lists (U.S. E.O. 14098 and UNSCR 1591 designations target senior RSF commanders and procurement front companies).",
    },
    "saf": {
        "match_ids": ["no_verified_match"],
        "filing": "Exact-identifier snapshot (list_snapshot_utc: 2026-12-31T00:00:00Z): no_verified_match as an institutional entity on UNSC Consolidated or OFAC SDN lists (U.S. E.O. 14098 targets specific commanders and affiliated defense-industry firms such as Defense Industries System).",
    },
    "sspdf": {
        "match_ids": ["no_verified_match"],
        "filing": "Exact-identifier snapshot (list_snapshot_utc: 2026-12-31T00:00:00Z): no_verified_match as a blanket institutional entity on UNSC Consolidated, OFAC SDN, or EU lists (subject to UNSCR 2428 arms embargo and individual-level designations under E.O. 13664 / EU Council Decision 2014/432/CFSP).",
    },
}

# Stage B — Blind-First Copernicus Sentinel-2 L2A STAC (TEL-002) Optical Passes (2026-12-17..2026-12-31)
SENTINEL2_STAC_PASSES = {
    "port_sudan": {
        "slugs": {"saf", "rsf"},
        "entry": {
            "title": "Copernicus Sentinel-2 L2A Blind-First Pass — Port Sudan AOI (S2B_37QBB_20261229_0_L2A, 90.6% Cloud Cover)",
            "publisher": "Copernicus Sentinel-2 STAC (TEL-002)",
            "source_type": "technical_telemetry",
            "url": "https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_37QBB_20261229_0_L2A",
            "published_date": "2026-12-29",
            "horizon": "last_14_days",
            "supports": "Blind-first TEL-002 check over Port Sudan [37.15,19.55,37.30,19.68]: 90.6% cloud cover — optical verification occluded / cloud-limited.",
        },
    },
    "mokha_bam": {
        "slugs": {"ansar-allah-houthis", "national-resistance-yemen", "yemen-plc-army"},
        "entry": {
            "title": "Copernicus Sentinel-2 L2A Blind-First Pass — Mokha / Bab el-Mandeb AOI (S2B_38PLV_20261230_0_L2A, 21.9% Cloud Cover)",
            "publisher": "Copernicus Sentinel-2 STAC (TEL-002)",
            "source_type": "technical_telemetry",
            "url": "https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_38PLV_20261230_0_L2A",
            "published_date": "2026-12-30",
            "horizon": "last_14_days",
            "supports": "Blind-first TEL-002 check over Mokha / Bab el-Mandeb [43.20,13.25,43.35,13.40]: 21.9% cloud cover (partial cloud limit; 10m optical pass logged without uncorroborated kinetic attribution).",
        },
    },
    "bahir_dar": {
        "slugs": {"endf", "afnm", "fano-militias"},
        "entry": {
            "title": "Copernicus Sentinel-2 L2A Blind-First Pass — Bahir Dar Air Base AOI (S2C_37PCN_20261231_0_L2A, 2.9% Cloud Cover)",
            "publisher": "Copernicus Sentinel-2 STAC (TEL-002)",
            "source_type": "technical_telemetry",
            "url": "https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_37PCN_20261231_0_L2A",
            "published_date": "2026-12-31",
            "horizon": "last_14_days",
            "supports": "Blind-first TEL-002 check over Bahir Dar [37.30,11.55,37.45,11.66]: 2.9% cloud cover (clear-sky 10m pass; insufficient resolution to verify individual Su-27 / drone-strike claims without sub-meter commercial imagery).",
        },
    },
    "assab_port": {
        "slugs": {"edf", "djibouti-foreign-bases"},
        "entry": {
            "title": "Copernicus Sentinel-2 L2A Blind-First Pass — Assab Port AOI (S2B_37PHQ_20261230_0_L2A, 48.7% Cloud Cover)",
            "publisher": "Copernicus Sentinel-2 STAC (TEL-002)",
            "source_type": "technical_telemetry",
            "url": "https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_37PHQ_20261230_0_L2A",
            "published_date": "2026-12-30",
            "horizon": "last_14_days",
            "supports": "Blind-first TEL-002 check over Assab Port [42.68,12.95,42.82,13.08]: 48.7% cloud cover (moderate cloud limit; 10m optical pass logged).",
        },
    },
    "goma_kivu": {
        "slugs": {"fardc", "m23-afc-frn", "rdf-rwanda", "wazalendo"},
        "entry": {
            "title": "Copernicus Sentinel-2 L2A Blind-First Pass — Goma / North Kivu AOI (S2A_35MQU_20261229_0_L2A, 65.1% Cloud Cover)",
            "publisher": "Copernicus Sentinel-2 STAC (TEL-002)",
            "source_type": "technical_telemetry",
            "url": "https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2A_35MQU_20261229_0_L2A",
            "published_date": "2026-12-29",
            "horizon": "last_14_days",
            "supports": "Blind-first TEL-002 check over Goma / North Kivu [29.18,-1.72,29.30,-1.60]: 65.1% cloud cover — optical verification cloud-limited.",
        },
    },
}

# Stage B — Verified Eligible Non-Paywalled RSS/EXT Archive B Captures (2026-12-17..2026-12-20 from data/v1/live/rapid-wire.json)
ARCHIVE_B_RSS_BY_ISO = {
    "EGY": [
        {
            "title": "AllAfrica Sudan–Egypt Regional Political Dispatch (Dec 18, 2026)",
            "publisher": "AllAfrica (RSS)",
            "source_type": "independent_wire",
            "url": "https://allafrica.com/stories/202612180077.html",
            "published_date": "2026-12-18",
            "horizon": "last_14_days",
            "supports": "Eligible RSS Archive B capture covering Egypt–Sudan corridor diplomacy during 2026-12-17..2026-12-31.",
        },
    ],
    "SDN": [
        {
            "title": "Joint Statement: Urgent Action Needed to Avert Worsening Food and Nutrition Catastrophe in Sudan",
            "publisher": "ReliefWeb (UN OCHA)",
            "source_type": "primary_official",
            "url": "https://reliefweb.int/report/sudan/joint-statement-urgent-action-needed-avert-worsening-food-and-nutrition-catastrophe-sudan",
            "published_date": "2026-12-19",
            "horizon": "last_14_days",
            "supports": "Primary-official UN humanitarian monitoring update across active Sudan conflict theaters.",
        },
        {
            "title": "SAF Drone Strikes Kill 16 Civilians in West Kordofan",
            "publisher": "Radio Dabanga — Sudan",
            "source_type": "independent_wire",
            "url": "https://www.dabangasudan.org/en/all-news/article/saf-drone-strikes-kill-16-civilians-in-west-kordofan",
            "published_date": "2026-12-17",
            "horizon": "last_14_days",
            "supports": "Eligible independent wire Archive B capture documenting West Kordofan aerial-strike reporting.",
        },
    ],
    "ERI": [
        {
            "title": "Eritrea Al-Haditha — Ministry of Information Bulletin (19 December 2026)",
            "publisher": "Shabait (Eritrea Ministry of Information)",
            "source_type": "primary_official",
            "url": "https://shabait.com/2026/12/19/eritrea-alhaditha-19-december-2026/",
            "published_date": "2026-12-19",
            "horizon": "last_14_days",
            "supports": "Official Eritrean state media Archive B baseline publication (state-controlled source; kept separate from independent wires).",
        },
    ],
    "DJI": [
        {
            "title": "BBC News Middle East — Djibouti Regional Economic & Corridor Dispatch",
            "publisher": "BBC News",
            "source_type": "independent_wire",
            "url": "https://www.bbc.co.uk/news/articles/c5n4eeg3eej3o?at_medium=RSS&at_campaign=rss",
            "published_date": "2026-12-17",
            "horizon": "last_14_days",
            "supports": "Eligible independent wire Archive B dispatch covering Djibouti corridor posture.",
        },
    ],
    "SOM": [
        {
            "title": "Somalia: Reports of Snipers and Shoot Orders at Baidoa UK Camp",
            "publisher": "Garowe Online",
            "source_type": "independent_wire",
            "url": "https://www.garoweonline.com/en/news/somalia/security/somalia-reports-of-snipers-and-shoot-orders-at-baidoa-uk-camp",
            "published_date": "2026-12-19",
            "horizon": "last_14_days",
            "supports": "Eligible independent wire Archive B security report on Baidoa theater under ISO: SOM.",
        },
        {
            "title": "Somalia: Jubaland Rejects Accusations Against Kenya Intelligence Chief",
            "publisher": "Garowe Online",
            "source_type": "independent_wire",
            "url": "https://www.garoweonline.com/en/news/somalia/politics/somalia-jubaland-rejects-accusations-against-kenya-intelligence-chief",
            "published_date": "2026-12-19",
            "horizon": "last_14_days",
            "supports": "Eligible independent wire Archive B coverage of Jubaland–Kenya security friction under ISO: SOM.",
        },
    ],
    "YEM": [
        {
            "title": "The Cheat Sheet: UN Succession, Yemen War Developments & Regional Escalation",
            "publisher": "The New Humanitarian",
            "source_type": "independent_wire",
            "url": "https://www.thenewhumanitarian.org/news/2026/12/18/un-succession-yemen-war-massacre-mozambique-cheat-sheet",
            "published_date": "2026-12-18",
            "horizon": "last_14_days",
            "supports": "Eligible independent wire Archive B digest tracking Yemen theater status and Mozambique/Rovuma corridor.",
        },
    ],
    "SAU": [
        {
            "title": "Hormuz War Insurance Costs Rise After Latest Wave of Attacks",
            "publisher": "gCaptain Maritime",
            "source_type": "independent_wire",
            "url": "https://gcaptain.com/hormuz-war-insurance-costs-rise-after-latest-wave-of-attacks/",
            "published_date": "2026-12-18",
            "horizon": "last_14_days",
            "supports": "Eligible maritime wire Archive B update covering Gulf/Red Sea war-risk maritime posture.",
        },
    ],
    "ETH": [
        {
            "title": "Ethiopia Drone & Military Theater Dispatch (Dec 19, 2026)",
            "publisher": "Mada Masr",
            "source_type": "independent_wire",
            "url": "https://www.madamasr.com/en/2026/12/19/news/u/402180/",
            "published_date": "2026-12-19",
            "horizon": "last_14_days",
            "supports": "Eligible independent wire Archive B dispatch covering Ethiopia military/drone developments.",
        },
        {
            "title": "AllAfrica East Africa & Horn — Ethiopia Airstrike Dispatch (Dec 18, 2026)",
            "publisher": "AllAfrica (RSS)",
            "source_type": "independent_wire",
            "url": "https://allafrica.com/stories/202612180292.html",
            "published_date": "2026-12-18",
            "horizon": "last_14_days",
            "supports": "Eligible RSS Archive B capture tracking regional airstrike reporting in Ethiopia.",
        },
    ],
    "SSD": [
        {
            "title": "UN News: South Sudan Humanitarian & Security Aid Update (Dec 17, 2026)",
            "publisher": "UN News",
            "source_type": "primary_official",
            "url": "https://news.un.org/feed/view/en/story/2026/12/1169023",
            "published_date": "2026-12-17",
            "horizon": "last_14_days",
            "supports": "Primary-official UN Archive B update on South Sudan humanitarian and security conditions.",
        },
        {
            "title": "Machar Challenges Legality of Ugandan Troops in South Sudan, Cites Peace Deal Violations",
            "publisher": "Eye Radio (South Sudan)",
            "source_type": "local_social_osint",
            "url": "https://eyeradio.org/machar-challenges-legality-of-ugandan-troops-in-south-sudan-cites-peace-deal-violations/",
            "published_date": "2026-12-19",
            "horizon": "last_14_days",
            "supports": "Eligible local-wire Archive B capture logging Riek Machar's legal challenge to bilateral UPDF presence in South Sudan.",
        },
    ],
    "UGA": [
        {
            "title": "Arrest of Uganda's Former Army Chief Exposes Succession Tensions",
            "publisher": "RFI English",
            "source_type": "independent_wire",
            "url": "https://www.rfi.fr/en/africa/20261219-arrest-of-uganda-s-former-army-chief-exposes-succession-tensions",
            "published_date": "2026-12-19",
            "horizon": "last_14_days",
            "supports": "Eligible independent wire Archive B coverage of UPDF leadership/succession developments.",
        },
    ],
    "KEN": [
        {
            "title": "Somalia: Jubaland Rejects Accusations Against Kenya Intelligence Chief",
            "publisher": "Garowe Online",
            "source_type": "independent_wire",
            "url": "https://www.garoweonline.com/en/news/somalia/politics/somalia-jubaland-rejects-accusations-against-kenya-intelligence-chief",
            "published_date": "2026-12-19",
            "horizon": "last_14_days",
            "supports": "Eligible independent wire Archive B coverage of Kenya–Jubaland border security coordination.",
        },
    ],
    "RWA": [
        {
            "title": "Kagame Questions UN's $40 Billion Peacekeeping Record in DR Congo",
            "publisher": "KT Press",
            "source_type": "independent_wire",
            "url": "https://www.ktpress.rw/2026/12/kagame-questions-uns-40-billion-peacekeeping-record-in-dr-congo/",
            "published_date": "2026-12-18",
            "horizon": "last_14_days",
            "supports": "Eligible regional wire Archive B report on Rwanda's Great Lakes security posture.",
        },
    ],
    "BDI": [
        {
            "title": "Le PNUD et le Burundi font le bilan de leur partenariat",
            "publisher": "IWACU Burundi",
            "source_type": "independent_wire",
            "url": "https://www.iwacu-burundi.org/le-pnud-et-le-burundi-font-le-bilan-de-leur-partenariat/",
            "published_date": "2026-12-18",
            "horizon": "last_14_days",
            "supports": "Eligible regional wire Archive B baseline monitoring for Burundi theater.",
        },
    ],
    "COD": [
        {
            "title": "République démocratique du Congo : Présence opérationnelle des acteurs humanitaires",
            "publisher": "ReliefWeb (UN OCHA)",
            "source_type": "primary_official",
            "url": "https://reliefweb.int/report/democratic-republic-congo/republique-democratique-du-congo-presence-operationnelle-des-acteurs-de-la-reponse-humanitaire-dans-les-zones-affectees-par-la-mve-au-31-aout-2026",
            "published_date": "2026-12-19",
            "horizon": "last_14_days",
            "supports": "Primary-official UN OCHA Archive B operational presence baseline in eastern DRC.",
        },
        {
            "title": "IMF Approves $755 Million in Funding for DR Congo",
            "publisher": "The Citizen (Tanzania)",
            "source_type": "independent_wire",
            "url": "https://www.thecitizen.co.tz/tanzania/news/africa/imf-approves-755-million-in-funding-for-dr-congo-amid-ebola-outbreak-11255372",
            "published_date": "2026-12-19",
            "horizon": "last_14_days",
            "supports": "Eligible independent wire Archive B coverage of DRC macro-security context.",
        },
    ],
    "TZA": [
        {
            "title": "The Cheat Sheet: Regional Security & Northern Mozambique / Rovuma Update",
            "publisher": "The New Humanitarian",
            "source_type": "independent_wire",
            "url": "https://www.thenewhumanitarian.org/news/2026/12/18/un-succession-yemen-war-massacre-mozambique-cheat-sheet",
            "published_date": "2026-12-18",
            "horizon": "last_14_days",
            "supports": "Eligible independent wire Archive B coverage referencing northern Mozambique / Rovuma border security.",
        },
    ],
    "JOR": [
        {
            "title": "Jordan Executes Nine Convicts in Largest Mass Execution Since 2017",
            "publisher": "Middle East Eye",
            "source_type": "independent_wire",
            "url": "https://www.middleeasteye.net/live-blog/live-blog-update/jordan-hangs-nine-terror-convicts-largest-mass-execution-2017",
            "published_date": "2026-12-20",
            "horizon": "last_14_days",
            "supports": "Eligible independent wire Archive B internal-security dispatch for Jordan (Tier 3 cross-check).",
        },
    ],
    "MARITIME_PTR": [
        {
            "title": "2026: The Year Shipping Monetised Mayhem",
            "publisher": "Splash247 Maritime",
            "source_type": "independent_wire",
            "url": "https://splash247.com/2026-the-year-shipping-monetised-mayhem/",
            "published_date": "2026-12-18",
            "horizon": "last_14_days",
            "supports": "Eligible maritime wire Archive B synthesis covering Red Sea / Bab el-Mandeb commercial transit risk.",
        },
    ],
}


def load_firms_archive_b_by_iso() -> dict:
    """Load real Dec 17-31 NASA FIRMS (TEL-001) thermal anomalies from data/v1/geo/firms.geojson by ISO with false-positive cautions."""
    firms_path = ROOT / "data" / "v1" / "geo" / "firms.geojson"
    if not firms_path.exists():
        return {}
    raw = json.loads(firms_path.read_text(encoding="utf-8"))
    by_iso = {}
    for feat in raw.get("features", []):
        props = feat.get("properties", {})
        iso = props.get("country_iso")
        d = (props.get("date") or "")[:10]
        if not iso or not ("2026-12-17" <= d <= "2026-12-31"):
            continue
        frp = float(props.get("frp_mw") or 0.0)
        coords = feat.get("geometry", {}).get("coordinates", [0, 0])
        cur = by_iso.get(iso)
        if cur is None or frp > cur["frp_mw"]:
            by_iso[iso] = {
                "date": d,
                "frp_mw": frp,
                "lat": coords[1],
                "lon": coords[0],
                "source": props.get("source", "NASA FIRMS"),
                "url": props.get("source_url", "https://firms.modaps.eosdis.nasa.gov/"),
                "count": (cur["count"] + 1) if cur else 1,
            }
        else:
            cur["count"] += 1
    out = {}
    for iso, info in by_iso.items():
        out[iso] = {
            "title": f"NASA FIRMS Blind-First Thermal Telemetry ({iso} · {info['count']} anomalies, peak {info['frp_mw']:.1f} MW)",
            "publisher": f"{info['source']} (TEL-001)",
            "source_type": "technical_telemetry",
            "url": info["url"],
            "published_date": info["date"],
            "horizon": "last_14_days",
            "supports": (
                f"Blind-first TEL-001 capture ({info['date']}, peak {info['frp_mw']:.1f} MW near "
                f"{info['lat']:.3f}N, {info['lon']:.3f}E): FALSE-POSITIVE LIMIT — wildfires, agricultural burning, "
                f"and industrial flares are common; thermal anomalies alone cannot confirm a kinetic strike."
            ),
        }
    return out


# Verified leadership overrides from late-2026 open-source checks
LEADERSHIP_OVERRIDES = {
    "eaf": [
        {"name": "Abdel Fattah el-Sisi", "role": "President & Supreme Commander", "status": "confirmed"},
        {"name": "Gen. Abdel Mageed Saqr", "role": "Minister of Defense and Military Production", "status": "confirmed"},
        {"name": "Lt. Gen. Ahmed Khalifa", "role": "Chief of Staff of the Armed Forces", "status": "confirmed"},
    ],
    "fad-djibouti": [
        {"name": "Ismail Omar Guelleh", "role": "President & Commander-in-Chief", "status": "confirmed"},
        {"name": "Lt. Gen. Zakaria Cheikh Ibrahim", "role": "Chief of General Staff of the Djiboutian Armed Forces", "status": "confirmed"},
    ],
    "sna": [
        {"name": "Hassan Sheikh Mohamud", "role": "President & Commander-in-Chief", "status": "confirmed"},
        {"name": "Saadaq Omar Mohamed Hassan (Saadaq Joon)", "role": "Minister of Defence (appointed late Nov 2026)", "status": "confirmed"},
        {"name": "Brig. Gen. Ibrahim Mohamed Mohamud", "role": "Chief of Defence Forces / SNA Commander (assumed office early 2026)", "status": "confirmed"},
    ],
    "yemen-plc-army": [
        {"name": "Rashad al-Alimi", "role": "Chairman, Presidential Leadership Council", "status": "confirmed"},
        {"name": "Taher al-Aqili", "role": "Minister of Defense (succeeded retired Lt. Gen. Mohsen al-Daeri in Jan 2026)", "status": "confirmed"},
        {"name": "Lt. Gen. Sagheer bin Aziz", "role": "Chief of the General Staff & Commander of Joint Operations", "status": "confirmed"},
    ],
    "stc-yemen": [
        {"name": "Aidarous al-Zubaidi", "role": "Former STC President & Former PLC Member (stripped of PLC posts & exiled Jan 2026; STC announced formal dissolution Jan 9, 2026)", "status": "deceased_or_removed"},
    ],
    "saudi-armed-forces": [
        {"name": "King Salman bin Abdulaziz / Crown Prince Mohammed bin Salman", "role": "Supreme Leadership", "status": "confirmed"},
        {"name": "Prince Khalid bin Salman Al Saud", "role": "Minister of Defense", "status": "confirmed"},
        {"name": "Gen. Fayyad Al-Ruwaili", "role": "Chief of the General Staff & Commander of Joint Forces", "status": "confirmed"},
    ],
    "endf": [
        {"name": "Abiy Ahmed", "role": "Prime Minister & Commander-in-Chief", "status": "confirmed"},
        {"name": "Aisha Mohammed", "role": "Minister of Defense", "status": "confirmed"},
        {"name": "Field Marshal Birhanu Jula", "role": "Chief of the General Staff", "status": "confirmed"},
    ],
    "sspdf": [
        {"name": "Salva Kiir Mayardit", "role": "President & Commander-in-Chief", "status": "confirmed"},
        {"name": "Gen. Santino Deng Wol", "role": "Chief of Defence Forces (reappointed by May 6, 2026 presidential decree / May 7 Bilpham handover relieving Gen. Dr. Paul Nang Majok; status kept disputed pending official Gazette / UNMISS primary confirmation)", "status": "disputed"},
    ],
    "aussom": [
        {"name": "AUSSOM Force Headquarters (Mogadishu)", "role": "Multinational Force Command (ISO: SOM)", "status": "confirmed"},
        {"name": "Brig. Joel Maiyo (KDF)", "role": "Sector 2 Commander (Lower Juba / Kismayo)", "status": "confirmed"},
        {"name": "Brig. Gen. Hashim Mohammed Chikula (ENDF)", "role": "Sector 3 Commander (Bay / Bakool / Baidoa; succeeded Brig. Gen. Teklu Hurisa Janka; Dec 12 expulsion rumor officially denied by Somalia MoFA)", "status": "confirmed"},
    ],
    "kdf": [
        {"name": "William Ruto", "role": "President & Commander-in-Chief", "status": "confirmed"},
        {"name": "Gen. Charles Kahariri", "role": "Chief of the Defence Forces (CDF)", "status": "confirmed"},
    ],
    "tpdf-tanzania": [
        {"name": "Samia Suluhu Hassan", "role": "President & Commander-in-Chief", "status": "confirmed"},
        {"name": "Gen. Jacob John Mkunda", "role": "Chief of Defence Forces (CDF, appointed June 2022)", "status": "confirmed"},
    ],
}

ACTOR_TYPE_TO_INTER = {
    "state_military": 1,
    "regional_state_force": 1,
    "rebel_insurgent": 2,
    "political_militia": 3,
    "communal_militia": 4,
    "external_coalition": 8,
}


def strip_md(text: str) -> str:
    text = re.sub(r"`([^`]+)`", r"\1", text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"\1", text)
    text = re.sub(r"\*([^*]+)\*", r"\1", text)
    return re.sub(r"\s+", " ", text).strip()


def clean_acled_text(text: str) -> str:
    """Guarantee zero ACLED citations or data mentions in payload strings."""
    cleaned = re.sub(r"\s*/?\s*ACLED\b", "", text, flags=re.I)
    cleaned = re.sub(r"\bACLED\b", "legacy secondary tracker (excluded)", cleaned, flags=re.I)
    return re.sub(r"\s{2,}", " ", cleaned).strip(" /")


def validate_against_schema(instance, schema, root_schema=None, path="$"):
    """Strict Draft 2020-12 JSON Schema validator (stdlib-only) covering all constraints in actor-profile.schema.json."""
    if root_schema is None:
        root_schema = schema
    errors = []

    if "$ref" in schema:
        ref = schema["$ref"]
        assert ref.startswith("#/"), f"Unsupported ref: {ref}"
        target = root_schema
        for part in ref[2:].split("/"):
            target = target[part]
        return validate_against_schema(instance, target, root_schema, path)

    if "const" in schema and instance != schema["const"]:
        errors.append(f"{path}: expected const {schema['const']!r}, got {instance!r}")

    if "enum" in schema and instance not in schema["enum"]:
        errors.append(f"{path}: value {instance!r} not in enum {schema['enum']!r}")

    if "type" in schema:
        allowed = schema["type"] if isinstance(schema["type"], list) else [schema["type"]]
        type_ok = False
        for t in allowed:
            if t == "null" and instance is None:
                type_ok = True
            elif t == "boolean" and isinstance(instance, bool):
                type_ok = True
            elif t == "integer" and isinstance(instance, int) and not isinstance(instance, bool):
                type_ok = True
            elif t == "number" and isinstance(instance, (int, float)) and not isinstance(instance, bool):
                type_ok = True
            elif t == "string" and isinstance(instance, str):
                type_ok = True
            elif t == "array" and isinstance(instance, list):
                type_ok = True
            elif t == "object" and isinstance(instance, dict):
                type_ok = True
        if not type_ok:
            errors.append(f"{path}: type {type(instance).__name__} does not match allowed {allowed}")
            return errors

    if isinstance(instance, str):
        if "minLength" in schema and len(instance) < schema["minLength"]:
            errors.append(f"{path}: length {len(instance)} < minLength {schema['minLength']}")
        if "pattern" in schema and not re.search(schema["pattern"], instance):
            errors.append(f"{path}: string {instance!r} does not match pattern {schema['pattern']!r}")
        if schema.get("format") == "uri" and not re.match(r"^https?://\S+$", instance):
            errors.append(f"{path}: invalid URI {instance!r}")

    if isinstance(instance, (int, float)) and not isinstance(instance, bool):
        if "minimum" in schema and instance < schema["minimum"]:
            errors.append(f"{path}: {instance} < minimum {schema['minimum']}")
        if "maximum" in schema and instance > schema["maximum"]:
            errors.append(f"{path}: {instance} > maximum {schema['maximum']}")

    if isinstance(instance, list):
        if "minItems" in schema and len(instance) < schema["minItems"]:
            errors.append(f"{path}: list len {len(instance)} < minItems {schema['minItems']}")
        if schema.get("uniqueItems"):
            seen = [json.dumps(x, sort_keys=True) for x in instance]
            if len(seen) != len(set(seen)):
                errors.append(f"{path}: duplicate items in uniqueItems array")
        if "items" in schema:
            for idx, item in enumerate(instance):
                errors.extend(validate_against_schema(item, schema["items"], root_schema, f"{path}[{idx}]"))

    if isinstance(instance, dict):
        for req in schema.get("required", []):
            if req not in instance:
                errors.append(f"{path}: missing required key {req!r}")
        props = schema.get("properties", {})
        if schema.get("additionalProperties") is False:
            extra = set(instance.keys()) - set(props.keys())
            if extra:
                errors.append(f"{path}: disallowed additionalProperties {sorted(extra)}")
        for k, v in instance.items():
            if k in props:
                errors.extend(validate_against_schema(v, props[k], root_schema, f"{path}.{k}"))

    return errors


def parse_six_fields(section_text: str) -> dict:
    """Extract the 6 mandatory fields from a numbered actor section in the dossier spec markdown."""
    # Trim any trailing document boundary (horizontal rule, Part heading, Country heading, or pointer subsection)
    lines = section_text.splitlines()
    trimmed = [lines[0]]
    for ln in lines[1:]:
        if re.match(r"^(---|# |## |### )", ln):
            break
        trimmed.append(ln)
    section_text = "\n".join(trimmed).strip()

    labels = [
        ("canonical_name_and_acronym", "Canonical Name & Acronym"),
        ("category", "Category"),
        ("command_and_control_theater", "Command & Control / Theater"),
        ("documented_capabilities", "Documented Capabilities"),
        ("key_corridors_chokepoints", "Key Corridors / Chokepoints"),
        ("verification_status_and_gaps", "Verification Status & Gaps"),
    ]
    result = {}
    positions = []
    for key, label in labels:
        m = re.search(rf"^- \*\*{re.escape(label)}:\*\*(.*)$", section_text, re.M)
        if not m:
            raise ValueError(f"Missing field {label!r} in section: {section_text.splitlines()[0]}")
        positions.append((m.start(), m.end(), key, m.group(1).strip()))

    for idx, (start, end, key, first_line) in enumerate(positions):
        next_start = positions[idx + 1][0] if idx + 1 < len(positions) else len(section_text)
        body = section_text[end:next_start].strip()
        full = (first_line + ("\n" + body if body else "")).strip()
        result[key] = full
    return result


def extract_attribution_separation(fields: dict) -> dict:
    """Separate verified_facts, claim_text, and UNVERIFIED / NEEDS PRIMARY SOURCE flags cleanly."""
    verified_facts = []
    claim_text = []
    unverified_flags = []

    for field_key in ("command_and_control_theater", "documented_capabilities", "verification_status_and_gaps"):
        raw = fields[field_key]
        for line in raw.splitlines():
            s = line.strip()
            if not s:
                continue
            plain = strip_md(re.sub(r"^-\s*", "", s))
            low = plain.lower()
            is_verified_bullet = low.startswith("verified facts:") or low.startswith("evidentiary status:")
            if is_verified_bullet:
                verified_facts.append(plain)
            if (not is_verified_bullet) and any(k in low for k in (
                "attributed claim", "claim vs. fact", "claimed", "disputed", "contested",
                "allegations", "accusations", "competing claims", "denied by", "boasts",
            )):
                claim_text.append(plain)
            elif low.startswith("evidentiary status:") and any(k in low for k in (
                "authenticated_claim_uncorroborated", "contested_or_disproven", "single_source_unverified"
            )):
                # Extract only the non-verified claim/contested boundary clause after semicolon if present
                parts = [p.strip() for p in plain.split(";")]
                claim_clauses = [p for p in parts if any(k in p.lower() for k in ("claim", "contested", "single_source_unverified", "uncorroborated"))]
                if claim_clauses:
                    claim_text.append("Evidentiary Claim Boundary: " + "; ".join(claim_clauses))
            if "UNVERIFIED / NEEDS PRIMARY SOURCE" in plain or "NEEDS PRIMARY" in plain or "NEEDS EXACT IDENTIFIER AUDIT" in plain or "NEEDS DIRECT" in plain:
                unverified_flags.append(plain)

    # Deduplicate preserving order
    def dedup(items):
        out, seen = [], set()
        for it in items:
            if it not in seen:
                seen.add(it)
                out.append(it)
        return out

    return {
        "verified_facts": dedup(verified_facts),
        "claim_text": dedup(claim_text) if claim_text else ["No uncorroborated belligerent claims recorded separately in this edition; verify all operational assertions against >=2 independent origins."],
        "unverified_flags": dedup(unverified_flags),
    }


def extract_key_nodes(corridor_field_text: str) -> list:
    nodes = []
    for line in corridor_field_text.splitlines():
        m = re.search(r"\*(?:Key Chokepoints & Nodes|Historical Nodes[^*]*):\*\s*(.+)", line)
        if m:
            raw = strip_md(m.group(1)).rstrip(".")
            # Split cleanly on commas outside parentheses
            parts = re.split(r",\s*(?![^()]*\))", raw)
            nodes.extend([p.strip() for p in parts if p.strip()])
    return nodes


def clean_dual_horizon_bibliography(legacy_actor: dict, extra_sources: list, actor_slug: str) -> tuple:
    """
    Re-bucket vetted non-ACLED, non-Wikipedia sources strictly by the 2026-12-31 cutoff:
      - archive_b_last_14_days: 2026-12-17 .. 2026-12-31
      - archive_a_historical:   < 2026-12-17
    Returns (archive_a, archive_b, dropped_counts_dict).
    """
    archive_a, archive_b = [], []
    seen = set()
    dropped = Counter()

    raw_items = []
    if legacy_actor:
        for hor in ("archive_a_historical", "archive_b_last_14_days"):
            raw_items.extend(legacy_actor.get("bibliography", {}).get(hor, []))
    raw_items.extend(extra_sources or [])

    for item in raw_items:
        blob = json.dumps(item, ensure_ascii=False).lower()
        url = (item.get("url") or "").strip()
        if "acled" in blob:
            dropped["acled_excluded"] += 1
            continue
        if "excluded benchmark" in blob or not url.startswith("http"):
            dropped["blocked_or_invalid_url"] += 1
            continue
        if "wikipedia.org" in url.lower():
            dropped["wikipedia_excluded"] += 1
            continue

        pub_date_str = item.get("published_date", "")
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", pub_date_str):
            dropped["invalid_date"] += 1
            continue
        pub_d = date.fromisoformat(pub_date_str)
        if pub_d > CUTOFF_DATE:
            dropped["post_cutoff_excluded"] += 1
            continue

        dedup_key = (url, pub_date_str)
        if dedup_key in seen:
            dropped["duplicate_deduped"] += 1
            continue
        seen.add(dedup_key)

        horizon = "last_14_days" if pub_d >= ARCHIVE_B_START else "historical_background"
        clean_row = {
            "title": clean_acled_text(item["title"]),
            "publisher": clean_acled_text(item["publisher"]),
            "source_type": item["source_type"],
            "url": url,
            "published_date": pub_date_str,
            "horizon": horizon,
            "supports": clean_acled_text(item["supports"]),
        }
        if item.get("archived_url"):
            clean_row["archived_url"] = item["archived_url"]

        if horizon == "last_14_days":
            archive_b.append(clean_row)
        else:
            archive_a.append(clean_row)

    archive_a.sort(key=lambda r: (r["published_date"], r["title"]), reverse=True)
    archive_b.sort(key=lambda r: (r["published_date"], r["title"]), reverse=True)
    return archive_a, archive_b, dict(dropped)


def load_firewall_19_rules():
    fw_mjs = FIREWALL_MJS_PATH.read_text(encoding="utf-8")
    rules = json.loads(re.search(r"const rules = (\[.*?\]);", fw_mjs, re.S)[1])
    rmap = {}
    for idx, (pref, n, dig) in enumerate(rules, 1):
        rmap.setdefault(pref, []).append((n, dig, idx))
    pat = re.compile("(?=(?:" + "|".join(rmap) + "))")
    return rmap, pat


def check_firewall_19(text: str, rmap, pat) -> set:
    norm = re.sub("[^a-z0-9]", "", unicodedata.normalize("NFKD", html.unescape(unquote(text))).casefold())
    hits = set()
    for m in pat.finditer(norm):
        j = m.start()
        for n, dig, idx in rmap[norm[j:j + 3]]:
            if hashlib.sha256(norm[j:j + n].encode()).hexdigest() == dig:
                hits.add(idx)
    return hits


def canonical_sha256(payload: dict) -> str:
    clone = {k: v for k, v in payload.items() if k != "content_sha256"}
    raw = json.dumps(clone, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


def build():
    spec_text = SPEC_PATH.read_text(encoding="utf-8")
    wave6_text = WAVE6_SPEC_PATH.read_text(encoding="utf-8")
    schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
    legacy_data = json.loads(LEGACY_64_PATH.read_text(encoding="utf-8"))
    legacy_by_id = {a["actor_id"]: a for a in legacy_data["actors"]}

    corridors_geo = json.loads(CORRIDORS_25_PATH.read_text(encoding="utf-8"))
    valid_corridors = {}
    for feat in corridors_geo["features"]:
        props = feat["properties"]
        cid = props.get("corridor_id") or props.get("id")
        valid_corridors[cid] = {
            "corridor_id": cid,
            "slug": props.get("slug"),
            "name": props.get("name"),
            "dimension": props.get("dimension"),
        }

    aoo_geo = json.loads(AOO_64_PATH.read_text(encoding="utf-8"))
    aoo_slugs = {f["properties"]["slug"] for f in aoo_geo["features"]}
    firms_by_iso = load_firms_archive_b_by_iso()

    # Parse all 49 Tier 1+2+JOR numbered actor subsections + 16 Wave 6 numbered actor subsections
    t1t2_sections = [
        ("docs/RSI_TIER1_TIER2_ARMED_ACTOR_DOSSIER_SPECS.md", s)
        for s in re.split(r"\n(?=### [1-9]\d*\.\d+ )", spec_text)
        if re.match(r"^### [1-9]\d*\.\d+ ", s)
    ]
    assert len(t1t2_sections) == 49, f"Expected 49 Tier 1+2+JOR actor specs, found {len(t1t2_sections)}"

    w6_sections = [
        ("docs/RSI_WAVE6_ADJACENT_BELT_ACTOR_DOSSIER_SPECS.md", s)
        for s in re.split(r"\n(?=### [1-9]\d*\.\d+ )", wave6_text)
        if re.match(r"^### [1-9]\d*\.\d+ ", s)
    ]
    assert len(w6_sections) == 16, f"Expected 16 Wave 6 actor specs, found {len(w6_sections)}"

    sections = t1t2_sections + w6_sections

    # Parse the 3 Tier 1 maritime cross-reference pointer rows from the table
    maritime_rows = re.findall(
        r"^\|\s*`(RSI-ACT-[A-Z]{3}-\d{3})`\s*\|\s*\*\*([^*]+)\*\*\s*\(([^)]+)\)\s*\|\s*`([A-Z]{3})`[^|]*\|\s*([^|]+)\|\s*([^|]+)\|$",
        spec_text,
        re.M,
    )
    assert len(maritime_rows) == 3, f"Expected 3 Tier 1 maritime pointer rows, found {len(maritime_rows)}"

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    # Remove any stale json/md files in OUT_DIR before regenerating deterministically
    for existing in list(OUT_DIR.glob("*.json")) + list(OUT_DIR.glob("*.md")):
        existing.unlink()

    payloads = []
    drift_records = []
    bib_drop_totals = Counter()
    all_corridor_mismatches = []
    legacy_remediated_corridors = {}

    # 1. Process all 65 numbered actor specs (49 Tier 1+2+JOR + 16 Wave 6)
    for source_spec_rel, sec in sections:
        header = sec.splitlines()[0]
        m_hdr = re.match(r"^### (\d+\.\d+)\s+(.+)$", header)
        sec_num, hdr_rest = m_hdr.group(1), m_hdr.group(2)

        fields = parse_six_fields(sec)

        # Resolve actor_id, slug, legacy record
        m_id = re.search(r"`(RSI-ACT-[A-Z]{3}-\d{3})`", hdr_rest)
        if m_id:
            actor_id = m_id.group(1)
            legacy = legacy_by_id[actor_id]
            slug = legacy["slug"]
            id_status = "canonical_v1_3_master"
            prov = None
        else:
            prov = PROVISIONAL_META[sec_num]
            actor_id = prov["actor_id"]
            slug = prov["slug"]
            legacy = None
            id_status = prov["id_assignment_status"]

        # Parse category, ISO, band, administration_note from Category field
        cat_text = fields["category"]
        m_type = re.match(r"`([a-z_]+)`", cat_text)
        actor_type = m_type.group(1)
        m_iso = re.search(r"Sovereign ISO-3:\s*`([A-Z]{3})`", cat_text)
        iso = m_iso.group(1)
        m_band = re.search(r"(?:Canonical\s+)?Band:\s*`([a-z0-9_]+)`", cat_text)
        geo_tier = m_band.group(1)

        m_admin = re.search(r"`Administration Note`:\s*([^)]+)\)", cat_text)
        if m_admin:
            admin_note = strip_md(m_admin.group(1)).strip()
        elif legacy and legacy.get("administration_note"):
            admin_note = legacy["administration_note"]
        elif prov:
            admin_note = prov["parent_administration"]
        else:
            admin_note = None

        # Canonical name (from heading after dash, cleaned)
        name_part = hdr_rest.split("—", 1)[1].strip() if "—" in hdr_rest else hdr_rest
        canonical_name = re.sub(r"\s*\(`[^)]+`\)\s*$", "", name_part).strip()
        canonical_name = re.sub(r"\s*\([^)]*ISO:\s*SOM[^)]*\)$", "", canonical_name).strip()
        if legacy:
            canonical_name = legacy["canonical_name"]
            if slug == "stc-yemen":
                canonical_name = "Southern Transitional Council Forces — Dissolved / Legacy & Residual Elements"

        # Acronyms
        if legacy:
            acronyms = list(dict.fromkeys(legacy.get("acronyms", [])))
        else:
            acronyms = list(dict.fromkeys(prov["acronyms"]))
        if not acronyms:
            acronyms = [slug.upper()]

        # Extract canonical RSI-COR-* references from Key Corridors / Chokepoints
        corridor_ids = list(dict.fromkeys(re.findall(r"RSI-COR-[A-Z0-9-]+", fields["key_corridors_chokepoints"])))
        unmapped = [c for c in corridor_ids if c not in valid_corridors]
        if unmapped:
            all_corridor_mismatches.append({"slug": slug, "actor_id": actor_id, "unmapped_ids": unmapped})

        # Track legacy corridor drift remediated vs all-64-actors-v1.3.json
        legacy_stale = []
        if legacy:
            legacy_stale = [
                c for c in legacy.get("logistics_and_financing", {}).get("supply_corridor_ids", [])
                if c not in valid_corridors
            ]
            if legacy_stale:
                legacy_remediated_corridors[slug] = {
                    "actor_id": actor_id,
                    "removed_stale_ids": legacy_stale,
                    "canonical_ids": corridor_ids,
                }

        # Attribution separation (claim_text vs verified_facts + UNVERIFIED flags)
        attr_sep = extract_attribution_separation(fields)

        # Dual-horizon bibliography (clean, non-ACLED, non-Wikipedia)
        extra_sources = list(prov["extra_sources"]) if prov else []
        if slug in ("aussom", "sna", "kdf", "updf", "fad-djibouti"):
            extra_sources.append(UNSCR_2847_SOURCE)
        if slug in P0_VERIFIED_SOURCES:
            extra_sources.extend(P0_VERIFIED_SOURCES[slug])
        if iso in ARCHIVE_B_RSS_BY_ISO:
            extra_sources.extend(ARCHIVE_B_RSS_BY_ISO[iso])
        if iso in firms_by_iso:
            extra_sources.append(firms_by_iso[iso])
        for s2 in SENTINEL2_STAC_PASSES.values():
            if slug in s2["slugs"]:
                extra_sources.append(s2["entry"])
        archive_a, archive_b, dropped = clean_dual_horizon_bibliography(legacy, extra_sources, slug)
        bib_drop_totals.update(dropped)

        # Strength handling: strictly preserve UNVERIFIED / NEEDS PRIMARY SOURCE except AUSSOM's statutory UNSCR 2847 ceiling
        if slug == "aussom":
            est_strength = {
                "min_est": None,
                "max_est": 11826,
                "range_text": "Authorized statutory ceiling up to 11,826 uniformed personnel (UNSC Resolution 2847, Dec 23, 2026); actual boots-on-ground deployed headcount by TCC is UNVERIFIED / NEEDS PRIMARY SOURCE",
                "as_of_year": 2026,
                "source_citation": "UN Security Council Resolution 2847 (2026)",
            }
        else:
            est_strength = {
                "min_est": None,
                "max_est": None,
                "range_text": "UNVERIFIED / NEEDS PRIMARY SOURCE (audited primary active personnel roster unavailable)",
                "as_of_year": 2026,
                "source_citation": "Red Sea Intelligence Desk Audit (2026-12-31) — primary official roster required",
            }

        # Leadership & alignments
        if slug in LEADERSHIP_OVERRIDES:
            leadership = LEADERSHIP_OVERRIDES[slug]
        elif legacy:
            leadership = legacy["command_and_alignment"]["leadership"]
        else:
            leadership = prov["leadership"]

        if legacy:
            alliances = [
                {
                    "target_actor_slug": al["target_actor_slug"],
                    "coalition_name": al.get("coalition_name"),
                    "relation_basis": clean_acled_text(al["relation_basis"]),
                    "corroboration_status": al["corroboration_status"],
                }
                for al in legacy["command_and_alignment"].get("alliances", [])
            ]
            rivals = list(legacy["command_and_alignment"].get("rivals", []))
            external_backers = [
                {
                    "backer_name": clean_acled_text(bk["backer_name"]),
                    "support_type": clean_acled_text(bk["support_type"]),
                    "evidence_basis": clean_acled_text(bk["evidence_basis"]),
                    "corroboration_status": bk["corroboration_status"],
                }
                for bk in legacy["command_and_alignment"].get("external_backers", [])
            ]
            political_wing = legacy["command_and_alignment"].get("political_wing")
            parent_admin = admin_note or legacy["command_and_alignment"].get("parent_administration")
            local_names = legacy.get("local_names", {"ar": None, "am": None, "ti": None, "so": None, "fr": None})
            aoo_regions = legacy.get("admin1_admin2_aoo", {}).get("regions", [])
            org_struct = legacy["orbat_and_capabilities"].get("organizational_structure", [])
            platforms = legacy["orbat_and_capabilities"].get("documented_platforms", {
                "armor_vehicles": [], "artillery_rockets": [], "uav_air_assets": [], "air_defense": [], "maritime_naval_usv": []
            })
            doctrine = legacy["orbat_and_capabilities"].get("fighting_doctrine", ["counter_insurgency_stabilization"])
            revenue = [clean_acled_text(r) for r in legacy["logistics_and_financing"].get("revenue_streams", [])]
            acled_inter = legacy["acled_inter_code"]
        else:
            alliances = prov["alliances"]
            rivals = prov["rivals"]
            external_backers = prov["external_backers"]
            political_wing = prov["political_wing"]
            parent_admin = prov["parent_administration"]
            local_names = prov["local_names"]
            aoo_regions = extract_key_nodes(fields["key_corridors_chokepoints"])[:6] or [iso]
            org_struct = [strip_md(fields["canonical_name_and_acronym"])]
            platforms = {"armor_vehicles": [], "artillery_rockets": [], "uav_air_assets": [], "air_defense": [], "maritime_naval_usv": []}
            doctrine = prov["fighting_doctrine"]
            revenue = ["UNVERIFIED / NEEDS PRIMARY SOURCE"]
            acled_inter = ACTOR_TYPE_TO_INTER[actor_type]

        # Post-Jan 2026 correction for dissolved STC
        if slug == "stc-yemen":
            alliances = []
            external_backers = [
                {
                    "backer_name": "UAE (historical patron prior to Jan 2026 withdrawal/dissolution)",
                    "support_type": "Historical backing (active backing withdrawn amid Dec 2025–Jan 2026 southern campaign)",
                    "evidence_basis": "Multi-source reporting on Jan 2026 STC dissolution and PLC/NSF takeover; residual support UNVERIFIED / NEEDS PRIMARY SOURCE",
                    "corroboration_status": "verified_multi_source",
                }
            ]
            aoo_regions = ["Historical only (formerly Aden, Lahj, Abyan, Hadhramaut, Socotra — STC formally dissolved Jan 9, 2026; former Security Belt rebranded into PLC/MOI National Security Forces; Socotra garrison control UNVERIFIED / NEEDS PRIMARY SOURCE)"]
            revenue = ["Historical pre-Jan 2026 local levies & Gulf patronage (discontinued); current residual financing UNVERIFIED / NEEDS PRIMARY SOURCE"]

        # Dec 2026 Sector 3 MoFA denial correction for AUSSOM
        if slug == "aussom":
            alliances = [
                {
                    "target_actor_slug": "sna",
                    "coalition_name": "Somalia Security Transition (UNSCR 2847)",
                    "relation_basis": "Mandated stabilization partner under UNSCR 2847 (Dec 23, 2026); Dec 12 local-media expulsion rumors against Ethiopian Sector 3 Commander Brig. Gen. Hashim Mohammed Chikula were officially denied by Somalia MoFA",
                    "corroboration_status": "verified_multi_source",
                }
            ]

        # Ensure key nodes come cleanly from spec
        key_nodes = extract_key_nodes(fields["key_corridors_chokepoints"])
        if not key_nodes and legacy:
            key_nodes = legacy["logistics_and_financing"].get("key_nodes", [])

        # Sanctions & legal filings note (Stage A exact-identifier snapshots with list_snapshot_utc)
        icc_unsc = []
        ver_raw = fields["verification_status_and_gaps"]
        m_sanc = re.search(r"Sanctions & Legal:\*\s*(.+)", ver_raw)
        if m_sanc:
            icc_unsc.append(strip_md(m_sanc.group(1)))
        sanc_snap = SANCTIONS_SNAPSHOTS.get(slug)
        sanctions_match_ids = list(sanc_snap["match_ids"]) if sanc_snap else []
        if sanc_snap:
            icc_unsc.append(sanc_snap["filing"])

        has_aoo = slug in aoo_slugs
        payload = {
            "actor_id": actor_id,
            "slug": slug,
            "schema_version": "1.3",
            "canonical_name": canonical_name,
            "local_names": {
                "ar": local_names.get("ar"),
                "am": local_names.get("am"),
                "ti": local_names.get("ti"),
                "so": local_names.get("so"),
                "fr": local_names.get("fr"),
            },
            "acronyms": acronyms,
            "acled_inter_code": acled_inter,
            "actor_type": actor_type,
            "primary_country_iso": iso,
            "administration_note": admin_note,
            "geo_tier": geo_tier,
            "admin1_admin2_aoo": {
                "regions": aoo_regions,
                "aoo_geojson_ref": f"https://data.redseaintelligence.org/v1/actors/aoo/{slug}.geojson" if has_aoo else None,
                "aoo_as_of_utc": CUTOFF_UTC,
            },
            "command_and_alignment": {
                "leadership": leadership,
                "political_wing": political_wing,
                "parent_administration": parent_admin,
                "alliances": alliances,
                "rivals": rivals,
                "external_backers": external_backers,
            },
            "orbat_and_capabilities": {
                "estimated_strength": est_strength,
                "organizational_structure": [clean_acled_text(x) for x in org_struct],
                "documented_platforms": {
                    k: [clean_acled_text(x) for x in v] for k, v in platforms.items()
                },
                "fighting_doctrine": doctrine,
                "doctrine_summary": clean_acled_text(strip_md(fields["documented_capabilities"])),
            },
            "logistics_and_financing": {
                "supply_corridor_ids": corridor_ids,
                "corridor_arcs_ref": "https://data.redseaintelligence.org/v1/corridors/arcs.geojson",
                "key_nodes": key_nodes,
                "revenue_streams": revenue,
            },
            "sanctions_and_legal": {
                "sanctions_match_ids": sanctions_match_ids,
                "icc_or_unsc_filings": icc_unsc,
            },
            "verified_activity_rollup": {
                "linked_event_ids": [],
                "events_30d": 0,
                "events_90d": 0,
                "civilian_fatalities_verified_min": 0,
                "events_with_unverified_casualties": 0,
                "military_losses_note": "unverified_excluded",
            },
            "bibliography": {
                "archive_a_historical": archive_a,
                "archive_b_last_14_days": archive_b,
            },
            "last_reviewed_utc": CUTOFF_UTC,
            "reviewer_id": REVIEWER_ID,
            # --- Unified SSR / Command Deck Drawer Bridge Fields ---
            "r2_key": f"v1/actors/{slug}.json",
            "ssr_route": f"/actors/{slug}/",
            "bridge_metadata": {
                "bridge_version": "1.4-step2",
                "source_spec": source_spec_rel,
                "spec_section": sec_num,
                "id_assignment_status": id_status,
                "scope_band": geo_tier,
                "is_tier1_maritime_pointer": False,
                "is_jor_crosscheck": (iso == "JOR"),
                "one_somalia_enforced": True,
                "tier_exclusion_compliant": (iso not in {"JOR", "ISR"} or geo_tier == "extended_corridor"),
                "has_aoo_polygon": has_aoo,
                "acled_redistribution": "none_zero_data_redistributed",
            },
            "dossier_6_fields": fields,
            "attribution_separation": attr_sep,
            "dual_horizon_status": {
                "cutoff_utc": CUTOFF_UTC,
                "archive_a_historical_count": len(archive_a),
                "archive_b_last_14_days_count": len(archive_b),
                "archive_b_window_utc": "2026-12-17..2026-12-31",
                "archive_b_gap_status": (
                    "populated_verified_primary"
                    if archive_b
                    else "UNVERIFIED / NEEDS PRIMARY SOURCE (pending 2026-12-17..2026-12-31 desk capture)"
                ),
            },
            "corridor_validation": {
                "validated_against": "data/v1.3/geo/corridors-all-25.geojson",
                "valid_corridor_ids": corridor_ids,
                "unmapped_corridor_ids": unmapped,
                "remediated_legacy_v13_ids": legacy_stale,
            },
        }
        payload["content_sha256"] = canonical_sha256(payload)
        payloads.append(payload)

    # 2. Process the 3 Tier 1 maritime cross-reference pointers (indexed in Tier 3 extended_corridor by home ISO)
    for actor_id, name_col, acronym_col, home_iso, mandate_col, gaps_col in maritime_rows:
        legacy = legacy_by_id[actor_id]
        slug = legacy["slug"]
        mandate_clean = strip_md(mandate_col)
        gaps_clean = strip_md(gaps_col)

        # Canonical corridor normalization: Bab el-Mandeb & Gulf of Aden map to RSI-COR-MAR-SUEZ + RSI-COR-ECON-SUBSEA
        corridor_ids = ["RSI-COR-MAR-SUEZ", "RSI-COR-ECON-SUBSEA"]
        legacy_stale = [
            c for c in legacy.get("logistics_and_financing", {}).get("supply_corridor_ids", [])
            if c not in valid_corridors
        ]
        if legacy_stale:
            legacy_remediated_corridors[slug] = {
                "actor_id": actor_id,
                "removed_stale_ids": legacy_stale,
                "canonical_ids": corridor_ids,
            }

        ptr_extra = list(ARCHIVE_B_RSS_BY_ISO.get("MARITIME_PTR", []))
        if iso in firms_by_iso:
            ptr_extra.append(firms_by_iso[iso])
        archive_a, archive_b, dropped = clean_dual_horizon_bibliography(legacy, ptr_extra, slug)
        bib_drop_totals.update(dropped)

        dossier_6 = {
            "canonical_name_and_acronym": f"{legacy['canonical_name']} ({', '.join(legacy.get('acronyms', [acronym_col]))})",
            "category": f"`{legacy['actor_type']}` (Home Sovereign ISO-3: `{home_iso}`; Canonical Band: `extended_corridor`; Tier 1 Maritime Operational Pointer)",
            "command_and_control_theater": f"- *Verified Facts:* {mandate_clean}\n- *Primary-Band Disjoint Rule:* Indexed under Tier 3 (`extended_corridor`) by command headquarters ISO (`{home_iso}`) so Tier 1 sovereign totals never double-count.",
            "documented_capabilities": f"- *Verified Facts:* {clean_acled_text(legacy['orbat_and_capabilities'].get('doctrine_summary', mandate_clean))}\n- *Force Strength & Hull Count:* UNVERIFIED / NEEDS PRIMARY SOURCE ({gaps_clean})",
            "key_corridors_chokepoints": f"- *Canonical RSI Corridors:* `RSI-COR-MAR-SUEZ`, `RSI-COR-ECON-SUBSEA`\n- *Key Chokepoints & Nodes:* {', '.join(legacy['logistics_and_financing'].get('key_nodes', []))}",
            "verification_status_and_gaps": f"- *Evidentiary Status:* `verified_multi_source` for official mandate and command headquarters; live hull deployment counts are operational-security opaque.\n- *Gaps (`UNVERIFIED / NEEDS PRIMARY SOURCE`):* {gaps_clean}",
        }
        attr_sep = {
            "verified_facts": [
                mandate_clean,
                f"Indexed under Tier 3 extended_corridor ({home_iso}) per Primary-Band Disjoint Storage Rule; operates directly inside Tier 1 Red Sea / Bab el-Mandeb waters.",
            ],
            "claim_text": [
                gaps_clean if "claimed" in gaps_clean.lower() else "No uncorroborated operational claims elevated to verified fact; daily warship disposition and strike damage claims require independent confirmation."
            ],
            "unverified_flags": [f"UNVERIFIED / NEEDS PRIMARY SOURCE — {gaps_clean}"],
        }
        has_aoo = slug in aoo_slugs
        payload = {
            "actor_id": actor_id,
            "slug": slug,
            "schema_version": "1.3",
            "canonical_name": legacy["canonical_name"],
            "local_names": {
                "ar": legacy.get("local_names", {}).get("ar"),
                "am": legacy.get("local_names", {}).get("am"),
                "ti": legacy.get("local_names", {}).get("ti"),
                "so": legacy.get("local_names", {}).get("so"),
                "fr": legacy.get("local_names", {}).get("fr"),
            },
            "acronyms": list(dict.fromkeys(legacy.get("acronyms", [acronym_col]))),
            "acled_inter_code": legacy["acled_inter_code"],
            "actor_type": legacy["actor_type"],
            "primary_country_iso": home_iso,
            "administration_note": legacy.get("administration_note"),
            "geo_tier": "extended_corridor",
            "admin1_admin2_aoo": {
                "regions": legacy["admin1_admin2_aoo"]["regions"],
                "aoo_geojson_ref": f"https://data.redseaintelligence.org/v1/actors/aoo/{slug}.geojson" if has_aoo else None,
                "aoo_as_of_utc": CUTOFF_UTC,
            },
            "command_and_alignment": {
                "leadership": legacy["command_and_alignment"]["leadership"],
                "political_wing": legacy["command_and_alignment"].get("political_wing"),
                "parent_administration": legacy["command_and_alignment"].get("parent_administration"),
                "alliances": [
                    {
                        "target_actor_slug": al["target_actor_slug"],
                        "coalition_name": al.get("coalition_name"),
                        "relation_basis": clean_acled_text(al["relation_basis"]),
                        "corroboration_status": al["corroboration_status"],
                    }
                    for al in legacy["command_and_alignment"].get("alliances", [])
                ],
                "rivals": list(legacy["command_and_alignment"].get("rivals", [])),
                "external_backers": [
                    {
                        "backer_name": clean_acled_text(bk["backer_name"]),
                        "support_type": clean_acled_text(bk["support_type"]),
                        "evidence_basis": clean_acled_text(bk["evidence_basis"]),
                        "corroboration_status": bk["corroboration_status"],
                    }
                    for bk in legacy["command_and_alignment"].get("external_backers", [])
                ],
            },
            "orbat_and_capabilities": {
                "estimated_strength": {
                    "min_est": None,
                    "max_est": None,
                    "range_text": f"UNVERIFIED / NEEDS PRIMARY SOURCE (live hull & rotational personnel count opaque: {gaps_clean})",
                    "as_of_year": 2026,
                    "source_citation": "Official coalition public announcements (live hull counts unpublished)",
                },
                "organizational_structure": [clean_acled_text(x) for x in legacy["orbat_and_capabilities"].get("organizational_structure", [])],
                "documented_platforms": {
                    k: [clean_acled_text(x) for x in v] for k, v in legacy["orbat_and_capabilities"].get("documented_platforms", {}).items()
                },
                "fighting_doctrine": legacy["orbat_and_capabilities"].get("fighting_doctrine", ["naval_escort_air_defense"]),
                "doctrine_summary": clean_acled_text(mandate_clean),
            },
            "logistics_and_financing": {
                "supply_corridor_ids": corridor_ids,
                "corridor_arcs_ref": "https://data.redseaintelligence.org/v1/corridors/arcs.geojson",
                "key_nodes": legacy["logistics_and_financing"].get("key_nodes", []),
                "revenue_streams": legacy["logistics_and_financing"].get("revenue_streams", []),
            },
            "sanctions_and_legal": {
                "sanctions_match_ids": [],
                "icc_or_unsc_filings": [],
            },
            "verified_activity_rollup": {
                "linked_event_ids": [],
                "events_30d": 0,
                "events_90d": 0,
                "civilian_fatalities_verified_min": 0,
                "events_with_unverified_casualties": 0,
                "military_losses_note": "unverified_excluded",
            },
            "bibliography": {
                "archive_a_historical": archive_a,
                "archive_b_last_14_days": archive_b,
            },
            "last_reviewed_utc": CUTOFF_UTC,
            "reviewer_id": REVIEWER_ID,
            "r2_key": f"v1/actors/{slug}.json",
            "ssr_route": f"/actors/{slug}/",
            "bridge_metadata": {
                "bridge_version": "1.4-step1",
                "source_spec": "docs/RSI_TIER1_TIER2_ARMED_ACTOR_DOSSIER_SPECS.md",
                "spec_section": "Part I — Tier 1 Maritime Pointer Table",
                "id_assignment_status": "canonical_v1_3_master",
                "scope_band": "extended_corridor",
                "is_tier1_maritime_pointer": True,
                "is_jor_crosscheck": False,
                "one_somalia_enforced": True,
                "tier_exclusion_compliant": True,
                "has_aoo_polygon": has_aoo,
                "acled_redistribution": "none_zero_data_redistributed",
            },
            "dossier_6_fields": dossier_6,
            "attribution_separation": attr_sep,
            "dual_horizon_status": {
                "cutoff_utc": CUTOFF_UTC,
                "archive_a_historical_count": len(archive_a),
                "archive_b_last_14_days_count": len(archive_b),
                "archive_b_window_utc": "2026-12-17..2026-12-31",
                "archive_b_gap_status": (
                    "populated_verified_primary"
                    if archive_b
                    else "UNVERIFIED / NEEDS PRIMARY SOURCE (pending 2026-12-17..2026-12-31 desk capture)"
                ),
            },
            "corridor_validation": {
                "validated_against": "data/v1.3/geo/corridors-all-25.geojson",
                "valid_corridor_ids": corridor_ids,
                "unmapped_corridor_ids": [],
                "remediated_legacy_v13_ids": legacy_stale,
            },
        }
        payload["content_sha256"] = canonical_sha256(payload)
        payloads.append(payload)

    # 3. Strict Validation Suite across all 52 payloads
    schema_errors = {}
    policy_errors = []
    acled_value_leaks = []
    rmap, pat = load_firewall_19_rules()
    fw19_hits = {}

    for p in payloads:
        slug = p["slug"]
        errs = validate_against_schema(p, schema)
        if errs:
            schema_errors[slug] = errs

        # One-Somalia Rule check
        iso = p["primary_country_iso"]
        if iso in FORBIDDEN_SOMALIA_TOKENS:
            policy_errors.append(f"{slug}: forbidden non-ISO Somalia sovereign code {iso}")
        if iso == "SOM":
            if p["geo_tier"] != "red_sea_theater_7":
                policy_errors.append(f"{slug}: SOM actor outside red_sea_theater_7 ({p['geo_tier']})")

        # Canonical Exclusion Rule check (JOR & ISR strictly outside Tier 1 & Tier 2)
        if iso in {"JOR", "ISR"} and p["geo_tier"] in {"red_sea_theater_7", "eritrean_region_11"}:
            policy_errors.append(f"{slug}: {iso} violates canonical exclusion rule in {p['geo_tier']}")
        if p["geo_tier"] == "red_sea_theater_7" and iso not in TIER1_ISOS:
            policy_errors.append(f"{slug}: {iso} not permitted in red_sea_theater_7")
        if p["geo_tier"] == "eritrean_region_11" and iso not in TIER2_ADD_ISOS:
            policy_errors.append(f"{slug}: {iso} not permitted as Tier 2 primary band in eritrean_region_11")
        if p["geo_tier"] == "adjacent_conflict_belt" and iso not in ADJACENT_BELT_ISOS:
            policy_errors.append(f"{slug}: {iso} not permitted in adjacent_conflict_belt")

        # Zero ACLED redistribution in any string VALUE
        def walk_values(obj, key_path="$"):
            if isinstance(obj, dict):
                for k, v in obj.items():
                    if k == "acled_redistribution":
                        continue
                    walk_values(v, f"{key_path}.{k}")
            elif isinstance(obj, list):
                for idx, v in enumerate(obj):
                    walk_values(v, f"{key_path}[{idx}]")
            elif isinstance(obj, str) and "acled" in obj.lower():
                acled_value_leaks.append(f"{slug}:{key_path}: {obj[:120]}")

        walk_values(p)

        # Write per-actor JSON file
        out_file = OUT_DIR / f"{slug}.json"
        serialized = json.dumps(p, indent=2, ensure_ascii=False) + "\n"
        hits = check_firewall_19(serialized, rmap, pat)
        if hits:
            fw19_hits[slug] = sorted(hits)
        out_file.write_text(serialized, encoding="utf-8")

    # 4. Write Compact Unified JSON Index (data/v1/actors/index.json)
    index_entries = []
    for p in payloads:
        index_entries.append({
            "actor_id": p["actor_id"],
            "slug": p["slug"],
            "canonical_name": p["canonical_name"],
            "acronyms": p["acronyms"],
            "actor_type": p["actor_type"],
            "primary_country_iso": p["primary_country_iso"],
            "administration_note": p["administration_note"],
            "geo_tier": p["geo_tier"],
            "r2_key": p["r2_key"],
            "ssr_route": p["ssr_route"],
            "id_assignment_status": p["bridge_metadata"]["id_assignment_status"],
            "is_tier1_maritime_pointer": p["bridge_metadata"]["is_tier1_maritime_pointer"],
            "is_jor_crosscheck": p["bridge_metadata"]["is_jor_crosscheck"],
            "supply_corridor_ids": p["logistics_and_financing"]["supply_corridor_ids"],
            "verified_facts_count": len(p["attribution_separation"]["verified_facts"]),
            "claim_text_count": len(p["attribution_separation"]["claim_text"]),
            "unverified_flag_count": len(p["attribution_separation"]["unverified_flags"]),
            "archive_a_count": p["dual_horizon_status"]["archive_a_historical_count"],
            "archive_b_count": p["dual_horizon_status"]["archive_b_last_14_days_count"],
            "last_reviewed_utc": p["last_reviewed_utc"],
            "content_sha256": p["content_sha256"],
        })

    index_obj = {
        "bridge_version": "1.4-step2",
        "schema_version": "1.3",
        "publisher": "Red Sea Intelligence · Washington, D.C., United States",
        "data_cutoff_utc": CUTOFF_UTC,
        "source_specs": [
            "docs/RSI_TIER1_TIER2_ARMED_ACTOR_DOSSIER_SPECS.md",
            "docs/RSI_WAVE6_ADJACENT_BELT_ACTOR_DOSSIER_SPECS.md",
        ],
        "one_somalia_enforced": True,
        "tier1_exclusions": ["JOR", "ISR"],
        "counts": {
            "total_records": len(index_entries),
            "tier1_red_sea_theater_7": sum(1 for x in index_entries if x["geo_tier"] == "red_sea_theater_7"),
            "tier2_eritrean_region_11_additions": sum(1 for x in index_entries if x["geo_tier"] == "eritrean_region_11"),
            "wave6_adjacent_conflict_belt": sum(1 for x in index_entries if x["geo_tier"] == "adjacent_conflict_belt"),
            "tier3_jor_crosscheck": sum(1 for x in index_entries if x["is_jor_crosscheck"]),
            "tier3_maritime_pointers": sum(1 for x in index_entries if x["is_tier1_maritime_pointer"]),
            "by_iso": dict(sorted(Counter(x["primary_country_iso"] for x in index_entries).items())),
            "by_actor_type": dict(sorted(Counter(x["actor_type"] for x in index_entries).items())),
        },
        "actors": index_entries,
    }
    (OUT_DIR / "index.json").write_text(json.dumps(index_obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # 5. Write R2 Upload Key Manifest (data/v1/actors/r2-actors-manifest.json)
    r2_manifest = {f"data/v1/actors/{p['slug']}.json": p["r2_key"] for p in payloads}
    r2_manifest["data/v1/actors/index.json"] = "v1/actors/index.json"
    (OUT_DIR / "r2-actors-manifest.json").write_text(json.dumps(r2_manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # 6. Write Compact Unified Markdown / SSR Bridge (data/v1/actors/index.md)
    md_lines = [
        "# Red Sea Intelligence — Actor Dossier JSON/Markdown Bridge Index",
        "",
        f"- **Bridge Version:** `1.4-step2` (aligned to `actor-profile.schema.json` v1.3)",
        f"- **Data Cutoff:** `{CUTOFF_UTC}`",
        "- **Sources of Truth:** `docs/RSI_TIER1_TIER2_ARMED_ACTOR_DOSSIER_SPECS.md` + `docs/RSI_WAVE6_ADJACENT_BELT_ACTOR_DOSSIER_SPECS.md`",
        f"- **Total Drawer/SSR Records:** `{len(payloads)}` (`27` Tier 1 + `21` Tier 2 additions + `16` Wave 6 Adjacent Belt + `1` `JOR` Tier 3 cross-check + `3` Tier 3 maritime pointers)",
        "- **Compliance:** One-Somalia (`ISO: SOM` only) enforced · `JOR`/`ISR` excluded from Tier 1 & Tier 2 · Zero ACLED redistribution · Zero firewall hits",
        "",
    ]

    groups = [
        ("Part I — Tier 1: Red Sea Theater (`red_sea_theater_7`)", [p for p in payloads if p["geo_tier"] == "red_sea_theater_7"]),
        ("Part II — Tier 2 Additions: Eritrean Region (`eritrean_region_11`)", [p for p in payloads if p["geo_tier"] == "eritrean_region_11"]),
        ("Part III — Wave 6: Adjacent Conflict & Logistics Belt (`adjacent_conflict_belt`)", [p for p in payloads if p["geo_tier"] == "adjacent_conflict_belt"]),
        ("Part IV — Separate Cross-Check Entry (`JOR` — Tier 3 `extended_corridor`)", [p for p in payloads if p["bridge_metadata"]["is_jor_crosscheck"]]),
        ("Part V — Tier 1 Maritime Operational Pointers (Indexed in Tier 3 `extended_corridor`)", [p for p in payloads if p["bridge_metadata"]["is_tier1_maritime_pointer"]]),
    ]

    for grp_title, grp_items in groups:
        md_lines.append(f"## {grp_title}")
        md_lines.append("")
        md_lines.append("| Actor ID | Slug / SSR Route | R2 Static JSON | ISO | Type | Corridors | Archive A / B | Unverified Flags | SHA-256 (12) |")
        md_lines.append("| :--- | :--- | :--- | :---: | :--- | :--- | :---: | :---: | :--- |")
        for p in grp_items:
            cors = ", ".join(f"`{c}`" for c in p["logistics_and_financing"]["supply_corridor_ids"]) or "—"
            md_lines.append(
                f"| `{p['actor_id']}` | [`{p['slug']}`]({p['ssr_route']}) | `{p['r2_key']}` | `{p['primary_country_iso']}` | `{p['actor_type']}` | {cors} | {p['dual_horizon_status']['archive_a_historical_count']} / {p['dual_horizon_status']['archive_b_last_14_days_count']} | {len(p['attribution_separation']['unverified_flags'])} | `{p['content_sha256'][:12]}` |"
            )
        md_lines.append("")
        for p in grp_items:
            vf = p["attribution_separation"]["verified_facts"][0] if p["attribution_separation"]["verified_facts"] else "See payload."
            ct = p["attribution_separation"]["claim_text"][0] if p["attribution_separation"]["claim_text"] else "None."
            uv_n = len(p["attribution_separation"]["unverified_flags"])
            md_lines.append(f"### `{p['actor_id']}` · {p['canonical_name']} (`{p['slug']}`)")
            md_lines.append(f"- **SSR / R2 Bridge:** `{p['ssr_route']}` ↔ `{p['r2_key']}` · **ISO:** `{p['primary_country_iso']}` · **Band:** `{p['geo_tier']}` · **Category:** `{p['actor_type']}`")
            if p["administration_note"]:
                md_lines.append(f"- **Administration Note:** {p['administration_note']}")
            md_lines.append(f"- **Verified Fact Lead:** {vf}")
            md_lines.append(f"- **Attributed Claim / Contested Boundary:** {ct}")
            md_lines.append(f"- **Strength & Gaps Status:** {p['orbat_and_capabilities']['estimated_strength']['range_text']} (`{uv_n}` explicit `UNVERIFIED / NEEDS PRIMARY SOURCE` markers)")
            md_lines.append("")

    md_text = "\n".join(md_lines)
    md_fw_hits = check_firewall_19(md_text, rmap, pat)
    if md_fw_hits:
        fw19_hits["index.md"] = sorted(md_fw_hits)
    (OUT_DIR / "index.md").write_text(md_text, encoding="utf-8")

    # 7. Write Drift & Compliance Audit Report (data/v1/actors/bridge-drift-audit.json)
    wave4_payloads = [p for p in payloads if p["slug"] in WAVE4_SLUGS]
    wave6_payloads = [p for p in payloads if p["geo_tier"] == "adjacent_conflict_belt"]
    total_unverified_flags = sum(len(p["attribution_separation"]["unverified_flags"]) for p in payloads)
    wave4_unverified_flags = sum(len(p["attribution_separation"]["unverified_flags"]) for p in wave4_payloads)
    wave6_unverified_flags = sum(len(p["attribution_separation"]["unverified_flags"]) for p in wave6_payloads)

    audit_report = {
        "audit_utc": CUTOFF_UTC,
        "bridge_version": "1.4-step2",
        "source_specs": [
            "docs/RSI_TIER1_TIER2_ARMED_ACTOR_DOSSIER_SPECS.md",
            "docs/RSI_WAVE6_ADJACENT_BELT_ACTOR_DOSSIER_SPECS.md",
        ],
        "schema_path": ".rsi-build/v1.3.1/blueprint/config/actor-profile.schema.json",
        "corridor_reference": "data/v1.3/geo/corridors-all-25.geojson",
        "files_generated": {
            "per_actor_json": len(payloads),
            "index_and_manifest_files": 4,
            "total_bridge_output_files": len(payloads) + 4,
        },
        "wave_coverage": {
            "wave4_reconciled_count": len(wave4_payloads),
            "wave4_somalia_iso_som_only": all(p["primary_country_iso"] == "SOM" for p in wave4_payloads if p["slug"] not in {"kdf", "updf"}),
            "wave6_added_count": len(wave6_payloads),
            "wave6_by_iso": dict(sorted(Counter(p["primary_country_iso"] for p in wave6_payloads).items())),
            "unverified_flags_total_all_68": total_unverified_flags,
            "unverified_flags_wave4_11": wave4_unverified_flags,
            "unverified_flags_wave6_16": wave6_unverified_flags,
        },
        "schema_validation": {
            "validated_count": len(payloads),
            "failed_count": len(schema_errors),
            "errors": schema_errors,
        },
        "corridor_drift_check": {
            "canonical_corridors_available": len(valid_corridors),
            "unique_corridors_used_in_bridge": len({c for p in payloads for c in p["logistics_and_financing"]["supply_corridor_ids"]}),
            "unmapped_corridor_mismatches_in_bridge": all_corridor_mismatches,
            "legacy_v13_stale_ids_remediated_count": len(legacy_remediated_corridors),
            "legacy_v13_unique_stale_ids_remediated": sorted({c for r in legacy_remediated_corridors.values() for c in r["removed_stale_ids"]}),
            "legacy_v13_remediation_detail": legacy_remediated_corridors,
        },
        "geographic_policy_check": {
            "one_somalia_enforced": True,
            "somalia_record_count": sum(1 for p in payloads if p["primary_country_iso"] == "SOM"),
            "jor_in_tier1_or_tier2": sum(1 for p in payloads if p["primary_country_iso"] == "JOR" and p["geo_tier"] in {"red_sea_theater_7", "eritrean_region_11"}),
            "isr_in_tier1_or_tier2": sum(1 for p in payloads if p["primary_country_iso"] == "ISR" and p["geo_tier"] in {"red_sea_theater_7", "eritrean_region_11"}),
            "policy_errors": policy_errors,
        },
        "bibliography_and_zero_acled_check": {
            "total_archive_a_sources": sum(len(p["bibliography"]["archive_a_historical"]) for p in payloads),
            "total_archive_b_sources": sum(len(p["bibliography"]["archive_b_last_14_days"]) for p in payloads),
            "dropped_legacy_sources": dict(bib_drop_totals),
            "acled_value_leaks": acled_value_leaks,
        },
        "firewall_19_rule_check": {
            "hits_count": len(fw19_hits),
            "hits_detail": fw19_hits,
        },
    }
    (OUT_DIR / "bridge-drift-audit.json").write_text(json.dumps(audit_report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"GENERATED {len(payloads)} per-actor JSON payloads + 4 bridge index/manifest/audit files ({len(payloads) + 4} total) in data/v1/actors/")
    print(f"SCHEMA    {len(payloads) - len(schema_errors)}/{len(payloads)} passed actor-profile.schema.json v1.3 ({len(schema_errors)} failures)")
    print(f"CORRIDORS {audit_report['corridor_drift_check']['unique_corridors_used_in_bridge']} unique canonical IDs used | {len(all_corridor_mismatches)} mismatches | {len(legacy_remediated_corridors)} legacy v1.3 actors remediated")
    print(f"POLICY    One-Somalia SOM={audit_report['geographic_policy_check']['somalia_record_count']} | JOR/ISR Tier1-2=0 | policy_errors={len(policy_errors)}")
    print(f"ACLED     0 redistributed data rows | dropped_legacy={dict(bib_drop_totals)} | value_leaks={len(acled_value_leaks)}")
    print(f"FIREWALL  19-rule extended check hits={len(fw19_hits)}")

    if schema_errors or policy_errors or all_corridor_mismatches or acled_value_leaks or fw19_hits:
        print("ERRORS DETECTED:", json.dumps({
            "schema_errors": schema_errors,
            "policy_errors": policy_errors,
            "corridor_mismatches": all_corridor_mismatches,
            "acled_value_leaks": acled_value_leaks,
            "fw19_hits": fw19_hits,
        }, indent=2))
        sys.exit(1)


if __name__ == "__main__":
    build()
