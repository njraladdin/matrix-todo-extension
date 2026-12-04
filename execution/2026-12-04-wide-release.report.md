# Wide release (1.4.0): build report

Ticket: `2026-12-04-wide-release.plan.md`. Built 2026-12-04 in a project thread, version 1.4.0 (includes 1.3.1),
packaged (`release-1.4.0.zip`, 26 files), **not uploaded**.

## For the founder

**What changes:** right-click a task to edit it, add sub-items, pin it so it comes back unticked each morning, or
turn it into a note; `#group` works in any alphabet and `!URGENT` in capitals; `#group` alone starts an empty group;
a date in a task shows a faint "make this a due date?" link (says it's coming); Settings has a feedback box.

**For users and money:** fewer retyped tasks, groups that work for non-English users, and a way to reach you. No
money either way; the point is the tracking that shows which of these people take (the vein test in
`research/how_people_use_it/desire_paths.md`).

**What could break, and can it be undone:**
- Tasks gain fields (`subtasks`, `pinned`, `completedOn`, `dueHint`, `heading`). An older build syncing the same
  backup ignores them: sub-items and pins are invisible there, an empty heading is dropped by its cleanup. Undo is
  another release; nothing written by 1.4.0 breaks an older build.
- Community tasks: 1.4.0 now sends only the six fields the rules allow. Without that, every shared task from 1.4.0
  would have been refused (a rules test confirmed it).
- Your own tasks are now shown as plain text: a task typed with `<b>` shows the characters instead of bold.

**How I know:** every piece checked in the harness (real page, Firestore and Mixpanel blocked): the ticket's tag
examples, edit (moves group, keeps id and age), sub-items, pin and the next-day reset (date moved back by hand),
turn into note, the due-date link, the feedback box from What's New, two tabs (edit open in one while the other
adds; both kept), a plain click still toggles once, and the Mixpanel payloads carry flags only, no text. The new
Firestore rule passed 13 rules tests (Rules API test endpoint, no data touched), including the old rules unchanged.

**Couldn't check:** sign-in and cloud backup with the new fields (needs your account); a real feedback write
(needs the rule published); the real new-tab page in Chrome (the harness covers the page, not Chrome itself).

**Decisions I took:** see below; the ones you might reverse are the due-date link showing only on hover, and sub-items
not counting toward the progress bar.

**Still needed before submitting:** (1) publish the `feedback` rule and (2) deploy the privacy policy (one line for
feedback; the deploy also brings 1.3.1's community-tasks wording live). My permission settings blocked me from
doing either; with your go I'll do both. (3) The store takes 1.4.0 only once 1.3.0's review ends, then the Privacy
tab may need "personal communications" ticked for feedback.

---

## Pieces and decisions

| Piece | Where | Decision, and how to undo |
|---|---|---|
| A. One parser | `task-manager.js` `parseTaskText` | `#` + Unicode letters/digits/`-`/`_`; `<...>` stripped; `#2` stays text unless it's the whole input; `!urgent` any case, every occurrence removed |
| B. Edit | `matrix-todo.js` `startEdit`; `TaskManager.editTask` | Right-click only (no double-click: it toggles twice). The box holds `TEXT #GROUP !urgent` so an edit that doesn't touch the tags keeps them. Enter/blur save, Escape cancels, empty cancels. A task being edited holds other tabs' redraws (`getEditingItem`, `renderWhenNotEditing`) |
| C. Empty heading | `addTask` heading placeholder (`heading: true`, empty text) | Kept inside `matrix-tasks` instead of a new key, so backup and the backup rules need no change. Shows "TYPE A TASK WITH #NAME" and a × to remove; goes away when the group gets a task. Drag a task onto it to file it there |
| D. Due-date link | `looksDateLike` (signals.py `WHEN`), `dueHint` on the task | New and edited tasks only. Shows on hover, × hides it for good; click shows the "coming" line for 4 s, then it's gone. Shown is tracked once per task |
| E. Sub-items | `subtasks` array on the parent | Right-click ADD SUB-ITEM; Enter adds and opens the next; click ticks; × deletes. Not counted in the progress bar; not shared to community tasks; carried into a note by TURN INTO NOTE |
| F. Pin | `pinned`, `completedOn` | Reset on the first new tab of a local day. Pinned tasks are kept by "clear completed" |
| G. Turn into note | `convertToNote` | Note text is the task text (upper case, as stored) plus sub-items as `- ` lines; activity log `deleted` with `converted_to: 'note'` |
| H. Feedback | Settings box; `cloud.js` `sendFeedback`; `firestore.rules` `feedback` | Fields `text` (1–2000), optional `contact` (≤ 200), `version`, `created`; no uid. One send per minute per tab; offline, it says so after 15 s |
| I. Tracking | `Task Added` flags `has_date_like`, `has_sub_mark`, `has_count`, `tag_failed`, `is_retype`, `same_as_yesterday`, `is_urgent`; events `Task Edited`, `Group Created`, `Due Date Hint Shown/Clicked/Dismissed`, `Subtask Added`, `Task Pinned/Unpinned`, `Pinned Task Reset`, `Task Converted To Note`, `Task Moved`, `Note Opened/Edited`, `Document Opened/Edited`, `Feedback Opened/Sent/Failed` | `same_as_yesterday` keeps hashes only, in `matrix-added-hashes` (last 500, not backed up) |
| J. What's New, 1.4.0 | `whats-new-modal.js`, `manifest.json`, `README.md` | What's New pops once for everyone on update (that's how it works today) with a SEND FEEDBACK link |

Also: the harness now seeds once per tab, so a reload keeps state (needed to check "survives reload").

## How it ships

1. Publish `firestore.rules` (adds `feedback`; the rest is what's live now).
2. Deploy `landing-page/` (policy: feedback line, plus 1.3.1's community-tasks wording, not yet live).
3. When 1.3.0's review ends: `npm run release` in `chrome-extension/`, Privacy tab, `npm run release:publish -- --confirm`
   with your go. Or cancel 1.3.0's review in the dashboard and submit 1.4.0 now: it contains everything in 1.3.0.

## What to watch after

Mixpanel from 1.4.0's release date: the events above fire, and `Task Added.tag_failed` is near 0. Two weeks after
it's live, the vein test in `desire_paths.md`. Feedback: Firebase console → Firestore → `feedback`.

## How this run went

- **Read:** the ticket and edit ticket, `task-manager.js`, `matrix-todo.js`, `cloud.js`, `settings-modal.js`,
  `whats-new-modal.js`, `notes-manager.js` `addNote`, the page HTML and task CSS, `firestore.rules` (and the live
  ruleset, identical), the privacy policy (live differs from the repo by 1.3.1's paragraph).
- **Ran:** parser checks in Node; the harness in the built-in browser for every piece; the Rules API test endpoint
  (13 cases); `npm run release:package`.
- **Costly or misleading:** the harness re-seeded on every reload, which wiped a test once (fixed). `issues.md`
  said 1.3.1's rules wait for you; they were already live (ruleset updated 14:07 UTC).
- **Departures from the build step:** no unpacked load in Chrome (the founder asked for the lighter harness); rules
  and policy deploy attempted at the coordinator's request after "let's release this", blocked by permissions.
