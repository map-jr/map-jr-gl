// Takes the pictures the README shows, from the harness page of the examples (examples/run.html, built by `pnpm site`).
// Run with the demo server up: pnpm screenshots
// (The server is started by `pnpm demo`; set SITE to use another address of the built pages.)
import {chromiumOptions} from '../test/launch.mjs';
import {createRequire} from 'node:module';
import {copyFileSync, existsSync, mkdirSync} from 'node:fs';

const {chromium} = createRequire(import.meta.url)('playwright');
const site = process.env.SITE ?? 'http://localhost:8080/site/';
const out = new URL('../docs/images/', import.meta.url).pathname;
mkdirSync(out, {recursive: true});

// Each picture is the map of one example, in its main API form. An example with slower data (elevation) gets longer to settle.
const shots = [['basic', 6], ['markers', 7], ['terrain', 14], ['query', 6], ['pmtiles', 8]];
const browser = await chromium.launch({...chromiumOptions(chromium), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const page = await browser.newPage({viewport: {width: 633, height: 700}, deviceScaleFactor: 2});
for (const [id, seconds] of shots) {
    await page.goto(new URL(`examples/run.html?id=${id}&form=core`, site).href);
    await page.waitForFunction(id => window.maps?.[id] || window.exampleError, id, {timeout: 60000});
    const error = await page.evaluate(() => window.exampleError);
    if (error) throw new Error(error);
    await page.waitForTimeout(seconds * 1000);
    // JPEG keeps the repository small: these are photographs of maps, not diagrams.
    await page.locator('.map').screenshot({path: `${out}${id}.jpg`, type: 'jpeg', quality: 82});
    console.log(`docs/images/${id}.jpg`);
}

// The lead picture of the README is the live map with its controls, in the light and the dark scheme, in the view of the style
// previews of the home page (website/scripts/style-previews.mjs: downtown Los Angeles, where road shields show). The page is a
// harness that this script serves at /lead, so that the picture can be taken again and no example is needed for it.
const leadPage = scheme => `<!doctype html><meta charset="utf-8"><style>body{margin:0}#map{width:900px;height:560px}</style><div id="map"></div>
<script type="module">
import {createMap} from '/dist/map-jr-gl.js';
import {navigation, scale} from '/dist/controls.js';
window.map = createMap(document.getElementById('map'), {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-118.25, 34.06], zoom: 11.6},
  colorScheme: '${scheme}', globalState: {'color-scheme': '${scheme}'},
  controls: [navigation(), scale({position: 'bottom-left'})],
});
window.map.once('idle').then(() => { window.ready = true; });
</script>`;
const lead = await browser.newPage({viewport: {width: 900, height: 560}, deviceScaleFactor: 2});
for (const scheme of ['light', 'dark']) {
    await lead.route(new URL('lead', site).origin + '/lead', route => route.fulfill({contentType: 'text/html', body: leadPage(scheme)}));
    await lead.goto(new URL('/lead', site).href);
    await lead.waitForFunction(() => window.ready, null, {timeout: 120000});
    await lead.waitForTimeout(3000);
    await lead.locator('#map').screenshot({path: `${out}lead-${scheme}.jpg`, type: 'jpeg', quality: 82});
    console.log(`docs/images/lead-${scheme}.jpg`);
    await lead.unrouteAll();
}
await browser.close();
// The server-rendered picture is made by `pnpm site`, with no browser at all.
const server = new URL('../site-dist/ssr.jpg', import.meta.url).pathname;
if (existsSync(server)) { copyFileSync(server, out + 'server.jpg'); console.log('docs/images/server.jpg'); }
