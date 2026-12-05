"""The reader against the resolutions saved from the BOJA, and the data checks.

Run with: python -m pytest tools/boja
"""

from __future__ import annotations

import json
import sys
from collections import Counter
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parent))
import parse_fiestas as reader

ROOT = Path(__file__).resolve().parents[2]
LOCAL = ROOT / "data/local/ES-AN"
YEARS = sorted(int(p.stem) for p in LOCAL.glob("[0-9][0-9][0-9][0-9].json"))
MUNICIPALITIES = json.loads((ROOT / "data/municipalities/ES-AN.json").read_text(encoding="utf-8"))
CODES = {m["code"] for m in MUNICIPALITIES["municipalities"]}


def published(year: int) -> dict:
    return json.loads((LOCAL / f"{year}.json").read_text(encoding="utf-8"))


def test_every_year_with_a_source_has_data() -> None:
    sources = json.loads((Path(__file__).parent / "sources.json").read_text(encoding="utf-8"))
    assert sorted(int(y) for y in sources["years"]) == YEARS


@pytest.mark.parametrize("year", YEARS)
def test_reading_the_boja_gives_exactly_the_data_published(year: int) -> None:
    assert reader.to_json(reader.parse(year)) == (LOCAL / f"{year}.json").read_text(
        encoding="utf-8"
    )


@pytest.mark.parametrize("year", YEARS)
def test_every_municipality_has_one_or_two_real_days_and_a_source(year: int) -> None:
    data = published(year)
    assert data["region"] == "ES-AN"
    for code, holidays in data["municipalities"].items():
        assert code in CODES
        assert 1 <= len(holidays["days"]) <= 2
        assert holidays["days"] == sorted(set(holidays["days"]))
        assert all(day.startswith(f"{year}-") for day in holidays["days"])
        assert holidays["source"] in data["sources"]


def test_the_list_has_every_municipality_of_andalucia_once() -> None:
    codes = [m["code"] for m in MUNICIPALITIES["municipalities"]]
    assert len(codes) == len(set(codes)) == 785
    by_province = Counter(code[4:6] for code in codes)
    assert by_province == {
        "04": 103, "11": 45, "14": 77, "18": 174, "21": 80, "23": 97, "29": 103, "41": 106,
    }  # fmt: skip
    assert not [m["name"] for m in MUNICIPALITIES["municipalities"] if ", " in m["name"]]


def test_the_capitals() -> None:
    days = {code: h["days"] for code, h in published(2026)["municipalities"].items()}
    assert days["INE-29067"] == ["2026-08-19", "2026-09-08"]  # Málaga
    assert days["INE-41091"] == ["2026-04-22", "2026-06-04"]  # Sevilla, Feria and Corpus
    assert days["INE-18087"] == ["2026-01-02", "2026-06-04"]  # Granada
    assert published(2027)["municipalities"]["INE-41091"]["days"] == ["2027-04-14", "2027-05-27"]


def test_the_amendments_of_2026_are_applied() -> None:
    data = published(2026)["municipalities"]
    # Coín: 3 May corrected to 4 May
    assert data["INE-29042"] == {"days": ["2026-05-04", "2026-06-01"], "source": "BOJA-2025-247-46"}
    assert data["INE-23039"]["days"] == ["2026-06-12", "2026-07-24"]  # Guarromán
    assert data["INE-18122"]["days"] == ["2026-04-25", "2026-09-04"]  # Loja
    assert data["INE-41022"]["days"] == ["2026-05-11", "2026-09-10"]  # La Campana
    assert data["INE-04034"]["source"] == "BOJA-2025-247-46"  # Cóbdar, sent late


# The reader on small pieces of text.

NAMES = reader.Names(
    [
        reader.Municipality("INE-29067", "Málaga"),
        reader.Municipality("INE-41022", "La Campana"),
        reader.Municipality("INE-14013", "La Campana"),  # not real: the same name elsewhere
    ]
)


def result() -> reader.Result:
    return reader.Result(2026, {}, {}, [])


def test_spaced_out_headings_and_lower_case_months() -> None:
    out = result()
    text = "ANEXO\nM Á L AGA\n  MÁLAGA      19 de agosto     08 DE SEPTIEMBRE\n"
    reader.read_annex(text, 2026, NAMES, "X", out)
    assert out.municipalities["INE-29067"].days == ["2026-08-19", "2026-09-08"]


def test_an_unknown_line_or_name_stops_the_reader() -> None:
    with pytest.raises(reader.UnrecognisedText, match="cannot read"):
        reader.read_annex("MÁLAGA\nMÁLAGA según el pleno\n", 2026, NAMES, "X", result())
    with pytest.raises(reader.UnrecognisedText, match="no municipality"):
        reader.read_annex(
            "MÁLAGA\nMARBELLA 11 DE JUNIO 19 DE OCTUBRE\n", 2026, NAMES, "X", result()
        )
    with pytest.raises(reader.UnrecognisedText, match="unknown month"):
        reader.read_annex("MÁLAGA\nMÁLAGA 19 DE AGOSTOO\n", 2026, NAMES, "X", result())


def test_a_replacement_must_match_exactly_one_municipality() -> None:
    out = result()
    out.municipalities["INE-41022"] = reader.Holidays(["2026-05-18", "2026-09-10"], "A")
    out.municipalities["INE-14013"] = reader.Holidays(["2026-05-01", "2026-09-10"], "A")
    text = (
        "Primero. Modificación:\n«Campana, La 18 de mayo 10 de septiembre»\n"
        "Debe decir:\n«Campana, La 11 de mayo 10 de septiembre»\n"
    )
    reader.read_amendment(text, 2026, NAMES, "B", out)
    assert out.municipalities["INE-41022"] == reader.Holidays(["2026-05-11", "2026-09-10"], "B")
    assert out.municipalities["INE-14013"].source == "A"
    # The old days no longer match anyone: the same change again fails.
    with pytest.raises(reader.UnrecognisedText, match="no single municipality"):
        reader.read_amendment(text, 2026, NAMES, "B", out)


def test_a_late_municipality_needs_its_province_and_no_days_yet() -> None:
    out = result()
    reader.read_amendment(
        "Primero. Inclusión:\nMálaga\nMÁLAGA 19 DE AGOSTO 8 DE SEPTIEMBRE\n", 2026, NAMES, "B", out
    )
    assert out.municipalities["INE-29067"].source == "B"
    with pytest.raises(reader.UnrecognisedText, match="already has"):
        reader.read_amendment("Primero.\nMálaga\nMÁLAGA 1 DE MAYO\n", 2026, NAMES, "C", out)
    with pytest.raises(reader.UnrecognisedText, match="no «Debe decir»"):
        reader.read_amendment("Primero.\nMÁLAGA 1 DE MAYO\n", 2026, NAMES, "C", result())
