from datetime import date, datetime
from typing import Any

import pytest

from plazos_es.dates import InvalidDateError, to_date, to_day_number, to_iso_date, weekday
from tests.conftest import shared_cases

CASES = shared_cases("dates.json")


@pytest.mark.parametrize("case", CASES["valid"], ids=lambda c: c["date"])
def test_shared_valid_dates(case: dict[str, Any]) -> None:
    assert to_day_number(case["date"]) == case["dayNumber"]
    assert to_iso_date(case["dayNumber"]) == case["date"]
    assert weekday(case["dayNumber"]) == case["weekday"]


@pytest.mark.parametrize("case", CASES["invalid"], ids=lambda c: repr(c["value"]))
def test_shared_invalid_dates(case: dict[str, Any]) -> None:
    with pytest.raises(InvalidDateError):
        to_day_number(case["value"])


def test_a_date_object_is_taken_as_it_is() -> None:
    assert to_date(date(2026, 3, 10)) == date(2026, 3, 10)


def test_a_datetime_is_not_a_date() -> None:
    # datetime is a subclass of date; taking it would drop the time silently.
    with pytest.raises(InvalidDateError):
        to_date(datetime(2026, 3, 10, 12, 0))


def test_forms_python_accepts_but_the_library_does_not() -> None:
    for value in ("20260310", "2026-W11-2", "2026-069"):
        with pytest.raises(InvalidDateError):
            to_date(value)
