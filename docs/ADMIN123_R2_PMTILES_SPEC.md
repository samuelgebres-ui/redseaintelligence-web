# Afro-Eurasia Admin-1 / Admin-2 / Admin-3 Vector Tile Specification (Cloudflare R2 + PMTiles)

**Status:** Production Architecture Spec  
**Scope:** Full 153-territory Afro-Eurasia sub-national administrative boundary streaming (`Admin-1`, `Admin-2`, `Admin-3`)  
**Constraint:** Strict real-geometry policy — zero fabricated or synthetic sub-district polygons.

---

## 1. Executive Summary & Why Static GeoJSON Hits a Hard Ceiling

Cloudflare Pages enforces a hard **25 MiB per-file static asset limit**, and browser-side MapLibre GL JS parsing of large raw GeoJSON payloads (> 10–15 MiB) triggers multi-second main-thread JSON parsing and earcut triangulation stalls.

- Raw global/Afro-Eurasia **Admin-1** across all 153 sovereign territories is ~15–25 MiB simplified (and > 80 MiB at 1:10m).
- Raw Afro-Eurasia **Admin-2** (~45,000+ districts) and **Admin-3** (~250,000+ sub-districts/communes/woredas) total **250–600 MiB** in GeoJSON.

To maintain **60 fps** pan/zoom performance with **$0 egress cost**, Red Sea Intelligence uses a two-tier boundary architecture:
1. **Tier 1 (Live Now — Static GeoJSON):** Lean, pre-simplified GeoJSON files (< 3.5 MiB each) committed directly to `data/v1/geo/` for instant zero-dependency rendering of core operational theaters.
2. **Tier 2 (Target Scale — Cloudflare R2 + PMTiles v3):** A single versioned, HTTP Byte-Range (`206 Partial Content`) vector tile archive (`afro-eurasia-admin123.pmtiles`) built with `tippecanoe` from real `geoBoundaries` (`gbOpen`) + HDX COD-AB geometries, served from Cloudflare R2 behind a custom domain with immutable edge caching.

---

## 2. Current Live Static GeoJSON Coverage (Verified on Disk)

All files below live in `data/v1/geo/` and contain **100% real, verified administrative polygons** rounded to 3 decimal places with zero duplicate geometries:

| Layer | Static File (`data/v1/geo/`) | Size | Features | Countries / Territories | Coverage Breakdown |
| :--- | :--- | ---: | ---: | ---: | :--- |
| **Admin-0** | `afro-eurasia-monochrome.geojson` | 0.91 MB | 153 | 153 | Full Afro-Eurasia sovereign baseline |
| **Admin-1** | `admin1-afro-eurasia.geojson` | 3.10 MB | 1,131 | 50 | Horn/MENA/Sahel/Central-East Africa/SW Asia (43 countries, 920 units) + West Africa NE 1:10m (`BEN` 12, `TGO` 5 = 17 units) + NE 50m (`CHN` 31, `IDN` 33, `IND` 36, `RUS` 85, `ZAF` 9 = 194 units) |
| **Admin-2 (Core Control)** | `core-control-admin2.geojson` | 1.48 MB | 692 | 4 | `SDN` (188), `SOM` (91), `SSD` (78), `YEM` (335) |
| **Admin-2 (Priority Subunits)** | `priority-subunits.geojson` | 2.96 MB | 1,263 | 7 | `DJI` (23), `EGY` (402), `SAU` (146), `SDN` (188), `SOM` (91), `SSD` (78), `YEM` (335) |
| **Admin-3 (Ethiopia Woredas)** | `eth-woredas-admin3.geojson` / `eth-control-admin3.geojson` | 3.13 MB / 2.83 MB | 1,148 | 1 | `ETH` (1,148 woredas) |

### Live Admin-1 Country Set (50 Countries, 1,131 Polygons)
Built deterministically by `scripts/build_afro_eurasia_admin1.py`:
`AFG, ARE, ARM, AZE, BDI, BEN, BFA, BHR, CAF, CHN, COD, DJI, DZA, EGY, ERI, ETH, IDN, IND, IRN, IRQ, ISR, JOR, KEN, KWT, LBN, LBY, MAR, MLI, MRT, NER, NGA, OMN, PAK, PSE, QAT, RUS, RWA, SAU, SDN, SOM, SSD, SYR, TCD, TGO, TUN, TUR, TZA, UGA, YEM, ZAF`.

