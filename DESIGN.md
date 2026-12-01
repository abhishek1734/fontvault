# DESIGN.md --- Fontpair-inspired typography discovery

## 1. Objective and reference

Build a typography discovery experience with the visual character of https://fontpair.co/: approachable, typography-led, editorial, curated, and easy to browse. For FontVault, retain its own brand, content, routes, and existing functionality. Do not copy third-party logos, proprietary assets, or marketing copy.

**Evidence boundary:** The reference homepage was inspected through its publicly indexed text on 2 December 2026. Its navigation, content hierarchy, and popular pairing examples were verified. Rendered screenshots and computed CSS were not available in this inspection. The tokens below are proposed implementation defaults, not measured Fontpair values. Before implementation, if browser access is available, capture the reference at 1440, 768, and 390 px and inspect computed CSS; replace proposed tokens with verified visual values where appropriate.

## 2. Art direction

-   Typography is the primary visual material. Use live HTML text rather than rasterized specimens.
-   Aim for a warm, independent design-tool feel: quiet chrome, spacious compositions, and expressive type specimens.
-   Prefer flat surfaces, restrained borders, and individually composed specimen cards. Avoid generic SaaS gradients, glassmorphism, excessive pill shapes, heavy shadows, and decorative stock imagery.
-   Use contrast through scale, weight, type classification, and intentional color combinations.

## 3. Proposed design tokens

``` css
:root {
  --canvas: #FAF9F6;
  --surface: #FFFFFF;
  --ink: #20201E;
  --muted: #686862;
  --line: #E5E3DD;
  --accent: #262622;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --container: 1200px;
  --gutter: 32px;
  --font-ui: 'Inter', Arial, sans-serif;
  --font-display: 'Inter', Arial, sans-serif;
}
```

These are provisional values. Use a 4px base spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 80, 96, 128. Suggested specimen palettes: cream/charcoal, pale lavender/deep plum, butter yellow/dark brown, muted sage/forest, pale blue/navy, blush/burgundy. Ensure accessible contrast when assigning text colors.

## 4. Typography system

  Role               Desktop    Mobile     Weight / line height
  ------------------ ---------- ---------- ----------------------
  Hero               64--76px   38--44px   600 / 1.04
  Section heading    36--44px   28--32px   600 / 1.15
  Card title         16px       16px       600 / 1.4
  Body               16--18px   16px       400 / 1.55
  Metadata           12--13px   12--13px   500 / 1.4
  Specimen heading   36--56px   30--42px   font-dependent / 1.1
  Specimen body      15--18px   14--16px   font-dependent / 1.5

Use modest negative tracking on large UI headings only. Preserve the natural metrics of displayed fonts. Load only the weights actually used.

## 5. Homepage architecture

Reference navigation: Pairings, Fonts, Font alternatives, Pricing. Reference content hierarchy: introductory hero, font discovery tools, pairing tools, free-font curation, full-library access, popular pairings, footer. Adapt this hierarchy to existing FontVault features; do not advertise unavailable features or fabricate inventory counts.

### Header

Centered max-width container, approximately 72px tall. Wordmark on left; navigation alongside or centered; existing account or primary action on right. Use a subtle separator only if needed. Mobile: accessible menu button and compact wordmark. Suggested nav states: default, active, hover, keyboard focus.

### Hero

Centered editorial headline, maximum width 850px, generous vertical breathing room. Short supporting copy at maximum 620px. A clear browse action and optional secondary action for actual available features. Beneath, show a small curated specimen composition rather than unrelated illustrations. Suggested original copy: "Find type that works beautifully together." Avoid duplicating reference marketing copy.

### Discovery and feature sections

Use alternating text and specimen demonstrations or a clean grid of feature previews. Show actual product UI: font search, pairing preview, filtering, and saved collections only if supported. Each block should communicate one feature. Keep section spacing consistent. Do not use generic icon-heavy feature cards.

### Popular pairings

