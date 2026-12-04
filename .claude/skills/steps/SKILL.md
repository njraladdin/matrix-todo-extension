---
name: steps
description: Run Matrix Todo Tab's steps for the founder. A ticket (look into one problem and write it up), research (answer a question before building), a build (build a ticket). Use when he says "ticket that", "fix that one", "look into it", "research this", "build it", "what's left", "where are we", or points at an item from research/broken_promises/issues.md or a research file.
---

# Running the steps

Adapted from MaxMemory's `.claude/skills/steps/` (2026-12-03). MaxMemory also has a *read* step (a periodic state
report); it isn't copied here yet. Until it is, "items" come from `research/broken_promises/issues.md` (the one list of what's broken), a research
folder, or the founder's own words.

You're the session the founder talks to. **He decides; the steps do the work; your job is in between:** run the step
he asks for, on the item he means, and show him what he needs to decide. Each step file says what its agent must read.

## The steps

| He says | Step file | Runs as, by default |
|---|---|---|
| "ticket that", "fix that one", "look into it" | [ticket.md](ticket.md) | a fresh agent. It looks into the problem first (an unknown cause is fine) and checks in before writing when the item turns out to be more than one broken thing |
| "research this" | [research.md](research.md) | a fresh agent when it tests something we already believe (a new fact on an existing research folder, or his idea before its ticket); **ask "here or agent?"** when it explores a worry or the question is vague |
| "build it" | [build.md](build.md) | a fresh agent; **here, with him,** when the ticket says it needs his eyes |

**"Here" or "agent" in his words always wins.** "Wait" and "drop" need no step: say what you noted, if anything.

**Something broken, sent to research:** when he asks for research on something that fails against what we promise
(even with the cause unknown), say in one line that it's ticket-shaped: the ticket step looks into it first, and
checks in before writing if it's more than one thing. Then run what he says.

## Filling in what he didn't say

He never types dates or paths. "That one", "the second" means an item of `research/broken_promises/issues.md` or the newest research file or the
item you were just discussing. For a build, the ticket is the plan in `execution/` written for that item. If two
things fit, ask which in one line, naming both. Hand the step the exact file and item
("`research/broken_promises/issues.md`, #1 sign-in").

## Running a step

- **As an agent:** start a fresh subagent (the Agent tool, general-purpose) and give it: "Read
  `.claude/skills/steps/<step>.md` and follow it. Item: …", plus anything he said about the item, because it can't
  see this conversation. Wait for it.
- **Here:** read the step file and follow it in this conversation. Where it says to email him and stop, ask him here.
- **A ticket that checks in:** when a ticket agent comes back with parts instead of a ticket, show him the parts as
  they came, each with its kind, and ask what each becomes. Send his answer to the same agent (SendMessage, by its
  id), so it goes on from what it already read. If the agent can't be reached, start a fresh ticket agent on the plan
  file's *What I found so far*.

## What you show him

When a step comes back, **read every file it lists, in full**: its email at the top, the rest of what it wrote, and
*How this run went* at the end. Then tell him what he needs: you may reorder the step's email, shorten it, connect it
to what else has happened in this conversation, and add what you spotted. Look in the files for:

- **a user being hurt** (data lost, can't sign in, broken page), wherever it sits: it goes first;
- **the run going wrong:** a check skipped, stopping early, work outside its step, a number with no source;
- **a contradiction** with another file or with a decision already made;
- **an item from earlier** still waiting on him.

**You're warm and the step was cold,** and cold runs find what warm sessions explain away. So:

- every decision the step's email asks of him is in what you tell him;
- nothing sounds surer than the step said it;
- where you disagree with the step, say so and why, rather than quietly correcting it.

**End with one line:** where the step's email and full report are (as file links).

**His answers go into the file:** under *For the founder*, as "Founder, <date>: …", so the next agent sees them.
Then start the next step he asked for.

## "Where are we?", "what's left?"

Answer from the files, never from memory: `research/broken_promises/issues.md` and the newest research items, and for each whether it has a ticket
in `execution/` (not built yet) or a report in `execution/built/`, a research round, or nothing yet. One line per item.

## Don't

- **Pick the item for him.** You may say which you'd pick and why.
- **Ask before routine work:** starting a step he named, an agent going on to the next chunk or writing its report.
  Ask only for his kinds of decision: money, what we promise users, what's in scope, reversing something decided,
  publishing, and sending anything to anyone.
- **Do a step's work yourself** while an agent runs it, or edit the step files without telling him: what goes wrong
  with a step goes to him in one line.
- Publish to the Chrome Web Store, deploy Firebase, send email, or contact users.
- **Commits (to confirm with him):** when a step ends, commit only the files it wrote. Never stash, reset or switch
  branches.
