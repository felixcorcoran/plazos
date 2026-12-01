import random
from datetime import date, timedelta
from typing import Any

import pytest

from plazos_es import (
    PlazosError,
    day_info,
    deadline,
    electronic_registry_effective_date,
    is_business_day,
    non_working_days,
)
from tests.conftest import shared_cases

SHARED = shared_cases("deadlines.json")


def kwargs(case_input: dict[str, Any]) -> dict[str, Any]:
    """The shared JSON uses the TypeScript names; map them to Python's."""
    names = {"from": "from_", "extraNonWorkingDays": "extra_non_working_days"}
    out = {names.get(k, k): v for k, v in case_input.items() if k != "date"}
    # Python requires the argument, so leaving it out fails before the call;
    # None checks the same validation as the TypeScript package.
    out.setdefault("regime", None)
    return out


@pytest.mark.parametrize("case", SHARED["deadlines"], ids=lambda c: c["name"])
def test_shared_deadlines(case: dict[str, Any]) -> None:
    result = deadline(**kwargs(case["input"]))
    expected = case["expected"]
    assert result.last_day == expected["lastDay"], case["why"]
    assert (result.filing_grace.date if result.filing_grace else None) == expected.get(
        "filingGrace"
    )
    assert sorted(w.code for w in result.warnings) == sorted(expected.get("warnings", []))


@pytest.mark.parametrize("case", SHARED["errors"], ids=lambda c: c["name"])
def test_shared_errors(case: dict[str, Any]) -> None:
    with pytest.raises(PlazosError) as raised:
        deadline(**kwargs(case["input"]))
    assert raised.value.code == case["code"]


@pytest.mark.parametrize("case", SHARED["days"], ids=lambda c: c["why"][:40])
def test_shared_days(case: dict[str, Any]) -> None:
    info = day_info(case["input"]["date"], **kwargs(case["input"]))
    assert info.working is case["expected"]["working"]
    assert (info.reason.kind if info.reason else None) == case["expected"].get("reason")
    assert is_business_day(case["input"]["date"], **kwargs(case["input"])) is info.working


@pytest.mark.parametrize("case", SHARED["explained"], ids=lambda c: c["name"])
def test_shared_explanations_word_for_word(case: dict[str, Any]) -> None:
    result = deadline(**kwargs(case["input"]))
    assert result.last_day == case["expected"]["lastDay"]
    got = []
    for s in result.steps:
        step: dict[str, Any] = {"kind": s.kind, "date": s.date, "text": s.text}
        if s.reason:
            step["reason"] = s.reason.kind
            step["source"] = s.reason.source.id if s.reason.source else None
        got.append(step)
    assert got == case["expected"]["steps"]
    assert [w.text for w in result.warnings] == case["expected"]["warnings"]


@pytest.mark.parametrize("case", SHARED["registry"], ids=lambda c: c["why"][:40])
def test_shared_registry(case: dict[str, Any]) -> None:
    got = electronic_registry_effective_date(
        case["input"]["date"], territory=case["input"]["territory"]
    )
    assert got.effective_date == case["expected"]["effectiveDate"]


def test_explanation_shows_each_day_and_the_source_of_holidays() -> None:
    result = deadline(
        from_="2026-03-10",
        amount=10,
        unit="business-days",
        regime="administrative",
        territories=["ES-GA"],
    )
    kinds = [s.kind for s in result.steps]
    assert kinds[0] == "start" and kinds[-1] == "end"
    assert kinds.count("counted") == 10
    holiday = next(s for s in result.steps if s.date == "2026-03-19")
    assert holiday.reason is not None and holiday.reason.source is not None
    assert holiday.reason.source.id == "BOE-A-2025-23702"
    assert holiday.text == "Inhábil en Galicia"


def test_same_texts_as_typescript_in_english() -> None:
    result = deadline(
        from_=date(2026, 1, 31),
        amount=1,
        unit="months",
        regime="administrative",
        territories=["ES-MD"],
        language="en",
    )
    assert result.steps[0].text.startswith("Notified or published on 31 January 2026.")
    target = next(s for s in result.steps if s.kind == "target")
    assert target.date == "2026-02-28" and "no such day" in target.text


def test_properties_on_random_deadlines() -> None:
    rng = random.Random(7)
    territories = ["ES-MD", "ES-AN", "ES-CT", "ES-CN-TF", "ES-PV"]
    for _ in range(400):
        unit = rng.choice(["business-days", "calendar-days", "months"])
        options: dict[str, Any] = {
            "from_": (date(2024, 1, 1) + timedelta(days=rng.randrange(3 * 365))).isoformat(),
            "unit": unit,
            "regime": rng.choice(["administrative", "civil-procedure"]),
            "territories": [rng.choice(territories)],
        }
        amount = 1 + rng.randrange(6 if unit == "months" else 25)
        a = deadline(amount=amount, **options)
        b = deadline(amount=amount + 1, **options)
        common = {k: v for k, v in options.items() if k in ("regime", "territories")}
        assert is_business_day(a.last_day, **common), options
        assert b.last_day >= a.last_day
        assert a.last_day > options["from_"]


def test_non_working_days_of_a_year() -> None:
    days = non_working_days(2026, regime="administrative", territories=["ES-AN"])
    assert "2026-12-07" in [d.date for d in days]
    assert all(d.reason is not None and d.reason.kind not in ("saturday", "sunday") for d in days)
