#!/usr/bin/env python3
"""Monthly GED/Candidate build. Offline input: data/prefetch/ucdp/{*.csv,*.json,*.zip}.
Rollups count unique event starts. The map is a size-limited, stratified subset.
"""
import csv, io, json, os, re, sys, zipfile
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'data/v1/events'
CACHE = ROOT/'data/prefetch/ucdp'
EVENTS, TOTALS = OUT/'ucdp-43-events.geojson', OUT/'ucdp-43-rollups.json'
BASE = 'https://ucdp.uu.se/downloads/'
SOURCE = 'Uppsala Conflict Data Program [UCDP] GED'
GW = dict(v.split(':') for v in """
651:EGY 625:SDN 531:ERI 522:DJI 520:SOM 678:YEM 670:SAU 530:ETH 626:SSD
501:KEN 500:UGA 490:COD 517:RWA 516:BDI 510:TZA 483:TCD 482:CAF 620:LBY
615:DZA 616:TUN 600:MAR 435:MRT 432:MLI 436:NER 439:BFA 475:NGA 461:TGO 434:BEN 660:LBN
652:SYR 663:JOR 666:ISR 696:ARE 698:OMN 694:QAT 692:BHR 690:KWT 640:TUR
630:IRN 645:IRQ 770:PAK 700:AFG 373:AZE 371:ARM""".split())
SCOPE = sorted(set(GW.values()) | {'PSE'})
csv.field_size_limit(1 << 24)
def packed(x):
    return json.dumps(x,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()

def inputs():
    # The series is published as an annual file, then cumulative/monthly CSVs.
    local = sorted(p for p in CACHE.glob('*') if p.suffix.lower() in ('.zip','.csv','.json'))
    if not local and os.getenv('UCDP_PREFETCH'):
        local=sorted(p for p in Path(os.environ['UCDP_PREFETCH']).glob('*') if p.suffix.lower() in ('.zip','.csv','.json'))
    def provisional(p):
        return bool(re.search(r'candidate|ged.?event.?v?\d{2}[._]0',p.name,re.I))
    for p in local:
        yield p.name,p
    files=[] if any(not provisional(p) for p in local) else ['ged/ged261-csv.zip']
    if not any(provisional(p) for p in local):
        files.extend(['candidateged/GEDEvent_v26_01_26_09.csv','candidateged/GEDEvent_v26_0_10.csv'])
    # Add released candidate months via the official filenames without parsing HTML.
    now=date.today()
    release_month=(now.year-2026)*12+now.month-2
    extra=[] if local else [f'GEDEvent_v{26+(i-1)//12}_0_{(i-1)%12+1}.csv' for i in range(11,release_month+1)]
    for name in dict.fromkeys(extra+os.getenv('UCDP_EXTRA_CSV','').split()):
        if not re.fullmatch(r'GEDEvent_v[0-9_]+\.csv',name):raise ValueError('Invalid candidate filename')
        files.append('candidateged/'+name)
    for filename in files:
        if os.environ.get('RSI_OFFLINE'):raise OSError('offline')
        with urlopen(BASE+filename,timeout=45) as res:
            yield filename,io.BytesIO(res.read())

def rows(name,stream):
    if name.lower().endswith('.zip'):
        with zipfile.ZipFile(stream) as z:
            for part in z.namelist():
                if part.lower().endswith(('.csv','.json')) and not part.startswith('__'):
                    with z.open(part) as src:yield from rows(part,src)
        return
    with (stream.open('r',encoding='utf-8-sig',newline='') if isinstance(stream,Path)
          else io.TextIOWrapper(stream,encoding='utf-8-sig',newline='')) as f:
        if name.lower().endswith('.json'):
            obj=json.load(f)
            yield from obj if isinstance(obj,list) else obj['Result']
        else:
            reader=csv.reader(f)
            fields=next(reader)
            year=fields.index('year')
            for row in reader:
                if row and row[year]>='2015':yield dict(zip(fields,row))

# No free-text bylines, identifying narratives, social accounts or unsafe dispatches.
OFFICES = set('Reuters|Reuters News|Associated Press|Agence France Presse|BBC Monitoring News Alert|BBC News|SATP|SOHR|CIMP|Wafa|AFP|Anadolu Agency|Al Jazeera|UN News|Sudan Tribune|The EastAfrican|Dawn|Xinhua|Africanews|The New Arab|Radio Dabanga|Daily Monitor|Shabelle Media Network|Al Arabiya|ACLED|OCHA'.split('|'))
HEADLINE = set("""
a across afghan afghanistan africa after against air airstrike airstrikes allied ambush amid an and
arabia are area armed army artillery as assault at attack attacked attacks authorities baghdad bank blast
bodies body boko bomb bomber bombing border boy burkina by capital chad child children city civil
civilians claims clash clashes confirms conflict congo corrected damascus darfur day days dead death
deaths defence defense democratic domestic dozens drc drone drones during east eastern eight ethiopia
ethiopian explosive faso fighting fire five for force forces four from gaza girl grenade gunfight gunfire
gunmen hamas haram health helicopter hezbollah highway hospital hospitals houthi houthis hundreds idlib
in incidents including injured injures insurgents iran iranian iraq iraqi is israel israeli its khartoum
kill killed kills kivu landmine leader least lebanese lebanon local mali medical medics members men
militant militants military mine ministry missile missiles missing mogadishu more mortar near new news
niger nigeria nigerian nine north northeast northern northwest occupied of officers official officials
oman on operation others over pakistan pakistani palestinian palestinians people persons police province
rafah raid raids rebel rebels refugee region reported reports republic rescue rescuers reuters roadside
said saudi say says security seven several shell shelling shot since six slay soldiers somali somalia
south southern strike strikes strip sudan sudanese suicide suspect suspected syria syrian syrians taliban
tanks targeted targets ten territory terrorist terrorists than the three to toll town troops turkey
turkish two un unidentified update us usa victims village violence weapons west western women wound
wounded wounds yemen yemeni
""".split())
def citation(r):
    for outlet,d,h in zip(*(str(r.get('source_'+k) or '').split(';') for k in ('office','date','headline'))):
        if outlet.strip() not in OFFICES:continue
        ref=outlet.strip()+(' · '+d if re.fullmatch(r'\d{4}-\d\d-\d\d',d) else '')
        words=re.findall(r'[a-z]+',h.lower())
        if 3<=len(words) and len(h)<=77 and re.fullmatch(r'[a-zA-Z0-9 ,.:–-]+',h) and set(words)<=HEADLINE:
            return ref+' · '+h.strip()
        return ref
    ymd=str(r.get('source_date') or '').split(';')[0]
    return ('Article · '+ymd+' · ' if re.fullmatch(r'\d{4}-\d\d-\d\d',ymd) else '')+'UCDP #'+str(r['id'])

def label(value):
    v=' '.join(str(value or '').split())
    if re.search(r'[@<>]|\b(?:Inc\.|Corp\.|LLC\b|Minneapolis|Mr\.|Dr\.|Ms\.|President\b|General\b|Colonel\b)',v,re.I):return ''
    return v if len(v)<98 else ''

def dyad(r):
    # Keep group and country names only. Personal or unreviewed labels resolve by UCDP ID.
    name=label(r.get('dyad_name'))
    aliases={'Civilians','Hamas','Hezbollah','Taliban','Fano','Al-Shabaab','al-Shabaab','Forces of the Presidential Leadership Council','Boko Haram','Islamic State','Al-Qaida','Ansar Allah','Fulani','Hutu','Tutsi','Nuer','Dinka','Baloch','Wazalendo','Amhara','Oromo'}
    if name and 'XXX' not in name and all(a in aliases or a.startswith('Government of ') or re.fullmatch(r'(?!XXX)[A-Z0-9/-]+',a)
                    for side in name.split(' - ') for a in side.split(', ')):
        return name
    return 'UCDP dyad '+str(r['dyad_new_id']) if r.get('dyad_new_id') else 'Unavailable'

def records():
    # Reuse RSI's historical PSE point containment crosswalk without loading polygons.
    previous = OUT/'ucdp-horn-backbone.json'
    old = json.loads(previous.read_bytes())['records'] if previous.exists() else []
    assigned={str(r['id']):r['iso'] for r in old if r['iso'] in ('PSE','ISR')}
    try:
        for name,src in inputs():
            for r in rows(name,src):
                key=str(r['id'])
                d=str(r['date_start'])[:10]
                if d<'2015-01-01':continue
                iso=GW.get(str(r['country_id']))
                if r['country'] in ('Somaliland','Puntland','Somalia'):iso='SOM'
                if r['country']=='Palestine':iso='PSE'
                if iso=='ISR':iso=assigned.get(key,'PSE' if r['adm_1'] in ('Gaza Strip','West Bank') else 'ISR')
                if iso not in SCOPE:continue
                yield key,iso,d,r
    except (OSError,zipfile.BadZipFile) as exc:
        print('UCDP unavailable. Preserving existing public edition.',str(exc),file=sys.stderr)
        if TOTALS.exists() and EVENTS.exists():raise SystemExit(0)
        if not old:raise
        for r in old:
            if r['iso'] in SCOPE:
                yield str(r['id']),r['iso'],r['start'],dict(id=r['id'],type_of_violence=r['type_of_violence'],
                    longitude=r['xy'][0],latitude=r['xy'][1],best=r.get('best'),where_prec=r['where_prec'])

def main():
    seen=set()
    totals=defaultdict(Counter)
    by_dyad=defaultdict(Counter)
    groups=defaultdict(list)
    years=Counter()
    for key,iso,d,r in records():
        if key in seen:continue
        seen.add(key)
        month=(int(d[:4])-2015)*12+int(d[5:7])-1
        candidate=int(d[:4]>'2025')
        years[candidate]+=1
        dy=dyad(r)
        totals[iso][month]+=1
        by_dyad[iso,dy][month]+=1
        if d<'2022-01-01' or not r['longitude'] or not r['latitude']:continue
        x,y=float(r['longitude']),float(r['latitude'])
        if not (-180<=x<=180 and -90<=y<=90):continue
        vt=int(r['type_of_violence'])
        if vt not in (1,2,3):continue
        b,l,h=(int(r[k]) if r.get(k) not in ('',None) else None for k in ('best','low','high'))
        p=dict(id=key,d=d,iso=iso,vt=vt,b=b,l=l,h=h,dy=dy,c=candidate,a=label(r.get('adm_1')),
               s=label(r.get('adm_2')),src=citation(r),wp=r.get('where_prec'))
        groups[iso,vt].append((d,b or 0,dy,packed(dict(type='Feature',geometry=dict(type='Point',coordinates=[x,y]),properties=p))))
    if not groups:raise ValueError('Empty UCDP sample. Preserving prior edition.')
    start=min(min(v) for v in totals.values())
    length=max(max(v) for v in totals.values())+1
    def series(c):return [c[i] if i>=start else None for i in range(length)]
    countries={}
    for iso in SCOPE:
        months=series(totals[iso])
        top=sorted((dy for code,dy in by_dyad if code==iso),key=lambda dy:-sum(by_dyad[iso,dy].values()))[:4]
        countries[iso]=dict(monthly=months,yearly=[sum(x or 0 for x in months[j:j+12]) if j+12>start else None for j in range(0,length,12)],
            dyads={dy:series(by_dyad[iso,dy]) for dy in top})
    end=f'{2015+(length-1)//12}-{(length-1)%12+1:02}'
    roll=dict(source=SOURCE,catalog=BASE,doi=['10.1093/jopres/xjag046','10.1177/0022343313484347'],start='2015-01',end=end,unit='Events by start month',countries=countries,
              total=len(seen),ged=years[0],candidate=years[1],candidate_from='2026-01',
              note='GED 26.1 and provisional Candidate 26.0. Map selection alternates recent and high-fatality events by country and violence type. All dyads contribute to totals. Preserve reported fatality fields even if estimates cross. Source labels omit unsafe text.')
    # Interleave within each stratum. Reserve bytes for each newly included sparkline.
    queues=[]
    for k,group in sorted(groups.items()):
        recent=sorted(group,reverse=True)
        severe=sorted(group,key=lambda a:(a[1],a[0]),reverse=True)
        queues.append((k[0],iter(dict.fromkeys(r for pair in zip(recent,severe) for r in pair))))
    head=packed(dict(type='FeatureCollection',source=SOURCE,as_of=end,selection='2022+ sample',features=[]))[:-2]
    parts=[]
    remaining=2499000-len(head)-len(packed(roll))
    while queues and remaining>0:
        next_round=[]
        for iso,queue in queues:
            entry=next(queue,None)
            if not entry:continue
            _,_,dy,record=entry
            extra={} if dy in countries[iso]['dyads'] else {dy:series(by_dyad[iso,dy])}
            cost=len(record)+1+(len(packed(extra)) if extra else 0)
            if cost>remaining:continue
            remaining-=cost
            parts.append(record)
            countries[iso]['dyads'].update(extra)
            next_round.append((iso,queue))
        queues=next_round
    features=head+b','.join(parts)+b']}'
    roll['sample']=len(parts)
    summary=packed(roll)
    assert 0<len(parts) and len(features)+len(summary)<2500000
    OUT.mkdir(parents=True,exist_ok=True)
    for path,body in ((EVENTS,features),(TOTALS,summary)):
        tmp=path.with_suffix('.tmp')
        tmp.write_bytes(body)
        tmp.replace(path)
    print('UCDP',end,'GED',years[0],'candidate',years[1],'countries',len({k[0] for k in groups}),
          'sample',len(parts),'bytes',len(features),len(summary))
if __name__=='__main__':main()
