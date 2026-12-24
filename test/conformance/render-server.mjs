// Compares the server render with the map, fixture by fixture (#3301). Each render-test fixture of MapLibre GL JS that
// is a plain first view is drawn twice in Chromium: once as the SVG of `renderToSVG` (dist/server.js, run in Node with
// its requests served from the fixture's files) and once by the map of the main API (`createMap` of dist/map-jr-gl.js)
// at the same size and camera, until `idle`. The score of a fixture is the percent of pixels whose color differs
// noticeably between the two pictures, by the measure of the status of render.mjs (render-compare.mjs).
//   node test/conformance/render-server.mjs [--filter=<regex>] [--list] [--save=<dir>] [--write [--lower=<id,id>]]
// The run leaves out the fixtures whose features docs/reference/server.md lists under "What the server renderer does
// not draw", and the fixtures that are not a plain first view (render-server-rules.mjs has both lists, and the run
// stops when the first list no longer agrees with the doc).
// The run fails when a score is more than 0.5 points above its line in render-server.json (WORSE: lines), or when a
// fixture that has a score errors. It prints a BETTER: line for a score that is more than 0.5 points below its line.
// --write writes the scores of the run into render-server.json, only on the Chromium that Playwright pins. It keeps the
// lines of the fixtures that the run did not draw when it has --filter; a run without --filter removes them. It does not write a
// score that is worse than its line unless --lower names the fixture; a pull request that writes a worse line waits for
// the owner.
// --list prints the score of each fixture of the run, the worst first. --save=<dir> writes server.png and map.png of each
// fixture.
// An option that the script does not know stops it with this text, and --help prints it.
import {createRequire} from 'node:module';
import {existsSync, readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {inflateSync} from 'node:zlib';
import {chromiumOptions, isPinnedBuild, pinnedRevision} from '../launch.mjs';
import {root, fixtureSet, listTests, serveFixtures, ensureFonts} from './render-fixtures.mjs';
import {ensureScriptFonts} from './script-fonts.mjs';
import {shareDifferent} from './render-compare.mjs';
import {leaveOut, docMismatches, unruled, compareScores, scoreLines} from './render-server-rules.mjs';

const known = /^--(filter|save|lower)=.|^--(list|write)$/;
const unknown = process.argv.slice(2).filter(a => !known.test(a));
if (unknown.length) {
    const usage = readFileSync(import.meta.filename, 'utf8').split('\nimport ')[0].replace(/^\/\/ ?/gm, '');
    if (!process.argv.includes('--help')) console.error(`[render-server] Unknown option ${unknown.join(' ')}. The options are:`);
    console.error(usage);
    process.exit(process.argv.includes('--help') && unknown.length === 1 ? 0 : 2);
}
const arg = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const filter = arg('filter') ? new RegExp(arg('filter')) : null, saveDir = arg('save');
const mismatch = docMismatches(readFileSync(path.join(root, 'docs/reference/server.md'), 'utf8'), unruled);
if (mismatch.missing.length || mismatch.unknown.length) {
    console.error(`[render-server] The rules of render-server-rules.mjs do not agree with "What the server renderer does not draw" of docs/reference/server.md.${mismatch.missing.length ? ` Rules whose row the doc does not have: ${mismatch.missing.join('; ')}.` : ''}${mismatch.unknown.length ? ` Rows that no rule names: ${mismatch.unknown.join('; ')}.` : ''} Change the list notDrawn so that each rule has the text of its row.`);
    process.exit(1);
}

const {testsDir} = fixtureSet();
const {server, origin} = serveFixtures();
const fontFaces = ensureFonts(origin);
const {renderToSVG} = await import(pathToFileURL(path.join(root, 'dist/server.js')).href);
const {PNG} = createRequire(import.meta.url)('pngjs');

const ids = listTests().map(t => t.split(path.sep).join('/'));
const left = {}, drawn = [];
for (const id of ids) {
    const why = leaveOut(JSON.parse(readFileSync(path.join(testsDir, id, 'style.json'), 'utf8')), id);
    if (why) (left[why] ??= []).push(id); else drawn.push(id);
}
const selected = drawn.filter(id => !filter || filter.test(id));

// The page has the two fonts of the run as web fonts, for the text of the SVG; the map gets them as `fonts`.
const fontCss = [...new Set(Object.entries(fontFaces).filter(([name]) => !name.endsWith(' Book')).map(([name, face]) => [name, typeof face === 'string' ? face : face[0].url]).map(([name, url]) => `@font-face{font-family:"${name.replace(/ (Regular|Semibold|Bold|Latin)$/, '')}";src:url(${url});font-weight:100 900}`))].join('');

/**
 * The sfnt (TrueType) file of a WOFF 1 file: each table inflated, in a new table directory (the format of WOFF 1.0,
 * https://www.w3.org/TR/WOFF/).
 */
function woffToSfnt(woff) {
    const n = woff.readUInt16BE(12), tables = [];
    for (let i = 0; i < n; i++) {
        const at = 44 + i * 20, offset = woff.readUInt32BE(at + 4), compLength = woff.readUInt32BE(at + 8), origLength = woff.readUInt32BE(at + 12);
        const raw = woff.subarray(offset, offset + compLength);
        tables.push({tag: woff.subarray(at, at + 4), checksum: woff.readUInt32BE(at + 16), data: compLength < origLength ? inflateSync(raw) : raw});
    }
    const head = Buffer.alloc(12 + 16 * n), power = 2 ** Math.floor(Math.log2(n));
    head.writeUInt32BE(woff.readUInt32BE(4), 0);
    head.writeUInt16BE(n, 4); head.writeUInt16BE(power * 16, 6); head.writeUInt16BE(Math.log2(power), 8); head.writeUInt16BE(n * 16 - power * 16, 10);
    const parts = [head];
    let offset = head.length;
    tables.forEach((t, i) => {
        t.tag.copy(head, 12 + i * 16);
        head.writeUInt32BE(t.checksum, 16 + i * 16); head.writeUInt32BE(offset, 20 + i * 16); head.writeUInt32BE(t.data.length, 24 + i * 16);
        const padded = Buffer.alloc(Math.ceil(t.data.length / 4) * 4);
        t.data.copy(padded);
        parts.push(padded);
        offset += padded.length;
    });
    return Buffer.concat(parts);
}

// The browser sees one system font, the same on every machine (#3301). The text of the SVG, and of the map, falls back
// to the system fonts for a character that the web fonts of the run do not have, and those differ between machines:
// the scores of text moved by up to 5.6 points between this machine and the runner of CI. Chromium on Linux reads the
// system fonts through fontconfig, so the run gives it a configuration of its own (FONTCONFIG_FILE) whose only folder
// has the Latin part of Noto Sans Devanagari, from the @fontsource package of the render tests, and the slices of Noto
// Sans for Arabic, Chinese, Japanese kana and Korean of script-fonts.mjs (#3315), as TrueType (Chromium loads no web
// font when fontconfig has no TrueType or OpenType font). A character outside the web fonts and these fonts is drawn
// as the missing glyph on every machine. On macOS and Windows the variable has
// no effect, and the scores can differ from those of CI.
function fontConfig() {
    const dir = path.join(root, '.cache/render-server-fonts'), fonts = path.join(dir, 'fonts'), file = path.join(dir, 'fonts.conf');
    mkdirSync(fonts, {recursive: true});
    writeFileSync(path.join(fonts, 'noto-sans-devanagari-latin-400.ttf'), woffToSfnt(readFileSync(path.join(root, '.cache/fonts/noto-sans-devanagari/files/noto-sans-devanagari-latin-400-normal.woff'))));
    for (const woff of ensureScriptFonts()) writeFileSync(path.join(fonts, path.basename(woff, '.woff') + '.ttf'), woffToSfnt(readFileSync(woff)));
    writeFileSync(file, `<?xml version="1.0"?>\n<!DOCTYPE fontconfig SYSTEM "fonts.dtd">\n<fontconfig>\n  <dir>${fonts}</dir>\n  <cachedir>${path.join(dir, 'cache')}</cachedir>\n</fontconfig>\n`);
    return file;
}

const {chromium} = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({...chromiumOptions(chromium), env: {...process.env, FONTCONFIG_FILE: fontConfig()}, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const scores = {}, notes = {};
const started = Date.now();
async function worker(queue) {
    // One page for each pixel ratio, as in render.mjs: a fixture with `pixelRatio` is drawn in a page of that ratio, and
    // the server render takes the high-density sprite and tiles there.
    const pages = new Map();
    const pageFor = async ratio => {
        if (pages.has(ratio)) return pages.get(ratio);
        const context = await browser.newContext({viewport: {width: 1024, height: 2048}, deviceScaleFactor: ratio});
        const page = await context.newPage();
        pages.set(ratio, page);
        await page.goto(origin + '/');
        await page.addStyleTag({content: fontCss});
        await page.addScriptTag({type: 'module', content: `import * as m from '/dist/map-jr-gl.js'; window.mapjr = m;`});
        await page.waitForFunction(() => window.mapjr);
        return page;
    };
    for (let id; (id = queue.shift());) {
        const style = JSON.parse(readFileSync(path.join(testsDir, id, 'style.json'), 'utf8').replaceAll('local://', origin + '/')), meta = style.metadata?.test ?? {};
        style['font-faces'] = {...fontFaces, ...style['font-faces']};
        const width = meta.width ?? 512, height = meta.height ?? 512, ratio = meta.pixelRatio ?? 1;
        const view = {center: style.center ?? [0, 0], zoom: style.zoom ?? 0, bearing: style.bearing ?? 0, pitch: style.pitch ?? 0};
        try {
            const page = await pageFor(ratio);
            // As in render.mjs, a map with 3D terrain has 20 s, because it takes longer on a loaded machine.
            const timeout = style.terrain ? 20000 : 8000;
            const {svg} = await renderToSVG({style, ...view, ...meta.maxPitch !== undefined && {maxPitch: meta.maxPitch}, width, height, highDensity: ratio > 1, inlineImages: true, timeout});
            // The SVG in the page, as the first view shows it, after its images and its fonts have loaded.
            await page.evaluate(async ({svg, width, height}) => {
                window.serverMap?.destroy();
                window.serverMap = null;
                const box = Object.assign(document.createElement('div'), {id: 'shot'});
                Object.assign(box.style, {width: width + 'px', height: height + 'px', position: 'relative', overflow: 'hidden', background: '#fff'});
                box.append(document.importNode(new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement, true));
                document.body.replaceChildren(box);
                // (An <image> of the SVG fires load or error after this task, so the listeners come in time.)
                const loads = [...box.querySelectorAll('image')].map(img => new Promise(r => { img.addEventListener('load', r); img.addEventListener('error', r); }));
                await Promise.race([Promise.all(loads), new Promise(r => setTimeout(r, 4000))]);
                await document.fonts.ready;
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
            }, {svg, width, height});
            const serverShot = PNG.sync.read(await page.locator('#shot').screenshot());
            // The map of the main API at the same view, until idle.
            const errors = await page.evaluate(async ({style, view, width, height, fontFaces, maxPitch, timeout}) => {
                const box = Object.assign(document.createElement('div'), {id: 'shot'});
                Object.assign(box.style, {width: width + 'px', height: height + 'px', position: 'relative', background: '#fff'});
                document.body.replaceChildren(box);
                const errors = [];
                const map = window.serverMap = window.mapjr.createMap(box, {style, initialView: view, fonts: fontFaces, renderer: 'main', attribution: false, interactive: false, ...maxPitch !== undefined && {maxPitch}, onError: e => errors.push(String(e?.message ?? e))});
                await Promise.race([map.once('idle'), new Promise((_, reject) => setTimeout(() => reject(new Error(`the map was not idle after ${timeout / 1000} s` + (errors.length ? ': ' + errors[0] : ''))), timeout))]);
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                return errors;
            }, {style, view, width, height, fontFaces, maxPitch: meta.maxPitch, timeout});
            const mapShot = PNG.sync.read(await page.locator('#shot').screenshot());
            if (mapShot.width !== serverShot.width || mapShot.height !== serverShot.height) throw new Error(`the two pictures have different sizes (${serverShot.width}x${serverShot.height} and ${mapShot.width}x${mapShot.height})`);
            scores[id] = Math.round(shareDifferent(serverShot.data, mapShot.data, 0.1285) * 1000) / 10;
            if (errors.length) notes[id] = errors[0].slice(0, 100);
            if (saveDir) {
                mkdirSync(path.join(saveDir, id), {recursive: true});
                writeFileSync(path.join(saveDir, id, 'server.png'), PNG.sync.write(serverShot));
                writeFileSync(path.join(saveDir, id, 'map.png'), PNG.sync.write(mapShot));
            }
        } catch (err) {
            scores[id] = 'error';
            notes[id] = String(err.message).split('\n')[0].slice(0, 120);
        }
    }
    for (const page of pages.values()) await page.context().close();
}
const queue = [...selected];
await Promise.all(Array.from({length: 4}, () => worker(queue)));
await browser.close();
server.close();

const sorted = Object.fromEntries(Object.entries(scores).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
const values = Object.values(sorted).filter(s => s !== 'error').sort((a, b) => a - b), errored = Object.values(sorted).filter(s => s === 'error').length;
const at = q => values.length ? values[Math.min(values.length - 1, Math.floor(q * values.length))] : 0;
console.log(`Server render against the map: ${values.length} fixtures drawn${errored ? `, ${errored} errored` : ''} in ${Math.round((Date.now() - started) / 1000)} s (of ${drawn.length} fixtures that are a first view the server draws; ${ids.length - drawn.length} left out). Percent of pixels that differ: median ${at(0.5)}, 90th percentile ${at(0.9)}, worst ${values.at(-1) ?? 0}.`);
console.log('Left out, by reason: ' + Object.entries(left).map(([why, list]) => `${why} ${list.length}`).join(', '));
if (process.argv.includes('--list')) for (const [id, s] of Object.entries(sorted).sort(([, a], [, b]) => (b === 'error' ? 101 : b) - (a === 'error' ? 101 : a))) console.log(`${String(s === 'error' ? 'error' : s.toFixed(1) + '%').padStart(6)} ${id}${notes[id] ? ` [${notes[id]}]` : ''}`);

const floorFile = path.join(root, 'test/conformance/render-server.json');
const committed = existsSync(floorFile) ? JSON.parse(readFileSync(floorFile, 'utf8')) : {};
const verdict = compareScores(committed, sorted);
for (const line of verdict.lines) (line.startsWith('FAIL') ? console.error : console.log)(line);
for (const id of Object.keys(sorted)) if (sorted[id] === 'error' && !verdict.worse.some(t => t.id === id)) console.log(`ERROR: ${id}: ${notes[id]}`);
if (process.argv.includes('--write')) {
    const pinned = isPinnedBuild(chromiumOptions(chromium).executablePath, pinnedRevision(chromium));
    const w = !pinned ? {error: `[render-server] Not writing render-server.json: this run used ${chromiumOptions(chromium).executablePath}, not the Chromium of Playwright that CI runs. Install it with \`pnpm exec playwright install chromium\` and run again.`}
        : scoreLines(committed, sorted, verdict, (arg('lower') ?? '').split(',').filter(Boolean), !filter);
    if (w.error) console.error(w.error); else writeFileSync(floorFile, w.text);
}
if (verdict.fail) process.exit(1);
