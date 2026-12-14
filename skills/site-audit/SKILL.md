---
name: site-audit
description: Checks any website on phones with Google PageSpeed Insights: performance, accessibility, best practices and SEO (Google's own servers, 5 runs per page, middle result), across 4-5 typical pages (home, service, contact, pricing, blog), adds Google's real-visitor data when it exists, and turns it into a quick 1-2 page branded PDF that clearly credits Google and lists the issues found (no fixes). Also compares a before and after check. Use this whenever the user wants to check, test, audit, score or benchmark a site's speed, performance, accessibility or SEO, wants Lighthouse/PageSpeed numbers for a client or prospect, or wants to prove a new site is faster than the old one, even if they don't say "audit".
---

# Site audit

Numbers a client can trust: every figure comes from Google PageSpeed Insights or Google's Chrome UX Report, and the report says so. Nothing in it is typed by hand.

Skill folder: the directory containing this file (real path `Projects/agent-skills/skills/site-audit`). Needs Node 22+ and the key `GOOGLE_PAGESPEED_API_KEY` in `~/Documents/Projects/.env` (free, 25,000 checks a day). Never print the key.

## Steps

1. **Pick pages.** `node scripts/pick-pages.mjs <site> <folder>` reads the sitemap and chooses one page per type (home, service, city, contact, pricing, blog; usually 5) into `<folder>/pages.json`. Put the folder in the client's project as `documents/<YYYY-MM-DD>-site-audit/`. Show the user the list; swap a page by editing `pages.json` if a better example exists (say, the main city page instead of a small one).
2. **Run Google's test.** `node scripts/run-audit.mjs <folder>` runs each page 5 times on Google's servers (phone) and keeps the middle result. It takes a few minutes. It writes `results.json`, phone screenshots in `images/`, and Google's full report per page in `runs/`. `--desktop` tests desktop instead.
3. **Build the report.** `node scripts/build-report.mjs <folder> --client "Company name"` writes `doc.html`. English by default; `--lang ru` for Russian.
4. **Render it** with the client-doc skill: `node ~/.claude/skills/client-doc/scripts/render.mjs <folder>/doc.html <folder>/<name>-site-audit.pdf`, then look at every preview page. Fix layout problems (a lone block on the last page) before handing it over.
5. **Before and after.** After a rebuild, run steps 1-2 into a new folder with the same pages, then `node scripts/compare.mjs <before> <after>`.

## What the report shows, and what it doesn't

A quick 1-2 page read, no cover page:
- Header: Simple Flow wordmark, a "Tested with Google PageSpeed Insights" badge, the site, date, and test details.
- Google's four scores, averaged across pages: Performance, Accessibility, Best practices, SEO. Then a table per page with all four, the main content time, and an "open" link to Google's own report.
- Real visitors (only when Google has enough Chrome traffic for the site).
- What Google found, grouped by Performance, Accessibility, SEO and Best practices: a plain name, one sentence on what it means, and where it shows up. Speed issues only appear if they cost 0.3 s or more, or show up on a page scoring under 90, so a fast site isn't padded with trivia. **No fixes or advice**: the report states the facts and leaves the solutions to the conversation.

If an issue has no plain wording yet, the report falls back to Google's own title; add it to `speedText`/`speedKind` or `checkText` in `build-report.mjs` when that happens.

## Good to know

- Scores move a few points run to run; that's why each page runs 5 times. Don't run Lighthouse locally for client numbers: local runs (especially over a VPN) come out much worse than Google's.
- Real-visitor data is often missing for small sites: Google only publishes it for sites with enough Chrome visits, and iPhone Safari visits don't count.
- Google's link per page is the client's way to check the numbers themselves; it will show a fresh run, so expect small differences.
