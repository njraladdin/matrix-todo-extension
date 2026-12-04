# Issues: the one list of what's broken

## For the founder (updated 2026-12-04)

**3 of 14 fixed and live.** The rest of the build (1.3.0) is in store review since Dec 4; it goes ✅ when Chrome approves it.

### Ticket: Sign-in, cloud backup and restore (`2026-12-04-sign-in`) · release 1.3.0

| Issue | Status |
|---|---|
| Cloud database open to anyone (read and write) | ✅ fixed: new rules published by you |
| Privacy policy says no data leaves the device | ✅ fixed: new policy live |
| Google sign-in blocked for anyone but test users | ✅ fixed: consent screen in production |
| Google sign-in doesn't work | ⏳ in store review, tested by you |
| Restoring from the cloud never brings data back | ⏳ in store review (backup confirmed; restore not tried by hand) |
| Two open new tabs overwrite each other's changes | ⏳ in store review, tested by you |
| Leftover test code runs on every new tab | ⏳ in store review |
| Signed-in email shown unsafely | ⏳ in store review |
| Usage tracking not released yet | ⏳ in store review |
| Matrix background never shows (moved in from small fixes) | ⏳ in store review |

### Ticket: Keep community tasks, made safer (`2026-12-04-community-tasks`) · release 1.3.1

| Issue | Status |
|---|---|
| Anyone can download two years of community tasks | ✅ fixed: rules live (found live 12-04, ruleset updated 14:07 UTC) |
| Toggle says "show" but also shares your tasks; policy wording off | 🔨 built, rides in 1.4.0 (policy wording live 12-04) |
| Background script is messy, asks for an extra permission (moved in from small fixes) | 🔨 built |

### Ticket: Wide release (`2026-12-04-wide-release`) · release 1.4.0

| Issue | Status |
|---|---|
| Groups with accents or non-Latin letters break, and so does "!URGENT" in capitals (found by the usage research) | 🔨 built, packaged; waits for 1.3.0's review to end |

### Not ticketed yet

| Issue | Status |
|---|---|
| No check before shipping catches broken builds | ⚪ not started |

✅ live · ⏳ in store review · 🔨 built, not live yet · 🎫 ticketed · 🧺 small fix, queued · ❓ needs your call · ⚪ not started

---

*Below this line is Claude's working detail: which issue sits in which ticket, states, sources. Whoever moves a row
(ticket step, build step, a release) updates the row, then the founder table above, in the same commit: one line per
issue in plain words, sorted by state (✅ ⏳ 🔨 🎫 🧺 ❓ ⚪), grouped under one heading per ticket (its plan title and
file name), then *Small fixes*, then *Not ticketed yet*; no issue numbers.*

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
  `../releases.md`.
- **wontfix**: decided not to (one line why), then move to *Done*.

| # | Issue | Size | State | Where |
|---|---|---|---|---|
| 1 | Google sign-in always fails (Firebase in a sandbox page: no storage, no popups) | 1-2 days | built `02d0e93` (sign-in report: `../../execution/built/2026-12-04-sign-in.report.md`); founder tested 12-04: sign-in, backup, stays signed in, two tabs pass; restore not tried by hand | `round1_2026-12-04_audit.md` §1 |
| 2 | Matrix rain background never loads (wrong script path) | 1 line | built `02d0e93` (folded into sign-in build) | §2a |
| 3 | Test Firestore queries + debug logging run on every new tab | small | built `02d0e93` (sign-in report: `../../execution/built/2026-12-04-sign-in.report.md`) | §3 |
| 4 | Signed-in email inserted with `innerHTML` | 1 line | built `02d0e93` (sign-in report: `../../execution/built/2026-12-04-sign-in.report.md`) | §3 |
| 5 | Community tasks: keep, fix (sync completes/deletes) or remove? They show users' to-dos to strangers | half a day | founder 12-04: keep, a bit more secure. Built (report: `../../execution/built/2026-12-04-community-tasks.report.md`): reads limited to last 2 days (rules, not yet published), toggle relabelled, private-looking tasks not shared, policy updated (not deployed). Completes/deletes still don't sync (not chosen) | §2b, §2c |
| 6 | Cloud import doesn't refresh the screen; also restore reads a different place than backup writes, so it always finds nothing | small | built `02d0e93` (sign-in report: `../../execution/built/2026-12-04-sign-in.report.md`) | §2d |
| 7 | Two open new tabs overwrite each other's data locally, for every user (not only a cloud problem); cloud backup is one 1 MB doc per user | — | built `02d0e93` (sign-in report: `../../execution/built/2026-12-04-sign-in.report.md`); typing during another tab's change untested | §2e |
| 8 | Mixpanel tracking committed but not released; missing pieces (storage permission, install events, dead link) | small | built `02d0e93` (sign-in report: `../../execution/built/2026-12-04-sign-in.report.md`) (storage permission, install/update events, dead link fixed) | §3 |
| 9 | `background.js` copy-paste, `tabs` permission only for menu visibility | small | built with #5 (1.3.1): `tabs` dropped, menu limited to the new tab page; diagram menu items never worked (action names didn't match) and now do | §3 |
| 10 | Privacy policy (getmatrixtodo.web.app, March 2024) says no data leaves the device and no analytics; community tasks, sign-in and Mixpanel contradict it | — | released: policy live 12-04 (`landing-page/`, Hosting `c7bb01bc`) | `../../execution/built/2026-12-04-sign-in.plan.md` |
| 11 | Same failure twice (#1, #2): a feature shipped without checking the released build. A small smoke script (load extension, fail on console errors/404s) would catch it | small | open | `../../execution/built/2026-12-04-sign-in.plan.md` *Has this happened before?* |
| 12 | Firestore rules are `allow read, write: if true` on everything since 2024-11-04: anyone can read or wipe backups and community tasks | small | released: rules published by founder 2026-12-04 | sign-in report |

| 13 | OAuth consent screen in Testing: only listed test users could sign in | — | released: in production 12-04 (founder) | `../releases.md` |
| 14 | Task shortcuts fail silently: `#group` regex `/#([\w-]+)/` is ASCII-only (Chinese/Korean groups fail, accented names cut at the accent), the input hint `#<group_name>` gets typed with its brackets, `!urgent` is case-sensitive (`!URGENT` ignored), a number like `#2` mid-text becomes the group. 72 tasks, 41 likely people | small | built in 1.4.0 (piece A of `../../execution/built/2026-12-04-wide-release.plan.md`; report beside it) | `../how_people_use_it/round1_2026-12-04_individuals.md` *Tags that don't take* |

Rows 1-4, 6-8: **released?** 1.3.0 submitted 12-04 13:35, `PENDING_REVIEW` (`npm run release:status`). Move them to *Done* once it's `PUBLISHED`.

## Done

*(Released or wontfix rows, newest first, one line each: # · issue · version/date or why.)*

- #12 · Firestore open to anyone · rules published 12-04
- #10 · Privacy policy contradicted the product · live 12-04
- #13 · Consent screen in Testing · production 12-04
