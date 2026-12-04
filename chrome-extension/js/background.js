// --- Right-click menu on the new tab page ----------------------------------------------------------------------
// The menu only shows on the extension's own new tab page (documentUrlPatterns), so no `tabs` permission is needed
// to hide it elsewhere. Each item sends its action to that tab; matrix-todo.js handles it.
const MENU = [
    { id: 'notesCategory', title: 'Notes' },
    { id: 'addNote', parentId: 'notesCategory', title: 'Add Matrix Note' },
    { id: 'documentsCategory', title: 'Documents' },
    { id: 'addDocument', parentId: 'documentsCategory', title: 'Add Matrix Document' },
    { id: 'diagramsCategory', title: 'Diagrams' },
    { id: 'addDiagramBlock', parentId: 'diagramsCategory', title: 'Add Block' },
    { id: 'addDashedBlock', parentId: 'diagramsCategory', title: 'Add Dashed Block' }
];

function createMenu() {
    const newTabPage = chrome.runtime.getURL('html/matrix-todo.html') + '*';
    chrome.contextMenus.removeAll(() => {
        for (const item of MENU) {
            chrome.contextMenus.create({ ...item, contexts: ['page'], documentUrlPatterns: [newTabPage] });
        }
    });
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (tab && tab.id !== undefined && MENU.some((m) => m.id === info.menuItemId && m.parentId)) {
        chrome.tabs.sendMessage(tab.id, { action: info.menuItemId });
    }
});

// --- Mixpanel: install and update events ---------------------------------------------------------------------
// The new tab page tracks everything else (js/mixpanel.js). Installs and updates happen before any new tab opens,
// so they're sent from here, with the same device id the page reads from chrome.storage.local.
const MIXPANEL_TOKEN = '79c382677419b8b69717a31ce92ab7ec';
const DEVICE_ID_KEY = 'matrix-mp-device-id';
const FIRST_SEEN_KEY = 'matrix-mp-first-seen';

async function trackFromBackground(eventName, properties = {}) {
    try {
        const stored = await chrome.storage.local.get([DEVICE_ID_KEY, FIRST_SEEN_KEY]);
        let deviceId = stored[DEVICE_ID_KEY];
        if (!deviceId) {
            deviceId = crypto.randomUUID();
            await chrome.storage.local.set({ [DEVICE_ID_KEY]: deviceId });
        }
        if (!stored[FIRST_SEEN_KEY]) await chrome.storage.local.set({ [FIRST_SEEN_KEY]: Date.now() });
        const data = {
            event: eventName,
            properties: {
                ...properties,
                token: MIXPANEL_TOKEN,
                time: Date.now(),
                $device_id: deviceId,
                $insert_id: crypto.randomUUID(),
                platform: 'chrome_extension',
                extension_version: chrome.runtime.getManifest().version
            }
        };
        const json = new TextEncoder().encode(JSON.stringify(data));
        let binary = '';
        json.forEach((b) => { binary += String.fromCharCode(b); });
        await fetch('https://api-js.mixpanel.com/track/?ip=1', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `data=${encodeURIComponent(btoa(binary))}`
        });
    } catch (e) { /* analytics must never break the extension */ }
}

chrome.runtime.onInstalled.addListener((details) => {
    createMenu();
    if (details.reason === 'install') {
        trackFromBackground('Extension Installed');
    } else if (details.reason === 'update') {
        trackFromBackground('Extension Updated', { previous_version: details.previousVersion || null });
    }
});
