---
name: tickets-claim
description: Takes one or more tickets from the project board and does the work, up to an open pull request. Use when someone asks to claim, start, implement, do or work on a ticket, or when a ticket is assigned to you.
---

# Claim tickets

Read [docs/board.md](../../../docs/board.md) for how to reach the board, and [docs/workflow.md](../../../docs/workflow.md) for the rules.
Do several tickets one after another, each with its own worktree, branch and pull request.

## A ticket in Backlog

It is not ready, so do not build it yet.
Assign nobody and start no worktree.
Compare it with "ready" in [the board](../../../docs/board.md#statuses):

- **Something is unclear or too big.** Say what, and offer to clear it up now, by following [grilling](../grilling/SKILL.md) with the person. Then write the answers into the ticket, remove the open questions, and split it when it is too big.
- **Only the decision is missing.** Say that it looks ready, and offer to move it to Todo.

Move it to Todo after the person agrees, then ask whether to start now.
If no person is there to answer, such as when Devin was assigned, write the questions in the ticket, remove your own assignment, and stop.

When a ticket in Todo turns out to be unclear, tell the person and offer the same.

## For each ticket in Todo

1. **Check that it is free.** Stop and ask when someone else is assigned, a pull request is open, it is already Done, it is blocked by a ticket that is not Done, or it does not meet "ready". For a blocked one, name the ticket that has to come first and offer that one.
2. **Start a worktree** with a new branch from the newest `main`, following [worktrees](../../../docs/workflow.md#worktrees). Put the ticket ID in the branch name.
3. **Take it.** Assign it to the person you work for, or to yourself if you are Devin. Move it to In Progress.
4. **Do the work of its label**, as described below.
5. **Update the pages your work touched**, following [docs/writing-pages.md](../../../docs/writing-pages.md). Then go back over the work and the conversation, and write down [what you learned](../../../docs/writing-pages.md#what-you-learn-while-working).
6. **Run `mise run check`** and the tests you touched. Fix what fails. Never weaken a test.
7. **Compare with the ticket.** Read it again, and check each point under "Done when" against the work. Tick only what you checked yourself, on the board. An open point means that the work is not ready.
8. **Open a pull request**, with the title and description from [pull requests](../../../docs/pull-requests.md). If it is [not ready](../../../docs/pull-requests.md#draft-or-ready), open a draft and leave the ticket in In Progress. Move the ticket to In Review when the pull request is ready.
9. **Decide [how risky it is](../../../docs/pull-requests.md#how-risky-is-it)**, and write the reason in the pull request. When it is ready, get the reviews for that risk and deal with the answers, following [these steps](../../../docs/pull-requests.md#ask-for-a-review). They also say when to call a person.

Merge only when a person said so, following [merge](../../../docs/pull-requests.md#merge).

## Work by label

### ai-test

Write the test case as a scenario with an AI tag, following [docs/writing-tests.md](../../../docs/writing-tests.md), and run it once on each platform it names.
A ticket with a list of existing cases is for a [new platform](../tickets-new/SKILL.md#support-a-new-platform). Run each case there once, and change only its tags, as the ticket says.
Do not create a `coded-test` ticket for later. The tag already says that the code is missing.
Instead, count the cases that still run with AI, with the command in [From AI to code](../../../docs/workflow.md#from-ai-to-code), and name the number in your last message.
From ten on, offer to suggest which ones should get code, by following "Suggest AI tests to convert" in [tickets-new](../tickets-new/SKILL.md).

### coded-test

Write the test as code, following [docs/writing-tests.md](../../../docs/writing-tests.md).
If AI runs the case already, keep every step and expected result, write the code for its phrases, and change the tag in the same pull request.
Run the new test three times to be sure that it is stable, and [make it fail once on purpose](../../../docs/writing-tests.md#all-tests).

### repo

Follow "Changing the setup" in `AGENTS.md` when the ticket changes a tool or a rule.

## Not built yet

[docs/tools.md](../../../docs/tools.md) lists the tools that are not set up.
If a ticket needs one, stop before you claim it, say what is missing, and suggest a `repo` ticket for it. Do not build it on the side.
