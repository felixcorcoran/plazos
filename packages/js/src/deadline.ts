import type { DayNumber, IsoDate } from "./dates.js";
import {
  daysInMonth,
  fromParts,
  toDayNumber,
  toIsoDate,
  toParts,
} from "./dates.js";
import {
  availableYears,
  localWarnings,
  whyNonWorking,
  type DayRules,
} from "./calendar.js";
import { NoDataForYearError, PlazosError } from "./errors.js";
import { LAW, T, amountText } from "./messages.js";
import { resolvePlaces } from "./territories.js";
import type {
  CommonOptions,
  DayInfo,
  DeadlineOptions,
  DeadlineResult,
  Language,
  Reason,
  Step,
  Unit,
  Warning,
} from "./types.js";

const UNITS: readonly Unit[] = [
  "business-days",
  "calendar-days",
  "months",
  "years",
];
const MAX: Record<Unit, number> = {
  "business-days": 3660,
  "calendar-days": 3660,
  months: 1200,
  years: 100,
};

function rulesFor(options: CommonOptions): {
  rules: DayRules;
  warnings: Warning[];
} {
  if (
    options.regime !== "administrative" &&
    options.regime !== "civil-procedure"
  ) {
    throw new PlazosError(
      "invalid-regime",
      `Unknown regime ${JSON.stringify(options.regime)}: use "administrative" (Ley 39/2015) ` +
        'or "civil-procedure" (LEC). There is no default (decisión 0004).',
    );
  }
  const language: Language = options.language === "en" ? "en" : "es";
  const { places, warnings } = resolvePlaces(options.territories, language);
  const extra = new Set<DayNumber>(
    (options.extraNonWorkingDays ?? []).map(toDayNumber),
  );
  // An island given alongside its community makes the island warning moot.
  const hasIsland = places.some(
    (p) => p.chain.length > 2 && p.chain.includes("ES-CN"),
  );
  return {
    rules: {
      regime: options.regime,
      places,
      extra,
      urgent: options.regime === "civil-procedure" && options.urgent === true,
      language,
    },
    warnings: dedupe(
      warnings.filter((w) => !(hasIsland && w.code === "island-not-given")),
    ),
  };
}

function dedupe(warnings: Warning[]): Warning[] {
  const seen = new Set<string>();
  return warnings.filter((w) => !seen.has(w.text) && seen.add(w.text));
}

/**
 * When a deadline runs out: the last day to act, with every step explained
 * (decisión 0007).
 */
export function deadline(options: DeadlineOptions): DeadlineResult {
  const { rules, warnings } = rulesFor(options);
  const { amount, unit } = options;
  if (!UNITS.includes(unit)) {
    throw new PlazosError(
      "invalid-unit",
      `Unknown unit ${JSON.stringify(unit)}: use one of ${UNITS.join(", ")}.`,
    );
  }
  if (!Number.isInteger(amount) || amount < 1 || amount > MAX[unit]) {
    throw new PlazosError(
      "invalid-amount",
      `The amount must be a whole number from 1 to ${MAX[unit]} for ${unit}: got ${JSON.stringify(amount)}.`,
    );
  }

  const t = T[rules.language];
  const law = LAW[rules.regime];
  const from = toDayNumber(options.from);
  const steps: Step[] = [];
  const article =
    unit === "months" || unit === "years" ? law.startMonths : law.start;
  steps.push({
    kind: "start",
    date: options.from,
    text: t.start(
      options.from,
      amountText(amount, unit, rules.language),
      article,
    ),
    source: { id: `${law.name}, ${article}`, url: law.url },
  });

  let last: DayNumber;
  if (unit === "business-days") {
    let counted = 0;
    let day = from;
    while (counted < amount) {
      day += 1;
      const reason = whyNonWorking(day, rules);
      if (reason) {
        steps.push({
          kind: "skipped",
          date: toIsoDate(day),
          text: reason.text,
          reason,
        });
      } else {
        counted += 1;
        steps.push({
          kind: "counted",
          date: toIsoDate(day),
          text: t.counted(counted, amount),
          count: counted,
        });
      }
    }
    last = day;
  } else {
    let target: DayNumber;
    let why: string;
    if (unit === "calendar-days") {
      target = from + amount;
      why = t.targetDays(amountText(amount, unit, rules.language));
    } else {
      const [year, month, day] = toParts(from);
      const months = unit === "months" ? amount : amount * 12;
      const index = month - 1 + months;
      const toYear = year + Math.floor(index / 12);
      const toMonth = (index % 12) + 1;
      const length = daysInMonth(toYear, toMonth);
      target = fromParts(toYear, toMonth, Math.min(day, length));
      why = day <= length ? t.targetSameDay : t.targetLastDay;
    }
    steps.push({
      kind: "target",
      date: toIsoDate(target),
      text: why,
      source: {
        id: `${law.name}, ${unit === "calendar-days" ? law.start : law.months}`,
        url: law.url,
      },
    });
    last = extend(target, rules, steps);
  }

  steps.push({
    kind: "end",
    date: toIsoDate(last),
    text: t.end(toIsoDate(last)),
  });
  // Local holidays are only missing for the years the count went through.
  const grace =
    rules.regime === "civil-procedure" ? nextWorkingDay(last + 1, rules) : last;
  const missing = localWarnings(
    rules.places,
    toParts(from + 1)[0],
    toParts(grace)[0],
    rules.language,
  );
  const result: DeadlineResult = {
    lastDay: toIsoDate(last),
    steps,
    warnings: [...missing, ...warnings],
  };

  if (rules.regime === "civil-procedure") {
    const source = {
      id: "Ley de Enjuiciamiento Civil, art. 135.5",
      url: LAW["civil-procedure"].url,
    };
    return {
      ...result,
      filingGrace: { date: toIsoDate(grace), until: "15:00", source },
      warnings: [
        ...result.warnings,
        {
          code: "civil-procedure-grace-period",
          text: t.grace(toIsoDate(grace)),
        },
      ],
    };
  }
  return result;
}

