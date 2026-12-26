# andromeda

## Project overview

This is the home of the end-to-end tests for all products of XSofts, written by people and AI agents together.
The first product is Galaxy Access, a salon app on web, Android and Windows. iOS and iPadOS come later.
The goal is that writing such a test is quick and easy, so prefer what saves the next person time and setup.
The code of the apps is not here. We get an address, an `.apk` and an `.exe`.
The first web test runs on staging with `mise run test:web`. What works so far is in [tools](docs/tools.md).

## Where things are

| Question | Read |
| --- | --- |
| I am new, "onboard me" | [docs/onboarding.md](docs/onboarding.md) |
| How does work go from idea to done? | [docs/workflow.md](docs/workflow.md) |
| How do I read or change a ticket? | [docs/board.md](docs/board.md) |
| Which tools do we use, and which are not set up yet? | [docs/tools.md](docs/tools.md) |
| How is the GitHub repo configured? | [docs/setup/github.md](docs/setup/github.md) |
| Which services are connected, and how do I connect one? | [docs/setup/services.md](docs/setup/services.md) |
| Why was something chosen? | [docs/decisions/](docs/decisions/index.md) |
| Does my change need a review, and how do I ask for it? | [docs/pull-requests.md](docs/pull-requests.md#does-it-need-a-review) |
| How do I write code? | [docs/writing-code.md](docs/writing-code.md) |
| How do I write a test? | [docs/writing-tests.md](docs/writing-tests.md) |
| Why did a test fail, or can you confirm this bug? | The skill [tests-investigate](.agents/skills/tests-investigate/SKILL.md) |
| How do I get, add or choose an `.apk` or `.exe`? | [docs/app-files.md](docs/app-files.md) |
| How do I write a page? | [docs/writing-pages.md](docs/writing-pages.md) |
| How do I add, change or remove a rule? | [docs/writing-rules.md](docs/writing-rules.md) |
| What is Galaxy Access, and what do its words mean? | [apps/galaxy-access](apps/galaxy-access/overview.md) |
| "Support Windows", or another new platform for the tests we have | [tickets-new](.agents/skills/tickets-new/SKILL.md#support-a-new-platform) |
| How do I add another product? | [docs/decisions/one-product-folder.md](docs/decisions/one-product-folder.md#another-product) |

Skills are in `.agents/skills`: `tickets-new`, `tickets-update` and `tickets-claim`, `tests-investigate` for a failed test or a bug, `night-run` to work alone while the person is away, `grill-me` to question a plan, and `humanizer` to give a text [our voice](docs/writing-pages.md#our-voice).
Do not edit `grill-me`, `grilling` and `humanizer`, because they are [copies](docs/tools.md#set-up).
Never edit `.claude/skills`, because `mise run setup` overwrites it.

## Commands

- `mise run setup` prepares the checkout.
- `mise run check` must pass before a pull request.
- `mise run fix` formats the code.

## Rules

- Everything must work on macOS and on native Windows. No WSL, no symlinks in git, no bash-only scripts. Write scripts in TypeScript and run them with `node`.
- Change files in a [worktree](docs/workflow.md#worktrees), not in the main checkout, unless the person asks for something else.
- When docs and code disagree, the code wins. Fix the docs in the same change.
- Never weaken a test or change its expected result to make it pass.
- Do not change tests and agent instructions in the same pull request. Otherwise nobody can tell whether the new instructions work.
- Test only on staging, never on production, and only with the test stores in the [overview of the app](apps/galaxy-access/overview.md#test-environment). Tests create tickets and payments, and can send messages.
- Usernames, passwords, PINs, activation codes, keys and every address of staging are secrets. Never write one readable in a file, a ticket, a pull request or a report. They are [encrypted](docs/decisions/encrypted-secrets.md) in `fnox.toml`. Run a command that needs them with `fnox exec -- <command>`, and never print them.
- The repo is public, and XSofts agreed to that. Store names, business rules and business words are not secret.
- Talk to the person in their language, but write everything in the repo, on GitHub and on the board in English: code, comments, pages, pull requests and tickets. Text of the app stays as the app shows it, such as a Vietnamese button in a test step.
- Put temporary files, also scripts that you need once, into [`.scratch/`](docs/workflow.md#temporary-files) in the top folder of your worktree. Never next to the code, into `/tmp` or another folder. When that folder has a handoff note, read it first.
- When you learn something about an app or this repo that a page does not say, write it on [the page where it belongs](docs/writing-pages.md#what-you-learn-while-working), in the same pull request. Your own memory stays on this computer, and the next agent starts without it.
- Before you open a pull request, read [pull requests](docs/pull-requests.md) for its title and description.
- You run the workflow: branches, pull requests, tickets, reviews and test runs need no permission. [What an agent may do](docs/workflow.md#what-an-agent-may-do) lists the few things that need a yes, such as merging.
- Read [writing code](docs/writing-code.md) before you change code. Keep it simple, and check library docs instead of your memory.

## Changing the setup

You may be asked to swap a tool, move to another board, or look for better tools.

1. Read [docs/tools.md](docs/tools.md) and the matching page in [docs/decisions/](docs/decisions/index.md), if there is one. They say why things are as they are.
2. Make the change work on macOS and Windows.
3. Add or replace the decision file, with the reason.
4. Update [docs/tools.md](docs/tools.md) and every page that names the old tool.

Shared instructions live in this file and in `.agents/skills`, so Codex can replace Claude Code later.
A file for one AI tool only connects that tool to them.
