// A plain static server for the output of `pnpm generate` (.output/public). It answers as the published site does:
// `/vue` gives `vue/index.html` with no redirect, an address with no file gives `404.html` with the status 404, and the
// rules of `_headers` add their headers (a path, where "*" matches the rest, and the indented headers under it), and the
// lines of `_redirects` (`/from /to status`, where `:name` matches one segment and is replaced in the target) redirect.
// It also serves the frame page of the map frames (website/sandbox/public) on the next port, which is another origin,
// as sandbox.map-jr.org is on the published site (app/utils/sandbox.ts). The page of the site opens it at
// http://127.0.0.1:<port + 1>/ when the site is at http://localhost:<port>/.
// Usage: node scripts/serve.mjs [port]. The default port is 4173.
import {createReadStream, existsSync, readFileSync, statSync} from 'node:fs';
import {createServer} from 'node:http';
import {createGzip} from 'node:zlib';
import {extname, join, normalize, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const siteRoot = resolve(import.meta.dirname, '../.output/public');
const sandboxRoot = resolve(import.meta.dirname, '../sandbox/public');
const types = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
    '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.wasm': 'application/wasm', '.map': 'application/json',
};

// A server of the files of `root` on 127.0.0.1. It resolves with the server, or rejects when the port is taken.
function staticServer(root, port, extra = {}) {
    const rules = [];
    for (const line of existsSync(join(root, '_headers')) ? readFileSync(join(root, '_headers'), 'utf8').split('\n') : []) {
        if (!line.trim() || line.trimStart().startsWith('#')) continue;
        if (!/^\s/.test(line)) rules.push({path: new RegExp('^' + line.trim().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$'), headers: {}});
        else if (rules.length) { const [name, ...value] = line.trim().split(':'); rules.at(-1).headers[name.trim().toLowerCase()] = value.join(':').trim(); }
    }
    const redirects = [];
    for (const line of existsSync(join(root, '_redirects')) ? readFileSync(join(root, '_redirects'), 'utf8').split('\n') : []) {
        const [from, to, status] = line.trim().split(/\s+/);
        if (!to || from.startsWith('#')) continue;
        redirects.push({from: new RegExp('^' + from.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), to, status: Number(status) || 302});
    }
    const server = createServer((request, response) => {
        const path = normalize(decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
        for (const rule of redirects) {
            const match = rule.from.exec(path);
            if (!match) continue;
            response.writeHead(rule.status, {location: rule.to.replace(/:(\w+)/g, (all, name) => match.groups?.[name] ?? all)});
            return response.end();
        }
        let file = join(root, path);
        if (!file.startsWith(root)) file = root;
        const isFile = candidate => existsSync(candidate) && statSync(candidate).isFile();
        const found = [file, join(file, 'index.html'), file + '.html'].find(isFile);
        const target = found ?? join(root, '404.html');
        if (!isFile(target)) { response.writeHead(404, {'content-type': 'text/plain; charset=utf-8'}); return response.end('Not found'); }
        const headers = Object.assign({}, ...rules.filter(rule => rule.path.test(path)).map(rule => rule.headers), extra);
        const type = types[extname(target)] ?? 'application/octet-stream';
        // Text is sent with gzip, as the published site does, so that the sizes that a page measures are those of a visit.
        const zip = /\bgzip\b/.test(request.headers['accept-encoding'] ?? '') && /^(text\/|application\/json|image\/svg)/.test(type);
        response.writeHead(found ? 200 : 404, {...headers, 'content-type': type, vary: 'accept-encoding', ...(zip ? {'content-encoding': 'gzip'} : {})});
        if (zip) createReadStream(target).pipe(createGzip()).pipe(response);
        else createReadStream(target).pipe(response);
    });
    return new Promise((done, fail) => {
        server.once('error', fail);
        server.listen(port, '127.0.0.1', () => { server.off('error', fail); done(server); });
    });
}

/** The server of the frame page on `port`. `pnpm dev` starts it too (nuxt.config.ts). */
export const serveSandbox = port => staticServer(sandboxRoot, port, {
    // The published page lists no local origin in frame-ancestors (sandbox/public/_headers); the local server adds them.
    'content-security-policy': "frame-ancestors http://localhost:* http://127.0.0.1:*",
});

/**
 * The server of the site on `port` (0: a free port) and the server of the frame page on the next port. Closing the
 * server of the site closes both.
 */
export async function serve(port = 4173) {
    if (!existsSync(join(siteRoot, 'index.html'))) throw new Error(`[map-jr-gl site] ${siteRoot} has no index.html. Run "pnpm generate" first.`);
    for (let attempt = 0; ; attempt++) {
        const site = await staticServer(siteRoot, port);
        const next = site.address().port + 1;
        try {
            const sandbox = await serveSandbox(next);
            site.on('close', () => sandbox.close());
            return site;
        } catch (error) {
            site.close();
            if (port || attempt >= 10 || error.code !== 'EADDRINUSE') throw new Error(`[map-jr-gl site] the frame page needs the port ${next}, the port of the site + 1: ${error.message}. Choose another port.`);
        }
    }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const server = await serve(Number(process.argv[2]) || 4173);
    const port = server.address().port;
    console.log(`http://localhost:${port}/ (the frame page of the map frames: http://127.0.0.1:${port + 1}/)`);
}
