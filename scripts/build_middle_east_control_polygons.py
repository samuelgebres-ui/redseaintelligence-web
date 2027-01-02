#!/usr/bin/env python3
"""Offline 2 Jan 2027 assessment. Geometry provenance in prepare_middle_east_boundaries.
Control means broad administration. No field perimeter or casualty inference.
"""
import gzip
import json
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'data/v1/geo/middle-east-control-defacto.geojson'
SOURCES = {
    'EUAA Sweida': 'https://euaa.europa.eu/syria-security-situation/2132-territorial-control-and-main-armed-actors/',
    'UK Syria': 'https://www.gov.uk/government/publications/syria-country-policy-and-information-notes/country-policy-and-information-note-religious-minorities-excluding-alawites-syria-december-2026-accessible',
    'EUAA Hasaka': 'https://www.euaa.europa.eu/syria-security-situation/272-territorial-control-and-main-armed-actors/',
    'CTP Artesh': 'https://www.criticalthreats.org/analysis/order-of-battle-of-the-iranian-artesh-ground-forces',
    'EUAA Syria': 'https://www.euaa.europa.eu/country-guidance-syria-2026/1-recent-developments-syria/',
    'UN Syria': 'https://digitallibrary.un.org/record/4130028/files/S_PV.10225-EN.pdf',
    'EUAA Iraq': 'https://www.ecoi.net/en/file/local/2147228/2026_11_EUAA_COI_Report_Iraq_Security_Situation.pdf',
    'UK Home Office': 'https://www.gov.uk/government/publications/iraq-country-policy-and-information-notes/country-policy-and-information-note-actors-of-protection-iraq-september-2025-accessible',
    'EUAA Afghanistan': 'https://www.euaa.europa.eu/sites/default/files/publications/2026-06/2026_Country_Guidance_Afghanistan.pdf',
    'UNAMA': 'https://unama.unmissions.org/sites/default/files/2026-06/s_2026_431.pdf',
    'CENTCOM': 'https://www.centcom.mil/MEDIA/PUBLIC-RELEASES/Article/4404940/us-forces-depart-base-in-syria-during-orderly-transition/',
    'IranWire': 'https://iranwire.com/en/features/65962-the-irgc-provincial-corps/',
    'RSI OSINT': 'osint-pockets-45.geojson',
    'RSI strike ledger': '../live/kinetic-events-90d.geojson',
    'PA Ministry of Planning': 'https://services.arcgis.com/PreAgUje3h7wiyyM/arcgis/rest/services/Oslo_Areas/FeatureServer/0',
}
# Frozen event IDs, not a spatial join to the rolling feed. Exclude launches,
# interceptions and the unnamed remainder of the 27-province aggregate.
STRIKES = {
    'Tehran': 'TEHRAN-MEHRABAD', 'Razavi Khorasan': 'MASHHAD-STRIKE',
    'Isfahan': 'ISFAHAN-NATANZ', 'Fars': 'SHIRAZ-AIRPORT', 'Bushehr': 'BUSHEHR-STRIKE',
    'East Azerbaijan': 'TABRIZ-AD', 'Khuzestan': 'AHVAZ-STRIKE',
    'Kermanshah': 'KERMANSHAH-STRIKE', 'Alborz': 'KARAJ-BIDGANEH', 'Qazvin': 'KARAJ-BIDGANEH',
}
# CTP provincial crosswalk. Regional oversight is not exclusive territorial control.
ARTESH = {
    'Northwest': ('Ardabil', 'East Azerbaijan', 'Qazvin', 'Hamadan', 'West Azerbaijan', 'Zanjan'),
    'West': ('Ilam', 'Kermanshah', 'Kurdistan'),
    'Southwest': ('Khuzestan', 'Lorestan'),
    'Northeast': ('Golestan', 'Razavi Khorasan', 'Mazandaran', 'North Khorasan', 'Semnan', 'South Khorasan'),
    'Southeast': ('Hormozgan', 'Kerman', 'Sistan and Baluchestan'),
    'Southeast (partial)': ('Yazd',),
}
CORPS = {
    'Alborz': 'Imam Hassan Mujtaba', 'Ardabil': 'Hazrat Abbas', 'Bushehr': 'Imam Sadeq',
    'Chaharmahal and Bakhtiari': 'Qamar Bani-Hashem', 'East Azerbaijan': 'Ashura',
    'Fars': 'Fajr', 'Gilan': 'Quds', 'Golestan': 'Neinava', 'Hamadan': 'Ansar-al-Hossein',
    'Hormozgan': 'Imam Sajad', 'Ilam': 'Amir-al-Momenin', 'Isfahan': 'Saheb-al-Zaman',
    'Kerman': 'Sar-Allah', 'Kermanshah': 'Nabi Akram', 'Khuzestan': 'Valiasr',
    'Kohgiluyeh and Boyer-Ahmad': 'Fath', 'Kurdistan': 'Beit-al-Moqadas',
    'Lorestan': 'Abulfazl', 'Markazi': 'Ruhollah', 'Mazandaran': 'Karbala',
    'North Khorasan': 'Javad-al-Aeme', 'Qazvin': 'Saheb-al-Amr', 'Qom': 'Ali-ebn-Abitaleb',
    'Razavi Khorasan': 'Imam Reza', 'Semnan': 'Qaem', 'South Khorasan': 'Ansar-al-Reza',
    'Tehran': 'Seyyed al-Shohada / Mohammad Rasulullah', 'Yazd': 'Al-Qadir',
    'Zanjan': 'Ansar-al-Mahdi',
}


