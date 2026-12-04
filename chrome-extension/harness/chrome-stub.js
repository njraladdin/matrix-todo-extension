// Harness only (never in the release zip): stands in for chrome.* so the real new tab page runs as a plain
// localhost page, and blocks every request to Firebase/Google and Mixpanel so nothing reaches live data.
// Loaded by serve.js ahead of the page's own scripts. What the page tried to send is in window.__log.
(() => {
    const params = new URLSearchParams(location.search);
    const log = (window.__log = []);
    const note = (kind, detail) => { log.push({ kind, detail, at: Date.now() }); };

    // ?reset=1 starts from an empty profile; ?seed=NAME loads harness/seeds/NAME.json into localStorage first.
    // Once per tab: a reload keeps what you did since (needed to check "survives reload").
    const wanted = `${params.get('reset') || ''}|${params.get('seed') || ''}`;
    const fresh = wanted !== '|' && sessionStorage.getItem('__harness_loaded') !== wanted;
    if (fresh) { localStorage.clear(); sessionStorage.setItem('__harness_loaded', wanted); }
    if (fresh && params.has('seed')) {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', `/harness/seeds/${encodeURIComponent(params.get('seed'))}.json`, false); // before the page reads storage
        xhr.send();
        if (xhr.status === 200) {
            for (const [k, v] of Object.entries(JSON.parse(xhr.responseText))) localStorage.setItem(k, JSON.stringify(v));
        } else note('seed-missing', params.get('seed'));
    }
    // Community tasks (and the chat) off unless ?community=1, which also turns them on over a fresh seed's setting.
    if (fresh && params.has('community')) localStorage.setItem('globalTodosEnabled', 'true');
    if (!params.has('community') && localStorage.getItem('globalTodosEnabled') === null) {
        localStorage.setItem('globalTodosEnabled', 'false');
    }

    const BLOCKED = /googleapis\.com|firebaseio\.com|firebaseapp\.com|gstatic\.com|google\.com|mixpanel\.com/;
    const realFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        if (BLOCKED.test(url)) {
            note('blocked-fetch', { url: url.split('?')[0], body: init && typeof init.body === 'string' ? init.body.slice(0, 2000) : undefined });
            return Promise.resolve(new Response('{"status":1}', { status: 200, headers: { 'Content-Type': 'application/json' } }));
        }
        return realFetch(input, init);
    };
    const realOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
        if (BLOCKED.test(String(url))) { note('blocked-xhr', String(url).split('?')[0]); url = 'data:,'; }
        return realOpen.call(this, method, url, ...rest);
    };
    navigator.sendBeacon = (url) => { note('blocked-beacon', String(url).split('?')[0]); return true; };

    // chrome.storage.local, kept in sessionStorage so a reload keeps the device id.
    const area = {
        _all() { return JSON.parse(sessionStorage.getItem('__chrome_storage') || '{}'); },
        _save(all) { sessionStorage.setItem('__chrome_storage', JSON.stringify(all)); },
        get(keys, cb) {
            const all = this._all();
            const list = keys == null ? Object.keys(all) : Array.isArray(keys) ? keys : typeof keys === 'string' ? [keys] : Object.keys(keys);
            const out = {};
            for (const k of list) if (k in all) out[k] = all[k];
            if (cb) cb(out);
            return Promise.resolve(out);
        },
        set(items, cb) { this._save({ ...this._all(), ...items }); if (cb) cb(); return Promise.resolve(); },
        remove(keys, cb) { const all = this._all(); for (const k of [].concat(keys)) delete all[k]; this._save(all); if (cb) cb(); return Promise.resolve(); },
    };
    const event = () => ({ addListener() {}, removeListener() {}, hasListener() { return false; } });

    window.chrome = {
        runtime: {
            lastError: undefined,
            id: 'harness',
            getManifest: () => ({ version: 'harness', name: 'Matrix Todo Tab (harness)' }),
            getURL: (p) => new URL(p.replace(/^\//, ''), location.origin + '/').href,
            onMessage: event(),
            onInstalled: event(),
            sendMessage: (msg, cb) => { note('runtime.sendMessage', msg); if (cb) cb(); },
        },
        storage: { local: area, onChanged: event() },
        identity: {
            // Sign-in isn't available in the harness: the page sees a cancelled sign-in.
            getAuthToken: (opts, cb) => {
                note('identity.getAuthToken', opts);
                window.chrome.runtime.lastError = { message: 'Harness: sign-in is not available' };
                cb(undefined);
                window.chrome.runtime.lastError = undefined;
            },
            removeCachedAuthToken: (opts, cb) => cb && cb(),
        },
        contextMenus: { create() {}, removeAll(cb) { if (cb) cb(); }, onClicked: event() },
    };
    note('harness', 'chrome stub ready');
})();
