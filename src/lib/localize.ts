import { MAIN_CATEGORIES } from "@/data/categoriesData";
import type { Language, TranslationSchema } from "@/data/translations";

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");

const tokens = (value: string) => normalize(value).split(" ").filter((part) => part.length > 2);

const COLOR_LABELS_DE: Record<string, string> = {
  "All Colors": "Alle Farben",
  "Titanium Gray": "Titan-Grau",
  "Midnight Black": "Mitternachtsschwarz",
  "Mineral Silver": "Mineralsilber",
  "Arctic White": "Arktisweiss",
  "Space Black": "Space Black",
  "Navy Blue": "Marineblau",
  Gold: "Gold",
};

const CATEGORY_LABELS_DE: Record<string, string> = {
  All: "Alle",
  Electronics: "Elektronik",
  Audio: "Audio",
  Furniture: "Möbel",
  "Drones & Cameras": "Drohnen & Kameras",
  "Home & Kitchen": "Haushalt & Küche",
  "Fashion & Apparel": "Mode & Bekleidung",
};

/** Exact service titles / roles returned by the API (seed + common variants). */
const SERVICE_LABELS_DE: Record<string, string> = {
  "Maler & Gipser (Painter & Plasterer)": "Maler & Gipser",
  "Sanitär & Rohrreinigung (Plumbing)": "Sanitär & Rohrreinigung",
  "Fenster- & Gebäudereinigung (Cleaning)": "Fenster- & Gebäudereinigung",
  "Automechaniker & Service (Auto Mechanic)": "Automechaniker & Service",
  "Schreiner & Möbelmontage (Carpenter & Assembly)": "Schreiner & Möbelmontage",
  "Gartenbau & Pflege (Gardening)": "Gartenbau & Pflege",
  "Fahrlehrer (Driving Instructor)": "Fahrlehrer",
  "Sprachunterricht (Language Lessons)": "Sprachunterricht",
  "Hochzeitsfotograf (Wedding Photographer)": "Hochzeitsfotograf",
  "Umzug & Möbeltransport (Moving & Disposal)": "Umzug & Möbeltransport",
  "Personal Trainer & Fitness Coach": "Fitnesstrainer & Coach",
  "Coiffeur & Hairstyling (Hairdresser)": "Coiffeur / Friseur",
  "Painter / Plasterer": "Maler / Gipser",
  "Painter & Plasterer": "Maler & Gipser",
  Painter: "Maler",
  Plumber: "Sanitär",
  Plumbing: "Sanitär",
  Cleaner: "Reinigung",
  Cleaning: "Reinigung",
  "Auto Mechanic / Car Care": "Automechaniker / Fahrzeugpflege",
  "Auto Mechanic": "Automechaniker",
  "Carpenter / Joiner / Kitchen Fitter": "Schreiner / Zimmermann / Küchenmonteur",
  "Gardening / Landscape Maintenance": "Gartenbau / Landschaftspflege",
  "Driving Instructor": "Fahrlehrer",
  "Language Lessons": "Sprachunterricht",
  "Wedding Photography": "Hochzeitsfotografie",
  "Wedding Photographer": "Hochzeitsfotograf",
  "Moving, Disposal, Furniture Assembly": "Umzug, Entsorgung, Möbelmontage",
  "Personal Trainer / Coach": "Fitnesstrainer / Coach",
  "Personal Trainer": "Fitnesstrainer",
  "Fitness Coach": "Fitnesstrainer",
  Hairdresser: "Coiffeur / Friseur",
  "Coiffeur & Hairstyling": "Coiffeur / Friseur",
  "Verified Service Partner": "Verifizierter Dienstleistungspartner",
  "Service provider": "Dienstleister",
  "Service Provider": "Dienstleister",
  Customer: "Kunde",
  Service: "Dienstleistung",
  General: "Allgemein",
  "Community Member": "Community-Mitglied",
};

const ROLE_LABELS: Record<Language, Record<string, string>> = {
  EN: {
    customer: "Customer",
    provider: "Service provider",
    seller: "Marketplace seller",
  },
  DE: {
    customer: "Kunde",
    provider: "Dienstleister",
    seller: "Marktplatz-Verkäufer",
  },
};

