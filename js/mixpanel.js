// mixpanel.js - Mixpanel tracking for the new tab page.
// Adapted from maxmemory/chrome-extension/js/background/mixpanel.js.
// Event dictionary and caveats: research/sources/mixpanel/about_mixpanel.md
//
// Rules: never send user content (task/note/document text) -- only shapes (lengths,
// counts, flags). Analytics must never break the app: every path swallows its errors.

const MIXPANEL_TOKEN = '79c382677419b8b69717a31ce92ab7ec';
const MIXPANEL_API_HOST = 'https://api-js.mixpanel.com';
const DEVICE_ID_KEY = 'matrix-mp-device-id';
const USER_ID_KEY = 'matrix-mp-user-id';
const FIRST_SEEN_KEY = 'matrix-mp-first-seen';

// --- identity -------------------------------------------------------------
// chrome.storage.local is the source of truth (the background worker reads it for
// install/update/uninstall events); localStorage mirrors it for synchronous reads.
// First open = no telemetry id yet AND no tasks saved. Users who had the extension
// before telemetry (1.2.3 and earlier) have tasks but no id: they're not new.
let deviceId = localStorage.getItem(DEVICE_ID_KEY);
const firstOpen = !deviceId && localStorage.getItem('matrix-tasks') === null;
if (!deviceId) deviceId = crypto.randomUUID();

const ready = (async () => {
    try {
        const stored = await chrome.storage.local.get([DEVICE_ID_KEY, FIRST_SEEN_KEY]);
        if (stored[DEVICE_ID_KEY]) {
            // The background created it at install: that's not a first open of an old user.
            deviceId = stored[DEVICE_ID_KEY];
        } else {
            await chrome.storage.local.set({ [DEVICE_ID_KEY]: deviceId });
        }
        if (!stored[FIRST_SEEN_KEY]) {
            await chrome.storage.local.set({ [FIRST_SEEN_KEY]: Date.now() });
        } else {
            localStorage.setItem(FIRST_SEEN_KEY, String(stored[FIRST_SEEN_KEY]));
        }
    } catch (e) { /* no storage permission (old manifest) -- localStorage only */ }
    localStorage.setItem(DEVICE_ID_KEY, deviceId);
    if (!localStorage.getItem(FIRST_SEEN_KEY)) localStorage.setItem(FIRST_SEEN_KEY, String(Date.now()));
})();

export const isFirstOpen = () => firstOpen;
const getUserId = () => localStorage.getItem(USER_ID_KEY);

// --- context sent with every event ------------------------------------------
// The app registers a function returning current state (counts, toggles), so every
// event can be cut by "how invested is this user" without a separate profile query.
let contextProvider = () => ({});
export function setContextProvider(fn) { contextProvider = fn; }

function getSystemInfo() {
    const ua = navigator.userAgent;
    let os = 'Unknown';
    if (ua.includes('Windows')) os = 'Windows';
    else if (ua.includes('Mac OS X')) os = 'Mac OS X';
    else if (ua.includes('CrOS')) os = 'Chrome OS';
    else if (ua.includes('Linux')) os = 'Linux';
    let browser = 'Unknown';
    if (ua.includes('Edg/')) browser = 'Edge';
    else if (ua.includes('OPR/')) browser = 'Opera';
    else if (ua.includes('Brave')) browser = 'Brave';
    else if (ua.includes('Chrome')) browser = 'Chrome';
    const m = ua.match(/Chrome\/(\d+)/);
    return { $os: os, $browser: browser, $browser_version: m ? m[1] : 'Unknown' };
}

function getBaseProps() {
    const firstSeen = Number(localStorage.getItem(FIRST_SEEN_KEY)) || Date.now();
    let ctx = {};
    try { ctx = contextProvider() || {}; } catch (e) { /* ignore */ }
    return {
        ...getSystemInfo(),
        ...ctx,
        days_since_first_seen: Math.floor((Date.now() - firstSeen) / 864e5),
        logged_in: Boolean(getUserId()),
        language: navigator.language,
        screen_width: window.screen?.width,
        platform: 'chrome_extension',
        extension_version: chrome.runtime?.getManifest?.()?.version
    };
}

