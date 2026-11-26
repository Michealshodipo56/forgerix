# Landing page reconstruction

## Scope and visual direction

This change is confined to `apps/web/src/components/landing`. The desktop hero composition, typography, background artwork, and capability cards are preserved. Following the owner's review, the mobile hero has its own responsive composition. Dashboard, authentication, billing logic, APIs, database, and application workspaces are unchanged.

The sections below the hero continue its Unbounded headings, Inter body copy, Space Mono technical labels, lavender surfaces, near-black text, and violet accent. Surface treatments are deliberately limited: an open editorial introduction, a light pipeline interface, a contrasting dark document showcase, a configuration panel, ruled pricing columns, and expandable FAQs.

## Discovery findings

- Existing lower sections relied on separate visual treatments and repeated feature cards.
- The original footer included placeholder social destinations, nonexistent section links, and a subscription form with no submission behavior.
- Existing FAQ text asserted blanket encryption and refund guarantees without product evidence.
- Previous pricing descriptions did not match the billing seed definitions.
- The intro loader imposed a fixed delay and scroll lock before visitors could use the page.
- Existing self-hosted fonts, reduced-motion-aware Reveal components, Framer Motion setup, navigation, and session-aware application links were reusable.

## Research translated into implementation

The reference research included E2B, Linear, Vercel, Stripe, Raycast, Framer, Webflow, Resend, Supabase, and YouTube. E2B's narrative scene switch was inspected in the browser. Its useful principle is immediate, concrete product feedback when a visitor selects a scene. This is applied through an agent-stage inspector, document tabs, and configuration switches. Layouts, copy, and branding were not copied.

Sources: https://e2b.dev/, https://linear.app/, https://vercel.com/, https://stripe.com/, https://raycast.com/, https://framer.com/, https://webflow.com/, https://resend.com/, https://supabase.com/, https://youtube.com/.

## Implemented interactions

- Six selectable representative pipeline stages; run, pause, and replay a clearly labeled simulation.
- Four sample documents with distinct requirements, architecture, database, and API content.
- Arrow-key document-tab navigation, labeled panels, clipboard feedback, and Markdown downloads.
- Provider selection and document-agent switches with an immediate selection count.
- Monthly/yearly public starting-price comparison, sourced from the billing seed script; current account pricing remains in the app.
- Native keyboard-accessible FAQ disclosure controls.
- Existing session-aware app entry links and navigation anchors.
- Existing viewport-triggered section reveals and scroll progress; reduced-motion preferences are respected by the new transitions and section navigation.

No demo invokes AI, stores credentials, or changes an account. All product previews are explicitly illustrative.

## Responsive implementation

The lower-page stylesheet adapts at 1600, 1024, 767, and 374 pixels. Tablet and mobile layouts stack editorial columns, recompose pipeline stages into a two-column selector, place document content above code, allow document tabs to scroll, and preserve configuration controls on touch devices. New configuration switches, document actions, and billing controls have at least 44-pixel targets.

## Validation and remaining review

- Production Next.js build: passed, including type validation and generation of all 29 static pages.
- Independent TypeScript check with incremental caching disabled: passed.
- Targeted ESLint: passed after import-order corrections.
- `git diff --check`: passed.
- Build output: landing route 13.8 kB; first-load JavaScript 382 kB, including 336 kB shared application code. These are bundle measurements, not Lighthouse scores.
- Initial typecheck attempts raced Next's generated type files during startup; the independent check and production build subsequently passed.

The production server returns HTTP 200. After initial resource-related timeouts, the browser connection recovered and the following checks succeeded:

- Architecture document selection followed by ArrowRight selected Database and displayed its SQL content.
- Disabling Requirements immediately changed the selected-agent count from three to two.
- Selecting Google updated the configuration preview.
- Yearly billing displayed $190 and $490 for the paid starting plans.
- The single-document FAQ expanded with its answer.
- Pipeline playback reached completion and exposed Replay.
- Download produced `database-schema.md` in the browser's downloads folder.
- Mobile menu opened and Escape closed it, returning focus to its trigger.
- All fragment links have valid targets, one H1 is present, and all buttons have accessible text or a label.
- No page or lower-section horizontal overflow at actual CSS viewport widths 358, 374, 389, 429, 768, 1023, 1280, 1440, and 1919 pixels.