const CONDITION_KEYS: Record<string, keyof TranslationSchema["marketplace"]> = {
  "Brand New": "brandNew",
  "Like New": "likeNew",
  Refurbished: "refurbished",
  Good: "good",
};

const STATUS_LABELS_DE: Record<string, string> = {
  Available: "Verfügbar",
  Sold: "Verkauft",
  UnderReview: "In Prüfung",
  ACTIVE: "Aktiv",
  SOLD: "Verkauft",
  PENDING: "Ausstehend",
  APPROVED: "Freigegeben",
  REJECTED: "Abgelehnt",
};

const lookupExact = (value: string) => {
  if (SERVICE_LABELS_DE[value]) return SERVICE_LABELS_DE[value];
  const wanted = normalize(value);
  for (const [en, de] of Object.entries(SERVICE_LABELS_DE)) {
    if (normalize(en) === wanted) return de;
  }
  return undefined;
};

const matchSpecialization = (value: string) => {
  const wanted = normalize(value);
  const wantedTokens = new Set(tokens(value));

  let best: { score: number; label: string } | undefined;

  for (const category of MAIN_CATEGORIES) {
    for (const spec of category.specializations) {
      const en = normalize(spec.nameEn);
      const de = normalize(spec.nameDe);
      if (wanted === en || wanted === de) return spec.nameDe;
      if (wanted.includes(en) || en.includes(wanted) || wanted.includes(de) || de.includes(wanted)) {
        return spec.nameDe;
      }

      const enTokens = tokens(spec.nameEn);
      const overlap = enTokens.filter((token) => wantedTokens.has(token)).length;
      const score = enTokens.length ? overlap / enTokens.length : 0;
      if (score >= 0.6 && (!best || score > best.score)) {
        best = { score, label: spec.nameDe };
      }
    }
  }

  return best?.label;
};

/** Drop trailing English parentheticals: "Fahrlehrer (Driving Instructor)" -> "Fahrlehrer". */
const stripEnglishParenthetical = (value: string) =>
  value
    .replace(/\s*\(([^)]*)\)\s*$/g, (_, inner: string) => {
      const germanChars = /[äöüÄÖÜß]/.test(inner);
      const mostlyAscii = /^[\w\s,&/\-]+$/.test(inner);
      return germanChars || !mostlyAscii ? ` (${inner})` : "";
    })
    .trim();

/** "Schreiner & Möbelmontage (Carpenter & Assembly)" -> "Carpenter & Assembly". */
const extractEnglishParenthetical = (value: string) => {
  const match = value.match(/\(([^)]+)\)\s*$/);
  if (!match) return undefined;
  const inner = match[1].trim();
  const germanChars = /[äöüÄÖÜß]/.test(inner);
  const mostlyAscii = /^[\w\s,&/\-]+$/.test(inner);
  if (germanChars || !mostlyAscii) return undefined;
  return inner;
};

const matchSpecializationEn = (value: string) => {
  const wanted = normalize(value);
  const stripped = normalize(stripEnglishParenthetical(value));
  const englishInner = extractEnglishParenthetical(value);
  const englishNorm = englishInner ? normalize(englishInner) : "";

  for (const category of MAIN_CATEGORIES) {
    for (const spec of category.specializations) {
      const en = normalize(spec.nameEn);
      const de = normalize(spec.nameDe);
      if (wanted === en || englishNorm === en || stripped === en) return spec.nameEn;
      if (wanted === de || stripped === de) return spec.nameEn;
      if (englishNorm && (englishNorm.includes(en) || en.includes(englishNorm))) return spec.nameEn;
    }
  }
  return undefined;
};

export function localizeColor(color: string, language: Language) {
  if (language !== "DE") return color;
  return COLOR_LABELS_DE[color] || color;
}

export function localizeMarketplaceCategory(category: string, language: Language) {
  if (language !== "DE") return category;
  return CATEGORY_LABELS_DE[category] || category;
}

