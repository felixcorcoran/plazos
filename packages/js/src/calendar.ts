import { CALENDARS } from "./data.generated.js";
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

  if (rules.extra.has(day)) return { kind: "extra", text: t.extra };
  return null;
}
