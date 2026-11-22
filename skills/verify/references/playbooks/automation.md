# Automation, scraper, or always-on bot

**Start it:** trigger one run by hand in dry-run, paper, or sandbox mode, using saved sample data where possible.

**Use it like production would:** run a full cycle, then run it again to confirm it doesn't repeat work. For trading logic, replay historical data through the old and new versions and explain every difference.

**Try to break it:** source down, empty or changed response, rate limits, overlapping runs, crash halfway through, stale data, restart.

**Proof:** input, decision, and intended action for the run, plus a clean second run with no duplicates.

**Safety:** verification must never place a real order, move money, or message real people. Confirm paper or dry-run mode from the code, not just a label. Don't restart or test against live processes on the server unless asked.
