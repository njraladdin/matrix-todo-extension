# Communication (1.5.0): a chat beside the list, and a "share this board" button that says it's coming

From `research/how_people_use_it/desire_paths.md` rows 11 (people play with strangers on the shared wall) and 14
(hunch: people want to share the tab with people they know). Reasoning and evidence:
`research/how_people_use_it/round3_2026-12-04_exploration.md` (T1–T4, T2). Founder, 2026-12-04: start with the
communication pair, a live chat ("not just play") and the invite click; a chat is the simplest test of talking.
Written 2026-12-04. **Status: built 2026-12-04 (commit `454559a`, 1.5.0), not published; report beside this file.** Goes on top of 1.4.0 (built, not uploaded).

## For the founder

**What changes for a user:** a **CHAT** tab on the edge of the new tab. Clicking it opens a narrow panel with the
last two days of messages from everyone who has the extension, newest at the bottom, and a box to write one. Each
message shows a handle (a random one like `AGENT-7F2` until you change it). A message can be hidden for yourself or
reported. Separately, right-clicking a group heading offers **SHARE THIS BOARD**, and the chat's header has
**INVITE A FRIEND**; both say shared boards are coming and count the click.

**Why the pair works:** they split the question "talk with whom?". The chat tests strangers; the share button tests
people you already know. Round 3's one lasting case was a friend group, so I expect the share button to say more
than the chat, and that's fine: an empty chat is a result too.

**What to expect, honestly:** since June 2026 only 7% of sittings had anyone else typing within ten minutes
(`wall.py`). That's why the chat keeps two days and is read like a board: a message waits for the next person. At
~70 installs, most messages in the first weeks may be tests or yours. The chat is also the first place users
publish text to each other, so it needs you to glance at it.

**Your decisions** (my default in brackets; say a word to change any):
1. **Names:** a random handle per device that people can change [yes], fully anonymous, or ask for a name first.
   The friend group signed their tasks with names, so let people pick one.
2. **You in the chat:** your messages carry a FOUNDER mark, allowed only for your signed-in account by the rules
   [yes]. It turns the chat into the channel to regulars we don't have, and gives the room someone to talk to.
3. **Shown by default:** the CHAT tab shows for everyone with "Share my tasks anonymously + show others'" on (the
   default), closed until clicked [yes]. Turning that setting off hides the chat too.
4. **Links and emails:** blocked in messages, like community tasks [yes]. Keeps spam and private details out.
5. **Moderation:** "hide" (just for you) and "report" (sends a feedback doc naming the message); you delete from the
   Firebase console [yes]. No automatic hiding.
6. **Publishing:** new Firestore rules for a `chat` collection and one privacy-policy line. Both need your go before
   the release, like feedback did.

