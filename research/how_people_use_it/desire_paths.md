# Desire paths: the one list of what people work around

## For the founder (updated 2026-12-04)

**Plan:** go wide, then narrow. Every path below ships in a small version in one release (1.4.0, ticket
`../../execution/2026-12-04-wide-release.plan.md`) together with the tracking that shows who takes it. **Two weeks
after 1.4.0 is live**, we rank the paths by how many devices take each and how often those devices come back, and go
narrow on the best one (the "vein").

| Desire path | What we ship | Status |
|---|---|---|
| People retype a task to change it | Edit a task in place | 🔨 built in 1.4.0, not live yet |
| `#group` and `!urgent` fail on accents, other alphabets, `<...>`, capitals | Fix the tags | 🔨 built in 1.4.0, not live yet |
| People type the group heading first | A `#group` on its own makes an empty heading | 🔨 built in 1.4.0, not live yet |
| People write dates and days into tasks | A "make this a due date?" link that says it's coming, and counts clicks | 🔨 built in 1.4.0, not live yet |
| People build a second level by hand (`---`, `X: Y`) | One level of sub-items | 🔨 built in 1.4.0, not live yet |
| People retype the same items every morning | Pin a task so it comes back unticked each day | 🔨 built in 1.4.0, not live yet |
| People use tasks as notes | Turn a long task into a note | 🔨 built in 1.4.0, not live yet |
| We can't see notes, documents, drags | Track them | 🔨 built in 1.4.0, not live yet |
| We can't hear from anyone | A feedback box in the extension, saved to Firestore; replies to store reviews | 🔨 box built in 1.4.0; review replies posted 12-04 |
| People put counts on tasks (game lists, sets) | Nothing yet: watch the flag | 👀 watching |
| People use the shared wall socially | Nothing: watch (round 3 proposes reactions and an "invite a friend" button) | 👀 watching |
| Newcomers type a site name as a task, looking for Chrome's search box | Nothing yet: round 3 proposes a "go to this site?" catch | ⚪ not started |

🌱 vein (go narrow) · ✅ live, collecting · 🎫 ticketed · 🔨 built · 👀 watching · ⚪ not started · ✖ dead end

**Checkpoint:** 1.4.0 live + 14 days. Not set yet: 1.4.0 is built (with 1.3.1 in it) and waits for 1.3.0's review to end.

---

*Below the line is Claude's working detail. Same rules as `../broken_promises/issues.md`: whoever moves a row updates
it and the founder table in the same commit. New rounds add rows here; broken things also get a row in
`issues.md`.*

**Layers** (the founder's, 2026-12-04): **1** = broken on a path people already walk (fix it, and the path becomes
clearer); **2** = an improvement inferred from the path; **3** = not tied to a path. Layer 3 (exploration: the look,
playing with others, what the tab is for) has its own experiment list in `round3_2026-12-04_exploration.md`; only
the tracking of what's invisible is in 1.4.0.

