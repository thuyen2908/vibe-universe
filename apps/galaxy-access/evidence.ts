// Gets, reads and cleans up what failed tests leave in reports/. `mise tasks` lists the commands.
import { existsSync, globSync, mkdirSync, mkdtempSync, readdirSync, renameSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { createInterface } from "node:readline/promises";

import { execa } from "execa";
import trash from "trash";

const root = resolve(import.meta.dirname, "../..");
const reports = join(root, "reports");

async function gh(...args: string[]): Promise<string> {
  const { stdout } = await execa("gh", args, { cwd: root });
  return stdout.trim();
}

/** `which` is the number of a pull request or of a run. Without it, the branch of this folder counts. */
async function download(which?: string): Promise<void> {
  const isRun = which !== undefined && which.length > 6;
  const run = isRun ? which : await lastFailedRun(which);
  // A repeated run keeps its number, so the attempt tells whether these are the newest files.
  const attempt = await gh("run", "view", run, "--json", "attempt", "--jq", ".attempt");
  const folder = join(reports, "github", `${run}-${attempt}`);
  if (existsSync(folder)) {
    console.log(`Already here: ${folder}`);
    return;
  }
  // Under another name first, so that a download that stops halfway never counts as done.
  mkdirSync(join(reports, "github"), { recursive: true });
  const unfinished = mkdtempSync(`${folder}-unfinished-`);
  // Not the joined report, because it is no zip and `gh` fails on it. It has nothing that these two do not have.
  const wanted = ["--pattern", "web", "--pattern", "android"];
  await execa("gh", ["run", "download", run, ...wanted, "--dir", unfinished], {
    cwd: root,
    stdio: "inherit",
  });
  renameSync(unfinished, folder);
  const files = globSync("**/*", { cwd: folder }).filter((file) => statSync(join(folder, file)).isFile());
  console.log(`${folder}\n${files.map((file) => `  ${file}`).join("\n")}`);
}

async function lastFailedRun(pullRequest?: string): Promise<string> {
  const branch = pullRequest
    ? await gh("pr", "view", pullRequest, "--json", "headRefName", "--jq", ".headRefName")
    : (await execa("git", ["branch", "--show-current"], { cwd: root })).stdout.trim();
  if (!branch) throw new Error("This folder is on no branch. Pass the number of a pull request or a run.");
  const options = ["--workflow", "Tests", "--branch", branch, "--status", "failure", "--limit", "1"];
  const run = await gh("run", "list", ...options, "--json", "databaseId", "--jq", ".[].databaseId");
  if (!run) throw new Error(`No run of the workflow "Tests" failed on the branch ${branch}.`);
  return run;
}

function newestTrace(): string {
  const [newest] = globSync("web{,-before}/files/**/trace.zip", { cwd: reports })
    .map((file) => join(reports, file))
    .toSorted((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  if (!newest) {
    throw new Error(
      "There is no trace here. Only a web test that fails on this computer leaves one, so run it here first: mise run test:web",
    );
  }
  return newest;
}

async function playwright(...args: string[]): Promise<void> {
  mkdirSync(reports, { recursive: true });
  // It unpacks a trace into the current folder, so it runs in reports/, which git ignores.
  const options = {
    cwd: reports,
    preferLocal: true,
    localDir: import.meta.dirname,
    stdio: "inherit",
  } as const;
  const { failed } = await execa("playwright", args, { ...options, reject: false });
  if (failed) process.exitCode = 1;
}

/** Without arguments it opens the newest trace. With arguments, `playwright trace` answers them. */
async function trace(args: string[]): Promise<void> {
  if (args.length > 0) {
    // Playwright runs in reports/, where a path from the folder of the repo would not work.
    await playwright("trace", ...args.map((arg) => (arg.endsWith(".zip") ? resolve(arg) : arg)));
    return;
  }
  const newest = newestTrace();
  console.log(`From this computer, not from GitHub, where no run keeps a trace: ${relative(root, newest)}`);
  await playwright("trace", "open", newest);
  await playwright("trace", "actions", "--errors-only");
  console.log(
    "Ask more with `mise run evidence:trace actions`, `console`, `requests --failed` or `screenshot <action>`.\nIt can show addresses and logins of staging, so never copy its output anywhere.",
  );
}

/** The evidence of this repo and of its other worktrees, because each one has its own reports. */
async function clean(yes: boolean): Promise<void> {
  const { stdout } = await execa("git", ["worktree", "list", "--porcelain"], { cwd: root });
  const folders = [...stdout.matchAll(/^worktree (.+)$/gm)]
    .flatMap(([, tree = ""]) => [join(tree, "reports"), join(tree, "apps/galaxy-access/.playwright-cli")])
    .filter((folder) => existsSync(folder))
    .map((folder) => measure(folder))
    .filter(({ count }) => count > 0);
  if (folders.length === 0) {
    console.log("There is no evidence to clean up.");
    return;
  }

  for (const { folder, count, bytes } of folders) console.log(`${size(bytes)}  ${count} files  ${folder}`);
  const count = folders.reduce((sum, folder) => sum + folder.count, 0);
  const total = size(folders.reduce((sum, folder) => sum + folder.bytes, 0));
  if (!yes && !(await agree(`Move these ${count} files to the trash, ${total.trim()}? (y/n)`))) {
    console.log("Nothing was removed.");
    return;
  }
  await trash(
    folders.map(({ folder }) => folder),
    { glob: false },
  );
  console.log(
    `Moved to the trash. Empty the trash of your computer to get the ${total.trim()} back, or take the files out again.`,
  );
}

function measure(folder: string): { folder: string; count: number; bytes: number } {
  const files = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) =>
    entry.isFile(),
  );
  const bytes = files.reduce((sum, file) => sum + statSync(join(file.parentPath, file.name)).size, 0);
  return { folder, count: files.length, bytes };
}

function size(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`.padStart(9);
}

async function agree(question: string): Promise<boolean> {
  if (!process.stdin.isTTY) {
    throw new Error(
      "Nobody can answer here, so nothing was removed. Show the list above to the person. After their yes, run it again with --yes.",
    );
  }
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await prompt.question(`${question} `)).trim().toLowerCase() === "y";
  } finally {
    prompt.close();
  }
}

const [command, ...args] = process.argv.slice(2);
try {
  if (command === "download") await download(args[0]);
  else if (command === "trace") await trace(args);
  else if (command === "show") await playwright("show-trace", args[0] ? resolve(args[0]) : newestTrace());
  else if (command === "clean") await clean(args.includes("--yes"));
  else throw new Error("Use one of: download, trace, show, clean.");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
