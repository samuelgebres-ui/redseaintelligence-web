#!/usr/bin/env python3
"""Publish a complete Frontlines.et edition, or leave the previous one intact."""
from collections import Counter, defaultdict
from datetime import date, datetime, timezone
from pathlib import Path
from queue import Queue, Empty
from tempfile import TemporaryDirectory
from threading import Thread
from time import monotonic
from urllib.request import Request, urlopen
import json
import math
import os
import unicodedata

from frontlines_events import normalize_events, source_link

ROOT = Path(__file__).resolve().parents[1] / 'data/v1'
BASE = 'https://frontlines.et/data/'
FEEDS = ('latest', 'control', 'events', 'sources', 'actors', 'alliances', 'unverified-reports')
CREDIT = 'Frontlines.et · UCDP GED (CC BY 4.0) · OCHA Ethiopia COD-AB (CC BY-IGO)'
SOURCE = BASE + 'control.json'
CAUTION = 'Attributed OSINT — Treat With Caution'
# These codes identify the publisher's reported actors, not default territorial assignments.
ACTORS = {
    'endf': ('ENDF', 'Ethiopian National Defense Force', '#FF805D'),
    'tdf': ('TDF', 'Tigray Defense Forces', '#2DD4BF'),
    'tplf': ('TPLF', 'Tigray People’s Liberation Front', '#38BDF8'),
    'tigray-peace-forces': ('TPF', 'Tigray Peace Forces', '#D8B4FE'),
    'fano': ('FANO', 'Amhara Fano', '#A3E635'),
    'afnm': ('AFNM', 'Amhara Fano National Movement', '#4ADE80'),
    'ola': ('OLA', 'Oromo Liberation Army', '#A78BFA'),
    'onlf': ('ONLF', 'Ogaden National Liberation Front', '#F472B6'),
    'afar-armed-groups': ('ARDUF', 'Afar armed opposition groups (ARDUF)', '#FACC15'),
    'amhara-regional-forces': ('AMHARA_RF', 'Amhara regional forces', '#60A5FA'),
    'oromia-regional-forces': ('OROMIA_RF', 'Oromia regional forces', '#F0ABFC'),
    'afar-regional-forces': ('AFAR_RF', 'Afar regional forces', '#FCD34D'),
    'somali-regional-forces': ('SOMALI_RF', 'Somali regional forces (Ethiopia)', '#5EEAD4'),
}
ALIASES = {'tpf':'tigray-peace-forces', 'arduf':'afar-armed-groups'}


def fetch_all(budget=20):
    """One deadline for the whole batch, including DNS and slow streaming responses."""
    deadline = monotonic() + budget
    results = Queue()

    def fetch(name):
        try:
            request = Request(BASE + name + '.json', headers={'Accept':'application/json',
                              'User-Agent':'RSI-Frontlines-Snapshot/1.0'})
            with urlopen(request, timeout=budget) as response:
                body = response.read(25 * 1024 * 1024 + 1)
                if len(body) > 25 * 1024 * 1024:
                    raise ValueError('Oversized response')
                results.put((name, json.loads(body)))
        except Exception as exc:
            results.put((name, exc))

    for name in FEEDS:
        Thread(target=fetch, args=(name,), daemon=True).start()
    batch = {}
    for _ in FEEDS:
        name, value = results.get(timeout=max(0, deadline - monotonic()))
        if isinstance(value, Exception) or not value:
            raise ValueError('Missing or invalid feed: ' + name)
        batch[name] = value
    return batch


def norm(value):
    return ''.join(c for c in unicodedata.normalize('NFKD', str(value or '')).casefold()
                   if c.isalnum())


def control_index(boundaries, raw):
    # The upstream ET... identifier is OCHA ADM3_SRCID, not RSI's ETH.... P-code.
    codes, names = {}, defaultdict(set)
    for f in boundaries:
        p = f['properties']
        code = p['ADM3_PCODE']
        for key in (code, p.get('ADM3_SRCID')):
            if key:
                if key in codes and codes[key] != code:
                    raise ValueError('Ambiguous district code')
                codes[key] = code
        names[norm(p['ADM3_NAME'])].add(code)
    matched = {}
    for key, rows in raw.items():
        candidates = names.get(norm(key), set())
        code = codes.get(key)
        if not code and len(candidates) == 1:
            code = next(iter(candidates))
        if not code or code in matched or not isinstance(rows, list):
            raise ValueError('Unmatched or ambiguous control record')
        matched[code] = rows
    return matched


