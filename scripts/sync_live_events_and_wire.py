#!/usr/bin/env python3
"""
Regional Conflict, Strikes, FIRMS Thermal, USGS Seismic & Breaking Wire Firehose.
Zero-key open feeds (GDELT 2.0 15-min Events CSV + GDELT DOC 2.0 + enabled RSS wires + ReliefWeb + USGS M4.5+ + NASA FIRMS VIIRS 24h).
Strictly enforces:
  - 45-country arc bounding & FIPS/ISO filtering
  - Berkeley Protocol honesty: breaking signals tagged `single_source_unverified` / `independent_wire` (NEVER fabricated `verified_multi_source`)
  - Firewall screening via qa_firewall_audit.matches()
  - Fail-closed source registry: ONLY enabled=True, compliance_hold=0 feeds are polled (ZERO X/Telegram)
"""
from live_common import *
from qa_firewall_audit import matches as fw_matches
from concurrent.futures import ThreadPoolExecutor, as_completed
import csv
import io
import re
import urllib.parse
import urllib.error
import xml.etree.ElementTree as ET
import zipfile

UA = "RedSeaIntelligence/1.4 (https://redseaintelligence.org)"

# 45-country FIPS 10-4 codes used by GDELT 2.0 Events
FIPS_45 = {
    "EG": "EGY", "SU": "SDN", "ER": "ERI", "DJ": "DJI", "SO": "SOM", "YM": "YEM", "SA": "SAU",
    "ET": "ETH", "OD": "SSD", "KE": "KEN", "UG": "UGA", "CG": "COD", "RW": "RWA", "BY": "BDI",
    "TZ": "TZA", "CD": "TCD", "CT": "CAF", "LY": "LBY", "AG": "DZA", "TS": "TUN", "MO": "MAR",
    "MR": "MRT", "ML": "MLI", "NG": "NER", "UV": "BFA", "NI": "NGA", "LE": "LBN", "SY": "SYR",
    "JO": "JOR", "IS": "ISR", "WE": "PSE", "GZ": "PSE", "AE": "ARE", "MU": "OMN", "QA": "QAT",
    "BA": "BHR", "KU": "KWT", "TU": "TUR", "IR": "IRN", "IZ": "IRQ", "PK": "PAK", "AF": "AFG",
    "TO": "TGO", "BN": "BEN", "AJ": "AZE", "AM": "ARM",
}
ISO_45 = set(FIPS_45.values())

KEYWORDS_45 = re.compile(
    r"\b(red sea|suez|bab el-mandeb|aden|houthi|yemen|eritrea|massawa|assab|ethiopia|tigray|amhara|oromia|sudan|khartoum|darfur|port sudan|rsf|somalia|mogadishu|berbera|al-shabaab|djibouti|kenya|uganda|south sudan|congo|drc|kivu|m23|rwanda|chad|sahel|mali|niger|burkina|libya|algeria|morocco|mauritania|nigeria|togo|benin|borno|iswap|boko haram|gaza|israel|lebanon|hezbollah|syria|iraq|iran|jordan|saudi|egypt|turkey|pakistan|afghanistan|taliban|iskp|azerbaijan|armenia|karabakh|hormuz|shipping|maritime|airstrike|drone|missile|refugee|unhcr|ceasefire)\b",
    re.I,
)

import subprocess
import hashlib
from email.utils import parsedate_to_datetime
from collections import defaultdict, Counter
from datetime import timedelta
from verify_geo_precision import pip

if os.getenv("RSI_OFFLINE"):
    print("Offline. Preserving the latest dated signals and wire.")
    raise SystemExit

# Bounding index prevents a full polygon scan for each satellite detection.
index = defaultdict(list)
admin=json.loads((ROOT/'data/v1/geo/admin1-substate-horn.geojson').read_text())['features']
assert ISO_45 == {f['properties']['country_iso'] for f in admin}
for af in admin:
    geom=af['geometry']
    for poly in ([geom['coordinates']] if geom['type']=='Polygon' else geom['coordinates']):
        lons,lats=zip(*poly[0])
        for x in range(math.floor(min(lons)),math.floor(max(lons))+1):
            for y in range(math.floor(min(lats)),math.floor(max(lats))+1):
                index[x,y].append((af['properties']['country_iso'],dict(type='Polygon',coordinates=poly)))

