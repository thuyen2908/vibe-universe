---
title: Evidence stays out of git
type: decision
date: 2026-12-23
---

# Evidence stays out of git

- Each run gets its own Allure report, with both kinds of test in it.
- In the cloud, reports will go to GitHub Pages. Until then, the report and the evidence are files of the run in GitHub Actions, for 7 days.
  Run the tests again to get new ones.
- Locally, everything goes into `reports/`, which git ignores.

Evidence in git would make the repo huge, and Linear [limits the size of files](../board.md#limits).
Reports are public, because the repo is. So tests use only test stores with made-up customers, and a report never shows a password or a PIN.

## See what a test does

Every test leaves a video, also when it passes, so a person can check the work of an agent without running anything.

1. Open the link in the comment "Open the report with the videos" of the pull request.
   GitHub changes this comment after every run of the pull request that made a report, and names the commit.
   A run that somebody started by hand has the link only at the top of its own page.
   You have to be signed in to GitHub.
2. Choose a platform and a case.
   "Overview" has the steps, and "Attachments" has the video and the pictures.

| Platform | The video shows |
| --- | --- |
| Web | The step of the test case at the bottom, and the mouse where it clicks. It starts after the sign-in, with a few seconds of loading |
| Android | The app from its home page on, after the activation. It plays at half speed, names the step at the top, and marks every tap with a red circle |

A video shows what a test does, but not that it can fail.
So the pull request also says how the test failed on purpose.

## What a failed web test leaves

| File in `reports/web/files/<case>` | What it shows | On GitHub too? |
| --- | --- | --- |
| `what-happened.txt` | The steps, and between them the messages of the app and the errors of the server and the browser. No addresses and no logins | Yes, and on the page of the run |
| `video.webm` | Everything after the sign-in | Yes |
| `test-failed-1.png` | The screen at the end | Yes |
| `error-context.md` | The text of the page at the end, for agents | Yes |
| `trace.zip` | Every click, server call and message of the browser | **Never**. It holds the login |

- **Start with the notes.** A message of the app is gone after about 6 seconds, but a check waits 30. So the screenshot often misses it.
- **When the sign-in fails**, the folder is `sign-in`, and its screenshot covers the fields. There is no video.
- **Only one run before is kept**, in `reports/web-before`. To run a failed case more than once, first copy its folder to another place in `reports/`.
- **On GitHub**, a run uploads the files only after a search found none of our secrets in them. The search cannot read pictures, so nothing may film or photograph a login.

## What a failed Android test leaves

| File in `reports/android/files/<case>` | What it shows | On GitHub too? |
| --- | --- | --- |
| `what-happened.txt` | The steps, with the time of each one, and the error | Yes, and on the page of the run |
| `video.mp4` | The app from its home page on | Yes |
| `test-finished.png` | The screen at the end | Yes |

When the app could not be activated, there is only the message of the app, because a picture would show the activation code.

## Commands

| Command | What it does |
| --- | --- |
| `mise run report` | Joins the newest results of all platforms in `reports/` to one report, `reports/report` |
| `mise run evidence:download 14` | Gets the files of the last failed run of pull request 14 into `reports/github`. It also takes the number of a run |
| `mise run evidence:trace` | Reads the newest trace as text, for agents. Add `console` or `requests --failed` for more |
| `mise run evidence:show` | Opens the newest trace in a window. Needs Chrome or Edge on the computer |
| `mise run evidence:clean` | Shows how much space all evidence takes, in all worktrees, and moves it to the trash after a yes. The space is free when you empty the trash |

The skill [tests-investigate](../../.agents/skills/tests-investigate/SKILL.md) says how to get from these files to the reason.

Everything is in the one folder `reports/`, whichever tool made it. Tools suggest a folder each, such as `test-results`, `playwright-report` or `allure-results`, and then git, uploads and cleaning up need to know all of them.

## How the report will look

One run on GitHub makes one report for all platforms together. The last job of "Tests" joins the results, and the report is a file of the run, called `galaxy-access.html`.
GitHub Pages is not built yet.
Allure calls a platform an [environment](https://allurereport.org/docs/environments), and `apps/galaxy-access/allurerc.mjs` names them.
A case with the same name on three platforms shows up as one case with three results.

```mermaid
flowchart LR
  W["Web tests, Linux"] --> J["Last job: joins the results"]
  A["Android tests, Linux"] --> J
  X["Windows tests, Windows"] --> J
  J --> P["GitHub Pages"]
```

| Address on GitHub Pages | What it shows |
| --- | --- |
| `/` | The list of runs, newest first, with the result of each platform |
| `/runs/<number>/` | The report of one run |

- When one platform fails or cannot start, the report still appears with the others, and says what is missing.
- A second product gets its own list, such as `/<app>/`.
- A site on GitHub Pages has a size limit, so old runs are removed.
