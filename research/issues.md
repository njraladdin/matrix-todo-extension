# Issues: the one list of what's broken

**One row per broken promise, in the order we'll work them.** Research rounds add rows; the ticket and build steps
update *State*. When something is fixed, keep the row (State = fixed, with the commit) until its release is in
`releases.md`, then delete it. This file answers "what's left" and "where are we": nobody should have to hold it in
their head.

**How a row moves:**
- **open** → it's real (seen or reproduced) but nothing's decided.
- **decide** → it needs the founder's call before anyone can ticket it (one line on the choice).
- **ticketed** → `execution/<date>-<name>.plan.md` exists. Anything with more than one way to fix it, or that touches
  sign-in, data or the store, gets a ticket.
- **batch** → small, obvious, one way to fix it: no ticket, built together in the next "small fixes" build.
- **fixed** `<commit>` → built, not yet released.
- **wontfix** → decided not to (one line why), then delete.

| # | Issue | Size | State | Where |
|---|---|---|---|---|
| 1 | Google sign-in always fails (Firebase in a sandbox page: no storage, no popups) | 1-2 days | ticketed: `execution/2026-12-04-sign-in.plan.md` (decided 12-04: Chrome only; ready to build with founder) | `broken_promises/round1_2026-12-04_audit.md` §1 |
| 2 | Matrix rain background never loads (wrong script path) | 1 line | batch | §2a |
| 3 | Test Firestore queries + debug logging run on every new tab | small | in #1's ticket (goes with `sandbox.js`) | §3 |
| 4 | Signed-in email inserted with `innerHTML` | 1 line | in #1's ticket (same modal code) | §3 |
| 5 | Community tasks: keep, fix (sync completes/deletes) or remove? They show users' to-dos to strangers | — | decide | §2b, §2c |
| 6 | Cloud import doesn't refresh the screen; also restore reads a different place than backup writes, so it always finds nothing | small | in #1's ticket | §2d |
| 7 | Two open new tabs overwrite each other's data locally, for every user (not only a cloud problem); cloud backup is one 1 MB doc per user | — | in #1's ticket (founder, 12-04) | §2e |
| 8 | Mixpanel tracking committed but not released; missing pieces (storage permission, install events, dead link) | small | ships with #1 (founder, 12-04); check the missing pieces in that build | §3 |
| 9 | `background.js` copy-paste, `tabs` permission only for menu visibility | small | batch | §3 |
| 10 | Privacy policy (getmatrixtodo.web.app, March 2024) says no data leaves the device and no analytics; community tasks, sign-in and Mixpanel contradict it | — | in #1's ticket: builder drafts, founder edits (12-04) | `execution/2026-12-04-sign-in.plan.md` |
| 11 | Same failure twice (#1, #2): a feature shipped without checking the released build. A small smoke script (load extension, fail on console errors/404s) would catch it | small | open | `execution/2026-12-04-sign-in.plan.md` *Has this happened before?* |
