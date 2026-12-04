// Storage: localStorage is the source of truth on this device; signed-in users also get a cloud backup
// (js/cloud.js), and other open new tabs hear about every change (see onExternalChange).

import { scheduleBackup } from './cloud.js';

export function saveData(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
        console.error('Error saving data to storage:', key, e);
    }
    scheduleBackup(key);
}

export function loadData(key, defaultValue = null) {
    try {
        const item = localStorage.getItem(key);
        if (item === null || item === undefined) return defaultValue;
        return JSON.parse(item);
    } catch (e) {
        console.error('Error loading data from storage:', key, e);
        return defaultValue;
    }
}

export function removeData(key) {
    try {
        localStorage.removeItem(key);
    } catch (e) {
        console.error('Error removing data from storage:', key, e);
    }
}

// Another new tab (same extension) changed a key. The browser fires `storage` only in the *other* tabs, so this
// is how each open tab keeps its in-memory copy current instead of later saving a stale copy over newer data.
export function onExternalChange(handler) {
    window.addEventListener('storage', (event) => {
        if (event.storageArea !== localStorage || !event.key) return;
        handler(event.key);
    });
}

// Replace a list with what another tab saved, but keep this tab's version of the one item being edited right now
// (typing wins over the other tab for that item only).
export function mergeKeepingEdited(incoming, local, editingId) {
    if (!Array.isArray(incoming)) return local;
    if (!editingId) return incoming;
    const mine = (local || []).find((item) => item && String(item.id) === String(editingId));
    if (!mine) return incoming;
    const at = incoming.findIndex((item) => item && String(item.id) === String(editingId));
    if (at === -1) return [...incoming, mine];
    const merged = incoming.slice();
    merged[at] = mine;
    return merged;
}
