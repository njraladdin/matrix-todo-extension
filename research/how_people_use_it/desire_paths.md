# Desire paths: the one list of what people want (seen in the data, or a hunch)

## For the founder (updated 2026-12-04)

**Plan:** go wide, then narrow. Every path below ships in a small version in one release (1.4.0, ticket
`../../execution/built/2026-12-04-wide-release.plan.md`) together with the tracking that shows who takes it. **Two weeks
after 1.4.0 is live**, we rank the paths by how many devices take each and how often those devices come back, and go
narrow on the best one (the "vein").

**How to read it:** each row is something people want. **Seen** rows come from the data (people already work around
it); **hunch** rows come from exploration (your ideas, round 3) and have no evidence yet. Each row lists **ideas**,
ways to serve it. An idea we ship always goes out with its tracking, so shipping it *is* the experiment; there's no
separate experiment list. To plan a release, pick ideas off rows; the ticket is written from those.

| Want | Ideas (✓ = built) | Status |
|---|---|---|
| People retype a task to change it | ✓ Edit a task in place | 🔨 built in 1.4.0, not live yet |
| `#group` and `!urgent` fail on accents, other alphabets, `<...>`, capitals | ✓ Fix the tags | 🔨 built in 1.4.0, not live yet |
| People type the group heading first | ✓ A `#group` on its own makes an empty heading | 🔨 built in 1.4.0, not live yet |
| People write dates and days into tasks | ✓ A "make this a due date?" link that says it's coming, and counts clicks · real due dates · a today / this week view · reminders | 🔨 built in 1.4.0, not live yet |
| People build a second level by hand (`---`, `X: Y`) | ✓ One level of sub-items | 🔨 built in 1.4.0, not live yet |
| People retype the same items every morning | ✓ Pin a task so it comes back unticked each day | 🔨 built in 1.4.0, not live yet |
| People use tasks as notes | ✓ Turn a long task into a note | 🔨 built in 1.4.0, not live yet |
| We can't see notes, documents, drags | ✓ Track them | 🔨 built in 1.4.0, not live yet |
| We can't hear from anyone | ✓ A feedback box in the extension · ✓ replies to store reviews | 🔨 box built in 1.4.0; review replies posted 12-04 |
| People put counts on tasks (game lists, sets) | A counter on a task (not yet: watch the flag) | 👀 watching |
| A few people play with strangers on the shared wall (greetings, jokes, a friend group chatting by name) | A live chat beside the list (your pick for the first test, 12-04; shows the last two days so it isn't empty) · reactions on wall tasks · you answering in the chat | 🎫 chat ticketed (1.5.0), with you in it by default |
| Newcomers type a site's name as a task, looking for Chrome's search box | The task becomes a link item: an open control on hover, a plain click still ticks it (your idea, 12-04) · a search box | ⚪ not started; still thinking |
| *Hunch:* the Matrix look is part of the appeal, and people want to make it theirs | A look panel (color, rain amount, neon glow, rain off) · rain made of what you finished today | 💭 hunch |
| *Hunch:* people want to share the tab with people they know (the friend group hints at it) | A "share this board" button that says it's coming · a shared board for a crew · working side by side for 25 minutes | 🎫 button ticketed (1.5.0), with the chat |
| *Hunch:* people want to *do* things from the tab, not only list them | A "Tools" corner that says it's coming (image, PDF, timer, calculator) | 💭 hunch; the data leans against |
| *Hunch:* the tab's job is organizing your head, so people want to see where their projects stand | Quick stats: a GitHub-style activity grid and tasks per `#group` (your idea, 12-04; replaces the weekly look-back) · paste a list to add one task per line · faint "open · last touched" marks on group headings, stale ones dimmed | 🎫 ticketed (1.5.0) |

🌱 vein (go narrow) · ✅ live, collecting · 🎫 ticketed · 🔨 built · 👀 watching · 💭 hunch, no evidence yet · ⚪ not started · ✖ dead end

**Open question, read at the checkpoint:** do regulars complete what they add (the tab gets things done) or mostly
add and arrange (it organizes their head)? 1.4.0 tracks completes; the answer moves the last two hunches.

**Checkpoint:** 1.4.0 live + 14 days. Not set yet: 1.4.0 is built (with 1.3.1 in it) and waits for 1.3.0's review to end.

---

*Below the line is Claude's working detail. Same rules as `../broken_promises/issues.md`: whoever moves a row updates
it and the founder table in the same commit. New rounds add rows here; broken things also get a row in
`issues.md`.*

**Layers** (the founder's, 2026-12-04): **1** = broken on a path people already walk (fix it, and the path becomes
clearer); **2** = an improvement inferred from the path; **3** = not tied to a path (exploration). Layer 3 rows are
**hunches** (state `hunch`) until a shipped idea shows takers; round 3 (`round3_2026-12-04_exploration.md`) has the
reasoning and the "confirmed if" for each idea (its ids V1, T1... are noted in *Points to*).

**Words:** a *row* is a want. *Ideas* are ways to serve it (*Points to*). An idea becomes an *experiment* simply by
shipping with the row's signal; rounds find rows, this list holds them, tickets pick ideas off them.

**How a row moves:** hunch or open → ticketed → live (collecting) → at the checkpoint: **vein** (go narrow), **keep**
(useful, not the focus), or **dead end** (few take it, or those who do don't come back more).

**The vein test, at the checkpoint** (Mixpanel, per device, from 1.4.0's release date): for each path, devices that
took it at least once (*takers*), and the share of takers seen on 5+ days in the 14 days, against the same share for
devices that didn't. A vein has enough takers to matter (5+ devices at today's size) and a clearly higher return
share. Then read the takers' timelines one by one before deciding: counts this small mislead.

| # | Path | Layer | Who (round 1) | Points to | Signal (Mixpanel, no text) | State | Where |
|---|---|---|---|---|---|---|---|
| 1 | Retype a task to change it: reword, fix a typo, add a group or urgency | 2 | 125 likely people: 168 edits, 16 re-filings, 4 urgency, 66 duplicates within 3 min. The game student, the marketing coordinator, the cert keeper, the routine writer | Edit in place; re-file by editing the tag | `Task Edited`; `Task Added.is_retype` should fall | ticketed | `../../execution/built/2026-12-04-edit-task.plan.md`, in the 1.4.0 ticket |
| 2 | Tags that don't take | 1 | 72 tasks, 41 people (13 `!URGENT`, 17 `#<...>`, 8 non-Latin, ~8 cut at an accent, 15 `#2` as group) | Fix the parser | `Task Added.tag_failed` should fall to ~0 | ticketed | `../broken_promises/issues.md` #14, in the 1.4.0 ticket |
| 3 | Type the group heading first (a lone `#group` becomes a `[BLANK]` task) | 1 | 43 tasks, 13 people; the exam candidate 17 times | A lone `#group` makes an empty heading | `Group Created {empty: true}` | ticketed | 1.4.0 ticket |
| 4 | Dates, days and times in the text | 2 | 197 tasks, 74 people (44 with a clock time). The cert keeper (21 of 22), the game student (59), the marketing coordinator, the office admin | Due dates; "today / this week"; reminders later | `Task Added.has_date_like`; `Due Date Hint Shown` / `Clicked` | ticketed (painted door, founder yes 12-04) | 1.4.0 ticket |
| 5 | A second level by hand: `---` bullets, `X: Y`, `X \| Y`, `X - Y` | 2 | 263 tasks, 129 people. The office admin (64 of 109), the game student, the QA lead | One level of sub-items | `Task Added.has_sub_mark`; `Subtask Added` | ticketed | 1.4.0 ticket |
| 6 | The same items retyped every morning | 2 | 3 people strictly (same text, 3+ days); the office admin daily for 4 weeks, then left; the sales caller | Pinned items that reset each day | `Task Added.same_as_yesterday`; `Task Pinned`; `Pinned Task Reset` | ticketed | 1.4.0 ticket |
| 7 | Tasks used as notes: rules, brainstorms | 2 | 68 tasks over 80 chars, 32 people. The grammar note-taker, the marketing coordinator. A review praises the notes | Turn a task into a note; are notes found at all? | `Task Converted To Note`; `Note Opened`, `Note Edited` by devices with long tasks | ticketed | 1.4.0 ticket |
| 8 | What we can't see: notes, documents, diagram, drags between groups | 3 (tracking only) | Everyone; round 1 only sees task adds with sharing on | Nothing to build; see it | `Task Moved {between_groups}`, `Note Opened/Edited`, `Document Opened/Edited` | ticketed | 1.4.0 ticket |
| 9 | No way to hear from users | 3 | Everyone; no account, no email | Feedback form in Settings, saved to Firestore `feedback` (founder 12-04); store review replies | `Feedback Opened`, `Feedback Sent`; messages in the console | ticketed; review replies posted 12-04 | 1.4.0 ticket, piece H |
| 10 | Counts on tasks: `(2)`, sets, quantities | 2 | 46 tasks, 24 people. The game collector (current) | A counter on a task | `Task Added.has_count` | watching | — |
| 11 | The shared wall used socially: jokes, messages, role play | 3 | A handful; ~8% of tasks are tests or mashing. Round 3: 23 tasks by ~17 people clearly written to others; one friend group (Jan 2025) chatted by name and signature, and the longest user kept addressing them for months. Strangers rarely overlap (7% of sittings since June 2026), so nothing live | **Live chat** (founder 12-04, the first test of talking): Firestore listener on a `chat` collection, shows the last 2 days (otherwise empty: T3's point), a hide/report control, a privacy-policy line; listener reads count against the shared quota, so cap messages loaded. Then reactions (T1); the founder in the chat (T4) | `community_enabled` on `New Tab Opened`; `Anonymous Todos Toggled`; `Chat Opened`, `Chat Message Sent`; `Wall Reaction` | built (chat), 1.5.0, not released | `../../execution/built/2026-12-04-communication.plan.md`; `round3_2026-12-04_exploration.md` |
| 12 | A site's name typed as a task (as if the box were Chrome's search bar) | 1 | 53 tasks, ~41 people, all in their first sitting; 1 seen on 5+ days | **Link item** (founder 12-04): a task that is a site name or URL gets an open control on hover (and a small mark), plain click still ticks; then a search box (J2) | `Link Item Shown`, `Link Item Opened` (to add) | open | `round3_2026-12-04_exploration.md`, J2 (`wall.py` section 4) |

| 13 | Make the look their own | 3 | Hunch (founder 12-04). No look options exist today, so no data | Look panel: color, rain amount and speed, glow, rain off (V1); rain made of today's completes (V2) | `Look Changed {setting, value}`; direction (effects down = simplicity, colors = identity) | hunch | round 3, V1–V2 |
| 14 | Share the tab with people they know | 3 | Hunch, with one hint: the Jan 2025 friend group (row 11) | "Invite a friend" coming-soon button (T2); a crew's shared `#group`, needs sign-in (T5); 25-minute sessions side by side (T6) | `Share Board Clicked`, by regulars vs first-timers | built (button), 1.5.0, not released | `../../execution/built/2026-12-04-communication.plan.md`; round 3, T2, T5, T6 |
| 15 | Do things from the tab (a workbench) | 3 | Hunch (founder 12-04). Leans against: 53 tasks name a file or tool job, all ordinary errands; 2 mention a timer (`wall.py` section 4) | "Tools" coming-soon corner (J1); build the tool that wins | `Tool Clicked {tool}` | hunch | round 3, J1 |
| 16 | See where their projects stand (the tab organizes their head) | 3 | Hunch. Leans for: project boards (rows 1, 3, 5), notes in tasks (row 7), 48 question tasks by 27 people, planning bursts (132 first sittings of 5+ tasks) | **Quick stats** (founder 12-04, replaces J3's weekly look-back): an activity grid by day and tasks done / open per `#group`, built from the activity log the extension already keeps (`activity-log.js`, shown today in Settings → Activity history), so regulars see their history on day one. First, read completes vs adds at the checkpoint (J0) | `Task Completed` vs `Task Added` per regular; `Stats Opened`; `Tasks Pasted` | ticketed | `../../execution/2026-12-04-projects-stand.plan.md`; round 3, J0 |

Sources: counts from `python -I research/how_people_use_it/signals.py research/sources/firestore/data/export-2026-12-03.json`;
people from `round1_2026-12-04_individuals.md` (`profiles.py`).
