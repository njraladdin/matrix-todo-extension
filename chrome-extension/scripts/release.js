#!/usr/bin/env node
//
// release.js: ship the extension to the Chrome Web Store from the command line (Chrome Web Store API v2).
// Ported from maxmemory/chrome-extension/scripts/release.js (2026-12-04); this extension has no build step, so it
// zips the source folders directly.
//
//   npm run release:status            the store item's state; read-only
//   npm run release:package           zip the extension as release-<version>.zip (no upload)
//   npm run release                   package + upload (does NOT submit for review)
//   npm run release:publish -- --confirm [--staged]
//                                     submit the uploaded version for review. Without --confirm it only says
//                                     what it would submit. --staged: after approval, wait for a manual publish.
//
// Bump "version" in manifest.json first: the store refuses an upload that does not raise it.
// The zip drops manifest.json's "key" (it's there only so the unpacked build gets the store ID).
// Listing text, screenshots, privacy disclosures and visibility stay in the developer dashboard.
//
// Auth: the publisher's service account key (one per publisher; the dashboard's Account page lists it), at
// CWS_SERVICE_ACCOUNT_KEY, else ../maxmemory/backend/chrome-web-store-service-account.json (same publisher).

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { zipSync } from 'fflate';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHIP = ['manifest.json', 'html', 'js', 'css', 'icons']; // everything the extension loads; nothing else

// Not secret: both appear in the store URL and the dashboard.
const PUBLISHER_ID = process.env.CWS_PUBLISHER_ID || 'badf3936-2d05-47a8-a016-dbd0f62c005e';
const EXTENSION_ID = process.env.CWS_EXTENSION_ID || 'mokhhigclgkaickldddfaogioneidafp';
const KEY_PATH = process.env.CWS_SERVICE_ACCOUNT_KEY
    || path.join(ROOT, '..', '..', 'maxmemory', 'backend', 'chrome-web-store-service-account.json');

const API = 'https://chromewebstore.googleapis.com';
const ITEM = `publishers/${PUBLISHER_ID}/items/${EXTENSION_ID}`;
const SCOPE = 'https://www.googleapis.com/auth/chromewebstore';

const fail = (message) => {
    console.error(`\n[release] ${message}`);
    process.exit(1);
};

async function accessToken() {
    if (!fs.existsSync(KEY_PATH)) fail(`No service account key at ${KEY_PATH}. Set CWS_SERVICE_ACCOUNT_KEY.`);
    const key = JSON.parse(fs.readFileSync(KEY_PATH, 'utf8'));
    const now = Math.floor(Date.now() / 1000);
    const b64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const tokenUri = key.token_uri || 'https://oauth2.googleapis.com/token';
    const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
        iss: key.client_email, scope: SCOPE, aud: tokenUri, iat: now, exp: now + 3600
    })}`;
    const signature = crypto.createSign('RSA-SHA256').update(unsigned).sign(key.private_key, 'base64url');
    const response = await fetch(tokenUri, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${signature}` })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) fail(`Google refused the service account key (${response.status}): ${JSON.stringify(data)}`);
    return { token: data.access_token, email: key.client_email };
}

async function call(method, url, { token, body = null, contentType = null } = {}) {
    const response = await fetch(url, {
        method,
        headers: { Authorization: `Bearer ${token}`, ...(contentType ? { 'Content-Type': contentType } : {}) },
        body
    });
    const text = await response.text();
    let data;
    try { data = JSON.parse(text); } catch { data = { raw: text }; }
    if (!response.ok) {
        const hint = response.status === 403 || response.status === 404
            ? '\n  Is this item under the same publisher as the service account (CWS_PUBLISHER_ID), and the Chrome Web Store API enabled in its project?'
            : '';
        fail(`${method} ${url.replace(API, '')} failed with ${response.status}: ${JSON.stringify(data, null, 2)}${hint}`);
    }
    return data;
}

const readManifest = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));