def confidence(grade):
    # Frontlines.et methodology: B may have exactly one independent source.
    if grade == 'A':
        return 'verified_multi_source'
    if grade == 'B':
        return 'verified_single_source'
    return 'single_source_unverified'


def periods(raw, sources, quarantine):
    output = {}
    for code, rows in raw.items():
        history = []
        for row in sorted(rows, key=lambda item: item['start']):
            grade, status = row.get('grade'), row['status']
            start, end = row['start'], row.get('end')
            if end and date.fromisoformat(end) <= date.fromisoformat(start):
                raise ValueError('Invalid control interval')
            date.fromisoformat(start)
            ids = row.get('sources') or []
            if any(str(k) not in sources for k in ids):
                raise ValueError('Missing control citation')
            if grade in ('C','D'):
                quarantine.append(dict(adm3_pcode=code, grade=grade, date=start, source_ids=ids,
                    source='Frontlines.et', source_url=SOURCE, source_type='control claim',
                    corroboration_status=confidence(grade), counts_in_totals=False, badge=CAUTION))
                continue
            if status == 'unknown':
                # An explicit lapse ends coverage. It is not a new assertion.
                history.append(dict(start=start, end=end, status='unknown'))
                continue
            if grade not in ('A','B') or not ids or status not in ('controlled','contested'):
                raise ValueError('Unsupported control assertion')
            slugs = list(dict.fromkeys(ALIASES.get(s,s) for s in
                         [row.get('actor'), *row.get('contested_by', [])] if s))
            if not slugs or any(s not in ACTORS for s in slugs):
                raise ValueError('Unmapped actor in control feed')
            contested = status == 'contested' or len(slugs) > 1
            actor, label, color = ACTORS[slugs[0]]
            if contested:
                actor, color = 'CONTESTED', '#F59E0B'
                label = 'Contested · ' + ' / '.join(ACTORS[s][0] for s in slugs)
            history.append(dict(start=start, end=end, status=status, actor_code=actor,
                actor_label=label, color=color, actor_ids=slugs, grade=grade,
                inferred=bool(row.get('inferred')), corroboration_status=confidence(grade),
                source_ids=ids, source='Frontlines.et', source_url=SOURCE,
                source_type='district control assessment', as_of_utc=start+'T00:00:00Z'))
        output[code] = history
    return output


def ring_area(ring):
    # Spherical area in km² on the authalic sphere; Ethiopia does not cross 180°.
    return abs(sum(math.radians(b[0] - a[0]) *
                   (math.sin(math.radians(a[1])) + math.sin(math.radians(b[1])))
                   for a,b in zip(ring, ring[1:]))) * 6371.0072**2 / 2


def geometry(g):
    if g['type'] not in ('Polygon', 'MultiPolygon'):
        raise ValueError('Unexpected district geometry')
    polygons = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    area, shapes = 0, []
    for polygon in polygons:
        rings = []
        for i, ring in enumerate(polygon):
            area += (-1 if i else 1) * ring_area(ring)
            rounded = []
            for x,y in ring:
                point = (round(x,4), round(y,4))
                if not rounded or point != rounded[-1]:
                    rounded.append(point)
            if len(set(rounded)) < 3 or rounded[0] != rounded[-1]:
                raise ValueError('Broken district ring')
            rings.append(rounded)
        shapes.append(rings)
    if not area > 0:
        raise ValueError('Invalid area')
    return {'type':'MultiPolygon', 'coordinates':shapes}, round(area,2)


def districts(boundaries, histories, as_of):
    features = []
    for f in boundaries:
        p = f['properties']
        code = p['ADM3_PCODE']
        history = histories.get(code, [])
        active = [r for r in history if r['start'] <= as_of and (not r['end'] or as_of < r['end'])]
        if len(active) > 1:
            raise ValueError('Overlapping control intervals')
        shape, area = geometry(f['geometry'])
        props = {k.lower():p[k] for k in ('ADM3_PCODE','ADM3_SRCID','ADM3_NAME','ADM2_NAME','ADM1_NAME')}
        props.update(country_iso='ETH', area_km2=area, actor_code=None, actor_label=None, color=None,
                     grade=None, as_of_utc=None, corroboration_status='unassessed', source='Frontlines.et',
                     source_url=SOURCE, source_type='district coverage', status='unknown')
        if active and active[0]['status'] != 'unknown':
            props.update(active[0])
        features.append(dict(type='Feature', properties=props, geometry=shape))
    return dict(type='FeatureCollection', attribution=CREDIT, as_of=as_of, features=features)


