import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  Clock,
  Leaf,
  Mail,
  MapPin,
  Phone,
  Sprout,
} from "lucide-react";

const services = [
  {
    number: "01",
    image: "/images/roof-curve.jpg",
    title: "ग्रीनहाउस डिजाइन तथा निर्माण",
    description:
      "जग्गाको अवस्था र हावापानीअनुसार Curve वा Inverse-V स्टिल संरचना तथा १ मिटर ड्याङ (Dam) योजना।",
  },
  {
    number: "02",
    image: "/images/roof-inverse-v.jpg",
    title: "तुरुन्त BOQ तथा कागजी बिल",
    description:
      "पाइप, M15 मसला, पोलिमर (GSM / Micron), जाली र जडानको स्पष्ट हिसाब र प्रिन्ट हुने आधिकारिक बिल।",
  },
  {
    number: "03",
    image: "/images/polymer-uv.jpg",
    title: "पोलिमर, जाली तथा सामग्री आपूर्ति",
    description:
      "GI/MS पाइप, २०० माइक्रोन UV फिल्म, Seal पोलिमर (GSM), C-प्रोफाइल र इन्सेक्ट नेटको भरपर्दो आपूर्ति।",
  },
  {
    number: "04",
    image: "/images/sensors-automixture.jpg",
    title: "थोपा सिँचाइ, मोटर र स्मार्ट सेन्सर",
    description:
      "प्रत्येक ड्याङमा ड्रिप लाइन, १ HP मोटर, अटो-मिक्सर फर्टिगेसन र तापक्रम/आर्द्रता सेन्सर जडान।",
  },
];

