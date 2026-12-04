# Broken promises: what the extension says it does and doesn't

**Opened 2026-12-04**, on coming back to the project after ~17 months. Question: what is broken, or built in a way
that will break, before looking for anything new to build.

## Current answer (round 1)

- **Auth is broken by design, fixable:** Firebase runs in a manifest sandbox page (opaque origin, no storage, no
  popups), so `signInWithPopup` fails with `auth/operation-not-supported-in-this-environment` (reproduced 12-04).
  Fix: bundle Firebase, `chrome.identity` token, `signInWithCredential` from `firebase/auth/web-extension`.
- **Matrix background never loads** (wrong script path in `chrome-extension/html/matrix-todo.html`).
- **Community tasks** only append (no update/delete handlers) and expose users' task text to everyone.
- **Cloud import** doesn't refresh the UI; cloud backup is last-writer-wins across tabs.
- Debug/test Firestore queries run on every new tab.

## Rounds

- `round1_2026-12-04_audit.md`: full audit, plus what to port from `maxmemory/research`.

The working list of these issues, with state and order, is `issues.md` (in this folder).

Earlier: `round0_2026-03-28_data_handling_review.md` (the March review, moved here from `reports/`).
