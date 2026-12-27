"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calculator,
  Database,
  LayoutDashboard,
  PlusCircle,
  Sprout,
} from "lucide-react";

const navLinks = [
  { href: "/", label: "Orders Dashboard", icon: LayoutDashboard },
  { href: "/orders/new", label: "New Order & BOQ", icon: PlusCircle },
  { href: "/master-data", label: "Material Master & Rates", icon: Database },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="no-print sticky top-0 z-40 border-b border-emerald-900/15 bg-emerald-950 text-white shadow-sm">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 ring-1 ring-emerald-400/40 transition group-hover:bg-emerald-500/30">
            <Sprout className="h-5 w-5 text-emerald-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-white">
                AAGAMI AGRICULTURE
              </span>
              <span className="hidden rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-200 ring-1 ring-emerald-400/30 sm:inline-block">
                BOQ &amp; AI Studio
              </span>
            </div>
            <p className="hidden text-xs text-emerald-200/75 sm:block">
              Greenhouse Engineering • NPR • 13% VAT • Max 3m Bay Rule
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-emerald-100/85 hover:bg-emerald-900/80 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden md:inline">{link.label}</span>
              </Link>
            );
          })}
          <div className="ml-2 hidden items-center gap-1.5 rounded-lg bg-emerald-900/70 px-2.5 py-1.5 text-xs text-emerald-200 ring-1 ring-emerald-700/60 xl:flex">
            <Calculator className="h-3.5 w-3.5 text-emerald-400" />
            <span>NPR / VAT 13%</span>
          </div>
        </nav>
      </div>
    </header>
  );
}
