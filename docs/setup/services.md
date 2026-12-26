---
title: Connecting the services
type: guide
---

# Connecting the services

For the owner of the repo, guided by an AI agent.

First find out what is already connected.
Show the person a list: ready, missing, and not needed yet.
Then go through the missing ones one at a time, in this order.
The person signs up, pays and enters passwords. You explain each click.

| Service | Needed for | How to check | What to do |
| --- | --- | --- | --- |
| GitHub | Rules, checks and security | Compare with [setting up GitHub](github.md) | Follow that page |
| GitHub Actions | Checks on every push | The "Checks" workflow has a green run on `main` | Push. The checks start by themselves |
| Linear | The board | The agent can list a team with the statuses in [board](../board.md) and the labels in [workflow](../workflow.md) | Follow [setting up Linear](linear.md) |
| Linear's GitHub integration | Moving tickets with pull requests | A test pull request moves its ticket | Part of the same page |
| CodeRabbit | Reviews and approvals of pull requests | It answers on a pull request, and the settings of [CodeRabbit](#coderabbit) are right | Install the GitHub app for this repo only, then follow [CodeRabbit](#coderabbit) |
| Kodus | More reviews, without a limit | It answers `@kody review` on a pull request | Install the GitHub app for this repo only, then follow [Kodus](#kodus) |
| Renovate | Library updates | A pull request or issue from Renovate exists | Install the GitHub app for this repo only. Our config is in `renovate.json`, see [the decision](../decisions/library-updates.md) |
| Devin | Doing tickets in the cloud | Devin can be picked as assignee in Linear | Follow [setting up Devin](devin.md). Needs a paid plan |

Come back later for GitHub Pages, keys for secrets, OpenRouter for the tests with AI, and Argos.
The repo cannot use them yet, see [tools](../tools.md).

## CodeRabbit

Its config is in `.coderabbit.yaml`, see [the decision](../decisions/code-review.md).
Three settings are not in that file:

| Where | Setting | Why |
| --- | --- | --- |
| CodeRabbit, **Review**, the repo, **Configuration source** | The default branch, and **Allow configuration changes from trusted PRs** off | A pull request cannot loosen the rules for its own review. The switch only shows up after choosing the branch, and is on at first |
| CodeRabbit, **Review, PR Automations** | None | They could merge or change code |
| Devin, **Settings, Devin, Responding to bots** | Only `coderabbitai[bot]` and `kody-ai[bot]`, the bot of Kodus | Devin sees the findings, and answers no other bot |

An answer does not prove that approvals work. Check these once, and again after a change of the rules on GitHub:

- [ ] GitHub counts an approval of CodeRabbit
- [ ] A new commit removes that approval
- [x] CodeRabbit does not approve a change of the files that guard the repo, also when it has no findings. Seen on 2026-12-26

## Kodus

Its config is `kodus-config.yml`, see [the decision](../decisions/code-review.md#kodus-for-every-pull-request), and its rules in `.kody/rules` point to our pages, so each rule is written once.
These settings are not in the file:

| Where | Setting | Why |
| --- | --- | --- |
| **Repositories** | Only `andromeda` | It needs no other repo |
| **Code review, General**, for this repo | **Prefer kodus-config.yml settings**: on | Otherwise it never reads the file |
| **Code review, Kody Rules, Configuration**, for this repo | **Generate from past reviews**: off | Otherwise Kodus writes rules of its own from old review comments. It cannot be set in the file |
| **Code review, General** and **What Kody writes**, for all repos | **Automated code review** and **Write a summary on every pull request**: off | When Kodus cannot read the file, it must not review every push or replace our descriptions |
| **AI providers** | OpenRouter, with a key of its own that has a limit | Another company holds this key, and it pays every review |
| **AI providers**, each model, **Advanced settings** | **Thinking**: Medium | It starts as "Off", also for models that need it to find bugs |
| **AI providers**, any model, **Advanced settings** | **Pin providers**: `mistral/zdr, moonshotai/mxfp4, moonshotai, fireworks`. **Allow fallbacks**: off | Many hosts offer the same model in different quality. The first three are the makers, and `zdr` means that Mistral does not keep our data. Fireworks runs DeepSeek |
| **Code review, Routing** | Default model: Mistral 5 Flash. Fallback model: DeepSeek V4.1 Flash 1214. Heavy model: Kimi K3.1 Pro | When Mistral fails, the review runs on DeepSeek. The heavy model is only for the trial and the Teams plan |
| **Repositories, PR author filters** | Nobody is excluded | Devin and Renovate are bots, and open pull requests too |

All models share one list under **Pin providers**, although you see it in each model.
So a new model needs its host in that list, or none of its reviews can run.
**Test** does not notice this, because it does not call the model.
Look at the first review instead.

## Who may write in the repo

The repo is public, and Kodus lets everyone who can comment start a review on our money.
So GitHub allows only collaborators to comment, and to open issues and pull requests.
Bots such as CodeRabbit still can.
GitHub allows this for 6 months at most, and it ends on 2027-06-26.
The owner's agent renews it a week earlier, so that there is no day without it.
The 6 months then start again:

```sh
gh api -X PUT "repos/{owner}/{repo}/interaction-limits" -f limit=collaborators_only -f expiry=six_months
```

## When you cannot check something

Ask the person.
Do not guess that it works.
