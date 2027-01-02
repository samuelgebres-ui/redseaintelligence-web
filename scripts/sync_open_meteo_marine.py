#!/usr/bin/env python3
"""Batch public Open-Meteo model estimates for non-commercial use.

Two requests, no retries. Failures preserve the last complete UTC snapshot.
https://open-meteo.com/en/terms
"""
import json
import math
import subprocess
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode

OUT = Path(__file__).resolve().parents[1] / "data/v1/live/weather-marine.json"
# Offshore approaches and approximate airport areas. Straits have no single ISO.
SEA = [
    ("Suez", "EGY", 29.53, 32.58), ("Jeddah", "SAU", 21.41, 38.97),
    ("Yanbu", "SAU", 23.96, 37.92), ("Port Sudan", "SDN", 19.62, 37.39),
    ("Massawa", "ERI", 15.67, 39.68), ("Assab", "ERI", 12.96, 42.91),
    ("Bab el-Mandeb", None, 12.57, 43.32), ("Djibouti", "DJI", 11.74, 43.27),
    ("Aden", "YEM", 12.61, 44.96), ("Berbera", "SOM", 10.59, 45.02),
    ("Mogadishu", "SOM", 1.9, 45.46), ("Strait of Hormuz", None, 26.54, 56.54),
    ("Fujairah", "ARE", 25.22, 56.50), ("Ras Laffan", "QAT", 26.02, 51.72),
    ("Bandar Abbas", "IRN", 27.02, 56.25), ("Chabahar", "IRN", 25.18, 60.58),
    ("Basra / ABOT", "IRQ", 29.68, 48.81), ("Haifa", "ISR", 32.88, 34.92),
    ("Karachi", "PAK", 24.75, 66.85), ("Mumbai / JNPT", "IND", 18.88, 72.72),
]
AIR = [
    ("Cairo", "EGY", 30.12, 31.41), ("Jeddah", "SAU", 21.68, 39.16),
    ("Port Sudan", "SDN", 19.43, 37.23), ("Asmara", "ERI", 15.29, 38.91),
    ("Djibouti", "DJI", 11.55, 43.16), ("Addis Ababa", "ETH", 8.98, 38.8),
    ("Mogadishu", "SOM", 2.01, 45.3), ("Aden", "YEM", 12.83, 45.03),
    ("Riyadh", "SAU", 24.96, 46.7), ("Baghdad", "IRQ", 33.26, 44.23),
    ("Tehran", "IRN", 35.42, 51.15), ("N'Djamena", "TCD", 12.13, 15.03),
    ("Tel Aviv", "ISR", 32.01, 34.89), ("Amman", "JOR", 31.72, 35.99),
    ("Beirut", "LBN", 33.82, 35.49), ("Damascus", "SYR", 33.41, 36.52),
    ("Doha / Al Udeid", "QAT", 25.27, 51.61), ("Abu Dhabi / Al Dhafra", "ARE", 24.43, 54.65),
    ("Muscat", "OMN", 23.59, 58.28), ("Baku", "AZE", 40.47, 50.05),
    ("Karachi", "PAK", 24.91, 67.16),
]
BATCHES = {
    "marine": ("marine-api.open-meteo.com/v1/marine", SEA, {"cell_selection": "sea"},
               "wave_height,wave_direction,wave_period,swell_wave_height"),
    "airfields": ("api.open-meteo.com/v1/forecast", AIR, {"models": "gfs_seamless"},
                  "temperature_2m,wind_speed_10m,wind_direction_10m,visibility,weather_code"),
}


def fetch(group):
    path, points, options, fields = BATCHES[group]
    params = {"latitude": ",".join(str(p[2]) for p in points),
              "longitude": ",".join(str(p[3]) for p in points),
              "current": fields, "timezone": "GMT", **options}
    url = "https://" + path + "?" + urlencode(params, safe=",")
    proc = subprocess.run(["curl", "-q", "-fsS", "--max-time", "4", "--compressed", url],
                          capture_output=True)
    if proc.returncode:
        raise ValueError(f"{group} {proc.stderr.decode().strip()[:120]}")
    data = json.loads(proc.stdout)
    if not isinstance(data, list) or len(data) != len(points):
        raise ValueError(f"{group} incomplete response")
    rows = []
    for cell, (name, iso, lat, lon) in zip(data, points):
        if (cell["utc_offset_seconds"] != 0 or abs(cell["latitude"] - lat) > .5
                or abs(cell["longitude"] - lon) > .5):
            raise ValueError(f"{name} mismatched grid")
        current = cell["current"]
        stamp = datetime.fromisoformat(current["time"]).replace(tzinfo=timezone.utc)
        values = {key: current[key] for key in fields.split(",")}
        status = "stale" if abs(time.time() - stamp.timestamp()) > 7200 else "current"
        if not any(v is not None and math.isfinite(v) for v in values.values()):
            status = "unavailable"
        rows.append(dict(name=name, iso=iso, time=stamp.strftime("%Y-%m-%dT%H:%M:%SZ"),
                         status=status, **values))
    if all(r["status"] == "unavailable" for r in rows):
        raise ValueError(f"{group} no model data")
    return rows, {key: data[0]["current_units"][key] for key in fields.split(",")}


def main():
    start = time.monotonic()
    with ThreadPoolExecutor(max_workers=2) as pool:
        sea, air = pool.map(fetch, BATCHES)
    snapshot = dict(generated_at=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                    source="Open-Meteo", url="https://open-meteo.com/",
                    licence="https://creativecommons.org/licenses/by/4.0/",
                    attribution="EU Copernicus Marine Service Information, ECMWF, NOAA NCEP, DWD",
                    detail="Model estimates for offshore approaches and airport areas. No operational guidance.",
                    units={**sea[1], **air[1]}, marine=sea[0], airfields=air[0])
    payload = json.dumps(snapshot, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode()
    if len(payload) >= 30000:
        raise ValueError("weather size limit exceeded")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    if OUT.exists():
        prior = json.loads(OUT.read_bytes())
        for key in BATCHES:
            if min(r["time"] for r in prior[key]) > min(r["time"] for r in snapshot[key]):
                raise ValueError(f"{key} model predates previous cycle")
    tmp = OUT.with_suffix(".tmp")
    tmp.write_bytes(payload)
    tmp.replace(OUT)
    print(f"Open-Meteo {len(sea[0])} marine, {len(air[0])} airfields, {len(payload)} bytes, {time.monotonic()-start:.2f}s")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, TypeError, KeyError) as exc:
        raise SystemExit(f"Open-Meteo snapshot unchanged ({exc})")
