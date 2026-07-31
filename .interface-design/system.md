# Vantory v2 — Design System

Ported from v1 (`client/src`). v2 continues this language rather than
re-deriving it — treat this file as decisions already made.

## Direction & feel
Dark-mode-first SaaS console for inventory/supply-chain management.
"Control room glass panel" — precise and technical, warmed only by a
single cyan accent (scanner/terminal glow), not decorative color.

## Domain vocabulary
Stock levels, SKUs, restock cycles, suppliers/vendors, purchase orders,
warehouse shelves, ledger entries, invoices.

## Color world
- `zinc-950` — base surface (warehouse-at-night concrete)
- `cyan-400` / `cyan-500` / `cyan-600` — brand accent, primary actions, focus rings
- `amber-400/500` — caution / demo-mode notices
- `emerald-400/500` — success / in-stock states
- `violet-400/500` — roles / access control
- `red-400/500` — errors, destructive actions

No other accent colors. One brand color (cyan) used with intention; the
rest are semantic only.

## Signature elements
- Layered radial glow orbs (`blur-[60-100px]`, opacity 0.02–0.07) + faint
  1px grid pattern + SVG fractal-noise overlay, stacked behind content.
- Glass card: `border-zinc-800/60`, gradient fill
  `from-zinc-900 via-zinc-900 to-zinc-900/80`, with a top AND bottom
  1px hairline gradient accent line (`via-cyan-500/50` top, `via-cyan-500/20` bottom).
- Logo monogram: 9x9 rounded box, gradient ring (`from-cyan-500/30 to-cyan-600/10`),
  inset zinc-950 fill, mono "V" glyph in cyan-400.

Reuse these three — don't invent a new background treatment per page.

## Depth strategy
Borders + soft glow, **not** layered shadows. `border-zinc-800/60` /
`border-zinc-700` is the primary separator. Shadows only on primary CTAs
(`shadow-cyan-500/25` → `/40` on hover) and the card itself
(`shadow-2xl shadow-black/50`). Don't add drop shadows elsewhere.

## Spacing & radius
Tailwind default 4px scale. Cards/panels: `rounded-2xl`. Inputs/buttons:
`rounded-xl`. Small chips/badges: `rounded-lg` or `rounded-full`.

## Typography
- UI/body: Work Sans (`--font-work-sans`, weights 400/500/600/700)
- Numeric/mono/logo glyph: `font-mono` (SF Mono/Consolas/Monaco)
- Headings: bold, tight tracking (`tracking-tight`)
- Body/labels: `text-zinc-400` (muted) / `text-zinc-300` (label) / `text-white` (primary)

## Motion
**v2's core goal is mobile performance, not just a visual refresh — this
governs motion more than aesthetics do.** v1 (`client/src`) uses heavy
staggered entrance animations everywhere (per-card/per-row `slide-in-*`
with cascading `animationDelay`, `animate-ping` pulses on alerts, etc.).
v2 deliberately does NOT port this wholesale — cheap on desktop, costly
on mobile (extra composited layers, repaints, battery/GPU cost multiplied
across many staggered elements).

- **Marketing/landing pages** (`HeroSection`, `Navigation`, login) may
  keep the one-time staggered fade/slide entrance ported from v1 — it
  runs once per page load, not per-interaction, so the cost is bounded.
- **App/dashboard interior pages** (anything behind `/dashboard`) default
  to minimal motion: at most one page-level `fade-in` (no stagger, no
  slide), hover/focus transitions only (~150-200ms, color/border/opacity,
  never transform+blur together), and no looping/pulsing effects
  (`animate-ping`, `animate-pulse` on non-loading content). Chart libraries'
  own brief one-time draw-in (e.g. Recharts `animationDuration={400}`) is
  fine since it's a single paint, not a repeating effect.
- No bounce/spring easing anywhere.

Data-fetching strategy is expected to diverge from v1 for the same
underlying reason (avoid client-fetch waterfalls on slow mobile
networks) — that's a separate, larger architectural question from
motion, tracked outside this file.

## States
- Focus: `border-cyan-500/50 ring-2 ring-cyan-500/20`, icon recolors to `cyan-400`
- Disabled/loading buttons: `bg-zinc-800 cursor-not-allowed`, spinner
  `border-zinc-600 border-t-zinc-300`
- Errors: `border-red-500/20 bg-red-500/[0.08] text-red-300` panel with
  `AlertCircle` icon in a `red-500/20` circle

## Known gap
Colors are raw Tailwind utility classes, not semantic CSS custom
properties. Fine while v2 is 2-3 pages; if v2 grows, extract to tokens
(`--brand-accent`, `--surface-glass`, etc.) so the vocabulary is
enforced rather than copy-pasted.

## Reference implementations
- `v2/src/components/landing/HeroSection.tsx` (full v1-style entrance motion — marketing page)
- `v2/src/components/landing/Navigation.tsx` (full v1-style entrance motion — marketing page)
- `v2/src/app/login/page.tsx` (full v1-style entrance motion — auth page)
- `v2/src/app/dashboard/page.tsx` + `v2/src/components/dashboard/*` (minimal motion — app interior)
