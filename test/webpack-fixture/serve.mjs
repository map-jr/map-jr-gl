// Serves this folder: node serve.mjs <port>
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';

const types = {'.html': 'text/html', '.js': 'text/javascript'};
createServer(async (req, res) => {
    const file = path.join(import.meta.dirname, path.normalize(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    try { const body = await readFile(file); res.writeHead(200, {'content-type': types[path.extname(file)] ?? 'application/octet-stream'}).end(body); } catch { res.writeHead(404).end(); }
}).listen(+process.argv[2], '127.0.0.1');
