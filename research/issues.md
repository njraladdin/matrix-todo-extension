# Issues: the one list of what's broken

## For the founder (updated 2026-12-04)

**0 of 11 fixed and live.** 🎫🎫🎫🎫🎫🎫🎫 🧺🧺 ❓ ⚪

✅ live · 🔨 built, not live yet · 🎫 in a ticket · 🧺 small fix, queued · ❓ needs your call · ⚪ not started

- **Now:** making Google sign-in and cloud backup work. Ready to build with you.
- **Waiting on you:** whether community tasks stay, get fixed, or go.
- **Next:** a handful of one-line fixes, including the missing Matrix background.

---

*Below this line is Claude's working detail: which issue sits in which ticket, states, sources. Whoever moves a row
(ticket step, build step, a release) updates the row, then the progress line and the three lines above, in the same
commit: one emoji per row, sorted by state (✅ 🔨 🎫 🧺 ❓ ⚪), plain words, no issue numbers.*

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

## Done

*(Released or wontfix rows, newest first, one line each: # · issue · version/date or why.)*
