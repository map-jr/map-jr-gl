// The frame host of the map frames of the docs site (#4459): website/app/utils/sandbox.ts, the frame page of
// website/sandbox/ and its configuration of wrangler, which the jobs "deploy" of .github/workflows/site.yml use.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {forbiddenKeys} from '../../scripts/check-wrangler-config.mjs';
import {serveSandbox} from '../../website/scripts/serve.mjs';
import {sandboxHost, sandboxOrigin} from '../../website/app/utils/sandbox.ts';

const file = (path: string) => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

test('site: the map frames use sandbox.map-jr.org on the site and on a preview, and the next port locally (#4459)', () => {
    assert.equal(sandboxOrigin({hostname: 'map-jr.org', port: '', protocol: 'https:'}), 'https://sandbox.map-jr.org');
    assert.equal(sandboxOrigin({hostname: 'pr-12-map-jr-site.belabor.workers.dev', port: '', protocol: 'https:'}), sandboxHost);
    // Locally the other name of the loopback address, so that the frame does not get the cookies of the site.
    assert.equal(sandboxOrigin({hostname: 'localhost', port: '3000', protocol: 'http:'}), 'http://127.0.0.1:3001');
    assert.equal(sandboxOrigin({hostname: '127.0.0.1', port: '4173', protocol: 'http:'}), 'http://localhost:4174');
});

test('site: the frame page can be shown only by the site and its previews, and allows geolocation (#4459)', () => {
    const headers = file('website/sandbox/public/_headers');
    const policy = /Content-Security-Policy:\s*(.+)/.exec(headers)?.[1] ?? '';
    assert.deepEqual(policy.trim().split(/\s+/), ['frame-ancestors', 'https://map-jr.org', 'https://*.belabor.workers.dev']);
    assert.doesNotMatch(headers, /^\s+Permissions-Policy:/im);
    // The account of the previews is the one that the tools of the agents link to.
    assert.match(file('scripts/agents/play-link.mjs'), /map-jr-site\.belabor\.workers\.dev/);
});

test('site: the local server of the frame page adds the local origins to frame-ancestors, and sends the other headers of _headers (#4466)', async () => {
    const server = await serveSandbox(0);
    try {
        const response = await fetch(`http://127.0.0.1:${(server.address() as {port: number}).port}/`);
        assert.equal(response.headers.get('content-security-policy'), 'frame-ancestors http://localhost:* http://127.0.0.1:*');
        assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
        await response.arrayBuffer();
    } finally { server.close(); }
});

// Runs the script of index.html as a page at `hostname` in a frame, sends it the document message from `origin`, and says whether it went to the blob: URL.
function frameReplaces(hostname: string, origin: string): boolean {
    const script = /<script>([\s\S]*)<\/script>/.exec(file('website/sandbox/public/index.html'))![1];
    let listener: ((event: unknown) => void) | undefined, replaced = false;
    const parent = {postMessage() {}};
    const context: Record<string, unknown> = {
        parent, location: {hostname, replace: () => { replaced = true; }}, Blob: class {}, URL: {createObjectURL: () => 'blob:x'},
        addEventListener: (_: string, fn: (event: unknown) => void) => { listener = fn; }, removeEventListener() {},
    };
    context.window = context;
    vm.runInNewContext(script, context);
    listener!({source: parent, origin, data: {mapFrame: 'document', html: '<p>'}});
    return replaced;
}

test('site: the frame page takes the document only from the site, its previews, and a local parent when it is local itself (#4466)', () => {
    for (const origin of ['https://map-jr.org', 'https://pr-12-map-jr-site.belabor.workers.dev']) assert.equal(frameReplaces('sandbox.map-jr.org', origin), true, origin);
    for (const origin of ['http://localhost:3000', 'http://127.0.0.1:4173', 'https://evil.example', 'https://map-jr.org.evil.example', 'https://x.belabor.workers.dev.evil.example', 'http://map-jr.org', 'null'])
        assert.equal(frameReplaces('sandbox.map-jr.org', origin), false, origin);
    assert.equal(frameReplaces('127.0.0.1', 'http://localhost:3000'), true);
    assert.equal(frameReplaces('localhost', 'http://127.0.0.1:4173'), true);
    assert.equal(frameReplaces('127.0.0.1', 'https://evil.example'), false);
});

test('site: the configuration of map-jr-sandbox names no script and no build, and only sandbox.map-jr.org (#4459)', () => {
    const config = file('website/sandbox/wrangler.jsonc');
    // (site.yml refuses these keys, because the deploy runs no code of the commit.)
    assert.doesNotMatch(config, /"(main|build)"\s*:/);
    assert.match(config, /"name":\s*"map-jr-sandbox"/);
    assert.match(config, /"pattern":\s*"sandbox\.map-jr\.org",\s*"custom_domain":\s*true/);
    assert.match(config, /"workers_dev":\s*false/);
    const workflow = file('.github/workflows/site.yml');
    assert.match(workflow, /node scripts\/check-wrangler-config\.mjs website\/wrangler\.jsonc website\/sandbox\/wrangler\.jsonc/);
    assert.match(workflow, /deploy --config sandbox\/wrangler\.jsonc/);
});

test('site: the check of wrangler.jsonc finds "main" and "build" however the key is written (#4463)', () => {
    assert.deepEqual(forbiddenKeys(file('website/wrangler.jsonc')), []);
    assert.deepEqual(forbiddenKeys(file('website/sandbox/wrangler.jsonc')), []);
    assert.deepEqual(forbiddenKeys('{"main": "x.js"}'), ['main']);
    assert.deepEqual(forbiddenKeys('{"\\u006dain": "x.js"}'), ['main']);
    assert.deepEqual(forbiddenKeys('{"a": {"b\\u0075ild": {"command": "x"}}}'), ['a.build']);
    // Comments, trailing commas and a "//" inside a string do not confuse it.
    assert.deepEqual(forbiddenKeys('{\n// "main": 1\n"u": "http://x", /* "build": 1 */ "env": {"main": 2,},}'), ['env.main']);
});
