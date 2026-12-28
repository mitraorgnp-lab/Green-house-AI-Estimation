"use client";

import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowRight, Check, CircleHelp, Clock3, Droplets, Fan, Filter, Gauge, Leaf, Search, ShieldCheck, Sprout, Thermometer, Timer, Wind } from "lucide-react";

type Lang = "en" | "ne";
type Item = {
  id: string;
  category: "greenhouse" | "irrigation" | "automation" | "water";
  name: [string, string];
  summary: [string, string];
  details: [string[], string[]];
  image?: string;
  imageCredit?: string;
  imageCreditUrl?: string;
  icon: "film" | "net" | "drip" | "filter" | "fogger" | "sensor" | "pump";
};

const photo = {
  film: "https://images.unsplash.com/photo-1794645698982-d745155afb88?auto=format&fit=crop&fm=jpg&ixlib=rb-4.1.0&q=85&w=1400",
  net: "https://images.unsplash.com/photo-1767416171650-4bff1da861fe?auto=format&fit=crop&fm=jpg&ixlib=rb-4.1.0&q=85&w=1400",
  drip: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b8/Drip_irrigation_system_installed_in_a_garden_for_efficient_water_management_during_summer.jpg/1600px-Drip_irrigation_system_installed_in_a_garden_for_efficient_water_management_during_summer.jpg",
  filter: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d2/Fertigation.jpg/1600px-Fertigation.jpg",
  nursery: "https://images.unsplash.com/photo-1781371002846-cf105a5c678b?auto=format&fit=crop&fm=jpg&ixlib=rb-4.1.0&q=85&w=1400",
  fogger: "https://images.unsplash.com/photo-1793622325445-29c75b25248e?auto=format&fit=crop&fm=jpg&ixlib=rb-4.1.0&q=85&w=1400",
};

