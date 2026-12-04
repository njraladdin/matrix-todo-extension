# Friction log

**Where working on this project got stuck, and what we changed so the next time is easier.** Borrowed from
`maxmemory/research/the_loop/closing_out/log.md`, without the rest of that folder.

**Add an entry** when the founder stalls, is unsure what to do next, or the same thing has to be worked out twice.
**Append only, newest last.** Fill in *Used later?* when a later session shows whether the change helped. If it
didn't, say so and add a new entry rather than editing the old one.

---

## 1. Dec 4: a list of issues and no clear next move

**What we faced.** The first research round (`broken_promises/`) ended in nine issues of very different sizes: a
one-line path fix, a day of auth work, a product decision about community tasks. The founder didn't know what to do
next: prioritize? fix auth? ticket everything, or some things? He felt overloaded, and he wants a setup that makes
the next pass easier rather than a decision made once.

**What we changed, and where:**

| What | Kind | Where |
|---|---|---|
| One standing list of what's broken, in priority order, with a state per row (open, decide, ticketed, batch, fixed, wontfix) | system | `issues.md` (`8daaa7b`) |
| Triage rule: anything touching sign-in, data or the store, or with more than one fix, gets a ticket; one-fix small things are batched into one "small fixes" build with no ticket; product choices go to **decide** first | rule | Top of `issues.md` |
| The list lives outside any round folder, because rounds come and go and the list spans them all | choice | `issues.md`; `broken_promises/README.md` points to it |
| The steps skill reads its items from `issues.md` (it pointed at `insights-*.md` files that never existed) | fix | `.claude/skills/steps/` (`8daaa7b`) |

**Why triage happened on the spot, without a separate prioritization pass.** The nine items were easy to rank: one
blocks a promised feature (sign-in), a few are one-liners, and one is the founder's call. A separate pass is worth it
when the order isn't obvious: many issues of similar weight, issues that need data to size (how many users it hits),
or more than one item competing for a decision.

**What we chose not to bring over:** the rest of maxmemory's `the_loop/` (claims ledgers, step research, sessions
index). Not earned at this size.

**Used later?** *(open)* At the next "what's left" or "where are we", does the session answer from `issues.md`
without re-auditing? Does a new research round add rows there instead of starting its own list? Does the founder get
past "what do I do next" without stalling?

---

## 2. Dec 4: the tracker showed the founder Claude's bookkeeping

**What we faced.** Asked for an at-a-glance status, we added an *At a glance* block to `issues.md` that listed issue
numbers per state ("covers #1, #3, #4, #6, #7..."). The founder had to read and decode it. What he wanted was "how
much of this is done", at a glance; which issue sits in which ticket is detail the agent needs, not him.

**What we changed, and where:**

| What | Kind | Where |
|---|---|---|
| A founder section at the top of `issues.md`: one progress line (done of total, one emoji per issue) and three plain lines: now, waiting on you, next. No issue numbers | system | `issues.md` |
| A divider; everything below it is Claude's working detail (rows, ticket mapping, states, sources) | rule | `issues.md` |
| Ticket and build steps update the founder section, not a numbers block | fix | `.claude/skills/steps/ticket.md`, `build.md` |

Borrowed in spirit from maxmemory (*For the founder* on top, Claude's detail under it; emoji status keys from its
`status.md` files), without a separate status file.

