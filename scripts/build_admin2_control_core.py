#!/usr/bin/env python3
"""Dated Admin-2 crosswalk. OCHA supplies geometry only, never a control judgment."""
import json
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path
from sync_frontlines_et import geometry

GEO = Path(__file__).resolve().parents[1] / 'data/v1/geo'
COUNTS = {'SDN':188, 'SSD':78, 'SOM':91, 'YEM':335}
ACTORS = {
    'SAF':('Sudanese Armed Forces','#F5D65C'),
    'RSF':('Rapid Support Forces','#F22C99'),
    'SPLM-N-HILU':('SPLM-N · Al-Hilu','#31F2B2'),
    'SPLM-N-AGAR':('SPLM-N · Agar','#3151F2'),
    'DJF':('Darfur Joint Force with SAF','#C0F22C'),
    'SLM-AW':('Sudan Liberation Movement · Abdel Wahid faction','#818CF8'),
    'SSPDF':('South Sudan People’s Defence Forces','#F05CF5'),
    'SPLM-IO':('SPLM/A in Opposition','#F29F2C'),
    'WHITE-ARMY':('White Army','#E2F231'),
    'SNA-FGS':('Federal government and aligned forces','#F5F55C'),
    'SOMALILAND':('Somaliland administration','#C02CF2'),
    'PUNTLAND':('Puntland administration','#2CF27E'),
    'SSC-KHATUMO':('SSC-Khatumo / North East State','#FB923C'),
    'JUBALAND':('Jubaland administration','#2CF2D1'),
    'SOUTHWEST':('South West administration','#2CF28F'),
    'GALMUDUG':('Galmudug administration','#3665F2'),
    'HIRSHABELLE':('Hirshabelle administration','#45F236'),
    'AL-SHABAAB':('Al-Shabaab','#5D2CF2'),
    'ISIS-SOMALIA':('Islamic State in Somalia','#F23181'),
    'ANSAR-ALLAH':('Ansar Allah (Houthis)','#F22C9F'),
    'PLC':('Internationally recognised government / PLC-aligned forces','#5CF55C'),
    'STC':('Southern Transitional Council','#2CF2C0'),
    'NATIONAL-RESISTANCE':('National Resistance Forces','#D1F22C'),
    'GIANTS-BRIGADES':('Giants Brigades','#36F284'),
    'AQAP':('Al-Qaeda in the Arabian Peninsula','#F25D2C'),
    'CONTESTED':('Mixed or contested control','#F59E0B'),
}
# Dates represent the assessment period, not a capture date or a live observation.
REF = {
 'bay':('AP · Baidoa','https://apnews.com/article/e8202cde70e97b2a58018542e0bf54c0'),
 'jilib':('Garowe Online · Jilib','https://www.garoweonline.com/en/news/somalia/somali-army-with-foreign-forces-strike-al-shabaab-headquarters-destroys-bases'),
 'khartoum':('EUAA · Khartoum','https://www.euaa.europa.eu/coi/21-khartoum/211-actors-involved-and-territorial-control/'),
 'north':('EUAA · North Kordofan','https://dip-aws.euaa.europa.eu/coi/27-north-kordofan/271-actors-involved-and-territorial-control'),
 'coast':('Al Majalla · West coast, September','https://en.majalla.com/node/333085/politics/houthis-seek-expansion-after-reaching-bab-al-mandab'),
 'hays':('Anadolu · Hays and Al Khawkhah','https://www.aa.com.tr/en/middle-east/from-al-hudaydah-to-mocha-rapid-developments-reshape-yemen-s-military-map/4053121'),
 'mokha':('Al Jazeera · October map','https://www.aljazeera.com/news/2026/10/8/yemens-government-needs-tribes-to-defeat-the-houthis-will-they-join'),
 'island':('Political Geography Now · Socotra','https://www.polgeonow.com/2026/02/who-controls-socotra-now-current-situation-uae-separatism.html'),
 'sudan':('IAW · November control overview','https://www.iawatch.org/briefs/IAW-Policy-Brief-01-Sudan-Third-Phase.pdf#page=2'),
 'uk':('UK Home Office · Sudan security','https://www.gov.uk/government/publications/sudan-country-policy-and-information-notes/country-policy-and-information-note-security-situation-sudan-july-2026-accessible'),
 'darfur':('EUAA · North Darfur','https://www.ecoi.net/en/file/local/2146164/2026_10_EUAA_COI_Report_Sudan_Security_Situation.pdf#page=66'),
 'tine':('Sudan Tribune · Tine','https://sudantribune.com/article/310954'),
 'nuba':('EUAA · South Kordofan','https://www.euaa.europa.eu/coi/28-south-kordofan/281-actors-involved-and-territorial-control/'),
 'heiban':('Darfur24 · Heiban','https://darfur24.com/en/2026/09/10/authorities-contain-deadly-clashes-in-heiban/'),
 'blue':('EUAA · Blue Nile','https://www.euaa.europa.eu/coi/213-blue-nile/2131-actors-involved-and-territorial-control/'),
 'kurmuk':('Sudan Tribune · Kurmuk','https://sudantribune.com/article/317352'),
 'ssd':('Al Jazeera · South Sudan control map','https://www.aljazeera.com/news/2026/7/9/in-maps-and-charts-south-sudans-15-years-of-independence'),
 'panyijiar':('Radio Tamazuj · Panyijiar','https://www.radiotamazuj.org/en/news/article/health-services-suspended-in-panyijiar-county'),
 'akobo':('Radio Tamazuj · Akobo County','https://www.radiotamazuj.org/en/news/article/no-plan-for-elections-in-opposition-held-akobo'),
 'akobo2':('Sudans Post · Akobo','https://www.sudanspost.com/spla-io-regains-control-of-akobo-sudans-post-geolocation-shows/'),
 'som':('EUAA · Somalia, map 3','https://www.euaa.europa.eu/sites/default/files/publications/2026-05/2026_05_EUAA_COI_Report_Somalia_Security_Situation.pdf#page=21'),
 'bari':('EUAA · Bari','https://www.euaa.europa.eu/somalia-security-situation/262-bari'),
 'yemen':('FEWS NET · Yemen, 16 November','https://fews.net/sites/default/files/2026-11/20261101-FEWS-NET-FAOB-Presentation.pdf#page=14'),
 'aj':('Al Jazeera · Yemen control maps','https://www.aljazeera.com/news/2026/10/20/yemen-maps-show-10-years-of-changing-control'),
 'parl':('House of Commons Library · Yemen','https://commonslibrary.parliament.uk/research-briefings/CBP-10427/'),
 'taiz':('Al Jazeera · Taiz','https://www.aljazeera.com/news/2026/12/12/houthis-cut-taiz-communications-whats-happening-in-yemens-besieged-city'),
}


