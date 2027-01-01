#!/usr/bin/env python3
"""RSI Pass 1+ QA Gate Runner: brand-asset uniqueness, route presence, header parity, CSS budget, firewall & stale checks."""
import base64
import hashlib
import os
import json
import pathlib
import re
import sys

import qa_firewall_audit as fw

REPO = pathlib.Path(__file__).resolve().parent.parent
ROOT = REPO / "public"
# Editable press sources may be archived outside the published asset tree.
SOURCE = pathlib.Path(os.environ.get("RSI_SOURCE_ROOT", REPO / ".rsi-build"))

CORE_ROUTES = [
    "index.html",
    "map/index.html",
    "embed/index.html",
    "maritime/index.html",
    "actors/index.html",
    "events/index.html",
    "events/RSI-2025-03-12-0001/index.html",
    "districts/index.html",
    "exhibits/index.html",
    "exhibits/suez/index.html",
    "reports/index.html",
    "verify/index.html",
    "publications/index.html",
    "charter/index.html",
    "methodology/index.html",
    "press/index.html",
    "press/fact-sheet-v1.3.html",
]

EXPECTED_NAV = ["Home","Map","Maritime","Actors","Reports","Charter","Methodology","Press"]
PAGES=sorted({p.relative_to(ROOT).as_posix() for p in ROOT.rglob('*.html')
              if not any(x.startswith('.') or x=='node_modules' for x in p.relative_to(ROOT).parts)} | set(CORE_ROUTES))

def check_brand_asset_uniqueness():
    manifest_path = ROOT / "config/brand-asset-manifest.json"
    if not manifest_path.is_file():
        return ["FAIL: missing config/brand-asset-manifest.json"]
    manifest = json.loads(manifest_path.read_text("utf-8"))
    errors = []
    rule = manifest.get("zero_repetition_rule", {})
    max_uses = rule.get("max_aesthetic_uses", 1)
    assignments = manifest.get("page_plate_assignments", {})

    # 1. Verify no duplicate sources or site_paths in manifest assignments
    seen_src, seen_site = {}, {}
    for slot, meta in assignments.items():
        if isinstance(meta, str):
            src, sp = meta, meta
        else:
            src, sp = meta["source"], meta["site_path"]
        if src in seen_src:
            errors.append(f"FAIL: duplicate brand kit source '{src}' in slots '{seen_src[src]}' and '{slot}'")
        seen_src[src] = slot
        if sp in seen_site:
            errors.append(f"FAIL: duplicate site_path '{sp}' in slots '{seen_site[sp]}' and '{slot}'")
        seen_site[sp] = slot
        if not (ROOT / sp).is_file():
            errors.append(f"FAIL: assigned site_path does not exist: {sp} (slot {slot})")

    # 2. Scan rendered HTML core routes for repeated decorative aesthetic plates (img.plate or .cover img)
    plate_usage = {}
    for rel in PAGES:
        p = ROOT / rel
        if not p.is_file():
            continue
        html = p.read_text("utf-8", "ignore")
        for m in re.finditer(r'<img[^>]+src="([^"]*assets/brand/art/[^"]+)"', html):
            resolved = ((ROOT if m[1].startswith('/') else p.parent) / m[1].lstrip('/')).resolve()
            try:
                key = resolved.relative_to(ROOT.resolve()).as_posix()
            except ValueError:
                key = m.group(1)
            plate_usage.setdefault(key, []).append(rel)

    for key, pages in sorted(plate_usage.items()):
        if len(pages) > max_uses:
            errors.append(f"FAIL: aesthetic plate '{key}' repeated {len(pages)} times across {pages} (max_aesthetic_uses={max_uses})")

    if not errors:
        print(f"PASS  BRAND-UNIQUE   {len(assignments)} assigned slots | {len(plate_usage)} rendered plates | max_uses={max_uses} | 0 repeats")
    return errors