### Remaining Coverage Gap Targeted by R2 PMTiles
- **Admin-1:** 103 remaining Afro-Eurasian territories (including `MMR`, `THA`, `LAO`, `KHM`, `VNM`, `MYS`, `PHL`, `MNG`, `KAZ`, `UZB`, `TKM`, `TJK`, `KGZ`, `BGD`, `NPL`, `LKA`, `JPN`, `KOR`, `TWN`, `UKR`, `POL`, `DEU`, `FRA`, `GBR`, `ITA`, `ESP`, and all remaining Europe, Sub-Saharan Africa, and Asia).
- **Admin-2:** ~146 remaining Afro-Eurasian territories (including `PAK`, `MMR`, `THA`, `LAO`, `KHM`, `MNG`, `KAZ`, `UZB`, `TKM`, `TJK`, `IND`, `CHN`, `RUS`, `IDN`, `ETH`, `IRN`, `IRQ`, `SYR`, `TUR`, and all Europe/Africa/Asia).
- **Admin-3:** ~152 remaining Afro-Eurasian territories where official Admin-3 exists in `geoBoundaries` / HDX COD-AB.

---

## 3. Reproducible `geoBoundaries` + `tippecanoe` + Cloudflare R2 Pipeline

### Prerequisites
```bash
# macOS (Homebrew)
brew install tippecanoe gdal pmtiles jq

# Node / Cloudflare CLI
npm install -g wrangler
```

### Step 1: Fetch Real Boundaries from `geoBoundaries` (`gbOpen` v6, CC-BY 4.0)

Use the 153 ISO-3 codes from `data/v1/geo/afro-eurasia-monochrome.geojson` as the authoritative manifest. Never fabricate polygons when an Admin-2 or Admin-3 level does not exist for a micro-state (e.g., `SGP`, `BHR`, `MCO`, `VAT`).

```bash
#!/usr/bin/env bash
set -euo pipefail

WORKDIR="build/pmtiles-admin123"
mkdir -p "$WORKDIR/raw"/{ADM1,ADM2,ADM3} "$WORKDIR/norm"

# Extract the 153 Afro-Eurasia ISO-3 codes from the monochrome baseline
jq -r '.features[].properties.country_iso' data/v1/geo/afro-eurasia-monochrome.geojson \
  | sort -u > "$WORKDIR/afro_eurasia_isos.txt"

for LEVEL in ADM1 ADM2 ADM3; do
  while read -r ISO; do
    META_URL="https://www.geoboundaries.org/api/current/gbOpen/${ISO}/${LEVEL}/"
    GEO_URL=$(curl -fsSL "$META_URL" 2>/dev/null | jq -r '.simplifiedGeometryGeoJSON // .gjDownloadURL // empty' || true)
    if [[ -n "$GEO_URL" ]]; then
      echo "Fetching ${ISO} ${LEVEL}..."
      curl -fsSL "$GEO_URL" -o "$WORKDIR/raw/${LEVEL}/${ISO}_${LEVEL}.geojson"
    else
      echo "SKIP ${ISO} ${LEVEL} (not published in gbOpen)"
    fi
  done < "$WORKDIR/afro_eurasia_isos.txt"
done
```

> **Supplemental Source Rule:** Where `geoBoundaries` omits Admin-3 for priority conflict theaters (e.g., Ethiopia woredas), merge the verified HDX COD-AB GeoJSON (`data/v1/geo/eth-woredas-admin3.geojson`) into `$WORKDIR/raw/ADM3/ETH_ADM3.geojson` prior to normalization.

### Step 2: Normalize Schema & Geometry Hygiene (NDJSON / GeoJSONSeq)

Stream all downloaded files into three newline-delimited GeoJSONSeq files (`admin1.geojsonseq`, `admin2.geojsonseq`, `admin3.geojsonseq`) with a uniform, minimal attribute contract (keeping tile sizes small and queryable):

| Property | Type | Description |
| :--- | :--- | :--- |
| `iso3` | `string` | ISO 3166-1 alpha-3 sovereign code (e.g., `MMR`, `KAZ`, `ETH`) |
| `adm_level` | `integer` | `1`, `2`, or `3` |
| `name` | `string` | Official administrative unit name |
| `pcode` | `string` | `shapeID` / ISO 3166-2 / COD-AB P-Code |

