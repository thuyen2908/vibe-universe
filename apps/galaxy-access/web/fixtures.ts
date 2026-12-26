import { join } from "node:path";

import { type BrowserContextOptions, expect, type Page } from "@playwright/test";
import { createBdd, test as base } from "playwright-bdd";

import { Notes } from "../shared/notes.ts";
import { type Store, testStore } from "../shared/store.ts";
import { watch } from "./watch.ts";

type SignIn = Exclude<BrowserContextOptions["storageState"], string | undefined>;

/**
 * The menu appears about two seconds before the data. A click in between only gives an error message,
 * such as "Default appointment list technician not found". The technicians come last.
 */
export async function waitForHome(page: Page): Promise<void> {
  await expect(page.getByRole("listitem").filter({ hasText: "#1" }).first()).toBeVisible();
}

export const test = base.extend<{ notes: Notes }, { store: Store; signIn: SignIn }>({
  // oxlint-disable-next-line eslint/no-empty-pattern -- Playwright reads the names from this pattern
  store: [async ({}, use) => use(testStore()), { scope: "worker" }],

  /** Signs in once per worker, and every test starts with a copy of it. */
  signIn: [
    async ({ browser, store }, use, workerInfo) => {
      const context = await browser.newContext({ baseURL: store.address, timezoneId: store.timeZone });
      const page = await context.newPage();
      page.setDefaultTimeout(30_000); // Shorter than the time of this fixture, so that a problem still gets notes.
      const notes = new Notes(store.secrets);
      await watch(page, notes);
      let signIn: SignIn;
      try {
        await page.goto("/");
        await page.getByRole("textbox", { name: "Email Address" }).fill(store.username);
        await page.getByRole("textbox", { name: "Password" }).fill(store.password);
        await page.getByRole("button", { name: "SIGN IN" }).click();
        await waitForHome(page);
        signIn = await context.storageState({ indexedDB: true });
      } catch (error) {
        // Playwright's own screenshot would show the login, so this one covers it.
        const folder = join(workerInfo.project.outputDir, "sign-in");
        notes.save(join(folder, "what-happened.txt"), "The sign-in failed", String(error));
        await page.screenshot({ path: join(folder, "covered.png"), mask: [page.locator("input")] });
        throw error;
      } finally {
        await context.close();
      }
      await use(signIn);
    },
    { scope: "worker", timeout: 90_000 },
  ],

  baseURL: ({ store }, use) => use(store.address),
  timezoneId: ({ store }, use) => use(store.timeZone),
  storageState: ({ signIn }, use) => use(signIn),

  notes: [
    async ({ page, store }, use, testInfo) => {
      const notes = new Notes(store.secrets);
      await watch(page, notes);
      await use(notes);
      await page.waitForTimeout(1500); // So that a person can read the last screen in the video.
      if (testInfo.status === testInfo.expectedStatus) return;
      const file = testInfo.outputPath("what-happened.txt");
      notes.save(file, testInfo.titlePath.slice(1).join(", "), testInfo.error?.message ?? "");
      await testInfo.attach("What happened", { path: file });
    },
    { auto: true },
  ],
});

createBdd(test).BeforeStep(({ notes, $step }) => notes.add("step", $step.title));
