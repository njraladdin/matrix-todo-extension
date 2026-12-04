# Community tasks: keep, fix or remove

Issue `research/broken_promises/issues.md` #5 (audit `round1_2026-12-04_audit.md` §2b, §2c). Written 2026-12-04 by the
ticket step. **Status: decided and built** (report: `2026-12-04-community-tasks.report.md`).

## For the founder

**Your call (12-04):** "keep it, make it a bit more secure. let's get this done quickly". Read as option B, minimal:

- Rules: anyone can read only the last 2 days of tasks (the extension shows today's).
- The toggle says it shares: "SHARE MY TASKS ANONYMOUSLY + SHOW OTHERS'". It stays on by default, and there's no
  one-time notice (kept quick).
- Tasks that look private (an email address, a link or domain, password/PIN/OTP) are never shared.
- The policy says the setting's name, that it's on by default, that only 2 days are readable, and that you read the
  tasks for insights.
- Mixpanel `New Tab Opened` carries `community_enabled`.
- Folded in #9 (background script, `tabs` permission). Ships as 1.3.1 after 1.3.0 is approved.

Not done: completes and deletes still don't sync (option C), and old tasks aren't deleted.

---

## What I found so far

### The numbers (export `research/sources/firestore/data/export-2026-12-03.json`, counts only)

Scripts: `ct1.py` to `ct6.py` in the session scratchpad (may be cleared). Each is a few lines of Python over the
export's `tasks` list. Rerun with `python -I <script> research/sources/firestore/data/export-2026-12-03.json`.

- **Writes:** 4,210 docs, 2024-11-04 to 2026-12-02.
  - 2025: 2,421, about 200 a month (range 58 to 295).
  - 2026 Jan to Aug: 86 to 213 a month. Then Sep 50, Oct 26, Nov 129 (57 of those on Nov 13), Dec 1-2: 26.
  - Last 90 days: 219, about 2.4 a day.
- **What a user sees.** Only tasks from today (local day) are shown. 171 of the roughly 760 days had none. In
  Oct 2026, tasks came in on 7 days. So most days the background shows nothing, or 1 to 9 tasks.
- **Completions never sync.** 1 of 4,210 is marked completed. Deletes never reach Firestore, and the rules don't
  allow them.
- **Distinct users.** There's no uid, so these are lower bounds and rough signals:
  - Sessions (tasks no more than 15 min apart): 50 to 130 a month in 2025, 9 to 47 a month from Jul to Nov 2026.
  - People who use `#group` tags, linked when two groups appear in the same session: 2 to 9 a month. Over the two
    years, 9 of them were active on 5 or more days. 24% of tasks have a group.
  - **One heavy user wrote about 700 tasks (17%)**, on 150 days from Dec 2024 to Jul 2026, active 13:00 to
    02:00 UTC (probably the Americas). This is **not the founder**: his commits fall at 00 to 14 UTC, and only 5 of
    the heavy user's 150 days fall on his 20 commit days.
  - Non-Latin scripts point to at least 6 more people: Cyrillic (3 days), CJK (13 days), Hangul, Arabic, Greek,
    Georgian.
  - **Best guess: about 5 to 15 people writing in a typical 2025 month, and about 3 to 8 now.** The store has about
    70 installs (audit; not re-checked).
- **The founder's share.** 21 tasks have `task-<uuid>` ids, which only his unreleased dev build makes (`generateId`,
  commit `5375722`, 2026-03-28; 1.2.3 is `db40a48`, 2025-07-08). They're from Mar 28 to Apr 2, 2026. Anything he
  typed on 1.2.3 can't be told apart.
- **What's in them** (regex counts; I didn't read individual tasks): 3 contain an email address, 24 a URL or
  domain, and 9 the words password, PIN or OTP.

### The product today (1.2.3 live, 1.3.0 in review, same behaviour)

- **On by default:** `loadData('globalTodosEnabled', true)` (`chrome-extension/js/matrix-todo.js:101`). It was the
  same in 1.2.3 (`git show db40a48:js/matrix-todo.js | grep -n globalTodosEnabled`, line 110). Nothing tells a new
  user about it.
