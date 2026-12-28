"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Sprout } from "lucide-react";

const navLinks = [
  { href: "/workspace", label: "Orders" },
  { href: "/agent-estimation", label: "Agent Estimation" },
  { href: "/orders/new", label: "New Quote" },
  { href: "/master-data", label: "Material Rates" },
];

export function Navbar() {
  const pathname = usePathname();

  if (pathname === "/") return null;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#dce4d8] bg-[#f6f4ec]/95 backdrop-blur">
      <div className="mx-auto flex h-[80px] max-w-7xl items-center justify-between gap-4 px-5 lg:px-8">
        <Link
          href="/workspace"
          className="flex items-center gap-3.5 group"
          aria-label="Aagami Agriculture Suppliers workspace home"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#153d2b] text-[#d7edc9] transition group-hover:bg-[#287a50]">
            <Sprout className="h-6 w-6" />
          </span>
          <span>
            <span className="block text-base font-extrabold tracking-[0.08em] text-[#153d2b]">
              AAGAMI AGRICULTURE
            </span>
            <span className="block text-xs font-semibold text-[#5c7461]">
              Birauta, Pokhara-17 · 061-455304
            </span>
          </span>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2" aria-label="Workspace navigation">
          {navLinks.map((link) => {
            const isActive =
              link.href === "/workspace"
                ? pathname === "/workspace" ||
                  (pathname.startsWith("/orders/") && pathname !== "/orders/new")
                : pathname === link.href || pathname.startsWith(link.href + "/");

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-4 py-2 text-sm sm:text-[15px] font-bold transition ${
                  isActive
                    ? "bg-[#153d2b] text-white"
                    : "text-[#425749] hover:bg-white/80 hover:text-[#153d2b]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3.5 lg:flex">
          <Link
            href="/"
            className="text-sm font-semibold text-[#5c7461] transition hover:text-[#153d2b]"
          >
            Public Site
          </Link>
          <Link
            href="/agent-estimation"
            className="inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-[#153d2b]/10 transition hover:-translate-y-0.5 hover:bg-[#287a50]"
          >
            Quick Estimate
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
