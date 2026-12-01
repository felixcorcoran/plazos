#!/usr/bin/env node
/**
 * Command line: `plazos-es 2026-03-10 10 business-days -r administrative -t ES-AN`.
 * Prints the last day and the explanation, the same as `plazos-es` in Python
 * (conformance/cli.json).
 */
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import { deadline } from "./deadline.js";
import { PlazosError } from "./errors.js";
import type { DeadlineResult, Language, Regime, Unit } from "./types.js";

export const VERSION = "0.1.0";

const USAGE = `Usage: plazos-es <date> <amount> <unit> --regime <regime> --territory <code> [options]

  <date>             day of the notification or publication, YYYY-MM-DD
  <amount>           a whole number
  <unit>             business-days | calendar-days | months | years

  -r, --regime       administrative (Ley 39/2015) | civil-procedure (LEC)
  -t, --territory    ES-AN, ES-CN-TF, ES-CT-ARAN, INE-29067… (repeat for art. 30.6)
  -x, --extra        further non-working days, YYYY-MM-DD (repeat or separate with commas)
      --urgent       civil procedure: urgent proceedings, where August counts
      --lang         es (default) | en, for the explanation
      --json         the whole result as JSON
  -q, --quiet        only the last day
  -h, --help         this help
  -v, --version      the version

Example: plazos-es 2026-03-10 10 business-days -r administrative -t ES-GA`;

const LABELS = {
  es: { due: "Vence el", note: "Aviso" },
  en: { due: "Runs out on", note: "Note" },
} as const;

/** The explanation as plain text: one line per step, with its source. */
export function formatText(result: DeadlineResult, language: Language): string {
  const labels = LABELS[language];
  const lines = [`${labels.due} ${result.lastDay}.`, ""];
  for (const step of result.steps) {
    // Days that do not count say why, with the BOE reference or the article.
    const source = step.reason?.source;
    const cite = source ? ` (${source.id})` : "";
    lines.push(`${step.date}  ${step.text}${cite}`);
  }
  if (result.warnings.length > 0) lines.push("");
  for (const warning of result.warnings)
    lines.push(`${labels.note}: ${warning.text}`);
  return lines.join("\n");
}

export interface Io {
  out: (text: string) => void;
  err: (text: string) => void;
}

/** Runs the command and returns its exit code: 0 done, 1 the library refused, 2 bad usage. */
export function run(argv: readonly string[], io: Io): number {
  let parsed;
  try {
    parsed = parseArgs({
      args: [...argv],
      allowPositionals: true,
      options: {
        regime: { type: "string", short: "r" },
        territory: { type: "string", short: "t", multiple: true },
        extra: { type: "string", short: "x", multiple: true },
        urgent: { type: "boolean" },
        lang: { type: "string" },
        json: { type: "boolean" },
        quiet: { type: "boolean", short: "q" },
        help: { type: "boolean", short: "h" },
        version: { type: "boolean", short: "v" },
      },
    });
  } catch (error) {
    io.err(`plazos-es: ${(error as Error).message}\n\n${USAGE}`);
    return 2;
  }
  const { values, positionals } = parsed;
  if (values.help) {
    io.out(USAGE);
    return 0;
  }
  if (values.version) {
    io.out(VERSION);
    return 0;
  }
  if (positionals.length !== 3) {
    io.err(`plazos-es: expected <date> <amount> <unit>\n\n${USAGE}`);
    return 2;
  }
  if (
    values.lang !== undefined &&
    values.lang !== "es" &&
    values.lang !== "en"
  ) {
    io.err(`plazos-es: --lang must be es or en\n\n${USAGE}`);
    return 2;
  }
  const [from, amount, unit] = positionals as [string, string, string];
  const language: Language = values.lang === "en" ? "en" : "es";
  try {
    const result = deadline({
      from,
      // Anything but a whole number ("ten", "1.5") fails the library's own check.
      amount: Number(amount),
      unit: unit as Unit,
      regime: values.regime as Regime,
      territories: values.territory ?? [],
      extraNonWorkingDays: (values.extra ?? []).flatMap((x) =>
        x
          .split(",")
          .map((d) => d.trim())
          .filter(Boolean),
      ),
      language,
      urgent: values.urgent ?? false,
    });
    if (values.json) io.out(JSON.stringify(result, null, 2));
    else if (values.quiet) io.out(result.lastDay);
    else io.out(formatText(result, language));
    return 0;
  } catch (error) {
    if (error instanceof PlazosError) {
      io.err(`plazos-es: ${error.code}: ${error.message}`);
      return 1;
    }
    throw error;
  }
}

function isMain(): boolean {
  try {
    return (
      realpathSync(process.argv[1] ?? "") ===
      realpathSync(fileURLToPath(import.meta.url))
    );
  } catch {
    return false;
  }
}

if (isMain()) {
  process.exitCode = run(process.argv.slice(2), {
    out: (text) => process.stdout.write(`${text}\n`),
    err: (text) => process.stderr.write(`${text}\n`),
  });
}
