import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "GreenHouse BOQ & AI Estimation Suite — Nepal Polyhouse Engineering",
  description:
    "Full-stack Greenhouse / Polyhouse BOQ, Structural Estimate, Drip Irrigation, NPR/13% VAT Quotation & AI Visuals Generator localized for Nepal.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
        <Navbar />
        <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 print-container">
          {children}
        </main>
      </body>
    </html>
  );
}
