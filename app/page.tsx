import Link from "next/link";
import {
  ArrowRight,
  Clock,
  ClipboardList,
  DraftingCompass,
  Leaf,
  Mail,
  MapPin,
  Phone,
  Ruler,
  Sprout,
  Workflow,
} from "lucide-react";

const services = [
  {
    icon: DraftingCompass,
    number: "01",
    title: "ग्रीनहाउस डिजाइन तथा योजना",
    description:
      "जग्गाको अवस्था, आवश्यक आकार र खेतीको उद्देश्य बुझेर ग्रीनहाउसको व्यवहारिक डिजाइन तथा ड्याङ (Dams) योजना तयार गर्ने।",
  },
  {
    icon: ClipboardList,
    number: "02",
    title: "BOQ तथा कागजी बिल अनुमान",
    description:
      "पाइप, M15 मसला, पोलिमर (GSM / Micron), जाली, थोपा सिँचाइ र सेन्सरको स्पष्ट परिमाण तथा तुरुन्तै प्रिन्ट हुने बिल तयार गर्ने।",
  },
  {
    icon: Ruler,
    number: "03",
    title: "सामग्री तथा कृषि आपूर्ति",
    description:
      "गुणस्तरीय GI/MS पाइप, UV तथा Seal पोलिमर, इन्सेक्ट नेट (जाली), ड्रिप सिँचाइ, मोटर र अटो-मिक्सर सामग्रीको आपूर्ति।",
  },
  {
    icon: Workflow,
    number: "04",
    title: "निर्माण तथा प्राविधिक परामर्श",
    description:
      "पोखरा तथा नेपालभर साइटको अवस्था, हावाहुरी प्रतिरोध र खेतीको लक्ष्यअनुसार बलियो ग्रीनहाउस जडान सेवा।",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-hidden bg-[#f6f4ec] text-[#1b2e24]">
      <header className="sticky top-0 z-40 border-b border-[#dce4d8] bg-[#f6f4ec]/95 backdrop-blur">
        <div className="mx-auto flex h-[80px] max-w-7xl items-center justify-between px-5 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-3.5"
            aria-label="Aagami Agriculture Suppliers home"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#153d2b] text-[#d7edc9]">
              <Sprout size={24} />
            </span>
            <span>
              <span className="block text-base font-extrabold tracking-[0.08em] text-[#153d2b]">
                AAGAMI AGRICULTURE
              </span>
              <span className="block text-xs font-semibold tracking-[0.14em] text-[#5c7461]">
                SUPPLIERS · POKHARA
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-[15px] font-semibold text-[#425749] md:flex">
            <a href="#services" className="transition hover:text-[#287a50]">
              हाम्रा सेवाहरू
            </a>
            <a href="#approach" className="transition hover:text-[#287a50]">
              काम गर्ने तरिका
            </a>
            <a href="#contact" className="transition hover:text-[#287a50]">
              सम्पर्क
            </a>
            <Link
              href="/agent-estimation"
              className="rounded-full bg-[#e4eddd] px-4 py-2 font-bold text-[#153d2b] transition hover:bg-[#d7edc9]"
            >
              Agent Estimation
            </Link>
          </nav>

          <a
            href="tel:061455304"
            className="inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#287a50]"
          >
            <Phone size={16} />
            <span>061-455304</span>
          </a>
        </div>
      </header>

      <main>
        <section className="relative isolate">
          <div className="absolute -right-40 -top-40 -z-10 h-[540px] w-[540px] rounded-full bg-[#dce9d5] blur-3xl" />
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-14 lg:grid-cols-[1.04fr_0.96fr] lg:px-8 lg:pb-24 lg:pt-20">
            <div>
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#cbd9c9] bg-white/80 px-4 py-2 text-sm font-bold text-[#355c3d]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#4c9558]" />
                बिरौटा, पोखरा-१७, कास्की · ग्रीनहाउस तथा कृषि पूर्वाधार
              </div>
              <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.18] tracking-tight text-[#153d2b] sm:text-5xl lg:text-[3.5rem]">
                आधुनिक खेतीका लागि
                <span className="mt-2 block text-[#287a50]">
                  सही योजना, बलियो ग्रीनहाउस।
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-[#4a5c4e]">
                ग्रीनहाउस डिजाइन, ड्याङ (Dam) तथा पाइप गणना, पोलिमर र थोपा सिँचाइको सही लागत अनुमान—किसान र प्राविधिकका लागि स्पष्ट र व्यवहारिक समाधान।
              </p>

              <div className="mt-8 flex flex-col gap-3.5 sm:flex-row">
                <Link
                  href="/agent-estimation"
                  className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#153d2b] px-7 py-4 text-base font-bold text-white shadow-lg shadow-[#153d2b]/15 transition hover:-translate-y-0.5 hover:bg-[#287a50]"
                >
                  Agent Estimation खोल्नुहोस् <ArrowRight size={18} />
                </Link>
                <Link
                  href="/workspace"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#b9cbb9] bg-white/80 px-7 py-4 text-base font-bold text-[#153d2b] transition hover:bg-white"
                >
                  BOQ &amp; Quotations
                </Link>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-[#526356]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={15} className="text-[#287a50]" />
                  Birauta, Pokhara-17, Kaski
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={15} className="text-[#287a50]" />
                  Sun–Fri, 7 AM – 8 PM (Closed Saturday)
                </span>
              </div>
            </div>

            {/* Hero Visual Frame (Supports /images/hero-greenhouse.jpg drop-in OR crisp architectural illustration) */}
            <div className="relative mx-auto w-full max-w-[610px]">
              <div className="absolute -inset-5 rounded-[2.5rem] bg-[#dce9d5]/70 blur-2xl" />
              <div className="relative overflow-hidden rounded-[2rem] border border-white/90 bg-[#e8eee2] p-3.5 shadow-2xl shadow-[#173d2a]/10">
                <div className="relative overflow-hidden rounded-[1.4rem] bg-[#dde5d8]">
                  {/* Realistic Architectural Perspective SVG of Commercial GI Arch Polyhouse */}
                  <svg
                    viewBox="0 0 680 460"
                    role="img"
                    aria-label="Commercial galvanized steel greenhouse in Pokhara valley"
                    className="block h-auto w-full"
                  >
                    <defs>
                      <linearGradient id="pkrSky" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#c4d7e3" />
                        <stop offset="0.65" stopColor="#dfeaec" />
                        <stop offset="1" stopColor="#eef2ea" />
                      </linearGradient>
                      <linearGradient id="uvFilm" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#ffffff" stopOpacity="0.82" />
                        <stop offset="0.45" stopColor="#e4f0f5" stopOpacity="0.46" />
                        <stop offset="1" stopColor="#c4d9d1" stopOpacity="0.68" />
                      </linearGradient>
                    </defs>
                    <rect width="680" height="460" fill="url(#pkrSky)" />
                    {/* Subtle distant Pokhara valley ridgeline */}
                    <path
                      d="M0 215 Q120 170 250 198 T510 182 T680 195 V270 H0Z"
                      fill="#b5c6be"
                    />
                    <path
                      d="M0 248 Q180 220 370 242 T680 232 V460 H0Z"
                      fill="#95ad8c"
                    />
                    <path
                      d="M0 295 Q240 278 490 290 T680 285 V460 H0Z"
                      fill="#cfcab7"
                    />

                    {/* Prepared gravel pad */}
                    <polygon
                      points="58,358 295,256 632,318 432,438"
                      fill="#dfd9c9"
                      stroke="#9c9684"
                      strokeWidth="2"
                    />

                    {/* Interior raised soil dams (ड्याङ) & green crop rows */}
                    {[0, 1, 2, 3, 4].map((d) => {
                      const t = d / 5;
                      const x1 = 104 + t * 52;
                      const y1 = 352 + t * 15;
                      const x2 = 312 + t * 54;
                      const y2 = 266 + t * 11;
                      return (
                        <g key={d}>
                          <line
                            x1={x1}
                            y1={y1}
                            x2={x2}
                            y2={y2}
                            stroke="#5a4330"
                            strokeWidth="12"
                            strokeLinecap="round"
                          />
                          <line
                            x1={x1}
                            y1={y1 - 3}
                            x2={x2}
                            y2={y2 - 3}
                            stroke="#3b7a49"
                            strokeWidth="6"
                            strokeDasharray="10 5"
                            strokeLinecap="round"
                          />
                        </g>
                      );
                    })}

                    {/* Galvanized steel arch bays with concrete plinth piers */}
                    {[5, 4, 3, 2, 1, 0].map((b) => {
                      const t = b / 5;
                      const lx = 92 + t * 204;
                      const ly = 350 - t * 88;
                      const rx = 414 + t * 194;
                      const ry = 416 - t * 96;
                      const lTopY = ly - 88 + t * 12;
                      const rTopY = ry - 92 + t * 12;
                      const cx = (lx + rx) / 2;
                      const cy = (lTopY + rTopY) / 2 - 64 + t * 8;
                      return (
                        <g key={b}>
                          {/* M15 piers */}
                          <rect x={lx - 5} y={ly - 3} width="10" height="7" fill="#b8b7ae" stroke="#6d6c65" />
                          <rect x={rx - 5} y={ry - 3} width="10" height="7" fill="#b8b7ae" stroke="#6d6c65" />
                          {/* GI Columns */}
                          <line x1={lx} y1={ly} x2={lx} y2={lTopY} stroke="#52666e" strokeWidth="4" />
                          <line x1={rx} y1={ry} x2={rx} y2={rTopY} stroke="#52666e" strokeWidth="4" />
                          {/* Curved Arch & Tie Chord */}
                          <path
                            d={`M ${lx} ${lTopY} Q ${cx} ${cy} ${rx} ${rTopY}`}
                            fill="none"
                            stroke="#5a7078"
                            strokeWidth="4"
                          />
                          <line x1={lx} y1={lTopY} x2={rx} y2={rTopY} stroke="#738991" strokeWidth="2" />
                        </g>
                      );
                    })}

                    {/* Translucent UV Roof Film over bays 1..5 */}
                    <path
                      d="M 133 246 Q 290 182 453 305 L 608 228 Q 452 118 296 186 Z"
                      fill="url(#uvFilm)"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    {/* Ridge & Gutter Purlins */}
                    <line x1="92" y1="262" x2="296" y2="186" stroke="#485b63" strokeWidth="3" />
                    <line x1="414" y1="324" x2="608" y2="228" stroke="#485b63" strokeWidth="3.5" />
                    <line x1="252" y1="212" x2="452" y2="146" stroke="#5f747d" strokeWidth="3" />
                  </svg>
                </div>

                <div className="flex items-center justify-between gap-4 px-4 py-4">
                  <div>
                    <p className="text-base font-extrabold text-[#153d2b]">
                      Aagami Agriculture Suppliers
                    </p>
                    <p className="mt-0.5 text-sm text-[#5c7061]">
                      Birauta, Pokhara-17, Kaski · 061-455304
                    </p>
                  </div>
                  <Link
                    href="/agent-estimation"
                    className="rounded-full bg-[#153d2b] px-4 py-2 text-xs font-bold text-[#d7edc9] transition hover:bg-[#287a50]"
                  >
                    Estimate Cost →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Services Section */}
        <section id="services" className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold tracking-[0.2em] text-[#5c785e]">
              WHAT WE DO
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#153d2b] sm:text-4xl">
              तपाईंको परियोजनाका लागि आवश्यक सहयोग
            </h2>
            <p className="mt-4 text-base leading-8 text-[#526356]">
              ग्रीनहाउसको प्रारम्भिक नापजाँचदेखि सामग्री आपूर्ति र निर्माणसम्म—निर्णय लिन सजिलो हुने स्पष्ट प्रक्रिया।
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((service) => {
              const Icon = service.icon;
              return (
                <article
                  key={service.number}
                  className="group rounded-[1.5rem] border border-[#dce4d8] bg-white/85 p-6 transition duration-300 hover:-translate-y-1 hover:border-[#b6cdb6] hover:shadow-xl hover:shadow-[#153d2b]/5"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf1e6] text-[#287a50]">
                      <Icon size={23} />
                    </span>
                    <span className="text-sm font-bold tracking-widest text-[#8fa090]">
                      {service.number}
                    </span>
                  </div>
                  <h3 className="mt-6 text-xl font-extrabold text-[#153d2b]">
                    {service.title}
                  </h3>
                  <p className="mt-3 text-base leading-7 text-[#526356]">
                    {service.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* How We Work */}
        <section id="approach" className="bg-[#153d2b] text-white">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 lg:grid-cols-[0.85fr_1.15fr] lg:px-8">
            <div>
              <p className="text-xs font-extrabold tracking-[0.2em] text-[#a9cba5]">
                HOW WE WORK
              </p>
              <h2 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">
                सुरुमा जग्गा र खेती बुझौँ, त्यसपछि सही इस्टिमेट गरौँ।
              </h2>
              <p className="mt-5 text-base leading-8 text-[#c2d2c3]">
                हरेक ठाउँको हावापानी र खेतीको आवश्यकता फरक हुन्छ। हाम्रो इस्टिमेशन टुलले ड्याङ, पाइप, पोलिमर र सिँचाइको यथार्थ हिसाब निकाल्छ।
              </p>
              <Link
                href="/agent-estimation"
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#d7edc9] px-6 py-3.5 text-base font-extrabold text-[#153d2b] transition hover:bg-white"
              >
                अहिले नै लागत गणना गर्नुहोस् <ArrowRight size={17} />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                [
                  "01",
                  "जग्गा र ड्याङ नापजाँच",
                  "लम्बाइ, चौडाइ, १ मिटर ड्याङ र ४० से.मि. बाटोको स्वचालित हिसाब।",
                ],
                [
                  "02",
                  "Curve वा Inverse-V छनोट",
                  "GI/MS पाइप, M15 मसला र मोड्न/कस्न चाहिने अतिरिक्त पोलिमर गणना।",
                ],
                [
                  "03",
                  "सिँचाइ, मोटर र सेन्सर",
                  "थोपा सिँचाइ, मोटर पम्प, अटो-मिक्सर र आवश्यक सेन्सरहरूको छनोट।",
                ],
                [
                  "04",
                  "प्रिन्टयोग्य आधिकारिक बिल",
                  "आगामी एग्रिकल्चर सप्लायर्सको वास्तविक कागजी बिल फर्म्याटमा तुरुन्तै प्रिन्ट।",
                ],
              ].map(([number, title, description]) => (
                <div
                  key={number}
                  className="rounded-2xl border border-white/15 bg-white/[0.06] p-6"
                >
                  <span className="text-sm font-extrabold tracking-widest text-[#a9cba5]">
                    {number}
                  </span>
                  <h3 className="mt-3 text-xl font-extrabold">{title}</h3>
                  <p className="mt-2 text-base leading-7 text-[#c2d2c3]">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact & Showroom Details */}
        <section id="contact" className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
          <div className="rounded-[2rem] border border-[#d4e0cf] bg-[#e4eddd] px-7 py-12 sm:px-12 lg:px-16">
            <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
              <div>
                <span className="inline-flex items-center gap-2 text-xs font-extrabold tracking-[0.18em] text-[#4a6b4c]">
                  <Leaf size={16} /> VISIT OR CONTACT US
                </span>
                <h2 className="mt-3 text-3xl font-extrabold leading-tight text-[#153d2b] sm:text-4xl">
                  Aagami Agriculture Suppliers
                </h2>
                <p className="mt-3 text-base leading-7 text-[#4a5c4e]">
                  ग्रीनहाउस सामग्री, थोपा सिँचाइ तथा पूर्ण जडान इस्टिमेटका लागि हाम्रो पोखरा कार्यालयमा सम्पर्क गर्नुहोस्।
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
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

              <div className="rounded-2xl border border-[#cbd9c9] bg-white/90 p-6 space-y-4 text-base text-[#1b2e24]">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-1 h-5 w-5 shrink-0 text-[#287a50]" />
                  <div>
                    <p className="font-extrabold text-[#153d2b]">Address</p>
                    <p className="text-[#4a5c4e]">Birauta, Pokhara-17, Kaski, Nepal</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="mt-1 h-5 w-5 shrink-0 text-[#287a50]" />
                  <div>
                    <p className="font-extrabold text-[#153d2b]">Phone &amp; Email</p>
                    <p className="text-[#4a5c4e]">061-455304 · info@aagamiagriculture.com.np</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-1 h-5 w-5 shrink-0 text-[#287a50]" />
                  <div>
                    <p className="font-extrabold text-[#153d2b]">Opening Hours</p>
                    <p className="text-[#4a5c4e]">
                      Sunday to Friday, 7 am to 8 pm ·{" "}
                      <strong className="text-[#991b1b]">Closed on Saturday</strong>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#dce4d8] bg-[#efeee5]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 text-base text-[#526356] sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <div>
            <p className="font-extrabold tracking-[0.08em] text-[#153d2b]">
              Aagami Agriculture Suppliers
            </p>
            <p className="mt-0.5 text-sm">
              Birauta, Pokhara-17, Kaski, Nepal · Sun–Fri 7am–8pm (Closed Saturday)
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
              Agent Estimation
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
