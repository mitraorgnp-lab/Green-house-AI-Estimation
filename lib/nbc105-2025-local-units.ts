/**
 * Official NBC 105:2025 Annex C — Seismic Zoning Factor (Z / PGA) for
 * all 753 local government units across all 77 districts of Nepal.
 *
 * Source: Nepal National Building Code NBC 105:2025, Annex C
 * (Seismic Zoning Factor for Cities / Municipalities, SN 1–753).
 * District names are normalized to match NEPAL_DISTRICTS in lib/nepal-format.ts.
 */

export interface Nbc105LocalUnit {
  district: string;
  localUnit: string;
  z: number;
}

export interface Nbc105SeismicLookupResult {
  z: number;
  district: string;
  matchedUnit: string | null;
  source: "exact_local_unit" | "district_max_conservative" | "fallback_default";
  districtMinZ: number;
  districtMaxZ: number;
}

export const NBC105_2025_BY_DISTRICT: Readonly<
  Record<string, readonly (readonly [string, number])[]>
> = {
  "Achham": [
    ["Bannigadhi Jayagadh Gaunpalika", 0.35],
    ["Chaurpati Gaunpalika", 0.35],
    ["Dhakari Gaunpalika", 0.35],
    ["Kamalbazar Nagarpalika", 0.35],
    ["Mangalsen Nagarpalika", 0.35],
    ["Mellekh Gaunpalika", 0.35],
    ["Panchadewal Binayak Nagarpalika", 0.35],
    ["Ramaroshan Gaunpalika", 0.35],
    ["Sanphebagar Nagarpalika", 0.35],
    ["Turmakhad Gaunpalika", 0.35],
  ],
  "Arghakhanchi": [
    ["Bhumekasthan Nagarpalika", 0.35],
    ["Chhatradev Gaunpalika", 0.35],
    ["Malarani Gaunpalika", 0.35],
    ["Panini Gaunpalika", 0.35],
    ["Sandhikharka Nagarpalika", 0.35],
    ["Sitganga Nagarpalika", 0.40],
  ],
  "Baglung": [
    ["Badigad Gaunpalika", 0.35],
    ["Baglung Nagarpalika", 0.35],
    ["Bareng Gaunpalika", 0.35],
    ["Dhorpatan Nagarpalika", 0.35],
    ["Galkot Nagarpalika", 0.35],
    ["Jaimuni Nagarpalika", 0.35],
    ["Kanthekhola Gaunpalika", 0.35],
    ["Nisikhola Gaunpalika", 0.35],
    ["Taman Khola Gaunpalika", 0.30],
    ["Tara Khola Gaunpalika", 0.35],
  ],
  "Baitadi": [
    ["Dasharathchanda Nagarpalika", 0.35],
    ["Dilasaini Gaunpalika", 0.35],
    ["Dogadakedar Gaunpalika", 0.35],
    ["Melauli Nagarpalika", 0.35],
    ["Pancheshwar Gaunpalika", 0.35],
    ["Patan Nagarpalika", 0.35],
    ["Purchaudi Nagarpalika", 0.35],
    ["Shivanath Gaunpalika", 0.35],
    ["Sigas Gaunpalika", 0.35],
    ["Surnaya Gaunpalika", 0.35],
  ],
  "Bajhang": [
    ["Bithadchir Gaunpalika", 0.35],
    ["Bungal Nagarpalika", 0.35],
    ["Chabispathivera Gaunpalika", 0.35],
    ["Durgathali Gaunpalika", 0.35],
    ["JayaPrithivi Nagarpalika", 0.35],
    ["Kanda Gaunpalika", 0.30],
    ["Kedarseu Gaunpalika", 0.35],
    ["Khaptadchhanna Gaunpalika", 0.35],
    ["Masta Gaunpalika", 0.35],
    ["Surma Gaunpalika", 0.35],
    ["Talkot Gaunpalika", 0.30],
    ["Thalara Gaunpalika", 0.35],
  ],
  "Bajura": [
    ["Badimalika Nagarpalika", 0.35],
    ["Budhiganga Nagarpalika", 0.35],
    ["Budhinanda Nagarpalika", 0.30],
    ["Chhededaha Gaunpalika", 0.35],
    ["Gaumul Gaunpalika", 0.35],
    ["Himali Gaunpalika", 0.30],
    ["Pandav Gupha Gaunpalika", 0.35],
    ["Swami Kartik Gaunpalika", 0.30],
    ["Tribeni Nagarpalika", 0.35],
  ],
  "Banke": [
    ["Baijanath Gaunpalika", 0.40],
    ["Duduwa Gaunpalika", 0.40],
    ["Janki Gaunpalika", 0.40],
    ["Khajura Gaunpalika", 0.35],
    ["Kohalpur Nagarpalika", 0.40],
    ["Narainapur Gaunpalika", 0.40],
    ["Nepalgunj Upamahanagarpalika", 0.40],
    ["Rapti Sonari Gaunpalika", 0.40],
  ],
  "Bara": [
    ["Adarshkotwal Gaunpalika", 0.35],
    ["Baragadhi Gaunpalika", 0.35],
    ["Bishrampur Gaunpalika", 0.35],
    ["Devtal Gaunpalika", 0.35],
    ["Jitpur Simara Upamahanagarpalika", 0.35],
    ["Kalaiya Upamahanagarpalika", 0.35],
    ["Karaiyamai Gaunpalika", 0.35],
    ["Kolhabi Nagarpalika", 0.35],
    ["Mahagadhimai Nagarpalika", 0.35],
    ["Nijgadh Nagarpalika", 0.35],
    ["Pacharauta Nagarpalika", 0.30],
    ["Parwanipur Gaunpalika", 0.35],
    ["Pheta Gaunpalika", 0.35],
    ["Prasauni Gaunpalika", 0.35],
    ["Simraungadh Nagarpalika", 0.30],
    ["Suwarna Gaunpalika", 0.35],
  ],
  "Bardiya": [
    ["Badhaiyatal Gaunpalika", 0.35],
    ["Bansagadhi Nagarpalika", 0.40],
    ["Barbardiya Nagarpalika", 0.35],
    ["Geruwa Gaunpalika", 0.35],
    ["Gulariya Nagarpalika", 0.40],
    ["Madhuwan Nagarpalika", 0.35],
    ["Rajapur Nagarpalika", 0.35],
    ["Thakurbaba Nagarpalika", 0.35],
  ],
  "Bhaktapur": [
    ["Bhaktapur Nagarpalika", 0.35],
    ["Changunarayan Nagarpalika", 0.35],
    ["Madhyapur Thimi Nagarpalika", 0.35],
    ["Suryabinayak Nagarpalika", 0.35],
  ],
  "Bhojpur": [
    ["Aamchowk Gaunpalika", 0.40],
    ["Arun Gaunpalika", 0.35],
    ["Bhojpur Nagarpalika", 0.35],
    ["Hatuwagadhi Gaunpalika", 0.40],
    ["Pauwadungma Gaunpalika", 0.35],
    ["Ramprasad Rai Gaunpalika", 0.35],
    ["Salpasilichho Gaunpalika", 0.35],
    ["Shadananda Nagarpalika", 0.35],
    ["Tyamkemaiyung Gaunpalika", 0.35],
  ],
  "Chitwan": [
    ["Bharatpur Mahanagarpalika", 0.40],
    ["Ichchhyakamana Gaunpalika", 0.35],
    ["Kalika Nagarpalika", 0.35],
    ["Khairahani Nagarpalika", 0.40],
    ["Madi Nagarpalika", 0.40],
    ["Rapti Nagarpalika", 0.35],
    ["Ratnanagar Nagarpalika", 0.40],
  ],
  "Dadeldhura": [
    ["Ajaymeru Gaunpalika", 0.35],
    ["Alital Gaunpalika", 0.35],
    ["Amargadhi Nagarpalika", 0.35],
    ["Bhageshwar Gaunpalika", 0.35],
    ["Ganayapdhura Gaunpalika", 0.35],
    ["Nawadurga Gaunpalika", 0.35],
    ["Parashuram Nagarpalika", 0.35],
  ],
  "Dailekh": [
    ["Aathabis Nagarpalika", 0.35],
    ["Bhagawatimai Gaunpalika", 0.35],
    ["Bhairabi Gaunpalika", 0.35],
    ["Chamunda Bindrasaini Nagarpalika", 0.35],
    ["Dullu Nagarpalika", 0.35],
    ["Dungeshwor Gaunpalika", 0.35],
    ["Gurans Gaunpalika", 0.35],
    ["Mahabu Gaunpalika", 0.35],
    ["Narayan Nagarpalika", 0.35],
    ["Naumule Gaunpalika", 0.35],
    ["Thantikandh Gaunpalika", 0.35],
  ],
  "Dang": [
    ["Babai Gaunpalika", 0.40],
    ["Banglachuli Gaunpalika", 0.40],
    ["Dangisharan Gaunpalika", 0.40],
    ["Gadhawa Gaunpalika", 0.40],
    ["Ghorahi Upamahanagarpalika", 0.40],
    ["Lamahi Nagarpalika", 0.40],
    ["Rajpur Gaunpalika", 0.40],
    ["Rapti Gaunpalika", 0.40],
    ["Shantinagar Gaunpalika", 0.40],
    ["Tulsipur Upamahanagarpalika", 0.40],
  ],
  "Darchula": [
    ["Apihimal Gaunpalika", 0.30],
    ["Byas Gaunpalika", 0.30],
    ["Dunhu Gaunpalika", 0.30],
    ["Lekam Gaunpalika", 0.35],
    ["Mahakali Nagarpalika", 0.35],
    ["Malikaarjun Gaunpalika", 0.35],
    ["Marma Gaunpalika", 0.35],
    ["Naugad Gaunpalika", 0.35],
    ["Shailyashikhar Nagarpalika", 0.35],
  ],
  "Dhading": [
    ["Benighat Rorang Gaunpalika", 0.35],
    ["Dhunibesi Nagarpalika", 0.35],
    ["Gajuri Gaunpalika", 0.35],
    ["Galchi Gaunpalika", 0.35],
    ["Gangajamuna Gaunpalika", 0.30],
    ["Jwalamukhi Gaunpalika", 0.35],
    ["Khaniyabash Gaunpalika", 0.30],
    ["Netrawati Dabjong Gaunpalika", 0.35],
    ["Nilakantha Nagarpalika", 0.35],
    ["Rubi Valley Gaunpalika", 0.30],
    ["Siddhalek Gaunpalika", 0.35],
    ["Thakre Gaunpalika", 0.35],
    ["Tripura Sundari Gaunpalika", 0.35],
  ],
  "Dhankuta": [
    ["Chaubise Gaunpalika", 0.35],
    ["Chhathar Jorpati Gaunpalika", 0.35],
    ["Dhankuta Nagarpalika", 0.40],
    ["Mahalaxmi Nagarpalika", 0.35],
    ["Pakhribas Nagarpalika", 0.35],
    ["Sangurigadhi Gaunpalika", 0.40],
    ["Shahidbhumi Gaunpalika", 0.40],
  ],
  "Dhanusha": [
    ["Aaurahi Gaunpalika", 0.35],
    ["Bateshwor Gaunpalika", 0.35],
    ["Bideha Nagarpalika", 0.35],
    ["Chhireshwornath Nagarpalika", 0.35],
    ["Dhanauji Gaunpalika", 0.35],
    ["Dhanusadham Nagarpalika", 0.35],
    ["Ganeshman Charnath Nagarpalika", 0.35],
    ["Hansapur Nagarpalika", 0.35],
    ["Janaknandani Gaunpalika", 0.35],
    ["Janakpur Upamahanagarpalika", 0.35],
    ["Kamala Nagarpalika", 0.35],
    ["Lakshminiya Gaunpalika", 0.35],
    ["Mithila Bihari Nagarpalika", 0.35],
    ["Mithila Nagarpalika", 0.35],
    ["Mukhiyapatti Musarmiya Gaunpalika", 0.30],
    ["Nagarain Nagarpalika", 0.30],
    ["Sabaila Nagarpalika", 0.35],
    ["Sahidnagar Nagarpalika", 0.35],
  ],
  "Dolakha": [
    ["Baiteshwor Gaunpalika", 0.30],
    ["Bhimeshwor Nagarpalika", 0.30],
    ["Bigu Gaunpalika", 0.30],
    ["Gaurishankar Gaunpalika", 0.30],
    ["Jiri Nagarpalika", 0.30],
    ["Kalinchok Gaunpalika", 0.30],
    ["Melung Gaunpalika", 0.35],
    ["Sailung Gaunpalika", 0.35],
    ["Tamakoshi Gaunpalika", 0.35],
  ],
  "Dolpa": [
    ["Chharka Tangsong Gaunpalika", 0.30],
    ["Dolpo Buddha Gaunpalika", 0.25],
    ["Jagadulla Gaunpalika", 0.30],
    ["Kaike Gaunpalika", 0.30],
    ["Mudkechula Gaunpalika", 0.30],
    ["Shey Phoksundo Gaunpalika", 0.25],
    ["Thuli Bheri Nagarpalika", 0.30],
    ["Tripurasundari Nagarpalika", 0.30],
  ],
  "Doti": [
    ["Adharsha Gaunpalika", 0.35],
    ["Badikedar Gaunpalika", 0.35],
    ["Bogtan Gaunpalika", 0.35],
    ["Dipayal SilgadiNagarpalika", 0.35],
    ["Jorayal Gaunpalika", 0.35],
    ["K I Singh Gaunpalika", 0.35],
    ["Purbichauki Gaunpalika", 0.35],
    ["Sayal Gaunpalika", 0.35],
    ["Shikhar Nagarpalika", 0.35],
  ],
  "Eastern Rukum": [
    ["Bhume Gaunpalika", 0.30],
    ["Putha Uttarganga Gaunpalika", 0.30],
    ["Sisne Gaunpalika", 0.30],
  ],
  "Gorkha": [
    ["Aarughat Gaunpalika", 0.30],
    ["Ajirkot Gaunpalika", 0.30],
    ["Bhimsen Gaunpalika", 0.35],
    ["Chum Nubri Gaunpalika", 0.30],
    ["Dharche Gaunpalika", 0.30],
    ["Gandaki Gaunpalika", 0.35],
    ["Gorkha Nagarpalika", 0.35],
    ["Palungtar Nagarpalika", 0.35],
    ["Sahid Lakhan Gaunpalika", 0.35],
    ["Siranchok Gaunpalika", 0.30],
    ["Sulikot Gaunpalika", 0.30],
  ],
  "Gulmi": [
    ["Chandrakot Gaunpalika", 0.35],
    ["Chatrakot Gaunpalika", 0.35],
    ["Dhurkot Gaunpalika", 0.35],
    ["Gulmidarbar Gaunpalika", 0.35],
    ["Isma Gaunpalika", 0.35],
    ["Kaligandaki Gaunpalika", 0.35],
    ["Madane Gaunpalika", 0.35],
    ["Malika Gaunpalika", 0.35],
    ["Musikot Nagarpalika", 0.35],
    ["Resunga Nagarpalika", 0.35],
    ["Ruru Gaunpalika", 0.35],
    ["Satyawati Gaunpalika", 0.35],
  ],
  "Humla": [
    ["Adanchuli Gaunpalika", 0.30],
    ["Chankheli Gaunpalika", 0.30],
    ["Kharpunath Gaunpalika", 0.30],
    ["Namkha Gaunpalika", 0.30],
    ["Sarkegad Gaunpalika", 0.30],
    ["Simkot Gaunpalika", 0.30],
    ["Tanjakot Gaunpalika", 0.30],
  ],
  "Ilam": [
    ["Chulachuli Gaunpalika", 0.35],
    ["Deumai Nagarpalika", 0.40],
    ["Fakphokthum Gaunpalika", 0.35],
    ["Illam Nagarpalika", 0.40],
    ["Mai Nagarpalika", 0.35],
    ["Maijogmai Gaunpalika", 0.40],
    ["Mangsebung Gaunpalika", 0.40],
    ["Rong Gaunpalika", 0.35],
    ["Sandakpur Gaunpalika", 0.35],
    ["Suryodaya Nagarpalika", 0.35],
  ],
  "Jajarkot": [
    ["Barekot Gaunpalika", 0.30],
    ["Bheri Nagarpalika", 0.35],
    ["Chhedagad Nagarpalika", 0.35],
    ["Junichande Gaunpalika", 0.35],
    ["Kuse Gaunpalika", 0.35],
    ["Shiwalaya Gaunpalika", 0.35],
    ["Tribeni Nalagad Nagarpalika", 0.30],
  ],
  "Jhapa": [
    ["Arjundhara Nagarpalika", 0.35],
    ["Barhadashi Gaunpalika", 0.35],
    ["Bhadrapur Nagarpalika", 0.35],
    ["Birtamod Nagarpalika", 0.35],
    ["Buddhashanti Gaunpalika", 0.35],
    ["Damak Nagarpalika", 0.35],
    ["Gauradhaha Nagarpalika", 0.35],
    ["Gauriganj Gaunpalika", 0.30],
    ["Haldibari Gaunpalika", 0.35],
    ["Jhapa Gaunpalika", 0.30],
    ["Kachankawal Gaunpalika", 0.30],
    ["Kamal Gaunpalika", 0.35],
    ["Kankai Nagarpalika", 0.35],
    ["Mechinagar Nagarpalika", 0.35],
    ["Shivasataxi Nagarpalika", 0.35],
  ],
  "Jumla": [
    ["Chandannath Nagarpalika", 0.30],
    ["Guthichaur Gaunpalika", 0.30],
    ["Hima Gaunpalika", 0.30],
    ["Kanakasundari Gaunpalika", 0.30],
    ["Patrasi Gaunpalika", 0.30],
    ["Sinja Gaunpalika", 0.30],
    ["Tatopani Gaunpalika", 0.30],
    ["Tila Gaunpalika", 0.35],
  ],
  "Kailali": [
    ["Bardagoriya Gaunpalika", 0.35],
    ["Bhajani Nagarpalika", 0.35],
    ["Chure Gaunpalika", 0.35],
    ["Dhangadhi Upamahanagarpalika", 0.40],
    ["Gauriganga Nagarpalika", 0.35],
    ["Ghodaghodi Nagarpalika", 0.35],
    ["Godawari Nagarpalika", 0.35],
    ["Janaki Gaunpalika", 0.35],
    ["Joshipur Gaunpalika", 0.35],
    ["Kailari Gaunpalika", 0.30],
    ["Lamkichuha Nagarpalika", 0.35],
    ["Mohanyal Gaunpalika", 0.35],
    ["Tikapur Nagarpalika", 0.35],
  ],
  "Kalikot": [
    ["Kalika Gaunpalika", 0.35],
    ["Khandachakra Nagarpalika", 0.35],
    ["Mahawai Gaunpalika", 0.35],
    ["Naraharinath Gaunpalika", 0.35],
    ["Pachaljharana Gaunpalika", 0.35],
    ["Palata Gaunpalika", 0.35],
    ["Raskot Nagarpalika", 0.35],
    ["Sanni Tribeni Gaunpalika", 0.35],
    ["Tilagufa Nagarpalika", 0.35],
  ],
  "Kanchanpur": [
    ["Bedkot Nagarpalika", 0.35],
    ["Belauri Nagarpalika", 0.30],
    ["Beldandi Gaunpalika", 0.35],
    ["Bhimdatta Nagarpalika", 0.35],
    ["Krishnapur Nagarpalika", 0.35],
    ["Laljhadi Gaunpalika", 0.30],
    ["Mahakali Nagarpalika", 0.35],
    ["Punarbas Nagarpalika", 0.30],
    ["Shuklaphanta Nagarpalika", 0.35],
  ],
  "Kapilvastu": [
    ["Banganga Nagarpalika", 0.35],
    ["Bijayanagar Gaunpalika", 0.40],
    ["Buddhabhumi Nagarpalika", 0.40],
    ["Kapilbastu Nagarpalika", 0.35],
    ["Krishnanagar Nagarpalika", 0.35],
    ["Maharajgunj Nagarpalika", 0.35],
    ["Mayadevi Gaunpalika", 0.35],
    ["Shivaraj Nagarpalika", 0.40],
    ["Suddhodhan Gaunpalika", 0.35],
    ["Yashodhara Gaunpalika", 0.35],
  ],
  "Kaski": [
    ["Annapurna Gaunpalika", 0.30],
    ["Machhapuchchhre Gaunpalika", 0.30],
    ["Madi Gaunpalika", 0.30],
    ["Pokhara Lekhnath Mahanagarpalika", 0.35],
    ["Rupa Gaunpalika", 0.35],
  ],
  "Kathmandu": [
    ["Budhanilakantha Nagarpalika", 0.35],
    ["Chandragiri Nagarpalika", 0.35],
    ["Dakshinkali Nagarpalika", 0.35],
    ["Gokarneshwor Nagarpalika", 0.35],
    ["Kageshwori Manahora Nagarpalika", 0.35],
    ["Kathmandu Mahanagarpalika", 0.35],
    ["Kirtipur Nagarpalika", 0.35],
    ["Nagarjun Nagarpalika", 0.35],
    ["Shankharapur Nagarpalika", 0.35],
    ["Tarakeshwor Nagarpalika", 0.35],
    ["Tokha Nagarpalika", 0.35],
  ],
  "Kavrepalanchok": [
    ["Banepa Nagarpalika", 0.35],
    ["Bethanchowk Gaunpalika", 0.35],
    ["Bhumlu Gaunpalika", 0.35],
    ["Chaurideurali Gaunpalika", 0.35],
    ["Dhulikhel Nagarpalika", 0.35],
    ["Khanikhola Gaunpalika", 0.35],
    ["Mahabharat Gaunpalika", 0.35],
    ["Mandandeupur Nagarpalika", 0.35],
    ["Namobuddha Nagarpalika", 0.35],
    ["Panauti Nagarpalika", 0.35],
    ["Panchkhal Nagarpalika", 0.35],
    ["Roshi Gaunpalika", 0.35],
    ["Temal Gaunpalika", 0.35],
  ],
  "Khotang": [
    ["Ainselukhark Gaunpalika", 0.35],
    ["Barahapokhari Gaunpalika", 0.40],
    ["Diprung Gaunpalika", 0.35],
    ["Halesi Tuwachung Nagarpalika", 0.35],
    ["Jantedhunga Gaunpalika", 0.40],
    ["Kepilasagadhi Gaunpalika", 0.35],
    ["Khotehang Gaunpalika", 0.40],
    ["Rawa Besi Gaunpalika", 0.35],
    ["Rupakot MajhuwagadhiNagarpalika", 0.35],
    ["Sakela Gaunpalika", 0.35],
  ],
  "Lalitpur": [
    ["Bagmati Gaunpalika", 0.35],
    ["Godawari Nagarpalika", 0.35],
    ["Konjyosom Gaunpalika", 0.35],
    ["Lalitpur Mahanagarpalika", 0.35],
    ["Mahalaxmi Nagarpalika", 0.35],
    ["Mahankal Gaunpalika", 0.35],
  ],
  "Lamjung": [
    ["Besishahar Nagarpalika", 0.30],
    ["Dordi Gaunpalika", 0.30],
    ["Dudhpokhari Gaunpalika", 0.30],
    ["Kwholasothar Gaunpalika", 0.30],
    ["MadhyaNepal Nagarpalika", 0.30],
    ["Marsyangdi Gaunpalika", 0.30],
    ["Rainas Nagarpalika", 0.30],
    ["Sundarbazar Nagarpalika", 0.30],
  ],
  "Mahottari": [
    ["Aurahi Nagarpalika", 0.35],
    ["Balwa Nagarpalika", 0.35],
    ["Bardibas Nagarpalika", 0.35],
    ["Bhangaha Nagarpalika", 0.35],
    ["Ekdanra Gaunpalika", 0.30],
    ["Gaushala Nagarpalika", 0.35],
    ["Jaleswor Nagarpalika", 0.30],
    ["Loharpatti Nagarpalika", 0.35],
    ["Mahottari Gaunpalika", 0.30],
    ["Manra Siswa Nagarpalika", 0.30],
    ["Matihani Nagarpalika", 0.30],
    ["Pipra Gaunpalika", 0.35],
    ["Ramgopalpur Nagarpalika", 0.35],
    ["Samsi Gaunpalika", 0.35],
    ["Sonama Gaunpalika", 0.35],
  ],
  "Makwanpur": [
    ["Bagmati Gaunpalika", 0.35],
    ["Bakaiya Gaunpalika", 0.35],
    ["Bhimphedi Gaunpalika", 0.35],
    ["Hetauda Upamahanagarpalika", 0.40],
    ["Indrasarowar Gaunpalika", 0.35],
    ["Kailash Gaunpalika", 0.35],
    ["Makawanpurgadhi Gaunpalika", 0.35],
    ["ManahariGaunpalika", 0.35],
    ["Raksirang Gaunpalika", 0.35],
    ["Thaha Nagarpalika", 0.35],
  ],
  "Manang": [
    ["Chame Gaunpalika", 0.30],
    ["Narphu Gaunpalika", 0.30],
    ["Nashong Gaunpalika", 0.30],
    ["Neshyang Gaunpalika", 0.30],
  ],
  "Morang": [
    ["Belbari Nagarpalika", 0.35],
    ["Biratnagar Mahanagarpalika", 0.35],
    ["Budhiganga Gaunpalika", 0.35],
    ["Dhanpalthan Gaunpalika", 0.30],
    ["Gramthan Gaunpalika", 0.35],
    ["Jahada Gaunpalika", 0.30],
    ["Kanepokhari Gaunpalika", 0.35],
    ["Katahari Gaunpalika", 0.35],
    ["Kerabari Gaunpalika", 0.35],
    ["Letang Nagarpalika", 0.35],
    ["Miklajung Gaunpalika", 0.35],
    ["Patahrishanishchare Nagarpalika", 0.35],
    ["Rangeli Nagarpalika", 0.30],
    ["Ratuwamai Nagarpalika", 0.30],
    ["Sundarharaicha Nagarpalika", 0.35],
    ["Sunwarshi Nagarpalika", 0.30],
    ["Uralabari Nagarpalika", 0.35],
  ],
  "Mugu": [
    ["Chhayanath Rara Nagarpalika", 0.30],
    ["Khatyad Gaunpalika", 0.30],
    ["Mugum Karmarong Gaunpalika", 0.30],
    ["Soru Gaunpalika", 0.30],
  ],
  "Mustang": [
    ["Barhagaun Muktikhsetra Gaunpalika", 0.30],
    ["Dalome Gaunpalika", 0.30],
    ["Gharapjhong Gaunpalika", 0.30],
    ["Lomanthang Gaunpalika", 0.30],
    ["Thasang Gaunpalika", 0.30],
  ],
  "Myagdi": [
    ["Annapurna Gaunpalika", 0.30],
    ["Beni Nagarpalika", 0.30],
    ["Dhaulagiri Gaunpalika", 0.30],
    ["Malika Gaunpalika", 0.30],
    ["Mangala Gaunpalika", 0.30],
    ["Raghuganga Gaunpalika", 0.30],
  ],
  "Nawalpur": [
    ["Binayee Tribeni Gaunpalika", 0.35],
    ["Bulingtar Gaunpalika", 0.35],
    ["Bungdikali Gaunpalika", 0.35],
    ["Devchuli Nagarpalika", 0.35],
    ["Gaidakot Nagarpalika", 0.35],
    ["Hupsekot Gaunpalika", 0.35],
    ["Kawasoti Nagarpalika", 0.40],
    ["Madhyabindu Nagarpalika", 0.40],
  ],
  "Nuwakot": [
    ["Belkotgadhi Nagarpalika", 0.35],
    ["Bidur Nagarpalika", 0.35],
    ["Dupcheshwar Gaunpalika", 0.35],
    ["Kakani Gaunpalika", 0.35],
    ["Kispang Gaunpalika", 0.30],
    ["Likhu Gaunpalika", 0.35],
    ["Meghang Gaunpalika", 0.35],
    ["Panchakanya Gaunpalika", 0.35],
    ["Shivapuri Gaunpalika", 0.35],
    ["Suryagadhi Gaunpalika", 0.35],
    ["Tadi Gaunpalika", 0.35],
    ["Tarkeshwar Gaunpalika", 0.35],
  ],
  "Okhaldhunga": [
    ["Champadevi Gaunpalika", 0.35],
    ["Chisankhugadhi Gaunpalika", 0.35],
    ["Khijidemba Gaunpalika", 0.35],
    ["Likhu Gaunpalika", 0.35],
    ["Manebhanjyang Gaunpalika", 0.35],
    ["Molung Gaunpalika", 0.35],
    ["Siddhicharan Nagarpalika", 0.35],
    ["Sunkoshi Gaunpalika", 0.35],
  ],
  "Palpa": [
    ["Bagnaskali Gaunpalika", 0.35],
    ["Mathagadhi Gaunpalika", 0.35],
    ["Nisdi Gaunpalika", 0.35],
    ["Purbakhola Gaunpalika", 0.35],
    ["Rainadevi Chhahara Gaunpalika", 0.35],
    ["Rambha Gaunpalika", 0.35],
    ["Rampur Nagarpalika", 0.35],
    ["Ribdikot Gaunpalika", 0.35],
    ["Tansen Nagarpalika", 0.35],
    ["Tinau Gaunpalika", 0.35],
  ],
  "Panchthar": [
    ["Falelung Gaunpalika", 0.35],
    ["Falgunanda Gaunpalika", 0.35],
    ["Hilihang Gaunpalika", 0.35],
    ["Kummayak Gaunpalika", 0.35],
    ["Miklajung Gaunpalika", 0.35],
    ["Phidim Nagarpalika", 0.35],
    ["Tumbewa Gaunpalika", 0.35],
    ["Yangwarak Gaunpalika", 0.35],
  ],
  "Parasi": [
    ["Bardaghat Nagarpalika", 0.35],
    ["Palhi Nandan Gaunpalika", 0.35],
    ["Pratappur Gaunpalika", 0.35],
    ["Ramgram Nagarpalika", 0.40],
    ["Sarawal Gaunpalika", 0.35],
    ["Sunwal Nagarpalika", 0.35],
    ["TribeniSusta Gaunpalika", 0.35],
  ],
  "Parbat": [
    ["Bihadi Gaunpalika", 0.35],
    ["Jaljala Gaunpalika", 0.30],
    ["Kushma Nagarpalika", 0.35],
    ["Mahashila Gaunpalika", 0.35],
    ["Modi Gaunpalika", 0.30],
    ["Painyu Gaunpalika", 0.35],
    ["Phalebas Nagarpalika", 0.35],
  ],
  "Parsa": [
    ["Bahudaramai Nagarpalika", 0.35],
    ["Bindabasini Gaunpalika", 0.35],
    ["Birgunj Mahanagarpalika", 0.35],
    ["Chhipaharmai Gaunpalika", 0.35],
    ["Dhobini Gaunpalika", 0.35],
    ["Jagarnathpur Gaunpalika", 0.35],
    ["Jirabhawani Gaunpalika", 0.35],
    ["Kalikamai Gaunpalika", 0.35],
    ["Pakahamainpur Gaunpalika", 0.35],
    ["Parsagadhi Nagarpalika", 0.35],
    ["Paterwasugauli Gaunpalika", 0.35],
    ["Pokhariya Nagarpalika", 0.35],
    ["SakhuwaPrasauni Gaunpalika", 0.35],
    ["Thori Gaunpalika", 0.40],
  ],
  "Pyuthan": [
    ["Ayirabati Gaunpalika", 0.35],
    ["Gaumukhi Gaunpalika", 0.35],
    ["Jhimruk Gaunpalika", 0.35],
    ["Mallarani Gaunpalika", 0.35],
    ["Mandavi Gaunpalika", 0.35],
    ["Naubahini Gaunpalika", 0.35],
    ["Pyuthan Nagarpalika", 0.35],
    ["Sarumarani Gaunpalika", 0.35],
    ["Sworgadwary Nagarpalika", 0.35],
  ],
  "Ramechhap": [
    ["Doramba Gaunpalika", 0.35],
    ["Gokulganga Gaunpalika", 0.35],
    ["Khadadevi Gaunpalika", 0.35],
    ["Likhu Tamakoshi Gaunpalika", 0.35],
    ["Manthali Nagarpalika", 0.35],
    ["Ramechhap Nagarpalika", 0.35],
    ["Sunapati Gaunpalika", 0.35],
    ["Umakunda Gaunpalika", 0.30],
  ],
  "Rasuwa": [
    ["Gosaikunda Gaunpalika", 0.30],
    ["Kalika Gaunpalika", 0.30],
    ["Naukunda Gaunpalika", 0.30],
    ["Parbati Kunda Gaunpalika", 0.30],
    ["Uttargaya Gaunpalika", 0.30],
  ],
  "Rautahat": [
    ["Baudhimai Nagarpalika", 0.30],
    ["Brindaban Nagarpalika", 0.35],
    ["Chandrapur Nagarpalika", 0.35],
    ["Dewahhi Gonahi Nagarpalika", 0.35],
    ["Durga Bhagwati Gaunpalika", 0.30],
    ["Gadhimai Nagarpalika", 0.35],
    ["Garuda Nagarpalika", 0.35],
    ["Gaur Nagarpalika", 0.30],
    ["Gujara Nagarpalika", 0.35],
    ["Ishanath Nagarpalika", 0.30],
    ["Katahariya Nagarpalika", 0.35],
    ["Madhav Narayan Nagarpalika", 0.30],
    ["Maulapur Nagarpalika", 0.35],
    ["Paroha Nagarpalika", 0.30],
    ["Phatuwa Bijayapur Nagarpalika", 0.35],
    ["Rajdevi Nagarpalika", 0.30],
    ["Rajpur Nagarpalika", 0.30],
    ["Yemunamai Gaunpalika", 0.30],
  ],
  "Rolpa": [
    ["Duikholi Gaunpalika", 0.35],
    ["Lungri Gaunpalika", 0.35],
    ["Madi Gaunpalika", 0.35],
    ["Rolpa Nagarpalika", 0.35],
    ["Runtigadi Gaunpalika", 0.35],
    ["Sukidaha Gaunpalika", 0.35],
    ["Sunchhahari Gaunpalika", 0.35],
    ["Suwarnabati Gaunpalika", 0.35],
    ["Thawang Gaunpalika", 0.35],
    ["Tribeni Gaunpalika", 0.35],
  ],
  "Rupandehi": [
    ["Butwal Upamahanagarpalika", 0.35],
    ["Devdaha Nagarpalika", 0.35],
    ["Gaidahawa Gaunpalika", 0.35],
    ["Kanchan Gaunpalika", 0.35],
    ["Kotahimai Gaunpalika", 0.35],
    ["Lumbini Sanskritik Nagarpalika", 0.35],
    ["Marchawari Gaunpalika", 0.35],
    ["Mayadevi Gaunpalika", 0.35],
    ["Omsatiya Gaunpalika", 0.35],
    ["Rohini Gaunpalika", 0.35],
    ["Sainamaina Nagarpalika", 0.35],
    ["Sammarimai Gaunpalika", 0.35],
    ["Siddharthanagar Nagarpalika", 0.35],
    ["Siyari Gaunpalika", 0.35],
    ["Sudhdhodhan Gaunpalika", 0.35],
    ["Tillotama Nagarpalika", 0.35],
  ],
  "Salyan": [
    ["Bagchaur Nagarpalika", 0.35],
    ["Bangad Kupinde Nagarpalika", 0.35],
    ["Chhatreshwori Gaunpalika", 0.35],
    ["Darma Gaunpalika", 0.35],
    ["Dhorchaur Gaunpalika", 0.35],
    ["Kalimati Gaunpalika", 0.40],
    ["Kapurkot Gaunpalika", 0.35],
    ["Kumakhmalika Gaunpalika", 0.35],
    ["Sharada Nagarpalika", 0.35],
    ["Tribeni Gaunpalika", 0.35],
  ],
  "Sankhuwasabha": [
    ["Bhotkhola Gaunpalika", 0.30],
    ["Chainpur Nagarpalika", 0.35],
    ["Chichila Gaunpalika", 0.30],
    ["Dharmadevi Nagarpalika", 0.35],
    ["Khandbari Nagarpalika", 0.35],
    ["Madi Nagarpalika", 0.35],
    ["Makalu Gaunpalika", 0.30],
    ["Panchakhapan Nagarpalika", 0.35],
    ["Sabhapokhari Gaunpalika", 0.30],
    ["Silichong Gaunpalika", 0.30],
  ],
  "Saptari": [
    ["Agnisair Krishna Savaran Gaunpalika", 0.35],
    ["Balan Bihul Gaunpalika", 0.35],
    ["Belhi ChapenaGaunpalika", 0.35],
    ["Bishnupur Gaunpalika", 0.35],
    ["Bode Barsain Nagarpalika", 0.35],
    ["Chhinnamasta Gaunpalika", 0.35],
    ["Dakneshwori Nagarpalika", 0.35],
    ["Hanumannagar Kankalini Nagarpalika", 0.35],
    ["Kanchanrup Nagarpalika", 0.35],
    ["Khadak Nagarpalika", 0.40],
    ["Mahadeva Gaunpalika", 0.35],
    ["Rajbiraj Nagarpalika", 0.35],
    ["Rupani Gaunpalika", 0.35],
    ["Saptakoshi Nagarpalika", 0.40],
    ["Shambhunath Nagarpalika", 0.35],
    ["Surunga Nagarpalika", 0.40],
    ["Tilathi Koiladi Gaunpalika", 0.35],
    ["Tirahut Gaunpalika", 0.35],
  ],
  "Sarlahi": [
    ["Bagmati Nagarpalika", 0.35],
    ["Balara Nagarpalika", 0.30],
    ["Barahathawa Nagarpalika", 0.35],
    ["Basbariya Gaunpalika", 0.35],
    ["Bishnu Gaunpalika", 0.30],
    ["Bramhapuri Gaunpalika", 0.35],
    ["Chakraghatta Gaunpalika", 0.35],
    ["Chandranagar Gaunpalika", 0.35],
    ["Dhankaul Gaunpalika", 0.35],
    ["Godaita Nagarpalika", 0.30],
    ["Haripur Nagarpalika", 0.35],
    ["Haripurwa Nagarpalika", 0.35],
    ["Hariwan Nagarpalika", 0.35],
    ["Ishworpur Nagarpalika", 0.35],
    ["Kabilasi Nagarpalika", 0.35],
    ["Kaudena Gaunpalika", 0.35],
    ["Lalbandi Nagarpalika", 0.35],
    ["Malangawa Nagarpalika", 0.35],
    ["Parsa Gaunpalika", 0.35],
    ["Ramnagar Gaunpalika", 0.30],
  ],
  "Sindhuli": [
    ["Dudhouli Nagarpalika", 0.35],
    ["Ghanglekh Gaunpalika", 0.35],
    ["Golanjor Gaunpalika", 0.35],
    ["Hariharpurgadhi Gaunpalika", 0.35],
    ["Kamalamai Nagarpalika", 0.40],
    ["Marin Gaunpalika", 0.35],
    ["Phikkal Gaunpalika", 0.35],
    ["Sunkoshi Gaunpalika", 0.35],
    ["Tinpatan Gaunpalika", 0.35],
  ],
  "Sindhupalchok": [
    ["Balefi Gaunpalika", 0.35],
    ["Barhabise Nagarpalika", 0.30],
    ["Bhotekoshi Gaunpalika", 0.30],
    ["Chautara SangachokGadhi Nagarpalika", 0.35],
    ["Helambu Gaunpalika", 0.30],
    ["Indrawati Gaunpalika", 0.35],
    ["Jugal Gaunpalika", 0.30],
    ["Lisangkhu Pakhar Gaunpalika", 0.35],
    ["Melamchi Nagarpalika", 0.35],
    ["Panchpokhari Thangpal Gaunpalika", 0.30],
    ["Sunkoshi Gaunpalika", 0.35],
    ["Tripurasundari Gaunpalika", 0.30],
  ],
  "Siraha": [
    ["Arnama Gaunpalika", 0.35],
    ["Aurahi Gaunpalika", 0.35],
    ["Bariyarpatti Gaunpalika", 0.35],
    ["Bhagawanpur Gaunpalika", 0.35],
    ["Bishnupur Gaunpalika", 0.35],
    ["Dhangadhimai Nagarpalika", 0.40],
    ["Golbazar Nagarpalika", 0.40],
    ["Kalyanpur Nagarpalika", 0.35],
    ["Karjanha Nagarpalika", 0.35],
    ["Lahan Nagarpalika", 0.40],
    ["Laxmipur Patari Gaunpalika", 0.35],
    ["Mirchaiya Nagarpalika", 0.35],
    ["Naraha Gaunpalika", 0.35],
    ["Nawarajpur Gaunpalika", 0.35],
    ["Sakhuwanankarkatti Gaunpalika", 0.35],
    ["Siraha Nagarpalika", 0.35],
    ["Sukhipur Nagarpalika", 0.35],
  ],
  "Solukhumbu": [
    ["Dudhkoshi Gaunpalika", 0.30],
    ["Khumbupasanglahmu Gaunpalika", 0.30],
    ["Likhupike Gaunpalika", 0.30],
    ["Mahakulung Gaunpalika", 0.30],
    ["Nechasalyan Gaunpalika", 0.35],
    ["Solududhakunda Nagarpalika", 0.30],
    ["Sotang Gaunpalika", 0.30],
    ["Thulung Dudhkoshi Gaunpalika", 0.35],
  ],
  "Sunsari": [
    ["Barah Nagarpalika", 0.40],
    ["Barju Gaunpalika", 0.35],
    ["Bhokraha Narsingh Gaunpalika", 0.35],
    ["Dewanganj Gaunpalika", 0.35],
    ["Dharan Upamahanagarpalika", 0.40],
    ["Duhabi Nagarpalika", 0.35],
    ["Gadhi Gaunpalika", 0.35],
    ["Harinagar Gaunpalika", 0.35],
    ["Inaruwa Nagarpalika", 0.35],
    ["Itahari Upamahanagarpalika", 0.35],
    ["Koshi Gaunpalika", 0.35],
    ["Ramdhuni Nagarpalika", 0.35],
  ],
  "Surkhet": [
    ["Barahtal Gaunpalika", 0.35],
    ["Bheriganga Nagarpalika", 0.40],
    ["Birendranagar Nagarpalika", 0.40],
    ["Chaukune Gaunpalika", 0.35],
    ["Chingad Gaunpalika", 0.35],
    ["Gurbhakot Nagarpalika", 0.40],
    ["Lekbeshi Nagarpalika", 0.40],
    ["Panchpuri Nagarpalika", 0.35],
    ["Simta Gaunpalika", 0.35],
  ],
  "Syangja": [
    ["Aandhikhola Gaunpalika", 0.35],
    ["Arjunchaupari Gaunpalika", 0.35],
    ["Bhirkot Nagarpalika", 0.35],
    ["Biruwa Gaunpalika", 0.35],
    ["Chapakot Nagarpalika", 0.35],
    ["Galyang Nagarpalika", 0.35],
    ["Harinas Gaunpalika", 0.35],
    ["Kaligandagi Gaunpalika", 0.35],
    ["Phedikhola Gaunpalika", 0.35],
    ["Putalibazar Nagarpalika", 0.35],
    ["Waling Nagarpalika", 0.35],
  ],
  "Tanahun": [
    ["Anbukhaireni Gaunpalika", 0.35],
    ["Bandipur Gaunpalika", 0.35],
    ["Bhanu Nagarpalika", 0.35],
    ["Bhimad Nagarpalika", 0.35],
    ["Byas Nagarpalika", 0.35],
    ["Devghat Gaunpalika", 0.35],
    ["Ghiring Gaunpalika", 0.35],
    ["Myagde Gaunpalika", 0.35],
    ["Rhishing Gaunpalika", 0.35],
    ["Shuklagandaki Nagarpalika", 0.35],
  ],
  "Taplejung": [
    ["Aathrai Tribeni Gaunpalika", 0.35],
    ["Maiwakhola Gaunpalika", 0.35],
    ["Meringden Gaunpalika", 0.30],
    ["Mikwakhola Gaunpalika", 0.30],
    ["Pathibhara Yangwarak Gaunpalika", 0.35],
    ["Phaktanglung Gaunpalika", 0.25],
    ["Phungling Nagarpalika", 0.30],
    ["Sidingba Gaunpalika", 0.30],
    ["Sirijangha Gaunpalika", 0.30],
  ],
  "Terhathum": [
    ["Aathrai Gaunpalika", 0.35],
    ["Chhathar Gaunpalika", 0.35],
    ["Laligurans Nagarpalika", 0.35],
    ["Menchayam Gaunpalika", 0.35],
    ["Myanglung Nagarpalika", 0.35],
    ["Phedap Gaunpalika", 0.35],
  ],
  "Udayapur": [
    ["Belaka Nagarpalika", 0.40],
    ["Chaudandigadhi Nagarpalika", 0.40],
    ["Katari Nagarpalika", 0.40],
    ["Rautamai Gaunpalika", 0.40],
    ["Sunkoshi Gaunpalika", 0.35],
    ["Tapli Gaunpalika", 0.35],
    ["Triyuga Nagarpalika", 0.40],
    ["Udayapurgadhi Gaunpalika", 0.40],
  ],
  "Western Rukum": [
    ["Aathbiskot Nagarpalika", 0.30],
    ["Banfikot Gaunpalika", 0.30],
    ["Chaurjahari Nagarpalika", 0.35],
    ["Musikot Nagarpalika", 0.35],
    ["Sani Bheri Gaunpalika", 0.35],
    ["Tribeni Gaunpalika", 0.35],
  ],
};

