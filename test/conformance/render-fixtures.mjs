// The fixtures of MapLibre GL JS's render tests and the HTTP server that serves them, for the runs that draw them:
// render.mjs (the map against the expected images) and render-server.mjs (the server render against the map, #3301).
import {execSync} from 'node:child_process';
import {existsSync, readFileSync, readdirSync, statSync, mkdirSync} from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {ensureCheckout} from './maplibre-checkout.mjs';
import {ensureFixtures} from './mvt-fixtures.mjs';
import {ensureFontsource} from './fontsource.mjs';

export const root = path.resolve(import.meta.dirname, '../..');
let found;
/**
 * Clones the checkout of MapLibre GL JS and downloads the tiles of @mapbox/mvt-fixtures when they are missing, once.
 * Returns `{repo, testsDir, assets, fixtures}`: the checkout, the folder of the tests (one folder with a `style.json`
 * each), the folder of their assets (what `local://` names), and the folder of the tiles of the real-world tests, which
 * MapLibre's harness serves on port 2901 (#665), or null when they could not be fetched. A script calls it after it has
 * checked its options, so that `--help` downloads nothing (#1048).
 */
export function fixtureSet() {
    if (found) return found;
    const repo = ensureCheckout();
    return found = {repo, testsDir: path.join(repo, 'test/integration/render/tests'), assets: path.join(repo, 'test/integration/assets'), fixtures: ensureFixtures()};
}
const maplibreDist = path.join(root, 'node_modules/maplibre-gl/dist');
const fontDir = path.join(root, '.cache/fonts');

/** The ids of all tests (their folders relative to `testsDir`), sorted. */
export function listTests() {
    const {testsDir} = fixtureSet(), tests = [];
    const walk = dir => {
        for (const name of readdirSync(dir).sort()) {
            const p = path.join(dir, name);
            if (!statSync(p).isDirectory()) continue;
            if (existsSync(path.join(p, 'style.json'))) tests.push(path.relative(testsDir, p)); else walk(p);
        }
    };
    walk(testsDir);
    return tests;
}

/**
 * Starts the server of this library's build, the tests' assets (what their styles call local://), the expected
 * images, MapLibre GL JS and the fonts, on a free port. Returns `{server, origin}`.
 */
export function serveFixtures() {
    const {testsDir, assets, fixtures} = fixtureSet();
    const types = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.pbf': 'application/x-protobuf', '.mvt': 'application/x-protobuf', '.geojson': 'application/json', '.html': 'text/html'};
    let origin;
    const server = http.createServer((req, res) => {
        const url = new URL(req.url, 'http://x'), p = decodeURIComponent(url.pathname);
        const file = p.startsWith('/dist/') ? path.join(root, p) : p.startsWith('/maplibre-gl/') ? path.join(maplibreDist, p.slice(13)) : p.startsWith('/fonts/') ? path.join(fontDir, p.slice(7)) : p.startsWith('/tests/') ? path.join(testsDir, p.slice(7)) : p.startsWith('/mvt-fixtures/') && fixtures ? path.join(fixtures, p.slice(14)) : p === '/' ? null : path.join(assets, p);
        if (!file) { res.writeHead(200, {'content-type': 'text/html'}); return res.end('<body style="margin:0;background:#fff"><div id="map"></div>'); }
        // A style or a TileJSON file of the assets names MapLibre's test servers (local://, port 2900, and port 2901 for the
        // tiles of @mapbox/mvt-fixtures): they get this server.
        try { let body = readFileSync(file); if (file.startsWith(assets) && file.endsWith('.json')) body = body.toString().replaceAll('local://', origin + '/').replaceAll('http://localhost:2900', origin).replaceAll('http://localhost:2901', origin + '/mvt-fixtures'); res.writeHead(200, {'content-type': types[path.extname(file)] ?? 'application/octet-stream', 'access-control-allow-origin': '*'}); res.end(body); } catch { res.writeHead(p.includes('/sparse204/') ? 204 : 404, {'access-control-allow-origin': '*'}); res.end(); } // (204 for those tiles, as the test server of MapLibre answers)
    }).listen(0);
    origin = `http://localhost:${server.address().port}`;
    return {server, origin};
}

/**
 * MapLibre's tests draw text from glyph files for Open Sans and Noto Sans. This renderer uses web fonts, so the same
 * typefaces are fetched once and handed to each test's style; otherwise every test with a label would differ by font.
 * Returns the `font-faces` for the names of `text-font` that the tests use, with URLs of the server at `origin`.
 */
export function ensureFonts(origin) {
    const fontFiles = {'open-sans.woff2': 'https://fonts.gstatic.com/s/opensans/v44/memvYaGs126MiZpBA-UvWbX2vVnXBbObj2OVTS-muw.woff2', 'noto-sans.woff2': 'https://fonts.gstatic.com/s/notosans/v42/o-0mIpQlx3QUlC5A4PNB6Ryti20_6n1iPHjcz6L1SoM-jCpoiyD9A-9a6VI.woff2'};
    mkdirSync(fontDir, {recursive: true});
    // The packages of @fontsource that the font-faces tests name with local://fonts/<package>/files/<file> (#2701).
    ensureFontsource();
    for (const [name, url] of Object.entries(fontFiles)) {
        if (existsSync(path.join(fontDir, name))) continue;
        try { execSync(`curl -sfL -o "${path.join(fontDir, name)}" "${url}"`); } catch { console.warn(`Could not fetch ${name}; text will be drawn in a fallback font`); }
    }
    const fontFaces = {};
    if (existsSync(path.join(fontDir, 'open-sans.woff2'))) for (const n of ['Open Sans Semibold', 'Open Sans Bold', 'Open Sans Regular']) fontFaces[n] = `${origin}/fonts/open-sans.woff2`;
    if (existsSync(path.join(fontDir, 'noto-sans.woff2'))) for (const n of ['Noto Sans Regular', 'Noto Sans Latin']) fontFaces[n] = `${origin}/fonts/noto-sans.woff2`;
    return fontFaces;
}
