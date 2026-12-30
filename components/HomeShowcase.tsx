"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cpu,
  Droplets,
  Languages,
  Leaf,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Sprout,
  Wrench,
  X,
} from "lucide-react";
import { buildWhatsAppUrl, FloatingWhatsApp } from "./FloatingWhatsApp";

type Lang = "en" | "ne";
type MaterialCategory = "all" | "greenhouse" | "irrigation" | "automation" | "water";

interface MaterialItem {
  id: string;
  category: Exclude<MaterialCategory, "all">;
  image: string;
  icon: "leaf" | "shield" | "droplets" | "cpu" | "wrench";
  title: { en: string; ne: string };
  description: { en: string; ne: string };
  specTag: { en: string; ne: string };
  whatsappInquiry: { en: string; ne: string };
}

const MATERIALS: MaterialItem[] = [
  {
    id: "uv-film",
    category: "greenhouse",
    image: "/images/ref/mat-uv-film.jpg",
    icon: "leaf",
    title: {
      en: "UV Greenhouse Film & Seal Polymer",
      ne: "UV ग्रीनहाउस फिल्म तथा सिल पोलिमर",
    },
    description: {
      en: "Covering film for protected crop structures — 150–200 micron UV film and 120–250 GSM Silpaulin.",
      ne: "सुरक्षित खेती संरचनाको लागि १५०–२०० माइक्रोन UV फिल्म र १२०–२५० GSM सिल पोलिमर।",
    },
    specTag: { en: "150–200 Micron · GSM", ne: "१५०–२०० माइक्रोन · GSM" },
    whatsappInquiry: {
      en: "Hello, I would like to ask about the price and availability of UV greenhouse film.",
      ne: "नमस्ते, म UV ग्रीनहाउस फिल्म र सिल पोलिमरको मूल्य तथा उपलब्धताबारे बुझ्न चाहन्छु।",
    },
  },
  {
    id: "shade-net",
    category: "greenhouse",
    image: "/images/ref/mat-shade-net.jpg",
    icon: "shield",
    title: { en: "Shade Net (50% / 75%)", ne: "सेड नेट जाली (५०% / ७५%)" },
    description: {
      en: "For reducing direct sun and heat stress on nurseries, seedlings, and summer vegetables.",
      ne: "नर्सरी, बेर्ना र गर्मीयामका बालीलाई चर्को घामबाट जोगाउने हरियो तथा कालो सेड नेट।",
    },
    specTag: { en: "50% Green · 75% Black", ne: "५०% हरियो · ७५% कालो" },
    whatsappInquiry: {
      en: "Hello, I would like to ask about the price and availability of Shade net.",
      ne: "नमस्ते, म एग्रो सेड नेटको मूल्य तथा उपलब्धताबारे बुझ्न चाहन्छु।",
    },
  },
  {
    id: "insect-net",
    category: "greenhouse",
    image: "/images/jali-mesh.jpg",
    icon: "shield",
    title: { en: "Insect Net (40 / 50 Mesh Jali)", ne: "इन्सेक्ट नेट / किरा छेक्ने जाली" },
    description: {
      en: "Fine-weave UV sidewall mesh barrier blocking whiteflies, aphids, and virus-carrying pests.",
      ne: "हावा आवतजावत कायम राख्दै सेतो झिंगा, लाही र भाइरस सार्ने किराबाट बाली जोगाउने जाली।",
    },
    specTag: { en: "40-Mesh · 50-Mesh", ne: "४० मेस · ५० मेस" },
    whatsappInquiry: {
      en: "Hello, I would like to ask about the price and availability of Insect net.",
      ne: "नमस्ते, म ४०/५० मेस इन्सेक्ट नेट (जाली) को मूल्य तथा उपलब्धताबारे बुझ्न चाहन्छु।",
    },
  },
  {
    id: "drip-line",
    category: "irrigation",
    image: "/images/ref/mat-drip-line.jpg",
    icon: "droplets",
    title: { en: "Drip Line and Fittings", ne: "थोपा सिँचाइ पाइप र फिटिङ्स" },
    description: {
      en: "A planned 16mm inline drip layout to deliver water directly to crop roots across every dam.",
      ne: "प्रत्येक ड्याङको जरामै पानी पुर्‍याउने १६mm इनलाइन ड्रिप पाइप र फिटिङ्स।",
    },
    specTag: { en: "16mm Inline · 2 LPH", ne: "१६mm इनलाइन · २ LPH" },
    whatsappInquiry: {
      en: "Hello, I would like to ask about the price and availability of Drip line and fittings.",
      ne: "नमस्ते, म थोपा सिँचाइ (ड्रिप) पाइप र फिटिङ्सको मूल्यबारे बुझ्न चाहन्छु।",
    },
  },
  {
    id: "fertigation",
    category: "irrigation",
    image: "/images/ref/mat-fertigation.jpg",
    icon: "droplets",
    title: {
      en: "Irrigation Filter & Fertigation",
      ne: "सिँचाइ फिल्टर र अटो-मिक्सर फर्टिगेसन",
    },
    description: {
      en: "120-mesh filtration and venturi auto-mixture nutrient delivery for clog-free uniform feeding.",
      ne: "पानी छान्ने १२० मेस फिल्टर र मल समान रूपमा बालीमा पुर्‍याउने अटो-मिक्सर प्रणाली।",
    },
    specTag: { en: "Screen / Disc + Venturi", ne: "फिल्टर + भेन्चुरी" },
    whatsappInquiry: {
      en: "Hello, I would like to ask about the price and availability of Irrigation filter and fertigation.",
      ne: "नमस्ते, म सिँचाइ फिल्टर र अटो-मिक्सर फर्टिगेसनको मूल्यबारे बुझ्न चाहन्छु।",
    },
  },
  {
    id: "sprinkler-fogger",
    category: "irrigation",
    image: "/images/ref/mat-sprinkler.jpg",
    icon: "droplets",
    title: { en: "Sprinkler and Fogger", ne: "स्प्रिङ्कलर र फगर सिस्टम" },
    description: {
      en: "Watering and fine-mist cooling options for nurseries, floriculture, and leafy greens.",
      ne: "नर्सरी र सागसब्जीमा चिस्यान कायम राख्ने र तापक्रम घटाउने स्प्रिङ्कलर तथा फगर।",
    },
    specTag: { en: "4-Way Fogger · Mist", ne: "४-वे फगर · मिस्ट" },
    whatsappInquiry: {
      en: "Hello, I would like to ask about the price and availability of Sprinkler and fogger.",
      ne: "नमस्ते, म स्प्रिङ्कलर र फगर सिस्टमको मूल्यबारे बुझ्न चाहन्छु।",
    },
  },
  {
    id: "sensors-controller",
    category: "automation",
    image: "/images/sensors-automixture.jpg",
    icon: "cpu",
    title: {
      en: "Timer, Sensors & Controller",
      ne: "टाइमर, सेन्सर र स्मार्ट कन्ट्रोलर",
    },
    description: {
      en: "Temperature, humidity, soil moisture, light (PAR) & CO₂ sensors for guided irrigation.",
      ne: "तापक्रम, आर्द्रता, माटोको चिस्यान र प्रकाश मापन गर्ने सेन्सर तथा स्वचालित टाइमर।",
    },
    specTag: { en: "Temp · RH · Soil · Hub", ne: "तापक्रम · आर्द्रता · माटो" },
    whatsappInquiry: {
      en: "Hello, I would like to ask about the price and availability of Timer, sensors and controller.",
      ne: "नमस्ते, म ग्रीनहाउस टाइमर, सेन्सर र कन्ट्रोलरको मूल्यबारे बुझ्न चाहन्छु।",
    },
  },
  {
    id: "pump-tank",
    category: "water",
    image: "/images/ref/mat-pump-tank.jpg",
    icon: "wrench",
    title: {
      en: "Pump, Tank & Water Fittings",
      ne: "मोटर पम्प, ट्याङ्की र फिटिङ्स",
    },
    description: {
      en: "A coordinated system for storing and pressurizing water with 1 HP pumps and HDPE lines.",
      ne: "ग्रीनहाउसका लागि १ HP मोटर पम्प, ट्याङ्की, भल्भ र HDPE मेनलाइन सेटअप।",
    },
    specTag: { en: "1 HP Motor · HDPE", ne: "१ HP मोटर · HDPE" },
    whatsappInquiry: {
      en: "Hello, I would like to ask about the price and availability of Pump, tank and water fittings.",
      ne: "नमस्ते, म पानी मोटर पम्प, ट्याङ्की र फिटिङ्सको मूल्यबारे बुझ्न चाहन्छु।",
    },
  },
];

