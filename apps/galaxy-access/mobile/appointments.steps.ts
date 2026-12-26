import { createBdd } from "playwright-bdd";

import { storeDay } from "../shared/store.ts";
import { test } from "./fixtures.ts";
import type { Element, Phone } from "./phone.ts";

const { Given, When, Then } = createBdd(test);

/** The app writes "Friday Dec 25, 2026" where the web has "Friday, December 25, 2026". */
const day = (daysFromToday: number) => storeDay(daysFromToday).replace(/, (\w{3})\w* /, " $1 ");

Given("the merchant is signed in", async ({ app }) => {
  // The activation signs in, and `app` waits for the home page.
  await app.run({ assertVisible: "APPT BOOK" });
});

When("I open the appointment book", async ({ app }) => {
  await app.run({ tapOn: "APPT BOOK" });
});

Then("the book shows today, with a column for {string}", async ({ app }, column: string) => {
  await app.run({ assertVisible: day(0) }, { assertVisible: column });
});

When("I go to the day before", async ({ app }) => {
  // The arrow has no name. It is the last button on the left of the date.
  const screen = await app.screen();
  const date = find(screen, day(0));
  const [arrow] = screen
    .filter(({ clickable, top, bottom }) => clickable && top < date.bottom && bottom > date.top)
    .filter(({ right }) => right <= date.left)
    .toSorted((a, b) => b.right - a.right);
  if (!arrow) throw new Error(`There is no button on the left of ${date.text}.`);
  await app.tap(...middle(arrow));
});

Then("the book shows yesterday", async ({ app }) => {
  await app.run({ assertVisible: day(-1) });
});

When("I try to book {string} at {string}", async ({ app }, column: string, time: string) => {
  // A slot is no element of its own, so it is found where its column and its row meet.
  await scrollTo(app, time);
  const screen = await app.screen();
  const [x] = middle(find(screen, column));
  const [, y] = middle(find(screen, time));
  await app.tap(x, y);
});

Then("I see the message {string}", async ({ app }, message: string) => {
  await app.run({ assertVisible: message });
});

async function scrollTo(app: Phone, time: string): Promise<void> {
  await app.run({ scrollUntilVisible: { element: time, direction: "DOWN", centerElement: true } });
}

function find(screen: Element[], text: string): Element {
  const element = screen.find((candidate) => candidate.text === text);
  if (!element) throw new Error(`"${text}" is not on the screen.`);
  return element;
}

const middle = ({ left, top, right, bottom }: Element): [number, number] => [
  (left + right) / 2,
  (top + bottom) / 2,
];
