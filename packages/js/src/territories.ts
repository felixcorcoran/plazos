import { MUNICIPALITIES, TERRITORIES } from "./data.generated.js";
import { PlazosError } from "./errors.js";
import type { Language, Municipality, Territory, Warning } from "./types.js";

const BY_CODE = new Map<string, Territory>(TERRITORIES.map((t) => [t.code, t]));
const MUNICIPALITY_NAMES = new Map<string, string>(
  MUNICIPALITIES.map((m) => [m.code, m.name]),
);

/**
 * The municipalities whose names are in the data, with their INE code, for
 * choosing one by name: today the 785 of Andalucía.
 */
export function municipalities(): readonly Municipality[] {
  return MUNICIPALITIES;
}

/**
 * INE province (first two digits of a municipality code) to its community.
 * Lets "INE-29067" (Málaga) use Andalucía's and the national calendar.
 */
const PROVINCE_TO_REGION: Readonly<Record<string, string>> = {
  "01": "ES-PV", "02": "ES-CM", "03": "ES-VC", "04": "ES-AN", "05": "ES-CL",
  "06": "ES-EX", "07": "ES-IB", "08": "ES-CT", "09": "ES-CL", "10": "ES-EX",
  "11": "ES-AN", "12": "ES-VC", "13": "ES-CM", "14": "ES-AN", "15": "ES-GA",
  "16": "ES-CM", "17": "ES-CT", "18": "ES-AN", "19": "ES-CM", "20": "ES-PV",
  "21": "ES-AN", "22": "ES-AR", "23": "ES-AN", "24": "ES-CL", "25": "ES-CT",
  "26": "ES-RI", "27": "ES-GA", "28": "ES-MD", "29": "ES-AN", "30": "ES-MC",
  "31": "ES-NC", "32": "ES-GA", "33": "ES-AS", "34": "ES-CL", "35": "ES-CN",
  "36": "ES-GA", "37": "ES-CL", "38": "ES-CN", "39": "ES-CB", "40": "ES-CL",
  "41": "ES-AN", "42": "ES-CL", "43": "ES-CT", "44": "ES-AR", "45": "ES-CM",
  "46": "ES-VC", "47": "ES-CL", "48": "ES-PV", "49": "ES-CL", "50": "ES-AR",
  "51": "ES-CE", "52": "ES-ML",
}; // prettier-ignore

/** A territory asked about, and every territory it belongs to. */
export interface Place {
  code: string;
  /** The code itself, then its parent, up to "ES". */
  chain: readonly string[];
}

function chainOf(code: string): string[] {
  const chain: string[] = [];
  for (let at: string | null = code; at; at = BY_CODE.get(at)?.parent ?? null) {
    chain.push(at);
  }
  return chain;
}

export function resolvePlaces(
  codes: readonly string[],
  language: Language,
): { places: Place[]; warnings: Warning[] } {
  if (!Array.isArray(codes) || codes.length === 0) {
    throw new PlazosError(
      "no-territory",
      'Give at least one territory, such as ["ES-AN"] (decisión 0006).',
    );
  }
  const places: Place[] = [];
  const warnings: Warning[] = [];
  for (const code of new Set(codes)) {
    if (BY_CODE.has(code)) {
      places.push({ code, chain: chainOf(code) });
      if (code === "ES-CN") warnings.push(islandWarning(language));
      continue;
    }
    const municipality = /^INE-(\d{2})\d{3}$/.exec(code);
    const region = municipality
      ? PROVINCE_TO_REGION[municipality[1]!]
      : undefined;
    if (!region) {
      throw new PlazosError(
        "unknown-territory",
        `Unknown territory ${JSON.stringify(code)}. Use a community such as "ES-AN", an island ` +
          'such as "ES-CN-TF", or a municipality as "INE-" and its five-digit INE code.',
      );
    }
    places.push({ code, chain: [code, ...chainOf(region)] });
    if (region === "ES-CN") warnings.push(islandWarning(language));
  }
  return { places, warnings };
}

/** "Andalucía", "Málaga"; a municipality not in the data keeps its code. */
export function territoryName(code: string): string {
  return BY_CODE.get(code)?.name ?? MUNICIPALITY_NAMES.get(code) ?? code;
}

function islandWarning(language: Language): Warning {
  return {
    code: "island-not-given",
    text:
      language === "es"
        ? 'En Canarias cada isla tiene su festivo: indica la isla, por ejemplo "ES-CN-TF", para tenerlo en cuenta.'
        : 'In the Canary Islands each island has its own holiday: give the island, such as "ES-CN-TF", to count it.',
  };
}
