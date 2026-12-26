import { defineConfig, devices, type PlaywrightTestConfig } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

/** One run is for one platform. `run-tests.ts` says which one. */
const platform = process.env["PLATFORM"];
if (platform !== "web" && platform !== "android")
  throw new Error("Start the tests with `mise run test:web` or `mise run test:android`.");
const reports = `../../reports/${platform}`;

const web: PlaywrightTestConfig["use"] = {
  ...devices["Desktop Chrome"],
  viewport: { width: 1920, height: 1080 },
  screenshot: "on",
  // Also when a test passes, so that a person can see what it does. It starts after the sign-in and never shows the login.
  // It shows the step of the test case, and marks every click.
  video: {
    mode: "on",
    size: { width: 1280, height: 720 },
    show: {
      actions: { duration: 800, style: { title: "display: none" } },
      test: { level: "step", position: "bottom", fontSize: 18 },
    },
  },
  // It holds the login and the address of staging, so it never leaves your own computer.
  trace: process.env["CI"] ? "off" : "retain-on-failure",
};
// The only browser there is the portal, with codes and names of people. So nothing may film or photograph it.
// The video of the phone is made in mobile/fixtures.ts.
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
    // Without `detail: false`, it writes down every action, also what is typed into a field for a password.
    ["allure-playwright", { resultsDir: `${reports}/results`, detail: false, globalLabels: { platform } }],
  ],
  use: platform === "web" ? web : android,
});
