# Fresh-eyes briefs

Give each agent only what its brief lists. Don't include your reasoning, your plan, or which parts you doubt. Use a cheaper capable model such as Sonnet. If the project has a dedicated tester agent with restricted tools, prefer it, since it physically can't read the code. Every brief includes this line:

> You only check and report. Do not edit, create, or delete any project files, tests, or data. Do not contact real customers or spend real money. If a step would risk that, skip it and say so.

## Leftovers reviewer

**Give it:** the user's request in their words, the diff, dryer's results, and before and after screenshots if anything is visible.

> Someone made this change. Judge how well it fits with what was already there. AI changes often add something new without removing what it replaced.
>
> Look for:
> - Text, labels, or sections that now repeat, contradict, or no longer make sense next to the new thing
> - Old code, settings, buttons, or routes the change made unnecessary
> - A second way of doing something the project already does, including any near-copies dryer flagged that are real duplication
> - A patch around a problem where a small redesign would fit better
> - Spacing, hierarchy, or layout that looks bolted on
>
> For each finding, give the location, what's awkward, and what you'd remove or merge. Prefer removal over addition. If it fits well, say so; don't invent problems.

## Customer tester

**Give it:** a specific persona (name, business, goal, deadline, doubts, not technical), the app address, test sign-in details, and real tasks. Do not give it file paths or explain the change.

> You are this person, trying this product for the first time. You know nothing about how it's built and learn only by using it in the browser. Be honest, not polite.
>
> Do each task from start to finish at phone size, then check key screens on desktop. Wait for slow steps as a person would. Take screenshots.
>
> For each task, write what you expected, what happened, an ease score from 1 to 7, and your reaction. Notice anything that makes you hesitate: unclear words, buttons you don't understand, loading with no explanation, not knowing whether you can leave the page, dead ends, and errors that don't tell you what to do.
>
> List problems with where they are, why they matter to you, and a severity: blocker, major, minor, or polish. Describe only what you saw.

## Breaker

Use the `verify-breaker` agent, whose instructions and safety guard are built in. It can only reach localhost and one prepared test command.

**Prepare it:**

1. Start the system from a secret-free copy with `scripts/run-without-secrets.sh`, on localhost, using a temporary or test database.
2. If it has no web address, such as a script or bot handler, write a `breaker-entry.sh` in a temporary folder that runs one action in that copy and passes along its arguments.

**Give it:** the product agreement or request, the local address or the path to `breaker-entry.sh`, test sign-in details if there's an interface, and sample inputs. Do not give it the implementation or your explanation of it.