export function localizeCondition(condition: string, language: Language, t: TranslationSchema) {
  const key = CONDITION_KEYS[condition];
  if (key) return t.marketplace[key] as string;
  if (language === "DE") return STATUS_LABELS_DE[condition] || condition;
  return condition;
}

export function localizeStatus(status: string, language: Language, t?: TranslationSchema) {
  if (language !== "DE") {
    if (status === "Sold" && t) return t.marketplace.soldOut;
    return status;
  }
  if (status === "Sold" && t) return t.marketplace.soldOut;
  return STATUS_LABELS_DE[status] || status;
}

/** Booking workflow statuses shown on customer/provider booking cards. */
export function localizeBookingStatus(
  status: string | undefined,
  language: Language,
  t: TranslationSchema,
) {
  const key = (status || "pending").toLowerCase();
  if (key === "confirmed") return t.bookings.confirmedTab;
  if (key === "completed") return t.bookings.completedTab;
  if (key === "cancelled") return t.bookings.cancelledTab;
  if (key === "pending") return t.bookings.pendingTab;
  if (language === "DE") {
    if (key === "accepted") return "Angenommen";
    if (key === "rejected") return "Abgelehnt";
  }
  if (key === "accepted") return "Accepted";
  if (key === "rejected") return "Rejected";
  return status || t.bookings.pendingTab;
}

/** Convert English AM/PM booking slots to German 24h labels when needed. */
export function localizeTimeSlot(slot: string | undefined, language: Language) {
  if (!slot) return "";
  if (language !== "DE") return slot;
  const map: Record<string, string> = {
    "09:00 AM - 11:00 AM": "09:00 – 11:00 Uhr",
    "11:30 AM - 01:30 PM": "11:30 – 13:30 Uhr",
    "02:00 PM - 04:00 PM": "14:00 – 16:00 Uhr",
    "04:30 PM - 06:30 PM": "16:30 – 18:30 Uhr",
    "07:00 PM - 09:00 PM": "19:00 – 21:00 Uhr",
  };
  if (map[slot]) return map[slot];
  return slot
    .replace(/\bAM\b/gi, "Uhr")
    .replace(/\bPM\b/gi, "Uhr")
    .replace(/\s*-\s*/g, " – ");
}

export function localizeRole(role: string | undefined, language: Language) {
  if (!role) return ROLE_LABELS[language].customer;
  const mapped = ROLE_LABELS[language][role];
  if (mapped) return mapped;
  if (language === "DE") return lookupExact(role) || role;
  return role;
}

export function localizeServiceCategory(category: string | undefined, language: Language) {
  if (!category) return language === "DE" ? "Allgemein" : "General";
  if (language !== "DE") return category;
  const wanted = normalize(category);
  const match = MAIN_CATEGORIES.find((item) =>
    [item.nameEn, item.nameDe, item.key].some((name) => normalize(name) === wanted),
  );
  if (match) return match.nameDe;
  return CATEGORY_LABELS_DE[category] || category;
}

/**
 * Show one language only for bilingual seed titles like
 * "Schreiner & Möbelmontage (Carpenter & Assembly)".
 */
export function localizeServiceTitle(title: string | undefined, language: Language) {
  if (!title) return language === "DE" ? "Dienstleistung" : "Service";

  if (language === "DE") {
    const exact = lookupExact(title);
    if (exact) return exact;

    const specialization = matchSpecialization(title);
    if (specialization) return specialization;

    return stripEnglishParenthetical(title) || title;
  }

  // English UI: never show "German (English)" — prefer English only.
  const englishPart = extractEnglishParenthetical(title);
  if (englishPart) return englishPart;

  const specializationEn = matchSpecializationEn(title);
  if (specializationEn) return specializationEn;

  // Exact bilingual keys map to DE labels; invert via parenthetical already handled above.
  // Known DE-only seed titles without parentheses.
  for (const [bilingual, deOnly] of Object.entries(SERVICE_LABELS_DE)) {
    if (normalize(title) === normalize(deOnly) || normalize(title) === normalize(bilingual)) {
      const fromParen = extractEnglishParenthetical(bilingual);
      if (fromParen) return fromParen;
    }
  }

  return title;
}
