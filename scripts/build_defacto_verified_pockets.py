#!/usr/bin/env python3
"""
Deterministic Builder: Verified / Groundline Baseline De Facto Operational Pockets
(data/v1/geo/defacto-verified-pockets.geojson) — Hard Border Accuracy Audit as of 2027-01-01.

Derives 100% real sub-national polygons using highest available administrative precision:
  - Admin-3 (Woredas): Ethiopia (ETH) via eth-woredas-admin3.geojson (1,148 woredas)
  - Admin-2 (Districts/Localities/Counties): Sudan (SDN, 188), South Sudan (SSD, 78),
    Somalia (SOM, 91), Yemen (YEM, 335) via priority-subunits.geojson (topologically dissolved)
  - Admin-1 (Provinces/Governorates/States): Extended conflict theaters
    (CAF, TCD, COD, MLI, BFA, NER, NGA, LBY, SYR, IRQ, LBN, PSE, AFG, PAK) via
    admin1-substate-horn.geojson

ZERO synthetic shapes (no circles, rectangles, or bounding boxes).
STRICT SOVEREIGNTY INVARIANT: 0 non-EDF pockets inside Eritrea (ISO: ERI).
All Somalia regions strictly use unified ISO: SOM.
ARDUF strictly inside ETH.
Output constrained to < 2.8 MB with 3-decimal rounded coordinates.
"""
from collections import Counter, defaultdict
import json
import math
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
PREFETCH_ROOT = ROOT.parent / "Red Sea Intelligence Website"
ADMIN1_PATH = PREFETCH_ROOT / "data/v1/geo/admin1-substate-horn.geojson"
ADMIN2_PATH = PREFETCH_ROOT / "data/v1/geo/priority-subunits.geojson"
ETH_WOREDAS_PATH = (
    ROOT / "data/v1/geo/eth-woredas-admin3.geojson"
    if (ROOT / "data/v1/geo/eth-woredas-admin3.geojson").exists()
    else PREFETCH_ROOT / "data/v1/geo/eth-woredas-admin3.geojson"
)
OUT = ROOT / "data/v1/geo/defacto-verified-pockets.geojson"

AS_OF = "2027-01-01T00:00:00Z"
ALLOWED_STATUSES = {"verified_multi_source", "frontlines_groundline_baseline"}
MAX_BYTES = int(2.8 * 1024 * 1024)


def round_coords(coords, ndigits=3):
    if not coords:
        return coords
    if isinstance(coords[0], (int, float)):
        return [round(coords[0], ndigits), round(coords[1], ndigits)]
    return [round_coords(c, ndigits) for c in coords]


def simplify_ring(ring, min_step=0.006):
    """Lightweight vertex decimation preserving real irregular sub-national boundaries."""
    if len(ring) <= 8:
        if ring and ring[0] != ring[-1]:
            return ring + [ring[0]]
        return ring
    out = [ring[0]]
    lx, ly = ring[0][0], ring[0][1]
    for pt in ring[1:-1]:
        if abs(pt[0] - lx) >= min_step or abs(pt[1] - ly) >= min_step:
            out.append(pt)
            lx, ly = pt[0], pt[1]
    if out[-1] != out[0]:
        out.append(out[0])
    if len(out) < 4:
        res = list(ring)
        if res[0] != res[-1]:
            res.append(res[0])
        return res
    return out


def clean_geometry(geom, ndigits=3, min_step=0.008):
    gtype = geom["type"]
    if gtype == "Polygon":
        rings = [simplify_ring(round_coords(r, ndigits), min_step) for r in geom["coordinates"]]
        return {"type": "Polygon", "coordinates": rings}
    if gtype == "MultiPolygon":
        polys = [
            [simplify_ring(round_coords(r, ndigits), min_step) for r in poly]
            for poly in geom["coordinates"]
        ]
        return {"type": "MultiPolygon", "coordinates": polys}
    raise ValueError(f"Unsupported geometry type: {gtype}")


def signed_ring_area(pts):
    area2 = 0.0
    for i in range(len(pts) - 1):
        area2 += pts[i][0] * pts[i + 1][1] - pts[i + 1][0] * pts[i][1]
    return 0.5 * area2


def point_in_ring(pt, ring):
    x, y = pt
    inside = False
    n = len(ring) - 1
    for i in range(n):
        x1, y1 = ring[i]
        x2, y2 = ring[i + 1]
        if (y1 > y) != (y2 > y):
            x_int = x1 + (y - y1) * (x2 - x1) / (y2 - y1)
            if x < x_int:
                inside = not inside
    return inside


def approx_area_km2(geom):
    def ring_area(ring):
        if len(ring) < 3:
            return 0.0
        avg_lat = sum(pt[1] for pt in ring) / len(ring)
        cos_lat = math.cos(math.radians(avg_lat))
        area = 0.0
        for i in range(len(ring) - 1):
            x1, y1 = ring[i][0] * 111.32 * cos_lat, ring[i][1] * 110.574
            x2, y2 = ring[i + 1][0] * 111.32 * cos_lat, ring[i + 1][1] * 110.574
            area += x1 * y2 - x2 * y1
        return abs(area) * 0.5

    t = geom.get("type")
    if t == "Polygon":
        c = geom["coordinates"]
        return max(0.0, ring_area(c[0]) - sum(ring_area(h) for h in c[1:]))
    if t == "MultiPolygon":
        return sum(max(0.0, ring_area(p[0]) - sum(ring_area(h) for h in p[1:])) for p in geom["coordinates"] if p)
    return 0.0


def merge_geoms_fallback(geoms, ndigits=3, min_step=0.008):
    polys = []
    for g in geoms:
        cg = clean_geometry(g, ndigits=ndigits, min_step=min_step)
        if cg["type"] == "Polygon":
            polys.append(cg["coordinates"])
        elif cg["type"] == "MultiPolygon":
            polys.extend(cg["coordinates"])
    if len(polys) == 1:
        return {"type": "Polygon", "coordinates": polys[0]}
    return {"type": "MultiPolygon", "coordinates": polys}


def dissolve_geoms(geoms, ndigits=3, min_step=0.006, topo_precision=5):
    """
    Exact pure-Python topological half-edge dissolve for planar OCHA COD-AB polygons.
    Cancels shared interior borders, extracts non-crossing outer shells (CCW) and
    interior holes (CW), nests holes inside their smallest enclosing outer shell,
    and verifies area conservation against the sum of input polygons.
    """
    if len(geoms) == 1:
        return clean_geometry(geoms[0], ndigits=ndigits, min_step=min_step)

    directed = Counter()
    input_area_deg2 = 0.0
    for g in geoms:
        polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
        for poly in polys:
            for r_idx, ring in enumerate(poly):
                pts = [(round(p[0], topo_precision), round(p[1], topo_precision)) for p in ring]
                if len(pts) < 4:
                    continue
                if pts[0] != pts[-1]:
                    pts.append(pts[0])
                sa = signed_ring_area(pts)
                if abs(sa) < 1e-12:
                    continue
                input_area_deg2 += abs(sa) if r_idx == 0 else -abs(sa)
                # Normalize: outer ring CCW (sa > 0), holes CW (sa < 0)
                if (r_idx == 0 and sa < 0) or (r_idx > 0 and sa > 0):
                    pts = list(reversed(pts))
                for i in range(len(pts) - 1):
                    a, b = pts[i], pts[i + 1]
                    if a == b:
                        continue
                    if directed[(b, a)] > 0:
                        directed[(b, a)] -= 1
                        if directed[(b, a)] == 0:
                            del directed[(b, a)]
                    else:
                        directed[(a, b)] += 1

    # Verify topological balance (every vertex has equal in-degree and out-degree)
    out_deg = Counter()
    in_deg = Counter()
    adj = defaultdict(list)
    for (a, b), count in directed.items():
        out_deg[a] += count
        in_deg[b] += count
        for _ in range(count):
            adj[a].append(b)

    if any(out_deg[v] != in_deg[v] for v in set(out_deg) | set(in_deg)):
        return merge_geoms_fallback(geoms, ndigits=ndigits, min_step=min_step)

    # Extract closed rings using sharpest clockwise turn from reverse incoming vector
    # (keeps polygon interior consistently on the left, splitting pinch vertices cleanly)
    rings = []
    remaining = {u: list(vs) for u, vs in adj.items() if vs}
    while remaining:
        start = next(iter(remaining))
        nxt = remaining[start].pop()
        if not remaining[start]:
            del remaining[start]
        ring = [start, nxt]
        prev, curr = start, nxt
        guard = 0
        while curr != start:
            guard += 1
            if guard > 500000 or curr not in remaining:
                return merge_geoms_fallback(geoms, ndigits=ndigits, min_step=min_step)
            cands = remaining[curr]
            if len(cands) == 1:
                chosen_idx = 0
            else:
                back_ang = math.atan2(prev[1] - curr[1], prev[0] - curr[0])
                best_cw = 1e9
                chosen_idx = 0
                for idx, cand in enumerate(cands):
                    out_ang = math.atan2(cand[1] - curr[1], cand[0] - curr[0])
                    cw = (back_ang - out_ang) % (2.0 * math.pi)
                    if cw < 1e-12:
                        cw = 2.0 * math.pi
                    if cw < best_cw:
                        best_cw = cw
                        chosen_idx = idx
            nxt = cands.pop(chosen_idx)
            if not cands:
                del remaining[curr]
            ring.append(nxt)
            prev, curr = curr, nxt
        if len(ring) >= 4:
            rings.append(ring)

    outers = []
    holes = []
    dissolved_area_deg2 = 0.0
    for r in rings:
        sa = signed_ring_area(r)
        if abs(sa) < 1e-10:
            continue
        dissolved_area_deg2 += sa
        if sa > 0:
            outers.append((sa, r))
        else:
            holes.append((abs(sa), r))

    if not outers or (input_area_deg2 > 0 and abs(dissolved_area_deg2 - input_area_deg2) / input_area_deg2 > 0.02):
        return merge_geoms_fallback(geoms, ndigits=ndigits, min_step=min_step)

    # Sort outers ascending by area so smallest enclosing outer shell wins for each hole
    outers.sort(key=lambda x: x[0])
    outer_polys = [[r] for _, r in outers]
    outer_bboxes = []
    for _, r in outers:
        xs = [p[0] for p in r]
        ys = [p[1] for p in r]
        outer_bboxes.append((min(xs), min(ys), max(xs), max(ys)))

    for _, h in holes:
        sample_pt = h[0]
        # Pick an interior-ish edge midpoint if vertex sits on boundary
        placed = False
        for i, (_, outer_r) in enumerate(outers):
            minx, miny, maxx, maxy = outer_bboxes[i]
            if not (minx <= sample_pt[0] <= maxx and miny <= sample_pt[1] <= maxy):
                continue
            if point_in_ring(sample_pt, outer_r):
                outer_polys[i].append(h)
                placed = True
                break
        if not placed:
            # Try another vertex of the hole if first vertex touched outer boundary
            for pt in h[1:-1]:
                for i, (_, outer_r) in enumerate(outers):
                    minx, miny, maxx, maxy = outer_bboxes[i]
                    if minx <= pt[0] <= maxx and miny <= pt[1] <= maxy and point_in_ring(pt, outer_r):
                        outer_polys[i].append(h)
                        placed = True
                        break
                if placed:
                    break

    # Final rounding + lightweight simplification
    cleaned_polys = []
    for poly in outer_polys:
        c_rings = []
        for r_idx, r in enumerate(poly):
            pts = [[round(p[0], ndigits), round(p[1], ndigits)] for p in r]
            sr = simplify_ring(pts, min_step=min_step)
            if len(sr) >= 4:
                c_rings.append(sr)
            elif r_idx == 0:
                c_rings = []
                break
        if c_rings:
            cleaned_polys.append(c_rings)

    if not cleaned_polys:
        return merge_geoms_fallback(geoms, ndigits=ndigits, min_step=min_step)
    if len(cleaned_polys) == 1:
        return {"type": "Polygon", "coordinates": cleaned_polys[0]}
    return {"type": "MultiPolygon", "coordinates": cleaned_polys}


