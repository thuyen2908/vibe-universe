// Runs the tests of one platform and makes the report, also when a test fails.
// `mise run test:web` and `mise run test:android` start it with the logins.
import { existsSync, renameSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

import { execa } from "execa";

const app = import.meta.dirname;
const [platform, ...options] = process.argv.slice(2);
if (platform !== "web" && platform !== "android") throw new Error("Say which platform: web or android.");
const reports = resolve(app, "../../reports", platform);
const run = (program: string, ...args: string[]) =>
  execa(program, args, {
    cwd: app,
    env: { PLATFORM: platform },
    preferLocal: true,
    reject: false,
    stdio: "inherit",
  });

// Keeps the run before this one, because running a failed test again must not delete what it showed.
const before = `${reports}-before`;
if (existsSync(reports)) {
  rmSync(before, { recursive: true, force: true });
  renameSync(reports, before);
}

// Everyone can read the log on GitHub. `fnox ci-redact` hides our values there, but not the address without https.
const address = process.env["STAGING_WEB_URL"] ?? process.env["STAGING_PORTAL_URL"];
if (process.env["GITHUB_ACTIONS"] && address) console.log(`::add-mask::${new URL(address).host}`);

const steps = [
  () => run("playwright", "install", "chromium", "--only-shell"),
  () => run("bddgen"),
  () => run("playwright", "test", ...options),
];
for (const step of steps) {
  // oxlint-disable-next-line no-await-in-loop -- each step needs the one before it
  const { failed } = await step();
  if (failed) {
    process.exitCode = 1;
    break;
  }
}

const report = join(reports, "report");
const made = await run(
  "allure",
  "awesome",
  join(reports, "results"),
  "--single-file",
  "--name",
  `Galaxy Access, ${platform}`,
  "--output",
  report,
);
if (made.failed) process.exitCode = 1;
else console.log(`Report: ${join(report, "index.html")}`);
