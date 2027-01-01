#!/usr/bin/env python3
"""
Deterministic Builder: Full Afro-Eurasia (148 Sovereign Countries) Flags
(assets/flags/<iso2>.svg + data/v1/geo/sovereign-flags-afro-eurasia.geojson)
for De Jure (Sovereign) map overlay.
Generates clean, lightweight 36x24 SVG flags for any country not already in assets/flags/.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
FALLBACK_FLAGS = ROOT.parent / "Red Sea Intelligence Website/assets/flags"
OUT_FLAGS = ROOT / "assets/flags"
OUT_GEO = ROOT / "data/v1/geo/sovereign-flags-afro-eurasia.geojson"

# (iso3, iso2, name, lon, lat, pattern, colors)
# Patterns:
#   h3: 3 horizontal stripes
#   v3: 3 vertical stripes
#   h2: 2 horizontal bands
#   v2: 2 vertical bands
#   h5: 5 horizontal stripes (top, upper-mid, center, lower-mid, bottom)
#   disc: solid field + centered disc
#   canton: solid field + top-left canton emblem/block
#   cross: centered cross (bg, inner_cross, outer_cross)
#   nordic: Nordic off-center cross (bg, inner_cross, outer_cross)
#   diag: diagonal band (top_left, bottom_right, band)
#   chevron: hoist triangle + 2/3 horizontal bands (triangle, top, bottom[, mid])
#   solid: solid field + centered emblem
COUNTRIES = [
    # --- AFRICA (54 sovereign states) ---
    ("ERI", "er", "Eritrea", 39.0, 15.3, "h3", ["#12AD2B", "#EA0437", "#4189DD"]),
    ("ETH", "et", "Ethiopia", 39.6, 8.6, "h3", ["#078930", "#FCDD09", "#DA121A"]),
    ("SDN", "sd", "Sudan", 30.2, 15.8, "h3", ["#D21034", "#FFFFFF", "#000000"]),
    ("EGY", "eg", "Egypt", 30.8, 26.8, "h3", ["#CE1126", "#FFFFFF", "#000000"]),
    ("DJI", "dj", "Djibouti", 42.6, 11.8, "h2", ["#6AB2E7", "#12AD2B"]),
    ("SOM", "so", "Somalia", 45.8, 5.2, "disc", ["#4189DD", "#FFFFFF"]),
    ("SSD", "ss", "South Sudan", 30.2, 7.3, "h3", ["#000000", "#DA121A", "#078930"]),
    ("KEN", "ke", "Kenya", 37.9, 0.5, "h3", ["#000000", "#BB0000", "#006600"]),
    ("UGA", "ug", "Uganda", 32.3, 1.4, "h3", ["#000000", "#FCDC04", "#D90000"]),
    ("COD", "cd", "DR Congo", 23.6, -2.9, "solid", ["#007FFF", "#F7D618"]),
    ("COG", "cg", "Republic of the Congo", 15.2, -0.8, "diag", ["#009543", "#DC241F", "#FBDE4A"]),
    ("RWA", "rw", "Rwanda", 29.9, -2.0, "h3", ["#00A1DE", "#FAD201", "#20603D"]),
    ("BDI", "bi", "Burundi", 29.9, -3.4, "cross", ["#CE1126", "#1EB53A", "#FFFFFF"]),
    ("TZA", "tz", "Tanzania", 34.9, -6.3, "diag", ["#1EB53A", "#00A3DD", "#000000"]),
    ("TCD", "td", "Chad", 18.7, 15.4, "v3", ["#002664", "#FECB00", "#C60C30"]),
    ("CAF", "cf", "CAR", 20.9, 6.6, "h3", ["#003082", "#FFFFFF", "#289728"]),
    ("CMR", "cm", "Cameroon", 12.4, 5.7, "v3", ["#007A5E", "#CE1126", "#FCD116"]),
    ("GAB", "ga", "Gabon", 11.8, -0.6, "h3", ["#009E60", "#FCD116", "#3A75C4"]),
    ("GNQ", "gq", "Equatorial Guinea", 10.3, 1.6, "chevron", ["#0073CE", "#3E9A00", "#E32118", "#FFFFFF"]),
    ("STP", "st", "São Tomé & Príncipe", 6.6, 0.2, "chevron", ["#D21034", "#12AD2B", "#12AD2B", "#FFCE00"]),
    ("LBY", "ly", "Libya", 17.2, 27.0, "h3", ["#E70013", "#000000", "#239E46"]),
    ("DZA", "dz", "Algeria", 2.6, 28.0, "v2", ["#006233", "#FFFFFF"]),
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
    ("SEN", "sn", "Senegal", -14.5, 14.5, "v3", ["#00853F", "#FDEF42", "#E31B23"]),
    ("GMB", "gm", "Gambia", -15.4, 13.4, "h3", ["#CE1126", "#0C1C8C", "#3A7728"]),
    ("GNB", "gw", "Guinea-Bissau", -15.0, 12.0, "v2", ["#CE1126", "#FCD116"]),
    ("GIN", "gn", "Guinea", -10.8, 10.4, "v3", ["#CE1126", "#FCD116", "#009460"]),
    ("SLE", "sl", "Sierra Leone", -11.8, 8.5, "h3", ["#1EB53A", "#FFFFFF", "#0072C6"]),
    ("LBR", "lr", "Liberia", -9.4, 6.4, "canton", ["#BF0A30", "#002868"]),
    ("CPV", "cv", "Cabo Verde", -23.6, 15.1, "h3", ["#003893", "#CF2027", "#003893"]),
    ("AGO", "ao", "Angola", 17.5, -12.3, "h2", ["#CC092F", "#000000"]),
    ("ZMB", "zm", "Zambia", 27.8, -13.5, "solid", ["#198A00", "#EF7D00"]),
    ("ZWE", "zw", "Zimbabwe", 29.9, -19.0, "chevron", ["#FFFFFF", "#006400", "#006400", "#FFD200"]),
    ("MWI", "mw", "Malawi", 34.0, -13.5, "h3", ["#000000", "#CE1126", "#339E35"]),
    ("MOZ", "mz", "Mozambique", 35.5, -18.3, "chevron", ["#D21034", "#007168", "#FCE100", "#000000"]),
    ("NAM", "na", "Namibia", 17.2, -22.1, "diag", ["#003580", "#009543", "#D21034"]),
    ("BWA", "bw", "Botswana", 23.8, -22.2, "h5", ["#75AADB", "#FFFFFF", "#000000", "#FFFFFF", "#75AADB"]),
    ("ZAF", "za", "South Africa", 24.0, -29.0, "chevron", ["#000000", "#E03C31", "#001489", "#007749"]),
    ("LSO", "ls", "Lesotho", 28.2, -29.6, "h3", ["#00209F", "#FFFFFF", "#009543"]),
    ("SWZ", "sz", "Eswatini", 31.5, -26.5, "h5", ["#3E5EB9", "#FFD900", "#B10C0C", "#FFD900", "#3E5EB9"]),
    ("MDG", "mg", "Madagascar", 46.7, -19.3, "v2", ["#FFFFFF", "#FC3D32"]),
    ("COM", "km", "Comoros", 43.3, -11.7, "chevron", ["#3D8E33", "#FFC61E", "#3A75C4", "#CE1126"]),
    ("MUS", "mu", "Mauritius", 57.6, -20.3, "h3", ["#EA2839", "#1A206D", "#00A551"]),
    ("SYC", "sc", "Seychelles", 55.5, -4.7, "diag", ["#003F87", "#007A3D", "#D62828"]),

    # --- ASIA (49 sovereign states / entities) ---
    ("YEM", "ye", "Yemen", 47.6, 15.6, "h3", ["#CE1126", "#FFFFFF", "#000000"]),
    ("SAU", "sa", "Saudi Arabia", 44.5, 24.0, "solid", ["#006C35", "#FFFFFF"]),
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
    ("CYP", "cy", "Cyprus", 33.2, 35.0, "disc", ["#FFFFFF", "#D57800"]),
    ("AZE", "az", "Azerbaijan", 47.6, 40.3, "h3", ["#00B5E2", "#EF3340", "#509E2F"]),
    ("ARM", "am", "Armenia", 44.9, 40.3, "h3", ["#D90012", "#0033A0", "#F2A800"]),
    ("GEO", "ge", "Georgia", 43.4, 42.1, "cross", ["#FFFFFF", "#FF0000", "#FF0000"]),
    ("AFG", "af", "Afghanistan", 66.0, 33.9, "v3", ["#000000", "#BF0000", "#009900"]),
    ("PAK", "pk", "Pakistan", 69.3, 30.0, "v3", ["#FFFFFF", "#01411C", "#01411C"]),
    ("IND", "in", "India", 79.0, 22.5, "h3", ["#FF9933", "#FFFFFF", "#138808"]),
    ("BGD", "bd", "Bangladesh", 90.3, 23.9, "disc", ["#006A4E", "#F42A41"]),
    ("NPL", "np", "Nepal", 84.1, 28.4, "solid", ["#DC143C", "#003893"]),
    ("BTN", "bt", "Bhutan", 90.4, 27.4, "diag", ["#FFD520", "#FF4E12", "#FFFFFF"]),
    ("LKA", "lk", "Sri Lanka", 80.7, 7.6, "solid", ["#8D153A", "#FFBE29"]),
    ("MDV", "mv", "Maldives", 73.2, 3.2, "disc", ["#D21034", "#007E3A"]),
    ("MMR", "mm", "Myanmar", 96.2, 21.0, "h3", ["#FECB00", "#34B233", "#EA2839"]),
    ("THA", "th", "Thailand", 101.0, 15.1, "h5", ["#A51931", "#F4F5F8", "#2D2A4A", "#F4F5F8", "#A51931"]),
    ("LAO", "la", "Laos", 102.6, 18.5, "disc", ["#002868", "#FFFFFF"]),
    ("KHM", "kh", "Cambodia", 104.9, 12.7, "h3", ["#032EA1", "#E00025", "#032EA1"]),
    ("VNM", "vn", "Vietnam", 106.3, 16.6, "disc", ["#DA251D", "#FFFF00"]),
    ("MYS", "my", "Malaysia", 102.0, 4.2, "canton", ["#CC0001", "#010066"]),
    ("SGP", "sg", "Singapore", 103.8, 1.35, "h2", ["#EF3340", "#FFFFFF"]),
    ("BRN", "bn", "Brunei", 114.7, 4.5, "diag", ["#F7E017", "#F7E017", "#000000"]),
    ("IDN", "id", "Indonesia", 117.3, -2.5, "h2", ["#CE1126", "#FFFFFF"]),
    ("PHL", "ph", "Philippines", 122.9, 11.8, "chevron", ["#FFFFFF", "#0038A8", "#CE1126"]),
    ("TLS", "tl", "Timor-Leste", 125.9, -8.8, "chevron", ["#000000", "#DC241F", "#DC241F"]),
    ("CHN", "cn", "China", 104.0, 35.5, "canton", ["#DE2910", "#FFDE00"]),
    ("TWN", "tw", "Taiwan", 121.0, 23.7, "canton", ["#FE0000", "#000095"]),
    ("MNG", "mn", "Mongolia", 103.8, 46.9, "v3", ["#DA2032", "#0066B3", "#DA2032"]),
    ("JPN", "jp", "Japan", 138.2, 36.2, "disc", ["#FFFFFF", "#BC002D"]),
    ("KOR", "kr", "South Korea", 127.8, 36.5, "disc", ["#FFFFFF", "#CD2E3A"]),
    ("PRK", "kp", "North Korea", 127.2, 40.1, "h3", ["#024FA2", "#ED1C27", "#024FA2"]),
    ("KAZ", "kz", "Kazakhstan", 66.9, 48.0, "disc", ["#00AFCA", "#FEC50C"]),
    ("UZB", "uz", "Uzbekistan", 64.5, 41.4, "h3", ["#0099B5", "#FFFFFF", "#1EB53A"]),
    ("TKM", "tm", "Turkmenistan", 59.0, 39.0, "solid", ["#00843D", "#D22630"]),
    ("TJK", "tj", "Tajikistan", 71.2, 38.8, "h3", ["#CC0000", "#FFFFFF", "#006600"]),
    ("KGZ", "kg", "Kyrgyzstan", 74.7, 41.4, "disc", ["#E8112D", "#FFEF00"]),

    # --- EUROPE (45 sovereign states / entities) ---
    ("RUS", "ru", "Russia", 90.0, 61.5, "h3", ["#FFFFFF", "#0039A6", "#D52B1E"]),
    ("UKR", "ua", "Ukraine", 31.4, 49.0, "h2", ["#005BBB", "#FFD500"]),
    ("BLR", "by", "Belarus", 27.9, 53.7, "h2", ["#C8313E", "#4AA657"]),
    ("POL", "pl", "Poland", 19.4, 52.1, "h2", ["#FFFFFF", "#DC143C"]),
    ("DEU", "de", "Germany", 10.4, 51.1, "h3", ["#000000", "#DD0000", "#FFCE00"]),
    ("FRA", "fr", "France", 2.4, 46.6, "v3", ["#002395", "#FFFFFF", "#ED2939"]),
    ("GBR", "gb", "United Kingdom", -2.5, 54.0, "cross", ["#012169", "#C8102E", "#FFFFFF"]),
    ("IRL", "ie", "Ireland", -8.1, 53.2, "v3", ["#169B62", "#FFFFFF", "#FF883E"]),
    ("ESP", "es", "Spain", -3.7, 40.3, "h3", ["#AA151B", "#F1BF00", "#AA151B"]),
    ("PRT", "pt", "Portugal", -8.2, 39.6, "v3", ["#006600", "#FF0000", "#FF0000"]),
    ("ITA", "it", "Italy", 12.6, 42.8, "v3", ["#009246", "#FFFFFF", "#CE2B37"]),
    ("CHE", "ch", "Switzerland", 8.2, 46.8, "cross", ["#FF0000", "#FFFFFF", "#FFFFFF"]),
    ("AUT", "at", "Austria", 14.1, 47.6, "h3", ["#ED2939", "#FFFFFF", "#ED2939"]),
    ("NLD", "nl", "Netherlands", 5.3, 52.2, "h3", ["#AE1C28", "#FFFFFF", "#21468B"]),
    ("BEL", "be", "Belgium", 4.6, 50.6, "v3", ["#000000", "#FAE042", "#ED2939"]),
    ("LUX", "lu", "Luxembourg", 6.1, 49.8, "h3", ["#EA141D", "#FFFFFF", "#51ADDA"]),
    ("DNK", "dk", "Denmark", 9.5, 56.0, "nordic", ["#C8102E", "#FFFFFF", "#FFFFFF"]),
    ("NOR", "no", "Norway", 8.5, 61.5, "nordic", ["#BA0C2F", "#00205B", "#FFFFFF"]),
    ("SWE", "se", "Sweden", 15.5, 62.0, "nordic", ["#006AA7", "#FECC02", "#FECC02"]),
    ("FIN", "fi", "Finland", 26.0, 64.0, "nordic", ["#FFFFFF", "#003580", "#003580"]),
    ("ISL", "is", "Iceland", -18.5, 65.0, "nordic", ["#02529C", "#DC1E35", "#FFFFFF"]),
    ("EST", "ee", "Estonia", 25.0, 58.6, "h3", ["#0072CE", "#000000", "#FFFFFF"]),
    ("LVA", "lv", "Latvia", 24.6, 56.9, "h3", ["#9E3039", "#FFFFFF", "#9E3039"]),
    ("LTU", "lt", "Lithuania", 23.9, 55.3, "h3", ["#FDB913", "#006A44", "#C1272D"]),
    ("CZE", "cz", "Czechia", 15.3, 49.8, "chevron", ["#11457E", "#FFFFFF", "#D7141A"]),
    ("SVK", "sk", "Slovakia", 19.6, 48.7, "h3", ["#FFFFFF", "#0B4EA2", "#EE1C25"]),
    ("HUN", "hu", "Hungary", 19.4, 47.2, "h3", ["#CE2939", "#FFFFFF", "#477050"]),
    ("ROU", "ro", "Romania", 24.9, 45.9, "v3", ["#002B7F", "#FCD116", "#CE1126"]),
    ("BGR", "bg", "Bulgaria", 25.4, 42.7, "h3", ["#FFFFFF", "#00966E", "#D62612"]),
    ("GRC", "gr", "Greece", 22.9, 39.1, "h3", ["#0D5EAF", "#FFFFFF", "#0D5EAF"]),
    ("HRV", "hr", "Croatia", 16.0, 45.2, "h3", ["#FF0000", "#FFFFFF", "#171796"]),
    ("SVN", "si", "Slovenia", 14.8, 46.1, "h3", ["#FFFFFF", "#005DA4", "#ED1C24"]),
    ("BIH", "ba", "Bosnia & Herz.", 17.8, 44.1, "solid", ["#002395", "#FECB00"]),
    ("SRB", "rs", "Serbia", 20.8, 44.0, "h3", ["#C6363C", "#0C4076", "#FFFFFF"]),
    ("MNE", "me", "Montenegro", 19.3, 42.7, "solid", ["#C40308", "#D4AF37"]),
    ("MKD", "mk", "North Macedonia", 21.7, 41.6, "disc", ["#D20000", "#FFE600"]),
    ("ALB", "al", "Albania", 20.0, 41.1, "disc", ["#E41E20", "#000000"]),
    ("KOS", "xk", "Kosovo", 20.9, 42.6, "disc", ["#244AA5", "#D0A650"]),
    ("MDA", "md", "Moldova", 28.5, 47.2, "v3", ["#0046AE", "#FFD200", "#CC092F"]),
    ("MLT", "mt", "Malta", 14.4, 35.9, "v2", ["#FFFFFF", "#CF142B"]),
    ("AND", "ad", "Andorra", 1.5, 42.5, "v3", ["#10069F", "#FEDD00", "#D50032"]),
    ("MCO", "mc", "Monaco", 7.4, 43.73, "h2", ["#CE1126", "#FFFFFF"]),
    ("SMR", "sm", "San Marino", 12.46, 43.94, "h2", ["#FFFFFF", "#5EB6E4"]),
    ("LIE", "li", "Liechtenstein", 9.55, 47.16, "h2", ["#002B7F", "#CE1126"]),
    ("VAT", "va", "Vatican City", 12.45, 41.9, "v2", ["#FFE000", "#FFFFFF"]),
]


def make_svg(pattern, colors):
    if pattern == "h3":
        body = (
            f'<rect width="36" height="8" y="0" fill="{colors[0]}"/>'
            f'<rect width="36" height="8" y="8" fill="{colors[1]}"/>'
            f'<rect width="36" height="8" y="16" fill="{colors[2]}"/>'
        )
    elif pattern == "v3":
        body = (
            f'<rect width="12" height="24" x="0" fill="{colors[0]}"/>'
            f'<rect width="12" height="24" x="12" fill="{colors[1]}"/>'
            f'<rect width="12" height="24" x="24" fill="{colors[2]}"/>'
        )
    elif pattern == "h2":
        body = (
            f'<rect width="36" height="12" y="0" fill="{colors[0]}"/>'
            f'<rect width="36" height="12" y="12" fill="{colors[1]}"/>'
        )
    elif pattern == "v2":
        body = (
            f'<rect width="18" height="24" x="0" fill="{colors[0]}"/>'
            f'<rect width="18" height="24" x="18" fill="{colors[1]}"/>'
        )
    elif pattern == "h5":
        body = (
            f'<rect width="36" height="4" y="0" fill="{colors[0]}"/>'
            f'<rect width="36" height="3" y="4" fill="{colors[1]}"/>'
            f'<rect width="36" height="10" y="7" fill="{colors[2]}"/>'
            f'<rect width="36" height="3" y="17" fill="{colors[3]}"/>'
            f'<rect width="36" height="4" y="20" fill="{colors[4]}"/>'
        )
    elif pattern == "disc":
        body = f'<rect width="36" height="24" fill="{colors[0]}"/><circle cx="18" cy="12" r="5.5" fill="{colors[1]}"/>'
    elif pattern == "canton":
        body = f'<rect width="36" height="24" fill="{colors[0]}"/><rect width="16" height="12" x="0" y="0" fill="{colors[1]}"/>'
    elif pattern == "cross":
        body = (
            f'<rect width="36" height="24" fill="{colors[0]}"/>'
            f'<rect x="15" width="6" height="24" fill="{colors[2]}"/>'
            f'<rect y="9" width="36" height="6" fill="{colors[2]}"/>'
            f'<rect x="16.5" width="3" height="24" fill="{colors[1]}"/>'
            f'<rect y="10.5" width="36" height="3" fill="{colors[1]}"/>'
        )
    elif pattern == "nordic":
        body = (
            f'<rect width="36" height="24" fill="{colors[0]}"/>'
            f'<rect x="10" width="6" height="24" fill="{colors[2]}"/>'
            f'<rect y="9" width="36" height="6" fill="{colors[2]}"/>'
            f'<rect x="11.5" width="3" height="24" fill="{colors[1]}"/>'
            f'<rect y="10.5" width="36" height="3" fill="{colors[1]}"/>'
        )
    elif pattern == "diag":
        body = (
            f'<rect width="36" height="24" fill="{colors[0]}"/>'
            f'<polygon points="36,0 36,24 0,24" fill="{colors[1]}"/>'
            f'<line x1="0" y1="24" x2="36" y2="0" stroke="{colors[2]}" stroke-width="5"/>'
        )
    elif pattern == "chevron":
        if len(colors) >= 4:
            bands = (
                f'<rect width="36" height="8" y="0" fill="{colors[1]}"/>'
                f'<rect width="36" height="8" y="8" fill="{colors[3]}"/>'
                f'<rect width="36" height="8" y="16" fill="{colors[2]}"/>'
            )
        else:
            bands = (
                f'<rect width="36" height="12" y="0" fill="{colors[1]}"/>'
                f'<rect width="36" height="12" y="12" fill="{colors[2]}"/>'
            )
        body = f'{bands}<polygon points="0,0 15,12 0,24" fill="{colors[0]}"/>'
    else:
        body = f'<rect width="36" height="24" fill="{colors[0]}"/><circle cx="18" cy="12" r="3.5" fill="{colors[1]}"/>'
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="36" height="24" viewBox="0 0 36 24">'
        f'{body}<rect x="0.5" y="0.5" width="35" height="23" fill="none" stroke="#0B0F14" stroke-width="1"/></svg>'
    )


def main():
    OUT_FLAGS.mkdir(parents=True, exist_ok=True)
    seen_iso3 = set()
    seen_iso2 = set()
    features = []
    created = 0
    for iso3, iso2, name, lon, lat, pat, cols in COUNTRIES:
        assert iso3 not in seen_iso3, f"Duplicate ISO3: {iso3}"
        assert iso2 not in seen_iso2, f"Duplicate ISO2: {iso2}"
        seen_iso3.add(iso3)
        seen_iso2.add(iso2)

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
    size_kb = OUT_GEO.stat().st_size / 1024.0
    print(f"Wrote {len(features)} sovereign flag centroids ({created} new SVGs created, {size_kb:.1f} KB) -> {OUT_GEO}")


if __name__ == "__main__":
    main()
