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
 * The `unicode-range` of a face of `name` that leaves out the ranges of the glyph files of the fixtures (folders of
 * `assets/glyphs` whose font stack names `name`), or undefined when no glyph file has the name.
 */
function outsideGlyphFiles(name) {
    const dir = path.join(fixtureSet().assets, 'glyphs'), taken = [];
    for (const stack of existsSync(dir) ? readdirSync(dir) : []) {
        if (!stack.split(',').includes(name) || !statSync(path.join(dir, stack)).isDirectory()) continue;
        for (const file of readdirSync(path.join(dir, stack))) { const m = /^(\d+)-(\d+)\.pbf$/.exec(file); if (m) taken.push([+m[1], +m[2]]); }
    }
    if (!taken.length) return undefined;
    const hex = n => n.toString(16).toUpperCase().padStart(4, '0'), out = [];
    let next = 0;
    for (const [a, b] of taken.sort((x, y) => x[0] - y[0])) { if (a > next) out.push(`U+${hex(next)}-${hex(a - 1)}`); next = Math.max(next, b + 1); }
    if (next <= 0x10ffff) out.push(`U+${hex(next)}-10FFFF`);
    return out;
}

/**
 * MapLibre's tests draw text from glyph files for Open Sans and Noto Sans. The same typefaces are fetched once and
 * handed to each test's style as `font-faces`, for the characters that the glyph files of the fixtures do not have.
 * A face of `font-faces` draws the characters of its `unicode-range` before the glyph files (#4139), so each face
 * leaves out the ranges of the glyph files of its name, and the glyph files draw what they cover, as in MapLibre.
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
    // (A face with a range also gets a copy without one under a name that no test uses: "Open Sans Semibold Book" has the
    // family and the weight of "Open Sans Semibold". The labels take no glyph from it, and the browser keeps the whole face
    // for what the canvas draws, as before #4139: a line of Arabic or Khmer is one canvas entry, with its spaces.)
    const face = (n, url) => { const range = outsideGlyphFiles(n); if (range) fontFaces[`${n} Book`] = url; fontFaces[n] = range ? [{url, 'unicode-range': range}] : url; };
    if (existsSync(path.join(fontDir, 'open-sans.woff2'))) for (const n of ['Open Sans Semibold', 'Open Sans Bold', 'Open Sans Regular']) face(n, `${origin}/fonts/open-sans.woff2`);
    if (existsSync(path.join(fontDir, 'noto-sans.woff2'))) for (const n of ['Noto Sans Regular', 'Noto Sans Latin']) face(n, `${origin}/fonts/noto-sans.woff2`);
    return fontFaces;
}

/**
 * The faces of `ensureFonts` for one test of render.mjs. MapLibre GL JS gets no face in this harness. It draws text whose font has no glyph
 * file in the sans-serif font of the system, and so do the expected images. "Open Sans Regular", the first name of the default of
 * `text-font`, has none. So a test that names no font with glyph files gets no face, and this library draws its text in the sans-serif font of
 * the system too, its default `fontFamily` (#5221).
 */
export function facesFor(style, fontFaces) {
    return /Open Sans (Semibold|Bold)|Noto/.test(JSON.stringify(style)) ? fontFaces : {};
}
