"""Choose a written hint using only the curriculum question and its topic."""

import os
import subprocess
from pathlib import Path
from threading import BoundedSemaphore

from eddy_api.tutor.turn import TurnResult

_slot = BoundedSemaphore(1)
_alternatives = {
    1: (
        "Pick out the words that tell you what your answer should describe.",
        "What do you already know about the quantity you need to find?",
    ),
    2: (
        "Write down what you know and what you need to find. What connects the two?",
        "Could a sketch or a small table help you organise the information?",
    ),
    3: (
        "Try just the first step. Check it against the question before carrying on.",
        "Work backwards from what the question asks. What would you need one step earlier?",
    ),
    4: (
        "Break the question into two smaller steps. Try the part you can do first.",
        "Try the same method with simpler numbers, then return to the original question.",
    ),
}


def select(stem: str, topic: str, fallback: TurnResult) -> TurnResult:
    folder = os.environ.get("EDDY_HINT_DIR")
    level = fallback.message.hint_level
    if not folder or level not in _alternatives or not _slot.acquire(blocking=False):
        return fallback
    try:
        root = Path(folder)
        model = (root / "model-name.txt").read_text(encoding="utf8").strip()
        options = dict(zip("AB", _alternatives[level], strict=True))
        prompt = (
            "<|im_start|>user\nChoose the more useful maths hint for this question. "
            f"Topic: {topic[:100]}\nQuestion: {stem[:650]}\n"
            f"A: {options['A']}\nB: {options['B']}\nReply with A or B."
            "<|im_end|>\n<|im_start|>assistant\n"
        )
        # Do not inherit server credentials or llama.cpp settings from the API process.
        env = {key: os.environ[key] for key in ("SystemRoot", "TEMP", "TMP") if key in os.environ}
        process = subprocess.run(  # noqa: S603 (fixed local executable with separate arguments)
            [
                str(root / "llama-completion.exe"),
                "--offline",
                "-m",
                str(root / "model.gguf"),
                "--no-conversation",
                "--no-display-prompt",
                "--no-warmup",
                "--color",
                "off",
                "--temp",
                "0",
                "-t",
                "2",
                "-c",
                "512",
                "-n",
                "1",
                "--grammar",
                "root ::= [AB]",
                "-p",
                prompt,
            ],
            cwd=root,
            env=env,
            stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            timeout=8,
            check=True,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
        choice = process.stdout.strip().decode("ascii")
        if choice in options:
            return TurnResult(
                message=fallback.message.model_copy(update={"text": options[choice]}),
                source="model",
                model=model,
                prompt_version="desktop-hint-1",
            )
    except (OSError, UnicodeError, subprocess.SubprocessError):
        pass
    finally:
        _slot.release()
    return fallback
