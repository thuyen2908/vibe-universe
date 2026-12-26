---
title: One Gherkin spec for all platforms
type: decision
date: 2026-12-25
---

# One Gherkin spec for all platforms

A test case is written once, as a scenario in Gherkin: Given, When, Then.
Tags say on which platforms it runs, and whether code or AI does the steps there.

```mermaid
flowchart TD
  S["specs/tickets.feature"] --> R["One runner: Playwright with playwright-bdd"]
  R -->|"@web"| W["Code in web/ drives a browser"]
  R -->|"@android"| A["Code in mobile/ starts Maestro"]
  R -->|"@windows-ai"| M["Midscene reads the step and does it on the screen"]
  W --> P["One report"]
  A --> P
  M --> P
```

## Why

- **One text for every platform.** Only the code behind a step is different.
- **AI and code do not compete.** Both read the same scenario. A case starts with AI, and becomes code when we change its tag. The text stays the same.
- **One runner.** Playwright's test runner opens a browser only when a step asks for one, so it can also start Maestro or Midscene. That gives one configuration and one report.
- **Preparing data is shared.** Many cases need the [Galaxy Portal](../../apps/galaxy-access/overview.md#galaxy-portal) first, which is a website. Android and Windows cases can use the same code for it.
- **The old web tests are already Gherkin**, and use the same add-on.

## Who does what

Playwright is the **runner**: it reads the files, chooses the scenarios, starts them, tries again after a failure, and writes the report.
For each platform another tool is the **hands**, which tap and look.

| Could be the runner | Why not |
| --- | --- |
| Maestro | Does not run Windows apps, and its web part is still being built. It reads only its own YAML, no Gherkin |
| WebdriverIO | The best other choice: one runner for web, Android and iOS, and it reads Gherkin. But phones and Windows go through Appium, which needs more setup, and it is used far less than Playwright |
| Cypress | Browsers only |
| Cucumber | Reads Gherkin very well, but drives nothing itself, and has no traces |

Look at WebdriverIO again if Windows needs Appium and the two do not work well together.

## Maestro starts once

Starting Maestro for every step is slow, so one Maestro keeps running for the whole test run.
`maestro mcp` does that: our code starts it once, and sends it each step as a small piece of YAML.

We measured 5 steps in the settings app of the Android emulator, once each, on an M1 with 16 GB and Maestro 2.14.0:

| Way | Time |
| --- | --- |
| Start Maestro for every step | 98 seconds |
| All steps in one file, one start | 25 seconds |
| One Maestro that keeps running | 19 seconds |

A step with a wrong expectation failed as it should.
All steps in one file is also quick, but then the report cannot show each step as it happens, and a `Given` in code cannot run in between.

`maestro mcp` is made for AI agents, so its commands may change with a new version.
Pin the version of Maestro, and keep the code that talks to it in one file.

## What it costs

Gherkin adds a layer: every phrase needs code on each platform where code runs it.
The old suite has 976 different phrases, but 100 of them make up 76 % of its 11,574 steps.
So few phrases, used again and again, are what makes this work. See [phrases](../writing-tests.md#phrases).

## What we tried

On 2026-12-25, with playwright-bdd 10.0.0 and Playwright 1.66.1, on a Mac:

| Tried | Result |
| --- | --- |
| One file, three platforms, one run | Works. Each platform took only the scenarios with its tag |
| `Background`, and a table with `Examples` | Works, also for the AI steps |
| A phrase without code | The run stops and names the phrase |
| A wrong expected result in the browser | Fails |

Android and AI were stand-ins that only printed the step.

On 2026-12-27 the first case ran on Android with a real Maestro, and its text did not change.
Maestro starts in 2 seconds, and a step takes 0.1 to 2.4 seconds. The activation before it takes about a minute.
Midscene and Windows are not tried yet.

Midscene can also read Gherkin by itself, but without `Background` and `Examples`, and it calls that feature a beta.
So our runner reads the file, and gives Midscene one step at a time.
