import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  PlazosError,
  dayInfo,
  deadline,
  electronicRegistryEffectiveDate,
  isBusinessDay,
  municipalities,
  nonWorkingDays,
  type DeadlineOptions,
} from "../src/index.js";
import { toDayNumber, toIsoDate } from "../src/dates.js";

type Shared = {
  deadlines: {
    name: string;
    why: string;
    input: DeadlineOptions;
    expected: { lastDay: string; filingGrace?: string; warnings?: string[] };
  }[];
  errors: { name: string; why: string; input: DeadlineOptions; code: string }[];
  days: {
    why: string;
    input: DeadlineOptions & { date: string };
    expected: { working: boolean; reason?: string };
  }[];
  explained: {
    name: string;
    input: DeadlineOptions;
    expected: {
      lastDay: string;
      steps: {
        kind: string;
        date: string;
        text: string;
        reason?: string;
        source?: string;
      }[];
      warnings: string[];
    };
  }[];
  registry: {
    why: string;
    input: { date: string; territory: string };
    expected: { effectiveDate: string };
  }[];
};

// The same file the Python package reads (decisión 0002).
const shared = JSON.parse(
  readFileSync(
    new URL("../../../conformance/deadlines.json", import.meta.url),
    "utf8",
  ),
) as Shared;

describe("shared deadline cases", () => {
  it.each(shared.deadlines)("$name", (c) => {
    const result = deadline(c.input);
    expect(result.lastDay, c.why).toBe(c.expected.lastDay);
    expect(result.filingGrace?.date).toBe(c.expected.filingGrace);
    expect(result.warnings.map((w) => w.code).sort()).toEqual(
      [...(c.expected.warnings ?? [])].sort(),
    );
  });

  it.each(shared.errors)("rejects $name", (c) => {
    expect(() => deadline(c.input)).toThrow(
      expect.objectContaining({ code: c.code }) as unknown as Error,
    );
    expect(() => deadline(c.input)).toThrow(PlazosError);
  });

  it.each(shared.days)("$why", (c) => {
    const info = dayInfo(c.input.date, c.input);
    expect(info.working).toBe(c.expected.working);
    expect(info.reason?.kind).toBe(c.expected.reason);
    expect(isBusinessDay(c.input.date, c.input)).toBe(c.expected.working);
  });

  it.each(shared.explained)("explains $name word for word", (c) => {
    const result = deadline(c.input);
    expect(result.lastDay).toBe(c.expected.lastDay);
    expect(
      result.steps.map((s) => ({
        kind: s.kind,
        date: s.date,
        text: s.text,
        ...(s.reason
          ? { reason: s.reason.kind, source: s.reason.source?.id }
          : {}),
      })),
    ).toEqual(c.expected.steps);
    expect(result.warnings.map((w) => w.text)).toEqual(c.expected.warnings);
  });

  it.each(shared.registry)("$why", (c) => {
    expect(
      electronicRegistryEffectiveDate(c.input.date, c.input).effectiveDate,
    ).toBe(c.expected.effectiveDate);
  });
});

describe("explanations", () => {
  it("show every day counted or skipped, with the source of each holiday", () => {
    const result = deadline({
      from: "2026-03-10",
      amount: 10,
      unit: "business-days",
      regime: "administrative",
      territories: ["ES-GA"],
    });
    const kinds = result.steps.map((s) => s.kind);
    expect(kinds[0]).toBe("start");
    expect(kinds.at(-1)).toBe("end");
    expect(kinds.filter((k) => k === "counted")).toHaveLength(10);
    const holiday = result.steps.find((s) => s.date === "2026-03-19")!;
    expect(holiday.reason?.kind).toBe("holiday");
    expect(holiday.reason?.source?.id).toBe("BOE-A-2025-23702");
    expect(holiday.reason?.source?.url).toContain("boe.es");
    expect(holiday.text).toBe("Inhábil en Galicia");
  });

  it("say which rule fixed a month and why it moved", () => {
    const result = deadline({
      from: "2026-01-31",
      amount: 1,
      unit: "months",
      regime: "administrative",
      territories: ["ES-MD"],
      language: "en",
    });
    const target = result.steps.find((s) => s.kind === "target")!;
    expect(target.date).toBe("2026-02-28");
    expect(target.text).toMatch(/no such day/);
    expect(result.steps.find((s) => s.kind === "extended")!.text).toMatch(
      /art\. 30\.5/,
    );
  });

  it("are in Spanish by default and in English on request", () => {
    const options = {
      from: "2026-03-10",
      amount: 1,
      unit: "business-days",
      regime: "administrative",
      territories: ["ES-MD"],
    } as const;
    expect(deadline(options).steps[0]!.text).toMatch(/^Notificación/);
    expect(deadline({ ...options, language: "en" }).steps[0]!.text).toMatch(
      /^Notified/,
    );
  });
});

