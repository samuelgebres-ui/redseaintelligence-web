#!/usr/bin/env python3
"""
Deterministic Builder: 82 Afro-Eurasia & Europe Sovereign Country Flags (assets/flags/<iso2>.svg +
data/v1/geo/sovereign-flags-afro-eurasia.geojson) for De Jure (Sovereign) map overlay.
Generates clean, lightweight 36x24 SVG flags for any country not already in assets/flags/.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
FALLBACK_FLAGS = ROOT.parent / "Red Sea Intelligence Website/assets/flags"
OUT_FLAGS = ROOT / "assets/flags"
OUT_GEO = ROOT / "data/v1/geo/sovereign-flags-afro-eurasia.geojson"

# (iso3, iso2, name, lon, lat, pattern, colors)
# pattern: "h3" (3 horiz), "v3" (3 vert), "h2" (2 horiz), "cross", "canton", "disc", "solid"
COUNTRIES = [
    ("ERI", "er", "Eritrea", 39.0, 15.3, "h3", ["#12AD2B", "#EA0437", "#4189DD"]),
    ("ETH", "et", "Ethiopia", 39.6, 8.6, "h3", ["#078930", "#FCDD09", "#DA121A"]),
    ("SDN", "sd", "Sudan", 30.2, 15.8, "h3", ["#D21034", "#FFFFFF", "#000000"]),
    ("EGY", "eg", "Egypt", 30.8, 26.8, "h3", ["#CE1126", "#FFFFFF", "#000000"]),
    ("DJI", "dj", "Djibouti", 42.6, 11.8, "h2", ["#6AB2E7", "#12AD2B"]),
    ("SOM", "so", "Somalia", 45.8, 5.2, "disc", ["#4189DD", "#FFFFFF"]),
    ("YEM", "ye", "Yemen", 47.6, 15.6, "h3", ["#CE1126", "#FFFFFF", "#000000"]),
    ("SAU", "sa", "Saudi Arabia", 44.5, 24.0, "solid", ["#006C35", "#FFFFFF"]),
    ("SSD", "ss", "South Sudan", 30.2, 7.3, "h3", ["#000000", "#DA121A", "#078930"]),
    ("KEN", "ke", "Kenya", 37.9, 0.5, "h3", ["#000000", "#BB0000", "#006600"]),
    ("UGA", "ug", "Uganda", 32.3, 1.4, "h3", ["#000000", "#FCDC04", "#D90000"]),
    ("COD", "cd", "DR Congo", 23.6, -2.9, "solid", ["#007FFF", "#F7D618"]),
    ("RWA", "rw", "Rwanda", 29.9, -2.0, "h3", ["#00A1DE", "#FAD201", "#20603D"]),
    ("BDI", "bi", "Burundi", 29.9, -3.4, "cross", ["#CE1126", "#1EB53A", "#FFFFFF"]),
    ("TZA", "tz", "Tanzania", 34.9, -6.3, "h3", ["#1EB53A", "#000000", "#00A3DD"]),
    ("TCD", "td", "Chad", 18.7, 15.4, "v3", ["#002664", "#FECB00", "#C60C30"]),
    ("CAF", "cf", "CAR", 20.9, 6.6, "h3", ["#003082", "#FFFFFF", "#289728"]),
    ("LBY", "ly", "Libya", 17.2, 27.0, "h3", ["#E70013", "#000000", "#239E46"]),
    ("DZA", "dz", "Algeria", 2.6, 28.0, "v3", ["#006233", "#FFFFFF", "#FFFFFF"]),
    ("TUN", "tn", "Tunisia", 9.6, 34.0, "disc", ["#E70013", "#FFFFFF"]),
    ("MAR", "ma", "Morocco", -6.5, 31.8, "solid", ["#C1272D", "#006233"]),
    ("MRT", "mr", "Mauritania", -10.9, 20.3, "h3", ["#D01C1F", "#00A95C", "#D01C1F"]),
    ("MLI", "ml", "Mali", -3.5, 17.3, "v3", ["#14B53A", "#FCD116", "#CE1126"]),
    ("NER", "ne", "Niger", 9.4, 17.4, "h3", ["#E05206", "#FFFFFF", "#0DB02B"]),
    ("BFA", "bf", "Burkina Faso", -1.6, 12.3, "h2", ["#EF2B2D", "#009E49"]),
    ("NGA", "ng", "Nigeria", 8.0, 9.6, "v3", ["#008751", "#FFFFFF", "#008751"]),
    ("GHA", "gh", "Ghana", -1.2, 7.9, "h3", ["#CF0921", "#FCD20F", "#006B3F"]),
    ("CIV", "ci", "Côte d'Ivoire", -5.5, 7.6, "v3", ["#F77F00", "#FFFFFF", "#009E60"]),
    ("TGO", "tg", "Togo", 1.1, 8.6, "h3", ["#006A4E", "#FFCE00", "#D21034"]),
    ("BEN", "bj", "Benin", 2.3, 9.6, "v3", ["#008751", "#FCD116", "#E8112D"]),
    ("SYR", "sy", "Syria", 38.5, 35.0, "h3", ["#007A3D", "#FFFFFF", "#000000"]),
    ("IRQ", "iq", "Iraq", 43.7, 33.0, "h3", ["#CE1126", "#FFFFFF", "#000000"]),
    ("LBN", "lb", "Lebanon", 35.8, 33.9, "h3", ["#ED1C24", "#FFFFFF", "#ED1C24"]),
    ("JOR", "jo", "Jordan", 36.8, 31.2, "h3", ["#000000", "#FFFFFF", "#007A3D"]),
    ("ISR", "il", "Israel", 34.9, 31.4, "h3", ["#0038B8", "#FFFFFF", "#0038B8"]),
    ("PSE", "ps", "Palestine", 35.2, 31.9, "h3", ["#000000", "#FFFFFF", "#007A3D"]),
    ("ARE", "ae", "UAE", 54.0, 24.0, "h3", ["#00732F", "#FFFFFF", "#000000"]),
    ("QAT", "qa", "Qatar", 51.2, 25.3, "solid", ["#8A1538", "#FFFFFF"]),
    ("BHR", "bh", "Bahrain", 50.5, 26.0, "solid", ["#CE1126", "#FFFFFF"]),
    ("KWT", "kw", "Kuwait", 47.6, 29.3, "h3", ["#007A3D", "#FFFFFF", "#CE1126"]),
    ("OMN", "om", "Oman", 56.1, 20.6, "h3", ["#FFFFFF", "#DB161B", "#008000"]),
    ("IRN", "ir", "Iran", 53.7, 32.4, "h3", ["#239F40", "#FFFFFF", "#DA0000"]),
    ("TUR", "tr", "Turkey", 35.2, 39.0, "disc", ["#E30A17", "#FFFFFF"]),
    ("AZE", "az", "Azerbaijan", 47.6, 40.3, "h3", ["#00B5E2", "#EF3340", "#509E2F"]),
    ("ARM", "am", "Armenia", 44.9, 40.3, "h3", ["#D90012", "#0033A0", "#F2A800"]),
    ("GEO", "ge", "Georgia", 43.4, 42.1, "cross", ["#FFFFFF", "#FF0000", "#FF0000"]),
    ("AFG", "af", "Afghanistan", 66.0, 33.9, "v3", ["#000000", "#BF0000", "#009900"]),
    ("PAK", "pk", "Pakistan", 69.3, 30.0, "v3", ["#FFFFFF", "#01411C", "#01411C"]),
    ("IND", "in", "India", 79.0, 22.5, "h3", ["#FF9933", "#FFFFFF", "#138808"]),
    ("BGD", "bd", "Bangladesh", 90.3, 23.9, "disc", ["#006A4E", "#F42A41"]),
    ("NPL", "np", "Nepal", 84.1, 28.4, "solid", ["#DC143C", "#003893"]),
    ("MMR", "mm", "Myanmar", 96.2, 21.0, "h3", ["#FECB00", "#34B233", "#EA2839"]),
    ("CHN", "cn", "China", 104.0, 35.5, "canton", ["#DE2910", "#FFDE00"]),
    ("MNG", "mn", "Mongolia", 103.8, 46.9, "v3", ["#DA2032", "#0066B3", "#DA2032"]),
    ("KAZ", "kz", "Kazakhstan", 66.9, 48.0, "disc", ["#00AFCA", "#FEC50C"]),
    ("UZB", "uz", "Uzbekistan", 64.5, 41.4, "h3", ["#0099B5", "#FFFFFF", "#1EB53A"]),
    ("TKM", "tm", "Turkmenistan", 59.0, 39.0, "solid", ["#00843D", "#D22630"]),
    ("TJK", "tj", "Tajikistan", 71.2, 38.8, "h3", ["#CC0000", "#FFFFFF", "#006600"]),
    ("KGZ", "kg", "Kyrgyzstan", 74.7, 41.4, "disc", ["#E8112D", "#FFEF00"]),
    ("RUS", "ru", "Russia", 90.0, 61.5, "h3", ["#FFFFFF", "#0039A6", "#D52B1E"]),
    ("UKR", "ua", "Ukraine", 31.4, 49.0, "h2", ["#005BBB", "#FFD500"]),
    ("BLR", "by", "Belarus", 27.9, 53.7, "h2", ["#C8313E", "#4AA657"]),
    ("POL", "pl", "Poland", 19.4, 52.1, "h2", ["#FFFFFF", "#DC143C"]),
    ("ROU", "ro", "Romania", 24.9, 45.9, "v3", ["#002B7F", "#FCD116", "#CE1126"]),
    ("BGR", "bg", "Bulgaria", 25.4, 42.7, "h3", ["#FFFFFF", "#00966E", "#D62612"]),
    ("MKD", "mk", "North Macedonia", 21.7, 41.6, "disc", ["#D20000", "#FFE600"]),
    ("MNE", "me", "Montenegro", 19.3, 42.7, "solid", ["#C40308", "#D4AF37"]),
    ("SRB", "rs", "Serbia", 20.8, 44.0, "h3", ["#C6363C", "#0C4076", "#FFFFFF"]),
    ("BIH", "ba", "Bosnia & Herz.", 17.8, 44.1, "solid", ["#002395", "#FECB00"]),
    ("HRV", "hr", "Croatia", 16.0, 45.2, "h3", ["#FF0000", "#FFFFFF", "#171796"]),
    ("HUN", "hu", "Hungary", 19.4, 47.2, "h3", ["#CE2939", "#FFFFFF", "#477050"]),
    ("SVK", "sk", "Slovakia", 19.6, 48.7, "h3", ["#FFFFFF", "#0B4EA2", "#EE1C25"]),
    ("ITA", "it", "Italy", 12.6, 42.8, "v3", ["#009246", "#FFFFFF", "#CE2B37"]),
    ("ESP", "es", "Spain", -3.7, 40.3, "h3", ["#AA151B", "#F1BF00", "#AA151B"]),
    ("PRT", "pt", "Portugal", -8.2, 39.6, "v3", ["#006600", "#FF0000", "#FF0000"]),
    ("FRA", "fr", "France", 2.4, 46.6, "v3", ["#002395", "#FFFFFF", "#ED2939"]),
    ("DEU", "de", "Germany", 10.4, 51.1, "h3", ["#000000", "#DD0000", "#FFCE00"]),
    ("GBR", "gb", "United Kingdom", -2.5, 54.0, "cross", ["#012169", "#C8102E", "#FFFFFF"]),
    ("GRC", "gr", "Greece", 22.9, 39.1, "h3", ["#0D5EAF", "#FFFFFF", "#0D5EAF"]),
    ("LTU", "lt", "Lithuania", 23.9, 55.3, "h3", ["#FDB913", "#006A44", "#C1272D"]),
    ("LVA", "lv", "Latvia", 24.6, 56.9, "h3", ["#9E3039", "#FFFFFF", "#9E3039"]),
    ("EST", "ee", "Estonia", 25.0, 58.6, "h3", ["#0072CE", "#000000", "#FFFFFF"]),
]


def make_svg(pattern, colors):
    if pattern == "h3":
        body = f'<rect width="36" height="8" y="0" fill="{colors[0]}"/><rect width="36" height="8" y="8" fill="{colors[1]}"/><rect width="36" height="8" y="16" fill="{colors[2]}"/>'
    elif pattern == "v3":
        body = f'<rect width="12" height="24" x="0" fill="{colors[0]}"/><rect width="12" height="24" x="12" fill="{colors[1]}"/><rect width="12" height="24" x="24" fill="{colors[2]}"/>'
    elif pattern == "h2":
        body = f'<rect width="36" height="12" y="0" fill="{colors[0]}"/><rect width="36" height="12" y="12" fill="{colors[1]}"/>'
    elif pattern == "disc":
        body = f'<rect width="36" height="24" fill="{colors[0]}"/><circle cx="18" cy="12" r="5.5" fill="{colors[1]}"/>'
    elif pattern == "canton":
        body = f'<rect width="36" height="24" fill="{colors[0]}"/><circle cx="9" cy="7" r="3" fill="{colors[1]}"/>'
    elif pattern == "cross":
        body = f'<rect width="36" height="24" fill="{colors[0]}"/><rect x="15" width="6" height="24" fill="{colors[2]}"/><rect y="9" width="36" height="6" fill="{colors[2]}"/><rect x="16.5" width="3" height="24" fill="{colors[1]}"/><rect y="10.5" width="36" height="3" fill="{colors[1]}"/>'
    else:
        body = f'<rect width="36" height="24" fill="{colors[0]}"/><circle cx="18" cy="12" r="3.5" fill="{colors[1]}"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="36" height="24" viewBox="0 0 36 24">{body}<rect x="0.5" y="0.5" width="35" height="23" fill="none" stroke="#0B0F14" stroke-width="1"/></svg>'


def main():
    OUT_FLAGS.mkdir(parents=True, exist_ok=True)
    features = []
    created = 0
    for iso3, iso2, name, lon, lat, pat, cols in COUNTRIES:
        target = OUT_FLAGS / f"{iso2}.svg"
        if not target.exists():
            src = FALLBACK_FLAGS / f"{iso2}.svg"
            if src.exists():
                target.write_bytes(src.read_bytes())
            else:
                target.write_text(make_svg(pat, cols), encoding="utf-8")
                created += 1
        features.append({
            "type": "Feature",
            "properties": {
                "iso3": iso3,
                "iso2": iso2,
                "name": name,
                "flag_id": f"flag-{iso2}",
                "flag_url": f"/assets/flags/{iso2}.svg",
            },
            "geometry": {"type": "Point", "coordinates": [round(lon, 3), round(lat, 3)]},
        })
    fc = {"type": "FeatureCollection", "features": features}
    OUT_GEO.write_text(json.dumps(fc, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(features)} sovereign flag centroids ({created} new SVGs created) -> {OUT_GEO}")


if __name__ == "__main__":
    main()
