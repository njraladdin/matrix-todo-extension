# Communication (1.5.0): build report

Ticket: `2026-12-04-communication.plan.md`. Built 2026-12-04 in a project thread (commit `454559a`), version 1.5.0
(includes 1.4.0, which was never uploaded), packaged (`chrome-extension/release-1.5.0.zip`, 28 files), **not
uploaded**. Rules and privacy policy written, **not published or deployed**.

## For the founder

**What changes:** a CHAT tab on the right edge of the new tab (for everyone with "Share my tasks anonymously + show
others'" on, the default) shows how many messages came in since you last looked; clicking it opens a 300px panel
with the last two days of messages from everyone, a box to write one, a random name like `AGENT-7F2` you can click to
change, and HIDE / REPORT on each message. Right-clicking a group heading offers SHARE THIS BOARD, and the chat has
INVITE A FRIEND; both say shared boards are coming and count the click.

**For users and money:** the first place users publish text to each other, so it needs you to glance at it. No money
either way; it's the test of whether talking is a vein (rows 11 and 14 of `desire_paths.md`).

**What could break, and can it be undone:**
- **Abuse or spam.** Bounded by 300 characters, one message per 5 seconds per tab, links/emails/passwords refused
  (the community-tasks filter), HIDE on each device, REPORT to you, and your deletes in the Firebase console. The
  rules can't filter words. Undo: a release without the chat, then rules back to ruleset `be6ec2c4…`; messages
  already written stay until you delete them.
- **Order matters:** if 1.5.0 reaches users before the `chat` rule is published, the panel says it couldn't load and
  every message is refused. Publish the rule first.
- **Firestore reads:** one count read per new tab (and every 5 minutes while a tab sits visible with the chat
  closed), up to 50 reads when the panel opens, then one per new message per open panel. Small next to the wall,
  which already reads all of today's tasks on every new tab.
- **What's New pops once for everyone** on update (that's how it works), so people with the setting off hear about a
  chat they can't see until they turn it on.

**How I know:** every state in the harness (the real page, with an in-memory Firestore I added so the chat can be
seen without touching live data), screenshots in the thread: unread number, open panel, sending, the 5-second
throttle, a link refused with its line, a message from "someone else" arriving live, hide, report (the feedback doc
carries only `REPORT chat <id>`), changing the name and a bad name refused, INVITE A FRIEND, the group heading menu
and its popover opening the feedback box, reload (closed, nothing unread, hidden stays hidden, your messages still on
the right), two tabs (a message sent in one shows in the other's open panel), a 900px window (the task list moves
clear of the panel), the setting off (tab and panel gone, listener closed), an empty chat, What's New. Mixpanel
payloads carry the events below and **no message text or names** (checked by decoding every payload). The rule
passed **29 of 29 tests on the Firestore emulator** with the real Firebase SDK 13.4.0, including the exact query,
listener and count the extension uses, the founder mark (only from your uid), and the old rules unchanged.

**Couldn't check:** the real Firestore (rule not published; tests ran on the local emulator, not the Rules API on the
project: no gcloud login in this session); the FOUNDER mark live (needs your sign-in); the unpacked extension in Chrome
and two real profiles (simulated with two harness tabs and writes "from someone else"); Mixpanel Live View (payloads
read from the harness instead); what happens offline beyond the "not sent yet" line.

**Decisions I took** (all below with how to undo): the ticket's six defaults, unchanged, since you didn't answer
them. The ones you might reverse: every message you send while signed in carries the FOUNDER mark (no way to post
without it); the panel starts closed on every new tab; the chat is uppercase like everything else on the page.

**Come and look before publishing:** `node chrome-extension/harness/serve.js`, open
`http://localhost:5299/?seed=demo&community=1`, close What's New, and click CHAT. Ask of it: does the panel feel like
part of the page or bolted on; is the unread number enough of a pull; is "EVERYONE, LAST 2 DAYS" clear about who can
read; right-click THESIS → SHARE THIS BOARD, is the "coming" line honest enough. Then your go for the rule and the
policy (below).

---

## The re-check

- The ticket's sources hold: `cloud.js` (`looksPrivate`, `sendFeedback`, the wall), `firestore.rules`, the privacy
  policy. The founder uid is the one Auth user in `export-2026-12-03.json` (created 2025-05-19).
- The ticket's open question, whether `limitToLast` with the rules' 2-day read passes: it does (emulator), with the
  client asking for 47 hours so a slow clock still stays inside the rule.
- The read estimate stands as arithmetic; the unread count adds one read per new tab, which the ticket allowed.
- The ticket said "build it here with you, panel first"; the coordinator asked for the build in a thread with the
  defaults, so it's built whole and comes to you to look at before anything is published.

## Pieces and decisions