const SERVICES = [
  {
    number: "01",
    image: "/images/roof-curve.jpg",
    title: { en: "Greenhouse & Polyhouse Structures", ne: "ग्रीनहाउस तथा पोलीहाउस निर्माण" },
    description: {
      en: "Curve Arch or Inverse-V GI/MS steel structures with ≤ 3m pillar spacing and M15 concrete footings.",
      ne: "जग्गाको अवस्थाअनुसार Curve वा Inverse-V स्टिल संरचना, ≤ ३ मि. पिलर दूरी र M15 मसला जग।",
    },
  },
  {
    number: "02",
    image: "/images/roof-inverse-v.jpg",
    title: { en: "Estimation Agent & Official Paper Bill", ne: "इस्टिमेसन एजेन्ट र कागजी बिल" },
    description: {
      en: "Instant area, 1m dams, 40cm gaps, polymer (GSM/Micron), jali, sensors & printable Aagami bill.",
      ne: "१ मि. ड्याङ, ४० से.मि. बाटो, पाइप, पोलिमर (GSM/Micron), जाली र प्रिन्ट हुने आधिकारिक बिल।",
    },
  },
  {
    number: "03",
    image: "/images/polymer-uv.jpg",
    title: { en: "UV Film, Seal Polymer & Jali Supply", ne: "UV फिल्म, सिल पोलिमर र जाली आपूर्ति" },
    description: {
      en: "Genuine Pokhara stock of 200 micron UV film, Silpaulin GSM sheets, C-profile, and insect mesh.",
      ne: "२०० माइक्रोन UV फिल्म, GSM सिलपोलिन, C-प्रोफाइल, जिगज्याग तार र इन्सेक्ट नेटको भरपर्दो आपूर्ति।",
    },
  },
  {
    number: "04",
    image: "/images/interior-dams-drip.jpg",
    title: { en: "Drip Irrigation, Motor & Sensors", ne: "थोपा सिँचाइ, मोटर र स्मार्ट सेन्सर" },
    description: {
      en: "16mm inline drip lines per dam, 1 HP booster pump, auto-mixture fertigation & climate probes.",
      ne: "प्रत्येक ड्याङमा ड्रिप लाइन, १ HP मोटर पम्प, अटो-मिक्सर फर्टिगेसन र क्लाइमेट सेन्सर जडान।",
    },
  },
];

const FIELD_TIPS = [
  {
    title: { en: "How long does UV film last?", ne: "UV फिल्म कति वर्ष टिक्छ?" },
    body: {
      en: "Quality 200 micron 5-layer UV stabilized film typically lasts 4–5 years in Nepal mid-hills when locked tightly with C-profile and zigzag spring wire.",
      ne: "गुणस्तरीय २०० माइक्रोन UV फिल्मलाई C-प्रोफाइल र जिगज्याग तारले राम्ररी कसेमा नेपालको पहाडी भेगमा ४–५ वर्षसम्म सहजै टिक्छ।",
    },
  },
  {
    title: { en: "Greenhouse sidewall ventilation", ne: "ग्रीनहाउसमा हावा आवतजावत (भेन्टिलेसन)" },
    body: {
      en: "Combining a 0.7m bottom apron with 40-mesh or 50-mesh insect net sidewalls keeps afternoon heat down while blocking whiteflies and aphids.",
      ne: "तल ०.७ मि. एप्रोन र माथि ४० वा ५० मेस इन्सेक्ट जाली राख्दा भित्रको तापक्रम नियन्त्रित रहन्छ र किरा पस्न पाउँदैन।",
    },
  },
  {
    title: { en: "Drip lines and filtration", ne: "थोपा सिँचाइ र फिल्टरको महत्त्व" },
    body: {
      en: "Always pair 16mm inline drip laterals with a 120-mesh screen or disc filter to prevent sand or silt from clogging emitters during monsoon.",
      ne: "वर्षायाममा बालुवा वा लेदोले ड्रिप प्वाल थुनिन नदिन १६mm ड्रिप लाइनसँग अनिवार्य १२० मेस स्क्रिन वा डिस्क फिल्टर जडान गर्नुहोस्।",
    },
  },
  {
    title: { en: "Drainage on hillside farms", ne: "पाखो र भिरालो जग्गामा निकास व्यवस्था" },
    body: {
      en: "Dig a perimeter rainwater diversion trench outside the polyhouse and use M15 concrete footings (0.75m deep) for sloped or windy plots.",
      ne: "भिरालो जग्गामा ग्रीनहाउस बाहिर पानी तर्काउने नाली बनाउनुहोस् र बलियो पकडका लागि ०.७५ मि. गहिरो M15 मसला जग हाल्नुहोस्।",
    },
  },
];

