# Issues: the one list of what's broken

## For the founder (updated 2026-12-04)

**3 of 13 fixed and live.** The rest of the build (1.3.0) is in store review since Dec 4; it goes ✅ when Chrome approves it.

| Issue | Status | Ticket |
|---|---|---|
| Cloud database open to anyone (read and write) | ✅ fixed: new rules published by you | Sign-in & backup (1.3.0) |
| Privacy policy says no data leaves the device | ✅ fixed: new policy live | Sign-in & backup (1.3.0) |
| Google sign-in blocked for anyone but test users | ✅ fixed: consent screen in production | Sign-in & backup (1.3.0) |
| Google sign-in doesn't work | ⏳ in store review, tested by you | Sign-in & backup (1.3.0) |
| Restoring from the cloud never brings data back | ⏳ in store review (backup confirmed; restore not tried by hand) | Sign-in & backup (1.3.0) |
| Two open new tabs overwrite each other's changes | ⏳ in store review, tested by you | Sign-in & backup (1.3.0) |
| Leftover test code runs on every new tab | ⏳ in store review | Sign-in & backup (1.3.0) |
| Signed-in email shown unsafely | ⏳ in store review | Sign-in & backup (1.3.0) |
| Usage tracking not released yet | ⏳ in store review | Sign-in & backup (1.3.0) |
| Matrix background never shows | ⏳ in store review | Sign-in & backup (1.3.0), folded in from small fixes |
| Community tasks: keep, fix or remove? | ❓ needs your call | none yet |
| Background script is messy, asks for an extra permission | 🧺 small fix, queued | Small fixes |
| No check before shipping catches broken builds | ⚪ not started | none yet |

✅ live · ⏳ in store review · 🔨 built, not live yet · 🎫 ticketed · 🧺 small fix, queued · ❓ needs your call · ⚪ not started

---

*Below this line is Claude's working detail: which issue sits in which ticket, states, sources. Whoever moves a row
(ticket step, build step, a release) updates the row, then the founder table above, in the same commit: one line per
issue in plain words, sorted by state (✅ ⏳ 🔨 🎫 🧺 ❓ ⚪), with the ticket's short plain name ("Sign-in & backup",
"Small fixes", "none yet"), never issue numbers or file names.*

**One row per broken promise, in the order we'll work them.** Research rounds add rows. This file answers "what's
left" and "where are we": nobody should have to hold it in their head.

**How a row moves:** open / decide → ticketed or batch → built → released → *Done*.
- **open**: it's real (seen or reproduced) but nothing's decided.
- **decide**: it needs the founder's call before anyone can ticket it (one line on the choice).
- **ticketed** `<plan file>`: anything with more than one way to fix it, or that touches sign-in, data or the store,
  gets a ticket. Rows folded into another row's ticket say "in #N's ticket".
- **batch**: small, obvious, one way to fix it: no ticket, built together in the next "small fixes" build.
- **built** `<commit>`: in the code, not yet in the store.
- **released** `<version, date>`: live for users; the row moves to *Done* (one line), and the release gets a row in
  `releases.md` once that file exists (start it at the first release).
- **wontfix**: decided not to (one line why), then move to *Done*.

| # | Issue | Size | State | Where |
|---|---|---|---|---|
| 1 | Google sign-in always fails (Firebase in a sandbox page: no storage, no popups) | 1-2 days | built `02d0e93` (sign-in report: `execution/2026-12-04-sign-in.report.md`); founder tested 12-04: sign-in, backup, stays signed in, two tabs pass; restore not tried by hand | `broken_promises/round1_2026-12-04_audit.md` §1 |
| 2 | Matrix rain background never loads (wrong script path) | 1 line | built `02d0e93` (folded into sign-in build) | §2a |
| 3 | Test Firestore queries + debug logging run on every new tab | small | built `02d0e93` (sign-in report: `execution/2026-12-04-sign-in.report.md`) | §3 |
| 4 | Signed-in email inserted with `innerHTML` | 1 line | built `02d0e93` (sign-in report: `execution/2026-12-04-sign-in.report.md`) | §3 |
| 5 | Community tasks: keep, fix (sync completes/deletes) or remove? They show users' to-dos to strangers | — | decide | §2b, §2c |
| 6 | Cloud import doesn't refresh the screen; also restore reads a different place than backup writes, so it always finds nothing | small | built `02d0e93` (sign-in report: `execution/2026-12-04-sign-in.report.md`) | §2d |
| 7 | Two open new tabs overwrite each other's data locally, for every user (not only a cloud problem); cloud backup is one 1 MB doc per user | — | built `02d0e93` (sign-in report: `execution/2026-12-04-sign-in.report.md`); typing during another tab's change untested | §2e |
| 8 | Mixpanel tracking committed but not released; missing pieces (storage permission, install events, dead link) | small | built `02d0e93` (sign-in report: `execution/2026-12-04-sign-in.report.md`) (storage permission, install/update events, dead link fixed) | §3 |
| 9 | `background.js` copy-paste, `tabs` permission only for menu visibility | small | batch | §3 |
| 10 | Privacy policy (getmatrixtodo.web.app, March 2024) says no data leaves the device and no analytics; community tasks, sign-in and Mixpanel contradict it | — | released: policy live 12-04 (`landing-page/`, Hosting `c7bb01bc`) | `execution/2026-12-04-sign-in.plan.md` |
| 11 | Same failure twice (#1, #2): a feature shipped without checking the released build. A small smoke script (load extension, fail on console errors/404s) would catch it | small | open | `execution/2026-12-04-sign-in.plan.md` *Has this happened before?* |
| 12 | Firestore rules are `allow read, write: if true` on everything since 2024-11-04: anyone can read or wipe backups and community tasks | small | released: rules published by founder 2026-12-04 | sign-in report |

| 13 | OAuth consent screen in Testing: only listed test users could sign in | — | released: in production 12-04 (founder) | releases.md |

Rows 1-4, 6-8: **released?** 1.3.0 submitted 12-04 13:35, `PENDING_REVIEW` (`npm run release:status`). Move them to *Done* once it's `PUBLISHED`.

## Done

*(Released or wontfix rows, newest first, one line each: # · issue · version/date or why.)*

- #12 · Firestore open to anyone · rules published 12-04
- #10 · Privacy policy contradicted the product · live 12-04
- #13 · Consent screen in Testing · production 12-04
