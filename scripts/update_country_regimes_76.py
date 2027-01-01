#!/usr/bin/env python3
"""
Deterministic Sprint 6 Updater: Expands data/v1/geo/country-regimes.json from 53 -> 76 Afro-Eurasian & European states
and adds Russia-Ukraine War & Black Sea / Baltic Deterrence to active_wars.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
PATH = ROOT / "data/v1/geo/country-regimes.json"

NEW_WARS = [
    {
        "id": "war-russia-ukraine",
        "name": "Russia–Ukraine War & Black Sea Theater",
        "status": "high_intensity",
        "countries": ["UKR", "RUS", "BLR"],
        "belligerents_a": ["Armed Forces of Ukraine (AFU)"],
        "belligerents_b": ["Russian Armed Forces (RuAF)"],
        "external_links": ["USA", "POL", "FRA", "ITA", "ESP", "ROU", "BGR", "LTU", "LVA", "EST", "IRN", "CHN"],
        "summary": "High-intensity conventional & drone/missile war across eastern and southern Ukraine and Black Sea maritime approaches."
    },
    {
        "id": "war-coastal-west-africa",
        "name": "Sahel-to-Gulf of Guinea Spillover (Togo / Benin)",
        "status": "low_intensity",
        "countries": ["TGO", "BEN", "BFA", "NER"],
        "belligerents_a": ["FAT (Togo)", "FAB (Benin)"],
        "belligerents_b": ["JNIM", "ISGS"],
        "external_links": ["FRA", "USA", "GHA", "CIV"],
        "summary": "Cross-border northern Savanes (Togo) and Alibori/Atakora (Benin) counter-insurgency containment along the Sahel frontier."
    },
]

NEW_COUNTRIES = {
    "TGO": { "name": "Togo", "regime_type": "dominant_party", "ruling_party": "UNIR", "leader": "Faure Gnassingbé", "area_km2": 56785, "pop_m": 9.3, "gdp_usd_b": 9.8, "alliances": ["ECOWAS", "AU", "OIC"], "rivals": ["JNIM (northern frontier)"], "active_wars": ["war-coastal-west-africa"], "tier": "afro_eurasia_macro" },
    "BEN": { "name": "Benin", "regime_type": "presidential_republic", "ruling_party": "UPR / Progressive Bloc", "leader": "Patrice Talon", "area_km2": 114763, "pop_m": 14.1, "gdp_usd_b": 21.4, "alliances": ["ECOWAS", "AU", "OIC"], "rivals": ["JNIM (northern frontier)"], "active_wars": ["war-coastal-west-africa"], "tier": "afro_eurasia_macro" },
    "TKM": { "name": "Turkmenistan", "regime_type": "one_party_state", "ruling_party": "Democratic Party of Turkmenistan", "leader": "Serdar Berdimuhamedow", "area_km2": 488100, "pop_m": 7.5, "gdp_usd_b": 64.2, "alliances": ["Permanent Neutrality", "OIC", "OTS Observer"], "rivals": [], "active_wars": [], "tier": "afro_eurasia_macro" },
    "RUS": { "name": "Russia", "regime_type": "dominant_party", "ruling_party": "United Russia", "leader": "Vladimir Putin", "area_km2": 17098246, "pop_m": 143.8, "gdp_usd_b": 2170.0, "alliances": ["CSTO", "BRICS+", "SCO", "EAEU"], "rivals": ["NATO", "UKR"], "active_wars": ["war-russia-ukraine"], "tier": "europe_eurasia" },
    "UKR": { "name": "Ukraine", "regime_type": "presidential_republic", "ruling_party": "Servant of the People (Wartime)", "leader": "Volodymyr Zelenskyy", "area_km2": 603550, "pop_m": 37.9, "gdp_usd_b": 190.0, "alliances": ["EU Candidate", "NATO Partner"], "rivals": ["RUS", "BLR"], "active_wars": ["war-russia-ukraine"], "tier": "europe_eurasia" },
    "BLR": { "name": "Belarus", "regime_type": "presidential_republic", "ruling_party": "Belaya Rus / Presidential System", "leader": "Alexander Lukashenko", "area_km2": 207600, "pop_m": 9.1, "gdp_usd_b": 73.1, "alliances": ["Union State (RUS)", "CSTO", "SCO", "EAEU"], "rivals": ["NATO"], "active_wars": ["war-russia-ukraine"], "tier": "europe_eurasia" },
    "POL": { "name": "Poland", "regime_type": "parliamentary_republic", "ruling_party": "Civic Coalition (KO)", "leader": "Donald Tusk", "area_km2": 312696, "pop_m": 36.6, "gdp_usd_b": 844.0, "alliances": ["NATO", "EU", "Three Seas"], "rivals": ["RUS", "BLR"], "active_wars": [], "tier": "europe_eurasia" },
    "ROU": { "name": "Romania", "regime_type": "parliamentary_republic", "ruling_party": "PSD / PNL Coalition", "leader": "Romania Presidential / PM Coalition", "area_km2": 238397, "pop_m": 19.0, "gdp_usd_b": 384.0, "alliances": ["NATO", "EU", "Three Seas"], "rivals": [], "active_wars": [], "tier": "europe_eurasia" },
    "BGR": { "name": "Bulgaria", "regime_type": "parliamentary_republic", "ruling_party": "Parliamentary Coalition", "leader": "Rumen Radev / PM", "area_km2": 110994, "pop_m": 6.4, "gdp_usd_b": 108.0, "alliances": ["NATO", "EU", "Three Seas"], "rivals": [], "active_wars": [], "tier": "europe_eurasia" },
    "MKD": { "name": "North Macedonia", "regime_type": "parliamentary_republic", "ruling_party": "VMRO-DPMNE Coalition", "leader": "Hristijan Mickoski", "area_km2": 25713, "pop_m": 1.8, "gdp_usd_b": 16.7, "alliances": ["NATO", "EU Candidate"], "rivals": [], "active_wars": [], "tier": "europe_eurasia" },
    "MNE": { "name": "Montenegro", "regime_type": "parliamentary_republic", "ruling_party": "Europe Now Coalition", "leader": "Milojko Spajić", "area_km2": 13812, "pop_m": 0.62, "gdp_usd_b": 8.1, "alliances": ["NATO", "EU Candidate"], "rivals": [], "active_wars": [], "tier": "europe_eurasia" },
    "SRB": { "name": "Serbia", "regime_type": "dominant_party", "ruling_party": "Serbian Progressive Party (SNS)", "leader": "Aleksandar Vučić", "area_km2": 88361, "pop_m": 6.6, "gdp_usd_b": 82.6, "alliances": ["EU Candidate", "Military Neutrality"], "rivals": [], "active_wars": [], "tier": "europe_eurasia" },
    "BIH": { "name": "Bosnia and Herzegovina", "regime_type": "parliamentary_republic", "ruling_party": "Tripartite Presidency / Dayton Coalition", "leader": "Tripartite Presidency", "area_km2": 51197, "pop_m": 3.2, "gdp_usd_b": 28.4, "alliances": ["EU Candidate", "NATO MAP"], "rivals": [], "active_wars": [], "tier": "europe_eurasia" },
    "HRV": { "name": "Croatia", "regime_type": "parliamentary_republic", "ruling_party": "HDZ Coalition", "leader": "Andrej Plenković", "area_km2": 56594, "pop_m": 3.9, "gdp_usd_b": 91.2, "alliances": ["NATO", "EU", "Eurozone"], "rivals": [], "active_wars": [], "tier": "europe_eurasia" },
    "HUN": { "name": "Hungary", "regime_type": "dominant_party", "ruling_party": "Fidesz–KDNP", "leader": "Viktor Orbán", "area_km2": 93030, "pop_m": 9.6, "gdp_usd_b": 223.0, "alliances": ["NATO", "EU", "Visegrád"], "rivals": [], "active_wars": [], "tier": "europe_eurasia" },
    "SVK": { "name": "Slovakia", "regime_type": "parliamentary_republic", "ruling_party": "Smer–Hlas Coalition", "leader": "Robert Fico", "area_km2": 49035, "pop_m": 5.4, "gdp_usd_b": 141.0, "alliances": ["NATO", "EU", "Eurozone"], "rivals": [], "active_wars": [], "tier": "europe_eurasia" },
    "ITA": { "name": "Italy", "regime_type": "parliamentary_republic", "ruling_party": "Brothers of Italy (FdI) Coalition", "leader": "Giorgia Meloni", "area_km2": 301340, "pop_m": 58.9, "gdp_usd_b": 2380.0, "alliances": ["NATO", "EU", "G7", "EUNAVFOR ASPIDES"], "rivals": [], "active_wars": [], "tier": "europe_eurasia" },
    "ESP": { "name": "Spain", "regime_type": "constitutional_monarchy", "ruling_party": "PSOE Coalition", "leader": "Pedro Sánchez", "area_km2": 505990, "pop_m": 48.8, "gdp_usd_b": 1730.0, "alliances": ["NATO", "EU", "Eurozone"], "rivals": [], "active_wars": [], "tier": "europe_eurasia" },
    "PRT": { "name": "Portugal", "regime_type": "parliamentary_republic", "ruling_party": "AD Coalition", "leader": "Luís Montenegro", "area_km2": 92226, "pop_m": 10.6, "gdp_usd_b": 308.0, "alliances": ["NATO", "EU", "Eurozone"], "rivals": [], "active_wars": [], "tier": "europe_eurasia" },
    "FRA": { "name": "France", "regime_type": "presidential_republic", "ruling_party": "Ensemble / Presidential Republic", "leader": "Emmanuel Macron", "area_km2": 551695, "pop_m": 68.4, "gdp_usd_b": 3170.0, "alliances": ["NATO", "EU", "G7", "UNSC P5", "EUNAVFOR ASPIDES"], "rivals": [], "active_wars": [], "tier": "europe_eurasia" },
    "LTU": { "name": "Lithuania", "regime_type": "parliamentary_republic", "ruling_party": "Parliamentary Coalition", "leader": "Gitanas Nausėda", "area_km2": 65300, "pop_m": 2.9, "gdp_usd_b": 84.8, "alliances": ["NATO", "EU", "Eurozone", "Baltic Defense"], "rivals": ["RUS", "BLR"], "active_wars": [], "tier": "europe_eurasia" },
    "EST": { "name": "Estonia", "regime_type": "parliamentary_republic", "ruling_party": "Reform Party Coalition", "leader": "Kristen Michal", "area_km2": 45339, "pop_m": 1.37, "gdp_usd_b": 43.1, "alliances": ["NATO", "EU", "Eurozone", "Baltic Defense"], "rivals": ["RUS"], "active_wars": [], "tier": "europe_eurasia" },
    "LVA": { "name": "Latvia", "regime_type": "parliamentary_republic", "ruling_party": "New Unity Coalition", "leader": "Evika Siliņa", "area_km2": 64589, "pop_m": 1.87, "gdp_usd_b": 45.5, "alliances": ["NATO", "EU", "Eurozone", "Baltic Defense"], "rivals": ["RUS", "BLR"], "active_wars": [], "tier": "europe_eurasia" }
}


def main():
    d = json.loads(PATH.read_text(encoding="utf-8"))
    existing_wars = {w["id"] for w in d.get("active_wars", [])}
    for w in NEW_WARS:
        if w["id"] not in existing_wars:
            d["active_wars"].append(w)
    d["countries"].update(NEW_COUNTRIES)
    PATH.write_text(json.dumps(d, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Updated {PATH}: {len(d['countries'])} countries, {len(d['active_wars'])} active wars")


if __name__ == "__main__":
    main()
