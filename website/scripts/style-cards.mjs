// Makes the images of the style cards of /styles (app/components/StyleDemo.vue) in public/style-images/: each style of
// Map Jr. as a WebP of a view that shows what the style is for. They are files of the repository, so the build needs no
// network. Run it when a style changes its look: `pnpm --dir website style-cards` (it needs `pnpm build` in the root of
// the repository, and the network). Names after the command draw only these styles.
import {createServer} from 'node:http';
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {chromiumOptions} from '../../test/launch.mjs';

const views = {
    'elevation': {center: [7.6586, 45.9763], zoom: 12.4, pitch: 60, bearing: 25},
    'elevation-zero': {center: [-74.0119, 40.7069], zoom: 16.3, pitch: 55, bearing: 30},
    'elevation-radar': {center: [-105.75, 39.75], zoom: 9.6},
    'elevation-satellite': {center: [15, 18], zoom: 1.75},
    'elevation-atlas': {center: [12, 47], zoom: 4},
    'elevation-radar-atlas': {center: [-104, 40], zoom: 4.2},
};
const state = {'elevation-satellite': {overlay: 'none'}};
// The card is half as wide, so the names on the image are small next to the title of the card.
const [width, height] = [640, 400];
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(views);
const dist = new URL('../../dist/', import.meta.url), folder = new URL('../public/style-images/', import.meta.url);
mkdirSync(folder, {recursive: true});

const server = createServer((request, response) => {
    const name = /^\/dist\/([\w./-]+)$/.exec(new URL(request.url, 'http://localhost').pathname)?.[1];
    if (!name || name.includes('..')) return response.writeHead(200, {'content-type': 'text/html'}).end('<!doctype html><body style="margin:0"><div id="map"></div>');
    try { response.writeHead(200, {'content-type': name.endsWith('.css') ? 'text/css' : 'text/javascript'}).end(readFileSync(new URL(name, dist))); } catch { response.writeHead(404).end(); }
}).listen(0);
await new Promise(done => server.on('listening', done));
const browser = await chromium.launch({...chromiumOptions(chromium), args: ['--enable-unsafe-swiftshader']});
await Promise.all(names.map(async name => {
    const page = await browser.newPage({viewport: {width, height}});
    await page.goto(`http://localhost:${server.address().port}/`);
    const webp = await page.evaluate(async ({name, view, globalState, width, height}) => {
        const {createMap} = await import('/dist/map-jr-gl.js');
        const container = document.getElementById('map');
        container.style.cssText = `width:${width}px;height:${height}px`;
        const map = createMap(container, {style: `https://styles.map-jr.org/1/${name}.json`, initialView: view, globalState, controls: [], attribution: false, loadingGrid: false});
        const bytes = new Uint8Array(await (await map.toBlob({type: 'image/webp', quality: 0.8})).arrayBuffer());
        return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''));
    }, {name, view: views[name], globalState: state[name] ?? {}, width, height});
    writeFileSync(new URL(name + '.webp', folder), Buffer.from(webp, 'base64'));
    console.log(`${name}.webp: ${Math.round(webp.length * 0.75 / 1024)} KB`);
}));
await browser.close();
server.close();
