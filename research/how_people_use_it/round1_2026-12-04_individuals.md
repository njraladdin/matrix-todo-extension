# Round 1 (2026-12-04): who uses it, read one person at a time

**Way in: explore.** The founder asked how people actually use the extension, deep on individuals rather than
overall patterns, and which desire paths already show. No decision is waiting on it, so this round ends in threads
to pick from.

## For the founder

1. **Pick what to go deeper on** (it's your call because it decides what gets built next). My order:
   - **A. Your current regulars**, the 3 or 4 people adding tasks this month (a marketing coordinator, a thesis
     student, a game collector, a Norwegian routine-writer). Once 1.3.0 is live, Mixpanel shows how often each of
     them opens a tab and completes, which the task log can't. Costs nothing; just wait about two weeks.
   - **B. "Edit a task" and "a date on a task"**, the two needs the most people work around: 125 people retyped a
     task within 3 minutes to fix it (there's no way to edit one), and 74 wrote a date, weekday or time into the
     text. Next step: a ticket for edit in place (small), and one more round on dates (what form, and whether it
     changes who stays).
   - **C. Why the long-stayers stayed and stopped.** The two who stayed longest (15 and 17 months) are students
     who filed almost every task under a project; one stopped in April, the other in June. Only asking them could say why, and we can't
     reach anyone (no account, no email).
   - **D. Nothing for now**, if you'd rather ship 1.3.0/1.3.1 first and come back with Mixpanel data.

   If I don't hear back, I'll take **A plus the edit ticket from B**, since edit is small and sits on the most
   people.
2. **One small fix I added to the issues list** (not your call, just so you know): `#group` tags break on accented
   or non-Latin names (Portuguese, Hungarian, Chinese, Korean users hit it), the `#<group_name>` hint gets typed
   literally, and `!URGENT` in capitals is ignored. It's a batch-sized fix.

**Founder, 2026-12-04:** going with the recommendation: A plus the edit ticket
(`../../execution/built/2026-12-04-edit-task.plan.md`), and next, what the product could become and cheap experiments for
more data (round 2).

**Where the research stands:** one round, from the community tasks only (no Mixpanel from real users yet: 1.3.0 is
still in review). Twelve people read closely; the counts across everyone are rough because there's no user id.

**Your reviews.** Your message carried two of the three. Both are from January 2025, the month the most people
started (several of the people below began then too). One names the sticky notes for "side notes or future tasks",
which matches what the data shows people doing *inside the task list* (below, "tasks used as notes").

---

## What was read

- The community `tasks` collection from the cached export `research/sources/firestore/data/export-2026-12-03.json`
  (4,210 tasks, 2024-11-04 to 2026-12-02). **No live Firestore reads.** It holds only tasks added while the
  community toggle was on (on by default): no completes, no deletes, no notes or documents, no new-tab opens.
- Firebase Auth and `users/`: one account, the founder's. Nothing to read.
- Mixpanel: fetched to 2026-12-04 14:05 UTC, 88 events, all from the founder's test profiles (one country, builds
  1.2.3/1.3.0/1.3.1 loaded by hand). 1.3.0 is `PENDING_REVIEW` (`npm run release:status`).
- The two store reviews in the founder's message, and the extension's code for how a task is parsed
  (`chrome-extension/js/task-manager.js` `addTask`).

## How people were told apart (no uid)

`people.py` in this folder. Each task has `id` = the device's `Date.now()` when typed and `timestamp` = Firestore's
server time, so `timestamp − id` is that machine's clock offset plus latency: it differs by seconds between machines
and drifts slowly on one. Tasks within 20 minutes with a matching offset form a sitting; sittings are joined into a
person by a shared `#group`, the same 12+ character task typed again, or two shared rare words. Then I read the
sittings and checked the twelve people below by hand (their task ids are in `profiles.json`, numbers from
`profiles.py`; no text in the repo).

**What that can't see:** a person who keeps one list and only ticks things off looks like a one-day visitor. A
returning person who never repeats a word looks like a new person. So "people" counts are an upper bound on people
and "came back" is a lower bound. The founder's own tasks are left out by what he wrote about (his freelance work,
his other projects, this extension) and his `CYCLE` groups: 197 tasks plus 21 `task-` ids.

## The people

Numbers per person are from `python -I research/how_people_use_it/profiles.py <export>`. Times are UTC.

### 1. The game-design student (Jan 2025 → Apr 2026, 15 months)

430 tasks on 103 days, 141 sittings. The longest and heaviest user, and the clearest picture of the product
working. US daytime hours (17–22 UTC).

