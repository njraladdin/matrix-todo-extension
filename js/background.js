chrome.runtime.onInstalled.addListener(() => {
    // Create parent menus for each category
    chrome.contextMenus.create({
        id: "notesCategory",
        title: "Notes",
        contexts: ["page"]
    });
    
    chrome.contextMenus.create({
        id: "documentsCategory",
        title: "Documents",
        contexts: ["page"]
    });
    
    chrome.contextMenus.create({
        id: "diagramsCategory",
        title: "Diagrams",
        contexts: ["page"]
    });
    
    // Add items under each category
    chrome.contextMenus.create({
        id: "addMatrixNote",
        parentId: "notesCategory",
        title: "Add Matrix Note",
        contexts: ["page"]
    });
    
    chrome.contextMenus.create({
        id: "addMatrixDocument",
        parentId: "documentsCategory", 
        title: "Add Matrix Document",
        contexts: ["page"]
    });
    
    chrome.contextMenus.create({
        id: "addDiagramNode",
        parentId: "diagramsCategory",
        title: "Add Block",
        contexts: ["page"]
    });
    
    chrome.contextMenus.create({
        id: "addDashedNode",
        parentId: "diagramsCategory",
        title: "Add Dashed Block",
        contexts: ["page"]
    });
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete') {
        const isNewTab = tab.url === 'chrome://newtab/' || tab.pendingUrl === 'chrome://newtab/';
        
        // Update visibility for all categories and their items
        chrome.contextMenus.update("notesCategory", {
            visible: isNewTab
        });
        
        chrome.contextMenus.update("documentsCategory", {
            visible: isNewTab
        });
        
        chrome.contextMenus.update("diagramsCategory", {
            visible: isNewTab
        });
        
        chrome.contextMenus.update("addMatrixNote", {
            visible: isNewTab
        });
        
        chrome.contextMenus.update("addMatrixDocument", {
            visible: isNewTab
        });
        
        chrome.contextMenus.update("addDiagramNode", {
            visible: isNewTab
        });
        
        chrome.contextMenus.update("addDashedNode", {
            visible: isNewTab
        });
    }
});

chrome.tabs.onActivated.addListener(async (activeInfo) => {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    const isNewTab = tab.url === 'chrome://newtab/' || tab.pendingUrl === 'chrome://newtab/';
    
    // Update visibility for all categories and their items
    chrome.contextMenus.update("notesCategory", {
        visible: isNewTab
    });
    
    chrome.contextMenus.update("documentsCategory", {
        visible: isNewTab
    });
    
    chrome.contextMenus.update("diagramsCategory", {
        visible: isNewTab
    });
    
    chrome.contextMenus.update("addMatrixNote", {
        visible: isNewTab
    });
    
    chrome.contextMenus.update("addMatrixDocument", {
        visible: isNewTab
    });
    
    chrome.contextMenus.update("addDiagramNode", {
        visible: isNewTab
    });
    
    chrome.contextMenus.update("addDashedNode", {
        visible: isNewTab
    });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === "addMatrixNote") {
        chrome.tabs.sendMessage(tab.id, { action: "addNote" });
    } else if (info.menuItemId === "addMatrixDocument") {
        chrome.tabs.sendMessage(tab.id, { action: "addDocument" });
    } else if (info.menuItemId === "addDiagramNode") {
        chrome.tabs.sendMessage(tab.id, { action: "addDiagramNode" });
    } else if (info.menuItemId === "addDashedNode") {
        chrome.tabs.sendMessage(tab.id, { action: "addDashedNode" });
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
    if (details.reason === 'install') {
        trackFromBackground('Extension Installed');
    } else if (details.reason === 'update') {
        trackFromBackground('Extension Updated', { previous_version: details.previousVersion || null });
    }
});
