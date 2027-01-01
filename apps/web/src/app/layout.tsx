import type { Metadata } from "next";

import "@/app/globals.css";
import { fontClassName } from "@/lib/fonts";

/* =====================================================================
   Metadata
   ===================================================================== */

const shareDescription =
  "Turn a rough idea into a project blueprint with requirements, architecture, and API designs.";
const shareImage = {
  url: "https://forgerix.vercel.app/landing/social-preview.jpg",
  width: 1200,
  height: 630,
  alt: "Forgerix (PromptForge): From idea to blueprint.",
};

export const metadata: Metadata = {
  title: {
    template: "%s | Forgerix",
    default: "Forgerix (PromptForge) — AI Project Blueprints",
  },
  description:
    "Describe your project idea and generate PRDs, architecture, database schemas, API designs, user stories, and more. Built for developers, founders, and product managers.",
  keywords: [
    "AI project generator",
    "PRD generator",
    "system architecture AI",
    "developer tools",
    "project planning",
    "PromptForge",
  ],
  authors: [{ name: "Forgerix" }],
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000",
  ),
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32.png", type: "image/png", sizes: "32x32" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    title: "Forgerix (PromptForge) — AI Project Blueprints",
    description: shareDescription,
    images: [shareImage],
    siteName: "Forgerix",
    url: "https://forgerix.vercel.app/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Forgerix (PromptForge) — AI Project Blueprints",
    description: shareDescription,
    images: [shareImage],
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
import { BackendWarmup } from "@/components/providers/BackendWarmup";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={fontClassName}
    >
      <head>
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
        <BackendWarmup />
        <ErrorBoundary>
          <AuthProvider>
            <ThemeProvider>
              <MonitoringProvider>
                <AnalyticsProvider>
                  <AppProviders>
                    <ToastProvider>{children}</ToastProvider>
                  </AppProviders>
                </AnalyticsProvider>
              </MonitoringProvider>
            </ThemeProvider>
          </AuthProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