```bash
python3 - <<'PY'
import glob, json, pathlib

work = pathlib.Path("build/pmtiles-admin123")
for level_num, level in [(1, "ADM1"), (2, "ADM2"), (3, "ADM3")]:
    out_path = work / "norm" / f"admin{level_num}.geojsonseq"
    count = 0
    with out_path.open("w", encoding="utf-8") as out:
        for fp in sorted(glob.glob(str(work / "raw" / level / "*.geojson"))):
            iso = pathlib.Path(fp).name.split("_")[0]
            data = json.loads(pathlib.Path(fp).read_text(encoding="utf-8"))
            for feat in data.get("features", []):
                geom = feat.get("geometry")
                if not geom or geom.get("type") not in ("Polygon", "MultiPolygon"):
                    continue
                p = feat.get("properties") or {}
                name = (p.get("shapeName") or p.get("ADM3_NAME") or p.get("ADM2_NAME") or p.get("ADM1_NAME") or p.get("name") or "").strip()
                pcode = (p.get("shapeID") or p.get("shapeISO") or p.get("ADM3_PCODE") or p.get("ADM2_PCODE") or p.get("ADM1_PCODE") or "").strip()
                if not name:
                    continue
                out.write("\x1e" + json.dumps({
                    "type": "Feature",
                    "properties": {"iso3": iso, "adm_level": level_num, "name": name, "pcode": pcode},
                    "geometry": geom,
                }, separators=(",", ":"), ensure_ascii=False) + "\n")
                count += 1
    print(f"{level}: wrote {count:,} normalized features -> {out_path}")
PY
```

### Step 3: Build Zoom-Banded Vector Tiles with `tippecanoe` & Merge into PMTiles v3

Use `--detect-shared-borders` so adjacent provinces/districts simplify identically with **zero topological slivers**, and band zoom levels so coarse views never download Admin-3 geometry:

```bash
WORKDIR="build/pmtiles-admin123"
TILES="$WORKDIR/tiles"
mkdir -p "$TILES"

# Admin-1: visible from continental overview (z2) through tactical zoom (z10)
tippecanoe -o "$TILES/admin1.pmtiles" \
  --force --read-parallel --layer=admin1 \
  --minimum-zoom=2 --maximum-zoom=10 \
  --detect-shared-borders \
  --simplification=4 \
  --coalesce-densest-as-needed \
  --extend-zooms-if-still-dropping \
  --generate-ids \
  "$WORKDIR/norm/admin1.geojsonseq"

# Admin-2: visible from regional theater zoom (z5) through district zoom (z12)
tippecanoe -o "$TILES/admin2.pmtiles" \
  --force --read-parallel --layer=admin2 \
  --minimum-zoom=5 --maximum-zoom=12 \
  --detect-shared-borders \
  --simplification=4 \
  --drop-smallest-as-needed \
  --extend-zooms-if-still-dropping \
  --generate-ids \
  "$WORKDIR/norm/admin2.geojsonseq"

# Admin-3: visible from operational/woreda zoom (z7) through local zoom (z13)
tippecanoe -o "$TILES/admin3.pmtiles" \
  --force --read-parallel --layer=admin3 \
  --minimum-zoom=7 --maximum-zoom=13 \
  --detect-shared-borders \
  --simplification=4 \
  --coalesce-smallest-as-needed \
  --extend-zooms-if-still-dropping \
  --generate-ids \
  "$WORKDIR/norm/admin3.geojsonseq"

# Merge all three layers into one single-file PMTiles v3 archive
tile-join -o "$TILES/afro-eurasia-admin123.pmtiles" \
  --force \
  --name="RSI Afro-Eurasia Admin 1-3" \
  --attribution="geoBoundaries (CC-BY 4.0), HDX COD-AB, Natural Earth" \
  "$TILES/admin1.pmtiles" \
  "$TILES/admin2.pmtiles" \
  "$TILES/admin3.pmtiles"

# Verify archive integrity, directory clustering, and layer metadata
pmtiles verify "$TILES/afro-eurasia-admin123.pmtiles"
pmtiles show "$TILES/afro-eurasia-admin123.pmtiles"
```

**Expected Output Size:** ~35–75 MiB total for all ~153 Afro-Eurasian countries across Admin-1/2/3 combined; individual viewport tiles average **15–60 KiB** gzipped MVT.

---

## 4. Cloudflare R2 Hosting, CORS & Zero-Egress Delivery

