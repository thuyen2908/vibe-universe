import { readFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";

import { execa } from "execa";

import { adb, adbProgram } from "./emulator.ts";
import type { Phone } from "./phone.ts";

interface Mark {
  /** Milliseconds since the start of the video. */
  at: number;
  step?: string;
  /** The place of a tap, as a part of the width and the height of the screen. */
  tap?: { x: number; y: number };
}

const onPhone = "/sdcard/andromeda.mp4";

/** Half of a length, because the file goes into the report. The recorder takes only even numbers. */
const half = (length: number) => Math.round(length / 4) * 2;

/**
 * Films the phone, for 3 minutes at most, and remembers the steps and the taps.
 * Android does not show the taps of a test, so the page that plays the video draws them over it.
 */
export class Film {
  readonly #device: string;
  readonly #screen: { width: number; height: number };
  readonly #marks: Mark[] = [];
  readonly #recorder;
  #start = 0;

  private constructor(device: string, screen: { width: number; height: number }) {
    this.#device = device;
    this.#screen = screen;
    const size = `${half(screen.width)}x${half(screen.height)}`;
    const options = ["--size", size, "--bit-rate", "2000000", onPhone];
    this.#recorder = execa(adbProgram, ["-s", device, "shell", "screenrecord", ...options], {
      reject: false,
    });
  }

  static async start(phone: Phone): Promise<Film> {
    // Otherwise a recorder that fails would leave us the video of another test.
    await adb("-s", phone.device, "shell", "rm", "-f", onPhone);
    const elements = await phone.screen();
    const width = Math.max(...elements.map(({ right }) => right));
    const height = Math.max(...elements.map(({ bottom }) => bottom));
    const film = new Film(phone.device, { width, height });
    await film.#waitForRecorder();
    return film;
  }

  /** It needs about a second. The marks count from there, so that they fit the video. */
  async #waitForRecorder(): Promise<void> {
    const end = Date.now() + 10_000;
    while (Date.now() < end) {
      // oxlint-disable-next-line no-await-in-loop -- looks again and again until the file grows
      const size = await adb("-s", this.#device, "shell", "stat", "-c", "%s", onPhone).catch(() => "0");
      if (Number(size) > 0) break;
      // oxlint-disable-next-line no-await-in-loop
      await wait(50);
    }
    this.#start = Date.now();
  }

  step(title: string): void {
    this.#marks.push({ at: Date.now() - this.#start, step: title });
  }

  /** Call it before the tap. It waits, so that a person sees the place first, and then what the tap does. */
  async tap(x: number, y: number): Promise<void> {
    const place = { x: x / this.#screen.width, y: y / this.#screen.height };
    this.#marks.push({ at: Date.now() - this.#start, tap: place });
    await wait(500);
  }

  /** Saves the video in `file`, and returns a page that plays it with the steps and the taps. */
  async stop(file: string): Promise<string> {
    // Only this signal lets it finish the file. Without that, the video cannot be opened.
    await adb("-s", this.#device, "shell", "pkill", "-INT", "screenrecord").catch(() => {}); // It ended by itself.
    const { stderr } = await this.#recorder;
    await adb("-s", this.#device, "pull", onPhone, file).catch((error: unknown) => {
      throw new Error(`There is no video of this test. The recorder says: ${stderr}`, { cause: error });
    });
    return page(readFileSync(file).toString("base64"), this.#marks);
  }
}

/** It plays at half speed, because a test is too fast to follow. */
function page(video: string, marks: Mark[]): string {
  const data = JSON.stringify(marks).replaceAll("<", String.raw`\u003c`);
  return `<!doctype html>
<style>
  body { margin: 0; font: 15px system-ui; background: #111; color: white; text-align: center }
  #step { height: 34px; line-height: 34px }
  #screen { position: relative; display: inline-block }
  video { display: block; max-width: 100vw; max-height: calc(100vh - 34px) }
  #tap { position: absolute; width: 36px; height: 36px; margin: -21px; border: 3px solid red; border-radius: 50%; background: #f003; display: none; pointer-events: none }
</style>
<div id="step"></div>
<div id="screen"><video controls muted autoplay src="data:video/mp4;base64,${video}"></video><div id="tap"></div></div>
<script>
  const marks = ${data};
  const video = document.querySelector("video");
  const step = document.getElementById("step");
  const tap = document.getElementById("tap");
  video.defaultPlaybackRate = video.playbackRate = 0.5;
  function draw() {
    const now = video.currentTime * 1000;
    step.textContent = marks.findLast((mark) => mark.step && mark.at <= now)?.step ?? "";
    const place = marks.find((mark) => mark.tap && mark.at <= now && now < mark.at + 900)?.tap;
    tap.style.display = place ? "block" : "none";
    if (place) Object.assign(tap.style, { left: place.x * 100 + "%", top: place.y * 100 + "%" });
    requestAnimationFrame(draw);
  }
  draw();
</script>`;
}
