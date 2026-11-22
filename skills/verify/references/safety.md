# Safety: real money and real customers

Accidents are the main danger here. Nobody decides to message a customer; a test simply runs code that does. So safety comes from removing the ability, not from promising to be careful.

## Default: run without keys

Run tests and experiments through the no-secrets runner, from the project root:

```bash
sh ~/.claude/skills/verify/scripts/run-without-secrets.sh npm test
```

If that path doesn't exist on this machine, use `scripts/run-without-secrets.sh` inside this skill's folder.

It uses a throwaway copy of the project with no `.env` files, keys, session files, or local databases, and clears secrets from the environment. Without credentials, code can't log in to send a message or place an order. It removes the common secret files by name, so a key hardcoded in source or stored under an unusual filename would still be copied.

If a project's tests need a fake value to start, pass a clearly fake one on the command with `env`, such as `env STRIPE_KEY=fake npm test` inside the runner.

## When something truly needs a live service

Before running it, confirm all of these from the code or config:

1. It uses a test or sandbox account: paper trading, Stripe test mode, a dev database, a test bot.
2. Every possible recipient is the owner or a test address. Check where recipients come from, because a shared database can contain real people.
3. Scheduled jobs, webhooks, and background workers won't wake up and act on real data while you test.

If you can't confirm all three, skip that step and report it under "Couldn't check." Never run a live send to see what happens.

## Watch for these

- Production keys in a local `.env`. Their presence on a laptop doesn't make them safe to use.
- A database copy containing real customers. Notifications triggered from it reach real people.
- Retries and queues. A test can leave a job that sends something later.
- A browser logged in to a real account. Use a separate test account.
- Servers with live bots. Don't restart, redeploy, or run tests against them unless asked.

If a real person or real money may have been touched, stop immediately and tell the user exactly what happened.
