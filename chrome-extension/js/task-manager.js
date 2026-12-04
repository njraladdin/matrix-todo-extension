import { saveData, loadData } from './storage.js';
import { generateId } from './id.js';

// --- task text parsing (one parser for add and edit) -------------------------------------------------------
// `#group`: letters and digits of any alphabet, `-`, `_`; `#<work>` (the hint typed literally) means WORK.
// A `#` followed only by digits (`Assignment #2`) stays text, unless it's the whole input.
// `!urgent` in any case.
const GROUP_TAG = /#<?([\p{L}\p{N}_-]+)>?/gu;
const URGENT_TAG = /!urgent\b/giu;

export function parseTaskText(raw) {
    let text = String(raw || '');
    let category = 'normal';
    if (URGENT_TAG.test(text)) {
        category = 'urgent';
        text = text.replace(URGENT_TAG, ' ');
    }
    URGENT_TAG.lastIndex = 0;

    let group = null;
    const wholeInputIsTag = /^\s*#<?[\p{L}\p{N}_-]+>?\s*$/u.test(text);
    for (const m of text.matchAll(GROUP_TAG)) {
        if (/^\p{N}+$/u.test(m[1]) && !wholeInputIsTag) continue;
        group = m[1].toUpperCase();
        text = text.slice(0, m.index) + ' ' + text.slice(m.index + m[0].length);
        break;
    }
    text = text.replace(/\s+/g, ' ').trim().toUpperCase();
    return { text, category, group, groupOnly: Boolean(group) && !text };
}

// Dates, days and times typed into a task (same patterns as research/how_people_use_it/signals.py WHEN).
const MONTHS = 'JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|SEPT|OCT|NOV|DEC|JANUARY|FEBRUARY|MARCH|APRIL|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER';
const DAYS = 'MON|TUE|TUES|WED|THU|THUR|THURS|FRI|SAT|SUN|MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY|SUNDAY|' +
    'SEGUNDA|TERÇA|QUARTA|QUINTA|SEXTA|SÁBADO|DOMINGO|LUNES|MARTES|MIÉRCOLES|JUEVES|VIERNES|LUNDI|MARDI|MERCREDI|JEUDI|VENDREDI';
const B = '(?<![\\p{L}\\p{N}_])', E = '(?![\\p{L}\\p{N}_])'; // word edges that also work for accented letters
const WHEN = new RegExp(
    `${B}\\d{1,2}[/.]\\d{1,2}([/.]\\d{2,4})?${E}|${B}(${MONTHS})\\.? ?\\d{1,2}${E}|${B}\\d{1,2}(ST|ND|RD|TH)?( OF)? (${MONTHS})${E}|` +
    `${B}(${DAYS})${E}|${B}(DUE|DEADLINE|PRAZO|TOMORROW|AMANHÃ|MAÑANA|DEMAIN|TONIGHT|NEXT WEEK)${E}|` +
    `${B}\\d{1,2}(:\\d{2})? ?(AM|PM)${E}|${B}\\d{1,2}:\\d{2}${E}|@ ?\\d{1,2}${E}|${B}\\d{1,2}H\\d{0,2}${E}`, 'u');
const HIER = /^\s*(-|—|–|\*|•|>|\.|=|\+|\|)|\s\|\s|^[A-Z0-9 &/-]{2,20}\s?:\s|^[A-Z0-9&/]{2,12} - /;
const QTY = /\(\d+\)|^\d+\s*[Xx]?\s+[A-Z]|\bX\s?\d+\b|\b\d+\s?X\b/;
const LEFTOVER_TAG = /!\s?(URGENT|UR|URG|IMPORTANT|HIGH)\b|#(?!\d+\b)/; // `#2` kept as text on purpose isn't a failure

export const looksDateLike = (text) => WHEN.test(String(text || '').toUpperCase());

/** Shape flags for Mixpanel, computed on the device from the typed text. Never the text itself. */
export function shapeFlags(raw, parsed) {
    const upper = String(raw || '').toUpperCase();
    return {
        has_date_like: WHEN.test(upper),
        has_sub_mark: HIER.test(upper),
        has_count: QTY.test(upper),
        tag_failed: LEFTOVER_TAG.test(parsed.text || '')
    };
}

