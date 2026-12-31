/**
 * Authentic Nepal Greenhouse Dealer Terminology & Bilingual (EN / NE) Helpers.
 *
 * Uses everyday Nepali agro-dealer wording across UI, printable paper bills,
 * 5-page engineering packages (MB, BOQ, Blueprints, Calc Sheet), and CSV exports:
 * - ड्याङ (raised crop bed), मसला (M15 concrete mix), जाली (insect/shade net),
 *   सिलपोलिन / पोलिमर (Silpaulin/UV film), थोपा सिँचाइ (drip irrigation),
 *   लमसम् (lumpsum minor items), अक्षरेपी (amount in words), कैफियत (remarks).
 */

import { toDevanagariDigits } from "./nepal-format";
import type { StructuralCheckItem } from "./structural-check";

export type AppLang = "en" | "ne";

export const NEPAL_DISTRICTS_NE: Readonly<Record<string, string>> = {
  Achham: "अछाम",
  Arghakhanchi: "अर्घाखाँची",
  Baglung: "बागलुङ",
  Baitadi: "बैतडी",
  Bajhang: "बझाङ",
  Bajura: "बाजुरा",
  Banke: "बाँके",
  Bara: "बारा",
  Bardiya: "बर्दिया",
  Bhaktapur: "भक्तपुर",
  Bhojpur: "भोजपुर",
  Chitwan: "चितवन",
  Dadeldhura: "डडेलधुरा",
  Dailekh: "दैलेख",
  Dang: "दाङ",
  Darchula: "दार्चुला",
  Dhading: "धादिङ",
  Dhankuta: "धनकुटा",
  Dhanusha: "धनुषा",
  Dolakha: "दोलखा",
  Dolpa: "डोल्पा",
  Doti: "डोटी",
  "Eastern Rukum": "पूर्वी रुकुम",
  Gorkha: "गोरखा",
  Gulmi: "गुल्मी",
  Humla: "हुम्ला",
  Ilam: "इलाम",
  Jajarkot: "जाजरकोट",
  Jhapa: "झापा",
  Jumla: "जुम्ला",
  Kailali: "कैलाली",
  Kalikot: "कालिकोट",
  Kanchanpur: "कञ्चनपुर",
  Kapilvastu: "कपिलवस्तु",
  Kaski: "कास्की",
  Kathmandu: "काठमाडौं",
  Kavrepalanchok: "काभ्रेपलाञ्चोक",
  Khotang: "खोटाङ",
  Lalitpur: "ललितपुर",
  Lamjung: "लमजुङ",
  Mahottari: "महोत्तरी",
  Makwanpur: "मकवानपुर",
  Manang: "मनाङ",
  Morang: "मोरङ",
  Mugu: "मुगु",
  Mustang: "मुस्ताङ",
  Myagdi: "म्याग्दी",
  Nawalpur: "नवलपुर",
  Nuwakot: "नुवाकोट",
  Okhaldhunga: "ओखलढुङ्गा",
  Palpa: "पाल्पा",
  Panchthar: "पाँचथर",
  Parasi: "परासी",
  Parbat: "पर्वत",
  Parsa: "पर्सा",
  Pyuthan: "प्यूठान",
  Ramechhap: "रामेछाप",
  Rasuwa: "रसुवा",
  Rautahat: "रौतहट",
  Rolpa: "रोल्पा",
  Rupandehi: "रुपन्देही",
  Salyan: "सल्यान",
  Sankhuwasabha: "संखुवासभा",
  Saptari: "सप्तरी",
  Sarlahi: "सर्लाही",
  Sindhuli: "सिन्धुली",
  Sindhupalchok: "सिन्धुपाल्चोक",
  Siraha: "सिराहा",
  Solukhumbu: "सोलुखुम्बु",
  Sunsari: "सुनसरी",
  Surkhet: "सुर्खेत",
  Syangja: "स्याङ्जा",
  Tanahun: "तनहुँ",
  Taplejung: "ताप्लेजुङ",
  Terhathum: "तेह्रथुम",
  Udayapur: "उदयपुर",
  "Western Rukum": "पश्चिम रुकुम",
};

export function translateDistrictName(district: string, lang: AppLang): string {
  if (lang === "en") return district;
  const trimmed = (district || "").trim();
  return NEPAL_DISTRICTS_NE[trimmed] ?? trimmed;
}

