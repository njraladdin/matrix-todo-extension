# Wide release (1.4.0): a small version of every desire path, plus the tracking that shows who takes it

From `research/how_people_use_it/desire_paths.md` (rows 1–9). Founder, 2026-12-04: go wide first, even if a bit
messy, to get the most data on which users are best; then go narrow on the best vein. Said yes to a feedback link,
store-review replies and a "coming soon" due-date link. Written 2026-12-04. **Status: ready to build, after one
answer (decision 1).**

## For the founder

**What changes for a user (1.4.0):**
- Right-click a task → **EDIT TASK** (change the text, add or change `#group`, `!urgent`).
- `#group` works with accents and any alphabet; `!URGENT` in capitals works; the `#<group_name>` hint no longer gets
  typed literally; `#2` inside a sentence stays text.
- Typing `#group` on its own makes an empty heading, not a `[BLANK]` task.
- **Sub-items:** a task can have one level of sub-items under it.
- **Pin:** a pinned task comes back unticked every morning.
- A task with a date in it ("fri", "9/14", "due dec 10") shows a faint **"make this a due date?"** link; clicking it
  says due dates are coming. Nothing else happens.
- Right-click a task → **TURN INTO NOTE** (makes a floating note with its text, removes the task).
- A **feedback** link in Settings and in What's New.
- What's New lists all of it.

**Your decisions:**
1. **Where feedback goes** (needed before build). A `mailto:` link shows that address to every user and in the
   extension's code; a Google Form keeps your address private and gives you a sheet, but you create the form.
   Tell me an address, or make a form and send me its link. If you don't answer, the builder uses a placeholder and
   the release waits for you.
2. **The due-date link shows a feature that isn't built.** You said yes; the text says plainly "Due dates are coming.
   Thanks, that tells us you want them." Change the wording at build time if you want.

**What could break, and can it be undone:** tasks gain fields (`subtasks`/`parentId`, `pinned`, `pinnedResetOn`).
Older builds on another machine syncing the same backup would ignore them; a sub-item shown flat by an old build is
the worst case. Everything else is additive. Undo is another release; data written by 1.4.0 stays readable.

**Needs your eyes:** yes, almost all of it is visible. Build it with the agent here, in pieces, and look at each.

**Money:** none directly. It's the data to decide which direction could become one.

**Order with other releases:** 1.3.0 is in review and 1.3.1 is built. 1.4.0 goes on top of 1.3.1. Its privacy
policy needs no change (Mixpanel flags are true/false, no text) unless feedback is stored in Firestore, which this
ticket doesn't do.

---

## The pieces

Each piece names its desire-path row. Build them as separate commits so any can be dropped. Sizes are guesses.

