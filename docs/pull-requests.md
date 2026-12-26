---
title: Pull requests
type: guide
---

# Pull requests

Agents write most of our pull requests, and a person reads each one.
Write for that person: they have not seen your work, and little time.

The title and the description become the commit message on `main`, so they stay in the history.
Messages of single commits in the branch do not matter.

## Title

`<area>: <what changed>`, in up to 70 characters.

- **Area** is the part that a reader would search for: the feature of the app, such as `tickets` or `payroll`, or `app files`, `skills`, `docs`, `checks` or `setup`. Renovate uses `dependencies`.
- Start the area and the text after it with a small letter. Names keep their capitals, such as Linear.
- Say what is different now, not what you did.
- No types such as `feat:` or `fix:`, and no ticket ID.

| Good | Not good | Why not |
| --- | --- | --- |
| tickets: test closing a $0.00 ticket on web | test(tickets): add zero ticket spec | The type says nothing new |
| app files: refuse builds for real iPhones | Update inspect.ts | Names a file, not the change |
| docs: explain how to get a key for secrets | AND-12 docs changes | Nobody knows what AND-12 was |

## Description

Fill in every part of `.github/pull_request_template.md`.

- **Short.** The reviewer can read the diff, so do not describe it line by line. Aim for less than 20 lines.
- **Proof, not claims.** A video of the test helps. "Everything works" does not. What each kind of work needs is under [evidence](#evidence).
- **What we learned** names the new facts and their pages, see [what you learn while working](writing-pages.md#what-you-learn-while-working).
- **Honest.** "Not sure about" is the most useful part. Name the file, what could be wrong, and what you did not run.
- **No secrets** in the text, in output that you paste, or in screenshots.

## Evidence

It shows the person that the work is right, without running anything. A list of what you did is no evidence.

| The work | Evidence |
| --- | --- |
| A test of the app | The link to the [report with the videos](decisions/evidence-and-reports.md) of the last run on GitHub, and the clicks to the video: "Choose the test, then Attachments, then Video". And one line about how it [failed on purpose](writing-tests.md#all-tests), because a video of a passing test cannot show that |
| A test that fails because of the app | The same link, and the message of the app from `what-happened.txt` |
| Scripts and setup | The output or the picture that shows it working, such as the page on GitHub |
| Docs and skills | Nothing, when the change speaks for itself. The checks are on GitHub anyway |

- **Do not repeat what GitHub shows**, such as "`mise run check` passes".
- **The test runner makes the evidence.** Do not click through the app again to record it, because that costs a lot of AI usage and proves less than the test.
- **Never commit evidence.** Link to the run that holds it. When you push again, change the link.
- **Never show a username, a password, a PIN or an activation code.** The repo is public. A trace stores what was typed, so never upload one.

## Draft or ready

Open a **draft** as long as one of these is true:

- The work is not finished, or a point under "Done when" in the ticket is open.
- `mise run check` or a check on GitHub fails.
- A question is open, and its answer could change the work. Write it under "Not sure about".

When none is true any more, mark it ready with `gh pr ready <number>`.
When one becomes true again, go back with `gh pr ready <number> --undo`.

A draft tells people that they do not need to read it yet.
Its ticket stays in In Progress, and the review tools skip it.

## For agents

`gh pr create --body` and `--fill` skip the template.
So read the template, write the filled-in text to a file in `.scratch/plans/`, and pass that file:

```sh
gh pr create --title "tickets: test closing a zero ticket on web" --body-file <file>
```

Add `--draft` when it is [not ready](#draft-or-ready).

Before you open it, check that no `<!--` is left, and that the diff holds only what the ticket asks for.
When the work changes after a review, update the description too.

## How risky is it?

Two [AI tools](decisions/code-review.md) review our pull requests:

| Risk | Kodus | CodeRabbit |
| --- | --- | --- |
| Low | Yes, by itself when the pull request is [ready](#draft-or-ready) | No |
| High | Yes, by itself | Yes, when the agent asks |

CodeRabbit reviews only about one pull request per hour, so keep it for changes that need it.
The agent that made the change decides, when the work is finished.

Read the whole diff first, with `git diff origin/main...HEAD`. Judge what is in it, not what you meant to do.
The risk is high when one answer is yes:

| Question | Yes, for example |
| --- | --- |
| Could it reach a real salon, or send something to a real customer? | Another address or store, a new way to clean up data |
| Could it show a secret? | Signing in, logs, reports, screenshots |
| Could a test now pass although the app is wrong? | A new or changed check, a skipped test, a longer wait, another try |
| Does other work depend on code or settings that it changes? | Shared steps, scripts, GitHub Actions, the files that guard the repo |
| Does it change what an agent may do? | A rule in `AGENTS.md` about merging, secrets or stores |
| Are you unsure about one of these? | |

When every answer is no, the risk is low.
A clearer sentence or a new link are such changes.
A small diff can still be a high risk, because one changed line can make a test useless.

Write the decision at the end of the description, with the reason:

- "Risk: low, only the wording of two pages."
- "Risk: high, a shared step changed. It also gets CodeRabbit."

Both tools can approve a low risk, and ask for changes.
That is their opinion: the merge still needs a [yes from a person](#merge).
A person can always ask for both reviews.

## Ask for a review

The agent that opened the pull request does this without asking first:

1. Read your whole change once more, like a reviewer would. Fix what you find, because reviews are too scarce for simple mistakes.
2. When the pull request is [ready](#draft-or-ready), run this in the background for each tool that the [risk](#how-risky-is-it) asks for, and go on with other work:

   ```sh
   mise run review:ask <number> kodus
   mise run review:ask <number> coderabbit
   ```

   It waits for green checks and for a review that is already running, asks if the tool has not seen this version, and shows the findings.
   Kodus can take 20 minutes.
   CodeRabbit can take more than an hour when its limit is used up.

3. Check each finding against the code and the ticket. They are opinions, not orders.
   Read [every part of the answer](#read-the-answer), not only the open threads.
   - **It is right:** fix it. After the push, close it, so that an open one always means there is something left to do. `mise run review:show <number>` lists the threads:

     ```sh
     mise run review:close <number> <commit> <thread> <thread>
     ```

   - **It is wrong:** first read our rule or the code that it names once more, also each place under "Also found in". Then close it with the reason, which the command writes into the thread:

     ```sh
     mise run review:close <number> "The timeout of the test already ends it." <thread>
     ```

     Name these findings when you tell the person that the pull request is ready, so that a wrong "no" does not stay hidden.
4. Push all fixes together, and ask the same tools again. A pull request gets at most **three** reviews from each tool: one, one after the fixes, and one more when something is still open after that.

Never write a comment that orders an approval, such as `@coderabbitai approve`, or that closes everything, such as `@coderabbitai resolve`.

### Read the answer

A tool writes its findings in more than one place. "No thread is open" does not mean that nothing was found.
We merged pull request 13 like that, and missed six findings.
`mise run review:show <number>` prints all of them, except where the table says so.

| CodeRabbit writes | What it holds | What to do |
| --- | --- | --- |
| Threads at lines of the code | Single mistakes | Fix it, or say why not. Close it either way |
| The text of the review, under "Architecture findings" | Problems of the whole design. Often the most important ones | Nobody can close them. Write one comment in the pull request that says for each one what you did, or why not |
| The text of the review, under "Minor comments" | Small mistakes without a thread | The same comment |
| Its first comment in the pull request, which it changes again and again | The summary, "Review limit reached", and why it does not approve | `mise run review:ask` reads the limit. The summary is not a finding |
| The check "CodeRabbit" | Only whether a review ran. "Skipping" is normal until we ask | Nothing |

| Kodus writes | What it holds | What to do |
| --- | --- | --- |
| Threads at lines of the code | All its findings. Many can be wrong, so try each one before you change anything | Fix it, or say why not. Close it either way |
| A comment for each review, "Code Review Started" and later "Completed" | Nothing about the change | Nothing |
| The check "Kody Code Review" | Only whether a review ran. When it failed, the reason is on the website of Kodus | Call the owner when it failed |

A review counts only for the version that it looked at. `review:ask` says when that was an older one.
When we add another tool, it gets its own table here, before anyone relies on it.

### When to call a person

Stop and call the person who gave you the ticket when one of these is true:

- All three reviews of a tool are used, and a finding is still open.
- Every finding is closed, and a tool still asks for changes.
- A finding would change the expected result of a test, a business rule, or something the ticket does not ask for.
- `mise run review:ask` says that there was no answer.

In a chat, tell them there.
Otherwise write one comment on the pull request that mentions them, such as `@name`.
Say what you need from them, which options they have, and which one you would take.
Set the pull request back to [draft](#draft-or-ready) when the work has to wait for the answer.

## Merge

A pull request is ready to merge when all of this is true:

- the checks on GitHub are green
- no thread is open, and it got the reviews for [its risk](#how-risky-is-it)
- a person said that it may be merged. One yes counts for every pull request that it names, or for the whole [night](../.agents/skills/night-run/SKILL.md)

Then the agent merges it, always as one commit, and only the version that was checked:

```sh
gh pr merge <number> --squash --match-head-commit <commit>
```

GitHub asks for an approval first.
When only that is missing, the owner's agent adds `--admin`.
Nobody else can.
`--admin` switches off every other rule too, so look at the checks and the open threads right before, with `gh pr checks <number>` and `mise run review:show <number>`.

**Some pull requests need a person who has seen the change.** A yes for the whole night does not cover them:

- It changes a file that guards the repo: `.github/`, `.devin/`, `.kody/`, `.coderabbit.yaml`, `kodus-config.yml`, `hk.pkl` or `AGENTS.md`.
- The risk is high and CodeRabbit does not approve it, although nothing is open. Then it finds the change too risky.

Show the person what changes, in a few sentences and with the link.
Merge after a yes that names this pull request.

When another pull request starts from this branch, first give that one the base `main`, or GitHub closes it.
Then move on: the ticket goes to Done by itself, and the worktree can go.