def assess(iso, province, district, name):
    def control(label, color, sources):
        return dict(kind='control', actor_label=label, color=color, source=sources,
                    grade='B', corroboration_status='verified_multi_source')

    def reference(label, source='OCHA COD-AB'):
        return dict(kind='reference', actor_label=label, source=source, color='#94A3B8')

    def claim(label, source='RSI OSINT'):
        return dict(kind='claim', actor_label=label, source=source, grade='C',
                    color='#F59E0B', corroboration_status='attributed_osint')

    if iso == 'SYR':
        if name == 'Sabe Byar':
            return reference('Al-Tanf vicinity · former US 55 km zone, US departure Feb 2026. District only.', 'CENTCOM')
        if province == 'Aleppo' and district in ('Afrin', "A'zaz", 'Jarablus', 'Al Bab'):
            return claim('Northern Aleppo · Turkish-backed SNA legacy footprint')
        if province == 'Al-Hasakeh' and name in ('Quamishli', 'Al-Malikeyyeh', 'Al-Hasakeh', 'Amuda', 'Qahtaniyyeh'):
            return claim('Northeast · SDF / Autonomous Administration integration watch', 'EUAA Hasaka / RSI OSINT')
        if province == 'As-Sweida':
            if name in ('As-Sweida', 'Shahba', 'Salkhad'):
                return control('Suwayda · Druze local forces', '#0D9488', 'EUAA Sweida / UK Syria')
            return reference('Mixed administration · Suwayda')
        if province in ('Damascus', 'Idleb', 'Hama', 'Tartous', 'Lattakia', 'Homs'):
            return control('Transitional government · former HTS leadership', '#4BB7D2', 'EUAA Syria / UN Syria')
    if iso == 'IRQ':
        sources = 'EUAA Iraq / UK Home Office'
        if province == 'Kirkuk' or name in ('Sinjar', 'Telafar', 'Al-Mosul'):
            return claim('Kirkuk / Nineveh disputed belt · PMF activity')
        if name in ('Makhmour', 'Khanaqin', 'Kifri', 'Tooz Khurmato') or province == 'Ninewa':
            return reference('Disputed boundary review')
        if province in ('Erbil', 'Duhok'):
            return control('KRG · KDP sphere', '#60A5FA', sources)
        if province == 'Al-Sulaymaniyah':
            return control('KRG · PUK sphere', '#34D399', sources)
        return control('Federal Iraq · ISF', '#A78BFA', sources)
    if iso == 'LBN':
        if province in ('Bekaa', 'Baalbek-El Hermel', 'South', 'El Nabatieh'):
            return claim('LAF / Hezbollah · Bekaa and southern Litani activity watch')
        return reference('Lebanon · LAF national jurisdiction')
    if iso == 'ISR' and name == 'Northern':
        return claim('IDF northern border watch · district only, no buffer perimeter')
    if iso == 'PSE':
        if province == 'West Bank':
            return reference('Oslo designation · 2004, no current control inference', 'PA Ministry of Planning')
        return reference('Gaza Strip · governorate')
    if iso == 'IRN':
        region = next((r for r, provinces in ARTESH.items() if name in provinces), None)
        label = 'Artesh · ' + (region + ' regional command' if region else 'no regional assignment in source')
        if name in CORPS:
            label += ' · IRGC ' + CORPS[name] + ' Corps'
        result = claim(label, 'IranWire / CTP Artesh')
        if name in STRIKES:
            result['strike_event'] = 'ME27-IRN-' + STRIKES[name]
        return result
    if iso == 'PAK':
        if 'Waziristan' in name or name == 'Bajaur':
            return claim('TTP activity · frontier belt')
        if name in ('Gwadar', 'Kech', 'Quetta', 'Panjgur'):
            return claim('BLA activity watch · Balochistan')
    if iso == 'AFG':
        return control('IEA / Taliban provincial administration', '#14B8A6', 'EUAA Afghanistan / UNAMA')
    return reference('Administrative boundary')


def build():
    features = []
    with gzip.open(HERE / 'geo/middle-east-boundaries.json.gz') as stream:
        rows = json.load(stream)
    for iso, code, province, district, name, geom in rows:
        if province in ("Latrun No Man's Land", 'Jammu and Kashmir', 'Siachen Glacier'):
            continue
        assessment = assess(iso, province, district, name)
        props = dict(country_iso=iso, name=name, province=province, pcode=code,
                     admin_level=code.count('.') or 'Oslo', counts_in_totals=False, **assessment)
        if iso == 'AFG' and name in ('Nangarhar', 'Kunar', 'Kabul'):
            props['activity'] = dict(kind='claim', grade='C', actor_label='ISKP activity',
                                     source='RSI OSINT', counts_in_totals=False,
                                     corroboration_status='attributed_osint', color='#F59E0B')
        features.append(dict(type='Feature', properties=props, geometry=geom))
    counts = Counter(f['properties']['country_iso'] for f in features)
    obj = dict(type='FeatureCollection', as_of='2027-01-02', sources=SOURCES,
               boundaries='OCHA COD-AB CC BY-IGO https://data.humdata.org/dataset/cod-ab-{lowercase iso}, simplified. West Bank PA MoP 2004.',
               features=features)
    if len(features) != 641 or sum('strike_event' in f['properties'] for f in features) != len(STRIKES):
        raise ValueError('Reconcile updated boundaries with the assessment before publishing')
    raw = json.dumps(obj, ensure_ascii=False, separators=(',', ':')).encode()
    if len(raw) > 2500000 or len({f['properties']['pcode'] for f in features}) != len(features):
        raise ValueError('Size or unique boundary ID check failed')
    OUT.write_bytes(raw)
    print(counts, len(raw), 'bytes')


if __name__ == '__main__':
    build()
