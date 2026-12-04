import { saveData, loadData } from './storage.js';

class WhatsNewModal {
    constructor() {
        this.updates = {
            'v1-5-0-update': {
                id: 'v1-5-0-update',
                title: 'CHAT',
                features: [
                    'A CHAT tab on the right edge: talk with everyone using Matrix Todo (messages stay 2 days)',
                    'Click your name in the chat to change it; hover a message to hide or report it',
                    'Right-click a group heading: SHARE THIS BOARD (coming soon, tell us if you want it)',
                    'Turn the chat off with "Share my tasks anonymously + show others\'" in Settings'
                ],
                preview: `
                    <style>
                        .v150-preview { margin: 24px 0 8px; font-family: monospace; color: var(--matrix-green); letter-spacing: 1px; font-size: 12px; border-left: 1px solid rgba(var(--matrix-green-rgb), 0.2); padding-left: 16px; max-width: 320px; }
                        .v150-preview .who { opacity: 0.5; font-size: 10px; margin-top: 10px; }
                        .v150-preview .msg { margin-top: 3px; padding: 3px 8px; border-left: 1px solid rgba(var(--matrix-green-rgb), 0.3); }
                        .v150-preview .mine { text-align: right; }
                        .v150-preview .mine .msg { border-left: none; border-right: 1px solid rgba(var(--matrix-green-rgb), 0.3); }
                    </style>
                    <div class="v150-preview">
                        <div class="who">AGENT-7F2 · 2H</div>
                        <div class="msg">DAY 4 OF MY STREAK</div>
                        <div class="mine"><div class="who">YOU · NOW</div><div class="msg">NICE. 3 LEFT FOR ME</div></div>
                    </div>
                `
            },
            'v1-4-0-update': {
                id: 'v1-4-0-update',
                title: 'EDIT, SUB-ITEMS, PIN',
                features: [
                    'Right-click a task: EDIT TASK, ADD SUB-ITEM, PIN, TURN INTO NOTE',
                    'Pinned tasks come back unticked every morning',
                    'Type #group on its own to start an empty group',
                    '#groups work with accents and any alphabet; !URGENT works in capitals',
                    'Tell us what you think: <a href="#" class="open-feedback">SEND FEEDBACK</a>'
                ],
                preview: `
                    <style>
                        .v140-preview { margin: 24px 0 8px; font-family: monospace; color: var(--matrix-green); letter-spacing: 1px; }
                        .v140-preview .row { margin: 10px 0; }
                        .v140-preview .sub { margin-left: 28px; opacity: 0.75; font-size: 0.9em; }
                        .v140-preview .pin { opacity: 0.6; margin-left: 8px; }
                        .v140-preview .group { opacity: 0.4; font-size: 12px; letter-spacing: 2px; margin-top: 16px; }
                    </style>
                    <div class="v140-preview">
                        <div class="group">ÉQUIPE</div>
                        <div class="row">PLAN THE LAUNCH</div>
                        <div class="row sub">BOOK THE ROOM</div>
                        <div class="row sub">SEND INVITES</div>
                        <div class="row">STRETCH 10 MIN <span class="pin">↻</span></div>
                    </div>
                `
            },
            'documents-update': {
                id: 'documents-update',
                title: 'DOCUMENTS',
                features: [
                    'Create floating documents',
                    'Edit, drag, and organize your notes'
                ],
                preview: `
                    <style>
                        .documents-preview-container {
                            margin: 32px 0 24px;
                            display: flex;
                            justify-content: center;
                            align-items: flex-start;
                        }
                        .document-preview {
                            width: 520px;
                            min-height: 260px;
                            background: rgba(0,0,0,0.82);
                            border: 1.5px solid var(--matrix-green);
                            border-radius: 8px;
                            box-shadow: 0 2px 8px rgba(var(--matrix-green-rgb),0.07);
                            font-family: 'Fira Mono', 'Consolas', 'Menlo', monospace;
                            color: var(--matrix-green);
                            display: flex;
                            flex-direction: column;
                            position: relative;
                            overflow: hidden;
                            /* CRT scanline effect */
                            background-image: repeating-linear-gradient(
                                to bottom,
                                rgba(0,0,0,0) 0px,
                                rgba(0,0,0,0) 2px,
                                rgba(0,255,0,0.04) 3px,
                                rgba(0,0,0,0) 4px
                            );
                        }
                        .document-header-preview {
                            background: rgba(var(--matrix-green-rgb),0.08);
                            padding: 12px 24px 8px 24px;
                            font-size: 20px;
                            font-weight: bold;
                            text-transform: uppercase;
                            letter-spacing: 2px;
                            border-bottom: 1px solid rgba(var(--matrix-green-rgb),0.15);
                            display: flex;
                            align-items: center;
                            justify-content: space-between;
                        }
                        .document-title-preview {
                            flex: 1;
                            outline: none;
                            background: transparent;
                            border: none;
                            color: var(--matrix-green);
                            font-family: inherit;
                            font-size: inherit;
                            font-weight: bold;
                            text-transform: uppercase;
                            letter-spacing: 2px;
                        }
                        .close-btn-preview {
                            color: var(--matrix-green);
                            font-size: 18px;
                            font-family: inherit;
                            background: none;
                            border: none;
                            cursor: pointer;
                            opacity: 0.35;
                            transition: opacity 0.2s;
                            margin-left: 12px;
                            box-shadow: none;
                        }
                        .close-btn-preview:hover {
                            opacity: 0.7;
                        }
                        .document-content-preview {
                            padding: 24px 32px 16px 32px;
                            font-size: 16px;
                            min-height: 120px;
                            opacity: 0.95;
                        }
                        .document-list-preview {
                            margin: 0;
                            padding: 0;
                            list-style: none;
                        }
                        .document-list-preview li {
                            color: var(--matrix-green);
                            font-family: inherit;
                            font-size: 16px;
                            margin-bottom: 8px;
                            letter-spacing: 0.5px;
                            position: relative;
                            padding-left: 18px;
                        }
                        .document-list-preview li::before {
                            content: '-';
                            position: absolute;
                            left: 0;
                            color: var(--matrix-green);
                            opacity: 0.9;
                        }
                        .drag-indicator-preview {
                            color: var(--matrix-green);
                            font-size: 20px;
                            margin-right: 14px;
                            opacity: 0.5;
                            cursor: grab;
                            user-select: none;
                            display: flex;
                            align-items: center;
                            letter-spacing: 4px;
                        }
                    </style>
                    <div class="documents-preview-container">
                        <div class="document-preview">
                            <div class="document-header-preview">
                                <span class="drag-indicator-preview">...</span>
                                <span class="document-title-preview">IDEAS</span>
                                <button class="close-btn-preview" tabindex="-1">×</button>
                            </div>
                            <div class="document-content-preview">
                                <ul class="document-list-preview">
                                    <li>bank questions chatbot</li>
                                    <li>learn french through make-your-own-adventure visual stories</li>
                                    <li>photograph lesson, create quizzes to memorize it</li>
                                    <li>keyboard sounds whenever you type (typewriter, mechanical keyboard ...)</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                `
            },
            'diagram-update': {
                id: 'diagram-update',
                title: 'DIAGRAM FEATURE',
                features: [
                    'Right-click to create diagram blocks',
                    'Connect blocks with drag handles',
                ],
                preview: `
                    <style>
                        .preview-diagram-container {
                            margin: 32px 0 24px;
                            position: relative;
                            height: 180px;
                            background: rgba(0, 0, 0, 0.2);
                            border: 1px solid rgba(var(--matrix-green-rgb), 0.2);
                            overflow: hidden;
                        }
                        
                        /* Basic styles to make blocks visible in preview */
                        .preview-diagram-container .diagram-block {
                            position: absolute;
                            width: 120px;
                            height: 60px;
                            background: rgba(0, 0, 0, 0.7);
                            border: 1px solid var(--matrix-green);
                            box-shadow: 0 0 8px rgba(var(--matrix-green-rgb), 0.4);
                        }
                        
                        .preview-diagram-container .block-content {
                            height: 100%;
                            width: 100%;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            color: var(--matrix-green);
                            font-family: monospace;
                            font-size: 12px;
                            text-align: center;
                        }
                        
               
                        
                        .preview-diagram-container .connections-container {
                            position: absolute;
                            top: 0;
                            left: 100px;
                            width: 100%;
                            height: 100%;
                        }
                        
                        .preview-diagram-container .diagram-connection {
                            stroke: var(--matrix-green);
                            stroke-width: 2;
                            stroke-dasharray: 5;
                        }
                        
                        /* Position the blocks */
                        .diagram-block.block1 {
                            left: 45px;
                            top: 40px;
                        }
                        
                        .diagram-block.block2 {
                            right: 45px;
                            top: 100px;
                        }
                    </style>
                    <div class="preview-diagram-container">
                        <svg class="connections-container">
                            <line class="diagram-connection" x1="90" y1="70" x2="220" y2="130" />
                        </svg>
                        <div class="diagram-block block1">
                            <div class="block-content">TASK</div>
                        </div>
                        <div class="diagram-block block2">
                            <div class="block-content">NOTE</div>
                        </div>
                    </div>
                `
            },
            'backlog-group-update': {
                id: 'backlog-group-update',
                title: 'BACKLOG GROUP',
                features: [
                    'Use #backlog for future tasks - these are excluded from progress calculation',
                ],
                preview: `
                    <style>
                        .backlog-preview {
                            margin: 32px 0 24px;
                            font-family: monospace;
                            color: var(--matrix-green);
                            position: relative;
                        }
                        
                        .progress-mock {
                            display: flex;
                            gap: 4px;
                            margin-bottom: 12px;
                        }
                        
                        .progress-block-mock {
                            width: 20px;
                            height: 20px;
                            background-color: rgba(var(--matrix-green-rgb), 0.2);
                        }
                        
                        .progress-block-mock.filled {
                            background-color: var(--matrix-green);
                            box-shadow: 
                                0 0 4px rgba(var(--matrix-green-rgb), 0.9),
                                0 0 8px rgba(var(--matrix-green-rgb), 0.5);
                        }
                        
                        .progress-text-mock {
                            font-size: 14px;
                            margin-bottom: 20px;
                            opacity: 0.8;
                        }
                        
                        .tasks-container {
                            margin-top: 20px;
                        }
                        
                        .group-header-mock {
                            color: var(--matrix-green);
                            font-size: 13px;
                            margin: 20px 0 8px 0;
                            opacity: 0.4;
                            letter-spacing: 2px;
                        }
                        
                        .task-item-mock {
                            margin-left: 12px;
                            border-left: 1px solid rgba(var(--matrix-green-rgb), 0.1);
                            padding: 8px 12px;
                            font-size: 14px;
                            opacity: 0.7;
                        }
                        
                        .task-item-mock.completed {
                            text-decoration: line-through;
                            opacity: 0.4;
                        }
                        
                        .info-text {
                            margin-top: 20px;
                            font-size: 12px;
                            opacity: 0.6;
                            font-style: italic;
                            text-align: center;
                        }
                    </style>
                    <div class="backlog-preview">
                     
                        
                        <div class="tasks-container">
                            
                            <div class="group-header-mock">BACKLOG</div>
                            <div class="task-item-mock">IMPLEMENT OAUTH INTEGRATION</div>
                            <div class="task-item-mock">CREATE ADMIN DASHBOARD</div>
                        </div>
                        
                        <div class="info-text">Backlog tasks are not counted in progress (50%)</div>
                    </div>
                `
            },
            'notes-update': {
                id: 'notes-update',
                title: 'FLOATING NOTES',
                features: [
                    'Right-click to add a new note',
                    'Drag to reposition notes'
                ],
                preview: `
                    <style>
                        .feature-preview {
                            margin: 24px 0;
                            display: flex;
                            justify-content: center;
                            align-items: center;
                        }

                        .context-menu-preview {
                            background: rgb(255, 255, 255);
                            border: 1px solid rgb(185, 185, 185);
                            padding: 4px 0;
                            width: 200px;
                            position: relative;
                            animation: fadeIn 0.3s ease;
                            border-radius: 4px;
                            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
                        }

                        .menu-item {
                            padding: 6px 24px;
                            position: relative;
                            color: rgb(33, 33, 33);
                            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
                            font-size: 13px;
                            cursor: default;
                            display: flex;
                            align-items: center;
                            gap: 8px;
                            text-shadow: none;
                        }

                        .menu-item img {
                            width: 16px;
                            height: 16px;
                        }

                        .menu-item.separator {
                            height: 1px;
                            background: rgb(225, 225, 225);
                            margin: 4px 0;
                            padding: 0;
                        }

                        .menu-item.highlight {
                            background: rgb(47, 129, 247);
                            color: white;
                        }

                        .cursor {
                            width: 12px;
                            height: 12px;
                            border: 2px solid rgba(0, 0, 0, 0.5);
                            border-radius: 50%;
                            position: absolute;
                            right: 8px;
                            top: 50%;
                            transform: translateY(-50%);
                            opacity: 0;
                            animation: cursorMove 2s infinite;
                        }

                        @keyframes cursorMove {
                            0% { opacity: 0; transform: translate(-20px, -50%); }
                            20% { opacity: 1; transform: translate(-20px, -50%); }
                            40% { opacity: 1; transform: translateY(-50%); }
                            60% { opacity: 1; transform: translateY(-50%); }
                            80% { opacity: 0; transform: translateY(-50%); }
                            100% { opacity: 0; transform: translateY(-50%); }
                        }

                        @keyframes fadeIn {
                            from { opacity: 0; transform: translateY(10px); }
                            to { opacity: 1; transform: translateY(0); }
                        }
                    </style>
                    <div class="feature-preview">
                        <div class="context-menu-preview">
                            <div class="menu-item">Back</div>
                            <div class="menu-item">Forward</div>
                            <div class="menu-item">Reload</div>
                            <div class="menu-item">Save page as...</div>
                            <div class="menu-item">Print...</div>
                            <div class="menu-item separator"></div>
                            <div class="menu-item">View page source</div>
                            <div class="menu-item">Inspect</div>
                            <div class="menu-item separator"></div>
                            <div class="menu-item highlight">
                                <img src="../icons/icon16.png" alt="Matrix Todo">
                                <span>Add Matrix Note</span>
                                <div class="cursor"></div>
                            </div>
                        </div>
                    </div>
                `
            },
            
            'groups-update': {
                id: 'groups-update',
                title: 'TASK GROUPS',
                features: [
                    'Organize related tasks with groups',
                    'Add #group_name to your task',
                ],
                preview: `
                    <style>
                        .groups-preview {
                            margin: 32px 0 24px;
                            font-family: monospace;
                            color: var(--matrix-green);
                            position: relative;
                        }

                        .demo-label {
                            position: absolute;
                            top: -20px;
                            left: 0;
                            font-size: 11px;
                            opacity: 0.4;
                            letter-spacing: 1px;
                        }
                        
                        .demo-input {
                            position: relative;
                            padding: 12px 0;
                            margin-bottom: 4px;
                            font-size: 14px;
                            border-bottom: 1px solid rgba(var(--matrix-green-rgb), 0.3);
                        }

                        .demo-input:after {
                            content: '';
                            position: absolute;
                            bottom: -1px;
                            left: 0;
                            width: 100%;
                            height: 1px;
                            background: var(--matrix-green);
                            opacity: 0.1;
                            box-shadow: 0 0 8px rgba(var(--matrix-green-rgb), 0.3);
                        }

                        .typing-effect {
                            display: inline-block;
                            white-space: pre;
                            overflow: hidden;
                            width: 0;
                        }

                        .typing-effect.first.active {
                            width: fit-content;
                            animation: typingFirst 2s steps(25) forwards;
                        }

                        .typing-effect.second.active {
                            width: fit-content;
                            animation: typingSecond 1.5s steps(19) forwards;
                        }

                        .typing-cursor {
                            display: inline-block;
                            width: 2px;
                            height: 1em;
                            background: var(--matrix-green);
                            margin-left: -2px;
                            animation: blink 0.7s step-end infinite;
                            transition: opacity 0.2s;
                        }

                        .demo-input.submitted .typing-cursor {
                            opacity: 0;
                            display: none;
                            margin-left: 0;
                        }

                        @keyframes blink {
                            50% { opacity: 0; }
                        }

                        .demo-input.submitted .typing-effect {
                            opacity: 0;
                            transition: opacity 0.2s;
                        }

                        .demo-input.submitted .typing-effect.second {
                            opacity: 1;
                        }

                        @keyframes typingFirst {
                            from { width: 0 }
                            to { width: 25ch }
                        }

                        @keyframes typingSecond {
                            from { width: 0 }
                            to { width: 19ch }
                        }

                        .submit-flash {
                            position: absolute;
                            top: 0;
                            left: 0;
                            width: 100%;
                            height: 100%;
                            background: rgba(var(--matrix-green-rgb), 0.2);
                            opacity: 0;
                            pointer-events: none;
                        }

                        .demo-input.submitted .submit-flash {
                            animation: flash 0.3s ease-out;
                        }

                        @keyframes flash {
                            0% { opacity: 0; }
                            50% { opacity: 1; }
                            100% { opacity: 0; }
                        }

                        .demo-tasks {
                            margin-top: 24px;
                            opacity: 0;
                        }

                        .demo-tasks.visible {
                            opacity: 1;
                            transition: opacity 0.3s;
                        }

                        .demo-group {
                            font-size: 13px;
                            letter-spacing: 2px;
                            opacity: 0.4;
                            margin-bottom: 8px;
                        }

                        .demo-task {
                            margin-left: 12px;
                            border-left: 1px solid rgba(var(--matrix-green-rgb), 0.1);
                            padding: 8px 12px;
                            font-size: 14px;
                            opacity: 0;
                            transform: translateX(-10px);
                        }

                        .demo-task.visible {
                            opacity: 1;
                            transform: translateX(0);
                            transition: all 0.3s;
                        }

                        /* Make the #work tag stand out in the demo */
                        .typing-effect span {
                            color: #FFD700;
                        }
                    </style>
                    <div class="groups-preview" id="groupsPreview">
                        <div class="demo-label">DEMO</div>
                        <div class="demo-input">
                            <span class="typing-effect first active">REVIEW PULL REQUEST <span>#work</span></span>
                            <span class="typing-effect second" style="display: none">FIX LOGIN BUG <span>#work</span></span>
                            <span class="typing-cursor"></span>
                            <div class="submit-flash"></div>
                        </div>
                        <div class="demo-tasks">
                            <div class="demo-group">WORK</div>
                            <div id="tasksList"></div>
                        </div>
                    </div>
                `
            },
            'current-task-update': {
                id: 'current-task-update',
                title: 'CURRENT TASK TRACKING',
                features: [
                    'Right-click task → Set as Current Task',
                    'Right-click again to unset current task'
                ],
                preview: `
                    <style>
                        .current-task-preview {
                            margin: 32px 0 24px;
                            font-family: monospace;
                            color: var(--matrix-green);
                            position: relative;
                        }

                        .demo-label {
                            position: absolute;
                            top: -20px;
                            left: 0;
                            font-size: 11px;
                            opacity: 0.4;
                            letter-spacing: 1px;
                        }

                        .demo-task-item {
                            background: rgba(var(--matrix-green-rgb), 0.04);
                            padding: 12px 12px 12px 28px;
                            position: relative;
                            margin: 8px 0;
                            transition: all 0.3s ease;
                            font-size: 18px;
                        }

                        .demo-task-item.current {
                            border-left: 2px solid var(--matrix-green);
                            overflow: hidden;
                        }

                        .demo-task-item.current::before {
                            content: "";
                            position: absolute;
                            left: 8px;
                            top: 50%;
                            width: 6px;
                            height: 6px;
                            border-radius: 50%;
                            background-color: var(--matrix-green);
                            transform: translateY(-50%);
                            animation: dotPulse 2s infinite;
                            box-shadow: 0 0 8px rgba(var(--matrix-green-rgb), 0.4);
                        }

                        .demo-task-item.current::after {
                            content: "";
                            position: absolute;
                            top: 0;
                            left: 0;
                            right: 0;
                            bottom: 0;
                            background: repeating-linear-gradient(
                                90deg,
                                transparent,
                                transparent 15px,
                                rgba(var(--matrix-green-rgb), 0.02) 15px,
                                rgba(var(--matrix-green-rgb), 0.02) 30px
                            );
                            animation: matrixRain 8s linear infinite;
                            pointer-events: none;
                            opacity: 0.4;
                        }

                        .demo-menu {
                            position: absolute;
                            right: 20px;
                            top: 0;
                            background: rgba(0, 0, 0, 0.85);
                            border: 1px solid rgba(var(--matrix-green-rgb), 0.15);
                            padding: 2px;
                            opacity: 0;
                            transition: opacity 0.3s;
                        }

                        .demo-menu.visible {
                            opacity: 1;
                        }

                        .demo-menu-item {
                            padding: 8px 16px;
                            color: var(--matrix-green);
                            opacity: 0.7;
                            white-space: nowrap;
                            font-size: 14px;
                            letter-spacing: 1px;
                        }

                        @keyframes dotPulse {
                            0% { 
                                opacity: 0.4; 
                                transform: translateY(-50%) scale(0.8);
                                box-shadow: 0 0 4px rgba(var(--matrix-green-rgb), 0.2);
                            }
                            50% { 
                                opacity: 1; 
                                transform: translateY(-50%) scale(1);
                                box-shadow: 0 0 12px rgba(var(--matrix-green-rgb), 0.6);
                            }
                            100% { 
                                opacity: 0.4; 
                                transform: translateY(-50%) scale(0.8);
                                box-shadow: 0 0 4px rgba(var(--matrix-green-rgb), 0.2);
                            }
                        }

                        @keyframes matrixRain {
                            0% { background-position: 0 0; }
                            100% { background-position: 60px 0; }
                        }
                    </style>
                    <div class="current-task-preview">
                        <div class="demo-label">DEMO</div>
                        <div class="demo-task-item">
                            IMPLEMENT NEW FEATURE
                            <div class="demo-menu">
                                <div class="demo-menu-item">SET AS CURRENT TASK</div>
                            </div>
                        </div>
                    </div>
                `
            }
        };
        
        // Initialize the What's New button
        this.initializeWhatsNewButton();
    }