def _in_45_countries(lon,lat):
    for iso,geom in index.get((math.floor(lon),math.floor(lat)),[]):
        if pip(lon,lat,geom):return iso
    return ''

def stamp(raw):
    try:
        try: dt=datetime.fromisoformat(str(raw).replace("Z","+00:00"))
        except ValueError: dt=parsedate_to_datetime(str(raw))
        if dt.tzinfo is None:dt=dt.replace(tzinfo=timezone.utc)
        if -1200<=time.time()-dt.timestamp()<=7*86400:return utc(dt.timestamp())
    except (TypeError,ValueError,OverflowError):
        return None


def http_get_bytes(url, timeout=12):
    if os.getenv("RSI_OFFLINE"):
        return b""
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.read()
    except urllib.error.HTTPError as err:
        print(urllib.parse.urlsplit(url).hostname, err.code)
        return b''
    except Exception:
        # Fallback to curl for TLS 1.3 endpoints on older system LibreSSL
        try:
            res = subprocess.run(
                ["curl", "-fsSL", "--max-time", str(timeout), "-A", UA, url],
                capture_output=True, check=False,
            )
            return res.stdout if res.returncode == 0 else b""
        except Exception:
            return b""

def clean_text(s):
    s = re.sub(r"<[^>]+>", " ", str(s or ""))
    return re.sub(r"\s+", " ", s).strip()

def infer_dim(text, cameo=""):
    t = (text or "").lower()
    if cameo.startswith(("18", "19", "20")) or re.search(r"strike|shell|clash|missile|drone|uav|attack|bomb|rebel|militia|military|killed|troops", t):
        return "military"
    if re.search(r"\b(?:ports?|shipping|ships?|vessels?|suez|oil|gas|pipeline|cargo|trade|tanker|cable|imf|tariff|corridor)\b", t):
        return "economic"
    if re.search(r"refugee|displace|famine|food|cholera|\baid\b|unhcr|ocha|humanitarian|shelter|idp|earthquake", t):
        return "sociological"
    return "political"

# ---------------------------------------------------------------------------
# 1. GDELT 2.0 15-MINUTE EVENTS CSV (ZERO KEY — NOT deprecated GEO 2.0!)
# ---------------------------------------------------------------------------
signals = []
wire_items = []
seen_urls = set()
active_sources = set()

# Public wire labels use topic tags, not copied headlines, account names or bylines.
TOPIC=re.compile(r'\b(red sea|bab el-mandeb|suez|aden|yemen|eritrea|ethiopia|tigray|amhara|oromia|south sudan|sudan|khartoum|darfur|port sudan|somalia|mogadishu|djibouti|kenya|uganda|congo|kivu|rwanda|burundi|tanzania|chad|sahel|mali|niger|burkina faso|libya|algeria|morocco|mauritania|nigeria|togo|benin|tunisia|gaza|palestine|israel|lebanon|syria|iraq|iran|jordan|saudi arabia|egypt|turkey|pakistan|afghanistan|azerbaijan|armenia|hormuz|shipping|maritime|oil|gas|airstrikes?|drones?|missiles?|refugees?|displacement|famine|ceasefire|conflict|humanitarian|relief|food|aid|cholera|arms|pipeline|freight|piracy|trade|military|defence|disaster|clashes|floods?)\b',re.I)
def add_wire(title,url,source,published,dim="political",iso="",kind="independent_wire",tagged=False):
    title=clean_text(title)
    published=stamp(published)
    url=(url or "").strip()
    if not published or not title or not re.match('^https?://',url) or url in seen_urls:
        return
    if fw_matches(title+url+source):return
    if not tagged:
        tags=list(dict.fromkeys(t.title() for t in TOPIC.findall(title)))[:4]
        if not tags:return
        title=' · '.join(tags)+' — '+dim.title()+' dispatch'
    seen_urls.add(url)
    active_sources.add(source)
    wire_items.append(dict(title=title,url=url,source=source,published=published,dim=dim,
                      country_iso=iso,status="single_source_unverified",source_type=kind,
                      record_id='WIRE-'+hashlib.sha256(url.encode()).hexdigest()[:16]))

