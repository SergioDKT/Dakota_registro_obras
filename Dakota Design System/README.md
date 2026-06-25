# Dakota Design System

A design system for **Dakota PIM** — the Product Information Management web application for **Grupo Empresarial Dakota Península Ibérica, S.L.U.** (`www.dakota.eu/es/`, `info@dakotaspain.com`).

Dakota manufactures industrial construction components: adjustable polypropylene pedestals ("plots"), levellers, accessories and related building/paving systems. Their flagship range is **Arkimede®** — telescopic supports for raised exterior flooring, decking, terraces, pool surrounds, rooftop gardens and commercial spaces.

The PIM application is an internal/B2B catalog used by Dakota's commercial and technical teams to manage product references, technical sheets ("fichas técnicas"), accessories, installation manuals and compatibility tables.

## Source materials

This system was built from a single source:

- `uploads/dakota_arkimede_18.pdf` — *Concept · Ficha Técnica · Dakota Arkimede 18* (9 pages, code `FT10002`, version `2026/03`). This is the product brief and visual reference. The PDF includes:
  - Cover with hero product photo (page 1)
  - Two product variants — `TER09-1145/4A2M` (2 mm) and `TER09-1145/4A4M` (4 mm) — with measures, technical characteristics, material, quantities (pages 2)
  - Technical drawings: top view, side view, extended side view (page 3)
  - Application areas, load test data, temperature range (page 4)
  - Accessories: extenders (`TER09-1145/P9`), self-levelling heads (`TER09-1142TB2/4`), anti-noise gasket (`TER09-1143/G`) (pages 5–7)
  - Installation manual — step-by-step diagrams (page 8)
  - Accessories specification table (page 9)

No codebase, Figma file or existing UI was provided — the PIM application UI was inferred from the product brief and the requested system spec ("High-Tech Industrial Minimalism").

## Product catalog (vocabulary)

| Term | Meaning |
|---|---|
| **Sección** | Top-level taxonomy. Example: `Building` |
| **Familia** | Sub-taxonomy. Example: `Paving` |
| **Soporte / Plot** | A pedestal — the core product class |
| **Ficha técnica** | Technical datasheet (PDF) — every product has one with code `FT#####` |
| **Referencia** | SKU-style code, e.g. `TER09-1145/4A2M` |
| **U.M.** | Unidad de medida — "und." (units), Kg, mm, etc. |
| **Caja / Palet** | Box / pallet packaging quantities |

## Brand voice

- Spanish (Castellano, Iberian). Formal "nosotros" plural, never tú/usted directly.
- Technical and dense. Every product specification is a number with units: `18 mm`, `800 Kg`, `-40°C`, `1.350 und`.
- Honest and slightly dry — e.g. *"Desaconsejamos la utilización de maquinarias de limpieza de gran tamaño."*
- Trademark discipline: `Arkimede®` is always written with the `®` and italicised in editorial copy.
- No emoji, no exclamation marks, no marketing fluff.

## Index

```
README.md                  ← this file — context, content, visual foundations, iconography
SKILL.md                   ← agent-skill manifest for Claude Code compatibility
colors_and_type.css        ← design tokens (CSS custom properties)
components/                ← exported React components (window.DakotaDesignSystem_019e30)
  Button.jsx / .d.ts       ← primary / secondary / ghost actions
  Badge.jsx / .d.ts        ← category badges + tag chips
  SpecBlock.jsx / .d.ts    ← icon · label · mono-value technical spec
  ProductCard.jsx / .d.ts  ← catalog card (plinth, badge, ref, FT footer)
  components.html          ← @dsCard live preview of the library
preview/                   ← Design System tab cards
  colors-*.html            ← palettes
  type-*.html              ← typography specimens
  spacing-*.html           ← radii, shadow, spacing
  components-*.html        ← buttons, inputs, chips, cards, table
  brand-logo.html          ← Dakota wordmark
  brand-iconography.html   ← icon set preview
assets/
  logo-dakota.svg          ← brand wordmark
  icons/                   ← line-icon set (1.5px stroke)
  product-plot-*.svg       ← Arkimede top / side views
ui_kits/pim/
  index.html               ← clickable PIM prototype (catalog + detail + manual)
  *.jsx                    ← prototype-only React components (not bundled)
```

## Exported components