- **How a visit looks:** opens a tab, adds 1–3 tasks (median 2), leaves. Every few weeks a planning burst of 8–20
  in a few minutes (the biggest, 20 tasks in 8 minutes, the second time they used it).
- **Groups are the whole method:** 382 of 430 tasks carry a `#group`, one per project or class (their own game,
  a club project, each course, freelance art, job hunting). New groups appear each semester; the game project's
  group runs the full 15 months. Used `#BACKLOG` once it existed.
- **Dates live in the text:** 59 tasks carry a due date or weekday ("due" plus a date, a meeting time), typed again
  each time the date moved.
- **Retypes to fix:** adds a task, then adds it again seconds later with the group added, the wording fixed, or
  `!urgent` added. Once typed `!URGENT` in capitals, which didn't take, and retyped it in lowercase.
- **Wanted sub-groups:** in the first week typed `project | area | task` by hand to get a second level.
- **Plays with the public wall:** a handful of tasks address named people as if they'd see them, which suggests
  friends also had the extension.
- **Rhythm follows the school year:** 81 tasks in September 2025, nothing from June to early August 2025. Last task
  2026-04-30, at what looks like the end of the final semester (a final presentation). Whether they stopped using
  it, stopped sharing, or moved machines can't be told.

**Unresolved:** four times, a task in this student's course vocabulary was typed within 13 minutes of the exam
candidate's (#2) Portuguese tasks, with matching clock offsets. Either one shared computer or one bilingual person.
Treated as two people here.

### 2. The exam candidate (Jan 2025 → Jun 2026, 17 months)

96 tasks on 35 days; visits every 5–6 days (median), with a 174-day gap (Nov 2025 → Apr 2026). Portuguese.
Preparing for Brazilian military academy entrance exams.

- **What it holds:** topics to study or prove (math theorems, physics), practice exams to sit, and later a daily
  "today" list.
- **Groups as headers:** 80 of 96 grouped, and **17 times typed a group on its own first** (it becomes a task
  called `[BLANK]`), then the tasks under it. They're building a heading, then filling it. Groups moved from
  subjects ("to prove", "practice exams") to a single "today" bucket in 2026.
- **Urgent a lot:** 22 tasks marked `!urgent`, mostly practice exams.
- Tried to put a date in a group (`#29/04`), which became group "29".

### 3. The marketing coordinator (Oct 2025 → now)

131 tasks on 28 days, still active (last traced 2026-11-25; a task on 12-02 reads like theirs). Weekday US
working hours: 97 of 131 tasks on a Tuesday or Wednesday. The most important current user.

- **Work and life on one list:** work items for an industrial supplier (campaign emails, a customer portal,
  event follow-ups, a weekly internal newsletter), mixed with errands, job applications and a course.
- **Planning sittings:** median 3 tasks, up to 21. Used work/personal groups in Oct 2025 and Apr 2026 (25 tasks),
  then mostly stopped.
- **Days in the text:** prefixes tasks with the day they're for ("Wed task: ...") and writes send dates into them.
- **Notes split into tasks:** in one sitting wrote a campaign brainstorm as five consecutive "tasks" (a name to
  think of, the concept, what it includes...). The list is their notepad too.
- `!URGENT` at the start of a task, which didn't take (category stayed normal).

### 4. The office admin (Jan–Feb 2025, 4 weeks)

109 tasks on 23 days, almost every weekday for a month (Jan 9 to Feb 7, 2025), then gone. US office hours.