export function translateLocalUnitSuffix(unit: string, lang: AppLang): string {
  if (lang === "en") return unit;
  return (unit || "")
    .replace(/\bMahanagarpalika\b/gi, "महानगरपालिका")
    .replace(/\bUpamahanagarpalika\b/gi, "उपमहानगरपालिका")
    .replace(/\bNagarpalika\b/gi, "नगरपालिका")
    .replace(/\bGaunpalika\b/gi, "गाउँपालिका");
}

const UNIT_MAP_NE: Readonly<Record<string, string>> = {
  pcs: "थान",
  "pcs (6m)": "थान (६ मि.)",
  "pcs/set": "थान/सेट",
  meter: "मि.",
  m: "मि.",
  "m²": "व.मि.",
  "sq.m": "व.मि.",
  sqm: "व.मि.",
  "m³": "घ.मि.",
  "sq.ft": "व.फि.",
  "ft²": "व.फि.",
  kg: "के.जी.",
  bag: "बोरा",
  set: "सेट",
  job: "काम",
  trip: "ट्रिप",
  lot: "लट",
  "L.S.": "लमसम्",
  pier: "जग",
  nos: "थान",
};

export function translateUnit(unit: string, lang: AppLang): string {
  if (lang === "en") return unit;
  const key = (unit || "").trim();
  return UNIT_MAP_NE[key] ?? UNIT_MAP_NE[key.toLowerCase()] ?? key;
}

export function translatePipeMaterial(material: string, lang: AppLang): string {
  if (lang === "en") return material;
  if (material === "GI Pipe") return "जी.आई. पाइप (GI)";
  if (material === "MS Pipe") return "एम.एस. फलामे पाइप (MS)";
  return material;
}

export function translateRoofShape(shape: string, lang: AppLang): string {
  if (lang === "en") {
    if (shape === "V" || shape === "InverseV") return "Inverse-V Gable";
    return "Curved Arch";
  }
  if (shape === "V" || shape === "InverseV") return "इन्भर्स-V (डाँडा छानो)";
  return "कर्भ आर्च (घुमाउरो छानो)";
}

export function translateOrderStatus(status: string, lang: AppLang): string {
  if (lang === "en") return status;
  switch (status) {
    case "All":
      return "सबै";
    case "Draft":
      return "ड्राफ्ट";
    case "Quoted":
      return "कोटेशन";
    case "Approved":
      return "स्वीकृत";
    default:
      return status;
  }
}

export function translateFieldType(fieldType: string, lang: AppLang): string {
  if (lang === "en") return fieldType;
  switch (fieldType) {
    case "Open Plain Field":
      return "खुल्ला समथर जग्गा (तराई / उपत्यका)";
    case "Terraced / Hilly Land":
      return "पाखो / भिरालो जग्गा (पहाड)";
    case "Commercial Vegetable Farm":
      return "व्यावसायिक तरकारी फार्म";
    case "Nursery / Seedling":
      return "नर्सरी / बेर्ना उत्पादन";
    case "Floriculture":
      return "पुष्पखेती (फ्लोरिकल्चर)";
    default:
      return fieldType;
  }
}

export function translateCompanyName(name: string, lang: AppLang): string {
  if (lang === "en") return name;
  const trimmed = (name || "").trim();
  if (/aagami agriculture suppliers/i.test(trimmed)) {
    return "आगामी एग्रिकल्चर सप्लायर्स";
  }
  if (/aagami agriculture/i.test(trimmed)) {
    return "आगामी एग्रिकल्चर";
  }
  return trimmed;
}

export function translateCompanyAddress(address: string, lang: AppLang): string {
  if (lang === "en") return address;
  const trimmed = (address || "").trim();
  if (/birauta/i.test(trimmed) && /pokhara/i.test(trimmed)) {
    return "बिरौटा, पोखरा-१७, कास्की, गण्डकी प्रदेश, नेपाल";
  }
  return trimmed;
}

export function translateOpeningHours(hours: string, lang: AppLang): string {
  if (lang === "en") return hours;
  if (/sunday to friday/i.test(hours || "")) {
    return "आइतबारदेखि शुक्रबार, बिहान ७ बजेदेखि बेलुका ८ बजेसम्म · शनिबार बन्द";
  }
  return hours;
}

export function translatePolymerCategory(cat: string, lang: AppLang): string {
  if (lang === "en") return cat;
  if (cat === "Seal Polymer") return "सिल पोलिमर (सिलपोलिन)";
  if (cat === "UV Polymer") return "UV पोलिमर फिल्म";
  return cat;
}

export function translateMeshCategory(cat: string, lang: AppLang): string {
  if (lang === "en") return cat;
  if (cat === "Insect Net") return "किरा छेक्ने जाली (इन्सेक्ट नेट)";
  if (cat === "Shade Net") return "सेड नेट जाली";
  if (cat === "None") return "छैन";
  return cat;
}

