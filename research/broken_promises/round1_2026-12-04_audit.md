# Audit, 2026-12-04

Read-only pass after the extension sat untouched since July 2025. Nothing here is fixed yet.
Earlier review: `data-handling-review-2026-03-28.md` (its ID, date-key and stale-pointer findings are fixed in `5375722`; the two below marked *still open* are not).

## 1. Auth: broken by design, fixable

**What happens.** Clicking "Sign in with Google" returns:

> `auth/operation-not-supported-in-this-environment` ... "web storage must be enabled"

Reproduced today by loading the unpacked extension in Chromium and sending `loginWithGoogle` to the sandbox.

**Why.** All Firebase code runs in `html/sandbox.html`, a manifest *sandbox* page. Sandboxed pages get an opaque (`null`) origin, so they have no localStorage/IndexedDB, and the sandbox CSP (`sandbox allow-scripts`) doesn't allow popups either. Firebase Auth's `signInWithPopup` needs both, so it can never work there. Even if it did, the session couldn't persist across new tabs. (Firebase Auth shows exactly one sign-in ever, yours on 2025-05-19, during development.)

The sandbox exists only because MV3 blocks loading Firebase from the gstatic CDN in normal extension pages. That CDN load is itself a Chrome Web Store risk (remotely hosted code).

**Not a Chrome limitation.** Firebase documents a supported path for MV3 extensions ([Authenticate with Firebase in a Chrome extension](https://firebase.google.com/docs/auth/web/chrome-extension)):
- Bundle Firebase (v10.8+) into the extension instead of loading it from the CDN, and import auth from `firebase/auth/web-extension`.
- Get a Google token with `chrome.identity` (`getAuthToken` in Chrome, or `launchWebAuthFlow` to also cover Edge/Brave), then `signInWithCredential(GoogleAuthProvider.credential(null, token))`.
- Needs: `identity` permission, an OAuth client for the extension ID, and a small bundler step (esbuild). The sandbox iframe and all the `postMessage('*')` plumbing go away.

Estimate: a focused day, mostly OAuth console setup and testing with the store extension ID.

## 2. Other broken things

| # | What | Where | Effect |
|---|---|---|---|
| 2a | Matrix rain background never loads: script path is `matrix-bg.js` but the file is `js/matrix-bg.js` | `html/matrix-todo.html:99` | 404 on every new tab; the canvas stays blank. One-line fix |
| 2b | Community ("global") tasks: sandbox only handles `addTask`; `updateTask` / `deleteTask` messages are sent and silently dropped (*still open* from March) | `js/sandbox.js`, `js/matrix-todo.js:627,659,879,1026` | Completions/deletes never sync; remote list only grows (4,210 docs) |
| 2c | Community tasks are a privacy hazard: every task typed while the toggle is on is written in plain text, with no uid, to a collection every user reads back | `js/sandbox.js` `addTask` / `getGlobalTodos` | Users' private to-dos shown to strangers. Worth deciding whether the feature should exist at all |
| 2d | Cloud import writes merged data to storage but doesn't refresh the managers or re-render (*still open* from March) | `js/matrix-todo.js` `handleUserDataImport` | UI shows old data until reload; the next save can overwrite the import |
| 2e | Cloud backup is last-writer-wins per key across tabs, 5 s debounce, whole collection per write into one doc (`users/{uid}`, 1 MB cap) | `js/storage.js`, `js/sandbox.js` | Two open new tabs clobber each other; large documents/activity log will eventually hit the doc limit. Moot until auth works, but design it right when fixing auth |

## 3. Clumsy, not broken

- **Debug code left in production** (`js/sandbox.js`): two test Firestore queries and a fake `getGlobalTodos` dispatch on every new tab (extra reads billed on every tab, and they log other users' tasks to the console), a "Hello from sandbox" test message, ~40 emoji `console.log`s across files.
- **`postMessage(..., '*')` everywhere with no `event.source` check** on either side.
- **Signed-in email inserted with `innerHTML`** (`js/matrix-todo.js:362`); use `textContent`.
- **`background.js`**: the same 7 `contextMenus.update` calls copy-pasted twice; `tabs` permission requested only to read the URL for that.
- **Mixpanel tracking committed but not released**: manifest is still 1.2.3; `mixpanel.js` expects a background worker writing install/update events and `chrome.storage` (no `storage` permission; it falls back silently). `trackOnce`, `trackError` and `setContextProvider` are exported but never used. The header points to `research/sources/mixpanel/about_mixpanel.md`, which doesn't exist.
- **The `steps` skill** (`.agents/skills/steps/`) points at `research/insights-*.md` and `research/community_tasks/`; neither exists yet.
- **Repo clutter**: `matrix-todo-tab.zip` (480 KB, ignored), `backup.md` (136 KB, ignored), `project.md` is an old checklist.
- `matrix-todo.js` is 1,261 lines and mixes auth UI, sync, menus and tasks. Not urgent; splitting out auth/sync falls out of fixing #1.

## 4. What to port from maxmemory/research

Already ported: the Mixpanel and Firestore CLIs and the ticket / research / build step prompts.

MaxMemory's system is sized for a product with payers, a model bill and ~100 active players: a per-person register (`accounts.md`, 838 lines + `cases.py`), a 6,000-line notebook, a read step that emails decisions, a deciding step, Gumroad/Gmail/Talk/Reddit tools, and a dozen research folders. Matrix Todo has ~70 installs, no revenue, one signed-in user and one day of telemetry. Most of that would be overhead.

**Port (small, high value):**
1. **`research/README.md` with the "What we know and what we decided" table.** One row per answered question, where the answer lives. This is the single piece that stops re-litigating things between sessions.
2. **`releases.md`.** One row per store release / config change / incident, with *what it does to the data* and *checked?*. Needed the moment Mixpanel ships, since every metric depends on which version a user had.
3. **`watching.md`.** Shipped change, the number that says whether it worked, the date it can be read. Keeps it to a handful of rows.
4. **Fix the step skill's dangling inputs**: either write the first `research/insights-<date>.md` (this audit can be it) or point the skill at `reports/`.

**Later, only if usage grows:** the read step (periodic state report), `research_data.py` shared query helpers + `queries/`.

**Skip:** `accounts.md` / `cases.py` register, the deciding step, `notebook.txt`, Gumroad/Gmail/Talk/Reddit tools, CWS listing renderer, the loop's meta-research (`the_loop/` claims ledgers).
