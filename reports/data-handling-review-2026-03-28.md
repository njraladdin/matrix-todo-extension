# Data Handling Review

## Scope

This review is intentionally narrow: not "is the architecture elegant?", but "is the project doing anything genuinely dumb with data?"

Short answer: mostly no, but there are a few real data-handling problems that can cause divergence, ambiguity, or silent bad state.

## Overall verdict

The app's main local models are simple and mostly reasonable:

- tasks are stored as a flat array with per-item timestamps
- notes/documents/diagram data are stored as arrays of records
- import/export has some normalization instead of blindly trusting input

So the project is not broadly "dumb".

The parts that do cross into "dumb" are the ones where the stored shape can lie, drift, or become ambiguous:

1. global/cloud task data is not kept consistent
2. task history uses locale-formatted date strings as persisted keys
3. ids rely on `Date.now()` alone in several places
4. cloud import writes to storage without updating in-memory state
5. a few pointers can become stale

## Your question: "object of days" vs "timestamp on each item"

This does **not** automatically fall into the dumb category.

If a feature is fundamentally day-oriented, storing a derived day index can be perfectly fine. The dumb version is when the day bucket becomes the primary source of truth and is stored in a format that is locale-dependent or hard to recompute safely.

In this codebase:

- active tasks are already stored the sane way: flat items with a `timestamp` field in [`js/task-manager.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/task-manager.js#L35)
- the problem is specifically the **history** structure, where the day key is persisted using `toLocaleDateString()` in [`js/settings-modal.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/settings-modal.js#L660)

So: "days object" is not dumb by itself. "days object keyed by localized date strings as stored data" is the part that gets dumb.

## Findings

### 1. Global task sync is append-only, so remote data drifts from local data

Severity: High

Local task actions send three different message types:

- add sends `addTask` in [`js/matrix-todo.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/matrix-todo.js#L551)
- toggle/reorder send `updateTask` in [`js/matrix-todo.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/matrix-todo.js#L563)
- delete/clear-completed send `deleteTask` in [`js/matrix-todo.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/matrix-todo.js#L582) and [`js/matrix-todo.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/matrix-todo.js#L933)

But the sandbox only handles:

- `getGlobalTodos`
- `addTask`

That is visible in [`js/sandbox.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/sandbox.js#L23) and [`js/sandbox.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/sandbox.js#L64)

There is no handler for `updateTask` or `deleteTask`, so global task storage can only accumulate new rows. That means completion state, deletion, and reorder/group changes never fully propagate. This is a real data-integrity problem, not a style issue.

### 2. Task history keys are locale-formatted strings, which makes stored data ambiguous

Severity: High

History entries are bucketed like this:

- `const date = new Date(task.timestamp).toLocaleDateString()` in [`js/settings-modal.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/settings-modal.js#L660)

Then the UI later sorts those keys by turning them back into `Date` objects:

- in [`js/settings-modal.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/settings-modal.js#L90)

That is risky because:

- `toLocaleDateString()` depends on browser locale
- exported/imported backups can move between different locale formats
- strings like `03/04/2026` are ambiguous
- `new Date(localizedString)` is not a stable storage/parser contract

If you want day buckets, store a canonical key like `YYYY-MM-DD`, and derive display strings at render time.

### 3. IDs are generated from `Date.now()` alone in multiple models

Severity: Medium

Examples:

- tasks: [`js/task-manager.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/task-manager.js#L36)
- notes: [`js/notes-manager.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/notes-manager.js#L33)
- documents: [`js/document-manager.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/document-manager.js#L35)
- diagram connections: [`js/diagram-manager.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/diagram-manager.js#L465)

This is okay until two records are created in the same millisecond, at which point identity collisions become possible. In this app, ids are used for:

- merge behavior
- DOM lookup
- deletion
- drag/drop reordering
- import dedupe

That makes timestamp-only ids weaker than they look. The import code already has a safer helper with a random suffix in [`js/settings-modal.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/settings-modal.js#L244), so the project already contains the better pattern.

### 4. Cloud import writes merged data to localStorage but does not refresh live managers

Severity: Medium

The auth import flow merges cloud data and calls `saveData(k, merged)` in [`js/matrix-todo.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/matrix-todo.js#L315)

What it does **not** do afterward:

- assign the merged arrays back into `taskManager`, `notesManager`, `documentManager`, or `diagramManager`
- re-render the UI

So the import can succeed in storage while the current session still shows old in-memory data until reload. That is a classic "storage says one thing, runtime says another" bug.

### 5. `currentTaskId` can become stale after deletion

Severity: Medium

`setCurrentTask()` validates that the selected id still exists in [`js/task-manager.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/task-manager.js#L90), which is good.

But `deleteTask()` and `clearCompleted()` remove tasks without clearing the pointer:

- [`js/task-manager.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/task-manager.js#L81)
- [`js/task-manager.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/task-manager.js#L103)

That means `matrix-current-task` can reference a task that no longer exists. It will usually fail softly in the UI, but it is still bad state.

### 6. Content edits trigger full synchronous localStorage writes on every input event

Severity: Medium-Low

`saveData()` immediately calls `localStorage.setItem()` in [`js/storage.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/storage.js#L25)

And content updates save on every keystroke here:

- notes: [`js/notes-manager.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/notes-manager.js#L65)
- documents: [`js/document-manager.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/document-manager.js#L100)
- diagram entities: [`js/diagram-manager.js`](C:/Users/Mega-PC/Desktop/projects/matrix-todo-tab/js/diagram-manager.js#L342)

This is not instantly broken for a small extension, but it is a clumsy data-write pattern because:

- `localStorage` is synchronous
- each write serializes the full collection
- notes/documents/diagram content can grow

The cloud side is debounced, but the local write path is not.

## Things I would *not* call dumb

- Storing active tasks as a flat array with timestamps
- Keeping notes/documents/diagram entities as arrays
- Having an import/export layer with normalization and merging instead of raw replacement
- Having a denormalized history view if the history key is canonical and derived

## Practical fixes

1. Implement `updateTask` and `deleteTask` handling in the sandbox, or stop pretending the global task store is editable.
2. Change history keys from `toLocaleDateString()` to a canonical day key like `YYYY-MM-DD`.
3. Replace `Date.now().toString()` ids with `crypto.randomUUID()` or the existing timestamp-plus-random helper.
4. After cloud import, write merged data back into the live manager instances and re-render.
5. Clear `currentTaskId` when the current task is deleted or removed in bulk.
6. Debounce local content saves for notes/documents/diagram entities if data size is expected to grow.

## Bottom line

The project is not doing something fundamentally dumb with its **main task storage**.

The most questionable part is not "flat list vs day object". The real dumbness is:

- storing history with locale-dependent keys
- letting global task data drift because update/delete are not implemented
- using weak ids for records that are treated as durable identities