const items: Item[] = [
  { id:"film", category:"greenhouse", icon:"film", image:photo.film, name:["UV हरितगृह फिल्म","UV greenhouse film"], summary:["संरक्षित खेती संरचनाको छाना र छेउका लागि।","Covering film for protected crop structures."], details:[
    ["कहाँ प्रयोग हुन्छ: छाना वा छेउ ढाकेर प्रकाश भित्र आउन दिने र बालीलाई वर्षा तथा हावाबाट जोगाउन।","फाइदा: मौसमको असर घटाई खेतीको वातावरण मिलाउन सहयोग गर्छ।","सीमा: च्यातिन वा घामले बिग्रन सक्छ; हावापासको आवश्यकता हटाउँदैन।","छनोटअघि: माइक्रोन मोटाइ, UV उपचार, रोल चौडाइ, तहको प्रकार र बालीसँगको मिलान जाँच्नुहोस्।","टिकाउ अवधि: ग्रेड, घाम, मौसम, कसाइ, जडान र हेरचाहअनुसार फरक हुन्छ। ठ्याक्कै यही उत्पादनको उत्पादक वारेन्टी हेर्नुहोस्; मोटाइले मात्र टिक्ने वर्ष निश्चित गर्दैन।"],
    ["Use: greenhouse roof or sides, allowing light while sheltering crops from rain and wind.","Benefit: can help manage weather exposure and the growing environment.","Limit: may tear or age; it does not remove the need for ventilation.","Check: micron thickness, UV treatment, roll width, layer type and crop suitability.","Service life varies by grade, sunlight, weather, tension, installation and care. Check the maker’s written warranty for the exact item; thickness alone is not a years-long guarantee."]
  ]},
  { id:"shade", category:"greenhouse", icon:"net", image:photo.net, name:["छायाँ जाली","Shade net"], summary:["बाली वा बेर्नामा पर्ने सिधा घाम घटाउन।","For reducing direct sun on crops and seedlings."], details:[
    ["कहाँ प्रयोग हुन्छ: नर्सरी, बेर्ना र छायाँ चाहिने खेती क्षेत्रमा।","फाइदा: छायाँको तह छनोट गर्न मिल्छ र हावा चल्न दिन्छ।","सीमा: धेरै छायाँले बालीको वृद्धि घटाउन सक्छ; उपयुक्त तह बालीअनुसार फरक हुन्छ।","छनोटअघि: छायाँ प्रतिशत, चौडाइ, रङ, UV उपचार र जडान जाँच्नुहोस्।","टिकाउ अवधि: UV उपचार, मौसम, कसाइ र प्रयोगमा भर पर्छ; लिखित वारेन्टी सोध्नुहोस्।"],
    ["Use: nurseries, seedlings and crops that need some shade.","Benefit: configurable shade while allowing airflow.","Limit: excess shade can restrict growth; the right level depends on the crop.","Check: shade percentage, width, colour, UV treatment and installation.","Life depends on UV treatment, weather, tension and use; ask for the written warranty."]
  ]},
  { id:"insect", category:"greenhouse", icon:"net", image:photo.net, imageCredit:"You Le / Unsplash", imageCreditUrl:"https://unsplash.com/photos/young-plants-growing-under-protective-netting-VHdGXfS6uKg", name:["किरा छेक्ने जाली","Insect net"], summary:["हरितगृहका खुला भागमा लगाइने जाली।","Mesh barrier for suitable greenhouse openings."], details:[
    ["कहाँ प्रयोग हुन्छ: छानिएको प्रकारका किरालाई रोक्न मिल्ने खुला भागमा।","फाइदा: बाली संरक्षणका अरू उपायसँगै किरालाई भौतिक रूपमा छेक्न सक्छ।","सीमा: मसिनो जालीले हावापास घटाउन सक्छ; जालीले मात्र किरा-मुक्त बालीको ग्यारेन्टी गर्दैन।","छनोटअघि: जालीको प्वाल लक्षित किरा, बाली र हावापाससँग मिलाउनुहोस्।","UV उपचार, सामग्री, सिलाइको बल र लिखित वारेन्टी पुष्टि गर्नुहोस्।"],
    ["Use: suitable openings where selected insects need to be excluded.","Benefit: can support physical pest exclusion alongside other crop-care practices.","Limit: fine mesh can reduce airflow; netting alone cannot guarantee pest-free crops.","Check: mesh opening against target pest, crop and ventilation needs.","Confirm UV treatment, material, seam strength and written warranty."]
  ]},
  { id:"drip", category:"irrigation", icon:"drip", image:photo.drip, imageCredit:"Nenad Stojković · CC BY 2.0", imageCreditUrl:"https://commons.wikimedia.org/wiki/File:Drip_irrigation_system_installed_in_a_garden_for_efficient_water_management_during_summer.jpg", name:["थोपा पाइप र जोड्ने सामान","Drip line and fittings"], summary:["बालीको जरानजिक पानी पुर्‍याउने मिलाइएको पाइप प्रणाली।","A planned layout to deliver water close to crop roots."], details:[
    ["कहाँ प्रयोग हुन्छ: मुख्य पाइप, सहायक पाइप र थोपा पाइपमार्फत बालीसम्म पानी पुर्‍याउन।","फाइदा: लक्षित ठाउँमा सिँचाइ र नियमित तालिका मिलाउन सजिलो हुन्छ।","सीमा: थोपा प्वाल थुनिन सक्छ; ढलान, दबाब र पानीको गुणस्तरले पानी बराबर पुग्ने कुरामा असर गर्छ।","छनोटअघि: प्वालको दूरी/बहाव, पाइप व्यास, दबाब, ढलान र फिल्टर मिलाउनुहोस्।","सामग्रीको ग्रेड, घाममा रहने अवस्था, भण्डारण र फेर्न मिल्ने भागबारे सोध्नुहोस्।"],
    ["Use: deliver water through mainlines, sub-mains and laterals to the crop.","Benefit: makes targeted watering and repeatable schedules easier to manage.","Limit: emitters can clog; slope, pressure and water quality affect uniformity.","Check: emitter spacing/flow, line diameter, pressure, slope and filter compatibility.","Ask about material grade, UV exposure, storage and replacement parts."]
  ]},
  { id:"filter", category:"irrigation", icon:"filter", image:photo.filter, imageCredit:"Suresh Ezhuvanthala · CC BY-SA 4.0", imageCreditUrl:"https://commons.wikimedia.org/wiki/File:Fertigation.jpg", name:["सिँचाइ फिल्टर र फर्टिगेसन","Irrigation filter and fertigation"], summary:["पानी सफा गर्ने र घुलनशील पोषण पुर्‍याउने विकल्प।","Filtration and nutrient-delivery options for irrigation."], details:[
    ["कहाँ प्रयोग हुन्छ: थोपा प्रणालीमा कण घटाउन र मिल्ने सेटअपमा पानीसँग पोषण दिन।","फाइदा: ठीक आकार र सफाइ हुँदा थोपा पाइप चलाउन सहयोग गर्छ।","सीमा: फिल्टरले पानीका सबै समस्या हटाउँदैन; नियमित सफाइ र सही मात्रा चाहिन्छ।","छनोटअघि: पानीको स्रोत, फिल्टरको प्रकार/माप, बहाव र पोषण मिसाउने विधि जाँच्नुहोस्।","फिल्टर जाली, डिस्क, सिल र मर्मतका भाग फेर्न मिल्छन् कि सोध्नुहोस्।"],
    ["Use: reduce particles in drip systems and deliver soluble nutrients in compatible setups.","Benefit: correctly sized and cleaned filters support drip operation.","Limit: filtration does not fix every water issue; cleaning and correct dosing matter.","Check: water source, filter type/rating, flow and nutrient-mixing method.","Ask which screens, discs, seals and service parts can be replaced."]
  ]},
  { id:"fogger", category:"irrigation", icon:"fogger", image:photo.fogger, name:["स्प्रिंकलर र फगर","Sprinkler and fogger"], summary:["मिल्ने बाली र संरचनाका लागि सिँचाइ वा मसिनो छिटा।","Watering or fine-mist options for suitable crops and structures."], details:[
    ["कहाँ प्रयोग हुन्छ: बालीमा पानी दिन, नर्सरीमा बेर्ना हुर्काउन वा चिस्यान मिलाउन।","फाइदा: मिलेको दबाब र पानीमा तोकिएको क्षेत्रमा छर्कन सकिन्छ।","सीमा: धेरै चिस्यानले रोगको जोखिम बढाउन सक्छ; हावा र नोजलले छर्काइ बदल्छ।","छनोटअघि: नोजल बहाव, दबाब, दूरी, फिल्टर र हावापासको योजना जाँच्नुहोस्।","नोजल/सिल फेर्न मिल्ने अवस्था र चल्ने दबाबको सीमा पुष्टि गर्नुहोस्।"],
    ["Use: crop watering, nursery propagation or humidity management.","Benefit: can cover a planned area when pressure and water quality suit.","Limit: excess moisture may raise disease risk; wind and nozzles affect coverage.","Check: nozzle flow, pressure, spacing, filtration and ventilation plan.","Confirm replaceable nozzles/seals and the operating-pressure range."]
  ]},
  { id:"automation", category:"automation", icon:"sensor", name:["टाइमर, सेन्सर र नियन्त्रक","Timer, sensors and controller"], summary:["समय तालिका वा मापनको आधारमा सिँचाइ मिलाउने प्रविधि।","Technology for scheduled or sensor-guided irrigation."], details:[
    ["कहाँ प्रयोग हुन्छ: टाइमरले तालिका चलाउँछ; सेन्सरले माटो वा हावाको मापन दिन सक्छ।","फाइदा: बारम्बार हातैले खोल्ने-बन्द गर्ने काम घटाउन र समय हेर्न सहयोग गर्छ।","सीमा: सही जडान, विद्युत् योजना, सेन्सर राख्ने ठाउँ र हातैले चलाउने विकल्प चाहिन्छ।","छनोटअघि: विद्युत्, सेन्सर प्रकार, पम्प/भल्भ मिलान, स्थानीय मर्मत र ब्याकअप जाँच्नुहोस्।","मौसमबाट सुरक्षा, मिलाउने विधि, लिखित वारेन्टी र सेवा उपलब्धता सोध्नुहोस्।"],
    ["Use: a timer follows a schedule; sensors can provide soil or air readings.","Benefit: can reduce repetitive switching and make irrigation timing easier to monitor.","Limit: needs correct setup, power planning, sensor placement and manual fallback.","Check: power, sensor type, pump/valve compatibility, local service and backup mode.","Ask for weather protection, calibration, written warranty and service availability."]
  ]},
  { id:"water", category:"water", icon:"pump", image:photo.nursery, name:["पम्प, ट्याङ्की र पाइप फिटिङ","Pump, tank and water fittings"], summary:["पानी भण्डारण र पुर्‍याउने सामानको मिलेको प्रणाली।","A coordinated system for storing and delivering water."], details:[
    ["कहाँ प्रयोग हुन्छ: पानीको स्रोत, ट्याङ्की, पम्प र पाइपलाई जोडेर आवश्यक पानी पुर्‍याउन।","फाइदा: सिँचाइका लागि पानीको उपलब्धता र आपूर्ति व्यवस्थित गर्न सहयोग गर्छ।","सीमा: गलत आकारले दबाब कम, ऊर्जा खर्च बढी वा पानी अपर्याप्त हुन सक्छ।","छनोटअघि: स्रोत, उचाइ, बहाव, कुल दबाब, विद्युत् र पाइपको बाटो जाँच्नुहोस्।","छानिएको मोडेलको क्षमता, पार्टपुर्जा र मर्मत सर्त पुष्टि गर्नुहोस्।"],
    ["Use: combine a source, tank, pump and pipes to provide irrigation water.","Benefit: helps organize water storage and delivery.","Limit: wrong sizing can cause low pressure, excess energy use or inadequate supply.","Check: source yield, elevation, flow, total head, power and pipe layout.","Confirm the exact model’s duty, spare parts and service terms."]
  ]}
];

