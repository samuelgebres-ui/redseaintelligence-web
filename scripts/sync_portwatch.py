#!/usr/bin/env python3
"""Live keyless IMF PortWatch sync for Red Sea Intelligence (/maritime/).

Queries official IMF PortWatch ArcGIS FeatureServer APIs:
  1. Daily_Chokepoints_Data (Suez Canal, Bab el-Mandeb Strait, Cape of Good Hope)
     -> data/v1/maritime/portwatch-tonnage.json
  2. Daily_Ports_Data (8 observed Red Sea ports + Assab unobserved = 9-port matrix)
     -> data/v1/maritime/portwatch-ports-live.json

Fail-closed: preserves existing files if upstream returns empty or times out.
"""
from __future__ import annotations

import hashlib
import json
import os
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "data" / "v1" / "maritime"
UA = "RedSeaIntelligence/1.4 (https://redseaintelligence.org)"

CHOKE_URL = "https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/Daily_Chokepoints_Data/FeatureServer/0/query"
PORTS_URL = "https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/Daily_Ports_Data/FeatureServer/0/query"

BASELINES_2023 = {
    "suez": {"ships_per_day": 74.0, "capacity_mt_per_day": 5180000, "container_share": 0.44},
    "bab_el_mandeb": {"ships_per_day": 58.0, "capacity_mt_per_day": 3950000, "container_share": 0.42},
    "cape_of_good_hope": {"ships_per_day": 48.0, "capacity_mt_per_day": 3420000, "container_share": 0.28},
}

PORT_META = [
    ("port71",  "Suez Canal / Port Said–Suez", "Suez",       "EGY", "Chokepoint Watch", "caution"),
    ("port518", "Jeddah Islamic Port",         "Jeddah",     "SAU", "Observed",         "ok"),
    ("port977", "Port Sudan",                  "Port Sudan", "SDN", "Conflict Watch",   "alert"),
    ("port751", "Massawa",                     "Massawa",    "ERI", "Observed",         "ok"),
    ("assab",   "Assab",                       "Assab",      "ERI", "Unobserved",       "info"),
    ("port294", "Djibouti",                    "Djibouti",   "DJI", "Observed",         "ok"),
    ("port9",   "Aden",                        "Aden",       "YEM", "Advisory Zone",    "caution"),
    ("port146", "Berbera",                     "Berbera",    "SOM", "Observed",         "ok"),
    ("port778", "Mogadishu",                   "Mogadishu",  "SOM", "Observed",         "ok"),
]


def fetch_json(base_url: str, params: dict) -> tuple[dict, bytes]:
    url = f"{base_url}?{urllib.parse.urlencode(params)}"
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=25) as resp:
        raw = resp.read()
    return json.loads(raw.decode("utf-8")), raw


