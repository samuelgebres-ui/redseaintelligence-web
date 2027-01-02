#!/usr/bin/env python3
"""
Live Ship Tracker via Open Waters AIS (https://ais.openwaters.io/v1/stream?bbox=...&snapshot=1
with optional OPENWATERS_AIS_TOKEN Bearer auth).
Uses SSE snapshot + live stream via curl (TLS 1.3 safe on macOS & Ubuntu) + IMF PortWatch chokepoint sync.
"""
from live_common import *
import re
import subprocess

UA = "RedSeaIntelligence/1.4 (https://redseaintelligence.org)"

# Only use an approved, dated local OpenSanctions vessel index. No fuzzy name screening.
index = ROOT / "pipeline/opensanctions-imo.json"
screen = json.loads(index.read_text()) if index.exists() else {}
imo_set = {str(v) for v in screen.get("imos", [])}

def exact_imo(value):
    imo = str(value or "")
    if not re.fullmatch(r"[0-9]{7}", imo) or not imo_set or not screen.get("as_of"):
        return "Unchecked"
    return ("Exact match" if imo in imo_set else "No exact match") + " · " + screen["as_of"]

def classify_hull(raw):
    s = str(raw or "").strip()
    if s.isdigit():
        c = int(s)
        if c == 35:
            return "Naval"
        if 70 <= c <= 79:
            return "Cargo"
        if 80 <= c <= 89:
            return "Tanker"
        if 60 <= c <= 69:
            return "Passenger"
        if 30 <= c <= 39:
            return "Special / Fishing"
        if 50 <= c <= 59:
            return "Tug / Escort"
    return 'Other' if s.isdigit() else s or 'Vessel'

# Independent caps. Each footprint is split on both axes before scheduling.
token = os.getenv("OPENWATERS_AIS_TOKEN") or os.getenv("OPENWATERS_TOKEN") or ""
tile_limit = 20 if token else 10

def tiles(box):
    south,west,north,east=box
    while south<north:
        left=west
        while left<east:
            yield south,left,min(north,south+tile_limit),min(east,left+tile_limit)
            left+=tile_limit
        south+=tile_limit

