# Round 3 (2026-12-04): exploration, beyond the desire paths (layer 3)

> **Since 12-04 (later):** the experiments below now live as *ideas* on rows 11–16 of `desire_paths.md` (one list:
> seen wants and hunches). This file keeps the reasoning and each idea's "confirmed if"; the list is where they move.

**Way in: explore**, applied to the founder's layer 3. Layers 1 and 2 follow paths people already walk (1.4.0 ships
them). Layer 3 is everything the data doesn't point at: the look, playing with other people, what the tab is *for*.
So the experiments here are open-ended on purpose. Each is a small, real thing people can use (or a "coming soon"
button), and what they do with it, including the workarounds they build on top, is the data.

**Is this an "exploration pass"?** Yes. The research step already has *explore* as a way in (read until you can
name threads to pick from). This is the same idea one layer out: when the data runs out, ship small open-ended
probes and read what people do with them. It's round 3 of this folder, not a new folder or a new kind of file.

**The founder's hunches, as given (12-04):** the appeal is the Matrix vibe and the simplicity; customization (colors,
and adjusting the progress-bar neon and the falling rain); someone once seemed to enjoy the other players' tasks;
a side chatroom, or more, for multiplayer; but the best users may need something more serious. Added later the same
day: the point of "fun" open features is that they're **raw material for workarounds** (in a general chat, people
might @ each other to make private rooms, or use it to keep in sync), and those workarounds show what people
actually want. And: **is the product's real job organizing what's in someone's head, rather than getting things
done?** A small toolkit (image, PDF, data tools) would test that.

## For the founder

