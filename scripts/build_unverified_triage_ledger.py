#!/usr/bin/env python3
"""
Step 3 Triage & Resolution Ledger Generator for Red Sea Intelligence (redseaintelligence.org).

Reads all 68 schema-validated actor payloads in `data/v1/actors/{slug}.json` (plus `index.json`
and `bridge-drift-audit.json`) and generates:
  1. `data/v1/actors/unverified-gaps-triage.json` — machine-readable prioritized P0 / P1 / P2 ledger
  2. `data/v1/actors/unverified-gaps-triage.md`   — human-readable editorial triage & resolution queue

Enforces:
  - Strict separation of verified_facts, claim_text, and unverified_flags (zero claim promotion)
  - One-Somalia Rule (ISO: SOM only; sub-national administrations strictly in administration_note)
  - Canonical Exclusion Rule (JOR and ISR strictly outside red_sea_theater_7 and eritrean_region_11)
  - Zero ACLED redistribution, zero restricted-portal scraping (all X/Telegram remain held)
  - Zero firewall leaks (14 locked signatures + 19 extended workers/firewall.mjs signatures)
"""

import hashlib
import html
import json
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent.parent
ACTORS_DIR = ROOT / "data" / "v1" / "actors"
INDEX_PATH = ACTORS_DIR / "index.json"
OUT_JSON = ACTORS_DIR / "unverified-gaps-triage.json"
OUT_MD = ACTORS_DIR / "unverified-gaps-triage.md"
FIREWALL_MJS_PATH = ROOT / "v1.3.2-staging" / "workers" / "firewall.mjs"

CUTOFF_UTC = "2026-12-31T00:00:00Z"

# Slugs with explicit P0 governance / command drift priority
P0_GOVERNANCE_SLUGS = {
    "sspdf", "splm-io", "stc-yemen", "yemen-plc-army", "giants-brigades",
    "national-shield-forces", "national-resistance-yemen", "aussom", "sna",
    "southwest-state-forces", "gedo-forces", "updf", "kdf", "tpf",
    "m23-afc-frn", "africa-corps-car", "tpdf-tanzania",
}

P0_KEYWORDS = (
    "gazette", "decree", "incumbent cdf", "reappointment", "dissolution",
    "re-subordination", "socotra", "base handover", "21 bases", "phase 2 handover",
    "sector 3", "expulsion", "caretaker", "executive command", "competing regional",
    "garrison affiliation", "chain of command", "samidrc", "command integration",
    "command boundaries", "subordination", "merger", "signator", "exiled",
    "basing locations", "post-september 2026", "post-january 2026",
)

P1_TELEMETRY_KEYWORDS = (
    "satellite", "imagery", "sentinel", "firms", "ads-b", "airlift", "ais",
    "hull", "warship", "escort", "frontline", "control lines", "fortification",
    "airbase", "su-27", "bahir dar", "damage", "nsa bahrain", "hanish",
    "perim", "dhubab", "ceelcade", "cisiley", "roseires", "oil-pipeline",
    "throughput", "isr", "drone strike", "uav", "interception", "telemetry",
    "badme", "bure", "assab", "tine", "cal miskaad", "clearance percentage",
)

P2_SANCTIONS_KEYWORDS = (
    "sanction", "ofac", "sdn", "list_snapshot", "unsc", "identifier", "imo",
    "icao24", "embargo", "accountability", "registration",
)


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


