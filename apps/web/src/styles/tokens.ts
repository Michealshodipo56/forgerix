/**
 * Design tokens exported for JavaScript/TypeScript consumption.
 * CSS custom properties are the canonical source in tokens.css;
 * this file mirrors values that are needed in JS logic
 * (e.g., media queries, programmatic animations).
 */

export const breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
} as const;

export const mediaQueries = {
  sm: `(min-width: ${breakpoints.sm}px)`,
  md: `(min-width: ${breakpoints.md}px)`,
  lg: `(min-width: ${breakpoints.lg}px)`,
  xl: `(min-width: ${breakpoints.xl}px)`,
  "2xl": `(min-width: ${breakpoints["2xl"]}px)`,
} as const;

export const durations = {
  instant: 50,
  fast: 100,
  normal: 200,
  moderate: 300,
  slow: 500,
} as const;

export const layout = {
  maxWidth: 1280,
  contentWidth: 1024,
  narrowWidth: 720,
  sidebarWidth: 260,
  sidebarCollapsed: 64,
  navHeight: 64,
  documentWidth: 800,
  modalSm: 400,
  modalMd: 560,
  modalLg: 720,
  drawerWidth: 380,
} as const;
