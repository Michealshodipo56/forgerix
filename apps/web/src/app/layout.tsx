import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Outfit } from "next/font/google";

import "@/app/globals.css";
import {
  ThemeProvider,
  THEME_INIT_SCRIPT,
} from "@/components/providers/ThemeProvider";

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
  openGraph: {
    type: "website",
    title: "PromptForge — AI-Powered Project Blueprint Generator",
    description:
      "Describe your idea. Get a complete project blueprint in minutes.",
    siteName: "PromptForge",
  },
};

/* =====================================================================
   Root Layout
   ===================================================================== */

import { ToastProvider } from "@/components/feedback/Toast";
import { AuthProvider } from "@/components/providers/AuthProvider";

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
        {/* Prevent dark-mode flash before React hydrates */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>{children}</ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
