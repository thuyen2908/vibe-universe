import { mkdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";

import { execa } from "execa";

const defaultFolders: Partial<Record<NodeJS.Platform, string>> = {
  darwin: join(homedir(), "Library", "Android", "sdk"),
  win32: join(process.env["LOCALAPPDATA"] ?? homedir(), "Android", "Sdk"),
};
const sdk =
  process.env["ANDROID_HOME"] ?? defaultFolders[process.platform] ?? join(homedir(), "Android", "Sdk");

export const reports = resolve(import.meta.dirname, "../../../reports/android");

const adbProgram = join(sdk, "platform-tools", "adb");

export async function adb(...args: string[]): Promise<string> {
  // An emulator that hangs must not keep us waiting forever. Installing the app can take a minute on a busy computer.
  const { stdout } = await execa(adbProgram, args, { timeout: 300_000 });
  return stdout.trim();
}

export async function screenshot(device: string): Promise<Uint8Array> {
  const args = ["-s", device, "exec-out", "screencap", "-p"];
  const { stdout } = await execa(adbProgram, args, { encoding: "buffer", timeout: 30_000 });
  return stdout;
}

/** Films the screen until `stop` is called, for 3 minutes at most. `stop` saves the video in `file`. */
export function film(device: string): { stop: (file: string) => Promise<void> } {
  const onPhone = "/sdcard/andromeda.mp4";
  // Half the size of the screen, because the file goes into the report.
  const options = ["--size", "1200x540", "--bit-rate", "2000000", onPhone];
  const recorder = execa(adbProgram, ["-s", device, "shell", "screenrecord", ...options], { reject: false });
  return {
    async stop(file) {
      // Only this signal lets it finish the file. Without that, the video cannot be opened.
      await adb("-s", device, "shell", "pkill", "-INT", "screenrecord").catch(() => {}); // It ended by itself.
      await recorder;
      await adb("-s", device, "pull", onPhone, file);
    },
  };
}

/** Never picks a real phone, because tests install an app and change settings. */
export function findEmulator(devices: string): string | undefined {
  return /^(emulator-\d+)\s+device$/m.exec(devices)?.[1];
}

/** Uses the emulator that is running, or starts the first one of this computer, without a window. */
export async function useEmulator(): Promise<{ device: string; stop: () => Promise<void> }> {
  const running = findEmulator(await adb("devices").catch(explainMissingSdk));
  if (running) {
    console.log(
      `Using ${running}, which is already running. Its time zone changes, and the staging app starts empty.`,
    );
    await waitForBoot(running);
    return { device: running, stop: async () => {} };
  }

  const program = join(sdk, "emulator", "emulator");
  const { stdout } = await execa(program, ["-list-avds"]).catch(explainMissingSdk);
  // The emulator can print notes before the names, and a name has no spaces.
  const name = stdout.split(/\r?\n/).find((line) => /^[\w.-]+$/.test(line));
  if (!name) {
    throw new Error(
      "This computer has no Android emulator. Create a phone in Android Studio, Device Manager.",
    );
  }

  console.log(`Starting the emulator ${name}. It has no window.`);
  const options = ["-no-window", "-no-audio", "-no-boot-anim", "-no-snapshot-save"];
  // Without a window, the emulator draws with the processor. On a small Mac, Android then stops responding.
  if (process.platform === "darwin") options.push("-gpu", "host");
  mkdirSync(reports, { recursive: true });
  const log = { file: join(reports, "emulator.log") };
  const emulator = execa(program, ["-avd", name, ...options], {
    reject: false,
    stdio: ["ignore", log, log],
  });
  let stopped = false;
  void emulator.then(() => (stopped = true));
  const failWhenStopped = () => {
    if (!stopped) return;
    const lastLines = readFileSync(log.file, "utf8").trim().split(/\r?\n/).slice(-5).join("\n");
    throw new Error(
      `The emulator ${name} stopped while it was starting. Start it in Android Studio, Device Manager, to repair it. Its last lines, all are in ${log.file}:\n${lastLines}`,
    );
  };
  const stop = async () => {
    emulator.kill();
    await emulator;
  };
  try {
    const device = await waitFor("The emulator did not start", async () => {
      failWhenStopped();
      return findEmulator(await adb("devices"));
    });
    await waitForBoot(device, failWhenStopped);
    return { device, stop };
  } catch (error) {
    await stop();
    throw error;
  }
}

async function waitForBoot(device: string, failWhenStopped = () => {}): Promise<void> {
  await waitFor("Android did not finish starting", async () => {
    failWhenStopped();
    const done = await adb("-s", device, "shell", "getprop", "sys.boot_completed").catch(() => "");
    return done === "1" || undefined;
  });
}

async function waitFor<T>(problem: string, look: () => Promise<T | undefined>): Promise<T> {
  const seconds = 240;
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) {
    // oxlint-disable-next-line no-await-in-loop -- looks again and again until it is there
    const found = await look();
    if (found) return found;
    // oxlint-disable-next-line no-await-in-loop
    await wait(1000);
  }
  throw new Error(`${problem} within ${seconds} seconds.`);
}

function explainMissingSdk(error: unknown): never {
  throw new Error(`Cannot use the Android tools in ${sdk}. Install Android Studio, or set ANDROID_HOME.`, {
    cause: error,
  });
}