export const NBC105_2025_LOCAL_UNITS: readonly Nbc105LocalUnit[] = Object.entries(
  NBC105_2025_BY_DISTRICT
).flatMap(([district, entries]) =>
  entries.map(([localUnit, z]) => ({ district, localUnit, z }))
);

const DISTRICT_ALIASES: Readonly<Record<string, string>> = {
  chitawan: "Chitwan",
  illam: "Ilam",
  kabhrepalanchok: "Kavrepalanchok",
  kavre: "Kavrepalanchok",
  kapilbastu: "Kapilvastu",
  "nawalparasi east": "Nawalpur",
  nawalparasi_e: "Nawalpur",
  "nawalparasi west": "Parasi",
  nawalparasi_w: "Parasi",
  "rukum east": "Eastern Rukum",
  rukum_e: "Eastern Rukum",
  "eastern rukum": "Eastern Rukum",
  "rukum west": "Western Rukum",
  rukum_w: "Western Rukum",
  "western rukum": "Western Rukum",
  sindhupalchowk: "Sindhupalchok",
  tanahu: "Tanahun",
  tehrathum: "Terhathum",
};

const DISTRICT_CANONICAL_LOOKUP = new Map<string, string>(
  Object.keys(NBC105_2025_BY_DISTRICT).map((d) => [d.toLowerCase(), d])
);

