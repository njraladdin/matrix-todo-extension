// cloud.js - Google sign-in, cloud backup/restore, and community tasks.
//
// Runs in the new tab page itself (no sandbox iframe): Firebase is bundled in js/vendor/firebase.js because MV3
// forbids loading it from a CDN, and auth comes from `firebase/auth/web-extension` with a Google token from
// chrome.identity (Firebase's documented path for extensions:
// https://firebase.google.com/docs/auth/web/chrome-extension). Sign-in persists in the page's IndexedDB.
//
// Backup layout: users/{uid}/backup/{key} = { json, updatedAt }. One doc per key so no key's size limits another
// (Firestore caps a doc at 1 MB); the value is stored as a JSON string so any shape round-trips exactly.

import {
    initializeApp, getAuth, onAuthStateChanged, signInWithCredential, signOut, GoogleAuthProvider,
    getFirestore, collection, addDoc, query, where, getDocs, doc, setDoc, getDoc, serverTimestamp,
    orderBy, limitToLast, onSnapshot, getCountFromServer
} from './vendor/firebase.js';

const firebaseConfig = {
    apiKey: 'AIzaSyDvXLsk1KYGNEB7Hd3mPsPHLT4aNbNVZ-c',
    authDomain: 'matrix-todo-landing-page.firebaseapp.com',
    projectId: 'matrix-todo-landing-page',
    storageBucket: 'matrix-todo-landing-page.firebasestorage.app',
    messagingSenderId: '663810537114',
    appId: '1:663810537114:web:d592f28709dfad0503d123'
};

// What backup sends and restore brings back. The activity log and settings are left out on purpose: the log has no
// size limit and restore never brought it back.
export const BACKUP_KEYS = [
    'matrix-tasks',
    'matrix-notes',
    'matrix-documents',
    'matrix-diagram-entities',
    'matrix-diagram-connections'
];

const BACKUP_DELAY = 5000;

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let currentUser = null;
const listeners = { user: [], saved: [], error: [] };
const emit = (kind, value) => listeners[kind].forEach((fn) => { try { fn(value); } catch (e) { console.error(e); } });

export const onUserChange = (fn) => { listeners.user.push(fn); };
export const onBackupSaved = (fn) => { listeners.saved.push(fn); };
export const onBackupError = (fn) => { listeners.error.push(fn); };
export const getCurrentUser = () => currentUser;

const toPlainUser = (user) => user ? {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL
} : null;

onAuthStateChanged(auth, (user) => {
    const wasSignedOut = !currentUser;
    currentUser = toPlainUser(user);
    emit('user', currentUser);
    // Anything changed while signed out (or before this tab knew the user) gets backed up once.
    if (currentUser && wasSignedOut) BACKUP_KEYS.forEach(scheduleBackup);
});

// --- sign-in -----------------------------------------------------------------------------------------------

function getGoogleToken(interactive) {
    return new Promise((resolve, reject) => {
        chrome.identity.getAuthToken({ interactive }, (result) => {
            const err = chrome.runtime.lastError;
            if (err) return reject(new Error(err.message));
            // Chrome 105+ passes { token }, older versions pass the token string.
            const token = typeof result === 'string' ? result : result && result.token;
            if (!token) return reject(new Error('No token returned by Chrome.'));
            resolve(token);
        });
    });
}

function removeCachedToken(token) {
    return new Promise((resolve) => chrome.identity.removeCachedAuthToken({ token }, () => resolve()));
}

export async function signInWithGoogle() {
    let token = await getGoogleToken(true);
    try {
        return toPlainUser((await signInWithCredential(auth, GoogleAuthProvider.credential(null, token))).user);
    } catch (e) {
        // A cached token Google has since revoked: drop it and ask once more.
        if (e && e.code === 'auth/invalid-credential') {
            await removeCachedToken(token);
            token = await getGoogleToken(true);
            return toPlainUser((await signInWithCredential(auth, GoogleAuthProvider.credential(null, token))).user);
        }
        throw e;
    }
}

export async function signOutUser() {
    Object.values(backupTimers).forEach(clearTimeout);
    for (const key of Object.keys(backupTimers)) delete backupTimers[key];
    await signOut(auth);
    try {
        const token = await getGoogleToken(false);
        await removeCachedToken(token);
    } catch (e) { /* no cached token: nothing to clear */ }
}

// --- backup ------------------------------------------------------------------------------------------------

const backupTimers = {};

// Called by storage.js on every save. Debounced per key; the value is read from localStorage when it's sent, so
// whichever tab sends it, it's the newest data on this device, never a stale copy one tab held in memory.
export function scheduleBackup(key) {
    if (!BACKUP_KEYS.includes(key) || !currentUser) return;
    clearTimeout(backupTimers[key]);
    backupTimers[key] = setTimeout(() => {
        delete backupTimers[key];
        backupNow(key);
    }, BACKUP_DELAY);
}

async function backupNow(key) {
    const user = currentUser;
    if (!user) return;
    const json = localStorage.getItem(key);
    if (json === null) return;
    try {
        await setDoc(doc(db, 'users', user.uid, 'backup', key), { json, updatedAt: serverTimestamp() });
        emit('saved', { key, timestamp: Date.now() });
    } catch (e) {
        console.error('Cloud backup failed for', key, e);
        emit('error', { key, message: describeBackupError(e, json) });
    }
}

