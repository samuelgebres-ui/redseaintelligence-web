#!/usr/bin/env python3
"""
Build full Afro-Eurasia Admin-1 boundaries, Admin-1 region labels, and Major/Secondary Roads
from Natural Earth 1:10m (public domain) across ALL 148 Afro-Eurasian countries.
Normalizes One-Somalia (SOL -> SOM) and simplifies geometries for fast WebGL rendering.
"""
import json
import math
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
GEO = ROOT / "data/v1/geo"
FLAGS_GEO = GEO / "sovereign-flags-afro-eurasia.geojson"
NE_ADM1 = pathlib.Path("/tmp/ne10m/ne_10m_admin_1.geojson")
NE_ROADS = pathlib.Path("/tmp/ne10m/ne_10m_roads.geojson")

OUT_ADM1 = GEO / "admin1-afro-eurasia.geojson"
OUT_ADM1_LBL = GEO / "admin1-labels-afro-eurasia.geojson"
OUT_ROADS = GEO / "roads-afro-eurasia.geojson"

ISO_NORM = {
    "SOL": "SOM",
    "SDS": "SSD",
    "KOS": "SRB",
    "CYN": "CYP",
    "PSX": "PSE",
    "SAH": "ESH",
    "KAS": "IND",
}

def perp_dist(pt, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    if dx == 0 and dy == 0:
        return math.hypot(pt[0] - a[0], pt[1] - a[1])
    t = max(0.0, min(1.0, ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / (dx * dx + dy * dy)))
    return math.hypot(pt[0] - (a[0] + t * dx), pt[1] - (a[1] + t * dy))

def dp_simplify(pts, eps):
    if len(pts) <= 3:
        return pts
    # Iterative Douglas-Peucker to avoid recursion limits
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        s, e = stack.pop()
        if e - s <= 1:
            continue
        max_d = -1.0
        idx = -1
        a, b = pts[s], pts[e]
        for i in range(s + 1, e):
            d = perp_dist(pts[i], a, b)
            if d > max_d:
                max_d = d
                idx = i
        if max_d > eps and idx != -1:
            keep[idx] = True
            stack.append((s, idx))
            stack.append((idx, e))
    return [pts[i] for i, k in enumerate(keep) if k]

def simplify_ring(ring, eps=0.04, ndigits=2):
    if len(ring) <= 5:
        out = [[round(p[0], ndigits), round(p[1], ndigits)] for p in ring]
    else:
        simp = dp_simplify(ring, eps)
        out = []
        for p in simp:
            rp = [round(p[0], ndigits), round(p[1], ndigits)]
            if not out or out[-1] != rp:
                out.append(rp)
    if len(out) >= 2 and out[0] != out[-1]:
        out.append(out[0])
    if len(out) < 4:
        return None
    return out

def simplify_poly_geom(geom, eps=0.04, ndigits=2):
    gt = geom.get("type")
    coords = geom.get("coordinates")
    if gt == "Polygon":
        rings = [r for r in (simplify_ring(rg, eps, ndigits) for rg in coords) if r]
        return {"type": "Polygon", "coordinates": rings} if rings else None
    if gt == "MultiPolygon":
        polys = []
        for poly in coords:
            rings = [r for r in (simplify_ring(rg, eps, ndigits) for rg in poly) if r]
            if rings:
                polys.append(rings)
        if not polys:
            return None
        return {"type": "Polygon", "coordinates": polys[0]} if len(polys) == 1 else {"type": "MultiPolygon", "coordinates": polys}
    return None

def simplify_line_geom(geom, eps=0.05, ndigits=2):
    gt = geom.get("type")
    coords = geom.get("coordinates")
    def clean_line(line):
        simp = dp_simplify(line, eps) if len(line) > 3 else line
        out = []
        for p in simp:
            rp = [round(p[0], ndigits), round(p[1], ndigits)]
            if not out or out[-1] != rp:
                out.append(rp)
        return out if len(out) >= 2 else None
    if gt == "LineString":
        cl = clean_line(coords)
        return {"type": "LineString", "coordinates": cl} if cl else None
    if gt == "MultiLineString":
        lines = [cl for cl in (clean_line(ln) for ln in coords) if cl]
        if not lines:
            return None
        return {"type": "LineString", "coordinates": lines[0]} if len(lines) == 1 else {"type": "MultiLineString", "coordinates": lines}
    return None

def main():
    flags = json.loads(FLAGS_GEO.read_text(encoding="utf-8"))
    afro_isos = {str(f["properties"].get("iso3") or f["properties"].get("iso_a3") or f["properties"].get("country_iso") or "").upper() for f in flags["features"]}
    afro_isos.discard("")
    afro_isos.update(["ESH", "CYP", "TWN", "HKG", "MAC", "SGP", "BRN", "TLS", "MDV", "MUS", "SYC", "COM", "CPV", "STP"])

    # 1. Build ALL Afro-Eurasia Admin-1 polygons + labels
    raw_adm1 = json.loads(NE_ADM1.read_text(encoding="utf-8"))
    adm1_feats = []
    lbl_feats = []
    isos_hit = set()
    for f in raw_adm1["features"]:
        p = f.get("properties") or {}
        iso_raw = str(p.get("adm0_a3") or p.get("iso_a3") or "").strip().upper()
        iso = ISO_NORM.get(iso_raw, iso_raw)
        if iso not in afro_isos:
            continue
        geom = f.get("geometry")
        if not geom:
            continue
        name = str(p.get("name") or p.get("gn_name") or "").strip()
        if not name:
            continue
        sg = simplify_poly_geom(geom, eps=0.045, ndigits=2)
        if not sg:
            continue
        isos_hit.add(iso)
        adm1_feats.append({
            "type": "Feature",
            "properties": {
                "name": name,
                "country_iso": iso,
                "type_en": str(p.get("type_en") or "Region"),
            },
            "geometry": sg,
        })
        lat, lon = p.get("latitude"), p.get("longitude")
        if isinstance(lat, (int, float)) and isinstance(lon, (int, float)):
            lbl_feats.append({
                "type": "Feature",
                "properties": {
                    "name": name,
                    "country_iso": iso,
                },
                "geometry": {"type": "Point", "coordinates": [round(lon, 3), round(lat, 3)]},
            })

    OUT_ADM1.write_text(json.dumps({"type": "FeatureCollection", "features": adm1_feats}, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    OUT_ADM1_LBL.write_text(json.dumps({"type": "FeatureCollection", "features": lbl_feats}, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(f"Admin-1: {len(adm1_feats)} units across {len(isos_hit)} countries ({OUT_ADM1.stat().st_size/1024/1024:.2f} MB), Labels: {len(lbl_feats)} ({OUT_ADM1_LBL.stat().st_size/1024:.0f} KB)")
    print("Check KAZ:", sum(1 for x in adm1_feats if x["properties"]["country_iso"] == "KAZ"),
          "MNG:", sum(1 for x in adm1_feats if x["properties"]["country_iso"] == "MNG"),
          "UZB:", sum(1 for x in adm1_feats if x["properties"]["country_iso"] == "UZB"),
          "CHN:", sum(1 for x in adm1_feats if x["properties"]["country_iso"] == "CHN"),
          "RUS:", sum(1 for x in adm1_feats if x["properties"]["country_iso"] == "RUS"),
          "GHA:", sum(1 for x in adm1_feats if x["properties"]["country_iso"] == "GHA"))

    # 2. Build Afro-Eurasia Major & Secondary Roads
    raw_roads = json.loads(NE_ROADS.read_text(encoding="utf-8"))
    road_feats = []
    for f in raw_roads["features"]:
        p = f.get("properties") or {}
        cont = str(p.get("continent") or "")
        if cont not in ("Asia", "Europe", "Africa"):
            continue
        rtype = str(p.get("type") or "Road")
        sr = int(p.get("scalerank") or 8)
        # Keep all Major/Secondary Highways & Beltways; also keep Roads with scalerank <= 7 (essential for Mongolia/Kazakhstan/Sahara)
        if rtype in ("Ferry Route", "Ferry, seasonal"):
            continue
        if rtype not in ("Major Highway", "Secondary Highway", "Beltway") and sr > 7:
            continue
        sg = simplify_line_geom(f.get("geometry") or {}, eps=0.04, ndigits=2)
        if not sg:
            continue
        road_feats.append({
            "type": "Feature",
            "properties": {
                "t": "M" if rtype in ("Major Highway", "Beltway") else "S",
                "sr": sr,
            },
            "geometry": sg,
        })

    OUT_ROADS.write_text(json.dumps({"type": "FeatureCollection", "features": road_feats}, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(f"Roads: {len(road_feats)} segments across Africa/Europe/Asia ({OUT_ROADS.stat().st_size/1024/1024:.2f} MB)")

if __name__ == "__main__":
    main()