1. **Which experiments go into the next release?** (Yours: what's in scope, and some show unbuilt features.) My
   pick, about two days of building in total, all shipped together like 1.4.0 so they're read in the same two
   weeks:
   - **A "look" panel** (color, rain amount and speed, neon glow, a calm mode with the rain off). Half a day. Tests
     whether the vibe matters, and which way: people who turn the effects *down* say simplicity; people who pick
     colors say identity.
   - **Catch a site name typed as a task** ("Go to youtube.com?"). An hour. Found in the data, not a hunch: about
     40 newcomers typed a site name as one of their first tasks, as if the box were Chrome's search bar.
   - **Reactions on the shared wall** (one tap on someone's floating task, count shown to all). A day. Tests whether
     people want to play with other people's tasks, without a chat's moderation load.
   - **Two "coming soon" buttons:** a *Tools* corner (image, PDF, timer, calculator; your toolkit hunch) and
     *Invite a friend to your board*. Two hours. Each says it's coming and counts clicks, like the due-date link you
     approved.

   If you don't answer, I'll take it as "write tickets for the look panel and the site-name catch only" (no unbuilt
   features shown, nothing new stored), and build nothing without your go.
2. **The chatroom: which shape, if any?** (Yours: it stores and shows what users write to strangers, needs a
   privacy-policy line and a way to hide abuse.) The data says a **live** chat would be empty: since June 2026 only
   14 of 210 sittings had anyone else typing within ten minutes, and most days one person or none adds a task. Three
   shapes that survive that:
   - **A message board that keeps two days** (like the wall does now), so a message waits for the next person.
     1 to 2 days to build.
   - **The same, with you in it.** You answer there as yourself. It doubles as the channel to regulars that round 2
     said we lack. Same cost, plus your time.
   - **Not yet:** run the reactions and the "invite a friend" button first, and open chat only if either shows people
     want each other. Free.
   I'd pick the third now and the second if reactions or invites show anything. Default if you don't answer: not yet.
3. **When to ship them?** Right after 1.4.0 is live (more data sooner; the 1.4.0 vein test is per path, so new
   things on other parts of the page barely disturb it) or after 1.4.0's two-week checkpoint (cleaner, two weeks
   later). I'd ship right after. Default: after the checkpoint, since that's what's planned.

**Where it stands:** the shared-wall question is answered from the data (below). Vibe, customization and the
organize-or-do question can't be answered from what we have; the experiments are how. Mixpanel has nothing yet
(98 events, all your test profiles).

---

## What the data says about playing with other people's tasks

From `wall.py` over the cached export (no Firestore reads), hand-read where marked. Founder left out as in
`signals.py`. "People" are round 1's likely people, which split returning people and offline-flushed devices.

**How the wall works (code):** while the toggle is on (the default), each new task is copied to Firestore; every open
tab shows that day's tasks floating behind the list, refreshed every five minutes. Tasks are sent once, when typed,
so ticks and deletes never show. There are no names, no replies and no reactions. Anything social on it is a
workaround.

**Your memory is right, and it's the longest user.** In late January 2025, three weeks after the game-design student
(round 1's longest user, 15 months) started, a small group of friends (at least four devices, by clock) used the
wall as a chat: one asked who else was on the app, others greeted each other by full name and signed their tasks
with their own name. That's exactly the workaround you imagined: names as @mentions, and signatures because the
wall has no authors. The game student didn't write in that exchange (different device clock) but knew the group:
eight to nine months later they addressed two of the same friends, by full name, on the wall (five tasks, Sept–Oct
2025, playful mock threats). Someone else
addressed one more person in the same style a few weeks after. January 2025 is also the wall's busiest month
(median four people a day), and both store reviews are from then. A plausible story, not a proven one: the product
spread through one friend group, who found each other on the wall.

**The rest is thin.** Of 169 tasks the pattern flagged as written to an audience (greetings, "you", questions), by
hand:

| What | Tasks | People | Notes |
|---|---|---|---|
| Clearly written to other people on the wall | 23 | ~17 | the friend group above (8), the game student (5), a three-way exchange of insults over 20 hours (3), and single lines asking how people are, asking a question back, or telling others to say hi |
| Bare greetings and "hello world" | 29 | 25 | as likely a first test as a greeting |
| Matrix role play or theme | ~45 | ~6 | one person wrote a 40-task poem in 25 minutes, opening on the Matrix; a few one-line Matrix references |
| Everything else flagged | ~70 | — | ordinary tasks that happen to say "you", questions to self |

Echoes (a task repeating a rare word of another person's task the same day): 80 pairs, and by hand only the friend
group's are replies. The rest are coincidences or one person split in two.

**Was anyone there to play with?** Rarely, and less now:

| | Value |
|---|---|
| Median people adding a task per day, Nov 2024 – May 2026 | 1 to 4 (usually 2) |
| Same, June – Nov 2026 | 0 to 1 |
| Tasks typed with nobody else's task on that day's wall yet | 1,545 of 3,992 |
| Sittings with someone else typing within 10 minutes | 181 of 1,570 (12%); since June 2026, 14 of 210 (7%) |

(The busiest "day", 58 people on 2026-01-23, is one device flushing ~55 queued tasks in the same second.)

**What this means for multiplayer:** people did play with the wall, but only a handful, and the one sustained case is
**people who already knew each other**. Strangers rarely overlap in time, so anything live between strangers would
be empty at today's size. Whatever is tried should either **wait** (messages that last days) or be **between
people who invite each other**.

**Does playing keep people?** Can't tell. People with a pattern-flagged task show on 2+ days more often (13 of 107)
than others (50 of 1,118), but people who stay longer type more tasks and so match more patterns. Of the ~17 who
clearly wrote to others, only the game student came back (that we can see).

## What else turned up

- **Newcomers type a site name into the box.** 53 tasks from 45 "people" are nothing but a site's name (a search
  engine, a video site, a social network, a chatbot; 4 of them one offline flush, so ~41). Every one was in their first sitting, and one came back on 5+
  days. The extension replaced Chrome's new tab, which has a search box and shortcuts; these people looked for them.
  It's a desire path (layer 1, an expectation the page breaks), not layer 3. Added as row 12 of `desire_paths.md`.
  Note the base rate: almost nobody comes back on 5+ days, so this doesn't show they leave *because* of it.
- **Hardly anyone asks the box for a tool.** 53 tasks name a file or tool job (PDF, photo, sheet, print, convert,
  sign...), by hand all ordinary errands (printing, signing, sending a photo to someone); none reads as wanting the
  tool on the page. Two tasks mention a timer or focus. Weak evidence against the toolkit, but people also wouldn't type a
  wish for a tool into a todo box, so the "coming soon" corner is the real test.
- **Thinking aloud:** 48 tasks from 27 people end in a question mark (habits being weighed, idea lists), on top of
  round 1's tasks used as notes (32 people) and planning bursts (132 first sittings of 5+ tasks). That fits
  "organizing what's in my head" more than "a list I tick off". But the community data never shows ticks, so it can't
  settle it.

## Organize the mind, or get things done?

Not a separate layer: two guesses about the product's one job, and every experiment serves one of them (or the
third axis, other people). What we can see leans to **organizing**: project boards, headings typed first, notes in
tasks, questions to self, planning bursts. What would show **doing**: regulars completing most of what they add,
quickly, and taking up tools. The cheapest test is already shipping: 1.4.0 tracks completes (`Task Completed`,
`age_hours`) per device. At the 1.4.0 checkpoint, compare completes to adds for the regulars. If they complete
little, the tab is a thinking surface and the experiments that matter are the look-back and the board; if they
complete a lot, tools and focus aids are worth a try.

## The experiments

Grouped by the axis they test. Cost is building time, roughly. "Watch for" is the workaround or behaviour that would
tell us more than the headline count. Every Mixpanel event sends no task text, as the privacy policy promises; the
ones that store what people write (chat, broadcast) are marked.

### Vibe

| # | Experiment | Hunch it tests | Confirmed if | Watch for | Cost |
|---|---|---|---|---|---|
| V1 | **Look panel:** color (green, amber, cyan, red, white), rain amount and speed (down to off), neon glow on the progress bar. `Look Changed {setting, value}` | The vibe is part of the appeal, and people want to make it theirs | A third or more of returning devices open it within two weeks, and changers come back on more days than non-changers | **Direction:** effects turned down or off means calm and simplicity; colors changed means identity. Settings people return to change again | Half a day |
| V2 | **Rain made of your day:** the falling code carries glyphs of what you completed today; a tick sends a burst through the rain | The vibe can reward doing, not just decorate | Completes per open rise after it ships, for the same devices | Ticking things just to see the burst (fun beats function; fine, but note it) | Half a day |

### Together

| # | Experiment | Hunch it tests | Confirmed if | Watch for | Cost |
|---|---|---|---|---|---|
| T1 | **Reactions on the wall:** tap a floating task to add a "+1" (or a glyph); the count shows for everyone. `Wall Reaction {}` | People enjoy other people's tasks and want to touch them | A fifth or more of devices that see the wall react at least once; reacting devices come back more | Tasks written *for* reactions (the audience share rising from today's ~0.5%), people reacting to their own tasks from a second device | A day (one counter field, a rules change; reads unchanged) |
| T2 | **"Invite a friend to your board"** coming-soon button. `Invite Clicked {}` | The multiplayer that keeps people is with people they know (the friend group) | Clicks from 5+ devices, and from regulars rather than first-timers | Which board they'd share (a `#project` or everything) if we later ask in the click's "coming soon" note | Two hours |
| T3 | **Two-day message board** beside the list (or `>` at the start of a line posts a message instead of a task). Stores and shows user text: policy line, report/hide button | People want to talk to whoever's there; async fits how empty the room is | Messages from 5+ devices in two weeks, and replies to each other | Exactly your workarounds: names as @mentions, "meet at 9pm", posting a task to be held to it, links | 1 to 2 days, plus moderation |
| T4 | **T3 with you in it,** answering as the founder | Same, plus: regulars will talk to the maker | Any regular writes; any thread longer than two messages | What they ask you for: that's the vein, in their words | T3 plus your time |
| T5 | **Shared crew board:** an invite code; a crew sees each other's tasks in one `#group`. Needs sign-in | Serious multiplayer: small teams and classmates running one project | Only if T2 gets clicks: crews with 2+ active members, and members coming back more than solo users | Crews used as a chat (tasks addressed to each other) rather than a board | 2 to 3 days |
| T6 | **Jack in together:** start a 25-minute session; see "3 others jacked in" (or crew members). Body-doubling | People work better with others present | Sessions started by 5+ devices; completes during sessions higher than outside | Sessions started and never finished; people coming back at the same hour | 1 day; needs presence, so likely empty unless crews exist |

