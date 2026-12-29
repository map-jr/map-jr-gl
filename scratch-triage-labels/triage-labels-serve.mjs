// node triage-labels-serve.mjs <worktree with dist> [port]: serves the page of the cases.
import http from 'node:http'; import {readFile} from 'node:fs/promises'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
export const serve = (W, port = 0) => new Promise(r => { const dirs = {dist: W + '/dist', ml: W + '/node_modules/maplibre-gl/dist'};
  const s = http.createServer(async (q, a) => { const p = q.url.split('?')[0], m = p.match(/^\/(dist|ml)\/([\w.\-]+)$/);
    const file = p === '/page' ? here + '/triage-labels-page.html' : /glyphs.*\/0-255\.pbf$/.test(p) ? W + '/test/fixtures/glyphs/open-sans-semibold-0-255.pbf' : m && path.join(dirs[m[1]], m[2]);
    try { const b = await readFile(file); a.writeHead(200, {'content-type': p === '/page' ? 'text/html' : p.endsWith('.pbf') ? 'application/x-protobuf' : p.endsWith('.css') ? 'text/css' : 'text/javascript'}).end(b); } catch { a.writeHead(404).end(); }
  }).listen(port, () => r({s, origin: 'http://localhost:' + s.address().port})); });
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log((await serve(process.argv[2], +process.argv[3] || 0)).origin + '/page');
