# Harness: look at the real new tab page without installing the extension

For changes that need eyes (layout, menus, the add box), not for every change. It serves this folder on localhost
and puts `chrome-stub.js` in front of the page's own scripts, so the real files run as a plain page in any browser,
including Claude's built-in browser pane. No build and no copies: edit a file, reload.

```
node chrome-extension/harness/serve.js
```

Then open `http://localhost:5299/`. Query options:

- `?reset=1`: start from an empty profile (once per tab: reloading keeps what you did since; open a new tab or change the value, e.g. `?reset=2`, to start over).
- `?seed=demo`: load `seeds/demo.json` (invented tasks with groups, urgent and done items). Add a seed file for a
  case you look at often.
- `?community=1`: community tasks and the chat on (default off; it also overrides a fresh seed's setting).
  `?seed=demo&community=1` shows the wall and a chat with six messages.

**Nothing leaves localhost.** `serve.js` answers `js/vendor/firebase.js` with `firebase-fake.js`, an in-memory
Firestore kept in this browser's `localStorage`: harness tabs share it, so a second tab (opened *without* `?seed` or
`?reset`, which would wipe it) writes messages the first one sees live. `__fakeFirestore.add('chat', { text, handle })`
in the console adds a message from "someone else". Every write is in `window.__log` as `firestore-write`. Requests to
Mixpanel and Google hosts are answered locally and recorded in `window.__log` (url and body, base64 for Mixpanel), so
a check can read what the page *would* have sent, e.g. that a Mixpanel event carries no task text. Sign-in always
comes back cancelled. The fake doesn't check the Firestore rules: test those on the emulator or the Rules API.

**What it can't check:** sign-in and cloud backup, the real community wall and chat (rules, other people), anything in `chrome.*` beyond the stub
(storage, identity, runtime, contextMenus), and the real new-tab behaviour (focus, opening on a new tab). For those,
load the unpacked folder in Chrome (`chrome://extensions` → Developer mode → Load unpacked).

The release zip ships only `manifest.json`, `html/`, `js/`, `css/` and `icons/` (`scripts/release.js`), so this
folder never reaches users.
