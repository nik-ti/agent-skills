---
name: build
description: >
  Start here before any build, change, fix, refactor, or improvement, including websites and landing pages. Apply references/principles.md throughout every iteration and maintain a concise project-root changelog.md for real, ongoing products (apps, websites, bots, services), not for skills, notes, research, quick experiments, or config tweaks. Websites and frontend do not require SPEC.md; route them to one appropriate design skill. For backend and other non-frontend work, pick a track (new product, new build, or change to an existing project); for new products check the market first; research existing solutions before interviewing; interview with a short decision list; define a product agreement in SPEC.md with specific success and failure criteria, then test and build in phases. For mixed projects, apply that protocol only to the non-frontend portion. Keep plans and progress outside SPEC.md. If the user asks to skip planning, still apply the shared principles, changelog rule, and scope routing.
allowed-tools: Read, Grep, Glob, Bash, Write, Edit, Task, Agent, WebSearch, WebFetch, AskUserQuestion
---

# Build

This skill establishes the engineering foundation for every change, then routes the work by scope. Its detailed build protocol applies only to backend and other non-frontend work.

## First: Read and apply the principles, once per task

Before planning or making any change, read [references/principles.md](references/principles.md). These are the foundation for every build, fix, improvement, and refactor, including frontend work, websites, and landing pages. Do not skip them because the task is small or the project already exists.

Read them once per task and keep them active throughout the work; re-open them only when you change approach or before delivery, not before every iteration. Apply the relevant principles within the task's scope and authorization; do not treat them as a one-time preflight checklist. Reading them does not require a SPEC.md for frontend work.

## Use simple, clear names — all work, including frontend

Always use simple, clear, descriptive names for files, folders, functions, parameters, and variables. The user should be able to understand their purpose by reading their names. Prefer familiar business words over cryptic abbreviations, vague labels, or clever shorthand: for example, `calculateTotal`, `customerName`, and `isPaid`. Follow the language's naming conventions and preserve required framework/API names. Apply this throughout every iteration, including inside files, and check naming clarity before delivery.

## Keep documents separate — all work, including frontend

- **`SPEC.md` is only the product agreement:** intended users, scope, required behavior, business rules, hard constraints, and observable success/failure criteria. Unresolved product decisions must be clearly marked as unapproved. Do not put architecture research, build sequences, setup commands, progress, test results, or session history in it. Only change an agreed requirement when the user authorizes that change; never rewrite it to match an implementation defect.
- **`README.md` explains the project:** where things live, setup/run/test commands, and current technical choices. Update it after significant changes if it exists. Put detailed design or research in an existing appropriate document when needed; do not create paperwork for its own sake. Keep implementation tasks in the session plan or existing task tracker.
- **`changelog.md` belongs at the root of real, ongoing products only**: an app, website, bot, or service that is built, deployed, and maintained over time (frontend or backend). Do not create one for skill libraries, notes or research folders, workspace instruction files, playground experiments, one-off scripts, or folders that merely hold other projects. If one already exists, keep it current; if a real product has none, create it (exact lowercase filename). When unsure, ask instead of creating one. Keep it current as meaningful work is completed, including partial work at handoff. Read the latest relevant entry when resuming.

Keep each changelog entry concise: date and scope, what changed and why, verification actually performed (command/environment or browser evidence), and any material limitation or next action. Distinguish implemented, verified, deployed, and enabled for customers; claim only what was checked. Use a few bullets per meaningful change, newest first. Do not log every tool call, repeat the whole spec, include transcripts, or expose secrets/customer data. If checks were not run, say so. Existing history in another changelog stays intact; avoid duplicating it when introducing `changelog.md`.

Example entry:

```markdown
## YYYY-MM-DD — Short change description
- Changed: <observable change and why>.
- Verified: <checks actually run, environment, result/evidence>.
- Remaining: <material limitation or next action, only if needed>.
```

## Next: Route frontend and non-frontend work

**The numbered build protocol (in [references/backend-protocol.md](references/backend-protocol.md)) is only for backend and other non-frontend work.** Frontend work follows the shared principles, documentation/changelog requirements above, and one frontend design skill.

For frontend work, choose **one** skill for the task and follow its workflow. Honor the user's named skill first; otherwise select by scope:

| Frontend task | Skill |
|---|---|
| New website, landing page, or new page needing a complete design direction | [hallmark](../hallmark/SKILL.md) |
| UI/UX design system, palette and typography selection, or UX guidance across platforms and frameworks | [ui-ux-pro-max](../ui-ux-pro-max/README.md) |
| Changes to an existing design, general UI work, or a focused visual improvement | [frontend-design](../frontend-design/SKILL.md) |

Do not combine these design skills or stack their visual rules; they contain conflicting requirements. Use Hallmark on an existing design only when the user explicitly requests it. Preserve the project's established design system when making focused changes.

**Frontend-only work stops here after applying the shared requirements.** Do not create or require `SPEC.md`, run the backend interview, or impose the backend tests-first protocol on a website, landing page, or UI-only change. Use the selected frontend skill's planning and validation, verify the result in a real browser with desktop and mobile screenshots, inspect those screenshots, and record the change and verification in `changelog.md`. For a significant change, suggest that the user run `/verify`; do not run it yourself. The shared principles still apply on every iteration.

For a project with both frontend and backend work, route the UI to one frontend skill and apply the protocol in references/backend-protocol.md only to the backend portion. A backend `SPEC.md` may document the interfaces the UI depends on; it does not turn UI work into a backend workflow. A page that only uses an existing API remains frontend work unless backend changes are also needed.

## Backend and non-frontend work: the build protocol

For backend and other non-frontend work (or the backend part of a mixed project), read [references/backend-protocol.md](references/backend-protocol.md) and follow it: pick the track, understand the request, a market check for new products, research what already exists, the gotcha pass, a decision-list interview, SPEC.md with SUCCESS/FAILURE criteria, tests before code, phased build and verification against the contract. Frontend-only work does not read it.

## Reference files

- [references/backend-protocol.md](references/backend-protocol.md): the full backend and non-frontend protocol (Steps 0 to 9), read only for that work.
- [references/principles.md](references/principles.md) — mandatory foundation for every change and every iteration, frontend and backend alike.
- `references/spec-template.md` — the product-agreement-only skeleton and acceptance-criteria guidance.
- `references/gotchas-*.md` — backend and non-frontend checklists for Step 4 (see the table in references/backend-protocol.md). `gotchas-website.md` is not part of this backend protocol.
- `scripts/install-quality-tools.sh` — installs crapper, dryer, and mutator on this machine if they are missing.
- `scripts/run-mutator-safely.sh` — the only allowed way to run mutator: a throwaway copy with no secrets or live data.
