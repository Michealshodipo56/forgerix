# Motion Design System — Phase 2

## Motion System Summary

The landing page motion layer lives in `apps/web/src/components/landing/motion/`.

**Architecture**
- `MotionProvider` — root context, mouse tracking (`--mx`, `--my`, `--cursor-x`, `--cursor-y`), visibility pause, reduced-motion detection
- `AmbientBackground` — aurora blobs, light rays, noise, canvas particles
- `CursorSpotlight` — soft radial glow following cursor
- `Reveal` — IntersectionObserver scroll reveals with stagger
- `Magnetic` — subtle cursor-pull on interactive elements
- `MotionButton` — gradient shine + ripple (available for standalone use)
- `AnimatedCounter` — eased number count-up on viewport entry
- `useScrollParallax` — scroll-linked `transform` via CSS variable

**Philosophy**
All motion uses `transform`, `opacity`, and `filter` only. No layout property animation. Motion is layered: ambient (always on) → scroll reveals → interaction (hover/magnetic/ripple).

---

## Animation Inventory

| Layer | Element | Animation | Trigger |
|-------|---------|-----------|---------|
| Global | Aurora blobs | `auroraDrift1/2/3` 28–40s | Continuous |
| Global | Light rays | `raySweep` 18s | Continuous |
| Global | Noise overlay | `noiseShift` 12s | Continuous |
| Global | Particles | Canvas rAF drift | Continuous |
| Global | Cursor spotlight | CSS radial at `--cursor-x/y` | Mouse (lerped) |
| Hero | Content / visual | Parallax via `--mx/my` | Mouse |
| Hero | Badge | `badgeShine` + `heroRise` | Load |
| Hero | Headline words | `gradientFlow` + staggered `heroRise` | Load |
| Hero | CTAs | `motionBtnGlow`, magnetic, shine sweep | Idle + hover |
| Hero | Floating cards | `floatCardIn`, `floatIdle` | Post-anvil intro |
| Hero | Connector lines | `dashFlow` | Continuous |
| Nav | Links | Underline scaleX | Hover |
| Nav | Bar | `navScrolled` blur/shadow | Scroll > 24px |
| Nav | CTAs | Magnetic + button glow | Hover |
| Cards | Feature grid | `cardFloat`, glass border, hover lift | Idle + hover |
| Cards | Dashboard frame | `--scroll-y` parallax | Scroll |
| Cards | Stat values | `AnimatedCounter` | In view |
| Sections | All major blocks | `Reveal` up/fade/left/right | Scroll |
| Steps | Icons | `stepGlow` | Continuous (staggered) |
| CTA | Banner | `ctaGlowBreath` | Continuous |
| CTA | Robot | `ctaRobotFloat` | Continuous |
| Trusted | Logos | `logoDrift` lift | Hover |

---

## Performance Optimizations

- **GPU-only properties** — `translate3d`, `scale`, `opacity`, `filter`
- **`will-change`** on parallax and reveal elements only
- **rAF batching** — mouse parallax and scroll parallax use single `requestAnimationFrame` loops
- **Lerped cursor** — avoids janky spotlight movement
- **Canvas particles** capped at 48, paused when tab hidden
- **IntersectionObserver** — reveals fire once and disconnect
- **Dynamic import** — WebGL anvil remains code-split
- **`animation-play-state: paused`** when `document.hidden`

---

## Accessibility Considerations

- **`prefers-reduced-motion: reduce`** — disables animations, shows content immediately, hides spotlight/particles
- **`data-motion-paused`** — pauses ambient loops when tab is not visible
- **No motion-only information** — all content readable without animation
- **Focus states preserved** — magnetic/ripple effects are pointer enhancements only
- **Semantic structure unchanged** — motion wrappers use `display: contents` where needed to preserve layout

---

## Files Modified

- `motion/*` — new motion system
- `LandingPage.tsx` — `MotionProvider` wrapper
- `LandingNavbar.tsx`, `LandingHero.tsx`, `FeaturesGrid.tsx`, `DashboardPreview.tsx`, `HowItWorks.tsx`, `FinalCTA.tsx`, `TrustedBy.tsx` — motion integration
- `landing.module.css` — removed static ambient pseudo-elements (replaced by live ambient layer)
