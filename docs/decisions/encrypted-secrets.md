---
title: Secrets are encrypted in the repo
type: decision
date: 2026-12-23
---

# Secrets are encrypted in the repo

fnox keeps every secret in one committed file, encrypted.
Each developer, GitHub Actions and Devin has its own private key.
One change in git then reaches all of them.

`fnox.toml` has two lists of keys:

| List | Who can open the value | For |
| --- | --- | --- |
| `age`, used when nothing else is said | People and Devin | Everything that a test on GitHub does not need, such as the key for the AI model |
| `github` | People, Devin and GitHub Actions | Only the values that a test on GitHub needs: the login of the web app, and the admin login of the portal |

A pull request can change a test, and the packages it uses, before anyone has looked at it. Then it runs on GitHub with the key of GitHub.
So a command takes only its own values, with `fnox exec --only <NAME>`, and that key opens nothing that no test there needs.

The admin login of the portal can change every store on staging, and an Android test needs it for an activation code.
The owner decided on 2026-12-27 that GitHub may have it: only people with access to this repo can start a run with secrets, tools review every pull request, new packages wait seven days, and staging has no real customers.
A portal account for only our test store would be safer.
Use one when it can open the POS profiles, see [the portal](../../apps/galaxy-access/overview.md#galaxy-portal).

Test usernames, the PINs of technicians, and every address of staging count as secrets too.
With a public address, a stranger could flood staging with requests.
Store names, business rules and business words do not.

Two places still show some of them, and the owner accepted that on 2026-12-26: the history of this repo has the address of the portal, and anyone can look inside an `.apk` in our releases.

A run can show one too, and everybody can see the runs of a public repo. So the jobs in `tests.yml` do three things:

- `fnox ci-redact` hides our values in the log. It skips those that GitHub cannot open, and no test there has them.
- `fnox scan --values` searches the report and the evidence before the upload.
- The tests write no trace there, and make no video or uncovered picture of the sign-in, see [what a failed test leaves](evidence-and-reports.md#what-a-failed-web-test-leaves).

An activation code changes with every run, so no search can know it.
The code that activates the app hides it in the log, and nothing takes a picture before the activation is done.

The history of a public repo cannot be taken back.
When a private key leaks, change the real passwords and keys, not only the encryption.

## Nothing readable gets in

| Check | Finds | When |
| --- | --- | --- |
| Betterleaks | Keys, tokens, and most lines that look like a password | Before each commit, and in `mise run check` |
| `fnox scan --values --staged` | The real values of our secrets, also usernames | Before each commit, for everyone who has a key |
| GitHub push protection | Keys and tokens of known services | On each push, see [setting up GitHub](../setup/github.md) |

> [!WARNING]
> None of them finds a PIN of 4 digits. Betterleaks missed it in our test, and fnox skips values under 8 characters.
> Write `<PIN: Freya>` instead of the number, and look for it in reviews.

When a line is a false alarm, change the example so that it does not look real.
Betterleaks took over from Gitleaks, which gets only security fixes now.