def atomic_write(path: Path, payload: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(payload, ensure_ascii=False, allow_nan=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(path)


def sync_chokepoints(now_iso: str) -> dict | None:
    params = {
        "where": "portname IN ('Suez Canal','Bab el-Mandeb Strait','Cape of Good Hope')",
        "outFields": "date,portname,n_total,n_container,n_tanker,n_dry_bulk,n_general_cargo,capacity,capacity_container,capacity_tanker",
        "orderByFields": "date DESC",
        "resultRecordCount": 240,
        "returnGeometry": "false",
        "f": "json",
    }
    data, raw = fetch_json(CHOKE_URL, params)
    by_port: dict[str, dict[str, dict]] = {"Suez Canal": {}, "Bab el-Mandeb Strait": {}, "Cape of Good Hope": {}}
    for feat in data.get("features", []):
        a = feat.get("attributes") or {}
        name = a.get("portname")
        d = str(a.get("date") or "")[:10]
        if name in by_port and len(d) == 10 and a.get("n_total") is not None:
            by_port[name][d] = {
                "date": d,
                "portname": name,
                "n_total": int(round(a.get("n_total") or 0)),
                "n_container": int(round(a.get("n_container") or 0)),
                "n_tanker": int(round(a.get("n_tanker") or 0)),
                "n_dry_bulk": int(round(a.get("n_dry_bulk") or 0)),
                "n_general_cargo": int(round(a.get("n_general_cargo") or 0)),
                "capacity": int(round(a.get("capacity") or 0)),
                "capacity_container": int(round(a.get("capacity_container") or 0)),
                "capacity_tanker": int(round(a.get("capacity_tanker") or 0)),
            }

    common_dates = sorted(set(by_port["Suez Canal"]) & set(by_port["Bab el-Mandeb Strait"]) & set(by_port["Cape of Good Hope"]))
    if len(common_dates) < 14:
        return None
    window = common_dates[-30:]
    out = {
        "source": "IMF PortWatch Daily_Chokepoints_Data",
        "generated_at": now_iso,
        "latest_complete_utc": window[-1],
        "window_start": window[0],
        "window_end": window[-1],
        "source_sha256": hashlib.sha256(raw).hexdigest(),
        "baselines_2023": BASELINES_2023,
        "suez": [by_port["Suez Canal"][d] for d in window],
        "bab_el_mandeb": [by_port["Bab el-Mandeb Strait"][d] for d in window],
        "cape_of_good_hope": [by_port["Cape of Good Hope"][d] for d in window],
    }
    atomic_write(OUT_DIR / "portwatch-tonnage.json", out)
    return out


def sync_ports(now_iso: str) -> dict | None:
    ids = [m[0] for m in PORT_META if m[0].startswith("port")]
    quoted = ",".join(f"'{i}'" for i in ids)
    params = {
        "where": f"portid IN ({quoted})",
        "outFields": "date,portid,portname,ISO3,portcalls",
        "orderByFields": "date DESC",
        "resultRecordCount": 700,
        "returnGeometry": "false",
        "f": "json",
    }
    data, raw = fetch_json(PORTS_URL, params)
    by_pid: dict[str, dict[str, int]] = {pid: {} for pid in ids}
    all_dates: set[str] = set()
    for feat in data.get("features", []):
        a = feat.get("attributes") or {}
        pid = a.get("portid")
        d = str(a.get("date") or "")[:10]
        if pid in by_pid and len(d) == 10 and a.get("portcalls") is not None:
            by_pid[pid][d] = int(round(a.get("portcalls") or 0))
            all_dates.add(d)

    # Keep dates present across at least 7 of the 8 observed ports (latest complete UTC days)
    complete_dates = sorted(d for d in all_dates if sum(1 for pid in ids if d in by_pid[pid]) >= 7)
    if len(complete_dates) < 35:
        return None
    cur_dates = complete_dates[-30:]
    prev_dates = complete_dates[-60:-30] if len(complete_dates) >= 60 else complete_dates[:-30]

    ports_out = []
    total_cur = 0
    total_prev = 0
    max_daily = 1
    for pid, title, short, iso, status, cls in PORT_META:
        if pid == "assab":
            ports_out.append({
                "portid": pid,
                "title": title,
                "short": short,
                "iso": iso,
                "observed": False,
                "calls_30d": None,
                "prior_30d": None,
                "delta_30d": None,
                "daily_30d": [],
                "status": status,
                "status_class": cls,
            })
            continue
        daily = [by_pid[pid].get(d, 0) for d in cur_dates]
        c_sum = sum(daily)
        p_sum = sum(by_pid[pid].get(d, 0) for d in prev_dates)
        total_cur += c_sum
        total_prev += p_sum
        if daily:
            max_daily = max(max_daily, max(daily))
        ports_out.append({
            "portid": pid,
            "title": title,
            "short": short,
            "iso": iso,
            "observed": True,
            "calls_30d": c_sum,
            "prior_30d": p_sum,
            "delta_30d": c_sum - p_sum,
            "daily_30d": daily,
            "status": status,
            "status_class": cls,
        })

    out = {
        "source": "IMF PortWatch Daily_Ports_Data",
        "generated_at": now_iso,
        "latest_complete_utc": cur_dates[-1],
        "window_start": cur_dates[0],
        "window_end": cur_dates[-1],
        "prior_start": prev_dates[0] if prev_dates else None,
        "prior_end": prev_dates[-1] if prev_dates else None,
        "observed_ports": 8,
        "total_ports": 9,
        "days": len(cur_dates),
        "total_calls_30d": total_cur,
        "prior_calls_30d": total_prev,
        "total_delta_30d": total_cur - total_prev,
        "max_daily": max_daily,
        "dates_30d": cur_dates,
        "source_sha256": hashlib.sha256(raw).hexdigest(),
        "ports": ports_out,
    }
    atomic_write(OUT_DIR / "portwatch-ports-live.json", out)
    return out


def main() -> int:
    if os.getenv("RSI_OFFLINE"):
        print("RSI_OFFLINE=1; skipping IMF PortWatch network sync.")
        return 0
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    choke = sync_chokepoints(now_iso)
    ports = sync_ports(now_iso)
    if not choke and not ports:
        print("ERROR: IMF PortWatch sync returned empty.", file=sys.stderr)
        return 1
    if choke:
        s_sum = sum(r["n_total"] for r in choke["suez"])
        b_sum = sum(r["n_total"] for r in choke["bab_el_mandeb"])
        print(f"portwatch-tonnage.json: {choke['window_start']}..{choke['window_end']} (Suez={s_sum}, BaM={b_sum})")
    if ports:
        print(f"portwatch-ports-live.json: {ports['window_start']}..{ports['window_end']} (calls={ports['total_calls_30d']}, delta={ports['total_delta_30d']:+d})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
