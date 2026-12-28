"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import { FarmerLearningHub } from "@/components/FarmerLearningHub";
import {
  ArrowDown, ArrowRight, ChevronLeft, ChevronRight, Check, Droplets, Fan,
  Leaf, MapPin, Menu, MessageCircle, Phone, Sprout, Sun, Wind, X,
} from "lucide-react";

const companyPhoto = (path: string) => "https://visitemywebsite.com/uploads/vcards/gallery/" + path;
const photos = {
  hero: companyPhoto("9402/aa-h1.jpg"),
  tunnel: companyPhoto("9426/aa-r2.jpg"),
  farmer: companyPhoto("9402/aa-h1.jpg"),
  interior: companyPhoto("9430/aa-r6.jpg"),
  nursery: companyPhoto("9428/aa-r4.jpg"),
};

const copy = {
  en: {
    nav: ["About", "Services", "Shop", "Learn", "Projects", "Contact"],
    brandLine: "Growing solutions for Nepal", builtLocal: "Built for local conditions", heroCaption: "Protected growing, planned well.", visit: "Visit or get in touch", scrollCue: "Scroll to explore", discuss: "Discuss this service", aboutPoints: ["Greenhouse planning", "Materials & installation", "Irrigation setup", "Farm-side guidance"], galleryNote: "Photos from Aagami Agriculture Suppliers’ own site and field gallery.", galleryCredit: "", footerLinks: ["About", "Services", "Projects", "Contact"],
    eyebrow: "AGRICULTURE, MADE MORE RESILIENT",
    hero: "Grow better, whatever the weather.",
    intro: "Thoughtful greenhouse structures, irrigation and growing supplies for farms across Nepal.",
    explore: "Explore our solutions",
    quote: "Talk to our team",
    proof: "Planning • Supply • Installation • Aftercare",
    aboutEyebrow: "ROOTED IN NEPAL",
    aboutTitle: "Practical growing systems, built around your farm.",
    about: "Aagami Agriculture Suppliers helps growers plan protected cultivation, select the right materials and bring their growing space to life. From the first conversation to installation, our team works with your site, crop and budget in mind.",
    aboutReach: "Based in Pokhara, Aagami works across Gandaki Province and throughout Nepal, helping farmers access practical technology that can improve production and productivity. The organization has worked on more than 500 projects and alongside over 1,000 farmers, in collaboration with agricultural communities, farmer groups, agriculture companies and BRC companies. It also helps connect public agencies with farmers. Examples include greenhouse and polyhouse systems, irrigation and other useful farm technologies.",
    projectsStat: "Projects", farmersStat: "Farmers connected",
    founder: "Nirmal Shrestha · Founder",
    founderStory: "After seven years working in agriculture in Israel, Nirmal returned to Nepal to help farmers choose practical growing systems for local conditions.",
    founderLabel: "A farmer-first approach",
    learn: "Meet Aagami",
    servicesLabel: "WHAT WE DO",
    servicesTitle: "From an open field to a ready-to-grow space.",
    servicesIntro: "Get the structure, climate and water systems that fit your farm and your next season.",
    productsLabel: "WHAT WE SUPPLY",
    productsTitle: "The essentials for dependable growing.",
    projectsLabel: "GALLERY",
    projectsTitle: "A closer look at growing systems.",
    projectsIntro: "A visual reference for greenhouse structures, irrigation and nursery setups.",
    contactLabel: "LET’S PLAN YOUR NEXT SEASON",
    contactTitle: "Tell us what you want to grow.",
    contactIntro: "Share your location, crop and project idea. We’ll help you work out a practical next step.",
    call: "Call the team",
    whatsapp: "WhatsApp us",
    hours: "Sunday–Friday · 7:00 AM–8:00 PM",
    closed: "Saturday closed",
    footer: "Helping Nepal grow with confidence.",
    workspace: "Team workspace",
  },
  ne: {
    nav: ["हाम्रो बारेमा", "सेवाहरू", "पसल", "ज्ञान", "परियोजनाहरू", "सम्पर्क"],
    brandLine: "नेपालका लागि खेती समाधान", builtLocal: "स्थानीय अवस्थालाई ध्यानमा राखेर", heroCaption: "योजना मिलेको संरक्षित खेती।", visit: "भेट्नुहोस् वा सम्पर्क गर्नुहोस्", scrollCue: "तल हेर्नुहोस्", discuss: "यो सेवाबारे सोध्नुहोस्", aboutPoints: ["हरितगृह योजना", "सामग्री र जडान", "सिँचाइ प्रणाली", "खेतमै प्राविधिक सहयोग"], galleryNote: "यी तस्बिर आगामी एग्रीकल्चर सप्लायर्सको आफ्नै वेबसाइट र कृषि ग्यालरीबाट लिइएका हुन्।", galleryCredit: "", footerLinks: ["हाम्रो बारेमा", "सेवाहरू", "परियोजना", "सम्पर्क"],
    eyebrow: "मौसमअनुकूल कृषि प्रविधि",
    hero: "मौसम जस्तोसुकै होस्, राम्रो उत्पादन।",
    intro: "नेपालभरका किसानका लागि उपयोगी हरितगृह, सिँचाइ र खेती सामग्री।",
    explore: "समाधान हेर्नुहोस्",
    quote: "हाम्रो टोलीसँग कुरा गर्नुहोस्",
    proof: "योजना • आपूर्ति • जडान • सहयोग",
    aboutEyebrow: "नेपालमै आधारित",
    aboutTitle: "तपाईंको खेत सुहाउँदो खेती प्रणाली।",
    about: "आगामी एग्रीकल्चर सप्लायर्सले संरक्षित खेतीको योजना, उपयुक्त सामग्री छनोट र खेती संरचना जडानमा सहयोग गर्छ। सुरुको छलफलदेखि जडानसम्म, तपाईंको ठाउँ, बाली र बजेटलाई ध्यानमा राखेर काम गर्छौं।",
    aboutReach: "पोखरामा आधारित आगामी एग्रीकल्चरले गण्डकी प्रदेशसँगै नेपालभर काम गर्छ। किसानलाई व्यावहारिक कृषि प्रविधिमा पहुँच दिएर उत्पादन र उत्पादकत्व बढाउन सहयोग गर्नु यसको उद्देश्य हो। संस्थाले ५०० भन्दा बढी परियोजनामा काम गर्दै १,००० भन्दा बढी किसानसँग जोडिएको छ। कृषि समुदाय, किसान समूह, कृषि कम्पनी र बीरेसी (BRC) कम्पनीहरूसँग सहकार्य गर्नुका साथै राज्य निकाय र किसानबीच समन्वयमा पनि भूमिका खेल्छ। हरितगृह तथा पोलिहाउस, सिँचाइ र अन्य उपयोगी कृषि प्रविधि यसका कामका उदाहरण हुन्।",
    projectsStat: "परियोजना", farmersStat: "जोडिएका किसान",
    founder: "निर्मल श्रेष्ठ · संस्थापक",
    founderStory: "इजरायलको कृषिमा सात वर्ष काम गरेपछि निर्मल नेपाल फर्किएर स्थानीय अवस्थालाई सुहाउने व्यावहारिक खेती प्रणाली छनोट गर्न किसानलाई सहयोग गर्दैछन्।",
    founderLabel: "किसानलाई केन्द्रमा राख्ने सोच",
    learn: "आगामीबारे",
    servicesLabel: "हाम्रा सेवाहरू",
    servicesTitle: "खुला खेतदेखि खेतीका लागि तयार संरचनासम्म।",
    servicesIntro: "तपाईंको खेत र आगामी सिजनलाई सुहाउँदो संरचना, वातावरण र पानी प्रणाली छान्नुहोस्।",
    productsLabel: "हामीसँग उपलब्ध",
    productsTitle: "भरपर्दो खेतीका आवश्यक सामग्री।",
    projectsLabel: "ग्यालरी",
    projectsTitle: "खेती प्रणालीका केही झलक।",
    projectsIntro: "हरितगृह, सिँचाइ र नर्सरी संरचनाका सन्दर्भ तस्बिरहरू।",
    contactLabel: "आगामी सिजनको योजना बनाऔँ",
    contactTitle: "तपाईं के उब्जाउन चाहनुहुन्छ?",
    contactIntro: "आफ्नो ठाउँ, बाली र योजनाबारे बताउनुहोस्। व्यवहारिक अर्को चरण तय गर्न हामी सहयोग गर्छौं।",
    call: "फोन गर्नुहोस्",
    whatsapp: "WhatsApp गर्नुहोस्",
    hours: "आइतबार–शुक्रबार · बिहान ७–बेलुका ८",
    closed: "शनिबार बन्द",
    footer: "नेपालको कृषि, आत्मविश्वासका साथ अगाडि।",
    workspace: "टोलीको कार्यक्षेत्र",
  },
};

