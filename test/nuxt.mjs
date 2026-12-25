// Builds a small Nuxt application with the module `@map-jr/map-jr-gl/nuxt` (test/nuxt-fixture/), renders its page on
// the server and loads the map in a browser.   node test/nuxt.mjs   (after pnpm build; needs the network for npm)
// The package is installed from the tarball that `pnpm pack` writes, so that the check reads the files that npm would publish.
// The application is in a folder outside the repository, so that it finds only the packages that it installs: the check of
// a missing package of Takumi needs that (#3392).
// It builds the application again with the cache of the server render on, and with a store of the cache that fails (#3393),
// and counts the requests of the render at a local server.
// Then it builds the same application with the Nitro preset `cloudflare-module` and runs its server in workerd (Miniflare),
// where the cache must request an expired response again (#5271).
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
const run = (cmd, args, cwd, env = process.env) => execFileSync(cmd, args, {cwd, env, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', timeout: 480000});

// The local server of the style and the tiles of the page /ssr-remote. It counts the requests of each path. The style
// answers after 250 ms, as a style from another host can.
// The style /labels.json has a TileJSON file, glyphs, a sprite and tiles with a label at each corner (#3394).
const counts = {};
const varint = n => { const b = []; while (n > 127) { b.push((n & 127) | 128); n >>>= 7; } b.push(n); return b; };
const field = (n, bytes) => [...varint(n << 3 | 2), ...varint(bytes.length), ...bytes], utf8 = s => [...Buffer.from(s)];
const labelTile = Buffer.from(field(3, [...field(1, utf8('place')), ...[[200, 200], [3900, 200], [200, 3900], [3900, 3900]].flatMap(([x, y]) => field(2, [...field(2, [0, 0]), 24, 1, ...field(4, [9, ...varint(2 * x), ...varint(2 * y)])])),
    ...field(3, utf8('name')), ...field(4, field(1, utf8('Alpha'))), 40, ...varint(4096), 120, 2]));
const fixture = createServer((req, res) => {
    const at = req.url.startsWith('/tiles/') ? '/tiles' : req.url.replace('?left', ''), o = `http://127.0.0.1:${fixture.address().port}`;
    counts[at] = (counts[at] ?? 0) + 1;
    if (at === '/tiles') return req.url.endsWith('?labels') ? res.writeHead(200).end(labelTile) : res.writeHead(204).end();
    if (at === '/labels.json') return res.writeHead(200, {'content-type': 'application/json'}).end(JSON.stringify({version: 8, glyphs: `${o}/fonts/{fontstack}/{range}.pbf`, sprite: `${o}/sprite`,
        sources: {t: {type: 'vector', url: `${o}/tilejson`}},
        layers: [{id: 'names', type: 'symbol', source: 't', 'source-layer': 'place', layout: {'text-field': ['get', 'name'], 'text-font': ['Open Sans Semibold']}}]}));
    if (at === '/tilejson') return res.writeHead(200, {'content-type': 'application/json'}).end(JSON.stringify({tiles: [`${o}/tiles/{z}/{x}/{y}.pbf?labels`], maxzoom: 14}));
    if (at === '/sprite.json') return res.writeHead(200, {'content-type': 'application/json'}).end('{}');
    if (at !== '/style.json') return res.writeHead(404).end();
    setTimeout(() => res.writeHead(200, {'content-type': 'application/json'}).end(JSON.stringify({version: 8,
        sources: {t: {type: 'vector', tiles: [`http://127.0.0.1:${fixture.address().port}/tiles/{z}/{x}/{y}.pbf`], maxzoom: 14}},
        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#2f7fd1'}}, {id: 'land', type: 'fill', source: 't', 'source-layer': 'land'}]})), 250);
});
await new Promise(r => fixture.listen(0, '127.0.0.1', r));
const styleUrl = `http://127.0.0.1:${fixture.address().port}/style.json`;
/** Requests the page /ssr-remote twice, and returns the requests of the style and of the tiles at the local server, and the times. */
const renderTwice = async origin => {
    for (const k in counts) delete counts[k];
    const times = [];
    let svg = true;
    for (let i = 0; i < 2; i++) {
        const t = performance.now(), text = await fetch(`${origin}/ssr-remote?style=${encodeURIComponent(styleUrl)}`).then(r => r.text());
        times.push(Math.round(performance.now() - t));
        svg &&= text.includes('data-map-jr-ssr') && text.includes('<svg');
    }
    return {style: counts['/style.json'] ?? 0, tiles: counts['/tiles'] ?? 0, times, svg};
};
/** Asks the system for a free port. The port is above 32767, where fetch blocks none: it refuses ports such as 4190 with "bad port" (#3442). */
const freePort = () => new Promise((resolve, reject) => {
    const probe = createServer().once('error', reject).listen(0, '127.0.0.1', () => { const {port} = probe.address(); probe.close(() => resolve(port)); });
});
/** Starts the server of the application on a free port. It rejects when the server does not answer with a success status in 30 s or exits first. */
const serve = async (env = {}) => {
    const port = await freePort(), origin = `http://127.0.0.1:${port}`;
    const child = spawn('node', ['.output/server/index.mjs'], {cwd: app, env: {...process.env, ...env, PORT: String(port), HOST: '127.0.0.1'}, stdio: ['ignore', 'pipe', 'pipe']});
    let output = '', exited = null;
    child.stdout.on('data', d => { output += d; });
    child.stderr.on('data', d => { output += d; });
    child.on('exit', (code, signal) => { exited = `code ${code ?? signal}`; });
    const server = {origin, output: () => output, stop: () => child.kill()};
    let last = 'no response';
    for (let i = 0; i < 60 && !exited; i++) {
        const res = await fetch(origin + '/').catch(e => { last = `${e.message}${e.cause ? ` (${e.cause.message ?? e.cause.code})` : ''}`; });
        if (res?.ok) { server.html = await res.text(); return server; }
        if (res) last = `status ${res.status}`;
        await new Promise(r => setTimeout(r, 500));
    }
    server.stop();
    throw new Error(`the server of the application did not answer at ${origin}/ within 30 s (${exited ? `it exited with ${exited}` : last}). Output:\n${output.slice(-1000)}`);
};
/** Requests the page /ssr-tiles once with the style `style`, and returns the preload links of its head, the tiles that the server requested, and the number of tiles that the event `tiles` gave. */
const tileLinks = async (origin, style = styleUrl) => {
    delete counts['/tiles'];
    const html = await fetch(`${origin}/ssr-tiles?style=${encodeURIComponent(style)}`).then(r => r.text());
    const links = [...html.matchAll(/<link[^>]*>/g)].map(m => m[0]).filter(l => /rel="preload"/.test(l));
    return {links, requested: counts['/tiles'] ?? 0, event: Number(/<meta name="map-jr-tiles" content="(\d+)"/.exec(html)?.[1]), svg: html.includes('data-map-jr-ssr')};
};
/** Builds the application with the environment `env`, starts its server and waits until it answers. */
const start = async env => {
    run('npx', ['nuxt', 'build'], app, {...process.env, ...env});
    return serve();
};

run('pnpm', ['pack', '--pack-destination', work], root);
const tarball = path.join(work, readdirSync(work).find(f => f.endsWith('.tgz')));
cpSync(path.join(root, 'test/nuxt-fixture'), app, {recursive: true});
writeFileSync(path.join(app, '.npmrc'), 'fund=false\naudit=false\n');
// vue and @nuxt/kit come with nuxt; they meet the peer dependencies of the package. The route /map.jpg of the fixture needs
// @takumi-rs/core with the preset node-server; @takumi-rs/wasm is installed for the Cloudflare preset below.
// @nuxt/fonts finds the files of "Noto Sans" in public/fonts for the images of the page /image-fonts (#3396).
run('npm', ['install', '--no-package-lock', 'nuxt@^4', 'vue@^3', '@takumi-rs/core@^2.20.0', '@nuxt/fonts@^1.2.2', '@fontsource/noto-sans@^5.0.0', 'typescript@^5', 'vue-tsc@^3', '@types/node', tarball], app);
for (const weight of [400, 700]) cpSync(path.join(app, `node_modules/@fontsource/noto-sans/files/noto-sans-latin-${weight}-normal.woff2`), path.join(app, `public/fonts/noto-sans-${weight}.woff2`));
{
    // The type check reads the route /map.jpg in the project of the application too, through the types of `$fetch` (#5370).
    const checked = spawnSync('npx', ['nuxt', 'typecheck'], {cwd: app, encoding: 'utf8', timeout: 480000}), errors = (checked.stdout + checked.stderr).match(/.*error TS\d+.*/g) ?? [];
    check('nuxt typecheck: the application with a route that imports #map-jr-gl/rasteriser has no type error (#5370)', checked.status === 0 && !errors.length, `status ${checked.status} ${errors.slice(0, 3).join(' | ')}`);
}
{
    // The page /lazy-overlay alone has `LazyMapJr` and a component that imports `MapOverlay` from `@map-jr/map-jr-gl/vue` (#4747).
    const built = spawnSync('npx', ['nuxt', 'build'], {cwd: app, env: {...process.env, FIXTURE_ONLY: 'lazy-overlay'}, encoding: 'utf8', timeout: 480000});
    if (built.status !== 0) throw new Error('nuxt build of /lazy-overlay failed:\n' + (built.stdout + built.stderr).slice(-2000));
    const ineffective = /.*INEFFECTIVE_DYNAMIC_IMPORT.*map-jr-gl.*/.exec(built.stdout + built.stderr)?.[0];
    check('nuxt build of LazyMapJr next to MapOverlay: no INEFFECTIVE_DYNAMIC_IMPORT for a file of the package', !ineffective, ineffective?.slice(0, 300));
}
{
    const built = spawnSync('npx', ['nuxt', 'build'], {cwd: app, encoding: 'utf8', timeout: 480000});
    if (built.status !== 0) throw new Error('nuxt build failed:\n' + (built.stdout + built.stderr).slice(-2000));
    check('nuxt build: no warning about the fonts of mapJr.image.fonts', !/E\d*3396/.test(built.stdout + built.stderr), (built.stdout + built.stderr).match(/.*E\d*3396.*/)?.[0]);
}

// The style and the one vector tile of the page /image (<MapJrImage>, #3395): the server render fetches them from here, not from the internet.
const imageFixture = createServer((req, res) => {
    res.setHeader('access-control-allow-origin', '*'); // (the map of the page, #3445, fetches the style from the page's origin)
    if (req.url === '/style.json') {
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify({version: 8, sources: {t: {type: 'vector', tiles: [`http://127.0.0.1:${imageFixture.address().port}/tiles/{z}/{x}/{y}.pbf`], minzoom: 14, maxzoom: 14,
            attribution: '© <a href="https://example.com/tiles">Fixture tiles</a><script>alert(1)</script>'}},
        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f2efe9'}}, {id: 'water', type: 'fill', source: 't', 'source-layer': 'water', paint: {'fill-color': '#4a90d9'}},
            {id: 'roads', type: 'line', source: 't', 'source-layer': 'transportation', paint: {'line-color': '#c33', 'line-width': 2}, metadata: {'map-jr:first-view': {hidden: true}}}]}));
    } else if (req.url === '/tiles/14/4823/6160.pbf') res.end(readFileSync(path.join(root, 'test/fixtures/14-4823-6160.pbf')));
    else { res.statusCode = 404; res.end(); }
});
await new Promise(r => imageFixture.listen(0, '127.0.0.1', r));
const fixtureEnv = {...process.env, NUXT_PUBLIC_FIXTURE: `http://127.0.0.1:${imageFixture.address().port}`};

// The pages must not bring the server renderer, Takumi or the Nitro plugin of the images to the browser (#3395).
{
    const dir = path.join(app, '.output/public/_nuxt'), found = [];
    for (const f of readdirSync(dir).filter(f => f.endsWith('.js'))) {
        const code = readFileSync(path.join(dir, f), 'utf8');
        for (const mark of ['takumi', 'renderToImage', 'map-jr-image"', 'x-nitro-prerender', 'E3243']) if (code.includes(mark)) found.push(`${f}: ${mark}`);
    }
    check('client build: no file of the browser has the server renderer, Takumi or the image registry', found.length === 0, found.join(', '));
    // The component of <MapJrImage> has no code of the map: that is a chunk that the page loads with import() only when the route does not know a hash (#3445).
    const component = readdirSync(dir).filter(f => f.endsWith('.js')).filter(f => readFileSync(path.join(dir, f), 'utf8').includes('map-jr-image'));
    const mapCode = component.filter(f => /webgl2|createShader/.test(readFileSync(path.join(dir, f), 'utf8')));
    check('client build: the file of <MapJrImage> has no code of the map', component.length > 0 && mapCode.length === 0, `${component.join(', ')} | with map code: ${mapCode.join(', ')}`);
}

let server, origin, browser, fontImages;
try {
    server = await serve(fixtureEnv);
    origin = server.origin;
    const html = server.html;
    check('server render: the page has the element of the map', html.includes('class="map-jr-vue"'), html.slice(0, 120));
    check('server render: the page does not have the loaded state', html.includes('waiting'));
    {
        const res = await fetch(origin + '/map.jpg'), body = Buffer.from(await res.arrayBuffer());
        check('node-server: the route renders a JPEG with the rasterizer of the module (@takumi-rs/core)', isJpeg(res, body), describe(res, body));
    }

    // <MapJrImage>: the page registers its options, and the route renders only a registered hash (#3395).
    const imagePage = await fetch(origin + '/image').then(r => r.text());
    const key = /src="\/_map-jr\/([0-9a-f]{32})\.jpg"/.exec(imagePage)?.[1];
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
    {
        // The render of an image writes nothing to the log of the server, with and without a projection (#5373).
        const text = await fetch(origin + '/image-projection').then(r => r.text()), globe = /src="(\/_map-jr\/[0-9a-f]{32}\.jpg)"/.exec(text)?.[1], res = await fetch(origin + globe), log = server.output().match(/\[map-jr-gl\].*/g) ?? [];
        check('MapJrImage: the server log has no message of the library, with and without a projection (#5373)', res.status === 200 && !log.length, `${res.status} ${log.slice(0, 3).join(' | ')}`);
    }
    for (const url of ['/_map-jr/0123456789abcdef0123456789abcdef.jpg', `/_map-jr/${key}-3x.jpg`, `/_map-jr/${key}.png`, '/_map-jr/x.jpg']) {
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
        const page = await fetch(origin + '/image-fonts').then(r => r.text()), key = /src="\/_map-jr\/([0-9a-f]{32})\.png"/.exec(page)?.[1];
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

    {
        // <MapJrImage> draws the layers that the style hides for the first view, and the prop `first-view` hides them (#4577): the
        // roads of the fixture (#c33) have `map-jr:first-view: {hidden: true}`.
        const page = await fetch(origin + '/image-first-view').then(r => r.text()), keys = [...page.matchAll(/src="\/_map-jr\/([0-9a-f]{32})\.png"/g)].map(m => m[1]);
        const red = [];
        for (const key of keys) {
            const res = await fetch(`${origin}/_map-jr/${key}.png`), png = res.ok ? PNG.sync.read(Buffer.from(await res.arrayBuffer())) : undefined;
            let n = 0;
            for (let i = 0; png && i < png.data.length; i += 4) if (png.data[i] > 150 && png.data[i + 1] < 100 && png.data[i + 2] < 100) n++;
            red.push(png ? n : -1);
        }
        check('MapJrImage first-view: the image draws the roads that the style hides for the first view, and the prop first-view leaves them out',
            keys.length === 2 && keys[0] !== keys[1] && red[0] > 200 && red[1] === 0, JSON.stringify({keys, red}));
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
        const seen = await page.evaluate(() => ({canvas: !!document.querySelector('#frame canvas'), scale: !!document.querySelector('#frame .map-jr-ctrl-scale'), svg: !!document.querySelector('#frame [data-map-jr-ssr]'), pin: !!document.querySelector('#frame #pin')}));
        await page.close();
        return {seen, errors};
    };
    {
        const {seen, errors} = await visit('/');
        check('browser: the map loads and draws a canvas', seen.canvas, JSON.stringify(seen));
        check('browser: the control of the module (scaleControl) is shown', seen.scale);
        check('browser: no error and no hydration warning', errors.length === 0, errors.join(' | '));
    }
    {
        const {seen, errors} = await visit('/lazy-overlay');
        check('LazyMapJr next to MapOverlay: the map draws a canvas and the overlay', seen.canvas && seen.pin, JSON.stringify(seen));
        check('LazyMapJr next to MapOverlay: no error and no hydration warning', errors.length === 0, errors.join(' | '));
    }
    {
        // The view in a query parameter, as the guide "Render on the server" shows it (#5333): the server reads it, a movement writes
        // it, and two reloads keep it, in a box that is larger than the image.
        const page = await browser.newPage({viewport: {width: 1300, height: 900}}), errors = [], seen = [];
        page.on('pageerror', e => errors.push(e.message));
        page.on('console', m => { if (/hydrat|mismatch|map-jr-gl/i.test(m.text()) && /warn|error/.test(m.type())) errors.push(m.text().split('\n')[0]); });
        const ready = async () => { await page.waitForFunction(() => document.querySelector('.map-jr-vue canvas') && !document.querySelector('[data-map-jr-ssr]'), null, {timeout: 60000}); seen.push(await page.locator('#view').textContent()); };
        const served = await fetch(origin + '/share?map=5.00/48.85000/2.35000').then(r => r.text());
        await page.goto(origin + '/share?map=5.00/48.85000/2.35000');
        await ready();
        await page.click('#go');
        const written = await page.waitForFunction(() => new URLSearchParams(location.search).get('map') === '6.25/52.50000/13.40000', null, {timeout: 15000}).then(() => true, () => false);
        for (let i = 0; i < 2; i++) { await page.reload(); await ready(); }
        seen.push(new URL(page.url()).searchParams.get('map'));
        check('MapJr ssr: a view in a query parameter reaches the server, follows a movement and stays the same over two reloads (#5333)',
            served.includes('<p id="view">5/48.85/2.35</p>') && served.includes('data-map-jr-ssr') && written && seen.join() === '5/48.85/2.35,6.25/52.5/13.4,6.25/52.5/13.4,6.25/52.50000/13.40000' && !errors.length, JSON.stringify({written, seen, errors: errors.slice(0, 3)}));
        await page.close();
    }
    {
        // A page that imports `createMap` itself (#5133).
        const links = [...(await fetch(origin + '/create-map').then(r => r.text())).matchAll(/<link[^>]*>/g)].map(m => m[0]);
        check('a page that imports createMap: links for its own chunks, and none for the worker file and its parts', links.some(l => /modulepreload/.test(l)) && !links.some(l => /map-jr-gl-worker/.test(l)), links.join(' ').slice(0, 600));
        const {seen, errors} = await visit('/create-map');
        check('a page that imports createMap: the map draws a canvas, with no error', seen.canvas && errors.length === 0, JSON.stringify(seen) + errors.join(' | '));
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
    {
        // A policy that blocks `style` attributes: the image of 256 px fits a window of 200 px (#5365).
        const page = await browser.newPage({viewport: {width: 200, height: 400}});
        await page.route(origin + '/image', async r => { const res = await r.fetch(); await r.fulfill({response: res, headers: {...res.headers(), 'content-security-policy': "style-src 'self'"}}); });
        await page.goto(origin + '/image');
        const box = await page.locator('figure.map-jr-image img').boundingBox();
        check('MapJrImage browser: the image fits its box under the policy style-src \'self\' (#5365)', !!box && box.width <= 200 && box.width > 150 && Math.abs(box.width - box.height) < 1, JSON.stringify(box));
        await page.close();
    }
    {
        // The page of the server render reaches a server whose storage does not have its image: another instance, or the same server
        // after a restart with the storage in memory (#3458). The page comes from the server of the render, and a second server, whose
        // storage is empty, answers the requests of /_map-jr/. The <img> of hydration fails, and the component draws the map in its place.
        const other = await serve(fixtureEnv), page = await browser.newPage(), errors = [];
        try {
            page.on('pageerror', e => errors.push(e.message));
            page.on('console', m => { if (/hydrat|mismatch|map-jr-gl/i.test(m.text()) && /warn|error/.test(m.type())) errors.push(m.text().split('\n')[0]); });
            await page.route('**/_map-jr/**', async r => r.fulfill({response: await r.fetch({url: other.origin + new URL(r.request().url()).pathname})}));
            await page.goto(origin + '/image');
            const drawn = await page.waitForFunction(() => { const c = document.querySelector('figure.map-jr-image canvas'); return c && c.getBoundingClientRect().width > 0; }, null, {timeout: 60000}).then(() => true, () => false);
            const seen = await page.evaluate(() => {
                const box = document.querySelector('figure.map-jr-image [role="img"]');
                return {img: !!document.querySelector('figure.map-jr-image img'), label: box?.getAttribute('aria-label'), box: box && [Math.round(box.getBoundingClientRect().width), Math.round(box.getBoundingClientRect().height)]};
            });
            check('MapJrImage lost storage: the map replaces the hydrated <img> that the route cannot serve',
                drawn && !seen.img && seen.box?.join('x') === '256x256' && /^Lower Manhattan/.test(seen.label), JSON.stringify(seen));
            check('MapJrImage lost storage: no error and no hydration warning', errors.length === 0, errors.join(' | '));
        } finally {
            await page.close();
            other.stop();
        }
    }
    {
        // A navigation in the application to a page whose image no server render registered (#3445): the route answers 404 for its hash,
        // so the component loads the map on demand and draws it with `interactive: false` in a box of the size of the image.
        const page = await browser.newPage(), errors = [], answers = [], files = [];
        page.on('pageerror', e => errors.push(e.message));
        page.on('console', m => { if (/map-jr-gl/i.test(m.text()) && /warn|error/.test(m.type())) errors.push(m.text().split('\n')[0]); });
        page.on('response', r => { if (r.url().includes('/_map-jr/') && !r.url().endsWith('.json')) answers.push(`${r.status()} ${r.url()}`); if (r.url().endsWith('.js')) files.push(r.url()); });
        await page.goto(origin + '/image-nav');
        await page.waitForFunction(() => document.getElementById('to-client'), null, {timeout: 60000});
        const before = files.length;
        await page.click('#to-client');
        const drawn = await page.waitForFunction(() => { const c = document.querySelector('figure.map-jr-image canvas'); return c && c.getBoundingClientRect().width > 0; }, null, {timeout: 60000}).then(() => true, () => false);
        const seen = await page.evaluate(() => {
            const box = document.querySelector('figure.map-jr-image [role="img"]'), c = document.querySelector('figure.map-jr-image canvas');
            return {path: location.pathname, img: !!document.querySelector('figure.map-jr-image img'), label: box?.getAttribute('aria-label'), box: box && [Math.round(box.getBoundingClientRect().width), Math.round(box.getBoundingClientRect().height)],
                canvas: c && [Math.round(c.getBoundingClientRect().width), Math.round(c.getBoundingClientRect().height)], gesture: !!document.querySelector('figure.map-jr-image .map-jr-ctrl-zoom')};
        });
        check('MapJrImage navigation: the map replaces the image, in a box of the size of the image with the alt text as its label',
            drawn && !seen.img && seen.path === '/image-client' && seen.box?.join('x') === '240x180' && seen.canvas?.join('x') === '240x180' && /^Lower Manhattan, drawn/.test(seen.label), JSON.stringify(seen));
        check('MapJrImage navigation: no request of an image answers 404 (the page requests none)', answers.length === 0, answers.join(' | '));
        check('MapJrImage navigation: the code of the map is loaded on demand, after the navigation', files.length > before, `${before} files before, ${files.length} after`);
        check('MapJrImage navigation: no error', errors.length === 0, errors.join(' | '));
        await page.close();
    }
    // Without the option `cache`, each render requests the style and the tiles again.
    const off = await renderTwice(origin);
    check('cache off: the page /ssr-remote has the SVG of the first view', off.svg);
    check('cache off: each of two renders requests the style', off.style === 2, `${off.style} requests of the style, ${off.tiles} of tiles; render ${off.times.join(' ms, ')} ms`);
    {
        const t = await tileLinks(origin);
        check('preload off: the page has no preload link', t.svg && t.links.length === 0, JSON.stringify(t.links));
        check('preload off: the event `tiles` gives one URL for each tile that the server requested', t.requested > 0 && t.event === t.requested, `${t.event} in the event, ${t.requested} requested`);
    }
} catch (e) {
    check('run', false, e.stack);
} finally {
    await browser?.close();
    server?.stop();
}

// The cache of the server render (#3393). With `cache: true`, the second render takes the style from the LRU that the module
// mounts, and requests the tiles again, because `tiles` is false.
for (const [env, name] of [['on', 'cache on'], ['broken', 'cache with a store that fails']]) {
    let served;
    try {
        served = await start({MAP_JR_CACHE: env});
        const on = await renderTwice(served.origin), detail = `${on.style} requests of the style, ${on.tiles} of tiles; render ${on.times.join(' ms, ')} ms`;
        check(`${name}: the page /ssr-remote has the SVG of the first view`, on.svg, served.output().slice(-500));
        if (env === 'on') {
            check('cache on: the second render makes no request for the style', on.style === 1, detail);
            check('cache on: the second render requests the tiles again (tiles: false)', on.tiles > 0 && on.tiles % 2 === 0, detail);
            const client = path.join(app, '.output/public/_nuxt'), files = readdirSync(client, {recursive: true}).filter(f => f.endsWith('.js'));
            check('cache on: the client bundle has no code of the cache', files.length > 0 && !files.some(f => /mapJrFetch|map-jr-gl:fetch/.test(readFileSync(path.join(client, f), 'latin1'))), `${files.length} files`);
        } else {
            const warnings = served.output().match(/\[map-jr-gl\] E3393 /g) ?? [];
            check('cache with a store that fails: each render requests the style', on.style === 2, detail);
            check('cache with a store that fails: the server warns once', warnings.length === 1, `${warnings.length} warnings: ${served.output().slice(-500)}`);
        }
    } catch (e) {
        check(name, false, e.stack);
    } finally {
        served?.stop();
    }
}

// The preload links of the first view (#3394): one link for each tile that the server render requested, each glyph file and each file of the sprite.
{
    let served;
    try {
        served = await start({MAP_JR_PRELOAD: '1'});
        const t = await tileLinks(served.origin);
        check('preload on: one preload link for each tile of the first view', t.svg && t.requested > 0 && t.links.length === t.requested, `${t.links.length} links, ${t.requested} tiles requested: ${t.links[0]}`);
        check('preload on: each link has as="fetch" and crossorigin and the URL of a tile', t.links.every(l => /as="fetch"/.test(l) && /crossorigin/.test(l) && /href="http:\/\/127\.0\.0\.1:\d+\/tiles\/\d+\/\d+\/\d+\.pbf"/.test(l)), t.links[0]);
        // The style /labels.json: a link for each tile, for the glyph file of the labels and for each file of the sprite, with a media query for its pixel ratio.
        const l = await tileLinks(served.origin, styleUrl.replace('style.json', 'labels.json')), o = styleUrl.replace('/style.json', '');
        const tilesOf = l.links.filter(k => k.includes('/tiles/')), href = k => /href="([^"]*)"/.exec(k)?.[1].replaceAll('&amp;', '&');
        check('preload on: with glyphs and a sprite, one link for each tile', l.svg && l.requested > 0 && tilesOf.length === l.requested, `${tilesOf.length} links, ${l.requested} tiles requested`);
        check('preload on: a link for the glyph file of the labels', l.links.some(k => href(k) === `${o}/fonts/Open%20Sans%20Semibold/0-255.pbf` && /as="fetch"/.test(k) && /crossorigin/.test(k)), l.links.join(' '));
        const sprite = l.links.filter(k => href(k).includes('/sprite')).map(k => `${href(k).slice(o.length)} ${/media="([^"]*)"/.exec(k)?.[1]}`).sort();
        check('preload on: a link for each file of the sprite, with the media query of its pixel ratio', JSON.stringify(sprite) === JSON.stringify(['/sprite.json (max-resolution: 1dppx)', '/sprite.png (max-resolution: 1dppx)', '/sprite@2x.json (min-resolution: 1.01dppx)', '/sprite@2x.png (min-resolution: 1.01dppx)']), sprite.join(', '));
        check('preload on: no link for the style or the TileJSON file', !l.links.some(k => /labels\.json|tilejson/.test(k)), l.links.join(' '));
        const client = path.join(app, '.output/public/_nuxt'), files = readdirSync(client, {recursive: true}).filter(f => f.endsWith('.js'));
        check('preload on: the client bundle has no code of the preload', files.length > 0 && !files.some(f => /map-jr-gl:preload/.test(readFileSync(path.join(client, f), 'latin1'))), `${files.length} files`);
    } catch (e) {
        check('preload on', false, e.stack);
    } finally {
        served?.stop();
    }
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
    const html = readFileSync(path.join(app, '.output/public/image/index.html'), 'utf8'), key = /src="\/_map-jr\/([0-9a-f]{32})\.jpg"/.exec(html)?.[1];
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
imageFixture.close();

// The preset cloudflare-module takes @takumi-rs/wasm. Without it, the build stops with the message that names the package.
try {
    const build = () => spawnSync('npx', ['nuxt', 'build'], {cwd: app, env: {...process.env, NITRO_PRESET: 'cloudflare-module', MAP_JR_CACHE: 'short'}, encoding: 'utf8', timeout: 480000});
    const missing = build(), out = missing.stdout + missing.stderr;
    check('cloudflare-module without @takumi-rs/wasm: the build fails with the message that names the package',
        missing.status !== 0 && /\[map-jr-gl\] E3392 .*@takumi-rs\/wasm/.test(out), (out.match(/.*E3392.*/) || [out.slice(-300)])[0]);
    run('npm', ['install', '--no-package-lock', '@takumi-rs/wasm@^2.20.0'], app);
    const built = build();
    if (built.status !== 0) throw new Error('nuxt build with cloudflare-module failed:\n' + (built.stdout + built.stderr).slice(-2000));
    // (Every module of the server, because the server imports some of them with a specifier that Miniflare cannot follow.)
    const dir = path.join(app, '.output/server');
    const files = readdirSync(dir, {recursive: true}).filter(f => /\.(mjs|wasm)$/.test(f)).sort((a, b) => (b === 'index.mjs') - (a === 'index.mjs'));
    const modules = files.map(f => ({type: f.endsWith('.wasm') ? 'CompiledWasm' : 'ESModule', path: path.join(dir, f), contents: readFileSync(path.join(dir, f))}));
    // (Without the flag handle_cross_request_promise_resolution, which the date turns on, workerd settles a promise of another request in a different way.)
    for (const flags of [[], ['no_handle_cross_request_promise_resolution']]) {
        const name = `cloudflare-module${flags.map(f => ', ' + f).join('')}`;
        let log = '';
        const mf = new Miniflare({compatibilityDate: '2025-01-01', compatibilityFlags: flags, modulesRoot: dir, modules,
            handleRuntimeStdio: (...streams) => { for (const stream of streams) stream.on('data', d => { log += d; }); }});
        try {
            if (!flags.length) {
                const res = await mf.dispatchFetch('http://localhost/map.jpg'), body = Buffer.from(await res.arrayBuffer());
                check('cloudflare-module: the route renders a JPEG with the rasterizer of the module (@takumi-rs/wasm) in workerd', isJpeg(res, body), describe(res, body));
            }
            // The cache in workerd (#5271): a render after `maxAge` (1 s) requests the style again, each time that it expires.
            const get = (page, style) => mf.dispatchFetch(`http://localhost/${page}?style=${encodeURIComponent(style)}`).then(r => r.text());
            const seen = [];
            let svg = true;
            counts['/style.json'] = 0;
            for (let i = 0; i < 3; i++) {
                if (i) await new Promise(r => setTimeout(r, 1300));
                svg &&= (await get('ssr-remote', styleUrl)).includes('data-map-jr-ssr');
                // (The refresh goes on after the response. The next wait starts when its request has arrived and the style, after 250 ms, is stored.)
                for (let t = 0; t < 50 && counts['/style.json'] <= i; t++) await new Promise(r => setTimeout(r, 100));
                await new Promise(r => setTimeout(r, 500));
                seen.push(counts['/style.json']);
            }
            check(`${name}: the style is requested again each time that it expires`, svg && seen.join() === '1,2,3', `requests after each render: ${seen}, svg ${svg}`);
            // A request that ends before the style is there does not block the next render.
            const left = `${styleUrl}?left`, first = await get('cache-left', left), t0 = performance.now(), html = await get('ssr-remote', left);
            check(`${name}: a render finishes after a request that ended during the load of the same style`, first === 'left' && html.includes('data-map-jr-ssr'), `${Math.round(performance.now() - t0)} ms`);
            check(`${name}: no error of the cache in the log`, !log.includes('[cache]'), log.slice(0, 500));
        } finally { await mf.dispose(); }
    }
} catch (e) {
    check('cloudflare-module', false, e.stack);
}
fixture.close();
if (!failed) rmSync(work, {recursive: true, force: true});
else console.log(`The application is in ${app}.`);
console.log(failed ? `${failed} FAIL` : 'all passed');
process.exit(failed ? 1 : 0);