export function normalizeNepalDistrictName(district: string): string {
  const raw = (district || "").trim();
  if (!raw) return "";
  const lower = raw.toLowerCase().replace(/\s+/g, " ");
  return DISTRICT_CANONICAL_LOOKUP.get(lower) ?? DISTRICT_ALIASES[lower] ?? raw;
}

export function getLocalUnitsForDistrict(district: string): Nbc105LocalUnit[] {
  const canonical = normalizeNepalDistrictName(district);
  const entries = NBC105_2025_BY_DISTRICT[canonical];
  if (!entries) return [];
  return entries.map(([localUnit, z]) => ({ district: canonical, localUnit, z }));
}

const ADMIN_SUFFIX_TOKENS = new Set([
  "mahanagarpalika",
  "upamahanagarpalika",
  "nagarpalika",
  "gaunpalika",
  "gaupalika",
  "metropolitan",
  "sub",
  "municipality",
  "rural",
  "city",
  "ward",
  "wada",
  "tole",
  "district",
  "nepal",
]);

const TOKEN_TRANSLITERATION_MAP: Readonly<Record<string, string>> = {
  machhapuchhre: "machhapuchchhre",
  machhapuchchhre: "machhapuchchhre",
  gaupalika: "gaunpalika",
  mahanagar: "mahanagarpalika",
  upamahanagar: "upamahanagarpalika",
  kathmandu: "kathmandu",
};

