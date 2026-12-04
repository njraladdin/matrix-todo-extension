import { trackEvent } from './mixpanel.js';
import { saveData, loadData } from './storage.js';
import { generateId } from './id.js';
import { ACTIVITY_LOG_KEY } from './activity-log.js';
import { sendFeedback } from './cloud.js';

class SettingsModal {
    constructor(matrixTodo) {
        this.matrixTodo = matrixTodo; // Reference to the main app
        this.activityLogManager = matrixTodo.activityLogManager;
        
        // Find DOM elements
        this.settingsWheel = document.querySelector('.footer-action[data-action="settings"]');
        this.modal = document.querySelector('.settings-modal');
        this.closeButton = document.querySelector('.close-settings');
        this.historyContainer = document.querySelector('.history-container');
        this.downloadDataButton = document.querySelector('.download-data-button');
        this.exportStatus = document.querySelector('.export-status');
        this.importInput = document.querySelector('.settings-import-input');
        this.importDataButton = document.querySelector('.import-data-button');
        this.clearImportButton = document.querySelector('.clear-import-button');
        this.importStatus = document.querySelector('.import-status');
        this.feedbackInput = document.querySelector('.feedback-input');
        this.feedbackContact = document.querySelector('.feedback-contact');
        this.feedbackSend = document.querySelector('.feedback-send-button');
        this.feedbackStatus = document.querySelector('.feedback-status');
        this.lastFeedbackAt = 0;
        this.feedbackOpenedFrom = null;
        
        this.bindEvents();
        this.bindFeedback();
    }
    
