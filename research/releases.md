# Releases and incidents

**What changed for users, when, and whether anyone checked.** One row per change that alters what users get: an
extension version, a landing page deploy, a config change (Firebase rules, OAuth consent screen, store listing), or an
incident (a window when something was broken). Newest first. Times UTC. Ported from maxmemory's `releases.md`.

**Not here:** diffs and file lists (that's the commit). This keeps **why**, **what it does to the data**, and **whether
anyone looked**. Config changes and incidents leave no commit, so they only exist here.

**An extension submission is not a live date:** store review takes hours to days, then Chrome updates users over
hours. `extension_version` on every Mixpanel event says which build a user had. Check `npm run release:status`.

**Release order** (the store only shows new permission fields after the upload): deploy any policy change
(`landing-page/`) → `npm run release` (uploads a draft) → fill the dashboard's Privacy tab → `npm run release:publish -- --confirm`.

| When | What | Why | What it does to the data | Checked |
|---|---|---|---|---|
| 12-04 18:33 | **Landing page redeployed: privacy policy** (Hosting version `1a9065d8…`, cloned from `c7bb01bc…` with only `privacy-policy.html` replaced) via the Hosting API with the gcloud login, founder's go in the thread | New "Feedback" line for 1.4.0, and 1.3.1's "Shared anonymous tasks" wording (on by default, private-looking tasks not shared, 2-day read) | None | Live policy shows both; home page, Search Console file and images 200. Undo: release `c7bb01bc…` again |
| 12-04 18:32 | **Firestore rules: `feedback` collection** (ruleset `be6ec2c4…`, previous `061fca47…`) via the Rules API, founder's go in the thread | 1.4.0's feedback box saves there | Anyone can create a feedback doc (text ≤ 2000, optional contact ≤ 200, version, server time); nobody can read, change or delete from outside | 13 cases on the Rules API test endpoint before publishing, old rules unchanged. Undo: release `061fca47…` |
| 12-04 14:07 | **Firestore rules: community tasks readable for 2 days only** (1.3.1's rules; found live at 16:5x, not logged when published) | Anyone could download two years of community tasks | Reads older than 2 days refused; 1.2.3/1.3.0 only read today's, so nothing visible changes | Live ruleset matched `firestore.rules` |
| 12-04 13:35 | **Extension 1.3.0 submitted for review** (founder, `PENDING_REVIEW`; 1.2.3 still published at 100%). Google sign-in works (bundled Firebase + `chrome.identity`), backup per key and restore, two open tabs no longer overwrite each other, Matrix background shows, Mixpanel tracking ships for the first time, sandbox and debug queries gone. New permissions `identity`, `storage` (no install warning) | Ticket `execution/built/2026-12-04-sign-in.plan.md`, report beside it | **First Mixpanel data from real users** from the first 1.3.0 install/update (`Extension Updated`, `New Tab Opened`...). Firestore gains `users/<uid>/backup/<key>`. Firebase Auth users should grow past 2 | Founder, 12-04 in a test profile: sign-in, backup (confirmed in Firestore), stays signed in, two tabs. Restore not tried by hand |
| 12-04 13:33 | **Landing page redeployed: new privacy policy** (Hosting version `c7bb01bc…`, previous `2b4dd581…`) via the Hosting API with the gcloud login (Firebase CLI account njraladdin has no access to the project) | Old policy (March 2024) said no data leaves the device and no analytics | None | Live page shows "Last Updated: December 2026"; home page and Search Console file 200 |
| 12-04 ~13:25 | **OAuth consent screen "In production"** (founder) | Sign-in for everyone, not only test users | — | Founder; brand verification (home page ownership) not done, optional |
| 12-04 ~12:44 | **Firestore rules locked down** (founder, from `firestore.rules`) | Rules were `allow read, write: if true` on everything | Backups owner-only; community tasks create-only with a fixed shape, text ≤ 500 chars | Founder's sign-in and backup test passed under the new rules |
| 2024-11-04 → 12-04 12:44 | **Incident: Firestore open to anyone.** Any client with the project id (shipped in the extension) could read, change or delete every doc | Rules from the "global sync" commit | Exposure only; nothing known to have been read or deleted. The one backup doc was the founder's test | Read via the Rules API, 12-04 |
| 2025-06 → 1.3.0 | **Incident: Google sign-in never worked** for users (sandbox page: no storage, no popups); restore always empty | — | Firebase Auth: one user ever (founder, 2025-05-19) | Reproduced 12-04 (`research/broken_promises/`) |
| 2024-12-19 → 1.3.0 | **Incident: Matrix rain background 404** on every new tab (script path) | — | None | Found 12-04 |
