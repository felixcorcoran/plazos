"""The shapes of results. Frozen dataclasses; the same fields as the TypeScript
package, in snake_case."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal

Unit = Literal["business-days", "calendar-days", "months", "years"]
Regime = Literal["administrative", "civil-procedure"]
Language = Literal["es", "en"]


@dataclass(frozen=True)
class Source:
    """Where a rule or a non-working day comes from: a BOE reference or a law and article."""

    id: str
    title: str | None = None
    url: str | None = None


@dataclass(frozen=True)
class Reason:
    """Why a day does not count."""

    kind: Literal["saturday", "sunday", "holiday", "extra", "august", "christmas"]
    text: str
    source: Source | None = None
    territories: tuple[str, ...] = ()


@dataclass(frozen=True)
class Step:
    kind: Literal["start", "counted", "skipped", "target", "extended", "end"]
    date: str
    text: str
    count: int | None = None
    reason: Reason | None = None
    source: Source | None = None


@dataclass(frozen=True)
class Warning:
    code: Literal["no-local-holidays", "island-not-given", "civil-procedure-grace-period"]
    text: str


@dataclass(frozen=True)
class Municipality:
    """A municipality with its INE code, such as ``Municipality("INE-29067", "Málaga")``."""

    code: str
    name: str


@dataclass(frozen=True)
class FilingGrace:
    """Civil procedure: a filing can be made until 15:00 on this day (LEC art. 135.5)."""

    date: str
    until: Literal["15:00"]
    source: Source


@dataclass(frozen=True)
class DeadlineResult:
    last_day: str
    steps: tuple[Step, ...]
    warnings: tuple[Warning, ...] = field(default_factory=tuple)
    filing_grace: FilingGrace | None = None


@dataclass(frozen=True)
class DayInfo:
    date: str
    working: bool
    reason: Reason | None = None


@dataclass(frozen=True)
class RegistryDate:
    date: str
    working: bool
    effective_date: str
    reason: Reason | None = None
