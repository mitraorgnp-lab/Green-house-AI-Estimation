"use client";

import React from "react";
import { FloatingWhatsApp } from "./FloatingWhatsApp";
import { useLanguage } from "./LanguageProvider";

interface WorkspaceShellProps {
  children: React.ReactNode;
}

export function WorkspaceShell({ children }: WorkspaceShellProps) {
  const { lang } = useLanguage();
  return (
    <div className="min-h-[calc(100vh-76px)] bg-[#f6f4ec] text-[#20352a] print-container">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:py-10 lg:px-8 print-container">
        {children}
      </div>
      <FloatingWhatsApp lang={lang} position="right" />
    </div>
  );
}
