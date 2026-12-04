import WhatsNewModal from './whats-new-modal.js';
import SettingsModal from './settings-modal.js';
import TaskManager, { shapeFlags, localDay } from './task-manager.js';
import NotesManager from './notes-manager.js';
import DiagramManager from './diagram-manager.js';
import DocumentManager from './document-manager.js';
import ActivityLogManager from './activity-log.js';
import ChatPanel, { showShareBoard } from './chat.js';
import { saveData, loadData, onExternalChange, mergeKeepingEdited } from './storage.js';
import { trackEvent, identifyUser, resetUser, isFirstOpen } from './mixpanel.js';
import {
    BACKUP_KEYS, onUserChange, onBackupSaved, onBackupError, signInWithGoogle, signOutUser, fetchBackup,
    addCommunityTask, getTodaysCommunityTasks
} from './cloud.js';

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Small, non-cryptographic hash: lets "same text as an earlier day" be checked without storing the text again.
const textHash = (text) => {
    let h = 0x811c9dc5;
    for (const ch of String(text)) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(36);
};

// 0..1, how alike two short strings are (1 - edit distance / longer length).
const similarity = (a, b) => {
    if (a === b) return 1;
    if (!a.length || !b.length) return 0;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        const cur = [i];
        for (let j = 1; j <= b.length; j++) {
            cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
        prev = cur;
    }
    return 1 - prev[b.length] / Math.max(a.length, b.length);
};

