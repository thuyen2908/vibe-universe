---
title: Writing tests
type: guide
---

# Writing tests

`mise run test:web` and `mise run test:android` run the tests on staging, and make a report in `reports/web` or `reports/android`.
They need [your key for secrets](onboarding.md#your-key-for-secrets).
Run only one Android test at a time on a computer, because a second one takes the phone away from the first.
Add `--grep "past date"` to run only the cases with these words in their name.
When a case fails, start with `what-happened.txt` in `reports/<platform>/files`. [Evidence](decisions/evidence-and-reports.md#what-a-failed-web-test-leaves) lists the other files and the commands to read them.
Tests with AI and tests on Windows cannot run yet, see [tools](tools.md).
The reasons are in [one Gherkin spec for all platforms](decisions/one-spec-for-all-platforms.md).

## Where files go

All in `apps/galaxy-access`:

| What | Path |
| --- | --- |
| Test cases, one file per feature | `specs/<feature>.feature` |
| Code that all platforms use, such as the test store and preparing data | `shared/` |
| Code for the steps on one platform. On the web in files named `<feature>.steps.ts` | `web/`, `mobile/`, `windows/` |

`<feature>` is a name from the [overview](../apps/galaxy-access/overview.md#features).
When a file gets long, split it: `tickets-refund.feature`.

## A test case

```gherkin
Feature: Tickets

  Background:
    Given a receptionist is signed in
    And technician "Freya" is clocked in

  # no-windows: the reason stands here
  @web @android-ai @no-windows
  Scenario: Close a $0.00 ticket
    Given a new ticket for "Freya"
    When I add the service "Supper combo" to the ticket
    And I pay the ticket
    And I close the ticket
    Then I see the "Home" screen
    And "Freya" has no open ticket
```

## Tags

| Tag | Meaning |
| --- | --- |
| `@web`, `@android`, `@windows`, later `@ios` | Runs there, and our code does the steps |
| `@web-ai`, `@android-ai`, `@windows-ai`, later `@ios-ai` | Runs there, and AI does the `When` and `Then` steps |
| `@no-web`, `@no-android`, `@no-windows`, later `@no-ios` | Cannot work there. A comment above the tags says why |

A scenario runs on at least one platform, and never has two tags for the same one.
When it says nothing about a platform, nobody has checked it there yet. That is fine, but do not guess: use `@no-` only when you know the reason.
Write all tags of a scenario on one line, directly above it, and none above `Feature`. Then a search finds what is [missing for a platform](../.agents/skills/tickets-new/SKILL.md#support-a-new-platform).
To turn an AI test into a coded one, write the code for its phrases and change the tag. Do not change the text.

## Phrases

- **Look for an existing phrase first.** Write a new one only when none fits.
- **Say what the user wants, not where the button is.** "I pay the ticket", not "I click on the "Pay" button at the top right". Then the same text fits a phone and a large screen.
- **Each step makes sense alone.** "I close the ticket", not "I click it", because AI sees one step at a time.
- **No waiting steps.** The code waits.
- **A name of a role or a technician, never a username, password or PIN.**
- **`Then` is something a person can see.** Each one is checked separately.

## When platforms differ

| Difference | What to do |
| --- | --- |
| The way to do it, such as dragging or a long press | One scenario. The code of each platform does it its own way |
| The steps, such as an extra screen on a phone | Two scenarios with the same title and the platform behind it, each with its own tag |
| Only one platform has it | One scenario with one tag, and `@no-` for the others |
| The result | First ask whether that is a bug |

## All tests

- A test asks `testStore()` for its store, and never names one itself. Later each worker gets a store of its own.
- A day such as "today" is the day in the store, see `storeDay()`. It is often another day than on your computer.
- A test creates the data it needs and does not depend on another test. Code cleans up afterwards, also when the test failed, because the test stores are shared.
- **Make a new test fail once on purpose**, for example with another expected text, and look at the pictures of both runs. Does the test click what the case names? One of our tests passed for hours while it clicked the wrong time in the appointment book.
- Check what a user sees, not how the app is built.
- A check of our own setup is not a test case, such as "the app opens". It is a step that real cases start with, so it gets no file in `specs/`.
- Before a test relies on a business rule, check [where the rule comes from](writing-pages.md#business-rules).

## Moving a case from the old repos

Two older repos, `x-test` and `salon-auto`, test Galaxy Access on the web, also in Gherkin.
`salon-auto` started as a copy of `x-test`, and has the most cases, in `e2e/galaxy-web-v3`. It is private, and `fnox get SALON_AUTO_URL` gives its address.

- **Use them to find out** the steps, the expected results, and how to find a button on the page.
- **Do not copy their phrases or code.** Many phrases name buttons and waiting, and some hold a PIN. Write the case new, with the rules on this page.
- **Check each expected result** against the app or a business rule. An old test can be wrong, or skipped for a reason.
