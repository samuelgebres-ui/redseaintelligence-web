#!/usr/bin/env python3
"""One official CISA KEV request. Keep the last complete edition on failure."""
from datetime import date, datetime, timedelta, timezone
import json
from pathlib import Path
import re
import subprocess
import sys
import time

URL = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json"
OUT = Path(__file__).resolve().parents[1] / "data/v1/live/cisa-kev-infra.json"
VENDORS = re.compile(
    r"\b(Cisco|Fortinet|Palo Alto|Ivanti|Juniper|F5|Siemens|Schneider|Rockwell|"
    r"SonicWall|Citrix|VMware|Linux|OpenSSH|MikroTik|Zyxel|WatchGuard|Check Point|"
    r"Barracuda|Netgear|Ubiquiti|D-Link|TP-Link|Moxa|Hikvision|Huawei|Aruba)\b", re.I)
PRODUCTS = re.compile(
    r"\b(Exchange Server|SharePoint|OpenSSH|firewalls?|routers?|gateways?|VPN|SD-WAN|"
    r"SCADA|PLC|ICS|industrial control|telecom\w*|maritime|port management)\b", re.I)


def clean(s):
    return " ".join(re.sub(r"\b(?:Inc|Corp|LLC|Incorporated|Corporation)\b\.?", "", s,
                           flags=re.I).split()).strip(" ,")


def snapshot(catalog, now):
    # Membership means a vendor/product match, not an affected facility or CVSS score.
    items = {}
    for row in catalog["vulnerabilities"]:
        vendor, product = clean(row["vendorProject"]), clean(row["product"])
        if not (VENDORS.search(vendor) or PRODUCTS.search(product)):
            continue
        cve = row["cveID"]
        if not re.fullmatch(r"CVE-\d{4}-\d{4,}", cve):
            raise ValueError("invalid CVE identifier")
        added = date.fromisoformat(row["dateAdded"])
        due = date.fromisoformat(row["dueDate"])
        if added > now.date():
            continue
        text = clean(row["shortDescription"])
        if len(text) > 355:
            text = text[:354].rsplit(" ", 1)[0] + "…"
        items[cve] = dict(cveID=cve, vendorProject=vendor, product=product,
                          dateAdded=added.isoformat(), dueDate=due.isoformat(),
                          knownRansomwareCampaignUse=row["knownRansomwareCampaignUse"],
                          shortDescription=text)
    rows = sorted(items.values(), key=lambda r: (r["dateAdded"], r["cveID"]), reverse=True)[:60]
    if len(rows) != 60:
        raise ValueError("incomplete catalog")
    since = (now.date() - timedelta(days=29)).isoformat()
    return dict(source=URL, generated_at=now.strftime("%Y-%m-%dT%H:%M:%SZ"),
                dateReleased=catalog["dateReleased"][:10], catalogVersion=catalog["catalogVersion"],
                total=len(rows), ransomware=sum(r["knownRansomwareCampaignUse"] == "Known" for r in rows),
                last30d=sum(r["dateAdded"] >= since for r in rows), items=rows)


def main():
    start = time.monotonic()
    raw = subprocess.check_output(["curl", "-qfsS", "--compressed", "--max-time", "1.85",
                                   "-A", "RedSeaIntelligence/1.0 (https://redseaintelligence.org)", URL])
    data = snapshot(json.loads(raw), datetime.now(timezone.utc))
    body = json.dumps(data, separators=(",", ":"), ensure_ascii=False).encode()
    if len(body) >= 45000:
        raise ValueError("snapshot exceeds size budget")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    tmp = OUT.with_suffix(".tmp")
    tmp.write_bytes(body)
    tmp.replace(OUT)
    print(f"KEV {data['catalogVersion']} | {data['total']} records | {len(body)} bytes | "
          f"{data['ransomware']} ransomware | {data['last30d']} added in 30 days | {time.monotonic()-start:.2f}s")


if __name__ == "__main__":
    try:
        main()
    except (subprocess.CalledProcessError, OSError, ValueError, KeyError, TypeError) as exc:
        sys.exit(f"CISA KEV unavailable. Previous snapshot retained. {exc}")
