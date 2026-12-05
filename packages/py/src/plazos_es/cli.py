"""Command line: ``plazos-es 2026-03-10 10 business-days -r administrative -t ES-AN``.

Prints the last day and the explanation, the same as ``plazos-es`` in
TypeScript (conformance/cli.json).
"""

from __future__ import annotations

import argparse
import dataclasses
import json
import sys
from collections.abc import Callable, Sequence
from typing import Any

from plazos_es.deadline import deadline
from plazos_es.errors import PlazosError
from plazos_es.types import DeadlineResult, Language

VERSION = "0.2.0"

USAGE = """Usage: plazos-es <date> <amount> <unit> --regime <regime> --territory <code> [options]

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

Example: plazos-es 2026-03-10 10 business-days -r administrative -t ES-GA"""

LABELS = {
    "es": {"due": "Vence el", "note": "Aviso"},
    "en": {"due": "Runs out on", "note": "Note"},
}


def format_text(result: DeadlineResult, language: Language) -> str:
    """The explanation as plain text: one line per step, with its source."""
    labels = LABELS[language]
    lines = [f"{labels['due']} {result.last_day}.", ""]
    for step in result.steps:
        # Days that do not count say why, with the BOE reference or the article.
        source = step.reason.source if step.reason else None
        cite = f" ({source.id})" if source else ""
        lines.append(f"{step.date}  {step.text}{cite}")
    if result.warnings:
        lines.append("")
    lines += [f"{labels['note']}: {w.text}" for w in result.warnings]
    return "\n".join(lines)


def _camel(name: str) -> str:
    head, *rest = name.split("_")
    return head + "".join(part.title() for part in rest)


def to_json_data(value: Any) -> Any:
    """A result as the TypeScript package returns it: camelCase, no empty fields."""
    if dataclasses.is_dataclass(value) and not isinstance(value, type):
        out: dict[str, Any] = {}
        for f in dataclasses.fields(value):
            item = getattr(value, f.name)
            if item is None or (f.name == "territories" and not item):
                continue
            out[_camel(f.name)] = to_json_data(item)
        return out
    if isinstance(value, (list, tuple)):
        return [to_json_data(item) for item in value]
    return value


class _Parser(argparse.ArgumentParser):
    def error(self, message: str) -> Any:
        raise _UsageError(message)


class _UsageError(Exception):
    pass


def _amount(text: str) -> Any:
    """Anything but a whole number ("ten", "1.5") fails the library's own check."""
    try:
        return int(text)
    except ValueError:
        try:
            return float(text)
        except ValueError:
            return text


def run(
    argv: Sequence[str],
    out: Callable[[str], None] = print,
    err: Callable[[str], None] = lambda text: print(text, file=sys.stderr),
) -> int:
    """Runs the command and returns its exit code: 0 done, 1 the library refused, 2 bad usage."""
    parser = _Parser(prog="plazos-es", add_help=False)
    parser.add_argument("positionals", nargs="*")
    parser.add_argument("-r", "--regime")
    parser.add_argument("-t", "--territory", action="append", default=[])
    parser.add_argument("-x", "--extra", action="append", default=[])
    parser.add_argument("--urgent", action="store_true")
    parser.add_argument("--lang")
    parser.add_argument("--json", action="store_true")
    parser.add_argument("-q", "--quiet", action="store_true")
    parser.add_argument("-h", "--help", action="store_true")
    parser.add_argument("-v", "--version", action="store_true")
    try:
        args = parser.parse_intermixed_args(list(argv))
    except _UsageError as error:
        err(f"plazos-es: {error}\n\n{USAGE}")
        return 2
    if args.help:
        out(USAGE)
        return 0
    if args.version:
        out(VERSION)
        return 0
    if len(args.positionals) != 3:
        err(f"plazos-es: expected <date> <amount> <unit>\n\n{USAGE}")
        return 2
    if args.lang not in (None, "es", "en"):
        err(f"plazos-es: --lang must be es or en\n\n{USAGE}")
        return 2
    from_, amount, unit = args.positionals
    language: Language = "en" if args.lang == "en" else "es"
    extra = [d.strip() for x in args.extra for d in x.split(",") if d.strip()]
    try:
        result = deadline(
            from_=from_,
            amount=_amount(amount),
            unit=unit,
            regime=args.regime,
            territories=args.territory,
            extra_non_working_days=extra,
            language=language,
            urgent=args.urgent,
        )
    except PlazosError as error:
        err(f"plazos-es: {error.code}: {error}")
        return 1
    if args.json:
        out(json.dumps(to_json_data(result), ensure_ascii=False, indent=2))
    elif args.quiet:
        out(result.last_day)
    else:
        out(format_text(result, language))
    return 0


def main() -> None:
    raise SystemExit(run(sys.argv[1:]))


if __name__ == "__main__":
    main()