function packageExtension() {
    const manifest = readManifest();
    const shipped = { ...manifest };
    delete shipped.key;
    if (manifest.oauth2 && /REPLACE/.test(manifest.oauth2.client_id || '')) fail('manifest.json oauth2.client_id is a placeholder.');

    const files = { 'manifest.json': Buffer.from(JSON.stringify(shipped, null, 4) + '\n') };
    const walk = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) walk(full);
            else if (!entry.name.endsWith('.map')) files[path.relative(ROOT, full).split(path.sep).join('/')] = fs.readFileSync(full);
        }
    };
    for (const item of SHIP.filter((s) => s !== 'manifest.json')) walk(path.join(ROOT, item));

    // Every file the pages load must be in the zip (the 1.2.x background script 404'd for a year unnoticed).
    const html = Object.keys(files).filter((f) => f.endsWith('.html'));
    for (const page of html) {
        const text = files[page].toString('utf8');
        for (const [, src] of text.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)) {
            if (/^(https?:)?\/\//.test(src)) fail(`${page} loads remote ${src}: MV3 forbids remote code.`);
            const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(page), src));
            if (!files[resolved]) fail(`${page} loads ${src}, which isn't in the package (${resolved}).`);
        }
    }

    const zipPath = path.join(ROOT, `release-${manifest.version}.zip`);
    fs.writeFileSync(zipPath, zipSync(files, { level: 9 }));
    console.log(`[release] ${path.basename(zipPath)}: ${Object.keys(files).length} files, ${(fs.statSync(zipPath).size / 1024).toFixed(0)} KB, version ${manifest.version}`);
    return { zipPath, version: manifest.version };
}

async function status() {
    const { token, email } = await accessToken();
    const data = await call('GET', `${API}/v2/${ITEM}:fetchStatus`, { token });
    console.log(`[release] ${EXTENSION_ID} as ${email}, local manifest ${readManifest().version}`);
    console.log(JSON.stringify(data, null, 2));
}

async function upload() {
    const { zipPath, version } = packageExtension();
    const { token } = await accessToken();
    console.log(`[release] Uploading ${path.basename(zipPath)} ...`);
    let data = await call('POST', `${API}/upload/v2/${ITEM}:upload`, { token, body: fs.readFileSync(zipPath), contentType: 'application/zip' });
    for (let i = 0; data.uploadState === 'UPLOAD_IN_PROGRESS' && i < 30; i++) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        data = await call('GET', `${API}/v2/${ITEM}:fetchStatus`, { token });
    }
    console.log(JSON.stringify(data, null, 2));
    if (data.uploadState && data.uploadState !== 'SUCCEEDED') fail(`Upload ended in ${data.uploadState}.`);
    console.log(`\n[release] ${version} uploaded, not submitted. Submit it for review with:\n  npm run release:publish -- --confirm`);
}

async function publish({ confirm, staged }) {
    const version = readManifest().version;
    const publishType = staged ? 'STAGED_PUBLISH' : 'DEFAULT_PUBLISH';
    if (!confirm) {
        console.log(`[release] Would submit the uploaded package (local manifest ${version}) for review as ${publishType}.`);
        console.log('[release] Nothing sent. Add --confirm to submit.');
        return;
    }
    const { token } = await accessToken();
    const data = await call('POST', `${API}/v2/${ITEM}:publish`, { token, body: JSON.stringify({ publishType }), contentType: 'application/json' });
    console.log(JSON.stringify(data, null, 2));
    console.log(`\n[release] Submitted ${version} for review (${publishType}). Chrome rolls it out over the hours after approval.`);
}

const [command, ...rest] = process.argv.slice(2);
const commands = {
    status: () => status(),
    package: () => packageExtension(),
    upload: () => upload(),
    publish: () => publish({ confirm: rest.includes('--confirm'), staged: rest.includes('--staged') })
};
if (!commands[command]) fail(`Usage: node scripts/release.js <${Object.keys(commands).join('|')}>`);
await commands[command]();
