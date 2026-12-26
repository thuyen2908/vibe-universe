// Asks one of our review tools to look at a pull request, waits for the answer, and closes what is fixed or wrong.
// Why tools review, and which ones: docs/decisions/code-review.md
import { setTimeout as wait } from "node:timers/promises";

import { execa } from "execa";

interface Tool {
  name: string;
  login: string;
  request: string;
  /** The name of its check on GitHub. */
  check: string;
}

// The only place in the code that knows the tools. To change one, change this and docs/pull-requests.md.
const tools = {
  coderabbit: {
    name: "CodeRabbit",
    login: "coderabbitai",
    request: "@coderabbitai review",
    check: "CodeRabbit",
  },
  kodus: { name: "Kodus", login: "kody-ai", request: "@kody review", check: "Kody Code Review" },
} satisfies Record<string, Tool>;

const isTool = (name: string): name is keyof typeof tools => Object.hasOwn(tools, name);

const mostReviews = 3;
const minutesToAnswer = 40;

/** How long the tool wants us to wait, from a text such as "Next included review available in 1 hour and 5 minutes". */
export function minutesToWait(text: string): number | undefined {
  const [, time] = /review available in ([^.*\n]+)/i.exec(text) ?? [];
  if (!time) return undefined;
  const hours = Number(/(\d+) hour/.exec(time)?.[1] ?? 0);
  const minutes = Number(/(\d+) minute/.exec(time)?.[1] ?? 0);
  return hours * 60 + minutes + 1;
}

/** GitHub also calls it a review when the tool only answers in a thread. That one has no text and no result. */
export function isReview({ state, bodyText }: { state: string; bodyText: string }): boolean {
  return state !== "COMMENTED" || bodyText.trim() !== "";
}

interface Check {
  name: string;
  state: string;
  completedAt: string;
}

/**
 * Whether a tool finished a review of the newest version, after the time when we asked.
 * Kodus writes only threads, and CodeRabbit writes nothing when it finds nothing new, so only their check tells it.
 */
export function hasFinished(checks: Check[], check: string, asked = ""): boolean {
  return checks.some(
    ({ name, state, completedAt }) => name === check && state === "SUCCESS" && completedAt > asked,
  );
}

const passed = ["SUCCESS", "SKIPPED", "NEUTRAL"];
const running = ["PENDING", "QUEUED", "IN_PROGRESS", "WAITING", "REQUESTED"];

/** Our own checks that did not pass. A review tool that fails must not stop us from asking the other one. */
export function failedChecks(checks: Check[]): string[] {
  const ofTools = new Set(Object.values(tools).map(({ check }) => check));
  return checks
    .filter(({ name, state }) => !ofTools.has(name) && !passed.includes(state))
    .map(({ name, state }) => `${name}: ${state}`);
}

/** Whether our own checks and a review by this tool have ended. The other tool may take its time. */
export function haveEnded(checks: Check[], tool: string): boolean {
  const ofTools = new Set(Object.values(tools).map(({ check }) => check));
  const ours = checks.filter(({ name }) => !ofTools.has(name));
  const ofThisTool = checks.filter(({ name }) => name === tool);
  return ours.length > 0 && ![...ours, ...ofThisTool].some(({ state }) => running.includes(state));
}

interface PullRequest {
  isDraft: boolean;
  headRefOid: string;
  reviews: {
    nodes: {
      author: { login: string } | null;
      submittedAt: string;
      state: string;
      bodyText: string;
      commit: { oid: string } | null;
    }[];
  };
  comments: { nodes: { author: { login: string } | null; updatedAt: string; body: string }[] };
  reviewThreads: {
    totalCount: number;
    nodes: {
      id: string;
      isResolved: boolean;
      path: string;
      line: number | null;
      comments: { nodes: { author: { login: string } | null; bodyText: string }[] };
    }[];
  };
}

async function gh(...args: string[]): Promise<string> {
  const { stdout } = await execa("gh", args);
  return stdout;
}

async function read(number: string): Promise<PullRequest> {
  const query = `query($owner: String!, $repo: String!, $number: Int!) {
    repository(owner: $owner, name: $repo) { pullRequest(number: $number) {
      isDraft
      headRefOid
      reviews(last: 100) { nodes { author { login } submittedAt state bodyText commit { oid } } }
      comments(last: 100) { nodes { author { login } updatedAt body } }
      reviewThreads(last: 100) { totalCount nodes { id isResolved path line comments(first: 1) { nodes { author { login } bodyText } } } }
    } } }`;
  const names = ["-F", "owner={owner}", "-F", "repo={repo}", "-F", `number=${number}`];
  const pullRequest = await gh(
    "api",
    "graphql",
    ...names,
    "-f",
    `query=${query}`,
    "--jq",
    ".data.repository.pullRequest",
  );
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the query above has exactly this shape
  return JSON.parse(pullRequest) as PullRequest;
}