    bindEvents() {
        // Open settings modal
        this.settingsWheel.addEventListener('click', () => {
            this.openModal();
        });
        
        // Close settings modal when clicking close button
        this.closeButton.addEventListener('click', () => {
            this.closeModal();
        });

        if (this.downloadDataButton) {
            this.downloadDataButton.addEventListener('click', () => {
                this.downloadAllData();
                trackEvent('Data Exported');
            });
        }

        if (this.importDataButton) {
            this.importDataButton.addEventListener('click', () => {
                this.importPastedData();
                trackEvent('Data Import Clicked');
            });
        }

        if (this.clearImportButton) {
            this.clearImportButton.addEventListener('click', () => {
                if (this.importInput) {
                    this.importInput.value = '';
                }
                this.renderImportStatus('Paste JSON to import tasks, notes, documents, diagrams, activity log data, or an older backup.');
            });
        }
        
        // Close settings modal when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.closeModal();
            }
        });
    }
    
    bindFeedback() {
        if (!this.feedbackInput || !this.feedbackSend) return;
        this.feedbackInput.addEventListener('focus', () => {
            if (this.feedbackOpenedFrom) return;
            this.feedbackOpenedFrom = 'settings';
            trackEvent('Feedback Opened', { from: 'settings' });
        });
        this.feedbackSend.addEventListener('click', async () => {
            const text = this.feedbackInput.value.trim();
            if (!text) {
                this.feedbackStatus.textContent = 'Type something first.';
                return;
            }
            if (Date.now() - this.lastFeedbackAt < 60 * 1000) {
                this.feedbackStatus.textContent = 'Sent a moment ago. Try again in a minute.';
                return;
            }
            this.feedbackSend.disabled = true;
            this.feedbackStatus.textContent = 'Sending...';
            const contact = this.feedbackContact ? this.feedbackContact.value.trim() : '';
            // Firestore waits for the server: offline, the send just hangs, so say so after a while
            const slow = setTimeout(() => {
                this.feedbackStatus.textContent = 'Still sending (offline?). Keep this tab open and it will go through.';
            }, 15000);
            try {
                await sendFeedback({ text, contact });
                this.lastFeedbackAt = Date.now();
                this.feedbackInput.value = '';
                if (this.feedbackContact) this.feedbackContact.value = '';
                this.feedbackStatus.textContent = 'Thanks, sent.';
                trackEvent('Feedback Sent', { has_contact: Boolean(contact), text_length: text.length });
            } catch (e) {
                console.error('Feedback failed:', e);
                this.feedbackStatus.textContent = "Couldn't send (are you offline?). Your text is still here.";
                trackEvent('Feedback Failed', { error: String(e && (e.code || e.message) || e).slice(0, 100) }, { countsAsAction: false });
            } finally {
                clearTimeout(slow);
                this.feedbackSend.disabled = false;
            }
        });
    }

    // From What's New: open Settings with the feedback box in view
    openFeedback(from) {
        this.openModal();
        if (!this.feedbackOpenedFrom) {
            this.feedbackOpenedFrom = from;
            trackEvent('Feedback Opened', { from });
        }
        if (this.feedbackInput) {
            this.feedbackInput.scrollIntoView({ block: 'center' });
            this.feedbackInput.focus();
        }
    }

    openModal() {
        this.modal.classList.add('active');
        trackEvent('Settings Opened');
        this.renderHistory();
        this.renderExportStatus();
        this.renderImportStatus();
    }
    
    closeModal() {
        this.modal.classList.remove('active');
    }

    getHistoryDisplayDate(dateKey) {
        const parsed = this.activityLogManager.parseDayKey(dateKey);
        return parsed ? parsed.toLocaleDateString() : dateKey;
    }

    getActivityActionLabel(event) {
        const labels = {
            added: 'ADDED',
            set_current: 'SET CURRENT',
            cleared_current: 'CLEARED CURRENT',
            completed: 'DONE',
            uncompleted: 'UNDONE',
            deleted: 'DELETED'
        };

        return labels[event?.action] || String(event?.action || 'UPDATED').toUpperCase().replace(/_/g, ' ');
    }

    getActivityEventClasses(event) {
        const classes = ['history-task', `event-${event.action}`, `entity-${event.entityType}`];

        if (event.snapshot?.category) {
            classes.push(String(event.snapshot.category));
        }
        if (event.action === 'completed' || event.action === 'deleted') {
            classes.push('completed');
        }

        return classes.join(' ');
    }

    getActivityEventText(event) {
        const snapshot = event?.snapshot || {};

        if (event?.entityType === 'task') {
            return snapshot.text || '[BLANK]';
        }

        return snapshot.title || snapshot.content || event?.entityType?.toUpperCase() || 'ACTIVITY';
    }
    
    renderHistory() {
        if (!this.historyContainer) return;

        const historyDays = this.activityLogManager.getEventsGroupedByDay();

        const html = historyDays.map(([dateKey, dayEvents]) => {
            const events = Array.isArray(dayEvents) ? dayEvents : [];
            
            return `
                <div class="history-day">
                    <div class="history-date">${this.getHistoryDisplayDate(dateKey)}</div>
                    <div class="history-tasks">
                        ${events.map(event => `
                            <div class="${this.getActivityEventClasses(event)}">
                                <span class="history-time">
                                    ${new Date(event.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                </span>
                                <span class="history-action">${this.getActivityActionLabel(event)}</span>
                                <span class="history-text">${this.getActivityEventText(event)}</span>
                                ${event.snapshot?.group ? `<span class="history-group">#${event.snapshot.group}</span>` : ''}
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }).join('');

        this.historyContainer.innerHTML = html;
    }

    renderExportStatus(message = null) {
        if (!this.exportStatus) return;

        if (message) {
            this.exportStatus.textContent = message;
            return;
        }

        const summary = this.getExportSummary();
        this.exportStatus.textContent =
            `${summary.totalRecords} content records ` +
            `(${summary.tasks} tasks, ${summary.notes} notes, ${summary.documents} documents, ` +
            `${summary.diagrams} diagram blocks, ${summary.connections} connections, ${summary.activityEntries} activity events).`;
    }

    renderImportStatus(message = null) {
        if (!this.importStatus) return;

        this.importStatus.textContent = message || 'Paste JSON to import tasks, notes, documents, diagrams, activity log data, or an older backup.';
    }

    getExportSummary() {
        const tasks = this.matrixTodo.taskManager?.tasks || [];
        const notes = this.matrixTodo.notesManager?.notes || [];
        const documents = this.matrixTodo.documentManager?.documents || [];
        const entities = this.matrixTodo.diagramManager?.entities || [];
        const connections = this.matrixTodo.diagramManager?.connections || [];
        const activityEntries = this.activityLogManager?.events?.length || 0;

        return {
            tasks: tasks.length,
            notes: notes.length,
            documents: documents.length,
            diagrams: entities.length,
            connections: connections.length,
            activityEntries,
            totalRecords: tasks.length + notes.length + documents.length + entities.length + connections.length + activityEntries
        };
    }

    getExportTask(task) {
        return {
            text: String(task?.text || '[BLANK]'),
            timestamp: task?.timestamp || null,
            completed: Boolean(task?.completed),
            category: task?.category || 'normal',
            group: task?.group ? String(task.group).toUpperCase() : null
        };
    }

    getExportNote(note) {
        return {
            content: String(note?.content || '')
        };
    }

    getExportDocument(document) {
        return {
            title: document?.title ? String(document.title) : 'UNTITLED DOCUMENT',
            content: String(document?.content || '')
        };
    }

    getExportDiagrams() {
        const entities = this.matrixTodo.diagramManager?.entities || [];
        const connections = this.matrixTodo.diagramManager?.connections || [];
        const entityLookup = new Map(entities.map(entity => [entity.id, entity]));

        return {
            blocks: entities.map(entity => ({
                content: String(entity?.content || ''),
                type: entity?.type || 'block',
                isDashed: Boolean(entity?.isDashed)
            })),
            connections: connections.map(connection => {
                const source = entityLookup.get(connection.source);
                const target = entityLookup.get(connection.target);

                return {
                    from: source?.content ? String(source.content) : String(connection.source || ''),
                    to: target?.content ? String(target.content) : String(connection.target || '')
                };
            })
        };
    }

    getExportActivityEvent(event) {
        return {
            timestamp: event?.timestamp || new Date().toISOString(),
            entityType: event?.entityType || 'task',
            action: event?.action || 'updated',
            content: event?.snapshot?.text || event?.snapshot?.title || event?.snapshot?.content || '',
            group: event?.snapshot?.group || null,
            category: event?.snapshot?.category || null,
            completed: event?.snapshot?.completed ?? null
        };
    }

    getExportPayload() {
        const exportedAt = new Date().toISOString();
        const summary = this.getExportSummary();
        const currentTask = this.matrixTodo.taskManager?.tasks?.find(
            task => task.id === this.matrixTodo.taskManager?.currentTaskId
        ) || null;

        return {
            app: 'matrix-todo-tab',
            exportFormat: 'matrix-todo-content-export-v1',
            exportedAt,
            summary,
            currentTask: currentTask ? this.getExportTask(currentTask) : null,
            tasks: (this.matrixTodo.taskManager?.tasks || []).map(task => this.getExportTask(task)),
            notes: (this.matrixTodo.notesManager?.notes || []).map(note => this.getExportNote(note)),
            documents: (this.matrixTodo.documentManager?.documents || []).map(document => this.getExportDocument(document)),
            diagrams: this.getExportDiagrams(),
            activityLog: (this.activityLogManager?.events || []).map(event => this.getExportActivityEvent(event))
        };
    }

    getExportTimestamp(exportedAt) {
        return exportedAt
            .replace(/[:.]/g, '-')
            .replace('T', '_')
            .replace('Z', '');
    }

    downloadJsonFile(filename, payload) {
        const json = JSON.stringify(payload, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    downloadAllData() {
        try {
            const payload = this.getExportPayload();
            const timestamp = this.getExportTimestamp(payload.exportedAt);
            const filename = `matrix-todo-export-${timestamp}.json`;
            this.downloadJsonFile(filename, payload);

            const localTime = new Date(payload.exportedAt).toLocaleString();
            this.renderExportStatus(`Downloaded ${filename} with ${payload.summary.totalRecords} content records on ${localTime}.`);
        } catch (error) {
            console.error('Error exporting data:', error);
            this.renderExportStatus('Unable to export your data right now. Check the console for details.');
        }
    }

    safeJsonParse(value) {
        if (typeof value !== 'string' || !value.trim()) {
            return null;
        }

        try {
            return JSON.parse(value);
        } catch (error) {
            console.error('Error parsing JSON input:', error);
            throw error;
        }
    }

    makeId(prefix = 'item') {
        return generateId(prefix);
    }

    mergeById(existingItems, incomingItems, key = 'id') {
        const map = new Map();
        (Array.isArray(existingItems) ? existingItems : []).forEach(item => {
            if (item && item[key] !== undefined && item[key] !== null) {
                map.set(String(item[key]), item);
            }
        });
        (Array.isArray(incomingItems) ? incomingItems : []).forEach(item => {
            if (!item) return;
            const itemKey = item[key] !== undefined && item[key] !== null ? String(item[key]) : this.makeId('generated');
            map.set(itemKey, { ...(map.get(itemKey) || {}), ...item, [key]: itemKey });
        });
        return Array.from(map.values());
    }

    isTask(item) {
        return item && typeof item === 'object' &&
            (typeof item.text === 'string' || typeof item.completed === 'boolean' || item.category || item.group);
    }

    isActivityEvent(item) {
        return item && typeof item === 'object' &&
            typeof item.timestamp === 'string' &&
            typeof item.entityType === 'string' &&
            typeof item.action === 'string';
    }

    isNote(item) {
        return item && typeof item === 'object' &&
            typeof item.content === 'string' &&
            item.position &&
            typeof item.position.x === 'number' &&
            typeof item.position.y === 'number' &&
            !('title' in item) &&
            !('type' in item) &&
            !('source' in item) &&
            !('target' in item);
    }

    isDocument(item) {
        return item && typeof item === 'object' &&
            typeof item.content === 'string' &&
            item.position &&
            typeof item.position.x === 'number' &&
            typeof item.position.y === 'number' &&
            ('title' in item || 'isExpanded' in item);
    }

    isDiagramEntity(item) {
        return item && typeof item === 'object' &&
            item.position &&
            typeof item.position.x === 'number' &&
            typeof item.position.y === 'number' &&
            ('type' in item || 'isDashed' in item) &&
            !('title' in item);
    }

    isDiagramConnection(item) {
        return item && typeof item === 'object' &&
            typeof item.source === 'string' &&
            typeof item.target === 'string';
    }

    isTaskHistoryObject(value) {
        if (!value || typeof value !== 'object' || Array.isArray(value)) {
            return false;
        }

        const entries = Object.entries(value);
        if (entries.length === 0) {
            return false;
        }

        return entries.every(([date, tasks]) => {
            if (!Array.isArray(tasks) || !date) {
                return false;
            }

            return tasks.every(task => this.isTask(task));
        });
    }

    normalizeTask(item) {
        return {
            id: String(item.id || this.makeId('task')),
            text: String(item.text || item.title || '[BLANK]'),
            completed: Boolean(item.completed),
            category: item.category || 'normal',
            group: item.group ? String(item.group).toUpperCase() : null,
            timestamp: item.timestamp || new Date().toISOString()
        };
    }

    normalizeNote(item) {
        return {
            id: String(item.id || this.makeId('note')),
            content: String(item.content || ''),
            timestamp: item.timestamp || new Date().toISOString(),
            position: {
                x: Number(item.position?.x ?? 0),
                y: Number(item.position?.y ?? 0)
            }
        };
    }

    normalizeDocument(item) {
        return {
            id: String(item.id || this.makeId('document')),
            title: item.title ? String(item.title) : 'UNTITLED DOCUMENT',
            content: String(item.content || ''),
            timestamp: item.timestamp || new Date().toISOString(),
            position: {
                x: Number(item.position?.x ?? 0),
                y: Number(item.position?.y ?? 0)
            },
            isExpanded: item.isExpanded !== false
        };
    }

    normalizeDiagramEntity(item) {
        return {
            id: String(item.id || this.makeId('entity')),
            type: item.type || 'block',
            content: String(item.content || ''),
            position: {
                x: Number(item.position?.x ?? 0),
                y: Number(item.position?.y ?? 0)
            },
            isDashed: Boolean(item.isDashed)
        };
    }

    normalizeDiagramConnection(item) {
        return {
            id: String(item.id || this.makeId('connection')),
            source: String(item.source),
            target: String(item.target)
        };
    }

    detectArrayType(items) {
        if (!Array.isArray(items) || items.length === 0) {
            return null;
        }

        const sample = items.find(Boolean);
        if (!sample || typeof sample !== 'object') {
            return null;
        }

        if (items.every(item => this.isDiagramConnection(item))) return 'diagramConnections';
        if (items.every(item => this.isActivityEvent(item))) return 'activityLog';
        if (items.every(item => this.isDocument(item))) return 'documents';
        if (items.every(item => this.isNote(item))) return 'notes';
        if (items.every(item => this.isTask(item))) return 'tasks';
        if (items.every(item => this.isDiagramEntity(item))) return 'diagramEntities';

        return null;
    }

    extractImportBuckets(parsed) {
        const buckets = {
            tasks: [],
            notes: [],
            documents: [],
            diagramEntities: [],
            diagramConnections: [],
            activityLog: [],
            legacyTaskHistory: null,
            currentTaskId: null,
            globalTodosEnabled: null,
            seenUpdates: null,
            detectedType: null
        };

        if (Array.isArray(parsed)) {
            const detectedType = this.detectArrayType(parsed);
            if (!detectedType) {
                throw new Error('Unable to detect the item type in this array.');
            }
            buckets[detectedType] = parsed;
            buckets.detectedType = detectedType;
            return buckets;
        }

        if (!parsed || typeof parsed !== 'object') {
            throw new Error('Import data must be a JSON array or object.');
        }

        if (
            parsed.exportFormat === 'matrix-todo-content-export-v1' ||
            parsed.exportFormat === 'matrix-todo-backup-v1' ||
            parsed.exportFormat === 'matrix-todo-backup-v2' ||
            parsed.data ||
            parsed.storageSnapshot
        ) {
            if (parsed.exportFormat === 'matrix-todo-content-export-v1') {
                buckets.tasks = parsed.tasks || [];
                buckets.notes = parsed.notes || [];
                buckets.documents = parsed.documents || [];
                buckets.diagramEntities = (parsed.diagrams?.blocks || []).map(block => ({
                    content: block?.content || '',
                    type: block?.type || 'block',
                    isDashed: Boolean(block?.isDashed)
                }));
                buckets.activityLog = (parsed.activityLog || []).map(event => ({
                    timestamp: event?.timestamp || new Date().toISOString(),
                    entityType: event?.entityType || 'task',
                    action: event?.action || 'updated',
                    snapshot: {
                        text: event?.content || '',
                        content: event?.content || '',
                        title: event?.content || '',
                        group: event?.group || null,
                        category: event?.category || 'normal',
                        completed: Boolean(event?.completed)
                    }
                }));
                buckets.detectedType = 'contentExport';
                return buckets;
            }

            const data = parsed.data || {};
            const storage = parsed.storageSnapshot || {};

            buckets.tasks = data.tasks || storage['matrix-tasks'] || [];
            buckets.notes = data.notes || storage['matrix-notes'] || [];
            buckets.documents = data.documents || storage['matrix-documents'] || [];
            buckets.diagramEntities = data.diagrams?.entities || storage['matrix-diagram-entities'] || [];
            buckets.diagramConnections = data.diagrams?.connections || storage['matrix-diagram-connections'] || [];
            buckets.activityLog = data.activityLog || storage[ACTIVITY_LOG_KEY] || [];
            buckets.legacyTaskHistory = data.taskHistory || storage['matrix-tasks-history'] || null;
            buckets.currentTaskId = data.currentTaskId ?? storage['matrix-current-task'] ?? null;
            buckets.globalTodosEnabled = data.settings?.globalTodosEnabled ?? storage.globalTodosEnabled ?? null;
            buckets.seenUpdates = data.uiState?.seenUpdates || storage['matrix-todo-seen-updates'] || null;
            buckets.detectedType = 'fullBackup';
            return buckets;
        }

        if (this.isTaskHistoryObject(parsed)) {
            buckets.legacyTaskHistory = parsed;
            buckets.detectedType = 'legacyTaskHistory';
            return buckets;
        }

        if (
            Array.isArray(parsed[ACTIVITY_LOG_KEY]) ||
            Array.isArray(parsed['matrix-tasks']) ||
            Array.isArray(parsed['matrix-notes']) ||
            Array.isArray(parsed['matrix-documents']) ||
            Array.isArray(parsed['matrix-diagram-entities']) ||
            Array.isArray(parsed['matrix-diagram-connections'])
        ) {
            buckets.activityLog = parsed[ACTIVITY_LOG_KEY] || [];
            buckets.tasks = parsed['matrix-tasks'] || [];
            buckets.notes = parsed['matrix-notes'] || [];
            buckets.documents = parsed['matrix-documents'] || [];
            buckets.diagramEntities = parsed['matrix-diagram-entities'] || [];
            buckets.diagramConnections = parsed['matrix-diagram-connections'] || [];
            buckets.legacyTaskHistory = parsed['matrix-tasks-history'] || null;
            buckets.currentTaskId = parsed['matrix-current-task'] ?? null;
            buckets.globalTodosEnabled = parsed.globalTodosEnabled ?? null;
            buckets.seenUpdates = parsed['matrix-todo-seen-updates'] || null;
            buckets.detectedType = 'storageSnapshot';
            return buckets;
        }

        if (
            Array.isArray(parsed.activityLog) ||
            Array.isArray(parsed.tasks) ||
            Array.isArray(parsed.notes) ||
            Array.isArray(parsed.documents) ||
            Array.isArray(parsed.diagramEntities) ||
            Array.isArray(parsed.connections) ||
            Array.isArray(parsed.diagramConnections) ||
            Array.isArray(parsed.entities) ||
            Array.isArray(parsed.diagrams?.entities) ||
            Array.isArray(parsed.diagrams?.connections)
        ) {
            buckets.activityLog = parsed.activityLog || [];
            buckets.tasks = parsed.tasks || [];
            buckets.notes = parsed.notes || [];
            buckets.documents = parsed.documents || [];
            buckets.diagramEntities = parsed.diagramEntities || parsed.entities || parsed.diagrams?.entities || [];
            buckets.diagramConnections = parsed.diagramConnections || parsed.connections || parsed.diagrams?.connections || [];
            buckets.legacyTaskHistory = parsed.taskHistory || null;
            buckets.currentTaskId = parsed.currentTaskId ?? null;
            buckets.globalTodosEnabled = parsed.globalTodosEnabled ?? parsed.settings?.globalTodosEnabled ?? null;
            buckets.seenUpdates = parsed.seenUpdates || parsed.uiState?.seenUpdates || null;
            buckets.detectedType = 'typedObject';
            return buckets;
        }

        const singleArray = [parsed];
        const detectedSingleType = this.detectArrayType(singleArray);
        if (!detectedSingleType) {
            throw new Error('Unable to detect what this JSON should import as.');
        }
        buckets[detectedSingleType] = singleArray;
        buckets.detectedType = detectedSingleType;
        return buckets;
    }

    applyImportBuckets(buckets) {
        let importedCounts = {
            tasks: 0,
            notes: 0,
            documents: 0,
            diagramEntities: 0,
            diagramConnections: 0,
            activityEntries: 0
        };

        if (buckets.tasks.length) {
            const normalizedTasks = buckets.tasks.map(item => this.normalizeTask(item));
            const before = this.matrixTodo.taskManager.tasks.length;
            this.matrixTodo.taskManager.tasks = this.mergeById(this.matrixTodo.taskManager.tasks, normalizedTasks);
            importedCounts.tasks = this.matrixTodo.taskManager.tasks.length - before;
            this.matrixTodo.taskManager.saveTasks();
        }

        if (buckets.currentTaskId !== null) {
            this.matrixTodo.taskManager.currentTaskId = buckets.currentTaskId;
            this.matrixTodo.taskManager.setCurrentTask(this.matrixTodo.taskManager.currentTaskId);
        }

        if (buckets.notes.length) {
            const normalizedNotes = buckets.notes.map(item => this.normalizeNote(item));
            const before = this.matrixTodo.notesManager.notes.length;
            this.matrixTodo.notesManager.notes = this.mergeById(this.matrixTodo.notesManager.notes, normalizedNotes);
            importedCounts.notes = this.matrixTodo.notesManager.notes.length - before;
            this.matrixTodo.notesManager.saveNotes();
        }

        if (buckets.documents.length) {
            const normalizedDocuments = buckets.documents.map(item => this.normalizeDocument(item));
            const before = this.matrixTodo.documentManager.documents.length;
            this.matrixTodo.documentManager.documents = this.mergeById(this.matrixTodo.documentManager.documents, normalizedDocuments);
            importedCounts.documents = this.matrixTodo.documentManager.documents.length - before;
            this.matrixTodo.documentManager.saveDocuments();
        }

        if (buckets.diagramEntities.length || buckets.diagramConnections.length) {
            const normalizedEntities = buckets.diagramEntities.map(item => this.normalizeDiagramEntity(item));
            const normalizedConnections = buckets.diagramConnections.map(item => this.normalizeDiagramConnection(item));

            const beforeEntities = this.matrixTodo.diagramManager.entities.length;
            const beforeConnections = this.matrixTodo.diagramManager.connections.length;

            this.matrixTodo.diagramManager.entities = this.mergeById(this.matrixTodo.diagramManager.entities, normalizedEntities);
            this.matrixTodo.diagramManager.connections = this.mergeById(this.matrixTodo.diagramManager.connections, normalizedConnections);
            this.matrixTodo.diagramManager.nextEntityId = this.matrixTodo.diagramManager.calculateNextEntityId();
            this.matrixTodo.diagramManager.cleanupConnections();

            importedCounts.diagramEntities = this.matrixTodo.diagramManager.entities.length - beforeEntities;
            importedCounts.diagramConnections = this.matrixTodo.diagramManager.connections.length - beforeConnections;
        }

        if (buckets.activityLog.length) {
            importedCounts.activityEntries += this.activityLogManager.importActivityLog(buckets.activityLog);
        }

        if (buckets.legacyTaskHistory) {
            importedCounts.activityEntries += this.activityLogManager.importLegacyTaskHistory(buckets.legacyTaskHistory);
        }

        if (buckets.seenUpdates && typeof buckets.seenUpdates === 'object') {
            const mergedSeenUpdates = {
                ...loadData('matrix-todo-seen-updates', {}),
                ...buckets.seenUpdates
            };
            saveData('matrix-todo-seen-updates', mergedSeenUpdates);
        }

        if (typeof buckets.globalTodosEnabled === 'boolean') {
            this.matrixTodo.isGlobalEnabled = buckets.globalTodosEnabled;
            saveData('globalTodosEnabled', buckets.globalTodosEnabled);
            if (this.matrixTodo.globalToggle) {
                this.matrixTodo.globalToggle.checked = buckets.globalTodosEnabled;
            }
            if (this.matrixTodo.globalTodosContainer) {
                this.matrixTodo.globalTodosContainer.style.display = buckets.globalTodosEnabled ? 'block' : 'none';
            }
            if (buckets.globalTodosEnabled && typeof this.matrixTodo.loadGlobalTodos === 'function') {
                this.matrixTodo.loadGlobalTodos();
            }
        }

        this.matrixTodo.render();
        this.matrixTodo.notesManager.renderNotes();
        this.matrixTodo.documentManager.renderDocuments();
        this.matrixTodo.diagramManager.renderDiagram();
        this.renderHistory();
        this.renderExportStatus();

        return importedCounts;
    }

    importPastedData() {
        const raw = this.importInput?.value || '';

        if (!raw.trim()) {
            this.renderImportStatus('Paste some JSON first.');
            return;
        }

        try {
            const parsed = this.safeJsonParse(raw);
            const buckets = this.extractImportBuckets(parsed);
            const importedCounts = this.applyImportBuckets(buckets);

            const summaryParts = [];
            if (importedCounts.tasks > 0) summaryParts.push(`${importedCounts.tasks} tasks`);
            if (importedCounts.notes > 0) summaryParts.push(`${importedCounts.notes} notes`);
            if (importedCounts.documents > 0) summaryParts.push(`${importedCounts.documents} documents`);
            if (importedCounts.diagramEntities > 0) summaryParts.push(`${importedCounts.diagramEntities} diagram blocks`);
            if (importedCounts.diagramConnections > 0) summaryParts.push(`${importedCounts.diagramConnections} connections`);
            if (importedCounts.activityEntries > 0) summaryParts.push(`${importedCounts.activityEntries} activity events`);

            this.renderImportStatus(
                summaryParts.length
                    ? `Imported ${summaryParts.join(', ')} from ${buckets.detectedType}.`
                    : `No new items were added from ${buckets.detectedType}; matching ids were merged.`
            );
        } catch (error) {
            console.error('Error importing pasted data:', error);
            this.renderImportStatus(`Import failed: ${error.message}`);
        }
    }
    
    clearHistory() {
        this.activityLogManager.clear();
        this.renderHistory();
        this.renderExportStatus();
    }
}

export default SettingsModal; 
