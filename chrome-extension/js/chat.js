// chat.js - the CHAT tab on the right edge and its panel (1.5.0), plus the "shared boards are coming" popover that
// SHARE THIS BOARD (group heading menu) and INVITE A FRIEND (chat header) both open.
//
// Shown only while "Share my tasks anonymously + show others'" is on. Firestore is only listened to while the panel
// is open; while it's closed, one count (one read) on page load and every 5 minutes gives the unread number.
// Message text and handles never go to Mixpanel.

import { saveData, loadData } from './storage.js';
import { trackEvent } from './mixpanel.js';
import {
    listenToChat, countChatSince, sendChatMessage, sendFeedback, looksPrivate, CHAT_MAX_LENGTH
} from './cloud.js';

const KEYS = {
    handle: 'matrix-chat-handle',
    seen: 'matrix-chat-seen', // created time (ms) of the newest message seen with the panel open
    hidden: 'matrix-chat-hidden', // ids hidden or reported on this device
    mine: 'matrix-chat-mine' // ids this device sent (to put them on the right, and for the "reply" flag)
};
const HANDLE_PATTERN = /^[A-Za-z0-9_-]{1,20}$/;
const THROTTLE_MS = 5000;
const UNREAD_CHECK_MS = 5 * 60 * 1000;
const SEND_TIMEOUT_MS = 15000;

const randomHandle = () => `AGENT-${Math.floor(Math.random() * 0x1000).toString(16).toUpperCase().padStart(3, '0')}`;

const timeAgo = (ms) => {
    const s = Math.max(0, (Date.now() - ms) / 1000);
    if (s < 60) return 'NOW';
    if (s < 3600) return `${Math.floor(s / 60)}M`;
    if (s < 86400) return `${Math.floor(s / 3600)}H`;
    return `${Math.floor(s / 86400)}D`;
};

const bucket = (n) => (n <= 0 ? '0' : n <= 5 ? '1-5' : '6+');
const lengthBucket = (n) => (n <= 20 ? '1-20' : n <= 80 ? '21-80' : n <= 160 ? '81-160' : '161-300');
const keepLast = (list, n) => list.slice(Math.max(0, list.length - n));

export default class ChatPanel {
    // openFeedback(from): opens the Settings feedback box.
    constructor({ openFeedback }) {
        this.openFeedback = openFeedback;
        this.enabled = false;
        this.isOpen = false;
        this.messages = [];
        this.unsubscribe = null;
        this.lastSentAt = 0;
        this.buildDom();
        this.unreadTimer = setInterval(() => this.refreshUnread(), UNREAD_CHECK_MS);
    }

    get handle() {
        let handle = loadData(KEYS.handle, null);
        if (!handle || !HANDLE_PATTERN.test(handle)) {
            handle = randomHandle();
            saveData(KEYS.handle, handle);
        }
        return handle;
    }

