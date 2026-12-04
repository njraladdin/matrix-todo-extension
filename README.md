# Matrix Todo Tab

![Demo](media/matrix.gif)

Chrome extension that replaces new tab page with a Matrix-themed todo list.

## Features

- Local storage persistence, with optional Google sign-in and cloud backup
- Priority tasks with `!urgent` tag, groups with `#group` (any alphabet)
- Edit tasks in place, one level of sub-items, pinned tasks that come back each day, turn a task into a note
- Feedback box in Settings
- Progress tracking with visual bar
- Chat: a CHAT tab on the right edge to talk with everyone using the extension (messages stay two days)
- Community REALTIME tasks sharing: Toggle to view other users' tasks floating in the background, creating a sense of shared digital space and collective productivity
- Interactive diagram with node connections for visualizing relationships

## Installation

Choose one of these options:

### Option 1: Chrome Web Store (Recommended)
Visit [getmatrixtodo.web.app](https://getmatrixtodo.web.app) to install directly from the Chrome Web Store.

### Option 2: Manual Installation (For Developers)
1. Clone the repository:
   ```bash
   git clone https://github.com/njraladdin/matrix-todo-extension.git
   ```
2. Open Chrome Extensions menu (`chrome://extensions/`)
3. Enable Developer mode
4. Click "Load unpacked" and select the `chrome-extension/` folder

## Usage

- Type task and press Enter to add
- Add `!urgent` for priority tasks and `#group` to file a task under a group (`#group` alone starts an empty group)
- Right-click a task: set as current, edit, add sub-item, pin, turn into note
- Click task to complete
- Hover to show delete button
- Toggle "Share my tasks anonymously + show others'" (on by default) to share new tasks and see today's tasks from other users; the same setting shows the CHAT tab
- Click CHAT on the right edge to read and write messages; click your name to change it
- Right-click a group heading: SHARE THIS BOARD (shared boards are coming)

## Diagram Functionality

The interactive diagram feature allows you to create visual node relationships:

1. **Creating Nodes:**
   - Right-click anywhere on the background and select "ADD DIAGRAM NODE" from the context menu
   - Edit node content by clicking on the text

2. **Connecting Nodes:**
   - Use the connection handle on any node and drag to another existing node
   - Connections can only be made between existing nodes
   - Duplicate connections in either direction are prevented

3. **Managing Elements:**
   - Drag nodes to reposition them
   - Delete nodes and connections using the × buttons

## Credits

Based on [@joshuawolk](https://x.com/joshuawolk/status/1850408475643502847)'s design

## Repository layout

| Folder | What |
|---|---|
| `chrome-extension/` | The extension (Manifest V3, plain JS modules, no build step). `npm run release*` ships it to the Chrome Web Store; `npm run build:firebase` re-bundles Firebase |
| `landing-page/` | getmatrixtodo.web.app (Vite + React) and its privacy policy, on Firebase Hosting |
| `firestore.rules` | Firestore security rules for project `matrix-todo-landing-page` (published from the Firebase console) |
| `research/` | Research rounds, the issues list (`research/broken_promises/issues.md`), releases and the friction log |
| `execution/` | Tickets not built yet (`*.plan.md`). Built ones move with their report (`*.report.md`) to `execution/built/`; dropped or replaced ones to `execution/archive/` |
| `.claude/skills/steps/` | The ticket / research / build steps for Claude Code |

