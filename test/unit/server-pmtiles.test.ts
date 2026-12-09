// The server render reads the raster tiles of a PMTiles archive and embeds them, and leaves the tiles of an archive out of `tiles` (#3185).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderFirstView, renderToSVG} from '../../src/server.ts';
import {tileId} from '../../src/tiles/pmtiles.ts';

const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYPj/HwADAgH/q0eh2QAAAABJRU5ErkJggg=='), c => c.charCodeAt(0));

/** An archive of one tile 0/0/0 of the type `type` (1 mvt, 2 png), with an uncompressed root directory. */
function archive(data: Uint8Array, type: number) {
    const dir = [1, tileId(0, 0, 0), 1, data.length, 1];
    const file = new Uint8Array(127 + dir.length + data.length), v = new DataView(file.buffer);
    file.set(new TextEncoder().encode('PMTiles')); file[7] = 3;
    v.setUint32(8, 127, true); v.setUint32(16, dir.length, true); v.setUint32(56, 127 + dir.length, true);
    file[97] = 1; file[98] = 1; file[99] = type; file[100] = 0; file[101] = 0;
    file.set(dir, 127); file.set(data, 127 + dir.length);
    return file;
}

function server(file: Uint8Array) {
    const asked: string[] = [], ranges: string[] = [];
    const fetch = (async (url: string, init?: RequestInit) => {
        asked.push(String(url));
        ranges.push((init?.headers as Record<string, string>)?.Range ?? '');
        if (String(url).startsWith('pmtiles://')) throw new Error('fetch of a pmtiles:// URL: ' + url);
        const [, a, b] = /bytes=(\d+)-(\d+)/.exec((init?.headers as Record<string, string>)?.Range ?? '') ?? [];
        return a ? new Response(file.subarray(+a, Math.min(file.length, +b + 1)), {status: 206}) : new Response(file);
    }) as typeof fetch;
    return {fetch, asked, ranges};
}

const view = {center: [0, 0] as [number, number], zoom: 0, width: 256, height: 256};

test('server render embeds a raster tile of a PMTiles archive, with and without inlineImages (#3185)', async () => {
    for (const inlineImages of [false, true]) {
        const {fetch} = server(archive(png, 2));
        const style = {version: 8, sources: {r: {type: 'raster', url: 'pmtiles://https://tiles.test/r.pmtiles', tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 'r'}]};
        const {svg, tiles} = await renderToSVG({...view, style, fetch, inlineImages});
        assert.doesNotMatch(svg, /pmtiles:/, `inlineImages: ${inlineImages}`);
        assert.match(svg, /<image[^>]*href="data:image\/png;base64,iVBORw0KGgo/, `inlineImages: ${inlineImages}`);
        assert.deepEqual(tiles, []);
    }
});

test('server render draws no image for an empty raster tile of a PMTiles archive (#3185)', async () => {
    const {fetch} = server(archive(new Uint8Array(0), 2));
    const style = {version: 8, sources: {r: {type: 'raster', url: 'pmtiles://https://tiles.test/empty.pmtiles', tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 'r'}]};
    const {svg} = await renderToSVG({...view, style, fetch});
    assert.doesNotMatch(svg, /<image/);
});

test('server render of a vector source with no tile URL outside the view does not throw (#3185)', async () => {
    const style = {version: 8, sources: {v: {type: 'vector', tiles: [], minzoom: 5}}, layers: [{id: 'f', type: 'fill', source: 'v', 'source-layer': 'water'}]};
    const {tiles} = await renderToSVG({...view, style, fetch: (async () => new Response(null, {status: 204})) as typeof fetch});
    assert.deepEqual(tiles, []);
});

test('server render leaves the tiles of a vector PMTiles archive out of "tiles" (#3185)', async () => {
    const {fetch, asked} = server(archive(new Uint8Array(0), 1));
    const style = {version: 8, sources: {v: {type: 'vector', url: 'pmtiles://https://tiles.test/v.pmtiles'}}, layers: [{id: 'f', type: 'fill', source: 'v', 'source-layer': 'water'}]};
    const {tiles} = await renderToSVG({...view, style, fetch});
    assert.deepEqual(tiles, []);
    assert.ok(asked.every(u => u === 'https://tiles.test/v.pmtiles'));
});

test('the first view leaves out a raster layer of a PMTiles archive with one warning, and reads none of its tiles (#3185)', async () => {
    const {fetch, ranges} = server(archive(png, 2));
    const style = {version: 8, sources: {r: {type: 'raster', url: 'pmtiles://https://tiles.test/first.pmtiles', tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 'r'}]};
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    let html = '';
    try { ({html} = await renderFirstView({...view, style, fetch, colorScheme: 'auto'})); } finally { console.warn = warn; }
    assert.doesNotMatch(html, /<image|pmtiles:/);
    assert.equal(warnings.length, 1, warnings.join('\n'));
    assert.match(warnings[0], /^\[map-jr-gl\] E2434 server render: the layer "r" is not drawn, because the server render does not draw the raster tiles of a PMTiles archive in a first view, unless "inlineImages" is set to embed them\./);
    // Only the header of the archive, for the zoom range and the credits of the source: no tile.
    assert.deepEqual(ranges, ['bytes=0-16383']);
});

test('the first view embeds the raster tiles of a PMTiles archive with inlineImages (#3185)', async () => {
    const {fetch} = server(archive(png, 2));
    const style = {version: 8, sources: {r: {type: 'raster', url: 'pmtiles://https://tiles.test/first-inline.pmtiles', tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 'r'}]};
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    let html = '';
    try { ({html} = await renderFirstView({...view, style, fetch, inlineImages: true})); } finally { console.warn = warn; }
    assert.match(html, /<image[^>]*href="data:image\/png;base64,iVBORw0KGgo/);
    assert.deepEqual(warnings, []);
});

test('two server renders of one archive URL each make their own requests (#3214)', async () => {
    const style = {version: 8, sources: {r: {type: 'raster', url: 'pmtiles://https://tiles.test/shared.pmtiles', tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 'r'}]};
    const a = server(archive(png, 2)), b = server(archive(png, 2));
    await renderToSVG({...view, style, fetch: a.fetch});
    await renderToSVG({...view, style, fetch: b.fetch});
    // The second render reads the header (the first 16 KB) with its own fetch.
    assert.ok(a.ranges.includes('bytes=0-16383'));
    assert.ok(b.ranges.includes('bytes=0-16383'), 'the second render used the archive that the first render opened');
});
