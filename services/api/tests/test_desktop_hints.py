import subprocess
from pathlib import Path
from unittest.mock import patch

import pytest

from eddy_api.tutor.desktop_hints import select
from eddy_api.tutor.turn import TurnResult, fallback


@pytest.mark.parametrize(
    ("output", "source"), [(b"B\r\n", "model"), (b"arbitrary prose", "fallback")]
)
def test_only_a_written_hint_can_reach_the_lesson(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, output: bytes, source: str
) -> None:
    monkeypatch.setenv("EDDY_HINT_DIR", str(tmp_path))
    (tmp_path / "model-name.txt").write_text("test-model", encoding="utf8")
    original = TurnResult(fallback("hint", 2, typed=False), "fallback")
    completed = subprocess.CompletedProcess([], 0, stdout=output)
    with patch("eddy_api.tutor.desktop_hints.subprocess.run", return_value=completed) as run:
        result = select("Compare the two lengths.", "Length", original)
    assert "--offline" in run.call_args.args[0]
    assert result.source == source
    assert result.message.hint_level == 2
    assert result.message.text != output.decode().strip()
    assert (result is original) == (source == "fallback")


def test_missing_bundle_preserves_the_hint(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("EDDY_HINT_DIR", str(tmp_path))
    original = TurnResult(fallback("hint", 1, typed=False), "fallback")
    assert select("Find the mean.", "Averages", original) is original
