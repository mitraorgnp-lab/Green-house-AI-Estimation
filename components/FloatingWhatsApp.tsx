"use client";

import React from "react";

export const AAGAMI_WHATSAPP_NUMBER = "9779851147521";

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${AAGAMI_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

interface FloatingWhatsAppProps {
  lang?: "en" | "ne";
  position?: "left" | "right";
}

export function FloatingWhatsApp({
  lang = "en",
  position = "left",
}: FloatingWhatsAppProps) {
  const defaultMsg =
    lang === "ne"
      ? "नमस्ते आगामी एग्रिकल्चर सप्लायर्स, म ग्रीनहाउस निर्माण र सामग्रीको मूल्यबारे बुझ्न चाहन्छु।"
      : "Hello Aagami Agriculture Suppliers, I would like to inquire about greenhouse estimation, materials, and pricing.";

  const posClass = position === "right" ? "right-5" : "left-5";

  return (
    <a
      href={buildWhatsAppUrl(defaultMsg)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={
        lang === "ne"
          ? "ह्वाट्सएपमा आगामी एग्रिकल्चरसँग सम्पर्क गर्नुहोस्"
          : "Chat with Aagami Agriculture on WhatsApp"
      }
      title="WhatsApp: +977 9851147521"
      className={`no-print fixed bottom-5 ${posClass} z-50 inline-flex items-center gap-2.5 rounded-full bg-[#25D366] px-4 py-3 text-sm font-extrabold text-white shadow-xl shadow-[#128C7E]/30 ring-2 ring-white/85 transition hover:-translate-y-0.5 hover:bg-[#1ebe5d]`}
    >
      <svg
        viewBox="0 0 32 32"
        className="h-6 w-6 shrink-0 fill-current"
        aria-hidden="true"
      >
        <path d="M16.002 3C8.832 3 3 8.832 3 16c0 2.29.6 4.525 1.74 6.494L3 29l6.678-1.716A12.94 12.94 0 0 0 16.002 29C23.17 29 29 23.168 29 16S23.17 3 16.002 3zm0 23.62c-1.99 0-3.938-.535-5.636-1.546l-.404-.24-3.962 1.018 1.058-3.864-.263-.42A10.57 10.57 0 0 1 5.38 16c0-5.856 4.765-10.62 10.622-10.62 5.855 0 10.62 4.764 10.62 10.62 0 5.856-4.765 10.62-10.62 10.62zm5.826-7.954c-.32-.16-1.89-.932-2.182-1.038-.293-.107-.506-.16-.72.16-.213.32-.826 1.038-1.012 1.252-.187.213-.373.24-.693.08-.32-.16-1.35-.498-2.572-1.588-.95-.847-1.592-1.894-1.778-2.214-.187-.32-.02-.493.14-.652.144-.143.32-.373.48-.56.16-.186.213-.32.32-.533.106-.213.053-.4-.027-.56-.08-.16-.72-1.732-.986-2.372-.26-.623-.523-.538-.72-.548l-.613-.01c-.213 0-.56.08-.853.4-.293.32-1.12 1.093-1.12 2.665s1.146 3.092 1.306 3.305c.16.213 2.256 3.444 5.465 4.83.763.33 1.36.527 1.824.674.766.244 1.464.21 2.016.127.615-.092 1.89-.773 2.156-1.52.266-.746.266-1.386.186-1.52-.08-.133-.293-.213-.613-.373z" />
      </svg>
      <span className="hidden sm:inline">
        {lang === "ne" ? "ह्वाट्सएपमा कुरा गर्नुहोस्" : "WhatsApp Connect"}
      </span>
    </a>
  );
}
