---
name: client-doc
description: Turns information meant for a Simple Flow customer (an audit, recommendations, a plan, a how-to, a proposal, findings, next steps) into a polished PDF in the Simple Flow website style, with the alpine sunset cover, Geist type, orange numbered steps and optional screenshots, in English or Russian. Use this whenever the user wants to send, give or show something to a client or customer, says "for the client", "send them", "write it up for them", "make it a document/PDF/report", or asks you to turn advice you just gave into something they can forward, even if they don't say "PDF". Don't use it for internal notes, the user's own reading, website pages or live dashboards.
---

# Client document

Simple Flow's clients get a short PDF that looks like the website (www.simple-flow.co), not a wall of pasted chat text. This skill holds the look (`assets/doc.css`, fonts, the pixel sunset) and the tools (`scripts/render.mjs`, `scripts/screenshot.mjs`). You write the content as a small HTML file; the render script adds the styling and prints the PDF.

Skill folder: the directory containing this file (`~/.claude/skills/client-doc`, real path `Projects/agent-skills/skills/client-doc`). The scripts need Playwright, kept outside the skills folder: if a script says it's missing, run `npm install --prefix ~/.cache/client-doc playwright@1.65.1` once. Page previews need `pdftoppm` (`brew install poppler`).

## 1. Get the content right first

The document goes to a paying client and gets forwarded to their team, so accuracy matters more than polish.

- **Only verified facts.** Use what was actually measured, checked or decided in this conversation or the project files. If something is general advice rather than something found on their system, say so in the text or mark it with `<span class="tag">общая рекомендация</span>` / `<span class="tag">general tip</span>`; findings can carry `<span class="tag found">проверено</span>` / `<span class="tag found">checked</span>`. If key facts are stale or unverified, re-check them before writing (the user prefers a fresh check over a confident guess).
- **The client's language.** Write in the language the user uses with that client (Russian for Happy Home Moving and the other moving companies run by Russian-speaking owners; English otherwise). Ask only if it's unclear.
- **Plain words, action first.** Readers are business owners, not engineers. For each recommendation: what to do (exact menu path if there is one), what it gives them, and one or two sentences of why. Cut anything that doesn't help them act.
- **No internals.** Never include secret keys or URLs with keys, internal tool names (Claude, agents, relay internals, scripts), other clients' names or data, customers' personal data, or the user's private notes. Prices and estimates are labeled as approximate; never promise rankings, sales or exact results.
- **Short.** Two to six pages is the usual range. A cover, a "where things stand" section, the steps, a warnings note and a closing block cover most documents.

## 2. Pictures (when they help)

Screenshots are worth adding when they show the thing being talked about: the slow banner, the setting to change, the broken form, the before/after.

- Public pages: `node scripts/screenshot.mjs <url> <out.png> [--phone] [--full] [--selector "<css>"]`. `--phone` gives an iPhone-sized view, which suits mobile topics.
- Pages behind a login (WordPress admin, dashboards): use the user's own logged-in browser (Orca or Chrome tools), only look, and crop out names, emails, keys and anything private.
- Save images in an `images/` folder next to the document. Don't invent visuals or reuse frames whose numbers don't match the text.

## 3. Write the document

1. Folder: `<client's project folder>/documents/<YYYY-MM-DD>-<topic>/` (for example `happy-home-moving/documents/2026-12-14-site-speed/`). If the client has no project folder, use `Projects/client-docs/<client>/<YYYY-MM-DD>-<topic>/`.
2. Copy `assets/template.html` to `doc.html` there and fill it in. Every building block (cover, stats, steps, screenshot beside a step, notes, tables, closing) is shown with examples in `references/components.md`; read it before writing.
3. Images from the skill use the `skill:` prefix (`skill:alpine.png`, `skill:alpine-strip.png`); your own images use paths relative to `doc.html`.

Style rules that keep it looking like the site:
- One idea per section, generous white space, no emoji, no decorative fonts. Orange is the only accent: one highlighted phrase in the title (`<em>`), the step numbers, and real bad numbers in the stats row.
- Title: short and concrete ("How to speed up your site on phones"), with a small kicker above it naming the topic.
- Steps are numbered `01`, `02`… Keep about 8 or fewer; fold minor items into a related step instead of adding thin ones.

## 4. Render and check every page

```bash
node <skill folder>/scripts/render.mjs doc.html <client>-<topic>.pdf     # US Letter; add --a4 for clients outside the US
```

The script warns if an image or the font failed to load, and writes page previews to `<name>-preview/`. Open every preview image and look for:
- half-empty pages caused by a big block that didn't fit (shorten a screenshot, move it beside a step with `.split`, or trim text);
- the closing block or a heading stranded alone on the last page (tighten or merge content rather than shrinking the type);
- screenshots that are too small to read, or text that runs past the edges.

Fix, re-render, look again. When it's right, delete the `-preview` folder.

## 5. Hand it over

Open the PDF for the user (`open <file>.pdf`) and give its full path. If a short covering message would help, offer one in the client's language. You never send the document to the client yourself; the user does.
