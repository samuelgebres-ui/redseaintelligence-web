#!/usr/bin/env python3
"""
Deterministic Builder: Lean Afro-Eurasia Admin-1 Sub-District Boundaries.
Combines real Admin-1 geometries across Afro-Eurasia from:
  1. ../Red Sea Intelligence Website/data/v1/geo/admin1-substate-horn.geojson (43 countries, 920 units)
  2. ../Red Sea Intelligence Website/data/prefetch/geo/ne_50m_admin_1_states_provinces.geojson
     (Afro-Eurasia countries not already present: CHN, IDN, IND, RUS, ZAF — 5 countries, 194 units)

Output: data/v1/geo/admin1-afro-eurasia.geojson (< 3.5 MB, 3-decimal coordinates,
        properties: name, country_iso, admin1_code).
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
PREFETCH_ROOT = ROOT.parent / "Red Sea Intelligence Website"
ADMIN1_HORN = PREFETCH_ROOT / "data/v1/geo/admin1-substate-horn.geojson"
NE_ADM1 = PREFETCH_ROOT / "data/prefetch/geo/ne_50m_admin_1_states_provinces.geojson"
OUT = ROOT / "data/v1/geo/admin1-afro-eurasia.geojson"

# Non-Afro-Eurasian countries in Natural Earth 50m Admin-1 to exclude
NON_AFRO_EURASIA_ISOS = {"AUS", "BRA", "CAN", "USA"}
MAX_SIZE_BYTES = int(3.5 * 1024 * 1024)


def clean_ring(ring, ndigits=3):
    """Round coordinates to ndigits and deduplicate consecutive identical vertices."""
    if not ring:
        return ring
    out = []
    for pt in ring:
        rounded = [round(pt[0], ndigits), round(pt[1], ndigits)]
        if not out or out[-1] != rounded:
            out.append(rounded)
    if len(out) >= 2 and out[0] != out[-1]:
        out.append(out[0])
    # Preserve valid closed ring (>= 4 vertices); fall back to un-deduped rounded ring if tiny
    if len(out) < 4:
        return [[round(pt[0], ndigits), round(pt[1], ndigits)] for pt in ring]
    return out


def clean_geom(geom, ndigits=3):
    gtype = geom.get("type")
    coords = geom.get("coordinates")
    if gtype == "Polygon":
        return {"type": "Polygon", "coordinates": [clean_ring(r, ndigits) for r in coords]}
    if gtype == "MultiPolygon":
        return {
            "type": "MultiPolygon",
            "coordinates": [[clean_ring(r, ndigits) for r in poly] for poly in coords],
        }
    return geom


def main():
    features = []
    seen_isos = set()
    counts = {}

    # 1. Horn / MENA / Sahel / Central-East Africa / South-West Asia Admin-1 (43 countries)
    adm1 = json.loads(ADMIN1_HORN.read_text(encoding="utf-8"))
    for f in adm1.get("features", []):
        p = f.get("properties", {})
        geom = f.get("geometry")
        iso = (p.get("country_iso") or "").strip()
        name = (p.get("name") or "").strip()
        code = (p.get("admin1_code") or p.get("code") or "").strip()
        if not geom or not iso or not name:
            continue
        features.append({
            "type": "Feature",
            "properties": {
                "name": name,
                "country_iso": iso,
                "admin1_code": code,
            },
            "geometry": clean_geom(geom, 3),
        })
        seen_isos.add(iso)
        counts[iso] = counts.get(iso, 0) + 1

    # 2. Afro-Eurasia Admin-1 from Natural Earth 50m (CHN, IDN, IND, RUS, ZAF)
    ne1 = json.loads(NE_ADM1.read_text(encoding="utf-8"))
    for f in ne1.get("features", []):
        p = f.get("properties", {})
        geom = f.get("geometry")
        iso = (p.get("adm0_a3") or p.get("iso_a3") or "").strip()
        if not geom or not iso or iso in NON_AFRO_EURASIA_ISOS or iso in seen_isos:
            continue
        name = (p.get("name") or "").strip()
        code = (p.get("iso_3166_2") or p.get("adm1_code") or p.get("code_hasc") or "").strip()
        if not name:
            continue
        features.append({
            "type": "Feature",
            "properties": {
                "name": name,
                "country_iso": iso,
                "admin1_code": code,
            },
            "geometry": clean_geom(geom, 3),
        })
        counts[iso] = counts.get(iso, 0) + 1

    fc = {"type": "FeatureCollection", "features": features}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(fc, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")

    size_bytes = OUT.stat().st_size
    size_mb = size_bytes / (1024.0 * 1024.0)
    assert size_bytes < MAX_SIZE_BYTES, f"Output exceeds 3.5 MB limit: {size_mb:.2f} MB"
    print(f"Wrote {len(features)} Admin-1 polygons across {len(counts)} countries ({size_mb:.2f} MB / {size_bytes:,} bytes) -> {OUT}")


if __name__ == "__main__":
    main()