export function translateSpecLabel(spec: string, lang: AppLang): string {
  if (lang === "en") return spec;
  return toDevanagariDigits(spec).replace(/micron/gi, "माइक्रोन");
}

export function translateCatalogItemName(name: string, lang: AppLang): string {
  if (lang === "en" || !name) return name;
  let out = name;
  const replacements: Array<[RegExp, string]> = [
    [/GI Square Pipe/gi, "जी.आई. वर्गाकार पाइप"],
    [/MS Square Pipe/gi, "एम.एस. वर्गाकार पाइप"],
    [/GI Pipe/gi, "जी.आई. पाइप"],
    [/MS Pipe/gi, "एम.एस. पाइप"],
    [/NCPVS 2081 Top Purlin/gi, "NCPVS २०८१ टप पर्लिन"],
    [/NCPVS 2081/gi, "NCPVS २०८१"],
    [/Heavy Duty/gi, "हेभी ड्युटी"],
    [/Standard/gi, "स्ट्यान्डर्ड"],
    [/Economy/gi, "इकोनोमी"],
    [/B-Class/gi, "बी-क्लास"],
    [/Micron UV Stabilized Clear/gi, "माइक्रोन UV पारदर्शी फिल्म"],
    [/Micron Diffused Anti-Dust Film/gi, "माइक्रोन डिफ्युज्ड धुलो-नरोक्ने UV फिल्म"],
    [/Micron Economy UV Film/gi, "माइक्रोन इकोनोमी UV फिल्म"],
    [/GSM Seal Polymer/gi, "GSM सिल पोलिमर (सिलपोलिन)"],
    [/GSM Silpaulin/gi, "GSM सिलपोलिन टार्प"],
    [/Silpaulin/gi, "सिलपोलिन"],
    [/Seal Polymer/gi, "सिल पोलिमर"],
    [/UV Polymer/gi, "UV पोलिमर"],
    [/Insect Net/gi, "किरा छेक्ने जाली"],
    [/Shade Net/gi, "सेड नेट जाली"],
    [/Anti-Insect/gi, "किरा छेक्ने"],
    [/C-Profile/gi, "सी-प्रोफाइल"],
    [/Zigzag Spring Wire/gi, "जिगज्याग स्प्रिङ तार"],
    [/GI Pipe Clamps/gi, "जी.आई. पाइप क्ल्याम्प"],
    [/Nut-Bolts & Screws/gi, "नट-बोल्ट तथा स्क्रु"],
    [/UV Apron Sheet/gi, "UV एप्रोन सिट"],
    [/Foundation Cement Mix/gi, "जग सिमेन्ट मसला (M15)"],
    [/Sliding Entry Door Kit/gi, "स्लाइडिङ ढोका किट"],
    [/GI Valley Gutter Channel/gi, "जी.आई. भ्याली गटर च्यानल"],
    [/Mainline HDPE/gi, "मेनलाइन HDPE पाइप"],
    [/Sub-main PVC/gi, "सब-मेन PVC पाइप"],
    [/Drip Lateral/gi, "थोपा सिँचाइ ड्रिप पाइप"],
    [/Screen Filter/gi, "स्क्रिन फिल्टर"],
    [/Disc Filter/gi, "डिस्क फिल्टर"],
    [/Venturi Injector/gi, "भेन्चुरी अटो-मिक्सर इन्जेक्टर"],
    [/Control Valve/gi, "कन्ट्रोल भल्भ"],
    [/Grommet & Take-off/gi, "ग्रोमेट र टेक-अफ"],
    [/End Cap/gi, "एन्ड क्याप"],
    [/Water Tank \+ Pump/gi, "पानी ट्याङ्की र मोटर पम्प"],
    [/Temperature Sensor/gi, "तापक्रम सेन्सर"],
    [/Humidity Sensor/gi, "आर्द्रता सेन्सर"],
    [/Soil Moisture Sensor/gi, "माटोको चिस्यान सेन्सर"],
    [/Light \/ Lux Sensor/gi, "प्रकाश (लक्स) सेन्सर"],
    [/CO2 Sensor/gi, "CO2 सेन्सर"],
    [/Climate Controller Hub/gi, "क्लाइमेट कन्ट्रोलर हब"],
    [/Mesh/gi, "मेस"],
    [/micron/gi, "माइक्रोन"],
  ];
  for (const [re, target] of replacements) {
    out = out.replace(re, target);
  }
  return toDevanagariDigits(out);
}

