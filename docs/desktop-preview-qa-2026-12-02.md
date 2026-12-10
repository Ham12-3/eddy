# Eddy Windows preview test report

Tested on 2 December 2026 against the formatted-maths preview from commit `a050ce51a24eedb2581812fb1e7367061c1ba39c`.

The explanation player works across the examples tested. Two graph-reading questions should be fixed before a pupil trial. They can ask for different answers while showing the pupil exactly the same question.

## What pupils would experience

| Priority | Finding | How to check a fix |
| --- | --- | --- |
| First | **The point or line is missing in two graph questions.** Maths-core generates a diagram, but the lesson sends only the question wording and the diagnostic question format also omits the diagram. In the coordinates question the pupil sees “Write down the coordinates of point P” with no point to read. In the gradient question they see the scales but no line. | Show the generated diagram in the starter questions and lessons. Check that the point, axes and scales match the generated item at both screen widths. Give the gradient question an accessible description of two points on its line. |
| High | **The offline lesson opening can promise a question before showing one.** For a new topic the teaching stage prepares a parallel problem. The desktop fallback says to have a go, then waits for Continue. It gives no numbers or worked steps. | Open a new-topic lesson offline. Before Continue, the pupil should see a different example and at least one correct step they can use on the practice question. |
| High | **A pupil can get stuck when Eddy has no matching animation.** The general wrong-answer message asks them to look again and find the step they would change. The offline level-two hint choices are also general. Neither guarantees a next step specific to the problem. | Try a recognised mistake and an unexpected wrong answer on the same question. Each should give the pupil a concrete next action, even when no animation matches. |
| Medium | **“I do not know this yet” gets the same “Not this time” heading as a wrong attempt.** The diagnostic reveals the answer and says it will revisit the topic. A pupil who deliberately skipped may read this as a failed attempt. | Give skipping its own acknowledgement, such as “We’ll practise this together”, and keep the next question easy to reach. |

## New checks on this review

| Check | Scope | Result |
| --- | --- | --- |
| Question marking | All 87 templates, 20 fresh seeds each, numbered 22001 to 22020 | All 1,740 generated correct answers were accepted. All 1,658 generated wrong-answer examples were rejected and matched their expected misconception. |
| Can the pupil tell which question they have? | Grouped those questions by template and exact visible wording, then compared their answers | Two templates produced identical wording for different answers. The missing diagrams account for both cases. |
| Reference examples | Reran the maths and explanation checkers | 300 of 300 maths items verified. All 168 explanation variants passed the mathematical checks. |
| Explanation display | Loaded the lesson explanation component in Chrome for each of the 168 variants at 1280 px and at 375 px with reduced motion. Used captions-only mode. | All 336 cases showed one visible diagram layout and the opening caption. All 2,000 transcript lines matched their corresponding steps. No horizontal page overflow or uncaught page errors in this test. |
| Pupil controls | Tested keyboard step forward and back for all 21 explanation types at both widths. Separately exercised play, pause, speed selection, captions, transcript, every step to the end and replay on each type. | All 42 keyboard journeys and 21 playback journeys passed. An unknown explanation type showed recovery guidance. |

**Reproduce the missing diagrams.** For `a8-read-coordinates`, seeds 22001 and 22002 expect `(1, 6)` and `(-1, -5)`. For `a10-gradient-from-graph`, the same two seeds expect `2` and `15/2`. Both gradient questions describe one horizontal unit and ten vertical units per square.

## Repeat checks on 2 December

The repeat run confirmed the marking and reference results above. It reproduced both missing diagrams in the lesson data and confirmed that the starter question format has no diagram field. The local tutor suite passed 76 tests and skipped 25.

The repeat browser run saved seven explanation screenshots before automatic approval review stopped it following an unexpected Visual Studio telemetry request. It did not reach the two graph prompts. The completed browser and component runs linked below saved 2,082 screenshots for this preview.

## Wider checks on the same preview

The recorded build passed 1,028 Python tests. The user interface package passed 152 tests and the explanation package passed 303. The browser suite passed 325 cases with eight skipped. The component gallery passed 370 cases with 78 skipped. Some cases repeat a journey across display settings.

Browser coverage included making and switching profiles, the age check, PINs, privacy, starter questions, lessons, entering answers, confidence, hints, review, progress, settings, data export, deletion and keyboard navigation. The visual checks covered 250 sample explanation frames in light and dark themes at multiple widths. Both Windows editions installed, opened the profile picker and closed cleanly. The packaged services test confirmed a lesson received a model-selected hint.

[Browser, maths and accessibility results](https://github.com/Ham12-3/eddy/actions/runs/46886963945) · [Windows installation and lesson results](https://github.com/Ham12-3/eddy/actions/runs/46886964632)

## Would pupils enjoy it?

The fraction animation gives a pupil something they can see and use. For one example it cuts both bars into fifteenths, shows that one third is five fifteenths and one fifth is three fifteenths, then combines them. Being able to pause or step back makes a missed line recoverable. The missing graphs and vague feedback are where a pupil could reasonably lose confidence in Eddy.

No pupils took part in this review. For a short supervised trial with the intended age group, ask a pupil to attempt a fractions question, use the explanation after a mistake and solve a similar question unaided. Observe whether they find the controls, can explain their next step in their own words and choose to try another. Those observations would say more about enjoyment and learning than a passing animation test.

The fresh browser checks used captions. They did not verify how an installed Windows voice sounds or how a screen reader pronounces each equation. Automatic approval review stopped an additional repeated local AI hint test after it detected unexpected Visual Studio telemetry, so this review does not establish hint quality across all topics.
