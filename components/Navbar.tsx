"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calculator,
  Database,
  FilePlus2,
  Languages,
  LayoutDashboard,
  Sprout,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";

const navLinks = [
  { href: "/agent-estimation", en: "Estimation Agent", ne: "इस्टिमेसन एजेन्ट", icon: Calculator },
  { href: "/workspace", en: "Orders", ne: "अर्डरहरू", icon: LayoutDashboard },
  { href: "/orders/new", en: "Full BOQ", ne: "पूर्ण BOQ", icon: FilePlus2 },
  { href: "/master-data", en: "Admin Rates", ne: "दररेट", icon: Database },
];

export function Navbar() {
  const pathname = usePathname();
  const { isNe, toggleLang, tr } = useLanguage();

  if (pathname === "/") return null;

  return (
    <header className="workspace-header no-print">
      <div className="workspace-header-inner">
        <Link
          href="/"
          className="workspace-brand"
          aria-label={tr("Aagami Agriculture Suppliers home", "आगामी एग्रिकल्चर सप्लायर्स गृहपृष्ठ")}
        >
          <span className="workspace-mark">
            <Sprout size={25} aria-hidden />
          </span>
          <span>
            <span className="block">
              {tr("AAGAMI AGRICULTURE", "आगामी एग्रिकल्चर")}
            </span>
            <span className="workspace-contact">
              {tr("Birauta, Pokhara-17 · 061-455304", "बिरौटा, पोखरा-१७ · ०६१-४५५३०४")}
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <nav aria-label={tr("Workspace navigation", "कार्यस्थल नेभिगेसन")}>
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive =
                link.href === "/workspace"
                  ? pathname === "/workspace" ||
                    (pathname.startsWith("/orders/") && pathname !== "/orders/new")
                  : pathname === link.href || pathname.startsWith(link.href + "/");

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                >
                  <Icon size={17} aria-hidden />
                  <span>{isNe ? link.ne : link.en}</span>
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={toggleLang}
            aria-label={tr("Switch language to Nepali", "भाषा अंग्रेजीमा बदल्नुहोस्")}
            className="inline-flex min-w-[72px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#c7d3c4] bg-[#f4f8f4] px-3 py-1.5 text-xs font-bold text-[#153d2b] transition hover:border-[#153d2b] hover:bg-[#e7f6ec] sm:min-w-[92px]"
          >
            <Languages size={14} aria-hidden />
            <span>{isNe ? "English" : "नेपाली"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
