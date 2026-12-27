import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: {
    default: "AAGAMI AGRICULTURE | ग्रीनहाउस तथा कृषि पूर्वाधार समाधान",
    template: "%s | AAGAMI AGRICULTURE",
  },
  description:
    "AAGAMI AGRICULTURE — नेपालमा ग्रीनहाउस डिजाइन, BOQ, सामग्री योजना तथा लागत अनुमानका लागि कृषि पूर्वाधार समाधान।",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ne">
      <body className="min-h-screen bg-[#f6f4ec] font-sans text-[#20352a] antialiased">
        <Navbar />
        {children}
      </body>
    </html>
  );
}
