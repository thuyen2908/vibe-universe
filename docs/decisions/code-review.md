---
title: Two AI tools review our code
type: decision
date: 2026-12-26
---

# Two AI tools review our code

GitHub wants one approval for each pull request, and nobody can approve their own.
With the approval of a tool, a small team does not have to wait for a second person.
The owner of the repo asked for this on 2026-12-26, and for a second tool on the same day, because one free tool is not enough reviews.

## Rules for every tool

The tool can change, and these stay:

| Choice | Why |
| --- | --- |
| The agent that made the change decides [how risky it is](../pull-requests.md#how-risky-is-it), and with that which tools review it | Reviews are scarce or cost money. The owner trusts the agent with this, with clear questions to answer |
| A tool approves only up to **low** risk, and never a change of the files that guard the repo | A riskier change needs the eyes of a person. Otherwise a pull request could loosen the rules and get approved by them |
| Nobody can order an approval of their own pull request with a comment | Agents may use the account of a person |
| New commits remove an approval | Otherwise something could be added after the review |
| No tool merges or changes code | The agent that wrote the change also fixes it, because it knows the ticket |
| The agent closes the thread of a finding that it fixed, and names the commit. A finding that it did not fix stays open | Open threads show what is left to do, and nothing is hidden |
| At most three reviews from each tool: one, one after the fixes, and one more when something is still open | Two AI tools can go on forever, and use up our limits. The owner chose three |
| Each tool reads our own rules: `AGENTS.md`, and our pages about code, tests and writing | They are written only once. Add an extra instruction for the tool only when it misses the same thing twice |

To change a tool, change the first lines of `packages/repo-setup/src/review.ts`, its config, this page, and the lines about it in [tools](../tools.md), [services](../setup/services.md) and [GitHub](../setup/github.md).

## CodeRabbit, for a high risk

It is free for public repos, without a card, and its config is `.coderabbit.yaml`.
A repo with less than 10 stars gets no review by itself, so our agents ask for it.
Its [free limit](https://docs.coderabbit.ai/management/plans) is 1 to 10 reviews an hour, depending on the stars.
We got about one.
A new account also starts with a trial of the paid plan, ours until 2027-01-08.
Look then whether it still answers.

## Kodus, for every pull request

It has no limit, because we pay the AI model with our own key from OpenRouter.
Its config is `kodus-config.yml`.
It approves when it finds no risk and none of its findings is open, and it asks for changes only when a finding is critical.
We are on a trial of the paid plan until about 2027-01-01, and use it to compare models:

| Model | Reviews | After the trial |
| --- | --- | --- |
| Mistral 5 Flash | All changes. When Kodus finds a risk, by the rules in our config, in the deeper "heavy" mode | All of them, but without heavy mode, because risk and heavy mode need the paid plan |
| DeepSeek V4.1 Flash 1214 | Only when Mistral fails | The same |
| Kimi K3.1 Pro and Kimi K3.2 Flash | Only to compare them | None |

The [benchmark of Kodus](https://codereviewbench.com/leaderboard) uses the same tool as we do, with 250 known bugs.
We looked on 2026-12-27:

| Model | Bugs found, normal and heavy | Comments that are right | Cost of a review |
| --- | --- | --- | --- |
| Mistral 5 Flash | 43%, 53% | 71%, 58% | $0.14, $0.31 |
| DeepSeek V4.1 Flash 1214 | 37%, 50% | 66%, 60% | $0.14, $0.32 |
| Kimi K3.1 Pro | 51%, 56% | 75%, 64% | $1.24, $2.31 |

In heavy mode, Mistral finds almost as much as Kimi K3.1 Pro for a seventh of the price.
So the owner chose it for both modes on 2026-12-27, until we have more numbers of our own.
Kimi K3.2 Flash is newer than the benchmark.

**When the trial ends, switch off its approvals** in `kodus-config.yml`.
The free plan knows neither the risk nor the files that guard the repo, so it would approve everything without an open finding.

Kodus judges the risk by itself, and it can differ from what the agent wrote in the pull request.

### Our own numbers

| Pull request | Reviewer, in the order of the reviews | Right | True, but small | Wrong | Time | Cost |
| --- | --- | --- | --- | --- | --- | --- |
| [19](https://github.com/thuyen2908/andromeda/pull/19) | CodeRabbit | 5 | 3 | 1 | 7 minutes | Free |
| 19 | Kimi K3.1 Pro, heavy | 2 | 1 | 4 | 8 minutes | $1.14 |
| 19 | Mistral 5 Flash | 3 | 1 | 0 | 3 minutes | $0.05 |
| [22](https://github.com/thuyen2908/andromeda/pull/22) | Mistral 5 Flash | 1 | 1 | 2 | 6 minutes | Not known |
| 22 | Mistral 5 Flash, heavy | 2 | 3 | 4 | 6.5 minutes | Not known |
| 22 | Kimi K3.2 Flash | 0 | 1 | 5 | 8.5 minutes | Not known |

Kodus also checks our own rules with Mistral, for about $0.06 to $0.10 per review.

**These numbers are not fair to a model that came later.**
Kodus [does not repeat](https://docs.kodus.io/en/how_to_use/code_review/learning/kody_learning) what it already said on the same pull request, whichever model said it.
So Kimi K3.2 Flash could not name the leak of a code that Mistral had found before.

Compare like this from now on, on the next three pull requests with real code:

1. Before the first review, make a branch with the same changes for each other model. Add an empty commit with `[skip ci]`, so that the tests do not run twice, and only then open a draft from it.
2. Choose the model in the panel of Kodus, and ask for the review in the draft with `@kody review --balanced`. The choice counts for every pull request, so open no other one until it is done.
3. Set the model back to Mistral 5 Flash.
4. Try every finding, add a line for each model to the table, and close the drafts.

Then judge again, Kimi K3.2 Flash first.
A model of the trial had three findings on another pull request, all wrong.
So agents try a finding before they fix it.

## Others we looked at

Prices from their own pages on 2026-12-26.
The numbers are from the two tests of the [Martian benchmark](https://codereview.withmartian.com/): real public pull requests of the last month, and 50 bugs that are hard to find.
The first number says how many of the comments were useful, the second how many of the problems the tool found.

| Tool | Price | Real pull requests | Hard bugs | For us |
| --- | --- | --- | --- | --- |
| CodeRabbit | Free for public repos. Paid: $1 per 25 files, up to $5 per review | 73%, 68% | 33%, 60% | Free, and it finds the most in real pull requests |
| [Kodus](https://kodus.io/en/pricing/) | Free, without a limit, when we pay the AI model with our own key, also from OpenRouter. About $0.10 per review with DeepSeek Flash, $0.85 with Claude Sonnet | 76%, 63% | 59%, 39% | More reviews without a limit. Another company holds our key, so that key has a small limit |
| [GitHub Copilot](https://docs.github.com/en/copilot/reference/copilot-billing/models-and-pricing) | $10 a month with $15 of use. About $0.25 for a light review, $1.50 for a normal one | 78%, 62% | 39%, 67% | No waiting, and one switch in GitHub |
| [Qodo](https://www.qodo.ai/pricing/) | $30 a month for about 19 reviews, then about $1.55 each | 75%, 51% | 55%, 62% | Good with hard bugs, but the most expensive of these |
| [PR-Agent](https://github.com/The-PR-Agent/pr-agent) | The program is free, we pay the AI model with our own key | Not tested | Not tested | The key stays in our own GitHub secrets. It sees little more than the change itself, and we would tune it ourselves |
