#!/usr/bin/env python3
"""Stamp the live Harbor Ink shell without regenerating editorial content.

Run against the full static release in public/ before deploying with Wrangler.
Only the shared header is replaced in existing routes.
"""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
NAV_ITEMS = ("Home", "Map", "Maritime", "Actors", "Reports", "Charter", "Methodology", "Press")
FOUC_SCRIPT = "<script>(()=>{const d=document.documentElement,m=matchMedia('(prefers-color-scheme:dark)'),def=location.pathname.startsWith('/map/')||location.pathname.startsWith('/embed')?'dark':'light';let pref=def;try{const v=localStorage.getItem('rsi-theme');if(v==='light'||v==='dark'||v==='system')pref=v}catch{}d.dataset.themePref=pref;d.dataset.theme=pref==='system'?(m.matches?'dark':'light'):pref})();</script>"

X_ICON = '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill-rule="evenodd" d="M2 2h6.3l5.1 6.9L19.4 2h2.2l-7.2 8.3L22.5 22h-6.3l-5.6-7.8L3.8 22H1.5l8.1-9.2zM5.2 3.7l11.8 16.6h2.3L7.4 3.7z"/></svg>'
TT_ICON = '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill-rule="evenodd" d="M13 2h4q0 5 5 5v4q-3 0-5-2v7a7 7 0 1 1-8-7v4a3 3 0 1 0 4 3Z"/></svg>'
SUB_LINKS = [
    ("Events", "events/index.html"),
    ("Exhibits", "exhibits/index.html"),
    ("Districts", "districts/index.html"),
    ("Charter", "charter/index.html"),
    ("Publications", "publications/index.html"),
    ("Corrections", "methodology/index.html#corrections"),
]

def build_search_dialog() -> str:
    return (
        '<dialog id="rsi-search-dialog" aria-label="Global search">'
        '<div class="rsi-s-head"><input type="search" id="rsi-search-input" placeholder="Search routes, ports, actors, dossiers..." aria-label="Search query">'
        '<button type="button" id="rsi-search-close" aria-label="Close search">×</button></div>'
        '<div id="rsi-search-results"></div></dialog>'
    )

def build_footer(pfx: str) -> str:
    sub_html = "".join(f'<a href="{pfx}{href}">{label}</a>' for label, href in SUB_LINKS)
    return (
        f'<footer class="rsi-footer"><div class="rsi-footer-inner">'
        f'<span><strong>Red Sea Intelligence</strong> · Washington, D.C., United States</span>'
        f'<nav class="rsi-footer-links" aria-label="Archive and standards">{sub_html}</nav>'
        f'<span class="accounts">'
        f'<a href="https://x.com/redseaintel" aria-label="X @redseaintel" title="X @redseaintel">{X_ICON}</a>'
        f'<a href="https://www.tiktok.com/@redseaintel" aria-label="TikTok @redseaintel" title="TikTok @redseaintel">{TT_ICON}</a>'
        f'<b>@redseaintel</b></span></div></footer>'
    )

def build_header(template):
    links = ''.join(f'<a href="{"/" if name == "Home" else "/" + name.lower() + "/"}">{name}</a>'
                    for name in NAV_ITEMS)
    pattern = r'(<nav [^>]*aria-label="(?:Primary|Mobile primary)"[^>]*>).*?(</nav>)'
    header, count = re.subn(pattern, lambda m: m[1] + links + m[2], template, flags=re.S)
    if count != 2:
        raise ValueError("Expected the desktop and mobile navigation menus")
    return header


def stamp(text, header, route):
    if route == Path("verify/index.html"):
        if FOUC_SCRIPT not in text:
            text = text.replace('<meta charset="utf-8">', '<meta charset="utf-8">' + FOUC_SCRIPT, 1)
        text = text.replace('<!--rsi-header-->', header)
        text = text.replace('<!--rsi-footer-->', build_footer('../') + build_search_dialog())
        if 'rsi-shell.js' not in text:
            text = text.replace('</body>', '<script defer src="/web/js/rsi-shell.js"></script></body>')
    pattern = r'<header class="rsi-header">.*?</header>\s*<div class="rsi-drawer"[^>]*>.*?</nav></div>'
    text, count = re.subn(pattern, lambda m: header, text, flags=re.S)
    if count != 1:
        raise ValueError(f"Expected one shared header in {route}, found {count}")
    return text


def write(path, text):
    if not path.exists() or path.read_text() != text:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding='utf-8')


def main():
    template = PUBLIC / 'config/navigation.html.inc'
    header = build_header(template.read_text())
    verify = Path('verify/index.html')
    sources = {verify, Path('tools/reader.html')}
    pages = {p.relative_to(PUBLIC) for p in PUBLIC.rglob('*.html')} | sources
    for route in sorted(pages):
        source = (ROOT if route in sources else PUBLIC) / route
        text = stamp(source.read_text(), header, route)
        write(PUBLIC / route, text)
        if route in sources or route == Path('actors/index.html'):
            write(ROOT / route, text)
    write(template, header)
    for name in ('_headers', 'tools/reader.js', 'web/styles/base.css', 'web/styles/verify.css', 'web/js/rsi-verify-workbench.js', 'web/js/command-deck-v2.js'):
        if (ROOT / name).is_file():
            write(PUBLIC / name, (ROOT / name).read_text())
    print(f"Stamped {len(pages)} routes with the canonical {len(NAV_ITEMS)}-link navigation.")


if __name__ == "__main__":
    main()
