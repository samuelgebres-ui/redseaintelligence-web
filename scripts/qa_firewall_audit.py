#!/usr/bin/env python3
"""Audit a directory or ZIP including PDF text, identifiers, attachments, DOCX/ZIP, and annotations."""
import argparse, hashlib, html, io, json, re, stat, sys, unicodedata, zipfile, zlib
from pathlib import Path, PurePosixPath
from urllib.parse import unquote

try:
    import fitz
except ImportError:
    fitz = None

HERE = Path(__file__).resolve().parent
sig_path = HERE / 'firewall-signatures.json'
sig = sig_path.read_bytes()
if hashlib.sha256(sig).hexdigest() != 'b3b826d2bdce36ff7a4550b1b485ee341a651aa11bfd7cfe4bb51e5174f9fe75':
    raise RuntimeError('Firewall rule integrity failure')

RULES = {}
for i, (prefix, n, digest) in enumerate(json.loads(sig), 1):
    RULES.setdefault(prefix, []).append((n, digest, i))
pattern = re.compile('(?=(?:' + '|'.join(RULES) + '))')

def matches(text):
    text = re.sub(r'\\u([0-9a-fA-F]{4})', lambda m: chr(int(m[1], 16)), text)
    text = re.sub(r'\\x([0-9a-fA-F]{2})', lambda m: chr(int(m[1], 16)), text)
    normal = re.sub('[^a-z0-9]', '', unicodedata.normalize('NFKD', html.unescape(unquote(text))).casefold())
    found = set()
    for m in pattern.finditer(normal):
        j = m.start()
        for n, digest, i in RULES[normal[j:j + 3]]:
            if hashlib.sha256(normal[j:j + n].encode()).hexdigest() == digest:
                found.add(i)
    return found

def entries(z):
    seen = set()
    for i in z.infolist():
        p = PurePosixPath(i.filename)
        if i.is_dir():
            continue
        if not p.parts or p.is_absolute() or '..' in p.parts or ':' in i.filename or '\\' in i.filename or i.filename.casefold() in seen or stat.S_ISLNK(i.external_attr >> 16):
            raise ValueError('Unsafe or duplicate member ' + i.filename)
        seen.add(i.filename.casefold())
        yield i

def _extract_pdf_streams_stdlib(b):
    chunks = [b.decode('latin-1', 'ignore')]
    for m in re.finditer(rb'stream\r?\n(.*?)\r?\nendstream', b, re.S):
        raw = m.group(1)
        try:
            chunks.append(zlib.decompress(raw).decode('utf-8', 'ignore'))
        except Exception:
            try:
                chunks.append(zlib.decompress(raw.strip()).decode('utf-8', 'ignore'))
            except Exception:
                pass
    return '\n'.join(chunks)

def inspect(name, b, depth=0):
    if depth > 5:
        raise ValueError('Nesting exceeds limit')
    hits = matches(name)
    if name.lower().endswith('.pdf') or b.startswith(b'%PDF'):
        if fitz is not None:
            with fitz.open(stream=b, filetype='pdf') as doc:
                if doc.needs_pass or not len(doc):
                    raise ValueError(name + ' unreadable PDF')
                parts = [str(doc.metadata), doc.get_xml_metadata(), str(doc.get_toc())]
                for page in doc:
                    parts.extend([page.get_text(), str(page.get_links()), str([a.info for a in page.annots()])])
                for a in doc.embfile_names():
                    hits.update(inspect(a, doc.embfile_get(a), depth + 1))
                hits.update(matches('\n'.join(parts)))
        else:
            hits.update(matches(_extract_pdf_streams_stdlib(b)))
        for x in re.findall(rb'[ -~]{7,}', b):
            if any(p.encode() in x.lower() for p in RULES):
                hits.update(matches(x.decode('ascii', 'ignore')))
    elif zipfile.is_zipfile(io.BytesIO(b)):
        with zipfile.ZipFile(io.BytesIO(b)) as z:
            for item in entries(z):
                hits.update(inspect(item.filename, z.read(item), depth + 1))
    else:
        hits.update(matches(b.decode('utf-8', 'ignore')))
        if b'\0' in b:
            hits.update(matches(b.replace(b'\0', b'').decode('utf-8', 'ignore')))
    return hits

SKIP_DIRS = {'.git', '.rsi-build', 'node_modules', 'local-media-pipeline'}

def audit(root, include_staging=False):
    seen = 0
    failures = 0
    skip = set(SKIP_DIRS)
    if not include_staging:
        skip.update({'v1.3.1-staging', 'v1.3.2-staging'})

    def check(name, b):
        nonlocal seen, failures
        seen += 1
        hits = inspect(name, b)
        if hits:
            print('BLOCK', name, 'rules', sorted(hits))
        failures += len(hits)

    if root.is_dir():
        for p in sorted(root.rglob('*')):
            rel_parts = p.relative_to(root).parts
            if any(part in skip for part in rel_parts):
                continue
            if p.is_symlink():
                raise ValueError('Symlink in release ' + str(p))
            if p.is_file():
                check(p.relative_to(root).as_posix(), p.read_bytes())
    elif root.is_file() and not zipfile.is_zipfile(root):
        check(root.name, root.read_bytes())
    else:
        with zipfile.ZipFile(root) as z:
            for item in entries(z):
                check(item.filename, z.read(item))
    if not seen:
        raise ValueError('Empty tree')
    mode = 'fitz' if fitz is not None else 'stdlib+zlib'
    print(f'Firewall ({mode}) | {seen} files | {failures} hits')
    return failures

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('targets', type=Path, nargs='*')
    p.add_argument('--include-staging', action='store_true')
    args = p.parse_args()
    targets = args.targets or [HERE.parent]
    total_failures = 0
    for target in targets:
        total_failures += audit(target, include_staging=args.include_staging)
    sys.exit(int(bool(total_failures)))