const by = <T extends { author: { login: string } | null }>(tool: Tool, entries: T[]): T[] =>
  entries.filter(({ author }) => author?.login === tool.login);

/** Kodus writes one comment for each review, and changes "Started" into "Completed" in it. */
const countReviews = (tool: Tool, { reviews, comments }: PullRequest): number =>
  by(tool, reviews.nodes).filter(isReview).length +
  by(tool, comments.nodes).filter(({ body }) => /Code Review (?:Started|Completed)/.test(body)).length;

/** Posts the request, and returns when GitHub has it. So a request that never arrived cannot look like a slow review. */
async function post(tool: Tool, number: string): Promise<string> {
  const path = `repos/{owner}/{repo}/issues/${number}/comments`;
  const time = await gh("api", path, "-f", `body=${tool.request}`, "--jq", ".created_at");
  console.log(`Asked ${tool.name} at ${new Date(time).toLocaleTimeString()}.`);
  return time.trim();
}

async function checksAreGreen(tool: Tool, number: string): Promise<void> {
  const end = Date.now() + minutesToAnswer * 60_000;
  let checks: Check[] = [];
  // After a push, GitHub adds the checks one after another. So they have to be finished twice in a row.
  for (let finished = 0; finished < 2;) {
    if (Date.now() > end) {
      throw new Error("Not asked, because the checks did not finish. Look at the pull request on GitHub.");
    }
    // oxlint-disable-next-line no-await-in-loop -- looks again and again until the checks have ended
    checks = await readChecks(number);
    finished = haveEnded(checks, tool.check) ? finished + 1 : 0;
    // oxlint-disable-next-line no-await-in-loop
    if (finished < 2) await wait(15_000);
  }
  const failed = failedChecks(checks);
  if (failed.length > 0)
    throw new Error(`Not asked, because a check fails. Fix it first:\n${failed.join("\n")}`);
}

async function readChecks(number: string): Promise<Check[]> {
  // It exits with an error while a check is running or has failed, but prints all of them.
  const { stdout } = await execa("gh", ["pr", "checks", number, "--json", "name,state,completedAt"], {
    reject: false,
  });
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the fields above are exactly these
  return JSON.parse(stdout || "[]") as Check[];
}

/** Stops when a review would be wasted. It runs before every request, because much can change while we wait for the limit. */
async function mayAsk(tool: Tool, number: string): Promise<void> {
  const before = await read(number);
  if (before.isDraft)
    throw new Error(`Not asked, because it is a draft. When it is ready: gh pr ready ${number}`);
  if (countReviews(tool, before) >= mostReviews) {
    throw new Error(
      `Not asked, because it had ${mostReviews} reviews by ${tool.name}. Call a person, see docs/pull-requests.md.`,
    );
  }
  await checksAreGreen(tool, number);
}

async function ask(tool: Tool, number: string): Promise<void> {
  await mayAsk(tool, number);
  if (hasFinished(await readChecks(number), tool.check)) {
    console.log(`${tool.name} already looked at this version, so nobody has to ask.`);
    show(await read(number));
    return;
  }
  let asked = await post(tool, number);
  let end = Date.now() + minutesToAnswer * 60_000;
  while (Date.now() < end) {
    // oxlint-disable-next-line no-await-in-loop -- looks again and again until the review is there
    await wait(30_000);
    // Before the reviews, because the tool finishes its check after it has written its review.
    // oxlint-disable-next-line no-await-in-loop
    const checks = await readChecks(number);
    const finished = hasFinished(checks, tool.check, asked);
    const broken = checks.find(
      ({ name, state, completedAt }) =>
        name === tool.check && completedAt > asked && ![...passed, ...running].includes(state),
    );
    if (broken) {
      throw new Error(`The review by ${tool.name} failed. Its website says why. Tell the owner of the repo.`);
    }
    // oxlint-disable-next-line no-await-in-loop
    const now = await read(number);
    const review = by(tool, now.reviews.nodes)
      .filter(isReview)
      .find(({ submittedAt }) => submittedAt > asked);
    if (review) {
      console.log(`${tool.name} answered: ${review.state}.`);
      if (review.commit?.oid !== now.headRefOid) {
        console.log("It looked at an older version, so the newest commits have no review yet.");
      }
      show(now);
      return;
    }
    if (finished) {
      console.log(`${tool.name} has finished. What it found new, if anything, is in the threads.`);
      show(now);
      return;
    }
    const minutes = by(tool, now.comments.nodes)
      .filter(({ updatedAt }) => updatedAt > asked)
      .map(({ body }) => minutesToWait(body))
      .find(Boolean);
    if (minutes) {
      console.log(`The free limit is used up. Asking again in ${minutes} minutes.`);
      // oxlint-disable-next-line no-await-in-loop
      await wait(minutes * 60_000);
      // oxlint-disable-next-line no-await-in-loop
      await mayAsk(tool, number);
      // oxlint-disable-next-line no-await-in-loop
      asked = await post(tool, number);
      end = Date.now() + minutesToAnswer * 60_000;
    }
  }
  throw new Error(
    `${tool.name} did not answer within ${minutesToAnswer} minutes. Call a person, see docs/pull-requests.md.`,
  );
}

