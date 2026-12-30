#!/usr/bin/env python3
"""Sync attributed @EthioMapping Google My Maps pockets into RFC 7946 GeoJSON.

Writes only data/v1/geo/attributed-pockets.geojson. Never edits verified
multi-source control layers. Clips or drops geometry that would distort
One-Somalia (ISO: SOM) or 100% sovereign control inside Eritrea (ERI).
"""
from __future__ import annotations

import argparse
import io
import json
import math
import os
import re
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DEFAULT = ROOT / "data/v1/geo/attributed-pockets.geojson"
PROTECTED_NAMES = {
    "military-control.geojson",
    "control-defacto.geojson",
    "admin1-substate-horn.geojson",
    "priority-subunits.geojson",
    "eth-woredas-admin3.geojson",
    "arteries.geojson",
}
ADMIN1_CANDIDATES = (
    ROOT / "data/v1/geo/admin1-substate-horn.geojson",
    ROOT / "snapshots/geo/admin1-substate-horn.geojson",
)
ADMIN1_LIVE = "https://redseaintelligence.org/data/v1/geo/admin1-substate-horn.geojson"
KML_TMPL = "https://www.google.com/maps/d/kml?mid={mid}&forcekml=1"
UA = "RedSeaIntelligence/1.4 (https://redseaintelligence.org)"
SOURCE_CREDIT = "Attributed OSINT (@EthioMapping)"
DISPLAY_BADGE = "Attributed OSINT — Treat With Caution"
LAYER_TIER = "unverified_osint"
CORROBORATION = "single_source_unverified"
MAP_ID_RE = re.compile(r"^[A-Za-z0-9_-]{10,}$")
MID_IN_URL_RE = re.compile(r"[?&]mid=([A-Za-z0-9_-]+)")
MONTHS = {
    "JAN": 1, "JANUARY": 1, "FEB": 2, "FEBRUARY": 2, "MAR": 3, "MARCH": 3,
    "APR": 4, "APRIL": 4, "MAY": 5, "JUN": 6, "JUNE": 6, "JUL": 7, "JULY": 7,
    "AUG": 8, "AUGUST": 8, "SEP": 9, "SEPT": 9, "SEPTEMBER": 9, "OCT": 10,
    "OCTOBER": 10, "NOV": 11, "NOVEMBER": 11, "DEC": 12, "DECEMBER": 12,
}
DATE_RANGE_RE = re.compile(
    r"\b(" + "|".join(sorted(MONTHS, key=len, reverse=True)) + r")"
    r"[-\s]*(\d{1,2})"
    r"(?:\s*[-–]\s*(?:(" + "|".join(sorted(MONTHS, key=len, reverse=True)) + r")[-\s]*)?(\d{1,2}))?"
    r"(?:\s*/\s*(\d{2,4}))?",
    re.I,
)
TROOP_RE = re.compile(
    r"\b(troops?|battalions?|batallions?|regiments?|mechani[sz]ed|"
    r"infiltrat(?:e|ed|ion|ions)|mobili[sz](?:e|ed|ing|ation)|"
    r"garrisons?|barracks|amassing|troop concentrations?|"
    r"batallion camps?|battalion camps?|army\s+\d+|"
    r"combatants?|assembled|body of forces|edf positions|"
    r"military positions|unit positions)\b",
    re.I,
)
SHELTER_RE = re.compile(
    r"\b(shelters?|idp camps?|refugee camps?|reception (?:area|centre|center)s?|"
    r"displaced persons?|collective centres?|collective centers?)\b",
    re.I,
)
REGION_RE = re.compile(
    r"\b(region|province|zoba|operational pocket|salient|presence|"
    r"de facto|controlled|contested|offensive|incursion)\b",
    re.I,
)
SOL_RE = re.compile(
    r"\b(somaliland independence|independent somaliland|republic of somaliland|"
    r"iso[:\s-]*sol|\bsol\b|separate somaliland state)\b",
    re.I,
)
HTML_TAG_RE = re.compile(r"<[^>]+>")
WS_RE = re.compile(r"\s+")

