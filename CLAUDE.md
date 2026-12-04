# Matrix Todo Tab

Read `README.md` for the layout. The founder works alone and satisfices: no new conventions, files or rules unless
something has failed twice.

- **Where things stand:** `research/broken_promises/issues.md` (founder table on top, Claude's detail below the line).
  Update it whenever an item moves.
- **Steps** (ticket, research, build): `.claude/skills/steps/`.
- **Tickets:** `execution/` holds only tickets not built yet (`<date>-<name>.plan.md`, written by the ticket step).
  When a build's report is written, the plan and its `.report.md` move together to `execution/built/` (the build
  step does it); a ticket dropped or replaced goes to `execution/archive/`. Same layout as MaxMemory's `execution/`.
- **Releases:** `research/releases.md` (order: deploy policy → `npm run release` in `chrome-extension/` → store Privacy
  tab → `npm run release:publish -- --confirm`). Never submit or deploy without the founder's go.
- **Friction:** when the founder stalls or something is worked out twice, add an entry to `research/friction_log.md`.
- **Data:** Firestore's read quota is shared with the live product; Firebase CLI account njraladdin has no access to
  the project, the gcloud login (ADC) does. Never quote users' task text.
