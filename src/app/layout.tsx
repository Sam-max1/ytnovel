/**
 * ytnovel — Root Layout
 */

import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ytnovel — Turn YouTube Videos Into KDP-Ready Books",
    template: "%s | ytnovel",
  },
  description:
    "ytnovel converts long-form educational YouTube videos into fully formatted, KDP-ready books and manuscripts in minutes. Powered by a multi-agent AI pipeline with Anti-AI humanization.",
  keywords: [
    "YouTube to book",
    "KDP publishing",
    "AI book generation",
    "passive income",
    "Amazon KDP",
    "educational content",
    "transcript to book",
  ],
  authors: [{ name: "ytnovel" }],
  creator: "ytnovel",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  openGraph: {
    type: "website",
    title: "ytnovel — Turn YouTube Videos Into KDP-Ready Books",
    description:
      "Convert long-form educational YouTube videos into fully formatted, KDP-ready books in minutes.",
    siteName: "ytnovel",
  },
  twitter: {
    card: "summary_large_image",
    title: "ytnovel — YouTube to KDP Book Generator",
    description:
      "Multi-agent AI publishing platform. Paste a YouTube URL, download a book.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorPrimary: "#7c3aed",
          colorBackground: "#0f0f1e",
          colorText: "#f1f5f9",
          colorTextSecondary: "#94a3b8",
          colorInputBackground: "rgba(255, 255, 255, 0.04)",
          colorInputText: "#f1f5f9",
          borderRadius: "0.75rem",
        },
        elements: {
          // Hide sign-up link — invite-only platform
          footerActionLink__signUp: { display: "none" },
          footerAction__signUp: { display: "none" },
          signIn__alternativeMethods: {},
        },
      }}
    >
      <html lang="en" className="dark">
        <head>
          <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        </head>
        <body className="min-h-screen antialiased">
          {/* Background decorative glow */}
          <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
            <div
              className="glow-orb w-[600px] h-[600px] top-[-200px] left-[-200px]"
              style={{ background: "rgba(124, 58, 237, 0.08)" }}
            />
            <div
              className="glow-orb w-[400px] h-[400px] bottom-[-100px] right-[-100px]"
              style={{ background: "rgba(109, 40, 217, 0.06)" }}
            />
          </div>
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
