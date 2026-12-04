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
| The steps skill reads its items from `issues.md` (it pointed at `insights-*.md` files that never existed) | fix | `.agents/skills/steps/` (`8daaa7b`) |

**Why triage happened on the spot, without a separate prioritization pass.** The nine items were easy to rank: one
blocks a promised feature (sign-in), a few are one-liners, and one is the founder's call. A separate pass is worth it
when the order isn't obvious: many issues of similar weight, issues that need data to size (how many users it hits),
or more than one item competing for a decision.

**What we chose not to bring over:** the rest of maxmemory's `the_loop/` (claims ledgers, step research, sessions
index). Not earned at this size.

**Used later?** *(open)* At the next "what's left" or "where are we", does the session answer from `issues.md`
without re-auditing? Does a new research round add rows there instead of starting its own list? Does the founder get
past "what do I do next" without stalling?