const services = [
  { icon: Sprout, title: "Greenhouse & polyhouse", ne: "हरितगृह तथा पोलिहाउस", text: "Site-aware greenhouse, polyhouse and net-house planning and construction.", textNe: "ठाउँअनुसार हरितगृह, पोलिहाउस र नेटहाउस योजना तथा निर्माण।", image: photos.tunnel },
  { icon: Droplets, title: "Drip irrigation", ne: "थोपा सिँचाइ", text: "Water delivery systems designed to support efficient, consistent crop care.", textNe: "बालीलाई नियमित पानी दिन मिल्ने सिँचाइ प्रणालीको योजना र जडान।", image: photos.interior },
  { icon: Fan, title: "Sprinkler & fogger", ne: "स्प्रिंकलर तथा फगर", text: "Cooling, humidity and watering systems for greenhouse and open-field use.", textNe: "हरितगृह तथा खुला खेतका लागि चिस्यान, तापक्रम र सिँचाइ प्रणाली।", image: photos.interior },
];

const products = [
  ["Greenhouse structures", "हरितगृह संरचना", "Frames, coverings and growing-space materials."],
  ["Irrigation systems", "सिँचाइ प्रणाली", "Drip lines, sprinklers, foggers, filters and fittings."],
  ["Protected farming", "संरक्षित खेती", "Mulching film, shade nets and agricultural nets."],
  ["Nursery supplies", "नर्सरी सामग्री", "Growing media, seedling bags and crop-care essentials."],
];