### The job (organize or do)

| # | Experiment | Hunch it tests | Confirmed if | Watch for | Cost |
|---|---|---|---|---|---|
| J0 | **Read 1.4.0's completes:** adds vs completes per regular, and how old tasks are when ticked | Organize vs do | Nothing to build; read at the checkpoint | Regulars who never complete but keep adding | An hour, at the checkpoint |
| J1 | **Tools corner,** coming soon: image resize/convert, PDF merge, timer, calculator. Each click counted by tool. `Tool Clicked {tool}` | The tab is a workbench for doing | Clicks from a fifth or more of returning devices, concentrated in one or two tools | Which tool wins: timer means focus (doing), PDF/image means errands (a different product) | Two hours |
| J2 | **Site-name catch, then a search box:** a task that is just a site name offers "Go to youtube.com?"; then, if taken, a search box. `Site Suggest Shown/Clicked` | The new tab's own job (go somewhere) is part of what people need | Most shown suggestions are clicked; new installs' second-day return rises vs 1.4.0 | Regulars using the box as a launcher (pinned site tasks) | An hour; a search box half a day more (the `search` permission, checked for a warning on update) |
| J3 | **Weekly look-back:** on the first open of the week, what you finished per `#group` last week and what's been open longest | The job is organizing; people want to see where their projects stand | Opened or expanded by most regulars who see it; they come back the following week more | People editing or deleting old tasks right after reading it (the look-back as a cleanup ritual) | Half a day (the activity log already exists) |

