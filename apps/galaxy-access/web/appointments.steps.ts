import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";

import { storeDay } from "../shared/store.ts";
import { test, waitForHome } from "./fixtures.ts";

const { Given, When, Then } = createBdd(test);

Given("the merchant is signed in", async ({ page }) => {
  await page.goto("/");
  await waitForHome(page);
});

When("I open the appointment book", async ({ page }) => {
  await page.getByText("APPT BOOK").click();
});

Then("the book shows today, with a column for {string}", async ({ page }, column: string) => {
  const book = page.getByRole("application", { name: `Day of ${storeDay(0)}` });
  await expect(book).toBeVisible();
  await expect(book.getByRole("cell", { name: column, exact: true })).toBeVisible();
});

When("I go to the day before", async ({ page }) => {
  // The button has no name for screen readers, only its icon tells what it does.
  await page
    .getByRole("button")
    .filter({ has: page.getByTestId("ArrowLeftIconIcon") })
    .first()
    .click();
});

Then("the book shows yesterday", async ({ page }) => {
  await expect(page.getByRole("application", { name: `Day of ${storeDay(-1)}` })).toBeVisible();
});

When("I try to book {string} at {string}", async ({ page }, column: string, time: string) => {
  // The names, the times and the slots are three tables, so a slot is found by its row and column.
  const name = page.locator(".e-date-header-wrap").getByRole("cell", { name: column, exact: true });
  const times = page.locator(".e-time-cells-wrap tr").filter({ visible: true });
  const names = page.locator(".e-date-header-wrap .e-resource-cells").filter({ visible: true });
  const slot = page
    .locator(".e-content-wrap tr")
    .filter({ visible: true }) // The table starts with invisible rows.
    .nth(position(await times.allInnerTexts(), time))
    .getByRole("gridcell")
    .nth(position(await names.allInnerTexts(), column));
  await slot.scrollIntoViewIfNeeded();

  // On a past day every slot is refused, so a click on the wrong one would not be noticed.
  // The times move a moment later than the slots, so this looks again until both stand still.
  await expect(async () => {
    const [row, head, cell] = await Promise.all([
      times.filter({ hasText: time }).boundingBox(),
      name.boundingBox(),
      slot.boundingBox(),
    ]);
    expect(cell?.y, `the slot is next to ${time}`).toBeCloseTo(row?.y ?? Number.NaN, 0);
    expect(cell?.x, `the slot is under ${column}`).toBeCloseTo(head?.x ?? Number.NaN, 0);
  }).toPass({ timeout: 10_000 });
  await slot.dblclick();
});

function position(texts: string[], wanted: string): number {
  const index = texts.findIndex((text) => text.trim() === wanted);
  if (index === -1) throw new Error(`The book has no "${wanted}". It has: ${texts.join(", ")}`);
  return index;
}

Then("I see the message {string}", async ({ page }, message: string) => {
  await expect(page.getByRole("alert").filter({ hasText: message })).toBeVisible();
});
