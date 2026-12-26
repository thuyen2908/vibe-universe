<h1 align="center">
  <img src="docs/assets/logo.webp" alt="Andromeda" width="640">
</h1>

End-to-end tests for every XSofts product, from a salon's first appointment to the last receipt 🔭

These tests use an app the way people do. They book the appointment, take the payment, and check that the receipt is right.

Most teams know such tests as slow to set up and hard to write, so only one brave person touches them.
Here, a new teammate should write their first one on day one.
You describe the case in plain English, and that one text is the test for web, Android and Windows.
An AI agent writes it with you, runs the steps that have no code yet, and can take a ticket all the way to a pull request.

## Products

| Product | What it is | Platforms |
| --- | --- | --- |
| [Galaxy Access](apps/galaxy-access/overview.md) | The front desk and back office of nail and beauty salons | Web, Android and Windows. iOS and iPadOS come later |

Every product gets its own folder, see [how to add one](docs/decisions/one-product-folder.md#another-product).

## What works today 🚧

The repo is new, and its first test runs: on the web, Galaxy Access refuses an appointment on a past date.
It is written in plain English and runs on every pull request that changes a test.
The Android app opens in an emulator, so its first real test is next. Tests that AI runs come after that.
[docs/tools.md](docs/tools.md) shows which tools are set up and which come next.

## Get access 🔑

Anyone can read this repo, but to work on it you need to be on the team.
Write to the owner, [thuyen2908](https://github.com/thuyen2908), and send your GitHub username and your email address.
Use a private chat for that, because everything here is public.

| Tool | What you do with it | What the owner does | What you do |
| --- | --- | --- | --- |
| GitHub | Push branches and open pull requests | Adds you as a **collaborator** | Accept the invitation in your email |
| [Linear](docs/board.md) | Find, claim and write tickets | Invites you to the team Andromeda | Accept it, and [connect your agent](docs/board.md#access) |
| [fnox](docs/onboarding.md#your-key-for-secrets) | Sign in to the test store on staging | Lets your key open our secrets | Create your key, and open a pull request with the public part |
| The list of test cases | Pick the next case to automate | Shares the Google Sheet with you | Open it once with your Google account |

These work without an account of your own:

| Tool | Why you need nothing |
| --- | --- |
| [CodeRabbit and Kodus](docs/pull-requests.md#ask-for-a-review) | Kodus reviews every pull request on GitHub by itself. Your agent asks CodeRabbit when the risk is high |
| [Devin](docs/setup/devin.md) | Our plan is for one person, so the owner starts it for now |
| [OpenRouter](docs/tools.md) | It will pay for the AI in our tests, and its key is one of our secrets |

## New here? 👋

Once you have access, tell your AI agent:

> Read https://github.com/thuyen2908/andromeda/blob/main/docs/onboarding.md and onboard me.

It checks your computer, helps with what is missing, and explains how we work.
When you already have the repo, say "onboard me" in its folder.
To do it by hand, go on with the next part.

## Start

You need a Mac with Apple silicon, or Windows, with Git and mise. [First installs](docs/onboarding.md#first-installs) has the commands.
On Windows, use Git Bash.
WSL is not supported for development.

```sh
git clone https://github.com/thuyen2908/andromeda.git
cd andromeda
mise trust
mise install
mise run setup
```

mise installs every other tool at the right version.

| Command | What it does |
| --- | --- |
| `mise run setup` | Prepares the checkout. Run it again when skills change |
| `mise run test:web` | Runs the web tests on staging. Needs your key for the secrets |
| `mise run check` | Runs everything a pull request must pass |
| `mise run fix` | Formats the code and fixes simple lint problems |

## Work on something

Open the repo in Claude Code and ask.
It reads [AGENTS.md](AGENTS.md) by itself from version 2.1.277, and can explain the project, the workflow and the tools.

To work through a ticket, see [docs/workflow.md](docs/workflow.md).

## Licence

[All rights reserved](LICENSE): you can read the code, but not reuse it.
The products belong to XSofts, and the skills `grill-me`, `grilling` and `humanizer` have their own licences.
