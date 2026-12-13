---
name: verify
description: >
  Prove a change really works on any kind of project: website, web app, backend, Telegram bot, automation, script, or AI agent. Runs when the user calls /verify, or after the user says yes to Claude's offer to run it; never start it without one of those. Runs automatic checks, a fresh-eyes review for leftovers and glued-on fixes, and an unbiased tester, then reports in plain language. Never touches real money or real customers.
---

# Verify

Find out whether a change truly works, using evidence instead of confidence. The person reading the result may not read code, so what you show them has to be proof they can trust.

## Ground rules

- **Real money and real customers are off limits** unless the user explicitly asks for that specific action in this conversation. This includes accidents: a test that emails a real person, a notification to a real chat, a live order. Read [references/safety.md](references/safety.md) before running anything that could reach the outside world.
- **Verifiers only check and report.** Fresh-eyes agents never edit code, tests, or data. The builder fixes what they find, so nobody grades their own repair.
- **A change does not get to grade itself.** Never weaken, skip, or delete a test to get a pass. If a test's expectation truly should change, say so and explain why.
- **"Couldn't check" is an honest result.** Never round it up to a pass. If a tool such as the browser is unavailable, try to restore it once, then list everything that depended on it under "Couldn't check."

Paths in this skill are relative to the folder containing this `SKILL.md`. The build skill is its sibling at `../build`.

## Step 1: Understand the change and size it

Read what the user asked for, the agreement in `SPEC.md` if there is one, the README's run and test commands, and the diff (`git status`, `git diff`, including new untracked files). Then read the one playbook that matches, or two for a mixed project:

| Project | Playbook |
|---|---|
| Marketing site, landing page | [website](references/playbooks/website.md) |
| App with accounts or a dashboard | [web-app](references/playbooks/web-app.md) |
| API, database, server logic | [backend](references/playbooks/backend.md) |
| Telegram bot | [telegram-bot](references/playbooks/telegram-bot.md) |
| Scheduled job, scraper, integration, trading or other always-on bot | [automation](references/playbooks/automation.md) |
| Local script or command-line tool | [script](references/playbooks/script.md) |
| Anything whose output comes from an AI model | [ai-agent](references/playbooks/ai-agent.md) |

If the project has its own verify notes, tester agent, or test method, use those first. They hold lessons this general skill can't know.

Match the effort to the change, so verification stays worth running:

| Change | Run |
|---|---|
| Wording, typo, small config | Step 2 |
| Anything a person would see, or any behavior change | Steps 2 and 3 |
| New feature, risky logic (money, permissions, messaging, data), release, or the user asks for a full check | Steps 2, 3, and 4 |

## Step 2: Automatic checks

These give facts rather than opinions, so run them first. Use the project's real commands.

1. Run the build, type check, linter, and tests that exist. Read the actual output.
2. Run the change for real, following the playbook. Passing tests do not prove the feature works.
3. Try unusual inputs on the changed behavior: empty, huge, wrong format, duplicate, repeated, interrupted.
4. Check the tests were not bent. Look in the diff for removed tests, added skips, or loosened expectations.
5. If code files changed, run the quality tools from `~/.local/share/code-quality-tools/bin/`, even on small changes, because they take seconds. Install them first with `sh ../build/scripts/install-quality-tools.sh` if missing:
   - `dryer <changed files>` finds a new near-copy of something that already existed, a common sign of a glued-on fix.
   - `crapper <changed files>` finds code that is both complicated and poorly tested.
   - For risky logic only, run mutator through `../build/scripts/run-mutator-safely.sh`, from the project root. Never run it directly.

If a check fails because of the change, stop and hand it to the builder. If it failed before the change too, label it as already broken.

## Step 3: Leftovers review

Tests can't catch this one: every piece works, yet together they don't fit. AI tends to glue a fix on top of what exists instead of reshaping it, like a new feature sitting under an old sentence that now repeats it.

Spawn one fresh agent using the **Leftovers reviewer** brief in [references/fresh-eyes.md](references/fresh-eyes.md), and include dryer's results from Step 2. For anything visible, capture before and after screenshots at phone and desktop sizes. If "before" no longer exists locally, use a clean checkout of the previous commit or the live page, read-only. Without a browser, give it the old and new page source and report the visual check as not done.

## Step 4: Fresh-eyes tester

Spawn one fresh agent using the brief that fits in [references/fresh-eyes.md](references/fresh-eyes.md): **Customer tester** for anything people click, **Breaker** for backend, automation, and misuse of an interface, or both for a full-stack feature. Tell it nothing about how you built the change or what you worry about. Your reasoning is exactly the bias it exists to avoid. Give testers a local address or a secret-free copy of the project, never the real folder with its keys.

The Breaker must run as the locked-down `verify-breaker` agent. Run `sh scripts/install-breaker-agent.sh` first. If that agent isn't available yet, ask the user to start a new session, and report the Breaker as "Couldn't check" rather than using a general agent.

## Step 5: Confirm findings, then report

Fresh agents can be wrong too. Check each finding against the code or by reproducing it, and label it real, not a problem, or unsure. To dismiss a finding you need evidence, because you are the one most tempted to wave it away.

The builder fixes real problems, then re-run the checks that apply. After three rounds on the same problem, stop and bring it to the user with what you tried.

End with this report, in plain language and with no unexplained jargon:

```
Verification: PASSED / FAILED / COULDN'T FULLY CHECK

What I checked: what was actually run or used, in everyday words
Proof: test results, screenshots, or observed behavior
Problems found: what's wrong, why it matters, fixed or still open
Leftovers: anything now redundant or awkward, and what was removed
Couldn't check: what, why, and how to check it
Safety: confirm no real customers or real money were touched
```

Use PASSED only when every check that applied ran and passed. Anything unrun makes it COULDN'T FULLY CHECK.
