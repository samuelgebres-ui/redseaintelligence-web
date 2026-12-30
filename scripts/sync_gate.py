"""Validate immutable production inputs and allow-list outputs for Git and R2."""
import hashlib
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

LIVE = Path('data/v1/live')
FILES = ['ships-live.geojson', 'flights-live.geojson', 'rapid-wire.json',
         'weather-marine.json', 'live-signals.geojson', 'cisa-kev-infra.json']
MONTH = [Path('data/v1/events') / f'ucdp-43-{n}' for n in ('events.geojson','rollups.json')]

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

def load(path):
    return json.loads(path.read_bytes(), parse_constant=lambda n: require(False,n))

def inputs(scope):
    LIVE.mkdir(parents=True, exist_ok=True)
    Path('data/v1/events').mkdir(exist_ok=True)
    Path('snapshots/geo').mkdir(parents=True, exist_ok=True)
    for name, digest in load(Path('scripts/public-inputs.json')).items():
        if scope!='geo' and name.startswith(('snapshots/', 'data/')) and not (
                scope=='live' and name=='data/v1/geo/admin1-substate-horn.geojson'):
            continue
        path=Path(name)
        path.parent.mkdir(parents=True,exist_ok=True)
        if not path.exists():
            fetch_public(name)
        require(hashlib.sha256(path.read_bytes()).hexdigest()==digest, 'Unexpected edition '+name)
    rows=load(Path('config/source-registry-v1.3.json'))['sources']
    for kind in ('x_tracker','telegram_osint'):
        group=[r for r in rows if r['channel_type']==kind]
        require(group and all(r.get('compliance_hold')==1 and r.get('enabled')==0 for r in group),kind)
        print(kind,len(group),'held, disabled')
    m=load(Path('config/map-layers-manifest.json'))
    require(m['one_somalia_iso']=='SOM' and sorted(m['red_sea_theater_7'])==
            sorted('EGY SDN ERI DJI SOM YEM SAU'.split()), 'Theater membership')

STAMP=re.compile(r'"generated_at"\s*:\s*"([^"]+)"')

class TransientFetch(RuntimeError):
    """HTTP 429 or timeout while downloading a public input."""

def fetch_public(name):
    proc=subprocess.run(
        ['curl','-sS','-L','--max-time','25','--retry','1','--retry-delay','1',
         '-w','%{http_code}','-o',name,'https://redseaintelligence.org/'+name],
        capture_output=True,text=True)
    code=(proc.stdout or '').strip()[-3:]
    err=(proc.stderr or '').strip()
    if proc.returncode==28 or 'timed out' in err.lower() or 'timeout' in err.lower():
        raise TransientFetch(f'download timeout {name}: {err or proc.returncode}')
    if code=='429':
        raise TransientFetch(f'download HTTP 429 {name}')
    if proc.returncode or (code and code!='200'):
        raise RuntimeError(f'download failed {name}: HTTP {code or "?"} {err}'.strip())
    require(Path(name).exists() and Path(name).stat().st_size, f'download empty {name}')

def stamp_of(path):
    with path.open('rb') as fh:
        head=fh.read(768).decode('utf-8','replace')
    match=STAMP.search(head)
    require(match, f'{path}: missing generated_at')
    return datetime.fromisoformat(match.group(1).replace('Z','+00:00'))

def live(path, *, health=False):
    # Freshness always uses the snapshot's generated_at, never filesystem mtime.
    stamp=stamp_of(path) if health else datetime.fromisoformat(load(path)['generated_at'].replace('Z','+00:00'))
    age=(datetime.now(timezone.utc)-stamp).total_seconds()
    detail=f"generated_at={stamp.astimezone(timezone.utc).isoformat()} · age={age/3600:.2f} h"
    require(0<=age<14400, f"{detail} · expected 0 <= age < 4 h")
    doc=load(path)
    require(doc.get('mode','live')=='live',f'baseline or unavailable · {detail}')
    key='features' if path.suffix=='.geojson' else 'marine' if path.name.startswith('weather') else 'items'
    require(doc.get(key) and isinstance(doc[key],(list,dict)), f'missing {key} · {detail}')
    print(path, detail if health else stamp.isoformat())

def run(mode):
    if mode in ('geo','live','hold'):
        try:
            inputs(mode)
        except TransientFetch as e:
            print('::warning::'+str(e))
            sys.exit(75)
    elif mode=='monthly':
        for path,key in zip(MONTH,('features','countries')):
            require(path.stat().st_size<2500000 and load(path).get(key),str(path))
        require(sum(p.stat().st_size for p in MONTH)<2500000,'combined UCDP edition too large')
        subprocess.run(['git','add','--',*MONTH],check=True)
    elif mode in ('stage','health'):
        errors=[]
        for name in FILES[:4] if mode=='health' else FILES:
            path=LIVE/name
            if mode=='stage' and not subprocess.check_output(['git','status','--porcelain','--',path]):
                continue
            try:
                live(path,health=mode=='health')
            except Exception as e:
                errors.append(f'{path}: {e}')
                print('::error::' if mode=='health' else '::warning::',errors[-1])
                if mode=='stage' and not subprocess.run(['git','ls-files','--error-unmatch',path],capture_output=True).returncode:
                    subprocess.run(['git','restore','--',path],check=True)
                continue
            if mode=='stage':
                subprocess.run(['git','add','--',path],check=True)
        if mode=='health' and errors:
            if os.environ.get('GITHUB_STEP_SUMMARY'):
                with open(os.environ['GITHUB_STEP_SUMMARY'],'a',encoding='utf-8') as summary:
                    print('### Live feed freshness failures',file=summary)
                    for error in errors:
                        print(f'- `{error}`',file=summary)
            sys.exit('Freshness failed: '+' | '.join(errors))
    else:
        sys.exit('Unknown check')

if __name__=='__main__':
    run(sys.argv[1])
