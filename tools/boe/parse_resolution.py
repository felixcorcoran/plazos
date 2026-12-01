"""Turns the BOE's yearly calendar of non-working days into data/<year>.json.

The resolution of the Secretaría de Estado de Función Pública lists, month by
month, which days are non-working nationally and in each autonomous community
("Día 19: Inhábil en las Comunidades Autónomas de Galicia, de la Región de
Murcia…"), and adds notes for the Canary Islands and Arán. This reads that
text into data, and fails on anything it does not recognise: a person reviews
the result against the BOE before it is published (decisión 0005).

Usage: python tools/boe/parse_resolution.py BOE-A-2025-23702.xml > data/2026.json
Only the standard library is used.
"""

from __future__ import annotations

import html
import json
import re
import sys
from dataclasses import dataclass, field
from datetime import date
from pathlib import Path

MONTHS = {
    "enero": 1, "febrero": 2, "marzo": 3, "abril": 4, "mayo": 5, "junio": 6,
    "julio": 7, "agosto": 8, "septiembre": 9, "octubre": 10, "noviembre": 11,
    "diciembre": 12,
}  # fmt: skip

# Each community's name as the BOE writes it, and its ISO 3166-2 code. The
# longer names come first so "Castilla-La Mancha" is not read as "Castilla".
REGIONS = [
    (r"Castilla[- ]La Mancha", "ES-CM"),
    (r"Castilla y León", "ES-CL"),
    (r"Andalucía", "ES-AN"),
    (r"Aragón", "ES-AR"),
    (r"Principado de Asturias|Asturias", "ES-AS"),
    (r"Illes Balears|Islas Baleares", "ES-IB"),
    (r"Canarias", "ES-CN"),
    (r"Cantabria", "ES-CB"),
    (r"Cataluña", "ES-CT"),
    (r"Extremadura", "ES-EX"),
    (r"Galicia", "ES-GA"),
    (r"Comunidad de Madrid|Madrid", "ES-MD"),
    (r"Región de Murcia|Murcia", "ES-MC"),
    (r"Comunidad Foral de Navarra|Navarra", "ES-NC"),
    (r"País Vasco", "ES-PV"),
    (r"La Rioja", "ES-RI"),
    (r"Comunitat Valenciana", "ES-VC"),
    (r"Ciudad de Ceuta|Ceuta", "ES-CE"),
    (r"Ciudad de Melilla|Melilla", "ES-ML"),
]

ISLANDS = {
    "El Hierro": ["ES-CN-HI"],
    "Fuerteventura": ["ES-CN-FV"],
    "Gran Canaria": ["ES-CN-GC"],
    "La Gomera": ["ES-CN-GO"],
    "La Palma": ["ES-CN-LP"],
    "Lanzarote y La Graciosa": ["ES-CN-LZ", "ES-CN-GR"],
    "Lanzarote": ["ES-CN-LZ"],
    "Tenerife": ["ES-CN-TF"],
}

# Words that may remain once the communities are taken out of a sentence.
CONNECTORS = re.compile(
    r"\b(Inhábil|en|las?|los|del?|y|así|como|Comunidad(es)?|Autónomas?|Foral|Ciudad(es)?)\b"
)


class UnrecognisedText(ValueError):
    """The resolution says something this reader does not know how to read."""


@dataclass
class Day:
    date: str
    within: list[str]
    source: str
    except_: list[str] = field(default_factory=list)
    note: str | None = None

    def as_json(self) -> dict[str, object]:
        out: dict[str, object] = {"date": self.date, "in": self.within}
        if self.except_:
            out["except"] = self.except_
        if self.note:
            out["note"] = self.note
        out["source"] = self.source
        return out


@dataclass
class Result:
    year: int
    source: str
    title: str
    days: list[Day]
    review: list[str]