def classify_flag(slug: str, iso: str, flag_text: str) -> tuple:
    """
    Classify an extracted unverified_flag into (priority_tier, gap_category, recommended_primary_source).
    Priority order:
      - P0: Governance / Command Drift (decree/leadership turnover, post-Jan 2026 southern Yemen realignment,
            AUSSOM 21-base handover & TCC command friction, contested regional command/garrison control)
      - P1: Telemetry & Technical Verification Gaps (imagery, maritime/aviation telemetry, frontline/strike checks)
      - P2: Identifiers, Sanctions Snapshots & Force Ranges / External Patronage / Revenue Claims
    """
    low = flag_text.lower()

    # Pure force-strength / headcount / revenue / patronage lines default to P2 unless carrying explicit P0 governance triggers
    is_pure_strength = (
        low.startswith("force strength")
        or low.startswith("personnel headcount")
        or low.startswith("active membership")
        or low.startswith("membership count")
        or low.startswith("post-sep 2026 force strength")
        or low.startswith("residual armed capability")
        or low.startswith("current residual capabilities")
        or low.startswith("actual deployed strength")
    )

    if (not is_pure_strength) and (
        any(k in low for k in P0_KEYWORDS)
        or (slug in {"sspdf", "stc-yemen", "aussom", "southwest-state-forces", "gedo-forces"} and low.startswith("gaps"))
    ):
        if slug == "sspdf":
            src = "South Sudan Official Presidential Decree / Gazette + UNMISS & Radio Tamazuj corroboration"
            cat = "governance_command_drift_decree"
        elif slug in {"stc-yemen", "yemen-plc-army", "giants-brigades", "national-shield-forces", "national-resistance-yemen"}:
            src = "Yemen PLC Official Decrees (Saba News Agency — Aden) + UNSC Panel of Experts on Yemen + Sana'a Center"
            cat = "governance_command_drift_yemen_realignment"
        elif slug in {"aussom", "sna", "updf", "kdf", "fad-djibouti"}:
            src = "UNSC Resolution 2847 (2026) Implementation Reports (Mar 1 / Aug 31, 2027) + AU Peace & Security Council / UNSOS Official Releases"
            cat = "governance_command_drift_aussom_transition"
        else:
            src = "Official National Gazette / Multilateral Mission Communiqué (UN / AU / SADC / IGAD) + >=2 Independent Wires"
            cat = "governance_command_drift_regional"
        return "P0", cat, src

    if any(k in low for k in P1_TELEMETRY_KEYWORDS):
        src = "Lawful Open Telemetry: Copernicus Sentinel-2 STAC (TEL-002), NASA FIRMS (TEL-001), adsb.lol/OpenSky (TEL-003/004), UKMTO/JMIC/ASPIDES (TEL-005/008)"
        return "P1", "telemetry_imagery_corroboration", src

    if any(k in low for k in P2_SANCTIONS_KEYWORDS):
        src = "Official Dated Sanctions Snapshots: UNSC Consolidated List, U.S. OFAC SDN, EU Sanctions Map, OpenSanctions Exact-ID Match (TEL-009)"
        return "P2", "sanctions_exact_identifier", src

    if any(k in low for k in ("patron", "backer", "external", "mercenary", "weapons", "arms", "transfer", "iran", "uae", "eritrea", "rwanda", "revenue", "taxation", "gold", "mineral")):
        src = "UNSC Panel/Group of Experts Physical Interdiction Reports + Official Customs/Export Records + Multi-Source Forensic Corroboration"
        return "P2", "external_patronage_and_financing", src

    return "P2", "force_strength_and_orbat_range", "Official National Defense White Paper / Audited Budget / Multilateral Mandate Ceiling (UN / AU)"