- **The toggle says "show", not "share":** the label is `SHOW ANONYMOUS TODOS`
  (`chrome-extension/html/matrix-todo.html:39`). The README calls it "Fellow Hackers' Tasks", and the policy calls it
  the "community tasks" setting.
- **Each new task goes out while the toggle is on.** `addTask` → `addCommunityTask(task)` writes `{id, text
  (upper-cased, group tag and !urgent removed), completed:false, category, group, timestamp}` (`js/cloud.js:165`,
  `js/matrix-todo.js:668`). Toggle, delete, clear completed and group moves send nothing. In 1.2.3 they sent
  messages the sandbox dropped. In 1.3.0 that code is gone.
- **Reads:** on each new tab, one query for today's docs, plus every 5 minutes for each tab left on the new-tab
  page (`js/matrix-todo.js:107-109`, `js/cloud.js:173`). Text is rendered with `textContent` (safe).
- **Rules** (`firestore.rules`, published 12-04): `tasks` **read: anyone, the whole collection**, not just today.
  Create-only, text up to 500 characters, fixed shape. Update and delete are denied to every client, including the
  founder's. So the full 4,210-task history since Nov 2024 can be downloaded by anyone with the project id, which
  ships in the extension.
- **Privacy policy** (`landing-page/public/privacy-policy.html`, live since 12-04, same as `dist/`):
  - **Accurate:** text is sent with no account or device id, today's tasks are shown, it can be turned off in
    Settings, and earlier tasks stay in the list.
  - **Not accurate or missing:**
    - (a) No setting is called "community tasks"; the UI says "SHOW ANONYMOUS TODOS".
    - (b) It doesn't say the setting is on by default.
    - (c) It says "shared list" and "today's tasks are shown", but the whole list is publicly readable.
    - (d) It doesn't say the founder reads the tasks for insights. He did: the export was used to estimate usage in
      the sign-in ticket.
- **Mixpanel** (from 1.3.0): only `Anonymous Todos Toggled {enabled}`. No event carries whether community tasks are
  on: `setContextProvider` in `js/mixpanel.js` is never called. So we won't see what share of users have it on, or
  whether it does anything for retention.
- **Firestore read cost: unmeasured.** Cloud Monitoring's `document/read_count` returned "Permission denied" for the
  gcloud login. Each new tab with the toggle on costs at least 1 read, plus today's count (now about 2 to 7). Every
  idle new-tab page re-reads every 5 minutes. The free quota (50k reads a day) is shared with backups.
  - My arithmetic, unmeasured: 70 users × 30 tabs × 3 docs ≈ 6k a day, plus idle tabs (12 an hour × 3 docs × hours
    left open). That's fine at today's size, but it grows with users × idle tabs × tasks per day.

### The parts

| Part | Kind | Where it goes |
|---|---|---|
| Two years of users' tasks (4,210, some with emails, URLs, "password" words) are downloadable by anyone, not just shown for a day | **Owed to users.** We can't reach anyone (no uid), so what's owed is closing it. The founder's call: stop-gap now? | Founder, first. A rules change limiting reads to recent tasks, or denying them, needs no store release, and both 1.2.3 and 1.3.0 should survive it (builder verifies in the rules emulator). |
| Keep, fix (sync completes/deletes) or remove? | **One choice with numbers** that the rest hangs on | Founder's decision (options and costs below) |
| The toggle says "show" but also shares; on by default; no notice | **Broken against what we promise** (the UI label) | This ticket, if keep or fix. Removing it makes it moot |
| Policy: setting name, default, public history, use for insights | **Broken against what we promise** (the policy must stay accurate) | This ticket, with whichever option. The wording is the founder's |
| Completions and deletes never reach Firestore | Broken against what we'd promise if we keep it. Today's display only shows today, so the visible effect is small; the real effect is that "delete" never deletes | This ticket, only if **fix** |
| Do users value seeing others' tasks? | **Research question** (not answerable now) | `issues.md` new row, only if keep. First data: `Anonymous Todos Toggled` after 1.3.0 |
| No Mixpanel property says whether community tasks are on | **Gap in what we can see**, inside the question above | Same row: add `community_enabled` to `New Tab Opened` |
| Firestore read cost unmeasured | Gap, inside the keep decision | Same row, or the founder reads Firestore Usage in the console (free) |