def make_feature(
    *,
    pocket_id,
    name,
    country_iso,
    actor_code,
    actor_label,
    theater,
    region_name,
    color,
    corroboration_status,
    source,
    summary,
    geometry,
    admin_level,
    sub_units_count=1,
):
    assert country_iso != "ERI", "SOVEREIGNTY VIOLATION: Non-EDF pocket attempted inside Eritrea (ERI)!"
    assert corroboration_status in ALLOWED_STATUSES, f"Invalid status: {corroboration_status}"
    assert admin_level in {"admin1", "admin2", "admin3"}, f"Invalid admin_level: {admin_level}"
    area = round(approx_area_km2(geometry), 1)
    return {
        "type": "Feature",
        "properties": {
            "pocket_id": pocket_id,
            "name": name,
            "country_iso": country_iso,
            "actor_code": actor_code,
            "actor_label": actor_label,
            "theater": theater,
            "region_name": region_name,
            "admin_level": admin_level,
            "color": color,
            "corroboration_status": corroboration_status,
            "source": source,
            "as_of_utc": AS_OF,
            "counts_in_totals": True,
            "layer_tier": "defacto_verified",
            "plotted_on_primary_map": True,
            "sub_units_count": sub_units_count,
            "area_km2": area,
            "summary": summary,
        },
        "geometry": geometry,
    }


# =============================================================================
# 1. ETHIOPIA (ETH) — Admin-3 Woredas (eth-woredas-admin3.geojson, 1,148 woredas)
#    Topologically dissolved cleanly by zone for 9 armed/sub-national actors
#    (strictly inside ETH; 0 non-EDF spill into ERI).
# =============================================================================
ETH_WOREDA_POCKETS = [
    (
        "eth-fano-gojjam",
        "Amhara — Gojjam Operational Pocket (East/West/North Gojjam & Awi)",
        "Amhara",
        {"East Gojam", "West Gojam", "North Gojam", "Awi"},
        "ETH-AFNM-FANO",
        "AFNM / Fano",
        "#DC2626",
        "frontlines_groundline_baseline",
        "Frontlines.et / Multi-Source Groundline Baseline (Admin-3 Woredas)",
        "Dissolved Admin-3 operational pocket of AFNM / Fano units across Gojjam and Awi zones (excluding Bahir Dar town Admin).",
    ),
    (
        "eth-fano-gondar",
        "Amhara — Gondar Operational Pocket (Central/North/South/West Gondar)",
        "Amhara",
        {"Central Gondar", "North Gondar", "South Gondar", "West Gondar"},
        "ETH-AFNM-FANO",
        "AFNM / Fano",
        "#DC2626",
        "frontlines_groundline_baseline",
        "Frontlines.et / Multi-Source Groundline Baseline (Admin-3 Woredas)",
        "Dissolved Admin-3 operational presence of AFNM / Fano formations across Gondar highland and western borderland woredas.",
    ),
    (
        "eth-fano-wollo",
        "Amhara — Wollo & Wag Hamra Pocket (North/South Wollo & Wag Hamra)",
        "Amhara",
        {"North Wello", "South Wello", "Wag Hamra"},
        "ETH-AFNM-FANO",
        "AFNM / Fano",
        "#DC2626",
        "frontlines_groundline_baseline",
        "Frontlines.et / Multi-Source Groundline Baseline (Admin-3 Woredas)",
        "Dissolved Admin-3 operational pockets of AFNM / Fano elements along eastern Amhara highland corridors.",
    ),
    (
        "eth-fano-north-shewa",
        "Amhara — North Shewa Operational Pocket",
        "Amhara",
        {"North Shewa (AM)"},
        "ETH-AFNM-FANO",
        "AFNM / Fano",
        "#DC2626",
        "frontlines_groundline_baseline",
        "Frontlines.et / Multi-Source Groundline Baseline (Admin-3 Woredas)",
        "Dissolved Admin-3 operational pocket of AFNM / Fano units in North Shewa (Amhara) north of the capital corridor.",
    ),
    (
        "eth-tdf-central-east",
        "Tigray — Central, Eastern & Mekelle Zone",
        "Tigray",
        {"Central", "Eastern", "Mekelle"},
        "ETH-TDF-TPLF",
        "TDF / TPLF",
        "#F59E0B",
        "frontlines_groundline_baseline",
        "Frontlines.et / Multi-Source Groundline Baseline (Admin-3 Woredas)",
        "Dissolved Admin-3 territorial administration and security control of TDF / TPLF structures across Central and Eastern Tigray.",
    ),
    (
        "eth-tdf-northwest",
        "Tigray — North Western Zone (Shire–Sheraro Belt)",
        "Tigray",
        {"North Western"},
        "ETH-TDF-TPLF",
        "TDF / TPLF",
        "#F59E0B",
        "frontlines_groundline_baseline",
        "Frontlines.et / Multi-Source Groundline Baseline (Admin-3 Woredas)",
        "Dissolved Admin-3 operational zone of TDF / TPLF formations across North Western Tigray.",
    ),
    (
        "eth-tdf-south",
        "Tigray — Southern & South Eastern Zone",
        "Tigray",
        {"Southern", "South Eastern"},
        "ETH-TDF-TPLF",
        "TDF / TPLF",
        "#F59E0B",
        "frontlines_groundline_baseline",
        "Frontlines.et / Multi-Source Groundline Baseline (Admin-3 Woredas)",
        "Dissolved Admin-3 operational presence of TDF / TPLF forces across Southern and South Eastern Tigray.",
    ),
    (
        "eth-ola-wellega",
        "Oromia — West Oromia / Wellega Pocket",
        "Oromia",
        {"West Wellega", "Kelem Wellega", "East Wellega", "Horo Gudru Wellega"},
        "ETH-OLA",
        "OLA",
        "#EA580C",
        "frontlines_groundline_baseline",
        "Frontlines.et / ACLED Multi-Source Baseline (Admin-3 Woredas)",
        "Dissolved Admin-3 insurgent operational pocket of OLA across the four Wellega zones of western Oromia.",
    ),
    (
        "eth-ola-west-shewa",
        "Oromia — West & North Shewa Contested Pocket",
        "Oromia",
        {"West Shewa", "North Shewa (OR)", "South West Shewa"},
        "ETH-OLA",
        "OLA",
        "#EA580C",
        "frontlines_groundline_baseline",
        "Frontlines.et / ACLED Multi-Source Baseline (Admin-3 Woredas)",
        "Dissolved Admin-3 rural operational pockets of OLA in West, North, and South West Shewa zones.",
    ),
    (
        "eth-ola-guji-borena",
        "Oromia — South Oromia (Guji & Borena Pocket)",
        "Oromia",
        {"Guji", "West Guji", "Borena"},
        "ETH-OLA",
        "OLA",
        "#EA580C",
        "frontlines_groundline_baseline",
        "Frontlines.et / ACLED Multi-Source Baseline (Admin-3 Woredas)",
        "Dissolved Admin-3 southern command operational pockets of OLA across Guji, West Guji, and Borena pastoral corridors.",
    ),
    (
        "eth-sidama-regional-force",
        "Sidama — Regional Security Zone",
        "Sidama",
        {"Central", "Eastern", "Hawassa town Admin", "Northern", "Southern"},
        "ETH-SIDAMA",
        "Sidama Regional Force",
        "#0D9488",
        "verified_multi_source",
        "Multi-Source Regional Security Baseline (Admin-3 Woredas)",
        "Dissolved Admin-3 sub-national regional security and administrative footprint of Sidama Regional Force.",
    ),
    (
        "eth-hadiya-zone",
        "Central Ethiopia — Hadiya Zone",
        "Central Ethiopia",
        {"Hadiya"},
        "ETH-HADIYA",
        "Hadiya Zone",
        "#0284C7",
        "verified_multi_source",
        "Multi-Source Regional Security Baseline (Admin-3 Woredas)",
        "Dissolved Admin-3 operational and civic-security zone covering Hadiya Zone in Central Ethiopia.",
    ),
    (
        "eth-bplm-assosa",
        "Benishangul-Gumuz — Assosa & Mao-Komo Pocket",
        "Benishangul-Gumuz",
        {"Assosa", "Mao-komo Special"},
        "ETH-BPLM",
        "Benishangul / BPLM",
        "#9333EA",
        "verified_multi_source",
        "ACLED / Multi-Source Borderland Baseline (Admin-3 Woredas)",
        "Dissolved Admin-3 borderland operational pockets associated with Benishangul / BPLM armed factions along the Blue Nile frontier.",
    ),
    (
        "eth-gumuz-metekel",
        "Benishangul-Gumuz — Metekel & Kamashi Pocket",
        "Benishangul-Gumuz",
        {"Metekel", "Kamashi"},
        "ETH-GUMUZ",
        "Gumuz",
        "#7C3AED",
        "verified_multi_source",
        "ACLED / Multi-Source Borderland Baseline (Admin-3 Woredas)",
        "Dissolved Admin-3 rural operational pockets of Gumuz armed factions in Metekel and Kamashi near the GERD corridor.",
    ),
    (
        "eth-onlf-somali-borderlands",
        "Somali Region — Ogaden / Eastern Borderlands (Jarar, Korahe, Doolo, Nogob)",
        "Somali",
        {"Jarar", "Korahe", "Doolo", "Nogob"},
        "ETH-ONLF",
        "ONLF",
        "#059669",
        "verified_multi_source",
        "Multi-Source Horn Borderland Baseline (Admin-3 Woredas)",
        "Dissolved Admin-3 political-security borderland footprint in eastern Somali Region adjacent to central Somalia.",
    ),
    (
        "eth-arduf-afar-borderlands",
        "Afar — Northern Borderlands (Kilbati / Zone 2 & Fanti / Zone 4)",
        "Afar",
        {"Kilbati /Zone 2", "Fanti /Zone 4"},
        "ETH-ARDUF",
        "ARDUF",
        "#CA8A04",
        "verified_multi_source",
        "Multi-Source Horn Borderland Baseline (Admin-3 Woredas)",
        "Dissolved Admin-3 borderland operational zone for ARDUF / Afar frontier militias in northern Afar (strictly inside ETH).",
    ),
]