try:
    from shapely.geometry import LineString, MultiLineString, MultiPolygon, Point, Polygon, mapping, shape
    from shapely.ops import unary_union
    from shapely.validation import make_valid
    HAS_SHAPELY = True
except ImportError:
    HAS_SHAPELY = False
    LineString = MultiLineString = MultiPolygon = Point = Polygon = mapping = shape = None
    unary_union = make_valid = None


def utc_now(now=None):
    if now is None:
        return datetime.now(timezone.utc)
    if now.tzinfo is None:
        return now.replace(tzinfo=timezone.utc)
    return now.astimezone(timezone.utc)


def iso_z(dt):
    return utc_now(dt).isoformat(timespec="seconds").replace("+00:00", "Z")


def clean_text(value):
    text = HTML_TAG_RE.sub(" ", str(value or ""))
    return WS_RE.sub(" ", text).strip()


def local(tag):
    return tag.split("}")[-1] if tag else ""


def parse_source(raw):
    text = (raw or "").strip()
    if not text:
        raise ValueError("missing map link, map id, or local KML/KMZ path")
    path = Path(text)
    if path.suffix.lower() in {".kml", ".kmz"} or path.is_file():
        if not path.is_file():
            raise FileNotFoundError(f"local source not found: {path}")
        return {"kind": "file", "path": path.resolve()}
    mid = None
    if MAP_ID_RE.fullmatch(text) and "://" not in text and "/" not in text:
        mid = text
    else:
        parsed = urllib.parse.urlparse(text)
        qs = urllib.parse.parse_qs(parsed.query)
        if qs.get("mid"):
            mid = qs["mid"][0]
        else:
            match = MID_IN_URL_RE.search(text)
            if match:
                mid = match.group(1)
    if not mid or not MAP_ID_RE.fullmatch(mid):
        raise ValueError(f"could not parse a Google My Maps id from: {raw}")
    return {
        "kind": "remote",
        "mid": mid,
        "viewer": f"https://www.google.com/maps/d/viewer?mid={mid}",
        "kml": KML_TMPL.format(mid=urllib.parse.quote(mid, safe="")),
    }


def http_get(url, timeout=25):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    last_err = None
    for attempt in range(2):  # first try + at most 1 retry
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read(), getattr(resp, "status", 200)
        except urllib.error.HTTPError as err:
            last_err = err
            if err.code == 429 or err.code >= 500:
                if attempt == 0:
                    time.sleep(1.5)
                    continue
            raise
        except (TimeoutError, urllib.error.URLError, OSError) as err:
            last_err = err
            if attempt == 0:
                time.sleep(1.5)
                continue
            raise
    raise last_err


def read_kml_bytes(source):
    if source["kind"] == "file":
        data = source["path"].read_bytes()
        if source["path"].suffix.lower() == ".kmz" or data[:2] == b"PK":
            return unzip_kmz(data)
        return data
    body, _status = http_get(source["kml"])
    if body[:2] == b"PK":
        return unzip_kmz(body)
    return body


def unzip_kmz(data):
    with zipfile.ZipFile(io.BytesIO(data)) as zf:
        names = [n for n in zf.namelist() if n.lower().endswith(".kml")]
        if not names:
            raise ValueError("KMZ contains no KML")
        preferred = next((n for n in names if Path(n).name.lower() == "doc.kml"), names[0])
        return zf.read(preferred)


def looks_like_kml(data):
    head = data.lstrip()[:200].lower()
    return b"<kml" in head or b"<kml" in data[:2000].lower()


def child_text(el, name):
    for child in list(el):
        if local(child.tag) == name:
            return "".join(child.itertext())
    return ""


def parse_coords(text):
    coords = []
    for token in (text or "").split():
        parts = token.split(",")
        if len(parts) < 2:
            continue
        try:
            lon, lat = float(parts[0]), float(parts[1])
        except ValueError:
            continue
        if math.isfinite(lon) and math.isfinite(lat) and -180 <= lon <= 180 and -90 <= lat <= 90:
            coords.append((lon, lat))
    return coords