    buildDom() {
        this.tab = document.createElement('button');
        this.tab.type = 'button';
        this.tab.className = 'chat-tab';
        this.tab.innerHTML = '<span class="chat-tab-label">CHAT</span><span class="chat-unread"></span>';
        this.tab.addEventListener('click', () => (this.isOpen ? this.close() : this.open()));

        this.panel = document.createElement('div');
        this.panel.className = 'chat-panel';
        this.panel.innerHTML = `
            <div class="chat-header">
                <div class="chat-title">CHAT <span class="chat-subtitle">EVERYONE, LAST 2 DAYS</span></div>
                <button type="button" class="chat-close" title="Close">×</button>
                <div class="chat-header-row">
                    <span class="chat-you">YOU ARE <button type="button" class="chat-handle" title="Click to change your name"></button></span>
                    <button type="button" class="chat-invite">INVITE A FRIEND</button>
                </div>
            </div>
            <div class="chat-messages"></div>
            <div class="chat-compose">
                <input type="text" class="chat-input" maxlength="${CHAT_MAX_LENGTH}" placeholder="SAY SOMETHING" autocomplete="off" spellcheck="false">
                <div class="chat-status"></div>
            </div>`;
        this.list = this.panel.querySelector('.chat-messages');
        this.input = this.panel.querySelector('.chat-input');
        this.status = this.panel.querySelector('.chat-status');
        this.handleButton = this.panel.querySelector('.chat-handle');

        this.panel.querySelector('.chat-close').addEventListener('click', () => this.close());
        this.panel.querySelector('.chat-invite').addEventListener('click', (e) => {
            const r = e.currentTarget.getBoundingClientRect();
            showShareBoard({ from: 'chat', x: r.left, y: r.bottom + 6, openFeedback: this.openFeedback });
        });
        this.handleButton.addEventListener('click', () => this.editHandle());
        this.input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.isComposing) {
                e.preventDefault();
                this.send();
            } else if (e.key === 'Escape') {
                this.close();
            }
        });
        this.list.addEventListener('click', (e) => {
            const button = e.target.closest('[data-chat-action]');
            if (!button) return;
            const id = button.closest('.chat-msg')?.dataset.id;
            if (button.dataset.chatAction === 'hide') this.hide(id);
            else if (button.dataset.chatAction === 'report') this.report(id);
        });
        // Clicks inside the chat shouldn't reach the page's "focus the task box" handler
        this.panel.addEventListener('click', (e) => e.stopPropagation());
        this.panel.addEventListener('contextmenu', (e) => e.stopPropagation());
        this.tab.addEventListener('contextmenu', (e) => e.stopPropagation());

        document.body.appendChild(this.tab);
        document.body.appendChild(this.panel);
    }

    // Follows the community setting: off hides the tab and closes the panel.
    setEnabled(enabled) {
        enabled = Boolean(enabled);
        if (enabled === this.enabled) return;
        this.enabled = enabled;
        document.body.classList.toggle('chat-enabled', enabled);
        if (!enabled) {
            this.close({ track: false });
            this.setUnread(0);
        } else {
            this.refreshUnread();
        }
    }

    // --- open / close ----------------------------------------------------------------------------------------

    open() {
        if (!this.enabled || this.isOpen) return;
        this.isOpen = true;
        this.openedAt = Date.now();
        document.body.classList.add('chat-open');
        this.handleButton.textContent = this.handle;
        trackEvent('Chat Opened', { unread: bucket(this.unread || 0) });
        this.setUnread(0);
        this.list.innerHTML = '<div class="chat-empty">CONNECTING...</div>';
        this.unsubscribe = listenToChat((messages) => {
            this.messages = messages;
            this.markSeen();
            this.renderMessages();
        }, () => {
            this.list.innerHTML = '<div class="chat-empty">COULDN\'T LOAD THE CHAT. CHECK YOUR CONNECTION AND OPEN IT AGAIN.</div>';
        });
        setTimeout(() => this.input.focus(), 0);
    }

    close({ track = true } = {}) {
        if (!this.isOpen) return;
        this.isOpen = false;
        document.body.classList.remove('chat-open');
        if (this.unsubscribe) this.unsubscribe();
        this.unsubscribe = null;
        if (track) trackEvent('Chat Closed', { seconds_open: Math.round((Date.now() - this.openedAt) / 1000) });
    }

    markSeen() {
        const newest = this.messages.reduce((max, m) => Math.max(max, m.created), 0);
        if (newest > (loadData(KEYS.seen, 0) || 0)) saveData(KEYS.seen, newest);
    }

    // --- unread mark ----------------------------------------------------------------------------------------

    async refreshUnread() {
        if (!this.enabled || this.isOpen || document.hidden) return;
        try {
            this.setUnread(await countChatSince(loadData(KEYS.seen, 0) || 0));
        } catch (e) {
            console.error('Chat unread check failed:', e);
        }
    }

    setUnread(count) {
        this.unread = count;
        const badge = this.tab.querySelector('.chat-unread');
        badge.textContent = count > 0 ? (count > 50 ? '50+' : String(count)) : '';
        this.tab.classList.toggle('has-unread', count > 0);
    }

    // --- messages -------------------------------------------------------------------------------------------

    renderMessages() {
        const hidden = new Set(loadData(KEYS.hidden, []));
        const mine = new Set(loadData(KEYS.mine, []));
        const shown = this.messages.filter((m) => !hidden.has(m.id));
        const atBottom = this.list.scrollHeight - this.list.scrollTop - this.list.clientHeight < 40;

        this.list.replaceChildren();
        if (!shown.length) {
            const empty = document.createElement('div');
            empty.className = 'chat-empty';
            empty.textContent = 'NO MESSAGES IN THE LAST 2 DAYS. SAY HELLO: THE NEXT PERSON TO OPEN A NEW TAB WILL SEE IT.';
            this.list.appendChild(empty);
            return;
        }
        for (const m of shown) {
            const isMine = mine.has(m.id);
            const item = document.createElement('div');
            item.className = `chat-msg${isMine ? ' mine' : ''}${m.founder ? ' founder' : ''}`;
            item.dataset.id = m.id;

            const head = document.createElement('div');
            head.className = 'chat-msg-head';
            const name = document.createElement('span');
            name.className = 'chat-msg-handle';
            name.textContent = m.handle;
            head.appendChild(name);
            if (m.founder) {
                const mark = document.createElement('span');
                mark.className = 'chat-founder-mark';
                mark.textContent = 'FOUNDER';
                mark.title = 'The person who makes Matrix Todo Tab';
                head.appendChild(mark);
            }
            const time = document.createElement('span');
            time.className = 'chat-msg-time';
            time.textContent = timeAgo(m.created);
            time.title = new Date(m.created).toLocaleString();
            head.appendChild(time);
            if (!isMine) {
                const actions = document.createElement('span');
                actions.className = 'chat-msg-actions';
                actions.innerHTML = '<button type="button" data-chat-action="hide" title="Hide this message on this device">HIDE</button>'
                    + '<button type="button" data-chat-action="report" title="Hide it and tell the developer">REPORT</button>';
                head.appendChild(actions);
            }

            const text = document.createElement('div');
            text.className = 'chat-msg-text';
            text.textContent = m.text;
            item.append(head, text);
            this.list.appendChild(item);
        }
        if (atBottom || this.justSent) this.list.scrollTop = this.list.scrollHeight;
        this.justSent = false;
    }

    hide(id, { track = true } = {}) {
        if (!id) return;
        saveData(KEYS.hidden, keepLast([...loadData(KEYS.hidden, []).filter((x) => x !== id), id], 500));
        if (track) trackEvent('Chat Message Hidden');
        this.renderMessages();
    }

    async report(id) {
        if (!id) return;
        this.hide(id, { track: false });
        trackEvent('Chat Message Reported');
        try {
            // The id only: the developer reads the message itself in the Firebase console.
            await sendFeedback({ text: `REPORT chat ${id}` });
            this.say('REPORTED AND HIDDEN. THANKS.');
        } catch (e) {
            console.error('Chat report failed:', e);
            this.say('HIDDEN, BUT THE REPORT DIDN\'T SEND. CHECK YOUR CONNECTION.');
        }
    }

    say(text) {
        this.status.textContent = text;
        clearTimeout(this.statusTimer);
        this.statusTimer = setTimeout(() => { this.status.textContent = ''; }, 6000);
    }

    // --- writing --------------------------------------------------------------------------------------------

    send() {
        const text = this.input.value.trim();
        if (!text) return;
        if (looksPrivate(text)) {
            trackEvent('Chat Message Blocked', { reason: 'private' });
            this.say('NOT SENT: LINKS, EMAIL ADDRESSES AND PASSWORDS CAN\'T BE POSTED HERE.');
            return;
        }
        const wait = this.lastSentAt + THROTTLE_MS - Date.now();
        if (wait > 0) {
            trackEvent('Chat Message Blocked', { reason: 'throttle' });
            this.say(`ONE MESSAGE EVERY 5 SECONDS. TRY AGAIN IN ${Math.ceil(wait / 1000)}.`);
            return;
        }

        const mine = new Set(loadData(KEYS.mine, []));
        const hourAgo = Date.now() - 60 * 60 * 1000;
        const othersInLastHour = this.messages.some((m) => m.created > hourAgo && !mine.has(m.id));

        this.lastSentAt = Date.now();
        let sent;
        try {
            sent = sendChatMessage({ text, handle: this.handle });
        } catch (e) {
            console.error('Chat send failed:', e);
            this.say('NOT SENT. TRY AGAIN.');
            return;
        }
        saveData(KEYS.mine, keepLast([...loadData(KEYS.mine, []), sent.id], 200));
        this.input.value = '';
        this.justSent = true;
        this.renderMessages();
        trackEvent('Chat Message Sent', { length_bucket: lengthBucket(text.length), others_in_last_hour: othersInLastHour });

        let done = false;
        const slow = setTimeout(() => { if (!done) this.say('NOT SENT YET: NO CONNECTION. IT WILL GO WHEN YOU\'RE BACK ONLINE.'); }, SEND_TIMEOUT_MS);
        sent.written.then(() => {
            done = true;
            clearTimeout(slow);
        }, (e) => {
            done = true;
            clearTimeout(slow);
            console.error('Chat send refused:', e);
            this.input.value = this.input.value || text;
            this.say('NOT SENT: THE SERVER REFUSED IT.');
        });
    }

    editHandle() {
        if (this.panel.querySelector('.chat-handle-input')) return;
        const before = this.handle;
        const box = document.createElement('input');
        box.type = 'text';
        box.className = 'chat-handle-input';
        box.maxLength = 20;
        box.value = before;
        box.spellcheck = false;
        this.handleButton.replaceWith(box);
        box.focus();
        box.select();
        let finished = false;
        const finish = (save) => {
            if (finished) return;
            finished = true;
            const value = box.value.trim();
            if (save && value !== before) {
                if (HANDLE_PATTERN.test(value)) {
                    saveData(KEYS.handle, value);
                    trackEvent('Chat Handle Changed');
                } else {
                    this.say('NAMES ARE 1-20 LETTERS, DIGITS, - OR _.');
                }
            }
            this.handleButton.textContent = this.handle;
            box.replaceWith(this.handleButton);
        };
        box.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); finish(true); this.input.focus(); }
            else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false); }
        });
        box.addEventListener('blur', () => finish(true));
    }
}

