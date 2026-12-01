import json
from pathlib import Path
from typing import Any

CONFORMANCE = Path(__file__).resolve().parents[3] / "conformance"


def shared_cases(name: str) -> Any:
    """The same JSON the TypeScript package reads (decisión 0002)."""
    return json.loads((CONFORMANCE / name).read_text(encoding="utf-8"))