### The options, with cost

| | What changes for a user | Build | Undo |
|---|---|---|---|
| **A. Remove** | The floating tasks are gone. Nothing they type leaves the device unless they sign in | 1 to 2 h: `cloud.js` 2 functions, `matrix-todo.js` toggle/load/render/interval, HTML toggle, CSS, README, policy paragraph, store Privacy tab. Rules: deny `tasks` create and read, which can be published today. 1.2.3/1.3.0 clients fail quietly (caught, console error, empty background). Store release (1.3.1) | Rules: instantly. Code: another release. Deleting old docs can't be undone (except re-importing the export) |
| **B. Keep, made honest** | The toggle says it shares, e.g. "SHARE MY NEW TASKS ANONYMOUSLY + SHOW OTHERS'", plus a one-time notice. Optionally off by default | About half a day: label, notice, policy (name, default, use for insights), rules limiting reads to recent tasks (can go today), optional TTL deleting docs older than N days. Store release | All reversible, except a TTL deletion |
| **C. Fix (sync completes/deletes)** | B, plus completing or deleting a task updates or removes it from the shared list | 1 to 2 days on top of B. Rules can only let the writer edit if each install has an identity (Firebase anonymous auth), which contradicts the policy's "no device identifier" unless reworded. Map local id → doc id; toggle, delete, clear completed, group moves. The 4,210 old docs stay unowned | Release; anonymous accounts stay in Auth |
| Flip the default to off (with B) | New installs don't share | Minutes | Easy. Expect writes to drop to near zero, and so does the feature |

Insight angle: once 1.3.0 is live, Mixpanel `Task Added` (`text_length`, `has_group`, `task_count`) replaces
community tasks as the usage signal. Their remaining insight value is the task **text** (what people use the app
for). Keeping that needs policy point (d).

### Rest of the chunk (#9, #11)

- **#9** (`background.js` copy-paste; `tabs` permission only for menu visibility): different code, one way to fix
  it. It stays a **batch** small fix. If this ticket ends in a store release (A, B and C all do), #9 can ride the
  same release as a separate commit. Removing `tabs` also drops its install warning, and removing a permission
  never disables users.
- **#11** (no check before shipping): stays its own row, not folded in. `chrome-extension/scripts/release.js`
  `package` now fails on missing or remote scripts in HTML (lines 101-108), which covers the #2 kind of failure
  (a 404 script). It doesn't catch runtime failures like #1 (sign-in throwing at runtime) or console errors, so #11
  is smaller but still open. Whichever option is chosen, its release is the next one that a smoke script would
  check.

## How this run went

- **Read:** `.claude/skills/steps/ticket.md` and `SKILL.md`, `issues.md`, `scratchpad.txt`, the round-1 audit, the
  sign-in plan and report, `releases.md`, `friction_log.md`, `README.md`, `firestore.rules`, the privacy policy, and
  the community-task code in `js/cloud.js`, `js/matrix-todo.js`, `js/task-manager.js`, `js/id.js`,
  `html/matrix-todo.html`, `js/mixpanel.js`; `release.js` checks; `background.js`.
- **Ran:**
  - 6 small read-only Python scripts over the export (counts, dates, ids, regex counts; no text printed);
  - `git log` for versions and when `generateId` arrived;
  - `npm run release:status` (read-only: 1.2.3 published, 1.3.0 `PENDING_REVIEW`);
  - one Cloud Monitoring API call (no Firestore reads), which was denied.
- **No live Firestore reads.** No writes anywhere except this file.
- **Couldn't check:**
  - the real Firestore read volume (Monitoring permission);
  - whether a time-limited read rule accepts both clients' "today" query (needs the rules emulator);
  - the store's current install and user count;
  - which tasks are the founder's on 1.2.3.
- **Departures:** stopped at the parts (check-in) as the step file says, since the item is a decision plus several
  parts. `issues.md` is untouched until the ticket exists.