| Piece | Where | Decision, and how to undo |
|---|---|---|
| A. Panel | `js/chat.js` `ChatPanel`, `css/chat.css` | Own module and stylesheet (like notes, documents). Tab on the right edge, centred; panel 300px, above the wall, below the modals, stops above the footer. Opening it shrinks the task list's right padding so the list stays clear. Starts closed on every new tab (keeps listeners few). Listener only while open; closing or turning the setting off unsubscribes |
| B. Unread | `countChatSince` (`getCountFromServer`) | One count read on load and every 5 min while closed and the tab visible; counts since the newest message you saw (`matrix-chat-seen`), within 2 days. Shows up to `50+` |
| C. Writing | `sendChatMessage` | `setDoc` on a new id (the rules see a create), so your message is known as yours at once; ids kept in `matrix-chat-mine` (last 200) put yours on the right, also across tabs. Name in `matrix-chat-handle`, `AGENT-XXX` until changed; a change applies to new messages only. Blocked messages stay in the box; a refused one is put back |
| C. Founder mark | `FOUNDER_UID` in `cloud.js`, the rule | Added automatically to every message sent while signed in as you. To post without it, sign out (or remove the line in `sendChatMessage`) |
| D. Hide, report | `matrix-chat-hidden` (last 500) | Report = hide + feedback doc `REPORT chat <id>` (no text). You find the message in Firestore → `chat` → that id |
| E. Share board | `showShareBoard` in `chat.js`; `showGroupMenu` in `matrix-todo.js` | Right-click a group heading now shows only SHARE THIS BOARD (before, it showed the page menu: add note/document/block; those are still on any empty spot). The popover's link opens the feedback box (`Feedback Opened {from: 'share_board'}`) |
| F. Rule | `firestore.rules` `match /chat/{id}` | As the ticket; also refuses `founder: false` (only `true` or absent). Not published |
| G. Policy | `landing-page/public/privacy-policy.html`, "Chat" | Public to everyone for two days with the name you choose; no account or device id; read by us; reports send the id; turn off with the same setting. Not deployed |
| H. Tracking | `chat.js` | `Chat Opened {unread: 0/1-5/6+}`, `Chat Closed {seconds_open}` (not sent when closed by turning the setting off), `Chat Message Sent {length_bucket, others_in_last_hour}`, `Chat Message Blocked {reason}`, `Chat Message Hidden`, `Chat Message Reported`, `Chat Handle Changed`, `Share Board Clicked {from, group_size}` (group only), `Share Board Feedback Opened {from}` |
| I. What's New, README | `whats-new-modal.js` (`v1-5-0-update`), `README.md`, `manifest.json` 1.5.0 | Same style as 1.4.0, with a small chat preview |
| Bundle | `scripts/firebase-entry.js`, `js/vendor/firebase.js` | Adds `orderBy`, `limitToLast`, `onSnapshot`, `getCountFromServer` (Firebase 13.4.0, same as before: the old entry rebuilds byte-identical). +7 KB |
| Harness | `harness/firebase-fake.js`, `serve.js`, `chrome-stub.js`, `seeds/demo.json`, `harness/README.md` | The harness now serves an in-memory Firestore instead of the blocked real one, shared by harness tabs; the demo seed has six chat messages and three wall tasks; `?community=1` turns the chat on over a fresh seed. Undo: drop the line in `serve.js` |

## How it ships

1. With your go: publish `firestore.rules` (adds `chat`; the rest is what's live, ruleset `be6ec2c4…`).
2. With your go: deploy the privacy policy (the "Chat" paragraph).
3. 1.4.0 was never uploaded, and 1.5.0 contains it: upload 1.5.0 instead (`npm run release` in `chrome-extension/`,
   once 1.3.0's review has ended or been cancelled). In the dashboard's Privacy tab, "personal communications" now
   applies (chat messages, as well as feedback). Then `npm run release:publish -- --confirm`.
4. Add the rows to `research/releases.md` as each step happens.

## What to watch after

From the release date, `extension_version` 1.5.0: `Chat Opened` (with `unread`), `Chat Message Sent` from 5+ devices
that aren't yours and some with `others_in_last_hour = true`; `Share Board Clicked` from 5+ devices, regulars vs
first-timers; `Chat Message Reported` (and the `REPORT chat` feedback docs). Read the chat itself in the Firebase
console now and then; it's public. Checkpoint at release + 14 days (ticket, *How we'll know it worked*).

## How this run went

- **Read:** `CLAUDE.md`, the steps' `SKILL.md` and `build.md`, the ticket, the 1.4.0 report, `cloud.js`,
  `matrix-todo.js` (wall, menus, settings toggle, other-tab sync), `settings-modal.js` `openFeedback`, `mixpanel.js`,
  `storage.js`, the CSS, the page HTML, `whats-new-modal.js`, `firestore.rules`, the policy, the harness, the Firestore
  export (Auth users only, for the uid).
- **Ran:** the bundle rebuild in a cloud container (the device has a Windows esbuild and no npm registry), after
  checking the old entry rebuilds byte-identical; the harness with Playwright and Chrome in the cloud container (the
  built-in browser pane can't reach a server started from here), one script through every state; the Firestore
  emulator with `@firebase/rules-unit-testing` (29 cases); `npm run release:package` on the device.
- **Costly or misleading:** the harness blocked Firestore, so nothing Firestore-backed could be looked at; the fake
  fixes that for next time. The repo's working tree mixes CRLF and LF; files I wrote are LF (as in the index), and the
  page HTML briefly went in as CRLF until fixed before the commit. Another thread had uncommitted changes in
  `README.md`, `desire_paths.md`, `execution/` and the steps while I worked: I committed only my own lines.
- **Departures from the build step:** no unpacked load in Chrome and no Mixpanel Live View (the lighter harness, as
  asked); rules tested on the emulator instead of the Rules API; built in one go with you absent instead of "here,
  panel first", per the coordinator. No rows in `issues.md` (this ticket came from `desire_paths.md`, rows 11 and 14,
  now marked built).

## Not done

Publishing the rule, deploying the policy, uploading: yours. Real shared boards, reactions on wall tasks, private
rooms: out of scope (ticket).
