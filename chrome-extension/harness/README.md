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
- `?community=1`: leave community tasks on (default off). Its Firestore traffic is still blocked.

**Nothing leaves localhost.** Requests to Mixpanel, Firestore and other Google hosts are answered locally and
recorded in `window.__log` (url and body), so a check can read what the page *would* have sent, e.g. that a
Mixpanel event carries no task text. Sign-in always comes back cancelled.

**What it can't check:** sign-in and cloud backup, the real community wall, anything in `chrome.*` beyond the stub
(storage, identity, runtime, contextMenus), and the real new-tab behaviour (focus, opening on a new tab). For those,
load the unpacked folder in Chrome (`chrome://extensions` → Developer mode → Load unpacked).

The release zip ships only `manifest.json`, `html/`, `js/`, `css/` and `icons/` (`scripts/release.js`), so this
folder never reaches users.
