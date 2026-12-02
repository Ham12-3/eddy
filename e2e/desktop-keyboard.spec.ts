import { expect, test, type Locator, type Page } from "@playwright/test";

import { LOCAL, nickname } from "./helpers";

/**
 * The desktop app's core journey by keyboard alone (ADR-0036; the online one is
 * e2e/keyboard.spec.ts): make a profile, read the notice, set up, answer a starter question in
 * the maths field, reach today's plan, ask for a hint in a lesson and switch profile, using only
 * Tab, typing, the arrow keys, Space and Enter. Runs once, at desktop width in the light theme.
 */

async function tabTo(page: Page, target: Locator, limit = 60, key = "Tab") {
  for (let presses = 0; presses < limit; presses += 1) {
    if (
      await target.evaluate(
        (el) => el === document.activeElement || el.contains(document.activeElement),
      )
    ) {
      return;
    }
    await page.keyboard.press(key);
  }
  throw new Error(`Could not reach ${String(target)} with ${key}`);
}

test("the desktop app's core journey works by keyboard alone", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-light", "runs once");
  test.setTimeout(180_000);
  const name = nickname();

  // The picker says "Make a profile" on an empty computer and "Add a profile" after the list
  // otherwise. The test database keeps every run's profiles, so it is reached backwards, from
  // the end of the page, as a person with a long list would.
  await page.goto(`${LOCAL}/profiles`);
  await tabTo(page, page.getByRole("link", { name: /^(Make|Add) a profile$/ }), 60, "Shift+Tab");
  await page.keyboard.press("Enter");

  await expect(page.getByRole("heading", { name: "Make a profile" })).toBeVisible();
  await tabTo(page, page.getByLabel("What should Eddy call this profile?"));
  await page.keyboard.type(name);
  await tabTo(page, page.getByLabel("Month"));
  await page.keyboard.type("March");
  await tabTo(page, page.getByLabel("Year"));
  await page.keyboard.type(String(new Date().getFullYear() - 15));
  await tabTo(page, page.getByRole("button", { name: "Make my profile" }));
  await page.keyboard.press("Enter");

  await expect(page.getByRole("heading", { name: "Before you start: your privacy" })).toBeVisible();
  await tabTo(page, page.getByRole("button", { name: "I have read this" }));
  await page.keyboard.press("Enter");

  await expect(page.getByRole("heading", { name: "Set up Eddy" })).toBeVisible();
  await tabTo(page, page.getByLabel("When do you take your exams?"));
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await tabTo(page, page.getByLabel("Grade 4"));
  await page.keyboard.press("Space");
  await tabTo(page, page.getByRole("radio", { name: "No" }));
  await page.keyboard.press("Space");
  await tabTo(page, page.getByRole("button", { name: "Save and continue" }));
  await page.keyboard.press("Enter");

  await expect(page.getByText(/Question 1 of up to/)).toBeVisible({ timeout: 30_000 });
  await tabTo(page, page.getByRole("button", { name: "Text", exact: true }));
  await page.keyboard.press("Enter");
  await page.keyboard.type("The answer is seven");
  // A radio group is one Tab stop; the arrow keys choose within it.
  await tabTo(page, page.getByRole("radio", { name: "Guessing" }));
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Unsure" })).toBeChecked();
  await tabTo(page, page.getByRole("button", { name: "Check my answer" }));
  await page.keyboard.press("Enter");
  await expect(page.getByText(/That is right|Not this time/)).toBeVisible();

  await tabTo(page, page.getByRole("link", { name: "Stop for now" }));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Today", exact: true })).toBeVisible();

  // A lesson: the hint button is reachable and works from the keyboard.
  await tabTo(page, page.getByRole("button", { name: "Start" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/learn\//);
  const said = page.getByText("Eddy", { exact: true });
  const before = await said.count();
  await tabTo(page, page.getByRole("button", { name: "Give me a hint" }));
  await page.keyboard.press("Enter");
  await expect(said).toHaveCount(before + 1, { timeout: 30_000 });

  // And the next person gets the picker.
  await tabTo(page, page.getByRole("button", { name: "Switch profile" }), 120);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Who is learning today?" })).toBeVisible();
});