class MatrixTodo {
    constructor() {
        // Initialize Managers
        this.taskManager = new TaskManager();
        this.activityLogManager = new ActivityLogManager();
        this.notesManager = new NotesManager();
        this.diagramManager = new DiagramManager();
        this.documentManager = new DocumentManager();

        // Pinned tasks come back unticked on the first new tab of each day
        const pinnedReset = this.taskManager.resetPinnedTasks();
        if (pinnedReset) trackEvent('Pinned Task Reset', { count: pinnedReset });
        this.recentTexts = []; // { text, at }: added or deleted in this tab in the last few minutes (retype check)
        this.seenItems = new Set(); // notes/documents opened or edited in this tab (tracked once each)
        
        this.taskInput = document.querySelector('.task-input');
        this.taskList = document.querySelector('.task-list');
        this.progressBar = document.querySelector('.progress-bar');
        this.progressText = document.querySelector('.progress-text');
        this.diagramOverlay = document.querySelector('.diagram-overlay');

        // Make diagram overlay always active but in background
        this.diagramOverlay.classList.add('active');
        this.diagramOverlay.classList.add('always-active');

        this.initializeProgressBar();

        this.taskInput.focus();

        document.body.addEventListener('click', (e) => {
            const isNoteItem = e.target.closest('.note-item');
            const isDiagramItem = e.target.closest('.diagram-block');
            const isDocumentItem = e.target.closest('.document-item');
            const isDeleteBtn = e.target.classList.contains('delete-btn');
            const isContextMenu = e.target.closest('.matrix-context-menu');
            
            console.log('Click detected:', {
                isNoteItem,
                isDiagramItem,
                isDocumentItem,
                isDeleteBtn,
                target: e.target
            });

            // Only focus the task input if we're near the top of the page
            // or explicitly clicking on the task input area
            const scrollY = window.pageYOffset || document.documentElement.scrollTop;
            const isNearTop = scrollY < 100; // Only focus if we're near the top
            const isTaskInputArea = e.target.closest('.input-wrapper') || e.target.closest('.task-list');
            
            if (!isNoteItem && !isDeleteBtn && !isDiagramItem && !isDocumentItem && 
                !isContextMenu && (isNearTop || isTaskInputArea)) {
                // Only focus and scroll if user is near the top or clicking on task-related elements
                this.taskInput.focus();
            }
        });

        this.bindEvents();
        this.bindContextMenu();
        this.bindPageContextMenu();
        this.render();

        const allTasks = this.taskManager.tasks || [];
        trackEvent('New Tab Opened', {
            first_open: isFirstOpen(),
            task_count: allTasks.length,
            open_task_count: allTasks.filter(t => !t.completed).length,
            community_enabled: loadData('globalTodosEnabled', true) !== false
        });

        this.currentCategory = 'normal';

        this.taskInput.setAttribute('placeholder', 'ADD TASK');
        
        this.ghostTextElement = document.createElement('div');
        this.ghostTextElement.className = 'ghost-text';
        this.taskInput.parentNode.insertBefore(this.ghostTextElement, this.taskInput.nextSibling);
        
        this.taskInput.addEventListener('input', () => {
            this.updateGhostText();
        });

        this.taskList.addEventListener('dragstart', this.handleDragStart.bind(this));
        this.taskList.addEventListener('dragend', this.handleDragEnd.bind(this));
        this.taskList.addEventListener('dragover', this.handleDragOver.bind(this));
        this.taskList.addEventListener('drop', this.handleDrop.bind(this));

        this.dragStartY = 0;
        this.lastAnimationFrame = null;

        this.globalTodosContainer = document.querySelector('.global-todos');

        this.globalToggle = document.getElementById('globalTodosToggle');
        this.isGlobalEnabled = loadData('globalTodosEnabled', true) !== false;
        this.globalToggle.checked = this.isGlobalEnabled;
        
        if (!this.isGlobalEnabled) {
            this.globalTodosContainer.style.display = 'none';
        }
        this.loadGlobalTodos();
        // Refresh community tasks every 5 minutes
        setInterval(() => this.loadGlobalTodos(), 5 * 60 * 1000);

        this.globalToggle.addEventListener('change', (e) => {
            this.isGlobalEnabled = e.target.checked;
            saveData('globalTodosEnabled', this.isGlobalEnabled);
            trackEvent('Anonymous Todos Toggled', { enabled: this.isGlobalEnabled });
            
            if (this.isGlobalEnabled) {
                this.globalTodosContainer.style.display = 'block';
                this.loadGlobalTodos();
            } else {
                this.globalTodosContainer.style.display = 'none';
            }
            this.chat?.setEnabled(this.isGlobalEnabled);
        });

        // Render initial diagram
        this.diagramManager.renderDiagram();
        
        // Update the initial placeholder styling with reduced glow
        this.taskInput.style.color = 'var(--matrix-green)';
        this.taskInput.style.textShadow = `
            0 0 2px rgba(var(--matrix-green-rgb), 0.6),
            0 0 4px rgba(var(--matrix-green-rgb), 0.4),
            0 0 6px rgba(var(--matrix-green-rgb), 0.2)
        `;

        // Add input event to maintain consistent styling
        this.taskInput.addEventListener('input', () => {
            this.updateGhostText();
            if (!this.taskInput.value) {
                this.taskInput.style.color = 'var(--matrix-green)';
                this.taskInput.style.textShadow = `
                    0 0 2px rgba(var(--matrix-green-rgb), 0.6),
                    0 0 4px rgba(var(--matrix-green-rgb), 0.4),
                    0 0 6px rgba(var(--matrix-green-rgb), 0.2)
                `;
            }
        });

        // Initialize the What's New system
        this.whatsNewModal = new WhatsNewModal();
        this.whatsNewModal.checkForUpdates();

        // Set up What's New button click handler
        const whatsNewButton = document.querySelector('.footer-action[data-action="whatsnew"]');
        if (whatsNewButton) {
            whatsNewButton.addEventListener('click', () => {
                console.log('What\'s New button clicked!');
                this.whatsNewModal.showWhatsNewModal();
                trackEvent('Whats New Opened');
            });
        } else {
            console.error('What\'s New button not found!');
        }

        // Initialize Settings Modal
        this.settingsModal = new SettingsModal(this);

        // The CHAT tab on the right edge: only while community tasks are on (same setting)
        this.chat = new ChatPanel({ openFeedback: (from) => this.settingsModal.openFeedback(from) });
        this.chat.setEnabled(this.isGlobalEnabled);

        // What's New → SEND FEEDBACK opens the feedback box in Settings
        document.querySelector('.updates-popup')?.addEventListener('click', (e) => {
            if (!e.target.closest('.open-feedback')) return;
            e.preventDefault();
            e.stopPropagation();
            document.querySelector('.updates-popup').classList.remove('active');
            this.settingsModal.openFeedback('whats_new');
        });

        // Add new property for suggestions dropdown
        this.suggestionsDropdown = document.createElement('div');
        this.suggestionsDropdown.className = 'group-suggestions';
        this.taskInput.parentNode.insertBefore(this.suggestionsDropdown, this.taskInput.nextSibling);
        
        // Add input event listener for suggestions
        this.taskInput.addEventListener('input', () => {
            this.updateGhostText();
            this.showGroupSuggestions();
        });

        // Add keyboard navigation for suggestions
        this.taskInput.addEventListener('keydown', this.handleSuggestionNavigation.bind(this));
        
        // Render notes
        this.notesManager.renderNotes();

        // Initialize extension messaging
        this.initializeExtensionMessaging();

        // Render initial document state
        this.documentManager.renderDocuments();

        // Keep this tab current when another new tab saves (otherwise it later saves its stale copy over theirs)
        onExternalChange((key) => this.applyStoredChange(key));

        // --- AUTH MODAL LOGIC ---
        this.authButton = document.querySelector('.footer-action[data-action="auth"]');
        this.authModal = document.querySelector('.auth-modal');
        this.authContent = document.querySelector('.auth-content');
        this.closeAuthBtn = document.querySelector('.close-auth');
        this.authUserEmail = null;
        this.currentUser = null;

        // Show modal on button click
        this.authButton.addEventListener('click', () => {
            this.openAuthModal();
        });
        // Close modal on close button
        this.closeAuthBtn.addEventListener('click', () => {
            this.closeAuthModal();
        });
        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target === this.authModal) {
                this.closeAuthModal();
            }
        });

        onUserChange((user) => {
            const hadUser = Boolean(this.currentUser);
            this.currentUser = user;
            if (user) identifyUser(user);
            else if (hadUser || localStorage.getItem('matrix-mp-user-id')) resetUser();
            this.updateAuthUI();
        });

        // Update shortcut bar with user email if logged in
        this.updateAuthUI = () => {
            if (this.currentUser && this.currentUser.email) {
                this.authButton.textContent = `[${this.currentUser.email}]`;
                this.authButton.title = this.currentUser.email;
            } else {
                this.authButton.textContent = '[LOGIN/JOIN]';
                this.authButton.title = '';
            }
            // Update modal content if open
            if (this.authModal.classList.contains('active')) {
                this.renderAuthModal();
            }
        };

        this.showAuthError = (msg) => {
            if (!this.authContent) return;
            const err = document.createElement('div');
            err.style.color = '#ff5555';
            err.style.marginTop = '10px';
            err.textContent = msg;
            this.authContent.appendChild(err);
        };

        this.openAuthModal = () => {
            this.authModal.classList.add('active');
            trackEvent('Auth Modal Opened', { logged_in: Boolean(this.currentUser) });
            this.renderAuthModal();
        };
        this.closeAuthModal = () => {
            this.authModal.classList.remove('active');
        };

        // Last successful cloud save per key, and the last backup error (shown in the modal, not only the console)
        this.lastCloudSaveTimestamps = {};
        this.lastBackupError = null;
        onBackupSaved(({ key, timestamp }) => {
            this.lastCloudSaveTimestamps[key] = timestamp;
            this.lastBackupError = null;
            if (this.authModal.classList.contains('active')) this.renderAuthModal();
        });
        onBackupError(({ message }) => {
            this.lastBackupError = message;
            trackEvent('Backup Error', { error: String(message).slice(0, 200) }, { countsAsAction: false });
            if (this.authModal.classList.contains('active')) this.renderAuthModal();
        });

        // Merge arrays of objects by id; the cloud copy wins for ids both sides have
        this.mergeById = (localArr, cloudArr) => {
            if (!Array.isArray(localArr)) localArr = [];
            if (!Array.isArray(cloudArr)) cloudArr = [];
            const map = new Map();
            for (const item of localArr) if (item && item.id) map.set(item.id, item);
            for (const item of cloudArr) if (item && item.id) map.set(item.id, item);
            return Array.from(map.values());
        };

        this.importFromCloud = async () => {
            const showResult = (text, isError = false) => {
                if (!this.authContent) return;
                const msg = document.createElement('div');
                msg.style.color = isError ? '#ff5555' : 'var(--matrix-green)';
                msg.style.marginTop = '12px';
                msg.style.textAlign = 'center';
                msg.textContent = text;
                this.authContent.appendChild(msg);
            };
            let backup;
            try {
                backup = await fetchBackup();
            } catch (e) {
                showResult(`Import failed: ${e.message || e}`, true);
                trackEvent('Cloud Import Result', { ok: false });
                return;
            }
            const changedKeys = [];
            for (const k of BACKUP_KEYS) {
                const local = loadData(k, null);
                const cloud = backup[k];
                if (cloud === null || cloud === undefined) continue;
                const merged = (Array.isArray(local) || Array.isArray(cloud)) ? this.mergeById(local, cloud) : cloud;
                if (JSON.stringify(merged) !== JSON.stringify(local)) {
                    saveData(k, merged);
                    changedKeys.push(k);
                }
            }
            changedKeys.forEach((k) => this.applyStoredChange(k));
            trackEvent('Cloud Import Result', { ok: true, imported_any: changedKeys.length > 0, keys: changedKeys.length });
            this.renderAuthModal();
            showResult(changedKeys.length ? '✅ Data imported and merged from cloud.' : 'No new data to import.');
        };

        this.renderAuthModal = () => {
            if (!this.authContent) return;
            this.authContent.innerHTML = '';
            if (this.currentUser) {
                // Show user info and logout
                const info = document.createElement('div');
                info.style.textAlign = 'center';
                const signedInAs = document.createElement('div');
                signedInAs.style.marginBottom = '10px';
                signedInAs.append('Signed in as ');
                const emailEl = document.createElement('b');
                emailEl.textContent = this.currentUser.email || '';
                signedInAs.appendChild(emailEl);
                info.appendChild(signedInAs);
                if (this.currentUser.displayName) {
                    const nameEl = document.createElement('div');
                    nameEl.style.marginBottom = '10px';
                    nameEl.textContent = this.currentUser.displayName;
                    info.appendChild(nameEl);
                }
                this.authContent.appendChild(info);
                // Show last saved timestamp if available
                const lastSaved = Object.values(this.lastCloudSaveTimestamps).length
                    ? new Date(Math.max(...Object.values(this.lastCloudSaveTimestamps))).toLocaleString()
                    : null;
                if (lastSaved) {
                    const ts = document.createElement('div');
                    ts.style.textAlign = 'center';
                    ts.style.fontSize = '13px';
                    ts.style.opacity = '0.7';
                    ts.style.marginBottom = '10px';
                    ts.textContent = `Data last saved to cloud: ${lastSaved}`;
                    this.authContent.appendChild(ts);
                }
                if (this.lastBackupError) {
                    const errEl = document.createElement('div');
                    errEl.style.textAlign = 'center';
                    errEl.style.fontSize = '13px';
                    errEl.style.color = '#ff5555';
                    errEl.style.marginBottom = '10px';
                    errEl.textContent = this.lastBackupError;
                    this.authContent.appendChild(errEl);
                }
                // Import from cloud button
                const importBtn = document.createElement('button');
                importBtn.textContent = 'Import data from cloud';
                importBtn.style.background = 'none';
                importBtn.style.border = '1px solid var(--matrix-green)';
                importBtn.style.color = 'var(--matrix-green)';
                importBtn.style.padding = '8px 24px';
                importBtn.style.cursor = 'pointer';
                importBtn.style.fontFamily = 'inherit';
                importBtn.style.fontSize = '14px';
                importBtn.style.borderRadius = '4px';
                importBtn.style.marginBottom = '12px';
                importBtn.addEventListener('click', () => {
                    trackEvent('Cloud Import Clicked');
                    importBtn.disabled = true;
                    importBtn.textContent = 'Importing...';
                    this.importFromCloud();
                });
                this.authContent.appendChild(importBtn);
                // Logout button
                const logoutBtn = document.createElement('button');
                logoutBtn.textContent = 'Sign Out';
                logoutBtn.style.marginTop = '16px';
                logoutBtn.style.background = 'none';
                logoutBtn.style.border = '1px solid var(--matrix-green)';
                logoutBtn.style.color = 'var(--matrix-green)';
                logoutBtn.style.padding = '8px 24px';
                logoutBtn.style.cursor = 'pointer';
                logoutBtn.style.fontFamily = 'inherit';
                logoutBtn.style.fontSize = '14px';
                logoutBtn.style.borderRadius = '4px';
                logoutBtn.addEventListener('click', async () => {
                    try {
                        await signOutUser();
                    } catch (e) {
                        this.showAuthError(e.message || String(e));
                    }
                });
                this.authContent.appendChild(logoutBtn);
            } else {
                // Add helpful message about cloud saving
                const helpMsg = document.createElement('div');
                helpMsg.style.marginBottom = '18px';
                helpMsg.style.color = 'var(--matrix-green)';
                helpMsg.style.fontSize = '15px';
                helpMsg.style.textAlign = 'center';
                helpMsg.innerHTML = `Sign in to <b>securely back up</b> your tasks, notes, documents, and diagrams to the <b>cloud</b>.<br><span style='opacity:0.7;font-size:13px;'>Without logging in, your data is only saved locally on this device.</span>`;
                this.authContent.appendChild(helpMsg);
                // Show Google login button
                const loginBtn = document.createElement('button');
                loginBtn.textContent = 'Sign in with Google';
                loginBtn.style.background = 'none';
                loginBtn.style.border = '1px solid var(--matrix-green)';
                loginBtn.style.color = 'var(--matrix-green)';
                loginBtn.style.padding = '8px 24px';
                loginBtn.style.cursor = 'pointer';
                loginBtn.style.fontFamily = 'inherit';
                loginBtn.style.fontSize = '14px';
                loginBtn.style.borderRadius = '4px';
                loginBtn.addEventListener('click', async () => {
                    this.authContent.innerHTML = '<div style="color:var(--matrix-green);margin-top:10px;">Opening Google sign-in...</div>';
                    trackEvent('Login Clicked');
                    try {
                        await signInWithGoogle();
                        // onUserChange re-renders the modal as signed in
                    } catch (e) {
                        const message = (e && (e.message || e.code)) || String(e);
                        console.error('Sign-in failed:', e);
                        this.renderAuthModal();
                        this.showAuthError(message);
                        trackEvent('Auth Error', { error: String(message).slice(0, 200) });
                    }
                });
                this.authContent.appendChild(loginBtn);
            }
        };
    }

    // The item being typed in right now, if any: which overlay it belongs to, and its id.
    getEditingItem() {
        const el = document.activeElement;
        if (!el || !el.closest) return null;
        if (el.matches('.task-edit-input, .subtask-input')) return { key: 'matrix-tasks', id: el.dataset.id };
        const note = el.closest('.note-item');
        if (note) return { key: 'matrix-notes', id: note.dataset.id };
        const docEl = el.closest('.document-item');
        if (docEl) return { key: 'matrix-documents', id: docEl.dataset.id };
        const entity = el.closest('.diagram-entity');
        if (entity) return { key: 'matrix-diagram-entities', id: entity.id };
        return null;
    }

    // A key changed in localStorage underneath this tab (another new tab, or a cloud import): reload it into the
    // manager that owns it and redraw. If the user is typing in an item of that list, keep this tab's version of
    // that item and hold the redraw until they leave it, so no keystrokes or focus are lost.
    applyStoredChange(key) {
        const editing = this.getEditingItem();
        const editingId = editing && editing.key === key ? editing.id : null;
        const reload = (current, fallback = []) => mergeKeepingEdited(loadData(key, fallback), current, editingId);

        switch (key) {
            case 'matrix-tasks':
                this.taskManager.tasks = reload(this.taskManager.tasks);
                this.taskManager.ensureCurrentTaskIsValid();
                this.renderWhenNotEditing(key, () => this.render());
                break;
            case 'matrix-current-task':
                this.taskManager.currentTaskId = loadData(key, null);
                this.taskManager.ensureCurrentTaskIsValid();
                this.render();
                break;
            case 'matrix-notes':
                this.notesManager.notes = reload(this.notesManager.notes);
                this.renderWhenNotEditing(key, () => this.notesManager.renderNotes());
                break;
            case 'matrix-documents':
                this.documentManager.documents = reload(this.documentManager.documents);
                this.renderWhenNotEditing(key, () => this.documentManager.renderDocuments());
                break;
            case 'matrix-diagram-entities':
            case 'matrix-diagram-connections': {
                const dm = this.diagramManager;
                dm.entities = key === 'matrix-diagram-entities' ? reload(dm.entities) : dm.entities;
                dm.connections = key === 'matrix-diagram-connections' ? loadData(key, []) : dm.connections;
                dm.nextEntityId = dm.calculateNextEntityId();
                this.renderWhenNotEditing('matrix-diagram-entities', () => dm.renderDiagram());
                break;
            }
            case 'matrix-activity-log':
                this.activityLogManager.events = this.activityLogManager.normalizeEvents(loadData(key, []));
                break;
            case 'globalTodosEnabled':
                this.isGlobalEnabled = loadData(key, true) !== false;
                this.globalToggle.checked = this.isGlobalEnabled;
                this.globalTodosContainer.style.display = this.isGlobalEnabled ? 'block' : 'none';
                this.chat?.setEnabled(this.isGlobalEnabled);
                break;
            default:
                break;
        }
    }

    renderWhenNotEditing(key, render) {
        const editing = this.getEditingItem();
        if (!editing || editing.key !== key) {
            render();
            return;
        }
        this.pendingRenders = this.pendingRenders || {};
        this.pendingRenders[key] = render;
        if (this.pendingRenderListener) return;
        this.pendingRenderListener = () => {
            // Wait a tick: focus may be moving to another item in the same list.
            setTimeout(() => {
                const now = this.getEditingItem();
                for (const [k, fn] of Object.entries(this.pendingRenders)) {
                    if (!now || now.key !== k) {
                        delete this.pendingRenders[k];
                        fn();
                    }
                }
                if (!Object.keys(this.pendingRenders).length) {
                    document.removeEventListener('focusout', this.pendingRenderListener);
                    this.pendingRenderListener = null;
                }
            }, 0);
        };
        document.addEventListener('focusout', this.pendingRenderListener);
    }

    initializeProgressBar() {
        for (let i = 0; i < 10; i++) {
            const block = document.createElement('div');
            block.className = 'progress-block';
            this.progressBar.appendChild(block);
        }
    }

    bindEvents() {
        this.taskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && e.target.value.trim()) {
                this.addTask(e.target.value.trim());
                e.target.value = '';
                this.ghostTextElement.textContent = '';
                this.taskInput.style.color = '#15FF00';
                this.taskInput.style.textShadow = 'none';
            }
        });

        this.taskList.addEventListener('click', (e) => {
            if (e.target.closest('.task-edit-input, .subtask-input')) {
                e.stopPropagation();
                return;
            }
            const subItem = e.target.closest('.subtask-item');
            if (subItem && subItem.dataset.subId) {
                e.stopPropagation();
                if (e.target.classList.contains('delete-btn')) {
                    this.taskManager.deleteSubtask(subItem.dataset.parent, subItem.dataset.subId);
                    this.render();
                } else {
                    this.taskManager.toggleSubtask(subItem.dataset.parent, subItem.dataset.subId);
                    subItem.classList.toggle('completed');
                }
                return;
            }
            const groupDelete = e.target.closest('.delete-group-btn');
            if (groupDelete) {
                e.stopPropagation();
                this.taskManager.deleteTask(groupDelete.dataset.id);
                this.render();
                return;
            }
            const taskItem = e.target.closest('.task-item');
            if (!taskItem) return;

            // Stop event propagation to prevent document.body click handler
            e.stopPropagation();

            if (e.target.closest('.due-hint-x')) {
                this.taskManager.setDueHint(taskItem.dataset.id, 'dismissed');
                trackEvent('Due Date Hint Dismissed');
                this.render();
            } else if (e.target.closest('.due-hint-link')) {
                this.clickDueHint(taskItem.dataset.id, e.target.closest('.due-hint'));
            } else if (e.target.classList.contains('delete-btn')) {
                this.deleteTask(taskItem.dataset.id);
            } else {
                this.toggleTask(taskItem.dataset.id);
            }
        });

        // Notes and documents: is either opened or typed in at all? Once per item per tab, never the content.
        const seenOnce = (kind, el) => {
            const key = `${kind}:${el.dataset.id || ''}`;
            if (this.seenItems.has(key)) return false;
            this.seenItems.add(key);
            return true;
        };
        document.addEventListener('focusin', (e) => {
            const note = e.target.closest && e.target.closest('.note-item');
            const docEl = e.target.closest && e.target.closest('.document-item');
            if (note && seenOnce('note-open', note)) trackEvent('Note Opened');
            if (docEl && seenOnce('doc-open', docEl)) trackEvent('Document Opened');
        });
        document.addEventListener('input', (e) => {
            const note = e.target.closest && e.target.closest('.note-item');
            const docEl = e.target.closest && e.target.closest('.document-item');
            if (note && seenOnce('note-edit', note)) trackEvent('Note Edited');
            if (docEl && seenOnce('doc-edit', docEl)) trackEvent('Document Edited');
        });

        this.bindContextMenu();
    }

    bindContextMenu() {
        this.taskList.addEventListener('contextmenu', (e) => {
            const groupHeader = e.target.closest('.group-header');
            if (groupHeader) {
                this.showGroupMenu(e, groupHeader.textContent.trim());
                return;
            }
            const taskItem = e.target.closest('.task-item');
            if (!taskItem) return;
            
            e.preventDefault();
            
            // Remove any existing context menus first
            const existingMenus = document.querySelectorAll('.matrix-context-menu');
            existingMenus.forEach(menu => menu.remove());
            
            const taskId = taskItem.dataset.id;
            const task = this.taskManager.tasks.find(t => t.id === taskId);
            if (!task) return;
            const isCurrentTask = taskId === this.taskManager.currentTaskId;
            
            const menu = document.createElement('div');
            menu.className = 'matrix-context-menu';
            menu.innerHTML = `
                <div class="menu-item ${isCurrentTask ? 'active' : ''}" data-action="current">
                    ${isCurrentTask ? 'UNSET CURRENT TASK' : 'SET AS CURRENT TASK'}
                </div>
                <div class="menu-item" data-action="edit">EDIT TASK</div>
                <div class="menu-item" data-action="subtask">ADD SUB-ITEM</div>
                <div class="menu-item ${task.pinned ? 'active' : ''}" data-action="pin">${task.pinned ? 'UNPIN' : 'PIN (COMES BACK EACH DAY)'}</div>
                <div class="menu-item" data-action="note">TURN INTO NOTE</div>
            `;
            
            // Get scroll position
            const scrollX = window.pageXOffset || document.documentElement.scrollLeft;
            const scrollY = window.pageYOffset || document.documentElement.scrollTop;
            
            document.body.appendChild(menu);
            const x = e.clientX + menu.offsetWidth > window.innerWidth ? window.innerWidth - menu.offsetWidth - 10 : e.clientX;
            const y = e.clientY + menu.offsetHeight > window.innerHeight ? window.innerHeight - menu.offsetHeight - 10 : e.clientY;
            menu.style.left = `${x + scrollX}px`;
            menu.style.top = `${y + scrollY}px`;
            
            menu.querySelectorAll('.menu-item').forEach((menuItem) => menuItem.addEventListener('click', (e) => {
                // Stop event propagation to prevent document.body click handler
                e.stopPropagation();
                document.body.removeChild(menu);
                document.removeEventListener('click', closeMenu);
                const action = menuItem.dataset.action;
                if (action === 'current') this.setCurrentTask(isCurrentTask ? null : taskId);
                else if (action === 'edit') this.startEdit(taskId);
                else if (action === 'subtask') this.startSubtask(taskId);
                else if (action === 'pin') this.togglePin(taskId);
                else if (action === 'note') this.convertToNote(taskId);
            }));
            
            // Close menu when clicking outside
            const closeMenu = (e) => {
                if (!menu.contains(e.target)) {
                    document.body.removeChild(menu);
                    document.removeEventListener('click', closeMenu);
                }
            };
            document.addEventListener('click', closeMenu);
        });
    }

    // Right-click on a group heading: SHARE THIS BOARD (says shared boards are coming, counts the click).
    showGroupMenu(e, group) {
        e.preventDefault();
        document.querySelectorAll('.matrix-context-menu').forEach(menu => menu.remove());
        const menu = document.createElement('div');
        menu.className = 'matrix-context-menu';
        menu.innerHTML = '<div class="menu-item" data-action="share-board">SHARE THIS BOARD</div>';
        document.body.appendChild(menu);
        const scrollX = window.pageXOffset || document.documentElement.scrollLeft;
        const scrollY = window.pageYOffset || document.documentElement.scrollTop;
        const x = e.clientX + menu.offsetWidth > window.innerWidth ? window.innerWidth - menu.offsetWidth - 10 : e.clientX;
        const y = e.clientY + menu.offsetHeight > window.innerHeight ? window.innerHeight - menu.offsetHeight - 10 : e.clientY;
        menu.style.left = `${x + scrollX}px`;
        menu.style.top = `${y + scrollY}px`;
        const closeMenu = (ev) => {
            if (!menu.contains(ev.target)) {
                menu.remove();
                document.removeEventListener('click', closeMenu);
            }
        };
        menu.querySelector('.menu-item').addEventListener('click', (ev) => {
            ev.stopPropagation();
            menu.remove();
            document.removeEventListener('click', closeMenu);
            const groupSize = this.taskManager.tasks.filter(t => !t.heading && (t.group || '').toUpperCase() === group).length;
            showShareBoard({
                from: 'group', groupSize, x: e.clientX, y: e.clientY,
                openFeedback: (from) => this.settingsModal.openFeedback(from)
            });
        });
        document.addEventListener('click', closeMenu);
    }

    setCurrentTask(taskId) {
        const previousTaskId = this.taskManager.currentTaskId;
        const previousTask = previousTaskId
            ? this.taskManager.tasks.find(task => task.id === previousTaskId) || null
            : null;

        this.taskManager.setCurrentTask(taskId);
        const nextTaskId = this.taskManager.currentTaskId;
        const nextTask = nextTaskId
            ? this.taskManager.tasks.find(task => task.id === nextTaskId) || null
            : null;
        
        // Keep the smooth animation by toggling classes
        const currentTask = this.taskList.querySelector('.current-task');
        if (currentTask) {
            currentTask.classList.remove('current-task');
        }
        
        if (taskId) {
            const clickedTask = this.taskList.querySelector(`[data-id="${taskId}"]`);
            if (clickedTask) {
                clickedTask.classList.add('current-task');
            }
        }

        if (previousTaskId === nextTaskId) {
            return;
        }

        if (previousTask) {
            this.activityLogManager.logTaskEvent('cleared_current', previousTask, {
                nextCurrentTaskId: nextTaskId,
                reason: nextTaskId ? 'switched_current_task' : 'unset_current_task'
            });
        }

        trackEvent(nextTask ? 'Current Task Set' : 'Current Task Unset');

        if (nextTask) {
            this.activityLogManager.logTaskEvent('set_current', nextTask, {
                previousCurrentTaskId: previousTaskId
            });
        }
    }

    addTask(text) {
        const { parsed, duplicate, ...task } = this.taskManager.addTask(text);

        if (task.heading) {
            if (!duplicate) trackEvent('Group Created', { empty: true });
            this.render();
            return;
        }

        this.activityLogManager.logTaskEvent('added', task, {}, task.timestamp);
        trackEvent('Task Added', {
            text_length: text.length,
            has_group: Boolean(parsed.group),
            task_count: this.taskManager.tasks.filter(t => !t.heading).length,
            is_urgent: parsed.category === 'urgent',
            ...shapeFlags(text, parsed),
            is_retype: this.isRetype(task.text),
            same_as_yesterday: this.rememberText(task.text)
        });
        this.recentTexts.push({ text: task.text, at: Date.now() });

        if (this.isGlobalEnabled) {
            addCommunityTask(task);
        }
        
        this.render();
    }

    // Typed again within 3 minutes of adding or deleting something 90%+ alike: the "retype to change it" path.
    isRetype(text) {
        const since = Date.now() - 3 * 60 * 1000;
        this.recentTexts = this.recentTexts.filter(r => r.at >= since);
        return this.recentTexts.some(r => similarity(r.text, text) >= 0.9);
    }

    // True if this exact text was added on an earlier local day. Keeps hashes only (never the text), last 500.
    rememberText(text) {
        const hashes = loadData('matrix-added-hashes', {});
        const hash = textHash(text);
        const today = localDay();
        const earlier = Boolean(hashes[hash]) && hashes[hash] !== today;
        hashes[hash] = today;
        const keys = Object.keys(hashes);
        if (keys.length > 500) keys.slice(0, keys.length - 500).forEach(k => delete hashes[k]);
        try { localStorage.setItem('matrix-added-hashes', JSON.stringify(hashes)); } catch (e) { /* full: skip */ }
        return earlier;
    }

    startEdit(id) {
        const task = this.taskManager.tasks.find(t => t.id === id);
        const el = this.taskList.querySelector(`.task-item[data-id="${id}"]`);
        const textEl = el && el.querySelector('.task-text');
        if (!task || !textEl) return;

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'task-edit-input';
        input.dataset.id = id;
        input.value = this.taskManager.editableText(task);
        input.spellcheck = false;
        el.draggable = false;
        el.classList.add('editing');
        textEl.replaceWith(input);
        input.focus();
        input.setSelectionRange(task.text.length, task.text.length);

        let done = false;
        const finish = (save) => {
            if (done) return;
            done = true;
            const result = save ? this.taskManager.editTask(id, input.value) : null;
            if (result) {
                const { before, after } = result;
                const changed = before.text !== after.text || before.group !== after.group || before.category !== after.category;
                if (changed) {
                    this.activityLogManager.logTaskEvent('edited', after, { previousText: before.text, previousGroup: before.group });
                    trackEvent('Task Edited', {
                        text_length_before: before.text.length,
                        text_length_after: after.text.length,
                        group_changed: before.group !== after.group,
                        urgency_changed: before.category !== after.category,
                        source: 'menu'
                    });
                }
            }
            this.render();
        };
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); finish(true); }
            else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
        });
        input.addEventListener('blur', () => finish(true));
    }

    startSubtask(parentId) {
        const el = this.taskList.querySelector(`.task-item[data-id="${parentId}"]`);
        if (!el) return;
        // Put the box after the parent's last sub-item
        let anchor = el;
        while (anchor.nextElementSibling && anchor.nextElementSibling.dataset.parent === parentId) anchor = anchor.nextElementSibling;

        const row = document.createElement('div');
        row.className = `subtask-item subtask-new ${el.classList.contains('grouped-task') ? 'grouped-task' : ''}`;
        row.dataset.parent = parentId;
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'subtask-input';
        input.dataset.id = parentId;
        input.placeholder = 'SUB-ITEM, ENTER TO ADD';
        input.spellcheck = false;
        row.appendChild(input);
        anchor.after(row);
        input.focus();

        let closed = false;
        const add = () => {
            const sub = this.taskManager.addSubtask(parentId, input.value);
            if (sub) trackEvent('Subtask Added', { count: (this.taskManager.tasks.find(t => t.id === parentId)?.subtasks || []).length });
            return sub;
        };
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (!add()) return;
                closed = true;
                this.render();
                this.startSubtask(parentId); // ready for the next one
            } else if (e.key === 'Escape') {
                e.preventDefault();
                closed = true;
                this.render();
            }
        });
        input.addEventListener('blur', () => {
            if (closed) return;
            closed = true;
            add();
            this.render();
        });
    }

    togglePin(id) {
        const task = this.taskManager.tasks.find(t => t.id === id);
        if (!task) return;
        this.taskManager.setPinned(id, !task.pinned);
        trackEvent(task.pinned ? 'Task Pinned' : 'Task Unpinned');
        this.render();
    }

    convertToNote(id) {
        const task = this.taskManager.tasks.find(t => t.id === id);
        if (!task) return;
        const note = this.notesManager.addNote();
        note.content = [task.text, ...(task.subtasks || []).map(s => `- ${s.text}`)].join('\n');
        this.notesManager.saveNotes();
        this.notesManager.renderNotes();

        const previousCurrentTaskId = this.taskManager.currentTaskId;
        const deleted = this.taskManager.deleteTask(id);
        if (deleted) {
            if (previousCurrentTaskId === id && this.taskManager.currentTaskId === null) {
                this.activityLogManager.logTaskEvent('cleared_current', deleted, { reason: 'task_deleted' });
            }
            this.activityLogManager.logTaskEvent('deleted', deleted, { reason: 'converted', converted_to: 'note' });
        }
        trackEvent('Task Converted To Note', { text_length: task.text.length });
        this.render();
    }

    clickDueHint(id, hintEl) {
        trackEvent('Due Date Hint Clicked');
        if (hintEl) {
            hintEl.classList.add('clicked');
            hintEl.textContent = 'DUE DATES ARE COMING. THANKS, THAT TELLS US YOU WANT THEM.';
        }
        setTimeout(() => {
            this.taskManager.setDueHint(id, 'clicked');
            if (!this.getEditingItem()) this.render();
        }, 4000);
    }

    toggleTask(id) {
        const previousTask = this.taskManager.tasks.find(task => task.id === id) || null;
        const previousCurrentTaskId = this.taskManager.currentTaskId;
        const updatedTask = this.taskManager.toggleTask(id);
        
        if (updatedTask) {
            trackEvent(updatedTask.completed ? 'Task Completed' : 'Task Uncompleted', {
                age_hours: updatedTask.timestamp ? Math.round((Date.now() - new Date(updatedTask.timestamp).getTime()) / 36e5) : null,
                was_current: previousCurrentTaskId === id
            });
            this.activityLogManager.logTaskEvent(updatedTask.completed ? 'completed' : 'uncompleted', updatedTask, {
                previousCompleted: previousTask ? previousTask.completed : null,
                nextCompleted: updatedTask.completed
            });

            if (
                previousCurrentTaskId === id &&
                updatedTask.completed &&
                this.taskManager.currentTaskId === null
            ) {
                this.activityLogManager.logTaskEvent('cleared_current', updatedTask, {
                    reason: 'task_completed'
                });
            }
        }
        
        // Update just the completed state without full re-render
        const taskElement = this.taskList.querySelector(`[data-id="${id}"]`);
        if (taskElement) {
            taskElement.classList.toggle('completed', updatedTask.completed);
        }
        
        this.updateProgress();
    }

    deleteTask(id) {
        const previousCurrentTaskId = this.taskManager.currentTaskId;
        const deletedTask = this.taskManager.deleteTask(id);

        if (deletedTask) {
            if (previousCurrentTaskId === deletedTask.id && this.taskManager.currentTaskId === null) {
                this.activityLogManager.logTaskEvent('cleared_current', deletedTask, {
                    reason: 'task_deleted'
                });
            }

            trackEvent('Task Deleted', { was_completed: Boolean(deletedTask.completed) });
            this.recentTexts.push({ text: deletedTask.text, at: Date.now() });
            this.activityLogManager.logTaskEvent('deleted', deletedTask, {
                reason: 'single_delete'
            });
        }

        this.render();
    }

    render() {
        // Get grouped tasks from taskManager
        const groupedTasks = this.taskManager.getGroupedTasks();

        // Generate HTML for each group
        const html = Object.entries(groupedTasks)
            .map(([group, tasks]) => {
                const heading = tasks.find(task => task.heading);
                tasks = tasks.filter(task => !task.heading);
                const isGroupCompleted = tasks.length > 0 && tasks.every(task => task.completed);
                
                return `
                    ${group !== 'UNGROUPED' ? `
                        <div class="group-header ${isGroupCompleted ? 'completed' : ''} ${heading && !tasks.length ? 'empty-group' : ''}">${escapeHtml(group)}</div>
                        ${heading && !tasks.length ? `<div class="empty-group-hint">TYPE A TASK WITH #${escapeHtml(group)} <button class="delete-group-btn" data-id="${heading.id}" title="Remove heading">×</button></div>` : ''}
                    ` : ''}
                    ${tasks.map(task => {
                        const timeDisplay = `<span class="task-time">${this.taskManager.formatTime(task.timestamp)}</span>`;
                        const showHint = task.dueHint === 'new' || task.dueHint === 'shown';
                        const grouped = task.group ? 'grouped-task' : '';
                        
                        return `
                            <div class="task-item ${task.completed ? 'completed' : ''} 
                                ${task.category} ${grouped} ${task.pinned ? 'pinned' : ''}
                                ${task.id === this.taskManager.currentTaskId ? 'current-task' : ''}" 
                                data-id="${task.id}"
                                draggable="true">
                                <button class="delete-btn">×</button>
                                <span class="task-text">${escapeHtml(task.text)}</span>${task.pinned ? '<span class="pin-mark" title="Pinned: comes back unticked each day">↻</span>' : ''}
                                ${showHint ? '<span class="due-hint"><span class="due-hint-link">MAKE THIS A DUE DATE?</span><span class="due-hint-x" title="Hide">×</span></span>' : ''}
                                ${timeDisplay}
                            </div>
                            ${(task.subtasks || []).map(sub => `
                                <div class="subtask-item ${sub.completed ? 'completed' : ''} ${grouped}" data-parent="${task.id}" data-sub-id="${sub.id}">
                                    <button class="delete-btn">×</button>
                                    <span>${escapeHtml(sub.text)}</span>
                                </div>
                            `).join('')}
                        `;
                    }).join('')}
                `;
            }).join('');

        this.taskList.innerHTML = html;
        this.updateProgress();

        // First time a task's due-date hint is drawn: count it once
        const newHints = this.taskManager.tasks.filter(t => t.dueHint === 'new');
        if (newHints.length) {
            newHints.forEach(t => {
                t.dueHint = 'shown';
                trackEvent('Due Date Hint Shown');
            });
            this.taskManager.saveTasks();
        }
    }

    updateProgress() {
        const { percentage, hasBacklogTasks } = this.taskManager.getProgressStats();
        
        this.progressText.textContent = `${percentage}% COMPLETE`;
        
        const blocks = this.progressBar.children;
        const filledBlocks = Math.floor(percentage / 10);
        
        Array.from(blocks).forEach((block, index) => {
            if (index < filledBlocks) {
                block.classList.add('filled');
            } else {
                block.classList.remove('filled');
            }
        });
    }

    updateGhostText() {
        const inputText = this.taskInput.value;
        
        if (inputText.includes('!urgent')) {
            this.taskInput.style.color = '#FFD700';
            this.taskInput.style.textShadow = '0 0 5px rgba(255, 215, 0, 0.5)';
        } else if (inputText) {
            this.taskInput.style.color = 'var(--matrix-green)';
            this.taskInput.style.textShadow = `
                0 0 2px rgba(var(--matrix-green-rgb), 0.6),
                0 0 4px rgba(var(--matrix-green-rgb), 0.4),
                0 0 6px rgba(var(--matrix-green-rgb), 0.2)
            `;
        }

        // Handle !urgent suggestions
        if (inputText.endsWith('!')) {
            this.ghostTextElement.textContent = inputText + 'urgent';
        } else if (inputText.endsWith('!u')) {
            this.ghostTextElement.textContent = inputText + 'rgent';
        } else if (inputText.endsWith('!ur')) {
            this.ghostTextElement.textContent = inputText + 'gent';
        } else if (inputText.endsWith('!urg')) {
            this.ghostTextElement.textContent = inputText + 'ent';
        } else if (inputText.endsWith('!urge')) {
            this.ghostTextElement.textContent = inputText + 'nt';
        } else if (inputText.endsWith('!urgen')) {
            this.ghostTextElement.textContent = inputText + 't';
        } else if (inputText && !inputText.includes('!urgent') && !inputText.includes('#')) {
            // Show both suggestions if neither exists
            const suggestion = ' !urgent #<group_name>';
            this.ghostTextElement.textContent = inputText + suggestion;
        } else if (inputText && !inputText.includes('!urgent')) {
            // Show only !urgent if # exists but !urgent doesn't
            const suggestion = ' !urgent';
            this.ghostTextElement.textContent = inputText + suggestion;
        } else if (inputText && !inputText.includes('#')) {
            // Show only #<group_name> if !urgent exists but # doesn't
            const suggestion = ' #<group_name>';
            this.ghostTextElement.textContent = inputText + suggestion;
        } else {
            this.ghostTextElement.textContent = '';
        }
    }

    handleDragStart(e) {
        const taskItem = e.target.closest('.task-item');
        if (!taskItem) return;
        
        taskItem.classList.add('dragging', 'lift');
        this.dragStartY = e.clientY;
        
        const dragImage = taskItem.cloneNode(true);
        dragImage.style.opacity = '0';
        document.body.appendChild(dragImage);
        e.dataTransfer.setDragImage(dragImage, 0, 0);
        setTimeout(() => document.body.removeChild(dragImage), 0);

        e.dataTransfer.setData('text/plain', taskItem.dataset.id);
        
        this.taskList.classList.add('dragging-active');
        document.body.classList.add('matrix-rain-active');
    }

    handleDragEnd(e) {
        const taskItem = e.target.closest('.task-item');
        if (!taskItem) return;
        
        taskItem.classList.remove('dragging', 'lift', 'dragging-between-groups');
        this.taskList.classList.remove('dragging-active');
        document.body.classList.remove('matrix-rain-active');
    }

    handleDragOver(e) {
        e.preventDefault();
        const taskItem = e.target.closest('.task-item');
        const draggingItem = this.taskList.querySelector('.dragging');
        
        if (!draggingItem) return;
        
        // Get groups of both items (for debugging/logging purposes only)
        const getDraggingGroup = (element) => {
            let current = element;
            while (current) {
                if (current.classList.contains('group-header')) {
                    return current.textContent.trim().toUpperCase();
                }
                current = current.previousElementSibling;
            }
            return null;
        };

        const draggingGroup = getDraggingGroup(draggingItem);
        const targetGroup = taskItem ? getDraggingGroup(taskItem) : null;

        // Check if dragging between groups and add special visual effect
        const isDraggingBetweenGroups = draggingGroup !== targetGroup;
        if (isDraggingBetweenGroups) {
            draggingItem.classList.add('dragging-between-groups');
        } else {
            draggingItem.classList.remove('dragging-between-groups');
        }

        console.log('Drag groups:', {
            draggingGroup,
            targetGroup,
            draggingText: draggingItem.textContent,
            targetText: taskItem?.textContent,
            isDraggingBetweenGroups
        });

        // An empty heading: drop the task under it
        const emptyHint = e.target.closest('.empty-group-hint');
        if (emptyHint) {
            emptyHint.after(draggingItem);
            return;
        }

        // Allow dragging between any groups
        if (taskItem && taskItem !== draggingItem) {
            const rect = taskItem.getBoundingClientRect();
            const threshold = rect.top + rect.height / 2;
            
            if (e.clientY < threshold) {
                taskItem.parentNode.insertBefore(draggingItem, taskItem);
            } else {
                taskItem.parentNode.insertBefore(draggingItem, taskItem.nextSibling);
            }
        }
    }

    handleDrop(e) {
        e.preventDefault();
        
        const droppedTask = this.taskList.querySelector('.dragging');
        if (!droppedTask) return;
        
        const taskId = droppedTask.dataset.id;
        const oldGroup = this.taskManager.tasks.find(t => t.id === taskId)?.group || null;
        
        // Determine the new group for the task based on its position in the DOM
        const findGroupHeader = (element) => {
            let current = element;
            while (current && current.previousElementSibling) {
                current = current.previousElementSibling;
                if (current.classList.contains('group-header')) {
                    return current.textContent.trim().toUpperCase();
                }
            }
            return null; // Default to no group (UNGROUPED)
        };

        // Get the new group for the task
        const newGroup = findGroupHeader(droppedTask);
        
        // Get the new order of all tasks from the DOM
        const newTaskOrder = Array.from(this.taskList.querySelectorAll('.task-item'))
            .map(item => {
                const id = item.dataset.id;
                return this.taskManager.tasks.find(t => t.id === id);
            });
        
        // Update task's group and order using the TaskManager
        const updatedTask = this.taskManager.updateTaskGroupAndOrder(taskId, newGroup, newTaskOrder);
        trackEvent('Task Moved', { between_groups: oldGroup !== newGroup });
        
        // Force a re-render to ensure consistent grouping
        this.render();

    }

    async loadGlobalTodos() {
        if (!this.isGlobalEnabled) return;
        try {
            this.renderGlobalTodos(await getTodaysCommunityTasks());
        } catch (error) {
            console.error('Error loading community tasks:', error);
        }
    }

    renderGlobalTodos(tasks) {
        if (!this.todoPositions) {
            this.todoPositions = new Map();
        }

        const container = document.querySelector('.global-todos');
        const tasksList = document.createElement('div');
        tasksList.className = 'global-tasks-list';
        
        const minSpacing = 80; // Minimum pixels between todos
        const todoWidth = 250; // Maximum width of a todo item
        const todoHeight = 60; // Approximate height of a todo item
        
        const findValidPosition = () => {
            const maxAttempts = 50;
            let attempts = 0;
            
            while (attempts < maxAttempts) {
                const minX = window.innerWidth * 0.3;
                const maxX = window.innerWidth - todoWidth;
                const x = minX + Math.random() * (maxX - minX);
                const y = Math.random() * (window.innerHeight - todoHeight);
                
                // Check if this position conflicts with any existing todos
                let hasConflict = false;
                for (const pos of this.todoPositions.values()) {
                    const distance = Math.sqrt(
                        Math.pow(x - pos.x, 2) + 
                        Math.pow(y - pos.y, 2)
                    );
                    if (distance < minSpacing) {
                        hasConflict = true;
                        break;
                    }
                }
                
                if (!hasConflict) {
                    return { x, y };
                }
                attempts++;
            }
            
            // If we couldn't find a non-conflicting position, use a grid-based fallback
            const index = this.todoPositions.size;
            const itemsPerRow = Math.floor((window.innerWidth - window.innerWidth * 0.3) / (todoWidth + minSpacing));
            const row = Math.floor(index / itemsPerRow);
            const col = index % itemsPerRow;
            return {
                x: (window.innerWidth * 0.3) + col * (todoWidth + minSpacing),
                y: row * (todoHeight + minSpacing)
            };
        };
        
        tasks.forEach((task, index) => {
            if (!this.todoPositions.has(task.id)) {
                const position = findValidPosition();
                this.todoPositions.set(task.id, {
                    ...position,
                    pulseSpeed: 5 + Math.random() * 5,
                    animationDelay: Math.random() * -10
                });
            }
            
            const params = this.todoPositions.get(task.id);
            
            const todoItem = document.createElement('div');
            todoItem.className = `global-todo-item ${task.completed ? 'completed' : ''}`;
            todoItem.style.cssText = `
                left: ${params.x}px;
                top: ${params.y}px;
                animation: pulse ${params.pulseSpeed}s infinite;
                animation-delay: ${params.animationDelay}s;
            `;
            
            const todoNumber = document.createElement('div');
            todoNumber.className = 'todo-number';
            todoNumber.textContent = `${(index + 1).toString().padStart(2, '0')}`;
            
            const todoText = document.createElement('div');
            todoText.className = 'todo-text';
            todoText.textContent = task.text;
            
            todoItem.appendChild(todoNumber);
            todoItem.appendChild(todoText);
            tasksList.appendChild(todoItem);
        });
        
        container.innerHTML = '';
        container.appendChild(tasksList);
        
        // Clean up positions for removed todos
        for (const [id] of this.todoPositions) {
            if (!tasks.find(task => task.id === id)) {
                this.todoPositions.delete(id);
            }
        }
    }

    clearCompleted() {
        const previousCurrentTaskId = this.taskManager.currentTaskId;
        const completedTasks = this.taskManager.clearCompleted();

        completedTasks.forEach(task => {
            if (previousCurrentTaskId === task.id && this.taskManager.currentTaskId === null) {
                this.activityLogManager.logTaskEvent('cleared_current', task, {
                    reason: 'clear_completed'
                });
            }

            this.activityLogManager.logTaskEvent('deleted', task, {
                reason: 'clear_completed'
            });
        });
        
        
        this.render();
    }

    showGroupSuggestions() {
        const inputText = this.taskInput.value;
        const hashIndex = inputText.lastIndexOf('#');
        
        if (hashIndex === -1) {
            this.suggestionsDropdown.style.display = 'none';
            return;
        }

        const groupPrefix = inputText.slice(hashIndex + 1).toLowerCase();
        
        // Get existing groups from taskManager
        const existingGroups = this.taskManager.getExistingGroups();
        
        // Filter groups that match the current input (case-insensitive)
        const matchingGroups = existingGroups
            .filter(group => group.toLowerCase().startsWith(groupPrefix))
            .slice(0, 5); // Limit to 5 suggestions
        
        if (matchingGroups.length === 0) {
            this.suggestionsDropdown.style.display = 'none';
            return;
        }

        // Show matching groups
        this.suggestionsDropdown.innerHTML = matchingGroups
            .map((group, index) => `
                <div class="group-suggestion" data-index="${index}">${group}</div>
            `).join('');
        
        this.suggestionsDropdown.style.display = 'block';
        
        // Add click handlers for suggestions
        this.suggestionsDropdown.querySelectorAll('.group-suggestion').forEach(el => {
            el.addEventListener('click', () => {
                this.selectGroupSuggestion(el.textContent);
            });
        });
    }

    selectGroupSuggestion(groupName) {
        const inputText = this.taskInput.value;
        const hashIndex = inputText.lastIndexOf('#');
        
        // Replace the partial group name with the selected one and add a space
        this.taskInput.value = inputText.slice(0, hashIndex + 1) + groupName + ' ';
        
        // Hide dropdown
        this.suggestionsDropdown.style.display = 'none';
        
        // Focus back on input
        this.taskInput.focus();
        
        // Trigger ghost text update
        this.updateGhostText();
    }

    handleSuggestionNavigation(e) {
        if (this.suggestionsDropdown.style.display === 'none') return;
        
        const suggestions = this.suggestionsDropdown.querySelectorAll('.group-suggestion');
        const currentIndex = Array.from(suggestions).findIndex(el => el.classList.contains('selected'));
        
        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                if (currentIndex === -1) {
                    // If nothing is selected, select the first item
                    suggestions[0]?.classList.add('selected');
                } else if (currentIndex < suggestions.length - 1) {
                    suggestions[currentIndex].classList.remove('selected');
                    suggestions[currentIndex + 1].classList.add('selected');
                }
                break;
                
            case 'ArrowUp':
                e.preventDefault();
                if (currentIndex > 0) {
                    suggestions[currentIndex].classList.remove('selected');
                    suggestions[currentIndex - 1].classList.add('selected');
                }
                break;
                
            case 'Enter':
                if (suggestions.length > 0) {
                    e.preventDefault();
                    // If nothing is selected, select first suggestion
                    const selectedSuggestion = this.suggestionsDropdown.querySelector('.group-suggestion.selected') 
                        || suggestions[0];
                    this.selectGroupSuggestion(selectedSuggestion.textContent);
                }
                break;
                
            case 'Escape':
                this.suggestionsDropdown.style.display = 'none';
                break;
        }
    }

    bindPageContextMenu() {
        // Listen for right-click on the page to show custom context menu
        document.body.addEventListener('contextmenu', (e) => {
            // Skip if right-clicking on a task item or diagram node
            const taskItem = e.target.closest('.task-item, .subtask-item, .group-header');
            const diagramNode = e.target.closest('.diagram-block');
            
            if (taskItem || diagramNode) return;
            
            e.preventDefault();
            
            // Remove any existing context menus first
            const existingMenus = document.querySelectorAll('.matrix-context-menu');
            existingMenus.forEach(menu => menu.remove());
            
            // Create our custom menu with categorized items
            const menu = document.createElement('div');
            menu.className = 'matrix-context-menu';
            menu.innerHTML = `
                <div class="menu-category">NOTES</div>
                <div class="menu-item" data-action="add-note">ADD NOTE</div>
                
                <div class="menu-category">DOCUMENTS</div>
                <div class="menu-item" data-action="add-document">ADD DOCUMENT</div>
                
                <div class="menu-category">DIAGRAMS</div>
                <div class="menu-item" data-action="add-diagram-block">ADD BLOCK</div>
                <div class="menu-item" data-action="add-dashed-block">ADD DASHED BLOCK</div>
            `;
            
            // First append menu to get its dimensions
            document.body.appendChild(menu);
            
            // Calculate position to avoid going off screen
            const { clientX, clientY } = e;
            const { innerWidth, innerHeight } = window;
            const { offsetWidth, offsetHeight } = menu;
            const scrollX = window.pageXOffset || document.documentElement.scrollLeft;
            const scrollY = window.pageYOffset || document.documentElement.scrollTop;
            
            // Position the menu (ensure it doesn't go off screen)
            // Add scroll position to convert client coordinates to page coordinates
            const menuX = clientX + offsetWidth > innerWidth 
                ? innerWidth - offsetWidth - 10 + scrollX // 10px margin from right edge
                : clientX + scrollX;
                
            const menuY = clientY + offsetHeight > innerHeight 
                ? innerHeight - offsetHeight - 10 + scrollY // 10px margin from bottom edge
                : clientY + scrollY;
            
            menu.style.left = `${menuX}px`;
            menu.style.top = `${menuY}px`;
            
            // Capture the position for creating elements later
            // Use page coordinates (including scroll) for creating elements
            const position = { 
                x: clientX + scrollX, 
                y: clientY + scrollY 
            };
            
            // Add event listeners for menu items
            menu.querySelectorAll('.menu-item').forEach(item => {
                item.addEventListener('click', (e) => {
                    e.stopPropagation();
                    
                    const action = item.getAttribute('data-action');
                    trackEvent('Item Created', { kind: String(action).replace('add-', ''), source: 'page_menu' });
                    
                    if (action === 'add-note') {
                        this.notesManager.addNote(position.x, position.y);
                    } else if (action === 'add-document') {
                        this.documentManager.addDocument(position.x, position.y);
                    } else if (action === 'add-diagram-block') {
                        this.diagramManager.createEntity(position.x, position.y);
                    } else if (action === 'add-dashed-block') {
                        this.diagramManager.createEntity(position.x, position.y, true);
                    }
                    
                    document.body.removeChild(menu);
                });
            });
            
            // Close menu when clicking outside
            const closeMenu = (e) => {
                if (!menu.contains(e.target)) {
                    if (document.body.contains(menu)) {
                        document.body.removeChild(menu);
                    }
                    document.removeEventListener('click', closeMenu);
                }
            };
            document.addEventListener('click', closeMenu);
        });
    }

    // Handle messages from Chrome extension
    initializeExtensionMessaging() {
        // Set up Chrome extension message listener
        try {
            chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
                console.log("Received message from extension:", message);
                trackEvent('Item Created', { kind: message.action, source: 'browser_menu' });
                
                if (message.action === "addNote") {
                    // Create note in the center of the screen when triggered from extension
                    this.notesManager.addNote();
                } else if (message.action === "addDocument") {
                    // Create document in the center of the screen when triggered from extension
                    this.documentManager.addDocument();
                } else if (message.action === "addDiagramBlock") {
                    // Create a regular block in the center of the screen
                    const centerX = window.innerWidth / 2;
                    const centerY = window.innerHeight / 2;
                    this.diagramManager.createEntity(centerX, centerY);
                } else if (message.action === "addDashedBlock") {
                    // Create a dashed block in the center of the screen
                    const centerX = window.innerWidth / 2;
                    const centerY = window.innerHeight / 2;
                    this.diagramManager.createEntity(centerX, centerY, true);
                }
                
                // Make sure to free up the event listener by returning false if not using sendResponse
                return true; // Required for async response
            });
        } catch (e) {
            console.error("Failed to set up Chrome extension messaging:", e);
        }
    }
}

new MatrixTodo();
