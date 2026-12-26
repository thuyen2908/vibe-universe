// Installs the default version of the app in an emulator, and opens it. `mise run android:open` runs this.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { execa } from "execa";

import { reports, screenshot, useEmulator } from "./emulator.ts";
import { installApp } from "./install.ts";

async function timed<T>(what: string, work: () => Promise<T>): Promise<T> {
  const start = Date.now();
  const result = await work();
  console.log(`${what}: ${Math.round((Date.now() - start) / 1000)} s`);
  return result;
}

async function openApp(device: string): Promise<void> {
  const flow = join(import.meta.dirname, "open-app.yaml");
  const { failed } = await execa("maestro", ["--device", device, "test", flow], {
    env: { MAESTRO_CLI_NO_ANALYTICS: "1" },
    reject: false,
    stdio: "inherit",
  });
  if (failed) throw new Error("The app did not open. The screenshot shows what was there instead.");
}

/** Shows what was there, also when the app did not open. Its own error must not hide the one before it. */
async function saveScreenshot(device: string): Promise<void> {
  try {
    mkdirSync(reports, { recursive: true });
    writeFileSync(join(reports, "open-app.png"), await screenshot(device));
    console.log(`Screenshot: ${join(reports, "open-app.png")}`);
  } catch (error) {
    fail("Could not save the screenshot", error);
  }
}

function fail(what: string, error: unknown): void {
  console.error(`${what}: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}

async function run(): Promise<void> {
  const { device, stop } = await timed("Emulator is ready", useEmulator);
  try {
    await timed("The app is installed", () => installApp(device));
    await timed("The app is open", () => openApp(device));
  } finally {
    await saveScreenshot(device);
    await stop();
  }
}

try {
  await run();
} catch (error) {
  fail("Could not open the app", error);
}