/** If the target day is non-working, move to the next working day, recording each day. */
function extend(target: DayNumber, rules: DayRules, steps: Step[]): DayNumber {
  const t = T[rules.language];
  const law = LAW[rules.regime];
  let day = target;
  let reason = whyNonWorking(day, rules);
  if (!reason) return day;
  steps.push({
    kind: "extended",
    date: toIsoDate(day),
    text: `${reason.text}. ${t.extended(law.extension)}`,
    reason,
    source: { id: `${law.name}, ${law.extension}`, url: law.url },
  });
  for (;;) {
    day += 1;
    reason = whyNonWorking(day, rules);
    if (!reason) return day;
    steps.push({
      kind: "skipped",
      date: toIsoDate(day),
      text: reason.text,
      reason,
    });
  }
}

function nextWorkingDay(day: DayNumber, rules: DayRules): DayNumber {
  let at = day;
  while (whyNonWorking(at, rules)) at += 1;
  return at;
}

/** Whether a day counts, and if not, why. */
export function dayInfo(date: IsoDate, options: CommonOptions): DayInfo {
  const { rules } = rulesFor(options);
  const reason = whyNonWorking(toDayNumber(date), rules);
  return reason ? { date, working: false, reason } : { date, working: true };
}

export function isBusinessDay(date: IsoDate, options: CommonOptions): boolean {
  return dayInfo(date, options).working;
}

/**
 * Every non-working day of a year other than Saturdays and Sundays: holidays,
 * the regime's own rules (August in civil procedure) and the extra days.
 */
export function nonWorkingDays(
  year: number,
  options: CommonOptions,
): DayInfo[] {
  if (!availableYears().includes(year))
    throw new NoDataForYearError(year, availableYears());
  const { rules } = rulesFor(options);
  const out: DayInfo[] = [];
  for (let day = fromParts(year, 1, 1); day <= fromParts(year, 12, 31); day++) {
    const reason: Reason | null = whyNonWorking(day, rules);
    if (reason && reason.kind !== "saturday" && reason.kind !== "sunday") {
      out.push({ date: toIsoDate(day), working: false, reason });
    }
  }
  return out;
}

/**
 * The day a filing in an electronic registry counts as made (Ley 39/2015,
 * art. 31.2.b): the same day if it is a working day, otherwise the first
 * working day after. Only the registry's own territory counts (art. 31.3).
 */
export function electronicRegistryEffectiveDate(
  date: IsoDate,
  options: {
    territory: string;
    extraNonWorkingDays?: readonly IsoDate[];
    language?: Language;
  },
): DayInfo & { effectiveDate: IsoDate } {
  const { rules } = rulesFor({
    regime: "administrative",
    territories: [options.territory],
    ...(options.extraNonWorkingDays
      ? { extraNonWorkingDays: options.extraNonWorkingDays }
      : {}),
    ...(options.language ? { language: options.language } : {}),
  });
  const day = toDayNumber(date);
  const reason = whyNonWorking(day, rules);
  if (!reason) return { date, working: true, effectiveDate: date };
  return {
    date,
    working: false,
    reason,
    effectiveDate: toIsoDate(nextWorkingDay(day + 1, rules)),
  };
}
