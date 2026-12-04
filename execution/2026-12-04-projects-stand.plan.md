# Where your projects stand (1.5.0): a stats view, and pasting a list to get it out of your head

From `research/how_people_use_it/desire_paths.md` row 16 (hunch: the tab's job is organizing your head, so people
want to see where their projects stand). Evidence and reasoning: `research/how_people_use_it/round3_2026-12-04_exploration.md`
(*Organize the mind, or get things done?*, J0, J3). Founder, 2026-12-04: develop this want and ticket it; quick
stats (a GitHub-style activity grid plus tasks per project) instead of a weekly look-back. Written 2026-12-04.
**Status: ticket only, nothing built.** Goes on top of 1.4.0; can ride with the chat ticket
(`2026-12-04-communication.plan.md`) in 1.5.0.

## For the founder

**What changes for a user:**
- **Click the progress bar** (today's only number) and a **STATS** panel opens:
  - **An activity grid**, GitHub style: one cell per day for the last six months, brighter for days with more tasks
    added and done. Hover a day: date, added, done.
  - **Your projects**, one line per `#group`: open, done, done this week, last touched ("today", "5d"), and how old
    the oldest open task is. Sorted by last touched, so a project you've left sinks.
- **Paste a list** into the task box (several lines, from notes, an email, a chat with an AI) and you get one task per
  line, each with its own `#group` and `!urgent` parsed. Today the box turns a pasted list into one long task.
- Everything is computed on the device from what the extension already keeps. Nothing new leaves the computer.

**Why these and not more:** what people show us leans to "organizing": project boards (rows 1, 3, 5), notes in tasks
(row 7), 48 questions-to-self from 27 people, and 132 first visits that were planning bursts of 5+ tasks. The stats
answer "where do my projects stand?"; the paste serves the bursts, getting a whole plan out at once.

**What a user sees on day one:** existing users of 1.2.3 have a per-day history of every task they *added* since they
installed (the extension has kept one since Dec 2024; 1.3.0's activity log takes it over when they update). So their
grid fills from the start. *Done* counts only exist from 1.3.0 onward, so the done side starts thin and grows.

**Your decisions** (my default in brackets):
1. **Faint marks on group headings** in the list itself ("3 open · 5d"), and headings untouched for 14+ days dimmed
   [build it, and you decide when you see it]. It brings the answer into the list without opening anything, but it
   adds text to a page whose simplicity you think is part of the appeal.
2. **Where STATS opens:** clicking the progress bar [yes], or a STATS line in Settings, or both.
3. **Release:** with the chat in 1.5.0 [yes, wide], or on its own.

**What could break, and can it be undone:** nothing is stored that wasn't before, and nothing is sent but Mixpanel
counts (no text, already in the privacy policy). A big history could make the panel slow to open (computed only when
opened). Pasting a long list by accident makes many tasks at once: the paste asks first above 20 lines. Undo is a
release.

**Needs your eyes:** yes, it's all visible. Build it here with you.

**Money:** none. It tests whether "seeing where things stand" brings regulars back, which is closer to what people
pay project tools for than anything else on the list. An opinion, not data.

---

## What a fresh builder needs to know

- **The activity log** (`chrome-extension/js/activity-log.js`, key `matrix-activity-log` in `localStorage`): a list
  of events `{timestamp, entityType: 'task', entityId, action, snapshot: {text, completed, category, group, ...},
  meta}`, newest first. Actions logged in `matrix-todo.js`: `added`, `completed`, `uncompleted`, `edited` (with
  `previousGroup`), `deleted` (with `reason`), `set_current`, `cleared_current`. The old `matrix-tasks-history`
  (adds by day, kept by released builds since commit `829ef90`, 2024-12-19) is migrated into it as `added` events with
  `meta.migrationSource`. `getDayKey` gives local-day keys. Settings → ACTIVITY HISTORY already lists it by day
  (`settings-modal.js`).
- **Not in the backup:** the log isn't one of the cloud backup keys (`firestore.rules`, `users/{uid}/backup/{key}`),
  so a second computer starts with an empty grid. Say so in the empty state; don't add it to the backup here.
- **The log has no cap.** Compute stats when the panel opens, not on every render.
- **Groups move:** 1.4.0 lets a task be re-filed by editing its tag (`edited` with `previousGroup`). Count a task's
  events under the group it had at that moment; "open" and "done" come from the current task list, not the log.
- **The task box** is an `<input type="text">` (`html/matrix-todo.html`), which drops newlines on paste. 1.4.0's
  parser (one function for add and edit) is what each pasted line should go through.

## The pieces

| Piece | Size | Notes for the builder |
|---|---|---|
| **A. Stats panel and grid** | half a day | Opens from the progress bar (decision 2); Escape or clicking outside closes. Grid: 26 weeks × 7 days of local days, weeks as columns like GitHub, 4–5 shades of the theme green; a cell's value = added + completed that day (`uncompleted` subtracts nothing). Hover shows date, added, done. Above it, one line: days active in the last 30, tasks done in the last 7. Empty state for a new device. |
| **B. Projects table** | 2 h | One row per group in the current list plus "NO GROUP": open, done (current list), done in the last 7 days (log), last touched (newest log event with that group), oldest open task's age (`task.timestamp`). Sort by last touched. Clicking a row closes the panel and scrolls to that group. |
| **C. Marks on headings** (decision 1) | 1 h | Beside each group heading, faint: "N open · last touched". Headings with no event for 14+ days at lower opacity. Behind one flag so it can be dropped without touching A or B. |
| **D. Paste a list** | 1 h | On paste into the task box, if the clipboard text has 2+ non-empty lines: one task per line, each through the 1.4.0 parser, leading bullets (`-`, `*`, `•`, `1.`) trimmed. Above 20 lines, ask "Add N tasks?" first. One line pastes as today. Each task is logged and shared like a typed one (with the community toggle's private-looking filter). |
| **E. Tracking** | 1 h | Below. |
| **F. What's New 1.5.0, README** | 30 min | Same style as earlier entries. |

## Tracking (piece E)

Through `trackEvent`. No text, no group names.

- `Stats Opened {from: 'progress_bar' | 'settings', days_with_history, groups}` (counts bucketed),
  `Stats Closed {seconds_open}`, `Stats Group Clicked {rank}`.
- `Tasks Pasted {count}` (and `Task Added` per line carries `from_paste: true`).
- For the cleanup question: `Task Completed` and `Task Deleted` get `minutes_since_stats` when the panel was opened
  in the last 30 minutes of that tab.

## How we'll know it worked

- **As a user sees it** (harness `node chrome-extension/harness/serve.js`, `?seed=demo`; seed an activity log with
  six months of days so the grid isn't empty): click the progress bar → grid and projects table; hover a cell; click a
  project row → the list scrolls to it; paste a five-line list → five tasks with their groups; paste 30 lines → the
  question. Screenshots for the founder, including the headings with marks (decision 1).
- **The numbers** (row 16 of `desire_paths.md`, at the checkpoint, release + 14 days; vein test there):
  - Seeing where things stand matters if `Stats Opened` comes from **5+ devices**, more than once on different days
    from the same devices, and those devices come back on more days than ones that never open it.
  - It works as a ritual if completes and deletes follow it (`minutes_since_stats` under 10 on a fair share of them).
  - The paste serves planning bursts if `Tasks Pasted` happens on 5+ devices, and mostly in first weeks or before a
    burst of grouping.
  - Read with J0 (completes vs adds per regular, in 1.4.0's data): if regulars complete little, this row is the vein
    candidate for "organizing"; if they complete a lot, the stats still serve, and tools (row 15) get a second look.

## Out of scope

- The activity log in the cloud backup (a new key, its rule and size): only if people ask why their grid is empty on
  a second computer.
- Questions-to-self as their own kind of item, a "someday" box: watch `Task Added` text shapes first (a
  `ends_with_question` flag could join 1.4.0's flags later).
- The weekly look-back (round 3, J3): replaced by this, per the founder.

## How this run went

Written in the thread with the founder present (the ticket step followed here). Read: `activity-log.js` (model,
legacy migration), its callers in `matrix-todo.js`, the settings history, the task input in `matrix-todo.html`,
`firestore.rules` (backup keys), git history for when the history began (`829ef90`, 2024-12-19; activity log
2026-03-28; 1.2.3's last version bump 2025-07). Counts quoted from round 1 and round 3 (`signals.py`, `wall.py`), not
re-run. Not checked: how big real users' logs get (no data leaves the device), and whether 1.2.3's history kept every
add (it appears to, `addToHistory` on every add).
