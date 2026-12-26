import { defineConfig, devices, type PlaywrightTestConfig } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

/** One run is for one platform. `run-tests.ts` says which one. */
const platform = process.env["PLATFORM"] === "android" ? "android" : "web";
const reports = `../../reports/${platform}`;

const web: PlaywrightTestConfig["use"] = {
  ...devices["Desktop Chrome"],
  viewport: { width: 1920, height: 1080 },
  screenshot: "on",
  // Starts after the sign-in, so it never shows the login.
  video: "retain-on-failure",
  // It holds the login and the address of staging, so it never leaves your own computer.
  trace: process.env["CI"] ? "off" : "retain-on-failure",
};
// The only browser there is the portal, with codes and names of people. So nothing may film or photograph it.
const android: PlaywrightTestConfig["use"] = { screenshot: "off", video: "off", trace: "off" };

export default defineConfig({
  testDir: defineBddConfig({
    features: "specs/**/*.feature",
    steps:
      platform === "web"
        ? ["web/fixtures.ts", "web/*.steps.ts"]
        : ["mobile/fixtures.ts", "mobile/*.steps.ts"],
    tags: `@${platform}`,
    outputDir: `.features-gen/${platform}`,
  }),
  outputDir: `${reports}/files`,
  // One test store, so one test at a time.
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 30_000 },
  reporter: [
    ["list", { printSteps: true }],
    ["allure-playwright", { resultsDir: `${reports}/results`, environmentInfo: { platform } }],
  ],
  use: platform === "web" ? web : android,
});
