# Red Sea Intelligence — Harbor Ink Brand Icon System (`docs/BRAND_ICON_SYSTEM.md`)

All map overlays, Codex sprints, and Antigravity modules MUST use the unified **Harbor Ink** SVG icon registry instead of unstyled generic circles.

## Brand Palette Tokens (`assets/brand/brand-tokens.css`)
- **Obsidian Ink (Stroke / Dark Ground):** `#0B0F14`
- **Harbor Paper (Light Contrast Halo):** `#F8FAFC`
- **Oxblood Red (Maritime Chokepoints / Military Strikes / Military Air):** `#AE3929` / `#EF4444`
- **Harbor Teal (Sociological Hubs / Commercial Maritime / Verified Accent):** `#2DD4BF`
- **Signal Amber (Foreign Military Bases / Naval Patrols / Caution):** `#F59E0B`
- **Steel Blue (Domestic Military Bases / Commercial Aviation):** `#38BDF8`
- **Sovereign Violet (Disputed Territories):** `#A855F7`
- **Mineral Gold / Clean Emerald (Critical Minerals / Renewables):** `#EAB308` / `#10B981`

## Registered MapLibre Icon IDs (`web/js/rsi-groundline-ux.js`)
| Icon ID | Meaning | Dimension | Min Zoom |
| :--- | :--- | :--- | :--- |
| `rsi-base-dom` | Domestic Military Base (Shield) | Military | `z >= 4.0` |
| `rsi-base-fgn` | Foreign Military Base (Amber Diamond) | Military | `z >= 4.0` |
| `rsi-chokepoint` | Strategic Maritime Chokepoint (Oxblood Diamond) | Economic, Military | `z >= 2.6` |
| `rsi-disputed` | Disputed Territory (Violet Hexagon) | Political, Military | `z >= 3.8` |
| `rsi-mineral` | Critical Mineral / Hydrocarbon Site (Gold Crystal) | Economic & Trade | `z >= 3.4` |
| `rsi-renewable` | Renewable / Hydro / Green Hydrogen Hub (Emerald Bolt) | Economic & Trade | `z >= 3.4` |
| `rsi-refugee` | Refugee / IDP Humanitarian Hub (Teal Shelter Chevron) | Sociological | `z >= 3.4` |
| `rsi-air-mil` | Military / State Airlift / ISR Aircraft (Heading-Rotated) | Military | `z >= 4.4` |
| `rsi-air-com` | Commercial Aviation Track (Heading-Rotated) | Economic & Trade | `z >= 4.4` |
| `rsi-sea-nav` | Naval / Government / Patrol Vessel (Heading-Rotated) | Military | `z >= 4.6` |
| `rsi-sea-com` | Commercial Cargo / Tanker / Bulk Vessel (Heading-Rotated) | Economic & Trade | `z >= 4.6` |

## Strict Dimension Separation & Progressive Zoom Rules
1. **Never render Military control polygons on `Economic & Trade` or `Sociological`.**
2. **Never dump granular point layers at global zoom (`z < 3.4`).** Keep the 3D globe crisp and executive-readable when zoomed out.
3. **Scope `Weapons` and `Strikes` controls strictly to the `Military` dimension.**
4. **Never display the confusing `Split` control button;** show `Include Unverified Field Claims (OSINT)` strictly under `De Facto (Operational Pockets)` (hidden under `De Jure (Sovereign)`).