# Exact CAMEO codes where possible. GDELT reports are machine-coded claims.
def category(code):
    if code.startswith('195'):return 'air_drone_strike'
    return {'194':'artillery_missile','193':'armed_clash','192':'territorial_change',
            '153':'border_deployment'}.get(code,'unspecified_violence')

base='https://data.gdeltproject.org/gdeltv2/'
latest=http_get_bytes(base+'lastupdate.txt').decode('utf-8','ignore')
stamp_match=re.search(r'/(\d{14})\.export\.CSV\.zip',latest)
seen_gdelt=set()
gdelt=[]
for back in range(8 if stamp_match else 0):
    tick=datetime.strptime(stamp_match.group(1),'%Y%m%d%H%M%S')-timedelta(minutes=15*back)
    batch=http_get_bytes(base+tick.strftime('%Y%m%d%H%M%S.export.CSV.zip'))
    if not batch:continue
    try:
        with zipfile.ZipFile(io.BytesIO(batch)) as zf:
            raw=zf.read(zf.namelist()[0]).decode('utf-8','ignore')
    except (zipfile.BadZipFile,IndexError):continue
    for row in csv.reader(io.StringIO(raw),delimiter='\t'):
        if len(row)<61 or row[28] not in ('13','14','15','18','19','20') or row[53] not in FIPS_45:continue
        try:
            obs=datetime.strptime(row[59],'%Y%m%d%H%M%S').replace(tzinfo=timezone.utc)
            event=datetime.strptime(row[1],'%Y%m%d').date()
            lat,lon=float(row[56]),float(row[57])
            if not -18<=lon<=78 or not -12<=lat<=43:continue
        except ValueError:continue
        if not (0<=(obs.date()-event).days<=7) or not stamp(utc(obs.timestamp())):continue
        url=row[60].strip()
        if not re.match('^https?://',url) or fw_matches(url):continue
        iso=_in_45_countries(lon,lat)
        if not iso or (iso!=FIPS_45[row[53]] and {iso,FIPS_45[row[53]]}!={'ISR','PSE'}):continue
        code=row[26]
        dim='military' if row[28] in ('18','19','20') or code=='153' else 'political'
        cat=category(code) if dim=='military' else 'diplomatic_alert'
        key=(iso,round(lat,2),round(lon,2),code)
        if key in seen_gdelt:continue
        seen_gdelt.add(key)
        name=f'{iso} · {cat.replace("_"," ").title()} · CAMEO {code}'
        if code=='190':
            name='Reported violence near '+(row[52].strip() or iso)
        published=utc(obs.timestamp())
        add_wire(name,url,'GDELT 2.0',published,dim,iso,'technical_telemetry',True)
        # Country and region centroids do not establish an incident location.
        if row[51] in ('0','1','2','5') or (cat=='border_deployment' and (obs.date()-event).days<2):continue
        pt=point(lon,lat,record_id='GDELT-'+row[0],name=name,headline=name,country_iso=iso,dim=dim,
                 counts_in_totals=False,location_name=row[52],actor_tags=[v for v in (row[6],row[16]) if v],category=cat,kinetic_type=cat,signal_kind='gdelt_event',corroboration_status='single_source_unverified',
                 date=event.isoformat(),observed=published,source='GDELT 2.0',source_url=url,
                 detail=f'Rapid Signal · Treat With Caution. Automated news report. Location approximate. No independently established weapon or intent.')
        if pt:gdelt.append(pt)
    time.sleep(.25)
def recent_reports(fresh,prior):
    # Keep observations through a 24-hour window, preserving original observation
    # times. This avoids losing quieter countries between GDELT export intervals.
    seen=set()
    pool=[]
    for f in fresh+prior:
        p=f.get('properties',{})
        if (p.get('signal_kind')!='gdelt_event' or p.get('corroboration_status')!='single_source_unverified'
                or not p.get('category') or p.get('country_iso') not in ISO_45):
            continue
        when=stamp(p.get('observed'))
        if not when or when<utc(time.time()-86400):continue
        x,y=f['geometry']['coordinates']
        key=(p['country_iso'],round(x,2),round(y,2),p['headline'].rsplit(' ',1)[-1],p.get('date'))
        if key in seen:continue
        seen.add(key)
        pool.append(f)
    return balanced(pool,lambda f:f['properties']['country_iso'],180)

