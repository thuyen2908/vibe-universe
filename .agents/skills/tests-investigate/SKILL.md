---
name: tests-investigate
description: Finds out why a test of an app failed, and writes a bug report with evidence and short steps. Use when someone asks why a test or a run on GitHub failed, wants evidence or steps to reproduce, asks whether a test is flaky, or reports a bug of an app that has to be confirmed. Also when someone only wants to see, download, open or clean up evidence, traces, videos or reports.
---

# Investigate a failed test

The result is one answer: is it the app, the test, or staging, with proof that a person can look at.
Do not change a test or the app's data before that answer.

## Only a small wish?

Run the command for the person, and do not explain it. They never have to type one.

| They say | You do |
| --- | --- |
| "Show me the video", "open the report" | Find the newest file in `reports/`, or download it first, and open it. When you can show files in the chat, show it there |
| "Open the trace" | `mise run evidence:show` opens a window on their screen |
| "What does the trace say about ...?" | `mise run evidence:trace`, then the part they ask for, and `mise run evidence:trace close` at the end. Answer in your own words |
| "Clean up the evidence", "free some space" | `mise run evidence:clean` lists the folders with their size, and stops without a person. Show the list, ask for a yes, then run it with `--yes`. Say that the space is free only when they empty the trash |

## 1. Get the evidence

| Where it failed | What to do |
| --- | --- |
| A pull request or a run on GitHub | `mise run evidence:download <number>`. Without a number, it takes the last failed run of this branch |
| On this computer | It is in `reports/web` or `reports/android`. The run before is in `reports/web-before` or `reports/android-before` |
| Nowhere yet, a person reports a bug | Go to step 3, and use their steps. Ask only for what you cannot find out: where, which role, what they expected, how often |

[What a failed web test leaves](../../../docs/decisions/evidence-and-reports.md#what-a-failed-web-test-leaves) explains the files, and so does the part about [Android](../../../docs/decisions/evidence-and-reports.md#what-a-failed-android-test-leaves).

## 2. Read it, in this order

1. `what-happened.txt`: the steps, and what the app said in between. Often this is the answer.
2. The screenshot, and `video.webm`, on Android `video.mp4`, for what came before it. To look at one moment, cut a picture out. With ffmpeg: `ffmpeg -ss 12 -i <video> -frames:v 1 .scratch/moment.png`.
3. `error-context.md`: the text of the page at the end. Only on the web.
4. The page of the feature, for [probable bugs](../../../apps/galaxy-access/features/appointments.md#probably-bugs) that we already know, and the board for a ticket about it.
5. The code of the step that failed, and what changed in it: `git log -5 -- <file>`.

## 3. Make it happen again

Copy the evidence of a run on this computer first, because only one run before is kept.

1. Run only what failed, up to three times. More often only after asking:
   - **Web:** `mise run test:web --grep "<words of its name>"`. Every run signs in to staging.
   - **Android:** `mise run test:android --grep "<words of its name>"`. When an emulator is already running, ask first, because the command empties the staging app in it. It also takes over the POS profile `POS-3`, and signs out the computer that used it before. So ask too when somebody else may run Android tests now. The machine of GitHub is slower, so a failure there may not happen here. Then say so, and look at its video, or at its log with `gh run view <run> --log-failed`.
2. When a web test fails here, read the trace: `mise run evidence:trace`. It shows every click, server call and message of the browser. A person can open the same in a window with `mise run evidence:show`.
3. For a bug without a test, write a temporary case with the steps, and do not commit it.
4. When it happens each time, leave out one step at a time, and stop when every step that is left is needed.

A trace holds a login. It never leaves this computer, and its output never goes into a ticket, a pull request or a chat.
When the app says "Access denied" or refuses the sign-in, stop and tell the person.

## 4. Decide

| What you saw | It is | What to do |
| --- | --- | --- |
| The app does something else than a rule or the case says, and a person clicking the same would see it too | The app | Write the bug report below. The test stays as it is and fails |
| The app is right, but the test clicked too early, clicked something else, or looks for an old text | The test | Say what is wrong and offer to fix it. Never change the expected result to make it pass |
| The server gave errors, or nothing loaded, also in other cases | Staging | Say since when, and run it again later |
| It fails only sometimes | Not known yet | Say how often, such as "1 of 4", and what differs between the runs. "Flaky" is not a reason. Never add a retry to hide it |

When two rows fit, say so, and which one you think it is.

## 5. Tell the person

Start with the answer in one sentence, and how sure you are. Then this report, also for the developers of the app, who do not know our repo:

```md
**<What is wrong, in one sentence>**

- Where: Galaxy Access on the web, staging, store PINK TESTING NATIVE, as the merchant
- Happens: 3 of 3 times, first seen 2026-12-26

Steps:
1. ...

Expected: ...
Instead: ...

Evidence: the video at 0:12, and the text of the message
Not checked: ...
```

- Name the moment in the video or picture, so that nobody has to search.
- No address, username, password, PIN or activation code. Look at every picture before you share it.
- Ask before you create a ticket or write to anyone. Then follow [tickets-new](../tickets-new/SKILL.md).
- Write a probable bug on the page of its feature, see [the example](../../../apps/galaxy-access/features/appointments.md#probably-bugs).