Four reusable components compile into `_ds_bundle.js`, reachable at `window.DakotaDesignSystem_019e30`
(`const { Button } = window.DakotaDesignSystem_019e30`). All use the `--dk-*` tokens from
`colors_and_type.css`, so link that stylesheet on any page that mounts them. Live preview:
`components/components.html`.

| Component | Purpose | Key props |
|---|---|---|
| `Button` | Primary / secondary / ghost action | `variant`, `size`, `icon` |
| `Badge` | Category badge or tag chip | `kind`, `tone` |
| `SpecBlock` | Technical spec: icon · label · mono value | `icon`, `label`, `value` |
| `ProductCard` | Catalog card (plinth, badge, ref, FT footer) | `category`, `title`, `reference`, `image` |

The `ui_kits/pim/*.jsx` files are a self-contained prototype (Babel + `window` globals) and are
intentionally NOT part of the bundle.

## Content fundamentals, visual foundations, iconography

See sections below.

---

# CONTENT FUNDAMENTALS

### Language
- **Spanish (Castellano)**, peninsular variant.
- All UI strings, product copy, and technical labels are in Spanish.
- English never appears except for trademarks and section codes (`PAVING`, `BUILDING`).

### Voice & tone
- **Technical, precise, declarative.** Sentences are short and noun-heavy.
- **First person plural** when the company speaks: *"Desaconsejamos…"*, *"Hemos utilizado…"*.
- **No address to the reader** — no "tú", "usted", "you". Instructions are written as required actions: *"Será necesario retirar las pestañas…"*.
- **No marketing adjectives.** "High quality" is shown by a number, not a word.

### Casing
- **Section labels** (category badges): ALL CAPS — `PAVING`, `BUILDING`, `CABEZA FIJA`.
- **Field labels**: Title Case or sentence case — `Altura mínima`, `Carga soportada`.
- **Product names**: as-is with brand register marks — `Arkimede® 18`, never lowercased.
- **Technical codes**: as-is, never reformatted — `TER09-1145/4A2M`, `FT10002`.

### Numbers & units
- European number formatting: thousand separator `.`, decimal `,` — e.g. `1.350 und`, `0,154 Kg`.
- Always a non-breaking space between value and unit: `18 mm`, `800 Kg`, `-40°C`.
- Ranges with en-dash and units repeated only on the right: `18–36 mm`, `-40°C a +80°C`.

### Examples (verbatim from the source PDF)
- *"Soporte regulable en polipropileno para pavimento elevado exterior y decking, con sistema modular, drenaje integrado y cabezales adaptables."*
- *"Polipropileno reciclado de alta calidad, resistente a los agentes atmosféricos y químicos."*
- *"Esta ficha técnica reemplaza y cancela las anteriores."*

### Emoji & decorative characters
- **Never used.** No emoji anywhere — UI, copy, marketing.
- Decorative unicode rules (`____`) appear in the source PDF as section separators; in the digital UI these are replaced by a 1 px `#E5E5E5` rule.

---

# VISUAL FOUNDATIONS

### Aesthetic
**High-Tech Industrial Minimalism.** Think: aerospace datasheet, architecture monograph, technical drawing. Calm, white, gridded. Authority comes from precision and whitespace, not color or ornament.

### Color
- **Background** — pure white `#FFFFFF` is the default surface. `#F9F9F9` ("off-white" / `bg-2`) for section backgrounds, table headers, image plinths.
- **Primary** — Dakota Blue `#005496`. Used sparingly: primary buttons, active links, active tabs, key action icons. Never used as a background fill on large areas.
- **Text** — `#111111` for titles, `#333333` for body, `#8899A6` (greyish blue) for secondary labels, captions, icon defaults.
- **Lines** — `#E5E5E5` for dividers and card borders. Always 1 px, never thicker.
- **Semantic** — kept minimal: `#1F8A4C` success, `#B5651D` warning, `#B23A2E` error. Used only as text/icon color or thin status bars; never as a flood fill.

### Typography
- **Geist Sans** — primary UI typeface. Used for everything except technical codes and numbers.
- **Geist Mono** — used **exclusively** for technical strings: SKUs (`TER09-1145/4A2M`), datasheet IDs (`FT10002`), measured values displayed as data (`1.350 und`, `-40°C`).
- The contrast Sans/Mono is the system's strongest semantic signal — at a glance you can tell *what is a name* from *what is a number*.
- Weights used: 400 (Regular), 500 (Medium), 600 (Semibold), 700 (Bold). Light/Thin are not used.
- **Tracking**: tightened slightly on display sizes (-0.01em), normal on body, +0.05em on the ALL-CAPS section labels.