The browser retains a 67% zoom setting. Viewport requests were calibrated against measured `innerWidth`; some values round by one pixel, and the minimum physical browser width prevents testing 320 CSS pixels. That breakpoint remains unverified. Desktop screenshot capture worked with a calibrated clip; smaller mobile capture attempts failed in the browser tool. Browser review caught a global white-heading rule bleeding into the new light sections; the scoped heading colors were corrected and the production build repeated.

Final desktop and tablet captures are saved under `artifacts/landing`, together with a stacked mobile-composition screenshot at 582 CSS pixels. The smaller phone widths were checked through DOM measurements and interactions, but their screenshot calls failed in the browser tool. Final computed heading colors were verified after the contrast correction.

Remaining review: exact 320px layout and the preserved hero's longest rotating word, reduced-motion behavior in an emulated browser, Lighthouse/Core Web Vitals, and a full accessibility audit. No screen-recording tool was available, so no interaction video or fabricated performance score is provided. The page remains open locally for owner visual review; these limits mean the full acceptance checklist is not yet complete.

The next phase remains visual approval of this landing page; no other application pages are authorized for redesign.

## Refinement following owner review

- Standard section padding reduced from 112px to 72px per edge; large desktop from 135px to 88px, tablet from 80px to 56px, and mobile from 65px to 44px. Heading, content, and internal feature gaps were also tightened.
- Mobile (up to 600px) now uses a stable three-line headline, a dedicated artwork panel with a linked blueprint preview, clearer primary actions, compact two-column capability links, and compact metrics. The hidden desktop headline timer does not run on mobile.
- A sticky chapter bar follows scroll position, highlights the active section, and supports direct navigation. Root horizontal clipping now uses `overflow-x: clip`, which permits sticky positioning without introducing a separate scroll container.
- Selectable team-workspace, learning-app, and booking-tool examples update the brief and associated illustrative outputs with staggered transitions.
- The pipeline plays once on entry (unless reduced motion is preferred) and visualizes stage progress through connected nodes. Manual inspection, pause, and replay remain available.
- Document changes animate into place; configuration, project-memory, pricing, and action controls have additional hover/press feedback.
- Browser checks verified idea switching, pinned chapter navigation (top = 0 while scrolled), active chapter feedback, automatic preview playback, and mobile menu/Escape behavior. No horizontal overflow appeared at measured CSS widths 389, 429, 768, 1023, 1280, and 1440.
- Updated screenshots: `artifacts/landing/refinement/phone-hero.png` (389px phone viewport, clipped to exclude the scrollbar) and `artifacts/landing/refinement/desktop-final.png`.
- Independent TypeScript, targeted ESLint, and the production build passed. The refined landing route is 15.4 kB with 387 kB first-load JavaScript. Exact 320px and Lighthouse measurements remain outside the completed checks.

## 900px breakpoint and visual-depth follow-up

- The alternate hero composition now applies at widths up to and including 900px. Desktop headline rotation starts at 901px.
- The FAQ includes a custom layered blueprint drawing that responds to the selected topic, an accessible accordion with animated answers, topic index controls, and a next-question action.
- Faint drafting-grid texture and directional lavender lighting connect the lower sections. Pricing has differentiated surface depth, and the closing CTA uses the existing hero artwork.
- Chapter navigation now tracks all six sections, so Answers is highlighted at the FAQ rather than leaving The blueprint selected.
- Browser measurements verified alternate hero visibility at exactly 900px, desktop visibility at 901px, and no horizontal overflow at 389, 768, 900, 901, and 1440 CSS pixels.
- The next-question interaction opened question two and updated the visual caption to THE PIPELINE. Targeted ESLint passed.
- A development chunk-load overlay appeared after the development server was stopped for the production build; final visual evidence is captured after reloading the production server, rather than treating that stale browser state as an application defect.
- Final production build passed, including TypeScript validation and static page generation. The landing route is 16.5 kB with 388 kB first-load JavaScript. Production returned HTTP 200, and the refreshed browser preview displayed without the stale development overlay.
- Final visual evidence: `artifacts/landing/field-notes/faq-desktop.jpg`. It shows the linked blueprint visual, expanded answer, chapter navigation, and artwork-backed closing section.
