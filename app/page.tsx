import Link from "next/link";
import {
  ArrowRight,
  ClipboardList,
  DraftingCompass,
  Leaf,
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
    description: "जग्गाको अवस्था, आवश्यक आकार र खेतीको उद्देश्य बुझेर ग्रीनहाउसको प्रारम्भिक डिजाइन तथा योजना तयार गर्ने।",
  },
  {
    icon: ClipboardList,
    number: "02",
    title: "BOQ तथा लागत अनुमान",
    description: "संरचना, कभरिङ, आवश्यक सामग्री र कामका चरणलाई छुट्टाछुट्टै बुझिने गरी परिमाण तथा लागत अनुमान तयार गर्ने।",
  },
  {
    icon: Ruler,
    number: "03",
    title: "सामग्री तथा प्राविधिक विवरण",
    description: "GI/MS पाइप, फिल्म, नेट, एसेसरिज र सिँचाइका विकल्पलाई परियोजनाको आवश्यकतासँग मिलाएर योजना बनाउने।",
  },
  {
    icon: Workflow,
    number: "04",
    title: "परियोजना परामर्श",
    description: "ग्रीनहाउसको प्रकार, साइटको अवस्था, बजेट र खेतीको लक्ष्यअनुसार उपयुक्त विकल्पबारे छलफल गर्ने।",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-hidden bg-[#f6f4ec] text-[#20352a]">
      <header className="sticky top-0 z-40 border-b border-[#dce4d8] bg-[#f6f4ec]/95 backdrop-blur">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 lg:px-8">
          <Link href="/" className="flex items-center gap-3" aria-label="AAGAMI AGRICULTURE home">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#153d2b] text-[#d7edc9]">
              <Sprout size={23} />
            </span>
            <span>
              <span className="block text-[15px] font-extrabold tracking-[0.12em] text-[#153d2b]">AAGAMI</span>
              <span className="block text-[10px] font-semibold tracking-[0.22em] text-[#66806c]">AGRICULTURE</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm font-semibold text-[#506557] md:flex">
            <a href="#services" className="transition hover:text-[#287a50]">हाम्रा सेवाहरू</a>
            <a href="#approach" className="transition hover:text-[#287a50]">हाम्रो काम गर्ने तरिका</a>
            <a href="#about" className="transition hover:text-[#287a50]">हाम्रो बारेमा</a>
            <Link href="/agent-estimation" className="rounded-full bg-[#e4eddd] px-4 py-1.5 font-bold text-[#153d2b] transition hover:bg-[#d7edc9]">Agent Estimation</Link>
          </nav>
          <a href="tel:9851147521" className="inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#287a50]">
            <Phone size={15} />
            <span className="hidden sm:inline">सम्पर्क गर्नुहोस्</span>
            <span className="sm:hidden">सम्पर्क</span>
          </a>
        </div>
      </header>

      <main>
        <section className="relative isolate">
          <div className="absolute -right-40 -top-40 -z-10 h-[540px] w-[540px] rounded-full bg-[#dce9d5] blur-3xl" />
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-16 lg:grid-cols-[1.02fr_0.98fr] lg:px-8 lg:pb-28 lg:pt-24">
            <div>
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#cbd9c9] bg-white/70 px-4 py-2 text-xs font-bold tracking-wide text-[#47704f]">
                <span className="h-2 w-2 rounded-full bg-[#68a66b]" />
                नेपालमा कृषि पूर्वाधार तथा ग्रीनहाउस समाधान
              </div>
              <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.2] tracking-tight text-[#153d2b] sm:text-5xl lg:text-[3.65rem]">
                आधुनिक खेतीका लागि
                <span className="mt-2 block text-[#398052]">सही योजना, बलियो आधार।</span>
              </h1>
              <p className="mt-7 max-w-xl text-base leading-8 text-[#5b6b5e] sm:text-lg">
                ग्रीनहाउस डिजाइन, सामग्री योजना र लागत अनुमानलाई एउटै स्पष्ट प्रक्रियामा जोड्दै
                किसान तथा कृषि उद्यमीलाई आफ्नो परियोजना बुझेर अघि बढ्न सहयोग गर्छौँ।
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link href="/agent-estimation" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#153d2b] px-7 py-4 text-sm font-bold text-white shadow-lg shadow-[#153d2b]/15 transition hover:-translate-y-0.5 hover:bg-[#287a50]">
                  Agent Estimation सुरु गर्नुहोस् <ArrowRight size={17} />
                </Link>
                <a href="tel:9851147521" className="inline-flex items-center justify-center gap-2 rounded-full border border-[#b9cbb9] bg-white/60 px-7 py-4 text-sm font-bold text-[#28563a] transition hover:bg-white">
                  परामर्शका लागि फोन गर्नुहोस् <Phone size={15} />
                </a>
              </div>
              <p className="mt-5 text-xs leading-6 text-[#829084]">पहिले आवश्यकता बुझ्ने, त्यसपछि उपयुक्त समाधान र लागतबारे छलफल गर्ने।</p>
            </div>

            <div className="relative mx-auto w-full max-w-[600px]">
              <div className="absolute -inset-5 rounded-[2.5rem] bg-[#dce9d5]/70 blur-2xl" />
              <div className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-[#e8eee2] p-3 shadow-2xl shadow-[#173d2a]/10">
                <div className="relative overflow-hidden rounded-[1.5rem] bg-[#dce8d5]">
                  <div className="absolute left-5 top-5 z-10 rounded-full bg-white/85 px-3 py-1.5 text-[10px] font-bold tracking-[0.16em] text-[#47704f]">GREENHOUSE • CONCEPT</div>
                  <svg viewBox="0 0 620 470" role="img" aria-label="Illustration of a naturally ventilated greenhouse in a green agricultural landscape" className="block h-auto w-full">
                    <defs>
                      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dcebd7"/><stop offset="1" stopColor="#f4f1df"/></linearGradient>
                      <linearGradient id="cover" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity=".9"/><stop offset="1" stopColor="#a9cdb0" stopOpacity=".45"/></linearGradient>
                    </defs>
                    <rect width="620" height="470" fill="url(#sky)"/>
                    <circle cx="500" cy="95" r="38" fill="#f3d99a" opacity=".85"/>
                    <path d="M0 290 Q110 220 220 285 T440 270 T620 255 V470 H0Z" fill="#a9c79c"/>
                    <path d="M0 340 Q130 270 260 330 T500 320 T620 305 V470 H0Z" fill="#739d70"/>
                    <path d="M0 390 Q160 330 310 385 T620 360 V470 H0Z" fill="#4e8059"/>
                    <path d="M110 318 L310 135 L510 318" fill="url(#cover)" stroke="#527a60" strokeWidth="8" strokeLinejoin="round"/>
                    <path d="M150 318 V280 L310 135 L470 280 V318" fill="none" stroke="#527a60" strokeWidth="7" strokeLinejoin="round"/>
                    <path d="M110 318 H510 M150 280 H470 M190 244 V318 M250 190 V318 M310 135 V318 M370 190 V318 M430 244 V318" stroke="#62876a" strokeWidth="5" fill="none"/>
                    <path d="M155 282 L465 282 M190 245 L430 245" stroke="#8aab8d" strokeWidth="3" strokeDasharray="7 7"/>
                    <path d="M175 318 Q190 282 205 318 M225 318 Q240 282 255 318 M275 318 Q290 282 305 318 M325 318 Q340 282 355 318 M375 318 Q390 282 405 318 M425 318 Q440 282 455 318" fill="none" stroke="#3d7950" strokeWidth="5"/>
                    <path d="M0 420 Q120 370 250 410 T500 405 T620 390" fill="none" stroke="#c7d8a5" strokeWidth="5"/>
                    <g fill="#e8f0dd" opacity=".8"><path d="M60 120 q20 -28 42 0 q-20 25 -42 0"/><path d="M88 105 q18 -23 36 0 q-18 22 -36 0"/></g>
                  </svg>
                </div>
                <div className="flex items-center justify-between gap-4 px-4 py-4">
                  <div>
                    <p className="text-sm font-extrabold text-[#244b32]">ग्रीनहाउस योजना तथा अनुमान</p>
                    <p className="mt-1 text-xs text-[#728274]">आवश्यकताअनुसार परियोजना योजना</p>
                  </div>
                  <span className="rounded-full bg-[#e1ecdc] px-3 py-2 text-[10px] font-bold text-[#47704f]">AAGAMI AGRICULTURE</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="about" className="border-y border-[#e2e7dc] bg-white/65">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 md:grid-cols-[1fr_1.4fr] md:items-center lg:px-8">
            <div>
              <p className="text-xs font-extrabold tracking-[0.2em] text-[#6c8b6c]">AAGAMI AGRICULTURE</p>
              <h2 className="mt-3 text-2xl font-extrabold leading-snug text-[#153d2b]">कृषि पूर्वाधारमा व्यवहारिक सोच र स्पष्ट योजना।</h2>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-[#f1f5ed] p-5">
                <p className="text-3xl font-extrabold tracking-tight text-[#287a50]">800+</p>
                <p className="mt-2 text-sm font-semibold text-[#536b58]">किसानसँग जोडिएको अनुभव</p>
              </div>
              <div className="rounded-2xl bg-[#f1f5ed] p-5">
                <p className="text-3xl font-extrabold tracking-tight text-[#287a50]">500+</p>
                <p className="mt-2 text-sm font-semibold text-[#536b58]">परियोजनामा काम गरेको अनुभव</p>
              </div>
              <p className="col-span-2 text-[11px] leading-5 text-[#899489]">यी संख्या संस्थाले उपलब्ध गराएको अनुभव विवरण हुन्; स्वतन्त्र रूपमा लेखापरीक्षण गरिएका वा प्रणालीमा रहेका live records होइनन्।</p>
            </div>
          </div>
        </section>

        <section id="services" className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-28">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold tracking-[0.2em] text-[#6c8b6c]">WHAT WE DO</p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#153d2b] sm:text-4xl">तपाईंको परियोजनाका लागि आवश्यक सहयोग</h2>
            <p className="mt-5 leading-8 text-[#68766a]">ग्रीनहाउसको प्रारम्भिक सोचदेखि सामग्री र लागतको स्पष्टतासम्म—निर्णय लिन सजिलो हुने गरी आवश्यक पक्षहरूलाई व्यवस्थित गर्छौँ।</p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((service) => {
              const Icon = service.icon;
              return (
                <article key={service.number} className="group rounded-[1.5rem] border border-[#e0e7dc] bg-white/75 p-6 transition duration-300 hover:-translate-y-1 hover:border-[#b6cdb6] hover:shadow-xl hover:shadow-[#153d2b]/5">
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf1e6] text-[#398052]"><Icon size={22}/></span>
                    <span className="text-xs font-bold tracking-widest text-[#a5b2a3]">{service.number}</span>
                  </div>
                  <h3 className="mt-7 text-lg font-extrabold text-[#244b32]">{service.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-[#718073]">{service.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section id="approach" className="bg-[#153d2b] text-white">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 lg:grid-cols-[0.8fr_1.2fr] lg:px-8 lg:py-24">
            <div>
              <p className="text-xs font-extrabold tracking-[0.2em] text-[#a9cba5]">HOW WE WORK</p>
              <h2 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">सुरुमा बुझौँ। त्यसपछि योजना बनाऔँ।</h2>
              <p className="mt-5 leading-8 text-[#c2d2c3]">हरेक साइट र खेतीको आवश्यकता फरक हुन्छ। त्यसैले एउटै समाधान सबैका लागि उपयुक्त हुन्छ भन्ने मान्यता राख्दैनौँ।</p>
              <a href="tel:9851147521" className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#d7edc9] px-6 py-3.5 text-sm font-extrabold text-[#153d2b] transition hover:bg-white">परामर्शका लागि फोन गर्नुहोस् <ArrowRight size={16}/></a>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ["01", "आवश्यकता बुझ्ने", "खेती, स्थान, आकार, बजेट र उद्देश्यबारे प्रारम्भिक छलफल।"],
                ["02", "विकल्प पहिचान गर्ने", "ग्रीनहाउसको प्रकार र मुख्य प्राविधिक पक्षबारे छलफल।"],
                ["03", "परिमाण तथा लागत", "उपलब्ध जानकारीका आधारमा BOQ र लागत अनुमान तयार गर्ने।"],
                ["04", "अर्को कदम तय गर्ने", "प्रस्ताव, थप साइट जानकारी र आवश्यक प्राविधिक समीक्षा मिलाउने।"],
              ].map(([number, title, description]) => (
                <div key={number} className="rounded-2xl border border-white/15 bg-white/[0.06] p-6">
                  <span className="text-xs font-extrabold tracking-widest text-[#a9cba5]">{number}</span>
                  <h3 className="mt-4 text-lg font-extrabold">{title}</h3>
                  <p className="mt-2 text-sm leading-7 text-[#c2d2c3]">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
          <div className="relative overflow-hidden rounded-[2rem] bg-[#e4eddd] px-7 py-12 sm:px-12 lg:px-16">
            <div className="absolute -right-10 -top-20 h-64 w-64 rounded-full border-[35px] border-white/30" />
            <div className="relative max-w-2xl">
              <span className="inline-flex items-center gap-2 text-xs font-extrabold tracking-[0.18em] text-[#628363]"><Leaf size={15}/> LET’S PLAN YOUR PROJECT</span>
              <h2 className="mt-4 text-3xl font-extrabold leading-tight text-[#153d2b] sm:text-4xl">तपाईंको ग्रीनहाउस योजनाबारे कुरा गरौँ।</h2>
              <p className="mt-4 leading-8 text-[#617263]">आफ्नो आवश्यकता र स्थानबारे प्रारम्भिक जानकारी दिनुहोस्। उपयुक्त अर्को कदमबारे छलफल गर्न सकिन्छ।</p>
              <a href="tel:9851147521" className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-7 py-4 text-sm font-bold text-white transition hover:bg-[#287a50]"><Phone size={16}/> 9851147521</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#dce4d8] bg-[#f0efe7]">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 text-sm text-[#718073] sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <div>
            <p className="font-extrabold tracking-[0.12em] text-[#153d2b]">AAGAMI AGRICULTURE</p>
            <p className="mt-1 text-xs">कृषि पूर्वाधार तथा ग्रीनहाउस समाधान</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <a href="tel:9851147521" className="font-semibold hover:text-[#287a50]">फोन: 9851147521</a>
            <Link href="/agent-estimation" className="font-semibold hover:text-[#287a50]">Agent Estimation</Link>
          </div>
          <p className="text-xs">© {new Date().getFullYear()} AAGAMI AGRICULTURE</p>
        </div>
      </footer>
    </div>
  );
}
