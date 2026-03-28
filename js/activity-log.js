import { saveData, loadData, removeData } from './storage.js';
import { generateId } from './id.js';

export const ACTIVITY_LOG_KEY = 'matrix-activity-log';
export const LEGACY_TASK_HISTORY_KEY = 'matrix-tasks-history';

class ActivityLogManager {
    constructor() {
        this.events = this.normalizeEvents(loadData(ACTIVITY_LOG_KEY, []));
        this.migrateLegacyTaskHistory();
    }

    getDayKey(timestamp) {
        const date = new Date(timestamp);
        if (Number.isNaN(date.getTime())) {
            return null;
        }

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    parseDayKey(dayKey) {
        if (typeof dayKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dayKey)) {
            return null;
        }

        const [year, month, day] = dayKey.split('-').map(Number);
        const parsed = new Date(year, month - 1, day);
        if (
            parsed.getFullYear() !== year ||
            parsed.getMonth() !== month - 1 ||
            parsed.getDate() !== day
        ) {
            return null;
        }

        return parsed;
    }

    buildTaskSnapshot(task) {
        if (!task || typeof task !== 'object') {
            return null;
        }

        return {
            id: task.id ? String(task.id) : null,
            text: String(task.text || '[BLANK]'),
            completed: Boolean(task.completed),
            category: task.category || 'normal',
            group: task.group ? String(task.group).toUpperCase() : null,
            timestamp: task.timestamp || new Date().toISOString()
        };
    }

    normalizeEvent(event) {
        if (!event || typeof event !== 'object') {
            return null;
        }

        const timestamp = event.timestamp || new Date().toISOString();
        const date = new Date(timestamp);
        if (Number.isNaN(date.getTime())) {
            return null;
        }

        const normalized = {
            id: String(event.id || generateId('event')),
            timestamp: date.toISOString(),
            entityType: String(event.entityType || 'task'),
            entityId: event.entityId !== undefined && event.entityId !== null ? String(event.entityId) : null,
            action: String(event.action || 'updated')
        };

        if (normalized.entityType === 'task') {
            normalized.snapshot = this.buildTaskSnapshot(event.snapshot || event.task || {});
        } else if (event.snapshot && typeof event.snapshot === 'object') {
            normalized.snapshot = { ...event.snapshot };
        } else {
            normalized.snapshot = null;
        }

        if (event.meta && typeof event.meta === 'object' && !Array.isArray(event.meta)) {
            normalized.meta = { ...event.meta };
        }

        return normalized;
    }

    getEventFingerprint(event) {
        const snapshot = event?.snapshot || {};

        return JSON.stringify([
            event?.timestamp || '',
            event?.entityType || '',
            event?.entityId || '',
            event?.action || '',
            snapshot?.text || '',
            snapshot?.completed || false,
            snapshot?.group || '',
            snapshot?.category || '',
            event?.meta?.reason || '',
            event?.meta?.migrationSource || ''
        ]);
    }

    mergeEvents(existingEvents, incomingEvents) {
        const merged = new Map();

        [...(Array.isArray(existingEvents) ? existingEvents : []), ...(Array.isArray(incomingEvents) ? incomingEvents : [])]
            .map(event => this.normalizeEvent(event))
            .filter(Boolean)
            .forEach(event => {
                merged.set(this.getEventFingerprint(event), event);
            });

        return Array.from(merged.values())
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    }

    normalizeEvents(events) {
        return this.mergeEvents([], events);
    }

    saveEvents() {
        saveData(ACTIVITY_LOG_KEY, this.events);
    }

    logEvent(event) {
        const normalized = this.normalizeEvent(event);
        if (!normalized) {
            return null;
        }

        this.events = this.mergeEvents(this.events, [normalized]);
        this.saveEvents();
        return normalized;
    }

    logTaskEvent(action, task, meta = {}, timestamp = null) {
        const snapshot = this.buildTaskSnapshot(task);
        if (!snapshot) {
            return null;
        }

        return this.logEvent({
            timestamp: timestamp || new Date().toISOString(),
            entityType: 'task',
            entityId: snapshot.id,
            action,
            snapshot,
            meta
        });
    }

    isLegacyTaskHistoryObject(value) {
        if (!value || typeof value !== 'object' || Array.isArray(value)) {
            return false;
        }

        const entries = Object.entries(value);
        if (entries.length === 0) {
            return false;
        }

        return entries.every(([dateKey, tasks]) => {
            return Boolean(dateKey) && Array.isArray(tasks);
        });
    }

    convertLegacyTaskHistory(history) {
        if (!this.isLegacyTaskHistoryObject(history)) {
            return [];
        }

        const events = [];

        Object.values(history).forEach(tasks => {
            (Array.isArray(tasks) ? tasks : []).forEach(task => {
                const snapshot = this.buildTaskSnapshot(task);
                if (!snapshot) {
                    return;
                }

                const normalized = this.normalizeEvent({
                    timestamp: snapshot.timestamp,
                    entityType: 'task',
                    entityId: snapshot.id,
                    action: 'added',
                    snapshot,
                    meta: {
                        migrationSource: LEGACY_TASK_HISTORY_KEY
                    }
                });

                if (normalized) {
                    events.push(normalized);
                }
            });
        });

        return events;
    }

    importActivityLog(events) {
        const before = this.events.length;
        this.events = this.mergeEvents(this.events, events);
        this.saveEvents();
        return this.events.length - before;
    }

    importLegacyTaskHistory(history) {
        const legacyEvents = this.convertLegacyTaskHistory(history);
        if (!legacyEvents.length) {
            return 0;
        }

        return this.importActivityLog(legacyEvents);
    }

    migrateLegacyTaskHistory() {
        const legacyHistory = loadData(LEGACY_TASK_HISTORY_KEY, null);
        if (!legacyHistory) {
            return;
        }

        const migratedCount = this.importLegacyTaskHistory(legacyHistory);
        if (migratedCount > 0 || this.isLegacyTaskHistoryObject(legacyHistory)) {
            removeData(LEGACY_TASK_HISTORY_KEY);
        }
    }

    getEventsGroupedByDay() {
        const grouped = this.events.reduce((acc, event) => {
            const dayKey = this.getDayKey(event.timestamp);
            if (!dayKey) {
                return acc;
            }

            if (!acc[dayKey]) {
                acc[dayKey] = [];
            }

            acc[dayKey].push(event);
            return acc;
        }, {});

        return Object.entries(grouped)
            .sort((a, b) => {
                const aDate = this.parseDayKey(a[0]);
                const bDate = this.parseDayKey(b[0]);
                return (bDate?.getTime() || 0) - (aDate?.getTime() || 0);
            })
            .map(([dayKey, events]) => [
                dayKey,
                [...events].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
            ]);
    }

    clear() {
        this.events = [];
        this.saveEvents();
    }
}

export default ActivityLogManager;