// --- "share this board" ---------------------------------------------------------------------------------------
// Nothing is shared: it says shared boards are coming and counts the click (from: 'group' | 'chat').

export function showShareBoard({ from, groupSize = null, x, y, openFeedback }) {
    document.querySelectorAll('.share-board-popover').forEach((el) => el.remove());
    trackEvent('Share Board Clicked', groupSize === null ? { from } : { from, group_size: groupSize });

    const pop = document.createElement('div');
    pop.className = 'share-board-popover';
    pop.innerHTML = `
        <button type="button" class="share-board-close" title="Close">×</button>
        <div class="share-board-title">SHARED BOARDS ARE COMING</div>
        <div class="share-board-text">Thanks, that tells us you want them.</div>
        <a href="#" class="share-board-feedback">TELL US WHO YOU'D SHARE IT WITH</a>`;
    document.body.appendChild(pop);

    const margin = 10;
    const left = Math.min(Math.max(margin, x), window.innerWidth - pop.offsetWidth - margin);
    const top = Math.min(Math.max(margin, y), window.innerHeight - pop.offsetHeight - margin);
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;

    const close = () => {
        pop.remove();
        document.removeEventListener('mousedown', outside, true);
        document.removeEventListener('keydown', onKey, true);
    };
    const outside = (e) => { if (!pop.contains(e.target)) close(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    pop.addEventListener('click', (e) => e.stopPropagation());
    pop.querySelector('.share-board-close').addEventListener('click', close);
    pop.querySelector('.share-board-feedback').addEventListener('click', (e) => {
        e.preventDefault();
        close();
        trackEvent('Share Board Feedback Opened', { from });
        if (openFeedback) openFeedback('share_board');
    });
    setTimeout(() => {
        document.addEventListener('mousedown', outside, true);
        document.addEventListener('keydown', onKey, true);
    }, 0);
    return pop;
}
