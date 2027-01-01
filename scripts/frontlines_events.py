"""Normalize the public Frontlines.et event feeds independently of control data."""
import math
import re
from urllib.parse import unquote, urlsplit

BASE = "https://frontlines.et/data/"
DIRECTORY = BASE + "sources.json"
CAUTION = "Attributed OSINT — Treat With Caution"
STRIKE_TYPES = {"airstrike", "drone_strike", "shelling", "artillery_strike", "aerial_strike"}
FIRE = re.compile(r"\b(?:air\s*strikes?|shelling|artillery (?:fire|strikes?|and BM fire))\b", re.I)


def source_link(url):
    """Keep public citations without republishing handles or tracking parameters."""
    if not isinstance(url, str) or not url.startswith("https://"):
        return DIRECTORY
    try:
        parts = urlsplit(url)
        host = parts.hostname or ""
        if parts.port or parts.username or not re.fullmatch(r"[a-z0-9.-]+", host):
            return DIRECTORY
    except ValueError:
        return DIRECTORY
    path = parts.path
    if host in {"x.com", "twitter.com", "www.x.com", "www.twitter.com"}:
        status = re.search(r"/status/(\d+)(?:/|$)", path)
        return "https://x.com/i/status/" + status[1] if status else DIRECTORY
    if any(host == d or host.endswith("." + d) for d in (
            "t.me", "telegram.me", "telegram.org", "facebook.com", "fb.com",
            "instagram.com", "tiktok.com", "threads.net", "bsky.app")):
        return DIRECTORY
    if re.search(r"[@\\\s<>\x00-\x1f]", unquote(path)):
        return DIRECTORY
    return "https://" + host + path


def _point(xy):
    if isinstance(xy, list) and len(xy) == 2 and all(
            type(n) in (int, float) and math.isfinite(n) and abs(n) <= limit
            for n, limit in zip(xy, (180, 90))):
        return xy
    return None


def _lower(bounds):
    value = bounds[0] if isinstance(bounds, list) and bounds else bounds
    return value if type(value) is int and value >= 0 else None


def _evidence(grade, verified):
    status = "verified_multi_source" if grade == "A" else "verified_single_source"
    return {
        "source": "Frontlines.et",
        "grade": grade,
        "corroboration_status": status if verified else "single_source_unverified",
        "counts_in_totals": verified,
        **({} if verified else {"badge": CAUTION}),
    }


def _event(e, sources):
    source_ids = e.get("sources") or []
    refs = [sources[str(s)] for s in source_ids if str(s) in sources]
    grade = e.get("grade")
    verified = grade in ("A", "B") and e.get("status") == "verified" and bool(refs)
    row = {
        **_evidence(grade, verified),
        "id": e["id"], "date": e["date"], "precision": e.get("precision"),
        "type": e["type"], "actors": e.get("actors") or [], "woreda": e.get("woreda"),
        "weapons": e.get("weapons") or [],
        "fatalities_min": _lower(e.get("fatalities")),
        "wounded_min": _lower(e.get("wounded")),
        "source_url": BASE + "events.json",
        "source_type": sorted({r.get("outlet_type") or "unknown" for r in refs}),
        "source_ids": source_ids,
        "source_links": sorted({source_link(r.get("url")) for r in refs}),
    }
    if e.get("ucdp_id"):
        row["ucdp_id"] = e["ucdp_id"]
        row["attribution"] = "UCDP GED · CC BY 4.0 via Frontlines.et"

    # Preserve source longitude/latitude order and uncertainty. A report with
    # several possible places must not turn into a single invented strike site.
    point = _point(e.get("point"))
    places = [p for p in e.get("places") or [] if _point(p.get("pt"))]
    if len(places) > 1 or (places and point and places[0]["pt"] != point):
        row["places"] = [{"pcode": p.get("p"), "coordinates": p["pt"]} for p in places]
    if point or len(places) == 1:
        row["lon"], row["lat"] = point or places[0]["pt"]
        row["point_approx"] = not point or bool(e.get("point_approx", True))
    return row


def _strike(e):
    if e["type"] in STRIKE_TYPES:
        return True
    # Some attacks involve several methods. Exclude statements, equipment
    # announcements and unrelated events that merely mention a platform.
    return (e["type"] in ("battle", "attack_on_civilians")
            and any(FIRE.search(w) or w.lower() in ("artillery", "heavy artillery")
                    for w in e.get("weapons") or [])
            and FIRE.search(e.get("summary") or ""))


def normalize_events(events, sources, unverified):
    """Return event records, a strike subset, and a separate quarantine feed."""
    rows, strikes, claims = [], [], []
    for event in events:
        row = _event(event, sources)
        rows.append(row)
        if _strike(event):
            strikes.append(row)

    # A link to an earlier verified event does not verify a later claim.
    for feature in unverified["features"]["features"]:
        p = feature["properties"]
        report = {
            **_evidence(p.get("grade"), False),
            "id": feature["id"], "event_id": p.get("event"),
            "date": p.get("date"), "date_end": p.get("date_end"),
            "type": p.get("type"), "kind": p.get("kind"),
            "region": p.get("region"), "source_type": "attributed_osint",
            "source_url": BASE + "unverified-reports.json",
            "source_links": sorted({source_link(url) for url in p.get("links") or []}),
        }
        geometry = feature.get("geometry") or {}
        if geometry.get("type") == "Point" and _point(geometry.get("coordinates")):
            report["lon"], report["lat"] = geometry["coordinates"]
        claims.append(report)

    return rows, strikes, claims
