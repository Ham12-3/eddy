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


_methods = {
    "n1-order-negatives": (
        "Start at zero. Move left for negative numbers. The number further left is smaller."
    ),
    "n1-order-decimals": (
        "Line up the decimal points. Compare each column from the left until the digits differ."
    ),
    "n1-order-unit-fractions": (
        "Imagine cutting equal bars into pieces. More equal pieces means each piece is smaller."
    ),
    "n2-add-decimals": "Line up the decimal points and add each column from the right.",
    "n2-add-negatives": (
        "Start at the first number. Adding a negative moves left on the number line."
    ),
    "n2-subtract-negatives": "Subtracting a negative moves right on the number line.",
    "n2-fraction-add-unlike": (
        "Rewrite both fractions with the same denominator. Add the numerators and simplify."
    ),
    "n2-fraction-subtract-unlike": (
        "Use a common denominator, subtract the numerators and simplify."
    ),
    "n2-fraction-divide": (
        "Keep the first fraction. Turn the second fraction upside down and multiply."
    ),
    "n2-multiply-decimals": (
        "Multiply as whole numbers. Count the decimal places in both factors together."
    ),
    "n2-multiply-mixed-number": (
        "Convert mixed numbers to improper fractions, then multiply tops and bottoms."
    ),
    "n2-multiply-negatives": (
        "Multiply the sizes. Matching signs give a positive product, different signs a "
        "negative one."
    ),
    "n3": (
        "Do brackets, then powers, then multiplication and division, then addition and subtraction."
    ),
    "n9": (
        "In standard form the first number is at least 1 and less than 10. Track each shift "
        "as a power of ten."
    ),
    "n10": (
        "Divide the numerator by the denominator for a decimal. Multiply a decimal by 100 "
        "for a percentage."
    ),
    "n11": "Label the parts in order. Decide if the denominator represents one part or the whole.",
    "n12": (
        "Write the share as a fraction of the whole. Divide by the bottom number and "
        "multiply by the top."
    ),
    "a8": "Read across for x first, then up or down for y.",
    "a9-parallel-gradient": (
        "Parallel lines have the same gradient. Look for the coefficient of x in y = mx + c."
    ),
    "a9": (
        "Substitute the given coordinates into the line equation and work out the missing value."
    ),
    "a10-intercept-from-equation": (
        "Set x to zero to find where the line crosses the vertical axis."
    ),
    "a10": (
        "Find the change in y and divide by the change in x. Use the same point order for both."
    ),
    "a17": (
        "Expand any brackets and collect the unknowns on one side. Undo each operation on "
        "both sides."
    ),
    "g3-alternate-with-reason": "Alternate angles between parallel lines are equal.",
    "g3-vertically-opposite": (
        "Angles directly opposite each other where two lines cross are equal."
    ),
    "g3-polygon-interior-sum": (
        "A polygon with n sides splits into n minus two triangles, each with an angle sum "
        "of 180 degrees."
    ),
    "g3": "The relevant angles add to 180 degrees. Subtract the angles you know.",
    "g7-translation": "Add the horizontal movement to x and the vertical movement to y.",
    "g7-rotation": (
        "Turn about the given centre in the stated direction. Keep the distance from the centre."
    ),
    "g7-enlargement": "Multiply each displacement from the centre by the scale factor.",
    "g7": "Place the image equally far across the mirror line, measuring at right angles.",
    "g16-area-units": "Square the length conversion factor when converting areas.",
    "g16-triangle-area": "Multiply the base by the perpendicular height and halve the result.",
    "g16-trapezium-area": (
        "Find the average of the parallel sides and multiply it by the perpendicular height."
    ),
    "g16": "Multiply the base by the perpendicular height.",
    "g17-composite-perimeter": (
        "Trace the outside edge and add each straight length and curved arc."
    ),
    "g17-circumference-3sf": (
        "Multiply the diameter by pi, then round to three significant figures."
    ),
    "g17": "The radius is half the diameter. Square the radius and multiply by pi.",
    "g20-shorter-side": (
        "Subtract the known shorter side squared from the hypotenuse squared. Take the square root."
    ),
    "g20": "Square each shorter side, add the squares and take the square root.",
    "p7": "List the possible pairs in a table. Count the outcomes the question asks for.",
    "p8": (
        "Multiply along each path, then add the paths that count. Update the totals after a "
        "draw without replacement."
    ),
    "r4": (
        "Use the same units and keep the order of the parts. Divide both sides by a common factor."
    ),
    "r5": "Match the amount given to its number of ratio parts. Find the value of one part first.",
    "r6": "Label the two quantities. Compare their parts in the order the question asks for.",
    "r7": "Divide to find the amount for one unit, then scale to the quantity you need.",
    "r9-percentage-change": "Divide the change by the original amount, then multiply by 100.",
    "r9-reverse-percentage": (
        "Divide the final amount by the percentage multiplier to recover the original."
    ),
    "r9": (
        "Start with 100% and adjust it for each change. Multiply by each new percentage as "
        "a decimal."
    ),
    "s4-median": "Sort the values. Find the middle value, or the mean of the two middle values.",
    "s4-range": "Subtract the smallest value from the largest.",
    "s4-mode-from-table": "Find the highest frequency, then read the value it belongs to.",
    "s4-grouped-mean": (
        "Multiply each class midpoint by its frequency. Add the products and divide by "
        "total frequency."
    ),
}


def method(template: str) -> str:
    return _methods.get(template, _methods.get(template.split("-")[0], ""))


def select(stem: str, topic: str, fallback: TurnResult, template: str = "") -> TurnResult:
    folder = os.environ.get("EDDY_HINT_DIR")
    level = fallback.message.hint_level
    rule = method(template)
    if rule:
        fallback = TurnResult(
            message=fallback.message.model_copy(update={"text": rule}), source="fallback"
        )
    if not folder or level not in _alternatives or not _slot.acquire(blocking=False):
        return fallback
    try:
        root = Path(folder)
        model = (root / "model-name.txt").read_text(encoding="utf8").strip()
        options = dict(zip("AB", _alternatives[level], strict=True))
        if rule:
            options = {"A": rule, "B": f"{rule} {options['B']}"}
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
                str(root / ("llama-completion.exe" if os.name == "nt" else "llama-completion")),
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
