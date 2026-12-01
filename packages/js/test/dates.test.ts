import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  InvalidDateError,
  daysInMonth,
  toDayNumber,
  toIsoDate,
  weekday,
} from "../src/dates.js";

type Cases = {
  valid: { date: string; dayNumber: number; weekday: number; why: string }[];
  invalid: { value: string; why: string }[];
};

// The same file the Python package reads (decisión 0002).
const cases = JSON.parse(
  readFileSync(
    new URL("../../../conformance/dates.json", import.meta.url),
    "utf8",
  ),
) as Cases;

describe("shared date cases", () => {
  it.each(cases.valid)("$date ($why)", (c) => {
    expect(toDayNumber(c.date)).toBe(c.dayNumber);
    expect(toIsoDate(c.dayNumber)).toBe(c.date);
    expect(weekday(c.dayNumber)).toBe(c.weekday);
  });

  it.each(cases.invalid)("rejects $value ($why)", (c) => {
    expect(() => toDayNumber(c.value)).toThrow(InvalidDateError);
  });
});

describe("day numbers", () => {
  it("round-trip every day from 1900 to 2200", () => {
    const first = toDayNumber("1900-01-01");
    const last = toDayNumber("2200-12-31");
    for (let day = first; day <= last; day++) {
      expect(toDayNumber(toIsoDate(day))).toBe(day);
    }
  });

  it("match JavaScript's own UTC calendar on every day of a range", () => {
    for (
      let day = toDayNumber("2020-01-01");
      day <= toDayNumber("2030-12-31");
      day++
    ) {
      const utc = new Date(day * 86_400_000);
      expect(toIsoDate(day)).toBe(utc.toISOString().slice(0, 10));
      expect(weekday(day)).toBe(((utc.getUTCDay() + 6) % 7) + 1);
    }
  });

  it("know how long each month is", () => {
    expect([2024, 2025, 2100, 2000].map((y) => daysInMonth(y, 2))).toEqual([
      29, 28, 28, 29,
    ]);
    expect(daysInMonth(2026, 4)).toBe(30);
    expect(daysInMonth(2026, 12)).toBe(31);
  });
});