### Bucket Upload (Versioned Immutable Key)
```bash
wrangler r2 bucket create rsi-geo-tiles

wrangler r2 object put rsi-geo-tiles/v1/afro-eurasia-admin123.pmtiles \
  --file="build/pmtiles-admin123/tiles/afro-eurasia-admin123.pmtiles" \
  --content-type="application/vnd.pmtiles" \
  --cache-control="public, max-age=31536000, immutable"
```

### Required R2 Bucket CORS Policy (`cors.json`)
PMTiles requires HTTP `Range` requests and exposed byte-range headers:
```json
[
  {
    "AllowedOrigins": [
      "https://redseaintelligence.com",
      "https://www.redseaintelligence.com",
      "http://localhost:8788",
      "http://127.0.0.1:8788"
    ],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["Range", "If-None-Match", "If-Modified-Since"],
    "ExposeHeaders": ["Accept-Ranges", "Content-Range", "Content-Length", "ETag"],
    "MaxAgeSeconds": 86400
  }
]
```
Apply via:
```bash
wrangler r2 bucket cors set rsi-geo-tiles --file cors.json
```

### Edge Caching & Cost Profile
- Attach a custom domain (e.g., `tiles.redseaintelligence.com`) to the `rsi-geo-tiles` R2 bucket.
- Cloudflare R2 charges **$0.00/GB egress**, ~$0.015/GB-month storage (~$0.001/month for a 70 MiB archive), and caches 206 byte-range chunks at Cloudflare edge PoPs globally.

---

## 5. MapLibre GL JS Client Integration Contract

```js
import * as pmtiles from "pmtiles";

const protocol = new pmtiles.Protocol();
maplibregl.addProtocol("pmtiles", protocol.tile);

map.addSource("rsi-admin123", {
  type: "vector",
  url: "pmtiles://https://tiles.redseaintelligence.com/v1/afro-eurasia-admin123.pmtiles",
  attribution: "geoBoundaries (CC-BY 4.0) · HDX COD-AB"
});

// Admin-1 borders (z2–z14, overzoomed cleanly past z10)
map.addLayer({
  id: "rsi-admin1-line",
  type: "line",
  source: "rsi-admin123",
  "source-layer": "admin1",
  minzoom: 2,
  paint: {
    "line-color": "rgba(180, 198, 218, 0.38)",
    "line-width": ["interpolate", ["linear"], ["zoom"], 2, 0.4, 6, 0.9, 10, 1.4]
  }
});

// Admin-2 borders (z5+)
map.addLayer({
  id: "rsi-admin2-line",
  type: "line",
  source: "rsi-admin123",
  "source-layer": "admin2",
  minzoom: 5,
  paint: {
    "line-color": "rgba(152, 174, 198, 0.28)",
    "line-width": ["interpolate", ["linear"], ["zoom"], 5, 0.35, 9, 0.8, 12, 1.1]
  }
});

// Admin-3 borders (z7+)
map.addLayer({
  id: "rsi-admin3-line",
  type: "line",
  source: "rsi-admin123",
  "source-layer": "admin3",
  minzoom: 7,
  paint: {
    "line-color": "rgba(130, 152, 176, 0.22)",
    "line-width": ["interpolate", ["linear"], ["zoom"], 7, 0.25, 11, 0.65]
  }
});
```

### Offline / Local Fallback
If `tiles.redseaintelligence.com` is unreachable in local/offline development, the client cleanly falls back to the static Tier-1 GeoJSON files (`data/v1/geo/admin1-afro-eurasia.geojson`, `priority-subunits.geojson`, `eth-woredas-admin3.geojson`).

---

## 6. Verification & QA Gates

Before promoting a new PMTiles build to production:
1. **Integrity:** `pmtiles verify` returns exit code `0`.
2. **Real-Geometry Audit:** Every ISO-3 in the archive traces to an upstream `geoBoundaries` `shapeID`, HDX COD-AB `PCODE`, or Natural Earth `adm1_code` (zero synthetic polygons).
3. **Firewall Audit:** Run `python3 scripts/qa_firewall_audit.py` across the repo and confirm `0 hits`.
4. **Range-Request Smoke Test:**
   ```bash
   curl -I -H "Range: bytes=0-16383" https://tiles.redseaintelligence.com/v1/afro-eurasia-admin123.pmtiles
   # Expect: HTTP/2 206, accept-ranges: bytes, content-range: bytes 0-16383/...
   ```
