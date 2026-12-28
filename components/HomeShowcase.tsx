"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  Clock,
  Cpu,
  Droplets,
  Languages,
  Leaf,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Sprout,
  Wrench,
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
      en: "200 micron UV stabilized covering film & heavy GSM Silpaulin sheets built for Nepal hail and sunlight.",
      ne: "नेपालको हावापानी र असिनाका लागि उपयुक्त २०० माइक्रोन UV फिल्म र बलियो GSM सिलपोलिन सिट।",
    },
    specTag: { en: "150–200 Micron / 120–250 GSM", ne: "१५०–२०० माइक्रोन / १२०–२५० GSM" },
    whatsappInquiry: {
      en: "Hello, I would like to ask about the price and availability of UV greenhouse film and Seal Polymer.",
      ne: "नमस्ते, म UV ग्रीनहाउस फिल्म र सिल पोलिमरको मूल्य तथा उपलब्धताबारे बुझ्न चाहन्छु।",
    },
  },
  {
    id: "shade-net",
    category: "greenhouse",
    image: "/images/ref/mat-shade-net.jpg",
    icon: "shield",
    title: { en: "Agro Shade Net (50% / 75%)", ne: "एग्रो सेड नेट जाली (५०% / ७५%)" },
    description: {
      en: "UV-stabilized green and black HDPE shade nets to protect nurseries, seedlings, and summer vegetables.",
      ne: "नर्सरी, बेर्ना र गर्मीयामका बालीलाई चर्को घामबाट जोगाउने हरियो तथा कालो HDPE सेड नेट।",
    },
    specTag: { en: "50% Green · 75% Black", ne: "५०% हरियो · ७५% कालो" },
    whatsappInquiry: {
      en: "Hello, I would like to ask about the price and availability of Agro Shade Net.",
      ne: "नमस्ते, म एग्रो सेड नेटको मूल्य तथा उपलब्धताबारे बुझ्न चाहन्छु।",
    },
  },
  {
    id: "insect-net",
    category: "greenhouse",
    image: "/images/jali-mesh.jpg",
    icon: "shield",
    title: { en: "Insect Net (40 / 50 Mesh Jali)", ne: "इन्सेक्ट नेट / किरा छेक्ने जाली (४० / ५० मेस)" },
    description: {
      en: "Fine-weave UV sidewall ventilation jali blocking whiteflies, aphids, and virus-carrying pests naturally.",
      ne: "हावा आवतजावत कायम राख्दै सेतो झिंगा, लाही र भाइरस सार्ने किराबाट बाली जोगाउने साइडवाल जाली।",
    },
    specTag: { en: "40-Mesh · 50-Mesh Anti-Virus", ne: "४० मेस · ५० मेस एन्टी-भाइरस" },
    whatsappInquiry: {
      en: "Hello, I would like to ask about the price and availability of Insect Net (40/50 mesh).",
      ne: "नमस्ते, म ४०/५० मेस इन्सेक्ट नेट (जाली) को मूल्य तथा उपलब्धताबारे बुझ्न चाहन्छु।",
    },
  },
  {
    id: "drip-line",
    category: "irrigation",
    image: "/images/ref/mat-drip-line.jpg",
    icon: "droplets",
    title: { en: "Drip Line & Irrigation Fittings", ne: "थोपा सिँचाइ (ड्रिप) पाइप र फिटिङ्स" },
    description: {
      en: "16mm inline drip laterals (30cm/40cm spacing), grommets, take-offs, and sub-main lines for every dam.",
      ne: "प्रत्येक ड्याङको जरामै पानी पुर्‍याउने १६mm इनलाइन ड्रिप पाइप, ग्रोमेट, टेक-अफ र सब-मेन फिटिङ्स।",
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
      en: "Irrigation Filter & Auto-Mixture Fertigation",
      ne: "सिँचाइ फिल्टर र अटो-मिक्सर फर्टिगेसन",
    },
    description: {
      en: "120-mesh disc/screen filtration and venturi auto-mixture fertilizer injectors for uniform crop feeding.",
      ne: "पानी छान्ने १२० मेस फिल्टर र मल समान रूपमा बालीमा पुर्‍याउने भेन्चुरी / अटो-मिक्सर प्रणाली।",
    },
    specTag: { en: "Screen / Disc + Venturi", ne: "स्क्रिन/डिस्क फिल्टर + भेन्चुरी" },
    whatsappInquiry: {
      en: "Hello, I would like to ask about the price and availability of Irrigation filter and fertigation unit.",
      ne: "नमस्ते, म सिँचाइ फिल्टर र अटो-मिक्सर फर्टिगेसनको मूल्यबारे बुझ्न चाहन्छु।",
    },
  },
  {
    id: "sprinkler-fogger",
    category: "irrigation",
    image: "/images/ref/mat-sprinkler.jpg",
    icon: "droplets",
    title: { en: "Micro Sprinkler & Overhead Fogger", ne: "माइक्रो स्प्रिङ्कलर र फगर सिस्टम" },
    description: {
      en: "Fine mist foggers and micro-sprinklers for nursery cooling, humidity control, and leafy greens.",
      ne: "नर्सरी र सागसब्जीमा चिस्यान कायम राख्ने र तापक्रम घटाउने माइक्रो स्प्रिङ्कलर तथा फगर।",
    },
    specTag: { en: "4-Way Fogger · Cooling Mist", ne: "४-वे फगर · कुलिङ मिस्ट" },
    whatsappInquiry: {
      en: "Hello, I would like to ask about the price and availability of Sprinkler and fogger systems.",
      ne: "नमस्ते, म स्प्रिङ्कलर र फगर सिस्टमको मूल्यबारे बुझ्न चाहन्छु।",
    },
  },
  {
    id: "sensors-controller",
    category: "automation",
    image: "/images/sensors-automixture.jpg",
    icon: "cpu",
    title: {
      en: "Timer, Climate Sensors & Controller",
      ne: "टाइमर, क्लाइमेट सेन्सर र स्मार्ट कन्ट्रोलर",
    },
    description: {
      en: "Temperature, humidity, soil moisture, light (PAR), and CO₂ sensors with automated irrigation timers.",
      ne: "तापक्रम, आर्द्रता, माटोको चिस्यान र प्रकाश मापन गर्ने सेन्सर तथा स्वचालित सिँचाइ टाइमर।",
    },
    specTag: { en: "Temp · RH · Soil · Smart Hub", ne: "तापक्रम · आर्द्रता · माटो · हब" },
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
      en: "Water Motor Pump, Tank & Fittings",
      ne: "पानी मोटर पम्प, ट्याङ्की र फिटिङ्स",
    },
    description: {
      en: "1 HP booster motor pumps, HDPE/PVC mainlines, ball valves, and water storage setups for greenhouses.",
      ne: "ग्रीनहाउसका लागि १ HP बुस्टर मोटर पम्प, HDPE/PVC मेनलाइन पाइप, भल्भ र ट्याङ्की सेटअप।",
    },
    specTag: { en: "1 HP Motor · HDPE Mainline", ne: "१ HP मोटर · HDPE मेनलाइन" },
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
    title: { en: "Greenhouse Design & Construction", ne: "ग्रीनहाउस डिजाइन तथा निर्माण" },
    description: {
      en: "Curve Arch or Inverse-V steel GI/MS structures engineered for Nepal terrain with 1m raised dams.",
      ne: "जग्गाको अवस्था र हावापानीअनुसार Curve वा Inverse-V स्टिल संरचना तथा १ मिटर ड्याङ (Dam) योजना।",
    },
  },
  {
    number: "02",
    image: "/images/roof-inverse-v.jpg",
    title: { en: "Instant BOQ & Paper Quotation Bill", ne: "तुरुन्त BOQ तथा कागजी बिल" },
    description: {
      en: "Automated pipe count, M15 concrete footings, polymer area (GSM/Micron), jali & printable NPR bill.",
      ne: "पाइप, M15 मसला, पोलिमर (GSM / Micron), जाली र जडानको स्पष्ट हिसाब र प्रिन्ट हुने आधिकारिक बिल।",
    },
  },
  {
    number: "03",
    image: "/images/polymer-uv.jpg",
    title: { en: "Polymer, Jali & Material Supply", ne: "पोलिमर, जाली तथा सामग्री आपूर्ति" },
    description: {
      en: "Trusted Pokhara supply of GI/MS pipes, 200 micron UV film, Seal Polymer (GSM), C-Profile & insect net.",
      ne: "GI/MS पाइप, २०० माइक्रोन UV फिल्म, Seal पोलिमर (GSM), C-प्रोफाइल र इन्सेक्ट नेटको भरपर्दो आपूर्ति।",
    },
  },
  {
    number: "04",
    image: "/images/sensors-automixture.jpg",
    title: { en: "Drip Irrigation, Motor & Smart Sensors", ne: "थोपा सिँचाइ, मोटर र स्मार्ट सेन्सर" },
    description: {
      en: "Inline drip laterals per dam, 1 HP pump, auto-mixture fertigation & temperature/humidity sensors.",
      ne: "प्रत्येक ड्याङमा ड्रिप लाइन, १ HP मोटर, अटो-मिक्सर फर्टिगेसन र तापक्रम/आर्द्रता सेन्सर जडान।",
    },
  },
];

