# firestore/: what Matrix Todo users signed up for and stored

Adapted from `maxmemory/research/tools/firestore`. It keeps that tool's setup, helpers and conventions, and its
commands are rewritten for this extension's schema. Run `firestore_cli.py` without arguments to list the commands.

**Setup:** `pip install -r research/tools/firestore/requirements.txt`. Credentials, first found:
`FIREBASE_SERVICE_ACCOUNT` / `FIREBASE_SERVICE_ACCOUNT_FILE` (environment or `research/tools/.env`), then
`research/tools/firestore/serviceAccountKey.json` (gitignored), then Application Default Credentials. For ADC, run
`gcloud auth application-default login` as the Google account that owns Firebase project `matrix-todo-landing-page`.

**Flow:** `export` reads everything once into `research/sources/firestore/data/export-YYYY-MM-DD.json` (gitignored:
it holds users' own words). `overview`, `users`, `user` and `tasks` then work from that file without any Firestore reads.

**What is (and isn't) there:**
- **Firebase Auth**: one record per Google sign-in, with its creation time, last sign-in and last token refresh. Only
  users who opened Settings and signed in show up here, so it's a small part of the ~70 installs.
- **`users/{uid}`**: the cloud backup (tasks, activity log, notes, documents, diagrams) for signed-in users.
- **`tasks`**: one doc per task added while "community tasks" was switched on. It's append-only, has no uid, and its
  `completed` value never changes after creation.
- Not tracked anywhere: installs, new-tab opens, or anything from users who never signed in or turned on community tasks.
