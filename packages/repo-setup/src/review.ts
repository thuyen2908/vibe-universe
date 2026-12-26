// Asks our review tool to look at a pull request, waits for the answer, and closes what is fixed.
// Why a tool reviews, and which one: docs/decisions/code-review.md
import { setTimeout as wait } from "node:timers/promises";

import { execa } from "execa";

// The only place in the code that knows the tool. To change it, change this and docs/pull-requests.md.
const tool = { name: "CodeRabbit", login: "coderabbitai", request: "@coderabbitai review" };
const mostReviews = 3;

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

/** A review that finds nothing new, but may not approve, writes no review on GitHub. Only the check of the tool tells that it ran. */
export function hasFinished(checks: Check[], asked: string): boolean {
  return checks.some(
    ({ name, state, completedAt }) => name === tool.name && state === "SUCCESS" && completedAt > asked,
  );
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
      comments: { nodes: { bodyText: string }[] };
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
      comments(last: 50) { nodes { author { login } updatedAt body } }
      reviewThreads(last: 100) { totalCount nodes { id isResolved path line comments(first: 1) { nodes { bodyText } } } }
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

const byTool = <T extends { author: { login: string } | null }>(entries: T[]): T[] =>
  entries.filter(({ author }) => author?.login === tool.login);

/** Posts the request, and returns when GitHub has it. So a request that never arrived cannot look like a slow review. */
async function post(number: string): Promise<string> {
  const path = `repos/{owner}/{repo}/issues/${number}/comments`;
  const time = await gh("api", path, "-f", `body=${tool.request}`, "--jq", ".created_at");
  console.log(`Asked ${tool.name} at ${new Date(time).toLocaleTimeString()}.`);
  return time.trim();
}

async function checksAreGreen(number: string): Promise<void> {
  const { stdout, failed } = await execa("gh", ["pr", "checks", number, "--watch", "--fail-fast"], {
    reject: false,
  });
  if (failed) throw new Error(`Not asked, because a check fails. Fix it first:\n${stdout}`);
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
async function mayAsk(number: string): Promise<void> {
  const before = await read(number);
  if (before.isDraft)
    throw new Error(`Not asked, because it is a draft. When it is ready: gh pr ready ${number}`);
  if (byTool(before.reviews.nodes).filter(isReview).length >= mostReviews) {
    throw new Error(
      `Not asked, because it had ${mostReviews} reviews. Call a person, see docs/pull-requests.md.`,
    );
  }
  await checksAreGreen(number);
}

async function ask(number: string): Promise<void> {
  await mayAsk(number);
  let asked = await post(number);
  let end = Date.now() + 25 * 60_000;
  while (Date.now() < end) {
    // oxlint-disable-next-line no-await-in-loop -- looks again and again until the review is there
    await wait(30_000);
    // Before the reviews, because the tool finishes its check after it has written its review.
    // oxlint-disable-next-line no-await-in-loop
    const finished = hasFinished(await readChecks(number), asked);
    // oxlint-disable-next-line no-await-in-loop
    const now = await read(number);
    const review = byTool(now.reviews.nodes)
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
      console.log(`${tool.name} found nothing new. Everything below is from before.`);
      show(now);
      return;
    }
    const minutes = byTool(now.comments.nodes)
      .filter(({ updatedAt }) => updatedAt > asked)
      .map(({ body }) => minutesToWait(body))
      .find(Boolean);
    if (minutes) {
      console.log(`The free limit is used up. Asking again in ${minutes} minutes.`);
      // oxlint-disable-next-line no-await-in-loop
      await wait(minutes * 60_000);
      // oxlint-disable-next-line no-await-in-loop
      await mayAsk(number);
      // oxlint-disable-next-line no-await-in-loop
      asked = await post(number);
      end = Date.now() + 25 * 60_000;
    }
  }
  throw new Error(`${tool.name} did not answer within 25 minutes. Call a person, see docs/pull-requests.md.`);
}

function show({ reviews, reviewThreads }: PullRequest): void {
  // Some findings are only in the text of the review and have no thread, so nobody can close them.
  const text = byTool(reviews.nodes).findLast(isReview)?.bodyText.trim();
  if (text) console.log(`\n=== The last review says:\n${text}`);

  const open = reviewThreads.nodes.filter(({ isResolved }) => !isResolved);
  for (const { id, path, line, comments } of open) {
    console.log(`\n=== ${id}  ${path}${line ? `:${line}` : ""}\n${comments.nodes[0]?.bodyText ?? ""}`);
  }
  console.log(open.length === 0 ? "\nNo thread is open." : `\n${open.length} threads are open.`);
  if (reviewThreads.totalCount > reviewThreads.nodes.length) {
    console.log(
      `This looked only at the newest ${reviewThreads.nodes.length} of ${reviewThreads.totalCount}. See the others on GitHub.`,
    );
  }
}

async function close(number: string, commit = "", threads: string[] = []): Promise<void> {
  if (commit.length < 7 || threads.length === 0) {
    throw new Error("Pass the pull request, the commit with the fix, and then the threads.");
  }
  const { reviewThreads } = await read(number);
  const path = `repos/{owner}/{repo}/pulls/${number}/commits`;
  const commits = await gh("api", path, "--paginate", "--jq", ".[].sha");
  if (!commits.split("\n").some((sha) => sha.startsWith(commit))) {
    throw new Error(
      `Nothing was closed, because pull request ${number} has no commit ${commit}. Is it pushed?`,
    );
  }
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
    const values = ["-f", `id=${thread}`, "-f", `body=Fixed in ${commit}.`, "-f", `query=${query}`];
    // oxlint-disable-next-line no-await-in-loop -- one after another, because GitHub slows down many writes at once
    const file = await gh("api", "graphql", ...values, "--jq", ".data.resolveReviewThread.thread.path");
    console.log(`Closed: ${file}`);
  }
}

if (import.meta.main) {
  const [command, first = "", ...rest] = process.argv.slice(2);
  try {
    if (!/^\d+$/.test(first)) throw new Error("Pass the number of the pull request.");
    else if (command === "ask") await ask(first);
    else if (command === "show") show(await read(first));
    else if (command === "close") await close(first, rest[0], rest.slice(1));
    else throw new Error("Use one of: ask, show, close.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