function describeBackupError(e, json) {
    if (json && json.length > 900000) return 'Backup failed: this data is too large to save to the cloud (1 MB limit).';
    if (e && e.code === 'permission-denied') return 'Backup failed: the cloud refused the save (permission denied).';
    if (e && e.code === 'unavailable') return 'Backup failed: no connection. It will retry on your next change.';
    return `Backup failed: ${(e && e.message) || e}`;
}

// --- restore -----------------------------------------------------------------------------------------------

// Returns { key: value-or-null } for every backup key.
export async function fetchBackup() {
    const user = currentUser;
    if (!user) throw new Error('Not signed in.');
    const out = {};
    await Promise.all(BACKUP_KEYS.map(async (key) => {
        const snap = await getDoc(doc(db, 'users', user.uid, 'backup', key));
        let value = null;
        if (snap.exists()) {
            try { value = JSON.parse(snap.data().json); } catch (e) { value = null; }
        }
        out[key] = value;
    }));
    return out;
}

// --- community tasks ---------------------------------------------------------------------------------------
// While the toggle is on, each new task is shared anonymously and today's tasks are shown to everyone.
// The rules (firestore.rules) only let anyone read the last 2 days.

// Tasks that look private are never shared: an email address, a link or domain, or a password, PIN or code.
const PRIVATE_LOOKING = /[^\s@]+@[^\s@]+\.[a-z]{2,}|https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|dev|app|co|me|ai)\b|\b(password|passwd|passcode|pin|otp|2fa)\b/i;

export function looksPrivate(text) {
    return PRIVATE_LOOKING.test(text || '');
}

export async function addCommunityTask(task) {
    if (looksPrivate(task.text)) return;
    try {
        // Only the fields the rules allow (tasks also carry local-only fields: pinned, subtasks, dueHint...)
        const { id, text, completed, category, group } = task;
        await addDoc(collection(db, 'tasks'), { id, text, completed, category, group: group ?? null, timestamp: serverTimestamp() });
    } catch (e) {
        console.error('Error adding community task:', e);
    }
}

export async function getTodaysCommunityTasks() {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);
    const snapshot = await getDocs(query(
        collection(db, 'tasks'),
        where('timestamp', '>=', startOfDay),
        where('timestamp', '<', endOfDay)
    ));
    const tasks = [];
    snapshot.forEach((d) => {
        const data = d.data();
        tasks.push({
            id: d.id,
            text: data.text || '',
            completed: data.completed || false,
            timestamp: data.timestamp ? data.timestamp.toDate().getTime() : Date.now()
        });
    });
    return tasks;
}

// --- feedback ----------------------------------------------------------------------------------------------
// Settings → FEEDBACK. Anyone can add one (no sign-in, no uid); nobody can read them from the extension. The
// founder reads them in the Firebase console. Shape and sizes are fixed by firestore.rules.
export async function sendFeedback({ text, contact }) {
    const doc = {
        text: String(text || '').slice(0, 2000),
        version: (chrome.runtime?.getManifest?.()?.version || '').slice(0, 20),
        created: serverTimestamp()
    };
    if (contact && String(contact).trim()) doc.contact = String(contact).trim().slice(0, 200);
    await addDoc(collection(db, 'feedback'), doc);
}

// --- chat (1.5.0) ------------------------------------------------------------------------------------------
// One public room for everyone with community tasks on: chat/{auto} = { text, handle, created, founder? }.
// The rules (firestore.rules) let anyone read the last 2 days and add a message of that shape; nobody can change or
// delete one from the extension (the founder deletes from the Firebase console). `founder: true` is only accepted
// from the founder's signed-in account.

export const FOUNDER_UID = 'i5PesagoDGMwwNq6MoE7alQoFLf2';
export const CHAT_MAX_LENGTH = 300;
// A little under the rules' 2 days, so a device clock that runs a bit slow still asks only for what the rules allow.
const CHAT_WINDOW_MS = 47 * 60 * 60 * 1000;
const CHAT_LIMIT = 50;

const chatSince = (after = 0) => new Date(Math.max(Date.now() - CHAT_WINDOW_MS, after || 0));

const toChatMessage = (d) => {
    const data = d.data({ serverTimestamps: 'estimate' });
    return {
        id: d.id,
        text: String(data.text || ''),
        handle: String(data.handle || ''),
        founder: data.founder === true,
        created: data.created && data.created.toMillis ? data.created.toMillis() : Date.now()
    };
};

// Live list of the newest 50 messages of the last 2 days, oldest first. Returns the unsubscribe function: only
// listen while the panel is open (each new message costs one read per open listener).
export function listenToChat(onMessages, onError) {
    const q = query(collection(db, 'chat'), where('created', '>', chatSince()), orderBy('created'), limitToLast(CHAT_LIMIT));
    return onSnapshot(q, (snap) => onMessages(snap.docs.map(toChatMessage)), (e) => {
        console.error('Chat listener failed:', e);
        if (onError) onError(e);
    });
}

// How many messages arrived after `after` (ms), within the last 2 days. A count costs one read.
export async function countChatSince(after) {
    const q = query(collection(db, 'chat'), where('created', '>', chatSince(after)));
    return (await getCountFromServer(q)).data().count;
}

// Returns the new message's id (known before the write, so the sender's own message can be told apart at once).
export function sendChatMessage({ text, handle }) {
    const ref = doc(collection(db, 'chat'));
    const message = {
        text: String(text || '').trim().slice(0, CHAT_MAX_LENGTH),
        handle: String(handle || '').slice(0, 20),
        created: serverTimestamp()
    };
    if (currentUser && currentUser.uid === FOUNDER_UID) message.founder = true;
    const write = setDoc(ref, message);
    return { id: ref.id, written: write };
}
