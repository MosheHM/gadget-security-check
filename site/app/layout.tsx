import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--font-geist-sans", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://gadget-security-check-site.vercel.app";
const TITLE = "Gadget Security Check: is that cheap gadget safe to plug in?";
const DESCRIPTION =
  "A free, open-source MCP server that gives your AI assistant a 0-100 security risk score for gadgets from AliExpress, Amazon, Temu, eBay and more, with live CVE data. One-click install for Claude, ChatGPT, Cursor, VS Code, Gemini CLI and Codex.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "Gadget Security Check",
  keywords: ["MCP server", "IoT security", "CVE", "AliExpress", "Temu", "Claude", "ChatGPT", "Cursor", "Gemini CLI", "gadget security"],
  alternates: { canonical: "/" },
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", url: "/", siteName: "Gadget Security Check", images: [{ url: "/og.png", width: 1200, height: 630, alt: "Gadget Security Check risk gauge showing 74 out of 100" }] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/og.png"] },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#050d0a", colorScheme: "dark", width: "device-width", initialScale: 1 };

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Gadget Security Check",
  applicationCategory: "SecurityApplication",
  operatingSystem: "Any (MCP client)",
  description: DESCRIPTION,
  url: SITE,
  license: "https://opensource.org/licenses/MIT",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  codeRepository: "https://github.com/MosheHM/gadget-security-check",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-dvh antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {children}
      </body>
    </html>
  );
}