const FIELD_GALLERY = [
  {
    image: "/images/ref/aagami-farmer-1.jpg",
    title: { en: "Commercial Tomato Harvest", ne: "व्यावसायिक गोलभेँडा उत्पादन" },
    subtitle: { en: "Healthy protected-crop rows in Nepal", ne: "ग्रीनहाउसभित्र स्वस्थ बाली उत्पादन" },
  },
  {
    image: "/images/ref/aagami-hills-2.jpg",
    title: { en: "Built for Nepal Hills & Valleys", ne: "नेपालका पहाड र उपत्यकाका लागि उपयुक्त" },
    subtitle: { en: "Engineered for Pokhara & mid-hill wind loads", ne: "पोखरा र मध्यपहाडी हावापानीअनुकूल संरचना" },
  },
  {
    image: "/images/ref/aagami-curved-uv.jpg",
    title: { en: "Curved Arch UV Polyhouse", ne: "कर्भ आर्च UV पोलीहाउस" },
    subtitle: { en: "Tight locking channel & storm-ready cover", ne: "बलियो लकिङ च्यानल र UV पोलिमर कभर" },
  },
  {
    image: "/images/ref/aagami-frame.jpg",
    title: { en: "GI Pipe Structural Framing", ne: "GI पाइप स्टिल फ्रेम निर्माण" },
    subtitle: { en: "≤ 3m pillar spacing with M15 concrete piers", ne: "≤ ३ मि. पिलर दूरी र M15 मसला जग" },
  },
  {
    image: "/images/ref/aagami-nursery.jpg",
    title: { en: "Nursery & Seedling Preparation", ne: "नर्सरी र बेर्ना व्यवस्थापन" },
    subtitle: { en: "Controlled shade & moisture for high germination", ne: "उच्च उमारशक्तिका लागि नियन्त्रित नर्सरी" },
  },
  {
    image: "/images/interior-dams-drip.jpg",
    title: { en: "1m Dams · 40cm Gaps & Drip Header", ne: "१ मि. ड्याङ · ४० से.मि. बाटो र ड्रिप" },
    subtitle: { en: "Clean raised beds with individual lateral valves", ne: "प्रत्येक ड्याङमा भल्भसहित थोपा सिँचाइ" },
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
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<MaterialCategory>("all");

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
    { id: "automation", en: "Automation", ne: "अटोमेसन / सेन्सर" },
    { id: "water", en: "Water systems", ne: "पानी प्रणाली" },
  ];

  const isNe = lang === "ne";

  return (
    <div className="min-h-screen overflow-hidden bg-[#f6f4ec] text-[#1b2e24]">
      {/* Sticky Header with Language Switch + Always-Visible Estimation Agent Icon */}
      <header className="sticky top-0 z-40 border-b border-[#dce4d8] bg-[#f6f4ec]/95 backdrop-blur">
        <div className="mx-auto flex h-[80px] max-w-7xl items-center justify-between gap-2.5 px-4 sm:px-5 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-3 min-w-0"
            aria-label="Aagami Agriculture Suppliers home"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#153d2b] text-[#d7edc9]">
              <Sprout size={24} />
            </span>
            <span className="truncate">
              <span className="block truncate text-sm font-extrabold tracking-[0.06em] text-[#153d2b] sm:text-base">
                {isNe ? "आगामी एग्रिकल्चर" : "AAGAMI AGRICULTURE"}
              </span>
              <span className="block truncate text-[11px] font-semibold tracking-[0.1em] text-[#5c7461]">
                {isNe ? "सप्लायर्स · पोखरा-१७" : "SUPPLIERS · POKHARA"}
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-[15px] font-semibold text-[#425749] xl:flex">
            <a href="#products" className="transition hover:text-[#287a50]">
              {isNe ? "सामग्रीहरू" : "Materials"}
            </a>
            <a href="#services" className="transition hover:text-[#287a50]">
              {isNe ? "हाम्रा सेवाहरू" : "Services"}
            </a>
            <a href="#gallery" className="transition hover:text-[#287a50]">
              {isNe ? "फिल्ड तस्बिर" : "Field Work"}
            </a>
            <a href="#approach" className="transition hover:text-[#287a50]">
              {isNe ? "काम गर्ने तरिका" : "How We Work"}
            </a>
            <a href="#contact" className="transition hover:text-[#287a50]">
              {isNe ? "सम्पर्क" : "Contact"}
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {/* Nepali / English Translate Toggle */}
            <div
              role="group"
              aria-label="Language switcher"
              className="inline-flex items-center rounded-full border border-[#c3d3c0] bg-white p-0.5 shadow-xs"
            >
              <button
                type="button"
                onClick={() => switchLang("en")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-extrabold transition sm:px-3 ${
                  !isNe
                    ? "bg-[#153d2b] text-white"
                    : "text-[#4a5c4e] hover:text-[#153d2b]"
                }`}
              >
                <Languages size={13} className="hidden sm:inline" />
                EN
              </button>
              <button
                type="button"
                onClick={() => switchLang("ne")}
                className={`rounded-full px-2.5 py-1.5 text-xs font-extrabold transition sm:px-3 ${
                  isNe
                    ? "bg-[#153d2b] text-white"
                    : "text-[#4a5c4e] hover:text-[#153d2b]"
                }`}
              >
                नेपाली
              </button>
            </div>

            <Link
              href="/agent-estimation"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#153d2b] px-3.5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#287a50] sm:px-4 sm:text-sm"
            >
              <Calculator size={16} className="text-[#d7edc9]" />
              <span className="hidden sm:inline">
                {isNe ? "इस्टिमेसन एजेन्ट" : "Estimation Agent"}
              </span>
              <span className="sm:hidden">{isNe ? "एजेन्ट" : "Agent"}</span>
            </Link>

            <a
              href="tel:061455304"
              className="hidden items-center gap-1.5 rounded-full border border-[#b9cbb9] bg-white px-3.5 py-2.5 text-sm font-bold text-[#153d2b] transition hover:bg-[#eaf1e6] md:inline-flex"
            >
              <Phone size={15} />
              <span>061-455304</span>
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section with Front Farmer & Greenhouse Photo Showcase */}
        <section className="relative isolate">
          <div className="absolute -right-40 -top-40 -z-10 h-[540px] w-[540px] rounded-full bg-[#dce9d5] blur-3xl" />
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-10 lg:grid-cols-[0.98fr_1.02fr] lg:px-8 lg:pb-22 lg:pt-14">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#cbd9c9] bg-white/90 px-4 py-2 text-sm font-bold text-[#355c3d]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#398052]" />
                {isNe
                  ? "बिरौटा, पोखरा-१७, कास्की · ग्रीनहाउस तथा कृषि पूर्वाधार"
                  : "Birauta, Pokhara-17, Kaski · Greenhouse & Irrigation Experts"}
              </div>

              <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.15] tracking-tight text-[#153d2b] sm:text-5xl lg:text-[3.35rem]">
                {isNe ? (
                  <>
                    आधुनिक खेतीका लागि
                    <span className="mt-2 block text-[#287a50]">
                      सही योजना, बलियो ग्रीनहाउस।
                    </span>
                  </>
                ) : (
                  <>
                    Built for Nepali Farmers,
                    <span className="mt-2 block text-[#287a50]">
                      Engineered for Higher Yield.
                    </span>
                  </>
                )}
              </h1>

              <p className="mt-5 max-w-xl text-lg leading-8 text-[#4a5c4e]">
                {isNe
                  ? "ग्रीनहाउस डिजाइन, १ मिटर ड्याङ (Dam), GI/MS पाइप, M15 मसला, UV/सिल पोलिमर, थोपा सिँचाइ र स्मार्ट सेन्सरको सही लागत अनुमान—तुरुन्तै कागजी बिल प्रिन्ट गर्नुहोस्।"
                  : "Plan your greenhouse structure, 1m raised dams, GI/MS steel pipes, M15 concrete footings, UV/Seal polymer cover, jali, drip irrigation, and sensors—with instant printable Aagami paper bills."}
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/agent-estimation"
                  className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#153d2b] px-7 py-4 text-base font-bold text-white shadow-lg shadow-[#153d2b]/15 transition hover:-translate-y-0.5 hover:bg-[#287a50]"
                >
                  <Calculator size={19} className="text-[#d7edc9]" />
                  {isNe ? "इस्टिमेसन एजेन्ट खोल्नुहोस्" : "Open Estimation Agent"}
                  <ArrowRight size={18} />
                </Link>
                <a
                  href="#products"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#b9cbb9] bg-white/90 px-6 py-4 text-base font-bold text-[#153d2b] transition hover:bg-white"
                >
                  {isNe ? "सामग्रीहरू हेर्नुहोस्" : "Explore Materials"}
                </a>
                <Link
                  href="/workspace"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#dce4d8] bg-[#eaf1e6] px-6 py-4 text-base font-bold text-[#153d2b] transition hover:bg-[#dce9d5]"
                >
                  {isNe ? "अर्डर र बिलहरू" : "Orders & Bills"}
                </Link>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-[#526356]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={16} className="text-[#287a50]" />
                  {isNe ? "बिरौटा, पोखरा-१७, कास्की" : "Birauta, Pokhara-17, Kaski"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={16} className="text-[#287a50]" />
                  {isNe
                    ? "आइत–शुक्र, बिहान ७ – बेलुका ८ (शनिबार बन्द)"
                    : "Sun–Fri, 7 AM – 8 PM (Closed Saturday)"}
                </span>
              </div>
            </div>

            {/* Front Home Visual Collage: Farmer + Real Nepal Greenhouses */}
            <div className="relative mx-auto w-full max-w-[650px]">
              <div className="absolute -inset-4 rounded-[2.5rem] bg-[#dce9d5]/70 blur-2xl" />
              <div className="relative overflow-hidden rounded-[2rem] border border-white/90 bg-[#e8eee2] p-3 shadow-2xl shadow-[#173d2a]/12">
                {/* Main Hero Photo: Nepali Farmer inside Tomato Greenhouse */}
                <div className="relative overflow-hidden rounded-[1.4rem] bg-[#dce4d8]">
                  <img
                    src="/images/farmer-tomato-greenhouse.jpg"
                    alt={
                      isNe
                        ? "ग्रीनहाउसभित्र गोलभेँडा निरीक्षण गर्दै नेपाली किसान"
                        : "Nepali farmer inspecting ripe red tomatoes inside a UV commercial greenhouse"
                    }
                    className="block aspect-[16/10] w-full object-cover"
                  />
                  <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#153d2b]/85 px-4 py-2.5 text-white backdrop-blur-sm">
                    <span className="text-xs font-bold sm:text-sm">
                      {isNe
                        ? "व्यावसायिक गोलभेँडा तथा तरकारी ग्रीनहाउस · नेपाल"
                        : "Protected Commercial Vegetable Cultivation · Nepal"}
                    </span>
                    <span className="rounded-full bg-[#d7edc9] px-2.5 py-0.5 text-[11px] font-extrabold text-[#153d2b]">
                      {isNe ? "पोखरा · कास्की" : "Pokhara · Kaski"}
                    </span>
                  </div>
                </div>

                {/* Real Field Mini Photo Strip right on Front Home */}
                <div className="mt-3 grid grid-cols-3 gap-2.5">
                  <div className="overflow-hidden rounded-xl border border-white/80 bg-white">
                    <img
                      src="/images/hero-greenhouse.jpg"
                      alt="Pokhara GI polyhouse exterior"
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </div>
                  <div className="overflow-hidden rounded-xl border border-white/80 bg-white">
                    <img
                      src="/images/ref/aagami-hills-2.jpg"
                      alt="Crops growing with Nepal hills in view"
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </div>
                  <div className="overflow-hidden rounded-xl border border-white/80 bg-white">
                    <img
                      src="/images/ref/aagami-curved-uv.jpg"
                      alt="Curved roof greenhouse with UV film"
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 px-3 pb-1.5 pt-3.5">
                  <div>
                    <p className="text-base font-extrabold text-[#153d2b]">
                      {isNe
                        ? "आगामी एग्रिकल्चर सप्लायर्स"
                        : "Aagami Agriculture Suppliers"}
                    </p>
                    <p className="text-sm text-[#526356]">
                      {isNe
                        ? "बिरौटा, पोखरा-१७ · ०६१-४५५३०४"
                        : "Birauta, Pokhara-17 · 061-455304"}
                    </p>
                  </div>
                  <Link
                    href="/agent-estimation"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#153d2b] px-4 py-2 text-xs font-bold text-[#d7edc9] transition hover:bg-[#287a50]"
                  >
                    <Calculator size={14} />
                    {isNe ? "इस्टिमेट सुरु गर्नुहोस् →" : "Start Estimate →"}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* EXPLORE MATERIALS AND CHOOSE WITH CONFIDENCE (Transferred Catalogue) */}
        {/* ================================================================= */}
        <section
          id="products"
          className="border-y border-[#dce4d8] bg-white/75 py-18"
        >
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#be613d]">
                  {isNe
                    ? "कृषि सामग्री पसल र प्राविधिक जानकारी"
                    : "AGRICULTURE SHOP AND LEARNING"}
                </p>
                <h2 className="mt-3 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight text-[#153d2b] sm:text-4xl lg:text-[2.65rem]">
                  {isNe
                    ? "सामग्रीहरू हेर्नुहोस् र ढुक्क भएर छान्नुहोस्।"
                    : "Explore materials and choose with confidence."}
                </h2>
              </div>
              <p className="max-w-2xl text-base leading-7 text-[#526356]">
                {isNe
                  ? "ग्रीनहाउस, थोपा सिँचाइ र स्मार्ट अटोमेसन सामग्रीहरूको काम, फाइदा र गुणस्तर बुझ्नुहोस्। हालको मूल्य र स्टक यकिन गर्न सिधै ह्वाट्सएप वा इस्टिमेसन एजेन्ट प्रयोग गर्नुहोस्।"
                  : "Learn what greenhouse, irrigation, and automation materials do, their benefits, and key specs. Ask us on WhatsApp to confirm current stock & prices or calculate totals in Estimation Agent."}
              </p>
            </div>

            {/* Search + Category Filter Bar */}
            <div className="mt-8 flex flex-col gap-4">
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
                      ? "जस्तै: UV फिल्म, जाली, ड्रिप, फिल्टर वा सेन्सर खोज्नुहोस्..."
                      : "Try film, shade net, drip, filter or sensor..."
                  }
                  className="w-full rounded-2xl border border-[#173b2b]/15 bg-white py-3.5 pl-12 pr-4 text-base text-[#153d2b] outline-none transition focus:border-[#287a50] focus:ring-4 focus:ring-[#287a50]/10"
                />
              </label>

              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`rounded-full border px-4 py-2 text-sm font-bold transition ${
                        active
                          ? "border-[#153d2b] bg-[#153d2b] text-white"
                          : "border-[#173b2b]/15 bg-white text-[#4c6653] hover:border-[#153d2b]/40"
                      }`}
                    >
                      {isNe ? cat.ne : cat.en}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 8 Transferred Material Cards */}
            <div className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {filteredMaterials.map((item) => (
                <article
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-[1.6rem] border border-[#173b2b]/10 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#b6cdb6] hover:shadow-xl hover:shadow-[#153d2b]/10"
                >
                  <div className="relative h-52 overflow-hidden bg-[#e9eddf]">
                    <img
                      src={item.image}
                      alt={isNe ? item.title.ne : item.title.en}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    <span className="absolute left-3.5 top-3.5 grid h-10 w-10 place-items-center rounded-xl bg-[#fffdf5]/95 text-[#214d34] shadow-sm">
                      <CategoryIcon icon={item.icon} />
                    </span>
                    <span className="absolute bottom-3 left-3 rounded-full bg-[#153d2b]/85 px-3 py-1 text-[11px] font-bold text-[#d7edc9] backdrop-blur-xs">
                      {isNe ? item.specTag.ne : item.specTag.en}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-lg font-extrabold leading-snug text-[#153d2b]">
                      {isNe ? item.title.ne : item.title.en}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-6 text-[#5c6d60]">
                      {isNe ? item.description.ne : item.description.en}
                    </p>
                    <p className="mt-4 text-xs font-bold text-[#5c785e]">
                      {isNe
                        ? "मूल्य र स्टक सम्पर्कमा यकिन गरिन्छ"
                        : "Price and stock confirmed on inquiry"}
                    </p>
                    <div className="mt-3.5 flex items-center gap-2 border-t border-[#ebf0e8] pt-3.5">
                      <a
                        href={buildWhatsAppUrl(
                          isNe ? item.whatsappInquiry.ne : item.whatsappInquiry.en
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#25D366] px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-[#1ebe5d]"
                      >
                        <MessageCircle size={14} />
                        {isNe ? "ह्वाट्सएप" : "WhatsApp"}
                      </a>
                      <Link
                        href="/agent-estimation"
                        className="inline-flex items-center justify-center gap-1 rounded-full border border-[#c7d3c4] bg-[#f6f4ec] px-3.5 py-2 text-xs font-extrabold text-[#153d2b] transition hover:bg-[#e4eddd]"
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
              <div className="mt-8 rounded-2xl border border-[#dce4d8] bg-[#fcfbf7] p-8 text-center text-base text-[#526356]">
                {isNe
                  ? "तपाईंले खोज्नुभएको सामग्री फेला परेन। कृपया अर्को शब्द प्रयास गर्नुहोस्।"
                  : "No matching materials found. Try another keyword or select All materials."}
              </div>
            )}
          </div>
        </section>

        {/* Services with Real Construction Photography */}
        <section id="services" className="mx-auto max-w-7xl px-5 py-18 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold tracking-[0.2em] text-[#5c785e]">
              {isNe ? "हाम्रा प्रमुख सेवाहरू" : "WHAT WE DO"}
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#153d2b] sm:text-4xl">
              {isNe
                ? "तपाईंको परियोजनाका लागि आवश्यक सहयोग"
                : "Complete greenhouse engineering & supply"}
            </h2>
            <p className="mt-4 text-base leading-8 text-[#526356]">
              {isNe
                ? "ग्रीनहाउसको प्रारम्भिक नापजाँचदेखि सामग्री आपूर्ति, सिँचाइ र पूर्ण निर्माणसम्म—निर्णय लिन सजिलो हुने स्पष्ट प्रक्रिया।"
                : "From site measurement and dam layout to GI/MS pipe supply, drip irrigation, and complete field erection."}
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((service) => (
              <article
                key={service.number}
                className="group overflow-hidden rounded-[1.5rem] border border-[#dce4d8] bg-white/95 transition duration-300 hover:-translate-y-1 hover:border-[#b6cdb6] hover:shadow-xl hover:shadow-[#153d2b]/5"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#eaf1e6]">
                  <img
                    src={service.image}
                    alt={isNe ? service.title.ne : service.title.en}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-[#153d2b]/85 px-2.5 py-0.5 font-mono text-xs font-bold text-[#d7edc9]">
                    {service.number}
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-extrabold text-[#153d2b]">
                    {isNe ? service.title.ne : service.title.en}
                  </h3>
                  <p className="mt-2.5 text-sm leading-6 text-[#526356]">
                    {isNe ? service.description.ne : service.description.en}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Real Nepal Field Work & Construction Gallery */}
        <section id="gallery" className="border-y border-[#dce4d8] bg-white/70 py-16">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold tracking-[0.2em] text-[#5c785e]">
                  {isNe ? "वास्तविक फिल्ड काम" : "REAL NEPAL PROJECTS"}
                </p>
                <h2 className="mt-2 text-2xl font-extrabold text-[#153d2b] sm:text-3xl">
                  {isNe
                    ? "नेपालका खेतबारीमा आगामीका ग्रीनहाउस र संरचनाहरू"
                    : "Real Aagami greenhouses, frames & farms across Nepal"}
                </h2>
              </div>
              <Link
                href="/agent-estimation"
                className="inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#287a50]"
              >
                <Calculator size={16} className="text-[#d7edc9]" />
                {isNe ? "आफ्नो ग्रीनहाउस इस्टिमेट गर्नुहोस्" : "Estimate Your Greenhouse"}
              </Link>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FIELD_GALLERY.map((item) => (
                <figure
                  key={item.image}
                  className="group overflow-hidden rounded-[1.5rem] border border-[#dce4d8] bg-white shadow-sm transition hover:shadow-lg"
                >
                  <div className="overflow-hidden bg-[#eaf1e6]">
                    <img
                      src={item.image}
                      alt={isNe ? item.title.ne : item.title.en}
                      className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                  <figcaption className="px-5 py-4">
                    <p className="text-base font-extrabold text-[#153d2b]">
                      {isNe ? item.title.ne : item.title.en}
                    </p>
                    <p className="mt-0.5 text-sm text-[#5c6d60]">
                      {isNe ? item.subtitle.ne : item.subtitle.en}
                    </p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* How We Work */}
        <section id="approach" className="bg-[#153d2b] text-white">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 lg:grid-cols-[0.85fr_1.15fr] lg:px-8">
            <div>
              <p className="text-xs font-extrabold tracking-[0.2em] text-[#a9cba5]">
                {isNe ? "काम गर्ने तरिका" : "HOW WE WORK"}
              </p>
              <h2 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">
                {isNe
                  ? "सुरुमा जग्गा र खेती बुझौँ, त्यसपछि सही इस्टिमेट गरौँ।"
                  : "Understand the land first, then build an exact estimate."}
              </h2>
              <p className="mt-5 text-base leading-8 text-[#c2d2c3]">
                {isNe
                  ? "हरेक ठाउँको हावापानी र खेतीको आवश्यकता फरक हुन्छ। हाम्रो Estimation Agent ले ड्याङ, पाइप, M15 मसला, पोलिमर र सिँचाइको यथार्थ हिसाब निकाल्छ।"
                  : "Every farm has different terrain, wind exposure, and crop plans. Our Estimation Agent calculates dams, steel pipes, M15 concrete piers, polymer rolls, jali, and drip setups accurately."}
              </p>
              <Link
                href="/agent-estimation"
                className="mt-8 inline-flex items-center gap-2.5 rounded-full bg-[#d7edc9] px-6 py-3.5 text-base font-extrabold text-[#153d2b] transition hover:bg-white"
              >
                <Calculator size={18} />
                {isNe ? "इस्टिमेसन एजेन्ट खोल्नुहोस्" : "Open Estimation Agent"}{" "}
                <ArrowRight size={17} />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  number: "01",
                  title: isNe ? "जग्गा र ड्याङ नापजाँच" : "Area & Dam Layout",
                  desc: isNe
                    ? "लम्बाइ, चौडाइ, १ मिटर ड्याङ र ४० से.मि. बाटोको स्वचालित हिसाब।"
                    : "Automatic calculation of 1m crop dams and 40cm walkways from your field area.",
                },
                {
                  number: "02",
                  title: isNe ? "Curve वा Inverse-V छनोट" : "Curve or Inverse-V Top",
                  desc: isNe
                    ? "GI/MS पाइप, M15 मसला र मोड्न/कस्न चाहिने अतिरिक्त पोलिमर गणना।"
                    : "Calculates GI/MS pipes, M15 concrete piers, and extra polymer for bending & locking.",
                },
                {
                  number: "03",
                  title: isNe ? "सिँचाइ, मोटर र सेन्सर" : "Drip, Motor & Sensors",
                  desc: isNe
                    ? "थोपा सिँचाइ, मोटर पम्प, अटो-मिक्सर र आवश्यक सेन्सरहरूको छनोट।"
                    : "Add inline drip irrigation, motor pump, auto-mixture fertigation, and climate sensors.",
                },
                {
                  number: "04",
                  title: isNe ? "प्रिन्टयोग्य आधिकारिक बिल" : "Official Paper Bill & Remarks",
                  desc: isNe
                    ? "आगामी एग्रिकल्चर सप्लायर्सको वास्तविक कागजी बिल फर्म्याटमा कैफियतसहित प्रिन्ट।"
                    : "Print a crisp Nepali bond-paper Aagami quotation bill complete with remarks & VAT.",
                },
              ].map((step) => (
                <div
                  key={step.number}
                  className="rounded-2xl border border-white/15 bg-white/[0.06] p-6"
                >
                  <span className="text-sm font-extrabold tracking-widest text-[#a9cba5]">
                    {step.number}
                  </span>
                  <h3 className="mt-3 text-xl font-extrabold">{step.title}</h3>
                  <p className="mt-2 text-base leading-7 text-[#c2d2c3]">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact & Pokhara Showroom Details */}
        <section id="contact" className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
          <div className="rounded-[2rem] border border-[#d4e0cf] bg-[#e4eddd] px-7 py-12 sm:px-12 lg:px-16">
            <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
              <div>
                <span className="inline-flex items-center gap-2 text-xs font-extrabold tracking-[0.18em] text-[#4a6b4c]">
                  <Leaf size={16} /> {isNe ? "सम्पर्क तथा कार्यालय" : "VISIT OR CONTACT US"}
                </span>
                <h2 className="mt-3 text-3xl font-extrabold leading-tight text-[#153d2b] sm:text-4xl">
                  {isNe ? "आगामी एग्रिकल्चर सप्लायर्स" : "Aagami Agriculture Suppliers"}
                </h2>
                <p className="mt-3 text-base leading-7 text-[#4a5c4e]">
                  {isNe
                    ? "ग्रीनहाउस सामग्री, थोपा सिँचाइ तथा पूर्ण जडान इस्टिमेटका लागि हाम्रो पोखरा कार्यालयमा सम्पर्क गर्नुहोस् वा सिधै ह्वाट्सएपमा म्यासेज पठाउनुहोस्।"
                    : "Visit our Pokhara office or connect on WhatsApp for greenhouse construction, polymers, jali, drip irrigation, and official quotations."}
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <a
                    href={buildWhatsAppUrl(
                      isNe
                        ? "नमस्ते आगामी एग्रिकल्चर, म ग्रीनहाउस निर्माणबारे सल्लाह लिन चाहन्छु।"
                        : "Hello Aagami Agriculture Suppliers, I would like to discuss a greenhouse project."
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-[#1ebe5d]"
                  >
                    <MessageCircle size={18} />
                    {isNe ? "ह्वाट्सएप (+९७७ ९८५११४७५२१)" : "WhatsApp (+977 9851147521)"}
                  </a>
                  <a
                    href="tel:061455304"
                    className="inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-6 py-3.5 text-base font-bold text-white transition hover:bg-[#287a50]"
                  >
                    <Phone size={17} /> 061-455304
                  </a>
                  <a
                    href="mailto:info@aagamiagriculture.com.np"
                    className="inline-flex items-center gap-2 rounded-full border border-[#acc0aa] bg-white px-6 py-3.5 text-base font-bold text-[#153d2b] transition hover:bg-[#f6f4ec]"
                  >
                    <Mail size={17} /> info@aagamiagriculture.com.np
                  </a>
                </div>
              </div>

              <div className="rounded-2xl border border-[#cbd9c9] bg-white/95 p-6 space-y-4 text-base text-[#1b2e24]">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-1 h-5 w-5 shrink-0 text-[#287a50]" />
                  <div>
                    <p className="font-extrabold text-[#153d2b]">
                      {isNe ? "ठेगाना" : "Address"}
                    </p>
                    <p className="text-[#4a5c4e]">
                      {isNe
                        ? "बिरौटा, पोखरा-१७, कास्की, नेपाल"
                        : "Birauta, Pokhara-17, Kaski, Nepal"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="mt-1 h-5 w-5 shrink-0 text-[#287a50]" />
                  <div>
                    <p className="font-extrabold text-[#153d2b]">
                      {isNe ? "फोन, ह्वाट्सएप र इमेल" : "Phone, WhatsApp & Email"}
                    </p>
                    <p className="text-[#4a5c4e]">
                      061-455304 · WhatsApp: +977 9851147521
                      <br />
                      info@aagamiagriculture.com.np
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-1 h-5 w-5 shrink-0 text-[#287a50]" />
                  <div>
                    <p className="font-extrabold text-[#153d2b]">
                      {isNe ? "खुल्ने समय" : "Opening Hours"}
                    </p>
                    <p className="text-[#4a5c4e]">
                      {isNe ? (
                        <>
                          आइतबारदेखि शुक्रबार, बिहान ७ बजेदेखि बेलुका ८ बजेसम्म ·{" "}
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

      <footer className="border-t border-[#dce4d8] bg-[#efeee5] pb-20 sm:pb-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 text-base text-[#526356] sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <div>
            <p className="font-extrabold tracking-[0.08em] text-[#153d2b]">
              {isNe ? "आगामी एग्रिकल्चर सप्लायर्स" : "Aagami Agriculture Suppliers"}
            </p>
            <p className="mt-0.5 text-sm">
              {isNe
                ? "बिरौटा, पोखरा-१७, कास्की, नेपाल · आइत–शुक्र बिहान ७–बेलुका ८ (शनिबार बन्द)"
                : "Birauta, Pokhara-17, Kaski, Nepal · Sun–Fri 7am–8pm (Closed Saturday)"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-bold">
            <a href="tel:061455304" className="hover:text-[#287a50]">
              061-455304
            </a>
            <a
              href="mailto:info@aagamiagriculture.com.np"
              className="hover:text-[#287a50]"
            >
              info@aagamiagriculture.com.np
            </a>
            <Link href="/agent-estimation" className="hover:text-[#287a50]">
              {isNe ? "इस्टिमेसन एजेन्ट खोल्नुहोस्" : "Open Estimation Agent"}
            </Link>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Connect Button (Bottom-Left) */}
      <FloatingWhatsApp lang={lang} position="left" />

      {/* Always-accessible Floating "Open Estimation Agent" Icon Button (Bottom-Right) */}
      <Link
        href="/agent-estimation"
        aria-label={isNe ? "इस्टिमेसन एजेन्ट खोल्नुहोस्" : "Open Estimation Agent"}
        className="no-print fixed bottom-5 right-5 z-50 inline-flex items-center gap-2.5 rounded-full bg-[#153d2b] px-4 py-3 text-sm font-extrabold text-white shadow-2xl shadow-[#153d2b]/35 ring-2 ring-[#d7edc9]/75 transition hover:-translate-y-0.5 hover:bg-[#287a50] sm:px-5 sm:py-3.5"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#d7edc9] text-[#153d2b]">
          <Calculator size={16} />
        </span>
        <span className="hidden sm:inline">
          {isNe ? "इस्टिमेसन एजेन्ट खोल्नुहोस्" : "Open Estimation Agent"}
        </span>
        <span className="sm:hidden">{isNe ? "एजेन्ट" : "Agent"}</span>
      </Link>
    </div>
  );
}
