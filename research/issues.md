# Issues: the one list of what's broken

**One row per broken promise, in the order we'll work them.** Research rounds add rows; the ticket and build steps
update *State*. When something is fixed, keep the row (State = fixed, with the commit) until its release is in
`releases.md`, then delete it. This file answers "what's left" and "where are we": nobody should have to hold it in
their head.

**How a row moves:**
- **open** → it's real (seen or reproduced) but nothing's decided.
- **decide** → it needs the founder's call before anyone can ticket it (one line on the choice).
- **ticketed** → `execution/<date>-<name>.ticket.md` exists. Anything with more than one way to fix it, or that touches
  sign-in, data or the store, gets a ticket.
- **batch** → small, obvious, one way to fix it: no ticket, built together in the next "small fixes" build.
- **fixed** `<commit>` → built, not yet released.
- **wontfix** → decided not to (one line why), then delete.

| # | Issue | Size | State | Where |
|---|---|---|---|---|
| 1 | Google sign-in always fails (Firebase in a sandbox page: no storage, no popups) | ~1 day | open → ticket next | `broken_promises/round1_2026-12-04_audit.md` §1 |
| 2 | Matrix rain background never loads (wrong script path) | 1 line | batch | §2a |
| 3 | Test Firestore queries + debug logging run on every new tab | small | batch (or folds into #1, which rewrites `sandbox.js`) | §3 |
| 4 | Signed-in email inserted with `innerHTML` | 1 line | batch | §3 |
| 5 | Community tasks: keep, fix (sync completes/deletes) or remove? They show users' to-dos to strangers | — | decide | §2b, §2c |
| 6 | Cloud import doesn't refresh the screen | small | ticketed with #1 (same code) | §2d |
| 7 | Cloud backup: last-writer-wins across tabs, one 1 MB doc per user | — | ticketed with #1 (design it with the fix) | §2e |
| 8 | Mixpanel tracking committed but not released; missing pieces (storage permission, install events, dead link) | small | open: check before the next store release | §3 |
| 9 | `background.js` copy-paste, `tabs` permission only for menu visibility | small | batch | §3 |