# =============================================================================
# 2. ADMIN-2 PRECISION POCKETS (priority-subunits.geojson — OCHA COD-AB Admin-2)
#    Sudan (SDN: 188 localities), South Sudan (SSD: 78 counties),
#    Somalia (SOM: 91 districts, strictly unified ISO: SOM), Yemen (YEM: 335 districts)
#
#    Schema per entry:
#      {
#        "pocket_id": str,
#        "name": str,
#        "country_iso": str,
#        "actor_code": str,
#        "actor_label": str,
#        "theater": str,
#        "region_name": str,
#        "color": str,
#        "status": str,
#        "source": str,
#        "summary": str,
#        "subunits": {parent_name: [district_name, ...] | "*"},
#      }
# =============================================================================
ADMIN2_POCKETS = [
    # -------------------------------------------------------------------------
    # SUDAN (SDN) — 188 Admin-2 Localities (Frontlines audited as of 2027-01-01)
    # -------------------------------------------------------------------------
    {
        "pocket_id": "sdn-rsf-west-darfur",
        "name": "West Darfur — RSF Control Zone (El Geneina–Chad Frontier)",
        "country_iso": "SDN",
        "actor_code": "SDN-RSF",
        "actor_label": "RSF",
        "theater": "Sudan",
        "region_name": "West Darfur",
        "color": "#B91C1C",
        "status": "verified_multi_source",
        "source": "ACLED / Conflict Observatory / OCHA Admin-2 Baseline",
        "summary": "RSF consolidated territorial control across all 8 West Darfur localities along the El Geneina–Adre frontier.",
        "subunits": {"West Darfur": "*"},
    },
    {
        "pocket_id": "sdn-rsf-south-darfur",
        "name": "South Darfur — RSF Operational Hub (Nyala & Lowlands)",
        "country_iso": "SDN",
        "actor_code": "SDN-RSF",
        "actor_label": "RSF",
        "theater": "Sudan",
        "region_name": "South Darfur",
        "color": "#B91C1C",
        "status": "verified_multi_source",
        "source": "ACLED / Conflict Observatory / OCHA Admin-2 Baseline",
        "summary": "RSF primary Darfur logistics and command hub across 20 South Darfur localities centered on Nyala (excluding East Jebel Marra / Sharg Aj Jabal).",
        "subunits": {
            "South Darfur": [
                "Al Radoum", "Al Wihda", "As Salam - SD", "As Sunta", "Beliel",
                "Buram", "Damso", "Ed Al Fursan", "Gereida", "Kas", "Kateila",
                "Kubum", "Mershing", "Nitega", "Nyala Janoub", "Nyala Shimal",
                "Rehaid Albirdi", "Shattaya", "Tulus", "Um Dafoug",
            ],
        },
    },
    {
        "pocket_id": "sdn-rsf-east-darfur",
        "name": "East Darfur — RSF Rear Logistics Corridor (El Daein)",
        "country_iso": "SDN",
        "actor_code": "SDN-RSF",
        "actor_label": "RSF",
        "theater": "Sudan",
        "region_name": "East Darfur",
        "color": "#B91C1C",
        "status": "verified_multi_source",
        "source": "ACLED / Conflict Observatory / OCHA Admin-2 Baseline",
        "summary": "RSF rear recruitment, transit, and logistics zone across all 9 East Darfur localities centered on Ad Du'ayn.",
        "subunits": {"East Darfur": "*"},
    },
    {
        "pocket_id": "sdn-rsf-central-darfur-lowlands",
        "name": "Central Darfur — RSF Lowlands (Zalingi, Wadi Salih & Um Dukhun)",
        "country_iso": "SDN",
        "actor_code": "SDN-RSF",
        "actor_label": "RSF",
        "theater": "Sudan",
        "region_name": "Central Darfur",
        "color": "#B91C1C",
        "status": "verified_multi_source",
        "source": "ACLED / Conflict Observatory / OCHA Admin-2 Baseline",
        "summary": "RSF control across 6 Central Darfur lowland and CAR/Chad border localities (Zalingi, Azum, Wadi Salih, Mukjar, Bendasi, Um Dukhun), excluding the Jebel Marra massif.",
        "subunits": {
            "Central Darfur": [
                "Azum", "Bendasi", "Mukjar", "Um Dukhun", "Wadi Salih", "Zalingi",
            ],
        },
    },
    {
        "pocket_id": "sdn-rsf-north-darfur-belt",
        "name": "North Darfur — RSF Encirclement & Transit Corridors (Kutum–Melit–Um Kadadah)",
        "country_iso": "SDN",
        "actor_code": "SDN-RSF",
        "actor_label": "RSF",
        "theater": "Sudan",
        "region_name": "North Darfur",
        "color": "#B91C1C",
        "status": "verified_multi_source",
        "source": "ACLED / Conflict Observatory / OCHA Admin-2 Baseline",
        "summary": "RSF-controlled North Darfur localities encircling El Fasher across Kutum, Kebkabiya, Melit, Al Koma, Um Kadadah, At Tawisha, and Al Lait.",
        "subunits": {
            "North Darfur": [
                "Al Koma", "Al Lait", "As Serief", "At Tawisha", "Kebkabiya",
                "Kelemando", "Kutum", "Melit", "Saraf Omra", "Um Kadadah",
            ],
        },
    },
    {
        "pocket_id": "sdn-rsf-west-kordofan",
        "name": "West Kordofan — RSF Oilfield & Highway Pocket (An Nuhud–Al Fula–Babanusa)",
        "country_iso": "SDN",
        "actor_code": "SDN-RSF",
        "actor_label": "RSF",
        "theater": "Sudan",
        "region_name": "West Kordofan",
        "color": "#B91C1C",
        "status": "verified_multi_source",
        "source": "ACLED / Conflict Observatory / OCHA Admin-2 Baseline",
        "summary": "RSF operational zone across 13 West Kordofan localities linking Darfur to Kordofan (including encirclement around Babanusa; excluding UNISFA Abyei).",
        "subunits": {
            "West Kordofan": [
                "Abu Zabad", "Al Dibab", "Al Idia", "Al Khiwai", "Al Lagowa",
                "Al Meiram", "An Nuhud", "As Salam - WK", "As Sunut", "Babanusa",
                "Ghubaish", "Keilak", "Wad Bandah",
            ],
        },
    },
    {
        "pocket_id": "sdn-rsf-north-kordofan",
        "name": "North Kordofan — RSF Western & Northern Desert Belt (Bara–Soudari)",
        "country_iso": "SDN",
        "actor_code": "SDN-RSF",
        "actor_label": "RSF",
        "theater": "Sudan",
        "region_name": "North Kordofan",
        "color": "#B91C1C",
        "status": "verified_multi_source",
        "source": "ACLED / Conflict Observatory / OCHA Admin-2 Baseline",
        "summary": "RSF control across 5 western and northern North Kordofan localities (Bara, Gharb Bara, Soudari, Gebrat Al Sheikh, Um Dam Haj Ahmed) flanking El Obeid.",
        "subunits": {
            "North Kordofan": [
                "Bara", "Gebrat Al Sheikh", "Gharb Bara", "Soudari", "Um Dam Haj Ahmed",
            ],
        },
    },
    {
        "pocket_id": "sdn-djf-el-fasher-north-darfur",
        "name": "North Darfur — Darfur Joint Force Bastion (El Fasher & Northern Chad Corridor)",
        "country_iso": "SDN",
        "actor_code": "SDN-DJF",
        "actor_label": "Darfur Joint Force",
        "theater": "Sudan",
        "region_name": "North Darfur",
        "color": "#2563EB",
        "status": "verified_multi_source",
        "source": "ACLED / UN Panel / Darfur Multi-Source Admin-2 Baseline",
        "summary": "Darfur Joint Force (DJF) defensive and contested positions across Al Fasher, Dar As Salam, Al Malha, Um Baru, Kernoi, and At Tina along the northern Chad supply axis.",
        "subunits": {
            "North Darfur": [
                "Al Fasher", "Al Malha", "At Tina", "Dar As Salam", "Kernoi", "Um Baru",
            ],
        },
    },
    {
        "pocket_id": "sdn-slaaw-jebel-marra",
        "name": "Jebel Marra — SPLM-N al-Nur / SLA-AW Highland Sanctuary (Rokero, Golo, Nertiti & Tawila)",
        "country_iso": "SDN",
        "actor_code": "SDN-SLAAW",
        "actor_label": "SPLM-N al-Nur / SLA-AW",
        "theater": "Sudan",
        "region_name": "Jebel Marra (Central/South/North Darfur)",
        "color": "#0D9488",
        "status": "verified_multi_source",
        "source": "UN Panel / ACLED / OCHA Admin-2 Baseline",
        "summary": "SLA-AW (Abdul Wahid al-Nur) highland stronghold across Shamal Jabal Marrah (Rokero), Wasat Jabal Marrah (Golo), Gharb Jabal Marrah (Nertiti), Sharg Aj Jabal, and Tawila refuge.",
        "subunits": {
            "Central Darfur": [
                "Gharb Jabal Marrah", "Shamal Jabal Marrah", "Wasat Jabal Marrah",
            ],
            "South Darfur": ["Sharg Aj Jabal"],
            "North Darfur": ["Tawila"],
        },
    },
    {
        "pocket_id": "sdn-splmn-hilu-nuba",
        "name": "South Kordofan — SPLM-N al-Hilu Nuba Mountains Stronghold (Kauda, Heiban, Um Durein & Kadugli)",
        "country_iso": "SDN",
        "actor_code": "SDN-SPLMN-HILU",
        "actor_label": "SPLM-N al-Hilu",
        "theater": "Sudan",
        "region_name": "South Kordofan",
        "color": "#16A34A",
        "status": "verified_multi_source",
        "source": "ACLED / UN Panel / OCHA Admin-2 Baseline",
        "summary": "SPLM-N al-Hilu core Nuba Mountains stronghold centered on Heiban (Kauda), Um Durein, Al Buram, Delami, Talawdi, Al Leri, and surrounding Kadugli/Dilling/Habila rural corridors.",
        "subunits": {
            "South Kordofan": [
                "Al Buram", "Al Leri", "Delami", "Dilling", "Habila - SK",
                "Heiban", "Kadugli", "Talawdi", "Um Durein",
            ],
        },
    },
    {
        "pocket_id": "sdn-splmn-hilu-blue-nile",
        "name": "Blue Nile — SPLM-N al-Hilu Southern Borderland Pocket (Al Kurmuk, Baw & Geisan)",
        "country_iso": "SDN",
        "actor_code": "SDN-SPLMN-HILU",
        "actor_label": "SPLM-N al-Hilu",
        "theater": "Sudan",
        "region_name": "Blue Nile",
        "color": "#16A34A",
        "status": "verified_multi_source",
        "source": "ACLED / OCHA Admin-2 Baseline",
        "summary": "SPLM-N al-Hilu southern Blue Nile borderland localities (Al Kurmuk, Baw, Geisan) bordering Ethiopia and South Sudan, excluding SAF-held Ed Damazine and Ar Rusayris.",
        "subunits": {
            "Blue Nile": ["Al Kurmuk", "Baw", "Geisan"],
        },
    },
    {
        "pocket_id": "sdn-saf-contested-khartoum",
        "name": "Khartoum — SAF / RSF Contested Tri-City Frontline (Khartoum, Bahri, Sharg An Neel & Jebel Awlia)",
        "country_iso": "SDN",
        "actor_code": "SDN-SAF-CONTESTED",
        "actor_label": "SAF Contested Frontline",
        "theater": "Sudan",
        "region_name": "Khartoum",
        "color": "#F59E0B",
        "status": "frontlines_groundline_baseline",
        "source": "ACLED / Conflict Observatory / OCHA Admin-2 Baseline",
        "summary": "Active SAF counter-offensive and contested urban frontline across Khartoum, Bahri, Sharg An Neel, Jebel Awlia, and Um Bada (excluding consolidated SAF Omdurman/Karrari rear).",
        "subunits": {
            "Khartoum": ["Bahri", "Jebel Awlia", "Khartoum", "Sharg An Neel", "Um Bada"],
        },
    },
    {
        "pocket_id": "sdn-saf-contested-gezira",
        "name": "Aj Jazirah (Gezira) — SAF / RSF Contested Belt (Wad Madani–Al Hasahisa–Al Kamlin)",
        "country_iso": "SDN",
        "actor_code": "SDN-SAF-CONTESTED",
        "actor_label": "SAF Contested Frontline",
        "theater": "Sudan",
        "region_name": "Aj Jazirah",
        "color": "#F59E0B",
        "status": "frontlines_groundline_baseline",
        "source": "ACLED / Conflict Observatory / OCHA Admin-2 Baseline",
        "summary": "Contested agricultural and Blue Nile corridor across Medani Al Kubra, Al Hasahisa, Al Kamlin, Sharg Al Jazirah, Janub Al Jazirah, and Um Algura (excluding SAF Al Manaqil/Al Qurashi rear).",
        "subunits": {
            "Aj Jazirah": [
                "Al Hasahisa", "Al Kamlin", "Janub Al Jazirah",
                "Medani Al Kubra", "Sharg Al Jazirah", "Um Algura",
            ],
        },
    },
    {
        "pocket_id": "sdn-saf-contested-sennar",
        "name": "Sennar — SAF / RSF Contested Corridor (Sinja, Dinder & Abu Hujar)",
        "country_iso": "SDN",
        "actor_code": "SDN-SAF-CONTESTED",
        "actor_label": "SAF Contested Frontline",
        "theater": "Sudan",
        "region_name": "Sennar",
        "color": "#F59E0B",
        "status": "frontlines_groundline_baseline",
        "source": "ACLED / Conflict Observatory / OCHA Admin-2 Baseline",
        "summary": "Contested central-southern Sennar localities across Sinja, As Suki, Ad Dinder, Abu Hujar, and Ad Dali (excluding SAF northern Sennar rear).",
        "subunits": {
            "Sennar": ["Abu Hujar", "Ad Dali", "Ad Dinder", "As Suki", "Sinja"],
        },
    },
    {
        "pocket_id": "sdn-saf-contested-el-obeid",
        "name": "North Kordofan — SAF Contested Hinge (El Obeid / Sheikan, Ar Rahad & Um Rawaba)",
        "country_iso": "SDN",
        "actor_code": "SDN-SAF-CONTESTED",
        "actor_label": "SAF Contested Frontline",
        "theater": "Sudan",
        "region_name": "North Kordofan",
        "color": "#F59E0B",
        "status": "frontlines_groundline_baseline",
        "source": "ACLED / Conflict Observatory / OCHA Admin-2 Baseline",
        "summary": "Contested Kordofan highway hinge linking SAF 5th Infantry Division in Sheikan (El Obeid) eastward through Ar Rahad and Um Rawaba.",
        "subunits": {
            "North Kordofan": ["Ar Rahad", "Sheikan", "Um Rawaba"],
        },
    },

    # -------------------------------------------------------------------------
    # SOUTH SUDAN (SSD) — 78 Admin-2 Counties (Audited as of 2027-01-01)
    # -------------------------------------------------------------------------
    {
        "pocket_id": "ssd-splmio-unity",
        "name": "Unity — SPLM-IO Southern & Central Counties (Leer, Koch, Mayendit, Guit & Panyijiar)",
        "country_iso": "SSD",
        "actor_code": "SSD-SPLM-IO",
        "actor_label": "SPLM-IO",
        "theater": "South Sudan",
        "region_name": "Unity",
        "color": "#EA580C",
        "status": "verified_multi_source",
        "source": "UNMISS / ACLED / OCHA Admin-2 Baseline",
        "summary": "SPLM-IO operational footprint across 5 central/southern Unity counties (Guit, Koch, Leer, Mayendit, Panyijiar), excluding SSPDF-aligned Bentiu/Rubkona, Mayom, and Pariang oilfields.",
        "subunits": {
            "Unity": ["Guit", "Koch", "Leer", "Mayendit", "Panyijiar"],
        },
    },
    {
        "pocket_id": "ssd-splmio-upper-nile",
        "name": "Upper Nile — SPLM-IO Sobat & Eastern Border Counties (Nasir, Ulang, Maiwut & Longochuk)",
        "country_iso": "SSD",
        "actor_code": "SSD-SPLM-IO",
        "actor_label": "SPLM-IO",
        "theater": "South Sudan",
        "region_name": "Upper Nile",
        "color": "#EA580C",
        "status": "verified_multi_source",
        "source": "UNMISS / ACLED / OCHA Admin-2 Baseline",
        "summary": "SPLM-IO core Sobat River and Ethiopian-border counties (Luakpiny/Nasir, Ulang, Maiwut, Longochuk), excluding SSPDF Renk/Melut oilfields and Malakal.",
        "subunits": {
            "Upper Nile": ["Longochuk", "Luakpiny/Nasir", "Maiwut", "Ulang"],
        },
    },
    {
        "pocket_id": "ssd-splmio-western-equatoria",
        "name": "Western Equatoria — SPLM-IO Operational Counties (Mundri, Mvolo, Tambura & Nagero)",
        "country_iso": "SSD",
        "actor_code": "SSD-SPLM-IO",
        "actor_label": "SPLM-IO",
        "theater": "South Sudan",
        "region_name": "Western Equatoria",
        "color": "#EA580C",
        "status": "verified_multi_source",
        "source": "UNMISS / ACLED / OCHA Admin-2 Baseline",
        "summary": "SPLM-IO cantonment and contested operational zones across Mundri East, Mundri West, Mvolo, Tambura, and Nagero counties in Western Equatoria.",
        "subunits": {
            "Western Equatoria": ["Mundri East", "Mundri West", "Mvolo", "Nagero", "Tambura"],
        },
    },
    {
        "pocket_id": "ssd-white-army-jonglei",
        "name": "Jonglei — Nuer White Army Operational Belt (Akobo, Uror, Nyirol, Ayod & Fangak)",
        "country_iso": "SSD",
        "actor_code": "SSD-WHITE-ARMY",
        "actor_label": "Nuer White Army",
        "theater": "South Sudan",
        "region_name": "Jonglei",
        "color": "#D97706",
        "status": "verified_multi_source",
        "source": "UNMISS / ACLED / OCHA Admin-2 Baseline",
        "summary": "Lou Nuer and Gawaar Nuer White Army communal-militia operational belt across Akobo, Uror, Nyirol, Ayod, and Fangak counties (excluding Bor/Twic East and Greater Pibor).",
        "subunits": {
            "Jonglei": ["Akobo", "Ayod", "Fangak", "Nyirol", "Uror"],
        },
    },

    # -------------------------------------------------------------------------
    # SOMALIA (ISO: SOM — STRICTLY UNIFIED ISO: SOM) — 91 Admin-2 Districts
    # -------------------------------------------------------------------------
    {
        "pocket_id": "som-sl-west",
        "name": "Somaliland — Western Core (Awdal & Woqooyi Galbeed / Hargeisa–Berbera)",
        "country_iso": "SOM",
        "actor_code": "SOM-SL",
        "actor_label": "Somaliland",
        "theater": "Horn of Africa",
        "region_name": "Awdal / Woqooyi Galbeed",
        "color": "#0284C7",
        "status": "frontlines_groundline_baseline",
        "source": "Multi-Source Horn Groundline / OCHA Admin-2 Baseline",
        "summary": "Somaliland de facto administrative and security jurisdiction across Awdal and Woqooyi Galbeed including Hargeisa and Berbera corridor (ISO: SOM).",
        "subunits": {
            "Awdal": "*",
            "Woqooyi Galbeed": "*",
        },
    },
    {
        "pocket_id": "som-sl-east",
        "name": "Somaliland — Eastern Corridor (Togdheer, Caynabo & Ceel Afweyn)",
        "country_iso": "SOM",
        "actor_code": "SOM-SL",
        "actor_label": "Somaliland",
        "theater": "Horn of Africa",
        "region_name": "Togdheer / West Sool / West Sanaag",
        "color": "#0284C7",
        "status": "frontlines_groundline_baseline",
        "source": "Multi-Source Horn Groundline / OCHA Admin-2 Baseline",
        "summary": "Somaliland eastern defense corridor across Burco, Owdweyne, Sheikh, Caynabo (west Sool), and Ceel Afweyn (west Sanaag), excluding SSC-Khatumo Cayn/Buuhoodle (ISO: SOM).",
        "subunits": {
            "Togdheer": ["Burco", "Owdweyne", "Sheikh"],
            "Sool": ["Caynabo"],
            "Sanaag": ["Ceel Afweyn"],
        },
    },
    {
        "pocket_id": "som-ssc-khatumo",
        "name": "SSC-Khatumo — Sool, Sanaag & Cayn (Las Anod, Taleex, Xudun, Ceerigaabo & Buuhoodle)",
        "country_iso": "SOM",
        "actor_code": "SOM-SSC",
        "actor_label": "SSC-Khatumo",
        "theater": "Horn of Africa",
        "region_name": "Sool / Sanaag / Cayn",
        "color": "#0D9488",
        "status": "frontlines_groundline_baseline",
        "source": "Multi-Source Horn Groundline / OCHA Admin-2 Baseline",
        "summary": "SSC-Khatumo de facto administration across Laas Caanood, Taleex, Xudun (Sool), Buuhoodle (Cayn), and eastern Ceerigaabo highlands (ISO: SOM).",
        "subunits": {
            "Sool": ["Laas Caanood", "Taleex", "Xudun"],
            "Sanaag": ["Ceerigaabo"],
            "Togdheer": ["Buuhoodle"],
        },
    },
    {
        "pocket_id": "som-pl-core",
        "name": "Puntland — Bari, Nugaal, North Mudug & Eastern Sanaag (Bossaso–Garowe)",
        "country_iso": "SOM",
        "actor_code": "SOM-PL",
        "actor_label": "Puntland",
        "theater": "Horn of Africa",
        "region_name": "Bari / Nugaal / North Mudug / East Sanaag",
        "color": "#2563EB",
        "status": "frontlines_groundline_baseline",
        "source": "Multi-Source Horn Groundline / OCHA Admin-2 Baseline",
        "summary": "Puntland Federal Member State security control across Bari (excluding Qandala ISIS pocket), Nugaal, Laasqoray, and north Mudug (Galdogob, Jariiban) (ISO: SOM).",
        "subunits": {
            "Bari": ["Bandarbeyla", "Bossaso", "Caluula", "Iskushuban", "Qardho"],
            "Nugaal": "*",
            "Sanaag": ["Laasqoray"],
            "Mudug": ["Galdogob", "Jariiban"],
        },
    },
    {
        "pocket_id": "som-iss-qandala-bari",
        "name": "Bari — ISIS-Somalia Mountain Sanctuary (Qandala / Cal Miskaad)",
        "country_iso": "SOM",
        "actor_code": "SOM-ISS",
        "actor_label": "ISIS-Somalia",
        "theater": "Horn of Africa",
        "region_name": "Bari (Qandala)",
        "color": "#7F1D1D",
        "status": "verified_multi_source",
        "source": "UN Monitoring Team / ACLED / OCHA Admin-2 Baseline",
        "summary": "ISIS-Somalia (IS-Somalia) Cal Miskaad / Golis mountain sanctuary isolated to Qandala district in northern Bari, contested by Puntland security forces (ISO: SOM).",
        "subunits": {
            "Bari": ["Qandala"],
        },
    },
    {
        "pocket_id": "som-gm-central",
        "name": "Galmudug — Central Mudug & North Galgaduud (Dhusamareb–Hobyo–Gaalkacyo)",
        "country_iso": "SOM",
        "actor_code": "SOM-GM",
        "actor_label": "Galmudug",
        "theater": "Horn of Africa",
        "region_name": "Mudug / Galgaduud",
        "color": "#CA8A04",
        "status": "frontlines_groundline_baseline",
        "source": "Multi-Source Horn Groundline / OCHA Admin-2 Baseline",
        "summary": "Galmudug FMS administration across Gaalkacyo, Hobyo, Xarardheere, Dhuusamarreeb, Cadaado, and Cabudwaaq (excluding Al-Shabaab Ceel Buur/Ceel Dheer) (ISO: SOM).",
        "subunits": {
            "Mudug": ["Gaalkacyo", "Hobyo", "Xarardheere"],
            "Galgaduud": ["Cabudwaaq", "Cadaado", "Dhuusamarreeb"],
        },
    },
    {
        "pocket_id": "som-hs-shabelle-hiraan",
        "name": "Hirshabelle — Hiraan & Middle Shabelle Defense Corridor (Belet Weyne–Jowhar)",
        "country_iso": "SOM",
        "actor_code": "SOM-HS",
        "actor_label": "Hirshabelle",
        "theater": "Horn of Africa",
        "region_name": "Hiraan / Middle Shabelle",
        "color": "#0891B2",
        "status": "frontlines_groundline_baseline",
        "source": "Multi-Source Horn Groundline / OCHA Admin-2 Baseline",
        "summary": "Hirshabelle FMS, SNA, and Macawiisley clan defense corridor across Hiraan and Middle Shabelle (ISO: SOM).",
        "subunits": {
            "Hiraan": "*",
            "Middle Shabelle": "*",
        },
    },
    {
        "pocket_id": "som-sw-core",
        "name": "Southwest — Baidoa, Hudur & Coastal Lower Shabelle Corridors",
        "country_iso": "SOM",
        "actor_code": "SOM-SW",
        "actor_label": "Southwest",
        "theater": "Horn of Africa",
        "region_name": "Bay / Bakool / Lower Shabelle",
        "color": "#7C3AED",
        "status": "frontlines_groundline_baseline",
        "source": "Multi-Source Horn Groundline / OCHA Admin-2 Baseline",
        "summary": "Southwest State and ATMIS/AUSSOM/SNA garrisoned corridors across Baydhaba, Buur Hakaba, Xudur, Ceel Barde, Afgooye, Wanla Weyn, Marka, and Baraawe (ISO: SOM).",
        "subunits": {
            "Bay": ["Baydhaba", "Buur Hakaba"],
            "Bakool": ["Ceel Barde", "Xudur"],
            "Lower Shabelle": ["Afgooye", "Baraawe", "Marka", "Wanla Weyn"],
        },
    },
    {
        "pocket_id": "som-jl-core",
        "name": "Jubaland — Kismayo–Afmadow Coastal Zone & Gedo Frontier",
        "country_iso": "SOM",
        "actor_code": "SOM-JL",
        "actor_label": "Jubaland",
        "theater": "Horn of Africa",
        "region_name": "Lower Juba / Gedo",
        "color": "#16A34A",
        "status": "frontlines_groundline_baseline",
        "source": "Multi-Source Horn Groundline / OCHA Admin-2 Baseline",
        "summary": "Jubaland Federal Member State control across Kismaayo, Afmadow, Badhaadhe, and Gedo borderland districts (excluding Al-Shabaab Jamaame) (ISO: SOM).",
        "subunits": {
            "Lower Juba": ["Afmadow", "Badhaadhe", "Kismaayo"],
            "Gedo": "*",
        },
    },
    {
        "pocket_id": "som-as-juba",
        "name": "Al-Shabaab — Middle Juba & Lower Juba Rural Heartland (Jilib, Bu'aale, Saakow & Jamaame)",
        "country_iso": "SOM",
        "actor_code": "SOM-AS",
        "actor_label": "Al-Shabaab",
        "theater": "Horn of Africa",
        "region_name": "Middle Juba / Lower Juba Rural",
        "color": "#991B1B",
        "status": "verified_multi_source",
        "source": "UN Panel / ACLED / OCHA Admin-2 Baseline",
        "summary": "Al-Shabaab core administrative and military stronghold spanning all of Middle Juba (Jilib, Bu'aale, Saakow) and rural Jamaame in Lower Juba (ISO: SOM).",
        "subunits": {
            "Middle Juba": "*",
            "Lower Juba": ["Jamaame"],
        },
    },
    {
        "pocket_id": "som-as-lower-shabelle",
        "name": "Al-Shabaab — Lower Shabelle Rural Insurgency Belt (Kurtunwaarey, Qoryooley & Sablaale)",
        "country_iso": "SOM",
        "actor_code": "SOM-AS",
        "actor_label": "Al-Shabaab",
        "theater": "Horn of Africa",
        "region_name": "Lower Shabelle Rural",
        "color": "#991B1B",
        "status": "verified_multi_source",
        "source": "UN Panel / ACLED / OCHA Admin-2 Baseline",
        "summary": "Al-Shabaab entrenched rural riverine taxation and strike belt across Sablaale, Kurtunwaarey, and rural Qoryooley in Lower Shabelle (ISO: SOM).",
        "subunits": {
            "Lower Shabelle": ["Kurtunwaarey", "Qoryooley", "Sablaale"],
        },
    },
    {
        "pocket_id": "som-as-bay-bakool",
        "name": "Al-Shabaab — Bay & Bakool Rural Pockets (Diinsoor, Qansax Dheere, Tayeeglow, Waajid & Rab Dhuure)",
        "country_iso": "SOM",
        "actor_code": "SOM-AS",
        "actor_label": "Al-Shabaab",
        "theater": "Horn of Africa",
        "region_name": "Bay / Bakool Rural",
        "color": "#991B1B",
        "status": "verified_multi_source",
        "source": "UN Panel / ACLED / OCHA Admin-2 Baseline",
        "summary": "Al-Shabaab rural encirclement and transit districts across Diinsoor, Qansax Dheere (Bay), and Tayeeglow, Waajid, Rab Dhuure (Bakool) (ISO: SOM).",
        "subunits": {
            "Bay": ["Diinsoor", "Qansax Dheere"],
            "Bakool": ["Rab Dhuure", "Tayeeglow", "Waajid"],
        },
    },
    {
        "pocket_id": "som-as-galgaduud",
        "name": "Al-Shabaab — Galgaduud Rural Stronghold (Ceel Buur & Ceel Dheer)",
        "country_iso": "SOM",
        "actor_code": "SOM-AS",
        "actor_label": "Al-Shabaab",
        "theater": "Horn of Africa",
        "region_name": "Galgaduud Rural",
        "color": "#991B1B",
        "status": "verified_multi_source",
        "source": "UN Panel / ACLED / OCHA Admin-2 Baseline",
        "summary": "Al-Shabaab central Somalia stronghold anchored on Ceel Buur and rural Ceel Dheer in eastern Galgaduud (ISO: SOM).",
        "subunits": {
            "Galgaduud": ["Ceel Buur", "Ceel Dheer"],
        },
    },

    # -------------------------------------------------------------------------
    # YEMEN (YEM) — 335 Admin-2 Districts (Audited as of 2027-01-01)
    # -------------------------------------------------------------------------
    {
        "pocket_id": "yem-houthi-northern-highlands",
        "name": "Ansar Allah — Northern Highlands Core (Sa'dah, Amran, Al Jawf & Hajjah)",
        "country_iso": "YEM",
        "actor_code": "YEM-HOUTHI",
        "actor_label": "Ansar Allah",
        "theater": "Red Sea / Arabia",
        "region_name": "Sa'dah / Amran / Al Jawf / Hajjah",
        "color": "#DC2626",
        "status": "frontlines_groundline_baseline",
        "source": "UN Panel / ACLED / OCHA Admin-2 Baseline",
        "summary": "Ansar Allah northern mountain heartland and missile-logistics core across Sa'dah, Amran, Al Jawf, and 29 Hajjah districts (excluding PLC Midi/Hayran border strip).",
        "subunits": {
            "Sa'dah": "*",
            "Amran": "*",
            "Al Jawf": "*",
            "Hajjah": [
                "Abs", "Aflah Al Yaman", "Aflah Ash Sham", "Al Jamimah",
                "Al Maghrabah", "Al Mahabishah", "Al Miftah", "Ash Shaghadirah",
                "Ash Shahil", "Aslam", "Bakil Al Mir", "Bani Al Awam",
                "Bani Qays", "Hajjah", "Hajjah City", "Harad",
                "Khayran Al Muharraq", "Ku'aydinah", "Kuhlan Afar",
                "Kuhlan Ash Sharaf", "Kushar", "Mabyan", "Mustaba", "Najrah",
                "Qafl Shammar", "Qarah", "Sharas", "Wadrah", "Washhah",
            ],
        },
    },
    {
        "pocket_id": "yem-houthi-central-highlands",
        "name": "Ansar Allah — Capital Basin & Central Highlands (Sana'a, Dhamar, Al Mahwit & Raymah)",
        "country_iso": "YEM",
        "actor_code": "YEM-HOUTHI",
        "actor_label": "Ansar Allah",
        "theater": "Red Sea / Arabia",
        "region_name": "Sana'a / Dhamar / Al Mahwit / Raymah",
        "color": "#DC2626",
        "status": "frontlines_groundline_baseline",
        "source": "UN Panel / ACLED / OCHA Admin-2 Baseline",
        "summary": "Ansar Allah de facto administrative capital and central highland stronghold across Sana'a City, Sana'a, Dhamar, Al Mahwit, and Raymah (55 districts).",
        "subunits": {
            "Sana'a City": "*",
            "Sana'a": "*",
            "Dhamar": "*",
            "Al Mahwit": "*",
            "Raymah": "*",
        },
    },
    {
        "pocket_id": "yem-houthi-hodeidah",
        "name": "Ansar Allah — Red Sea Littoral Launch Belt (Al Hodeidah excl. Al Khukhah & Hays)",
        "country_iso": "YEM",
        "actor_code": "YEM-HOUTHI",
        "actor_label": "Ansar Allah",
        "theater": "Red Sea / Arabia",
        "region_name": "Al Hodeidah",
        "color": "#DC2626",
        "status": "frontlines_groundline_baseline",
        "source": "UN Panel / ACLED / OCHA Admin-2 Baseline",
        "summary": "Ansar Allah Red Sea maritime-strike littoral across 24 Al Hodeidah districts (ports of Hodeidah, Salif, Ras Isa; excluding National Resistance Al Khukhah and Hays).",
        "subunits": {
            "Al Hodeidah": [
                "Ad Dohi", "Ad Durayhimi", "Al Hali", "Al Hawak", "Al Hujjaylah",
                "Al Jarrahi", "Al Mansuriyah", "Al Marawi'ah", "Al Mighlaf",
                "Al Mina", "Al Munirah", "Al Qanawis", "Alluhayah", "As Salif",
                "As Sukhnah", "At Tuhayta", "Az Zaydiah", "Az Zuhrah", "Bajil",
                "Bayt Al Faqih", "Bura'", "Jabal Ras", "Kamaran", "Zabid",
            ],
        },
    },
    {
        "pocket_id": "yem-houthi-southern-front",
        "name": "Ansar Allah — Southern Frontlines (Ibb, Al Bayda, N. Ta'iz, W. Ma'rib & N. Ad Dali')",
        "country_iso": "YEM",
        "actor_code": "YEM-HOUTHI",
        "actor_label": "Ansar Allah",
        "theater": "Red Sea / Arabia",
        "region_name": "Ibb / Al Bayda / Frontlines",
        "color": "#DC2626",
        "status": "frontlines_groundline_baseline",
        "source": "UN Panel / ACLED / OCHA Admin-2 Baseline",
        "summary": "Ansar Allah southern frontline plateau across Ibb, Al Bayda, northern/eastern Ta'iz (7 districts), western/southern Ma'rib (10 districts), and northern Ad Dali' (Damt, Juban, Qa'tabah).",
        "subunits": {
            "Ibb": "*",
            "Al Bayda": "*",
            "Ta'iz": [
                "At Ta'iziyah", "Dimnat Khadir", "Hayfan", "Maqbanah",
                "Mawiyah", "Shar'ab Ar Rawnah", "Shar'ab As Salam",
            ],
            "Ma'rib": [
                "Al Abdiyah", "Al Jubah", "Bidbadah", "Harib Al Qaramish",
                "Jabal Murad", "Madghal Al Jid'an", "Mahliyah", "Majzar",
                "Rahabah", "Sirwah",
            ],
            "Ad Dali'": ["Damt", "Juban", "Qa'tabah"],
        },
    },
    {
        "pocket_id": "yem-natres-west-coast",
        "name": "National Resistance — Bab el-Mandab & Mocha Littoral (Al Makha, Al Khukhah, Hays & Dhubab)",
        "country_iso": "YEM",
        "actor_code": "YEM-NAT-RES",
        "actor_label": "National Resistance",
        "theater": "Red Sea / Arabia",
        "region_name": "West Coast (Ta'iz / South Hodeidah)",
        "color": "#D97706",
        "status": "frontlines_groundline_baseline",
        "source": "ACLED / UN Panel / OCHA Admin-2 Baseline",
        "summary": "National Resistance (Joint West Coast Forces) Bab el-Mandab and Red Sea coastal strip across Al Makha (Mocha), Dhubab, Mawza', Al Wazi'yah, Al Khukhah, and Hays.",
        "subunits": {
            "Al Hodeidah": ["Al Khukhah", "Hays"],
            "Ta'iz": ["Al Makha", "Al Wazi'yah", "Dhubab", "Mawza'"],
        },
    },
    {
        "pocket_id": "yem-giants-shabwah-harib",
        "name": "Giants Brigades — Western Shabwah & Harib Frontline (Bayhan, Osaylan, Ayn & Harib)",
        "country_iso": "YEM",
        "actor_code": "YEM-GIANTS",
        "actor_label": "Giants Brigades",
        "theater": "Red Sea / Arabia",
        "region_name": "Western Shabwah / South Ma'rib",
        "color": "#0EA5E9",
        "status": "frontlines_groundline_baseline",
        "source": "ACLED / Multi-Source Yemen Admin-2 Baseline",
        "summary": "Southern Giants Brigades (Al-Amaliqah) armored frontline belt holding Bayhan, Osaylan, Ayn, Markhah, Nisab (Shabwah) and Harib (southern Ma'rib).",
        "subunits": {
            "Shabwah": [
                "Ayn", "Bayhan", "Markhah Al Olya", "Markhah As Sufla",
                "Nisab", "Osaylan",
            ],
            "Ma'rib": ["Harib"],
        },
    },
    {
        "pocket_id": "yem-giants-west-lahj",
        "name": "Giants Brigades — Western Lahj & Subayhah Approach (Al Madaribah & Tur Al Bahah)",
        "country_iso": "YEM",
        "actor_code": "YEM-GIANTS",
        "actor_label": "Giants Brigades",
        "theater": "Red Sea / Arabia",
        "region_name": "Western Lahj",
        "color": "#0EA5E9",
        "status": "frontlines_groundline_baseline",
        "source": "ACLED / Multi-Source Yemen Admin-2 Baseline",
        "summary": "Giants Brigades coastal and mountain security corridor linking Aden to Bab el-Mandab across Al Madaribah Wa Al Aarah and Tur Al Bahah.",
        "subunits": {
            "Lahj": ["Al Madaribah Wa Al Aarah", "Tur Al Bahah"],
        },
    },
    {
        "pocket_id": "yem-aqap-abyan-shabwah",
        "name": "AQAP — Eastern Abyan & Interior Shabwah Mountain Pockets (Al Mahfad, Mudiyah, Jayshan & Hatib)",
        "country_iso": "YEM",
        "actor_code": "YEM-AQAP",
        "actor_label": "AQAP",
        "theater": "Red Sea / Arabia",
        "region_name": "East Abyan / Interior Shabwah",
        "color": "#7F1D1D",
        "status": "verified_multi_source",
        "source": "ACLED / UN Counter-Terrorism / OCHA Admin-2 Baseline",
        "summary": "AQAP wadi and mountain insurgency pockets across Al Mahfad, Mudiyah, Jayshan (Abyan) and As Sa'id, Hatib (Shabwah), actively contested by STC counter-terrorism operations.",
        "subunits": {
            "Abyan": ["Al Mahfad", "Jayshan", "Mudiyah"],
            "Shabwah": ["As Sa'id", "Hatib"],
        },
    },
    {
        "pocket_id": "yem-stc-aden-lahj-abyan",
        "name": "STC — Aden, Central Lahj & Western Abyan Core (Aden–Zinjibar–Radfan)",
        "country_iso": "YEM",
        "actor_code": "YEM-STC",
        "actor_label": "STC",
        "theater": "Red Sea / Arabia",
        "region_name": "Aden / Lahj / West Abyan",
        "color": "#0284C7",
        "status": "frontlines_groundline_baseline",
        "source": "ACLED / Multi-Source Yemen Admin-2 Baseline",
        "summary": "STC core southern administration and Security Belt control across Aden (8), central/eastern Lahj (12), and western/coastal Abyan (8, excluding AQAP pockets).",
        "subunits": {
            "Aden": "*",
            "Lahj": [
                "Al Had", "Al Hawtah", "Al Maflahi", "Al Malah", "Al Musaymir",
                "Al Qubaytah", "Habil Jabr", "Halmin", "Radfan", "Tuban",
                "Yafi'", "Yahr",
            ],
            "Abyan": [
                "Ahwar", "Al Wadi'", "Khanfar", "Lawdar", "Rassd", "Sarar",
                "Sibah", "Zinjibar",
            ],
        },
    },
    {
        "pocket_id": "yem-stc-ad-dali",
        "name": "STC — Ad Dali' Southern Highland Front",
        "country_iso": "YEM",
        "actor_code": "YEM-STC",
        "actor_label": "STC",
        "theater": "Red Sea / Arabia",
        "region_name": "Ad Dali'",
        "color": "#0284C7",
        "status": "frontlines_groundline_baseline",
        "source": "ACLED / Multi-Source Yemen Admin-2 Baseline",
        "summary": "STC and Southern Resistance highland defense line across 6 southern Ad Dali' districts facing Ansar Allah.",
        "subunits": {
            "Ad Dali'": [
                "Ad Dali'", "Al Azariq", "Al Hasayn", "Al Husha",
                "Ash Shu'ayb", "Jahaf",
            ],
        },
    },
    {
        "pocket_id": "yem-stc-shabwah",
        "name": "STC — Shabwah Defense Forces Energy & Coastal Belt (Ataq–Balhaf)",
        "country_iso": "YEM",
        "actor_code": "YEM-STC",
        "actor_label": "STC",
        "theater": "Red Sea / Arabia",
        "region_name": "Shabwah",
        "color": "#0284C7",
        "status": "frontlines_groundline_baseline",
        "source": "ACLED / Multi-Source Yemen Admin-2 Baseline",
        "summary": "STC-aligned Shabwah Defense Forces control across Ataq, Mayfa'ah, Radum (Balhaf LNG), Habban, Ar Rawdah, and northern Shabwah desert districts.",
        "subunits": {
            "Shabwah": [
                "Ar Rawdah", "Arma'a", "At Talh", "Ataq", "Dahr", "Habban",
                "Jardan", "Mayfa'ah", "Radum",
            ],
        },
    },
    {
        "pocket_id": "yem-stc-mukalla-socotra",
        "name": "STC — Coastal Hadramawt (Mukalla) & Socotra Archipelago",
        "country_iso": "YEM",
        "actor_code": "YEM-STC",
        "actor_label": "STC",
        "theater": "Red Sea / Arabia",
        "region_name": "Coastal Hadramawt / Socotra",
        "color": "#0284C7",
        "status": "frontlines_groundline_baseline",
        "source": "ACLED / Multi-Source Yemen Admin-2 Baseline",
        "summary": "STC-aligned Hadrami Elite Forces along the Arabian Sea littoral (Al Mukalla, Ash Shihr, Ad Dis) and STC de facto control of Socotra Archipelago.",
        "subunits": {
            "Hadramawt": [
                "Ad Dis", "Al Mukalla", "Al Mukalla City",
                "Ar Raydah wa Qussay'ar", "Ash Shihr", "Brum Mayf'ah",
                "Ghayl Bawazir", "Ghayl bin Yamin", "Hajar", "Yab'uth",
            ],
            "Socotra": "*",
        },
    },
    {
        "pocket_id": "yem-plc-marib",
        "name": "PLC — Ma'rib Energy & Military Core (Ma'rib City, Al Wadi & Raghwan)",
        "country_iso": "YEM",
        "actor_code": "YEM-PLC",
        "actor_label": "PLC",
        "theater": "Red Sea / Arabia",
        "region_name": "Ma'rib",
        "color": "#16A34A",
        "status": "frontlines_groundline_baseline",
        "source": "UN Panel / ACLED / OCHA Admin-2 Baseline",
        "summary": "Presidential Leadership Council (PLC) and Yemeni National Army core stronghold defending Ma'rib City, Safer oilfields (Ma'rib district), and Raghwan.",
        "subunits": {
            "Ma'rib": ["Ma'rib", "Ma'rib City", "Raghwan"],
        },
    },
    {
        "pocket_id": "yem-plc-hadramawt-maharah",
        "name": "PLC — Wadi Hadramawt (First Military Region) & Al Maharah",
        "country_iso": "YEM",
        "actor_code": "YEM-PLC",
        "actor_label": "PLC",
        "theater": "Red Sea / Arabia",
        "region_name": "Wadi Hadramawt / Al Maharah",
        "color": "#16A34A",
        "status": "frontlines_groundline_baseline",
        "source": "UN Panel / ACLED / OCHA Admin-2 Baseline",
        "summary": "PLC and First Military Region control across interior Wadi Hadramawt (Sayun, Tarim, Shibam, Al Abr, Thamud — 18 districts) and all 9 Al Maharah districts bordering Oman.",
        "subunits": {
            "Hadramawt": [
                "Ad Dulay'ah", "Al Abr", "Al Qaff", "Al Qatn", "Amd", "As Sawm",
                "Daw'an", "Hajar As Say'ar", "Haridah", "Rakhyah", "Rumah",
                "Sah", "Sayun", "Shibam", "Tarim", "Thamud", "Wadi Al Ayn",
                "Zamakh wa Manwokh",
            ],
            "Al Maharah": "*",
        },
    },
    {
        "pocket_id": "yem-plc-taiz",
        "name": "PLC — Ta'iz City & Southern Highlands Axis (Ta'iz–At Turbah)",
        "country_iso": "YEM",
        "actor_code": "YEM-PLC",
        "actor_label": "PLC",
        "theater": "Red Sea / Arabia",
        "region_name": "Ta'iz / Al Maqatirah",
        "color": "#16A34A",
        "status": "frontlines_groundline_baseline",
        "source": "UN Panel / ACLED / OCHA Admin-2 Baseline",
        "summary": "PLC Ta'iz Military Axis control over Ta'iz City (Al Mudhaffar, Al Qahirah, Salah) and southern highland districts down to At Turbah and Al Maqatirah.",
        "subunits": {
            "Ta'iz": [
                "Al Ma'afer", "Al Mawasit", "Al Misrakh", "Al Mudhaffar",
                "Al Qahirah", "As Silw", "Ash Shamayatayn", "Jabal Habashi",
                "Mashr'ah Wa Hadnan", "Sabir Al Mawadim", "Salah", "Sami'",
            ],
            "Lahj": ["Al Maqatirah"],
        },
    },
    {
        "pocket_id": "yem-plc-midi-hayran",
        "name": "PLC — Hajjah Northern Red Sea Border Strip (Midi & Hayran)",
        "country_iso": "YEM",
        "actor_code": "YEM-PLC",
        "actor_label": "PLC",
        "theater": "Red Sea / Arabia",
        "region_name": "North Hajjah",
        "color": "#16A34A",
        "status": "frontlines_groundline_baseline",
        "source": "UN Panel / ACLED / OCHA Admin-2 Baseline",
        "summary": "PLC 5th Military Region coastal border foothold in Midi and Hayran adjacent to Saudi Jizan province.",
        "subunits": {
            "Hajjah": ["Hayran", "Midi"],
        },
    },
]