const gallery = [
  [photos.hero, "Farmer growing tomatoes inside a greenhouse", "हरितगृहभित्र गोलभेँडा खेती गर्दै किसान"],
  [companyPhoto("9403/aa-h2.jpg"), "Crops growing with Nepal hills in view", "पहाडी भूभागको पृष्ठभूमिमा हुर्कँदै गरेका बाली"],
  [photos.tunnel, "Greenhouse with a curved roof and UV film", "घुमाउरो छाना र यूभी प्लास्टिक भएको हरितगृह"],
  [companyPhoto("9427/aa-r3.jpg"), "Greenhouse frame before the plastic covering", "प्लास्टिक छोप्नुअघिको हरितगृह फ्रेम"],
  [photos.nursery, "Preparing seedling bags for nursery growing", "नर्सरीका लागि बिरुवा झोला तयार गर्दै"],
];

const heroSlides = [
  { src: companyPhoto("9402/aa-h1.jpg"), alt: ["हरितगृहमा गोलभेँडा खेतीसँग किसान", "A farmer among greenhouse tomatoes"], caption: ["हरितगृहमा किसानको मेहनत", "A farmer’s work inside a greenhouse"], motion: "slide" },
  { src: companyPhoto("9403/aa-h2.jpg"), alt: ["नेपालको कृषि र संरक्षित खेतीको झलक", "A glimpse of protected farming in Nepal"], caption: ["किसान र उत्पादन पहिलो प्राथमिकता", "Farmers and their produce come first"], motion: "rise" },
  { src: companyPhoto("9404/aa-h3.jpg"), alt: ["खेती र किसानको कामको दृश्य", "A scene from farm work"], caption: ["आधुनिक प्रविधिसँग जोडिएको खेती", "Farming connected with practical technology"], motion: "slide" },
  { src: companyPhoto("9405/aa-h4.jpg"), alt: ["हरितगृह र खेतीको दृश्य", "A greenhouse and growing scene"], caption: ["स्थानीय खेतका लागि व्यवहारिक उपाय", "Practical systems for local farms"], motion: "rise" },
  { src: companyPhoto("9426/aa-r2.jpg"), alt: ["घुमाउरो छाना र यूभी प्लास्टिक भएको हरितगृह", "Greenhouse with a curved roof and UV film"], caption: ["मौसमअनुकूल हरितगृह संरचना", "Protected structures for changing weather"], motion: "slide" },
  { src: companyPhoto("9404/aa-h3.jpg"), alt: ["किसान र उत्पादनसँग जोडिएको खेती दृश्य", "A farm scene centered on growers and produce"], caption: ["किसानको मेहनतबाट बढ्ने उत्पादन", "Production grows through farmers work"], motion: "rise" },
  { src: companyPhoto("9425/aa-r1.jpg"), alt: ["बाहिरबाट देखिएको यूभी प्लास्टिक हरितगृह", "UV film greenhouse viewed from outside"], caption: ["खेत र बाली सुहाउँदो संरचना", "A structure suited to the farm and crop"], motion: "slide" },
  { src: companyPhoto("9427/aa-r3.jpg"), alt: ["प्लास्टिक छोप्नुअघिको हरितगृहको फ्रेम", "Greenhouse frame before the plastic covering"], caption: ["सुरुदेखि मिलेको निर्माण योजना", "A well-planned structure from the start"], motion: "rise" },
  { src: companyPhoto("9428/aa-r4.jpg"), alt: ["नर्सरीका लागि बिरुवा झोला तयार गर्दै", "Preparing seedling bags for a nursery"], caption: ["स्वस्थ बिरुवाबाट सुरु हुने उत्पादन", "Better harvests begin with healthy seedlings"], motion: "slide" },
  { src: companyPhoto("9420/aa-pgh.jpg"), alt: ["हरितगृह संरचनाको अर्को दृश्य", "Another view of a greenhouse structure"], caption: ["नेपालभर किसानसँगै अघि बढ्ने", "Growing alongside farmers across Nepal"], motion: "rise" },
];