def close_ring(coords):
    if len(coords) < 3:
        return []
    ring = list(coords)
    if ring[0] != ring[-1]:
        ring.append(ring[0])
    return ring if len(ring) >= 4 else []


def collect_geometries(el):
    points, lines, polygons = [], [], []

    def walk(node):
        tag = local(node.tag)
        if tag == "Point":
            coords = parse_coords(child_text(node, "coordinates"))
            if coords:
                points.append(coords[0])
            return
        if tag == "LineString":
            coords = parse_coords(child_text(node, "coordinates"))
            if len(coords) >= 2:
                lines.append(coords)
            return
        if tag == "Polygon":
            rings = []
            outer = None
            for child in node.iter():
                ct = local(child.tag)
                if ct == "outerBoundaryIs":
                    outer = close_ring(parse_coords(child_text(child, "coordinates") or "".join(child.itertext())))
                    # coordinates may be nested deeper
                    if not outer:
                        for g in child.iter():
                            if local(g.tag) == "coordinates":
                                outer = close_ring(parse_coords(g.text or ""))
                elif ct == "innerBoundaryIs":
                    hole = None
                    for g in child.iter():
                        if local(g.tag) == "coordinates":
                            hole = close_ring(parse_coords(g.text or ""))
                    if hole:
                        rings.append(hole)
            if not outer:
                for g in node.iter():
                    if local(g.tag) == "coordinates":
                        outer = close_ring(parse_coords(g.text or ""))
                        break
            if outer:
                polygons.append([outer] + rings)
            return
        for child in list(node):
            walk(child)

    walk(el)
    return points, lines, polygons


def geometry_from_parts(points, lines, polygons):
    geoms = []
    if polygons:
        if len(polygons) == 1:
            geoms.append({"type": "Polygon", "coordinates": [[[x, y] for x, y in ring] for ring in polygons[0]]})
        else:
            geoms.append({
                "type": "MultiPolygon",
                "coordinates": [[[[x, y] for x, y in ring] for ring in poly] for poly in polygons],
            })
    if lines:
        if len(lines) == 1:
            geoms.append({"type": "LineString", "coordinates": [[x, y] for x, y in lines[0]]})
        else:
            geoms.append({"type": "MultiLineString", "coordinates": [[[x, y] for x, y in line] for line in lines]})
    if points:
        if len(points) == 1 and not geoms:
            return {"type": "Point", "coordinates": [points[0][0], points[0][1]]}
        for lon, lat in points:
            geoms.append({"type": "Point", "coordinates": [lon, lat]})
    if not geoms:
        return None
    if len(geoms) == 1:
        return geoms[0]
    return {"type": "GeometryCollection", "geometries": geoms}


def parse_kml(data):
    if not looks_like_kml(data):
        raise ValueError("response is not KML")
    root = ET.fromstring(data)
    features = []

    def walk(node, folders):
        tag = local(node.tag)
        next_folders = folders
        if tag in {"Folder", "Document"}:
            name = clean_text(child_text(node, "name"))
            if tag == "Folder" and name:
                next_folders = folders + [name]
        if tag == "Placemark":
            name = clean_text(child_text(node, "name"))
            desc = clean_text(child_text(node, "description"))
            points, lines, polygons = collect_geometries(node)
            geom = geometry_from_parts(points, lines, polygons)
            if geom:
                features.append({
                    "name": name,
                    "description": desc,
                    "folder": " / ".join(folders) if folders else "",
                    "geometry": geom,
                })
            return
        for child in list(node):
            walk(child, next_folders)

    walk(root, [])
    return features


def year_from(raw, fallback_year):
    if not raw:
        return fallback_year
    year = int(raw)
    if year < 100:
        year += 2000
    return year


