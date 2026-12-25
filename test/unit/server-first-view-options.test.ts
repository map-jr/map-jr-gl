// `firstViewOptions` turns a description into the options of `renderFirstView` (#2358).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {firstViewOptions, renderFirstView, renderElement, renderToSVG} from '../../src/server.ts';
import {navigation} from '../../src/control-specs.ts';

const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};

test('the options have the fields of the description, and the size defaults to 800 by 500', () => {
    const o = firstViewOptions({style, initialView: {center: [5, 6], zoom: 3, bearing: 20}, colorScheme: 'dark', darkModeSelector: '.dark', minZoom: 2, nonce: 'n', locale: {'Map.Title': 'Hotels'}, controls: [navigation()]} as any);
    assert.deepEqual([o.center, o.zoom, o.bearing, o.width, o.height, o.colorScheme, o.darkModeSelector, o.minZoom, o.nonce, o.label], [[5, 6], 3, 20, 800, 500, 'dark', '.dark', 2, 'n', 'Hotels']);
    assert.equal(o.style, style);
    assert.equal(o.controls?.length, 1);
    assert.equal(o.bounds, undefined);
});

test('a view replaces the bounds of the initial view, as in the map, and a description with no view centers at 0, 0', () => {
    const initialView = {bounds: [0, 0, 10, 10] as [number, number, number, number], fitPadding: 5, fitMaxZoom: 8};
    const fit = firstViewOptions({style, initialView} as any);
    assert.deepEqual([fit.bounds, fit.padding, fit.fitMaxZoom], [[0, 0, 10, 10], 5, 8]);
    const view = firstViewOptions({style, initialView, view: {center: [1, 2], zoom: 4}} as any);
    assert.deepEqual([view.bounds, view.center, view.zoom], [undefined, [1, 2], 4]);
    const none = firstViewOptions({style} as any);
    assert.deepEqual([none.center, none.zoom], [[0, 0], 0]);
});

test('options are passed on, null fields count as not set, and attribution false of the description wins', () => {
    const o = firstViewOptions({style, attribution: false, colorScheme: null, nonce: null} as any, {width: 300, height: 200, timeout: 3000, attribution: 'Mine'});
    assert.deepEqual([o.width, o.height, o.timeout, o.attribution, o.colorScheme, o.nonce], [300, 200, 3000, false, 'light', undefined]);
    assert.equal(firstViewOptions({style} as any, {attribution: 'Mine'}).attribution, 'Mine');
    assert.deepEqual(firstViewOptions({style, attribution: {compact: true}} as any).attributionOptions, {compact: true});
});

test('renderFirstView(firstViewOptions(description)) renders what renderElement puts inside the element', async () => {
    const description = {style, initialView: {center: [0, 0] as [number, number], zoom: 2}, controls: [navigation()]} as any;
    const first = (await renderFirstView(firstViewOptions(description, {width: 100, height: 80}))).html;
    assert.match(first, /map-jr-ctrl-zoom-in/);
    const element = await renderElement(description, {width: 100, height: 80});
    // (The element has a `<span>` for each `<div>`, so that it can be in a paragraph, #5321. Everything else is the same.)
    const tags = (html: string) => html.replace(/ data-map-jr-block=""/g, '').replace(/\b(?:div|span)\b/g, 'box');
    assert.ok(tags(element).endsWith(tags(`${first}</map-jr>`)), 'the element holds the same first view');
    assert.doesNotMatch(element, /<\/?div/);
});

test('a missing or non-object description throws a message that says what to pass (#2358)', () => {
    for (const bad of [undefined, null, 'https://example.com/style.json', [], 5]) {
        assert.throws(() => firstViewOptions(bad as any), {message: /^\[map-jr-gl\] E2358 firstViewOptions\(\): the description is .*Pass the description of the map/});
    }
});

test('a description with no style is reported by renderFirstView', async () => {
    await assert.rejects(renderFirstView(firstViewOptions({} as any)), {message: /^\[map-jr-gl\] E/});
});

// The first view without the 3D terrain of the description, while the map keeps it (#3569).
test('terrain: null of the options renders the first view flat, for firstViewOptions and renderElement, and no option keeps the terrain of the description', async () => {
    const description = {style, sources: {dem: {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 14}}, terrain: {source: 'dem', exaggeration: 1}, initialView: {center: [10, 46] as [number, number], zoom: 12, pitch: 50}} as any;
    const requested: string[] = [];
    const fetched = (async (input: RequestInfo | URL) => { requested.push(String(input)); return new Response('no', {status: 404}); }) as typeof fetch;
    const warn = console.warn;
    console.warn = () => {};
    try {
        assert.equal(firstViewOptions(description).terrain, description.terrain);
        assert.equal(firstViewOptions(description, {terrain: null}).terrain, null);
        await renderFirstView(firstViewOptions(description, {width: 200, height: 150, fetch: fetched}));
        const withTerrain = requested.length;
        await renderFirstView(firstViewOptions(description, {width: 200, height: 150, fetch: fetched, terrain: null}));
        const flat = requested.length - withTerrain;
        await renderElement(description, {width: 200, height: 150, fetch: fetched, terrain: null});
        const element = requested.length - withTerrain - flat;
        assert.ok(withTerrain > 0, 'the description terrain requests elevation tiles');
        assert.deepEqual([flat, element], [0, 0], 'terrain: null requests none');
    } finally { console.warn = warn; }
});

test('renderFirstView returns the HTML and the URLs of the tiles that renderToSVG returns (#1201)', async () => {
    const tiled = {version: 8, sources: {v: {type: 'vector', tiles: ['https://tiles.example.com/{z}/{x}/{y}.pbf']}}, layers: [{id: 'w', type: 'fill', source: 'v', 'source-layer': 'water', paint: {'fill-color': '#0af'}}]};
    const o = {style: tiled, center: [0, 0] as [number, number], zoom: 1, width: 256, height: 256, fetch: async () => new Response(new Uint8Array())} as any;
    const first = await renderFirstView(o);
    assert.deepEqual(Object.keys(first).sort(), ['css', 'html', 'markup', 'resources', 'tiles']);
    assert.match(first.html, /^<div data-map-jr-ssr=""/);
    assert.ok(first.tiles.length > 0 && first.tiles.every(t => t.startsWith('https://tiles.example.com/1/')), first.tiles.join());
    assert.deepEqual(first.tiles, (await renderToSVG(o)).tiles);
});

test('renderFirstView draws the projection of the description, not that of the style, for identity and Mercator (#3278)', async () => {
    const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-10, -10], [10, -10], [10, 10], [-10, 10], [-10, -10]]]}};
    const make = (projection?: object) => ({version: 8, ...(projection ? {projection} : {}), sources: {s: {type: 'geojson', data: square}}, layers: [{id: 'f', type: 'fill', source: 's', paint: {'fill-color': '#f00'}}]});
    const path = async (styleProjection?: object, projection?: object) => ((await renderFirstView({style: make(styleProjection) as any, center: [0, 0], zoom: 3, width: 400, height: 300, projection} as any)).html.match(/<path[^>]* d="([^"]+)"/) ?? [])[1];
    const mercator = await path(), identity = await path({type: 'identity'});
    assert.ok(mercator && identity && mercator !== identity);
    assert.equal(await path(undefined, {type: 'identity'}), identity);
    assert.equal(await path({type: 'identity'}, {type: 'mercator'}), mercator);
    assert.equal(await path({type: 'identity'}), identity);
});
