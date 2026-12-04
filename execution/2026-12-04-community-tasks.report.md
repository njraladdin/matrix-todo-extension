# Keep community tasks, made safer: build report

Ticket: `2026-12-04-community-tasks.plan.md`. Built 2026-12-04 in the founder's session, version 1.3.1, not uploaded.

## For the founder

**What changes for a user:**
- The setting now reads "SHARE MY TASKS ANONYMOUSLY + SHOW OTHERS'" (still on by default).
- Tasks with an email address, a link, or words like password/PIN/OTP are never shared.
- Others can only read the last 2 days of tasks, not the whole history.
- Right-click "Add Block" / "Add Dashed Block" on the new tab now work; they never did, because the background sent
  different action names than the page listened for.
- The extension no longer asks for the `tabs` permission.

**What could break, and can it be undone:**
- **Rules:** only reads change. 1.2.3 and 1.3.0 both ask for today's tasks, which is inside the 2 days. Undo:
  publish the old rule (`allow read: if true`).
- **Menu:** now limited to the new tab page with `documentUrlPatterns` instead of hiding it via `tabs`. Chromium
  accepted all 7 items and the actions work, but a real right-click can't be automated: check it by hand.
- **Policy:** the edit is in `landing-page/public/privacy-policy.html`, not deployed.

**How I know:**
- Rules in the Firestore emulator, 11 checks passing:
  - "today" queries from UTC-14 to UTC+14 are allowed;
  - a whole-collection query and a 10-day query are denied;
  - an old doc can't be read by id, a fresh one can;
  - creating a task with a server timestamp works, and updating one is denied.
- 1.3.1 loaded in Chromium with Firestore blocked (no live reads or writes):
  - permissions are `contextMenus, identity, storage`;
  - all 7 menu items were created, and menu messages add a block and a note;
  - `New Tab Opened` has `community_enabled: true`;
  - the label fits;
  - the only console errors are the blocked Firestore calls.
- `npm run release:package` builds `release-1.3.1.zip` (26 files).
- The private-looking pattern was checked on 9 sample strings (no user text).

**What I need from you, in order:**
1. **Publish `firestore.rules`** (Firestore → Rules → paste → Publish). This closes the history download today, no
   release needed.
2. **Say go to deploy the policy.** The policy must match the extension that's live, and 1.3.1 adds the
   private-looking filter. So I deploy right before 1.3.1 is submitted. The other new lines (on by default, 2 days,
   insights) are true today.
3. **1.3.1 waits until 1.3.0 is approved.** The store won't take a new upload while a version is in review without
   cancelling it. Then: `npm run release`, Privacy tab (drop the `tabs` justification), `release:publish`.
4. While testing 1.3.1 by hand: right-click the new tab page and check that the menu shows there, and not on other
   pages.

## Not done
- Completes and deletes still don't sync (option C, not chosen).
- Old tasks aren't deleted; they're only unreadable from outside.
- No one-time notice to existing users.
- The smoke script (#11).
