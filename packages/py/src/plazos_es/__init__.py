"""Legal deadlines in Spain. See https://github.com/felixcorcoran/plazos."""

from plazos_es.calendar import available_years
from plazos_es.dates import InvalidDateError
from plazos_es.deadline import (
    day_info,
    deadline,
    electronic_registry_effective_date,
    is_business_day,
    non_working_days,
)
from plazos_es.errors import NoDataForYearError, PlazosError
from plazos_es.territories import municipalities
from plazos_es.types import (
    DayInfo,
    DeadlineResult,
    FilingGrace,
    Municipality,
    Reason,
    RegistryDate,
    Source,
    Step,
    Warning,
)

__all__ = [
    "DayInfo",
    "DeadlineResult",
    "FilingGrace",
    "InvalidDateError",
    "Municipality",
    "NoDataForYearError",
    "PlazosError",
    "Reason",
    "RegistryDate",
    "Source",
    "Step",
    "Warning",
    "available_years",
    "day_info",
    "deadline",
    "electronic_registry_effective_date",
    "is_business_day",
    "municipalities",
    "non_working_days",
]
