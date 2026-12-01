import json
import re
from pathlib import Path
from typing import Any

import pytest

from plazos_es.cli import VERSION, run
from tests.conftest import shared_cases

SHARED = shared_cases("cli.json")


def call(args: list[str]) -> tuple[int, str, str]:
    out: list[str] = []
    err: list[str] = []
    code = run(args, out=out.append, err=err.append)
    return code, "".join(f"{line}\n" for line in out), "".join(f"{line}\n" for line in err)


@pytest.mark.parametrize("case", SHARED["cases"], ids=lambda c: c["name"])
def test_shared_cli(case: dict[str, Any]) -> None:
    code, stdout, stderr = call(case["args"])
    assert code == case["exit"]
    if "stdout" in case:
        assert stdout == case["stdout"]
    if "json" in case:
        assert json.loads(stdout) == case["json"]
    if "error" in case:
        assert stderr.startswith(f"plazos-es: {case['error']}: ")
    if case["exit"] == 2:
        assert "Usage: plazos-es" in stderr


def test_version_is_the_package_version() -> None:
    pyproject = Path(__file__).resolve().parents[1] / "pyproject.toml"
    # tomllib needs Python 3.11; the version line is enough.
    found = re.search(r'^version = "(.+)"$', pyproject.read_text(encoding="utf-8"), re.M)
    assert found and found.group(1) == VERSION
    assert call(["--version"]) == (0, f"{VERSION}\n", "")