def paragraphs(xml: str) -> list[str]:
    body = xml[xml.find("<texto>") :]
    found = re.findall(r"<p[^>]*>(.*?)</p>", body, re.S)
    return [re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", p))).strip() for p in found]


def regions_in(sentence: str) -> list[str]:
    """The communities a sentence names; fails if anything else is left over."""
    if re.search(r"todo el territorio nacional", sentence):
        return ["ES"]
    found: list[str] = []
    rest = sentence
    for pattern, code in REGIONS:
        if re.search(pattern, rest):
            found.append(code)
            rest = re.sub(pattern, " ", rest)
    leftover = re.sub(r"[\s,.:]+", " ", CONNECTORS.sub(" ", rest)).strip()
    if not found or leftover:
        raise UnrecognisedText(f"cannot read the territories in: {sentence!r} (left: {leftover!r})")
    return sorted(found)


def parse(xml: str) -> Result:
    source = re.search(r"<identificador>(BOE-A-[\d-]+)</identificador>", xml)
    title = re.search(r"<titulo>(.*?)</titulo>", xml, re.S)
    year_match = re.search(r"para el año (\d{4})", title.group(1) if title else "")
    if not (source and title and year_match):
        raise UnrecognisedText("not a BOE calendar of non-working days")
    year = int(year_match.group(1))
    ref = source.group(1)

    texts = paragraphs(xml)
    try:
        start = next(i for i, p in enumerate(texts) if re.match(r"^Enero:", p))
    except StopIteration as exc:
        raise UnrecognisedText("no annex starting in January") from exc

    days: list[Day] = []
    review: list[str] = []
    month = 0
    notes_from = len(texts)
    for i in range(start, len(texts)):
        p = texts[i]
        header = re.match(r"^(\w+): Todos los sábados y domingos del mes\.$", p)
        if header:
            month = MONTHS[header.group(1).lower()]
            continue
        entry = re.match(r"^Día (\d{1,2}): (Inhábil en .*)$", p)
        if entry and month:
            day = date(year, month, int(entry.group(1))).isoformat()
            days.append(Day(day, regions_in(entry.group(2)), ref))
            continue
        notes_from = i
        break

    for note in texts[notes_from:]:
        if re.match(r"^Notas aclaratorias:?$", note):
            continue
        if "islas de El Hierro" in note:
            days.extend(island_days(note, year, ref))
        elif "territorio de Arán" in note:
            aran(note, year, ref, days)
            if "recuperable" in note:
                review.append(f"Not read (about which holiday is made up at work): {note[:160]}…")
        elif "recuperable" in note:
            review.append(f"Not read (about which holiday is made up at work): {note[:160]}…")
        else:
            raise UnrecognisedText(f"unknown note: {note[:200]!r}")

    merged = merge(days)
    for day in merged:
        if date.fromisoformat(day.date).weekday() >= 5:
            review.append(f"{day.date} falls on a weekend; kept as the BOE lists it.")
    return Result(year, ref, title.group(1).strip(), merged, review)


def island_days(note: str, year: int, ref: str) -> list[Day]:
    quoted = note[note.find("«") :]
    found = re.findall(r"en ([A-ZÁÉÍÓÚ][\w ]+?): el (\d{1,2}) de (\w+)", quoted)
    if len(found) < 7:
        raise UnrecognisedText(f"expected the seven islands' holidays in: {note[:200]!r}")
    out = []
    for island, day, month in found:
        if island not in ISLANDS:
            raise UnrecognisedText(f"unknown island {island!r}")
        when = date(year, MONTHS[month.lower()], int(day)).isoformat()
        out.append(Day(when, ISLANDS[island], ref, note=f"Fiesta insular de {island}"))
    return out


def aran(note: str, year: int, ref: str, days: list[Day]) -> None:
    """In Arán one Catalan holiday is moved to 17 June (Fiesta de Arán)."""
    m = re.search(
        r"la fiesta del día (\d{1,2}) de (\w+) \([^)]*\) queda sustituida por la de "
        r"(\d{1,2}) de (\w+)",
        note,
    )
    if not m:
        raise UnrecognisedText(f"cannot read the Arán substitution: {note[:200]!r}")
    replaced = date(year, MONTHS[m.group(2).lower()], int(m.group(1))).isoformat()
    instead = date(year, MONTHS[m.group(4).lower()], int(m.group(3))).isoformat()
    for day in days:
        if day.date == replaced and "ES-CT" in day.within:
            day.except_.append("ES-CT-ARAN")
    days.append(Day(instead, ["ES-CT-ARAN"], ref, note="Fiesta de Arán"))


def merge(days: list[Day]) -> list[Day]:
    """One entry per date, with every territory where it is non-working."""
    # Only entries with the same note are merged: an island's holiday keeps its
    # own entry, so explaining a deadline in Ceuta never mentions La Palma.
    by_key: dict[tuple[str, str], Day] = {}
    for day in days:
        key = (day.date, day.note or "")
        known = by_key.get(key)
        if known is None:
            by_key[key] = Day(day.date, list(day.within), day.source, list(day.except_), day.note)
            continue
        known.within = sorted(set(known.within) | set(day.within))
        known.except_ = sorted(set(known.except_) | set(day.except_))
    for day in by_key.values():
        if "ES" in day.within:
            day.within = ["ES"]
    return [by_key[k] for k in sorted(by_key)]


def to_json(result: Result) -> str:
    data = {
        "year": result.year,
        "sources": {
            result.source: {
                "title": result.title,
                "url": f"https://www.boe.es/diario_boe/txt.php?id={result.source}",
            }
        },
        "days": [d.as_json() for d in result.days],
    }
    return json.dumps(data, ensure_ascii=False, indent=2) + "\n"


def main(argv: list[str]) -> int:
    if len(argv) != 2:
        print(__doc__, file=sys.stderr)
        return 2
    result = parse(Path(argv[1]).read_text(encoding="utf-8"))
    sys.stdout.write(to_json(result))
    for line in result.review:
        print(f"review: {line}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
