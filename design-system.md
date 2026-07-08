# PromptForge Design System

**Philosophy:** Cyber-Editorial Luxe meets Developer Utility. 
PromptForge’s design language bridges the gap between hyper-technical engineering environments and the refined, austere beauty of high-end editorial layouts. It utilizes brutalist typography, massive scale contrasts, glassmorphic depth, and microscopic technical UI elements to create a pristine, engineered utopia.

---

## 1. Design Tokens

### 1.1 Color Tokens

PromptForge operates on a sophisticated Dark-mode first aesthetic, utilizing deep space black, illuminated by synthetic neon purples, crystalline whites, and frosted glass.

#### Base Colors
- `--color-base-bg`: `#050507` (Deep Void Black)
- `--color-base-surface`: `#0A0A0D` (Elevated Black)
- `--color-base-surface-glass`: `rgba(20, 20, 25, 0.4)` (Translucent Surface)

#### Primary Brand (Forge Indigo)
- `--color-brand-primary`: `#6366F1` (AI Core Indigo)
- `--color-brand-glow`: `rgba(99, 102, 241, 0.4)`
- `--color-brand-gradient-start`: `#6366F1`
- `--color-brand-gradient-end`: `#A855F7` (Neon Violet)

#### Foreground & Text
- `--color-text-primary`: `#FFFFFF` (Pure White)
- `--color-text-secondary`: `#A1A1AA` (Muted Technical Grey)
- `--color-text-tertiary`: `#52525B` (Dimmed Grid/Borders)
- `--color-text-inverse`: `#050507` (For use inside solid white/primary buttons)

#### Functional / Accents
- `--color-accent-success`: `#10B981` (Validated/Complete)
- `--color-accent-warning`: `#F59E0B` (Pending/Processing)
- `--color-accent-error`: `#EF4444` (Failed/Alert)
- `--color-accent-crosshairs`: `#FFFFFF` (Technical UI markers)

---

### 1.2 Typography Tokens

Extreme scale contrast is key. The typography pairs a brutalist, wide heading font with a microscopic, highly geometric monospaced body font.

#### Font Families
- `--font-heading`: `'Monument Extended', 'Clash Display', sans-serif`
- `--font-body`: `'Inter', sans-serif`
- `--font-mono`: `'JetBrains Mono', 'Space Mono', monospace`

#### Font Weights
- `--font-weight-black`: `900` (Main Hero Headings)
- `--font-weight-bold`: `700` (Section Titles)
- `--font-weight-medium`: `500` (CTAs, Navigation)
- `--font-weight-regular`: `400` (Body, Schematics)

#### Scale (Text Hierarchy)
- `--text-display-hero`: `clamp(4rem, 10vw, 12rem)` (Astronomical scale, tight line-height)
- `--text-h1`: `3.5rem`
- `--text-h2`: `2.5rem`
- `--text-h3`: `1.5rem`
- `--text-body`: `1rem`
- `--text-micro`: `0.75rem` (Used extensively for tech specs, uppercase, heavily tracked)

#### Letter Spacing
- `--tracking-tighter`: `-0.04em` (For headers)
- `--tracking-tight`: `-0.02em`
- `--tracking-normal`: `0`
- `--tracking-widest`: `0.1em` (For ALL-CAPS micro-copy)

#### Line Heights
- `--leading-solid`: `0.9` (Hero blocks)
- `--leading-tight`: `1.1` (Headings)
- `--leading-relaxed`: `1.6` (Body formatting)

---

### 1.3 Depth & Elevation Tokens

Depth is achieved through lighting, glassmorphism, and overlapping Z-axes rather than traditional harsh drop shadows.

#### Shadow Tokens
- `--shadow-glow-primary`: `0 0 40px var(--color-brand-glow)` (Used for AI generation states)
- `--shadow-glass`: `0 8px 32px rgba(0, 0, 0, 0.4)` (Under glass panels)
- `--shadow-button`: `0 4px 12px rgba(99, 102, 241, 0.2)`

