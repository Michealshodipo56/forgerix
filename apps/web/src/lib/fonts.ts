import { JetBrains_Mono, Outfit } from "next/font/google";
import localFont from "next/font/local";

/**
 * Product faces are self-hosted (woff2 in src/fonts) so first paint does not
 * wait on Google Fonts. CSS variables are applied on <html> in the root layout
 * — not in client pages — so they exist before hydration.
 */

export const inter = localFont({
  src: "../fonts/inter-latin-wght.woff2",
  variable: "--font-inter",
  display: "swap",
  preload: true,
  weight: "100 900",
  fallback: ["system-ui", "Segoe UI", "sans-serif"],
  adjustFontFallback: "Arial",
});

export const unbounded = localFont({
  src: "../fonts/unbounded-latin-wght.woff2",
  variable: "--font-unbounded",
  display: "swap",
  preload: true,
  weight: "200 900",
  fallback: ["Trebuchet MS", "Segoe UI", "sans-serif"],
  adjustFontFallback: "Arial",
});

export const spaceMono = localFont({
  src: [
    {
      path: "../fonts/space-mono-latin-400.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../fonts/space-mono-latin-700.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-space-mono",
  display: "swap",
  preload: true,
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
  adjustFontFallback: "Courier New",
});

export const outfit = Outfit({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: true,
  fallback: ["system-ui", "Segoe UI", "sans-serif"],
  variable: "--font-outfit",
});

export const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: true,
  fallback: ["ui-monospace", "Menlo", "monospace"],
  variable: "--font-jetbrains",
});

export const fontClassName = [
  inter.variable,
  unbounded.variable,
  spaceMono.variable,
  outfit.variable,
  jetbrainsMono.variable,
].join(" ");
