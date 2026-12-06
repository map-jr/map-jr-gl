// Builds a small Nuxt application with the module `@map-jr/map-jr-gl/nuxt` (test/nuxt-fixture/), renders its page on
// the server and loads the map in a browser.   node test/nuxt.mjs   (after pnpm build; needs the network for npm)
// The package is installed from the tarball that `pnpm pack` writes, so that the check reads the files that npm would publish.
// The application is in a folder outside the repository, so that it finds only the packages that it installs: the check of
// a missing package of Takumi needs that (#3392).
// Then it builds the same application with the Nitro preset `cloudflare-module` and runs its server in workerd (Miniflare).
import {execFileSync, spawn, spawnSync} from 'node:child_process';
import {cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {Miniflare} from 'miniflare';
import {PNG} from 'pngjs';
import {launch} from './launch.mjs';

const root = path.resolve(import.meta.dirname, '..'), work = mkdtempSync(path.join(tmpdir(), 'map-jr-gl-nuxt-')), app = path.join(work, 'app');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${detail}`); if (!ok) failed++; };
const isJpeg = (res, body) => res.status === 200 && res.headers.get('content-type') === 'image/jpeg' && body[0] === 0xff && body[1] === 0xd8 && body.length > 1000;
/** The pixels whose red differs by more than 32 between two PNG images of the same size, and the dark pixels of the first. */
const compare = (a, b) => {
    const [pa, pb] = [a, b].map(x => PNG.sync.read(x));
    let differ = 0, dark = 0;
    for (let i = 0; i < pa.data.length; i += 4) { if (Math.abs(pa.data[i] - pb.data[i]) > 32) differ++; if (pa.data[i] < 128) dark++; }
    return {differ, dark, size: pa.width === pb.width && pa.height === pb.height};
};
const describe = (res, body) => `${res.status} ${res.headers.get('content-type')} ${body.length} bytes ${res.ok ? '' : body.toString().slice(0, 300)}`;
const run = (cmd, args, cwd) => execFileSync(cmd, args, {cwd, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', timeout: 480000});

run('pnpm', ['pack', '--pack-destination', work], root);
const tarball = path.join(work, readdirSync(work).find(f => f.endsWith('.tgz')));
cpSync(path.join(root, 'test/nuxt-fixture'), app, {recursive: true});
writeFileSync(path.join(app, '.npmrc'), 'fund=false\naudit=false\n');
// vue and @nuxt/kit come with nuxt; they meet the peer dependencies of the package. The route /map.jpg of the fixture needs
// @takumi-rs/core with the preset node-server; @takumi-rs/wasm is installed for the Cloudflare preset below.
// @nuxt/fonts finds the files of "Noto Sans" in public/fonts for the images of the page /image-fonts (#3396).
run('npm', ['install', '--no-package-lock', 'nuxt@^4', 'vue@^3', '@takumi-rs/core@^2.20.0', '@nuxt/fonts@^1.2.2', '@fontsource/noto-sans@^5.0.0', tarball], app);
for (const weight of [400, 700]) cpSync(path.join(app, `node_modules/@fontsource/noto-sans/files/noto-sans-latin-${weight}-normal.woff2`), path.join(app, `public/fonts/noto-sans-${weight}.woff2`));
{
    const built = spawnSync('npx', ['nuxt', 'build'], {cwd: app, encoding: 'utf8', timeout: 480000});
    if (built.status !== 0) throw new Error('nuxt build failed:\n' + (built.stdout + built.stderr).slice(-2000));
    check('nuxt build: no warning about the fonts of mapJr.image.fonts', !/E\d*3396/.test(built.stdout + built.stderr), (built.stdout + built.stderr).match(/.*E\d*3396.*/)?.[0]);
}

// The style and the one vector tile of the page /image (<MapJrImage>, #3395): the server render fetches them from here, not from the internet.
const fixture = createServer((req, res) => {
    if (req.url === '/style.json') {
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify({version: 8, sources: {t: {type: 'vector', tiles: [`http://127.0.0.1:${fixture.address().port}/tiles/{z}/{x}/{y}.pbf`], minzoom: 14, maxzoom: 14,
            attribution: '© <a href="https://example.com/tiles">Fixture tiles</a><script>alert(1)</script>'}},
        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f2efe9'}}, {id: 'water', type: 'fill', source: 't', 'source-layer': 'water', paint: {'fill-color': '#4a90d9'}},
            {id: 'roads', type: 'line', source: 't', 'source-layer': 'transportation', paint: {'line-color': '#c33', 'line-width': 2}}]}));
    } else if (req.url === '/tiles/14/4823/6160.pbf') res.end(readFileSync(path.join(root, 'test/fixtures/14-4823-6160.pbf')));
    else { res.statusCode = 404; res.end(); }
});
await new Promise(r => fixture.listen(0, '127.0.0.1', r));
const fixtureEnv = {...process.env, NUXT_PUBLIC_FIXTURE: `http://127.0.0.1:${fixture.address().port}`};

