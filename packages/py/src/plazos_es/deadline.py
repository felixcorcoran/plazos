"""When a deadline runs out, with every step explained (decisión 0007)."""

from __future__ import annotations

import calendar as _calendar
from collections.abc import Iterable
from datetime import date

from plazos_es.calendar import DayRules, available_years, local_warnings, why_non_working
from plazos_es.dates import from_day_number, to_day_number, to_iso_date
from plazos_es.errors import NoDataForYearError, PlazosError
from plazos_es.messages import LAW, amount_text, text
from plazos_es.territories import resolve_places
from plazos_es.types import (
    DayInfo,
    DeadlineResult,
    FilingGrace,
    Language,
    Reason,
    Regime,
    RegistryDate,
    Source,
    Step,
    Unit,
    Warning,
)

UNITS: tuple[Unit, ...] = ("business-days", "calendar-days", "months", "years")
MAX = {"business-days": 3660, "calendar-days": 3660, "months": 1200, "years": 100}


def _rules(
    regime: object,
    territories: object,
    extra_non_working_days: Iterable[str | date] | None,
    language: object,
    urgent: bool,
) -> tuple[DayRules, list[Warning]]:
    if regime != "administrative" and regime != "civil-procedure":
        raise PlazosError(
            "invalid-regime",
            f"Unknown regime {regime!r}: use 'administrative' (Ley 39/2015) or "
            "'civil-procedure' (LEC). There is no default (decisión 0004).",
        )
    lang: Language = "en" if language == "en" else "es"
    places, warnings = resolve_places(territories, lang)
    extra = frozenset(to_day_number(d) for d in (extra_non_working_days or ()))
    has_island = any(len(p.chain) > 2 and "ES-CN" in p.chain for p in places)
    kept: list[Warning] = []
    for w in warnings:
        if has_island and w.code == "island-not-given":
            continue
        if w not in kept:
            kept.append(w)
    rules = DayRules(
        regime=regime,
        places=tuple(places),
        extra=extra,
        urgent=regime == "civil-procedure" and urgent,
        language=lang,
    )
    return rules, kept


def deadline(
    *,
    from_: str | date,
    amount: int,
    unit: Unit,
    regime: Regime,
    territories: Iterable[str],
    extra_non_working_days: Iterable[str | date] | None = None,
    language: Language = "es",
    urgent: bool = False,
) -> DeadlineResult:
    """The last day to act.

    ``from_`` is the day of the notification or publication (``from`` is a
    Python keyword); counting starts the next day.
    """
    rules, warnings = _rules(regime, list(territories), extra_non_working_days, language, urgent)
    if unit not in UNITS:
        raise PlazosError("invalid-unit", f"Unknown unit {unit!r}: use one of {', '.join(UNITS)}.")
    if isinstance(amount, bool) or not isinstance(amount, int) or not 1 <= amount <= MAX[unit]:
        raise PlazosError(
            "invalid-amount",
            f"The amount must be a whole number from 1 to {MAX[unit]} for {unit}: got {amount!r}.",
        )

    lang = rules.language
    law = LAW[rules.regime]
    start = to_day_number(from_)
    from_iso = to_iso_date(start)
    steps: list[Step] = []
    article = law["start_months"] if unit in ("months", "years") else law["start"]
    steps.append(
        Step(
            "start",
            from_iso,
            text(lang, "start", from_iso, amount_text(amount, unit, lang), article),
            source=Source(f"{law['name']}, {article}", url=law["url"]),
        )
    )

    if unit == "business-days":
        counted = 0
        day = start
        while counted < amount:
            day += 1
            reason = why_non_working(day, rules)
            if reason:
                steps.append(Step("skipped", to_iso_date(day), reason.text, reason=reason))
            else:
                counted += 1
                steps.append(
                    Step(
                        "counted",
                        to_iso_date(day),
                        text(lang, "counted", counted, amount),
                        count=counted,
                    )
                )
        last = day
    else:
        if unit == "calendar-days":
            target = start + amount
            why = text(lang, "target_days", amount_text(amount, unit, lang))
            article = law["start"]
        else:
            d = from_day_number(start)
            months = amount if unit == "months" else amount * 12
            index = d.month - 1 + months
            year, month = d.year + index // 12, index % 12 + 1
            length = _calendar.monthrange(year, month)[1]
            target = to_day_number(date(year, month, min(d.day, length)))
            why = text(lang, "target_same_day" if d.day <= length else "target_last_day")
            article = law["months"]
        steps.append(
            Step(
                "target",
                to_iso_date(target),
                why,
                source=Source(f"{law['name']}, {article}", url=law["url"]),
            )
        )
        last = _extend(target, rules, steps)

    last_iso = to_iso_date(last)
    steps.append(Step("end", last_iso, text(lang, "end", last_iso)))

    # Local holidays are only missing for the years the count went through.
    grace_number = _next_working_day(last + 1, rules) if rules.regime == "civil-procedure" else last
    warnings = [
        *local_warnings(
            rules.places,
            from_day_number(start + 1).year,
            from_day_number(grace_number).year,
            lang,
        ),
        *warnings,
    ]
    grace: FilingGrace | None = None
    if rules.regime == "civil-procedure":
        grace_day = to_iso_date(grace_number)
        grace = FilingGrace(
            grace_day,
            "15:00",
            Source("Ley de Enjuiciamiento Civil, art. 135.5", url=LAW["civil-procedure"]["url"]),
        )
        warnings.append(Warning("civil-procedure-grace-period", text(lang, "grace", grace_day)))
    return DeadlineResult(last_iso, tuple(steps), tuple(warnings), grace)


