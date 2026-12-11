// The starter list of Bangladesh's institutions, loaded by `npm run db`.
//
// Universities follow the University Grants Commission (UGC) lists, with the
// new names some public universities got in 2024–25. Polytechnics are the
// government diploma institutes. Colleges, schools and medical colleges are a
// short list of well-known ones: anyone can ask to add theirs, and an admin
// can correct any name, type or city on the admin's Institutions page.
//
// Each line: name | short name | type | city
// Types: pub (public university), pvt (private university), intl
// (international university), poly (polytechnic / diploma), med (medical or
// dental college), col (college), sch (school)

import { INSTITUTION_TYPES, type InstitutionType } from "@/lib/institutionTypes";

export { INSTITUTION_TYPES, type InstitutionType };

const TYPE: Record<string, InstitutionType> = {
  pub: "public_university",
  pvt: "private_university",
  intl: "international_university",
  poly: "polytechnic",
  med: "medical_college",
  col: "college",
  sch: "school",
};

const LIST = `
University of Dhaka | DU | pub | Dhaka
University of Rajshahi | RU | pub | Rajshahi
Bangladesh Agricultural University | BAU | pub | Mymensingh
Bangladesh University of Engineering & Technology | BUET | pub | Dhaka
University of Chittagong | CU | pub | Chattogram
Jahangirnagar University | JU | pub | Savar
Islamic University, Bangladesh | IU | pub | Kushtia
Shahjalal University of Science and Technology | SUST | pub | Sylhet
Khulna University | KU | pub | Khulna
National University | NU | pub | Gazipur
Bangladesh Open University | BOU | pub | Gazipur
Bangladesh Medical University | BMU | pub | Dhaka
Gazipur Agricultural University | GAU | pub | Gazipur
Hajee Mohammad Danesh Science and Technology University | HSTU | pub | Dinajpur
Mawlana Bhashani Science and Technology University | MBSTU | pub | Tangail
Patuakhali Science and Technology University | PSTU | pub | Patuakhali
Sher-e-Bangla Agricultural University | SAU | pub | Dhaka
Chittagong University of Engineering & Technology | CUET | pub | Chattogram
Rajshahi University of Engineering & Technology | RUET | pub | Rajshahi
Khulna University of Engineering & Technology | KUET | pub | Khulna
Dhaka University of Engineering & Technology | DUET | pub | Gazipur
Noakhali Science and Technology University | NSTU | pub | Noakhali
Jagannath University | JnU | pub | Dhaka
Comilla University | CoU | pub | Cumilla
Jatiya Kabi Kazi Nazrul Islam University | JKKNIU | pub | Mymensingh
Chattogram Veterinary and Animal Sciences University | CVASU | pub | Chattogram
Sylhet Agricultural University | SyAU | pub | Sylhet
Jashore University of Science and Technology | JUST | pub | Jashore
Pabna University of Science and Technology | PUST | pub | Pabna
Begum Rokeya University, Rangpur | BRUR | pub | Rangpur
Bangladesh University of Professionals | BUP | pub | Dhaka
Gopalganj Science and Technology University | GSTU | pub | Gopalganj
Bangladesh University of Textiles | BUTEX | pub | Dhaka
University of Barishal | BU | pub | Barishal
Rangamati Science and Technology University | RMSTU | pub | Rangamati
Bangladesh Maritime University | BMU-Maritime | pub | Dhaka
Islamic Arabic University | IAU | pub | Dhaka
Chittagong Medical University | CMU | pub | Chattogram
Rajshahi Medical University | RMU | pub | Rajshahi
Rabindra University, Bangladesh | RUB | pub | Sirajganj
Digital University, Bangladesh | DUB | pub | Gazipur
Khulna Agricultural University | KAU | pub | Khulna
Jamalpur Science and Technology University | JSTU | pub | Jamalpur
Netrokona University | NeU | pub | Netrokona
Sylhet Medical University | SMU | pub | Sylhet
Aviation and Aerospace University, Bangladesh | AAUB | pub | Lalmonirhat
Chandpur Science and Technology University | CSTU | pub | Chandpur
Kishoreganj University | KiU | pub | Kishoreganj
Habiganj Agricultural University | HAU | pub | Habiganj
Khulna Medical University | KMU | pub | Khulna
Kurigram Agricultural University | KuAU | pub | Kurigram
Sunamganj Science and Technology University | SSTU | pub | Sunamganj
Pirojpur Science and Technology University | PRSTU | pub | Pirojpur
Naogaon University | NaU | pub | Naogaon
Dhaka Central University | DCU | pub | Dhaka
Islamic University of Technology | IUT | intl | Gazipur
Asian University for Women | AUW | intl | Chattogram
North South University | NSU | pvt | Dhaka
BRAC University | BRACU | pvt | Dhaka
Independent University, Bangladesh | IUB | pvt | Dhaka
United International University | UIU | pvt | Dhaka
American International University-Bangladesh | AIUB | pvt | Dhaka
East West University | EWU | pvt | Dhaka
Ahsanullah University of Science and Technology | AUST | pvt | Dhaka
Daffodil International University | DIU | pvt | Dhaka
University of Liberal Arts Bangladesh | ULAB | pvt | Dhaka
University of Asia Pacific | UAP | pvt | Dhaka
Bangladesh University of Business and Technology | BUBT | pvt | Dhaka
Southeast University | SEU | pvt | Dhaka
Stamford University Bangladesh | SUB-Stamford | pvt | Dhaka
State University of Bangladesh | SUB | pvt | Dhaka
Green University of Bangladesh | GUB | pvt | Dhaka
Eastern University | EU | pvt | Dhaka
Uttara University | UU | pvt | Dhaka
Northern University Bangladesh | NUB | pvt | Dhaka
Manarat International University | MIU | pvt | Dhaka
Prime University | PU | pvt | Dhaka
Primeasia University | PAU | pvt | Dhaka
Bangladesh University | BU-Dhaka | pvt | Dhaka
Dhaka International University | DIU-Dhaka | pvt | Dhaka
Asian University of Bangladesh | AUB | pvt | Dhaka
Atish Dipankar University of Science and Technology | ADUST | pvt | Dhaka
The Millennium University | TMU | pvt | Dhaka
Presidency University | PrU | pvt | Dhaka
University of Development Alternative | UODA | pvt | Dhaka
World University of Bangladesh | WUB | pvt | Dhaka
Shanto-Mariam University of Creative Technology | SMUCT | pvt | Dhaka
The People's University of Bangladesh | PUB | pvt | Dhaka
Royal University of Dhaka | RUD | pvt | Dhaka
City University | CityU | pvt | Dhaka
BGMEA University of Fashion & Technology | BUFT | pvt | Dhaka
Bangladesh University of Health Sciences | BUHS | pvt | Dhaka
Gono Bishwabidyalay | GB | pvt | Savar
Victoria University of Bangladesh | VUB | pvt | Dhaka
European University of Bangladesh | EUB | pvt | Dhaka
Fareast International University | FIU | pvt | Dhaka
Canadian University of Bangladesh | CUB | pvt | Dhaka
Central Women's University | CWU | pvt | Dhaka
Notre Dame University Bangladesh | NDUB | pvt | Dhaka
University of Information Technology and Sciences | UITS | pvt | Dhaka
University of South Asia | USA | pvt | Dhaka
International University of Business Agriculture and Technology | IUBAT | pvt | Dhaka
ASA University Bangladesh | ASAUB | pvt | Dhaka
International Standard University | ISU | pvt | Dhaka
Bangladesh Islami University | BIU | pvt | Dhaka
Anwer Khan Modern University | AKMU | pvt | Dhaka
Sonargaon University | SU | pvt | Dhaka
Tagore University of Creative Arts | TUCA | pvt | Dhaka
German University Bangladesh | GUB-Gazipur | pvt | Gazipur
Hamdard University Bangladesh | HUB | pvt | Munshiganj
Ranada Prasad Shaha University | RPSU | pvt | Narayanganj
University of Skill Enrichment and Technology | USET | pvt | Narayanganj
NPI University of Bangladesh | NPIUB | pvt | Manikganj
Microland University of Science and Technology | MUST | pvt | Dhaka
Leading University | LU | pvt | Sylhet
Metropolitan University | MU | pvt | Sylhet
North East University Bangladesh | NEUB | pvt | Sylhet
Sylhet International University | SIU | pvt | Sylhet
Premier University | PU-Ctg | pvt | Chattogram
International Islamic University Chittagong | IIUC | pvt | Chattogram
University of Science and Technology Chittagong | USTC | pvt | Chattogram
East Delta University | EDU | pvt | Chattogram
Southern University Bangladesh | SUB-Ctg | pvt | Chattogram
BGC Trust University Bangladesh | BGCTUB | pvt | Chattogram
Chittagong Independent University | CIU | pvt | Chattogram
Port City International University | PCIU | pvt | Chattogram
University of Creative Technology Chittagong | UCTC | pvt | Chattogram
Cox's Bazar International University | CBIU | pvt | Cox's Bazar
Bandarban University | BbU | pvt | Bandarban
Feni University | FU | pvt | Feni
Britannia University | BrU | pvt | Cumilla
CCN University of Science and Technology | CCNUST | pvt | Cumilla
Bangladesh Army International University of Science and Technology | BAIUST | pvt | Cumilla
University of Brahmanbaria | UoB | pvt | Brahmanbaria
Ishakha International University | IIU | pvt | Kishoreganj
Varendra University | VU | pvt | Rajshahi
North Bengal International University | NBIU | pvt | Rajshahi
Rajshahi Science & Technology University | RSTU | pvt | Natore
Bangladesh Army University of Engineering & Technology | BAUET | pvt | Natore
Ahsania Mission University of Science and Technology | AMUST | pvt | Rajshahi
Pundra University of Science & Technology | PUST-Bogura | pvt | Bogura
Khwaja Yunus Ali University | KYAU | pvt | Sirajganj
Exim Bank Agricultural University Bangladesh | EBAUB | pvt | Chapainawabganj
Bangladesh Army University of Science and Technology | BAUST | pvt | Saidpur
Teesta University | TU | pvt | Rangpur
Northern University of Business and Technology Khulna | NUBTK | pvt | Khulna
Khulna Khan Bahadur Ahsanullah University | KKBAU | pvt | Khulna
North Western University | NWU | pvt | Khulna
First Capital University of Bangladesh | FCUB | pvt | Chuadanga
Rabindra Maitree University | RMU-Kushtia | pvt | Kushtia
Global University Bangladesh | GUB-Barishal | pvt | Barishal
University of Global Village | UGV | pvt | Barishal
Trust University, Barishal | TUB | pvt | Barishal
Times University Bangladesh | TUB-Faridpur | pvt | Faridpur
ZH Sikder University of Science and Technology | ZHSUST | pvt | Shariatpur
Dhaka Polytechnic Institute | DPI | poly | Dhaka
Dhaka Mohila Polytechnic Institute | DMPI | poly | Dhaka
Graphic Arts Institute | GAI | poly | Dhaka
Bangladesh Institute of Glass and Ceramics | BIGC | poly | Dhaka
Chittagong Polytechnic Institute | CPI | poly | Chattogram
Chittagong Mohila Polytechnic Institute | CMPI | poly | Chattogram
Rajshahi Polytechnic Institute | RPI | poly | Rajshahi
Rajshahi Mohila Polytechnic Institute | RMPI | poly | Rajshahi
Khulna Polytechnic Institute | KPI | poly | Khulna
Khulna Mohila Polytechnic Institute | KMPI | poly | Khulna
Sylhet Polytechnic Institute | SPI | poly | Sylhet
Sylhet Mohila Polytechnic Institute | SMPI | poly | Sylhet
Barishal Polytechnic Institute | BPI | poly | Barishal
Rangpur Polytechnic Institute | RgPI | poly | Rangpur
Mymensingh Polytechnic Institute | MPI | poly | Mymensingh
Bogura Polytechnic Institute | BgPI | poly | Bogura
Cumilla Polytechnic Institute | CuPI | poly | Cumilla
Kushtia Polytechnic Institute | KuPI | poly | Kushtia
Jashore Polytechnic Institute | JPI | poly | Jashore
Dinajpur Polytechnic Institute | DjPI | poly | Dinajpur
Faridpur Polytechnic Institute | FPI | poly | Faridpur
Pabna Polytechnic Institute | PPI | poly | Pabna
Tangail Polytechnic Institute | TPI | poly | Tangail
Feni Polytechnic Institute | FePI | poly | Feni
Bhola Polytechnic Institute | BhPI | poly | Bhola
Patuakhali Polytechnic Institute | PtPI | poly | Patuakhali
Sirajganj Polytechnic Institute | SgPI | poly | Sirajganj
Chapainawabganj Polytechnic Institute | CNPI | poly | Chapainawabganj
Moulvibazar Polytechnic Institute | MbPI | poly | Moulvibazar
Habiganj Polytechnic Institute | HPI | poly | Habiganj
Sunamganj Polytechnic Institute | SnPI | poly | Sunamganj
Narsingdi Polytechnic Institute | NPI-Narsingdi | poly | Narsingdi
Satkhira Polytechnic Institute | StPI | poly | Satkhira
Magura Polytechnic Institute | MgPI | poly | Magura
Jhenaidah Polytechnic Institute | JhPI | poly | Jhenaidah
Thakurgaon Polytechnic Institute | ThPI | poly | Thakurgaon
Kurigram Polytechnic Institute | KgPI | poly | Kurigram
Lakshmipur Polytechnic Institute | LPI | poly | Lakshmipur
Chandpur Polytechnic Institute | ChPI | poly | Chandpur
Brahmanbaria Polytechnic Institute | BbPI | poly | Brahmanbaria
Natore Polytechnic Institute | NtPI | poly | Natore
Naogaon Polytechnic Institute | NgPI | poly | Naogaon
Gaibandha Polytechnic Institute | GbPI | poly | Gaibandha
Bagerhat Polytechnic Institute | BhgPI | poly | Bagerhat
Barguna Polytechnic Institute | BrgPI | poly | Barguna
Sherpur Polytechnic Institute | ShPI | poly | Sherpur
Shariatpur Polytechnic Institute | SrPI | poly | Shariatpur
Narayanganj Polytechnic Institute | NgjPI | poly | Narayanganj
Bangladesh Sweden Polytechnic Institute | BSPI | poly | Kaptai
Bangladesh Survey Institute | BSI | poly | Cumilla
Dhaka Medical College | DMC | med | Dhaka
Sir Salimullah Medical College | SSMC | med | Dhaka
Shaheed Suhrawardy Medical College | ShSMC | med | Dhaka
Dhaka Dental College | DDC | med | Dhaka
Armed Forces Medical College | AFMC | med | Dhaka
Mymensingh Medical College | MMC | med | Mymensingh
Chittagong Medical College | CMC | med | Chattogram
Rajshahi Medical College | RMC | med | Rajshahi
Sylhet MAG Osmani Medical College | SOMC | med | Sylhet
Sher-e-Bangla Medical College | SBMC | med | Barishal
Rangpur Medical College | RpMC | med | Rangpur
Khulna Medical College | KMC | med | Khulna
Cumilla Medical College | CuMC | med | Cumilla
Shaheed Ziaur Rahman Medical College | SZMC | med | Bogura
Dhaka College | DC | col | Dhaka
Notre Dame College | NDC | col | Dhaka
Holy Cross College | HCC | col | Dhaka
Dhaka City College | DCC | col | Dhaka
Eden Mohila College | EMC | col | Dhaka
Government Titumir College | GTC | col | Dhaka
Kabi Nazrul Government College | KNGC | col | Dhaka
Government Bangla College | GBC | col | Dhaka
Begum Badrunnesa Government Girls' College | BBGGC | col | Dhaka
Government Shaheed Suhrawardy College | GSSC | col | Dhaka
Dhaka Commerce College | DCoC | col | Dhaka
Adamjee Cantonment College | ACC | col | Dhaka
BAF Shaheen College Dhaka | BAFSD | col | Dhaka
Dhaka Imperial College | DIC | col | Dhaka
Milestone College | MC | col | Dhaka
Dhaka Residential Model College | DRMC | col | Dhaka
Rajuk Uttara Model College | RUMC | col | Dhaka
Viqarunnisa Noon School and College | VNSC | col | Dhaka
Ideal School and College | ISC | col | Dhaka
Mymensingh Engineering College | MEC | col | Mymensingh
Faridpur Engineering College | FEC | col | Faridpur
Barishal Engineering College | BEC | col | Barishal
Sylhet Engineering College | SEC | col | Sylhet
Chittagong College | CC | col | Chattogram
Government Hazi Muhammad Mohsin College | GHMMC | col | Chattogram
Chattogram Cantonment Public College | CCPC | col | Chattogram
Rajshahi College | RC | col | Rajshahi
Carmichael College | CaC | col | Rangpur
Murari Chand College | MCC | col | Sylhet
Brajamohan College | BMC | col | Barishal
Ananda Mohan College | AMC | col | Mymensingh
Government Azizul Haque College | GAHC | col | Bogura
Cumilla Victoria Government College | CVGC | col | Cumilla
Government Brajalal College | GBLC | col | Khulna
Michael Madhusudan College | MMDC | col | Jashore
Government Edward College | GEC | col | Pabna
St. Joseph Higher Secondary School | SJHSS | sch | Dhaka
St. Gregory's High School | SGHS | sch | Dhaka
Motijheel Government Boys' High School | MGBHS | sch | Dhaka
Government Laboratory High School | GLHS | sch | Dhaka
Udayan Higher Secondary School | UHSS | sch | Dhaka
Monipur High School | MHS | sch | Dhaka
Chittagong Collegiate School | CCS | sch | Chattogram
Rajshahi Collegiate School | RCS | sch | Rajshahi
Sylhet Government Pilot High School | SGPHS | sch | Sylhet
Khulna Zilla School | KZS | sch | Khulna
Mymensingh Zilla School | MZS | sch | Mymensingh
`;

export type SeedInstitution = { uid: string; name: string; shortName: string; type: InstitutionType; city: string };

// The ids shops already use for the first seven universities stay the same
const KEPT_IDS: Record<string, string> = {
  NSU: "nsu",
  BRACU: "brac",
  IUB: "iub",
  UIU: "uiu",
  AIUB: "aiub",
  DU: "du",
  BUET: "buet",
};

export const INSTITUTIONS: SeedInstitution[] = LIST.trim()
  .split("\n")
  .map((line) => {
    const [name, shortName, type, city] = line.split("|").map((part) => part.trim());
    const uid = KEPT_IDS[shortName] ?? shortName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    return { uid, name, shortName: shortName.replace(/-.*$/, ""), type: TYPE[type], city };
  });
