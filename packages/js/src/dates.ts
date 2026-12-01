/**
 * Calendar dates without time or time zone (decisión 0003).
 *
 * Dates come in and go out as ISO text, "2026-03-10". Inside, a date is a day
 * number: whole days since 1970-01-01, so adding a day is adding 1 and nothing
 * depends on the clock, the time zone or summer time.
 */

import { PlazosError } from "./errors.js";

/** A calendar date as ISO text: "YYYY-MM-DD". */
export type IsoDate = string;

/** Whole days since 1970-01-01 (negative before it). */
export type DayNumber = number;

/** ISO weekday: 1 is Monday, 7 is Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export class InvalidDateError extends PlazosError {
  override readonly name = "InvalidDateError";
  constructor(readonly value: unknown) {
    super(
      "invalid-date",
      `Not a valid date, expected "YYYY-MM-DD": ${JSON.stringify(value)}`,
    );
  }
}

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Days from 1970-01-01 to a year, month and day of the proleptic Gregorian
 * calendar. Howard Hinnant's days_from_civil, in integer arithmetic.
 */
function daysFromCivil(year: number, month: number, day: number): DayNumber {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yearOfEra = y - era * 400;
  const dayOfYear =
    Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  const dayOfEra =
    yearOfEra * 365 +
    Math.floor(yearOfEra / 4) -
    Math.floor(yearOfEra / 100) +
    dayOfYear;
  return era * 146097 + dayOfEra - 719468;
}

/** The inverse of daysFromCivil. */
function civilFromDays(days: DayNumber): [number, number, number] {
  const z = days + 719468;
  const era = Math.floor(z / 146097);
  const dayOfEra = z - era * 146097;
  const yearOfEra = Math.floor(
    (dayOfEra -
      Math.floor(dayOfEra / 1460) +
      Math.floor(dayOfEra / 36524) -
      Math.floor(dayOfEra / 146096)) /
      365,
  );
  const dayOfYear =
    dayOfEra -
    (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const mp = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  const year = yearOfEra + era * 400 + (month <= 2 ? 1 : 0);
  return [year, month, day];
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** "2026-03-10" to its day number. Rejects anything that is not a real date. */
export function toDayNumber(date: IsoDate): DayNumber {
  const match = typeof date === "string" ? ISO.exec(date) : null;
  if (!match) throw new InvalidDateError(date);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    throw new InvalidDateError(date);
  }
  return daysFromCivil(year, month, day);
}

/** A day number to "2026-03-10". */
export function toIsoDate(days: DayNumber): IsoDate {
  const [year, month, day] = civilFromDays(days);
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** The parts of a day number: [year, month, day]. */
export function toParts(days: DayNumber): [number, number, number] {
  return civilFromDays(days);
}

/** The day number of a year, month and day that is known to be valid. */
export function fromParts(year: number, month: number, day: number): DayNumber {
  return daysFromCivil(year, month, day);
}

/** ISO weekday of a day number. 1970-01-01 was a Thursday (4). */
export function weekday(days: DayNumber): Weekday {
  return (((((days + 3) % 7) + 7) % 7) + 1) as Weekday;
}
