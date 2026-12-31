import json, os, urllib.request, time, math
from datetime import datetime, timezone
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'data/v1/live'
OUT.mkdir(exist_ok=True)
def utc(ts=None):
    return datetime.fromtimestamp(time.time() if ts is None else ts,timezone.utc).isoformat(timespec='seconds').replace('+00:00','Z')

def fetch(url,key=None):
    if os.getenv('RSI_OFFLINE') or key and not os.getenv(key):
        return {}
    headers={'User-Agent':'RedSeaIntelligence/2.5','Accept':'application/json'}
    if key:
        headers['Authorization']='Bearer '+os.environ[key]
    try:
        with urllib.request.urlopen(urllib.request.Request(url,headers=headers),timeout=10) as response:
            return json.load(response)
    except (ValueError,OSError) as e:
        print(url.split('/')[2],type(e).__name__,getattr(e,'code',''))
        return {}

def point(x,y,*,world=False,**props):
    x,y=float(x),float(y)
    if not ((-180<=x<=180 and -90<=y<=90) if world else (-18<=x<=78 and -12<=y<=43)):
        return None
    return dict(type='Feature',geometry=dict(type='Point',coordinates=[x,y]),properties=props)

def write(name,features,**metadata):
    features=[f for f in features if f]
    obj=dict(type='FeatureCollection',generated_at=utc(),features=features,**metadata)
    tmp=OUT/(name+'.tmp')
    tmp.write_text(json.dumps(obj,allow_nan=False,separators=(',',':')))
    tmp.replace(OUT/(name+'.geojson'))
    print(name,len(features),metadata.get('mode',''))

def balanced(rows, key, limit):
    """Take one ranked item from every occupied bucket before taking seconds."""
    from collections import defaultdict, deque
    groups=defaultdict(deque)
    for row in rows:
        groups[key(row)].append(row)
    active=deque(groups.values())
    selected=[]
    while active and len(selected)<limit:
        group=active.popleft()
        selected.append(group.popleft())
        if group:
            active.append(group)
    return selected