// The pages must not bring the server renderer, Takumi or the Nitro plugin of the images to the browser (#3395).
{
    const dir = path.join(app, '.output/public/_nuxt'), found = [];
    for (const f of readdirSync(dir).filter(f => f.endsWith('.js'))) {
        const code = readFileSync(path.join(dir, f), 'utf8');
        for (const mark of ['takumi', 'renderToImage', 'map-jr-image"', 'x-nitro-prerender', 'E3243']) if (code.includes(mark)) found.push(`${f}: ${mark}`);
    }
    check('client build: no file of the browser has the server renderer, Takumi or the image registry', found.length === 0, found.join(', '));
}

const port = 3000 + Math.floor(Math.random() * 2000);
const server = spawn('node', ['.output/server/index.mjs'], {cwd: app, env: {...fixtureEnv, PORT: String(port), HOST: '127.0.0.1'}, stdio: 'inherit'});
const origin = `http://127.0.0.1:${port}`;
let browser, fontImages;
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

    // <MapJrImage>: the page registers its options, and the route renders only a registered hash (#3395).
    const imagePage = await fetch(origin + '/image').then(r => r.text());
    const key = /src="\/_map-jr\/([0-9a-f]{16})\.jpg"/.exec(imagePage)?.[1];
    check('MapJrImage: the page has an <img> with srcset 1x and 2x of the route',
        !!key && imagePage.includes(`srcset="/_map-jr/${key}.jpg 1x, /_map-jr/${key}-2x.jpg 2x"`) && imagePage.includes('alt="Lower Manhattan'), imagePage.match(/<figure[\s\S]*?<\/figure>/)?.[0] ?? imagePage.slice(0, 300));
    check('MapJrImage: the attribution of the source is HTML under the image, without its script',
        /<figcaption[^>]*>© <a href="https:\/\/example.com\/tiles">Fixture tiles<\/a>/.test(imagePage) && !imagePage.includes('<script>alert'), imagePage.match(/<figcaption[\s\S]*?<\/figcaption>/)?.[0]);
    for (const suffix of ['.jpg', '-2x.jpg']) {
        const t0 = performance.now(), res = await fetch(`${origin}/_map-jr/${key}${suffix}`), body = Buffer.from(await res.arrayBuffer());
        check(`MapJrImage: the route gives a JPEG for the registered hash (${suffix}, ${Math.round(performance.now() - t0)} ms)`, isJpeg(res, body), describe(res, body));
    }
    {
        // The images stay in the storage: a second request gives the same bytes.
        const first = await fetch(`${origin}/_map-jr/${key}.jpg`).then(r => r.arrayBuffer()), second = await fetch(`${origin}/_map-jr/${key}.jpg`).then(r => r.arrayBuffer());
        check('MapJrImage: a second request gives the image of the storage', Buffer.from(first).equals(Buffer.from(second)));
    }
    for (const url of ['/_map-jr/0123456789abcdef.jpg', `/_map-jr/${key}-3x.jpg`, `/_map-jr/${key}.png`, '/_map-jr/x.jpg']) {
        const res = await fetch(origin + url);
        check(`MapJrImage: the route answers 404 for ${url.replace(key, '<hash>')}`, res.status === 404, String(res.status));
    }
    {
        const res = await fetch(`${origin}/_map-jr/${key}.json`), json = await res.json().catch(() => undefined);
        check('MapJrImage: the route gives the attribution as JSON for a page that the browser renders', /Fixture tiles/.test(json?.attribution?.[0]), JSON.stringify(json));
    }
    {
        // The fonts of mapJr.image.fonts (#3396): the image of the route has the label in Noto Sans Bold. This process renders the same
        // image with the package and the Takumi of the application, once without fonts, as the route does without the option, and once
        // with the files of public/fonts. (Takumi draws a family that is not registered in a registered font, so one server cannot show both.)
        const page = await fetch(origin + '/image-fonts').then(r => r.text()), key = /src="\/_map-jr\/([0-9a-f]{16})\.png"/.exec(page)?.[1];
        const res = await fetch(`${origin}/_map-jr/${key}.png`), served = Buffer.from(await res.arrayBuffer());
        const {Renderer} = await import(path.join(app, 'node_modules/@takumi-rs/core/dist/export.mjs'));
        const {renderToImage} = await import(path.join(app, 'node_modules/@map-jr/map-jr-gl/dist/server.js'));
        // (The style of test/nuxt-fixture/app/pages/image-fonts.vue.)
        const style = {version: 8, sources: {label: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                {id: 'label', type: 'symbol', source: 'label', layout: {'text-field': 'Hamburgefonstiv', 'text-font': ['Noto Sans Bold'], 'text-size': 32}, paint: {'text-color': '#000'}}]};
        const draw = async rasteriser => Buffer.from((await renderToImage({style, center: [0, 0], zoom: 2, width: 400, height: 120, format: 'png', rasteriser})).image);
        const withFont = new Renderer();
        for (const weight of [400, 700]) await withFont.registerFont({name: 'Noto Sans', weight, data: readFileSync(path.join(app, `public/fonts/noto-sans-${weight}.woff2`))});
        const without = compare(served, await draw(new Renderer())), same = compare(served, await draw(withFont));
        check('MapJrImage fonts: the label of the route is in the font of mapJr.image.fonts, not in the fallback font of Takumi',
            res.ok && without.size && without.dark > 500 && without.differ > without.dark / 4 && same.differ < same.dark / 100, JSON.stringify({key, without, same}));
        fontImages = {key, served};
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
    {
        // The image in the browser: hydration keeps the <img> and the attribution of the server, and the image loads from the route.
        const page = await browser.newPage(), errors = [];
        page.on('pageerror', e => errors.push(e.message));
        page.on('console', m => { if (/hydrat|mismatch|map-jr-gl/i.test(m.text()) && /warn|error/.test(m.type())) errors.push(m.text().split('\n')[0]); });
        await page.goto(origin + '/image');
        const loaded = await page.waitForFunction(() => { const img = document.querySelector('figure.map-jr-image img'); return img?.complete && img.naturalWidth > 0 && img.currentSrc; }, null, {timeout: 60000}).then(h => h.jsonValue(), () => '');
        const caption = await page.evaluate(() => document.querySelector('figure.map-jr-image figcaption')?.textContent);
        check('MapJrImage browser: the image loads from the route, and the attribution stays without the script tag', !!loaded && caption === '© Fixture tilesalert(1)', `${loaded} | ${caption}`);
        check('MapJrImage browser: no error and no hydration warning', errors.length === 0, errors.join(' | '));
        await page.close();
    }
} catch (e) {
    check('run', false, e.stack);
} finally {
    await browser?.close();
    server.kill();
}