### Backgrounds
- Always flat. No gradients. No images-as-background. No patterns.
- Product imagery sits on a `#F9F9F9` plinth — a clean grey rectangle that frames the photo without competing.

### Layout
- Generous whitespace. Cards have at least 24 px internal padding.
- 12-column grid with a 24 px gutter for app layouts.
- Section headers sit on their own line, left-aligned, often with a thin horizontal rule below at `#E5E5E5`.

### Borders & radii
- Corner radius is `4 px` everywhere — buttons, cards, inputs, chips. Never larger, never smaller. The only exception is full-circle avatars/dots.
- Borders are 1 px `#E5E5E5` (default) or 1 px `#005496` (active/focus state).

### Shadows
- One shadow only: `0 1px 2px rgba(17, 17, 17, 0.04), 0 2px 8px rgba(17, 17, 17, 0.04)` — barely visible. Cards "float" rather than pop.
- A second `elev-2` exists for modals/menus: `0 4px 16px rgba(17, 17, 17, 0.06)`.

### Animation
- All transitions are 150 ms ease-out — no bouncing, no spring.
- Hover states: lighten background by ~3%, never change shape or scale.
- Press: a 1 px inset border in `#005496`, no scale.
- Active links: blue underline with 2 px offset.
- Page transitions: instant, no fades.

### Hover / press / focus
- **Hover** on buttons: `#003F73` (Dakota Blue darker). On secondary buttons: `#F4F4F4` background.
- **Press**: 1 px inset border, no scale or translate.
- **Focus**: 2 px `#005496` outline at 2 px offset. Never custom shadow rings.

### Transparency & blur
- Not used. The system is opaque. The only translucency is the modal scrim: `rgba(17, 17, 17, 0.32)`, no blur.

### Imagery
- Product photography: a single product on `#F9F9F9`, soft single-direction shadow, centered. No staging, no lifestyle.
- Technical diagrams: black 1 px line on white, measurements in Geist Mono.

### Cards
- 1 px `#E5E5E5` border, 4 px radius, white background, the soft shadow above.
- Internal structure: top plinth (image, `#F9F9F9`) → padded body (title, code, meta) → optional footer (button).

### Tables
- Header row: `#F9F9F9` background, `#111111` text, 600 weight.
- Body rows: white, 1 px `#E5E5E5` divider between rows.
- Code column always in Geist Mono.

---

# ICONOGRAPHY

- **Style:** linear / outline only, **1.5 px stroke**, square caps, square joins where possible. No filled glyphs. Two colors used: `#8899A6` (default / inactive) and `#005496` (active / primary).
- **Format:** SVG, 24×24 viewBox by default. Stored in `assets/icons/` as individual files. Each icon is a single `<svg>` with `stroke="currentColor"` so it can inherit color via CSS.
- **No icon font.** No emoji as icon. No unicode glyphs used as icons.
- **Substitution flag:** Where the project didn't ship an icon, the closest **Lucide** match was used (Lucide is the open-source icon library most aligned with the Dakota stroke style). All icons in `assets/icons/` are hand-redrawn approximations matching Lucide's grammar — if Dakota has an in-house icon set, **swap these out**.
- **Usage:** icons appear next to specs (ruler + "Altura"), next to actions (download + "Descargar PDF"), and as inactive filter accents. Icons are never decorative — every icon labels a value or action.
- **Logos:** the Dakota wordmark is stored in `assets/logo-dakota.svg`. **This is a typographic placeholder** — the real logo was not supplied. Replace before production.

---

# CAVEATS & SUBSTITUTIONS

- **Logo:** placeholder wordmark — needs the real Dakota brand mark.
- **Fonts:** Geist & Geist Mono loaded from CDN (Google Fonts). If your team uses self-hosted variable Geist, drop the `.woff2` files into `fonts/` and update `colors_and_type.css`.
- **Product imagery:** the PDF photos couldn't be extracted in time; product cards use minimal SVG placeholders rendering the plot's top-view geometry. Real product photography should replace these.
- **Iconography:** stroke icons drawn from the Lucide vocabulary — substitute if Dakota has an internal set.
