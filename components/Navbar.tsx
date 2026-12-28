"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Sprout } from "lucide-react";

const navLinks = [
  { href: "/workspace", label: "Orders" },
  { href: "/agent-estimation", label: "Agent Estimation" },
  { href: "/orders/new", label: "New Estimate" },
  { href: "/master-data", label: "Material Rates" },
];

export function Navbar() {
  const pathname = usePathname();

  // The public landing page owns its own responsive navigation.
  if (pathname === "/") return null;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#dce4d8] bg-[#f6f4ec]/95 backdrop-blur">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-4 px-5 lg:px-8">
        <Link
          href="/workspace"
          className="flex items-center gap-3 group"
          aria-label="AAGAMI AGRICULTURE workspace home"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#153d2b] text-[#d7edc9] transition group-hover:bg-[#287a50]">
            <Sprout className="h-[22px] w-[22px]" />
          </span>
          <span>
            <span className="block text-[15px] font-extrabold tracking-[0.12em] text-[#153d2b]">
              AAGAMI
            </span>
            <span className="block text-[10px] font-semibold tracking-[0.22em] text-[#66806c]">
              ESTIMATION WORKSPACE
            </span>
          </span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Workspace navigation">
          {navLinks.map((link) => {
            const isActive =
              link.href === "/workspace"
                ? pathname === "/workspace" || pathname.startsWith("/orders/") && pathname !== "/orders/new"
                : pathname === link.href || pathname.startsWith(link.href + "/");

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                  isActive
                    ? "bg-[#e4eddd] text-[#153d2b]"
                    : "text-[#506557] hover:bg-white/70 hover:text-[#153d2b]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/"
            className="text-xs font-semibold text-[#66806c] transition hover:text-[#153d2b]"
          >
            Public Site
          </Link>
          <Link
            href="/orders/new"
            className="inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-[#153d2b]/10 transition hover:-translate-y-0.5 hover:bg-[#287a50]"
          >
            New Quote
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
