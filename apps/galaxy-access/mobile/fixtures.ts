import { writeFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";

import { createBdd, test as base } from "playwright-bdd";

import { Notes } from "../shared/notes.ts";
import { reclaimProfile } from "../shared/portal.ts";
import { adb, screenshot, useEmulator } from "./emulator.ts";
import { Film } from "./film.ts";
import { installApp } from "./install.ts";
import { Phone } from "./phone.ts";

// shortcut: each kind of computer has one profile, so two runs on the same kind disturb each other. AND-16 changes that.
const profile = process.env["POS_PROFILE"] ?? "POS-3";

export const test = base.extend<{ app: Phone; film: Film; notes: Notes }, { phone: Phone }>({
  /** Installs and activates the app once per worker. After that, the app needs no sign-in. */
  phone: [
    async ({ browser }, use) => {
      const { device, stop } = await useEmulator();
      try {
        await installApp(device);
        const phone = new Phone(device);
        try {
          await phone.connect();
          await phone.runFile("open-app.yaml");
          await activate(phone, await reclaimProfile(browser, profile));
          await use(phone);
        } finally {
          await phone.stop();
        }
      } finally {
        await stop();
      }
    },
    { scope: "worker", timeout: 10 * 60_000 },
  ],

  /** Starts the app new for every test, so that no test sees the screen of another one, and films it. */
  film: async ({ phone }, use, testInfo) => {
    await phone.run({ launchApp: { stopApp: true } });
    await waitForHome(phone);
    const film = await Film.start(phone);
    phone.onTap = (x, y) => film.tap(x, y);
    try {
      await use(film);
      await wait(1500); // So that a person can read the last screen in the video.
    } finally {
      phone.onTap = async () => {};
      const body = await film.stop(testInfo.outputPath("video.mp4"));
      await testInfo.attach("Video", { body, contentType: "text/html" });
    }
  },

  /** The app on its home page. `film` has started it. */
  // oxlint-disable-next-line eslint/no-unused-vars -- naming it here makes Playwright start it first
  app: ({ phone, film }, use) => use(phone),

  notes: [
    async ({ phone }, use, testInfo) => {
      const notes = new Notes([]); // Nothing here has seen a login, because the app is activated before.
      await use(notes);
      const picture = testInfo.outputPath("test-finished.png");
      writeFileSync(picture, await screenshot(phone.device));
      await testInfo.attach("The screen at the end", { path: picture });
      if (testInfo.status === testInfo.expectedStatus) return;
      const file = testInfo.outputPath("what-happened.txt");
      notes.save(file, testInfo.titlePath.slice(1).join(", "), testInfo.error?.message ?? "");
      await testInfo.attach("What happened", { path: file });
    },
    { auto: true },
  ],
});

createBdd(test).BeforeStep(({ film, notes, $step }) => {
  film.step($step.title);
  notes.add("step", $step.title);
});

/** No picture and no message of Maestro may leave this function, because the code is readable on the screen. */
async function activate(phone: Phone, code: string): Promise<void> {
  if (process.env["GITHUB_ACTIONS"]) console.log(`::add-mask::${code}`);
  const field = (await phone.screen()).find(({ kind }) => kind.endsWith("EditText"));
  if (!field) throw new Error("The activation screen has no field for the code.");
  await phone.tap((field.left + field.right) / 2, (field.top + field.bottom) / 2);
  await adb("-s", phone.device, "shell", "input", "text", code).catch(() => {
    throw new Error("Could not type the activation code."); // The error of adb would show the code.
  });
  try {
    await phone.run({ tapOn: "ACTIVATE" });
    await phone.run({ extendedWaitUntil: { visible: "Start GalaxyPOS", timeout: 120_000 } });
  } catch {
    const texts = (await phone.screen()).map(({ text }) => text).filter(Boolean);
    throw new Error(`The app was not activated. It says: ${texts.join(" | ").replaceAll(code, "<code>")}`);
  }
  await phone.run({ tapOn: "Start GalaxyPOS" });
  await waitForHome(phone);
}

/** Like on the web, the technicians come last. */
async function waitForHome(phone: Phone): Promise<void> {
  await phone.run({ extendedWaitUntil: { visible: "#1 .*", timeout: 90_000 } });
}