describe("properties", () => {
  const territories = ["ES-MD", "ES-AN", "ES-CT", "ES-CN-TF", "ES-PV"];
  const units = ["business-days", "calendar-days", "months"] as const;
  const regimes = ["administrative", "civil-procedure"] as const;
  const first = toDayNumber("2024-01-01");

  it("never end on a non-working day, and more time never ends earlier", () => {
    let seed = 7;
    const random = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed % n;
    };
    for (let i = 0; i < 400; i++) {
      const from = toIsoDate(first + random(3 * 365));
      const unit = units[random(units.length)]!;
      const options = {
        from,
        unit,
        regime: regimes[random(regimes.length)]!,
        territories: [territories[random(territories.length)]!],
        amount: 1 + random(unit === "months" ? 6 : 25),
      };
      const a = deadline(options);
      const b = deadline({ ...options, amount: options.amount + 1 });
      expect(isBusinessDay(a.lastDay, options), JSON.stringify(options)).toBe(
        true,
      );
      expect(toDayNumber(b.lastDay) >= toDayNumber(a.lastDay)).toBe(true);
      expect(toDayNumber(a.lastDay) > toDayNumber(from)).toBe(true);
    }
  });

  it("list each year's holidays without weekends", () => {
    const days = nonWorkingDays(2026, {
      regime: "administrative",
      territories: ["ES-AN"],
    });
    expect(days.map((d) => d.date)).toContain("2026-12-07");
    expect(days.every((d) => d.reason?.kind !== "saturday")).toBe(true);
  });
});

describe("local holidays", () => {
  const admin = (from: string, amount: number, territories: string[]) =>
    deadline({
      from,
      amount,
      unit: "business-days",
      regime: "administrative",
      territories,
    });

  it("list the 785 municipalities of Andalucía by name", () => {
    expect(municipalities()).toHaveLength(785);
    expect(municipalities()).toContainEqual({
      code: "INE-29067",
      name: "Málaga",
    });
  });

  it("are listed for the year with the BOJA they come from", () => {
    const days = nonWorkingDays(2026, {
      regime: "administrative",
      territories: ["INE-29067"],
    });
    const local = days.filter((d) => d.reason?.text.endsWith("fiesta local"));
    expect(local.map((d) => d.date)).toEqual(["2026-08-19", "2026-09-08"]);
    expect(local[0]?.reason?.source?.url).toBe(
      "https://www.juntadeandalucia.es/boja/2025/197/28",
    );
  });

  it("warn by name, for the years missing", () => {
    expect(admin("2026-03-10", 3, ["INE-04043"]).warnings[0]?.text).toBe(
      "Los festivos locales de Felix para 2026 aún no están en los datos: añádelos en extraNonWorkingDays.",
    );
    expect(admin("2025-12-29", 5, ["INE-04043"]).warnings[0]?.text).toBe(
      "Los festivos locales de Felix para 2025 y 2026 aún no están en los datos: añádelos en extraNonWorkingDays.",
    );
    expect(admin("2026-03-10", 1, ["INE-29067"]).warnings).toEqual([]);
    expect(
      deadline({
        from: "2026-03-10",
        amount: 1,
        unit: "business-days",
        regime: "administrative",
        territories: ["INE-28079"],
        language: "en",
      }).warnings[0]?.text,
    ).toBe(
      "The local holidays of INE-28079 are not in the data yet: add them in extraNonWorkingDays.",
    );
  });
});
