"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calculator,
  Database,
  FilePlus2,
  LayoutDashboard,
  Sprout,
} from "lucide-react";

const navLinks = [
  { href: "/agent-estimation", label: "Estimation Agent", icon: Calculator },
  { href: "/workspace", label: "Orders", icon: LayoutDashboard },
  { href: "/orders/new", label: "Full BOQ", icon: FilePlus2 },
  { href: "/master-data", label: "Admin Rates", icon: Database },
];

export function Navbar() {
  const pathname = usePathname();

  if (pathname === "/") return null;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#dce4d8] bg-[#f6f4ec]/95 backdrop-blur">
      <div className="mx-auto flex min-h-[80px] max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-5 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-3 group"
          aria-label="Aagami Agriculture Suppliers home"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#153d2b] text-[#d7edc9] transition group-hover:bg-[#287a50]">
            <Sprout className="h-6 w-6" />
          </span>
          <span>
            <span className="block text-base font-extrabold tracking-[0.06em] text-[#153d2b]">
              AAGAMI AGRICULTURE
            </span>
            <span className="hidden text-xs font-semibold text-[#5c7461] sm:block">
              Birauta, Pokhara-17 · 061-455304
            </span>
          </span>
        </Link>

        <nav
          className="flex flex-wrap items-center gap-1.5 sm:gap-2"
          aria-label="Workspace navigation"
        >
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
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition sm:gap-2 sm:px-4 sm:py-2 sm:text-sm ${
                  isActive
                    ? "bg-[#153d2b] text-white shadow-xs"
                    : "border border-[#dce4d8] bg-white/80 text-[#354c3d] hover:bg-[#e4eddd] hover:text-[#153d2b]"
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${
                    isActive ? "text-[#d7edc9]" : "text-[#287a50]"
                  }`}
                />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