| Piece | Row | Size | Notes for the builder |
|---|---|---|---|
| **A. One task-text parser**, used by add and edit | 2 | 1 h | Pull parsing out of `TaskManager.addTask` (`chrome-extension/js/task-manager.js`). Group: `#` followed by Unicode letters, digits, `-`, `_` (`/#([\p{L}\p{N}_-]+)/u`), so accented and non-Latin names work; strip `<`/`>` around a group (`#<work>` → `WORK`); a `#` followed only by digits mid-sentence (`#2`) is not a group unless it's the whole input. Urgent: `!urgent` in any case. Uppercasing stays. Rules and counts: `research/broken_promises/issues.md` #14 |
| **B. Edit in place** | 1 | 2–3 h | The whole spec is `execution/2026-12-04-edit-task.plan.md` (right-click EDIT TASK, Enter/Escape/blur, re-parse with A, two-tab guard in `getEditingItem`, plain text only). |
| **C. Lone `#group` makes a heading** | 3 | 1–2 h | Today a lone `#group` makes a `[BLANK]` task, which is the only way a heading exists. Store empty groups (e.g. a `matrix-groups` list, or keep the `[BLANK]` task but don't render it as a task). The heading must survive reload, two tabs and backup; delete it when it's empty and the user removes it. Old `[BLANK]` tasks in users' lists: leave them. |
| **D. Due-date painted door** | 4 | 2 h | Detect a date-like phrase with the same patterns as `research/how_people_use_it/signals.py` (`WHEN`), done on the device. Show a faint link on that task only, at most once per task, dismissible; clicking shows the "coming" line. Don't parse or store a date. |
| **E. Sub-items, one level** | 5 | half a day | Right-click → ADD SUB-ITEM, or typing a task that starts with `-` while a task is selected (builder's call; keep one way if two is messy). Sub-items tick on their own; a parent's progress isn't automatic. Completion % counts sub-items or not: decide and say which in the report. Drag moves the parent with its sub-items. |
| **F. Pin a task** | 6 | 2 h | Right-click → PIN. On the first new tab of a local day, every pinned completed task becomes uncompleted (store the last reset date). Pinned tasks show a small mark. |
| **G. Turn into note** | 7 | 1 h | Right-click → TURN INTO NOTE: `notesManager.addNote()` with the task's text, then delete the task (activity log `deleted` with `{ converted_to: 'note' }`). |
| **H. Feedback link** | 9 | 30 min | Settings and What's New. Destination from decision 1. |
| **I. Tracking** | 1–9 | 2–3 h | Below. |
| **J. What's New entry, version 1.4.0, README features** | — | 30 min | Same style as the existing entries in `js/whats-new-modal.js`. |

## Tracking (piece I)

All through `trackEvent` (`chrome-extension/js/mixpanel.js`). **Never send text**; flags are computed on the device.

- **On `Task Added`**, add booleans: `has_date_like` (D's patterns), `has_sub_mark` (`signals.py` `HIER`),
  `group_only` (only a `#group` was typed), `tag_failed` (a `#` or `!urgent`-like token left in the text after
  parsing; should be ~0 after A), `has_count` (`QTY`), `is_retype` (the new text is 90%+ similar to a task added or
  deleted on this device in the last 3 minutes; keep a small in-memory list), `same_as_yesterday` (identical text to a
  task added on an earlier local day; keep a small hash list in `localStorage`, hashes only).
- **New events:** `Task Edited` (fields in the edit ticket), `Group Created {empty}`, `Due Date Hint Shown`,
  `Due Date Hint Clicked`, `Subtask Added`, `Task Pinned`, `Task Unpinned`, `Pinned Task Reset {count}`,
  `Task Converted To Note`, `Task Moved {between_groups}` (the existing drop handler, `handleDrop` →
  `updateTaskGroupAndOrder`), `Note Opened`, `Note Edited` (once per note per tab), `Document Opened`,
  `Document Edited` (same), `Feedback Link Clicked {from: 'settings' | 'whats_new'}`.
- Keep `Task Added.has_group` but compute it from the parser's result, not the raw regex.

**How we'll know it worked:** at the checkpoint (1.4.0 live + 14 days), each event above has fired on real devices,
and the vein test in `desire_paths.md` can be run: per path, takers and their return share.
`python research/tools/mixpanel/mixpanel_cli.py count --event "Task Added" --where "has_date_like=true" --since <date>`
and `props "Task Added"` show the flags arrived.

## How to check it as a user

Load the unpacked build in a fresh profile:
1. Add `réunion #équipe`, `作业 #学习`, `#<work> plan`, `Assignment #2 due fri !URGENT`. Expect groups ÉQUIPE,
   学习 and WORK; the last one ungrouped, urgent, text keeps "#2", and shows the due-date link.
2. Type `#ideas` alone: an empty IDEAS heading, no `[BLANK]` task.
3. Edit, sub-item, pin, turn-into-note: each from the right-click menu. Pin a task, tick it, change the system
   date to tomorrow, open a new tab: it's unticked.
4. Click the due-date link once: the "coming" line, then it's gone for that task.
5. Two tabs open: edit in one while adding in the other; nothing lost.
6. In Mixpanel's live view (or `mixpanel_cli.py fetch` then `events --since today`), every new event shows, and no
   property carries text.
7. Screenshots of 1, 2, 3 for the report.

## Out of scope

- Real due dates, sorting by date, reminders: only if the painted door gets clicks (desire-paths row 4).
- Counters on tasks (row 10) and anything for the shared wall (row 11): watching.
- A one-time question to regulars (round 2, experiment 6): after the checkpoint shows who they are.
- Store-review replies: drafted in the thread; the founder posts them.

## How this run went

- **Read:** round 1 and 2, `desire_paths.md`, the edit-task ticket, `task-manager.js` (`addTask`,
  `updateTaskGroupAndOrder`, `getGroupedTasks`, `getProgressStats`), `matrix-todo.js` (click, context menu, render,
  drop, `getEditingItem`), `notes-manager.js` `addNote`, `whats-new-modal.js`, `manifest.json` (1.3.1), the privacy
  policy's analytics paragraph.
- **Ran:** nothing; no data was re-queried.
- **Couldn't check:** sizes are guesses; whether old builds on a synced second machine choke on the new fields
  (they ignore unknown fields in the code I read, but restore wasn't tried by hand on 1.3.0 either).
- **Departures:** one ticket for many pieces, because the founder asked to go wide in one release; the pieces are
  separate commits so it stays droppable.