const HERO_SLIDES = [
  {
    image: "/images/farmer-tomato-greenhouse.jpg",
    title: {
      en: "Practical systems for local farms",
      ne: "नेपाली किसानका लागि व्यावहारिक ग्रीनहाउस",
    },
    badge: { en: "Built for local conditions", ne: "स्थानीय हावापानीअनुकूल" },
  },
  {
    image: "/images/hero-greenhouse.jpg",
    title: {
      en: "Commercial GI polyhouses in Pokhara",
      ne: "पोखरामा व्यावसायिक GI पोलीहाउस निर्माण",
    },
    badge: { en: "≤ 3m pillar spacing", ne: "≤ ३ मि. बलियो पिलर दूरी" },
  },
  {
    image: "/images/roof-curve.jpg",
    title: {
      en: "Curved arch UV stabilized structures",
      ne: "कर्भ आर्च UV पोलिमर संरचना",
    },
    badge: { en: "Wind & hail resistant", ne: "हावा र असिना प्रतिरोधी" },
  },
  {
    image: "/images/roof-inverse-v.jpg",
    title: {
      en: "Inverse-V gable truss greenhouses",
      ne: "इन्भर्स-V ट्रस ग्रीनहाउस संरचना",
    },
    badge: { en: "High-clearance roof", ne: "उच्च छानो र हावा निकास" },
  },
  {
    image: "/images/interior-dams-drip.jpg",
    title: {
      en: "1m raised dams with 40cm walkways & drip",
      ne: "१ मि. ड्याङ, ४० से.मि. बाटो र थोपा सिँचाइ",
    },
    badge: { en: "Precision root watering", ne: "प्रत्येक बोटमा थोपा सिँचाइ" },
  },
  {
    image: "/images/ref/aagami-hills-2.jpg",
    title: {
      en: "Engineered for Nepal hills & valleys",
      ne: "नेपालका पहाड र उपत्यकाका लागि उपयुक्त",
    },
    badge: { en: "M15 concrete footings", ne: "M15 मसला जगसहित" },
  },
  {
    image: "/images/ref/aagami-nursery.jpg",
    title: {
      en: "Healthy nursery & seedling setups",
      ne: "स्वस्थ नर्सरी र बेर्ना उत्पादन प्रणाली",
    },
    badge: { en: "High germination yield", ne: "उच्च उमारशक्ति" },
  },
  {
    image: "/images/ref/aagami-frame.jpg",
    title: {
      en: "Heavy-duty GI & MS steel pipe frames",
      ne: "बलियो GI तथा MS स्टिल पाइप फ्रेम",
    },
    badge: { en: "B-Class steel pipes", ne: "बी-क्लास स्टिल पाइप" },
  },
  {
    image: "/images/sensors-automixture.jpg",
    title: {
      en: "1 HP motor, auto-mixture & smart sensors",
      ne: "१ HP मोटर, अटो-मिक्सर र स्मार्ट सेन्सर",
    },
    badge: { en: "Automated fertigation", ne: "स्वचालित मल तथा सिँचाइ" },
  },
  {
    image: "/images/polymer-uv.jpg",
    title: {
      en: "UV (Micron) & Seal (GSM) locking rails",
      ne: "UV (माइक्रोन) र सिल (GSM) लकिङ प्रणाली",
    },
    badge: { en: "C-Profile & zigzag wire", ne: "C-प्रोफाइल र जिगज्याग तार" },
  },
];

const LANG_STORAGE_KEY = "aagami_home_lang_v1";

function CategoryIcon({ icon }: { icon: MaterialItem["icon"] }) {
  switch (icon) {
    case "leaf":
      return <Leaf size={18} />;
    case "shield":
      return <ShieldCheck size={18} />;
    case "droplets":
      return <Droplets size={18} />;
    case "cpu":
      return <Cpu size={18} />;
    case "wrench":
      return <Wrench size={18} />;
  }
}