- **A daily ritual:** each morning retypes the same three or four standing items (clear yesterday's docket, the
  daily journal, the partner's admin day), then that day's case reports.
- **Bullets by hand:** 64 of 109 tasks carry a manual sub-item mark, nearly always a leading `---`. No groups at
  all.
- Clock times typed into tasks for appointments.
- **What it says:** the product had no way to keep standing daily items, so they were rebuilt every morning. Four
  weeks of that, then nothing.

### 5. The certificate keeper (Jul–Dec 2025, 5 months)

22 tasks on 9 days, every two weeks or so. Night hours UTC.

- **The list is a renewal calendar:** each task is a system name plus its SSL certificate or license expiry date,
  under two groups (certificates, licences). When one renews, they add the next date.
- 21 of 22 carry a date. They re-filed a few between the two groups by retyping.
- **What it says:** the clearest "I need a due date and a reminder" case. They built one out of task text.

### 6. The thesis student (Nov 2026, current)

14 tasks on 2 days, Hungarian, engineering thesis (measurements, figures, literature review, an English
transcript). 11 grouped under a thesis group and a university group, both plain-ASCII names, so the accent bug
below didn't touch them. A planning-burst user: 5 tasks in 2 minutes, then 9 in 11 minutes three days later, on
two machines (clock offsets 20 s apart).

### 7. The routine writer (13 Nov 2026, one day, current)

55 tasks in 4 sittings on one day, Norwegian. Wrote out a whole daily routine: meals, reading news, talking to an AI,
learning to code, checking security alerts, relaxing away from the PC, plus several rewordings of one item in a row
(retyping as editing). Not seen again since (three weeks), but the export ends Dec 2. Ticking things off wouldn't
show.

### 8. The game collector (26 Nov → 1 Dec 2026, current)

42 tasks in 6 sittings over 3 days, evenings and late night. The list is a **checklist for a video game**: items to
catch or collect, many with a count in brackets, `-------` lines as section dividers, and materials with numbers.
14 tasks carry a quantity. Two other players used it the same way in 2026 (in-game quests).

### 9. The grammar note-taker (Nov 2024 → Sep 2025, on and off)

18 tasks on 7 days (15 in their first three weeks, 3 more ten months later), Portuguese. **Not tasks at all:**
grammar rules written out as full sentences, one per "task", 8 of them over 80 characters. Studying for an exam,
using the new tab as flashcards. The notes feature was committed Nov 24, 2024, twelve days after they started.

### 10. The bid-document product manager (Mar 2025 → Jan 2026)

26 tasks on 7 days, Chinese, every few weeks to months. Work items for a product that parses tender documents.
**Tried `#` groups in Chinese on two days (7 tasks); every one failed** (the `#` and the name stayed in the text).
Then stopped trying.

### 11. The Korean researcher (9 Mar 2026, one sitting)

7 tasks. Typed a Korean group name inside the hint's angle brackets, `#<...>`, copying the input's hint literally;
it failed three times (the brackets, and Korean letters, both break the tag). Then an English one, `#READ`, which
worked. Four tries in two minutes to get a group.

### 12. The sales caller (Apr 2025, 3 days)

16 tasks. A daily call plan (new leads, follow-ups, transferred leads) plus self-care items (drink water, a break at
a set hour, a reward). The same plan typed again each day.

### Short sketches (one sitting each, not traced further)

- A QA lead (Spanish) wrote a whole test plan as `module - check` tasks in 10 minutes: a second level again.
- Someone logged workout sets by adding the same task six times (one per set).
- Several people wrote to the audience: Matrix-themed role play, letters one per task to spell a word, jokes.
  About 8% of all tasks are tests or keyboard mashing (324 tasks; `signals.py`).

## Across everyone (rough: `signals.py`, 3,900 tasks of 1,167 "people")

- **Most come once.** 1,162 of 1,225 "people" add tasks on a single day. Only 63 show on 2+ days, 16 of them over a
  span of 90+ days. Median sitting: 1 task. Caveat above: these split returning people.
- **First sittings are planning sessions:** 132 people's first sitting had 5+ tasks.
- **Groups are for projects and life areas, not time:** 587 grouped tasks (53 people) name a project or subject,
  197 (60) a life area (work, personal, school), 73 (18) a time or status bucket like today or backlog. Of the 59
  people with 10+ tasks, 23 used groups. Of the six read here who came back over 5+ months, four used groups; a
  fifth (Chinese) tried and the tag failed; the sixth kept notes, not tasks.

## Desire paths

Ranked by how many people, then by how much it shaped the people who stayed.

| # | What people do | How many | Who, above | What it points to |
|---|---|---|---|---|
| 1 | **Retype a task to change it**: fix a typo, add a group, add urgency, reword | 125 people (168 edits, 16 re-filings, 66 straight duplicates, all within 3 min) | 1, 3, 5, 7 | Edit a task in place (there's no way to now); move a task to a group after the fact (dragging between groups exists since May 2025; this data can't show drags) |
| 2 | **Put a date, day or time in the text** | 197 tasks, 74 people (44 tasks with a clock time) | 1, 3, 4, 5 | A due date or a "for which day" field. The certificate keeper's whole use is this |
| 3 | **Build a second level by hand**: `---` bullets, `X: Y` prefixes, `X \| Y`, `X - Y` | 263 tasks, 129 people | 1, 4, the QA lead | Sub-tasks or sub-groups (the founder's own task list had "add sub tasks" in Dec 2024) |
| 4 | **Make the heading first**: type only `#group`, then the tasks | 43 tasks, 13 people | 1, 2 | A way to create a group (or section) before it has tasks |
| 5 | **Retype standing items every day** | 3 people with the same text on 3+ days by the strict measure; two read closely did it daily for weeks | 4, 12 | Recurring or pinned daily items. Few people, but it's what the office admin's month was made of |
| 6 | **Use tasks as notes**: rules, formulas, brainstorm lines | 68 tasks over 80 characters, 32 people | 3, 9 | Notes exist; these people either didn't find them or want notes *in* the list |
| 7 | **Counts on tasks**: `(2)`, sets, quantities | 46 tasks, 24 people | 8 | Quantity or a repeat counter; checklists for games |
| 8 | **Tags that don't take** | 72 tasks, 41 people | 1, 3, 6, 10, 11 | Bugs, not wishes: see below |

**Tags that don't take** (`signals.py`; the code is `task-manager.js` `addTask`: `/#([\w-]+)/`, `includes('!urgent')`):
- `#` before a non-Latin or accented name: `\w` is ASCII only, so Chinese and Korean groups fail (8 tasks, 3
  people) and accented ones are cut at the first accent (Portuguese subject names, a Portuguese "tomorrow"; the
  script's count of 8 includes one false hit I found by hand).
- The input's hint `#<group_name>` typed with its brackets: 17 tasks, 7 people (and 18 tasks used the hint's words
  or `NORMAL`/`URGENT` as the group name).
- `!URGENT` in capitals, or `!UR`: 13 tasks, 10 people. The check is case-sensitive.
- A number after `#` in the text ("assignment #2") becomes the group: 15 tasks, 5 people.

Added to `research/broken_promises/issues.md` as one batch-sized row.

## Threads worth going deeper on

1. **Current regulars, with Mixpanel (A above).** What I saw: 3–4 people adding tasks in November 2026, the
   marketing coordinator for over a year. Decision it serves: whether the product is a daily tool for anyone now,
   and what they do between adds (completes, opens per day). Cost: wait for 1.3.0 and read `timeline` per device.
   Retyping should show there as `Task Added` twice within a minute, often with a `Task Deleted`; no build needed.
2. **Edit in place (desire path 1).** 125 people. Decision: ticket it. Small, no product question; worth a ticket
   now. Moving a task between groups by retyping (16 pairs) would go with it.
3. **Dates on tasks (desire path 2).** 74 people, and the two clearest long-term uses (certificates, coursework)
   are date-driven. Decision: whether to add a date and what it does (sort, highlight, reminder). One more round
   before a ticket: how other new-tab todo extensions do it and how it breaks there, and a Mixpanel flag for
   "date-like text" to count it going forward.
4. **Why the long-stayers stopped (C above).** Two students, 15 and 17 months, stopped in April and June 2026.
   Decision: none yet; only asking users would answer it, and there's no channel to them. Parked unless the
   founder adds a way to reach users (feedback link, review prompt).

Sub-tasks (3) and recurring items (5) are real but each rests on few people read closely; they can ride on 2 or 3.

## How this run went

- **Read:** `CLAUDE.md`, `README.md`, the steps skill (`SKILL.md`, `research.md`), `broken_promises/README.md` and
  `issues.md`, `releases.md`, the community-tasks ticket (its numbers on writes and the heavy user), the friction
  log, the tool READMEs, the task parsing and tracking code, and the 1.2.3 sandbox code (to confirm `timestamp` is
  `serverTimestamp()` and `id` is `Date.now()`, which the clock-offset method rests on).
- **Ran:** `people.py`, `signals.py`, `profiles.py` (in this folder), all over the cached export; `mixpanel_cli.py
  fetch` and `events`; `npm run release:status`. Read the per-person dump (written to the session scratchpad, not
  the repo).
- **Couldn't:** tell a quiet user from a gone one (no opens or completes in this data), tie anyone to a store
  review, or confirm the two-students-one-computer case. Mixpanel has no real users yet.
- **Departures:** the step file says to email threads after an explore; I also added one row to `issues.md`
  (the friction log asks rounds to add rows there rather than keep their own list). `profiles.json` keeps doc ids
  so the per-person numbers can be re-run without keeping anyone's words in the repo.
- **Checking pass:** re-ran `signals.py` and `profiles.py` after the last change to each and took every number in
  this file from those outputs. It changed: the failed-tag split (the first version counted 72 failed tags as
  mostly `!urgent`; it's 13 `!urgent`, the rest `#`); the game student's and exam candidate's totals (the
  rare-word linker had pulled in other people's sittings; their profiles use the linker without it); the grammar
  note-taker (a word match had pulled in one of the exam candidate's sittings: 26 → 18 tasks, groups 8 → 0); the
  thesis student (I had them hitting the accent bug; the script's hit was a false one); and "every long-stayer
  used groups", which was wrong.