    initializeWhatsNewButton() {
        // This is now handled in matrix-todo.js directly
        console.log("WhatsNewModal: initialization completed");
    }

    setupWhatsNewButton() {
        // This functionality is now handled in matrix-todo.js
        console.log("WhatsNewModal: setupWhatsNewButton method is deprecated");
    }

    checkForUpdates() {
        // Get seen updates from storage
        const seenUpdates = loadData('matrix-todo-seen-updates', {});
        // Find all unseen updates
        const unseenUpdates = Object.values(this.updates).filter(update => !seenUpdates[update.id]);
        if (unseenUpdates.length > 0) {
            this.showWhatsNewModal();
            unseenUpdates.forEach(update => {
                seenUpdates[update.id] = true;
            });
            saveData('matrix-todo-seen-updates', seenUpdates);
        }
    }

    showWhatsNewModal() {
        console.log("WhatsNewModal: showWhatsNewModal called");
        
        // Always show all updates
        const updatesToShow = Object.values(this.updates);
        
        // Get the updates popup element
        const popup = document.querySelector('.updates-popup');
        if (!popup) {
            console.error("WhatsNewModal: updates-popup element not found in the DOM");
            return;
        }
        
        // Get the content container
        const updatesContent = popup.querySelector('.updates-content');
        if (!updatesContent) {
            console.error("WhatsNewModal: updates-content element not found in the popup");
            return;
        }
        
        console.log("WhatsNewModal: All required elements found, updating content");
        
        // Create the updates content
        updatesContent.innerHTML = `
            ${updatesToShow.map(update => `
                <div class="update-item">
                    <h3>${update.title}</h3>
                    <ul class="feature-list">
                        ${update.features.map(feature => `<li>${feature}</li>`).join('')}
                    </ul>
                    <div class="preview-container">
                        <div class="preview-label">PREVIEW</div>
                        ${update.preview}
                    </div>
                </div>
            `).join('<hr style="opacity: 0.3; margin: 20px 0;">')}
        `;

        // Initialize animations for each update
        updatesToShow.forEach(update => {
            if (update.id === 'current-task-update') {
                this.initializeCurrentTaskAnimation();
            } else if (update.id === 'groups-update') {
                this.initializeGroupsAnimation();
            }
        });

        // Show the modal
        popup.classList.add('active');

        // Make sure close button has event listener
        const closeButton = popup.querySelector('.close-updates');
        
        // Remove any existing event listeners (to prevent duplicates)
        const newCloseButton = closeButton.cloneNode(true);
        closeButton.parentNode.replaceChild(newCloseButton, closeButton);
        
        // Add event listener to the new button
        newCloseButton.addEventListener('click', () => {
            popup.classList.remove('active');
        });
        
        // Close when clicking outside - removing old listeners first
        const handleOutsideClick = (e) => {
            if (e.target === popup) {
                popup.classList.remove('active');
                document.removeEventListener('click', handleOutsideClick);
            }
        };
        
        // Remove any previous instances of the click handler
        document.removeEventListener('click', handleOutsideClick);
        document.addEventListener('click', handleOutsideClick);
    }