def assessments(rows):
    # Thematic estimates only. A map interpretation is never promoted by the
    # number of citations. Corroboration requires an explicit reviewed exception.
    by_parent, by_name = defaultdict(list), defaultdict(list)
    for p in rows:
        by_parent[p['iso'],p['parent']].append(p['pcode'])
        by_name[p['iso'],p['name']].append(p['pcode'])
    out = {}

    def put(actor, names, refs='', note='', verified=False, day=None, regional=False):
        keys = (refs or base).split()
        if verified and (regional or len({REF[k][1].split("/")[2] for k in keys}) < 2 or not note):
            raise ValueError('Corroboration requires locality evidence')
        if verified and len(names.split('|')) != 1:
            raise ValueError('Review each corroborated locality separately')
        for name in names.split('|'):
            codes = (by_parent if regional else by_name)[iso,name]
            if not codes or (not regional and len(codes)!=1):
                raise ValueError((iso,name,codes))
            for code in codes:
                label,color = ACTORS[actor]
                out[code] = dict(actor_code=actor, actor_label=label, color=color,
                    assessment_scope='regional estimate' if regional else ('named locality' if note else 'map estimate'),
                    source_type='locality assessment' if verified else ('regional map' if regional or not note else 'public reporting'),
                    corroboration_status='verified_multi_source' if verified else 'attributed_osint',
                    as_of_utc=date.fromisoformat(day or when).isoformat()+'T00:00:00Z',
                    source=' · '.join(REF[k][0] for k in keys), source_urls=[REF[k][1] for k in keys],
                    assessment_note=note or 'Approximate predominant authority from a regional map. Local exceptions possible.',
                    counts_in_totals=False)

    def regions(actor, names):
        put(actor,names,regional=True)

    iso,when,base='SDN','2026-11-01','sudan'
    regions('SAF','Khartoum|Aj Jazirah|Gedaref|Red Sea|Kassala|River Nile|Sennar|White Nile|Northern')
    regions('RSF','South Darfur|East Darfur|Central Darfur|North Darfur|West Darfur|West Kordofan')
    for city in ('Khartoum','Bahri','Um Durman'):
        put('SAF',city,'sudan khartoum uk','Greater Khartoum urban control. Coverage outside the urban centre is uncertain.',True)
    put('RSF','Al Fasher','sudan darfur','RSF control of El Fasher and surrounding areas. The city changed hands in October 2025.',True)
    put('DJF','At Tina','darfur tine','Joint Force and SAF position at the border town. Outlying areas uncertain.',day='2026-07-31')
    put('SLM-AW','Tawila|Gharb Jabal Marrah|Shamal Jabal Marrah|Wasat Jabal Marrah','sudan darfur')
    put('CONTESTED','Halfa','uk','Border area with uncertain control.')
    put('CONTESTED','Kulbus|Kernoi|Um Baru','sudan darfur','Border areas with divided or uncertain control.')
    put('SAF','Um Rawaba','north','Reported town control. Outlying areas may differ.')
    put('SAF','Abu Jubayhah|Talawdi|Al Leri|Ar Rashad','nuba')
    put('SAF','Ed Damazine|Ar Rusayris|Wad Al Mahi','blue')
    put('RSF','Soudari|Gharb Bara|Bara|Gebrat Al Sheikh','north sudan')
    put('CONTESTED','Sheikan','north sudan','El Obeid and surrounding rural areas have different control patterns.')
    put('CONTESTED','Kadugli|Dilling|Al Quoz|Habila - SK','nuba sudan','Divided control. A garrison or town does not establish control of the surrounding district.')
    put('SPLM-N-HILU','Heiban','heiban nuba','SPLM-N administration reported in Heiban and the Nuba Mountains.',day='2026-10-01')
    put('CONTESTED','Al Kurmuk','blue kurmuk','Reports distinguish the border town from SPLM-N–Al-Hilu positions elsewhere in the locality.')
    for name in ('Abyei',"Hala'ib"):
        out.pop(by_name[iso,name][0],None)

    iso,when,base='SSD','2026-07-09','ssd'
    regions('SSPDF','Northern Bahr el Ghazal|Western Bahr el Ghazal|Warrap|Lakes|Eastern Equatoria')
    put('SSPDF','Juba|Terekeka|Bor South|Twic East|Duk|Pibor|Pochalla|Malakal|Renk|Melut|Maban|Rubkona|Pariang|Mayom|Abiemnhom|Yambio|Maridi|Ibba|Ezo|Nzara|Mvolo|Mundri East')
    put('SPLM-IO','Fangak|Nyirol|Uror|Longochuk|Leer|Mayendit|Koch|Tambura|Nagero')
    put('CONTESTED','Raja|Ulang|Luakpiny/Nasir','ssd','Mixed territorial influence. Activity by armed groups is insufficient to assign exclusive county control.')
    put('SPLM-IO','Panyijiar','panyijiar ssd','Predominantly opposition-controlled county per local reporting and regional mapping.',True)
    put('SPLM-IO','Akobo','akobo akobo2','Opposition control reported after the March change of hands.',True,'2026-11-30')
    put('CONTESTED','Ayod|Canal/Pigi|Maiwut|Morobo|Kajo-keji|Yei|Lainya|Mundri West','ssd','Mixed authority or armed group presence. County-wide control unresolved.')

    iso,when,base='SOM','2026-03-31','som'
    regions('SOMALILAND','Awdal|Woqooyi Galbeed|Togdheer')
    regions('PUNTLAND','Bari|Nugaal')
    regions('SNA-FGS','Banadir')
    regions('AL-SHABAAB','Middle Juba')
    put('SOMALILAND','Caynabo|Ceel Afweyn')
    put('SSC-KHATUMO','Laas Caanood|Taleex|Xudun|Buuhoodle')
    put('CONTESTED','Ceerigaabo|Laasqoray|Gaalkacyo|Bulo Burto|Cadale|Jalalaqsi|Buur Hakaba|Diinsoor|Afmadow|Badhaadhe')
    put('PUNTLAND','Galdogob|Jariiban')
    put('PUNTLAND','Qandala|Iskushuban|Bossaso','som bari','Puntland administration. ISIS-Somalia activity in the mountains does not establish district control.')
    put('GALMUDUG','Dhuusamarreeb|Cabudwaaq|Cadaado|Hobyo')
    put('HIRSHABELLE','Jowhar|Balcad|Belet Weyne')
    put('AL-SHABAAB','Ceel Buur|Adan Yabaal|Tayeeglow|Rab Dhuure|Jamaame|Sablaale|Kurtunwaarey','som','Reported territorial influence or district centre control. Boundaries do not trace the extent of control.')
    put('JUBALAND','Kismaayo|Doolow')
    put('SNA-FGS','Afgooye|Marka|Baraawe|Qoryooley|Wanla Weyn|Garbahaarey|Belet Xaawo')
    put('SOUTHWEST','Baydhaba','bay','Fighters aligned with the former South West president reportedly held Baidoa city. No district-wide claim.',day='2026-12-13')
    put('AL-SHABAAB','Jilib','som jilib','Al-Shabaab administrative centre in Jilib. Rural perimeter not independently established.',True)
    put('SOUTHWEST','Xudur|Waajid|Ceel Barde','som','South West administrative area with federal-aligned centres and disputed rural access.')
    out.pop(by_name[iso,'Unspecified'][0],None)

    iso,when,base='YEM','2026-11-16','yemen'
    regions('ANSAR-ALLAH',"Sa'dah|Amran|Sana'a|Sana'a City|Al Mahwit|Raymah|Hajjah|Ibb|Dhamar|Al Bayda|Al Hodeidah|Al Jawf")
    regions('PLC','Abyan|Shabwah|Hadramawt|Al Maharah|Lahj')
    put('PLC','Aden','yemen parl','Government control of Aden after January 2026. Former STC influence does not establish continuing control.',regional=True)
    put('CONTESTED','Socotra','aj island','Local authority uncertain following the UAE withdrawal. No exclusive STC assignment.',regional=True)
    put('ANSAR-ALLAH',"Sana'a City",'yemen taiz','City-level reporting. Control of individual districts has not been established independently.',day='2026-12-12',regional=True)
    for district in ('Hays','Al Khukhah'):
        put('ANSAR-ALLAH',district,'coast hays yemen','September change of control reported on the west coast. The outline is administrative.',True)
    put('ANSAR-ALLAH','Al Makha','coast mokha yemen','Control of Mokha city following September advances. The previous National Resistance presence does not establish continuing control.',True)
    put('ANSAR-ALLAH','Dhubab','coast yemen','Coastal advance reported in September. Extent inland uncertain.')
    put('PLC',"Ma'rib City|Ma'rib|Raghwan|Ash Shu'ayb|Al Hasayn|Ad Dali'|Jahaf|Al Azariq")
    put('ANSAR-ALLAH',"Mahliyah|Rahabah|Al Abdiyah|Al Jubah|Bidbadah|Harib Al Qaramish|Majzar|Jabal Murad|Juban|Damt|Mawiyah|Shar'ab As Salam|Shar'ab Ar Rawnah|At Ta'iziyah|Dimnat Khadir")
    put('CONTESTED',"Khab wa Ash Sha'f|Al Hazm|Madghal Al Jid'an|Sirwah|Harib|Qa'tabah|Al Husha|At Tuhayta|Al Qubaytah|Maqbanah")
    put('CONTESTED','Al Mudhaffar|Al Qahirah|Salah','yemen taiz','Taiz city under siege. Government-held urban areas and surrounding front lines are distinct.',day='2026-12-12')
    return out