function FloatingWhatsApp({ lang, containerRef }: { lang: "en" | "ne"; containerRef: React.RefObject<HTMLDivElement | null> }) {
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
  const dragStart = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const didDrag = useRef(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("aagami-whatsapp-position");
    if (saved) {
      try {
        const value = JSON.parse(saved) as { left: number; top: number };
        if (Number.isFinite(value.left) && Number.isFinite(value.top)) {
          setPosition({ left: Math.max(8, Math.min(window.innerWidth - 68, value.left)), top: Math.max(80, Math.min(window.innerHeight - 68, value.top)) });
          return;
        }
      } catch {}
    }
    setPosition({ left: window.innerWidth - 76, top: window.innerHeight - 96 });
  }, []);

  useEffect(() => {
    const resize = () => setPosition((current) => current ? {
      left: Math.max(8, Math.min(window.innerWidth - 68, current.left)),
      top: Math.max(80, Math.min(window.innerHeight - 68, current.top)),
    } : current);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  const move = (event: ReactPointerEvent<HTMLAnchorElement>) => {
    const start = dragStart.current;
    if (!start) return;
    if (Math.abs(event.clientX - start.x) + Math.abs(event.clientY - start.y) > 5) didDrag.current = true;
    if (!didDrag.current) return;
    setPosition({
      left: Math.max(8, Math.min(window.innerWidth - 68, start.left + event.clientX - start.x)),
      top: Math.max(80, Math.min(window.innerHeight - 68, start.top + event.clientY - start.y)),
    });
  };

  const finish = () => {
    dragStart.current = null;
    if (position) window.localStorage.setItem("aagami-whatsapp-position", JSON.stringify(position));
  };

  return <a
    href="https://wa.me/9779851147521"
    aria-label={lang === "ne" ? "WhatsApp मा आगामीसँग कुरा गर्नुहोस्; तानेर सार्नुहोस्" : "Chat with Aagami on WhatsApp; drag to move"}
    title={lang === "ne" ? "WhatsApp · तानेर सार्नुहोस्" : "WhatsApp · drag to move"}
    className="fixed z-[55] grid h-14 w-14 touch-none place-items-center rounded-full bg-[#25d366] text-white shadow-[0_10px_30px_rgba(0,0,0,.22)] transition-shadow hover:shadow-[0_14px_36px_rgba(0,0,0,.3)]"
    style={position ? { left: `${Math.max(8, Math.min(position.left - (containerRef.current?.getBoundingClientRect().left ?? 0), window.innerWidth - (containerRef.current?.getBoundingClientRect().left ?? 0) - 68))}px`, top: `${Math.max(80 - (containerRef.current?.getBoundingClientRect().top ?? 0), Math.min(position.top - (containerRef.current?.getBoundingClientRect().top ?? 0), window.innerHeight - (containerRef.current?.getBoundingClientRect().top ?? 0) - 68))}px` } : { right: 20, bottom: 20 }}
    onPointerDown={(event) => {
      didDrag.current = false;
      const rect = event.currentTarget.getBoundingClientRect();
      dragStart.current = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
      event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={move}
    onPointerUp={finish}
    onPointerCancel={finish}
    onClick={(event) => { if (didDrag.current) { event.preventDefault(); didDrag.current = false; } }}
    onDragStart={(event) => event.preventDefault()}
  >
    <MessageCircle size={27} strokeWidth={2.2} />
    <span className="sr-only">WhatsApp</span>
  </a>;
}

export function PublicWebsite() {
  const siteRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setSlideIndex((current) => (current + 1) % heroSlides.length), 6200);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    const site = siteRef.current;
    const progress = progressRef.current;
    if (!site || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const targets = site.querySelectorAll<HTMLElement>(".public-reveal");
    targets.forEach((target) => target.classList.add("reveal-ready"));
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    targets.forEach((target) => observer.observe(target));
    const updateProgress = () => {
      if (!progress) return;
      const available = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${available > 0 ? Math.min(1, window.scrollY / available) : 0})`;
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);
  const [lang, setLang] = useState<"en" | "ne">("en");
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => { document.documentElement.lang = lang === "ne" ? "ne" : "en"; }, [lang]);
  const t = copy[lang];
  const ids = ["about", "services", "products", "learn", "projects", "contact"];

  return (
    <div ref={siteRef} className={"relative left-1/2 -translate-x-1/2 -mt-6 -mb-6 w-full min-h-screen bg-[#f8f7f1] text-[#173b2b] " + (lang === "ne" ? "aagami-ne" : "")}>
      <div ref={progressRef} aria-hidden="true" className="public-scroll-progress pointer-events-none fixed left-0 top-0 z-[60] h-[3px] w-full origin-left scale-x-0 bg-[#d9754b]" />
      <div className="bg-[#163f2d] px-5 py-2 text-center text-xs font-medium tracking-wide text-white/90 sm:text-sm">
        <span>Birauta, Pokhara-17, Kaski</span><span className="mx-3 text-[#a8c58c]">•</span>
        <a href="tel:+97761455304" className="hover:text-[#c6e6a3]">061-455304</a>
        <span className="mx-3 hidden text-[#a8c58c] sm:inline">•</span><span className="hidden sm:inline">{t.brandLine}</span>
      </div>
      <header className="sticky top-0 z-40 border-b border-[#173b2b]/10 bg-[#f8f7f1]/95 backdrop-blur">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 lg:px-8">
          <a href="#home" className="flex items-center gap-3" aria-label="Aagami Agriculture home">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#dce9c7]"><Sprout size={23} /></span>
            <span className="leading-tight"><strong className="block text-[15px] tracking-tight sm:text-base">AAGAMI</strong><span className="text-[10px] font-semibold uppercase tracking-[.17em] text-[#607763]">Agriculture Suppliers</span></span>
          </a>
          <nav className="hidden items-center gap-7 lg:flex">
            {t.nav.map((label, i) => <a key={ids[i]} href={`#${ids[i]}`} className="text-sm font-medium text-[#4f6756] transition hover:text-[#db7548]">{label}</a>)}
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={() => setLang(lang === "en" ? "ne" : "en")} className="rounded-full border border-[#173b2b]/15 px-3 py-2 text-xs font-bold" aria-label="Change language">{lang === "en" ? "नेपाली" : "EN"}</button>
            <a href="https://wa.me/9779851147521" className="hidden rounded-full bg-[#d9754b] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#bf5d37] sm:inline-flex">{t.quote}<ArrowRight size={16} className="ml-2" /></a>
            <button className="rounded-xl p-2 lg:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close menu" : "Open menu"}>{menuOpen ? <X /> : <Menu />}</button>
          </div>
        </div>
        {menuOpen && <nav className="grid gap-1 border-t border-[#173b2b]/10 px-5 py-3 lg:hidden">{t.nav.map((label, i) => <a key={ids[i]} href={`#${ids[i]}`} onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#e9eddf]">{label}</a>)}</nav>}
      </header>

      <main>
        <section id="home" className="public-reveal relative isolate overflow-hidden bg-[#e9eddf]">
          <div className="absolute inset-0 -z-10"><img src={photos.hero} alt="" className="public-hero-drift h-full w-full object-cover object-center opacity-[.58]" /><div className="absolute inset-0 bg-gradient-to-r from-[#f8f7f1]/92 via-[#f8f7f1]/65 to-[#f8f7f1]/15" /></div>
          <div className="mx-auto grid min-h-[620px] max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-[1.02fr_.98fr] lg:px-8 lg:py-20">
            <div className="max-w-2xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#28583c]/15 bg-white/60 px-4 py-2 text-[11px] font-bold uppercase tracking-[.18em] text-[#376244]"><Sun size={15} />{t.eyebrow}</div>
              <h1 className="max-w-[700px] text-5xl font-semibold leading-[1.04] tracking-[-.055em] text-[#173b2b] sm:text-6xl lg:text-[76px]">{t.hero}</h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-[#4f6756] sm:text-lg">{t.intro}</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <a href="#services" className="inline-flex items-center rounded-full bg-[#1d4d34] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#123b27]">{t.explore}<ArrowRight size={17} className="ml-3" /></a>
                <a href="#contact" className="inline-flex items-center rounded-full border border-[#173b2b]/20 bg-white/70 px-6 py-4 text-sm font-semibold text-[#173b2b] transition hover:bg-white">{t.quote}</a>
              </div>
              <p className="mt-8 text-xs font-semibold tracking-wide text-[#58715c]">{t.proof}</p>
            </div>
            <div className="relative mx-auto w-full max-w-[520px]">
              <div className="absolute -right-4 -top-4 h-36 w-36 rounded-full bg-[#d8a46e]/35 blur-2xl" />
              <div className="relative overflow-hidden rounded-[34px] border-[7px] border-white/80 shadow-[0_30px_80px_rgba(29,58,37,.18)]">
                <img key={slideIndex} src={heroSlides[slideIndex].src} alt={heroSlides[slideIndex].alt[lang === "ne" ? 0 : 1]} className={`aagami-slide-image aagami-slide-${heroSlides[slideIndex].motion} h-[420px] w-full object-cover sm:h-[500px]`} />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl bg-[#fffdf5]/95 p-4 shadow-lg backdrop-blur">
                  <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#718167]">Aagami Agriculture</p><p className="mt-1 text-sm font-semibold">{heroSlides[slideIndex].caption[lang === "ne" ? 0 : 1]}</p></div>
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-[#dce9c7]"><Leaf size={20} /></span>
                </div>
                <button type="button" onClick={() => setSlideIndex((slideIndex + heroSlides.length - 1) % heroSlides.length)} aria-label={lang === "ne" ? "अघिल्लो फोटो" : "Previous photo"} className="absolute left-3 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[#fffdf5]/95 text-[#1d4d34] shadow-lg transition hover:scale-105"><ChevronLeft size={22} /></button>\n                <button type="button" onClick={() => setSlideIndex((slideIndex + 1) % heroSlides.length)} aria-label={lang === "ne" ? "अर्को फोटो" : "Next photo"} className="absolute right-3 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[#fffdf5]/95 text-[#1d4d34] shadow-lg transition hover:scale-105"><ChevronRight size={22} /></button>\n                <div className="absolute right-4 top-4 flex items-center gap-2 rounded-full bg-[#fffdf5]/95 px-2.5 py-2 shadow-sm backdrop-blur" aria-label={lang === "ne" ? "हरितगृह फोटो स्लाइड" : "Greenhouse photo slides"}><span className="mr-1 text-[10px] font-bold tabular-nums text-[#315a40]" aria-live="polite">{String(slideIndex + 1).padStart(2, "0")} / {String(heroSlides.length).padStart(2, "0")}</span>
                  {heroSlides.map((slide, index) => <button key={slide.src} type="button" onClick={() => setSlideIndex(index)} aria-label={lang === "ne" ? `फोटो ${index + 1}` : `Photo ${index + 1}`} aria-current={slideIndex === index ? "true" : undefined} className={`h-2.5 rounded-full transition-all ${slideIndex === index ? "w-7 bg-[#1d4d34]" : "w-2.5 bg-[#1d4d34]/35"}`} />)}
                </div>
              </div>
              <span className="absolute -bottom-5 -left-4 rounded-2xl bg-[#d9754b] px-5 py-3 text-xs font-bold text-white shadow-lg sm:-left-8"><Check size={15} className="mr-2 inline" />{t.builtLocal}</span>
            </div>
          </div>
          <a href="#about" className="absolute bottom-5 left-1/2 hidden -translate-x-1/2 items-center gap-2 text-[10px] font-bold uppercase tracking-[.2em] text-[#5e745f] md:flex">{t.scrollCue} <ArrowDown size={13} /></a>
        </section>

        <section id="about" className="public-reveal mx-auto grid max-w-7xl gap-12 px-5 py-24 md:grid-cols-[.8fr_1.2fr] md:items-center lg:px-8 lg:py-32">
          <div className="relative">
            <div className="absolute -left-5 -top-5 h-24 w-24 rounded-full border border-[#d9754b]/35" />
            <img src={photos.interior} alt="Greenhouse interior with growing plants" className="relative h-[390px] w-full rounded-[30px] object-cover shadow-xl" />
            <div className="absolute -bottom-5 right-4 rounded-2xl bg-white px-5 py-4 shadow-lg"><p className="text-xs font-bold uppercase tracking-widest text-[#d9754b]">Pokhara · Nepal</p><p className="mt-1 text-sm font-semibold">Here to help you grow</p></div>
          </div>
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[.22em] text-[#d9754b]">{t.aboutEyebrow}</p>
            <h2 className="mt-5 text-4xl font-semibold leading-tight tracking-[-.04em] sm:text-5xl">{t.aboutTitle}</h2>
            <p className="mt-6 text-base leading-8 text-[#617061]">{t.about}</p>
            <p className="mt-4 text-sm leading-7 text-[#617061]">{t.aboutReach}</p>
            <div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-2xl border border-[#173b2b]/10 bg-white/75 p-4"><strong className="block text-2xl font-semibold text-[#1d4d34]">500+</strong><span className="mt-1 block text-xs font-medium text-[#687569]">{t.projectsStat}</span></div><div className="rounded-2xl border border-[#173b2b]/10 bg-white/75 p-4"><strong className="block text-2xl font-semibold text-[#1d4d34]">1,000+</strong><span className="mt-1 block text-xs font-medium text-[#687569]">{t.farmersStat}</span></div></div>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {t.aboutPoints.map((x) => <p key={x} className="flex items-center gap-3 text-sm font-semibold"><span className="grid h-7 w-7 place-items-center rounded-full bg-[#dce9c7] text-[#28583c]"><Check size={14} /></span>{x}</p>)}
            </div>
            <div className="mt-8 rounded-[24px] border border-[#28583c]/10 bg-[#e9eddf]/75 p-5 sm:p-6">
              <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#d9754b]">{t.founderLabel}</p>
              <h3 className="mt-2 text-lg font-semibold">{t.founder}</h3>
              <p className="mt-2 text-sm leading-7 text-[#617061]">{t.founderStory}</p>
            </div>
            <a href="#contact" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#28583c]">{t.learn}<ArrowRight size={16} /></a>
          </div>
        </section>

        <section id="services" className="public-reveal bg-[#183f2d] py-24 text-white lg:py-28">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div><p className="text-xs font-bold uppercase tracking-[.22em] text-[#c2d99c]">{t.servicesLabel}</p><h2 className="mt-4 max-w-2xl text-4xl font-semibold tracking-[-.04em] sm:text-5xl">{t.servicesTitle}</h2></div>
              <p className="max-w-md text-sm leading-7 text-white/65">{t.servicesIntro}</p>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {services.map((service, index) => { const Icon = service.icon; return <article key={service.title} className="public-reveal group overflow-hidden rounded-[26px] bg-[#224d37]">
                <div className="relative h-56 overflow-hidden"><img src={service.image} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><span className="absolute left-4 top-4 grid h-11 w-11 place-items-center rounded-2xl bg-[#f7f4e9] text-[#214d34]"><Icon size={20} /></span></div>
                <div className="p-6"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#bbd395]">0{index + 1} · {lang === "ne" ? service.ne : service.title}</p><h3 className="mt-3 text-xl font-semibold">{lang === "ne" ? service.ne : service.title}</h3><p className="mt-3 min-h-[72px] text-sm leading-6 text-white/65">{lang === "ne" ? service.textNe : service.text}</p><a href="#contact" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#d3e6b3]">{t.discuss} <ArrowRight size={15} /></a></div>
              </article>; })}
            </div>
          </div>
        </section>

        <FarmerLearningHub lang={lang} />

        <section id="projects" className="public-reveal bg-[#eeeadd] py-24 lg:py-28">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.22em] text-[#d9754b]">{t.projectsLabel}</p><h2 className="mt-4 text-4xl font-semibold tracking-[-.04em] sm:text-5xl">{t.projectsTitle}</h2></div><p className="max-w-md text-sm leading-7 text-[#6f796b]">{t.projectsIntro}</p></div>
            <div className="mt-12 grid auto-rows-[220px] gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {gallery.map(([src, en, ne], i) => <figure key={src} className={`public-reveal group relative overflow-hidden rounded-[24px] ${i === 0 ? "sm:row-span-2 sm:h-[456px]" : ""}`}><img src={src} alt={lang === "ne" ? ne : en} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><div className="absolute inset-0 bg-gradient-to-t from-[#102b1e]/75 via-transparent to-transparent" /><figcaption className="absolute bottom-0 left-0 right-0 p-5 text-sm font-semibold text-white">{lang === "ne" ? ne : en}<span className="mt-1 block text-[10px] font-medium text-white/70">{lang === "ne" ? "आगामीको कृषि ग्यालरी" : "Aagami field gallery"}</span></figcaption></figure>)}
            </div>
            <p className="mt-4 text-xs leading-6 text-[#777d70]">{t.galleryNote}</p>
          </div>
        </section>

        <section id="contact" className="public-reveal mx-auto max-w-7xl px-5 py-24 lg:px-8 lg:py-28">
          <div className="relative overflow-hidden rounded-[34px] bg-[#dce9c7] px-7 py-12 sm:px-12 lg:px-16 lg:py-16">
            <div className="absolute -right-20 -top-24 h-80 w-80 rounded-full border-[40px] border-white/20" /><div className="absolute -bottom-28 right-48 h-64 w-64 rounded-full bg-[#d9754b]/10" />
            <div className="relative grid gap-10 md:grid-cols-[1.1fr_.9fr] md:items-center">
              <div><p className="text-xs font-bold uppercase tracking-[.22em] text-[#b65736]">{t.contactLabel}</p><h2 className="mt-4 max-w-2xl text-4xl font-semibold leading-tight tracking-[-.04em] sm:text-5xl">{t.contactTitle}</h2><p className="mt-5 max-w-lg text-sm leading-7 text-[#536b55]">{t.contactIntro}</p><div className="mt-8 flex flex-wrap gap-3"><a href="https://wa.me/9779851147521" className="inline-flex items-center rounded-full bg-[#1b4b32] px-6 py-4 text-sm font-bold text-white hover:bg-[#113b27]">{t.whatsapp}<ArrowRight size={16} className="ml-2" /></a><a href="tel:+97761455304" className="inline-flex items-center rounded-full border border-[#1b4b32]/20 px-6 py-4 text-sm font-bold">{t.call}</a></div></div>
              <div className="rounded-[25px] bg-[#f8f7f1] p-6 shadow-sm sm:p-8"><h3 className="text-lg font-semibold">{t.visit}</h3><div className="mt-6 space-y-5 text-sm">
                <p className="flex gap-3"><MapPin size={18} className="shrink-0 text-[#d9754b]" /><span>Birauta, Pokhara-17, Kaski, Nepal</span></p>
                <p className="flex gap-3"><Phone size={18} className="shrink-0 text-[#d9754b]" /><a href="tel:+97761455304">061-455304 · +977 61 455304</a></p>
                <p className="flex gap-3"><span className="shrink-0 text-[#d9754b]">@</span><a href="mailto:info@aagamiagriculture.com.np">info@aagamiagriculture.com.np</a></p>
                <p className="border-t border-[#173b2b]/10 pt-4 leading-6 text-[#6f796b]">{t.hours}<br />{t.closed}</p>
              </div></div>
            </div>
          </div>
        </section>
      </main>

      <footer className="public-reveal bg-[#153a29] text-white">
        <div className="mx-auto grid max-w-7xl gap-9 px-5 py-12 md:grid-cols-[1fr_auto] md:items-center lg:px-8">
          <div><a href="#home" className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10"><Sprout size={20} /></span><span><strong className="block text-sm">AAGAMI AGRICULTURE SUPPLIERS</strong><span className="text-xs text-white/55">Pokhara, Nepal</span></span></a><p className="mt-4 text-sm text-white/65">{t.footer}</p></div>
          <div className="flex flex-wrap gap-x-5 gap-y-3 text-xs font-medium text-white/70"><a href="#about">{t.footerLinks[0]}</a><a href="#services">{t.footerLinks[1]}</a><a href="#projects">{t.footerLinks[2]}</a><a href="#contact">{t.footerLinks[3]}</a><Link href="/login">{t.workspace}</Link></div>
          <p className="border-t border-white/10 pt-5 text-[11px] text-white/45 md:col-span-2">© {new Date().getFullYear()} Aagami Agriculture Suppliers · {t.brandLine}</p>
        </div>
      </footer>
      <FloatingWhatsApp lang={lang} containerRef={siteRef} />
    </div>
  );
}
