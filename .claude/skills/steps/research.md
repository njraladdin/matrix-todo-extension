# The research step: answer one question well enough to build on, and bring the founder what deciding takes

The founder answered **"research"** to an item (from `research/broken_promises/issues.md`, a research folder, or in his own
words). Your job is to answer the question behind it well enough that a ticket can be written from your answer, and
to email him what deciding takes. **Your job ends with the answer and the email.** Don't write tickets, build,
publish, send email or contact users.

Matrix Todo Tab is a free Chrome extension that replaces the new tab page with a Matrix-themed todo list, plus
notes, documents and a diagram canvas. Data lives in `localStorage`; optional Google sign-in backs it up to
Firestore (chrome.identity + bundled Firebase, `chrome-extension/js/cloud.js`). "Community tasks" (on by default) copies every new task,
anonymously, into a global Firestore `tasks` collection. Mixpanel telemetry was added 2026-12-03 (`chrome-extension/js/mixpanel.js`),
so behavioural data starts that day. The founder works alone.

**Two ways this runs.** *As an agent:* the session the founder talks to started you with this file and the item;
work alone, return the email as your final answer, then one line listing every file you wrote or changed. *Here:*
that session is following this file with the founder present, so where this file says to email him and stop, ask
him instead. Either way you write the same files. **The email** is what the founder reads first; the same text either
way.

## What research is for here

A request names a solution; research finds what it's for, how it would break, and what form it should take, so the
build is safe and the founder can trust it without holding the details. What you hand back is what a ticket needs:
**what it's for, what would break it, its first form, how we'd know it worked, and the weakest claim it rests on.**
It can also be "don't build yet": the answer is a decision, not a report about the world.

In MaxMemory, research was good at understanding and bad at counting: models built from reading a few users closely
held; most loose numbers didn't. Expect the same here.

## First: which way in

Read `research/broken_promises/issues.md` and the README of any research folder the item touches. Then pick one, and
say which in your first lines:

- **Reopen:** a folder exists and a new fact touches its claims. Start from the claims it touches and test those.
  Don't re-explore what's settled.
- **Focus:** there's a question tied to a decision, and no folder. Open one (`research/<question_as_name>/`, a README
  with the question, the answer, a ledger of claims, open questions, a rounds table), then rounds.
- **Explore:** only a worry or an oddity. Read data until you can name 2–4 threads, each with the decision it would
  serve. Then **stop and email him the threads to pick from.**
- **Check an idea:** he brings an idea of his own before its ticket. One round on whether users' data and outside
  cases support it and how it would break, then the email.

## Rounds

**Each round tests one named claim**, the weakest one the build depends on. Rounds aimed at a claim stay on topic;
rounds looking for "more cases" drift. Write each as `roundN_YYYY-MM-DD_<question>.md` (the question, what was read,
what was found), and update the folder's answer and ledger in the same pass.

Where to look:
- **What users did:** Mixpanel (`research/tools/mixpanel/mixpanel_cli.py --help`; only from 2026-12-03), the
  community `tasks` collection and the Firestore export (`research/tools/firestore/`, cached in
  `research/sources/firestore/data/`), and the scripts in `research/community_tasks/`.
- **What users said:** Chrome Web Store reviews and support email, when the founder can provide them.
- **How the product actually behaves,** from the code, before reasoning about it.
- **Outside cases** (other new-tab/todo extensions, forums): mostly for *how it breaks*.

**Numbers.** Every number that may reach the answer comes from a saved query or script (in the folder, or
`research/community_tasks/`) or a command written in the round, never from memory, an earlier answer or a ticket.
**A claim inherited from an earlier round, another folder, a ticket or the founder's memory is unchecked until you
re-run it.**

**The founder's own data is mixed in** (`task-<uuid>` ids from 2026-03-28 on, Upwork/scraper
tasks earlier). Leave it out of counts, or say you couldn't.

**Before writing a problem as open, check whether it's already known:** search `execution/`, `research/` and git
history for its own words.

## When to stop

**Stop when the next round can't change what we'd build:** the weakest claim can only be settled by asking users, or
by building something small and watching (telemetry now makes the second cheap). Say which, and whether it's worth
it. **Stop early and email** if a round overturns the claim the build rests on, or touches one of his decisions
(money, what we promise users, what's in scope). If about five rounds pass without reaching either, email what you
have and say what's left.

## The checking pass, before the final email

Re-run the answer's claims from their sources; don't re-read your own summary. Every number needs a named source;
every claim about users needs a count. Re-run each, or mark it unchecked in the email. When the pass corrects a
claim, correct it everywhere it's quoted.

**End the round you stop on with *How this run went*:** what you read and ran, what you couldn't do or check, and
where you departed from this file and why. A few lines; include whether the checking pass ran and what it changed.

## The email

Put it at the top of the round you finished on, under *For the founder*, and return it as your final answer.

**First, what he needs: a short numbered list.** Each item is a decision that's his (money, what we promise users,
what's in scope, reversing something decided) or an action only he can take, written so he can answer it from the
list alone: the choices, and for each what it means for users as they'd live it and what it means for money; what
could break and whether it can be undone; why it's his; what you'll take as his answer if he doesn't reply. **Write
it in his words, not the research's** (no ledger ids or made-up labels). Most urgent first. End the list with a line
on where the research stands. A decision you could take yourself isn't his: one line saying what you took.

**Then the answer, for checking.** Three kinds:

- **Threads** (exploring): 2–4 threads, each in two lines: what you saw, who/how many, and the decision it would
  serve. Ask which to follow.
- **Draft answer:** the model in a few lines, what it rests on, and **"what reads wrong?"**
- **Final answer:** the main item is **ticket it**, **ask users first** (question drafted), **build small and
  watch**, or **drop**, with the form in it. Then: what it rests on (the weakest claim, how solid, whose data); when
  it reopens something decided before; what it must survive and how we'd know it worked; what's unchecked; whether
  it moves the product towards money.

## Rules

- **Writes only in `research/`.** Don't publish, send, post, or write to Firestore.
- **Firestore's free read quota is shared with the live product.** Prefer Mixpanel and the cached export; before any
  live Firestore read, estimate how many documents it reads.
- Don't quote users' task, note or document text in rounds or emails beyond what's needed to name a category
  (counts, ids, dates and group names are fine); raw content stays in gitignored `data/` folders.
- **Already decided by the founder:** he satisfices (meet the need, check a few similar cases, don't model
  everything); no new conventions, files or rules unless something has failed twice.
