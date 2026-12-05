"""Whether a day counts, and if not, why (with the source)."""

from __future__ import annotations

import json
from dataclasses import dataclass
from importlib import resources
from typing import Any

from plazos_es.dates import from_day_number, to_day_number
from plazos_es.errors import NoDataForYearError
from plazos_es.messages import LAW, text
from plazos_es.territories import Place, territory_name
from plazos_es.types import Language, Reason, Regime, Source, Warning

_DATA = resources.files("plazos_es.data")
YEARS: dict[int, dict[str, Any]] = {}
DAYS: dict[int, list[dict[str, Any]]] = {}
for _path in sorted(_DATA.iterdir(), key=lambda p: p.name):
    if _path.name[:4].isdigit() and _path.name.endswith(".json"):
        _calendar = json.loads(_path.read_text(encoding="utf-8"))
        YEARS[_calendar["year"]] = _calendar
        for _day in _calendar["days"]:
            DAYS.setdefault(to_day_number(_day["date"]), []).append(_day)


# Each municipality's local holidays, by day, with the bulletin they come from;
# the years each municipality has them for, and the communities with any.
LOCAL_DAYS: dict[int, list[tuple[str, Source]]] = {}
LOCAL_YEARS: dict[str, set[int]] = {}
LOCAL_REGIONS: set[str] = set()
for _path in sorted(_DATA.iterdir(), key=lambda p: p.name):
    if _path.name.startswith("local-") and _path.name.endswith(".json"):
        _local = json.loads(_path.read_text(encoding="utf-8"))
        LOCAL_REGIONS.add(_local["region"])
        for _code, _entry in _local["municipalities"].items():
            LOCAL_YEARS.setdefault(_code, set()).add(_local["year"])
            _known = _local["sources"].get(_entry["source"], {})
            _cited = Source(_entry["source"], _known.get("title"), _known.get("url"))
            for _date in _entry["days"]:
                LOCAL_DAYS.setdefault(to_day_number(_date), []).append((_code, _cited))


def available_years() -> list[int]:
    return sorted(YEARS)


@dataclass(frozen=True)
class DayRules:
    regime: Regime
    places: tuple[Place, ...]
    extra: frozenset[int]
    urgent: bool
    language: Language


def why_non_working(day: int, rules: DayRules) -> Reason | None:
    """Why a day does not count, or None. Non-working in any place = non-working (art. 30.6)."""
    d = from_day_number(day)
    if d.year not in YEARS:
        raise NoDataForYearError(d.year, available_years())
    lang = rules.language
    law = LAW[rules.regime]

    weekday = d.isoweekday()
    if weekday in (6, 7):
        source = Source(f"{law['name']}, {law['non_working']}", url=law["url"])
        if weekday == 6:
            return Reason("saturday", text(lang, "saturday"), source)
        return Reason("sunday", text(lang, "sunday"), source)

    if rules.regime == "civil-procedure":
        lec = Source("Ley de Enjuiciamiento Civil, art. 130.2", url=LAW["civil-procedure"]["url"])
        if (d.month == 12 and d.day >= 24) or (d.month == 1 and d.day <= 6):
            return Reason("christmas", text(lang, "christmas"), lec)
        if d.month == 8 and not rules.urgent:
            return Reason("august", text(lang, "august"), lec)

    for entry in DAYS.get(day, []):
        matched: dict[str, None] = {}
        for place in rules.places:
            within = any(c in entry["in"] for c in place.chain)
            excluded = any(c in entry.get("except", []) for c in place.chain)
            if within and not excluded:
                for c in place.chain:
                    if c in entry["in"]:
                        matched[c] = None
        if not matched:
            continue
        where = ", ".join(territory_name(c) for c in matched)
        known = YEARS[d.year]["sources"].get(entry["source"], {})
        message = text(lang, "holiday", where)
        if entry.get("note"):
            message = f"{message}: {entry['note']}"
        return Reason(
            "holiday",
            message,
            Source(entry["source"], known.get("title"), known.get("url")),
            tuple(matched),
        )

    # A municipality's local holidays (in Andalucía, the Orden of the
    # Consejería de Justicia makes them non-working for deadlines too).
    codes = {p.code for p in rules.places}
    local = [(code, source) for code, source in LOCAL_DAYS.get(day, []) if code in codes]
    if local:
        where = ", ".join(territory_name(code) for code, _ in local)
        return Reason(
            "holiday",
            f"{text(lang, 'holiday', where)}: {text(lang, 'local_holiday')}",
            local[0][1],
            tuple(code for code, _ in local),
        )

    if day in rules.extra:
        return Reason("extra", text(lang, "extra"))
    return None


def local_warnings(
    places: tuple[Place, ...], first: int, last: int, language: Language
) -> list[Warning]:
    """A warning for each municipality asked about whose local holidays are not in
    the data for some year from ``first`` to ``last``: those days may be missing."""
    warnings: list[Warning] = []
    for place in places:
        if not place.code.startswith("INE-"):
            continue
        known = LOCAL_YEARS.get(place.code, set())
        missing = [y for y in range(first, last + 1) if y not in known]
        if not missing:
            continue
        # Where the community has local data, say which years are missing.
        region = place.chain[1] if len(place.chain) > 1 else ""
        years = missing if region in LOCAL_REGIONS else []
        name = territory_name(place.code)
        warnings.append(
            Warning("no-local-holidays", text(language, "no_local_holidays", name, years))
        )
    return warnings
