---
title: From idea to done
type: guide
---

# From idea to done

```mermaid
flowchart TD
  A["Idea: talk it through with Devin or Claude Code, or write a ticket by hand"] --> R{"Ready?"}
  R -->|"Yes"| B["Todo"]
  R -->|"Not yet"| L["Backlog"]
  L -->|"A person claims it, and answers the open questions"| B
  B --> C{"Who is assigned?"}
  C -->|"Devin"| D["Cloud: Devin runs tickets-claim"]
  C -->|"A person"| E["Local: that person runs tickets-claim"]
  D --> F["Pull request, ticket in In Review"]
  E --> F
  F --> G["A person decides, and an agent may merge"]
  G --> H["Ticket moves to Done"]
```

Devin is connected, but cannot finish a ticket yet, see [setting up Devin](setup/devin.md).
How to reach the board, and when a ticket is ready, is in [board](board.md).

## Labels

A ticket has exactly one label.

| Label | The work |
| --- | --- |
| `ai-test` | Write a test case that AI runs, or let AI run existing cases on a [new platform](../.agents/skills/tickets-new/SKILL.md#support-a-new-platform). It does not mean a test of an AI |
| `coded-test` | Write a coded test, or the code for a case that AI runs |
| `repo` | Anything else: setup, docs, skills |

## Rules

- **The assignee does the work.** Assigning Devin starts Devin. Claiming a ticket locally assigns that person.
- **Only ready tickets are built.** Claiming one from Backlog starts a talk to make it ready, not the work.
- **A claimed ticket is not free.** Ask before taking it over.
- **One ticket, one worktree, one branch, one pull request.** Do several tickets one after another.
- **The pull request explains itself.** See [pull requests](pull-requests.md) for the title and the description.
- **A person decides what is merged, and an agent may do it.** See [merge](pull-requests.md#merge). The merge moves the ticket to Done.
- **Columns only show progress.** Moving a card by hand starts nothing. When a card and its pull request disagree, the pull request is right, so fix the card.

## What an agent may do

This repo is made for agents, so they run the workflow themselves. Asking for small things costs a person more time than fixing a small mistake.

| An agent does it without asking | Only after a yes |
| --- | --- |
| Branches, worktrees, commits and pushes, but not to `main` | Merging, see [merge](pull-requests.md#merge) |
| Opening, changing, closing and reopening its own pull requests, asking for reviews, answering them | Closing the work of someone else |
| Creating, changing, moving and closing tickets | Creating more than one ticket: first the list, then the tickets |
| Starting, repeating and cancelling runs on GitHub | Deleting releases, secrets or branches of others, and the settings of GitHub, Linear or Devin |
| Adding and updating packages and tools, with the [rules for them](writing-code.md) | Spending money, except the AI of a test that the ticket asks for |
| Browsers, emulators that it started, and tests on staging with our test stores | An emulator that was already running, because `mise run android:open` empties the app in it. Anything on production, or that reaches a real salon |
| Moving files that it made to the trash | Deleting anything that it did not make |

One yes lasts for the whole task or [night](../.agents/skills/night-run/SKILL.md) that it was given for.
Signing in, paying, and creating keys stay with a person, always.
Afterwards the agent says what it did, with the links.

## Which agent in Devin

Devin has several agents, and the choice decides most of the cost.

| The ticket | Agent |
| --- | --- |
| `ai-test`, `coded-test` | **Fusion**. It is the default, so assigning the ticket in Linear is enough |
| `repo`, when it is small and clear, such as a docs fix | **Free**. Start a session in Devin, choose it there, and write `@skills:andromeda-ticket` with the link to the ticket |
| Any, when Fusion tried twice and is stuck | **Claude Opus 5.6**. Switch in the same session |

Findings of a [review](pull-requests.md#ask-for-a-review) stay in the same session, because it knows the ticket.
When that session runs on Free and a finding is about code, switch it to Fusion first.

Do not use Ultra, because it uses up the quota fastest.
Whoever suggests a ticket for Devin also names the agent.

## Worktrees

A worktree is a second folder of the same repo, with its own branch.
Several tickets can be open at once, and the main checkout stays on a clean `main`.

The agent starts one without asking, unless the person wants something else:

1. **Already in a worktree, with no other work in it?** Use it. `git worktree list` shows them, with the main checkout first.
2. **Does your tool make worktrees?** Use its own way, such as `EnterWorktree` in Claude Code, so that the tool shows the worktree and can clean it up. If only the person can do that, ask them to, and stop there.
3. **Otherwise** run `git fetch`, then `git worktree add ../<repo>-worktrees/<branch> -b <branch> origin/main`, and work in that folder.

Some tools choose the branch name themselves.
If the ticket ID is not in it, rename the branch with `git branch -m <name>` before the first push.

A git hook runs `mise run setup` in a new worktree and after a pull, so no tool needs its own setup script.
It does so only when the code is already in `main` on GitHub.
For a branch with other commits, or with changes that are not committed, run `mise run setup` yourself.

> [!WARNING]
> Setup and checks run code from the branch.
> Read the changes of a person you do not know on GitHub first, before you run or commit anything on their branch.

Files that git ignores are not copied. On macOS the `builds` folders with app files are links to the main checkout. On Windows, run `mise run app:download` when you need them.

After the merge, remove the worktree in the tool that made it, or with `git worktree remove <folder>`.

Devin needs none of this, because every session has its own computer.
The [decision](decisions/worktrees.md) has the reason.

## Temporary files

Agents put every temporary file into `.scratch/`, in the top folder of the worktree they work in.
Not into `/tmp`, the home folder or the repo itself, and also not into another folder that their own rules or skills name, such as `.worktrees/`.
Git ignores `.scratch/`, and it disappears with the worktree.

| Place in `.scratch/` | What goes there |
| --- | --- |
| `handoff.md` | Where the work stands: the goal, what is done, the next step, open questions. Rewrite it before you stop |
| `progress.md` | One dated entry per step or decision. Only add, never change old ones |
| `plans/` | Plans and drafts, also the text of a pull request |
| `evidence/` | Screenshots, videos and logs that show a result |
| `tmp/` | Everything else: downloads, scripts and output that you need once. Empty it when the ticket is done |

- When `handoff.md` exists at the start of a session, read it first.
- A script in `.scratch/tmp/` does not find the packages of an app by their name. Import them by their path, such as `../../apps/galaxy-access/node_modules/@playwright/test/index.mjs`.
- Create a folder when you need it, and give files a name that says what they are.
- What others need goes into a page, the ticket or the pull request, because nobody else sees `.scratch/`.
- A saved sign-in of a browser is a secret. Remove it when you are done.
- App files go into `apps/galaxy-access/builds`, and test reports into `reports/`.

## From AI to code

A [test case](writing-tests.md) is a scenario in Gherkin.
With AI it is quick to finish, but costs a little on every run.
With code it is free to run.

1. An `ai-test` ticket adds the scenario, with tags such as `@android-ai`.
2. The tag says that the code is missing. Nobody creates a ticket for later, because it would wait on the [board](board.md#limits) for months.
3. The agent that finishes an `ai-test` ticket says how many cases still run with AI. From ten on, it offers to suggest which ones should get code. A person can also ask for that at any time.
4. The agent suggests up to five cases with the skill `tickets-new`. A person chooses, and only those get a `coded-test` ticket.
5. That ticket adds the code for the phrases of the case, and changes the tag to `@android`. The text stays the same.

To see all cases that still run with AI:

```sh
git grep -nE -A1 "@(web|android|windows|ios)-ai" -- "*.feature"
```

The AI steps are not built yet.
See [AI first, code later](decisions/ai-specs-first.md) for the reason.
