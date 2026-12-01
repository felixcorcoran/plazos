"""Finds the BOE's calendar of non-working days for a year and proposes its data.

Run by .github/workflows/boe-calendar.yml every week from October to January,
or by hand. It looks through the BOE's daily summaries (open data API) for the
resolution "…el calendario de días inhábiles en el ámbito de la Administración
General del Estado para el año <year>", saves its XML in tools/boe/fixtures,
writes data/<year>.json with the reader and a pull request description for the
person who reviews it (decisión 0005). It never publishes anything.

Usage:
  python tools/boe/update_year.py [--year 2028] [--since 2027-09-01] [--body pr.md]
Exit code 0 with "found=..." printed when there is a new year to review,
0 with "found=" when there is nothing new, 1 on errors. Standard library only.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
import urllib.request
from collections.abc import Callable, Iterator
from datetime import date, timedelta
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).parent))
import parse_resolution as reader

ROOT = Path(__file__).resolve().parents[2]
API = "https://www.boe.es/datosabiertos/api/boe/sumario/{day}"
XML = "https://www.boe.es/diario_boe/xml.php?id={id}"
USER_AGENT = "plazos-calendar-update (+https://github.com/felixcorcoran/plazos)"


def title_pattern(year: int) -> re.Pattern[str]:
    return re.compile(
        r"calendario de días inhábiles en el ámbito de la Administración General del Estado"
        rf"\s+para el año {year}",
        re.IGNORECASE,
    )


def items(summary: Any) -> Iterator[dict[str, Any]]:
    """Every published item in a daily summary, wherever it sits in the tree."""
    if isinstance(summary, dict):
        if "identificador" in summary and "titulo" in summary:
            yield summary
        for value in summary.values():
            yield from items(value)
    elif isinstance(summary, list):
        for value in summary:
            yield from items(value)


def find_in_summary(summary: Any, year: int) -> str | None:
    pattern = title_pattern(year)
    for item in items(summary):
        if re.match(r"^BOE-A-\d{4}-\d+$", str(item["identificador"])) and pattern.search(
            str(item["titulo"])
        ):
            return str(item["identificador"])
    return None


def fetch(url: str, accept: str) -> bytes | None:
    request = urllib.request.Request(url, headers={"Accept": accept, "User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return bytes(response.read())
    except urllib.error.HTTPError as error:
        if error.code == 404:  # no BOE that day (Sundays, some holidays)
            return None
        raise


def find(
    year: int,
    since: date,
    until: date,
    get: Callable[[str, str], bytes | None] = fetch,
) -> str | None:
    """The BOE reference of the year's resolution, searching from the newest day back."""
    day = until
    while day >= since:
        raw = get(API.format(day=day.strftime("%Y%m%d")), "application/json")
        if raw:
            found = find_in_summary(json.loads(raw), year)
            if found:
                return found
        day -= timedelta(days=1)
        time.sleep(0.2 if get is fetch else 0)
    return None


def pull_request_body(result: reader.Result) -> str:
    lines = [
        f"## Calendario de días inhábiles de {result.year}",
        "",
        f"Leído de [{result.source}](https://www.boe.es/diario_boe/txt.php?id={result.source}): "
        f"{result.title}",
        "",
        "Antes de fusionar, compara cada día con el anexo del BOE (decisión 0005):",
        "",
        "| Fecha | Dónde | Excepto | Nota |",
        "|---|---|---|---|",
    ]
    for day in result.days:
        lines.append(
            f"| {day.date} | {', '.join(day.within)} | {', '.join(day.except_) or '—'} "
            f"| {day.note or ''} |"
        )
    if result.review:
        lines += ["", "**Para revisar a mano:**", ""]
        lines += [f"- {line}" for line in result.review]
    lines += [
        "",
        "- [ ] Cada fecha y cada comunidad coinciden con el anexo del BOE.",
        "- [ ] Las notas aclaratorias (Canarias, Arán…) se han leído bien.",
        "- [ ] Añadida la fila del año en `data/README.md`.",
        "",
        "Después de fusionar, publica una versión nueva de los paquetes.",
    ]
    return "\n".join(lines) + "\n"


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    today = date.today()
    parser.add_argument(
        "--year", type=int, default=today.year + 1 if today.month >= 9 else today.year
    )
    parser.add_argument("--since", type=date.fromisoformat, default=None)
    parser.add_argument("--body", type=Path, default=None, help="write the PR description here")
    args = parser.parse_args(argv)

    target = ROOT / f"data/{args.year}.json"
    if target.exists():
        print(f"data/{args.year}.json already exists: nothing to do.", file=sys.stderr)
        print("found=")
        return 0
    since = args.since or date(args.year - 1, 9, 1)
    print(f"Looking for {args.year} in the BOE from {since} to {today}…", file=sys.stderr)
    ref = find(args.year, since, today)
    if not ref:
        print("Not published yet.", file=sys.stderr)
        print("found=")
        return 0

    xml = fetch(XML.format(id=ref), "application/xml")
    if not xml:
        raise SystemExit(f"{ref} was listed but its XML could not be downloaded")
    fixture = ROOT / f"tools/boe/fixtures/{ref}.xml"
    fixture.write_bytes(xml)
    result = reader.parse(xml.decode("utf-8"))
    if result.year != args.year:
        raise SystemExit(f"{ref} is the calendar for {result.year}, not {args.year}")
    target.write_text(reader.to_json(result), encoding="utf-8")
    if args.body:
        args.body.write_text(pull_request_body(result), encoding="utf-8")
    print(f"Wrote data/{args.year}.json from {ref}.", file=sys.stderr)
    print(f"found={ref}")
    print(f"year={args.year}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