# =============================================================================
# 3. EXTENDED CONFLICT THEATERS — Admin-1 Irregular Polygons
#    (CAF, TCD, COD, MLI, BFA, NER, NGA, LBY, SYR, IRQ, LBN, PSE, AFG, PAK)
#    Derived from admin1-substate-horn.geojson
# =============================================================================
ADMIN1_POCKETS = {
    # --- CENTRAL AFRICAN REPUBLIC (CAF) ---
    ("CAF", "Vakaga Prefecture"): ("CAF-PRNC-MISIRIA", "PRNC / Misiria (RSF-Aligned)", "Central Africa", "#EA580C", "verified_multi_source", "UN MINUSCA / ACLED Baseline (Admin-1)", "PRNC / Misiria cross-border armed pocket linking Vakaga to Darfur."),
    ("CAF", "Haute-Kotto Prefecture"): ("CAF-FPRC-CPC", "FPRC / CPC", "Central Africa", "#DC2626", "verified_multi_source", "UN MINUSCA / ACLED Baseline (Admin-1)", "FPRC / CPC contested artisanal-mining and bush corridors."),
    ("CAF", "Haut-Mbomou Prefecture"): ("CAF-CPC", "CPC / Azande Periphery", "Central Africa", "#F97316", "verified_multi_source", "UN MINUSCA / ACLED Baseline (Admin-1)", "CPC and local self-defense contested borderlands near South Sudan and DRC."),
    ("CAF", "Mbomou Prefecture"): ("CAF-CPC", "CPC", "Central Africa", "#F97316", "verified_multi_source", "UN MINUSCA / ACLED Baseline (Admin-1)", "CPC rural insurgent pockets in southeastern CAR."),
    ("CAF", "Basse-Kotto Prefecture"): ("CAF-CPC", "CPC", "Central Africa", "#F97316", "verified_multi_source", "UN MINUSCA / ACLED Baseline (Admin-1)", "CPC contested riverine corridors along the Ubangi frontier."),

    # --- CHAD (TCD) ---
    ("TCD", "Lac"): ("TCD-ISWAP", "ISWAP / Boko Haram", "Lake Chad", "#991B1B", "verified_multi_source", "ACLED / MNJTF Multi-Source Baseline (Admin-1)", "ISWAP / Boko Haram island pockets in the Lake Chad basin."),
    ("TCD", "Tibesti"): ("TCD-FACT-NORTH", "FACT / Northern Borderland Militias", "Sahel", "#D97706", "verified_multi_source", "ACLED / Multi-Source Baseline (Admin-1)", "Northern desert insurgency and artisanal-gold borderland corridor in Tibesti."),

    # --- DR CONGO (COD) ---
    ("COD", "North Kivu"): ("COD-M23-AFC", "M23 / AFC", "Great Lakes", "#DC2626", "verified_multi_source", "UN MONUSCO / ACLED Baseline (Admin-1)", "M23 / Alliance Fleuve Congo operational control and frontline pockets across North Kivu."),
    ("COD", "South Kivu"): ("COD-M23-AFC", "M23 / AFC", "Great Lakes", "#DC2626", "verified_multi_source", "UN MONUSCO / ACLED Baseline (Admin-1)", "M23 / AFC and allied Twirwaneho operational pockets in South Kivu."),
    ("COD", "Orientale"): ("COD-ADF-CODECO", "ADF / CODECO", "Great Lakes", "#EA580C", "verified_multi_source", "UN MONUSCO / ACLED Baseline (Admin-1)", "ADF and CODECO insurgent operational pockets across Ituri and eastern Orientale."),

    # --- SAHEL & WEST AFRICA (MLI, BFA, NER, NGA) ---
    ("MLI", "Kidal"): ("MLI-AZAWAD-JNIM", "CSP-FLA (Azawad) / JNIM", "Sahel", "#D97706", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline (Admin-1)", "CSP-FLA (Azawad) and JNIM contested desert pockets outside FAMa garrisons."),
    ("MLI", "Tombouctou"): ("MLI-AZAWAD-JNIM", "CSP-FLA (Azawad) / JNIM", "Sahel", "#D97706", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline (Admin-1)", "JNIM and Azawad faction contested rural pockets across Tombouctou."),
    ("MLI", "Gao"): ("MLI-JNIM-ISGS", "JNIM / ISGS", "Sahel", "#DC2626", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline (Admin-1)", "ISGS and JNIM tri-border operational pockets across Gao and Menaka approaches."),
    ("MLI", "Mopti"): ("MLI-JNIM-ISGS", "JNIM (Katiba Macina)", "Sahel", "#DC2626", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline (Admin-1)", "JNIM Katiba Macina rural insurgency pockets across central Mali."),
    ("BFA", "Soum"): ("BFA-JNIM-ISGS", "JNIM / ISGS", "Sahel", "#DC2626", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline (Admin-1)", "JNIM rural encirclement pocket in Soum Province."),
    ("BFA", "Oudalan"): ("BFA-JNIM-ISGS", "ISGS (Islamic State Sahel)", "Sahel", "#B91C1C", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline (Admin-1)", "ISGS tri-border operational pocket in northern Oudalan."),
    ("BFA", "Séno"): ("BFA-JNIM-ISGS", "JNIM / ISGS", "Sahel", "#DC2626", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline (Admin-1)", "JNIM / ISGS contested corridor around Dori."),
    ("BFA", "Yagha"): ("BFA-JNIM-ISGS", "ISGS / JNIM", "Sahel", "#B91C1C", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline (Admin-1)", "ISGS / JNIM borderland operational pocket adjacent to Niger."),
    ("BFA", "Gnagna"): ("BFA-JNIM-ISGS", "JNIM", "Sahel", "#DC2626", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline (Admin-1)", "JNIM eastern Burkina Faso operational pocket."),
    ("BFA", "Gourma"): ("BFA-JNIM-ISGS", "JNIM", "Sahel", "#DC2626", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline (Admin-1)", "JNIM contested highway and rural pockets in Gourma."),
    ("BFA", "Tapoa"): ("BFA-JNIM-ISGS", "JNIM", "Sahel", "#DC2626", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline (Admin-1)", "JNIM W-Park borderland sanctuary in Tapoa."),
    ("BFA", "Kompienga"): ("BFA-JNIM-ISGS", "JNIM", "Sahel", "#DC2626", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline (Admin-1)", "JNIM southern corridor bordering Togo and Benin."),
    ("NER", "Tillabéri"): ("NER-ISGS", "ISGS (Islamic State Sahel)", "Sahel", "#B91C1C", "verified_multi_source", "ACLED / Multi-Source Sahel Baseline (Admin-1)", "ISGS tri-border operational pockets in western Tillabéri."),
    ("NER", "Diffa"): ("NER-ISWAP", "ISWAP / Boko Haram", "Lake Chad", "#991B1B", "verified_multi_source", "ACLED / MNJTF Multi-Source Baseline (Admin-1)", "ISWAP Lake Chad basin cross-border pockets in Diffa."),
    ("NGA", "Borno State"): ("NGA-ISWAP", "ISWAP / Boko Haram", "Lake Chad", "#991B1B", "verified_multi_source", "ACLED / MNJTF Multi-Source Baseline (Admin-1)", "ISWAP and JAS (Boko Haram) Lake Chad and Sambisa pockets in Borno."),
    ("NGA", "Yobe State"): ("NGA-ISWAP", "ISWAP", "Lake Chad", "#991B1B", "verified_multi_source", "ACLED / MNJTF Multi-Source Baseline (Admin-1)", "ISWAP desert transit and ambush pockets in northern Yobe."),
    ("NGA", "Adamawa State"): ("NGA-ISWAP", "ISWAP / Boko Haram", "Lake Chad", "#991B1B", "verified_multi_source", "ACLED / MNJTF Multi-Source Baseline (Admin-1)", "ISWAP Mandara-fringe spillover pockets in northern Adamawa."),
    ("NGA", "Zamfara State"): ("NGA-NW-ARMED", "NW Armed Groups", "West Africa", "#EA580C", "verified_multi_source", "ACLED / Multi-Source Baseline (Admin-1)", "Northwestern armed group forest sanctuaries across Zamfara."),
    ("NGA", "Katsina State"): ("NGA-NW-ARMED", "NW Armed Groups", "West Africa", "#EA580C", "verified_multi_source", "ACLED / Multi-Source Baseline (Admin-1)", "Northwestern armed group rural pockets in southern Katsina."),
    ("NGA", "Sokoto State"): ("NGA-NW-ARMED", "NW Armed Groups / Lakurawa", "West Africa", "#EA580C", "verified_multi_source", "ACLED / Multi-Source Baseline (Admin-1)", "Cross-border Sahel-linked armed pockets in eastern and northern Sokoto."),

    # --- LIBYA (LBY) ---
    ("LBY", "Tripoli"): ("LBY-GNU", "GNU-Aligned Coalitions", "Maghreb", "#2563EB", "frontlines_groundline_baseline", "UNSMIL / ACLED Multi-Source Baseline (Admin-1)", "GNU-aligned western armed coalition territorial zone."),
    ("LBY", "Misrata"): ("LBY-GNU", "GNU-Aligned Coalitions", "Maghreb", "#2563EB", "frontlines_groundline_baseline", "UNSMIL / ACLED Multi-Source Baseline (Admin-1)", "Misrata brigade coalition maritime and security hub."),
    ("LBY", "Benghazi"): ("LBY-LNA", "LNA (Eastern Command)", "Maghreb", "#B91C1C", "frontlines_groundline_baseline", "UNSMIL / ACLED Multi-Source Baseline (Admin-1)", "LNA Eastern Command core headquarters and Cyrenaica belt."),
    ("LBY", "Sirte"): ("LBY-LNA", "LNA (Eastern Command)", "Maghreb", "#B91C1C", "frontlines_groundline_baseline", "UNSMIL / ACLED Multi-Source Baseline (Admin-1)", "LNA central ceasefire line and Oil Crescent western hinge."),
    ("LBY", "Sabha"): ("LBY-LNA", "LNA (Southern Command)", "Maghreb", "#B91C1C", "frontlines_groundline_baseline", "UNSMIL / ACLED Multi-Source Baseline (Admin-1)", "LNA Fezzan southern desert command and Sahel transit hub."),
    ("LBY", "Kufra"): ("LBY-LNA", "LNA / Subul al-Salam", "Maghreb", "#B91C1C", "frontlines_groundline_baseline", "UNSMIL / ACLED Multi-Source Baseline (Admin-1)", "LNA southeastern desert logistics node bordering Sudan and Chad."),

    # --- LEVANT & MESOPOTAMIA (SYR, IRQ, LBN, PSE) ---
    ("SYR", "As-Suwayda"): ("SYR-DRUZE", "Suwayda Druze Autonomy", "Levant", "#0D9488", "frontlines_groundline_baseline", "Multi-Source Levant Groundline Baseline (Admin-1)", "Local Druze self-defense and autonomous civic-security pocket in As-Suwayda."),
    ("SYR", "Al-Hasakah"): ("SYR-SDF", "SDF / DAANES", "Levant", "#EAB308", "frontlines_groundline_baseline", "UN OCHA / Multi-Source Baseline (Admin-1)", "SDF northeastern Syria core administrative and security zone."),
    ("SYR", "Al-Raqqah"): ("SYR-SDF", "SDF / DAANES", "Levant", "#EAB308", "frontlines_groundline_baseline", "UN OCHA / Multi-Source Baseline (Admin-1)", "SDF Euphrates basin operational zone."),
    ("SYR", "Deir ez-Zor"): ("SYR-SDF", "SDF / Contested Euphrates", "Levant", "#EAB308", "frontlines_groundline_baseline", "UN OCHA / Multi-Source Baseline (Admin-1)", "SDF eastern Euphrates pockets and tribal-contested corridors."),
    ("IRQ", "Erbil"): ("IRQ-KRG-KDP", "KRG (KDP Zone)", "Mesopotamia", "#CA8A04", "frontlines_groundline_baseline", "Multi-Source Regional Baseline (Admin-1)", "Kurdistan Regional Government KDP / Peshmerga administrative zone."),
    ("IRQ", "Duhok"): ("IRQ-KRG-KDP", "KRG (KDP Zone)", "Mesopotamia", "#CA8A04", "frontlines_groundline_baseline", "Multi-Source Regional Baseline (Admin-1)", "KRG KDP borderland zone with northern mountain counter-insurgency friction."),
    ("IRQ", "Sulaymaniyah"): ("IRQ-KRG-PUK", "KRG (PUK Zone)", "Mesopotamia", "#16A34A", "frontlines_groundline_baseline", "Multi-Source Regional Baseline (Admin-1)", "KRG PUK administrative and security zone in eastern Iraqi Kurdistan."),
    ("LBN", "South"): ("LBN-SOUTH", "Hezbollah / Contested South", "Levant", "#EA580C", "verified_multi_source", "UNIFIL / Multi-Source Baseline (Admin-1)", "Contested southern Lebanon Blue Line security zone."),
    ("LBN", "Nabatieh"): ("LBN-SOUTH", "Hezbollah / Contested South", "Levant", "#EA580C", "verified_multi_source", "UNIFIL / Multi-Source Baseline (Admin-1)", "Contested Nabatieh–Litani operational corridor."),
    ("LBN", "Beqaa"): ("LBN-BEQAA", "Hezbollah / Contested Beqaa", "Levant", "#EA580C", "verified_multi_source", "Multi-Source Levant Baseline (Admin-1)", "Beqaa Valley logistics and Syrian-border contested zone."),
    ("PSE", "Gaza"): ("PSE-GAZA", "Gaza Strip (Active Conflict)", "Levant", "#991B1B", "verified_multi_source", "UN OCHA / Multi-Source Baseline (Admin-1)", "Active conflict and humanitarian monitoring zone in Gaza Strip."),
    ("PSE", "West Bank"): ("PSE-WB", "West Bank (Contested Pockets)", "Levant", "#D97706", "verified_multi_source", "UN OCHA / Multi-Source Baseline (Admin-1)", "Contested urban and Area A/B/C operational pockets across the West Bank."),

    # --- SOUTH-CENTRAL ASIA (AFG, PAK) ---
    ("AFG", "Baghlan"): ("AFG-NRF", "NRF / Anti-IEA Pockets", "South-Central Asia", "#2563EB", "verified_multi_source", "ACLED / UNAMA Multi-Source Baseline (Admin-1)", "NRF / AFF guerrilla pockets in Andarab and Baghlan highlands."),
    ("AFG", "Parwan"): ("AFG-NRF", "NRF / Anti-IEA Pockets", "South-Central Asia", "#2563EB", "verified_multi_source", "ACLED / UNAMA Multi-Source Baseline (Admin-1)", "Anti-IEA resistance activity along the Salang–Panjshir approach."),
    ("AFG", "Badakhshan"): ("AFG-NRF", "NRF / Contested Frontier", "South-Central Asia", "#2563EB", "verified_multi_source", "ACLED / UNAMA Multi-Source Baseline (Admin-1)", "Northeastern mountain pockets bordering Tajikistan."),
    ("AFG", "Kunar"): ("AFG-ISKP", "ISKP (Contested Pocket)", "South-Central Asia", "#7F1D1D", "verified_multi_source", "ACLED / UNAMA Multi-Source Baseline (Admin-1)", "ISKP eastern mountain cells along the Durand Line."),
    ("AFG", "Nangarhar"): ("AFG-ISKP", "ISKP (Contested Pocket)", "South-Central Asia", "#7F1D1D", "verified_multi_source", "ACLED / UNAMA Multi-Source Baseline (Admin-1)", "ISKP clandestine cells in eastern Nangarhar."),
    ("PAK", "Khyber Pakhtunkhwa"): ("PAK-TTP", "TTP (Tehrik-i-Taliban Pakistan)", "South-Central Asia", "#EA580C", "verified_multi_source", "ACLED / Multi-Source Baseline (Admin-1)", "TTP insurgent operational pockets across southern and frontier KP."),
    ("PAK", "Federally Administered Tribal Areas"): ("PAK-TTP", "TTP (Tehrik-i-Taliban Pakistan)", "South-Central Asia", "#EA580C", "verified_multi_source", "ACLED / Multi-Source Baseline (Admin-1)", "TTP Waziristan–Bajaur frontier insurgent belt."),
    ("PAK", "Balochistan"): ("PAK-BLA", "BLA / Baloch Insurgent Pockets", "South-Central Asia", "#D97706", "verified_multi_source", "ACLED / Multi-Source Baseline (Admin-1)", "BLA / BLF rural highway and resource-corridor insurgent pockets."),
}


def main():
    features = []
    per_country = Counter()
    per_admin_level = Counter()
    per_theater_level = defaultdict(Counter)
    per_actor = Counter()
    subunits_by_country = Counter()

    # -------------------------------------------------------------------------
    # 1. Ethiopia (ETH) — Admin-3 Woredas topologically dissolved by zone
    # -------------------------------------------------------------------------
    eth_woredas = json.loads(ETH_WOREDAS_PATH.read_text(encoding="utf-8"))
    by_zone = defaultdict(list)
    for f in eth_woredas.get("features", []):
        p = f.get("properties", {})
        by_zone[(p.get("ADM1_NAME", ""), p.get("ADM2_NAME", ""))].append(f["geometry"])

    for pid, name, adm1, adm2_set, acode, alabel, color, status, src, summary in ETH_WOREDA_POCKETS:
        geoms = []
        for a2 in sorted(adm2_set):
            zone_geoms = by_zone.get((adm1, a2), [])
            assert zone_geoms, f"No ETH woredas for ({adm1}, {a2}) in {pid}"
            geoms.extend(zone_geoms)
        dissolved = dissolve_geoms(geoms, ndigits=3, min_step=0.008)
        feat = make_feature(
            pocket_id=pid,
            name=name,
            country_iso="ETH",
            actor_code=acode,
            actor_label=alabel,
            theater="Ethiopia",
            region_name=adm1,
            color=color,
            corroboration_status=status,
            source=src,
            summary=summary,
            geometry=dissolved,
            admin_level="admin3",
            sub_units_count=len(geoms),
        )
        features.append(feat)
        per_country["ETH"] += 1
        per_admin_level["admin3"] += 1
        per_theater_level["Ethiopia"]["admin3"] += 1
        per_actor[f"ETH:{alabel}"] += 1
        subunits_by_country["ETH"] += len(geoms)

    # -------------------------------------------------------------------------
    # 2. Admin-2 Subunits (SDN, SSD, SOM, YEM) topologically dissolved
    # -------------------------------------------------------------------------
    adm2_data = json.loads(ADMIN2_PATH.read_text(encoding="utf-8"))
    by_iso_parent = defaultdict(dict)
    for f in adm2_data.get("features", []):
        p = f.get("properties", {})
        iso = p.get("iso", "")
        if iso == "ERI":
            continue
        parent = p.get("parent", "")
        dname = p.get("name", "")
        by_iso_parent[(iso, parent)][dname] = f["geometry"]

    assigned_admin2 = set()
    for spec in ADMIN2_POCKETS:
        iso = spec["country_iso"]
        assert iso in {"SDN", "SSD", "SOM", "YEM"}, f"Unexpected Admin-2 ISO: {iso}"
        geoms = []
        for parent, selector in spec["subunits"].items():
            parent_map = by_iso_parent.get((iso, parent), {})
            assert parent_map, f"Missing Admin-2 parent ({iso}, {parent}) in {spec['pocket_id']}"
            if selector == "*":
                chosen_names = sorted(parent_map.keys())
            else:
                chosen_names = list(selector)
            for dname in chosen_names:
                assert dname in parent_map, f"Missing Admin-2 district ({iso}, {parent}, {dname}) in {spec['pocket_id']}"
                uid = (iso, parent, dname)
                assert uid not in assigned_admin2, f"OVERLAP: Admin-2 district {uid} assigned twice!"
                assigned_admin2.add(uid)
                geoms.append(parent_map[dname])

        dissolved = dissolve_geoms(geoms, ndigits=3, min_step=0.006)
        feat = make_feature(
            pocket_id=spec["pocket_id"],
            name=spec["name"],
            country_iso=iso,
            actor_code=spec["actor_code"],
            actor_label=spec["actor_label"],
            theater=spec["theater"],
            region_name=spec["region_name"],
            color=spec["color"],
            corroboration_status=spec["status"],
            source=spec["source"],
            summary=spec["summary"],
            geometry=dissolved,
            admin_level="admin2",
            sub_units_count=len(geoms),
        )
        features.append(feat)
        per_country[iso] += 1
        per_admin_level["admin2"] += 1
        per_theater_level[spec["theater"]]["admin2"] += 1
        per_actor[f"{iso}:{spec['actor_label']}"] += 1
        subunits_by_country[iso] += len(geoms)

    # -------------------------------------------------------------------------
    # 3. Extended Conflict Theaters — Admin-1 Irregular Polygons
    # -------------------------------------------------------------------------
    adm1_data = json.loads(ADMIN1_PATH.read_text(encoding="utf-8"))
    matched_keys = set()
    for f in adm1_data.get("features", []):
        p = f.get("properties", {})
        iso = p.get("country_iso", "")
        if iso == "ERI":
            continue  # Strictly preserve 100% sovereign EDF control in Eritrea
        aname = p.get("name", "")
        key = (iso, aname)
        if key not in ADMIN1_POCKETS or key in matched_keys:
            continue
        matched_keys.add(key)
        acode, alabel, theater, color, status, src, summary = ADMIN1_POCKETS[key]
        geom = clean_geometry(f["geometry"], ndigits=3, min_step=0.01)
        slug = aname.lower().replace(" ", "-").replace("'", "").replace("’", "")
        pid = f"{iso.lower()}-{acode.lower()}-{slug}"
        feat = make_feature(
            pocket_id=pid,
            name=f"{aname} — {alabel}",
            country_iso=iso,
            actor_code=acode,
            actor_label=alabel,
            theater=theater,
            region_name=aname,
            color=color,
            corroboration_status=status,
            source=src,
            summary=summary,
            geometry=geom,
            admin_level="admin1",
            sub_units_count=1,
        )
        features.append(feat)
        per_country[iso] += 1
        per_admin_level["admin1"] += 1
        per_theater_level[theater]["admin1"] += 1
        per_actor[f"{iso}:{alabel}"] += 1
        subunits_by_country[iso] += 1

    missing = set(ADMIN1_POCKETS.keys()) - matched_keys
    assert not missing, f"Unmatched Admin-1 pocket keys: {missing}"

    # -------------------------------------------------------------------------
    # 4. Strict Invariants & Output Serialization
    # -------------------------------------------------------------------------
    eri_count = sum(1 for f in features if f["properties"]["country_iso"] == "ERI")
    assert eri_count == 0, f"ERI sovereignty invariant breached: {eri_count} pockets!"
    som_isos = {f["properties"]["country_iso"] for f in features if f["properties"]["actor_code"].startswith("SOM-")}
    assert som_isos == {"SOM"}, f"Somalia unified ISO invariant breached: {som_isos}"
    arduf_isos = {f["properties"]["country_iso"] for f in features if f["properties"]["actor_code"] == "ETH-ARDUF"}
    assert arduf_isos == {"ETH"}, f"ARDUF ETH invariant breached: {arduf_isos}"
    assert all(f["properties"]["corroboration_status"] in ALLOWED_STATUSES for f in features)
    assert all(f["properties"]["as_of_utc"] == AS_OF for f in features)
    pocket_ids = [f["properties"]["pocket_id"] for f in features]
    assert len(pocket_ids) == len(set(pocket_ids)), "Duplicate pocket_id detected!"

    required_props = (
        "pocket_id",
        "actor_code",
        "actor_label",
        "country_iso",
        "name",
        "admin_level",
        "color",
        "corroboration_status",
        "source",
        "as_of_utc",
    )
    for f in features:
        for k in required_props:
            assert f["properties"].get(k), f"Missing {k} on {f['properties'].get('pocket_id')}"
        assert f["geometry"]["type"] in {"Polygon", "MultiPolygon"}
        assert f["properties"]["area_km2"] > 0, f"Zero-area geometry on {f['properties']['pocket_id']}"

    fc = {
        "type": "FeatureCollection",
        "metadata": {
            "layer": "defacto_verified_pockets",
            "description": "Verified multi-source and Groundline/Frontlines.et baseline de facto operational pockets derived exclusively from real Admin-3 (ETH), Admin-2 (SDN, SSD, SOM, YEM), and Admin-1 (extended conflict theaters) polygons.",
            "eri_non_edf_pockets": 0,
            "somalia_iso_invariant": "SOM",
            "arduf_country_invariant": "ETH",
            "synthetic_shapes": 0,
            "as_of_utc": AS_OF,
            "feature_count": len(features),
            "country_count": len(per_country),
            "admin_level_counts": dict(sorted(per_admin_level.items())),
            "subunits_dissolved_by_country": dict(sorted(subunits_by_country.items())),
        },
        "features": features,
    }
    OUT.write_text(json.dumps(fc, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
    size_bytes = OUT.stat().st_size
    size_kb = size_bytes / 1024.0
    size_mb = size_bytes / (1024.0 * 1024.0)
    assert size_bytes < MAX_BYTES, f"Output exceeds 2.8 MB limit: {size_mb:.3f} MB"

    print(f"Wrote {len(features)} verified/baseline pockets across {len(per_country)} countries ({size_kb:.1f} KB / {size_mb:.3f} MB) -> {OUT}")
    print("ERI non-EDF pockets:", eri_count)
    print("By admin_level:", dict(sorted(per_admin_level.items())))
    print("By theater & admin_level:", {t: dict(c) for t, c in sorted(per_theater_level.items())})
    print("Per-country pockets:", dict(sorted(per_country.items())))
    print("Subunits dissolved per country:", dict(sorted(subunits_by_country.items())))
    print("Per-actor pockets:", dict(sorted(per_actor.items())))


if __name__ == "__main__":
    main()
