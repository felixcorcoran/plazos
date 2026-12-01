"""The reader against the four resolutions saved from the BOE, and the data checks.

Run with: python -m pytest tools/boe
"""

from __future__ import annotations

import json
import sys
from datetime import date
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parent))
import parse_resolution as reader

ROOT = Path(__file__).resolve().parents[2]
FIXTURES = Path(__file__).parent / "fixtures"
# Every year in data/ and the resolution it was read from: a new year is tested
# as soon as its data and its saved XML are added.
RESOLUTIONS = {
    int(path.stem): next(iter(json.loads(path.read_text(encoding="utf-8"))["sources"]))
    for path in sorted((ROOT / "data").glob("[0-9][0-9][0-9][0-9].json"))
}
TERRITORIES = {
    t["code"]
    for t in json.loads((ROOT / "data/territories.json").read_text(encoding="utf-8"))["territories"]
}


@pytest.mark.parametrize(("year", "source"), RESOLUTIONS.items())
def test_reading_the_boe_gives_exactly_the_data_published(year: int, source: str) -> None:
    xml = (FIXTURES / f"{source}.xml").read_text(encoding="utf-8")
    published = (ROOT / f"data/{year}.json").read_text(encoding="utf-8")
    assert reader.to_json(reader.parse(xml)) == published


@pytest.mark.parametrize("year", RESOLUTIONS)
def test_every_day_is_a_real_date_in_known_territories_with_a_source(year: int) -> None:
    data = json.loads((ROOT / f"data/{year}.json").read_text(encoding="utf-8"))
    assert data["year"] == year
    for day in data["days"]:
        assert date.fromisoformat(day["date"]).year == year
        assert day["in"] and set(day["in"]) <= TERRITORIES, day
        assert set(day.get("except", [])) <= TERRITORIES, day
        assert day["source"] in data["sources"], day
    national = {d["date"][5:] for d in data["days"] if d["in"] == ["ES"]}
    assert "12-25" in national or date(year, 12, 25).weekday() >= 5


def test_an_unknown_community_is_an_error_not_a_guess() -> None:
    with pytest.raises(reader.UnrecognisedText):
        reader.regions_in("Inhábil en la Comunidad Autónoma de Atlántida.")


def test_an_unknown_note_is_an_error() -> None:
    xml = (FIXTURES / "BOE-A-2025-23702.xml").read_text(encoding="utf-8")
    changed = xml.replace(
        "En la Comunidad Autónoma de Cataluña, la Orden",
        "En la Comunidad Autónoma de Cataluña, una regla nueva. La Orden",
    ).replace("territorio de Arán", "valle")
    with pytest.raises(reader.UnrecognisedText):
        reader.parse(changed)


def test_names_with_a_shared_word_are_told_apart() -> None:
    assert reader.regions_in("Inhábil en Castilla-La Mancha y en Castilla y León.") == [
        "ES-CL",
        "ES-CM",
    ]


# ------------------------------------------------------- finding a new year

import update_year  # noqa: E402


def summary_fixture() -> bytes:
    return (FIXTURES / "sumario-20261114.json").read_bytes()


def test_the_resolution_is_found_in_a_daily_summary() -> None:
    summary = json.loads(summary_fixture())
    assert update_year.find_in_summary(summary, 2027) == "BOE-A-2026-23826"
    assert update_year.find_in_summary(summary, 2028) is None


def test_finding_walks_back_from_the_newest_day_and_skips_days_without_a_boe() -> None:
    asked: list[str] = []

    def get(url: str, accept: str) -> bytes | None:
        asked.append(url[-8:])
        return summary_fixture() if url.endswith("20261114") else None

    found = update_year.find(2027, date(2026, 11, 10), date(2026, 11, 16), get)
    assert found == "BOE-A-2026-23826"
    assert asked == ["20261116", "20261115", "20261114"]


def test_the_pull_request_lists_every_day_for_review() -> None:
    xml = (FIXTURES / "BOE-A-2026-23826.xml").read_text(encoding="utf-8")
    body = update_year.pull_request_body(reader.parse(xml))
    assert "BOE-A-2026-23826" in body
    assert "| 2027-03-29 | ES-CT, ES-IB, ES-NC, ES-PV, ES-RI, ES-VC | ES-CT-ARAN |" in body
    assert "- [ ] Cada fecha y cada comunidad coinciden con el anexo del BOE." in body
