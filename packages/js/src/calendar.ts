import { CALENDARS, LOCAL } from "./data.generated.js";
import type { DayNumber } from "./dates.js";
import { toDayNumber, toParts, weekday } from "./dates.js";
import { NoDataForYearError } from "./errors.js";
import { LAW, T } from "./messages.js";
import type { Place } from "./territories.js";
import { territoryName } from "./territories.js";
import type {
  CalendarDay,
  CalendarYear,
  Language,
  Reason,
  Regime,
  Source,
  Warning,
} from "./types.js";

export interface DayRules {
  regime: Regime;
  places: readonly Place[];
  extra: ReadonlySet<DayNumber>;
  urgent: boolean;
  language: Language;
}

const YEARS = new Map<number, CalendarYear>(CALENDARS.map((c) => [c.year, c]));
const DAYS = new Map<DayNumber, CalendarDay[]>();
for (const calendar of CALENDARS) {
  for (const day of calendar.days) {
    const n = toDayNumber(day.date);
    DAYS.set(n, [...(DAYS.get(n) ?? []), day]);
  }
}

/** Each municipality's local holidays, by day, with the bulletin they come from. */
const LOCAL_DAYS = new Map<DayNumber, { code: string; source: Source }[]>();
/** The years each municipality has local holidays for, and the communities with any. */
const LOCAL_YEARS = new Map<string, Set<number>>();
const LOCAL_REGIONS = new Set<string>();
for (const local of LOCAL) {
  LOCAL_REGIONS.add(local.region);
  for (const [code, { days, source }] of Object.entries(local.municipalities)) {
    if (!LOCAL_YEARS.has(code)) LOCAL_YEARS.set(code, new Set());
    LOCAL_YEARS.get(code)!.add(local.year);
    const cited = { id: source, ...(local.sources[source] ?? {}) };
    for (const date of days) {
      const n = toDayNumber(date);
      LOCAL_DAYS.set(n, [
        ...(LOCAL_DAYS.get(n) ?? []),
        { code, source: cited },
      ]);
    }
  }
}

export function availableYears(): number[] {
  return [...YEARS.keys()].sort((a, b) => a - b);
}

/**
 * Why a day does not count, or null if it does. A day is non-working if it
 * is non-working in any of the places (Ley 39/2015, art. 30.6).
 */
export function whyNonWorking(day: DayNumber, rules: DayRules): Reason | null {
  const [year, month, date] = toParts(day);
  if (!YEARS.has(year)) throw new NoDataForYearError(year, availableYears());
  const t = T[rules.language];
  const law = LAW[rules.regime];

  const dow = weekday(day);
  const weekend = { id: `${law.name}, ${law.nonWorking}`, url: law.url };
  if (dow === 6) return { kind: "saturday", text: t.saturday, source: weekend };
  if (dow === 7) return { kind: "sunday", text: t.sunday, source: weekend };

  if (rules.regime === "civil-procedure") {
    const lec = {
      id: "Ley de Enjuiciamiento Civil, art. 130.2",
      url: LAW["civil-procedure"].url,
    };
    if ((month === 12 && date >= 24) || (month === 1 && date <= 6)) {
      return { kind: "christmas", text: t.christmas, source: lec };
    }
    if (month === 8 && !rules.urgent)
      return { kind: "august", text: t.august, source: lec };
  }

  for (const entry of DAYS.get(day) ?? []) {
    const matched = new Set<string>();
    for (const place of rules.places) {
      const applies =
        place.chain.some((c) => entry.in.includes(c)) &&
        !place.chain.some((c) => entry.except?.includes(c));
      if (applies) {
        for (const c of place.chain) if (entry.in.includes(c)) matched.add(c);
      }
    }
    if (matched.size === 0) continue;
    const where = [...matched].map(territoryName).join(", ");
    const source = YEARS.get(year)!.sources[entry.source];
    return {
      kind: "holiday",
      text: entry.note
        ? `${t.holiday(where)}: ${entry.note}`
        : t.holiday(where),
      territories: [...matched],
      source: { id: entry.source, ...(source ?? {}) },
    };
  }

  // A municipality's local holidays (in Andalucía, the Orden of the
  // Consejería de Justicia makes them non-working for deadlines too).
  const local = (LOCAL_DAYS.get(day) ?? []).filter((entry) =>
    rules.places.some((place) => place.code === entry.code),
  );
  if (local.length > 0) {
    const codes = local.map((entry) => entry.code);
    return {
      kind: "holiday",
      text: `${t.holiday(codes.map(territoryName).join(", "))}: ${t.localHoliday}`,
      territories: codes,
      source: local[0]!.source,
    };
  }

  if (rules.extra.has(day)) return { kind: "extra", text: t.extra };
  return null;
}

/**
 * A warning for each municipality asked about whose local holidays are not in
 * the data for some year from `first` to `last`: those days may be missing.
 */
export function localWarnings(
  places: readonly Place[],
  first: number,
  last: number,
  language: Language,
): Warning[] {
  const warnings: Warning[] = [];
  for (const place of places) {
    if (!place.code.startsWith("INE-")) continue;
    const known = LOCAL_YEARS.get(place.code);
    const missing: number[] = [];
    for (let year = first; year <= last; year++) {
      if (!known?.has(year)) missing.push(year);
    }
    if (missing.length === 0) continue;
    // Where the community has local data, say which years are missing.
    const years = LOCAL_REGIONS.has(place.chain[1] ?? "") ? missing : [];
    warnings.push({
      code: "no-local-holidays",
      text: T[language].noLocalHolidays(territoryName(place.code), years),
    });
  }
  return warnings;
}