def parse_as_of(text, fallback):
    latest = None
    for match in DATE_RANGE_RE.finditer(text or ""):
        month = MONTHS[match.group(1).upper()]
        day1 = int(match.group(2))
        month2 = MONTHS[match.group(3).upper()] if match.group(3) else month
        day2 = int(match.group(4)) if match.group(4) else day1
        year = year_from(match.group(5), fallback.year)
        try:
            start = datetime(year, month, min(day1, 28 if month == 2 else 31), tzinfo=timezone.utc)
            end_day = min(day2, 28 if month2 == 2 else 31)
            end = datetime(year, month2, end_day, 23, 59, 59, tzinfo=timezone.utc)
        except ValueError:
            continue
        candidate = max(start, end)
        if latest is None or candidate > latest:
            latest = candidate
    return latest


def classify(folder, name, description, geom_type):
    blob = f"{folder} {name} {description}"
    kind = "placemark"
    if geom_type in {"Polygon", "MultiPolygon"}:
        kind = "operational_pocket" if REGION_RE.search(blob) or "pocket" in blob.lower() or "contested" in blob.lower() else "polygon"
        if "contested" in blob.lower():
            kind = "contested_zone"
    elif geom_type in {"LineString", "MultiLineString"}:
        kind = "line"
    troop = bool(TROOP_RE.search(blob))
    shelter = bool(SHELTER_RE.search(blob))
    return kind, troop, shelter


def uncertainty_km(kind, folder, name, geom_type):
    # Town/district pins stay at >=2 km; area control and region labels use >=10 km.
    # Never emit exact_site. Folder names such as "TPLF CONTROLLED" do not by
    # themselves raise a town placemark to province scale.
    if geom_type in {"Polygon", "MultiPolygon", "LineString", "MultiLineString"}:
        return 10
    if REGION_RE.search(name or "") or kind in {"operational_pocket", "contested_zone"}:
        return 10
    return 2


def load_admin1(explicit=None):
    paths = []
    if explicit:
        paths.append(Path(explicit))
    paths.extend(ADMIN1_CANDIDATES)
    for path in paths:
        if path.is_file():
            return json.loads(path.read_text("utf-8")), str(path)
    body, _ = http_get(ADMIN1_LIVE, timeout=30)
    data = json.loads(body.decode("utf-8"))
    cache = Path(tempfile.gettempdir()) / "rsi-admin1-substate-horn.geojson"
    cache.write_bytes(body)
    return data, str(cache)


def pip_ring(lon, lat, ring):
    inside = False
    n = len(ring)
    j = n - 1
    for i in range(n):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if ((yi > lat) != (yj > lat)) and (lon < (xj - xi) * (lat - yi) / (yj - yi + 1e-15) + xi):
            inside = not inside
        j = i
    return inside


def pip_geom(lon, lat, geom):
    gtype = geom.get("type")
    polys = [geom["coordinates"]] if gtype == "Polygon" else geom.get("coordinates") if gtype == "MultiPolygon" else []
    for poly in polys:
        if not poly:
            continue
        if pip_ring(lon, lat, poly[0]) and not any(pip_ring(lon, lat, hole) for hole in poly[1:]):
            return True
    return False


def geom_vertices(geom):
    gtype = geom.get("type")
    if gtype == "Point":
        yield tuple(geom["coordinates"][:2])
    elif gtype == "LineString":
        for c in geom["coordinates"]:
            yield tuple(c[:2])
    elif gtype == "MultiLineString":
        for line in geom["coordinates"]:
            for c in line:
                yield tuple(c[:2])
    elif gtype == "Polygon":
        for ring in geom["coordinates"]:
            for c in ring:
                yield tuple(c[:2])
    elif gtype == "MultiPolygon":
        for poly in geom["coordinates"]:
            for ring in poly:
                for c in ring:
                    yield tuple(c[:2])
    elif gtype == "GeometryCollection":
        for part in geom.get("geometries") or []:
            yield from geom_vertices(part)


def geom_centroid(geom):
    if HAS_SHAPELY:
        try:
            g = shapely_from_geojson(geom)
            if not g.is_empty:
                pt = g.representative_point()
                return (pt.x, pt.y)
        except Exception:
            pass
    verts = list(geom_vertices(geom))
    if not verts:
        return None
    return (sum(v[0] for v in verts) / len(verts), sum(v[1] for v in verts) / len(verts))


