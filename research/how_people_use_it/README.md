# How people use it: who they are, what they do, and the paths they wear in

**Opened 2026-12-04.** Question from the founder: how are people actually using the extension, read one person at a
time rather than only in aggregate, and which desire paths already show? Explore-shaped: it ends in threads for him
to pick, not a build.

## Current answer (round 1)

- **Most people try it once.** Of ~1,200 likely people in the community tasks since Nov 2024, about 60 add tasks on
  more than one day (a lower bound: there's no user id, and opens and completes aren't recorded).
- **The ones who stay use it as a project board**, filing tasks under `#groups` named after projects, classes or
  life areas: a game-design student for 15 months, an exam candidate for 17, a marketing coordinator for 13 and
  still going, a certificate keeper for 5. Visits are short (1–3 tasks), with planning bursts of 5–20.
- **Desire paths, by how many people:** retyping a task to change it (no edit exists), dates and days in the text,
  hand-made second levels (`---`, `X: Y`), typing the group header first, tasks used as notes, counts on tasks,
  and daily items retyped every morning.
- **Broken along the way:** `#group` fails on accented and non-Latin names and on the hint's `<...>`, and
  `!URGENT` in capitals is ignored (row in `../broken_promises/issues.md`).
- **Now:** in November 2026 about half a dozen people added tasks, three or four of them in a way that looks like
  regular use. Mixpanel from 1.3.0 is the next look at them.

**Next (round 2):** deepen the project board first (edit in place is ticketed:
`../../execution/built/2026-12-04-edit-task.plan.md`), test "a list that knows what's due" next; ship shape flags and
missing events in Mixpanel with the edit build, read the regulars' timelines two weeks after 1.3.0, and ask users
only with the founder's go.

**Round 3 (exploration, layer 3):** a few people played with the shared wall, and the one lasting case was friends
who already knew each other; strangers rarely overlap in time, so anything live between them would be empty. Vibe,
customization and "organize or do" can't be read from the data; they're hunch rows in `desire_paths.md`, with the
round's experiments as ideas under them.

**The working list is `desire_paths.md`** (seen wants and hunches, each with its ideas) (like `../broken_promises/issues.md`): every path, its layer, its
Mixpanel signal and its state. 1.4.0 ships a small version of each (`../../execution/built/2026-12-04-wide-release.plan.md`);
the checkpoint two weeks after it picks the vein.

## Ledger

| Claim | Status | Source |
|---|---|---|
| `timestamp − id` is a per-machine clock offset usable to split people | held for the 12 people read by hand; one case (two people within 13 min, four times) unresolved | `people.py`, round 1 |
| Most people add tasks on one day only | rough: splits returning people who never repeat a word | `signals.py` |
| Long-stayers file under groups | 4 of 6 read; the 5th's tags failed (Chinese) | `profiles.py` |
| 125 people retyped a task within 3 minutes | counted; includes typo fixes and re-filings | `signals.py` |
| 74 people put a date, day or time in the text | regex count; English, Portuguese, Spanish, French words only | `signals.py` |
| Group tags break on accents, non-Latin, `<`, capitals `!URGENT` | code read + counts | `task-manager.js` `addTask`, `signals.py` |

## Open questions

- What the current regulars do between adds (opens, completes): Mixpanel after 1.3.0.
- Why the two longest users stopped (Apr and Jun 2026): only asking would tell, and there's no channel.
- Whether a date on tasks would keep people (the strongest desire path among those who stayed).

## Rounds

| Round | Question | File |
|---|---|---|
| 1 | Who uses it, read one person at a time; which desire paths show | `round1_2026-12-04_individuals.md` |
| 2 | What it could become (four directions), and cheap experiments for more data | `round2_2026-12-04_directions_and_experiments.md` |
| 3 | Exploration (layer 3): the wall, multiplayer, the look, organize or do; experiments for each | `round3_2026-12-04_exploration.md` |

**Scripts** (all read the cached export, no Firestore reads, print no task text): `people.py` (sittings and likely
people; `--dump DIR` writes text to a folder outside the repo for reading), `signals.py` (desire-path counts),
`profiles.py` (the round's people, from `profiles.json` doc ids), `wall.py` (the shared wall: occupancy, tasks written
to others, cross-person echoes, and what job people bring to the box; `--dump DIR` for reading by hand).