def check_routes_and_header():
    errors = []
    csp = (ROOT / "_headers").read_text()
    script = re.search(r"script-src ([^;]+)", csp)[1].split()
    images = re.search(r"img-src ([^;]+)", csp)[1].split()
    connections = re.search(r"connect-src ([^;]+)", csp)[1].split()
    if "'unsafe-inline'" in script or not {"data:", "blob:"}.issubset(images):
        errors.append('FAIL: unsafe script policy or missing image previews')
    if not {"data:", "blob:", "https://api.openai.com", "https://api.anthropic.com",
            "https://generativelanguage.googleapis.com"}.issubset(connections):
        errors.append("FAIL: missing workbench CSP connections")
    if (ROOT / "web/styles/verify.css").stat().st_size > 6000:
        errors.append("FAIL: workbench stylesheet exceeds 6,000 B")
    markup = (ROOT / "config/navigation.html.inc").read_text()
    for rel in PAGES:
        p = ROOT / rel
        if not p.is_file():
            errors.append(f"FAIL: missing core route {rel}")
            continue
        t = p.read_text("utf-8", "ignore")
        nav = re.search(r'<nav[^>]*class="rsi-nav"[^>]*>(.*?)</nav>', t, re.S)
        if not nav:
            errors.append(f"FAIL: missing unified .rsi-nav header in {rel}")
            continue
        labels = [re.sub(r"<[^>]+>", "", x).strip() for x in re.findall(r"<a\b[^>]*>(.*?)</a>", nav.group(1), re.S)]
        expected=[('/' if n=='Home' else '/'+n.lower()+'/',n) for n in EXPECTED_NAV]
        if t.count(markup)!=1 or t.count('class="rsi-nav"')!=1 or t.count('id="rsi-drawer"')!=1:
            errors.append(f"FAIL: shared header or mobile drawer drift in {rel}")
        for menu in re.findall(r'<nav[^>]+aria-label="(?:Primary|Mobile primary)"[^>]*>(.*?)</nav>',t,re.S):
            if re.findall(r'<a href="([^"]+)">([^<]+)</a>',menu)!=expected:
                errors.append(f"FAIL: nav targets/order in {rel}")
        if labels != EXPECTED_NAV:
            errors.append(f"FAIL: nav mismatch in {rel}: {labels} != {EXPECTED_NAV}")
        if not re.search(r"localStorage\.getItem\(['\"]rsi-theme['\"]\)", t):
            errors.append(f"FAIL: missing zero-FOUC theme script in {rel}")
        if rel == "verify/index.html":
            inline = re.findall(r"<script>(.*?)</script>", t.partition("</head>")[0], re.S)
            if len(inline) != 1 or "'sha256-" + base64.b64encode(hashlib.sha256(inline[0].encode()).digest()).decode() + "'" not in script:
                errors.append("FAIL: unapproved theme script on /verify/")
        for bad in ("REVIEW PENDING", "Review pending", "Prelaunch policy", "Prelaunch edition", "PRELAUNCH POLICY", "Minneapolis", "&amp;amp;"):
            if bad in t:
                errors.append(f"FAIL: stale string '{bad}' found in {rel}")
    if not errors:
        print(f"PASS  ROUTES-HEADER  {len(PAGES)} HTML pages | unified {len(EXPECTED_NAV)}-link nav | zero-FOUC | 0 stale strings")
    return errors

def check_css_budget(max_bytes=25000):
    errors = []
    def hud(name):
        script=(ROOT/'web/js'/name).read_text()
        return sum(len(css.encode()) for css in re.findall(r'st\.textContent\s*=\s*`([^`]+)`',script))
    actor=hud('actor-constellation-hud.js')
    chord=hud('corridor-chord-hud.js')
    from urllib.parse import urlsplit, unquote
    budgets={}
    for rel in PAGES:
        page=ROOT/rel
        if not page.exists():continue
        markup=page.read_text()
        total=sum(len(t.encode()) for t in re.findall(r'<style[^>]*>(.*?)</style>',markup,re.S))
        sheets=re.findall(r'<link[^>]+rel="stylesheet"[^>]*href="([^"]+)"',markup)
        for sheet in sheets:
            url=urlsplit(sheet)
            if url.netloc:
                errors.append(f'Unbudgeted stylesheet {sheet} in {rel}')
                continue
            path=(ROOT if sheet.startswith('/') else page.parent)/unquote(url.path.lstrip('/'))
            if path.exists():total+=path.stat().st_size
        if 'actor-constellation-hud.js' in markup:total+=actor
        if 'corridor-chord-hud.js' in markup:total+=chord
        budgets.setdefault(total,[]).append(rel)
    for size,pages in sorted(budgets.items()):
        name=', '.join(pages[:3])+(' and '+str(len(pages)-3)+' more' if len(pages)>3 else '')
        if size>max_bytes:
            errors.append(f"FAIL: {name} CSS {size:,} B exceeds {max_bytes:,} B")
        else:
            print(f"PASS  CSS-BUDGET     {name} {size:,} B")
    return errors

