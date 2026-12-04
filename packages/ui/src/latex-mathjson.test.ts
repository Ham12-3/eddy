import { describe, expect, it } from "vitest";

import { englishAnswerToMathJson, LatexError, latexToMathJson } from "./latex-mathjson";

describe("English replies to a hint", () => {
  it.each([
    ["I think minus fourteen is smaller because it is further left.", ["Negate", 14]],
    ["I used the number line, so my answer is negative ten.", ["Negate", 10]],
    ["I counted the squares. My final answer is twenty-one!", 21],
    ["I got 0.25", { num: "0.25" }],
    ["The answer is one half", ["Divide", 1, 2]],
    ["I got three quarters", ["Divide", 3, 4]],
    ["two and a half", ["InvisibleOperator", 2, ["Divide", 1, 2]]],
    ["one hundred", 100],
    ["one hundred and twenty-five", 125],
    ["two hundred and a half", ["InvisibleOperator", 200, ["Divide", 1, 2]]],
  ])("reads %s", (input, expected) => {
    expect(englishAnswerToMathJson(String(input))).toEqual(expected);
  });
  it.each(["I moved left on the number line", "What do I do with the 2 numbers?", "I don't know"])(
    "leaves %s as working for a hint",
    (input) => {
      expect(() => englishAnswerToMathJson(input)).toThrow(LatexError);
    },
  );
});

describe("latexToMathJson", () => {
  it.each([
    ["36", 36],
    ["-9", ["Negate", 9]],
    ["0.14", { num: "0.14" }],
    ["2.50", { num: "2.50" }],
    ["1{,}000", 1000],
    ["\\frac{7}{50}", ["Divide", 7, 50]],
    ["2\\frac{1}{2}", ["InvisibleOperator", 2, ["Divide", 1, 2]]],
    ["3x-6", ["Subtract", ["Multiply", 3, "x"], 6]],
    ["x=7", ["Equal", "x", 7]],
    ["4\\times10^{8}", ["Multiply", 4, ["Power", 10, 8]]],
    ["12\\div3", ["Divide", 12, 3]],
    ["\\sqrt{2}", ["Sqrt", 2]],
    ["40\\%", ["Percent", 40]],
    ["101^{\\circ}", ["Degrees", 101]],
    ["101\\degree", ["Degrees", 101]],
    ["\\pounds7.33", { num: "7.33" }],
    ["60\\mathrm{g}", ["Multiply", 60, "g"]],
    ["5\\,\\mathrm{cm}", ["Multiply", 5, "cm"]],
    ["12cm", ["Multiply", 12, "cm"]],
    ["(2,3)", ["Delimiter", ["Tuple", 2, 3]]],
    ["6:5", ["Ratio", 6, 5]],
    ["\\left(-3\\right)\\times2", ["Multiply", ["Delimiter", ["Negate", 3]], 2]],
    ["\\pi r^{2}", ["Multiply", "Pi", ["Power", "r", 2]]],
    ["-2\\frac{1}{2}", ["Negate", ["InvisibleOperator", 2, ["Divide", 1, 2]]]],
    ["x=-3\\frac{1}{4}", ["Equal", "x", ["Negate", ["InvisibleOperator", 3, ["Divide", 1, 4]]]]],
    ["5min", ["Multiply", 5, "min"]],
    ["2x", ["Multiply", 2, "x"]],
    ["\\text{The answer is }\\frac{3}{4}", ["Divide", 3, 4]],
    ["\\text{12 centimetres}", ["Multiply", 12, "cm"]],
    ["12\\text{ centimetres squared}", ["Multiply", 12, ["Power", "cm", 2]]],
    ["\\text{x equals five}", ["Equal", "x", 5]],
    ["\\text{2.50 kilograms}", ["Multiply", { num: "2.50" }, "kg"]],
    ["\\text{no solution}", "EmptySet"],
    ["\\varnothing", "EmptySet"],
    // MathLive leaves out the braces around single digits.
    ["\\frac17", ["Divide", 1, 7]],
    ["\\frac17>\\frac13", ["Greater", ["Divide", 1, 7], ["Divide", 1, 3]]],
    ["\\frac1{12}", ["Divide", 1, 12]],
    ["\\frac{12}5", ["Divide", 12, 5]],
    ["2\\frac12", ["InvisibleOperator", 2, ["Divide", 1, 2]]],
    ["\\frac x2", ["Divide", "x", 2]],
    ["\\sqrt2", ["Sqrt", 2]],
    [
      "\\text{I think minus fourteen is smaller than minus ten because it is further left.}",
      ["Negate", 14],
    ],
    ["\\text{My answer is negative twenty-one.}", ["Negate", 21]],
  ])("reads %s", (latex, expected) => {
    expect(latexToMathJson(latex)).toEqual(expected);
  });

  it.each([
    "",
    "\\frac{}{2}",
    "3+",
    "\\placeholder{}",
    "\\int x",
    "\\text{hello}",
    "\\text{not }5",
    "\\text{constructor}",
    "1,000",
    "2 3",
    "\\frac1",
    "\\frac.52",
  ])("explains what it cannot read: %s", (latex) => {
    expect(() => latexToMathJson(latex)).toThrow(LatexError);
  });
});