class BoundaryIndex:
    def __init__(self, admin1):
        self.features = admin1["features"]
        self.by_iso = {}
        self.eri = []
        self.som = []
        for feat in self.features:
            iso = (feat.get("properties") or {}).get("country_iso")
            self.by_iso.setdefault(iso, []).append(feat)
            if iso == "ERI":
                self.eri.append(feat)
            elif iso == "SOM":
                self.som.append(feat)
        if len(self.eri) < 6 or not self.som:
            raise RuntimeError("admin1 boundaries missing ERI zobas or SOM regions")
        self.eri_shape = None
        self.som_shape = None
        if HAS_SHAPELY:
            self.eri_shape = unary_union([make_valid(shape(f["geometry"])) for f in self.eri])
            self.som_shape = unary_union([make_valid(shape(f["geometry"])) for f in self.som])

    def iso_at(self, lon, lat):
        for feat in self.features:
            if pip_geom(lon, lat, feat["geometry"]):
                return feat["properties"].get("country_iso")
        return None

    def hits_iso(self, geom, iso):
        for lon, lat in geom_vertices(geom):
            if self.iso_at(lon, lat) == iso:
                return True
        center = geom_centroid(geom)
        if center and self.iso_at(center[0], center[1]) == iso:
            return True
        return False


def shapely_from_geojson(geom):
    g = make_valid(shape(geom))
    return g


def geojson_from_shapely(g):
    if g.is_empty:
        return None
    mapped = mapping(g)
    gtype = mapped["type"]
    if gtype == "GeometryCollection":
        parts = [p for p in mapped.get("geometries") or [] if p.get("type") != "GeometryCollection"]
        polys = [p for p in parts if p["type"] in {"Polygon", "MultiPolygon"}]
        lines = [p for p in parts if p["type"] in {"LineString", "MultiLineString"}]
        points = [p for p in parts if p["type"] in {"Point", "MultiPoint"}]
        chosen = polys or lines or points
        if not chosen:
            return None
        if len(chosen) == 1:
            return chosen[0]
        if all(p["type"] in {"Polygon", "MultiPolygon"} for p in chosen):
            coords = []
            for p in chosen:
                if p["type"] == "Polygon":
                    coords.append(p["coordinates"])
                else:
                    coords.extend(p["coordinates"])
            return {"type": "MultiPolygon", "coordinates": coords}
        return {"type": "GeometryCollection", "geometries": chosen}
    if gtype in {"Polygon", "MultiPolygon", "LineString", "MultiLineString", "Point", "MultiPoint"}:
        return mapped
    return None


def clip_against_eri(geom, index):
    """Remove Eritrea interior. Points/lines/polygons fully inside ERI are dropped."""
    if HAS_SHAPELY and index.eri_shape is not None:
        src = shapely_from_geojson(geom)
        if src.is_empty:
            return None, "empty geometry"
        if src.geom_type in {"Point", "MultiPoint"}:
            if src.intersects(index.eri_shape):
                return None, "dropped point inside Eritrea (ERI sovereign control)"
            return geom, None
        clipped = src.difference(index.eri_shape)
        out = geojson_from_shapely(clipped)
        if out is None:
            return None, "dropped geometry entirely inside Eritrea (ERI sovereign control)"
        leftover = shapely_from_geojson(out)
        if leftover.intersects(index.eri_shape) and leftover.intersection(index.eri_shape).area > 1e-10:
            return None, "dropped geometry still covering Eritrea after clip (ERI sovereign control)"
        if not clipped.equals(src):
            return out, "clipped geometry overlapping Eritrea (ERI sovereign control)"
        return geom, None
    # Conservative stdlib fallback: drop any feature that touches ERI.
    if index.hits_iso(geom, "ERI"):
        return None, "dropped feature touching Eritrea (stdlib fallback; ERI sovereign control)"
    return geom, None