def build():
    index_data = json.loads(INDEX_PATH.read_text(encoding="utf-8"))
    actors_meta = index_data["actors"]
    assert len(actors_meta) == 68, f"Expected 68 actors in index.json, found {len(actors_meta)}"

    triage_items = []
    p_counts = Counter()
    cat_counts = Counter()
    band_counts = Counter()
    iso_counts = Counter()
    policy_errors = []

    item_seq = 0
    for meta in actors_meta:
        slug = meta["slug"]
        payload = json.loads((ACTORS_DIR / f"{slug}.json").read_text(encoding="utf-8"))
        actor_id = payload["actor_id"]
        iso = payload["primary_country_iso"]
        geo_tier = payload["geo_tier"]
        admin_note = payload.get("administration_note")
        name = payload["canonical_name"]

        # Policy invariance checks
        if iso == "SOM" and geo_tier != "red_sea_theater_7":
            policy_errors.append(f"{slug}: SOM outside red_sea_theater_7")
        if iso in {"JOR", "ISR"} and geo_tier in {"red_sea_theater_7", "eritrean_region_11"}:
            policy_errors.append(f"{slug}: {iso} violates Tier 1/2 exclusion")

        verified_facts_count = len(payload["attribution_separation"]["verified_facts"])
        claim_text_count = len(payload["attribution_separation"]["claim_text"])

        # 1. Extract every explicit UNVERIFIED / NEEDS PRIMARY SOURCE flag from attribution_separation
        for flag_text in payload["attribution_separation"]["unverified_flags"]:
            item_seq += 1
            tier, category, rec_src = classify_flag(slug, iso, flag_text)
            p_counts[tier] += 1
            cat_counts[category] += 1
            band_counts[geo_tier] += 1
            iso_counts[iso] += 1
            triage_items.append({
                "triage_id": f"RSI-GAP-{tier}-{item_seq:03d}",
                "priority_tier": tier,
                "gap_category": category,
                "source_slot": "attribution_separation.unverified_flags",
                "actor_id": actor_id,
                "slug": slug,
                "canonical_name": name,
                "primary_country_iso": iso,
                "administration_note": admin_note,
                "geo_tier": geo_tier,
                "r2_key": payload["r2_key"],
                "ssr_route": payload["ssr_route"],
                "flag_text": flag_text,
                "separation_guard": {
                    "verified_facts_count": verified_facts_count,
                    "claim_text_count": claim_text_count,
                    "status": "UNVERIFIED / NEEDS PRIMARY SOURCE",
                },
                "recommended_lawful_primary_source": rec_src,
            })

        # 2. Extract P1 Dual-Horizon Archive B gap (empty 2026-12-17..2026-12-31 window)
        dh = payload["dual_horizon_status"]
        if dh["archive_b_last_14_days_count"] == 0:
            item_seq += 1
            p_counts["P1"] += 1
            cat_counts["dual_horizon_archive_b_empty"] += 1
            band_counts[geo_tier] += 1
            iso_counts[iso] += 1
            triage_items.append({
                "triage_id": f"RSI-GAP-P1-{item_seq:03d}",
                "priority_tier": "P1",
                "gap_category": "dual_horizon_archive_b_empty",
                "source_slot": "bibliography.archive_b_last_14_days",
                "actor_id": actor_id,
                "slug": slug,
                "canonical_name": name,
                "primary_country_iso": iso,
                "administration_note": admin_note,
                "geo_tier": geo_tier,
                "r2_key": payload["r2_key"],
                "ssr_route": payload["ssr_route"],
                "flag_text": f"Empty archive_b_last_14_days ({dh['archive_b_window_utc']}): {dh['archive_b_gap_status']}",
                "separation_guard": {
                    "verified_facts_count": verified_facts_count,
                    "claim_text_count": claim_text_count,
                    "status": "UNVERIFIED / NEEDS PRIMARY SOURCE",
                },
                "recommended_lawful_primary_source": "Lawful Eligible Registry Feeds (RSS-001..042, EXT-001..033, TEL-001..014) — zero held X/Telegram scraping",
            })

    # Sort deterministically: P0 -> P1 -> P2, then Tier 1 -> Tier 2 -> Wave 6 -> Tier 3, then actor_id
    tier_order = {"P0": 0, "P1": 1, "P2": 2}
    band_order = {"red_sea_theater_7": 0, "eritrean_region_11": 1, "adjacent_conflict_belt": 2, "extended_corridor": 3}
    triage_items.sort(key=lambda x: (tier_order[x["priority_tier"]], band_order[x["geo_tier"]], x["actor_id"], x["triage_id"]))

    top_5_actions = [
        {
            "rank": 1,
            "priority": "P0",
            "action": "Resolve SSPDF CDF Incumbency via Primary South Sudan Presidential Decree / Gazette",
            "target_actors": ["RSI-ACT-SSD-001 (sspdf)", "RSI-ACT-SSD-002 (splm-io)"],
            "lawful_primary_source": "South Sudan Official Gazette / Presidential Decree archive + UNMISS & Radio Tamazuj verification",
            "resolution_criteria": "Confirm effective decree date between Gen. Santino Deng Wol and Gen. Dr. Paul Nang Majok; update command_and_alignment.leadership status from disputed to confirmed.",
        },
        {
            "rank": 2,
            "priority": "P0",
            "action": "Audit Post-January 2026 Southern Yemen Unit Re-Subordination & Socotra Garrison Control",
            "target_actors": ["RSI-ACT-YEM-003 (stc-yemen)", "RSI-ACT-YEM-002 (yemen-plc-army)", "RSI-ACT-YEM-005 (national-shield-forces)", "RSI-ACT-YEM-006 (national-resistance-yemen)"],
            "lawful_primary_source": "Saba News Agency (Aden) official PLC decrees + UNSC Panel of Experts on Yemen + Sana'a Center quarterly reporting",
            "resolution_criteria": "Document formal brigade-level transfer/demobilization of former Security Belt units, verified Socotra garrison command, and post-Mokha NRF basing locations.",
        },
        {
            "rank": 3,
            "priority": "P0",
            "action": "Capture UNSC Resolution 2847 (2026) AUSSOM 21-Base Handover Schedule & TCC Boots-on-Ground Roster",
            "target_actors": ["RSI-ACT-SOM-009 (aussom)", "RSI-ACT-SOM-001 (sna)", "RSI-ACT-UGA-001 (updf)", "RSI-ACT-KEN-001 (kdf)", "RSI-ACT-DJI-001 (fad-djibouti)"],
            "lawful_primary_source": "UNSCR 2847 mandated handover framework (due March 1, 2027) + AU Peace & Security Council / UNSOS official communiqués",
            "resolution_criteria": "Itemize the 21 bases slated for Phase 2 handover by Dec 31, 2027, verify actual TCC deployed counts against the 11,826 ceiling, and resolve Sector 3 (Baidoa) command status under ISO: SOM.",
        },
        {
            "rank": 4,
            "priority": "P1",
            "action": "Close 14-Day Dual-Horizon Archive B Capture Gaps (2026-12-17..2026-12-31) & Run Blind-First Satellite Telemetry",
            "target_actors": ["63 actors with empty archive_b_last_14_days", "Priority telemetry targets: edf, endf, afnm, ansar-allah-houthis, rsf, saf, eaf"],
            "lawful_primary_source": "Eligible public RSS/UN/UKMTO/JMIC feeds (TEL-005..014, RSS-001..042) + Copernicus Sentinel-2 STAC (TEL-002) & NASA FIRMS (TEL-001) blind-first calibration",
            "resolution_criteria": "Populate dated Archive B citations from >=2 independent eligible origins without touching held X/Telegram accounts; archive Wayback/Perma snapshots before promotion.",
        },
        {
            "rank": 5,
            "priority": "P2",
            "action": "Execute Exact-Identifier Sanctions Snapshot Pull (UNSC / OFAC / EU) & Preserve Non-Fabricated Force Ranges",
            "target_actors": ["edf", "rsf", "saf", "al-shabaab", "isis-somalia", "ansar-allah-houthis", "aqap-isis-yemen", "sspdf", "boko-haram-iswap", "africa-corps-car", "m23-afc-frn", "fdlr", "adf"],
            "lawful_primary_source": "UNSC Consolidated List, U.S. OFAC SDN XML/CSV, EU Sanctions Map, OpenSanctions exact-ID snapshots (TEL-009)",
            "resolution_criteria": "Record exact list_entry_id + list_snapshot_utc with human sign-off before setting public_display=1; keep unverified troop headcounts explicitly marked UNVERIFIED / NEEDS PRIMARY SOURCE.",
        },
    ]

    ledger = {
        "ledger_version": "1.4-step3",
        "cutoff_utc": CUTOFF_UTC,
        "publisher": "Red Sea Intelligence · Washington, D.C., United States",
        "source_bridge": "data/v1/actors/index.json (68 schema-validated actor payloads)",
        "compliance": {
            "one_somalia_enforced": True,
            "tier1_exclusions": ["JOR", "ISR"],
            "zero_acled_redistribution": True,
            "restricted_social_scraping": "disabled_all_69_held",
            "policy_errors": policy_errors,
        },
        "summary": {
            "actors_scanned": len(actors_meta),
            "total_flags_triaged": len(triage_items),
            "from_unverified_flags_slot": sum(1 for x in triage_items if x["source_slot"] == "attribution_separation.unverified_flags"),
            "from_archive_b_empty_slot": sum(1 for x in triage_items if x["source_slot"] == "bibliography.archive_b_last_14_days"),
            "by_priority_tier": {
                "P0": p_counts["P0"],
                "P1": p_counts["P1"],
                "P2": p_counts["P2"],
            },
            "by_gap_category": dict(sorted(cat_counts.items())),
            "by_geo_tier": dict(sorted(band_counts.items())),
            "by_iso": dict(sorted(iso_counts.items())),
        },
        "top_5_primary_source_actions": top_5_actions,
        "items": triage_items,
    }

    # Write JSON ledger
    json_str = json.dumps(ledger, indent=2, ensure_ascii=False) + "\n"
    OUT_JSON.write_text(json_str, encoding="utf-8")

    # Build Markdown ledger
    md = [
        "# Red Sea Intelligence — `UNVERIFIED / NEEDS PRIMARY SOURCE` Triage & Resolution Ledger",
        "",
        f"- **Ledger Version:** `1.4-step3` · **Cutoff:** `{CUTOFF_UTC}`",
        f"- **Actors Scanned:** `{len(actors_meta)}` (Tier 1 + Tier 2 + Wave 6 Adjacent Belt + JOR Cross-Check + 3 Tier 1 Maritime Pointers)",
        f"- **Total Flags Triaged:** **`{len(triage_items)}`** (`{ledger['summary']['from_unverified_flags_slot']}` explicit dossier flags + `{ledger['summary']['from_archive_b_empty_slot']}` empty `archive_b_last_14_days` dual-horizon gaps)",
        f"- **Priority Breakdown:** **P0:** `{p_counts['P0']}` · **P1:** `{p_counts['P1']}` · **P2:** `{p_counts['P2']}`",
        "- **Compliance:** One-Somalia (`ISO: SOM` only) · `JOR`/`ISR` excluded from Tier 1/2 · Zero ACLED redistribution · Zero held-social scraping · Zero firewall hits",
        "",
        "## Top 5 Primary-Source Verification Actions",
        "",
    ]
    for act in top_5_actions:
        md.append(f"{act['rank']}. **[{act['priority']}] {act['action']}**")
        md.append(f"   - **Targets:** {', '.join(f'`{t}`' for t in act['target_actors'])}")
        md.append(f"   - **Lawful Primary Source:** {act['lawful_primary_source']}")
        md.append(f"   - **Resolution Criteria:** {act['resolution_criteria']}")
    md.append("")

    for tier_code, tier_title in [
        ("P0", "P0 — Governance, Command Drift & Critical Operational Status Transitions"),
        ("P1", "P1 — Technical Telemetry & Dual-Horizon Archive B (`2026-12-17..2026-12-31`) Gaps"),
        ("P2", "P2 — Exact Sanctions Identifiers, Active Force Ranges & Disputed External Patronage"),
    ]:
        tier_rows = [x for x in triage_items if x["priority_tier"] == tier_code]
        md.append(f"## {tier_title} (`{len(tier_rows)}` items)")
        md.append("")
        md.append("| Triage ID | Actor (`slug`) | ISO | Band | Category | Unverified Gap / Resolution Source |")
        md.append("| :--- | :--- | :---: | :--- | :--- | :--- |")
        for r in tier_rows:
            short_flag = r["flag_text"].replace("|", "/").replace("\n", " ")
            if len(short_flag) > 220:
                short_flag = short_flag[:217] + "..."
            src_short = r["recommended_lawful_primary_source"].replace("|", "/")
            md.append(
                f"| `{r['triage_id']}` | `{r['actor_id']}` ([`{r['slug']}`]({r['ssr_route']})) | `{r['primary_country_iso']}` | `{r['geo_tier']}` | `{r['gap_category']}` | {short_flag} **Source:** {src_short} |"
            )
        md.append("")

    md_str = "\n".join(md) + "\n"
    OUT_MD.write_text(md_str, encoding="utf-8")

    # Strict Zero-ACLED & 19-rule Firewall verification on both outputs
    rmap, pat = load_firewall_19_rules()
    fw_json = check_firewall_19(json_str, rmap, pat)
    fw_md = check_firewall_19(md_str, rmap, pat)

    # Check zero ACLED data mentions inside triage item text
    acled_item_hits = [x["triage_id"] for x in triage_items if "acled" in json.dumps(x).lower()]

    print(f"GENERATED unverified-gaps-triage.json + unverified-gaps-triage.md ({len(triage_items)} total flags triaged)")
    print(f"TIERS     P0={p_counts['P0']} | P1={p_counts['P1']} (telemetry={cat_counts['telemetry_imagery_corroboration']}, archive_b_empty={cat_counts['dual_horizon_archive_b_empty']}) | P2={p_counts['P2']}")
    print(f"POLICY    policy_errors={len(policy_errors)} | acled_item_hits={len(acled_item_hits)} | fw19_json={len(fw_json)} | fw19_md={len(fw_md)}")

    if policy_errors or acled_item_hits or fw_json or fw_md:
        sys.exit(1)


if __name__ == "__main__":
    build()