**The general rule this suggests:** anything the founder reads at a glance is written in his words (progress,
what's happening, what he owes), never in the agent's identifiers. If a file serves both, his part goes on top,
above a line.

**Correction, same day (founder):** the emoji line plus now / waiting / next was too thin. He reads tables best and
wants every item with its status; the now / waiting / next lines were things Claude had already handled, not things
for him to track. Replaced with a table: one row per issue in plain words, a status emoji and word, plus the done
count. So the rule is *his words and his granularity*: each item, not a summary of items.

**First read (founder, same day):** "looks good", and it felt like the friction was tackled. A weak signal: one
read, right after the change, with nothing yet moving through the table.

**Used later?** *(open)* Next time he looks at `issues.md`, can he say where things stand from the top section alone,
without asking or reading the table? Do the steps keep the emoji line in sync with the rows?

---

## 3. Dec 4: the first release took several round trips

**What we faced.** Getting 1.3.0 out needed steps in four places (Google Cloud consent screen, Firebase console, the
store dashboard, the landing page), and they had a hidden order. The store's identity/storage justification fields
only appear after a package with the new manifest is uploaded, so the founder couldn't fill the Privacy tab first.
Claude's two outward steps (site deploy, store upload) were blocked by its permission mode until the founder said
them in his own words. `firebase deploy` failed because the CLI is logged in as an account without access to the
project. Brand verification and the 100-user cap looked like blockers and weren't.

**What we changed, and where:**

| What | Kind | Where |
|---|---|---|
| The release order: deploy policy → upload draft (`npm run release`) → fill Privacy tab → submit (`release:publish -- --confirm`) | how-to | `releases.md` header + the sign-in report's *How it ships* |
| Store upload/status/submit from the command line, same service account as maxmemory | tool | `scripts/release.js`, `npm run release*` |
| Landing page in this repo, deployable from here | system | `landing-page/` |
| Firebase CLI account has no access; Hosting deploys go through the gcloud login | trap | `releases.md` row 12-04 13:33 |
| A release is "in review" until `release:status` says PUBLISHED; the founder table shows ⏳ | rule | `issues.md` |

**Not captured:** a release checklist file. One release isn't enough to know which steps repeat; the store/consent
setup was one-time.

**Used later?** *(open)* At the next release: does it go upload → Privacy tab → submit without the founder hitting the
missing-fields wall? Does the session ask once, up front, for the outward steps ("deploy and upload?") instead of
being blocked one at a time?

---

## 4. Dec 4: the repo didn't say where anything lives

**What we faced.** After a day of work the root held the extension's files, a landing page folder, research, tickets,
an old `reports/` folder, a stale checklist, and step prompts in `.agents/`, a folder Claude Code doesn't read. The
issues list sat at `research/` top level although it came from one research round. The founder asked for a light
cleanup.

**What we changed, and where:**

| What | Kind | Where |
|---|---|---|
| Extension moved into `chrome-extension/`, like maxmemory; `landing-page/` kept its name (it's a marketing + policy site, not an app like maxmemory's `webapp/`) | system | repo root, `README.md` *Repository layout* |
| Issues list moved into the round it came from | choice (founder) | `research/broken_promises/issues.md` |
| Step prompts moved to where Claude Code finds skills | fix | `.claude/skills/steps/` |
| A short `CLAUDE.md`: where status, steps, releases and friction live | system | `CLAUDE.md` |
| March data review folded into the round as round 0; `project.md` (old done-list) removed; `README.md` back to UTF-8 | cleanup | `research/broken_promises/` |

**Open question this reopens:** entry 1 put the list outside any round because it "spans rounds". With it inside
`broken_promises/`, a later round on a different question (desire paths) would start its own list. Fine while there's
one round; revisit when a second round produces issues.

**Used later?** *(open)* Does a new session find the issues list and steps from `CLAUDE.md` without being told?

## 5. Dec 4: every visual check started a browser from scratch

**What we faced.** Checking the page by eye meant a fresh Playwright script that loaded the unpacked extension in
Chromium: three throwaway probes for sign-in alone, each slow, and the community wall and Mixpanel were live from
them. The 1.4.0 release is almost all visible changes. The founder asked for maxmemory's kind of harness, then found
even a real Chrome too heavy and asked for Claude's own browser.

**What we changed, and where:**

| What | Kind | Where |
|---|---|---|
| A local server that serves the real page with a stub for `chrome.*` and blocks Mixpanel and Firestore (logged to `window.__log`); invented seed tasks; opened in the built-in browser pane | system | `chrome-extension/harness/` (its `README.md` says what it can't check) |
| The 1.4.0 ticket's checks use it for the visual pieces; Chrome only for sign-in, dates and two tabs | choice | `execution/built/2026-12-04-wide-release.plan.md` *How to check* |

**Used later?** *(open)* Does the 1.4.0 build use it, and does it catch anything a code read wouldn't?