const categories: Record<Lang, [string, string][]> = {
  ne: [["all","सबै सामग्री"],["greenhouse","हरितगृह"],["irrigation","सिँचाइ"],["automation","स्वचालन"],["water","पानी प्रणाली"]],
  en: [["all","All materials"],["greenhouse","Greenhouse"],["irrigation","Irrigation"],["automation","Automation"],["water","Water systems"]]
};
const iconMap = { film: Leaf, net: Wind, drip: Droplets, filter: Filter, fogger: Fan, sensor: Gauge, pump: Droplets };

export function FarmerLearningHub({ lang }: { lang: Lang }) {
  const n = lang === "ne" ? 0 : 1;
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const visible = useMemo(() => items.filter((item) =>
    (category === "all" || item.category === category) &&
    (item.name[n] + " " + item.summary[n] + " " + item.details[n].join(" ")).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
  ), [category, n, query]);

  const text = n === 0 ? {
    benefitsEyebrow:"किसानलाई के फाइदा?", benefitsTitle:"ठाउँ, बाली र मौसम सुहाउँदो खेती प्रणाली।",
    benefitsIntro:"हरितगृह र सिँचाइले खेतीको वातावरण मिलाउन सहयोग गर्छन्। सही छनोट खेत, पानी र बाली हेरेर गर्नुपर्छ।",
    benefits:[["मौसमबाट सुरक्षा","वर्षा, हावा वा चर्को घामको असर घटाउन मिल्ने संरचना छान्न सकिन्छ।"],["सिजनको योजना","बाली, उचाइ र तापक्रमअनुसार खेतीको समय र संरचना मिलाउन सहयोग गर्छ।"],["पानीको लक्षित प्रयोग","थोपा सिँचाइले बालीको जरातिर पानी पुर्‍याउने योजना बनाउन मद्दत गर्छ।"],["बालीको हेरचाह","जाली, हावापास र निरीक्षणलाई एउटै खेती योजनामा जोड्न सकिन्छ।"]],
    noteEyebrow:"किसानका लागि सन्देश", noteTitle:"पहिले खेत बुझौँ, त्यसपछि सामग्री छानौँ।",
    noteBody:"जमिनको ढलान, पानी कहाँबाट आउँछ, वर्षामा कहाँ बग्छ र खेतसम्म सामान कसरी पुर्‍याउने भन्ने कुरा पहिला हेर्नुहोस्।",
    noteCta:"खेतको योजना छलफल गर्नुहोस्",
    autoEyebrow:"स्मार्ट खेती, सरल भाषामा", autoTitle:"टाइमरदेखि सेन्सरमा आधारित सिँचाइसम्म।",
    autoIntro:"स्वचालन सानो तालिकाबाट सुरु भएर सेन्सर, नियन्त्रक, पम्प र भल्भसम्म जान सक्छ। प्रणाली किसानले चलाउन सक्ने हुनुपर्छ।",
    autoSteps:[["समय तालिका","टाइमरले तय गरिएको समयमा सिँचाइ चलाउँछ।"],["सेन्सरको मापन","माटोको चिस्यान वा हावाको अवस्था पढ्न सकिन्छ।"],["नियन्त्रक र भल्भ","सेटअपअनुसार पम्प वा भल्भ चलाउन सकिन्छ।"]],
    autoTip:"सेन्सर भए पनि खेतको अवस्था हेर्नुहोस्। विद्युत् वा जडान बन्द हुँदा हातैले चलाउने विकल्प राख्नुहोस्।",
    shopEyebrow:"कृषि सामग्री पसल र अध्ययन", shopTitle:"सामग्री हेर्नुहोस्, बुझेर छनोट गर्नुहोस्।",
    shopIntro:"फिल्म, जाली, सिँचाइ र स्वचालन सामग्रीका उपयोग, फाइदा र छनोट गर्दा जाँच्नुपर्ने कुरा पढ्नुहोस्। मूल्य वा मौज्दात सोधपुछपछि पुष्टि हुन्छ।",
    search:"सामग्री खोज्नुहोस्", placeholder:"जस्तै: फिल्म, फिल्टर, सेन्सर",
    price:"मूल्य र मौज्दात सोधपुछपछि पुष्टि हुन्छ", more:"विवरण हेर्नुहोस्", less:"विवरण बन्द गर्नुहोस्", ask:"मूल्य र उपलब्धता सोध्नुहोस्",
    empty:"मिल्दो सामग्री भेटिएन। अर्को शब्द खोज्नुहोस्।",
    knowledgeEyebrow:"खेतका लागि ज्ञान", knowledgeTitle:"छनोटअघि यी कुरा बुझ्नुहोस्।",
    knowledge:[["फिल्म कति टिक्छ?","माइक्रोन मात्र हेरेर टिक्ने वर्ष तोकिँदैन। UV उपचार, मौसम, कसाइ, जडान र हेरचाहसँगै उत्पादकको लिखित वारेन्टी हेर्नुहोस्।"],["हरितगृहमा हावापास","छाना वा जाली छान्दा हावा बाहिरिने बाटो पनि योजना गर्नुहोस्। धेरै गर्मी वा चिस्यानले बालीमा असर गर्न सक्छ।"],["ड्रिप पाइप र फिल्टर","पानीको स्रोतमा कण भए फिल्टर सफाइ महत्त्वपूर्ण हुन्छ। थोपा पाइपको दूरी र बहाव बालीसँग मिलाउनुहोस्।"],["पहाडी खेतको निकास","ढलान, वर्षाको बहाव, पानीको स्रोत र बाटो हेरेर मात्रै स्थान टुंगो लगाउनुहोस्।"]],
    general:"यी सामग्री सामान्य अध्ययनका लागि हुन्। अन्तिम छनोट बाली, ठाउँ र उत्पादकको वास्तविक विवरण हेरेर गर्नुहोस्।"
  } : {
    benefitsEyebrow:"WHY PROTECTED GROWING?", benefitsTitle:"A growing system shaped around your crop and place.",
    benefitsIntro:"Greenhouses and irrigation help manage growing conditions. The right choice depends on the farm, water source and crop.",
    benefits:[["Weather shelter","Choose a structure that can help reduce exposure to rain, wind or strong sun."],["Season planning","Match the growing window and structure to crop, elevation and temperature."],["Targeted watering","Drip irrigation helps plan water delivery close to the crop root zone."],["Crop care together","Bring netting, ventilation and inspection into one growing plan."]],
    noteEyebrow:"A NOTE FOR FARMERS", noteTitle:"Read the field before choosing materials.",
    noteBody:"Check the slope, where water comes from, where rain drains and how materials can reach the farm.",
    noteCta:"Discuss your farm plan",
    autoEyebrow:"SMART FARMING, MADE CLEAR", autoTitle:"From a simple timer to sensor-guided irrigation.",
    autoIntro:"Automation can start with a schedule and include sensors, a controller, pump and valves. It should fit the farm and be practical to operate.",
    autoSteps:[["Schedule","A timer starts irrigation at set times."],["Sensor reading","Measure soil moisture or greenhouse air conditions."],["Controller and valve","The setup can operate a pump or valve from its configured rules."]],
    autoTip:"Keep checking the field even with sensors. Plan a manual fallback for power or connection interruptions.",
    shopEyebrow:"AGRICULTURE SHOP AND LEARNING", shopTitle:"Explore materials and choose with confidence.",
    shopIntro:"Learn what greenhouse, irrigation and automation materials do, their benefits and what to check. Ask us to confirm current prices and availability.",
    search:"Search materials", placeholder:"Try film, filter or sensor",
    price:"Price and stock confirmed on inquiry", more:"Read product guide", less:"Close guide", ask:"Ask for price and availability",
    empty:"No matching materials. Try a different search.",
    knowledgeEyebrow:"FIELD KNOWLEDGE", knowledgeTitle:"Useful checks before you choose.",
    knowledge:[["How long does film last?","Micron thickness alone cannot promise a number of years. Check UV treatment, weather, tension, installation, care and the maker’s written warranty."],["Greenhouse ventilation","Plan an air path when choosing a roof covering or net. Excess heat or humidity can affect crops."],["Drip lines and filters","If source water carries particles, filter cleaning matters. Match emitter spacing and flow to the crop."],["Drainage on hillside farms","Check slope, rain runoff, water source and access before fixing the site."]],
    general:"These notes are for general learning. Confirm the final choice against the crop, site and actual manufacturer specifications."
  };

  const icon = (key: Item["icon"]) => iconMap[key];
  const askLink = (name: string) => {
    const message = n === 0 ? "नमस्कार, " + name + " को मूल्य र उपलब्धता जान्न चाहन्छु।" : "Hello, I would like to ask about the price and availability of " + name + ".";
    return "https://wa.me/9779851147521?text=" + encodeURIComponent(message);
  };

  return <div className={n === 0 ? "farmer-hub aagami-ne" : "farmer-hub"}>
    <section id="benefits" className="public-reveal bg-[#f1f0e5] px-5 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-8 lg:grid-cols-[.9fr_1.1fr] lg:items-end">
          <div><p className="aagami-kicker text-xs font-bold uppercase tracking-[.2em] text-[#be613d]">{text.benefitsEyebrow}</p><h2 className="mt-4 max-w-2xl text-4xl font-semibold leading-tight tracking-[-.04em] sm:text-5xl">{text.benefitsTitle}</h2></div>
          <p className="max-w-2xl text-base leading-8 text-[#617061]">{text.benefitsIntro}</p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{text.benefits.map(([title, body], i) => <article key={title} className="public-reveal rounded-[24px] border border-[#173b2b]/10 bg-[#fbfaf5] p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#dce9c7] text-[#28583c]">{i === 0 ? <ShieldCheck/> : i === 1 ? <Sprout/> : i === 2 ? <Droplets/> : <Leaf/>}</span><h3 className="mt-6 text-lg font-semibold">{title}</h3><p className="mt-2 text-sm leading-7 text-[#687569]">{body}</p></article>)}</div>
      </div>
    </section>

    <section className="public-reveal px-5 py-16 sm:py-20">
      <div className="mx-auto grid max-w-7xl overflow-hidden rounded-[32px] bg-[#dce9c7] md:grid-cols-[.9fr_1.1fr]">
        <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-14"><p className="aagami-kicker text-xs font-bold uppercase tracking-[.2em] text-[#a64f31]">{text.noteEyebrow}</p><h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.035em] sm:text-4xl">{text.noteTitle}</h2><p className="mt-4 max-w-xl text-sm leading-7 text-[#536b55]">{text.noteBody}</p><a href="#contact" className="mt-7 inline-flex w-fit items-center gap-2 rounded-full bg-[#1b4b32] px-5 py-3 text-sm font-semibold text-white">{text.noteCta}<ArrowRight size={16}/></a></div>
        <div className="relative min-h-[250px] overflow-hidden"><img src={photo.fogger} alt={n === 0 ? "हरितगृहभित्र बढ्दै गरेका तरकारी" : "Vegetables growing inside a plastic greenhouse"} className="absolute inset-0 h-full w-full object-cover" loading="lazy"/><div className="absolute inset-0 bg-gradient-to-r from-[#183f2d]/5 via-transparent to-[#183f2d]/25"/><a href="https://unsplash.com/photos/greenhouse-with-rows-of-vegetable-plants-nBfNk71Nkg4" target="_blank" rel="noreferrer" className="absolute bottom-3 right-4 rounded-full bg-[#102b1e]/75 px-3 py-1.5 text-[10px] text-white">{n === 0 ? "ग्रीनहाउस फोटो · Love Kellerman Taylor / Unsplash" : "Greenhouse photo · Love Kellerman Taylor / Unsplash"}</a></div>
      </div>
    </section>

    <section id="automation" className="public-reveal overflow-hidden bg-[#163f2d] px-5 py-20 text-white sm:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-8 lg:grid-cols-[.85fr_1.15fr] lg:items-end"><div><p className="aagami-kicker text-xs font-bold uppercase tracking-[.2em] text-[#d3e6b3]">{text.autoEyebrow}</p><h2 className="mt-4 max-w-xl text-4xl font-semibold leading-tight tracking-[-.04em] sm:text-5xl">{text.autoTitle}</h2></div><p className="max-w-2xl text-base leading-8 text-white/70">{text.autoIntro}</p></div>
        <div className="relative mt-12 grid gap-4 md:grid-cols-3"><div className="automation-flow-line absolute left-[14%] right-[14%] top-10 hidden h-px bg-[#c6e6a3]/30 md:block"/>
          {text.autoSteps.map(([title, body], i) => <article key={title} className="public-reveal relative rounded-[25px] border border-white/10 bg-[#204a34] p-6 sm:p-7"><span className="relative z-10 grid h-14 w-14 place-items-center rounded-2xl border border-[#c6e6a3]/25 bg-[#163f2d] text-[#d3e6b3]">{i === 0 ? <Timer/> : i === 1 ? <Thermometer/> : <Gauge/>}</span><p className="mt-7 text-[11px] font-bold uppercase tracking-[.16em] text-[#c6e6a3]">0{i+1}</p><h3 className="mt-2 text-xl font-semibold">{title}</h3><p className="mt-3 text-sm leading-7 text-white/65">{body}</p>{i < 2 && <ArrowDownRight className="absolute right-6 top-7 text-[#c6e6a3]/65 md:hidden" size={18}/>}</article>)}
        </div>
        <p className="mt-5 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-sm leading-7 text-white/75"><CircleHelp size={17} className="mr-2 inline text-[#c6e6a3]"/>{text.autoTip}</p>
      </div>
    </section>

    <section id="products" className="public-reveal bg-[#faf9f4] px-5 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-8 lg:grid-cols-[1fr_.8fr] lg:items-end"><div><p className="aagami-kicker text-xs font-bold uppercase tracking-[.2em] text-[#be613d]">{text.shopEyebrow}</p><h2 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight tracking-[-.04em] sm:text-5xl">{text.shopTitle}</h2></div><p className="max-w-2xl text-sm leading-7 text-[#617061]">{text.shopIntro}</p></div>
        <div className="mt-9 flex flex-col gap-4"><label className="relative block max-w-xl"><span className="sr-only">{text.search}</span><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6c7b6b]" size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={text.placeholder} className="w-full rounded-2xl border border-[#173b2b]/15 bg-white py-4 pl-12 pr-4 text-sm outline-none transition focus:border-[#477a50] focus:ring-4 focus:ring-[#477a50]/10"/></label>
          <div className="flex gap-2 overflow-x-auto pb-2" aria-label={text.search}>{categories[lang].map(([id,label])=><button key={id} type="button" onClick={()=>setCategory(id)} className={"shrink-0 rounded-full border px-4 py-2.5 text-xs font-semibold transition "+(category===id?"border-[#1b4b32] bg-[#1b4b32] text-white":"border-[#173b2b]/15 bg-white text-[#4c6653] hover:border-[#1b4b32]/40")}>{label}</button>)}</div>
        </div>
        <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{visible.map((item,i)=>{const Icon=icon(item.icon);const opened=openId===item.id;return <article key={item.id} className="public-reveal group flex flex-col overflow-hidden rounded-[25px] border border-[#173b2b]/10 bg-white shadow-[0_10px_30px_rgba(20,50,30,.04)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_45px_rgba(20,50,30,.12)]" style={{animationDelay:i*55+"ms"}}>
          <div className="relative h-48 overflow-hidden bg-[#e9eddf]">{item.image?<img src={item.image} alt={item.name[n]} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy"/>:<div className="grid h-full place-items-center bg-[radial-gradient(circle_at_30%_25%,#dce9c7,transparent_35%),linear-gradient(135deg,#173f2d,#28583c)]"><div className="rounded-[28px] border border-white/20 bg-white/10 p-8 text-[#dce9c7] shadow-2xl"><Icon size={52} strokeWidth={1.4}/></div><span className="absolute bottom-4 left-4 text-[10px] font-bold uppercase tracking-[.16em] text-white/75">{n===0?"खेतका लागि प्रविधि":"Technology for the field"}</span></div>}{item.imageCredit&&item.imageCreditUrl&&<a href={item.imageCreditUrl} target="_blank" rel="noreferrer" className="absolute bottom-3 right-3 rounded-full bg-[#102b1e]/75 px-2.5 py-1.5 text-[9px] font-medium text-white">{n===0?"फोटो: ":"Photo: "}{item.imageCredit}</a>}<span className="absolute left-4 top-4 grid h-10 w-10 place-items-center rounded-xl bg-[#fffdf5]/95 text-[#214d34] shadow-sm"><Icon size={18}/></span></div>
          <div className="flex flex-1 flex-col p-5"><h3 className="text-lg font-semibold leading-snug text-[#173b2b]">{item.name[n]}</h3><p className="mt-2 min-h-[52px] text-sm leading-6 text-[#748073]">{item.summary[n]}</p><p className="mt-4 flex items-center gap-2 text-[11px] font-semibold text-[#607763]"><Clock3 size={14}/>{text.price}</p><div className="mt-auto flex items-center justify-between gap-2 pt-5"><button type="button" onClick={()=>setOpenId(opened?null:item.id)} aria-expanded={opened} className="inline-flex items-center gap-2 rounded-full border border-[#173b2b]/15 px-4 py-2.5 text-xs font-bold text-[#28583c] transition hover:bg-[#f1f0e5]">{opened?text.less:text.more}<ArrowRight size={14}/></button><a href={askLink(item.name[n])} target="_blank" rel="noreferrer" aria-label={text.ask+" "+item.name[n]} className="grid h-10 w-10 place-items-center rounded-full bg-[#d9754b] text-white transition hover:scale-105 hover:bg-[#b95735]"><ArrowRight size={17}/></a></div></div>
          {opened&&<div className="border-t border-[#173b2b]/10 bg-[#f7f6ef] p-5">{item.details[n].map((line,j)=>{const parts=line.split(":");return <div key={j} className="mb-4 last:mb-0"><p className="text-xs leading-6 text-[#637164]"><strong className="text-[#28583c]">{parts[0]}:</strong>{parts.slice(1).join(":")}</p></div>})}<a href={askLink(item.name[n])} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-[#a64f31]">{text.ask}<ArrowRight size={14}/></a></div>}</article>})}</div>
        {visible.length===0&&<p className="mt-8 rounded-2xl bg-[#f1f0e5] p-6 text-sm text-[#617061]">{text.empty}</p>}
        <p className="mt-5 text-xs leading-6 text-[#737d70]">{n===0?"मूल्य, मौज्दात र उत्पादनअनुसारको वारेन्टी हाल सोधपुछपछि पुष्टि गरिन्छ।":"Current price, stock and item-specific warranty are confirmed on inquiry."}</p>
      </div>
    </section>

    <section id="learn" className="public-reveal bg-[#eeeadd] px-5 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="aagami-kicker text-xs font-bold uppercase tracking-[.2em] text-[#be613d]">{text.knowledgeEyebrow}</p><h2 className="mt-4 max-w-2xl text-4xl font-semibold leading-tight tracking-[-.04em] sm:text-5xl">{text.knowledgeTitle}</h2></div><a href="#products" className="inline-flex w-fit items-center gap-2 text-sm font-bold text-[#28583c]">{n===0?"उत्पादनका विवरण हेर्नुहोस्":"Explore the product guides"}<ArrowRight size={16}/></a></div>
        <div className="mt-10 grid gap-4 md:grid-cols-2">{text.knowledge.map(([title,body],i)=><article key={title} className="public-reveal rounded-[25px] border border-[#173b2b]/10 bg-[#faf9f4] p-6 sm:p-7"><div className="flex items-start justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#be613d]">{n===0?"किसान ज्ञान":"FIELD NOTE"} · 0{i+1}</p><h3 className="mt-3 text-xl font-semibold">{title}</h3></div><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#dce9c7] text-[#28583c]">{i===0?<Leaf size={18}/>:i===1?<Wind size={18}/>:i===2?<Droplets size={18}/>:<ShieldCheck size={18}/>}</span></div><p className="mt-4 text-sm leading-7 text-[#687569]">{body}</p></article>)}</div>
        <p className="mt-8 rounded-2xl border border-[#173b2b]/10 bg-white/70 p-5 text-xs leading-6 text-[#6e786c]">{text.general}</p>
      </div>
    </section>
  </div>;
}
