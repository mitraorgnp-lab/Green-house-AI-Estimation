/**
 * Nepal localization utilities:
 * - South Asian (Nepali) comma grouping & NPR formatting
 * - Amount in Nepalese Rupees words (Thousand / Lakh / Crore)
 * - 9-digit PAN validation
 * - Nepal land measurement conversions (Ropani/Aana/Paisa & Bigha/Kattha/Dhur <-> sq.m)
 */

export function formatNepaliNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return "0";
  const isNegative = value < 0;
  const absVal = Math.abs(value);
  const fixed = absVal.toFixed(decimals);
  const [intPart, decPart] = fixed.split(".");

  let formattedInt: string;
  if (intPart.length <= 3) {
    formattedInt = intPart;
  } else {
    const lastThree = intPart.slice(-3);
    const rest = intPart.slice(0, -3);
    const restGrouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    formattedInt = `${restGrouped},${lastThree}`;
  }

  const sign = isNegative ? "-" : "";
  return decimals > 0 ? `${sign}${formattedInt}.${decPart}` : `${sign}${formattedInt}`;
}

export function formatNPR(
  amount: number,
  options?: { decimals?: number; prefix?: string }
): string {
  const decimals = options?.decimals ?? 2;
  const prefix = options?.prefix ?? "NPR ";
  return `${prefix}${formatNepaliNumber(amount, decimals)}`;
}

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function twoDigitWords(n: number): string {
  if (n === 0) return "";
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o === 0 ? TENS[t] : `${TENS[t]} ${ONES[o]}`;
}

function threeDigitWords(n: number): string {
  if (n === 0) return "";
  const h = Math.floor(n / 100);
  const rem = n % 100;
  if (h === 0) return twoDigitWords(rem);
  if (rem === 0) return `${ONES[h]} Hundred`;
  return `${ONES[h]} Hundred ${twoDigitWords(rem)}`;
}

function integerToNepaliWords(n: number): string {
  if (n === 0) return "Zero";
  if (n < 0) return `Minus ${integerToNepaliWords(Math.abs(n))}`;

  const parts: string[] = [];

  // Kharab (10^11), Arab (10^9), Crore (10^7), Lakh (10^5), Thousand (10^3), Hundred
  const arab = Math.floor(n / 1_000_000_000);
  let rem = n % 1_000_000_000;

  const crore = Math.floor(rem / 10_000_000);
  rem = rem % 10_000_000;

  const lakh = Math.floor(rem / 100_000);
  rem = rem % 100_000;

  const thousand = Math.floor(rem / 1_000);
  rem = rem % 1_000;

  if (arab > 0) parts.push(`${integerToNepaliWords(arab)} Arab`);
  if (crore > 0) parts.push(`${twoDigitWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitWords(thousand)} Thousand`);
  if (rem > 0) parts.push(threeDigitWords(rem));

  return parts.join(" ").trim();
}

export function amountInNepaleseWords(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) {
    return "Nepalese Rupees Zero Only";
  }
  const totalPaisa = Math.round(amount * 100);
  const rupees = Math.floor(totalPaisa / 100);
  const paisa = totalPaisa % 100;

  const rupeeWords = integerToNepaliWords(rupees);
  if (paisa > 0) {
    const paisaWords = twoDigitWords(paisa);
    return `Nepalese Rupees ${rupeeWords} and ${paisaWords} Paisa Only`;
  }
  return `Nepalese Rupees ${rupeeWords} Only`;
}

export function isValidNepalPan(pan: string | null | undefined): boolean {
  if (!pan || pan.trim() === "") return true; // Optional for individuals
  return /^\d{9}$/.test(pan.trim());
}

// Standard Nepal Land Unit Conversions (exact survey standards)
export const SQM_PER_ROPANI = 508.737;
export const SQM_PER_AANA = 31.796;
export const SQM_PER_PAISA = 7.949;
export const SQM_PER_BIGHA = 6772.63;
export const SQM_PER_KATTHA = 338.63;
export const SQM_PER_DHUR = 16.93;
export const SQFT_PER_SQM = 10.7639104;

export function ropaniAanaToSqm(ropani = 0, aana = 0, paisa = 0): number {
  return ropani * SQM_PER_ROPANI + aana * SQM_PER_AANA + paisa * SQM_PER_PAISA;
}

export function bighaKatthaToSqm(bigha = 0, kattha = 0, dhur = 0): number {
  return bigha * SQM_PER_BIGHA + kattha * SQM_PER_KATTHA + dhur * SQM_PER_DHUR;
}

export function sqmToSqft(sqm: number): number {
  return sqm * SQFT_PER_SQM;
}

export function sqmToRopaniAanaString(sqm: number): string {
  if (!Number.isFinite(sqm) || sqm <= 0) return "0.00 Aana";
  const totalAana = sqm / SQM_PER_AANA;
  const roundedTenths = Math.round(totalAana * 10);
  if (roundedTenths >= 160) {
    const ropani = Math.floor(roundedTenths / 160);
    const aana = (roundedTenths - ropani * 160) / 10;
    return `${ropani} Ropani ${aana.toFixed(1)} Aana`;
  }
  return `${totalAana.toFixed(2)} Aana`;
}

export function sqmToKatthaString(sqm: number): string {
  if (!Number.isFinite(sqm) || sqm <= 0) return "0.00 Kattha";
  const totalKattha = sqm / SQM_PER_KATTHA;
  const roundedTenths = Math.round(totalKattha * 10);
  if (roundedTenths >= 200) {
    const bigha = Math.floor(roundedTenths / 200);
    const kattha = (roundedTenths - bigha * 200) / 10;
    return `${bigha} Bigha ${kattha.toFixed(1)} Kattha`;
  }
  return `${totalKattha.toFixed(2)} Kattha`;
}

export const NEPAL_DISTRICTS: readonly string[] = [
  "Achham",
  "Arghakhanchi",
  "Baglung",
  "Baitadi",
  "Bajhang",
  "Bajura",
  "Banke",
  "Bara",
  "Bardiya",
  "Bhaktapur",
  "Bhojpur",
  "Chitwan",
  "Dadeldhura",
  "Dailekh",
  "Dang",
  "Darchula",
  "Dhading",
  "Dhankuta",
  "Dhanusha",
  "Dolakha",
  "Dolpa",
  "Doti",
  "Eastern Rukum",
  "Gorkha",
  "Gulmi",
  "Humla",
  "Ilam",
  "Jajarkot",
  "Jhapa",
  "Jumla",
  "Kailali",
  "Kalikot",
  "Kanchanpur",
  "Kapilvastu",
  "Kaski",
  "Kathmandu",
  "Kavrepalanchok",
  "Khotang",
  "Lalitpur",
  "Lamjung",
  "Mahottari",
  "Makwanpur",
  "Manang",
  "Morang",
  "Mugu",
  "Mustang",
  "Myagdi",
  "Nawalpur",
  "Nuwakot",
  "Okhaldhunga",
  "Palpa",
  "Panchthar",
  "Parasi",
  "Parbat",
  "Parsa",
  "Pyuthan",
  "Ramechhap",
  "Rasuwa",
  "Rautahat",
  "Rolpa",
  "Rupandehi",
  "Salyan",
  "Sankhuwasabha",
  "Saptari",
  "Sarlahi",
  "Sindhuli",
  "Sindhupalchok",
  "Siraha",
  "Solukhumbu",
  "Sunsari",
  "Surkhet",
  "Syangja",
  "Tanahun",
  "Taplejung",
  "Terhathum",
  "Udayapur",
  "Western Rukum",
] as const;