def check_fact_sheet():
    pdf = ROOT / "press/fact-sheet-v1.3.pdf"
    docx = ROOT / "press/fact-sheet-v1.3.docx"
    if not docx.exists():
        docx = SOURCE / "press/fact-sheet-v1.3.docx"
    errors = []
    if not pdf.is_file():
        errors.append("FAIL: missing press/fact-sheet-v1.3.pdf")
    else:
        sz = pdf.stat().st_size
        if not (50_000 < sz <= 5_000_000):
            errors.append(f"FAIL: press/fact-sheet-v1.3.pdf size {sz:,} B out of bounds (50 KB - 5 MB)")
        else:
            print(f"PASS  FACT-SHEET-PDF {sz:,} bytes ({sz/1024:.1f} KB)")
    if not docx.is_file() or docx.stat().st_size < 5_000:
        errors.append("FAIL: missing or empty press/fact-sheet-v1.3.docx")
    else:
        print(f"PASS  FACT-SHEET-DOC {docx.stat().st_size:,} bytes ({docx.stat().st_size/1024:.1f} KB)")
    return errors

def check_pass25():
    import csv
    from urllib.parse import urlsplit,unquote
    errors=[]
    count=0
    for page in (ROOT/r for r in PAGES):
        if page.relative_to(ROOT).parts[0] in {'.rsi-build','.git','node_modules','v1.3.1-staging','v1.3.2-staging'}:
            continue
        if not page.is_file():
            continue
        for link in re.findall(r'(?:href|src)="([^"]+)"',page.read_text()):
            u=urlsplit(link)
            if u.scheme or u.netloc or not u.path:
                continue
            dest=(ROOT if link.startswith('/') else page.parent)/unquote(u.path.lstrip('/'))
            count+=1
            if not dest.exists() or dest.is_dir() and not (dest/'index.html').exists():
                errors.append(f'Broken local target {page.relative_to(ROOT)} {link}')
    if not errors:
        print(f'PASS  LOCAL LINKS    {count} website targets | 0 broken')
    man=json.loads((ROOT/'config/map-layers-manifest.json').read_text())
    if set(man['red_sea_theater_7'])!=set('EGY SDN ERI DJI SOM YEM SAU'.split()) or man['one_somalia_iso']!='SOM':
        errors.append('Invalid theater or Somalia policy')
    else:print('PASS  ONE-SOMALIA    SOM · 7-state theater excludes Jordan and Israel')
    registry=json.loads((ROOT/'config/source-registry-v1.3.json').read_text())
    for s in registry['sources']:
        if s['channel_type'] in ('x_tracker','telegram_osint') and (s.get('compliance_hold'),s.get('enabled'))!=(1,0):
            errors.append('Unheld social source')
    with (ROOT/'data/v1/sources/rsi-x-directory-sanitized.csv').open() as fh:
        rows=list(csv.DictReader(fh))
    if len({r['handle'] for r in rows})!=len(rows) or len(rows)!=registry['baseline_x_directory']['total_sanitized_accounts']:
        errors.append('Directory totals mismatch')
    for r in rows:
        if (r['protected']=='True' or r['benchmark_only']=='True') and r['polling_eligible']!='False':
            errors.append('Private or benchmark source marked eligible')
        if 'SOL' in r['country_iso'] or (r['geo_tier']=='red_sea_theater_7' and {'ISR','JOR'}.intersection(r['country_iso'].split('|'))):
            errors.append('Directory geography mismatch')
    for name in ('ships-live','flights-live','tactical-units'):
        fc=json.loads((ROOT/f'data/v1/live/{name}.geojson').read_text())
        if fc['type']!='FeatureCollection' or not fc['features'] or any(f['geometry']['type']!='Point' for f in fc['features']):
            errors.append(f'Invalid {name}')
    return errors

def main():
    errors = []
    errors.extend(check_brand_asset_uniqueness())
    errors.extend(check_routes_and_header())
    errors.extend(check_css_budget())
    errors.extend(check_fact_sheet())
    errors.extend(check_pass25())
    fw_hits = fw.audit(ROOT)
    if fw_hits:
        errors.append(f"FAIL: firewall audit reported {fw_hits} hits")
    if errors:
        print("\n".join(errors))
        sys.exit(1)
    print("\nALL QA GATES PASSED.")

if __name__ == "__main__":
    main()