Use a three-column desktop grid, two columns on tablet, one column on narrow mobile. Suggested gap 20--24px. Initial examples for testing: Gloock + Inter; Epilogue + Baskervville; Bitter + Raleway; Archivo + IBM Plex Mono; PT Serif + Lato; SUSE Mono + SUSE; Karla + Inconsolata; Libre Franklin + Eczar. These examples are listed by the reference; load fonts from legitimate sources and verify availability/licensing.

### Footer

Simple grouped navigation with existing resources, product pages, and legal links. Include color palettes or fonts-in-use only when real routes exist. No fake links.

## 6. Pairing card component

-   Structure: specimen panel, followed by compact metadata/action row.
-   Preview panel: suggested aspect ratio 4:3; padding 28--36px; curated background and text colors; an expressive heading in font A plus a meaningful short paragraph in font B.
-   Vary specimen alignment and type scale intentionally while maintaining a consistent card footprint.
-   Metadata: font names, category where known, save action if implemented. Whole card navigates to its detail page; nested buttons must not trigger navigation.
-   Hover: subtle border or 2px lift, 150--200ms; no layout shift. Focus-visible outline must remain clear. Respect reduced-motion preferences.
-   Use distinct original sample copy per card, not repeated lorem ipsum or copied reference specimens.

## 7. Browse and detail experiences

**Pairings index:** page title, search, existing category filters, clear-results control, count from real data, responsive specimen grid. Provide useful empty, loading, and error states. Keep filters keyboard accessible and reflect state in URL when compatible with existing routing.

**Fonts index:** use live font previews; show name, classification, and available weights from actual data. Preview text input may update specimens globally; debounce expensive work. Do not load every font on initial render.

**Pairing detail:** large live specimen, font names and individual links, sample heading/body controls, optional color and size controls, and related pairings. Save, copy, or remix only when connected to real functionality. Provide reset and accessible input labels.

## 8. Responsive layout

  Width         Container padding   Pairing columns   Section spacing
  ------------- ------------------- ----------------- -----------------
  \>=1200px     32--48px            3                 96--128px
  768--1199px   24px                2                 72--96px
  \<768px       16--20px            1                 48--72px

Use fluid typography (clamp), wrapping controls, and no horizontal overflow at 320px. Maintain minimum 44px touch targets. Avoid fixed-height text containers that clip font specimens.

## 9. Engineering constraints for the AI agent

1.  Inspect the existing repository, package manifest, routes, design tokens, components, and data model before editing. Preserve the current framework and working integrations.
2.  If browser capability exists, inspect the reference homepage, pairings listing, and detail pages at desktop and mobile sizes. Record observed colors, spacing, fonts, borders, and layout to refine the provisional tokens. Do not claim pixel accuracy without this step.
3.  Implement shared tokens and reusable Header, Footer, PairingCard, FontCard, FilterBar, and Specimen components. Reuse existing equivalents where possible.
4.  Preserve existing search, saved items, SEO metadata, analytics, environment variables, and API integrations. Do not expose secrets, add paid services, or alter authentication without approval.
5.  Use semantic landmarks, logical headings, keyboard navigation, focus rings, WCAG AA contrast for functional UI, and reduced-motion support. Use appropriate font fallback and `font-display: swap`; lazy-load specimen fonts near viewport.
6.  Test at 1440, 1024, 768, 390 and 320px. Verify links, filters, loading states, keyboard interaction, and existing functionality. Run existing lint/typecheck/build commands. Do not deploy or push automatically.

## 10. Acceptance checklist

-   [ ] Visual hierarchy and calm editorial character are consistent across pages.
-   [ ] Live font specimens are the dominant visual element.
-   [ ] Reference-inspired layout is refined against real screenshots where available.
-   [ ] FontVault branding and original content remain intact.
-   [ ] All controls work; no placeholder claims or dead links.
-   [ ] No horizontal overflow, clipped specimens, or inaccessible interactions.
-   [ ] Existing functionality and build pass checks.
-   [ ] Final handoff lists changed files, test results, and any unverified visual differences.

## Source

https://fontpair.co/ --- homepage text inspected 2 December 2026. All numerical design values in this document are proposed defaults unless the implementing agent subsequently verifies them in a rendered browser.
