#!/usr/bin/env python3
"""
Live Flight Tracker across 45 countries plus rotating global samples.
ADS-B.lol data © ADS-B.lol contributors, ODbL 1.0.
Optionally set ADSB_LOL_API_KEY to a free ad-hoc key in the local environment.
Classifies tracks cleanly into Military, Economic (Cargo/Commercial), and Sociological (Humanitarian/UNHAS).
Deduplicates by ICAO24 hex; preserves recent flight trails.
"""
from live_common import *
import http.client
import re
import socket
import ssl
import sys
from urllib.parse import urlparse

SCRIPT_BUDGET_S = 60
SCRIPT_STARTED = time.monotonic()
ADSB_BLOCK = None  # 'timeout' or '429'
LOL_KEY = os.getenv('ADSB_LOL_API_KEY','').strip()
LOL_DAILY = 1000 if LOL_KEY else 500
# Reserve headroom for retries at 72 scheduled snapshots a day. Carry counts
# through the published snapshot so manual runs share the same UTC bucket.
LOL_RUN = LOL_DAILY // 72
lol_run_used = 0
lol_budget = dict(day=utc()[:10],used=0)

def remaining_budget():
    return SCRIPT_BUDGET_S - (time.monotonic() - SCRIPT_STARTED)

def fetch(url, key=None):
    """Outbound GET with a 5s connect / 10s read cap, bounded by the 60s script budget."""
    global ADSB_BLOCK
    if os.getenv('RSI_OFFLINE') or (key and not os.getenv(key)):
        return {}
    left = remaining_budget()
    host = url.split('/')[2]
    if left <= 0.5:
        if 'adsb.' in host:
            ADSB_BLOCK = ADSB_BLOCK or 'timeout'
        print('warning: flight script budget exhausted before', host)
        return {}
    headers = {'User-Agent': 'RedSeaIntelligence/2.5', 'Accept': 'application/json'}
    if host == 'api.adsb.lol' and LOL_KEY:
        headers['x-api-key'] = LOL_KEY
    elif key:
        headers['Authorization'] = 'Bearer ' + os.environ[key]
    parsed = urlparse(url)
    conn = None
    try:
        conn = http.client.HTTPSConnection(
            parsed.hostname,
            timeout=min(5.0, left),
            context=ssl.create_default_context(),
        )
        conn.connect()
        if conn.sock is not None:
            conn.sock.settimeout(min(10.0, max(0.5, remaining_budget())))
        path = parsed.path or '/'
        if parsed.query:
            path += '?' + parsed.query
        conn.request('GET', path, headers=headers)
        resp = conn.getresponse()
        status = resp.status
        body = resp.read()
    except (TimeoutError, socket.timeout) as exc:
        if 'adsb.' in host:
            ADSB_BLOCK = 'timeout'
        print('warning:', host, 'timed out', type(exc).__name__)
        return {}
    except OSError as exc:
        timed_out = 'timed out' in str(exc).lower()
        if timed_out and 'adsb.' in host:
            ADSB_BLOCK = 'timeout'
            print('warning:', host, 'timed out', type(exc).__name__)
        else:
            print(host, type(exc).__name__, getattr(exc, 'errno', ''))
        return {}
    finally:
        if conn is not None:
            conn.close()
    if status == 429:
        if 'adsb.' in host:
            ADSB_BLOCK = '429'
        print('warning:', host, 'returned 429')
        return {}
    if status >= 400:
        print(host, 'HTTP', status)
        return {}
    try:
        return json.loads(body)
    except ValueError:
        print(host, 'invalid JSON')
        return {}

def preserve_last_flights(reason):
    print('warning:', reason, 'preserving last valid flight features')
    if previous.exists():
        try:
            doc = json.loads(previous.read_text())
        except Exception:
            doc = None
        if isinstance(doc, dict) and isinstance(doc.get('features'), list):
            doc['checked_at'] = utc()
            doc['adsb_lol_budget'] = lol_budget
            tmp = previous.with_name(previous.name + '.tmp')
            tmp.write_text(json.dumps(doc, allow_nan=False, separators=(',', ':')))
            tmp.replace(previous)
            print('flights-live preserved', len(doc['features']), 'checked_at', doc['checked_at'])
    sys.exit(0)

tracks = {}
previous = OUT / "flights-live.geojson"
prior = {}
if previous.exists():
    try:
        previous_feed=json.loads(previous.read_text())
        prior = {f["properties"].get("icao24"): f for f in previous_feed.get("features", [])}
        carried=previous_feed.get('adsb_lol_budget',{})
        if carried.get('day')==lol_budget['day']:
            lol_budget['used']=max(0,int(carried.get('used',0)))
    except Exception:
        prior = {}

