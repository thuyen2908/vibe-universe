import { join } from "node:path";

import { filesFolder, findBuild, readBuilds } from "@repo/app-files/builds";

import { timeZone } from "../shared/store.ts";
import { adb } from "./emulator.ts";

const app = "galaxy-access";

/** Gives the emulator the time zone of the test store, and installs the default version of the app. */
export async function installApp(device: string): Promise<void> {
  const known = readBuilds(app);
  const file = findBuild(known, known.default).android?.file;
  if (!file) throw new Error(`Version ${known.default} has no file for Android in builds.json.`);

  await setTimeZone(device);
  await hideSystemMessages(device);
  await adb("-s", device, "install", "-r", join(filesFolder(app), file));
}

async function setTimeZone(device: string): Promise<void> {
  await adb("-s", device, "shell", "settings", "put", "global", "auto_time_zone", "0");
  await adb("-s", device, "shell", "cmd", "alarm", "set-timezone", timeZone);
  const now = await adb("-s", device, "shell", "getprop", "persist.sys.timezone");
  if (now !== timeZone)
    throw new Error(`The emulator has the time zone ${now}, but the test store has ${timeZone}.`);
}

/** On a slow machine, messages of Android itself cover the app. */
async function hideSystemMessages(device: string): Promise<void> {
  const put = (...setting: string[]) => adb("-s", device, "shell", "settings", "put", ...setting);
  await put("global", "hide_error_dialogs", "1"); // "Pixel Launcher isn't responding"
  await put("secure", "immersive_mode_confirmations", "confirmed"); // "Viewing full screen"
}
