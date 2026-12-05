import type { IsoDate } from "./dates.js";

export type Unit = "business-days" | "calendar-days" | "months" | "years";

/** Which law the deadline is counted under (decisión 0004). */
export type Regime = "administrative" | "civil-procedure";

export type Language = "es" | "en";

export interface Territory {
  code: string;
  name: string;
  parent: string | null;
}

/** One entry of data/<year>.json. */
export interface CalendarDay {
  date: IsoDate;
  in: readonly string[];
  except?: readonly string[];
  note?: string;
  source: string;
}

export interface CalendarYear {
  year: number;
  sources: Readonly<Record<string, { title: string; url: string }>>;
  days: readonly CalendarDay[];
}

/** A municipality with its INE code, such as { code: "INE-29067", name: "Málaga" }. */
export interface Municipality {
  code: string;
  name: string;
}

/** One file of data/local/<community>/<year>.json: each municipality's local holidays. */
export interface LocalYear {
  year: number;
  region: string;
  sources: Readonly<Record<string, { title: string; url: string }>>;
  municipalities: Readonly<
    Record<string, { days: readonly IsoDate[]; source: string }>
  >;
}

/** Where a rule or a non-working day comes from. */
export interface Source {
  /** "BOE-A-2025-23702", or a law and article such as "Ley 39/2015, art. 30.2". */
  id: string;
  title?: string;
  url?: string;
}

export type ReasonKind =
  "saturday" | "sunday" | "holiday" | "extra" | "august" | "christmas";

/** Why a day does not count. */
export interface Reason {
  kind: ReasonKind;
  text: string;
  source?: Source;
  /** For holidays: the territories asked about where it is non-working. */
  territories?: readonly string[];
}

export type StepKind =
  "start" | "counted" | "skipped" | "target" | "extended" | "end";

export interface Step {
  kind: StepKind;
  date: IsoDate;
  text: string;
  /** For counted days: how many have been counted so far. */
  count?: number;
  reason?: Reason;
  source?: Source;
}

export interface Warning {
  code:
    "no-local-holidays" | "island-not-given" | "civil-procedure-grace-period";
  text: string;
}

export interface CommonOptions {
  regime: Regime;
  /** Where the deadline runs: communities, islands or "INE-29067" municipalities. Several = art. 30.6. */
  territories: readonly string[];
  /** Further non-working days, such as local holidays not yet in the data. */
  extraNonWorkingDays?: readonly IsoDate[];
  /** Language of the explanation. Spanish by default. */
  language?: Language;
  /** Civil procedure only: urgent proceedings, where August counts (LEC art. 133.2). */
  urgent?: boolean;
}

export interface DeadlineOptions extends CommonOptions {
  /** Day of the notification or publication. Counting starts the next day. */
  from: IsoDate;
  amount: number;
  unit: Unit;
}

export interface DeadlineResult {
  /** The last day to act. */
  lastDay: IsoDate;
  /** Every day counted or skipped, the target date and any extension, in order. */
  steps: readonly Step[];
  /** What the result may not cover. */
  warnings: readonly Warning[];
  /**
   * Civil procedure only: a filing can still be made until 15:00 on the next
   * working day after the deadline (LEC art. 135.5).
   */
  filingGrace?: { date: IsoDate; until: "15:00"; source: Source };
}

export interface DayInfo {
  date: IsoDate;
  working: boolean;
  reason?: Reason;
}
