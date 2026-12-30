"""Add Natural Earth 1:10m Togo and Benin reference features to the static edition.

Run after restoring the full static tree and before verify_geo_precision.py.
The four supplements include 17 administrative units and clipped road references.
Never assign a faction from a sovereign or administrative boundary.
"""
from pathlib import Path
import hashlib
import json
import shutil

ROOT = Path(__file__).resolve().parents[1]
GEO = ROOT / "data/v1/geo"
SNAP = ROOT / "snapshots/geo"


def main():
    expected = json.loads((ROOT / "scripts/public-inputs.json").read_text())
    SNAP.mkdir(parents=True, exist_ok=True)
    for supplement in sorted((ROOT / "scripts/geo").glob("*.west.geojson")):
        path = GEO / supplement.name.replace(".west", "")
        addition = json.loads(supplement.read_text())["features"]
        target = expected[path.relative_to(ROOT).as_posix()]
        if hashlib.sha256(path.read_bytes()).hexdigest() == target:
            shutil.copyfile(path, SNAP / path.name)
            continue
        with path.open("rb") as stream:
            stream.seek(-512, 2)
            tail = stream.read()
        # Retain the original edition's serialization and provider attribution.
        offset = tail.rindex(b"]")
        encoded = json.dumps(addition, ensure_ascii=False, separators=(",", ":")).encode()[1:-1]
        tmp = path.with_suffix(".building")
        shutil.copyfile(path, tmp)
        with tmp.open("rb+") as stream:
            stream.seek(offset - 512, 2)
            stream.write(b"," + encoded + tail[offset:])
        if hashlib.sha256(tmp.read_bytes()).hexdigest() != target:
            raise ValueError(f"Unexpected source edition for {path.name}")
        tmp.replace(path)
        shutil.copyfile(path, SNAP / path.name)


if __name__ == "__main__":
    main()