function show({ reviews, reviewThreads }: PullRequest): void {
  // Some findings are only in the text of the review and have no thread, so nobody can close them.
  for (const tool of Object.values(tools)) {
    const text = by(tool, reviews.nodes).findLast(isReview)?.bodyText.trim();
    if (text) console.log(`\n=== The last review of ${tool.name} says:\n${text}`);
  }

  const open = reviewThreads.nodes.filter(({ isResolved }) => !isResolved);
  for (const { id, path, line, comments } of open) {
    const [first] = comments.nodes;
    console.log(
      `\n=== ${id}  ${path}${line ? `:${line}` : ""}  by ${first?.author?.login ?? "somebody"}\n${first?.bodyText ?? ""}`,
    );
  }
  console.log(open.length === 0 ? "\nNo thread is open." : `\n${open.length} threads are open.`);
  if (reviewThreads.totalCount > reviewThreads.nodes.length) {
    console.log(
      `This looked only at the newest ${reviewThreads.nodes.length} of ${reviewThreads.totalCount}. See the others on GitHub.`,
    );
  }
}

export const isCommit = (text: string): boolean => /^[0-9a-f]{7,40}$/.test(text);

/** A person wants to see later why nothing was changed. Nobody can check the sense of it here, only that it is no single word. */
export const isReason = (text: string): boolean => text.trim().split(/\s+/).length >= 5;

async function close(number: string, why = "", threads: string[] = []): Promise<void> {
  if ((!isCommit(why) && !isReason(why)) || threads.length === 0) {
    throw new Error(
      "Pass the pull request, then the commit with the fix or at least five words in quotes that say why it is wrong, and then the threads.",
    );
  }
  const { reviewThreads } = await read(number);
  if (isCommit(why)) {
    const path = `repos/{owner}/{repo}/pulls/${number}/commits`;
    const commits = await gh("api", path, "--paginate", "--jq", ".[].sha");
    if (!commits.split("\n").some((sha) => sha.startsWith(why))) {
      throw new Error(
        `Nothing was closed, because pull request ${number} has no commit ${why}. Is it pushed?`,
      );
    }
  }
  const body = isCommit(why) ? `Fixed in ${why}.` : `Not changed: ${why}`;
  const unknown = threads.filter((thread) => !reviewThreads.nodes.some(({ id }) => id === thread));
  if (unknown.length > 0) {
    throw new Error(
      `Nothing was closed, because these are not in pull request ${number}: ${unknown.join(", ")}`,
    );
  }
  const query = `mutation($id: ID!, $body: String!) {
    addPullRequestReviewThreadReply(input: { pullRequestReviewThreadId: $id, body: $body }) { clientMutationId }
    resolveReviewThread(input: { threadId: $id }) { thread { path isResolved } } }`;
  for (const thread of threads) {
    const values = ["-f", `id=${thread}`, "-f", `body=${body}`, "-f", `query=${query}`];
    // oxlint-disable-next-line no-await-in-loop -- one after another, because GitHub slows down many writes at once
    const file = await gh("api", "graphql", ...values, "--jq", ".data.resolveReviewThread.thread.path");
    console.log(`Closed: ${file}`);
  }
}

if (import.meta.main) {
  const [command, first = "", ...rest] = process.argv.slice(2);
  try {
    if (!/^\d+$/.test(first)) throw new Error("Pass the number of the pull request.");
    else if (command === "ask") {
      const [name = ""] = rest;
      if (!isTool(name)) throw new Error(`Say which tool: ${Object.keys(tools).join(" or ")}.`);
      await ask(tools[name], first);
    } else if (command === "show") show(await read(first));
    else if (command === "close") await close(first, rest[0], rest.slice(1));
    else throw new Error("Use one of: ask, show, close.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