archive=OUT/'live-signals.geojson'
previous=json.loads(archive.read_text()).get('features',[]) if archive.exists() else []
signals.extend(recent_reports(gdelt,previous))
gdelt_cnt=len(signals)
# 1b. GDELT DOC 2.0 API (breaking regional dispatches across the 45-country arc)
doc_q = urllib.parse.quote('("Red Sea" OR Suez OR Yemen OR Sudan OR Ethiopia OR Somalia OR Syria OR Palestine OR Gaza OR Iran OR Iraq OR Lebanon OR Israel OR Turkey OR Mali OR Chad OR Uganda OR Niger OR Nigeria OR DRC OR Libya OR Rwanda OR Burundi OR "Burkina Faso") sourcelang:eng')
doc_raw = http_get_bytes(f"https://api.gdeltproject.org/api/v2/doc/doc?query={doc_q}&mode=ArtList&maxrecords=150&format=json&timespan=24h", timeout=12)
if doc_raw:
    try:
        dj = json.loads(doc_raw.decode("utf-8", "ignore"))
        for art in dj.get("articles", []):
            title = art.get("title", "")
            u = art.get("url", "")
            dom = art.get("domain", "GDELT DOC")
            seendate = art.get("seendate", "")
            pub = f"{seendate[0:4]}-{seendate[4:6]}-{seendate[6:8]}T{seendate[9:11]}:{seendate[11:13]}:00Z" if len(seendate) >= 13 else None
            add_wire(title, u, "GDELT DOC 2.0", pub, dim=infer_dim(title), kind="independent_wire")
    except Exception:
        pass

# ---------------------------------------------------------------------------
# 2. 58 ENABLED RSS WIRES FROM SOURCE REGISTRY (STRICT FAIL-CLOSED)
# ---------------------------------------------------------------------------
reg_path = ROOT / "config/source-registry-v1.3.json"
rss_feeds = []
if reg_path.exists():
    reg = json.loads(reg_path.read_text("utf-8"))
    entries = reg if isinstance(reg, list) else (reg.get("sources") or reg.get("entries") or [])
    for s in entries:
        if s.get("enabled") != 1 or s.get("channel_type") != "rss_wire":
            continue
        if s.get("compliance_hold") != 0:
            continue
        u = s.get("endpoint_url") or s.get("rss_url") or s.get("url") or s.get("endpoint") or ""
        host=urllib.parse.urlsplit(u).hostname or ''
        if u.startswith('https://') and not any(host==h or host.endswith('.'+h) for h in ('x.com','twitter.com','t.me','telegram.org')):
            rss_feeds.append((s.get("name") or s['source_id'],u))
registry_count=len(rss_feeds)
rss_feeds.append(("ReliefWeb Updates","https://reliefweb.int/updates/rss.xml"))

def poll_rss(pair):
    name, url = pair
    raw = http_get_bytes(url, timeout=8)
    if not raw:
        return []
    out = []
    try:
        root_el = ET.fromstring(raw)
        items = root_el.findall(".//item") or root_el.findall(".//{http://www.w3.org/2005/Atom}entry")
        for it in items[:8]:
            t = it.findtext("title") or it.findtext("{http://www.w3.org/2005/Atom}title") or ""
            link = it.findtext("link") or ""
            if not link:
                lk = it.find("{http://www.w3.org/2005/Atom}link")
                if lk is not None:
                    link = lk.attrib.get("href", "")
            pub = it.findtext("pubDate") or it.findtext("{http://www.w3.org/2005/Atom}updated") or it.findtext("{http://purl.org/dc/elements/1.1/}date")
            if KEYWORDS_45.search(t) or TOPIC.search(t):
                out.append((clean_text(t), link.strip(), name, clean_text(pub)))
    except Exception:
        pass
    return out

if not os.getenv("RSI_OFFLINE"):
    with ThreadPoolExecutor(max_workers=12) as ex:
        futs = [ex.submit(poll_rss, pair) for pair in rss_feeds]
        for fut in as_completed(futs):
            for t, lk, src, pub in fut.result():
                add_wire(t, lk, src, pub, dim="sociological" if src=="ReliefWeb Updates" else infer_dim(t), kind="primary_official" if src=="ReliefWeb Updates" else "independent_wire")