const gallery = [
  {
    image: "/images/interior-dams-drip.jpg",
    label: "1m Dams · 40cm Walkways & Drip Header",
  },
  {
    image: "/images/polymer-seal.jpg",
    label: "Seal Polymer (GSM) & GI Locking Rail",
  },
  {
    image: "/images/jali-mesh.jpg",
    label: "40-Mesh Insect Jali & Roll-Up Crank",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-hidden bg-[#f6f4ec] text-[#1b2e24]">
      {/* Sticky Header — Estimation Agent Icon always visible on Mobile & Desktop */}
      <header className="sticky top-0 z-40 border-b border-[#dce4d8] bg-[#f6f4ec]/95 backdrop-blur">
        <div className="mx-auto flex h-[80px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-5 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-3"
            aria-label="Aagami Agriculture Suppliers home"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#153d2b] text-[#d7edc9]">
              <Sprout size={24} />
            </span>
            <span>
              <span className="block text-sm font-extrabold tracking-[0.08em] text-[#153d2b] sm:text-base">
                AAGAMI AGRICULTURE
              </span>
              <span className="block text-[11px] font-semibold tracking-[0.12em] text-[#5c7461]">
                SUPPLIERS · POKHARA
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-[15px] font-semibold text-[#425749] lg:flex">
            <a href="#services" className="transition hover:text-[#287a50]">
              हाम्रा सेवाहरू
            </a>
            <a href="#gallery" className="transition hover:text-[#287a50]">
              निर्माण विवरण
            </a>
            <a href="#approach" className="transition hover:text-[#287a50]">
              काम गर्ने तरिका
            </a>
            <a href="#contact" className="transition hover:text-[#287a50]">
              सम्पर्क
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <Link
              href="/agent-estimation"
              className="inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#287a50] sm:px-5"
            >
              <Calculator size={17} className="text-[#d7edc9]" />
              <span>Estimation Agent</span>
            </Link>
            <a
              href="tel:061455304"
              className="hidden items-center gap-1.5 rounded-full border border-[#b9cbb9] bg-white px-4 py-2.5 text-sm font-bold text-[#153d2b] transition hover:bg-[#eaf1e6] sm:inline-flex"
            >
              <Phone size={15} />
              <span>061-455304</span>
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative isolate">
          <div className="absolute -right-40 -top-40 -z-10 h-[540px] w-[540px] rounded-full bg-[#dce9d5] blur-3xl" />
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-12 lg:grid-cols-[1.02fr_0.98fr] lg:px-8 lg:pb-24 lg:pt-18">
            <div>
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#cbd9c9] bg-white/85 px-4 py-2 text-sm font-bold text-[#355c3d]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#398052]" />
                बिरौटा, पोखरा-१७, कास्की · ग्रीनहाउस तथा कृषि पूर्वाधार
              </div>
              <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.18] tracking-tight text-[#153d2b] sm:text-5xl lg:text-[3.45rem]">
                आधुनिक खेतीका लागि
                <span className="mt-2 block text-[#287a50]">
                  सही योजना, बलियो ग्रीनहाउस।
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-[#4a5c4e]">
                ग्रीनहाउस डिजाइन, १ मिटर ड्याङ (Dam), GI/MS पाइप, M15 मसला, पोलिमर र थोपा सिँचाइको सही लागत अनुमान—तुरुन्तै कागजी बिल प्रिन्ट गर्नुहोस्।
              </p>

              <div className="mt-8 flex flex-col gap-3.5 sm:flex-row">
                <Link
                  href="/agent-estimation"
                  className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#153d2b] px-7 py-4 text-base font-bold text-white shadow-lg shadow-[#153d2b]/15 transition hover:-translate-y-0.5 hover:bg-[#287a50]"
                >
                  <Calculator size={19} className="text-[#d7edc9]" />
                  Open Estimation Agent
                  <ArrowRight size={18} />
                </Link>
                <Link
                  href="/workspace"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#b9cbb9] bg-white/85 px-7 py-4 text-base font-bold text-[#153d2b] transition hover:bg-white"
                >
                  Orders &amp; Paper Bills
                </Link>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-[#526356]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={16} className="text-[#287a50]" />
                  Birauta, Pokhara-17, Kaski
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={16} className="text-[#287a50]" />
                  Sun–Fri, 7 AM – 8 PM (Closed Saturday)
                </span>
              </div>
            </div>

            {/* Real Pokhara Greenhouse Hero Photo */}
            <div className="relative mx-auto w-full max-w-[630px]">
              <div className="absolute -inset-5 rounded-[2.5rem] bg-[#dce9d5]/70 blur-2xl" />
              <div className="relative overflow-hidden rounded-[2rem] border border-white/90 bg-[#e8eee2] p-3.5 shadow-2xl shadow-[#173d2a]/12">
                <div className="relative overflow-hidden rounded-[1.4rem] bg-[#dce4d8]">
                  <img
                    src="/images/hero-greenhouse.jpg"
                    alt="Commercial GI polyhouse greenhouse with raised tomato beds and drip irrigation in Pokhara, Nepal"
                    className="block aspect-[16/10] w-full object-cover"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4">
                  <div>
                    <p className="text-base font-extrabold text-[#153d2b]">
                      Aagami Agriculture Suppliers
                    </p>
                    <p className="mt-0.5 text-sm text-[#526356]">
                      Birauta, Pokhara-17, Kaski · 061-455304
                    </p>
                  </div>
                  <Link
                    href="/agent-estimation"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#153d2b] px-4 py-2 text-xs font-bold text-[#d7edc9] transition hover:bg-[#287a50]"
                  >
                    <Calculator size={14} />
                    Open Agent →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Services with Real Construction Photography */}
        <section id="services" className="mx-auto max-w-7xl px-5 py-18 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold tracking-[0.2em] text-[#5c785e]">
              WHAT WE DO
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#153d2b] sm:text-4xl">
              तपाईंको परियोजनाका लागि आवश्यक सहयोग
            </h2>
            <p className="mt-4 text-base leading-8 text-[#526356]">
              ग्रीनहाउसको प्रारम्भिक नापजाँचदेखि सामग्री आपूर्ति, सिँचाइ र पूर्ण निर्माणसम्म—निर्णय लिन सजिलो हुने स्पष्ट प्रक्रिया।
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((service) => (
              <article
                key={service.number}
                className="group overflow-hidden rounded-[1.5rem] border border-[#dce4d8] bg-white/90 transition duration-300 hover:-translate-y-1 hover:border-[#b6cdb6] hover:shadow-xl hover:shadow-[#153d2b]/5"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#eaf1e6]">
                  <img
                    src={service.image}
                    alt={service.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-[#153d2b]/85 px-2.5 py-0.5 font-mono text-xs font-bold text-[#d7edc9]">
                    {service.number}
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-extrabold text-[#153d2b]">
                    {service.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-6 text-[#526356]">
                    {service.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Field Engineering Details Gallery */}
        <section id="gallery" className="border-y border-[#dce4d8] bg-white/65 py-16">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold tracking-[0.2em] text-[#5c785e]">
                  REAL SPECIFICATIONS
                </p>
                <h2 className="mt-2 text-2xl font-extrabold text-[#153d2b] sm:text-3xl">
                  ड्याङ, पोलिमर लकिङ र इन्सेक्ट जालीको वास्तविक स्तर
                </h2>
              </div>
              <Link
                href="/agent-estimation"
                className="inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#287a50]"
              >
                <Calculator size={16} className="text-[#d7edc9]" />
                Calculate Your Greenhouse
              </Link>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {gallery.map((item) => (
                <figure
                  key={item.label}
                  className="overflow-hidden rounded-[1.5rem] border border-[#dce4d8] bg-white shadow-sm"
                >
                  <img
                    src={item.image}
                    alt={item.label}
                    className="aspect-[16/10] w-full object-cover"
                  />
                  <figcaption className="px-5 py-3.5 text-sm font-bold text-[#153d2b]">
                    {item.label}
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
                HOW WE WORK
              </p>
              <h2 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">
                सुरुमा जग्गा र खेती बुझौँ, त्यसपछि सही इस्टिमेट गरौँ।
              </h2>
              <p className="mt-5 text-base leading-8 text-[#c2d2c3]">
                हरेक ठाउँको हावापानी र खेतीको आवश्यकता फरक हुन्छ। हाम्रो Estimation Agent ले ड्याङ, पाइप, M15 मसला, पोलिमर र सिँचाइको यथार्थ हिसाब निकाल्छ।
              </p>
              <Link
                href="/agent-estimation"
                className="mt-8 inline-flex items-center gap-2.5 rounded-full bg-[#d7edc9] px-6 py-3.5 text-base font-extrabold text-[#153d2b] transition hover:bg-white"
              >
                <Calculator size={18} />
                Open Estimation Agent <ArrowRight size={17} />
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

        {/* Contact & Pokhara Showroom Details */}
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

              <div className="rounded-2xl border border-[#cbd9c9] bg-white/95 p-6 space-y-4 text-base text-[#1b2e24]">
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
                    <p className="text-[#4a5c4e]">
                      061-455304 · info@aagamiagriculture.com.np
                    </p>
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
              Open Estimation Agent
            </Link>
          </div>
        </div>
      </footer>

      {/* Always-accessible Floating "Open Estimation Agent" Icon Button */}
      <Link
        href="/agent-estimation"
        aria-label="Open Estimation Agent"
        className="no-print fixed bottom-5 right-5 z-50 inline-flex items-center gap-2.5 rounded-full bg-[#153d2b] px-5 py-3.5 text-sm font-extrabold text-white shadow-2xl shadow-[#153d2b]/35 ring-2 ring-[#d7edc9]/70 transition hover:-translate-y-0.5 hover:bg-[#287a50]"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#d7edc9] text-[#153d2b]">
          <Calculator size={16} />
        </span>
        <span>Open Estimation Agent</span>
      </Link>
    </div>
  );
}