**What could break, and can it be undone:** abuse or spam in the chat (bounded: 300 characters, the client
throttle, your deletes; rules can't filter words). Firestore reads: the panel reads at most 50 messages when opened,
then one read per new message while it's open; a few thousand reads a day at today's size, against the free 50,000
shared with the live product. Undo: a release that removes the tab, and the rules set back to the ruleset before;
messages already written stay in Firestore until deleted.

**Needs your eyes:** yes, everything is visible. Build it here with you, panel first.

**Money:** none. It's data on whether talking is a vein.

---

## What a fresh builder needs to know

- **The wall today** (`chrome-extension/js/cloud.js` *community tasks*, `matrix-todo.js` `loadGlobalTodos`,
  `renderGlobalTodos`): tasks float in the background from 30% of the width rightwards, refreshed every 5 minutes
  with `getDocs`. The chat must not cover the task list, and floating tasks may sit behind the panel.
- **Feedback (1.4.0)** is the pattern to copy for writing anonymous docs: `sendFeedback` in `cloud.js`, its rule in
  `firestore.rules`, its line in `landing-page/public/privacy-policy.html`, its row in `research/releases.md`.
- **`looksPrivate`** in `cloud.js` already blocks emails, links and password words for tasks: reuse it for messages
  (decision 4), and tell the writer why a message didn't send.
- **Firestore rules and queries:** a list query is only allowed if its constraints imply the rule. Query with
  `where('created', '>', now - 2 days)`, `orderBy('created')`, `limitToLast(50)`, as the tasks query does with
  `timestamp`.

## The pieces

| Piece | Size | Notes for the builder |
|---|---|---|
| **A. Chat panel** | half a day | A CHAT tab on the right edge; click toggles a narrow panel (about 300px, full height, Matrix style). Messages: handle, text, time ago; your own on the right. A box at the bottom; Enter sends. Listener (`onSnapshot`) only while the panel is open; closing it unsubscribes. Hide and report on hover. Reload, two tabs and narrow windows must work. Off entirely when the community setting is off (decision 3). |
| **B. Unread mark** | 1 h | While closed, the tab shows how many messages arrived since you last opened it. Use one cheap check on page load (a count aggregation, about 1 read, or `getDocs` with a `limit(1)` newest-first query and compare with a stored time); no listener while closed, and no polling faster than the wall's 5 minutes. |
| **C. Writing** | 1 h | `addDoc(collection(db, 'chat'), { text, handle, created: serverTimestamp() })` in `cloud.js`. Text 1–300 chars, trimmed; `looksPrivate` blocks it with a short line; one message per 5 seconds per tab. Handle: random `AGENT-XXX` stored in `localStorage` on first open, editable by clicking it (1–20 chars, letters, digits, `-_`). Founder mark (decision 2): add `founder: true` only when signed in as the founder; the rules decide. |
| **D. Hide and report** | 1 h | Hide: store the message id locally, don't render it. Report: `sendFeedback` with the text `REPORT chat <docId>` (no message text copied), then hide it. |
| **E. Share-this-board button** | 1–2 h | Right-click a group heading → SHARE THIS BOARD; the chat header → INVITE A FRIEND. Both show: "Shared boards are coming. Thanks, that tells us you want them." plus an optional link "tell us who you'd share it with" that opens the 1.4.0 feedback box. Nothing else happens. |
| **F. Rules** | 30 min | In `firestore.rules`: `match /chat/{id}`: `allow read` if `resource.data.created > request.time - duration.value(2, 'd')`; `allow create` if keys `hasOnly(['text','handle','created','founder'])` and `hasAll(['text','handle','created'])`, text a string of 1–300, handle a string of 1–20, `created == request.time`, and `founder` absent or (`founder == true` and `request.auth.uid` is the founder's uid: the one Auth user from before 1.3.0, `users[0].uid` in `research/sources/firestore/data/export-2026-12-03.json`); `allow update, delete: if false`. Test on the Rules API test endpoint before the founder publishes, as was done for feedback. |
| **G. Privacy policy** | 15 min | A "Chat" paragraph: messages you send in the chat are public to everyone using the extension for two days, with the handle you choose; they're stored in Firestore and read by us; don't post private information; you can turn the chat off with the "Share my tasks anonymously" setting. Deploy before the release (founder's go). |
| **H. Tracking** | 1 h | Below. |
| **I. What's New 1.5.0, README** | 30 min | Same style as earlier entries. |

## Tracking (piece H)

Through `trackEvent`. **No message text, no handles.**

- `Chat Opened {unread}` (count bucket: 0, 1–5, 6+), `Chat Closed {seconds_open}`.
- `Chat Message Sent {length_bucket, others_in_last_hour}` (whether another handle wrote in the hour before: a rough
  "reply" flag computed on the device), `Chat Message Blocked {reason: 'private' | 'throttle'}`.
- `Chat Message Hidden`, `Chat Message Reported`, `Chat Handle Changed`.
- `Share Board Clicked {from: 'group' | 'chat', group_size}` and `Share Board Feedback Opened`.
- `community_enabled` on `New Tab Opened` already says who can see the chat.

## How we'll know it worked

- **As a user sees it** (harness, `node chrome-extension/harness/serve.js`, `?seed=demo`, plus the loaded extension
  in two Chrome profiles): the tab with an unread number; the panel with messages from the other profile within a
  few seconds; a link refused with its line; hide and report; the share-board popover from a group heading. Screenshot
  each for the founder.
- **The numbers it should move** (rows 11 and 14 of `desire_paths.md`, read at the checkpoint, release + 14 days):
  - Talking with strangers holds if `Chat Message Sent` comes from **5+ devices** that aren't the founder's, and some
    messages have `others_in_last_hour = true` (people answering each other). `python
    research/tools/mixpanel/mixpanel_cli.py count --event "Chat Message Sent" --since <date>`.
  - Sharing with people you know holds if `Share Board Clicked` comes from **5+ devices**, more from regulars (seen on
    5+ days) than first-timers.
  - Read the chat itself in Firestore for the workarounds (names as @mentions, plans to meet, tasks posted to be held
    to them). Counts and categories only in research files, never quotes.
  - Do chatters come back more? The vein test from `desire_paths.md`.

## Out of scope

- Real shared boards (row 14, T5): only if the share button gets clicks.
- Reactions on wall tasks (row 11, T1): next if the chat is quiet but the wall gets looked at.
- Private rooms, direct messages, notifications: watch whether people build them by hand first.

## How this run went

Written in the thread with the founder present (the ticket step followed here, not as an agent). Read: round 3,
`desire_paths.md`, `firestore.rules`, the privacy policy, `cloud.js` (community tasks, feedback), the wall code in
`matrix-todo.js`, `research/releases.md`, and the 1.4.0 ticket for format. Nothing run; the 7% comes from `wall.py`
(round 3). Not checked: whether `limitToLast` with the rules' read condition passes on the Rules API (piece F's
test does that), and the read estimate, which is arithmetic from ~70 installs each opening the panel a few times a day (at most
50 reads each), not a measurement.

## Build notes (2026-12-04)

Built in a project thread, the founder's six decisions taken at their defaults (he asked to build without answering
them). Chunks: (1) Firebase bundle gains `orderBy`, `limitToLast`, `onSnapshot`, `getCountFromServer`; (2) `chat.js`
panel, unread count, writing, hide/report, share-board popover, wired into `matrix-todo.js`; (3) an in-memory Firestore
for the harness so the chat can be looked at; (4) rule, policy paragraph, What's New, README, version. Re-check: the
sources hold; piece F's open question (does `limitToLast` pass the 2-day read rule) passes on the Firestore emulator
(the client asks for 47 hours, for slow clocks). Decisions and evidence: `2026-12-04-communication.report.md`.