# ---------------------------------------------------------------------------
# 3. RELIEFWEB UN OCHA API (43-COUNTRY HUMANITARIAN REPORTS)
# ---------------------------------------------------------------------------
# ReliefWeb Updates RSS is public. API v2 additionally requires a pre-approved
# appname. An unset variable means the feed remains RSS-only.
appname=os.getenv('RELIEFWEB_APPNAME')
rw_raw=b""
if appname:
    query=urllib.parse.urlencode(dict(appname=appname,limit=25,preset='latest'))
    rw_raw=http_get_bytes('https://api.reliefweb.int/v2/reports?'+query,timeout=10)
if rw_raw:
    try:
        rw = json.loads(rw_raw.decode("utf-8", "ignore"))
        for row in rw.get("data", []):
            fld = row.get("fields") or {}
            iso3 = (fld.get("primary_country") or {}).get("iso3", "").upper()
            if iso3 in ISO_45:
                add_wire(fld.get("title", ""), fld.get("url", ""), "ReliefWeb / UN OCHA", (fld.get("date") or {}).get("created"), dim="sociological", iso=iso3, kind="primary_official")
    except Exception:
        pass

# ---------------------------------------------------------------------------
# 4. USGS M4.5+ EARTHQUAKES (STRICTLY CLIPPED TO 43-COUNTRY POLYGONS!) + NASA FIRMS
# ---------------------------------------------------------------------------
usgs_raw = http_get_bytes("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson", timeout=10)
usgs_cnt = 0
if usgs_raw:
    try:
        ug = json.loads(usgs_raw.decode("utf-8", "ignore"))
        for f in ug.get("features", []):
            coords = (f.get("geometry") or {}).get("coordinates") or []
            if len(coords) < 2:
                continue
            lon, lat = coords[0], coords[1]
            if not (-18 <= lon <= 78 and -12 <= lat <= 43): continue
            iso_hit = _in_45_countries(lon, lat)
            if not iso_hit:
                continue
            p = f.get("properties") or {}
            mag = p.get("mag")
            if p.get("type") != "earthquake" or not isinstance(mag, (int, float)) or not 4.5 <= mag < 11: continue
            place = clean_text(p.get("place"))
            if not p.get("time"): continue
            obs = utc(p["time"] / 1000.0)
            pt = point(
                lon, lat,
                record_id=f"USGS-{f.get('id', usgs_cnt)}",
                name=f"M{mag} Earthquake · {place}",
                headline=f"USGS M{mag} Seismic Event · {place}",
                country_iso=iso_hit,
                dim="sociological",
                kinetic_type="seismic_hazard",
                signal_kind="usgs_quake", eventtype="earthquake", magnitude=mag,
                corroboration_status="single_source_unverified",
                date=obs[:10],
                observed=obs,
                source="USGS Earthquake Hazards",
                source_url=p.get("url") or "https://earthquake.usgs.gov/",
                detail=f"USGS single-source seismic report in {iso_hit} (Magnitude {mag}, depth {coords[2] if len(coords)>2 else '?'} km) at {place}.",
            )
            if pt:
                signals.append(pt)
                usgs_cnt += 1
                add_wire(f"USGS M{mag} Seismic Event ({iso_hit}): {place}", p.get("url", "https://earthquake.usgs.gov/"), "USGS Seismic", obs, dim="sociological", iso=iso_hit, kind="technical_telemetry", tagged=True)
    except Exception:
        pass

