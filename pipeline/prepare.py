"""Rebuild the small Track 5 allowlist from the immutable registry. No directory reads."""
from hashlib import sha256
from pathlib import Path
import json
import sys

REGISTRY = "a358604ba093dbd8a473adee1dd69f391243c6158ae9e304645a26f310992acb"
SIGNATURES = "b3b826d2bdce36ff7a4550b1b485ee341a651aa11bfd7cfe4bb51e5174f9fe75"
# Include the explicit launch-day denylist in addition to the audited rules.
EXTRA = [
    ["adu", 18, "0965ba68a9cb146969952be84019c1df65c370e052ff589a8aa49a5c8cd847d5"],
    ["adu", 21, "5c37b85819dcd737c2119023a4a083c34ee45b990283b2ee2fda712c2cbe8325"],
    ["pro", 18, "167cf55894a7fb64d7906cb9118a0c484d4592847dba89d51a3ca3afe4fecb5c"],
    ["geb", 32, "055219c0f02616b8bf3ed920590e7cb258dc809c686fea378e9168793850f839"],
    ["sam", 19, "7621605785f94857980e838ab2565a9265d3b2c33645f215af00889951e3b434"],
    ["sam", 11, "d686a7a891b231a181bd3162438e5d0a7a9fdf8e49cbe63cd9430b94c9b830dd"],
]


def load(path, digest):
    raw = path.read_bytes()
    if sha256(raw).hexdigest() != digest:
        raise ValueError("Input differs from v1.3.1")
    return json.loads(raw)


def extract(root):
    rows = load(root / "config/source-registry-v1.3.json", REGISTRY)["sources"]
    social = [r for r in rows if r["channel_type"] in ("x_tracker", "telegram_osint")]
    if (len(rows) != 160 or len(social) != 69 or
            any(r["enabled"] or r["compliance_hold"] != 1 for r in social)):
        raise ValueError("Source holds changed")
    feeds = {}
    for row in rows:
        sid = row["source_id"]
        if not (sid.startswith("RSS-") or sid in
                {"TEL-002", "TEL-005", "TEL-006", "TEL-007", "TEL-008", "TEL-009", "TEL-012"}):
            continue
        if (row["channel_type"] not in ("rss_wire", "telemetry_api") or row["enabled"] != 1
                or row["compliance_hold"] != 0 or row["access_method"] == "manual_desk_capture"):
            raise ValueError("Source not eligible")
        feeds[sid] = {"url": row["endpoint_url"], "interval": row["polling_interval_min"],
                      "languages": row["languages"]}
    if len(feeds) != 49:
        raise ValueError("Unexpected scope")
    rules = load(root / "scripts/firewall-signatures.json", SIGNATURES) + EXTRA
    return json.dumps({"registry": REGISTRY, "feeds": feeds, "rules": rules},
                      sort_keys=True, indent=2).encode() + b"\n"


if __name__ == "__main__":
    raw = extract(Path(sys.argv[1]))
    Path(__file__).with_name("allowlist.json").write_bytes(raw)
    print(sha256(raw).hexdigest())