// --- transport ---------------------------------------------------------------
// UTF-8-safe base64 (raw btoa throws on characters > U+00FF).
function encode(data) {
    const bytes = new TextEncoder().encode(JSON.stringify(data));
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(binary);
}

async function send(endpoint, data) {
    try {
        const res = await fetch(`${MIXPANEL_API_HOST}/${endpoint}/?ip=1`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `data=${encodeURIComponent(encode(data))}`,
            keepalive: true // survives the tab closing (New Tab Left)
        });
        return res.ok;
    } catch (e) {
        return false;
    }
}

// --- public API -------------------------------------------------------------
let actionCount = 0;
const pageOpenedAt = Date.now();

export async function trackEvent(eventName, properties = {}, { countsAsAction = true } = {}) {
    try {
        if (countsAsAction) actionCount++;
        const time = Date.now(); // stamp before awaiting, so order is preserved
        await ready;
        const props = {
            ...getBaseProps(),
            ...properties,
            token: MIXPANEL_TOKEN,
            time,
            $device_id: deviceId,
            // <= 36 chars, alphanumerics and '-' only (Mixpanel dedup rules)
            $insert_id: crypto.randomUUID()
        };
        const uid = getUserId();
        if (uid) props.$user_id = uid;
        return await send('track', { event: eventName, properties: props });
    } catch (e) {
        return false;
    }
}

// Once per page load per key: for things that fire continuously (typing in a note),
// where what's worth knowing is "did it happen this visit", not every keystroke.
const onceKeys = new Set();
export function trackOnce(key, eventName, properties = {}) {
    if (onceKeys.has(key)) return;
    onceKeys.add(key);
    trackEvent(eventName, properties);
}

// Errors: capped per page so a render loop can't flood the project.
let errorCount = 0;
export function trackError(kind, error, extra = {}) {
    if (errorCount++ >= 10) return;
    const message = String(error?.message || error || '').slice(0, 300);
    trackEvent('Error', {
        kind,
        message,
        stack: String(error?.stack || '').split('\n').slice(0, 4).join(' | ').slice(0, 500),
        ...extra
    }, { countsAsAction: false });
}

window.addEventListener('error', (e) => {
    trackError('uncaught', e.error || e.message, {
        source: (e.filename || '').split('/').slice(-2).join('/'),
        line: e.lineno
    });
});
window.addEventListener('unhandledrejection', (e) => trackError('unhandled_rejection', e.reason));

// How long the tab was looked at and whether anything was done in it. "Opened and
// did nothing" vs "opened and worked" is the core engagement split for a new tab.
let leftTracked = false;
window.addEventListener('pagehide', () => {
    if (leftTracked) return;
    leftTracked = true;
    trackEvent('New Tab Left', {
        seconds_open: Math.round((Date.now() - pageOpenedAt) / 1000),
        actions: actionCount
    }, { countsAsAction: false });
});

// Simplified ID Merge: one event carrying both $device_id and $user_id merges them.
export function identifyUser(user) {
    if (!user || !user.uid) return;
    const isNew = getUserId() !== user.uid;
    localStorage.setItem(USER_ID_KEY, user.uid);
    if (!isNew) return;
    trackEvent('User Authenticated', { method: 'google' });
    send('engage', {
        $token: MIXPANEL_TOKEN,
        $distinct_id: user.uid,
        $set: {
            $email: user.email || undefined,
            $name: user.displayName || undefined,
            extension_version: chrome.runtime?.getManifest?.()?.version
        }
    });
}

export function resetUser() {
    trackEvent('Sign Out');
    localStorage.removeItem(USER_ID_KEY);
}