# Full 45-state polygon coverage. One record per coarse cell per UTC day.
# Reserve capacity for less active countries before filling unused slots.
cells={}
for product in ('noaa-20-viirs-c2/csv/J1_VIIRS_C2','suomi-npp-viirs-c2/csv/SUOMI_VIIRS_C2','modis-c6.1/csv/MODIS_C6_1'):
    url=f'https://firms.modaps.eosdis.nasa.gov/data/active_fire/{product}_Global_24h.csv'
    # Never store or print an authenticated FIRMS URL.
    key=os.getenv('NASA_FIRMS_MAP_KEY','')
    dataset={'J1_VIIRS_C2':'VIIRS_NOAA20_NRT','SUOMI_VIIRS_C2':'VIIRS_SNPP_NRT','MODIS_C6_1':'MODIS_NRT'}[product.split('/')[-1]]
    raw=b''
    if re.fullmatch('[a-zA-Z0-9_-]+',key):
        raw=http_get_bytes(f'https://firms.modaps.eosdis.nasa.gov/api/area/csv/{key}/{dataset}/-18,-12,78,43/1',timeout=15)
    if not raw.startswith(b'latitude,longitude,'):
        raw=http_get_bytes(url,timeout=30)
    if not raw.startswith(b'latitude,longitude,'):continue
    sensor='VIIRS' if 'VIIRS' in product else 'MODIS'
    for r in csv.DictReader(io.StringIO(raw.decode('utf-8','ignore'))):
        try:
            lat,lon,frp=float(r['latitude']),float(r['longitude']),float(r['frp'])
            if not (-18<=lon<=78 and -12<=lat<=43 and 0<frp<1e6):continue
            conf=r.get('confidence','').lower()
            if sensor=='VIIRS' and conf not in ('n','h','nominal','high'):continue
            if sensor=='MODIS' and float(conf)<50:continue
            iso=_in_45_countries(lon,lat)
            if not iso:continue
            t=r['acq_time'].zfill(4)
            obs=stamp(f"{r['acq_date']}T{t[:2]}:{t[2:]}:00Z")
            if not obs or time.time()-datetime.fromisoformat(obs.replace('Z','+00:00')).timestamp()>86400:continue
            cell=(iso,math.floor(lat*4),math.floor(lon*4),r['acq_date'])
            if cell in cells and cells[cell]['properties']['frp_mw']>=frp:continue
            cells[cell]=point(lon,lat,record_id=f"FIRMS-{sensor}-{obs}-{lat}-{lon}",
                name=f'Thermal Anomaly ({iso})',headline=f'{sensor} · {frp:g} MW · {iso}',
                dim='military',country_iso=iso,frp_mw=frp,kinetic_type='thermal_anomaly',signal_kind='firms_thermal',
                corroboration_status='single_source_unverified',date=obs[:10],observed=obs,
                source='NASA FIRMS '+sensor,source_type='technical_telemetry',source_url=url,
                detail='Rapid Signal · Treat With Caution. Wildfires, agricultural burning and industrial flares are common. A thermal anomaly alone cannot confirm a strike.')
        except (KeyError,ValueError,TypeError):continue
thermal=balanced(sorted(cells.values(),key=lambda f:-f['properties']['frp_mw']),lambda f:f['properties']['country_iso'],430)
def countries(features):
    c=Counter(f['properties']['country_iso'] for f in features)
    return {iso:c[iso] for iso in sorted(ISO_45)}
def publish(path,obj):
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(obj,separators=(',',':'),ensure_ascii=False,allow_nan=False))
    tmp.replace(path)

if thermal:
    print('FIRMS by ISO',countries(thermal))
    for path in ('data/v1/geo/firms.geojson','snapshots/geo/firms.geojson'):
        publish(ROOT/path,dict(type='FeatureCollection',features=thermal,generated_at=utc(),counts=countries(thermal)))
    signals.extend(thermal)
if signals and (gdelt or usgs_cnt or thermal):
    write('live-signals',signals,mode='live',counts=dict(gdelt=gdelt_cnt,usgs=usgs_cnt,firms=len(thermal)),coverage=countries(signals))
    publish(ROOT/'data/v1/events/live-signals.geojson',json.loads((OUT/'live-signals.geojson').read_text()))

selected=balanced(sorted(wire_items,key=lambda item:item['published'],reverse=True),lambda r:r['source'],150)
selected.sort(key=lambda item:item['published'],reverse=True)
if selected:
    wire=dict(generated_at=utc(),as_of=utc(),mode='live',active_sources=len(active_sources),registry_rss_polled=registry_count,
              total_sources_polled=len(rss_feeds)+3+int(bool(appname)),sources_list=sorted(active_sources),items=selected)
    for path in (OUT/'rapid-wire.json',ROOT/'snapshots/rapid-wire.json'):
        publish(path,wire)
print(f'rapid-wire: {len(selected)} items, {len(active_sources)} active sources, {registry_count} RSS registry endpoints')
print(f'live-signals: {len(signals)} records (gdelt={gdelt_cnt}, usgs={usgs_cnt}, firms={len(thermal)})')
