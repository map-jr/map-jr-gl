// The server render builds a 404 vector tile of a sparse source from its nearest ancestor, as the map does (#4325).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderToSVG} from '../../src/server.ts';

const bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));
const n = 2 ** 14, center: [number, number] = [(4823 + 0.5) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (6160 + 0.5) / n))) * 180 / Math.PI];
// The server has the tile 14/4823/6160 only, and answers 404 for every other tile.
const has = (url: string) => /\/14\/4823\/6160\.pbf$/.test(url) ? new Response(bytes) : new Response(null, {status: 404});
const render = async (sparse?: boolean, answer = has) => {
    const fetched: string[] = [];
    const r = await renderToSVG({
        style: {version: 8, sources: {s: {type: 'vector', tiles: ['https://tiles.test/{z}/{x}/{y}.pbf'], maxzoom: 16, ...sparse === undefined ? {} : {sparse}}},
            // (The filter shows that the cut tile is laid out at its own zoom, 16, not at that of the ancestor.)
            layers: [{id: 'water', type: 'fill', source: 's', 'source-layer': 'water', filter: ['>=', ['zoom'], 16], paint: {'fill-color': '#0af'}}]},
        center, zoom: 16, width: 300, height: 200,
        fetch: (async (url: unknown) => { fetched.push(String(url)); return answer(String(url)); }) as typeof fetch,
    });
    return {...r, fetched};
};

test('server render: a 404 vector tile of a source that does not set sparse is drawn from its nearest ancestor (#4325)', async () => {
    const r = await render();
    assert.match(r.svg, /fill="#00aaff"/);
    // Each ancestor is requested once for all of its children.
    const asked = r.fetched.filter(u => /\/(14|15)\//.test(u));
    assert.equal(asked.length, new Set(asked).size, asked.join());
    assert.ok(asked.includes('https://tiles.test/14/4823/6160.pbf'), asked.join());
});

test('server render: with sparse: false a 404 vector tile draws nothing', async () => {
    const r = await render(false);
    assert.doesNotMatch(r.svg, /#00aaff/);
    assert.ok(r.fetched.every(u => /\/16\//.test(u)), r.fetched.join());
});

test('server render: an ancestor that fails leaves the tile empty and does not stop the render', async () => {
    const r = await render(true, url => { if (/\/16\//.test(url)) return new Response(null, {status: 404}); throw new Error('down'); });
    assert.doesNotMatch(r.svg, /#00aaff/);
    assert.match(r.svg, /<svg/);
});