CORRIDORS = [
    ("Red Sea & Suez", 180, [(29,32,31.4,32.8),(23,32,29,38),(17,35,23,41),(13,38,17,43)]),
    ("Bab el-Mandeb & Gulf of Aden", 120, [(11,42,14,47),(10,47,16,53)]),
    ("Somali, Kenyan & Tanzanian coast", 105, [(3,44,11,53),(-4,39,4,48),(-12,38,-4,45)]),
    ("Hormuz & Persian Gulf", 155, [(23,49,30,59),(25,47,31,49)]),
    ("Arabian Sea & Chabahar–Karachi–Mumbai", 120, [(18,59,26,68),(17,68,24,74)]),
    ("West Africa", 100, [(3,-2,10,7),(10,-20,20,-10),(0,-10,10,-2)]),
    ("Mediterranean & Maghreb", 180, [(31.4,28,36.5,36),(30,18,37,28),(31,8,39,18),(34,-3,38,8)]),
]
CORRIDORS=[(name,cap,[tile for box in boxes for tile in tiles(box)]) for name,cap,boxes in CORRIDORS]
# Keep a tile in each core corridor. Cycle through the remainder and a
# worldwide 10° grid within the two-minute ingestion job.
cycle=int(time.time()//1200)
extra=[(name,box) for name,_,boxes in CORRIDORS for box in boxes[1:]]
fixed=[(name,boxes[0]) for name,_,boxes in CORRIDORS]
world=[]
for i in range(3):
    row,col=divmod((cycle*3+i)%648,36)
    y,x=row*10-90,col*10-180
    world.append((y,x,y+10,x+10))
CORRIDORS.append(('Global sample',120,world))
schedule=fixed+[(CORRIDORS[-1][0],box) for box in world]+[extra[(cycle+i)%len(extra)] for i in range(5)]
records, static = {}, {}

def collect(label, box):
    south,west,north,east=box
    url = "https://ais.openwaters.io/v1/stream?bbox=" + ",".join(map(str,box)) + "&snapshot=1"
    cmd=["curl","-fsSN","--max-time","7","-A",UA,"-H","Accept: text/event-stream",url]
    if token:
        cmd.extend(["-H","@-"])
    try:
        response = subprocess.run(cmd, input=("Authorization: Bearer "+token+"\n") if token else "",
                                  capture_output=True,text=True,timeout=11)
    except (OSError,subprocess.TimeoutExpired,UnicodeError) as err:
        print(label,type(err).__name__)
        return
    if response.returncode not in (0,28):
        print(label,"stream unavailable",response.returncode)
        return
    for line in response.stdout.splitlines():
        if not line.startswith("data:"):
            continue
        try:
            msg=json.loads(line[5:])
            v=msg.get('vessel') or msg.get('data') or msg
            # https://openwaters.io/updates/ais-coverage-is-changing/
            if (v.get('source')=='aishub' or v.get('license')=='aishub-terms') and utc()[:10]>='2027-01-01':
                continue
            m=str(v.get('mmsi') or v.get('MMSI') or '').strip()
            if not re.fullmatch('[0-9]{9}',m):
                continue
            d=v.get('message') or {}
            if d.get('MessageID') in (5,24) or v.get('msg_type')=='ShipStaticData':
                static[m]=(d.get('Type'),d.get('ImoNumber'))
                continue
            lat,lon=float(v.get('lat',v.get('latitude'))),float(v.get('lon',v.get('longitude')))
            if not (south<=lat<=north and west<=lon<=east):
                continue
            stamp=v.get('time') or v.get('timestamp') or v.get('ts')
            ts=datetime.fromisoformat(str(stamp).replace('Z','+00:00')).timestamp()
            if not -120<=time.time()-ts<=3600 or (m in records and records[m]['properties']['observed']>=utc(ts)):
                continue
            hdg=v.get('heading',d.get('TrueHeading'))
            if hdg is None or not 0<=hdg<360:
                hdg=v.get('cog',d.get('Cog'))
            speed=v.get('sog',v.get('speed',d.get('Sog')))
            if d.get('MessageID') not in (None,1,2,3,18,19,27):continue
            f=point(lon,lat,world=True,name='MMSI '+m,mmsi=m,corridor=label,heading_deg=hdg if hdg and 0<=hdg<360 else 0,
                    speed=speed if speed is not None and 0<=speed<102.3 else None,
                    observed=utc(ts),source='Open Waters AIS',source_type='technical_telemetry',
                    attribution=v.get('attribution') or 'Open Waters AIS',license=v.get('license'),
                    synthesized=bool(v.get('synthesized')),hull=classify_hull(v.get('ship_type')),imo=v.get('imo'))
            if f:records[m]=f
        except (AttributeError,ValueError,TypeError,OverflowError):
            continue

if not os.getenv('RSI_OFFLINE'):
    last=0
    deadline=time.monotonic()+91
    for label,box in schedule:
        if time.monotonic()>deadline:break
        if 0<box[2]-box[0]<=tile_limit and 0<box[3]-box[1]<=tile_limit:
            time.sleep(max(0,last+6.2-time.monotonic())) # anonymous limit 10 connects per minute
            last=time.monotonic()
            collect(label,box)
        print(label,sum(x['properties']['corridor']==label for x in records.values()),flush=True)

def credit(p):
    p['attribution'] += (' · Source-reconstructed AIS' if p['synthesized'] else '') + ' · Not for navigation'

for m,f in records.items():
    p=f['properties']
    credit(p)
    ship_type,imo=static.get(m,(None,p.get('imo')))
    if ship_type:p['hull']=classify_hull(ship_type)
    p.update(imo=imo or None,screen=exact_imo(imo))

features=[]
coverage={}
for label,cap,boxes in CORRIDORS:
    found=[f for f in records.values() if f['properties']['corridor']==label]
    found.sort(key=lambda f:f['properties']['observed'],reverse=True)
    selected=balanced(found,lambda f:tuple(math.floor(v*4) for v in f['geometry']['coordinates']),cap)
    coverage[label]=dict(available=len(found),quota=cap,retained=len(selected))
    features.extend(selected)
previous=OUT/'ships-live.geojson'
last_feed={}
if previous.exists():
    try:
        last_feed=json.loads(previous.read_text())
    except (ValueError,OSError):
        pass
latest={r['portname']:r for r in sorted(last_feed.get('portwatch',[]),key=lambda r:r.get('date') or '') if r.get('portname')}
chokepoints=('Suez Canal','Bab el-Mandeb Strait','Strait of Hormuz','Cape of Good Hope','Malacca Strait','Panama Canal','Gibraltar Strait','Bosporus Strait')
if not os.getenv('RSI_OFFLINE'):
    port=fetch("https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/Daily_Chokepoints_Data/FeatureServer/0/query"
               "?where=1%3D1&outFields=portname,date,n_total&orderByFields=date%20DESC&resultRecordCount=120&returnGeometry=false&f=json")
    for row in (f['attributes'] for f in (port or {}).get('features',[])):
        name=row.get('portname')
        if name in chokepoints and row.get('n_total') is not None and (row.get('date') or '')>=(latest.get(name,{}).get('date') or ''):
            latest[name]=row
watch=[latest[name] for name in chokepoints if name in latest]
if features or not last_feed:
    write('ships-live',features,mode='live' if features else 'unavailable',coverage=coverage,portwatch=watch)
elif not os.getenv('RSI_OFFLINE') and watch!=last_feed.get('portwatch'):
    # Independent daily counts must never reset the vessel observation clock.
    last_feed['portwatch']=watch
    temp=previous.with_suffix('.tmp')
    temp.write_text(json.dumps(last_feed,allow_nan=False,separators=(',',':')))
    temp.replace(previous)