#### Blur Tokens
- `--blur-glass-light`: `blur(12px)`
- `--blur-glass-heavy`: `blur(24px)`
- `--blur-ambient-glow`: `blur(60px)` (For background mesh gradients)

#### Glass Style
- **Background**: `var(--color-base-surface-glass)`
- **Backdrop Filter**: `var(--blur-glass-heavy)`
- **Border**: `1px solid rgba(255, 255, 255, 0.08)`
- **Inner Highlight**: `inset 0 1px 0 rgba(255, 255, 255, 0.1)`

---

### 1.4 Geometry & Borders

Synthetic, pristine shapes. Corners are either pill-shaped for massive CTAs or precisely rounded for technical panels.

#### Border Radius
- `--radius-sharp`: `0px` (For brutalist edge elements)
- `--radius-sm`: `4px` (For micro technical tags)
- `--radius-md`: `12px` (For glass cards / panels)
- `--radius-pill`: `9999px` (Primary CTA Buttons)

---

### 1.5 Motion Tokens

Animation in PromptForge is fluid, continuous, and highly responsive. It mimics magnetic fields, continuous sine waves, and instantaneous data transfer.

#### Easing Curves
- `--ease-spring`: `cubic-bezier(0.175, 0.885, 0.32, 1.275)` (Bouncy UI interactions)
- `--ease-magnetic`: `cubic-bezier(0.25, 1, 0.5, 1)` (Snappy, magnetic cursor effects)
- `--ease-fluid`: `cubic-bezier(0.4, 0, 0.2, 1)` (Standard transitions)

#### Durations
- `--duration-instant`: `150ms` (Hover states)
- `--duration-normal`: `300ms` (Menu reveals, modal drops)
- `--duration-slow`: `800ms` (Page load staggering)
- `--duration-ambient`: `4000ms` (Continuous background pulses)

---

## 2. Layout & Spacing

### 2.1 Grid System
- **Columns**: 12-column liquid grid.
- **Asymmetric Focus**: Content favors a 40/60 split; dense structural tech settings on the left (40%), floating canvas/generation visualization on the right (60%).
- **Max Width**: `1600px` (or 100vw edge-to-edge for studio views).

### 2.2 Spacing Scale
- `--space-1`: `0.25rem`
- `--space-2`: `0.5rem`
- `--space-4`: `1rem`
- `--space-8`: `2rem`
- `--space-16`: `4rem` (Section padding)
- `--space-32`: `8rem` (Hero negative space)

---

## 3. Component Architecture

### 3.1 Primary CTAs (Pill Buttons)
- **Shape**: Pill (`--radius-pill`)
- **Fill**: Solid White or Solid Indigo.
- **Text**: `var(--font-medium)`, tight tracking, highly contrasting inverse color.
- **Motion**: Scales up `1.05x` on hover with a magnetic cursor pull. Arrow icons (`↗`) translate diagonally.

### 3.2 Glass Panels (Cards / Modals)
- **Surface**: Frosted glass style using `--color-base-surface-glass` and `--blur-glass-heavy`.
- **Border**: `--radius-md` with an ultra-thin `<0.1 opacity` white border stroke.
- **Content**: Cleanly padded (`--space-8`), separating technical metrics with hairlines (`1px solid #27272A`).

### 3.3 Micro-UI & Schematics
- **Statistics Row**: Grouped data blocks at the bottom of the screen.
- **Typography**: Uses `--text-micro`, `--font-mono`, uppercase, `--tracking-widest`.
- **Decorators**: Technical crosshairs (`+`) or coordinates placed at the corners of containers.

### 3.4 Hero Section (AI Orchestration)
- **Typography Integration**: Massive header interlocking with 3D/ambient background elements.
- **Z-Index Play**: Some background gradient flares overlay the text, while the main text overlays the base grid.

### 3.5 Icon Style
- **Aesthetic**: Geometric, 1px stroke weight, sharp edges.
- **Motifs**: Directional arrows (`↗`), asterisks (`*`) for AI sparks, technical crosshairs (`+`), and minimal node/graph icons representing document forging and generation. 
