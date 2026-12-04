// Harness only (never in the release zip): serve.js answers /js/vendor/firebase.js with this file, so the page runs
// against an in-memory Firestore instead of the real one. Only what cloud.js uses is here.
//
// The data lives in this browser's localStorage (`__fake_firestore`), so two harness tabs share one database and
// see each other's writes live, like two users. A seed may hold `__fake_firestore`: { chat: [...], tasks: [...] }
// with `minutesAgo` in place of a time. Every write is also recorded in window.__log ('firestore-write').
// From the console: __fakeFirestore.add('chat', { text, handle }) adds a message "from someone else".
// Sign-in always fails (the chrome stub cancels it before it gets here).

const STORE_KEY = '__fake_firestore';
const note = (kind, detail) => (window.__log || []).push({ kind, detail, at: Date.now() });

export class Timestamp {
    constructor(ms) { this.ms = ms; }
    static fromDate(d) { return new Timestamp(d.getTime()); }
    static now() { return new Timestamp(Date.now()); }
    toDate() { return new Date(this.ms); }
    toMillis() { return this.ms; }
}

const SERVER_TS = { __serverTimestamp: true };
export const serverTimestamp = () => SERVER_TS;

// --- storage: { collectionPath: [{ id, data }] }, Timestamps as { __ts: ms } -------------------------------------
const encode = (v) => v instanceof Timestamp ? { __ts: v.ms } : v instanceof Date ? { __ts: v.getTime() }
    : Array.isArray(v) ? v.map(encode) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, encode(x)])) : v;
const decode = (v) => v && typeof v === 'object' && '__ts' in v ? new Timestamp(v.__ts)
    : Array.isArray(v) ? v.map(decode) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, decode(x)])) : v;

let autoId = 0;
const newId = () => `fake${Date.now().toString(36)}${(autoId++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function readStore() {
    let raw;
    try { raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); } catch { raw = {}; }
    let changed = false;
    // Seeded entries come as plain objects with minutesAgo: turn them into stored docs once.
    for (const [path, docs] of Object.entries(raw)) {
        raw[path] = docs.map((d) => {
            if (d && d.id && d.data) return d;
            changed = true;
            const { minutesAgo = 0, id, ...data } = d;
            const at = { __ts: Date.now() - minutesAgo * 60000 };
            if (path === 'chat') data.created = at;
            if (path === 'tasks') data.timestamp = at;
            return { id: id || newId(), data };
        });
    }
    if (changed) localStorage.setItem(STORE_KEY, JSON.stringify(raw));
    return raw;
}

function writeDoc(path, id, data) {
    const store = readStore();
    const docs = store[path] || (store[path] = []);
    const resolved = JSON.parse(JSON.stringify(encode(data), (k, v) => (v && v.__serverTimestamp ? { __ts: Date.now() } : v)));
    const i = docs.findIndex((d) => d.id === id);
    if (i >= 0) docs[i] = { id, data: resolved }; else docs.push({ id, data: resolved });
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
    note('firestore-write', { path, id, data: resolved });
    notify();
}

// --- refs and queries -----------------------------------------------------------------------------------------
export const initializeApp = () => ({ name: 'fake' });
export const getFirestore = () => ({ fake: true });
export const collection = (_db, ...segments) => ({ type: 'collection', path: segments.join('/') });
export const doc = (parent, ...segments) => {
    if (parent && parent.type === 'collection') return { type: 'doc', path: parent.path, id: segments[0] || newId() };
    const all = segments.join('/').split('/');
    return { type: 'doc', path: all.slice(0, -1).join('/'), id: all[all.length - 1] };
};
export const where = (field, op, value) => ({ kind: 'where', field, op, value });
export const orderBy = (field, dir = 'asc') => ({ kind: 'orderBy', field, dir });
export const limitToLast = (n) => ({ kind: 'limitToLast', n });
export const query = (coll, ...constraints) => ({ type: 'query', path: coll.path, constraints });

const comparable = (v) => v instanceof Timestamp ? v.ms : v instanceof Date ? v.getTime() : v;
const OPS = { '<': (a, b) => a < b, '<=': (a, b) => a <= b, '>': (a, b) => a > b, '>=': (a, b) => a >= b, '==': (a, b) => a === b };

function run(q) {
    const constraints = q.constraints || [];
    let docs = (readStore()[q.path] || []).map((d) => ({ id: d.id, data: decode(d.data) }));
    for (const c of constraints.filter((c) => c.kind === 'where')) {
        docs = docs.filter((d) => OPS[c.op](comparable(d.data[c.field]), comparable(c.value)));
    }
    const order = constraints.find((c) => c.kind === 'orderBy');
    if (order) {
        docs.sort((a, b) => (comparable(a.data[order.field]) - comparable(b.data[order.field])) * (order.dir === 'desc' ? -1 : 1));
    }
    const last = constraints.find((c) => c.kind === 'limitToLast');
    if (last) docs = docs.slice(-last.n);
    return docs;
}

const docSnap = (d) => ({ id: d.id, exists: () => true, data: () => d.data });
const querySnap = (docs) => {
    const snaps = docs.map(docSnap);
    return { docs: snaps, size: snaps.length, empty: !snaps.length, forEach: (fn) => snaps.forEach(fn) };
};

export const getDocs = async (q) => querySnap(run(q));
export const getDoc = async (ref) => {
    const d = (readStore()[ref.path] || []).find((x) => x.id === ref.id);
    return d ? docSnap({ id: d.id, data: decode(d.data) }) : { id: ref.id, exists: () => false, data: () => undefined };
};
export const getCountFromServer = async (q) => { const n = run(q).length; return { data: () => ({ count: n }) }; };
export const addDoc = async (coll, data) => { const id = newId(); writeDoc(coll.path, id, data); return { id }; };
export const setDoc = async (ref, data) => { writeDoc(ref.path, ref.id, data); };

// Live queries: re-run on every write in this tab, and on writes from other harness tabs (storage event).
const listeners = new Set();
function notify() { for (const l of listeners) l(); }
window.addEventListener('storage', (e) => { if (e.key === STORE_KEY) notify(); });
export function onSnapshot(q, next) {
    const listener = () => next(querySnap(run(q)));
    listeners.add(listener);
    note('firestore-listen', q.path);
    setTimeout(listener, 150);
    return () => { listeners.delete(listener); note('firestore-unlisten', q.path); };
}

window.__fakeFirestore = {
    add: (path, data) => writeDoc(path, newId(), { ...data, ...(path === 'chat' ? { created: SERVER_TS } : { timestamp: SERVER_TS }) }),
    listeners: () => listeners.size,
    dump: () => readStore()
};

// --- auth: always signed out --------------------------------------------------------------------------------------
export const getAuth = () => ({ fake: true });
export const onAuthStateChanged = (_auth, cb) => { setTimeout(() => cb(null), 0); return () => {}; };
export const signInWithCredential = async () => { throw new Error('Harness: sign-in is not available'); };
export const signOut = async () => {};
export const GoogleAuthProvider = { credential: () => ({}) };
