---
title: Tools
type: guide
---

# Tools

Every tool we chose, why, and whether it is set up.
Versions are in `mise.toml` and the `package.json` files.

## Set up

| Tool | Job | Why this one | Where |
| --- | --- | --- | --- |
| mise | Installs tools and runs commands | One tool for both, on Mac and Windows. `mise.lock` pins checksums, refresh it with `mise lock` | `mise.toml` |
| pnpm | Installs packages, none younger than 7 days | Strict, with good protection against bad packages | `pnpm-workspace.yaml` |
| TypeScript | Our scripts, run directly by Node | No build step, and works on Windows | `tsconfig.base.json` |
| Turborepo | Skips work that did not change | Keeps checks fast as packages grow | `turbo.json` |
| oxlint with tsgolint, oxfmt | Lint, also with types, and format | Fast enough to run before every commit | `.oxlintrc.json`, `.oxfmtrc.json` |
| hk | Git hook: checks before a commit. The hook that runs setup is our own, see [worktrees](decisions/worktrees.md) | Same author as mise, and works on Windows | `hk.pkl` |
| knip | Finds unused files, code and packages | Agents leave unused code behind | `mise run check` |
| sherif | Finds messy package settings | No configuration | `mise run check` |
| lychee | Finds broken links between pages | Our knowledge is linked pages | `mise run check` |
| agnix | Checks `AGENTS.md` and the skills | A broken skill fails silently | `mise run check` |
| Vitest | Tests our own scripts | Runs TypeScript as it is | `packages/` |
| Betterleaks | Stops a commit that has a readable password or key in it | Follows Gitleaks, by the same author. See [the decision](decisions/encrypted-secrets.md#nothing-readable-gets-in) | `hk.pkl`, `mise run check` |
| fnox | Keeps secrets encrypted in the repo | One file for people, GitHub and Devin, see [the decision](decisions/encrypted-secrets.md) | `fnox.toml`, `hk.pkl` |
| CodeRabbit | Reviews pull requests with a high risk, and may approve them | Free for public repos. [Others we looked at](decisions/code-review.md#others-we-looked-at) | `.coderabbit.yaml` |
| Kodus | Reviews every pull request once by itself | Has no limit, because we pay the AI model ourselves. See [the decision](decisions/code-review.md#kodus-for-every-pull-request) | `kodus-config.yml`, `.kody/rules` |
| Playwright with playwright-bdd | Runs the test cases, and drives the browser | One text for all platforms, see [the decision](decisions/one-spec-for-all-platforms.md) | `mise run test:web`, `apps/galaxy-access/playwright.config.ts` |
| Allure Report 3 | One report for all tests | Reads the results of every test tool here | `reports/web/report` |
| Maestro, with Java | Coded tests for Android, later iOS. So far it only opens the app | One simple format for both. Installed by the task that needs it, see [the decision](decisions/one-spec-for-all-platforms.md#maestro-starts-once) | `mise run android:open` |
| android-emulator-runner | Android in GitHub Actions | See [the decision](decisions/where-tests-run.md) | `.github/workflows/tests.yml` |
| execa, fflate | Run other programs, and look inside app files | Small, and safe on Windows | `packages/app-files` |
| grill-me, grilling | Skills that question a person until a plan is clear. Used for tickets in Backlog | By [Matt Pocock](https://github.com/mattpocock/skills), MIT. Copied unchanged from commit `688f28b`. To update, copy both folders again | `.agents/skills` |
| humanizer | A skill that makes a text sound like its writer, without changing the facts | By [Siqi Chen](https://github.com/blader/humanizer), MIT. Copied unchanged from version 5.0.2, commit `0c6cec5`. It knows no style of its own, so it uses [our voice](writing-pages.md#our-voice) | `.agents/skills` |
| gh | Opens pull requests, and stores app files in GitHub Releases | GitHub's own tool | `mise.toml` |
| GitHub Actions | Runs the checks on Linux and Windows | Free for public repos. [Why not macOS](decisions/where-tests-run.md#the-checks-skip-macos) | `.github/workflows/checks.yml` |
| Linear | Board | See [the decision](decisions/linear-board.md) | `.mcp.json`, [board](board.md) |
| DeepWiki | Answers questions of agents about public projects on GitHub | Free, and needs no account | `.mcp.json` |
| Claude Code | Local agent | See [the decision](decisions/devin-and-claude-code.md) | `AGENTS.md`, `.mcp.json` |

## Next steps

1. Devin: its signing key, then one small ticket.
2. The report on GitHub Pages, with a start page that lists the runs, see [the design](decisions/evidence-and-reports.md#how-the-report-will-look). Remind the owner of this one.
3. Midscene: the same case with AI, in the same report.
4. Android: the first full test case. The app already opens on a Mac and in the "Tests" workflow.
5. Windows: wait for the new app, find out how it is built, and start it on GitHub.

## Chosen, not set up yet

| Tool | Job | Why |
| --- | --- | --- |
| Devin | Cloud agent | See [the decision](decisions/devin-and-claude-code.md) and [its setup](setup/devin.md) |
| playwright-cli | Gives agents a browser | From the makers of Playwright |
| Midscene, OpenRouter | Does the steps with AI on web, Android, iOS and Windows, and pays for the AI model | See [the decision](decisions/ai-specs-first.md) |
| Playwright or Appium with WinCore | Coded Windows tests | Depends on the app, see [the decision](decisions/windows-tool.md) |
| GitHub Pages | Shows the reports on a web page | See [the design](decisions/evidence-and-reports.md#how-the-report-will-look) |
| axe-core | Accessibility checks | Runs inside the web tests |
| Argos | Screenshot comparison | Free plan, and a page to approve changes |
| Renovate | Opens pull requests for library updates | Also updates mise tools and GitHub actions, see [the decision](decisions/library-updates.md) |
| Safe Chain | Blocks malicious packages in GitHub Actions | Checks each download |

Move a tool to the first table when it has one working example.

## Decided against

See [tools we left out](decisions/tools-we-left-out.md).
