// Prints the bytes (gzip) of each built file. Fails when the download of a map is more than 48% of what MapLibre GL JS
// downloads, or when another built file is larger than its ceiling. Run after `pnpm build`.
// The size of the library is one of its main advantages.
import {gzipSync} from 'node:zlib';
import {readFileSync, readdirSync} from 'node:fs';

/** A file and all the files that it imports when it loads (not the ones that it imports on demand). */
function withStaticImports(file, seen = new Set()) {
    if (seen.has(file)) return seen;
    seen.add(file);
    const code = readFileSync('dist/' + file, 'utf8');
    for (const m of code.matchAll(/(?:import|export)\s*(?:[^'"()]*?from\s*)?["']\.\/([^"']+)["']/g)) withStaticImports(m[1], seen);
    return seen;
}
const gz = files => [...files].reduce((sum, f) => sum + gzipSync(readFileSync('dist/' + f)).length, 0) / 1024;
const page = withStaticImports('map-jr-gl.js'), compat = withStaticImports('map-jr-gl-maplibre-compat.js'), engines = readdirSync('dist').filter(f => f.startsWith('map-jr-gl-engine-entry') && f.endsWith('.js')).map(f => withStaticImports(f));
// (The development build can have an engine file of its own, which imports the files of that build. The budget is for
// the engine of the production build: the one that shares the most files with the production page. Both engines can
// share a small chunk with the page (the runtime of the bundler), so "shares a file" alone can pick the wrong one.)
const shared = files => [...files].filter(f => compat.has(f)).length;
const engine = engines.reduce((a, b) => shared(b) > shared(a) ? b : a);
for (const f of compat) engine.delete(f); // the page has these already when it loads the engine

// The limit of the download: what a page with a map downloads, the page script up front and the worker file together,
// is at most 48% of what MapLibre GL JS downloads (its page script, its worker and its CSS), and the check fails above
// it (#2595). The limit only catches an accident, such as a dependency in the bundle. Both numbers are computed from the
// MapLibre GL JS that is installed. The owner dropped the target of a third of MapLibre GL JS on 2026-12-11 in #2255.
// The owner raised the limit from 40% to 42% on 2026-12-16 in #4757, when the download on Node 24 was 7 bytes over the old limit,
// and to 46% on 2026-12-24 in #5189: MapLibre GL JS 6.23.0 is about 9% smaller, and 46% of it is about what 42% of 6.21.0 was (192.1 and 191.5 KB).
// The owner raised it to 48% (200.4 KB) on 2026-12-25 for the fixes of that day; the savings pass (#2861) comes before 1.0.
// Every pull request still says what it adds and keeps that small (CLAUDE.md, "Size").
// A fast time to idle comes before the size of the files that load up front, so do not move code that a usual map
// needs to a file that loads on demand only to save bytes.
const ml = 'node_modules/maplibre-gl/dist/';
let maplibre;
try { maplibre = ['maplibre-gl.mjs', 'maplibre-gl-shared.mjs', 'maplibre-gl-worker.mjs', 'maplibre-gl.css'].reduce((sum, f) => sum + gzipSync(readFileSync(ml + f)).length, 0) / 1024; }
catch { console.error(`The size check needs the files of MapLibre GL JS in ${ml}. Run \`pnpm install\`.`); process.exit(1); }
// A chunk of the bundler has a hash of eight characters at the end of its name. The files that load with an entry file are
// counted in the row of that entry, and the others are chunks that load on demand.
const isChunk = f => /^map-jr-gl-(?!worker-).*-[\w-]{8}\.js$/.test(f);
const distJs = readdirSync('dist').filter(f => f.endsWith('.js'));
const loadedWithEntries = new Set();
for (const f of distJs) if (!isChunk(f) || f.startsWith('map-jr-gl-engine-entry')) withStaticImports(f, loadedWithEntries);
const KNOWN_CHUNKS = new Set(['animate', 'clusters', 'color-scheme-control', 'compat-style-images', 'cooperative-gestures', 'crs', 'crs-page', 'custom-layers', 'debug-draw', 'dem', 'embed-images', 'engine-change', 'engine-query', 'flat-of', 'geolocate-track', 'globe', 'hash', 'host-more', 'layers-more', 'mlt', 'pmtiles', 'pmtiles-info', 'pmtiles-shared', 'projection-handler', 'query-raised', 'reproject', 'roof-shapes', 'shot', 'round-corners', 'sky', 'space', 'style-images', 'styles-control', 'subdivide', 'vertical', 'video', 'vue-host', 'webp', 'within']);
const chunkName = f => f.slice('map-jr-gl-'.length, -'-XXXXXXXX.js'.length);
const hasOwnLine = f => /^map-jr-gl-(geojson|query|sync-query)-/.test(f);
const onDemandChunks = distJs.filter(f => isChunk(f) && !loadedWithEntries.has(f) && !hasOwnLine(f));
const unknownChunks = onDemandChunks.filter(f => !KNOWN_CHUNKS.has(chunkName(f)));
const worker = gz(['map-jr-gl-worker.js']), line = maplibre * 0.48;
// The limit of the compat download is the limit of the main entry plus 9.5 KB (the owner, 2026-12-10, #4130), the
// compat-only page script as #3171 measured it (9,500 bytes gzip, rounded up to the next 0.5 KB). #3171 found no part
// of it that can load on demand without breaking a synchronous API of MapLibre GL JS. 11 KB: the owner's decision of
// 2026-12-15 in #4656, when the compat page script was about 10.2 KB larger than the main one and its download 100 bytes
// under the limit. 13 KB: the owner's decision of 2026-12-26 in #2861, when the compat download was 1 byte over the limit.
// 14 KB: the owner's decision of 2026-12-31 in #2861, because the last step of the build moves the size by up to about 560 bytes.
const COMPAT_ALLOWANCE = 14, compatLine = line + COMPAT_ALLOWANCE;
const row = (name, kb) => console.log(`info  ${name}: ${Math.round(kb * 1024)} bytes gzip, ${kb.toFixed(1)} KB`);
row('page script, up front (' + [...page].length + ' files)', gz(page));
row('page script of maplibre-compat, up front (' + [...compat].length + ' files)', gz(compat));
row('map-jr-gl-worker.js', worker);
const sizes = [
    // What a page downloads before the map can draw, for each entry.
    ['download of a map: page script and worker', gz(page) + worker, line],
    ['download of a map with maplibre-compat: page script and worker', gz(compat) + worker, compatLine],
    // The files below are not part of that download. Their ceilings are wide and only catch an accident (a dependency
    // in the bundle, a table that is not on demand).
    // Only when the engine runs on the main thread (no worker is possible).
    // (104 KB: the owner's decision of 2026-12-04, #1007. 106 KB: the owner's decision of 2026-12-07 in #3290.
    // 108 KB: the owner's decision of 2026-12-08 in #3814, for the roof shapes. 110 KB: the owner's decision of
    // 2026-12-09 in #3945, for the grid of `loadingGrid`. 112 KB: the owner's decision of 2026-12-10 in #3963, for the
    // images of formatted text on line labels. 114 KB: 2026-12-11, #4287. 116 KB: the owner's decision of 2026-12-12 in #2255,
    // for the animations of #4172, which were 50 bytes over 114 KB. 118 KB: the owner's decision of 2026-12-12 in #4424,
    // for the methods of the camera that only the engine calls, which moved here from the page script: 1,659 bytes more
    // for this file, and 1,265 bytes less for the page script of each entry. 120 KB: the owner's decision of 2026-12-14 in
    // #4114, for `preload` of every move, which was 336 bytes over 118 KB with the pull requests queued before it. 124 KB:
    // the owner's decision of 2026-12-15 in #4656, when the placement fixes of that day (#4627, #4636, #4644, #4652) left
    // 18 bytes. 126 KB: the owner's decision of 2026-12-26 in #2861, when 57 bytes were left.)
    ['engine on the main thread, on demand', gz(engine), 126],
    // The control functions (`@map-jr/map-jr-gl/controls`). They load the control classes, and with them the map,
    // only when the map adds a control, so a page can import them before it makes the map (#160).
    ['controls.js, up front (' + [...withStaticImports('controls.js')].length + ' files)', gz(withStaticImports('controls.js')), 4],
    // The adapter for Vue (`@map-jr/map-jr-gl/vue`). `MapJr` loads the map when it is mounted, so a component that
    // imports only `MapOverlay`, `MapImage` or `useMapInstance` does not load the map (#159).
    ['vue.js, up front (' + [...withStaticImports('vue.js')].length + ' files)', gz(withStaticImports('vue.js')), 8],
    // The adapter for React (`@map-jr/map-jr-gl/react`), without the page script that it imports, which is counted above (#1266).
    ['react.js, without the page script', gz(['react.js']), 8],
    // The web component (`@map-jr/map-jr-gl/element`), without the page script that it imports, which is counted above (#826).
    ['element.js, without the page script', gz(['element.js']), 5], // (5.0 KB for the markers and the popups: the owner, 2026-12-25)
    // The parts of the worker that a worker loads when the style needs one (src/engine/parts.ts, #79). They are not in the
    // download of a usual map. The part `mlt` is the decoder of MapLibre Tiles of the MLT project (`@maplibre/mlt`, 18 KB),
    // which only a map with a source with `encoding: 'mlt'` loads (#1436).
    ...readdirSync('dist').filter(f => /^map-jr-gl-worker-\w+\.js$/.test(f)).map(f => [`${f}, on demand`, gz([f]), f === 'map-jr-gl-worker-mlt.js' ? 20 : f === 'map-jr-gl-worker-query.js' ? 15 : 12]), // (15 KB for the queries: the owner's decision of 2026-12-31 in #5989. It was 14 KB since #5800 and 13 KB since #5383.)
    // The standalone files (everything in one file, for a page without a bundler or an import map), the module for Nuxt,
    // the adapter for Svelte and the on-demand chunks that are not parts of the worker. Their ceilings are about 15%
    // above their size on 2026-12-03 (#693, the owner's decision), and they only catch an accident. The owner raised the
    // ceiling of map-jr-gl-standalone.js to 450 KB for space around the globe (#4108, 2026-12-10), and the
    // ceiling of map-jr-gl-maplibre-compat-standalone.js to 435 KB for the same part (#4108, 2026-12-11). The owner raised
    // the ceiling of map-jr-gl-standalone.js by 10 KB to 460 KB (2026-12-11, #2255), when 51 bytes were left.
    // Both standalone files have a ceiling of 650 KB since the owner's decision of 2026-12-30 in #2255 (600 KB since 2026-12-11): the
    // owner does not watch their size, so the ceiling only catches an accident, such as a part that is bundled twice.
    ['map-jr-gl-standalone.js', gz(['map-jr-gl-standalone.js']), 650],
    ['map-jr-gl-maplibre-compat-standalone.js', gz(['map-jr-gl-maplibre-compat-standalone.js']), 650],
    // The module for Nuxt and the files that it adds to an application (`nuxt-*.js`: the Nitro plugin of the cache, the
    // image route, `<MapJrImage>`). They run in Nuxt at build time or on the server, or load only on a page with an image.
    // Their ceilings are 8 KB each since the owner's decision of 2026-12-06 in #506, for the work that #506 lists.
    ['nuxt.js', gz(['nuxt.js']), 8],
    ...readdirSync('dist').filter(f => /^nuxt-[\w-]+\.js$/.test(f)).map(f => [f, gz([f]), 8]),
    ['svelte.js', gz(['svelte.js']), 1],
    // (7 KB for the query chunk: the owner's decision of 2026-12-30 in #5800. It was 6 KB since #5319.)
    // (5.5 KB for the GeoJSON chunk: the owner's decision of 2026-12-27 in #5616. The dashes of #5650 put it 30 bytes over 5 KB.)
    ...readdirSync('dist').filter(f => /^map-jr-gl-(geojson|query)-[\w-]+\.js$/.test(f)).map(f => [`${f}, on demand`, gz([f]), f.startsWith('map-jr-gl-query-') ? 7 : 5.5]),
    ...readdirSync('dist').filter(f => /^map-jr-gl-sync-query-[\w-]+\.js$/.test(f)).map(f => [`${f}, on demand`, gz([f]), 1.5]),
    // The other chunks of the page and of the engine on the main thread that load on demand (#4299). The ceiling is 12 KB
    // for each, the same as for a part of the worker (the owner's decision of 2026-12-12 in #4299), and 20 KB for the
    // decoder of MapLibre Tiles, as for its part of the worker. A chunk that is not in KNOWN_CHUNKS fails the check, so that
    // a new chunk gets a line. A chunk that an entry file imports when it loads is part of that entry and is not listed.
    ...onDemandChunks.map(f => [`${f}, on demand`, gz([f]), /^map-jr-gl-mlt-/.test(f) ? 20 : 12]),
    // The server renderer (`@map-jr/map-jr-gl/server`), with the files that it imports when it loads. It contains every
    // part that it uses, the decoder of MapLibre Tiles included (#1436). The ceiling is 100 KB since the owner's decision
    // of 2026-12-02 in #1047, which placed labels whose box reaches into the view from outside it.
    // It is 120 KB since the owner's decision of 2026-12-05 in #3187, for the gaps of the server render that #3187 lists,
    // 3D terrain (#3212) and the globe (#3216) included. It is 128 KB since the owner's decision of 2026-12-06 in #3210, which
    // draws hillshade layers as images that the server shades. It is 132 KB since the owner's decision of 2026-12-07 in
    // #2255 (the night's coordination), for the fixes of the server render that went over 128 KB (#3568).
    // It is 140 KB since the owner's decision of 2026-12-07 in #2255 (the row Mac day), for the width table of system-ui (#3687),
    // the step in pixels (#3668), the joined lines (#3660), the raster cells of tilted views (#3677, #3683), the advances of
    // the glyph files (#3689) and textLength in the first view (#3688), which together need about 2 KB.
    // It is 144 KB since the owner's decision of 2026-12-10 in #4022, for the weight of local glyphs (#4026) and the labels
    // of one glyph along a line (#4029), which together went 147 bytes over 140 KB.
    // It is 200 KB since the owner's decision of 2026-12-11 in #2255 (15:05 UTC): the size of the server file matters
    // less than the size of the files that a page downloads, so the ceiling is well above the need and only catches an
    // accident, such as a part that is bundled twice.
    ['server.js (' + [...withStaticImports('server.js')].length + ' files)', gz(withStaticImports('server.js')), 200],
];
let ok = true;
for (const [name, kb, budget] of sizes) {
    if (kb > budget) ok = false;
    console.log(`${kb > budget ? 'OVER ' : 'ok   '} ${name}: ${Math.round(kb * 1024)} bytes gzip, ${kb.toFixed(1)} KB (limit ${budget.toFixed(1)} KB)`);
}
console.log(`info  MapLibre GL JS downloads ${maplibre.toFixed(1)} KB gzip (page script, worker and CSS). A map of this library downloads ${(maplibre / (gz(page) + worker)).toFixed(2)} times less, and ${(maplibre / (gz(compat) + worker)).toFixed(2)} times less with maplibre-compat.`);
// The limits are for the production build. The development build (`dist/*.dev.js`) has no limit: it is the same code
// with the loader of the checks for common mistakes, and that file of checks is downloaded after the map has started.
const dev = withStaticImports('map-jr-gl.dev.js'), mistakes = readdirSync('dist').filter(f => /^map-jr-gl-mistakes-.*\.js$/.test(f));
console.log(`info  page script of the development build, up front: ${gz(dev).toFixed(1)} KB gzip (${Math.round((gz(dev) - gz(page)) * 1024)} bytes more), and ${gz(mistakes).toFixed(1)} KB gzip of checks on demand`);
for (const f of unknownChunks) { ok = false; console.error(`OVER  ${f}: a chunk that loads on demand and has no line in scripts/size-check.mjs. Add its name to KNOWN_CHUNKS (ceiling 12 KB).`); }
// A part of src/engine/parts.ts loads on demand, also with the engine on the main thread. An import of a name from its file
// (a constant, for example) puts the whole chunk into the files that the engine loads up front: the constants of
// GeoJSON did that with 4.8 KB of geojson.ts until #4837.
const PART_CHUNK = /^map-jr-gl-(geojson|dem|pmtiles|within|globe|reproject|subdivide|layers-more|engine-query|query-raised|color-names|mlt|projection-handler|debug-draw|round-corners|roof-shapes|vertical|space|sky|animate)-[\w-]{8}\.js$/;
const staticParts = [...engine].filter(f => PART_CHUNK.test(f));
for (const f of staticParts) console.error(`FAIL  ${f}: the engine on the main thread imports this part when it loads. Import the names that the engine needs from a file that it loads anyway, and load the part with part() of src/engine/parts.ts.`);
if (staticParts.length) process.exit(1);
// The page loads the code of the camera of a globe or of a flat projection (globe.ts, reproject.ts) on demand, also
// when the worker draws. That code loads no chunk of the engine with it: an import of gl.ts in globe.ts loaded about
// 78 KB of engine chunks on the page of every globe map until #4839.
const pages = new Set(['map-jr-gl.js', 'map-jr-gl.dev.js', 'map-jr-gl-maplibre-compat.js', 'map-jr-gl-maplibre-compat.dev.js'].flatMap(f => [...withStaticImports(f)]));
const cameraExtra = readdirSync('dist').filter(f => /^map-jr-gl-(globe|reproject)-[\w-]{8}\.js$/.test(f))
    .flatMap(f => [...withStaticImports(f)].filter(g => g !== f && !pages.has(g) && !/^map-jr-gl-flat-of-[\w-]{8}\.js$/.test(g)).map(g => [f, g]));
for (const [f, g] of cameraExtra) console.error(`FAIL  ${f} imports ${g} when it loads: the page loads it for the camera of the projection. Import types only from the engine, and let the renderer pass what the drawing needs.`);
if (cameraExtra.length) process.exit(1);
if (!ok) { console.error('The built library is larger than a limit. Make it smaller. The limit of the download is 48% of MapLibre GL JS; a change of a limit or of a ceiling needs the owner.'); process.exit(1); }
