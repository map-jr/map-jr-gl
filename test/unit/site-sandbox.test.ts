// The frame host of the map frames of the docs site (#4459): website/app/utils/sandbox.ts, the frame page of
// website/sandbox/ and its configuration of wrangler, which the jobs "deploy" of .github/workflows/site.yml use.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {forbiddenKeys} from '../../scripts/check-wrangler-config.mjs';
import {sandboxHost, sandboxOrigin} from '../../website/app/utils/sandbox.ts';

const file = (path: string) => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

test('site: the map frames use sandbox.map-jr.org on the site and on a preview, and the next port locally (#4459)', () => {
    assert.equal(sandboxOrigin({hostname: 'map-jr.org', port: '', protocol: 'https:'}), 'https://sandbox.map-jr.org');
    assert.equal(sandboxOrigin({hostname: 'pr-12-map-jr-site.belabor.workers.dev', port: '', protocol: 'https:'}), sandboxHost);
    // Locally the other name of the loopback address, so that the frame does not get the cookies of the site.
    assert.equal(sandboxOrigin({hostname: 'localhost', port: '3000', protocol: 'http:'}), 'http://127.0.0.1:3001');
    assert.equal(sandboxOrigin({hostname: '127.0.0.1', port: '4173', protocol: 'http:'}), 'http://localhost:4174');
});

test('site: the frame page can be shown only by the site, its previews and a local server, and allows geolocation (#4459)', () => {
    const headers = file('website/sandbox/public/_headers');
    const policy = /Content-Security-Policy:\s*(.+)/.exec(headers)?.[1] ?? '';
    assert.deepEqual(policy.trim().split(/\s+/), ['frame-ancestors', 'https://map-jr.org', 'https://*.belabor.workers.dev', 'http://localhost:*', 'http://127.0.0.1:*']);
    assert.doesNotMatch(headers, /^\s+Permissions-Policy:/im);
    // The account of the previews is the one that the tools of the agents link to.
    assert.match(file('scripts/agents/play-link.mjs'), /map-jr-site\.belabor\.workers\.dev/);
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
