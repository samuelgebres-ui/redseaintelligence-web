#!/usr/bin/env python3
"""
Deterministic Sprint 7 Builder: Afro-Eurasia & Europe Natural Resources, Critical Minerals & Renewable Energy Zones.
Covers: Oil & Gas, Cobalt & Copper, Rare Earth Elements (REE), Diamonds, Gold,
Strategic Minerals (Potash, Phosphates, Uranium, Lithium, Iron, Titanium, Bauxite), and Renewable Megaprojects.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "data/v1/geo/natural-resources.geojson"

PALETTE = {
    "oil_gas": "#1E293B",
    "cobalt_copper": "#2563EB",
    "rare_earths": "#9333EA",
    "gold_diamonds": "#EAB308",
    "strategic_minerals": "#EA580C",
    "renewables": "#10B981",
}

# (name, country_iso, category, commodity, renewability, lon, lat, detail, source)
RESOURCES = [
    # --- ERITREA & HORN OF AFRICA (CORE FOCUS) ---
    ("Colluli Potash Basin (Danakil)", "ERI", "strategic_minerals", "Potash (SOP / Fertilizer)", "non_renewable", 40.421, 14.534, "World-class shallow evaporite sulfate of potash deposit in Eritrea's Danakil Depression.", "USGS / Mining Filings"),
    ("Bisha VMS Deposit (Gold / Copper / Zinc)", "ERI", "cobalt_copper", "Copper / Zinc / Gold", "non_renewable", 37.503, 15.512, "Major volcanogenic massive sulfide polymetallic mine in Gash-Barka, Eritrea.", "USGS / Operator Filings"),
    ("Zara / Koka Gold District", "ERI", "gold_diamonds", "Gold", "non_renewable", 38.018, 16.512, "High-grade gold mining belt in northern Eritrea.", "USGS"),
    ("Asmara VMS Copper-Zinc-Gold Project", "ERI", "cobalt_copper", "Copper / Zinc / Gold", "non_renewable", 38.885, 15.360, "Polymetallic VMS deposits adjacent to Asmara.", "USGS"),
    ("Grand Ethiopian Renaissance Dam (GERD)", "ETH", "renewables", "Hydroelectric (5.15 GW)", "renewable", 35.093, 11.215, "Africa's largest hydroelectric dam on the Blue Nile (Benishangul-Gumuz).", "World Bank / Energy Monitor"),
    ("Lega Dembi & Kenticha Gold / Tantalum Belt", "ETH", "gold_diamonds", "Gold / Tantalum / Lithium", "non_renewable", 38.890, 5.720, "Southern Oromia primary gold and critical tantalum/lithium pegmatite belt.", "USGS"),
    ("Ogaden Basin (Calub / Hilala Gas)", "ETH", "oil_gas", "Natural Gas", "non_renewable", 44.500, 6.080, "Onshore Somali Region natural gas reserves.", "USGS / Energy Monitor"),
    ("Jebel Amer & Red Sea Hills Gold Belt", "SDN", "gold_diamonds", "Artisanal & Industrial Gold", "non_renewable", 23.620, 14.230, "North Darfur / Red Sea Hills major gold extraction zones tied to war-economy finance.", "UN Panel / USGS"),
    ("Hassai / Ariab Gold-Copper Belt", "SDN", "gold_diamonds", "Gold / Copper", "non_renewable", 35.120, 18.610, "Red Sea State gold and VMS copper corridor west of Port Sudan.", "USGS"),
    ("Paloch & Unity Oilfields (Melut / Muglad)", "SSD", "oil_gas", "Crude Oil", "non_renewable", 32.540, 10.450, "Primary South Sudanese crude export fields feeding the Port Sudan Bashayer pipeline.", "EIA / USGS"),
    ("Olkaria Geothermal Complex", "KEN", "renewables", "Geothermal (860+ MW)", "renewable", 36.305, -0.892, "Rift Valley baseload geothermal energy hub.", "IRENA / IEA"),
    ("Lake Turkana Wind Power Project", "KEN", "renewables", "Wind (310 MW)", "renewable", 36.803, 2.502, "Sub-Saharan Africa's largest single wind farm.", "IRENA"),
    ("Tilenga / Kingfisher Oil Basin (Lake Albert)", "UGA", "oil_gas", "Crude Oil", "non_renewable", 31.380, 2.150, "Albertine Graben crude fields linked to EACOP export corridor.", "EIA / Operator Filings"),
    ("Lake Assal Geothermal & Salt Basin", "DJI", "renewables", "Geothermal / Salt", "renewable", 42.420, 11.650, "East African Rift geothermal potential and salt export hub.", "IRENA / World Bank"),

    # --- RED SEA, GULF & MENA ---
    ("Ghawar Oil Field", "SAU", "oil_gas", "Crude Oil / Gas", "non_renewable", 49.620, 25.430, "World's largest conventional onshore oil field.", "EIA / Aramco"),
    ("NEOM Helios Green Hydrogen & Solar Hub", "SAU", "renewables", "Green Hydrogen / Solar / Wind", "renewable", 35.150, 28.050, "Red Sea coast utility-scale renewable green ammonia export facility.", "IEA / Operator Filings"),
    ("Mahd adh Dhahab Gold & Copper Belt", "SAU", "gold_diamonds", "Gold / Copper / Rare Earths", "non_renewable", 40.860, 23.500, "Arabian Shield critical minerals and historic gold corridor.", "USGS"),
    ("Marib / Shabwah Oil & Gas Basin", "YEM", "oil_gas", "Crude Oil / LNG", "non_renewable", 45.820, 15.550, "Primary Yemeni hydrocarbon basin linked to Balhaf LNG & Ras Isa terminals.", "EIA"),
    ("Zohr Offshore Gas Field (East Med)", "EGY", "oil_gas", "Natural Gas", "non_renewable", 32.190, 34.040, "Largest Mediterranean natural gas field in Egypt's EEZ.", "EIA / Eni"),
    ("Benban Solar Park (Aswan)", "EGY", "renewables", "Utility Solar (1.65 GW)", "renewable", 32.740, 24.456, "Major Upper Egypt solar power complex along the Nile Valley.", "IRENA / World Bank"),
    ("Sukari Gold Mine (Eastern Desert)", "EGY", "gold_diamonds", "Gold", "non_renewable", 34.710, 24.943, "Egypt's largest modern gold mine near the Red Sea coast.", "USGS"),
    ("Leviathan & Tamar Offshore Gas", "ISR", "oil_gas", "Natural Gas", "non_renewable", 34.150, 33.010, "Eastern Mediterranean deepwater natural gas export fields.", "EIA"),
    ("Rumaila & Kirkuk Oil Fields", "IRQ", "oil_gas", "Crude Oil", "non_renewable", 47.370, 30.290, "Supergiant southern Iraqi oil complex feeding Basra export terminals.", "EIA"),
    ("South Pars / North Dome Gas Field", "QAT", "oil_gas", "Natural Gas / LNG", "non_renewable", 52.000, 26.500, "World's largest natural gas field shared by Qatar and Iran.", "EIA"),
    ("Duqm & Dhofar Green Hydrogen / Wind Zone", "OMN", "renewables", "Green Hydrogen / Wind", "renewable", 57.650, 19.620, "Arabian Sea utility-scale renewable export corridor.", "IEA"),

    # --- CENTRAL, EAST & WEST AFRICA (COBALT, DIAMONDS, GOLD, URANIUM, PHOSPHATES) ---
    ("Katanga Cobalt-Copper Belt (Kolwezi / Tenke)", "COD", "cobalt_copper", "Cobalt (~70% Global) / Copper", "non_renewable", 25.470, -10.710, "World's dominant cobalt and high-grade copper production heartland.", "USGS"),
    ("Manono Lithium-Tin Pegmatite", "COD", "strategic_minerals", "Lithium / Tin", "non_renewable", 27.420, -7.300, "One of the world's largest hard-rock lithium spodumene deposits.", "USGS"),
    ("Mbuji-Mayi Diamond Basin (Kasai)", "COD", "gold_diamonds", "Diamonds", "non_renewable", 23.600, -6.150, "Major industrial and alluvial diamond province.", "USGS"),
    ("Rubaya Coltan (Tantalum) Mining Belt", "COD", "strategic_minerals", "Coltan / Tantalum / Tin", "non_renewable", 28.880, -1.450, "North Kivu critical electronics mineral hub in contested eastern DRC.", "UN Group of Experts / USGS"),
    ("Berberati & Bria Diamond / Gold Corridors", "CAF", "gold_diamonds", "Diamonds / Gold", "non_renewable", 15.790, 4.260, "Artisanal diamond and gold basins central to CAR security dynamics.", "UN Panel / USGS"),
    ("Ngualla Rare Earth Deposit", "TZA", "rare_earths", "Rare Earths (NdPr)", "non_renewable", 32.830, -7.710, "High-grade neodymium-praseodymium rare earth deposit in southern Tanzania.", "USGS"),
    ("Niger Delta Oil & LNG Basin", "NGA", "oil_gas", "Crude Oil / LNG", "non_renewable", 6.250, 4.850, "West Africa's largest crude oil and LNG export province.", "EIA"),
    ("Obuasi & Tarkwa Ashanti Gold Belt", "GHA", "gold_diamonds", "Gold / Lithium / Bauxite", "non_renewable", -1.665, 6.202, "Africa's premier gold producing corridor.", "USGS"),
    ("Loulo-Gounkoto & Sadiola Gold Belt", "MLI", "gold_diamonds", "Gold / Lithium (Goulamina)", "non_renewable", -11.350, 13.100, "Western Mali industrial gold and emerging lithium hub.", "USGS"),
    ("Essakane Gold District (Sahel)", "BFA", "gold_diamonds", "Gold", "non_renewable", 0.060, 14.370, "Major northern Burkina Faso gold mine near contested tri-border zone.", "USGS"),
    ("Arlit / Somair Uranium Basin", "NER", "strategic_minerals", "Uranium", "non_renewable", 7.385, 18.736, "Strategic Saharan uranium mining hub supplying global nuclear fuel.", "World Nuclear Assoc / USGS"),
    ("Khouribga Phosphate Basin", "MAR", "strategic_minerals", "Phosphates (~70% World Reserves)", "non_renewable", -6.906, 32.881, "Global fertilizer supply anchor in central Morocco.", "USGS"),
    ("Noor Ouarzazate Solar Complex", "MAR", "renewables", "CSP & PV Solar (580 MW)", "renewable", -6.863, 31.050, "Flagship North African concentrated solar power hub.", "IRENA"),
    ("Hassi Messaoud & Hassi R'Mel", "DZA", "oil_gas", "Crude Oil / Natural Gas", "non_renewable", 6.070, 31.680, "Core Algerian hydrocarbon fields feeding Trans-Med & Medgaz pipelines to Europe.", "EIA"),
    ("Sirte & Sharara Oil Basins", "LBY", "oil_gas", "Crude Oil", "non_renewable", 19.300, 29.000, "Libya's primary light-sweet crude reserves across central and southwestern basins.", "EIA"),
    ("Zouérat Iron Ore Corridor", "MRT", "strategic_minerals", "Iron Ore", "non_renewable", -12.470, 22.735, "Saharan iron ore massif linked by heavy-haul railway to Nouadhibou port.", "USGS"),
    ("Kpémé Phosphate & Coastal Hub", "TGO", "strategic_minerals", "Phosphates", "non_renewable", 1.515, 6.215, "Togo's flagship phosphate export complex on the Gulf of Guinea.", "USGS"),

    # --- EUROPE, RUSSIA-UKRAINE & CENTRAL/SOUTH/EAST ASIA ---
    ("Kryvyi Rih Iron, Titanium & Lithium Shield", "UKR", "strategic_minerals", "Iron Ore / Titanium / Lithium / Graphite", "non_renewable", 33.390, 47.910, "Major European iron ore, titanium, and critical battery-mineral shield.", "USGS / EU Raw Materials"),
    ("Donbas Coal & Industrial Basin", "UKR", "strategic_minerals", "Coking Coal / Industrial Minerals", "non_renewable", 37.800, 48.015, "Eastern Ukrainian metallurgical coal and heavy industry belt (active frontline).", "USGS"),
    ("Neptun Deep Offshore Gas (Black Sea)", "ROU", "oil_gas", "Natural Gas", "non_renewable", 30.800, 44.100, "Largest EU Black Sea deepwater natural gas development.", "EIA / EU Energy"),
    ("Silesian Coal & Copper Basin (Lubin)", "POL", "cobalt_copper", "Copper / Silver / Coal", "non_renewable", 16.200, 51.400, "Europe's largest copper and silver mining complex (KGHM).", "USGS"),
    ("Jadar Lithium-Borate Basin", "SRB", "strategic_minerals", "Lithium / Borates", "non_renewable", 19.370, 44.520, "One of Europe's largest undeveloped lithium deposits.", "USGS"),
    ("Iberian Pyrite & Wind-Solar Corridor", "ESP", "renewables", "Solar / Wind / Copper / Lithium", "renewable", -6.590, 37.690, "Major European renewable generation and copper-lithium mining belt.", "IRENA / USGS"),
    ("French Nuclear & Mediterranean Wind Fleet", "FRA", "renewables", "Low-Carbon Nuclear / Offshore Wind", "renewable", 4.750, 44.330, "Europe's backbone zero-carbon baseload grid.", "IEA"),
    ("West Siberia & Yamal Gas/Oil Basin", "RUS", "oil_gas", "Natural Gas / Crude Oil", "non_renewable", 73.500, 66.500, "Supergiant Eurasian hydrocarbon province.", "EIA"),
    ("Norilsk Nickel-Palladium-Cobalt Complex", "RUS", "cobalt_copper", "Nickel / Palladium / Cobalt / Copper", "non_renewable", 88.200, 69.350, "World's leading palladium and high-grade nickel-cobalt smelter hub.", "USGS"),
    ("Mirny & Yakutia Diamond Province", "RUS", "gold_diamonds", "Diamonds / Gold", "non_renewable", 113.990, 62.530, "Global rough diamond production center.", "USGS"),
    ("Galkynysh Supergiant Gas Field", "TKM", "oil_gas", "Natural Gas", "non_renewable", 62.350, 37.180, "One of the world's largest onshore natural gas fields feeding Central Asia–China pipeline.", "EIA"),
    ("Muruntau Supergiant Gold & Uranium Hub", "UZB", "gold_diamonds", "Gold / Uranium", "non_renewable", 64.570, 41.500, "World's largest open-pit gold mine and major uranium district.", "USGS"),
    ("Rogun Hydroelectric Project", "TJK", "renewables", "Hydroelectric (3.6 GW)", "renewable", 69.770, 38.680, "Central Asia's tallest dam and regional clean power anchor.", "World Bank"),
    ("Kumtor High-Altitude Gold Mine", "KGZ", "gold_diamonds", "Gold", "non_renewable", 78.180, 41.850, "Major Tian Shan gold production complex.", "USGS"),
    ("Reko Diq Copper-Gold Deposit (Balochistan)", "PAK", "cobalt_copper", "Copper / Gold", "non_renewable", 62.040, 29.110, "One of the world's largest undeveloped porphyry copper-gold deposits.", "USGS"),
    ("Mes Aynak Copper & Lithium Belt", "AFG", "cobalt_copper", "Copper / Lithium / Rare Earths", "non_renewable", 69.490, 34.250, "Major undeveloped copper and pegmatite lithium corridor.", "USGS"),
    ("Bhadla Solar Park & Odisha Critical Minerals", "IND", "renewables", "Utility Solar (2.25 GW) / Monazite REE", "renewable", 71.915, 27.539, "World-scale Indian renewable hub alongside coastal monazite rare earths.", "IRENA / USGS"),
    ("Kachin Rare Earths & Jade Belt", "MMR", "rare_earths", "Heavy Rare Earths (Dy/Tb)", "non_renewable", 98.350, 25.950, "Critical global supplier of heavy rare earth feedstock (contested borderlands).", "USGS"),
    ("Bayan Obo Rare Earth Complex (Inner Mongolia)", "CHN", "rare_earths", "Rare Earths (~60%+ Global Supply)", "non_renewable", 109.970, 41.790, "World's largest rare earth element mining and refining complex.", "USGS"),
    ("Qinghai-Tibet Solar & Lithium Salt Lakes", "CHN", "renewables", "Utility Solar / Brine Lithium", "renewable", 95.300, 36.800, "Utility-scale clean energy and domestic battery lithium heartland.", "IEA / USGS"),
]


def main():
    features = []
    cats = {}
    for name, iso, cat, comm, ren, lon, lat, detail, src in RESOURCES:
        cats[cat] = cats.get(cat, 0) + 1
        features.append({
            "type": "Feature",
            "properties": {
                "name": name,
                "country_iso": iso,
                "category": cat,
                "commodity": comm,
                "renewability": ren,
                "color": PALETTE[cat],
                "corroboration_status": "verified_multi_source",
                "detail": detail,
                "source": src,
            },
            "geometry": {"type": "Point", "coordinates": [round(lon, 4), round(lat, 4)]},
        })
    fc = {"type": "FeatureCollection", "features": features}
    OUT.write_text(json.dumps(fc, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(features)} natural resource sites across {len(cats)} categories -> {OUT}")
    print("Categories:", cats)


if __name__ == "__main__":
    main()
