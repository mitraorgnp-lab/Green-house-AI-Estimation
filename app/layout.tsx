import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Aagami Agriculture Suppliers | Greenhouse & Irrigation in Nepal",
  description:
    "Greenhouse and polyhouse planning, drip irrigation, sprinkler and fogger installation, and agriculture supplies for farms across Nepal.",
  metadataBase: new URL("https://visitemywebsite.com"),
  openGraph: {
    title: "Aagami Agriculture Suppliers",
    description: "Growing solutions for farms across Nepal.",
    locale: "en_NP",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f8f7f1] font-sans text-slate-900 antialiased">
        <Navbar />
        <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 print-container">
          {children}
        </main>
      </body>
    </html>
  );
}