export function localDay(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

class TaskManager {
    constructor() {
        this.tasks = loadData('matrix-tasks', []);
        this.currentTaskId = loadData('matrix-current-task', null);
        
        // Clean up any existing empty tasks
        this.cleanupEmptyTasks();
        this.ensureCurrentTaskIsValid();
    }

    /**
     * Adds a new task. A lone `#group` (no other text) makes an empty heading instead: a placeholder with
     * `heading: true` that isn't rendered as a task and goes away once the group has a task.
     * @param {string} text - The task text with possible modifiers (e.g., !urgent, #group)
     * @returns {object} - The new task (or heading placeholder), plus `parsed` for tracking
     */
    addTask(rawText) {
        const parsed = parseTaskText(rawText);
        if (parsed.groupOnly) {
            const existing = this.tasks.find(t => t.heading && t.group === parsed.group);
            if (existing || this.tasks.some(t => !t.heading && t.group === parsed.group)) {
                return { ...(existing || { group: parsed.group }), heading: true, parsed, duplicate: true };
            }
            const heading = { id: generateId('task'), text: '', heading: true, completed: false, category: 'normal',
                group: parsed.group, timestamp: new Date().toISOString() };
            this.tasks.unshift(heading);
            this.saveTasks();
            return { ...heading, parsed };
        }

        const task = {
            id: generateId('task'),
            text: parsed.text || '[BLANK]',
            completed: false,
            category: parsed.category,
            group: parsed.group,
            timestamp: new Date().toISOString()
        };
        if (looksDateLike(task.text)) task.dueHint = 'new';

        this.tasks.unshift(task);
        this.dropFilledHeadings();
        this.saveTasks();

        return { ...task, parsed };
    }

    /**
     * Changes a task's text, re-reading `#group` and `!urgent` from it. Keeps id, age, completion and position.
     * @returns {{before: object, after: object}|null} - null if the task is gone or the new text is empty
     */
    editTask(id, rawText) {
        const task = this.tasks.find(t => t.id === id);
        if (!task) return null;
        const parsed = parseTaskText(rawText);
        if (!parsed.text) return null;
        const before = { ...task };
        task.text = parsed.text;
        task.group = parsed.group;
        task.category = parsed.category;
        if (looksDateLike(task.text) && !task.dueHint) task.dueHint = 'new';
        this.dropFilledHeadings();
        this.saveTasks();
        return { before, after: { ...task } };
    }

    /** The text to put in the edit box: what the user would have typed to get this task. */
    editableText(task) {
        return [task.text, task.group ? `#${task.group}` : '', task.category === 'urgent' ? '!urgent' : '']
            .filter(Boolean).join(' ');
    }

    /** One level of sub-items, stored on the parent (`subtasks`), so drag and backup carry them along. */
    addSubtask(parentId, rawText) {
        const parent = this.tasks.find(t => t.id === parentId);
        const text = String(rawText || '').trim().toUpperCase();
        if (!parent || !text) return null;
        const sub = { id: generateId('sub'), text, completed: false };
        parent.subtasks = [...(parent.subtasks || []), sub];
        this.saveTasks();
        return sub;
    }

    toggleSubtask(parentId, subId) {
        const sub = (this.tasks.find(t => t.id === parentId)?.subtasks || []).find(s => s.id === subId);
        if (!sub) return null;
        sub.completed = !sub.completed;
        this.saveTasks();
        return sub;
    }

    deleteSubtask(parentId, subId) {
        const parent = this.tasks.find(t => t.id === parentId);
        if (!parent || !parent.subtasks) return null;
        const sub = parent.subtasks.find(s => s.id === subId) || null;
        parent.subtasks = parent.subtasks.filter(s => s.id !== subId);
        if (!parent.subtasks.length) delete parent.subtasks;
        this.saveTasks();
        return sub;
    }

    /** Pinned tasks come back unticked on the first new tab of each local day. */
    setPinned(id, pinned) {
        const task = this.tasks.find(t => t.id === id);
        if (!task) return null;
        if (pinned) task.pinned = true;
        else { delete task.pinned; delete task.completedOn; }
        this.saveTasks();
        return task;
    }

    /** @returns {number} how many pinned tasks were unticked */
    resetPinnedTasks() {
        const today = localDay();
        let count = 0;
        for (const task of this.tasks) {
            if (task.pinned && task.completed && task.completedOn !== today) {
                task.completed = false;
                delete task.completedOn;
                count++;
            }
        }
        if (count) this.saveTasks();
        return count;
    }

    setDueHint(id, state) {
        const task = this.tasks.find(t => t.id === id);
        if (!task) return;
        task.dueHint = state;
        this.saveTasks();
    }

    /** A heading placeholder goes once its group has a real task. */
    dropFilledHeadings() {
        const filled = new Set(this.tasks.filter(t => !t.heading && t.group).map(t => t.group));
        this.tasks = this.tasks.filter(t => !(t.heading && filled.has(t.group)));
    }

    /**
     * Toggles the completion state of a task
     * @param {string} id - Task ID
     * @returns {object} - The updated task
     */
    toggleTask(id) {
        let updatedTask = null;
        
        this.tasks = this.tasks.map(task => {
            if (task.id === id) {
                updatedTask = { ...task, completed: !task.completed };
                if (updatedTask.pinned) {
                    if (updatedTask.completed) updatedTask.completedOn = localDay();
                    else delete updatedTask.completedOn;
                }
                
                // If this task is being marked as completed and it's the current task,
                // automatically unset it as current
                if (updatedTask.completed && id === this.currentTaskId) {
                    this.setCurrentTask(null);
                }

                return updatedTask;
            }
            return task;
        });
        
        this.saveTasks();
        return updatedTask;
    }

    /**
     * Deletes a task by ID
     * @param {string} id - Task ID
     * @returns {object|null} - The deleted task, if found
     */
    deleteTask(id) {
        const deletedTask = this.tasks.find(task => task.id === id) || null;
        this.tasks = this.tasks.filter(task => task.id !== id);
        this.ensureCurrentTaskIsValid();
        this.saveTasks();
        return deletedTask;
    }

    /**
     * Sets or unsets the current task
     * @param {string|null} taskId - Task ID or null to unset
     */
    setCurrentTask(taskId) {
        if (taskId !== null && !this.tasks.find(task => task.id === taskId)) {
            taskId = null;
        }
        
        this.currentTaskId = taskId;
        saveData('matrix-current-task', taskId);
    }

    /**
     * Clears all completed tasks
     * @returns {object[]} - Cleared task snapshots
     */
    clearCompleted() {
        const completedTasks = this.tasks
            .filter(task => task.completed && !task.pinned)
            .map(task => ({ ...task }));
        
        // Remove completed tasks from the tasks array
        this.tasks = this.tasks.filter(task => !task.completed || task.pinned);
        this.ensureCurrentTaskIsValid();
        this.saveTasks();
        
        return completedTasks;
    }

    /**
     * Updates a task's group and reorders tasks
     * @param {string} taskId - Task ID
     * @param {string|null} newGroup - New group name or null
     * @param {Array} newTaskOrder - New order of tasks
     * @returns {object|null} - The updated task or null if not found
     */
    updateTaskGroupAndOrder(taskId, newGroup, newTaskOrder) {
        const task = this.tasks.find(t => t.id === taskId);
        
        if (task) {
            task.group = newGroup;
        }
        
        if (newTaskOrder && newTaskOrder.length > 0) {
            const ordered = newTaskOrder.filter(Boolean);
            const seen = new Set(ordered.map(t => t.id));
            this.tasks = [...ordered, ...this.tasks.filter(t => !seen.has(t.id))];
        }
        this.dropFilledHeadings();
        
        this.saveTasks();
        return task;
    }

    /**
     * Save tasks to localStorage
     */
    saveTasks() {
        saveData('matrix-tasks', this.tasks);
    }

    /**
     * Calculate progress statistics
     * @returns {object} - Progress statistics
     */
    getProgressStats() {
        // Filter out tasks in the 'BACKLOG' group (case-insensitive)
        const nonBacklogTasks = this.tasks.filter(t => 
            !t.heading && (!t.group || t.group.toUpperCase() !== 'BACKLOG')
        );
        
        const totalTasks = nonBacklogTasks.length;
        const completedTasks = nonBacklogTasks.filter(t => t.completed).length;
        
        const percentage = totalTasks 
            ? Math.round((completedTasks / totalTasks) * 100)
            : 0;
        
        // Check if backlog tasks exist
        const hasBacklogTasks = this.tasks.some(t => t.group && t.group.toUpperCase() === 'BACKLOG');
        
        return {
            percentage,
            completedTasks,
            totalTasks,
            hasBacklogTasks
        };
    }

    /**
     * Gets all existing groups from tasks
     * @returns {string[]} - Array of unique group names
     */
    getExistingGroups() {
        return [...new Set(this.tasks
            .map(task => task.group)
            .filter(group => group) // Remove null/undefined
            .map(group => group.toUpperCase()) // Normalize all groups to uppercase
        )];
    }

    /**
     * Format timestamp as relative time
     * @param {string} timestamp - ISO timestamp
     * @returns {string} - Formatted time (e.g., "3d", "5h", "10m")
     */
    formatTime(timestamp) {
        const ms = Date.now() - new Date(timestamp).getTime();
        
        const seconds = Math.floor(ms / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        
        if (days > 0) {
            return `${days}d`;
        } else if (hours > 0) {
            return `${hours}h`;
        } else {
            return `${minutes}m`;
        }
    }

    /**
     * Group tasks by their group property
     * @returns {object} - Tasks grouped by group name
     */
    getGroupedTasks() {
        return this.tasks.reduce((acc, task) => {
            const group = task.group ? task.group.toUpperCase() : 'UNGROUPED';
            if (!acc[group]) acc[group] = [];
            acc[group].push(task);
            return acc;
        }, {});
    }

    /**
     * Removes empty tasks
     */
    cleanupEmptyTasks() {
        const originalLength = this.tasks.length;
        this.tasks = this.tasks.filter(task => task.heading || String(task.text || '').trim());
        
        if (this.tasks.length !== originalLength) {
            console.log(`Cleaned up ${originalLength - this.tasks.length} empty tasks`);
            this.ensureCurrentTaskIsValid();
            saveData('matrix-tasks', this.tasks);
        }
    }

    /**
     * Clears the current task pointer if it no longer references an existing task
     */
    ensureCurrentTaskIsValid() {
        if (this.currentTaskId !== null && !this.tasks.some(task => task.id === this.currentTaskId)) {
            this.setCurrentTask(null);
        }
    }
}

export default TaskManager; 
