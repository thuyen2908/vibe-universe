import { type Browser, expect, type Page } from "@playwright/test";

import { env, storeName, timeZone } from "./store.ts";

/**
 * Frees a POS profile of our test store and returns its new activation code.
 * The device that used the profile before is signed out, so every computer needs a profile of its own.
 */
export async function reclaimProfile(browser: Browser, profile: string): Promise<string> {
  const context = await browser.newContext({ baseURL: env("STAGING_PORTAL_URL"), timezoneId: timeZone });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    await signIn(page);
    await selectTestStore(page);

    await page.goto("/pos-profile");
    await expectTestStore(page);
    const row = page.getByRole("row").filter({ has: page.getByText(profile, { exact: true }) });
    await row.getByText("Edit", { exact: true }).click();

    const code = page.locator('input[name="activationCode"]');
    await expect(page.locator('input[name="computerName"]')).toHaveValue(profile);
    const before = await code.inputValue();
    // No device has used the profile yet, so its code is still good, and there is nothing to clear.
    if ((await page.locator('input[name="deviceId"]').inputValue()) === "" && before !== "") return before;

    await page.getByRole("button", { name: "Clear" }).click();
    // Compares it here, because a failed `toHaveValue` would write the code into the report.
    await expect.poll(async () => (await code.inputValue()) !== before).toBe(true);
    const fresh = await code.inputValue();
    if (!/^\d{9}$/.test(fresh)) throw new Error(`The portal gave no new activation code for ${profile}.`);

    const [response] = await Promise.all([
      page.waitForResponse((candidate) => candidate.url().endsWith("/profile/save")),
      page.getByRole("button", { name: "Save" }).click(),
    ]);
    if (!response.ok()) throw new Error(`The portal did not save ${profile}: ${response.status()}.`);
    return fresh;
  } finally {
    await context.close();
  }
}

async function signIn(page: Page): Promise<void> {
  await page.goto("/login");
  await page.locator('input[name="email"]').fill(env("STAGING_PORTAL_USERNAME"));
  await page.locator('input[name="password"]').fill(env("STAGING_PORTAL_PASSWORD"));
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard");
}

/** The login can change every store on staging, so nothing happens before our own store is chosen. */
async function selectTestStore(page: Page): Promise<void> {
  await page.goto("/manage/select-merchant");
  await page.getByPlaceholder("Search…").fill(storeName);
  await page.getByRole("button", { name: `Switch to Merchant ${storeName}`, exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "OK" }).click();
  await expectTestStore(page);
}

async function expectTestStore(page: Page): Promise<void> {
  await expect(page.getByRole("banner").getByText(storeName, { exact: true })).toBeVisible();
}
