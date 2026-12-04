// Harness only: serves chrome-extension/ on localhost and puts harness/chrome-stub.js in front of the new tab
// page's own scripts, so the real page runs without installing the extension. No build, no copies: edit a file,
// reload the page.   node chrome-extension/harness/serve.js   then open http://localhost:5299/
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT) || 5299;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
    '.png': 'image/png', '.svg': 'image/svg+xml', '.gif': 'image/gif', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };

http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`);
    let rel = decodeURIComponent(url.pathname);
    if (rel === '/') rel = '/html/matrix-todo.html';
    // The page talks to an in-memory Firestore (harness/firebase-fake.js), never the real one.
    if (rel === '/js/vendor/firebase.js') rel = '/harness/firebase-fake.js';
    const file = path.join(root, rel);
    if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    try {
        let body = await readFile(file);
        if (rel === '/html/matrix-todo.html') {
            body = body.toString('utf8').replace('<head>', '<head>\n    <script src="/harness/chrome-stub.js"></script>');
        }
        res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        res.end(body);
    } catch {
        res.writeHead(404).end('not found');
    }
}).listen(port, () => console.log(`harness: http://localhost:${port}/  (?reset=1, ?seed=demo, ?community=1)`));
