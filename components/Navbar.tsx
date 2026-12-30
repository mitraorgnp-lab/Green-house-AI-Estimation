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
    <header className="workspace-header no-print">
      <div className="workspace-header-inner">
        <Link
          href="/"
          className="workspace-brand"
          aria-label="Aagami Agriculture Suppliers home"
        >
          <span className="workspace-mark">
            <Sprout size={25} aria-hidden />
          </span>
          <span>
            <span className="block">
              AAGAMI AGRICULTURE
            </span>
            <span className="workspace-contact">
              Birauta, Pokhara-17 · 061-455304
            </span>
          </span>
        </Link>

        <nav aria-label="Workspace navigation">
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
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