const STREET_LANDMARK_TOKENS = new Set([
  "road",
  "rd",
  "marg",
  "marga",
  "chowk",
  "chok",
  "chock",
  "bazar",
  "bazaar",
  "buspark",
  "highway",
  "hwy",
  "path",
  "sadak",
  "galli",
  "gali",
  "bridge",
  "pul",
  "gate",
  "mod",
  "lane",
  "street",
  "st",
  "avenue",
  "ave",
  "bypass",
  "ringroad",
]);

function normalizeText(value: string): string {
  return (value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokenizeRaw(value: string): string[] {
  return normalizeText(value)
    .split(" ")
    .map((t) => t.replace(/\d+/g, ""))
    .filter((t) => t.length > 0)
    .map((t) => TOKEN_TRANSLITERATION_MAP[t] ?? t);
}

function tokenizeStem(value: string): string[] {
  return tokenizeRaw(value).filter((t) => !ADMIN_SUFFIX_TOKENS.has(t));
}

function findSequenceIndices(
  haystack: string[],
  needle: string[],
  options?: { ignoreIfFollowedByLandmark?: boolean }
): number[] {
  const hits: number[] = [];
  if (needle.length === 0 || needle.length > haystack.length) return hits;
  for (let i = 0; i <= haystack.length - needle.length; i++) {
    let allMatch = true;
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) {
        allMatch = false;
        break;
      }
    }
    if (!allMatch) continue;
    if (options?.ignoreIfFollowedByLandmark) {
      const next = haystack[i + needle.length];
      if (next && STREET_LANDMARK_TOKENS.has(next)) continue;
    }
    hits.push(i);
  }
  return hits;
}

