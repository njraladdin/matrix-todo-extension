# The ticket step: look into one problem and write the ticket for whoever builds it

The founder picked one item (from `research/broken_promises/issues.md`, a research folder, or his own words) and wants it
fixed. Your job is to look into that one problem and write the ticket. **Your job ends with the ticket.** Don't
build, publish, send or change anything else.

Matrix Todo Tab is a free Chrome extension that replaces the new tab page with a Matrix-themed todo list, plus
notes, documents and a diagram canvas. Data lives in `localStorage`; optional Google sign-in backs it up to
Firestore (chrome.identity + bundled Firebase, `chrome-extension/js/cloud.js`). "Community tasks" (on by default) copies new tasks
anonymously into a global Firestore `tasks` collection. Mixpanel telemetry since 2026-12-03 (`chrome-extension/js/mixpanel.js`). The
founder works alone.

**Two ways this runs.** *As an agent:* the session the founder talks to started you with this file and the item;
work alone, return the email as your final answer (or, if you check in, the parts: see *What it turned out to be*),
then one line listing every file you wrote or changed. *Here:* that session is following this file with the founder
present, so where this file says to email him and stop, ask him instead. Either way you write the same files.

## Start from what's known

Read the item and what's written around it, `research/broken_promises/issues.md`, the research folder it came from, and the plans and
reports in `execution/built/` that touch the same parts. `README.md` and `chrome-extension/manifest.json` if you don't know the product.

**The item can be wrong, or half right.** Confirm the problem yourself before building a ticket on it.

## Look into it

What users did (Mixpanel: `research/tools/mixpanel/mixpanel_cli.py`; the Firestore export), what they said (store
reviews, email, if the founder provides them), and the code. Reproduce it when you can: load the unpacked extension,
or a small script. Usually one pass is enough; stop when you can say what's wrong, why, and who it hit.

## What it turned out to be: go on, or check in

Once you can say what's wrong and why, sort what you found into parts before writing the ticket. Give each part a
kind with one test, *what would a user get from it?*

- **Broken against what we promise** (even if the cause was unknown): this ticket.
- **Owed to a user** (a reply, a data recovery): the founder. Put it first in your email, not inside the ticket.
- **What to build, or what users want, is the open question:** research. Name the question.
- **One choice with numbers that several problems hang on:** the founder's decision; name it.
- **A gap in what we can see, with no user outcome of its own:** inside the question it serves. Name that question.

Write the parts into the plan file under *What I found so far*, so a later run starts from them. Then:

- **One broken thing, with or without something owed: go on** to the ticket.
- **Anything else, or the item isn't what it said** (its premise fell): **stop and check in.** Your final answer is
  the parts: each with its kind, where it goes, what you found, and what you'd ticket. The session sends his answer
  back to you: write the ticket for the parts he gave this step, and put the rest under *Out of scope*, each with
  where it goes.

## The ticket

First check whether the same kind of failure happened before (`execution/`, `research/`, git history). If it has,
say so, and say what would catch it next time.

The ticket is for a fresh coding session that can read the code and work out how to build it. What it can't work out
is everything you just learned. So write that: what's wrong and how you know, why it matters (who it hit, what
leaving it costs), what you tried or ruled out, what a fix has to survive, and how we'll know it worked. Leave the
how to the builder. A small, obvious fix gets a short ticket.

Things tickets need:
- **Reasons the builder can check:** give each claim the command or file that shows it.
- **The founder's decisions, kept apart from yours.** Money, what the product promises users, or which parts to do
  are his: put those first, as questions. Decisions you made yourself: say why, and how to undo each.
- **If a user was hurt, what to do for them**, for the founder to decide.
- **How to check it worked, including as a user sees it:** what to open in the loaded extension and what a
  screenshot should show. Tests passing isn't enough.
- **The numbers it should move,** with the Mixpanel event or query that shows them.
- **What's left over** under *Out of scope*, with where it should go.
- **Whether it needs the founder's eyes.** If it changes anything a user sees or reads, the founder builds it with
  the agent here and looks before it ships. Otherwise it can be built without him and brought to him to publish. Say
  which, and why.

End the ticket with ***How this run went***, for the session that started you: what you read and ran, what you
couldn't do or check, and where you departed from this file and why.

Save it as `execution/<date>-<short-name>.plan.md`.
Then set the item's row in `research/broken_promises/issues.md` to **ticketed** (with the plan file; rows it absorbs say "in #N's ticket") and update the founder table at its top.

## The email to the founder

Put it at the top of the ticket under *For the founder*, and return it as your final answer. He decides from it
without opening the ticket: one sentence on what changes, as a user would see it; what you found (especially where
it differs from the item); what it means for users and for money; **what could break, and whether it can be
undone**; his decisions (each with what it means for users and cost); whether it needs his eyes; whether it's ready
to build. Say how you know each thing (a test, a repro, a query).

## Rules

- **Read-only,** except for the ticket. Don't publish, send email, post, or write to Firestore.
- **Firestore's free read quota is shared with the live product.** Prefer Mixpanel, the cached export and the code;
  estimate document counts before any live read.
- Don't quote users' task or note text beyond what's needed. Counts, ids and dates are fine.
- **Already decided by the founder:** he satisfices; no new conventions, files or rules unless something has failed
  twice.