export function HomeShowcase() {
  const [lang, setLang] = useState<Lang>("en");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<MaterialCategory>("all");
  const [heroIdx, setHeroIdx] = useState(0);
  const [loadedSlides, setLoadedSlides] = useState<Set<number>>(() => new Set([0, 1]));
  const [carouselPaused, setCarouselPaused] = useState(false);

  useEffect(() => {
    setLoadedSlides((prev) => {
      const nextIdx = (heroIdx + 1) % HERO_SLIDES.length;
      const prevIdx = (heroIdx - 1 + HERO_SLIDES.length) % HERO_SLIDES.length;
      if (prev.has(heroIdx) && prev.has(nextIdx) && prev.has(prevIdx)) return prev;
      const next = new Set(prev);
      next.add(heroIdx);
      next.add(nextIdx);
      next.add(prevIdx);
      return next;
    });
  }, [heroIdx]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === "ne" || saved === "en") {
        setLang(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (carouselPaused) return;
    const timer = window.setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [carouselPaused]);

  const currentSlide = HERO_SLIDES[heroIdx] ?? HERO_SLIDES[0];

  const switchLang = (next: Lang) => {
    setLang(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MATERIALS.filter((item) => {
      if (selectedCategory !== "all" && item.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.title.en.toLowerCase().includes(q) ||
        item.title.ne.toLowerCase().includes(q) ||
        item.description.en.toLowerCase().includes(q) ||
        item.description.ne.toLowerCase().includes(q) ||
        item.specTag.en.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory]);

  const categories: Array<{ id: MaterialCategory; en: string; ne: string }> = [
    { id: "all", en: "All materials", ne: "सबै सामग्री" },
    { id: "greenhouse", en: "Greenhouse", ne: "ग्रीनहाउस" },
    { id: "irrigation", en: "Irrigation", ne: "सिँचाइ" },
    { id: "automation", en: "Automation", ne: "अटोमेसन" },
    { id: "water", en: "Water systems", ne: "पानी प्रणाली" },
  ];

  const isNe = lang === "ne";

  return (
    <div className="min-h-screen overflow-hidden bg-[#f8f7f1] text-[#173b2b] antialiased">
      {/* Top Pokhara Info Strip (Matches Reference) */}
      <div className="bg-[#183f2d] px-4 py-2 text-center text-xs font-medium tracking-wide text-[#dce9c7]">
        {isNe
          ? "बिरौटा, पोखरा-१७, कास्की · ०६१-४५५३०४ · नेपालका लागि आधुनिक कृषि समाधान"
          : "Birauta, Pokhara-17, Kaski · 061-455304 · Growing solutions for Nepal"}
      </div>

      {/* ================================================================= */}
      {/* HEADER — Responsive on Mobile (360px+) & Locked Widths on Desktop */}
      {/* ================================================================= */}
      <header className="sticky top-0 z-40 border-b border-[#173b2b]/10 bg-[#f8f7f1]/95 backdrop-blur">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-2 px-3 sm:h-[76px] sm:gap-3 sm:px-5 lg:px-8">
          <a
            href="#home"
            className="flex min-w-0 flex-1 items-center gap-2 sm:w-[210px] sm:flex-none sm:gap-3"
            aria-label="Aagami Agriculture Suppliers home"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#dce9c7] text-[#173b2b] sm:h-11 sm:w-11 sm:rounded-2xl">
              <Sprout className="h-5 w-5 sm:h-[23px] sm:w-[23px]" />
            </span>
            <span className="min-w-0 leading-tight">
              <strong className="block truncate text-[13px] tracking-tight text-[#173b2b] sm:text-base">
                {isNe ? "आगामी" : "AAGAMI"}
              </strong>
              <span className="block truncate text-[9px] font-semibold uppercase tracking-[0.1em] text-[#607763] sm:text-[10px] sm:tracking-[0.15em]">
                {isNe ? "एग्रिकल्चर · पोखरा" : "Agriculture Suppliers"}
              </span>
            </span>
          </a>

          <nav className="hidden items-center justify-center gap-6 lg:flex">
            {[
              { href: "#about", en: "About", ne: "परिचय" },
              { href: "#services", en: "Services", ne: "सेवाहरू" },
              { href: "#products", en: "Shop", ne: "सामग्री" },
              { href: "#learn", en: "Learn", ne: "जानकारी" },
              { href: "#projects", en: "Projects", ne: "परियोजना" },
              { href: "#contact", en: "Contact", ne: "सम्पर्क" },
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="min-w-[54px] text-center text-sm font-medium text-[#4f6756] transition hover:text-[#db7548]"
              >
                {isNe ? link.ne : link.en}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2">
            {/* Compact on mobile, fixed-width on sm+ so EN ↔ नेपाली never shifts */}
            <button
              type="button"
              onClick={() => switchLang(isNe ? "en" : "ne")}
              aria-label="Change language"
              className="inline-flex min-w-[62px] items-center justify-center gap-1 rounded-full border border-[#173b2b]/15 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#173b2b] transition hover:border-[#d9754b] hover:text-[#bf5d37] sm:min-w-[92px] sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs"
            >
              <Languages className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">{isNe ? "EN" : "नेपाली"}</span>
              <span className="hidden sm:inline">{isNe ? "English" : "नेपाली"}</span>
            </button>

            <Link
              href="/agent-estimation"
              className="inline-flex items-center justify-center gap-1 rounded-full bg-[#183f2d] px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-[#245940] sm:min-w-[162px] sm:gap-1.5 sm:px-4 sm:py-2.5 sm:text-sm"
            >
              <Calculator className="h-3.5 w-3.5 shrink-0 text-[#dce9c7] sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">
                {isNe ? "इस्टिमेसन एजेन्ट" : "Estimation Agent"}
              </span>
              <span className="sm:hidden">{isNe ? "एजेन्ट" : "Agent"}</span>
            </Link>

            <a
              href={buildWhatsAppUrl(
                isNe
                  ? "नमस्ते आगामी एग्रिकल्चर सप्लायर्स, म ग्रीनहाउसबारे सल्लाह लिन चाहन्छु।"
                  : "Hello Aagami Agriculture Suppliers, I would like to talk to your team."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden min-w-[156px] items-center justify-center rounded-full bg-[#d9754b] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#bf5d37] xl:inline-flex"
            >
              {isNe ? "सम्पर्क गर्नुहोस्" : "Talk to our team"}
              <ArrowRight size={15} className="ml-1.5 shrink-0" />
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[#173b2b] hover:bg-[#e9eddf] lg:hidden"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#173b2b]/10 bg-[#f8f7f1] px-5 py-4 lg:hidden">
            <div className="flex flex-col gap-3 text-base font-semibold text-[#173b2b]">
              {[
                { href: "#about", en: "About", ne: "हाम्रो बारेमा" },
                { href: "#services", en: "Services", ne: "सेवाहरू" },
                { href: "#products", en: "Explore Materials", ne: "सामग्रीहरू" },
                { href: "#learn", en: "Field Knowledge", ne: "प्राविधिक जानकारी" },
                { href: "#projects", en: "Gallery", ne: "फिल्ड तस्बिर" },
                { href: "#contact", en: "Contact", ne: "सम्पर्क" },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1 hover:text-[#d9754b]"
                >
                  {isNe ? link.ne : link.en}
                </a>
              ))}
              <div className="mt-2 flex flex-wrap gap-2 border-t border-[#173b2b]/10 pt-3">
                <Link
                  href="/workspace"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-full border border-[#173b2b]/15 bg-white px-4 py-2 text-sm font-bold text-[#173b2b]"
                >
                  {isNe ? "अर्डर र बिलहरू" : "Orders & Bills"}
                </Link>
                <Link
                  href="/master-data"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-full border border-[#173b2b]/15 bg-white px-4 py-2 text-sm font-bold text-[#173b2b]"
                >
                  {isNe ? "दर रेट मास्टर" : "Admin Rates"}
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* ================================================================= */}
        {/* SECTION 0 (#home): REFERENCE HERO WITH REAL FARMER + NEPAL PHOTOS */}
        {/* ================================================================= */}
        <section
          id="home"
          className="relative isolate overflow-hidden bg-[#e9eddf]"
        >
          {/* Subtle atmospheric greenhouse backdrop matching reference */}
          <div className="absolute inset-0 -z-10">
            <Image
              src="/images/ref/aagami-farmer-1.jpg"
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover object-center opacity-[0.42]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#f8f7f1]/95 via-[#f8f7f1]/80 to-[#f8f7f1]/30" />
          </div>

          <div className="mx-auto grid min-h-[600px] max-w-7xl items-center gap-10 px-5 py-12 md:grid-cols-[1.02fr_0.98fr] lg:px-8 lg:py-16">
            <div className="max-w-xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#28583c]/15 bg-white/80 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#376244] backdrop-blur-xs">
                <Sprout size={15} className="text-[#d9754b]" />
                {isNe
                  ? "नेपालका लागि बलियो कृषि प्रविधि"
                  : "AGRICULTURE, MADE MORE RESILIENT"}
              </div>

              {/* Stable 2-line height so EN ↔ नेपाली never shifts vertically */}
              <h1 className="min-h-[108px] text-4xl font-semibold leading-[1.12] tracking-[-0.03em] text-[#173b2b] sm:min-h-[126px] sm:text-5xl lg:min-h-[138px] lg:text-[3.55rem]">
                {isNe ? (
                  <>
                    मौसम जस्तोसुकै होस्,
                    <span className="mt-1.5 block text-[#245940]">
                      उत्पादन सधैँ राम्रो।
                    </span>
                  </>
                ) : (
                  <>
                    Grow better,
                    <span className="mt-1.5 block text-[#245940]">
                      whatever the weather.
                    </span>
                  </>
                )}
              </h1>

              {/* Fixed min-height paragraph so CTA buttons stay locked in place */}
              <p className="mt-5 min-h-[84px] max-w-lg text-base leading-7 text-[#425a48] sm:text-lg sm:leading-8">
                {isNe
                  ? "नेपालभरका किसानका लागि बलिया ग्रीनहाउस, UV/सिल पोलिमर, थोपा सिँचाइ, स्मार्ट सेन्सर र तुरुन्त प्रिन्ट हुने कागजी बिल।"
                  : "Thoughtful greenhouse structures, UV & Seal polymers, drip irrigation, smart sensors, and instant printable paper bills for farms across Nepal."}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-2.5 sm:gap-3">
                <Link
                  href="/agent-estimation"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#183f2d] px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#183f2d]/15 transition hover:-translate-y-0.5 hover:bg-[#245940] sm:w-auto sm:min-w-[225px] sm:px-6 sm:text-base"
                >
                  <Calculator size={18} className="shrink-0 text-[#dce9c7]" />
                  {isNe ? "इस्टिमेसन एजेन्ट खोल्नुहोस्" : "Open Estimation Agent"}
                  <ArrowRight size={17} className="shrink-0" />
                </Link>

                <a
                  href="#products"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-[#173b2b]/20 bg-white/90 px-4 py-3 text-sm font-bold text-[#173b2b] transition hover:bg-white sm:flex-none sm:min-w-[165px] sm:px-6 sm:py-3.5 sm:text-base"
                >
                  {isNe ? "सामग्री हेर्नुहोस्" : "Explore Materials"}
                </a>

                <Link
                  href="/workspace"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-[#173b2b]/15 bg-[#dce9c7]/75 px-4 py-3 text-sm font-bold text-[#173b2b] transition hover:bg-[#dce9c7] sm:flex-none sm:min-w-[140px] sm:px-5 sm:py-3.5"
                >
                  {isNe ? "अर्डर र बिल" : "Orders & Bills"}
                </Link>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-[#4f6756] sm:text-sm">
                <span>
                  {isNe
                    ? "योजना · सामग्री आपूर्ति · जडान · प्राविधिक सहयोग"
                    : "Planning · Supply · Installation · Aftercare"}
                </span>
              </div>
            </div>

            {/* Right Interactive Auto-Advancing Hero Carousel (Matches Reference Screenshot 3) */}
            <div
              className="relative mx-auto w-full max-w-[540px] pb-5"
              onMouseEnter={() => setCarouselPaused(true)}
              onMouseLeave={() => setCarouselPaused(false)}
            >
              <div className="relative overflow-hidden rounded-[28px] border-[5px] border-white bg-[#dce4d8] shadow-2xl shadow-[#173b2b]/18">
                <div className="relative aspect-[4/4.2] w-full overflow-hidden sm:aspect-[4/3.9]">
                  {HERO_SLIDES.map((slide, idx) => {
                    if (!loadedSlides.has(idx)) return null;
                    return (
                      <Image
                        key={slide.image}
                        src={slide.image}
                        alt={isNe ? slide.title.ne : slide.title.en}
                        fill
                        priority={idx === 0}
                        sizes="(max-width: 768px) 100vw, 540px"
                        className={`object-cover transition-all duration-700 ${
                          idx === heroIdx
                            ? "opacity-100 scale-100"
                            : "pointer-events-none opacity-0 scale-105"
                        }`}
                      />
                    );
                  })}

                  {/* Top-Right Slide Counter + Dots Pill (Exact Reference Style) */}
                  <div className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 shadow-md backdrop-blur-xs sm:right-4 sm:top-4 sm:gap-2 sm:px-3 sm:py-1.5">
                    <span className="font-mono text-[10px] font-extrabold text-[#173b2b] sm:text-[11px]">
                      {String(heroIdx + 1).padStart(2, "0")} /{" "}
                      {String(HERO_SLIDES.length).padStart(2, "0")}
                    </span>
                    <div className="flex items-center gap-1">
                      {HERO_SLIDES.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setHeroIdx(idx)}
                          aria-label={`Go to slide ${idx + 1}`}
                          className={`h-1.5 rounded-full transition-all sm:h-2 ${
                            idx === heroIdx
                              ? "w-4 bg-[#183f2d] sm:w-5"
                              : "w-1.5 bg-[#173b2b]/25 hover:bg-[#173b2b]/50 sm:w-2"
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Left / Right Carousel Arrows */}
                  <button
                    type="button"
                    onClick={() =>
                      setHeroIdx(
                        (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
                      )
                    }
                    aria-label="Previous slide"
                    className="absolute left-3.5 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#173b2b] shadow-md transition hover:scale-105 hover:bg-white"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setHeroIdx((prev) => (prev + 1) % HERO_SLIDES.length)
                    }
                    aria-label="Next slide"
                    className="absolute right-3.5 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#173b2b] shadow-md transition hover:scale-105 hover:bg-white"
                  >
                    <ChevronRight size={20} />
                  </button>

                  {/* Bottom Floating White Caption Card */}
                  <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between gap-3 rounded-2xl bg-white/95 px-4 py-3.5 shadow-lg backdrop-blur-xs">
                    <div className="min-w-0">
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#607763]">
                        {isNe ? "आगामी एग्रिकल्चर" : "AAGAMI AGRICULTURE"}
                      </p>
                      <p className="mt-0.5 truncate text-sm font-semibold text-[#173b2b] sm:text-base">
                        {isNe ? currentSlide.title.ne : currentSlide.title.en}
                      </p>
                    </div>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#e6f0da] text-[#183f2d]">
                      <Leaf size={18} />
                    </span>
                  </div>
                </div>
              </div>

              {/* Terracotta Trust Pill overlapping bottom-left of carousel */}
              <div className="absolute bottom-0 left-5 z-20 inline-flex items-center gap-1.5 rounded-full bg-[#d9754b] px-4 py-2 text-xs font-bold text-white shadow-lg">
                <CheckCircle2 size={14} />
                <span>
                  {isNe ? currentSlide.badge.ne : currentSlide.badge.en}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* SECTION 1 (#about): ROOTED IN NEPAL (Exact Reference Layout) */}
        {/* ================================================================= */}
        <section
          id="about"
          className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:grid-cols-[0.82fr_1.18fr] md:items-center lg:px-8 lg:py-26"
        >
          <div className="relative">
            <div className="absolute -left-5 -top-5 h-24 w-24 rounded-full border border-[#d9754b]/40" />
            <div className="relative h-[380px] w-full overflow-hidden rounded-[30px] shadow-xl">
              <Image
                src="/images/ref/aagami-interior.jpg"
                alt={
                  isNe
                    ? "ग्रीनहाउस भित्र हुर्कँदै गरेका बिरुवाहरू"
                    : "Greenhouse interior with growing plants"
                }
                fill
                sizes="(max-width: 768px) 100vw, 40vw"
                className="object-cover"
              />
            </div>
            <div className="absolute -bottom-5 right-4 rounded-2xl border border-[#173b2b]/10 bg-white px-5 py-4 shadow-lg">
              <p className="text-xs font-bold uppercase tracking-widest text-[#d9754b]">
                {isNe ? "पोखरा · नेपाल" : "Pokhara · Nepal"}
              </p>
              <p className="mt-1 text-sm font-semibold text-[#173b2b]">
                {isNe ? "तपाईंको उत्पादन बढाउन सँगै" : "Here to help you grow"}
              </p>
            </div>
          </div>

          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#d9754b]">
              {isNe ? "नेपालमै आधारित सेवा" : "ROOTED IN NEPAL"}
            </p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.03em] text-[#173b2b] sm:text-5xl">
              {isNe
                ? "तपाईंको खेतबारीअनुसार व्यावहारिक खेती प्रणाली।"
                : "Practical growing systems, built around your farm."}
            </h2>
            <p className="mt-5 text-base leading-8 text-[#506455]">
              {isNe
                ? "आगामी एग्रिकल्चर सप्लायर्स (बिरौटा, पोखरा-१७) ले व्यावसायिक किसान, सहकारी र कृषि फर्महरूका लागि गुणस्तरीय ग्रीनहाउस संरचना, पोलिमर, जाली, थोपा सिँचाइ र स्मार्ट सेन्सर आपूर्ति तथा जडान गर्दछ।"
                : "Based in Birauta, Pokhara-17, Aagami Agriculture Suppliers partners with commercial farmers, nurseries, and cooperatives across Nepal—delivering honest BOQ estimates, durable steel frames, and reliable field installation."}
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                isNe ? "≤ ३ मिटर पिलर दूरीको बलियो संरचना" : "≤ 3m pillar spacing structural standard",
                isNe ? "१ मि. ड्याङ र ४० से.मि. बाटो स्वचालित हिसाब" : "Auto 1m dams & 40cm walkway layout",
                isNe ? "UV (Micron) र Seal (GSM) पोलिमर विकल्प" : "UV (Micron) & Seal (GSM) polymer grades",
                isNe ? "तुरुन्त प्रिन्ट हुने आधिकारिक कागजी बिल" : "Printable Aagami paper quotation bill",
              ].map((point) => (
                <div
                  key={point}
                  className="flex items-center gap-2 text-sm font-semibold text-[#173b2b]"
                >
                  <CheckCircle2 size={17} className="shrink-0 text-[#287a50]" />
                  <span>{point}</span>
                </div>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-4 border-t border-[#173b2b]/10 pt-5">
              <div>
                <p className="text-sm font-extrabold text-[#173b2b]">
                  {isNe ? "आगामी एग्रिकल्चर सप्लायर्स" : "Aagami Agriculture Suppliers"}
                </p>
                <p className="text-xs text-[#607763]">
                  {isNe
                    ? "बिरौटा, पोखरा-१७ · ०६१-४५५३०४"
                    : "Birauta, Pokhara-17, Kaski · 061-455304"}
                </p>
              </div>
              <Link
                href="/agent-estimation"
                className="ml-auto inline-flex items-center gap-1.5 text-sm font-bold text-[#d9754b] hover:text-[#bf5d37]"
              >
                {isNe ? "तुरुन्त लागत निकाल्नुहोस्" : "Try Estimation Agent"}
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* SECTION 2 (#services): DEEP FOREST BAND (#183f2d) */}
        {/* ================================================================= */}
        <section id="services" className="bg-[#183f2d] py-20 text-white lg:py-24">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#dce9c7]">
                  {isNe ? "हाम्रा सेवाहरू" : "OUR SERVICES"}
                </p>
                <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.03em] sm:text-5xl">
                  {isNe
                    ? "ग्रीनहाउस र सिँचाइका लागि पूर्ण प्राविधिक साथ।"
                    : "From site planning to full greenhouse installation."}
                </h2>
              </div>
              <Link
                href="/agent-estimation"
                className="inline-flex w-fit items-center gap-2 rounded-full bg-[#dce9c7] px-5 py-3 text-sm font-bold text-[#173b2b] transition hover:bg-white"
              >
                <Calculator size={16} />
                {isNe ? "इस्टिमेसन एजेन्ट" : "Open Estimation Agent"}
                <ArrowRight size={15} />
              </Link>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {SERVICES.map((service) => (
                <article
                  key={service.number}
                  className="group overflow-hidden rounded-[24px] border border-white/10 bg-white/[0.06] transition duration-300 hover:-translate-y-1 hover:bg-white/[0.1]"
                >
                  <div className="relative h-44 overflow-hidden bg-[#123022]">
                    <Image
                      src={service.image}
                      alt={isNe ? service.title.ne : service.title.en}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute left-3.5 top-3.5 rounded-full bg-[#183f2d]/85 px-2.5 py-0.5 font-mono text-xs font-bold text-[#dce9c7]">
                      {service.number}
                    </span>
                  </div>
                  <div className="p-5">
                    <h3 className="text-lg font-semibold leading-snug text-white">
                      {isNe ? service.title.ne : service.title.en}
                    </h3>
                    <p className="mt-2.5 text-sm leading-6 text-white/75">
                      {isNe ? service.description.ne : service.description.en}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* SECTION 3 (#products): EXPLORE MATERIALS AND CHOOSE WITH CONFIDENCE */}
        {/* ================================================================= */}
        <section id="products" className="px-5 py-20 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-8 lg:grid-cols-[1fr_0.8fr] lg:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#be613d]">
                  {isNe
                    ? "कृषि सामग्री पसल र जानकारी"
                    : "AGRICULTURE SHOP AND LEARNING"}
                </p>
                <h2 className="mt-4 max-w-3xl text-3xl font-semibold leading-tight tracking-[-0.04em] text-[#173b2b] sm:text-5xl">
                  {isNe
                    ? "सामग्रीहरू हेर्नुहोस् र ढुक्क भएर छान्नुहोस्।"
                    : "Explore materials and choose with confidence."}
                </h2>
              </div>
              <p className="max-w-2xl text-sm leading-7 text-[#617061] sm:text-base">
                {isNe
                  ? "ग्रीनहाउस, सिँचाइ र अटोमेसन सामग्रीहरूको काम, फाइदा र के जाँच गर्ने भनेर बुझ्नुहोस्। हालको मूल्य र स्टक यकिन गर्न हामीलाई सोध्नुहोस्।"
                  : "Learn what greenhouse, irrigation and automation materials do, their benefits and what to check. Ask us on WhatsApp to confirm current prices and availability."}
              </p>
            </div>

            {/* Search & Category Pills (Exact Reference Styling) */}
            <div className="mt-9 flex flex-col gap-4">
              <label className="relative block max-w-xl">
                <span className="sr-only">
                  {isNe ? "सामग्री खोज्नुहोस्" : "Search materials"}
                </span>
                <Search
                  size={19}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#6c7b6b]"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    isNe
                      ? "फिल्म, जाली, ड्रिप, फिल्टर वा सेन्सर खोज्नुहोस्..."
                      : "Try film, filter or sensor"
                  }
                  className="w-full rounded-2xl border border-[#173b2b]/15 bg-white py-4 pl-12 pr-4 text-sm text-[#173b2b] outline-none transition focus:border-[#477a50] focus:ring-4 focus:ring-[#477a50]/10"
                />
              </label>

              <div className="flex gap-2 overflow-x-auto pb-2">
                {categories.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`shrink-0 rounded-full border px-4 py-2.5 text-xs font-semibold transition ${
                        active
                          ? "border-[#1b4b32] bg-[#1b4b32] text-white"
                          : "border-[#173b2b]/15 bg-white text-[#4c6653] hover:border-[#1b4b32]/40"
                      }`}
                    >
                      {isNe ? cat.ne : cat.en}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 8 Transferred Material Cards */}
            <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {filteredMaterials.map((item) => (
                <article
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-[25px] border border-[#173b2b]/10 bg-white shadow-[0_10px_30px_rgba(20,50,30,0.04)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_45px_rgba(20,50,30,0.12)]"
                >
                  <div className="relative h-48 overflow-hidden bg-[#e9eddf]">
                    <Image
                      src={item.image}
                      alt={isNe ? item.title.ne : item.title.en}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute left-4 top-4 grid h-10 w-10 place-items-center rounded-xl bg-[#fffdf5]/95 text-[#214d34] shadow-sm">
                      <CategoryIcon icon={item.icon} />
                    </span>
                    <span className="absolute bottom-3 left-3 rounded-full bg-[#183f2d]/85 px-2.5 py-0.5 text-[11px] font-bold text-[#dce9c7]">
                      {isNe ? item.specTag.ne : item.specTag.en}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-lg font-semibold leading-snug text-[#173b2b]">
                      {isNe ? item.title.ne : item.title.en}
                    </h3>
                    <p className="mt-2 min-h-[52px] flex-1 text-sm leading-6 text-[#687568]">
                      {isNe ? item.description.ne : item.description.en}
                    </p>
                    <p className="mt-3 text-[11px] font-semibold text-[#5b755d]">
                      {isNe
                        ? "मूल्य र स्टक सम्पर्कमा यकिन गरिन्छ"
                        : "Price and stock confirmed on inquiry"}
                    </p>
                    <div className="mt-3.5 flex items-center gap-2 border-t border-[#173b2b]/10 pt-3.5">
                      <a
                        href={buildWhatsAppUrl(
                          isNe ? item.whatsappInquiry.ne : item.whatsappInquiry.en
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#15803d] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#166534]"
                      >
                        <MessageCircle size={14} />
                        {isNe ? "ह्वाट्सएप" : "WhatsApp"}
                      </a>
                      <Link
                        href="/agent-estimation"
                        className="inline-flex items-center justify-center gap-1 rounded-full border border-[#173b2b]/15 bg-[#f8f7f1] px-3.5 py-2 text-xs font-bold text-[#173b2b] transition hover:bg-[#dce9c7]"
                      >
                        <Calculator size={13} />
                        {isNe ? "हिसाब" : "Estimate"}
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {filteredMaterials.length === 0 && (
              <div className="mt-8 rounded-2xl border border-[#173b2b]/10 bg-white p-8 text-center text-sm text-[#617061]">
                {isNe
                  ? "कुनै सामग्री फेला परेन। कृपया अर्को शब्द प्रयास गर्नुहोस्।"
                  : "No matching materials found. Try another keyword or select All materials."}
              </div>
            )}
          </div>
        </section>

        {/* ================================================================= */}
        {/* SECTION 4 (#learn): FIELD KNOWLEDGE (#eeeadd) */}
        {/* ================================================================= */}
        <section id="learn" className="bg-[#eeeadd] px-5 py-20 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#be613d]">
                  {isNe ? "फिल्ड ज्ञान" : "FIELD KNOWLEDGE"}
                </p>
                <h2 className="mt-4 max-w-2xl text-3xl font-semibold leading-tight tracking-[-0.04em] text-[#173b2b] sm:text-5xl">
                  {isNe
                    ? "छनोट गर्नुअघि जान्नुपर्ने उपयोगी कुराहरू।"
                    : "Useful checks before you choose."}
                </h2>
              </div>
              <Link
                href="/agent-estimation"
                className="inline-flex w-fit items-center gap-2 text-sm font-bold text-[#28583c] hover:text-[#d9754b]"
              >
                {isNe ? "इस्टिमेसन एजेन्टमा हिसाब गर्नुहोस्" : "Calculate in Estimation Agent"}
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-2">
              {FIELD_TIPS.map((tip, idx) => (
                <div
                  key={tip.title.en}
                  className="rounded-[22px] border border-[#173b2b]/10 bg-[#f8f7f1] p-6"
                >
                  <span className="font-mono text-xs font-bold text-[#be613d]">
                    0{idx + 1}
                  </span>
                  <h3 className="mt-2 text-lg font-semibold text-[#173b2b]">
                    {isNe ? tip.title.ne : tip.title.en}
                  </h3>
                  <p className="mt-2 text-sm leading-7 text-[#5d6c5f]">
                    {isNe ? tip.body.ne : tip.body.en}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* SECTION 5 (#projects): EDITORIAL MASONRY GALLERY (#eeeadd) */}
        {/* ================================================================= */}
        <section
          id="projects"
          className="border-t border-[#173b2b]/10 bg-[#eeeadd] py-20 lg:py-24"
        >
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#d9754b]">
                  {isNe ? "फिल्ड ग्यालरी" : "GALLERY"}
                </p>
                <h2 className="mt-4 text-3xl font-semibold tracking-[-0.04em] text-[#173b2b] sm:text-5xl">
                  {isNe
                    ? "हाम्रा ग्रीनहाउस र खेती प्रणालीहरूको झलक।"
                    : "A closer look at growing systems."}
                </h2>
              </div>
              <p className="max-w-md text-sm leading-7 text-[#637062]">
                {isNe
                  ? "नेपालका विभिन्न स्थानमा निर्मित ग्रीनहाउस संरचना, थोपा सिँचाइ, १ मि. ड्याङ र नर्सरीको वास्तविक दृश्य।"
                  : "A visual reference for greenhouse structures, irrigation, 1m dams, and nursery setups across Nepal."}
              </p>
            </div>

            <div className="mt-12 grid auto-rows-[220px] gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <figure className="group relative overflow-hidden rounded-[24px] sm:row-span-2 sm:h-[456px]">
                <Image
                  src="/images/ref/aagami-farmer-1.jpg"
                  alt="Farmer growing tomatoes inside a greenhouse"
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#153a29]/85 via-[#153a29]/30 to-transparent p-5 text-sm font-semibold text-white">
                  {isNe
                    ? "ग्रीनहाउसभित्र व्यावसायिक गोलभेँडा खेती"
                    : "Farmer growing tomatoes inside a greenhouse"}
                </figcaption>
              </figure>

              {[
                {
                  src: "/images/ref/aagami-hills-2.jpg",
                  en: "Crops growing with Nepal hills in view",
                  ne: "नेपालका पहाड र उपत्यकामा सुरक्षित खेती",
                },
                {
                  src: "/images/ref/aagami-curved-uv.jpg",
                  en: "Greenhouse with a curved roof and UV film",
                  ne: "कर्भ आर्च छानो र UV फिल्म ग्रीनहाउस",
                },
                {
                  src: "/images/ref/aagami-frame.jpg",
                  en: "GI pipe greenhouse frame before covering",
                  ne: "पोलिमर लगाउनुअघिको GI पाइप संरचना",
                },
                {
                  src: "/images/ref/aagami-nursery.jpg",
                  en: "Preparing seedling bags for nursery growing",
                  ne: "नर्सरी र बेर्ना व्यवस्थापन",
                },
              ].map((photo) => (
                <figure
                  key={photo.src}
                  className="group relative overflow-hidden rounded-[24px]"
                >
                  <Image
                    src={photo.src}
                    alt={isNe ? photo.ne : photo.en}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#153a29]/80 via-transparent to-transparent p-4 text-xs font-semibold text-white sm:text-sm">
                    {isNe ? photo.ne : photo.en}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* SECTION 6 (#contact): SAGE CTA CARD (#dce9c7) */}
        {/* ================================================================= */}
        <section id="contact" className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-24">
          <div className="relative overflow-hidden rounded-[34px] bg-[#dce9c7] px-7 py-12 sm:px-12 lg:px-16 lg:py-16">
            <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full border-[40px] border-white/25" />
            <div className="pointer-events-none absolute -bottom-28 right-48 h-64 w-64 rounded-full bg-[#d9754b]/10" />

            <div className="relative grid gap-10 md:grid-cols-[1.1fr_0.9fr] md:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#b65736]">
                  {isNe ? "अर्को सिजनको योजना बनाऔँ" : "LET’S PLAN YOUR NEXT SEASON"}
                </p>
                <h2 className="mt-4 max-w-2xl text-3xl font-semibold leading-tight tracking-[-0.04em] text-[#173b2b] sm:text-5xl">
                  {isNe
                    ? "तपाईं के खेती गर्न चाहनुहुन्छ, हामीलाई भन्नुहोस्।"
                    : "Tell us what you want to grow."}
                </h2>
                <p className="mt-5 max-w-lg text-sm leading-7 text-[#49614c] sm:text-base">
                  {isNe
                    ? "तपाईंको जग्गाको क्षेत्रफल, स्थान र खेती योजना पठाउनुहोस्। हामी सही लागत इस्टिमेट र प्राविधिक सल्लाह दिनेछौँ।"
                    : "Share your location, area, and crop plan. We’ll help you work out a practical greenhouse estimate and next step."}
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <a
                    href={buildWhatsAppUrl(
                      isNe
                        ? "नमस्ते आगामी एग्रिकल्चर, म ग्रीनहाउस निर्माणबारे सल्लाह लिन चाहन्छु।"
                        : "Hello Aagami Agriculture Suppliers, I would like to plan a greenhouse project."
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#15803d] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#166534]"
                  >
                    <MessageCircle size={17} />
                    {isNe ? "ह्वाट्सएप (+९७७ ९८५११४७५२१)" : "WhatsApp (+977 9851147521)"}
                  </a>
                  <a
                    href="tel:061455304"
                    className="inline-flex items-center gap-2 rounded-full bg-[#183f2d] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#245940]"
                  >
                    <Phone size={16} /> 061-455304
                  </a>
                  <Link
                    href="/agent-estimation"
                    className="inline-flex items-center gap-2 rounded-full bg-[#d9754b] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#bf5d37]"
                  >
                    <Calculator size={16} />
                    {isNe ? "इस्टिमेसन एजेन्ट" : "Open Estimation Agent"}
                  </Link>
                </div>
              </div>

              <div className="rounded-[24px] border border-[#173b2b]/10 bg-white/95 p-6 shadow-sm space-y-4 text-sm text-[#173b2b]">
                <h3 className="text-base font-extrabold text-[#173b2b]">
                  {isNe ? "सम्पर्क तथा कार्यालय विवरण" : "Visit or get in touch"}
                </h3>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#d9754b]" />
                  <div>
                    <p className="font-bold">{isNe ? "ठेगाना" : "Address"}</p>
                    <p className="text-[#506455]">
                      {isNe
                        ? "बिरौटा, पोखरा-१७, कास्की, नेपाल"
                        : "Birauta, Pokhara-17, Kaski, Nepal"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#d9754b]" />
                  <div>
                    <p className="font-bold">
                      {isNe ? "फोन र ह्वाट्सएप" : "Phone & WhatsApp"}
                    </p>
                    <p className="text-[#506455]">061-455304 · +977 9851147521</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#d9754b]" />
                  <div>
                    <p className="font-bold">{isNe ? "इमेल" : "Email"}</p>
                    <p className="text-[#506455]">info@aagamiagriculture.com.np</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#d9754b]" />
                  <div>
                    <p className="font-bold">{isNe ? "खुल्ने समय" : "Opening Hours"}</p>
                    <p className="text-[#506455]">
                      {isNe ? (
                        <>
                          आइतबार–शुक्रबार, बिहान ७–बेलुका ८ ·{" "}
                          <strong className="text-[#991b1b]">शनिबार बन्द</strong>
                        </>
                      ) : (
                        <>
                          Sunday to Friday, 7 am to 8 pm ·{" "}
                          <strong className="text-[#991b1b]">Closed on Saturday</strong>
                        </>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ================================================================= */}
      {/* FOOTER — Deep Forest (#153a29) Matching Reference */}
      {/* ================================================================= */}
      <footer className="bg-[#153a29] text-white pb-20 sm:pb-0">
        <div className="mx-auto grid max-w-7xl gap-9 px-5 py-12 md:grid-cols-[1fr_auto] md:items-center lg:px-8">
          <div>
            <a href="#home" className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-[#dce9c7]">
                <Sprout size={20} />
              </span>
              <span>
                <strong className="block text-sm tracking-wide">
                  {isNe ? "आगामी एग्रिकल्चर सप्लायर्स" : "AAGAMI AGRICULTURE SUPPLIERS"}
                </strong>
                <span className="text-xs text-white/60">
                  {isNe ? "बिरौटा, पोखरा-१७, नेपाल" : "Birauta, Pokhara-17, Nepal"}
                </span>
              </span>
            </a>
            <p className="mt-4 text-sm text-white/70">
              {isNe
                ? "नेपालका किसानलाई आधुनिक र भरपर्दो कृषि प्रविधिमा साथ दिँदै।"
                : "Helping Nepal grow with confidence."}
            </p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-white/75">
            <a href="#about" className="hover:text-white">
              {isNe ? "हाम्रो बारेमा" : "About"}
            </a>
            <a href="#services" className="hover:text-white">
              {isNe ? "सेवाहरू" : "Services"}
            </a>
            <a href="#products" className="hover:text-white">
              {isNe ? "सामग्री" : "Shop"}
            </a>
            <a href="#projects" className="hover:text-white">
              {isNe ? "ग्यालरी" : "Projects"}
            </a>
            <a href="#contact" className="hover:text-white">
              {isNe ? "सम्पर्क" : "Contact"}
            </a>
            <Link href="/agent-estimation" className="text-[#dce9c7] hover:text-white">
              {isNe ? "इस्टिमेसन एजेन्ट" : "Estimation Agent"}
            </Link>
            <Link href="/workspace" className="hover:text-white">
              {isNe ? "अर्डर र बिल" : "Orders & Bills"}
            </Link>
            <Link href="/master-data" className="hover:text-white">
              {isNe ? "दर रेट मास्टर" : "Admin Rates"}
            </Link>
          </div>

          <p className="border-t border-white/10 pt-5 text-[11px] text-white/50 md:col-span-2">
            © 2026 Aagami Agriculture Suppliers · Birauta, Pokhara-17, Kaski, Nepal · Tel: 061-455304 · WhatsApp: +977 9851147521
          </p>
        </div>
      </footer>

      {/* Floating WhatsApp Connect Icon on Bottom-Right (Exact Reference Position) */}
      <FloatingWhatsApp lang={lang} position="right" />
    </div>
  );
}
