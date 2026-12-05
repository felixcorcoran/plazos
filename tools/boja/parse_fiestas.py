"""Turns the BOJA's yearly list of local holidays into data/local/ES-AN/<year>.json.

In Andalucía, each municipality's two local holidays are also non-working days
for administrative deadlines there (the Consejería de Justicia's yearly order,
for 2026 the Orden de 24 de septiembre de 2025, BOJA núm. 187). The Dirección
General de Trabajo publishes them in an annex, province by province
("MÁLAGA … 19 DE AGOSTO   08 DE SEPTIEMBRE"), and later corrects or completes
it: an old line and the one that replaces it ("Debe decir:"), or municipalities
that sent their days late. This reads the annex and then each amendment, in the
order of tools/boja/sources.json, and fails on any line it does not recognise
or any change it cannot place on exactly one municipality. A person reviews the
result against the BOJA before it is published (decisión 0010).

Usage: python tools/boja/parse_fiestas.py 2026 > data/local/ES-AN/2026.json
Only the standard library is used.
"""

from __future__ import annotations

import json
import re
import sys
import unicodedata
from dataclasses import dataclass
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).parent
FIXTURES = HERE / "fixtures"

MONTHS = {
    "ENERO": 1, "FEBRERO": 2, "MARZO": 3, "ABRIL": 4, "MAYO": 5, "JUNIO": 6,
    "JULIO": 7, "AGOSTO": 8, "SEPTIEMBRE": 9, "SETIEMBRE": 9, "OCTUBRE": 10,
    "NOVIEMBRE": 11, "DICIEMBRE": 12,
}  # fmt: skip

# Misspelt months in the annexes, read as the month they plainly mean. Each one
# is listed in the review notes so a person checks it.
TYPOS = {"SPTIEMBRE": 9}

PROVINCES = {
    "ALMERIA": "04", "CADIZ": "11", "CORDOBA": "14", "GRANADA": "18",
    "HUELVA": "21", "JAEN": "23", "MALAGA": "29", "SEVILLA": "41",
}  # fmt: skip

# Names in the annexes that differ from the municipality list, by province.
ALIASES = {
    ("11", "ZAHARA DE LA SIERRA"): "INE-11042",  # Zahara
    ("18", "DOMINGO PEREZ"): "INE-18915",  # Domingo Pérez de Granada
    ("18", "HUETOR SANTILLAN"): "INE-18099",  # Huétor de Santillán
    ("18", "POLOPOS LA MAMOLA"): "INE-18162",  # Polopos
    ("21", "CORTELAZOR LA REAL"): "INE-21026",  # Cortelazor
    ("21", "GRANADA DE RIOTINTO LA"): "INE-21036",  # La Granada de Río-Tinto
    ("23", "BEJIJAR"): "INE-23014",  # Begíjar
    ("23", "HORNOS DE SEGURA"): "INE-23043",  # Hornos
    ("29", "VINUELA LA"): "INE-29099",  # Viñuela
    ("41", "ALANIS DE LA SIERRA"): "INE-41002",  # Alanís
}

DATE = r"(\d{1,2})\s+(?i:de)\s*((?i:[a-záéíóú]+))"
# One municipality and its days, as the annex and the amendments write it,
# sometimes between «» and with a closing full stop.
ENTRY = re.compile(
    rf"^«?\s*(?P<name>[^\d«»]*[^\d\s«»,])\s+(?P<first>{DATE})(?:\s+(?P<second>{DATE}))?\s*»?\.?$"
)
# Page furniture: the running head, page numbers, legal deposit, document codes.
FURNITURE = re.compile(
    r"^(Boletín Oficial de la Junta de Andalucía|BOJA\s+Número|página \d|Depósito Legal|\d{8}$)"
)


class UnrecognisedText(ValueError):
    """The BOJA says something this reader does not know how to read."""


def normalise(name: str) -> str:
    """Upper case without accents or punctuation: «Campana, La» is CAMPANA LA."""
    plain = unicodedata.normalize("NFD", name.upper())
    plain = "".join(c for c in plain if unicodedata.category(c) != "Mn")
    return re.sub(r"[^A-Z0-9]+", " ", plain).strip()


def province_heading(line: str) -> str | None:
    """Some annexes space out the letters of a heading: «M Á L AGA»."""
    return PROVINCES.get(normalise(line).replace(" ", ""))


@dataclass
class Municipality:
    code: str
    name: str


def load_municipalities() -> list[Municipality]:
    data = json.loads((ROOT / "data/municipalities/ES-AN.json").read_text(encoding="utf-8"))
    return [Municipality(m["code"], m["name"]) for m in data["municipalities"]]


class Names:
    """Finds a municipality by the name the BOJA gives it."""

    def __init__(self, municipalities: list[Municipality]) -> None:
        self.by_key: dict[tuple[str, str], str] = {}
        for m in municipalities:
            province = m.code[4:6]
            key = normalise(m.name)
            self.by_key[(province, key)] = m.code
            # The BOJA writes the article after the name, as the INE does.
            article = re.match(r"^(EL|LA|LOS|LAS) (.+)$", key)
            if article:
                self.by_key[(province, f"{article.group(2)} {article.group(1)}")] = m.code
        self.by_key.update(ALIASES)

    def find(self, province: str, name: str) -> str | None:
        return self.by_key.get((province, normalise(name)))

    def anywhere(self, name: str) -> list[str]:
        key = normalise(name)
        return [code for (_, k), code in self.by_key.items() if k == key]


@dataclass
class Entry:
    name: str
    days: list[str]
    line: str


@dataclass
class Holidays:
    days: list[str]
    source: str


@dataclass
class Result:
    year: int
    sources: dict[str, dict[str, str]]
    municipalities: dict[str, Holidays]
    review: list[str]


