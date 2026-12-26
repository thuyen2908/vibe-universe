import { join } from "node:path";
import { createInterface } from "node:readline";

import { execa } from "execa";

const app = "app.xsofts.pos.staging";

interface Answer {
  id?: number;
  error?: { message: string };
  result?: { isError?: boolean; content?: { text?: string }[] };
}

/** The screen as Maestro sends it, with short names to save space. */
interface Node {
  b?: string;
  txt?: string;
  a11y?: string;
  cls?: string;
  clickable?: boolean;
  c?: Node[];
}

export interface Element {
  text: string;
  kind: string;
  clickable: boolean;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Our hands on the phone. One Maestro keeps running for all steps, because starting it takes seconds each time.
 * `maestro mcp` is made for AI agents, so only this file knows how to talk to it.
 */
export class Phone {
  readonly device: string;
  /** Called before every tap, so that the video can show its place. */
  onTap: (x: number, y: number) => Promise<void> = async () => {};
  readonly #maestro;
  readonly #waiting = new Map<number, (answer: Answer) => void>();
  #lastId = 0;

  constructor(device: string) {
    this.device = device;
    this.#maestro = execa("maestro", ["mcp"], {
      buffer: false,
      env: { MAESTRO_CLI_NO_ANALYTICS: "1" },
      reject: false,
      stderr: "ignore",
    });
    createInterface({ input: this.#maestro.stdout }).on("line", (line) => {
      if (!line.startsWith("{")) return; // It also prints notes for people.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the protocol says so, and a missing field is handled
      const answer = JSON.parse(line) as Answer;
      if (answer.id !== undefined) this.#waiting.get(answer.id)?.(answer);
    });
  }

  async connect(): Promise<void> {
    const client = { name: "andromeda", version: "1" };
    await this.#ask("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: client });
    this.#send({ method: "notifications/initialized" });
  }

  /** Runs commands of Maestro, such as `{ tapOn: "OK" }`. See https://docs.maestro.dev/reference/commands-available */
  async run(...commands: object[]): Promise<void> {
    // JSON is also YAML, so nothing has to be escaped.
    await this.#tool("run", { yaml: `appId: ${app}\n---\n${JSON.stringify(commands)}` });
  }

  async runFile(name: string): Promise<void> {
    await this.#tool("run", { files: [join(import.meta.dirname, name)] });
  }

  /** Waits for the text, and taps in its middle. */
  async tapText(text: string): Promise<void> {
    await this.run({ extendedWaitUntil: { visible: text, timeout: 30_000 } });
    await this.tap(...middle(find(await this.screen(), text)));
  }

  async tap(x: number, y: number): Promise<void> {
    await this.onTap(x, y);
    await this.run({ tapOn: { point: `${Math.round(x)},${Math.round(y)}` } });
  }

  /** Everything on the screen now, for what has no text of its own and is found by its place. */
  async screen(): Promise<Element[]> {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the format of the pinned Maestro version
    const { elements } = JSON.parse(await this.#tool("inspect_screen", {})) as { elements: Node[] };
    return elements.flatMap(flatten);
  }

  async stop(): Promise<void> {
    this.#maestro.kill();
    await this.#maestro;
  }

  async #tool(name: string, options: object): Promise<string> {
    const { error, result } = await this.#ask("tools/call", {
      name,
      arguments: { device_id: this.device, ...options },
    });
    const texts = result?.content?.map(({ text }) => text ?? "") ?? [];
    if (error ?? result?.isError) throw new Error(error?.message ?? texts.join("\n"));
    return texts.at(-1) ?? "";
  }

  async #ask(method: string, params: object): Promise<Answer> {
    const id = ++this.#lastId;
    const answer = new Promise<Answer>((resolve) => this.#waiting.set(id, resolve));
    this.#send({ id, method, params });
    const stopped = this.#maestro.then(() => {
      throw new Error("Maestro has stopped. Try `maestro mcp` in a terminal to see why.");
    });
    try {
      return await Promise.race([answer, stopped]);
    } finally {
      this.#waiting.delete(id);
    }
  }

  #send(message: object): void {
    this.#maestro.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", ...message })}\n`);
  }
}

export function find(screen: Element[], text: string): Element {
  const element = screen.find((candidate) => candidate.text === text);
  if (!element) throw new Error(`"${text}" is not on the screen.`);
  return element;
}

export const middle = ({ left, top, right, bottom }: Element): [number, number] => [
  (left + right) / 2,
  (top + bottom) / 2,
];

export function flatten(node: Node): Element[] {
  const [left = 0, top = 0, right = 0, bottom = 0] = (node.b?.match(/-?\d+/g) ?? []).map(Number);
  const element = {
    text: node.txt || node.a11y || "",
    kind: node.cls ?? "",
    clickable: node.clickable ?? false,
    left,
    top,
    right,
    bottom,
  };
  return [element, ...(node.c ?? []).flatMap(flatten)];
}
