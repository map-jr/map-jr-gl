// Builds a small Nuxt application with the module `@map-jr/map-jr-gl/nuxt` (test/nuxt-fixture/), renders its page on
// the server and loads the map in a browser.   node test/nuxt.mjs   (after pnpm build; needs the network for npm)
// The package is installed from the tarball that `pnpm pack` writes, so that the check reads the files that npm would publish.
// The application is in a folder outside the repository, so that it finds only the packages that it installs: the check of
// a missing package of Takumi needs that (#3392).
// Then it builds the same application with the Nitro preset `cloudflare-module` and runs its server in workerd (Miniflare).
import {execFileSync, spawn, spawnSync} from 'node:child_process';
import {cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {Miniflare} from 'miniflare';
import {launch} from './launch.mjs';

const root = path.resolve(import.meta.dirname, '..'), work = mkdtempSync(path.join(tmpdir(), 'map-jr-gl-nuxt-')), app = path.join(work, 'app');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${detail}`); if (!ok) failed++; };
const isJpeg = (res, body) => res.status === 200 && res.headers.get('content-type') === 'image/jpeg' && body[0] === 0xff && body[1] === 0xd8 && body.length > 1000;
const describe = (res, body) => `${res.status} ${res.headers.get('content-type')} ${body.length} bytes ${res.ok ? '' : body.toString().slice(0, 300)}`;
const run = (cmd, args, cwd) => execFileSync(cmd, args, {cwd, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', timeout: 480000});

run('pnpm', ['pack', '--pack-destination', work], root);
const tarball = path.join(work, readdirSync(work).find(f => f.endsWith('.tgz')));
cpSync(path.join(root, 'test/nuxt-fixture'), app, {recursive: true});
writeFileSync(path.join(app, '.npmrc'), 'fund=false\naudit=false\n');
// vue and @nuxt/kit come with nuxt; they meet the peer dependencies of the package. The route /map.jpg of the fixture needs
// @takumi-rs/core with the preset node-server; @takumi-rs/wasm is installed for the Cloudflare preset below.
run('npm', ['install', '--no-package-lock', 'nuxt@^4', 'vue@^3', '@takumi-rs/core@^2.20.0', tarball], app);
run('npx', ['nuxt', 'build'], app);

const port = 3000 + Math.floor(Math.random() * 2000);
const server = spawn('node', ['.output/server/index.mjs'], {cwd: app, env: {...process.env, PORT: String(port), HOST: '127.0.0.1'}, stdio: 'inherit'});
const origin = `http://127.0.0.1:${port}`;
let browser;
try {
    let html = '';
    for (let i = 0; i < 60 && !html; i++) {
        html = await fetch(origin + '/').then(r => r.ok ? r.text() : '', () => '');
        if (!html) await new Promise(r => setTimeout(r, 500));
    }
    check('server render: the page has the element of the map', html.includes('class="map-jr-vue"'), html.slice(0, 120));
    check('server render: the page does not have the loaded state', html.includes('waiting'));
    {
        const res = await fetch(origin + '/map.jpg'), body = Buffer.from(await res.arrayBuffer());
        check('node-server: the route renders a JPEG with the rasterizer of the module (@takumi-rs/core)', isJpeg(res, body), describe(res, body));
    }

    browser = await launch();
    const visit = async url => {
        const page = await browser.newPage();
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        page.on('console', m => { if (/hydrat|mismatch/i.test(m.text()) && /warn|error/.test(m.type())) errors.push(m.text().split('\n')[0]); });
        await page.goto(origin + url);
        await page.waitForFunction(() => document.getElementById('state')?.textContent === 'loaded', null, {timeout: 60000});
        // The map removes the first view of the server when it has drawn its first frame.
        await page.waitForFunction(() => !document.querySelector('#frame [data-map-jr-ssr]') && document.querySelector('#frame canvas'), null, {timeout: 60000}).catch(() => {});
        const seen = await page.evaluate(() => ({canvas: !!document.querySelector('#frame canvas'), scale: !!document.querySelector('#frame .map-jr-ctrl-scale'), svg: !!document.querySelector('#frame [data-map-jr-ssr]')}));
        await page.close();
        return {seen, errors};
    };
    {
        const {seen, errors} = await visit('/');
        check('browser: the map loads and draws a canvas', seen.canvas, JSON.stringify(seen));
        check('browser: the control of the module (scaleControl) is shown', seen.scale);
        check('browser: no error and no hydration warning', errors.length === 0, errors.join(' | '));
    }
    // The pages with the prop `ssr`: the server writes the SVG of the first view, and the map replaces it.
    for (const [url, name] of [['/ssr', 'MapJr ssr'], ['/ssr-lazy', 'LazyMapJr ssr hydrate-on-visible']]) {
        const text = await fetch(origin + url).then(r => r.text());
        check(`${name}: the server render has the SVG of the first view`, text.includes('data-map-jr-ssr') && text.includes('<svg') && text.includes('waiting'), text.slice(0, 120));
        const {seen, errors} = await visit(url);
        check(`${name}: the map draws a canvas and replaces the SVG`, seen.canvas && !seen.svg, JSON.stringify(seen));
        check(`${name}: the control of the module is shown`, seen.scale);
        check(`${name}: no error and no hydration warning`, errors.length === 0, errors.join(' | '));
    }
} catch (e) {
    check('run', false, e.stack);
} finally {
    await browser?.close();
    server.kill();
}

// The preset cloudflare-module takes @takumi-rs/wasm. Without it, the build stops with the message that names the package.
try {
    const build = () => spawnSync('npx', ['nuxt', 'build'], {cwd: app, env: {...process.env, NITRO_PRESET: 'cloudflare-module'}, encoding: 'utf8', timeout: 480000});
    const missing = build(), out = missing.stdout + missing.stderr;
    check('cloudflare-module without @takumi-rs/wasm: the build fails with the message that names the package',
        missing.status !== 0 && /\[map-jr-gl\] E3392 .*@takumi-rs\/wasm/.test(out), (out.match(/.*E3392.*/) || [out.slice(-300)])[0]);
    run('npm', ['install', '--no-package-lock', '@takumi-rs/wasm@^2.20.0'], app);
    const built = build();
    if (built.status !== 0) throw new Error('nuxt build with cloudflare-module failed:\n' + (built.stdout + built.stderr).slice(-2000));
    // (Every module of the server, because the server imports some of them with a specifier that Miniflare cannot follow.)
    const dir = path.join(app, '.output/server');
    const files = readdirSync(dir, {recursive: true}).filter(f => /\.(mjs|wasm)$/.test(f)).sort((a, b) => (b === 'index.mjs') - (a === 'index.mjs'));
    const mf = new Miniflare({compatibilityDate: '2025-01-01', modulesRoot: dir,
        modules: files.map(f => ({type: f.endsWith('.wasm') ? 'CompiledWasm' : 'ESModule', path: path.join(dir, f), contents: readFileSync(path.join(dir, f))}))});
    try {
        const res = await mf.dispatchFetch('http://localhost/map.jpg'), body = Buffer.from(await res.arrayBuffer());
        check('cloudflare-module: the route renders a JPEG with the rasterizer of the module (@takumi-rs/wasm) in workerd', isJpeg(res, body), describe(res, body));
    } finally { await mf.dispose(); }
} catch (e) {
    check('cloudflare-module', false, e.stack);
}
if (!failed) rmSync(work, {recursive: true, force: true});
else console.log(`The application is in ${app}.`);
console.log(failed ? `${failed} FAIL` : 'all passed');
process.exit(failed ? 1 : 0);