def read_day(day: str, month: str, year: int, line: str, review: list[str]) -> str:
    word = month.upper()
    number = MONTHS.get(word)
    if number is None and word in TYPOS:
        number = TYPOS[word]
        review.append(f"read {month!r} as month {number}: {line}")
    if number is None:
        raise UnrecognisedText(f"unknown month {month!r} in: {line}")
    try:
        return date(year, number, int(day)).isoformat()
    except ValueError as exc:
        raise UnrecognisedText(f"not a date: {line}") from exc


def entry(line: str, year: int, review: list[str]) -> Entry | None:
    found = ENTRY.match(line)
    if not found:
        return None
    days = [
        read_day(m.group(1), m.group(2), year, line, review)
        for m in re.finditer(DATE, line[found.start("first") :])
    ]
    return Entry(re.sub(r"\s+", " ", found.group("name")).strip(), sorted(days), line)


def title(text: str) -> str:
    """The heading under the Consejería's name, up to its closing full stop."""
    lines = [line.strip() for line in text.splitlines()]
    start = next(i for i, line in enumerate(lines) if line.startswith("CONSEJERÍA")) + 1
    words: list[str] = []
    for line in lines[start:]:
        if not line:
            continue
        words.append(line)
        if line.endswith("."):
            return " ".join(words)
    raise UnrecognisedText("no title")


def url(source: str) -> str:
    _, year, number, item = source.split("-")
    return f"https://www.juntadeandalucia.es/boja/{year}/{number}/{item}"


def read_annex(text: str, year: int, names: Names, source: str, result: Result) -> None:
    province: str | None = None
    for raw in text.splitlines():
        line = raw.strip()
        if not line or FURNITURE.match(line):
            continue
        heading = province_heading(line)
        if heading:
            province = heading
            continue
        if province is None:
            continue  # the preamble, before the first province
        found = entry(line, year, result.review)
        if not found:
            raise UnrecognisedText(f"cannot read: {line}")
        code = names.find(province, found.name)
        if code is None:
            raise UnrecognisedText(f"no municipality called {found.name!r} in province {province}")
        if code in result.municipalities:
            raise UnrecognisedText(f"{found.name} appears twice")
        result.municipalities[code] = Holidays(found.days, source)


def read_amendment(text: str, year: int, names: Names, source: str, result: Result) -> None:
    """Replacements ("Debe decir:") and municipalities added late, by province."""
    lines = [line.strip() for line in text.splitlines()]
    try:
        start = next(i for i, line in enumerate(lines) if re.match(r"^Primero\.", line))
    except StopIteration as exc:
        raise UnrecognisedText(f"{source}: no «Primero.»") from exc
    province: str | None = None
    previous: Entry | None = None
    replacing = False
    for line in lines[start:]:
        if not line or FURNITURE.match(line):
            continue
        if re.match(r"^Debe decir:?$", line):
            if previous is None:
                raise UnrecognisedText(f"{source}: «Debe decir» with nothing before it")
            replacing = True
            continue
        heading = province_heading(line)
        if heading:
            province = heading
            continue
        found = entry(line, year, result.review)
        if not found:
            continue  # the text around the lines: "y donde dice:", the signature…
        if replacing and previous:
            replace(previous, found, names, source, result)
            previous, replacing = None, False
        elif province:
            add(found, province, names, source, result)
        else:
            previous = found
    if previous is not None or replacing:
        raise UnrecognisedText(f"{source}: a line with no «Debe decir» after it")


def replace(old: Entry, new: Entry, names: Names, source: str, result: Result) -> None:
    if normalise(old.name) != normalise(new.name):
        raise UnrecognisedText(f"{source}: {old.name!r} replaced by {new.name!r}")
    matches = [
        code
        for code in names.anywhere(old.name)
        if code in result.municipalities and result.municipalities[code].days == old.days
    ]
    if len(set(matches)) != 1:
        raise UnrecognisedText(f"{source}: no single municipality has {old.line!r}")
    result.municipalities[matches[0]] = Holidays(new.days, source)


def add(new: Entry, province: str, names: Names, source: str, result: Result) -> None:
    code = names.find(province, new.name)
    if code is None:
        raise UnrecognisedText(f"{source}: no municipality called {new.name!r} in {province}")
    if code in result.municipalities:
        raise UnrecognisedText(f"{source}: {new.name} already has its days")
    result.municipalities[code] = Holidays(new.days, source)


def parse(year: int) -> Result:
    config = json.loads((HERE / "sources.json").read_text(encoding="utf-8"))["years"][str(year)]
    names = Names(load_municipalities())
    result = Result(year, {}, {}, [])
    for i, source in enumerate([config["resolution"], *config["amendments"]]):
        text = (FIXTURES / f"{source}.txt").read_text(encoding="utf-8")
        if f"año {year}" not in re.sub(r"\s+", " ", text[:3000]):
            raise UnrecognisedText(f"{source} is not about {year}")
        result.sources[source] = {"title": title(text), "url": url(source)}
        if i == 0:
            read_annex(text, year, names, source, result)
        else:
            read_amendment(text, year, names, source, result)
    return result


def to_json(result: Result) -> str:
    data = {
        "year": result.year,
        "region": "ES-AN",
        "sources": result.sources,
        "municipalities": {
            code: {"days": h.days, "source": h.source}
            for code, h in sorted(result.municipalities.items())
        },
    }
    return json.dumps(data, ensure_ascii=False, indent=2) + "\n"


def main() -> None:
    result = parse(int(sys.argv[1]))
    sys.stdout.write(to_json(result))
    for note in result.review:
        print(f"review: {note}", file=sys.stderr)
    print(f"{len(result.municipalities)} municipalities", file=sys.stderr)


if __name__ == "__main__":
    main()