// `nuxt generate` prerenders the page /image, and the page adds its images to the routes of the prerender (#3395).
try {
    // (Not spawnSync: the server of the fixture in this process answers the requests of the prerender.)
    const out = await new Promise(resolve => {
        const child = spawn('npx', ['nuxt', 'generate'], {cwd: app, env: {...fixtureEnv, FIXTURE_GENERATE: '1'}, timeout: 480000});
        let text = '';
        child.stdout.on('data', d => { text += d; });
        child.stderr.on('data', d => { text += d; });
        child.on('close', status => resolve({status, stdout: text, stderr: ''}));
    });
    if (out.status !== 0) throw new Error('nuxt generate failed:\n' + (out.stdout + out.stderr).slice(-2000));
    const html = readFileSync(path.join(app, '.output/public/image/index.html'), 'utf8'), key = /src="\/_map-jr\/([0-9a-f]{16})\.jpg"/.exec(html)?.[1];
    const files = key ? [`${key}.jpg`, `${key}-2x.jpg`].map(f => path.join(app, '.output/public/_map-jr', f)) : [];
    const jpeg = f => existsSync(f) && readFileSync(f)[0] === 0xff && readFileSync(f).length > 1000;
    check('nuxt generate: the image files of the page are written, and the page has the attribution', !!key && files.every(jpeg) && html.includes('Fixture tiles'), `${key} ${existsSync(path.join(app, '.output/public/_map-jr')) ? readdirSync(path.join(app, '.output/public/_map-jr')).join(' ') : 'no _map-jr'}`);
    // The prerendered image has the label in the font of mapJr.image.fonts, as the image of the server (#3396).
    const fontFile = fontImages?.key && path.join(app, `.output/public/_map-jr/${fontImages.key}.png`);
    const same = fontFile && existsSync(fontFile) && compare(readFileSync(fontFile), fontImages.served);
    check('nuxt generate: the prerendered image draws the label in the font of mapJr.image.fonts, as the server does', !!same && same.size && same.differ === 0, JSON.stringify(same));
} catch (e) {
    check('nuxt generate', false, e.stack);
}
fixture.close();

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
