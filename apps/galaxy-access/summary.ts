// Prints the notes of every failed case as Markdown, for the page of a run on GitHub.
import { globSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const files = globSync(`reports/${process.argv[2] ?? "web"}/files/*/what-happened.txt`, {
  cwd: resolve(import.meta.dirname, "../.."),
});
/** Shows text as it is, also when it holds Markdown. Its frame has to be longer than every frame inside. */
function asText(text: string): string {
  let longest = 2;
  for (const [ticks] of text.matchAll(/`+/g)) longest = Math.max(longest, ticks.length);
  const frame = "`".repeat(longest + 1);
  return `${frame}text\n${text}\n${frame}`;
}

for (const file of files) {
  const [title, ...notes] = readFileSync(resolve(import.meta.dirname, "../..", file), "utf8").split("\n");
  console.log(`## ❌ ${title?.replaceAll(/[<>[\]`]/g, "")}\n\n${asText(notes.join("\n").trim())}\n`);
}
if (files.length === 0) console.log("No case left notes. The log of the job says what failed.\n");
console.log(
  `Screenshots and the video, and on the web also the text of the page: \`mise run evidence:download ${process.env["RUN"] ?? "<run>"}\``,
);
