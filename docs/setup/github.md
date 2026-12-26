---
title: Setting up GitHub
type: guide
---

# Setting up GitHub

The settings of the GitHub repo, and why.
They are not part of the code, and were not copied from the repo that this one started from.
Everything on this page was set on 2026-12-25, except Pages.

1. **Agent:** open each settings page with the person in a browser, and compare it with the tables here.
2. **Agent:** show what differs, and change it after a yes. When there is no browser that you can use, name the click and let the person do it.
3. **Agent:** reload each page and check that the change was saved. GitHub may ask the person to confirm access, and the page then loses what was filled in.
4. **Both:** when you change a setting later, change this page and the files in `.github/rulesets/` too.

## Before the first push

All under **Settings** of the repo.

| Page | Setting | Why |
| --- | --- | --- |
| The gear next to **About**, on the start page of the repo | A description of one sentence, and topics | People can see and search what the repo is. Ask the person for the text. GitHub shows this only after the first push |
| General | Default branch: `main` | The rules below protect the default branch |
| General | Wikis and Projects: off | The docs are in the repo, and the board is in Linear |
| General | Template repository: off | Nobody should start a new project from this one |
| General | Pull request permissions: collaborators only | A stranger's branch is the main way for unknown code to reach your computer. Open it when you want help from outside. Public repos only |
| General | Issues: on | Renovate uses one for its overview |
| General | Allow squash merging only, with "Pull request title and description" | One commit per pull request, with a useful message |
| General | Automatically delete head branches: on | No old branches |
| General | Always suggest updating pull request branches: on | Shows when a branch is behind |
| Actions | Allow the owner's actions, actions by GitHub, and `jdx/mise-action@*, reactivecircus/android-emulator-runner@*` | An unknown action cannot run |
| Actions | Require a full-length commit SHA: on | A changed tag cannot bring in bad code |
| Actions | Workflow permissions: read only | A workflow asks for more when it needs it |
| Actions | Approval for all external contributors | Strangers cannot use our machines without a yes. Public repos only |
| Advanced Security | Private vulnerability reporting, dependency graph, Dependabot alerts, malware alerts, secret scanning and push protection: on | Free for public repos |
| Advanced Security | Dependabot security updates: off | Renovate opens these pull requests |

Leave **release immutability** off, because `mise run app:upload` adds files to an existing release.

When a workflow needs a new action, add it to the list on the Actions page and to this page.

## Protect the main branch

| File in `.github/rulesets/` | Rules | Who can bypass it |
| --- | --- | --- |
| `main-history.json` | Nobody deletes or overwrites `main`, and every commit is signed | Nobody |
| `main.json` | Changes come through a pull request with one approval, which new commits remove, only squash merges, and the two checks must pass | Admins of the repo |

**Signed commits** prove who made a commit.
The rule also looks at the branch of a pull request: one commit without a signature can block the merge.
So everyone sets up [signing](../onboarding.md#signed-commits) before their first commit, and [Devin](devin.md) needs its own key.

A pull request needs one approval from someone else, because GitHub does not let people approve their own.
[CodeRabbit](../decisions/code-review.md) can give it.
The owner can merge without one, through the bypass.

The admins' bypass lets the owner push straight to `main` while the setup still changes a lot.
It includes the checks: GitHub runs them only after a push, so requiring them would block every direct push.
An agent that uses the owner's account can bypass `main.json` too, but not `main-history.json`.
The owner wants to keep it. Without it, a second person would have to approve every pull request of the owner that CodeRabbit does not approve.

Go to **Settings, Rules, Rulesets, New ruleset, Import a ruleset**, and import both files.
When you removed the bypass, push the first commit before you import `main.json`. It would block that push.
To check the result, look at **Settings, Rules, Rulesets**: both are active, and only `main` has a bypass.

## After the first push

- **Advanced Security, CodeQL analysis:** choose **Set up, Default**, and keep the suggested values. GitHub then scans the code on every push to `main`, on pull requests and once a week. It needs code to look at.
- **Pages:** not needed until reports exist.