const BOQ_LINE_TITLES_NE: Readonly<Record<string, string>> = {
  "struct-columns": "मुख्य ठाडा पिलर (भूमिगत जगसहित)",
  "struct-roof-arches": "छानोको आर्च हुप / ग्याबल र्‍याफ्टर",
  "struct-truss-ties": "टाइ बिम, किङ पोस्ट र छड्के टेको (ट्रस)",
  "struct-purlins": "लामो पर्लिन (डाँडा, गटर र बीचका पाइप)",
  "struct-endwall": "अगाडि-पछाडिको ग्याबल फ्रेमिङ (पोस्ट र गर्ट)",
  "struct-bracing": "हावा थेग्ने छड्के ब्रेसिङ",
  "struct-door-frame": "प्रवेश ढोकाको फ्रेम",
  "cov-polymer": "छानोको UV पोलिमर / सिलपोलिन फिल्म",
  "cov-mesh": "साइडवाल र ग्याबल किरा छेक्ने जाली",
  "cov-cprofile": "जी.आई. सी-प्रोफाइल (लकिङ च्यानल)",
  "cov-zigzag": "जिगज्याग स्प्रिङ तार (लकिङ वायर)",
  "cov-clamp": "जी.आई. पाइप क्ल्याम्प",
  "cov-bolts": "नट-बोल्ट, वासर र सेल्फ-ड्रिल स्क्रु",
  "cov-apron": "तल्लो UV एप्रोन सिट",
  "cov-foundation": "M15 मसला जग सिमेन्ट मिश्रण",
  "cov-door": "स्लाइडिङ प्रवेश ढोका किट",
  "cov-gutter": "जी.आई. भ्याली गटर च्यानल",
  "drip-mainline": "मेनलाइन HDPE पाइप",
  "drip-submain": "सब-मेन PVC पाइप",
  "drip-lateral": "१६ मि.मि. इनलाइन थोपा सिँचाइ पाइप",
  "drip-filter": "१२० मेस स्क्रिन / डिस्क फिल्टर",
  "drip-venturi": "भेन्चुरी अटो-मिक्सर फर्टिगेसन सेट",
  "drip-valve": "कन्ट्रोल भल्भ",
  "drip-grommet": "ग्रोमेट र टेक-अफ",
  "drip-endcap": "एन्ड क्याप",
  "drip-tank": "पानी ट्याङ्की र मोटर पम्प सेट",
};

export function translateBoqLineTitle(
  id: string,
  fallback: string,
  lang: AppLang
): string {
  if (lang === "en") return fallback;
  return BOQ_LINE_TITLES_NE[id] ?? translateCatalogItemName(fallback, lang);
}

const CHECK_TITLES_NE: Readonly<Record<string, string>> = {
  "CHK-01": "पिलरको स्लेन्डरनेस र अक्षीय + हावा बङ्गिने जाँच",
  "CHK-02": "छानोको आर्च / ग्याबल र्‍याफ्टरको बङ्गिने क्षमता",
  "CHK-03": "लामो पर्लिनको बङ्गिने र झुक्ने (डिफ्लेक्सन) जाँच",
  "CHK-04": "M15 मसला जगको माटो थाम्ने चाप (बेयरिङ)",
  "CHK-05": "हावाले उचाल्ने बल (अपलिफ्ट) र जग सुरक्षा गुणांक",
  "CHK-06": "भूकम्पीय आधार बल र पिलरको पार्श्व बङ्गिने जाँच",
  "CHK-07": "छानोको हिउँ र स्थिर भार बङ्गिने जाँच",
  "CHK-08": "इभ जोइन्ट बोल्ट सियर र वेल्ड क्षमता जाँच",
};

