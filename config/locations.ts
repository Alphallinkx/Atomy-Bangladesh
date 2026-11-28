import type { Locale } from "../i18n/routing";

export const districts = {
  bagerhat: ["Bagerhat", "বাগেরহাট"],
  bandarban: ["Bandarban", "বান্দরবান"],
  barguna: ["Barguna", "বরগুনা"],
  barishal: ["Barishal", "বরিশাল"],
  bhola: ["Bhola", "ভোলা"],
  bogura: ["Bogura", "বগুড়া"],
  brahmanbaria: ["Brahmanbaria", "ব্রাহ্মণবাড়িয়া"],
  chandpur: ["Chandpur", "চাঁদপুর"],
  chapainawabganj: ["Chapainawabganj", "চাঁপাইনবাবগঞ্জ"],
  chattogram: ["Chattogram", "চট্টগ্রাম"],
  chuadanga: ["Chuadanga", "চুয়াডাঙ্গা"],
  comilla: ["Cumilla", "কুমিল্লা"],
  coxsbazar: ["Cox’s Bazar", "কক্সবাজার"],
  dhaka: ["Dhaka", "ঢাকা"],
  dinajpur: ["Dinajpur", "দিনাজপুর"],
  faridpur: ["Faridpur", "ফরিদপুর"],
  feni: ["Feni", "ফেনী"],
  gaibandha: ["Gaibandha", "গাইবান্ধা"],
  gazipur: ["Gazipur", "গাজীপুর"],
  gopalganj: ["Gopalganj", "গোপালগঞ্জ"],
  habiganj: ["Habiganj", "হবিগঞ্জ"],
  jamalpur: ["Jamalpur", "জামালপুর"],
  jashore: ["Jashore", "যশোর"],
  jhalokati: ["Jhalokati", "ঝালকাঠি"],
  jhenaidah: ["Jhenaidah", "ঝিনাইদহ"],
  joypurhat: ["Joypurhat", "জয়পুরহাট"],
  khagrachhari: ["Khagrachhari", "খাগড়াছড়ি"],
  khulna: ["Khulna", "খুলনা"],
  kishoreganj: ["Kishoreganj", "কিশোরগঞ্জ"],
  kurigram: ["Kurigram", "কুড়িগ্রাম"],
  kushtia: ["Kushtia", "কুষ্টিয়া"],
  lakshmipur: ["Lakshmipur", "লক্ষ্মীপুর"],
  lalmonirhat: ["Lalmonirhat", "লালমনিরহাট"],
  madaripur: ["Madaripur", "মাদারীপুর"],
  magura: ["Magura", "মাগুরা"],
  manikganj: ["Manikganj", "মানিকগঞ্জ"],
  meherpur: ["Meherpur", "মেহেরপুর"],
  moulvibazar: ["Moulvibazar", "মৌলভীবাজার"],
  munshiganj: ["Munshiganj", "মুন্সিগঞ্জ"],
  mymensingh: ["Mymensingh", "ময়মনসিংহ"],
  naogaon: ["Naogaon", "নওগাঁ"],
  narail: ["Narail", "নড়াইল"],
  narayanganj: ["Narayanganj", "নারায়ণগঞ্জ"],
  narsingdi: ["Narsingdi", "নরসিংদী"],
  natore: ["Natore", "নাটোর"],
  netrokona: ["Netrokona", "নেত্রকোনা"],
  nilphamari: ["Nilphamari", "নীলফামারী"],
  noakhali: ["Noakhali", "নোয়াখালী"],
  pabna: ["Pabna", "পাবনা"],
  panchagarh: ["Panchagarh", "পঞ্চগড়"],
  patuakhali: ["Patuakhali", "পটুয়াখালী"],
  pirojpur: ["Pirojpur", "পিরোজপুর"],
  rajbari: ["Rajbari", "রাজবাড়ী"],
  rajshahi: ["Rajshahi", "রাজশাহী"],
  rangamati: ["Rangamati", "রাঙামাটি"],
  rangpur: ["Rangpur", "রংপুর"],
  satkhira: ["Satkhira", "সাতক্ষীরা"],
  shariatpur: ["Shariatpur", "শরীয়তপুর"],
  sherpur: ["Sherpur", "শেরপুর"],
  sirajganj: ["Sirajganj", "সিরাজগঞ্জ"],
  sunamganj: ["Sunamganj", "সুনামগঞ্জ"],
  sylhet: ["Sylhet", "সিলেট"],
  tangail: ["Tangail", "টাঙ্গাইল"],
  thakurgaon: ["Thakurgaon", "ঠাকুরগাঁও"],
} as const;

const legacyNames: Record<string, string> = {
  chattogram: "Chittagong",
  comilla: "Comilla",
  barishal: "Barisal",
  jashore: "Jessore",
  bogura: "Bogra",
};
// ISO 3166-1 alpha-2 codes. Intl.DisplayNames supplies the localized names.
const countryCodes = new Set(
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW".split(
    " ",
  ),
);

export type LocationOption = {
  value: string;
  label: string;
  search?: string;
  flag?: string;
};

export function districtExists(value: string): value is keyof typeof districts {
  return Object.hasOwn(districts, value);
}

export function countryExists(value: string) {
  return countryCodes.has(value);
}

export function districtOptions(locale: Locale) {
  return Object.entries(districts)
    .map(([value, names]) => ({
      value,
      label: names[locale === "bn" ? 1 : 0],
      search: [...names, legacyNames[value]].filter(Boolean).join(" "),
    }))
    .sort((a, b) => a.label.localeCompare(b.label, locale));
}

export function countryOptions(locale: Locale): LocationOption[] {
  const local = new Intl.DisplayNames([locale], { type: "region" });
  const english = new Intl.DisplayNames(["en"], { type: "region" });
  return Array.from(countryCodes)
    .map((value) => ({
      value,
      label: local.of(value) ?? value,
      search: english.of(value),
      flag: String.fromCodePoint(
        ...Array.from(value, (letter) => 127397 + letter.charCodeAt(0)),
      ),
    }))
    .sort((a, b) =>
      a.value === "BD"
        ? -1
        : b.value === "BD"
          ? 1
          : a.label.localeCompare(b.label, locale),
    );
}