MIL_MODELS = {
    "C17", "C130", "C30J", "A400", "P8", "Q9", "Q4", "K35R", "KC46", "IL76", "AN12", "AN26",
    "CN35", "C295", "E3", "RC135", "F16", "F15", "F18", "F35", "SU27", "MIG29", "EUFI", "RFAL",
    "B703", "C5M", "C27J", "V22", "H60", "H47", "UH60", "CH47", "AH64", "E2", "P3",
}
MIL_PREFIXES = ("RCH", "REACH", "CNV", "NATO", "BAF", "FAF", "GAF", "IAM", "RRR", "TUAF", "UAEAF", "QAF", "RSAF", "EGY", "ETHAF", "NAF", "PAF", "IAF", "AZAF")
HUM_PREFIXES = ("UNHAS", "WFP", "ICRC", "UNHCR", "UNO", "HUM", "MAF", "MED", "AMRF")

def record(a, source, ts, force_mil=False):
    try:
        ident = str(a.get("hex") or "").lower().strip()
        if not re.fullmatch(r"[0-9a-f]{6}", ident):
            return
        lon = a.get("lon")
        lat = a.get("lat")
        if lon is None or lat is None:
            return
        if not (-180 <= float(lon) <= 180 and -90 <= float(lat) <= 90):
            return
        if not (-120 <= time.time() - ts <= 1800):
            return
        if ident in tracks and tracks[ident]["properties"]["observed"] >= utc(ts):
            return

        call = (a.get("flight") or "").strip().upper()
        model = (a.get("t") or "").strip().upper()
        if call.startswith(HUM_PREFIXES):
            category = "sociological"
            role = "Humanitarian / UNHAS"
        elif force_mil or ((a.get("dbFlags") or 0) & 1) or model in MIL_MODELS or call.startswith(MIL_PREFIXES):
            category = "military"
            role = "Military / State Airlift"
        else:
            category = "economic"
            role = "Commercial / Cargo Aviation"

        # A newer position-only OpenSky vector must not discard a recent identification.
        if source=='OpenSky Network' and ident in tracks:
            old=tracks[ident]['properties']
            category,role=old['category'],old['role']
            model,call=old['model'],call or old['name']
        alt = a.get("alt_baro")
        if alt == "ground":
            alt = 0
        f = point(
            lon, lat, world=True,
            icao24=ident,
            name=call or ident.upper(),
            model=model or "Aircraft",
            role=role,
            altitude=alt,
            speed=a.get("gs"),
            heading_deg=a.get("track") or 0,
            category=category,
            source=source,
            observed=utc(ts),
            source_type="technical_telemetry",
            classification="inferred",
        )
        if f:
            last = tracks.get(ident) or prior.get(ident)
            if last and last["properties"].get("observed"):
                try:
                    then = datetime.fromisoformat(last["properties"]["observed"].replace("Z", "+00:00")).timestamp()
                    if 0 < ts - then < 2700:
                        f["properties"]["trail"] = [last["geometry"]["coordinates"], f["geometry"]["coordinates"]]
                except Exception:
                    pass
            tracks[ident] = f
    except (ValueError, KeyError, TypeError, OverflowError):
        return

# Hard civil-track caps per region, with equal first access per hub.
# Disjoint membership is determined after ICAO24 de-duplication.
REGIONS = {
    'Horn': (70,[('Addis Ababa',9.0,38.8),('Asmara',15.3,38.9),('Djibouti',11.6,43.1),('Mogadishu',2.0,45.3)]),
    'East Africa': (55,[('Nairobi',-1.3,36.9),('Entebbe',0.04,32.4),('Kigali',-1.97,30.14),('Kinshasa',-4.4,15.45),('Dar es Salaam',-6.9,39.2)]),
    'Sudans': (35,[('Juba',4.86,31.6),('Port Sudan',19.43,37.23),('Khartoum',15.6,32.55)]),
    'Sahel': (55,[('Lagos',6.58,3.3),('Abuja',9.0,7.3),('Niamey',13.5,2.18),('Bamako',12.5,-7.95),("N’Djamena",12.1,15.0)]),
    'Maghreb': (50,[('Tripoli',32.9,13.3),('Algiers',36.7,3.2),('Casablanca',33.37,-7.59)]),
    'Red Sea': (65,[('Cairo',30.1,31.4),('Jeddah',21.7,39.2),('Aden',12.8,45.0)]),
    'Levant': (48,[('Baghdad',33.26,44.24),('Damascus',33.4,36.5),('Ankara',40.1,32.99)]),
    'Gulf': (48,[('Tehran',35.4,51.15),('Riyadh',24.96,46.7),('Dubai',25.25,55.35)]),
    'Global sample': (80,[('Singapore',1.36,104),('Tokyo',35.6,140),('Sydney',-34,151),('Mumbai',19,73),('London',51.5,-.5),('Frankfurt',50,8.5),('New York',40.6,-73.8),('Los Angeles',34,-118),('São Paulo',-23,-46),('Cape Town',-34,18.6)]),
    'East': (32,[('Baku',40.47,50.05),('Karachi',24.9,67.1)])
}
hubs=[(region,name,y,x) for region,(_,points) in REGIONS.items() for name,y,x in points]
def nearest(feature):
    lon,lat=feature['geometry']['coordinates']
    return min(hubs,key=lambda h:(lat-h[2])**2+((lon-h[3])*math.cos(math.radians(lat)))**2)[:2]