def _extend(target: int, rules: DayRules, steps: list[Step]) -> int:
    """If the target day is non-working, move to the next working day, recording each day."""
    law = LAW[rules.regime]
    day = target
    reason = why_non_working(day, rules)
    if not reason:
        return day
    steps.append(
        Step(
            "extended",
            to_iso_date(day),
            f"{reason.text}. {text(rules.language, 'extended', law['extension'])}",
            reason=reason,
            source=Source(f"{law['name']}, {law['extension']}", url=law["url"]),
        )
    )
    while True:
        day += 1
        reason = why_non_working(day, rules)
        if not reason:
            return day
        steps.append(Step("skipped", to_iso_date(day), reason.text, reason=reason))


def _next_working_day(day: int, rules: DayRules) -> int:
    while why_non_working(day, rules):
        day += 1
    return day


def day_info(
    value: str | date,
    *,
    regime: Regime,
    territories: Iterable[str],
    extra_non_working_days: Iterable[str | date] | None = None,
    language: Language = "es",
    urgent: bool = False,
) -> DayInfo:
    """Whether a day counts, and if not, why."""
    rules, _ = _rules(regime, list(territories), extra_non_working_days, language, urgent)
    day = to_day_number(value)
    reason = why_non_working(day, rules)
    return DayInfo(to_iso_date(day), reason is None, reason)


def is_business_day(
    value: str | date,
    *,
    regime: Regime,
    territories: Iterable[str],
    extra_non_working_days: Iterable[str | date] | None = None,
    urgent: bool = False,
) -> bool:
    return day_info(
        value,
        regime=regime,
        territories=territories,
        extra_non_working_days=extra_non_working_days,
        urgent=urgent,
    ).working


def non_working_days(
    year: int,
    *,
    regime: Regime,
    territories: Iterable[str],
    extra_non_working_days: Iterable[str | date] | None = None,
    language: Language = "es",
    urgent: bool = False,
) -> list[DayInfo]:
    """Every non-working day of a year other than Saturdays and Sundays."""
    if year not in available_years():
        raise NoDataForYearError(year, available_years())
    rules, _ = _rules(regime, list(territories), extra_non_working_days, language, urgent)
    out: list[DayInfo] = []
    for day in range(to_day_number(date(year, 1, 1)), to_day_number(date(year, 12, 31)) + 1):
        reason: Reason | None = why_non_working(day, rules)
        if reason and reason.kind not in ("saturday", "sunday"):
            out.append(DayInfo(to_iso_date(day), False, reason))
    return out


def electronic_registry_effective_date(
    value: str | date,
    *,
    territory: str,
    extra_non_working_days: Iterable[str | date] | None = None,
    language: Language = "es",
) -> RegistryDate:
    """The day a filing in an electronic registry counts as made (Ley 39/2015, art. 31.2.b).

    Only the registry's own territory counts (art. 31.3).
    """
    rules, _ = _rules("administrative", [territory], extra_non_working_days, language, False)
    day = to_day_number(value)
    reason = why_non_working(day, rules)
    if not reason:
        return RegistryDate(to_iso_date(day), True, to_iso_date(day))
    effective = to_iso_date(_next_working_day(day + 1, rules))
    return RegistryDate(to_iso_date(day), False, effective, reason)
