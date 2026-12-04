import { expect, test } from "@playwright/test";

import { check, LOCAL, newProfile } from "./helpers";

/**
 * Learning in the desktop app (ADR-0036): the starter questions, today's plan, a lesson marked
 * by maths-core, review and progress, on the production build in local mode. This is the
 * journey e2e/student.spec.ts covers online; it is here so that nothing Eddy does is tested only
 * through email sign-in. Typed chat is off, so a lesson takes answers and hint requests only.
 */

test("a student answers starter questions, takes a lesson, then sees review and progress", async ({
  page,
}, info) => {
  test.setTimeout(240_000);
  const name = await newProfile(page);

  // The starter questions: an answer is marked, and a wrong one shows the right answer.
  await expect(page.getByRole("heading", { name: "Getting started" })).toBeVisible();
  await check(page, "desktop-diagnostic", info.project.name);
  await page.locator("math-field").evaluate((element: HTMLElement & { value: string }) => {
    element.value = "123456";
    element.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.getByText("Fairly sure").click();
  await page.getByRole("button", { name: "Check my answer" }).click();
  await expect(page.getByText("Not this time")).toBeVisible();
  await expect(page.getByText(/The answer is/)).toBeVisible();
  await check(page, "desktop-diagnostic-reveal", info.project.name);
  // Not knowing is an answer too, and never counted as a guess.
  await page.getByRole("button", { name: "Next question" }).click();
  await expect(page.getByText(/Question 2 of up to/)).toBeVisible();
  await page.getByRole("button", { name: "I do not know this yet" }).click();
  await expect(page.getByText("Not this time")).toBeVisible();
  await page.getByRole("link", { name: "Stop for now" }).click();

  // Today's plan: finish the starter questions, or start a lesson.
  await expect(page.getByRole("heading", { name: "Today", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Finish your first questions" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" }).getByText(name)).toBeVisible();
  await check(page, "desktop-home", info.project.name);
  await page.getByRole("button", { name: "Start" }).click();

  // A lesson with no typed chat: a question, an answer, and the marking.
  await expect(page).toHaveURL(/\/learn\//);
  await expect(page.getByRole("heading", { name: "Stuck?" })).toBeVisible();
  await expect(page.getByLabel("Your message")).toHaveCount(0);
  // Eddy opens the lesson; Continue brings the question. The button is busy while Eddy writes,
  // and goes when the question comes, so it is pressed only when it is ready.
  const answer = page.locator("math-field");
  const ready = page.locator('button:not([aria-disabled="true"])', { hasText: /^Continue$/ });
  for (let step = 0; step < 6; step += 1) {
    await expect(answer.or(ready)).toBeVisible({ timeout: 30_000 });
    if (await answer.isVisible()) break;
    await ready.click({ timeout: 5_000 }).catch(() => undefined);
  }
  await expect(answer).toBeVisible();
  const lessonUrl = page.url();
  const question = page.getByRole("region", { name: "Question", exact: true });
  const prompt = await question.last().innerText();
  const messages = page.getByText("Eddy", { exact: true });
  const beforeHint = await messages.count();
  const reply = page.getByRole("textbox", { name: "Reply in your own words" });
  await reply.fill("I do not understand where to start.");
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(messages).toHaveCount(beforeHint + 1, { timeout: 30_000 });
  await page.getByRole("link", { name: "Today", exact: true }).click();
  await page.locator('a[href^="/learn/"]').filter({ hasText: "Carry on" }).click();
  await expect(page).toHaveURL(lessonUrl);
  await expect(question).toHaveCount(1);
  await expect(question).toHaveText(prompt, { useInnerText: true });
  await expect(answer).toBeVisible();
  await check(page, "desktop-resumed-question", info.project.name);
  await page.getByRole("button", { name: "Check my answer" }).click();
  const solution = page.getByRole("region", { name: "Solution" }).last();
  await expect(solution.getByText("Blank answer counted as incorrect")).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(answer).toBeVisible();
  await reply.fill("I think my answer is 123456 because I added the numbers.");
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(page.getByText("Not quite", { exact: true })).toHaveCount(2, { timeout: 30_000 });
  await check(page, "desktop-lesson-marked", info.project.name);

  await page.getByRole("link", { name: "Review" }).click();
  await expect(page.getByRole("heading", { name: "Review", exact: true })).toBeVisible();
  await check(page, "desktop-review", info.project.name);

  await page.getByRole("link", { name: "Progress" }).click();
  await expect(page.getByRole("heading", { name: "Progress", exact: true })).toBeVisible();
  await check(page, "desktop-progress", info.project.name);

  // The next person at the computer starts at the picker.
  await page.getByRole("button", { name: "Switch profile" }).click();
  await expect(page.getByRole("heading", { name: "Who is learning today?" })).toBeVisible();
  await page.goto(`${LOCAL}/progress`);
  await expect(page).toHaveURL(/\/profiles$/);
});

test("the desktop app's pages with no profile open pass axe", async ({ page }, info) => {
  // Five pages, each scanned; the picker lists every profile the test database has kept.
  test.setTimeout(180_000);
  for (const [path, name] of [
    ["/profiles", "desktop-public-picker"],
    ["/profiles/parents", "desktop-public-parents"],
    ["/privacy", "desktop-public-privacy"],
    ["/privacy/full", "desktop-public-privacy-full"],
    ["/concern", "desktop-public-concern"],
  ] as const) {
    await page.goto(`${LOCAL}${path}`);
    // Under load the picker can first say Eddy is still starting; it checks again by itself.
    await expect(page.getByRole("heading", { name: "Eddy is still starting" })).toHaveCount(0, {
      timeout: 60_000,
    });
    await expect(page.locator("main h1")).toBeVisible();
    await check(page, name, info.project.name);
  }
});
