import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./workspace.css";
import { LanguageProvider } from "@/components/LanguageProvider";
import { Navbar } from "@/components/Navbar";
import { PwaManager } from "@/components/PwaManager";

export const metadata: Metadata = {
  title: {
    default: "AAGAMI AGRICULTURE | ग्रीनहाउस तथा कृषि पूर्वाधार समाधान",
    template: "%s | AAGAMI AGRICULTURE",
  },
  description:
    "AAGAMI AGRICULTURE — नेपालमा ग्रीनहाउस डिजाइन, BOQ, सामग्री योजना तथा लागत अनुमानका लागि कृषि पूर्वाधार समाधान।",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Aagami Agro",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#183f2d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ne">
      <body className="min-h-screen bg-[#f6f4ec] font-sans text-[#20352a] antialiased">
        <LanguageProvider>
          <Navbar />
          {children}
          <PwaManager />
        </LanguageProvider>
      </body>
    </html>
  );
}
