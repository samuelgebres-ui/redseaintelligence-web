"""Refresh the offline input only. Requires mapshaper 0.8.41, shapely 2.0.7.
Supply a directory with <iso lowercase>.zip (HDX cod-ab-<iso> GeoJSON
archives) and areas.json (PA Ministry of Planning, Oslo 2004 via HDX,
https://services.arcgis.com/PreAgUje3h7wiyyM/arcgis/rest/services/Oslo_Areas/FeatureServer/0/query?where=1%3D1&outFields=*&outSR=4326&f=geojson).
"""
import gzip
import json
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

from shapely import set_precision, union_all
from shapely.ops import polygonize
from shapely.geometry import shape, mapping

ROOT = Path(__file__).resolve().parent
LEVELS = dict(syr=3, irq=2, lbn=2, isr=1, pse=2, irn=1, pak=3, afg=1)


def prepare(folder):
    rows = []
    for iso, level in LEVELS.items():
        with zipfile.ZipFile(folder / (iso + '.zip')) as archive:
            features = json.load(archive.open(f'{iso}_admin{level}.geojson'))['features']
        if iso == 'pse':
            features = [f for f in features if f['properties']['adm1_name'] == 'Gaza Strip']
            for f in json.loads((folder / 'areas.json').read_text())['features']:
                name = f['properties']['CLASS']
                if name in ('AREA (A)', 'AREA (B)', 'Inferred AREA (C)'):
                    f['properties'] = dict(adm1_name='West Bank', adm2_name=name,
                                           adm2_pcode='Oslo-' + name[-2])
                    features.append(f)
        # Simplify shared arcs together before snapping to the publication grid.
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / 'source.geojson'
            path.write_text(json.dumps(dict(type='FeatureCollection', features=features)))
            out = path.with_name('out.geojson')
            interval = 'interval=65m' if iso == 'pse' else 'interval=600m'
            subprocess.run(['mapshaper', str(path), '-simplify', 'dp', interval,
                            'keep-shapes', '-clean', 'gap-fill-area=0', '-o', str(out)], check=True)
            records = json.loads(out.read_text())['features']
            shapes = [set_precision(shape(f['geometry']).buffer(0), .001) for f in records]
            if iso in ('pse', 'pak'):
                # Node all rounded edges together. Assign shared slivers once,
                # preserving explicit Oslo A/B before inferred C.
                edges = union_all([g.boundary for g in shapes], grid_size=.001)
                pieces = [[] for _ in shapes]
                for face in polygonize(edges):
                    point = face.representative_point()
                    for index, region in enumerate(shapes):
                        if region.covers(point):
                            pieces[index].append(face)
                            break
                shapes = [union_all(parts) for parts in pieces]
            for f, geom in zip(records, shapes):
                p = f['properties']
                if geom.is_empty or not geom.is_valid:
                    raise ValueError(p)
                rows.append([iso.upper(), p[f'adm{level}_pcode'], p['adm1_name'],
                             p.get('adm2_name'), p[f'adm{level}_name'], mapping(geom)])
    rows = json.loads(json.dumps(rows), parse_float=lambda x: round(float(x), 3))
    raw = json.dumps(rows, separators=(',', ':')).encode()
    (ROOT / 'geo/middle-east-boundaries.json.gz').write_bytes(gzip.compress(raw, mtime=0))


if __name__ == '__main__':
    prepare(Path(sys.argv[1]))
