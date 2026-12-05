from __future__ import annotations

import json
import re
from dataclasses import dataclass
from importlib import resources

from plazos_es.errors import PlazosError
from plazos_es.types import Language, Municipality, Warning

_DATA = resources.files("plazos_es.data")
TERRITORIES: dict[str, dict[str, str | None]] = {
    t["code"]: t
    for t in json.loads(_DATA.joinpath("territories.json").read_text(encoding="utf-8"))[
        "territories"
    ]
}

MUNICIPALITIES: tuple[Municipality, ...] = tuple(
    Municipality(m["code"], m["name"])
    for path in sorted(_DATA.iterdir(), key=lambda p: p.name)
    if path.name.startswith("municipalities-")
    for m in json.loads(path.read_text(encoding="utf-8"))["municipalities"]
)
_MUNICIPALITY_NAMES = {m.code: m.name for m in MUNICIPALITIES}


def municipalities() -> tuple[Municipality, ...]:
    """The municipalities whose names are in the data, with their INE code, for
    choosing one by name: today the 785 of Andalucía."""
    return MUNICIPALITIES


# INE province (first two digits of a municipality code) to its community.
PROVINCE_TO_REGION = {
    "01": "ES-PV", "02": "ES-CM", "03": "ES-VC", "04": "ES-AN", "05": "ES-CL",
    "06": "ES-EX", "07": "ES-IB", "08": "ES-CT", "09": "ES-CL", "10": "ES-EX",
    "11": "ES-AN", "12": "ES-VC", "13": "ES-CM", "14": "ES-AN", "15": "ES-GA",
    "16": "ES-CM", "17": "ES-CT", "18": "ES-AN", "19": "ES-CM", "20": "ES-PV",
    "21": "ES-AN", "22": "ES-AR", "23": "ES-AN", "24": "ES-CL", "25": "ES-CT",
    "26": "ES-RI", "27": "ES-GA", "28": "ES-MD", "29": "ES-AN", "30": "ES-MC",
    "31": "ES-NC", "32": "ES-GA", "33": "ES-AS", "34": "ES-CL", "35": "ES-CN",
    "36": "ES-GA", "37": "ES-CL", "38": "ES-CN", "39": "ES-CB", "40": "ES-CL",
    "41": "ES-AN", "42": "ES-CL", "43": "ES-CT", "44": "ES-AR", "45": "ES-CM",
    "46": "ES-VC", "47": "ES-CL", "48": "ES-PV", "49": "ES-CL", "50": "ES-AR",
    "51": "ES-CE", "52": "ES-ML",
}  # fmt: skip

MUNICIPALITY = re.compile(r"^INE-(\d{2})\d{3}$")


@dataclass(frozen=True)
class Place:
    code: str
    chain: tuple[str, ...]  # the code itself, then its parent, up to "ES"


def _chain(code: str) -> list[str]:
    chain: list[str] = []
    at: str | None = code
    while at:
        chain.append(at)
        at = TERRITORIES[at]["parent"] if at in TERRITORIES else None
    return chain


def territory_name(code: str) -> str:
    """'Andalucía', 'Málaga'; a municipality not in the data keeps its code."""
    known = TERRITORIES.get(code)
    return str(known["name"]) if known else _MUNICIPALITY_NAMES.get(code, code)


def resolve_places(codes: object, language: Language) -> tuple[list[Place], list[Warning]]:
    if isinstance(codes, str) or not isinstance(codes, (list, tuple)) or not codes:
        raise PlazosError(
            "no-territory", 'Give at least one territory, such as ["ES-AN"] (decisión 0006).'
        )
    places: list[Place] = []
    warnings: list[Warning] = []
    for code in dict.fromkeys(codes):
        if code in TERRITORIES:
            places.append(Place(code, tuple(_chain(code))))
            if code == "ES-CN":
                warnings.append(_island_warning(language))
            continue
        match = MUNICIPALITY.match(code) if isinstance(code, str) else None
        region = PROVINCE_TO_REGION.get(match.group(1)) if match else None
        if not region:
            raise PlazosError(
                "unknown-territory",
                f"Unknown territory {code!r}. Use a community such as 'ES-AN', an island such as "
                "'ES-CN-TF', or a municipality as 'INE-' and its five-digit INE code.",
            )
        places.append(Place(code, (code, *_chain(region))))
        if region == "ES-CN":
            warnings.append(_island_warning(language))
    return places, warnings


def _island_warning(language: Language) -> Warning:
    if language == "es":
        text = (
            'En Canarias cada isla tiene su festivo: indica la isla, por ejemplo "ES-CN-TF", '
            "para tenerlo en cuenta."
        )
    else:
        text = (
            "In the Canary Islands each island has its own holiday: give the island, such as "
            '"ES-CN-TF", to count it.'
        )
    return Warning("island-not-given", text)
