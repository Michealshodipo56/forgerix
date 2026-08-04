import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Outfit } from "next/font/google";

import "@/app/globals.css";

/* =====================================================================
   Font Configuration — Loaded via next/font for zero layout shift
   ===================================================================== */

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const outfit = Outfit({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-outfit",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains",
});

/* =====================================================================
   Metadata
   ===================================================================== */

export const metadata: Metadata = {
  title: {
    template: "%s | PromptForge",
    default: "PromptForge — AI-Powered Project Blueprint Generator",
  },
  description:
    "Describe your project idea and instantly generate PRDs, architecture, database schemas, API designs, user stories, and more. Built for developers, founders, and product managers.",
  keywords: [
    "AI project generator",
    "PRD generator",
    "system architecture AI",
    "developer tools",
    "project planning",
    "PromptForge",
  ],
  authors: [{ name: "PromptForge" }],
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000",
  ),
  icons: {
    icon: "/logo.webp",
    shortcut: "/logo.webp",
    apple: "/logo.webp",
  },
  openGraph: {
    type: "website",
    title: "PromptForge — AI-Powered Project Blueprint Generator",
    description:
      "Describe your idea. Get a complete project blueprint in minutes.",
    siteName: "PromptForge",
  },
  twitter: {
    card: "summary_large_image",
    title: "PromptForge — AI-Powered Project Blueprint Generator",
    description:
      "Describe your idea. Get a complete project blueprint in minutes.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

/* =====================================================================
   Root Layout
   ===================================================================== */

import { ErrorBoundary } from "@/components/error-boundary";
import { ToastProvider } from "@/components/feedback/Toast";
import { SkipLink } from "@/components/layout/SkipLink";
import { AnalyticsProvider } from "@/components/providers/AnalyticsProvider";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { MonitoringProvider } from "@/components/providers/MonitoringProvider";
import {
  ThemeProvider,
  THEME_INIT_SCRIPT,
} from "@/components/providers/ThemeProvider";

import { AppProviders } from "@/components/providers/AppProviders";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${outfit.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <link rel="icon" type="image/webp" href="/logo.webp" />
        <link rel="shortcut icon" type="image/webp" href="/logo.webp" />
        <link rel="apple-touch-icon" href="/logo.webp" />
        {/* Prevent dark-mode flash before React hydrates */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {/* Google Analytics */}
        {process.env.NEXT_PUBLIC_GA_ID && (
          <>
            <script
              async
              src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_ID}`}
            />
            <script
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${process.env.NEXT_PUBLIC_GA_ID}', {
                    page_title: document.title,
                    page_location: window.location.href,
                  });
                `,
              }}
            />
          </>
        )}
      </head>
      <body>
        <SkipLink />
        <ErrorBoundary>
          <ThemeProvider>
            <AuthProvider>
              <MonitoringProvider>
                <AnalyticsProvider>
                  <AppProviders>
                    <ToastProvider>{children}</ToastProvider>
                  </AppProviders>
                </AnalyticsProvider>
              </MonitoringProvider>
            </AuthProvider>
          </ThemeProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