## How I'd run it

Wide, then narrow, like 1.4.0: **V1, J2's catch, T1, T2 and J1** in one release (about two days; the founder
decisions above), read with **J0** at the same checkpoint using the same vein test (takers on 5+ devices, and whether
takers return more), then read the takers one by one. The rest wait on a result: T3 and T4 if T1 or T2 shows
anything; T5 if T2 does; T6 only with crews; V2 if V1 shows the vibe matters; J3 if J0 says "organizing".

**Honest about size:** at ~70 installs and 3 or 4 regulars, two weeks will show each experiment to perhaps 10 to 30
devices. Thresholds like "a fifth of devices" mean a handful of people. Treat them as reasons to read those people's
timelines, not as results.

**What would change the plan:** if V1's changers mostly turn effects *off*, simplicity beats vibe and V2 drops. If
T1 and T2 both get nothing, multiplayer is a story about one friend group in 2025, and chat should wait for more
users. If J1 gets clicks on one tool from regulars, that tool is worth building for real, and the "doing" side opens.

## How this run went

- **Read:** `CLAUDE.md`, the research step, this folder's README, rounds 1–2 and `desire_paths.md`; the wall code
  (`chrome-extension/js/cloud.js` community tasks, `matrix-todo.js` `renderGlobalTodos`), `matrix-bg.js` and the
  settings page (no look options exist today).
- **Ran:** `wall.py` (new, counts only; `--dump` wrote text to the scratchpad outside the repo for reading by hand).
  Mixpanel `fetch`, `events` and `props`: 98 events, all from the founder's test profiles, nothing to read yet. No
  live Firestore reads.
- **By hand:** the 169 audience-flagged tasks, the 80 echo pairs, the busiest days, and the tool and site-name
  tasks. The table counts above are mine, not the script's; the "clearly to people" row is P0068, P0651, P0657,
  P0658, P0659, P0660, P0362 (2), P0814, P0429, P0816, P0006 (2), P0853, P0859, P0756, P0000 (5), P0870, P0522 in
  `wall.py --dump`'s numbering.
- **Not checked:** the Matrix-role-play count (~45 tasks, ~6 people) is a hand estimate; whether the friend group
  had sharing off on later days (they'd be invisible); whether the `search` permission shows a warning.
- **Departures:** the step asks for one claim per round; this is an explore round across the founder's hunches, kept
  to one file. Thresholds in "Confirmed if" are my judgment, not derived. Checking pass: re-ran `wall.py` after
  adding section 4; numbers above match its output.
