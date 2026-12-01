"""Calendar dates without time or time zone (decisión 0003).

Dates come in and go out as ISO text, "2026-03-10", or as ``datetime.date``,
which is already a date without a time. Day numbers (whole days since
1970-01-01) are the same as in the TypeScript package, so both can be checked
against the same cases.
"""

from __future__ import annotations

import re
from datetime import date

from plazos_es.errors import PlazosError

ISO = re.compile(r"^(\d{4})-(\d{2})-(\d{2})$")
_EPOCH = date(1970, 1, 1).toordinal()


class InvalidDateError(PlazosError):
    """A value that is not a calendar date in "YYYY-MM-DD" form."""

    def __init__(self, value: object) -> None:
        super().__init__("invalid-date", f'Not a valid date, expected "YYYY-MM-DD": {value!r}')
        self.value = value


def to_date(value: str | date) -> date:
    """ "2026-03-10" (or a ``date``) to a ``date``; rejects anything else.

    ``date.fromisoformat`` alone is not enough: from Python 3.11 it also
    accepts forms such as "20260310", which the TypeScript package rejects.
    """
    if isinstance(value, date) and not hasattr(value, "hour"):
        return value
    if not isinstance(value, str) or not ISO.match(value):
        raise InvalidDateError(value)
    try:
        return date.fromisoformat(value)
    except ValueError as exc:
        raise InvalidDateError(value) from exc


def to_day_number(value: str | date) -> int:
    return to_date(value).toordinal() - _EPOCH


def from_day_number(days: int) -> date:
    return date.fromordinal(days + _EPOCH)


def to_iso_date(days: int) -> str:
    return from_day_number(days).isoformat()


def weekday(days: int) -> int:
    """ISO weekday: 1 is Monday, 7 is Sunday."""
    return from_day_number(days).isoweekday()