def normalize(batch, boundaries):
    latest, sources = batch['latest'], batch['sources']
    generated = datetime.fromisoformat(latest['generated_at'].replace('Z','+00:00')).astimezone(timezone.utc)
    if len(boundaries) != 1148 or len({f['properties']['ADM3_PCODE'] for f in boundaries}) != 1148:
        raise ValueError('Incomplete OCHA boundary collection')
    events, strikes, claims = normalize_events(batch['events'], sources, batch['unverified-reports'])
    histories = periods(control_index(boundaries, batch['control']), sources, claims)
    geo = districts(boundaries, histories, generated.date().isoformat())
    actors = {a['slug']:dict(name=a['names']['en'], type=a['type']) for a in batch['actors']}
    alliances = []
    for item in batch['alliances']:
        grade = item.get('grade')
        row = {k:item.get(k) for k in ('actors','relation','start','end','grade','sources')}
        row.update(source='Frontlines.et', source_url=BASE+'alliances.json', source_type='actor relationship',
                   corroboration_status=confidence(grade), counts_in_totals=False)
        if grade not in ('A','B'):
            row['badge'] = CAUTION
        alliances.append(row)
    directory = {k:dict(url=source_link(v['url']), source_type=v['outlet_type'],
                        language=v.get('language'), source='Frontlines.et',
                        source_url=BASE+'sources.json') for k,v in sources.items()}
    stats = Counter(f['properties']['actor_code'] or 'UNASSESSED' for f in geo['features'])
    meta = dict(source='Frontlines.et', attribution=CREDIT, generated_at=generated.isoformat(),
                latest_change=latest.get('latest_change'), latest_event_id=latest.get('latest_event_id'),
                endpoints={name:BASE+name+'.json' for name in FEEDS}, actors=actors,
                methodology='https://frontlines.et/en/methodology/',
                boundaries='https://data.humdata.org/dataset/cod-ab-eth',
                ucdp='https://ucdp.uu.se/downloads/', license='https://creativecommons.org/licenses/by/4.0/',
                modifications='Normalized records and OCHA P-code crosswalk. Coordinates rounded to four decimals. Approximate spherical areas.',
                woredas=len(boundaries), matched=len(histories), by_actor=dict(stats),
                inferred=sum(bool(f['properties'].get('inferred')) for f in geo['features']),
                events=len(events), strikes=len(strikes), quarantined=len(claims))
    if not events or not histories or not directory:
        raise ValueError('Incomplete edition')
    return {'frontlines-et/'+k+'.json':v for k,v in dict(control=histories,events=events,
            strikes=strikes,alliances=alliances,sources=directory,meta=meta,
            **{'unverified-reports':claims}).items()} | {'geo/eth-control-admin3.geojson':geo}


def publish(root, files):
    # Prepare every file before replacing any. The edition marker is written last.
    meta = 'frontlines-et/meta.json'
    with TemporaryDirectory(dir=root) as tmp:
        tmp = Path(tmp)
        for name,value in files.items():
            dest = tmp/name
            dest.parent.mkdir(exist_ok=True)
            dest.write_text(json.dumps(value,ensure_ascii=False,allow_nan=False,separators=(',',':'))+'\n', encoding='utf-8')
            if dest.stat().st_size > 25*1024*1024:
                raise ValueError('Asset too large')
        saved = {}
        try:
            for name in sorted(files,key=lambda n:n==meta):
                dest = root/name
                dest.parent.mkdir(exist_ok=True)
                if dest.exists():
                    backup = tmp/(dest.name+'.previous')
                    os.link(dest,backup)
                    saved[dest] = backup
                else:
                    saved[dest] = None
                os.replace(tmp/name,dest)
        except OSError:
            for dest,backup in saved.items():
                if backup:
                    os.replace(backup,dest)
                else:
                    dest.unlink(missing_ok=True)
            raise


def main(root=ROOT):
    try:
        batch = fetch_all()
    except (Empty, ValueError, OSError) as exc:
        print('Frontlines.et unavailable · retained cached edition ('+(str(exc) or 'timeout')+')')
        return 0
    with (root/'geo/eth-woredas-admin3.geojson').open(encoding='utf-8') as file:
        boundaries = json.load(file)['features']
    files = normalize(batch, boundaries)
    meta = files['frontlines-et/meta.json']
    previous = root/'frontlines-et/meta.json'
    if previous.exists() and json.loads(previous.read_text())['generated_at'] > meta['generated_at']:
        print('Earlier upstream edition · retained cache')
        return 0
    publish(root, files)
    print(meta['generated_at'],meta['by_actor'],meta['strikes'],'strikes')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