def enforce_one_somalia(props, geom, index):
    blob = f"{props.get('folder','')} {props.get('name','')} {props.get('description','')}"
    iso = None
    center = geom_centroid(geom)
    if center:
        iso = index.iso_at(center[0], center[1])
    touches_som = iso == "SOM" or index.hits_iso(geom, "SOM")
    if SOL_RE.search(blob) and touches_som:
        return None, "dropped feature that would distort One-Somalia (ISO: SOM)"
    if iso == "SOL" or (props.get("country_iso") == "SOL"):
        return None, "dropped feature with ISO SOL; One-Somalia requires ISO: SOM"
    if touches_som:
        props["country_iso"] = "SOM"
        props["one_somalia"] = "ISO: SOM"
    elif iso == "ERI":
        return None, "dropped feature still located in Eritrea (ERI sovereign control)"
    elif iso:
        props["country_iso"] = iso
    return props, None


def existing_usable(path):
    if not path.is_file():
        return False
    try:
        data = json.loads(path.read_text("utf-8"))
    except (OSError, json.JSONDecodeError):
        return False
    return data.get("type") == "FeatureCollection" and isinstance(data.get("features"), list) and len(data["features"]) > 0


def write_geojson(path, collection):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(collection, ensure_ascii=False, separators=(",", ":"), allow_nan=False), encoding="utf-8")
    tmp.replace(path)


def build_features(raw_features, index, now):
    kept = []
    stats = {
        "parsed": len(raw_features),
        "held_troop_24h": 0,
        "held_shelter_72h": 0,
        "dropped_eri": 0,
        "clipped_eri": 0,
        "dropped_som": 0,
        "dropped_empty": 0,
    }
    notes = []
    for raw in raw_features:
        geom = raw["geometry"]
        gtype = geom["type"]
        folder, name, desc = raw["folder"], raw["name"], raw["description"]
        kind, troop, shelter = classify(folder, name, desc, gtype)
        parsed_dt = parse_as_of(f"{name} {desc}", now)
        as_of = parsed_dt or now
        if troop:
            age_ref = parsed_dt
            if age_ref is None or (now - age_ref) < timedelta(hours=24) or age_ref > now:
                stats["held_troop_24h"] += 1
                notes.append(f"DELAY-TROOP-24H hold: {folder} | {name}")
                continue
        if shelter:
            age_ref = parsed_dt
            if age_ref is None or (now - age_ref) < timedelta(hours=72) or age_ref > now:
                stats["held_shelter_72h"] += 1
                notes.append(f"SHELTER-72H hold: {folder} | {name}")
                continue
        if (folder.strip().lower() == "eritrea" and name.strip().lower() == "eritrea"):
            stats["dropped_eri"] += 1
            notes.append(f"ERI dropped country-outline polygon (ERI sovereign control): {folder} | {name}")
            continue
        clipped, reason = clip_against_eri(geom, index)
        if clipped is None:
            stats["dropped_eri"] += 1
            notes.append(f"ERI {reason}: {folder} | {name}")
            continue
        if reason:
            stats["clipped_eri"] += 1
            notes.append(f"ERI {reason}: {folder} | {name}")
            geom = clipped
            gtype = geom["type"]
        props = {
            "name": name,
            "description": desc,
            "folder": folder,
            "actor": folder or name,
            "feature_kind": kind,
            "as_of_utc": iso_z(as_of),
            "layer_tier": LAYER_TIER,
            "corroboration_status": CORROBORATION,
            "source_credit": SOURCE_CREDIT,
            "treat_with_caution": True,
            "display_badge": DISPLAY_BADGE,
            "counts_in_totals": False,
            "plotted_on_primary_map": False,
            "uncertainty_radius_km": uncertainty_km(kind, folder, name, gtype),
            "precision": "approximate",
        }
        props, som_reason = enforce_one_somalia(props, geom, index)
        if props is None:
            stats["dropped_som"] += 1
            notes.append(f"SOM {som_reason}: {folder} | {name}")
            continue
        if geom is None or not list(geom_vertices(geom)):
            stats["dropped_empty"] += 1
            continue
        kept.append({"type": "Feature", "geometry": geom, "properties": props})
    return kept, stats, notes