**How a row moves:** open → ticketed → live (collecting) → at the checkpoint: **vein** (go narrow), **keep**
(useful, not the focus), or **dead end** (few take it, or those who do don't come back more).

**The vein test, at the checkpoint** (Mixpanel, per device, from 1.4.0's release date): for each path, devices that
took it at least once (*takers*), and the share of takers seen on 5+ days in the 14 days, against the same share for
devices that didn't. A vein has enough takers to matter (5+ devices at today's size) and a clearly higher return
share. Then read the takers' timelines one by one before deciding: counts this small mislead.

| # | Path | Layer | Who (round 1) | Points to | Signal (Mixpanel, no text) | State | Where |
|---|---|---|---|---|---|---|---|
| 1 | Retype a task to change it: reword, fix a typo, add a group or urgency | 2 | 125 likely people: 168 edits, 16 re-filings, 4 urgency, 66 duplicates within 3 min. The game student, the marketing coordinator, the cert keeper, the routine writer | Edit in place; re-file by editing the tag | `Task Edited`; `Task Added.is_retype` should fall | ticketed | `../../execution/2026-12-04-edit-task.plan.md`, in the 1.4.0 ticket |
| 2 | Tags that don't take | 1 | 72 tasks, 41 people (13 `!URGENT`, 17 `#<...>`, 8 non-Latin, ~8 cut at an accent, 15 `#2` as group) | Fix the parser | `Task Added.tag_failed` should fall to ~0 | ticketed | `../broken_promises/issues.md` #14, in the 1.4.0 ticket |
| 3 | Type the group heading first (a lone `#group` becomes a `[BLANK]` task) | 1 | 43 tasks, 13 people; the exam candidate 17 times | A lone `#group` makes an empty heading | `Group Created {empty: true}` | ticketed | 1.4.0 ticket |
| 4 | Dates, days and times in the text | 2 | 197 tasks, 74 people (44 with a clock time). The cert keeper (21 of 22), the game student (59), the marketing coordinator, the office admin | Due dates; "today / this week"; reminders later | `Task Added.has_date_like`; `Due Date Hint Shown` / `Clicked` | ticketed (painted door, founder yes 12-04) | 1.4.0 ticket |
| 5 | A second level by hand: `---` bullets, `X: Y`, `X \| Y`, `X - Y` | 2 | 263 tasks, 129 people. The office admin (64 of 109), the game student, the QA lead | One level of sub-items | `Task Added.has_sub_mark`; `Subtask Added` | ticketed | 1.4.0 ticket |
| 6 | The same items retyped every morning | 2 | 3 people strictly (same text, 3+ days); the office admin daily for 4 weeks, then left; the sales caller | Pinned items that reset each day | `Task Added.same_as_yesterday`; `Task Pinned`; `Pinned Task Reset` | ticketed | 1.4.0 ticket |
| 7 | Tasks used as notes: rules, brainstorms | 2 | 68 tasks over 80 chars, 32 people. The grammar note-taker, the marketing coordinator. A review praises the notes | Turn a task into a note; are notes found at all? | `Task Converted To Note`; `Note Opened`, `Note Edited` by devices with long tasks | ticketed | 1.4.0 ticket |
| 8 | What we can't see: notes, documents, diagram, drags between groups | 3 (tracking only) | Everyone; round 1 only sees task adds with sharing on | Nothing to build; see it | `Task Moved {between_groups}`, `Note Opened/Edited`, `Document Opened/Edited` | ticketed | 1.4.0 ticket |
| 9 | No way to hear from users | 3 | Everyone; no account, no email | Feedback form in Settings, saved to Firestore `feedback` (founder 12-04); store review replies | `Feedback Opened`, `Feedback Sent`; messages in the console | ticketed; review replies posted 12-04 | 1.4.0 ticket, piece H |
| 10 | Counts on tasks: `(2)`, sets, quantities | 2 | 46 tasks, 24 people. The game collector (current) | A counter on a task | `Task Added.has_count` | watching | — |
| 11 | The shared wall used socially: jokes, messages, role play | — | A handful; ~8% of tasks are tests or mashing. Round 3: 23 tasks by ~17 people clearly written to others; one friend group (Jan 2025) chatted by name and signature, and the longest user kept addressing them for months | Round 3's reactions (T1) and invite button (T2) | `community_enabled` on `New Tab Opened`; `Anonymous Todos Toggled` | watching | `round3_2026-12-04_exploration.md` |
| 12 | A site's name typed as a task (as if the box were Chrome's search bar) | 1 | 53 tasks, ~41 people, all in their first sitting; 1 seen on 5+ days | A "go to this site?" offer; maybe a search box | `Site Suggest Shown/Clicked` (to add) | open | `round3_2026-12-04_exploration.md`, J2 (`wall.py` section 4) |

Sources: counts from `python -I research/how_people_use_it/signals.py research/sources/firestore/data/export-2026-12-03.json`;
people from `round1_2026-12-04_individuals.md` (`profiles.py`).