def build():
    catalog=json.loads((GEO/'priority-subunits.geojson').read_text())
    features=[f for f in catalog['features'] if f['properties']['iso'] in COUNTS]
    rows=[f['properties'] for f in features]
    if Counter(p['iso'] for p in rows)!=COUNTS or len({p['pcode'] for p in rows})!=len(rows):
        raise ValueError('Unexpected Admin-2 roster')
    claims=assessments(rows)
    totals=defaultdict(Counter)
    for f,p in zip(features,rows):
        iso=p.pop('iso')
        shape,area=geometry(f['geometry'])
        f['geometry']=shape
        p.update(country_iso=iso,area_km2=area,actor_code=None,actor_label=None,color=None,
                 corroboration_status='unassessed',as_of_utc=None,source_type='boundary only',
                 source='OCHA COD-AB',counts_in_totals=False)
        p.update(claims.get(p['pcode'],{}))
        if iso=='SOM':
            p['administration_note']='Subnational reference within Somalia (SOM). No sovereign status inferred.'
        totals[iso][p['actor_code'] or 'UNASSESSED']+=1
    result=dict(type='FeatureCollection',features=features,license=catalog['license'],
                boundaries={iso:catalog['sources'][iso] for iso in COUNTS},
                methodology='Dated district reference. Estimates do not establish exclusive control. OCHA geometry rounded to four decimals. Areas are approximate.')
    target=GEO/'core-control-admin2.geojson'
    target.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
    for iso in COUNTS:
        print(iso,dict(totals[iso]))
    print(target.stat().st_size,'bytes')


if __name__=='__main__':
    build()