export function lookupNbc105SeismicZoneZ(
  district: string,
  localUnitOrLocality?: string
): Nbc105SeismicLookupResult {
  const canonical = normalizeNepalDistrictName(district);
  const units = getLocalUnitsForDistrict(canonical);

  if (units.length === 0) {
    return {
      z: 0.35,
      district: canonical,
      matchedUnit: null,
      source: "fallback_default",
      districtMinZ: 0.35,
      districtMaxZ: 0.35,
    };
  }

  let districtMinZ = units[0].z;
  let districtMaxZ = units[0].z;
  for (const u of units) {
    if (u.z < districtMinZ) districtMinZ = u.z;
    if (u.z > districtMaxZ) districtMaxZ = u.z;
  }

  const makeExact = (unit: Nbc105LocalUnit): Nbc105SeismicLookupResult => ({
    z: unit.z,
    district: canonical,
    matchedUnit: unit.localUnit,
    source: "exact_local_unit",
    districtMinZ,
    districtMaxZ,
  });

  const rawQuery = (localUnitOrLocality || "").trim();
  if (rawQuery) {
    const normQuery = normalizeText(rawQuery);
    const paddedQuery = ` ${normQuery} `;

    // Priority 1a: Exact normalized full local unit name match
    const exact = units.find((u) => normalizeText(u.localUnit) === normQuery);
    if (exact) return makeExact(exact);

    // Priority 1b: Leading full local unit name match (e.g. "Dharan Upamahanagarpalika, Ward 5, Itahari Road")
    const leadingFull = units
      .filter((u) => {
        const nu = normalizeText(u.localUnit);
        return nu.length > 0 && normQuery.startsWith(`${nu} `);
      })
      .sort((a, b) => b.localUnit.length - a.localUnit.length);
    if (leadingFull.length > 0) return makeExact(leadingFull[0]);

    // Priority 1c: Earliest bounded full local unit name (including admin suffix)
    const containedFull = units
      .map((u) => {
        const nu = normalizeText(u.localUnit);
        const pos = nu.length > 0 ? paddedQuery.indexOf(` ${nu} `) : -1;
        return { unit: u, pos, len: nu.length };
      })
      .filter((m) => m.pos >= 0)
      .sort((a, b) => a.pos - b.pos || b.len - a.len);
    if (containedFull.length > 0) return makeExact(containedFull[0].unit);

    // Raw tokens preserve word order & road/landmark suffixes (e.g. "Itahari Road", "Baglung Buspark")
    const rawTokens = tokenizeRaw(rawQuery);
    const hasLeadingNonAdminToken = rawTokens.length > 0 && !ADMIN_SUFFIX_TOKENS.has(rawTokens[0]);

    if (rawTokens.length > 0) {
      const prepared = units.map((u) => ({
        unit: u,
        stemTokens: tokenizeStem(u.localUnit),
      }));

      // Helper to resolve competing candidates conservatively:
      // Prefer a match at index 0; otherwise take the highest Z (conservative).
      const resolveCandidates = (
        candidates: Array<{ unit: Nbc105LocalUnit; index: number; len: number }>
      ): Nbc105LocalUnit | null => {
        if (candidates.length === 0) return null;
        if (candidates.length === 1) return candidates[0].unit;
        const atStart = candidates
          .filter((c) => c.index === 0)
          .sort((a, b) => b.len - a.len || b.unit.z - a.unit.z);
        if (atStart.length > 0) return atStart[0].unit;
        const sortedConservative = [...candidates].sort(
          (a, b) => b.unit.z - a.unit.z || a.index - b.index || b.len - a.len
        );
        return sortedConservative[0].unit;
      };

      // Priority 2: Contiguous stem token sequence match on raw tokens, ignoring street/landmark qualifiers
      const seqCandidates: Array<{ unit: Nbc105LocalUnit; index: number; len: number }> = [];
      for (const { unit, stemTokens } of prepared) {
        const hits = findSequenceIndices(rawTokens, stemTokens, {
          ignoreIfFollowedByLandmark: true,
        });
        if (hits.length > 0) {
          seqCandidates.push({
            unit,
            index: hits[0],
            len: stemTokens.join(" ").length,
          });
        }
      }
      const bestSeq = resolveCandidates(seqCandidates);
      if (bestSeq) return makeExact(bestSeq);

      // Priority 2b: Exact stem-joined query (for queries like "Pokhara Lekhnath")
      const queryStemStr = tokenizeStem(rawQuery).join(" ");
      if (queryStemStr) {
        const exactStemJoinedMatches = prepared
          .filter(({ stemTokens }) => stemTokens.length > 0 && stemTokens.join(" ") === queryStemStr)
          .sort((a, b) => b.stemTokens.length - a.stemTokens.length);
        if (exactStemJoinedMatches.length > 0) {
          return makeExact(exactStemJoinedMatches[0].unit);
        }
      }

      // Priority 3a: Prefix match for extended names (e.g. Janakpurdham -> Janakpur), ignoring road/landmark tokens
      const prefixCandidates: Array<{ unit: Nbc105LocalUnit; index: number; len: number }> = [];
      for (const { unit, stemTokens } of prepared) {
        if (stemTokens.length !== 1) continue;
        const stem = stemTokens[0];
        if (stem.length < 5) continue;
        const hitIdx = rawTokens.findIndex((qt, idx) => {
          if (ADMIN_SUFFIX_TOKENS.has(qt) || !qt.startsWith(stem)) return false;
          const next = rawTokens[idx + 1];
          if (next && STREET_LANDMARK_TOKENS.has(next)) return false;
          return true;
        });
        if (hitIdx >= 0) {
          prefixCandidates.push({ unit, index: hitIdx, len: stem.length });
        }
      }
      if (prefixCandidates.length === 1) {
        return makeExact(prefixCandidates[0].unit);
      }

      // Priority 3b: Unique first stem token (e.g. Pokhara-17 -> Pokhara Lekhnath), ignoring road/landmark tokens
      const firstTokenCounts = new Map<string, number>();
      for (const { stemTokens } of prepared) {
        const first = stemTokens[0];
        if (first) firstTokenCounts.set(first, (firstTokenCounts.get(first) ?? 0) + 1);
      }
      const uniqueFirstCandidates: Array<{ unit: Nbc105LocalUnit; index: number; len: number }> = [];
      for (const { unit, stemTokens } of prepared) {
        const first = stemTokens[0];
        if (!first || first.length < 4) continue;
        if ((firstTokenCounts.get(first) ?? 0) !== 1) continue;
        const hitIdx = rawTokens.findIndex((qt, idx) => {
          if (qt !== first) return false;
          const next = rawTokens[idx + 1];
          if (next && STREET_LANDMARK_TOKENS.has(next)) return false;
          return true;
        });
        if (hitIdx >= 0) {
          uniqueFirstCandidates.push({ unit, index: hitIdx, len: first.length });
        }
      }
      const bestUniqueFirst = resolveCandidates(uniqueFirstCandidates);
      if (bestUniqueFirst && (hasLeadingNonAdminToken || uniqueFirstCandidates.length === 1)) {
        return makeExact(bestUniqueFirst);
      }

      // Priority 3c: Lekhnath alias for Pokhara Lekhnath Mahanagarpalika (unless followed by road/landmark)
      if (canonical === "Kaski") {
        const lekIdx = rawTokens.findIndex((t, idx) => {
          if (t !== "lekhnath") return false;
          const next = rawTokens[idx + 1];
          return !(next && STREET_LANDMARK_TOKENS.has(next));
        });
        if (lekIdx >= 0) {
          const pokhara = units.find((u) => u.localUnit.toLowerCase().includes("pokhara"));
          if (pokhara) return makeExact(pokhara);
        }
      }
    }
  }

  return {
    z: districtMaxZ,
    district: canonical,
    matchedUnit: null,
    source: "district_max_conservative",
    districtMinZ,
    districtMaxZ,
  };
}
