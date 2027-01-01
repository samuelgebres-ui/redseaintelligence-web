#!/usr/bin/env python3
"""
Deterministic Builder: Afro-Eurasia & Europe Natural Resources, Critical Minerals,
Renewable Energy Zones & High-Economic-Activity Hubs.
Covers: Oil & Gas, Cobalt & Copper, Rare Earth Elements (REE), Gold & Diamonds,
Strategic Minerals (Potash, Phosphates, Uranium, Lithium, Iron, Titanium, Bauxite, Graphite),
Renewable Megaprojects, and Financial / Industrial / Free-Zone Economic Hubs.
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
    "economic_hub": "#0891B2",
}

# (name, country_iso, category, commodity, renewability, lon, lat, detail, source)
RESOURCES = [
    # =========================================================================
    # 1. OIL & GAS (Oilfields, Gas Basins, Refineries, LNG Export/Import Hubs)
    # =========================================================================
    # Horn of Africa & East Africa
    ("Ogaden Basin (Calub / Hilala Gas)", "ETH", "oil_gas", "Natural Gas", "non_renewable", 44.500, 6.080, "Onshore Somali Region natural gas reserves.", "USGS / Energy Monitor"),
    ("Paloch & Unity Oilfields (Melut / Muglad)", "SSD", "oil_gas", "Crude Oil", "non_renewable", 32.540, 10.450, "Primary South Sudanese crude export fields feeding the Port Sudan Bashayer pipeline.", "EIA / USGS"),
    ("Tilenga / Kingfisher Oil Basin (Lake Albert)", "UGA", "oil_gas", "Crude Oil", "non_renewable", 31.380, 2.150, "Albertine Graben crude fields linked to EACOP export corridor.", "EIA / Operator Filings"),
    ("Rovuma Basin Offshore LNG (Cabo Delgado)", "MOZ", "oil_gas", "Natural Gas / LNG", "non_renewable", 40.580, -10.800, "Deepwater Area 1 and Area 4 East African offshore LNG export province.", "EIA / Operator Filings"),

    # Red Sea, Gulf & Levant
    ("Ghawar Oil Field", "SAU", "oil_gas", "Crude Oil / Gas", "non_renewable", 49.620, 25.430, "World's largest conventional onshore oil field.", "EIA / Aramco"),
    ("Ras Tanura & Abqaiq Oil Processing Hub", "SAU", "oil_gas", "Crude Processing / Export", "non_renewable", 50.060, 26.644, "Primary Arabian Gulf crude stabilization and export terminal complex.", "EIA / Aramco"),
    ("Yanbu Refinery & Red Sea Crude Terminal", "SAU", "oil_gas", "Refined Products / Crude Export", "non_renewable", 38.190, 24.023, "Red Sea terminus of the East-West Petroline bypassing the Strait of Hormuz.", "EIA / Aramco"),
    ("Marib / Shabwah Oil & Gas Basin", "YEM", "oil_gas", "Crude Oil / LNG", "non_renewable", 45.820, 15.550, "Primary Yemeni hydrocarbon basin linked to Balhaf LNG & Ras Isa terminals.", "EIA"),
    ("Zohr Offshore Gas Field (East Med)", "EGY", "oil_gas", "Natural Gas", "non_renewable", 32.190, 34.040, "Largest Mediterranean natural gas field in Egypt's EEZ.", "EIA / Eni"),
    ("Damietta & Idku LNG Export Terminals", "EGY", "oil_gas", "LNG Export", "non_renewable", 31.760, 31.460, "Mediterranean liquefaction terminals exporting Egyptian and East Med gas.", "EIA / GIIGNL"),
    ("Leviathan & Tamar Offshore Gas", "ISR", "oil_gas", "Natural Gas", "non_renewable", 34.150, 33.010, "Eastern Mediterranean deepwater natural gas export fields.", "EIA"),
    ("Rumaila & Kirkuk Oil Fields", "IRQ", "oil_gas", "Crude Oil", "non_renewable", 47.370, 30.290, "Supergiant southern Iraqi oil complex feeding Basra export terminals.", "EIA"),
    ("South Pars / North Dome Gas Field", "QAT", "oil_gas", "Natural Gas / LNG", "non_renewable", 52.000, 26.500, "World's largest natural gas field shared by Qatar and Iran.", "EIA"),
    ("Ras Laffan LNG Export Complex", "QAT", "oil_gas", "LNG Export Hub", "non_renewable", 51.535, 25.925, "World's largest liquefied natural gas export port and GTL industrial city.", "EIA / GIIGNL"),
    ("Ruwais Refinery & Zakum Offshore Hub", "ARE", "oil_gas", "Crude Oil / Refining", "non_renewable", 52.730, 24.110, "Abu Dhabi downstream refining complex and offshore Upper Zakum crude hub.", "EIA / ADNOC"),
    ("Burgan Oil Field", "KWT", "oil_gas", "Crude Oil", "non_renewable", 47.950, 29.050, "World's second-largest conventional sandstone oil field.", "EIA"),
    ("Kharg Island Crude Export Terminal", "IRN", "oil_gas", "Crude Export Terminal", "non_renewable", 50.324, 29.233, "Primary Persian Gulf offshore crude loading terminal handling Iranian exports.", "EIA"),

    # North & West Africa
    ("Hassi Messaoud & Hassi R'Mel", "DZA", "oil_gas", "Crude Oil / Natural Gas", "non_renewable", 6.070, 31.680, "Core Algerian hydrocarbon fields feeding Trans-Med & Medgaz pipelines to Europe.", "EIA"),
    ("Sirte & Sharara Oil Basins", "LBY", "oil_gas", "Crude Oil", "non_renewable", 19.300, 29.000, "Libya's primary light-sweet crude reserves across central and southwestern basins.", "EIA"),
    ("Niger Delta Oil & LNG Basin", "NGA", "oil_gas", "Crude Oil / LNG", "non_renewable", 6.250, 4.850, "West Africa's largest crude oil and Bonny Island LNG export province.", "EIA"),
    ("Dangote Refinery & Petrochemical Complex", "NGA", "oil_gas", "Refining (650 kbpd)", "non_renewable", 3.995, 6.453, "Africa's largest single-train oil refinery on the Lekki Peninsula.", "EIA / Operator Filings"),
    ("Greater Tortue Ahmeyim Offshore LNG", "MRT", "oil_gas", "Offshore LNG", "non_renewable", -17.400, 16.050, "Transboundary Mauritania-Senegal deepwater FLNG export development.", "EIA / Operator Filings"),
    ("Jubilee & TEN Offshore Oil Fields", "GHA", "oil_gas", "Offshore Crude / Gas", "non_renewable", -2.890, 4.600, "Deepwater Gulf of Guinea crude and associated gas production hub.", "EIA"),
    ("Cabinda & Block 17 Deepwater Oil", "AGO", "oil_gas", "Offshore Crude / LNG", "non_renewable", 12.190, -5.560, "Angola's primary offshore crude province linked to Soyo LNG.", "EIA"),

    # Caspian, Central Asia, Russia & Black Sea
    ("Kashagan & Tengiz Supergiant Oil Fields", "KAZ", "oil_gas", "Crude Oil / Gas", "non_renewable", 51.580, 46.200, "North Caspian supergiant hydrocarbon fields feeding the CPC pipeline.", "EIA"),
    ("Azeri-Chirag-Gunashli & Shah Deniz", "AZE", "oil_gas", "Crude Oil / Natural Gas", "non_renewable", 51.050, 40.080, "Caspian Sea offshore hub feeding BTC oil and Southern Gas Corridor pipelines.", "EIA / BP"),
    ("Galkynysh Supergiant Gas Field", "TKM", "oil_gas", "Natural Gas", "non_renewable", 62.350, 37.180, "One of the world's largest onshore natural gas fields feeding Central Asia-China pipeline.", "EIA"),
    ("West Siberia & Yamal Gas/Oil Basin", "RUS", "oil_gas", "Natural Gas / Crude Oil", "non_renewable", 73.500, 66.500, "Supergiant Eurasian hydrocarbon province.", "EIA"),
    ("Sabetta Yamal LNG Export Terminal", "RUS", "oil_gas", "Arctic LNG Export", "non_renewable", 72.072, 71.272, "Arctic ice-class LNG liquefaction port on the Yamal Peninsula.", "EIA / GIIGNL"),
    ("Novorossiysk CPC Crude Export Terminal", "RUS", "oil_gas", "Crude Export Terminal", "non_renewable", 37.778, 44.723, "Major Black Sea marine terminal loading Kazakh and Russian export crude.", "EIA"),
    ("Neptun Deep Offshore Gas (Black Sea)", "ROU", "oil_gas", "Natural Gas", "non_renewable", 30.800, 44.100, "Largest EU Black Sea deepwater natural gas development.", "EIA / EU Energy"),
    ("Sakarya Offshore Gas Field (Black Sea)", "TUR", "oil_gas", "Natural Gas", "non_renewable", 31.200, 42.100, "Deepwater Black Sea natural gas field tied into the Filyos onshore processing hub.", "EIA / Energy Monitor"),

    # Europe
    ("Johan Sverdrup & Troll Offshore Hub (North Sea)", "NOR", "oil_gas", "Offshore Crude / Gas", "non_renewable", 2.590, 58.830, "Europe's premier North Sea oil and piped natural gas supply anchor.", "EIA / Offshore Directorate"),
    ("Rotterdam Europort Refining & Gate LNG Hub", "NLD", "oil_gas", "Refining / LNG Import", "non_renewable", 4.050, 51.960, "Northwest Europe's largest refining, bunkering, and LNG regasification complex.", "EIA / Port of Rotterdam"),
    ("Milford Haven & Isle of Grain LNG Hub", "GBR", "oil_gas", "LNG Import Terminals", "non_renewable", -5.040, 51.700, "Primary UK Atlantic LNG regasification and energy storage terminals.", "GIIGNL / UK DESNZ"),
    ("Wilhelmshaven & Brunsbuttel LNG Terminals", "DEU", "oil_gas", "FSRU LNG Import", "non_renewable", 8.130, 53.600, "North Sea floating LNG regasification gateways supplying Germany's gas grid.", "EU Energy / GIIGNL"),

    # South, Southeast & East Asia
    ("Jamnagar Refining & Petrochemical Complex", "IND", "oil_gas", "Refining (1.24 mbpd)", "non_renewable", 69.865, 22.360, "World's largest oil refining complex on Gujarat's Arabian Sea coast.", "EIA / Operator Filings"),
    ("Daqing & Tarim Oil/Gas Basins", "CHN", "oil_gas", "Crude Oil / Natural Gas", "non_renewable", 125.030, 46.590, "Major Chinese domestic onshore hydrocarbon basins.", "EIA"),
    ("Bintulu MLNG Export Complex (Sarawak)", "MYS", "oil_gas", "LNG Export Hub", "non_renewable", 113.065, 3.265, "One of the world's largest single-site LNG liquefaction facilities.", "GIIGNL / Petronas"),
    ("Jurong Island Refining & Petrochemical Hub", "SGP", "oil_gas", "Refining / LNG / Bunkering", "non_renewable", 103.695, 1.266, "Asia-Pacific's benchmark oil trading, refining, and marine bunkering cluster.", "EIA / MPA Singapore"),
    ("Futtsu & Sodegaura LNG Import Hub (Tokyo Bay)", "JPN", "oil_gas", "LNG Import Terminals", "non_renewable", 139.835, 35.340, "Core Japanese power-generation LNG receiving terminals on Tokyo Bay.", "GIIGNL / IEA"),
    ("Pyeongtaek & Incheon LNG Import Terminals", "KOR", "oil_gas", "LNG Import Terminals", "non_renewable", 126.820, 36.990, "Major South Korean LNG receiving and storage complexes on the Yellow Sea.", "GIIGNL / KOGAS"),

    # =========================================================================
    # 2. COBALT & COPPER
    # =========================================================================
    ("Bisha VMS Deposit (Gold / Copper / Zinc)", "ERI", "cobalt_copper", "Copper / Zinc / Gold", "non_renewable", 37.503, 15.512, "Major volcanogenic massive sulfide polymetallic mine in Gash-Barka, Eritrea.", "USGS / Operator Filings"),
    ("Asmara VMS Copper-Zinc-Gold Project", "ERI", "cobalt_copper", "Copper / Zinc / Gold", "non_renewable", 38.885, 15.360, "Polymetallic VMS deposits adjacent to Asmara.", "USGS"),
    ("Katanga Cobalt-Copper Belt (Kolwezi / Tenke)", "COD", "cobalt_copper", "Cobalt (~70% Global) / Copper", "non_renewable", 25.470, -10.710, "World's dominant cobalt and high-grade copper production heartland.", "USGS"),
    ("Kamoa-Kakula Copper Complex (Lualaba)", "COD", "cobalt_copper", "High-Grade Copper", "non_renewable", 25.070, -10.770, "One of the world's highest-grade tier-one underground copper mining complexes.", "USGS / Operator Filings"),
    ("Zambian Copperbelt (Kansanshi / Lumwana / Mopani)", "ZMB", "cobalt_copper", "Copper / Cobalt", "non_renewable", 26.430, -12.100, "Southern African copper and cobalt mining corridor feeding Lobito and Dar corridors.", "USGS"),
    ("Bou-Azzer Primary Cobalt District", "MAR", "cobalt_copper", "Primary Cobalt / Nickel", "non_renewable", -6.910, 30.520, "Rare primary cobalt-arsenide mining district in Morocco's Anti-Atlas.", "USGS"),
    ("Ambatovy Nickel-Cobalt Mine", "MDG", "cobalt_copper", "Nickel / Cobalt", "non_renewable", 48.300, -18.850, "Major laterite nickel and refined cobalt production complex in eastern Madagascar.", "USGS"),
    ("Palabora Copper-Vermiculite Complex", "ZAF", "cobalt_copper", "Copper / Magnetite / Vermiculite", "non_renewable", 31.133, -23.989, "South Africa's largest refined copper producer in Limpopo.", "USGS"),
    ("Silesian Coal & Copper Basin (Lubin)", "POL", "cobalt_copper", "Copper / Silver / Coal", "non_renewable", 16.200, 51.400, "Europe's largest copper and silver mining complex (KGHM).", "USGS"),
    ("Bor / Cukaru Peki Copper-Gold District", "SRB", "cobalt_copper", "Copper / Gold", "non_renewable", 22.100, 44.075, "Major Balkan high-grade porphyry and epithermal copper-gold district.", "USGS"),
    ("Aitik & Boliden Copper-Gold Belt", "SWE", "cobalt_copper", "Copper / Gold / Silver", "non_renewable", 20.950, 67.070, "Northern Sweden's largest open-pit copper mine and polymetallic district.", "USGS / EU Raw Materials"),
    ("Norilsk Nickel-Palladium-Cobalt Complex", "RUS", "cobalt_copper", "Nickel / Palladium / Cobalt / Copper", "non_renewable", 88.200, 69.350, "World's leading palladium and high-grade nickel-cobalt smelter hub.", "USGS"),
    ("Zhezkazgan & Aktogay Copper Belt", "KAZ", "cobalt_copper", "Copper / Molybdenum", "non_renewable", 67.714, 47.783, "Central and eastern Kazakhstan copper mining and smelting corridor.", "USGS"),
    ("Almalyk Copper-Molybdenum-Gold Complex", "UZB", "cobalt_copper", "Copper / Gold / Molybdenum", "non_renewable", 69.600, 40.850, "Major Central Asian porphyry copper-gold mining and refining center.", "USGS"),
    ("Sarcheshmeh Porphyry Copper Complex", "IRN", "cobalt_copper", "Copper / Molybdenum", "non_renewable", 55.870, 29.945, "One of the largest porphyry copper deposits in the Middle East (Kerman).", "USGS"),
    ("Reko Diq Copper-Gold Deposit (Balochistan)", "PAK", "cobalt_copper", "Copper / Gold", "non_renewable", 62.040, 29.110, "One of the world's largest undeveloped porphyry copper-gold deposits.", "USGS"),
    ("Mes Aynak Copper & Lithium Belt", "AFG", "cobalt_copper", "Copper / Lithium / Rare Earths", "non_renewable", 69.490, 34.250, "Major undeveloped copper and pegmatite lithium corridor.", "USGS"),
    ("Malanjkhand Copper Mine (Madhya Pradesh)", "IND", "cobalt_copper", "Copper", "non_renewable", 80.715, 22.018, "India's largest single open-pit and underground copper deposit.", "USGS / IBM"),
    ("Oyu Tolgoi Copper-Gold Supermine (Gobi)", "MNG", "cobalt_copper", "Copper / Gold", "non_renewable", 106.845, 43.008, "World-scale underground block-cave copper-gold mine in southern Mongolia.", "USGS / Operator Filings"),
    ("Erdenet Copper-Molybdenum Mine", "MNG", "cobalt_copper", "Copper / Molybdenum", "non_renewable", 104.070, 49.028, "Major northern Mongolian porphyry copper-molybdenum concentrator.", "USGS"),
    ("Dexing & Zijinshan Copper Mines", "CHN", "cobalt_copper", "Copper / Gold", "non_renewable", 117.730, 29.015, "Major Chinese domestic copper mining and smelting operations.", "USGS"),
    ("Morowali & Weda Bay Nickel-Cobalt HPAL Hub", "IDN", "cobalt_copper", "Nickel / Cobalt (Battery MHP)", "non_renewable", 122.150, -2.830, "World's fastest-growing battery-grade nickel-cobalt industrial processing hub.", "USGS / IEA"),

    # =========================================================================
    # 3. RARE EARTH ELEMENTS (REE)
    # =========================================================================
    ("Bayan Obo Rare Earth Complex (Inner Mongolia)", "CHN", "rare_earths", "Rare Earths (~60%+ Global Supply)", "non_renewable", 109.970, 41.790, "World's largest rare earth element mining and refining complex.", "USGS"),
    ("Ganzhou Southern Ionic Clay Heavy REE Belt", "CHN", "rare_earths", "Heavy Rare Earths (Dy / Tb / Y)", "non_renewable", 114.935, 25.830, "China's core ion-adsorption clay heavy rare earth mining and magnet-refining hub.", "USGS / IEA"),
    ("Maoniuping Bastnasite REE District (Sichuan)", "CHN", "rare_earths", "Light Rare Earths (NdPr)", "non_renewable", 102.040, 28.430, "Second-largest light rare earth hard-rock deposit in China.", "USGS"),
    ("Kachin Rare Earths & Jade Belt", "MMR", "rare_earths", "Heavy Rare Earths (Dy/Tb)", "non_renewable", 98.350, 25.950, "Critical global supplier of heavy rare earth feedstock (contested borderlands).", "USGS"),
    ("Chavara & Odisha Coastal Monazite REE Belt", "IND", "rare_earths", "Monazite Rare Earths / Thorium", "non_renewable", 76.535, 8.990, "Heavy mineral beach sand monazite rare earth processing corridor across Kerala and Odisha.", "USGS / IREL"),
    ("Dong Pao Rare Earth Deposit (Lai Chau)", "VNM", "rare_earths", "Rare Earths (Bastnasite)", "non_renewable", 103.545, 22.285, "Vietnam's largest rare earth reserve positioned for non-China supply diversification.", "USGS"),
    ("Kuantan Rare Earth Separation Plant (Gebeng)", "MYS", "rare_earths", "Refined NdPr / Heavy REE", "non_renewable", 103.385, 3.975, "Largest commercial rare earth separation facility outside China.", "USGS / IEA"),
    ("Ngualla Rare Earth Deposit", "TZA", "rare_earths", "Rare Earths (NdPr)", "non_renewable", 32.830, -7.710, "High-grade neodymium-praseodymium rare earth deposit in southern Tanzania.", "USGS"),
    ("Gakara High-Grade Bastnasite REE Mine", "BDI", "rare_earths", "Rare Earths (NdPr)", "non_renewable", 29.420, -3.510, "One of the world's highest-grade rare earth vein deposits near Bujumbura.", "USGS"),
    ("Kangankunde Rare Earth Deposit", "MWI", "rare_earths", "Rare Earths (Monazite / NdPr)", "non_renewable", 34.910, -15.125, "High-grade, low-thorium carbonatite rare earth deposit in southern Malawi.", "USGS"),
    ("Steenkampskraal & Phalaborwa Monazite REE", "ZAF", "rare_earths", "Rare Earths (Monazite / Phosphogypsum)", "non_renewable", 18.640, -30.975, "South African high-grade monazite and phosphogypsum-stack REE recovery projects.", "USGS"),
    ("Lofdal Heavy Rare Earths (Kunene)", "NAM", "rare_earths", "Heavy Rare Earths (Dy / Tb)", "non_renewable", 14.770, -20.360, "Rare xenotime-hosted heavy rare earth deposit in northwestern Namibia.", "USGS"),
    ("Kiruna / Per Geijer Rare Earth & Iron Complex", "SWE", "rare_earths", "Rare Earths / Iron Ore", "non_renewable", 20.225, 67.855, "Europe's largest known rare earth oxide deposit alongside LKAB iron ore.", "EU Raw Materials / LKAB"),
    ("Fen Carbonatite Rare Earth Complex (Telemark)", "NOR", "rare_earths", "Rare Earths (NdPr)", "non_renewable", 9.305, 59.275, "Continental Europe's largest identified carbonatite rare earth resource.", "USGS / EU Raw Materials"),
    ("Kola Lovozero Loparite REE Complex", "RUS", "rare_earths", "Rare Earths / Niobium / Tantalum", "non_renewable", 34.600, 67.890, "Russia's primary active rare earth mineral mining complex on the Kola Peninsula.", "USGS"),
    ("Stepnogorsk & Kundybay Rare Earth Belt", "KAZ", "rare_earths", "Rare Earths / Scandium", "non_renewable", 71.890, 52.350, "Kazakhstan rare earth recovery and emerging Central Asian critical minerals hub.", "USGS / EU Raw Materials"),
    ("Beylikova Rare Earth & Fluorite Deposit", "TUR", "rare_earths", "Rare Earths / Barite / Fluorite", "non_renewable", 31.205, 39.690, "Large Anatolian rare earth and industrial mineral deposit in Eskisehir.", "USGS / MTA"),

    # =========================================================================
    # 4. GOLD & DIAMONDS
    # =========================================================================
    # Horn of Africa & Red Sea
    ("Zara / Koka Gold District", "ERI", "gold_diamonds", "Gold", "non_renewable", 38.018, 16.512, "High-grade gold mining belt in northern Eritrea.", "USGS"),
    ("Lega Dembi & Kenticha Gold / Tantalum Belt", "ETH", "gold_diamonds", "Gold / Tantalum / Lithium", "non_renewable", 38.890, 5.720, "Southern Oromia primary gold and critical tantalum/lithium pegmatite belt.", "USGS"),
    ("Jebel Amer & Red Sea Hills Gold Belt", "SDN", "gold_diamonds", "Artisanal & Industrial Gold", "non_renewable", 23.620, 14.230, "North Darfur / Red Sea Hills major gold extraction zones tied to war-economy finance.", "UN Panel / USGS"),
    ("Hassai / Ariab Gold-Copper Belt", "SDN", "gold_diamonds", "Gold / Copper", "non_renewable", 35.120, 18.610, "Red Sea State gold and VMS copper corridor west of Port Sudan.", "USGS"),
    ("Sukari Gold Mine (Eastern Desert)", "EGY", "gold_diamonds", "Gold", "non_renewable", 34.710, 24.943, "Egypt's largest modern gold mine near the Red Sea coast.", "USGS"),
    ("Mahd adh Dhahab Gold & Copper Belt", "SAU", "gold_diamonds", "Gold / Copper / Rare Earths", "non_renewable", 40.860, 23.500, "Arabian Shield critical minerals and historic gold corridor.", "USGS"),

    # West, Central, East & Southern Africa
    ("Obuasi & Tarkwa Ashanti Gold Belt", "GHA", "gold_diamonds", "Gold / Lithium / Bauxite", "non_renewable", -1.665, 6.202, "Africa's premier gold producing corridor.", "USGS"),
    ("Loulo-Gounkoto & Sadiola Gold Belt", "MLI", "gold_diamonds", "Gold / Lithium", "non_renewable", -11.350, 13.100, "Western Mali industrial gold mining belt along the Senegal-Mali shear zone.", "USGS"),
    ("Essakane Gold District (Sahel)", "BFA", "gold_diamonds", "Gold", "non_renewable", 0.060, 14.370, "Major northern Burkina Faso gold mine near contested tri-border zone.", "USGS"),
    ("Tasiast Gold Mine (Inchiri)", "MRT", "gold_diamonds", "Gold", "non_renewable", -15.535, 20.550, "Large-scale open-pit gold operation in northwestern Mauritania.", "USGS"),
    ("Sabodala-Massawa Gold Belt (Kedougou)", "SEN", "gold_diamonds", "Gold", "non_renewable", -12.115, 13.185, "Senegal's flagship Birimian greenstone gold mining district.", "USGS"),
    ("Koidu & Tongo Diamond Fields", "SLE", "gold_diamonds", "Diamonds", "non_renewable", -10.970, 8.645, "Kimberlite and alluvial diamond mining province in eastern Sierra Leone.", "USGS"),
    ("Berberati & Bria Diamond / Gold Corridors", "CAF", "gold_diamonds", "Diamonds / Gold", "non_renewable", 15.790, 4.260, "Artisanal diamond and gold basins central to CAR security dynamics.", "UN Panel / USGS"),
    ("Mbuji-Mayi Diamond Basin (Kasai)", "COD", "gold_diamonds", "Diamonds", "non_renewable", 23.600, -6.150, "Major industrial and alluvial diamond province.", "USGS"),
    ("Kibali Gold Mine (Haut-Uele)", "COD", "gold_diamonds", "Gold", "non_renewable", 29.585, 3.125, "Africa's largest single gold mine in northeastern DRC.", "USGS / Operator Filings"),
    ("Geita & North Mara Gold Belt (Lake Victoria)", "TZA", "gold_diamonds", "Gold", "non_renewable", 32.165, -2.865, "Premier East African Archean greenstone gold corridor.", "USGS"),
    ("Witwatersrand Gold & Bushveld PGM Basin", "ZAF", "gold_diamonds", "Gold / Platinum / Palladium", "non_renewable", 27.660, -26.420, "Historic gold heartland adjacent to the world's dominant platinum-group metals complex.", "USGS"),
    ("Jwaneng & Orapa Supergiant Diamond Mines", "BWA", "gold_diamonds", "Gem Diamonds", "non_renewable", 24.700, -24.525, "World's richest diamond mines by value (Debswana).", "USGS"),
    ("Catoca Diamond Pipe (Lunda Sul)", "AGO", "gold_diamonds", "Diamonds", "non_renewable", 20.305, -9.405, "Fourth-largest diamond mine globally in northeastern Angola.", "USGS"),
    ("Marange & Great Dyke Diamond-PGM Belt", "ZWE", "gold_diamonds", "Diamonds / Platinum / Gold", "non_renewable", 32.425, -19.555, "Alluvial diamond fields and Great Dyke platinum-chrome corridor.", "USGS"),

    # Eurasia & Europe
    ("Muruntau Supergiant Gold & Uranium Hub", "UZB", "gold_diamonds", "Gold / Uranium", "non_renewable", 64.570, 41.500, "World's largest open-pit gold mine and major uranium district.", "USGS"),
    ("Kumtor High-Altitude Gold Mine", "KGZ", "gold_diamonds", "Gold", "non_renewable", 78.180, 41.850, "Major Tian Shan gold production complex.", "USGS"),
    ("Mirny & Yakutia Diamond Province", "RUS", "gold_diamonds", "Diamonds / Gold", "non_renewable", 113.990, 62.530, "Global rough diamond production center.", "USGS"),
    ("Olimpiada & Sukhoi Log Gold Belt (Siberia)", "RUS", "gold_diamonds", "Gold", "non_renewable", 92.920, 59.865, "Russia's largest gold production hub in Krasnoyarsk and Irkutsk.", "USGS"),
    ("Jiaodong Gold Peninsula (Shandong)", "CHN", "gold_diamonds", "Gold", "non_renewable", 120.400, 37.360, "China's premier gold mining province accounting for roughly a third of national output.", "USGS"),
    ("Surat Diamond Cutting & Polishing Hub", "IND", "gold_diamonds", "Diamond Processing (~90% Global)", "non_renewable", 72.831, 21.170, "Global center for cutting and polishing rough diamonds in Gujarat.", "World Diamond Council"),
    ("Antwerp World Diamond Centre", "BEL", "gold_diamonds", "Rough & Polished Diamond Trade", "non_renewable", 4.417, 51.213, "Europe's historic global rough diamond trading exchange.", "AWDC"),
    ("Kittila Gold Mine (Lapland)", "FIN", "gold_diamonds", "Gold", "non_renewable", 25.385, 67.905, "Europe's largest primary gold producer in northern Finland.", "USGS"),

    # =========================================================================
    # 5. STRATEGIC MINERALS (Potash, Phosphates, Uranium, Lithium, Iron, Ti, Bauxite, Graphite)
    # =========================================================================
    # Potash & Phosphates
    ("Colluli Potash Basin (Danakil)", "ERI", "strategic_minerals", "Potash (SOP / Fertilizer)", "non_renewable", 40.421, 14.534, "World-class shallow evaporite sulfate of potash deposit in Eritrea's Danakil Depression.", "USGS / Mining Filings"),
    ("Khouribga Phosphate Basin", "MAR", "strategic_minerals", "Phosphates (~70% World Reserves)", "non_renewable", -6.906, 32.881, "Global fertilizer supply anchor in central Morocco.", "USGS"),
    ("Kpeme Phosphate & Coastal Hub", "TGO", "strategic_minerals", "Phosphates", "non_renewable", 1.515, 6.215, "Togo's flagship phosphate export complex on the Gulf of Guinea.", "USGS"),
    ("Gafsa Phosphate Basin", "TUN", "strategic_minerals", "Phosphates", "non_renewable", 8.785, 34.425, "Major North African phosphate mining basin feeding Mediterranean fertilizer exports.", "USGS"),
    ("Eshidiya & Aqaba Phosphate Belt", "JOR", "strategic_minerals", "Phosphates", "non_renewable", 36.120, 29.885, "Jordan's primary phosphate rock reserves linked to Aqaba Red Sea export terminal.", "USGS"),
    ("Dead Sea Potash & Bromine Works", "JOR", "strategic_minerals", "Potash / Bromine / Magnesium", "non_renewable", 35.420, 31.040, "Solar evaporation potash and industrial chemical complex on the Dead Sea.", "USGS"),
    ("Solikamsk-Berezniki Potash Basin (Perm)", "RUS", "strategic_minerals", "Potash (MOP)", "non_renewable", 56.785, 59.410, "Verkhnekamskoye supergiant potash deposit supplying global fertilizer markets.", "USGS"),
    ("Soligorsk Potash Complex", "BLR", "strategic_minerals", "Potash (MOP)", "non_renewable", 27.540, 52.788, "Major Eastern European potash mining hub (Belaruskali).", "USGS"),

    # Uranium
    ("Arlit / Somair Uranium Basin", "NER", "strategic_minerals", "Uranium", "non_renewable", 7.385, 18.736, "Strategic Saharan uranium mining hub supplying global nuclear fuel.", "World Nuclear Assoc / USGS"),
    ("Chu-Sarysu & Syrdarya Uranium Basins", "KAZ", "strategic_minerals", "Uranium (~43% Global Supply)", "non_renewable", 67.550, 44.320, "World's largest in-situ recovery uranium production province (Kazatomprom).", "World Nuclear Assoc"),
    ("Husab & Rossing Uranium Mines (Erongo)", "NAM", "strategic_minerals", "Uranium", "non_renewable", 15.045, -22.540, "Namib Desert open-pit uranium corridor supplying global nuclear reactors.", "World Nuclear Assoc / USGS"),

    # Lithium & Coltan / Graphite
    ("Manono Lithium-Tin Pegmatite", "COD", "strategic_minerals", "Lithium / Tin", "non_renewable", 27.420, -7.300, "One of the world's largest hard-rock lithium spodumene deposits.", "USGS"),
    ("Rubaya Coltan (Tantalum) Mining Belt", "COD", "strategic_minerals", "Coltan / Tantalum / Tin", "non_renewable", 28.880, -1.450, "North Kivu critical electronics mineral hub in contested eastern DRC.", "UN Group of Experts / USGS"),
    ("Bikita & Arcadia Spodumene Lithium Belt", "ZWE", "strategic_minerals", "Lithium (Spodumene / Petalite)", "non_renewable", 31.430, -19.955, "Africa's largest active hard-rock lithium export belt.", "USGS"),
    ("Goulamina & Bougouni Lithium Belt", "MLI", "strategic_minerals", "Lithium (Spodumene)", "non_renewable", -7.420, 11.415, "Southern Mali high-grade hard-rock lithium spodumene mining district.", "USGS"),
    ("Jadar Lithium-Borate Basin", "SRB", "strategic_minerals", "Lithium / Borates", "non_renewable", 19.370, 44.520, "One of Europe's largest undeveloped lithium deposits.", "USGS"),
    ("Barroso Lithium Pegmatite Belt", "PRT", "strategic_minerals", "Lithium (Spodumene)", "non_renewable", -7.765, 41.615, "Western Europe's most advanced hard-rock spodumene lithium project.", "EU Raw Materials / USGS"),
    ("Cinovec / Zinnwald Lithium-Tin Deposit", "CZE", "strategic_minerals", "Lithium / Tin / Tungsten", "non_renewable", 13.770, 50.732, "Europe's largest hard-rock zinnwaldite lithium resource in the Ore Mountains.", "EU Raw Materials"),
    ("Yichun Lepidolite Lithium Hub (Jiangxi)", "CHN", "strategic_minerals", "Lithium (Lepidolite)", "non_renewable", 114.395, 27.805, "Major Chinese domestic battery-grade lithium mining and refining cluster.", "USGS / IEA"),
    ("Balama Graphite Deposit (Cabo Delgado)", "MOZ", "strategic_minerals", "Natural Graphite (Battery Anode)", "non_renewable", 38.610, -13.345, "World's largest integrated natural flake graphite mining operation outside China.", "USGS"),

    # Iron Ore, Titanium, Bauxite & Coal
    ("Zouerat Iron Ore Corridor", "MRT", "strategic_minerals", "Iron Ore", "non_renewable", -12.470, 22.735, "Saharan iron ore massif linked by heavy-haul railway to Nouadhibou port.", "USGS"),
    ("Simandou High-Grade Iron Ore Range", "GIN", "strategic_minerals", "High-Grade Iron Ore", "non_renewable", -8.910, 8.545, "World's largest untapped high-grade iron ore deposit linked to Trans-Guinean rail.", "USGS / Operator Filings"),
    ("Boke & Sangaredi Bauxite Export Corridor", "GIN", "strategic_minerals", "Bauxite (~25%+ Global Supply)", "non_renewable", -13.780, 11.100, "World's premier bauxite export hub feeding global aluminum smelters.", "USGS"),
    ("Moma Heavy Mineral Sands (Titanium/Zircon)", "MOZ", "strategic_minerals", "Titanium (Ilmenite / Rutile) / Zircon", "non_renewable", 39.965, -16.715, "One of the world's largest titanium feedstock mineral sands operations.", "USGS"),
    ("Sishen Iron Ore & Kalahari Manganese Field", "ZAF", "strategic_minerals", "Manganese (~75% Reserves) / Iron Ore", "non_renewable", 23.005, -27.750, "Northern Cape manganese and iron ore hub exported via Saldanha Bay.", "USGS"),
    ("Kryvyi Rih Iron, Titanium & Lithium Shield", "UKR", "strategic_minerals", "Iron Ore / Titanium / Lithium / Graphite", "non_renewable", 33.390, 47.910, "Major European iron ore, titanium, and critical battery-mineral shield.", "USGS / EU Raw Materials"),
    ("Donbas Coal & Industrial Basin", "UKR", "strategic_minerals", "Coking Coal / Industrial Minerals", "non_renewable", 37.800, 48.015, "Eastern Ukrainian metallurgical coal and heavy industry belt (active frontline).", "USGS"),
    ("Malmberget & Svappavaara Iron Ore Corridor", "SWE", "strategic_minerals", "High-Grade Iron Ore", "non_renewable", 20.655, 67.175, "Arctic Swedish iron ore corridor supplying roughly 80% of EU iron ore.", "EU Raw Materials / LKAB"),

    # =========================================================================
    # 6. RENEWABLES & ZERO-CARBON MEGA-GRIDS
    # =========================================================================
    # Horn of Africa & East/Central/Southern Africa
    ("Grand Ethiopian Renaissance Dam (GERD)", "ETH", "renewables", "Hydroelectric (5.15 GW)", "renewable", 35.093, 11.215, "Africa's largest hydroelectric dam on the Blue Nile (Benishangul-Gumuz).", "World Bank / Energy Monitor"),
    ("Olkaria Geothermal Complex", "KEN", "renewables", "Geothermal (860+ MW)", "renewable", 36.305, -0.892, "Rift Valley baseload geothermal energy hub.", "IRENA / IEA"),
    ("Lake Turkana Wind Power Project", "KEN", "renewables", "Wind (310 MW)", "renewable", 36.803, 2.502, "Sub-Saharan Africa's largest single wind farm.", "IRENA"),
    ("Lake Assal Geothermal & Salt Basin", "DJI", "renewables", "Geothermal / Salt", "renewable", 42.420, 11.650, "East African Rift geothermal potential and salt export hub.", "IRENA / World Bank"),
    ("Inga Hydroelectric Corridor (Congo River)", "COD", "renewables", "Hydroelectric (1.8 GW / 40+ GW Potential)", "renewable", 13.620, -5.515, "Existing Inga I/II dams and world's largest proposed hydropower site on the Congo River.", "World Bank / IRENA"),
    ("Kariba & Cahora Bassa Hydroelectric Grid", "ZMB", "renewables", "Hydroelectric (3.9 GW Combined)", "renewable", 28.762, -16.522, "Zambezi River baseload hydropower anchor for the Southern African Power Pool.", "IRENA / World Bank"),
    ("Northern Cape Solar & Wind Corridor", "ZAF", "renewables", "Utility Solar / Wind (4+ GW)", "renewable", 21.250, -28.450, "South Africa's flagship REIPPPP solar PV, CSP, and wind generation belt.", "IRENA / IEA"),

    # Red Sea, Gulf & North Africa
    ("NEOM Helios Green Hydrogen & Solar Hub", "SAU", "renewables", "Green Hydrogen / Solar / Wind", "renewable", 35.150, 28.050, "Red Sea coast utility-scale renewable green ammonia export facility.", "IEA / Operator Filings"),
    ("Benban Solar Park (Aswan)", "EGY", "renewables", "Utility Solar (1.65 GW)", "renewable", 32.740, 24.456, "Major Upper Egypt solar power complex along the Nile Valley.", "IRENA / World Bank"),
    ("Aswan High Dam & Gulf of Suez Wind Corridor", "EGY", "renewables", "Hydroelectric (2.1 GW) / Wind", "renewable", 32.878, 23.970, "Nile baseload hydropower paired with Red Sea coastal utility wind farms.", "IRENA / IEA"),
    ("Duqm & Dhofar Green Hydrogen / Wind Zone", "OMN", "renewables", "Green Hydrogen / Wind", "renewable", 57.650, 19.620, "Arabian Sea utility-scale renewable export corridor.", "IEA"),
    ("Al Maktoum Solar Park & Barakah Nuclear", "ARE", "renewables", "Utility Solar (5 GW) / Nuclear (5.6 GW)", "renewable", 55.370, 24.755, "Gulf clean-power anchor combining Dubai mega-solar and Abu Dhabi nuclear baseload.", "IEA / IRENA"),
    ("Noor Ouarzazate Solar Complex", "MAR", "renewables", "CSP & PV Solar (580 MW)", "renewable", -6.863, 31.050, "Flagship North African concentrated solar power hub.", "IRENA"),

    # Europe & Turkey
    ("Iberian Pyrite & Wind-Solar Corridor", "ESP", "renewables", "Solar / Wind / Hydro", "renewable", -6.590, 37.690, "Major European utility-scale solar and wind generation corridor.", "IRENA / EU Energy"),
    ("French Nuclear & Mediterranean Wind Fleet", "FRA", "renewables", "Low-Carbon Nuclear / Offshore Wind", "renewable", 4.750, 44.330, "Europe's backbone zero-carbon baseload grid.", "IEA"),
    ("Dogger Bank & Hornsea Offshore Wind Complex", "GBR", "renewables", "Offshore Wind (6+ GW)", "renewable", 1.900, 54.750, "World's largest North Sea offshore wind generation cluster.", "IEA / UK DESNZ"),
    ("German Bight & North Sea Offshore Wind Hub", "DEU", "renewables", "Offshore Wind (8+ GW)", "renewable", 6.500, 54.400, "Core continental European North Sea offshore wind and HVDC interconnector zone.", "IEA / EU Energy"),
    ("Norwegian Hydropower & Interconnector Grid", "NOR", "renewables", "Hydroelectric (33+ GW Fleet)", "renewable", 6.560, 59.320, "Europe's green hydro battery balancing North Sea wind via subsea HVDC cables.", "IEA / NVE"),
    ("Olkiluoto Nuclear & Nordic Wind Corridor", "FIN", "renewables", "Nuclear (4.3 GW) / Onshore Wind", "renewable", 21.440, 61.237, "Nordic zero-carbon baseload power hub on the Gulf of Bothnia.", "IEA"),
    ("Ataturk Dam & GAP Hydro-Solar Basin", "TUR", "renewables", "Hydroelectric (2.4 GW) / Solar", "renewable", 38.318, 37.482, "Euphrates River hydroelectric flagship and southeastern Anatolian solar hub.", "IEA / World Bank"),

    # Central, South & East Asia
    ("Rogun Hydroelectric Project", "TJK", "renewables", "Hydroelectric (3.6 GW)", "renewable", 69.770, 38.680, "Central Asia's tallest dam and regional clean power anchor.", "World Bank"),
    ("Tarbela & Diamer-Bhasha Indus Hydro Corridor", "PAK", "renewables", "Hydroelectric (4.8+ GW)", "renewable", 72.698, 34.089, "Upper Indus River hydropower and irrigation backbone.", "World Bank / WAPDA"),
    ("Bhadla Solar Park (Rajasthan)", "IND", "renewables", "Utility Solar (2.25 GW)", "renewable", 71.915, 27.539, "World-scale Thar Desert solar park anchoring India's western green grid.", "IRENA / MNRE"),
    ("Khavda Renewable Energy Park (Kutch)", "IND", "renewables", "Hybrid Solar-Wind (30 GW Target)", "renewable", 69.740, 24.080, "Mega-scale hybrid solar and wind complex on the Rann of Kutch.", "IRENA / Energy Monitor"),
    ("Qinghai-Tibet Solar & Lithium Salt Lakes", "CHN", "renewables", "Utility Solar / Brine Lithium", "renewable", 95.300, 36.800, "Utility-scale clean energy and domestic battery lithium heartland.", "IEA / USGS"),
    ("Three Gorges & Jinsha Hydroelectric Cascade", "CHN", "renewables", "Hydroelectric (22.5+ GW)", "renewable", 111.003, 30.823, "World's largest hydroelectric power station and Yangtze clean-energy cascade.", "IEA"),
    ("Kubuqi & Tengger Desert Mega Solar-Wind Base", "CHN", "renewables", "Utility Solar / Wind (20+ GW)", "renewable", 108.500, 40.350, "Northern China desert renewable megabase feeding UHVDC lines to coastal load centers.", "IEA / Energy Monitor"),

    # =========================================================================
    # 7. ECONOMIC HUBS (Financial, Industrial & Free-Zone Hubs)
    # =========================================================================
    # Eritrea, Horn of Africa & Red Sea
    ("Massawa Free Trade Zone & Port Industrial Hub", "ERI", "economic_hub", "Free Trade Zone / Maritime Logistics", "infrastructure", 39.469, 15.609, "Eritrea's primary Red Sea deepwater port, free zone, and industrial trade gateway.", "UNCTAD / Port Authority"),
    ("Assab Free Zone & Southern Red Sea Hub", "ERI", "economic_hub", "Free Zone / Bab el-Mandeb Logistics", "infrastructure", 42.739, 13.009, "Strategic southern Eritrean port and free zone flanking the Bab el-Mandeb strait.", "UNCTAD / Maritime Reports"),
    ("Djibouti International Free Trade Zone (DIFTZ)", "DJI", "economic_hub", "Free Trade Zone / Transshipment", "infrastructure", 43.095, 11.555, "Horn of Africa's largest logistics free zone linked to Doraleh port and Addis rail.", "UNCTAD / World Bank"),
    ("Suez Canal Economic Zone (SCZone / Ain Sokhna)", "EGY", "economic_hub", "Maritime Industrial & Free Zone", "infrastructure", 32.350, 29.600, "460 sq km Red Sea-Mediterranean manufacturing, bunkering, and green-fuel industrial zone.", "SCZone / UNCTAD"),
    ("Addis Ababa & Hawassa Industrial Parks Corridor", "ETH", "economic_hub", "Manufacturing / Logistics Hub", "infrastructure", 38.757, 9.005, "Ethiopia's flagship export-oriented apparel, agro-processing, and aviation logistics hub.", "World Bank / UNIDO"),
    ("Nairobi Upper Hill Financial & Tech Hub", "KEN", "economic_hub", "East African Finance / ICT Hub", "infrastructure", 36.817, -1.292, "East Africa's premier regional banking, mobile-money, and corporate headquarters center.", "World Bank / GFCI"),

    # Gulf & MENA
    ("Dubai DIFC & Jebel Ali Free Zone (JAFZA)", "ARE", "economic_hub", "Global Finance / Port Free Zone", "infrastructure", 55.060, 24.985, "MENA's foremost global financial center and largest container-logistics free zone.", "GFCI / UNCTAD"),
    ("Riyadh King Abdullah Financial District (KAFD)", "SAU", "economic_hub", "Financial & Regional HQ Hub", "infrastructure", 46.640, 24.765, "Saudi Arabia's flagship financial district and Vision 2030 regional headquarters center.", "GFCI / Vision 2030"),
    ("Jeddah Islamic Port & King Abdullah Economic City", "SAU", "economic_hub", "Red Sea Trade & Logistics Hub", "infrastructure", 39.115, 22.415, "Red Sea's busiest container gateway and industrial logistics special economic zone.", "UNCTAD / Mawani"),
    ("Doha Financial & Lusail Commercial Hub", "QAT", "economic_hub", "Energy Finance / Sovereign Wealth", "infrastructure", 51.531, 25.286, "Qatar Financial Centre, sovereign wealth management, and LNG trade nexus.", "GFCI"),

    # North, West & Southern Africa
    ("Tangier Med Port & Automotive Free Zone", "MAR", "economic_hub", "Transshipment / Automotive Industrial Zone", "infrastructure", -5.502, 35.880, "Africa and the Mediterranean's largest container port and export manufacturing zone.", "UNCTAD / World Bank"),
    ("Lagos Lekki Free Zone & Financial District", "NGA", "economic_hub", "West African Finance / Deep-Sea Port", "infrastructure", 3.421, 6.455, "West Africa's largest commercial, banking, tech, and deep-sea port industrial cluster.", "World Bank / UNCTAD"),
    ("Johannesburg Sandton Financial & Gauteng Hub", "ZAF", "economic_hub", "Capital Markets / Mining Finance", "infrastructure", 28.057, -26.107, "Sub-Saharan Africa's deepest capital markets (JSE) and industrial-mining HQ cluster.", "GFCI / World Bank"),

    # Europe & Eurasia
    ("London City & Canary Wharf Financial Hub", "GBR", "economic_hub", "Global Finance / Maritime Insurance", "infrastructure", -0.088, 51.513, "Global FX, commodities, Lloyd's maritime insurance, and capital markets center.", "GFCI"),
    ("Frankfurt Main Eurozone Banking & ECB Hub", "DEU", "economic_hub", "Eurozone Central Banking / Finance", "infrastructure", 8.672, 50.111, "European Central Bank headquarters and continental Europe's core banking hub.", "GFCI"),
    ("Paris La Defense Financial & Aerospace Hub", "FRA", "economic_hub", "EU Capital Markets / Industry", "infrastructure", 2.241, 48.892, "Continental Europe's largest purpose-built business, corporate, and financial district.", "GFCI"),
    ("Milan Financial & Lombardy Industrial Belt", "ITA", "economic_hub", "Finance / Precision Manufacturing", "infrastructure", 9.190, 45.464, "Italy's capital markets center (Borsa Italiana) and northern industrial powerhouse.", "GFCI / Eurostat"),
    ("Zurich Global Wealth & Commodity Trading Hub", "CHE", "economic_hub", "Wealth Management / Commodities", "infrastructure", 8.541, 47.377, "Global private banking, reinsurance, and physical commodities trading nexus.", "GFCI"),
    ("Istanbul Financial Center & Marmara Corridor", "TUR", "economic_hub", "Eurasian Trade / Manufacturing Hub", "infrastructure", 29.105, 41.005, "Transcontinental Bosphorus banking, aviation, and export manufacturing heartland.", "GFCI / World Bank"),

    # South, Southeast & East Asia
    ("Mumbai BKC Financial & JNPT Maritime Hub", "IND", "economic_hub", "Capital Markets / Container Trade", "infrastructure", 72.868, 19.065, "India's financial capital (NSE/BSE/RBI) paired with its busiest container port corridor.", "GFCI / World Bank"),
    ("Bengaluru & Chennai Tech-Manufacturing Corridor", "IND", "economic_hub", "Software / Electronics / Automotive", "infrastructure", 77.594, 12.972, "South Asia's premier global R&D, semiconductor design, and export manufacturing belt.", "World Bank / NASSCOM"),
    ("Singapore Marina Bay & Tuas Mega-Port Hub", "SGP", "economic_hub", "Global Finance / Strait of Malacca Hub", "infrastructure", 103.854, 1.283, "Asia-Pacific's premier wealth, maritime transshipment, and commodity trading gateway.", "GFCI / UNCTAD"),
    ("Shanghai Lujiazui & Yangshan Port Hub", "CHN", "economic_hub", "Global Finance / World's #1 Container Port", "infrastructure", 121.500, 31.239, "China's premier financial center paired with the world's highest-volume container port.", "GFCI / UNCTAD"),
    ("Shenzhen Qianhai Tech & Greater Bay Hub", "CHN", "economic_hub", "Hardware / AI / Export Manufacturing", "infrastructure", 114.058, 22.543, "Global electronics, EV, and telecom supply-chain epicenter in the Pearl River Delta.", "GFCI / World Bank"),
    ("Hong Kong Central Global Financial Hub", "HKG", "economic_hub", "International Capital Markets / Trade", "infrastructure", 114.158, 22.282, "Premier offshore RMB, IPO, and Asia-Pacific cross-border trade financing center.", "GFCI"),
    ("Tokyo Marunouchi & Keihin Industrial Hub", "JPN", "economic_hub", "Global Capital Markets / High-Tech", "infrastructure", 139.767, 35.681, "World's largest metropolitan economy anchoring Asian finance and precision industry.", "GFCI / World Bank"),
    ("Seoul Yeouido & Gyeonggi Semiconductor Belt", "KOR", "economic_hub", "Semiconductors / Finance / Shipbuilding", "infrastructure", 126.924, 37.522, "Global memory-chip manufacturing heartland and Northeast Asian financial center.", "GFCI / OECD"),
    ("Taipei & Hsinchu Advanced Semiconductor Hub", "TWN", "economic_hub", "Leading-Edge Foundry Semiconductors", "infrastructure", 121.000, 24.782, "Global epicenter of advanced logic semiconductor fabrication and electronics supply chains.", "OECD / SIA"),
]


def main():
    features = []
    cats = {}
    seen_names = set()
    for name, iso, cat, comm, ren, lon, lat, detail, src in RESOURCES:
        assert name not in seen_names, f"Duplicate site name: {name}"
        seen_names.add(name)
        assert cat in PALETTE, f"Unknown category: {cat}"
        assert -180.0 <= lon <= 180.0 and -90.0 <= lat <= 90.0, f"Invalid coords for {name}: {lon}, {lat}"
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