def adsb(path,source,mil=False):
    global lol_run_used
    if source=='adsb.lol':
        if lol_run_used>=LOL_RUN or lol_budget['used']>=LOL_DAILY:
            return False
        lol_run_used+=1
        lol_budget['used']+=1
    j=fetch('https://api.'+source+'/v2/'+path)
    if not isinstance(j,dict) or not isinstance(j.get('ac'),list) or not j.get('now'):return False
    ts=float(j['now'])
    if ts>1e11:ts/=1000
    for a in j['ac'] or []:
        record(a,source+('/mil' if mil else ''),ts-(a.get('seen_pos') or 0),mil)
    return True

if not os.getenv('RSI_OFFLINE'):
    adsb('mil','adsb.lol',True)
    if ADSB_BLOCK:
        preserve_last_flights('ADS-B upstream '+ADSB_BLOCK)
    # Cool down an unavailable endpoint rather than repeating denied requests.
    failures={'adsb.lol':0,'adsb.one':0}
    deadline=SCRIPT_STARTED+SCRIPT_BUDGET_S
    cycle=int(time.time()//1200)
    global_hubs=[h for h in hubs if h[0]=='Global sample']
    rotating=[h for h in hubs[1:] if h[0]!='Global sample']
    start=cycle%len(rotating)
    order=[hubs[0],global_hubs[cycle%len(global_hubs)]]+rotating[start:]+rotating[:start]
    for region,name,lat,lon in order:
        if ADSB_BLOCK:
            preserve_last_flights('ADS-B upstream '+ADSB_BLOCK)
        if time.monotonic()>=deadline:
            print('Flight sweep budget reached. Publishing retained observations.')
            break
        for provider in failures:
            if failures[provider]>=3:continue
            if provider=='adsb.lol' and (lol_run_used>=LOL_RUN or lol_budget['used']>=LOL_DAILY):continue
            pause=6.2 if provider=='adsb.lol' else 1.2
            if remaining_budget()<=pause+1:
                print('Flight sweep budget reached. Publishing retained observations.')
                break
            time.sleep(pause)
            ok=adsb(f'point/{lat}/{lon}/250',provider)
            if ADSB_BLOCK:
                preserve_last_flights('ADS-B upstream '+ADSB_BLOCK)
            failures[provider]=0 if ok else failures[provider]+1
        print(name,len(tracks),flush=True)
    from collections import Counter
    seen=Counter(nearest(f)[0] for f in tracks.values())
    # At most one OpenSky call per cycle. State vectors use SI units.
    if any(seen[r]<8 for r in REGIONS):
        states=fetch('https://opensky-network.org/api/states/all?lamin=-12&lomin=-18&lamax=42&lomax=78')
        for s in (states or {}).get('states') or []:
            if len(s)<11 or not s[4]:continue
            if not s[5] or not s[6]:continue
            record(dict(hex=s[0],flight=s[1],lon=s[5],lat=s[6],alt_baro=round(s[7]/.3048) if s[7] is not None else None,
                        gs=round(s[9]*3600/1852,1) if s[9] is not None else None,track=s[10]),'OpenSky Network',s[4])

for f in tracks.values():
    region,hub=nearest(f)
    f['properties'].update(region=region,nearest_hub=hub)
features=[f for f in tracks.values() if f['properties']['category']!='economic']
coverage={}
for region,(cap,_) in REGIONS.items():
    pool=[f for f in tracks.values() if f['properties']['category']=='economic' and f['properties']['region']==region]
    pool.sort(key=lambda f:f['properties']['observed'],reverse=True)
    chosen=balanced(pool,lambda f:f['properties']['nearest_hub'],cap)
    features.extend(chosen)
    coverage[region]=dict(available=len(pool),civil_quota=cap,civil_retained=len(chosen),
                          retained=sum(f['properties']['region']==region for f in features))
counts={c:sum(f['properties']['category']==c for f in features) for c in ('military','economic','sociological')}
if ADSB_BLOCK and not tracks:
    preserve_last_flights('ADS-B upstream '+ADSB_BLOCK)
if features or not previous.exists():
    write('flights-live',features,mode='live' if features else 'unavailable',coverage=coverage,counts=counts,
          adsb_lol_budget=lol_budget,attribution='ADS-B.lol contributors · ODbL 1.0 · https://www.adsb.lol/')
elif not os.getenv('RSI_OFFLINE'):
    preserve_last_flights('No fresh positions.')
