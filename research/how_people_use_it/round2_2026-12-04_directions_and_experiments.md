# Round 2 (2026-12-04): what it could become, and cheap ways to see more

**Way in: check an idea**, the founder's: with data this thin, what could the product become, and which cheap
experiments would show more of the desire paths? Built on round 1's people and counts; nothing new was queried.

## For the founder

1. **Should we ask users anything directly?** (Yours: it's contacting users and what we show them.) The cheapest
   real signal is words from the few regulars, and today there's no way to reach anyone. Options:
   - **Reply to your three store reviews** asking what they use it for. Free, today, public; I'm not sure reviewers get
     notified, and an answer after two years is unlikely.
   - **A feedback link** (email or a form) in Settings and the What's New box. About an hour, nothing pops up.
   - **A one-time question for regulars** (after someone has added tasks on 7 different days), one line, easy to
     dismiss. About half a day, plus a privacy-policy line if answers are stored in Firestore (a mailto or form link
     needs none).
   I'd do the first two now and the third once Mixpanel shows who the regulars are. If you don't answer, I'll take
   it as "replies and link, yes; prompt, not yet", but I won't post or ship anything without your go.
2. **A "coming soon" button for due dates?** (Yours: it shows users something that doesn't exist yet.) When a task's
   text contains a date, show a small "make this a due date?" link; clicking it says it's coming and counts the
   click. Tells us whether dates are wanted before building them. Half a day. If you'd rather not show unbuilt
   things, skip it: the counting in experiment 1 below gives a weaker version for free.
3. **No decision needed** for the rest: the Mixpanel additions (experiments 1 and 2) ride in the next release with
   the edit-task build, and I'll read the regulars' timelines (your pick A) two weeks after 1.3.0 goes live.

**Where it stands:** two rounds, no new data yet. The directions below are hypotheses from twelve people; the
experiments are how to test them.

**Your answer to round 1, as recorded:** Founder, 2026-12-04: go with the recommendation, A (watch the regulars in
Mixpanel after 1.3.0) plus a ticket for editing a task in place (written:
`execution/built/2026-12-04-edit-task.plan.md`); then this step.

---

## What it could become

Each direction is one kind of person from round 1, what they built out of the product, and what the product would
be if it were built for them. Ordered by how much evidence, and whether the people who stayed fit it.

### 1. A project board on the new tab (the core today)

**Who:** the game-design student (15 months, 382 of 430 tasks grouped), the exam candidate (17 months, builds a
heading then fills it), the marketing coordinator (13 months), the QA lead's test plan. 53 likely people named
groups after projects or subjects.
**What they built by hand:** groups as projects, a second level (`---`, `X: Y`, `X | Y`: 129 people), headings made
first (13 people), retyping to fix or re-file (125 people).
**What it would be:** groups you can create, rename and collapse; tasks you can edit and move; one level of
sub-items. Still one screen, still the new tab.
**Why first:** it's what the long-stayers already do, so it deepens use for people who stay rather than betting on
new ones. Edit-in-place is its first piece (ticketed).

### 2. A list that knows what's due

**Who:** the certificate keeper (21 of 22 tasks are a date), the game student (59 tasks with a due date), the
marketing coordinator (tasks prefixed with the day they're for), the office admin (clock times). 74 likely people
typed a date, day or time.
**What it would be:** a date on a task, read from what people already type ("fri", "9/14", "due dec 10"), shown as
"today / overdue / this week" and sorted by it. Reminders are a step further (a notification permission, and a
background alarm).
**Why second:** the strongest pull among people who stayed, but the biggest build, and the form is open (just
sorting? a today view? reminders?). Needs experiment 1's counts and ideally experiment 4 before a ticket.

### 3. Today's routine

**Who:** the office admin retyped three or four standing items every morning for four weeks, then left; the sales
caller retyped a call plan each day; the Norwegian routine writer listed a whole day. Few people (3 with identical
text on 3+ days), but it's exactly where someone gave up.
**What it would be:** pinned items that come back unticked each morning.
**Why third:** small to build, evidence thin. Worth it if experiment 1 shows more daily retyping than the
community tasks can see.

### 4. A scratchpad that's also a list

**Who:** the grammar note-taker (rules as tasks), the marketing coordinator's brainstorm split across tasks, 32
people with 80+ character tasks. A store review praises the sticky notes "for side notes or future tasks".
**What it would be:** nothing new, maybe: notes already exist. The question is whether these people never found
them. Experiment 2 answers it.

### Not directions

- **Checklists for games and workouts** (counts in brackets, one task per set): real and current, but niche.
- **The shared wall:** people perform to it (jokes, role play, messages to friends). It's the product's oddest
  feature and some people clearly enjoy it, but nothing in the data says it keeps anyone.
- **Money:** none of these is a paid product at ~70 installs. If one becomes one, it's 2 (dates and reminders are
  what people pay other todo apps for), but that's an opinion, not something this data shows.

## Experiments: cheap ways to see the desire paths

Each says what it tells us, its rough cost, and what it needs. All Mixpanel ones send **no task text**, which the
privacy policy promises ("We never send the content of your tasks..."), so they need no policy change.

| # | Experiment | What it tells us | Cost | Needs |
|---|---|---|---|---|
| 1 | **Shape flags on `Task Added`**, computed on the device from the text, sent as true/false: `has_date_like`, `has_sub_mark` (`---`, `X: Y`), `group_only` (`[BLANK]`), `tag_failed` (a `#` or `!urgent` left in the text), `has_count`, `is_retype` (90%+ like a task added or deleted in the last 3 minutes), `same_as_yesterday` (identical to a task added on an earlier day) | How common each desire path is **per device**, and whether people who do it come back more (join with `New Tab Opened` days). Replaces the regexes over community tasks, and sees people with sharing off | 2 to 3 h; one helper next to `addTask`, reusing round 1's patterns (`signals.py`) | Next release (ride with edit-task) |
| 2 | **Track what's untracked:** `Task Moved` (drag, `between_groups`), `Group Created` (first task in a new group), `Note Opened`/`Note Edited` | Whether people find drag-between-groups and notes, before building around them (direction 1's re-filing, direction 4) | 1 h | Next release |
| 3 | **Read the regulars' timelines** (your pick A): opens per day, adds vs completes, `Task Completed.age_hours` | Whether it's a daily tool for anyone, and how long tasks live | Nothing to build; an hour of reading 2 weeks after 1.3.0 is live | 1.3.0 published |
| 4 | **"Coming soon" due-date link** on tasks with a date in the text (decision 2) | Demand for dates, measured by clicks per person who sees it | Half a day | Your go; it shows an unbuilt feature |
| 5 | **Feedback link** in Settings and What's New (mailto or a form) | Words from whoever cares enough, at no interruption cost | 1 h | Your go (decision 1) |
| 6 | **One-time question to regulars** after 7 days with tasks: "What would make this more useful?" | Words from exactly the people round 1 says matter | Half a day, plus a policy line if answers go to Firestore | Your go; best after 3 shows who they are |
| 7 | **Reply to the store reviews** asking how they use it | Maybe one or two long-time users' words | 10 minutes | Your go; it's public, under your name |
| 8 | **Re-run the community-task scripts monthly** (`people.py`, `signals.py`) | Whether new people show the same paths, for free | Minutes | Nothing (1.3.1's policy says you read them) |

**Order I'd run them:** 7 and 8 now; 1 and 2 in the edit-task release; 3 two weeks after 1.3.0; then 4 or 6
depending on what 1 shows about dates.

**What would change the plan:** if experiment 1 shows dates on a large share of tasks among devices that come back,
direction 2 moves first. If notes turn out unopened (2) by the people who write long tasks, a note-from-task button
beats any new feature. If regulars complete almost nothing (3), the product is a planning surface more than a todo
list, and directions 2 and 3 matter less than 1.

## How this run went

- **Read:** round 1 and its scripts' outputs, the privacy policy's analytics paragraph
  (`landing-page/public/privacy-policy.html`), the tracked events in `chrome-extension/js/*.js` (to list what's
  untracked: drags, groups, notes opened), and the task code for the edit ticket.
- **Ran:** nothing new. Every number here is quoted from round 1 (`signals.py`, `profiles.py`) and not re-run.
- **Departures:** the step asks for one claim per round; this round is the founder's broader ask (directions plus
  experiments), kept to one file. Also wrote the edit-task ticket (the ticket step's file, done here).
