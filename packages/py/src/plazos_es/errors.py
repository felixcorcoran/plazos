"""Every error the library raises, with a stable code to branch on."""

from __future__ import annotations


class PlazosError(ValueError):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code


class NoDataForYearError(PlazosError):
    def __init__(self, year: int, available: list[int]) -> None:
        super().__init__(
            "no-data-for-year",
            f"No calendar of non-working days for {year}. This version of plazos-es has "
            f"{', '.join(map(str, available))}: update it to a version with {year}.",
        )
        self.year = year
        self.available = available
