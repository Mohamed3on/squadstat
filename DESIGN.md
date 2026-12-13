---
name: SquadStat
description: Football analytics set like an analyst's terminal. Near-black surfaces, hairline borders, mono figures, and colour only where it signals.
colors:
  bg-base: "#080a0c"
  bg-elevated: "#0d1117"
  bg-card: "#161b22"
  bg-card-hover: "#1c232d"
  text-primary: "#f0f6fc"
  text-secondary: "#8b949e"
  text-muted: "#7d8590"
  border-subtle: "rgba(240, 246, 252, 0.1)"
  border-medium: "rgba(240, 246, 252, 0.15)"
  accent-hot: "#00ff87"
  accent-hot-glow: "rgba(0, 255, 135, 0.15)"
  accent-hot-border: "rgba(0, 255, 135, 0.2)"
  accent-cold: "#ff4757"
  accent-cold-soft: "#ff6b7a"
  accent-cold-glow: "rgba(255, 71, 87, 0.15)"
  accent-cold-border: "rgba(255, 71, 87, 0.2)"
  accent-blue: "#58a6ff"
  accent-gold: "#ffd700"
typography:
  display:
    fontFamily: "Geist Pixel Square, monospace"
    fontSize: "3.75rem"
    fontWeight: 400
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Geist Pixel Square, monospace"
    fontSize: "1.875rem"
    fontWeight: 400
    lineHeight: 1.2
  title:
    fontFamily: "Geist Sans, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "Geist Sans, system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "Geist Sans, system-ui, -apple-system, sans-serif"
    fontSize: "0.625rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0.18em"
  data:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    letterSpacing: "-0.02em"
    fontFeature: '"tnum" on, "lnum" on'
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  2xl: "16px"
  full: "9999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "6": "24px"
  "8": "32px"
  "12": "48px"
  "16": "64px"
components:
  button-primary:
    backgroundColor: "{colors.accent-hot}"
    textColor: "{colors.bg-base}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "8px 16px"
    height: "40px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.lg}"
    padding: "8px 16px"
    height: "40px"
  button-outline-hover:
    backgroundColor: "{colors.bg-elevated}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.text-muted}"
    rounded: "{rounded.lg}"
    size: "32px"
  button-ghost-hover:
    backgroundColor: "{colors.bg-elevated}"
    textColor: "{colors.text-primary}"
  input:
    backgroundColor: "{colors.bg-elevated}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "8px 12px"
    height: "40px"
  card:
    backgroundColor: "{colors.bg-card}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.xl}"
    padding: "24px"
  list-row:
    backgroundColor: "{colors.bg-elevated}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.xl}"
    padding: "10px"
  list-row-hover:
    backgroundColor: "{colors.bg-card-hover}"
  segment:
    backgroundColor: "transparent"
    textColor: "{colors.text-muted}"
    padding: "4px 10px"
    height: "36px"
  segment-on:
    backgroundColor: "{colors.bg-elevated}"
    textColor: "{colors.text-primary}"
  tab-list:
    backgroundColor: "{colors.bg-elevated}"
    rounded: "{rounded.lg}"
    padding: "4px"
    height: "40px"
  tab-active:
    backgroundColor: "{colors.bg-card}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
  pill-hot:
    backgroundColor: "{colors.accent-hot-glow}"
    textColor: "{colors.accent-hot}"
    rounded: "{rounded.full}"
    padding: "2px 6px"
  pill-cold:
    backgroundColor: "{colors.accent-cold-glow}"
    textColor: "{colors.accent-cold}"
    rounded: "{rounded.full}"
    padding: "2px 6px"
  rank-chip:
    backgroundColor: "{colors.bg-elevated}"
    textColor: "{colors.text-muted}"
    typography: "{typography.data}"
    rounded: "{rounded.lg}"
    size: "32px"
  rank-chip-top:
    backgroundColor: "{colors.bg-card-hover}"
    textColor: "{colors.text-primary}"
    typography: "{typography.data}"
    rounded: "{rounded.lg}"
    size: "32px"
  table-header:
    backgroundColor: "rgba(0, 0, 0, 0.2)"
    textColor: "{colors.text-muted}"
    typography: "{typography.label}"
    padding: "8px 12px"
---

# Design System: SquadStat

<!-- impeccable:design-map -->

Name: SquadStat
Colors: primary: accent-hot #00ff87; secondary: accent-cold #ff4757; tertiary: accent-blue #58a6ff; neutral: bg-base #080a0c; primary: accent-hot-glow rgba(0, 255, 135, 0.15) (+13 more in the sidecar)
Fonts: Geist Pixel Square (display, headline); Geist Sans (title, body, label); Geist Mono (data)
Spacing: 1 4px, 2 8px, 3 12px, 4 16px, 6 24px, 8 32px, 12 48px, 16 64px
Radius: sm 4px, md 6px, lg 8px, xl 12px, 2xl 16px, full 9999px
North Star: "The Analyst's Terminal"
Rules:

- The Signal-Only Rule. Colour means something or it isn't there.
- The Good-Is-Green Rule. Green marks the better outcome and red the worse, whichever way the
- The Tokens-Only Rule. Every colour comes from a token in `globals.css`, with opacity
- The Mono Figures Rule. Every number (money, percentages, counts, ranks, scores) is set in
- The Pixel Heads Rule. Page and section headings use Pixel.
- The Flat-By-Default Rule. Surfaces are flat at rest.
- The One Focus Rule. Keyboard focus looks the same everywhere: a 2px Clear Sky Blue outline, 2px
  Elevation:
- Action glow: 0 0 40px rgba(0, 255, 135, 0.1)
- Hover lift: 0 8px 30px rgba(0, 0, 0, 0.3)
  Don't:
- Don't look like a betting app: no neon odds tables, casino urgency, or flashing calls to
- Don't look like a sports-news portal: no ad slots, autoplay, or walls of headlines.
- Don't look like a corporate BI tool: no enterprise-grey controls, cluttered charts, or heavy
- Don't look like a generic SaaS template: no pastel gradients, rounded blobs, or stock
- Don't use gradient text, radial colour washes, or an eyebrow label above a heading.
- Don't reach for raw Tailwind palette hues.
- Don't use drop shadows to show layering.
- Don't bold numbers, or set large headings in bold Sans.
- Don't add colour for decoration.
  Do:
- Do set every number in `font-value` (Geist Mono, tabular digits) at regular weight.
- Do set page and section headings in Geist Pixel Square.
- Do build depth from the four surfaces and hairlines: `border-subtle` at rest,
- Do give green to the better outcome and red to the worse, consistently within a page.
- Do tell categories apart with a label, weight, greyscale tone or icon, never a hue.
- Do reserve the green fill and its glow for the page's main action.
- (+2 more)
  Map: components/FeedPanel.tsx
  Full: .impeccable/design-full.md (read a section when you need its detail)