const CHECK_RECS_NE: Readonly<Record<string, string>> = {
  "CHK-01": "पिलरको मोटाइ बढाउनुहोस् (जस्तै ७६.१ मि.मि. OD), गटर उचाइ घटाउनुहोस् वा ब्रेसिङ थप्नुहोस्।",
  "CHK-02": "बाक्लो आर्च/र्‍याफ्टर पाइप (जस्तै ६०.३ मि.मि.) प्रयोग गर्नुहोस्, अतिरिक्त टेको थप्नुहोस् वा पिलर दूरी घटाउनुहोस्।",
  "CHK-03": "पर्लिन पाइप बढाउनुहोस् (जस्तै NCPVS २०८१ अनुसार ४८.३×२.० मि.मि.), अतिरिक्त पर्लिन लाइन थप्नुहोस् वा दूरी २.०–२.५ मि. राख्नुहोस्।",
  "CHK-04": "कङ्क्रिट जगको चौडाइ बढाउनुहोस् (०.४५×०.४५ मि. वा Ø४५ से.मि.) र साइटको माटो परीक्षण गर्नुहोस्।",
  "CHK-05": "जगको गहिराइ ≥ ०.७५–१.०० मि. राख्नुहोस्, Ø४५ से.मि. जग बनाउनुहोस् वा एङ्कर रड/डेडम्यान थप्नुहोस्।",
  "CHK-06": "दुवै दिशामा छड्के X-ब्रेसिङ थप्नुहोस्, पिलर सेक्सन बढाउनुहोस् र बेस एङ्कर जाँच गर्नुहोस्।",
  "CHK-07": "छानोको ढलान (>३०°) बढाउनुहोस्, आर्च पाइप बलियो बनाउनुहोस् वा हिउँ झार्ने व्यवस्था राख्नुहोस्।",
  "CHK-08": "बोल्ट साइज (M12/M16) वा बोल्ट संख्या बढाउनुहोस् र वेल्ड मोटाइ ४–५ मि.मि. बनाउनुहोस्।",
};

export function translateStructuralCheck(
  chk: StructuralCheckItem,
  lang: AppLang
): { title: string; recommendation?: string; statusLabel: string } {
  if (lang === "en") {
    return {
      title: chk.title,
      recommendation: chk.recommendation,
      statusLabel: chk.status === "PASS" ? "PRELIM PASS" : "REVIEW REQ.",
    };
  }
  const title = CHECK_TITLES_NE[chk.code] ?? chk.title;
  let recommendation: string | undefined;
  if (chk.recommendation) {
    if (chk.status === "PASS" && chk.code === "CHK-05") {
      recommendation =
        "नोट: अपलिफ्ट क्षमताको ५०% भन्दा बढी भाग अनुमानित माटोको घर्षणमा निर्भर छ; साइटमा पुलआउट जाँच वा डेडम्यान एङ्कर थप्नुहोस्।";
    } else {
      recommendation = CHECK_RECS_NE[chk.code] ?? chk.recommendation;
    }
  }
  return {
    title,
    recommendation,
    statusLabel: chk.status === "PASS" ? "प्रारम्भिक पास" : "जाँच आवश्यक",
  };
}

export function getLocalizedDisclaimers(
  defaults: string[],
  lang: AppLang
): string[] {
  if (lang === "en") return defaults;
  return [
    "प्रारम्भिक जाँच मात्र — यसले पूर्ण 3D विश्लेषण, विस्तृत वेल्ड/गसेट डिजाइन वा माटो परीक्षण (जिओटेक्निकल टेस्ट) लाई प्रतिस्थापन गर्दैन।",
    "NBC 105:2025 Annex C बाट स्थानीय तहको भूकम्पीय Z मान, NBC 104 अनुसार हावा गति (४७ वा ५५ मि./से.) र NBC 106 अनुसार हिउँ भार यकिन गरी निर्माणअघि नेपाल इन्जिनियरिङ परिषद् (NEC) दर्ता प्राप्त सिभिल/स्ट्रक्चरल इन्जिनियरको जाँच र छाप अनिवार्य छ।",
    "अनुमानित आधार: IS 1161 YSt-210 स्टिल (fy = २१० MPa), माटो बेयरिङ १०० kPa, ग्रेड ४.६ बोल्ट र साइट वेल्ड। साधारण टनेल जग (३०×६० से.मि.) र सरकारी NCPVS २०८१ (Ø४५ से.मि. × ७५–१०० से.मि. + ०.८–१.० मि. टप भेन्ट) फरक मापदण्ड हुन्।",
  ];
}

export const DEFAULT_BILL_REMARKS_EN =
  "50% advance with order confirmation, 40% upon material delivery at site, 10% after completion. Foundation pit excavation & M15 concrete included per CC-01 unless excluded in writing; electric power supply & site leveling by client. Verify Nepal IRD VAT applicability before issuing tax invoice.";

export const DEFAULT_BILL_REMARKS_NE =
  "अर्डर कन्फर्म हुँदा ५०% पेश्की, सामग्री साइटमा पुग्दा ४०% र काम सम्पन्न भएपछि १०% भुक्तानी। लिखित रूपमा हटाइएको बाहेक खाल्डो खन्ने र M15 मसला जग CC-01 अनुसार समावेश छ; बिजुली लाइन र जग्गा सम्याउने काम ग्राहकको हुनेछ। कर बीजक जारी गर्नुअघि भ्याट (VAT) लागू हुने नहुने यकिन गर्नुहोस्।";