    initializeGroupsAnimation() {
        const preview = document.getElementById('groupsPreview');
        if (!preview) return;

        preview.innerHTML = `
            <div class="demo-input">
                <span class="typing-effect first active">REVIEW PULL REQUEST <span>#work</span></span>
                <span class="typing-effect second" style="display: none">FIX LOGIN BUG <span>#work</span></span>
                <span class="typing-cursor"></span>
                <div class="submit-flash"></div>
            </div>
            <div class="demo-tasks">
                <div class="demo-group">WORK</div>
                <div id="tasksList"></div>
            </div>
        `;

        const input = preview.querySelector('.demo-input');
        const firstText = preview.querySelector('.typing-effect.first');
        const secondText = preview.querySelector('.typing-effect.second');
        const tasks = preview.querySelector('.demo-tasks');
        const tasksList = preview.querySelector('#tasksList');

        // First task typing animation (3s)
        setTimeout(() => {
            input.classList.add('submitted');
            firstText.style.opacity = '0';
            
            // Show first task immediately after input clears
            setTimeout(() => {
                tasks.classList.add('visible');
                tasksList.innerHTML = '<div class="demo-task visible">REVIEW PULL REQUEST</div>';
            }, 200);
        }, 3000);

        // Start second task (4s)
        setTimeout(() => {
            input.classList.remove('submitted');
            firstText.style.display = 'none';
            secondText.style.display = 'inline-block';
            secondText.classList.add('active');
        }, 4000);

        // Submit second task (7s)
        setTimeout(() => {
            input.classList.add('submitted');
            secondText.style.opacity = '0';
            
            // Show second task immediately after input clears
            setTimeout(() => {
                tasksList.innerHTML = `
                    <div class="demo-task visible">REVIEW PULL REQUEST</div>
                    <div class="demo-task visible">FIX LOGIN BUG</div>
                `;
            }, 200);
        }, 7000);

        // Reset animation (9s)
        setTimeout(() => {
            this.initializeGroupsAnimation();
        }, 9000);
    }

    initializeCurrentTaskAnimation() {
        const taskItem = document.querySelector('.demo-task-item');
        const menu = document.querySelector('.demo-menu');
        
        if (!taskItem || !menu) return;
        
        // Animation sequence
        const animate = () => {
            // Show menu
            setTimeout(() => menu.classList.add('visible'), 1000);
            
            // Add current task styling
            setTimeout(() => {
                menu.classList.remove('visible');
                taskItem.classList.add('current');
            }, 2000);
            
            // Reset after delay
            setTimeout(() => {
                taskItem.classList.remove('current');
                animate(); // Loop animation
            }, 4000);
        };
        
        animate();
    }
}

export default WhatsNewModal; 