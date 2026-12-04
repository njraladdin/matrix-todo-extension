# The build step: build one ticket, check it, and bring it to the founder

You're building one ticket from `execution/`. **Your job ends with the report and the email to the founder.** Don't
publish the extension to the Chrome Web Store, deploy Firebase rules/hosting, or contact users: that's his.

Matrix Todo Tab is a free Chrome extension (Manifest V3, plain JS modules, no build step) that replaces the new tab
page with a Matrix-themed todo list, plus notes, documents and a diagram canvas. Data lives in `localStorage`;
optional Google sign-in (chrome.identity + bundled Firebase, `chrome-extension/js/cloud.js`) backs it up to Firestore.
Mixpanel telemetry in `chrome-extension/js/mixpanel.js`. The founder works alone.

**Two ways this runs.** *As an agent:* the session the founder talks to started you with this file and the ticket;
work alone, return the email as your final answer, then one line listing every file you wrote or changed. *Here:*
that session is following this file with the founder present, so where this file says to email him and stop, ask
him instead.

## Start with the re-check

Read the ticket, including *For the founder* and any answers under it. Then check its reasons against the sources it
names before building anything. Amend the ticket with a dated note where a reason doesn't hold.

If a decision that's his (money, what the product promises users, what's in scope) is unanswered, take the ticket's
default if it gives one and say so in the email. If the re-check undoes one of his decisions, or leaves nothing
sensible to build, stop and tell him why.

## Build in chunks

Plan the smallest piece that can be checked on its own, build it, check it, commit it, then plan the next one with
what the last one taught you. Add each chunk to the ticket as you go.

Decisions that come up while building are yours: take them, and write down each one with why and how to undo it.
Stop only for his kind of decision, and build whatever doesn't depend on it first.

Commit only the files and lines you changed; never stash, reset or switch branches. **Users' data is in their
`localStorage`:** any change to stored keys or shapes must read the old shape, never drop it.

## Check it the way it will meet the world

Passing a syntax check isn't enough. Load the unpacked extension (`chrome://extensions` → Load unpacked), open a new
tab, and go through every state a user can reach that the change touches (signed out, signed in, empty, many tasks,
community tasks on/off), and look at the result: screenshots, the console, and Mixpanel Live View for any event the
ticket adds. Say plainly what you couldn't check (e.g. Google sign-in needs the founder's account).

## Rules

- **Firestore's free read quota is shared with the live product.** Estimate document counts before any read; never
  write to production data.
- Don't quote users' task or note text.
- **Already decided by the founder:** he satisfices; no new conventions, files or rules unless something has failed
  twice.

## The report

When the build is committed, set the ticket's rows in `research/broken_promises/issues.md` to **built** (with the commit) and update the founder table at its top.

Write `execution/<ticket name>.report.md`: what changed for users; what the re-check changed; the decisions you made
and how to undo each; the evidence; *how this run went* (what you read and ran, what you couldn't check, where you
departed from this file) and anything in the repo or tools that was costly or misleading; what's not done and why;
how it ships (bump `chrome-extension/manifest.json` version, then the order in `research/releases.md`; a What's New entry in `chrome-extension/js/whats-new-modal.js`
if users should hear of it); and what to watch after (Mixpanel events).

**When the report is written, move the plan and the report together into `execution/built/`** (`git mv`, in the
same commit as the report's last edit), and change any path to them in the files you touched (`issues.md`,
`releases.md`, `desire_paths.md`). `execution/` itself holds only tickets not yet built: that's how the founder sees
what's left without asking.

## The email to the founder

Put it at the top of the report under *For the founder*, and return it as your final answer:

- one sentence on what changes, as a user would see it;
- what it means for users and for money;
- **what could break, and whether it can be undone;**
- how you know each of these, and what you couldn't check;
- any decision you took that he may want to reverse;
- then the ask. Nothing a user sees changed: **publish?** Something did: **come and look before publishing**, with
  what to look at (each state, where to find it) and what to ask of it.