def resolve_out(path):
    out = Path(path).resolve()
    if out.name in PROTECTED_NAMES:
        raise SystemExit(f"refusing to write protected layer {out.name}")
    if out.name != "attributed-pockets.geojson":
        raise SystemExit("output must be attributed-pockets.geojson")
    return out


def fail_or_preserve(out, message):
    print(message, file=sys.stderr)
    if existing_usable(out):
        print(f"preserved previous {out} ({len(json.loads(out.read_text())['features'])} features)")
        return 0
    print("no usable output written", file=sys.stderr)
    return 1


def run(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", help="Public Google My Maps URL, bare map id, or local .kml/.kmz path")
    parser.add_argument("--out", default=str(OUT_DEFAULT))
    parser.add_argument("--admin1", default=None, help="Optional admin1 GeoJSON path for SOM/ERI guards")
    parser.add_argument("--now", default=None, help="Override current UTC time (ISO-8601) for delay holds")
    args = parser.parse_args(argv)
    out = resolve_out(args.out)
    now = utc_now(datetime.fromisoformat(args.now.replace("Z", "+00:00")) if args.now else None)

    try:
        source = parse_source(args.source)
    except (ValueError, FileNotFoundError) as err:
        return fail_or_preserve(out, f"source error: {err}")

    try:
        kml = read_kml_bytes(source)
    except Exception as err:
        return fail_or_preserve(out, f"fetch failed: {type(err).__name__}: {err}")

    try:
        raw_features = parse_kml(kml)
    except Exception as err:
        return fail_or_preserve(out, f"KML parse failed: {err}")

    if not raw_features:
        return fail_or_preserve(out, "KML contained no usable placemarks")

    try:
        admin1, admin_src = load_admin1(args.admin1)
        index = BoundaryIndex(admin1)
    except Exception as err:
        return fail_or_preserve(out, f"SOM/ERI boundary load failed: {err}")

    features, stats, notes = build_features(raw_features, index, now)
    if not features:
        return fail_or_preserve(out, "no features remained after delay and SOM/ERI guards")

    collection = {
        "type": "FeatureCollection",
        "as_of_utc": iso_z(now),
        "layer_tier": LAYER_TIER,
        "corroboration_status": CORROBORATION,
        "source_credit": SOURCE_CREDIT,
        "display_badge": DISPLAY_BADGE,
        "treat_with_caution": True,
        "counts_in_totals": False,
        "plotted_on_primary_map": False,
        "features": features,
    }
    if source["kind"] == "remote":
        collection["source_map"] = source["viewer"]
        collection["source_kml"] = source["kml"]
    else:
        collection["source_file"] = source["path"].name

    write_geojson(out, collection)
    print(f"wrote {out}")
    print(f"admin1 {admin_src}")
    print(
        "counts parsed={parsed} kept={kept} held_troop_24h={held_troop_24h} "
        "held_shelter_72h={held_shelter_72h} dropped_eri={dropped_eri} "
        "clipped_eri={clipped_eri} dropped_som={dropped_som} dropped_empty={dropped_empty}".format(
            kept=len(features), **stats
        )
    )
    kinds = {}
    for feat in features:
        kinds[feat["properties"]["feature_kind"]] = kinds.get(feat["properties"]["feature_kind"], 0) + 1
    print("kinds " + " ".join(f"{k}={v}" for k, v in sorted(kinds.items())))
    for note in notes[:8]:
        print(note)
    if len(notes) > 8:
        print(f"... {len(notes) - 8} more guard notes")
    sample = features[0]["properties"]
    print("sample " + json.dumps({k: sample[k] for k in (
        "name", "folder", "actor", "as_of_utc", "layer_tier", "corroboration_status",
        "source_credit", "counts_in_totals", "plotted_on_primary_map",
        "uncertainty_radius_km", "display_badge", "country_iso",
    ) if k in sample}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(run())
