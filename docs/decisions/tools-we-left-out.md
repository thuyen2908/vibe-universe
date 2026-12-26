---
title: Tools we left out
type: decision
date: 2026-12-23
---

# Tools we left out

Read this before suggesting one of them again.

| Tool | Reason |
| --- | --- |
| OpenSpec | Describes how your own app should behave. The developers of Galaxy Access do that elsewhere |
| Jev, to pick an AI model per ticket | The assignee already decides. Jev could still make AI tests faster, because Midscene supports it as an experiment. Try that when the first AI test works |
| Context7 | Each person needs an account and a key, with 1,000 free calls a month. DeepWiki needs neither |
| Skills called "walking skeleton" | We use the idea in the skill `tickets-new`: start with one real case from start to end, and keep it. The skills themselves bring their own plans and rules, next to our board |
| Skills for better code, such as ponytail, superpowers or Karpathy's rules | Our own rules are in [writing code](../writing-code.md), and every agent reads them without being asked. In a [test with 76 sessions](https://www.implicator.ai/coding-agent-skills-tested-codex-claude-code/), one plain sentence did as well as each of five popular skills. The good ideas of ponytail are in our page |
| Hooks of the AI tools, to remind agents of a rule | Claude Code, Codex and Copilot all have them, but each reads another file, and [Codex skips a new hook](https://developers.openai.com/codex/hooks) until every person has approved it. A clear instruction in `AGENTS.md` works for all of them. The owner also did not want a check on GitHub for it |
| agent-browser, by Vercel, and its skill dogfood | agent-browser drives a browser with short commands. We chose Playwright, which also drives a browser and records videos. With dogfood, an agent explores an app and reports bugs. It clicks everywhere, so it would need a store of its own. The owner decided that we need neither |
| Ready-made QA skills, such as [qa-skills](https://github.com/petrkindlmann/qa-skills) with 50 of them, or the ones of [Saleor](https://github.com/saleor/saleor-dashboard) and [Sharon Mathew](https://github.com/sharon-e-mathew/claude-qa-skills) | They know other apps and tools, and nobody would read 50. Their best ideas are in `tests-investigate`: messages disappear before the screenshot, make the steps shorter one by one, and say how often it happened |
| i-have-adhd | Changes how an agent answers one person. A personal choice, not part of the repo |
| playwright-best-practices, by Currents | Playwright is not set up yet. Look at it with the first web test |
| Paseo | Runs local agents. A personal choice, not part of the repo |
| Shannon | Looks for security holes, and needs WSL on Windows |
| cubic, open-code-review | CodeRabbit is enough |
| Codex, pi, Crush | One local agent is enough for now |
| Graphify | Our pages are Markdown, and it needs an AI run to refresh those |
| promptfoo, Ollama, Inspect AI | They test AI features. Galaxy Access has none that we know of |
| k6 | A load test on a server of the company needs their yes first |
| XState | Was only for practice |
| Docker | The app does not run on our machines, so there is nothing to start |
| Appium, for phones | More to install and to write than Maestro. Look again when a test needs two devices at once or a real iPhone. For Windows it is [still possible](windows-tool.md) |
| Mobilewright | TypeScript for phones, made for Playwright's runner. But it only exists since March 2026. Look again when Maestro gets in the way |
| Gitleaks | Betterleaks took over from it |
| WinAppDriver | Microsoft stopped working on it |
| Windows in Docker | Needs a feature of Linux that Docker on a Mac does not have |
| Other Android emulators | Google's own one is light enough, see [where tests run](where-tests-run.md) |
| MSW | Playwright can fake API replies itself |
| agent-browser | playwright-cli does the job |
| Socket | Safe Chain does the job |
| docker-android | android-emulator-runner is simpler in GitHub Actions |
| Testomat.io | Test cases live in the repo. Its Linear link is not in the free plan |
