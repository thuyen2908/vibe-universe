---
title: Joining this repo
type: guide
---

# Joining this repo

For a tester or developer who is new here, guided by an AI agent.

## How the agent guides

1. Run every check in the table that you can run, before you ask anything.
2. Show a short list: ready, missing, and not needed yet.
3. Fix the missing ones one at a time, in the order of the table. Say why each is needed, and check it again before the next one.
4. The person creates accounts, signs in, and types passwords. Do not ask for a password or a private key, and do not open a file that holds one.
5. When you cannot check something, ask. Do not guess that it works.

Steps marked "later" cannot be done yet, because the repo does not use the tool so far.
Say so and go on.

## Steps

| Step | How to check | What to do when it is missing |
| --- | --- | --- |
| Computer | A Mac with Apple silicon, or Windows with Git Bash | Other systems are not supported. On Windows, keep the repo out of WSL |
| Git | `git --version` is at least 2.54, and `git config user.name` and `user.email` have a value | See [first installs](#first-installs), and set both with `git config --global user.name "..."` and `user.email`. Also when it is set: show the email and ask if it is the right one, because it is public in every commit |
| Signed commits | `git config commit.gpgsign` says `true`, and `git config user.signingkey` has a value | See [signed commits](#signed-commits). GitHub refuses other commits on `main` |
| mise | `mise --version` is at least the `min_version` in `mise.toml` | See [first installs](#first-installs) |
| The repo and its tools | `mise run check` passes | Follow "Start" in the [README](../README.md#start). This also installs `gh`, for the next step |
| GitHub | `gh repo view --json viewerPermission` says `WRITE`, `MAINTAIN` or `ADMIN` | Run `gh auth login`. `gh auth status` shows which accounts are signed in. Ask which one is for this repo, and let the person run `gh auth switch`. If the permission is still missing, ask the owner of the repo for access |
| Linear | The agent can list the tickets of the team | Ask the owner for an invitation. Then connect the agent, as described in [the board](board.md#access), and set [your own settings](setup/linear.md#your-own-settings) |
| Your key for secrets | `fnox exec -- node --version` prints a version. `fnox provider test age` also passes without a key, so it proves nothing | See [your key](#your-key-for-secrets) |
| Android emulator, only for Android tests | `mise run android:open` prints "The app is open", and ends without an error. When an emulator is already running, ask the person first: the command changes its time zone and settings, and empties the staging app in it. Then `mise run test:android` runs a real test | Install [Android Studio](https://developer.android.com/studio), and create a phone in its Device Manager. The command finds it by itself, and the emulator has no window. The first time, it also downloads Java and Maestro. See [where tests run](decisions/where-tests-run.md) |
| App files, only for Android and Windows tests | `mise run app:list` shows files on this machine | `mise run app:download` |

## First installs

Only Git and mise. mise installs everything else, at the right version.

On a Mac, in the terminal:

```sh
brew install git mise
echo 'eval "$(mise activate zsh)"' >> ~/.zshrc
```

On Windows, first in PowerShell:

```powershell
winget install --id Git.Git -e --source winget
irm https://mise.run/powershell | iex
```

Then in a new Git Bash window, which you use for everything after this:

```sh
echo 'eval "$(mise activate bash)"' >> ~/.bashrc
```

Then open a new terminal, and run `mise doctor` there. It must say `activated: yes`.
An agent asks the person to run it, because it can say `no` in the shell of an agent.
When it says `no` in Git Bash, run `echo '. ~/.bashrc' >> ~/.bash_profile` and open it again.

- **Git is too old:** `brew upgrade git`, or `winget upgrade --id Git.Git -e --source winget`. Our own git hook, and its tests, need 2.54.
- **No Homebrew, or a company manages the computer:** use the installers of [Git](https://git-scm.com) and [mise](https://mise.jdx.dev/installing-mise.html), or ask the IT team.

## Signed commits

When you already sign commits, only check that the newest one has the mark **Verified** on GitHub.
Otherwise use an SSH key, which works the same on a Mac and in Git Bash.
The person runs these in their own terminal, because the first one asks for a passphrase:

```sh
ssh-keygen -t ed25519 -f ~/.ssh/github_signing
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/github_signing.pub
git config --global commit.gpgsign true
cat ~/.ssh/github_signing.pub
```

Then add the last line that it printed on GitHub, under **Settings, SSH and GPG keys, New SSH key**, with the type **Signing Key**.
The email in `git config user.email` must be a verified email of that GitHub account.

An agent cannot type the passphrase. On a Mac, `ssh-add ~/.ssh/github_signing` in your terminal unlocks the key until you restart. Elsewhere, commit yourself when the agent cannot.

## Your key for secrets

Everyone has a pair of keys.
The **public key** locks a secret, and everyone may see it.
The **private key** opens it, and never leaves your computer.

1. **New developer:** creates the pair, in their own terminal and not through the agent. The second command prints the public key:

   ```sh
   mkdir -p ~/.config/fnox
   mise x age -- age-keygen -pq=false -o ~/.config/fnox/age.txt
   ```

   In Git Bash on Windows, the folder is `~/AppData/Local/fnox`.
2. **New developer:** adds the public key with their name to **both** lists in `fnox.toml`, `[providers.age.recipients]` and `[providers.github.recipients]`, and opens a pull request.
3. **Someone who already has access:** checks that the key is really theirs, and locks all secrets again on that branch, now also for the new key: `fnox reencrypt -p age`, then `fnox reencrypt -p github`.
4. **New developer:** pulls, and can open the secrets.

Nobody can do step 3 for themselves, because only someone who can open the secrets can lock them again.

To add or change a secret, run `fnox set <NAME>` in your own terminal. It asks for the value and does not show it.
GitHub cannot open it. Add `-p github` only when a test on GitHub needs it, see [who can open what](decisions/encrypted-secrets.md).

### The private key in 1Password

Then no file on the computer holds it, but 1Password can ask for your fingerprint when a command needs a secret, also before a commit.
Put this into `~/.config/fnox/config.toml`, or `~/AppData/Local/fnox/config.toml` on Windows, with the item that holds your key:

```toml
[providers.op]
type = "1password"

[providers.age]
type = "age"
merge = true
identity = { provider = "op", value = "op://<vault>/<item>/password" }

[providers.github]
type = "age"
merge = true
identity = { provider = "op", value = "op://<vault>/<item>/password" }
```

## After the setup

Explain the way of working in a few sentences, from [the workflow](workflow.md): ticket, claim, worktree, pull request, and a person who decides what is merged.
Then offer a small ticket from Todo as a first one.
When the board is not connected yet, offer to explain [Galaxy Access](../apps/galaxy-access/overview.md) instead.

If a step was wrong or missing, fix this page in the first pull request.

## For the owner

- **Someone joins:** go through the table under [get access](../README.md#get-access-) in the README, from the top.
- **Someone leaves:** remove them from every tool in that table, remove their public key from both lists in `fnox.toml`, and lock all secrets again. Then change the passwords and keys themselves, because the old versions in git still open with the old key.
