---
name: tickets-new
description: Creates one or more tickets on the project board from a request or a discussion. Use when someone asks to create, add or write a ticket, or to turn an idea or a conversation into tickets, or asks which AI tests should be converted to coded tests, or wants the existing tests to support a new platform, such as "support Windows".
---

# Create tickets

A ticket here is work on our board. The app also has tickets, which are the bills of customers. When a request could mean either, ask.

1. Read [docs/board.md](../../../docs/board.md) for how to reach the board, and [docs/workflow.md](../../../docs/workflow.md) for the labels.
2. Search the board for a ticket that already covers the request. If there is one, say so and offer to update it.
3. Split the request into tickets that each fit in one pull request, and that each deliver something a person can see or check. One test case with its page is such a ticket, and never several cases in one ticket, except for a [new platform](#support-a-new-platform). "All the pages first" and "part 1 of 3" are not. The first ticket for something new runs from start to end with one real case, and we keep it and build on it.
4. If one short question would make a ticket ready, ask it. Ask only what changes the ticket.
5. For more than one ticket, first show the list: title, status, what it delivers, and which ticket it has to wait for. Create them after a yes. For more than ten, first count the tickets on the board and follow its [limits](../../../docs/board.md#limits).
6. Create the tickets with exactly one label each. When one has to wait for another, create the other one first, and set "blocked by" on the board. A new test gets `ai-test`, unless the person asks for code. Use Todo when the ticket is ready, as described in [the board](../../../docs/board.md#statuses). Otherwise use Backlog: it is only an idea, still unclear, or too big to split without decisions. When still in doubt, use Backlog.
7. Reply with a link to each ticket and its status. When a person wants Devin to do it, name the [agent](../../../docs/workflow.md#which-agent-in-devin) that fits. For one in Backlog, say what is missing, and that claiming it starts the talk to clear it up.

## Suggest AI tests to convert

An AI test costs money on every run, and a coded test does not. So over time, AI tests should get code.

1. List the cases that still run with AI, with the command in [From AI to code](../../../docs/workflow.md#from-ai-to-code).
2. Leave out the cases that already have an open `coded-test` ticket.
3. Suggest up to five, the best ones first. One reason each, in one sentence:
   - It checks money or something that a salon needs every day.
   - It runs often, so AI costs the most there.
   - Most of its phrases already have code on that platform, so little is missing.
   - The AI gave different results for the same app version.
4. Say when a case should wait, such as a screen that the developers are changing.
5. Create `coded-test` tickets only for the ones that the person chooses, following the steps above.

## Support a new platform

For "support Windows", "run our tests on iOS too" and the like.
The text of a case is the same on every platform, so most cases only need a tag. The work is to find the ones that need more.

1. **Is the platform connected?** It is when [tools](../../../docs/tools.md) lists its tool as set up, and one case runs there. If not, suggest only one `repo` ticket: connect it, with the simplest existing case as proof. Stop here. Groups planned before that are guesses.
2. **List the cases that say nothing about it.** This shows the tags and the name of every case. Leave out those with `@<platform>`, `@<platform>-ai` or `@no-<platform>`:

   ```sh
   git grep -nE -A1 "^ *@" -- "*.feature"
   ```

   Say how many there are, per feature.
3. **Read them, and sort out what cannot work there**, such as a feature that the app does not have on this platform. A business page or the person must say so, not your feeling. Those get `@no-<platform>` with the reason, in the first ticket.
4. **Try about five with AI**, simple ones from different features. AI costs money, so first say which ones and ask. What breaks in all of them, such as the sign-in, gets its own ticket that comes before the groups.
5. **Suggest groups**, one ticket per feature, up to ten cases each. Put the features first that a salon needs every day. They go to Backlog, because the person chooses which group comes first. Then go on with step 5 of [Create tickets](#create-tickets): show the list, and create the tickets after a yes.

Each ticket of a group has the label `ai-test`, the names of its cases, and this under "Done when":

- Every case in the list says something about the platform:

  | What happened | What to do |
  | --- | --- |
  | It works | Add `@<platform>-ai` |
  | A step does not fit | Follow [when platforms differ](../../../docs/writing-tests.md#when-platforms-differ). A second scenario is the last way out |
  | The feature is missing there | `@no-<platform>`, with the reason |
  | The result is wrong | Ask the person if it is a bug. Never change the expected result |

- The pull request names the cases in each row.

## What a ticket says

- **Title:** the area and the result, such as "tickets: close a $0.00 ticket". It starts with a small letter, like the [title of a pull request](../../../docs/pull-requests.md#title).
- **Why:** one or two sentences.
- **Done when:** a short list that someone can check.
- **Open questions**, only in Backlog: what a person still has to decide.
- **A case from a list:** open the source and copy the case into the ticket. A link or a number alone is not enough, because Devin cannot open these. The owner's list is a Google Sheet, `fnox get TEST_CASES_SHEET_URL` gives its address, and the person needs access to it. The [older repos](../../../docs/writing-tests.md#moving-a-case-from-the-old-repos) hold more.
- **Test case**, for `ai-test` and `coded-test`: the feature, the platforms, as many as the case makes sense on, the role of the user, the steps and the expected results.

Describe the result, not the files or the code, because those change before someone starts.
Only the name of the scenario that gets code is fine.
Never put a username, a password, a PIN or a key in a ticket. Name the role instead.
